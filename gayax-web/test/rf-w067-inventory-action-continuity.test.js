import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ITEM_CARD_CONTEXTS,
  buildItemCardModel,
} from '../public/item-card.js';
import { getItem } from '../src/game-data.js';
import { buildInventoryUsePlan } from '../src/item-use.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function inventoryEntry(itemId, { id, usable, ...overrides } = {}) {
  const item = getItem(itemId);
  return {
    id,
    itemId,
    itemKey: itemId,
    quantity: 1,
    item,
    usable,
    ...overrides,
  };
}

test('RF-W067 受支持卷轴显示使用与丢弃，不再附误导性不可装备说明', () => {
  const item = getItem(1692);
  const plan = buildInventoryUsePlan({ itemId: 1692, item });
  assert.equal(plan.ok, true);
  assert.equal(plan.kind, 'teleport-scroll');

  const card = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: inventoryEntry(1692, { id: 321, usable: plan.ok }),
    item,
  });

  assert.equal(card.categoryLabel, '卷轴');
  assert.deepEqual(
    card.actions.map(({ kind, disabled }) => ({ kind, disabled })),
    [
      { kind: 'use', disabled: false },
      { kind: 'discard', disabled: false },
    ],
  );
  assert.equal(card.notes.some((note) => note.includes('不可装备')), false);
  assert.equal(card.notes.some((note) => note.includes('暂未开放')), false);
});

test('RF-W067 未闭环鞭炮保持 fail-closed、可丢弃且不暴露工程术语', () => {
  const item = getItem(1761);
  const plan = buildInventoryUsePlan({ itemId: 1761, item });
  assert.equal(plan.ok, false);

  const card = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: inventoryEntry(1761, { id: 160, usable: plan.ok }),
    item,
  });

  assert.equal(card.categoryLabel, '卷轴');
  assert.deepEqual(card.actions.map((action) => action.kind), ['discard']);
  assert.deepEqual(
    card.status.find((entry) => entry.label === '可用性'),
    { label: '可用性', value: '当前不可使用' },
  );
  assert.ok(
    card.notes.includes('该物品的使用效果暂未开放，当前无法使用；仍可丢弃。'),
  );
  assert.equal(card.notes.some((note) => note.includes('不可装备')), false);
  assert.doesNotMatch(card.notes.join(' '), /ITEM_CAST|E170|RR-\d+|effect1/u);
});

test('RF-W067 袋类道具以容器语义解释只提供丢弃操作', () => {
  for (const [inventoryId, itemId] of [[47, 1250], [48, 1254], [159, 1247]]) {
    const item = getItem(itemId);
    const card = buildItemCardModel({
      context: ITEM_CARD_CONTEXTS.INVENTORY,
      entry: inventoryEntry(itemId, { id: inventoryId, usable: false }),
      item,
    });

    assert.equal(card.categoryLabel, '容器');
    assert.deepEqual(
      card.actions.map(({ kind, disabled }) => ({ kind, disabled })),
      [{ kind: 'discard', disabled: false }],
    );
    assert.ok(
      card.notes.includes('该物品是容器类道具，当前不能直接使用或装备；仍可丢弃。'),
    );
    assert.equal(card.notes.some((note) => note.includes('不可装备')), false);
  }
});

test('RF-W067 普通无动作道具使用准确说明而非笼统不可装备文案', () => {
  const item = getItem(4032);
  const card = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: inventoryEntry(4032, { id: 162, usable: false }),
    item,
  });

  assert.equal(card.categoryLabel, '其他');
  assert.deepEqual(card.actions.map((action) => action.kind), ['discard']);
  assert.ok(
    card.notes.includes('该物品当前不能直接使用或装备；仍可丢弃。'),
  );
  assert.equal(card.notes.includes('该物品当前不可装备。'), false);
});

test('RF-W067 浮层支持重开同格详情，装备动作重绘后续接原物品', () => {
  const itemCardSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'item-card.js'),
    'utf8',
  );
  const gameAppSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );

  assert.match(itemCardSource, /const tileModels = new WeakMap\(\);/u);
  assert.match(itemCardSource, /tileModels\.set\(tile, model\);/u);
  assert.match(itemCardSource, /^\s+openTile,$/mu);
  assert.match(gameAppSource, /action\.entry\?\.id \?\? null/u);
  assert.match(
    gameAppSource,
    /function openInventoryItemCard\(inventoryItemId\)[\s\S]*?openTile\(tile\)/u,
  );
  assert.match(
    gameAppSource,
    /function renderCharacterDrawer\(\)[\s\S]*?const reopenInventoryCardId = activePinnedInventoryCardId\(\);[\s\S]*?if \(reopenInventoryCardId !== null\) \{[\s\S]*?openInventoryItemCard\(reopenInventoryCardId\);/u,
  );
  assert.equal(
    [
      ...gameAppSource.matchAll(
        /if \(isPanelOpen\('inventory'\)\) openInventoryItemCard\(inventoryItemId\);/gu,
      ),
    ].length,
    2,
  );
  assert.match(
    gameAppSource,
    /已卸下\$\{equipmentSlotLabel\(equipSlot\)\}，已放入背包；可在背包中丢弃/u,
  );
  assert.match(
    gameAppSource,
    /function remainingInventoryQuantity\(items, itemId\)[\s\S]*?entry\?\.equippedSlot \|\| inventoryItemIdentity\(entry\) !== itemId/u,
  );
  assert.match(gameAppSource, /，背包内还有 \$\{remainingQuantity\} 件/u);
});
