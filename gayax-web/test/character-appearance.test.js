import assert from 'node:assert/strict';
import test from 'node:test';

import {
  APPEARANCE_RULES_SOURCE,
  ATTACHMENT_UNRESOLVED_DETAILS,
  ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
  KEY_ATTACHMENT_BONE_SOURCE,
  KEY_ATTACHMENT_MOUNT_SOURCE,
  KEY_ATTACHMENT_RULES_SOURCE,
  KEY_ATTACHMENT_TARGET_NODE_MODE,
  LOOK_NO_GEOMETRY_CAUSES,
  LOOK_NO_GEOMETRY_CODE,
  LOOK_NO_GEOMETRY_KINDS,
} from '../src/appearance.js';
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
  assert.deepEqual(appearance.noGeometryLooks, []);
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
  assert.equal(appearance.diagnostics.attachmentCount, 0);
  assert.equal(appearance.diagnostics.nonWeaponAttachmentCount, 0);
  assert.equal(
    appearance.diagnostics.webRenderableNonWeaponAttachmentCount,
    0,
  );
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    {},
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    {},
  );
  assert.equal(
    appearance.diagnostics.conditionalNonWeaponAttachmentCount,
    0,
  );
  assert.equal(appearance.diagnostics.noGeometryCount, 0);
  assert.deepEqual(appearance.diagnostics.noGeometryCauseCounts, {});
  assert.deepEqual(appearance.diagnostics.noGeometryKindCounts, {});
  assert.equal(
    appearance.diagnostics.visualSlotMissingGeometryCount,
    0,
  );
  assert.equal(
    appearance.diagnostics.attributeOnlyAccessoryNoGeometryCount,
    0,
  );
  assert.equal(appearance.diagnostics.nonVisualSlotNoGeometryCount, 0);
  assert.equal(appearance.diagnostics.weaponAttachmentCount, 2);
  assert.equal(appearance.diagnostics.visibleWeaponAttachmentCount, 2);
});

test('非武器 key 17 输出双肩稳定附件 schema 并可直接渲染', () => {
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(20756, 'armor_shoulder')],
  });
  assert.ok(appearance);
  assert.equal(appearance.weaponAttachments.length, 0);
  assert.equal(appearance.attachments.length, 2);
  assert.deepEqual(appearance.noGeometryLooks, []);
  assert.deepEqual(appearance.attachments[0], {
    kind: 'non-weapon-nif',
    itemId: 20756,
    itemName: '吸血皮护肩',
    itemCategory: 'armor',
    attachmentChannel: 'key-rule',
    sourceSlot: 17,
    sourceSlotIndex: 17,
    sourceSlotName: 'armor_shoulder',
    keySlot: 17,
    keyRule: {
      keySlot: 17,
      targetVisualSlots: [],
      targetBoneNames: ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
      targetDummyIndices: [1, 2],
      targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
      targetBoneSource: KEY_ATTACHMENT_BONE_SOURCE,
      rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      bindingCertainty: 'A-confirmed',
      conditional: false,
      conditionCertainty: 'resolved',
      condition:
        'always attaches to Dummy_shoulder_l (dummy index 1) and Dummy_shoulder_r (dummy index 2)',
      conditionInputsResolved: true,
      branchEvaluator: 'always',
      runtimeInputSemanticsCertainty: 'resolved',
    },
    ruleTargetVisualSlots: [],
    ruleTargetBoneNames: ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
    ruleTargetDummyIndices: [1, 2],
    keyRuleMapped: true,
    selectorKind: 'item-nif',
    selectorModel: 224,
    selectorTexture: 134,
    selectorPathRule: 'data/item/%04d.nif',
    meshUrl: '/api/appearance-assets/meshes/0224.json?texture=0134',
    textureUrl: '/api/appearance-assets/textures/0134.png',
    protocolLookcode: 941720108,
    sourceWord: 941720108,
    targetVisualSlots: [],
    targetVisualSlotNames: [],
    targetBoneName: 'Dummy_shoulder_l',
    targetBoneNames: ['Dummy_shoulder_l'],
    targetBoneSource: KEY_ATTACHMENT_BONE_SOURCE,
    mountSource: KEY_ATTACHMENT_MOUNT_SOURCE,
    targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
    conditional: false,
    conditionCertainty: 'resolved',
    condition:
      'always attaches to Dummy_shoulder_l (dummy index 1) and Dummy_shoulder_r (dummy index 2)',
    branchSelected: true,
    branchConditionResult: 'always',
    visible: true,
    protocolRenderReady: true,
    keySlotMappingCertainty: 'resolved',
    bindingCertainty: 'A-confirmed',
    rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
    resourceJoinCertainty: 'resolved-web',
    finalResourcePath: null,
    hasNoGeometry: false,
    noGeometryCause: null,
    noGeometryKind: null,
    visualGeometryExpected: false,
    isAttributeOnlyAccessory: false,
    webRenderReady: true,
    notRenderedReason: null,
    notRenderedDetail: null,
  });
  assert.deepEqual(appearance.attachments[1], {
    ...appearance.attachments[0],
    targetBoneName: 'Dummy_shoulder_r',
    targetBoneNames: ['Dummy_shoulder_r'],
  });
  assert.equal(appearance.diagnostics.attachmentCount, 2);
  assert.equal(appearance.diagnostics.nonWeaponAttachmentRecordCount, 2);
  assert.equal(appearance.diagnostics.nonWeaponAttachmentCount, 2);
  assert.equal(
    appearance.diagnostics.webRenderableNonWeaponAttachmentCount,
    2,
  );
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    {},
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    {},
  );
  assert.equal(
    appearance.diagnostics.conditionalNonWeaponAttachmentCount,
    0,
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    {
      Dummy_shoulder_l: 1,
      Dummy_shoulder_r: 1,
    },
  );
  assert.equal(appearance.diagnostics.noGeometryCount, 0);
  assert.equal(
    appearance.unresolved.filter(
      (entry) => entry.code === 'ATTACHMENT_KEY_SLOT_MAPPING_UNRESOLVED',
    ).length,
    0,
  );
  assert.equal(appearance.unresolved.some((entry) => (
    entry.code === 'ITEM_KEY_ATTACHMENT_NOT_RENDERED'
    && entry.scope === 'web-renderer'
  )), false);
});

test('key 5/6/7/9/10/16/17 真实装备均输出确认挂点、NIF URL 与纹理 URL', () => {
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      row(10346, 'ear_L'),
      row(5020, 'ear_R'),
      row(10428, 'neck'),
      row(5021, 'wrist_L'),
      row(5015, 'wrist_R'),
      row(20747, 'armor_head'),
      row(20756, 'armor_shoulder'),
    ],
  });
  assert.ok(appearance);
  assert.equal(appearance.attachments.length, 8);
  assert.deepEqual(
    appearance.attachments.map((entry) => [
      entry.keySlot,
      entry.sourceSlotName,
      entry.targetBoneName,
      entry.selectorModel,
      entry.selectorTexture,
      entry.webRenderReady,
      entry.meshUrl,
      entry.textureUrl,
    ]),
    [
      [
        5,
        'ear_L',
        'Dummy_ear_l',
        234,
        49,
        true,
        '/api/appearance-assets/meshes/0234.json?texture=0049',
        '/api/appearance-assets/textures/0049.png',
      ],
      [
        6,
        'ear_R',
        'Dummy_ear_r',
        236,
        49,
        true,
        '/api/appearance-assets/meshes/0236.json?texture=0049',
        '/api/appearance-assets/textures/0049.png',
      ],
      [
        7,
        'neck',
        'Dummy_necklace',
        231,
        49,
        true,
        '/api/appearance-assets/meshes/0231.json?texture=0049',
        '/api/appearance-assets/textures/0049.png',
      ],
      [
        9,
        'wrist_L',
        'Dummy_wrist_l',
        237,
        55,
        true,
        '/api/appearance-assets/meshes/0237.json?texture=0055',
        '/api/appearance-assets/textures/0055.png',
      ],
      [
        10,
        'wrist_R',
        'Dummy_wrist_r',
        237,
        55,
        true,
        '/api/appearance-assets/meshes/0237.json?texture=0055',
        '/api/appearance-assets/textures/0055.png',
      ],
      [
        16,
        'armor_head',
        'Dummy_helm',
        241,
        55,
        true,
        '/api/appearance-assets/meshes/0241.json?texture=0055',
        '/api/appearance-assets/textures/0055.png',
      ],
      [
        17,
        'armor_shoulder',
        'Dummy_shoulder_l',
        224,
        134,
        true,
        '/api/appearance-assets/meshes/0224.json?texture=0134',
        '/api/appearance-assets/textures/0134.png',
      ],
      [
        17,
        'armor_shoulder',
        'Dummy_shoulder_r',
        224,
        134,
        true,
        '/api/appearance-assets/meshes/0224.json?texture=0134',
        '/api/appearance-assets/textures/0134.png',
      ],
    ],
  );
  for (const attachment of appearance.attachments) {
    assert.equal(attachment.targetNodeMode, KEY_ATTACHMENT_TARGET_NODE_MODE);
    assert.equal(attachment.targetBoneSource, KEY_ATTACHMENT_BONE_SOURCE);
    assert.equal(attachment.mountSource, KEY_ATTACHMENT_MOUNT_SOURCE);
    assert.equal(attachment.rulesSource, KEY_ATTACHMENT_RULES_SOURCE);
    assert.equal(attachment.bindingCertainty, 'A-confirmed');
    assert.equal(attachment.keySlotMappingCertainty, 'resolved');
    assert.equal(attachment.notRenderedReason, null);
  }
  assert.equal(appearance.diagnostics.attachmentCount, 8);
  assert.equal(appearance.diagnostics.webRenderableNonWeaponAttachmentCount, 8);
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    {
      Dummy_ear_l: 1,
      Dummy_ear_r: 1,
      Dummy_necklace: 1,
      Dummy_wrist_l: 1,
      Dummy_wrist_r: 1,
      Dummy_helm: 1,
      Dummy_shoulder_l: 1,
      Dummy_shoulder_r: 1,
    },
  );
  assert.deepEqual(appearance.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
});

test('key 16 在 Hood 激活时跳过 helm，未映射 key 槽保持诊断', () => {
  const readyHelm = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(20747, 'armor_head')],
  });
  assert.ok(readyHelm);
  assert.equal(readyHelm.attachments.length, 1);
  const helmAttachment = readyHelm.attachments[0];
  assert.equal(helmAttachment.itemId, 20747);
  assert.equal(helmAttachment.itemName, '权威王冠');
  assert.deepEqual(helmAttachment.targetVisualSlots, []);
  assert.deepEqual(helmAttachment.targetVisualSlotNames, []);
  assert.equal(helmAttachment.conditional, true);
  assert.equal(helmAttachment.conditionCertainty, 'resolved');
  assert.equal(helmAttachment.targetBoneName, 'Dummy_helm');
  assert.deepEqual(helmAttachment.targetBoneNames, ['Dummy_helm']);
  assert.deepEqual(helmAttachment.ruleTargetBoneNames, ['Dummy_helm']);
  assert.equal(helmAttachment.mountSource, KEY_ATTACHMENT_MOUNT_SOURCE);
  assert.equal(helmAttachment.visible, true);
  assert.equal(helmAttachment.protocolRenderReady, true);
  assert.equal(helmAttachment.webRenderReady, true);
  assert.equal(helmAttachment.branchSelected, true);
  assert.equal(helmAttachment.branchConditionResult, 'no-primitive-hood');
  assert.equal(helmAttachment.notRenderedReason, null);
  assert.equal(helmAttachment.notRenderedDetail, null);
  assert.equal(
    readyHelm.diagnostics.conditionalNonWeaponAttachmentCount,
    1,
  );
  assert.equal(readyHelm.diagnostics.skippedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    readyHelm.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    { Dummy_helm: 1 },
  );
  assert.equal(
    readyHelm.unresolved.some(
      (entry) => entry.code === 'ATTACHMENT_BRANCH_CONDITION',
    ),
    false,
  );

  const hooded = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      row(20747, 'armor_head'),
      row(1217, 'surcoat'),
    ],
  });
  assert.ok(hooded);
  assert.equal(hooded.attachments.length, 1);
  const skippedHelm = hooded.attachments[0];
  assert.equal(skippedHelm.itemId, 20747);
  assert.equal(skippedHelm.conditional, true);
  assert.equal(skippedHelm.conditionCertainty, 'resolved');
  assert.equal(skippedHelm.visible, true);
  assert.equal(skippedHelm.protocolRenderReady, false);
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
  assert.ok(hooded.visibleGroups.includes('Hood'));
  assert.ok(hooded.visibleGroups.includes('Mantle'));
  assert.equal(
    hooded.diagnostics.conditionalNonWeaponAttachmentCount,
    1,
  );
  assert.equal(hooded.diagnostics.skippedNonWeaponAttachmentCount, 1);
  assert.equal(hooded.diagnostics.primitiveHoodArmed, true);
  assert.deepEqual(hooded.diagnostics.primitiveHoodSlotIndices, [13]);
  assert.deepEqual(hooded.diagnostics.nonWeaponAttachmentTargetBoneCounts, {});
  assert.deepEqual(
    hooded.diagnostics.nonWeaponAttachmentBranchSkipCounts,
    {
      [ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM]: 1,
    },
  );
  assert.deepEqual(
    hooded.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    { [ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED]: 1 },
  );
  assert.deepEqual(
    hooded.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    { [ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM]: 1 },
  );
  assert.equal(hooded.diagnostics.keyAttachmentBranchSkips.length, 1);
  assert.equal(hooded.diagnostics.keyAttachmentBranchSkips[0].slot, 16);
  assert.equal(
    hooded.unresolved.some(
      (entry) => entry.code === 'ATTACHMENT_BRANCH_CONDITION',
    ),
    false,
  );
  assert.equal(
    hooded.unresolved.some(
      (entry) => entry.code === 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
    ),
    false,
  );

  const customItems = new Map([
    [99004, {
      id: 99004,
      name: '未映射胸甲',
      category: 'armor',
      equipmentSlotMask: 1n << 18n,
      look: {
        model: 224,
        texture: 134,
        effect: 0,
        sound: 0,
        transition: 0,
        objectColor: 0,
        feature: 0,
      },
    }],
  ]);
  const unmapped = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(99004, 'armor_chest')],
    lookupItem: (itemId) => customItems.get(Number(itemId)) ?? null,
  });
  assert.ok(unmapped);
  assert.equal(unmapped.attachments.length, 1);
  const unmappedAttachment = unmapped.attachments[0];
  assert.equal(unmappedAttachment.sourceSlotName, 'armor_chest');
  assert.equal(unmappedAttachment.keyRule, null);
  assert.equal(unmappedAttachment.keyRuleMapped, false);
  assert.deepEqual(unmappedAttachment.targetVisualSlots, []);
  assert.deepEqual(unmappedAttachment.targetVisualSlotNames, []);
  assert.equal(unmappedAttachment.targetBoneName, null);
  assert.deepEqual(unmappedAttachment.targetBoneNames, []);
  assert.deepEqual(unmappedAttachment.ruleTargetBoneNames, []);
  assert.equal(unmappedAttachment.targetBoneSource, null);
  assert.equal(unmappedAttachment.mountSource, null);
  assert.equal(unmappedAttachment.targetNodeMode, 'unresolved');
  assert.equal(unmappedAttachment.visible, false);
  assert.equal(unmappedAttachment.protocolRenderReady, false);
  assert.equal(unmappedAttachment.webRenderReady, false);
  assert.equal(unmappedAttachment.branchSelected, false);
  assert.equal(unmappedAttachment.branchConditionResult, 'unmapped');
  assert.equal(
    unmappedAttachment.notRenderedReason,
    'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
  );
  assert.equal(
    unmappedAttachment.notRenderedDetail,
    ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED,
  );
  assert.deepEqual(
    unmapped.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    { [ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED]: 1 },
  );
  assert.ok(unmapped.unresolved.some((entry) => (
    entry.code === 'ITEM_KEY_ATTACHMENT_UNMAPPED'
    && entry.slot === 18
  )));
});

test('真实无几何装备区分视觉槽缺失与纯属性饰品且不改变可见组', () => {
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      row(10806, 'armor_head'),
      row(20740, 'finger_L'),
      row(900, 'weapon_ammo'),
    ],
  });
  assert.ok(appearance);
  assert.equal(appearance.attachments.length, 0);
  assert.deepEqual(appearance.visibleGroups, [
    'Hair01',
    'Head',
    'Ears',
    'Robebody',
    'Longskirt',
    'Gloves01',
    'Boots',
  ]);
  assert.deepEqual(
    appearance.noGeometryLooks.map((entry) => ({
      code: entry.code,
      slotIndex: entry.slotIndex,
      slotName: entry.slotName,
      itemId: entry.itemId,
      itemName: entry.itemName,
      itemCategory: entry.itemCategory,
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
        itemCategory: 'weapon',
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
        itemCategory: 'accessory',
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
        itemCategory: 'accessory',
        selectorModel: 0,
        selectorTexture: 0,
        noGeometryCause: LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        noGeometryKind: LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
        visualGeometryExpected: true,
        isAttributeOnlyAccessory: false,
      },
    ],
  );
  assert.deepEqual(
    appearance.equippedSlots.map((entry) => [
      entry.slotIndex,
      entry.hasNoGeometry,
      entry.noGeometryCause,
      entry.noGeometryKind,
    ]),
    [
      [
        4,
        true,
        LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT,
      ],
      [
        11,
        true,
        LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY,
      ],
      [
        16,
        true,
        LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
        LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
      ],
    ],
  );
  const noGeometryUnresolved = appearance.unresolved.filter(
    (entry) => entry.code === LOOK_NO_GEOMETRY_CODE,
  );
  assert.equal(noGeometryUnresolved.length, 3);
  const head = noGeometryUnresolved.find((entry) => entry.slot === 16);
  assert.deepEqual(head, {
    code: LOOK_NO_GEOMETRY_CODE,
    scope: 'web-renderer',
    slot: 16,
    targetVisualSlot: null,
    message:
      '装备 10806（腐烂头装饰带）位于 armor_head，look.model=0、look.texture=0，'
      + '无法生成装备外观几何（visual-slot-missing-geometry）。',
    itemId: 10806,
    itemName: '腐烂头装饰带',
    selectorModel: 0,
    selectorTexture: 0,
    noGeometryCause: LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO,
    noGeometryKind: LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
    visualGeometryExpected: true,
    isAttributeOnlyAccessory: false,
  });
  assert.equal(appearance.diagnostics.noGeometryCount, 3);
  assert.deepEqual(appearance.diagnostics.noGeometryCauseCounts, {
    [LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO]: 3,
  });
  assert.deepEqual(appearance.diagnostics.noGeometryKindCounts, {
    [LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT]: 1,
    [LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY]: 1,
    [LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY]: 1,
  });
  assert.equal(appearance.diagnostics.visualSlotMissingGeometryCount, 1);
  assert.equal(
    appearance.diagnostics.attributeOnlyAccessoryNoGeometryCount,
    1,
  );
  assert.equal(appearance.diagnostics.nonVisualSlotNoGeometryCount, 1);
  assert.equal(appearance.diagnostics.attachmentCount, 0);
  assert.equal(appearance.diagnostics.webRenderableNonWeaponAttachmentCount, 0);
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
});

test('无几何附件分别报告 MODEL_ZERO 与 TEXTURE_ZERO 且不生成资源 URL', () => {
  const customItems = new Map([
    [99001, {
      id: 99001,
      name: '零模型头饰',
      category: 'armor',
      equipmentSlotMask: 1n << 16n,
      look: {
        model: 0,
        texture: 5,
        effect: 0,
        sound: 0,
        transition: 0,
        objectColor: 0,
        feature: 0,
      },
    }],
    [99002, {
      id: 99002,
      name: '零纹理护肩',
      category: 'armor',
      equipmentSlotMask: 1n << 17n,
      look: {
        model: 150,
        texture: 0,
        effect: 0,
        sound: 0,
        transition: 0,
        objectColor: 0,
        feature: 0,
      },
    }],
  ]);
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      row(99002, 'armor_shoulder'),
      row(99001, 'armor_head'),
    ],
    lookupItem: (itemId) => customItems.get(Number(itemId)) ?? null,
  });
  assert.ok(appearance);
  assert.deepEqual(
    appearance.noGeometryLooks.map((entry) => [
      entry.slotName,
      entry.selectorModel,
      entry.selectorTexture,
      entry.noGeometryCause,
    ]),
    [
      ['armor_head', 0, 5, LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO],
      ['armor_shoulder', 150, 0, LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO],
    ],
  );
  assert.equal(appearance.attachments.length, 2);
  for (const [index, shoulder] of appearance.attachments.entries()) {
    const expectedBone = index === 0
      ? 'Dummy_shoulder_l'
      : 'Dummy_shoulder_r';
    assert.equal(shoulder.itemId, 99002);
    assert.equal(shoulder.meshUrl, null);
    assert.equal(shoulder.textureUrl, null);
    assert.equal(shoulder.targetBoneName, expectedBone);
    assert.deepEqual(shoulder.targetBoneNames, [expectedBone]);
    assert.deepEqual(
      shoulder.ruleTargetBoneNames,
      ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
    );
    assert.equal(shoulder.targetNodeMode, KEY_ATTACHMENT_TARGET_NODE_MODE);
    assert.equal(shoulder.hasNoGeometry, true);
    assert.equal(shoulder.noGeometryCause, LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO);
    assert.equal(
      shoulder.noGeometryKind,
      LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY,
    );
    assert.equal(shoulder.visualGeometryExpected, true);
    assert.equal(shoulder.isAttributeOnlyAccessory, false);
    assert.equal(shoulder.webRenderReady, false);
    assert.equal(shoulder.notRenderedReason, LOOK_NO_GEOMETRY_CODE);
    assert.equal(
      shoulder.notRenderedDetail,
      LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO,
    );
  }
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    { [LOOK_NO_GEOMETRY_CODE]: 2 },
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    { [LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO]: 2 },
  );
  assert.deepEqual(appearance.diagnostics.nonWeaponAttachmentTargetBoneCounts, {});
  assert.deepEqual(appearance.diagnostics.noGeometryCauseCounts, {
    [LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO]: 1,
    [LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO]: 1,
  });
  assert.equal(appearance.diagnostics.noGeometryCount, 2);
  assert.equal(appearance.diagnostics.visualSlotMissingGeometryCount, 2);
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 2);
});

test('非武器附件遇到已恢复 NIF 模型时进入可渲染状态', () => {
  const customItems = new Map([
    [99003, {
      id: 99003,
      name: '恢复后的护肩',
      category: 'armor',
      equipmentSlotMask: 1n << 17n,
      look: {
        model: 135,
        texture: 10,
        effect: 0,
        sound: 0,
        transition: 0,
        objectColor: 0,
        feature: 0,
      },
    }],
  ]);
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [row(99003, 'armor_shoulder')],
    lookupItem: (itemId) => customItems.get(Number(itemId)) ?? null,
  });
  assert.ok(appearance);
  assert.equal(appearance.attachments.length, 2);
  for (const [index, attachment] of appearance.attachments.entries()) {
    const expectedBone = index === 0
      ? 'Dummy_shoulder_l'
      : 'Dummy_shoulder_r';
    assert.equal(attachment.selectorModel, 135);
    assert.equal(attachment.selectorTexture, 10);
    assert.equal(
      attachment.meshUrl,
      '/api/appearance-assets/meshes/0135.json?texture=0010',
    );
    assert.equal(
      attachment.textureUrl,
      '/api/appearance-assets/textures/0010.png',
    );
    assert.deepEqual(attachment.targetVisualSlots, []);
    assert.equal(attachment.targetBoneName, expectedBone);
    assert.deepEqual(attachment.targetBoneNames, [expectedBone]);
    assert.deepEqual(
      attachment.ruleTargetBoneNames,
      ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
    );
    assert.equal(attachment.targetNodeMode, KEY_ATTACHMENT_TARGET_NODE_MODE);
    assert.equal(attachment.keySlotMappingCertainty, 'resolved');
    assert.equal(attachment.bindingCertainty, 'A-confirmed');
    assert.equal(attachment.webRenderReady, true);
    assert.equal(attachment.notRenderedReason, null);
    assert.equal(attachment.notRenderedDetail, null);
  }
  assert.equal(appearance.diagnostics.nonWeaponAttachmentCount, 2);
  assert.equal(appearance.diagnostics.webRenderableNonWeaponAttachmentCount, 2);
  assert.equal(appearance.diagnostics.unrenderedNonWeaponAttachmentCount, 0);
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedReasonCounts,
    {},
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentUnrenderedDetailCounts,
    {},
  );
  assert.deepEqual(
    appearance.diagnostics.nonWeaponAttachmentTargetBoneCounts,
    {
      Dummy_shoulder_l: 1,
      Dummy_shoulder_r: 1,
    },
  );
  assert.equal(
    appearance.unresolved.some((entry) => (
      entry.code === 'UNSUPPORTED_EQUIPMENT_NIF'
      || entry.code === 'ITEM_KEY_ATTACHMENT_NOT_RENDERED'
    )),
    false,
  );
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
