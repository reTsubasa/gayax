import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');

export const GAYAX_CONTENT = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

const zoneById = new Map(GAYAX_CONTENT.zones.map((zone) => [zone.id, zone]));
const itemById = new Map(GAYAX_CONTENT.items.map((item) => [item.id, item]));
const mobById = new Map(GAYAX_CONTENT.mobs.map((mob) => [mob.id, mob]));
const skillById = new Map(GAYAX_CONTENT.skills.map((skill) => [skill.id, skill]));
const itemDefinitionById = new Map(
  GAYAX_CONTENT.itemDefinitions.map((item) => [item.id, item]),
);
const mobDefinitionById = new Map(
  GAYAX_CONTENT.mobDefinitions.map((mob) => [mob.id, mob]),
);
const skillDefinitionById = new Map(
  (GAYAX_CONTENT.skillDefinitions ?? []).map((skill) => [skill.id, skill]),
);
const npcSayById = new Map(
  (GAYAX_CONTENT.npcSayDefinitions ?? []).map((npcSay) => [npcSay.id, npcSay]),
);
const portalById = new Map(GAYAX_CONTENT.portals.map((portal) => [portal.id, portal]));
const spawnGroupById = new Map(
  GAYAX_CONTENT.spawnGroups.map((group) => [group.id, group]),
);
const zoneDataById = new Map(
  GAYAX_CONTENT.zoneData.map((zone) => [zone.zoneId, zone]),
);
const spawnGroupsByZone = new Map();
for (const group of GAYAX_CONTENT.spawnGroups) {
  const groups = spawnGroupsByZone.get(group.zoneId) ?? [];
  groups.push(group);
  spawnGroupsByZone.set(group.zoneId, groups);
}
const portalsByZone = new Map();
for (const portal of GAYAX_CONTENT.portals) {
  const portals = portalsByZone.get(portal.zoneId) ?? [];
  portals.push(portal);
  portalsByZone.set(portal.zoneId, portals);
}
const goodsByMerchant = new Map();
for (const goods of GAYAX_CONTENT.goods ?? []) {
  const entries = goodsByMerchant.get(goods.merchantId) ?? [];
  entries.push(goods);
  goodsByMerchant.set(goods.merchantId, entries);
}
const baseIds = new Set(GAYAX_CONTENT.base.ids);

export const GAYAX_ZONES = GAYAX_CONTENT.zones;
export const GAYAX_PLAYABLE_ZONE_IDS = GAYAX_CONTENT.playableZoneIds;
export const GAYAX_LOCATIONS = GAYAX_CONTENT.locations;
export const GAYAX_ITEMS = GAYAX_CONTENT.items;
export const GAYAX_MOBS = GAYAX_CONTENT.mobs;
export const GAYAX_SKILLS = GAYAX_CONTENT.skills;
export const GAYAX_ITEM_DEFINITIONS = GAYAX_CONTENT.itemDefinitions;
export const GAYAX_MOB_DEFINITIONS = GAYAX_CONTENT.mobDefinitions;
export const GAYAX_SKILL_DEFINITIONS = GAYAX_CONTENT.skillDefinitions ?? [];
export const GAYAX_NPC_SAY_DEFINITIONS = GAYAX_CONTENT.npcSayDefinitions ?? [];
export const GAYAX_GOODS = GAYAX_CONTENT.goods ?? [];
export const GAYAX_PORTALS = GAYAX_CONTENT.portals;
export const GAYAX_SPAWN_GROUPS = GAYAX_CONTENT.spawnGroups;
export const GAYAX_ZONE_DATA = GAYAX_CONTENT.zoneData;
export const GAYAX_FIELD_ENUMS = GAYAX_CONTENT.enums;
export const GAYAX_LEVEL_TABLES = GAYAX_CONTENT.levelTables;
export const GAYAX_GROWTH_TABLES = GAYAX_CONTENT.growthTables ?? {};
export const GAYAX_LEGACY_PROGRESSION_TABLES = GAYAX_CONTENT.legacyProgressionTables ?? {
  levelDef: [],
  warlevelDef: [],
  skillDef: [],
};
export const GAYAX_CHARACTER_SCHEMA = GAYAX_CONTENT.characterSchema ?? null;
export const GAYAX_CHARACTER_REFERENCE = GAYAX_CONTENT.characterReference ?? {
  races: [],
  classes: [],
  genderNames: [],
  sourceDescriptionOrder: { races: [], classes: [] },
};

export function getZone(zoneId) {
  return zoneById.get(String(zoneId)) ?? null;
}

export function getItem(itemId) {
  const id = Number(itemId);
  const nameEntry = itemById.get(id) ?? null;
  const definition = itemDefinitionById.get(id) ?? null;
  if (!nameEntry && !definition) {
    return null;
  }
  return {
    ...(nameEntry ?? {}),
    ...(definition ?? {}),
    id,
    name: nameEntry?.name ?? definition?.name ?? null,
  };
}

export function getMob(mobId) {
  const id = Number(mobId);
  const nameEntry = mobById.get(id) ?? null;
  const definition = mobDefinitionById.get(id) ?? null;
  if (!nameEntry && !definition) {
    return null;
  }
  return {
    ...(nameEntry ?? {}),
    ...(definition ?? {}),
    id,
    name: nameEntry?.name ?? definition?.name ?? null,
  };
}

export function getSkill(skillId) {
  const id = Number(skillId);
  const nameEntry = skillById.get(id) ?? null;
  const definition = skillDefinitionById.get(id) ?? null;
  if (!nameEntry && !definition) {
    return null;
  }
  return {
    ...(nameEntry ?? {}),
    ...(definition ?? {}),
    id,
    name: nameEntry?.name ?? definition?.name ?? null,
  };
}

export function getRace(selector) {
  const value = String(selector ?? '').trim().toLowerCase();
  return GAYAX_CHARACTER_REFERENCE.races.find((race) => (
    String(race.id) === value
    || String(race.key ?? '').toLowerCase() === value
    || String(race.name ?? '').toLowerCase() === value
  )) ?? null;
}

export function getClass(selector) {
  const value = String(selector ?? '').trim().toLowerCase();
  return GAYAX_CHARACTER_REFERENCE.classes.find((characterClass) => (
    String(characterClass.id) === value
    || String(characterClass.key ?? '').toLowerCase() === value
    || String(characterClass.name ?? '').toLowerCase() === value
  )) ?? null;
}

export function getNpcSay(sayId) {
  return npcSayById.get(Number(sayId)) ?? null;
}

export function getPortal(portalId) {
  return portalById.get(Number(portalId)) ?? null;
}

export function getSpawnGroup(spawnGroupId) {
  return spawnGroupById.get(Number(spawnGroupId)) ?? null;
}

export function getZoneData(zoneId) {
  return zoneDataById.get(Number(zoneId)) ?? null;
}

export function listPortals(zoneId) {
  return portalsByZone.get(Number(zoneId)) ?? [];
}

export function listGoodsByMerchant(merchantId) {
  const id = Number(merchantId);
  if (!Number.isSafeInteger(id)) {
    return [];
  }
  return (goodsByMerchant.get(id) ?? []).map((goods) => ({ ...goods }));
}

export function listSpawnGroups(zoneId, limit = Number.POSITIVE_INFINITY) {
  const groups = spawnGroupsByZone.get(Number(zoneId)) ?? [];
  return Number.isFinite(limit) ? groups.slice(0, Math.max(0, limit)) : groups;
}

export function getLevelRow(tableName, level) {
  const table = GAYAX_CONTENT.levelTables[tableName];
  if (!table) {
    return null;
  }
  return table.find((row) => row.level === Number(level)) ?? null;
}

export function getItemEquipmentSlots(itemOrId) {
  const item = typeof itemOrId === 'object' ? itemOrId : getItem(itemOrId);
  if (!item) {
    return [];
  }
  const mask = BigInt(item.equipmentSlotMask ?? 0);
  return GAYAX_CONTENT.enums.item.slot.filter(
    (_, index) => ((mask >> BigInt(index)) & 1n) === 1n,
  );
}

export function hasBaseRecord(id) {
  return baseIds.has(Number(id));
}

export function searchItems(query, limit = 20) {
  const needle = String(query ?? '').trim().toLowerCase();
  const matches = [];
  for (const item of GAYAX_CONTENT.items) {
    if (!needle || item.name.toLowerCase().includes(needle) || String(item.id).includes(needle)) {
      matches.push(item);
      if (matches.length >= limit) break;
    }
  }
  return matches;
}

export function contentSummary() {
  return {
    zones: GAYAX_CONTENT.zones.length,
    playableZones: GAYAX_CONTENT.playableZoneIds.length,
    locations: GAYAX_CONTENT.locations.length,
    items: GAYAX_CONTENT.items.length,
    itemDefinitions: GAYAX_CONTENT.itemDefinitions.length,
    mobs: GAYAX_CONTENT.mobs.length,
    mobDefinitions: GAYAX_CONTENT.mobDefinitions.length,
    skills: GAYAX_CONTENT.skills.length,
    skillDefinitions: GAYAX_SKILL_DEFINITIONS.length,
    npcSayDefinitions: GAYAX_NPC_SAY_DEFINITIONS.length,
    goods: GAYAX_GOODS.length,
    growthTables: Object.keys(GAYAX_GROWTH_TABLES).length,
    legacyProgressionTables: Object.fromEntries(
      Object.entries(GAYAX_LEGACY_PROGRESSION_TABLES).map(
        ([name, rows]) => [name, rows.length],
      ),
    ),
    characterSchemaTables: GAYAX_CHARACTER_SCHEMA?.tableCount ?? 0,
    portals: GAYAX_CONTENT.portals.length,
    spawnGroups: GAYAX_CONTENT.spawnGroups.length,
    baseRecords: GAYAX_CONTENT.base.recordCount,
    baseItemOverlap: GAYAX_CONTENT.base.itemIdOverlap,
    baseMobOverlap: GAYAX_CONTENT.base.mobIdOverlap,
  };
}

