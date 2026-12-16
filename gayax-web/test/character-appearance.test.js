import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BASE_GROUP_POLICY_SOURCE,
  CHARACTER_APPEARANCE_SOURCE,
  DEFAULT_BASE_VISUAL_SLOT_GROUPS,
  composeVisibleGroups,
  deriveCharacterAppearance,
} from '../src/character-appearance.js';

const STARTER_CHARACTER = Object.freeze({
  id: 7,
  raceId: 1,
  classId: 1,
  genderId: 1,
});

function row(itemId, equippedSlot, extra = {}) {
  return {
    item_key: String(itemId),
    equipped_slot: equippedSlot,
    quantity: 1,
    ...extra,
  };
}

test('默认基础部件只在未冲突时保留，装备 primitive 覆盖互斥组', () => {
  assert.deepEqual(DEFAULT_BASE_VISUAL_SLOT_GROUPS, {
    1: 'Hair01',
    2: 'Head',
    3: 'Ears',
    9: 'Robebody',
    10: 'Longskirt',
    12: 'Gloves01',
    15: 'Boots',
  });

  const composed = composeVisibleGroups({
    visiblePrimitiveSlots: [
      { targetVisualSlot: 5, group: 'Body', selectorModel: 1, selectorTexture: 4, sourceSlot: 18, sourceWord: 4259840 },
      { targetVisualSlot: 11, group: 'Shortskirt', selectorModel: 11, selectorTexture: 4, sourceSlot: 21, sourceWord: 46202880 },
      { targetVisualSlot: 6, group: 'Legs', selectorModel: 11, selectorTexture: 4, sourceSlot: 21, sourceWord: 46202880 },
      { targetVisualSlot: 14, group: 'Gloves03', selectorModel: 18, selectorTexture: 42, sourceSlot: 19, sourceWord: 76185600 },
      { targetVisualSlot: 17, group: 'Boots3', selectorModel: 24, selectorTexture: 54, sourceSlot: 20, sourceWord: 1 },
    ],
  });
  assert.deepEqual(composed.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Body',
    'Legs',
    'Shortskirt',
    'Gloves03',
    'Boots3',
  ]);
  assert.equal(
    composed.visibleGroupDetails.some((entry) => entry.group === 'Mantle'),
    false,
  );
  assert.equal(
    composed.visibleGroupDetails.find((entry) => entry.group === 'Gloves01'),
    undefined,
  );
  assert.equal(
    composed.visibleGroupDetails.find((entry) => entry.group === 'Gloves03')
      .selectorTexture,
    42,
  );
});

test('真实初始装备派生 32 槽 lookcode、装备贴图与武器盾牌挂点', () => {
  const inventory = [
    row(1250, null),
    row(1254, null),
    row(1206, 'weapon_R'),
    row(1249, 'weapon_L'),
    row(1237, 'armor_chest'),
    row(1238, 'armor_legs'),
    row(1264, 'armor_feet'),
    row(1652, 'armor_hand'),
  ];
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory,
  });
  assert.ok(appearance);
  assert.equal(appearance.schema, 1);
  assert.equal(appearance.source, CHARACTER_APPEARANCE_SOURCE);
  assert.equal(appearance.baseGroupsSource, BASE_GROUP_POLICY_SOURCE);
  assert.equal(appearance.lookcodeCount, 32);
  assert.equal(appearance.lookcodes.length, 32);
  assert.equal(appearance.lookcodes[0], 1044973058);
  assert.equal(appearance.lookcodes[1], 488261120);
  assert.equal(appearance.lookcodes[18], 4259840);
  assert.equal(appearance.lookcodes[19], 21037056);
  assert.equal(appearance.lookcodes[20], 29425664);
  assert.equal(appearance.lookcodes[21], 46202880);
  assert.equal(appearance.activeWeapon, 0);
  assert.equal(appearance.activeWeaponGroup.key, 'one-handed');
  assert.deepEqual(appearance.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Body',
    'Legs',
    'Shortskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.equal(appearance.visibleGroups.includes('Mantle'), false);

  const body = appearance.visibleGroupDetails.find((entry) => entry.group === 'Body');
  assert.deepEqual(body, {
    group: 'Body',
    visualSlot: 5,
    source: 'lookcode',
    selectorModel: 1,
    selectorTexture: 4,
    sourceSlot: 18,
    selectorFeature: 0,
  });
  const hair = appearance.visibleGroupDetails.find((entry) => entry.group === 'Hair01');
  assert.equal(hair.source, 'base-default');
  assert.equal(hair.selectorTexture, null);

  assert.equal(appearance.attachments.length, 0);
  assert.equal(appearance.weaponAttachments.length, 2);
  assert.deepEqual(
    appearance.weaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.sourceSlotName,
      entry.itemId,
      entry.itemName,
      entry.weaponType,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
      entry.meshUrl,
      entry.textureUrl,
      entry.webRenderReady,
      entry.notRenderedReason,
    ]),
    [
      [
        0,
        'weapon_L',
        1249,
        '旅行者盾',
        'shield',
        249,
        36,
        'Dummy_shield',
        '/api/appearance-assets/meshes/0249.json?texture=0036',
        '/api/appearance-assets/textures/0036.png',
        true,
        null,
      ],
      [
        1,
        'weapon_R',
        1206,
        '旅行者短剑',
        '1hblade',
        116,
        105,
        'Dummy_weapon_r',
        '/api/appearance-assets/meshes/0116.json?texture=0105',
        '/api/appearance-assets/textures/0105.png',
        true,
        null,
      ],
    ],
  );
  const unresolvedCodes = new Set(appearance.unresolved.map((entry) => entry.code));
  assert.ok(unresolvedCodes.has('ATTACHMENT_BRANCH_CONDITIONS'));
  assert.ok(unresolvedCodes.has('TOBJECTS_SELECTOR_JOIN'));
  assert.equal(unresolvedCodes.has('ITEM_KEY_ATTACHMENT_NOT_RENDERED'), false);
  assert.equal(appearance.diagnostics.weaponAttachmentCount, 2);
  assert.equal(appearance.diagnostics.visibleWeaponAttachmentCount, 2);
});

test('非武器 key 槽物品 NIF 仍显式保留未渲染诊断', () => {
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(20756, 'armor_shoulder')],
  });
  assert.ok(appearance);
  assert.equal(appearance.weaponAttachments.length, 0);
  assert.equal(appearance.attachments.length, 1);
  assert.deepEqual(
    appearance.attachments[0].targetVisualSlots,
    [1, 2],
  );
  assert.equal(appearance.attachments[0].webRenderReady, false);
  assert.equal(
    appearance.attachments[0].notRenderedReason,
    'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
  );
  assert.ok(appearance.unresolved.some((entry) => (
    entry.code === 'ITEM_KEY_ATTACHMENT_NOT_RENDERED'
    && entry.scope === 'web-renderer'
  )));
});

test('卸下与重新装备会恢复基础服装并再次切换真实 primitive 与贴图', () => {
  const baseRows = [
    row(1237, 'armor_chest'),
    row(1238, 'armor_legs'),
    row(1264, 'armor_feet'),
    row(1652, 'armor_hand'),
  ];
  const equipped = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: baseRows,
  });
  const unequipped = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: baseRows.map((entry) => (
      entry.equipped_slot === 'armor_chest'
      || entry.equipped_slot === 'armor_legs'
        ? { ...entry, equipped_slot: null }
        : entry
    )),
  });
  assert.ok(equipped.visibleGroups.includes('Body'));
  assert.ok(!equipped.visibleGroups.includes('Robebody'));
  assert.ok(equipped.visibleGroups.includes('Legs'));
  assert.ok(equipped.visibleGroups.includes('Shortskirt'));
  assert.ok(!equipped.visibleGroups.includes('Longskirt'));
  assert.ok(unequipped.visibleGroups.includes('Robebody'));
  assert.ok(unequipped.visibleGroups.includes('Longskirt'));
  assert.ok(!unequipped.visibleGroups.includes('Body'));
  assert.ok(!unequipped.visibleGroups.includes('Legs'));
  assert.equal(unequipped.lookcodes[18], 0);
  assert.equal(unequipped.lookcodes[21], 0);
  assert.notDeepEqual(equipped.visibleGroups, unequipped.visibleGroups);
});

test('Mantle 仅在披风 surcoat lookcode 明确提供时显示并携带贴图与颜色诊断', () => {
  const withoutCape = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [],
  });
  assert.equal(withoutCape.visibleGroups.includes('Mantle'), false);

  const cape = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(1214, 'surcoat')],
  });
  assert.equal(cape.lookcodes[13], 55967760);
  const mantle = cape.visibleGroupDetails.find((entry) => entry.group === 'Mantle');
  assert.equal(mantle.source, 'lookcode');
  assert.equal(mantle.selectorModel, 13);
  assert.equal(mantle.selectorTexture, 88);
  assert.equal(mantle.sourceSlot, 13);
  assert.equal(mantle.selectorFeature, 0);
  assert.equal(cape.colors.body.length, 1);
  assert.equal(cape.colors.body[0].targetSlotName, 'Mantle');
  assert.equal(cape.colors.body[0].index, 4);
  assert.equal(cape.colors.body[0].resolved, true);
  assert.match(cape.colors.body[0].hex, /^#/);

  const armor = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(20757, 'armor_chest', { instance_color: 5 })],
  });
  assert.equal(armor.equippedSlots[0].instanceColorApplied, true);
  assert.equal(armor.lookcodes[18], 6291988);
  assert.equal(armor.colors.body[0].index, 5);
  assert.match(armor.colors.body[0].hex, /^#/);
});

test('无效角色、空库存和未知物品均安全降级且不阻断登录', () => {
  assert.equal(deriveCharacterAppearance(), null);
  assert.equal(deriveCharacterAppearance({
    character: null,
    inventory: [],
  }), null);
  assert.equal(deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: 'not-an-array',
  }), null);

  const empty = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [],
  });
  assert.ok(empty);
  assert.deepEqual(empty.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.equal(empty.visibleGroups.includes('Mantle'), false);
  assert.ok(empty.lookcodes.every((word) => word === 0));
  assert.equal(empty.attachments.length, 0);

  const unknown = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row('99999999', 'armor_chest')],
  });
  assert.ok(unknown);
  assert.ok(unknown.diagnostics.lookcodeWarningCodes.includes('ITEM_NOT_FOUND'));
  assert.ok(unknown.visibleGroups.includes('Robebody'));
});

test('派生结果不共享可变嵌套对象，调用方修改不会污染常量', () => {
  const first = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(1214, 'surcoat')],
  });
  first.lookcodes[13] = 0;
  first.visibleGroups.push('Hacked');
  first.visibleGroupDetails[0].group = 'Hacked';
  first.attachments.push({});
  first.colors.body[0].rgb[0] = 999;

  const second = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(1214, 'surcoat')],
  });
  assert.equal(second.lookcodes[13], 55967760);
  assert.ok(!second.visibleGroups.includes('Hacked'));
  assert.notEqual(second.visibleGroupDetails[0].group, 'Hacked');
  assert.equal(second.attachments.length, 0);
  assert.notEqual(second.colors.body[0].rgb[0], 999);
});
