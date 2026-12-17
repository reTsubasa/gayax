import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CAMERA_FOLLOW_MAX_LAG,
  VISUAL_MOTION_MAX_LAG,
  actorMotionMetrics,
  createCameraFollowState,
  createVisualMotionState,
  resetCameraFollow,
  resetVisualMotion,
  sampleActorMotion,
  stepCameraFollow,
  stepVisualMotion,
} from '../public/movement-feel.js';

function runVisualMotion({ frameRate, durationMs, target }) {
  const state = createVisualMotionState({ x: 0, y: 0, at: 0 });
  const frameMs = 1000 / frameRate;
  const samples = [];
  for (
    let timestamp = frameMs;
    timestamp <= durationMs + 1e-6;
    timestamp += frameMs
  ) {
    stepVisualMotion(state, {
      timestamp,
      ...target(timestamp),
    });
    samples.push({
      at: timestamp,
      x: state.x,
      y: state.y,
      vx: state.vx,
      vy: state.vy,
    });
  }
  return { state, samples };
}

test('visual motion ramps up and down without teleporting at start or stop', () => {
  const state = createVisualMotionState({ x: 0, y: 0, at: 0 });
  stepVisualMotion(state, { timestamp: 16, x: 0, y: 0 });
  stepVisualMotion(state, { timestamp: 32, x: 1.6, y: 0 });
  assert.ok(state.x > 0);
  assert.ok(state.x < 1.6, 'first moving frame must trail the 100 u/s target');
  assert.ok(state.vx > 0 && state.vx < 100);
  let previousSpeed = Math.hypot(state.vx, state.vy);
  let timestamp = 32;
  for (let frame = 0; frame < 12; frame += 1) {
    timestamp += 16;
    const targetX = (timestamp / 1000) * 100;
    stepVisualMotion(state, { timestamp, x: targetX, y: 0 });
    const speed = Math.hypot(state.vx, state.vy);
    assert.ok(speed + 1e-6 >= previousSpeed, 'ramp-up should not oscillate');
    assert.ok(speed <= 101);
    previousSpeed = speed;
  }
  const movingX = state.x;
  const stopTargetX = (timestamp / 1000) * 100;
  stepVisualMotion(state, { timestamp: timestamp + 16, x: stopTargetX, y: 0 });
  assert.ok(state.x > movingX, 'nonzero velocity should settle toward the stop target');
  assert.ok(state.vx < previousSpeed);
  const afterStopX = state.x;
  for (let frame = 0; frame < 60; frame += 1) {
    timestamp += 16;
    stepVisualMotion(state, { timestamp, x: stopTargetX, y: 0 });
  }
  assert.ok(state.x >= afterStopX);
  assert.equal(state.x, stopTargetX);
  assert.equal(state.vx, 0);
  assert.equal(state.snapped, true);
});

test('visual motion is frame-rate independent within a bounded tolerance', () => {
  const target = (timestamp) => {
    if (timestamp <= 600) return { x: timestamp * 0.1, y: 0 };
    return { x: 60, y: 0 };
  };
  const sixty = runVisualMotion({
    frameRate: 60,
    durationMs: 1200,
    target,
  });
  const oneTwenty = runVisualMotion({
    frameRate: 120,
    durationMs: 1200,
    target,
  });
  assert.ok(Math.abs(sixty.state.x - oneTwenty.state.x) < 0.6);
  assert.ok(Math.abs(sixty.state.vx - oneTwenty.state.vx) < 3);
  assert.equal(sixty.state.snapped, true);
  assert.equal(oneTwenty.state.snapped, true);
});

test('visual lag stays bounded while the authoritative target keeps moving', () => {
  const state = createVisualMotionState({ x: 0, y: 0, at: 0 });
  let maxLag = 0;
  for (let timestamp = 100; timestamp <= 5000; timestamp += 100) {
    stepVisualMotion(state, {
      timestamp,
      x: timestamp * 0.1,
      y: 0,
    });
    maxLag = Math.max(maxLag, state.lagDistance);
  }
  assert.ok(maxLag <= VISUAL_MOTION_MAX_LAG);
  assert.ok(state.x < 500);
  assert.ok(500 - state.x <= VISUAL_MOTION_MAX_LAG);
});

test('visual motion snaps across world transitions instead of sliding through maps', () => {
  const state = createVisualMotionState({ x: 10, y: 20, at: 1000 });
  stepVisualMotion(state, {
    timestamp: 1016,
    x: 900,
    y: -400,
  });
  assert.equal(state.x, 900);
  assert.equal(state.y, -400);
  assert.equal(state.vx, 0);
  assert.equal(state.vy, 0);
  assert.equal(state.snapped, true);
});

test('visual motion honors collision checks and falls back to the safe target', () => {
  const state = createVisualMotionState({ x: 0, y: 0, at: 0 });
  stepVisualMotion(state, { timestamp: 16, x: 0, y: 0 });
  stepVisualMotion(state, {
    timestamp: 32,
    x: 2,
    y: 0,
    canOccupy: (x) => x === 0 || x === 2,
  });
  assert.equal(state.x, 2);
  assert.equal(state.vx, 0);
});

test('resetVisualMotion clears velocity, lag and snapshot state', () => {
  const state = createVisualMotionState({ x: 0, y: 0, at: 0 });
  stepVisualMotion(state, { timestamp: 16, x: 2, y: 0 });
  resetVisualMotion(state, { x: 40, y: 50, at: 80 });
  assert.deepEqual(
    {
      x: state.x,
      y: state.y,
      vx: state.vx,
      vy: state.vy,
      lagDistance: state.lagDistance,
      snapped: state.snapped,
    },
    {
      x: 40,
      y: 50,
      vx: 0,
      vy: 0,
      lagDistance: 0,
      snapped: true,
    },
  );
});

test('camera follow is smooth, time-based and keeps lag bounded', () => {
  const state = createCameraFollowState({ target: [0, 100, 0], at: 0 });
  stepCameraFollow(state, { timestamp: 16, target: [0, 100, 0] });
  let timestamp = 16;
  let previousSpeed = 0;
  let maxLag = 0;
  for (let frame = 0; frame < 90; frame += 1) {
    timestamp += 16;
    const x = (timestamp / 1000) * 100;
    stepCameraFollow(state, { timestamp, target: [x, 100, 0] });
    const speed = Math.hypot(...state.velocity);
    assert.ok(speed + 1e-5 >= previousSpeed);
    maxLag = Math.max(maxLag, state.lagDistance);
    previousSpeed = speed;
  }
  assert.ok(maxLag <= CAMERA_FOLLOW_MAX_LAG);
  assert.ok(state.position[0] >= 0 && state.position[0] <= timestamp * 0.1);
  resetCameraFollow(state, { target: [5000, 0, 0], at: timestamp });
  assert.deepEqual(state.position, [5000, 0, 0]);
  assert.equal(state.lagDistance, 0);
});

test('camera follow locks the vertical jump axis while smoothing horizontal motion', () => {
  const state = createCameraFollowState({ target: [0, 100, 0], at: 0 });
  const jumpHeights = [0, 20, 44, 60, 64, 64, 50, 28, 0];
  let timestamp = 0;
  for (const jumpHeight of jumpHeights) {
    timestamp += 16;
    const target = [(timestamp / 1000) * 100, 100 + jumpHeight, 0];
    stepCameraFollow(state, {
      timestamp,
      target,
      immediateAxes: [1],
    });
    assert.equal(state.position[1], target[1]);
    assert.equal(state.velocity[1], 0);
    assert.ok(state.position[0] < target[0]);
  }
  assert.ok(state.lagDistance <= CAMERA_FOLLOW_MAX_LAG);
});

test('sampleActorMotion uses C1 monotone Hermite interpolation without overshoot', () => {
  const samples = [
    { at: 0, x: 0, y: 0 },
    { at: 50, x: 5, y: 0 },
    { at: 100, x: 10, y: 0 },
    { at: 150, x: 10, y: 0 },
  ];
  const start = sampleActorMotion(samples, 25);
  const nearMiddle = sampleActorMotion(samples, 48);
  const nearStop = sampleActorMotion(samples, 102);
  const joined = sampleActorMotion(samples, 100);
  assert.ok(start.x > 0 && start.x < 5);
  assert.ok(nearMiddle.x <= 5);
  assert.ok(nearStop.x <= 10);
  assert.equal(joined.x, 10);
  assert.ok(nearStop.vx < 100);
  assert.ok(Math.abs(start.vy) < 1e-9);
  assert.ok(Math.abs(nearStop.vy) < 1e-9);
});

test('sampleActorMotion is continuous at interval boundaries', () => {
  const samples = [
    { at: 0, x: 0, y: 0 },
    { at: 50, x: 10, y: 4 },
    { at: 100, x: 18, y: 8 },
    { at: 150, x: 26, y: 8 },
  ];
  for (const boundary of [50, 100]) {
    const before = sampleActorMotion(samples, boundary - 0.001);
    const exact = sampleActorMotion(samples, boundary);
    const after = sampleActorMotion(samples, boundary + 0.001);
    assert.ok(Math.abs(before.x - exact.x) < 0.05);
    assert.ok(Math.abs(after.x - exact.x) < 0.05);
    assert.ok(Math.abs(before.y - exact.y) < 0.05);
    assert.ok(Math.abs(after.y - exact.y) < 0.05);
    assert.ok(Math.abs(before.vx - after.vx) < 5);
    assert.ok(Math.abs(before.vy - after.vy) < 5);
  }
});

test('sampleActorMotion interpolates vertical snapshots and keeps legacy x/y-only samples compatible', () => {
  const samples = [
    { at: 0, x: 0, y: 0, z: 0 },
    { at: 50, x: 5, y: 0, z: 12 },
    { at: 100, x: 10, y: 0, z: 20 },
    { at: 150, x: 15, y: 0, z: 24 },
  ];
  const samplesAtBoundaries = [50, 100].map((at) => sampleActorMotion(samples, at));
  const mid = sampleActorMotion(samples, 75);
  assert.equal(samplesAtBoundaries[0].z, 12);
  assert.equal(samplesAtBoundaries[1].z, 20);
  assert.ok(mid.z > 12 && mid.z < 20);
  assert.ok(mid.vz > 0);
  for (const boundary of [50, 100]) {
    const before = sampleActorMotion(samples, boundary - 0.001).z;
    const exact = sampleActorMotion(samples, boundary).z;
    const after = sampleActorMotion(samples, boundary + 0.001).z;
    assert.ok(Math.abs(before - exact) < 0.05);
    assert.ok(Math.abs(after - exact) < 0.05);
  }
  const legacy = sampleActorMotion([
    { at: 0, x: 0, y: 0 },
    { at: 50, x: 5, y: 0 },
  ], 25);
  assert.equal(legacy.z, null);
  assert.equal(legacy.vz, 0);
});

test('actor motion sampling rejects unsorted snapshots and clamps extrapolation', () => {
  const samples = [
    { at: 100, x: 20, y: 0 },
    { at: 0, x: 0, y: 0 },
    { at: 50, x: 10, y: 0 },
  ];
  const exact = sampleActorMotion(samples, 50);
  assert.ok(Math.abs(exact.x - 10) < 1e-9);
  const before = sampleActorMotion(samples, -100);
  assert.equal(before.x, 0);
  const after = sampleActorMotion(samples, 1000, { extrapolationMs: 20 });
  assert.equal(after.x, 20);
  assert.equal(after.extrapolated, true);
  const metrics = actorMotionMetrics(samples);
  assert.equal(metrics.sampleCount, 3);
  assert.ok(Math.abs(metrics.pathLength - 20) < 1e-9);
  assert.ok(Math.abs(metrics.maxSpeed - 200) < 1e-9);
});
