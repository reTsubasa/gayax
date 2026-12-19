import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ITEM_CARD_CONTEXTS,
  buildItemCardModel,
} from '../public/item-card.js';
import { getItem } from '../src/game-data.js';
import { buildInventoryUsePlan } from '../src/item-use.js';

const SLOT_LABELS = Object.freeze({
  weapon_R: '右手武器',
});

test('未闭环消耗品 Card 显示玩家可读原因且仍可丢弃', () => {
  const firecracker = getItem(1761);
  const plan = buildInventoryUsePlan({ itemId: 1761, item: firecracker });
  assert.equal(plan.ok, false);
  const card = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: {
      id: 901,
      itemId: 1761,
      quantity: 1,
      item: firecracker,
      usable: plan.ok,
    },
    item: firecracker,
  });

  assert.equal(card.actions.some((action) => action.kind === 'use'), false);
  const discard = card.actions.find((action) => action.kind === 'discard');
  assert.ok(discard);
  assert.equal(discard.disabled, false);
  assert.equal(discard.label, '丢弃 1 件');
  assert.deepEqual(
    card.status.find((entry) => entry.label === '可用性'),
    { label: '可用性', value: '当前不可使用' },
  );
  assert.ok(
    card.notes.includes('该物品的使用效果暂未开放，当前无法使用；仍可丢弃。'),
  );
  assert.equal(card.notes.includes('该物品当前不可装备。'), false);
  assert.doesNotMatch(
    card.notes.join(' '),
    /ITEM_CAST|E170|RR-\d+|effect1|0x[0-9a-f]/iu,
  );
});

test('已穿戴装备在背包与当前装备上下文均提示需先卸下', () => {
  const equipment = getItem(11309);
  for (const context of [
    ITEM_CARD_CONTEXTS.INVENTORY,
    ITEM_CARD_CONTEXTS.CHARACTER,
  ]) {
    const card = buildItemCardModel({
      context,
      entry: {
        id: 902,
        itemId: 11309,
        quantity: 1,
        item: equipment,
        equippedSlot: 'weapon_R',
      },
      item: equipment,
      slots: ['weapon_R'],
      slotOrder: ['weapon_R'],
      slotLabels: SLOT_LABELS,
    });
    assert.equal(card.equippedSlotLabel, '右手武器');
    assert.equal(
      card.status.find((entry) => entry.label === '状态')?.value,
      '已装备 · 右手武器',
    );
    assert.deepEqual(card.actions.map((action) => action.kind), ['unequip']);
    assert.equal(card.actions[0].disabled, false);
    assert.equal(card.actions[0].label, '卸下');
    assert.ok(
      card.notes.includes('已装备：需先卸下后才能丢弃或使用。'),
    );
    assert.equal(
      card.notes.some((note) => note.includes('暂未开放')),
      false,
    );
  }
});

test('未穿戴装备保留装备与可执行丢弃入口', () => {
  const equipment = getItem(11309);
  const card = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: {
      id: 903,
      itemId: 11309,
      quantity: 1,
      item: equipment,
    },
    item: equipment,
    slots: ['weapon_R'],
    slotOrder: ['weapon_R'],
    slotLabels: SLOT_LABELS,
  });

  assert.equal(
    card.status.find((entry) => entry.label === '状态')?.value,
    '背包中 · 可装备',
  );
  const equip = card.actions.find((action) => action.kind === 'equip');
  const discard = card.actions.find((action) => action.kind === 'discard');
  assert.ok(equip);
  assert.ok(discard);
  assert.equal(equip.disabled, false);
  assert.equal(discard.disabled, false);
  assert.equal(discard.label, '丢弃 1 件');
  assert.equal(
    card.notes.some((note) => note.includes('需先卸下')),
    false,
  );
});

test('NPC 购买/出售上下文复用 Card 时保持价格、禁售原因与动作', () => {
  const equipment = getItem(11309);
  const buying = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.SHOP_BUY,
    offer: {
      itemId: 11309,
      itemKey: 11309,
      name: equipment.name,
      item: equipment,
      unitPrice: 120,
      maxQuantity: 2,
    },
    item: equipment,
    unitPrice: 120,
    maxQuantity: 2,
    slots: ['weapon_R'],
    slotOrder: ['weapon_R'],
    slotLabels: SLOT_LABELS,
  });
  assert.equal(buying.contextLabel, 'NPC 商店');
  assert.deepEqual(buying.actions.map((action) => action.kind), ['buy']);
  assert.equal(buying.actions[0].disabled, false);
  assert.deepEqual(buying.notes, []);

  const equippedSelling = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.SHOP_SELL,
    entry: {
      id: 904,
      itemId: 11309,
      quantity: 1,
      item: equipment,
      equippedSlot: 'weapon_R',
      sellUnitPrice: 60,
    },
    item: equipment,
    sellUnitPrice: 60,
    sellable: false,
    blockedReason: '已装备于右手武器，不可出售',
    slots: ['weapon_R'],
    slotOrder: ['weapon_R'],
    slotLabels: SLOT_LABELS,
  });
  assert.equal(equippedSelling.contextLabel, 'NPC 出售');
  assert.equal(equippedSelling.tileBadges.status, '禁售');
  assert.deepEqual(equippedSelling.actions.map((action) => action.kind), ['sell']);
  assert.equal(equippedSelling.actions[0].disabled, true);
  assert.deepEqual(
    equippedSelling.notes,
    ['已装备于右手武器，不可出售'],
  );

  const firecracker = getItem(1761);
  const unavailableSelling = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.SHOP_SELL,
    entry: {
      id: 905,
      itemId: 1761,
      quantity: 1,
      item: firecracker,
      usable: false,
      sellUnitPrice: 5,
    },
    item: firecracker,
    sellUnitPrice: 5,
    sellable: true,
  });
  assert.deepEqual(unavailableSelling.actions.map((action) => action.kind), ['sell']);
  assert.equal(unavailableSelling.actions[0].disabled, false);
  assert.deepEqual(unavailableSelling.notes, []);
});
