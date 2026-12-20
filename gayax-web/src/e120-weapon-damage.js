import {
  E120_FEATURE_SENTINELS,
  E120_FLOAT_CONSTANTS,
  E120_WEAPON_DAMAGE_TABLES,
} from './e120-weapon-damage-data.js';

export const E120_INDEX_WEAPON_SKILL_MAP = Object.freeze([
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  9,
  9,
  10,
  10,
  11,
  11,
  13,
  14,
  14,
  48,
  49,
  52,
]);

export const E120_SPAWN_WEAPON_SKILL_MAP = Object.freeze([
  6,
  7,
  8,
  9,
  10,
  79,
  11,
  12,
  13,
  14,
]);

const CRAFT_CACHE_FIELDS = Object.freeze([
  Object.freeze({ field: 'bbc', offset: '0xbbc', column: 2 }),
  Object.freeze({ field: 'bc0', offset: '0xbc0', column: 1 }),
  Object.freeze({ field: 'bc4', offset: '0xbc4', column: 3 }),
]);

function clampInt(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function truncTowardZero(value) {
  return Math.trunc(value);
}

function f32(value) {
  return Math.fround(value);
}

function signedInt16(value) {
  const word = Number(value ?? 0) & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
}

function readSignedShortSlot(container, index) {
  if (container === null || container === undefined) return 0;
  const value = typeof container === 'function' ? container(index) : container[index];
  return signedInt16(value ?? 0);
}

function finiteNumber(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new TypeError(`E120_FINITE_NUMBER_REQUIRED:${label}`);
  }
  return numeric;
}

function uncheckedNull(functionName, detail) {
  throw new Error(`E120_UNCHECKED_NULL:${functionName}:${detail}`);
}

function tableRows(tables, name) {
  const rows = (tables ?? E120_WEAPON_DAMAGE_TABLES)?.[name]?.rows;
  if (!Array.isArray(rows)) {
    throw new TypeError(`E120_TABLE_UNAVAILABLE:${name}`);
  }
  return rows;
}

function resolvedRow(rows, name, index) {
  const row = rows[index];
  if (row === undefined || row === null) {
    throw new RangeError(`E120_TABLE_ROW_UNRESOLVED:${name}:${index}`);
  }
  return row;
}

function tableCell(tables, name, rowIndex, column) {
  const row = resolvedRow(tableRows(tables, name), name, rowIndex);
  if (!Number.isInteger(column) || column < 0 || column >= row.length) {
    throw new RangeError(
      `E120_TABLE_COLUMN_UNRESOLVED:${name}:${rowIndex}:${column}`,
    );
  }
  const value = row[column];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(
      `E120_TABLE_CELL_INVALID:${name}:${rowIndex}:${column}`,
    );
  }
  return value;
}

function resolveStatBonus(tables, statIndex, statValue) {
  const numericValue = finiteNumber(statValue, 'statValue');
  const clampedValue = clampInt(numericValue, 1, 255);
  if (!Number.isInteger(clampedValue)) {
    throw new RangeError(`E120_TABLE_INDEX_NON_INTEGER:stat_bonus:${clampedValue}`);
  }
  return tableCell(tables, 'stat_bonus', clampedValue - 1, statIndex);
}

function resolveSkillBonus(tables, statIndex, rowIndex) {
  const clampedIndex = clampInt(rowIndex, 0, 33);
  if (!Number.isInteger(clampedIndex)) {
    throw new RangeError(
      `E120_TABLE_INDEX_NON_INTEGER:skill_bonus:${clampedIndex}`,
    );
  }
  return tableCell(tables, 'skill_bonus', clampedIndex, statIndex);
}

function resolveMeleeBaseDps(tables, column, rowIndex) {
  const clampedIndex = clampInt(rowIndex, 0, 200);
  if (!Number.isInteger(clampedIndex)) {
    throw new RangeError(
      `E120_TABLE_INDEX_NON_INTEGER:melee_base_dps:${clampedIndex}`,
    );
  }
  return tableCell(tables, 'melee_base_dps', clampedIndex, column);
}

function resolveDpsCompatibleLevel(tables, mode, index) {
  const clampedIndex = clampInt(index, 1, 400);
  const clampedMode = clampInt(mode, 0, 1);
  if (!Number.isInteger(clampedIndex) || !Number.isInteger(clampedMode)) {
    throw new RangeError(
      `E120_TABLE_INDEX_NON_INTEGER:dps_compatiblelevel:${clampedIndex}:${clampedMode}`,
    );
  }
  return tableCell(
    tables,
    'dps_compatiblelevel',
    clampedIndex - 1,
    clampedMode,
  );
}

function resolveCompatibleWeaponBonus(tables, level) {
  const clampedLevel = clampInt(level, 1, 255);
  if (!Number.isInteger(clampedLevel)) {
    throw new RangeError(
      `E120_TABLE_INDEX_NON_INTEGER:comp_lvl_weapon_dam_bonus:${clampedLevel}`,
    );
  }
  return tableCell(
    tables,
    'comp_lvl_weapon_dam_bonus',
    clampedLevel - 1,
    0,
  );
}

function unpackNamedArgs(args, names) {
  const [first, second] = args;
  if (
    args.length === 1
    && first !== null
    && typeof first === 'object'
    && names.some((name) => Object.hasOwn(first, name))
  ) {
    return first;
  }
  return { [names[0]]: first, [names[1]]: second };
}

export function resolveE120SpawnWeaponSkillId(input) {
  const category = (
    input !== null && typeof input === 'object'
      ? input.category
      : input
  );
  const index = (Number(category) - 2) >>> 0;
  if (index > 9) return 0;
  return E120_SPAWN_WEAPON_SKILL_MAP[index];
}

export function resolveE120IndexWeaponSkill(input) {
  const category = (
    input !== null && typeof input === 'object'
      ? (input.category ?? input.index)
      : input
  );
  const index = (Number(category) - 1) >>> 0;
  if (index > 19) return 0;
  return E120_INDEX_WEAPON_SKILL_MAP[index];
}

export function resolveE120PlayerSkill(...args) {
  const { instance, id } = unpackNamedArgs(args, ['instance', 'id']);
  const signedId = id | 0;
  if (signedId < 0 || signedId > 80) return -2;
  if (!instance) return -2;
  return readSignedShortSlot(instance.playerSkills, signedId);
}

export function resolveE120NpcSkill(...args) {
  const { instance, id } = unpackNamedArgs(args, ['instance', 'id']);
  const signedId = id | 0;
  if (signedId < 0 || signedId > 80) return -2;
  if (!instance) return -2;
  return readSignedShortSlot(instance.npcSkills, signedId);
}

export function resolveE120SpawnSkill(...args) {
  const { spawn, id } = unpackNamedArgs(args, ['spawn', 'id']);
  const signedId = id | 0;
  if (!spawn || signedId === 0) return -2;
  const kind = Number(spawn.kind ?? 0) & 0xfffe;
  const instance = spawn.runtime ?? null;
  if (kind === 2) {
    if (!instance) return -2;
    return resolveE120PlayerSkill(instance, signedId)
      + readSignedShortSlot(spawn.skillAddends, signedId);
  }
  if (kind === 4 || kind === 0x18) {
    if (!instance) return -2;
    return resolveE120NpcSkill(instance, signedId)
      + readSignedShortSlot(spawn.skillAddends, signedId);
  }
  return -2;
}

function craftTableValue({ column, tierArg, tables }) {
  const clampedColumn = clampInt(Number(column) | 0, 0, 6);
  const clampedTier = clampInt(Number(tierArg) | 0, 1, 10);
  const cell = f32(
    tableCell(tables, 'craft_item_grade', clampedTier - 1, clampedColumn),
  );
  return { clampedColumn, clampedTier, cell };
}

export function resolveE120CraftTableValue(options) {
  return craftTableValue(options).cell;
}

function craftBonus({ slotRecord, itemBase, column, tables }) {
  if (!slotRecord) return 0;
  const rawTier = Number(itemBase?.tier ?? 0) & 0xffff;
  const tierArg = Math.floor(rawTier / 10) - 1;
  const grade = Number(slotRecord.grade ?? 0) & 0xff;
  if (grade < 97 || grade > 111) return 0;
  return f32(resolveE120CraftTableValue({ column, tierArg, tables }) * (grade - 100));
}

export function resolveE120CraftBonus(options) {
  return craftBonus(options);
}

function writeTrace(trace, entry) {
  if (trace === undefined || trace === null) return;
  if (!Array.isArray(trace)) {
    throw new TypeError('E120_TRACE_ARRAY_REQUIRED');
  }
  trace.push(entry);
}

function tracedCraftBonus({ slotRecord, itemBase, column, tables, trace }) {
  const value = craftBonus({ slotRecord, itemBase, column, tables });
  writeTrace(trace, {
    function: 'get_bonus_value_adj_by_craft',
    column,
    craft: value,
    grade: slotRecord?.grade ?? null,
    tier: itemBase?.tier ?? null,
  });
  return value;
}

function weaponDamageCore({
  baseStat,
  itemBase,
  slotRecord,
  column,
  feature,
  tables,
  trace,
}) {
  const numericBaseStat = finiteNumber(baseStat, 'baseStat');
  const craft = tracedCraftBonus({
    slotRecord,
    itemBase,
    column,
    tables,
    trace,
  });
  const randomStats = (slotRecord?.randomStats ?? []).slice(0, 8);
  for (const entry of randomStats) {
    if (signedInt16(entry?.keySigned16 ?? -1) === feature) {
      const value = signedInt16(entry?.valueSigned16 ?? 0);
      return truncTowardZero(((value + 100 + craft) / 100) * numericBaseStat);
    }
  }
  return truncTowardZero(((100 + craft) / 100) * numericBaseStat);
}

export function resolveE120WeaponMin(options) {
  return weaponDamageCore({
    ...options,
    column: 0,
    feature: E120_FEATURE_SENTINELS.min,
  });
}

export function resolveE120WeaponMax(options) {
  return weaponDamageCore({
    ...options,
    column: 0,
    feature: E120_FEATURE_SENTINELS.max,
  });
}

function writeCraftCacheIntents(trace, values) {
  for (const { field, offset, column } of CRAFT_CACHE_FIELDS) {
    writeTrace(trace, {
      function: 'write_craft_cache',
      offset,
      column,
      field,
      value: values[field],
    });
  }
}

function wantsMaximum(wantMax) {
  return wantMax === true || wantMax === 1;
}

export function resolveE120PlayerDamage({
  attacker,
  slot,
  wantMax = 0,
  tables = E120_WEAPON_DAMAGE_TABLES,
  trace,
}) {
  const runtime = attacker?.runtime ?? null;
  if (!runtime) return 0;
  const maxRequested = wantsMaximum(wantMax);
  const modeRaw = Number(attacker.modeRaw ?? 0) | 0;
  const itemBase = runtime.equipment?.[slot] ?? null;
  if (!itemBase && modeRaw !== 0) return 0;
  if (itemBase && (itemBase.category === 0 || itemBase.category === 15)) {
    return 0;
  }

  let minDamage;
  let maxDamage;
  let delay;
  let rawSkillForBonus;

  if (!itemBase) {
    rawSkillForBonus = resolveE120SpawnSkill(attacker, 0x0c);
    writeTrace(trace, {
      function: 'get_spawn_skill',
      id: 0x0c,
      value: rawSkillForBonus,
    });
    const skillLevel = Math.max(0, rawSkillForBonus);
    const skillAttackCount = truncTowardZero(
      E120_FLOAT_CONSTANTS.unarmedDamageConstant
        + E120_FLOAT_CONSTANTS.unarmedSkillRate * skillLevel,
    );
    delay = truncTowardZero(
      E120_FLOAT_CONSTANTS.unarmedDelayMultiplier
        * (
          E120_FLOAT_CONSTANTS.unarmedDelayBase
          - E120_FLOAT_CONSTANTS.unarmedDelayRate * skillLevel
        ),
    );
    const attackProduct = truncTowardZero(skillAttackCount * delay);
    maxDamage = truncTowardZero(
      E120_FLOAT_CONSTANTS.unarmedMaxRatio * attackProduct,
    );
    minDamage = truncTowardZero(
      E120_FLOAT_CONSTANTS.unarmedMinRatio * attackProduct,
    );
    if (maxRequested) {
      writeCraftCacheIntents(trace, { bbc: 0, bc0: 0, bc4: 0 });
    }
  } else {
    const weaponSkillIndex = resolveE120IndexWeaponSkill(itemBase.category);
    rawSkillForBonus = resolveE120SpawnSkill(attacker, weaponSkillIndex);
    writeTrace(trace, {
      function: 'get_index_weapon_skill',
      category: itemBase.category,
      value: weaponSkillIndex,
    });
    writeTrace(trace, {
      function: 'get_spawn_skill',
      id: weaponSkillIndex,
      value: rawSkillForBonus,
    });
    const slotRecord = runtime.slotRecords?.[slot] ?? null;
    maxDamage = resolveE120WeaponMax({
      baseStat: itemBase.baseMax,
      itemBase,
      slotRecord,
      tables,
      trace,
    });
    minDamage = resolveE120WeaponMin({
      baseStat: itemBase.baseMin,
      itemBase,
      slotRecord,
      tables,
      trace,
    });
    delay = finiteNumber(itemBase.delayByte, 'itemBase.delayByte');
    if (maxRequested) {
      const craftCacheValues = { bbc: 0, bc0: 0, bc4: 0 };
      for (const { field, column } of CRAFT_CACHE_FIELDS) {
        craftCacheValues[field] = tracedCraftBonus({
          slotRecord,
          itemBase,
          column,
          tables,
          trace,
        });
      }
      writeCraftCacheIntents(trace, craftCacheValues);
    }
  }

  const selectedStat = maxRequested ? attacker.stat4c : attacker.stat58;
  const statIndex = modeRaw === 2
    ? (maxRequested ? 24 : 25)
    : (maxRequested ? 14 : 15);
  const selectedStatBonus = resolveStatBonus(tables, statIndex, selectedStat);
  const local48 = modeRaw === 1
    ? resolveStatBonus(tables, 31, selectedStat)
    : 100;
  const skillLevel = Math.max(0, rawSkillForBonus);
  const chosenDamage = maxRequested ? maxDamage : minDamage;
  const classValue = finiteNumber(attacker.class, 'attacker.class');
  const baseDpsColumn = (modeRaw === 1 ? 8 : 0) + (classValue - 1);
  const level = finiteNumber(attacker.level, 'attacker.level');
  const dpsIndex = truncTowardZero(
    E120_FLOAT_CONSTANTS.dpsIndexLevelScale
      * (skillLevel * 10 + level + 1),
  );
  const baseDps = resolveMeleeBaseDps(tables, baseDpsColumn, dpsIndex);
  const meleeSkillBonus = resolveSkillBonus(
    tables,
    6,
    rawSkillForBonus + 2,
  );
  const compatibleIndex = truncTowardZero(
    E120_FLOAT_CONSTANTS.dpsLevelIndexScale
      * (
        (maxDamage + minDamage)
        / ((delay * 2) / E120_FLOAT_CONSTANTS.damagePercent)
      ),
  );
  const compatibleLevelRaw = resolveDpsCompatibleLevel(
    tables,
    modeRaw,
    compatibleIndex,
  );
  const compatibleLevel = Math.min(compatibleLevelRaw, level);
  const weaponBonus = resolveCompatibleWeaponBonus(tables, compatibleLevel);
  const weaponTerm = (
    E120_FLOAT_CONSTANTS.weaponDamageBonusPercent
    * weaponBonus
    * E120_FLOAT_CONSTANTS.weaponDamageBonusPercent
    * (chosenDamage * meleeSkillBonus)
  );
  const delayTerm = (
    E120_FLOAT_CONSTANTS.unarmedSkillRate
    * delay
    * E120_FLOAT_CONSTANTS.weaponDamageBonusPercent
    * baseDps
  );
  const value = (
    E120_FLOAT_CONSTANTS.weaponDamageBonusPercent
    * local48
    * (weaponTerm + delayTerm)
    * E120_FLOAT_CONSTANTS.weaponDamageBonusPercent
    * selectedStatBonus
  );
  return truncTowardZero(value);
}

export function resolveE120NpcDamage({
  npc,
  slot,
  wantMax = 0,
  tables = E120_WEAPON_DAMAGE_TABLES,
  trace,
}) {
  const runtime = npc?.runtime ?? null;
  if (!runtime) return 0;
  const maxRequested = wantsMaximum(wantMax);
  const itemBase = runtime.equipment?.[slot] ?? null;
  if (itemBase && (itemBase.category === 0 || itemBase.category === 15)) {
    return 0;
  }
  let weaponDamage = 0;
  if (itemBase) {
    const slotRecord = runtime.slotRecords?.[slot] ?? null;
    weaponDamage = maxRequested
      ? resolveE120WeaponMax({
        baseStat: itemBase.baseMax,
        itemBase,
        slotRecord,
        tables,
        trace,
      })
      : resolveE120WeaponMin({
        baseStat: itemBase.baseMin,
        itemBase,
        slotRecord,
        tables,
        trace,
      });
  }
  const baseAttack = maxRequested
    ? runtime.baseAttackMax
    : runtime.baseAttackMin;
  const statValue = maxRequested ? npc.stat4c : npc.stat58;
  const statBonus = resolveStatBonus(tables, maxRequested ? 24 : 25, statValue);
  const level = finiteNumber(npc.level, 'npc.level');
  const weaponTerm = truncTowardZero(
    E120_FLOAT_CONSTANTS.npcWeaponAttackPercent
      * (weaponDamage * level),
  );
  const baseTerm = truncTowardZero(
    E120_FLOAT_CONSTANTS.npcBaseAttackPercent
      * (finiteNumber(baseAttack, 'npc.baseAttack') * statBonus),
  );
  return weaponTerm + baseTerm;
}

export function resolveE120SpawnOriginDelay({ spawn, slot }) {
  if (!spawn) return 10000;
  const kind = Number(spawn.kind ?? 0) & 0xfffe;
  if (kind === 2) {
    const instance = spawn.runtime ?? null;
    if (!instance) {
      uncheckedNull('get_spawn_origin_delay', 'player instance');
    }
    const itemBase = instance.equipment?.[slot] ?? null;
    if (!itemBase) {
      const rawSkill = resolveE120PlayerSkill(instance, 0x0c);
      return truncTowardZero(
        (
          E120_FLOAT_CONSTANTS.originDelayBaseMultiplier
          - E120_FLOAT_CONSTANTS.originDelaySkillScale * rawSkill
        ) * E120_FLOAT_CONSTANTS.originDelayScale,
      );
    }
    if (itemBase.category === 0 || itemBase.category === 15) return 10000;
    return itemBase.delayByte;
  }
  if (kind === 4 || kind === 0x18) {
    const instance = spawn.runtime ?? null;
    if (!instance) return 10000;
    return instance.npcOriginDelay;
  }
  return 10000;
}

export function resolveE120PlayerDelay({ spawn, slot }) {
  const instance = spawn?.runtime ?? null;
  if (!instance) {
    uncheckedNull('get_player_delay', 'player instance');
  }
  const itemBase = instance.equipment?.[slot] ?? null;
  if (!itemBase) {
    if ((Number(spawn.modeRaw ?? 0) | 0) !== 0) return 0;
    const rawSkill = resolveE120SpawnSkill(spawn, 0x0c);
    const skillLevel = Math.max(0, rawSkill);
    return truncTowardZero(
      (
        E120_FLOAT_CONSTANTS.damageUnarmedDelayBaseMultiplier
        - E120_FLOAT_CONSTANTS.damageUnarmedSkillDelayScale * skillLevel
      ) * E120_FLOAT_CONSTANTS.damageUnarmedDelayScale,
    );
  }
  if (itemBase.category === 0 || itemBase.category === 15) return 0;
  return itemBase.delayByte;
}

export function resolveE120NpcDelay({ spawn, slot }) {
  const instance = spawn?.runtime ?? null;
  if (!instance) {
    uncheckedNull('get_npc_delay', 'npc instance');
  }
  const itemBase = instance.equipment?.[slot] ?? null;
  if (!itemBase) return instance.npcOriginDelay;
  if (itemBase.category === 0 || itemBase.category === 15) return 0;
  return itemBase.delayByte;
}

export function resolveE120SpawnDelay({ spawn, slot }) {
  if (!spawn) uncheckedNull('get_spawn_delay', 'spawn argument');
  const kind = Number(spawn.kind ?? 0) & 0xfffe;
  if (kind === 2) return resolveE120PlayerDelay({ spawn, slot });
  if (kind === 4 || kind === 0x18) return resolveE120NpcDelay({ spawn, slot });
  return 0;
}

function delayCaches(spawn) {
  return {
    cache19c: spawn?.delayCache19c ?? null,
    cache1ac: spawn?.delayCache1ac ?? null,
  };
}

export function resolveE120AdjustedDelay({ spawn }) {
  if (!spawn) {
    return {
      errorRoutineCalled: true,
      skipped: false,
      modifier: null,
      mode: null,
      originCalls: [],
      before: delayCaches(null),
      nextCaches: delayCaches(null),
    };
  }
  const before = delayCaches(spawn);
  if ((Number(spawn.flags170 ?? 0) & 0x200) !== 0) {
    return {
      errorRoutineCalled: false,
      skipped: true,
      modifier: null,
      mode: null,
      originCalls: [],
      before,
      nextCaches: { ...before },
    };
  }
  const modifier = clampInt(
    (
      (Number(spawn.modifierBA4 ?? 0) | 0)
      + (Number(spawn.modifierBA8 ?? 0) | 0)
    ),
    -90,
    100,
  );
  const scaled = (origin) => truncTowardZero((origin * 100) / (100 + modifier));
  const mode = Number(spawn.modeRaw ?? 0) | 0;
  const originCalls = [];
  let cache19c;
  let cache1ac;
  if (mode === 0) {
    originCalls.push(1, 0);
    cache19c = scaled(resolveE120SpawnOriginDelay({ spawn, slot: 1 }));
    cache1ac = scaled(resolveE120SpawnOriginDelay({ spawn, slot: 0 }));
  } else if (mode === 1) {
    originCalls.push(2);
    cache19c = scaled(resolveE120SpawnOriginDelay({ spawn, slot: 2 }));
    cache1ac = 10000;
  } else if (mode === 2) {
    originCalls.push(3);
    cache19c = scaled(resolveE120SpawnOriginDelay({ spawn, slot: 3 }));
    cache1ac = 10000;
  } else {
    cache19c = 10000;
    cache1ac = 10000;
  }
  return {
    errorRoutineCalled: false,
    skipped: false,
    modifier,
    mode,
    originCalls,
    before,
    nextCaches: { cache19c, cache1ac },
  };
}
