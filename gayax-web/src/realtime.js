import { randomUUID } from 'node:crypto';

import { WebSocket } from 'ws';

import { config } from './config.js';
import { deriveCharacterAppearance } from './character-appearance.js';
import {
  advanceSpellbookForSkill,
  buildCombatArtPlan,
  rebuildSpellbookFromSkills,
} from './combat-art.js';
import { AppError } from './errors.js';
import {
  applyXpAndLevels,
  experienceProgress,
  getCharacterCombatStats,
  getGameplayRules,
  getLearnableSkills,
  getMobFactionRelation,
  getSkillRuntimeState,
  learnSkill,
  prepareSkillCast,
  resolveBasicAttack,
  resolveKillRewards,
  resolvePreparedSkillCast,
  skillExperienceProgress,
  splitExperienceReward,
} from './gameplay-engine.js';
import {
  getItem,
  getMob,
  getSkill,
} from './game-data.js';
import { buildInventoryUsePlan } from './item-use.js';
import {
  createZoneMobRuntime,
  publicMobEntity,
} from './mob-runtime.js';
import {
  MOB_AI_RULES,
  MOB_AI_SOURCE,
} from './mob-ai.js';
import { ATTACKABLE_DISTANCE_EMPTY_FALLBACK } from './model-ranges.js';
import {
  NPC_GAMEPLAY_RULES,
  NPC_GAMEPLAY_RULE_SOURCE,
  TEMPORARY_QUESTS,
  applyKillToQuestProgress,
  getMerchantCatalog,
  getOriginalNpcSayLines,
  getSellQuote,
  getTemporaryQuestDefinition,
  getTemporaryQuestSummaries,
  initialQuestProgress,
  isWithinNpcInteractionRange,
  listTemporaryQuestsForTarget,
  resolveMerchantOffer,
} from './npc-gameplay.js';
import {
  WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
  assignMoveSpeedProfile,
  PLAYER_MOVE_SPEED_SOURCE,
  resolveMoveSpeedProfile,
} from './movement.js';
import {
  canStartJump,
  initializeJumpState,
  resetJumpState,
  resolveBaseOnlySupportState,
  resolveJumpPhysics,
  resolveJumpPhysicsForEntity,
  startJumpState,
  stepJumpState,
} from './jump-physics.js';
import {
  RF_W047_EFFECT_EVENT_TYPE,
  RF_W047_SCHEMA,
  buildRfW047FailureResult,
  classifyRfW047DirectEffect,
  resolveRfW047Effect,
} from './rf-w047-skill-effect-runtime.js';
import {
  baseOnlyCode2TerrainAuthorityCapability,
} from '../public/terrain-collision.js';
import { terrainCollisionSnapshot } from './terrain.js';
import {
  evaluateTravelTicket,
  getStarterVillages,
  getTravelNeighbors,
  getTravelNode,
  resolveTravelSafepoint,
  validateTravel,
} from './travel-network.js';
import {
  WORLDS,
  canOccupy,
  findWorldTransitionAt,
  findWorldTransitionCrossed,
  getWorldPortal,
  moveWithCollision,
  publicWorld,
} from './worlds.js';
import { resolveZpidArrival } from './zpid-arrival.js';
import {
  getZoneAnnouncementAuthority,
} from './zone-announcement-authority.js';

function round(value) {
  return Math.round(value * 100) / 100;
}

const MOB_SNAPSHOT_ALWAYS_FIELDS = new Set([
  'x',
  'y',
  'z',
  'hp',
  'maxHp',
  'dirX',
  'dirY',
  'aiState',
  'aggroTargetId',
]);

function createSeededRandom(seedValue) {
  let state = (Math.trunc(Number(seedValue) || 0) ^ 0x9e3779b9) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeChatText(value) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectLearnedArtIds(character) {
  const spellbook = character?.initialState?.spellbook
    ?? character?.spellbook
    ?? null;
  if (!spellbook || !Array.isArray(spellbook.slots)) return null;
  const artIds = new Set();
  for (const slot of spellbook.slots) {
    const candidates = Array.isArray(slot?.spellIds)
      ? slot.spellIds
      : Array.isArray(slot?.artIds)
        ? slot.artIds
        : [];
    for (const candidate of candidates) {
      const artId = Number(candidate);
      if (Number.isSafeInteger(artId) && artId > 0) artIds.add(artId);
    }
  }
  return Array.from(artIds);
}

function normalizeSkillCooldowns(raw, now = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const cutoff = Number.isFinite(Number(now)) ? Number(now) : null;
  const result = {};
  for (const [key, rawValue] of Object.entries(raw)) {
    const numericKey = Number(key);
    const value = Number(rawValue);
    if (
      !/^[1-9]\d*$/.test(key)
      || !Number.isSafeInteger(numericKey)
      || numericKey < 1
      || !Number.isFinite(value)
      || value <= 0
      || (cutoff !== null && value <= cutoff)
    ) {
      continue;
    }
    result[key] = value;
  }
  return result;
}

function nonNegativeCost(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function adjustCastResource(current, maximum, cost) {
  const currentValue = Math.max(0, Number(current) || 0);
  const nextValue = Math.max(0, currentValue - nonNegativeCost(cost));
  const maximumValue = Number(maximum);
  return Number.isFinite(maximumValue) && maximumValue >= 0
    ? Math.min(maximumValue, nextValue)
    : nextValue;
}

class SkillCastDispatchError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SkillCastDispatchError';
    this.code = code;
    this.skillDispatchFailure = true;
  }
}

function preparedSkillEffectId(prepared) {
  const raw = prepared?.effect?.effectId
    ?? prepared?.effectId
    ?? prepared?.artRow?.effect1;
  if (raw === undefined || raw === null) {
    return 31;
  }
  const numeric = Number(raw);
  return Number.isSafeInteger(numeric) ? numeric : 0;
}

function findSafeArrivalPoint(world, x, y, radius, { avoidTransitions = false } = {}) {
  const isAvailable = (candidateX, candidateY) => (
    canOccupy(world, candidateX, candidateY, radius)
    && (!avoidTransitions
      || !findWorldTransitionAt(world, candidateX, candidateY))
  );
  if (isAvailable(x, y)) {
    return { x, y };
  }
  for (let ring = 24; ring <= 720; ring += 24) {
    const steps = Math.max(8, Math.round((2 * Math.PI * ring) / 36));
    for (let index = 0; index < steps; index += 1) {
      const angle = (index / steps) * Math.PI * 2;
      const candidateX = x + Math.cos(angle) * ring;
      const candidateY = y + Math.sin(angle) * ring;
      if (isAvailable(candidateX, candidateY)) {
        return { x: candidateX, y: candidateY };
      }
    }
  }
  return { x: world.spawn.x, y: world.spawn.y };
}

function projectedTransitionArrival(sourceWorld, targetWorld, direction, hitPoint) {
  const source = sourceWorld?.travelNode;
  const target = targetWorld?.travelNode;
  if (!source || !target || !direction || !hitPoint) {
    return null;
  }
  const delta = direction.delta ?? {};
  const dx = Number(delta.dx) || 0;
  const dy = Number(delta.dy) || 0;
  return {
    x: source.bounds.minX + hitPoint.x + dx - target.bounds.minX,
    y: source.bounds.minY + hitPoint.y + dy - target.bounds.minY,
  };
}

function publicMovementState(entity) {
  const moveSpeed = Number.isFinite(Number(entity?.moveSpeed))
    ? Number(entity.moveSpeed)
    : 10;
  return {
    moveSpeed: round(moveSpeed),
    worldUnitsPerSecond: round(
      entity?.worldUnitsPerSecond !== undefined
        ? entity.worldUnitsPerSecond
        : moveSpeed,
    ),
    rawModSpeed: round(entity?.rawModSpeed ?? 100),
    rawMoveSpeed: round(entity?.rawMoveSpeed ?? entity?.rawModSpeed ?? 100),
    effectiveMoveSpeed: round(entity?.effectiveMoveSpeed ?? 100),
    baseRunSpeed: round(entity?.baseRunSpeed ?? 100),
    hpSpeedModifier: round(entity?.hpSpeedModifier ?? 0),
    weightSpeedModifier: round(entity?.weightSpeedModifier ?? 0),
    moveSpeedModifier: round(entity?.moveSpeedModifier ?? 0),
    speedMod: round(entity?.speedMod ?? 0),
    itemsWeight: round(entity?.itemsWeight ?? 0),
    curSTR: entity?.curSTR ?? null,
  };
}

export function publicTerrainSupport(support) {
  if (!support || typeof support !== 'object') return null;
  const terrainAvailable =
    support.terrainAvailable === true
    || support.state?.terrainAvailable === true;
  const usedCode2 = support.usedCode2 === true;
  const baseHeightWorld = Object.hasOwn(support, 'baseHeightWorld')
    ? support.baseHeightWorld
    : terrainAvailable
      ? support.baseGround
      : null;
  const appliedBaseHeightWorld = Object.hasOwn(
    support,
    'appliedBaseHeightWorld',
  )
    ? support.appliedBaseHeightWorld
    : usedCode2
      ? support.baseGround
      : null;
  const fallbackGround = Object.hasOwn(support, 'fallbackGround')
    ? support.fallbackGround
    : support.baseGround;
  const residuals = Array.isArray(support.residuals)
    ? support.residuals
    : [];
  const blocker = support.blocker && typeof support.blocker === 'object'
    ? {
      code: support.blocker.code ?? null,
      reason: support.blocker.reason ?? null,
      returnCode: Number.isInteger(support.blocker.returnCode)
        ? support.blocker.returnCode
        : null,
    }
    : null;
  const finiteOrNull = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };
  return {
    schema: support.schema ?? null,
    source: support.source ?? null,
    functionAddress: support.functionAddress ?? null,
    scope: support.scope ?? null,
    terrainAvailable,
    coordinates: support.coordinates ?? support.state?.coordinates ?? null,
    radiusClient: finiteOrNull(
      support.radiusClient ?? support.state?.radius,
    ),
    mode: finiteOrNull(support.mode ?? support.state?.mode),
    returnCode: Number.isInteger(support.returnCode)
      ? support.returnCode
      : null,
    returnCodeMeaning:
      support.returnCodeMeaning
      ?? support.state?.returnCodeMeaning
      ?? null,
    supported: support.supported === true || support.usedCode2 === true,
    usedCode2,
    appliedToMovement: support.appliedToMovement === true,
    appliedAuxiliaryOrCollision:
      support.appliedAuxiliaryOrCollision === true,
    baseGround: finiteOrNull(support.baseGround),
    baseHeightWorld: finiteOrNull(baseHeightWorld),
    appliedBaseHeightWorld: finiteOrNull(appliedBaseHeightWorld),
    fallbackGround: finiteOrNull(fallbackGround),
    ground: finiteOrNull(support.ground),
    reason: support.reason ?? blocker?.code ?? null,
    blocker,
    residualIds: residuals
      .map((entry) => (
        typeof entry === 'string' ? entry : entry?.id ?? null
      ))
      .filter(Boolean),
  };
}

function resolveEntityTerrainSupport(entity, world, jumpPhysics) {
  return resolveBaseOnlySupportState(
    world,
    entity.x,
    entity.y,
    entity.z,
    jumpPhysics,
  );
}

function publicEntity(entity) {
  const z = Number.isFinite(Number(entity.z)) ? Number(entity.z) : 0;
  const vz = Number.isFinite(Number(entity.vz)) ? Number(entity.vz) : 0;
  const moveSpeed = Number.isFinite(Number(entity.moveSpeed))
    ? Number(entity.moveSpeed)
    : 10;
  return {
    id: entity.id,
    name: entity.name,
    color: entity.color,
    x: round(entity.x),
    y: round(entity.y),
    z: round(z),
    vz: round(vz),
    grounded: entity.grounded !== false,
    jumpSeq: Number.isSafeInteger(entity.jumpSeq) && entity.jumpSeq >= 0
      ? entity.jumpSeq
      : 0,
    level: entity.level,
    raceId: entity.raceId ?? null,
    classId: entity.classId ?? null,
    genderId: entity.genderId ?? null,
    appearance: entity.appearance ?? null,
    hp: entity.hp,
    maxHp: entity.maxHp,
    mp: entity.mp ?? 0,
    maxMp: entity.maxMp ?? 0,
    sp: entity.sp ?? 0,
    maxSp: entity.maxSp ?? 0,
    xp: entity.xp ?? 0,
    gold: entity.gold ?? 0,
    skillPoints: entity.skillPoints ?? 0,
    moveSpeed: round(moveSpeed),
    worldUnitsPerSecond: round(
      entity.worldUnitsPerSecond !== undefined
        ? entity.worldUnitsPerSecond
        : moveSpeed,
    ),
    rawModSpeed: round(entity.rawModSpeed ?? 100),
    rawMoveSpeed: round(entity.rawMoveSpeed ?? entity.rawModSpeed ?? 100),
    effectiveMoveSpeed: round(entity.effectiveMoveSpeed ?? 100),
    baseRunSpeed: round(entity.baseRunSpeed ?? 100),
    hpSpeedModifier: round(entity.hpSpeedModifier ?? 0),
    weightSpeedModifier: round(entity.weightSpeedModifier ?? 0),
    moveSpeedModifier: round(entity.moveSpeedModifier ?? 0),
    speedMod: round(entity.speedMod ?? 0),
    itemsWeight: round(entity.itemsWeight ?? 0),
    curSTR: entity.curSTR ?? null,
    dirX: round(entity.dirX),
    dirY: round(entity.dirY),
    moveBlockedX: Boolean(entity.moveBlockedX),
    moveBlockedY: Boolean(entity.moveBlockedY),
    dead: Boolean(entity.dead),
    respawnAt: entity.respawnAt ?? null,
    terrainSupport: publicTerrainSupport(entity.terrainSupport),
  };
}

function serializeInventory(rows, { includeSell = false } = {}) {
  return rows.map((row) => {
    const itemId = Number(row.item_key);
    const item = Number.isSafeInteger(itemId) ? getItem(itemId) : null;
    const base = {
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
    if (!includeSell) {
      return base;
    }
    const quote = getSellQuote(row.item_key);
    let reason = null;
    if (row.equipped_slot) {
      reason = '已装备物品不能出售';
    } else if (!quote.ok) {
      reason = quote.message;
    }
    return {
      ...base,
      sellUnitPrice: quote.ok ? quote.unitPrice : null,
      sellable: quote.ok && !row.equipped_slot,
      sellReason: reason,
    };
  });
}

export class GameHub {
  constructor(
    database,
    {
      logger = console,
      worlds = WORLDS,
      now = () => Date.now(),
      monotonicNow = () => performance.now(),
      random = Math.random,
      mobRandom = null,
      skillEffectObserver = null,
      config: hubConfig = config,
    } = {},
  ) {
    this.db = database;
    this.logger = logger;
    this.worlds = worlds;
    this.now = now;
    this.monotonicNow = monotonicNow;
    this.random = random;
    this.skillEffectObserver = typeof skillEffectObserver === 'function'
      ? skillEffectObserver
      : null;
    this.mobRandom = typeof mobRandom === 'function'
      ? mobRandom
      : createSeededRandom(this.now());
    this.config = hubConfig;
    this.jumpPhysics = resolveJumpPhysics(this.config);
    this.connections = new Set();
    this.runtimes = new Map();
    const tickRate = Math.max(
      1,
      Number(this.config.tickRate) || Number(config.tickRate) || 20,
    );
    const snapshotRate = Math.max(
      1,
      Number(this.config.snapshotRate) || Number(config.snapshotRate) || 10,
    );
    const configuredMaxCatchUpMs = Number(
      this.config.tickMaxCatchUpMs ?? config.tickMaxCatchUpMs,
    );
    const configuredPersistIntervalMs = Number(
      this.config.persistIntervalMs ?? config.persistIntervalMs,
    );
    this.tickRate = tickRate;
    this.snapshotRate = snapshotRate;
    this.fixedStepMs = 1000 / tickRate;
    this.snapshotIntervalMs = 1000 / snapshotRate;
    this.persistIntervalMs = Number.isFinite(configuredPersistIntervalMs)
      && configuredPersistIntervalMs > 0
      ? configuredPersistIntervalMs
      : 5_000;
    this.maxCatchUpMs = Number.isFinite(configuredMaxCatchUpMs)
      && configuredMaxCatchUpMs >= 0
      ? configuredMaxCatchUpMs
      : 500;
    const initialWallNow = Number(this.now());
    const scheduleBase = Number.isFinite(initialWallNow) ? initialWallNow : 0;
    for (const world of worlds.values()) {
      this.runtimes.set(world.id, {
        world,
        tick: 0,
        entities: new Map(),
        mobRuntime: null,
        lastMobRepopCheckAt: null,
        nextSnapshotAt: scheduleBase + this.snapshotIntervalMs,
        nextPersistAt: scheduleBase + this.persistIntervalMs,
      });
    }
    this.timer = null;
    this.lastTickAt = 0;
    this.lastMaintenanceWallNow = scheduleBase;
    this.schedulerStats = {
      runs: 0,
      steps: 0,
      catchUpSteps: 0,
      droppedSteps: 0,
      droppedMs: 0,
      snapshots: 0,
      coalescedSnapshots: 0,
      persists: 0,
      coalescedPersists: 0,
      wallClockResyncs: 0,
      resyncs: 0,
      maxStepsPerRun: 0,
      lastElapsedMs: 0,
      lastSimulatedMs: 0,
      lastDroppedMs: 0,
      lastSteps: 0,
      lastRunAt: null,
    };
  }

  start() {
    if (this.timer) {
      return;
    }
    this.lastTickAt = this.monotonicNow();
    this.resetWallClockSchedules(this.now());
    const intervalMs = Math.max(1, Math.round(this.fixedStepMs));
    this.timer = setInterval(() => this.tick(), intervalMs);
    this.timer.unref?.();
  }

  resetWallClockSchedules(wallNowMs) {
    const base = Number.isFinite(Number(wallNowMs)) ? Number(wallNowMs) : 0;
    for (const runtime of this.runtimes.values()) {
      runtime.nextSnapshotAt = base + this.snapshotIntervalMs;
      runtime.nextPersistAt = base + this.persistIntervalMs;
    }
  }

  initializeRuntimeSchedules(runtime, wallNowMs) {
    const base = Number.isFinite(Number(wallNowMs)) ? Number(wallNowMs) : 0;
    if (!Number.isFinite(runtime.nextSnapshotAt)) {
      runtime.nextSnapshotAt = base + this.snapshotIntervalMs;
    }
    if (!Number.isFinite(runtime.nextPersistAt)) {
      runtime.nextPersistAt = base + this.persistIntervalMs;
    }
  }

  schedulerDiagnostics() {
    return {
      tickRate: Math.round((1000 / this.fixedStepMs) * 1000) / 1000,
      fixedStepMs: Math.round(this.fixedStepMs * 1000) / 1000,
      maxCatchUpMs: this.maxCatchUpMs,
      snapshotIntervalMs: Math.round(this.snapshotIntervalMs * 1000) / 1000,
      persistIntervalMs: this.persistIntervalMs,
      ...this.schedulerStats,
    };
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    for (const connection of this.connections) {
      if (connection.entity && connection.runtime) {
        this.persistConnection(connection);
      }
      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.close(1001, 'server_shutdown');
      }
    }
  }

  onlineCount(worldId) {
    return this.runtimes.get(worldId)?.entities.size ?? 0;
  }

  isCharacterOnline(characterId) {
    const id = Number(characterId);
    if (!Number.isSafeInteger(id) || id < 1) {
      return false;
    }
    for (const connection of this.connections) {
      if (connection.state === 'active' && connection.entity?.id === id) {
        return true;
      }
    }
    for (const runtime of this.runtimes.values()) {
      if (runtime.entities.has(id)) {
        return true;
      }
    }
    return false;
  }

  ensureMobRuntime(runtime) {
    if (!runtime.mobRuntime) {
      const createdAt = this.now();
      runtime.mobRuntime = createZoneMobRuntime(runtime.world.id, {
        bucketSize: this.config.mobSpatialBucketSize,
        now: this.now,
        random: this.random,
      });
      runtime.lastMobRepopCheckAt = createdAt;
    }
    return runtime.mobRuntime;
  }

  visibleMobs(runtime, entity) {
    const mobRuntime = this.ensureMobRuntime(runtime);
    return mobRuntime
      .queryNear(entity.x, entity.y, this.config.mobInterestRadius)
      .map(publicMobEntity);
  }

  mobSnapshotDelta(runtime, connection) {
    const mobs = this.visibleMobs(runtime, connection.entity);
    const previous = connection.mobSnapshotCache instanceof Map
      ? connection.mobSnapshotCache
      : null;
    const next = new Map();
    const payload = {
      mobs: mobs.map((mob) => {
        next.set(mob.id, mob);
        const old = previous?.get(mob.id);
        if (!old) return mob;
        const delta = { id: mob.id };
        for (const key of MOB_SNAPSHOT_ALWAYS_FIELDS) {
          if (Object.hasOwn(mob, key)) delta[key] = mob[key];
        }
        for (const [key, value] of Object.entries(mob)) {
          if (key === 'id' || MOB_SNAPSHOT_ALWAYS_FIELDS.has(key)) continue;
          if (!Object.is(value, old[key])) delta[key] = value;
        }
        return delta;
      }),
    };
    connection.mobSnapshotCache = next;
    return payload.mobs;
  }

  combatStatsFor(character, inventory = []) {
    try {
      return getCharacterCombatStats({ character, inventory });
    } catch (error) {
      this.logger.error?.('[realtime] combat stats fallback', error);
      return {
        attackMin: 3,
        attackMax: 6,
        magicMin: 4,
        magicMax: 6,
        range: ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
        attackRange: ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
        weaponAttackRange: 0,
        model: null,
        height: 100,
        attackDelayMs: 800,
        cooldownMs: 800,
        armor: 0,
        stats: character.initialState?.stats ?? {},
        maxHp: Math.max(1, character.maxHp || 100),
        maxMp: Math.max(0, character.maxMp || 0),
        maxSp: Math.max(0, character.maxSp || 0),
        warnings: [{ code: 'COMBAT_STATS_FALLBACK' }],
      };
    }
  }

  refreshConnectionCombat(connection, character = connection.character) {
    const inventory = this.db.getInventory?.(character.id) ?? connection.inventory ?? [];
    const combatStats = this.combatStatsFor(character, inventory);
    const appearance = deriveCharacterAppearance({ character, inventory });
    connection.character = character;
    connection.inventory = inventory;
    connection.combatStats = combatStats;
    connection.appearance = appearance;
    const entity = connection.entity;
    if (!entity) {
      return combatStats;
    }
    entity.level = character.level ?? entity.level;
    entity.xp = character.xp ?? entity.xp ?? 0;
    entity.skillXp = character.skillXp ?? entity.skillXp ?? 0;
    entity.skillXpPortion = character.skillXpPortion ?? entity.skillXpPortion ?? 40;
    entity.gold = character.gold ?? entity.gold ?? 0;
    entity.skillPoints = character.skillPoints ?? entity.skillPoints ?? 0;
    entity.learnedSkills = character.learnedSkills ?? entity.learnedSkills ?? [];
    entity.appearance = appearance;
    entity.model = combatStats.model ?? entity.model ?? null;
    entity.height = combatStats.height ?? entity.height ?? 100;
    entity.weaponAttackRange = combatStats.weaponAttackRange
      ?? entity.weaponAttackRange
      ?? 0;
    entity.attackRange = combatStats.attackRange ?? entity.attackRange;
    entity.maxHp = Math.max(1, combatStats.maxHp ?? character.maxHp ?? entity.maxHp);
    entity.maxMp = Math.max(0, combatStats.maxMp ?? character.maxMp ?? entity.maxMp);
    entity.maxSp = Math.max(0, combatStats.maxSp ?? character.maxSp ?? entity.maxSp);
    entity.hp = Math.max(0, Math.min(entity.maxHp, character.hp ?? entity.hp));
    entity.mp = Math.max(0, Math.min(entity.maxMp, character.mp ?? entity.mp));
    entity.sp = Math.max(0, Math.min(entity.maxSp, character.sp ?? entity.sp));
    if (character.skillCooldowns !== undefined) {
      entity.skillCooldowns = normalizeSkillCooldowns(
        character.skillCooldowns,
        this.now(),
      );
    }
    entity.stats = combatStats.stats ?? entity.stats ?? null;
    entity.curSTR = Math.max(
      1,
      Number(combatStats.stats?.STR ?? entity.curSTR ?? 100) || 1,
    );
    entity.itemsWeight = Math.max(
      0,
      Number(
        combatStats.equipmentWeight
        ?? combatStats.itemsWeight
        ?? entity.itemsWeight
        ?? 0
      ) || 0,
    );
    this.moveSpeedForEntity(entity);
    return combatStats;
  }

  syncCharacterSpellbook(character) {
    if (!character?.initialState) return character;
    const existingSpellbook = character.initialState.spellbook ?? null;
    const rebuilt = rebuildSpellbookFromSkills({
      classId: character.classId ?? character.initialState.classId ?? null,
      learnedSkills: character.learnedSkills ?? [],
      existingSpellbook,
    });
    if (JSON.stringify(rebuilt) === JSON.stringify(existingSpellbook)) {
      return character;
    }
    const updatedCharacter = {
      ...character,
      initialState: {
        ...character.initialState,
        spellbook: rebuilt,
      },
    };
    if (typeof this.db.saveCharacterSpellbook !== 'function') {
      return updatedCharacter;
    }
    try {
      return this.db.saveCharacterSpellbook(character.id, rebuilt) ?? updatedCharacter;
    } catch (error) {
      this.logger.error?.('[realtime] spellbook rebuild persistence failed', error);
      return updatedCharacter;
    }
  }

  playerPayload(connection) {
    const character = connection.character ?? {};
    const entity = connection.entity;
    const learnedSkills = entity.learnedSkills ?? character.learnedSkills ?? [];
    const xpProgress = experienceProgress({
      level: entity.level,
      xp: entity.xp,
    });
    const skillExperience = skillExperienceProgress({
      skillXp: entity.skillXp ?? character.skillXp ?? 0,
    });
    const learnableSkills = getLearnableSkills({
      character: {
        ...character,
        level: entity.level,
        skillPoints: entity.skillPoints,
      },
      learnedSkills,
    });
    return {
      id: entity.id,
      name: entity.name,
      color: entity.color,
      level: entity.level,
      xp: entity.xp,
      xpRequired: xpProgress.xpRequired,
      xpInLevel: xpProgress.xpInLevel,
      xpRemaining: xpProgress.xpRemaining,
      xpPercent: xpProgress.xpPercent,
      gold: entity.gold,
      hp: entity.hp,
      maxHp: entity.maxHp,
      mp: entity.mp,
      maxMp: entity.maxMp,
      sp: entity.sp,
      maxSp: entity.maxSp,
      skillCooldowns: normalizeSkillCooldowns(
        entity.skillCooldowns ?? character.skillCooldowns,
        this.now(),
      ),
      skillPoints: entity.skillPoints,
      skillXp: skillExperience.skillXp,
      skillXpPortion: entity.skillXpPortion ?? character.skillXpPortion ?? 40,
      skillLevel: skillExperience.skillLevel,
      skillLevelCap: skillExperience.skillLevelCap,
      skillXpInLevel: skillExperience.skillXpInLevel,
      skillXpRequired: skillExperience.skillXpRequired,
      skillXpTotalRequired: skillExperience.skillXpTotalRequired,
      skillXpRemaining: skillExperience.skillXpRemaining,
      skillXpPercent: skillExperience.skillXpPercent,
      xpProgress,
      skillExperience,
      learnedSkills,
      learnableSkills,
      dead: Boolean(entity.dead),
      respawnAt: entity.respawnAt ?? null,
      raceId: character.raceId ?? entity.raceId,
      classId: character.classId ?? entity.classId,
      genderId: character.genderId ?? entity.genderId,
      appearance: entity.appearance ?? null,
      stats: character.initialState?.stats ?? null,
      baseStats: character.initialState?.baseStats ?? null,
      statAllocation: character.initialState?.statAllocation ?? null,
      combatStats: connection.combatStats,
      movement: publicMovementState(entity),
      rulesSource: getGameplayRules().source,
    };
  }

  sessionPayload(connection, runtime) {
    const entity = connection.entity;
    const movementProfile = this.moveSpeedProfileForEntity(entity);
    const jumpPhysics = resolveJumpPhysicsForEntity(
      entity,
      this.jumpPhysics,
    );
    const terrainCollision = terrainCollisionSnapshot(
      runtime.world.terrain,
    );
    const mobs = this.visibleMobs(runtime, entity);
    connection.mobSnapshotCache = new Map(
      mobs.map((mob) => [mob.id, mob]),
    );
    return {
      selfId: entity.id,
      self: publicEntity(entity),
      player: this.playerPayload(connection),
      world: publicWorld(runtime.world),
      travel: {
        node: getTravelNode(runtime.world.id),
        neighbors: getTravelNeighbors(runtime.world.id),
        starterVillages: getStarterVillages(),
      },
      zoneAnnouncementAuthority:
        getZoneAnnouncementAuthority(runtime.world.id),
      quests: this.questSummaries(connection),
      gameplayRules: getGameplayRules(),
      movementRules: {
        source: PLAYER_MOVE_SPEED_SOURCE,
        isGm: entity.isGm === true,
        moveSpeed: round(movementProfile.worldUnitsPerSecond),
        worldUnitsPerSecond: round(movementProfile.worldUnitsPerSecond),
        rawModSpeed: round(movementProfile.rawModSpeed),
        rawMoveSpeed: round(movementProfile.rawMoveSpeed),
        effectiveMoveSpeed: round(movementProfile.effectiveMoveSpeed),
        baseRunSpeed: round(movementProfile.baseRunSpeed),
        hpSpeedModifier: round(movementProfile.hpSpeedModifier),
        weightSpeedModifier: round(movementProfile.weightSpeedModifier),
        moveSpeedModifier: round(movementProfile.moveSpeedModifier),
        speedMod: round(movementProfile.speedMod),
        itemsWeight: round(movementProfile.itemsWeight),
        curSTR: round(movementProfile.curSTR),
        unitsPerSpeedPointPerSecond: WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
        characterRadius: this.config.characterRadius,
        terrainCollision,
        baseOnlyCode2Support: baseOnlyCode2TerrainAuthorityCapability(
          terrainCollision,
        ),
        jump: {
          source: jumpPhysics.source,
          units: jumpPhysics.units,
          initialSpeed: round(jumpPhysics.initialSpeed),
          gravity: round(jumpPhysics.gravity),
          rating: round(jumpPhysics.rating),
          ratingSource: jumpPhysics.ratingSource,
          clientUnitsPerWorldUnit: jumpPhysics.clientUnitsPerWorldUnit,
          landingCooldownMs: jumpPhysics.landingCooldownMs,
          groundSnapDistance: jumpPhysics.groundSnapDistance,
          terrainFallback: jumpPhysics.terrainFallback,
          airControl: 'same-as-ground',
        },
      },
      tick: runtime.tick,
      tickRate: this.tickRate,
      snapshotRate: this.snapshotRate,
      players: Array.from(runtime.entities.values(), publicEntity),
      mobs,
    };
  }

  connect(ws) {
    const connection = {
      id: randomUUID(),
      ws,
      state: 'pending',
      user: null,
      character: null,
      runtime: null,
      entity: null,
      outSeq: 0,
      lastClientSeq: 0,
      lastInputSeq: 0,
      lastJumpSeq: 0,
      dirX: 0,
      dirY: 0,
      inputWindowStartedAt: 0,
      inputWindowCount: 0,
      jumpInputWindowStartedAt: 0,
      jumpInputWindowCount: 0,
      lastChatAt: null,
      translocate: null,
      lastCombatActionAt: 0,
      combatActionWindowStartedAt: 0,
      combatActionWindowCount: 0,
      npcActionWindowStartedAt: 0,
      npcActionWindowCount: 0,
      pendingTimer: null,
      pendingCast: null,
      castPhase: null,
      lastCastCleanup: null,
    };
    this.connections.add(connection);

    connection.pendingTimer = setTimeout(() => {
      if (connection.state === 'pending') {
        this.fail(connection, 4401, 'TICKET_REQUIRED', '连接后必须先兑换入场票据');
      }
    }, this.config.pendingSocketTtlMs);
    connection.pendingTimer.unref?.();

    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        this.sendError(connection, 'BINARY_UNSUPPORTED', '当前协议只接受 JSON 文本消息');
        return;
      }
      const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
      if (buffer.byteLength > this.config.maxMessageBytes) {
        this.sendError(connection, 'MESSAGE_TOO_LARGE', '消息过大');
        return;
      }
      let message;
      try {
        message = JSON.parse(buffer.toString('utf8'));
      } catch {
        this.sendError(connection, 'INVALID_JSON', '消息不是合法 JSON');
        return;
      }
      this.handleMessage(connection, message);
    });
    ws.on('close', () => this.disconnect(connection));
    ws.on('error', () => {
      // The close event owns cleanup. Avoid noisy stack traces for normal disconnects.
    });
  }

  send(connection, type, payload) {
    if (connection.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    connection.outSeq += 1;
    connection.ws.send(
      JSON.stringify({
        v: 1,
        type,
        seq: connection.outSeq,
        payload,
      }),
    );
  }

  sendError(connection, code, message) {
    this.send(connection, 'error', { code, message });
  }

  fail(connection, closeCode, code, message) {
    this.sendError(connection, code, message);
    if (
      connection.ws.readyState === WebSocket.OPEN ||
      connection.ws.readyState === WebSocket.CONNECTING
    ) {
      connection.ws.close(closeCode, code);
    }
  }

  handleMessage(connection, message) {
    if (
      !message ||
      typeof message !== 'object' ||
      message.v !== 1 ||
      typeof message.type !== 'string' ||
      !Number.isSafeInteger(message.seq) ||
      message.seq < 1
    ) {
      this.sendError(connection, 'INVALID_ENVELOPE', '消息信封格式错误');
      return;
    }
    if (message.seq <= connection.lastClientSeq) {
      this.sendError(connection, 'STALE_SEQUENCE', '消息序号已过期');
      return;
    }
    connection.lastClientSeq = message.seq;
    const payload = message.payload && typeof message.payload === 'object'
      ? message.payload
      : {};

    if (connection.state === 'pending') {
      if (message.type !== 'session.redeem') {
        this.fail(connection, 4401, 'TICKET_REQUIRED', '连接后必须先兑换入场票据');
        return;
      }
      this.redeem(connection, payload.ticket);
      return;
    }

    switch (message.type) {
      case 'input.move':
        this.handleMoveInput(connection, payload);
        break;
      case 'input.jump':
        this.handleJumpInput(connection, payload);
        break;
      case 'chat.send':
        this.handleChat(connection, payload);
        break;
      case 'combat.attack':
        this.handleBasicAttack(connection, payload);
        break;
      case 'combat.skill':
        this.handleSkill(connection, payload);
        break;
      case 'skill.learn':
        this.handleLearnSkill(connection, payload);
        break;
      case 'inventory.use':
        this.handleInventoryUse(connection, payload);
        break;
      case 'world.travel':
        this.handleTravel(connection, payload);
        break;
      case 'world.gateTravel':
        this.handleGateTravel(connection, payload);
        break;
      case 'npc.interact':
        this.handleNpcInteract(connection, payload);
        break;
      case 'shop.buy':
        this.handleShopBuy(connection, payload);
        break;
      case 'shop.sell':
        this.handleShopSell(connection, payload);
        break;
      case 'quest.list':
        this.handleQuestList(connection);
        break;
      case 'quest.accept':
        this.handleQuestAccept(connection, payload);
        break;
      case 'quest.turnIn':
        this.handleQuestTurnIn(connection, payload);
        break;
      case 'player.refresh':
        this.handlePlayerRefresh(connection);
        break;
      case 'player.respawn':
        this.handleRespawn(connection);
        break;
      case 'ping':
        this.send(connection, 'pong', {
          clientTime: Number.isFinite(payload.clientTime) ? payload.clientTime : null,
          serverTime: this.now(),
        });
        break;
      default:
        this.sendError(connection, 'UNKNOWN_MESSAGE', '未知消息类型');
    }
  }

  redeem(connection, ticket) {
    try {
      let runtime = null;
      let { user, character } = this.db.redeemTicket(ticket, {
        validateCharacter: (candidate) => {
          runtime = this.runtimes.get(candidate.worldId);
          if (!runtime) {
            throw new AppError(400, 'WORLD_UNAVAILABLE', '服务器当前不可用');
          }
          if (runtime.entities.has(candidate.id)) {
            throw new AppError(409, 'CHARACTER_ONLINE', '这个角色已在其他窗口在线');
          }
        },
      });

      clearTimeout(connection.pendingTimer);
      connection.state = 'active';
      connection.user = user;
      character = this.syncCharacterSpellbook(character);
      const now = this.now();
      character = {
        ...character,
        skillCooldowns: normalizeSkillCooldowns(character.skillCooldowns, now),
      };
      connection.character = character;
      connection.runtime = runtime;
      connection.dirX = 0;
      connection.dirY = 0;
      connection.lastInputSeq = 0;
      connection.lastJumpSeq = 0;
      connection.jumpInputWindowStartedAt = 0;
      connection.jumpInputWindowCount = 0;

      const inventory = this.db.getInventory?.(character.id) ?? [];
      const combatStats = this.combatStatsFor(character, inventory);
      const appearance = deriveCharacterAppearance({ character, inventory });
      const maxHp = Math.max(1, combatStats.maxHp ?? character.maxHp);
      const maxMp = Math.max(0, combatStats.maxMp ?? character.maxMp);
      const maxSp = Math.max(0, combatStats.maxSp ?? character.maxSp);
      let revivedFromDeath = false;
      if (Number(character.hp) <= 0) {
        const arrival = findSafeArrivalPoint(
          runtime.world,
          runtime.world.spawn.x,
          runtime.world.spawn.y,
          this.config.characterRadius,
        );
        character = {
          ...character,
          worldId: runtime.world.id,
          x: arrival.x,
          y: arrival.y,
          hp: maxHp,
          mp: maxMp,
          sp: maxSp,
        };
        revivedFromDeath = true;
      }
      connection.character = character;
      const entity = {
        id: character.id,
        connectionId: connection.id,
        userId: user.id,
        isGm: character.isGm === true,
        name: character.name,
        color: character.color,
        x: character.x,
        y: character.y,
        level: character.level,
        raceId: character.raceId,
        classId: character.classId,
        genderId: character.genderId,
        model: combatStats.model ?? null,
        height: combatStats.height ?? 100,
        weaponAttackRange: combatStats.weaponAttackRange ?? 0,
        attackRange: combatStats.attackRange,
        appearance,
        hp: Math.max(0, Math.min(maxHp, character.hp)),
        maxHp,
        mp: Math.max(0, Math.min(maxMp, character.mp)),
        maxMp,
        sp: Math.max(0, Math.min(maxSp, character.sp)),
        maxSp,
        xp: character.xp,
        skillXp: character.skillXp ?? 0,
        skillXpPortion: character.skillXpPortion ?? 40,
        gold: character.gold,
        baseRunSpeed: this.config.moveSpeed,
        speedMod: Number.isFinite(Number(character.speedMod))
          ? Number(character.speedMod)
          : 0,
        itemsWeight: Math.max(
          0,
          Number(
            combatStats.equipmentWeight
            ?? combatStats.itemsWeight
            ?? 0
          ) || 0,
        ),
        curSTR: Math.max(
          1,
          Number(combatStats.stats?.STR ?? character.initialState?.stats?.STR ?? 100)
            || 1,
        ),
        stats: combatStats.stats ?? character.initialState?.stats ?? null,
        skillPoints: character.skillPoints ?? 0,
        learnedSkills: character.learnedSkills ?? [],
        lastAttackAt: null,
        skillCooldowns: { ...character.skillCooldowns },
        dirX: 0,
        dirY: 0,
        dead: false,
        diedAt: null,
        respawnAt: null,
        protectedUntil: revivedFromDeath
          ? now + (this.config.playerSpawnProtectionMs ?? 0)
          : null,
      };
      this.moveSpeedForEntity(entity);
      initializeJumpState(entity, runtime.world, this.jumpPhysics);
      entity.terrainSupport = resolveEntityTerrainSupport(
        entity,
        runtime.world,
        this.jumpPhysics,
      );
      connection.entity = entity;
      connection.inventory = inventory;
      connection.combatStats = combatStats;
      connection.appearance = appearance;
      runtime.entities.set(entity.id, entity);
      this.ensureMobRuntime(runtime);
      this.send(connection, 'session.ready', this.sessionPayload(connection, runtime));
      this.broadcastSnapshot(runtime);
      if (revivedFromDeath) {
        this.persistConnection(connection);
      }
    } catch (error) {
      if (error instanceof AppError) {
        this.fail(connection, 4401, error.code, error.message);
        return;
      }
      this.logger.error?.('[realtime] ticket redeem failed', error);
      this.fail(connection, 1011, 'INTERNAL_ERROR', '兑换票据失败');
    }
  }

  handleMoveInput(connection, payload) {
    if (
      !Number.isSafeInteger(payload.seq) ||
      payload.seq <= connection.lastInputSeq
    ) {
      this.sendError(connection, 'STALE_INPUT', '移动输入序号无效');
      return;
    }
    if (!this.requireAlive(connection)) {
      return;
    }
    const dx = Number(payload.dx);
    const dy = Number(payload.dy);
    if (
      !Number.isFinite(dx) ||
      !Number.isFinite(dy) ||
      dx < -1 ||
      dx > 1 ||
      dy < -1 ||
      dy > 1
    ) {
      this.sendError(connection, 'INVALID_INPUT', '移动向量必须在 -1 到 1 之间');
      return;
    }

    const now = this.now();
    if (now - connection.inputWindowStartedAt >= 1000) {
      connection.inputWindowStartedAt = now;
      connection.inputWindowCount = 0;
    }
    connection.inputWindowCount += 1;
    if (connection.inputWindowCount > 40) {
      this.sendError(connection, 'RATE_LIMITED', '移动输入过于频繁');
      return;
    }

    let normalizedX = dx;
    let normalizedY = dy;
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 1) {
      normalizedX /= magnitude;
      normalizedY /= magnitude;
    }
    connection.lastInputSeq = payload.seq;
    connection.dirX = normalizedX;
    connection.dirY = normalizedY;
    connection.entity.dirX = normalizedX;
    connection.entity.dirY = normalizedY;
    this.send(connection, 'input.ack', {
      inputSeq: payload.seq,
      tick: connection.runtime.tick,
    });
  }

  handleJumpInput(connection, payload) {
    const lastJumpSeq = Number.isSafeInteger(connection.lastJumpSeq)
      ? connection.lastJumpSeq
      : 0;
    if (
      !Number.isSafeInteger(payload.seq)
      || payload.seq < 1
      || payload.seq <= lastJumpSeq
    ) {
      this.sendError(connection, 'STALE_JUMP_INPUT', '跳跃输入序号无效');
      return;
    }
    connection.lastJumpSeq = payload.seq;
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    const jumpWindowStartedAt = Number.isFinite(
      Number(connection.jumpInputWindowStartedAt),
    )
      ? Number(connection.jumpInputWindowStartedAt)
      : 0;
    if (now - jumpWindowStartedAt >= 1000) {
      connection.jumpInputWindowStartedAt = now;
      connection.jumpInputWindowCount = 0;
    }
    connection.jumpInputWindowCount = (
      Number(connection.jumpInputWindowCount) || 0
    ) + 1;
    if (connection.jumpInputWindowCount > 10) {
      this.sendError(connection, 'RATE_LIMITED', '跳跃输入过于频繁');
      return;
    }
    const entity = connection.entity;
    if (!canStartJump(entity)) {
      if (entity.grounded === false) {
        this.sendError(connection, 'JUMP_NOT_GROUNDED', '角色当前不在地面');
      } else {
        this.sendError(connection, 'JUMP_COOLDOWN', '跳跃尚在冷却');
      }
      return;
    }
    startJumpState(
      entity,
      connection.runtime.world,
      payload.seq,
      this.jumpPhysics,
    );
    this.send(connection, 'input.ack', {
      inputType: 'jump',
      jumpSeq: payload.seq,
      accepted: true,
      tick: connection.runtime.tick,
      z: round(entity.z),
      vz: round(entity.vz),
      grounded: entity.grounded,
    });
  }

  moveSpeedProfileForEntity(entity) {
    const rawStrength = Number(entity?.curSTR ?? entity?.stats?.STR ?? 100);
    const rawItemsWeight = Number(entity?.itemsWeight ?? 0);
    const rawSpeedMod = Number(entity?.speedMod ?? 0);
    const profile = resolveMoveSpeedProfile({
      hp: entity?.hp,
      maxHp: entity?.maxHp,
      baseRunSpeed: Number.isFinite(Number(entity?.baseRunSpeed))
        ? Number(entity.baseRunSpeed)
        : this.config.moveSpeed,
      speedMod: Number.isFinite(rawSpeedMod) ? rawSpeedMod : 0,
      itemsWeight: Number.isFinite(rawItemsWeight) ? rawItemsWeight : 0,
      strength: Number.isFinite(rawStrength) && rawStrength > 0
        ? rawStrength
        : 100,
    });
    if (entity?.isGm === true) {
      profile.worldUnitsPerSecond *= 10;
      profile.moveSpeed = profile.worldUnitsPerSecond;
    }
    assignMoveSpeedProfile(entity, profile);
    return profile;
  }

  moveSpeedForEntity(entity) {
    return this.moveSpeedProfileForEntity(entity).worldUnitsPerSecond;
  }

  handleChat(connection, payload) {
    const text = normalizeChatText(payload.text);
    const length = Array.from(text).length;
    if (length < 1 || length > 200) {
      this.sendError(connection, 'INVALID_CHAT', '聊天内容长度必须为 1 到 200 个字符');
      return;
    }
    const now = this.now();
    if (
      connection.lastChatAt !== null
      && now - connection.lastChatAt < 500
    ) {
      this.sendError(connection, 'CHAT_RATE_LIMITED', '聊天发送过快，请稍后再试');
      return;
    }
    connection.lastChatAt = now;
    this.db.saveChat(connection.character.worldId, connection.entity.id, text, now);
    this.broadcast(connection.runtime, 'chat.event', {
      id: randomUUID(),
      characterId: connection.entity.id,
      name: connection.entity.name,
      color: connection.entity.color,
      text,
      at: now,
    });
  }

  allowCombatAction(connection, now) {
    if (now - connection.combatActionWindowStartedAt >= 1000) {
      connection.combatActionWindowStartedAt = now;
      connection.combatActionWindowCount = 0;
    }
    connection.combatActionWindowCount += 1;
    if (connection.combatActionWindowCount > 20) {
      this.sendError(connection, 'RATE_LIMITED', '战斗操作过于频繁');
      return false;
    }
    return true;
  }

  isConnectionDead(connection) {
    const entity = connection?.entity;
    return Boolean(
      entity
      && (entity.dead || Number(entity.hp) <= 0),
    );
  }

  requireAlive(connection) {
    if (!this.isConnectionDead(connection)) {
      return true;
    }
    if (connection.entity && connection.entity.dirX !== 0) {
      connection.entity.dirX = 0;
    }
    if (connection.entity && connection.entity.dirY !== 0) {
      connection.entity.dirY = 0;
    }
    this.sendError(connection, 'PLAYER_DEAD', '角色已死亡，请等待复活');
    return false;
  }

  emitPlayerUpdate(connection) {
    this.send(connection, 'player.updated', {
      player: this.playerPayload(connection),
      at: this.now(),
    });
  }

  recordSkillEffectResult(connection, result) {
    if (
      !connection
      || !result
      || result.schema !== RF_W047_SCHEMA
      || !result.event
      || result.event.eventType !== RF_W047_EFFECT_EVENT_TYPE
    ) {
      return null;
    }
    const previousSequence = Number.isSafeInteger(
      connection.skillEffectEventSequence,
    )
      ? connection.skillEffectEventSequence
      : 0;
    const event = structuredClone(result.event);
    event.sequence = previousSequence + 1;
    const history = Array.isArray(connection.skillEffectEvents)
      ? connection.skillEffectEvents
      : [];
    history.push(event);
    if (history.length > 64) {
      history.splice(0, history.length - 64);
    }
    connection.skillEffectEvents = history;
    connection.skillEffectEventSequence = event.sequence;
    connection.lastSkillEffectResult = event;
    if (this.skillEffectObserver) {
      try {
        const observed = this.skillEffectObserver(event, {
          connection,
          result,
        });
        if (observed && typeof observed.catch === 'function') {
          observed.catch((error) => {
            this.logger.error?.(
              '[realtime] async skill effect observer failed',
              error,
            );
          });
        }
      } catch (error) {
        this.logger.error?.(
          '[realtime] skill effect observer failed',
          error,
        );
      }
    }
    return event;
  }

  rawCharacterQuests(characterId) {
    return typeof this.db.getCharacterQuests === 'function'
      ? this.db.getCharacterQuests(characterId)
      : [];
  }

  questSummaries(connection) {
    return getTemporaryQuestSummaries(
      connection?.entity
        ? this.rawCharacterQuests(connection.entity.id)
        : [],
    );
  }

  allowNpcAction(connection, now) {
    if (now - connection.npcActionWindowStartedAt >= 1000) {
      connection.npcActionWindowStartedAt = now;
      connection.npcActionWindowCount = 0;
    }
    connection.npcActionWindowCount += 1;
    if (connection.npcActionWindowCount > 12) {
      this.sendError(connection, 'RATE_LIMITED', 'NPC 交互过于频繁');
      return false;
    }
    return true;
  }

  resolveNpcTarget(connection, targetId) {
    if (!this.requireAlive(connection)) {
      return null;
    }
    const mobRuntime = this.ensureMobRuntime(connection.runtime);
    const target = mobRuntime.getEntity(String(targetId ?? ''));
    if (!target || target.hp <= 0) {
      this.sendError(connection, 'MOB_NOT_FOUND', '目标 NPC 已不存在');
      return null;
    }
    const roles = target.roles && typeof target.roles === 'object'
      ? target.roles
      : {};
    if (Object.keys(roles).length === 0) {
      this.sendError(connection, 'TARGET_NOT_NPC', '该目标无法交互');
      return null;
    }
    const mob = getMob(target.mobId);
    if (!mob) {
      this.sendError(connection, 'MOB_NOT_FOUND', '目标 NPC 已不存在');
      return null;
    }
    const range = this.config.npcInteractionRange
      ?? NPC_GAMEPLAY_RULES.interactionRange;
    if (!isWithinNpcInteractionRange(connection.entity, target, range)) {
      this.sendError(connection, 'OUT_OF_RANGE', '距离 NPC 太远，请靠近后再交互');
      return null;
    }
    return { target, mob, roles };
  }

  buildShopPayload(connection, merchantId) {
    const catalog = getMerchantCatalog(merchantId);
    const offers = catalog.offers.map((offer) => ({
      ...offer,
      unitPrice: offer.cost,
      item: getItem(offer.itemId),
    }));
    const rows = typeof this.db.getInventory === 'function'
      ? this.db.getInventory(connection.entity.id)
      : (connection.inventory ?? []);
    return {
      merchantId: catalog.merchantId,
      offers,
      skipped: catalog.skipped,
      skippedCount: catalog.skippedCount,
      totalCount: catalog.totalCount,
      pricingSource: catalog.pricingSource,
      source: catalog.source,
      ruleNote: catalog.ruleNote,
      sellRuleNote: NPC_GAMEPLAY_RULES.ruleNotes.selling,
      inventory: serializeInventory(rows, { includeSell: true }),
    };
  }

  syncNpcTransaction(connection, result) {
    connection.character = result.character;
    connection.inventory = result.inventory
      ?? this.db.getInventory?.(result.character.id)
      ?? [];
    this.refreshConnectionCombat(connection, connection.character);
  }

  requireMerchantTarget(connection, targetContext) {
    const merchantId = Number(targetContext.roles.merchantId);
    if (!Number.isSafeInteger(merchantId) || merchantId < 1) {
      this.sendError(connection, 'TARGET_NOT_MERCHANT', '该 NPC 不提供商店服务');
      return null;
    }
    return merchantId;
  }

  requireQuesterTarget(connection, targetContext) {
    const questerId = Number(targetContext.roles.questerId);
    if (!Number.isSafeInteger(questerId) || questerId < 1) {
      this.sendError(connection, 'TARGET_NOT_QUESTER', '该 NPC 不提供任务服务');
      return null;
    }
    return questerId;
  }

  handleNpcInteract(connection, payload) {
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveNpcTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    const { target, mob, roles } = targetContext;
    const rawQuests = this.rawCharacterQuests(connection.entity.id);
    const quests = listTemporaryQuestsForTarget({ roles }, rawQuests);
    const merchantId = Number(roles.merchantId);
    const shop = Number.isSafeInteger(merchantId) && merchantId > 0
      ? this.buildShopPayload(connection, merchantId)
      : null;
    this.send(connection, 'npc.dialog', {
      targetId: target.id,
      npcName: target.name,
      mobId: target.mobId,
      roles,
      originalSay: getOriginalNpcSayLines(mob),
      quests,
      shop,
      player: this.playerPayload(connection),
      ruleSources: {
        npcSay: 'NPCSay-table+string_npcsay.txt',
        shop: NPC_GAMEPLAY_RULE_SOURCE,
        quest: NPC_GAMEPLAY_RULE_SOURCE,
      },
      at: now,
    });
  }

  handleShopBuy(connection, payload) {
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveNpcTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    const merchantId = this.requireMerchantTarget(connection, targetContext);
    if (!merchantId) {
      return;
    }
    if (
      payload.merchantId !== undefined
      && Number(payload.merchantId) !== merchantId
    ) {
      this.sendError(connection, 'MERCHANT_MISMATCH', '商店编号与目标 NPC 不匹配');
      return;
    }
    const itemId = Number(payload.itemId);
    const quantity = payload.quantity === undefined ? 1 : Number(payload.quantity);
    if (!Number.isSafeInteger(itemId) || itemId < 1) {
      this.sendError(connection, 'INVALID_ITEM', '商品编号无效');
      return;
    }
    if (
      !Number.isSafeInteger(quantity)
      || quantity < 1
      || quantity > NPC_GAMEPLAY_RULES.maxPurchaseQuantity
    ) {
      this.sendError(
        connection,
        'INVALID_ITEM_QUANTITY',
        `单次购买数量必须在 1 到 ${NPC_GAMEPLAY_RULES.maxPurchaseQuantity} 之间`,
      );
      return;
    }
    const offer = resolveMerchantOffer(merchantId, itemId);
    const item = offer ? getItem(offer.itemId) : null;
    if (!offer || !item) {
      this.sendError(connection, 'OFFER_NOT_FOUND', '该商店不出售此物品');
      return;
    }
    if (typeof this.db.buyFromMerchant !== 'function') {
      this.sendError(connection, 'SHOP_UNAVAILABLE', '商店事务当前不可用');
      return;
    }
    try {
      const result = this.db.buyFromMerchant(connection.entity.id, {
        itemKey: offer.itemKey,
        quantity,
        unitPrice: offer.cost,
        definition: { ...item, stackable: false, maxStack: 1 },
        maxSlots: this.config.inventorySlots,
        now,
      });
      this.syncNpcTransaction(connection, result);
      const rows = this.db.getInventory(connection.entity.id);
      const shop = this.buildShopPayload(connection, merchantId);
      this.send(connection, 'shop.updated', {
        reason: 'buy',
        targetId: targetContext.target.id,
        merchantId,
        offer: { ...offer, unitPrice: offer.cost, item },
        quantity,
        goldDelta: -result.spent,
        goldTotal: result.gold,
        items: serializeInventory(rows),
        shop,
        quests: this.questSummaries(connection),
        player: this.playerPayload(connection),
        at: now,
      });
    } catch (error) {
      this.sendNpcError(connection, error, '商店购买失败');
    }
  }

  handleShopSell(connection, payload) {
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveNpcTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    const merchantId = this.requireMerchantTarget(connection, targetContext);
    if (!merchantId) {
      return;
    }
    if (
      payload.merchantId !== undefined
      && Number(payload.merchantId) !== merchantId
    ) {
      this.sendError(connection, 'MERCHANT_MISMATCH', '商店编号与目标 NPC 不匹配');
      return;
    }
    const inventoryItemId = Number(payload.inventoryItemId);
    const quantity = payload.quantity === undefined ? 1 : Number(payload.quantity);
    if (!Number.isSafeInteger(inventoryItemId) || inventoryItemId < 1) {
      this.sendError(connection, 'INVALID_INVENTORY_ITEM', '背包物品编号无效');
      return;
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) {
      this.sendError(connection, 'INVALID_ITEM_QUANTITY', '出售数量无效');
      return;
    }
    if (typeof this.db.getInventory !== 'function') {
      this.sendError(connection, 'SHOP_UNAVAILABLE', '商店事务当前不可用');
      return;
    }
    const row = this.db
      .getInventory(connection.entity.id)
      .find((entry) => entry.id === inventoryItemId);
    if (!row) {
      this.sendError(connection, 'ITEM_NOT_FOUND', '背包中不存在该物品');
      return;
    }
    if (row.equipped_slot) {
      this.sendError(connection, 'ITEM_EQUIPPED', '已装备物品不能出售');
      return;
    }
    const quote = getSellQuote(row.item_key);
    if (!quote.ok) {
      this.sendError(connection, quote.code, quote.message);
      return;
    }
    try {
      const result = this.db.sellInventoryItem(connection.entity.id, {
        inventoryItemId,
        quantity,
        unitPrice: quote.unitPrice,
        now,
      });
      this.syncNpcTransaction(connection, result);
      const rows = this.db.getInventory(connection.entity.id);
      const shop = this.buildShopPayload(connection, merchantId);
      this.send(connection, 'shop.updated', {
        reason: 'sell',
        targetId: targetContext.target.id,
        merchantId,
        sold: {
          inventoryItemId,
          itemKey: row.item_key,
          itemId: quote.itemId,
          name: quote.name,
          quantity,
          unitPrice: quote.unitPrice,
          source: quote.source,
        },
        quantity,
        goldDelta: result.earned,
        goldTotal: result.gold,
        items: serializeInventory(rows),
        shop,
        quests: this.questSummaries(connection),
        player: this.playerPayload(connection),
        at: now,
      });
    } catch (error) {
      this.sendNpcError(connection, error, '商店出售失败');
    }
  }

  handleQuestList(connection) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    this.send(connection, 'quest.updated', {
      quests: this.questSummaries(connection),
      changedQuestId: null,
      reason: 'sync',
      at: now,
    });
  }

  handleQuestAccept(connection, payload) {
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveNpcTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    if (!this.requireQuesterTarget(connection, targetContext)) {
      return;
    }
    const definition = getTemporaryQuestDefinition(payload.questId);
    if (!definition) {
      this.sendError(connection, 'QUEST_NOT_FOUND', '任务不存在');
      return;
    }
    if (typeof this.db.acceptQuest !== 'function') {
      this.sendError(connection, 'QUEST_UNAVAILABLE', '任务事务当前不可用');
      return;
    }
    try {
      const result = this.db.acceptQuest(connection.entity.id, {
        questId: definition.id,
        progress: initialQuestProgress(definition),
        now,
      });
      this.send(connection, 'quest.updated', {
        quests: getTemporaryQuestSummaries(result.quests),
        changedQuestId: definition.id,
        reason: 'accept',
        targetId: targetContext.target.id,
        quest: getTemporaryQuestSummaries([result.quest])[0] ?? null,
        player: this.playerPayload(connection),
        at: now,
      });
    } catch (error) {
      this.sendNpcError(connection, error, '任务接取失败');
    }
  }

  handleQuestTurnIn(connection, payload) {
    const now = this.now();
    if (!this.allowNpcAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveNpcTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    if (!this.requireQuesterTarget(connection, targetContext)) {
      return;
    }
    const definition = getTemporaryQuestDefinition(payload.questId);
    if (!definition) {
      this.sendError(connection, 'QUEST_NOT_FOUND', '任务不存在');
      return;
    }
    const record = this.rawCharacterQuests(connection.entity.id)
      .find((quest) => quest.questId === definition.id);
    if (!record) {
      this.sendError(connection, 'QUEST_NOT_FOUND', '任务尚未接取');
      return;
    }
    if (record.status === 'active') {
      this.sendError(connection, 'QUEST_NOT_READY', '任务目标尚未完成');
      return;
    }
    if (record.status === 'rewarded') {
      this.sendError(connection, 'QUEST_ALREADY_REWARDED', '任务奖励已领取');
      return;
    }
    if (typeof this.db.turnInQuest !== 'function') {
      this.sendError(connection, 'QUEST_UNAVAILABLE', '任务事务当前不可用');
      return;
    }
    const entity = connection.entity;
    const inventory = typeof this.db.getInventory === 'function'
      ? this.db.getInventory(entity.id)
      : (connection.inventory ?? []);
    const questXpSplit = splitExperienceReward({
      totalXp: definition.reward.xp,
      skillExpPortion: entity.skillXpPortion
        ?? connection.character?.skillXpPortion
        ?? 40,
    });
    const progression = applyXpAndLevels({
      character: {
        ...connection.character,
        id: entity.id,
        raceId: entity.raceId,
        classId: entity.classId,
        level: entity.level,
        xp: entity.xp,
        skillXp: entity.skillXp ?? connection.character?.skillXp ?? 0,
        skillXpPortion: questXpSplit.skillExpPortion,
        hp: entity.hp,
        maxHp: entity.maxHp,
        mp: entity.mp,
        maxMp: entity.maxMp,
        sp: entity.sp,
        maxSp: entity.maxSp,
        skillPoints: entity.skillPoints,
        learnedSkills: entity.learnedSkills,
      },
      xpGain: questXpSplit.xp,
      skillXpGain: questXpSplit.skillXp,
      skillExpPortion: questXpSplit.skillExpPortion,
      inventory,
    });
    const state = {
      worldId: connection.runtime.world.id,
      x: entity.x,
      y: entity.y,
      hp: progression.resources.hp,
      maxHp: progression.resources.maxHp,
      mp: progression.resources.mp,
      maxMp: progression.resources.maxMp,
      sp: progression.resources.sp,
      maxSp: progression.resources.maxSp,
      level: progression.level,
      xp: progression.xp,
      skillXp: progression.skillXp,
      skillXpPortion: progression.skillXpPortion,
      gold: entity.gold + definition.reward.gold,
      skillPoints: entity.skillPoints + progression.skillPointsAwarded,
      learnedSkills: entity.learnedSkills,
      skillCooldowns: entity.skillCooldowns,
    };
    try {
      const result = this.db.turnInQuest(entity.id, {
        questId: definition.id,
        state,
        now,
      });
      this.syncNpcTransaction(connection, result);
      const quests = this.questSummaries(connection);
      this.send(connection, 'quest.updated', {
        quests,
        changedQuestId: definition.id,
        reason: 'turnIn',
        targetId: targetContext.target.id,
        reward: { ...definition.reward },
        rewardXpSplit: questXpSplit,
        goldDelta: definition.reward.gold,
        goldTotal: connection.entity.gold,
        xpGained: questXpSplit.xp,
        skillXpGained: questXpSplit.skillXp,
        xpTotal: connection.entity.xp,
        xpRequired: progression.xpRequired,
        xpPercent: progression.xpPercent,
        skillXpTotal: connection.entity.skillXp,
        skillLevel: progression.skillExperience.skillLevel,
        skillXpInLevel: progression.skillExperience.skillXpInLevel,
        skillXpRequired: progression.skillExperience.skillXpRequired,
        skillXpPercent: progression.skillExperience.skillXpPercent,
        level: connection.entity.level,
        leveledUp: progression.leveledUp,
        levelUps: progression.levelUps,
        skillPointsAwarded: progression.skillPointsAwarded,
        skillPoints: connection.entity.skillPoints,
        player: this.playerPayload(connection),
        at: now,
      });
      this.emitPlayerUpdate(connection);
    } catch (error) {
      this.sendNpcError(connection, error, '任务交付失败');
    }
  }

  sendNpcError(connection, error, fallbackMessage) {
    if (error instanceof AppError) {
      this.sendError(connection, error.code, error.message);
      return;
    }
    this.logger.error?.('[realtime] NPC action failed', error);
    this.sendError(connection, 'NPC_ACTION_FAILED', fallbackMessage);
  }

  resolveHostileMobTarget(connection, targetId) {
    if (!this.requireAlive(connection)) {
      return null;
    }
    const mobRuntime = this.ensureMobRuntime(connection.runtime);
    const target = mobRuntime.getEntity(String(targetId ?? ''));
    if (!target) {
      this.sendError(connection, 'MOB_NOT_FOUND', '目标怪物已不存在');
      return null;
    }
    const mob = getMob(target.mobId);
    if (!mob) {
      this.sendError(connection, 'MOB_NOT_FOUND', '目标怪物已不存在');
      return null;
    }
    const relation = getMobFactionRelation({
      character: connection.character,
      mob,
    });
    if (!relation.hostile) {
      this.sendError(connection, 'TARGET_NOT_HOSTILE', '该目标不是可攻击的敌对生物');
      return null;
    }
    return { mobRuntime, target, mob };
  }

  handleBasicAttack(connection, payload) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    if (!this.requireNotCasting(connection, now)) {
      return;
    }
    if (!this.allowCombatAction(connection, now)) {
      return;
    }
    const targetContext = this.resolveHostileMobTarget(connection, payload.targetId);
    if (!targetContext) {
      return;
    }
    const { mobRuntime, target } = targetContext;
    const entity = connection.entity;
    const result = resolveBasicAttack({
      attacker: {
        ...entity,
        ...connection.combatStats,
        lastAttackAt: entity.lastAttackAt,
        random: this.random,
      },
      target: {
        ...target,
        attackable: true,
        hostile: true,
      },
      now,
      random: this.random,
    });
    if (!result.ok) {
      this.sendError(connection, result.code, result.message);
      return;
    }
    entity.lastAttackAt = now;
    if (!result.hit) {
      this.broadcast(connection.runtime, 'combat.event', {
        kind: 'basic',
        at: now,
        attackerId: entity.id,
        attackerName: entity.name,
        targetId: target.id,
        targetName: target.name,
        hit: false,
        damage: 0,
        targetHp: target.hp,
        targetMaxHp: target.maxHp,
        defeated: false,
        distance: result.distance,
        rulesSource: result.source,
      });
      return;
    }
    const damageResult = mobRuntime.damageEntity(
      target.id,
      result.damage,
      now,
      entity.id,
    );
    this.broadcast(connection.runtime, 'combat.event', {
      kind: 'basic',
      at: now,
      attackerId: entity.id,
      attackerName: entity.name,
      targetId: target.id,
      targetName: target.name,
      mobId: target.mobId,
      hit: true,
      critical: result.critical,
      damage: damageResult.appliedDamage,
      targetHp: damageResult.entity?.hp ?? 0,
      targetMaxHp: target.maxHp,
      defeated: damageResult.killed,
      distance: result.distance,
      rulesSource: result.source,
    });
    if (damageResult.killed) {
      this.grantKillRewards(connection, target, targetContext.mob, now);
    }
    this.broadcastSnapshot(connection.runtime);
  }

  requireNotCasting(connection, now = this.now()) {
    const pending = connection?.pendingCast;
    if (!pending) {
      return true;
    }
    if (Number.isFinite(Number(now)) && pending.dueAt <= Number(now)) {
      this.completePendingSkillCast(connection, Number(now));
      if (!connection.pendingCast) {
        return true;
      }
    }
    this.sendError(connection, 'CAST_IN_PROGRESS', '当前正在施法中');
    return false;
  }

  createPendingSkillCast(
    connection,
    {
      prepared,
      skill = null,
      skillId = null,
      targetContext = null,
      artRequest = null,
      artPlan = null,
      startedAt = this.now(),
    } = {},
  ) {
    if (
      !connection?.entity
      || !connection?.runtime
      || !connection?.character
      || !prepared?.ok
      || connection.pendingCast
    ) {
      return null;
    }
    const resolvedSkillId = Number(
      skillId ?? prepared.skill?.id ?? skill?.id,
    );
    const resolvedSkill = skill
      ?? prepared.skill
      ?? getSkill(resolvedSkillId)
      ?? null;
    const start = Number.isFinite(Number(startedAt))
      ? Number(startedAt)
      : this.now();
    const castingTimeMs = Math.max(
      0,
      Number.isFinite(Number(prepared.castingTimeMs))
        ? Number(prepared.castingTimeMs)
        : 0,
    );
    const target = targetContext?.target ?? prepared.target ?? null;
    const targetHp = Number.isFinite(Number(prepared.hpBefore))
      ? Number(prepared.hpBefore)
      : Math.max(0, Number(target?.hp) || 0);
    const pending = {
      id: randomUUID(),
      phase: 'pending',
      startedAt: start,
      dueAt: start + castingTimeMs,
      castingTimeMs,
      prepared,
      skill: resolvedSkill,
      skillId: resolvedSkillId,
      artId: prepared.artId ?? null,
      targetContext,
      targetId: target?.id ?? null,
      targetSnapshot: target
        ? {
            id: target.id,
            mobId: target.mobId ?? null,
            name: target.name ?? null,
            hp: targetHp,
            maxHp: Math.max(0, Number(target.maxHp) || targetHp),
          }
        : null,
      artRequest,
      artPlan,
      runtime: connection.runtime,
      resourcesCommitted: false,
      resourceCommit: null,
    };
    connection.pendingCast = pending;
    connection.castPhase = 'pending';
    connection.entity.pendingCastId = pending.id;
    return pending;
  }

  handleInventoryUse(connection, payload = {}) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    if (!this.requireNotCasting(connection, now)) {
      return;
    }
    if (connection.translocate !== null && connection.translocate !== undefined) {
      this.sendError(connection, 'TRAVEL_IN_FLIGHT', '传送请求正在处理中，请勿重复提交');
      return;
    }
    if (!this.allowCombatAction(connection, now)) {
      return;
    }
    const inventoryItemId = Number(payload.inventoryItemId);
    const expectedQuantity = payload.expectedQuantity === undefined
      ? null
      : Number(payload.expectedQuantity);
    if (
      !Number.isSafeInteger(inventoryItemId)
      || inventoryItemId < 1
      || (
        expectedQuantity !== null
        && (!Number.isSafeInteger(expectedQuantity) || expectedQuantity < 1)
      )
    ) {
      this.sendError(connection, 'INVALID_INVENTORY_ITEM', '背包物品编号或数量无效');
      return;
    }
    const rows = typeof this.db.getInventory === 'function'
      ? this.db.getInventory(connection.entity.id)
      : (connection.inventory ?? []);
    const row = rows.find((entry) => Number(entry.id) === inventoryItemId);
    if (!row) {
      this.sendError(connection, 'ITEM_NOT_FOUND', '背包中不存在该物品');
      return;
    }
    if (row.equipped_slot || row.equippedSlot) {
      this.sendError(connection, 'ITEM_EQUIPPED', '已装备物品不能直接使用');
      return;
    }
    if (expectedQuantity !== null && Number(row.quantity) !== expectedQuantity) {
      this.sendError(connection, 'ITEM_CHANGED', '物品数量已变化，请刷新背包');
      return;
    }
    const itemId = Number(row.item_key ?? row.itemKey);
    const item = Number.isSafeInteger(itemId) ? getItem(itemId) : null;
    if (!item) {
      this.sendError(connection, 'ITEM_NOT_FOUND', '物品定义不存在');
      return;
    }
    const plan = buildInventoryUsePlan({ itemId, item });
    if (!plan.ok) {
      this.sendError(connection, plan.code, plan.message);
      return;
    }
    if (plan.kind === 'teleport-scroll') {
      const targetRuntime = this.runtimes.get(String(plan.targetWorldId));
      if (!targetRuntime) {
        this.sendError(connection, 'WORLD_UNAVAILABLE', '目标地图当前不可用');
        return;
      }
    }
    const cooldownReadyAt = Number(
      connection.entity.skillCooldowns?.[String(plan.artId)] ?? 0,
    );
    if (Number.isFinite(cooldownReadyAt) && cooldownReadyAt > now) {
      const seconds = Math.max(1, Math.ceil((cooldownReadyAt - now) / 1000));
      this.sendError(connection, 'ON_COOLDOWN', `法术冷却中，还需 ${seconds} 秒`);
      return;
    }
    const pending = this.createPendingItemCast(connection, {
      plan,
      inventoryItemId,
      expectedQuantity: expectedQuantity ?? Number(row.quantity),
      startedAt: now,
    });
    if (!pending) {
      this.sendError(connection, 'CAST_IN_PROGRESS', '当前正在施法中');
      return;
    }
    this.send(connection, 'inventory.use.started', {
      inventoryItemId,
      itemId,
      itemName: plan.itemName,
      artId: plan.artId,
      effectKind: plan.kind,
      castingTimeMs: pending.castingTimeMs,
      dueAt: pending.dueAt,
      source: plan.source,
    });
    if (pending.castingTimeMs <= 0) {
      this.completePendingSkillCast(connection, now);
    }
  }

  createPendingItemCast(
    connection,
    {
      plan,
      inventoryItemId,
      expectedQuantity,
      startedAt = this.now(),
    } = {},
  ) {
    if (
      !connection?.entity
      || !connection?.runtime
      || !connection?.character
      || plan?.ok !== true
      || connection.pendingCast
    ) {
      return null;
    }
    const start = Number.isFinite(Number(startedAt))
      ? Number(startedAt)
      : this.now();
    const castingTimeMs = Math.max(
      0,
      Number.isFinite(Number(plan.castingTimeMs))
        ? Number(plan.castingTimeMs)
        : 0,
    );
    const pending = {
      id: randomUUID(),
      kind: 'item-cast',
      phase: 'pending',
      startedAt: start,
      dueAt: start + castingTimeMs,
      castingTimeMs,
      prepared: plan,
      skill: null,
      skillId: null,
      artId: plan.artId,
      targetContext: null,
      targetId: null,
      targetSnapshot: null,
      artRequest: null,
      artPlan: null,
      effectKind: plan.kind,
      runtime: connection.runtime,
      resourcesCommitted: false,
      resourceCommit: null,
      inventoryItemId,
      expectedQuantity,
    };
    connection.pendingCast = pending;
    connection.castPhase = 'pending';
    connection.entity.pendingCastId = pending.id;
    return pending;
  }

  commitPendingSkillCastResources(connection, pending, completedAt) {
    const entity = connection.entity;
    const prepared = pending.prepared;
    const mpCost = nonNegativeCost(prepared.mpCost);
    const spCost = nonNegativeCost(prepared.spCost);
    const mpBefore = Math.max(0, Number(entity.mp) || 0);
    const spBefore = Math.max(0, Number(entity.sp) || 0);
    if (mpBefore < mpCost) {
      return {
        ok: false,
        code: 'INSUFFICIENT_MP',
        message: `法力不足，需要 ${mpCost} MP`,
      };
    }
    if (spBefore < spCost) {
      return {
        ok: false,
        code: 'INSUFFICIENT_SP',
        message: `耐力不足，需要 ${spCost} SP`,
      };
    }
    entity.mp = adjustCastResource(mpBefore, entity.maxMp, mpCost);
    entity.sp = adjustCastResource(spBefore, entity.maxSp, spCost);
    const rawCooldownKey = prepared.cooldownKey ?? prepared.artId;
    const cooldownKey = Number(rawCooldownKey);
    const cooldownMs = nonNegativeCost(prepared.cooldownMs);
    const skillCooldowns = normalizeSkillCooldowns(
      entity.skillCooldowns,
      completedAt,
    );
    let nextReadyAt = completedAt;
    if (
      Number.isSafeInteger(cooldownKey)
      && cooldownKey > 0
      && cooldownMs > 0
    ) {
      nextReadyAt = completedAt + cooldownMs;
      skillCooldowns[String(cooldownKey)] = nextReadyAt;
    }
    entity.skillCooldowns = skillCooldowns;
    connection.character = {
      ...connection.character,
      mp: entity.mp,
      maxMp: entity.maxMp,
      sp: entity.sp,
      maxSp: entity.maxSp,
      skillCooldowns: { ...skillCooldowns },
    };
    const commit = {
      ok: true,
      mpBefore,
      mpCost,
      mpAfter: entity.mp,
      spBefore,
      spCost,
      spAfter: entity.sp,
      cooldownKey: Number.isSafeInteger(cooldownKey) && cooldownKey > 0
        ? cooldownKey
        : null,
      cooldownMs,
      nextReadyAt,
      completedAt,
    };
    pending.resourcesCommitted = true;
    pending.resourceCommit = commit;
    return commit;
  }

  handleSkillDispatchFailure(
    connection,
    pending,
    completedAt,
    commit,
    error,
  ) {
    const code = error?.skillDispatchFailure === true
      ? String(error.code || 'SKILL_DISPATCH_FAILED')
      : 'SKILL_DISPATCH_FAILED';
    const message = error?.skillDispatchFailure === true
      ? String(error.message || '技能结算失败')
      : '技能结算失败';
    if (error?.skillDispatchFailure !== true) {
      this.logger.error?.('[realtime] skill dispatch failed', error);
    }
    this.sendError(connection, code, message);
    const entity = connection.entity;
    const target = pending.targetSnapshot;
    const targetHp = Math.max(0, Number(target?.hp) || 0);
    const targetMaxHp = Math.max(
      targetHp,
      Number(target?.maxHp) || targetHp,
    );
    this.recordSkillEffectResult(
      connection,
      buildRfW047FailureResult({
        effectId: preparedSkillEffectId(pending.prepared),
        code,
        message,
        stage: 'dispatch',
        reason: 1,
        atMs: completedAt,
        skillId: pending.skillId,
        artId: pending.artId,
        attackerId: entity.id,
        targetId: target?.id ?? entity.id,
        attackerName: entity.name,
        targetName: target?.name ?? entity.name,
        caster: {
          ...entity,
          mp: commit.mpBefore,
          sp: commit.spBefore,
        },
        casterAfter: entity,
        target: {
          hp: targetHp,
          maxHp: targetMaxHp,
        },
        targetHpBefore: targetHp,
        targetHpAfter: targetHp,
        targetMaxHp,
        castResources: commit,
      }),
    );
    this.broadcast(connection.runtime, 'combat.event', {
      kind: 'skill',
      at: completedAt,
      attackerId: entity.id,
      attackerName: entity.name,
      targetId: target?.id ?? entity.id,
      targetName: target?.name ?? entity.name,
      ...(target?.mobId ? { mobId: target.mobId } : {}),
      skillId: pending.skillId,
      skillName: pending.skill?.name ?? pending.prepared.skill?.name,
      artId: pending.artId,
      effectKind: pending.prepared.kind === 'heal' ? 'heal' : 'damage',
      hit: false,
      damage: 0,
      targetHp: target?.hp ?? 0,
      targetMaxHp: target?.maxHp ?? 0,
      stage: 'dispatch',
      reason: 1,
      code,
      missed: code === 'MOB_NOT_FOUND',
      zeroDamage: true,
      mpBefore: commit.mpBefore,
      mpCost: commit.mpCost,
      mpAfter: entity.mp,
      spBefore: commit.spBefore,
      spCost: commit.spCost,
      spAfter: entity.sp,
      spDebited: true,
      cooldownKey: commit.cooldownKey,
      nextReadyAt: commit.nextReadyAt,
      defeated: false,
      lifecycle: {
        pendingAt: pending.startedAt,
        castBodyAt: completedAt,
        castingTimeMs: pending.castingTimeMs,
        cleanupAfterDispatch: true,
      },
      rulesSource: pending.prepared.source,
      ...(pending.artPlan ? { artPlan: pending.artPlan } : {}),
    });
    this.broadcastSnapshot(connection.runtime);
    return false;
  }

  dispatchPendingRfW047SkillEffect(
    connection,
    pending,
    completedAt,
    commit,
    effectId,
  ) {
    const entity = connection.entity;
    const prepared = pending.prepared;
    const classification = classifyRfW047DirectEffect(effectId);
    if (classification.defaultNoop) {
      const noop = resolveRfW047Effect({
        effectId,
        atMs: completedAt,
      });
      this.broadcast(connection.runtime, 'combat.event', {
        kind: 'skill',
        at: completedAt,
        attackerId: entity.id,
        attackerName: entity.name,
        targetId: pending.targetSnapshot?.id ?? entity.id,
        targetName: pending.targetSnapshot?.name ?? entity.name,
        skillId: pending.skillId,
        skillName: pending.skill?.name ?? prepared.skill?.name,
        artId: pending.artId,
        effectKind: 'noop',
        effectId,
        hit: false,
        damage: 0,
        heal: 0,
        targetHp: pending.targetSnapshot?.hp ?? entity.hp,
        targetMaxHp: pending.targetSnapshot?.maxHp ?? entity.maxHp,
        stage: 'default-noop',
        reason: 0,
        code: noop.code,
        zeroDamage: true,
        defeated: false,
        mpBefore: commit.mpBefore,
        mpCost: commit.mpCost,
        mpAfter: entity.mp,
        spBefore: commit.spBefore,
        spCost: commit.spCost,
        spAfter: entity.sp,
        spDebited: true,
        cooldownKey: commit.cooldownKey,
        nextReadyAt: commit.nextReadyAt,
        rulesSource: noop.evidence.source,
        lifecycle: {
          pendingAt: pending.startedAt,
          castBodyAt: completedAt,
          castingTimeMs: pending.castingTimeMs,
          cleanupAfterDispatch: true,
        },
      });
      this.broadcastSnapshot(connection.runtime);
      return true;
    }
    if (!classification.supported || ![1, 24, 25, 26].includes(effectId)) {
      throw new SkillCastDispatchError(
        classification.classification === 'unmodeled-handler'
          ? 'RF_W047_EFFECT_NOT_MODELED'
          : 'RF_W047_EFFECT_UNKNOWN',
        '该技能效果尚未进入已闭合运行子集',
      );
    }
    const isHeal = effectId === 1;
    let mobRuntime = null;
    let target = entity;
    if (!isHeal) {
      mobRuntime = this.ensureMobRuntime(connection.runtime);
      target = pending.targetId === null || pending.targetId === undefined
        ? null
        : mobRuntime.getEntity(String(pending.targetId));
      if (!target || Number(target.hp) <= 0) {
        throw new SkillCastDispatchError(
          'MOB_NOT_FOUND',
          '目标怪物已不存在',
        );
      }
      if (pending.targetSnapshot) {
        pending.targetSnapshot.hp = Math.max(0, Number(target.hp) || 0);
        pending.targetSnapshot.maxHp = Math.max(
          pending.targetSnapshot.hp,
          Number(target.maxHp) || pending.targetSnapshot.hp,
        );
        pending.targetSnapshot.name = target.name ?? pending.targetSnapshot.name;
      }
    }
    const effectInputs = prepared.effectRuntime?.inputs
      ?? pending.effectRuntime?.inputs
      ?? pending.effectInputs
      ?? {};
    const safeEffectInputs = effectInputs
      && typeof effectInputs === 'object'
      && !Array.isArray(effectInputs)
      ? effectInputs
      : {};
    const result = resolveRfW047Effect({
      ...safeEffectInputs,
      effectId,
      atMs: completedAt,
      skillId: pending.skillId,
      artId: pending.artId,
      attackerId: entity.id,
      targetId: target.id,
      attackerName: entity.name,
      targetName: target.name,
      caster: entity,
      target,
      targetIsCaster: isHeal ? true : safeEffectInputs.targetIsCaster === true,
      castResources: commit,
    });
    if (!result.ok) {
      throw new SkillCastDispatchError(
        result.code || 'RF_W047_EFFECT_FAILED',
        result.message || '技能效果结算失败',
      );
    }
    const mutations = Array.isArray(result.mutations)
      ? result.mutations
      : [];
    for (const mutation of mutations) {
      const actor = mutation.scope === 'caster' ? entity : target;
      const current = Number(actor?.[mutation.field]);
      if (!Number.isFinite(current) || current !== mutation.before) {
        throw new SkillCastDispatchError(
          'RF_W047_STATE_DRIFT',
          '技能效果结算前状态与计划不一致',
        );
      }
    }
    let damageResult = null;
    const targetHpMutation = effectId === 26
      ? mutations.find(
          (mutation) => mutation.scope === 'target' && mutation.field === 'hp',
        )
      : null;
    if (targetHpMutation && targetHpMutation.after < targetHpMutation.before) {
      const requestedDamage = targetHpMutation.before - targetHpMutation.after;
      damageResult = mobRuntime.damageEntity(
        target.id,
        requestedDamage,
        completedAt,
        entity.id,
      );
      if (
        !damageResult
        || Number(damageResult.appliedDamage) !== requestedDamage
        || Number(target.hp) !== targetHpMutation.after
      ) {
        throw new SkillCastDispatchError(
          'RF_W047_HP_DRAIN_DAMAGE_MISMATCH',
          '生命汲取伤害回写不一致',
        );
      }
    }
    let casterChanged = false;
    let targetChanged = targetHpMutation !== null;
    for (const mutation of mutations) {
      if (mutation === targetHpMutation) continue;
      const actor = mutation.scope === 'caster' ? entity : target;
      actor[mutation.field] = mutation.after;
      if (actor === entity) {
        casterChanged = true;
      } else {
        targetChanged = true;
      }
    }
    if (casterChanged) {
      connection.character = {
        ...connection.character,
        hp: entity.hp,
        maxHp: entity.maxHp,
        mp: entity.mp,
        maxMp: entity.maxMp,
        sp: entity.sp,
        maxSp: entity.maxSp,
      };
      this.emitPlayerUpdate(connection);
      this.persistConnection(connection);
    }
    this.recordSkillEffectResult(connection, result);
    const outcome = result.outcome;
    const defeated = targetChanged && Number(target.hp) <= 0;
    const targetActor = target;
    const resourceMetadata = effectId === 24
      ? {
          resource: 'mp',
          targetMpBefore: outcome.resourceBefore,
          targetMpAfter: outcome.resourceAfter,
          targetMpDelta: outcome.resourceDelta,
          notified: outcome.update?.notified === true,
          hate: outcome.hate,
        }
      : effectId === 25
        ? {
            resource: 'sp',
            targetSpBefore: outcome.resourceBefore,
            targetSpAfter: outcome.resourceAfter,
            targetSpDelta: outcome.resourceDelta,
            notified: outcome.update?.notified === true,
            hate: outcome.hate,
          }
        : effectId === 26
          ? {
              casterHpBefore: outcome.casterHpBefore,
              casterHpAfter: entity.hp,
              leech: outcome.leech,
              resistanceResult: outcome.resistanceResult,
              resistanceOutFlagRead: false,
            }
          : {};
    this.broadcast(connection.runtime, 'combat.event', {
      kind: 'skill',
      at: completedAt,
      attackerId: entity.id,
      attackerName: entity.name,
      targetId: targetActor.id,
      targetName: targetActor.name,
      ...(targetActor.mobId ? { mobId: targetActor.mobId } : {}),
      skillId: pending.skillId,
      skillName: pending.skill?.name ?? prepared.skill?.name,
      artId: pending.artId,
      effectKind: isHeal ? 'heal' : 'damage',
      effectId,
      handler: result.effect.handler,
      hit: outcome.hit === true,
      damage: Number(outcome.damage) || 0,
      heal: Number(outcome.heal) || 0,
      targetHp: Math.max(0, Number(targetActor.hp) || 0),
      targetMaxHp: Math.max(0, Number(targetActor.maxHp) || 0),
      stage: outcome.stage,
      reason: outcome.reason,
      code: result.code,
      zeroDamage:
        !(Number(outcome.damage) > 0)
        && !(Number(outcome.heal) > 0)
        && outcome.applied !== true,
      defeated,
      mpBefore: commit.mpBefore,
      mpCost: commit.mpCost,
      mpAfter: entity.mp,
      spBefore: commit.spBefore,
      spCost: commit.spCost,
      spAfter: entity.sp,
      spDebited: true,
      cooldownKey: commit.cooldownKey,
      nextReadyAt: commit.nextReadyAt,
      ...resourceMetadata,
      effectRuntime: {
        schema: result.schema,
        applied: result.applied,
        evidenceStatus: result.evidence.evidenceStatus,
        parityClaim: false,
      },
      rulesSource: result.evidence.source,
      lifecycle: {
        pendingAt: pending.startedAt,
        castBodyAt: completedAt,
        castingTimeMs: pending.castingTimeMs,
        cleanupAfterDispatch: true,
      },
      ...(pending.artPlan ? { artPlan: pending.artPlan } : {}),
    });
    if (defeated && damageResult) {
      try {
        this.grantKillRewards(
          connection,
          targetActor,
          pending.targetContext?.mob ?? getMob(targetActor.mobId),
          completedAt,
        );
      } catch (error) {
        this.logger.error?.(
          '[realtime] skill effect kill reward failed',
          error,
        );
      }
    }
    this.broadcastSnapshot(connection.runtime);
    return true;
  }

  dispatchPendingSkillCast(
    connection,
    pending,
    completedAt,
    commit,
  ) {
    const entity = connection.entity;
    const prepared = pending.prepared;
    const effectId = preparedSkillEffectId(prepared);
    if (effectId !== 31) {
      return this.dispatchPendingRfW047SkillEffect(
        connection,
        pending,
        completedAt,
        commit,
        effectId,
      );
    }
    const isHeal = prepared.kind === 'heal';
    let mobRuntime = null;
    let target = null;
    if (!isHeal) {
      mobRuntime = this.ensureMobRuntime(connection.runtime);
      target = pending.targetId === null || pending.targetId === undefined
        ? null
        : mobRuntime.getEntity(String(pending.targetId));
      if (!target || Number(target.hp) <= 0) {
        throw new SkillCastDispatchError(
          'MOB_NOT_FOUND',
          '目标怪物已不存在',
        );
      }
      if (pending.targetSnapshot) {
        pending.targetSnapshot.hp = Math.max(0, Number(target.hp) || 0);
        pending.targetSnapshot.maxHp = Math.max(
          0,
          Number(target.maxHp) || pending.targetSnapshot.hp,
        );
        pending.targetSnapshot.name = target.name ?? pending.targetSnapshot.name;
      }
    }
    const initialTargetHp = target
      ? Math.max(0, Number(target.hp) || 0)
      : Math.max(0, Number(entity.hp) || 0);
    const initialTargetMaxHp = target
      ? Math.max(initialTargetHp, Number(target.maxHp) || initialTargetHp)
      : Math.max(initialTargetHp, Number(entity.maxHp) || initialTargetHp);
    const result = resolvePreparedSkillCast(prepared, {
      random: this.random,
    });
    if (!result?.ok) {
      throw new SkillCastDispatchError(
        result?.code || 'SKILL_EFFECT_UNRESOLVED',
        result?.message || '技能结算失败',
      );
    }
    const targetActor = isHeal ? entity : target;
    const eventBase = {
      kind: 'skill',
      at: completedAt,
      attackerId: entity.id,
      attackerName: entity.name,
      targetId: targetActor.id,
      targetName: targetActor.name,
      ...(!isHeal && targetActor.mobId ? { mobId: targetActor.mobId } : {}),
      skillId: pending.skillId,
      skillName: result.skillName,
      artId: result.artId ?? pending.artId,
      effectKind: isHeal ? 'heal' : 'damage',
      critical: result.critical === true,
      criticalRoll: result.criticalRoll ?? null,
      criticalThreshold: result.criticalThreshold ?? null,
      stage: result.stage,
      reason: result.reason,
      code: result.code ?? null,
      mpBefore: commit.mpBefore,
      mpCost: commit.mpCost,
      mpAfter: entity.mp,
      spBefore: commit.spBefore,
      spCost: commit.spCost,
      spAfter: entity.sp,
      spDebited: true,
      cooldownKey: commit.cooldownKey,
      nextReadyAt: commit.nextReadyAt,
      numberConsumed: result.numberConsumed,
      rulesSource: result.source,
      lifecycle: {
        pendingAt: pending.startedAt,
        castBodyAt: completedAt,
        castingTimeMs: pending.castingTimeMs,
        cleanupAfterDispatch: true,
      },
      ...(pending.artPlan ? { artPlan: pending.artPlan } : {}),
    };
    const recordPrimaryMeleeResult = ({
      hit,
      appliedDamage,
      targetHpBefore,
      targetHpAfter,
    }) => {
      const plan = resolveRfW047Effect({
        effectId: 31,
        atMs: completedAt,
        skillId: pending.skillId,
        artId: result.artId ?? pending.artId,
        attackerId: entity.id,
        targetId: targetActor.id,
        attackerName: entity.name,
        targetName: targetActor.name,
        hit,
        critical: result.critical === true,
        stage: result.stage,
        reason: result.reason,
        code: result.code ?? null,
        appliedDamage,
        rolledDamage: result.rolledDamage,
        rawDamage: result.rawDamage,
        evaluatedDamage: result.evaluatedDamage,
        numberConsumed: result.numberConsumed,
        caster: {
          ...entity,
          mp: commit.mpBefore,
          sp: commit.spBefore,
        },
        target: {
          ...(targetActor.mobId ? {} : { rawKind: targetActor.rawKind }),
          hp: targetHpAfter,
          maxHp: initialTargetMaxHp,
        },
        targetHpBefore,
        targetHpAfter,
        targetMaxHp: initialTargetMaxHp,
        castResources: commit,
      });
      if (!plan.ok) {
        this.logger.error?.(
          '[realtime] RF-W047 primary-melee result rejected',
          plan.code,
        );
      }
      this.recordSkillEffectResult(connection, plan);
      return plan;
    };
    if (isHeal) {
      const appliedHeal = result.hit === false
        ? 0
        : Math.max(0, Number(result.heal) || 0);
      const hit = appliedHeal > 0;
      if (hit) {
        entity.hp = Math.max(
          0,
          Math.min(entity.maxHp, Number(result.targetHpAfter) || 0),
        );
        connection.character = {
          ...connection.character,
          hp: entity.hp,
        };
      }
      this.broadcast(connection.runtime, 'combat.event', {
        ...eventBase,
        hit,
        heal: appliedHeal,
        damage: 0,
        targetHp: entity.hp,
        targetMaxHp: entity.maxHp,
        zeroDamage: !hit,
        defeated: false,
      });
      if (hit) {
        this.emitPlayerUpdate(connection);
        this.persistConnection(connection);
      }
      this.broadcastSnapshot(connection.runtime);
      return true;
    }
    const shouldApplyDamage = result.hit === true
      && Number(result.damage) > 0;
    if (!shouldApplyDamage) {
      const missed = result.stage === 'miss';
      recordPrimaryMeleeResult({
        hit: false,
        appliedDamage: 0,
        targetHpBefore: initialTargetHp,
        targetHpAfter: initialTargetHp,
      });
      this.broadcast(connection.runtime, 'combat.event', {
        ...eventBase,
        hit: false,
        damage: 0,
        targetHp: initialTargetHp,
        targetMaxHp: initialTargetMaxHp,
        distance: result.distance,
        missed,
        zeroDamage: true,
        blur: result.blur ?? null,
        blurRoll: result.blurRoll ?? null,
        miss: result.miss ?? null,
        missRoll: result.missRoll ?? null,
        protect: result.protect ?? null,
        protectRolls: result.protectRolls ?? [],
        defeated: false,
      });
      this.broadcastSnapshot(connection.runtime);
      return true;
    }
    const damageResult = mobRuntime.damageEntity(
      target.id,
      result.damage,
      completedAt,
      entity.id,
    );
    if (!damageResult || !Number.isFinite(Number(damageResult.appliedDamage))) {
      throw new SkillCastDispatchError(
        'SKILL_DISPATCH_FAILED',
        '技能伤害结算失败',
      );
    }
    const appliedDamage = Math.max(0, Number(damageResult.appliedDamage));
    const hit = appliedDamage > 0;
    const defeated = hit && damageResult.killed === true;
    const targetHpAfter = Math.max(
      0,
      Number(damageResult.entity?.hp ?? target.hp) || 0,
    );
    recordPrimaryMeleeResult({
      hit,
      appliedDamage,
      targetHpBefore: initialTargetHp,
      targetHpAfter,
    });
    this.broadcast(connection.runtime, 'combat.event', {
      ...eventBase,
      hit,
      damage: appliedDamage,
      targetHp: targetHpAfter,
      targetMaxHp: initialTargetMaxHp,
      distance: result.distance,
      zeroDamage: !hit,
      defeated,
    });
    if (!hit) {
      this.broadcastSnapshot(connection.runtime);
      return true;
    }
    if (defeated) {
      try {
        this.grantKillRewards(
          connection,
          target,
          pending.targetContext?.mob ?? getMob(target.mobId),
          completedAt,
        );
      } catch (error) {
        this.logger.error?.('[realtime] skill kill reward failed', error);
      }
    }
    this.broadcastSnapshot(connection.runtime);
    return true;
  }

  completePendingSkillCast(connection, completionAt = this.now()) {
    const pending = connection?.pendingCast;
    if (!pending) {
      return false;
    }
    const completedAt = Number.isFinite(Number(completionAt))
      ? Number(completionAt)
      : this.now();
    if (completedAt < pending.dueAt) {
      return false;
    }
    pending.phase = 'cast_body';
    connection.castPhase = 'cast_body';
    let cleanupReason = 'completed';
    if (
      connection.state !== 'active'
      || connection.runtime !== pending.runtime
      || !connection.entity
      || !connection.character
      || this.isConnectionDead(connection)
    ) {
      cleanupReason = 'invalid_connection';
      this.cleanupPendingSkillCast(connection, cleanupReason, pending);
      return false;
    }
    if (pending.kind === 'item-cast') {
      try {
        return this.completePendingItemCast(connection, pending, completedAt);
      } finally {
        this.cleanupPendingSkillCast(connection, 'completed', pending);
      }
    }
    try {
      const commit = this.commitPendingSkillCastResources(
        connection,
        pending,
        completedAt,
      );
      if (!commit.ok) {
        cleanupReason = commit.code;
        this.sendError(connection, commit.code, commit.message);
        return false;
      }
      try {
        this.emitPlayerUpdate(connection);
      } catch (error) {
        this.logger.error?.('[realtime] skill resource update failed', error);
      }
      this.persistConnection(connection);
      try {
        return this.dispatchPendingSkillCast(
          connection,
          pending,
          completedAt,
          commit,
        );
      } catch (error) {
        cleanupReason = 'dispatch_failed';
        return this.handleSkillDispatchFailure(
          connection,
          pending,
          completedAt,
          commit,
          error,
        );
      }
    } finally {
      this.cleanupPendingSkillCast(connection, cleanupReason, pending);
    }
  }

  applyResetSkillItemEffect(connection, plan, completedAt) {
    const entity = connection.entity;
    const character = connection.character;
    const learnedSkills = [];
    const skillPoints = Number.isSafeInteger(Number(entity.skillPoints))
      ? Number(entity.skillPoints)
      : Math.max(0, Number(character.skillPoints) || 0);
    const preserved = {
      level: entity.level,
      exp: entity.xp,
      hp: entity.hp,
      mp: entity.mp,
      sp: entity.sp,
      gold: entity.gold,
    };
    const classId = character.classId
      ?? character.initialState?.classId
      ?? entity.classId
      ?? null;
    const existingSpellbook = character.initialState?.spellbook
      ?? character.spellbook
      ?? null;
    const spellbook = rebuildSpellbookFromSkills({
      classId,
      learnedSkills,
      existingSpellbook,
    });
    entity.learnedSkills = learnedSkills;
    entity.skillPoints = skillPoints;
    connection.character = {
      ...character,
      learnedSkills,
      skillPoints,
      initialState: character.initialState
        ? { ...character.initialState, spellbook }
        : character.initialState,
    };
    this.persistConnection(connection);
    let persistedCharacter = connection.character;
    if (typeof this.db.saveCharacterSpellbook === 'function') {
      persistedCharacter = this.db.saveCharacterSpellbook(
        entity.id,
        spellbook,
      ) ?? persistedCharacter;
    }
    connection.character = {
      ...persistedCharacter,
      learnedSkills,
      skillPoints,
      initialState: persistedCharacter.initialState
        ? { ...persistedCharacter.initialState, spellbook }
        : persistedCharacter.initialState,
    };
    entity.learnedSkills = learnedSkills;
    entity.skillPoints = skillPoints;
    this.emitPlayerUpdate(connection);
    return {
      artId: plan.artId,
      effectId: plan.effect.effect1,
      learnedSkills,
      skillPoints,
      preserved,
      spellbook,
      at: completedAt,
    };
  }

  completePendingItemCast(connection, pending, completedAt) {
    const plan = pending.prepared;
    const commit = this.commitPendingSkillCastResources(
      connection,
      pending,
      completedAt,
    );
    if (!commit.ok) {
      this.sendError(connection, commit.code, commit.message);
      return false;
    }
    try {
      this.emitPlayerUpdate(connection);
    } catch (error) {
      this.logger.error?.('[realtime] item cast resource update failed', error);
    }
    this.persistConnection(connection);
    try {
      this.db.consumeInventoryItem(
        connection.entity.id,
        pending.inventoryItemId,
        1,
        pending.expectedQuantity,
      );
    } catch (error) {
      if (error instanceof AppError) {
        this.sendError(connection, error.code, error.message);
      } else {
        this.logger.error?.('[realtime] item cast consume failed', error);
        this.sendError(connection, 'ITEM_CAST_FAILED', '卷轴消耗失败');
      }
      return false;
    }
    const inventoryRows = typeof this.db.getInventory === 'function'
      ? this.db.getInventory(connection.entity.id)
      : [];
    const inventoryPayload = serializeInventory(inventoryRows);
    if (plan.kind === 'reset-skill-scroll') {
      let resetResult;
      try {
        resetResult = this.applyResetSkillItemEffect(connection, plan, completedAt);
      } catch (error) {
        this.logger.error?.('[realtime] reset skill item effect failed', error);
        this.send(connection, 'inventory.updated', { items: inventoryPayload });
        this.sendError(connection, 'ITEM_CAST_FAILED', '重置技能效果保存失败');
        return false;
      }
      this.send(connection, 'skill.reset', {
        itemId: plan.itemId,
        itemName: plan.itemName,
        artId: plan.artId,
        effectId: plan.effect.effect1,
        learnedSkills: resetResult.learnedSkills,
        skillPoints: resetResult.skillPoints,
        preserved: resetResult.preserved,
        spellbook: resetResult.spellbook,
        source: plan.source,
        at: completedAt,
      });
      this.send(connection, 'item.cast.completed', {
        inventoryItemId: pending.inventoryItemId,
        itemId: plan.itemId,
        itemName: plan.itemName,
        artId: plan.artId,
        effectKind: plan.kind,
        effectId: plan.effect.effect1,
        consumed: true,
        learnedSkillsAfter: resetResult.learnedSkills,
        skillPoints: resetResult.skillPoints,
        preserved: resetResult.preserved,
        castingTimeMs: pending.castingTimeMs,
        completedAt,
        source: plan.source,
      });
      this.send(connection, 'inventory.updated', { items: inventoryPayload });
      return true;
    }
    const targetRuntime = this.runtimes.get(String(plan.targetWorldId));
    if (!targetRuntime) {
      this.send(connection, 'inventory.updated', { items: inventoryPayload });
      this.sendError(connection, 'WORLD_UNAVAILABLE', '目标地图当前不可用');
      return false;
    }
    let arrival;
    try {
      arrival = findSafeArrivalPoint(
        targetRuntime.world,
        plan.arrival.x,
        plan.arrival.y,
        this.config.characterRadius,
        { avoidTransitions: true },
      );
    } catch (error) {
      this.logger.error?.('[realtime] item cast arrival failed', error);
      this.send(connection, 'inventory.updated', { items: inventoryPayload });
      this.sendError(connection, 'ITEM_CAST_FAILED', '传送落点不可用');
      return false;
    }
    let character;
    try {
      character = typeof this.db.teleportCharacter === 'function'
        ? this.db.teleportCharacter(connection.entity.id, {
            worldId: plan.targetWorldId,
            x: arrival.x,
            y: arrival.y,
          })
        : {
            ...connection.character,
            worldId: plan.targetWorldId,
            x: arrival.x,
            y: arrival.y,
          };
    } catch (error) {
      this.logger.error?.('[realtime] item cast teleport persistence failed', error);
      this.send(connection, 'inventory.updated', { items: inventoryPayload });
      this.sendError(connection, 'ITEM_CAST_FAILED', '传送落点保存失败');
      return false;
    }
    const oldRuntime = connection.runtime;
    oldRuntime.mobRuntime?.clearAggroForPlayer(connection.entity.id, completedAt);
    oldRuntime.entities.delete(connection.entity.id);
    connection.runtime = targetRuntime;
    connection.character = character;
    connection.entity.x = arrival.x;
    connection.entity.y = arrival.y;
    resetJumpState(
      connection.entity,
      targetRuntime.world,
      this.jumpPhysics,
    );
    connection.entity.terrainSupport = resolveEntityTerrainSupport(
      connection.entity,
      targetRuntime.world,
      this.jumpPhysics,
    );
    connection.entity.dirX = 0;
    connection.entity.dirY = 0;
    connection.dirX = 0;
    connection.dirY = 0;
    connection.lastMoveVector = '0,0';
    this.refreshConnectionCombat(connection, character);
    targetRuntime.entities.set(connection.entity.id, connection.entity);
    this.ensureMobRuntime(targetRuntime);
    this.send(
      connection,
      'travel.arrived',
      this.sessionPayload(connection, targetRuntime),
    );
    this.send(connection, 'item.cast.completed', {
      inventoryItemId: pending.inventoryItemId,
      itemId: plan.itemId,
      itemName: plan.itemName,
      artId: plan.artId,
      portalId: plan.portalId,
      targetWorldId: plan.targetWorldId,
      consumed: true,
      castingTimeMs: pending.castingTimeMs,
      completedAt,
      source: plan.source,
    });
    this.send(connection, 'inventory.updated', { items: inventoryPayload });
    this.broadcastSnapshot(oldRuntime);
    this.broadcastSnapshot(targetRuntime);
    return true;
  }

  processPendingSkillCasts({ runtime = null, now = this.now() } = {}) {
    const wallNow = Number(now);
    if (!Number.isFinite(wallNow)) {
      return 0;
    }
    let processed = 0;
    for (const connection of Array.from(this.connections)) {
      if (runtime && connection.runtime !== runtime) {
        continue;
      }
      const pending = connection.pendingCast;
      if (
        connection.state !== 'active'
        || !pending
        || pending.dueAt > wallNow
      ) {
        continue;
      }
      this.completePendingSkillCast(connection, wallNow);
      processed += 1;
    }
    return processed;
  }

  cleanupPendingSkillCast(
    connection,
    reason = 'cleanup',
    pending = connection?.pendingCast,
  ) {
    if (!connection || !pending || connection.pendingCast !== pending) {
      return false;
    }
    pending.phase = 'cleanup';
    connection.pendingCast = null;
    connection.castPhase = null;
    if (connection.entity?.pendingCastId === pending.id) {
      delete connection.entity.pendingCastId;
    }
    connection.lastCastCleanup = {
      id: pending.id,
      reason,
      at: this.now(),
      resourcesCommitted: pending.resourcesCommitted === true,
    };
    return true;
  }

  handleSkill(connection, payload) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    if (!this.requireNotCasting(connection, now)) {
      return;
    }
    if (!this.allowCombatAction(connection, now)) {
      return;
    }
    const skillId = Number(payload.skillId);
    if (!Number.isSafeInteger(skillId) || skillId < 1) {
      this.sendError(connection, 'INVALID_SKILL', '技能编号无效');
      return;
    }
    const skill = getSkill(skillId);
    if (!skill) {
      this.sendError(connection, 'SKILL_NOT_FOUND', '技能不存在');
      return;
    }
    const runtime = getSkillRuntimeState(skill);
    if (runtime.category === 'system-only') {
      this.sendError(connection, 'SKILL_NOT_AVAILABLE', '系统专用技能不能在游戏内学习或施放');
      return;
    }
    if (!runtime.castable) {
      this.sendError(
        connection,
        'SKILL_EFFECT_UNRESOLVED',
        runtime.category === 'passive'
          ? '被动技能不能主动施放'
          : runtime.category === 'skill-family'
            ? '该技能系谱没有独立的主动效果映射，不能直接施放'
            : '该技能目前无法施放',
      );
      return;
    }
    const effect = getGameplayRules().skillEffects[String(skillId)];
    const isHeal = effect?.kind === 'heal';
    let targetContext = null;
    let target = null;
    if (!isHeal) {
      targetContext = this.resolveHostileMobTarget(connection, payload.targetId);
      if (!targetContext) {
        return;
      }
      target = targetContext.target;
    }
    const entity = connection.entity;
    const castTarget = target
      ? { ...target, attackable: true, hostile: true }
      : null;
    const hasExplicitArt = payload.artId !== undefined
      && payload.artId !== null
      && payload.artId !== '';
    const prepared = prepareSkillCast({
      character: connection.character,
      attacker: {
        ...entity,
        ...connection.combatStats,
        skillCooldowns: entity.skillCooldowns,
      },
      target: castTarget,
      skill,
      learnedSkills: entity.learnedSkills,
      now,
      artId: hasExplicitArt ? payload.artId : null,
    });
    if (!prepared.ok) {
      this.sendError(connection, prepared.code, prepared.message);
      return;
    }
    const classId = Number(
      connection.character?.classId
      ?? connection.character?.initialState?.classId
      ?? entity.classId
      ?? 0,
    ) || null;
    const learnedArtIds = collectLearnedArtIds(connection.character);
    const artRequest = {
      skillId,
      classId,
      skillLevel: prepared.skillLevel,
      artId: hasExplicitArt ? prepared.artId : null,
      ...(learnedArtIds ? { learnedArtIds } : {}),
    };
    const artPlan = buildCombatArtPlan(artRequest, {
      distance: prepared.distance,
      effectKind: isHeal ? 'heal' : 'damage',
    });
    const resolvedArtPlan = artPlan?.ok === true ? artPlan : null;
    const pending = this.createPendingSkillCast(connection, {
      prepared,
      skill,
      skillId,
      targetContext,
      artRequest,
      artPlan: resolvedArtPlan,
      startedAt: now,
    });
    if (!pending) {
      this.sendError(connection, 'CAST_IN_PROGRESS', '当前正在施法中');
      return;
    }
    if (pending.castingTimeMs <= 0) {
      this.completePendingSkillCast(connection, now);
    }
  }

  handleLearnSkill(connection, payload) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const skillId = Number(payload.skillId);
    if (!Number.isSafeInteger(skillId) || skillId < 1) {
      this.sendError(connection, 'INVALID_SKILL', '技能编号无效');
      return;
    }
    let character = typeof this.db.getCharacter === 'function'
      ? this.db.getCharacter(connection.entity.id)
      : connection.character;
    if (!character) {
      this.sendError(connection, 'CHARACTER_NOT_FOUND', '角色不存在');
      return;
    }
    const result = learnSkill({
      character,
      learnedSkills: character.learnedSkills,
      skillId,
      skillPoints: character.skillPoints,
    });
    if (!result.ok) {
      this.sendError(connection, result.code, result.message);
      return;
    }
    try {
      const learnedEntry = result.learnedSkills.find(
        (entry) => Number(entry.skillId) === skillId,
      );
      const spellbook = advanceSpellbookForSkill({
        spellbook: character.initialState?.spellbook ?? null,
        classId: (
          character.classId
          ?? character.initialState?.classId
          ?? connection.entity.classId
        ),
        skillId,
        skillLevel: learnedEntry?.level ?? result.skill?.level ?? 1,
      });
      character = typeof this.db.spendSkillPoint === 'function'
        ? this.db.spendSkillPoint(
            character.id,
            character.skillPoints,
            result.learnedSkills,
            spellbook,
          )
        : {
            ...character,
            skillPoints: result.skillPoints,
            learnedSkills: result.learnedSkills,
            initialState: character.initialState
              ? { ...character.initialState, spellbook }
              : character.initialState,
          };
      if (
        character.initialState
        && JSON.stringify(character.initialState.spellbook) !== JSON.stringify(spellbook)
      ) {
        character = {
          ...character,
          initialState: {
            ...character.initialState,
            spellbook,
          },
        };
      }
      this.refreshConnectionCombat(connection, character);
      this.persistConnection(connection);
      this.send(connection, 'skill.learned', {
        skill: result.skill,
        skillPoints: connection.entity.skillPoints,
        learnedSkills: connection.entity.learnedSkills,
        spellbook,
        source: result.source,
        at: this.now(),
      });
      this.emitPlayerUpdate(connection);
    } catch (error) {
      if (error instanceof AppError) {
        this.sendError(connection, error.code, error.message);
        return;
      }
      this.logger.error?.('[realtime] learn skill failed', error);
      this.sendError(connection, 'SKILL_LEARN_FAILED', '学习技能失败');
    }
  }

  grantKillRewards(connection, target, mob, now) {
    const entity = connection.entity;
    const runtime = connection.runtime;
    const inventory = typeof this.db.getInventory === 'function'
      ? this.db.getInventory(entity.id)
      : (connection.inventory ?? []);
    let questUpdate = null;
    let pendingQuestDefinition = null;
    const rawQuests = this.rawCharacterQuests(entity.id);
    for (const definition of TEMPORARY_QUESTS) {
      if (definition.objective?.type !== 'kills') {
        continue;
      }
      const record = rawQuests.find(
        (quest) => quest.questId === definition.id && quest.status === 'active',
      );
      if (!record) {
        continue;
      }
      const advanced = applyKillToQuestProgress(definition, record.progress);
      if (!advanced?.changed) {
        continue;
      }
      pendingQuestDefinition = definition;
      questUpdate = {
        questId: definition.id,
        progress: advanced.progress,
        status: advanced.ready ? 'ready' : 'active',
        now,
      };
      break;
    }
    const rewards = resolveKillRewards({
      mob,
      playerLevel: entity.level,
      random: this.random,
      skillExpPortion: entity.skillXpPortion
        ?? connection.character?.skillXpPortion
        ?? 40,
    });
    const progression = applyXpAndLevels({
      character: {
        ...connection.character,
        id: entity.id,
        raceId: entity.raceId,
        classId: entity.classId,
        level: entity.level,
        xp: entity.xp,
        skillXp: entity.skillXp ?? connection.character?.skillXp ?? 0,
        skillXpPortion: entity.skillXpPortion
          ?? connection.character?.skillXpPortion
          ?? rewards.diagnostics.skillExpPortion,
        hp: entity.hp,
        maxHp: entity.maxHp,
        mp: entity.mp,
        maxMp: entity.maxMp,
        sp: entity.sp,
        maxSp: entity.maxSp,
        skillPoints: entity.skillPoints,
        learnedSkills: entity.learnedSkills,
      },
      xpGain: rewards.xp,
      skillXpGain: rewards.skillXp,
      skillExpPortion: rewards.diagnostics.skillExpPortion,
      inventory,
    });
    const state = {
      worldId: runtime.world.id,
      x: entity.x,
      y: entity.y,
      hp: progression.resources.hp,
      maxHp: progression.resources.maxHp,
      mp: progression.resources.mp,
      maxMp: progression.resources.maxMp,
      sp: progression.resources.sp,
      maxSp: progression.resources.maxSp,
      level: progression.level,
      xp: progression.xp,
      skillXp: progression.skillXp,
      skillXpPortion: progression.skillXpPortion,
      gold: entity.gold + rewards.gold,
      skillPoints: entity.skillPoints + progression.skillPointsAwarded,
      learnedSkills: entity.learnedSkills,
      skillCooldowns: entity.skillCooldowns,
    };
    const pendingDrops = [...rewards.drops];
    const grantedDrops = [];
    const skippedDrops = [...rewards.skippedDrops];
    const definitions = Object.fromEntries(
      pendingDrops.map((drop) => [
        drop.itemKey,
        { stackable: false, maxStack: 1 },
      ]),
    );
    let persisted = null;
    if (typeof this.db.applyCombatReward === 'function') {
      while (!persisted) {
        const additions = pendingDrops.map((drop) => ({
          itemKey: drop.itemKey,
          quantity: drop.quantity,
        }));
        try {
          persisted = this.db.applyCombatReward(
            entity.id,
            state,
            additions,
            definitions,
            this.config.inventorySlots,
            questUpdate,
          );
          grantedDrops.push(...pendingDrops);
          pendingDrops.length = 0;
        } catch (error) {
          if (
            error instanceof AppError
            && error.code === 'INVENTORY_FULL'
            && pendingDrops.length > 0
          ) {
            skippedDrops.push({
              ...pendingDrops.pop(),
              reason: 'INVENTORY_FULL',
            });
            continue;
          }
          if (
            error instanceof AppError
            && error.code === 'QUEST_STATE_CHANGED'
            && questUpdate
          ) {
            questUpdate = null;
            pendingQuestDefinition = null;
            continue;
          }
          this.logger.error?.('[realtime] combat reward persistence failed', error);
          break;
        }
      }
    }
    if (persisted) {
      connection.character = persisted.character;
      connection.inventory = persisted.inventory;
    } else {
      connection.character = { ...connection.character, ...state };
      connection.inventory = inventory;
    }
    const persistedQuest = persisted?.quest ?? null;
    this.refreshConnectionCombat(connection, connection.character);
    this.persistConnection(connection);
    const quests = this.questSummaries(connection);
    this.send(connection, 'combat.reward', {
      at: now,
      mobId: target.mobId,
      mobName: target.name,
      xp: rewards.xp,
      skillXp: rewards.skillXp,
      totalXp: rewards.totalXp,
      gold: rewards.gold,
      drops: grantedDrops.map((drop) => ({
        itemId: drop.itemId,
        itemKey: drop.itemKey,
        name: getItem(drop.itemId)?.name ?? target.name,
        quantity: drop.quantity,
        dropSlot: drop.dropSlot,
      })),
      skippedDrops,
      leveledUp: progression.leveledUp,
      levelUps: progression.levelUps,
      skillPointsAwarded: progression.skillPointsAwarded,
      skillPoints: connection.entity.skillPoints,
      level: connection.entity.level,
      xpTotal: connection.entity.xp,
      xpRequired: progression.xpRequired,
      xpPercent: progression.xpPercent,
      skillXpTotal: connection.entity.skillXp,
      skillLevel: progression.skillExperience.skillLevel,
      skillXpInLevel: progression.skillExperience.skillXpInLevel,
      skillXpRequired: progression.skillExperience.skillXpRequired,
      skillXpPercent: progression.skillExperience.skillXpPercent,
      goldTotal: connection.entity.gold,
      rulesSource: {
        rewards: rewards.source,
        progression: progression.source,
      },
      quests,
      player: this.playerPayload(connection),
    });
    this.emitPlayerUpdate(connection);
    if (persistedQuest && pendingQuestDefinition) {
      this.send(connection, 'quest.updated', {
        quests,
        changedQuestId: pendingQuestDefinition.id,
        reason: persistedQuest.status === 'ready' ? 'ready' : 'progress',
        progress: persistedQuest.progress,
        status: persistedQuest.status,
        at: now,
      });
    }
  }

  handlePlayerRefresh(connection) {
    try {
      const character = typeof this.db.getCharacter === 'function'
        ? this.db.getCharacter(connection.entity.id)
        : connection.character;
      this.refreshConnectionCombat(connection, character ?? connection.character);
      this.emitPlayerUpdate(connection);
    } catch (error) {
      this.logger.error?.('[realtime] player refresh failed', error);
      this.sendError(connection, 'REFRESH_FAILED', '角色状态刷新失败');
    }
  }

  handleGateTravel(connection, payload) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const gate = getWorldPortal(
      connection.runtime.world,
      payload.portalId ?? payload.gateId,
    );
    if (!gate) {
      this.sendError(connection, 'TRAVEL_GATE_NOT_FOUND', '当前地图不存在这个实体传送门');
      return;
    }
    this.handleTravel(
      connection,
      { worldId: gate.destinationZoneId },
      {
        gate,
        hitPoint: { x: connection.entity.x, y: connection.entity.y },
      },
    );
  }

  applyTravelSafepointAfterFailure(connection, {
    currentZoneId,
    destinationZoneId,
  }) {
    const safepoint = resolveTravelSafepoint({
      currentZoneId,
      destinationZoneId,
      z: connection.entity?.z,
      validationFailed: true,
      handoffSucceeded: false,
    });
    if (!safepoint.eligible || !connection.entity || !connection.runtime) {
      return null;
    }
    const oldRuntime = connection.runtime;
    const targetRuntime = this.runtimes.get(safepoint.targetZoneId) ?? oldRuntime;
    const arrival = findSafeArrivalPoint(
      targetRuntime.world,
      targetRuntime.world.spawn.x,
      targetRuntime.world.spawn.y,
      this.config.characterRadius,
      { avoidTransitions: true },
    );
    if (oldRuntime !== targetRuntime) {
      oldRuntime.mobRuntime?.clearAggroForPlayer(
        connection.entity.id,
        this.now(),
      );
      oldRuntime.entities.delete(connection.entity.id);
      connection.runtime = targetRuntime;
      targetRuntime.entities.set(connection.entity.id, connection.entity);
      this.ensureMobRuntime(targetRuntime);
    }
    connection.entity.x = arrival.x;
    connection.entity.y = arrival.y;
    resetJumpState(
      connection.entity,
      targetRuntime.world,
      this.jumpPhysics,
    );
    connection.entity.terrainSupport = resolveEntityTerrainSupport(
      connection.entity,
      targetRuntime.world,
      this.jumpPhysics,
    );
    connection.entity.dirX = 0;
    connection.entity.dirY = 0;
    connection.dirX = 0;
    connection.dirY = 0;
    connection.lastMoveVector = '0,0';
    if (connection.character) {
      connection.character = {
        ...connection.character,
        worldId: targetRuntime.world.id,
        x: arrival.x,
        y: arrival.y,
      };
    }
    this.persistConnection(connection);
    this.send(
      connection,
      'travel.arrived',
      {
        ...this.sessionPayload(connection, targetRuntime),
        safepoint,
      },
    );
    this.broadcastSnapshot(oldRuntime);
    if (targetRuntime !== oldRuntime) {
      this.broadcastSnapshot(targetRuntime);
    }
    return safepoint;
  }

  handleTravel(
    connection,
    payload,
    { gate = null, automatic = false, hitPoint = null } = {},
  ) {
    if (!this.requireAlive(connection)) {
      return;
    }
    const now = this.now();
    if (!this.requireNotCasting(connection, now)) {
      return;
    }
    if (gate && !automatic) {
      if (
        gate.zoneId !== connection.runtime.world.id
        || !getWorldPortal(connection.runtime.world, gate.id)
      ) {
        this.sendError(connection, 'TRAVEL_GATE_INVALID', '传送门与当前地图不匹配');
        return;
      }
      const distance = Math.hypot(
        connection.entity.x - gate.x,
        connection.entity.y - gate.y,
      );
      if (distance > gate.interactionRadius) {
        this.sendError(
          connection,
          'TRAVEL_GATE_TOO_FAR',
          '请走近传送门后再进入传送阵',
        );
        return;
      }
    }
    if (connection.translocate !== null && connection.translocate !== undefined) {
      if (!automatic) {
        this.sendError(
          connection,
          'TRAVEL_IN_FLIGHT',
          '传送请求正在处理中，请勿重复提交',
        );
      }
      return;
    }
    const currentZoneId = connection.runtime.world.id;
    const destinationZoneId = gate
      ? gate.destinationZoneId
      : String(payload.worldId ?? '');
    try {
      connection.translocate = {
        currentZoneId,
        destinationZoneId,
        portalId: gate?.id ?? null,
        automatic,
        startedAt: now,
      };
      const validation = validateTravel(currentZoneId, destinationZoneId);
      if (!validation.ok) {
        this.sendError(connection, validation.code, validation.message);
        this.applyTravelSafepointAfterFailure(connection, {
          currentZoneId,
          destinationZoneId,
        });
        return;
      }
      const destinationRuntime = this.runtimes.get(validation.to.id);
      if (!destinationRuntime) {
        this.sendError(connection, 'WORLD_UNAVAILABLE', '目标地图当前不可用');
        return;
      }
      let ticketEvaluation;
      try {
        const inventory = typeof this.db.getInventory === 'function'
          ? this.db.getInventory(connection.entity.id)
          : [];
        ticketEvaluation = evaluateTravelTicket({
          ticket: validation.ticket,
          inventory,
          inventorySlots: this.config.inventorySlots,
        });
      } catch (error) {
        this.logger.error?.('[realtime] travel ticket validation failed', error);
        this.sendError(connection, 'TRAVEL_FAILED', '传送票券校验失败');
        return;
      }
      if (!ticketEvaluation.ok) {
        this.sendError(
          connection,
          ticketEvaluation.code,
          ticketEvaluation.message,
        );
        this.applyTravelSafepointAfterFailure(connection, {
          currentZoneId,
          destinationZoneId,
        });
        return;
      }
      const zpidArrival = gate
        && hitPoint
        && validation.direction?.zpid !== undefined
        && validation.direction?.zpid !== null
        ? resolveZpidArrival({
            sourceWorld: connection.runtime.world,
            destinationWorld: destinationRuntime.world,
            direction: validation.direction,
            sourcePosition: {
              x: hitPoint.x,
              y: hitPoint.y,
              z: connection.entity.z,
            },
          })
        : null;
      const projectedArrival = zpidArrival ?? projectedTransitionArrival(
        connection.runtime.world,
        destinationRuntime.world,
        validation.direction,
        hitPoint,
      );
      const requestedArrival = projectedArrival
        && Number.isFinite(projectedArrival.x)
        && Number.isFinite(projectedArrival.y)
        ? projectedArrival
        : validation.to.arrival;
      const arrival = zpidArrival ?? findSafeArrivalPoint(
        destinationRuntime.world,
        requestedArrival.x,
        requestedArrival.y,
        this.config.characterRadius,
        { avoidTransitions: true },
      );
      if (!this.persistConnection(connection)) {
        this.sendError(connection, 'TRAVEL_FAILED', '当前位置保存失败，无法传送');
        return;
      }
      if (ticketEvaluation.consumes) {
        try {
          if (typeof this.db.consumeInventoryItem !== 'function') {
            throw new Error('database consumeInventoryItem API unavailable');
          }
          this.db.consumeInventoryItem(
            connection.entity.id,
            ticketEvaluation.inventoryItemId,
            1,
          );
        } catch (error) {
          if (error instanceof AppError) {
            this.sendError(connection, error.code, error.message);
            return;
          }
          this.logger.error?.('[realtime] travel ticket consume failed', error);
          this.sendError(connection, 'TRAVEL_FAILED', '传送票券扣除失败');
          return;
        }
      }
      let character;
      try {
        character = typeof this.db.teleportCharacter === 'function'
          ? this.db.teleportCharacter(connection.entity.id, {
              worldId: validation.to.id,
              x: arrival.x,
              y: arrival.y,
            })
          : {
              ...connection.character,
              worldId: validation.to.id,
              x: arrival.x,
              y: arrival.y,
            };
      } catch (error) {
        if (error instanceof AppError) {
          this.sendError(connection, error.code, error.message);
          return;
        }
        this.logger.error?.('[realtime] travel persistence failed', error);
        this.sendError(connection, 'TRAVEL_FAILED', '传送落点保存失败');
        return;
      }
      const oldRuntime = connection.runtime;
      oldRuntime.mobRuntime?.clearAggroForPlayer(connection.entity.id, now);
      oldRuntime.entities.delete(connection.entity.id);
      connection.runtime = destinationRuntime;
      connection.character = character;
      connection.entity.x = arrival.x;
      connection.entity.y = arrival.y;
      if (Number.isFinite(Number(arrival.z))) {
        connection.entity.z = Number(arrival.z);
      }
      resetJumpState(
        connection.entity,
        destinationRuntime.world,
        this.jumpPhysics,
      );
      if (
        zpidArrival?.usedOriginFallback === true
        && Number.isFinite(Number(arrival.z))
      ) {
        const groundZ = Number(connection.entity.z);
        const arrivalZ = Number(arrival.z);
        connection.entity.z = arrivalZ;
        connection.entity.grounded = Math.abs(arrivalZ - groundZ) <= 1e-6;
      }
      connection.entity.terrainSupport = resolveEntityTerrainSupport(
        connection.entity,
        destinationRuntime.world,
        this.jumpPhysics,
      );
      connection.entity.dirX = 0;
      connection.entity.dirY = 0;
      connection.dirX = 0;
      connection.dirY = 0;
      connection.lastMoveVector = '0,0';
      this.refreshConnectionCombat(connection, character);
      destinationRuntime.entities.set(connection.entity.id, connection.entity);
      this.ensureMobRuntime(destinationRuntime);
      this.send(
        connection,
        'travel.arrived',
        this.sessionPayload(connection, destinationRuntime),
      );
      this.broadcastSnapshot(oldRuntime);
      this.broadcastSnapshot(destinationRuntime);
    } finally {
      connection.translocate = null;
    }
  }

  handleMobAttack(mob, target, now) {
    const connection = target?.connection ?? null;
    if (
      !connection
      || connection.state !== 'active'
      || !connection.entity
      || this.isConnectionDead(connection)
    ) {
      return null;
    }
    const entity = connection.entity;
    const result = resolveBasicAttack({
      attacker: {
        ...mob,
        attackMin: mob.attackMin,
        attackMax: mob.attackMax,
        armor: mob.armor,
        attackRange: mob.attackRange,
        attackDelayMs: mob.attackDelayMs,
        lastAttackAt: mob.lastAttackAt,
        random: this.mobRandom,
      },
      target: {
        ...entity,
        armor: connection.combatStats?.armor ?? entity.armor ?? 0,
        attackable: true,
        hostile: true,
      },
      now,
      random: this.mobRandom,
    });
    if (!result.ok) {
      return null;
    }
    mob.lastAttackAt = now;
    const runtime = connection.runtime;
    if (!result.hit) {
      this.broadcast(runtime, 'combat.event', {
        kind: 'basic',
        at: now,
        attackerId: mob.id,
        attackerName: mob.name,
        targetId: entity.id,
        targetName: entity.name,
        mobId: mob.mobId,
        hit: false,
        damage: 0,
        targetHp: entity.hp,
        targetMaxHp: entity.maxHp,
        defeated: false,
        distance: result.distance,
        rulesSource: result.source,
      });
      return { result, mob, connection, killed: false };
    }

    entity.hp = result.targetHpAfter;
    this.moveSpeedForEntity(entity);
    entity.lastDamagedAt = now;
    entity.lastAttackerId = mob.id;
    connection.character = {
      ...connection.character,
      hp: entity.hp,
    };
    this.broadcast(runtime, 'combat.event', {
      kind: 'basic',
      at: now,
      attackerId: mob.id,
      attackerName: mob.name,
      targetId: entity.id,
      targetName: entity.name,
      mobId: mob.mobId,
      hit: true,
      critical: result.critical,
      damage: result.damage,
      targetHp: entity.hp,
      targetMaxHp: entity.maxHp,
      defeated: result.defeated,
      distance: result.distance,
      rulesSource: result.source,
    });
    if (result.defeated) {
      this.handlePlayerDeath(connection, mob, result, now);
      return { result, mob, connection, killed: true };
    }
    this.emitPlayerUpdate(connection);
    return { result, mob, connection, killed: false };
  }

  handlePlayerDeath(connection, mob, combatResult, now) {
    const runtime = connection.runtime;
    const entity = connection.entity;
    const respawnDelayMs = Math.max(
      0,
      Number(this.config.playerRespawnDelayMs ?? 3000),
    );
    this.cleanupPendingSkillCast(connection, 'death');
    entity.hp = 0;
    this.moveSpeedForEntity(entity);
    entity.dead = true;
    entity.diedAt = now;
    entity.respawnAt = now + respawnDelayMs;
    entity.protectedUntil = null;
    entity.dirX = 0;
    entity.dirY = 0;
    resetJumpState(entity, runtime.world, this.jumpPhysics);
    entity.terrainSupport = resolveEntityTerrainSupport(
      entity,
      runtime.world,
      this.jumpPhysics,
    );
    connection.character = {
      ...connection.character,
      hp: 0,
    };
    connection.dirX = 0;
    connection.dirY = 0;
    this.ensureMobRuntime(runtime).clearAggroForPlayer(entity.id, now);
    const payload = {
      player: this.playerPayload(connection),
      at: now,
      respawnAt: entity.respawnAt,
      respawnDelayMs,
      cause: {
        attackerId: mob.id,
        attackerName: mob.name,
        mobId: mob.mobId,
        damage: combatResult.damage,
      },
      rulesSource: MOB_AI_SOURCE,
    };
    this.send(connection, 'player.died', payload);
    this.emitPlayerUpdate(connection);
    this.persistConnection(connection);
    this.broadcastSnapshot(runtime);
  }

  respawnConnection(connection, { reason = 'auto', now = this.now() } = {}) {
    if (!connection?.entity || !connection?.runtime) {
      return false;
    }
    this.cleanupPendingSkillCast(connection, 'respawn');
    const runtime = connection.runtime;
    const entity = connection.entity;
    const arrival = findSafeArrivalPoint(
      runtime.world,
      runtime.world.spawn.x,
      runtime.world.spawn.y,
      this.config.characterRadius,
    );
    entity.x = arrival.x;
    entity.y = arrival.y;
    resetJumpState(entity, runtime.world, this.jumpPhysics);
    entity.terrainSupport = resolveEntityTerrainSupport(
      entity,
      runtime.world,
      this.jumpPhysics,
    );
    entity.hp = entity.maxHp;
    entity.mp = entity.maxMp;
    entity.sp = entity.maxSp;
    entity.dead = false;
    entity.diedAt = null;
    entity.respawnAt = null;
    entity.lastAttackAt = null;
    entity.lastDamagedAt = null;
    entity.lastAttackerId = null;
    entity.skillCooldowns = {};
    entity.dirX = 0;
    entity.dirY = 0;
    entity.protectedUntil = now + Math.max(
      0,
      Number(this.config.playerSpawnProtectionMs ?? 0),
    );
    connection.dirX = 0;
    connection.dirY = 0;
    connection.character = {
      ...connection.character,
      worldId: runtime.world.id,
      x: arrival.x,
      y: arrival.y,
      hp: entity.maxHp,
      maxHp: entity.maxHp,
      mp: entity.maxMp,
      maxMp: entity.maxMp,
      sp: entity.maxSp,
      maxSp: entity.maxSp,
      skillCooldowns: {},
    };
    this.refreshConnectionCombat(connection, connection.character);
    entity.hp = entity.maxHp;
    entity.mp = entity.maxMp;
    entity.sp = entity.maxSp;
    connection.character = {
      ...connection.character,
      hp: entity.hp,
      mp: entity.mp,
      sp: entity.sp,
    };
    this.persistConnection(connection);
    const payload = {
      player: this.playerPayload(connection),
      at: now,
      worldId: runtime.world.id,
      x: round(entity.x),
      y: round(entity.y),
      hp: entity.hp,
      maxHp: entity.maxHp,
      reason,
      rulesSource: MOB_AI_SOURCE,
    };
    this.send(connection, 'player.respawned', payload);
    this.emitPlayerUpdate(connection);
    this.broadcastSnapshot(runtime);
    return true;
  }

  handleRespawn(connection) {
    const entity = connection.entity;
    if (!entity || !this.isConnectionDead(connection)) {
      this.sendError(connection, 'PLAYER_ALIVE', '角色当前无需复活');
      return;
    }
    const now = this.now();
    if (Number.isFinite(entity.respawnAt) && now < entity.respawnAt) {
      this.sendError(connection, 'RESPAWN_NOT_READY', '复活时间尚未到达');
      return;
    }
    this.respawnConnection(connection, { reason: 'manual', now });
  }

  stepRuntimeMobs(runtime, { now, dt }) {
    if (this.config.mobAiEnabled === false) {
      return { steps: 0, attacks: 0 };
    }
    if (runtime.entities.size === 0 && !runtime.mobRuntime) {
      return { steps: 0, attacks: 0 };
    }
    const mobRuntime = this.ensureMobRuntime(runtime);
    const players = [];
    for (const connection of this.connections) {
      if (
        connection.state !== 'active'
        || connection.runtime !== runtime
        || !connection.entity
      ) {
        continue;
      }
      players.push({
        ...connection.entity,
        connection,
        character: connection.character,
      });
    }
    if (players.length === 0 && mobRuntime.aggroEntityIds.size === 0) {
      return { steps: 0, attacks: 0 };
    }
    const actions = mobRuntime.stepAi({
      now,
      dt,
      world: runtime.world,
      players,
      candidateRadius: this.config.mobAiCandidateRadius ?? 1000,
      rules: {
        ...MOB_AI_RULES,
        safeZoneRadius: this.config.mobAiSafeRadius
          ?? MOB_AI_RULES.safeZoneRadius,
      },
      canTarget: (player, mobEntity) => {
        if (
          !player.character
          || player.dead
          || this.isConnectionDead(player.connection)
        ) {
          return false;
        }
        const mob = getMob(mobEntity.mobId);
        if (!mob) return false;
        try {
          return getMobFactionRelation({
            character: player.character,
            mob,
          }).hostile;
        } catch {
          return false;
        }
      },
      move: (entity, dx, dy) => {
        const radius = this.config.mobRadius
          ?? this.config.characterRadius
          ?? 18;
        const next = moveWithCollision(
          runtime.world,
          entity.x,
          entity.y,
          dx,
          dy,
          radius,
        );
        mobRuntime.moveEntity(entity.id, next.x, next.y);
        return next;
      },
    });
    let attacks = 0;
    for (const action of actions) {
      const outcome = this.handleMobAttack(
        action.mob,
        action.attackTarget,
        now,
      );
      if (outcome?.result?.accepted) {
        attacks += 1;
      }
    }
    return { steps: actions.length, attacks };
  }

  runSimulationStep(dt, stepWallNowMs) {
    const activeConnectionsByEntityId = new Map();
    for (const connection of this.connections) {
      if (
        connection.state === 'active'
        && connection.entity
        && connection.runtime
      ) {
        activeConnectionsByEntityId.set(connection.entity.id, connection);
      }
    }

    for (const runtime of this.runtimes.values()) {
      runtime.tick += 1;
      const automaticTransitions = [];
      for (const connection of this.connections) {
        if (
          connection.state !== 'active'
          || connection.runtime !== runtime
          || !connection.entity
        ) {
          continue;
        }
        if (
          connection.entity.dead
          && Number.isFinite(connection.entity.respawnAt)
          && stepWallNowMs >= connection.entity.respawnAt
        ) {
          this.respawnConnection(connection, {
            reason: 'auto',
            now: stepWallNowMs,
          });
        }
      }
      this.processPendingSkillCasts({
        runtime,
        now: stepWallNowMs,
      });
      for (const entity of runtime.entities.values()) {
        entity.moveSpeed = this.moveSpeedForEntity(entity);
        if (entity.dead) {
          entity.moveBlockedX = false;
          entity.moveBlockedY = false;
          continue;
        }
        if (entity.dirX !== 0 || entity.dirY !== 0) {
          const previousX = entity.x;
          const previousY = entity.y;
          const distance = entity.moveSpeed * dt;
          const intendedX = previousX + entity.dirX * distance;
          const intendedY = previousY + entity.dirY * distance;
          const predictedBoundaryCrossing = findWorldTransitionCrossed(
            runtime.world,
            previousX,
            previousY,
            intendedX,
            intendedY,
          );
          const next = moveWithCollision(
            runtime.world,
            entity.x,
            entity.y,
            entity.dirX * distance,
            entity.dirY * distance,
            this.config.characterRadius,
          );
          entity.moveBlockedX = entity.dirX !== 0 && next.x === previousX;
          entity.moveBlockedY = entity.dirY !== 0 && next.y === previousY;
          entity.x = next.x;
          entity.y = next.y;
          const crossed = predictedBoundaryCrossing?.portal?.combinedZoneBoundaryExit
            ? predictedBoundaryCrossing
            : (next.x !== previousX || next.y !== previousY)
              ? findWorldTransitionCrossed(
                  runtime.world,
                  previousX,
                  previousY,
                  next.x,
                  next.y,
                )
              : null;
          if (crossed) {
            const connection = activeConnectionsByEntityId.get(entity.id);
            if (
              crossed
              && connection?.runtime === runtime
              && !this.isConnectionDead(connection)
            ) {
              automaticTransitions.push({ connection, crossed });
            }
          }
        } else {
          entity.moveBlockedX = false;
          entity.moveBlockedY = false;
        }
        const jumpStep = stepJumpState(entity, runtime.world, {
          dt,
          physics: this.jumpPhysics,
          fixedStepMs: this.fixedStepMs,
          includeSupportState: true,
        });
        entity.terrainSupport = jumpStep.supportState ?? null;
      }
      for (const { connection, crossed } of automaticTransitions) {
        if (
          connection.state !== 'active'
          || connection.runtime !== runtime
          || this.isConnectionDead(connection)
        ) {
          continue;
        }
        this.handleTravel(
          connection,
          { worldId: crossed.portal.destinationZoneId },
          {
            gate: crossed.portal,
            automatic: true,
            hitPoint: { x: crossed.x, y: crossed.y },
          },
        );
      }

      this.stepRuntimeMobs(runtime, {
        now: stepWallNowMs,
        dt,
      });
    }
  }

  runWallClockMaintenance(wallNowMs) {
    const stats = this.schedulerStats;
    const finiteWallNow = Number(wallNowMs);
    const wallNow = Number.isFinite(finiteWallNow) ? finiteWallNow : 0;
    if (wallNow < this.lastMaintenanceWallNow) {
      this.resetWallClockSchedules(wallNow);
      for (const runtime of this.runtimes.values()) {
        if (Number.isFinite(runtime.lastMobRepopCheckAt)) {
          runtime.lastMobRepopCheckAt = wallNow;
        }
      }
      stats.wallClockResyncs += 1;
    }
    this.lastMaintenanceWallNow = wallNow;
    for (const runtime of this.runtimes.values()) {
      this.initializeRuntimeSchedules(runtime, wallNow);
      if (
        runtime.mobRuntime
        && (
          !Number.isFinite(runtime.lastMobRepopCheckAt)
          || wallNow - runtime.lastMobRepopCheckAt
            >= this.config.mobRepopCheckIntervalMs
        )
      ) {
        runtime.mobRuntime.tick(wallNow);
        runtime.lastMobRepopCheckAt = wallNow;
      }

      if (wallNow >= runtime.nextSnapshotAt) {
        const lagMs = Math.max(0, wallNow - runtime.nextSnapshotAt);
        const dueWindows = Math.floor(lagMs / this.snapshotIntervalMs) + 1;
        runtime.nextSnapshotAt += dueWindows * this.snapshotIntervalMs;
        this.broadcastSnapshot(runtime);
        stats.snapshots += 1;
        stats.coalescedSnapshots += Math.max(0, dueWindows - 1);
      }
      if (wallNow >= runtime.nextPersistAt) {
        const lagMs = Math.max(0, wallNow - runtime.nextPersistAt);
        const dueWindows = Math.floor(lagMs / this.persistIntervalMs) + 1;
        runtime.nextPersistAt += dueWindows * this.persistIntervalMs;
        this.persistRuntime(runtime);
        stats.persists += 1;
        stats.coalescedPersists += Math.max(0, dueWindows - 1);
      }
    }
  }

  tick() {
    const now = Number(this.monotonicNow());
    const wallNowMs = Number(this.now());
    const stats = this.schedulerStats;
    stats.runs += 1;
    stats.lastRunAt = wallNowMs;

    let elapsedMs = now - this.lastTickAt;
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
      elapsedMs = 0;
      this.lastTickAt = Number.isFinite(now) ? now : 0;
      stats.resyncs += 1;
    }

    let stepCount = 0;
    let simulatedMs = 0;
    let droppedMs = 0;
    let droppedSteps = 0;
    if (elapsedMs > this.maxCatchUpMs) {
      const maximumSteps = Math.max(
        0,
        Math.floor((this.maxCatchUpMs + 1e-6) / this.fixedStepMs),
      );
      stepCount = maximumSteps;
      simulatedMs = stepCount * this.fixedStepMs;
      droppedMs = Math.max(0, elapsedMs - simulatedMs);
      droppedSteps = Math.max(
        0,
        Math.floor((elapsedMs + 1e-6) / this.fixedStepMs) - stepCount,
      );
      this.lastTickAt = now;
      stats.resyncs += 1;
    } else {
      stepCount = Math.floor((elapsedMs + 1e-6) / this.fixedStepMs);
      simulatedMs = stepCount * this.fixedStepMs;
      this.lastTickAt += simulatedMs;
      if (now - this.lastTickAt <= 1e-6) {
        this.lastTickAt = now;
      }
    }

    stats.steps += stepCount;
    stats.catchUpSteps += Math.max(0, stepCount - 1);
    stats.droppedSteps += droppedSteps;
    stats.droppedMs += droppedMs;
    stats.maxStepsPerRun = Math.max(stats.maxStepsPerRun, stepCount);
    stats.lastElapsedMs = elapsedMs;
    stats.lastSimulatedMs = simulatedMs;
    stats.lastDroppedMs = droppedMs;
    stats.lastSteps = stepCount;

    const dt = this.fixedStepMs / 1000;
    for (let index = 0; index < stepCount; index += 1) {
      const remainingSteps = stepCount - index - 1;
      const stepWallNowMs = wallNowMs - remainingSteps * this.fixedStepMs;
      this.runSimulationStep(dt, stepWallNowMs);
    }

    this.runWallClockMaintenance(wallNowMs);
  }

  broadcastSnapshot(runtime) {
    const players = Array.from(runtime.entities.values(), publicEntity);
    const serverTime = this.now();
    for (const connection of this.connections) {
      if (connection.runtime !== runtime || connection.state !== 'active') {
        continue;
      }
      this.send(connection, 'world.snapshot', {
        tick: runtime.tick,
        serverTime,
        tickRate: this.tickRate,
        snapshotRate: this.snapshotRate,
        players,
        mobs: this.mobSnapshotDelta(runtime, connection),
      });
    }
  }

  broadcast(runtime, type, payload) {
    for (const connection of this.connections) {
      if (connection.runtime === runtime && connection.state === 'active') {
        this.send(connection, type, payload);
      }
    }
  }

  persistRuntime(runtime) {
    for (const connection of this.connections) {
      if (connection.runtime === runtime && connection.state === 'active') {
        this.persistConnection(connection);
      }
    }
  }

  persistConnection(connection) {
    const { entity, character, runtime } = connection;
    if (!entity || !character || !runtime) {
      return true;
    }
    try {
      const skillCooldowns = normalizeSkillCooldowns(
        entity.skillCooldowns,
        this.now(),
      );
      entity.skillCooldowns = skillCooldowns;
      connection.character = {
        ...connection.character,
        skillCooldowns: { ...skillCooldowns },
      };
      if (typeof this.db.saveCharacterRuntime === 'function') {
        this.db.saveCharacterRuntime(entity.id, {
          worldId: runtime.world.id,
          x: entity.x,
          y: entity.y,
          hp: entity.hp,
          maxHp: entity.maxHp,
          mp: entity.mp,
          maxMp: entity.maxMp,
          sp: entity.sp,
          maxSp: entity.maxSp,
          level: entity.level,
          xp: entity.xp,
          skillXp: entity.skillXp,
          skillXpPortion: entity.skillXpPortion,
          gold: entity.gold,
          skillPoints: entity.skillPoints,
          learnedSkills: entity.learnedSkills,
          skillCooldowns,
        });
      } else if (typeof this.db.saveCharacterPosition === 'function') {
        this.db.saveCharacterPosition(entity.id, entity.x, entity.y);
      }
      return true;
    } catch (error) {
      this.logger.error?.('[realtime] character persistence failed', error);
      return false;
    }
  }

  refreshCharacterConnections(characterId) {
    const runtimes = new Set();
    for (const connection of this.connections) {
      if (
        connection.state === 'active'
        && connection.entity?.id === Number(characterId)
      ) {
        this.refreshConnectionCombat(connection, connection.character);
        this.emitPlayerUpdate(connection);
        if (connection.runtime) runtimes.add(connection.runtime);
      }
    }
    for (const runtime of runtimes) {
      this.broadcastSnapshot(runtime);
    }
  }

  disconnect(connection) {
    clearTimeout(connection.pendingTimer);
    connection.translocate = null;
    this.cleanupPendingSkillCast(connection, 'disconnect');
    this.connections.delete(connection);
    if (!connection.runtime || !connection.entity) {
      return;
    }
    const current = connection.runtime.entities.get(connection.entity.id);
    if (!current || current.connectionId !== connection.id) {
      return;
    }
    connection.runtime.mobRuntime?.clearAggroForPlayer(
      connection.entity.id,
      this.now(),
    );
    connection.runtime.entities.delete(connection.entity.id);
    this.persistConnection(connection);
    this.broadcastSnapshot(connection.runtime);
  }
}
