import assert from 'node:assert/strict';
import test from 'node:test';

import {
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
  OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
  buildOutdoorEnvironmentCameraCollisionBvh,
  resolveOutdoorEnvironmentCameraCollision,
} from '../public/world-renderer.js';

const IDENTITY_MATRIX = Object.freeze([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);
const EPSILON = Math.fround(1e-5);
const FLOAT32_SCRATCH = new Float32Array(1);
const UINT32_SCRATCH = new Uint32Array(FLOAT32_SCRATCH.buffer);

function assertNear(actual, expected, epsilon = 1e-6, label = 'value') {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function nextDownFloat32(value) {
  const rounded = Math.fround(value);
  FLOAT32_SCRATCH[0] = rounded;
  UINT32_SCRATCH[0] += rounded > 0 ? -1 : 1;
  return FLOAT32_SCRATCH[0];
}

function trianglePrimitive({
  positions = [0, 0, 0, 0, 1, 0, 1, 0, 0],
  group = 'e171-triangle',
  doubleSided = false,
  alphaBlend = true,
  stencil = undefined,
} = {}) {
  return {
    group,
    doubleSided,
    alpha: {
      blend: alphaBlend,
      mask: false,
      cutoff: 0,
    },
    ...(stencil === undefined ? {} : { stencil }),
    geometry: {
      positions: Float32Array.from(positions),
      normals: Float32Array.from([
        0, 0, -1,
        0, 0, -1,
        0, 0, -1,
      ]),
      uvs: Float32Array.from([
        0, 0,
        0, 1,
        1, 0,
      ]),
      indices: Uint16Array.from([0, 1, 2]),
    },
  };
}

function instanceFor({
  bvh,
  matrix = IDENTITY_MATRIX,
  instanceId = 'e171-instance',
} = {}) {
  return {
    bvh,
    matrix,
    assetId: 'e171-synthetic',
    instanceId,
    kind: 'building',
    layer: 'environment',
    geometrySource: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_GEOMETRY_SOURCE,
    collisionLayer: OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_LAYER,
  };
}

function collisionFor(primitive, matrix = IDENTITY_MATRIX) {
  const collision = buildOutdoorEnvironmentCameraCollisionBvh({
    primitives: [primitive],
  });
  return {
    collision,
    instance: instanceFor({ bvh: collision.bvh, matrix }),
  };
}

function resolveWithPrimitive(
  primitive,
  target,
  desiredEye,
  matrix = IDENTITY_MATRIX,
) {
  const { collision, instance } = collisionFor(primitive, matrix);
  return {
    collision,
    result: resolveOutdoorEnvironmentCameraCollision({
      target,
      desiredEye,
      instances: [instance],
    }),
  };
}

test('E171 严格单面：正绕序命中、反方向拒绝，doubleSided/stencil 不改变谓词', () => {
  const front = resolveWithPrimitive(
    trianglePrimitive(),
    [0.5, 0.25, -10],
    [0.5, 0.25, 10],
  );
  assert.equal(front.collision.summary.triangleCount, 1);
  assert.equal(front.result.collided, true);
  assertNear(front.result.hitDistance, 10);
  assertNear(front.result.effectiveDistance, 5);
  assert.deepEqual(front.result.hitPoint, [0.5, 0.25, 0]);
  assert.deepEqual(front.result.eye, [0.5, 0.25, -5]);

  const back = resolveWithPrimitive(
    trianglePrimitive({
      doubleSided: true,
      stencil: {
        enabled: true,
        drawMode: 3,
        reference: 7,
      },
    }),
    [0.5, 0.25, 10],
    [0.5, 0.25, -10],
  );
  assert.equal(back.collision.summary.triangleCount, 1);
  assert.equal(back.result.collided, false);
  assert.equal(back.result.tests.hits, 0);
  assert.deepEqual(back.result.eye, [0.5, 0.25, -10]);

  const reversedPrimitive = trianglePrimitive({
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    doubleSided: true,
  });
  const reversedFront = resolveWithPrimitive(
    reversedPrimitive,
    [0.5, 0.25, -10],
    [0.5, 0.25, 10],
  );
  assert.equal(reversedFront.result.collided, false);
  const reversedBack = resolveWithPrimitive(
    reversedPrimitive,
    [0.5, 0.25, 10],
    [0.5, 0.25, -10],
  );
  assert.equal(reversedBack.result.collided, true);
  assertNear(reversedBack.result.hitDistance, 10);
  assertNear(reversedBack.result.effectiveDistance, 5);
});

test('E171 门限：u/v/tNum 与重心和边界精确，NaN 与退化面 fail-closed', () => {
  function resolveAt(x, y, targetZ = -5, eyeZ = 5) {
    return resolveWithPrimitive(
      trianglePrimitive(),
      [x, y, targetZ],
      [x, y, eyeZ],
    ).result;
  }

  assert.equal(resolveAt(EPSILON, 0.25).collided, true);
  assert.equal(resolveAt(nextDownFloat32(EPSILON), 0.25).collided, false);
  assert.equal(resolveAt(0.25, EPSILON).collided, true);
  assert.equal(resolveAt(0.25, nextDownFloat32(EPSILON)).collided, false);
  assert.equal(resolveAt(0.5, 0.5).collided, true);
  assert.equal(resolveAt(0.5, 0.5001).collided, false);
  assert.equal(resolveAt(0.5, 0.25, -EPSILON, 5).collided, true);
  assert.equal(
    resolveAt(0.5, 0.25, -nextDownFloat32(EPSILON), 5).collided,
    false,
  );

  const atDetEpsilon = resolveWithPrimitive(
    trianglePrimitive({
      positions: [0, 0, 0, 0, EPSILON, 0, 1, 0, 0],
    }),
    [1, EPSILON, -5],
    [1, EPSILON, 5],
  );
  assert.equal(atDetEpsilon.collision.summary.triangleCount, 1);
  assert.equal(atDetEpsilon.result.collided, false);

  const belowDetEpsilon = resolveWithPrimitive(
    trianglePrimitive({
      positions: [0, 0, 0, 0, nextDownFloat32(EPSILON), 0, 1, 0, 0],
    }),
    [1, nextDownFloat32(EPSILON), -5],
    [1, nextDownFloat32(EPSILON), 5],
  );
  assert.equal(belowDetEpsilon.collision.summary.triangleCount, 1);
  assert.equal(belowDetEpsilon.result.collided, false);

  const degenerate = resolveWithPrimitive(
    trianglePrimitive({
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0],
    }),
    [0.5, 0.25, -5],
    [0.5, 0.25, 5],
  );
  assert.equal(degenerate.collision.summary.triangleCount, 0);
  assert.equal(degenerate.result.collided, false);

  const mutated = collisionFor(trianglePrimitive());
  mutated.collision.bvh.positions[1] = Number.NaN;
  const nanResult = resolveOutdoorEnvironmentCameraCollision({
    target: [0.5, 0.25, -10],
    desiredEye: [0.5, 0.25, 10],
    instances: [mutated.instance],
  });
  assert.equal(nanResult.collided, false);
  assert.equal(nanResult.tests.hits, 0);
});

test('E171 严格 best：t == 延长距离拒绝，t < 延长距离命中', () => {
  const tiltedPrimitive = trianglePrimitive({
    positions: [
      0, 0, -4.5,
      0, 1, -4.5,
      1, 0, -5.5,
    ],
    group: 'tilted-strict-best',
  });
  const equalBest = resolveWithPrimitive(
    tiltedPrimitive,
    [0.5, 0.25, -20],
    [0.5, 0.25, -10],
  );
  assert.equal(equalBest.collision.summary.triangleCount, 1);
  assert.equal(equalBest.result.collided, false);
  assert.ok(equalBest.result.tests.triangles >= 1);
  assert.equal(equalBest.result.tests.hits, 0);

  const lessThanBest = resolveWithPrimitive(
    tiltedPrimitive,
    [0.5, 0.25, -20],
    [0.5, 0.25, -9],
  );
  assert.equal(lessThanBest.result.collided, true);
  assertNear(lessThanBest.result.hitDistance, 15);
  assertNear(lessThanBest.result.effectiveDistance, 10);
  assert.equal(lessThanBest.result.authoritativeCollision, false);
  assert.equal(lessThanBest.result.completeCollisionGeometry, false);
  assert.equal(lessThanBest.result.collisionLayer, 'presentation-only');
  assert.equal(
    lessThanBest.result.extensionClientUnits,
    OUTDOOR_ENVIRONMENT_CAMERA_COLLISION_EXTENSION_CLIENT_UNITS,
  );
});

test('E171 非单位缩放：局部方向不归一化，命中 t 保持世界距离尺度', () => {
  const scaleMatrix = [
    2, 0, 0, 0,
    0, 2, 0, 0,
    0, 0, 2, 0,
    10, 20, 30, 1,
  ];
  const scaledHit = resolveWithPrimitive(
    trianglePrimitive({
      positions: [
        0, 0, 10,
        0, 1, 10,
        1, 0, 10,
      ],
    }),
    [10.5, 21, 30],
    [10.5, 21, 50],
    scaleMatrix,
  );
  assert.equal(scaledHit.result.collided, true);
  assertNear(scaledHit.result.hitDistance, 20);
  assertNear(scaledHit.result.effectiveDistance, 15);
  assert.deepEqual(scaledHit.result.hitPoint, [10.5, 21, 50]);
  assert.deepEqual(scaledHit.result.eye, [10.5, 21, 45]);

  const scaledEqualBest = resolveWithPrimitive(
    trianglePrimitive({
      positions: [
        0, 0, 12.5,
        0, 1, 12.5,
        1, 0, 12.5,
      ],
    }),
    [10.5, 21, 30],
    [10.5, 21, 50],
    scaleMatrix,
  );
  assert.equal(scaledEqualBest.result.collided, false);
  assert.equal(scaledEqualBest.result.tests.hits, 0);
});

test('E171 反射矩阵：逆线性补偿绕序并保留非单位局部方向', () => {
  const reflectionMatrix = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, -2, 0,
    0, 0, 0, 1,
  ];
  const reflectedHit = resolveWithPrimitive(
    trianglePrimitive(),
    [0.5, 0.25, 10],
    [0.5, 0.25, 0],
    reflectionMatrix,
  );
  assert.equal(reflectedHit.result.collided, true);
  assertNear(reflectedHit.result.hitDistance, 10);
  assertNear(reflectedHit.result.effectiveDistance, 5);
  assert.deepEqual(reflectedHit.result.hitPoint, [0.5, 0.25, 0]);
  assert.deepEqual(reflectedHit.result.eye, [0.5, 0.25, 5]);

  const reflectedEqualBest = resolveWithPrimitive(
    trianglePrimitive({
      positions: [
        0, 0, 2.5,
        0, 1, 2.5,
        1, 0, 2.5,
      ],
    }),
    [0.5, 0.25, 10],
    [0.5, 0.25, 0],
    reflectionMatrix,
  );
  assert.equal(reflectedEqualBest.result.collided, false);
  assert.equal(reflectedEqualBest.result.tests.hits, 0);
});
