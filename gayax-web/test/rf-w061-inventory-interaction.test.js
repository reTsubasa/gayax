import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ITEM_CARD_CLOSE_DELAY_MS,
  computeItemCardHoverBridgeRect,
  createItemCardInteraction,
} from '../public/item-card.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function createFakeScheduler() {
  let currentTime = 0;
  let nextId = 0;
  const timers = new Map();

  return {
    setTimer(callback, delay) {
      const id = ++nextId;
      timers.set(id, {
        callback,
        dueAt: currentTime + delay,
      });
      return id;
    },
    clearTimer(id) {
      timers.delete(id);
    },
    advance(milliseconds) {
      const targetTime = currentTime + milliseconds;
      while (true) {
        const next = [...timers.entries()]
          .filter(([, timer]) => timer.dueAt <= targetTime)
          .sort((left, right) => (
            left[1].dueAt - right[1].dueAt || left[0] - right[0]
          ))[0];
        if (!next) break;
        timers.delete(next[0]);
        currentTime = next[1].dueAt;
        next[1].callback();
      }
      currentTime = targetTime;
    },
    pendingCount() {
      return timers.size;
    },
    pendingDelays() {
      return [...timers.values()].map((timer) => timer.dueAt - currentTime);
    },
  };
}

test('RF-W061 悬停桥覆盖锚点与浮层间隙并跨越两侧完整高度', () => {
  assert.deepEqual(computeItemCardHoverBridgeRect({
    anchorRect: {
      left: 1217.28125,
      right: 1277.109375,
      top: 415.9375,
      bottom: 475.765625,
    },
    popoverRect: {
      left: 892,
      right: 1212,
      top: 322,
      bottom: 574.5,
    },
    viewportWidth: 1440,
  }), {
    left: 1211,
    top: 321,
    width: 7.28125,
    height: 254.5,
  });
  assert.deepEqual(computeItemCardHoverBridgeRect({
    anchorRect: {
      left: 100,
      right: 160,
      top: 200,
      bottom: 260,
    },
    popoverRect: {
      left: 170,
      right: 490,
      top: 150,
      bottom: 400,
    },
    viewportWidth: 621,
  }), {
    left: 159,
    top: 149,
    width: 12,
    height: 252,
  });
  assert.equal(computeItemCardHoverBridgeRect({
    anchorRect: {
      left: 100,
      right: 160,
      top: 200,
      bottom: 260,
    },
    popoverRect: {
      left: 150,
      right: 470,
      top: 150,
      bottom: 400,
    },
    viewportWidth: 1440,
  }), null);
  assert.equal(computeItemCardHoverBridgeRect({
    anchorRect: {
      left: 100,
      right: 160,
      top: 200,
      bottom: 260,
    },
    popoverRect: {
      left: 170,
      right: 490,
      top: 150,
      bottom: 400,
    },
    viewportWidth: 620,
  }), null);
});

test('RF-W061 桥接进入取消关闭计时，清理延迟保持 140ms', () => {
  assert.equal(ITEM_CARD_CLOSE_DELAY_MS, 140);

  const scheduler = createFakeScheduler();
  const reasons = [];
  const interaction = createItemCardInteraction({
    closeDelayMs: ITEM_CARD_CLOSE_DELAY_MS,
    setTimer: scheduler.setTimer,
    clearTimer: scheduler.clearTimer,
    onChange({ reason }) {
      reasons.push(reason);
    },
  });
  const anchor = { isConnected: true };
  const model = { key: 'inventory:164:weapon_R' };

  assert.equal(interaction.preview(model, anchor), true);
  assert.equal(interaction.leaveCard(), true);
  assert.equal(scheduler.pendingCount(), 1);
  assert.equal([...scheduler.pendingDelays()][0], 140);

  scheduler.advance(100);
  interaction.enterCard();
  assert.equal(scheduler.pendingCount(), 0);
  scheduler.advance(5_000);
  assert.equal(interaction.isOpen(), true);
  assert.equal(interaction.getActive().model.key, model.key);

  assert.equal(interaction.leaveCard(), true);
  scheduler.advance(139);
  assert.equal(interaction.isOpen(), true);
  scheduler.advance(1);
  assert.equal(interaction.isOpen(), false);
  assert.equal(reasons.at(-1), 'hover-leave');
});

test('RF-W061 浮层将悬停桥和焦点恢复接入交互状态机', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'item-card.js'),
    'utf8',
  );
  assert.match(
    source,
    /hoverBridge\.addEventListener\('pointerenter'[\s\S]*?interaction\.enterCard\(\)/u,
  );
  assert.match(
    source,
    /hoverBridge\.addEventListener\('pointerleave'[\s\S]*?interaction\.leaveCard\(\)/u,
  );
  assert.match(source, /positionHoverBridge\(anchor\)/u);
  assert.match(source, /hideHoverBridge\(\)/u);
  assert.match(source, /const cardWidth = popover\.offsetWidth/u);
  assert.match(source, /suppressFocusPreview = true/u);
});

test('RF-W061 点击固定卡片不因指针离开锚点或等待而关闭', () => {
  const scheduler = createFakeScheduler();
  const reasons = [];
  const interaction = createItemCardInteraction({
    closeDelayMs: ITEM_CARD_CLOSE_DELAY_MS,
    setTimer: scheduler.setTimer,
    clearTimer: scheduler.clearTimer,
    onChange({ reason }) {
      reasons.push(reason);
    },
  });
  const anchor = { isConnected: true };
  const model = { key: 'inventory:321:scroll' };

  assert.equal(interaction.toggle(model, anchor), true);
  assert.equal(interaction.isPinned(), true);
  assert.equal(interaction.leaveCard(), false);
  scheduler.advance(1_000);
  assert.equal(interaction.isOpen(), true);
  assert.equal(scheduler.pendingCount(), 0);

  assert.equal(interaction.toggle(model, anchor), false);
  assert.equal(interaction.isOpen(), false);
  assert.equal(interaction.isPinned(), false);
  assert.equal(reasons.at(-1), 'close');
});
