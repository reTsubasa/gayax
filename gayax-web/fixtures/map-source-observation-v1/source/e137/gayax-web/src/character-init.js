import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  computeResourcePool,
  resolveDefaultEquipment,
} from './character-init-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-character-init.json');

const EMPTY_ARCHIVE = {
  schema: 1,
  kind: 'gayax-character-init',
  evidence: { limitations: [] },
  format: {},
  reference: {
    realms: [],
    races: [],
    classes: [],
    genders: [],
    factionBlocks: { base: null, races: [], classes: [] },
    charBaseStatusEnumLabels: {},
    spellEnumLabels: {},
  },
  characterDefaults: {
    fields: {},
    createLocations: [],
    items: { base: [], byClass: {}, byRaceAndGender: {}, catalog: {} },
    skills: { byClass: {} },
    spellbook: { indexBase: 1, firstEntryId: null, byClass: {} },
    shortcut: { indexBase: 0, slotCount: 0, fixedSlots: [], byClass: {} },
  },
  computed: {
    resourcesByRaceAndClass: [],
    factionRelationsByRaceAndClass: [],
  },
  tables: {
    charBaseStatus: { rows: [] },
    factionGroup: { rows: [] },
    spell: { rows: [] },
    levelBases: { hp: [], mp: [], sp: [] },
    statBonus: [],
    skillBonus: [],
  },
};

export const GAYAX_CHARACTER_INIT = fs.existsSync(archivePath)
  ? JSON.parse(fs.readFileSync(archivePath, 'utf8'))
  : EMPTY_ARCHIVE;

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function indexBy(items, idField, keyField = null) {
  const byId = new Map(items.map((item) => [Number(item[idField]), item]));
  const byKey = keyField
    ? new Map(items.map((item) => [String(item[keyField]).toLowerCase(), item]))
    : new Map();
  return { byId, byKey };
}

const realmIndex = indexBy(GAYAX_CHARACTER_INIT.reference.realms, 'id', 'key');
const raceIndex = indexBy(GAYAX_CHARACTER_INIT.reference.races, 'id', 'key');
const classIndex = indexBy(GAYAX_CHARACTER_INIT.reference.classes, 'id', 'key');
const genderIndex = indexBy(GAYAX_CHARACTER_INIT.reference.genders, 'id', 'key');
const createLocationIndex = indexBy(
  GAYAX_CHARACTER_INIT.characterDefaults.createLocations,
  'id',
);
const factionIndex = indexBy(GAYAX_CHARACTER_INIT.tables.factionGroup.rows, 'id');
const spellIndex = indexBy(GAYAX_CHARACTER_INIT.tables.spell.rows, 'spellId');
const statBonusIndex = indexBy(GAYAX_CHARACTER_INIT.tables.statBonus, 'stat');
const skillBonusIndex = indexBy(GAYAX_CHARACTER_INIT.tables.skillBonus, 'skill');
const resourceIndex = new Map(
  GAYAX_CHARACTER_INIT.computed.resourcesByRaceAndClass.map((entry) => [
    `${entry.raceId}:${entry.classId}`,
    entry,
  ]),
);
const factionRelationIndex = new Map(
  GAYAX_CHARACTER_INIT.computed.factionRelationsByRaceAndClass.map((entry) => [
    `${entry.raceId}:${entry.classId}`,
    entry,
  ]),
);

function selectIndexed(index, selector) {
  if (selector === null || selector === undefined || selector === '') {
    return null;
  }
  if (typeof selector === 'string') {
    return index.byKey.get(selector.toLowerCase())
      ?? index.byId.get(Number(selector))
      ?? null;
  }
  return index.byId.get(Number(selector)) ?? null;
}

function requireIndexed(index, selector, label) {
  const item = selectIndexed(index, selector);
  if (!item) {
    throw new RangeError(`未知${label}: ${selector}`);
  }
  return item;
}

function publicRace(race) {
  if (!race) return null;
  return { ...clone(race), stats: clone(race.stats) };
}

function publicClass(characterClass) {
  if (!characterClass) return null;
  return {
    ...clone(characterClass),
    levelOneBase: clone(characterClass.levelOneBase),
  };
}

function requirePairClassEntry(table, classId, label) {
  const entry = table.byClass?.[String(classId)];
  if (!entry) {
    throw new RangeError(`${label} 缺少职业 ${classId}`);
  }
  return entry;
}

export function getCharacterInitSummary() {
  return clone({
    schema: GAYAX_CHARACTER_INIT.schema,
    kind: GAYAX_CHARACTER_INIT.kind,
    source: GAYAX_CHARACTER_INIT.source,
    evidence: GAYAX_CHARACTER_INIT.evidence,
    format: GAYAX_CHARACTER_INIT.format,
    counts: {
      realms: GAYAX_CHARACTER_INIT.reference.realms.length,
      races: GAYAX_CHARACTER_INIT.reference.races.length,
      classes: GAYAX_CHARACTER_INIT.reference.classes.length,
      genders: GAYAX_CHARACTER_INIT.reference.genders.length,
      createLocations: GAYAX_CHARACTER_INIT.characterDefaults.createLocations.length,
      defaultItemCatalog: Object.keys(
        GAYAX_CHARACTER_INIT.characterDefaults.items.catalog,
      ).length,
      resources: GAYAX_CHARACTER_INIT.computed.resourcesByRaceAndClass.length,
      factionRelations:
        GAYAX_CHARACTER_INIT.computed.factionRelationsByRaceAndClass.length,
      factionGroups: GAYAX_CHARACTER_INIT.tables.factionGroup.rows.length,
      spells: GAYAX_CHARACTER_INIT.tables.spell.rows.length,
      statBonusRows: GAYAX_CHARACTER_INIT.tables.statBonus.length,
      skillBonusRows: GAYAX_CHARACTER_INIT.tables.skillBonus.length,
    },
  });
}

export function listRealms() {
  return clone(GAYAX_CHARACTER_INIT.reference.realms);
}

export function getRealm(selector) {
  return clone(selectIndexed(realmIndex, selector));
}

export function listRaces() {
  return GAYAX_CHARACTER_INIT.reference.races.map(publicRace);
}

export function getRace(selector) {
  return publicRace(selectIndexed(raceIndex, selector));
}

export function listClasses() {
  return GAYAX_CHARACTER_INIT.reference.classes.map(publicClass);
}

export function getClass(selector) {
  return publicClass(selectIndexed(classIndex, selector));
}

export function listGenders() {
  return clone(GAYAX_CHARACTER_INIT.reference.genders);
}

export function getGender(selector) {
  return clone(selectIndexed(genderIndex, selector));
}

export function listCreateLocations() {
  return clone(GAYAX_CHARACTER_INIT.characterDefaults.createLocations);
}

export function getCreateLocation(selector) {
  return clone(selectIndexed(createLocationIndex, selector));
}

export function getDefaultSkillIds(classSelector) {
  const characterClass = selectIndexed(classIndex, classSelector);
  if (!characterClass) return null;
  const entry = GAYAX_CHARACTER_INIT.characterDefaults.skills.byClass[
    String(characterClass.id)
  ];
  return entry ? clone(entry) : null;
}

export function getDefaultSpellbook(classSelector) {
  const characterClass = selectIndexed(classIndex, classSelector);
  if (!characterClass) return null;
  const entry = requirePairClassEntry(
    GAYAX_CHARACTER_INIT.characterDefaults.spellbook,
    characterClass.id,
    'spellbook',
  );
  return {
    indexBase: GAYAX_CHARACTER_INIT.characterDefaults.spellbook.indexBase,
    classId: characterClass.id,
    classKey: characterClass.key,
    slots: clone(entry.slots),
  };
}

export function getDefaultShortcut(classSelector) {
  const characterClass = selectIndexed(classIndex, classSelector);
  if (!characterClass) return null;
  const shortcut = GAYAX_CHARACTER_INIT.characterDefaults.shortcut;
  const entry = requirePairClassEntry(shortcut, characterClass.id, 'shortcut');
  return {
    indexBase: shortcut.indexBase,
    slotCount: shortcut.slotCount,
    classId: characterClass.id,
    classKey: characterClass.key,
    fixedSlots: clone(shortcut.fixedSlots),
    slots: clone(entry),
  };
}

export function getDefaultItemCatalog(itemId) {
  const entry = GAYAX_CHARACTER_INIT.characterDefaults.items.catalog[String(Number(itemId))];
  return entry ? clone(entry) : null;
}

export function resolveDefaultItems(raceSelector, classSelector, genderSelector = 1) {
  const race = requireIndexed(raceIndex, raceSelector, '种族');
  const characterClass = requireIndexed(classIndex, classSelector, '职业');
  const gender = requireIndexed(genderIndex, genderSelector, '性别');
  return resolveDefaultEquipment(
    race.id,
    characterClass.id,
    gender.id,
    GAYAX_CHARACTER_INIT.characterDefaults.items.catalog,
  );
}

export function getInitialResourceDetails(raceSelector, classSelector) {
  const race = selectIndexed(raceIndex, raceSelector);
  const characterClass = selectIndexed(classIndex, classSelector);
  if (!race || !characterClass) return null;
  return clone(resourceIndex.get(`${race.id}:${characterClass.id}`) ?? null);
}

export function getInitialResources(raceSelector, classSelector) {
  const details = getInitialResourceDetails(raceSelector, classSelector);
  return details ? { ...details.values } : null;
}

export function getInitialFactionRelations(raceSelector, classSelector) {
  const race = selectIndexed(raceIndex, raceSelector);
  const characterClass = selectIndexed(classIndex, classSelector);
  if (!race || !characterClass) return null;
  const entry = factionRelationIndex.get(`${race.id}:${characterClass.id}`);
  return entry ? clone(entry.relations) : null;
}

export function listFactionGroups(limit = Number.POSITIVE_INFINITY) {
  const rows = GAYAX_CHARACTER_INIT.tables.factionGroup.rows;
  return clone(
    Number.isFinite(limit) ? rows.slice(0, Math.max(0, limit)) : rows,
  );
}

export function getFactionGroup(factionId) {
  return clone(selectIndexed(factionIndex, factionId));
}

export function listSpellDefinitions() {
  return clone(GAYAX_CHARACTER_INIT.tables.spell.rows);
}

export function getSpellDefinition(spellId) {
  return clone(selectIndexed(spellIndex, spellId));
}

export function getSpellBySourceNameId(nameId) {
  const row = GAYAX_CHARACTER_INIT.tables.spell.rows.find(
    (candidate) => candidate.nameId === Number(nameId),
  );
  return row ? clone(row) : null;
}

export function getStatBonusRow(stat) {
  return clone(selectIndexed(statBonusIndex, stat));
}

export function getSkillBonusRow(skill) {
  return clone(selectIndexed(skillBonusIndex, skill));
}

export function getLevelBaseRow(level, resourceType = 'hp') {
  const rows = GAYAX_CHARACTER_INIT.tables.levelBases[resourceType];
  const row = rows?.find((candidate) => candidate.level === Number(level));
  return row ? clone(row) : null;
}

const STAT_KEYS = Object.freeze(['STR', 'DEX', 'VIT', 'MET', 'CHA']);

export function normalizeStatAllocation(
  raceSelector,
  statAllocation,
  { required = false } = {},
) {
  const race = requireIndexed(raceIndex, raceSelector, '种族');
  if (statAllocation === undefined || statAllocation === null) {
    if (required) {
      throw new RangeError('必须提供五项初始属性分配');
    }
    return Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
  }
  if (
    typeof statAllocation !== 'object'
    || Array.isArray(statAllocation)
  ) {
    throw new RangeError('初始属性分配必须是属性和点数对象');
  }
  const keys = Object.keys(statAllocation);
  const unknown = keys.filter((key) => !STAT_KEYS.includes(key));
  if (unknown.length > 0) {
    throw new RangeError(`未知属性分配项: ${unknown.join(', ')}`);
  }
  const normalized = {};
  let total = 0;
  for (const key of STAT_KEYS) {
    const value = statAllocation[key] ?? 0;
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${key} 自由分配点必须是非负整数`);
    }
    normalized[key] = value;
    total += value;
  }
  if (total !== race.bonus) {
    throw new RangeError(
      `五维自由点总和必须等于 ${race.bonus}，当前为 ${total}`,
    );
  }
  return normalized;
}

export function getCharacterInitOverview({ view = 'full' } = {}) {
  const summary = getCharacterInitSummary();
  if (view === 'creation') {
    return {
      summary,
      reference: clone(GAYAX_CHARACTER_INIT.reference),
      characterDefaults: clone(GAYAX_CHARACTER_INIT.characterDefaults),
      computed: {
        resourcesByRaceAndClass: clone(
          GAYAX_CHARACTER_INIT.computed.resourcesByRaceAndClass,
        ),
      },
    };
  }
  if (view !== 'full') {
    throw new RangeError(`未知建角归档视图: ${view}`);
  }
  return {
    summary,
    ...clone(GAYAX_CHARACTER_INIT),
  };
}

export function buildCharacterInitialization({
  raceId,
  classId,
  gender = 1,
  statAllocation,
  requireAllocation = false,
} = {}) {
  const race = requireIndexed(raceIndex, raceId, '种族');
  const characterClass = requireIndexed(classIndex, classId, '职业');
  const genderDefinition = requireIndexed(genderIndex, gender, '性别');
  const allocation = normalizeStatAllocation(
    race.id,
    statAllocation,
    { required: requireAllocation },
  );
  const resourceDetails = resourceIndex.get(`${race.id}:${characterClass.id}`);
  if (!resourceDetails) {
    throw new RangeError(`缺少 ${race.id}:${characterClass.id} 的初始资源模板`);
  }
  const factionRelations = factionRelationIndex.get(`${race.id}:${characterClass.id}`);
  if (!factionRelations) {
    throw new RangeError(`缺少 ${race.id}:${characterClass.id} 的初始阵营关系`);
  }
  const fields = clone(GAYAX_CHARACTER_INIT.characterDefaults.fields);
  const loadout = resolveDefaultEquipment(
    race.id,
    characterClass.id,
    genderDefinition.id,
    GAYAX_CHARACTER_INIT.characterDefaults.items.catalog,
  );
  const finalStats = Object.fromEntries(
    STAT_KEYS.map((key) => [key, race.stats[key] + allocation[key]]),
  );
  const resourceComputation = computeResourcePool({
    level: 1,
    classId: characterClass.id,
    raceRow: finalStats,
    hpRows: GAYAX_CHARACTER_INIT.tables.levelBases.hp,
    mpRows: GAYAX_CHARACTER_INIT.tables.levelBases.mp,
    spRows: GAYAX_CHARACTER_INIT.tables.levelBases.sp,
    statBonusRows: GAYAX_CHARACTER_INIT.tables.statBonus,
    skillBonusRows: GAYAX_CHARACTER_INIT.tables.skillBonus,
  });
  return {
    raceId: race.id,
    classId: characterClass.id,
    genderId: genderDefinition.id,
    realmId: race.realmId,
    fields,
    race: publicRace(race),
    class: publicClass(characterClass),
    gender: clone(genderDefinition),
    baseStats: clone(race.stats),
    statAllocation: allocation,
    stats: finalStats,
    baseResources: clone(resourceDetails.values),
    resources: clone(resourceComputation.values),
    resourceFormula: clone(resourceComputation.factors),
    factionGroup: fields.faction_group,
    factionRelations: clone(factionRelations.relations),
    defaultItems: loadout.items,
    equipped: loadout.equipped,
    inventory: loadout.inventory,
    skillIds: getDefaultSkillIds(characterClass.id),
    spellbook: getDefaultSpellbook(characterClass.id),
    shortcut: getDefaultShortcut(characterClass.id),
    createLocations: listCreateLocations(),
  };
}
