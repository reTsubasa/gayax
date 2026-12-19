import {
  ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  sampleAuthoritativeGroundElevation,
  resolveTerrainBaseOnlyCode2SupportState,
} from './terrain-height.js';
import {
  normalizeJumpGroundProvenance,
} from '../public/rf-w046-jump-terrain-provenance.js';

export const JUMP_PHYSICS_SOURCE = 'original-client-rr-w006d';
export const JUMP_PHYSICS_UNITS = 'world-units';
export const ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const ORIGINAL_CLIENT_TO_WORLD_SCALE = 1 / ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT;
export const ORIGINAL_JUMP_RATING_DEFAULT = 100;
export const ORIGINAL_JUMP_RATING_MAX = 0xffff;
export const ORIGINAL_JUMP_INITIAL_SPEED_AT_100 = 500;
export const ORIGINAL_JUMP_GRAVITY = 980;
export const ORIGINAL_JUMP_SPECIAL_DESCENT_GRAVITY = 98;
export const JUMP_PHYSICS_RATING_SOURCE =
  'effectiveMoveSpeed (original spawn+0xfc, default 100)';
export const WORLD_JUMP_INITIAL_SPEED_AT_100 =
  ORIGINAL_JUMP_INITIAL_SPEED_AT_100 * ORIGINAL_CLIENT_TO_WORLD_SCALE;
export const WORLD_JUMP_GRAVITY =
  ORIGINAL_JUMP_GRAVITY * ORIGINAL_CLIENT_TO_WORLD_SCALE;
export const BASE_ONLY_SUPPORT_STATE_SOURCE =
  'original-client-FUN_004a41f0-base-only-code2';
export const BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT = 180;

export const JUMP_PHYSICS_DEFAULTS = Object.freeze({
  initialSpeed: WORLD_JUMP_INITIAL_SPEED_AT_100,
  gravity: WORLD_JUMP_GRAVITY,
  landingCooldownMs: 100,
  groundSnapDistance: 1.2,
  terrainFallback: 0,
});

function finitePositive(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function finiteNonNegative(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

export function normalizeJumpRating(
  value,
  fallback = ORIGINAL_JUMP_RATING_DEFAULT,
) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return Math.min(
      ORIGINAL_JUMP_RATING_MAX,
      Math.max(1, Math.trunc(Number(fallback) || ORIGINAL_JUMP_RATING_DEFAULT)),
    );
  }
  return Math.min(ORIGINAL_JUMP_RATING_MAX, Math.trunc(number));
}

export function resolveJumpRating(entity) {
  for (const key of [
    'effectiveMoveSpeed',
    'rawModSpeed',
    'rawMoveSpeed',
    'baseRunSpeed',
  ]) {
    if (
      entity
      && typeof entity === 'object'
      && entity[key] !== undefined
      && entity[key] !== null
      && entity[key] !== ''
    ) {
      return normalizeJumpRating(entity[key]);
    }
  }
  return ORIGINAL_JUMP_RATING_DEFAULT;
}

export function originalJumpInitialSpeedForRating(rating) {
  const normalizedRating = normalizeJumpRating(rating);
  return ORIGINAL_JUMP_INITIAL_SPEED_AT_100
    * (normalizedRating * 0.01) ** 0.25;
}

export function clientUnitsToWorldUnits(value) {
  const number = Number(value);
  return Number.isFinite(number)
    ? number * ORIGINAL_CLIENT_TO_WORLD_SCALE
    : 0;
}

export function jumpInitialSpeedForRating(
  rating,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  const baseline = finitePositive(
    physics?.initialSpeed,
    WORLD_JUMP_INITIAL_SPEED_AT_100,
  );
  const normalizedRating = normalizeJumpRating(rating);
  return baseline * (normalizedRating / ORIGINAL_JUMP_RATING_DEFAULT) ** 0.25;
}

export function jumpInitialSpeedForEntity(
  entity,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  return jumpInitialSpeedForRating(resolveJumpRating(entity), physics);
}

export function resolveJumpPhysics(config = {}) {
  return Object.freeze({
    source: JUMP_PHYSICS_SOURCE,
    units: JUMP_PHYSICS_UNITS,
    initialSpeed: finitePositive(
      config.jumpInitialSpeed,
      JUMP_PHYSICS_DEFAULTS.initialSpeed,
    ),
    gravity: finitePositive(
      config.jumpGravity,
      JUMP_PHYSICS_DEFAULTS.gravity,
    ),
    landingCooldownMs: finiteNonNegative(
      config.jumpLandingCooldownMs,
      JUMP_PHYSICS_DEFAULTS.landingCooldownMs,
    ),
    groundSnapDistance: finiteNonNegative(
      config.jumpGroundSnapDistance,
      JUMP_PHYSICS_DEFAULTS.groundSnapDistance,
    ),
    terrainFallback: JUMP_PHYSICS_DEFAULTS.terrainFallback,
  });
}

export function resolveJumpPhysicsForEntity(
  entity,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  const rating = resolveJumpRating(entity);
  return Object.freeze({
    ...physics,
    rating,
    ratingSource: JUMP_PHYSICS_RATING_SOURCE,
    originalInitialSpeed: ORIGINAL_JUMP_INITIAL_SPEED_AT_100,
    originalGravity: ORIGINAL_JUMP_GRAVITY,
    clientUnitsPerWorldUnit: ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT,
    initialSpeed: jumpInitialSpeedForRating(rating, physics),
  });
}

export function sampleGroundElevation(
  world,
  x,
  y,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  const fallback = Number.isFinite(Number(physics?.terrainFallback))
    ? Number(physics.terrainFallback)
    : 0;
  return sampleAuthoritativeGroundElevation(world, x, y, { fallback });
}

export function resolveBaseOnlySupportState(
  world,
  x,
  y,
  z,
  physics = JUMP_PHYSICS_DEFAULTS,
  {
    radiusClient = BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
    mode = 1,
    baseGround = null,
  } = {},
) {
  const fallback = Number.isFinite(Number(physics?.terrainFallback))
    ? Number(physics.terrainFallback)
    : 0;
  const resolvedBaseGround = baseGround === null
    ? sampleAuthoritativeGroundElevation(world, x, y, { fallback })
    : Number(baseGround);
  const terrain = world
    && typeof world === 'object'
    && Object.prototype.hasOwnProperty.call(world, 'terrain')
      ? world.terrain
      : world;
  const xWorld = Number(x);
  const yWorld = Number(y);
  const candidateZWorld = Number(z);
  const zWorld = Number.isFinite(candidateZWorld)
    ? candidateZWorld
    : resolvedBaseGround;
  const support = resolveTerrainBaseOnlyCode2SupportState({
    terrain,
    xClient: xWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    yClient: yWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    zClient: zWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    radius: radiusClient,
    mode,
    fallbackGround: resolvedBaseGround,
  });
  return {
    source: BASE_ONLY_SUPPORT_STATE_SOURCE,
    ground: support.usedCode2 ? support.baseHeightWorld : resolvedBaseGround,
    baseGround: resolvedBaseGround,
    state: support.state,
    returnCode: support.returnCode,
    usedCode2: support.usedCode2,
    appliedToMovement: support.appliedToMovement,
    appliedAuxiliaryOrCollision: false,
    reason: support.reason,
    blocker: support.blocker,
    residuals: support.residuals,
  };
}

function stepJumpResult(ground, landed, supportResolution, includeSupportState) {
  if (!includeSupportState) return { ground, landed };
  return {
    ground,
    landed,
    supportState: supportResolution.supportState,
    supportProvenance: supportResolution.provenance,
    supportReturnCode: supportResolution.returnCode,
  };
}

export function initializeJumpState(
  entity,
  world,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  const support = resolveJumpTerrainSupportProvenance(
    world,
    entity.x,
    entity.y,
    entity.z,
    physics,
  );
  entity.z = support.ground;
  entity.groundProvenance = support.provenance;
  entity.terrainSupport = support.supportState;
  entity.vz = 0;
  entity.grounded = true;
  entity.jumpSeq = 0;
  entity.jumpCooldownTicks = 0;
  entity.jumpRating = resolveJumpRating(entity);
  return entity;
}

export function resetJumpState(
  entity,
  world,
  physics = JUMP_PHYSICS_DEFAULTS,
  { resetSequence = false } = {},
) {
  const previousSequence = Number.isSafeInteger(entity.jumpSeq)
    && entity.jumpSeq >= 0
    ? entity.jumpSeq
    : 0;
  const support = resolveJumpTerrainSupportProvenance(
    world,
    entity.x,
    entity.y,
    entity.z,
    physics,
  );
  entity.z = support.ground;
  entity.groundProvenance = support.provenance;
  entity.terrainSupport = support.supportState;
  entity.vz = 0;
  entity.grounded = true;
  entity.jumpSeq = resetSequence ? 0 : previousSequence;
  entity.jumpCooldownTicks = 0;
  entity.jumpRating = resolveJumpRating(entity);
  return entity;
}

export function canStartJump(entity) {
  return Boolean(
    entity
    && entity.dead !== true
    && entity.grounded !== false
    && (Number(entity.jumpCooldownTicks) || 0) <= 0,
  );
}

export function startJumpState(
  entity,
  world,
  seq,
  physics = JUMP_PHYSICS_DEFAULTS,
) {
  const support = resolveJumpTerrainSupportProvenance(
    world,
    entity.x,
    entity.y,
    entity.z,
    physics,
  );
  entity.z = support.ground;
  entity.groundProvenance = support.provenance;
  entity.terrainSupport = support.supportState;
  entity.jumpRating = resolveJumpRating(entity);
  entity.vz = jumpInitialSpeedForRating(entity.jumpRating, physics);
  entity.grounded = false;
  entity.jumpSeq = seq;
  entity.jumpCooldownTicks = 0;
  return entity;
}

export function stepJumpState(
  entity,
  world,
  {
    dt,
    physics = JUMP_PHYSICS_DEFAULTS,
    fixedStepMs = 50,
    includeSupportState = false,
  } = {},
) {
  const stepDt = Number(dt);
  if (!Number.isFinite(stepDt) || stepDt <= 0) {
    throw new Error('跳跃物理步长必须为正数');
  }
  if (!Number.isFinite(Number(entity.z))) {
    const support = resolveJumpTerrainSupportProvenance(
      world,
      entity.x,
      entity.y,
      entity.z,
      physics,
    );
    entity.z = support.ground;
    entity.groundProvenance = support.provenance;
    entity.terrainSupport = support.supportState;
  }
  if (!Number.isFinite(Number(entity.vz))) {
    entity.vz = 0;
  }
  if (!Number.isFinite(Number(entity.jumpCooldownTicks))) {
    entity.jumpCooldownTicks = 0;
  }

  if (entity.grounded !== false) {
    if (entity.jumpCooldownTicks > 0) {
      entity.jumpCooldownTicks -= 1;
    }
    const support = resolveJumpTerrainSupportProvenance(
      world,
      entity.x,
      entity.y,
      entity.z,
      physics,
    );
    const ground = support.ground;
    entity.z = ground;
    entity.vz = 0;
    entity.grounded = true;
    entity.groundProvenance = support.provenance;
    entity.terrainSupport = support.supportState;
    return stepJumpResult(
      ground,
      false,
      support,
      includeSupportState,
    );
  }

  const startZ = Number(entity.z);
  const startVz = Number(entity.vz);
  const gravity = physics.gravity;
  const nextVz = startVz - gravity * stepDt;
  const nextZ = startZ + startVz * stepDt - 0.5 * gravity * stepDt * stepDt;
  const support = resolveJumpTerrainSupportProvenance(
    world,
    entity.x,
    entity.y,
    startZ,
    physics,
  );
  const ground = support.ground;
  if (ground > nextZ) {
    const cooldownTicks = Math.max(
      0,
      Math.ceil(
        physics.landingCooldownMs / Math.max(1e-6, Number(fixedStepMs) || 50),
      ),
    );
    entity.z = ground;
    entity.vz = 0;
    entity.grounded = true;
    entity.jumpCooldownTicks = cooldownTicks;
    entity.groundProvenance = support.provenance;
    entity.terrainSupport = support.supportState;
    return stepJumpResult(
      ground,
      true,
      support,
      includeSupportState,
    );
  }
  entity.z = nextZ;
  entity.vz = nextVz;
  entity.grounded = false;
  entity.groundProvenance = support.provenance;
  entity.terrainSupport = support.supportState;
  return stepJumpResult(
    ground,
    false,
    support,
    includeSupportState,
  );
}

export function resolveJumpTerrainSupportProvenance(
  world,
  x,
  y,
  z,
  physics = JUMP_PHYSICS_DEFAULTS,
  {
    radiusClient = BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
    mode = 1,
    baseGround = null,
    fixtureId = null,
    zoneId = undefined,
    channel = 'server',
    role = 'jump-support',
  } = {},
) {
  const fallback = Number.isFinite(Number(physics?.terrainFallback))
    ? Number(physics.terrainFallback)
    : 0;
  const resolvedBaseGround = baseGround === null
    ? sampleAuthoritativeGroundElevation(world, x, y, { fallback })
    : Number(baseGround);
  const terrain = world
    && typeof world === 'object'
    && Object.prototype.hasOwnProperty.call(world, 'terrain')
      ? world.terrain
      : world;
  const xWorld = Number(x);
  const yWorld = Number(y);
  const candidateZWorld = Number(z);
  const zWorld = Number.isFinite(candidateZWorld)
    ? candidateZWorld
    : resolvedBaseGround;
  const resolvedZoneId =
    zoneId
    ?? world?.id
    ?? terrain?.id
    ?? null;
  const rawSupport = resolveTerrainBaseOnlyCode2SupportState({
    terrain,
    zoneId: resolvedZoneId,
    xClient: xWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    yClient: yWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    zClient: zWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    radius: radiusClient,
    mode,
    fallbackGround: resolvedBaseGround,
  });
  const provenance = normalizeJumpGroundProvenance(rawSupport, {
    fixtureId,
    zoneId: resolvedZoneId,
    channel,
    role,
  });
  const supportState = {
    schema: rawSupport.schema,
    source: BASE_ONLY_SUPPORT_STATE_SOURCE,
    functionAddress: rawSupport.functionAddress,
    scope: rawSupport.scope,
    terrainAvailable: provenance.terrainAvailable,
    coordinates: rawSupport.coordinates,
    radiusClient: rawSupport.radiusClient,
    mode: rawSupport.mode,
    returnCode: provenance.returnCode,
    returnCodeMeaning: rawSupport.returnCodeMeaning,
    supported: rawSupport.supported,
    usedCode2: provenance.usedCode2,
    appliedToMovement: provenance.appliedToMovement,
    appliedAuxiliaryOrCollision: false,
    baseGround: provenance.baseGround,
    baseHeightWorld: provenance.baseHeightWorld,
    appliedBaseHeightWorld: provenance.appliedBaseHeightWorld,
    fallbackGround: provenance.fallbackGround,
    ground: provenance.ground,
    state: rawSupport.state,
    reason: provenance.reason,
    blocker: provenance.blocker,
    residuals: rawSupport.residuals,
  };
  return {
    ground: provenance.ground,
    returnCode: provenance.returnCode,
    supportState,
    provenance,
  };
}
