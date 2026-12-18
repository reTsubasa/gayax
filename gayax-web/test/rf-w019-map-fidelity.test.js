import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  MAP_FIDELITY_ARTIFACT_NAMES,
  MAP_FIDELITY_BASELINE,
  MAP_FIDELITY_BOUNDARY,
  MAP_FIDELITY_ISSUE,
  MAP_FIDELITY_JSON_NAME,
  MAP_FIDELITY_MANIFEST_NAME,
  MAP_FIDELITY_MANIFEST_SCHEMA,
  MAP_FIDELITY_MARKDOWN_NAME,
  MAP_FIDELITY_SCHEMA,
  MAP_FIDELITY_STATUS,
  MAP_FIDELITY_TASK,
  MAP_FIDELITY_TIMESTAMP,
  buildMapFidelityAudit,
  collectMapFidelityInputFingerprints,
  parseCliArgs,
  renderMapFidelityMarkdown,
  runMapFidelityCli,
  serializeMapFidelityAudit,
  verifyMapFidelityArtifacts,
  writeMapFidelityArtifacts,
} from '../scripts/verify-rf-w019-map-fidelity.mjs';
import {
  buildWorldIntegrityReport,
} from '../scripts/zone-world-integrity-qa.mjs';

const liveAudit = buildMapFidelityAudit();
const temporaryRoots = [];

function makeTemporaryDirectory(prefix) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w019-${prefix}-`),
  );
  temporaryRoots.push(directory);
  return directory;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function writeFreshArtifacts(prefix) {
  const outputDirectory = makeTemporaryDirectory(prefix);
  writeMapFidelityArtifacts({
    audit: liveAudit,
    outputDirectory,
  });
  return outputDirectory;
}

function updateManifest(outputDirectory, mutate) {
  const manifestPath = path.join(outputDirectory, MAP_FIDELITY_MANIFEST_NAME);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  mutate(manifest);
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
}

test.after(() => {
  for (const directory of temporaryRoots) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('RF-W019 live audit exposes the fixed contract and A01-A24 assertions', () => {
  assert.equal(liveAudit.schema, MAP_FIDELITY_SCHEMA);
  assert.equal(liveAudit.task, MAP_FIDELITY_TASK);
  assert.equal(liveAudit.issue, MAP_FIDELITY_ISSUE);
  assert.equal(liveAudit.generatedAt, MAP_FIDELITY_TIMESTAMP);
  assert.equal(liveAudit.status, MAP_FIDELITY_STATUS);
  assert.equal(liveAudit.boundary, MAP_FIDELITY_BOUNDARY);
  assert.deepEqual(liveAudit.baseline, MAP_FIDELITY_BASELINE);
  assert.equal(liveAudit.overallFidelityPassed, false);
  assert.equal(liveAudit.assertions.length, 24);
  assert.deepEqual(
    liveAudit.assertions.map((entry) => entry.id),
    Array.from({ length: 24 }, (_, index) => (
      `W019-A${String(index + 1).padStart(2, '0')}`
    )),
  );
  assert.equal(liveAudit.assertions.every((entry) => entry.passed), true);
  assert.equal(liveAudit.residualLedger.length, 22);
  assert.equal(liveAudit.summary.assertions, 24);
  assert.equal(liveAudit.summary.passedAssertions, 24);
  assert.equal(liveAudit.summary.residualCount, 22);
  assert.equal(liveAudit.summary.legacyMapWorlds, 6);
  assert.equal(liveAudit.summary.legacyMapLayers, 30);
  assert.equal(liveAudit.summary.legacyMapSeams, 29);
  assert.equal(liveAudit.summary.runtimeMapWorlds, 6);
  assert.equal(liveAudit.summary.runtimeMapLayers, 31);
  assert.equal(liveAudit.summary.activeInteriorsWithoutBaseMap, 11);
  assert.equal(liveAudit.summary.terrainZones, 13);
  assert.deepEqual(liveAudit.summary.missingTerrainZones, [
    '120', '220', '320', '520',
  ]);
  assert.equal(liveAudit.summary.environmentOutOfBoundsRows, 9);
  assert.equal(liveAudit.summary.scatterOutOfBoundsRows, 2);
  assert.equal(liveAudit.summary.waterArchivedNifs, 27);
  assert.equal(liveAudit.summary.waterRuntimeWired, false);
  assert.deepEqual(liveAudit.summary.waterCensusService, {
    nodes: 22,
    paths: 4,
  });
  assert.deepEqual(
    liveAudit.sections.maps.worlds['499'].rendererSourceZoneIds,
    [
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ],
  );
  assert.deepEqual(liveAudit.sections.maps.seams410.map((entry) => (
    entry.contributions.map((contribution) => [
      contribution.sourceZoneId,
      contribution.weight,
    ])
  )), [
    [['400', 0.5], ['410', 0.5]],
    [['403', 0.5], ['410', 0.5]],
    [['407', 0.5], ['410', 0.5]],
  ]);
  assert.deepEqual(
    liveAudit.sections.upstream.e123.residualNotes.length,
    7,
  );
  assert.equal(liveAudit.sections.upstream.e126.assertionSummary.total, 784);
  assert.equal(liveAudit.sections.upstream.e126.assertionSummary.passed, 784);
  assert.equal(liveAudit.sections.upstream.e126.assertionSummary.failed, 0);
  assert.equal(
    liveAudit.sourceEvidence.w018ChromiumArtifactsUsedAsEvidence,
    false,
  );
});

test('RF-W019 input fingerprints include the verifier and its test', () => {
  const inputs = collectMapFidelityInputFingerprints();
  assert.equal(inputs.length, liveAudit.sourceEvidence.inputFingerprintCount);
  assert.deepEqual(inputs, liveAudit.sourceEvidence.inputs);
  assert.ok(inputs.some((entry) => (
    entry.group === 'verification'
    && entry.logicalPath.endsWith('gayax-web/scripts/verify-rf-w019-map-fidelity.mjs')
  )));
  assert.ok(inputs.some((entry) => (
    entry.group === 'verification'
    && entry.logicalPath.endsWith('gayax-web/test/rf-w019-map-fidelity.test.js')
  )));
  for (const entry of inputs) {
    assert.match(entry.sha256, /^[0-9a-f]{64}$/u);
    assert.ok(entry.bytes > 0);
  }
});

test('RF-W019 injected world report callback runs once and conflicts are rejected', () => {
  let callbackCalls = 0;
  let capturedWorldReport = null;
  const callbackAudit = buildMapFidelityAudit({
    buildWorldReport: () => {
      callbackCalls += 1;
      capturedWorldReport = buildWorldIntegrityReport();
      return capturedWorldReport;
    },
  });
  assert.equal(callbackCalls, 1);
  assert.deepEqual(callbackAudit, liveAudit);

  const injectedAudit = buildMapFidelityAudit({
    worldReport: capturedWorldReport,
  });
  assert.deepEqual(injectedAudit, liveAudit);
  assert.throws(
    () => buildMapFidelityAudit({
      worldReport: capturedWorldReport,
      buildWorldReport: () => capturedWorldReport,
    }),
    /provide either worldReport or buildWorldReport, not both/u,
  );
});

test('RF-W019 prebuilt audit validation clones valid input and rejects mutations', () => {
  const cloned = buildMapFidelityAudit({ audit: liveAudit });
  assert.deepEqual(cloned, liveAudit);
  assert.notEqual(cloned, liveAudit);
  assert.notEqual(cloned.assertions, liveAudit.assertions);
  assert.notEqual(cloned.assertions[0], liveAudit.assertions[0]);

  const invalidCases = [
    ['schema', /audit schema mismatch/u, (audit) => {
      audit.schema = 'wrong';
    }],
    ['assertion count', /audit assertions\.length mismatch/u, (audit) => {
      audit.assertions.pop();
    }],
    ['duplicate assertion id', /duplicate audit assertion id/u, (audit) => {
      audit.assertions[1].id = audit.assertions[0].id;
    }],
    ['failed assertion', /failed audit assertion/u, (audit) => {
      audit.assertions[0].passed = false;
    }],
    ['timestamp', /audit generatedAt mismatch/u, (audit) => {
      audit.generatedAt = '2026-12-19T00:00:00.000Z';
    }],
  ];
  for (const [label, pattern, mutate] of invalidCases) {
    const candidate = structuredClone(liveAudit);
    mutate(candidate);
    assert.throws(
      () => buildMapFidelityAudit({ audit: candidate }),
      pattern,
      label,
    );
  }
  assert.throws(
    () => buildMapFidelityAudit({
      audit: liveAudit,
      generatedAt: '2026-12-19T00:00:00.000Z',
    }),
    /generatedAt must remain fixed/u,
  );
});

test('RF-W019 JSON and Markdown are deterministic and reports omit artifact hashes', () => {
  const jsonFirst = serializeMapFidelityAudit(liveAudit);
  const jsonSecond = serializeMapFidelityAudit(structuredClone(liveAudit));
  assert.equal(jsonFirst, jsonSecond);
  assert.equal(jsonFirst.endsWith('\n'), true);
  assert.equal(jsonFirst.includes(MAP_FIDELITY_TIMESTAMP), true);

  const markdownFirst = renderMapFidelityMarkdown(liveAudit);
  const markdownSecond = renderMapFidelityMarkdown(structuredClone(liveAudit));
  assert.equal(markdownFirst, markdownSecond);
  assert.equal(markdownFirst.endsWith('\n'), true);
  for (let index = 1; index <= 24; index += 1) {
    assert.match(
      markdownFirst,
      new RegExp(`W019-A${String(index).padStart(2, '0')}`, 'u'),
    );
  }
  assert.match(markdownFirst, /Node-only; no new browser\/Chromium observation/u);
  assert.match(markdownFirst, /残余台账/u);

  const outputDirectory = writeFreshArtifacts('determinism');
  const jsonBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_JSON_NAME),
  );
  const markdownBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MARKDOWN_NAME),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MANIFEST_NAME),
  );
  assert.equal(jsonBuffer.toString('utf8'), jsonFirst);
  assert.equal(markdownBuffer.toString('utf8'), markdownFirst);
  const artifactHashes = [
    sha256(jsonBuffer),
    sha256(markdownBuffer),
    sha256(manifestBuffer),
  ];
  for (const hash of artifactHashes) {
    assert.equal(jsonFirst.includes(hash), false);
    assert.equal(markdownFirst.includes(hash), false);
  }
});

test('RF-W019 temporary write and verify enforce the exact manifest contract', () => {
  const outputDirectory = makeTemporaryDirectory('write-verify');
  const written = writeMapFidelityArtifacts({
    audit: liveAudit,
    outputDirectory,
  });
  assert.equal(written.status, 'written');
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    [...MAP_FIDELITY_ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    Object.keys(written.manifest.files).sort(),
    [MAP_FIDELITY_JSON_NAME, MAP_FIDELITY_MARKDOWN_NAME].sort(),
  );
  assert.equal(
    Object.hasOwn(written.manifest.files, MAP_FIDELITY_MANIFEST_NAME),
    false,
  );
  assert.equal(written.manifest.selfExcluded, MAP_FIDELITY_MANIFEST_NAME);
  assert.equal(written.manifest.schema, MAP_FIDELITY_MANIFEST_SCHEMA);
  assert.equal(written.manifest.generatedAt, MAP_FIDELITY_TIMESTAMP);
  assert.equal(written.manifest.status, MAP_FIDELITY_STATUS);
  assert.equal(written.manifest.boundary, MAP_FIDELITY_BOUNDARY);

  const verified = verifyMapFidelityArtifacts({
    audit: liveAudit,
    outputDirectory,
  });
  assert.equal(verified.status, 'verified');
  assert.equal(verified.filesChecked, 3);
  assert.equal(verified.assertions, 24);
  assert.equal(verified.residualCount, 22);
  assert.match(verified.manifestSha256, /^[0-9a-f]{64}$/u);
  assert.deepEqual(verified.artifacts[MAP_FIDELITY_JSON_NAME], {
    bytes: written.manifest.files[MAP_FIDELITY_JSON_NAME].bytes,
    sha256: written.manifest.files[MAP_FIDELITY_JSON_NAME].sha256,
  });
  assert.deepEqual(verified.artifacts[MAP_FIDELITY_MARKDOWN_NAME], {
    bytes: written.manifest.files[MAP_FIDELITY_MARKDOWN_NAME].bytes,
    sha256: written.manifest.files[MAP_FIDELITY_MARKDOWN_NAME].sha256,
  });
});

test('RF-W019 readback rejects missing, extra, directory and junction entries', (context) => {
  const missingDirectory = writeFreshArtifacts('missing-file');
  fs.rmSync(path.join(missingDirectory, MAP_FIDELITY_MARKDOWN_NAME));
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: missingDirectory,
    }),
    /missing output entries/u,
  );

  const extraFileDirectory = writeFreshArtifacts('extra-file');
  fs.writeFileSync(
    path.join(extraFileDirectory, 'unexpected.txt'),
    'unexpected',
  );
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: extraFileDirectory,
    }),
    /unexpected output entries/u,
  );

  const extraDirectory = writeFreshArtifacts('extra-directory');
  fs.mkdirSync(path.join(extraDirectory, 'unexpected-directory'));
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: extraDirectory,
    }),
    /unexpected output entries/u,
  );

  const nonRegularDirectory = writeFreshArtifacts('non-regular');
  const nonRegularPath = path.join(
    nonRegularDirectory,
    MAP_FIDELITY_MARKDOWN_NAME,
  );
  fs.rmSync(nonRegularPath);
  fs.mkdirSync(nonRegularPath);
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: nonRegularDirectory,
    }),
    /non-regular output entries/u,
  );

  const junctionDirectory = writeFreshArtifacts('junction');
  const junctionTarget = makeTemporaryDirectory('junction-target');
  const sentinelPath = path.join(junctionTarget, 'sentinel.txt');
  fs.writeFileSync(sentinelPath, 'preserve');
  const junctionPath = path.join(
    junctionDirectory,
    MAP_FIDELITY_MARKDOWN_NAME,
  );
  fs.rmSync(junctionPath);
  fs.symlinkSync(junctionTarget, junctionPath, 'junction');
  assert.equal(fs.lstatSync(junctionPath).isSymbolicLink(), true);
  context.after(() => {
    if (fs.existsSync(junctionPath)) {
      fs.rmSync(junctionPath, { recursive: true, force: true });
    }
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: junctionDirectory,
    }),
    /non-regular output entries/u,
  );
  fs.rmSync(junctionPath, { recursive: true, force: true });
  assert.equal(fs.readFileSync(sentinelPath, 'utf8'), 'preserve');

  const linkedOutputRoot = makeTemporaryDirectory('output-root-link');
  const actualOutput = writeFreshArtifacts('output-root-target');
  const linkedOutputDirectory = path.join(linkedOutputRoot, 'linked-output');
  fs.symlinkSync(actualOutput, linkedOutputDirectory, 'junction');
  assert.equal(fs.lstatSync(linkedOutputDirectory).isSymbolicLink(), true);
  context.after(() => {
    if (fs.existsSync(linkedOutputDirectory)) {
      fs.rmSync(linkedOutputDirectory, { recursive: true, force: true });
    }
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: linkedOutputDirectory,
    }),
    /output directory must not be a symlink or junction/u,
  );
  fs.rmSync(linkedOutputDirectory, { recursive: true, force: true });
});

test('RF-W019 manifest or report mutations fail byte, hash, timestamp and input checks', () => {
  const reportMutation = writeFreshArtifacts('report-mutation');
  const jsonPath = path.join(reportMutation, MAP_FIDELITY_JSON_NAME);
  const jsonDocument = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  jsonDocument.summary.assertions = 25;
  fs.writeFileSync(jsonPath, `${JSON.stringify(jsonDocument, null, 2)}\n`);
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: reportMutation,
    }),
    /sha256 mismatch/u,
  );

  const lengthMutation = writeFreshArtifacts('manifest-length');
  updateManifest(lengthMutation, (manifest) => {
    manifest.files[MAP_FIDELITY_JSON_NAME].bytes += 1;
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: lengthMutation,
    }),
    /byte length mismatch/u,
  );

  const hashMutation = writeFreshArtifacts('manifest-hash');
  updateManifest(hashMutation, (manifest) => {
    manifest.files[MAP_FIDELITY_MARKDOWN_NAME].sha256 = '0'.repeat(64);
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: hashMutation,
    }),
    /sha256 mismatch/u,
  );

  const timestampMutation = writeFreshArtifacts('manifest-timestamp');
  updateManifest(timestampMutation, (manifest) => {
    manifest.generatedAt = '2026-12-19T00:00:00.000Z';
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: timestampMutation,
    }),
    /Expected values to be strictly equal/u,
  );

  const inputMutation = writeFreshArtifacts('manifest-inputs');
  updateManifest(inputMutation, (manifest) => {
    manifest.inputs[0].sha256 = '0'.repeat(64);
  });
  assert.throws(
    () => verifyMapFidelityArtifacts({
      audit: liveAudit,
      outputDirectory: inputMutation,
    }),
    /manifest input fingerprints are stale/u,
  );
});

test('RF-W019 CLI parsing and execution reject conflicting or unknown flags', () => {
  assert.deepEqual(parseCliArgs([]), {
    help: false,
    write: false,
    verify: true,
    noArg: true,
    mode: 'readback',
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    help: false,
    write: false,
    verify: true,
    noArg: false,
    mode: 'verify',
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    help: false,
    write: true,
    verify: false,
    noArg: false,
    mode: 'write',
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    help: true,
    write: false,
    verify: false,
    noArg: false,
    mode: 'help',
  });

  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--verify']),
    /--write and --verify cannot be combined/u,
  );

  const errors = [];
  const unknownResult = runMapFidelityCli(['--unknown'], {
    audit: liveAudit,
    stdout: () => {},
    stderr: (message) => errors.push(message),
  });
  assert.deepEqual(unknownResult, {
    mode: 'error',
    exitCode: 1,
    error: 'unknown argument: --unknown',
  });
  assert.deepEqual(errors, ['unknown argument: --unknown\n']);

  const helpOutput = [];
  const helpResult = runMapFidelityCli(['--help'], {
    audit: liveAudit,
    stdout: (message) => helpOutput.push(message),
    stderr: () => {
      throw new Error('help must not write to stderr');
    },
  });
  assert.equal(helpResult.mode, 'help');
  assert.equal(helpResult.exitCode, 0);
  assert.match(helpOutput.join(''), /Usage: node scripts\/verify-rf-w019/u);
});

test('RF-W019 CLI write, verify and no-argument readback succeed end to end', () => {
  const outputDirectory = makeTemporaryDirectory('cli-roundtrip');
  const writeOutput = [];
  const writeErrors = [];
  const writeResult = runMapFidelityCli(['--write'], {
    audit: liveAudit,
    outputDirectory,
    stdout: (message) => writeOutput.push(message),
    stderr: (message) => writeErrors.push(message),
  });
  assert.equal(writeResult.mode, 'write');
  assert.equal(writeResult.exitCode, 0);
  assert.equal(writeResult.status, 'written');
  assert.deepEqual(writeErrors, []);
  assert.equal(JSON.parse(writeOutput.join('')).status, 'written');

  for (const [argv, expectedMode] of [
    [['--verify'], 'verify'],
    [[], 'readback'],
  ]) {
    const output = [];
    const errors = [];
    const result = runMapFidelityCli(argv, {
      audit: liveAudit,
      outputDirectory,
      stdout: (message) => output.push(message),
      stderr: (message) => errors.push(message),
    });
    assert.equal(result.mode, expectedMode);
    assert.equal(result.exitCode, 0);
    assert.equal(result.status, 'verified');
    assert.deepEqual(errors, []);
    assert.equal(JSON.parse(output.join('')).status, 'verified');
  }

  const conflictErrors = [];
  const conflict = runMapFidelityCli(['--write', '--verify'], {
    audit: liveAudit,
    outputDirectory,
    stdout: () => {},
    stderr: (message) => conflictErrors.push(message),
  });
  assert.equal(conflict.mode, 'error');
  assert.equal(conflict.exitCode, 1);
  assert.deepEqual(conflictErrors, [
    '--write and --verify cannot be combined\n',
  ]);
});
