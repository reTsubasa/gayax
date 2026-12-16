import {
  CLIENT_LOOKCODE_SLOTS,
  DYNAMIC_COLOR_TABLES,
  WEAPON_ACTIVE_GROUPS,
  buildEquipmentLookcodes,
  resolveAppearance,
} from './appearance.js';
import {
  compactAttachments,
  compactColors,
  compactEquippedSlots,
  compactWeaponAttachments,
  composeVisibleGroups,
} from './character-appearance.js';
import { getItem } from './game-data.js';

export const NPC_APPEARANCE_SCHEMA = 1;
export const NPC_APPEARANCE_SOURCE = 'gayax-web-npc-appearance-v1';
export const NPC_APPEARANCE_RULES_SOURCE = 'web-replica-temporary';
export const NPC_APPEARANCE_BINDING_CERTAINTY = 'B-inferred';
export const NPC_MODEL_SCALE_MIN = 0.25;
export const NPC_MODEL_SCALE_MAX = 4;
export const NPC_MOB_COLOR_MAX_INDEX = 24;
export const NPC_EQUIPMENT_POLICY = 'guaranteed-drop-equipment-snapshot';
export const NPC_EQUIPMENT_EVIDENCE_SOURCE =
  'zoned:equip_spawn_npc@0808b570+npc_change_active_weapon@0808b1d0';

export const NPC_HAIR_STYLE_GROUPS = Object.freeze({
  0: 'Hair01',
  1: 'Hair02',
  2: 'Hair03',
});

export const NPC_BEARD_STYLE_GROUPS = Object.freeze({
  1: 'Beard01',
  2: 'Beard02',
});

const STANDARD_HUMANOID_GROUPS = Object.freeze([
  'Hair01',
  'Hair02',
  'Hair03',
  'Hair04',
  'Hair05',
  'Hair06',
  'Ears',
  'Shortskirt',
  'Legs',
  'Feet',
  'Robebody',
  'Longskirt',
  'Body',
  'Boots',
  'Boots2',
  'Boots3',
  'Hood',
  'Head',
  'Hands',
  'Gloves01',
  'Gloves02',
  'Gloves03',
  'Mantle',
]);

const NO_EARS_HUMANOID_GROUPS = Object.freeze(
  STANDARD_HUMANOID_GROUPS.filter((group) => group !== 'Ears'),
);

const BEARD_HUMANOID_GROUPS = Object.freeze([
  ...STANDARD_HUMANOID_GROUPS,
  'Beard01',
  'Beard02',
  'Beard03',
]);

export const NPC_MODEL_PRIMITIVE_GROUPS = Object.freeze({
  1: Object.freeze({
    modelId: 'p0001',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  2: Object.freeze({
    modelId: 'p0002',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  4: Object.freeze({
    modelId: 'p0004',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  5: Object.freeze({
    modelId: 'p0005',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  7: Object.freeze({
    modelId: 'p0007',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  8: Object.freeze({
    modelId: 'p0008',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  10: Object.freeze({
    modelId: 'p0010',
    groups: NO_EARS_HUMANOID_GROUPS,
  }),
  14: Object.freeze({
    modelId: 'p0014',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  16: Object.freeze({
    modelId: 'p0016',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
  19: Object.freeze({
    modelId: 'p0019',
    groups: BEARD_HUMANOID_GROUPS,
  }),
  23: Object.freeze({
    modelId: 'p0023',
    groups: STANDARD_HUMANOID_GROUPS,
  }),
});

const BASE_VISIBLE_GROUP_SLOTS = Object.freeze([
  Object.freeze({ slot: 1, group: 'Hair01' }),
  Object.freeze({ slot: 2, group: 'Head' }),
  Object.freeze({ slot: 3, group: 'Ears' }),
  Object.freeze({ slot: 9, group: 'Robebody' }),
  Object.freeze({ slot: 10, group: 'Longskirt' }),
  Object.freeze({ slot: 12, group: 'Gloves01' }),
  Object.freeze({ slot: 15, group: 'Boots' }),
]);

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function finiteInteger(value) {
  const numeric = finiteNumber(value);
  return Number.isInteger(numeric) ? numeric : null;
}

function pushReason(reasons, code) {
  if (!reasons.includes(code)) {
    reasons.push(code);
  }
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

function resolveModelScale(height, fallbackReasons) {
  if (height === null) {
    return null;
  }
  if (height <= 0) {
    pushReason(fallbackReasons, 'HEIGHT_INVALID_FALLBACK');
    return null;
  }
  const rawScale = height / 100;
  const scale = Math.max(
    NPC_MODEL_SCALE_MIN,
    Math.min(NPC_MODEL_SCALE_MAX, rawScale),
  );
  if (scale !== rawScale) {
    pushReason(fallbackReasons, 'HEIGHT_SCALE_CLAMPED');
  }
  return Math.round(scale * 10000) / 10000;
}

function resolveHairGroup(hairStyle, fallbackReasons) {
  if (hairStyle === null) {
    pushReason(fallbackReasons, 'HAIR_STYLE_MISSING_BASE_FALLBACK');
    return NPC_HAIR_STYLE_GROUPS[0];
  }
  if (Object.hasOwn(NPC_HAIR_STYLE_GROUPS, hairStyle)) {
    return NPC_HAIR_STYLE_GROUPS[hairStyle];
  }
  pushReason(fallbackReasons, 'HAIR_STYLE_OUT_OF_RANGE_FALLBACK');
  return NPC_HAIR_STYLE_GROUPS[0];
}

function resolveBeardGroup(beardStyle, availableGroups, fallbackReasons) {
  if (beardStyle === null || beardStyle === 0) {
    return null;
  }
  const mapped = Object.hasOwn(NPC_BEARD_STYLE_GROUPS, beardStyle)
    ? NPC_BEARD_STYLE_GROUPS[beardStyle]
    : null;
  if (!mapped) {
    pushReason(fallbackReasons, 'BEARD_STYLE_OUT_OF_RANGE_FALLBACK');
    return null;
  }
  if (!availableGroups.has(mapped)) {
    pushReason(fallbackReasons, 'BEARD_GROUP_UNAVAILABLE_FOR_MODEL');
    return null;
  }
  return mapped;
}

function parseEquipmentSlotMask(value) {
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

function findVacantEquipmentSlot(mask, occupiedSlots) {
  for (let slotIndex = 0; slotIndex < CLIENT_LOOKCODE_SLOTS; slotIndex += 1) {
    if (
      ((mask >> BigInt(slotIndex)) & 1n) === 1n
      && !occupiedSlots.has(slotIndex)
    ) {
      return slotIndex;
    }
  }
  return null;
}

function resolveRequestedActiveWeapon(mob, built) {
  const requested = Number(mob?.activeWeapon);
  const occupiedSlots = new Set(
    (built.equippedSlots ?? []).map((entry) => entry.slotIndex),
  );
  const requestedGroup = WEAPON_ACTIVE_GROUPS.find(
    (group) => group.activeWeapon === requested,
  );
  if (
    requestedGroup
    && requestedGroup.slotIndices.some((slotIndex) => occupiedSlots.has(slotIndex))
  ) {
    return requested;
  }
  return built.activeWeapon;
}

function buildGuaranteedEquipmentSnapshot(mob, lookupItem) {
  const drops = Array.isArray(mob?.drops)
    ? mob.drops
      .map((drop, inputIndex) => ({ drop, inputIndex }))
      .filter(({ drop }) => Number(drop?.probability) >= 100)
      .sort((left, right) => (
        Number(left.drop?.slot ?? Number.MAX_SAFE_INTEGER)
        - Number(right.drop?.slot ?? Number.MAX_SAFE_INTEGER)
        || left.inputIndex - right.inputIndex
      ))
      .map(({ drop }) => drop)
    : [];
  if (drops.length === 0) {
    return null;
  }

  const occupiedSlots = new Set();
  const equippedItems = [];
  const skippedDrops = [];
  for (const drop of drops) {
    const itemId = Number(drop?.itemId);
    const item = Number.isSafeInteger(itemId) && itemId > 0
      ? lookupItem(itemId)
      : null;
    if (!item) {
      skippedDrops.push({
        dropSlot: Number.isSafeInteger(Number(drop?.slot)) ? Number(drop.slot) : null,
        itemId: Number.isSafeInteger(itemId) ? itemId : null,
        probability: Number(drop?.probability),
        reason: 'ITEM_NOT_FOUND',
      });
      continue;
    }
    const rawMask = (
      item.equipmentSlotMask
      ?? item.rawEquipmentSlotMask
      ?? item.slotMask
      ?? item.slot
    );
    const mask = parseEquipmentSlotMask(rawMask);
    if (!mask) {
      skippedDrops.push({
        dropSlot: Number.isSafeInteger(Number(drop?.slot)) ? Number(drop.slot) : null,
        itemId,
        itemName: item.name ?? null,
        probability: Number(drop?.probability),
        reason: 'NOT_EQUIPPABLE',
      });
      continue;
    }
    const slotIndex = findVacantEquipmentSlot(mask, occupiedSlots);
    if (slotIndex === null) {
      skippedDrops.push({
        dropSlot: Number.isSafeInteger(Number(drop?.slot)) ? Number(drop.slot) : null,
        itemId,
        itemName: item.name ?? null,
        probability: Number(drop?.probability),
        reason: 'NO_VACANT_EQUIPMENT_SLOT',
      });
      continue;
    }
    occupiedSlots.add(slotIndex);
    equippedItems.push({
      itemId,
      equippedSlot: slotIndex,
      dropSlot: Number.isSafeInteger(Number(drop?.slot)) ? Number(drop.slot) : null,
      probability: Number(drop.probability),
    });
  }

  const built = buildEquipmentLookcodes(equippedItems, { lookupItem });
  const activeWeapon = resolveRequestedActiveWeapon(mob, built);
  const resolved = resolveAppearance({
    lookcodes: built.lookcodes,
    activeWeapon,
    race: mob.race ?? null,
    classId: mob.class ?? null,
    gender: mob.gender ?? null,
  });
  const weaponAttachments = compactWeaponAttachments(
    resolved.weaponAttachments,
    built.equippedSlots,
    lookupItem,
  );
  const attachments = compactAttachments(
    resolved.attachments,
    built.equippedSlots,
    lookupItem,
  );
  return {
    guaranteedDrops: drops.map((drop) => ({
      dropSlot: Number.isSafeInteger(Number(drop?.slot)) ? Number(drop.slot) : null,
      itemId: Number.isSafeInteger(Number(drop?.itemId)) ? Number(drop.itemId) : null,
      probability: Number(drop?.probability),
    })),
    built,
    resolved,
    weaponAttachments,
    attachments,
    equippedItems,
    skippedDrops,
  };
}

function buildColorBinding(group, sourceSlotName, index, slot) {
  const table = DYNAMIC_COLOR_TABLES.hairBeard33;
  const color = table.entries[index];
  return {
    targetVisualSlot: slot,
    targetSlotName: group,
    sourceSlotName,
    index,
    resolved: true,
    hex: color.hex,
    rgb: [...color.rgb],
    rulesSource: NPC_APPEARANCE_RULES_SOURCE,
    bindingCertainty: NPC_APPEARANCE_BINDING_CERTAINTY,
  };
}

function resolveColor({
  raw,
  group,
  slot,
  sourceSlotName,
  missingGroupReason,
  zeroReason,
  outOfRangeReason,
  fallbackReasons,
  unresolved,
}) {
  const binding = {
    raw,
    index: null,
    group: null,
  };
  const colors = [];
  if (raw === null) {
    return { binding, colors };
  }
  if (!group) {
    if (raw !== 0 && missingGroupReason) {
      pushReason(fallbackReasons, missingGroupReason);
    }
    return { binding, colors };
  }
  if (raw === 0) {
    if (zeroReason) {
      pushReason(unresolved, zeroReason);
    }
    return { binding, colors };
  }
  if (raw < 1 || raw > NPC_MOB_COLOR_MAX_INDEX) {
    pushReason(fallbackReasons, outOfRangeReason);
    return { binding, colors };
  }
  binding.index = raw;
  binding.group = group;
  colors.push(buildColorBinding(group, sourceSlotName, raw, slot));
  return { binding, colors };
}

export function deriveNpcAppearance(
  mob,
  {
    lookupItem = getItem,
    hasNpcRoles = false,
    allowEquipmentSnapshot = true,
  } = {},
) {
  const hairStyle = finiteInteger(mob?.hairStyle);
  const beardStyle = finiteInteger(mob?.beardStyle);
  const hairColor = finiteInteger(mob?.hairColor);
  const beardColor = finiteInteger(mob?.beardColor);
  const height = finiteNumber(mob?.height);
  const fallbackReasons = [];
  const unresolved = [];
  const modelScale = resolveModelScale(height, fallbackReasons);

  const model = finiteInteger(mob?.model);
  const modelDefinition = (
    String(mob?.type ?? '').toLowerCase() === 'humanoid'
    && model !== null
    && Object.hasOwn(NPC_MODEL_PRIMITIVE_GROUPS, model)
  )
    ? NPC_MODEL_PRIMITIVE_GROUPS[model]
    : null;

  if (!modelDefinition) {
    return {
      hairStyle,
      beardStyle,
      hairColor,
      beardColor,
      height,
      modelScale,
      appearance: null,
    };
  }

  const availableGroups = new Set(modelDefinition.groups);
  const hairGroup = resolveHairGroup(hairStyle, fallbackReasons);
  const beardGroup = resolveBeardGroup(
    beardStyle,
    availableGroups,
    fallbackReasons,
  );

  const selectedSlots = [];
  for (const entry of BASE_VISIBLE_GROUP_SLOTS) {
    if (!availableGroups.has(entry.group)) continue;
    selectedSlots.push({
      slot: entry.slot,
      group: entry.slot === 1 ? hairGroup : entry.group,
    });
  }
  if (beardGroup) {
    selectedSlots.push({ slot: 4, group: beardGroup });
  }
  selectedSlots.sort((left, right) => left.slot - right.slot);
  const baseVisualSlotGroups = Object.fromEntries(
    selectedSlots.map((entry) => [entry.slot, entry.group]),
  );
  const isCombatHumanoid = (
    String(mob?.type ?? '').toLowerCase() === 'humanoid'
    && !hasNpcRoles
    && allowEquipmentSnapshot
  );
  const equipmentSnapshot = isCombatHumanoid
    ? buildGuaranteedEquipmentSnapshot(mob, lookupItem)
    : null;
  const equipmentApplied = Boolean(
    equipmentSnapshot && equipmentSnapshot.equippedItems.length > 0,
  );
  const equipmentAttachments = equipmentApplied
    ? equipmentSnapshot.attachments
    : [];
  const readyNonWeaponAttachments = equipmentAttachments.filter((entry) => (
    entry.visible !== false && entry.webRenderReady === true
  ));
  const unrenderedNonWeaponAttachments = equipmentAttachments.filter((entry) => (
    entry.webRenderReady !== true
  ));
  const composed = composeVisibleGroups(
    equipmentApplied ? equipmentSnapshot.resolved : null,
    { baseVisualSlotGroups },
  );
  const visibleGroups = composed.visibleGroups;

  const hairColorResult = resolveColor({
    raw: hairColor,
    group: hairGroup,
    slot: 1,
    sourceSlotName: 'hair',
    missingGroupReason: null,
    zeroReason: 'HAIR_COLOR_INDEX_ZERO_UNRESOLVED',
    outOfRangeReason: 'HAIR_COLOR_OUT_OF_RANGE_FALLBACK',
    fallbackReasons,
    unresolved,
  });
  const beardColorResult = resolveColor({
    raw: beardColor,
    group: beardGroup,
    slot: 4,
    sourceSlotName: 'beard',
    missingGroupReason: 'BEARD_COLOR_WITHOUT_VISIBLE_BEARD',
    zeroReason: 'BEARD_COLOR_INDEX_ZERO_UNRESOLVED',
    outOfRangeReason: 'BEARD_COLOR_OUT_OF_RANGE_FALLBACK',
    fallbackReasons,
    unresolved,
  });

  const equipmentColors = equipmentApplied
    ? compactColors(equipmentSnapshot.resolved.colors)
    : { hairBeard: [], body: [], face: [] };
  const appearance = {
    schema: NPC_APPEARANCE_SCHEMA,
    source: NPC_APPEARANCE_SOURCE,
    rulesSource: NPC_APPEARANCE_RULES_SOURCE,
    bindingCertainty: NPC_APPEARANCE_BINDING_CERTAINTY,
    modelId: modelDefinition.modelId,
    visibleGroups,
    ...(equipmentApplied
      ? {
        visibleGroupDetails: composed.visibleGroupDetails.map((entry) => ({
          group: entry.group,
          visualSlot: entry.visualSlot,
          source: entry.source,
          selectorModel: entry.selectorModel,
          selectorTexture: entry.selectorTexture,
          sourceSlot: entry.sourceSlot,
          sourceSlotName: entry.sourceSlotName,
          selectorFeature: entry.sourceWord === null
            ? null
            : Number(BigInt(entry.sourceWord) & 3n),
        })),
        lookcodes: [...equipmentSnapshot.resolved.lookcodes],
        activeWeapon: equipmentSnapshot.resolved.activeWeapon,
        equippedSlots: compactEquippedSlots(equipmentSnapshot.built.equippedSlots),
        weaponAttachments: equipmentSnapshot.weaponAttachments,
        attachments: equipmentAttachments,
        equipmentPolicy: NPC_EQUIPMENT_POLICY,
        equipmentEvidenceSource: NPC_EQUIPMENT_EVIDENCE_SOURCE,
        guaranteedDrops: equipmentSnapshot.guaranteedDrops,
        skippedEquipmentDrops: equipmentSnapshot.skippedDrops,
        equipmentUnresolvedCodes: [
          ...new Set(
            equipmentSnapshot.resolved.unresolved.map((entry) => entry.code),
          ),
        ],
      }
      : {}),
    colors: {
      hairBeard: [
        ...hairColorResult.colors,
        ...beardColorResult.colors,
        ...equipmentColors.hairBeard,
      ],
      body: equipmentColors.body,
      face: equipmentColors.face,
    },
    fieldBindings: {
      hairStyle: { raw: hairStyle, group: hairGroup },
      beardStyle: { raw: beardStyle, group: beardGroup },
      hairColor: hairColorResult.binding,
      beardColor: beardColorResult.binding,
      height: { raw: height, scale: modelScale },
    },
    unresolved,
    fallbackReasons,
    ...(equipmentApplied
      ? {
        diagnostics: {
          equipmentPolicy: NPC_EQUIPMENT_POLICY,
          equipmentEvidenceSource: NPC_EQUIPMENT_EVIDENCE_SOURCE,
          guaranteedDropCount: equipmentSnapshot.guaranteedDrops.length,
          equippedCount: equipmentSnapshot.equippedItems.length,
          skippedEquipmentDropCount: equipmentSnapshot.skippedDrops.length,
          visibleGroupCount: visibleGroups.length,
          visibleWeaponAttachmentCount:
            equipmentSnapshot.weaponAttachments.filter(
              (entry) => entry.webRenderReady,
            ).length,
          attachmentCount: equipmentAttachments.length,
          visibleNonWeaponAttachmentCount: readyNonWeaponAttachments.length,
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
          nonWeaponAttachmentTargetBoneCounts: countByValue(
            readyNonWeaponAttachments,
            (entry) => entry.targetBoneName,
          ),
        },
      }
      : {}),
  };

  return {
    hairStyle,
    beardStyle,
    hairColor,
    beardColor,
    height,
    modelScale,
    appearance,
  };
}
