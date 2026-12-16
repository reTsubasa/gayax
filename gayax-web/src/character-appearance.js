import {
  buildEquipmentLookcodes,
  decodeLookcode,
  resolveAppearance,
  UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS,
} from './appearance.js';
import { getItem } from './game-data.js';
import { buildBaseLookcodePreset } from './lookcode-presets.js';

export const CHARACTER_APPEARANCE_SCHEMA = 1;
export const CHARACTER_APPEARANCE_SOURCE = 'gayax-web-character-appearance-v1';
export const BASE_GROUP_POLICY_SOURCE = 'web-replica-temporary';

export const DEFAULT_BASE_VISUAL_SLOT_GROUPS = Object.freeze({
  1: 'Hair01',
  2: 'Head',
  3: 'Ears',
  9: 'Robebody',
  10: 'Longskirt',
  12: 'Gloves01',
  15: 'Boots',
});

export const VISUAL_GROUP_CONFLICT_FAMILIES = Object.freeze([
  Object.freeze([5, 9]),
  Object.freeze([6, 10, 11]),
  Object.freeze([12, 13, 14]),
  Object.freeze([15, 16, 17]),
]);

function compactUnresolved(entries) {
  const unique = new Map();
  for (const entry of entries ?? []) {
    if (!entry || typeof entry !== 'object' || typeof entry.code !== 'string') {
      continue;
    }
    const key = [
      entry.code,
      entry.scope ?? '',
      entry.slot ?? '',
      entry.targetVisualSlot ?? '',
    ].join(':');
    if (unique.has(key)) continue;
    unique.set(key, {
      code: entry.code,
      scope: entry.scope ?? null,
      slot: entry.slot ?? null,
      targetVisualSlot: entry.targetVisualSlot ?? null,
      message: entry.message ?? null,
    });
  }
  return [...unique.values()];
}

export function composeVisibleGroups(
  resolved,
  { baseVisualSlotGroups = DEFAULT_BASE_VISUAL_SLOT_GROUPS } = {},
) {
  const baseSlots = new Map(
    Object.entries(baseVisualSlotGroups)
      .map(([slot, group]) => [Number(slot), group])
      .filter(([slot, group]) => Number.isInteger(slot) && typeof group === 'string'),
  );
  const overrides = new Map();
  for (const entry of resolved?.visiblePrimitiveSlots ?? []) {
    const slot = Number(entry?.targetVisualSlot ?? entry?.visualSlot);
    const group = entry?.group;
    if (!Number.isInteger(slot) || typeof group !== 'string' || !group) {
      continue;
    }
    overrides.set(slot, {
      group,
      visualSlot: slot,
      source: 'lookcode',
      selectorModel: entry.selectorModel ?? entry.selector ?? null,
      selectorTexture: entry.selectorTexture ?? entry.texture ?? null,
      sourceSlot: entry.sourceSlot ?? null,
      sourceSlotName: entry.sourceSlotName ?? null,
      sourceWord: entry.sourceWord ?? null,
    });
  }

  for (const family of VISUAL_GROUP_CONFLICT_FAMILIES) {
    if (!family.some((slot) => overrides.has(slot))) continue;
    for (const slot of family) {
      baseSlots.delete(slot);
    }
  }
  for (const slot of overrides.keys()) {
    baseSlots.delete(slot);
  }

  const visibleGroupDetails = [];
  for (const [slot, group] of baseSlots.entries()) {
    visibleGroupDetails.push({
      group,
      visualSlot: slot,
      source: 'base-default',
      selectorModel: null,
      selectorTexture: null,
      sourceSlot: null,
      sourceSlotName: null,
      sourceWord: null,
    });
  }
  for (const [slot, entry] of overrides.entries()) {
    visibleGroupDetails.push(entry);
  }
  visibleGroupDetails.sort((left, right) => left.visualSlot - right.visualSlot);

  return {
    visibleGroups: visibleGroupDetails.map((entry) => entry.group),
    visibleGroupDetails,
    baseVisualSlotGroups: Object.fromEntries(
      [...baseSlots.entries()].sort(([left], [right]) => left - right),
    ),
  };
}

function compactAttachments(attachments) {
  const grouped = new Map();
  for (const entry of attachments ?? []) {
    const key = [
      entry.sourceSlot ?? '',
      entry.selectorModel ?? '',
      entry.selectorTexture ?? '',
      entry.conditional ? 'conditional' : 'direct',
    ].join(':');
    const existing = grouped.get(key);
    const targets = existing?.targetVisualSlots ?? new Set();
    for (const slot of Array.isArray(entry.targetVisualSlots)
      ? entry.targetVisualSlots
      : [entry.targetVisualSlot]) {
      if (Number.isInteger(slot)) targets.add(slot);
    }
    if (existing) continue;
    grouped.set(key, {
      sourceSlot: entry.sourceSlot ?? null,
      sourceSlotName: entry.sourceSlotName ?? null,
      selectorModel: entry.selectorModel ?? null,
      selectorTexture: entry.selectorTexture ?? null,
      targetVisualSlots: targets,
      conditional: Boolean(entry.conditional),
      visible: Boolean(entry.visible),
      protocolRenderReady: Boolean(entry.renderReady),
      webRenderReady: false,
      notRenderedReason: 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
    });
  }
  return [...grouped.values()].map((entry) => ({
    ...entry,
    targetVisualSlots: [...entry.targetVisualSlots].sort((left, right) => left - right),
  }));
}

export function compactWeaponAttachments(
  attachments,
  equippedSlots,
  lookupItem,
) {
  const slotByIndex = new Map(
    (equippedSlots ?? []).map((entry) => [entry.slotIndex, entry]),
  );
  const unsupported = new Set(UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS);
  return (attachments ?? []).map((entry) => {
    const equipped = slotByIndex.get(entry.slotIndex) ?? null;
    let item = null;
    if (equipped && typeof lookupItem === 'function') {
      try {
        item = lookupItem(equipped.itemId);
      } catch {
        item = null;
      }
    }
    const weaponType = typeof item?.weaponType === 'string'
      && item.weaponType
      ? item.weaponType
      : null;
    const isShield = entry.slotIndex === 0 && weaponType === 'shield';
    const targetBoneName = isShield
      ? 'Dummy_shield'
      : entry.targetBoneName ?? null;
    const selectorModel = Number(entry.selectorModel) || 0;
    const selectorTexture = Number(entry.selectorTexture) || 0;
    const isUnsupported = unsupported.has(selectorModel);
    const visible = Boolean(entry.visible);
    const webRenderReady = Boolean(
      visible
      && targetBoneName
      && selectorModel >= 100
      && selectorTexture >= 1
      && selectorTexture <= 255
      && !isUnsupported,
    );
    let notRenderedReason = null;
    if (!visible) {
      notRenderedReason = 'INACTIVE_WEAPON_GROUP';
    } else if (isUnsupported) {
      notRenderedReason = 'UNSUPPORTED_EQUIPMENT_NIF';
    } else if (!targetBoneName) {
      notRenderedReason = 'WEAPON_ATTACHMENT_BONE_UNRESOLVED';
    } else if (!webRenderReady) {
      notRenderedReason = 'WEAPON_ATTACHMENT_RESOURCE_INVALID';
    }
    const modelId = String(selectorModel).padStart(4, '0');
    const textureId = String(selectorTexture).padStart(4, '0');
    return {
      slotIndex: entry.slotIndex,
      sourceSlotName: entry.sourceSlotName,
      itemId: equipped?.itemId ?? null,
      itemName: equipped?.itemName ?? item?.name ?? null,
      weaponType,
      selectorModel,
      selectorTexture,
      protocolLookcode: equipped?.word ?? null,
      sourceWord: entry.sourceWord ?? equipped?.word ?? null,
      targetVisualSlots: [],
      targetBoneName,
      targetBoneSource: isShield
        ? 'item.weaponType=shield -> Dummy_shield'
        : 'weapon-slot-rule',
      mountSource: 'gayax-character-skeleton-dummy',
      rulesSource: 'web-replica-temporary',
      bindingCertainty: 'B-inferred',
      meshUrl: selectorModel >= 100 && selectorTexture > 0
        ? `/api/appearance-assets/meshes/${modelId}.json?texture=${textureId}`
        : null,
      textureUrl: selectorTexture > 0
        ? `/api/appearance-assets/textures/${textureId}.png`
        : null,
      visible,
      protocolRenderReady: Boolean(entry.renderReady),
      webRenderReady,
      notRenderedReason,
    };
  });
}

export function compactColors(colors) {
  const result = {};
  for (const key of ['hairBeard', 'body', 'face']) {
    result[key] = (colors?.[key]?.entries ?? []).map((entry) => ({
      targetVisualSlot: entry.targetVisualSlot,
      targetSlotName: entry.targetSlotName,
      sourceSlotName: entry.sourceSlotName,
      index: entry.index,
      resolved: entry.resolved,
      hex: entry.hex ?? null,
      rgb: Array.isArray(entry.rgb) ? [...entry.rgb] : null,
      ...(entry.clearDefaultCertainty
        ? { clearDefaultCertainty: entry.clearDefaultCertainty }
        : {}),
    }));
  }
  return result;
}

export function compactEquippedSlots(equippedSlots) {
  return (equippedSlots ?? []).map((entry) => ({
    slotIndex: entry.slotIndex,
    slotName: entry.slotName,
    itemId: entry.itemId,
    itemName: entry.itemName,
    lookcode: entry.word,
    instanceColor: entry.instanceColor,
    instanceColorApplied: Boolean(entry.instanceColorApplied),
    decoded: {
      model: entry.decoded?.model ?? 0,
      texture: entry.decoded?.texture ?? 0,
      feature: entry.decoded?.feature ?? 0,
      objectColor: entry.decoded?.objectColor ?? 0,
    },
  }));
}

export function deriveCharacterAppearance({
  character,
  inventory = [],
  lookupItem = getItem,
} = {}) {
  if (!character || typeof character !== 'object' || !Array.isArray(inventory)) {
    return null;
  }
  try {
    const equippedItems = inventory
      .map((row) => ({
        row,
        equippedSlot: row?.equipped_slot ?? row?.equippedSlot ?? null,
      }))
      .filter(({ equippedSlot }) => (
        typeof equippedSlot === 'string' && equippedSlot.length > 0
      ))
      .map(({ row, equippedSlot }) => ({
        itemId: Number(row.item_key ?? row.itemId),
        equippedSlot,
        instanceColor: Number.isInteger(row.instance_color)
          ? row.instance_color
          : Number.isInteger(row.instanceColor)
            ? row.instanceColor
            : 0,
      }));
    const built = buildEquipmentLookcodes(equippedItems, { lookupItem });
    const resolved = resolveAppearance({
      lookcodes: built.lookcodes,
      activeWeapon: built.activeWeapon,
      race: character.raceId ?? null,
      classId: character.classId ?? null,
      gender: character.genderId ?? null,
    });
    const basePreset = buildBaseLookcodePreset({
      raceId: character.raceId ?? null,
      classId: character.classId ?? null,
      genderId: character.genderId ?? null,
    });
    const composed = composeVisibleGroups(resolved);
    const weaponAttachments = compactWeaponAttachments(
      resolved.weaponAttachments,
      built.equippedSlots,
      lookupItem,
    );
    const unsupportedWeaponAttachments = weaponAttachments.filter(
      (entry) => entry.notRenderedReason === 'UNSUPPORTED_EQUIPMENT_NIF',
    );
    const unresolved = compactUnresolved([
      ...resolved.unresolved,
      ...basePreset.unresolved,
      {
        code: 'LOOKCODE_BASE_PRESET_NOT_APPLIED_TO_RENDER',
        scope: 'web-renderer',
        message:
          'lookcode.txt 的种族/性别与职业预设已解析并随外观包输出，但零值槽的客户端合并/清除语义尚未闭合，当前未覆盖可见部件。',
      },
      ...(resolved.attachments.length > 0
        ? [{
          code: 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
          scope: 'web-renderer',
          message:
            '非武器 key 槽的物品 NIF 选择器仍缺少条件分支与挂点证据，当前不渲染并以诊断保留。',
        }]
        : []),
      ...unsupportedWeaponAttachments.map((entry) => ({
        code: 'UNSUPPORTED_EQUIPMENT_NIF',
        scope: 'web-renderer',
        slot: entry.slotIndex,
        targetVisualSlot: null,
        message: `武器模型 ${entry.selectorModel} 的 NIF 无法由静态解析器读取，未伪造替代网格。`,
      })),
    ]);
    const visibleGroupDetails = composed.visibleGroupDetails.map((entry) => ({
      group: entry.group,
      visualSlot: entry.visualSlot,
      source: entry.source,
      selectorModel: entry.selectorModel,
      selectorTexture: entry.selectorTexture,
      sourceSlot: entry.sourceSlot,
      selectorFeature: entry.sourceWord === null
        ? null
        : decodeLookcode(entry.sourceWord).feature,
    }));
    return {
      schema: CHARACTER_APPEARANCE_SCHEMA,
      source: CHARACTER_APPEARANCE_SOURCE,
      rulesSource: resolved.source,
      baseGroupsSource: BASE_GROUP_POLICY_SOURCE,
      characterContext: {
        race: resolved.characterContext.race,
        classId: resolved.characterContext.classId,
        gender: resolved.characterContext.gender,
      },
      lookcodeCount: resolved.lookcodeCount,
      clientSlotCount: resolved.clientSlotCount,
      lookcodes: [...resolved.lookcodes],
      activeWeapon: resolved.activeWeapon,
      activeWeaponGroup: {
        activeWeapon: resolved.activeWeaponGroup.activeWeapon,
        key: resolved.activeWeaponGroup.key,
        slotNames: [...resolved.activeWeaponGroup.slotNames],
      },
      baseLookcodePreset: {
        source: basePreset.source,
        combinationRule: basePreset.combinationRule,
        combinationConfidence: basePreset.combinationConfidence,
        raceSelection: { ...basePreset.raceSelection },
        classSelection: { ...basePreset.classSelection },
        lookcodeCount: basePreset.lookcodeCount,
        clientSlotCount: basePreset.clientSlotCount,
        lookcodes: [...basePreset.lookcodes],
        nonzeroSlotIndices: [...basePreset.nonzeroSlotIndices],
        provenance: basePreset.provenance.map((entry) => (
          entry === null ? null : { ...entry }
        )),
        runtimeApplied: false,
        notAppliedReason: 'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
      },
      visibleGroups: [...composed.visibleGroups],
      visibleGroupDetails,
      primitiveGroupByVisualSlot: {
        ...resolved.primitiveGroupByVisualSlot,
      },
      equippedSlots: compactEquippedSlots(built.equippedSlots),
      attachments: compactAttachments(resolved.attachments),
      weaponAttachments,
      colors: compactColors(resolved.colors),
      unresolved,
      diagnostics: {
        equippedCount: built.diagnostics.equippedCount,
        skippedCount: built.diagnostics.skippedCount,
        lookcodeWarningCodes: built.warnings.map((entry) => entry.code),
        visibleGroupCount: composed.visibleGroups.length,
        attachmentCount: resolved.attachments.length,
        weaponAttachmentCount: weaponAttachments.length,
        visibleWeaponAttachmentCount: weaponAttachments.filter(
          (entry) => entry.visible,
        ).length,
        basePresetNonzeroSlotCount: basePreset.nonzeroSlotIndices.length,
        unresolvedCount: unresolved.length,
      },
    };
  } catch {
    return null;
  }
}
