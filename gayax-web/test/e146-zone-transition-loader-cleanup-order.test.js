import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ACCEPTANCE_NAME,
  ACCEPTANCE_SCHEMA,
  ACTIVE17_IDS,
  ARTIFACT_NAMES,
  CONTRACT_SCHEMA,
  EVIDENCE_NAME,
  EVIDENCE_SCHEMA,
  EXPECTED_SYSTEM_PROFILE,
  IMPLEMENTATION_NAME,
  MANIFEST_NAME,
  MANIFEST_SCHEMA,
  MODE_CONTRACT,
  NON_MANIFEST_NAMES,
  OPEN_RESIDUALS,
  OUTPUT_DIRECTORY_RELATIVE,
  REPORT_RELATIVE_PATH,
  REQUIRED_OPEN_RESIDUALS,
  ROUND,
  SCHEMAS,
  SCRIPT_RELATIVE_PATH,
  TEST_RELATIVE_PATH,
  TRANSITION_ORDER_NAME,
  TRANSITION_ORDER_SCHEMA,
  ZONE_TRANSITION_NAME,
  ZONE_TRANSITION_SCHEMA,
  advanceGamedHeartbeat,
  applyGamedZoneStatusUpdate,
  assertBundleInvariants,
  assertManifestSelfExclusion,
  assertOutputDirectoryShape,
  buildTravelNetworkStatistics,
  createArtifactBundle,
  inspectOutputDirectory,
  parseCliArgs,
  reconcileTravelNetworkStatistics,
  resolveRuntimePaths,
  runCli,
  runGamedTickUpdate,
  stableJson,
  validateAssertionLedgerLocation,
  validateOutputDirectoryPath,
  verifyOutputAgainstBundle,
  writeArtifacts,
  writeBundleToDirectory,
} from '../scripts/verify-e146-zone-transition-loader-cleanup-order.mjs';
import { getTravelOverview } from '../src/travel-network.js';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

let liveBundle;
let temporaryRoot;

before(async () => {
  liveBundle = await createArtifactBundle();
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e146-'));
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function cloneBundle(bundle = liveBundle) {
  const documents = new Map(
    [...bundle.documents].map(([name, document]) => [
      name,
      cloneJson(document),
    ]),
  );
  const files = new Map(
    [...bundle.files].map(([name, buffer]) => [
      name,
      Buffer.from(buffer),
    ]),
  );
  return {
    ...bundle,
    documents,
    files,
    acceptanceContract: documents.get(ACCEPTANCE_NAME),
    evidence: documents.get(EVIDENCE_NAME),
    implementationContract: documents.get(IMPLEMENTATION_NAME),
    manifest: documents.get(MANIFEST_NAME),
    transitionOrderMatrix: documents.get(TRANSITION_ORDER_NAME),
    zoneTransitionMatrix: documents.get(ZONE_TRANSITION_NAME),
  };
}

function rerenderFiles(bundle) {
  for (const [name, document] of bundle.documents) {
    bundle.files.set(name, Buffer.from(stableJson(document), 'utf8'));
  }
  return bundle;
}

function objectKeyPaths(value, targetKey, pointer = '#', matches = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      objectKeyPaths(entry, targetKey, `${pointer}/${index}`, matches);
    });
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      const next = `${pointer}/${key}`;
      if (key === targetKey) matches.push(next);
      objectKeyPaths(entry, targetKey, next, matches);
    }
  }
  return matches;
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function withEnvironment(overrides, callback) {
  const previous = new Map(
    Object.keys(overrides).map((key) => [key, process.env[key]]),
  );
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return callback();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('E146 六文件根身份、schema、输入 pin、open residual 与 manifest 自排除', () => {
  assert.deepEqual(
    [...liveBundle.files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.equal(ARTIFACT_NAMES.length, 6);
  assert.deepEqual(NON_MANIFEST_NAMES, [
    'acceptance-contract.json',
    'evidence.json',
    'implementation-contract.json',
    'transition-order-matrix.json',
    'zone-transition-matrix.json',
  ]);
  assert.equal(ROUND.evidenceId, 'E146');
  assert.equal(ROUND.round, 109);
  assert.equal(ROUND.issue, 115);
  assert.equal(ROUND.date, '2026-12-19');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07');

  const schemaByName = {
    [ACCEPTANCE_NAME]: ACCEPTANCE_SCHEMA,
    [EVIDENCE_NAME]: EVIDENCE_SCHEMA,
    [IMPLEMENTATION_NAME]: CONTRACT_SCHEMA,
    [MANIFEST_NAME]: MANIFEST_SCHEMA,
    [TRANSITION_ORDER_NAME]: TRANSITION_ORDER_SCHEMA,
    [ZONE_TRANSITION_NAME]: ZONE_TRANSITION_SCHEMA,
  };
  for (const name of ARTIFACT_NAMES) {
    const document = liveBundle.documents.get(name);
    const text = liveBundle.files.get(name).toString('utf8');
    assert.equal(document.schema, schemaByName[name], name);
    assert.equal(document.schemaVersion, 1, name);
    assert.equal(document.evidenceId, 'E146', name);
    assert.equal(document.round, 109, name);
    assert.equal(document.date, '2026-12-19', name);
    assert.equal(document.issue, 115, name);
    assert.equal(document.routeKey, 'RR-06+RR-07', name);
    assert.deepEqual(document.routeIds, ['RR-06', 'RR-07'], name);
    assert.equal(document.generatedAt, ROUND.timestamp, name);
    assert.equal(document.staticOnly, true, name);
    assert.equal(document.runtimeClaim, false, name);
    assert.equal(document.generatedBy, SCRIPT_RELATIVE_PATH, name);
    assert.equal(text.includes('\r'), false, name);
    assert.equal(text.endsWith('\n'), true, name);
    assert.equal(stableJson(JSON.parse(text)), text, name);
    assert.equal(/\btrailing\s+$/mu.test(text), false, name);
    assert.equal(document.residuals.length, 10, name);
    assert.deepEqual(
      document.residuals.map((entry) => [entry.id, entry.status]),
      REQUIRED_OPEN_RESIDUALS.map((entry) => [entry.id, 'open']),
      name,
    );
  }

  assert.deepEqual(
    liveBundle.evidence.inputs.canonical.map((entry) => entry.inputKey),
    [
      'clientBinary',
      'zonedBinary',
      'gamedBinary',
      'muxBinary',
      'zonesText',
      'contentJson',
      'zoneDataFrm',
      'zoneDataMyd',
      'zoningPointsJson',
      'zoneListTest',
      'clientMapJson',
      'terrainJson',
      'environmentManifestJson',
      'e110TinfoContract',
      'e110HandlerContract',
      'e116RuntimeGates',
      'e134OriginalEvidence',
      'e136SeamMatrix',
      'e137ResolverMatrix',
      'e139AcceptanceContract',
      'e139BinaryLifecycle',
      'e143Manifest',
    ],
  );
  assert.equal(liveBundle.evidence.inputs.canonical.length, 22);
  assert.equal(liveBundle.evidence.inputs.workspace.length, 13);
  assert.ok(
    liveBundle.evidence.inputs.canonical.every((entry) => (
      entry.matchesPin === true
      && entry.bytes === entry.pinned.bytes
      && entry.sha256 === entry.pinned.sha256
    )),
  );
  assert.ok(
    liveBundle.evidence.inputs.workspace.every((entry) => (
      entry.snapshotScope === 'observed-current-working-tree'
      && entry.claimedGloballyFrozen === false
    )),
  );

  assert.deepEqual(liveBundle.evidence.systemProfile, {
    activeZoneCount: 17,
    loaderSlotCount: 64,
    loaderSlotStride: 0x74b0,
    loaderTotalBytes: 64 * 0x74b0,
    neighborOffsetCount: 37,
    gamedZoneStatusSlots: 600,
    gamedZoneStatusRecordBytes: 1388,
    gamedDirtyNibbleBytes: 300,
    heartbeatPulseModulus: 60,
  });
  assert.equal(
    liveBundle.evidence.coverage.assertionCount,
    liveBundle.analysis.assertionSummary.total,
  );
  assert.deepEqual(liveBundle.analysis.assertionSummary, {
    total: 1005,
    passed: 1005,
    failed: 0,
    uniqueIds: 1005,
    globallyUnique: true,
  });
  assert.deepEqual(validateAssertionLedgerLocation(liveBundle.documents), {
    total: 1005,
    uniqueIds: 1005,
    failed: 0,
  });
  assert.deepEqual(
    objectKeyPaths(liveBundle.documents.get(IMPLEMENTATION_NAME), 'assertions'),
    ['#/assertions'],
  );
  for (const name of NON_MANIFEST_NAMES) {
    if (name === IMPLEMENTATION_NAME) {
      continue;
    }
    assert.deepEqual(
      objectKeyPaths(liveBundle.documents.get(name), 'assertions'),
      [],
      name,
    );
  }
  assert.deepEqual(
    objectKeyPaths(liveBundle.manifest, 'assertions'),
    [],
  );

  const manifest = liveBundle.manifest;
  assert.equal(manifest.selfExcluded, MANIFEST_NAME);
  assert.deepEqual(manifest.expectedFiles, [...ARTIFACT_NAMES].sort());
  assert.equal(Object.hasOwn(manifest.outputs, MANIFEST_NAME), false);
  assert.deepEqual(
    Object.keys(manifest.outputs),
    [...NON_MANIFEST_NAMES].sort(),
  );
  for (const name of NON_MANIFEST_NAMES) {
    const entry = manifest.outputs[name];
    assert.deepEqual(
      Object.keys(entry).sort(),
      ['bytes', 'lines', 'path', 'sha256'],
    );
    assert.equal(entry.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    const buffer = liveBundle.files.get(name);
    assert.equal(entry.bytes, buffer.length);
    assert.equal(entry.lines, liveBundle.identities.get(name).lines);
    assert.equal(entry.sha256, sha256(buffer));
  }
  assert.equal(
    manifest.assertionCounts.ledger,
    'implementation-contract.json#/assertions',
  );
  assert.equal(manifest.assertionCounts.total, 1005);
  assert.equal(manifest.assertionCounts.failed, 0);
  assert.equal(manifest.assertionCounts.globallyUnique, true);
  assert.equal(manifest.deliverables.script.logicalPath, SCRIPT_RELATIVE_PATH);
  assert.equal(manifest.deliverables.test.logicalPath, TEST_RELATIVE_PATH);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE_PATH);
  assert.ok(
    Object.values(manifest.deliverables).every(
      (entry) => entry.outputSetMember === false,
    ),
  );
  assert.equal(
    manifest.script.sha256,
    sha256(fs.readFileSync(path.join(repoRoot, SCRIPT_RELATIVE_PATH))),
  );
  assert.equal(
    manifest.script.bytes,
    fs.statSync(path.join(repoRoot, SCRIPT_RELATIVE_PATH)).size,
  );

  const manifestHash = sha256(liveBundle.files.get(MANIFEST_NAME));
  for (const name of NON_MANIFEST_NAMES) {
    assert.equal(
      liveBundle.files.get(name).toString('utf8').includes(manifestHash),
      false,
      name,
    );
  }
  assert.doesNotThrow(() => assertBundleInvariants(liveBundle));
  assert.doesNotThrow(() => assertManifestSelfExclusion(
    manifest,
    liveBundle.files,
  ));
  assert.deepEqual(MODE_CONTRACT.environmentVariables, {
    outputDirectory: 'GAYAX_E146_OUTPUT_DIR',
    serverRoot: 'GAYAX_E146_SERVER_ROOT',
    clientBinary: 'GAYAX_E146_CLIENT_BIN',
  });
});

test('E146 技术证据覆盖 active17、Zone599、resolver、loader、tinfo、gamed 与旅行顺序', () => {
  const {
    acceptanceContract,
    evidence,
    transitionOrderMatrix,
    zoneTransitionMatrix,
  } = liveBundle;

  assert.deepEqual(evidence.activeZones.activeZoneIds, [...ACTIVE17_IDS]);
  assert.equal(evidence.activeZones.activeZoneCount, 17);
  assert.deepEqual(evidence.activeZones.declaredIds, [
    0, 120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322,
    399, 410, 499, 599, 520,
  ]);
  assert.equal(evidence.activeZones.leadingZeroPresent, true);
  assert.equal(evidence.zoneData.recordLength, 341);
  assert.equal(evidence.zoneData.physicalRowCount, 55);
  assert.equal(evidence.zoneData.activeRowCount, 55);
  assert.equal(evidence.zoneData.columnCount, 23);
  assert.deepEqual(evidence.zoneData.activeStates, [0xff]);
  assert.deepEqual(evidence.zoneData.zone599.bounds, {
    minX: -20000,
    minY: -2000,
    maxX: -10000,
    maxY: 8000,
    width: 10000,
    height: 10000,
  });

  assert.equal(evidence.selector.records.length, 49);
  assert.equal(
    evidence.selector.records.filter((entry) => entry.passBit1).length,
    36,
  );
  assert.equal(
    evidence.selector.records.filter((entry) => entry.passBit2).length,
    46,
  );
  assert.deepEqual(
    {
      order: evidence.selector.zone599.order,
      id: evidence.selector.zone599.id,
      runtimeFlags: evidence.selector.zone599.runtimeFlags,
      selectorEligible: evidence.selector.zone599.selectorEligible,
    },
    {
      order: 48,
      id: 599,
      runtimeFlags: 6,
      selectorEligible: true,
    },
  );
  assert.equal(evidence.content.schemaVersion, 6);
  assert.equal(evidence.content.zoneDataCount, 55);
  assert.deepEqual(evidence.content.playableZoneIdsSorted, [...ACTIVE17_IDS]);
  assert.equal(evidence.zoningPoints.recordCount, 110);
  assert.equal(evidence.zoningPoints.allSourceStatus255, true);
  assert.equal(evidence.zoningPoints.directGraph.directedEdgeCount, 34);
  assert.equal(evidence.zoningPoints.directGraph.undirectedPairCount, 17);
  assert.deepEqual(
    evidence.zoningPoints.ticketRecords.map((entry) => [
      entry.fromZoneId,
      entry.toZoneId,
      entry.needItemId,
      entry.needItemTypeLabel,
    ]),
    [
      [199, 599, 2031, 'disappear'],
      [599, 199, 2030, 'disappear'],
    ],
  );
  assert.deepEqual(
    evidence.zoningPoints.directGraph.coverage.isolatedZoneIds,
    ['410'],
  );

  assert.equal(evidence.rawInventory.height.fileCount, 53);
  assert.deepEqual(evidence.rawInventory.height.missingIds, [120, 520]);
  assert.equal(evidence.rawInventory.height.bytes, 91_922_794);
  assert.equal(
    evidence.rawInventory.height.aggregateSha256,
    'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
  );
  assert.equal(evidence.rawInventory.tinfo.fileCount, 51);
  assert.deepEqual(
    evidence.rawInventory.tinfo.missingIds,
    [120, 220, 320, 520],
  );
  assert.equal(evidence.rawInventory.tinfo.bytes, 45_056_000);
  assert.equal(
    evidence.rawInventory.tinfo.aggregateSha256,
    '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
  );
  assert.deepEqual(evidence.regionCensus.totals, {
    chunks: 5_160,
    mapped: 3_000,
    unmapped: 2_160,
    neighborRecovered: 1_054,
    neighborEmpty: 1_106,
    foreignHits: 31,
  });
  assert.deepEqual(evidence.zone599.correctedRectMappedCounts, {
    500: 100,
    501: 100,
    502: 100,
    503: 100,
  });
  assert.equal(evidence.zone599.neighborScan.queriesResolving599, 490);
  assert.equal(evidence.zone599.neighborScan.uniqueTargetsResolving599, 60);
  assert.equal(evidence.zone599.neighborScan.freshFirstHit599, 0);

  assert.deepEqual(evidence.resolver.counts, {
    comparableCenters: 47,
    consistentCenters: 4,
    divergentCenters: 43,
    fallbackToParent: 25,
    activeCandidateReroute: 18,
    quantizedBoundDeltaFields: 4,
    maxQuantizedBoundDelta: 0.0004375,
  });
  assert.deepEqual(evidence.resolver.zoneSets.consistent, [122, 322, 410, 420]);
  assert.ok(
    evidence.resolver.quantizationDeltas.every((entry) => entry.zoneId === 120),
  );
  assert.deepEqual(
    evidence.resolver.quantizationDeltas.map((entry) => entry.field),
    ['minX', 'minY', 'maxX', 'maxY'],
  );

  assert.deepEqual(Object.keys(evidence.loader), [
    'emptySelection',
    'directRelease',
    'farthestSelection',
    'releaseResult',
    'clearAllResult',
    'b010',
    'b520',
    'b9a0',
    'bd70',
    'a0e0',
    'ac10',
  ]);
  assert.equal(evidence.loader.releaseResult.slotIndex, 3);
  assert.deepEqual(evidence.loader.releaseResult.preservedCoordinates, {
    x: 300,
    y: 400,
  });
  assert.equal(evidence.loader.clearAllResult.cleanedSlotCount, 64);
  assert.equal(evidence.loader.b010.preserve.preservePendingStreaming, true);
  assert.equal(evidence.loader.b010.preserve.ff7c, 12);
  assert.equal(evidence.loader.b010.preserve.finalActiveRewritePerformed, false);
  assert.equal(evidence.loader.ac10.state0NoPending.state, 7);
  assert.equal(evidence.loader.ac10.state6Hit.pendingConsumed, false);
  assert.equal(evidence.loader.ac10.state6Keep.pendingIds.length, 1);
  assert.equal(evidence.loader.ac10.slotChange.currentZoneUpdatedTo, 777);
  assert.equal(Object.hasOwn(evidence.loader, 'b460'), false);
  assert.deepEqual(evidence.predecessors.e143.b460Attribution, {
    functionName: 'FUN_0057b460',
    alias: 'B460',
    behaviorEvidenceId: 'E143',
    behaviorInheritedFromE143: true,
    e143ScenarioCount: 2,
    e146BehaviorModeled: false,
    e146RecomputedBehavior: false,
    e146Pins: ['address', 'size', 'sha256', 'directCallSites'],
  });
  const b460Pin = evidence.binaries.client.functions.find(
    (entry) => entry.alias === 'B460',
  );
  assert.deepEqual(b460Pin.callSites, [
    '0x0057b758',
    '0x0057b79b',
    '0x0057b7de',
  ]);
  assert.equal(b460Pin.size, 184);
  const loaderClaim = acceptanceContract.claimMatrix.find(
    (entry) => entry.area === 'loader-transition-and-cleanup-order',
  );
  assert.match(loaderClaim.claim, /B460.*E143/u);
  assert.equal(
    acceptanceContract.implementationRequirements
      .find((entry) => entry.id === 'E146-I05')
      .requirement.includes('B460 missing/present behavior as inherited E143 evidence'),
    true,
  );

  assert.equal(Object.keys(evidence.tinfo.fixtures).length, 11);
  assert.equal(evidence.tinfo.failureStages.length, 4);
  assert.equal(evidence.tinfo.repeatedFree.state.hazards.length > 0, true);
  assert.equal(evidence.tinfo.outerFreeHazard.state.hazards.length > 0, true);
  assert.equal(
    evidence.tinfo.fixtures.freed.hasTinfo,
    true,
  );

  assert.equal(evidence.gamed.storage.slotCount, 600);
  assert.equal(evidence.gamed.storage.recordBytes, 1388);
  assert.equal(evidence.gamed.storage.dirtyNibbleBytes, 300);
  assert.equal(evidence.gamed.tickContract.packedByteLength, 300);
  assert.equal(evidence.gamed.tickContract.dirtyCleared, true);
  assert.equal(evidence.gamed.tickContract.dirtyGatePassed, true);
  assert.equal(evidence.gamed.tickContract.reportQueued, true);
  assert.equal(evidence.gamed.tickContract.reportOpcodeHex, '0xa002');
  assert.equal(evidence.gamed.tickContract.reportPayloadEntryCount, 3);
  assert.equal(evidence.gamed.emptyTick.dirtyCleared, true);
  assert.equal(evidence.gamed.emptyTick.reportQueued, false);
  assert.equal(evidence.gamed.emptyTick.reportOpcodeHex, null);
  assert.equal(evidence.gamed.transitionFixtures.length, 8);
  assert.deepEqual(
    evidence.gamed.transitionFixtures
      .filter((entry) => entry.accepted)
      .map((entry) => [
        entry.id,
        entry.changed,
        entry.dirtySet,
        entry.storedByte,
      ]),
    [
      ['zero-to-zero', false, false, 0],
      ['zero-to-one', true, true, 1],
      ['zero-to-257', true, true, 1],
      ['one-to-257', true, true, 1],
      ['one-to-zero', true, true, 0],
    ],
  );
  assert.deepEqual(
    evidence.gamed.transitionFixtures
      .filter((entry) => !entry.accepted)
      .map((entry) => [entry.zoneId, entry.code]),
    [
      [-1, 'ZONE_OUT_OF_RANGE'],
      [600, 'ZONE_OUT_OF_RANGE'],
      [65535, 'ZONE_OUT_OF_RANGE'],
    ],
  );
  assert.equal(
    evidence.gamed.pulseChecks.pulse60.reportOpcodeHex,
    '0xa002',
  );
  assert.equal(evidence.gamed.pulseChecks.pulse59.tickInvoked, false);
  assert.equal(evidence.gamed.pulseChecks.pulse59.dirtyGatePassed, false);
  assert.equal(evidence.gamed.pulseChecks.pulse59.packedByteLength, null);
  assert.equal(evidence.gamed.pulseChecks.pulse59.packedBytesHex, null);
  assert.equal(evidence.gamed.pulseChecks.pulse59.emittedStatusCount, 0);
  assert.deepEqual(evidence.gamed.pulseChecks.pulse59.emittedEntries, []);
  assert.equal(evidence.gamed.pulseChecks.pulse59.dirtyBefore, true);
  assert.equal(evidence.gamed.pulseChecks.pulse59.dirtyAfter, true);
  assert.equal(evidence.gamed.pulseChecks.pulse59.dirtyCleared, false);
  assert.equal(evidence.gamed.pulseChecks.pulse59.reportDue, false);
  assert.equal(evidence.gamed.pulseChecks.pulse59.reportSent, false);
  assert.equal(evidence.gamed.pulseChecks.pulse59.reportOpcodeHex, null);
  assert.equal(
    evidence.gamed.pulseChecks.pulse59.reportPayloadEntryCount,
    0,
  );
  assert.equal(evidence.gamed.pulseChecks.pulse60.tickInvoked, true);
  assert.equal(evidence.gamed.pulseChecks.pulse60.dirtyGatePassed, true);
  assert.equal(evidence.gamed.pulseChecks.pulse60.packedByteLength, 300);
  assert.equal(evidence.gamed.pulseChecks.pulse60.emittedStatusCount, 3);
  assert.equal(evidence.gamed.pulseChecks.pulse60.dirtyAfter, false);
  assert.equal(evidence.gamed.pulseChecks.pulse60.dirtyCleared, true);
  assert.equal(evidence.gamed.pulseChecks.pulse60.reportDue, true);
  assert.equal(evidence.gamed.pulseChecks.pulse60.reportSent, true);
  assert.equal(
    evidence.gamed.pulseChecks.pulse60.reportPayloadEntryCount,
    3,
  );

  assert.equal(evidence.travel.network.stats.nodes, 17);
  assert.equal(evidence.travel.network.stats.edges, 18);
  assert.equal(evidence.travel.network.stats.serverEvidenceEdges, 18);
  assert.equal(evidence.travel.network.stats.webDerivedEdges, 0);
  assert.equal(evidence.travel.network.stats.directedDirections, 36);
  assert.equal(
    evidence.travel.network.edges.every(
      (entry) => entry.webDerived === false,
    ),
    true,
  );
  assert.deepEqual(evidence.travel.network.overviewReconciliation, {
    overviewSource: 'getTravelOverview().stats',
    comparedFields: [
      'nodes',
      'edges',
      'starterVillages',
      'zoningPointEdges',
      'combinedZoneMappingEdges',
      'serverEvidenceEdges',
      'webDerivedEdges',
      'ticketRequiredEdges',
      'ticketRequiredDirections',
    ],
    comparedFieldCount: 9,
    mismatchCount: 0,
    mismatches: [],
    missingOverviewFields: [],
    missingComputedFields: [],
    unexpectedOverviewFields: [],
    extraComputedFields: ['directedDirections'],
    matches: true,
  });
  assert.equal(evidence.travel.transactionTraceOrder.ordered, true);
  assert.equal(
    evidence.travel.transactions.teleportFailsAfterConsume.ticketConsumed,
    true,
  );
  assert.equal(
    evidence.travel.transactions.teleportFailsAfterConsume.ticketRefunded,
    false,
  );
  assert.equal(evidence.clientSession.successOrder.ordered, true);
  assert.equal(
    evidence.clientSession.scenarios.enterWorldFail.oldRendererRolledBack,
    false,
  );
  assert.equal(
    evidence.clientSession.scenarios.success.rendererDisposed,
    true,
  );

  assert.equal(evidence.sources.anchors.length, 121);
  assert.equal(evidence.sources.orders.length, 7);
  assert.ok(evidence.sources.orders.every((entry) => entry.ordered === true));
  assert.equal(Object.keys(evidence.predecessors).length, 7);
  assert.equal(
    Object.keys(evidence.predecessors).reduce(
      (total, key) => total + Object.keys(evidence.predecessors[key]).length,
      0,
    ) > 0,
    true,
  );

  assert.equal(zoneTransitionMatrix.activeZoneRows.length, 17);
  assert.deepEqual(
    zoneTransitionMatrix.activeZoneRows.map((entry) => entry.zoneId),
    [...ACTIVE17_IDS],
  );
  assert.deepEqual(
    zoneTransitionMatrix.activeZoneRows
      .find((entry) => entry.zoneId === 599)
      .outgoingTransitions.map((entry) => entry.id),
    ['599->199', '599->520'],
  );
  assert.equal(transitionOrderMatrix.sourceOrders.length, 7);
  assert.equal(
    transitionOrderMatrix.orderContracts.loaderStateCycle.length,
    7,
  );
  assert.equal(transitionOrderMatrix.summary.allSourceOrdersOrdered, true);
});

test('E146 模型边界、稳定 JSON 与 CLI 参数解析', () => {
  const statuses = new Array(600).fill(0);
  statuses[0] = 1;
  const result = applyGamedZoneStatusUpdate({
    statuses,
    dirty: false,
    zoneId: 0,
    incomingStatus: 257,
  });
  assert.equal(result.changed, true);
  assert.equal(result.dirtySet, true);
  assert.equal(result.storedByte, 1);
  assert.equal(result.deleteCharsInZone, false);
  assert.equal(result.deliverServerAttribute, false);

  const tickStatuses = new Array(600).fill(0);
  tickStatuses[0] = 1;
  tickStatuses[1] = 2;
  tickStatuses[599] = 15;
  const cleanTick = runGamedTickUpdate({
    statuses: tickStatuses,
    dirty: false,
  });
  assert.equal(cleanTick.dirtyGatePassed, false);
  assert.equal(cleanTick.packedByteLength, null);
  assert.equal(cleanTick.packedBytesHex, null);
  assert.equal(cleanTick.emittedStatusCount, 0);
  assert.equal(cleanTick.dirtyAfter, false);
  assert.equal(cleanTick.dirtyCleared, false);
  assert.equal(cleanTick.reportQueued, false);
  assert.equal(cleanTick.reportOpcodeHex, null);

  const pulse59 = advanceGamedHeartbeat({
    statuses: tickStatuses,
    dirty: true,
    pulse: 59,
  });
  const pulse60 = advanceGamedHeartbeat({
    statuses: tickStatuses,
    dirty: true,
    pulse: 60,
  });
  assert.equal(pulse59.tickInvoked, false);
  assert.equal(pulse59.packedByteLength, null);
  assert.equal(pulse59.emittedStatusCount, 0);
  assert.equal(pulse59.dirtyAfter, true);
  assert.equal(pulse59.dirtyCleared, false);
  assert.equal(pulse59.reportDue, false);
  assert.equal(pulse59.reportSent, false);
  assert.equal(pulse59.reportOpcodeHex, null);
  assert.equal(pulse60.tickInvoked, true);
  assert.equal(pulse60.packedByteLength, 300);
  assert.equal(pulse60.emittedStatusCount, 3);
  assert.equal(pulse60.dirtyAfter, false);
  assert.equal(pulse60.dirtyCleared, true);
  assert.equal(pulse60.reportDue, true);
  assert.equal(pulse60.reportSent, true);
  assert.equal(pulse60.reportOpcodeHex, '0xa002');

  const negativeTravelNetwork = {
    nodes: liveBundle.evidence.travel.network.nodes,
    starterVillages: liveBundle.evidence.travel.network.starters,
    edges: liveBundle.evidence.travel.network.edges.map(
      (edge, index) => (index === 0
        ? { ...edge, webDerived: true }
        : { ...edge }),
    ),
  };
  const negativeTravelSummary = buildTravelNetworkStatistics(
    negativeTravelNetwork,
  );
  assert.equal(negativeTravelSummary.stats.serverEvidenceEdges, 17);
  assert.equal(negativeTravelSummary.stats.webDerivedEdges, 1);
  const negativeTravelReconciliation =
    reconcileTravelNetworkStatistics(
      negativeTravelSummary.stats,
      getTravelOverview().stats,
    );
  assert.equal(negativeTravelReconciliation.matches, false);
  assert.equal(negativeTravelReconciliation.mismatchCount, 2);
  assert.deepEqual(negativeTravelReconciliation.mismatches, [
    { field: 'serverEvidenceEdges', computed: 17, overview: 18 },
    { field: 'webDerivedEdges', computed: 1, overview: 0 },
  ]);

  assert.equal(
    stableJson({ z: 1, a: { c: 2, b: [3] } }, 0),
    '{"a":{"b":[3],"c":2},"z":1}\n',
  );
  assert.equal(
    stableJson({ z: 1, a: { c: 2, b: [3] } }),
    '{\n  "a": {\n    "b": [\n      3\n    ],\n    "c": 2\n  },\n  "z": 1\n}\n',
  );

  assert.deepEqual(parseCliArgs([]), {
    mode: 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: true,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    mode: 'verify',
    help: false,
    write: false,
    verify: true,
    noArg: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    help: false,
    write: true,
    verify: false,
    noArg: false,
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    mode: 'help',
    help: true,
    write: false,
    verify: false,
    noArg: false,
  });
  assert.throws(
    () => parseCliArgs('--verify'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['positional']),
    /unknown or positional argument: positional/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--write', '--verify']),
    /--write and --verify cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );

  assert.throws(
    () => validateOutputDirectoryPath(''),
    /illegal output directory path/u,
  );
  assert.throws(
    () => validateOutputDirectoryPath(null),
    /illegal output directory path/u,
  );
  assert.throws(
    () => validateOutputDirectoryPath(path.parse(process.cwd()).root),
    /illegal output directory path/u,
  );
  assert.throws(
    () => validateOutputDirectoryPath(repoRoot),
    /illegal output directory path/u,
  );
  assert.throws(
    () => validateOutputDirectoryPath(projectRoot),
    /illegal output directory path/u,
  );
  assert.throws(
    () => validateOutputDirectoryPath(path.join(repoRoot, '.git')),
    /illegal output directory path/u,
  );
});

test('E146 环境变量覆盖仅在调用时解析且 --help 不加载项目输入', async () => {
  const expectedOutput = path.join(temporaryRoot, 'env-output');
  const expectedServer = path.join(temporaryRoot, 'env-server');
  const expectedClient = path.join(temporaryRoot, 'env-client', 'gayax.bin');
  withEnvironment(
    {
      GAYAX_E146_OUTPUT_DIR: expectedOutput,
      GAYAX_E146_SERVER_ROOT: expectedServer,
      GAYAX_E146_CLIENT_BIN: expectedClient,
    },
    () => {
      const resolved = resolveRuntimePaths();
      assert.equal(resolved.outputDirectory, path.resolve(expectedOutput));
      assert.equal(resolved.serverRoot, path.resolve(expectedServer));
      assert.equal(resolved.clientBinary, path.resolve(expectedClient));
      assert.equal(
        resolved.zonedDirectory,
        path.join(path.resolve(expectedServer), 'game', 'newworld', 'zoned'),
      );
    },
  );

  const helpOut = [];
  const helpErr = [];
  const helpResult = await withAsyncEnvironment(
    {
      GAYAX_E146_OUTPUT_DIR: path.join(temporaryRoot, 'does-not-exist'),
      GAYAX_E146_SERVER_ROOT: 'Z:\\does-not-exist',
      GAYAX_E146_CLIENT_BIN: 'Z:\\does-not-exist\\gayax.bin',
    },
    () => runCli(['--help'], {
      stdout: (text) => helpOut.push(text),
      stderr: (text) => helpErr.push(text),
    }),
  );
  assert.deepEqual(helpResult, { mode: 'help', exitCode: 0 });
  assert.deepEqual(helpErr, []);
  const helpText = helpOut.join('');
  assert.match(helpText, /--write/u);
  assert.match(helpText, /--verify/u);
  assert.match(helpText, /GAYAX_E146_OUTPUT_DIR/u);
  assert.match(helpText, /No arguments/u);

  const errorOut = [];
  const errorErr = [];
  const errorResult = await runCli(
    ['--help', '--write'],
    {
      stdout: (text) => errorOut.push(text),
      stderr: (text) => errorErr.push(text),
    },
  );
  assert.deepEqual(errorResult, {
    mode: 'error',
    exitCode: 1,
    error: '--help cannot be combined with --write or --verify',
  });
  assert.deepEqual(errorOut, []);
  assert.deepEqual(errorErr, [
    '--help cannot be combined with --write or --verify\n',
  ]);
});

async function withAsyncEnvironment(overrides, callback) {
  const previous = new Map(
    Object.keys(overrides).map((key) => [key, process.env[key]]),
  );
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await callback();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('E146 bundle 不变量拒绝非法断言位置、失败断言、错误 residual 与 manifest 自哈希', () => {
  const nestedAssertion = cloneBundle();
  nestedAssertion.evidence.extra = { assertions: [] };
  rerenderFiles(nestedAssertion);
  assert.throws(
    () => assertBundleInvariants(nestedAssertion),
    /evidence\.json must not contain an assertions key/u,
  );

  const failedAssertion = cloneBundle();
  failedAssertion.implementationContract.assertions[0].passed = false;
  rerenderFiles(failedAssertion);
  assert.throws(
    () => assertBundleInvariants(failedAssertion),
    /invalid assertion entry/u,
  );

  const duplicateAssertion = cloneBundle();
  duplicateAssertion.implementationContract.assertions[1].id =
    duplicateAssertion.implementationContract.assertions[0].id;
  rerenderFiles(duplicateAssertion);
  assert.throws(
    () => assertBundleInvariants(duplicateAssertion),
    /duplicate assertion id/u,
  );

  const closedResidual = cloneBundle();
  closedResidual.evidence.residuals[0].status = 'closed';
  rerenderFiles(closedResidual);
  assert.throws(
    () => assertBundleInvariants(closedResidual),
    /ten open residuals/u,
  );

  const extraOutputField = cloneBundle();
  extraOutputField.manifest.outputs[EVIDENCE_NAME].assertionCount = 1005;
  rerenderFiles(extraOutputField);
  assert.throws(
    () => assertBundleInvariants(extraOutputField),
    /must contain exactly path\/bytes\/lines\/sha256/u,
  );

  const wrongSelfExclusion = cloneBundle();
  wrongSelfExclusion.manifest.selfExcluded = 'other.json';
  rerenderFiles(wrongSelfExclusion);
  assert.throws(
    () => assertBundleInvariants(wrongSelfExclusion),
    /self-exclusion metadata mismatch/u,
  );

  const wrongScript = cloneBundle();
  wrongScript.manifest.script.bytes += 1;
  rerenderFiles(wrongScript);
  assert.throws(
    () => assertBundleInvariants(wrongScript),
    /manifest script identity mismatch/u,
  );

  const alteredFiles = new Map(liveBundle.files);
  const manifestHash = sha256(liveBundle.files.get(MANIFEST_NAME));
  alteredFiles.set(
    ACCEPTANCE_NAME,
    Buffer.from(
      `${liveBundle.files.get(ACCEPTANCE_NAME).toString('utf8')}${manifestHash}`,
      'utf8',
    ),
  );
  assert.throws(
    () => assertManifestSelfExclusion(liveBundle.manifest, alteredFiles),
    /unexpectedly embeds the manifest SHA-256/u,
  );

  const selfOutput = cloneJson(liveBundle.manifest);
  selfOutput.outputs[MANIFEST_NAME] = {
    path: `${OUTPUT_DIRECTORY_RELATIVE}/${MANIFEST_NAME}`,
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => assertManifestSelfExclusion(selfOutput),
    /manifest outputs must exclude manifest\.json/u,
  );

  for (const key of ['manifestHash', 'manifestSha256', 'selfHash', 'selfSha256']) {
    const mutated = cloneJson(liveBundle.manifest);
    mutated[key] = '0'.repeat(64);
    assert.throws(
      () => assertManifestSelfExclusion(mutated),
      /must not contain a self hash field/u,
    );
  }
});

test('E146 目录严格性拒绝缺件、多项、非普通文件、symlink/junction 与篡改字节', () => {
  const base = path.join(temporaryRoot, 'strict-base');
  writeBundleToDirectory(base, liveBundle);
  assert.deepEqual(
    inspectOutputDirectory(base),
    {
      outputDirectory: path.resolve(base),
      exists: true,
      entries: [...ARTIFACT_NAMES].sort(),
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [],
      directoryError: null,
    },
  );
  assert.equal(
    verifyOutputAgainstBundle(base, liveBundle).inspected.entries.length,
    6,
  );

  const missing = path.join(temporaryRoot, 'strict-missing');
  writeBundleToDirectory(missing, liveBundle);
  fs.unlinkSync(path.join(missing, ACCEPTANCE_NAME));
  assert.deepEqual(
    inspectOutputDirectory(missing).missingExpectedEntries,
    [ACCEPTANCE_NAME],
  );
  assert.throws(
    () => verifyOutputAgainstBundle(missing, liveBundle),
    /missing output entries/u,
  );

  const extra = path.join(temporaryRoot, 'strict-extra');
  writeBundleToDirectory(extra, liveBundle);
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(extra, liveBundle),
    /unexpected output entries: unexpected\.txt/u,
  );
  assert.throws(
    () => writeBundleToDirectory(extra, liveBundle),
    /unexpected output entries: unexpected\.txt/u,
  );

  const nonRegular = path.join(temporaryRoot, 'strict-non-regular');
  writeBundleToDirectory(nonRegular, liveBundle);
  fs.unlinkSync(path.join(nonRegular, EVIDENCE_NAME));
  fs.mkdirSync(path.join(nonRegular, EVIDENCE_NAME));
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.equal(nonRegularShape.nonRegularEntries.length, 1);
  assert.equal(nonRegularShape.nonRegularEntries[0].name, EVIDENCE_NAME);
  assert.equal(nonRegularShape.nonRegularEntries[0].directory, true);
  assert.throws(
    () => verifyOutputAgainstBundle(nonRegular, liveBundle),
    /non-regular output entries/u,
  );
  assert.throws(
    () => writeBundleToDirectory(nonRegular, liveBundle),
    /non-regular output entries/u,
  );

  const tampered = path.join(temporaryRoot, 'strict-tampered');
  writeBundleToDirectory(tampered, liveBundle);
  fs.appendFileSync(path.join(tampered, ACCEPTANCE_NAME), ' ', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(tampered, liveBundle),
    /acceptance-contract\.json byte mismatch/u,
  );

  const notDirectory = path.join(temporaryRoot, 'strict-not-directory');
  fs.writeFileSync(notDirectory, 'file', 'utf8');
  assert.equal(
    inspectOutputDirectory(notDirectory).directoryError,
    'output-path-is-not-directory',
  );
  assert.throws(
    () => verifyOutputAgainstBundle(notDirectory, liveBundle),
    /output-path-is-not-directory/u,
  );
  assert.throws(
    () => writeBundleToDirectory(notDirectory, liveBundle),
    /output-path-is-not-directory/u,
  );
  assert.throws(
    () => verifyOutputAgainstBundle(
      path.join(temporaryRoot, 'no-such-output'),
      liveBundle,
    ),
    /output directory missing/u,
  );

  const linkedDirectory = path.join(temporaryRoot, 'strict-linked-directory');
  fs.symlinkSync(
    base,
    linkedDirectory,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.equal(
      inspectOutputDirectory(linkedDirectory).directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => verifyOutputAgainstBundle(linkedDirectory, liveBundle),
      /symlink-or-junction/u,
    );
    assert.throws(
      () => writeBundleToDirectory(linkedDirectory, liveBundle),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedDirectory);
  }

  const linkedEntryBase = path.join(temporaryRoot, 'strict-linked-entry');
  writeBundleToDirectory(linkedEntryBase, liveBundle);
  const junctionTarget = path.join(temporaryRoot, 'strict-junction-target');
  fs.mkdirSync(junctionTarget);
  fs.unlinkSync(path.join(linkedEntryBase, EVIDENCE_NAME));
  fs.symlinkSync(
    junctionTarget,
    path.join(linkedEntryBase, EVIDENCE_NAME),
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedEntryShape = inspectOutputDirectory(linkedEntryBase);
    assert.equal(linkedEntryShape.nonRegularEntries.length, 1);
    assert.equal(linkedEntryShape.nonRegularEntries[0].name, EVIDENCE_NAME);
    assert.equal(linkedEntryShape.nonRegularEntries[0].symbolicLink, true);
    assert.throws(
      () => verifyOutputAgainstBundle(linkedEntryBase, liveBundle),
      /non-regular output entries/u,
    );
    assert.throws(
      () => writeBundleToDirectory(linkedEntryBase, liveBundle),
      /non-regular output entries/u,
    );
  } finally {
    removeLink(path.join(linkedEntryBase, EVIDENCE_NAME));
  }
});

test('E146 write 缺目录/子集允许重建，live 重算逐字节回读且连续写入一致', async () => {
  const outputDirectory = path.join(temporaryRoot, 'live-write-output');
  const writeResult = await writeArtifacts({
    outputDirectory,
    paths: liveBundle.analysis.paths,
  });
  assert.equal(writeResult.mode, 'write');
  assert.equal(writeResult.exitCode, 0);
  assert.equal(writeResult.status, 'written-and-live-readback-verified');
  assert.equal(writeResult.liveRecomputed, true);
  assert.equal(writeResult.assertionSummary.total, 1005);
  assert.equal(writeResult.assertionSummary.failed, 0);
  assert.equal(writeResult.residualCount, 10);
  assert.equal(writeResult.inspected.entries.length, 6);
  assert.deepEqual(writeResult.files, Object.fromEntries(
    [...liveBundle.identities].map(([name, identity]) => [
      name,
      { path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`, ...identity },
    ]),
  ));

  const firstHashes = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  fs.unlinkSync(path.join(outputDirectory, MANIFEST_NAME));
  assert.doesNotThrow(() => writeBundleToDirectory(outputDirectory, liveBundle));
  const secondHashes = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  assert.deepEqual(secondHashes, firstHashes);

  const verifyOut = [];
  const verifyErr = [];
  const verifyResult = await runCli(['--verify'], {
    outputDirectory,
    paths: liveBundle.analysis.paths,
    stdout: (text) => verifyOut.push(text),
    stderr: (text) => verifyErr.push(text),
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.status, 'verified');
  assert.equal(verifyResult.inspected.entries.length, 6);
  assert.equal(JSON.parse(verifyOut.join('')).mode, 'verify');
  assert.deepEqual(verifyErr, []);

  const readbackOut = [];
  const readbackErr = [];
  const readbackResult = await runCli([], {
    outputDirectory,
    paths: liveBundle.analysis.paths,
    stdout: (text) => readbackOut.push(text),
    stderr: (text) => readbackErr.push(text),
  });
  assert.equal(readbackResult.mode, 'readback');
  assert.equal(readbackResult.exitCode, 0);
  assert.equal(readbackResult.status, 'verified');
  assert.equal(JSON.parse(readbackOut.join('')).mode, 'readback');
  assert.deepEqual(readbackErr, []);

  const unexpectedOut = [];
  const unexpectedErr = [];
  fs.writeFileSync(path.join(outputDirectory, 'extra.bin'), 'x');
  const unexpectedResult = await runCli(['--verify'], {
    outputDirectory,
    paths: liveBundle.analysis.paths,
    stdout: (text) => unexpectedOut.push(text),
    stderr: (text) => unexpectedErr.push(text),
  });
  assert.equal(unexpectedResult.mode, 'error');
  assert.equal(unexpectedResult.exitCode, 1);
  assert.match(unexpectedResult.error, /unexpected output entries: extra\.bin/u);
  assert.deepEqual(unexpectedOut, []);
  assert.equal(unexpectedErr.length, 1);
});
