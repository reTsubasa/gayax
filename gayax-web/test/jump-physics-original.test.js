import assert from 'node:assert/strict';
import test from 'node:test';

import {
  JUMP_PHYSICS_DEFAULTS,
  JUMP_PHYSICS_RATING_SOURCE,
  JUMP_PHYSICS_SOURCE,
  ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT,
  ORIGINAL_CLIENT_TO_WORLD_SCALE,
  ORIGINAL_JUMP_GRAVITY,
  ORIGINAL_JUMP_INITIAL_SPEED_AT_100,
  ORIGINAL_JUMP_RATING_DEFAULT,
  WORLD_JUMP_GRAVITY,
  WORLD_JUMP_INITIAL_SPEED_AT_100,
  clientUnitsToWorldUnits,
  initializeJumpState,
  jumpInitialSpeedForEntity,
  jumpInitialSpeedForRating,
  normalizeJumpRating,
  originalJumpInitialSpeedForRating,
  resolveJumpPhysics,
  resolveJumpPhysicsForEntity,
  resolveJumpRating,
  startJumpState,
  stepJumpState,
} from '../src/jump-physics.js';
import {
  beginJumpPrediction,
  createJumpPredictionState,
  stepJumpPrediction,
} from '../public/jump-prediction.js';

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test('A 级跳跃公式经 20:1 世界缩放后接入 Web 常量', () => {
  assert.equal(JUMP_PHYSICS_SOURCE, 'original-client-rr-w006d');
  assert.equal(JUMP_PHYSICS_RATING_SOURCE, 'effectiveMoveSpeed (original spawn+0xfc, default 100)');
  assert.equal(ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(ORIGINAL_CLIENT_TO_WORLD_SCALE, 0.05);
  assert.equal(ORIGINAL_JUMP_INITIAL_SPEED_AT_100, 500);
  assert.equal(ORIGINAL_JUMP_GRAVITY, 980);
  assert.equal(WORLD_JUMP_INITIAL_SPEED_AT_100, 25);
  assert.equal(WORLD_JUMP_GRAVITY, 49);
  assert.equal(JUMP_PHYSICS_DEFAULTS.initialSpeed, 25);
  assert.equal(JUMP_PHYSICS_DEFAULTS.gravity, 49);

  for (const rating of [10, 20, 50, 100]) {
    const expectedClientSpeed = 500 * (rating * 0.01) ** 0.25;
    near(originalJumpInitialSpeedForRating(rating), expectedClientSpeed);
    near(clientUnitsToWorldUnits(expectedClientSpeed), expectedClientSpeed / 20);
    near(
      jumpInitialSpeedForRating(rating, resolveJumpPhysics({})),
      expectedClientSpeed / 20,
    );
  }

  const physics = resolveJumpPhysics({});
  near(physics.initialSpeed ** 2 / (2 * physics.gravity), 625 / 98);
  near(2 * physics.initialSpeed / physics.gravity, 50 / 49);
});

test('跳跃评速优先映射 effectiveMoveSpeed 并处理缺失、非法和 uint16 边界', () => {
  assert.equal(resolveJumpRating({
    effectiveMoveSpeed: 120,
    rawModSpeed: 200,
  }), 120);
  assert.equal(resolveJumpRating({
    effectiveMoveSpeed: 0,
    rawModSpeed: 200,
  }), ORIGINAL_JUMP_RATING_DEFAULT);
  assert.equal(resolveJumpRating({ rawModSpeed: 75.9 }), 75);
  assert.equal(resolveJumpRating({ baseRunSpeed: 100 }), 100);
  assert.equal(resolveJumpRating({ moveSpeed: 10 }), 100);
  assert.equal(resolveJumpRating(null), 100);
  assert.equal(normalizeJumpRating(undefined), 100);
  assert.equal(normalizeJumpRating(-20), 100);
  assert.equal(normalizeJumpRating(0), 100);
  assert.equal(normalizeJumpRating(70_000), 65_535);
  assert.equal(normalizeJumpRating(90.7), 90);
});

test('实体起跳状态使用实际移动速度档并支持显式物理覆盖', () => {
  const entity = {
    x: 10,
    y: 20,
    effectiveMoveSpeed: 20,
  };
  const world = { terrain: null };
  const basePhysics = resolveJumpPhysics({});
  const resolved = resolveJumpPhysicsForEntity(entity, basePhysics);
  const expectedSpeed = 25 * (20 / 100) ** 0.25;

  assert.equal(resolved.rating, 20);
  assert.equal(resolved.ratingSource, JUMP_PHYSICS_RATING_SOURCE);
  assert.equal(resolved.clientUnitsPerWorldUnit, 20);
  assert.equal(resolved.originalInitialSpeed, 500);
  assert.equal(resolved.originalGravity, 980);
  near(resolved.initialSpeed, expectedSpeed);

  initializeJumpState(entity, world, basePhysics);
  assert.equal(entity.jumpRating, 20);
  startJumpState(entity, world, 1, basePhysics);
  assert.equal(entity.jumpRating, 20);
  near(entity.vz, expectedSpeed);

  const overridden = resolveJumpPhysics({
    jumpInitialSpeed: 6,
    jumpGravity: 20,
  });
  near(
    jumpInitialSpeedForEntity({ effectiveMoveSpeed: 50 }, overridden),
    6 * (50 / 100) ** 0.25,
  );
  assert.equal(overridden.gravity, 20);
});

test('不同固定步长均精确积分原版加速度且不随帧率漂移', () => {
  const world = { terrain: null };
  const physics = resolveJumpPhysics({});
  const rating = 50;
  const initialSpeed = jumpInitialSpeedForRating(rating, physics);
  const gravity = physics.gravity;

  for (const dt of [0.05, 1 / 60, 1 / 120, 1 / 240]) {
    const entity = {
      x: 0,
      y: 0,
      effectiveMoveSpeed: rating,
    };
    initializeJumpState(entity, world, physics);
    startJumpState(entity, world, 1, physics);
    const steps = Math.round(0.5 / dt);
    for (let step = 0; step < steps; step += 1) {
      stepJumpState(entity, world, {
        dt,
        physics,
        fixedStepMs: dt * 1000,
      });
    }
    const elapsed = steps * dt;
    near(
      entity.z,
      initialSpeed * elapsed - 0.5 * gravity * elapsed * elapsed,
      1e-8,
    );
    near(entity.vz, initialSpeed - gravity * elapsed, 1e-8);
  }
});

test('预测与权威使用同一评级初速和重力并在 800ms 内逐点一致', () => {
  const world = { terrain: null };
  const physics = resolveJumpPhysics({});
  const rating = 50;
  const initialSpeed = jumpInitialSpeedForRating(rating, physics);
  const authority = {
    x: 0,
    y: 0,
    effectiveMoveSpeed: rating,
  };
  initializeJumpState(authority, world, physics);
  startJumpState(authority, world, 1, physics);

  const rules = {
    source: physics.source,
    units: physics.units,
    initialSpeed,
    gravity: physics.gravity,
    landingCooldownMs: physics.landingCooldownMs,
    groundSnapDistance: physics.groundSnapDistance,
    terrainFallback: physics.terrainFallback,
  };
  const prediction = createJumpPredictionState({
    z: 0,
    at: 0,
    rules,
  });
  assert.equal(beginJumpPrediction(prediction, {
    seq: 1,
    timestamp: 0,
    z: 0,
    groundZ: 0,
    rules,
  }).started, true);

  for (let step = 1; step <= 16; step += 1) {
    stepJumpState(authority, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    });
    stepJumpPrediction(prediction, {
      timestamp: step * 50,
      groundZ: 0,
    });
    near(prediction.z, authority.z, 1e-6);
    near(prediction.vz, authority.vz, 1e-6);
    assert.equal(prediction.grounded, authority.grounded);
  }
});
