import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W047_ARTIFACT_NAMES,
  RF_W047_CONTRACT_NAME,
  RF_W047_MANIFEST_NAME,
  RF_W047_TASK,
  RF_W047_TIMESTAMP,
  buildRfW047SkillEffectRuntimeContract,
  parseRfW047SkillEffectRuntimeCliArgs,
  runRfW047SkillEffectRuntimeCli,
  serializeRfW047SkillEffectRuntimeContract,
  verifyRfW047SkillEffectRuntimeArtifacts,
  writeRfW047SkillEffectRuntimeArtifacts,
} from '../scripts/verify-rf-w047-skill-effect-runtime.mjs';

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

test('RF-W047 验证器可双写读回并拒绝异常目录', () => {
  const contract = buildRfW047SkillEffectRuntimeContract();
  assert.equal(contract.generatedAt, RF_W047_TIMESTAMP);
  assert.equal(contract.task, RF_W047_TASK);
  assert.equal(contract.summary.failedAssertions, 0);
  assert.ok(contract.summary.assertions >= 40);
  assert.equal(contract.summary.dispatchHandlerCount, 39);
  assert.equal(contract.summary.defaultNoopCount, 111);
  assert.equal(contract.summary.modeledEffectCount, 5);
  assert.equal(contract.summary.openResidualCount, 10);
  assert.equal(contract.summary.inheritedOpenResidualCount, 28);
  assert.equal(contract.evidence.directTable.entries, 150);
  assert.equal(contract.evidence.directTable.rawBytes, 600);
  assert.equal(contract.evidence.boundary.parityClaim, false);
  assert.equal(contract.evidence.boundary.originalRuntimeObserved, false);
  assert.equal(
    contract.evidence.boundary.implementationRequirement10,
    'open-until-E153-R01..R12-closed',
  );
  assert.equal(
    serializeRfW047SkillEffectRuntimeContract(contract),
    serializeRfW047SkillEffectRuntimeContract(contract),
  );
  assert.deepEqual(contract.runtimeVectors.primaryHit.hit, true);
  assert.equal(contract.runtimeVectors.manaburn.mpAfter, 64);
  assert.equal(contract.runtimeVectors.staminaburn.spAfter, 0);
  assert.equal(contract.runtimeVectors.hpdrain.targetHpAfter, 450);
  assert.equal(contract.runtimeVectors.healdmg.eventWord, 0x10);
  assert.equal(contract.runtimeVectors.eventHistory.afterCount, 64);

  assert.deepEqual(parseRfW047SkillEffectRuntimeCliArgs([]), {
    help: false,
    write: false,
    verify: true,
    noArg: true,
    mode: 'readback',
  });
  assert.deepEqual(parseRfW047SkillEffectRuntimeCliArgs(['--help']), {
    help: true,
    write: false,
    verify: false,
    noArg: false,
    mode: 'help',
  });
  assert.throws(
    () => parseRfW047SkillEffectRuntimeCliArgs(['--write', '--verify']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseRfW047SkillEffectRuntimeCliArgs(['--unknown']),
    /unknown argument/u,
  );
  assert.throws(
    () => parseRfW047SkillEffectRuntimeCliArgs(['--help', '--verify']),
    /cannot be combined with write or verify flags/u,
  );
  assert.throws(
    () => parseRfW047SkillEffectRuntimeCliArgs(['--verify', '--verify']),
    /duplicate argument/u,
  );

  const outputDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w047-'),
  );
  try {
    const written = writeRfW047SkillEffectRuntimeArtifacts({
      contract,
      outputDirectory,
    });
    assert.equal(written.status, 'written');
    assert.equal(written.writeCount, 2);
    assert.equal(written.readbackCount, 2);
    assert.deepEqual(written.files.sort(), [
      RF_W047_CONTRACT_NAME,
      'skill-effect-runtime-contract.md',
    ].sort());

    const firstHashes = Object.fromEntries(
      RF_W047_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    const secondWrite = writeRfW047SkillEffectRuntimeArtifacts({
      contract,
      outputDirectory,
    });
    assert.equal(secondWrite.status, 'written');
    const secondHashes = Object.fromEntries(
      RF_W047_ARTIFACT_NAMES.map((name) => [
        name,
        sha256(fs.readFileSync(path.join(outputDirectory, name))),
      ]),
    );
    assert.deepEqual(secondHashes, firstHashes);
    assert.deepEqual(
      fs.readdirSync(outputDirectory).sort(),
      [...RF_W047_ARTIFACT_NAMES].sort(),
    );

    const verified = verifyRfW047SkillEffectRuntimeArtifacts({
      contract,
      outputDirectory,
    });
    assert.equal(verified.status, 'verified');
    assert.equal(verified.filesChecked, RF_W047_ARTIFACT_NAMES.length);
    assert.equal(verified.assertions, contract.summary.assertions);
    assert.equal(verified.residualCount, 10);

    const manifestPath = path.join(
      outputDirectory,
      RF_W047_MANIFEST_NAME,
    );
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.selfExcluded, RF_W047_MANIFEST_NAME);
    assert.equal(
      Object.hasOwn(manifest.files, RF_W047_MANIFEST_NAME),
      false,
    );
    assert.deepEqual(
      Object.keys(manifest.files).sort(),
      [RF_W047_CONTRACT_NAME, 'skill-effect-runtime-contract.md'].sort(),
    );
    assert.ok(manifest.inputs.length >= 12);

    let stdout = '';
    let stderr = '';
    const cliWrite = runRfW047SkillEffectRuntimeCli(['--write'], {
      contract,
      outputDirectory,
      stdout: (chunk) => { stdout += chunk; },
      stderr: (chunk) => { stderr += chunk; },
    });
    assert.equal(cliWrite.exitCode, 0);
    assert.equal(stderr, '');
    assert.equal(JSON.parse(stdout).writeCount, 2);
    assert.equal(JSON.parse(stdout).verifiedStatus, 'verified');

    stdout = '';
    stderr = '';
    const cliReadback = runRfW047SkillEffectRuntimeCli([], {
      contract,
      outputDirectory,
      stdout: (chunk) => { stdout += chunk; },
      stderr: (chunk) => { stderr += chunk; },
    });
    assert.equal(cliReadback.exitCode, 0);
    assert.equal(cliReadback.mode, 'readback');
    assert.equal(JSON.parse(stdout).status, 'verified');

    stderr = '';
    const cliUnknown = runRfW047SkillEffectRuntimeCli(['--bogus'], {
      contract,
      outputDirectory,
      stdout: () => {},
      stderr: (chunk) => { stderr += chunk; },
    });
    assert.equal(cliUnknown.exitCode, 1);
    assert.match(stderr, /unknown argument: --bogus/u);

    const unexpectedPath = path.join(outputDirectory, 'unexpected.txt');
    fs.writeFileSync(unexpectedPath, 'x', 'utf8');
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /unexpected output entries: unexpected\.txt/u,
    );
    assert.throws(
      () => writeRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /unexpected output entries: unexpected\.txt/u,
    );
    fs.rmSync(unexpectedPath);

    const manifestBytes = fs.readFileSync(manifestPath);
    fs.rmSync(manifestPath);
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /missing output entries/u,
    );
    fs.writeFileSync(manifestPath, manifestBytes);

    const contractPath = path.join(
      outputDirectory,
      RF_W047_CONTRACT_NAME,
    );
    const contractBytes = fs.readFileSync(contractPath);
    fs.writeFileSync(
      contractPath,
      Buffer.concat([contractBytes, Buffer.from('x')]),
    );
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /byte length mismatch|differs from live recomputation/u,
    );
    fs.writeFileSync(contractPath, contractBytes);

    const markdownPath = path.join(
      outputDirectory,
      'skill-effect-runtime-contract.md',
    );
    const markdownBytes = fs.readFileSync(markdownPath);
    fs.writeFileSync(
      markdownPath,
      Buffer.concat([markdownBytes, Buffer.from('tampered\n')]),
    );
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /byte length mismatch|differs from live recomputation/u,
    );
    fs.writeFileSync(markdownPath, markdownBytes);

    const tamperedManifest = {
      ...manifest,
      summary: {
        ...manifest.summary,
        assertions: manifest.summary.assertions + 1,
      },
    };
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(tamperedManifest, null, 2),
      'utf8',
    );
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /manifest\.json differs|strictly deep-equal|sha256 mismatch/u,
    );
    fs.writeFileSync(manifestPath, manifestBytes);

    fs.rmSync(contractPath);
    fs.mkdirSync(contractPath);
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }),
      /non-regular output entries/u,
    );
    fs.rmSync(contractPath, { recursive: true });
    fs.writeFileSync(contractPath, contractBytes);
    assert.equal(
      verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory,
      }).status,
      'verified',
    );

    const fileAsDirectory = path.join(outputDirectory, 'not-a-directory');
    fs.writeFileSync(fileAsDirectory, 'x', 'utf8');
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory: fileAsDirectory,
      }),
      /output path must be a directory/u,
    );
    assert.throws(
      () => verifyRfW047SkillEffectRuntimeArtifacts({
        contract,
        outputDirectory: path.join(outputDirectory, 'missing-dir'),
      }),
      /output directory missing/u,
    );
  } finally {
    fs.rmSync(outputDirectory, { recursive: true, force: true });
  }
});
