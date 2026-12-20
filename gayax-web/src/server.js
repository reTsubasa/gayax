import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { WebSocketServer } from 'ws';

import {
  getClientGrassAtlasAsset,
  getClientTerrainSamples,
  listClientTerrain,
} from './client-terrain.js';
import { getClientMapAsset, getClientMapOverview } from './client-map.js';
import {
  getClientDetailAsset,
  getClientDetailOverview,
} from './client-detail.js';
import {
  getCharacterAssetAnimation,
  getCharacterAssetFaceTexture,
  getCharacterAssetManifest,
  getCharacterAssetModel,
  getCharacterAssetTexture,
} from './character-assets.js';
import {
  appearanceAssetSummary,
  getAppearanceAssetNif,
  getAppearanceAssetMeshPackage,
  getAppearanceAssetNifTexture,
  getAppearanceAssetTexture,
} from './appearance-assets.js';
import {
  getMagicAssetTexture,
  magicAssetSummary,
} from './magic-assets.js';
import {
  combatArtSummary,
  getCombatArtSound,
} from './combat-art-assets.js';
import {
  getUiIconAtlas,
  getUiIconManifest,
} from './ui-icons.js';
import {
  getVillagePropMeshPackage,
  getVillagePropTexture,
  villagePropAssetSummary,
} from './village-prop-assets.js';
import {
  environmentAssetManifestResponse,
  getEnvironmentMeshPackage,
  getEnvironmentTexture,
  getEnvironmentZoneLayout,
  getScatterZoneLayout,
  getVegetationZoneLayout,
} from './environment-assets.js';
import {
  ActiveInteriorScatterAssetIntegrityError,
  createActiveInteriorScatterAssetStore,
} from './active-interior-scatter-assets.js';
import {
  buildCharacterInitialization,
  getCharacterInitOverview,
} from './character-init.js';
import { deriveCharacterAppearance } from './character-appearance.js';
import { config as defaultConfig } from './config.js';
import { GameDatabase } from './db.js';
import { AppError } from './errors.js';
import {
  GAYAX_CHARACTER_REFERENCE,
  getItem,
  getItemEquipmentSlots,
  getMob,
  getNpcSay,
  getSkill,
  listPortals,
  listSpawnGroups,
} from './game-data.js';
import { GameHub } from './realtime.js';
import {
  getPortalAssetManifest,
  getPortalAssetModel,
  getPortalAssetTexture,
  PortalAssetIntegrityError,
} from './portal-assets.js';
import {
  etcZoneAssetSummary,
  getEtcZoneAuxiliaryNif,
  getEtcZoneNif,
  getEtcZoneRaw,
  getEtcZoneScene,
  getEtcZoneTexture,
} from './etc-zone-assets.js';
import {
  referenceOverview,
  searchEquipment,
  searchMobs,
  searchSkills,
} from './reference.js';
import {
  getStarterVillageForRealm,
  getStarterVillages,
  getTravelNeighbors,
  getTravelNode,
  getTravelOverview,
} from './travel-network.js';
import {
  getGameplayRules,
  getSkillRuntimeState,
  validateEquipItem,
} from './gameplay-engine.js';
import { buildInventoryUsePlan } from './item-use.js';
import { getReleaseInfo } from './release-info.js';
import {
  WORLDS,
  publicWorld,
  worldSummary,
} from './worlds.js';
import { getWaterAssetManifest } from './water-assets.js';
import { createWaterRuntimeWiring } from './water-runtime-wiring.js';
import {
  isZone299SceneManifestMissingError,
  loadZone299RuntimeScenes,
} from './zone299-scene-manifest.js';
import { publicTerrain } from './terrain.js';
import {
  buildTerrainPatch,
  terrainPatchRange,
} from './terrain-patches.js';

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.ico', 'image/x-icon'],
]);
const WATER_ASSET_ROUTE_PREFIX = '/api/water-assets';
const DEFAULT_WORLD_SPAWN_LIMIT = 100;
const MAX_WORLD_SPAWN_LIMIT = 500;
const FULL_SPAWN_LOAD_WORLD_ID = '299';
const MAX_FULL_SPAWN_LIMIT = 10_000;
let defaultWaterRuntimeWiring = null;

function selectWorldSpawnGroups(worldId, spawnLimit) {
  if (worldId === FULL_SPAWN_LOAD_WORLD_ID) {
    try {
      const loaded = loadZone299RuntimeScenes();
      const groups = loaded.manifest.spawns.groupIndex;
      const selected = groups.slice(0, spawnLimit);
      return {
        groups: selected,
        provenance: {
          authority: loaded.runtimeMetadata.authority,
          manifestPath: loaded.manifestDisplayPath,
          manifestSha256: loaded.manifestSha256,
          totalCount: groups.length,
          returnedCount: selected.length,
        },
      };
    } catch (error) {
      if (!isZone299SceneManifestMissingError(error)) throw error;
    }
  }
  return {
    groups: listSpawnGroups(worldId, spawnLimit),
    provenance: null,
  };
}

const CHARACTER_COLORS = new Set([
  '#65d6c4',
  '#7cb8ff',
  '#ff8f70',
  '#f3c969',
  '#c49bff',
  '#ff8fc7',
]);

const CLASS_DESCRIPTION_IDS = {
  knight: 'CHARMSG_KNIGHT',
  wizard: 'CHARMSG_WIZARD',
  templar: 'CHARMSG_TEMPLER',
  bard: 'CHARMSG_BARD',
  rogue: 'CHARMSG_LOG',
  warlock: 'CHARMSG_WOROCK',
  mystic: 'CHARMSG_MYTHICK',
  slaughter: 'CHARMSG_SEULERTHER',
};
const raceReferenceByKey = new Map(
  GAYAX_CHARACTER_REFERENCE.races.map((race) => [race.key, race]),
);
const classReferenceByKey = new Map(
  GAYAX_CHARACTER_REFERENCE.classes.map((characterClass) => [
    characterClass.key,
    characterClass,
  ]),
);
const raceDescriptionById = new Map(
  (GAYAX_CHARACTER_REFERENCE.sourceDescriptionOrder?.races ?? [])
    .map((entry) => [entry.identifier, entry.description]),
);
const classDescriptionById = new Map(
  (GAYAX_CHARACTER_REFERENCE.sourceDescriptionOrder?.classes ?? [])
    .map((entry) => [entry.identifier, entry.description]),
);

function sendJson(res, status, body, extraHeaders = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(data);
}

function sendCachedAsset(res, method, asset, cacheControl = 'public, max-age=3600') {
  res.writeHead(200, {
    'Content-Type': asset.contentType,
    'Content-Length': asset.bytes,
    'Cache-Control': cacheControl,
  });
  if (method === 'HEAD') {
    res.end();
  } else {
    createReadStream(asset.filePath).pipe(res);
  }
}

function sendWaterRuntimeResponse(res, method, response) {
  res.writeHead(response.status, response.headers);
  if (method === 'HEAD' || !response.body) {
    res.end();
  } else {
    res.end(response.body);
  }
}

function getDefaultWaterRuntimeWiring() {
  if (!defaultWaterRuntimeWiring) {
    defaultWaterRuntimeWiring = createWaterRuntimeWiring({
      metadata: getWaterAssetManifest(),
    });
  }
  return defaultWaterRuntimeWiring;
}

function readJson(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on('data', (chunk) => {
      if (failed) {
        return;
      }
      size += chunk.length;
      if (size > maxBytes) {
        failed = true;
        reject(new AppError(413, 'BODY_TOO_LARGE', '请求体过大'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (failed) {
        return;
      }
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new AppError(400, 'INVALID_JSON', '请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function normalizeAccountName(value) {
  return String(value ?? '').trim();
}

function validateRegistration(body) {
  const username = normalizeAccountName(body.username);
  const displayName = normalizeAccountName(body.displayName || username);
  const password = String(body.password ?? '');
  if (!/^[A-Za-z0-9_]{3,24}$/.test(username)) {
    throw new AppError(400, 'INVALID_USERNAME', '账号名需为 3-24 位字母、数字或下划线');
  }
  if (Array.from(displayName).length < 1 || Array.from(displayName).length > 24) {
    throw new AppError(400, 'INVALID_DISPLAY_NAME', '显示名称需为 1-24 个字符');
  }
  if (password.length < 8 || password.length > 128) {
    throw new AppError(400, 'INVALID_PASSWORD', '密码长度需为 8-128 个字符');
  }
  return { username, displayName, password };
}

function validateCharacterSelection(body) {
  let initialization;
  try {
    initialization = buildCharacterInitialization({
      raceId: body.raceId ?? body.race ?? 1,
      classId: body.classId ?? body.class ?? 1,
      gender: body.genderId ?? body.gender ?? 1,
      statAllocation: body.statAllocation,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new AppError(400, 'INVALID_CHARACTER_OPTIONS', error.message);
    }
    throw error;
  }
  for (const item of initialization.defaultItems) {
    if (!getItem(item.itemId)) {
      throw new AppError(
        500,
        'CHARACTER_INIT_ITEM_MISSING',
        '角色初始物品配置无效',
      );
    }
  }
  return initialization;
}

function validateCharacter(body) {
  const name = String(body.name ?? '').normalize('NFC').trim();
  const color = String(body.color ?? '').toLowerCase();
  const nameLength = Array.from(name).length;
  if (
    nameLength < 2 ||
    nameLength > 12 ||
    !/^[\p{L}\p{N}_·-]+$/u.test(name)
  ) {
    throw new AppError(400, 'INVALID_CHARACTER_NAME', '角色名需为 2-12 个文字字符');
  }
  if (!CHARACTER_COLORS.has(color)) {
    throw new AppError(400, 'INVALID_COLOR', '请选择预设角色颜色');
  }
  return { name, color, initialization: validateCharacterSelection(body) };
}

const CLIENT_POSITION_FIELDS = [
  'x',
  'y',
  'z',
  'spawn',
  'spawnX',
  'spawnY',
  'position',
  'coordinates',
];

function hasClientValue(body, field) {
  if (!Object.hasOwn(body, field)) return false;
  const value = body[field];
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

function resolveCharacterOrigin(initialization, body = {}) {
  const recommendedStarter = getStarterVillageForRealm(initialization.realmId);
  if (!recommendedStarter) {
    throw new AppError(
      500,
      'CHARACTER_ORIGIN_MISSING',
      '该种族推荐的新手村映射缺失',
    );
  }
  if (hasClientValue(body, 'worldId')) {
    throw new AppError(
      400,
      'WORLD_SELECTION_NOT_ALLOWED',
      '新角色只能从三国新手村中选择，不能直接指定世界地图',
    );
  }
  const forgedPositionField = CLIENT_POSITION_FIELDS.find((field) => (
    hasClientValue(body, field)
  ));
  if (forgedPositionField) {
    throw new AppError(
      400,
      'CLIENT_POSITION_NOT_ALLOWED',
      '新角色将自动出生在对应国家的新手村',
    );
  }
  if (
    body.starterVillageId === undefined
    || body.starterVillageId === null
  ) {
    return recommendedStarter;
  }
  const requestedVillageId = String(body.starterVillageId).trim();
  const selectedStarter = getStarterVillages().find(
    (village) => village.id === requestedVillageId,
  );
  if (!selectedStarter) {
    throw new AppError(
      400,
      'INVALID_STARTER_VILLAGE',
      '请选择图本萨、维奥瓦或兰蒂三个新手村之一',
    );
  }
  return selectedStarter;
}

function compactStarterVillage(starterVillage) {
  if (!starterVillage) return null;
  return {
    id: starterVillage.id,
    countryName: starterVillage.countryName,
    nationId: starterVillage.nationId,
    realmId: starterVillage.realmId,
    realmKey: starterVillage.realmKey,
    villageName: starterVillage.villageName,
    name: starterVillage.name,
    zoneId: starterVillage.zoneId,
    legacyZoneId: starterVillage.legacyZoneId,
    createLocationId: starterVillage.createLocationId,
    portalId: starterVillage.portalId,
    spawn: starterVillage.spawn,
    confidence: starterVillage.confidence,
  };
}

function characterOriginMetadata(starterVillage, initialization = null) {
  if (!starterVillage) return null;
  return {
    ...(initialization ? { raceRealmId: initialization.realmId } : {}),
    realmId: starterVillage.realmId,
    realmKey: starterVillage.realmKey,
    nationId: starterVillage.nationId,
    starterVillageId: starterVillage.id,
    starterVillage: compactStarterVillage(starterVillage),
  };
}

function withCharacterOrigin(initialization, starterVillage) {
  return {
    ...initialization,
    origin: characterOriginMetadata(starterVillage, initialization),
  };
}

function storedStarterVillage(character) {
  const storedOrigin = character?.initialState?.origin;
  const storedId = storedOrigin?.starterVillageId ?? storedOrigin?.id ?? null;
  const villages = getStarterVillages();
  return villages.find((village) => village.id === storedId)
    ?? villages.find((village) => village.zoneId === String(character.worldId))
    ?? null;
}

function displayRace(race, extra = {}) {
  const reference = raceReferenceByKey.get(race.key) ?? {};
  const starterVillage = getStarterVillageForRealm(race.realmId);
  return {
    ...extra,
    id: race.id,
    key: race.key,
    realmId: race.realmId,
    realmKey: race.realmKey,
    name: reference.name ?? race.key,
    description: raceDescriptionById.get(`CHARMSG_${race.key.toUpperCase()}`) ?? '',
    starterVillageId: starterVillage?.id ?? null,
    starterVillage: compactStarterVillage(starterVillage),
    appearance: {
      blocks: reference.appearanceBlocks ?? [],
      recordCount: reference.appearanceRecordCount ?? 0,
    },
  };
}

function displayClass(characterClass, extra = {}) {
  const reference = classReferenceByKey.get(characterClass.key) ?? {};
  return {
    ...extra,
    id: characterClass.id,
    key: characterClass.key,
    legacyKey: characterClass.legacyKey,
    name: reference.name ?? characterClass.key,
    lookcodeName: reference.lookcodeName ?? null,
    description: classDescriptionById.get(CLASS_DESCRIPTION_IDS[characterClass.key]) ?? '',
    appearance: {
      recordCount: reference.appearanceRecordCount ?? 0,
    },
    defaultSkillId: characterClass.defaultSkillId,
    spellbookSecondEntry: characterClass.spellbookSecondEntry,
    levelOneBase: characterClass.levelOneBase,
  };
}

function displayGender(gender) {
  const names = GAYAX_CHARACTER_REFERENCE.genderNames ?? [];
  return {
    ...gender,
    name: names[gender.id - 1] ?? gender.key,
  };
}

function storedStatAllocation(character) {
  const allocation = character.initialState?.statAllocation;
  if (!allocation || typeof allocation !== 'object') return undefined;
  return Object.values(allocation).some((value) => value !== 0)
    ? allocation
    : undefined;
}

function compactCharacterInitialization(character) {
  if (!character.initialState) {
    return null;
  }
  const stored = character.initialState ?? {};
  const initialization = buildCharacterInitialization({
    raceId: character.raceId,
    classId: character.classId,
    gender: character.genderId,
    statAllocation: storedStatAllocation(character),
  });
  const relations = initialization.factionRelations;
  return {
    race: displayRace(initialization.race),
    class: displayClass(initialization.class),
    gender: displayGender(initialization.gender),
    realmId: initialization.realmId,
    baseStats: initialization.baseStats,
    statAllocation: stored.statAllocation ?? initialization.statAllocation,
    stats: stored.stats ?? initialization.stats,
    resources: stored.resources ?? initialization.resources,
    baseResources: initialization.baseResources,
    resourceFormula: stored.resourceFormula ?? initialization.resourceFormula,
    skillIds: stored.skillIds ?? initialization.skillIds,
    spellbook: stored.spellbook ?? initialization.spellbook,
    shortcut: stored.shortcut ?? initialization.shortcut,
    factionGroup: stored.factionGroup ?? initialization.factionGroup,
    factionRelationSummary: {
      total: relations.length,
      positive: relations.filter((value) => value > 0).length,
      negative: relations.filter((value) => value < 0).length,
      maximum: Math.max(...relations),
      minimum: Math.min(...relations),
    },
  };
}

function serializeCharacter(character) {
  if (!character) return null;
  const initialization = compactCharacterInitialization(character);
  const starterVillage = initialization ? storedStarterVillage(character) : null;
  return {
    ...character,
    race: initialization?.race ?? null,
    class: initialization?.class ?? null,
    gender: initialization?.gender ?? null,
    initialization,
    origin: characterOriginMetadata(starterVillage, initialization),
  };
}

function previewAppearanceInventory(initialization) {
  return (initialization?.defaultItems ?? [])
    .filter((item) => item.equipped && item.slotName)
    .map((item) => ({
      item_key: String(item.itemId),
      equipped_slot: item.slotName,
      quantity: 1,
    }));
}

function characterPreviewAppearance(initialization) {
  return deriveCharacterAppearance({
    character: {
      raceId: initialization.raceId,
      classId: initialization.classId,
      genderId: initialization.genderId,
    },
    inventory: previewAppearanceInventory(initialization),
  });
}

function stageWorldForStarter(starterVillage, worlds) {
  const world = starterVillage ? worlds.get(starterVillage.zoneId) : null;
  if (!world) {
    throw new AppError(
      500,
      'CHARACTER_STAGE_WORLD_MISSING',
      '所选新手村的 3D 舞台数据缺失',
    );
  }
  return publicWorld(world);
}

function characterCreationOptions(inventorySlots = defaultConfig.inventorySlots) {
  const overview = getCharacterInitOverview({ view: 'creation' });
  return {
    inventorySlots,
    summary: overview.summary,
    races: overview.reference.races.map((race) => displayRace(race, {
      factionBlockId: race.factionBlockId,
      stats: race.stats,
      bonus: race.bonus,
    })),
    classes: overview.reference.classes.map((characterClass) => displayClass(
      characterClass,
      { factionBlockId: characterClass.factionBlockId },
    )),
    genders: overview.reference.genders.map(displayGender),
    resources: overview.computed.resourcesByRaceAndClass,
    createLocations: overview.characterDefaults.createLocations,
    starterVillages: getStarterVillages(),
    travel: getTravelOverview(),
    gameplayRules: getGameplayRules(),
    fields: overview.characterDefaults.fields,
    skills: overview.characterDefaults.skills,
    spellbook: overview.characterDefaults.spellbook,
    shortcut: overview.characterDefaults.shortcut,
    defaultItems: overview.characterDefaults.items,
  };
}

function parseCatalogQuery(url, { maxLimit = 100 } = {}) {
  const rawLimit = url.searchParams.get('limit');
  const rawOffset = url.searchParams.get('offset');
  const query = url.searchParams.get('query') ?? url.searchParams.get('q') ?? '';
  const limit = rawLimit === null ? 20 : Number(rawLimit);
  const offset = rawOffset === null ? 0 : Number(rawOffset);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > maxLimit) {
    throw new AppError(400, 'INVALID_LIMIT', `目录分页数量需为 1-${maxLimit}`);
  }
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100_000) {
    throw new AppError(400, 'INVALID_OFFSET', '目录分页偏移无效');
  }
  if (Array.from(query).length > 80) {
    throw new AppError(400, 'INVALID_QUERY', '搜索词不能超过 80 个字符');
  }
  return { limit, offset, query };
}

function extractBearer(req) {
  const value = req.headers.authorization || '';
  return value.startsWith('Bearer ') ? value.slice(7).trim() : null;
}

function contentType(filePath) {
  return MIME_TYPES.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream';
}

export function createApplication(overrides = {}) {
  const settings = {
    ...defaultConfig,
    ...overrides,
  };
  const logger = settings.logger || console;
  const database = new GameDatabase(settings.dbPath);
  const worlds = settings.worlds || WORLDS;
  const portalAssetOptions = settings.portalAssetOptions || {};
  const activeInteriorScatterAssets =
    settings.activeInteriorScatterAssetStore
    || createActiveInteriorScatterAssetStore(
      settings.activeInteriorScatterAssetOptions || {},
    );
  const waterRuntime =
    settings.waterRuntime || getDefaultWaterRuntimeWiring();
  const hub = new GameHub(database, {
    logger,
    worlds,
    now: settings.now,
    monotonicNow: settings.monotonicNow,
    random: settings.random,
    mobRandom: settings.mobRandom,
    config: settings,
  });
  hub.start();

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: settings.maxMessageBytes,
  });
  wss.on('connection', (ws) => hub.connect(ws));

  async function authenticate(req) {
    const token = extractBearer(req);
    const session = database.getSession(token);
    if (!session) {
      throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
    }
    return { ...session, token };
  }

  function requireOwnedCharacter(userId, characterId) {
    const id = Number(characterId);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new AppError(400, 'INVALID_CHARACTER', '角色编号无效');
    }
    const character = database
      .listCharacters(userId)
      .find((item) => item.id === id);
    if (!character) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
    }
    return character;
  }

  function serializeInventory(characterId) {
    return database.getInventory(characterId).map((row) => {
      const itemId = Number(row.item_key);
      const item = Number.isSafeInteger(itemId) ? getItem(itemId) : null;
      return {
        id: row.id,
        characterId: row.character_id,
        itemKey: row.item_key,
        itemId: Number.isSafeInteger(itemId) ? itemId : null,
        quantity: row.quantity,
        slot: row.slot,
        equippedSlot: row.equipped_slot,
        instanceColor: Number.isInteger(row.instance_color)
          ? row.instance_color
          : 0,
        acquiredAt: row.acquired_at,
        updatedAt: row.updated_at,
        usable: item
          ? buildInventoryUsePlan({ itemId, item }).ok
          : false,
        item,
      };
    });
  }

  async function handleApi(req, res, url) {
    const route = url.pathname;
    const method = req.method || 'GET';
    const rawRequestUrl = req.url || url.pathname;
    const rawWaterPath = rawRequestUrl.split(/[?#]/u, 1)[0];
    const isWaterRuntimeRequest =
      rawWaterPath === WATER_ASSET_ROUTE_PREFIX
      || rawWaterPath.startsWith(`${WATER_ASSET_ROUTE_PREFIX}/`)
      || /^https?:\/\/[^/?#]*\/api\/water-assets(?:[/?#]|$)/iu.test(
        rawRequestUrl,
      );
    if (isWaterRuntimeRequest) {
      const response = waterRuntime.handleRequest({
        method,
        url: rawRequestUrl,
      });
      sendWaterRuntimeResponse(res, method, response);
      return;
    }

    const atlasAssetMatch = /^\/api\/client-terrain\/assets\/([a-z0-9_]+)\.png$/.exec(route);
    if (atlasAssetMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getClientGrassAtlasAsset(atlasAssetMatch[1]);
      if (!asset) {
        throw new AppError(404, 'TERRAIN_ASSET_NOT_FOUND', '地形图集资源不存在');
      }
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const mapAssetMatch = /^\/api\/client-map\/assets\/(base\d{3}\.(?:png|dds))$/.exec(route);
    if (mapAssetMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getClientMapAsset(mapAssetMatch[1]);
      if (!asset) {
        throw new AppError(404, 'MAP_ASSET_NOT_FOUND', '地图资源暂时无法读取');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const detailAssetMatch =
      /^\/api\/client-detail\/assets\/(detail|decal|lg)\/([a-z0-9_]+)\.dds$/.exec(route);
    if (detailAssetMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getClientDetailAsset(
        detailAssetMatch[1],
        detailAssetMatch[2],
      );
      if (!asset) {
        throw new AppError(404, 'DETAIL_ASSET_NOT_FOUND', '地表细节暂时无法读取');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/ui-icons/manifest'
    ) {
      const body = JSON.stringify(getUiIconManifest());
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const uiIconAtlasMatch =
      /^\/api\/ui-icons\/atlases\/([A-Za-z0-9_.-]+)$/.exec(route);
    if (uiIconAtlasMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getUiIconAtlas(uiIconAtlasMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'UI_ICON_ATLAS_NOT_FOUND',
          '图标资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/portal-assets/manifest'
    ) {
      const body = JSON.stringify(getPortalAssetManifest(portalAssetOptions));
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const portalModelMatch =
      /^\/api\/portal-assets\/meshes\/(es_portal|ge_portal|portal_1)\.json$/i.exec(
        route,
      );
    if (portalModelMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getPortalAssetModel(
        portalModelMatch[1],
        portalAssetOptions,
      );
      if (!asset) {
        throw new AppError(404, 'PORTAL_MODEL_NOT_FOUND', '传送门模型资源不存在');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const portalTextureMatch =
      /^\/api\/portal-assets\/textures\/((?:(?:es|ge)_portal_0[01]|portal_1_00)\.png)$/i.exec(
        route,
      );
    if (portalTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getPortalAssetTexture(
        portalTextureMatch[1],
        portalAssetOptions,
      );
      if (!asset) {
        throw new AppError(404, 'PORTAL_TEXTURE_NOT_FOUND', '传送门贴图资源不存在');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/etc-zone-assets/manifest'
    ) {
      const body = JSON.stringify(etcZoneAssetSummary());
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const etcZoneSceneMatch =
      /^\/api\/etc-zone-assets\/zones\/(z\d{3})\.json$/i.exec(route);
    if (etcZoneSceneMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEtcZoneScene(etcZoneSceneMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ETC_ZONE_SCENE_NOT_FOUND',
          '室内场景模型资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const etcZoneTextureMatch =
      /^\/api\/etc-zone-assets\/textures\/(z\d{3}_\d{2}\.png)$/i.exec(route);
    if (etcZoneTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEtcZoneTexture(etcZoneTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ETC_ZONE_TEXTURE_NOT_FOUND',
          '室内场景贴图资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const etcZoneNifMatch =
      /^\/api\/etc-zone-assets\/nifs\/(z\d{3})\.nif$/i.exec(route);
    if (etcZoneNifMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEtcZoneNif(etcZoneNifMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ETC_ZONE_NIF_NOT_FOUND',
          '室内场景 NIF 源文件不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const etcZoneAuxiliaryNifMatch =
      /^\/api\/etc-zone-assets\/auxiliary-nifs\/(v(?:220|520)\.nif)$/i.exec(route);
    if (etcZoneAuxiliaryNifMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEtcZoneAuxiliaryNif(etcZoneAuxiliaryNifMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ETC_ZONE_AUXILIARY_NIF_NOT_FOUND',
          '室内场景辅助 NIF 不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const etcZoneRawMatch =
      /^\/api\/etc-zone-assets\/raw\/(v\d+s?\.raw)$/i.exec(route);
    if (etcZoneRawMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEtcZoneRaw(etcZoneRawMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ETC_ZONE_RAW_NOT_FOUND',
          '室内场景 RAW 高度资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/character-assets/manifest'
    ) {
      const body = JSON.stringify(getCharacterAssetManifest());
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/appearance-assets/manifest'
    ) {
      const body = JSON.stringify(appearanceAssetSummary());
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/magic-assets/manifest'
    ) {
      const body = JSON.stringify(magicAssetSummary());
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const magicTextureMatch =
      /^\/api\/magic-assets\/textures\/([a-z0-9]+_\d{2}\.png)$/i.exec(route);
    if (magicTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getMagicAssetTexture(magicTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'MAGIC_TEXTURE_NOT_FOUND',
          '魔法特效贴图不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/combat-art/manifest'
    ) {
      const body = JSON.stringify(combatArtSummary());
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const combatArtSoundMatch =
      /^\/api\/combat-art\/sounds\/([A-Za-z0-9_]+\.wav)$/i.exec(route);
    if (combatArtSoundMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getCombatArtSound(combatArtSoundMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'COMBAT_ART_SOUND_NOT_FOUND',
          'Art 音效资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/village-prop-assets/manifest'
    ) {
      const body = JSON.stringify(villagePropAssetSummary());
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const villagePropMeshMatch =
      /^\/api\/village-prop-assets\/meshes\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/i.exec(route);
    if (villagePropMeshMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getVillagePropMeshPackage(villagePropMeshMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'VILLAGE_PROP_MESH_NOT_FOUND',
          '三村陈设模型不存在',
        );
      }
      const body = JSON.stringify(asset);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const villagePropTextureMatch =
      /^\/api\/village-prop-assets\/textures\/([a-z0-9][a-z0-9_.-]*\.png)$/i.exec(route);
    if (villagePropTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getVillagePropTexture(villagePropTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'VILLAGE_PROP_TEXTURE_NOT_FOUND',
          '三村陈设贴图不存在',
        );
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/environment-assets/manifest'
    ) {
      const { body, bytes } = environmentAssetManifestResponse();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const environmentLayoutMatch =
      /^\/api\/environment-assets\/layouts\/([a-z0-9-]+)\.json$/i.exec(route);
    if (environmentLayoutMatch && (method === 'GET' || method === 'HEAD')) {
      const layout = getEnvironmentZoneLayout(environmentLayoutMatch[1]);
      if (!layout) {
        throw new AppError(
          404,
          'ENVIRONMENT_LAYOUT_NOT_FOUND',
          '环境区域布局不存在',
        );
      }
      const body = JSON.stringify(layout);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const vegetationLayoutMatch =
      /^\/api\/environment-assets\/vegetation-layouts\/([a-z0-9-]+)\.json$/i.exec(route);
    if (vegetationLayoutMatch && (method === 'GET' || method === 'HEAD')) {
      const layout = getVegetationZoneLayout(vegetationLayoutMatch[1]);
      if (!layout) {
        throw new AppError(
          404,
          'VEGETATION_LAYOUT_NOT_FOUND',
          '植被区域布局不存在',
        );
      }
      const body = JSON.stringify(layout);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const scatterLayoutMatch =
      /^\/api\/environment-assets\/scatter-layouts\/([a-z0-9-]+)\.json$/i.exec(route);
    if (scatterLayoutMatch && (method === 'GET' || method === 'HEAD')) {
      const layout = getScatterZoneLayout(scatterLayoutMatch[1]);
      if (!layout) {
        throw new AppError(
          404,
          'SCATTER_LAYOUT_NOT_FOUND',
          '散布物区域布局不存在',
        );
      }
      const body = JSON.stringify(layout);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const environmentMeshMatch =
      /^\/api\/environment-assets\/meshes\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/i.exec(route);
    if (environmentMeshMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEnvironmentMeshPackage(environmentMeshMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ENVIRONMENT_MESH_NOT_FOUND',
          '环境模型资产不存在',
        );
      }
      const body = JSON.stringify(asset);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const environmentTextureMatch =
      /^\/api\/environment-assets\/textures\/([a-z0-9][a-z0-9_.-]*\.png)$/i.exec(route);
    if (environmentTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getEnvironmentTexture(environmentTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'ENVIRONMENT_TEXTURE_NOT_FOUND',
          '环境贴图资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    if (
      (method === 'GET' || method === 'HEAD')
      && route === '/api/active-interior-scatter-assets/manifest'
    ) {
      const { body, bytes } = activeInteriorScatterAssets.getManifestResponse();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const activeInteriorLayoutMatch =
      /^\/api\/active-interior-scatter-assets\/layouts\/([a-z0-9-]+)\.json$/i.exec(route);
    if (activeInteriorLayoutMatch && (method === 'GET' || method === 'HEAD')) {
      const layout = activeInteriorScatterAssets.getHostZoneLayout(
        activeInteriorLayoutMatch[1],
      );
      if (!layout) {
        throw new AppError(
          404,
          'ACTIVE_INTERIOR_SCATTER_LAYOUT_NOT_FOUND',
          '活跃内区散布布局不存在',
        );
      }
      const body = JSON.stringify(layout);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=300',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const activeInteriorMeshMatch =
      /^\/api\/active-interior-scatter-assets\/meshes\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/i.exec(route);
    if (activeInteriorMeshMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = activeInteriorScatterAssets.getMeshPackage(
        activeInteriorMeshMatch[1],
      );
      if (!asset) {
        throw new AppError(
          404,
          'ACTIVE_INTERIOR_SCATTER_MESH_NOT_FOUND',
          '活跃内区散布模型不存在',
        );
      }
      const body = JSON.stringify(asset);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const activeInteriorTextureMatch =
      /^\/api\/active-interior-scatter-assets\/textures\/([a-z0-9][a-z0-9_.-]*\.png)$/i.exec(route);
    if (
      activeInteriorTextureMatch
      && (method === 'GET' || method === 'HEAD')
    ) {
      const asset = activeInteriorScatterAssets.getTexture(
        activeInteriorTextureMatch[1],
      );
      if (!asset) {
        throw new AppError(
          404,
          'ACTIVE_INTERIOR_SCATTER_TEXTURE_NOT_FOUND',
          '活跃内区散布贴图不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const appearanceNifMatch =
      /^\/api\/appearance-assets\/nifs\/(\d{1,4})\.nif$/i.exec(route);
    if (appearanceNifMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getAppearanceAssetNif(appearanceNifMatch[1]);
      if (!asset) {
        throw new AppError(404, 'APPEARANCE_NIF_NOT_FOUND', '装备外观 NIF 不存在');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const appearanceTextureMatch =
      /^\/api\/appearance-assets\/textures\/(\d{1,4})\.png$/i.exec(route);
    if (appearanceTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getAppearanceAssetTexture(appearanceTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'APPEARANCE_TEXTURE_NOT_FOUND',
          '装备外观贴图不存在',
        );
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const appearanceNifTextureMatch =
      /^\/api\/appearance-assets\/nif-textures\/(\d{4}_\d{2}\.png)$/i.exec(route);
    if (
      appearanceNifTextureMatch
      && (method === 'GET' || method === 'HEAD')
    ) {
      const asset = getAppearanceAssetNifTexture(appearanceNifTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'APPEARANCE_NIF_TEXTURE_NOT_FOUND',
          '装备 NIF 原生贴图不存在',
        );
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const appearanceMeshMatch =
      /^\/api\/appearance-assets\/meshes\/(\d{1,4})\.json$/i.exec(route);
    if (appearanceMeshMatch && (method === 'GET' || method === 'HEAD')) {
      const rawTexture = url.searchParams.get('texture') ?? '1';
      if (!/^\d{1,4}$/.test(rawTexture)) {
        throw new AppError(
          400,
          'APPEARANCE_MESH_TEXTURE_INVALID',
          '装备外观读取失败，请稍后重试',
        );
      }
      let asset;
      try {
        asset = getAppearanceAssetMeshPackage(appearanceMeshMatch[1], {
          textureId: Number(rawTexture),
        });
      } catch (error) {
        if (error?.code === 'APPEARANCE_MESH_UNSUPPORTED') {
          throw new AppError(
            422,
            error.code,
            error.message,
          );
        }
        if (error instanceof RangeError) {
          throw new AppError(
            400,
            'APPEARANCE_MESH_TEXTURE_INVALID',
            error.message,
          );
        }
        throw error;
      }
      if (!asset) {
        throw new AppError(
          404,
          'APPEARANCE_MESH_NOT_FOUND',
          '装备外观网格不存在',
        );
      }
      const body = JSON.stringify(asset);
      const bytes = Buffer.byteLength(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    const characterModelMatch = /^\/api\/character-assets\/models\/([pm]\d{4}(?:-(?:hq|mq))?)\.json$/i.exec(route);
    if (characterModelMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getCharacterAssetModel(characterModelMatch[1]);
      if (!asset) {
        throw new AppError(404, 'CHARACTER_MODEL_NOT_FOUND', '角色模型资源不存在');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const characterTextureMatch = /^\/api\/character-assets\/textures\/([pm]\d{4}_\d{2}\.png)$/i.exec(route);
    if (characterTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getCharacterAssetTexture(characterTextureMatch[1]);
      if (!asset) {
        throw new AppError(404, 'CHARACTER_TEXTURE_NOT_FOUND', '角色贴图资源不存在');
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    const characterFaceTextureMatch =
      /^\/api\/character-assets\/faces\/(\d{4}\.png)$/i.exec(route);
    if (characterFaceTextureMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getCharacterAssetFaceTexture(characterFaceTextureMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'CHARACTER_FACE_TEXTURE_NOT_FOUND',
          '角色脸部贴图资源不存在',
        );
      }
      sendCachedAsset(res, method, asset);
      return;
    }

    const characterAnimationMatch =
      /^\/api\/character-assets\/animations\/([pm]\d{4})\.json$/i.exec(route);
    if (characterAnimationMatch && (method === 'GET' || method === 'HEAD')) {
      const asset = getCharacterAssetAnimation(characterAnimationMatch[1]);
      if (!asset) {
        throw new AppError(
          404,
          'CHARACTER_ANIMATION_NOT_FOUND',
          '角色骨骼动画资源不存在',
        );
      }
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Content-Length': asset.bytes,
        'Cache-Control': 'public, max-age=3600',
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        createReadStream(asset.filePath).pipe(res);
      }
      return;
    }

    if (method === 'GET' && route === '/api/health') {
      const releaseInfo = getReleaseInfo();
      sendJson(res, 200, {
        ok: true,
        service: 'gayax-web',
        version: releaseInfo.version,
        time: Date.now(),
        worlds: Array.from(worlds.keys()),
        scheduler: hub.schedulerDiagnostics(),
      });
      return;
    }

    if (method === 'GET' && route === '/api/version') {
      sendJson(res, 200, getReleaseInfo());
      return;
    }

    if (method === 'POST' && route === '/api/register') {
      const input = validateRegistration(await readJson(req));
      const user = database.registerUser(input);
      const session = database.createSession(user.id, settings.sessionTtlMs);
      sendJson(res, 201, { user, ...session });
      return;
    }

    if (method === 'POST' && route === '/api/login') {
      const body = await readJson(req);
      const username = normalizeAccountName(body.username);
      const password = String(body.password ?? '');
      const user = database.loginUser(username, password);
      const session = database.createSession(user.id, settings.sessionTtlMs);
      sendJson(res, 200, { user, ...session });
      return;
    }

    if (method === 'POST' && route === '/api/logout') {
      const token = extractBearer(req);
      database.revokeSession(token);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'GET' && route === '/api/me') {
      const auth = await authenticate(req);
      sendJson(res, 200, { user: auth.user, expiresAt: auth.expiresAt });
      return;
    }

    if (method === 'GET' && route === '/api/worlds') {
      await authenticate(req);
      sendJson(res, 200, {
        worlds: Array.from(worlds.values(), (world) => ({
          ...worldSummary(world),
          online: hub.onlineCount(world.id),
        })),
      });
      return;
    }

    if (method === 'GET' && route === '/api/client-terrain') {
      await authenticate(req);
      sendJson(res, 200, {
        zones: listClientTerrain(),
        samples: getClientTerrainSamples(),
      });
      return;
    }

    if (method === 'GET' && route === '/api/client-map') {
      await authenticate(req);
      sendJson(res, 200, getClientMapOverview());
      return;
    }

    if (method === 'GET' && route === '/api/client-detail') {
      await authenticate(req);
      sendJson(res, 200, getClientDetailOverview());
      return;
    }

    if (method === 'GET' && route === '/api/reference') {
      await authenticate(req);
      sendJson(res, 200, referenceOverview());
      return;
    }

    if (method === 'GET' && route === '/api/character-init') {
      await authenticate(req);
      sendJson(res, 200, getCharacterInitOverview({ view: 'full' }));
      return;
    }

    if (method === 'GET' && route === '/api/character-options') {
      await authenticate(req);
      sendJson(res, 200, characterCreationOptions(settings.inventorySlots));
      return;
    }

    if (method === 'GET' && route === '/api/travel-network') {
      await authenticate(req);
      sendJson(res, 200, getTravelOverview());
      return;
    }

    if (method === 'GET' && route === '/api/gameplay/rules') {
      await authenticate(req);
      sendJson(res, 200, {
        source: getGameplayRules().source,
        rules: getGameplayRules(),
      });
      return;
    }

    if (method === 'POST' && route === '/api/character-preview') {
      await authenticate(req);
      const body = await readJson(req);
      const initialization = validateCharacterSelection(body);
      const starterVillage = resolveCharacterOrigin(initialization, body);
      const appearance = characterPreviewAppearance(initialization);
      sendJson(res, 200, {
        race: displayRace(initialization.race),
        class: displayClass(initialization.class),
        gender: displayGender(initialization.gender),
        realmId: initialization.realmId,
        origin: characterOriginMetadata(starterVillage, initialization),
        appearance,
        stageWorld: stageWorldForStarter(starterVillage, worlds),
        baseStats: initialization.baseStats,
        statAllocation: initialization.statAllocation,
        stats: initialization.stats,
        resources: initialization.resources,
        baseResources: initialization.baseResources,
        resourceFormula: initialization.resourceFormula,
        defaultItems: initialization.defaultItems,
        equipped: initialization.equipped,
        inventory: initialization.inventory,
        skillIds: initialization.skillIds,
        spellbook: initialization.spellbook,
        shortcut: initialization.shortcut,
      });
      return;
    }

    if (method === 'GET' && route === '/api/mobs') {
      await authenticate(req);
      sendJson(res, 200, searchMobs(parseCatalogQuery(url)));
      return;
    }

    const mobMatch = route.match(/^\/api\/mobs\/(\d+)$/);
    if (method === 'GET' && mobMatch) {
      await authenticate(req);
      const mob = getMob(Number(mobMatch[1]));
      if (!mob) {
        throw new AppError(404, 'MOB_NOT_FOUND', '找不到该怪物');
      }
      sendJson(res, 200, {
        mob,
        npcSay: mob.sayId ? getNpcSay(mob.sayId) : null,
      });
      return;
    }

    if (method === 'GET' && route === '/api/skills') {
      await authenticate(req);
      sendJson(res, 200, searchSkills(parseCatalogQuery(url)));
      return;
    }

    const skillMatch = route.match(/^\/api\/skills\/(\d+)$/);
    if (method === 'GET' && skillMatch) {
      await authenticate(req);
      const skill = getSkill(Number(skillMatch[1]));
      if (!skill) {
        throw new AppError(404, 'SKILL_NOT_FOUND', '找不到该技能');
      }
      sendJson(res, 200, { skill, runtime: getSkillRuntimeState(skill) });
      return;
    }

    if (method === 'GET' && route === '/api/characters') {
      const auth = await authenticate(req);
      const worldId = url.searchParams.get('worldId');
      if (worldId && !worlds.has(worldId)) {
        throw new AppError(404, 'WORLD_NOT_FOUND', '找不到该地图');
      }
      sendJson(res, 200, {
        characters: database
          .listCharacters(auth.user.id, worldId)
          .map(serializeCharacter),
      });
      return;
    }

    if (method === 'POST' && route === '/api/characters') {
      const auth = await authenticate(req);
      const body = await readJson(req);
      const { name, color, initialization } = validateCharacter(body);
      const starterVillage = resolveCharacterOrigin(initialization, body);
      const creationInitialization = withCharacterOrigin(
        initialization,
        starterVillage,
      );
      const worldId = starterVillage.zoneId;
      const world = worlds.get(worldId);
      if (!world) {
        throw new AppError(404, 'WORLD_NOT_FOUND', '找不到该地图');
      }
      const character = database.createCharacter({
        userId: auth.user.id,
        worldId,
        name,
        color,
        spawn: { x: starterVillage.spawn.x, y: starterVillage.spawn.y },
        maxPerWorld: settings.maxPlayersPerWorldPerUser,
        initialization: creationInitialization,
        inventorySlots: settings.inventorySlots,
      });
      sendJson(res, 201, { character: serializeCharacter(character) });
      return;
    }

    const characterMatch = route.match(/^\/api\/characters\/(\d+)$/);
    if (method === 'DELETE' && characterMatch) {
      const auth = await authenticate(req);
      const character = requireOwnedCharacter(
        auth.user.id,
        characterMatch[1],
      );
      if (hub.isCharacterOnline(character.id)) {
        throw new AppError(
          409,
          'CHARACTER_ONLINE',
          '该角色正在世界中在线，请先退出游戏再删除',
        );
      }
      const deleted = database.deleteCharacter(character.id, auth.user.id);
      if (!deleted) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      sendJson(res, 200, {
        ok: true,
        deletedCharacterId: character.id,
      });
      return;
    }

    const characterStageMatch = route.match(
      /^\/api\/characters\/(\d+)\/stage$/,
    );
    if (method === 'GET' && characterStageMatch) {
      const auth = await authenticate(req);
      const character = requireOwnedCharacter(
        auth.user.id,
        characterStageMatch[1],
      );
      const world = worlds.get(character.worldId);
      if (!world) {
        throw new AppError(404, 'WORLD_NOT_FOUND', '找不到角色所在的地图');
      }
      const inventory = database.getInventory(character.id);
      sendJson(res, 200, {
        character: serializeCharacter(character),
        appearance: deriveCharacterAppearance({ character, inventory }),
        world: publicWorld(world),
      });
      return;
    }

    const characterInitMatch = route.match(
      /^\/api\/characters\/(\d+)\/initialization$/,
    );
    if (method === 'GET' && characterInitMatch) {
      const auth = await authenticate(req);
      const character = requireOwnedCharacter(auth.user.id, characterInitMatch[1]);
      if (!character.initialState) {
        sendJson(res, 200, {
          character: serializeCharacter(character),
          initialization: null,
        });
        return;
      }
      const stored = character.initialState ?? {};
      const initialization = buildCharacterInitialization({
        raceId: character.raceId,
        classId: character.classId,
        gender: character.genderId,
        statAllocation: storedStatAllocation(character),
      });
      sendJson(res, 200, {
        character: serializeCharacter(character),
        initialization,
      });
      return;
    }

    if (method === 'GET' && route === '/api/inventory') {
      const auth = await authenticate(req);
      const characterId = url.searchParams.get('characterId');
      requireOwnedCharacter(auth.user.id, characterId);
      sendJson(res, 200, {
        items: serializeInventory(Number(characterId)),
      });
      return;
    }

    if (method === 'POST' && route === '/api/inventory/discard') {
      const auth = await authenticate(req);
      const body = await readJson(req);
      const character = requireOwnedCharacter(auth.user.id, body.characterId);
      const { inventoryItemId, expectedQuantity } = body;
      if (!Number.isSafeInteger(inventoryItemId) || inventoryItemId < 1
        || !Number.isSafeInteger(expectedQuantity) || expectedQuantity < 1) {
        throw new AppError(400, 'INVALID_INVENTORY_ITEM', '背包物品编号或数量无效');
      }
      database.consumeInventoryItem(character.id, inventoryItemId, 1, expectedQuantity);
      hub.refreshCharacterConnections(character.id);
      sendJson(res, 200, { items: serializeInventory(character.id) });
      return;
    }

    if (method === 'POST' && route === '/api/inventory/equip') {
      const auth = await authenticate(req);
      const body = await readJson(req);
      const character = requireOwnedCharacter(auth.user.id, body.characterId);
      const inventoryItemId = Number(body.inventoryItemId);
      const equipSlot = String(body.equipSlot ?? '');
      if (!Number.isSafeInteger(inventoryItemId) || inventoryItemId < 1) {
        throw new AppError(400, 'INVALID_INVENTORY_ITEM', '背包物品编号无效');
      }
      const row = database
        .getInventory(character.id)
        .find((item) => item.id === inventoryItemId);
      if (!row) {
        throw new AppError(404, 'ITEM_NOT_FOUND', '背包中不存在该物品');
      }
      const itemId = Number(row.item_key);
      const item = Number.isSafeInteger(itemId) ? getItem(itemId) : null;
      if (!item) {
        throw new AppError(400, 'UNKNOWN_ITEM', '找不到该物品');
      }
      if (!getItemEquipmentSlots(item).includes(equipSlot)) {
        throw new AppError(400, 'INVALID_EQUIP_SLOT', '该物品不能装备到这个槽位');
      }
      const inventory = database.getInventory(character.id);
      const validation = validateEquipItem({
        character,
        item,
        equipSlot,
        inventory,
        inventoryItemId,
      });
      if (!validation.valid) {
        const reason = validation.reasons[0];
        throw new AppError(
          reason.code === 'INVALID_EQUIP_SLOT' ? 400 : 409,
          reason.code,
          reason.message,
        );
      }
      database.equipInventoryItem(character.id, inventoryItemId, equipSlot);
      hub.refreshCharacterConnections(character.id);
      sendJson(res, 200, { items: serializeInventory(character.id) });
      return;
    }

    if (method === 'POST' && route === '/api/inventory/unequip') {
      const auth = await authenticate(req);
      const body = await readJson(req);
      const character = requireOwnedCharacter(auth.user.id, body.characterId);
      const equipSlot = String(body.equipSlot ?? '');
      const items = database.unequipInventorySlot(character.id, equipSlot);
      if (!items) {
        throw new AppError(404, 'EQUIP_SLOT_EMPTY', '该装备槽位没有物品');
      }
      hub.refreshCharacterConnections(character.id);
      sendJson(res, 200, { items: serializeInventory(character.id) });
      return;
    }

    if (method === 'GET' && route === '/api/items') {
      await authenticate(req);
      const paging = parseCatalogQuery(url);
      const category = url.searchParams.get('category') ?? '';
      if (Array.from(category).length > 32) {
        throw new AppError(400, 'INVALID_CATEGORY', '物品分类筛选无效');
      }
      sendJson(res, 200, searchEquipment({
        ...paging,
        category,
      }));
      return;
    }

    const itemMatch = route.match(/^\/api\/items\/(\d+)$/);
    if (method === 'GET' && itemMatch) {
      await authenticate(req);
      const item = getItem(Number(itemMatch[1]));
      if (!item) {
        throw new AppError(404, 'ITEM_NOT_FOUND', '找不到该物品');
      }
      sendJson(res, 200, { item });
      return;
    }

    const terrainPatchMatch = route.match(
      /^\/api\/worlds\/([^/]+)\/terrain\/patches\/(\d+)\/(\d+)$/,
    );
    if (terrainPatchMatch && (method === 'GET' || method === 'HEAD')) {
      await authenticate(req);
      let worldId;
      try {
        worldId = decodeURIComponent(terrainPatchMatch[1]);
      } catch {
        throw new AppError(400, 'BAD_PATH', '地图编号格式错误');
      }
      const world = worlds.get(worldId);
      if (!world) {
        throw new AppError(404, 'WORLD_NOT_FOUND', '找不到该地图');
      }
      if (!world.terrain) {
        throw new AppError(404, 'TERRAIN_MISSING', '该区域场景暂时无法使用');
      }
      const range = terrainPatchRange(
        worldId,
        Number(terrainPatchMatch[2]),
        Number(terrainPatchMatch[3]),
      );
      if (!range) {
        throw new AppError(400, 'INVALID_TERRAIN_PATCH', '区域位置无效');
      }
      const patch = buildTerrainPatch(
        world.terrain,
        range.tileX,
        range.tileY,
      );
      if (!patch) {
        throw new AppError(404, 'TERRAIN_PATCH_OUT_OF_RANGE', '该区域暂时无法载入');
      }
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': patch.buffer.length,
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'X-Gayax-Terrain-Format': 'g3tp-v1',
        'X-Gayax-Patch-World-Size-X': patch.patchWorldSizeX.toFixed(9),
        'X-Gayax-Patch-World-Size-Y': patch.patchWorldSizeY.toFixed(9),
      });
      if (method === 'HEAD') {
        res.end();
      } else {
        res.end(patch.buffer);
      }
      return;
    }

    const worldContentMatch = route.match(/^\/api\/worlds\/([^/]+)\/content$/);
    if (method === 'GET' && worldContentMatch) {
      await authenticate(req);
      const worldId = decodeURIComponent(worldContentMatch[1]);
      if (!worlds.has(worldId)) {
        throw new AppError(404, 'WORLD_NOT_FOUND', '找不到该地图');
      }
      const rawLimit = url.searchParams.get('spawnLimit');
      const fullSpawnLoad = worldId === FULL_SPAWN_LOAD_WORLD_ID;
      const maximumSpawnLimit = fullSpawnLoad
        ? MAX_FULL_SPAWN_LIMIT
        : MAX_WORLD_SPAWN_LIMIT;
      const spawnLimit = rawLimit === null
        ? fullSpawnLoad
          ? Number.POSITIVE_INFINITY
          : DEFAULT_WORLD_SPAWN_LIMIT
        : Number(rawLimit);
      if (
        rawLimit !== null
        && (
          !Number.isSafeInteger(spawnLimit)
          || spawnLimit < 1
          || spawnLimit > maximumSpawnLimit
        )
      ) {
        throw new AppError(
          400,
          'INVALID_SPAWN_LIMIT',
          `刷怪点数量需为 1-${maximumSpawnLimit}`,
        );
      }
      const spawnSelection = selectWorldSpawnGroups(worldId, spawnLimit);
      const spawns = spawnSelection.groups.map((group) => ({
        ...group,
        mobs: group.mobs.map((link) => ({
          ...link,
          mob: {
            id: link.mobId,
            name: getMob(link.mobId)?.name ?? null,
          },
        })),
      }));
      sendJson(res, 200, {
        worldId,
        terrain: publicTerrain(worlds.get(worldId).terrain),
        clientTerrain: worlds.get(worldId).clientTerrain,
        clientMap: worlds.get(worldId).clientMap,
        portals: listPortals(worldId),
        travel: {
          node: getTravelNode(worldId),
          neighbors: getTravelNeighbors(worldId),
        },
        ...(spawnSelection.provenance
          ? { spawnManifest: spawnSelection.provenance }
          : {}),
        spawns,
      });
      return;
    }

    if (method === 'POST' && route === '/api/tickets') {
      const auth = await authenticate(req);
      const body = await readJson(req);
      const characterId = Number(body.characterId);
      if (!Number.isSafeInteger(characterId) || characterId < 1) {
        throw new AppError(400, 'INVALID_CHARACTER', '角色编号无效');
      }
      const character = database
        .listCharacters(auth.user.id)
        .find((item) => item.id === characterId);
      if (!character) {
        throw new AppError(404, 'CHARACTER_NOT_FOUND', '角色不存在');
      }
      const ticket = database.issueTicket({
        userId: auth.user.id,
        characterId: character.id,
        worldId: character.worldId,
        ttlMs: settings.ticketTtlMs,
      });
      sendJson(res, 201, {
        ...ticket,
        world: publicWorld(worlds.get(character.worldId)),
      });
      return;
    }

    throw new AppError(404, 'NOT_FOUND', '接口不存在');
  }

  function serveStatic(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      throw new AppError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持');
    }
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      throw new AppError(400, 'BAD_PATH', '路径格式错误');
    }
    if (pathname === '/') {
      pathname = '/index.html';
    }
    if (pathname === '/workbench' || pathname === '/workbench/') {
      pathname = '/workbench.html';
    }
    if (pathname === '/research' || pathname === '/research/') {
      pathname = '/workbench.html';
    }
    const base = path.resolve(settings.publicDir);
    const candidate = path.resolve(base, `.${pathname}`);
    if (candidate !== base && !candidate.startsWith(`${base}${path.sep}`)) {
      throw new AppError(403, 'FORBIDDEN', '禁止访问');
    }
    if (!existsSync(candidate) || !statSync(candidate).isFile()) {
      throw new AppError(404, 'NOT_FOUND', '文件不存在');
    }

    const cacheControl = /\.(?:html?|js|css)$/i.test(candidate)
      ? 'no-cache'
      : 'public, max-age=300';
    res.writeHead(200, {
      'Content-Type': contentType(candidate),
      'Content-Length': statSync(candidate).size,
      'Cache-Control': cacheControl,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(candidate).pipe(res);
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'",
    );

    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
      } else {
        serveStatic(req, res, url);
      }
    } catch (error) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof PortalAssetIntegrityError) {
        sendJson(res, 503, {
          error: {
            code: 'PORTAL_ASSET_INTEGRITY_FAILED',
            message: '传送门静态资产归档完整性校验失败',
          },
        });
        return;
      }
      if (error instanceof ActiveInteriorScatterAssetIntegrityError) {
        sendJson(res, 503, {
          error: {
            code: 'ACTIVE_INTERIOR_SCATTER_ASSET_INTEGRITY_FAILED',
            message: '活跃内区静态散布资产归档完整性校验失败',
          },
        });
        return;
      }
      if (error instanceof AppError) {
        sendJson(res, error.status, {
          error: {
            code: error.code,
            message: error.message,
          },
        });
        return;
      }
      logger.error?.('[http] unhandled request error', error);
      sendJson(res, 500, {
        error: {
          code: 'INTERNAL_ERROR',
          message: '服务暂时不可用，请稍后重试',
        },
      });
    }
  });

  server.on('upgrade', (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }
    const origin = req.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== req.headers.host) {
          socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
          socket.destroy();
          return;
        }
      } catch {
        socket.destroy();
        return;
      }
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  return {
    server,
    database,
    hub,
    waterRuntime,
    settings,
    async listen(port = settings.port, host = settings.host) {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          server.off('error', reject);
          resolve();
        });
      });
      return server.address();
    },
    async close() {
      hub.stop();
      for (const client of wss.clients) {
        client.terminate();
      }
      await new Promise((resolve) => server.close(() => resolve()));
      await new Promise((resolve) => wss.close(() => resolve()));
      database.close();
    },
  };
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const app = createApplication();
  const address = await app.listen();
  const displayHost = address.address === '0.0.0.0' ? 'localhost' : address.address;
  console.log(`Gayax Web M1 listening on http://${displayHost}:${address.port}`);

  const shutdown = async () => {
    try {
      await app.close();
    } finally {
      process.exit(0);
    }
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
