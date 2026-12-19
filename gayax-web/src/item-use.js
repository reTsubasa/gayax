import {
  ART_TIMING_TICK_MS,
  getCombatArtRecord,
} from './combat-art.js';
import { getItem, getPortal, getZone } from './game-data.js';
import { getZoneIdentity } from './map-zone-authority.js';
import { projectLegacyWorldCoordinate } from './travel-network.js';

export const ITEM_USE_SOURCE = 'zoned-do-up-item-cast-0x8335';
export const E170_RESET_SKILL_EFFECT = 109;
export const E170_RESET_SKILL_ENTRY_COUNT = 80;
export const E170_RESET_SKILL_CONTRACT = Object.freeze([
  Object.freeze({ itemId: 1984, artId: 10101 }),
  Object.freeze({ itemId: 50261, artId: 10102 }),
]);
const E170_RESET_SKILL_BY_ITEM_ID = new Map(
  E170_RESET_SKILL_CONTRACT.map((entry) => [entry.itemId, entry]),
);
const E170_RESET_SKILL_ART_FIELDS = Object.freeze({
  effect1: 109,
  effect1_min: 0,
  effect1_max: 0,
  effect2: 0,
  effect3: 0,
  effect4: 0,
  castingtime: 30,
  recastingtime: 0,
  range: 0,
  hostile: 2,
  mpcost: 0,
  spcost: 0,
  zonetype: 1,
});

function positiveInteger(value) {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric > 0 ? numeric : null;
}

function itemProcArtId(value) {
  const numeric = Number(value);
  if (!Number.isSafeInteger(numeric)) return null;
  const normalized = numeric & 0xffff;
  return normalized > 0 ? normalized : null;
}

function nonNegativeInteger(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric >= 0 ? numeric : fallback;
}

function finiteCoordinate(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizedCoordinate(value) {
  return Math.round(Number(value) * 1_000_000) / 1_000_000;
}

function failure(code, message, extra = {}) {
  return {
    ok: false,
    code,
    message,
    source: ITEM_USE_SOURCE,
    ...extra,
  };
}

function resetSkillContractMismatches(row, contract) {
  const mismatches = [];
  for (const [field, expected] of Object.entries(E170_RESET_SKILL_ART_FIELDS)) {
    const actual = Number(row?.[field]);
    if (actual !== expected) {
      mismatches.push({ field, expected, actual });
    }
  }
  if (!contract) {
    mismatches.push({ field: 'contract', expected: 'registered', actual: null });
  }
  return mismatches;
}

function buildResetSkillPlan(item, artRecord, contract) {
  const artId = itemProcArtId(item?.proc?.id);
  if (
    !artId
    || artId !== contract.artId
    || item?.proc?.category !== 'inventory'
    || Number(item?.proc?.maxCharge) !== 1
  ) {
    return failure(
      'ITEM_CAST_CONTRACT_MISMATCH',
      '该物品的重置技能法术配置与合同不一致',
      {
        itemId: item?.id ?? null,
        expectedArtId: contract.artId,
        actualArtId: artId,
      },
    );
  }
  if (!artRecord) {
    return failure('ITEM_CAST_ART_NOT_FOUND', '该物品对应的法术不存在', {
      itemId: item.id,
      artId,
    });
  }
  const row = artRecord.row ?? artRecord;
  if (Number(row.style) === 5) {
    return failure('ITEM_CAST_STYLE_REJECTED', '该法术样式不能由物品施放', {
      itemId: item.id,
      artId,
    });
  }
  const mismatches = resetSkillContractMismatches(row, contract);
  if (mismatches.length > 0) {
    return failure(
      'ITEM_CAST_CONTRACT_MISMATCH',
      '该物品的 Art 参数与已确认合同不一致',
      {
        itemId: item.id,
        artId,
        mismatches,
      },
    );
  }
  return {
    ok: true,
    kind: 'reset-skill-scroll',
    effectKind: 'reset-skill',
    source: ITEM_USE_SOURCE,
    itemId: item.id,
    itemName: item.name ?? null,
    artId,
    charge: 1,
    castingTimeMs: Number(row.castingtime) * ART_TIMING_TICK_MS,
    cooldownMs: Number(row.recastingtime) * ART_TIMING_TICK_MS,
    mpCost: Number(row.mpcost),
    spCost: Number(row.spcost),
    zoneType: {
      database: Number(row.zonetype),
      runtime: 0,
      key: 'none',
    },
    effect: {
      effect1: E170_RESET_SKILL_EFFECT,
      target: 'self-player',
      skillEntryCount: E170_RESET_SKILL_ENTRY_COUNT,
      learnedSkillsAfter: [],
      skillPoints: 'preserved',
      goldCost: 0,
      preserved: ['level', 'exp', 'hp', 'mp', 'sp', 'gold'],
      runtimeLifecycle: 'static-contract',
    },
    evidence: {
      wave: 'E170',
      functionName: 'do_direct_effect_resetskill',
      address: '0x080ecb30',
      resetFunctionName: 'reset_skill',
      resetAddress: '0x080ff364',
    },
  };
}

function buildTeleportScrollPlan(
  item,
  artRecord,
  {
    portalResolver,
    identityResolver,
    zoneResolver,
  },
) {
  const artId = itemProcArtId(item?.proc?.id);
  if (!artId || item?.proc?.category !== 'inventory') {
    return failure('ITEM_NOT_USABLE', '该物品没有可用的背包法术配置', {
      itemId: item?.id ?? null,
    });
  }
  if (!artRecord) {
    return failure('ITEM_CAST_ART_NOT_FOUND', '该物品对应的法术不存在', {
      itemId: item.id,
      artId,
    });
  }
  const row = artRecord.row ?? artRecord;
  if (Number(row.style) === 5) {
    return failure('ITEM_CAST_STYLE_REJECTED', '该法术样式不能由物品施放', {
      itemId: item.id,
      artId,
    });
  }
  if (Number(row.effect1) !== 19) {
    return failure('ITEM_CAST_EFFECT_UNRESOLVED', '该物品法术不是直接传送效果', {
      itemId: item.id,
      artId,
      effect1: Number(row.effect1) || null,
    });
  }
  const portalId = positiveInteger(row.effect1_min);
  const portal = portalId ? portalResolver(portalId) : null;
  if (!portal) {
    return failure('ITEM_CAST_PORTAL_NOT_FOUND', '该物品法术缺少有效传送点', {
      itemId: item.id,
      artId,
      portalId,
    });
  }
  const portalZoneId = positiveInteger(portal.zoneId);
  const identity = portalZoneId ? identityResolver(portalZoneId) : null;
  const targetWorldId = identity?.isPlayable
    ? String(identity.zoneId)
    : positiveInteger(identity?.parentZoneId);
  const x = finiteCoordinate(portal.x);
  const y = finiteCoordinate(portal.y);
  const targetZone = targetWorldId ? zoneResolver(targetWorldId) : null;
  if (
    !targetWorldId
    || x === null
    || y === null
    || !targetZone?.server?.bounds
    || !targetZone?.server?.origin
  ) {
    return failure('ITEM_CAST_PORTAL_INVALID', '传送点缺少可用的世界落点', {
      itemId: item.id,
      artId,
      portalId,
      portalZoneId,
    });
  }
  const arrival = projectLegacyWorldCoordinate(targetZone, x, y);
  if (!Number.isFinite(arrival.x) || !Number.isFinite(arrival.y)) {
    return failure('ITEM_CAST_PORTAL_INVALID', '传送点世界坐标投影无效', {
      itemId: item.id,
      artId,
      portalId,
      portalZoneId,
    });
  }
  return {
    ok: true,
    kind: 'teleport-scroll',
    effectKind: 'teleport',
    source: ITEM_USE_SOURCE,
    itemId: item.id,
    itemName: item.name ?? null,
    artId,
    portalId,
    portalName: portal.name ?? null,
    portalZoneId,
    targetWorldId: String(targetWorldId),
    arrival: {
      x: normalizedCoordinate(arrival.x),
      y: normalizedCoordinate(arrival.y),
      z: finiteCoordinate(portal.z) ?? 0,
    },
    portalWorldCoordinates: {
      x,
      y,
      z: finiteCoordinate(portal.z) ?? 0,
    },
    coordinateProjection: {
      source: 'legacy-world-to-modern-playable-local',
      formula: 'modernOrigin.local + (legacyWorld - modernOrigin.world)',
    },
    charge: Math.max(1, nonNegativeInteger(item.proc.maxCharge, 1)),
    castingTimeMs: nonNegativeInteger(row.castingtime) * ART_TIMING_TICK_MS,
    cooldownMs: nonNegativeInteger(row.recastingtime) * ART_TIMING_TICK_MS,
    mpCost: nonNegativeInteger(row.mpcost),
    spCost: nonNegativeInteger(row.spcost),
    effect: {
      effect1: 19,
      effect1Min: portalId,
    },
  };
}

export function buildInventoryUsePlan({
  itemId,
  item = null,
  artCatalog = null,
  portalResolver = getPortal,
  identityResolver = getZoneIdentity,
  zoneResolver = getZone,
} = {}) {
  const numericItemId = positiveInteger(itemId ?? item?.id);
  if (!numericItemId) {
    return failure('INVALID_ITEM', '物品编号无效');
  }
  const resolvedItem = item ?? getItem(numericItemId);
  if (!resolvedItem) {
    return failure('ITEM_NOT_FOUND', '物品不存在', { itemId: numericItemId });
  }
  if (resolvedItem?.proc?.category !== 'inventory') {
    return failure('ITEM_NOT_USABLE', '该物品当前不能从背包使用', {
      itemId: numericItemId,
      category: resolvedItem.category ?? null,
    });
  }
  const artId = itemProcArtId(resolvedItem?.proc?.id);
  const artRecord = artId
    ? getCombatArtRecord(artId, { catalog: artCatalog })
    : null;
  const resetSkillContract = E170_RESET_SKILL_BY_ITEM_ID.get(numericItemId);
  if (resetSkillContract) {
    return buildResetSkillPlan(resolvedItem, artRecord, resetSkillContract);
  }
  return buildTeleportScrollPlan(resolvedItem, artRecord, {
    portalResolver,
    identityResolver,
    zoneResolver,
  });
}

export function canUseInventoryItem(item) {
  return buildInventoryUsePlan({
    itemId: item?.id,
    item,
  }).ok;
}
