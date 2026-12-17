import assert from 'node:assert/strict';
import test from 'node:test';

const ORIGINAL_NORMAL_GRAVITY = 980;
const ORIGINAL_SPECIAL_DESCENT_GRAVITY = 98;

function near(actual, expected, epsilon = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

function originalJumpInitialSpeed(rating) {
  const normalized = Number(rating) * 0.01;
  return (normalized ** 0.25) * 500;
}

function analyticVerticalState({
  initialY = 0,
  initialSpeed,
  gravity,
  elapsed,
}) {
  return {
    y: initialY + initialSpeed * elapsed - 0.5 * gravity * elapsed * elapsed,
    vz: initialSpeed - gravity * elapsed,
  };
}

function stepVerticalState(
  state,
  dt,
  gravity,
) {
  const nextVelocity = state.vz - gravity * dt;
  const nextY = state.y + state.vz * dt - 0.5 * gravity * dt * dt;
  return {
    y: nextY,
    vz: nextVelocity,
  };
}

function simulateVerticalState({
  initialSpeed,
  gravity,
  elapsed,
  dt,
}) {
  let state = { y: 0, vz: initialSpeed };
  const steps = Math.round(elapsed / dt);
  for (let index = 0; index < steps; index += 1) {
    state = stepVerticalState(state, dt, gravity);
  }
  return state;
}

test('原版起跳速度公式为 500 * (entity.fc / 100)^0.25', () => {
  assert.equal(originalJumpInitialSpeed(100), 500);
  near(originalJumpInitialSpeed(50), 420.44820762685725, 1e-9);
  near(originalJumpInitialSpeed(20), 334.370152488211, 1e-9);
  near(originalJumpInitialSpeed(10), 281.1706625951745, 1e-9);
});

test('原版普通跳跃重力为 980，0.5 秒状态满足精确运动学', () => {
  const initialSpeed = originalJumpInitialSpeed(100);
  const state = analyticVerticalState({
    initialSpeed,
    gravity: ORIGINAL_NORMAL_GRAVITY,
    elapsed: 0.5,
  });
  assert.equal(state.y, 127.5);
  assert.equal(state.vz, 10);
});

test('原版普通跳跃顶点约 127.551，总空时约 1.020408 秒', () => {
  const initialSpeed = originalJumpInitialSpeed(100);
  const gravity = ORIGINAL_NORMAL_GRAVITY;
  const apexTime = initialSpeed / gravity;
  const apexHeight = (initialSpeed ** 2) / (2 * gravity);
  near(apexTime, 0.5102040816326531, 1e-12);
  near(apexHeight, 127.55102040816327, 1e-12);
  near(apexTime * 2, 1.0204081632653061, 1e-12);
});

test('固定步长精确积分与解析解一致且不随帧率漂移', () => {
  const initialSpeed = originalJumpInitialSpeed(100);
  const gravity = ORIGINAL_NORMAL_GRAVITY;
  const elapsed = 0.5;
  const expected = analyticVerticalState({
    initialSpeed,
    gravity,
    elapsed,
  });

  for (const dt of [1 / 20, 1 / 60, 1 / 120, 1 / 240]) {
    const state = simulateVerticalState({
      initialSpeed,
      gravity,
      elapsed,
      dt,
    });
    near(state.y, expected.y, 1e-9);
    near(state.vz, expected.vz, 1e-9);
  }
});

test('特殊下降分支的重力常量 98 独立于普通 980 重力', () => {
  const state = stepVerticalState(
    { y: 0, vz: -10 },
    0.5,
    ORIGINAL_SPECIAL_DESCENT_GRAVITY,
  );
  assert.equal(state.y, -17.25);
  assert.equal(state.vz, -59);

  const normalState = stepVerticalState(
    { y: 0, vz: -10 },
    0.5,
    ORIGINAL_NORMAL_GRAVITY,
  );
  assert.ok(state.y > normalState.y);
  assert.ok(state.vz > normalState.vz);
});
