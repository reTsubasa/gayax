#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLASS_DEFINITIONS,
  CREATE_LOCATIONS,
  DEFAULT_BASE_ITEMS,
  DEFAULT_CHARACTER_FIELDS,
  DEFAULT_CLASS_ITEMS,
  DEFAULT_RACE_CLOTHING,
  DEFAULT_SHORTCUT_FIXED_SLOTS,
  DEFAULT_SHORTCUT_INDEX_BASE,
  DEFAULT_SHORTCUT_SLOT_COUNT,
  DEFAULT_SPELLBOOK_FIRST_ID,
  FACTION_RELATION_CLAMP,
  FACTION_RELATION_COUNT,
  GENDER_DEFINITIONS,
  LEGACY_RECORD_STATE,
  MP_SKILL_BONUS_ROW,
  RACE_DEFINITIONS,
  REALM_DEFINITIONS,
  buildDefaultShortcut,
  buildDefaultSkills,
  buildDefaultSpellbook,
  calculateFactionRelations,
  computeInitialResourceMatrix,
  decodeLegacyMask,
  equipmentSlotLabels,
  parseNumericTsv,
  readLegacyRecords,
} from '../src/character-init-format.js';
import { parseLegacyFrm } from './legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultServerDir = path.join(projectRoot, 'imports', 'gayax-server');
const defaultOutputPath = path.join(projectRoot, 'imports', 'gayax-character-init.json');
const defaultManifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-init.manifest.json',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--server-dir' && argv[index + 1]) {
      options.serverDir = argv[index + 1];
      index += 1;
    } else if (argument === '--output' && argv[index + 1]) {
      options.outputPath = argv[index + 1];
      index += 1;
    } else if (argument === '--manifest' && argv[index + 1]) {
      options.manifestPath = argv[index + 1];
      index += 1;
    }
  }
  return options;
}

function inputFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    buffer,
    record: {
      path: relativeProjectPath(filePath),
      bytes: buffer.length,
      sha256: sha256(buffer),
    },
  };
}

function columnByName(columns, name, tableName) {
  const column = columns.find((candidate) => candidate.name === name);
  if (!column) {
    throw new Error(`${tableName} 缺少列 ${name}`);
  }
  return column;
}

function enumLabel(tableName, column, value) {
  if (!Number.isInteger(value) || value < 1 || value > column.intervalLabels.length) {
    throw new Error(`${tableName}.${column.name} 枚举编号越界: ${value}`);
  }
  return column.intervalLabels[value - 1];
}

function setLabels(tableName, column, mask) {
  const bits = BigInt(mask);
  if (bits < 0n) {
    throw new Error(`${tableName}.${column.name} 集合掩码为负: ${mask}`);
  }
  return column.intervalLabels.filter(
    (_, index) => ((bits >> BigInt(index)) & 1n) === 1n,
  );
}

function readLegacyTable(
  serverDir,
  tableName,
  activeStates,
  { requiredColumns = null } = {},
) {
  const frmPath = path.join(serverDir, 'mysql', 'NewWorld', `${tableName}.frm`);
  const mydPath = path.join(serverDir, 'mysql', 'NewWorld', `${tableName}.MYD`);
  const frmInput = inputFile(frmPath);
  const mydInput = inputFile(mydPath);
  const definition = parseLegacyFrm(frmInput.buffer);
  if (requiredColumns) {
    for (const column of requiredColumns) {
      columnByName(definition.columns, column, tableName);
    }
  }
  const records = readLegacyRecords(definition, mydInput.buffer, { activeStates });
  return {
    tableName,
    definition,
    records,
    input: {
      frm: frmInput.record,
      myd: mydInput.record,
      recordLength: definition.recordLength,
      columns: definition.columns.length,
      physicalRows: records.physicalRowCount,
      activeRows: records.activeRowCount,
      activeStates,
      statusCounts: records.statusCounts,
    },
  };
}

function validateContiguous(keys, expectedStart, expectedEnd, label) {
  const sorted = [...keys].sort((left, right) => left - right);
  if (
    sorted.length !== expectedEnd - expectedStart + 1
    || sorted.some((key, index) => key !== expectedStart + index)
  ) {
    throw new Error(`${label} 键范围应为 ${expectedStart}..${expectedEnd}`);
  }
}

function normalizeCharBaseStatus(table) {
  const columns = table.definition.columns;
  const realmColumn = columnByName(columns, 'Realm', 'CharBaseStatus');
  const raceColumn = columnByName(columns, 'Race', 'CharBaseStatus');
  const rows = table.records.rows.map((row, index) => {
    const raceDefinition = RACE_DEFINITIONS.find((race) => race.id === row.Race);
    if (!raceDefinition) {
      throw new Error(`CharBaseStatus 含未支持的 Race=${row.Race}`);
    }
    const realmDefinition = REALM_DEFINITIONS.find((realm) => realm.id === row.Realm);
    if (!realmDefinition) {
      throw new Error(`CharBaseStatus 含未支持的 Realm=${row.Realm}`);
    }
    if (enumLabel('CharBaseStatus', raceColumn, row.Race) !== raceDefinition.key) {
      throw new Error(`CharBaseStatus Race 枚举与编号 ${raceDefinition.id} 不一致`);
    }
    if (enumLabel('CharBaseStatus', realmColumn, row.Realm) !== realmDefinition.key) {
      throw new Error(`CharBaseStatus Realm 枚举与编号 ${realmDefinition.id} 不一致`);
    }
    return {
      raceId: raceDefinition.id,
      raceKey: raceDefinition.key,
      realmId: realmDefinition.id,
      realmKey: realmDefinition.key,
      factionBlockId: raceDefinition.factionBlockId,
      stats: {
        STR: row.STR,
        DEX: row.DEX,
        VIT: row.VIT,
        MET: row.MET,
        CHA: row.CHA,
      },
      bonus: row.Bonus,
      sourcePhysicalIndex: table.records.physicalIndices[index],
    };
  }).sort((left, right) => left.raceId - right.raceId);
  validateContiguous(
    rows.map((row) => row.raceId),
    1,
    RACE_DEFINITIONS.length,
    'CharBaseStatus Race',
  );
  return {
    enumLabels: {
      Realm: realmColumn.intervalLabels,
      Race: raceColumn.intervalLabels,
    },
    rows,
  };
}

function normalizeFactionGroups(table) {
  const columns = table.definition.columns;
  const relationColumns = Array.from(
    { length: FACTION_RELATION_COUNT },
    (_, index) => `v${String(index + 1).padStart(3, '0')}`,
  );
  for (const name of relationColumns) {
    columnByName(columns, name, 'FactionGroup');
  }
  const rows = table.records.rows.map((row, index) => ({
    id: row.id,
    name: row.name,
    align: row.align,
    description: row.Description,
    relations: relationColumns.map((name) => row[name]),
    sourcePhysicalIndex: table.records.physicalIndices[index],
  })).sort((left, right) => left.id - right.id);
  const ids = rows.map((row) => row.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error('FactionGroup 含重复 id');
  }
  for (let id = 1; id <= 26; id += 1) {
    if (!ids.includes(id)) {
      throw new Error(`FactionGroup 缺少初始化所需 id=${id}`);
    }
  }
  return rows;
}

function normalizeSpells(table) {
  const columns = table.definition.columns;
  const classColumn = columnByName(columns, 'Class', 'Spell');
  const applyMethodColumn = columnByName(columns, 'ApplyMethod', 'Spell');
  const sourceColumn = columnByName(columns, 'Source', 'Spell');
  const typeColumn = columnByName(columns, 'Type', 'Spell');
  const targetColumn = columnByName(columns, 'Target', 'Spell');
  const rows = table.records.rows.map((row, index) => ({
    spellId: row.SpellID,
    classMask: row.Class,
    classLabels: setLabels('Spell', classColumn, row.Class),
    nameId: row.Name,
    description: row.description,
    applyMethodId: row.ApplyMethod,
    applyMethod: enumLabel('Spell', applyMethodColumn, row.ApplyMethod),
    sourceId: row.Source,
    source: enumLabel('Spell', sourceColumn, row.Source),
    circle: row.Circle,
    level: row.Level,
    typeMask: row.Type,
    typeLabels: setLabels('Spell', typeColumn, row.Type),
    castingCost: row.CastingCost,
    motion: row.Motion,
    castingTime: row.CastingTime,
    recastingTime: row.RecastingTime,
    targetMask: row.Target,
    targetLabels: setLabels('Spell', targetColumn, row.Target),
    effectLastingTime: {
      base: row.EffectLastingTime_base,
      mod: row.EffectLastingTime_mod,
      max: row.EffectLastingTime_max,
    },
    effects: [1, 2, 3, 4].map((slot) => ({
      slot,
      effect: row[`Effect${slot}`],
      base: row[`Effect${slot}_base`],
      mod: row[`Effect${slot}_mod`],
      max: row[`Effect${slot}_max`],
    })),
    vsResist: row.vsResist,
    hateValue: row.HateValue,
    range: row.Range,
    skillId: row.SkillID,
    skillValue: row.SkillValue,
    vpCost: row.VPCost,
    sourcePhysicalIndex: table.records.physicalIndices[index],
  }));
  if (new Set(rows.map((row) => row.spellId)).size !== rows.length) {
    throw new Error('Spell 含重复 SpellID');
  }
  const enumLabels = Object.fromEntries(
    columns
      .filter((column) => column.intervalLabels.length > 0)
      .map((column) => [column.name, column.intervalLabels]),
  );
  return { enumLabels, rows };
}

function parseNumericInput(filePath, label) {
  const input = inputFile(filePath);
  const rows = parseNumericTsv(input.buffer.toString('utf8'));
  if (rows.length === 0) {
    throw new Error(`${label} 没有数据行`);
  }
  return { rows, record: { ...input.record, rows: rows.length } };
}

function normalizeStatBonus(rows) {
  validateContiguous(rows.map((row) => row.stat), 1, rows.length, 'stat_bonus.stat');
  for (const field of ['vit_hp_max', 'mnt_mp_max', 'vit_SP_max']) {
    if (!rows.every((row) => Number.isInteger(row[field]) && row[field] >= 0)) {
      throw new Error(`stat_bonus.${field} 含无效值`);
    }
  }
  return rows;
}

function normalizeSkillBonus(rows) {
  const minimum = Math.min(...rows.map((row) => row.skill));
  const maximum = Math.max(...rows.map((row) => row.skill));
  validateContiguous(rows.map((row) => row.skill), minimum, maximum, 'skill_bonus.skill');
  const target = rows.find((row) => row.skill === MP_SKILL_BONUS_ROW);
  if (!target || target.limpid_mp_max !== 116) {
    throw new Error(
      `skill_bonus[skill=${MP_SKILL_BONUS_ROW}].limpid_mp_max 应为 116，实际为 `
      + `${target?.limpid_mp_max}`,
    );
  }
  return rows;
}

function normalizeLevelBase(rows, label) {
  validateContiguous(rows.map((row) => row.level), 1, rows.length, `${label}.level`);
  const normalized = rows.map((row) => {
    const result = { level: row.level };
    for (const characterClass of CLASS_DEFINITIONS) {
      const value = row[characterClass.legacyKey];
      if (!Number.isInteger(value) || value < 0) {
        throw new Error(`${label} 等级 ${row.level} 的职业 ${characterClass.key} 无效`);
      }
      result[characterClass.key] = value;
    }
    return result;
  });
  return normalized;
}

function defaultItemIds() {
  return new Set([
    ...DEFAULT_BASE_ITEMS,
    ...DEFAULT_CLASS_ITEMS.flat(),
    ...DEFAULT_RACE_CLOTHING.flatMap((branches) => (
      Object.values(branches).flat()
    )),
  ]);
}

function normalizeDefaultItems(table) {
  const columns = table.definition.columns;
  const categoryColumn = columnByName(columns, 'category', 'Item');
  const raceColumn = columnByName(columns, 'race', 'Item');
  const classColumn = columnByName(columns, 'class', 'Item');
  const slotColumn = columnByName(columns, 'slot', 'Item');
  if (slotColumn.intervalLabels.join('\t') !== equipmentSlotLabels(2 ** 22 - 1).join('\t')) {
    throw new Error('Item.slot 枚举与已恢复槽位顺序不一致');
  }
  const requiredIds = defaultItemIds();
  const byId = new Map();
  for (let index = 0; index < table.records.rows.length; index += 1) {
    const row = table.records.rows[index];
    if (!requiredIds.has(row.ItemID)) {
      continue;
    }
    byId.set(row.ItemID, {
      itemId: row.ItemID,
      sourceName: row.nativename || null,
      englishName: row.engname || null,
      name: row.engname || row.nativename || null,
      categoryId: row.category,
      category: enumLabel('Item', categoryColumn, row.category),
      rawClassMask: row.class,
      runtimeClassMask: decodeLegacyMask(row.class, 8),
      rawClassLabels: setLabels('Item', classColumn, row.class),
      rawRaceMask: row.race,
      runtimeRaceMask: decodeLegacyMask(row.race, 9),
      rawRaceLabels: setLabels('Item', raceColumn, row.race),
      rawEquipmentSlotMask: row.slot,
      equipmentSlotMask: row.slot,
      equipmentSlots: equipmentSlotLabels(row.slot),
      sourcePhysicalIndex: table.records.physicalIndices[index],
    });
  }
  for (const itemId of requiredIds) {
    if (!byId.has(itemId)) {
      throw new Error(`Item 表缺少默认物品 ${itemId}`);
    }
  }
  return Object.fromEntries(
    [...byId.entries()].sort(([left], [right]) => left - right),
  );
}

function classBaseResources(hpRows, mpRows, spRows) {
  const levelOneHp = hpRows.find((row) => row.level === 1);
  const levelOneMp = mpRows.find((row) => row.level === 1);
  const levelOneSp = spRows.find((row) => row.level === 1);
  return Object.fromEntries(CLASS_DEFINITIONS.map((characterClass) => [
    characterClass.id,
    {
      hp: levelOneHp[characterClass.legacyKey],
      mp: levelOneMp[characterClass.legacyKey],
      sp: levelOneSp[characterClass.legacyKey],
    },
  ]));
}

function buildCharacterDefaults({
  races,
  factions,
  itemCatalog,
  hpRows,
  mpRows,
  spRows,
  statBonusRows,
  skillBonusRows,
}) {
  const rawRaceRows = races.map((race) => ({
    Race: race.raceId,
    STR: race.stats.STR,
    DEX: race.stats.DEX,
    VIT: race.stats.VIT,
    MET: race.stats.MET,
    CHA: race.stats.CHA,
    Bonus: race.bonus,
  }));
  const resources = computeInitialResourceMatrix({
    raceRows: rawRaceRows,
    hpRows,
    mpRows,
    spRows,
    statBonusRows,
    skillBonusRows,
  });
  const factionRelations = [];
  for (const race of RACE_DEFINITIONS) {
    for (const characterClass of CLASS_DEFINITIONS) {
      factionRelations.push({
        raceId: race.id,
        raceKey: race.key,
        classId: characterClass.id,
        classKey: characterClass.key,
        relations: calculateFactionRelations(factions, race.id, characterClass.id),
      });
    }
  }
  const levelOneBases = classBaseResources(hpRows, mpRows, spRows);
  const factionById = new Map(factions.map((row) => [row.id, row]));

  return {
    reference: {
      realms: REALM_DEFINITIONS,
      races: races.map((race) => ({
        id: race.raceId,
        key: race.raceKey,
        realmId: race.realmId,
        realmKey: race.realmKey,
        factionBlockId: race.factionBlockId,
        stats: race.stats,
        bonus: race.bonus,
        sourcePhysicalIndex: race.sourcePhysicalIndex,
      })),
      classes: CLASS_DEFINITIONS.map((characterClass) => ({
        id: characterClass.id,
        key: characterClass.key,
        legacyKey: characterClass.legacyKey,
        factionBlockId: characterClass.factionBlockId,
        defaultSkillId: characterClass.defaultSkillId,
        spellbookSecondEntry: characterClass.spellbookSecondEntry,
        levelOneBase: levelOneBases[characterClass.id],
      })),
      genders: GENDER_DEFINITIONS,
      factionBlocks: {
        base: {
          id: 1,
          description: factionById.get(1)?.description ?? null,
        },
        races: RACE_DEFINITIONS.map((race) => ({
          raceId: race.id,
          raceKey: race.key,
          blockId: race.factionBlockId,
          sourceDescription: factionById.get(race.factionBlockId)?.description ?? null,
        })),
        classes: CLASS_DEFINITIONS.map((characterClass) => ({
          classId: characterClass.id,
          classKey: characterClass.key,
          blockId: characterClass.factionBlockId,
          sourceDescription: factionById.get(characterClass.factionBlockId)?.description ?? null,
        })),
      },
    },
    defaults: {
      fields: { ...DEFAULT_CHARACTER_FIELDS },
      createLocations: CREATE_LOCATIONS,
      items: {
        base: DEFAULT_BASE_ITEMS,
        byClass: Object.fromEntries(CLASS_DEFINITIONS.map((characterClass) => [
          characterClass.id,
          DEFAULT_CLASS_ITEMS[characterClass.id],
        ])),
        byRaceAndGender: Object.fromEntries(RACE_DEFINITIONS.map((race) => [
          race.id,
          DEFAULT_RACE_CLOTHING[race.id],
        ])),
        catalog: itemCatalog,
      },
      skills: {
        byClass: Object.fromEntries(CLASS_DEFINITIONS.map((characterClass) => [
          characterClass.id,
          buildDefaultSkills(characterClass.id),
        ])),
      },
      spellbook: {
        indexBase: 1,
        firstEntryId: DEFAULT_SPELLBOOK_FIRST_ID,
        byClass: Object.fromEntries(CLASS_DEFINITIONS.map((characterClass) => [
          characterClass.id,
          { slots: buildDefaultSpellbook(characterClass.id).slots },
        ])),
      },
      shortcut: {
        indexBase: DEFAULT_SHORTCUT_INDEX_BASE,
        slotCount: DEFAULT_SHORTCUT_SLOT_COUNT,
        fixedSlots: DEFAULT_SHORTCUT_FIXED_SLOTS,
        byClass: Object.fromEntries(CLASS_DEFINITIONS.map((characterClass) => [
          characterClass.id,
          buildDefaultShortcut(characterClass.id),
        ])),
      },
    },
    computed: {
      resourcesByRaceAndClass: resources,
      factionRelationsByRaceAndClass: factionRelations,
    },
  };
}

export function importCharacterInit(options = {}) {
  const serverDir = path.resolve(options.serverDir ?? defaultServerDir);
  const outputPath = path.resolve(options.outputPath ?? defaultOutputPath);
  const manifestPath = path.resolve(options.manifestPath ?? defaultManifestPath);
  const shouldWrite = options.write !== false;

  const charBaseTable = readLegacyTable(
    serverDir,
    'CharBaseStatus',
    [LEGACY_RECORD_STATE.active],
    {
      requiredColumns: ['Realm', 'Race', 'STR', 'DEX', 'VIT', 'MET', 'CHA', 'Bonus'],
    },
  );
  const factionTable = readLegacyTable(
    serverDir,
    'FactionGroup',
    [LEGACY_RECORD_STATE.factionGroupActive],
    { requiredColumns: ['id', 'name', 'align', 'Description', 'v001', 'v200'] },
  );
  const spellTable = readLegacyTable(
    serverDir,
    'Spell',
    [LEGACY_RECORD_STATE.active],
    {
      requiredColumns: ['SpellID', 'Class', 'Name', 'ApplyMethod', 'Source', 'Type'],
    },
  );
  const itemTable = readLegacyTable(
    serverDir,
    'Item',
    [LEGACY_RECORD_STATE.active],
    { requiredColumns: ['ItemID', 'category', 'nativename', 'engname', 'class', 'race', 'slot'] },
  );

  const hpInput = parseNumericInput(path.join(serverDir, 'hp.txt'), 'hp.txt');
  const mpInput = parseNumericInput(path.join(serverDir, 'mp.txt'), 'mp.txt');
  const spInput = parseNumericInput(path.join(serverDir, 'sp.txt'), 'sp.txt');
  const statInput = parseNumericInput(
    path.join(serverDir, 'stat_bonus.txt'),
    'stat_bonus.txt',
  );
  const skillInput = parseNumericInput(
    path.join(serverDir, 'skill_bonus.txt'),
    'skill_bonus.txt',
  );

  const hpRows = normalizeLevelBase(hpInput.rows, 'hp');
  const mpRows = normalizeLevelBase(mpInput.rows, 'mp');
  const spRows = normalizeLevelBase(spInput.rows, 'sp');
  const statBonusRows = normalizeStatBonus(statInput.rows);
  const skillBonusRows = normalizeSkillBonus(skillInput.rows);

  const charBaseStatus = normalizeCharBaseStatus(charBaseTable);
  const factions = normalizeFactionGroups(factionTable);
  const spells = normalizeSpells(spellTable);
  const itemCatalog = normalizeDefaultItems(itemTable);
  const built = buildCharacterDefaults({
    races: charBaseStatus.rows,
    factions,
    itemCatalog,
    hpRows: hpInput.rows,
    mpRows: mpInput.rows,
    spRows: spInput.rows,
    statBonusRows,
    skillBonusRows,
  });

  const archive = {
    schema: 1,
    kind: 'gayax-character-init',
    source: 'legacy-frm-myd-server-tsv-and-recovered-init-rules',
    evidence: {
      status: 'recovered-from-original-server-data',
      defaultRuleBasis: 'recovered zoned character initialization constants and formulas',
      limitations: [
        'CharBaseStatus 按 Race 查询，忽略 Realm；输出保留每行原始 Realm 与整型数值。',
        'FactionGroup 源记录状态为 0xfd；初始关系按 base(id=1)+race(id=Race+10)+class(id=Class+18) 合成并截限到 [-32000,32000]。',
        'FactionGroup 11..18 的描述顺序与 CharBaseStatus 的 Race 数字顺序并不完全一致；本归档保留原始描述并严格采用已恢复的 Race+10 规则，不擅自重排。',
        'Spell.Class 使用 19 项旧职业集合标签，与当前八职业集合定义不同；归档保留原始 classMask 与源表标签，不据此反推当前职业。',
        '默认技能、物品、法术书、快捷栏与 CreateLocID 来自已恢复的建角初始化逻辑；其中快捷栏显式采用 0 基槽位 0..9。',
        'CreateLocID 的 Zone 101/102/201/204/301 是原服务端出生参考，不保证属于当前 Web 可玩 Zone 子集。',
        'ExpGuide 未在本归档重复导入，既有 gayax-content.json 继续作为其唯一导入来源。',
      ],
    },
    format: {
      raceOrder: RACE_DEFINITIONS.map((race) => race.key),
      classOrder: CLASS_DEFINITIONS.map((characterClass) => characterClass.key),
      realmOrder: REALM_DEFINITIONS.map((realm) => realm.key),
      resourceFormula: {
        rounding: 'truncate-toward-zero',
        hp: 'trunc(hp[level-1][class] * stat_bonus[VIT].vit_hp_max / 100)',
        mp: 'trunc(mp[level-1][class] * stat_bonus[MET].mnt_mp_max * skill_bonus[2].limpid_mp_max / 10000)',
        sp: 'trunc(sp[level-1][class] * stat_bonus[VIT].vit_SP_max / 100)',
        skillBonusRow: MP_SKILL_BONUS_ROW,
        levelBaseIndexBase: 1,
      },
      maskDecode: {
        classLowerBitCount: 8,
        raceLowerBitCount: 9,
        rawClassAllMask: 256,
        runtimeClassAllMask: 255,
        rawRaceAllMask: 512,
        runtimeRaceAllMask: 511,
      },
      factionRelationFormula: {
        blockIds: {
          base: 1,
          race: 'raceId + 10',
          class: 'classId + 18',
        },
        relationCount: FACTION_RELATION_COUNT,
        clamp: FACTION_RELATION_CLAMP,
      },
      shortcutIndexBase: DEFAULT_SHORTCUT_INDEX_BASE,
      shortcutSlotCount: DEFAULT_SHORTCUT_SLOT_COUNT,
      spellbookIndexBase: 1,
    },
    reference: {
      ...built.reference,
      charBaseStatusEnumLabels: charBaseStatus.enumLabels,
      spellEnumLabels: spells.enumLabels,
    },
    characterDefaults: built.defaults,
    computed: built.computed,
    tables: {
      charBaseStatus: {
        recordLength: charBaseTable.definition.recordLength,
        physicalRowCount: charBaseTable.records.physicalRowCount,
        activeStates: [LEGACY_RECORD_STATE.active],
        statusCounts: charBaseTable.records.statusCounts,
        rows: charBaseStatus.rows,
      },
      factionGroup: {
        recordLength: factionTable.definition.recordLength,
        physicalRowCount: factionTable.records.physicalRowCount,
        activeStates: [LEGACY_RECORD_STATE.factionGroupActive],
        statusCounts: factionTable.records.statusCounts,
        ordering: 'id-ascending',
        relationCount: FACTION_RELATION_COUNT,
        rows: factions,
      },
      spell: {
        recordLength: spellTable.definition.recordLength,
        physicalRowCount: spellTable.records.physicalRowCount,
        activeStates: [LEGACY_RECORD_STATE.active],
        statusCounts: spellTable.records.statusCounts,
        rows: spells.rows,
      },
      levelBases: {
        hp: hpRows,
        mp: mpRows,
        sp: spRows,
      },
      statBonus: statBonusRows,
      skillBonus: skillBonusRows,
    },
  };

  const outputText = `${JSON.stringify(archive, null, 2)}\n`;
  const outputBuffer = Buffer.from(outputText);
  const manifest = {
    output: relativeProjectPath(outputPath),
    outputBytes: outputBuffer.length,
    outputSha256: sha256(outputBuffer),
    schema: 1,
    counts: {
      realms: REALM_DEFINITIONS.length,
      races: built.reference.races.length,
      classes: built.reference.classes.length,
      genders: GENDER_DEFINITIONS.length,
      createLocations: CREATE_LOCATIONS.length,
      defaultItemCatalog: Object.keys(itemCatalog).length,
      resourceTemplates: built.computed.resourcesByRaceAndClass.length,
      factionRelationsTemplates:
        built.computed.factionRelationsByRaceAndClass.length,
      factionRelationEntries: FACTION_RELATION_COUNT,
      factionGroups: factions.length,
      spells: spells.rows.length,
      statBonusRows: statBonusRows.length,
      skillBonusRows: skillBonusRows.length,
      hpRows: hpRows.length,
      mpRows: mpRows.length,
      spRows: spRows.length,
    },
    inputs: {
      charBaseStatus: charBaseTable.input,
      factionGroup: factionTable.input,
      spell: spellTable.input,
      item: itemTable.input,
      hp: hpInput.record,
      mp: mpInput.record,
      sp: spInput.record,
      statBonus: statInput.record,
      skillBonus: skillInput.record,
    },
    rules: {
      retainedActiveStates: {
        CharBaseStatus: [LEGACY_RECORD_STATE.active],
        FactionGroup: [LEGACY_RECORD_STATE.factionGroupActive],
        Spell: [LEGACY_RECORD_STATE.active],
        Item: [LEGACY_RECORD_STATE.active],
      },
      shortcutIndexBase: DEFAULT_SHORTCUT_INDEX_BASE,
      factionRelationClamp: FACTION_RELATION_CLAMP,
      limitations: archive.evidence.limitations,
    },
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;

  if (shouldWrite) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(outputPath, outputBuffer);
    fs.writeFileSync(manifestPath, manifestText);
  }

  return {
    archive,
    manifest,
    outputPath,
    manifestPath,
    outputText,
    manifestText,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { manifest } = importCharacterInit(parseArgs(process.argv.slice(2)));
  console.log(
    `已导入角色初始化：${manifest.counts.races} 种族，${manifest.counts.classes} 职业，`
    + `${manifest.counts.resourceTemplates} 组 HP/MP/SP，`
    + `${manifest.counts.factionGroups} 条 FactionGroup，${manifest.counts.spells} 条 Spell`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，`
    + `${manifest.outputSha256}）`,
  );
}
