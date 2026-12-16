export const APPEARANCE_RULES_SOURCE = 'gayax-client+zoned-e40';
export const KEY_ATTACHMENT_RULES_SOURCE =
  'gayax-client-FUN_00428c10+dummy-map';
export const KEY_ATTACHMENT_BONE_SOURCE =
  'gayax.bin 0x4271f6-0x427362 Dummy_* binding table';
export const KEY_ATTACHMENT_TARGET_NODE_MODE = 'character-skeleton-dummy';
export const KEY_ATTACHMENT_MOUNT_SOURCE = 'gayax-character-skeleton-dummy';
export const ITEM_KEY_ATTACHMENT_NOT_RENDERED =
  'ITEM_KEY_ATTACHMENT_NOT_RENDERED';
export const ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED =
  'ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED';

export const LOOKCODE_WORD_SLOTS = 32;
export const CLIENT_LOOKCODE_SLOTS = 22;
export const LOOKCODE_UINT32_MAX = 0xffffffff;

export const LOOK_NO_GEOMETRY_CODE = 'ITEM_LOOK_HAS_NO_GEOMETRY';

export const LOOK_NO_GEOMETRY_CAUSES = Object.freeze({
  MODEL_AND_TEXTURE_ZERO: 'MODEL_AND_TEXTURE_ZERO',
  MODEL_ZERO: 'MODEL_ZERO',
  TEXTURE_ZERO: 'TEXTURE_ZERO',
});

export const LOOK_NO_GEOMETRY_KINDS = Object.freeze({
  VISUAL_SLOT_MISSING_GEOMETRY: 'visual-slot-missing-geometry',
  ATTRIBUTE_ONLY_ACCESSORY: 'attribute-only-accessory',
  NON_VISUAL_SLOT: 'non-visual-slot',
});

export const ATTACHMENT_UNRESOLVED_DETAILS = Object.freeze({
  CONDITIONAL_BRANCH: 'ATTACHMENT_BRANCH_CONDITION_UNRESOLVED',
  HOOD_PRIMITIVE_OVERRIDES_HELM: 'ATTACHMENT_HOOD_PRIMITIVE_OVERRIDES_HELM',
  KEY_SLOT_MAPPING_UNCONFIRMED: 'ATTACHMENT_KEY_SLOT_MAPPING_UNCONFIRMED',
  KEY_RULE_UNMAPPED: 'ATTACHMENT_KEY_RULE_UNMAPPED',
  TARGET_BONE_UNRESOLVED: 'ATTACHMENT_TARGET_BONE_UNRESOLVED',
  RESOURCE_INVALID: 'ATTACHMENT_RESOURCE_INVALID',
  INACTIVE: 'ATTACHMENT_INACTIVE',
});

export const EQUIPMENT_SLOT_LABELS = Object.freeze([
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
]);

const VISUAL_GEOMETRY_EQUIPMENT_SLOTS = new Set([
  'weapon_L',
  'weapon_R',
  'weapon_2hand',
  'weapon_range',
  'chest',
  'legs',
  'surcoat',
  'armor_head',
  'armor_shoulder',
  'armor_chest',
  'armor_hand',
  'armor_feet',
  'armor_legs',
]);

const ATTRIBUTE_ONLY_ACCESSORY_SLOTS = new Set([
  'ear_L',
  'ear_R',
  'neck',
  'wrist_L',
  'wrist_R',
  'finger_L',
  'finger_R',
  'waist',
]);

export const RESERVED_LOOKCODE_SLOT_INDICES = Object.freeze(
  Array.from(
    { length: LOOKCODE_WORD_SLOTS - CLIENT_LOOKCODE_SLOTS },
    (_, index) => CLIENT_LOOKCODE_SLOTS + index,
  ),
);

function visualSlot(index, key, name, options = {}) {
  return Object.freeze({
    index,
    key,
    name,
    colorTable: options.colorTable ?? 'body65',
    renderMode: options.renderMode ?? 1,
    specialPath: options.specialPath ?? null,
  });
}

export const VISUAL_SLOT_DEFINITIONS = Object.freeze([
  visualSlot(0, 'root', 'Root', { specialPath: 'root-reset' }),
  visualSlot(1, 'hair', 'Hair', { colorTable: 'hairBeard33' }),
  visualSlot(2, 'head', 'Head'),
  visualSlot(3, 'ears', 'Ears'),
  visualSlot(4, 'beard', 'Beard', { colorTable: 'hairBeard33' }),
  visualSlot(5, 'body', 'Body'),
  visualSlot(6, 'legs', 'Legs', { renderMode: 2 }),
  visualSlot(7, 'hands', 'Hands'),
  visualSlot(8, 'feet', 'Feet'),
  visualSlot(9, 'robebody', 'Robebody', { specialPath: 'robe-body-override' }),
  visualSlot(10, 'longskirt', 'Longskirt', { renderMode: 2 }),
  visualSlot(11, 'shortskirt', 'Shortskirt', { renderMode: 2 }),
  visualSlot(12, 'gloves01', 'Gloves01', { specialPath: 'glove-group' }),
  visualSlot(13, 'gloves02', 'Gloves02', { specialPath: 'glove-group' }),
  visualSlot(14, 'gloves03', 'Gloves03', { specialPath: 'glove-group' }),
  visualSlot(15, 'boots', 'Boots', { specialPath: 'boot-group' }),
  visualSlot(16, 'boots2', 'Boots2', { specialPath: 'boot-group' }),
  visualSlot(17, 'boots3', 'Boots3', { specialPath: 'boot-group' }),
  visualSlot(18, 'surcoat', 'Surcoat'),
  visualSlot(19, 'mantle', 'Mantle'),
  visualSlot(20, 'hood', 'Hood', { renderMode: 2, specialPath: 'hood-feature' }),
  visualSlot(21, 'all', 'All', {
    colorTable: 'slot21_17',
    specialPath: 'face-all',
  }),
]);

export const PRIMITIVE_PRESETS = Object.freeze([
  Object.freeze([]),
  Object.freeze([5]),
  Object.freeze([5, 11]),
  Object.freeze([6]),
  Object.freeze([7]),
  Object.freeze([12]),
  Object.freeze([8]),
  Object.freeze([15]),
  Object.freeze([9]),
  Object.freeze([9, 10]),
  Object.freeze([10]),
  Object.freeze([11, 6]),
  Object.freeze([18]),
  Object.freeze([19]),
  Object.freeze([19, 20]),
  Object.freeze([19, 20]),
  Object.freeze([2]),
  Object.freeze([5, 6]),
  Object.freeze([13]),
  Object.freeze([14]),
  Object.freeze([5, 7]),
  Object.freeze([6, 8]),
  Object.freeze([6, 8, 11]),
  Object.freeze([16]),
  Object.freeze([17]),
  Object.freeze([11]),
]);

export const WEAPON_ACTIVE_GROUPS = Object.freeze([
  Object.freeze({
    activeWeapon: 0,
    key: 'one-handed',
    slotIndices: Object.freeze([0, 1]),
    slotNames: Object.freeze(['weapon_L', 'weapon_R']),
    conflictPriority: 3,
  }),
  Object.freeze({
    activeWeapon: 1,
    key: 'two-handed',
    slotIndices: Object.freeze([2]),
    slotNames: Object.freeze(['weapon_2hand']),
    conflictPriority: 1,
  }),
  Object.freeze({
    activeWeapon: 2,
    key: 'ranged',
    slotIndices: Object.freeze([3, 4]),
    slotNames: Object.freeze(['weapon_range', 'weapon_ammo']),
    conflictPriority: 2,
  }),
]);

export const WEAPON_SLOT_TO_ACTIVE_WEAPON = Object.freeze({
  weapon_L: 0,
  weapon_R: 0,
  weapon_2hand: 1,
  weapon_range: 2,
  weapon_ammo: 2,
});

export const APPEARANCE_WEB_INTEGRATION = Object.freeze({
  status: 'partial',
  basePresetSource: 'web-replica-temporary',
  connected: Object.freeze([
    Object.freeze({
      key: 'equipment-primitive-outline',
      label: '装备驱动真实 primitive 轮廓',
      detail:
        '登录、装备与卸下时重算可见组；真实角色模型按互斥服装家族切换 Body/Robebody、Legs/Longskirt/Shortskirt、手套与靴子部件。',
    }),
    Object.freeze({
      key: 'equipment-texture-selectors',
      label: '真实装备贴图绑到可见组',
      detail:
        '装备 look.texture 选择 112 张已导入 PNG，并按 subPrimitive 组绑定到角色网格；DDS 派生贴图也进入同一选择器。',
    }),
    Object.freeze({
      key: 'lookcode-sync',
      label: '32 槽 lookcode 与主动武器组同步',
      detail:
        '在线实体携带 appearance；装备/卸下立即推送 player.updated 与 world.snapshot，断线重连从库存重新派生 32 槽 lookcode、activeWeapon、颜色与诊断。',
    }),
    Object.freeze({
      key: 'dynamic-color-data',
      label: '动态颜色表、实例覆盖与 GPU 乘法近似',
      detail:
        '三套原版颜色表、1..63 实例颜色覆盖、最终 hex/rgb 与越界诊断随 appearance 同步；非零颜色索引已在 WebGL 片元着色器中按 web-replica-temporary 的 gpu-multiply-approximation 方式染色。',
    }),
    Object.freeze({
      key: 'weapon-shield-skeleton-attachments',
      label: '武器、盾牌与已确认 key 槽 NIF 骨架挂接',
      detail:
        'weapon_L/R、weapon_2hand 与 weapon_range 按 FUN_00428c10 挂到 Dummy_weapon_l/r、Dummy_shield（weapon_range 固定 Dummy_weapon_l）；key 5/6/7/9/10/17 直接挂 Dummy_ear_l/r、Dummy_necklace、Dummy_wrist_l/r 与双 Dummy_shoulder_l/r，key 16 在未激活 primitive Hood 时挂 Dummy_helm。缺失挂点或不可解析 NIF 不伪造。',
    }),
  ]),
  unresolved: Object.freeze([
    Object.freeze({
      code: 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
      label: '未映射的非武器 key 槽附件尚未挂接',
      detail:
        '无映射的 key 槽（例如 armor_chest 等）继续保留诊断且不渲染；已确认的 key 5/6/7/9/10/16/17 改由角色骨架 Dummy_* 挂点渲染，不再误绑服装视觉槽。',
    }),
    Object.freeze({
      code: 'DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED',
      label: '原版动态颜色精确混合公式尚未闭合',
      detail:
        '当前只对非零颜色索引执行 GPU 乘法近似；原版 replace/multiply/diffuse 混合选择、索引 0 的清除语义与材质参数组合仍未证实，不能视为原版精确染色。',
    }),
    Object.freeze({
      code: 'TOBJECTS_JOIN_UNRESOLVED',
      label: 'TObjects 独立装备资源链尚未闭合',
      detail:
        'Resource/TObjects/objects.grs 的 ge_*/es_* NIF、objects.txt 组索引与内部材质槽 join 尚未恢复并导入。',
    }),
    Object.freeze({
      code: 'BASE_LOOKCODE_PRESETS_NOT_MERGED',
      label: 'lookcode.txt 基础预设已解析但尚未合并到运行时',
      detail:
        '73 条记录已归档为 19 块（36 条职业记录 + 37 条种族/性别记录）并可合成诊断预设，但 runtimeApplied=false；零值槽的最终回退/清除语义未闭合，当前基础服装仍来自 web-replica-temporary 八组默认策略。',
    }),
    Object.freeze({
      code: 'NPC_APPEARANCE_NOT_CONNECTED',
      label: '服务类与特殊 NPC 完整换装尚未闭合',
      detail:
        '战斗人形怪已按保证穿戴掉落派生可见组、贴图与附件；服务职能 NPC 与特殊模型仍保留基础默认外观，没有闭合全部 NPC 职责/装备换装。',
    }),
    Object.freeze({
      code: 'CONDITIONAL_LOOKCODE_SLOTS_UNRESOLVED',
      label: 'key 0/1/2 运行时输入与 bit8/effect/sound 语义未闭合',
      detail:
        'key 0/1/2 的 FUN_00428c10 控制流与目标 Dummy 已确认，key 16 已按 primitive Hood 分支；param4/param5 的真实运行时状态语义与 transition bit8、effect、sound 仍保留 unresolved，Web 继续采用明确标注的临时手持策略。',
    }),
  ]),
});

function itemKeyAttachmentRule({
  keySlot,
  targetBoneMounts,
  conditional = false,
  conditionCertainty = 'resolved',
  condition,
  conditionInputsResolved = true,
  branchEvaluator = 'always',
  runtimeInputSemanticsCertainty = 'resolved',
  branches = [],
}) {
  const frozenMounts = targetBoneMounts.map((mount) => Object.freeze({ ...mount }));
  return Object.freeze({
    keySlot,
    targetVisualSlots: Object.freeze([]),
    targetBoneNames: Object.freeze(
      frozenMounts.map((mount) => mount.boneName),
    ),
    targetDummyIndices: Object.freeze(
      frozenMounts.map((mount) => mount.dummyIndex),
    ),
    targetBoneMounts: Object.freeze(frozenMounts),
    targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
    targetBoneSource: KEY_ATTACHMENT_BONE_SOURCE,
    rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
    bindingCertainty: 'A-confirmed',
    conditional,
    conditionCertainty,
    condition,
    conditionInputsResolved,
    branchEvaluator,
    runtimeInputSemanticsCertainty,
    branches: Object.freeze(branches.map((branch) => Object.freeze({
      branchId: branch.branchId,
      condition: branch.condition,
      targetBoneName: branch.targetBoneName ?? null,
      targetDummyIndex: branch.targetDummyIndex ?? null,
    }))),
  });
}

const CLIENT_WEAPON_L_BRANCHES = Object.freeze([
  Object.freeze({
    branchId: 'shield-body-motion',
    condition: 'param4 === 0 && feature === 2',
    targetBoneName: 'Dummy_shield',
    targetDummyIndex: 5,
  }),
  Object.freeze({
    branchId: 'weapon-l-body-motion',
    condition:
      '(param5 !== 0 || feature === 1) && (param4 & 0xffff) === 0x8000',
    targetBoneName: 'Dummy_weapon_l',
    targetDummyIndex: 3,
  }),
  Object.freeze({
    branchId: 'waist-r-stowed',
    condition: 'feature === 0',
    targetBoneName: 'Dummy_waist_r',
    targetDummyIndex: 7,
  }),
  Object.freeze({
    branchId: 'skip',
    condition: 'otherwise',
    targetBoneName: null,
    targetDummyIndex: null,
  }),
]);

const CLIENT_WEAPON_R_BRANCHES = Object.freeze([
  Object.freeze({
    branchId: 'waist-l-stowed',
    condition: 'param5 === 0 && feature !== 1',
    targetBoneName: 'Dummy_waist_l',
    targetDummyIndex: 6,
  }),
  Object.freeze({
    branchId: 'weapon-r-body-motion',
    condition: 'param4 === 0 || (param4 & 0xffff) === 0x8000',
    targetBoneName: 'Dummy_weapon_r',
    targetDummyIndex: 4,
  }),
  Object.freeze({
    branchId: 'skip',
    condition: 'feature === 1',
    targetBoneName: null,
    targetDummyIndex: null,
  }),
  Object.freeze({
    branchId: 'waist-l-fallback',
    condition: 'otherwise',
    targetBoneName: 'Dummy_waist_l',
    targetDummyIndex: 6,
  }),
]);

const CLIENT_WEAPON_2H_BRANCHES = Object.freeze([
  Object.freeze({
    branchId: 'back-r-stowed',
    condition: 'param5 === 0 && feature !== 1',
    targetBoneName: 'Dummy_back_r',
    targetDummyIndex: 9,
  }),
  Object.freeze({
    branchId: 'weapon-r-body-motion',
    condition:
      '(param4 & 0xffff) === 0x0001 || (param4 & 0xffff) === 0x8001',
    targetBoneName: 'Dummy_weapon_r',
    targetDummyIndex: 4,
  }),
  Object.freeze({
    branchId: 'skip',
    condition: 'feature === 1',
    targetBoneName: null,
    targetDummyIndex: null,
  }),
  Object.freeze({
    branchId: 'back-r-fallback',
    condition: 'otherwise',
    targetBoneName: 'Dummy_back_r',
    targetDummyIndex: 9,
  }),
]);

const CLIENT_RANGE_WEAPON_BRANCHES = Object.freeze([
  Object.freeze({
    branchId: 'weapon-l-always',
    condition: 'always',
    targetBoneName: 'Dummy_weapon_l',
    targetDummyIndex: 3,
  }),
]);

export const ITEM_KEY_ATTACHMENT_RULES = Object.freeze({
  0: itemKeyAttachmentRule({
    keySlot: 0,
    targetBoneMounts: [
      { dummyIndex: 5, boneName: 'Dummy_shield' },
      { dummyIndex: 3, boneName: 'Dummy_weapon_l' },
      { dummyIndex: 7, boneName: 'Dummy_waist_r' },
    ],
    conditional: true,
    conditionCertainty: 'structure-confirmed',
    conditionInputsResolved: false,
    branchEvaluator: 'client-param4-param5-feature-control-flow',
    runtimeInputSemanticsCertainty: 'unresolved',
    condition:
      'FUN_00428c10 key 0: shield when param4===0 && feature===2; weapon_l on the 0x8000 body-motion branch; waist_r when feature===0; otherwise skip',
    branches: CLIENT_WEAPON_L_BRANCHES,
  }),
  1: itemKeyAttachmentRule({
    keySlot: 1,
    targetBoneMounts: [
      { dummyIndex: 6, boneName: 'Dummy_waist_l' },
      { dummyIndex: 4, boneName: 'Dummy_weapon_r' },
    ],
    conditional: true,
    conditionCertainty: 'structure-confirmed',
    conditionInputsResolved: false,
    branchEvaluator: 'client-param4-param5-feature-control-flow',
    runtimeInputSemanticsCertainty: 'unresolved',
    condition:
      'FUN_00428c10 key 1: waist_l when param5===0 && feature!==1; weapon_r on param4===0 or 0x8000; skip when feature===1; otherwise waist_l',
    branches: CLIENT_WEAPON_R_BRANCHES,
  }),
  2: itemKeyAttachmentRule({
    keySlot: 2,
    targetBoneMounts: [
      { dummyIndex: 9, boneName: 'Dummy_back_r' },
      { dummyIndex: 4, boneName: 'Dummy_weapon_r' },
    ],
    conditional: true,
    conditionCertainty: 'structure-confirmed',
    conditionInputsResolved: false,
    branchEvaluator: 'client-param4-param5-feature-control-flow',
    runtimeInputSemanticsCertainty: 'unresolved',
    condition:
      'FUN_00428c10 key 2: back_r when param5===0 && feature!==1; weapon_r on param4===0x0001 or 0x8001; skip when feature===1; otherwise back_r',
    branches: CLIENT_WEAPON_2H_BRANCHES,
  }),
  3: itemKeyAttachmentRule({
    keySlot: 3,
    targetBoneMounts: [
      { dummyIndex: 3, boneName: 'Dummy_weapon_l' },
    ],
    condition: 'always attaches to Dummy_weapon_l (dummy index 3)',
    branches: CLIENT_RANGE_WEAPON_BRANCHES,
  }),
  5: itemKeyAttachmentRule({
    keySlot: 5,
    targetBoneMounts: [
      { dummyIndex: 12, boneName: 'Dummy_ear_l' },
    ],
    condition: 'always attaches to Dummy_ear_l (dummy index 12)',
  }),
  6: itemKeyAttachmentRule({
    keySlot: 6,
    targetBoneMounts: [
      { dummyIndex: 13, boneName: 'Dummy_ear_r' },
    ],
    condition: 'always attaches to Dummy_ear_r (dummy index 13)',
  }),
  7: itemKeyAttachmentRule({
    keySlot: 7,
    targetBoneMounts: [
      { dummyIndex: 11, boneName: 'Dummy_necklace' },
    ],
    condition: 'always attaches to Dummy_necklace (dummy index 11)',
  }),
  9: itemKeyAttachmentRule({
    keySlot: 9,
    targetBoneMounts: [
      { dummyIndex: 14, boneName: 'Dummy_wrist_l' },
    ],
    condition: 'always attaches to Dummy_wrist_l (dummy index 14)',
  }),
  10: itemKeyAttachmentRule({
    keySlot: 10,
    targetBoneMounts: [
      { dummyIndex: 15, boneName: 'Dummy_wrist_r' },
    ],
    condition: 'always attaches to Dummy_wrist_r (dummy index 15)',
  }),
  16: itemKeyAttachmentRule({
    keySlot: 16,
    targetBoneMounts: [
      { dummyIndex: 0, boneName: 'Dummy_helm' },
    ],
    conditional: true,
    conditionCertainty: 'resolved',
    branchEvaluator: 'primitive-hood-absent',
    condition:
      'attaches to Dummy_helm (dummy index 0) only when no primitive Hood visual slot 20 is armed; otherwise skips attachment',
  }),
  17: itemKeyAttachmentRule({
    keySlot: 17,
    targetBoneMounts: [
      { dummyIndex: 1, boneName: 'Dummy_shoulder_l' },
      { dummyIndex: 2, boneName: 'Dummy_shoulder_r' },
    ],
    condition:
      'always attaches to Dummy_shoulder_l (dummy index 1) and Dummy_shoulder_r (dummy index 2)',
  }),
});

export const WEAPON_ATTACHMENT_SLOT_RULES = Object.freeze({
  0: Object.freeze({
    slotIndex: 0,
    slotName: 'weapon_L',
    boneName: 'Dummy_weapon_l',
    shieldBoneName: 'Dummy_shield',
    rulesSource: 'web-replica-temporary+FUN_00428c10-branch-structure',
    bindingCertainty: 'B-inferred',
    clientPlacementBranches: ITEM_KEY_ATTACHMENT_RULES[0].branches,
    clientBranchCondition: ITEM_KEY_ATTACHMENT_RULES[0].condition,
    runtimeInputSemanticsCertainty: 'unresolved',
  }),
  1: Object.freeze({
    slotIndex: 1,
    slotName: 'weapon_R',
    boneName: 'Dummy_weapon_r',
    rulesSource: 'web-replica-temporary+FUN_00428c10-branch-structure',
    bindingCertainty: 'B-inferred',
    clientPlacementBranches: ITEM_KEY_ATTACHMENT_RULES[1].branches,
    clientBranchCondition: ITEM_KEY_ATTACHMENT_RULES[1].condition,
    runtimeInputSemanticsCertainty: 'unresolved',
  }),
  2: Object.freeze({
    slotIndex: 2,
    slotName: 'weapon_2hand',
    boneName: 'Dummy_weapon_r',
    rulesSource: 'web-replica-temporary+FUN_00428c10-branch-structure',
    bindingCertainty: 'B-inferred',
    clientPlacementBranches: ITEM_KEY_ATTACHMENT_RULES[2].branches,
    clientBranchCondition: ITEM_KEY_ATTACHMENT_RULES[2].condition,
    runtimeInputSemanticsCertainty: 'unresolved',
  }),
  3: Object.freeze({
    slotIndex: 3,
    slotName: 'weapon_range',
    boneName: 'Dummy_weapon_l',
    rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
    bindingCertainty: 'A-confirmed',
    clientPlacementBranches: ITEM_KEY_ATTACHMENT_RULES[3].branches,
    clientBranchCondition: ITEM_KEY_ATTACHMENT_RULES[3].condition,
    runtimeInputSemanticsCertainty: 'resolved',
  }),
  4: Object.freeze({
    slotIndex: 4,
    slotName: 'weapon_ammo',
    boneName: null,
    rulesSource: 'web-replica-temporary',
    bindingCertainty: 'unresolved',
    clientPlacementBranches: Object.freeze([]),
    clientBranchCondition: null,
    runtimeInputSemanticsCertainty: 'unresolved',
  }),
});

function clientWeaponBranchResult({
  keySlot,
  feature,
  param4,
  param4Word,
  param5,
  param5Byte,
  branchId,
  condition,
  targetBoneName,
  targetDummyIndex,
  runtimeInputSemanticsCertainty = 'unresolved',
}) {
  return {
    keySlot,
    feature,
    param4,
    param4Word,
    param5,
    param5Byte,
    branchId,
    condition,
    targetBoneName,
    targetBoneNames: targetBoneName ? [targetBoneName] : [],
    targetDummyIndex,
    matched: Boolean(targetBoneName),
    targetNodeMode: KEY_ATTACHMENT_TARGET_NODE_MODE,
    rulesSource: KEY_ATTACHMENT_RULES_SOURCE,
    bindingCertainty: 'A-confirmed',
    runtimeInputSemanticsCertainty,
  };
}

export function resolveClientWeaponAttachmentBranch({
  keySlot,
  lookcode = 0,
  feature,
  param4 = 0,
  param5 = 0,
} = {}) {
  if (!Number.isInteger(keySlot) || keySlot < 0 || keySlot > 3) {
    return null;
  }
  const resolvedFeature = Number.isInteger(feature)
    ? feature & 0x3
    : Number.isInteger(lookcode)
      ? lookcode & 0x3
      : 0;
  const resolvedParam4 = Number.isInteger(param4) ? param4 : 0;
  const param4Word = resolvedParam4 & 0xffff;
  const resolvedParam5 = Number.isInteger(param5) ? param5 : 0;
  const param5Byte = resolvedParam5 & 0xff;
  const param5Nonzero = param5Byte !== 0;
  const base = {
    keySlot,
    feature: resolvedFeature,
    param4: resolvedParam4,
    param4Word,
    param5: resolvedParam5,
    param5Byte,
  };

  if (keySlot === 0) {
    if (param4Word === 0 && resolvedFeature === 2) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'shield-body-motion',
        condition: 'param4 === 0 && feature === 2',
        targetBoneName: 'Dummy_shield',
        targetDummyIndex: 5,
      });
    }
    if ((param5Nonzero || resolvedFeature === 1) && param4Word === 0x8000) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'weapon-l-body-motion',
        condition:
          '(param5 !== 0 || feature === 1) && (param4 & 0xffff) === 0x8000',
        targetBoneName: 'Dummy_weapon_l',
        targetDummyIndex: 3,
      });
    }
    if (resolvedFeature === 0) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'waist-r-stowed',
        condition: 'feature === 0',
        targetBoneName: 'Dummy_waist_r',
        targetDummyIndex: 7,
      });
    }
    return clientWeaponBranchResult({
      ...base,
      branchId: 'skip',
      condition: 'otherwise',
      targetBoneName: null,
      targetDummyIndex: null,
    });
  }

  if (keySlot === 1) {
    if (!param5Nonzero && resolvedFeature !== 1) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'waist-l-stowed',
        condition: 'param5 === 0 && feature !== 1',
        targetBoneName: 'Dummy_waist_l',
        targetDummyIndex: 6,
      });
    }
    if (param4Word === 0 || param4Word === 0x8000) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'weapon-r-body-motion',
        condition: 'param4 === 0 || (param4 & 0xffff) === 0x8000',
        targetBoneName: 'Dummy_weapon_r',
        targetDummyIndex: 4,
      });
    }
    if (resolvedFeature === 1) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'skip',
        condition: 'feature === 1',
        targetBoneName: null,
        targetDummyIndex: null,
      });
    }
    return clientWeaponBranchResult({
      ...base,
      branchId: 'waist-l-fallback',
      condition: 'otherwise',
      targetBoneName: 'Dummy_waist_l',
      targetDummyIndex: 6,
    });
  }

  if (keySlot === 2) {
    if (!param5Nonzero && resolvedFeature !== 1) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'back-r-stowed',
        condition: 'param5 === 0 && feature !== 1',
        targetBoneName: 'Dummy_back_r',
        targetDummyIndex: 9,
      });
    }
    if (param4Word === 1 || param4Word === 0x8001) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'weapon-r-body-motion',
        condition:
          '(param4 & 0xffff) === 0x0001 || (param4 & 0xffff) === 0x8001',
        targetBoneName: 'Dummy_weapon_r',
        targetDummyIndex: 4,
      });
    }
    if (resolvedFeature === 1) {
      return clientWeaponBranchResult({
        ...base,
        branchId: 'skip',
        condition: 'feature === 1',
        targetBoneName: null,
        targetDummyIndex: null,
      });
    }
    return clientWeaponBranchResult({
      ...base,
      branchId: 'back-r-fallback',
      condition: 'otherwise',
      targetBoneName: 'Dummy_back_r',
      targetDummyIndex: 9,
    });
  }

  return clientWeaponBranchResult({
    ...base,
    branchId: 'weapon-l-always',
    condition: 'always',
    targetBoneName: 'Dummy_weapon_l',
    targetDummyIndex: 3,
    runtimeInputSemanticsCertainty: 'resolved',
  });
}

export const UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS = Object.freeze([
  135,
  189,
  294,
  305,
  307,
]);

function hexToRgb(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new RangeError(`无效颜色值: ${hex}`);
  }
  return Object.freeze([
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]);
}

function buildColorTable({
  name,
  sourceBase,
  runtimeBase,
  slots,
  hexValues,
}) {
  const entries = hexValues.map((hex, index) => {
    const rgb = hexToRgb(hex);
    return Object.freeze({ index, rgb, hex: hex.toLowerCase() });
  });
  return Object.freeze({
    name,
    sourceFile: 'palette_tables.json',
    sourceBase,
    runtimeBase,
    count: entries.length,
    slots: Object.freeze([...slots]),
    entries: Object.freeze(entries),
  });
}

// Captured from client-look-next/palette_tables.json (SHA-256 prefix
// 48CBF0D375CEE831EC20A53165938...) during the Gayax client reverse audit.
export const DYNAMIC_COLOR_TABLES = Object.freeze({
  hairBeard33: buildColorTable({
    name: 'hairBeard33',
    sourceBase: '0x0081cc50',
    runtimeBase: '0x0081d22c',
    slots: [1, 4],
    hexValues: [
      '#9e4f47',
      '#edd199',
      '#b2a3a5',
      '#3d707c',
      '#914f59',
      '#8c89a3',
      '#497570',
      '#bf8968',
      '#b5876b',
      '#7a7789',
      '#7a4f54',
      '#5b6d6b',
      '#8c664f',
      '#595666',
      '#543f42',
      '#3d4949',
      '#b53d30',
      '#ffd689',
      '#b79ea5',
      '#2b778e',
      '#a33f49',
      '#8782a8',
      '#3d7f7a',
      '#d68451',
      '#d6d6d6',
      '#fce877',
      '#e24459',
      '#1caac4',
      '#aa1e49',
      '#7570bc',
      '#1ca093',
      '#071c33',
      '#000000',
    ],
  }),
  body65: buildColorTable({
    name: 'body65',
    sourceBase: '0x0081ce40',
    runtimeBase: '0x0081d2b8',
    slots: [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    hexValues: [
      '#ffffff',
      '#d6d6d6',
      '#b59984',
      '#d89151',
      '#ff9399',
      '#6868d3',
      '#0ca33f',
      '#6b517c',
      '#ce72d1',
      '#fce877',
      '#11e2b5',
      '#00aadd',
      '#ff0c05',
      '#002656',
      '#003d44',
      '#33004f',
      '#071c33',
      '#ff3030',
      '#cc2626',
      '#8c1919',
      '#ffa500',
      '#ed7742',
      '#ff4400',
      '#fff48e',
      '#ccc672',
      '#bced68',
      '#6d8c3d',
      '#597728',
      '#304c0f',
      '#7fffd3',
      '#66ccaa',
      '#448c72',
      '#afe2ff',
      '#00b2ed',
      '#3f688e',
      '#c6e2ff',
      '#9eb5cc',
      '#6b7a8c',
      '#aa82ff',
      '#8968cc',
      '#5b478c',
      '#e066ff',
      '#b551cc',
      '#7a388c',
      '#eff7ff',
      '#999999',
      '#686868',
      '#474747',
      '#303030',
      '#191919',
      '#cc5b5b',
      '#bc8e8e',
      '#630000',
      '#33cc33',
      '#8ebc8e',
      '#630000',
      '#ff7cbf',
      '#ff68b5',
      '#ff1493',
      '#ffbfcc',
      '#ffd600',
      '#d8a521',
      '#ffffff',
      '#000000',
      '#000000',
    ],
  }),
  slot21_17: buildColorTable({
    name: 'slot21_17',
    sourceBase: '0x0081d160',
    runtimeBase: '0x0081cdf8',
    slots: [21],
    hexValues: [
      '#ffffff',
      '#bab5f4',
      '#f9c696',
      '#a0d1aa',
      '#77c6e5',
      '#f97c7c',
      '#cc7263',
      '#d69172',
      '#c67c4f',
      '#c67c9b',
      '#ffea77',
      '#8cff77',
      '#0aaaea',
      '#f43349',
      '#d6d6d6',
      '#aaaaaa',
      '#d6d6d6',
    ],
  }),
});

export const LOOKCODE_FIELDS = Object.freeze({
  feature: Object.freeze({ offset: 0, bits: 2, max: 0x3 }),
  objectColor: Object.freeze({ offset: 2, bits: 6, max: 0x3f }),
  transition: Object.freeze({ offset: 8, bits: 1, max: 0x1 }),
  sound: Object.freeze({ offset: 9, bits: 2, max: 0x3 }),
  effect: Object.freeze({ offset: 11, bits: 3, max: 0x7 }),
  texture: Object.freeze({ offset: 14, bits: 8, max: 0xff }),
  model: Object.freeze({ offset: 22, bits: 10, max: 0x3ff }),
});

const GLOBAL_UNRESOLVED_RULES = Object.freeze([
  Object.freeze({
    code: 'LOOKCODE_B0_SEMANTICS',
    scope: 'global',
    field: 'b0',
    message: 'b0 的原始分支与玩法语义尚未完整恢复；解析器仅保留原始位值。',
  }),
  Object.freeze({
    code: 'LOOKCODE_TRANSITION_BIT8',
    scope: 'global',
    field: 'transition',
    message: 'bit 8 transition 仅按已知位域解码，渐变过渡的最终渲染参数未恢复。',
  }),
  Object.freeze({
    code: 'LOOKCODE_EFFECT_SOUND',
    scope: 'global',
    field: 'effect,sound',
    message: 'effect 与 sound 参数已解码，但其客户端资源/音效语义尚未完整映射。',
  }),
  Object.freeze({
    code: 'TOBJECTS_SELECTOR_JOIN',
    scope: 'global',
    field: 'model,texture',
    message:
      'model>=100 的 look_model/look_texture 到 TObjects NIF 的最终资源组 join 尚未证实，不输出伪造路径。',
  }),
  Object.freeze({
    code: 'RESERVED_LOOKCODE_SLOTS_22_31',
    scope: 'global',
    field: 'lookcodes[22..31]',
    message: '32 槽协议中索引 22..31 不在 22 视觉槽解析范围；非零值仅原样保留。',
  }),
  Object.freeze({
    code: 'ATTACHMENT_BRANCH_CONDITIONS',
    scope: 'global',
    field: 'item-key-attachments',
    message:
      'key 0/1/2 的 FUN_00428c10 分支控制流与 Dummy 目标已确认，但 param4/param5 的运行时状态语义仍未闭合；key 16 已按 primitive Hood 是否激活执行分支。',
  }),
  Object.freeze({
    code: 'COLOR_ZERO_DEFAULT_BEHAVIOR',
    scope: 'global',
    field: 'objectColor',
    message: 'color index 0 可查得调色板首项，但其是否代表清除默认色仍未证实。',
  }),
]);

function requireUnsignedWord(value, label = 'lookcode') {
  if (
    !Number.isInteger(value)
    || value < 0
    || value > LOOKCODE_UINT32_MAX
  ) {
    throw new RangeError(`${label} 必须是 0..${LOOKCODE_UINT32_MAX} 的整数`);
  }
  return value;
}

function lookcodeField(look, field) {
  const value = look[field] ?? 0;
  const maximum = LOOKCODE_FIELDS[field].max;
  if (!Number.isInteger(value) || value < 0 || value > maximum) {
    throw new RangeError(`look.${field} 必须是 0..${maximum} 的整数`);
  }
  return value;
}

export function encodeLookcode(look, { instanceColor = 0 } = {}) {
  if (!look || typeof look !== 'object' || Array.isArray(look)) {
    throw new RangeError('look 必须是对象');
  }
  if (look.model === undefined || look.model === null) {
    throw new RangeError('look.model 不能为空');
  }
  if (look.texture === undefined || look.texture === null) {
    throw new RangeError('look.texture 不能为空');
  }

  const feature = lookcodeField(look, 'feature');
  const objectColor = lookcodeField(look, 'objectColor');
  const transition = lookcodeField(look, 'transition');
  const sound = lookcodeField(look, 'sound');
  const effect = lookcodeField(look, 'effect');
  const texture = lookcodeField(look, 'texture');
  const model = lookcodeField(look, 'model');

  let word = (
    feature
    | (objectColor << 2)
    | (transition << 8)
    | (sound << 9)
    | (effect << 11)
    | (texture << 14)
    | (model << 22)
  ) >>> 0;

  if (instanceColor === undefined || instanceColor === null || instanceColor === 0) {
    return word;
  }
  if (
    !Number.isInteger(instanceColor)
    || instanceColor < 1
    || instanceColor > 0x3f
  ) {
    throw new RangeError('instanceColor 必须是 0..63 的整数');
  }
  word = ((word & 0xffffff03) | (instanceColor << 2)) >>> 0;
  return word;
}

export function decodeLookcode(word) {
  const normalized = requireUnsignedWord(word);
  const model = normalized >>> 22;
  return {
    word: normalized,
    feature: normalized & 0x3,
    objectColor: (normalized >>> 2) & 0x3f,
    transition: (normalized >>> 8) & 0x1,
    sound: (normalized >>> 9) & 0x3,
    effect: (normalized >>> 11) & 0x7,
    texture: (normalized >>> 14) & 0xff,
    model,
    modelSelector: model,
    isPrimitivePreset: model < 100,
    isItemNifSelector: model >= 100,
  };
}

function normalizeLookcodes(lookcodes) {
  if (!Array.isArray(lookcodes)) {
    throw new RangeError('lookcodes 必须是数组');
  }
  if (lookcodes.length > LOOKCODE_WORD_SLOTS) {
    throw new RangeError(`lookcodes 最多包含 ${LOOKCODE_WORD_SLOTS} 项`);
  }
  const normalized = Array.from({ length: LOOKCODE_WORD_SLOTS }, (_, index) => (
    lookcodes[index] === undefined
      ? 0
      : requireUnsignedWord(lookcodes[index], `lookcodes[${index}]`)
  ));
  return {
    words: normalized,
    providedCount: lookcodes.length,
  };
}

function warning(code, message, details = {}) {
  return { code, message, ...details };
}

function countByValue(entries, pickValue) {
  const counts = {};
  for (const entry of entries ?? []) {
    const value = pickValue(entry);
    if (typeof value !== 'string' || !value) continue;
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

function classifyNoGeometryKind(slotName) {
  if (VISUAL_GEOMETRY_EQUIPMENT_SLOTS.has(slotName)) {
    return LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY;
  }
  if (ATTRIBUTE_ONLY_ACCESSORY_SLOTS.has(slotName)) {
    return LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY;
  }
  return LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT;
}

function describeNoGeometryLook({
  item,
  itemId,
  itemName,
  slotIndex,
  slotName,
}) {
  const selectorModel = Number(item.look.model);
  const selectorTexture = Number(item.look.texture);
  const modelZero = selectorModel === 0;
  const textureZero = selectorTexture === 0;
  if (!modelZero && !textureZero) return null;

  let noGeometryCause;
  if (modelZero && textureZero) {
    noGeometryCause = LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO;
  } else if (modelZero) {
    noGeometryCause = LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO;
  } else {
    noGeometryCause = LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO;
  }
  const noGeometryKind = classifyNoGeometryKind(slotName);
  const visualGeometryExpected = (
    noGeometryKind === LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY
  );
  const isAttributeOnlyAccessory = (
    noGeometryKind === LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY
  );
  return {
    code: LOOK_NO_GEOMETRY_CODE,
    slotIndex,
    slotName,
    itemId,
    itemName,
    itemCategory: item.category ?? null,
    selectorModel,
    selectorTexture,
    noGeometryCause,
    noGeometryKind,
    visualGeometryExpected,
    isAttributeOnlyAccessory,
    message:
      `装备 ${itemId}（${itemName ?? '未知物品'}）位于 ${slotName}，`
      + `look.model=${selectorModel}、look.texture=${selectorTexture}，无法生成装备外观几何（${noGeometryKind}）。`,
  };
}

function unwrapLookupResult(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  if (value.itemDefinition && typeof value.itemDefinition === 'object') {
    return value.itemDefinition;
  }
  if (value.definition && typeof value.definition === 'object') {
    return value.definition;
  }
  return value;
}

function lookupItemDefinition(lookupItem, itemId, entry) {
  if (lookupItem === undefined || lookupItem === null) {
    return null;
  }
  if (typeof lookupItem === 'function') {
    return unwrapLookupResult(lookupItem(itemId, entry));
  }
  if (lookupItem instanceof Map) {
    return unwrapLookupResult(lookupItem.get(itemId) ?? lookupItem.get(String(itemId)));
  }
  if (Array.isArray(lookupItem)) {
    return unwrapLookupResult(
      lookupItem.find((candidate) => Number(candidate?.id) === itemId),
    );
  }
  if (typeof lookupItem === 'object') {
    return unwrapLookupResult(lookupItem[itemId] ?? lookupItem[String(itemId)]);
  }
  return null;
}

function inlineItemDefinition(entry) {
  for (const key of ['item', 'itemDefinition', 'definition']) {
    const candidate = entry[key];
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      return candidate;
    }
  }
  return null;
}

function normalizeItemId(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

function parseSlotMask(value) {
  if (typeof value === 'bigint') {
    return value >= 0n ? value : null;
  }
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }
  return null;
}

function normalizeProvidedSlot(entry) {
  const raw = (
    entry.equippedSlot
    ?? entry.slotName
    ?? entry.slot
    ?? entry.equipmentSlot
  );
  if (raw === undefined || raw === null || raw === '') {
    return { provided: false, slotIndex: null, slotName: null };
  }
  if (Number.isInteger(raw) && raw >= 0 && raw < CLIENT_LOOKCODE_SLOTS) {
    return {
      provided: true,
      slotIndex: raw,
      slotName: EQUIPMENT_SLOT_LABELS[raw],
    };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const labelIndex = EQUIPMENT_SLOT_LABELS.indexOf(trimmed);
    if (labelIndex >= 0) {
      return {
        provided: true,
        slotIndex: labelIndex,
        slotName: EQUIPMENT_SLOT_LABELS[labelIndex],
      };
    }
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (parsed >= 0 && parsed < CLIENT_LOOKCODE_SLOTS) {
        return {
          provided: true,
          slotIndex: parsed,
          slotName: EQUIPMENT_SLOT_LABELS[parsed],
        };
      }
    }
  }
  return { provided: true, slotIndex: null, slotName: raw };
}

function lowestSetSlotIndex(mask) {
  for (let index = 0; index < CLIENT_LOOKCODE_SLOTS; index += 1) {
    if (((mask >> BigInt(index)) & 1n) === 1n) {
      return index;
    }
  }
  return null;
}

function activeWeaponGroup(activeWeapon) {
  return WEAPON_ACTIVE_GROUPS.find(
    (group) => group.activeWeapon === activeWeapon,
  ) ?? null;
}

function activeWeaponPriority(activeWeapon) {
  return activeWeaponGroup(activeWeapon)?.conflictPriority ?? 999;
}

export function buildEquipmentLookcodes(equippedItems, { lookupItem } = {}) {
  if (!Array.isArray(equippedItems)) {
    throw new RangeError('equippedItems 必须是数组');
  }

  const lookcodes = Array(LOOKCODE_WORD_SLOTS).fill(0);
  const warnings = [];
  const occupied = new Map();
  const equippedSlots = [];
  const noGeometryLooks = [];
  const inferredSlotIndices = [];
  const overriddenColorSlotIndices = [];
  const ignoredInstanceColorSlotIndices = [];
  let skippedCount = 0;

  for (let inputIndex = 0; inputIndex < equippedItems.length; inputIndex += 1) {
    const rawEntry = equippedItems[inputIndex];
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
      warnings.push(
        warning('INVALID_EQUIPMENT_ENTRY', '装备项必须是对象', { inputIndex }),
      );
      skippedCount += 1;
      continue;
    }

    const inlineItem = inlineItemDefinition(rawEntry);
    const requestedItemId = normalizeItemId(
      inlineItem?.id
      ?? rawEntry.itemId
      ?? rawEntry.definitionId
      ?? rawEntry.item_id,
    );
    let item = inlineItem;
    if (!item) {
      if (requestedItemId === null) {
        warnings.push(
          warning(
            'MISSING_ITEM_ID',
            '装备项缺少 item/itemDefinition 或合法 itemId',
            { inputIndex },
          ),
        );
        skippedCount += 1;
        continue;
      }
      item = lookupItemDefinition(lookupItem, requestedItemId, rawEntry);
      if (!item) {
        warnings.push(
          warning('ITEM_NOT_FOUND', '未能解析装备项对应的 Item 定义', {
            inputIndex,
            itemId: requestedItemId,
            lookupProvided: lookupItem !== undefined && lookupItem !== null,
          }),
        );
        skippedCount += 1;
        continue;
      }
    }

    const itemId = normalizeItemId(item.id ?? requestedItemId);
    if (itemId === null) {
      warnings.push(
        warning('MISSING_ITEM_ID', '解析得到的 Item 定义缺少合法 id', {
          inputIndex,
        }),
      );
      skippedCount += 1;
      continue;
    }

    const rawMask = (
      item.equipmentSlotMask
      ?? item.rawEquipmentSlotMask
      ?? item.slotMask
      ?? item.slot
    );
    const mask = parseSlotMask(rawMask);
    if (mask === null) {
      warnings.push(
        warning('INVALID_EQUIPMENT_SLOT_MASK', 'Item 的装备槽掩码无效', {
          inputIndex,
          itemId,
          equipmentSlotMask: rawMask,
        }),
      );
      skippedCount += 1;
      continue;
    }
    if (mask === 0n) {
      warnings.push(
        warning('NON_EQUIPPABLE_ITEM', 'Item 的装备槽掩码为 0，不产生外观 lookcode', {
          inputIndex,
          itemId,
          category: item.category ?? null,
        }),
      );
      skippedCount += 1;
      continue;
    }
    if ((mask >> BigInt(CLIENT_LOOKCODE_SLOTS)) !== 0n) {
      warnings.push(
        warning(
          'EQUIPMENT_SLOT_MASK_OUT_OF_RANGE',
          `Item 装备槽掩码包含超出 22 槽范围的位`,
          {
            inputIndex,
            itemId,
            equipmentSlotMask: mask.toString(),
          },
        ),
      );
    }

    const requestedSlot = normalizeProvidedSlot(rawEntry);
    let slotIndex;
    let slotName;
    if (requestedSlot.provided) {
      if (requestedSlot.slotIndex === null) {
        warnings.push(
          warning('UNKNOWN_EQUIPMENT_SLOT', '装备项提供的外观槽位不存在', {
            inputIndex,
            itemId,
            slot: requestedSlot.slotName,
          }),
        );
        skippedCount += 1;
        continue;
      }
      slotIndex = requestedSlot.slotIndex;
      slotName = requestedSlot.slotName;
      if (((mask >> BigInt(slotIndex)) & 1n) !== 1n) {
        warnings.push(
          warning(
            'EQUIPMENT_SLOT_NOT_ALLOWED',
            '指定的装备槽位不在 Item 的装备槽掩码内',
            {
              inputIndex,
              itemId,
              slotIndex,
              slotName,
              equipmentSlotMask: mask.toString(),
            },
          ),
        );
        skippedCount += 1;
        continue;
      }
    } else {
      slotIndex = lowestSetSlotIndex(mask);
      if (slotIndex === null) {
        warnings.push(
          warning(
            'NO_VALID_EQUIPMENT_SLOT',
            'Item 装备槽掩码没有落在 0..21 的合法槽位内',
            {
              inputIndex,
              itemId,
              equipmentSlotMask: mask.toString(),
            },
          ),
        );
        skippedCount += 1;
        continue;
      }
      slotName = EQUIPMENT_SLOT_LABELS[slotIndex];
      inferredSlotIndices.push(slotIndex);
      warnings.push(
        warning(
          'EQUIPMENT_SLOT_INFERRED',
          '未指定装备槽位，已按最低置位 bit 推断槽位',
          {
            inputIndex,
            itemId,
            slotIndex,
            slotName,
            equipmentSlotMask: mask.toString(),
          },
        ),
      );
    }

    if (occupied.has(slotIndex)) {
      warnings.push(
        warning('DUPLICATE_EQUIPMENT_SLOT', '同一槽位出现多个装备项，保留首个项', {
          inputIndex,
          itemId,
          slotIndex,
          slotName,
          existingItemId: occupied.get(slotIndex).itemId,
        }),
      );
      skippedCount += 1;
      continue;
    }

    const look = item.look;
    if (!look || typeof look !== 'object' || Array.isArray(look)) {
      warnings.push(
        warning('MISSING_ITEM_LOOK', 'Item 缺少 look 外观对象', {
          inputIndex,
          itemId,
          slotIndex,
          slotName,
        }),
      );
      skippedCount += 1;
      continue;
    }
    if (look.model === undefined || look.texture === undefined) {
      warnings.push(
        warning('INCOMPLETE_ITEM_LOOK', 'Item.look 缺少 model 或 texture', {
          inputIndex,
          itemId,
          slotIndex,
          slotName,
          look,
        }),
      );
      skippedCount += 1;
      continue;
    }

    let baseWord;
    try {
      baseWord = encodeLookcode(look);
    } catch (error) {
      warnings.push(
        warning('INVALID_ITEM_LOOK', `Item.look 无法编码: ${error.message}`, {
          inputIndex,
          itemId,
          slotIndex,
          slotName,
        }),
      );
      skippedCount += 1;
      continue;
    }

    const rawInstanceColor = (
      rawEntry.instanceColor
      ?? rawEntry.color
      ?? rawEntry.lookColor
    );
    let effectiveInstanceColor = 0;
    let word = baseWord;
    if (rawInstanceColor !== undefined && rawInstanceColor !== null && rawInstanceColor !== 0) {
      if (
        !Number.isInteger(rawInstanceColor)
        || rawInstanceColor < 1
        || rawInstanceColor > 0x3f
      ) {
        warnings.push(
          warning(
            'INVALID_INSTANCE_COLOR',
            '实例颜色必须是 0..63 的整数；已拒绝覆盖并保留 base lookcode',
            {
              inputIndex,
              itemId,
              slotIndex,
              slotName,
              instanceColor: rawInstanceColor,
            },
          ),
        );
        ignoredInstanceColorSlotIndices.push(slotIndex);
      } else {
        effectiveInstanceColor = rawInstanceColor;
        word = ((baseWord & 0xffffff03) | (effectiveInstanceColor << 2)) >>> 0;
        overriddenColorSlotIndices.push(slotIndex);
      }
    }

    const decoded = decodeLookcode(word);
    const noGeometry = describeNoGeometryLook({
      item,
      itemId,
      itemName: item.name ?? null,
      slotIndex,
      slotName,
    });
    if (noGeometry) {
      noGeometryLooks.push(noGeometry);
    }
    const slotRecord = {
      slot: slotName,
      slotName,
      slotIndex,
      itemId,
      itemName: item.name ?? null,
      baseWord,
      word,
      lookcode: word,
      instanceColor: effectiveInstanceColor,
      instanceColorApplied: effectiveInstanceColor !== 0,
      decoded,
      hasNoGeometry: Boolean(noGeometry),
      noGeometryCause: noGeometry?.noGeometryCause ?? null,
      noGeometryKind: noGeometry?.noGeometryKind ?? null,
    };
    lookcodes[slotIndex] = word;
    occupied.set(slotIndex, slotRecord);
    equippedSlots.push(slotRecord);
  }

  equippedSlots.sort((left, right) => left.slotIndex - right.slotIndex);
  noGeometryLooks.sort((left, right) => (
    left.slotIndex - right.slotIndex || left.itemId - right.itemId
  ));

  const occupiedSlotIndices = equippedSlots.map((entry) => entry.slotIndex);
  const occupiedSet = new Set(occupiedSlotIndices);
  const activeWeaponCandidates = WEAPON_ACTIVE_GROUPS.filter((group) => (
    group.slotIndices.some((slotIndex) => occupiedSet.has(slotIndex))
  )).sort((left, right) => left.conflictPriority - right.conflictPriority);
  const activeWeapon = activeWeaponCandidates[0]?.activeWeapon ?? 0;
  const activeWeaponConflict = activeWeaponCandidates.length > 1;
  if (activeWeaponConflict) {
    warnings.push(
      warning(
        'ACTIVE_WEAPON_CONFLICT',
        '检测到多个主动武器组同时有装备，已按双手/远程/单手的固定优先级选择',
        {
          candidates: activeWeaponCandidates.map((group) => ({
            activeWeapon: group.activeWeapon,
            key: group.key,
            slotIndices: [...group.slotIndices],
          })),
          selectedActiveWeapon: activeWeapon,
        },
      ),
    );
  }

  return {
    source: APPEARANCE_RULES_SOURCE,
    lookcodes,
    activeWeapon,
    equippedSlots,
    noGeometryLooks,
    warnings,
    diagnostics: {
      inputCount: equippedItems.length,
      equippedCount: equippedSlots.length,
      skippedCount,
      occupiedSlotIndices,
      inferredSlotIndices,
      overriddenColorSlotIndices,
      ignoredInstanceColorSlotIndices,
      activeWeaponCandidates: activeWeaponCandidates.map((group) => group.activeWeapon),
      activeWeaponConflict,
      activeWeaponPriority: activeWeaponCandidates.map((group) => ({
        activeWeapon: group.activeWeapon,
        priority: group.conflictPriority,
      })),
      noGeometryCount: noGeometryLooks.length,
      noGeometrySlotIndices: noGeometryLooks.map((entry) => entry.slotIndex),
      noGeometryCauseCounts: countByValue(
        noGeometryLooks,
        (entry) => entry.noGeometryCause,
      ),
      noGeometryKindCounts: countByValue(
        noGeometryLooks,
        (entry) => entry.noGeometryKind,
      ),
      visualSlotMissingGeometryCount: noGeometryLooks.filter((entry) => (
        entry.noGeometryKind
          === LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY
      )).length,
      attributeOnlyAccessoryNoGeometryCount: noGeometryLooks.filter((entry) => (
        entry.noGeometryKind
          === LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY
      )).length,
      nonVisualSlotNoGeometryCount: noGeometryLooks.filter((entry) => (
        entry.noGeometryKind === LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT
      )).length,
    },
  };
}

function cloneValue(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return [...value];
  return { ...value };
}

function cloneClientPlacementBranches(branches) {
  return (branches ?? []).map((branch) => ({
    branchId: branch?.branchId ?? null,
    condition: branch?.condition ?? null,
    targetBoneName: branch?.targetBoneName ?? null,
    targetDummyIndex: branch?.targetDummyIndex ?? null,
  }));
}

function keyRuleSnapshot(rule) {
  if (!rule) return null;
  return {
    keySlot: rule.keySlot,
    targetVisualSlots: [...rule.targetVisualSlots],
    targetBoneNames: [...rule.targetBoneNames],
    targetDummyIndices: [...rule.targetDummyIndices],
    targetNodeMode: rule.targetNodeMode,
    targetBoneSource: rule.targetBoneSource,
    rulesSource: rule.rulesSource,
    bindingCertainty: rule.bindingCertainty,
    conditional: rule.conditional,
    conditionCertainty: rule.conditionCertainty,
    condition: rule.condition,
    conditionInputsResolved: rule.conditionInputsResolved,
    branchEvaluator: rule.branchEvaluator,
    runtimeInputSemanticsCertainty: rule.runtimeInputSemanticsCertainty,
    branches: cloneClientPlacementBranches(rule.branches),
  };
}

function resolveVisualSlotColor(visualSlotIndex, colorIndex) {
  const definition = VISUAL_SLOT_DEFINITIONS[visualSlotIndex];
  if (!definition) {
    throw new RangeError(`未知视觉槽: ${visualSlotIndex}`);
  }
  const table = DYNAMIC_COLOR_TABLES[definition.colorTable];
  if (!table) {
    throw new RangeError(`视觉槽 ${visualSlotIndex} 缺少动态颜色表`);
  }
  if (!Number.isInteger(colorIndex) || colorIndex < 0 || colorIndex > 0x3f) {
    return {
      resolved: false,
      reason: 'INVALID_COLOR_INDEX',
      table: table.name,
      index: colorIndex,
      rgb: null,
      hex: null,
    };
  }
  const entry = table.entries[colorIndex];
  if (!entry) {
    return {
      resolved: false,
      reason: 'COLOR_INDEX_OUT_OF_RANGE',
      table: table.name,
      index: colorIndex,
      maxIndex: table.count - 1,
      rgb: null,
      hex: null,
    };
  }
  const result = {
    resolved: true,
    table: table.name,
    index: colorIndex,
    rgb: [...entry.rgb],
    hex: entry.hex,
  };
  if (colorIndex === 0) {
    result.clearDefaultCertainty = 'unresolved';
  }
  return result;
}

function inferActiveWeaponFromLookcodes(words) {
  const candidates = WEAPON_ACTIVE_GROUPS.filter((group) => (
    group.slotIndices.some((slotIndex) => words[slotIndex] !== 0)
  )).sort((left, right) => left.conflictPriority - right.conflictPriority);
  return {
    activeWeapon: candidates[0]?.activeWeapon ?? 0,
    candidates: candidates.map((group) => group.activeWeapon),
    inferred: candidates.length > 0,
  };
}

export function resolveAppearance({
  lookcodes: rawLookcodes = [],
  activeWeapon: requestedActiveWeapon,
  race = null,
  classId = null,
  gender = null,
} = {}) {
  const { words, providedCount } = normalizeLookcodes(rawLookcodes);
  let activeWeaponSource;
  let activeWeaponCandidates;
  let activeWeapon;
  if (requestedActiveWeapon === undefined || requestedActiveWeapon === null) {
    const inferred = inferActiveWeaponFromLookcodes(words);
    activeWeapon = inferred.activeWeapon;
    activeWeaponCandidates = inferred.candidates;
    activeWeaponSource = inferred.inferred ? 'inferred' : 'default';
  } else {
    if (!Number.isInteger(requestedActiveWeapon) || requestedActiveWeapon < 0 || requestedActiveWeapon > 2) {
      throw new RangeError('activeWeapon 必须是 0、1 或 2');
    }
    activeWeapon = requestedActiveWeapon;
    activeWeaponCandidates = [activeWeapon];
    activeWeaponSource = 'explicit';
  }
  const selectedActiveGroup = activeWeaponGroup(activeWeapon);
  const activeWeaponSlotIndices = new Set(selectedActiveGroup.slotIndices);
  const primitiveHoodSlotIndices = [];
  for (let slotIndex = 0; slotIndex < CLIENT_LOOKCODE_SLOTS; slotIndex += 1) {
    const word = words[slotIndex];
    if (word === 0) continue;
    const decoded = decodeLookcode(word);
    if (
      decoded.model < 100
      && PRIMITIVE_PRESETS[decoded.model]?.includes(20)
    ) {
      primitiveHoodSlotIndices.push(slotIndex);
    }
  }
  const primitiveHoodArmed = primitiveHoodSlotIndices.length > 0;

  const unresolved = GLOBAL_UNRESOLVED_RULES.map((entry) => ({ ...entry }));
  const unresolvedKeys = new Set(unresolved.map((entry) => entry.code));
  const addUnresolved = (entry) => {
    const key = `${entry.code}:${entry.slot ?? ''}:${entry.targetVisualSlot ?? ''}`;
    if (unresolvedKeys.has(key)) return;
    unresolvedKeys.add(key);
    unresolved.push(entry);
  };

  const slots = [];
  const weaponAttachments = [];
  const primitiveStateByVisualSlot = new Map();
  const attachments = [];
  const conditionalSlots = [];
  const resolvedConditionalSlots = [];
  const skippedConditionalSlots = [];
  const keyAttachmentBranchSkips = [];
  const inactiveWeaponSelectorSlots = [];
  const unknownPrimitiveModels = [];
  const unknownAttachmentKeys = [];
  const colorLookupFailures = [];
  const reservedNonzeroSlotIndices = [];
  const visibleGroups = [];
  const colors = {
    hairBeard: { table: 'hairBeard33', entries: [] },
    body: { table: 'body65', entries: [] },
    face: { table: 'slot21_17', entries: [] },
  };
  const colorTableKeyByTableName = {
    hairBeard33: 'hairBeard',
    body65: 'body',
    slot21_17: 'face',
  };

  function recordVisibleColor({ targetVisualSlot, sourceSlotIndex, color, sourceWord }) {
    const bucketKey = colorTableKeyByTableName[color.table];
    if (!bucketKey) return;
    const entry = {
      targetVisualSlot,
      targetSlotKey: VISUAL_SLOT_DEFINITIONS[targetVisualSlot].key,
      targetSlotName: VISUAL_SLOT_DEFINITIONS[targetVisualSlot].name,
      sourceSlotIndex,
      sourceSlotName: EQUIPMENT_SLOT_LABELS[sourceSlotIndex],
      sourceWord,
      table: color.table,
      index: color.index,
      resolved: color.resolved,
      rgb: color.resolved ? [...color.rgb] : null,
      hex: color.resolved ? color.hex : null,
    };
    if (color.clearDefaultCertainty) {
      entry.clearDefaultCertainty = color.clearDefaultCertainty;
    }
    if (color.resolved === false) {
      entry.reason = color.reason;
      if (color.maxIndex !== undefined) entry.maxIndex = color.maxIndex;
    }
    colors[bucketKey].entries.push(entry);
  }

  function recordColorFailure({
    sourceSlotIndex,
    targetVisualSlot,
    color,
    decoded,
  }) {
    const failure = {
      sourceSlotIndex,
      sourceSlotName: EQUIPMENT_SLOT_LABELS[sourceSlotIndex],
      targetVisualSlot,
      targetSlotName: VISUAL_SLOT_DEFINITIONS[targetVisualSlot]?.name ?? null,
      table: color.table,
      index: color.index,
      reason: color.reason,
      sourceWord: decoded.word,
    };
    colorLookupFailures.push(failure);
    addUnresolved({
      code: 'COLOR_INDEX_OUT_OF_RANGE',
      scope: 'slot',
      slot: sourceSlotIndex,
      targetVisualSlot,
      message: `视觉槽 ${targetVisualSlot} 的动态颜色索引 ${color.index} 超出 ${color.table} 范围`,
      detail: failure,
    });
  }

  for (const reservedIndex of RESERVED_LOOKCODE_SLOT_INDICES) {
    if (words[reservedIndex] !== 0) {
      reservedNonzeroSlotIndices.push(reservedIndex);
      addUnresolved({
        code: 'RESERVED_LOOKCODE_SLOT_NONZERO',
        scope: 'reserved-slot',
        slot: reservedIndex,
        message: `保留 lookcode 槽 ${reservedIndex} 非零，值已原样保留但未映射到视觉槽`,
        word: words[reservedIndex],
      });
    }
  }

  for (let slotIndex = 0; slotIndex < CLIENT_LOOKCODE_SLOTS; slotIndex += 1) {
    const word = words[slotIndex];
    const decoded = decodeLookcode(word);
    const equipmentSlot = EQUIPMENT_SLOT_LABELS[slotIndex];
    const ownVisualSlot = VISUAL_SLOT_DEFINITIONS[slotIndex];
    const isWeaponSlot = slotIndex < 5;
    const activeWeaponEligible = isWeaponSlot
      ? activeWeaponSlotIndices.has(slotIndex)
      : null;

    const slotResult = {
      slotIndex,
      slotKey: ownVisualSlot.key,
      slotName: ownVisualSlot.name,
      equipmentSlot,
      word,
      empty: word === 0,
      decoded,
      kind: word === 0
        ? 'empty'
        : decoded.model < 100
          ? 'primitive-preset'
          : 'item-nif-selector',
      color: null,
      primitiveSlotIndices: [],
      itemSelector: null,
      activeWeaponEligible,
    };

    if (word !== 0) {
      const ownColor = resolveVisualSlotColor(slotIndex, decoded.objectColor);
      slotResult.color = ownColor;
      if (!ownColor.resolved) {
        recordColorFailure({
          sourceSlotIndex: slotIndex,
          targetVisualSlot: slotIndex,
          color: ownColor,
          decoded,
        });
      }
    }

    if (decoded.model < 100 && word !== 0) {
      const preset = PRIMITIVE_PRESETS[decoded.model];
      if (!preset) {
        unknownPrimitiveModels.push({
          slotIndex,
          equipmentSlot,
          model: decoded.model,
          word,
        });
        addUnresolved({
          code: 'UNKNOWN_PRIMITIVE_PRESET',
          scope: 'slot',
          slot: slotIndex,
          message: `model selector ${decoded.model} (<100) 超出 26 项 primitive 预设范围`,
          model: decoded.model,
          word,
        });
      } else {
        slotResult.primitiveSlotIndices = [...preset];
        for (const targetVisualSlot of preset) {
          const targetDefinition = VISUAL_SLOT_DEFINITIONS[targetVisualSlot];
          const targetColor = resolveVisualSlotColor(
            targetVisualSlot,
            decoded.objectColor,
          );
          if (!targetColor.resolved) {
            recordColorFailure({
              sourceSlotIndex: slotIndex,
              targetVisualSlot,
              color: targetColor,
              decoded,
            });
          }
          const previous = primitiveStateByVisualSlot.get(targetVisualSlot);
          const primitiveEntry = {
            group: targetDefinition.name,
            groupKey: targetDefinition.key,
            slotIndex: targetVisualSlot,
            slotKey: targetDefinition.key,
            slotName: targetDefinition.name,
            targetVisualSlot,
            sourceSlot: slotIndex,
            sourceSlotIndex: slotIndex,
            sourceSlotName: equipmentSlot,
            sourceWord: word,
            selectorModel: decoded.model,
            selectorTexture: decoded.texture,
            kind: 'primitive',
            conditional: false,
            conditionCertainty: 'resolved',
            renderReady: true,
            resourceJoinCertainty: 'not-applicable',
            finalResourcePath: null,
            color: targetColor,
          };
          primitiveStateByVisualSlot.set(targetVisualSlot, {
            entry: primitiveEntry,
            overwrittenSourceSlotIndex: previous?.sourceSlotIndex ?? null,
          });
        }
      }
    }

    if (decoded.model >= 100) {
      const eligible = activeWeaponEligible !== false;
      if (!eligible) {
        inactiveWeaponSelectorSlots.push(slotIndex);
      }
      if (isWeaponSlot) {
        const weaponRule = WEAPON_ATTACHMENT_SLOT_RULES[slotIndex] ?? null;
        const itemKeyRule = ITEM_KEY_ATTACHMENT_RULES[slotIndex] ?? null;
        const targetBoneName = weaponRule?.boneName ?? null;
        const selector = {
          selectorKind: 'item-nif',
          selectorModel: decoded.model,
          selectorTexture: decoded.texture,
          selectorPathRule: 'data/item/%04d.nif',
          webMeshPathRule:
            '/api/appearance-assets/meshes/%04d.json?texture=%04d',
          attachmentChannel: 'weapon',
          targetBoneName,
          targetBoneNames: targetBoneName ? [targetBoneName] : [],
          clientRuleTargetBoneNames: itemKeyRule
            ? [...itemKeyRule.targetBoneNames]
            : [],
          targetBoneSource: targetBoneName
            ? itemKeyRule?.targetBoneSource ?? null
            : null,
          targetNodeMode: targetBoneName
            ? KEY_ATTACHMENT_TARGET_NODE_MODE
            : 'unresolved',
          mountSource: targetBoneName ? KEY_ATTACHMENT_MOUNT_SOURCE : null,
          targetVisualSlots: [],
          activeWeaponEligible: eligible,
          finalResourcePath: null,
          resourceJoinCertainty: weaponRule?.boneName === null
            ? 'unresolved'
            : 'resolved-web',
          rulesSource: weaponRule?.rulesSource ?? 'web-replica-temporary',
          bindingCertainty: weaponRule?.bindingCertainty ?? 'unresolved',
          clientPlacementFeature: word & 0x3,
          clientPlacementBranches: cloneClientPlacementBranches(
            weaponRule?.clientPlacementBranches,
          ),
          clientBranchCondition: weaponRule?.clientBranchCondition ?? null,
          runtimeInputSemanticsCertainty:
            weaponRule?.runtimeInputSemanticsCertainty ?? 'unresolved',
        };
        slotResult.itemSelector = selector;
        const attachment = {
          ...selector,
          kind: 'weapon-nif',
          slotIndex,
          sourceSlot: slotIndex,
          sourceSlotIndex: slotIndex,
          sourceSlotName: equipmentSlot,
          sourceWord: word,
          visible: eligible && Boolean(targetBoneName),
          renderReady: eligible && Boolean(targetBoneName),
          color: null,
          objectColor: decoded.objectColor,
        };
        weaponAttachments.push(attachment);
        if (!targetBoneName && eligible) {
          unknownAttachmentKeys.push(slotIndex);
          addUnresolved({
            code: 'WEAPON_ATTACHMENT_BONE_UNRESOLVED',
            scope: 'slot',
            slot: slotIndex,
            message: `武器槽 ${slotIndex} 的物品 NIF 尚无确认的骨架挂点`,
            selectorModel: decoded.model,
            word,
          });
        }
        slots.push(slotResult);
        continue;
      }

      const rule = ITEM_KEY_ATTACHMENT_RULES[slotIndex] ?? null;
      const branchSelected = rule
        ? rule.branchEvaluator === 'primitive-hood-absent'
          ? !primitiveHoodArmed
          : true
        : false;
      const branchConditionResult = !rule
        ? 'unmapped'
        : rule.branchEvaluator === 'primitive-hood-absent'
          ? primitiveHoodArmed
            ? 'hood-primitive-active'
            : 'no-primitive-hood'
          : 'always';
      const notRenderedDetail = !rule
        ? ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED
        : !branchSelected
          ? ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM
          : null;
      const selectedTargetBoneNames = rule && branchSelected
        ? [...rule.targetBoneNames]
        : [];
      const unsupportedHeavyNifModel =
        UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS.includes(decoded.model);
      const resourceRenderable = (
        decoded.model >= 100
        && decoded.model <= 9999
        && decoded.texture >= 1
        && decoded.texture <= 255
        && !unsupportedHeavyNifModel
      );
      const selector = {
        selectorKind: 'item-nif',
        selectorModel: decoded.model,
        selectorTexture: decoded.texture,
        selectorPathRule: 'data/item/%04d.nif',
        webMeshPathRule:
          '/api/appearance-assets/meshes/%04d.json?texture=%04d',
        attachmentChannel: 'key-rule',
        attachmentKey: slotIndex,
        keySlot: slotIndex,
        keyRule: keyRuleSnapshot(rule),
        keyRuleMapped: Boolean(rule),
        targetVisualSlots: [],
        targetVisualSlotNames: [],
        targetBoneName: selectedTargetBoneNames.length === 1
          ? selectedTargetBoneNames[0]
          : null,
        targetBoneNames: selectedTargetBoneNames,
        ruleTargetBoneNames: rule ? [...rule.targetBoneNames] : [],
        ruleTargetDummyIndices: rule ? [...rule.targetDummyIndices] : [],
        targetBoneSource: rule?.targetBoneSource ?? null,
        targetNodeMode: rule?.targetNodeMode ?? 'unresolved',
        mountSource: selectedTargetBoneNames.length > 0
          ? KEY_ATTACHMENT_MOUNT_SOURCE
          : null,
        conditional: rule?.conditional ?? false,
        conditionCertainty: rule?.conditionCertainty ?? 'unresolved',
        condition: rule?.condition ?? 'no key attachment branch recovered',
        conditionInputsResolved: rule?.conditionInputsResolved ?? false,
        runtimeInputSemanticsCertainty:
          rule?.runtimeInputSemanticsCertainty ?? 'unresolved',
        branchSelected,
        branchConditionResult,
        activeWeaponEligible: eligible,
        keySlotMappingCertainty: rule ? 'resolved' : 'unresolved',
        bindingCertainty: rule?.bindingCertainty ?? 'unresolved',
        rulesSource: rule?.rulesSource ?? APPEARANCE_RULES_SOURCE,
        finalResourcePath: null,
        resourceJoinCertainty: rule && branchSelected
          ? 'resolved-web'
          : 'unresolved',
        webRenderReady: false,
        notRenderedReason: rule && branchSelected
          ? null
          : 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
        notRenderedDetail,
      };
      slotResult.itemSelector = selector;

      if (!rule) {
        unknownAttachmentKeys.push(slotIndex);
        addUnresolved({
          code: 'ITEM_KEY_ATTACHMENT_UNMAPPED',
          scope: 'slot',
          slot: slotIndex,
          message: `lookcode key 槽 ${slotIndex} 的 model>=100 物品选择器没有已证实的挂接目标`,
          selectorModel: decoded.model,
          word,
        });
        attachments.push({
          ...selector,
          group: null,
          groupKey: null,
          slotIndex: null,
          slotKey: null,
          slotName: null,
          targetVisualSlot: null,
          sourceSlot: slotIndex,
          sourceSlotIndex: slotIndex,
          sourceSlotName: equipmentSlot,
          sourceWord: word,
          targetBoneName: null,
          targetBoneNames: [],
          ruleTargetBoneNames: [],
          targetBoneSource: null,
          targetNodeMode: 'unresolved',
          mountSource: null,
          branchSelected: false,
          branchConditionResult,
          visible: false,
          renderReady: false,
          webRenderReady: false,
          notRenderedReason: 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
          notRenderedDetail: ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED,
          color: null,
        });
      } else {
        if (rule.conditional) {
          conditionalSlots.push(slotIndex);
        }
        if (!branchSelected) {
          if (eligible) {
            if (rule.conditional) skippedConditionalSlots.push(slotIndex);
            keyAttachmentBranchSkips.push({
              slot: slotIndex,
              keySlot: slotIndex,
              sourceSlotName: equipmentSlot,
              selectorModel: decoded.model,
              selectorTexture: decoded.texture,
              branchEvaluator: rule.branchEvaluator,
              branchConditionResult,
              branchSelected: false,
              condition: rule.condition,
              notRenderedReason: ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
              notRenderedDetail:
                ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM,
            });
          }
          attachments.push({
            ...selector,
            group: null,
            groupKey: null,
            slotIndex: null,
            slotKey: null,
            slotName: null,
            targetVisualSlot: null,
            visualSlot: null,
            sourceSlot: slotIndex,
            sourceSlotIndex: slotIndex,
            sourceSlotName: equipmentSlot,
            sourceWord: word,
            kind: 'item-nif',
            targetBoneName: null,
            targetBoneNames: [],
            ruleTargetBoneNames: [...rule.targetBoneNames],
            targetBoneSource: rule.targetBoneSource,
            targetNodeMode: rule.targetNodeMode,
            mountSource: null,
            branchSelected: false,
            branchConditionResult,
            visible: eligible,
            renderReady: false,
            webRenderReady: false,
            resourceJoinCertainty: 'unresolved',
            notRenderedReason: ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED,
            notRenderedDetail:
              ATTACHMENT_UNRESOLVED_DETAILS.HOOD_PRIMITIVE_OVERRIDES_HELM,
            color: null,
          });
          slots.push(slotResult);
          continue;
        }
        if (eligible && rule.conditional) {
          resolvedConditionalSlots.push(slotIndex);
        }
        for (const targetBoneName of rule.targetBoneNames) {
          const attachmentNotRenderedReason = !eligible
            ? ITEM_KEY_ATTACHMENT_NOT_RENDERED
            : !resourceRenderable
              ? unsupportedHeavyNifModel
                ? 'UNSUPPORTED_EQUIPMENT_NIF'
                : ITEM_KEY_ATTACHMENT_NOT_RENDERED
              : null;
          const attachmentNotRenderedDetail = !eligible
            ? ATTACHMENT_UNRESOLVED_DETAILS.INACTIVE
            : !resourceRenderable && !unsupportedHeavyNifModel
              ? ATTACHMENT_UNRESOLVED_DETAILS.RESOURCE_INVALID
              : null;
          const attachment = {
            ...selector,
            group: null,
            groupKey: null,
            slotIndex: null,
            slotKey: null,
            slotName: null,
            targetVisualSlot: null,
            visualSlot: null,
            sourceSlot: slotIndex,
            sourceSlotIndex: slotIndex,
            sourceSlotName: equipmentSlot,
            sourceWord: word,
            kind: 'item-nif',
            targetBoneName,
            targetBoneNames: [targetBoneName],
            ruleTargetBoneNames: [...rule.targetBoneNames],
            ruleTargetDummyIndices: [...rule.targetDummyIndices],
            targetBoneSource: rule.targetBoneSource,
            targetNodeMode: rule.targetNodeMode,
            mountSource: KEY_ATTACHMENT_MOUNT_SOURCE,
            branchSelected: true,
            branchConditionResult,
            visible: eligible,
            renderReady: eligible,
            webRenderReady: eligible && resourceRenderable,
            resourceJoinCertainty: eligible ? 'resolved-web' : 'unresolved',
            notRenderedReason: attachmentNotRenderedReason,
            notRenderedDetail: attachmentNotRenderedDetail,
            color: null,
          };
          attachments.push(attachment);
        }
      }
    }

    slots.push(slotResult);
  }

  const visiblePrimitiveSlots = [...primitiveStateByVisualSlot.entries()]
    .map(([visualSlot, state]) => ({
      visualSlot,
      ...state.entry,
      overwrittenSourceSlotIndex: state.overwrittenSourceSlotIndex,
    }))
    .sort((left, right) => left.visualSlot - right.visualSlot);
  for (const state of primitiveStateByVisualSlot.values()) {
    visibleGroups.push(state.entry);
  }
  visibleGroups.sort((left, right) => (
    left.slotIndex - right.slotIndex
    || left.sourceSlot - right.sourceSlot
  ));
  for (const entry of visibleGroups) {
    recordVisibleColor({
      targetVisualSlot: entry.targetVisualSlot,
      sourceSlotIndex: entry.sourceSlot,
      color: entry.color,
      sourceWord: entry.sourceWord,
    });
  }

  const nonzeroSlotIndices = slots
    .filter((slot) => !slot.empty)
    .map((slot) => slot.slotIndex);
  const uniqueConditionalSlots = [...new Set(conditionalSlots)];
  const uniqueResolvedConditionalSlots = [
    ...new Set(resolvedConditionalSlots),
  ];
  const uniqueSkippedConditionalSlots = [
    ...new Set(skippedConditionalSlots),
  ];
  const primitivePresetMap = Object.fromEntries(
    [...primitiveStateByVisualSlot.entries()]
      .sort(([left], [right]) => left - right)
      .map(([visualSlot, state]) => [visualSlot, state.entry.group]),
  );

  return {
    source: APPEARANCE_RULES_SOURCE,
    lookcodeCount: LOOKCODE_WORD_SLOTS,
    clientSlotCount: CLIENT_LOOKCODE_SLOTS,
    lookcodes: [...words],
    activeWeapon,
    activeWeaponGroup: {
      activeWeapon: selectedActiveGroup.activeWeapon,
      key: selectedActiveGroup.key,
      slotIndices: [...selectedActiveGroup.slotIndices],
      slotNames: [...selectedActiveGroup.slotNames],
    },
    slots,
    visibleGroups,
    visiblePrimitiveSlots,
    primitiveGroupByVisualSlot: primitivePresetMap,
    attachments,
    weaponAttachments,
    colors,
    characterContext: {
      race: cloneValue(race),
      classId: cloneValue(classId),
      gender: cloneValue(gender),
    },
    unresolved,
    diagnostics: {
      providedLookcodeCount: providedCount,
      nonzeroSlotIndices,
      reservedNonzeroSlotIndices,
      activeWeaponSource,
      activeWeaponCandidates,
      inactiveWeaponSelectorSlots,
      primitiveHoodArmed,
      primitiveHoodSlotIndices: [...primitiveHoodSlotIndices],
      conditionalAttachmentSlots: uniqueConditionalSlots,
      resolvedConditionalAttachmentSlots: uniqueResolvedConditionalSlots,
      skippedConditionalAttachmentSlots: uniqueSkippedConditionalSlots,
      keyAttachmentBranchSkips: keyAttachmentBranchSkips.map((entry) => ({
        ...entry,
      })),
      keyAttachmentRulesSource: KEY_ATTACHMENT_RULES_SOURCE,
      unknownPrimitiveModels,
      unknownAttachmentKeys,
      weaponAttachmentCount: weaponAttachments.length,
      visibleWeaponAttachmentCount: weaponAttachments.filter(
        (entry) => entry.visible,
      ).length,
      nonWeaponAttachmentRecordCount: attachments.length,
      webRenderableNonWeaponAttachmentCount: attachments.filter(
        (entry) => entry.webRenderReady === true,
      ).length,
      nonWeaponAttachmentUnrenderedReasonCounts: countByValue(
        attachments,
        (entry) => entry.notRenderedReason,
      ),
      nonWeaponAttachmentUnrenderedDetailCounts: countByValue(
        attachments,
        (entry) => entry.notRenderedDetail,
      ),
      colorLookupFailures,
      primitivePresetCount: PRIMITIVE_PRESETS.length,
      dynamicColorTableCounts: Object.fromEntries(
        Object.entries(DYNAMIC_COLOR_TABLES).map(([name, table]) => [
          name,
          table.count,
        ]),
      ),
      knownUnresolvedRuleCount: GLOBAL_UNRESOLVED_RULES.length,
    },
  };
}

export function getDynamicColor(tableName, colorIndex) {
  const table = DYNAMIC_COLOR_TABLES[tableName];
  if (!table) {
    throw new RangeError(`未知动态颜色表: ${tableName}`);
  }
  if (
    !Number.isInteger(colorIndex)
    || colorIndex < 0
    || colorIndex >= table.entries.length
  ) {
    return null;
  }
  const entry = table.entries[colorIndex];
  return {
    table: table.name,
    index: entry.index,
    rgb: [...entry.rgb],
    hex: entry.hex,
    ...(colorIndex === 0 ? { clearDefaultCertainty: 'unresolved' } : {}),
  };
}

export function getActiveWeaponGroup(activeWeapon) {
  const group = activeWeaponGroup(activeWeapon);
  if (!group) {
    throw new RangeError('activeWeapon 必须是 0、1 或 2');
  }
  return {
    activeWeapon: group.activeWeapon,
    key: group.key,
    slotIndices: [...group.slotIndices],
    slotNames: [...group.slotNames],
    conflictPriority: group.conflictPriority,
  };
}
