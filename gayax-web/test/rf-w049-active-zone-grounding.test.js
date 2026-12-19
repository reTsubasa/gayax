import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W049_ACTIVE_ZONE_IDS,
  RF_W049_ALIAS_MAP,
  RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS,
  RF_W049_CANONICAL_SCENE_IDS,
  RF_W049_CONTRACT_SCHEMA,
  RF_W049_DATE,
  RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS,
  RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
  RF_W049_FROZEN_INPUT_BYTES,
  RF_W049_FROZEN_INPUT_COUNT,
  RF_W049_FROZEN_INPUTS,
  RF_W049_GENERATED_AT,
  RF_W049_INTERIOR_ZONE_IDS,
  RF_W049_ISSUE,
  RF_W049_ISSUE_NUMBER,
  RF_W049_OUTDOOR_ZONE_IDS,
  RF_W049_RESIDUAL_REGISTER_SCHEMA,
  RF_W049_RESIDUAL_SPECS,
  RF_W049_ROUND,
  RF_W049_SEMANTIC_BRIDGE_LABELS,
  RF_W049_SERVER_TERRAIN_MISSING_IDS,
  RF_W049_SERVER_TERRAIN_PRESENT_IDS,
  RF_W049_SHADOW_ZONE_IDS,
  RF_W049_STARTER_VILLAGES,
  RF_W049_STATUS,
  RF_W049_TICKET_REQUIRED_ZONE_IDS,
  RF_W049_W037_COVERED_ZONE_IDS,
  RF_W049_W037_UNCOVERED_ZONE_IDS,
  RF_W049_WORK_ITEM,
  RF_W049_WORK_RECORD_PATH,
  assertRfW049ContractInvariants,
  assertRfW049ResidualRegisterInvariants,
  buildRfW049Contract,
  buildRfW049ResidualRegister,
  computeRf049InputAggregate,
  loadRf049FrozenInputs,
  recomputeModelDocument,
  recomputeTobDocument,
  stableJson,
  verifyRf049FrozenFiles,
} from '../src/rf-w049-active-zone-grounding-contract.js';
import {
  RF_W049_ASSERTION_NAMES,
  RF_W049_CONTENT_ARTIFACT_NAMES,
  RF_W049_MANIFEST_SCHEMA,
  RF_W049_VERIFIER_ARTIFACT_NAMES,
  assembleRf049ContentFiles,
  createRfW049Bundle,
  evaluateRf049Assertions,
  inspectRfW049OutputDirectory,
  inspectRfW049WorkRecord,
  parseRfW049QaArgs,
  runRfW049LiveAudit,
  runRfW049QaCli,
  validateRfW049Bundle,
  verifyRfW049OutputDirectory,
  writeRfW049Artifacts,
} from '../scripts/qa-rf-w049-active-zone-grounding.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');

let temporaryRoots;
let liveFrozenInputs;
let liveBundle;
let liveContract;
let liveResiduals;

before(() => {
  temporaryRoots = [];
  liveFrozenInputs = loadRf049FrozenInputs();
  liveBundle = createRfW049Bundle({ frozenInputs: liveFrozenInputs });
  liveContract = liveBundle.contract;
  liveResiduals = liveBundle.residualRegister;
});

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w049-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory(prefix = 'gayax-rf-w049-') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function zoneContract(zoneId) {
  return liveContract.activeZones.find((row) => row.zoneId === zoneId);
}

function terrainRow(zoneId) {
  return liveContract.terrainAuthority.rows.find(
    (row) => row.zoneId === zoneId,
  );
}

function assertContractMutation(mutator, pattern = /RF-W049/) {
  const forged = structuredClone(liveContract);
  mutator(forged);
  assert.throws(
    () => assertRfW049ContractInvariants(forged),
    pattern,
  );
}

function assertDocumentFailure(mutator, pattern = /RF-W049/) {
  const documents = structuredClone(liveBundle.documents);
  mutator(documents);
  assert.throws(
    () => buildRfW049Contract({
      frozenInputs: liveFrozenInputs,
      documents,
    }),
    pattern,
  );
}

function writeAndVerify(directory) {
  const written = writeRfW049Artifacts(directory, { bundle: liveBundle });
  const verified = verifyRfW049OutputDirectory(directory, {
    bundle: liveBundle,
  });
  assert.equal(written.written, true);
  assert.equal(verified.status, 'verified');
  assert.deepEqual(verified.mismatches, []);
  return verified;
}

function diskFileMap(directory) {
  return new Map(
    RF_W049_VERIFIER_ARTIFACT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

test('RF-W049 合同元数据固定为已登记 GitHub Issue 的静态失败闭合切片', () => {
  assert.equal(
    liveContract.schema,
    'gayax-rf-w049-active-zone-grounding-contract-v1',
  );
  assert.equal(liveContract.schema, RF_W049_CONTRACT_SCHEMA);
  assert.equal(liveContract.workItem, RF_W049_WORK_ITEM);
  assert.equal(liveContract.issue, '#147');
  assert.equal(liveContract.issue, RF_W049_ISSUE);
  assert.equal(liveContract.issueNumber, 147);
  assert.equal(liveContract.issueNumber, RF_W049_ISSUE_NUMBER);
  assert.equal(liveContract.round, 138);
  assert.equal(liveContract.round, RF_W049_ROUND);
  assert.equal(liveContract.date, '2026-12-19');
  assert.equal(liveContract.date, RF_W049_DATE);
  assert.equal(liveContract.generatedAt, '2026-12-19T00:00:00.000Z');
  assert.equal(liveContract.generatedAt, RF_W049_GENERATED_AT);
  assert.equal(liveContract.status, RF_W049_STATUS);
  assert.equal(liveContract.staticOnly, true);
  assert.equal(liveContract.runtimeExecutionClaim, false);
  assert.equal(liveContract.originalParityClaim, false);
  assert.equal(liveContract.productIntegrationApplied, false);
  assert.equal(liveContract.workRecord.path, RF_W049_WORK_RECORD_PATH);
  assert.equal(liveContract.workRecord.issuePlaceholder, false);
  assert.equal(liveContract.workRecord.rootBackfilled, true);
  assert.equal(
    liveContract.issueBackfillNote.includes('GitHub Issue #147'),
    true,
  );
  assert.equal(liveContract.runtimeBoundary.issueCreated, false);
  assert.equal(liveContract.runtimeBoundary.gitWritePerformed, false);
  assert.equal(liveContract.runtimeBoundary.sharedIndexModified, false);
  assert.equal(liveContract.runtimeBoundary.versionModified, false);
});

test('RF-W049 Active17、6 outdoor、11 interior、9 canonical、别名与 shadow 精确对齐', () => {
  assert.deepEqual(liveContract.activeSet.activeZoneIds, RF_W049_ACTIVE_ZONE_IDS);
  assert.deepEqual(liveContract.activeSet.outdoorZoneIds, RF_W049_OUTDOOR_ZONE_IDS);
  assert.deepEqual(liveContract.activeSet.interiorZoneIds, RF_W049_INTERIOR_ZONE_IDS);
  assert.deepEqual(liveContract.activeSet.canonicalSceneIds, RF_W049_CANONICAL_SCENE_IDS);
  assert.deepEqual(liveContract.activeSet.aliasMap, {
    122: '222',
    322: '222',
  });
  assert.deepEqual(liveContract.activeSet.aliasMap, RF_W049_ALIAS_MAP);
  assert.deepEqual(liveContract.activeSet.shadowZoneIds, ['420']);
  assert.deepEqual(liveContract.activeSet.shadowZoneIds, RF_W049_SHADOW_ZONE_IDS);
  assert.equal(liveContract.activeSet.shadowExcludedFromActiveVisualSet, true);
  assert.equal(liveContract.activeZones.length, 17);
  assert.equal(liveContract.activeZones.some((row) => row.zoneId === '420'), false);
  assert.deepEqual(
    liveContract.activeZones.filter((row) => row.category === 'outdoor')
      .map((row) => row.zoneId),
    RF_W049_OUTDOOR_ZONE_IDS,
  );
  assert.deepEqual(
    liveContract.activeZones.filter((row) => row.category === 'interior')
      .map((row) => row.zoneId),
    RF_W049_INTERIOR_ZONE_IDS,
  );
  assert.equal(zoneContract('122').canonicalSceneId, '222');
  assert.equal(zoneContract('122').isAlias, true);
  assert.equal(zoneContract('322').canonicalSceneId, '222');
  assert.equal(zoneContract('322').isAlias, true);
  for (const zoneId of RF_W049_CANONICAL_SCENE_IDS) {
    assert.equal(zoneContract(zoneId).canonicalSceneId, zoneId);
    assert.equal(zoneContract(zoneId).isAlias, false);
  }
});

test('RF-W049 30 个冻结输入字节、SHA-256 与聚合哈希精确固定', () => {
  assert.equal(liveFrozenInputs.exactFileCount, 30);
  assert.equal(liveFrozenInputs.exactFileCount, RF_W049_FROZEN_INPUT_COUNT);
  assert.equal(liveFrozenInputs.aggregateBytes, 101_486_381);
  assert.equal(liveFrozenInputs.aggregateBytes, RF_W049_FROZEN_INPUT_BYTES);
  assert.equal(
    liveFrozenInputs.aggregateManifestSha256,
    'd0fd7f3b098d6e92f975e3f7e429b44381c15a66f8196e60d6dc7527f94c61bc',
  );
  assert.equal(
    liveFrozenInputs.aggregateManifestSha256,
    RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
  );
  assert.equal(liveFrozenInputs.identities.length, 30);
  assert.deepEqual(
    computeRf049InputAggregate(liveFrozenInputs.identities),
    {
      exactFileCount: RF_W049_FROZEN_INPUT_COUNT,
      aggregateBytes: RF_W049_FROZEN_INPUT_BYTES,
      aggregateManifestSha256: RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
      manifestRule:
        liveFrozenInputs.manifestRule,
    },
  );
  assert.equal(
    liveContract.inputs.identities.every((entry) => (
      entry.logicalPath.endsWith('.json')
      || entry.logicalPath.endsWith('.tob')
    )),
    true,
  );
  assert.deepEqual(
    [...new Set(liveContract.inputs.identities.map((entry) => entry.group))].sort(),
    ['E144', 'E147', 'E148', 'MODEL', 'RF-W028', 'RF-W036', 'RF-W037', 'RF-W038', 'TERRAIN', 'TOB'],
  );
  assert.equal(
    liveContract.inputs.groupCounts.MODEL,
    9,
  );
  assert.equal(
    liveContract.inputs.groupCounts.TOB,
    9,
  );
});

test('RF-W049 原始 9 模型、11 路由资源与 E147 9 canonical 场景精确复算', () => {
  assert.equal(liveContract.resources.canonicalSceneCount, 9);
  assert.equal(liveContract.resources.activeRouteCount, 11);
  assert.deepEqual(liveContract.resources.canonicalTotals, {
    primitiveCount: 12_000,
    vertexCount: 1_048_758,
    triangleCount: 727_206,
    referencedSourceTextureCount: 180,
    usedTextureCount: 172,
    runtimeTextureCount: 180,
  });
  assert.deepEqual(liveContract.resources.activeRouteTotals, {
    routeCount: 11,
    canonicalSceneCount: 9,
    aliasRouteCount: 2,
    primitiveCount: 12_226,
    vertexCount: 1_075_832,
    triangleCount: 751_446,
    referencedSourceTextureCount: 194,
    usedTextureCount: 184,
    runtimeTextureCount: 194,
  });
  const expectedPerScene = {
    120: [62, 21_012, 20_127, 13],
    121: [3_189, 220_398, 112_087, 39],
    131: [6_673, 434_131, 221_127, 34],
    220: [559, 94_629, 182_625, 51],
    221: [517, 77_735, 35_900, 13],
    222: [113, 13_537, 12_120, 6],
    320: [231, 58_877, 54_976, 5],
    321: [509, 112_165, 76_764, 2],
    520: [147, 16_274, 11_480, 9],
  };
  for (const scene of liveContract.resources.canonicalScenes) {
    assert.deepEqual(
      [
        scene.primitiveCount,
        scene.vertexCount,
        scene.triangleCount,
        scene.usedTextureCount,
      ],
      expectedPerScene[scene.zoneId],
    );
    assert.equal(scene.bridgeTokenMatchCount, 0);
    assert.equal(scene.logicalPath.endsWith(`/z${scene.zoneId}.json`), true);
  }
  assert.equal(
    liveContract.resources.bridgeTokenScan.canonicalModelMatchCount,
    0,
  );
  assert.deepEqual(liveContract.resources.bridgeTokenScan.matchedRows, []);
  assert.equal(liveContract.transforms.canonicalSceneCount, 9);
  assert.equal(liveContract.transforms.canonicalScenes.length, 9);
  assert.equal(
    liveContract.transforms.canonicalScenes.every((scene) => (
      scene.presentationOnly === true
      && scene.authoritativeCollision === false
      && scene.primitiveDigestExact === true
    )),
    true,
  );
  assert.equal(liveContract.transforms.presentationPolicy.scale, 0.05);
  assert.deepEqual(liveContract.transforms.presentationPolicy.axisSigns, [1, 1, -1]);
  assert.equal(liveContract.transforms.presentationPolicy.authoritativeCollision, false);
  assert.equal(liveContract.transforms.presentationPolicy.runtimeAuthority, false);
  assert.equal(liveContract.transforms.presentationPolicy.assetRelocationApplied, 0);
});

test('RF-W049 原始 9 TOB 精确复算 1183/904/899/5/279 与 5 条越界记录', () => {
  assert.deepEqual(liveContract.tob.totals, {
    allRecordCount: 1_183,
    knownLayoutRecordCount: 904,
    validInBoundsRecordCount: 899,
    invalidCoordinateRecordCount: 5,
    unknownTypeRecordCount: 279,
  });
  assert.equal(liveContract.tob.recordBytes, 32);
  assert.deepEqual(liveContract.tob.knownTypeIds, [0, 1, 2, 3, 4, 6, 7]);
  assert.equal(liveContract.tob.type4RecordCount, 64);
  const expectedPerScene = {
    120: [436, 408, 407, 1, 28],
    121: [204, 137, 136, 1, 67],
    131: [53, 0, 0, 0, 53],
    220: [104, 98, 98, 0, 6],
    221: [127, 70, 69, 1, 57],
    222: [3, 0, 0, 0, 3],
    320: [27, 27, 26, 1, 0],
    321: [217, 152, 151, 1, 65],
    520: [12, 12, 12, 0, 0],
  };
  for (const scene of liveContract.tob.canonicalScenes) {
    assert.deepEqual(
      [
        scene.allRecordCount,
        scene.knownLayoutRecordCount,
        scene.validInBoundsRecordCount,
        scene.invalidCoordinateRecordCount,
        scene.unknownTypeRecordCount,
      ],
      expectedPerScene[scene.zoneId],
    );
  }
  assert.deepEqual(
    liveContract.tob.invalidRecords.map((row) => (
      [row.zoneId, row.recordIndex, row.type, row.id]
    )),
    [
      ['120', 0, 2, 26],
      ['121', 0, 3, 248],
      ['221', 0, 3, 204],
      ['320', 0, 3, 251],
      ['321', 0, 4, 69],
    ],
  );
  assert.equal(
    liveContract.tob.invalidRecords.every((row) => (
      row.validCoordinate === false
      && row.rawHex.length === 64
    )),
    true,
  );
});

test('RF-W049 地形 13/4、四区 fail-closed null、220/320 不提升与 410 权威零', () => {
  assert.equal(liveContract.terrainAuthority.rows.length, 17);
  assert.equal(liveContract.summary.terrainPresent, 13);
  assert.equal(liveContract.summary.terrainMissing, 4);
  assert.deepEqual(
    liveContract.terrainAuthority.serverTerrainPresentIds,
    RF_W049_SERVER_TERRAIN_PRESENT_IDS,
  );
  assert.deepEqual(
    liveContract.terrainAuthority.serverTerrainMissingIds,
    RF_W049_SERVER_TERRAIN_MISSING_IDS,
  );
  assert.equal(
    liveContract.terrainAuthority.rows
      .filter((row) => row.e147Recovery !== null)
      .every((row) => row.e147Recovery.mutationAllowed === false),
    true,
  );
  for (const zoneId of RF_W049_SERVER_TERRAIN_MISSING_IDS) {
    const row = terrainRow(zoneId);
    assert.equal(row.terrainAvailable, false);
    assert.equal(row.terrain, null);
    assert.equal(row.blocker, 'server-terrain-missing');
    assert.equal(row.fallbackZeroApplied, false);
    assert.equal(row.returnCode, null);
    assert.equal(row.usedCode2, false);
    assert.equal(row.appliedBaseHeightWorld, null);
    assert.equal(row.fallbackGroundRaw, 0);
    assert.equal(row.zeroAuthority, 'not-applicable-fallback-ground-not-applied');
    assert.equal(row.e147Recovery.clientTerrainRegistered, false);
    assert.equal(row.e147Recovery.clientTerrainPackagePresent, false);
    assert.equal(row.e147Recovery.mutationAllowed, false);
  }
  assert.deepEqual(
    liveContract.terrainAuthority.heightOnlyRecoveryNotPromotedIds,
    ['220', '320'],
  );
  for (const zoneId of RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS) {
    const row = terrainRow(zoneId);
    assert.equal(row.heightOnlyRecoveryNotPromoted, true);
    assert.equal(row.e147Recovery.heightRecoverable, true);
    assert.equal(row.e147Recovery.tinfoRecoverable, false);
    assert.equal(row.e147Recovery.webTerrainMetadataPresent, false);
    assert.equal(row.terrainAvailable, false);
    assert.equal(row.terrain, null);
  }
  for (const zoneId of ['120', '520']) {
    const row = terrainRow(zoneId);
    assert.equal(row.e147Recovery.heightRecoverable, false);
    assert.equal(row.e147Recovery.tinfoRecoverable, false);
    assert.equal(row.e147Recovery.recoveryClass, 'height-and-tinfo-non-derivable');
  }
  const z410 = terrainRow('410');
  assert.equal(z410.terrainAvailable, true);
  assert.equal(typeof z410.terrain, 'object');
  assert.equal(z410.returnCode, 2);
  assert.equal(z410.usedCode2, true);
  assert.equal(z410.appliedBaseHeightWorld, 0);
  assert.equal(z410.blocker, null);
  assert.equal(z410.fallbackZeroApplied, false);
  assert.equal(z410.zeroAuthority, 'authoritative-base-height-code2-zero');
  assert.deepEqual(liveContract.terrainAuthority.authoritativeZeroZoneIds, ['410']);
  assert.deepEqual(liveContract.terrainAuthority.authoritativeZeroZoneIds, RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS);
  for (const row of liveContract.terrainAuthority.rows.filter(
    (entry) => entry.zoneId !== '410',
  )) {
    assert.equal(row.zeroAuthority === 'authoritative-base-height-code2-zero', false);
  }
  assert.equal(liveContract.terrainAuthority.e147RecoveryInventory.rows.length, 11);
  assert.equal(
    liveContract.terrainAuthority.e147RecoveryInventory.rows.filter(
      (row) => row.clientTerrainRegistered,
    ).length,
    0,
  );
  assert.equal(
    liveContract.terrainAuthority.e147RecoveryInventory.summary.clientTerrainAbsentActiveInteriorCount,
    11,
  );
  assert.equal(liveContract.terrainAuthority.w038Summary.allPassed, true);
  assert.equal(liveContract.terrainAuthority.w038Summary.presentTerrainZones, 13);
  assert.equal(liveContract.terrainAuthority.w038Summary.missingTerrainZones, 4);
});

test('RF-W049 W036 保留 11 个 interior 历史 null 并完成 13272 与 4558 对账', () => {
  assert.equal(liveContract.w036.historicalNullInteriorRows.length, 11);
  const nullIds = liveContract.w036.historicalNullInteriorRows.map(
    (row) => row.zoneId,
  );
  assert.deepEqual(nullIds, RF_W049_INTERIOR_ZONE_IDS);
  for (const row of liveContract.w036.historicalNullInteriorRows) {
    assert.equal(row.counts, null);
    assert.equal(row.classificationCounts, null);
    assert.equal(row.grounding, null);
    assert.equal(row.mappedBaselineZone, false);
    assert.equal(row.preserved, true);
    const active = zoneContract(row.zoneId);
    assert.equal(active.w036Historical.counts, null);
    assert.equal(active.w036Historical.classificationCounts, null);
    assert.equal(active.w036Historical.grounding, null);
    assert.equal(active.w036Historical.preservedNullForInterior, true);
  }
  assert.deepEqual(liveContract.w036.rawReconciliation, {
    rawRecords: 13_272,
    mappedRecords: 12_873,
    rawExceptions: 23,
    diagnosticOnlyRecords: 376,
    mappedPlusExceptionsPlusDiagnostics: 13_272,
    unclassifiedRawRecords: 0,
    rawEqualsMappedPlusExceptionsPlusDiagnostics: true,
  });
  assert.equal(liveContract.w036.mapping.checkedMappedRows, 12_873);
  assert.equal(liveContract.w036.mapping.unresolvedRows, 0);
  assert.equal(liveContract.w036.mapping.mismatchCandidates, 4_558);
  assert.equal(liveContract.w036.mapping.terrainAnchoredOrigin, 3_675);
  assert.equal(liveContract.w036.mapping.sourceElevationAuthoritative, 883);
  assert.equal(
    liveContract.w036.mapping.terrainAnchoredOrigin
      + liveContract.w036.mapping.sourceElevationAuthoritative,
    4_558,
  );
  assert.equal(liveContract.w036.mapping.boundsOverlapCandidates, 609);
  assert.equal(liveContract.w036.mapping.runtimeCorrectionApprovedCount, 0);
  assert.equal(liveContract.w036.mapping.runtimeCorrectionApplied, false);
  assert.equal(liveContract.w036.mapping.assetRelocationApplied, 0);
  assert.equal(liveContract.w036.mapping.defaultPlacementPolicyChanged, false);
  assert.equal(liveContract.w036.classificationTotals.building, 744);
  assert.equal(liveContract.w036.classificationTotals.bridge, 52);
  assert.equal(liveContract.w036.reportConsistency.browserPassed, 4);
  assert.equal(liveContract.w036.reportConsistency.browserFailed, 0);
  const expected = {
    199: [4_623, 4_475, 12, 136, 1_017, 797, 220, 143],
    299: [3_875, 3_758, 4, 113, 920, 640, 280, 214],
    399: [1_701, 1_612, 7, 82, 759, 609, 150, 68],
    410: [30, 30, 0, 0, 8, 4, 4, 6],
    499: [2_519, 2_474, 0, 45, 1_632, 1_479, 153, 88],
    599: [524, 524, 0, 0, 222, 146, 76, 90],
  };
  for (const row of liveContract.w036.outdoorRows) {
    assert.deepEqual(
      [
        row.rawTotal,
        row.mappedTotal,
        row.rawExceptions,
        row.diagnosticOnlyRecords,
        row.grounding.groundingMismatch,
        row.grounding.mismatchPolicies['terrain-anchored-origin'],
        row.grounding.mismatchPolicies['source-elevation-authoritative'],
        row.grounding.boundsOverlap,
      ],
      expected[row.zoneId],
    );
  }
});

test('RF-W049 E144 建筑/资源/TOB/筛选/NPC/巡逻/W023 全量对齐', () => {
  const interior = liveContract.e144InteriorGrounding;
  assert.equal(interior.interiorDetails && Object.keys(interior.interiorDetails).length, 11);
  assert.deepEqual(interior.footprint.overlapByZone, {
    120: 2_153,
    121: 121,
    131: 0,
    220: 228,
    221: 58,
    222: 0,
    320: 29,
    321: 160,
    520: 11,
  });
  assert.deepEqual(interior.footprint.overflowByZone, {
    120: 3,
    121: 4,
    131: 0,
    220: 0,
    221: 0,
    222: 0,
    320: 0,
    321: 3,
    520: 0,
  });
  assert.equal(interior.footprint.overlapCount, 2_760);
  assert.equal(interior.footprint.overflowCount, 10);
  assert.deepEqual(interior.footprint.overlapByPairClass, {
    '2|2': 56,
    '2|3': 677,
    '2|4': 33,
    '3|3': 1_811,
    '3|4': 172,
    '4|4': 11,
  });
  assert.equal(interior.footprint.confirmedVisibleDefects, 0);
  assert.equal(interior.footprint.runtimeCorrectionApplied, false);
  assert.equal(interior.footprint.assetRelocationApplied, 0);
  assert.equal(interior.type4.nonModernRecordCount, 64);
  assert.deepEqual(interior.type4.byZone, {
    120: 17,
    121: 24,
    221: 13,
    321: 10,
  });
  assert.equal(interior.type4.exactE88Join, true);
  assert.equal(interior.semanticBridge.value, null);
  assert.equal(interior.semanticBridge.tokenMatchCount, 0);
  assert.deepEqual(interior.semanticBridge.matchedRows, []);
  assert.deepEqual(interior.semanticBridge.semanticLabels, RF_W049_SEMANTIC_BRIDGE_LABELS);
  assert.deepEqual(interior.npc, {
    groups: 1_554,
    groupsWithMobs: 1_536,
    mobRows: 5_879,
    radiusZeroGroups: 983,
    comparedGroups: 1_289,
    comparedGroupsWithMobs: 1_289,
    exact: 17,
    within1Inclusive: 1_258,
    within1Exclusive: 1_241,
    between1And10: 14,
    over10: 17,
    floatingCandidates: 20,
    embeddedCandidates: 1,
    missingTerrainGroups: 265,
    missingTerrainGroupsWithMobs: 247,
    outlierPolicyCounts: {
      'radius-zero-table-z': 16,
      'sampled-land-terrain-z': 1,
    },
  });
  assert.deepEqual(interior.patrol, {
    pathCount: 59,
    nodeCount: 301,
    spawnGroupReferenceCount: 64,
    comparedNodes: 301,
    missingTerrainNodes: 0,
    exact: 1,
    over10: 1,
  });
  assert.deepEqual(interior.w023, {
    status: 'passed',
    assertionCount: 10,
    allAssertionsTrue: true,
    screenshotCount: 11,
    allScreenshots1440x900: true,
    confirmedVisibleDefects: 0,
  });
  for (const zoneId of RF_W049_SERVER_TERRAIN_MISSING_IDS) {
    const row = interior.interiorDetails[zoneId];
    assert.equal(row.npc.comparison, null);
    assert.equal(row.npc.blocker, 'server-terrain-missing');
    assert.equal(row.npc.terrainComparisonAvailable, false);
    assert.equal(row.patrol.comparison, null);
    assert.equal(row.patrol.blocker, 'server-terrain-missing');
    assert.equal(row.patrol.terrainSamplingClaim, false);
  }
  for (const zoneId of ['122', '322']) {
    const row = interior.interiorDetails[zoneId];
    assert.equal(row.canonicalSceneId, '222');
    assert.equal(row.isAlias, true);
    assert.equal(row.resources.primitives, 113);
    assert.equal(row.footprintScreening.overlapCount, 0);
    assert.equal(row.footprintScreening.overflowCount, 0);
  }
});

test('RF-W049 17 条路线、3 个新手村、18 条图和票券 2031 精确对齐', () => {
  assert.equal(liveContract.routes.zoneRoutes.length, 17);
  assert.equal(liveContract.routes.zoneRoutes.every((route) => (
    route.routeReached === true && route.fixedCameraContract === true
  )), true);
  assert.deepEqual(
    liveContract.routes.starterVillages,
    RF_W049_STARTER_VILLAGES.map((entry) => ({ ...entry })),
  );
  assert.equal(liveContract.routes.starterVillages.length, 3);
  assert.deepEqual(liveContract.routes.travelNetwork, {
    nodes: 17,
    edges: 18,
    zoningPointEdges: 17,
    ticketRequiredEdges: 1,
    ticketRequiredDirections: 2,
    webDerivedEdges: 0,
    perEdgeRowsInFrozenSlice: false,
    sourceEvidence: 'RF-W028-report-static-baseline',
  });
  const expectedPaths = {
    120: ['199', '120'],
    121: ['199', '121'],
    122: ['199', '122'],
    131: ['199', '121', '131'],
    199: ['199'],
    220: ['299', '220'],
    221: ['299', '221'],
    222: ['299', '222'],
    299: ['299'],
    320: ['399', '320'],
    321: ['399', '321'],
    322: ['399', '322'],
    399: ['399'],
    410: ['199', '499', '410'],
    499: ['199', '499'],
    520: ['199', '599', '520'],
    599: ['199', '599'],
  };
  for (const route of liveContract.routes.zoneRoutes) {
    assert.deepEqual(route.plannedPath, expectedPaths[route.zoneId]);
    if (RF_W049_TICKET_REQUIRED_ZONE_IDS.includes(route.zoneId)) {
      assert.equal(route.ticket.itemKey, '2031');
      assert.equal(route.ticket.countBeforeRoute, 1);
      assert.equal(route.ticket.countAfterRoute, 0);
    } else {
      assert.equal(route.ticket, null);
    }
  }
  assert.equal(liveContract.routes.parityBoundary.routesVerified, 17);
  assert.equal(liveContract.routes.parityBoundary.fixedCameraContracts, 17);
  assert.equal(liveContract.routes.parityBoundary.crossRunChangedPixels, 2_487);
  assert.equal(liveContract.routes.parityBoundary.crossRunChangedRatio, 0.001919);
  assert.equal(liveContract.routes.parityBoundary.crossRunPngByteEqual, false);
  assert.equal(liveContract.routes.parityBoundary.originalPixelParityClaim, false);
});

test('RF-W049 W037 四区水体精确复算且 13 个未覆盖区不折零', () => {
  assert.deepEqual(liveContract.water.coveredZoneIds, RF_W049_W037_COVERED_ZONE_IDS);
  assert.deepEqual(liveContract.water.uncoveredZoneIds, RF_W049_W037_UNCOVERED_ZONE_IDS);
  assert.deepEqual(liveContract.water.uncoveredManifestOnlyZoneIds, ['199', '399']);
  assert.deepEqual(liveContract.water.notApplicableZoneIds, RF_W049_INTERIOR_ZONE_IDS);
  assert.deepEqual(liveContract.water.summary, {
    coveredCount: 4,
    uncoveredCount: 13,
    manifestOnlyCount: 2,
    notApplicableCount: 11,
    w037AssertionsPassed: 13,
    w037AssertionsTotal: 13,
    scenarios: 4,
    screenshots: 6,
    fixedRafTimestamp: 300_000,
    realtimeWaterWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
    originalPixelParityClaim: false,
    uncoveredIsNotZero: true,
  });
  const z299 = liveContract.water.rows['299'];
  assert.equal(z299.status, 'ready');
  assert.equal(z299.active.sceneCount, 3);
  assert.equal(z299.active.drawCalls, 27);
  assert.deepEqual(z299.active.materialStateCounts, {
    opaque: 0,
    alphaBlended: 27,
  });
  assert.equal(z299.active.depthStateCounts.writeEnabled, 0);
  assert.equal(z299.active.tristripsShapeCount, 0);
  assert.equal(z299.active.runtimeVisibleCount, 3);
  assert.deepEqual(z299.active.blockedNifIds, ['w202', 'w203']);
  const z410 = liveContract.water.rows['410'];
  assert.equal(z410.status, 'blocked-placement');
  assert.equal(z410.active.sceneCount, 0);
  assert.equal(z410.active.drawCalls, 0);
  assert.equal(z410.active.runtimeVisibleCount, 0);
  assert.equal(z410.active.blockedEntryCount, 8);
  assert.deepEqual(z410.active.blockedNifIds, [
    'w400',
    'w401',
    'w402',
    'w403',
    'w404',
    'w406',
    'w407',
    'w409',
  ]);
  const z499 = liveContract.water.rows['499'];
  assert.equal(z499.active.sceneCount, 8);
  assert.equal(z499.active.drawCalls, 13);
  assert.deepEqual(z499.active.materialStateCounts, {
    opaque: 6,
    alphaBlended: 7,
  });
  assert.equal(z499.active.depthStateCounts.writeEnabled, 6);
  assert.equal(z499.active.runtimeVisibleCount, 8);
  assert.equal(z499.off.expectedBaselineError, true);
  assert.equal(z499.pixelDiff.changedPixels, 385_844);
  assert.equal(z499.pixelDiff.stronglyChangedPixels, 371_835);
  const z599 = liveContract.water.rows['599'];
  assert.equal(z599.active.sceneCount, 4);
  assert.equal(z599.active.drawCalls, 6);
  assert.deepEqual(z599.active.materialStateCounts, {
    opaque: 0,
    alphaBlended: 6,
  });
  assert.equal(z599.active.depthStateCounts.writeEnabled, 0);
  assert.equal(z599.active.tristripsShapeCount, 6);
  assert.equal(z599.active.runtimeVisibleCount, 4);
  assert.equal(z599.pixelDiff.changedPixels, 22_945);
  assert.equal(z599.pixelDiff.stronglyChangedPixels, 20_776);
  for (const zoneId of ['199', '399']) {
    const row = liveContract.water.rows[zoneId];
    assert.equal(row.status, 'wired-manifest-only');
    assert.equal(row.catalogCovered, false);
    assert.equal(row.w037Captured, false);
    assert.equal(row.catalogReferenceCount, 5);
    assert.equal(row.uniqueNifCount, 5);
  }
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    const row = liveContract.water.rows[zoneId];
    assert.equal(row.status, 'not-applicable');
    assert.equal(row.catalogCovered, false);
    assert.equal(row.w037Captured, false);
    assert.equal(row.runtimeVisible, null);
    assert.equal(row.runtimeVisibleCount, null);
    assert.equal(row.catalogReferenceCount, null);
    assert.equal(row.zeroIsNotCoverageEvidence, true);
  }
});

test('RF-W049 E148 桥语义 null、52/25、碰撞 5426/5115/311 与 loader 边界', () => {
  assert.equal(liveContract.w036.mapping.bridgeRelated, 52);
  assert.equal(liveContract.bridgeSemantics.candidateCount, 52);
  assert.equal(liveContract.bridgeSemantics.uniqueAssetCount, 25);
  assert.deepEqual(liveContract.bridgeSemantics.zoneCounts, {
    199: 17,
    299: 15,
    399: 9,
    499: 8,
    599: 3,
  });
  assert.deepEqual(
    liveContract.bridgeSemantics.semanticLabels,
    RF_W049_SEMANTIC_BRIDGE_LABELS,
  );
  assert.equal(liveContract.bridgeSemantics.semanticAuthority, false);
  assert.equal(liveContract.bridgeSemantics.runtimeCollisionAuthority, false);
  assert.equal(liveContract.bridgeSemantics.collisionAuthorityClaim, false);
  assert.equal(liveContract.bridgeSemantics.collisionAggregate.classifiedShapeCount, 5_426);
  assert.equal(liveContract.bridgeSemantics.collisionAggregate.usableShapeCount, 5_115);
  assert.equal(liveContract.bridgeSemantics.collisionAggregate.skippedShapeCount, 311);
  assert.deepEqual(liveContract.bridgeSemantics.collisionAggregate.usablePropagateValues, {
    '2|2': 5_115,
  });
  assert.deepEqual(liveContract.bridgeSemantics.collisionAggregate.skippedPropagateValues, {
    '2|4': 311,
  });
  assert.equal(liveContract.bridgeSemantics.rawNifReconciliation.fieldComparisons, 350);
  assert.equal(liveContract.bridgeSemantics.rawNifReconciliation.fieldMatchCount, 350);
  assert.equal(liveContract.bridgeSemantics.rawNifReconciliation.templateMismatchCount, 0);
  assert.deepEqual(liveContract.bridgeSemantics.collisionJoin, {
    templateCount: 510,
    instanceCount: 12_339,
    uniqueInstanceIds: 12_339,
    mappedRowsSkipped: 534,
    missingMappingCount: 0,
    mismatchCount: 0,
  });
  assert.equal(liveContract.e148ElevationEvidence.clientRuntimeParityProven, false);
  assert.equal(liveContract.e148ElevationEvidence.terrainRelocationApproved, false);
  assert.equal(liveContract.e148ElevationEvidence.rawTerrainFileCount, 12);
  assert.deepEqual(liveContract.e148ElevationEvidence.rawTerrainZoneIds, [
    '199',
    '299',
    '399',
    '410',
    '499',
    '599',
  ]);
  assert.equal(liveContract.transforms.originalLoaderBoundary.ordinaryLoaderSamplesTerrain, false);
  assert.equal(liveContract.transforms.originalLoaderBoundary.type7LoaderSamplesTerrain, false);
  assert.equal(liveContract.transforms.originalLoaderBoundary.functionSpanCount, 16);
  assert.equal(liveContract.transforms.originalLoaderBoundary.spanDirectCallCount, 176);
  assert.equal(liveContract.transforms.originalLoaderBoundary.terrainSamplerTarget.directCallCount, 0);
  assert.equal(liveContract.transforms.originalLoaderBoundary.productChangesAuthorized, false);
  assert.equal(liveContract.w036.outOfSliceEvidence.e148MismatchStepMappingRowCount, 11_775);
  assert.equal(liveContract.w036.outOfSliceEvidence.recomputed, false);
  assert.equal(liveContract.w036.outOfSliceEvidence.blocker, 'matrix-not-in-30-file-frozen-slice');
});

test('RF-W049 残余 8 项 open、既有 7 族 41 条保留且 Issue 已绑定', () => {
  assert.equal(liveResiduals.schema, RF_W049_RESIDUAL_REGISTER_SCHEMA);
  assert.equal(liveResiduals.issue, '#147');
  assert.equal(liveResiduals.issueNumber, 147);
  assert.equal(liveResiduals.summary.residualCount, 8);
  assert.equal(liveResiduals.summary.openCount, 8);
  assert.equal(liveResiduals.summary.closedCount, 0);
  assert.equal(liveResiduals.summary.priorFamilyCount, 7);
  assert.equal(liveResiduals.summary.priorResidualEntryCount, 41);
  assert.deepEqual(
    liveResiduals.residuals.map((entry) => entry.id),
    RF_W049_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(liveResiduals.residuals.every((entry) => entry.status === 'open'), true);
  assert.deepEqual(
    Object.fromEntries(
      liveResiduals.priorResidualFamilies.map((family) => [
        family.id,
        family.residuals.length,
      ]),
    ),
    {
      E144: 8,
      E147: 4,
      E148: 5,
      'RF-W036': 8,
      'RF-W038': 5,
      'RF-W037': 6,
      'RF-W028': 5,
    },
  );
  assert.equal(liveResiduals.failureAndFallbackRules.length, 7);
  assert.equal(
    liveResiduals.failureAndFallbackRules.some((rule) => (
      rule.includes('fallbackZeroApplied=false')
    )),
    true,
  );
  assert.equal(
    liveResiduals.residuals.some((entry) => (
      entry.summary.includes('11775')
      && entry.closureRequirement.includes('不得以摘要值冒充复算')
    )),
    true,
  );
});

test('RF-W049 冻结输入字节或哈希漂移时 fail-closed', () => {
  const firstLogicalPath = RF_W049_FROZEN_INPUTS[0].logicalPath;
  const firstAbsolutePath = path.join(
    repoRoot,
    ...firstLogicalPath.split('/'),
  );
  assert.throws(
    () => verifyRf049FrozenFiles({
      readFileSync(filePath) {
        const buffer = fs.readFileSync(filePath);
        return path.resolve(filePath) === path.resolve(firstAbsolutePath)
          ? Buffer.concat([buffer, Buffer.from([0])])
          : buffer;
      },
    }),
    /bytes|sha256|RF-W049/,
  );
  const pins = structuredClone(RF_W049_FROZEN_INPUTS);
  pins[0].sha256 = '0'.repeat(64);
  assert.throws(
    () => verifyRf049FrozenFiles({ pins }),
    /sha256|RF-W049/,
  );
  const aggregate = computeRf049InputAggregate(liveFrozenInputs.identities);
  assert.equal(aggregate.aggregateManifestSha256, RF_W049_FROZEN_INPUT_AGGREGATE_SHA256);
});

test('RF-W049 原始模型、TOB、地形元数据或证据文档篡改时 fail-closed', () => {
  assertDocumentFailure((documents) => {
    documents.raw.modelTotals.primitiveCount += 1;
  });
  assertDocumentFailure((documents) => {
    documents.raw.models[0].triangleCount += 1;
  });
  assertDocumentFailure((documents) => {
    documents.raw.models[0].bridgeTokenMatchCount = 1;
    documents.raw.models[0].bridgeTokenMatches = [
      { pointer: 'tamper', value: 'bridge' },
    ];
  });
  assertDocumentFailure((documents) => {
    documents.raw.tobTotals.validInBoundsRecordCount -= 1;
  });
  assertDocumentFailure((documents) => {
    documents.raw.tobs[0].validInBoundsRecordCount -= 1;
  });
  assertDocumentFailure((documents) => {
    documents.raw.terrainMetadata.activeZones =
      documents.raw.terrainMetadata.activeZones.filter(
        (entry) => entry.id !== '121',
      );
  });
  assertDocumentFailure((documents) => {
    documents.evidence.w036Matrix.zones.find(
      (row) => row.zoneId === '120',
    ).counts = {
      rawTotal: 1,
    };
  });
  assertDocumentFailure((documents) => {
    documents.evidence.w038.entries.find(
      (row) => row.zoneId === '120',
    ).terrainAvailable = true;
  });
  assertDocumentFailure((documents) => {
    documents.evidence.w038.entries.find(
      (row) => row.zoneId === '410',
    ).server.appliedBaseHeightWorld = 1;
  });
  assertDocumentFailure((documents) => {
    documents.evidence.w028.zones[0].route.plannedPath = ['999'];
  });
  assertDocumentFailure((documents) => {
    documents.evidence.w037.assertions.zone499MaterialStateAndDepthCountsExact = false;
  });
  assertDocumentFailure((documents) => {
    documents.evidence.e148Bridge.assets[0].semanticLabels.deck = 'bridge-deck';
  });
});

test('RF-W049 合同不变量拒绝把缺失地形、历史 null、桥语义或声明篡改为通过', () => {
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '120',
    ).terrainAvailable = true;
  });
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '220',
    ).terrain = { id: '220' };
  });
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '320',
    ).fallbackZeroApplied = true;
  });
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '220',
    ).e147Recovery.mutationAllowed = true;
  });
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '410',
    ).appliedBaseHeightWorld = null;
  });
  assertContractMutation((forged) => {
    forged.terrainAuthority.rows.find(
      (row) => row.zoneId === '410',
    ).usedCode2 = false;
  });
  assertContractMutation((forged) => {
    forged.activeZones.push({
      zoneId: '420',
      category: 'outdoor',
    });
  });
  assertContractMutation((forged) => {
    forged.w036.historicalNullInteriorRows[0].counts = {
      rawTotal: 0,
    };
  });
  assertContractMutation((forged) => {
    forged.w036.mapping.runtimeCorrectionApplied = true;
  });
  assertContractMutation((forged) => {
    forged.e144InteriorGrounding.footprint.overlapCount = 0;
  });
  assertContractMutation((forged) => {
    forged.e144InteriorGrounding.semanticBridge.value = 0;
  });
  assertContractMutation((forged) => {
    forged.routes.travelNetwork.edges = 17;
  });
  assertContractMutation((forged) => {
    forged.routes.zoneRoutes[0].plannedPath = ['120'];
  });
  assertContractMutation((forged) => {
    forged.water.rows['199'].catalogCovered = true;
  });
  assertContractMutation((forged) => {
    forged.bridgeSemantics.semanticLabels.deck = 'deck';
  });
  assertContractMutation((forged) => {
    forged.bridgeSemantics.runtimeCollisionAuthority = true;
  });
  assertContractMutation((forged) => {
    forged.transforms.originalLoaderBoundary.ordinaryLoaderSamplesTerrain = true;
  });
  assertContractMutation((forged) => {
    forged.issue = '999';
    forged.issueNumber = 999;
  });
  assertContractMutation((forged) => {
    forged.runtimeExecutionClaim = true;
  });
  assertContractMutation((forged) => {
    forged.originalParityClaim = true;
  });
  assertContractMutation((forged) => {
    forged.productIntegrationApplied = true;
  });
  const forgedResiduals = structuredClone(liveResiduals);
  forgedResiduals.residuals.pop();
  assert.throws(
    () => assertRfW049ResidualRegisterInvariants(
      forgedResiduals,
      liveContract,
    ),
    /RF-W049/,
  );
});

test('RF-W049 工作记录与双跑内容确定性通过', () => {
  const record = inspectRfW049WorkRecord();
  assert.equal(record.exists, true);
  assert.equal(record.identity.logicalPath, RF_W049_WORK_RECORD_PATH);
  assert.deepEqual(record.mismatches, []);
  assert.equal(Object.values(record.checks).every(Boolean), true);
  const rebuilt = createRfW049Bundle({ frozenInputs: liveFrozenInputs });
  assert.equal(rebuilt.evaluation.passed, true);
  assert.equal(rebuilt.evaluation.assertionsPassed, RF_W049_ASSERTION_NAMES.length);
  assert.equal(rebuilt.evaluation.assertionsTotal, RF_W049_ASSERTION_NAMES.length);
  for (const name of RF_W049_VERIFIER_ARTIFACT_NAMES) {
    assert.equal(
      rebuilt.files.get(name).equals(liveBundle.files.get(name)),
      true,
      `双跑不一致：${name}`,
    );
  }
  const assembled = assembleRf049ContentFiles({
    contract: liveContract,
    residualRegister: liveResiduals,
    workRecord: record,
  });
  for (const name of RF_W049_VERIFIER_ARTIFACT_NAMES) {
    assert.equal(assembled.files.get(name).equals(liveBundle.files.get(name)), true);
  }
  const manifest = JSON.parse(
    liveBundle.files.get('manifest.json').toString('utf8'),
  );
  assert.equal(manifest.schema, RF_W049_MANIFEST_SCHEMA);
  assert.deepEqual(manifest.exactFileSet, [
    'grounding-contract.json',
    'manifest.json',
    'report.md',
    'residual-register.json',
  ]);
  assert.deepEqual(
    manifest.files.map((entry) => entry.path),
    [...RF_W049_CONTENT_ARTIFACT_NAMES].sort((left, right) => left.localeCompare(right)),
  );
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.outputsExcludeManifestHash, true);
  assert.equal(
    manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  const manifestSha = sha256(liveBundle.files.get('manifest.json'));
  assert.equal(
    liveBundle.files.get('manifest.json').toString('utf8').includes(manifestSha),
    false,
  );
  assert.equal(liveBundle.files.get('grounding-contract.json').toString('utf8').endsWith('\n'), true);
  assert.equal(liveBundle.files.get('residual-register.json').toString('utf8').endsWith('\n'), true);
  assert.equal(liveBundle.files.get('report.md').toString('utf8').endsWith('\n'), true);
  assert.equal(liveBundle.files.get('report.md').toString('utf8').includes('\r'), false);
});

test('RF-W049 --write/--verify exact-set 确定性、篡改检测与失败不覆盖', () => {
  const directory = makeTempDirectory();
  const verified = writeAndVerify(directory);
  assert.deepEqual(
    verified.inspected.entries.map((entry) => entry.path),
    ['grounding-contract.json', 'manifest.json', 'report.md', 'residual-register.json'],
  );
  const firstPass = diskFileMap(directory);
  writeAndVerify(directory);
  const secondPass = diskFileMap(directory);
  for (const name of RF_W049_VERIFIER_ARTIFACT_NAMES) {
    assert.equal(firstPass.get(name).equals(secondPass.get(name)), true);
  }

  fs.writeFileSync(path.join(directory, 'extra.txt'), 'extra\n');
  const extraResult = verifyRfW049OutputDirectory(directory, { bundle: liveBundle });
  assert.equal(extraResult.status, 'failed');
  assert.equal(extraResult.mismatches.some((entry) => entry.code === 'unexpected-output-entry'), true);

  writeAndVerify(directory);
  const reportPath = path.join(directory, 'report.md');
  const reportBuffer = fs.readFileSync(reportPath);
  const tampered = Buffer.from(reportBuffer);
  tampered[0] = tampered[0] === 0x23 ? 0x24 : 0x23;
  fs.writeFileSync(reportPath, tampered);
  const tamperResult = verifyRfW049OutputDirectory(directory, { bundle: liveBundle });
  assert.equal(tamperResult.status, 'failed');
  assert.equal(tamperResult.mismatches.some((entry) => entry.code === 'artifact-bytes-mismatch'), true);
  assert.equal(tamperResult.mismatches.some((entry) => entry.code === 'manifest-listed-sha256-mismatch'), true);

  writeAndVerify(directory);
  fs.rmSync(path.join(directory, 'residual-register.json'));
  const missingResult = verifyRfW049OutputDirectory(directory, { bundle: liveBundle });
  assert.equal(missingResult.status, 'failed');
  assert.equal(missingResult.mismatches.some((entry) => entry.code === 'missing-output-entry'), true);

  writeAndVerify(directory);
  fs.rmSync(path.join(directory, 'manifest.json'));
  fs.mkdirSync(path.join(directory, 'manifest.json'));
  const swapResult = verifyRfW049OutputDirectory(directory, { bundle: liveBundle });
  assert.equal(swapResult.status, 'failed');
  assert.equal(swapResult.mismatches.some((entry) => entry.code === 'output-entry-not-regular-file'), true);

  writeAndVerify(directory);
  const beforeFailure = diskFileMap(directory);
  const forgedBundle = {
    ...liveBundle,
    contract: structuredClone(liveContract),
  };
  forgedBundle.contract.terrainAuthority.rows.find(
    (row) => row.zoneId === '120',
  ).terrainAvailable = true;
  assert.throws(
    () => writeRfW049Artifacts(directory, { bundle: forgedBundle }),
    /RF-W049/,
  );
  const afterFailure = diskFileMap(directory);
  for (const name of RF_W049_VERIFIER_ARTIFACT_NAMES) {
    assert.equal(beforeFailure.get(name).equals(afterFailure.get(name)), true);
  }

  const fileInsteadOfDirectory = path.join(makeTempDirectory(), 'not-a-dir');
  fs.writeFileSync(fileInsteadOfDirectory, 'not a dir\n');
  const fileResult = verifyRfW049OutputDirectory(fileInsteadOfDirectory, { bundle: liveBundle });
  assert.equal(fileResult.status, 'failed');
  assert.equal(fileResult.mismatches.some((entry) => entry.code === 'output-directory-not-real-directory'), true);

  const missingDirectory = path.join(makeTempDirectory(), 'missing');
  const missingDirResult = verifyRfW049OutputDirectory(missingDirectory, { bundle: liveBundle });
  assert.equal(missingDirResult.status, 'failed');
  assert.equal(missingDirResult.mismatches.some((entry) => entry.code === 'output-directory-missing'), true);
});

test('RF-W049 拒绝输出目录或产物符号链接', (t) => {
  const directory = makeTempDirectory();
  writeAndVerify(directory);
  const originalPath = path.join(directory, 'report.md');
  const targetPath = path.join(directory, 'grounding-contract.json');
  try {
    fs.rmSync(originalPath);
    fs.symlinkSync(targetPath, originalPath, 'file');
  } catch (error) {
    t.skip(`当前环境不允许创建符号链接：${error.code}`);
    return;
  }
  const inspected = inspectRfW049OutputDirectory(directory);
  assert.equal(
    inspected.mismatches.some((entry) => entry.code === 'output-entry-not-regular-file'),
    true,
  );
  const verified = verifyRfW049OutputDirectory(directory, { bundle: liveBundle });
  assert.equal(verified.status, 'failed');

  const realDirectory = makeTempDirectory();
  writeAndVerify(realDirectory);
  const linkRoot = makeTempDirectory();
  const linkPath = path.join(linkRoot, 'linked-output');
  try {
    fs.symlinkSync(realDirectory, linkPath, 'dir');
  } catch (error) {
    t.skip(`当前环境不允许创建目录符号链接：${error.code}`);
    return;
  }
  const linkResult = inspectRfW049OutputDirectory(linkPath);
  assert.equal(
    linkResult.mismatches.some((entry) => entry.code === 'output-directory-not-real-directory'),
    true,
  );
});

test('RF-W049 CLI 参数、审计、JSON、write 与 verify 行为正确', () => {
  assert.deepEqual(parseRfW049QaArgs([]), { mode: 'audit' });
  assert.deepEqual(parseRfW049QaArgs(['--write']), { mode: 'write' });
  assert.deepEqual(parseRfW049QaArgs(['--verify']), { mode: 'verify' });
  assert.deepEqual(parseRfW049QaArgs(['--json']), { mode: 'json' });
  assert.deepEqual(parseRfW049QaArgs(['--help']), { mode: 'help' });
  assert.throws(() => parseRfW049QaArgs(['--write', '--verify']), /一次只能/);
  assert.throws(() => parseRfW049QaArgs(['--bogus']), /未知参数/);

  const help = runRfW049QaCli(['--help']);
  assert.equal(help.exitCode, 0);
  assert.equal(help.stdout.includes('--write'), true);
  assert.equal(help.stderr, '');

  const invalid = runRfW049QaCli(['--write', '--verify']);
  assert.equal(invalid.exitCode, 1);
  assert.equal(invalid.stderr.includes('一次只能'), true);

  const directory = makeTempDirectory();
  const written = runRfW049QaCli(['--write'], directory);
  assert.equal(written.exitCode, 0, written.stderr);
  assert.equal(written.stdout.includes('write-readback-pass'), true);
  assert.equal(written.stdout.includes('assertions=27/27'), true);
  assert.equal(written.stdout.includes('issue=#147,issueNumber=147'), true);

  const verified = runRfW049QaCli(['--verify'], directory);
  assert.equal(verified.exitCode, 0, verified.stderr);
  assert.equal(verified.stdout.includes('verify-pass'), true);

  const json = runRfW049QaCli(['--json'], directory);
  assert.equal(json.exitCode, 0, json.stderr);
  const parsed = JSON.parse(json.stdout);
  assert.equal(parsed.issue, '#147');
  assert.equal(parsed.issueNumber, 147);
  assert.equal(parsed.runtimeExecutionClaim, false);
  assert.equal(parsed.originalParityClaim, false);
  assert.equal(parsed.summary.assertionsPassed, 27);
  assert.equal(parsed.summary.assertionsTotal, 27);
  assert.equal(parsed.summary.activeZones, 17);
  assert.equal(parsed.summary.bridgeCandidates, 52);
  assert.equal(parsed.summary.waterCoveredZones, 4);
  assert.equal(JSON.stringify(parsed).includes('NaN'), false);

  fs.writeFileSync(path.join(directory, 'extra.txt'), 'extra\n');
  const failedVerify = runRfW049QaCli(['--verify'], directory);
  assert.equal(failedVerify.exitCode, 1);
  assert.equal(failedVerify.stderr.includes('verify-failed'), true);

  const audit = runRfW049QaCli([], directory);
  assert.equal(audit.exitCode, 0, audit.stderr);
  assert.equal(audit.stdout.includes('live-audit-pass'), true);
});

test('RF-W049 原始复算函数直接调用与 schema/顺序边界稳定', () => {
  const modelPin = RF_W049_FROZEN_INPUTS.find(
    (entry) => entry.logicalPath.endsWith('/z222.json'),
  );
  const modelBuffer = fs.readFileSync(
    path.join(repoRoot, ...modelPin.logicalPath.split('/')),
  );
  const model = recomputeModelDocument({
    zoneId: '222',
    logicalPath: modelPin.logicalPath,
    bytes: modelBuffer.length,
    sha256: sha256(modelBuffer),
    buffer: modelBuffer,
  });
  assert.deepEqual(
    [
      model.primitiveCount,
      model.vertexCount,
      model.triangleCount,
      model.usedTextureCount,
    ],
    [113, 13_537, 12_120, 6],
  );
  const tobPin = RF_W049_FROZEN_INPUTS.find(
    (entry) => entry.logicalPath.endsWith('/z222.tob'),
  );
  const tobBuffer = fs.readFileSync(
    path.join(repoRoot, ...tobPin.logicalPath.split('/')),
  );
  const tob = recomputeTobDocument({
    zoneId: '222',
    logicalPath: tobPin.logicalPath,
    bytes: tobBuffer.length,
    sha256: sha256(tobBuffer),
    buffer: tobBuffer,
  });
  assert.equal(tob.allRecordCount, 3);
  assert.equal(tob.knownLayoutRecordCount, 0);
  assert.equal(tob.unknownTypeRecordCount, 3);
  assert.throws(
    () => recomputeTobDocument({
      zoneId: '222',
      logicalPath: tobPin.logicalPath,
      bytes: tobBuffer.length,
      sha256: sha256(tobBuffer),
      buffer: Buffer.concat([tobBuffer, Buffer.from([0])]),
    }),
    /32|RF-W049/,
  );
  assert.equal(stableJson({ b: 1, a: { c: 2 } }).endsWith('\n'), true);
  assert.equal(stableJson({ b: 1, a: { c: 2 } }).indexOf('"a"') < stableJson({ b: 1, a: { c: 2 } }).indexOf('"b"'), true);
  assert.equal(liveBundle.evaluation.passed, true);
  assert.equal(liveBundle.evaluation.assertionsPassed, RF_W049_ASSERTION_NAMES.length);
  assert.equal(validateRfW049Bundle(liveBundle).valid, true);
  const audit = runRfW049LiveAudit({ bundle: liveBundle });
  assert.equal(audit.schema, 'gayax-rf-w049-active-zone-grounding-qa-v1');
  assert.equal(audit.summary.assertionsPassed, 27);
});
