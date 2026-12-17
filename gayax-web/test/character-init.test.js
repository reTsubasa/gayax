import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildCharacterInitialization,
  getClass,
  getDefaultItemCatalog,
  getDefaultShortcut,
  getDefaultSkillIds,
  getDefaultSpellbook,
  getFactionGroup,
  getInitialFactionRelations,
  getInitialResources,
  getRace,
  getSpellBySourceNameId,
  getSpellDefinition,
  getStatBonusRow,
  getSkillBonusRow,
  listFactionGroups,
  listSpellDefinitions,
} from '../src/character-init.js';
import {
  DEFAULT_CHARACTER_FIELDS,
  FACTION_RELATION_CLAMP,
  FACTION_RELATION_COUNT,
  buildDefaultItemIds,
  calculateFactionRelations,
  clampFactionRelation,
  computeResourcePool,
  decodeLegacyMask,
  parseNumericTsv,
  readLegacyRecords,
  resolveDefaultEquipment,
  truncateTowardZero,
} from '../src/character-init-format.js';
import { importCharacterInit } from '../scripts/import-gayax-character-init.js';
import { parseLegacyFrm } from '../scripts/legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverRoot = path.join(projectRoot, 'imports', 'gayax-server');
const tableRoot = path.join(serverRoot, 'mysql', 'NewWorld');
const archivePath = path.join(projectRoot, 'imports', 'gayax-character-init.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-character-init.manifest.json');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readLegacy(name, activeStates = [0xff]) {
  const definition = parseLegacyFrm(fs.readFileSync(path.join(tableRoot, `${name}.frm`)));
  const data = fs.readFileSync(path.join(tableRoot, `${name}.MYD`));
  return { definition, data, ...readLegacyRecords(definition, data, { activeStates }) };
}

function readRawTsv(name) {
  return parseNumericTsv(fs.readFileSync(path.join(serverRoot, name), 'utf8'));
}

test('旧 MySQL 固定记录读取兼容 0xff 与 FactionGroup 的 0xfd 状态', () => {
  const charBase = readLegacy('CharBaseStatus');
  assert.equal(charBase.definition.recordLength, 27);
  assert.equal(charBase.physicalRowCount, 8);
  assert.equal(charBase.activeRowCount, 8);
  assert.deepEqual(charBase.statusCounts, { 255: 8 });
  assert.deepEqual(charBase.rows[0], {
    Realm: 1,
    Race: 4,
    STR: 110,
    DEX: 70,
    VIT: 105,
    MET: 50,
    CHA: 35,
    Bonus: 30,
  });

  const factionDefinition = parseLegacyFrm(
    fs.readFileSync(path.join(tableRoot, 'FactionGroup.frm')),
  );
  const factionData = fs.readFileSync(path.join(tableRoot, 'FactionGroup.MYD'));
  const defaultFiltered = readLegacyRecords(factionDefinition, factionData);
  assert.equal(defaultFiltered.physicalRowCount, 156);
  assert.equal(defaultFiltered.rows.length, 0);
  assert.deepEqual(defaultFiltered.statusCounts, { 253: 156 });

  const faction = readLegacyRecords(factionDefinition, factionData, {
    activeStates: [0xfd],
  });
  assert.equal(faction.activeRowCount, 156);
  assert.equal(faction.rows[0].id, 97);
  assert.equal(faction.rows[0].Description, '쿠샥');
  const freePeople = faction.rows.find((row) => row.id === 1);
  assert.equal(freePeople.Description, '자유민');
  assert.equal(
    Object.keys(freePeople).filter((name) => /^v\d{3}$/.test(name)).length,
    200,
  );

  assert.throws(
    () => readLegacyRecords(factionDefinition, factionData.subarray(0, 667), {
      activeStates: [0xfd],
    }),
    /不是记录宽度/,
  );
});

test('CharBaseStatus 八个种族行按 Race 归一，保留原始 Realm 与属性', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  assert.deepEqual(
    archive.reference.races.map((race) => [
      race.id,
      race.key,
      race.realmKey,
      race.stats.STR,
      race.stats.DEX,
      race.stats.VIT,
      race.stats.MET,
      race.stats.CHA,
      race.bonus,
    ]),
    [
      [1, 'woden', 'gerenia', 90, 80, 80, 75, 45, 30],
      [2, 'pelithian', 'esfago', 75, 85, 80, 80, 50, 30],
      [3, 'elf', 'elrunia', 60, 95, 55, 105, 55, 30],
      [4, 'cyclops', 'gerenia', 110, 70, 105, 50, 35, 30],
      [5, 'titan', 'esfago', 65, 65, 70, 100, 70, 30],
      [6, 'gnome', 'esfago', 55, 125, 65, 75, 50, 30],
      [7, 'dwarf', 'gerenia', 95, 70, 120, 55, 30, 30],
      [8, 'halfling', 'elrunia', 50, 90, 75, 120, 35, 30],
    ],
  );
  assert.deepEqual(archive.reference.charBaseStatusEnumLabels.Realm, [
    'gerenia',
    'esfago',
    'elrunia',
  ]);
  assert.equal(archive.reference.charBaseStatusEnumLabels.Race.length, 12);
});

test('HP/MP/SP 公式向零截断，MP 仅在最终结果截断一次', () => {
  assert.equal(truncateTowardZero(143.55), 143);
  assert.equal(truncateTowardZero(-1.9), -1);

  const hpRows = readRawTsv('hp.txt');
  const mpRows = readRawTsv('mp.txt');
  const spRows = readRawTsv('sp.txt');
  const statBonusRows = readRawTsv('stat_bonus.txt');
  const skillBonusRows = readRawTsv('skill_bonus.txt');
  const woden = { Race: 1, VIT: 80, MET: 75 };

  const knight = computeResourcePool({
    classId: 1,
    raceRow: woden,
    hpRows,
    mpRows,
    spRows,
    statBonusRows,
    skillBonusRows,
  });
  assert.deepEqual(knight.values, { hp: 218, mp: 57, sp: 70 });
  assert.equal(knight.factors.mp.limpidMpMax, 116);
  assert.equal(knight.factors.mp.skillBonusRow, 2);

  const warlock = computeResourcePool({
    classId: 2,
    raceRow: woden,
    hpRows,
    mpRows,
    spRows,
    statBonusRows,
    skillBonusRows,
  });
  assert.deepEqual(warlock.values, { hp: 200, mp: 143, sp: 40 });
  assert.equal(
    warlock.values.mp,
    Math.trunc(125 * 99 * 116 / 10000),
    '若先截断中间乘积会错误得到 142',
  );

  const elfSlaughter = computeResourcePool({
    classId: 3,
    raceRow: { Race: 3, VIT: 55, MET: 105 },
    hpRows,
    mpRows,
    spRows,
    statBonusRows,
    skillBonusRows,
  });
  assert.deepEqual(elfSlaughter.values, { hp: 193, mp: 59, sp: 79 });

  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  assert.equal(archive.computed.resourcesByRaceAndClass.length, 64);
  assert.equal(archive.tables.levelBases.hp.length, 200);
  assert.equal(archive.tables.statBonus.length, 255);
  assert.equal(archive.tables.skillBonus.length, 33);
  const levelTwoWarlock = computeResourcePool({
    level: 2,
    classId: 2,
    raceRow: archive.reference.races[0],
    hpRows: archive.tables.levelBases.hp,
    mpRows: archive.tables.levelBases.mp,
    spRows: archive.tables.levelBases.sp,
    statBonusRows: archive.tables.statBonus,
    skillBonusRows: archive.tables.skillBonus,
  });
  assert.deepEqual(levelTwoWarlock.values, { hp: 218, mp: 144, sp: 40 });
  assert.deepEqual(archive.tables.levelBases.hp[0], {
    level: 1,
    knight: 218,
    warlock: 200,
    slaughter: 210,
    mystic: 210,
    templar: 210,
    wizard: 170,
    rogue: 210,
    bard: 200,
  });
  assert.throws(
    () => parseNumericTsv('a\tb\n1\n'),
    /列数/,
  );
});

test('建角默认字段、出生点、技能、法术书与零基快捷栏保持原始口径', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  assert.deepEqual(archive.characterDefaults.fields, {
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
  assert.deepEqual(DEFAULT_CHARACTER_FIELDS, archive.characterDefaults.fields);
  assert.deepEqual(archive.characterDefaults.createLocations, [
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
  ]);

  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7, 8].map((classId) => archive.characterDefaults.skills.byClass[classId]),
    [[19, 41], [56, 41], [18, 41], [34, 41], [26, 41], [20, 41], [], []],
  );
  assert.deepEqual(archive.characterDefaults.spellbook.byClass['1'].slots, [
    { slot: 1, spellIds: [3001] },
    { slot: 2, spellIds: [2011] },
  ]);
  assert.equal(archive.characterDefaults.spellbook.byClass['2'].slots[1].spellIds[0], 5521);
  assert.equal(archive.characterDefaults.spellbook.byClass['3'].slots[1].spellIds[0], 2511);
  assert.equal(archive.characterDefaults.spellbook.byClass['4'].slots[1].spellIds[0], 4111);
  assert.equal(archive.characterDefaults.spellbook.byClass['5'].slots[1].spellIds[0], 1011);
  assert.equal(archive.characterDefaults.spellbook.byClass['6'].slots[1].spellIds[0], 31);
  assert.deepEqual(archive.characterDefaults.spellbook.byClass['7'].slots, []);
  assert.deepEqual(archive.characterDefaults.spellbook.byClass['8'].slots, []);

  assert.equal(archive.characterDefaults.shortcut.indexBase, 0);
  assert.equal(archive.characterDefaults.shortcut.slotCount, 10);
  assert.deepEqual(archive.characterDefaults.shortcut.byClass['1'], [
    2011, 0, 0, 0, 0, 65001, 65002, 65006, 65005, 3001,
  ]);
  assert.deepEqual(archive.characterDefaults.shortcut.byClass['6'], [
    31, 0, 0, 0, 0, 65001, 65002, 65006, 65005, 3001,
  ]);
  assert.deepEqual(archive.characterDefaults.shortcut.byClass['7'], [
    0, 0, 0, 0, 0, 65001, 65002, 65006, 65005, 3001,
  ]);
});

test('默认物品按最高可用槽位分配，并保留原始与运行时掩码', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  const catalog = archive.characterDefaults.items.catalog;
  assert.equal(Object.keys(catalog).length, 43);
  assert.equal(catalog['1206'].rawClassMask, 7);
  assert.equal(catalog['1206'].runtimeClassMask, 7);
  assert.equal(catalog['1206'].rawRaceMask, 511);
  assert.equal(catalog['1206'].runtimeRaceMask, 511);
  assert.equal(catalog['1237'].rawClassMask, 256);
  assert.equal(catalog['1237'].runtimeClassMask, 255);
  assert.equal(catalog['1237'].rawRaceMask, 511);
  assert.equal(catalog['1237'].runtimeRaceMask, 511);

  assert.equal(decodeLegacyMask(256, 8), 255);
  assert.equal(decodeLegacyMask(512, 9), 511);
  assert.equal(decodeLegacyMask(511, 9), 511);
  assert.equal(decodeLegacyMask(7, 8), 7);

  const knight = resolveDefaultEquipment('woden', 'knight', 1, catalog);
  assert.deepEqual(knight.items.map((item) => item.itemId), [
    1250, 1254, 1206, 1249, 1237, 1238, 1264, 1652,
  ]);
  assert.deepEqual(knight.inventory, [1250, 1254]);
  assert.deepEqual(knight.equipped, {
    weapon_R: 1206,
    weapon_L: 1249,
    armor_chest: 1237,
    armor_legs: 1238,
    armor_feet: 1264,
    armor_hand: 1652,
  });
  assert.equal(knight.items[2].slotIndex, 1);
  assert.equal(knight.items[2].slotName, 'weapon_R');
  assert.equal(knight.items[3].slotIndex, 0);
  assert.equal(knight.items[3].slotName, 'weapon_L');

  const slaughter = resolveDefaultEquipment(1, 3, 1, catalog);
  assert.deepEqual(slaughter.items.map((item) => item.itemId), [
    1250, 1254, 1206, 1206, 1237, 1238, 1264, 1652,
  ]);
  assert.equal(slaughter.items[2].slotName, 'weapon_R');
  assert.equal(slaughter.items[3].slotName, 'weapon_L');
  assert.equal(slaughter.equipped.weapon_R, 1206);
  assert.equal(slaughter.equipped.weapon_L, 1206);

  const titanFemale = resolveDefaultEquipment('titan', 'wizard', 2, catalog);
  assert.deepEqual(titanFemale.items.slice(2).map((item) => item.itemId), [
    1235, 1245, 1268,
  ]);
  assert.equal(titanFemale.items[2].slotName, 'weapon_R');
  assert.equal(titanFemale.items[3].slotName, 'armor_chest');
  assert.equal(titanFemale.items[4].slotName, 'armor_feet');
  assert.deepEqual(buildDefaultItemIds('titan', 'wizard', 1), [1250, 1254, 1235]);
  assert.deepEqual(buildDefaultItemIds('halfling', 'rogue', 2), [
    1250, 1254, 1959, 1960, 1961, 1962,
  ]);
  assert.deepEqual(buildDefaultItemIds('woden', 'knight', 3), [
    1250, 1254, 1206, 1249,
  ]);
  assert.throws(() => buildDefaultItemIds(1, 1, 4), /未知性别/);
});

test('FactionGroup 按 id 归档并按基组+种族块+职业块求和截限', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  const rows = archive.tables.factionGroup.rows;
  assert.equal(rows.length, 156);
  assert.deepEqual(rows.map((row) => row.id), Array.from({ length: 156 }, (_, index) => index + 1));
  assert.equal(rows[0].description, '자유민');
  assert.equal(rows[10].description, '보덴');
  assert.equal(rows[12].description, '사이클롭스');
  assert.equal(rows.every((row) => row.relations.length === FACTION_RELATION_COUNT), true);

  const wodenKnight = calculateFactionRelations(rows, 1, 1);
  assert.deepEqual(wodenKnight.slice(0, 12), [
    10000, 10000, 10000, 9900, 10000, 10000, 10000, 10000, 10000, 10000, 0, 0,
  ]);
  assert.deepEqual(
    archive.computed.factionRelationsByRaceAndClass[0].relations.slice(0, 12),
    wodenKnight.slice(0, 12),
  );
  assert.equal(archive.computed.factionRelationsByRaceAndClass.length, 64);
  assert.equal(archive.reference.factionBlocks.races[2].blockId, 13);
  assert.equal(archive.reference.factionBlocks.races[2].sourceDescription, '사이클롭스');

  assert.equal(clampFactionRelation(40000), FACTION_RELATION_CLAMP.max);
  assert.equal(clampFactionRelation(-40000), FACTION_RELATION_CLAMP.min);
  const synthetic = [1, 11, 19].map((id) => ({
    id,
    relations: Array(FACTION_RELATION_COUNT).fill(20000),
  }));
  assert.deepEqual(
    calculateFactionRelations(synthetic, 1, 1),
    Array(FACTION_RELATION_COUNT).fill(32000),
  );
  const negative = [1, 11, 19].map((id) => ({
    id,
    relations: Array(FACTION_RELATION_COUNT).fill(-20000),
  }));
  assert.deepEqual(
    calculateFactionRelations(negative, 1, 1),
    Array(FACTION_RELATION_COUNT).fill(-32000),
  );
});

test('Spell 表 36 行保持原始 classMask 与旧集合标签，不被误映射为八职业', () => {
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  assert.equal(archive.tables.spell.rows.length, 36);
  assert.equal(archive.reference.spellEnumLabels.Class.length, 19);
  assert.equal(archive.reference.spellEnumLabels.Class.at(-1), 'all');
  const first = archive.tables.spell.rows[0];
  assert.equal(first.spellId, 1);
  assert.equal(first.nameId, 3001);
  assert.equal(first.classMask, 262144);
  assert.deepEqual(first.classLabels, ['all']);
  assert.match(first.description, /^마법의 Bolt/);
  assert.equal(first.applyMethod, 'Hwa');
  assert.equal(first.source, 'Toh');
  assert.deepEqual(first.typeLabels, ['Hostile']);
  assert.deepEqual(first.targetLabels, ['Mob']);
  assert.equal(first.effects[0].base, -10);
});

test('导入产物与清单哈希一致，重复构建完全确定', () => {
  const outputBuffer = fs.readFileSync(archivePath);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const archive = JSON.parse(outputBuffer.toString('utf8'));

  assert.equal(archive.schema, 1);
  assert.equal(archive.kind, 'gayax-character-init');
  assert.equal(manifest.schema, 1);
  assert.equal(manifest.outputBytes, outputBuffer.length);
  assert.equal(manifest.outputSha256, sha256(outputBuffer));
  assert.deepEqual(manifest.counts, {
    realms: 3,
    races: 8,
    classes: 8,
    genders: 3,
    createLocations: 5,
    defaultItemCatalog: 43,
    resourceTemplates: 64,
    factionRelationsTemplates: 64,
    factionRelationEntries: 200,
    factionGroups: 156,
    spells: 36,
    statBonusRows: 255,
    skillBonusRows: 33,
    hpRows: 200,
    mpRows: 200,
    spRows: 200,
  });
  for (const input of Object.values(manifest.inputs)) {
    for (const file of input.frm ? [input.frm, input.myd] : [input]) {
      const buffer = fs.readFileSync(path.join(projectRoot, file.path));
      assert.equal(file.bytes, buffer.length, file.path);
      assert.equal(file.sha256, sha256(buffer), file.path);
    }
  }

  const first = importCharacterInit({ write: false });
  const second = importCharacterInit({ write: false });
  assert.equal(first.outputText, outputBuffer.toString('utf8'));
  assert.equal(first.outputText, second.outputText);
  assert.equal(first.manifestText, second.manifestText);
  assert.deepEqual(first.manifest, manifest);
});

test('查询与建角 API 返回完整初始化对象并拒绝未知选择', () => {
  assert.equal(getRace('woden').id, 1);
  assert.equal(getClass(2).key, 'warlock');
  assert.deepEqual(getInitialResources('woden', 'warlock'), {
    hp: 200,
    mp: 143,
    sp: 40,
  });
  assert.deepEqual(getDefaultSkillIds('knight'), [19, 41]);
  assert.deepEqual(getDefaultSpellbook('rogue').slots, []);
  assert.equal(getDefaultShortcut('bard').slots[0], 0);
  assert.equal(getDefaultItemCatalog(1206).name, 'Travel Knife');
  assert.equal(getFactionGroup(1).description, '자유민');
  assert.equal(listFactionGroups(2).length, 2);
  assert.equal(listSpellDefinitions().length, 36);
  assert.equal(getSpellDefinition(1).nameId, 3001);
  assert.equal(getSpellBySourceNameId(3001).spellId, 1);
  assert.equal(getStatBonusRow(80).vit_hp_max, 100);
  assert.equal(getSkillBonusRow(2).limpid_mp_max, 116);
  assert.equal(getInitialFactionRelations('woden', 'knight').length, 200);
  assert.equal(getInitialResources(999, 1), null);

  const initialization = buildCharacterInitialization({
    raceId: 'woden',
    classId: 'knight',
    gender: 1,
  });
  assert.deepEqual(initialization.resources, { hp: 218, mp: 57, sp: 70 });
  assert.equal(initialization.fields.configBitFlags, 0xe000);
  assert.equal(initialization.fields.faction_group, 1);
  assert.equal(initialization.factionGroup, 1);
  assert.equal(initialization.factionRelations.length, 200);
  assert.deepEqual(initialization.skillIds, [19, 41]);
  assert.equal(initialization.spellbook.indexBase, 1);
  assert.equal(initialization.shortcut.indexBase, 0);
  assert.equal(initialization.equipped.weapon_R, 1206);
  assert.equal(initialization.createLocations.length, 5);

  const rogue = buildCharacterInitialization({
    raceId: 8,
    classId: 7,
    gender: 3,
  });
  assert.deepEqual(rogue.skillIds, []);
  assert.deepEqual(rogue.spellbook.slots, []);
  assert.equal(rogue.shortcut.slots[0], 0);
  assert.deepEqual(rogue.inventory, [1250, 1254]);
  assert.deepEqual(rogue.equipped, {});

  assert.throws(
    () => buildCharacterInitialization({ raceId: 99, classId: 1 }),
    /未知种族/,
  );
  assert.throws(
    () => buildCharacterInitialization({ raceId: 1, classId: 1, gender: 9 }),
    /未知性别/,
  );
});
