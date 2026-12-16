import { isTerrainCollisionForbidden } from './terrain-collision.js';

export const PREDICTION_HARD_CORRECTION_DISTANCE = 96;
export const PREDICTION_ACTIVE_CORRECTION_RATIO = 0.03;
export const PREDICTION_IDLE_CORRECTION_RATIO = 0.35;
export const PREDICTION_MAX_STEP_SECONDS = 0.25;
export const PREDICTION_SETTLE_DISTANCE = 1.5;
export const PREDICTION_CHARACTER_RADIUS = 18;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function createPredictionState({
  x = 0,
  y = 0,
  at = 0,
} = {}) {
  return {
    x: finiteNumber(x),
    y: finiteNumber(y),
    at: finiteNumber(at),
    lastDirX: 0,
    lastDirY: 0,
    blockedX: false,
    blockedY: false,
  };
}

export function canOccupyPrediction(world, x, y, radius = PREDICTION_CHARACTER_RADIUS) {
  const safeRadius = Math.max(0, finiteNumber(radius, PREDICTION_CHARACTER_RADIUS));
  const width = finiteNumber(world?.width, 0);
  const height = finiteNumber(world?.height, 0);
  if (width > 0 && height > 0) {
    if (
      x < safeRadius
      || y < safeRadius
      || x > width - safeRadius
      || y > height - safeRadius
    ) {
      return false;
    }
  }
  const obstacles = Array.isArray(world?.obstacles) ? world.obstacles : [];
  const radiusSquared = safeRadius * safeRadius;
  for (const obstacle of obstacles) {
    if (!obstacle || typeof obstacle !== 'object') continue;
    const obstacleX = finiteNumber(obstacle.x, 0);
    const obstacleY = finiteNumber(obstacle.y, 0);
    const obstacleWidth = Math.max(0, finiteNumber(obstacle.w, 0));
    const obstacleHeight = Math.max(0, finiteNumber(obstacle.h, 0));
    const nearestX = Math.max(
      obstacleX,
      Math.min(x, obstacleX + obstacleWidth),
    );
    const nearestY = Math.max(
      obstacleY,
      Math.min(y, obstacleY + obstacleHeight),
    );
    const dx = x - nearestX;
    const dy = y - nearestY;
    if (dx * dx + dy * dy < radiusSquared) {
      return false;
    }
  }
  if (
    world?.terrain
    && world?.terrainCollision
    && isTerrainCollisionForbidden(world.terrainCollision, x, y)
  ) {
    return false;
  }
  return true;
}

export function stepPrediction(state, {
  timestamp,
  dirX = 0,
  dirY = 0,
  speed = 100,
  world = null,
  radius = PREDICTION_CHARACTER_RADIUS,
} = {}) {
  if (!state || typeof state !== 'object') return null;
  const now = finiteNumber(timestamp, state.at);
  const previousAt = finiteNumber(state.at, now);
  const elapsedSeconds = Math.max(
    0,
    Math.min(
      PREDICTION_MAX_STEP_SECONDS,
      (now - previousAt) / 1000,
    ),
  );
  let resolvedDirX = finiteNumber(dirX);
  let resolvedDirY = finiteNumber(dirY);
  const magnitude = Math.hypot(resolvedDirX, resolvedDirY);
  if (magnitude > 1) {
    resolvedDirX /= magnitude;
    resolvedDirY /= magnitude;
  }
  const distance = Math.max(0, finiteNumber(speed)) * elapsedSeconds;
  const requestedX = state.blockedX ? 0 : resolvedDirX * distance;
  const requestedY = state.blockedY ? 0 : resolvedDirY * distance;
  let nextX = state.x;
  let nextY = state.y;
  if (canOccupyPrediction(world, nextX + requestedX, nextY, radius)) {
    nextX += requestedX;
  }
  if (canOccupyPrediction(world, nextX, nextY + requestedY, radius)) {
    nextY += requestedY;
  }
  state.x = nextX;
  state.y = nextY;
  state.at = Math.max(previousAt, now);
  state.lastDirX = resolvedDirX;
  state.lastDirY = resolvedDirY;
  return state;
}

export function reconcilePrediction(state, {
  x,
  y,
  active = false,
  hardCorrectionDistance = PREDICTION_HARD_CORRECTION_DISTANCE,
  activeCorrectionRatio = PREDICTION_ACTIVE_CORRECTION_RATIO,
  idleCorrectionRatio = PREDICTION_IDLE_CORRECTION_RATIO,
} = {}) {
  if (!state || typeof state !== 'object') return null;
  const authoritativeX = finiteNumber(x, state.x);
  const authoritativeY = finiteNumber(y, state.y);
  const errorX = authoritativeX - state.x;
  const errorY = authoritativeY - state.y;
  const errorDistance = Math.hypot(errorX, errorY);
  if (
    !Number.isFinite(errorDistance)
    || errorDistance >= Math.max(0, finiteNumber(hardCorrectionDistance))
    || (!active && errorDistance <= PREDICTION_SETTLE_DISTANCE)
  ) {
    state.x = authoritativeX;
    state.y = authoritativeY;
    return {
      corrected: true,
      hardCorrection: errorDistance >= Math.max(0, finiteNumber(hardCorrectionDistance)),
      errorDistance,
    };
  }
  const ratio = active
    ? Math.max(0, Math.min(1, finiteNumber(activeCorrectionRatio)))
    : Math.max(0, Math.min(1, finiteNumber(idleCorrectionRatio)));
  state.x += errorX * ratio;
  state.y += errorY * ratio;
  return {
    corrected: ratio > 0,
    hardCorrection: false,
    errorDistance,
  };
}
