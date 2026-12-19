import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { cameraOrbitOffset } from '../public/camera-math.js';
import { decodeCharacterModelPackage } from '../public/character-mesh-format.js';
import {
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS,
  buildEnvironmentModelMatrix,
  buildOutdoorEnvironmentCameraCollisionBvh,
  isOutdoorEnvironmentCameraCollisionPrimitive,
  resolveOutdoorEnvironmentCameraCollision,
} from '../public/world-renderer.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const IDENTITY_MATRIX = Object.freeze([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);

function assertNear(actual, expected, epsilon = 1e-6, label = 'value') {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function trianglePrimitive({
  z = 10,
  xMinimum = -10,
  yMinimum = -10,
  reverseWinding = false,
  doubleSided = false,
  alphaBlend = false,
  propagate = 0,
  flags = 0,
  collision = undefined,
  nocollision = false,
} = {}) {
  const positions = reverseWinding
    ? [
      xMinimum, yMinimum, z,
      xMinimum + 30, yMinimum, z,
      xMinimum, yMinimum + 30, z,
    ]
    : [
      xMinimum, yMinimum, z,
      xMinimum, yMinimum + 30, z,
      xMinimum + 30, yMinimum, z,
    ];
  const normalZ = reverseWinding ? 1 : -1;
  return {
    group: `triangle-${z}${reverseWinding ? '-reversed' : ''}`,
    doubleSided,
    alpha: {
      blend: alphaBlend,
      mask: false,
      cutoff: 0,
    },
    propagate,
    flags,
    ...(collision === undefined ? {} : { collision }),
    ...(nocollision ? { nocollision: true } : {}),
    geometry: {
      positions: Float32Array.from(positions),
      normals: Float32Array.from([
        0, 0, normalZ,
        0, 0, normalZ,
        0, 0, normalZ,
      ]),
      uvs: Float32Array.from([
        0, 0,
        1, 0,
        0, 1,
      ]),
      indices: Uint16Array.from([0, 1, 2]),
    },
  };
}

function instanceFor({
  bvh,
  matrix = IDENTITY_MATRIX,
  assetId = 'synthetic-obstacle',
  instanceId = 'synthetic-instance',
  layer = 'environment',
} = {}) {
  return {
    bvh,
    matrix,
    assetId,
    instanceId,
    kind: 'building',
    layer,
    geometrySource: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
    collisionLayer: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
  };
}

function loadRealBridge(assetId) {
  const world = WORLDS.get('299');
  const record = world.environmentScene.records.find(
    (entry) => entry.assetId === assetId,
  );
  assert.ok(record, `${assetId} 实例必须存在`);
  const modelPackage = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-environment-assets',
      'meshes',
      `${assetId}.json`,
    ),
    'utf8',
  ));
  const decoded = decodeCharacterModelPackage(modelPackage);
  const collision = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: decoded.lods[0].primitives,
  });
  const { matrix } = buildEnvironmentModelMatrix(record, {
    elevation: record.elevationWorld,
    bounds: modelPackage.bounds,
    recommendedScale: modelPackage.recommendedScale,
    anchorToTerrain: false,
  });
  return {
    assetId,
    record,
    modelPackage,
    decoded,
    collision,
    matrix,
    instance: instanceFor({
      bvh: collision.bvh,
      matrix,
      assetId,
      instanceId: record.instanceId,
    }),
  };
}

function worldBoundsForPackage(decoded, matrix) {
  const minimum = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const maximum = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  for (const primitive of decoded.lods[0].primitives) {
    const positions = primitive.geometry.positions;
    for (let index = 0; index < positions.length; index += 3) {
      const x = positions[index];
      const y = positions[index + 1];
      const z = positions[index + 2];
      const worldX = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
      const worldY = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
      const worldZ = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
      minimum[0] = Math.min(minimum[0], worldX);
      minimum[1] = Math.min(minimum[1], worldY);
      minimum[2] = Math.min(minimum[2], worldZ);
      maximum[0] = Math.max(maximum[0], worldX);
      maximum[1] = Math.max(maximum[1], worldY);
      maximum[2] = Math.max(maximum[2], worldZ);
    }
  }
  return { minimum, maximum };
}

function pointInsideBounds(point, bounds) {
  return point.every(
    (value, axis) => (
      value >= bounds.minimum[axis] && value <= bounds.maximum[axis]
    ),
  );
}

test('室外相机碰撞遵守 100 client units 延长、安全边距和无最小距离夹紧', () => {
  assert.equal(
    OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
    100,
  );
  assert.equal(
    OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_QUERY_HALF_EXTENT_CLIENT_UNITS,
    500,
  );
  const bvh = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [trianglePrimitive({ z: 7 })],
  });
  const hit = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 10],
    instances: [instanceFor({ bvh: bvh.bvh })],
  });
  assert.equal(hit.active, true);
  assert.equal(hit.collided, true);
  assert.equal(hit.collisionMode, 'extended-ray-shortened');
  assert.equal(hit.authoritativeCollision, false);
  assert.equal(hit.completeCollisionGeometry, false);
  assert.equal(hit.collisionLayer, 'presentation-only');
  assert.equal(hit.geometrySource, 'render-visible-triangles-fallback');
  assert.equal(hit.extensionClientUnits, 100);
  assert.equal(hit.extensionDistance, 5);
  assert.equal(hit.safetyMargin, 5);
  assert.equal(hit.requestedDistance, 10);
  assert.equal(hit.extendedDistance, 15);
  assert.equal(hit.hitDistance, 7);
  assert.equal(hit.hitDistanceFromEye, -3);
  assert.equal(hit.effectiveDistance, 2);
  assert.equal(hit.distance, 2);
  assert.equal(hit.resolvedFraction, 0.2);
  assert.deepEqual(hit.hitPoint, [0, 0, 7]);
  assert.deepEqual(hit.eye, [0, 0, 2]);
  assert.deepEqual(hit.extendedEye, [0, 0, 15]);
  assert.deepEqual(hit.queryWindow, {
    center: [0, 15],
    halfExtent: 25,
    clientUnits: 500,
  });
  assert.equal(hit.hitAssetId, 'synthetic-obstacle');
  assert.equal(hit.hitInstanceId, 'synthetic-instance');
  assert.equal(hit.hitLayer, 'environment');
  assert.equal(hit.hitGroup, 'triangle-7');
  assert.equal(hit.tests.rays, 1);
  assert.equal(hit.tests.hits, 1);
  assert.ok(hit.tests.nodes >= 1);
  assert.ok(hit.tests.triangles >= 1);

  const negative = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 10],
    instances: [instanceFor({
      bvh: buildOutdoorEnvironmentCameraCollisionBvh({
        primitives: [trianglePrimitive({ z: 3 })],
      }).bvh,
    })],
  });
  assert.equal(negative.collided, true);
  assert.equal(negative.hitDistance, 3);
  assert.equal(negative.effectiveDistance, -2);
  assert.deepEqual(negative.eye, [0, 0, -2]);

  const nearMargin = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 10],
    instances: [instanceFor({
      bvh: buildOutdoorEnvironmentCameraCollisionBvh({
        primitives: [trianglePrimitive({ z: 12 })],
      }).bvh,
    })],
  });
  assert.equal(nearMargin.collided, true);
  assert.equal(nearMargin.hitDistance, 12);
  assert.equal(nearMargin.effectiveDistance, 7);
  assert.deepEqual(nearMargin.eye, [0, 0, 7]);

  const beyondExtendedRay = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 10],
    instances: [instanceFor({
      bvh: buildOutdoorEnvironmentCameraCollisionBvh({
        primitives: [trianglePrimitive({ z: 16 })],
      }).bvh,
    })],
  });
  assert.equal(beyondExtendedRay.collided, false);
  assert.equal(beyondExtendedRay.effectiveDistance, 10);
  assert.deepEqual(beyondExtendedRay.eye, [0, 0, 10]);
});

test('propagate=4、nocollision 与 collision=false 不参与命中，app-culled 位不误剔除', () => {
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    propagate: 4,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    flags: 0x08,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    flags: 0x09,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    nocollision: true,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    effectivePropagate: 4,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    m_ePropagate: 4,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    nocollisionMarker: true,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    collision: false,
  }), false);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    flags: 1,
  }), true);
  assert.equal(isOutdoorEnvironmentCameraCollisionPrimitive({
    propagate: 2,
    flags: 1,
  }), true);

  const collision = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [
      trianglePrimitive({ z: 4, propagate: 4 }),
      trianglePrimitive({ z: 5, flags: 0x08 }),
      trianglePrimitive({ z: 6, collision: false }),
      trianglePrimitive({ z: 7, nocollision: true }),
      trianglePrimitive({ z: 9, flags: 1 }),
    ],
  });
  assert.equal(collision.sourcePrimitiveCount, 5);
  assert.equal(collision.collisionCandidatePrimitiveCount, 1);
  assert.equal(collision.propagate4SkippedPrimitiveCount, 4);
  assert.equal(collision.summary.triangleCount, 1);
  const hit = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 12],
    instances: [instanceFor({ bvh: collision.bvh })],
  });
  assert.equal(hit.collided, true);
  assert.equal(hit.hitDistance, 9);
  assert.equal(hit.effectiveDistance, 4);
});

test('室外相机求交严格单面、忽略 doubleSided 并包含透明 primitive', () => {
  const collision = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [trianglePrimitive({
      z: 10,
      doubleSided: true,
      alphaBlend: true,
    })],
  });
  assert.equal(collision.summary.includeTransparent, true);
  assert.equal(collision.summary.triangleCount, 1);
  const front = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 20],
    instances: [instanceFor({ bvh: collision.bvh })],
  });
  assert.equal(front.collided, true);
  assert.equal(front.hitDistance, 10);
  assert.equal(front.effectiveDistance, 5);
  assert.deepEqual(front.eye, [0, 0, 5]);

  const back = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 20],
    desiredEye: [0, 0, 0],
    instances: [instanceFor({ bvh: collision.bvh })],
  });
  assert.equal(back.collided, false);
  assert.equal(back.effectiveDistance, 20);
  assert.deepEqual(back.eye, [0, 0, 0]);

  const doubleSidedDisabled = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [trianglePrimitive({
      z: 10,
      doubleSided: false,
      alphaBlend: true,
    })],
  });
  const metadataIndependent = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 20],
    instances: [instanceFor({ bvh: doubleSidedDisabled.bvh })],
  });
  assert.equal(metadataIndependent.collided, true);
  assert.equal(metadataIndependent.hitDistance, 10);
  assert.equal(metadataIndependent.hitGroup, 'triangle-10');

  const reversed = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [trianglePrimitive({
      z: 10,
      reverseWinding: true,
      alphaBlend: true,
    })],
  });
  const reversedFront = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 0],
    desiredEye: [0, 0, 20],
    instances: [instanceFor({ bvh: reversed.bvh })],
  });
  assert.equal(reversedFront.collided, false);
  const reversedBack = resolveOutdoorEnvironmentCameraCollision({
    target: [0, 0, 20],
    desiredEye: [0, 0, 0],
    instances: [instanceFor({ bvh: reversed.bvh })],
  });
  assert.equal(reversedBack.collided, true);
  assert.equal(reversedBack.hitDistance, 10);
  assert.equal(reversedBack.effectiveDistance, 5);
  assert.deepEqual(reversedBack.eye, [0, 0, 15]);
});

test('实例矩阵的平移与非单位缩放按世界距离换算命中', () => {
  const collision = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [trianglePrimitive({ z: 5 })],
  });
  const matrix = [
    2, 0, 0, 0,
    0, 2, 0, 0,
    0, 0, 2, 0,
    10, 20, 30, 1,
  ];
  const result = resolveOutdoorEnvironmentCameraCollision({
    target: [10, 20, 30],
    desiredEye: [10, 20, 50],
    instances: [instanceFor({ bvh: collision.bvh, matrix })],
  });
  assert.equal(result.collided, true);
  assertNear(result.hitDistance, 10);
  assertNear(result.effectiveDistance, 5);
  assertNear(result.eye[2], 35);
  assertNear(result.hitPoint[2], 40);
});

test('W029 主射线不因 AABB 假命中，titanbridge01/02 真实网格可命中', () => {
  const bridgeOne = loadRealBridge('building-es-titanbridge01');
  const bridgeTwo = loadRealBridge('building-es-titanbridge02');
  assert.equal(bridgeOne.modelPackage.summary.sourceShapes, 200);
  assert.equal(bridgeOne.modelPackage.summary.outputShapes, 24);
  assert.equal(bridgeOne.collision.sourcePrimitiveCount, 24);
  assert.equal(bridgeOne.collision.summary.triangleCount, 1266);
  assert.equal(bridgeOne.collision.authoritativeCollision, false);
  assert.equal(
    bridgeOne.collision.geometrySource,
    'render-visible-triangles-fallback',
  );
  assert.equal(bridgeTwo.modelPackage.summary.outputShapes, 37);
  assert.equal(bridgeTwo.collision.summary.triangleCount, 1100);

  const bridgeOneBounds = worldBoundsForPackage(
    bridgeOne.decoded,
    bridgeOne.matrix,
  );
  const w029Target = [19046.45, 402.4, 7590.45];
  const w029Eye = [19067.2857, 409.1374, 7564.4407];
  assert.equal(pointInsideBounds(w029Target, bridgeOneBounds), true);
  const w029Result = resolveOutdoorEnvironmentCameraCollision({
    target: w029Target,
    desiredEye: w029Eye,
    instances: [bridgeOne.instance, bridgeTwo.instance],
  });
  assert.equal(w029Result.collided, false);
  assert.equal(w029Result.effectiveDistance, w029Result.requestedDistance);
  assert.deepEqual(w029Result.eye, w029Eye);
  assert.equal(w029Result.tests.rays, 2);

  const bridgeOneOffset = cameraOrbitOffset(0, 0.19948, 34, 0);
  const bridgeOneEye = w029Target.map(
    (value, axis) => value + bridgeOneOffset[axis],
  );
  const bridgeOneHit = resolveOutdoorEnvironmentCameraCollision({
    target: w029Target,
    desiredEye: bridgeOneEye,
    instances: [bridgeOne.instance],
  });
  assert.equal(bridgeOneHit.collided, true);
  assert.equal(bridgeOneHit.hitAssetId, 'building-es-titanbridge01');
  assert.equal(bridgeOneHit.hitInstanceId, '299:z201:47');
  assertNear(bridgeOneHit.hitDistance, 35.63700481215172, 1e-5);
  assertNear(bridgeOneHit.effectiveDistance, 30.63700481215172, 1e-5);

  const bridgeTwoTarget = [
    bridgeTwo.record.x,
    402.4,
    bridgeTwo.record.y,
  ];
  const bridgeTwoOffset = cameraOrbitOffset(Math.PI / 3, 0.19948, 34, 0);
  const bridgeTwoEye = bridgeTwoTarget.map(
    (value, axis) => value + bridgeTwoOffset[axis],
  );
  const bridgeTwoHit = resolveOutdoorEnvironmentCameraCollision({
    target: bridgeTwoTarget,
    desiredEye: bridgeTwoEye,
    instances: [bridgeTwo.instance],
  });
  assert.equal(bridgeTwoHit.collided, true);
  assert.equal(bridgeTwoHit.hitAssetId, 'building-es-titanbridge02');
  assert.equal(bridgeTwoHit.hitInstanceId, '299:z201:48');
  assertNear(bridgeTwoHit.hitDistance, 26.267653213216704, 1e-3);
  assertNear(bridgeTwoHit.effectiveDistance, 21.267653213216704, 1e-3);
});

test('室外相机遮挡已接入 updateCamera 并暴露诊断且不改变室内分支', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(source, /cameraOrbitOffset\(/);
  assert.match(source, /collectOutdoorEnvironmentCameraCollisionInstances\(/);
  assert.match(source, /resolveOutdoorEnvironmentCameraCollision\(\{/);
  assert.match(source, /lastOutdoorCameraOcclusion = outdoorOcclusion/);
  assert.match(source, /outdoorOcclusion,/);
  assert.match(source, /environmentCameraBvhCache = new WeakMap\(\)/);
  assert.match(source, /interior-scene-active/);
  assert.doesNotMatch(source, /cullMode:\s*'none'/);
  assert.match(
    source,
    /OUTDOOR_ENVIRONMENT_CAMERA_TRIANGLE_EPSILON = Math\.fround\(1e-5\)/,
  );
  assert.match(source, /worldToLocalOutdoorCameraDirection\(/);
});
