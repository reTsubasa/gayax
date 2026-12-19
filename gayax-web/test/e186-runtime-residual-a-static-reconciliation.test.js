import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CONTENT_OUTPUT_NAMES,
  CURRENT_ROUND_CAPABILITY,
  DEFAULT_OUTPUT_DIRECTORY,
  E186_DEPENDENCY_ORDER,
  E186_IMPLEMENTATION_REQUIREMENTS,
  E186_PROHIBITED_CLAIMS,
  E186Error,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  VERIFIER_SCRIPT_RELATIVE_PATH,
  VERIFIER_TEST_RELATIVE_PATH,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  inspectOutputDirectory,
  lineCount,
  parseCliArguments,
  rejectUnsafeOutputShape,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedFiles,
} from '../scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e186-runtime-residual-a-static-reconciliation.mjs',
);
const testPath = fileURLToPath(import.meta.url);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function bufferIdentity(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function fileIdentity(filePath) {
  return bufferIdentity(fs.readFileSync(filePath));
}

function outputIdentities(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
}

function outputBuffers(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

function runCli(args, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E186_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E186Error: ${code}`, 'u'));
}

function copyOutput(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function workspaceSiblingNoise(directory) {
  const parent = path.dirname(directory);
  const baseName = path.basename(directory);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e186-stage-')
    || entry.startsWith(`${baseName}.gayax-e186-backup-`)
  ));
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    try {
      fs.rmdirSync(linkPath);
    } catch {
      fs.rmSync(linkPath, { recursive: false, force: true });
    }
  }
}

function cloneDocument(name) {
  return structuredClone(baselineArtifacts.contentDocuments[name]);
}

function expectedResidualIds() {
  return [
    ...Array.from({ length: 18 }, (_, index) => (
      `E112-R${String(index + 1).padStart(2, '0')}`
    )),
    ...Array.from({ length: 21 }, (_, index) => (
      `E114-R${String(index + 1).padStart(2, '0')}`
    )),
    ...Array.from({ length: 10 }, (_, index) => (
      `E183-R${String(index + 1).padStart(2, '0')}`
    )),
    ...Array.from({ length: 7 }, (_, index) => (
      `E185-R${String(index + 1).padStart(2, '0')}`
    )),
  ];
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e186-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  baselineRun = runCli(['--write'], baselineDirectory);
  assert.equal(baselineRun.status, 0, baselineRun.stderr);
  baselineHashes = outputIdentities(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e186-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E186 serialization, frozen metadata, 33 pins and input immutability stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E186');
  assert.equal(ROUND.round, 174);
  assert.equal(ROUND.issue, 189);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-14+RR-16');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-14', 'RR-16']);
  assert.deepEqual(
    ROUND.parentEvidenceIds,
    ['E112', 'E114', 'E137', 'E171', 'E177', 'E183', 'E185'],
  );
  assert.equal(
    ROUND.status,
    'static-reconciliation-complete-runtime-residuals-open',
  );
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierSshUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedIndexModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.deepEqual(CURRENT_ROUND_CAPABILITY, {
    evidenceId: 'E186',
    runtimeCaptureAvailableToThisRound: false,
    externalLiveCapturePerformedThisRound: false,
    sshReadonlyCredentialAvailableInExecutionEnvelope: false,
    blockerCode: 'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
    fallbackMode: 'local-static-reconciliation-only',
    fallbackPreservesFrozenBaseline: true,
    autoDowngradePolicy: 'none',
    reason:
      'No usable read-only SSH credential or synchronized client/server/GPU capture session was available to this round; no credential material is read, persisted or emitted.',
  });

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'runtime-residual-ledger.json',
    'web-gap-contract.json',
    'readonly-capture-plan.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 6);
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e186-runtime-residual-a-static-reconciliation',
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e186-runtime-residual-a-static-reconciliation',
    ),
  );
  assert.equal(
    VERIFIER_SCRIPT_RELATIVE_PATH,
    'gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs',
  );
  assert.equal(
    VERIFIER_TEST_RELATIVE_PATH,
    'gayax-web/test/e186-runtime-residual-a-static-reconciliation.test.js',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-174-RR-06-RR-07-RR-14-RR-16-E186-运行态残余A静态重算与Web缺口审计.md',
  );

  assert.equal(INPUT_PINS.length, 33);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 33);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 33);
  assert.deepEqual(INPUT_PINS.slice(-7).map((pin) => pin.id), [
    'e112-evidence',
    'e114-quest-engine-contract',
    'e177-report',
    'e183-report',
    'e185-report',
    'e137-report',
    'e171-report',
  ]);
  const pinsBefore = verifyPinnedFiles();
  assert.equal(pinsBefore.length, 33);
  assert.ok(pinsBefore.every((row) => row.matched === true));
  assert.deepEqual(
    pinsBefore.map((row) => [row.id, row.path, row.bytes, row.lines, row.sha256]),
    INPUT_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );

  const secondBuild = buildArtifacts({ rootDirectory: repoRoot });
  assert.equal(secondBuild.invariants.assertions.total, 64);
  assert.equal(secondBuild.invariants.assertions.passed, 64);
  assert.equal(secondBuild.invariants.assertions.failed, 0);
  assert.equal(secondBuild.invariants.assertions.uniqueIds, 64);
  assert.deepEqual(
    secondBuild.expectedBuffers['manifest.json'],
    baselineArtifacts.expectedBuffers['manifest.json'],
  );
  assert.deepEqual(verifyPinnedFiles(), pinsBefore);
});

test('E186 aggregates all 56 parent residuals without closing any runtime row', () => {
  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  const ledger = baselineArtifacts.contentDocuments['runtime-residual-ledger.json'];
  assert.equal(evidence.evidenceGrade, 'C');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.deepEqual(evidence.upstreamCrossCheck.E112, {
    pinId: 'e112-evidence',
    residualCount: 18,
    runtimeOpenCount: 18,
  });
  assert.deepEqual(evidence.upstreamCrossCheck.E114, {
    pinId: 'e114-quest-engine-contract',
    residualCount: 21,
    runtimeOpenCount: 21,
  });
  assert.equal(evidence.upstreamCrossCheck.E177.residualCount, 39);
  assert.equal(evidence.upstreamCrossCheck.E177.runtimeOpenCount, 39);
  assert.equal(evidence.upstreamCrossCheck.E177.runtimeClosedCount, 0);
  assert.equal(evidence.upstreamCrossCheck.E177.gateSummary.total, 11);
  assert.equal(evidence.upstreamCrossCheck.E177.gateSummary.closed, 3);
  assert.equal(evidence.upstreamCrossCheck.E177.gateSummary.blocked, 8);
  assert.deepEqual(evidence.upstreamCrossCheck.manifestCrossChecks, [
    { manifestId: 'e177-manifest', checked: 7, matched: 7, selfExcluded: true },
    { manifestId: 'e183-manifest', checked: 6, matched: 6, selfExcluded: true },
    { manifestId: 'e185-manifest', checked: 5, matched: 5, selfExcluded: true },
  ]);
  assert.deepEqual(evidence.totals, {
    inputPins: 33,
    upstreamEvidenceFiles: 21,
    webSourceFiles: 5,
    referencePins: 7,
    parentRuntimeResiduals: 39,
    zoneCrossCheckResiduals: 10,
    materialControllerResiduals: 7,
    parentResiduals: 56,
    runtimeOpenResiduals: 56,
    runtimeClosedResiduals: 0,
    e177ClosedGates: 3,
    e177BlockedGates: 8,
    webGapFindings: 5,
    capturePrerequisites: 7,
    captureOperations: 7,
    implementationRequirements: 10,
    crosslinks: 52,
  });
  assert.deepEqual(
    evidence.sourceSnapshots.map((source) => source.id),
    [
      'web-realtime',
      'web-db',
      'web-npc-gameplay',
      'web-travel-network',
      'web-map-zone-authority',
    ],
  );
  assert.equal(new Set(evidence.sourceAnchorIds).size, 28);
  assert.equal(evidence.sourceAnchorIds.length, 28);

  assert.equal(ledger.rows.length, 56);
  assert.equal(new Set(ledger.rows.map((row) => row.id)).size, 56);
  assert.deepEqual(
    new Set(ledger.rows.map((row) => row.id)),
    new Set(expectedResidualIds()),
  );
  assert.ok(ledger.rows.every((row) => (
    row.status === 'open'
      && row.runtimeOpen === true
      && row.runtimeClosed === false
      && row.primaryBlockerCode.length > 0
      && row.blockerCodes.includes(row.primaryBlockerCode)
      && row.gateIds.length > 0
      && row.acceptance.length > 0
      && row.upstreamRef.includes(row.id)
  )));
  assert.deepEqual(ledger.sourceCounts, { E177: 39, E183: 10, E185: 7 });
  assert.deepEqual(ledger.parentEvidenceCounts, { E177: 39, E183: 10, E185: 7 });
  assert.deepEqual(ledger.workstreamCounts, {
    'camera-material-d3d': 8,
    'door-event-qst-db': 27,
    'environment-material-controller': 7,
    'web-runtime-parity': 4,
    'world-zone-travel': 10,
  });
  assert.deepEqual(ledger.primaryBlockerCensus, {
    'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE': 11,
    'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE': 1,
    'RUNTIME-DATABASE-REPLICA-UNAVAILABLE': 4,
    'RUNTIME-GPU-CAPTURE-UNAVAILABLE': 3,
    'RUNTIME-QST-COMPILER-MISSING': 1,
    'RUNTIME-SERVER-CAPTURE-UNAVAILABLE': 11,
    'RUNTIME-VALID-CORPUS-UNAVAILABLE': 5,
    'RUNTIME-WEB-PARITY-UNAVAILABLE': 2,
    'RUNTIME-WRITE-REPLAY-UNAVAILABLE': 1,
  });
  assert.deepEqual(ledger.gateSummary, {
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
  assert.equal(ledger.crosslinkCount, 52);
  assert.equal(ledger.crosslinkedAdditionalCount, 17);
  assert.equal(
    ledger.rows
      .filter((row) => row.parentEvidenceId !== 'E177')
      .reduce((count, row) => count + row.crosslinkIds.length, 0),
    52,
  );
  assert.equal(
    ledger.rows.reduce((count, row) => count + row.crosslinkIds.length, 0),
    104,
  );
  assert.ok(
    ledger.rows
      .filter((row) => row.parentEvidenceId !== 'E177')
      .every((row) => row.crosslinkIds.length > 0),
  );
  assert.deepEqual(ledger.closureDecision, {
    outcome: 'no-parent-runtime-residual-closed',
    parentResidualCount: 56,
    runtimeOpenCount: 56,
    runtimeClosedCount: 0,
    residualsClosedByE186: [],
    staticReconciliationOnly: true,
    currentRoundBlockerCode: 'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
    reason:
      'E186 reconciles frozen E177/E183/E185 static evidence and current Web source gaps without claiming a new runtime, GPU, database-write, client or cross-process capture.',
  });
  assert.equal(ledger.prohibitedClaims.length, 6);

  const facts = ledger.staticFacts;
  assert.deepEqual(facts.cameraAndMaterial.alphaFlags, { 4109: 1, 13036: 2 });
  assert.deepEqual(facts.cameraAndMaterial.zBufferFlags, { 1: 1, 3: 7 });
  assert.equal(facts.cameraAndMaterial.targetNifCount, 7);
  assert.equal(facts.cameraAndMaterial.shapeCount, 8);
  assert.equal(facts.cameraAndMaterial.vertexCount, 833);
  assert.equal(facts.cameraAndMaterial.triangleCount, 934);
  assert.equal(facts.cameraAndMaterial.uvSetCount, 12);
  assert.equal(facts.cameraAndMaterial.shapesWithStencil, 0);
  assert.equal(facts.cameraAndMaterial.uvControllerCount, 4);
  assert.equal(facts.cameraAndMaterial.uvEndTime, 6.6666669845581055);
  assert.equal(facts.cameraAndMaterial.keyframeNonEmptyCount, 0);
  assert.equal(facts.cameraAndMaterial.particleSlotCount, 55);
  assert.equal(facts.cameraAndMaterial.particleFiniteRecordCount, 26);
  assert.equal(facts.cameraAndMaterial.particleNonFiniteRecordCount, 29);
  assert.equal(facts.cameraAndMaterial.particleOutOfRangeSlotIndexCount, 40);
  assert.equal(facts.cameraAndMaterial.runtimeMaterialObserved, false);
  assert.equal(facts.cameraAndMaterial.runtimeControllerObserved, false);
  assert.equal(facts.doorsEventsAndQuests.deployedICharQuestColumnCount, 17);
  assert.equal(facts.doorsEventsAndQuests.canonicalICharQuestColumnCount, 8);
  assert.equal(facts.doorsEventsAndQuests.qstStepCount, 22);
  assert.equal(facts.doorsEventsAndQuests.qstQuestStepId, null);
  assert.equal(facts.doorsEventsAndQuests.eventRowCount, 0);
  assert.equal(facts.doorsEventsAndQuests.spawnGroupRowCount, 32069);
  assert.equal(facts.doorsEventsAndQuests.spawnGroupNonZeroEventIdCount, 0);
  assert.equal(facts.worldAndTravel.clientZoneCount, 49);
  assert.equal(facts.worldAndTravel.activeZoneCount, 17);
  assert.equal(facts.worldAndTravel.legacySplitZoneCount, 29);
  assert.equal(facts.worldAndTravel.shadowZoneCount, 1);
  assert.equal(facts.worldAndTravel.placeholderZoneCount, 2);
  assert.equal(facts.worldAndTravel.splitComparedRowCount, 47);
  assert.equal(facts.worldAndTravel.splitDivergentRowCount, 43);
  assert.equal(facts.worldAndTravel.splitParityRowCount, 4);
  assert.equal(facts.worldAndTravel.portalRowCount, 42);
  assert.equal(facts.worldAndTravel.portalConsumedRowCount, 6);
  assert.equal(facts.worldAndTravel.portalUnconsumedRowCount, 36);
  assert.equal(facts.worldAndTravel.zoningPointRowCount, 110);
  assert.equal(facts.worldAndTravel.gateCount, 36);
  assert.equal(facts.worldAndTravel.gateRuntimeOpenComponentCount, 216);
  assert.equal(facts.worldAndTravel.canonical499LayerCount, 11);
  assert.equal(facts.worldAndTravel.addedSeamCount, 3);
  assert.equal(facts.worldAndTravel.height410RowFlippedExact, 404694);
  assert.equal(facts.worldAndTravel.height410Samples, 410881);
  assert.equal(facts.worldAndTravel.base410ExactRgbPixels, 4672);
  assert.equal(facts.worldAndTravel.shadow420OwnershipStatus, 'unproven');
  assert.equal(facts.currentWeb.anchoredSourceFileCount, 5);
  assert.equal(facts.currentWeb.matchedAnchorCount, 28);
  assert.equal(facts.currentWeb.originalProtocolTokenCount, 0);
  assert.equal(facts.currentWeb.rawNifStateAuditOnly, true);
});

test('E186 Web gap contract freezes source anchors, temporary quests, SQLite schema and absent door tokens', () => {
  const webGap = baselineArtifacts.contentDocuments['web-gap-contract.json'];
  const ledger = baselineArtifacts.contentDocuments['runtime-residual-ledger.json'];
  const rowIds = new Set(ledger.rows.map((row) => row.id));
  assert.deepEqual(
    webGap.findings.map((finding) => [finding.id, finding.area]),
    [
      ['E186-W01', 'quest-engine-and-persistence-contract'],
      ['E186-W02', 'portal-door-travel-protocol'],
      ['E186-W03', 'environment-material-controller-consumption'],
      ['E186-W04', 'zone-identity-resolver-and-travel-authority'],
      ['E186-W05', 'runtime-cross-process-evidence-gap'],
    ],
  );
  assert.ok(webGap.findings.every((finding) => (
    finding.status === 'open'
      && finding.runtimeClosed === false
      && finding.runtimeClaim === false
      && finding.evidenceGrade === 'C'
      && finding.relatedResidualIds.length > 0
      && finding.relatedResidualIds.every((id) => rowIds.has(id))
      && finding.requiredEvidence.length > 0
      && finding.blockerCodes.length > 0
      && finding.prohibitedShortcut.length > 0
  )));
  assert.deepEqual(webGap.summary, {
    findingCount: 5,
    openFindingCount: 5,
    runtimeClosedFindingCount: 0,
    runtimeClaim: false,
    staticOnly: true,
  });
  assert.equal(webGap.sourceContract.sourcePinCount, 5);
  assert.equal(webGap.sourceContract.anchorCount, 28);
  assert.equal(webGap.sourceContract.anchors.length, 28);
  assert.ok(webGap.sourceContract.anchors.every((anchor) => (
    anchor.matched === true
      && anchor.line > 0
      && anchor.sha256.length === 64
  )));
  const anchorsById = Object.fromEntries(
    webGap.sourceContract.anchors.map((anchor) => [anchor.id, anchor]),
  );
  assert.equal(anchorsById['realtime-quest-list'].line, 1840);
  assert.equal(anchorsById['realtime-translocate-lock'].line, 2242);
  assert.equal(anchorsById['db-character-quests-table'].line, 282);
  assert.equal(anchorsById['npc-temporary-quest-id'].line, 26);
  assert.equal(anchorsById['map-active-zone-ids'].line, 89);
  assert.deepEqual(
    webGap.sourceContract.protocolTokenSearch.map((row) => row.token),
    [
      '0x8002',
      'b38c',
      'DoUpChangeTarget',
      'change_object_status_announce',
      'QuestStepID01',
      'QuestStepID12',
      'CompleteQuest1',
      'ActiveQuest1Id',
    ],
  );
  assert.ok(
    webGap.sourceContract.protocolTokenSearch.every(
      (row) => row.present === false,
    ),
  );
  assert.deepEqual(webGap.sourceContract.temporaryQuestEngine, {
    source: 'web-replica-temporary',
    temporaryQuestCount: 1,
    temporaryQuestIds: ['sandbox-frontier-trial'],
    missingOriginalQuestTables: true,
    environmentRuntimeQuestEnginePresent: false,
  });
  assert.deepEqual(webGap.sourceContract.sqliteQuestSchema, {
    table: 'character_quests',
    columnCount: 8,
    columns: [
      'character_id',
      'quest_id',
      'status',
      'progress_json',
      'accepted_at',
      'updated_at',
      'ready_at',
      'rewarded_at',
    ],
    originalQuestStepColumnsPresent: 0,
    deployedICharQuestColumnCount: 17,
    canonicalICharQuestColumnCount: 8,
    schemaMatchesDeployedICharQuest: false,
  });
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol.usesWebPortalAndTravelNetwork,
    true,
  );
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol.usesInFlightTranslocateLock,
    true,
  );
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol.usesPersistentTicketEvaluation,
    true,
  );
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol.original0x8002FrameImplemented,
    false,
  );
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol
      .originalCategory11DoorStateImplemented,
    false,
  );
  assert.equal(
    webGap.sourceContract.travelAndDoorProtocol.originalEventTriggerWiringPresent,
    false,
  );
  assert.equal(
    webGap.sourceContract.materialControllerAuthority
      .currentWorkingTreeW068FilesPinnedByE186,
    false,
  );
  assert.equal(
    webGap.sourceContract.materialControllerAuthority.rawNifStateAuditOnly,
    true,
  );
  assert.equal(
    webGap.sourceContract.materialControllerAuthority
      .gpuMaterialStateConsumptionProven,
    false,
  );
  assert.deepEqual(webGap.staticEvidenceSnapshot.environmentMaterial, {
    evidenceGrade: 'C',
    targetNifCount: 7,
    shapeCount: 8,
    shapesWithStencil: 0,
    alphaFlags: { 4109: 1, 13036: 2 },
    zBufferFlags: { 1: 1, 3: 7 },
    uvControllerCount: 4,
    uvEndTime: 6.6666669845581055,
    keyframeNonEmptyCount: 0,
    particleSlotCount: 55,
    particleFiniteRecordCount: 26,
    particleNonFiniteRecordCount: 29,
    particleOutOfRangeSlotIndexCount: 40,
    runtimeMaterialOrPixelResultObserved: false,
    noSorterConsumerClosed: false,
    explicitZBufferRuntimeObjectPathClosed: false,
    stencilAbsenceDefaultPathClosed: false,
    originalClientPlaybackObserved: false,
  });
  assert.deepEqual(webGap.staticEvidenceSnapshot.worldAndTravel, {
    clientZoneCount: 49,
    activeZoneCount: 17,
    legacySplitZoneCount: 29,
    shadowZoneCount: 1,
    placeholderZoneCount: 2,
    splitResolverDivergentCount: 43,
    portalRowCount: 42,
    portalUnconsumedRowCount: 36,
    gateCount: 36,
    gateRuntimeOpenComponentCount: 216,
  });
  assert.deepEqual(
    webGap.prohibitedClaims,
    [
      'Current Web quest/travel/material source inspection proves original runtime behavior.',
      'A static gap inventory authorizes product cutover or residual closure.',
      'No-current-round-capture means runtime unavailable rather than runtime parity established.',
    ],
  );
});

test('E186 read-only capture plan stays placeholder-only, ordered and fail-closed', () => {
  const plan = baselineArtifacts.contentDocuments['readonly-capture-plan.json'];
  assert.equal(plan.staticOnly, true);
  assert.equal(plan.runtimeClaim, false);
  assert.deepEqual(plan.currentRoundCapability, CURRENT_ROUND_CAPABILITY);
  assert.deepEqual(plan.credentialPolicy, {
    credentialValuesEmbedded: false,
    credentialValuesReadByVerifier: false,
    credentialValuesRecorded: false,
    secretStore: 'external-only',
    placeholderStyle: 'angle-bracket',
    passwordFlagsAllowed: false,
    privateKeyContentAllowed: false,
    connectionUriWithSecretAllowed: false,
    deployedDatabaseWritesAllowed: false,
  });
  assert.deepEqual(plan.executionPolicy, {
    verifierExecutesOperations: false,
    requiresExternalApproval: true,
    allTemplatesSanitizedForPlaceholders: true,
    readOnlyFirst: true,
    isolatedReplicaRequiredForWrites: true,
    captureEpochRequiredForParity: true,
    autoDowngradeAllowed: false,
  });
  assert.equal(plan.prerequisites.length, 7);
  assert.deepEqual(
    plan.prerequisites.map((row) => row.id),
    [
      'E186-P01',
      'E186-P02',
      'E186-P03',
      'E186-P04',
      'E186-P05',
      'E186-P06',
      'E186-P07',
    ],
  );
  assert.ok(plan.prerequisites.every((row) => (
    row.item.length > 0
      && row.secretHandling.length > 0
      && row.targetClass.length > 0
  )));
  assert.equal(plan.operations.length, 7);
  assert.deepEqual(
    plan.operations.map((operation) => operation.id),
    [
      'E186-C01',
      'E186-C02',
      'E186-C03',
      'E186-C04',
      'E186-C05',
      'E186-C06',
      'E186-C07',
    ],
  );
  assert.deepEqual(
    plan.operations.map((operation) => operation.primaryBlockerCode),
    [
      'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    ],
  );
  assert.ok(plan.operations.every((operation) => (
    operation.status === 'blocked-external-capture-required'
      && operation.verifierExecuted === false
      && operation.runtimeClaim === false
      && operation.commands.length > 0
      && operation.commands.every((command) => (
        command.includes('<approved-') || command.includes('<external-')
      ))
      && operation.allowedModes.length > 0
      && operation.evidenceActions.length > 0
      && operation.acceptance.length > 0
      && operation.stopCondition.length > 0
      && operation.gateIds.length > 0
  )));
  const commandText = plan.operations
    .flatMap((operation) => operation.commands)
    .join('\n');
  assert.doesNotMatch(commandText, /password\s*=/iu);
  assert.doesNotMatch(commandText, /Bearer\s+/u);
  assert.doesNotMatch(commandText, /-----BEGIN/u);
  assert.doesNotMatch(commandText, /mysql:\/\/[^:\s/@]+:[^@\s]+@/iu);
  assertNoSecretPatterns(commandText, 'e186-capture-commands');
  assert.deepEqual(plan.coverage, {
    operationCount: 7,
    expectedBlockedGateCount: 8,
    blockedGateCount: 8,
    runsWithoutCredentials: 6,
    coveredBlockedGateIds: [
      'E177-G04',
      'E177-G05',
      'E177-G06',
      'E177-G07',
      'E177-G08',
      'E177-G09',
      'E177-G10',
      'E177-G11',
    ],
    coveredE177GateIds: [
      'E177-G01',
      'E177-G03',
      'E177-G04',
      'E177-G05',
      'E177-G06',
      'E177-G07',
      'E177-G08',
      'E177-G09',
      'E177-G10',
      'E177-G11',
    ],
    primaryBlockerCodes: [
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
    ],
  });
  assert.deepEqual(plan.minimalReadOnlyOrder, [
    'E186-C01',
    'E186-C06',
    'E186-C05',
    'E186-C02',
    'E186-C03',
    'E186-C04',
    'E186-C07',
  ]);
  assert.deepEqual(plan.failureFallback, {
    preserveExistingBaseline: true,
    closeNoResidualsOnFailure: true,
    reportBlockerWithSanitizedIdentity: true,
    retryOnlyAfterExternalPrerequisiteChange: true,
    prohibitedFallback:
      'Do not replace missing runtime capture with static inference, synthetic frames or credential probing.',
  });
});

test('E186 implementation contract, manifest and invariant gate reject mutation', () => {
  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  const ledger = baselineArtifacts.contentDocuments['runtime-residual-ledger.json'];
  const webGap = baselineArtifacts.contentDocuments['web-gap-contract.json'];
  const capture = baselineArtifacts.contentDocuments['readonly-capture-plan.json'];
  const implementation =
    baselineArtifacts.contentDocuments['implementation-contract.json'];

  assert.deepEqual(evidence.totals, baselineArtifacts.totals);
  assert.deepEqual(
    implementation.residualSummary,
    {
      total: 56,
      open: 56,
      closedByE186: 0,
      ids: ledger.rows.map((row) => row.id),
    },
  );
  assert.equal(implementation.staticReconciliationOutcomes.length, 7);
  assert.equal(implementation.implementationRequirements.length, 10);
  assert.deepEqual(
    implementation.implementationRequirements.map((row) => row.id),
    Array.from({ length: 10 }, (_, index) => (
      `E186-I${String(index + 1).padStart(2, '0')}`
    )),
  );
  assert.deepEqual(
    implementation.implementationRequirements,
    E186_IMPLEMENTATION_REQUIREMENTS,
  );
  assert.deepEqual(implementation.prohibitedClaims, E186_PROHIBITED_CLAIMS);
  assert.deepEqual(implementation.dependencyOrder, E186_DEPENDENCY_ORDER);
  assert.equal(implementation.dependencyOrder.length, 8);
  const covered = new Set(
    implementation.implementationRequirements.flatMap((row) => row.residualIds),
  );
  assert.equal(covered.size, 56);
  assert.ok(ledger.rows.every((row) => covered.has(row.id)));
  assert.deepEqual(implementation.firstForwardImplementationSlice, {
    id: 'E186-FS01',
    title:
      'Offline-testable read-only runtime capture harness and fail-closed gate ledger',
    requirementIds: ['E186-I01'],
    canStartWithoutRuntimeCredentials: true,
    modifiesProductBehavior: false,
    externalExecutionStillRequiredForClosure: true,
    filesMayBeNewOnly: true,
    acceptance: [
      'Offline fixtures exercise all seven capture operations and eight blocked E177 gate mappings.',
      'Placeholder-only commands reject embedded credentials and deployed-database writes.',
      'Skipped capture leaves every parent residual open and emits a sanitized blocker report.',
      'One capture epoch correlates client, server, database, GPU and Web replay identifiers.',
    ],
    prohibitedShortcut:
      'The harness must not generate synthetic evidence or treat a dry run as captured runtime evidence.',
  });
  assert.deepEqual(implementation.firstProductCodeSlice, {
    id: 'E186-FS02',
    title:
      'Complete versioned environment material-state export without changing GPU draw behavior',
    requirementIds: ['E185-I01', 'E186-I09'],
    canStartWithoutRuntimeEvidence: true,
    prerequisite:
      'Wait for the current W068 owner to release the four dirty environment files before editing.',
    modifiesGpuDrawBehavior: false,
    acceptance: [
      'Round-trip all eight E185 shapes/eight primitives preserving explicit values and absent stencil.',
      'Preserve testFunction/noSorter, applyMode, vertex color/lighting, dark texture slot, material/emissive and explicit ZBuffer semantics.',
      'Keep rawNifState audit-only in draw passes and keep E185-R01 through E185-R07 open.',
    ],
    prohibitedShortcut:
      'Do not turn the export patch into a speculative cull/depth/blend/stencil renderer change.',
  });
  assert.equal(implementation.capturePlanBinding.noAutoDowngrade, true);
  assert.equal(implementation.capturePlanBinding.operationIds.length, 7);
  assert.equal(implementation.acceptanceCommands.length, 6);
  assert.equal(
    implementation.report.path,
    REPORT_RELATIVE_PATH,
  );
  assert.equal(implementation.report.outputSetMember, false);

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 6);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.ok(CONTENT_OUTPUT_NAMES.every((name) => (
    manifest.files[name].bytes === baselineHashes[name].bytes
      && manifest.files[name].lines === baselineHashes[name].lines
      && manifest.files[name].sha256 === baselineHashes[name].sha256
  )));
  assert.deepEqual(manifest.assertions, baselineArtifacts.invariants.assertions);
  assert.deepEqual(manifest.totals, baselineArtifacts.totals);

  const mutatedEvidence = cloneDocument('evidence.json');
  mutatedEvidence.readonlyBoundary.verifierSshUsed = true;
  mutatedEvidence.closureSummary.runtimeClosedResidualCount = 1;
  mutatedEvidence.totals.inputPins = 32;
  mutatedEvidence.staticFacts.currentWeb.temporaryQuestCount = 2;

  const mutatedLedger = cloneDocument('runtime-residual-ledger.json');
  mutatedLedger.rows[0].status = 'closed';
  mutatedLedger.sourceCounts.E177 = 38;
  mutatedLedger.gateSummary.blocked = 7;
  mutatedLedger.crosslinkCount = 51;

  const mutatedWebGap = cloneDocument('web-gap-contract.json');
  mutatedWebGap.findings[0].status = 'closed';
  mutatedWebGap.sourceContract.anchors.pop();
  mutatedWebGap.sourceContract.protocolTokenSearch[0].present = true;
  mutatedWebGap.sourceContract.sqliteQuestSchema.columnCount = 7;

  const mutatedCapture = cloneDocument('readonly-capture-plan.json');
  mutatedCapture.credentialPolicy.credentialValuesEmbedded = true;
  mutatedCapture.operations[0].verifierExecuted = true;
  mutatedCapture.operations[0].commands.push('ssh password=example');
  mutatedCapture.coverage.operationCount = 6;

  const mutatedImplementation = cloneDocument('implementation-contract.json');
  mutatedImplementation.implementationRequirements.pop();
  mutatedImplementation.implementationRequirements[0].residualIds[0] = 'E186-R99';
  mutatedImplementation.firstForwardImplementationSlice.modifiesProductBehavior = true;
  mutatedImplementation.prohibitedClaims.pop();

  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      ledgerDocument: mutatedLedger,
      webGapDocument: mutatedWebGap,
      capturePlanDocument: mutatedCapture,
      implementationDocument: mutatedImplementation,
    }),
    (error) => {
      if (
        !(error instanceof E186Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return [
        'E186-A002-evidence-readonly-boundary',
        'E186-A006-evidence-closure-summary',
        'E186-A007-evidence-totals',
        'E186-A009-evidence-static-facts',
        'E186-A011-ledger-open-rows',
        'E186-A012-ledger-source-counts',
        'E186-A017-ledger-gate-summary',
        'E186-A018-ledger-crosslinks',
        'E186-A026-web-gap-findings-open',
        'E186-A028-web-gap-source-anchors',
        'E186-A029-web-gap-protocol-absence',
        'E186-A031-web-gap-sqlite-schema',
        'E186-A039-capture-credential-policy',
        'E186-A043-capture-operation-status',
        'E186-A044-capture-command-safety',
        'E186-A045-capture-gate-coverage',
        'E186-A051-implementation-requirement-ids',
        'E186-A052-implementation-residual-coverage',
        'E186-A055-first-forward-slice',
        'E186-A058-implementation-prohibited-claims',
        'E186-A061-cross-document-pin-closure',
      ].every((id) => error.message.includes(id));
    },
  );

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total = 63;
  mutatedManifest.totals.inputPins = 32;
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      ledger.gateSummary,
    ),
    (error) => (
      error instanceof E186Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-file-evidence.json')
        && error.message.includes('manifest-assertions')
        && error.message.includes('manifest-totals')
    ),
  );
  const selfHashManifest = structuredClone(manifest);
  selfHashManifest.selfExcluded = false;
  selfHashManifest.files['manifest.json'] = {
    kind: 'self',
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => verifyManifestDocument(
      selfHashManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      ledger.gateSummary,
    ),
    (error) => (
      error instanceof E186Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-output-set')
        && error.message.includes('manifest-self-exclusion')
    ),
  );
  assert.doesNotThrow(() => verifyManifestDocument(
    manifest,
    baselineArtifacts.contentDocuments,
    baselineArtifacts.invariants,
    baselineArtifacts.totals,
    ledger.gateSummary,
  ));
});

test('E186 CLI writes atomically, stays byte-stable and enforces strict readback modes', () => {
  assert.ok(baselineRun.stdout.length > 0);
  const firstRun = JSON.parse(baselineRun.stdout);
  assert.equal(firstRun.mode, 'write');
  assert.equal(firstRun.evidenceId, 'E186');
  assert.equal(firstRun.round, 174);
  assert.equal(firstRun.issue, 189);
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.equal(firstRun.assertions.total, 64);
  assert.equal(firstRun.assertions.passed, 64);
  assert.equal(firstRun.assertions.failed, 0);
  assert.equal(firstRun.readback.checked, 6);
  assert.equal(firstRun.readback.matched, 6);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondRun = runCli(['--write'], baselineDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.deepEqual(outputIdentities(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );

  const buffers = outputBuffers(baselineDirectory);
  for (const name of OUTPUT_NAMES) {
    assert.ok(buffers[name].equals(baselineArtifacts.expectedBuffers[name]));
    assert.equal(
      stableJson(JSON.parse(buffers[name].toString('utf8'))),
      buffers[name].toString('utf8'),
    );
  }
  const manifest = JSON.parse(buffers['manifest.json'].toString('utf8'));
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.files['manifest.json'], undefined);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(manifest.files[name].sha256, baselineHashes[name].sha256);
    assert.equal(manifest.files[name].bytes, baselineHashes[name].bytes);
    assert.equal(manifest.files[name].lines, baselineHashes[name].lines);
  }

  const verifyRun = runCli(['--verify'], baselineDirectory);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const verifyPayload = JSON.parse(verifyRun.stdout);
  const noArgRun = runCli([], baselineDirectory);
  assert.equal(noArgRun.status, 0, noArgRun.stderr);
  const noArgPayload = JSON.parse(noArgRun.stdout);
  assert.equal(verifyPayload.mode, 'readback');
  assert.equal(noArgPayload.mode, 'readback');
  const comparable = (payload) => ({
    assertions: payload.assertions,
    files: payload.files,
    manifest: payload.manifest,
    readback: payload.readback,
    totals: payload.totals,
  });
  assert.deepEqual(comparable(verifyPayload), comparable(noArgPayload));
  assert.deepEqual(
    verifyPayload.files,
    Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        {
          ...baselineHashes[name],
          path: `${OUTPUT_LOGICAL_ROOT}/${name}`,
        },
      ]),
    ),
  );

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.deepEqual(parseCliArguments([]), { mode: '--verify' });
  assert.deepEqual(parseCliArguments(['--write']), { mode: '--write' });
  for (const invalid of [
    ['--audit'],
    ['--verify', '--write'],
    ['write'],
    ['--write', '.'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalid),
      (error) => (
        error instanceof E186Error && error.code === 'unsupported-arguments'
      ),
    );
  }
  const invalidArgumentRun = runCli(['--audit'], baselineDirectory);
  assertCliFailure(invalidArgumentRun, 'unsupported-arguments');
});

test('E186 output gates reject tamper, missing, extra, non-regular, link and secret content', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;

  const tamperedDirectory = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tamperedDirectory, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E186Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], tamperedDirectory),
    'output-content-mismatch',
  );

  const extraDirectory = copyOutput('extra-output');
  fs.writeFileSync(path.join(extraDirectory, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extraDirectory);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E186Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(
      extraDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E186Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(runCli(['--write'], extraDirectory), 'output-shape-violation');
  assert.deepEqual(workspaceSiblingNoise(extraDirectory), []);

  const missingDirectory = copyOutput('missing-output');
  fs.rmSync(path.join(missingDirectory, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missingDirectory);
  assert.deepEqual(missingShape.missingExpectedEntries, [
    'implementation-contract.json',
  ]);
  assert.throws(
    () => verifyExpectedOutputs(
      missingDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E186Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], missingDirectory), 'readback-incomplete');

  const nonRegularDirectory = copyOutput('non-regular-output');
  const evidenceTarget = path.join(nonRegularDirectory, 'evidence.json');
  fs.rmSync(evidenceTarget);
  fs.mkdirSync(evidenceTarget);
  const nonRegularShape = inspectOutputDirectory(nonRegularDirectory);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntries, ['evidence.json']);
  assert.throws(
    () => verifyExpectedOutputs(
      nonRegularDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E186Error
        && error.code === 'non-regular-output-entries'
    ),
  );

  const filePath = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(filePath, 'plain file\n');
  const fileShape = inspectOutputDirectory(filePath);
  assert.equal(
    fileShape.directoryError,
    'output-directory-is-not-a-directory',
  );
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E186Error
        && error.code === 'output-directory-is-not-a-directory'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(
      filePath,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E186Error
        && error.code === 'output-directory-invalid'
    ),
  );

  const absentDirectory = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absentDirectory);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(runCli(['--verify'], absentDirectory), 'readback-incomplete');

  const linkPath = path.join(temporaryRoot, 'linked-output');
  createDirectoryLink(baselineDirectory, linkPath);
  try {
    const linkShape = inspectOutputDirectory(linkPath);
    assert.equal(
      linkShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(
      runCli(['--verify'], linkPath),
      'output-directory-is-symlink-or-junction',
    );
  } finally {
    removeLink(linkPath);
  }

  const secretDirectory = copyOutput('secret-output');
  const secretEvidence = cloneDocument('evidence.json');
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secretDirectory, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secretDirectory,
      {
        ...expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...baselineArtifacts.expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => (
      error instanceof E186Error && error.code === 'secret-pattern-detected'
    ),
  );
});

test('E186 pin drift, missing inputs and secret patterns fail closed', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  for (const pin of INPUT_PINS) {
    const destination = path.join(
      pinnedCopyRoot,
      ...pin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
      destination,
    );
  }
  const copiedPins = verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot);
  assert.equal(copiedPins.length, 33);
  assert.ok(copiedPins.every((row) => row.matched === true));

  for (const pin of INPUT_PINS) {
    const pinPath = path.join(pinnedCopyRoot, ...pin.path.split('/'));
    const original = fs.readFileSync(pinPath);
    const mutated = Buffer.from(original);
    mutated[0] ^= 0x01;
    fs.writeFileSync(pinPath, mutated);
    assert.throws(
      () => verifyPinnedFiles([pin], pinnedCopyRoot),
      (error) => (
        error instanceof E186Error
          && error.code === 'input-pin-mismatch'
          && error.message.includes(pin.id)
      ),
      pin.id,
    );
    fs.writeFileSync(pinPath, original);
  }
  assert.ok(
    verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot).every((row) => row.matched),
  );

  const mutatedSourcePath = path.join(
    pinnedCopyRoot,
    'gayax-web',
    'src',
    'npc-gameplay.js',
  );
  const mutatedSource = fs.readFileSync(mutatedSourcePath);
  mutatedSource[0] ^= 0x01;
  fs.writeFileSync(mutatedSourcePath, mutatedSource);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E186Error && error.code === 'input-pin-mismatch'
    ),
  );

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles([INPUT_PINS[0]], emptyPinRoot),
    (error) => (
      error instanceof E186Error
        && error.code === 'input-missing'
        && error.message.includes(INPUT_PINS[0].id)
        && error.message.includes('ENOENT')
    ),
  );

  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E186Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
});

test('E186 report, script, test and six output artifacts close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 15000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E186/u);
  assert.match(reportText, /round:\s*174/u);
  assert.match(reportText, /issue:\s*189/u);
  assert.match(reportText, /#189/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /64\/64/u);
  assert.match(reportText, /33/u);
  assert.match(reportText, /56/u);
  assert.match(reportText, /52/u);
  assert.match(reportText, /28/u);
  assert.match(reportText, /17\s*列/u);
  assert.match(reportText, /8\s*列/u);
  assert.match(reportText, /RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE/u);
  assert.match(reportText, /RUNTIME-CLIENT-CAPTURE-UNAVAILABLE/u);
  assert.match(reportText, /RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE/u);
  assert.match(reportText, /E177-G04/u);
  assert.match(reportText, /E177-G11/u);
  assert.match(reportText, /sandbox-frontier-trial/u);
  assert.match(reportText, /0x8002/u);
  assert.match(reportText, /0xb38c|b38c/u);
  assert.match(reportText, /DoUpChangeTarget/u);
  assert.match(reportText, /character_quests/u);
  assert.match(reportText, /QuestStepID/u);
  assert.match(reportText, /6\.6666669845581055/u);
  assert.match(reportText, /E186-FS01/u);
  assert.match(reportText, /E186-FS02/u);
  for (const residual of expectedResidualIds()) {
    assert.ok(reportText.includes(residual), `report missing ${residual}`);
  }
  for (let index = 1; index <= 10; index += 1) {
    assert.ok(reportText.includes(`E186-I${String(index).padStart(2, '0')}`));
  }
  for (let index = 1; index <= 7; index += 1) {
    assert.ok(reportText.includes(`E186-C${String(index).padStart(2, '0')}`));
  }
  for (let index = 1; index <= 5; index += 1) {
    assert.ok(reportText.includes(`E186-W${String(index).padStart(2, '0')}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e186-report'));

  for (const name of OUTPUT_NAMES) {
    assert.ok(reportText.includes(name), `report missing ${name}`);
    assert.ok(
      reportText.includes(baselineHashes[name].sha256),
      `report missing SHA-256 for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].bytes)),
      `report missing byte count for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].lines)),
      `report missing line count for ${name}`,
    );
  }
  for (const [filePath, relativePath] of [
    [verifierPath, VERIFIER_SCRIPT_RELATIVE_PATH],
    [testPath, VERIFIER_TEST_RELATIVE_PATH],
  ]) {
    const identity = fileIdentity(filePath);
    assert.ok(reportText.includes(relativePath));
    assert.ok(reportText.includes(identity.sha256));
    assert.ok(reportText.includes(String(identity.bytes)));
    assert.ok(reportText.includes(String(identity.lines)));
  }
  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(
    outputIdentities(DEFAULT_OUTPUT_DIRECTORY),
    baselineHashes,
  );
  assert.deepEqual(
    fs.readdirSync(DEFAULT_OUTPUT_DIRECTORY).sort(),
    [...OUTPUT_NAMES].sort(),
  );
});
