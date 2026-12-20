import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ALL_RELEVANT_ZONE_IDS,
  CHILD_ZONE_IDS,
  CLIENT_FUNCTION_PINS,
  CLIENT_INSTRUCTION_ANCHORS,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E202Error,
  E202_ERROR_CODES,
  EXTERNAL_CANDIDATE_ZONE_IDS,
  EXPECTED_COUNTS,
  EXPECTED_NEIGHBOR_OFFSETS,
  GENERATED_AT,
  HANDLER_HISTORICAL_PIN,
  ISSUE_MAPPING_STATUS,
  NEIGHBOR_TABLE_PIN,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PARENT_ZONE_ID,
  READONLY_BOUNDARY,
  REPO_INPUT_PINS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SERVER_BINARY_PIN,
  SERVER_FUNCTION_PINS,
  SERVER_INSTRUCTION_ANCHORS,
  SLOT_COUNT,
  SLOT_STRIDE_BYTES,
  SLOT_TOTAL_BYTES,
  analyzeSelectorModel,
  analyzeSlotModel,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  hex,
  inspectOutputDirectory,
  lineCount,
  parseZonesText,
  rejectUnsafeOutputShape,
  sha256,
  stableJson,
  verifyExpectedOutputs,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e202-zone299-owner-runtime-contract.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e202-zone299-owner-runtime-contract.mjs',
);
const zonesPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-client',
  'lang',
  '936',
  'zones.txt',
);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

function outputHashes(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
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
    entry.startsWith('.gayax-e202-stage-')
    || entry.startsWith(`${baseName}.gayax-e202-backup-`)
  ));
}

function runCli(argumentsList, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E202_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e202-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts(repoRoot);
  writeArtifactsAtomically(baselineDirectory, baselineArtifacts);
  baselineHashes = outputHashes(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e202-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E202 metadata, readonly boundary and pure helpers stay deterministic', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(hex(0x1234), '0x00001234');
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E202');
  assert.equal(ROUND.round, 194);
  assert.equal(ROUND.issue, 201);
  assert.deepEqual(ROUND.parentEvidenceIds, [
    'E97',
    'E110',
    'E137',
    'E143',
    'E146',
    'E198R',
    'E199',
    'E200',
    'E201',
  ]);
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(
    ROUND.status,
    'static-zone299-owner-shadow-64slot-edge-resource-contract-runtime-open',
  );
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(PARENT_ZONE_ID, 299);
  assert.deepEqual(CHILD_ZONE_IDS, [200, 201, 202, 203, 204]);
  assert.deepEqual(EXTERNAL_CANDIDATE_ZONE_IDS, [405, 406]);
  assert.deepEqual(ALL_RELEVANT_ZONE_IDS, [200, 201, 202, 203, 204, 405, 406]);
  assert.equal(SLOT_COUNT, 64);
  assert.equal(SLOT_STRIDE_BYTES, 29_872);
  assert.equal(SLOT_TOTAL_BYTES, 1_911_808);
  assert.equal(EXPECTED_NEIGHBOR_OFFSETS.length, 37);
  assert.deepEqual(EXPECTED_COUNTS, {
    zonesRows: 49,
    selectorEligible: 36,
    bit2Eligible: 46,
    parentGridWidth: 40,
    parentGridHeight: 24,
    parentGridCells: 960,
    directMapped: 500,
    directPerMember: 100,
    unmapped: 460,
    firstNeighborRecovered: 279,
    firstNeighborMembers: 248,
    firstNeighborZone405: 31,
    firstNeighborZone406: 0,
    noCandidate: 181,
    totalOffsetChecks: 35_520,
    resolvedOffsetChecks: 17_720,
    unresolvedOffsetChecks: 17_800,
    uniqueCandidateCoordinates: 560,
    zone405CandidateCoordinates: 30,
    zone406CandidateCoordinates: 30,
    slotCount: 64,
    slotStrideBytes: 29_872,
    slotTotalBytes: 1_911_808,
  });

  assert.equal(DEFAULT_OUTPUT_DIRECTORY.endsWith(
    'reverse-e202-zone299-owner-runtime-contract',
  ), true);
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e202-zone299-owner-runtime-contract',
  );
  assert.equal(REPORT_RELATIVE_PATH, (
    'Gayax逆向知识库/06-分析轮次/'
    + '2026-12-20-194-RR-06-RR-07-RR-02-E202-'
    + 'Zone299父区遮蔽-64槽边缘归属与材质运行态合同.md'
  ));
  assert.deepEqual(OUTPUT_NAMES, [
    'owner-runtime-contract.json',
    'slot-neighbor-model.json',
    'evidence-and-open-residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 3));
  assert.deepEqual(Object.keys(OUTPUT_SCHEMAS), OUTPUT_NAMES);
  assert.equal(REPO_INPUT_PINS.length, 18);
  assert.equal(SERVER_BINARY_PIN.bytes, 3_380_823);
  assert.equal(CLIENT_FUNCTION_PINS.length, 19);
  assert.equal(CLIENT_INSTRUCTION_ANCHORS.length, 23);
  assert.equal(SERVER_FUNCTION_PINS.length, 3);
  assert.equal(SERVER_INSTRUCTION_ANCHORS.length, 10);
  assert.equal(HANDLER_HISTORICAL_PIN.bytes, 1_054);
  assert.equal(NEIGHBOR_TABLE_PIN.bytes, 296);

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.originalParityClaimed, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierSshUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierGuiUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierBrowserUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierServerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingEvidenceModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.versionModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);

  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /model-invariant: .*secret-like pattern/u,
  );
  assert.equal(new E202Error('C', 'message').name, 'E202Error');
  assert.equal(E202_ERROR_CODES.MODEL_INVARIANT, 'model-invariant');
  assert.equal(E202_ERROR_CODES.INPUT_PIN_MISMATCH, 'input-pin-mismatch');
});

test('19 pinned inputs and 19/23/3/10 binary contracts stay byte-exact', () => {
  const pins = verifyPinnedFiles(repoRoot);
  assert.equal(pins.length, 19);
  assert.equal(pins.every((entry) => (
    entry.path && entry.bytes > 0 && /^[0-9a-f]{64}$/u.test(entry.sha256)
  )), true);
  const byId = Object.fromEntries(pins.map((entry) => [entry.id, entry]));
  assert.equal(byId['client-binary'].bytes, 4_337_664);
  assert.equal(byId['client-binary'].lines, 19_324);
  assert.equal(
    byId['client-binary'].sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(byId['zoned-server-binary'].bytes, 3_380_823);
  assert.equal(
    byId['zoned-server-binary'].sha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(byId['zone-200-grs'].bytes, 4_996_219);
  assert.equal(byId['zone-405-grs'].bytes, 8_088_879);
  assert.equal(byId['zone-406-grs'].bytes, 8_088_879);
  assert.equal(byId['map-dds-grs'].bytes, 140_533_142);
  assert.equal(byId['detailinfo-dds-grs'].bytes, 64_166);

  const evidence =
    baselineArtifacts.documents['evidence-and-open-residuals.json'];
  const binary = evidence.binaries;
  assert.equal(binary.clientFunctions.length, 19);
  assert.equal(binary.anchors.length, 23);
  assert.equal(binary.server.functions.length, 3);
  assert.equal(binary.server.anchors.length, 10);
  assert.equal(binary.server.processUpEnterZoneToSendEnterZoneCallSites.length, 11);
  const handler = binary.clientFunctions.find(
    (entry) => entry.name === 'handler0004',
  );
  assert.equal(handler.startVa, '0x00444c30');
  assert.equal(handler.bytes, 1_052);
  assert.equal(
    handler.sha256,
    'e72af0d11cdfc25b454a0e3883787c41a632f00a179a5ecb5d9299553b9defea',
  );
  assert.equal(binary.historicalHandlerPin.bytes, 1_054);
  assert.equal(
    binary.historicalHandlerPin.sha256,
    '863e57c97a7e1cd519790bdad7e7aa4200fe009b00b897784958d1536df72423',
  );
  assert.deepEqual(binary.neighborTable.offsets, EXPECTED_NEIGHBOR_OFFSETS);
  assert.equal(binary.neighborTable.sha256, NEIGHBOR_TABLE_PIN.sha256);
});

test('selector shadowing and 37-offset candidate universe recompute exactly', () => {
  const zoneRecords = parseZonesText(fs.readFileSync(zonesPath));
  assert.equal(zoneRecords.length, 49);
  assert.equal(zoneRecords.filter((record) => (
    (record.runtimeFlags & 2) !== 0
  )).length, 36);
  assert.equal(zoneRecords.filter((record) => (
    (record.runtimeFlags & 4) !== 0
  )).length, 46);

  const selectorModel = analyzeSelectorModel(
    zoneRecords,
    EXPECTED_NEIGHBOR_OFFSETS,
  );
  assert.equal(selectorModel.shadowing.firstMatchOwner, 200);
  assert.equal(selectorModel.shadowing.sameSelectorRectangle, true);
  assert.equal(selectorModel.shadowing.parentRectangleCells, 100);
  assert.equal(selectorModel.shadowing.parentRectangleOwner200Cells, 100);
  assert.equal(selectorModel.parent299.selectorReturns299, 0);
  assert.deepEqual(selectorModel.parent299.range, {
    xMin: 992,
    xMaxInclusive: 1001,
    yMin: 1011,
    yMaxInclusive: 1020,
    width: 10,
    height: 10,
  });
  assert.equal(selectorModel.boundingGrid.width, 40);
  assert.equal(selectorModel.boundingGrid.height, 24);
  assert.equal(selectorModel.boundingGrid.cells, 960);
  assert.equal(selectorModel.coverage.directMapped, 500);
  assert.equal(selectorModel.coverage.unmapped, 460);
  assert.equal(selectorModel.coverage.firstNeighborRecovered, 279);
  assert.equal(selectorModel.coverage.firstNeighborMemberCells, 248);
  assert.equal(selectorModel.coverage.firstNeighborZone405, 31);
  assert.equal(selectorModel.coverage.firstNeighborZone406, 0);
  assert.equal(selectorModel.coverage.noCandidate, 181);
  assert.deepEqual(
    selectorModel.memberRanges.map((entry) => [
      entry.zoneId,
      entry.ordinal,
      entry.directCells,
    ]),
    [
      [200, 16, 100],
      [201, 12, 100],
      [202, 13, 100],
      [203, 14, 100],
      [204, 15, 100],
    ],
  );

  const full = selectorModel.fullCandidateModel;
  assert.equal(full.evaluatedCenters, 960);
  assert.equal(full.offsetCount, 37);
  assert.equal(full.totalOffsetChecks, 35_520);
  assert.equal(full.resolvedOffsetChecks, 17_720);
  assert.equal(full.unresolvedOffsetChecks, 17_800);
  assert.equal(full.uniqueCandidateCoordinates, 560);
  assert.deepEqual(full.perCenterUniqueCandidateCountDistribution, {
    0: 181,
    1: 482,
    2: 279,
    3: 18,
  });
  assert.deepEqual(
    full.perZoneOffsetChecks.map((entry) => [
      entry.zoneId,
      entry.offsetChecks,
    ]),
    [
      [200, 3440],
      [201, 3195],
      [202, 3440],
      [203, 3440],
      [204, 3700],
      [405, 260],
      [406, 245],
    ],
  );
  for (const zoneId of EXTERNAL_CANDIDATE_ZONE_IDS) {
    const range = full.externalCandidateCoordinates[zoneId];
    assert.equal(range.count, 30);
    assert.equal(range.yMin, 1026);
    assert.equal(range.yMax, 1028);
  }
  assert.deepEqual(
    {
      minX: full.externalCandidateCoordinates[405].xMin,
      maxX: full.externalCandidateCoordinates[405].xMax,
      otherMinX: full.externalCandidateCoordinates[406].xMin,
      otherMaxX: full.externalCandidateCoordinates[406].xMax,
    },
    {
      minX: 1012,
      maxX: 1021,
      otherMinX: 1022,
      otherMaxX: 1031,
    },
  );
});

test('64-slot B010 state model preserves edge, empty and slot0 nuances', () => {
  const zoneRecords = parseZonesText(fs.readFileSync(zonesPath));
  const selectorModel = analyzeSelectorModel(
    zoneRecords,
    EXPECTED_NEIGHBOR_OFFSETS,
  );
  const slotModel = analyzeSlotModel(
    selectorModel,
    EXPECTED_NEIGHBOR_OFFSETS,
    zoneRecords,
  );
  assert.deepEqual(slotModel.capacity, {
    slotCount: 64,
    strideBytes: 29_872,
    strideHex: '0x74b0',
    totalBytes: 1_911_808,
    totalHex: '0x1d2c00',
    maximumActiveNeighborMatches: 37,
    minimumReusableSlotsWhenFullAndDistinct: 27,
  });
  assert.deepEqual(slotModel.finalActiveRule, {
    firstPassMarksOnlyNonNullSlotsMatchingCurrentNeighbors: true,
    secondPassReusesPointerZeroCoordinateSlots: true,
    secondPassWritesCoordinatesAndActiveButNotMainPointer: true,
    noHitRewriteCanPreserveMode2PendingStreaming: true,
    activeIsNotProvenPerFrameDrawGate: true,
  });
  assert.equal(slotModel.selectionNuance.slot0BaselineIsCapturedBeforeActiveSkip, true);
  assert.equal(
    slotModel.selectionNuance
      .activeSlot0CanRemainSelectedIfNoInactiveSlotIsFarther,
    true,
  );
  const edge = slotModel.scenarios.edge405FirstHit;
  assert.deepEqual(edge.center, [1011, 1023]);
  assert.equal(edge.result.hit, true);
  assert.equal(edge.result.offsetIndex, 25);
  assert.equal(edge.result.zoneId, 405);
  assert.deepEqual(edge.result.target, [1012, 1026]);
  assert.equal(edge.result.pointerWritePerformed, false);
  assert.deepEqual(edge.slotAfter, {
    active: 1,
    pointer: 0,
    x: 1012,
    y: 1026,
  });
  const empty = slotModel.scenarios.noCandidate;
  assert.deepEqual(empty.center, [992, 1002]);
  assert.equal(empty.result.hit, false);
  assert.equal(empty.result.coordinateWritePerformed, false);
  assert.equal(empty.modeAfter, 2);
  assert.equal(empty.ff7cAfter, 37);
  assert.deepEqual(empty.activeIndicesAfter, []);
  assert.deepEqual(slotModel.capacityStressModel, {
    scope:
      'Synthetic overwrite-all model over 560 distinct candidate coordinates; '
      + 'proves the 64-slot ceiling and eviction arithmetic, not an observed '
      + 'runtime residency order.',
    inputDistinctCoordinates: 560,
    modeledCoordinateTargets: 560,
    residentCountAfterFill: 64,
    evictionsAfterFull: 496,
    firstNeighborRecoveredDistinctTargets: 96,
    observedRuntimeResidencyClaimed: false,
    note:
      'B010 reuses pointer-zero coordinate slots and active protection changes '
      + 'the order; the stress model only bounds the table.',
  });
});

test('resource ownership separates 200..204 from 405/406 and never falls back to 299', () => {
  const owner =
    baselineArtifacts.documents['owner-runtime-contract.json'];
  const parent = owner.resourceOwnership.parent299;
  assert.equal(parent.zoneId, 299);
  assert.equal(parent.grsFilePresent, false);
  assert.equal(parent.selectorReturns299ForAnyParentGridCell, false);
  assert.deepEqual(parent.assets, {
    baseDds: false,
    basePng: false,
    lightingDds: false,
    decalDds: [false, false, false, false],
    detailInfo: false,
    tob: false,
    orphanDetailDds: true,
    orphanDetailReferencedByAnyRelevantZone: false,
  });
  assert.deepEqual(
    owner.resourceOwnership.rawCandidateCoordinates
      .selectorEligibleForParent,
    [200, 201, 202, 203, 204, 405, 406],
  );

  const rows = Object.fromEntries(
    owner.resourceOwnership.zones.map((row) => [row.zoneId, row]),
  );
  assert.deepEqual(Object.keys(rows).map(Number), ALL_RELEVANT_ZONE_IDS);
  for (const zoneId of CHILD_ZONE_IDS) {
    const row = rows[zoneId];
    assert.equal(row.grs.hasW, true);
    assert.equal(row.grs.hasF, false);
    assert.equal(row.grs.hasG, false);
    assert.equal(row.grs.rawKinds.lay.count, 100);
    assert.equal(row.grs.rawKinds.h.count >= 100, true);
    assert.equal(row.grs.rawKinds.t.count >= 100, true);
    assert.equal(row.assets.mapDds.base, true);
    assert.equal(row.assets.mapDds.lighting, true);
    assert.equal(row.assets.mapDds.decals.length, 4);
    assert.equal(row.assets.mapPng.base, true);
    assert.equal(row.assets.info.tob, true);
    assert.equal(row.assets.detailInfo.file, true);
    assert.deepEqual(row.assets.detailInfo.decoded.baseDetailIds, [163]);
    assert.equal(
      Object.values(row.assets.detailInfo.detailDdsPresent)
        .every(Boolean),
      true,
    );
  }
  for (const zoneId of EXTERNAL_CANDIDATE_ZONE_IDS) {
    const row = rows[zoneId];
    assert.equal(row.grs.hasW, false);
    assert.equal(row.grs.hasF, false);
    assert.equal(row.grs.hasG, true);
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(row.grs.rawKinds).map(([key, value]) => [
          key,
          value.count,
        ]),
      ),
      { h: 120, t: 120, lay: 100, grass: 100, g: 100 },
    );
    assert.equal(row.assets.mapDds.base, true);
    assert.equal(row.assets.mapDds.lighting, false);
    assert.deepEqual(row.assets.mapDds.decals, []);
    assert.equal(row.assets.mapPng.base, true);
    assert.equal(row.assets.info.tob, true);
    assert.equal(row.assets.detailInfo.file, true);
    assert.deepEqual(row.assets.detailInfo.decoded.baseDetailIds, [157]);
    assert.deepEqual(row.assets.detailInfo.decoded.layerDetailIds, []);
    assert.equal(row.assets.detailInfo.detailDdsPresent[157], true);
  }
  assert.equal(
    owner.resourceOwnership.zones.every((row) => (
      row.grs.entriesWithNoKnownRawPrefix.length === 0
    )),
    true,
  );
});

test('EnterZone +0x44/+0x48 anchors and server/client consumption stay corrected', () => {
  const owner =
    baselineArtifacts.documents['owner-runtime-contract.json'];
  const evidence =
    baselineArtifacts.documents['evidence-and-open-residuals.json'];
  const anchors = Object.fromEntries(
    evidence.binaries.server.anchors.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    anchors.send_enter_zone_spawn_owner_to_wire44.va,
    '0x080e67d5',
  );
  assert.equal(
    anchors.send_enter_zone_spawn_owner_to_wire44.bytesHex,
    '8b008945dc',
  );
  assert.equal(
    anchors.send_enter_zone_global_zoneid_to_wire48.va,
    '0x080e681d',
  );
  assert.equal(
    anchors.send_enter_zone_global_zoneid_to_wire48.bytesHex,
    'a1707316088945e0',
  );

  const dual = owner.serverClientDualIdentity;
  assert.deepEqual(dual.clientConsumption.xyzScale20, [
    'wire+0x38',
    'wire+0x3c',
    'wire+0x40',
  ]);
  assert.equal(dual.clientConsumption.targetZoneId, 'wire+0x08');
  assert.equal(dual.clientConsumption.spawnId, 'wire+0x0a');
  assert.equal(dual.clientConsumption.wireTail44ReadByHandler, false);
  assert.equal(dual.clientConsumption.wireTail48Read, false);
  assert.match(dual.clientConsumption.correction, /wire\+0x44/u);
  assert.match(dual.clientConsumption.correction, /wire\+0x48/u);
  assert.match(dual.clientConsumption.correction, /0x08167370/u);
  assert.match(dual.serverEnterZone.spawnOwnerCandidateField, /wire\+0x44/u);
  assert.match(dual.serverEnterZone.spawnOwnerCandidateField, /spawnAssociation\+0x14/u);
  assert.match(dual.serverEnterZone.globalZonedZoneIdField, /wire\+0x48/u);
  assert.match(dual.serverEnterZone.globalZonedZoneIdField, /0x08167370/u);
  assert.doesNotMatch(
    dual.serverEnterZone.wireTailConsumption,
    /remains zero/u,
  );
  assert.equal(
    owner.forbiddenShortcuts.some((entry) => (
      entry.includes('Do not label wire+0x44 as global zoneid')
    )),
    true,
  );
  assert.equal(
    owner.forbiddenShortcuts.some((entry) => (
      entry.includes('Do not use wire+0x44 or wire+0x48 as an override')
    )),
    true,
  );
  assert.equal(owner.implementationRequirements.length, 6);
  assert.deepEqual(
    owner.implementationRequirements.map((entry) => entry.id),
    [
      'E202-I01',
      'E202-I02',
      'E202-I03',
      'E202-I04',
      'E202-I05',
      'E202-I06',
    ],
  );
  assert.match(
    owner.implementationRequirements.find((entry) => entry.id === 'E202-I06')
      .requirement,
    /wire\+0x44.*spawn owner\/CharID.*wire\+0x48.*global zoned zoneid/u,
  );
  assert.deepEqual(
    evidence.openResiduals.map((entry) => entry.id),
    [
      'E202-R01',
      'E202-R02',
      'E202-R03',
      'E202-R04',
      'E202-R05',
      'E202-R06',
      'E202-R07',
      'E202-R08',
      'E202-R09',
    ],
  );
  assert.equal(
    evidence.openResiduals.every((entry) => (
      entry.status === 'open'
      && entry.claim.length > 30
      && entry.capture.length > 30
      && entry.passCriteria.length > 30
    )),
    true,
  );
  assert.equal(
    evidence.runtimeCaptureProtocol.productChangesAllowedFromThisEvidence,
    false,
  );
  assert.equal(evidence.runtimeCaptureProtocol.runtimeParityClaimed, false);
});

test('artifacts, manifest, report and repository readback stay synchronized', () => {
  const owner =
    baselineArtifacts.documents['owner-runtime-contract.json'];
  const slot =
    baselineArtifacts.documents['slot-neighbor-model.json'];
  const evidence =
    baselineArtifacts.documents['evidence-and-open-residuals.json'];
  const manifest = baselineArtifacts.documents['manifest.json'];
  assert.equal(owner.schema, OUTPUT_SCHEMAS['owner-runtime-contract.json']);
  assert.equal(slot.schema, OUTPUT_SCHEMAS['slot-neighbor-model.json']);
  assert.equal(
    evidence.schema,
    OUTPUT_SCHEMAS['evidence-and-open-residuals.json'],
  );
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(owner.staticOnly, true);
  assert.equal(owner.runtimeClaim, false);
  assert.equal(owner.originalParityClaimed, false);
  assert.equal(slot.staticOnly, true);
  assert.equal(slot.runtimeClaim, false);
  assert.equal(evidence.originalParityClaimed, false);

  assert.deepEqual(evidence.assertions, {
    total: 25,
    passed: 25,
    failed: 0,
    ids: [
      'inputs-pinned',
      'zones-census',
      'zonedata-bounds',
      'client-function-pins',
      'handler-exact-vs-e97-padding',
      'server-binary-pins',
      'server-enterzone-tail-ownership',
      'selector-shadowing',
      'parent-grid-size',
      'direct-member-cells',
      'unmapped-recovery-empty',
      'full-candidate-counts',
      'external-candidate-ranges',
      'slot-capacity-layout',
      'edge-405-offset-25',
      'no-candidate-b010',
      'slot0-active-nuance',
      'capacity-stress-model',
      'parent299-no-client-resources',
      'member-resource-matrix',
      'external405-406-resource-matrix',
      'resource-raw-prefix-complete',
      'no-parent299-tinfo-fallback',
      'open-residuals-all-open',
      'assertion-ledger-self-consistent',
    ],
    entries: evidence.assertions.entries,
  });
  assert.equal(owner.totals.assertionsPassed, 25);
  assert.equal(owner.totals.serverInstructionAnchors, 10);
  assert.equal(owner.totals.clientInstructionAnchors, 23);
  assert.equal(owner.totals.openResiduals, 9);

  assert.equal(manifest.artifact, 'manifest');
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 4);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files.some((entry) => entry.name === 'manifest.json'), false);
  assert.deepEqual(manifest.report, {
    path: REPORT_RELATIVE_PATH,
    outputSetMember: false,
  });
  for (const entry of manifest.files) {
    assert.deepEqual(
      {
        bytes: entry.bytes,
        lines: entry.lines,
        sha256: entry.sha256,
      },
      baselineHashes[entry.name],
    );
  }

  const readback = verifyExpectedOutputs(
    baselineDirectory,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(readback.checked, 4);
  assert.equal(readback.matched, 4);
  assert.equal(readback.entries.every((entry) => entry.matched), true);

  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(outputHashes(DEFAULT_OUTPUT_DIRECTORY), baselineHashes);
  const repositoryReadback = verifyExpectedOutputs(
    DEFAULT_OUTPUT_DIRECTORY,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(repositoryReadback.checked, 4);
  assert.equal(repositoryReadback.matched, 4);

  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E202/u);
  assert.match(report, /25\/25/u);
  assert.match(report, /35,520/u);
  assert.match(report, /17,720/u);
  assert.match(report, /560/u);
  assert.match(report, /0x74b0/u);
  assert.match(report, /0x08167370/u);
  assert.match(report, /wire\+0x44/u);
  assert.match(report, /wire\+0x48/u);
  assert.match(report, /9 项/u);
  assert.match(report, /runtimeClaim:\s*false/u);
  assert.doesNotMatch(report, /wire\+0x48 remains zero/u);
});

test('output drift, input drift and unsafe output shapes fail closed', () => {
  const extra = copyOutput('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assert.throws(
    () => verifyExpectedOutputs(extra, baselineArtifacts.expectedTexts),
    /unexpected-output-entries/u,
  );
  assert.throws(
    () => writeArtifactsAtomically(extra, baselineArtifacts),
    /output-shape-violation/u,
  );
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const missing = copyOutput('missing');
  fs.rmSync(path.join(missing, 'manifest.json'));
  assert.throws(
    () => verifyExpectedOutputs(missing, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const tampered = copyOutput('tampered');
  fs.appendFileSync(path.join(tampered, 'manifest.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, baselineArtifacts.expectedTexts),
    /output-content-mismatch/u,
  );

  const nonRegular = copyOutput('non-regular');
  fs.rmSync(path.join(nonRegular, 'owner-runtime-contract.json'));
  fs.mkdirSync(path.join(nonRegular, 'owner-runtime-contract.json'));
  assert.throws(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(nonRegular)),
    /output-shape-violation/u,
  );
  assert.throws(
    () => verifyExpectedOutputs(nonRegular, baselineArtifacts.expectedTexts),
    /non-regular-output-entries/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assert.throws(
    () => verifyExpectedOutputs(absent, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const fileInsteadOfDirectory = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(fileInsteadOfDirectory, 'x');
  assert.equal(
    inspectOutputDirectory(fileInsteadOfDirectory).directoryError,
    'output-directory-is-not-a-directory',
  );
  assert.throws(
    () => verifyExpectedOutputs(
      fileInsteadOfDirectory,
      baselineArtifacts.expectedTexts,
    ),
    /output-directory-invalid/u,
  );

  const emptyRoot = path.join(temporaryRoot, 'empty-root');
  fs.mkdirSync(emptyRoot);
  assert.throws(
    () => verifyPinnedFiles(emptyRoot),
    /input-missing/u,
  );

  const driftRoot = path.join(temporaryRoot, 'drift-root');
  const firstPinPath = path.join(
    driftRoot,
    ...REPO_INPUT_PINS[0].path.split('/'),
  );
  fs.mkdirSync(path.dirname(firstPinPath), { recursive: true });
  fs.writeFileSync(firstPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-pin-mismatch/u,
  );
});

test('atomic double write, argument parser and CLI readback keep exact set', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.throws(
    () => assertSupportedArguments(['--bad']),
    /unsupported-arguments/u,
  );
  assert.throws(
    () => assertSupportedArguments(['--verify', '--write']),
    /unsupported-arguments/u,
  );
  assert.throws(
    () => assertSupportedArguments(['--help']),
    /unsupported-arguments/u,
  );

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const writeRun = runCli(['--write'], cliOutput);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E202');
  assert.equal(writeJson.round, 194);
  assert.equal(writeJson.assertions.passed, 25);
  assert.equal(writeJson.assertions.total, 25);
  assert.equal(writeJson.readback.checked, 4);
  assert.equal(writeJson.readback.matched, 4);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);
  assert.equal(writeJson.report.outputSetMember, false);
  assert.equal(
    writeJson.manifest.sha256,
    baselineHashes['manifest.json'].sha256,
  );
  assert.equal(writeJson.totals.serverInstructionAnchors, 10);
  assert.equal(writeJson.totals.openResiduals, 9);

  const readbackRun = runCli([], cliOutput);
  assert.equal(readbackRun.status, 0, readbackRun.stderr);
  const readbackJson = JSON.parse(readbackRun.stdout);
  assert.equal(readbackJson.mode, 'readback');
  assert.equal(readbackJson.readback.checked, 4);
  assert.equal(readbackJson.readback.matched, 4);
  assert.equal(readbackJson.manifest.sha256, writeJson.manifest.sha256);

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /output-shape-violation/u);

  const invalidRun = runCli(['--help'], cliOutput);
  assert.equal(invalidRun.status, 1);
  assert.match(invalidRun.stderr, /unsupported-arguments/u);
});
