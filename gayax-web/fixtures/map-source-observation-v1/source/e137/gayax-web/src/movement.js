export const PLAYER_MOVE_SPEED_SOURCE = Object.freeze({
  table: 'hp_run_speed.txt',
  tableBytes: 1052,
  tableSha256: '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
  decompiledGetter: '0x08121324 get_hp_run_speed_table_value',
  decompiledRecalculator: '0x080c20b8 spawn_change_modspeed',
  semantics: 'raw modSpeed = speedMod + baseRunSpeed + weightPenalty + (hp_run_speed[HP percent] - 100); movement clamps effective speed to 0..255 and applies 0.1 world units per second per speed point',
});

export const WORLD_UNITS_PER_SPEED_POINT_PER_SECOND = 0.1;
export const MAX_EFFECTIVE_MOVE_SPEED = 255;
export const FIXED_MOB_POSITION_TYPES = Object.freeze(['fixed', 'statue']);
export const FIXED_MOB_SPEED_MODIFIER = -10000;

export const PC_RUN_SPEED_BY_HP_PERCENT = Object.freeze([
  ...Array(10).fill(50),
  ...Array(10).fill(70),
  ...Array(10).fill(84),
  ...Array(70).fill(100),
]);

export const NPC_RUN_SPEED_BY_HP_PERCENT = Object.freeze([
  ...Array(10).fill(30),
  ...Array(10).fill(50),
  ...Array(10).fill(70),
  ...Array(10).fill(83),
  ...Array(60).fill(100),
]);

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function finiteNumberOr(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function roundTo(value, places = 6) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function roundHalfAwayFromZero(value) {
  if (value === 0) return 0;
  return Math.sign(value) * Math.round(Math.abs(value));
}

export function hpPercentForRunSpeed(hp, maxHp) {
  const current = Number(hp);
  const maximum = Number(maxHp);
  if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum <= 0) {
    return 100;
  }
  const lostPercent = Math.round(100 * (maximum - current) / maximum);
  return clamp(100 - lostPercent, 1, 100);
}

export function runSpeedTableValue({
  hpPercent,
  npc = false,
} = {}) {
  const normalized = clamp(
    Number.isFinite(Number(hpPercent)) ? Math.trunc(Number(hpPercent)) : 100,
    1,
    100,
  );
  const table = npc
    ? NPC_RUN_SPEED_BY_HP_PERCENT
    : PC_RUN_SPEED_BY_HP_PERCENT;
  return table[normalized - 1];
}

export function hpSpeedModifier({
  hp,
  maxHp,
  hpPercent,
  npc = false,
} = {}) {
  const resolvedPercent = hpPercent === undefined || hpPercent === null
    ? hpPercentForRunSpeed(hp, maxHp)
    : hpPercent;
  return runSpeedTableValue({
    hpPercent: resolvedPercent,
    npc,
  }) - 100;
}

export function weightSpeedPenalty({
  itemsWeight = 0,
  strength,
  curSTR,
} = {}) {
  const normalizedWeight = Math.max(0, finiteNumberOr(itemsWeight, 0));
  const normalizedStrength = finiteNumberOr(strength ?? curSTR, 100);
  if (normalizedStrength <= 0 || normalizedWeight < normalizedStrength) {
    return 0;
  }
  const penalty = roundHalfAwayFromZero(
    -100 * (normalizedWeight - normalizedStrength) / normalizedStrength,
  );
  return penalty === 0 ? 0 : penalty;
}

export function positionTypeSpeedModifier(positionType) {
  const normalized = String(positionType ?? '').trim().toLowerCase();
  return FIXED_MOB_POSITION_TYPES.includes(normalized)
    ? FIXED_MOB_SPEED_MODIFIER
    : 0;
}

export function moveSpeedToWorldUnitsPerSecond(effectiveSpeed) {
  const normalized = clamp(finiteNumberOr(effectiveSpeed, 0), 0, MAX_EFFECTIVE_MOVE_SPEED);
  return roundTo(normalized * WORLD_UNITS_PER_SPEED_POINT_PER_SECOND, 6);
}

export function resolveMoveSpeedProfile({
  hp,
  maxHp,
  hpPercent,
  npc = false,
  baseRunSpeed,
  baseSpeed,
  speedMod = 0,
  effectSpeedModifier,
  itemsWeight = 0,
  strength,
  curSTR,
  positionType = null,
} = {}) {
  const isNpc = Boolean(npc);
  const normalizedPositionType = String(positionType ?? '').trim().toLowerCase() || null;
  const resolvedBaseSpeed = finiteNumberOr(baseRunSpeed ?? baseSpeed, 100);
  const resolvedSpeedMod = finiteNumberOr(
    effectSpeedModifier ?? speedMod,
    0,
  );
  const resolvedItemsWeight = isNpc
    ? 0
    : Math.max(0, finiteNumberOr(itemsWeight, 0));
  const resolvedCurSTR = finiteNumberOr(strength ?? curSTR, 100);
  const resolvedHpPercent = hpPercent === undefined || hpPercent === null
    ? hpPercentForRunSpeed(hp, maxHp)
    : hpPercent;
  const hpModifier = hpSpeedModifier({
    hpPercent: resolvedHpPercent,
    npc: isNpc,
  });
  const weightModifier = isNpc
    ? 0
    : weightSpeedPenalty({
        itemsWeight: resolvedItemsWeight,
        strength: resolvedCurSTR,
      });
  const positionModifier = isNpc
    ? positionTypeSpeedModifier(normalizedPositionType)
    : 0;
  const rawModSpeed = resolvedSpeedMod
    + resolvedBaseSpeed
    + weightModifier
    + hpModifier
    + positionModifier;
  const effectiveMoveSpeed = clamp(
    rawModSpeed,
    0,
    MAX_EFFECTIVE_MOVE_SPEED,
  );
  const worldUnitsPerSecond = moveSpeedToWorldUnitsPerSecond(effectiveMoveSpeed);
  return {
    npc: isNpc,
    positionType: normalizedPositionType,
    hpPercent: clamp(
      Number.isFinite(Number(resolvedHpPercent))
        ? Math.trunc(Number(resolvedHpPercent))
        : 100,
      1,
      100,
    ),
    baseRunSpeed: resolvedBaseSpeed,
    hpSpeedModifier: hpModifier,
    weightSpeedModifier: weightModifier,
    effectSpeedModifier: resolvedSpeedMod,
    moveSpeedModifier: resolvedSpeedMod,
    speedMod: resolvedSpeedMod,
    positionTypeSpeedModifier: positionModifier,
    itemsWeight: resolvedItemsWeight,
    curSTR: resolvedCurSTR,
    rawModSpeed,
    rawMoveSpeed: rawModSpeed,
    effectiveMoveSpeed,
    worldUnitsPerSecond,
    moveSpeed: worldUnitsPerSecond,
  };
}

export function assignMoveSpeedProfile(entity, profile) {
  if (!entity || typeof entity !== 'object' || !profile) return entity;
  entity.baseRunSpeed = profile.baseRunSpeed;
  entity.hpSpeedModifier = profile.hpSpeedModifier;
  entity.weightSpeedModifier = profile.weightSpeedModifier;
  entity.effectSpeedModifier = profile.effectSpeedModifier;
  entity.moveSpeedModifier = profile.moveSpeedModifier;
  entity.speedMod = profile.speedMod;
  entity.positionTypeSpeedModifier = profile.positionTypeSpeedModifier;
  entity.itemsWeight = profile.itemsWeight;
  entity.curSTR = profile.curSTR;
  entity.rawModSpeed = profile.rawModSpeed;
  entity.rawMoveSpeed = profile.rawMoveSpeed;
  entity.effectiveMoveSpeed = profile.effectiveMoveSpeed;
  entity.worldUnitsPerSecond = profile.worldUnitsPerSecond;
  entity.moveSpeed = profile.moveSpeed;
  return entity;
}

export function resolvePlayerMoveSpeed({
  hp,
  maxHp,
  hpPercent,
  baseSpeed = 100,
  baseRunSpeed,
  speedMod = 0,
  itemsWeight = 0,
  strength,
  curSTR,
} = {}) {
  return resolveMoveSpeedProfile({
    hp,
    maxHp,
    hpPercent,
    npc: false,
    baseRunSpeed: baseRunSpeed ?? baseSpeed,
    speedMod,
    itemsWeight,
    strength,
    curSTR,
  }).effectiveMoveSpeed;
}

export function resolveMobMoveSpeed({
  runSpeed,
  hp,
  maxHp,
  hpPercent,
  positionType = null,
  speedMod = 0,
  defaultRunSpeed = 100,
} = {}) {
  const safeDefault = finiteNumberOr(defaultRunSpeed, 100);
  return resolveMoveSpeedProfile({
    hp,
    maxHp,
    hpPercent,
    npc: true,
    baseRunSpeed: finiteNumberOr(runSpeed, safeDefault),
    speedMod,
    positionType,
  });
}
