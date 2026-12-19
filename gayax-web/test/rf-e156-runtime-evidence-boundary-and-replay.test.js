import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  E156Error,
  OUTPUT_NAMES,
  REPORT_RELATIVE_PATH,
  SOURCE_PINS,
  assertOfflineQstStepPolicy,
  assertQstCompilerAvailable,
  assertSupportedArguments,
  buildDoorFrame,
  evaluateCollectGate,
  evaluateDoorTarget,
  evaluateEventLookup,
  evaluateRaw97Dispatch,
  mapD3dNumericOrdinal,
  replayCameraMode,
  replaySorterOrder,
  tickDoorState,
  transitionDoorState,
  validateQstAlias,
  validateQstStepSequence,
  validateType4Census,
  verifyInputPins,
} from '../scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e156-runtime-evidence-boundary-and-replay.mjs',
);
const reportPath = path.join(repoRoot, REPORT_RELATIVE_PATH);

const expectedOutputNames = [...OUTPUT_NAMES];
const nonManifestNames = expectedOutputNames.filter(
  (name) => name !== 'manifest.json',
);

let temporaryRoot;
let baselineDirectory;
let secondDirectory;
let firstWrite;
let secondWrite;
let verifyResult;
let noArgsResult;
let baselineHashes;
let artifacts;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E156_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
  });
}

function hashDirectory(directory) {
  return Object.fromEntries(
    expectedOutputNames.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(directory, name))),
    ]),
  );
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
}

function copyBaseline(label) {
  const target = path.join(temporaryRoot, label);
  fs.cpSync(baselineDirectory, target, { recursive: true });
  return target;
}

function parseStdout(result) {
  return JSON.parse(result.stdout);
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e156-test-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  secondDirectory = path.join(temporaryRoot, 'second');
  firstWrite = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstWrite.status,
    0,
    `first write failed\nstdout=${firstWrite.stdout}\nstderr=${firstWrite.stderr}`,
  );
  assert.equal(firstWrite.stderr, '');
  secondWrite = runVerifier(['--write'], secondDirectory);
  assert.equal(
    secondWrite.status,
    0,
    `second write failed\nstdout=${secondWrite.stdout}\nstderr=${secondWrite.stderr}`,
  );
  assert.equal(secondWrite.stderr, '');
  verifyResult = runVerifier(['--verify'], baselineDirectory);
  assert.equal(
    verifyResult.status,
    0,
    `verify failed\nstdout=${verifyResult.stdout}\nstderr=${verifyResult.stderr}`,
  );
  noArgsResult = runVerifier([], baselineDirectory);
  assert.equal(
    noArgsResult.status,
    0,
    `no-args readback failed\nstdout=${noArgsResult.stdout}\nstderr=${noArgsResult.stderr}`,
  );
  baselineHashes = hashDirectory(baselineDirectory);
  artifacts = Object.fromEntries(
    expectedOutputNames.map((name) => [name, readJson(name)]),
  );
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('deterministic double-write and exact six-file output set', () => {
  assert.equal(firstWrite.stdout, secondWrite.stdout);
  assert.deepEqual(baselineHashes, hashDirectory(secondDirectory));
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...expectedOutputNames].sort(),
  );
  assert.deepEqual(
    artifacts['manifest.json'].expectedFiles,
    expectedOutputNames,
  );
  assert.equal(artifacts['manifest.json'].fileCount, 6);
  assert.equal(artifacts['manifest.json'].selfExcluded, true);
  assert.equal(artifacts['manifest.json'].manifestSelfHashIncluded, false);
  assert.deepEqual(
    Object.keys(artifacts['manifest.json'].files).sort(),
    [...nonManifestNames].sort(),
  );
  for (const name of nonManifestNames) {
    assert.equal(
      artifacts['manifest.json'].files[name].sha256,
      baselineHashes[name],
    );
  }
  const manifestSha = baselineHashes['manifest.json'];
  for (const name of nonManifestNames) {
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8').includes(manifestSha),
      false,
    );
  }
});

test('write, verify and no-arg readback reports remain byte-contract aligned', () => {
  const writeReport = parseStdout(firstWrite);
  const verifyReport = parseStdout(verifyResult);
  const noArgsReport = parseStdout(noArgsResult);
  assert.equal(writeReport.mode, 'write');
  assert.equal(verifyReport.mode, 'readback');
  assert.equal(noArgsReport.mode, 'readback');
  assert.deepEqual(writeReport.assertions, {
    total: 225,
    passed: 225,
    failed: 0,
    uniqueIds: 225,
  });
  for (const report of [writeReport, verifyReport, noArgsReport]) {
    assert.equal(report.readback.checked, 6);
    assert.equal(report.readback.matched, 6);
    assert.equal(report.readback.manifestSelfExcluded, true);
    assert.equal(
      report.readback.manifestHashAbsentFromNonManifestFiles,
      true,
    );
    assert.equal(
      report.readback.structuralChecks.every((entry) => entry.pass),
      true,
    );
    assert.equal(report.staticOnly, true);
    assert.equal(report.runtimeClaim, false);
    assert.equal(report.syntheticOnly, true);
  }
  assert.deepEqual(
    verifyReport.files,
    noArgsReport.files,
  );
  const actualScript = fs.readFileSync(scriptPath);
  assert.equal(writeReport.script.bytes, actualScript.length);
  assert.equal(writeReport.script.sha256, sha256(actualScript));
});

test('runtime SSH probe is recorded as transport timeout with fail-closed gates', () => {
  const preflight = artifacts['runtime-preflight.json'];
  assert.equal(preflight.liveAccessAvailable, false);
  assert.equal(preflight.approvedTransportAttemptCount, 1);
  assert.equal(preflight.retryAfterTransportTimeoutCount, 0);
  assert.equal(preflight.remoteCommandExecuted, false);
  assert.equal(preflight.remoteStateObserved, false);
  assert.equal(preflight.approvedReadOnlyProbe.exitCode, 255);
  assert.equal(preflight.approvedReadOnlyProbe.durationMilliseconds, 8482);
  assert.equal(preflight.approvedReadOnlyProbe.result, 'transport-timeout');
  assert.equal(preflight.approvedReadOnlyProbe.diagnosticBytes, 66);
  assert.equal(
    preflight.approvedReadOnlyProbe.diagnosticSha256,
    '1577d97faaf8c4433699d8cdc95bb310d6b80806d8001f827f283b0d27fd9373',
  );
  assert.equal(preflight.approvedReadOnlyProbe.streamsSeparated, false);
  assert.equal(
    preflight.localSandboxPreflight.remoteEvidence,
    false,
  );
  assert.equal(
    preflight.localSandboxPreflight.classification,
    'local-sandbox-denial-not-remote-evidence',
  );
  assert.equal(preflight.gates.length, 8);
  assert.equal(
    preflight.gates.every((gate) => gate.status === 'blocked'),
    true,
  );
  assert.equal(preflight.blockedCodes.length, 8);
  assert.equal(preflight.runtimeReplay.executed, false);
  assert.equal(preflight.runtimeReplay.blocked, true);
  assert.equal(preflight.runtimeReplay.liveBehaviorInferred, false);
  assert.equal(
    preflight.historicalVmwareState.recheckedThisRound,
    false,
  );
  assert.equal(
    preflight.historicalVmwareState.lastObservedExecutionState,
    'suspended',
  );
});

test('residual matrix covers all 39 E112/E114 residuals with blocked gates', () => {
  const matrix = artifacts['residual-execution-matrix.json'];
  assert.equal(matrix.residuals.length, 39);
  assert.equal(matrix.residualIds.length, 39);
  assert.equal(new Set(matrix.residualIds).size, 39);
  assert.equal(matrix.summary.total, 39);
  assert.equal(matrix.summary.runtimeOpen, 39);
  assert.equal(matrix.summary.runtimeClosed, 0);
  assert.equal(matrix.summary.executableNow, 0);
  assert.equal(matrix.summary.withOfflineSurrogate, 36);
  assert.equal(matrix.summary.runtimeOnly, 3);
  assert.deepEqual(matrix.summary.byDomain, {
    'camera-d3d': 8,
    'door-event': 8,
    'runtime-web': 4,
    'quest-db': 19,
  });
  assert.deepEqual(
    matrix.residuals
      .filter((entry) => entry.offlineFixtureIds.length === 0)
      .map((entry) => entry.id),
    ['E112-R17', 'E112-R18', 'E114-R20'],
  );
  assert.equal(
    matrix.residuals.every((entry) => (
      entry.runtimeOpen === true
      && entry.runtimeClosed === false
      && entry.executableNow === false
      && entry.offlineSurrogateOnly === true
      && entry.gateDependencies.length > 0
      && entry.gateDependencies.every((gate) => gate.status === 'blocked')
    )),
    true,
  );
  assert.deepEqual(matrix.e149ConsumableRowIdSet, [
    'E149-C01',
    'E149-C02',
    'E149-C03',
    'E149-C04',
    'E149-C05',
    'E149-C06',
    'E149-C07',
    'E149-C08',
    'E149-C09',
    'E149-C10',
  ]);
  assert.equal(
    matrix.residuals.every((entry) => entry.e149ConsumableRowIds.length > 0),
    true,
  );
});

test('camera and D3D offline replay fixtures close only synthetic boundaries', () => {
  const camera = artifacts['camera-d3d-offline-replay.json'];
  assert.equal(camera.syntheticOnly, true);
  assert.equal(camera.runtimeClaim, false);
  assert.equal(camera.modelPolicy.originalClientExecuted, false);
  assert.equal(camera.modelPolicy.originalGpuExecuted, false);
  assert.equal(camera.modelPolicy.liveBehaviorInferred, false);
  assert.equal(camera.runtimeGates.length, 8);
  assert.equal(camera.fixtures.length, 13);
  assert.equal(camera.negativeCases.length, 5);
  assert.equal(
    camera.fixtures.every((entry) => (
      entry.syntheticOnly === true && entry.runtimeClaim === false
    )),
    true,
  );
  const fixtureById = new Map(
    camera.fixtures.map((entry) => [entry.id, entry]),
  );
  assert.deepEqual(fixtureById.get('cam-mode-1-clear').output.events, [
    'clear-active-accumulator-with-null-via-0x004ae640',
    'base-traverse-0x00599e40-mode-1',
  ]);
  assert.deepEqual(fixtureById.get('cam-mode-2-swap').output.events, [
    'save-renderer-active-accumulator',
    'swap-node-accumulator-into-active-slot',
    'accumulator-vcall-0x2c',
    'base-traverse-0x00599e40-mode-2',
    'accumulator-vcall-0x30',
    'restore-renderer-active-accumulator',
  ]);
  assert.equal(
    fixtureById.get('cam-mode-2-swap').output.cameraBindingRead,
    '[[camera+0x1a0]+0x08]',
  );
  assert.equal(
    fixtureById.get('cam-mode-2-null-failclosed').output.failClosed,
    true,
  );
  assert.deepEqual(
    fixtureById.get('sorter-tail-replay').output.replayOrder,
    ['leaf-d', 'leaf-c', 'leaf-b', 'leaf-a'],
  );
  assert.equal(
    fixtureById.get('sorter-flag34-unresolved').output.runtimeValueKnown,
    false,
  );
  assert.equal(
    fixtureById.get('d3d-numeric-ordinal').output.every(
      (entry) => entry.namedEnumAlias === null,
    ),
    true,
  );
  assert.equal(
    fixtureById.get('d3d-raw97-drain-blocked').output.skipped,
    true,
  );
  assert.equal(
    fixtureById.get('d3d-raw97-single-bypass').output.skipped,
    false,
  );
  assert.equal(
    camera.negativeCases.every((entry) => entry.output.failClosed === true),
    true,
  );
  assert.equal(camera.readonlyBoundary.verifierNetworkUsed, false);
  assert.equal(camera.readonlyBoundary.gpuCaptureExecuted, false);
});

test('door, Event, LinkMob and type4 fixtures preserve exact boundaries', () => {
  const door = artifacts['door-event-offline-replay.json'];
  assert.equal(door.syntheticOnly, true);
  assert.equal(door.runtimeClaim, false);
  assert.equal(door.runtimeGates.length, 8);
  assert.equal(door.fixtures.length, 12);
  assert.equal(door.negativeCases.length, 5);
  assert.equal(
    door.negativeCases.every((entry) => (
      entry.output.observedErrorCode === entry.output.expectedErrorCode
    )),
    true,
  );
  const fixtureById = new Map(
    door.fixtures.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    fixtureById.get('door-guard-threshold').output.sent,
    false,
  );
  assert.equal(
    fixtureById.get('door-guard-threshold-pass').output.sent,
    true,
  );
  assert.equal(
    fixtureById.get('door-frame-context-present').output.bytesHex,
    'b38c08000280341207000800',
  );
  assert.equal(
    fixtureById.get('door-frame-context-null').output.buildable,
    false,
  );
  assert.deepEqual(
    fixtureById.get('door-frame-context-null').output.unresolvedOffsets,
    [{ offset: 6, width: 2 }],
  );
  assert.equal(
    fixtureById.get('door-target-resolution').output.announce.action,
    'change-object-status-announce',
  );
  assert.equal(
    fixtureById.get('door-category11-state').output.trigger100.state,
    0x200,
  );
  assert.equal(
    fixtureById.get('door-tick-boundary').output.delta9Exact.state,
    0x200,
  );
  assert.equal(
    fixtureById.get('door-tick-boundary').output.delta9Point001.state,
    0x100,
  );
  assert.deepEqual(
    fixtureById.get('door-attackability').output,
    { 1: true, 5: true, 6: true, 10: true, 11: false, 12: true },
  );
  assert.equal(
    fixtureById.get('event-empty-corpus').output.fabricatedRow,
    false,
  );
  assert.equal(
    Object.values(
      fixtureById.get('linkmob-direct-call-census').output
        .directOrLiteralReferenceCounts,
    ).every((count) => count === 0),
    true,
  );
  assert.equal(
    fixtureById.get('type4-static-boundary').output.mappedType4,
    1075,
  );
  assert.equal(
    fixtureById.get('type4-static-boundary').output.unresolvedType4,
    8,
  );
  assert.equal(
    fixtureById.get('type4-static-boundary').output.nonModernRawType4,
    64,
  );
  assert.equal(
    fixtureById.get('join-specials-static-boundary').output.failedEdges,
    3,
  );
  assert.equal(
    fixtureById.get('join-specials-static-boundary').output.fourthTokenLangCount,
    22,
  );
  assert.equal(
    fixtureById.get('join-specials-static-boundary').output.fourthTokenMissingCount,
    77,
  );
});

test('QST offline plan keeps 3 quests, 22 synthetic steps, null IDs and zero writes', () => {
  const qst = artifacts['qst-offline-replay.json'];
  assert.equal(qst.syntheticOnly, true);
  assert.equal(qst.runtimeClaim, false);
  assert.equal(qst.runtimeGates.length, 19);
  assert.equal(qst.fixtures.length, 6);
  assert.equal(qst.negativeCases.length, 6);
  assert.equal(qst.offlinePlan.quests.length, 3);
  assert.equal(qst.offlinePlan.stepCount, 22);
  assert.equal(qst.offlinePlan.realQuestStepIdsAssigned, 0);
  assert.equal(qst.offlinePlan.databaseRowsEmitted, 0);
  assert.deepEqual(
    qst.offlinePlan.quests.map((quest) => [quest.questId, quest.stepCount]),
    [[100, 5], [124, 8], [125, 9]],
  );
  const steps = qst.offlinePlan.quests.flatMap((quest) => quest.steps);
  assert.equal(steps.length, 22);
  assert.equal(
    steps.every((step) => (
      step.questStepId === null
      && step.idProvenance === null
      && step.rowsToWrite.length === 0
      && step.databaseMutation === false
      && step.runtimeEvaluation === 'not-executed'
    )),
    true,
  );
  assert.deepEqual(
    steps
      .filter((step) => step.inputTypeRaw === 'item')
      .map((step) => [step.questId, step.ordinal, step.inputTypeAlias]),
    [[124, 7, 'giveitem'], [124, 8, 'giveitem']],
  );
  assert.equal(qst.compilerBlockers.count, 7);
  assert.deepEqual(qst.compilerBlockers.codes, [
    'compilequest-c-missing',
    'qsttool-binary-missing',
    'qsttool-directory-binary-missing',
    'queststep-id-formula-missing',
    'newquest-myd-empty',
    'newqueststep-myd-empty',
    'runtime-replay-blocked',
  ]);
  assert.equal(qst.databaseTruth.newQuest.columns, 30);
  assert.equal(qst.databaseTruth.newQuest.recordLength, 213);
  assert.equal(qst.databaseTruth.newQuest.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.newQuestStep.columns, 25);
  assert.equal(qst.databaseTruth.newQuestStep.recordLength, 219);
  assert.equal(qst.databaseTruth.newQuestStep.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.event.columns, 11);
  assert.equal(qst.databaseTruth.event.recordLength, 39);
  assert.equal(qst.databaseTruth.event.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.iCharQuest.deployed.columns.length, 17);
  assert.equal(qst.databaseTruth.iCharQuest.canonicalColumnCount, 8);
  assert.equal(qst.databaseTruth.iCharQuest.deployed.physicalRows, 2);
  assert.equal(
    qst.databaseTruth.iCharQuest.slotValues
      .every((slots) => slots.length === 12 && slots.every((slot) => slot === 0)),
    true,
  );
  assert.equal(qst.databaseTruth.joins.mobCatalogRows, 4350);
  assert.equal(qst.databaseReplayPolicy.writePerformed, false);
  assert.equal(qst.databaseReplayPolicy.databaseMutation, false);
  assert.equal(
    qst.negativeCases.every((entry) => (
      entry.output.observedErrorCode === entry.output.expectedErrorCode
    )),
    true,
  );
  const fixtureById = new Map(
    qst.fixtures.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    fixtureById.get('qst-raw-item-alias').output.count,
    2,
  );
  assert.equal(
    fixtureById.get('qst-no-db-mutation').output.rowsCreated,
    0,
  );
});

test('input pin loader fails closed on missing, size drift and hash drift', () => {
  const pin = SOURCE_PINS[0];
  assert.equal(SOURCE_PINS.length, 15);
  assert.equal(Object.keys(verifyInputPins()).length, 15);
  assert.throws(
    () => verifyInputPins([pin], {
      readFile: () => {
        const error = new Error('missing');
        error.code = 'ENOENT';
        throw error;
      },
    }),
    (error) => error instanceof E156Error && error.code === 'input-missing',
  );
  assert.throws(
    () => verifyInputPins([pin], {
      readFile: () => Buffer.alloc(pin.bytes - 1),
    }),
    (error) => error instanceof E156Error && error.code === 'input-size-mismatch',
  );
  assert.throws(
    () => verifyInputPins([pin], {
      readFile: () => Buffer.alloc(pin.bytes),
    }),
    (error) => error instanceof E156Error && error.code === 'input-sha256-mismatch',
  );
});

test('output tamper, missing file and unexpected file all fail readback', () => {
  const tampered = copyBaseline('tampered');
  fs.appendFileSync(path.join(tampered, 'runtime-preflight.json'), ' ');
  const tamperedRun = runVerifier(['--verify'], tampered);
  assert.notEqual(tamperedRun.status, 0);
  assert.match(
    tamperedRun.stderr,
    /E156Error: output-content-mismatch/,
  );

  const missing = copyBaseline('missing');
  fs.rmSync(path.join(missing, 'manifest.json'));
  const missingRun = runVerifier(['--verify'], missing);
  assert.notEqual(missingRun.status, 0);
  assert.match(
    missingRun.stderr,
    /E156Error: readback-incomplete/,
  );

  const unexpected = copyBaseline('unexpected');
  fs.writeFileSync(path.join(unexpected, 'extra.txt'), 'unexpected\n');
  const unexpectedRun = runVerifier(['--verify'], unexpected);
  assert.notEqual(unexpectedRun.status, 0);
  assert.match(
    unexpectedRun.stderr,
    /E156Error: output-shape-violation/,
  );
  assert.match(unexpectedRun.stderr, /extra\.txt/);
});

test('pure replay helpers and guards reject invalid inputs and never claim runtime', () => {
  assert.equal(
    replayCameraMode({ mode: 3 }).failClosed,
    true,
  );
  assert.equal(
    replayCameraMode({ mode: 2, nodeAccumulator: null }).errorCode,
    'node-accumulator-binding-unresolved',
  );
  assert.equal(
    evaluateCollectGate({ alphaPropertyPresent: false }).action,
    'skip',
  );
  assert.deepEqual(
    replaySorterOrder(['a', 'b']).replayOrder,
    ['b', 'a'],
  );
  assert.equal(mapD3dNumericOrdinal(0x89).namedEnumAlias, null);
  assert.throws(
    () => mapD3dNumericOrdinal(0x88),
    (error) => error instanceof E156Error && error.code === 'd3d-ordinal-unknown',
  );
  assert.equal(
    evaluateRaw97Dispatch({ path: 'drain', statusBits: 0x400000 }).skipped,
    true,
  );
  assert.equal(
    evaluateRaw97Dispatch({ path: 'single', statusBits: 0x400000 }).skipped,
    false,
  );
  assert.throws(
    () => evaluateRaw97Dispatch({ path: 'bad', statusBits: 0 }),
    (error) => error instanceof E156Error && error.code === 'd3d-raw97-path-unknown',
  );
  assert.throws(
    () => buildDoorFrame({
      callerDword: 101,
      context: undefined,
      source: 7,
      target: 8,
    }),
    (error) => error instanceof E156Error && error.code === 'optional-context-undefined',
  );
  assert.equal(
    evaluateDoorTarget({
      source: null,
      targetId: 8,
      target: null,
    }).reason,
    'source-lookup-missed',
  );
  assert.equal(
    transitionDoorState({
      category: 11,
      state: 0x100,
      timestamp: null,
      now: 10,
    }).state,
    0x200,
  );
  assert.equal(
    tickDoorState({
      category: 11,
      state: 0x200,
      deltaSeconds: 9,
    }).state,
    0x200,
  );
  assert.equal(
    tickDoorState({
      category: 11,
      state: 0x200,
      deltaSeconds: 9.01,
    }).state,
    0x100,
  );
  assert.throws(
    () => evaluateEventLookup({ eventId: 1, rows: [] }),
    (error) => error instanceof E156Error && error.code === 'event-corpus-empty',
  );
  assert.throws(
    () => validateType4Census({
      modernRawType4: 10,
      mappedType4: 9,
      unresolvedType4: 2,
      outOfBoundsType4: 0,
    }),
    (error) => error instanceof E156Error && error.code === 'type4-census-mismatch',
  );
  assert.throws(
    () => assertOfflineQstStepPolicy({ questStepId: 1 }),
    (error) => error instanceof E156Error && error.code === 'qst-real-id-forbidden',
  );
  assert.throws(
    () => assertOfflineQstStepPolicy({ databaseMutation: true }),
    (error) => error instanceof E156Error && error.code === 'qst-database-write-forbidden',
  );
  assert.throws(
    () => assertQstCompilerAvailable([{ code: 'compilequest-c-missing' }]),
    (error) => error instanceof E156Error && error.code === 'qst-compile-blocked',
  );
  assert.throws(
    () => validateQstAlias('dance', 'dance'),
    (error) => error instanceof E156Error && error.code === 'qst-input-alias-unknown',
  );
  assert.throws(
    () => validateQstAlias('item', 'getitem'),
    (error) => error instanceof E156Error && error.code === 'qst-input-alias-mismatch',
  );
  assert.throws(
    () => validateQstStepSequence([{ ordinal: 1 }, { ordinal: 3 }]),
    (error) => error instanceof E156Error && error.code === 'qst-ordinal-sequence-invalid',
  );
});

test('argument parser and all manifests keep fail-closed provenance', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(
    () => assertSupportedArguments(['--unknown']),
    (error) => error instanceof E156Error && error.code === 'unsupported-arguments',
  );
  assert.throws(
    () => assertSupportedArguments(['--verify', '--write']),
    (error) => error instanceof E156Error && error.code === 'unsupported-arguments',
  );
  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.readonlyBoundary.verifierNetworkUsed, false);
  assert.equal(manifest.readonlyBoundary.verifierSshUsed, false);
  assert.equal(manifest.readonlyBoundary.externalProbeRemoteExecution, false);
  assert.equal(manifest.readonlyBoundary.databaseMutation, false);
  assert.equal(manifest.readonlyBoundary.compilerExecuted, false);
  assert.equal(manifest.readonlyBoundary.gpuCaptureExecuted, false);
  assert.equal(manifest.readbackContract.inputPinsFailClosed, true);
  assert.equal(manifest.readbackContract.runtimeClaimsFailClosed, true);
  assert.equal(manifest.counts.residuals, 39);
  assert.equal(manifest.counts.gates, 8);
  assert.equal(manifest.counts.qstOfflineSteps, 22);
  assert.equal(manifest.counts.qstRealIds, 0);
  assert.equal(manifest.counts.databaseRowsEmitted, 0);
});

test('Obsidian report records evidence, commands, hashes and open boundaries', () => {
  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E156/);
  assert.match(report, /8,482 ms/);
  assert.match(report, /225\/225/);
  assert.match(report, /checked=6 \/ matched=6/);
  assert.match(report, /39 条/);
  assert.match(report, /22/);
  assert.match(report, /runtimeOpen=39/);
  assert.match(report, /runtimeClaim=false/);
  assert.match(report, /--write/);
  assert.match(report, /--verify/);
  for (const name of expectedOutputNames) {
    assert.match(report, new RegExp(name.replace('.', '\\.')));
  }
  assert.equal(
    report.includes('运行态回放已执行'),
    false,
  );
});
