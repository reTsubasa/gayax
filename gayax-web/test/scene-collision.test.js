import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  SCENE_COLLISION_AUTHORITY,
  SCENE_COLLISION_CANDIDATE_STATUS,
  SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS,
  SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
  buildSceneCollisionBundle,
  buildSceneCollisionIndex,
  circleIntersectsHull,
  collidesWithSceneCollision,
  convexHull2D,
  extractCollisionTemplateFromNif,
  findSceneCollisionHit,
  querySceneCollisionCandidates,
  querySceneCollisionHits,
  transformSceneLocalPointToWorld,
} from '../src/scene-collision.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from '../src/environment-mesh.js';
import { parseNif } from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax\u8f89\u714c\u5ba2\u6237\u7aef',
  'Gayax\u8f89\u714c\u5ba2\u6237\u7aef',
);
const buildingPackagePath = path.join(
  clientDir,
  'Resource',
  'TObjects',
  'building.grs',
);
const stoneMeshPath = path.join(
  projectRoot,
  'imports',
  'gayax-environment-assets',
  'meshes',
  'building-ge-tru-ston02.json',
);

function basenameLower(value) {
  return String(value ?? '').replaceAll('\\', '/').split('/').pop().toLowerCase();
}

let buildingPackageCache = null;

function loadBuildingPackage() {
  if (!buildingPackageCache) {
    buildingPackageCache = readGrsFile(buildingPackagePath);
  }
  return buildingPackageCache;
}

function readBuildingNif(entryName) {
  const { buffer, index } = loadBuildingPackage();
  const entry = index.entries.find(
    (candidate) => basenameLower(candidate.name) === entryName,
  );
  assert.ok(entry, `building.grs 应包含 ${entryName}`);
  const decoded = decodeGrsResource(
    buffer,
    index,
    entry,
    createKeyStream(),
  );
  const parsed = parseNif(decoded, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  return { entry, parsed };
}

function extractBuildingCollisionTemplate(
  entryName,
  {
    assetId = `building-${basenameLower(entryName).replaceAll('.nif', '')}`,
    normalizationTranslation = [0, 0, 0],
  } = {},
) {
  const { entry, parsed } = readBuildingNif(entryName);
  return extractCollisionTemplateFromNif(null, {
    assetId,
    componentLabel: entry.name,
    normalizationTranslation,
    parsed,
  });
}

function extractStoneCollisionTemplate() {
  const mesh = JSON.parse(fs.readFileSync(stoneMeshPath, 'utf8'));
  return extractBuildingCollisionTemplate('ge_tru_ston02.nif', {
    assetId: 'building-ge-tru-ston02',
    normalizationTranslation:
      mesh.coordinateSystem?.normalization?.translation ?? [0, 0, 0],
  });
}

test('二维凸包与圆-凸包查询覆盖点、线段、边界与内部情形', () => {
  const hull = convexHull2D([
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
    [5, 5],
    [2, 8],
  ]);
  assert.deepEqual(
    new Set(hull.map((point) => point.join(','))),
    new Set(['0,0', '10,0', '10,10', '0,10']),
  );
  assert.deepEqual(
    convexHull2D([
      [0, 0],
      [1, 1],
      [2, 2],
    ]),
    [
      [0, 0],
      [2, 2],
    ],
  );
  assert.equal(circleIntersectsHull(5, 5, 0, hull), true);
  assert.equal(circleIntersectsHull(10.5, 5, 1, hull), true);
  assert.equal(circleIntersectsHull(11.5, 5, 1, hull), false);
  assert.equal(circleIntersectsHull(0, 0, 0, []), false);
});

test(
  '真实 NIF 仅按 propagate/nocollision 跳过碰撞候选，保留 m_bAppCulled 三角网',
  {
    skip: !(
      fs.existsSync(buildingPackagePath)
      && fs.existsSync(stoneMeshPath)
    ),
  },
  () => {
    const template = extractStoneCollisionTemplate();
    assert.equal(template.assetId, 'building-ge-tru-ston02');
    assert.equal(template.classifiedShapeCount, 7);
    assert.equal(template.usableShapeCount, 6);
    assert.equal(template.skippedShapeCount, 1);
    assert.deepEqual(template.summary, {
      classifiedShapeCount: 7,
      usableShapeCount: 6,
      skippedShapeCount: 1,
      triangleCount: 52,
      vertexCount: 54,
      hullPointCount: 39,
      propagateEligibleShapeCount: 6,
      appCulledShapeCount: 6,
      propagate4SkippedShapeCount: 1,
    });
    assert.deepEqual(template.skippedReasons, {
      'nif-propagate-4-nocollision': 1,
    });
    assert.ok(template.bounds.size[0] > 2000);
    assert.ok(template.bounds.size[1] > 400);
    assert.ok(template.bounds.size[2] > 800);
    for (const shape of template.shapes) {
      assert.ok(shape.triangleCount > 0);
      assert.ok(shape.vertexCount >= 3);
      assert.ok(shape.hullXZ.length >= 3);
      assert.equal(shape.flags, 0x85);
      assert.equal(shape.m_bAppCulled, true);
      assert.equal(shape.m_ePropagate, 2);
      assert.equal(shape.nocollisionMarker, false);
      assert.equal(shape.evidenceGrade, 'A');
      assert.equal(
        shape.evidenceBasis,
        'source-nif-propagate-allows-ni-tribasedgeom-collision',
      );
    }
    const skipped = template.skippedShapes[0];
    assert.deepEqual(skipped.ancestorNames, ['Scene Root', 'Box17']);
    assert.equal(skipped.flags, 0x84);
    assert.equal(skipped.m_bAppCulled, false);
    assert.equal(skipped.m_ePropagate, 2);
    assert.equal(skipped.effectivePropagate, 4);
    assert.equal(skipped.nocollisionMarker, true);
    assert.equal(skipped.skipReason, 'nif-propagate-4-nocollision');
  },
);

test(
  '真实桥梁 NIF 的 90 个 m_bAppCulled shape 仍进入碰撞候选',
  { skip: !fs.existsSync(buildingPackagePath) },
  () => {
    const template = extractBuildingCollisionTemplate('ge_bridge05.nif', {
      assetId: 'building-ge-bridge05',
    });
    assert.equal(template.classifiedShapeCount, 96);
    assert.equal(template.usableShapeCount, 91);
    assert.equal(template.skippedShapeCount, 5);
    assert.deepEqual(template.summary, {
      classifiedShapeCount: 96,
      usableShapeCount: 91,
      skippedShapeCount: 5,
      triangleCount: 490,
      vertexCount: 586,
      hullPointCount: 386,
      propagateEligibleShapeCount: 91,
      appCulledShapeCount: 90,
      propagate4SkippedShapeCount: 5,
    });
    assert.deepEqual(template.skippedReasons, {
      'nif-propagate-4-nocollision': 5,
    });
    assert.deepEqual(
      template.skippedShapes.map((shape) => shape.ancestorNames.at(-1)),
      ['ob_01', 'ob_02', 'ob_03', 'ob_04', 'ob_05'],
    );
    assert.equal(
      template.skippedShapes.every((shape) => (
        shape.flags === 0x84
        && shape.m_bAppCulled === false
        && shape.m_ePropagate === 2
        && shape.effectivePropagate === 4
        && shape.nocollisionMarker === true
      )),
      true,
    );
    const appCulled = template.shapes.filter(
      (shape) => shape.m_bAppCulled,
    );
    assert.equal(appCulled.length, 90);
    assert.equal(
      appCulled.every((shape) => (
        shape.flags === 0x85
        && shape.m_ePropagate === 2
        && shape.evidenceGrade === 'A'
      )),
      true,
    );
    assert.equal(template.shapes.length - appCulled.length, 1);
  },
);

test('场景碰撞索引应用 ±500 客户端单位空间窗口且只输出诊断权限', () => {
  const template = {
    assetId: 'test-wall',
    shapes: [{
      shapeIndex: 0,
      evidenceGrade: 'A',
      triangleCount: 2,
      m_bAppCulled: true,
      m_ePropagate: 2,
      vertices: [
        [-10, 0, -5],
        [10, 0, -5],
        [10, 4, 5],
        [-10, 4, 5],
      ],
      hullXZ: [
        [-10, -5],
        [10, -5],
        [10, 5],
        [-10, 5],
      ],
      bounds: {
        min: [-10, 0, -5],
        max: [10, 4, 5],
        size: [20, 4, 10],
      },
    }],
    classifiedShapeCount: 1,
    summary: {
      classifiedShapeCount: 1,
      usableShapeCount: 1,
      skippedShapeCount: 0,
      triangleCount: 2,
      vertexCount: 4,
      hullPointCount: 4,
      propagateEligibleShapeCount: 1,
      appCulledShapeCount: 1,
      propagate4SkippedShapeCount: 0,
    },
  };
  const makeRecord = (instanceId, x) => ({
    instanceId,
    assetId: 'test-wall',
    kind: 'building',
    coordinate: {
      modernLocalX: x,
      modernLocalY: 200,
      elevationWorld: 30,
    },
    derivedTransform: {
      scale: 1,
      yawRadians: 0,
    },
    flags: 0,
  });
  const archive = {
    assets: [{
      id: 'test-wall',
      recommendedScale: 0.5,
    }],
    layoutsByZone: {
      299: {
        label: 'synthetic',
        bounds: {
          minX: 0,
          minY: 0,
          maxX: 1000,
          maxY: 1000,
        },
        records: [
          makeRecord('299:near', 100),
          makeRecord('299:window-edge', 124),
          makeRecord('299:outside-window', 131),
        ],
      },
    },
    scatter: { layoutsByZone: {} },
    vegetation: { layoutsByZone: {} },
  };
  const bundle = buildSceneCollisionBundle({
    archive,
    assetTemplates: new Map([['test-wall', template]]),
    zoneIds: ['299'],
  });
  assert.equal(bundle.status, SCENE_COLLISION_CANDIDATE_STATUS);
  assert.equal(bundle.authority, SCENE_COLLISION_AUTHORITY);
  assert.deepEqual(bundle.candidateIndexPolicy, {
    status: SCENE_COLLISION_CANDIDATE_STATUS,
    authority: SCENE_COLLISION_AUTHORITY,
    candidateIndexApplied: true,
    authoritativeBlockingApplied: false,
    spatialQueryHalfExtentClientUnits:
      SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS,
    spatialQueryHalfExtentWorldUnits:
      SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
  });
  assert.equal(
    SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS,
    500,
  );
  assert.equal(SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS, 25);
  assert.equal(bundle.summary.appCulledShapeCount, 1);
  assert.equal(bundle.summary.propagate4SkippedShapeCount, 0);
  assert.equal(bundle.summary.candidateIndexApplied, true);
  assert.equal(bundle.summary.authoritativeBlockingApplied, false);
  assert.equal(bundle.zones['299'].status, SCENE_COLLISION_CANDIDATE_STATUS);
  assert.equal(bundle.zones['299'].authority, SCENE_COLLISION_AUTHORITY);
  assert.equal(bundle.zones['299'].instances.length, 3);
  assert.equal(
    bundle.zones['299'].instances.every(
      (instance) => instance.effectiveScale === 0.5,
    ),
    true,
  );

  const index = buildSceneCollisionIndex(bundle, {
    zoneId: 299,
    cellSize: 64,
  });
  assert.equal(index.status, SCENE_COLLISION_CANDIDATE_STATUS);
  assert.equal(index.authority, SCENE_COLLISION_AUTHORITY);
  assert.equal(index.authoritativeBlockingApplied, false);
  assert.equal(index.candidateIndexApplied, true);
  assert.deepEqual(index.spatialQuery, {
    halfExtentClientUnits: 500,
    halfExtentWorldUnits: 25,
  });
  assert.equal(index.entryCount, 3);
  assert.equal(index.shapeCount, 3);

  const near = querySceneCollisionCandidates(index, {
    x: 100,
    y: 200,
    radius: 2,
  });
  assert.equal(near.status, SCENE_COLLISION_CANDIDATE_STATUS);
  assert.equal(near.authority, SCENE_COLLISION_AUTHORITY);
  assert.equal(near.candidateIndexApplied, true);
  assert.equal(near.authoritativeBlockingApplied, false);
  assert.deepEqual(near.query, {
    x: 100,
    y: 200,
    radius: 2,
    candidateHalfExtentWorldUnits: 25,
  });
  assert.equal(near.candidateEntryCount, 2);
  assert.deepEqual(
    near.candidateEntries.map((entry) => entry.instanceId),
    ['299:near', '299:window-edge'],
  );
  assert.equal(near.candidateShapeCount, 2);
  assert.deepEqual(near.hits, [{
    instanceId: '299:near',
    layer: 'environment',
    kind: 'building',
    assetId: 'test-wall',
    shapeIndex: 0,
    evidenceGrade: 'A',
    triangleCount: 2,
    m_bAppCulled: true,
    m_ePropagate: 2,
    candidateStage: 'spatial-candidate-index',
    candidateSource: 'spatial-candidate-index',
    authority: SCENE_COLLISION_AUTHORITY,
    authoritativeBlocking: false,
  }]);
  assert.deepEqual(
    querySceneCollisionHits(index, { x: 100, y: 200, radius: 2 }),
    near.hits,
  );
  assert.deepEqual(
    findSceneCollisionHit(index, 100, 200, 2),
    near.hits[0],
  );
  assert.equal(collidesWithSceneCollision(index, 100, 200, 2), true);

  const expanded = querySceneCollisionCandidates(index, {
    x: 100,
    y: 200,
    radius: 26,
  });
  assert.equal(expanded.query.candidateHalfExtentWorldUnits, 26);
  assert.equal(expanded.candidateEntryCount, 3);
  assert.equal(expanded.candidateShapeCount, 3);

  const diagnosticOnly = querySceneCollisionCandidates(index, {
    x: 110,
    y: 200,
    radius: 2,
  });
  assert.equal(diagnosticOnly.candidateEntryCount, 3);
  assert.equal(diagnosticOnly.candidateShapeCount, 3);
  assert.deepEqual(diagnosticOnly.hits, []);
  assert.equal(
    collidesWithSceneCollision(index, 110, 200, 2),
    false,
  );
  assert.equal(querySceneCollisionHits(index, {
    x: 104,
    y: 200,
    radius: 2,
  }).length, 1);

  const rotated = transformSceneLocalPointToWorld({
    x: 100,
    y: 200,
    recommendedScale: 1,
    scale: 1,
    yawRadians: Math.PI / 2,
    flags: 0,
  }, [10, 0, 5]);
  assert.ok(Math.abs(rotated[0] - 105) < 1e-6);
  assert.ok(Math.abs(rotated[1]) < 1e-6);
  assert.ok(Math.abs(rotated[2] - 190) < 1e-6);
});
