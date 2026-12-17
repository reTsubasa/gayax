import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  auditModernZoneJoin,
  auditWaterEnvironment,
  auditWaterMesh,
  auditWaterRuntimeVisibility,
  auditWaterTerrain,
  buildWaterRootCauseHints,
  buildWaterSceneGeometry,
  closestPointsBetweenSegments2D,
  intersectWaterTriangleCircle,
  validateWaterCoordinateBounds,
} from '../src/water-qa.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function identityMatrix(tx = 0, ty = 0, tz = 0) {
  return [
    1, 0, 0, tx,
    0, 1, 0, ty,
    0, 0, 1, tz,
    0, 0, 0, 1,
  ];
}

function horizontalQuadShape({
  blockIndex,
  z = 0,
  minX = 0,
  minY = 0,
  size = 10,
}) {
  return {
    blockIndex,
    name: `quad-${blockIndex}`,
    worldMatrix: identityMatrix(),
    geometry: {
      positions: new Float32Array([
        minX, minY, z,
        minX + size, minY, z,
        minX + size, minY + size, z,
        minX, minY + size, z,
      ]),
      indices: new Uint16Array([0, 1, 2, 0, 2, 3]),
    },
  };
}

test('坐标审计区分 +Y 现代转换与旧 -Y 镜像错误', () => {
  const sceneBounds = {
    source: {
      min: [100, 200, -400],
      max: [300, 400, -200],
    },
    serverWorld: {
      min: [5, 10, -20],
      max: [15, 20, -10],
    },
    webgl: {
      min: [5, -20, 10],
      max: [15, -10, 20],
    },
  };
  const passed = validateWaterCoordinateBounds({
    nifId: 'w-test',
    sceneBounds,
    geometryBounds: sceneBounds.source,
  });
  assert.equal(passed.passed, true);
  assert.equal(passed.plusYConversion, true);
  assert.equal(passed.mirroredMinusYConversion, false);
  assert.deepEqual(passed.maximumErrors, {
    serverWorld: 0,
    webgl: 0,
    geometry: 0,
  });

  const staleMinusY = structuredClone(sceneBounds);
  staleMinusY.webgl.min[2] = -20;
  staleMinusY.webgl.max[2] = -10;
  const mirrored = validateWaterCoordinateBounds({
    nifId: 'w-test',
    sceneBounds: staleMinusY,
  });
  assert.equal(mirrored.passed, false);
  assert.equal(mirrored.plusYConversion, false);
  assert.equal(mirrored.mirroredMinusYConversion, true);
  assert.deepEqual(
    mirrored.failures.map((failure) => failure.code),
    ['WEBGL_AXIS_MISMATCH', 'WEBGL_Y_SIGN_MIRRORED'],
  );

  const shiftedGeometry = {
    min: [101, 200, -400],
    max: [300, 400, -200],
  };
  const geometryMismatch = validateWaterCoordinateBounds({
    nifId: 'w-test',
    sceneBounds,
    geometryBounds: shiftedGeometry,
  });
  assert.equal(geometryMismatch.passed, false);
  assert.deepEqual(
    geometryMismatch.failures.map((failure) => failure.code),
    ['GEOMETRY_BOUNDS_MISMATCH'],
  );
});

test('场景几何提取保持世界坐标并检出重叠水平水面的高度断层', () => {
  const geometry = buildWaterSceneGeometry({
    shapes: [
      horizontalQuadShape({ blockIndex: 2, z: 0 }),
      horizontalQuadShape({
        blockIndex: 7,
        z: 100,
        minX: 1,
        minY: 1,
        size: 8,
      }),
    ],
    worldScale: 0.05,
  });
  assert.equal(geometry.shapeCount, 2);
  assert.equal(geometry.meshShapeCount, 2);
  assert.equal(geometry.particleShapeCount, 0);
  assert.equal(geometry.triangleCount, 4);
  assert.equal(geometry.finiteVertexCount, 8);
  assert.deepEqual(geometry.bounds.min, [0, 0, 0]);
  assert.deepEqual(geometry.bounds.max, [10, 10, 100]);
  assert.equal(geometry.triangles[0].a.z, 0);
  assert.equal(geometry.triangles[2].a.z, 5);

  const audit = auditWaterMesh({
    nifId: 'w-test',
    triangles: geometry.triangles,
  });
  assert.equal(audit.rawTriangleCount, 4);
  assert.equal(audit.degenerateTriangleCount, 0);
  assert.equal(audit.componentCount, 2);
  assert.equal(audit.horizontalTriangleCount, 4);
  assert.equal(audit.overlapTrianglePairCount, 4);
  assert.equal(audit.heightDiscontinuities.length, 1);
  assert.equal(audit.heightDiscontinuities[0].kind, 'overlapping-horizontal-sheets');
  assert.equal(audit.heightDiscontinuities[0].verticalDelta, 5);
  assert.deepEqual(audit.heightDiscontinuities[0].shapeBlocks, [2, 7]);
});

test('网格边界最近点正确处理相交与平行线段', () => {
  const crossing = closestPointsBetweenSegments2D(
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 10, z: 10 },
    { x: 0, y: 10, z: 100 },
    { x: 10, y: 0, z: 110 },
  );
  assert.equal(crossing.distance, 0);
  assert.ok(Math.abs(crossing.left.z - 5) < 1e-9);
  assert.ok(Math.abs(crossing.right.z - 105) < 1e-9);

  const parallel = closestPointsBetweenSegments2D(
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
    { x: 0, y: 3, z: 2 },
    { x: 10, y: 3, z: 2 },
  );
  assert.ok(Math.abs(parallel.distance - 3) < 1e-9);
});

test('地形审计统计穿透、悬空、越界并回调原始差值', () => {
  const deltas = [];
  const triangles = [
    {
      a: { x: 0, y: 0, z: 3 },
      b: { x: 10, y: 0, z: 3 },
      c: { x: 0, y: 10, z: 3 },
    },
    {
      a: { x: 0, y: 0, z: -3 },
      b: { x: 10, y: 0, z: -3 },
      c: { x: 0, y: 10, z: -3 },
    },
    {
      a: { x: 100, y: 0, z: 3 },
      b: { x: 110, y: 0, z: 3 },
      c: { x: 100, y: 10, z: 3 },
    },
  ];
  const audit = auditWaterTerrain({
    nifId: 'w-test',
    modernZoneId: 999,
    triangles,
    sampleTerrain: (x) => (x > 50 ? null : 0),
    onSample: ({ sample }) => deltas.push(sample.delta),
  });
  assert.deepEqual(audit.counts, {
    horizontalSamples: 2,
    slopedSamples: 0,
    outOfBoundsSamples: 1,
    horizontalPenetration: 1,
    horizontalFloating: 1,
    slopedPenetration: 0,
    slopedFloating: 0,
  });
  assert.deepEqual(deltas.sort((left, right) => left - right), [-3, 3]);
  assert.equal(audit.distributions.horizontalDelta.max, 3);
  assert.equal(audit.distributions.horizontalDelta.min, -3);
});

test('圆与水面三角求交覆盖内部、边与完全脱离', () => {
  const triangle = {
    a: { x: 0, y: 0, z: 4 },
    b: { x: 10, y: 0, z: 4 },
    c: { x: 0, y: 10, z: 4 },
  };
  const inside = intersectWaterTriangleCircle(triangle, 2, 2, 1);
  assert.ok(inside);
  assert.equal(inside.minZ, 4);
  assert.equal(inside.maxZ, 4);

  const edge = intersectWaterTriangleCircle(triangle, 5, 5, 1);
  assert.ok(edge);
  assert.equal(edge.minZ, 4);

  assert.equal(
    intersectWaterTriangleCircle(triangle, 30, 30, 1),
    null,
  );
});

test('环境审计识别桥面在水上、柱体穿水与散射来源分类', () => {
  const waterTriangle = {
    a: { x: 0, y: 0, z: 0 },
    b: { x: 100, y: 0, z: 0 },
    c: { x: 0, y: 100, z: 0 },
  };
  const assetsById = new Map([
    ['building-ge-bridge01', {
      id: 'building-ge-bridge01',
      displayName: 'ge_bridge01.NIF',
      recommendedScale: 0.05,
      bounds: {
        min: [0, 0, 0],
        max: [20, 100, 20],
        size: [20, 100, 20],
      },
    }],
    ['object-ge-pillar01', {
      id: 'object-ge-pillar01',
      displayName: 'ge_pillar01.NIF',
      recommendedScale: 0.05,
      bounds: {
        min: [0, 0, 0],
        max: [10, 200, 10],
        size: [10, 200, 10],
      },
    }],
  ]);
  const records = [
    {
      instanceId: 'bridge-1',
      kind: 'building',
      assetId: 'building-ge-bridge01',
      coordinate: {
        modernLocalX: 10,
        modernLocalY: 10,
        elevationWorld: 10,
      },
      derivedTransform: {
        scale: 1,
        footprintRadiusWorld: 5,
      },
    },
    {
      instanceId: 'pillar-1',
      kind: 'scatter-object',
      assetId: 'object-ge-pillar01',
      coordinate: {
        modernLocalX: 30,
        modernLocalY: 30,
        elevationWorld: -5,
      },
      derivedTransform: {
        scale: 1,
        footprintRadiusWorld: 5,
      },
    },
  ];
  const audit = auditWaterEnvironment({
    modernZoneId: 999,
    triangles: [waterTriangle],
    records,
    assetsById,
  });
  assert.equal(audit.eligibleRecordCount, 2);
  assert.equal(audit.bridgeCount, 1);
  assert.equal(audit.counts.bridgeProjectedOverlap, 1);
  assert.deepEqual(audit.bridgeRelationCounts, { 'water-below': 1 });
  assert.equal(audit.bridges[0].relation, 'water-below');
  assert.equal(audit.bridges[0].collisionApplied, false);
  assert.equal(audit.counts.roleCounts.pillar, 1);
  assert.deepEqual(audit.counts.staticOverlapByRole, { pillar: 1 });
  const pillarOverlap = audit.overlaps.find(
    (record) => record.role === 'pillar',
  );
  assert.equal(pillarOverlap.source, 'scatter');
  assert.equal(pillarOverlap.relation, 'overlap');
});

test('运行时可见性契约在未接线为 0/27、接线后为 27/27', () => {
  const metadata = {
    nifs: Array.from({ length: 27 }, (_, index) => ({
      id: `w${String(index + 100).padStart(3, '0')}`,
      path: `nif-${index}`,
      scenePath: `scene-${index}`,
      url: `/api/water-assets/nifs/${index}.nif`,
      sceneUrl: `/api/water-assets/scenes/${index}.json`,
    })),
  };
  const unwired = auditWaterRuntimeVisibility({
    metadata,
    runtimeSources: {},
  });
  assert.equal(unwired.archivedCount, 27);
  assert.equal(unwired.scenesAvailable, 27);
  assert.equal(unwired.runtimeVisibleCount, 0);
  assert.equal(unwired.assetVisibility[0].runtimeVisible, false);
  assert.deepEqual(
    unwired.assetVisibility[0].blockers,
    [
      'server-http-route',
      'world-payload',
      'renderer-fetch-and-draw',
      'realtime-water-state',
    ],
  );

  const wired = auditWaterRuntimeVisibility({
    metadata,
    runtimeSources: {
      server: [
        "import { waterAssetSummary } from './water-assets.js';",
        "app.get('/api/water-assets/manifest', waterAssetSummary);",
      ].join('\n'),
      worlds: [
        "import { getWaterZonePlacement } from './water-placement.js';",
        'return { waterPlacement: getWaterZonePlacement(zoneId) };',
      ].join('\n'),
      renderer: 'function drawWater() {}',
      gameApp: "fetch('/api/water-assets/manifest');",
      realtime: 'const waterBodies = [];',
    },
  });
  assert.equal(wired.runtimeVisibleCount, 27);
  assert.equal(wired.assetVisibility.every((asset) => asset.runtimeVisible), true);
});

test('真实水面清单保持 27 NIF、5 家族、6 现代区与 410 动态核验', () => {
  const metadata = JSON.parse(fs.readFileSync(
    path.join(projectRoot, 'imports', 'gayax-water-assets.json'),
    'utf8',
  ));
  const audit = auditModernZoneJoin({
    placementPlan: metadata.placementPlan,
  });
  assert.equal(audit.passed, true);
  assert.deepEqual(
    audit.families.map((family) => family.actualNifCount),
    [5, 5, 5, 8, 4],
  );
  assert.deepEqual(
    audit.warnings.map((warning) => warning.code).sort(),
    [
      'DYNAMIC_ZONE_VERIFICATION_REQUIRED',
      'PARTIAL_MODERN_ZONE_EXTENSION',
      'PARTIAL_MODERN_ZONE_EXTENSION',
    ],
  );
  assert.deepEqual(
    audit.warnings
      .filter((warning) => warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION')
      .map((warning) => [warning.nifId, warning.bboxContainment]),
    [
      ['w202', 0.875],
      ['w203', 0.807692],
    ],
  );
  const zone410 = audit.modernZones.find(
    (zone) => zone.modernZoneId === 410,
  );
  assert.equal(zone410.evidenceGrade, 'C');
  assert.equal(zone410.requiresDynamicVerification, true);
  assert.equal(zone410.assetChecks.length, 8);
});

test('根因建议覆盖运行时、Zone、地形、桥体与高度连续性问题', () => {
  const hints = buildWaterRootCauseHints({
    runtimeVisibility: {
      archivedCount: 27,
      runtimeVisibleCount: 0,
      contractChecks: { serverRoute: false },
    },
    terrainSummary: {
      penetrationCount: 10,
      floatingCount: 20,
      horizontalDelta: { p50: 0 },
    },
    environmentSummary: {
      counts: {
        bridgeCount: 3,
        bridgeProjectedOverlap: 2,
        staticOverlapRecords: 4,
      },
      bridgeRelationCounts: {
        'water-below': 2,
        overlap: 1,
      },
    },
    placementAudit: {
      warnings: [{
        code: 'PARTIAL_MODERN_ZONE_EXTENSION',
        modernZoneId: 299,
        nifId: 'w202',
      }],
    },
    heightSummary: {
      discontinuityCount: 2,
      edgeContactCount: 3,
    },
  });
  assert.deepEqual(hints.map((hint) => hint.id), [
    'RC-RUNTIME-01',
    'RC-PLACEMENT-02',
    'RC-HEIGHT-03',
    'RC-BRIDGE-04',
    'RC-CONTINUITY-05',
  ]);
  assert.match(hints[3].finding, /4 条垂直包围盒重叠/);
  assert.deepEqual(hints[3].evidence, {
    bridgeCount: 3,
    bridgeProjectedOverlapCount: 2,
    bridgeRelations: {
      'water-below': 2,
      overlap: 1,
    },
    staticOverlapRecords: 4,
  });
});
