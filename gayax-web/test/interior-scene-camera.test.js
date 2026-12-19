import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WORLDS } from '../src/worlds.js';
import {
  buildInteriorSceneCameraBvh,
  interiorSceneCameraBvhSummary,
  raycastInteriorSceneCameraBvh,
  resolveInteriorSceneCameraOrbit,
} from '../public/interior-scene-camera.js';
import { decodeCharacterModelPackage } from '../public/character-mesh-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDENTITY_MATRIX = [
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
];

function singleTriangleBvh({
  points = [
    -10, -10, 100,
    10, -10, 100,
    -10, 10, 100,
  ],
  doubleSided = false,
  group = 'wall',
} = {}) {
  return buildInteriorSceneCameraBvh({
    primitives: [{
      group,
      doubleSided,
      alpha: { blend: false },
      geometry: {
        positions: Float32Array.from(points),
        indices: Uint16Array.from([0, 1, 2]),
      },
    }],
    matrix: IDENTITY_MATRIX,
  });
}

test('室内相机 BVH 正确执行正反面剔除、双面、距离范围与非法参数校验', () => {
  const bvh = singleTriangleBvh({
    points: [
      -10, -10, 10,
      10, -10, 10,
      -10, 10, 10,
    ],
  });
  assert.equal(bvh.schemaVersion, 1);
  assert.equal(bvh.triangleCount, 1);
  assert.equal(bvh.nodeCount, 1);
  assert.equal(bvh.leafCount, 1);
  assert.equal(bvh.maximumDepth, 0);

  const fromFront = raycastInteriorSceneCameraBvh(
    bvh,
    [0, 0, 20],
    [0, 0, 0],
    { cullMode: 'back' },
  );
  assert.equal(fromFront.hit, true);
  assert.equal(fromFront.distance, 10);
  assert.equal(fromFront.fraction, 0.5);
  assert.deepEqual(fromFront.point, [0, 0, 10]);
  assert.equal(fromFront.group, 'wall');
  assert.equal(fromFront.doubleSided, false);

  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      cullMode: 'front',
    }).hit,
    false,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      cullMode: 'none',
    }).hit,
    true,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 0], [0, 0, 20], {
      cullMode: 'front',
    }).hit,
    true,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 0], [0, 0, 20], {
      cullMode: 'back',
    }).hit,
    false,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      minimumDistance: 10,
    }).hit,
    false,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      maximumDistance: 9,
    }).hit,
    false,
  );
  assert.equal(
    raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      maximumDistance: 11,
    }).hit,
    true,
  );

  const doubleSided = singleTriangleBvh({
    points: [
      -10, -10, 10,
      10, -10, 10,
      -10, 10, 10,
    ],
    doubleSided: true,
  });
  for (const cullMode of ['back', 'front', 'none']) {
    assert.equal(
      raycastInteriorSceneCameraBvh(doubleSided, [0, 0, 20], [0, 0, 0], {
        cullMode,
      }).hit,
      true,
    );
  }
  assert.throws(
    () => raycastInteriorSceneCameraBvh(bvh, [0, 0, 20], [0, 0, 0], {
      cullMode: 'both',
    }),
    /剔除模式/,
  );
  assert.throws(
    () => raycastInteriorSceneCameraBvh({ schemaVersion: 99 }, [0, 0, 0], [1, 0, 0]),
    /无效的室内场景相机 BVH/,
  );
});

test('室内相机轨道解算遵守安全边距、最小距离和未碰撞路径', () => {
  const bvh = singleTriangleBvh();
  const target = [0, 0, 0];
  const hit = resolveInteriorSceneCameraOrbit({
    bvh,
    target,
    yaw: 0,
    pitch: 0,
    distance: 200,
    heightOffset: 0,
    safetyMargin: 24,
    minimumDistance: 3,
  });
  assert.equal(hit.collided, true);
  assert.equal(hit.collisionMode, 'orbit-shortened');
  assert.equal(hit.hitDistance, 100);
  assert.equal(hit.hitGroup, 'wall');
  assert.equal(hit.requestedDistance, 200);
  assert.ok(Math.abs(hit.resolvedFraction - hit.distance / 200) < 1e-9);
  assert.ok(hit.distance >= 74 && hit.distance <= 79);
  assert.ok(hit.eye[2] >= 74 && hit.eye[2] <= 79);
  assert.equal(hit.comfortable, false);
  assert.ok(hit.tests.rays > 1);
  assert.ok(hit.tests.nodes >= 1);
  assert.ok(hit.tests.triangles >= 1);

  const tightMargin = resolveInteriorSceneCameraOrbit({
    bvh,
    target,
    yaw: 0,
    pitch: 0,
    distance: 200,
    heightOffset: 0,
    safetyMargin: 100,
    minimumDistance: 3,
  });
  assert.equal(tightMargin.collided, true);
  assert.ok(Math.abs(tightMargin.distance - 3) < 1e-9);
  assert.ok(tightMargin.eye[2] >= 3 && tightMargin.eye[2] <= 3.2);

  const clear = resolveInteriorSceneCameraOrbit({
    bvh: singleTriangleBvh({
      points: [
        -10, -10, 300,
        10, -10, 300,
        -10, 10, 300,
      ],
    }),
    target,
    yaw: 0,
    pitch: 0,
    distance: 200,
    heightOffset: 0,
    safetyMargin: 24,
    minimumDistance: 3,
  });
  assert.equal(clear.collided, false);
  assert.equal(clear.collisionMode, 'none');
  assert.equal(clear.distance, 200);
  assert.equal(clear.resolvedFraction, 1);
  assert.equal(clear.comfortable, true);
  assert.ok(Math.abs(clear.eye[0]) < 1e-9);
  assert.ok(Math.abs(clear.eye[1]) < 1e-9);
  assert.ok(Math.abs(clear.eye[2] - 200) < 1e-9);
  assert.deepEqual(clear.hitPoint, null);
});

test('九主场景与两别名真实归档 BVH 的相机遮挡解算与呈现层诊断保持一致', () => {
  const expected = {
    120: {
      mode: 'orbit-shortened',
      heightOffset: 236,
      group: 'z120_07',
      triangles: 19025,
      sources: 19025,
      nodes: 8191,
      eyeMin: 300,
      eyeMax: 360,
      elevationMax: 60,
    },
    121: {
      mode: 'none',
      heightOffset: 236,
      group: null,
      triangles: 112071,
      sources: 112071,
      nodes: 32767,
      eyeMin: 750,
      eyeMax: 775,
      elevationMax: 31,
    },
    131: {
      mode: 'none',
      heightOffset: 236,
      group: null,
      triangles: 221089,
      sources: 221111,
      nodes: 65535,
      eyeMin: 760,
      eyeMax: 765,
      elevationMax: 30,
    },
    220: {
      mode: 'none',
      heightOffset: 236,
      group: null,
      triangles: 66479,
      sources: 180133,
      nodes: 18269,
      eyeMin: 750,
      eyeMax: 775,
      elevationMax: 31,
    },
    221: {
      mode: 'none',
      heightOffset: 236,
      group: null,
      triangles: 35662,
      sources: 35662,
      nodes: 13979,
      eyeMin: 750,
      eyeMax: 775,
      elevationMax: 31,
    },
    222: {
      mode: 'adaptive-height',
      heightOffset: 100,
      group: 'z222_01',
      triangles: 11059,
      sources: 11059,
      nodes: 4095,
      eyeMin: 150,
      eyeMax: 155,
      elevationMax: 55,
    },
    320: {
      mode: 'adaptive-height',
      heightOffset: 0,
      group: 'z320_00',
      triangles: 45279,
      sources: 45279,
      nodes: 16383,
      eyeMin: 130,
      eyeMax: 145,
      elevationMax: 13,
    },
    321: {
      mode: 'none',
      heightOffset: 236,
      group: null,
      triangles: 36090,
      sources: 36090,
      nodes: 14835,
      eyeMin: 750,
      eyeMax: 775,
      elevationMax: 31,
    },
    520: {
      mode: 'adaptive-height',
      heightOffset: 125,
      group: 'z520_00',
      triangles: 11480,
      sources: 11480,
      nodes: 4095,
      eyeMin: 135,
      eyeMax: 140,
      elevationMax: 75,
    },
  };

  for (const [zoneId, spec] of Object.entries(expected)) {
    const world = WORLDS.get(zoneId);
    const raw = JSON.parse(
      fs.readFileSync(
        path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', `z${zoneId}.json`),
        'utf8',
      ),
    );
    const decoded = decodeCharacterModelPackage(raw);
    const bvh = buildInteriorSceneCameraBvh({
      primitives: decoded.lods[0].primitives,
      matrix: world.interiorScene.transform.matrix,
    });
    const summary = interiorSceneCameraBvhSummary(bvh);
    assert.equal(summary.triangleCount, spec.triangles, `${zoneId} BVH 三角形数`);
    assert.equal(summary.sourceTriangleCount, spec.sources, `${zoneId} 源三角形数`);
    assert.equal(summary.nodeCount, spec.nodes, `${zoneId} BVH 节点数`);
    assert.equal(summary.includeTransparent, false);

    const result = resolveInteriorSceneCameraOrbit({
      bvh,
      target: [world.spawn.x, 112, world.spawn.y],
      yaw: 0,
      pitch: 0.19948,
      distance: 680,
      heightOffset: 236,
      safetyMargin: 24,
      minimumDistance: 3,
    });
    assert.equal(result.collisionMode, spec.mode, `${zoneId} 模式`);
    assert.equal(result.collided, spec.mode !== 'none', `${zoneId} 命中标记`);
    assert.equal(result.heightOffset, spec.heightOffset, `${zoneId} 高度偏移`);
    assert.equal(result.hitGroup, spec.group, `${zoneId} 命中组`);
    assert.equal(result.safetyMargin, 24);
    assert.equal(result.minimumDistance, 3);
    assert.equal(result.comfortable, true, `${zoneId} 镜头舒适度`);
    assert.ok(
      result.effectiveEyeDistance >= spec.eyeMin
      && result.effectiveEyeDistance <= spec.eyeMax,
      `${zoneId} 眼距 ${result.effectiveEyeDistance}`,
    );
    assert.ok(result.elevationDegrees <= spec.elevationMax);
    assert.ok(result.effectiveEyeDistance >= 120);
    assert.ok(result.horizontalDistance >= 16);
    if (result.collided) {
      assert.ok(Array.isArray(result.hitPoint) && result.hitPoint.length === 3);
      assert.ok(result.resolvedFraction > 0 && result.resolvedFraction <= 1);
      assert.ok(result.distance <= result.requestedDistance);
    }
  }
  for (const aliasZoneId of ['122', '322']) {
    const aliasWorld = WORLDS.get(aliasZoneId);
    const sharedWorld = WORLDS.get('222');
    assert.equal(aliasWorld.interiorScene.modelId, 'z222');
    assert.equal(aliasWorld.interiorScene.assetZoneId, '222');
    assert.equal(aliasWorld.interiorScene.logicalZoneId, aliasZoneId);
    assert.deepEqual(
      aliasWorld.interiorScene.transform.matrix,
      sharedWorld.interiorScene.transform.matrix,
    );
    const raw = JSON.parse(
      fs.readFileSync(
        path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', 'z222.json'),
        'utf8',
      ),
    );
    const decoded = decodeCharacterModelPackage(raw);
    const bvh = buildInteriorSceneCameraBvh({
      primitives: decoded.lods[0].primitives,
      matrix: aliasWorld.interiorScene.transform.matrix,
    });
    const result = resolveInteriorSceneCameraOrbit({
      bvh,
      target: [aliasWorld.spawn.x, 112, aliasWorld.spawn.y],
      yaw: 0,
      pitch: 0.19948,
      distance: 680,
      heightOffset: 236,
      safetyMargin: 24,
      minimumDistance: 3,
    });
    assert.equal(result.collisionMode, 'adaptive-height');
    assert.equal(result.heightOffset, 100);
    assert.equal(result.hitGroup, 'z222_01');
    assert.ok(result.comfortable);
  }
});

test('世界渲染器把室内遮挡限制在表现层并避免近距自身模型遮挡', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(rendererScript, /INTERIOR_SCENE_SELF_HIDE_DISTANCE = 11/);
  assert.match(rendererScript, /selfHiddenForCamera/);
  assert.match(
    rendererScript,
    /function activeInteriorCameraOcclusion[\s\S]*?authoritativeCollision: false,\s*collisionLayer: 'presentation-only'/,
  );
  assert.match(rendererScript, /resolveInteriorSceneCameraOrbit\(\{/);
  assert.match(
    rendererScript,
    /if \(occlusion\.collided && occlusion\.distance <= collision\.distance\) \{\s*eye = occlusion\.eye;\s*effectiveDistance = occlusion\.distance;/,
  );
  assert.match(
    rendererScript,
    /gl\.disable\(gl\.CULL_FACE\);\s*drawCharacterModelPass\(\s*modelEntries,\s*false,/,
    '室内场景反射矩阵会翻转绕序，模型 pass 不应因背面剔除丢失地面与墙面',
  );
  assert.doesNotMatch(
    rendererScript,
    /gl\.enable\(gl\.CULL_FACE\)/,
    '角色与室内模型均采用关闭背面剔除的兼容绘制',
  );
});
