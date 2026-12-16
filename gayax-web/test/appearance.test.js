import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  APPEARANCE_RULES_SOURCE,
  ATTACHMENT_UNRESOLVED_DETAILS,
  CLIENT_LOOKCODE_SLOTS,
  DYNAMIC_COLOR_TABLES,
  EQUIPMENT_SLOT_LABELS,
  ITEM_KEY_ATTACHMENT_RULES,
  ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
  KEY_ATTACHMENT_BONE_SOURCE,
  KEY_ATTACHMENT_RULES_SOURCE,
  KEY_ATTACHMENT_TARGET_NODE_MODE,
  LOOKCODE_WORD_SLOTS,
  LOOK_NO_GEOMETRY_CAUSES,
  LOOK_NO_GEOMETRY_CODE,
  LOOK_NO_GEOMETRY_KINDS,
  PRIMITIVE_PRESETS,
  RESERVED_LOOKCODE_SLOT_INDICES,
  VISUAL_SLOT_DEFINITIONS,
  WEAPON_ACTIVE_GROUPS,
  WEAPON_SLOT_TO_ACTIVE_WEAPON,
  buildEquipmentLookcodes,
  decodeLookcode,
  encodeLookcode,
  getActiveWeaponGroup,
  getDynamicColor,
  resolveClientWeaponAttachmentBranch,
  resolveAppearance,
} from '../src/appearance.js';
import { ITEM_EQUIPMENT_SLOT_LABELS } from '../src/character-init-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-content.json'), 'utf8'),
);
const realItemById = new Map(
  content.itemDefinitions.map((item) => [Number(item.id), item]),
);

function realLookup(itemId) {
  return realItemById.get(Number(itemId)) ?? null;
}

function makeItem({
  id,
  slotMask,
  model,
  texture,
  effect = 0,
  sound = 0,
  transition = 0,
  objectColor = 0,
  feature = 0,
  category = 'armor',
}) {
  return {
    id,
    name: `item-${id}`,
    category,
    equipmentSlotMask: slotMask,
    look: {
      model,
      texture,
      effect,
      sound,
      transition,
      objectColor,
      feature,
    },
  };
}

function warningCodes(result) {
  return result.warnings.map((entry) => entry.code);
}

test('规则常量与原版 22 槽、26 项 primitive 和主动武器组完全对齐', () => {
  assert.equal(APPEARANCE_RULES_SOURCE, 'gayax-client+zoned-e40');
  assert.equal(LOOKCODE_WORD_SLOTS, 32);
  assert.equal(CLIENT_LOOKCODE_SLOTS, 22);
  assert.deepEqual(EQUIPMENT_SLOT_LABELS, ITEM_EQUIPMENT_SLOT_LABELS);
  assert.deepEqual(RESERVED_LOOKCODE_SLOT_INDICES, [
    22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
  ]);

  assert.deepEqual(
    VISUAL_SLOT_DEFINITIONS.map((slot) => [slot.index, slot.name]),
    [
      [0, 'Root'],
      [1, 'Hair'],
      [2, 'Head'],
      [3, 'Ears'],
      [4, 'Beard'],
      [5, 'Body'],
      [6, 'Legs'],
      [7, 'Hands'],
      [8, 'Feet'],
      [9, 'Robebody'],
      [10, 'Longskirt'],
      [11, 'Shortskirt'],
      [12, 'Gloves01'],
      [13, 'Gloves02'],
      [14, 'Gloves03'],
      [15, 'Boots'],
      [16, 'Boots2'],
      [17, 'Boots3'],
      [18, 'Surcoat'],
      [19, 'Mantle'],
      [20, 'Hood'],
      [21, 'All'],
    ],
  );
  assert.deepEqual(
    VISUAL_SLOT_DEFINITIONS.map((slot) => slot.colorTable),
    [
      'body65',
      'hairBeard33',
      'body65',
      'body65',
      'hairBeard33',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'body65',
      'slot21_17',
    ],
  );

  assert.equal(PRIMITIVE_PRESETS.length, 26);
  assert.deepEqual(
    PRIMITIVE_PRESETS.map((preset) => [...preset]),
    [
      [],
      [5],
      [5, 11],
      [6],
      [7],
      [12],
      [8],
      [15],
      [9],
      [9, 10],
      [10],
      [11, 6],
      [18],
      [19],
      [19, 20],
      [19, 20],
      [2],
      [5, 6],
      [13],
      [14],
      [5, 7],
      [6, 8],
      [6, 8, 11],
      [16],
      [17],
      [11],
    ],
  );

  assert.deepEqual(
    WEAPON_ACTIVE_GROUPS.map((group) => ({
      activeWeapon: group.activeWeapon,
      slotIndices: [...group.slotIndices],
      slotNames: [...group.slotNames],
    })),
    [
      {
        activeWeapon: 0,
        slotIndices: [0, 1],
        slotNames: ['weapon_L', 'weapon_R'],
      },
      {
        activeWeapon: 1,
        slotIndices: [2],
        slotNames: ['weapon_2hand'],
      },
      {
        activeWeapon: 2,
        slotIndices: [3, 4],
        slotNames: ['weapon_range', 'weapon_ammo'],
      },
    ],
  );
  assert.deepEqual(WEAPON_SLOT_TO_ACTIVE_WEAPON, {
    weapon_L: 0,
    weapon_R: 0,
    weapon_2hand: 1,
    weapon_range: 2,
    weapon_ammo: 2,
  });
  assert.deepEqual(getActiveWeaponGroup(1), {
    activeWeapon: 1,
    key: 'two-handed',
    slotIndices: [2],
    slotNames: ['weapon_2hand'],
    conflictPriority: 1,
  });

  assert.deepEqual(
    Object.fromEntries(
      Object.entries(ITEM_KEY_ATTACHMENT_RULES).map(([key, rule]) => [
        key,
        {
          targetVisualSlots: [...rule.targetVisualSlots],
          targetBoneNames: [...rule.targetBoneNames],
          targetDummyIndices: [...rule.targetDummyIndices],
          targetNodeMode: rule.targetNodeMode,
          conditional: rule.conditional,
          conditionCertainty: rule.conditionCertainty,
          bindingCertainty: rule.bindingCertainty,
          rulesSource: rule.rulesSource,
        },
      ]),
    ),
    {
      0: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_shield', 'Dummy_weapon_l', 'Dummy_waist_r'],
        targetDummyIndices: [5, 3, 7],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: true,
        conditionCertainty: 'structure-confirmed',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      1: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_waist_l', 'Dummy_weapon_r'],
        targetDummyIndices: [6, 4],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: true,
        conditionCertainty: 'structure-confirmed',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      2: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_back_r', 'Dummy_weapon_r'],
        targetDummyIndices: [9, 4],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: true,
        conditionCertainty: 'structure-confirmed',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      3: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_weapon_l'],
        targetDummyIndices: [3],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      5: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_ear_l'],
        targetDummyIndices: [12],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      6: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_ear_r'],
        targetDummyIndices: [13],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      7: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_necklace'],
        targetDummyIndices: [11],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      9: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_wrist_l'],
        targetDummyIndices: [14],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      10: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_wrist_r'],
        targetDummyIndices: [15],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      16: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_helm'],
        targetDummyIndices: [0],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: true,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
      17: {
        targetVisualSlots: [],
        targetBoneNames: ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
        targetDummyIndices: [1, 2],
        targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
        conditional: false,
        conditionCertainty: 'resolved',
        bindingCertainty: 'A-confirmed',
        rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      },
    },
  );
  assert.equal(
    ITEM_KEY_ATTACHMENT_RULES[17].targetBoneSource,
    KEY_ATTACHMENT_BONE_SOURCE,
  );
});

test('FUN_00428c10 武器收放分支按精确控制流选择 Dummy 目标', () => {
  const branch = (keySlot, options = {}) => (
    resolveClientWeaponAttachmentBranch({ keySlot, ...options })
  );
  const expectedBone = (keySlot, options, boneName) => {
    const result = branch(keySlot, options);
    assert.ok(result);
    assert.equal(result.targetBoneName, boneName, JSON.stringify({
      keySlot,
      ...options,
    }));
    assert.deepEqual(
      result.targetBoneNames,
      boneName ? [boneName] : [],
    );
    assert.equal(result.matched, Boolean(boneName));
    assert.equal(result.targetNodeMode, KEY_ATTACHMENT_TARGET_NODE_MODE);
    assert.equal(result.rulesSource, KEY_ATTACHMENT_RULES_SOURCE);
    assert.equal(result.bindingCertainty, 'A-confirmed');
    return result;
  };

  assert.equal(branch(4, { feature: 0, param4: 0, param5: 0 }), null);
  assert.equal(
    expectedBone(0, { feature: 2, param4: 0, param5: 0 }, 'Dummy_shield')
      .branchId,
    'shield-body-motion',
  );
  assert.equal(
    expectedBone(0, { feature: 2, param4: 0, param5: 16 }, 'Dummy_shield')
      .targetDummyIndex,
    5,
  );
  assert.equal(
    expectedBone(0, { feature: 0, param4: 0, param5: 0 }, 'Dummy_waist_r')
      .branchId,
    'waist-r-stowed',
  );
  expectedBone(0, { feature: 1, param4: 0, param5: 0 }, null);
  assert.equal(
    expectedBone(
      0,
      { feature: 0, param4: -0x8000, param5: 16 },
      'Dummy_weapon_l',
    ).param4Word,
    0x8000,
  );
  expectedBone(0, { feature: 1, param4: 0x8000, param5: 0 }, 'Dummy_weapon_l');
  expectedBone(0, { feature: 0, param4: 0x8000, param5: 0 }, 'Dummy_waist_r');
  expectedBone(0, { feature: 2, param4: 1, param5: 0 }, null);
  expectedBone(0, { feature: 3, param4: 0x8000, param5: 0 }, null);
  assert.equal(
    expectedBone(
      0,
      {
        lookcode: encodeLookcode({ model: 116, texture: 105, feature: 1 }),
        param4: 0x8000,
        param5: 0,
      },
      'Dummy_weapon_l',
    ).feature,
    1,
  );

  assert.equal(
    expectedBone(1, { feature: 0, param4: 0, param5: 0 }, 'Dummy_waist_l')
      .branchId,
    'waist-l-stowed',
  );
  expectedBone(1, { feature: 1, param4: 0, param5: 0 }, 'Dummy_weapon_r');
  expectedBone(1, { feature: 0, param4: 0, param5: 16 }, 'Dummy_weapon_r');
  expectedBone(1, { feature: 1, param4: -0x8000, param5: 16 }, 'Dummy_weapon_r');
  assert.equal(
    expectedBone(1, { feature: 0, param4: 1, param5: 16 }, 'Dummy_waist_l')
      .branchId,
    'waist-l-fallback',
  );
  expectedBone(1, { feature: 1, param4: 1, param5: 16 }, null);
  expectedBone(1, { feature: 2, param4: 0x10000, param5: 16 }, 'Dummy_weapon_r');

  assert.equal(
    expectedBone(2, { feature: 0, param4: 1, param5: 0 }, 'Dummy_back_r')
      .branchId,
    'back-r-stowed',
  );
  expectedBone(2, { feature: 1, param4: 1, param5: 0 }, 'Dummy_weapon_r');
  expectedBone(2, { feature: 0, param4: 1, param5: 16 }, 'Dummy_weapon_r');
  expectedBone(2, { feature: 1, param4: -0x7fff, param5: 16 }, 'Dummy_weapon_r');
  assert.equal(
    expectedBone(2, { feature: 0, param4: 2, param5: 16 }, 'Dummy_back_r')
      .branchId,
    'back-r-fallback',
  );
  expectedBone(2, { feature: 1, param4: 2, param5: 16 }, null);
  expectedBone(2, { feature: 2, param4: 0x10001, param5: 16 }, 'Dummy_weapon_r');

  const ranged = expectedBone(
    3,
    { feature: 3, param4: 99, param5: 255 },
    'Dummy_weapon_l',
  );
  assert.equal(ranged.branchId, 'weapon-l-always');
  assert.equal(ranged.targetDummyIndex, 3);
  assert.equal(ranged.runtimeInputSemanticsCertainty, 'resolved');
});

test('lookcode 32-bit 位域编解码匹配真实 Item 与原版 lookcode.txt 样例', () => {
  const cases = [
    [1206, 488261120],
    [1249, 1044973058],
    [1235, 1037714433],
    [1237, 4259840],
    [1238, 46202880],
    [10813, 1019823616],
    [20765, 554452480],
    [20754, 1251656757],
    [20727, 478741505],
  ];
  for (const [itemId, expectedWord] of cases) {
    const word = encodeLookcode(realItemById.get(itemId).look);
    assert.equal(word, expectedWord, `item ${itemId}`);
    assert.equal(decodeLookcode(word).word, word);
  }

  const decoded = decodeLookcode(731348992);
  assert.equal(decoded.model, 174);
  assert.equal(decoded.texture, 94);
  assert.equal(decoded.isItemNifSelector, true);
  assert.equal(decoded.isPrimitivePreset, false);

  const fields = decodeLookcode(encodeLookcode({
    model: 1000,
    texture: 250,
    effect: 7,
    sound: 3,
    transition: 1,
    objectColor: 63,
    feature: 2,
  }));
  assert.deepEqual(
    {
      model: fields.model,
      texture: fields.texture,
      effect: fields.effect,
      sound: fields.sound,
      transition: fields.transition,
      objectColor: fields.objectColor,
      feature: fields.feature,
    },
    {
      model: 1000,
      texture: 250,
      effect: 7,
      sound: 3,
      transition: 1,
      objectColor: 63,
      feature: 2,
    },
  );
  assert.equal(fields.isItemNifSelector, true);
  assert.equal(decodeLookcode(0).isPrimitivePreset, true);

  assert.throws(
    () => encodeLookcode({ model: 1024, texture: 0 }),
    /look\.model/,
  );
  assert.throws(
    () => encodeLookcode({ model: 1, texture: 256 }),
    /look\.texture/,
  );
  assert.throws(
    () => encodeLookcode({ model: 1, texture: 1 }, { instanceColor: 64 }),
    /instanceColor/,
  );
  assert.throws(() => decodeLookcode(-1), /lookcode/);
  assert.throws(() => decodeLookcode(0x100000000), /lookcode/);
});

test('真实装备构建 32 槽 lookcode，并支持实例颜色覆盖与槽掩码推断', () => {
  const result = buildEquipmentLookcodes(
    [
      { itemId: 1206, slotName: 'weapon_R', color: 0 },
      { itemId: 1249, slotName: 'weapon_L' },
      { itemId: 1237, slot: 'armor_chest' },
      { itemId: 1238, equippedSlot: 'armor_legs' },
    ],
    { lookupItem: realLookup },
  );

  assert.equal(result.source, APPEARANCE_RULES_SOURCE);
  assert.equal(result.lookcodes.length, 32);
  assert.equal(result.lookcodes[0], 1044973058);
  assert.equal(result.lookcodes[1], 488261120);
  assert.equal(result.lookcodes[18], 4259840);
  assert.equal(result.lookcodes[21], 46202880);
  assert.equal(result.activeWeapon, 0);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.equippedSlots.map((entry) => [
      entry.slotIndex,
      entry.slot,
      entry.itemId,
      entry.word,
    ]),
    [
      [0, 'weapon_L', 1249, 1044973058],
      [1, 'weapon_R', 1206, 488261120],
      [18, 'armor_chest', 1237, 4259840],
      [21, 'armor_legs', 1238, 46202880],
    ],
  );

  const inferred = buildEquipmentLookcodes(
    [{ itemId: 1206 }],
    { lookupItem: realLookup },
  );
  assert.equal(inferred.lookcodes[0], 488261120);
  assert.equal(inferred.lookcodes[1], 0);
  assert.deepEqual(inferred.diagnostics.inferredSlotIndices, [0]);
  assert.deepEqual(warningCodes(inferred), ['EQUIPMENT_SLOT_INFERRED']);

  const twoHanded = buildEquipmentLookcodes(
    [{ itemId: 10813, slotName: 'weapon_2hand' }],
    { lookupItem: realLookup },
  );
  assert.equal(twoHanded.activeWeapon, 1);
  assert.equal(twoHanded.lookcodes[2], 1019823616);

  const baseColored = buildEquipmentLookcodes(
    [{ itemId: 20754, slotName: 'weapon_R' }],
    { lookupItem: realLookup },
  );
  const overridden = buildEquipmentLookcodes(
    [{ itemId: 20754, slotName: 'weapon_R', instanceColor: 5 }],
    { lookupItem: realLookup },
  );
  const zeroColor = buildEquipmentLookcodes(
    [{ itemId: 20754, slotName: 'weapon_R', color: 0 }],
    { lookupItem: realLookup },
  );
  assert.equal(baseColored.lookcodes[1], 1251656757);
  assert.equal(overridden.lookcodes[1], 1251656725);
  assert.equal(zeroColor.lookcodes[1], 1251656757);
  assert.equal(decodeLookcode(overridden.lookcodes[1]).objectColor, 5);
  assert.equal(decodeLookcode(overridden.lookcodes[1]).feature, 1);
  assert.equal(overridden.equippedSlots[0].instanceColorApplied, true);
  assert.deepEqual(overridden.diagnostics.overriddenColorSlotIndices, [1]);
  assert.equal(zeroColor.equippedSlots[0].instanceColorApplied, false);
});

test('装备构建器显式报告非法槽、重复槽、颜色冲突和主动武器冲突', () => {
  const customItems = new Map([
    [9001, makeItem({ id: 9001, slotMask: 8, model: 300, texture: 41 })],
    [9002, makeItem({ id: 9002, slotMask: 2, model: 301, texture: 42 })],
    [9003, { id: 9003, name: 'no-look', equipmentSlotMask: 1 }],
  ]);
  const lookup = (id) => customItems.get(Number(id)) ?? realLookup(id) ?? null;

  const conflict = buildEquipmentLookcodes(
    [
      { itemId: 1206, slotName: 'weapon_R' },
      { itemId: 10813, slotName: 'weapon_2hand' },
      { itemId: 9001, slotName: 'weapon_range' },
    ],
    { lookupItem: lookup },
  );
  assert.equal(conflict.activeWeapon, 1);
  assert.deepEqual(conflict.diagnostics.activeWeaponCandidates, [1, 2, 0]);
  assert.deepEqual(warningCodes(conflict), ['ACTIVE_WEAPON_CONFLICT']);

  const duplicates = buildEquipmentLookcodes(
    [
      { itemId: 1206, slotName: 'weapon_R' },
      { itemId: 20754, slotName: 'weapon_R' },
    ],
    { lookupItem: lookup },
  );
  assert.equal(duplicates.equippedSlots.length, 1);
  assert.equal(duplicates.equippedSlots[0].itemId, 1206);
  assert.deepEqual(warningCodes(duplicates), ['DUPLICATE_EQUIPMENT_SLOT']);
  assert.equal(duplicates.warnings[0].existingItemId, 1206);

  const invalidColor = buildEquipmentLookcodes(
    [{ itemId: 20754, slotName: 'weapon_R', instanceColor: 64 }],
    { lookupItem: lookup },
  );
  assert.equal(invalidColor.lookcodes[1], 1251656757);
  assert.deepEqual(warningCodes(invalidColor), ['INVALID_INSTANCE_COLOR']);
  assert.deepEqual(invalidColor.diagnostics.ignoredInstanceColorSlotIndices, [1]);

  const invalidRows = buildEquipmentLookcodes(
    [
      { itemId: 1206, slotName: 'armor_chest' },
      { itemId: 1250, slotName: 'weapon_R' },
      { itemId: 9002, slotName: 'weapon_R' },
      { itemId: 9003, slotName: 'weapon_L' },
      { itemId: 99999, slotName: 'weapon_R' },
      { slotName: 'weapon_R' },
      { itemId: 1206, slotName: 'not-a-slot' },
    ],
    { lookupItem: lookup },
  );
  assert.equal(invalidRows.equippedSlots.length, 1);
  assert.equal(invalidRows.equippedSlots[0].itemId, 9002);
  assert.deepEqual(warningCodes(invalidRows), [
    'EQUIPMENT_SLOT_NOT_ALLOWED',
    'NON_EQUIPPABLE_ITEM',
    'MISSING_ITEM_LOOK',
    'ITEM_NOT_FOUND',
    'MISSING_ITEM_ID',
    'UNKNOWN_EQUIPMENT_SLOT',
  ]);
  assert.equal(invalidRows.diagnostics.skippedCount, 6);
});

test('装备构建器把 model/texture 为零的物品分类为无几何并输出统计', () => {
  const result = buildEquipmentLookcodes(
    [
      { itemId: 10806, slotName: 'armor_head' },
      { itemId: 20740, slotName: 'finger_L' },
      { itemId: 900, slotName: 'weapon_ammo' },
    ],
    { lookupItem: realLookup },
  );

  assert.deepEqual(
    result.noGeometryLooks.map((entry) => ({
      code: entry.code,
      slotIndex: entry.slotIndex,
      slotName: entry.slotName,
      itemId: entry.itemId,
      itemName: entry.itemName,
      selectorModel: entry.selectorModel,
      selectorTexture: entry.selectorTexture,
      noGeometryCause: entry.noGeometryCause,
      noGeometryKind: entry.noGeometryKind,
      visualGeometryExpected: entry.visualGeometryExpected,
      isAttributeOnlyAccessory: entry.isAttributeOnlyAccessory,
    })),
    [
      {
        code: LOOK_NO_GEOMETRY_CODE,
        slotIndex: 4,
        slotName: 'weapon_ammo',
        itemId: 900,
        itemName: 'arrow',
        selectorModel: 0,
        selectorTexture: 0,
        noGeometryCause: LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        noGeometryKind: LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT,
        visualGeometryExpected: false,
        isAttributeOnlyAccessory: false,
      },
      {
        code: LOOK_NO_GEOMETRY_CODE,
        slotIndex: 11,
        slotName: 'finger_L',
        itemId: 20740,
        itemName: '服从之象征',
        selectorModel: 0,
        selectorTexture: 0,
        noGeometryCause: LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        noGeometryKind: LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY,
        visualGeometryExpected: false,
        isAttributeOnlyAccessory: true,
      },
      {
        code: LOOK_NO_GEOMETRY_CODE,
        slotIndex: 16,
        slotName: 'armor_head',
        itemId: 10806,
        itemName: '腐烂头装饰带',
        selectorModel: 0,
        selectorTexture: 0,
        noGeometryCause: LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        noGeometryKind: LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
        visualGeometryExpected: true,
        isAttributeOnlyAccessory: false,
      },
    ],
  );
  assert.deepEqual(result.diagnostics.noGeometryCount, 3);
  assert.deepEqual(result.diagnostics.noGeometrySlotIndices, [4, 11, 16]);
  assert.equal(result.diagnostics.visualSlotMissingGeometryCount, 1);
  assert.equal(result.diagnostics.attributeOnlyAccessoryNoGeometryCount, 1);
  assert.equal(result.diagnostics.nonVisualSlotNoGeometryCount, 1);
  assert.deepEqual(result.diagnostics.noGeometryCauseCounts, {
    [LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO]: 3,
  });
  assert.deepEqual(result.diagnostics.noGeometryKindCounts, {
    [LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT]: 1,
    [LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY]: 1,
    [LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY]: 1,
  });
  for (const slot of result.equippedSlots) {
    assert.equal(slot.hasNoGeometry, true);
    assert.ok(slot.noGeometryCause);
    assert.ok(slot.noGeometryKind);
  }
});

test('无几何原因区分仅 model 为零与仅 texture 为零', () => {
  const customItems = new Map([
    [9101, makeItem({
      id: 9101,
      slotMask: 1n << 16n,
      model: 0,
      texture: 5,
    })],
    [9102, makeItem({
      id: 9102,
      slotMask: (1n << 11n) | (1n << 12n),
      model: 150,
      texture: 0,
    })],
  ]);
  const lookup = (itemId) => customItems.get(Number(itemId)) ?? null;
  const result = buildEquipmentLookcodes(
    [
      { itemId: 9101, slotName: 'armor_head' },
      { itemId: 9102, slotName: 'finger_L' },
    ],
    { lookupItem: lookup },
  );

  assert.deepEqual(
    result.noGeometryLooks.map((entry) => [
      entry.slotName,
      entry.selectorModel,
      entry.selectorTexture,
      entry.noGeometryCause,
      entry.noGeometryKind,
    ]),
    [
      [
        'finger_L',
        150,
        0,
        LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO,
        LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY,
      ],
      [
        'armor_head',
        0,
        5,
        LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO,
        LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
      ],
    ],
  );
  assert.deepEqual(result.diagnostics.noGeometryCauseCounts, {
    [LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO]: 1,
    [LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO]: 1,
  });
});

test('resolveAppearance 解码 primitive 预设、条件挂接与可见视觉组', () => {
  const lookcodes = Array(32).fill(0);
  lookcodes[0] = encodeLookcode({
    model: 116,
    texture: 105,
    objectColor: 5,
    feature: 0,
  });
  lookcodes[17] = encodeLookcode({
    model: 174,
    texture: 94,
    objectColor: 32,
  });
  lookcodes[18] = encodeLookcode({
    model: 1,
    texture: 4,
    objectColor: 16,
  });
  lookcodes[21] = encodeLookcode({
    model: 11,
    texture: 4,
    objectColor: 2,
  });
  const before = [...lookcodes];

  const result = resolveAppearance({
    lookcodes,
    race: 3,
    classId: 6,
    gender: 2,
  });

  assert.equal(result.source, APPEARANCE_RULES_SOURCE);
  assert.equal(result.lookcodeCount, 32);
  assert.equal(result.clientSlotCount, 22);
  assert.equal(result.lookcodes.length, 32);
  assert.deepEqual(lookcodes, before);
  assert.equal(result.activeWeapon, 0);
  assert.equal(result.activeWeaponGroup.key, 'one-handed');
  assert.deepEqual(result.characterContext, {
    race: 3,
    classId: 6,
    gender: 2,
  });
  assert.equal(result.slots.length, 22);
  assert.equal(result.slots[0].kind, 'item-nif-selector');
  assert.equal(result.slots[18].kind, 'primitive-preset');
  assert.deepEqual(result.slots[18].primitiveSlotIndices, [5]);
  assert.deepEqual(result.slots[21].primitiveSlotIndices, [11, 6]);

  assert.deepEqual(
    result.visiblePrimitiveSlots.map((entry) => [
      entry.visualSlot,
      entry.group,
      entry.sourceSlot,
      entry.selectorModel,
    ]),
    [
      [5, 'Body', 18, 1],
      [6, 'Legs', 21, 11],
      [11, 'Shortskirt', 21, 11],
    ],
  );

  assert.equal(result.attachments.length, 2);
  assert.deepEqual(
    result.attachments.map((entry) => [
      entry.sourceSlot,
      entry.targetBoneName,
      entry.ruleTargetBoneNames,
      entry.webRenderReady,
    ]),
    [
      [17, 'Dummy_shoulder_l', ['Dummy_shoulder_l', 'Dummy_shoulder_r'], true],
      [17, 'Dummy_shoulder_r', ['Dummy_shoulder_l', 'Dummy_shoulder_r'], true],
    ],
  );
  assert.equal(result.weaponAttachments.length, 1);
  assert.deepEqual(
    result.weaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.sourceSlotName,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
      entry.visible,
    ]),
    [[0, 'weapon_L', 116, 105, 'Dummy_weapon_l', true]],
  );
  for (const attachment of result.attachments) {
    assert.equal(attachment.finalResourcePath, null);
    assert.equal(attachment.resourceJoinCertainty, 'resolved-web');
    assert.equal(attachment.selectorPathRule, 'data/item/%04d.nif');
    assert.equal(attachment.attachmentChannel, 'key-rule');
    assert.equal(attachment.keySlot, 17);
    assert.equal(attachment.keyRuleMapped, true);
    assert.deepEqual(attachment.targetVisualSlots, []);
    assert.equal(attachment.targetBoneSource, KEY_ATTACHMENT_BONE_SOURCE);
    assert.equal(attachment.targetNodeMode, KEY_ATTACHMENT_TARGET_NODE_MODE);
    assert.equal(attachment.keySlotMappingCertainty, 'resolved');
    assert.equal(attachment.bindingCertainty, 'A-confirmed');
    assert.equal(attachment.webRenderReady, true);
    assert.equal(attachment.notRenderedReason, null);
    assert.equal(attachment.notRenderedDetail, null);
  }

  assert.deepEqual(
    result.visibleGroups.map((entry) => [
      entry.slotIndex,
      entry.group,
      entry.kind,
      entry.conditional,
      entry.sourceSlot,
    ]),
    [
      [5, 'Body', 'primitive', false, 18],
      [6, 'Legs', 'primitive', false, 21],
      [11, 'Shortskirt', 'primitive', false, 21],
    ],
  );
  assert.equal(result.visibleGroups.some((entry) => entry.kind === 'item-nif'), false);

  assert.deepEqual(result.diagnostics.conditionalAttachmentSlots, []);
  assert.equal(result.diagnostics.nonWeaponAttachmentRecordCount, 2);
  assert.equal(result.diagnostics.webRenderableNonWeaponAttachmentCount, 2);
  assert.deepEqual(result.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts, {});
  assert.deepEqual(
    result.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    {},
  );
  assert.equal(
    result.unresolved.filter(
      (entry) => entry.code === 'ATTACHMENT_KEY_SLOT_MAPPING_UNRESOLVED',
    ).length,
    0,
  );
  assert.equal(result.colors.hairBeard.entries.length, 0);
  assert.equal(result.colors.face.entries.length, 0);
  assert.equal(result.colors.body.entries.length, 3);
  assert.equal(
    result.colors.body.entries.find((entry) => (
      entry.targetVisualSlot === 5
      && entry.sourceSlotIndex === 18
    )).hex,
    '#071c33',
  );
  assert.equal(
    result.colors.body.entries.find((entry) => entry.targetVisualSlot === 11).hex,
    '#b59984',
  );
  assert.equal(
    result.colors.body.entries.find((entry) => entry.targetVisualSlot === 6).hex,
    '#b59984',
  );
});

test('非武器 key 16 按 primitive Hood 分支，未映射 key 槽仍拒绝 Web 渲染', () => {
  const lookcodes = Array(32).fill(0);
  lookcodes[8] = encodeLookcode({
    model: 224,
    texture: 134,
  });
  lookcodes[16] = encodeLookcode({
    model: 241,
    texture: 55,
  });
  const result = resolveAppearance({ lookcodes });

  assert.equal(result.attachments.length, 2);
  const unmapped = result.attachments.find(
    (entry) => entry.sourceSlot === 8,
  );
  assert.equal(unmapped.keyRuleMapped, false);
  assert.equal(unmapped.keyRule, null);
  assert.deepEqual(unmapped.targetVisualSlots, []);
  assert.equal(unmapped.visible, false);
  assert.equal(unmapped.renderReady, false);
  assert.equal(unmapped.webRenderReady, false);
  assert.equal(unmapped.targetBoneName, null);
  assert.equal(unmapped.targetNodeMode, 'unresolved');
  assert.equal(unmapped.branchSelected, false);
  assert.equal(unmapped.notRenderedReason, 'ITEM_KEY_ATTACHMENT_NOT_RENDERED');
  assert.equal(
    unmapped.notRenderedDetail,
    ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED,
  );

  const conditional = result.attachments.find(
    (entry) => entry.sourceSlot === 16,
  );
  assert.equal(conditional.keyRuleMapped, true);
  assert.equal(conditional.conditional, true);
  assert.deepEqual(conditional.targetVisualSlots, []);
  assert.deepEqual(conditional.targetVisualSlotNames, []);
  assert.equal(conditional.visible, true);
  assert.equal(conditional.renderReady, true);
  assert.equal(conditional.webRenderReady, true);
  assert.equal(conditional.targetBoneName, 'Dummy_helm');
  assert.deepEqual(conditional.targetBoneNames, ['Dummy_helm']);
  assert.deepEqual(conditional.ruleTargetBoneNames, ['Dummy_helm']);
  assert.equal(conditional.branchSelected, true);
  assert.equal(conditional.branchConditionResult, 'no-primitive-hood');
  assert.equal(conditional.notRenderedReason, null);
  assert.equal(conditional.notRenderedDetail, null);

  assert.deepEqual(result.diagnostics.conditionalAttachmentSlots, [16]);
  assert.deepEqual(
    result.diagnostics.resolvedConditionalAttachmentSlots,
    [16],
  );
  assert.deepEqual(result.diagnostics.skippedConditionalAttachmentSlots, []);
  assert.equal(result.diagnostics.primitiveHoodArmed, false);
  assert.deepEqual(result.diagnostics.primitiveHoodSlotIndices, []);
  assert.deepEqual(result.diagnostics.unknownAttachmentKeys, [8]);
  assert.equal(result.diagnostics.nonWeaponAttachmentRecordCount, 2);
  assert.equal(result.diagnostics.webRenderableNonWeaponAttachmentCount, 1);
  assert.deepEqual(result.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts, {
    ITEM_KEY_ATTACHMENT_NOT_RENDERED: 1,
  });
  assert.deepEqual(
    result.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    { [ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED]: 1 },
  );
  const unresolvedCodes = result.unresolved.map((entry) => entry.code);
  assert.ok(unresolvedCodes.includes('ITEM_KEY_ATTACHMENT_UNMAPPED'));
  assert.equal(unresolvedCodes.includes('ATTACHMENT_BRANCH_CONDITION'), false);

  const hoodLookcodes = [...lookcodes];
  hoodLookcodes[13] = encodeLookcode({
    model: 15,
    texture: 88,
    objectColor: 1,
    feature: 2,
  });
  const hooded = resolveAppearance({ lookcodes: hoodLookcodes });
  assert.equal(hooded.attachments.length, 2);
  const skippedHelm = hooded.attachments.find(
    (entry) => entry.sourceSlot === 16,
  );
  assert.equal(skippedHelm.keyRuleMapped, true);
  assert.equal(skippedHelm.conditional, true);
  assert.equal(skippedHelm.visible, true);
  assert.equal(skippedHelm.renderReady, false);
  assert.equal(skippedHelm.webRenderReady, false);
  assert.equal(skippedHelm.targetBoneName, null);
  assert.deepEqual(skippedHelm.targetBoneNames, []);
  assert.deepEqual(skippedHelm.ruleTargetBoneNames, ['Dummy_helm']);
  assert.equal(skippedHelm.mountSource, null);
  assert.equal(skippedHelm.branchSelected, false);
  assert.equal(skippedHelm.branchConditionResult, 'hood-primitive-active');
  assert.equal(
    skippedHelm.notRenderedReason,
    ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
  );
  assert.equal(
    skippedHelm.notRenderedDetail,
    ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM,
  );
  assert.equal(hooded.diagnostics.primitiveHoodArmed, true);
  assert.deepEqual(hooded.diagnostics.primitiveHoodSlotIndices, [13]);
  assert.deepEqual(hooded.diagnostics.conditionalAttachmentSlots, [16]);
  assert.deepEqual(hooded.diagnostics.resolvedConditionalAttachmentSlots, []);
  assert.deepEqual(hooded.diagnostics.skippedConditionalAttachmentSlots, [16]);
  assert.equal(hooded.diagnostics.keyAttachmentBranchSkips.length, 1);
  assert.deepEqual(hooded.diagnostics.keyAttachmentBranchSkips[0], {
    slot: 16,
    keySlot: 16,
    sourceSlotName: 'armor_head',
    selectorModel: 241,
    selectorTexture: 55,
    branchEvaluator: 'primitive-hood-absent',
    branchConditionResult: 'hood-primitive-active',
    branchSelected: false,
    condition:
      'attaches to Dummy_helm (dummy index 0) only when no primitive Hood visual slot 20 is armed; otherwise skips attachment',
    notRenderedReason: ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
    notRenderedDetail:
      ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM,
  });
  assert.equal(hooded.diagnostics.webRenderableNonWeaponAttachmentCount, 0);
  assert.deepEqual(hooded.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts, {
    ITEM_KEY_ATTACHMENT_NOT_RENDERED: 1,
    ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED: 1,
  });
  assert.deepEqual(
    hooded.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    {
      [ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED]: 1,
      [ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM]: 1,
    },
  );
  assert.equal(
    hooded.unresolved.some((entry) => entry.code === 'ATTACHMENT_BRANCH_CONDITION'),
    false,
  );
  assert.ok(hooded.visibleGroups.some((entry) => entry.targetVisualSlot === 20));
});

test('activeWeapon 控制武器物品选择器的可见资格且不丢弃原始选择器', () => {
  const lookcodes = Array(32).fill(0);
  lookcodes[0] = encodeLookcode({ model: 116, texture: 105 });
  lookcodes[2] = encodeLookcode({ model: 243, texture: 37 });
  const result = resolveAppearance({
    lookcodes,
    activeWeapon: 1,
  });

  assert.equal(result.activeWeapon, 1);
  assert.equal(result.activeWeaponGroup.key, 'two-handed');
  assert.equal(result.diagnostics.activeWeaponSource, 'explicit');
  assert.deepEqual(result.diagnostics.inactiveWeaponSelectorSlots, [0]);
  assert.equal(result.slots[0].itemSelector.activeWeaponEligible, false);
  assert.equal(result.slots[2].itemSelector.activeWeaponEligible, true);

  assert.equal(result.attachments.length, 0);
  assert.deepEqual(
    result.weaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.selectorModel,
      entry.targetBoneName,
      entry.visible,
    ]),
    [
      [0, 116, 'Dummy_weapon_l', false],
      [2, 243, 'Dummy_weapon_r', true],
    ],
  );
  assert.equal(result.visibleGroups.some((entry) => entry.sourceSlot === 0), false);
  assert.deepEqual(result.visibleGroups, []);
  assert.equal(result.diagnostics.weaponAttachmentCount, 2);
  assert.equal(result.diagnostics.visibleWeaponAttachmentCount, 1);
});

test('非武器附件对已恢复模型与无效纹理输出精确诊断', () => {
  const recoveredLookcodes = Array(32).fill(0);
  recoveredLookcodes[17] = encodeLookcode({
    model: 135,
    texture: 10,
  });
  const recovered = resolveAppearance({
    lookcodes: recoveredLookcodes,
  });
  assert.equal(recovered.attachments.length, 2);
  for (const attachment of recovered.attachments) {
    assert.equal(attachment.webRenderReady, true);
    assert.equal(attachment.notRenderedReason, null);
    assert.equal(attachment.notRenderedDetail, null);
  }
  assert.equal(
    recovered.unresolved.some((entry) => (
      entry.code === 'UNSUPPORTED_EQUIPMENT_NIF'
    )),
    false,
  );

  const invalidTextureLookcodes = Array(32).fill(0);
  invalidTextureLookcodes[17] = encodeLookcode({
    model: 174,
    texture: 0,
  });
  const invalidTexture = resolveAppearance({
    lookcodes: invalidTextureLookcodes,
  });
  assert.equal(invalidTexture.attachments.length, 2);
  for (const attachment of invalidTexture.attachments) {
    assert.equal(attachment.webRenderReady, false);
    assert.equal(
      attachment.notRenderedReason,
      'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
    );
    assert.equal(
      attachment.notRenderedDetail,
      ATTACHMENT_UNRESOLVED_DETAILS.RESOURCE_INVALID,
    );
  }
});

test('动态颜色表保持原版三套槽归属、RGB 与越界诊断', () => {
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(DYNAMIC_COLOR_TABLES).map(([name, table]) => [
        name,
        {
          sourceFile: table.sourceFile,
          count: table.count,
          entries: table.entries.length,
          slots: [...table.slots],
          sourceBase: table.sourceBase,
          runtimeBase: table.runtimeBase,
        },
      ]),
    ),
    {
      hairBeard33: {
        sourceFile: 'palette_tables.json',
        count: 33,
        entries: 33,
        slots: [1, 4],
        sourceBase: '0x0081cc50',
        runtimeBase: '0x0081d22c',
      },
      body65: {
        sourceFile: 'palette_tables.json',
        count: 65,
        entries: 65,
        slots: [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
        sourceBase: '0x0081ce40',
        runtimeBase: '0x0081d2b8',
      },
      slot21_17: {
        sourceFile: 'palette_tables.json',
        count: 17,
        entries: 17,
        slots: [21],
        sourceBase: '0x0081d160',
        runtimeBase: '0x0081cdf8',
      },
    },
  );
  assert.deepEqual(getDynamicColor('body65', 16).rgb, [7, 28, 51]);
  assert.deepEqual(getDynamicColor('body65', 64).rgb, [0, 0, 0]);
  assert.equal(getDynamicColor('hairBeard33', 32).hex, '#000000');
  assert.equal(getDynamicColor('slot21_17', 16).hex, '#d6d6d6');
  assert.equal(getDynamicColor('slot21_17', 0).clearDefaultCertainty, 'unresolved');
  assert.equal(getDynamicColor('slot21_17', 17), null);
  assert.equal(getDynamicColor('hairBeard33', -1), null);
  assert.throws(() => getDynamicColor('missing', 0), /未知动态颜色表/);

  const accessoryWord = encodeLookcode({
    model: 174,
    texture: 94,
    objectColor: 33,
  });
  const lookcodes = Array(32).fill(0);
  lookcodes[17] = accessoryWord;
  const resolved = resolveAppearance({ lookcodes });
  assert.equal(resolved.colors.hairBeard.entries.length, 0);
  assert.equal(resolved.colors.body.entries.length, 0);
  assert.equal(resolved.colors.face.entries.length, 0);
  assert.equal(resolved.diagnostics.colorLookupFailures.length, 0);
  assert.equal(
    resolved.unresolved.some(
      (entry) => entry.code === 'COLOR_INDEX_OUT_OF_RANGE',
    ),
    false,
  );
});

test('未决规则、保留槽与未知选择器均显式返回，不伪造最终资源路径', () => {
  const lookcodes = Array(32).fill(0);
  lookcodes[3] = encodeLookcode({ model: 26, texture: 1 });
  lookcodes[4] = encodeLookcode({ model: 301, texture: 5 });
  lookcodes[31] = 0x12345678;
  const result = resolveAppearance({ lookcodes });

  assert.deepEqual(result.lookcodes, lookcodes);
  assert.deepEqual(result.visibleGroups, []);
  assert.equal(result.slots[3].itemSelector, null);
  assert.equal(result.slots[4].itemSelector.finalResourcePath, null);
  assert.equal(result.slots[4].itemSelector.resourceJoinCertainty, 'unresolved');
  assert.deepEqual(result.diagnostics.unknownPrimitiveModels, [
    {
      slotIndex: 3,
      equipmentSlot: 'weapon_range',
      model: 26,
      word: lookcodes[3],
    },
  ]);
  assert.deepEqual(result.diagnostics.unknownAttachmentKeys, [4]);
  assert.deepEqual(result.diagnostics.reservedNonzeroSlotIndices, [31]);

  const unresolvedCodes = result.unresolved.map((entry) => entry.code);
  for (const code of [
    'LOOKCODE_B0_SEMANTICS',
    'LOOKCODE_TRANSITION_BIT8',
    'LOOKCODE_EFFECT_SOUND',
    'TOBJECTS_SELECTOR_JOIN',
    'RESERVED_LOOKCODE_SLOTS_22_31',
    'ATTACHMENT_BRANCH_CONDITIONS',
    'COLOR_ZERO_DEFAULT_BEHAVIOR',
    'UNKNOWN_PRIMITIVE_PRESET',
    'WEAPON_ATTACHMENT_BONE_UNRESOLVED',
    'RESERVED_LOOKCODE_SLOT_NONZERO',
  ]) {
    assert.ok(unresolvedCodes.includes(code), `missing unresolved code ${code}`);
  }
  assert.equal(
    result.unresolved.find((entry) => entry.code === 'RESERVED_LOOKCODE_SLOT_NONZERO').word,
    0x12345678,
  );
  assert.equal(
    result.unresolved.find((entry) => entry.code === 'TOBJECTS_SELECTOR_JOIN').scope,
    'global',
  );
  for (const attachment of result.attachments) {
    assert.equal(attachment.finalResourcePath, null);
  }
});

test('返回数组与对象为独立副本，常量与输入均不被调用方污染', () => {
  const lookcode = encodeLookcode({ model: 1, texture: 4, objectColor: 16 });
  const input = [lookcode];
  const result = resolveAppearance({ lookcodes: input });
  assert.equal(input.length, 1);
  assert.equal(input[0], lookcode);
  assert.equal(result.lookcodes.length, 32);
  assert.equal(result.lookcodes[0], lookcode);

  result.lookcodes[0] = 0;
  result.slots[0].decoded.model = 999;
  result.visibleGroups.length = 0;
  result.colors.body.entries.length = 0;
  assert.equal(input[0], lookcode);

  const fresh = resolveAppearance({ lookcodes: input });
  assert.equal(fresh.lookcodes[0], lookcode);
  assert.equal(fresh.slots[0].decoded.model, 1);
  assert.equal(fresh.visibleGroups.length, 1);
  assert.equal(fresh.colors.body.entries.length, 1);

  const item = makeItem({
    id: 7777,
    slotMask: 2,
    model: 120,
    texture: 10,
  });
  const itemSnapshot = structuredClone(item);
  const equippedInput = [
    { item, slotName: 'weapon_R', instanceColor: 2 },
  ];
  const equippedSnapshot = structuredClone(equippedInput);
  const built = buildEquipmentLookcodes(equippedInput);
  assert.deepEqual(item, itemSnapshot);
  assert.deepEqual(equippedInput, equippedSnapshot);
  built.lookcodes[1] = 0;
  built.equippedSlots[0].decoded.model = 0;
  assert.equal(item.look.model, 120);
  assert.equal(equippedInput[0].item.look.model, 120);
  assert.equal(Object.isFrozen(PRIMITIVE_PRESETS), true);
  assert.equal(Object.isFrozen(DYNAMIC_COLOR_TABLES.body65.entries[0].rgb), true);
});
