import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CLASS_DEFINITIONS } from './character-init-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const COMBAT_ART_METADATA_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-combat-art.json',
);

export const ART_TIMING_TICK_MS = 100;
export const ART_HEARTBEAT_PULSE_MS = 500;
export const ART_HEARTBEAT_PULSE_TICKS = 5;
export const ART_BULLET_DISTANCE_FACTOR = 200;
export const DEFAULT_COMMON_ART_ID = 3001;

export const STAGE_DEFINITIONS = Object.freeze([
  Object.freeze({
    name: 'start',
    order: 0,
    animationField: 'startanimation',
    soundField: 'startsound',
  }),
  Object.freeze({
    name: 'charge',
    order: 1,
    animationField: 'chargeanimation',
    soundField: 'chargesound',
  }),
  Object.freeze({
    name: 'cast',
    order: 2,
    animationField: 'castanimation',
    soundField: 'castsound',
  }),
  Object.freeze({
    name: 'bullet',
    order: 3,
    animationField: null,
    soundField: null,
  }),
  Object.freeze({
    name: 'hit',
    order: 4,
    animationField: null,
    soundField: 'hitsound',
  }),
  Object.freeze({
    name: 'end',
    order: 5,
    animationField: 'endanimation',
    soundField: 'endsound',
  }),
]);

export const DEFAULT_CLASS_ART_MAPPINGS = Object.freeze(
  [
    [1, 19, 2011],
    [2, 56, 5521],
    [3, 18, 2511],
    [4, 34, 4111],
    [5, 26, 1011],
    [6, 20, 31],
  ].map(([classId, skillId, artId]) => {
    const characterClass = CLASS_DEFINITIONS.find(
      (candidate) => candidate.id === classId,
    );
    return Object.freeze({
      classId,
      classKey: characterClass?.key ?? null,
      skillId,
      artId,
    });
  }),
);

export const DEFAULT_COMMON_ART_MAPPING = Object.freeze({
  skillId: 41,
  artId: DEFAULT_COMMON_ART_ID,
});

export const COMBAT_ART_TIMING_EVIDENCE = Object.freeze({
  unit: 'ticks-of-100ms',
  tickMs: ART_TIMING_TICK_MS,
  heartbeat: {
    address: '0x080632b0',
    pulseMs: ART_HEARTBEAT_PULSE_MS,
    pulseTicks: ART_HEARTBEAT_PULSE_TICKS,
    order: ['perform_cast', 'perform_bullet', 'perform_recast'],
    note: 'perform_cast / perform_bullet / perform_recast 每 500ms 依次执行一次，每次推进 5 tick。',
  },
  casting: {
    address: '0x080a16c8',
    note: 'Art.castingtime 经 get_casting_adj 修正后按 5-tick 脉冲推进；目标为 0 时仍在首个 heartbeat 完成，因此请求相位给出 500ms 窗口。',
  },
  cooldown: {
    addresses: ['0x080a2dec', '0x080a2ef8', '0x080a3a14'],
    note: 'Art.downtime / recastingtime 沿用 100ms tick 单位；recast 在创建的同一 heartbeat 的 perform_recast 中先减 5。',
  },
  bullet: {
    addresses: ['0x08100a94', '0x08100d00'],
    formula: 'travelTicks = round(200 * distance / bulletspeed)',
    note: 'bullet 创建当次 heartbeat 在 perform_cast 后立即由 perform_bullet 推进 0→5，额外脉冲时间为 (ceil(travelTicks / 5) - 1) * 500ms。',
  },
  stageOrder: {
    status: 'mixed-client-event-and-server-pulse-with-ordered-fallback',
    selectorAddress: '0x004a1690',
    selectors: {
      start: 0,
      charge: 1,
      cast: 2,
      bullet: 3,
      hit: 4,
      end: 5,
    },
    clientEventAddresses: [
      '0x0046c4a0',
      '0x0042feb0',
      '0x0046d860',
      '0x004a0c70',
      '0x004a06e0',
      '0x0049f470',
    ],
    visualTiming: {
      addresses: ['0x004a06e0', '0x0049f470', '0x0049fb80'],
      note: 'Art visualstart 按 0.1s 乘算并加到事件基线时间；visualend 作为持续时间写入效果对象，elapsed > duration 时移除，不是 PNG 帧号或结束绝对时间。',
    },
    note: 'hit/bullet 的服务端 500ms 脉冲上界、客户端 visual start/duration 与 selector 已闭合；start/charge/end 的阶段事件基线仍显式保留 Web ordered fallback。',
  },
});

export const COMBAT_ART_SPELLBOOK_EVIDENCE = Object.freeze({
  defaultBook: {
    address: '0x08077340',
    note: 'set_default_spellbook：公共槽 3001，职业 1..6 的第二槽为 2011/5521/2511/4111/1011/31。',
  },
  startCast: {
    address: '0x080a4854',
    note: 'DoUpStartCast 校验 Art 存在、职业可用、已抄写且达到 minskillvalue；施法时不检查 maxskillvalue。',
  },
  scribeNew: {
    address: '0x0809cc38',
    note: 'player_scribe_new_art 按 SkillID、scribe_type=new 与 minskillvalue 匹配，并使用职业掩码写入首个空槽。',
  },
  scribeUpgrade: {
    address: '0x0809cd64',
    note: 'player_scribe_upgrade_art 按 SkillID、scribe_type=new/upgrade、maxskillvalue 与 upgrade_artid 替换现有 Art。',
  },
  skillPoint: {
    address: '0x080fe720',
    note: 'DoUpUseSkillPoint 升级后依次调用 spawn_scribe_new_art 与 spawn_scribe_upgrade_art。',
  },
  rebuild: {
    addresses: ['0x0809ce74', '0x0809d130'],
    note: 'adjust_player_spellbook_db / adjust_player_spellbook 保留 end Art，清空法术书并按技能 1..80、等级 0..已学等级重建。',
  },
});

const ENUM_FIELDS = Object.freeze([
  'aimtype',
  'selection',
  'hostile',
  'target',
  'vs_resist',
  'style',
  'scribe_type',
  'zonetype',
]);
const SET_FIELDS = Object.freeze(['class', 'national', 'req_item1', 'req_item2']);

let catalogCache = null;
const catalogIndexCache = new WeakMap();

function finiteInteger(value, fallback = null) {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) ? numeric : fallback;
}

function positiveInteger(value) {
  const numeric = finiteInteger(value, null);
  return numeric !== null && numeric > 0 ? numeric : null;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, Math.round(value)));
}

function enumLabel(columns, name, value) {
  if (!Number.isInteger(value) || value <= 0) return null;
  const column = columns?.find((candidate) => candidate.name === name);
  const labels = column?.intervalLabels ?? column?.enumLabels;
  return labels?.[value - 1] ?? null;
}

function setLabels(columns, name, mask) {
  const column = columns?.find((candidate) => candidate.name === name);
  const labels = column?.intervalLabels ?? column?.enumLabels;
  if (!labels) return [];
  const bits = BigInt(mask ?? 0);
  return labels.filter(
    (_, index) => ((bits >> BigInt(index)) & 1n) === 1n,
  );
}

function rowField(recordOrRow, name) {
  if (!recordOrRow || typeof recordOrRow !== 'object') return 0;
  if (recordOrRow.row && typeof recordOrRow.row === 'object') {
    return recordOrRow.row[name];
  }
  return recordOrRow[name];
}

function recordArtId(record) {
  return finiteInteger(record?.artId ?? record?.row?.ArtID, 0);
}

function recordRow(record) {
  return record?.row && typeof record.row === 'object' ? record.row : record;
}

export function buildArtStages(row) {
  if (finiteInteger(row?.ArtID, 0) === 0) return [];
  return STAGE_DEFINITIONS.map((definition) => {
    const visuals = [];
    for (let slot = 1; slot <= 4; slot += 1) {
      const visualId = finiteInteger(row[`${definition.name}visual${slot}`], 0);
      if (visualId <= 0) continue;
      visuals.push({
        slot,
        visualId,
        start: finiteInteger(row[`${definition.name}visualstart${slot}`], 0),
        end: finiteInteger(row[`${definition.name}visualend${slot}`], 0),
      });
    }
    return {
      name: definition.name,
      order: definition.order,
      animationId: definition.animationField
        ? finiteInteger(row[definition.animationField], 0)
        : 0,
      soundId: definition.soundField
        ? finiteInteger(row[definition.soundField], 0)
        : 0,
      visuals,
    };
  });
}

export function normalizeArtTableRow(row, columns) {
  const artId = finiteInteger(row.ArtID, 0);
  const rawClassMask = finiteInteger(row.class, 0);
  const runtimeClassMask = rawClassMask === 0x100 ? 0xff : rawClassMask;
  const placeholder = artId === 0;
  return {
    artId,
    placeholder,
    skillId: finiteInteger(row.SkillID, 0),
    baseSkillId: finiteInteger(row.Base_SkillID, 0),
    upgradeArtId: finiteInteger(row.upgrade_artid, 0),
    minSkillValue: finiteInteger(row.minskillvalue, 0),
    maxSkillValue: finiteInteger(row.maxskillvalue, 0),
    styleId: finiteInteger(row.style, 0),
    styleKey: enumLabel(columns, 'style', row.style),
    scribeTypeId: finiteInteger(row.scribe_type, 0),
    scribeTypeKey: enumLabel(columns, 'scribe_type', row.scribe_type),
    classMaskRaw: rawClassMask,
    classMaskRuntime: runtimeClassMask,
    classAll: rawClassMask === 0x100,
    classKeys: setLabels(columns, 'class', rawClassMask),
    hostileId: finiteInteger(row.hostile, 0),
    hostileKey: enumLabel(columns, 'hostile', row.hostile),
    selectionId: finiteInteger(row.selection, 0),
    selectionKey: enumLabel(columns, 'selection', row.selection),
    targetId: finiteInteger(row.target, 0),
    targetKey: enumLabel(columns, 'target', row.target),
    vsResistId: finiteInteger(row.vs_resist, 0),
    vsResistKey: enumLabel(columns, 'vs_resist', row.vs_resist),
    zoneTypeId: finiteInteger(row.zonetype, 0),
    zoneTypeKey: enumLabel(columns, 'zonetype', row.zonetype),
    nationalMask: finiteInteger(row.national, 0),
    nationalKeys: setLabels(columns, 'national', row.national),
    reqItem1Mask: finiteInteger(row.req_item1, 0),
    reqItem1Keys: setLabels(columns, 'req_item1', row.req_item1),
    reqItem2Mask: finiteInteger(row.req_item2, 0),
    reqItem2Keys: setLabels(columns, 'req_item2', row.req_item2),
    timingTicks: {
      casting: finiteInteger(row.castingtime, 0),
      recasting: finiteInteger(row.recastingtime, 0),
      min: finiteInteger(row.mintime, 0),
      max: finiteInteger(row.maxtime, 0),
      downtime: finiteInteger(row.downtime, 0),
    },
    animationIds: {
      start: finiteInteger(row.startanimation, 0),
      charge: finiteInteger(row.chargeanimation, 0),
      cast: finiteInteger(row.castanimation, 0),
      end: finiteInteger(row.endanimation, 0),
    },
    soundIds: {
      start: finiteInteger(row.startsound, 0),
      charge: finiteInteger(row.chargesound, 0),
      cast: finiteInteger(row.castsound, 0),
      hit: finiteInteger(row.hitsound, 0),
      end: finiteInteger(row.endsound, 0),
    },
    bulletSpeed: finiteInteger(row.bulletspeed, 0),
    range: finiteInteger(row.range, 0),
    nameId: finiteInteger(row.name, 0),
    description: typeof row.description === 'string' ? row.description : '',
    iconId: finiteInteger(row.iconid, 0),
  };
}

export function isArtUsableByClass(recordOrRow, classId) {
  const normalizedClassId = positiveInteger(classId);
  if (normalizedClassId === null || normalizedClassId > 8) return false;
  const rawMask = finiteInteger(
    rowField(recordOrRow, 'class') ?? recordOrRow?.classMaskRaw,
    0,
  );
  if (rawMask === 0x100) return true;
  return ((rawMask >> (normalizedClassId - 1)) & 1) === 1;
}

export function isArtLevelAllowed(
  recordOrRow,
  skillLevel,
  { enforceMaximum = true } = {},
) {
  const level = positiveInteger(skillLevel) ?? 1;
  const row = rowField(recordOrRow, 'minskillvalue') !== undefined
    ? recordOrRow?.row ?? recordOrRow
    : null;
  const normalized = recordOrRow?.normalized ?? recordOrRow;
  const minimum = finiteInteger(
    row ? row.minskillvalue : normalized?.minSkillValue,
    0,
  );
  const maximum = finiteInteger(
    row ? row.maxskillvalue : normalized?.maxSkillValue,
    0,
  );
  if (level < minimum) return false;
  if (enforceMaximum && maximum > 0 && level > maximum) return false;
  return true;
}

export function resolveDefaultArtId({ skillId, classId } = {}) {
  const normalizedSkillId = positiveInteger(skillId);
  const normalizedClassId = positiveInteger(classId);
  if (normalizedSkillId === null) return null;
  if (normalizedSkillId === DEFAULT_COMMON_ART_MAPPING.skillId) {
    return {
      artId: DEFAULT_COMMON_ART_MAPPING.artId,
      source: 'default-shared',
    };
  }
  const mapping = DEFAULT_CLASS_ART_MAPPINGS.find(
    (candidate) => (
      candidate.classId === normalizedClassId
      && candidate.skillId === normalizedSkillId
    ),
  );
  return mapping
    ? { artId: mapping.artId, source: 'default-class' }
    : null;
}

export function buildDefaultArtMappings(artRows = null) {
  const validate = (entry) => {
    if (!Array.isArray(artRows)) return entry;
    const row = artRows.find((candidate) => (
      finiteInteger(candidate?.ArtID ?? candidate?.artId, 0) === entry.artId
    ));
    if (!row) {
      throw new Error(`默认 Art ${entry.artId} 不在 Art 表中`);
    }
    const sourceRow = row.row ?? row;
    if (finiteInteger(sourceRow.SkillID ?? row.normalized?.skillId, 0) !== entry.skillId) {
      throw new Error(`默认 Art ${entry.artId} 与 Skill ${entry.skillId} 不匹配`);
    }
    if (entry.classId && !isArtUsableByClass(row, entry.classId)) {
      throw new Error(`默认 Art ${entry.artId} 不适用于职业 ${entry.classId}`);
    }
    return entry;
  };
  return {
    shared: [validate({ ...DEFAULT_COMMON_ART_MAPPING })],
    byClass: DEFAULT_CLASS_ART_MAPPINGS.map(validate),
  };
}

function spellbookArtIds(spellbook) {
  if (!spellbook || !Array.isArray(spellbook.slots)) return [];
  const artIds = [];
  for (const slot of spellbook.slots) {
    const candidates = Array.isArray(slot?.spellIds)
      ? slot.spellIds
      : Array.isArray(slot?.artIds)
        ? slot.artIds
        : [slot?.artId];
    for (const candidate of candidates) {
      const artId = positiveInteger(candidate);
      if (artId !== null) artIds.push(artId);
    }
  }
  return artIds;
}

function buildSpellbook(artIds, existingSpellbook = null) {
  return {
    ...(
      existingSpellbook
      && typeof existingSpellbook === 'object'
      && !Array.isArray(existingSpellbook)
        ? existingSpellbook
        : {}
    ),
    indexBase: 1,
    slots: artIds.map((artId, index) => ({
      slot: index + 1,
      spellIds: [artId],
    })),
  };
}

function resolveCatalog(catalog) {
  return catalog ?? loadCombatArtCatalog();
}

export function collectNewScribeArtIds({
  classId = null,
  skillId,
  skillLevel,
  catalog = null,
} = {}) {
  const normalizedClassId = positiveInteger(classId);
  const normalizedSkillId = positiveInteger(skillId);
  const normalizedSkillLevel = Math.max(0, finiteInteger(skillLevel, -1));
  if (normalizedSkillId === null || normalizedSkillLevel < 0) return [];
  const resolvedCatalog = resolveCatalog(catalog);
  if (!resolvedCatalog) return [];
  const records = indexCatalog(resolvedCatalog).bySkillId.get(normalizedSkillId) ?? [];
  return records
    .filter((record) => {
      const row = recordRow(record);
      return (
        finiteInteger(row.scribe_type, 0) === 2
        && finiteInteger(row.minskillvalue, -1) === normalizedSkillLevel
        && (
          normalizedClassId === null
          || isArtUsableByClass(record, normalizedClassId)
        )
      );
    })
    .map(recordArtId)
    .sort((left, right) => left - right);
}

export function upgradeScribedArtIds(
  artIds = [],
  {
    skillId,
    skillLevel,
    catalog = null,
  } = {},
) {
  const normalizedSkillId = positiveInteger(skillId);
  const normalizedSkillLevel = Math.max(0, finiteInteger(skillLevel, -1));
  if (normalizedSkillId === null || normalizedSkillLevel < 0) {
    return artIds.map(positiveInteger).filter((artId) => artId !== null);
  }
  const resolvedCatalog = resolveCatalog(catalog);
  if (!resolvedCatalog) {
    return artIds.map(positiveInteger).filter((artId) => artId !== null);
  }
  const byId = indexCatalog(resolvedCatalog).byId;
  return artIds
    .map(positiveInteger)
    .filter((artId) => artId !== null)
    .map((artId) => {
      const record = byId.get(artId);
      if (!record) return artId;
      const row = recordRow(record);
      const upgradeArtId = positiveInteger(row.upgrade_artid);
      if (
        finiteInteger(row.SkillID, 0) !== normalizedSkillId
        || upgradeArtId === null
        || ![2, 3].includes(finiteInteger(row.scribe_type, 0))
        || finiteInteger(row.maxskillvalue, -1) !== normalizedSkillLevel
      ) {
        return artId;
      }
      return upgradeArtId;
    });
}

export function advanceSpellbookForSkill({
  spellbook = null,
  classId = null,
  skillId,
  skillLevel,
  slotLimit = 250,
  catalog = null,
} = {}) {
  const resolvedCatalog = resolveCatalog(catalog);
  if (!resolvedCatalog) {
    return spellbook ?? buildSpellbook([]);
  }
  const safeLimit = Math.max(1, finiteInteger(slotLimit, 250));
  const artIds = spellbookArtIds(spellbook).slice(0, safeLimit);
  const existing = new Set(artIds);
  for (const artId of collectNewScribeArtIds({
    classId,
    skillId,
    skillLevel,
    catalog: resolvedCatalog,
  })) {
    if (artIds.length >= safeLimit) break;
    if (existing.has(artId)) continue;
    artIds.push(artId);
    existing.add(artId);
  }
  const upgraded = upgradeScribedArtIds(artIds, {
    skillId,
    skillLevel,
    catalog: resolvedCatalog,
  });
  return buildSpellbook(upgraded, spellbook);
}

export function rebuildSpellbookFromSkills({
  classId = null,
  learnedSkills = [],
  existingSpellbook = null,
  slotLimit = 250,
  catalog = null,
} = {}) {
  const resolvedCatalog = resolveCatalog(catalog);
  if (!resolvedCatalog) return existingSpellbook;
  const safeLimit = Math.max(1, finiteInteger(slotLimit, 250));
  const index = indexCatalog(resolvedCatalog);
  const learnedLevelById = new Map();
  for (const entry of Array.isArray(learnedSkills) ? learnedSkills : []) {
    const skillId = positiveInteger(
      typeof entry === 'object' ? entry?.skillId ?? entry?.id : entry,
    );
    const level = positiveInteger(
      typeof entry === 'object' ? entry?.level ?? 1 : 1,
    );
    if (skillId === null || skillId > 80 || level === null) continue;
    learnedLevelById.set(
      skillId,
      Math.max(learnedLevelById.get(skillId) ?? -1, Math.min(level, 100)),
    );
  }
  const preservedEndArtIds = spellbookArtIds(existingSpellbook).filter((artId) => {
    const record = index.byId.get(artId);
    return record && finiteInteger(rowField(record, 'scribe_type'), 0) === 4;
  });
  const artIds = [];
  for (let skillId = 1; skillId <= 80; skillId += 1) {
    const learnedLevel = learnedLevelById.get(skillId);
    if (learnedLevel === undefined) continue;
    for (let skillLevel = 0; skillLevel <= learnedLevel; skillLevel += 1) {
      for (const artId of collectNewScribeArtIds({
        classId,
        skillId,
        skillLevel,
        catalog: resolvedCatalog,
      })) {
        if (artIds.length >= safeLimit) break;
        artIds.push(artId);
      }
      const upgraded = upgradeScribedArtIds(artIds, {
        skillId,
        skillLevel,
        catalog: resolvedCatalog,
      });
      artIds.splice(0, artIds.length, ...upgraded.slice(0, safeLimit));
    }
  }
  for (const artId of [...preservedEndArtIds].reverse()) {
    if (artIds.length >= safeLimit) break;
    artIds.push(artId);
  }
  return buildSpellbook(artIds, existingSpellbook);
}

function indexCatalog(catalog) {
  if (!catalog || typeof catalog !== 'object') {
    return {
      byId: new Map(),
      bySkillId: new Map(),
      visualAssets: new Map(),
      soundAssets: new Map(),
    };
  }
  const cached = catalogIndexCache.get(catalog);
  if (cached) return cached;
  const bySkillId = new Map();
  for (const record of catalog.arts ?? []) {
    if (recordArtId(record) <= 0) continue;
    const skillId = finiteInteger(rowField(record, 'SkillID'), 0);
    if (skillId <= 0) continue;
    if (!bySkillId.has(skillId)) bySkillId.set(skillId, []);
    bySkillId.get(skillId).push(record);
  }
  const index = {
    byId: new Map(
      (catalog.arts ?? []).map((record) => [recordArtId(record), record]),
    ),
    bySkillId,
    visualAssets: new Map(
      (catalog.visualAssets ?? []).map((asset) => [asset.visualId, asset]),
    ),
    soundAssets: new Map(
      (catalog.sounds ?? []).map((asset) => [asset.soundId, asset]),
    ),
  };
  catalogIndexCache.set(catalog, index);
  return index;
}

export function loadCombatArtCatalog({
  metadataPath = COMBAT_ART_METADATA_PATH,
  reload = false,
} = {}) {
  const resolvedPath = path.resolve(metadataPath);
  if (!reload && catalogCache?.path === resolvedPath) {
    return catalogCache.value;
  }
  if (!fs.existsSync(resolvedPath)) {
    return null;
  }
  const value = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
  if (!value || typeof value !== 'object' || !Array.isArray(value.arts)) {
    throw new Error('gayax-combat-art.json 缺少 arts 表');
  }
  if (!reload) {
    catalogCache = { path: resolvedPath, value };
  }
  return value;
}

export function getCombatArtRecord(artId, { catalog = null } = {}) {
  const id = positiveInteger(artId);
  if (id === null) return null;
  const resolvedCatalog = catalog ?? loadCombatArtCatalog();
  if (!resolvedCatalog) return null;
  return indexCatalog(resolvedCatalog).byId.get(id) ?? null;
}

function normalizeRequest(request = {}, context = {}) {
  const source = { ...request, ...context };
  const rawArtId = source.artId ?? source.ArtID ?? null;
  const requestedArtId = rawArtId === null || rawArtId === ''
    ? null
    : positiveInteger(rawArtId);
  return {
    skillId: positiveInteger(source.skillId ?? source.SkillID),
    classId: positiveInteger(source.classId ?? source.class ?? source.classIdOrKey),
    skillLevel: positiveInteger(source.skillLevel ?? source.level) ?? 1,
    requestedArtId,
    hasExplicitArtId: rawArtId !== null && rawArtId !== '',
    learnedArtIds: Array.isArray(source.learnedArtIds)
      ? new Set(
          source.learnedArtIds
            .map((value) => positiveInteger(
              typeof value === 'object'
                ? value?.artId ?? value?.spellId ?? value?.id
                : value,
            ))
            .filter((value) => value !== null),
        )
      : null,
  };
}

function failedSelection(request, reason, extra = {}) {
  return {
    ok: false,
    resolved: false,
    artId: null,
    source: null,
    reason,
    requestedArtId: request.requestedArtId,
    skillId: request.skillId,
    classId: request.classId,
    skillLevel: request.skillLevel,
    record: null,
    candidates: [],
    ...extra,
  };
}

function validateArtForRequest(record, request, { enforceMaximumLevel = true } = {}) {
  if (!record || recordArtId(record) === 0) {
    return { ok: false, reason: 'art-not-found' };
  }
  const row = recordRow(record);
  const skillId = finiteInteger(row.SkillID, 0);
  if (request.skillId !== null && skillId !== request.skillId) {
    return { ok: false, reason: 'skill-mismatch' };
  }
  if (
    request.classId !== null
    && !isArtUsableByClass(record, request.classId)
  ) {
    return { ok: false, reason: 'class-incompatible' };
  }
  if (
    request.learnedArtIds
    && !request.learnedArtIds.has(recordArtId(record))
  ) {
    return { ok: false, reason: 'art-not-scribed' };
  }
  if (!isArtLevelAllowed(record, request.skillLevel, {
    enforceMaximum: enforceMaximumLevel,
  })) {
    return { ok: false, reason: 'level-incompatible' };
  }
  return { ok: true, reason: null };
}

export function resolveCombatArtSelection(
  request = {},
  { catalog = null } = {},
) {
  const normalized = normalizeRequest(request);
  if (normalized.skillId === null) {
    return failedSelection(normalized, 'invalid-skill-id');
  }
  if (
    normalized.classId !== null
    && (normalized.classId < 1 || normalized.classId > 8)
  ) {
    return failedSelection(normalized, 'invalid-class-id');
  }
  if (normalized.hasExplicitArtId && normalized.requestedArtId === null) {
    return failedSelection(normalized, 'invalid-art-id');
  }
  const resolvedCatalog = catalog ?? loadCombatArtCatalog();
  if (!resolvedCatalog) {
    return failedSelection(normalized, 'art-catalog-unavailable');
  }
  const index = indexCatalog(resolvedCatalog);

  if (normalized.hasExplicitArtId) {
    const record = index.byId.get(normalized.requestedArtId) ?? null;
    const validation = validateArtForRequest(record, normalized, {
      enforceMaximumLevel: false,
    });
    if (!validation.ok) {
      return failedSelection(normalized, validation.reason, {
        candidates: record ? [recordArtId(record)] : [],
      });
    }
    return {
      ok: true,
      resolved: true,
      artId: recordArtId(record),
      source: 'explicit',
      reason: null,
      requestedArtId: normalized.requestedArtId,
      skillId: normalized.skillId,
      classId: normalized.classId,
      skillLevel: normalized.skillLevel,
      record,
      candidates: [recordArtId(record)],
    };
  }

  const defaultMapping = resolveDefaultArtId(normalized);
  const defaultRecord = defaultMapping
    ? index.byId.get(defaultMapping.artId) ?? null
    : null;
  if (normalized.learnedArtIds) {
    const candidates = Array.from(normalized.learnedArtIds)
      .map((artId) => index.byId.get(artId) ?? null)
      .filter((record) => validateArtForRequest(
        record,
        normalized,
        { enforceMaximumLevel: false },
      ).ok);
    const candidateArtIds = candidates
      .map(recordArtId)
      .sort((left, right) => left - right);
    if (candidates.length === 0) {
      return failedSelection(normalized, 'art-not-scribed');
    }
    let lineageRecord = null;
    let lineageCandidate = defaultRecord;
    const seenLineage = new Set();
    while (
      lineageCandidate
      && !seenLineage.has(recordArtId(lineageCandidate))
    ) {
      seenLineage.add(recordArtId(lineageCandidate));
      if (
        normalized.learnedArtIds.has(recordArtId(lineageCandidate))
        && validateArtForRequest(
          lineageCandidate,
          normalized,
          { enforceMaximumLevel: false },
        ).ok
      ) {
        lineageRecord = lineageCandidate;
      }
      const row = recordRow(lineageCandidate);
      const upgradeArtId = positiveInteger(row.upgrade_artid);
      if (
        upgradeArtId === null
        || ![2, 3].includes(finiteInteger(row.scribe_type, 0))
        || normalized.skillLevel < finiteInteger(row.maxskillvalue, 0)
      ) {
        break;
      }
      lineageCandidate = index.byId.get(upgradeArtId) ?? null;
    }
    const highestMinimum = Math.max(
      ...candidates.map((record) => finiteInteger(
        rowField(record, 'minskillvalue'),
        0,
      )),
    );
    const progressed = candidates.filter((record) => (
      finiteInteger(rowField(record, 'minskillvalue'), 0) === highestMinimum
    ));
    const selected = lineageRecord
      ?? (progressed.length === 1
        ? progressed[0]
        : progressed.find((record) => (
            defaultRecord && recordArtId(record) === recordArtId(defaultRecord)
          )) ?? progressed[0]
        ?? null);
    if (selected) {
      const isDefault = defaultRecord
        && recordArtId(selected) === recordArtId(defaultRecord);
      return {
        ok: true,
        resolved: true,
        artId: recordArtId(selected),
        source: isDefault ? defaultMapping.source : 'spellbook',
        reason: null,
        requestedArtId: null,
        skillId: normalized.skillId,
        classId: normalized.classId,
        skillLevel: normalized.skillLevel,
        record: selected,
        candidates: candidateArtIds,
      };
    }
    return failedSelection(normalized, 'no-art-candidate');
  }
  if (defaultMapping) {
    const validation = validateArtForRequest(defaultRecord, {
      ...normalized,
      learnedArtIds: null,
    }, { enforceMaximumLevel: false });
    if (validation.ok) {
      return {
        ok: true,
        resolved: true,
        artId: recordArtId(defaultRecord),
        source: defaultMapping.source,
        reason: null,
        requestedArtId: null,
        skillId: normalized.skillId,
        classId: normalized.classId,
        skillLevel: normalized.skillLevel,
        record: defaultRecord,
        candidates: [recordArtId(defaultRecord)],
      };
    }
  }

  const candidates = (
    index.bySkillId.get(normalized.skillId) ?? []
  ).filter((record) => {
    const row = recordRow(record);
    return (
      recordArtId(record) > 0
      && finiteInteger(row.SkillID, 0) === normalized.skillId
      && finiteInteger(row.scribe_type, 0) === 2
      && finiteInteger(row.minskillvalue, -1) === normalized.skillLevel
      && (
        normalized.classId === null
        || isArtUsableByClass(record, normalized.classId)
      )
    );
  });
  const candidateArtIds = candidates.map(recordArtId).sort((left, right) => left - right);
  if (candidateArtIds.length === 1) {
    const record = candidates[0];
    return {
      ok: true,
      resolved: true,
      artId: candidateArtIds[0],
      source: 'unique-scribe',
      reason: null,
      requestedArtId: null,
      skillId: normalized.skillId,
      classId: normalized.classId,
      skillLevel: normalized.skillLevel,
      record,
      candidates: candidateArtIds,
    };
  }
  if (candidateArtIds.length > 1) {
    return failedSelection(normalized, 'ambiguous-scribe-candidates', {
      candidates: candidateArtIds,
    });
  }
  return failedSelection(normalized, 'no-art-candidate');
}

function nifDurationMs(asset) {
  const value = Number(asset?.nif?.durationMs);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function visualDuration(visual, asset, rawEnd) {
  const rawStartMs = Math.max(0, visual.start) * ART_TIMING_TICK_MS;
  const rawDurationMs = rawEnd > 0
    ? rawEnd * ART_TIMING_TICK_MS
    : null;
  const nifMs = nifDurationMs(asset);
  const frameCount = asset?.pngFrames?.length ?? 0;
  if (rawDurationMs && rawDurationMs > 0) {
    return {
      startMs: clamp(rawStartMs, 0, 30000),
      durationMs: clamp(rawDurationMs, 120, 30000),
      source: 'client-art-visual-duration-ticks',
    };
  }
  if (nifMs) {
    return {
      startMs: clamp(rawStartMs, 0, 30000),
      durationMs: clamp(nifMs, 120, 30000),
      source: 'nif-keyframe-duration',
    };
  }
  return {
    startMs: clamp(rawStartMs, 0, 30000),
    durationMs: clamp(Math.max(1, frameCount) * 120, 120, 30000),
    source: 'frame-count-fallback',
  };
}

function buildCastCompletionWindow(castingTicks) {
  const ticks = Math.max(0, finiteInteger(castingTicks, 0));
  const pulses = Math.max(1, Math.ceil(ticks / ART_HEARTBEAT_PULSE_TICKS));
  return {
    rawTicks: ticks,
    pulses,
    quantizedTicks: pulses * ART_HEARTBEAT_PULSE_TICKS,
    earliestMs: (pulses - 1) * ART_HEARTBEAT_PULSE_MS,
    latestMs: pulses * ART_HEARTBEAT_PULSE_MS,
    source: 'server-perform-cast-500ms-pulse-window',
  };
}

function buildRecastWindow(recastTicks) {
  const ticks = Math.max(0, finiteInteger(recastTicks, 0));
  const pulses = ticks > 0
    ? Math.ceil(ticks / ART_HEARTBEAT_PULSE_TICKS)
    : 0;
  const elapsedMs = pulses > 0
    ? (pulses - 1) * ART_HEARTBEAT_PULSE_MS
    : 0;
  return {
    rawTicks: ticks,
    pulses,
    quantizedTicks: pulses * ART_HEARTBEAT_PULSE_TICKS,
    earliestMs: elapsedMs,
    latestMs: elapsedMs,
    source: 'server-perform-recast-same-heartbeat',
  };
}

function resolveStageSchedule({
  stages,
  castingMs,
  hitWindow,
  durationsByStage,
  spansByStage,
}) {
  const present = new Set(stages.filter((stage) => (
    stage.animationId > 0
    || stage.soundId > 0
    || stage.visuals.length > 0
  )).map((stage) => stage.name));
  const stageSpan = (name, fallback = 300) => (
    spansByStage.get(name) ?? durationsByStage.get(name) ?? fallback
  );
  const startDelay = 0;
  const chargeDelay = present.has('charge')
    ? (
        present.has('start') && castingMs > 0
          ? clamp(Math.min(350, castingMs / 2), 0, 3000)
          : 0
      )
    : 0;
  const castDelay = present.has('cast') ? castingMs : 0;
  const bulletDelay = present.has('bullet') ? castingMs : 0;
  const hitDelay = hitWindow.latestMs;
  const hitDuration = stageSpan('hit', 450);
  const endDelay = present.has('end') ? hitDelay + hitDuration : 0;
  const delays = {
    start: startDelay,
    charge: chargeDelay,
    cast: castDelay,
    bullet: bulletDelay,
    hit: hitDelay,
    end: endDelay,
  };
  return {
    present,
    delays,
    hitAtMs: hitDelay,
    castEndMs: castingMs,
    totalMs: Math.max(
      hitDelay + hitDuration,
      ...stages.map((stage) => (
        delays[stage.name] + stageSpan(stage.name)
      )),
    ),
  };
}

function resolveStagePresentation(stage, context = {}) {
  const styleKey = context.styleKey ?? null;
  const effectKind = context.effectKind ?? null;
  const hostile = context.hostileKey === 'TRUE'
    || context.hostileId === 1;
  if (stage.name === 'bullet') {
    return { anchor: 'projectile', vfxType: 'projectile' };
  }
  if (stage.name === 'hit' || stage.name === 'end') {
    return {
      anchor: 'target',
      vfxType: effectKind === 'heal'
        ? 'heal-aura'
        : styleKey === 'melee'
          ? 'slash'
          : 'burst',
    };
  }
  if (styleKey === 'melee' && hostile) {
    return { anchor: 'target', vfxType: 'slash' };
  }
  if (effectKind === 'heal' && stage.name === 'cast') {
    return { anchor: 'target', vfxType: 'heal-aura' };
  }
  return { anchor: 'attacker', vfxType: 'burst' };
}

export function buildCombatArtPlan(
  request = {},
  {
    catalog = null,
    distance = null,
    effectKind = null,
  } = {},
) {
  const normalizedInput = normalizeRequest(request);
  const selection = request?.ok === true && request.record
    ? {
        ...request,
        skillId: normalizedInput.skillId ?? request.skillId,
        classId: normalizedInput.classId ?? request.classId,
        skillLevel: normalizedInput.skillLevel ?? request.skillLevel,
      }
    : resolveCombatArtSelection(request, { catalog });
  if (!selection.ok) {
    return {
      ok: false,
      schema: 1,
      source: 'gayax-combat-art',
      artId: null,
      unresolved: {
        reason: selection.reason,
        requestedArtId: selection.requestedArtId ?? null,
        skillId: selection.skillId ?? normalizedInput.skillId,
        classId: selection.classId ?? normalizedInput.classId,
        skillLevel: selection.skillLevel ?? normalizedInput.skillLevel,
        candidates: selection.candidates ?? [],
      },
    };
  }
  const resolvedCatalog = catalog ?? loadCombatArtCatalog();
  const assetIndex = indexCatalog(resolvedCatalog);
  const record = selection.record;
  const row = recordRow(record);
  const normalized = normalizeArtTableRow(row, resolvedCatalog.columns ?? []);
  const client = record.client ?? null;
  const rawStages = Array.isArray(record.stages) && record.stages.length > 0
    ? record.stages
    : buildArtStages(row);

  const castingTicks = finiteInteger(row.castingtime, 0);
  const recastTicks = finiteInteger(row.recastingtime, 0);
  const downtimeTicks = finiteInteger(row.downtime, 0);
  const minTimeTicks = finiteInteger(row.mintime, 0);
  const maxTimeTicks = finiteInteger(row.maxtime, 0);
  const castingMs = castingTicks * ART_TIMING_TICK_MS;
  const castCompletionWindow = buildCastCompletionWindow(castingTicks);
  const recastWindow = buildRecastWindow(recastTicks);
  const bulletSpeed = finiteInteger(row.bulletspeed, 0);
  const numericDistance = Number(distance);
  const safeDistance = Number.isFinite(numericDistance) && numericDistance >= 0
    ? numericDistance
    : null;
  const bulletTravelActive = bulletSpeed > 0 && safeDistance !== null;
  const travelTicks = (
    bulletTravelActive
  )
    ? Math.round(
        (ART_BULLET_DISTANCE_FACTOR * safeDistance) / bulletSpeed,
      )
    : 0;
  const travelPulses = travelTicks > 0
    ? Math.ceil(travelTicks / ART_HEARTBEAT_PULSE_TICKS)
    : 0;
  const travelPulseExtraMs = travelPulses > 0
    ? (travelPulses - 1) * ART_HEARTBEAT_PULSE_MS
    : 0;
  const travelMs = travelTicks * ART_TIMING_TICK_MS;
  const hitWindow = {
    earliestMs: castCompletionWindow.earliestMs + travelPulseExtraMs,
    latestMs: castCompletionWindow.latestMs + travelPulseExtraMs,
    pulseMs: ART_HEARTBEAT_PULSE_MS,
    source: 'server-500ms-heartbeat-window',
  };

  const durationsByStage = new Map();
  const spansByStage = new Map();
  const unresolved = [];
  const enrichedStages = rawStages.map((rawStage) => {
    const visuals = (rawStage.visuals ?? []).map((visual) => {
      const asset = assetIndex.visualAssets.get(visual.visualId) ?? null;
      const duration = visualDuration(visual, asset, visual.end);
      const assetResolved = asset?.status === 'resolved';
      if (!assetResolved) {
        unresolved.push({
          kind: 'visual-asset',
          stage: rawStage.name,
          slot: visual.slot,
          visualId: visual.visualId,
          reason: asset?.missingReason ?? 'visual-asset-missing',
        });
      }
      return {
        slot: visual.slot,
        visualId: visual.visualId,
        start: visual.start,
        end: visual.end,
        startMs: duration.startMs,
        endMs: duration.startMs + duration.durationMs,
        startEndSemantics:
          'raw-start-delay-and-raw-end-duration-not-png-frame-indices',
        startSource: 'client-art-visual-start-ticks',
        status: assetResolved ? 'resolved' : 'missing',
        durationMs: duration.durationMs,
        durationSource: duration.source,
        frameCount: asset?.pngFrames?.length ?? 0,
        frameDurationMs: assetResolved && asset.pngFrames.length > 1
          ? clamp(duration.durationMs / asset.pngFrames.length, 60, 500)
          : duration.durationMs,
        nifFileName: asset?.nif?.fileName ?? null,
        pngFrames: (asset?.pngFrames ?? []).map((frame) => frame.fileName),
      };
    });
    const soundAsset = rawStage.soundId > 0
      ? assetIndex.soundAssets.get(rawStage.soundId) ?? null
      : null;
    if (rawStage.soundId > 0 && soundAsset?.status !== 'resolved') {
      unresolved.push({
        kind: 'sound-asset',
        stage: rawStage.name,
        soundId: rawStage.soundId,
        reason: soundAsset?.missingReason ?? 'sound-asset-missing',
      });
    }
    const rawDuration = visuals.length > 0
      ? Math.max(...visuals.map((visual) => visual.durationMs))
      : (
          rawStage.name === 'bullet' && travelMs > 0
            ? clamp(travelMs, 120, 3000)
            : 300
        );
    const rawSpan = visuals.length > 0
      ? Math.max(...visuals.map((visual) => visual.startMs + visual.durationMs))
      : rawDuration;
    durationsByStage.set(rawStage.name, rawDuration);
    spansByStage.set(rawStage.name, rawSpan);
    return {
      name: rawStage.name,
      order: rawStage.order,
      animationId: finiteInteger(rawStage.animationId, 0),
      soundId: finiteInteger(rawStage.soundId, 0),
      sound: soundAsset?.status === 'resolved'
        ? {
            soundId: soundAsset.soundId,
            status: 'resolved',
            fileName: soundAsset.fileName,
            url: soundAsset.url,
            bytes: soundAsset.bytes,
            sha256: soundAsset.sha256,
          }
        : rawStage.soundId > 0
          ? {
              soundId: rawStage.soundId,
              status: soundAsset?.status ?? 'missing',
              reason: soundAsset?.missingReason ?? 'sound-asset-missing',
              fileName: null,
              url: null,
            }
          : null,
      visuals,
    };
  });

  const schedule = resolveStageSchedule({
    stages: enrichedStages,
    castingMs,
    hitWindow,
    durationsByStage,
    spansByStage,
  });
  const hostileKey = enumLabel(resolvedCatalog.columns ?? [], 'hostile', row.hostile)
    ?? normalized.hostileKey;
  const styleKey = enumLabel(resolvedCatalog.columns ?? [], 'style', row.style)
    ?? normalized.styleKey;
  const stages = enrichedStages.map((stage) => ({
    ...stage,
    delayMs: schedule.delays[stage.name],
    delaySource: stage.name === 'hit'
      ? 'server-500ms-pulse-upper-bound'
      : stage.name === 'bullet'
        ? schedule.present.has('bullet')
          ? 'server-cast-ticks-nominal-delay'
          : 'web-replica-empty-bullet-placeholder'
        : 'web-replica-ordered-fallback',
    durationMs: stage.name === 'bullet' && travelMs > 0
      ? clamp(travelMs, 120, 3000)
      : durationsByStage.get(stage.name) ?? 300,
    spanMs: spansByStage.get(stage.name) ?? durationsByStage.get(stage.name) ?? 300,
    ...resolveStagePresentation(stage, {
      styleKey,
      hostileKey,
      hostileId: row.hostile,
      effectKind,
    }),
  }));

  return {
    ok: true,
    schema: 1,
    source: 'gayax-combat-art',
    artId: selection.artId,
    skillId: selection.skillId,
    classId: selection.classId,
    skillLevel: selection.skillLevel,
    selectionSource: selection.source,
    name: client?.name ?? null,
    description: client?.descriptions?.[0] !== '0'
      ? client?.descriptions?.[0] ?? row.description ?? ''
      : row.description ?? '',
    styleId: normalized.styleId,
    styleKey,
    scribeTypeId: normalized.scribeTypeId,
    scribeTypeKey: normalized.scribeTypeKey,
    hostileId: normalized.hostileId,
    hostileKey,
    selectionId: normalized.selectionId,
    selectionKey: normalized.selectionKey,
    classMaskRaw: normalized.classMaskRaw,
    classMaskRuntime: normalized.classMaskRuntime,
    classAll: normalized.classAll,
    timing: {
      unit: '100ms',
      tickMs: ART_TIMING_TICK_MS,
      pulseMs: ART_HEARTBEAT_PULSE_MS,
      pulseTicks: ART_HEARTBEAT_PULSE_TICKS,
      rawTicks: {
        casting: castingTicks,
        recasting: recastTicks,
        downtime: downtimeTicks,
        min: minTimeTicks,
        max: maxTimeTicks,
      },
      castingMs,
      recastingMs: recastTicks * ART_TIMING_TICK_MS,
      downtimeMs: downtimeTicks * ART_TIMING_TICK_MS,
      minTimeMs: minTimeTicks * ART_TIMING_TICK_MS,
      maxTimeMs: maxTimeTicks * ART_TIMING_TICK_MS,
      castCompletionWindow,
      recastWindow,
      evidence: COMBAT_ART_TIMING_EVIDENCE,
    },
    travel: {
      distance: safeDistance,
      bulletSpeed,
      ticks: travelTicks,
      ms: travelMs,
      pulses: travelPulses,
      pulseExtraMs: travelPulseExtraMs,
      formula: 'round(200 * distance / bulletspeed) * 100ms',
      pulseFormula:
        '(ceil(travelTicks / 5) - 1) * 500ms additional heartbeat time',
      active: bulletTravelActive,
    },
    timeline: {
      castStartMs: 0,
      castEndMs: schedule.castEndMs,
      hitAtMs: schedule.hitAtMs,
      hitAtSemantics: 'latest-server-heartbeat-bound',
      hitAtSource: 'server-500ms-pulse-upper-bound',
      castCompletionWindow,
      hitWindow,
      totalMs: schedule.totalMs,
      stages: stages.map((stage) => ({
        name: stage.name,
        delayMs: stage.delayMs,
        durationMs: stage.durationMs,
        spanMs: stage.spanMs,
      })),
    },
    stages,
    unresolved,
    provenance: {
      confidence: 'A-table-server-pulse-and-client-visual-evidence-B-stage-order',
      table: 'Art.frm/Art.MYD + art.dat',
      defaultBookAddresses: ['0x08077340', '0x08077418'],
      selectionAddresses: [
        '0x080a4854',
        '0x0809dd58',
        '0x0809e574',
        '0x0809e638',
        '0x0809cc38',
        '0x0809cd64',
      ],
      timingEvidence: COMBAT_ART_TIMING_EVIDENCE,
      clientEventAddresses: [
        '0x0046c4a0',
        '0x0042feb0',
        '0x0046d860',
        '0x004a0c70',
        '0x004a06e0',
        '0x0049f470',
        '0x0049fb80',
      ],
      stageTiming:
        'mixed-client-event-and-server-pulse-with-ordered-fallback',
      stageOrderFallbackStages: ['start', 'charge', 'end'],
      startEndSemantics:
        'raw-start-delay-and-raw-end-duration-not-png-frame-indices',
      visualTiming: 'client-art-start-offset-plus-duration-ticks',
      visualMapping: 'visual-id-to-four-digit-magic-resource-stem',
    },
  };
}

export function summarizeCombatArtPlan(plan) {
  if (!plan || typeof plan !== 'object' || plan.ok !== true) return null;
  return {
    artId: plan.artId,
    skillId: plan.skillId,
    selectionSource: plan.selectionSource,
    name: plan.name,
    styleKey: plan.styleKey,
    hitAtMs: plan.timeline?.hitAtMs ?? 0,
    stageCount: plan.stages?.length ?? 0,
    resolvedVisualCount: (plan.stages ?? [])
      .flatMap((stage) => stage.visuals ?? [])
      .filter((visual) => visual.status === 'resolved')
      .length,
    resolvedSoundCount: (plan.stages ?? [])
      .filter((stage) => stage.sound?.status === 'resolved')
      .length,
  };
}

export function decodeCombatArtEnum(columns, fieldName, value) {
  if (!ENUM_FIELDS.includes(fieldName)) {
    throw new Error(`未知 Art 枚举字段: ${fieldName}`);
  }
  return enumLabel(columns, fieldName, value);
}

export function decodeCombatArtSet(columns, fieldName, value) {
  if (!SET_FIELDS.includes(fieldName)) {
    throw new Error(`未知 Art 集合字段: ${fieldName}`);
  }
  return setLabels(columns, fieldName, value);
}
