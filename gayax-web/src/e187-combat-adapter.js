export const E187_SOURCE = 'E187-static-contract';
export const E187_NOTIFY_QUEUE_RECORD_STRIDE = ((19 * 8) - 19) * 4;
export const E187_RANGE_MULTIPLIER_F32 = Math.fround(20);
export const E187_MINIMUM_DAMAGE_CEILING_F32 = Math.fround(0.9);
export const E187_NPC_WEAPON_DAMAGE_FACTOR_F32 = Math.fround(0.02);
export const E187_NPC_HAND_DAMAGE_FACTOR_F32 = Math.fround(0.01);
export const E187_RANDOM_STAT_PICK_CAP = 6;

export const E187_WEAPON_CATEGORY_HITTYPE_MAP = Object.freeze([
  2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 8, 8, 10, 11, 11, 0, 0, 0, 24, 25,
]);

export const E187_NPC_DELTA_BYTE_MAP = Object.freeze({
  0x4c: 0x74,
  0x4d: 0x84,
  0x4e: 0x80,
  0x4f: 0x78,
  0x50: 0x7c,
  0x51: 0x90,
  0x52: 0x88,
  0x53: 0x94,
  0x54: 0x98,
  0x55: 0x8c,
});

export const E187_NPC_SIGNED16_TRANSFER_MAP = Object.freeze({
  0x56: 0xb64,
  0x58: 0xb68,
  0x5a: 0xb6c,
});

export const E187_NPC_U16_TRANSFER_MAP = Object.freeze({
  0x60: 0xba8,
  0x5e: 0xbb0,
});

export const E187_SPAWN_PIPELINE_ORDER = Object.freeze([
  'make_spawn_npc',
  'add_spawn',
  'equip_spawn_npc',
  'spawn_adjust_basicstats',
  'spawn_adjust_cmaxhp',
  'spawn_adjust_cmaxmana',
  'spawn_adjust_cmaxstam',
  'spawn_adjust_curAC',
  'spawn_adjust_delay',
  'spawn_adjust_damage',
  'spawn_adjust_hittype',
  'spawn_change_modspeed',
  'spawn_set_dirty_all',
]);

function clampInt(value, minimum, maximum) {
  if (value < minimum) return minimum;
  if (value > maximum) return maximum;
  return value;
}

function f32(value) {
  return Math.fround(value);
}

function truncTowardZero(value) {
  return Math.trunc(value);
}

function toUint16(value) {
  return Number(value) & 0xffff;
}

function toInt16(value) {
  const word = toUint16(value);
  return word >= 0x8000 ? word - 0x10000 : word;
}

function toInt8(value) {
  const byte = Number(value) & 0xff;
  return byte >= 0x80 ? byte - 0x100 : byte;
}

function finiteNumber(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new TypeError(`E187_FINITE_NUMBER_REQUIRED:${label}`);
  }
  return numeric;
}

function readLittleEndianU16(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function writeLittleEndianU16(bytes, offset, value) {
  const word = toUint16(value);
  bytes[offset] = word & 0xff;
  bytes[offset + 1] = (word >>> 8) & 0xff;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
}

function itemBaseByKey(itemBases, itemId) {
  if (itemBases instanceof Map) {
    return itemBases.get(itemId) ?? null;
  }
  return itemBases?.[itemId] ?? null;
}

export function resolveE187WeaponCategoryHittype(categoryRaw) {
  const category = Number(categoryRaw);
  if (!Number.isInteger(category) || category < 1 || category > 22) return 0;
  return E187_WEAPON_CATEGORY_HITTYPE_MAP[category - 1];
}

export function resolveE187EmptySlotHittype({ kindRaw, baseHittype }) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase === 2) return Number(baseHittype) === 0 ? 9 : 0;
  if (kindBase === 4 || kindBase === 0x18) return 7;
  return 0;
}

export function resolveE187SlotHittype({
  kindRaw,
  occupied,
  categoryRaw,
  baseHittype = 0,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase !== 2 && kindBase !== 4 && kindBase !== 0x18) return 0;
  if (!occupied) return resolveE187EmptySlotHittype({ kindRaw, baseHittype });
  return resolveE187WeaponCategoryHittype(categoryRaw);
}

export function resolveE187AdjustedHittypes({
  activeWeapon,
  slots = {},
  baseHittype = 0,
  kindRaw = 2,
}) {
  const writes = [];
  const pushWrite = (offset, sourceSlot) => {
    const slot = sourceSlot === null ? null : slots[sourceSlot] ?? {};
    writes.push({
      offset,
      value: sourceSlot === null
        ? 0
        : resolveE187SlotHittype({
          kindRaw,
          occupied: Boolean(slot.occupied),
          categoryRaw: slot.categoryRaw,
          baseHittype,
        }),
      sourceSlot,
    });
  };
  if (activeWeapon === 0) {
    pushWrite(0x1a0, 1);
    pushWrite(0x1b0, 0);
  } else if (activeWeapon === 1) {
    pushWrite(0x1a0, 2);
    pushWrite(0x1b0, null);
  } else if (activeWeapon === 2) {
    pushWrite(0x1a0, 3);
    pushWrite(0x1b0, 4);
  }
  return {
    activeWeapon,
    writes,
    preserved: writes.length === 0,
  };
}

export function resolveE187MobSampleDamageCache({
  sampleDelay,
  baseDelay,
  sampleMin,
  sampleMax,
  baseMin,
  baseMax,
}) {
  const u16SampleDelay = toUint16(sampleDelay);
  const u16BaseDelay = toUint16(baseDelay);
  const u16SampleMin = toUint16(sampleMin);
  const u16SampleMax = toUint16(sampleMax);
  const u16BaseMin = toUint16(baseMin);
  const u16BaseMax = toUint16(baseMax);
  const delay = truncTowardZero(
    (u16SampleDelay * u16BaseDelay) / f32(100),
  );
  const minimumRaw = (
    (
      (
        (u16SampleMin * f32(0.1)) * u16BaseMin
      ) * f32(0.01)
    ) * delay
  ) * f32(0.1);
  const maximumRaw = (
    (
      (
        (u16SampleMax * f32(0.1)) * u16BaseMax
      ) * f32(0.01)
    ) * delay
  ) * f32(0.1);
  return {
    delay,
    min: truncTowardZero(minimumRaw),
    max: truncTowardZero(maximumRaw),
    minimumRaw,
    maximumRaw,
    stores: {
      min: 'runtime+0x6b4',
      max: 'runtime+0x6b8',
      delay: 'runtime+0x6bc',
      copiedByMakeSpawnNpc: 'runtime+0x6b0->spawn+0x1b4',
    },
  };
}

export function resolveE187NpcDamage({
  runtimePresent = true,
  occupied = true,
  categoryRaw = 0,
  baseMin = 0,
  baseMax = 0,
  weaponMin = 0,
  weaponMax = 0,
  level = 0,
  minStatBonus = 100,
  maxStatBonus = 100,
}) {
  if (!runtimePresent) {
    return {
      min: 0,
      max: 0,
      blockedByCategory: false,
      terms: null,
    };
  }
  if (occupied && (categoryRaw === 0 || categoryRaw === 15)) {
    return {
      min: 0,
      max: 0,
      blockedByCategory: true,
      terms: null,
    };
  }
  const effectiveWeaponMin = occupied ? weaponMin : 0;
  const effectiveWeaponMax = occupied ? weaponMax : 0;
  const minWeaponTerm = truncTowardZero(
    E187_NPC_WEAPON_DAMAGE_FACTOR_F32 * effectiveWeaponMin * level,
  );
  const maxWeaponTerm = truncTowardZero(
    E187_NPC_WEAPON_DAMAGE_FACTOR_F32 * effectiveWeaponMax * level,
  );
  const minBaseTerm = truncTowardZero(
    E187_NPC_HAND_DAMAGE_FACTOR_F32 * baseMin * minStatBonus,
  );
  const maxBaseTerm = truncTowardZero(
    E187_NPC_HAND_DAMAGE_FACTOR_F32 * baseMax * maxStatBonus,
  );
  return {
    min: minWeaponTerm + minBaseTerm,
    max: maxWeaponTerm + maxBaseTerm,
    blockedByCategory: false,
    terms: {
      minWeaponTerm,
      maxWeaponTerm,
      minBaseTerm,
      maxBaseTerm,
    },
  };
}

export function resolveE187OriginDelay({
  kindRaw,
  runtimePresent = true,
  occupied = false,
  categoryRaw = 0,
  delayByte = 0,
  rawSkill = 0,
  npcCacheDelay = 0,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase === 2) {
    if (occupied) {
      if (categoryRaw === 0 || categoryRaw === 15) return 10000;
      return delayByte;
    }
    return truncTowardZero(
      (3 - f32(0.001) * Number(rawSkill)) * 10,
    );
  }
  if (kindBase === 4 || kindBase === 0x18) {
    if (!runtimePresent) return 10000;
    return npcCacheDelay;
  }
  return 10000;
}

export function resolveE187NpcDelay({
  runtimePresent = true,
  occupied = false,
  categoryRaw = 0,
  delayByte = 0,
  emptyDelay = 0,
}) {
  if (!runtimePresent) {
    throw new RangeError('E187_UNCHECKED_NULL:get_npc_delay:npc runtime');
  }
  if (!occupied) return emptyDelay;
  if (categoryRaw === 0 || categoryRaw === 15) return 0;
  return delayByte;
}

export function resolveE187AdjustedDelay({
  flag = 0,
  activeWeapon,
  modifierA = 0,
  modifierB = 0,
  originBySlot = {},
}) {
  if ((Number(flag) & 0x200) !== 0) {
    return {
      skipped: true,
      reason: 'spawn-flag-0x200',
      writes: [],
    };
  }
  const modifier = clampInt(
    truncTowardZero(modifierA) + truncTowardZero(modifierB),
    -90,
    100,
  );
  const scaleOrigin = (origin) => truncTowardZero(
    (Number(origin) * f32(100)) / (100 + modifier),
  );
  const slotOrigin = (slot) => (
    originBySlot[slot] === undefined || originBySlot[slot] === null
      ? 10000
      : originBySlot[slot]
  );
  if (activeWeapon === 0) {
    return {
      skipped: false,
      modifier,
      originSlots: [1, 0],
      writes: [
        { offset: 0x19c, origin: slotOrigin(1), value: scaleOrigin(slotOrigin(1)) },
        { offset: 0x1ac, origin: slotOrigin(0), value: scaleOrigin(slotOrigin(0)) },
      ],
    };
  }
  if (activeWeapon === 1) {
    return {
      skipped: false,
      modifier,
      originSlots: [2],
      writes: [
        { offset: 0x19c, origin: slotOrigin(2), value: scaleOrigin(slotOrigin(2)) },
        { offset: 0x1ac, origin: 10000, value: 10000 },
      ],
    };
  }
  if (activeWeapon === 2) {
    return {
      skipped: false,
      modifier,
      originSlots: [3],
      writes: [
        { offset: 0x19c, origin: slotOrigin(3), value: scaleOrigin(slotOrigin(3)) },
        { offset: 0x1ac, origin: 10000, value: 10000 },
      ],
    };
  }
  return {
    skipped: false,
    modifier,
    originSlots: [],
    writes: [
      { offset: 0x19c, origin: 10000, value: 10000 },
      { offset: 0x1ac, origin: 10000, value: 10000 },
    ],
  };
}

export function resolveE187ActiveWeaponAttackRange({
  spawnKindRaw,
  activeWeapon,
  slotWords = [],
  records = [],
  itemBases = {},
}) {
  const kindBase = Number(spawnKindRaw) & 0xfffe;
  const recordBaseOffset = kindBase === 2
    ? 0xd28
    : kindBase === 4
      ? 0x700
      : null;
  const slotWordOffset = kindBase === 2
    ? 0x574
    : kindBase === 4
      ? 0x57c
      : null;
  if (recordBaseOffset === null) {
    return {
      accepted: false,
      activeWeapon,
      usedSlots: [],
      range: 0,
      recordBaseOffset: null,
      slotWordOffset: null,
      slotLookups: [],
    };
  }
  const usedSlots = activeWeapon === 0
    ? [0, 1]
    : activeWeapon === 1
      ? [2]
      : activeWeapon === 2
        ? [3]
        : [];
  const slotLookups = usedSlots.map((slot) => {
    const slotWord = Number(slotWords[slot] ?? 0) & 0xffff;
    if (slotWord === 0) {
      return {
        slot,
        slotWord,
        recordIndex: null,
        itemId: null,
        rangeUnits: 0,
        range: 0,
      };
    }
    const recordIndex = slotWord - 1;
    const record = records[recordIndex] ?? null;
    const itemBase = record
      ? itemBaseByKey(itemBases, record.itemId)
      : null;
    const rangeUnits = itemBase ? toUint16(itemBase.rangeU16) : 0;
    return {
      slot,
      slotWord,
      recordIndex,
      itemId: record?.itemId ?? null,
      rangeUnits,
      range: rangeUnits * E187_RANGE_MULTIPLIER_F32,
    };
  });
  const range = slotLookups.length === 0
    ? 0
    : activeWeapon === 0
      ? Math.max(0, slotLookups[0].range, slotLookups[1].range)
      : slotLookups[0].range;
  return {
    accepted: true,
    activeWeapon,
    usedSlots,
    range,
    recordBaseOffset,
    slotWordOffset,
    slotLookups,
  };
}

export function resolveE187CraftBonus({ grade, tierRaw, column, craftTable }) {
  const safeColumn = clampInt(column, 0, 6);
  const tier = Math.floor(toUint16(tierRaw) / 10) - 1;
  const clampedTier = clampInt(tier, 1, 10);
  const row = craftTable?.rows?.[clampedTier - 1];
  const rowValues = row?.values ?? row?.float32Values;
  if (!Array.isArray(rowValues)) {
    throw new RangeError(`E187_CRAFT_ROW_UNRESOLVED:${clampedTier}`);
  }
  const tableValue = f32(rowValues[safeColumn]);
  if (!Number.isFinite(tableValue)) {
    throw new RangeError(
      `E187_CRAFT_CELL_UNRESOLVED:${clampedTier}:${safeColumn}`,
    );
  }
  const safeGrade = Number(grade) & 0xff;
  if (safeGrade < 97 || safeGrade > 111) {
    return {
      grade: safeGrade,
      tier,
      clampedTier,
      column: safeColumn,
      tableValue,
      bonus: 0,
      gradeAccepted: false,
    };
  }
  return {
    grade: safeGrade,
    tier,
    clampedTier,
    column: safeColumn,
    tableValue,
    bonus: f32(tableValue * (safeGrade - 100)),
    gradeAccepted: true,
  };
}

export function resolveE187FeatureAdjustedDamage({
  baseStat,
  featureKeySigned16,
  column,
  slotRecord,
  itemBase,
  craftTable,
}) {
  const randomStats = slotRecord?.randomStats;
  if (!Array.isArray(randomStats)) {
    throw new TypeError('E187_RANDOM_STATS_ARRAY_REQUIRED');
  }
  const craft = resolveE187CraftBonus({
    grade: slotRecord.grade,
    tierRaw: itemBase.tierU16,
    column,
    craftTable,
  });
  const matched = randomStats.find(
    (entry) => toInt16(entry.keySigned16) === toInt16(featureKeySigned16),
  );
  if (matched) {
    const featureValue = toInt16(matched.valueSigned16);
    return {
      baseStat,
      craft: craft.bonus,
      matched: true,
      featureValue,
      result: truncTowardZero(
        ((featureValue + 100 + craft.bonus) / 100) * baseStat,
      ),
    };
  }
  return {
    baseStat,
    craft: craft.bonus,
    matched: false,
    featureValue: null,
    result: truncTowardZero(((100 + craft.bonus) / 100) * baseStat),
  };
}

export function resolveE187WeaponDamage({
  baseStat,
  minimum,
  slotRecord,
  itemBase,
  craftTable,
}) {
  return resolveE187FeatureAdjustedDamage({
    baseStat,
    featureKeySigned16: minimum ? -0x1591 : -0x1590,
    column: 0,
    slotRecord,
    itemBase,
    craftTable,
  });
}

export function resolveE187ArmorAc({
  baseStat,
  slotRecord,
  itemBase,
  craftTable,
}) {
  return resolveE187FeatureAdjustedDamage({
    baseStat,
    featureKeySigned16: toInt16(0xea6e),
    column: 4,
    slotRecord,
    itemBase,
    craftTable,
  });
}

export function clampE187DamageMinimum(minimum, maximum) {
  const cap = truncTowardZero(
    Number(maximum) * E187_MINIMUM_DAMAGE_CEILING_F32,
  );
  return Math.min(Number(minimum), cap);
}

export function resolveE187SpawnAdjustedDamage({
  kindRaw,
  activeGroup,
  dualHandFlag = 0,
  damageForSlot,
  notifyFlag = 0,
  sessionPresent = false,
}) {
  if (typeof damageForSlot !== 'function') {
    throw new TypeError('E187_DAMAGE_FOR_SLOT_FUNCTION_REQUIRED');
  }
  const queries = [];
  const writeSequence = [];
  const query = (slot, wantMax) => {
    queries.push({ slot, wantMax });
    return Math.trunc(damageForSlot(slot, wantMax));
  };
  let mainMinimum = 0;
  let mainMaximum = 0;
  let offhandMinimum = 0;
  let offhandMaximum = 0;
  if (activeGroup === 0) {
    mainMinimum = query(1, false);
    mainMaximum = query(1, true);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampE187DamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push({
      offset: 0x194,
      value: mainMinimum,
      phase: 'main-clamp',
    });
    writeSequence.push(
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
    if (dualHandFlag === 3) {
      offhandMinimum = query(0, false);
      offhandMaximum = query(0, true);
      writeSequence.push(
        { offset: 0x1a4, value: offhandMinimum, phase: 'offhand-raw' },
        { offset: 0x1a8, value: offhandMaximum, phase: 'offhand-raw' },
      );
      offhandMinimum = clampE187DamageMinimum(
        offhandMinimum,
        offhandMaximum,
      );
      writeSequence.push({
        offset: 0x1a4,
        value: offhandMinimum,
        phase: 'offhand-clamp',
      });
    }
  } else if (activeGroup === 1) {
    mainMinimum = query(2, false);
    mainMaximum = query(2, true);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampE187DamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-clamp' },
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
  } else if (activeGroup === 2) {
    mainMinimum = query(3, false);
    mainMaximum = query(3, false);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampE187DamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-clamp' },
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
  }
  const kindBase = Number(kindRaw) & 0xfffe;
  return {
    activeGroup,
    queries,
    writeSequence,
    fields: {
      0x194: mainMinimum,
      0x198: mainMaximum,
      0x1a4: offhandMinimum,
      0x1a8: offhandMaximum,
    },
    notifyEligible:
      kindBase === 2 && Number(notifyFlag) !== 0 && sessionPresent === true,
  };
}

export function buildE187DamageNotifyFrame({
  damageFields,
  timecode = 0,
  queueIndex = 0,
}) {
  if (!Array.isArray(damageFields) || damageFields.length !== 4) {
    throw new TypeError('E187_DAMAGE_FIELDS_LENGTH_FOUR_REQUIRED');
  }
  const payload = new Uint8Array(8);
  damageFields.forEach((value, index) => {
    writeLittleEndianU16(payload, index * 2, value);
  });
  const wire = new Uint8Array(16);
  writeLittleEndianU16(wire, 0, 0xb38c);
  writeLittleEndianU16(wire, 2, 0x000c);
  writeLittleEndianU16(wire, 4, 0x012f);
  writeLittleEndianU16(wire, 6, timecode);
  wire.set(payload, 8);
  return {
    queueIndex: Number(queueIndex) >>> 0,
    queueIndexAddress: '0x083fd6c4',
    queueRootAddress: '0x083fd6c0',
    recordBaseAddress: '0x083fd6cc',
    recordStride: E187_NOTIFY_QUEUE_RECORD_STRIDE,
    prefixBytes: 4,
    wireBytes: 16,
    wireOffsetInRecord: 4,
    copyByteLength: 16,
    passedSourceOffsetFromFieldArray: -8,
    uninitializedPrefixBytesRead: 8,
    headerOverwriteWireBytes: 8,
    payloadWireOffset: 8,
    payloadHex: bytesToHex(payload),
    wireHex: bytesToHex(wire),
    wire: [...wire],
  };
}

export function decodeE187DamageNotifyFrame(wireOrHex) {
  const bytes = typeof wireOrHex === 'string'
    ? Uint8Array.from(
      wireOrHex.match(/.{1,2}/gu) ?? [],
      (pair) => Number.parseInt(pair, 16),
    )
    : Uint8Array.from(wireOrHex);
  if (bytes.length !== 16) {
    throw new RangeError(`E187_NOTIFY_WIRE_LENGTH_INVALID:${bytes.length}`);
  }
  return {
    magic: readLittleEndianU16(bytes, 0),
    declaredLength: readLittleEndianU16(bytes, 2),
    opcode: readLittleEndianU16(bytes, 4),
    timecode: readLittleEndianU16(bytes, 6),
    damageFields: [8, 10, 12, 14].map(
      (offset) => readLittleEndianU16(bytes, offset),
    ),
  };
}

export function rollE187Number({ lower, upper, randomValue }) {
  let minimum = Math.trunc(finiteNumber(lower, 'lower'));
  let maximum = Math.trunc(finiteNumber(upper, 'upper'));
  const random = finiteNumber(randomValue, 'randomValue');
  if (minimum > maximum) {
    [minimum, maximum] = [maximum, minimum];
  }
  const roll = Math.trunc(
    (random * (maximum - minimum + 1)) / 2_147_483_648,
  );
  return {
    lower: minimum,
    upper: maximum,
    randomValue: randomValue,
    result: minimum + roll,
  };
}

export function lookupE187RandomStatRow({
  category,
  level,
  randomStatTable,
}) {
  const categoryIndex = category === 1
    ? 0
    : category === 4
      ? 1
      : category === 5
        ? 2
        : -1;
  const clampedLevel = clampInt(Math.trunc(level), 1, 300);
  if (categoryIndex < 0) {
    return {
      supported: false,
      category,
      level,
      clampedLevel,
      target: null,
      rowIndex: null,
      row: null,
    };
  }
  const target = Math.floor((clampedLevel + 9) / 10) * 10;
  const rowIndex = categoryIndex * 30 + target / 10 - 1;
  return {
    supported: true,
    category,
    categoryIndex,
    level,
    clampedLevel,
    target,
    rowIndex,
    row: randomStatTable.rows[rowIndex],
  };
}

export function selectE187RandomStats({
  category,
  itemWeaponCategoryRaw = 0,
  row,
  randomValues,
}) {
  if (!Array.isArray(row?.candidates)) {
    throw new TypeError('E187_RANDOM_STAT_CANDIDATES_REQUIRED');
  }
  if (!Array.isArray(randomValues)) {
    throw new TypeError('E187_RANDOM_VALUES_REQUIRED');
  }
  const effectiveCategory = category === 4 && itemWeaponCategoryRaw === 0x0f
    ? 1
    : category;
  const accepted = [];
  const randomConsumptions = [];
  let randomCursor = 0;
  const consumeRandom = () => {
    if (randomCursor >= randomValues.length) {
      throw new RangeError('E187_RANDOM_SEQUENCE_EXHAUSTED');
    }
    const value = Number(randomValues[randomCursor]);
    randomCursor += 1;
    return value;
  };
  for (let index = 0; index < 16; index += 1) {
    const candidate = row.candidates[index];
    if (candidate.probability === 0) continue;
    if (index === 13 && effectiveCategory !== 1) continue;
    if ((index === 14 || index === 15) && effectiveCategory !== 4) continue;
    if (candidate.probability <= 10000) {
      const probabilityRoll = rollE187Number({
        lower: 1,
        upper: 10000,
        randomValue: consumeRandom(),
      });
      randomConsumptions.push({
        purpose: 'probability',
        candidateIndex: index,
        randomValue: probabilityRoll.randomValue,
        roll: probabilityRoll.result,
        threshold: candidate.probability,
      });
      if (probabilityRoll.result > candidate.probability) continue;
    }
    const rawMin = index >= 13 ? -candidate.minimum : candidate.minimum;
    const valueRoll = rollE187Number({
      lower: rawMin,
      upper: candidate.maximum,
      randomValue: consumeRandom(),
    });
    randomConsumptions.push({
      purpose: 'value',
      candidateIndex: index,
      randomValue: valueRoll.randomValue,
      lower: valueRoll.lower,
      upper: valueRoll.upper,
      value: valueRoll.result,
    });
    const count = accepted.length;
    accepted.push({
      countBeforeStore: count,
      candidateIndex: index,
      keySigned16: index - 0x159f,
      keyOffset: `slotRecord+0x${(0x1a + 2 * count).toString(16)}`,
      valueOffset: `slotRecord+0x${(0x2a + 2 * count).toString(16)}`,
      value: valueRoll.result,
    });
    if (accepted.length === E187_RANDOM_STAT_PICK_CAP) break;
  }
  return {
    sourceCategory: category,
    effectiveCategory,
    capReached: accepted.length === E187_RANDOM_STAT_PICK_CAP,
    acceptedCount: accepted.length,
    accepted,
    randomConsumptions,
    randomValuesConsumed: randomCursor,
  };
}

export function isE187ActiveSlotAllowed(slot, activeWeapon) {
  if (slot === 0 || slot === 1) return activeWeapon === 0;
  if (slot === 2) return activeWeapon === 1;
  if (slot === 3 || slot === 4) return activeWeapon === 2;
  return slot >= 5 && slot <= 21;
}

export function resolveE187NpcAdjustedEquipment({
  activeWeapon,
  entries,
  initialFields = {},
}) {
  const fields = { ...initialFields };
  const acceptedSlots = [];
  const skippedSlots = [];
  const armorContributions = [];
  for (const entry of entries) {
    if (!isE187ActiveSlotAllowed(entry.slot, activeWeapon)) {
      skippedSlots.push(entry.slot);
      continue;
    }
    acceptedSlots.push(entry.slot);
    for (const [sourceHex, targetHex] of Object.entries(
      E187_NPC_DELTA_BYTE_MAP,
    )) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.definitionByteFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toInt8(rawValue);
    }
    for (const [sourceHex, targetHex] of Object.entries(
      E187_NPC_SIGNED16_TRANSFER_MAP,
    )) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.itemBaseFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toInt16(rawValue);
    }
    for (const [sourceHex, targetHex] of Object.entries(
      E187_NPC_U16_TRANSFER_MAP,
    )) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.itemBaseFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toUint16(rawValue);
    }
    let armorContribution = 0;
    if (entry.definitionByte26 === 5) {
      armorContribution += toInt16(entry.rawArmorU16 ?? 0);
    }
    if (entry.categoryForArmor === 1) {
      armorContribution += Math.trunc(entry.armorAcResolved ?? 0);
    }
    if (armorContribution !== 0) {
      fields.curAC = (fields.curAC ?? 0) + armorContribution;
      armorContributions.push({
        slot: entry.slot,
        definitionByte26: entry.definitionByte26,
        rawArmor: entry.definitionByte26 === 5
          ? toInt16(entry.rawArmorU16 ?? 0)
          : 0,
        calcArmorAc: entry.categoryForArmor === 1
          ? Math.trunc(entry.armorAcResolved ?? 0)
          : 0,
        total: armorContribution,
      });
    }
  }
  return {
    activeWeapon,
    acceptedSlots,
    skippedSlots,
    armorContributions,
    fields,
    rollbackOnUnequip: false,
  };
}

export function resolveE187NpcActiveWeaponTransition({
  oldActive,
  newActive,
  occupiedMask,
  casting = false,
}) {
  const occupied = new Set(
    Array.from({ length: 22 }, (_, slot) => slot)
      .filter((slot) => ((Number(occupiedMask) >>> slot) & 1) === 1),
  );
  const strip = [];
  const wear = [];
  let applied = false;
  let reason = null;
  if (oldActive === 0 && newActive === 1) {
    if (!occupied.has(2)) {
      reason = 'slot2-empty';
    } else if (occupied.has(0) && occupied.has(1)) {
      reason = 'both-slot0-and-slot1-occupied';
    } else {
      applied = true;
      for (const slot of [0, 1]) if (occupied.has(slot)) strip.push(slot);
      wear.push(2);
    }
  } else if (oldActive === 1 && newActive === 0) {
    if (occupied.has(2)) {
      reason = 'slot2-occupied';
    } else if (!occupied.has(0) && !occupied.has(1)) {
      reason = 'slot0-and-slot1-empty';
    } else {
      applied = true;
      for (const slot of [0, 1]) if (occupied.has(slot)) wear.push(slot);
    }
  } else {
    reason = oldActive === 2 || newActive === 2
      ? 'active2-not-supported'
      : 'unsupported-transition';
  }
  return {
    oldActive,
    newActive,
    activeAfter: applied ? newActive : oldActive,
    applied,
    strip,
    wear,
    castingInputIgnored: casting === true,
    reason,
  };
}

export function checkE187NpcItemEquipable({
  itemLevel,
  runtimeLevel,
  definitionBlock2c = 0,
  bitflagMatch,
  slotIntersectionCount,
  slotZeroWeaponRule,
  weaponTypeRaw,
  npcSkill0x12,
}) {
  if (itemLevel > runtimeLevel) {
    return { equipable: false, rejectionCode: 1, branch: 'item-level' };
  }
  if ((Number(definitionBlock2c) & 0x100) !== 0) {
    return {
      equipable: false,
      rejectionCode: 2,
      branch: 'definition-block-0x100',
    };
  }
  if (bitflagMatch !== 1) {
    return { equipable: false, rejectionCode: 3, branch: 'bitflag-and-idx' };
  }
  if (slotIntersectionCount === 0) {
    return { equipable: false, rejectionCode: 4, branch: 'slot-mask-empty' };
  }
  if (
    slotZeroWeaponRule === true
    && [1, 3, 5, 7, 9].includes(weaponTypeRaw)
    && npcSkill0x12 < 0
  ) {
    return {
      equipable: false,
      rejectionCode: 5,
      branch: 'slot0-negative-skill',
    };
  }
  return { equipable: true, rejectionCode: null, branch: null };
}

export function findE187VacantEquipSlot({
  occupiedMask,
  allowedMask = 0x3fffff,
}) {
  const vacancyMask = (Number(allowedMask) & ~Number(occupiedMask)) & 0x3fffff;
  if (vacancyMask === 0) {
    return { vacancyMask: 0, selectedSlot: -1 };
  }
  const selectedSlot = Math.floor(Math.log2(vacancyMask));
  return {
    vacancyMask,
    selectedSlot,
    selectedBitMask: 2 ** selectedSlot,
  };
}

export function resolveE187VacantRecordIndex(slotWord) {
  const numericWord = Number(slotWord) & 0xffff;
  return {
    slotWord: numericWord,
    recordIndex: numericWord - 1,
    recordOffsetFromRuntime:
      numericWord === 0 ? null : 0x708 + 84 * (numericWord - 1),
    pcRecordOffsetFromRuntime:
      numericWord === 0 ? null : 0xd30 + 84 * (numericWord - 1),
  };
}

export function selectE187FirstCandidate(candidateAvailable) {
  return {
    candidateAvailable,
    selected: candidateAvailable[0] === true ? 0 : null,
    laterCandidatesAttempted: false,
  };
}

export function resolveE187AutoequipNpc({
  kindRaw,
  findItypeIndex,
  vacantSlot,
  lookCode,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase !== 4 && kindBase !== 0x18) {
    return {
      handled: false,
      reason: 'non-npc-kind',
    };
  }
  if (findItypeIndex === -1) {
    return {
      handled: true,
      staticDefect: {
        unguardedInventoryMiss: true,
        writtenSlotWord: 0,
        recordIndexFromAddressing: -1,
        copyDestinationOffsetFromRuntime: 0x708 - 84,
        copyBytes: 84,
      },
    };
  }
  const slotWord = findItypeIndex + 1;
  return {
    handled: true,
    staticDefect: null,
    writtenSlotWord: slotWord,
    recordIndex: slotWord - 1,
    lookCodeOffset: `spawn+0x${(0xc0 + 4 * vacantSlot).toString(16)}`,
    lookCode,
    callsSpawnSetDirtyLook: true,
    copiesBytes: 84,
    clearsSourceBytes: 84,
    callsNpcAdjustEquipItemsAfterCopy: true,
  };
}

export function resolveE187EquipSpawnRoll({
  roll,
  dropMultiply = 100,
  slotPpm,
  itemId,
  itemResolved,
}) {
  const scaledRoll = Math.min(
    1_000_000,
    truncTowardZero(Number(roll) / (f32(0.01) * Number(dropMultiply))),
  );
  const hit = scaledRoll <= slotPpm && itemId !== 0 && itemResolved === true;
  return {
    roll,
    dropMultiply,
    floatFactor: f32(0.01) * dropMultiply,
    scaledRoll,
    slotPpm,
    itemId,
    itemResolved,
    hit,
  };
}

export function resolveE187CurrentAc({
  spawnKindRaw,
  notifyFlag,
  skillRaw,
  baseAc,
}) {
  const kindBase = Number(spawnKindRaw) & 0xfffe;
  const skill = Math.max(0, truncTowardZero(skillRaw));
  const currentAc = Math.max(
    0,
    skill * 5 + (1 + truncTowardZero(skill * f32(0.01))) * baseAc,
  );
  const changed = currentAc !== baseAc;
  return {
    skill,
    baseAc,
    currentAc,
    changed,
    notifySent: kindBase === 2 && Number(notifyFlag) !== 0 && changed,
    notifiedBasicStatId: 0x0b,
  };
}

export function getE187SpawnPipelineOrder() {
  return E187_SPAWN_PIPELINE_ORDER.map((name, index) => ({
    order: index + 1,
    name,
  }));
}
