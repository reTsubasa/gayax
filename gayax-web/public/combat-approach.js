const DEFAULT_STOP_BUFFER = 8;

function finiteCoordinate(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function combatApproachThreshold(rangeValue, stopBuffer = DEFAULT_STOP_BUFFER) {
  const range = finiteCoordinate(rangeValue);
  if (range === null || range <= 0) return 0;
  const buffer = Math.max(0, Number(stopBuffer) || 0);
  return Math.max(0, range - Math.min(buffer, range * 0.15));
}

export function planCombatApproach({
  selfX,
  selfY,
  targetX,
  targetY,
  range,
  stopBuffer = DEFAULT_STOP_BUFFER,
} = {}) {
  const coordinates = [selfX, selfY, targetX, targetY]
    .map(finiteCoordinate);
  if (coordinates.some((value) => value === null)) {
    return {
      status: 'invalid',
      distance: null,
      range: finiteCoordinate(range),
      threshold: combatApproachThreshold(range, stopBuffer),
      dx: 0,
      dy: 0,
      remaining: null,
    };
  }
  const [sx, sy, tx, ty] = coordinates;
  const resolvedRange = finiteCoordinate(range) ?? 0;
  const threshold = combatApproachThreshold(resolvedRange, stopBuffer);
  const deltaX = tx - sx;
  const deltaY = ty - sy;
  const distance = Math.hypot(deltaX, deltaY);
  if (distance <= threshold) {
    return {
      status: 'in-range',
      distance,
      range: resolvedRange,
      threshold,
      dx: 0,
      dy: 0,
      remaining: 0,
    };
  }
  if (distance < 0.0001) {
    return {
      status: 'in-range',
      distance: 0,
      range: resolvedRange,
      threshold,
      dx: 0,
      dy: 0,
      remaining: 0,
    };
  }
  return {
    status: 'approach',
    distance,
    range: resolvedRange,
    threshold,
    dx: deltaX / distance,
    dy: deltaY / distance,
    remaining: Math.max(0, distance - threshold),
  };
}

export function isOutOfRangeError(payload) {
  return Boolean(
    payload
    && typeof payload === 'object'
    && payload.code === 'OUT_OF_RANGE',
  );
}
