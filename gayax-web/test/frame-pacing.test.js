import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GAME_FRAME_MIN_INTERVAL_MS,
  createGameFramePacer,
} from '../public/frame-pacing.js';

test('帧节奏器首帧与达到最小间隔的帧会被接受', () => {
  const pacer = createGameFramePacer({ minIntervalMs: 9 });
  assert.equal(pacer.shouldRender(100), true);
  assert.equal(pacer.shouldRender(106), false);
  assert.equal(pacer.shouldRender(108.9), false);
  assert.equal(pacer.shouldRender(109), true);
  assert.deepEqual(pacer.snapshot(), {
    minIntervalMs: 9,
    lastAcceptedAt: 109,
    accepted: 2,
    skipped: 2,
  });
});

test('高刷新率与无 vsync 的密集 rAF 会按时间间隔节流', () => {
  const pacer = createGameFramePacer({ minIntervalMs: 9 });
  const accepted = [];
  for (let timestamp = 0; timestamp <= 70; timestamp += 3.5) {
    if (pacer.shouldRender(timestamp)) accepted.push(timestamp);
  }
  assert.deepEqual(accepted, [0, 10.5, 21, 31.5, 42, 52.5, 63]);
});

test('时间戳回拨、非有限值与 reset 不会冻结主循环', () => {
  const pacer = createGameFramePacer();
  assert.equal(GAME_FRAME_MIN_INTERVAL_MS, 9);
  assert.equal(pacer.shouldRender(100), true);
  assert.equal(pacer.shouldRender(90), true);
  assert.equal(pacer.shouldRender(Number.NaN), true);
  assert.equal(pacer.shouldRender(97), false);
  pacer.reset();
  assert.deepEqual(pacer.snapshot(), {
    minIntervalMs: GAME_FRAME_MIN_INTERVAL_MS,
    lastAcceptedAt: null,
    accepted: 0,
    skipped: 0,
  });
  assert.equal(pacer.shouldRender(97), true);
});
