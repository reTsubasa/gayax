import assert from 'node:assert/strict';
import test from 'node:test';

import {
  RF_W027_PRE_MAPPING,
  RF_W027_SCHEMA,
  attributeEnvironmentGrounding,
  buildRawExceptionScope,
  buildRfW027AttributionReport,
  classifySpawnGroupPolicy,
  renderRfW027Markdown,
} from '../src/scene-grounding-attribution-qa.js';

const ZONE299_E205_PENDING_GROUPS = 2929;
const ZONE299_E205_SKIPPED_DOOR_GROUPS = 3;
const ZONE299_E205_NON_MATERIALIZED_GROUPS =
  ZONE299_E205_PENDING_GROUPS + ZONE299_E205_SKIPPED_DOOR_GROUPS;
const PRE_E205_RUNTIME_MATERIALIZED_ENTITIES = 14085;

let realReportPromise = null;

function getRealReport() {
  if (!realReportPromise) {
    realReportPromise = Promise.resolve().then(() => (
      buildRfW027AttributionReport()
    ));
  }
  return realReportPromise;
}

function spawnGroup(overrides = {}) {
  return {
    type: 'SPAWN_NPC',
    localX: 10,
    localY: 10,
    z: 40,
    radius: 5,
    mobs: [{ id: 1 }],
    ...overrides,
  };
}

const CONSTANT_SAMPLER = {
  sample(x, y) {
    return { x, y, z: 42 };
  },
};

const SYNTHETIC_TERRAIN = {
  width: 2,
  height: 2,
  mapWidth: 100,
  mapHeight: 100,
};

test('NPC 生成策略按 E70 分支分类 radius-zero、water、land 与 non-NPC', () => {
  const radiusZero = classifySpawnGroupPolicy(
    spawnGroup({ radius: 0 }),
    { sampler: CONSTANT_SAMPLER },
  );
  assert.equal(radiusZero.policy, 'radius-zero-table-z');
  assert.equal(radiusZero.runtimeRule, 'table-z-retained-by-radius-zero-rule');
  assert.equal(radiusZero.tableZ, 40);
  assert.equal(radiusZero.terrainZ, 42);
  assert.equal(radiusZero.delta, 2);
  assert.equal(radiusZero.absoluteDelta, 2);

  const water = classifySpawnGroupPolicy(
    spawnGroup({ radius: 5 }),
    {
      terrain: SYNTHETIC_TERRAIN,
      tinfo: Uint8Array.from([0, 0, 5, 0]),
      sampler: CONSTANT_SAMPLER,
    },
  );
  assert.equal(water.policy, 'sampled-water-table-z');
  assert.equal(water.runtimeRule, 'table-z-retained-by-water-rule');
  assert.equal(water.sampledWater, true);
  assert.equal(water.tileInBounds, true);

  const land = classifySpawnGroupPolicy(
    spawnGroup({ radius: 5 }),
    {
      terrain: SYNTHETIC_TERRAIN,
      tinfo: Uint8Array.from([0, 0, 0, 0]),
      sampler: CONSTANT_SAMPLER,
    },
  );
  assert.equal(land.policy, 'sampled-land-terrain-z');
  assert.equal(land.runtimeRule, 'terrain-z-recomputed-by-land-rule');
  assert.equal(land.sampledWater, false);

  const nonNpc = classifySpawnGroupPolicy(
    spawnGroup({ type: 'SPAWN_ITEM', radius: 5 }),
    { sampler: CONSTANT_SAMPLER },
  );
  assert.equal(nonNpc.policy, 'no-mob-or-non-npc');
  assert.equal(nonNpc.runtimeRule, 'not-materialized-by-runtime');

  const noMob = classifySpawnGroupPolicy(
    spawnGroup({ radius: 0, mobs: [] }),
    { sampler: CONSTANT_SAMPLER },
  );
  assert.equal(noMob.policy, 'no-mob-or-non-npc');
  assert.equal(noMob.hasMobs, false);
});

test('NPC 生成策略覆盖越界与缺少地形高度分支', () => {
  const outOfBounds = classifySpawnGroupPolicy(
    spawnGroup({ localX: -1, radius: 5 }),
    {
      terrain: SYNTHETIC_TERRAIN,
      tinfo: Uint8Array.from([0, 0, 0, 0]),
      sampler: CONSTANT_SAMPLER,
    },
  );
  assert.equal(outOfBounds.policy, 'out-of-bounds-table-z');
  assert.equal(outOfBounds.runtimeRule, 'table-z-retained-by-out-of-bounds-rule');
  assert.equal(outOfBounds.tileInBounds, false);

  const missingTerrain = classifySpawnGroupPolicy(
    spawnGroup({ radius: 5 }),
    {
      sampler: {
        sample() {
          return { z: null };
        },
      },
    },
  );
  assert.equal(missingTerrain.policy, 'terrain-missing-table-z');
  assert.equal(
    missingTerrain.runtimeRule,
    'table-z-retained-by-missing-terrain-rule',
  );
  assert.equal(missingTerrain.terrainZ, null);
});

test('环境归因保持放置策略优先级并归并 AABB pair class', () => {
  const mismatchCandidates = [
    {
      instanceId: 'explicit-anchor',
      assetId: 'tree-a',
      assetClass: 'tree',
      layer: 'scatter',
      placementStatus: { terrainAnchored: true },
      elevationWorld: 99,
      originTerrainZ: 50,
      supportBandMinY: 50.0001,
    },
    {
      instanceId: 'explicit-source',
      assetId: 'building-a',
      assetClass: 'building',
      layer: 'scatter',
      placementStatus: { elevationAuthoritative: true },
      placementBaseY: 72,
      elevationWorld: 72,
    },
    {
      instanceId: 'vegetation-fallback',
      assetId: 'tree-b',
      assetClass: 'tree',
      layer: 'vegetation',
      placementStatus: {},
      elevationWorld: 50.25,
      originTerrainZ: 50,
      supportBandMinY: 50.25,
    },
    {
      instanceId: 'source-fallback',
      assetId: 'building-b',
      assetClass: 'building',
      layer: 'environment',
      kind: 'building',
      placementBaseY: 72,
      elevationWorld: 72,
    },
    {
      instanceId: 'unresolved',
      assetId: 'prop-a',
      assetClass: 'misc',
      layer: 'environment',
    },
  ];
  const side = (instanceId, assetId, assetClass) => ({
    instanceId,
    assetId,
    assetClass,
    layer: 'environment',
    kind: assetClass,
  });
  const boundsOverlapCandidates = [
    {
      pairId: 'building-tree-a',
      left: side('building-instance', 'building-a', 'building'),
      right: side('tree-instance', 'tree-a', 'tree'),
      overlap: {
        x: 1.23456,
        y: 2,
        z: 3,
        maxAxis: 'x',
        maxExtent: 1.2,
        volume: 6,
      },
    },
    {
      pairId: 'tree-building-b',
      left: side('tree-instance-b', 'tree-a', 'tree'),
      right: side('building-instance-b', 'building-a', 'building'),
      overlap: {
        x: 0.5,
        y: 0.5,
        z: 0.5,
        maxAxis: 'y',
        maxExtent: 0.5,
        volume: 0.125,
      },
    },
  ];
  const attribution = attributeEnvironmentGrounding({
    299: {
      environment: {
        checked: mismatchCandidates.length,
        unresolvedCount: 0,
        bridgeRelatedCount: 0,
        supportFloatingCandidateCount: 0,
        terrainPenetrationCandidateCount: 0,
        unevenSupportCandidateCount: 0,
        groundingMismatchCandidateCount: mismatchCandidates.length,
        boundsOverlapCandidateCount: boundsOverlapCandidates.length,
        bridgeCandidates: [],
        floatingCandidates: [],
        terrainPenetrationCandidates: [],
        groundingMismatchCandidates: mismatchCandidates,
        boundsOverlapCandidates,
      },
    },
  });

  assert.deepEqual(
    attribution.mismatchAttribution.policyCounts,
    {
      'source-elevation-authoritative': 2,
      'terrain-anchored-origin': 2,
      unknown: 1,
    },
  );
  assert.equal(
    attribution.mismatchAttribution.candidates.find(
      (entry) => entry.instanceId === 'explicit-anchor',
    ).placementPolicy,
    'terrain-anchored-origin',
  );
  assert.equal(
    attribution.mismatchAttribution.candidates.find(
      (entry) => entry.instanceId === 'explicit-source',
    ).placementPolicy,
    'source-elevation-authoritative',
  );
  assert.equal(
    attribution.mismatchAttribution.candidates.find(
      (entry) => entry.instanceId === 'vegetation-fallback',
    ).placementPolicy,
    'terrain-anchored-origin',
  );
  assert.equal(
    attribution.mismatchAttribution.candidates.find(
      (entry) => entry.instanceId === 'source-fallback',
    ).placementPolicy,
    'source-elevation-authoritative',
  );
  assert.equal(
    attribution.mismatchAttribution.candidates.find(
      (entry) => entry.instanceId === 'unresolved',
    ).placementPolicy,
    'unknown',
  );
  assert.equal(attribution.summary.policySplit.terrainAnchored, 2);
  assert.equal(
    attribution.summary.policySplit.sourceElevationAuthoritative,
    2,
  );
  assert.equal(attribution.summary.policySplit.unknown, 1);
  assert.equal(
    attribution.summary.policySplit.terrainAnchoredWithinTolerance,
    1,
  );
  assert.equal(
    attribution.summary.policySplit.terrainAnchoredOutsideTolerance,
    1,
  );
  assert.equal(attribution.summary.policySplit.maxAnchorError, 0.25);
  assert.equal(attribution.boundsOverlap.byPairClass['building|tree'], 2);
  assert.deepEqual(attribution.boundsOverlap.topAssetPairs, [
    { assetPair: 'building-a|tree-a', count: 2 },
  ]);
  assert.ok(
    attribution.boundsOverlap.candidates.every(
      (entry) => entry.pairClass === 'building|tree'
        && entry.assetPair === 'building-a|tree-a',
    ),
  );
  assert.equal(attribution.boundsOverlap.candidates[0].overlap.x, 1.2346);
  assert.equal(
    attribution.boundsOverlap.candidates[0].attributionCode,
    'world-aabb-overlap-screening',
  );
});

test('raw archive 例外独立归类、排序并保留原始坐标证据', () => {
  const scope = buildRawExceptionScope({
    outOfBoundsRecords: [
      {
        modernZoneId: 299,
        sourceZoneId: 2,
        sourceFile: 'C:/client/zone101.tob',
        recordIndex: 3,
        kind: 'building',
        assetId: 'building-a',
        type: 1,
        id: 7,
        flags: 4,
        inModernBounds: false,
        coordinate: {
          serverWorldX: 1.23456,
          serverWorldY: 2.34567,
          elevationWorld: 10.12345,
        },
        raw: {
          clientWorldX: 2.5,
          clientWorldY: 3.5,
          elevation: 11.25,
          transformA: 0.5,
          transformB: 1.5,
          boundExtent: 4.5,
        },
      },
      {
        modernZoneId: 199,
        sourceZoneId: 1,
        sourceFile: 'zone1.tob',
        recordIndex: 1,
        kind: 'environment-group',
      },
    ],
    scatter: {
      outOfBoundsRecords: [
        {
          modernZoneId: 399,
          sourceZoneId: 4,
          sourceFile: 'scatter.tob',
          recordIndex: 9,
          kind: 'scatter-object',
          type: 2,
        },
      ],
      unresolvedReferences: [
        {
          modernZoneId: 599,
          sourceZoneId: 8,
          sourceFile: 'scatter-special.tob',
          recordIndex: 4,
          kind: 'scatter-special',
          type: 4,
          reason: 'missing-model',
        },
      ],
    },
    vegetation: {
      unresolvedReferences: [
        {
          modernZoneId: 499,
          sourceZoneId: 7,
          sourceFile: 'veg.tob',
          recordIndex: 2,
          kind: 'vegetation',
          status: 'unresolved',
        },
      ],
    },
  });

  assert.deepEqual(scope.counts, {
    environmentOutOfBounds: 2,
    scatterOutOfBounds: 1,
    vegetationUnresolved: 1,
    scatterUnresolved: 1,
    total: 5,
  });
  assert.equal(scope.anchor, 'E131 R04');
  assert.match(scope.scopeBoundary, /12,873/);
  assert.deepEqual(
    scope.records.map((record) => [record.category, record.instanceId]),
    [
      ['environmentOutOfBounds', '199:e:zone1:1'],
      ['environmentOutOfBounds', '299:e:zone101:3'],
      ['scatterOutOfBounds', '399:s:scatter:9'],
      ['vegetationUnresolved', '499:v:veg:2'],
      ['scatterUnresolved', '599:s:scatter-special:4'],
    ],
  );
  const environmentRecord = scope.records[1];
  assert.equal(environmentRecord.status, 'unresolved');
  assert.equal(environmentRecord.rawModelId, 7);
  assert.equal(environmentRecord.flags, 4);
  assert.equal(environmentRecord.inModernBounds, false);
  assert.equal(environmentRecord.serverWorldX, 1.2346);
  assert.equal(environmentRecord.serverWorldY, 2.3457);
  assert.equal(environmentRecord.elevationWorld, 10.1235);
  assert.equal(environmentRecord.clientWorldX, 2.5);
  assert.equal(environmentRecord.clientWorldY, 3.5);
  assert.equal(environmentRecord.rawElevation, 11.25);
  assert.equal(environmentRecord.transformA, 0.5);
  assert.equal(environmentRecord.transformB, 1.5);
  assert.equal(environmentRecord.boundExtent, 4.5);
  const scatterUnresolved = scope.records[4];
  assert.equal(scatterUnresolved.status, 'missing-model');
  assert.equal(scatterUnresolved.reason, 'missing-model');
});

test('RF-W027 真实基线锁定环境、NPC、运行态与巡逻归因计数', async () => {
  const report = await getRealReport();

  assert.equal(report.schema, RF_W027_SCHEMA);
  assert.equal(report.preMappedRelease.version, RF_W027_PRE_MAPPING.version);
  assert.equal(report.preMappedRelease.version, 'v0.4.1');
  assert.equal(report.preMappedRelease.changeId, 'V041-02');
  assert.deepEqual(report.scope.zoneIds, [
    '199',
    '299',
    '399',
    '410',
    '499',
    '599',
  ]);
  assert.equal(report.scope.mappedEnvironmentRecords, 12873);
  assert.equal(report.scope.heightPivotChangesAuthorized, 0);
  assert.equal(report.scope.heightPivotChangesApplied, 0);
  assert.equal(report.scope.forbiddenRuntimeFilesModified, false);
  assert.equal(report.environment.summary.checked, 12873);
  assert.equal(report.environment.summary.floatingCandidates, 80);
  assert.equal(report.environment.summary.terrainPenetrationCandidates, 3986);
  assert.equal(report.environment.summary.unevenSupportCandidates, 3235);
  assert.equal(report.environment.summary.groundingMismatchCandidates, 4558);
  assert.equal(report.environment.summary.boundsOverlapCandidates, 609);
  assert.equal(report.environment.summary.policySplit.terrainAnchored, 3675);
  assert.equal(
    report.environment.summary.policySplit.sourceElevationAuthoritative,
    883,
  );
  assert.equal(report.environment.summary.policySplit.unknown, 0);
  assert.equal(
    report.environment.summary.policySplit.terrainAnchoredOutsideTolerance,
    0,
  );
  assert.equal(report.environment.summary.policySplit.maxAnchorError, 0.0001);
  assert.deepEqual(
    report.environment.mismatchAttribution.assetClassCounts,
    {
      bridge: 52,
      building: 552,
      'environment-group': 279,
      'scatter-object': 278,
      'scatter-special': 118,
      tree: 3279,
    },
  );
  assert.deepEqual(report.environment.rawExceptions.counts, {
    environmentOutOfBounds: 9,
    scatterOutOfBounds: 2,
    vegetationUnresolved: 4,
    scatterUnresolved: 8,
    total: 23,
  });
  assert.deepEqual(report.environment.boundsOverlap.byPairClass, {
    'bridge|bridge': 3,
    'bridge|building': 9,
    'bridge|environment-group': 7,
    'building|building': 330,
    'building|environment-group': 24,
    'environment-group|environment-group': 236,
  });

  assert.equal(report.npcs.summary.groups, 15075);
  assert.equal(report.npcs.summary.activeCompared, 13870);
  assert.equal(report.npcs.summary.over10, 1056);
  assert.equal(report.npcs.summary.outlierIndexComplete, true);
  assert.deepEqual(report.npcs.summary.policyCounts, {
    'no-mob-or-non-npc': 1,
    'radius-zero-table-z': 804,
    'sampled-land-terrain-z': 159,
    'sampled-water-table-z': 92,
  });
  const runtimeProbe = report.npcs.runtimeProbe;
  assert.equal(runtimeProbe.sourceGroups, 15075);
  assert.equal(
    runtimeProbe.materializedEntities,
    PRE_E205_RUNTIME_MATERIALIZED_ENTITIES
      - ZONE299_E205_NON_MATERIALIZED_GROUPS,
  );
  assert.equal(runtimeProbe.over10Entities, 1139);
  assert.equal(runtimeProbe.over10Groups, 1139);
  assert.equal(runtimeProbe.landResolvedOver10Entities, 0);
  assert.equal(
    runtimeProbe.over10ByResolutionReason['radius-zero-preserve-table-z'],
    25,
  );
  assert.equal(runtimeProbe.over10ByResolutionReason['radius-zero-table-z'], 909);
  assert.equal(runtimeProbe.over10ByResolutionReason['sampled-water-table-z'], 205);
  assert.equal(
    runtimeProbe.over10ByResolutionReason['radius-zero-preserve-table-z']
      + runtimeProbe.over10ByResolutionReason['radius-zero-table-z']
      + runtimeProbe.over10ByResolutionReason['sampled-water-table-z'],
    runtimeProbe.over10Entities,
  );
  assert.deepEqual(runtimeProbe.policyConsistency, {
    sampledLandOver10MustBeZero: true,
    allOver10RetainedTableZ: true,
  });
  const zone299Runtime = runtimeProbe.byZone['299'];
  assert.equal(zone299Runtime.sourceGroups, 3865);
  assert.equal(zone299Runtime.materializedEntities, 536);
  assert.equal(zone299Runtime.over10Entities, 25);
  assert.deepEqual(zone299Runtime.entityCountByResolutionReason, {
    'radius-zero-preserve-table-z': 536,
  });
  assert.deepEqual(zone299Runtime.over10ByResolutionReason, {
    'radius-zero-preserve-table-z': 25,
  });
  const zone299Grounding = zone299Runtime.zone299Grounding;
  assert.ok(zone299Grounding);
  assert.equal(zone299Grounding.schema, 'gayax.zone299-spawn-grounding-runtime.v1');
  assert.equal(zone299Grounding.mode, 'manifest-e205-grounded');
  assert.equal(zone299Grounding.forcedStrictLayout, true);
  assert.equal(zone299Grounding.manifestProvenanceGroups, 3865);
  assert.equal(zone299Grounding.validNpcGroups, 3468);
  assert.equal(zone299Grounding.eligibleNpcGroups, 3465);
  assert.equal(zone299Grounding.radiusZeroResolvedGroups, 536);
  assert.equal(zone299Grounding.radiusZeroMaterialized, 536);
  assert.equal(
    zone299Grounding.radiusPositivePendingGroups,
    ZONE299_E205_PENDING_GROUPS,
  );
  assert.equal(
    zone299Grounding.skippedDoorObjectSpawn,
    ZONE299_E205_SKIPPED_DOOR_GROUPS,
  );
  assert.equal(
    zone299Grounding.radiusZeroResolvedGroups
      + zone299Grounding.radiusPositivePendingGroups
      + zone299Grounding.skippedDoorObjectSpawn,
    zone299Grounding.validNpcGroups,
  );
  assert.equal(zone299Grounding.doorObjectSpawnsAudited, 3);
  assert.equal(zone299Grounding.doorObjectSpawns.length, 3);
  for (const door of zone299Grounding.doorObjectSpawns) {
    assert.equal(door.positionWorld.z, 0);
    assert.equal(door.doorRuntime.eventRuntimeStatus, 'open');
    assert.equal(door.doorRuntime.collisionRuntimeStatus, 'open');
    assert.equal(door.doorRuntime.visibilityRuntimeStatus, 'open');
    assert.equal(door.doorRuntime.webApplyAllowed, false);
  }
  assert.equal(zone299Grounding.originalParityClaimed, false);

  assert.equal(report.patrols.summary.pathCount, 126);
  assert.equal(report.patrols.summary.nodeCount, 1310);
  assert.equal(report.patrols.summary.over10, 4);
  assert.equal(report.patrols.summary.outlierIndexComplete, true);
  assert.equal(report.patrols.outlierPaths.length, 1);
  const patrolPath = report.patrols.outlierPaths[0];
  assert.equal(patrolPath.zoneId, '599');
  assert.equal(patrolPath.patrolPathId, 5990310);
  assert.equal(patrolPath.nodeCount, 5);
  assert.equal(patrolPath.staticOutlierCount, 4);
  assert.deepEqual(patrolPath.staticOutlierSerials, [2, 3, 4, 5]);
  assert.equal(patrolPath.runtimeProbe.over10Nodes, 3);
  assert.equal(patrolPath.runtimeProbe.groupRadius, 0);
  assert.equal(patrolPath.runtimeProbe.groupTableZ, 265.247);
  assert.deepEqual(
    report.residualLedger.map((entry) => entry.id),
    [
      'RF-W027-R01',
      'RF-W027-R02',
      'RF-W027-R03',
      'RF-W027-R04',
      'RF-W027-R05',
      'RF-W027-R06',
      'RF-W027-R07',
    ],
  );
});

test('RF-W027 Markdown 对表格内竖线统一转义', async () => {
  const markdown = renderRfW027Markdown(await getRealReport());

  assert.match(markdown, /^\| building\\\|building \| 330 \|$/m);
  assert.match(
    markdown,
    /^\| environment-group\\\|environment-group \| 236 \|$/m,
  );
  assert.match(markdown, /^\| max \\\|ΔZ\\\| \| 272\.4907 \|$/m);
  assert.doesNotMatch(markdown, /^\| building\|building \|/m);
  assert.doesNotMatch(markdown, /^\| max \|ΔZ\| \|/m);
});
