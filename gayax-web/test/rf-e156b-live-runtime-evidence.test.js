import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BASELINE_OBSERVATION,
  CAPTURED_SNAPSHOT_IDENTITIES,
  CONTROL_BOUNDARY,
  DB_LIVE_SNAPSHOT,
  E156BError,
  GATE_UPDATES,
  LIVE_PROCESS_COUNTS,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  REPORT_RELATIVE_PATH,
  ROUND,
  RUNTIME_LOG_IDENTITIES,
  RUNTIME_PATTERN_COUNTS,
  SOURCE_PINS,
  SSH_CAPTURE,
  ZONE_RUNTIME_ROWS,
  assertSupportedArguments,
  buildArtifacts,
  calculateRuntimeTotals,
  deriveLiveListeners,
  expandZoneRuntimeRows,
  inspectOutputDirectory,
  rejectUnsafeOutputShape,
  verifyExpectedOutputs,
  verifyInputPins,
  verifyLiveObservationInvariants,
} from '../scripts/verify-e156b-live-runtime-evidence.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e156b-live-runtime-evidence.mjs',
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
      GAYAX_E156B_OUTPUT_DIR: outputDirectory,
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

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function clone(value) {
  return structuredClone(value);
}

function expectInvariantFailure(overrides, expectedId) {
  assert.throws(
    () => verifyLiveObservationInvariants(overrides),
    (error) => {
      assert.ok(error instanceof E156BError);
      assert.equal(error.code, 'live-observation-invariant-failed');
      assert.match(error.message, new RegExp(`"id":"${expectedId}"`, 'u'));
      return true;
    },
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e156b-test-'));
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
  assert.equal(verifyResult.stderr, '');
  noArgsResult = runVerifier([], baselineDirectory);
  assert.equal(
    noArgsResult.status,
    0,
    `no-args readback failed\nstdout=${noArgsResult.stdout}\nstderr=${noArgsResult.stderr}`,
  );
  assert.equal(noArgsResult.stderr, '');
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

test('双次 --write 字节一致且输出为自排除 manifest 的六文件 exact-set', () => {
  assert.equal(firstWrite.stdout, secondWrite.stdout);
  assert.deepEqual(baselineHashes, hashDirectory(secondDirectory));
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...expectedOutputNames].sort(),
  );

  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(manifest.evidenceId, 'E156B');
  assert.equal(manifest.parentEvidenceId, 'E156');
  assert.equal(manifest.round, 134);
  assert.equal(manifest.issue, 137);
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...nonManifestNames].sort(),
  );
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);

  for (const name of nonManifestNames) {
    const content = fs.readFileSync(path.join(baselineDirectory, name));
    assert.equal(manifest.files[name].bytes, content.length);
    assert.equal(manifest.files[name].lines, content.toString('utf8').trimEnd().split('\n').length);
    assert.equal(manifest.files[name].sha256, baselineHashes[name]);
    assert.equal(content.toString('utf8').includes(baselineHashes['manifest.json']), false);
    assert.equal(artifacts[name].schema, OUTPUT_SCHEMAS[name]);
    assert.equal(artifacts[name].evidenceId, ROUND.evidenceId);
    assert.equal(artifacts[name].round, ROUND.round);
    assert.equal(artifacts[name].date, ROUND.date);
    assert.equal(artifacts[name].status, ROUND.status);
  }

  const built = buildArtifacts();
  for (const name of expectedOutputNames) {
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
      built.expectedTexts[name],
    );
  }
});

test('--verify 与无参回读均为 45/45 断言、6/6 exact readback', () => {
  const writeReport = parseStdout(firstWrite);
  const verifyReport = parseStdout(verifyResult);
  const noArgsReport = parseStdout(noArgsResult);
  assert.equal(writeReport.mode, 'write');
  assert.equal(verifyReport.mode, 'readback');
  assert.equal(noArgsReport.mode, 'readback');
  assert.equal(verifyResult.stdout, noArgsResult.stdout);
  assert.deepEqual(verifyReport.assertions, {
    total: 45,
    passed: 45,
    failed: 0,
    uniqueIds: 45,
  });
  for (const report of [writeReport, verifyReport, noArgsReport]) {
    assert.equal(report.evidenceId, 'E156B');
    assert.equal(report.round, 134);
    assert.equal(report.issue, 137);
    assert.equal(report.readback.checked, 6);
    assert.equal(report.readback.matched, 6);
    assert.equal(report.readback.manifestSelfExcluded, true);
    assert.equal(report.manifest.sha256, baselineHashes['manifest.json']);
    assert.equal(report.report.path, REPORT_RELATIVE_PATH);
    assert.equal(report.report.outputSetMember, false);
    assert.deepEqual(
      Object.keys(report.files).sort(),
      [...expectedOutputNames].sort(),
    );
    for (const name of expectedOutputNames) {
      assert.equal(report.files[name].sha256, baselineHashes[name]);
    }
  }
  assert.equal(
    verifyReport.readback.entries.every((entry) => entry.matched && entry.bytes > 0),
    true,
  );

  const shape = inspectOutputDirectory(baselineDirectory);
  assert.equal(shape.exists, true);
  assert.equal(shape.directoryError, null);
  assert.deepEqual(shape.entries, [...expectedOutputNames].sort());
  assert.deepEqual(shape.unexpectedEntries, []);
  assert.deepEqual(shape.expectedNonRegularEntries, []);
  assert.deepEqual(shape.missingExpectedEntries, []);
  const expectedTexts = Object.fromEntries(
    expectedOutputNames.map((name) => [
      name,
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
    ]),
  );
  assert.deepEqual(
    verifyExpectedOutputs(baselineDirectory, expectedTexts),
    {
      checked: 6,
      matched: 6,
      entries: expectedOutputNames.map((name) => ({
        name,
        bytes: fs.statSync(path.join(baselineDirectory, name)).size,
        sha256: baselineHashes[name],
        matched: true,
      })),
    },
  );
});

test('18 Zone、46 监听、306 服务进程与运行态日志汇总闭合', () => {
  const serviceMatrix = artifacts['runtime-service-matrix.json'];
  const logObservations = artifacts['runtime-log-observations.json'];
  const expectedZoneIds = ZONE_RUNTIME_ROWS.map((row) => row.zoneId);
  assert.equal(expectedZoneIds.length, 18);
  assert.deepEqual(
    serviceMatrix.zoneRuntimeMatrix.map((row) => row.zoneId),
    expectedZoneIds,
  );
  assert.equal(
    Object.entries(serviceMatrix.live.processCounts)
      .filter(([key]) => key !== 'totalServiceProcesses')
      .map(([, value]) => value)
      .filter((value) => typeof value === 'number')
      .reduce((total, value) => total + value, 0),
    306,
  );
  assert.deepEqual(serviceMatrix.live.processCounts, {
    ...LIVE_PROCESS_COUNTS,
    totalServiceProcesses: 306,
  });
  assert.equal(serviceMatrix.baseline.serviceProcessCount, 0);
  assert.equal(serviceMatrix.baseline.listenerCount, 5);
  assert.equal(serviceMatrix.live.listenerCount, 46);
  assert.equal(serviceMatrix.live.addedListenerCount, 41);
  assert.equal(serviceMatrix.live.addedListeners.length, 41);
  assert.deepEqual(
    serviceMatrix.live.addedListeners,
    deriveLiveListeners(expandZoneRuntimeRows()),
  );
  assert.equal(
    new Set(serviceMatrix.live.addedListeners.map((row) => `${row.address}:${row.port}`)).size,
    41,
  );

  assert.deepEqual(serviceMatrix.totals, {
    zoneCount: 18,
    spawnReal: 15569,
    spawnTinfo: 15324,
    trafficSpawn: 16772,
    trafficNpc: 15569,
    trafficItem: 27,
    npcSampleMissing: 13,
    logBytes: 1122194,
    logLines: 16736,
  });
  assert.equal(
    serviceMatrix.zoneRuntimeMatrix.filter((row) => !row.tinfoMatchesSpawn).length,
    4,
  );
  assert.deepEqual(
    serviceMatrix.zoneRuntimeMatrix
      .filter((row) => row.spawnTinfo === 0)
      .map((row) => row.zoneId),
    ['000', '120', '220', '320', '410', '520'],
  );
  assert.equal(
    serviceMatrix.zoneRuntimeMatrix.every((row) => (
      row.started
      && row.upHostConnected
      && row.zoneStatusOne
      && row.normalShutdown
      && row.initTableErrorCount === 1
    )),
    true,
  );
  assert.equal(serviceMatrix.cleanup.processIdsSignalledWithTerm, 306);
  assert.equal(serviceMatrix.cleanup.processesRemainingAfterTerm, 1);
  assert.equal(serviceMatrix.cleanup.forcedKillAfterTerm, 1);
  assert.deepEqual(serviceMatrix.cleanup.remainingProcessIds, [3334]);
  assert.equal(serviceMatrix.cleanup.serviceProcessesAfterCleanup, 0);
  assert.equal(serviceMatrix.cleanup.listenerCountAfterCleanup, 5);
  assert.equal(serviceMatrix.cleanup.listenerSnapshotByteIdentical, true);
  assert.equal(
    serviceMatrix.cleanup.listenerSnapshotSha256BeforeStart,
    serviceMatrix.cleanup.listenerSnapshotSha256AfterCleanup,
  );
  assert.equal(serviceMatrix.cleanup.databaseStateDelta.rowCountsUnchanged, true);

  assert.deepEqual(logObservations.patternCounts, RUNTIME_PATTERN_COUNTS);
  assert.equal(logObservations.zoneLogIdentities.length, 18);
  assert.equal(
    logObservations.zoneLogIdentities.reduce((sum, row) => sum + row.bytes, 0),
    1122194,
  );
  assert.equal(
    logObservations.zoneLogIdentities.reduce((sum, row) => sum + row.lines, 0),
    16736,
  );
  assert.equal(logObservations.findings.noDoorLinkMobType4EventQuestRuntimeTraceCaptured, true);
  assert.deepEqual(logObservations.findings.activeZonesWithZeroTinfo, ['120', '220', '320', '520']);
  assert.equal(logObservations.findings.zone410ZeroSpawnAndZeroTinfo, true);
  assert.equal(logObservations.findings.totalTrafficItem, 27);
  assert.equal(
    logObservations.serviceLogIdentities.find((entry) => entry.id === 'accountd').normalShutdown,
    true,
  );
  assert.equal(
    logObservations.serviceLogIdentities.find((entry) => entry.id === 'gamed').normalShutdown,
    true,
  );
  assert.equal(
    logObservations.serviceLogIdentities.find((entry) => entry.id === 'launcherA').connectionRefused,
    5,
  );

  const rows = expandZoneRuntimeRows();
  assert.deepEqual(calculateRuntimeTotals(rows), serviceMatrix.totals);
  assert.deepEqual(verifyLiveObservationInvariants().assertions, {
    total: 45,
    passed: 45,
    failed: 0,
    uniqueIds: 45,
  });
});

test('SSH 实时取证、QST/DB 快照与残余门禁保持证据边界', () => {
  const sshCapture = artifacts['ssh-live-capture.json'];
  const qstSnapshot = artifacts['qst-db-live-snapshot.json'];
  const residual = artifacts['residual-gate-update.json'];
  assert.equal(sshCapture.capture.targetHostname, 'test.gayax.com');
  assert.equal(sshCapture.capture.targetAddress, '192.168.150.128');
  assert.equal(sshCapture.capture.login, 'root');
  assert.equal(sshCapture.capture.observedIdentity.uid, 0);
  assert.equal(sshCapture.capture.observedIdentity.user, 'root');
  assert.equal(sshCapture.capture.observedIdentity.hostname, 'test.gayax.com');
  assert.equal(sshCapture.capture.observedIdentity.kernel, 'Linux 2.4.18-3bigmem i686');
  assert.equal(sshCapture.capture.observedIdentity.utcTimestamp, 'Fri Dec 18 02:21:42 UTC 2026');
  assert.equal(sshCapture.capture.remoteExitCode, 0);
  assert.equal(sshCapture.capture.guiUsed, false);
  assert.equal(sshCapture.capture.transport.credentialValueRecorded, false);
  assert.deepEqual(sshCapture.capture.timeline, SSH_CAPTURE.timeline);
  assert.equal(sshCapture.commandBoundary.sshExitCode, 0);
  assert.equal(sshCapture.commandBoundary.guiUsed, false);
  assert.equal(sshCapture.commandBoundary.credentialsRecorded, false);
  assert.equal(sshCapture.commandBoundary.databaseManualWritePerformed, false);
  assert.deepEqual(sshCapture.controlBoundary, CONTROL_BOUNDARY);
  assert.equal(sshCapture.controlBoundary.externalCapturePerformedBeforeVerifier, true);
  for (const [key, value] of Object.entries(CONTROL_BOUNDARY)) {
    if (key === 'externalCapturePerformedBeforeVerifier') continue;
    assert.equal(value, false, key);
  }

  assert.equal(qstSnapshot.boundary.liveDeployedSchemaReadOnly, true);
  assert.equal(qstSnapshot.boundary.isolatedReplica, false);
  assert.equal(qstSnapshot.boundary.saveOrRewardMutationExecuted, false);
  assert.equal(qstSnapshot.boundary.failureInjectionExecuted, false);
  assert.equal(qstSnapshot.boundary.questEngineReplayExecuted, false);
  assert.deepEqual(qstSnapshot.snapshot.columnCounts, {
    ICharQuest: 17,
    Event: 11,
    NewQuest: 30,
    NewQuestStep: 25,
    Quest: 10,
    QuestItem: 16,
  });
  assert.deepEqual(qstSnapshot.snapshot.rowCounts, {
    NewQuest: 0,
    NewQuestStep: 0,
    Event: 0,
    Quest: 5,
    QuestItem: 2,
    ICharQuest: 2,
  });
  assert.deepEqual(qstSnapshot.snapshot.questIds, [1, 2, 5, 129, 2040]);
  assert.deepEqual(qstSnapshot.snapshot.questItemIds, [10, 11]);
  assert.equal(qstSnapshot.snapshot.icharQuestRows.length, 2);
  assert.equal(
    qstSnapshot.snapshot.icharQuestRows.every((row) => (
      row.serverId === 31
      && row.questStepSlots.length === 12
      && row.questStepSlots.every((slot) => slot === 0)
    )),
    true,
  );
  assert.equal(qstSnapshot.snapshot.serverDataDelta.before.status, 'up');
  assert.equal(qstSnapshot.snapshot.serverDataDelta.post.status, 'down');
  assert.equal(qstSnapshot.snapshot.serverDataDelta.rowCountUnchangedAcrossBeforeLivePost, true);
  assert.equal(qstSnapshot.qstCompilerInventory.compilequestMakePresent, true);
  assert.equal(qstSnapshot.qstCompilerInventory.compilequestSourcePresent, false);
  assert.equal(qstSnapshot.qstCompilerInventory.qstToolBinaryPresent, false);
  assert.equal(qstSnapshot.qstCompilerInventory.realQuestStepIdMappingAvailable, false);
  assert.equal(qstSnapshot.interpretation.liveQueryDoesNotCloseQuestSaveReplayResiduals, true);

  assert.deepEqual(residual.gateUpdates, GATE_UPDATES);
  assert.equal(
    residual.gateUpdates.filter((entry) => entry.after === 'closed').map((entry) => entry.id).join(','),
    'E156-G01',
  );
  assert.equal(
    residual.gateUpdates.filter((entry) => entry.after === 'partial').map((entry) => entry.id).join(','),
    'E156-G03,E156-G05',
  );
  assert.equal(
    residual.gateUpdates.filter((entry) => entry.after === 'blocked').length,
    5,
  );
  assert.equal(residual.residualAccounting.priorResidualCount, 39);
  assert.equal(residual.residualAccounting.runtimeOpenCount, 39);
  assert.equal(residual.residualAccounting.runtimeClosedCount, 0);
  assert.deepEqual(residual.residualAccounting.residualsClosedByThisRound, []);
  assert.deepEqual(residual.stillBlockedAcceptance, {
    cameraD3dResiduals: 8,
    doorEventResiduals: 8,
    questDbResiduals: 19,
    runtimeWebResiduals: 4,
  });
});

test('输入 pin 与冻结捕获身份完整：6 输入 + 13 快照 = 19 项身份', () => {
  assert.equal(SOURCE_PINS.length, 6);
  assert.equal(RUNTIME_LOG_IDENTITIES.length, 4);
  assert.equal(CAPTURED_SNAPSHOT_IDENTITIES.length, 13);
  assert.equal(SOURCE_PINS.length + CAPTURED_SNAPSHOT_IDENTITIES.length, 19);

  const verifiedPins = verifyInputPins();
  assert.equal(verifiedPins.length, 6);
  assert.equal(verifiedPins.every((entry) => entry.matched), true);
  assert.deepEqual(
    verifiedPins,
    SOURCE_PINS.map((pin) => ({
      path: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      matched: true,
    })),
  );
  const sshInputPins = artifacts['ssh-live-capture.json'].inputPins;
  assert.deepEqual(sshInputPins, verifiedPins);

  const snapshotIds = CAPTURED_SNAPSHOT_IDENTITIES.map((entry) => entry.id);
  assert.equal(new Set(snapshotIds).size, 13);
  assert.equal(
    CAPTURED_SNAPSHOT_IDENTITIES.every((entry) => (
      entry.bytes > 0 && /^[0-9a-f]{64}$/u.test(entry.sha256)
    )),
    true,
  );
  const snapshotMap = Object.fromEntries(
    CAPTURED_SNAPSHOT_IDENTITIES.map((entry) => [entry.id, entry]),
  );
  assert.equal(snapshotMap['before-listeners'].sha256, snapshotMap['post-listeners'].sha256);
  assert.equal(snapshotMap['before-database'].sha256, snapshotMap['live-database'].sha256);
  assert.notEqual(snapshotMap['before-database'].sha256, snapshotMap['post-database'].sha256);
  assert.equal(snapshotMap['before-date'].bytes, 29);
  assert.equal(snapshotMap['before-date'].sha256, 'b0fddfb86d4bd1f7791013ee0a3ea81034b79f3147ebd3635d132a64061b532d');
  assert.equal(snapshotMap['before-uname'].sha256, '4c96e68b91ab74ab21d771b8c48d7e86f1915a50e628eef15cfa73d4e31421ec');

  assert.equal(
    RUNTIME_LOG_IDENTITIES.every((entry) => (
      /^[0-9a-f]{40}$/u.test(entry.sha1)
      && /^[0-9a-f]{64}$/u.test(entry.sha256)
    )),
    true,
  );
  assert.equal(RUNTIME_LOG_IDENTITIES.every((entry) => entry.bytes > 0 && entry.lines > 0), true);
  assert.equal(
    ZONE_RUNTIME_ROWS.every((row) => (
      /^[0-9a-f]{40}$/u.test(row.sha1)
      && /^[0-9a-f]{64}$/u.test(row.sha256)
      && row.bytes > 0
      && row.lines > 0
    )),
    true,
  );
  assert.equal(
    new Set([
      ...ZONE_RUNTIME_ROWS.map((row) => `zone:${row.zoneId}`),
      ...RUNTIME_LOG_IDENTITIES.map((row) => `log:${row.id}`),
      ...CAPTURED_SNAPSHOT_IDENTITIES.map((row) => `snapshot:${row.id}`),
    ]).size,
    35,
  );
  assert.deepEqual(BASELINE_OBSERVATION.listeners.map((row) => row.port), [32768, 3306, 111, 22, 25]);
  assert.equal(ROUND.status, 'live-shell-db-log-captured-residuals-open');
});

test('运行态不变量对计数、进程、模式、数据库与门禁漂移全部 fail-closed', () => {
  const baseRows = expandZoneRuntimeRows();
  expectInvariantFailure({ processCounts: { ...LIVE_PROCESS_COUNTS, zoned: 17 } }, 'process-zoned-18');
  expectInvariantFailure({
    baseline: { ...BASELINE_OBSERVATION, listenerCount: 4 },
  }, 'total-listener-count-46');
  expectInvariantFailure({
    baseline: { ...BASELINE_OBSERVATION, serviceProcessCount: 1 },
  }, 'baseline-service-processes-zero');
  expectInvariantFailure({ zoneRows: baseRows.slice(0, 17) }, 'zone-count-18');
  expectInvariantFailure({
    zoneRows: baseRows.map((row, index) => (
      index === 1 ? { ...row, started: false } : row
    )),
  }, 'all-zones-started');
  expectInvariantFailure({
    zoneRows: baseRows.map((row, index) => (
      index === 1 ? { ...row, initTableErrorCount: 0 } : row
    )),
  }, 'all-zone-init-table-error-count');
  expectInvariantFailure({
    zoneRows: baseRows.map((row) => (
      row.zoneId === '120' ? { ...row, spawnReal: row.spawnReal - 1 } : row
    )),
  }, 'total-spawn-real');
  expectInvariantFailure({
    zoneRows: baseRows.map((row) => (
      row.zoneId === '000' ? { ...row, spawnTinfo: 1 } : row
    )),
  }, 'tinfo-zero-zones-exact');
  expectInvariantFailure({
    patternCounts: { ...RUNTIME_PATTERN_COUNTS, doorRuntimeTrace: 1 },
  }, 'pattern-door-zero');
  expectInvariantFailure({
    patternCounts: { ...RUNTIME_PATTERN_COUNTS, npcSampleNotFound: 12 },
  }, 'pattern-npc-sample-missing');

  const emptyQuestDb = clone(DB_LIVE_SNAPSHOT);
  emptyQuestDb.rowCounts.NewQuest = 1;
  expectInvariantFailure({ database: emptyQuestDb }, 'db-empty-quest-tables');
  const mutatedSlotsDb = clone(DB_LIVE_SNAPSHOT);
  mutatedSlotsDb.icharQuestRows[0].questStepSlots[0] = 42;
  expectInvariantFailure({ database: mutatedSlotsDb }, 'db-ichar-slots-zero');
  const serverStatusDb = clone(DB_LIVE_SNAPSHOT);
  serverStatusDb.serverDataDelta.post.status = 'up';
  expectInvariantFailure({ database: serverStatusDb }, 'db-server-status-post-down');

  const changedSnapshots = clone(CAPTURED_SNAPSHOT_IDENTITIES);
  changedSnapshots.find((entry) => entry.id === 'post-listeners').sha256 = 'f'.repeat(64);
  expectInvariantFailure({ snapshots: changedSnapshots }, 'baseline-post-netstat-identical');
  const changedGates = GATE_UPDATES.map((entry) => (
    entry.id === 'E156-G01' ? { ...entry, after: 'partial' } : entry
  ));
  expectInvariantFailure({ gates: changedGates }, 'gate-g01-closed');
  const partiallyClosedGates = GATE_UPDATES.map((entry) => (
    entry.id === 'E156-G06' ? { ...entry, after: 'partial' } : entry
  ));
  expectInvariantFailure({ gates: partiallyClosedGates }, 'gate-remaining-five-blocked');
});

test('输出目录门禁拒绝缺件、额外、目录、根/叶 junction、文件根与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  const missingDirectoryResult = runVerifier(['--verify'], missingDirectory);
  assert.equal(missingDirectoryResult.status, 1);
  assert.match(missingDirectoryResult.stderr, /E156BError: readback-incomplete/u);

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'not a directory');
  const fileRootResult = runVerifier(['--verify'], fileRoot);
  assert.equal(fileRootResult.status, 1);
  assert.match(fileRootResult.stderr, /E156BError: output-directory-is-not-a-directory/u);

  const missing = copyBaseline('missing-entry');
  fs.rmSync(path.join(missing, 'manifest.json'));
  const missingResult = runVerifier(['--verify'], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E156BError: readback-incomplete/u);
  assert.match(missingResult.stderr, /manifest\.json/u);

  const extra = copyBaseline('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  const extraResult = runVerifier(['--verify'], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /E156BError: output-shape-violation/u);
  assert.match(extraResult.stderr, /extra\.txt/u);

  const directoryEntry = copyBaseline('directory-entry');
  const replacedFile = path.join(directoryEntry, 'runtime-log-observations.json');
  fs.rmSync(replacedFile);
  fs.mkdirSync(replacedFile);
  const directoryResult = runVerifier(['--verify'], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /E156BError: output-shape-violation/u);
  assert.match(directoryResult.stderr, /runtime-log-observations\.json/u);

  const linkedLeaf = copyBaseline('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'qst-db-live-snapshot.json');
  fs.rmSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const linkedLeafResult = runVerifier(['--verify'], linkedLeaf);
    assert.equal(linkedLeafResult.status, 1);
    assert.match(linkedLeafResult.stderr, /E156BError: output-shape-violation/u);
    assert.match(linkedLeafResult.stderr, /qst-db-live-snapshot\.json/u);
  } finally {
    removeLink(leafPath);
  }

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedRootResult = runVerifier(['--verify'], linkedRoot);
    assert.equal(linkedRootResult.status, 1);
    assert.match(linkedRootResult.stderr, /E156BError: output-directory-is-symlink-or-junction/u);
  } finally {
    removeLink(linkedRoot);
  }

  const tampered = copyBaseline('tampered');
  fs.appendFileSync(path.join(tampered, 'residual-gate-update.json'), ' ');
  const tamperedResult = runVerifier(['--verify'], tampered);
  assert.equal(tamperedResult.status, 1);
  assert.match(tamperedResult.stderr, /E156BError: output-content-mismatch/u);

  const writeExtra = path.join(temporaryRoot, 'write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'keep-me.txt'), 'unchanged\n');
  const writeExtraResult = runVerifier(['--write'], writeExtra);
  assert.equal(writeExtraResult.status, 1);
  assert.match(writeExtraResult.stderr, /E156BError: output-shape-violation/u);
  assert.deepEqual(fs.readdirSync(writeExtra), ['keep-me.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-directory');
  createDirectoryLink(baselineDirectory, unsafeDirectory);
  try {
    assert.throws(
      () => rejectUnsafeOutputShape(inspectOutputDirectory(unsafeDirectory), unsafeDirectory),
      (error) => (
        error instanceof E156BError
        && error.code === 'output-directory-is-symlink-or-junction'
      ),
    );
  } finally {
    removeLink(unsafeDirectory);
  }
});

test('CLI 参数严格限定为无参、--verify 与 --write', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  for (const args of [['--help'], ['--write', '--verify'], ['--verify', 'extra']]) {
    assert.throws(
      () => assertSupportedArguments(args),
      (error) => error instanceof E156BError && error.code === 'unsupported-arguments',
    );
    const result = runVerifier(args, baselineDirectory);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /E156BError: unsupported-arguments/u);
  }
});

test('Obsidian 报告记录 SSH、18 Zone、DB 事实、残余与六份产物指纹', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E156B/u);
  assert.match(report, /#137/u);
  assert.match(report, /45\/45/u);
  assert.match(report, /checked=6 \/ matched=6/u);
  assert.match(report, /test\.gayax\.com/u);
  assert.match(report, /192\.168\.150\.128/u);
  assert.match(report, /2026-12-18T02:21:42Z/u);
  assert.match(report, /2026-12-18T02:24:27Z/u);
  assert.match(report, /306/u);
  assert.match(report, /46/u);
  assert.match(report, /15,569/u);
  assert.match(report, /15,324/u);
  assert.match(report, /16,772/u);
  assert.match(report, /17\/11\/30\/25/u);
  assert.match(report, /runtimeOpenCount=39/u);
  assert.match(report, /runtimeClosedCount=0/u);
  assert.match(report, /E156-G01/u);
  assert.match(report, /E156-G03/u);
  assert.match(report, /E156-G05/u);
  assert.match(report, /E156-G06/u);
  assert.match(report, /--write/u);
  assert.match(report, /--verify/u);
  for (const name of expectedOutputNames) {
    assert.match(report, new RegExp(name.replaceAll('.', '\\.'), 'u'));
    assert.match(report, new RegExp(baselineHashes[name], 'u'));
  }
});
