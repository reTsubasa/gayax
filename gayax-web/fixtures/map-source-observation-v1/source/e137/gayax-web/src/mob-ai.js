import {
  ENGAGED_STATUS_FLAG,
  scaleMobRange,
} from './mob-ai-exact.js';
import {
  describeAttackableDistance,
  getAttackableDistance,
  hasActorRangeMetadata,
  MODEL_RANGE_SOURCE,
} from './model-ranges.js';
import {
  assignMoveSpeedProfile,
  resolveMobMoveSpeed,
} from './movement.js';

export const MOB_AI_SOURCE = 'web-replica-temporary';

export const MOB_AI_STATES = Object.freeze({
  idle: 'idle',
  patrol: 'patrol',
  wander: 'wander',
  chase: 'chase',
  attack: 'attack',
  evade: 'evade',
});

export const MOB_AI_RULES = Object.freeze({
  source: MOB_AI_SOURCE,
  safeZoneRadius: 150,
  minAggroRadius: 30,
  maxAggroRadius: 300,
  minChaseRadius: 60,
  maxChaseRadius: 900,
  defaultChaseRadius: 300,
  defaultTerritoryRadius: 300,
  minTerritoryRadius: 60,
  maxTerritoryRadius: 900,
  defaultMoveSpeed: 100,
  returnSpeedMultiplier: 1,
  patrolArrivalRadius: 6,
  wanderRadius: 64,
  wanderPauseMs: 2500,
  maxStepSeconds: 0.25,
  exactMetScaling: true,
  lowLevelPassiveThreshold: 20,
  modelRangeSource: MODEL_RANGE_SOURCE,
});

const DEFAULT_RANGE_TARGET = Object.freeze({ model: null, height: 100 });

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function finitePositive(value, fallback = null) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function resolveMobLevel(entity) {
  if (!entity || typeof entity !== 'object') return null;
  const selectedLevel = finiteNumber(entity.selectedLevel);
  if (selectedLevel !== null) return selectedLevel;
  const directLevel = finiteNumber(entity.level);
  if (directLevel !== null) return directLevel;
  const minimum = finiteNumber(entity.level?.min);
  const maximum = finiteNumber(entity.level?.max);
  if (minimum !== null && maximum !== null) {
    return Math.max(minimum, maximum);
  }
  return maximum ?? minimum;
}

export function isLowLevelPassiveMob(entity, rules = MOB_AI_RULES) {
  const threshold = finiteNumber(rules?.lowLevelPassiveThreshold);
  if (threshold === null || threshold <= 0) return false;
  const level = resolveMobLevel(entity);
  return level !== null && level < threshold;
}

function round(value, places = 6) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function distance(left, right) {
  return Math.hypot(left.x - right.x, left.y - right.y);
}

function hashUnit(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 0xffffffff;
}

function setFacing(entity, dx, dy) {
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length <= 1e-6) {
    entity.dirX = 0;
    entity.dirY = 0;
    return;
  }
  entity.dirX = round(dx / length);
  entity.dirY = round(dy / length);
}

function clearFacing(entity) {
  entity.dirX = 0;
  entity.dirY = 0;
}

export function initializeMobAiState(entity) {
  if (!entity || typeof entity !== 'object') {
    throw new TypeError('Mob 实体必须是对象');
  }
  if (!Number.isFinite(entity.homeX)) entity.homeX = entity.x;
  if (!Number.isFinite(entity.homeY)) entity.homeY = entity.y;
  if (!Number.isFinite(entity.homeZ)) entity.homeZ = entity.z ?? 0;
  if (!Number.isFinite(entity.dirX)) entity.dirX = 0;
  if (!Number.isFinite(entity.dirY)) entity.dirY = 0;
  if (typeof entity.aiState !== 'string') {
    entity.aiState = MOB_AI_STATES.idle;
  }
  if (!Object.hasOwn(entity, 'aggroTargetId')) entity.aggroTargetId = null;
  if (!Number.isInteger(entity.patrolIndex) || entity.patrolIndex < 0) {
    entity.patrolIndex = 0;
  }
  if (entity.patrolDirection !== 1 && entity.patrolDirection !== -1) {
    entity.patrolDirection = 1;
  }
  if (!Object.hasOwn(entity, 'patrolWaitUntil')) entity.patrolWaitUntil = null;
  if (!Object.hasOwn(entity, 'aiGoalX')) entity.aiGoalX = entity.homeX;
  if (!Object.hasOwn(entity, 'aiGoalY')) entity.aiGoalY = entity.homeY;
  if (!Object.hasOwn(entity, 'aiWanderWaitUntil')) {
    entity.aiWanderWaitUntil = null;
  }
  if (!Number.isInteger(entity.aiWanderSequence)) {
    entity.aiWanderSequence = 0;
  }
  if (!Number.isInteger(entity.aiStuckTicks)) entity.aiStuckTicks = 0;
  if (!Object.hasOwn(entity, 'evadeStartedAt')) entity.evadeStartedAt = null;
  if (!Object.hasOwn(entity, 'lastAttackAt')) entity.lastAttackAt = null;
  return entity;
}

export function resolveMobAiProfile(entity, rules = MOB_AI_RULES) {
  const rawAggro = finitePositive(entity.aggroRange, 0);
  const exactMet = finiteNumber(entity.met);
  const exactAggroRange = finiteNumber(entity.rawAggroRange);
  const exactChaseRange = finiteNumber(entity.rawChaseRange);
  const useExactMetScaling = rules.exactMetScaling !== false
    && exactMet !== null
    && exactAggroRange !== null
    && exactChaseRange !== null;
  const met = useExactMetScaling ? exactMet : null;
  const exactAggro = useExactMetScaling
    ? scaleMobRange({
        rawRange: Math.max(0, exactAggroRange),
        met,
      })
    : null;
  const aggroRadius = exactAggro !== null
    ? exactAggro
    : rawAggro > 0
      ? clamp(rawAggro, rules.minAggroRadius, rules.maxAggroRadius)
      : 0;
  const aggroDetectionRadius = exactAggroRange !== null
    ? Math.max(0, exactAggroRange)
    : rawAggro > 0
      ? rawAggro
      : 0;
  const rawChase = finitePositive(entity.chaseRange, null);
  let chaseRadius = useExactMetScaling
    ? scaleMobRange({
        rawRange: Math.max(0, exactChaseRange),
        met,
      })
    : rawChase === null
      ? Math.max(aggroRadius, rules.defaultChaseRadius)
      : clamp(rawChase, rules.minChaseRadius, rules.maxChaseRadius);
  if (chaseRadius < aggroRadius) {
    chaseRadius = aggroRadius;
  }
  const rawTerritory = finitePositive(entity.territoryRadius, null);
  const territoryRadius = rawTerritory === null
    ? rules.defaultTerritoryRadius
    : clamp(rawTerritory, rules.minTerritoryRadius, rules.maxTerritoryRadius);
  const leashRadius = Math.max(
    aggroRadius,
    Math.min(chaseRadius, territoryRadius),
  );
  const speedProfile = resolveMobMoveSpeed({
    runSpeed: entity.runSpeed,
    hp: entity.hp,
    maxHp: entity.maxHp,
    positionType: entity.positionType,
    speedMod: entity.speedMod,
    defaultRunSpeed: rules.defaultMoveSpeed,
  });
  const rawAttackRange = finiteNumber(entity.attackRange);
  const explicitAttackRange = !hasActorRangeMetadata(entity)
    && rawAttackRange !== null
    && rawAttackRange >= 0
    ? rawAttackRange
    : null;
  const attackRangeDetails = describeAttackableDistance(
    entity,
    DEFAULT_RANGE_TARGET,
  );
  const attackRange = explicitAttackRange
    ?? attackRangeDetails.value;
  const attackRangeSource = explicitAttackRange === null
    ? attackRangeDetails.source
    : 'explicit-actor-range';
  const rawAttackDelay = Number(entity.attackDelayMs);
  const attackDelayMs = Number.isFinite(rawAttackDelay) && rawAttackDelay >= 0
    ? rawAttackDelay
    : 1500;
  const canMove = speedProfile.effectiveMoveSpeed > 0
    && entity.positionType !== 'fixed'
    && entity.positionType !== 'statue';
  return {
    ...speedProfile,
    aggroRadius,
    aggroDetectionRadius,
    chaseRadius,
    territoryRadius,
    leashRadius,
    moveSpeed: speedProfile.worldUnitsPerSecond,
    attackRange,
    attackRangeSource,
    attackRangeDetails,
    attackDelayMs,
    canMove,
  };
}

export function isInStarterSafeZone(
  world,
  point,
  radius = MOB_AI_RULES.safeZoneRadius,
) {
  const spawn = world?.starterVillage?.spawn
    ?? (world?.starterVillage ? world?.spawn : null);
  if (!spawn || !point) return false;
  return Math.hypot(point.x - spawn.x, point.y - spawn.y) <= radius;
}

function isAttackReady(entity, profile, now) {
  if (entity.lastAttackAt === null || entity.lastAttackAt === undefined) {
    return true;
  }
  const lastAttackAt = Number(entity.lastAttackAt);
  if (!Number.isFinite(lastAttackAt)) return true;
  return now - lastAttackAt >= profile.attackDelayMs;
}

function moveTowards(entity, target, speed, dt, context) {
  const dx = target.x - entity.x;
  const dy = target.y - entity.y;
  const remaining = Math.hypot(dx, dy);
  if (!Number.isFinite(remaining) || remaining <= 1e-6 || dt <= 0 || speed <= 0) {
    clearFacing(entity);
    return { moved: 0, remaining };
  }
  const travel = Math.min(remaining, speed * dt);
  const stepX = (dx / remaining) * travel;
  const stepY = (dy / remaining) * travel;
  setFacing(entity, dx, dy);
  const beforeX = entity.x;
  const beforeY = entity.y;
  const result = context.move?.(entity, stepX, stepY);
  if (result && Number.isFinite(result.x) && Number.isFinite(result.y)) {
    entity.x = result.x;
    entity.y = result.y;
  }
  const moved = Math.hypot(entity.x - beforeX, entity.y - beforeY);
  return {
    moved,
    remaining: Math.hypot(target.x - entity.x, target.y - entity.y),
  };
}

function enterEvade(entity, now) {
  entity.aiState = MOB_AI_STATES.evade;
  entity.aggroTargetId = null;
  if (Array.isArray(entity.hates)) {
    entity.hates = [];
  }
  if (Number.isInteger(Number(entity.aiFlags))) {
    entity.aiFlags = Number(entity.aiFlags) & ~ENGAGED_STATUS_FLAG;
  }
  entity.helpSuppressionCount = 0;
  entity.patrolWaitUntil = null;
  entity.aiWanderWaitUntil = null;
  entity.aiStuckTicks = 0;
  if (!Number.isFinite(entity.evadeStartedAt)) {
    entity.evadeStartedAt = now;
  }
}

export function evadeMobAi(entity, now) {
  initializeMobAiState(entity);
  enterEvade(entity, Number.isFinite(now) ? now : 0);
  return entity;
}

function finishEvade(entity, profile) {
  entity.aiState = MOB_AI_STATES.idle;
  entity.aggroTargetId = null;
  if (Array.isArray(entity.hates)) {
    entity.hates = [];
  }
  if (Number.isInteger(Number(entity.aiFlags))) {
    entity.aiFlags = Number(entity.aiFlags) & ~ENGAGED_STATUS_FLAG;
  }
  entity.helpSuppressionCount = 0;
  entity.evadeStartedAt = null;
  entity.aiStuckTicks = 0;
  clearFacing(entity);
  if (Number.isFinite(entity.maxHp) && entity.maxHp > 0) {
    entity.hp = entity.maxHp;
  }
  assignMoveSpeedProfile(
    entity,
    resolveMobMoveSpeed({
      runSpeed: entity.runSpeed,
      hp: entity.hp,
      maxHp: entity.maxHp,
      positionType: entity.positionType,
      speedMod: entity.speedMod,
      defaultRunSpeed: profile.baseRunSpeed,
    }),
  );
  if (!profile.canMove) {
    entity.x = entity.homeX;
    entity.y = entity.homeY;
  }
}

function advancePatrol(entity, nodeCount) {
  if (nodeCount <= 1) {
    entity.patrolIndex = 0;
    return;
  }
  let next = entity.patrolIndex + entity.patrolDirection;
  if (next >= nodeCount) {
    entity.patrolDirection = -1;
    next = nodeCount - 2;
  } else if (next < 0) {
    entity.patrolDirection = 1;
    next = 1;
  }
  entity.patrolIndex = next;
}

function stepPatrol(entity, profile, now, dt, context, nodes) {
  const count = nodes.length;
  const index = Math.min(Math.max(entity.patrolIndex, 0), count - 1);
  const node = nodes[index];
  if (!node || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
    clearFacing(entity);
    return false;
  }
  const remaining = distance(entity, node);
  if (remaining <= context.rules.patrolArrivalRadius) {
    clearFacing(entity);
    const waitUntil = entity.patrolWaitUntil;
    if (!Number.isFinite(waitUntil)) {
      const waitMs = Math.max(0, Number(node.waitTime) || 0) * 1000;
      if (waitMs > 0) {
        entity.patrolWaitUntil = now + waitMs;
        return false;
      }
      entity.patrolWaitUntil = null;
      advancePatrol(entity, count);
      return false;
    }
    if (now < waitUntil) {
      return false;
    }
    entity.patrolWaitUntil = null;
    advancePatrol(entity, count);
    return false;
  }
  entity.patrolWaitUntil = null;
  const movement = moveTowards(
    entity,
    node,
    profile.moveSpeed,
    dt,
    context,
  );
  return movement.moved > 0.01;
}

function chooseWanderGoal(entity, rules) {
  entity.aiWanderSequence += 1;
  const angleSeed = hashUnit(`${entity.id}:angle:${entity.aiWanderSequence}`);
  const radiusSeed = hashUnit(`${entity.id}:radius:${entity.aiWanderSequence}`);
  const angle = angleSeed * Math.PI * 2;
  const radius = Math.max(
    12,
    rules.wanderRadius * (0.45 + 0.55 * radiusSeed),
  );
  entity.aiGoalX = entity.homeX + Math.cos(angle) * radius;
  entity.aiGoalY = entity.homeY + Math.sin(angle) * radius;
  entity.aiWanderWaitUntil = null;
  entity.aiStuckTicks = 0;
}

function stepWander(entity, profile, now, dt, context) {
  if (!Number.isFinite(entity.aiGoalX) || !Number.isFinite(entity.aiGoalY)) {
    chooseWanderGoal(entity, context.rules);
  }
  if (
    Number.isFinite(entity.aiWanderWaitUntil)
    && now < entity.aiWanderWaitUntil
  ) {
    clearFacing(entity);
    return false;
  }
  if (entity.aiWanderWaitUntil !== null) {
    chooseWanderGoal(entity, context.rules);
  }
  const goal = { x: entity.aiGoalX, y: entity.aiGoalY };
  if (distance(entity, goal) <= context.rules.patrolArrivalRadius) {
    clearFacing(entity);
    entity.aiWanderWaitUntil = now + context.rules.wanderPauseMs;
    return false;
  }
  const movement = moveTowards(
    entity,
    goal,
    profile.moveSpeed,
    dt,
    context,
  );
  if (movement.moved > 0.01) {
    entity.aiStuckTicks = 0;
    return true;
  }
  if (dt > 0) {
    entity.aiStuckTicks += 1;
    if (entity.aiStuckTicks >= 8) {
      chooseWanderGoal(entity, context.rules);
      entity.aiWanderWaitUntil = now + context.rules.wanderPauseMs;
    }
  }
  return false;
}

function isEligibleTarget(target, entity, context) {
  if (!target || target.dead || Number(target.hp) <= 0) return false;
  if (
    Number.isFinite(target.protectedUntil)
    && context.now < target.protectedUntil
  ) {
    return false;
  }
  if (
    isInStarterSafeZone(context.world, target, context.rules.safeZoneRadius)
  ) {
    return false;
  }
  return Boolean(context.canTarget?.(target, entity));
}

function selectTarget(entity, profile, players, context) {
  if (profile.aggroDetectionRadius <= 0) return null;
  if (isLowLevelPassiveMob(entity, context.rules)) return null;
  let selected = null;
  let selectedDistance = Infinity;
  for (const player of players) {
    if (!isEligibleTarget(player, entity, context)) continue;
    const currentDistance = distance(entity, player);
    if (
      currentDistance <= profile.aggroDetectionRadius
      && currentDistance < selectedDistance
    ) {
      selected = player;
      selectedDistance = currentDistance;
    }
  }
  return selected;
}

function resolveEngagedAttackRange(entity, target, profile) {
  if (hasActorRangeMetadata(entity) || hasActorRangeMetadata(target)) {
    return getAttackableDistance(entity, target);
  }
  return profile.attackRange;
}

function handleEngagedTarget(
  entity,
  target,
  profile,
  now,
  dt,
  context,
  playersById,
) {
  const targetDistance = distance(entity, target);
  const homeDistance = Math.hypot(
    entity.x - entity.homeX,
    entity.y - entity.homeY,
  );
  if (
    targetDistance > profile.chaseRadius + 1
    || homeDistance > profile.leashRadius + 1
  ) {
    enterEvade(entity, now);
    return { attackTargetId: null, moved: false };
  }

  setFacing(entity, target.x - entity.x, target.y - entity.y);
  const attackRange = resolveEngagedAttackRange(entity, target, profile);
  if (targetDistance <= attackRange) {
    entity.aiState = MOB_AI_STATES.attack;
    if (isAttackReady(entity, profile, now)) {
      return {
        attackTargetId: target.id,
        attackTarget: playersById.get(String(target.id)) ?? target,
        moved: false,
      };
    }
    return { attackTargetId: null, moved: false };
  }

  entity.aiState = MOB_AI_STATES.chase;
  if (!profile.canMove) {
    return { attackTargetId: null, moved: false };
  }
  const movement = moveTowards(
    entity,
    target,
    profile.moveSpeed,
    dt,
    context,
  );
  return { attackTargetId: null, moved: movement.moved > 0.01 };
}

export function stepMobAi(entity, input = {}) {
  initializeMobAiState(entity);
  const rules = input.rules ?? MOB_AI_RULES;
  const profile = resolveMobAiProfile(entity, rules);
  assignMoveSpeedProfile(entity, profile);
  if (entity.hasNpcRoles) {
    entity.aiState = MOB_AI_STATES.idle;
    entity.aggroTargetId = null;
    clearFacing(entity);
    return { state: entity.aiState, targetId: null, attackTargetId: null, moved: false };
  }
  const now = Number(input.now);
  if (!Number.isFinite(now)) {
    throw new RangeError('Mob AI 时间无效');
  }
  const rawDt = Number(input.dt ?? 0);
  if (!Number.isFinite(rawDt) || rawDt < 0) {
    throw new RangeError('Mob AI 步长无效');
  }
  const dt = Math.min(rawDt, rules.maxStepSeconds);
  const players = Array.isArray(input.players) ? input.players : [];
  const playersById = new Map(
    players.map((player) => [String(player.id), player]),
  );
  const resolveEngagedTarget = typeof input.resolveEngagedTarget === 'function'
    ? input.resolveEngagedTarget
    : null;
  const context = {
    rules,
    world: input.world ?? null,
    now,
    move: input.move ?? null,
    canTarget: input.canTarget ?? null,
  };
  const patrolNodes = Array.isArray(entity.patrolNodes)
    ? entity.patrolNodes
    : [];

  if (entity.aiState === MOB_AI_STATES.evade) {
    const home = { x: entity.homeX, y: entity.homeY };
    const homeDistance = distance(entity, home);
    if (
      homeDistance <= rules.patrolArrivalRadius
      || !profile.canMove
    ) {
      finishEvade(entity, profile);
      return { state: entity.aiState, targetId: null, attackTargetId: null, moved: false };
    }
    const movement = moveTowards(
      entity,
      home,
      profile.moveSpeed,
      dt,
      context,
    );
    if (movement.remaining <= rules.patrolArrivalRadius) {
      finishEvade(entity, profile);
    }
    return {
      state: entity.aiState,
      targetId: null,
      attackTargetId: null,
      moved: movement.moved > 0.01,
    };
  }

  let target = entity.aggroTargetId === null
    ? null
    : playersById.get(String(entity.aggroTargetId)) ?? null;
  const hasHateNodes = Array.isArray(entity.hates)
    && entity.hates.length > 0;
  if (resolveEngagedTarget && hasHateNodes) {
    const selectedTarget = resolveEngagedTarget({
      entity,
      rules,
      world: context.world,
      now,
      profile,
      currentTarget: target,
      players,
      playersById,
      isEligible: (candidate) => isEligibleTarget(
        candidate,
        entity,
        context,
      ),
    });
    if (selectedTarget === null || selectedTarget === undefined) {
      enterEvade(entity, now);
      return {
        state: entity.aiState,
        targetId: null,
        attackTargetId: null,
        moved: false,
      };
    }
    const selectedId = typeof selectedTarget === 'object'
      ? selectedTarget.id
      : selectedTarget;
    const resolvedTarget = playersById.get(String(selectedId))
      ?? (typeof selectedTarget === 'object' ? selectedTarget : null);
    if (
      !resolvedTarget
      || !isEligibleTarget(resolvedTarget, entity, context)
    ) {
      enterEvade(entity, now);
      return {
        state: entity.aiState,
        targetId: null,
        attackTargetId: null,
        moved: false,
      };
    }
    target = resolvedTarget;
    entity.aggroTargetId = resolvedTarget.id;
    entity.patrolWaitUntil = null;
    entity.aiWanderWaitUntil = null;
  } else {
    if (entity.aggroTargetId !== null && !target) {
      enterEvade(entity, now);
      return stepMobAi(entity, { ...input, dt });
    }
    if (target && !isEligibleTarget(target, entity, context)) {
      enterEvade(entity, now);
      return stepMobAi(entity, { ...input, dt });
    }
    if (!target) {
      target = selectTarget(entity, profile, players, context);
      if (target) {
        entity.aggroTargetId = target.id;
        entity.patrolWaitUntil = null;
        entity.aiWanderWaitUntil = null;
      }
    }
  }

  if (target) {
    const engaged = handleEngagedTarget(
      entity,
      target,
      profile,
      now,
      dt,
      context,
      playersById,
    );
    return {
      state: entity.aiState,
      targetId: target.id,
      attackTargetId: engaged.attackTargetId ?? null,
      attackTarget: engaged.attackTarget ?? null,
      moved: Boolean(engaged.moved),
    };
  }

  if (patrolNodes.length > 0 && profile.canMove) {
    entity.aiState = MOB_AI_STATES.patrol;
    const moved = stepPatrol(entity, profile, now, dt, context, patrolNodes);
    return { state: entity.aiState, targetId: null, attackTargetId: null, moved };
  }
  if (entity.positionType === 'randomwalk' && profile.canMove) {
    entity.aiState = MOB_AI_STATES.wander;
    const moved = stepWander(entity, profile, now, dt, context);
    return { state: entity.aiState, targetId: null, attackTargetId: null, moved };
  }
  entity.aiState = MOB_AI_STATES.idle;
  clearFacing(entity);
  return { state: entity.aiState, targetId: null, attackTargetId: null, moved: false };
}
