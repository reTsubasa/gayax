import test from 'node:test';
import assert from 'node:assert/strict';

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
