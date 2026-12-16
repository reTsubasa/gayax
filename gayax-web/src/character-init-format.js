const eucKr = new TextDecoder('euc-kr');

export const LEGACY_RECORD_STATE = Object.freeze({
  active: 0xff,
  factionGroupActive: 0xfd,
});

export const REALM_DEFINITIONS = Object.freeze(
  [
    { id: 1, key: 'gerenia' },
    { id: 2, key: 'esfago' },
    { id: 3, key: 'elrunia' },
  ].map((realm) => Object.freeze(realm)),
);

export const RACE_DEFINITIONS = Object.freeze(
  [
    { id: 1, key: 'woden', factionBlockId: 11 },
    { id: 2, key: 'pelithian', factionBlockId: 12 },
    { id: 3, key: 'elf', factionBlockId: 13 },
    { id: 4, key: 'cyclops', factionBlockId: 14 },
    { id: 5, key: 'titan', factionBlockId: 15 },
    { id: 6, key: 'gnome', factionBlockId: 16 },
    { id: 7, key: 'dwarf', factionBlockId: 17 },
    { id: 8, key: 'halfling', factionBlockId: 18 },
  ].map((race) => Object.freeze(race)),
);

export const CLASS_DEFINITIONS = Object.freeze(
  [
    {
      id: 1,
      key: 'knight',
      legacyKey: 'knight',
      factionBlockId: 19,
      defaultSkillId: 19,
      spellbookSecondEntry: 2011,
    },
    {
      id: 2,
      key: 'warlock',
      legacyKey: 'warkock',
      factionBlockId: 20,
      defaultSkillId: 56,
      spellbookSecondEntry: 5521,
    },
    {
      id: 3,
      key: 'slaughter',
      legacyKey: 'slaughter',
      factionBlockId: 21,
      defaultSkillId: 18,
      spellbookSecondEntry: 2511,
    },
    {
      id: 4,
      key: 'mystic',
      legacyKey: 'mystic',
      factionBlockId: 22,
      defaultSkillId: 34,
      spellbookSecondEntry: 4111,
    },
    {
      id: 5,
      key: 'templar',
      legacyKey: 'templar',
      factionBlockId: 23,
      defaultSkillId: 26,
      spellbookSecondEntry: 1011,
    },
    {
      id: 6,
      key: 'wizard',
      legacyKey: 'wizard',
      factionBlockId: 24,
      defaultSkillId: 20,
      spellbookSecondEntry: 31,
    },
    {
      id: 7,
      key: 'rogue',
      legacyKey: 'rogue',
      factionBlockId: 25,
      defaultSkillId: null,
      spellbookSecondEntry: null,
    },
    {
      id: 8,
      key: 'bard',
      legacyKey: 'bard',
      factionBlockId: 26,
      defaultSkillId: null,
      spellbookSecondEntry: null,
    },
  ].map((characterClass) => Object.freeze(characterClass)),
);

export const GENDER_DEFINITIONS = Object.freeze(
  [
    { id: 1, key: 'male' },
    { id: 2, key: 'female' },
    { id: 3, key: 'unspecified' },
  ].map((gender) => Object.freeze(gender)),
);

export const ITEM_EQUIPMENT_SLOT_LABELS = Object.freeze([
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

export const DEFAULT_CHARACTER_FIELDS = Object.freeze({
  level: 1,
  exp: 0,
  skillexp: 0,
  skillexp_portion: 40,
  required_skillexp: 21,
  faction_group: 1,
  total_skillpoint: 0,
  skillpoint: 0,
  warexp: 0,
  total_warpoint: 0,
  warpoint: 0,
  required_warexp: 500,
  AC: 0,
  configBitFlags: 0xe000,
});

export const CREATE_LOCATIONS = Object.freeze(
  [
    { id: 1, zoneId: 101, x: -8962, y: 43035.6015625, z: 0, heading: 44 },
    {
      id: 2,
      zoneId: 102,
      x: -1631.800048828125,
      y: 43347,
      z: 15.399999618530273,
      heading: 221,
    },
    {
      id: 3,
      zoneId: 201,
      x: 14611.5,
      y: 9133.400390625,
      z: 165.6999969482422,
      heading: 248,
    },
    {
      id: 4,
      zoneId: 204,
      x: 1961.300048828125,
      y: 7245.10009765625,
      z: -242.1999969482422,
      heading: 199,
    },
    { id: 5, zoneId: 301, x: 28830, y: 21375, z: 312.5, heading: 196 },
  ].map((location) => Object.freeze(location)),
);

export const DEFAULT_BASE_ITEMS = Object.freeze([1250, 1254]);

export const DEFAULT_CLASS_ITEMS = Object.freeze([
  Object.freeze([]),
  Object.freeze([1206, 1249]),
  Object.freeze([1206]),
  Object.freeze([1206, 1206]),
  Object.freeze([1246, 1249]),
  Object.freeze([1246, 1249]),
  Object.freeze([1235]),
  Object.freeze([]),
  Object.freeze([]),
]);

export const DEFAULT_RACE_CLOTHING = Object.freeze([
  Object.freeze({}),
  Object.freeze({
    1: Object.freeze([1237, 1238, 1264, 1652]),
    2: Object.freeze([1239, 1240, 1265, 1653]),
  }),
  Object.freeze({
    1: Object.freeze([1241, 1242, 1266, 1654]),
    2: Object.freeze([1243, 1244, 1267, 1655]),
  }),
  Object.freeze({
    1: Object.freeze([1532, 1533, 1534]),
    2: Object.freeze([1535, 1278, 1279]),
  }),
  Object.freeze({
    1: Object.freeze([1269, 1248]),
  }),
  Object.freeze({
    2: Object.freeze([1245, 1268]),
  }),
  Object.freeze({
    1: Object.freeze([1312, 1313, 1314, 1656]),
  }),
  Object.freeze({
    1: Object.freeze([1315, 1316, 1317]),
  }),
  Object.freeze({
    2: Object.freeze([1959, 1960, 1961, 1962]),
  }),
]);

export const DEFAULT_SHORTCUT_SLOT_COUNT = 10;
export const DEFAULT_SHORTCUT_INDEX_BASE = 0;
export const DEFAULT_SHORTCUT_FIXED_SLOTS = Object.freeze([
  Object.freeze({ slot: 5, entry: 65001 }),
  Object.freeze({ slot: 6, entry: 65002 }),
  Object.freeze({ slot: 7, entry: 65006 }),
  Object.freeze({ slot: 8, entry: 65005 }),
  Object.freeze({ slot: 9, entry: 3001 }),
]);
export const DEFAULT_SPELLBOOK_FIRST_ID = 3001;
export const MP_SKILL_BONUS_ROW = 2;
export const FACTION_RELATION_COUNT = 200;
export const FACTION_RELATION_CLAMP = Object.freeze({ min: -32000, max: 32000 });

const raceById = new Map(RACE_DEFINITIONS.map((race) => [race.id, race]));
const raceByKey = new Map(RACE_DEFINITIONS.map((race) => [race.key, race]));
const classById = new Map(
  CLASS_DEFINITIONS.map((characterClass) => [characterClass.id, characterClass]),
);
const classByKey = new Map(
  CLASS_DEFINITIONS.map((characterClass) => [characterClass.key, characterClass]),
);

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new TypeError(`${label} 必须是整数`);
  }
  return value;
}

function resolveRace(raceIdOrKey) {
  const race = typeof raceIdOrKey === 'string'
    ? raceByKey.get(raceIdOrKey.toLowerCase())
      ?? raceById.get(Number(raceIdOrKey))
    : raceById.get(Number(raceIdOrKey));
  if (!race) {
    throw new RangeError(`未知种族: ${raceIdOrKey}`);
  }
  return race;
}

function resolveClass(classIdOrKey) {
  const characterClass = typeof classIdOrKey === 'string'
    ? classByKey.get(classIdOrKey.toLowerCase())
      ?? classById.get(Number(classIdOrKey))
    : classById.get(Number(classIdOrKey));
  if (!characterClass) {
    throw new RangeError(`未知职业: ${classIdOrKey}`);
  }
  return characterClass;
}

function resolveGender(genderId) {
  const id = Number(genderId);
  const gender = GENDER_DEFINITIONS.find((candidate) => candidate.id === id);
  if (!gender) {
    throw new RangeError(`未知性别编号: ${genderId}`);
  }
  return gender;
}

export function truncateTowardZero(value) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`无法截断非有限数值: ${value}`);
  }
  return Math.trunc(value);
}

export function parseNumericTsv(text) {
  const lines = String(text ?? '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    throw new Error('数值 TSV 为空');
  }
  const headers = lines[0].split('\t').map((header) => header.trim());
  if (
    headers.some((header) => !header)
    || new Set(headers).size !== headers.length
  ) {
    throw new Error(`数值 TSV 表头无效: ${lines[0]}`);
  }
  return lines.slice(1).map((line, lineIndex) => {
    const cells = line.split('\t');
    if (cells.length !== headers.length) {
      throw new Error(
        `数值 TSV 第 ${lineIndex + 2} 行列数 ${cells.length} 与表头 ${headers.length} 不一致`,
      );
    }
    return Object.fromEntries(
      headers.map((header, columnIndex) => {
        const raw = cells[columnIndex].trim();
        const value = Number(raw);
        if (raw === '' || !Number.isFinite(value)) {
          throw new Error(
            `数值 TSV 第 ${lineIndex + 2} 行 ${header} 含非数字值: ${cells[columnIndex]}`,
          );
        }
        return [header, value];
      }),
    );
  });
}

export function indexNumericTsvRows(rows, keyField, label = keyField) {
  const index = new Map();
  for (const row of rows) {
    const key = row[keyField];
    if (!Number.isInteger(key)) {
      throw new Error(`${label} 的键 ${keyField} 不是整数`);
    }
    if (index.has(key)) {
      throw new Error(`${label} 含重复键 ${key}`);
    }
    index.set(key, row);
  }
  return index;
}

export function lookupNumericTsvRow(rowsOrIndex, keyField, key, label = keyField) {
  const index = rowsOrIndex instanceof Map
    ? rowsOrIndex
    : indexNumericTsvRows(rowsOrIndex, keyField, label);
  const row = index.get(key);
  if (!row) {
    throw new RangeError(`${label} 缺少 ${keyField}=${key}`);
  }
  return row;
}

export function decodeLegacyMask(rawMask, lowerBitCount) {
  requireInteger(rawMask, '原始掩码');
  requireInteger(lowerBitCount, '低位数量');
  if (rawMask < 0 || lowerBitCount < 1 || lowerBitCount > 30) {
    throw new RangeError(`掩码参数越界: raw=${rawMask}, bits=${lowerBitCount}`);
  }
  const lowerMask = 2 ** lowerBitCount - 1;
  return (rawMask & lowerMask) === rawMask ? rawMask : lowerMask;
}

export function maskLabels(rawMask, labels) {
  const mask = BigInt(rawMask);
  if (mask < 0n) {
    throw new RangeError(`掩码不能为负: ${rawMask}`);
  }
  return labels.filter((_, index) => ((mask >> BigInt(index)) & 1n) === 1n);
}

export function equipmentSlotLabels(rawMask) {
  return maskLabels(rawMask, ITEM_EQUIPMENT_SLOT_LABELS);
}

function readSigned(buffer, offset, width) {
  if (width === 1) return buffer.readInt8(offset);
  if (width === 2) return buffer.readInt16LE(offset);
  if (width === 3) {
    const value = buffer.readUIntLE(offset, 3);
    const signBit = 2 ** 23;
    return value >= signBit ? value - 2 ** 24 : value;
  }
  if (width === 4) return buffer.readInt32LE(offset);
  if (width === 8) {
    const value = buffer.readBigInt64LE(offset);
    return value >= BigInt(Number.MIN_SAFE_INTEGER)
      && value <= BigInt(Number.MAX_SAFE_INTEGER)
      ? Number(value)
      : value;
  }
  throw new Error(`不支持的有符号整数宽度: ${width}`);
}

function readUnsignedNumber(buffer, offset, width) {
  let value = 0n;
  for (let index = 0; index < width; index += 1) {
    value |= BigInt(buffer[offset + index]) << BigInt(index * 8);
  }
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value;
}

export function readLegacyColumnValue(record, column, { decoder = eucKr } = {}) {
  const offset = column.dataOffset;
  const width = column.recordWidth;
  switch (column.type) {
    case 'tinyint':
    case 'smallint':
    case 'mediumint':
    case 'int':
    case 'bigint':
      return readSigned(record, offset, width);
    case 'float':
      return record.readFloatLE(offset);
    case 'double':
      return record.readDoubleLE(offset);
    case 'enum':
      return record[offset];
    case 'set':
      return readUnsignedNumber(record, offset, width);
    case 'char':
    case 'varchar': {
      const field = record.subarray(offset, offset + width);
      const terminator = field.indexOf(0);
      const content = terminator >= 0 ? field.subarray(0, terminator) : field;
      return decoder.decode(content).trimEnd();
    }
    default:
      throw new Error(`无法读取列 ${column.name} 的类型 ${column.type}`);
  }
}

export function readLegacyRecords(
  definition,
  data,
  {
    activeStates = [LEGACY_RECORD_STATE.active],
    decoder = eucKr,
  } = {},
) {
  const stateSet = new Set(activeStates.map((state) => requireInteger(state, '记录状态')));
  for (const state of stateSet) {
    if (state < 0 || state > 0xff) {
      throw new RangeError(`记录状态越界: ${state}`);
    }
  }
  if (!Number.isInteger(definition.recordLength) || definition.recordLength <= 0) {
    throw new Error(`记录宽度无效: ${definition.recordLength}`);
  }
  if (!Array.isArray(definition.columns) || definition.columns.length === 0) {
    throw new Error('FRM 列定义为空');
  }
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
  if (buffer.length % definition.recordLength !== 0) {
    throw new Error(
      `MYD 长度 ${buffer.length} 不是记录宽度 ${definition.recordLength} 的整数倍`,
    );
  }
  const physicalRowCount = buffer.length / definition.recordLength;
  const statusCounts = {};
  const rows = [];
  const physicalIndices = [];
  for (let rowIndex = 0; rowIndex < physicalRowCount; rowIndex += 1) {
    const record = buffer.subarray(
      rowIndex * definition.recordLength,
      (rowIndex + 1) * definition.recordLength,
    );
    const state = record[0];
    statusCounts[state] = (statusCounts[state] ?? 0) + 1;
    if (!stateSet.has(state)) {
      continue;
    }
    const row = {};
    for (const column of definition.columns) {
      row[column.name] = readLegacyColumnValue(record, column, { decoder });
    }
    rows.push(row);
    physicalIndices.push(rowIndex);
  }
  return {
    recordLength: definition.recordLength,
    columns: definition.columns,
    physicalRowCount,
    statusCounts,
    activeRowCount: rows.length,
    rows,
    physicalIndices,
  };
}

export function computeResourcePool({
  level = 1,
  classId: classIdOrKey,
  raceRow,
  hpRows,
  mpRows,
  spRows,
  statBonusRows,
  skillBonusRows,
}) {
  const characterClass = resolveClass(classIdOrKey);
  requireInteger(level, '等级');
  if (level < 1) {
    throw new RangeError(`等级必须大于等于 1: ${level}`);
  }
  const levelRowHp = lookupNumericTsvRow(hpRows, 'level', level, 'hp 表');
  const levelRowMp = lookupNumericTsvRow(mpRows, 'level', level, 'mp 表');
  const levelRowSp = lookupNumericTsvRow(spRows, 'level', level, 'sp 表');
  const hpBase = levelRowHp[characterClass.legacyKey] ?? levelRowHp[characterClass.key];
  const mpBase = levelRowMp[characterClass.legacyKey] ?? levelRowMp[characterClass.key];
  const spBase = levelRowSp[characterClass.legacyKey] ?? levelRowSp[characterClass.key];
  if (![hpBase, mpBase, spBase].every(Number.isInteger)) {
    throw new Error(`职业 ${characterClass.key} 在等级 ${level} 的 HP/MP/SP 基值无效`);
  }
  const vit = raceRow.VIT ?? raceRow.stats?.VIT;
  const met = raceRow.MET ?? raceRow.stats?.MET;

  const vitHpRow = lookupNumericTsvRow(
    statBonusRows,
    'stat',
    vit,
    'stat_bonus 表 HP',
  );
  const metMpRow = lookupNumericTsvRow(
    statBonusRows,
    'stat',
    met,
    'stat_bonus 表 MP',
  );
  const vitSpRow = lookupNumericTsvRow(
    statBonusRows,
    'stat',
    vit,
    'stat_bonus 表 SP',
  );
  const skillBonusRow = lookupNumericTsvRow(
    skillBonusRows,
    'skill',
    MP_SKILL_BONUS_ROW,
    'skill_bonus 表',
  );
  for (const [label, value] of [
    ['vit_hp_max', vitHpRow.vit_hp_max],
    ['mnt_mp_max', metMpRow.mnt_mp_max],
    ['vit_SP_max', vitSpRow.vit_SP_max],
    ['limpid_mp_max', skillBonusRow.limpid_mp_max],
  ]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`${label} 数值无效: ${value}`);
    }
  }

  const hp = truncateTowardZero(hpBase * vitHpRow.vit_hp_max / 100);
  const mp = truncateTowardZero(
    mpBase * metMpRow.mnt_mp_max * skillBonusRow.limpid_mp_max / 10000,
  );
  const sp = truncateTowardZero(spBase * vitSpRow.vit_SP_max / 100);
  return {
    values: { hp, mp, sp },
    factors: {
      level,
      levelBase: { hp: hpBase, mp: mpBase, sp: spBase },
      hp: {
        statId: vit,
        vitHpMax: vitHpRow.vit_hp_max,
        divisor: 100,
      },
      mp: {
        statId: met,
        mntMpMax: metMpRow.mnt_mp_max,
        skillBonusRow: MP_SKILL_BONUS_ROW,
        limpidMpMax: skillBonusRow.limpid_mp_max,
        divisor: 10000,
      },
      sp: {
        statId: vit,
        vitSpMax: vitSpRow.vit_SP_max,
        divisor: 100,
      },
      rounding: 'truncate-toward-zero',
    },
  };
}

export function computeInitialResourceMatrix({
  raceRows,
  hpRows,
  mpRows,
  spRows,
  statBonusRows,
  skillBonusRows,
}) {
  const rows = [];
  for (const race of RACE_DEFINITIONS) {
    const raceRow = raceRows.find((candidate) => candidate.Race === race.id);
    if (!raceRow) {
      throw new RangeError(`CharBaseStatus 缺少 Race=${race.id}`);
    }
    for (const characterClass of CLASS_DEFINITIONS) {
      const computed = computeResourcePool({
        level: 1,
        classId: characterClass.id,
        raceRow,
        hpRows,
        mpRows,
        spRows,
        statBonusRows,
        skillBonusRows,
      });
      rows.push({
        raceId: race.id,
        raceKey: race.key,
        classId: characterClass.id,
        classKey: characterClass.key,
        ...computed,
      });
    }
  }
  return rows;
}

export function buildDefaultSpellbook(classIdOrKey) {
  const characterClass = resolveClass(classIdOrKey);
  if (characterClass.spellbookSecondEntry === null) {
    return { indexBase: 1, slots: [] };
  }
  return {
    indexBase: 1,
    slots: [
      { slot: 1, spellIds: [DEFAULT_SPELLBOOK_FIRST_ID] },
      { slot: 2, spellIds: [characterClass.spellbookSecondEntry] },
    ],
  };
}

export function buildDefaultSkills(classIdOrKey) {
  const characterClass = resolveClass(classIdOrKey);
  return characterClass.defaultSkillId === null
    ? []
    : [characterClass.defaultSkillId, 41];
}

export function buildDefaultShortcut(classIdOrKey) {
  const characterClass = resolveClass(classIdOrKey);
  const slots = Array(DEFAULT_SHORTCUT_SLOT_COUNT).fill(0);
  for (const { slot, entry } of DEFAULT_SHORTCUT_FIXED_SLOTS) {
    slots[slot] = entry;
  }
  slots[0] = characterClass.spellbookSecondEntry ?? 0;
  return slots;
}

export function buildDefaultItemIds(raceIdOrKey, classIdOrKey, genderId = 1) {
  const race = resolveRace(raceIdOrKey);
  const characterClass = resolveClass(classIdOrKey);
  const gender = resolveGender(genderId);
  const clothing = DEFAULT_RACE_CLOTHING[race.id][gender.id] ?? [];
  return [
    ...DEFAULT_BASE_ITEMS,
    ...DEFAULT_CLASS_ITEMS[characterClass.id],
    ...clothing,
  ];
}

function catalogMap(catalog) {
  if (catalog instanceof Map) {
    return catalog;
  }
  if (Array.isArray(catalog)) {
    return new Map(catalog.map((item) => [Number(item.itemId ?? item.id), item]));
  }
  return new Map(
    Object.entries(catalog ?? {}).map(([itemId, item]) => [Number(itemId), item]),
  );
}

function highestAvailableSlot(rawMask, occupiedSlots) {
  const mask = BigInt(rawMask);
  if (mask <= 0n) {
    return null;
  }
  const highestBit = mask.toString(2).length - 1;
  for (let bit = highestBit; bit >= 0; bit -= 1) {
    if (((mask >> BigInt(bit)) & 1n) === 1n && !occupiedSlots.has(bit)) {
      return bit;
    }
  }
  return null;
}

export function resolveDefaultEquipment(
  raceIdOrKey,
  classIdOrKey,
  genderId = 1,
  catalog = {},
) {
  const race = resolveRace(raceIdOrKey);
  const characterClass = resolveClass(classIdOrKey);
  const gender = resolveGender(genderId);
  const itemsById = catalogMap(catalog);
  const occurrences = [
    ...DEFAULT_BASE_ITEMS.map((itemId) => ({ itemId, source: 'base' })),
    ...DEFAULT_CLASS_ITEMS[characterClass.id].map((itemId) => ({
      itemId,
      source: 'class',
    })),
    ...(DEFAULT_RACE_CLOTHING[race.id][gender.id] ?? []).map((itemId) => ({
      itemId,
      source: 'race-gender-clothing',
    })),
  ];
  const occupiedSlots = new Set();
  const equipped = {};
  const inventory = [];
  const items = occurrences.map(({ itemId, source }, order) => {
    const definition = itemsById.get(itemId);
    if (!definition) {
      throw new RangeError(`默认物品 ${itemId} 缺少物品表定义`);
    }
    const rawSlotMask = Number(
      definition.rawEquipmentSlotMask ?? definition.equipmentSlotMask ?? 0,
    );
    const slotIndex = highestAvailableSlot(rawSlotMask, occupiedSlots);
    const slotName = slotIndex === null
      ? null
      : ITEM_EQUIPMENT_SLOT_LABELS[slotIndex] ?? null;
    if (slotIndex !== null) {
      occupiedSlots.add(slotIndex);
      equipped[slotName] = itemId;
    } else {
      inventory.push(itemId);
    }
    return {
      order,
      itemId,
      source,
      rawClassMask: definition.rawClassMask,
      rawRaceMask: definition.rawRaceMask,
      runtimeClassMask: definition.runtimeClassMask,
      runtimeRaceMask: definition.runtimeRaceMask,
      rawEquipmentSlotMask: rawSlotMask,
      equipmentSlots: equipmentSlotLabels(rawSlotMask),
      slotIndex,
      slotName,
      equipped: slotIndex !== null,
    };
  });
  return {
    raceId: race.id,
    raceKey: race.key,
    classId: characterClass.id,
    classKey: characterClass.key,
    genderId: gender.id,
    genderKey: gender.key,
    items,
    equipped,
    inventory,
  };
}

export function clampFactionRelation(value) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`阵营关系值无效: ${value}`);
  }
  return Math.max(
    FACTION_RELATION_CLAMP.min,
    Math.min(FACTION_RELATION_CLAMP.max, value),
  );
}

export function calculateFactionRelations(
  factionRows,
  raceIdOrKey,
  classIdOrKey,
) {
  const race = resolveRace(raceIdOrKey);
  const characterClass = resolveClass(classIdOrKey);
  const byId = factionRows instanceof Map
    ? factionRows
    : new Map(factionRows.map((row) => [row.id, row]));
  const blockIds = [1, race.factionBlockId, characterClass.factionBlockId];
  const blocks = blockIds.map((blockId) => {
    const row = byId.get(blockId);
    if (!row) {
      throw new RangeError(`FactionGroup 缺少 id=${blockId}`);
    }
    const relations = row.relations ?? row;
    if (!Array.isArray(relations) || relations.length !== FACTION_RELATION_COUNT) {
      throw new Error(`FactionGroup id=${blockId} 的关系数量不是 ${FACTION_RELATION_COUNT}`);
    }
    return relations;
  });
  return Array.from({ length: FACTION_RELATION_COUNT }, (_, index) => clampFactionRelation(
    blocks.reduce((sum, relations) => sum + relations[index], 0),
  ));
}
