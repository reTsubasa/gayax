import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GAME_FRAME_MIN_INTERVAL_MS,
  GAME_FRAME_TOLERANCE_RATIO,
  createGameFramePacer,
} from '../public/frame-pacing.js';

test('帧节奏器首帧与达到容差窗口的帧会被接受', () => {
  const pacer = createGameFramePacer({ minIntervalMs: 9 });
  assert.equal(pacer.shouldRender(100), true);
  assert.equal(pacer.shouldRender(106), false);
  assert.equal(pacer.shouldRender(108.3), true);
  assert.deepEqual(pacer.snapshot(), {
    minIntervalMs: 9,
    toleranceMs: 0.75,
    lastAcceptedAt: 108.3,
    accepted: 2,
    skipped: 1,
  });
});

test('默认 4ms 策略完整保留 60/144/240Hz 的原始刷新节奏', () => {
  for (const refreshRate of [60, 144, 240]) {
    const frameMs = 1_000 / refreshRate;
    const pacer = createGameFramePacer();
    for (let frame = 0; frame <= 12; frame += 1) {
      assert.equal(
        pacer.shouldRender(frame * frameMs),
        true,
        `${refreshRate}Hz 第 ${frame + 1} 帧不应被跳过`,
      );
    }
    assert.equal(pacer.snapshot().skipped, 0);
  }
});

test('无 vsync 的密集 rAF 会按 4ms 目标节流且容忍边界抖动', () => {
  const pacer = createGameFramePacer();
  const accepted = [];
  for (let frame = 0; frame <= 20; frame += 1) {
    const jitter = frame % 3 === 0 ? 0.3 : 0;
    const timestamp = 100 + frame * 1.5 + jitter;
    if (pacer.shouldRender(timestamp)) accepted.push(timestamp);
  }
  assert.deepEqual(accepted, [
    100.3,
    104.8,
    109.3,
    113.8,
    118.3,
    122.8,
    127.3,
  ]);
  assert.ok(
    pacer.snapshot().skipped > 0,
    '密集 rAF burst 应被节流',
  );
});

test('无 vsync 的长间隔后不会因固定相位连续跳过本可渲染帧', () => {
  const pacer = createGameFramePacer({ minIntervalMs: 8.33 });
  const timestamps = [
    0,
    8.6,
    16.2,
    17.1,
    33.1,
    34.4,
    49.9,
    50.8,
    66.1,
  ];
  const accepted = timestamps.filter((timestamp) => pacer.shouldRender(timestamp));
  assert.deepEqual(accepted, [0, 8.6, 16.2, 33.1, 49.9, 66.1]);
  const gaps = accepted.slice(1).map((timestamp, index) => (
    timestamp - accepted[index]
  ));
  assert.ok(Math.max(...gaps) <= 17);
});

test('时间戳回拨、非有限值与 reset 不会冻结主循环', () => {
  const pacer = createGameFramePacer();
  assert.equal(GAME_FRAME_MIN_INTERVAL_MS, 4);
  assert.ok(GAME_FRAME_TOLERANCE_RATIO > 0);
  assert.equal(pacer.shouldRender(100), true);
  assert.equal(pacer.shouldRender(102), false);
  assert.equal(pacer.shouldRender(97), true);
  assert.equal(pacer.shouldRender(99), false);
  assert.equal(pacer.shouldRender(Number.NaN), true);
  pacer.reset();
  assert.deepEqual(pacer.snapshot(), {
    minIntervalMs: GAME_FRAME_MIN_INTERVAL_MS,
    toleranceMs: 0.5,
    lastAcceptedAt: null,
    accepted: 0,
    skipped: 0,
  });
  assert.equal(pacer.shouldRender(97), true);
});
