import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ITEM_CARD_CLOSE_DELAY_MS,
  ITEM_CARD_CONTEXTS,
  ITEM_CARD_SCHEMA,
  buildItemCardModel,
  createItemCardInteraction,
} from '../public/item-card.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

const WEAPON = {
  id: 1206,
  name: '旅行者短剑',
  category: 'weapon',
  weaponType: '1hblade',
  weaponDamage: { min: 8, max: 10 },
  armorAc: 0,
  attackDelay: 15,
  compatibleLevel: 0,
  equipmentSlotMask: 3,
  weight: 0.6,
  stats: { str: 2, dex: 1 },
  icon: 196864,
};

const SLOT_LABELS = {
  weapon_L: '左手武器',
  weapon_R: '右手武器',
};
const PAPERDOLL_SLOTS = [
  'weapon_L',
  'weapon_R',
  'weapon_2hand',
  'weapon_range',
  'weapon_ammo',
  'ear_L',
  'ear_R',
  'neck',
  'chest',
  'wrist_L',
  'wrist_R',
  'finger_L',
  'finger_R',
  'surcoat',
  'waist',
  'legs',
  'armor_head',
  'armor_shoulder',
  'armor_chest',
  'armor_hand',
  'armor_feet',
  'armor_legs',
];

function makeEntry(overrides = {}) {
  return {
    id: 17,
    itemId: 1206,
    itemKey: 1206,
    quantity: 1,
    item: WEAPON,
    ...overrides,
  };
}

test('统一 Card 模型由同一输入生成背包与角色详情和上下文动作', () => {
  const inventoryEntry = makeEntry();
  const inventory = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: inventoryEntry,
    item: WEAPON,
    slots: ['weapon_L', 'weapon_R'],
    slotLabels: SLOT_LABELS,
  });

  assert.equal(inventory.schema, ITEM_CARD_SCHEMA);
  assert.equal(inventory.contextLabel, '背包物品');
  assert.equal(inventory.name, '旅行者短剑');
  assert.equal(inventory.icon, 196864);
  assert.equal(inventory.categoryLabel, '武器');
  assert.equal(inventory.meta.includes('Item #1206'), false);
  assert.ok(inventory.meta.includes('单手剑'));
  assert.deepEqual(inventory.statRows, [
    { label: '伤害', value: '8-10' },
    { label: '攻击延迟', value: '15' },
    { label: '重量', value: '0.6' },
    { label: '力量', value: '+2' },
    { label: '敏捷', value: '+1' },
  ]);
  assert.deepEqual(
    inventory.actions.map(({ kind, slot, label }) => ({ kind, slot, label })),
    [
      { kind: 'equip', slot: 'weapon_L', label: '装备 · 左手武器' },
      { kind: 'equip', slot: 'weapon_R', label: '装备 · 右手武器' },
      { kind: 'discard', slot: undefined, label: '丢弃 1 件' },
    ],
  );
  assert.equal(inventory.quantityControl, null);
  assert.equal(inventory.tileBadges.status, '');

  const character = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.CHARACTER,
    entry: makeEntry({ equippedSlot: 'weapon_R', quantity: 1 }),
    item: WEAPON,
    slotLabels: SLOT_LABELS,
  });
  assert.equal(character.contextLabel, '当前装备');
  assert.equal(character.equippedSlotLabel, '右手武器');
  assert.equal(character.tileBadges.status, '已装备');
  assert.equal(character.actions.length, 1);
  assert.equal(character.actions[0].kind, 'unequip');
  assert.equal(character.actions[0].label, '卸下');
});

test('背包只把数量与状态放入 tile，详情卡独占属性文本', () => {
  const stacked = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: makeEntry({ quantity: 5 }),
    item: WEAPON,
    slots: ['weapon_L', 'weapon_R'],
    slotLabels: SLOT_LABELS,
  });
  assert.equal(stacked.tileBadges.quantity, '×5');
  assert.equal(stacked.status.find((item) => item.label === '数量').value, '5');
  assert.equal('name' in stacked.tileBadges, false);
  assert.equal('statRows' in stacked.tileBadges, false);
});

test('NPC 购买与出售复用同一模型并携带价格、数量与锁定状态', () => {
  const offer = {
    itemId: 1206,
    itemKey: 1206,
    name: '旅行者短剑',
    item: WEAPON,
    unitPrice: 18,
    maxQuantity: 4,
    catalogQuantity: 12,
  };
  const buying = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.SHOP_BUY,
    offer,
    item: offer.item,
    unitPrice: offer.unitPrice,
    maxQuantity: offer.maxQuantity,
    catalogQuantity: offer.catalogQuantity,
    slots: ['weapon_L', 'weapon_R'],
    slotLabels: SLOT_LABELS,
    actionsLocked: true,
  });
  assert.equal(buying.contextLabel, 'NPC 商店');
  assert.deepEqual(buying.quantityControl, {
    min: 1,
    max: 4,
    value: 1,
    label: '旅行者短剑购买数量',
  });
  assert.equal(buying.actions[0].kind, 'buy');
  assert.equal(buying.actions[0].disabled, true);

  const sellEntry = makeEntry({
    id: 29,
    quantity: 2,
    equippedSlot: 'weapon_R',
    sellUnitPrice: 9,
  });
  const selling = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.SHOP_SELL,
    entry: sellEntry,
    item: WEAPON,
    sellUnitPrice: 9,
    sellable: false,
    blockedReason: '已装备于右手武器，不可出售',
    slotLabels: SLOT_LABELS,
  });
  assert.equal(selling.contextLabel, 'NPC 出售');
  assert.equal(selling.tileBadges.status, '禁售');
  assert.equal(selling.actions[0].kind, 'sell');
  assert.equal(selling.actions[0].disabled, true);
  assert.ok(selling.notes.includes('已装备于右手武器，不可出售'));
});

test('Card 交互状态机支持悬停延迟、保持进入、点击固定与外部关闭', () => {
  let timerSequence = 0;
  const timers = new Map();
  const reasons = [];
  const interaction = createItemCardInteraction({
    closeDelayMs: ITEM_CARD_CLOSE_DELAY_MS,
    setTimer(callback, delay) {
      const id = ++timerSequence;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimer(id) {
      timers.delete(id);
    },
    onChange({ reason }) {
      reasons.push(reason);
    },
  });
  const anchor = { isConnected: true };
  const first = { key: 'inventory:17:' };
  const second = { key: 'character:18:weapon_L' };

  assert.equal(interaction.preview(first, anchor), true);
  assert.equal(interaction.isOpen(), true);
  assert.equal(interaction.isPinned(), false);
  assert.equal(interaction.leaveCard(), true);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].delay, ITEM_CARD_CLOSE_DELAY_MS);
  interaction.enterCard();
  assert.equal(timers.size, 0);

  interaction.leaveCard();
  [...timers.values()][0].callback();
  assert.equal(interaction.isOpen(), false);
  assert.equal(reasons.at(-1), 'hover-leave');

  interaction.toggle(first, anchor);
  assert.equal(interaction.isPinned(), true);
  assert.equal(interaction.preview(second, anchor), false);
  assert.equal(interaction.getActive().model.key, first.key);
  assert.equal(interaction.leaveCard(), false);
  assert.equal(interaction.isOpen(), true);

  interaction.toggle(first, anchor);
  assert.equal(interaction.isOpen(), false);
  assert.equal(reasons.at(-1), 'close');

  anchor.isConnected = false;
  interaction.preview(second, anchor);
  assert.equal(interaction.closeIfDetached(), true);
  assert.equal(reasons.at(-1), 'detached');
});

test('背包、当前装备与 NPC 共用 Card 模板且默认只渲染图标 tile', () => {
  const gameApp = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const itemCard = fs.readFileSync(
    path.join(projectRoot, 'public', 'item-card.js'),
    'utf8',
  );
  const gameCss = fs.readFileSync(
    path.join(projectRoot, 'public', 'game.css'),
    'utf8',
  );
  const indexHtml = fs.readFileSync(
    path.join(projectRoot, 'public', 'index.html'),
    'utf8',
  );

  assert.match(
    gameApp,
    /import\s*\{[\s\S]*?ITEM_CARD_CONTEXTS[\s\S]*?buildItemCardModel[\s\S]*?createItemCardOverlay[\s\S]*?\}\s*from\s*'\.\/item-card\.js'/,
  );
  assert.match(gameApp, /iconFactory:\s*\(iconCode, options\) => createGameIconElement/);
  assert.equal(
    (gameApp.match(/createGameItemCardTile\(/g) || []).length >= 4,
    true,
  );
  const usageContexts = [
    ...gameApp.matchAll(/context:\s*ITEM_CARD_CONTEXTS\.([A-Z_]+)/g),
  ].map((match) => match[1]);
  assert.ok(usageContexts.includes('CHARACTER'));
  assert.ok(usageContexts.includes('INVENTORY'));
  assert.ok(usageContexts.includes('SHOP_BUY'));
  assert.ok(usageContexts.includes('SHOP_SELL'));

  for (const legacySelector of [
    'inventory-item-head',
    'equipment-slot-copy',
    'npc-offer-copy',
    'npc-sell-copy',
    'npc-offer-actions',
  ]) {
    assert.equal(gameApp.includes(legacySelector), false, legacySelector);
  }

  assert.match(itemCard, /popover\.dataset\.itemCardContext = model\.context/);
  assert.match(itemCard, /createElement\(documentRef, 'article', 'item-detail-card'\)/);
  assert.match(itemCard, /tile\.append\(iconFrame\)/);
  assert.match(itemCard, /pointerenter/);
  assert.match(itemCard, /pointerleave/);
  assert.match(itemCard, /tile\.addEventListener\('click'/);
  assert.match(itemCard, /event\.key !== 'Escape'/);
  assert.match(itemCard, /documentRef\.addEventListener\('pointerdown'/);
  assert.match(itemCard, /aria-expanded/);
  assert.match(indexHtml, /id="itemCardPopover"/);
  assert.match(gameCss, /\.inventory-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(auto-fill/);
  assert.match(gameCss, /\.item-card-tile\s*\{[\s\S]*?aspect-ratio:\s*1/);
  assert.match(gameCss, /\.item-card-popover\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(gameCss, /@media \(max-width: 620px\)[\s\S]*?\.item-card-popover\s*\{/);

  const equipmentSource = gameApp.match(
    /function createCharacterEquipmentSection\(items\)[\s\S]*?\n\}\n\nfunction clampPercent/,
  )?.[0] ?? '';
  assert.ok(equipmentSource);
  assert.match(equipmentSource, /paperdoll-grid/);
  assert.match(equipmentSource, /paperdoll-silhouette/);
  assert.match(equipmentSource, /data-slot-order|equipmentSlotOrder/);
  assert.match(equipmentSource, /paperdollSlots/);
  assert.match(equipmentSource, /equipmentSlotBodyZones/);
  assert.match(equipmentSource, /paperdoll.dataset.paperdollFocus = zone/);
  assert.match(equipmentSource, /createGameItemCardTile\(model/);
  for (const slot of PAPERDOLL_SLOTS) {
    assert.ok(
      gameCss.includes(`[data-paperdoll-slot="${slot}"]`),
      `paperdoll CSS must map ${slot}`,
    );
  }
  assert.match(gameCss, /\.paperdoll-part\.is-head/);
  assert.match(gameCss, /\.paperdoll-part\.is-torso/);
  assert.match(gameCss, /\.paperdoll-part\.is-arms/);
  assert.match(gameCss, /\.paperdoll-part\.is-weapons/);
  assert.match(gameCss, /\.paperdoll-part\.is-legs/);
  assert.match(
    gameCss,
    /\.paperdoll-grid\[data-paperdoll-focus="head"\] \.paperdoll-part\.is-head/,
  );
});
