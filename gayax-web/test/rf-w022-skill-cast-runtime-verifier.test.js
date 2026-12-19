import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  SKILL_CAST_RUNTIME_ARTIFACT_NAMES,
  SKILL_CAST_RUNTIME_CONTRACT_NAME,
  SKILL_CAST_RUNTIME_FIXTURE_NOW,
  SKILL_CAST_RUNTIME_MANIFEST_NAME,
  SKILL_CAST_RUNTIME_TIMESTAMP,
  buildSkillCastRuntimeContract,
  parseSkillCastRuntimeCliArgs,
  verifySkillCastRuntimeArtifacts,
  writeSkillCastRuntimeArtifacts,
} from '../scripts/verify-rf-w022-skill-cast-runtime.mjs';

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

test('RF-W022 验证器可写读回并拒绝异常目录', () => {
  const contract = buildSkillCastRuntimeContract();
  assert.equal(contract.generatedAt, SKILL_CAST_RUNTIME_TIMESTAMP);
  assert.equal(contract.summary.failedAssertions, 0);
  assert.ok(contract.summary.assertions >= 40);
  assert.equal(contract.summary.whitelistArtCount, 17);
  assert.equal(contract.summary.runtimeVectorCount, 3);
  assert.equal(contract.summary.openResidualCount, 6);
  assert.deepEqual(contract.contract.runtimeVectors.positiveTime, {
    startedAt: SKILL_CAST_RUNTIME_FIXTURE_NOW,
    completedAt: SKILL_CAST_RUNTIME_FIXTURE_NOW + 1_000,
    pendingPhase: 'pending',
    castBodyPhase: 'cast_body',
    cleanupPhase: 'cleanup',
    mutexError: 'CAST_IN_PROGRESS',
    mp: { before: 100, cost: 11, after: 89 },
    sp: { before: 50, cost: 7, after: 43 },
    cooldown: {
      key: 5841,
      durationMs: 20_000,
      nextReadyAt: SKILL_CAST_RUNTIME_FIXTURE_NOW + 21_000,
    },
    cleanupReason: 'completed',
    resourcesCommitted: true,
  });
  assert.deepEqual(parseSkillCastRuntimeCliArgs([]), {
    help: false,
    write: false,
    verify: true,
    noArg: true,
    mode: 'readback',
  });
  assert.deepEqual(parseSkillCastRuntimeCliArgs(['--help']), {
    help: true,
    write: false,
    verify: false,
    noArg: false,
    mode: 'help',
  });
  assert.throws(
    () => parseSkillCastRuntimeCliArgs(['--write', '--verify']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseSkillCastRuntimeCliArgs(['--unknown']),
    /unknown argument/u,
  );
  assert.throws(
    () => parseSkillCastRuntimeCliArgs(['--help', '--verify']),
    /cannot be combined with write or verify flags/u,
  );

  const outputDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w022-'),
  );
  try {
    writeSkillCastRuntimeArtifacts({ contract, outputDirectory });
    const firstHashes = Object.fromEntries(
      SKILL_CAST_RUNTIME_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    writeSkillCastRuntimeArtifacts({ contract, outputDirectory });
    const secondHashes = Object.fromEntries(
      SKILL_CAST_RUNTIME_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    assert.deepEqual(secondHashes, firstHashes);

    const verified = verifySkillCastRuntimeArtifacts({
      contract,
      outputDirectory,
    });
    assert.equal(verified.status, 'verified');
    assert.equal(verified.filesChecked, SKILL_CAST_RUNTIME_ARTIFACT_NAMES.length);
    assert.equal(verified.assertions, contract.summary.assertions);

    const unexpectedPath = path.join(outputDirectory, 'unexpected.txt');
    fs.writeFileSync(unexpectedPath, 'x', 'utf8');
    assert.throws(
      () => verifySkillCastRuntimeArtifacts({ contract, outputDirectory }),
      /unexpected output entries: unexpected\.txt/u,
    );
    fs.rmSync(unexpectedPath);

    const manifestPath = path.join(
      outputDirectory,
      SKILL_CAST_RUNTIME_MANIFEST_NAME,
    );
    const manifestBytes = fs.readFileSync(manifestPath);
    fs.rmSync(manifestPath);
    assert.throws(
      () => verifySkillCastRuntimeArtifacts({ contract, outputDirectory }),
      /missing output entries/u,
    );
    fs.writeFileSync(manifestPath, manifestBytes);

    const contractPath = path.join(
      outputDirectory,
      SKILL_CAST_RUNTIME_CONTRACT_NAME,
    );
    const contractBytes = fs.readFileSync(contractPath);
    fs.writeFileSync(
      contractPath,
      Buffer.concat([contractBytes, Buffer.from('x')]),
    );
    assert.throws(
      () => verifySkillCastRuntimeArtifacts({ contract, outputDirectory }),
      /byte length mismatch|differs from live recomputation/u,
    );
    fs.writeFileSync(contractPath, contractBytes);

    fs.rmSync(contractPath);
    fs.mkdirSync(contractPath);
    assert.throws(
      () => verifySkillCastRuntimeArtifacts({ contract, outputDirectory }),
      /non-regular output entries/u,
    );
  } finally {
    fs.rmSync(outputDirectory, { recursive: true, force: true });
  }
});
