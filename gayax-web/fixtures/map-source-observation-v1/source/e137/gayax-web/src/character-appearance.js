import {
  APPEARANCE_RULES_SOURCE,
  ATTACHMENT_UNRESOLVED_DETAILS,
  EQUIPMENT_SLOT_LABELS,
  LOOK_NO_GEOMETRY_CAUSES,
  LOOK_NO_GEOMETRY_CODE,
  LOOK_NO_GEOMETRY_KINDS,
  VISUAL_SLOT_DEFINITIONS,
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

const ITEM_KEY_ATTACHMENT_NOT_RENDERED = 'ITEM_KEY_ATTACHMENT_NOT_RENDERED';
const UNSUPPORTED_EQUIPMENT_NIF = 'UNSUPPORTED_EQUIPMENT_NIF';
const APPEARANCE_MESH_BASE_PATH = '/api/appearance-assets/meshes';
const APPEARANCE_TEXTURE_BASE_PATH = '/api/appearance-assets/textures';

const UNRESOLVED_OPTIONAL_FIELDS = Object.freeze([
  'itemId',
  'itemName',
  'selectorModel',
  'selectorTexture',
  'noGeometryCause',
  'noGeometryKind',
  'visualGeometryExpected',
  'isAttributeOnlyAccessory',
]);

function countByValue(entries, pickValue) {
  const counts = {};
  for (const entry of entries ?? []) {
    const value = pickValue(entry);
    if (typeof value !== 'string' || !value) continue;
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

function lookupItemSafely(lookupItem, itemId) {
  if (typeof lookupItem !== 'function' || itemId === null) return null;
  try {
    return lookupItem(itemId);
  } catch {
    return null;
  }
}

function normalizeSlotIndex(value) {
  if (Number.isInteger(value) && value >= 0) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return null;
}

function inferNoGeometryCause(selectorModel, selectorTexture) {
  const modelZero = selectorModel === 0;
  const textureZero = selectorTexture === 0;
  if (modelZero && textureZero) {
    return LOOK_NO_GEOMETRY_CAUSES.MODEL_AND_TEXTURE_ZERO;
  }
  if (modelZero) return LOOK_NO_GEOMETRY_CAUSES.MODEL_ZERO;
  if (textureZero) return LOOK_NO_GEOMETRY_CAUSES.TEXTURE_ZERO;
  return null;
}

function assetUrlParts(selectorModel, selectorTexture) {
  const validModel = (
    Number.isInteger(selectorModel)
    && selectorModel >= 100
    && selectorModel <= 9999
  );
  const validTexture = (
    Number.isInteger(selectorTexture)
    && selectorTexture >= 1
    && selectorTexture <= 255
  );
  const modelId = String(selectorModel).padStart(4, '0');
  const textureId = String(selectorTexture).padStart(4, '0');
  return {
    validModel,
    validTexture,
    meshUrl: validModel && validTexture
      ? `${APPEARANCE_MESH_BASE_PATH}/${modelId}.json?texture=${textureId}`
      : null,
    textureUrl: validTexture
      ? `${APPEARANCE_TEXTURE_BASE_PATH}/${textureId}.png`
      : null,
  };
}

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
    const compact = {
      code: entry.code,
      scope: entry.scope ?? null,
      slot: entry.slot ?? null,
      targetVisualSlot: entry.targetVisualSlot ?? null,
      message: entry.message ?? null,
    };
    for (const field of UNRESOLVED_OPTIONAL_FIELDS) {
      if (entry[field] !== undefined && entry[field] !== null) {
        compact[field] = entry[field];
      }
    }
    unique.set(key, compact);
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

export function compactAttachments(attachments, equippedSlots, lookupItem) {
  const slotByIndex = new Map(
    (equippedSlots ?? []).map((entry) => [entry.slotIndex, entry]),
  );
  const unsupported = new Set(UNSUPPORTED_EQUIPMENT_NIF_MODEL_IDS);
  const grouped = new Map();
  for (const entry of attachments ?? []) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const sourceSlotIndex = normalizeSlotIndex(
      entry.sourceSlotIndex
      ?? entry.sourceSlot
      ?? entry.keySlot
      ?? entry.attachmentKey
      ?? entry.key,
    );
    const equipped = sourceSlotIndex === null
      ? null
      : slotByIndex.get(sourceSlotIndex) ?? null;
    const selectorModel = Number(
      entry.selectorModel ?? equipped?.decoded?.model,
    ) || 0;
    const selectorTexture = Number(
      entry.selectorTexture ?? equipped?.decoded?.texture,
    ) || 0;
    const conditional = Boolean(
      entry.conditional ?? entry.keyRule?.conditional,
    );
    const rawTargetBoneName = (
      typeof entry.targetBoneName === 'string' && entry.targetBoneName
        ? entry.targetBoneName
        : ''
    );
    const key = [
      sourceSlotIndex ?? '',
      selectorModel,
      selectorTexture,
      conditional ? 'conditional' : 'direct',
      rawTargetBoneName,
    ].join(':');
    let group = grouped.get(key);
    if (!group) {
      group = {
        entries: [],
        sourceSlotIndex,
        sourceSlotName:
          entry.sourceSlotName
          ?? equipped?.slotName
          ?? EQUIPMENT_SLOT_LABELS[sourceSlotIndex]
          ?? null,
        selectorModel,
        selectorTexture,
        conditional,
        targetVisualSlots: new Set(),
        targetBoneNames: new Set(),
        ruleTargetBoneNames: new Set(),
        ruleTargetDummyIndices: new Set(),
      };
      grouped.set(key, group);
    }
    group.entries.push(entry);
    if (rawTargetBoneName) group.targetBoneNames.add(rawTargetBoneName);
    for (const boneName of entry.ruleTargetBoneNames ?? []) {
      if (typeof boneName === 'string' && boneName) {
        group.ruleTargetBoneNames.add(boneName);
      }
    }
    for (const dummyIndex of entry.ruleTargetDummyIndices ?? []) {
      if (Number.isInteger(dummyIndex)) {
        group.ruleTargetDummyIndices.add(dummyIndex);
      }
    }
    const directTarget = Number.isInteger(entry.targetVisualSlot)
      ? [entry.targetVisualSlot]
      : [];
    const targetList = Array.isArray(entry.targetVisualSlots)
      ? entry.targetVisualSlots
      : [];
    const fallbackTargets = (
      directTarget.length === 0
      && targetList.length === 0
      && Number.isInteger(entry.slotIndex)
    )
      ? [entry.slotIndex]
      : [];
    for (const slot of [...directTarget, ...targetList, ...fallbackTargets]) {
      if (Number.isInteger(slot)) group.targetVisualSlots.add(slot);
    }
  }

  return [...grouped.values()].map((group) => {
    const entries = group.entries;
    const representative = entries[0];
    const equipped = group.sourceSlotIndex === null
      ? null
      : slotByIndex.get(group.sourceSlotIndex) ?? null;
    const item = lookupItemSafely(lookupItem, equipped?.itemId ?? null);
    const targetVisualSlots = [...group.targetVisualSlots]
      .sort((left, right) => left - right);
    const targetVisualSlotNames = targetVisualSlots.map(
      (slot) => VISUAL_SLOT_DEFINITIONS[slot]?.name ?? null,
    );
    const rawKeyRule = entries.find((entry) => entry.keyRule)?.keyRule ?? null;
    for (const boneName of rawKeyRule?.targetBoneNames ?? []) {
      if (typeof boneName === 'string' && boneName) {
        group.ruleTargetBoneNames.add(boneName);
      }
    }
    for (const dummyIndex of rawKeyRule?.targetDummyIndices ?? []) {
      if (Number.isInteger(dummyIndex)) {
        group.ruleTargetDummyIndices.add(dummyIndex);
      }
    }
    const ruleTargetBoneNames = [...group.ruleTargetBoneNames];
    const ruleTargetDummyIndices = [...group.ruleTargetDummyIndices]
      .sort((left, right) => left - right);
    const keyRule = rawKeyRule
      ? {
        keySlot: rawKeyRule.keySlot ?? null,
        targetVisualSlots: Array.isArray(rawKeyRule.targetVisualSlots)
          ? [...rawKeyRule.targetVisualSlots]
          : [],
        targetBoneNames: Array.isArray(rawKeyRule.targetBoneNames)
          ? [...rawKeyRule.targetBoneNames]
          : [...ruleTargetBoneNames],
        targetDummyIndices: Array.isArray(rawKeyRule.targetDummyIndices)
          ? [...rawKeyRule.targetDummyIndices]
          : [...ruleTargetDummyIndices],
        targetNodeMode: rawKeyRule.targetNodeMode ?? null,
        targetBoneSource: rawKeyRule.targetBoneSource ?? null,
        rulesSource: rawKeyRule.rulesSource ?? null,
        bindingCertainty: rawKeyRule.bindingCertainty ?? null,
        conditional: Boolean(rawKeyRule.conditional),
        conditionCertainty: rawKeyRule.conditionCertainty ?? 'unresolved',
        condition: rawKeyRule.condition ?? null,
        conditionInputsResolved: Boolean(rawKeyRule.conditionInputsResolved),
        branchEvaluator: rawKeyRule.branchEvaluator ?? null,
        runtimeInputSemanticsCertainty:
          rawKeyRule.runtimeInputSemanticsCertainty ?? null,
      }
      : null;
    const keyRuleMapped = entries.every((entry) => (
      entry.keyRuleMapped === true
      || (entry.keyRuleMapped === undefined && Boolean(entry.keyRule))
    ));
    const visible = entries.every((entry) => Boolean(entry.visible));
    const protocolRenderReady = entries.every(
      (entry) => Boolean(entry.renderReady),
    );
    const rawWebRenderReady = entries.every(
      (entry) => entry.webRenderReady === true,
    );
    const keySlotMappingCertainty = entries.every(
      (entry) => entry.keySlotMappingCertainty === 'resolved',
    ) ? 'resolved' : 'unresolved';
    const targetBoneNames = [...group.targetBoneNames];
    const targetBoneName = targetBoneNames.length === 1
      ? targetBoneNames[0]
      : null;
    const branchSelected = entries.every(
      (entry) => entry.branchSelected !== false,
    );
    const branchConditionResult = entries.find((entry) => (
      typeof entry.branchConditionResult === 'string'
      && entry.branchConditionResult
    ))?.branchConditionResult ?? null;
    const bindingCertainties = new Set(entries.map((entry) => (
      typeof entry.bindingCertainty === 'string' && entry.bindingCertainty
        ? entry.bindingCertainty
        : 'unresolved'
    )));
    const bindingCertainty = bindingCertainties.size === 1
      ? [...bindingCertainties][0]
      : 'unresolved';
    const rawNotRenderedDetail = entries.find(
      (entry) => typeof entry.notRenderedDetail === 'string'
        && entry.notRenderedDetail,
    )?.notRenderedDetail ?? null;
    const rawExplicitReason = entries.find((entry) => (
      typeof entry.notRenderedReason === 'string'
      && entry.notRenderedReason
      && entry.notRenderedReason !== ITEM_KEY_ATTACHMENT_NOT_RENDERED
    ))?.notRenderedReason ?? null;
    const conditionCertainty = entries.every((entry) => (
      typeof entry.conditionCertainty === 'string'
      && entry.conditionCertainty
      && entry.conditionCertainty === entries[0].conditionCertainty
    )) ? entries[0].conditionCertainty : 'unresolved';
    const condition = entries.find(
      (entry) => typeof entry.condition === 'string' && entry.condition,
    )?.condition ?? keyRule?.condition ?? null;
    const selectorKind = representative.selectorKind ?? 'item-nif';
    const selectorPathRule = representative.selectorPathRule
      ?? 'data/item/%04d.nif';
    const rulesSource = entries.find(
      (entry) => typeof entry.rulesSource === 'string' && entry.rulesSource,
    )?.rulesSource ?? APPEARANCE_RULES_SOURCE;
    const targetBoneSource = entries.find(
      (entry) => typeof entry.targetBoneSource === 'string'
        && entry.targetBoneSource,
    )?.targetBoneSource ?? keyRule?.targetBoneSource ?? null;
    const targetNodeModes = new Set(entries.map((entry) => (
      typeof entry.targetNodeMode === 'string' && entry.targetNodeMode
        ? entry.targetNodeMode
        : 'unresolved'
    )));
    const targetNodeMode = targetNodeModes.size === 1
      ? [...targetNodeModes][0]
      : 'unresolved';
    const mountSource = targetBoneName
      ? entries.find((entry) => (
        typeof entry.mountSource === 'string' && entry.mountSource
      ))?.mountSource ?? 'gayax-character-skeleton-dummy'
      : null;
    const {
      validModel,
      validTexture,
      meshUrl,
      textureUrl,
    } = assetUrlParts(group.selectorModel, group.selectorTexture);
    const isUnsupported = unsupported.has(group.selectorModel);
    const rawNoGeometryCause = entries.find(
      (entry) => typeof entry.noGeometryCause === 'string'
        && entry.noGeometryCause,
    )?.noGeometryCause ?? equipped?.noGeometryCause ?? null;
    const noGeometryKind = entries.find(
      (entry) => typeof entry.noGeometryKind === 'string'
        && entry.noGeometryKind,
    )?.noGeometryKind ?? equipped?.noGeometryKind ?? null;
    const inferredNoGeometryCause = inferNoGeometryCause(
      group.selectorModel,
      group.selectorTexture,
    );
    const hasNoGeometry = Boolean(
      equipped?.hasNoGeometry
      || entries.some((entry) => Boolean(entry.hasNoGeometry))
      || rawNoGeometryCause
      || inferredNoGeometryCause
    );
    const noGeometryCause = hasNoGeometry
      ? rawNoGeometryCause ?? inferredNoGeometryCause
      : null;
    const visualGeometryExpected = (
      noGeometryKind
      === LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY
    );
    const isAttributeOnlyAccessory = (
      noGeometryKind === LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY
    );
    const webRenderReady = Boolean(
      visible
      && protocolRenderReady
      && keyRuleMapped
      && keySlotMappingCertainty === 'resolved'
      && branchSelected
      && targetBoneName
      && targetBoneNames.length === 1
      && targetNodeMode === 'character-skeleton-dummy'
      && validModel
      && validTexture
      && !isUnsupported
      && !hasNoGeometry
      && rawWebRenderReady,
    );
    let notRenderedReason = null;
    let notRenderedDetail = null;
    if (!webRenderReady) {
      if (hasNoGeometry) {
        notRenderedReason = LOOK_NO_GEOMETRY_CODE;
        notRenderedDetail = noGeometryCause ?? noGeometryKind;
      } else if (isUnsupported) {
        notRenderedReason = UNSUPPORTED_EQUIPMENT_NIF;
      } else if (!keyRuleMapped) {
        notRenderedReason = ITEM_KEY_ATTACHMENT_NOT_RENDERED;
        notRenderedDetail = ATTACHMENT_UNRESOLVED_DETAILS.KEY_RULE_UNMAPPED;
      } else if (!branchSelected) {
        notRenderedReason = rawExplicitReason
          ?? 'ITEM_KEY_ATTACHMENT_BRANCH_NOT_SELECTED';
        notRenderedDetail = rawNotRenderedDetail
          ?? ATTACHMENT_UNRESOLVED_DETAILS.CONDITIONAL_BRANCH;
      } else if (!visible) {
        notRenderedReason = (
          rawExplicitReason ?? ATTACHMENT_UNRESOLVED_DETAILS.INACTIVE
        );
        notRenderedDetail = rawExplicitReason
          ? rawNotRenderedDetail
          : ATTACHMENT_UNRESOLVED_DETAILS.INACTIVE;
      } else if (!validModel || !validTexture) {
        notRenderedReason = ITEM_KEY_ATTACHMENT_NOT_RENDERED;
        notRenderedDetail = ATTACHMENT_UNRESOLVED_DETAILS.RESOURCE_INVALID;
      } else if (keySlotMappingCertainty !== 'resolved') {
        notRenderedReason = ITEM_KEY_ATTACHMENT_NOT_RENDERED;
        notRenderedDetail =
          ATTACHMENT_UNRESOLVED_DETAILS.KEY_SLOT_MAPPING_UNCONFIRMED;
      } else if (
        !targetBoneName
        || targetBoneNames.length !== 1
        || targetNodeMode !== 'character-skeleton-dummy'
      ) {
        notRenderedReason = ITEM_KEY_ATTACHMENT_NOT_RENDERED;
        notRenderedDetail = ATTACHMENT_UNRESOLVED_DETAILS.TARGET_BONE_UNRESOLVED;
      } else {
        notRenderedReason = (
          rawExplicitReason ?? ITEM_KEY_ATTACHMENT_NOT_RENDERED
        );
        notRenderedDetail = rawNotRenderedDetail;
      }
    }
    const resourceJoinCertainty = webRenderReady
      ? representative.resourceJoinCertainty ?? 'resolved-web'
      : representative.resourceJoinCertainty ?? 'unresolved';
    const protocolLookcode = equipped?.word ?? representative.sourceWord ?? null;
    return {
      kind: 'non-weapon-nif',
      itemId: equipped?.itemId ?? null,
      itemName: equipped?.itemName ?? item?.name ?? null,
      itemCategory: item?.category ?? null,
      attachmentChannel: representative.attachmentChannel ?? 'key-rule',
      sourceSlot: group.sourceSlotIndex,
      sourceSlotIndex: group.sourceSlotIndex,
      sourceSlotName: group.sourceSlotName,
      keySlot: normalizeSlotIndex(
        representative.keySlot
        ?? representative.attachmentKey
        ?? group.sourceSlotIndex,
      ),
      keyRule,
      ruleTargetVisualSlots: keyRule
        ? [...keyRule.targetVisualSlots]
        : [],
      ruleTargetBoneNames,
      ruleTargetDummyIndices,
      keyRuleMapped,
      selectorKind,
      selectorModel: group.selectorModel,
      selectorTexture: group.selectorTexture,
      selectorPathRule,
      meshUrl,
      textureUrl,
      protocolLookcode,
      sourceWord: representative.sourceWord ?? protocolLookcode,
      targetVisualSlots,
      targetVisualSlotNames,
      targetBoneName,
      targetBoneNames,
      targetBoneSource,
      mountSource,
      targetNodeMode,
      conditional: group.conditional,
      conditionCertainty,
      condition,
      branchSelected,
      branchConditionResult,
      visible,
      protocolRenderReady,
      keySlotMappingCertainty,
      bindingCertainty,
      rulesSource,
      resourceJoinCertainty,
      finalResourcePath: representative.finalResourcePath ?? null,
      hasNoGeometry,
      noGeometryCause,
      noGeometryKind,
      visualGeometryExpected,
      isAttributeOnlyAccessory,
      webRenderReady,
      notRenderedReason,
      notRenderedDetail,
    };
  });
}

function cloneClientPlacementBranches(branches) {
  return (branches ?? []).map((branch) => ({
    branchId: branch?.branchId ?? null,
    condition: branch?.condition ?? null,
    targetBoneName: branch?.targetBoneName ?? null,
    targetDummyIndex: branch?.targetDummyIndex ?? null,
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
    const targetBoneNames = targetBoneName ? [targetBoneName] : [];
    const clientRuleTargetBoneNames = Array.isArray(entry.clientRuleTargetBoneNames)
      ? [...entry.clientRuleTargetBoneNames]
      : [];
    const clientPlacementBranches = cloneClientPlacementBranches(
      entry.clientPlacementBranches,
    );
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
      targetBoneNames,
      ruleTargetBoneNames: clientRuleTargetBoneNames,
      targetBoneSource: isShield
        ? 'item.weaponType=shield -> Dummy_shield'
        : entry.targetBoneSource ?? 'weapon-slot-rule',
      mountSource: targetBoneName
        ? entry.mountSource ?? 'gayax-character-skeleton-dummy'
        : null,
      targetNodeMode: entry.targetNodeMode
        ?? (targetBoneName ? 'character-skeleton-dummy' : 'unresolved'),
      rulesSource: entry.rulesSource ?? 'web-replica-temporary',
      bindingCertainty: entry.bindingCertainty ?? 'B-inferred',
      clientPlacementFeature: Number.isInteger(entry.clientPlacementFeature)
        ? entry.clientPlacementFeature
        : Number.isInteger(entry.sourceWord)
          ? entry.sourceWord & 0x3
          : null,
      clientPlacementBranches,
      clientBranchCondition: entry.clientBranchCondition ?? null,
      runtimeInputSemanticsCertainty:
        entry.runtimeInputSemanticsCertainty ?? 'unresolved',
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
    hasNoGeometry: Boolean(entry.hasNoGeometry),
    noGeometryCause: entry.noGeometryCause ?? null,
    noGeometryKind: entry.noGeometryKind ?? null,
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
    const noGeometryLooks = built.noGeometryLooks.map((entry) => ({
      ...entry,
    }));
    const attachments = compactAttachments(
      resolved.attachments,
      built.equippedSlots,
      lookupItem,
    );
    const weaponAttachments = compactWeaponAttachments(
      resolved.weaponAttachments,
      built.equippedSlots,
      lookupItem,
    );
    const unsupportedWeaponAttachments = weaponAttachments.filter(
      (entry) => entry.notRenderedReason === 'UNSUPPORTED_EQUIPMENT_NIF',
    );
    const unsupportedNonWeaponAttachments = attachments.filter(
      (entry) => entry.notRenderedReason === UNSUPPORTED_EQUIPMENT_NIF,
    );
    const unrenderedNonWeaponAttachments = attachments.filter(
      (entry) => entry.webRenderReady !== true,
    );
    const skippedNonWeaponAttachments = unrenderedNonWeaponAttachments.filter(
      (entry) => entry.keyRuleMapped && entry.branchSelected === false,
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
      ...noGeometryLooks.map((entry) => ({
        ...entry,
        scope: 'web-renderer',
        slot: entry.slotIndex,
        targetVisualSlot: null,
      })),
      ...(unrenderedNonWeaponAttachments.some((entry) => (
        entry.notRenderedReason === ITEM_KEY_ATTACHMENT_NOT_RENDERED
      ))
        ? [{
          code: 'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
          scope: 'web-renderer',
          message:
            '非武器 key 槽的物品 NIF 选择器缺少已证实的骨架挂点规则，当前不渲染并以诊断保留。',
        }]
        : []),
      ...unsupportedWeaponAttachments.map((entry) => ({
        code: 'UNSUPPORTED_EQUIPMENT_NIF',
        scope: 'web-renderer',
        slot: entry.slotIndex,
        targetVisualSlot: null,
        message: `武器模型 ${entry.selectorModel} 的 NIF 无法由静态解析器读取，未伪造替代网格。`,
      })),
      ...unsupportedNonWeaponAttachments.map((entry) => ({
        code: UNSUPPORTED_EQUIPMENT_NIF,
        scope: 'web-renderer',
        slot: entry.sourceSlotIndex,
        targetVisualSlot: null,
        message:
          `非武器附件模型 ${entry.selectorModel} 的 NIF 无法由静态解析器读取，未伪造替代网格。`,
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
      noGeometryLooks: noGeometryLooks.map((entry) => ({ ...entry })),
      attachments,
      weaponAttachments,
      colors: compactColors(resolved.colors),
      unresolved,
      diagnostics: {
        equippedCount: built.diagnostics.equippedCount,
        skippedCount: built.diagnostics.skippedCount,
        lookcodeWarningCodes: built.warnings.map((entry) => entry.code),
        visibleGroupCount: composed.visibleGroups.length,
        attachmentCount: attachments.length,
        nonWeaponAttachmentRecordCount: Array.isArray(resolved.attachments)
          ? resolved.attachments.length
          : 0,
        nonWeaponAttachmentCount: attachments.length,
        webRenderableNonWeaponAttachmentCount: attachments.filter(
          (entry) => entry.webRenderReady === true,
        ).length,
        unrenderedNonWeaponAttachmentCount:
          unrenderedNonWeaponAttachments.length,
        nonWeaponAttachmentUnrenderedReasonCounts: countByValue(
          unrenderedNonWeaponAttachments,
          (entry) => entry.notRenderedReason,
        ),
        nonWeaponAttachmentUnrenderedDetailCounts: countByValue(
          unrenderedNonWeaponAttachments,
          (entry) => entry.notRenderedDetail,
        ),
        conditionalNonWeaponAttachmentCount: attachments.filter(
          (entry) => entry.conditional,
        ).length,
        skippedNonWeaponAttachmentCount: skippedNonWeaponAttachments.length,
        nonWeaponAttachmentBranchSkipCounts: countByValue(
          skippedNonWeaponAttachments,
          (entry) => entry.notRenderedDetail,
        ),
        nonWeaponAttachmentTargetBoneCounts: countByValue(
          attachments.filter((entry) => entry.webRenderReady === true),
          (entry) => entry.targetBoneName,
        ),
        primitiveHoodArmed: resolved.diagnostics.primitiveHoodArmed,
        primitiveHoodSlotIndices: [
          ...resolved.diagnostics.primitiveHoodSlotIndices,
        ],
        keyAttachmentBranchSkips:
          resolved.diagnostics.keyAttachmentBranchSkips.map((entry) => ({
            ...entry,
          })),
        noGeometryCount: noGeometryLooks.length,
        noGeometryCauseCounts: countByValue(
          noGeometryLooks,
          (entry) => entry.noGeometryCause,
        ),
        noGeometryKindCounts: countByValue(
          noGeometryLooks,
          (entry) => entry.noGeometryKind,
        ),
        visualSlotMissingGeometryCount: noGeometryLooks.filter(
          (entry) => (
            entry.noGeometryKind
            === LOOK_NO_GEOMETRY_KINDS.VISUAL_SLOT_MISSING_GEOMETRY
          ),
        ).length,
        attributeOnlyAccessoryNoGeometryCount: noGeometryLooks.filter(
          (entry) => (
            entry.noGeometryKind
            === LOOK_NO_GEOMETRY_KINDS.ATTRIBUTE_ONLY_ACCESSORY
          ),
        ).length,
        nonVisualSlotNoGeometryCount: noGeometryLooks.filter(
          (entry) => (
            entry.noGeometryKind === LOOK_NO_GEOMETRY_KINDS.NON_VISUAL_SLOT
          ),
        ).length,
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
