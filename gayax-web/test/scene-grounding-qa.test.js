import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SCENE_GROUNDING_BOUNDS_OVERLAP_RULE,
  SCENE_GROUNDING_QA_SCHEMA,
  SCENE_GROUNDING_QA_STATUS,
  auditEnvironmentGrounding,
  auditNpcGrounding,
  auditPatrolGrounding,
  auditWaterTerrainIntersection,
  buildSceneGroundingReport,
  buildWorldFootprint,
  transformModelPointToWorld,
  worldBoundsFromMesh,
} from '../src/scene-grounding-qa.js';

const IDENTITY_MATRIX = [
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
];

const TERRAIN_BOUNDS = {
  minX: 0,
  minY: 0,
  maxX: 1000,
  maxY: 1000,
};

function syntheticTerrain(zoneId = 299) {
  return {
    id: zoneId,
    source: 'synthetic-test',
    width: 10,
    height: 10,
    mapWidth: 1000,
    mapHeight: 1000,
  };
}

function constantSampler(z) {
  return {
    sample(x, y) {
      return {
        x,
        y,
        z: typeof z === 'function' ? z(x, y) : z,
        evidenceLevel: 'B',
      };
    },
  };
}

test('世界矩阵变换与包围盒计算保持 WebGL 轴向', () => {
  const bounds = {
    min: [-10, 0, -10],
    max: [10, 5, 10],
  };
  const translated = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    5, 6, 7, 1,
  ];
  assert.deepEqual(
    transformModelPointToWorld(translated, [1, 2, 3]),
    [6, 8, 10],
  );
  const worldBounds = worldBoundsFromMesh(IDENTITY_MATRIX, bounds);
  assert.deepEqual(worldBounds.min, [-10, 0, -10]);
  assert.deepEqual(worldBounds.max, [10, 5, 10]);
  assert.deepEqual(worldBounds.size, [20, 5, 20]);

  const footprint = buildWorldFootprint(
    IDENTITY_MATRIX,
    bounds,
    constantSampler(42),
  );
  assert.equal(footprint.mode, 'world-bounds-8-corners');
  assert.equal(footprint.terrainAvailableSampleCount, 8);
  assert.equal(footprint.terrainZMin, 42);
  assert.equal(footprint.terrainZMax, 42);
  assert.equal(footprint.bottomCorners.length, 4);
});

test('环境 QA 检出悬空、穿地、接地与环境包围盒相交候选', () => {
  const terrain = syntheticTerrain();
  const sampler = constantSampler((x, y) => {
    if (Math.hypot(x - 500, y - 500) < 2) return 100;
    if (Math.hypot(x - 300, y - 300) < 2) return 80;
    if (Math.hypot(x - 300, y - 300) < 20) return 100;
    return 50;
  });
  const mesh = {
    bounds: {
      min: [-10, 0, -10],
      max: [10, 10, 10],
    },
    recommendedScale: 1,
  };
  const meshLoader = (assetId) => {
    if (!['floating-mesh', 'ground-mesh'].includes(assetId)) return null;
    return mesh;
  };
  const record = (instanceId, assetId, x, y) => ({
    instanceId,
    assetId,
    kind: 'building',
    x,
    y,
    yawRadians: 0,
    scale: 1,
    flags: 0,
  });
  const layouts = [{
    layer: 'environment',
    scene: {
      label: 'synthetic',
      bounds: {
        minX: TERRAIN_BOUNDS.minX,
        minY: TERRAIN_BOUNDS.minY,
        maxX: TERRAIN_BOUNDS.maxX,
        maxY: TERRAIN_BOUNDS.maxY,
      },
      records: [
        record('floating', 'floating-mesh', 500, 500),
        record('overlap-a', 'ground-mesh', 100, 100),
        record('overlap-b', 'ground-mesh', 110, 110),
        record('penetrating', 'ground-mesh', 300, 300),
        record('grounded', 'ground-mesh', 800, 800),
      ],
    },
  }];

  const audit = auditEnvironmentGrounding({
    zoneId: 299,
    focus: [105, 105],
    radius: 100,
    gapThreshold: 3,
    boundsOverlapTolerance: 0.5,
    limit: 20,
    terrain,
    sampler,
    layouts,
    meshLoader,
  });

  assert.equal(audit.checked, 5);
  assert.equal(audit.unresolvedCount, 0);
  assert.equal(audit.supportFloatingCandidateCount, 1);
  assert.equal(audit.boundsFloatingCandidateCount, 1);
  assert.equal(audit.terrainPenetrationCandidateCount, 1);
  assert.equal(audit.boundsPenetrationCandidateCount, 1);
  assert.equal(audit.boundsOverlapCandidateCount, 1);
  assert.equal(audit.boundsOverlapNearFocusCount, 1);
  assert.equal(audit.floatingCandidates[0].instanceId, 'floating');
  assert.equal(audit.floatingCandidates[0].boundsFloatingCandidate, true);
  assert.equal(
    audit.terrainPenetrationCandidates[0].boundsPenetrationCandidate,
    true,
  );
  const overlap = audit.boundsOverlapCandidates[0];
  assert.equal(overlap.left.instanceId, 'overlap-a');
  assert.equal(overlap.right.instanceId, 'overlap-b');
  assert.deepEqual(overlap.overlap, {
    x: 10,
    y: 10,
    z: 10,
    maxAxis: 'x',
    maxExtent: 10,
    volume: 1000,
  });
  assert.equal(overlap.nearFocus, true);
  assert.equal(overlap.evidenceGrade, 'C');
  assert.equal(overlap.rule, SCENE_GROUNDING_BOUNDS_OVERLAP_RULE);
  assert.equal(audit.summary.boundsOverlapCandidates, 1);
  assert.equal(audit.summary.boundsFloatingCandidates, 1);
  assert.equal(audit.summary.boundsPenetrationCandidates, 1);
});

test('环境 QA 使用建筑源 elevation，并仅对散布物执行地形锚定', () => {
  const terrain = syntheticTerrain();
  const sampler = constantSampler(50);
  const mesh = {
    bounds: {
      min: [-5, 0, -5],
      max: [5, 10, 5],
    },
    recommendedScale: 1,
  };
  const layouts = [{
    layer: 'environment',
    scene: {
      label: 'environment',
      bounds: {
        minX: TERRAIN_BOUNDS.minX,
        minY: TERRAIN_BOUNDS.minY,
        maxX: TERRAIN_BOUNDS.maxX,
        maxY: TERRAIN_BOUNDS.maxY,
      },
      records: [{
        instanceId: 'building-elevation',
        assetId: 'building-mesh',
        kind: 'building',
        x: 100,
        y: 100,
        elevationWorld: 72,
        yawRadians: 0,
        scale: 1,
        flags: 0,
      }],
    },
  }, {
    layer: 'scatter',
    scene: {
      label: 'scatter',
      bounds: {
        minX: TERRAIN_BOUNDS.minX,
        minY: TERRAIN_BOUNDS.minY,
        maxX: TERRAIN_BOUNDS.maxX,
        maxY: TERRAIN_BOUNDS.maxY,
      },
      records: [{
        instanceId: 'scatter-terrain',
        assetId: 'scatter-mesh',
        kind: 'scatter-object',
        x: 500,
        y: 500,
        elevationWorld: 82,
        yawRadians: 0,
        scale: 1,
        flags: 0,
      }],
    },
  }];

  const audit = auditEnvironmentGrounding({
    zoneId: 299,
    focus: [300, 300],
    radius: 600,
    gapThreshold: 3,
    limit: 20,
    terrain,
    sampler,
    layouts,
    meshLoader: () => mesh,
  });

  assert.equal(audit.checked, 2);
  assert.equal(audit.unresolvedCount, 0);
  const building = audit.nearFocus.find(
    (entry) => entry.instanceId === 'building-elevation',
  );
  const scatter = audit.nearFocus.find(
    (entry) => entry.instanceId === 'scatter-terrain',
  );
  assert.ok(building);
  assert.ok(scatter);
  assert.equal(building.originTerrainZ, 50);
  assert.equal(building.placementBaseY, 72);
  assert.equal(building.supportFloatingCandidate, true);
  assert.deepEqual(building.placementStatus, {
    collisionApplied: false,
    terrainAnchored: false,
    elevationAuthoritative: true,
    elevationUsedSource: 'client-tob-elevation-over-20',
  });
  assert.equal(scatter.originTerrainZ, 50);
  assert.equal(scatter.placementBaseY, 50);
  assert.equal(scatter.supportFloatingCandidate, false);
  assert.deepEqual(scatter.placementStatus, {
    collisionApplied: false,
    terrainAnchored: true,
    elevationAuthoritative: false,
    elevationUsedSource: 'authoritative-terrain-origin-sample',
  });
  assert.match(audit.coordinateMapping.elevation, /source pivot/);
});

test('NPC QA 区分悬空、埋入与离群桶', () => {
  const terrain = syntheticTerrain();
  const sampler = constantSampler((x, y) => x < 150 ? 50 : 80);
  const spawnGroups = [
    {
      id: 1,
      zoneId: 299,
      x: 1100,
      y: 2100,
      localX: 100,
      localY: 100,
      z: 70,
      mobs: [{ mobId: 5, weight: 10 }],
    },
    {
      id: 2,
      zoneId: 299,
      x: 1200,
      y: 2200,
      localX: 200,
      localY: 200,
      z: 60,
      mobs: [{ mobId: 6, weight: 10 }],
    },
    {
      id: 3,
      zoneId: 299,
      x: 1300,
      y: 2300,
      localX: 300,
      localY: 300,
      z: 80,
      mobs: [],
    },
  ];
  const audit = auditNpcGrounding({
    zoneId: 299,
    focus: [120, 120],
    radius: 50,
    gapThreshold: 3,
    outlierThreshold: 10,
    limit: 10,
    terrain,
    sampler,
    spawnGroups,
    mobLookup: (mobId) => ({ name: `mob-${mobId}` }),
    forbiddenChecker: () => false,
  });

  assert.equal(audit.compared, 3);
  assert.equal(audit.activeCompared, 2);
  assert.equal(audit.floatingCandidateCount, 1);
  assert.equal(audit.activeFloatingCandidateCount, 1);
  assert.equal(audit.embeddedCandidateCount, 1);
  assert.equal(audit.activeEmbeddedCandidateCount, 1);
  assert.equal(audit.over10, 2);
  assert.equal(audit.maxAbsoluteDelta, 20);
  assert.equal(audit.nearFocusCount, 1);
  const floating = audit.nearFocus[0];
  assert.equal(floating.groupId, 1);
  assert.equal(floating.tableZ, 70);
  assert.equal(floating.terrainZ, 50);
  assert.equal(floating.delta, -20);
  assert.equal(floating.tableZMinusTerrainZ, 20);
  assert.equal(floating.npcFloatingCandidate, true);
  assert.equal(floating.npcEmbeddedCandidate, false);
  assert.equal(floating.mobs[0].name, 'mob-5');
  const embedded = audit.outliers.find((entry) => entry.groupId === 2);
  assert.equal(embedded.npcEmbeddedCandidate, true);
  assert.equal(embedded.terrainZMinusTableZ, undefined);
  assert.equal(embedded.delta, 20);
});

test('巡逻点 QA 将服务端世界坐标转换为 Zone 本地坐标', () => {
  const terrain = syntheticTerrain();
  const sampler = constantSampler((x) => x < 150 ? 60 : 50);
  const audit = auditPatrolGrounding({
    zoneId: 299,
    focus: [100, 100],
    radius: 100,
    gapThreshold: 10,
    limit: 10,
    terrain,
    sampler,
    zone: {
      server: {
        bounds: {
          minX: 1000,
          minY: 2000,
          maxX: 2000,
          maxY: 3000,
        },
      },
    },
    patrolArchive: {
      paths: [{
        zoneId: 299,
        patrolPathId: 7,
        nodes: [
          { serial: 1, x: 1100, y: 2100, z: 50 },
          { serial: 2, x: 1200, y: 2200, z: 20 },
        ],
      }],
    },
  });

  assert.equal(audit.pathCount, 1);
  assert.equal(audit.nodeCount, 2);
  assert.equal(audit.compared, 2);
  assert.equal(audit.within10, 1);
  assert.equal(audit.over10, 1);
  assert.equal(audit.maxAbsoluteDelta, 30);
  assert.equal(audit.nearFocusCount, 1);
  const first = audit.nearFocus[0];
  assert.equal(first.serverWorldX, 1100);
  assert.equal(first.serverWorldY, 2100);
  assert.equal(first.localX, 100);
  assert.equal(first.localY, 100);
  assert.equal(first.terrainZ, 60);
  assert.equal(first.delta, 10);
  assert.equal(first.overOutlierThreshold, false);
  assert.equal(audit.outliers[0].serial, 2);
  assert.equal(audit.outliers[0].delta, 30);
});

test('水面 QA 检出与地形相交并低于地形的候选', () => {
  const terrain = syntheticTerrain();
  const sampler = constantSampler((x) => x < 50 ? 56 : 49);
  const positions = new Float32Array([
    0, 0, 1000,
    2000, 0, 1000,
    2000, 2000, 1000,
    0, 2000, 1000,
  ]);
  const audit = auditWaterTerrainIntersection({
    zoneId: 299,
    focus: [50, 50],
    radius: 100,
    tolerance: 0.5,
    limit: 10,
    terrain,
    sampler,
    zone: {
      server: {
        bounds: {
          minX: 0,
          minY: 0,
          maxX: 1000,
          maxY: 1000,
        },
      },
    },
    placement: {
      nifIds: ['w-test'],
      loaderFamily: 'synthetic',
      evidenceGrade: 'B',
    },
    manifest: { nifs: [] },
    waterShapesByNif: new Map([[
      'w-test',
      [{
        blockIndex: 1,
        name: 'water_surface',
        geometry: { positions },
      }],
    ]]),
  });

  assert.equal(audit.nifCount, 1);
  assert.equal(audit.shapeCount, 1);
  assert.equal(audit.sampledVertexCount, 4);
  assert.equal(audit.aboveTerrainCount, 2);
  assert.equal(audit.belowTerrainCount, 2);
  assert.equal(audit.withinToleranceCount, 0);
  assert.equal(audit.surfaceShapeCount, 1);
  assert.equal(audit.terrainIntersectionCandidateCount, 1);
  assert.equal(audit.terrainPenetrationCandidateCount, 1);
  assert.equal(audit.waterfallTerrainContactCandidateCount, 0);
  assert.equal(audit.nearFocusCount, 1);
  const shape = audit.nearFocus[0];
  assert.equal(shape.nifId, 'w-test');
  assert.equal(shape.surfaceLike, true);
  assert.equal(shape.terrainIntersectionCandidate, true);
  assert.equal(shape.terrainPenetrationCandidate, true);
  assert.equal(shape.boundsLocal.minWaterY, 50);
  assert.equal(shape.boundsLocal.maxX, 100);
  assert.equal(shape.nearFocus, true);
});

test('报告汇总对未知 Zone 返回稳定错误结构与计数', () => {
  const report = buildSceneGroundingReport({
    zoneIds: ['zone-not-found'],
    generatedAt: '2026-12-17T00:00:00.000Z',
  });
  assert.equal(report.schema, SCENE_GROUNDING_QA_SCHEMA);
  assert.equal(report.status, SCENE_GROUNDING_QA_STATUS);
  assert.equal(report.generatedAt, '2026-12-17T00:00:00.000Z');
  assert.equal(report.summary.zoneErrorCount, 1);
  assert.deepEqual(report.summary.zoneErrors, [{
    zoneId: 'zone-not-found',
    reason: 'terrain-unavailable',
  }]);
  assert.deepEqual(
    report.zones['zone-not-found'].environment.boundsOverlapCandidates,
    [],
  );
  assert.equal(report.summary.environmentBoundsOverlapCandidates, 0);
});
