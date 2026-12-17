#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalizeMysqlContent } from './gayax-mysql-normalizer.js';
import { readLegacyTable } from './legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverImportDir = path.join(projectRoot, 'imports', 'gayax-server');
const clientImportDir = path.join(projectRoot, 'imports', 'gayax-client');
const outputPath = path.join(projectRoot, 'imports', 'gayax-content.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-content.manifest.json');

const gbk = new TextDecoder('gbk');

function round(value, digits = 4) {
  return Number.isFinite(value) ? Number(value.toFixed(digits)) : value;
}

function nullableText(value) {
  const text = String(value ?? '').trim();
  return text || null;
}

function columnByName(table, name) {
  const column = table.columns.find((candidate) => candidate.name === name);
  if (!column) {
    throw new Error(`${path.basename(table.frmPath)} 缺少列 ${name}`);
  }
  return column;
}

function enumLabel(table, name, value) {
  const column = columnByName(table, name);
  return column.intervalLabels[value - 1] ?? null;
}

function setLabels(table, name, mask) {
  const column = columnByName(table, name);
  const bits = BigInt(mask);
  return column.intervalLabels.filter((_, index) => ((bits >> BigInt(index)) & 1n) === 1n);
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readGbk(relativePath, root = serverImportDir) {
  const filePath = path.join(root, relativePath);
  const buffer = fs.readFileSync(filePath);
  return { filePath, buffer, text: gbk.decode(buffer).replaceAll('\r\n', '\n') };
}

function parseIdNameTable(text) {
  const rows = [];
  const lines = text.split('\n');
  if (lines.length > 0 && !/^\d+\t/.test(lines[0])) {
    lines.shift();
  }
  for (const line of lines) {
    if (!line.trim()) continue;
    const tab = line.indexOf('\t');
    if (tab <= 0) continue;
    const id = Number(line.slice(0, tab));
    const name = line.slice(tab + 1).trim();
    if (Number.isFinite(id) && name) {
      rows.push({ id, name });
    }
  }
  return rows;
}

function parseKeyedTextTable(text) {
  const entries = new Map();
  for (const rawLine of text.split(/\r\n|\r|\n/)) {
    const line = rawLine.trimEnd();
    if (!line.trim() || line.trimStart().startsWith('#')) {
      continue;
    }
    const tab = line.indexOf('\t');
    if (tab <= 0) {
      continue;
    }
    const rawId = line.slice(0, tab).trim();
    if (!/^\d+$/.test(rawId)) {
      continue;
    }
    entries.set(Number(rawId), line.slice(tab + 1).trim());
  }
  return entries;
}

function parseNumericTsv(text, { allowMissingColumns = false } = {}) {
  const lines = text
    .split('\n')
    .filter((line) => line.trim().length > 0);
  const headers = lines.shift().split('\t');
  const rows = [];
  for (const line of lines) {
    const values = line.split('\t');
    if (
      values.length > headers.length
      || (!allowMissingColumns && values.length !== headers.length)
    ) {
      throw new Error(`数值表列数与表头不匹配: ${line}`);
    }
    while (values.length < headers.length) {
      values.push('');
    }
    rows.push(Object.fromEntries(
      headers.map((header, index) => {
        const raw = values[index].trim();
        const value = raw === '' ? null : Number(raw);
        if (value !== null && !Number.isFinite(value)) {
          throw new Error(`数值表含有非数字值: ${line}`);
        }
        return [header, value];
      }),
    ));
  }
  return rows;
}

function parseLegacyProgressionDump(text, tableName, columns) {
  const pattern = new RegExp(
    `^INSERT INTO ${tableName} VALUES \\((\\d+),'([^']*)','([^']*)'\\);$`,
    'gm',
  );
  const rows = [];
  for (const match of text.matchAll(pattern)) {
    const values = [match[1], match[2], match[3]].map(
      (value) => Number(value.replaceAll('\\r', '').trim()),
    );
    if (values.some((value) => !Number.isFinite(value))) {
      throw new Error(`${tableName} 含有非数字行: ${match[0]}`);
    }
    rows.push(Object.fromEntries(
      columns.map((column, index) => [column, values[index]]),
    ));
  }
  if (rows.length === 0) {
    throw new Error(`${tableName} SQL 未解析到数据行`);
  }
  return rows;
}

function parseCharacterSchemaSummary(text) {
  const tableCount = (text.match(/^CREATE TABLE /gm) ?? []).length;
  const insertCount = (text.match(/^INSERT INTO /gm) ?? []).length;
  const version = text.match(/Server version\s+([^\r\n]+)/)?.[1]?.trim() ?? null;
  return {
    tableCount,
    insertCount,
    mysqlServerVersion: version,
    hasCharacterBaseStatusTable: /^CREATE TABLE CharBaseStatus\b/m.test(text),
  };
}

function parseDescriptorBlock(lines, markerPrefix, count) {
  const markerIndex = lines.findIndex((line) => line.startsWith(markerPrefix));
  if (markerIndex < 0) {
    throw new Error(`strdef.txt 缺少 ${markerPrefix}`);
  }
  const identifiers = lines[markerIndex]
    .slice(markerPrefix.length)
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const descriptions = lines
    .slice(markerIndex + 1, markerIndex + 1 + count)
    .map((value) => value.trim().replaceAll('\\n', '\n'));
  if (identifiers.length !== count || descriptions.length !== count) {
    throw new Error(`strdef.txt ${markerPrefix} 数量不匹配`);
  }
  return identifiers.map((identifier, index) => ({
    identifier,
    description: descriptions[index],
  }));
}

function parseLookcodeBlocks(text) {
  const lines = text.split('\n');
  const classes = new Map();
  const races = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    const classMatch = lines[index].match(/^#CB(\d)(.+)$/);
    const raceMatch = lines[index].match(/^#R([MWB])(\d)(.+)$/);
    const match = classMatch ?? raceMatch;
    if (!match) continue;
    let records = 0;
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const line = lines[cursor].trim();
      if (line.startsWith('#')) break;
      if (/^\d+\s+\d+$/.test(line)) {
        records += 1;
      }
    }
    if (classMatch) {
      classes.set(Number(classMatch[1]), {
        index: Number(classMatch[1]),
        name: classMatch[2].trim(),
        records,
      });
    } else {
      const raceIndex = Number(raceMatch[2]);
      const entries = races.get(raceIndex) ?? [];
      entries.push({
        prefix: raceMatch[1],
        name: raceMatch[3].trim(),
        records,
      });
      races.set(raceIndex, entries);
    }
  }
  return { classes, races };
}

function parseCharacterReference(strdefText, lookcodeText, raceKeys, classKeys) {
  const lines = strdefText.split('\n');
  const raceNames = lines.slice(0, 8).map((value) => value.trim());
  const selectStringIndex = lines.findIndex((line) => line.startsWith('## SelectStr'));
  if (selectStringIndex < 19) {
    throw new Error('strdef.txt 缺少种族/职业/性别区块边界');
  }
  const genderNames = lines
    .slice(selectStringIndex - 3, selectStringIndex)
    .map((value) => value.trim());
  const classNames = [];
  for (const value of lines
    .slice(selectStringIndex - 19, selectStringIndex - 3)
    .map((line) => line.trim())) {
    if (value && classNames.at(-1) !== value) {
      classNames.push(value);
    }
  }
  const lookcode = parseLookcodeBlocks(lookcodeText);
  if (
    raceNames.length !== 8
    || classNames.length !== 8
    || raceKeys.length !== 8
    || classKeys.length !== 8
  ) {
    throw new Error('strdef.txt 与 Mob 枚举的 8 种族/8 职业数量不匹配');
  }
  return {
    races: raceKeys.map((key, index) => {
      const variants = lookcode.races.get(index) ?? [];
      return {
        index,
        key,
        name: raceNames[index],
        lookcodeNames: [...new Set(variants.map((entry) => entry.name))],
        appearanceBlocks: variants,
        appearanceRecordCount: variants.reduce((sum, entry) => sum + entry.records, 0),
      };
    }),
    classes: classKeys.map((key, index) => {
      const block = lookcode.classes.get(index);
      return {
        index,
        key,
        name: classNames[index],
        lookcodeName: block?.name ?? null,
        appearanceRecordCount: block?.records ?? 0,
      };
    }),
    genderNames,
    sourceDescriptionOrder: {
      races: parseDescriptorBlock(lines, '##race,', 8),
      classes: parseDescriptorBlock(lines, '##class,', 8),
    },
  };
}

function parseZones(text) {
  const lines = text.split('\n').filter((line) => line.length > 0);
  const zones = [];
  for (let index = 0; index + 5 < lines.length; index += 6) {
    const header = lines[index];
    if (!/^#\d+$/.test(header)) {
      throw new Error(`zones.txt 第 ${index + 1} 行不是 Zone 标题: ${header}`);
    }
    const id = header.slice(1);
    const flags = lines[index + 2].split(/\s+/).map(Number);
    const size = lines[index + 4].split(/\s+/).map(Number);
    const grid = lines[index + 5].split(/\s+/).map(Number);
    zones.push({
      id,
      name: lines[index + 1].trim(),
      flags,
      kind: Number(lines[index + 3]),
      width: size[0],
      height: size[1],
      grid: { x: grid[0], y: grid[1] },
    });
  }
  return zones;
}

function parseLocations(text) {
  const lines = text.split('\n').filter((line) => line.length > 0);
  const locations = [];
  for (let index = 0; index + 2 < lines.length; index += 3) {
    const nameZh = lines[index].trim();
    if (nameZh === '$') break;
    const nameEn = lines[index + 1].trim();
    const parts = lines[index + 2].trim().split(/\s+/).map(Number);
    if (parts.length < 5 || parts.some((value) => !Number.isFinite(value))) {
      throw new Error(`location.txt 第 ${index + 3} 行无法解析: ${lines[index + 2]}`);
    }
    locations.push({
      nameZh,
      nameEn,
      x: parts[0],
      y: parts[1],
      levelFlag: parts[2],
      visualFlag: parts[3],
      code: parts[4],
    });
  }
  return locations;
}

function parseZoneList(text) {
  const match = text.match(/ZONES="([^"]*)"/);
  if (!match) {
    throw new Error('zone_list 缺少 ZONES 定义');
  }
  return match[1].trim().split(/\s+/).filter(Boolean);
}

function parseBaseIds(buffer) {
  if (buffer.length < 64) {
    throw new Error('base.dat 文件过短');
  }
  const recordCount = buffer.readUInt32LE(0);
  const headerBytes = 60;
  const recordStride = 692;
  const idOffset = 640;
  const dataEnd = headerBytes + recordCount * recordStride;
  if (dataEnd > buffer.length) {
    throw new Error(
      `base.dat 结构不匹配: count=${recordCount}, end=${dataEnd}, size=${buffer.length}`,
    );
  }
  const ids = [];
  for (let index = 0; index < recordCount; index += 1) {
    const id = buffer.readUInt32LE(headerBytes + index * recordStride + idOffset);
    if (id > 0) {
      ids.push(id);
    }
  }
  return {
    recordCount,
    headerBytes,
    recordStride,
    idOffset,
    dataEnd,
    trailingBytes: buffer.length - dataEnd,
    ids,
  };
}

const zonesSource = readGbk('lang/936/zones.txt', clientImportDir);
const locationsSource = readGbk('lang/936/location.txt');
const zoneListSource = readGbk('zone_list/test');
const itemSource = readGbk('lang/936/string_item.txt');
const mobSource = readGbk('lang/936/string_mob.txt');
const skillSource = readGbk('lang/936/string_skill.txt');
const stringNameSource = readGbk('lang/936/string_name.txt');
const npcSaySource = readGbk('lang/936/string_npcsay.txt');
const strdefSource = readGbk('lang/936/strdef.txt', clientImportDir);
const lookcodeSource = readGbk('lang/936/lookcode.txt', clientImportDir);
const hpSource = readGbk('hp.txt');
const mpSource = readGbk('mp.txt');
const spSource = readGbk('sp.txt');
const expGuidelineSource = readGbk('exp_guideline.txt');
const hpRegenSource = readGbk('hp_regen.txt');
const mpRegenSource = readGbk('mp_regen.txt');
const spRegenSource = readGbk('sp_regen.txt');
const warExpSource = readGbk('war_exp.txt');
const skillExpSource = readGbk('skill_exp.txt');
const skillPointSource = readGbk('skill_point.txt');
const levelDefSource = readGbk('mysql/CharDev/level.sql');
const warlevelDefSource = readGbk('mysql/CharDev/warlevel.sql');
const skillDefSource = readGbk('mysql/CharDev/skill.sql');
const characterSchemaSource = readGbk('mysql/CharDev/CharDev.sql');
const basePath = path.join(clientImportDir, 'lang', '936', 'dats', 'base.dat');
const baseBuffer = fs.readFileSync(basePath);

const mysqlRoot = path.join(serverImportDir, 'mysql', 'NewWorld');
const mysqlTableNames = [
  'Item',
  'Mob',
  'Portal',
  'SpawnGroup',
  'NPCSpawn',
  'ZoneData',
  'Location',
  'ObjectSpawn',
  'Goods',
  'Skill',
  'NPCSay',
];
const mysqlTables = Object.fromEntries(
  mysqlTableNames.map((name) => [
    name,
    readLegacyTable(
      path.join(mysqlRoot, `${name}.frm`),
      path.join(mysqlRoot, `${name}.MYD`),
    ),
  ]),
);

const stringNamesById = new Map(
  parseIdNameTable(stringNameSource.text).map((row) => [row.id, row.name]),
);
const zoneDataById = new Map(
  mysqlTables.ZoneData.rows.map((row) => [
    row.ZoneID,
    {
      zoneId: row.ZoneID,
      gameId: row.GameID,
      nameId: row.Name,
      shortName: nullableText(row.ShortName),
      expMod: row.exp_mod,
      mode: enumLabel(mysqlTables.ZoneData, 'Mode', row.Mode),
      typeMask: row.Type,
      typeLabels: setLabels(mysqlTables.ZoneData, 'Type', row.Type),
      bounds: {
        minX: round(row.x_min, 3),
        minY: round(row.y_min, 3),
        maxX: round(row.x_max, 3),
        maxY: round(row.y_max, 3),
        width: round(row.x_max - row.x_min, 3),
        height: round(row.y_max - row.y_min, 3),
      },
      origin: {
        x: round(row.x_org, 3),
        y: round(row.y_org, 3),
        z: round(row.z_org, 3),
        localX: round(row.x_org - row.x_min, 3),
        localY: round(row.y_org - row.y_min, 3),
      },
      motd: nullableText(row.Motd),
      nation: row.Nation,
      isBelong: row.is_belong,
    },
  ]),
);

const zones = parseZones(zonesSource.text).map((zone) => {
  const server = zoneDataById.get(Number(zone.id));
  return {
    ...zone,
    name: zone.name.trim(),
    server: server
      ? {
          shortName: server.shortName,
          expMod: server.expMod,
          mode: server.mode,
          bounds: server.bounds,
          origin: server.origin,
          motd: server.motd,
          typeLabels: server.typeLabels,
        }
      : null,
  };
});
const zonesById = new Map(zones.map((zone) => [zone.id, zone]));
const serverZoneIds = parseZoneList(zoneListSource.text);
const playableZoneIds = serverZoneIds.filter(
  (id) => zonesById.has(id) && zoneDataById.has(Number(id)),
);
const playableZoneSet = new Set(playableZoneIds.map(Number));
const locations = parseLocations(locationsSource.text);
const items = parseIdNameTable(itemSource.text);
const mobs = parseIdNameTable(mobSource.text);
const skills = parseIdNameTable(skillSource.text);
const base = parseBaseIds(baseBuffer);
const baseIds = new Set(base.ids);
const itemsById = new Map(items.map((item) => [item.id, item]));
const mobsById = new Map(mobs.map((mob) => [mob.id, mob]));
const skillsById = new Map(skills.map((skill) => [skill.id, skill]));
const npcSayTextsById = parseKeyedTextTable(npcSaySource.text);
const mysqlContent = normalizeMysqlContent({
  tables: mysqlTables,
  playableZoneSet,
  zoneDataById,
  itemsById,
  mobsById,
  skillsById,
  stringNamesById,
  npcSayTextsById,
});
const positiveNpcSaySlots = mysqlContent.npcSayDefinitions.flatMap((npcSay) => (
  Object.values(npcSay.events)
    .flat()
    .filter((slot) => slot.probability > 0)
    .map((slot) => ({ sayId: npcSay.id, ...slot }))
));
const resolvedNpcSaySlots = positiveNpcSaySlots.filter(
  (slot) => typeof slot.text === 'string' && slot.text.trim().length > 0,
);
const npcSayTextAudit = {
  sourceEntries: npcSayTextsById.size,
  nonEmptySourceEntries: Array.from(npcSayTextsById.values())
    .filter((text) => text.length > 0)
    .length,
  referencedPositiveSlots: positiveNpcSaySlots.length,
  resolvedPositiveSlots: resolvedNpcSaySlots.length,
  missingPositiveLineIds: Array.from(new Set(
    positiveNpcSaySlots
      .filter((slot) => !(typeof slot.text === 'string' && slot.text.trim().length > 0))
      .map((slot) => slot.lineId),
  )),
};
const characterReference = parseCharacterReference(
  strdefSource.text,
  lookcodeSource.text,
  mysqlContent.enums.mob.race.slice(0, 8),
  mysqlContent.enums.mob.class.slice(0, 8),
);

const content = {
  schemaVersion: 6,
  source: {
    client: 'Gayax辉煌客户端/Resource GRS v0.1',
    server: 'Gayax辉煌服务端 zoned',
    mysql: 'Gayax辉煌服务端 MySQL 5.0.15 NewWorld MyISAM',
    encoding: 'GBK',
  },
  zones,
  playableZoneIds,
  locations,
  mysqlLocations: mysqlContent.mysqlLocations,
  items,
  mobs,
  skills,
  itemDefinitions: mysqlContent.itemDefinitions,
  mobDefinitions: mysqlContent.mobDefinitions,
  skillDefinitions: mysqlContent.skillDefinitions,
  npcSayDefinitions: mysqlContent.npcSayDefinitions,
  npcSayTextAudit,
  portals: mysqlContent.portals,
  spawnGroups: mysqlContent.spawnGroups,
  objectSpawns: mysqlContent.objectSpawns,
  goods: mysqlContent.goods,
  zoneData: [...zoneDataById.values()],
  enums: mysqlContent.enums,
  levelTables: {
    hp: parseNumericTsv(hpSource.text),
    mp: parseNumericTsv(mpSource.text),
    sp: parseNumericTsv(spSource.text),
    expGuideline: parseNumericTsv(expGuidelineSource.text, { allowMissingColumns: true }),
  },
  growthTables: {
    hpRegen: parseNumericTsv(hpRegenSource.text),
    mpRegen: parseNumericTsv(mpRegenSource.text),
    spRegen: parseNumericTsv(spRegenSource.text),
    warExp: parseNumericTsv(warExpSource.text),
    skillExp: parseNumericTsv(skillExpSource.text),
    skillPoint: parseNumericTsv(skillPointSource.text),
  },
  legacyProgressionTables: {
    levelDef: parseLegacyProgressionDump(
      levelDefSource.text,
      'level_def',
      ['level', 'point', 'sum'],
    ),
    warlevelDef: parseLegacyProgressionDump(
      warlevelDefSource.text,
      'warlevel_def',
      ['level', 'point', 'sum'],
    ),
    skillDef: parseLegacyProgressionDump(
      skillDefSource.text,
      'skill_def',
      ['level', 'point', 'sum'],
    ),
  },
  characterSchema: parseCharacterSchemaSummary(characterSchemaSource.text),
  characterReference,
  base: {
    recordCount: base.recordCount,
    headerBytes: base.headerBytes,
    recordStride: base.recordStride,
    idOffset: base.idOffset,
    dataEnd: base.dataEnd,
    trailingBytes: base.trailingBytes,
    itemIdOverlap: items.filter((item) => baseIds.has(item.id)).length,
    mobIdOverlap: mobs.filter((mob) => baseIds.has(mob.id)).length,
    ids: base.ids,
  },
};

fs.writeFileSync(outputPath, `${JSON.stringify(content)}\n`);

const manifest = {
  generatedAt: new Date().toISOString(),
  output: path.relative(projectRoot, outputPath).replaceAll('\\', '/'),
  outputSize: fs.statSync(outputPath).size,
  outputSha256: sha256(fs.readFileSync(outputPath)),
  counts: {
    zones: zones.length,
    playableZones: playableZoneIds.length,
    locations: locations.length,
    items: items.length,
    itemDefinitions: mysqlContent.itemDefinitions.length,
    mobs: mobs.length,
    mobDefinitions: mysqlContent.mobDefinitions.length,
    skills: skills.length,
    skillDefinitions: mysqlContent.skillDefinitions.length,
    npcSayDefinitions: mysqlContent.npcSayDefinitions.length,
    npcSayResolvedPositiveSlots: npcSayTextAudit.resolvedPositiveSlots,
    portals: mysqlContent.portals.length,
    playableSpawnGroups: mysqlContent.spawnGroups.length,
    playableNpcLinks: mysqlContent.playableNpcLinks,
    objectSpawns: mysqlContent.objectSpawns.length,
    goods: mysqlContent.goods.length,
    zoneData: zoneDataById.size,
    hpLevelRows: content.levelTables.hp.length,
    expRows: content.levelTables.expGuideline.length,
    warExpRows: content.growthTables.warExp.length,
    skillExpRows: content.growthTables.skillExp.length,
    skillPointRows: content.growthTables.skillPoint.length,
    levelDefRows: content.legacyProgressionTables.levelDef.length,
    warlevelDefRows: content.legacyProgressionTables.warlevelDef.length,
    skillDefRows: content.legacyProgressionTables.skillDef.length,
    characterSchemaTables: content.characterSchema.tableCount,
    baseRecords: base.recordCount,
    baseItemOverlap: content.base.itemIdOverlap,
    baseMobOverlap: content.base.mobIdOverlap,
  },
  npcSayText: npcSayTextAudit,
  inputs: {
    zones: { path: 'imports/gayax-client/lang/936/zones.txt', sha256: sha256(zonesSource.buffer) },
    locations: { path: 'imports/gayax-server/lang/936/location.txt', sha256: sha256(locationsSource.buffer) },
    zoneList: { path: 'imports/gayax-server/zone_list/test', sha256: sha256(zoneListSource.buffer) },
    stringItem: { path: 'imports/gayax-server/lang/936/string_item.txt', sha256: sha256(itemSource.buffer) },
    stringMob: { path: 'imports/gayax-server/lang/936/string_mob.txt', sha256: sha256(mobSource.buffer) },
    stringSkill: { path: 'imports/gayax-server/lang/936/string_skill.txt', sha256: sha256(skillSource.buffer) },
    stringName: { path: 'imports/gayax-server/lang/936/string_name.txt', sha256: sha256(stringNameSource.buffer) },
    stringNpcSay: {
      path: 'imports/gayax-server/lang/936/string_npcsay.txt',
      sha256: sha256(npcSaySource.buffer),
    },
    strdef: { path: 'imports/gayax-client/lang/936/strdef.txt', sha256: sha256(strdefSource.buffer) },
    lookcode: { path: 'imports/gayax-client/lang/936/lookcode.txt', sha256: sha256(lookcodeSource.buffer) },
    hp: { path: 'imports/gayax-server/hp.txt', sha256: sha256(hpSource.buffer) },
    mp: { path: 'imports/gayax-server/mp.txt', sha256: sha256(mpSource.buffer) },
    sp: { path: 'imports/gayax-server/sp.txt', sha256: sha256(spSource.buffer) },
    expGuideline: {
      path: 'imports/gayax-server/exp_guideline.txt',
      sha256: sha256(expGuidelineSource.buffer),
    },
    hpRegen: { path: 'imports/gayax-server/hp_regen.txt', sha256: sha256(hpRegenSource.buffer) },
    mpRegen: { path: 'imports/gayax-server/mp_regen.txt', sha256: sha256(mpRegenSource.buffer) },
    spRegen: { path: 'imports/gayax-server/sp_regen.txt', sha256: sha256(spRegenSource.buffer) },
    warExp: { path: 'imports/gayax-server/war_exp.txt', sha256: sha256(warExpSource.buffer) },
    skillExp: { path: 'imports/gayax-server/skill_exp.txt', sha256: sha256(skillExpSource.buffer) },
    skillPoint: { path: 'imports/gayax-server/skill_point.txt', sha256: sha256(skillPointSource.buffer) },
    levelDef: {
      path: 'imports/gayax-server/mysql/CharDev/level.sql',
      sha256: sha256(levelDefSource.buffer),
    },
    warlevelDef: {
      path: 'imports/gayax-server/mysql/CharDev/warlevel.sql',
      sha256: sha256(warlevelDefSource.buffer),
    },
    skillDef: {
      path: 'imports/gayax-server/mysql/CharDev/skill.sql',
      sha256: sha256(skillDefSource.buffer),
    },
    characterSchema: {
      path: 'imports/gayax-server/mysql/CharDev/CharDev.sql',
      sha256: sha256(characterSchemaSource.buffer),
    },
    baseDat: { path: 'imports/gayax-client/lang/936/dats/base.dat', sha256: sha256(baseBuffer) },
  },
};
for (const name of mysqlTableNames) {
  manifest.inputs[`mysql${name}`] = {
    frm: {
      path: `imports/gayax-server/mysql/NewWorld/${name}.frm`,
      sha256: sha256(fs.readFileSync(path.join(mysqlRoot, `${name}.frm`))),
    },
    myd: {
      path: `imports/gayax-server/mysql/NewWorld/${name}.MYD`,
      sha256: sha256(fs.readFileSync(path.join(mysqlRoot, `${name}.MYD`))),
    },
    recordLength: mysqlTables[name].recordLength,
    columns: mysqlTables[name].columns.length,
    rows: mysqlTables[name].rows.length,
  };
}
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  `已生成真实内容目录: ${playableZoneIds.length} 个可进入 Zone, ${locations.length} 个地点, ` +
    `${mysqlContent.itemDefinitions.length} 条 Item, ${mysqlContent.mobDefinitions.length} 条 Mob, ` +
    `${mysqlContent.skillDefinitions.length} 条 Skill, ${mysqlContent.npcSayDefinitions.length} 条 NPCSay, ` +
    `${npcSayTextAudit.resolvedPositiveSlots}/${npcSayTextAudit.referencedPositiveSlots} 个正概率台词槽位, ` +
    `${mysqlContent.spawnGroups.length} 个刷怪点, ${mysqlContent.playableNpcLinks} 条怪点关联, ` +
    `${skills.length} 个技能名, ` +
    `${base.recordCount} 条 base.dat 记录`,
);
console.log(
  `base.dat 与物品表重合计 ${content.base.itemIdOverlap} 条，与怪物表重合计 ${content.base.mobIdOverlap} 条`,
);

