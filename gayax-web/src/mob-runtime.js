import {
  getMob,
  getZone,
  listSpawnGroups,
} from './game-data.js';
import { getMobCombatStats } from './gameplay-engine.js';
import {
  evadeMobAi,
  initializeMobAiState,
  isLowLevelPassiveMob,
  stepMobAi,
} from './mob-ai.js';
import {
  assignMoveSpeedProfile,
  resolveMobMoveSpeed,
} from './movement.js';
import {
  computeHateHvModFinal,
  computeHateHvModStatus,
  ENGAGED_STATUS_FLAG,
  findMaxHateTarget,
  HATE_DECAY_TICK_INTERVAL,
  HATE_REJECTED_TARGET_FLAGS,
  planLinkMobHelp,
  recordHostileAction as recordHostileHateAction,
  reduceHateOverTime,
} from './mob-ai-exact.js';
import {
  buildMobPresentationLayout,
  MOB_PRESENTATION_SPACING_POLICY,
  MOB_PRESENTATION_SPACING_SOURCE,
} from './mob-presentation-spacing.js';
import { deriveNpcAppearance } from './npc-appearance.js';
import { listPatrolNodes } from './patrol-nodes.js';
import {
  getTerrain,
  getTerrainTinfo,
} from './terrain.js';
import {
  isZone299SceneManifestMissingError,
  loadZone299RuntimeScenes,
} from './zone299-scene-manifest.js';
import {
  getTerrainHeightSampler,
  terrainHeightCapability,
} from './terrain-height.js';
import { terrainTileIndex } from './terrain-format.js';
import {
  ZONE_299_E205_EXPECTED_DOORS,
  ZONE_299_E205_EXPECTED_GROUPS,
  ZONE_299_PARENT_BOUNDS,
  ZONE_299_SPAWN_GROUNDING_SOURCE,
  ZONE_299_SPAWN_RUNTIME_OPEN,
  createZone299SpawnGrounding,
} from './zone299-spawn-grounding.js';

export {
  MOB_PRESENTATION_SPACING_POLICY,
  MOB_PRESENTATION_SPACING_SOURCE,
};

export const MOB_MATERIALIZATION = 'weighted-npcspawn-group';
export const MOB_LINKMOB_MATERIALIZATION = 'linkmob-full-group';
export const MOB_MATERIALIZATION_POLICY = 'weighted-single-or-linkmob-full';
export const MOB_REPOP_CHECK_INTERVAL_MS = 6000;
export const MOB_HATE_DECAY_MODIFIER_MODE =
  'runtime-hate-hv-final-compat-approximation';
export const MOB_HATE_SELECTION_MODE =
  'runtime-linked-head-find-max-hate';
export const MOB_HATE_FIELD_MAPPING_MODE =
  'runtime-derived-with-explicit-resolvers';
export const MOB_HATE_COMPAT_DEFAULT_SOURCE =
  'compat-approximation-default-0';
export const MOB_HATE_RUNTIME_DERIVED_SOURCE =
  'runtime-run-speed-position-type';
export const MOB_HATE_MISSING_RUN_SPEED_SOURCE =
  'compat-missing-run-speed-default-0';
export const MOB_HATE_EXPLICIT_RESOLVER_SOURCE = 'explicit-resolver';
export const MOB_HATE_DEFAULT_ATTRIBUTE_BYTE = 0;
export const MOB_HATE_DEFAULT_TARGET_FLAGS = 0;
export const MOB_HATE_DEFAULT_SPAWN_B50 = 0;
export const MOB_HATE_DEFAULT_ATTACKER_BONUS = 0;
export const MOB_SPAWN_LAYOUT_MODE_RELAXED = 'relaxed-slot';
export const MOB_SPAWN_LAYOUT_MODE_STRICT = 'strict-1to1';
export const MOB_STRICT_SPAWN_LAYOUT_ENV = 'GAYAX_STRICT_SPAWN_LAYOUT';
export const MOB_STRICT_SPAWN_LAYOUT_POLICY = 'strict-source-layout-1to1';
export const MOB_STRICT_SPAWN_LAYOUT_SOURCE = 'server-spawngroup-sample';
export const MOB_SPAWN_GROUP_SOURCE_ZONE299_MANIFEST =
  'zone299-unified-scene-manifest';
export const MOB_SPAWN_GROUP_SOURCE_LEGACY = 'legacy-game-data';
export const MOB_SPAWN_GROUP_SOURCE_EXPLICIT = 'explicit-options';
export const MOB_SPAWN_GROUP_FALLBACK_MANIFEST_MISSING =
  'zone299-manifest-missing';
export const MOB_ZONE299_SPAWN_GROUNDING_SCHEMA =
  'gayax.zone299-spawn-grounding-runtime.v1';
export const MOB_ZONE299_GROUNDING_MODE_MANIFEST = 'manifest-e205-grounded';
export const MOB_ZONE299_GROUNDING_MODE_LEGACY_FALLBACK =
  'legacy-fallback-e205-open';
export const MOB_ZONE299_POST_SPAWN_Z_REASON =
  'zone299-post-spawn-grounding-open';
const DETERMINISTIC_MOB_SCALE_RANDOM = () => 0;

const DEFAULT_MAX_CIRCLE_ATTEMPTS = 10000;
const ZONE_299_DOOR_SPAWN_GROUP_IDS = new Set(
  Object.values(ZONE_299_E205_EXPECTED_DOORS).map(
    (entry) => entry.spawnGroupId,
  ),
);
let cachedDefaultZone299SpawnGroundingAuthority = null;

function getDefaultZone299SpawnGroundingAuthority() {
  cachedDefaultZone299SpawnGroundingAuthority ??=
    createZone299SpawnGrounding();
  return cachedDefaultZone299SpawnGroundingAuthority;
}

function zone299SpawnRuntimeError(code, message, details = {}) {
  const error = new Error(message);
  error.name = 'Zone299SpawnRuntimeError';
  error.code = code;
  error.details = details;
  return error;
}

function isZone299ManifestProvenanceGroup(group) {
  return (
    Number(group?.zoneId) === 299
    && Number.isSafeInteger(group?.sourceZoneId)
    && Number.isSafeInteger(group?.sourceChildGroupId)
  );
}

function incrementChildCount(counts, childZoneId) {
  const key = String(childZoneId ?? 'unknown');
  counts[key] = (counts[key] ?? 0) + 1;
}

function defaultHateAttributeByte() {
  return MOB_HATE_DEFAULT_ATTRIBUTE_BYTE;
}

function defaultHateTargetFlags() {
  return MOB_HATE_DEFAULT_TARGET_FLAGS;
}

function defaultHateSpawnB50(entity) {
  const runSpeed = finiteNumber(entity?.runSpeed);
  if (runSpeed === null) {
    return MOB_HATE_DEFAULT_SPAWN_B50;
  }
  let spawnB50 = Math.trunc(runSpeed);
  if (
    entity?.positionType === 'fixed'
    || entity?.positionType === 'statue'
  ) {
    spawnB50 -= 10000;
  }
  return spawnB50;
}

function defaultAttackerHateBonus() {
  return MOB_HATE_DEFAULT_ATTACKER_BONUS;
}

function normalizePlayerMap(players) {
  if (players instanceof Map) {
    return players;
  }
  const playersById = new Map();
  if (!Array.isArray(players)) {
    return playersById;
  }
  for (const player of players) {
    if (!player || player.id === null || player.id === undefined) {
      continue;
    }
    playersById.set(String(player.id), player);
  }
  return playersById;
}

function round(value, places = 3) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function syncMobMoveSpeed(entity) {
  const profile = resolveMobMoveSpeed({
    runSpeed: entity.runSpeed,
    hp: entity.hp,
    maxHp: entity.maxHp,
    positionType: entity.positionType,
    speedMod: entity.speedMod,
  });
  assignMoveSpeedProfile(entity, profile);
  return profile;
}

function validCoordinate(value) {
  return Number.isFinite(value);
}

function bucketKey(x, y, size) {
  return `${Math.floor(x / size)}:${Math.floor(y / size)}`;
}

function compareEntities(left, right) {
  return left.spawnGroupId - right.spawnGroupId
    || left.memberIndex - right.memberIndex
    || (left.npcSpawnId ?? 0) - (right.npcSpawnId ?? 0);
}

function unitRandom(random) {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new Error('Mob 随机函数必须返回 [0,1)');
  }
  return value;
}

function randomInteger(min, max, random) {
  return min + Math.floor(unitRandom(random) * (max - min + 1));
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function optionalRound(value) {
  const numeric = finiteNumber(value);
  return numeric === null ? null : round(numeric);
}

function parseStrictLayoutFlag(value) {
  if (typeof value === 'boolean') return value;
  const normalized = String(value ?? '').trim().toLowerCase();
  return [
    '1',
    'true',
    'yes',
    'on',
    'strict',
    'strict-1to1',
  ].includes(normalized);
}

export function resolveStrictSpawnLayoutOption(
  strictSpawnLayout,
  env = process.env,
) {
  if (strictSpawnLayout !== undefined && strictSpawnLayout !== null) {
    return parseStrictLayoutFlag(strictSpawnLayout);
  }
  return parseStrictLayoutFlag(env?.[MOB_STRICT_SPAWN_LAYOUT_ENV]);
}

function markMobEngaged(entity) {
  const flags = Number.isInteger(Number(entity.aiFlags))
    ? Number(entity.aiFlags)
    : 0;
  entity.aiFlags = flags | ENGAGED_STATUS_FLAG;
}

function clearMobCombatState(entity) {
  entity.aggroTargetId = null;
  entity.hates = [];
  entity.aiFlags = 0;
  entity.helpSuppressionCount = 0;
}

function sampleCircle(centerX, centerY, radius, random, maxAttempts) {
  const integerRadius = Number.isFinite(radius) ? Math.floor(radius) : 0;
  if (integerRadius <= 0) {
    return { x: centerX, y: centerY, mode: 'center' };
  }
  const span = integerRadius * 2;
  const radiusSquared = integerRadius * integerRadius;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const offsetX = randomInteger(0, span, random) - integerRadius;
    const offsetY = randomInteger(0, span, random) - integerRadius;
    if (offsetX * offsetX + offsetY * offsetY <= radiusSquared) {
      return {
        x: centerX + offsetX,
        y: centerY + offsetY,
        mode: 'circle',
      };
    }
  }
  throw new Error('Mob 圆内落点采样失败');
}

export const MOB_SPAWN_Z_RESOLUTION_SOURCE =
  'server-make-npc-radius-water-terrain-v1';

function tableSpawnZ(group) {
  return finiteNumber(group?.z) ?? 0;
}

function createZoneSpawnZContext(zoneId, terrainOverride = null) {
  const terrain = terrainOverride ?? getTerrain(zoneId);
  if (!terrain) {
    return {
      zoneId: zoneId === null || zoneId === undefined ? null : String(zoneId),
      terrain: null,
      sampler: null,
      tinfo: null,
      hasHeightmap: false,
      reason: 'no-heightmap',
    };
  }
  const capability = terrainHeightCapability(terrain);
  const hasHeightFiles =
    typeof terrain.heightFile === 'string'
    && terrain.heightFile.length > 0
    && typeof terrain.tinfoFile === 'string'
    && terrain.tinfoFile.length > 0;
  if (!capability.supported || !hasHeightFiles) {
    return {
      zoneId: String(terrain.id ?? zoneId ?? ''),
      terrain,
      sampler: null,
      tinfo: null,
      hasHeightmap: false,
      reason: capability.supported
        ? 'heightmap-files-missing'
        : 'terrain-metadata-invalid',
    };
  }
  try {
    return {
      zoneId: String(terrain.id ?? zoneId ?? ''),
      terrain,
      sampler: getTerrainHeightSampler(terrain),
      tinfo: getTerrainTinfo(terrain),
      hasHeightmap: true,
      reason: null,
    };
  } catch (error) {
    return {
      zoneId: String(terrain.id ?? zoneId ?? ''),
      terrain,
      sampler: null,
      tinfo: null,
      hasHeightmap: false,
      reason: 'heightmap-load-failed',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

function isTerrainWaterPoint(terrain, tinfo, x, y) {
  if (!terrain || !tinfo) return false;
  const tile = terrainTileIndex(terrain, x, y);
  if (!tile) return true;
  const fileRow = terrain.height - 1 - tile.y;
  const tileByte = tinfo[fileRow * terrain.width + tile.x];
  return (tileByte & 7) === 5;
}

function resolveZoneSpawnZ(x, y, group, context) {
  const sourceTableZ = tableSpawnZ(group);
  const radius = Number(group?.radius);
  const effectiveRadius = Number.isFinite(radius) ? Math.floor(radius) : 0;
  const base = {
    source: MOB_SPAWN_Z_RESOLUTION_SOURCE,
    tableZ: sourceTableZ,
    sampledX: finiteNumber(x),
    sampledY: finiteNumber(y),
  };
  if (effectiveRadius <= 0) {
    return {
      ...base,
      z: sourceTableZ,
      reason: 'radius-zero-table-z',
      terrainZ: null,
      sampledWater: null,
    };
  }
  if (!context?.terrain || !context.hasHeightmap || !context.sampler) {
    return {
      ...base,
      z: sourceTableZ,
      reason: `${context?.reason ?? 'no-heightmap'}-table-z`,
      terrainZ: null,
      sampledWater: null,
    };
  }
  const tile = terrainTileIndex(context.terrain, x, y);
  if (!tile) {
    return {
      ...base,
      z: sourceTableZ,
      reason: 'sampled-out-of-bounds-table-z',
      terrainZ: null,
      sampledWater: false,
    };
  }
  const sample = context.sampler.sample(x, y);
  const terrainZ = Number.isFinite(sample?.z) ? sample.z : null;
  const sampledWater = isTerrainWaterPoint(
    context.terrain,
    context.tinfo,
    x,
    y,
  );
  if (sampledWater) {
    return {
      ...base,
      z: sourceTableZ,
      reason: 'sampled-water-table-z',
      terrainZ,
      sampledWater: true,
    };
  }
  if (!Number.isFinite(terrainZ)) {
    return {
      ...base,
      z: sourceTableZ,
      reason: 'sampled-terrain-missing-table-z',
      terrainZ: null,
      sampledWater: false,
    };
  }
  return {
    ...base,
    z: terrainZ,
    reason: 'sampled-land-terrain-z',
    terrainZ,
    sampledWater: false,
  };
}

function createZoneSpawnZResolver(zoneId, terrainOverride = null) {
  const context = createZoneSpawnZContext(zoneId, terrainOverride);
  return (x, y, group) => resolveZoneSpawnZ(x, y, group, context);
}

function defaultResolveSpawnZ(_x, _y, group) {
  const sourceTableZ = tableSpawnZ(group);
  return {
    source: MOB_SPAWN_Z_RESOLUTION_SOURCE,
    z: sourceTableZ,
    tableZ: sourceTableZ,
    reason: 'no-zone-resolver-table-z',
    terrainZ: null,
    sampledWater: null,
  };
}

function defaultResolvePatrolNodes(group) {
  const zoneId = Number(group?.zoneId);
  const patrolPathId = Number(group?.patrolPathId);
  if (
    !Number.isSafeInteger(zoneId)
    || !Number.isSafeInteger(patrolPathId)
    || patrolPathId <= 0
  ) {
    return [];
  }
  const nodes = listPatrolNodes(zoneId, patrolPathId);
  if (nodes.length === 0) {
    return [];
  }
  const bounds = getZone(zoneId)?.server?.bounds;
  if (!bounds) {
    return [];
  }
  return nodes.map((node) => ({
    ...node,
    x: round(node.x - bounds.minX),
    y: round(node.y - bounds.minY),
  }));
}

function resolveSpawnZ(resolver, x, y, group) {
  const value = resolver(x, y, group);
  const sourceTableZ = tableSpawnZ(group);
  if (value && typeof value === 'object') {
    const resolved = finiteNumber(value.z ?? value.resolvedZ);
    if (resolved !== null) {
      return {
        ...value,
        z: resolved,
        reason: value.reason ?? value.resolutionReason ?? 'explicit-resolver',
      };
    }
  }
  const numeric = finiteNumber(value);
  if (numeric !== null) {
    return {
      source: 'explicit-resolver',
      z: numeric,
      tableZ: sourceTableZ,
      reason: 'explicit-resolver',
      terrainZ: null,
      sampledWater: null,
    };
  }
  return {
    source: 'explicit-resolver',
    z: sourceTableZ,
    tableZ: sourceTableZ,
    reason: 'explicit-resolver-fallback-table-z',
    terrainZ: null,
    sampledWater: null,
  };
}

function zone299WorldToParentLocal(position) {
  return {
    x: position.x - ZONE_299_PARENT_BOUNDS.minX,
    y: position.y - ZONE_299_PARENT_BOUNDS.minY,
  };
}

function createZone299ZResolution(resolution, group) {
  const finalXY = resolution.finalXY;
  const position = resolution.position;
  return {
    schema: resolution.schema ?? null,
    source: ZONE_299_SPAWN_GROUNDING_SOURCE,
    branch: resolution.branch,
    reason: resolution.branch,
    groupId: resolution.groupId,
    resolved: resolution.resolved === true,
    z: finiteNumber(resolution.z),
    tableZ: tableSpawnZ(group),
    roundedRadius: finiteNumber(resolution.roundedRadius),
    hasHeightmap: resolution.hasHeightmap === true,
    finalXYWorld: finalXY
      ? { x: finalXY.x, y: finalXY.y }
      : null,
    positionWorld: position
      ? { x: position.x, y: position.y, z: position.z }
      : null,
    terrainZ: finiteNumber(resolution.terrainZ),
    sampledWater: resolution.tinfo
      ? Boolean(resolution.tinfo.isWater)
      : null,
    terrainSampled: resolution.terrainSampled === true,
    waterTested: resolution.waterTested === true,
    x87RoundingStatus: resolution.radiusResolution?.status ?? null,
    postSpawnGroundingStatus: 'not-tested-open',
  };
}

function createZone299GroundingSnapshot(zResolution, spawnKind) {
  return {
    schema: zResolution.schema,
    source: zResolution.source,
    branch: zResolution.branch,
    spawnKind,
    resolved: zResolution.resolved,
    roundedRadius: zResolution.roundedRadius,
    hasHeightmap: zResolution.hasHeightmap,
    finalXYWorld: zResolution.finalXYWorld
      ? { ...zResolution.finalXYWorld }
      : null,
    positionWorld: zResolution.positionWorld
      ? { ...zResolution.positionWorld }
      : null,
    terrainZ: zResolution.terrainZ,
    sampledWater: zResolution.sampledWater,
    terrainSampled: zResolution.terrainSampled,
    waterTested: zResolution.waterTested,
    x87RoundingStatus: zResolution.x87RoundingStatus,
  };
}

function describeZone299PendingGroup(group, resolution) {
  return Object.freeze({
    groupId: group.id,
    sourceZoneId: group.sourceZoneId,
    sourceChildGroupId: group.sourceChildGroupId,
    radius: resolution.roundedRadius,
    storedWorld: Object.freeze({
      x: group.x,
      y: group.y,
      z: group.z,
    }),
    storedParentLocal: Object.freeze({
      x: group.localX,
      y: group.localY,
      z: group.z,
    }),
    branch: resolution.branch,
    resolved: false,
    finalXYWorld: null,
    position: null,
    centerMaterialized: false,
    finalXYProviderMissing: true,
  });
}

function auditZone299DoorObjectSpawns(authority) {
  return Object.keys(ZONE_299_E205_EXPECTED_DOORS).map((objectSpawnIdKey) => {
    const objectSpawnId = Number(objectSpawnIdKey);
    const expected = ZONE_299_E205_EXPECTED_DOORS[objectSpawnId];
    const expectedGroup = ZONE_299_E205_EXPECTED_GROUPS[expected.spawnGroupId];
    const resolved = authority.resolveObjectSpawnById(objectSpawnId);
    if (
      resolved?.kind !== 'door-object-spawn'
      || resolved?.spawnGroupId !== expected.spawnGroupId
      || resolved?.objectId !== expected.objectId
      || resolved?.position?.x !== expectedGroup?.x
      || resolved?.position?.y !== expectedGroup?.y
      || resolved?.position?.z !== 0
      || resolved?.doorRuntime?.eventRuntimeStatus !== 'open'
      || resolved?.doorRuntime?.collisionRuntimeStatus !== 'open'
      || resolved?.doorRuntime?.visibilityRuntimeStatus !== 'open'
      || resolved?.doorRuntime?.webApplyAllowed !== false
    ) {
      throw zone299SpawnRuntimeError(
        'ZONE299_SPAWN_DOOR_AUDIT_FAILED',
        `Zone 299 ObjectSpawn ${objectSpawnId} 门路径审计失败`,
        { objectSpawnId },
      );
    }
    return Object.freeze({
      objectSpawnId,
      expected,
      spawnGroupId: resolved.spawnGroupId,
      objectId: resolved.objectId,
      kind: resolved.kind,
      branch: resolved.branch,
      positionWorld: Object.freeze({ ...resolved.position }),
      positionClient: resolved.clientPresentation?.position
        ? Object.freeze({ ...resolved.clientPresentation.position })
        : null,
      radiusTested: resolved.radiusTested === true,
      heightmapTested: resolved.heightmapTested === true,
      waterTested: resolved.waterTested === true,
      terrainSampled: resolved.terrainSampled === true,
      doorRuntime: resolved.doorRuntime
        ? Object.freeze({ ...resolved.doorRuntime })
        : null,
    });
  });
}

function createZone299GroundingState({
  spawnGroups,
  spawnGroupSource,
  spawnGroupFallbackReason,
  zone299SpawnGroundingAuthority,
  resolveZone299FinalXY,
}) {
  const manifestSource =
    spawnGroupSource === MOB_SPAWN_GROUP_SOURCE_ZONE299_MANIFEST;
  const manifestProvenanceGroupCount = spawnGroups.filter(
    isZone299ManifestProvenanceGroup,
  ).length;
  const legacyFallback =
    !manifestSource
    && spawnGroupSource === MOB_SPAWN_GROUP_SOURCE_LEGACY
    && spawnGroupFallbackReason === MOB_SPAWN_GROUP_FALLBACK_MANIFEST_MISSING;
  if (!manifestSource && manifestProvenanceGroupCount === 0 && !legacyFallback) {
    return null;
  }
  if (legacyFallback && manifestProvenanceGroupCount === 0) {
    return {
      mode: MOB_ZONE299_GROUNDING_MODE_LEGACY_FALLBACK,
      source: null,
      authority: null,
      resolveFinalXY: null,
      enforceManifestProvenance: false,
      forcedStrictLayout: false,
      pendingGroups: [],
      stats: {
        schema: MOB_ZONE299_SPAWN_GROUNDING_SCHEMA,
        mode: MOB_ZONE299_GROUNDING_MODE_LEGACY_FALLBACK,
        source: null,
        selectionSource: spawnGroupSource,
        fallbackReason: spawnGroupFallbackReason,
        authorityLoaded: false,
        authorityBinding: null,
        finalXYProvider: null,
        forcedStrictLayout: false,
        runtimeOpen: [...ZONE_299_SPAWN_RUNTIME_OPEN],
        originalParityClaimed: false,
      },
    };
  }
  if (
    resolveZone299FinalXY !== null
    && resolveZone299FinalXY !== undefined
    && typeof resolveZone299FinalXY !== 'function'
  ) {
    throw zone299SpawnRuntimeError(
      'ZONE299_SPAWN_FINAL_XY_PROVIDER_INVALID',
      'Zone 299 resolveZone299FinalXY 必须是函数',
    );
  }
  const authorityInjected = zone299SpawnGroundingAuthority !== undefined;
  const authority = authorityInjected
    ? zone299SpawnGroundingAuthority
    : getDefaultZone299SpawnGroundingAuthority();
  if (
    !authority
    || typeof authority.resolveNpcSpawn !== 'function'
    || typeof authority.resolveObjectSpawnById !== 'function'
  ) {
    throw zone299SpawnRuntimeError(
      'ZONE299_SPAWN_AUTHORITY_INVALID',
      'Zone 299 SpawnGrounding 权威对象无效',
    );
  }
  const doorObjectSpawns = auditZone299DoorObjectSpawns(authority);
  const stats = {
    schema: MOB_ZONE299_SPAWN_GROUNDING_SCHEMA,
    mode: MOB_ZONE299_GROUNDING_MODE_MANIFEST,
    source: ZONE_299_SPAWN_GROUNDING_SOURCE,
    selectionSource: spawnGroupSource,
    fallbackReason: spawnGroupFallbackReason,
    authorityLoaded: true,
    authorityBinding: authorityInjected
      ? 'explicit-injection'
      : 'default-source-pinned',
    finalXYProvider: resolveZone299FinalXY
      ? 'explicit-option-world-xy'
      : null,
    forcedStrictLayout: true,
    manifestProvenanceGroups: manifestProvenanceGroupCount,
    validNpcGroups: 0,
    eligibleNpcGroups: 0,
    radiusZeroResolvedGroups: 0,
    radiusZeroMaterialized: 0,
    radiusPositivePendingGroups: 0,
    radiusPositiveProviderGroups: 0,
    explicitFinalXYResolvedSpawns: 0,
    explicitFinalXYMaterialized: 0,
    skippedDoorObjectSpawn: 0,
    skippedDoorGroupIds: [],
    radiusZeroResolvedBySourceChildZone: {},
    radiusPositivePendingBySourceChildZone: {},
    radiusPositiveProviderBySourceChildZone: {},
    doorObjectSpawnsAudited: doorObjectSpawns.length,
    doorObjectSpawns,
    runtimeOpen: [...ZONE_299_SPAWN_RUNTIME_OPEN],
    originalParityClaimed: false,
  };
  return {
    mode: MOB_ZONE299_GROUNDING_MODE_MANIFEST,
    source: ZONE_299_SPAWN_GROUNDING_SOURCE,
    authority,
    resolveFinalXY: resolveZone299FinalXY ?? null,
    enforceManifestProvenance: manifestSource,
    forcedStrictLayout: true,
    pendingGroups: [],
    stats,
  };
}

function selectWeightedCandidate(candidates, totalWeight, random) {
  const roll = Math.min(
    totalWeight,
    1 + Math.floor(unitRandom(random) * totalWeight),
  );
  let prefix = 0;
  for (const candidate of candidates) {
    prefix += candidate.link.weight;
    if (prefix >= roll) {
      return candidate;
    }
  }
  return candidates.at(-1);
}

function createEntity({
  group,
  link,
  mob,
  combatStats,
  appearance: cachedAppearance = null,
  id,
  x,
  y,
  z,
  zResolution = null,
  zone299Grounding = null,
  memberIndex,
  isChief,
  spawnOriginMode,
  materialization,
  patrolNodes,
  strictSpawnLayout,
}) {
  const roles = { ...(link.roles ?? {}) };
  const hasNpcRoles = Object.keys(roles).length > 0;
  const appearance = cachedAppearance
    ?? deriveNpcAppearance(mob, { hasNpcRoles });
  const isGrouped = materialization === MOB_LINKMOB_MATERIALIZATION;
  const placementMode = strictSpawnLayout
    ? MOB_SPAWN_LAYOUT_MODE_STRICT
    : MOB_SPAWN_LAYOUT_MODE_RELAXED;
  const placementSource = strictSpawnLayout
    ? MOB_STRICT_SPAWN_LAYOUT_SOURCE
    : MOB_PRESENTATION_SPACING_SOURCE;
  const placementPolicy = strictSpawnLayout
    ? MOB_STRICT_SPAWN_LAYOUT_POLICY
    : MOB_PRESENTATION_SPACING_POLICY;
  const resolvedZ = finiteNumber(zResolution?.z ?? z) ?? tableSpawnZ(group);
  const resolution = {
    ...(zResolution && typeof zResolution === 'object' ? zResolution : {}),
    z: resolvedZ,
    reason:
      zResolution?.reason
      ?? zResolution?.resolutionReason
      ?? 'legacy-z-fallback',
  };
  const terrainZ = finiteNumber(resolution.terrainZ);
  const sampledWater = typeof resolution.sampledWater === 'boolean'
    ? resolution.sampledWater
    : null;
  const hasManifestProvenance =
    Number.isSafeInteger(group.sourceZoneId)
    && Number.isSafeInteger(group.sourceChildGroupId)
    && Number.isSafeInteger(group.zoneId);
  const entity = {
    id,
    spawnGroupId: group.id,
    npcSpawnId: link.npcSpawnId,
    mobId: link.mobId,
    name: mob.name,
    level: mob.level
      ? { min: mob.level.min, max: mob.level.max }
      : null,
    met: finiteNumber(mob.stats?.met),
    baseHp: mob.resources?.hp ?? null,
    hp: combatStats.maxHp,
    maxHp: combatStats.maxHp,
    selectedLevel: combatStats.selectedLevel,
    armor: combatStats.armor,
    attackMin: combatStats.attackMin,
    attackMax: combatStats.attackMax,
    attackRange: combatStats.attackRange,
    weaponAttackRange: combatStats.weaponAttackRange ?? 0,
    attackRangeSource:
      combatStats.diagnostics?.attackableDistance?.source ?? null,
    attackDelayMs: combatStats.attackDelayMs,
    aggroRange: combatStats.aggroRange,
    chaseRange: combatStats.chaseRange,
    rawAggroRange: finiteNumber(mob.aggroRange),
    rawChaseRange: finiteNumber(mob.chaseRange),
    helpRange: Number.isFinite(Number(mob.helpRange))
      ? Number(mob.helpRange)
      : null,
    runSpeed: finiteNumber(mob.runSpeed),
    wimpyRate: Number.isFinite(Number(mob.wimpyRate))
      ? Number(mob.wimpyRate)
      : null,
    patrolPathId: Number.isFinite(Number(group.patrolPathId))
      ? Number(group.patrolPathId)
      : 0,
    territoryRadius: Number.isFinite(Number(group.territoryRadius))
      ? Number(group.territoryRadius)
      : 0,
    patrolNodes: Array.isArray(patrolNodes) ? patrolNodes : [],
    homeX: x,
    homeY: y,
    homeZ: resolvedZ,
    sourceZoneId: hasManifestProvenance
      ? group.sourceZoneId
      : group.zoneId ?? null,
    ...(hasManifestProvenance
      ? {
          spawnZoneId: group.zoneId,
          sourceChildGroupId: group.sourceChildGroupId,
          sourcePhysicalIndex: Number.isSafeInteger(group.sourcePhysicalIndex)
            ? group.sourcePhysicalIndex
            : null,
          npcSpawnSourcePhysicalIndex:
            Number.isSafeInteger(link.sourcePhysicalIndex)
              ? link.sourcePhysicalIndex
              : null,
        }
      : {}),
    sourceTableX: group.localX,
    sourceTableY: group.localY,
    sourceTableZ: group.z,
    resolvedZ,
    resolutionReason: resolution.reason,
    terrainZ,
    sampledWater,
    zResolution: resolution,
    ...(zone299Grounding
      ? { zone299Grounding: { ...zone299Grounding } }
      : {}),
    sourceTableRadius: group.radius,
    sourceWorldX: finiteNumber(group.x),
    sourceWorldY: finiteNumber(group.y),
    sourceWorldZ: finiteNumber(group.z),
    sourceX: x,
    sourceY: y,
    sourceZ: resolvedZ,
    sourceHomeX: x,
    sourceHomeY: y,
    sourceHomeZ: resolvedZ,
    presentationX: x,
    presentationY: y,
    presentationDeltaX: 0,
    presentationDeltaY: 0,
    presentationDisplacement: 0,
    placementMode,
    placementSource,
    placementPolicy,
    placementSlotKey: id,
    presentationGroupKey: isGrouped ? `spawn:${group.id}` : null,
    presentationGroupAnchor: isGrouped ? isChief : false,
    dirX: 0,
    dirY: 0,
    aiState: 'idle',
    aggroTargetId: null,
    hates: [],
    aiFlags: 0,
    runtimeFlags: 0,
    helpSuppressionCount: 0,
    lastAttackAt: null,
    lastDamagedAt: null,
    lastAttackerId: null,
    x,
    y,
    z: resolvedZ,
    model: mob.model ?? null,
    mobType: mob.type ?? null,
    subclass: mob.subclass ?? null,
    positionType: mob.positionType ?? null,
    hairStyle: appearance.hairStyle,
    beardStyle: appearance.beardStyle,
    hairColor: appearance.hairColor,
    beardColor: appearance.beardColor,
    height: appearance.height,
    modelScale: appearance.modelScale,
    appearance: appearance.appearance,
    respawnSeconds: group.respawnSeconds,
    roles,
    hasNpcRoles,
    sourceHeading: {
      spawnGroup: group.heading,
      npcSpawn: link.heading,
    },
    linkMobFlag: group.linkMobFlag ?? 0,
    linkMobRadius: group.linkMobRadius ?? 0,
    isLinkMob: (group.linkMobFlag ?? 0) !== 0,
    isChief,
    memberIndex,
    spawnOriginMode,
    materialization,
  };
  syncMobMoveSpeed(entity);
  return initializeMobAiState(entity);
}

export class ZoneMobRuntime {
  constructor({
    spawnGroups = [],
    resolveMob = getMob,
    bucketSize = 512,
    random = Math.random,
    now = () => Date.now(),
    maxCircleAttempts = DEFAULT_MAX_CIRCLE_ATTEMPTS,
    initialSpawning = true,
    resolveSpawnZ = defaultResolveSpawnZ,
    resolvePatrolNodes = defaultResolvePatrolNodes,
    disabledGroupIds = [],
    strictSpawnLayout = undefined,
    spawnLayoutOptions = {},
    spawnGroupSource = MOB_SPAWN_GROUP_SOURCE_EXPLICIT,
    spawnGroupFallbackReason = null,
    spawnGroupManifestPath = null,
    spawnGroupManifestSha256 = null,
    zone299SpawnGroundingAuthority = undefined,
    resolveZone299FinalXY = null,
    resolveHateAttributeByte = defaultHateAttributeByte,
    resolveHateTargetFlags = defaultHateTargetFlags,
    resolveHateSpawnB50 = defaultHateSpawnB50,
    resolveAttackerHateBonus = defaultAttackerHateBonus,
    env = process.env,
  } = {}) {
    if (!Number.isFinite(bucketSize) || bucketSize <= 0) {
      throw new Error('Mob 空间桶尺寸必须是正数');
    }
    if (typeof random !== 'function' || typeof now !== 'function') {
      throw new Error('Mob 随机源与时钟必须是函数');
    }
    if (
      !Number.isInteger(maxCircleAttempts)
      || maxCircleAttempts < 1
    ) {
      throw new Error('Mob 圆内落点最大尝试次数必须是正整数');
    }
    if (
      typeof resolveMob !== 'function'
      || typeof resolveSpawnZ !== 'function'
      || typeof resolvePatrolNodes !== 'function'
    ) {
      throw new Error('Mob 解析器、落点高度与巡逻路径函数必须是函数');
    }
    if (
      typeof resolveHateAttributeByte !== 'function'
      || typeof resolveHateTargetFlags !== 'function'
      || typeof resolveHateSpawnB50 !== 'function'
      || typeof resolveAttackerHateBonus !== 'function'
    ) {
      throw new Error('Mob 仇恨字段解析器必须是函数');
    }
    const zone299GroundingState = createZone299GroundingState({
      spawnGroups,
      spawnGroupSource,
      spawnGroupFallbackReason,
      zone299SpawnGroundingAuthority,
      resolveZone299FinalXY,
    });

    this.bucketSize = bucketSize;
    this.resolveMob = resolveMob;
    this.mobCache = new Map();
    this.combatStatsCache = new Map();
    this.npcAppearanceCache = new Map();
    this.random = random;
    this.now = now;
    this.maxCircleAttempts = maxCircleAttempts;
    this.resolveSpawnZ = resolveSpawnZ;
    this.resolvePatrolNodes = resolvePatrolNodes;
    this.resolveHateAttributeByte = resolveHateAttributeByte;
    this.resolveHateTargetFlags = resolveHateTargetFlags;
    this.resolveHateSpawnB50 = resolveHateSpawnB50;
    this.resolveAttackerHateBonus = resolveAttackerHateBonus;
    this.zone299GroundingState = zone299GroundingState;
    this.strictSpawnLayout = zone299GroundingState?.forcedStrictLayout
      ? true
      : resolveStrictSpawnLayoutOption(strictSpawnLayout, env);
    this.spawnLayoutOptions = spawnLayoutOptions ?? {};
    this.presentationLayout = null;
    this.presentationSlots = new Map();
    this.spawnLayoutInitialized = this.strictSpawnLayout;
    this.buckets = new Map();
    this.activeById = new Map();
    this.aggroEntityIds = new Set();
    this.groups = new Map();
    this.aiTick = 0;
    this.disabledGroupIds = new Set(
      Array.from(disabledGroupIds, (groupId) => Number(groupId)),
    );
    this.stats = {
      sourceGroups: spawnGroups.length,
      spawnGroupSource,
      spawnGroupFallbackReason,
      spawnGroupManifestPath,
      spawnGroupManifestSha256,
      weightedNpcGroups: 0,
      linkMobGroups: 0,
      linkMobMembers: 0,
      spawnableGroups: 0,
      spawnCapacityEntities: 0,
      materialized: 0,
      materializedWithNpcRoles: 0,
      materializedWithoutNpcRoles: 0,
      activeWeightedGroups: 0,
      activeLinkMobGroups: 0,
      activeLinkMobEntities: 0,
      selectedRule: MOB_MATERIALIZATION_POLICY,
      normalMaterialization: MOB_MATERIALIZATION,
      linkMobMaterialization: MOB_LINKMOB_MATERIALIZATION,
      skippedNonNpc: 0,
      skippedNoMobLink: 0,
      ...(zone299GroundingState?.mode
        === MOB_ZONE299_GROUNDING_MODE_MANIFEST
        ? { skippedDoorObjectSpawn: 0 }
        : {}),
      skippedInvalidCoordinate: 0,
      skippedEvent: 0,
      skippedMissingMob: 0,
      skippedInvalidWeight: 0,
      invalidMobCandidates: 0,
      invalidWeightCandidates: 0,
      initialSpawns: 0,
      respawns: 0,
      deaths: 0,
      disabledGroups: 0,
      hateRecords: 0,
      hateDecayTicks: 0,
      hateDecayNodes: 0,
      hateDecaySkippedMissingMet: 0,
      hateDecaySkippedMissingTarget: 0,
      hateDecaySkippedInvalidTarget: 0,
      hateDecayModifierMode: MOB_HATE_DECAY_MODIFIER_MODE,
      hateSelectionTicks: 0,
      hateTargetSwitches: 0,
      hateSelectionDefectTicks: 0,
      hateSelectionSkippedMissingTarget: 0,
      hateSelectionMode: MOB_HATE_SELECTION_MODE,
      hateFieldMappingMode: MOB_HATE_FIELD_MAPPING_MODE,
      hateAttributeByteSource: resolveHateAttributeByte
        === defaultHateAttributeByte
        ? MOB_HATE_COMPAT_DEFAULT_SOURCE
        : MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
      hateTargetFlagsSource: resolveHateTargetFlags
        === defaultHateTargetFlags
        ? MOB_HATE_COMPAT_DEFAULT_SOURCE
        : MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
      hateSpawnB50Source: resolveHateSpawnB50 === defaultHateSpawnB50
        ? MOB_HATE_RUNTIME_DERIVED_SOURCE
        : MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
      hateAttackerBonusSource: resolveAttackerHateBonus
        === defaultAttackerHateBonus
        ? MOB_HATE_COMPAT_DEFAULT_SOURCE
        : MOB_HATE_EXPLICIT_RESOLVER_SOURCE,
      hateNodesCleared: 0,
      linkMobHelpTriggers: 0,
      linkMobHelpSwitches: 0,
      linkMobHelpHateOnly: 0,
      linkMobHelpPassiveSkipped: 0,
      spawnLayoutMode: this.strictSpawnLayout
        ? MOB_SPAWN_LAYOUT_MODE_STRICT
        : MOB_SPAWN_LAYOUT_MODE_RELAXED,
      spawnLayoutSource: this.strictSpawnLayout
        ? MOB_STRICT_SPAWN_LAYOUT_SOURCE
        : MOB_PRESENTATION_SPACING_SOURCE,
      spawnLayoutPolicy: this.strictSpawnLayout
        ? MOB_STRICT_SPAWN_LAYOUT_POLICY
        : MOB_PRESENTATION_SPACING_POLICY,
      spawnLayoutMovedEntities: 0,
      spawnLayoutMaxDisplacement: 0,
      spawnLayoutMeanMovedDisplacement: 0,
      spawnLayoutIterations: 0,
      spawnLayoutRigidGroups: 0,
      spawnLayoutOverlapPairsBefore: 0,
      spawnLayoutOverlapPairsAfter: 0,
      spawnLayoutMaxOverlapBefore: 0,
      spawnLayoutMaxOverlapAfter: 0,
      spawnLayoutSlotReuses: 0,
      spawnLayoutUnplacedEntities: 0,
      ...(zone299GroundingState
        ? { zone299Grounding: zone299GroundingState.stats }
        : {}),
    };

    for (const group of spawnGroups) {
      this.registerGroup(group);
    }
    if (initialSpawning) {
      this.tick(this.now());
    }
  }

  get entities() {
    return Array.from(this.activeById.values()).sort(compareEntities);
  }

  resolveMobCached(mobId) {
    const key = String(mobId);
    if (this.mobCache.has(key)) {
      return this.mobCache.get(key);
    }
    const mob = this.resolveMob(mobId);
    this.mobCache.set(key, mob);
    return mob;
  }

  combatStatsFor(mobId, mob) {
    const key = String(mob.id ?? mob.mobId ?? mobId ?? '');
    if (this.combatStatsCache.has(key)) {
      return this.combatStatsCache.get(key);
    }
    const stats = getMobCombatStats(mob, DETERMINISTIC_MOB_SCALE_RANDOM);
    this.combatStatsCache.set(key, stats);
    return stats;
  }

  appearanceFor(mobId, mob, hasNpcRoles) {
    const resolvedMobId = mob.id ?? mob.mobId ?? mobId ?? '';
    const key = `${resolvedMobId}:${hasNpcRoles ? 1 : 0}`;
    if (this.npcAppearanceCache.has(key)) {
      return this.npcAppearanceCache.get(key);
    }
    const appearance = deriveNpcAppearance(mob, { hasNpcRoles });
    this.npcAppearanceCache.set(key, appearance);
    return appearance;
  }

  getZone299PendingGroups() {
    const state = this.zone299GroundingState;
    if (!state || state.pendingGroups.length === 0) {
      return [];
    }
    return [...state.pendingGroups];
  }

  getZone299GroundingDiagnostics() {
    const state = this.zone299GroundingState;
    if (!state) {
      return null;
    }
    const stats = state.stats;
    return {
      ...stats,
      ...(Object.hasOwn(stats, 'skippedDoorGroupIds')
        ? { skippedDoorGroupIds: [...stats.skippedDoorGroupIds] }
        : {}),
      ...(Object.hasOwn(stats, 'radiusZeroResolvedBySourceChildZone')
        ? {
            radiusZeroResolvedBySourceChildZone: {
              ...stats.radiusZeroResolvedBySourceChildZone,
            },
          }
        : {}),
      ...(Object.hasOwn(stats, 'radiusPositivePendingBySourceChildZone')
        ? {
            radiusPositivePendingBySourceChildZone: {
              ...stats.radiusPositivePendingBySourceChildZone,
            },
          }
        : {}),
      ...(Object.hasOwn(stats, 'radiusPositiveProviderBySourceChildZone')
        ? {
            radiusPositiveProviderBySourceChildZone: {
              ...stats.radiusPositiveProviderBySourceChildZone,
            },
          }
        : {}),
      ...(Object.hasOwn(stats, 'doorObjectSpawns')
        ? {
            doorObjectSpawns: stats.doorObjectSpawns.map((entry) => ({
              ...entry,
              expected: { ...entry.expected },
              positionWorld: { ...entry.positionWorld },
              positionClient: entry.positionClient
                ? { ...entry.positionClient }
                : null,
              doorRuntime: entry.doorRuntime
                ? { ...entry.doorRuntime }
                : null,
            })),
          }
        : {}),
      ...(Object.hasOwn(stats, 'runtimeOpen')
        ? { runtimeOpen: [...stats.runtimeOpen] }
        : {}),
      pendingGroups: [...state.pendingGroups],
    };
  }

  resolveZone299SpawnOrigin(state) {
    const groundingState = this.zone299GroundingState;
    const registration = state.zone299Grounding;
    if (!groundingState?.authority || !registration) {
      throw zone299SpawnRuntimeError(
        'ZONE299_SPAWN_GROUNDING_UNAVAILABLE',
        `Zone 299 SpawnGroup ${state.group.id} 缺少 E205 权威绑定`,
        { groupId: state.group.id },
      );
    }
    let resolution = null;
    let spawnKind = null;
    let originMode = null;
    if (registration.kind === 'stored-resolution') {
      resolution = registration.initialResolution;
      spawnKind = registration.spawnKind ?? 'authority-resolved';
      originMode = spawnKind === 'radius-zero'
        ? 'zone299-e205-radius-zero'
        : 'zone299-e205-authority-resolved';
    } else {
      if (typeof groundingState.resolveFinalXY !== 'function') {
        throw zone299SpawnRuntimeError(
          'ZONE299_SPAWN_FINAL_XY_PROVIDER_REQUIRED',
          `Zone 299 SpawnGroup ${state.group.id} 缺少 final XY provider`,
          { groupId: state.group.id },
        );
      }
      const finalXY = groundingState.resolveFinalXY(state.group);
      if (finalXY === null || finalXY === undefined) {
        throw zone299SpawnRuntimeError(
          'ZONE299_SPAWN_FINAL_XY_MISSING',
          `Zone 299 SpawnGroup ${state.group.id} final XY provider 返回空值`,
          { groupId: state.group.id },
        );
      }
      resolution = groundingState.authority.resolveNpcSpawn(state.group, {
        finalXY,
        includeCenterDiagnostic: false,
      });
      if (
        resolution?.resolved !== true
        || finiteNumber(resolution?.z) === null
        || finiteNumber(resolution?.position?.x) === null
        || finiteNumber(resolution?.position?.y) === null
        || finiteNumber(resolution?.position?.z) === null
      ) {
        throw zone299SpawnRuntimeError(
          'ZONE299_SPAWN_FINAL_XY_UNRESOLVED',
          `Zone 299 SpawnGroup ${state.group.id} final XY 未能解析落点`,
          {
            groupId: state.group.id,
            branch: resolution?.branch ?? null,
          },
        );
      }
      spawnKind = 'explicit-final-xy';
      originMode = 'zone299-e205-explicit-final-xy';
      groundingState.stats.explicitFinalXYResolvedSpawns += 1;
    }
    const localPosition = zone299WorldToParentLocal(resolution.position);
    if (
      !Number.isFinite(localPosition.x)
      || !Number.isFinite(localPosition.y)
    ) {
      throw zone299SpawnRuntimeError(
        'ZONE299_SPAWN_LOCAL_POSITION_INVALID',
        `Zone 299 SpawnGroup ${state.group.id} 局部坐标转换失败`,
        { groupId: state.group.id },
      );
    }
    const zResolution = createZone299ZResolution(
      resolution,
      state.group,
    );
    return {
      x: localPosition.x,
      y: localPosition.y,
      zResolution,
      zone299Grounding: createZone299GroundingSnapshot(
        zResolution,
        spawnKind,
      ),
      originMode,
    };
  }

  recordZone299Materialization(entity, delta) {
    const stats = this.zone299GroundingState?.stats;
    const spawnKind = entity?.zone299Grounding?.spawnKind;
    if (!stats || !spawnKind) {
      return;
    }
    if (spawnKind === 'radius-zero') {
      stats.radiusZeroMaterialized += delta;
    } else if (spawnKind === 'explicit-final-xy') {
      stats.explicitFinalXYMaterialized += delta;
    }
  }

  resolvePlacementZ(entity, x, y) {
    if (
      entity.zone299Grounding?.source === ZONE_299_SPAWN_GROUNDING_SOURCE
    ) {
      const grounding = entity.zone299Grounding;
      const preservedZ = finiteNumber(grounding.positionWorld?.z)
        ?? finiteNumber(entity.resolvedZ ?? entity.z)
        ?? 0;
      return {
        schema: grounding.schema,
        source: ZONE_299_SPAWN_GROUNDING_SOURCE,
        branch: grounding.branch,
        spawnKind: grounding.spawnKind,
        reason: MOB_ZONE299_POST_SPAWN_Z_REASON,
        resolved: true,
        z: preservedZ,
        tableZ: finiteNumber(entity.sourceTableZ) ?? 0,
        roundedRadius: grounding.roundedRadius,
        hasHeightmap: grounding.hasHeightmap,
        finalXYWorld: grounding.finalXYWorld
          ? { ...grounding.finalXYWorld }
          : null,
        positionWorld: {
          x: x + ZONE_299_PARENT_BOUNDS.minX,
          y: y + ZONE_299_PARENT_BOUNDS.minY,
          z: preservedZ,
        },
        terrainZ: grounding.terrainZ,
        sampledWater: grounding.sampledWater,
        terrainSampled: grounding.terrainSampled,
        waterTested: grounding.waterTested,
        x87RoundingStatus: grounding.x87RoundingStatus,
        postSpawnGroundingStatus: 'open',
      };
    }
    const state = this.groups.get(entity.spawnGroupId);
    if (!state) {
      return {
        source: MOB_SPAWN_Z_RESOLUTION_SOURCE,
        z: finiteNumber(entity.resolvedZ ?? entity.z)
          ?? finiteNumber(entity.sourceTableZ)
          ?? 0,
        reason: 'missing-spawn-group',
        terrainZ: null,
        sampledWater: null,
      };
    }
    return resolveSpawnZ(this.resolveSpawnZ, x, y, state.group);
  }

  applyResolvedZ(entity, resolution) {
    const z = finiteNumber(resolution?.z)
      ?? finiteNumber(entity.sourceTableZ)
      ?? finiteNumber(entity.z)
      ?? 0;
    const reason =
      resolution?.reason
      ?? resolution?.resolutionReason
      ?? null;
    entity.z = z;
    entity.resolvedZ = z;
    entity.resolutionReason = reason;
    entity.terrainZ = finiteNumber(resolution?.terrainZ);
    entity.sampledWater = typeof resolution?.sampledWater === 'boolean'
      ? resolution.sampledWater
      : null;
    entity.zResolution = {
      ...(resolution && typeof resolution === 'object' ? resolution : {}),
      z,
      reason,
    };
    return z;
  }

  applyPlacementCoordinates(entity, x, y) {
    const resolution = this.resolvePlacementZ(entity, x, y);
    entity.x = x;
    entity.y = y;
    entity.homeX = x;
    entity.homeY = y;
    entity.homeZ = this.applyResolvedZ(entity, resolution);
    entity.presentationX = x;
    entity.presentationY = y;
    const deltaX = x - entity.sourceX;
    const deltaY = y - entity.sourceY;
    entity.presentationDeltaX = round(deltaX);
    entity.presentationDeltaY = round(deltaY);
    entity.presentationDisplacement = round(Math.hypot(deltaX, deltaY));
  }

  initializeSpawnLayout() {
    if (this.spawnLayoutInitialized) return this.presentationLayout;
    if (this.activeById.size === 0) return null;
    const layout = buildMobPresentationLayout(
      this.entities,
      this.spawnLayoutOptions,
    );
    const entriesById = new Map(
      layout.entries.map((entry) => [entry.id ?? entry.key, entry]),
    );
    const slots = new Map();
    for (const entity of this.activeById.values()) {
      const entry = entriesById.get(entity.id);
      if (!entry) {
        this.stats.spawnLayoutUnplacedEntities += 1;
        continue;
      }
      const x = entry.adjusted ? entry.presentationX : entity.sourceX;
      const y = entry.adjusted ? entry.presentationY : entity.sourceY;
      this.applyPlacementCoordinates(entity, x, y);
      entity.placementMode = MOB_SPAWN_LAYOUT_MODE_RELAXED;
      entity.placementSource = MOB_PRESENTATION_SPACING_SOURCE;
      entity.placementPolicy = MOB_PRESENTATION_SPACING_POLICY;
      slots.set(entity.id, { x, y });
    }
    this.presentationSlots = slots;
    this.presentationLayout = layout;
    this.rebuildBuckets();
    this.stats.spawnLayoutMovedEntities = layout.diagnostics.movedCount;
    this.stats.spawnLayoutMaxDisplacement =
      layout.diagnostics.maxDisplacement;
    this.stats.spawnLayoutMeanMovedDisplacement =
      layout.diagnostics.meanMovedDisplacement;
    this.stats.spawnLayoutIterations = layout.diagnostics.iterationsRun;
    this.stats.spawnLayoutRigidGroups =
      layout.diagnostics.rigidGroupCount;
    this.stats.spawnLayoutOverlapPairsBefore =
      layout.diagnostics.initialOverlapPairs;
    this.stats.spawnLayoutOverlapPairsAfter =
      layout.diagnostics.remainingOverlapPairs;
    this.stats.spawnLayoutMaxOverlapBefore =
      layout.diagnostics.initialMaxOverlap;
    this.stats.spawnLayoutMaxOverlapAfter =
      layout.diagnostics.remainingMaxOverlap;
    this.spawnLayoutInitialized = true;
    return layout;
  }

  applyCachedSpawnSlot(entity) {
    if (
      this.strictSpawnLayout
      || !this.spawnLayoutInitialized
      || this.presentationSlots.size === 0
    ) {
      return false;
    }
    const slot = this.presentationSlots.get(entity.id);
    if (!slot) {
      this.stats.spawnLayoutUnplacedEntities += 1;
      return false;
    }
    this.applyPlacementCoordinates(entity, slot.x, slot.y);
    entity.placementMode = MOB_SPAWN_LAYOUT_MODE_RELAXED;
    entity.placementSource = MOB_PRESENTATION_SPACING_SOURCE;
    entity.placementPolicy = MOB_PRESENTATION_SPACING_POLICY;
    this.stats.spawnLayoutSlotReuses += 1;
    return true;
  }

  registerGroup(group) {
    if (group.type !== 'SPAWN_NPC') {
      this.stats.skippedNonNpc += 1;
      return;
    }
    if (!Array.isArray(group.mobs) || group.mobs.length === 0) {
      this.stats.skippedNoMobLink += 1;
      return;
    }
    if (
      !validCoordinate(group.localX)
      || !validCoordinate(group.localY)
      || !validCoordinate(group.z)
    ) {
      this.stats.skippedInvalidCoordinate += 1;
      return;
    }
    if ((group.eventId ?? 0) !== 0) {
      this.stats.skippedEvent += 1;
      return;
    }

    const mobLinks = [];
    for (const link of group.mobs) {
      const mob = this.resolveMobCached(link.mobId);
      if (!mob?.name) {
        this.stats.invalidMobCandidates += 1;
        continue;
      }
      mobLinks.push({ link, mob });
    }
    if (mobLinks.length === 0) {
      this.stats.skippedMissingMob += 1;
      return;
    }

    const isLinkMob = (group.linkMobFlag ?? 0) !== 0;
    let candidates = mobLinks;
    let totalWeight = 0;
    if (!isLinkMob) {
      candidates = mobLinks.filter(
        ({ link }) => Number.isFinite(link.weight) && link.weight > 0,
      );
      this.stats.invalidWeightCandidates += mobLinks.length - candidates.length;
      totalWeight = candidates.reduce((sum, { link }) => sum + link.weight, 0);
      if (candidates.length === 0 || totalWeight <= 0) {
        this.stats.skippedInvalidWeight += 1;
        return;
      }
    }

    const groundingState = this.zone299GroundingState;
    const manifestGrounded =
      groundingState?.mode === MOB_ZONE299_GROUNDING_MODE_MANIFEST;
    const hasManifestProvenance = isZone299ManifestProvenanceGroup(group);
    if (
      manifestGrounded
      && groundingState.enforceManifestProvenance
      && !hasManifestProvenance
    ) {
      throw zone299SpawnRuntimeError(
        'ZONE299_SPAWN_GROUP_PROVENANCE_MISSING',
        `Zone 299 清单 SpawnGroup ${group.id} 缺少子区来源字段`,
        { groupId: group.id ?? null },
      );
    }
    let zone299Registration = null;
    if (manifestGrounded && hasManifestProvenance) {
      groundingState.stats.validNpcGroups += 1;
      if (ZONE_299_DOOR_SPAWN_GROUP_IDS.has(Number(group.id))) {
        this.stats.skippedDoorObjectSpawn += 1;
        groundingState.stats.skippedDoorObjectSpawn += 1;
        groundingState.stats.skippedDoorGroupIds.push(group.id);
        return;
      }
      groundingState.stats.eligibleNpcGroups += 1;
      if (isLinkMob) {
        throw zone299SpawnRuntimeError(
          'ZONE299_SPAWN_LINKMOB_RUNTIME_OPEN',
          `Zone 299 LinkMob SpawnGroup ${group.id} 的成员落点尚未闭合`,
          { groupId: group.id },
        );
      }
      const resolution = groundingState.authority.resolveNpcSpawn(group, {
        includeCenterDiagnostic: false,
      });
      if (resolution?.resolved !== true) {
        if (!groundingState.resolveFinalXY) {
          const pending = describeZone299PendingGroup(group, resolution);
          groundingState.pendingGroups.push(pending);
          groundingState.stats.radiusPositivePendingGroups += 1;
          incrementChildCount(
            groundingState.stats.radiusPositivePendingBySourceChildZone,
            group.sourceZoneId,
          );
          return;
        }
        groundingState.stats.radiusPositiveProviderGroups += 1;
        incrementChildCount(
          groundingState.stats.radiusPositiveProviderBySourceChildZone,
          group.sourceZoneId,
        );
        zone299Registration = {
          kind: 'explicit-final-xy',
          initialResolution: null,
          spawnKind: 'explicit-final-xy',
        };
      } else if (resolution.branch === 'radius-zero-preserve-table-z') {
        groundingState.stats.radiusZeroResolvedGroups += 1;
        incrementChildCount(
          groundingState.stats.radiusZeroResolvedBySourceChildZone,
          group.sourceZoneId,
        );
        zone299Registration = {
          kind: 'stored-resolution',
          initialResolution: resolution,
          spawnKind: 'radius-zero',
        };
      } else {
        zone299Registration = {
          kind: 'stored-resolution',
          initialResolution: resolution,
          spawnKind: 'authority-resolved',
        };
      }
    }

    const state = {
      group,
      groupId: group.id,
      kind: isLinkMob ? 'linkmob' : 'weighted',
      candidates,
      totalWeight,
      activeIds: new Set(),
      lastRefreshAt: 0,
      lastDeathAtMs: null,
      disabled: this.disabledGroupIds.has(Number(group.id)),
      hasSpawned: false,
      respawnSeconds: Number.isFinite(group.respawnSeconds)
        ? Math.max(0, group.respawnSeconds)
        : 0,
      ...(zone299Registration
        ? { zone299Grounding: zone299Registration }
        : {}),
    };
    this.groups.set(group.id, state);
    this.stats.spawnableGroups += 1;
    this.stats.spawnCapacityEntities += isLinkMob ? candidates.length : 1;
    if (isLinkMob) {
      this.stats.linkMobGroups += 1;
      this.stats.linkMobMembers += candidates.length;
    } else {
      this.stats.weightedNpcGroups += 1;
    }
    if (state.disabled) {
      this.stats.disabledGroups += 1;
    }
  }

  addToBucket(entity) {
    const key = bucketKey(entity.x, entity.y, this.bucketSize);
    const bucket = this.buckets.get(key) ?? new Set();
    bucket.add(entity);
    this.buckets.set(key, bucket);
  }

  rebuildBuckets() {
    this.buckets.clear();
    for (const entity of this.activeById.values()) {
      this.addToBucket(entity);
    }
  }

  removeFromBucket(entity) {
    const key = bucketKey(entity.x, entity.y, this.bucketSize);
    const bucket = this.buckets.get(key);
    if (!bucket) {
      return;
    }
    bucket.delete(entity);
    if (bucket.size === 0) {
      this.buckets.delete(key);
    }
  }

  addActiveEntity(state, entity) {
    const wasInactive = state.activeIds.size === 0;
    state.activeIds.add(entity.id);
    this.activeById.set(entity.id, entity);
    this.addToBucket(entity);
    this.stats.materialized += 1;
    if (entity.hasNpcRoles) {
      this.stats.materializedWithNpcRoles += 1;
    } else {
      this.stats.materializedWithoutNpcRoles += 1;
    }
    this.recordZone299Materialization(entity, 1);
    if (state.kind === 'linkmob') {
      this.stats.activeLinkMobEntities += 1;
      if (wasInactive) {
        this.stats.activeLinkMobGroups += 1;
      }
    } else if (wasInactive) {
      this.stats.activeWeightedGroups += 1;
    }
  }

  sampleFollowerOrigin(chiefOrigin, state) {
    const sample = sampleCircle(
      chiefOrigin.x,
      chiefOrigin.y,
      state.group.linkMobRadius,
      this.random,
      this.maxCircleAttempts,
    );
    return {
      x: sample.x,
      y: sample.y,
      mode: sample.mode === 'center' ? 'chief-center' : 'chief-circle',
    };
  }

  spawnGroup(state) {
    const patrolNodes = (
      Number(state.group.patrolPathId) > 0
        ? this.resolvePatrolNodes(state.group)
        : []
    );
    if (state.kind === 'linkmob') {
      const chiefSample = sampleCircle(
        state.group.localX,
        state.group.localY,
        state.group.radius,
        this.random,
        this.maxCircleAttempts,
      );
      const chiefOrigin = {
        x: chiefSample.x,
        y: chiefSample.y,
        mode: chiefSample.mode === 'center' ? 'center' : 'group-circle',
      };
      state.candidates.forEach(({ link, mob }, memberIndex) => {
        const origin = memberIndex === 0
          ? chiefOrigin
          : this.sampleFollowerOrigin(chiefOrigin, state);
        const hasNpcRoles = Object.keys(link.roles ?? {}).length > 0;
        const zResolution = resolveSpawnZ(
          this.resolveSpawnZ,
          origin.x,
          origin.y,
          state.group,
        );
        const entity = createEntity({
          group: state.group,
          link,
          mob,
          combatStats: this.combatStatsFor(link.mobId, mob),
          appearance: this.appearanceFor(link.mobId, mob, hasNpcRoles),
          id: `mob:${state.group.id}:${link.npcSpawnId}`,
          x: origin.x,
          y: origin.y,
          z: zResolution.z,
          zResolution,
          memberIndex,
          isChief: memberIndex === 0,
          spawnOriginMode: origin.mode,
          materialization: MOB_LINKMOB_MATERIALIZATION,
          patrolNodes,
          strictSpawnLayout: this.strictSpawnLayout,
        });
        this.applyCachedSpawnSlot(entity);
        this.addActiveEntity(state, entity);
      });
    } else {
      const { link, mob } = selectWeightedCandidate(
        state.candidates,
        state.totalWeight,
        this.random,
      );
      const zone299Spawn = state.zone299Grounding
        ? this.resolveZone299SpawnOrigin(state)
        : null;
      const origin = zone299Spawn
        ? {
            x: zone299Spawn.x,
            y: zone299Spawn.y,
            mode: zone299Spawn.originMode,
          }
        : sampleCircle(
            state.group.localX,
            state.group.localY,
            state.group.radius,
            this.random,
            this.maxCircleAttempts,
          );
      const hasNpcRoles = Object.keys(link.roles ?? {}).length > 0;
      const zResolution = zone299Spawn
        ? zone299Spawn.zResolution
        : resolveSpawnZ(
            this.resolveSpawnZ,
            origin.x,
            origin.y,
            state.group,
          );
      const entity = createEntity({
        group: state.group,
        link,
        mob,
        combatStats: this.combatStatsFor(link.mobId, mob),
        appearance: this.appearanceFor(link.mobId, mob, hasNpcRoles),
        id: `mob:${state.group.id}`,
        x: origin.x,
        y: origin.y,
        z: zResolution.z,
        zResolution,
        zone299Grounding: zone299Spawn?.zone299Grounding ?? null,
        memberIndex: 0,
        isChief: false,
        spawnOriginMode: zone299Spawn
          ? origin.mode
          : origin.mode === 'center'
            ? 'center'
            : 'group-circle',
        materialization: MOB_MATERIALIZATION,
        patrolNodes,
        strictSpawnLayout: this.strictSpawnLayout,
      });
      this.applyCachedSpawnSlot(entity);
      this.addActiveEntity(state, entity);
    }

    if (state.hasSpawned) {
      this.stats.respawns += 1;
    } else {
      state.hasSpawned = true;
      this.stats.initialSpawns += 1;
    }
  }

  tick(nowMs = this.now()) {
    if (!Number.isFinite(nowMs)) {
      throw new Error('Mob 刷新时间无效');
    }
    const nowSeconds = Math.floor(nowMs / 1000);
    let spawnedGroups = 0;
    let spawnedEntities = 0;
    for (const state of this.groups.values()) {
      if (
        state.activeIds.size > 0
        || state.disabled
        || state.respawnSeconds > nowSeconds - state.lastRefreshAt
      ) {
        continue;
      }
      const before = this.activeById.size;
      this.spawnGroup(state);
      spawnedGroups += 1;
      spawnedEntities += this.activeById.size - before;
    }
    if (!this.spawnLayoutInitialized && this.activeById.size > 0) {
      this.initializeSpawnLayout();
    }
    return {
      spawnedGroups,
      spawnedEntities,
      activeEntities: this.activeById.size,
    };
  }

  advanceTo(nowMs = this.now()) {
    return this.tick(nowMs);
  }

  killEntity(entityId, atMs = this.now()) {
    if (!Number.isFinite(atMs)) {
      throw new Error('Mob 死亡时间无效');
    }
    const entity = this.activeById.get(entityId);
    if (!entity) {
      return false;
    }
    const state = this.groups.get(entity.spawnGroupId);
    if (!state) {
      return false;
    }
    clearMobCombatState(entity);
    this.activeById.delete(entity.id);
    this.aggroEntityIds.delete(entity.id);
    this.removeFromBucket(entity);
    state.activeIds.delete(entity.id);
    state.lastRefreshAt = Math.floor(atMs / 1000);
    state.lastDeathAtMs = atMs;
    this.stats.materialized -= 1;
    if (entity.hasNpcRoles) {
      this.stats.materializedWithNpcRoles -= 1;
    } else {
      this.stats.materializedWithoutNpcRoles -= 1;
    }
    this.recordZone299Materialization(entity, -1);
    if (state.kind === 'linkmob') {
      this.stats.activeLinkMobEntities -= 1;
      if (state.activeIds.size === 0) {
        this.stats.activeLinkMobGroups -= 1;
      }
    } else if (state.activeIds.size === 0) {
      this.stats.activeWeightedGroups -= 1;
    }
    this.stats.deaths += 1;
    return true;
  }

  getEntity(entityId) {
    return this.activeById.get(entityId) ?? null;
  }

  moveEntity(entityId, x, y) {
    if (!validCoordinate(x) || !validCoordinate(y)) {
      throw new Error('Mob 移动坐标无效');
    }
    const entity = this.activeById.get(entityId);
    if (!entity) {
      return null;
    }
    if (entity.x !== x || entity.y !== y) {
      this.removeFromBucket(entity);
      entity.x = x;
      entity.y = y;
      this.addToBucket(entity);
    }
    const resolution = this.resolvePlacementZ(entity, x, y);
    this.applyResolvedZ(entity, resolution);
    return entity;
  }

  reconcileMovedEntity(entity, previousX, previousY) {
    if (!entity || !validCoordinate(entity.x) || !validCoordinate(entity.y)) {
      return false;
    }
    const previousKey = bucketKey(previousX, previousY, this.bucketSize);
    const currentKey = bucketKey(entity.x, entity.y, this.bucketSize);
    if (previousKey !== currentKey) {
      const previousBucket = this.buckets.get(previousKey);
      if (previousBucket) {
        previousBucket.delete(entity);
        if (previousBucket.size === 0) {
          this.buckets.delete(previousKey);
        }
      }
      this.addToBucket(entity);
    }
    const resolution = this.resolvePlacementZ(entity, entity.x, entity.y);
    this.applyResolvedZ(entity, resolution);
    return true;
  }

  recordHateAgainst(entity, targetId, {
    totalDamage = null,
    appliedDamage = null,
    attackerHateBonus = MOB_HATE_DEFAULT_ATTACKER_BONUS,
  } = {}) {
    if (
      !entity
      || targetId === null
      || targetId === undefined
      || targetId === ''
    ) {
      return null;
    }
    const hates = Array.isArray(entity.hates) ? entity.hates : [];
    const result = recordHostileHateAction({
      targetId,
      hates,
      totalDamage,
      appliedDamage,
      attackerHateBonus,
    });
    entity.hates = result.hates;
    if (result.created) {
      this.stats.hateRecords += 1;
    }
    return result;
  }

  selectHateTarget({
    entity,
    profile,
    playersById,
    isEligible,
  }) {
    if (!Array.isArray(entity.hates) || entity.hates.length === 0) {
      return null;
    }
    const candidates = [];
    let skippedMissingTarget = 0;
    for (let index = entity.hates.length - 1; index >= 0; index -= 1) {
      const node = entity.hates[index];
      if (!node) continue;
      const target = playersById.get(String(node.targetId));
      if (!target) {
        skippedMissingTarget += 1;
        continue;
      }
      const targetX = finiteNumber(target.x);
      const targetY = finiteNumber(target.y);
      const targetZ = finiteNumber(target.z) ?? 0;
      const rawHate = finiteNumber(node.rawHate ?? node.finalHate);
      const finalHate = finiteNumber(node.finalHate ?? node.rawHate);
      if (
        targetX === null
        || targetY === null
        || rawHate === null
        || finalHate === null
      ) {
        continue;
      }
      const targetHp = finiteNumber(target.hp);
      candidates.push({
        id: target.id,
        x: targetX,
        y: targetY,
        z: targetZ,
        hostile: Boolean(isEligible?.(target)),
        alive: !target.dead && targetHp !== null && targetHp > 0,
        flags: this.resolveHateTargetFlags(target, entity),
        rawHate,
        finalHate,
      });
    }
    this.stats.hateSelectionTicks += 1;
    this.stats.hateSelectionSkippedMissingTarget += skippedMissingTarget;
    const spawnB50 = this.resolveHateSpawnB50(entity);
    const spawnB50Source = this.resolveHateSpawnB50 !== defaultHateSpawnB50
      ? MOB_HATE_EXPLICIT_RESOLVER_SOURCE
      : finiteNumber(entity.runSpeed) === null
        ? MOB_HATE_MISSING_RUN_SPEED_SOURCE
        : MOB_HATE_RUNTIME_DERIVED_SOURCE;
    const selfZ = finiteNumber(entity.z) ?? 0;
    const selection = findMaxHateTarget({
      candidates,
      self: {
        x: entity.x,
        y: entity.y,
        z: selfZ,
      },
      spawnB50,
      scaledAggroRange: profile.aggroRadius,
      scaledChaseRange: profile.chaseRadius,
      rejectedFlagMask: HATE_REJECTED_TARGET_FLAGS,
    });
    if (selection.defectApplied) {
      this.stats.hateSelectionDefectTicks += 1;
    }
    const previousTargetId = entity.aggroTargetId ?? null;
    if (
      selection.selectedId !== null
      && String(selection.selectedId) !== String(previousTargetId ?? '')
    ) {
      this.stats.hateTargetSwitches += 1;
    }
    entity.lastHateSelection = {
      aiTick: this.aiTick,
      previousTargetId,
      selectedTargetId: selection.selectedId,
      mode: selection.mode,
      spawnB50,
      spawnB50Source,
      bestHate: selection.bestHate,
      eligibleCount: selection.eligibleCount,
      distanceBaseline: selection.distanceBaseline,
      defectApplied: selection.defectApplied,
    };
    return selection.selectedId;
  }

  applyLinkMobHelpTrigger(entity, targetId) {
    if (
      !entity
      || targetId === null
      || targetId === undefined
      || targetId === ''
    ) {
      return null;
    }
    const state = this.groups.get(entity.spawnGroupId);
    if (!state || state.kind !== 'linkmob') {
      return null;
    }
    const members = Array.from(state.activeIds, (memberId) => (
      this.activeById.get(String(memberId))
    ))
      .filter(Boolean)
      .sort(compareEntities);
    const plan = planLinkMobHelp({
      selfId: entity.id,
      victimId: targetId,
      members: members.map((member) => {
        const hasTarget = member.aggroTargetId !== null
          && member.aggroTargetId !== undefined;
        return {
          id: member.id,
          engaged: hasTarget && member.aiState !== 'evade',
          statusFlags: hasTarget ? (member.aiFlags ?? 0) : 0,
          hates: Array.isArray(member.hates) ? member.hates : [],
          eligible: !member.hasNpcRoles && member.aiState !== 'evade',
          passive: !hasTarget && isLowLevelPassiveMob(member),
        };
      }),
    });
    let switched = 0;
    let hateOnly = 0;
    let createdHateNodes = 0;
    for (const assignment of plan.assignments) {
      if (
        assignment.action !== 'record-hate-and-switch'
        && assignment.action !== 'record-hate-only'
      ) {
        continue;
      }
      const member = this.activeById.get(String(assignment.memberId));
      if (!member) continue;
      member.hates = assignment.nextMember.hates;
      if (assignment.hateAction?.created) {
        createdHateNodes += 1;
      }
      if (assignment.action === 'record-hate-and-switch') {
        member.aggroTargetId = targetId;
        member.aiState = 'chase';
        member.aiFlags = assignment.nextMember.statusFlags;
        member.helpSuppressionCount = assignment.nextMember.helpSuppressionCount;
        member.evadeStartedAt = null;
        member.patrolWaitUntil = null;
        member.aiWanderWaitUntil = null;
        this.aggroEntityIds.add(member.id);
        switched += 1;
      } else {
        if (
          member.aggroTargetId !== null
          && member.aggroTargetId !== undefined
        ) {
          this.aggroEntityIds.add(member.id);
        }
        hateOnly += 1;
      }
    }
    this.stats.linkMobHelpTriggers += 1;
    this.stats.linkMobHelpSwitches += switched;
    this.stats.linkMobHelpHateOnly += hateOnly;
    this.stats.linkMobHelpPassiveSkipped += plan.passiveSkipped ?? 0;
    return {
      triggered: true,
      slotLimit: plan.slotLimit,
      totalMembers: plan.totalMembers,
      overflowCount: plan.overflowCount,
      distanceCheckApplied: plan.distanceCheckApplied,
      passiveSkipped: plan.passiveSkipped ?? 0,
      slotOrder: 'web-active-entity-order',
      assignments: plan.assignments.map(({ slot, memberId, action }) => ({
        slot,
        memberId,
        action,
      })),
      switched,
      hateOnly,
      createdHateNodes,
      evidenceSource: plan.evidenceSource,
    };
  }

  decayHateEntities(
    entities = this.activeById.values(),
    players = [],
  ) {
    const playersById = normalizePlayerMap(players);
    this.stats.hateDecayTicks += 1;
    let decayedEntities = 0;
    let decayedNodes = 0;
    let skippedMissingMet = 0;
    let skippedMissingTarget = 0;
    let skippedInvalidTarget = 0;
    for (const entity of entities) {
      if (!Array.isArray(entity.hates) || entity.hates.length === 0) {
        continue;
      }
      const met = finiteNumber(entity.met);
      if (met === null) {
        skippedMissingMet += 1;
        this.stats.hateDecaySkippedMissingMet += 1;
        continue;
      }
      const attributeByte = this.resolveHateAttributeByte(entity);
      const selfZ = finiteNumber(entity.z) ?? 0;
      let decayedEntityNodes = 0;
      entity.hates = entity.hates.map((node) => {
        const target = playersById.get(String(node.targetId));
        if (!target) {
          skippedMissingTarget += 1;
          this.stats.hateDecaySkippedMissingTarget += 1;
          return node;
        }
        const targetX = finiteNumber(target.x);
        const targetY = finiteNumber(target.y);
        const targetZ = finiteNumber(target.z) ?? 0;
        const targetCurrentHp = finiteNumber(target.hp);
        const targetMaxHp = finiteNumber(target.maxHp);
        const targetLevel = finiteNumber(target.level)
          ?? finiteNumber(target.selectedLevel)
          ?? 0;
        if (
          targetX === null
          || targetY === null
          || targetCurrentHp === null
          || targetCurrentHp < 0
          || targetMaxHp === null
          || targetMaxHp <= 0
          || targetLevel < 0
        ) {
          skippedInvalidTarget += 1;
          this.stats.hateDecaySkippedInvalidTarget += 1;
          return node;
        }
        const targetFlags = this.resolveHateTargetFlags(target, entity);
        const statusResult = computeHateHvModStatus({ targetFlags });
        const targetDistance = Math.hypot(
          targetX - entity.x,
          targetY - entity.y,
          targetZ - selfZ,
        );
        const currentTargetId = entity.aggroTargetId;
        const isCurrentTarget = currentTargetId !== null
          && currentTargetId !== undefined
          && String(currentTargetId) === String(node.targetId);
        const finalModResult = computeHateHvModFinal({
          isCurrentTarget,
          attributeByte,
          currentHp: targetCurrentHp,
          maxHp: targetMaxHp,
          targetLevel,
          distance: targetDistance,
        });
        const result = reduceHateOverTime({
          rawHate: node.rawHate,
          met,
          statusMod: statusResult.statusMod,
          finalMod: finalModResult.finalModifier,
        });
        decayedNodes += 1;
        decayedEntityNodes += 1;
        this.stats.hateDecayNodes += 1;
        return {
          ...node,
          rawHate: result.rawHate,
          finalHate: result.finalHate,
          lastDecay: {
            aiTick: this.aiTick,
            rawBefore: result.rawBefore,
            rawAfter: result.rawHate,
            rawAfterDecay: result.rawAfterDecay,
            rawAfterDecayCap: result.rawAfterDecayCap,
            finalAfter: result.finalHate,
            statusMod: statusResult.statusMod,
            finalMod: finalModResult.finalModifier,
            targetId: node.targetId,
            targetFlags,
            targetHp: targetCurrentHp,
            targetMaxHp,
            targetLevel,
            targetDistance,
            attributeByte,
            isCurrentTarget,
            currentTargetFactor: finalModResult.currentTargetFactor,
            hpFactor: finalModResult.hpFactor,
            levelFactor: finalModResult.levelFactor,
            distanceFactor: finalModResult.distanceFactor,
            defectApplied: result.defectApplied,
            modifierMode: MOB_HATE_DECAY_MODIFIER_MODE,
          },
        };
      });
      if (decayedEntityNodes > 0) {
        decayedEntities += 1;
      }
    }
    return {
      aiTick: this.aiTick,
      decayedEntities,
      decayedNodes,
      skippedMissingMet,
      skippedMissingTarget,
      skippedInvalidTarget,
      modifierMode: MOB_HATE_DECAY_MODIFIER_MODE,
    };
  }

  clearAggroForPlayer(playerId, nowMs = this.now()) {
    if (playerId === null || playerId === undefined) return 0;
    const targetId = String(playerId);
    let cleared = 0;
    for (const entity of this.activeById.values()) {
      if (Array.isArray(entity.hates) && entity.hates.length > 0) {
        const retained = entity.hates.filter(
          (node) => String(node.targetId) !== targetId,
        );
        if (retained.length !== entity.hates.length) {
          this.stats.hateNodesCleared += entity.hates.length - retained.length;
          entity.hates = retained;
        }
      }
      if (String(entity.aggroTargetId ?? '') !== targetId) {
        continue;
      }
      evadeMobAi(entity, nowMs);
      this.aggroEntityIds.delete(entity.id);
      cleared += 1;
    }
    return cleared;
  }

  listAggroEntities() {
    const entities = [];
    for (const entityId of this.aggroEntityIds) {
      const entity = this.activeById.get(entityId);
      if (entity) {
        entities.push(entity);
      } else {
        this.aggroEntityIds.delete(entityId);
      }
    }
    return entities;
  }

  damageEntity(entityId, amount, atMs = this.now(), attackerId = null) {
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(atMs)) {
      throw new Error('Mob 受击伤害与时间无效');
    }
    const entity = this.activeById.get(entityId);
    if (!entity) {
      return {
        ok: false,
        code: 'MOB_NOT_FOUND',
        appliedDamage: 0,
        killed: false,
        entity: null,
        hateAction: null,
        linkMobHelp: null,
      };
    }
    if (entity.hp <= 0) {
      return {
        ok: false,
        code: 'MOB_DEFEATED',
        appliedDamage: 0,
        killed: false,
        entity,
        hateAction: null,
        linkMobHelp: null,
      };
    }
    const totalDamage = Math.max(1, Math.round(amount));
    const hpBefore = entity.hp;
    const rawHpAfter = hpBefore - totalDamage;
    const hpAfter = Math.max(0, rawHpAfter);
    const appliedDamage = hpBefore - hpAfter;
    const overkill = Math.max(0, hpAfter - rawHpAfter);
    entity.hp = hpAfter;
    syncMobMoveSpeed(entity);
    entity.lastDamagedAt = atMs;
    entity.lastAttackerId = attackerId;
    let hateAction = null;
    let linkMobHelp = null;
    if (
      attackerId !== null
      && attackerId !== undefined
      && entity.aiState !== 'evade'
    ) {
      hateAction = this.recordHateAgainst(entity, attackerId, {
        totalDamage,
        appliedDamage,
        attackerHateBonus: this.resolveAttackerHateBonus(
          attackerId,
          entity,
        ),
      });
      if (
        entity.aggroTargetId === null
        || entity.aggroTargetId === undefined
      ) {
        entity.aggroTargetId = attackerId;
        entity.aiState = 'chase';
        entity.evadeStartedAt = null;
        entity.patrolWaitUntil = null;
        entity.aiWanderWaitUntil = null;
        markMobEngaged(entity);
        this.aggroEntityIds.add(entity.id);
      } else if (String(entity.aggroTargetId) === String(attackerId)) {
        markMobEngaged(entity);
        this.aggroEntityIds.add(entity.id);
      }
      linkMobHelp = this.applyLinkMobHelpTrigger(entity, attackerId);
    }
    const killed = entity.hp <= 0;
    if (killed) {
      this.killEntity(entityId, atMs);
    }
    return {
      ok: true,
      code: null,
      damageRequested: totalDamage,
      hpBefore,
      hpAfter,
      appliedDamage,
      overkill,
      killed,
      lethal: killed,
      entity,
      hateAction,
      linkMobHelp,
    };
  }

  killGroup(groupId, atMs = this.now()) {
    const state = this.groups.get(Number(groupId));
    if (!state) {
      return 0;
    }
    const activeIds = Array.from(state.activeIds);
    let killed = 0;
    for (const entityId of activeIds) {
      if (this.killEntity(entityId, atMs)) {
        killed += 1;
      }
    }
    return killed;
  }

  setGroupDisabled(groupId, disabled) {
    const state = this.groups.get(Number(groupId));
    if (!state) {
      return false;
    }
    const next = Boolean(disabled);
    if (state.disabled === next) {
      return true;
    }
    state.disabled = next;
    this.stats.disabledGroups += next ? 1 : -1;
    return true;
  }

  getGroupState(groupId) {
    const state = this.groups.get(Number(groupId));
    if (!state) {
      return null;
    }
    return {
      groupId: state.groupId,
      kind: state.kind,
      eventId: state.group.eventId ?? 0,
      respawnSeconds: state.respawnSeconds,
      activeCount: state.activeIds.size,
      activeEntityIds: Array.from(state.activeIds),
      lastRefreshAt: state.lastRefreshAt,
      lastDeathAtMs: state.lastDeathAtMs,
      disabled: state.disabled,
      linkMobFlag: state.group.linkMobFlag ?? 0,
      linkMobRadius: state.group.linkMobRadius ?? 0,
      hasSpawned: state.hasSpawned,
    };
  }

  stepAi({
    now,
    dt,
    world,
    players = [],
    candidateRadius = 1000,
    canTarget = null,
    move = null,
    rules = null,
  } = {}) {
    this.aiTick += 1;
    const playersById = normalizePlayerMap(players);
    const candidates = new Map();
    for (const player of players) {
      if (
        !player
        || !validCoordinate(player.x)
        || !validCoordinate(player.y)
      ) {
        continue;
      }
      for (const entity of this.queryNear(player.x, player.y, candidateRadius)) {
        candidates.set(entity.id, entity);
      }
    }
    for (const entity of this.listAggroEntities()) {
      candidates.set(entity.id, entity);
    }
    for (const entity of this.activeById.values()) {
      if (entity.aiState === 'evade') {
        candidates.set(entity.id, entity);
      }
    }
    const actions = [];
    for (const entity of candidates.values()) {
      const targetBefore = entity.aggroTargetId ?? null;
      const previousX = entity.x;
      const previousY = entity.y;
      const action = stepMobAi(entity, {
        now,
        dt,
        world,
        players,
        canTarget,
        move,
        rules: rules ?? undefined,
        resolveEngagedTarget: ({
          profile,
          isEligible,
        }) => this.selectHateTarget({
          entity,
          profile,
          playersById,
          isEligible,
        }),
      });
      if (entity.x !== previousX || entity.y !== previousY) {
        this.reconcileMovedEntity(entity, previousX, previousY);
      }
      const autoAcquiredTarget = targetBefore === null
        && entity.aggroTargetId !== null
        && entity.aggroTargetId !== undefined
        && entity.aiState !== 'evade';
      if (autoAcquiredTarget) {
        this.recordHateAgainst(entity, entity.aggroTargetId);
        markMobEngaged(entity);
        this.applyLinkMobHelpTrigger(entity, entity.aggroTargetId);
      }
      if (
        entity.aggroTargetId !== null
        && entity.aggroTargetId !== undefined
      ) {
        this.aggroEntityIds.add(entity.id);
      } else {
        this.aggroEntityIds.delete(entity.id);
      }
      if (action.attackTargetId !== null) {
        actions.push({
          ...action,
          mob: entity,
        });
      }
    }
    if (this.aiTick % HATE_DECAY_TICK_INTERVAL === 0) {
      this.decayHateEntities(this.activeById.values(), playersById);
    }
    return actions;
  }

  queryNear(x, y, radius) {
    if (
      !validCoordinate(x)
      || !validCoordinate(y)
      || !Number.isFinite(radius)
      || radius < 0
    ) {
      throw new Error('Mob 空间查询参数无效');
    }
    const radiusSquared = radius * radius;
    const minBucketX = Math.floor((x - radius) / this.bucketSize);
    const maxBucketX = Math.floor((x + radius) / this.bucketSize);
    const minBucketY = Math.floor((y - radius) / this.bucketSize);
    const maxBucketY = Math.floor((y + radius) / this.bucketSize);
    const matches = [];
    for (let bucketY = minBucketY; bucketY <= maxBucketY; bucketY += 1) {
      for (let bucketX = minBucketX; bucketX <= maxBucketX; bucketX += 1) {
        const bucket = this.buckets.get(`${bucketX}:${bucketY}`);
        if (!bucket) continue;
        for (const entity of bucket) {
          const dx = entity.x - x;
          const dy = entity.y - y;
          if (dx * dx + dy * dy <= radiusSquared) {
            matches.push(entity);
          }
        }
      }
    }
    return matches.sort(compareEntities);
  }
}

export function createZoneMobRuntime(zoneId, options = {}) {
  const selection = (
    options.spawnGroups === undefined
    || options.spawnGroups === null
  )
    ? resolveDefaultSpawnGroups(zoneId)
    : {
        groups: options.spawnGroups,
        source: MOB_SPAWN_GROUP_SOURCE_EXPLICIT,
        fallbackReason: null,
        manifestPath: null,
        manifestSha256: null,
      };
  const spawnGroups = selection.groups;
  const zoneBounds = getZone(zoneId)?.server?.bounds;
  const resolveSpawnZ = options.resolveSpawnZ === undefined
    ? createZoneSpawnZResolver(zoneId, options.terrain ?? null)
    : options.resolveSpawnZ;
  const derivedLayoutOptions = zoneBounds
    ? {
      bounds: {
        minX: 0,
        minY: 0,
        maxX: zoneBounds.width,
        maxY: zoneBounds.height,
      },
    }
    : {};
  return new ZoneMobRuntime({
    ...options,
    spawnGroups,
    spawnGroupSource: selection.source,
    spawnGroupFallbackReason: selection.fallbackReason,
    spawnGroupManifestPath: selection.manifestPath,
    spawnGroupManifestSha256: selection.manifestSha256,
    resolveSpawnZ,
    spawnLayoutOptions: {
      ...derivedLayoutOptions,
      ...(options.spawnLayoutOptions ?? {}),
    },
  });
}

function resolveDefaultSpawnGroups(zoneId) {
  if (String(zoneId) === '299') {
    try {
      const loaded = loadZone299RuntimeScenes();
      return {
        groups: loaded.manifest.spawns.groupIndex,
        source: MOB_SPAWN_GROUP_SOURCE_ZONE299_MANIFEST,
        fallbackReason: null,
        manifestPath: loaded.manifestDisplayPath,
        manifestSha256: loaded.manifestSha256,
      };
    } catch (error) {
      if (!isZone299SceneManifestMissingError(error)) throw error;
      return {
        groups: listSpawnGroups(zoneId),
        source: MOB_SPAWN_GROUP_SOURCE_LEGACY,
        fallbackReason: MOB_SPAWN_GROUP_FALLBACK_MANIFEST_MISSING,
        manifestPath: error.details?.displayPath ?? null,
        manifestSha256: null,
      };
    }
  }
  return {
    groups: listSpawnGroups(zoneId),
    source: MOB_SPAWN_GROUP_SOURCE_LEGACY,
    fallbackReason: null,
    manifestPath: null,
    manifestSha256: null,
  };
}

export function publicMobEntity(entity) {
  return {
    id: entity.id,
    spawnGroupId: entity.spawnGroupId,
    npcSpawnId: entity.npcSpawnId,
    mobId: entity.mobId,
    name: entity.name,
    level: entity.level,
    selectedLevel: entity.selectedLevel,
    baseHp: entity.baseHp,
    hp: entity.hp,
    maxHp: entity.maxHp,
    armor: entity.armor,
    attackRange: entity.attackRange,
    attackDelayMs: entity.attackDelayMs,
    runSpeed: finiteNumber(entity.runSpeed),
    baseRunSpeed: optionalRound(entity.baseRunSpeed),
    hpSpeedModifier: optionalRound(entity.hpSpeedModifier),
    weightSpeedModifier: optionalRound(entity.weightSpeedModifier),
    positionTypeSpeedModifier: optionalRound(entity.positionTypeSpeedModifier),
    moveSpeedModifier: optionalRound(entity.moveSpeedModifier),
    speedMod: optionalRound(entity.speedMod),
    rawModSpeed: optionalRound(entity.rawModSpeed),
    rawMoveSpeed: optionalRound(entity.rawMoveSpeed),
    effectiveMoveSpeed: optionalRound(entity.effectiveMoveSpeed),
    worldUnitsPerSecond: optionalRound(entity.worldUnitsPerSecond),
    moveSpeed: optionalRound(entity.moveSpeed),
    patrolPathId: entity.patrolPathId ?? 0,
    aiState: entity.aiState ?? 'idle',
    aggroTargetId: entity.aggroTargetId ?? null,
    dirX: round(entity.dirX ?? 0),
    dirY: round(entity.dirY ?? 0),
    x: round(entity.x),
    y: round(entity.y),
    z: round(entity.z),
    resolvedZ: optionalRound(entity.resolvedZ ?? entity.z),
    resolutionReason:
      entity.resolutionReason ?? entity.zResolution?.reason ?? null,
    terrainZ: optionalRound(entity.terrainZ),
    sampledWater: typeof entity.sampledWater === 'boolean'
      ? entity.sampledWater
      : null,
    ...(entity.zone299Grounding
      ? {
          zone299Grounding: {
            ...entity.zone299Grounding,
            finalXYWorld: entity.zone299Grounding.finalXYWorld
              ? { ...entity.zone299Grounding.finalXYWorld }
              : null,
            positionWorld: entity.zone299Grounding.positionWorld
              ? { ...entity.zone299Grounding.positionWorld }
              : null,
          },
        }
      : {}),
    sourceZoneId: entity.sourceZoneId ?? null,
    ...(Object.hasOwn(entity, 'spawnZoneId')
      ? {
          spawnZoneId: entity.spawnZoneId ?? null,
          sourceChildGroupId: entity.sourceChildGroupId ?? null,
          sourcePhysicalIndex: entity.sourcePhysicalIndex ?? null,
          npcSpawnSourcePhysicalIndex:
            entity.npcSpawnSourcePhysicalIndex ?? null,
        }
      : {}),
    sourceTableX: optionalRound(entity.sourceTableX),
    sourceTableY: optionalRound(entity.sourceTableY),
    sourceTableZ: optionalRound(entity.sourceTableZ),
    sourceTableRadius: optionalRound(entity.sourceTableRadius),
    sourceWorldX: optionalRound(entity.sourceWorldX),
    sourceWorldY: optionalRound(entity.sourceWorldY),
    sourceWorldZ: optionalRound(entity.sourceWorldZ),
    sourceX: round(entity.sourceX ?? entity.x),
    sourceY: round(entity.sourceY ?? entity.y),
    sourceZ: round(entity.sourceZ ?? entity.z),
    sourceHomeX: round(entity.sourceHomeX ?? entity.x),
    sourceHomeY: round(entity.sourceHomeY ?? entity.y),
    sourceHomeZ: round(entity.sourceHomeZ ?? entity.z),
    presentationX: round(entity.presentationX ?? entity.x),
    presentationY: round(entity.presentationY ?? entity.y),
    presentationDeltaX: round(entity.presentationDeltaX ?? 0),
    presentationDeltaY: round(entity.presentationDeltaY ?? 0),
    presentationDisplacement: round(entity.presentationDisplacement ?? 0),
    placementMode: entity.placementMode ?? null,
    placementSource: entity.placementSource ?? null,
    placementPolicy: entity.placementPolicy ?? null,
    placementSlotKey: entity.placementSlotKey ?? entity.id,
    model: entity.model,
    mobType: entity.mobType,
    positionType: entity.positionType,
    hairStyle: entity.hairStyle ?? null,
    beardStyle: entity.beardStyle ?? null,
    hairColor: entity.hairColor ?? null,
    beardColor: entity.beardColor ?? null,
    height: entity.height ?? null,
    modelScale: entity.modelScale ?? null,
    appearance: entity.appearance ?? null,
    respawnSeconds: entity.respawnSeconds,
    roles: entity.roles,
    hasNpcRoles: entity.hasNpcRoles,
    sourceHeading: entity.sourceHeading,
    linkMobFlag: entity.linkMobFlag,
    linkMobRadius: entity.linkMobRadius,
    isLinkMob: entity.isLinkMob,
    isChief: entity.isChief,
    memberIndex: entity.memberIndex,
    spawnOriginMode: entity.spawnOriginMode,
    materialization: entity.materialization,
  };
}
