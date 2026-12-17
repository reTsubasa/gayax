import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PREDICTION_HARD_CORRECTION_DISTANCE,
  canOccupyPrediction,
  createPredictionState,
  reconcilePrediction,
  stepPrediction,
} from '../public/predicted-movement.js';

test('stepPrediction applies normalized real-time movement', () => {
  const state = createPredictionState({ x: 0, y: 0, at: 1000 });
  stepPrediction(state, {
    timestamp: 1100,
    dirX: 3,
    dirY: 4,
    speed: 100,
  });
  assert.ok(Math.abs(state.x - 6) < 1e-9);
  assert.ok(Math.abs(state.y - 8) < 1e-9);
  assert.equal(state.at, 1100);
});

test('stepPrediction clamps long-frame steps to prevent teleport spikes', () => {
  const state = createPredictionState({ x: 0, y: 0, at: 0 });
  stepPrediction(state, {
    timestamp: 5000,
    dirX: 1,
    dirY: 0,
    speed: 100,
  });
  assert.equal(state.x, 25);
  assert.equal(state.at, 5000);
});

test('stepPrediction 不因快照与 rAF 时间戳交错而回拨预测时钟', () => {
  const state = createPredictionState({ x: 0, y: 0, at: 1000 });
  stepPrediction(state, {
    timestamp: 1100,
    dirX: 1,
    dirY: 0,
    speed: 100,
  });
  assert.equal(state.x, 10);
  assert.equal(state.at, 1100);

  stepPrediction(state, {
    timestamp: 1090,
    dirX: 1,
    dirY: 0,
    speed: 100,
  });
  assert.equal(state.x, 10);
  assert.equal(state.at, 1100);

  stepPrediction(state, {
    timestamp: 1200,
    dirX: 1,
    dirY: 0,
    speed: 100,
  });
  assert.equal(state.x, 20);
  assert.equal(state.at, 1200);
});

test('stepPrediction uses the same obstacle and boundary geometry as the server', () => {
  const world = {
    width: 220,
    height: 220,
    obstacles: [{ x: 100, y: 0, w: 40, h: 200 }],
  };
  const againstObstacle = createPredictionState({ x: 50, y: 100, at: 0 });
  for (let index = 1; index <= 8; index += 1) {
    stepPrediction(againstObstacle, {
      timestamp: index * 100,
      dirX: 1,
      dirY: 0,
      speed: 100,
      world,
      radius: 18,
    });
  }
  assert.equal(againstObstacle.x, 80);
  assert.equal(canOccupyPrediction(world, 85, 100, 18), false);
  assert.equal(canOccupyPrediction(world, 82, 100, 18), true);

  const againstBoundary = createPredictionState({ x: 40, y: 100, at: 0 });
  for (let index = 1; index <= 5; index += 1) {
    stepPrediction(againstBoundary, {
      timestamp: index * 100,
      dirX: -1,
      dirY: 0,
      speed: 100,
      world,
      radius: 18,
    });
  }
  assert.equal(againstBoundary.x, 20);
});

test('stepPrediction honors server-confirmed blocked axes while sliding', () => {
  const state = createPredictionState({ x: 100, y: 100, at: 0 });
  state.blockedX = true;
  stepPrediction(state, {
    timestamp: 100,
    dirX: 1,
    dirY: 1,
    speed: 100,
  });
  assert.equal(state.x, 100);
  assert.ok(Math.abs(state.y - 107.0710678) < 1e-5);
});

test('reconcilePrediction preserves a small active-input lead', () => {
  const state = createPredictionState({ x: 130, y: 0, at: 1000 });
  const result = reconcilePrediction(state, {
    x: 110,
    y: 0,
    active: true,
  });
  assert.equal(result.hardCorrection, false);
  assert.equal(state.x, 129.4);
});

test('预测校正不推进帧时钟，下一帧仅按帧间隔移动', () => {
  const state = createPredictionState({ x: 0, y: 0, at: 100 });
  reconcilePrediction(state, {
    x: 10,
    y: 0,
    active: true,
  });
  assert.equal(state.at, 100);
  stepPrediction(state, {
    timestamp: 110,
    dirX: 1,
    dirY: 0,
    speed: 100,
  });
  assert.ok(Math.abs(state.x - 1.3) < 1e-9);
  assert.equal(state.at, 110);
});

test('快照校正只复用当前帧时钟，不再次消费 performance.now()', () => {
  const source = fs.readFileSync(
    new URL('../public/game-app.js', import.meta.url),
    'utf8',
  );
  const body = source.match(/function reconcileSelfPrediction\([\s\S]*?\n}\n/)?.[0];
  assert.ok(body);
  assert.match(body, /reconcilePrediction\(/);
  assert.doesNotMatch(body, /\bstepPrediction\s*\(/);
  assert.match(body, /predictionClockTimestamp\(/);
});

test('reconcilePrediction settles idle residual drift toward the server', () => {
  const state = createPredictionState({ x: 30, y: 0, at: 1000 });
  reconcilePrediction(state, {
    x: 20,
    y: 0,
    active: false,
  });
  assert.equal(state.x, 26.5);
  reconcilePrediction(state, {
    x: 20,
    y: 0,
    active: false,
  });
  assert.equal(state.x, 24.225);
});

test('reconcilePrediction hard-corrects collision-sized divergence', () => {
  const state = createPredictionState({
    x: PREDICTION_HARD_CORRECTION_DISTANCE + 20,
    y: 0,
    at: 1000,
  });
  const result = reconcilePrediction(state, {
    x: 0,
    y: 0,
    active: true,
  });
  assert.equal(result.hardCorrection, true);
  assert.equal(state.x, 0);
  assert.equal(state.y, 0);
});
