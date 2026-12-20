import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_BINARY_PIN,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E177Error,
  JSON_OUTPUT_NAMES,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  RAW_CAPTURE_NAMES,
  RAW_CAPTURE_PINS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SERVER_FILE_PINS,
  UPSTREAM_PINS,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  inspectOutputDirectory,
  lineCount,
  loadUpstreamDocuments,
  parseMysqlCapture,
  parseSshCapture,
  rejectUnsafeOutputShape,
  resolveServerHome,
  verifyArtifactInvariants,
  verifyClientBinary,
  verifyExpectedOutputs,
  verifyOriginalServerFiles,
  verifyPinnedFiles,
  verifyRawCaptures,
} from '../scripts/verify-e177-runtime-residual-a-closure.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e177-runtime-residual-a-closure.mjs',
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
let builtArtifacts;
let baselineRawTexts;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E177_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 32 * 1024 * 1024,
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

function physicalRawLineCount(buffer) {
  return buffer.toString('utf8').split(/\r?\n/u).length;
}

function assertInvariantFailure(mutator, expectedId) {
  const documents = structuredClone(builtArtifacts.contentDocuments);
  const inputs = {
    staticPosition: documents['static-original-position.json'],
    liveEvidence: documents['live-ssh-evidence.json'],
    qstDbInput: documents['qst-db-replay-input.json'],
    eventDoorCamera: documents['event-door-camera-matrix.json'],
    residualClosure: documents['residual-closure-matrix.json'],
  };
  mutator(inputs);
  assert.throws(
    () => verifyArtifactInvariants(inputs),
    (error) => {
      assert.ok(error instanceof E177Error);
      assert.equal(error.code, 'artifact-invariant-failed');
      assert.match(error.message, new RegExp(`"id":"${expectedId}"`, 'u'));
      return true;
    },
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e177-test-'));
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
    JSON_OUTPUT_NAMES.map((name) => [name, readJson(name)]),
  );
  builtArtifacts = buildArtifacts();
  baselineRawTexts = Object.fromEntries(
    RAW_CAPTURE_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
    ]),
  );
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('双次 --write 字节一致且输出为自排除 manifest 的八文件 exact-set', () => {
  assert.equal(firstWrite.stdout, secondWrite.stdout);
  assert.deepEqual(baselineHashes, hashDirectory(secondDirectory));
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...expectedOutputNames].sort(),
  );

  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.evidenceId, 'E177');
  assert.equal(manifest.parentEvidenceId, 'E156');
  assert.equal(manifest.round, 158);
  assert.equal(manifest.issue, 171);
  assert.equal(manifest.generatedAt, '2026-12-20T00:00:00.000Z');
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(manifest.fileCount, 8);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(manifest.rawCaptureFiles, [...RAW_CAPTURE_NAMES]);
  assert.deepEqual(manifest.contentFiles, [...CONTENT_OUTPUT_NAMES]);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...nonManifestNames].sort(),
  );
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  assert.equal(manifest.report.path, REPORT_RELATIVE_PATH);
  assert.equal(manifest.report.outputSetMember, false);

  const manifestText = fs.readFileSync(
    path.join(baselineDirectory, 'manifest.json'),
    'utf8',
  );
  assert.equal(manifestText.includes(baselineHashes['manifest.json']), false);

  for (const name of nonManifestNames) {
    const content = fs.readFileSync(path.join(baselineDirectory, name));
    const isRaw = RAW_CAPTURE_NAMES.includes(name);
    const manifestEntry = manifest.files[name];
    assert.equal(manifestEntry.kind, isRaw ? 'raw-capture' : 'content-json');
    assert.equal(manifestEntry.bytes, content.length);
    assert.equal(manifestEntry.sha256, baselineHashes[name]);
    assert.equal(
      manifestEntry.lines,
      isRaw
        ? physicalRawLineCount(content)
        : lineCount(content.toString('utf8')),
    );
    if (isRaw) {
      assert.equal(baselineRawTexts[name], content.toString('utf8'));
      for (const pin of RAW_CAPTURE_PINS) {
        if (pin.name === name) {
          assert.equal(manifestEntry.bytes, pin.bytes);
          assert.equal(manifestEntry.lines, pin.lines);
          assert.equal(manifestEntry.sha256, pin.sha256);
        }
      }
    } else {
      assert.equal(artifacts[name].schema, OUTPUT_SCHEMAS[name]);
      assert.equal(artifacts[name].schemaVersion, 1);
      assert.equal(artifacts[name].evidenceId, ROUND.evidenceId);
      assert.equal(artifacts[name].parentEvidenceId, ROUND.parentEvidenceId);
      assert.equal(artifacts[name].round, ROUND.round);
      assert.equal(artifacts[name].issue, ROUND.issue);
      assert.equal(artifacts[name].date, ROUND.date);
      assert.equal(artifacts[name].routeKey, ROUND.routeKey);
      assert.equal(artifacts[name].status, ROUND.status);
      assert.equal(artifacts[name].generatedAt, '2026-12-20T00:00:00.000Z');
      assert.equal(content.toString('utf8').includes(baselineHashes['manifest.json']), false);
    }
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
      builtArtifacts.expectedTexts[name],
    );
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name)).equals(
        builtArtifacts.expectedBuffers[name],
      ),
      true,
    );
  }
});

test('--verify 与无参回读均为 70/70 断言、8/8 exact readback', () => {
  const writeReport = parseStdout(firstWrite);
  const verifyReport = parseStdout(verifyResult);
  const noArgsReport = parseStdout(noArgsResult);
  assert.equal(writeReport.mode, 'write');
  assert.equal(verifyReport.mode, 'readback');
  assert.equal(noArgsReport.mode, 'readback');
  assert.equal(verifyResult.stdout, noArgsResult.stdout);
  assert.deepEqual(verifyReport.assertions, {
    total: 70,
    passed: 70,
    failed: 0,
    uniqueIds: 70,
  });
  assert.deepEqual(verifyReport.totals, {
    rawCaptures: 2,
    residualCount: 39,
    runtimeOpenCount: 39,
    runtimeClosedCount: 0,
    residualsClosedByThisRound: [],
    gateTotal: 11,
    gateClosed: 3,
    gateBlocked: 8,
    qstSteps: 22,
    qstQuestStepIds: null,
    eventRows: 0,
    spawnGroupRows: 32069,
    spawnGroupNonZeroEventIds: 0,
    doorObjects: 5,
    failedJoinRows: 2,
    implementationRequirements: 9,
  });
  assert.deepEqual(verifyReport.gateSummary, {
    total: 11,
    closed: 3,
    blocked: 8,
  });
  assert.deepEqual(
    verifyReport.gates.filter((gate) => gate.status === 'closed').map((gate) => gate.id),
    ['E177-G01', 'E177-G02', 'E177-G03'],
  );
  assert.equal(
    verifyReport.gates.filter((gate) => gate.status === 'blocked').length,
    8,
  );
  for (const report of [writeReport, verifyReport, noArgsReport]) {
    assert.equal(report.evidenceId, 'E177');
    assert.equal(report.parentEvidenceId, 'E156');
    assert.equal(report.round, 158);
    assert.equal(report.issue, 171);
    assert.equal(report.readback.checked, 8);
    assert.equal(report.readback.matched, 8);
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
      assert.equal(
        report.files[name].path,
        `gayax-web/output/reverse-e177-runtime-residual-a/${name}`,
      );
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
  assert.deepEqual(
    verifyExpectedOutputs(
      baselineDirectory,
      builtArtifacts.expectedTexts,
      builtArtifacts.expectedBuffers,
    ),
    {
      checked: 8,
      matched: 8,
      entries: expectedOutputNames.map((name) => ({
        name,
        bytes: fs.statSync(path.join(baselineDirectory, name)).size,
        sha256: baselineHashes[name],
        matched: true,
      })),
    },
  );
});

test('原版客户端、服务端、QST 与 9 条实现要求均有逐字节锚点', () => {
  const staticDocument = artifacts['static-original-position.json'];
  assert.equal(staticDocument.staticOnly, true);
  assert.equal(staticDocument.runtimeClaim, false);
  assert.equal(staticDocument.originalFilePins.client.bytes, CLIENT_BINARY_PIN.bytes);
  assert.equal(staticDocument.originalFilePins.client.sha1, CLIENT_BINARY_PIN.sha1);
  assert.equal(staticDocument.originalFilePins.client.sha256, CLIENT_BINARY_PIN.sha256);
  assert.equal(staticDocument.originalFilePins.client.matched, true);
  assert.equal(staticDocument.originalFilePins.serverFiles.length, 9);
  assert.equal(
    staticDocument.originalFilePins.serverFiles.every((entry) => entry.matched),
    true,
  );
  assert.equal(UPSTREAM_PINS.length, 14);
  assert.equal(staticDocument.inputPins.length, 14);
  assert.equal(staticDocument.inputPins.every((entry) => entry.matched), true);

  const camera = staticDocument.cameraD3d;
  assert.equal(camera.numericD3dContract.numericOnly, true);
  assert.equal(camera.numericD3dContract.namedEnumAlias, null);
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(camera.numericD3dContract.lightingOrdinalPushSites)
        .map(([ordinal, entry]) => [ordinal, entry.count]),
    ),
    {
      '0x89': 3,
      '0x91': 3,
      '0x93': 3,
      '0x94': 4,
    },
  );
  assert.equal(camera.numericD3dContract.numericVcallSites.length, 10);
  assert.equal(
    camera.numericD3dContract.numericVcallSites.every(
      (entry) => entry.matched && entry.bytes === 'ff91c8000000'
        || entry.matched && entry.bytes === 'ff92c8000000',
    ),
    true,
  );
  assert.equal(camera.numericD3dContract.raw97.queuePathWriteSites.length, 4);
  assert.equal(camera.numericD3dContract.raw97.queuePathCallSites.length, 4);
  assert.equal(camera.numericD3dContract.raw97.wholeTextPushPatternOccurrences, 8);
  assert.equal(
    Object.values(camera.numericD3dContract.canonicalStateStringCounts)
      .every((count) => count === 0),
    true,
  );
  assert.deepEqual(camera.numericD3dContract.boundaryStringCounts, {
    'D3D8.DLL': 1,
    Direct3DCreate8: 1,
  });
  assert.equal(camera.sorterContract.recordBytes, 40);
  assert.equal(camera.sorterContract.constructorFlag34Zero, true);
  assert.deepEqual(camera.sorterContract.sortOrder, [
    'Z',
    'Y',
    'X',
    'final-comparator',
  ]);
  assert.equal(camera.sorterContract.replayOrder, 'tail-to-head');
  assert.equal(camera.functions.sorterCtor.bytes, 58);
  assert.equal(camera.functions.sorterSort.bytes, 510);
  assert.equal(camera.functions.finalComparator.bytes, 327);
  assert.equal(camera.functions.lightingMaterial.bytes, 677);
  assert.equal(camera.anchors.accumulatorAndSorter.every((entry) => entry.matched), true);
  assert.equal(camera.anchors.calls.every((entry) => entry.matched), true);
  assert.equal(camera.anchors.sortOrder.every((entry) => entry.matched), true);

  const door = staticDocument.doorEvent;
  assert.equal(door.clientDoorRequest.producer.address, '0x004502c0');
  assert.equal(door.clientDoorRequest.producer.bytes, 113);
  assert.equal(door.clientDoorRequest.frameBytes, 12);
  assert.equal(door.clientDoorRequest.opcode, '0x8002');
  assert.deepEqual(door.clientDoorRequest.builderInstructionSites, ['0x00450301']);
  assert.equal(door.clientDoorRequest.opcodeU16TextHitCount, 23);
  assert.equal(door.clientDoorRequest.opcodeU32LeTextHitCount, 0);
  assert.equal(door.clientDoorRequest.directCallers.length, 4);
  assert.equal(door.clientDoorRequest.anchors.length, 15);
  assert.equal(door.clientDoorRequest.optionalFieldOffset, 6);
  assert.equal(
    door.clientDoorRequest.optionalFieldStatus,
    'unresolved-uninitialized-when-context14-null',
  );
  assert.deepEqual(
    Object.keys(door.serverDoorState.functions).sort(),
    [
      'DoUpChangeTarget',
      'change_object_status_announce',
      'interpret_single',
      'is_attackable_object',
      'tick_object_door_manage',
    ].sort(),
  );
  assert.deepEqual(door.serverDoorState.state200WriteSites, ['0x080f9feb']);
  assert.deepEqual(door.serverDoorState.state100WriteSites, [
    '0x0806216a',
    '0x080fa00f',
  ]);
  assert.equal(door.serverDoorState.anchors.length, 18);
  assert.equal(door.serverDoorState.callEdges.length, 7);
  assert.deepEqual(door.serverDoorState.stateMachine, {
    initialState: '0x100',
    activatedState: '0x200',
    resetState: '0x100',
    resetCondition: 'elapsed > 9 seconds',
    attackableCategories: [1, 5, 6, 10, 12],
    category11Attackable: false,
  });
  assert.equal(door.eventBoundary.staticType4Modern.rawTotal, 1083);
  assert.equal(door.eventBoundary.staticType4Modern.mapped, 1075);
  assert.equal(door.eventBoundary.staticType4Modern.unresolved, 8);
  assert.equal(door.eventBoundary.staticType4Modern.outOfBounds, 0);
  assert.equal(door.eventBoundary.staticType4NonModern.count, 64);
  assert.deepEqual(door.eventBoundary.staticSpecials, {
    records: 100,
    langTokens: 22,
    lnagTokens: 1,
    missingTokens: 77,
  });

  const qst = staticDocument.qstCompiler;
  assert.deepEqual(qst.summary.questIds, [100, 124, 125]);
  assert.equal(qst.summary.stepCount, 22);
  assert.deepEqual(qst.summary.inputClasses, [
    'getitem',
    'giveitem',
    'gotonpc',
    'killnpc',
    'levelup',
    'money',
    'qna',
  ]);
  assert.equal(qst.summary.rawItemAliasSteps, 2);
  assert.deepEqual(qst.summary.flagCensus, {
    uselast: 2,
    cancel: 3,
    done: 3,
  });
  assert.equal(qst.summary.questStepId, null);
  assert.deepEqual(qst.summary.rowsToWrite, []);
  assert.equal(qst.manual.tagCount, 33);
  assert.deepEqual(qst.manual.duplicateLaterUseTags, [
    'TAG_LATERUSE1',
    'TAG_LATERUSE1',
    'TAG_LATERUSE1',
  ]);
  assert.deepEqual(qst.manual.byteLimits, {
    title: 36,
    description: 210,
    stepDescription: 254,
    question: 254,
    answer: 63,
  });
  assert.equal(qst.compilerInventory.compileQuestSourcePresent, false);
  assert.equal(qst.compilerInventory.qstToolBinaryPresent, false);
  assert.equal(qst.compilerInventory.realQuestStepIdMappingAvailable, false);
  assert.equal(qst.canonicalICharQuestSchema.columnCount, 8);

  assert.equal(staticDocument.implementationRequirements.length, 9);
  assert.deepEqual(
    staticDocument.implementationRequirements.map((entry) => entry.id),
    Array.from({ length: 9 }, (_, index) =>
      `E177-REQ-${String(index + 1).padStart(2, '0')}`),
  );
  assert.equal(
    staticDocument.implementationRequirements.every(
      (entry) =>
        entry.originalLocations.length > 0
        && entry.acceptance.length > 0,
    ),
    true,
  );
});

test('真实只读 SSH/MySQL 捕获冻结主机、空表、门 join 与 schema drift 事实', () => {
  const ssh = artifacts['live-ssh-evidence.json'];
  const sshPin = RAW_CAPTURE_PINS.find(
    (pin) => pin.name === 'ssh-live-runtime-capture.txt',
  );
  assert.deepEqual(ssh.rawCapture, {
    name: sshPin.name,
    role: sshPin.role,
    bytes: sshPin.bytes,
    lines: sshPin.lines,
    sha256: sshPin.sha256,
    matched: true,
  });
  assert.equal(ssh.externalCapture.remoteRecordedUtc, 'Fri Dec 18 11:43:10 UTC 2026');
  assert.equal(ssh.externalCapture.credentialsRecorded, false);
  assert.equal(ssh.externalCapture.writesPerformedByCapture, false);
  assert.equal(ssh.externalCapture.serviceStartStopPerformedByCapture, false);
  assert.equal(ssh.host.uid, 0);
  assert.equal(ssh.host.user, 'root');
  assert.equal(ssh.host.hostname, 'test.gayax.com');
  assert.equal(ssh.host.kernelRelease, '2.4.18-3bigmem');
  assert.equal(ssh.host.architecture, 'i686');
  assert.equal(ssh.baseline.uptimeSeconds, 73664.71);
  assert.equal(ssh.baseline.idleSeconds, 58013.5);
  assert.deepEqual(ssh.baseline.processes, {
    totalLines: 13,
    captureCommandLines: 2,
    mysqldSafeLines: 1,
    mysqldLines: 10,
    mysqldFamilyLines: 11,
    gameOrDisplayProcessLines: 0,
    unexpectedLines: [],
  });
  assert.equal(ssh.baseline.network.listenerCount, 5);
  assert.equal(ssh.baseline.network.establishedCount, 1);
  assert.equal(ssh.baseline.network.gameServiceListenerCount, 0);
  assert.equal(ssh.fileIdentity.binaries.length, 5);
  assert.equal(ssh.fileIdentity.binaries.every((entry) => entry.matchedOriginalPin), true);
  assert.equal(ssh.fileIdentity.qstFiles.length, 4);
  assert.equal(ssh.fileIdentity.qstFiles.every((entry) => entry.matchedOriginalPin), true);
  assert.equal(ssh.fileIdentity.compilerSearch.presence.compileQuestSource, false);
  assert.equal(ssh.fileIdentity.compilerSearch.presence.qstToolBinary, false);
  assert.equal(ssh.fileIdentity.compilerSearch.presence.realQuestStepIdMapping, false);
  assert.equal(ssh.fileIdentity.configSearch.renderConfigFound, false);
  assert.equal(ssh.fileIdentity.stringArtSort.bytes, 254417);
  assert.equal(
    ssh.fileIdentity.stringArtSort.classification,
    'localized-string-id-table-not-render-config',
  );
  assert.deepEqual(ssh.displayAndGpu.driCards, [
    '/dev/dri/card0',
    '/dev/dri/card1',
    '/dev/dri/card2',
    '/dev/dri/card3',
  ]);
  assert.equal(ssh.displayAndGpu.x11SocketDirectoryPresent, false);
  assert.equal(ssh.displayAndGpu.clientDisplaySessionObserved, false);
  assert.equal(ssh.displayAndGpu.gpuCaptureAvailable, false);
  assert.equal(ssh.logObservation.hits.length, 1);
  assert.match(ssh.logObservation.hits[0].message, /target spawn\(id=2122\) not found/u);
  assert.deepEqual(ssh.logObservation.matchedPatternCensus, {
    DoUpChangeTargetTargetMissing: 1,
    liveDoorStateTransition: 0,
    liveEventExecution: 0,
    liveQuestExecution: 0,
    clientSorterOrD3dTrace: 0,
  });
  assert.equal(ssh.runtimeInterpretation.gameServicesRunning, false);
  assert.equal(ssh.runtimeInterpretation.historicalDoorTargetMissingHitObserved, true);
  assert.equal(ssh.runtimeInterpretation.liveDoorStateTransitionObserved, false);
  assert.equal(ssh.runtimeInterpretation.crossProcessCaptureAvailable, false);

  const qstDb = artifacts['qst-db-replay-input.json'];
  const mysqlPin = RAW_CAPTURE_PINS.find(
    (pin) => pin.name === 'mysql-qst-event-door-capture.tsv',
  );
  assert.deepEqual(qstDb.rawCapture, {
    name: mysqlPin.name,
    role: mysqlPin.role,
    bytes: mysqlPin.bytes,
    lines: mysqlPin.lines,
    sha256: mysqlPin.sha256,
    matched: true,
  });
  assert.equal(qstDb.externalCapture.sessionRecordedUtc, 'Fri Dec 18 11:43:31 UTC 2026');
  assert.equal(qstDb.externalCapture.vmLocalTime, '2026-12-18 19:43:31');
  assert.equal(qstDb.externalCapture.unixTimestamp, 1797594211);
  assert.equal(qstDb.externalCapture.databaseWritePerformed, false);
  assert.equal(qstDb.externalCapture.failureInjectionExecuted, false);
  assert.equal(qstDb.externalCapture.isolatedReplicaExecuted, false);
  assert.deepEqual(qstDb.server, {
    version: '5.0.15-standard',
    oldPasswords: 1,
    vmLocalTime: '2026-12-18 19:43:31',
    unixTimestamp: 1797594211,
    datadir: '/var/lib/mysql/',
  });
  assert.deepEqual(qstDb.counts, {
    'CharDev.ICharQuest': 2,
    'NewWorld.NewQuest': 0,
    'NewWorld.NewQuestStep': 0,
    'NewWorld.Event': 0,
    'NewWorld.Quest': 5,
    'NewWorld.QuestItem': 2,
    'NewWorld.Quester': 6,
    'NewWorld.QuestMsg': 2,
    'NewWorld.Object': 1204,
    'NewWorld.ObjectSpawn': 2378,
    'NewWorld.SpawnGroup': 32069,
    'NewWorld.NPCSpawn': 107559,
    'NewWorld.Mob': 4350,
    'NewWorld.ZoneData': 55,
  });
  assert.equal(qstDb.schemas.ICharQuest.columnNames.length, 17);
  assert.equal(qstDb.schemas.Event.columnNames.length, 11);
  assert.equal(qstDb.schemas.NewQuest.columnNames.length, 30);
  assert.equal(qstDb.schemas.NewQuestStep.columnNames.length, 25);
  assert.deepEqual(
    {
      canonical: qstDb.schemaDrift.canonicalColumnCount,
      deployed: qstDb.schemaDrift.deployedColumnCount,
      common: qstDb.schemaDrift.commonColumnCount,
      liveOnly: qstDb.schemaDrift.liveOnlyColumnCount,
      canonicalOnly: qstDb.schemaDrift.canonicalOnlyColumnCount,
    },
    {
      canonical: 8,
      deployed: 17,
      common: 4,
      liveOnly: 13,
      canonicalOnly: 4,
    },
  );
  assert.equal(
    qstDb.schemaDrift.conclusion,
    'live-deployed-schema-confirmed-migration-still-open',
  );
  assert.equal(qstDb.selectedRows.ICharQuest.length, 2);
  assert.equal(qstDb.selectedRows.ICharQuest[0].charId, 5);
  assert.equal(qstDb.selectedRows.ICharQuest[0].completeQuest1SqlNull, true);
  assert.equal(qstDb.selectedRows.ICharQuest[0].completeQuest2SqlNull, true);
  assert.equal(qstDb.selectedRows.ICharQuest[0].completeQuest1RawEmptyString, false);
  assert.equal(qstDb.selectedRows.ICharQuest[0].lastModified, '2026-12-16 13:44:29');
  assert.equal(qstDb.selectedRows.ICharQuest[1].charId, 6);
  assert.equal(qstDb.selectedRows.ICharQuest[1].completeQuest1SqlNull, false);
  assert.equal(qstDb.selectedRows.ICharQuest[1].completeQuest1RawEmptyString, true);
  assert.equal(qstDb.selectedRows.ICharQuest[1].completeQuest2RawEmptyString, true);
  assert.equal(qstDb.selectedRows.ICharQuest[1].completeQuest1Hex.length, 256);
  assert.match(qstDb.selectedRows.ICharQuest[1].completeQuest1Hex, /^0{256}$/u);
  assert.equal(qstDb.selectedRows.ICharQuest[1].lastModified, '2026-12-16 14:31:23');
  assert.equal(
    qstDb.selectedRows.ICharQuest.every(
      (row) =>
        row.serverId === 31
        && row.questStepSlots.length === 12
        && row.questStepSlots.every((slot) => slot === 0),
    ),
    true,
  );
  assert.deepEqual(
    qstDb.selectedRows.Quest.map((row) => row[0]),
    [1, 2, 5, 129, 2040],
  );
  assert.deepEqual(
    qstDb.selectedRows.QuestItem.map((row) => row[0]),
    [10, 11],
  );
  assert.equal(qstDb.qstReplayInput.questStepId, null);
  assert.equal(qstDb.qstReplayInput.idProvenance, null);
  assert.deepEqual(qstDb.qstReplayInput.rowsToWrite, []);
  assert.equal(qstDb.qstReplayInput.databaseMutation, false);
  assert.equal(qstDb.qstReplayInput.runtimeEvaluation, 'not-executed');

  const objectInputs = qstDb.eventAndObjectInputs;
  assert.equal(objectInputs.event.rowCount, 0);
  assert.equal(objectInputs.event.columns.length, 11);
  assert.equal(objectInputs.event.liveFileHashesAreSha1, true);
  assert.equal(objectInputs.event.archivedStaticHashesAreSha256, true);
  assert.deepEqual(
    objectInputs.event.files.map((file) => file.extension),
    ['frm', 'myd', 'myi'],
  );
  assert.equal(objectInputs.spawnGroup.rows, 32069);
  assert.deepEqual(objectInputs.spawnGroup.eventIdCensus, {
    rows: 32069,
    minEventId: 0,
    maxEventId: 0,
    nonZeroEventIdCount: 0,
  });
  assert.deepEqual(
    objectInputs.objectCensus.doorObjects.map((row) => row.objectId),
    [100000, 100003, 204000, 204001, 204002],
  );
  assert.equal(objectInputs.objectCensus.doorObjectSpawns.length, 8);
  assert.equal(
    objectInputs.objectCensus.doorObjectSpawns.every((row) => row.eventId === 0),
    true,
  );
  assert.deepEqual(objectInputs.objectCensus.doorJoinCounts, {
    objectSpawnRows: 8,
    uniqueDoorObjects: 5,
    missingSpawnGroupRows: 0,
  });
  assert.equal(objectInputs.objectCensus.joinFailCounts.checkedObjectSpawnRows, 2378);
  assert.equal(objectInputs.objectCensus.joinFailCounts.missingObjectRows, 1);
  assert.equal(objectInputs.objectCensus.joinFailCounts.missingSpawnGroupRows, 2);
  assert.equal(objectInputs.objectCensus.joinFailCounts.missingEdgeCount, 3);
  assert.deepEqual(
    objectInputs.objectCensus.joinFailCounts.failedRows.map((row) => [
      row.objectSpawnId,
      row.spawnGroupId,
      row.objectId,
      row.matchedObjectId,
      row.matchedSpawnGroupId,
    ]),
    [
      [520002, 5200809, 520002, 520002, null],
      [9900000, 990000, 101, null, null],
    ],
  );
  assert.equal(objectInputs.npcReplay.replayRows.length, 21);
  assert.deepEqual(objectInputs.npcReplay.replayDistinctMobIds, [
    50070,
    50078,
    50079,
    50096,
    50097,
    50099,
    50100,
    50103,
    50107,
    50108,
    50415,
  ]);
  assert.deepEqual(objectInputs.npcReplay.missingSpawnGroup, {
    totalRows: 107559,
    missingRows: 2,
  });
  assert.deepEqual(objectInputs.npcReplay.mobReplayRows, [
    50070,
    50078,
    50096,
    50097,
    50107,
    50108,
    50415,
  ]);

  const dbFile = (remotePath) =>
    qstDb.databaseFiles.find((entry) => entry.remotePath === remotePath);
  assert.equal(dbFile('/var/lib/mysql/NewWorld/Event.frm').sha1, '9360aba6deb5dfa63a9657a2d939a7c5bb8528b5');
  assert.equal(dbFile('/var/lib/mysql/NewWorld/Event.MYI').sha1, '72eea3f112306bd925403fc7f1fce64e78014497');
  assert.equal(dbFile('/var/lib/mysql/NewWorld/Event.MYD').sha1, 'da39a3ee5e6b4b0d3255bfef95601890afd80709');
  assert.equal(dbFile('/var/lib/mysql/CharDev/ICharQuest.frm').sha1, '5f205f04a06a372aafb09e5f03abe666d1051869');
  assert.equal(dbFile('/var/lib/mysql/CharDev/ICharQuest.MYI').sha1, 'd952de3a5e0e3a1cc2129eda7628e1e8707975ed');
  assert.equal(dbFile('/var/lib/mysql/CharDev/ICharQuest.MYD').sha1, 'f2638da7bc630df417f388e209a6058cbb140599');
  assert.equal(qstDb.databaseFiles.length, 18);
  assert.equal(qstDb.tableStatus.length, 6);
  assert.equal(
    qstDb.tableStatus.find((row) => row.name === 'Event').rows,
    0,
  );
  assert.equal(
    qstDb.tableStatus.find((row) => row.name === 'ICharQuest').rows,
    2,
  );
  assert.deepEqual(qstDb.processList, [
    {
      id: 135,
      user: 'newworld',
      host: 'localhost',
      database: null,
      command: 'Query',
      time: 0,
      state: null,
      info: 'SHOW PROCESSLIST',
    },
  ]);
  assert.equal(qstDb.capabilityDecisions.residualClosureEligible, false);
  assert.equal(qstDb.capabilityDecisions.sqlSaveAndSlotRoundTripStillOpen, true);
  assert.equal(qstDb.capabilityDecisions.migrationHistoryStillOpen, true);
});

test('39 条残余全部保持 open，门禁仅关闭只读访问/输入身份 3 项', () => {
  const residual = artifacts['residual-closure-matrix.json'];
  const matrix = artifacts['event-door-camera-matrix.json'];
  assert.equal(residual.residuals.length, 39);
  assert.equal(
    residual.residuals.every(
      (row) =>
        row.runtimeOpen === true
        && row.runtimeClosed === false
        && row.executableNow === false
        && row.closedByThisRound === false,
    ),
    true,
  );
  assert.deepEqual(residual.accounting, {
    priorResidualCount: 39,
    evaluatedResidualCount: 39,
    runtimeOpenCount: 39,
    runtimeClosedCount: 0,
    executableNowCount: 0,
    residualsClosedByThisRound: [],
    sourceCounts: {
      E112: 18,
      E114: 21,
    },
    domainCounts: {
      'door-event': 8,
      'camera-d3d': 8,
      'runtime-web': 4,
      'quest-db': 19,
    },
    blockerCodeCensus: {
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE': 11,
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE': 1,
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE': 4,
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE': 3,
      'RUNTIME-QST-COMPILER-MISSING': 1,
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE': 11,
      'RUNTIME-VALID-CORPUS-UNAVAILABLE': 5,
      'RUNTIME-WEB-PARITY-UNAVAILABLE': 2,
      'RUNTIME-WRITE-REPLAY-UNAVAILABLE': 1,
    },
  });
  assert.equal(
    residual.residuals.some(
      (row) => row.blockedCode === 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
    ),
    false,
  );
  const changed = residual.residuals.filter((row) => row.blockerCodeChanged);
  assert.deepEqual(
    changed.map((row) => [row.id, row.priorBlockedCode, row.blockedCode]),
    [
      [
        'E112-R17',
        'RUNTIME-SSH-TRANSPORT-TIMEOUT',
        'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      ],
      [
        'E114-R21',
        'RUNTIME-SSH-TRANSPORT-TIMEOUT',
        'RUNTIME-WRITE-REPLAY-UNAVAILABLE',
      ],
    ],
  );
  assert.deepEqual(residual.closureDecision.outcome, 'no-runtime-residual-closed');
  assert.equal(residual.gates.length, 11);
  assert.deepEqual(
    residual.gates.filter((gate) => gate.status === 'closed').map((gate) => gate.id),
    ['E177-G01', 'E177-G02', 'E177-G03'],
  );
  assert.equal(
    residual.gates.filter((gate) => gate.status === 'blocked').every(
      (gate) => gate.blocking && gate.blockedCode !== null,
    ),
    true,
  );
  assert.deepEqual(matrix.gateSummary, {
    total: 11,
    closed: 3,
    blocked: 8,
    closedIds: ['E177-G01', 'E177-G02', 'E177-G03'],
    blockedIds: [
      'E177-G04',
      'E177-G05',
      'E177-G06',
      'E177-G07',
      'E177-G08',
      'E177-G09',
      'E177-G10',
      'E177-G11',
    ],
  });
  assert.deepEqual(matrix.closureVerdict, {
    totalResiduals: 39,
    runtimeOpen: 39,
    runtimeClosed: 0,
    residualsClosedByThisRound: [],
    status: 'readonly-evidence-frozen-residuals-open',
  });
  assert.deepEqual(
    matrix.domainMatrix.map((row) => [row.domain, row.residualCount, row.runtimeVerdict]),
    [
      ['camera-d3d', 8, 'all-open'],
      ['door-event', 8, 'all-open'],
      ['quest-db', 19, 'all-open'],
      ['runtime-web', 4, 'all-open'],
    ],
  );
});

test('输入 pin、原版文件、原始捕获、section 与凭据扫描均 fail-closed', () => {
  assert.equal(verifyPinnedFiles(UPSTREAM_PINS).every((entry) => entry.matched), true);
  const client = verifyClientBinary();
  assert.equal(client.bytes, CLIENT_BINARY_PIN.bytes);
  assert.equal(client.sha1, CLIENT_BINARY_PIN.sha1);
  assert.equal(client.sha256, CLIENT_BINARY_PIN.sha256);
  const serverHome = resolveServerHome();
  const serverFiles = verifyOriginalServerFiles(serverHome.absolutePath);
  assert.deepEqual(
    Object.keys(serverFiles).sort(),
    SERVER_FILE_PINS.map((pin) => pin.id).sort(),
  );
  assert.equal(
    Object.values(serverFiles).every((entry) => entry.matched),
    true,
  );

  assert.throws(
    () => loadUpstreamDocuments(path.join(temporaryRoot, 'missing-upstream-root')),
    (error) => (
      error instanceof E177Error
      && error.code === 'upstream-pin-mismatch'
    ),
  );
  assert.throws(
    () => verifyOriginalServerFiles(path.join(temporaryRoot, 'missing-server-home')),
    (error) => (
      error instanceof E177Error
      && error.code === 'original-file-missing'
    ),
  );

  const captureCopy = path.join(temporaryRoot, 'capture-copy');
  fs.mkdirSync(captureCopy);
  for (const pin of RAW_CAPTURE_PINS) {
    fs.copyFileSync(
      path.join(DEFAULT_OUTPUT_DIRECTORY, pin.name),
      path.join(captureCopy, pin.name),
    );
  }
  const validCapture = verifyRawCaptures(captureCopy);
  assert.equal(validCapture.files['ssh-live-runtime-capture.txt'].matched, true);
  assert.equal(validCapture.files['mysql-qst-event-door-capture.tsv'].matched, true);

  fs.appendFileSync(path.join(captureCopy, 'ssh-live-runtime-capture.txt'), '#tamper\n');
  assert.throws(
    () => verifyRawCaptures(captureCopy),
    (error) => (
      error instanceof E177Error
      && error.code === 'raw-capture-pin-mismatch'
    ),
  );
  assert.throws(
    () => verifyRawCaptures(path.join(temporaryRoot, 'missing-capture-directory')),
    (error) => (
      error instanceof E177Error
      && error.code === 'raw-capture-missing'
    ),
  );

  const sshText = baselineRawTexts['ssh-live-runtime-capture.txt'];
  const mysqlText = baselineRawTexts['mysql-qst-event-door-capture.tsv'];
  assert.equal(parseSshCapture(sshText).identity.hostname, 'test.gayax.com');
  assert.equal(parseMysqlCapture(mysqlText).counts['NewWorld.Event'], 0);
  assert.throws(
    () => parseSshCapture(sshText.replace('E177_SESSION_EXIT=0', 'E177_SESSION_EXIT=1')),
    (error) => (
      error instanceof E177Error
      && error.code === 'capture-session-exit-invalid'
    ),
  );
  assert.throws(
    () => parseSshCapture(sshText.replace('E177_SESSION_BEGIN\n', '')),
    (error) => (
      error instanceof E177Error
      && error.code === 'capture-session-marker-invalid'
    ),
  );
  assert.throws(
    () => parseSshCapture(sshText.replace('IDENTITY_BEGIN\n', 'PROCESS_BEGIN\n')),
    (error) => (
      error instanceof E177Error
      && error.code === 'capture-marker-order-invalid'
    ),
  );
  assert.throws(
    () => parseSshCapture(sshText.replace('REMOTE_UTC_END\n', '')),
    (error) => (
      error instanceof E177Error
      && error.code === 'capture-section-end-missing'
    ),
  );
  assert.throws(
    () => parseMysqlCapture(mysqlText.replace('NW_COUNTS_EXIT=0', 'NW_COUNTS_EXIT=1')),
    (error) => (
      error instanceof E177Error
      && error.code === 'capture-section-exit-invalid'
    ),
  );

  assert.doesNotThrow(() => assertNoSecretPatterns('clean readonly evidence line\n', 'clean'));
  const privateKeyHeader = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
  const passwordAssignment = ['password', ': synthetic-value-only'].join('');
  const mysqlPasswordFlag = ['mysql', ['-', 'p', 'SYNTHETIC_VALUE_ONLY'].join('')].join(' ');
  for (const [text, rule] of [
    [privateKeyHeader, 'private-key-block'],
    [passwordAssignment, 'password-assignment'],
    [mysqlPasswordFlag, 'mysql-password-flag'],
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(text, 'synthetic-secret-scan'),
      (error) => (
        error instanceof E177Error
        && error.code === 'secret-pattern-detected'
        && error.message.includes(rule)
      ),
    );
  }
  for (const name of expectedOutputNames) {
    assert.doesNotThrow(() => {
      assertNoSecretPatterns(
        fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
        `output/${name}`,
      );
    });
  }
});

test('70 项不变量对 schema、Event、门禁、残余与别名漂移 fail-closed', () => {
  const documents = structuredClone(builtArtifacts.contentDocuments);
  assert.deepEqual(
    verifyArtifactInvariants({
      staticPosition: documents['static-original-position.json'],
      liveEvidence: documents['live-ssh-evidence.json'],
      qstDbInput: documents['qst-db-replay-input.json'],
      eventDoorCamera: documents['event-door-camera-matrix.json'],
      residualClosure: documents['residual-closure-matrix.json'],
    }).assertions,
    {
      total: 70,
      passed: 70,
      failed: 0,
      uniqueIds: 70,
    },
  );
  assertInvariantFailure(
    ({ staticPosition }) => {
      staticPosition.cameraD3d.numericD3dContract.namedEnumAlias = 'ZEnable';
    },
    'E177-A021-d3d-numeric-only',
  );
  assertInvariantFailure(
    ({ qstDbInput }) => {
      qstDbInput.selectedRows.ICharQuest[0].serverId = 32;
    },
    'E177-A042-icharquest-live-rows',
  );
  assertInvariantFailure(
    ({ qstDbInput }) => {
      qstDbInput.counts['NewWorld.Event'] = 1;
    },
    'E177-A040-mysql-row-counts',
  );
  assertInvariantFailure(
    ({ qstDbInput }) => {
      qstDbInput.eventAndObjectInputs.event.rowCount = 1;
    },
    'E177-A045-live-event-empty',
  );
  assertInvariantFailure(
    ({ residualClosure }) => {
      residualClosure.residuals[0].runtimeOpen = false;
    },
    'E177-A058-all-residuals-open',
  );
  assertInvariantFailure(
    ({ residualClosure }) => {
      residualClosure.residuals.find((row) => row.id === 'E112-R17').blockedCode =
        'RUNTIME-SSH-TRANSPORT-TIMEOUT';
    },
    'E177-A060-no-stale-ssh-blocker',
  );
  assertInvariantFailure(
    ({ eventDoorCamera }) => {
      eventDoorCamera.gateSummary.blocked = 7;
    },
    'E177-A067-event-door-camera-gates',
  );
  for (const [key, value] of Object.entries(READONLY_BOUNDARY)) {
    if ([
      'verifierStaticOnly',
      'liveReadOnlyCapturePresent',
      'externalReadOnlyCapturePerformedBeforeVerifier',
    ].includes(key)) {
      assert.equal(value, true, key);
    } else {
      assert.equal(value, false, key);
    }
  }
});

test('输出目录门禁拒绝缺件、额外、目录、junction、非稳定格式与原始捕获篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  const missingDirectoryResult = runVerifier(['--verify'], missingDirectory);
  assert.equal(missingDirectoryResult.status, 1);
  assert.match(missingDirectoryResult.stderr, /E177Error: readback-incomplete/u);

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'not a directory');
  const fileRootResult = runVerifier(['--verify'], fileRoot);
  assert.equal(fileRootResult.status, 1);
  assert.match(fileRootResult.stderr, /E177Error: output-directory-is-not-a-directory/u);

  const missing = copyBaseline('missing-entry');
  fs.rmSync(path.join(missing, 'manifest.json'));
  const missingResult = runVerifier(['--verify'], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E177Error: readback-incomplete/u);
  assert.match(missingResult.stderr, /manifest\.json/u);

  const extra = copyBaseline('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  const extraResult = runVerifier(['--verify'], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /E177Error: output-shape-violation/u);
  assert.match(extraResult.stderr, /extra\.txt/u);

  const directoryEntry = copyBaseline('directory-entry');
  const replacedFile = path.join(directoryEntry, 'residual-closure-matrix.json');
  fs.rmSync(replacedFile);
  fs.mkdirSync(replacedFile);
  const directoryResult = runVerifier(['--verify'], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /E177Error: output-shape-violation/u);
  assert.match(directoryResult.stderr, /residual-closure-matrix\.json/u);

  const linkedLeaf = copyBaseline('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'qst-db-replay-input.json');
  fs.rmSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const linkedLeafResult = runVerifier(['--verify'], linkedLeaf);
    assert.equal(linkedLeafResult.status, 1);
    assert.match(linkedLeafResult.stderr, /E177Error: output-shape-violation/u);
    assert.match(linkedLeafResult.stderr, /qst-db-replay-input\.json/u);
  } finally {
    removeLink(leafPath);
  }

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedRootResult = runVerifier(['--verify'], linkedRoot);
    assert.equal(linkedRootResult.status, 1);
    assert.match(
      linkedRootResult.stderr,
      /E177Error: output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const tamperedJson = copyBaseline('tampered-json');
  fs.appendFileSync(path.join(tamperedJson, 'event-door-camera-matrix.json'), ' ');
  const tamperedJsonResult = runVerifier(['--verify'], tamperedJson);
  assert.equal(tamperedJsonResult.status, 1);
  assert.match(tamperedJsonResult.stderr, /E177Error: output-content-mismatch/u);

  const nonStable = copyBaseline('non-stable-json');
  const stableName = 'live-ssh-evidence.json';
  const parsed = JSON.parse(
    fs.readFileSync(path.join(nonStable, stableName), 'utf8'),
  );
  fs.writeFileSync(
    path.join(nonStable, stableName),
    `${JSON.stringify(parsed, null, 4)}\n`,
    'utf8',
  );
  const nonStableResult = runVerifier(['--verify'], nonStable);
  assert.equal(nonStableResult.status, 1);
  assert.match(nonStableResult.stderr, /E177Error: output-content-mismatch/u);

  const tamperedRaw = copyBaseline('tampered-raw');
  fs.appendFileSync(path.join(tamperedRaw, 'ssh-live-runtime-capture.txt'), '#\n');
  const tamperedRawResult = runVerifier(['--verify'], tamperedRaw);
  assert.equal(tamperedRawResult.status, 1);
  assert.match(tamperedRawResult.stderr, /E177Error: output-content-mismatch/u);

  const writeExtra = path.join(temporaryRoot, 'write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'keep-me.txt'), 'unchanged\n');
  const writeExtraResult = runVerifier(['--write'], writeExtra);
  assert.equal(writeExtraResult.status, 1);
  assert.match(writeExtraResult.stderr, /E177Error: output-shape-violation/u);
  assert.deepEqual(fs.readdirSync(writeExtra), ['keep-me.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-directory');
  createDirectoryLink(baselineDirectory, unsafeDirectory);
  try {
    assert.throws(
      () => rejectUnsafeOutputShape(inspectOutputDirectory(unsafeDirectory)),
      (error) => (
        error instanceof E177Error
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
      (error) => error instanceof E177Error && error.code === 'unsupported-arguments',
    );
    const result = runVerifier(args, baselineDirectory);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /E177Error: unsupported-arguments/u);
  }
});

test('Obsidian 报告记录只读事实、39 条开放残余与最终指纹', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.doesNotThrow(() => assertNoSecretPatterns(report, 'report'));
  assert.equal(report.includes('AppData'), false);
  assert.match(report, /E177/u);
  assert.match(report, /Issue：`#171`/u);
  assert.match(report, /轮次：`158`/u);
  assert.match(report, /父证据：`E156`/u);
  assert.match(report, /RR-07 \/ RR-14 \/ RR-16/u);
  assert.match(report, /70\/70/u);
  assert.match(report, /checked=8 \/ matched=8/u);
  assert.match(report, /runtimeOpenCount=39/u);
  assert.match(report, /runtimeClosedCount=0/u);
  assert.match(report, /只读|readonly/u);
  assert.match(report, /test\.gayax\.com/u);
  assert.match(report, /5\.0\.15-standard/u);
  assert.match(report, /Fri Dec 18 11:43:10 UTC 2026/u);
  assert.match(report, /Fri Dec 18 11:43:31 UTC 2026/u);
  assert.match(report, /17.*8|8.*17/u);
  assert.match(report, /E177-G01/u);
  assert.match(report, /E177-G11/u);
  assert.match(report, /E112-R17/u);
  assert.match(report, /E114-R21/u);
  assert.match(report, /RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE/u);
  assert.match(report, /RUNTIME-WRITE-REPLAY-UNAVAILABLE/u);
  assert.match(report, /--write/u);
  assert.match(report, /--verify/u);
  for (const name of expectedOutputNames) {
    assert.match(report, new RegExp(name.replaceAll('.', '\\.'), 'u'));
    assert.match(report, new RegExp(baselineHashes[name], 'u'));
  }
  const verifierBuffer = fs.readFileSync(scriptPath);
  const testBuffer = fs.readFileSync(testPath);
  const verifierHash = sha256(verifierBuffer);
  const testHash = sha256(testBuffer);
  const digitsOnly = report.replaceAll(',', '');
  assert.match(digitsOnly, new RegExp(`\\b${verifierBuffer.length}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${testBuffer.length}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${lineCount(verifierBuffer.toString('utf8'))}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${lineCount(testBuffer.toString('utf8'))}\\b`, 'u'));
  assert.match(report, new RegExp(verifierHash, 'u'));
  assert.match(report, new RegExp(testHash, 'u'));
});
