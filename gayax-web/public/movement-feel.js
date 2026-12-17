export const VISUAL_MOTION_OMEGA = 20;
export const VISUAL_MOTION_MAX_LAG = 14;
export const VISUAL_MOTION_SNAP_DISTANCE = 280;
export const VISUAL_MOTION_SETTLE_DISTANCE = 0.35;
export const VISUAL_MOTION_SETTLE_SPEED = 1.5;
export const VISUAL_MOTION_MAX_STEP_SECONDS = 0.1;
export const VISUAL_MOTION_MAX_SUBSTEP_SECONDS = 1 / 120;

export const CAMERA_FOLLOW_OMEGA = 18;
export const CAMERA_FOLLOW_MAX_LAG = 20;
export const CAMERA_FOLLOW_SNAP_DISTANCE = 420;
export const CAMERA_FOLLOW_SETTLE_DISTANCE = 0.2;
export const CAMERA_FOLLOW_SETTLE_SPEED = 0.8;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function positiveNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function clampStepSeconds(value) {
  return Math.max(
    0,
    Math.min(
      VISUAL_MOTION_MAX_STEP_SECONDS,
      finiteNumber(value, VISUAL_MOTION_MAX_STEP_SECONDS),
    ),
  );
}

function criticallyDampedAxis({
  value,
  velocity,
  target,
  omega,
  seconds,
}) {
  const offset = value - target;
  const impulse = velocity + offset * omega;
  const decay = Math.exp(-omega * seconds);
  return {
    value: target + (offset + impulse * seconds) * decay,
    velocity: (velocity - impulse * omega * seconds) * decay,
  };
}

function criticallyDampedVector({
  value,
  velocity,
  target,
  startTarget = target,
  omega,
  seconds,
  maxSubstepSeconds,
}) {
  if (seconds <= 0) {
    return { value: [...value], velocity: [...velocity] };
  }
  const steps = Math.max(
    1,
    Math.ceil(seconds / positiveNumber(
      maxSubstepSeconds,
      VISUAL_MOTION_MAX_SUBSTEP_SECONDS,
    )),
  );
  const stepSeconds = seconds / steps;
  const nextValue = [...value];
  const nextVelocity = [...velocity];
  for (let step = 0; step < steps; step += 1) {
    const targetRatio = (step + 0.5) / steps;
    const substepTarget = target.map((entry, axis) => (
      startTarget[axis] + (entry - startTarget[axis]) * targetRatio
    ));
    for (let axis = 0; axis < value.length; axis += 1) {
      const resolved = criticallyDampedAxis({
        value: nextValue[axis],
        velocity: nextVelocity[axis],
        target: substepTarget[axis],
        omega,
        seconds: stepSeconds,
      });
      nextValue[axis] = resolved.value;
      nextVelocity[axis] = resolved.velocity;
    }
  }
  return { value: nextValue, velocity: nextVelocity };
}

function constrainedPosition(value, velocity, target, maxLag) {
  const dx = target[0] - value[0];
  const dy = target[1] - value[1];
  const distance = Math.hypot(dx, dy);
  if (distance <= maxLag || distance <= 0) {
    return { x: value[0], y: value[1], vx: velocity[0], vy: velocity[1], distance };
  }
  const scale = maxLag / distance;
  const normalX = dx / distance;
  const normalY = dy / distance;
  const along = velocity[0] * normalX + velocity[1] * normalY;
  const adjustedVx = along > 0
    ? velocity[0] - normalX * along
    : velocity[0];
  const adjustedVy = along > 0
    ? velocity[1] - normalY * along
    : velocity[1];
  return {
    x: target[0] - dx * scale,
    y: target[1] - dy * scale,
    vx: adjustedVx,
    vy: adjustedVy,
    distance: maxLag,
  };
}

function resolveCanOccupy(canOccupy, x, y) {
  return typeof canOccupy !== 'function' || canOccupy(x, y) !== false;
}

export function createVisualMotionState({
  x = 0,
  y = 0,
  at = 0,
} = {}) {
  const resolvedAt = finiteNumber(at);
  return {
    x: finiteNumber(x),
    y: finiteNumber(y),
    vx: 0,
    vy: 0,
    at: resolvedAt,
    targetX: finiteNumber(x),
    targetY: finiteNumber(y),
    lagDistance: 0,
    targetSpeed: 0,
    snapped: true,
  };
}

export function resetVisualMotion(state, {
  x = 0,
  y = 0,
  at = state?.at ?? 0,
} = {}) {
  if (!state || typeof state !== 'object') return null;
  state.x = finiteNumber(x);
  state.y = finiteNumber(y);
  state.vx = 0;
  state.vy = 0;
  state.at = finiteNumber(at, state.at);
  state.targetX = state.x;
  state.targetY = state.y;
  state.lagDistance = 0;
  state.targetSpeed = 0;
  state.snapped = true;
  return state;
}

export function stepVisualMotion(state, {
  timestamp,
  x,
  y,
  omega = VISUAL_MOTION_OMEGA,
  maxLag = VISUAL_MOTION_MAX_LAG,
  snapDistance = VISUAL_MOTION_SNAP_DISTANCE,
  settleDistance = VISUAL_MOTION_SETTLE_DISTANCE,
  settleSpeed = VISUAL_MOTION_SETTLE_SPEED,
  maxSubstepSeconds = VISUAL_MOTION_MAX_SUBSTEP_SECONDS,
  canOccupy = null,
} = {}) {
  if (!state || typeof state !== 'object') return null;
  const targetX = finiteNumber(x, state.targetX);
  const targetY = finiteNumber(y, state.targetY);
  const now = finiteNumber(timestamp, state.at);
  const previousAt = finiteNumber(state.at, now);
  const seconds = clampStepSeconds((now - previousAt) / 1000);
  const safeOmega = positiveNumber(omega, VISUAL_MOTION_OMEGA);
  const safeMaxLag = Math.max(0, finiteNumber(maxLag, VISUAL_MOTION_MAX_LAG));
  const safeSnapDistance = Math.max(
    0,
    finiteNumber(snapDistance, VISUAL_MOTION_SNAP_DISTANCE),
  );
  const safeSettleDistance = Math.max(
    0,
    finiteNumber(settleDistance, VISUAL_MOTION_SETTLE_DISTANCE),
  );
  const safeSettleSpeed = Math.max(
    0,
    finiteNumber(settleSpeed, VISUAL_MOTION_SETTLE_SPEED),
  );

  const previousTargetX = state.targetX;
  const previousTargetY = state.targetY;
  const targetMoveDistance = Math.hypot(
    targetX - previousTargetX,
    targetY - previousTargetY,
  );
  const targetSpeed = seconds > 0 ? targetMoveDistance / seconds : 0;
  state.targetSpeed = targetSpeed;
  state.targetX = targetX;
  state.targetY = targetY;

  if (seconds <= 0 || targetMoveDistance >= safeSnapDistance) {
    state.x = targetX;
    state.y = targetY;
    state.vx = 0;
    state.vy = 0;
    state.at = Math.max(previousAt, now);
    state.lagDistance = 0;
    state.snapped = true;
    return state;
  }

  const resolved = criticallyDampedVector({
    value: [state.x, state.y],
    velocity: [state.vx, state.vy],
    target: [targetX, targetY],
    startTarget: [previousTargetX, previousTargetY],
    omega: safeOmega,
    seconds,
    maxSubstepSeconds,
  });
  const bounded = constrainedPosition(
    resolved.value,
    resolved.velocity,
    [targetX, targetY],
    safeMaxLag,
  );
  let nextX = bounded.x;
  let nextY = bounded.y;
  let nextVx = bounded.vx;
  let nextVy = bounded.vy;
  if (
    !resolveCanOccupy(canOccupy, nextX, nextY)
    && resolveCanOccupy(canOccupy, targetX, targetY)
  ) {
    nextX = targetX;
    nextY = targetY;
    nextVx = 0;
    nextVy = 0;
  }

  const remainingDistance = Math.hypot(targetX - nextX, targetY - nextY);
  const remainingSpeed = Math.hypot(nextVx, nextVy);
  const settled = targetSpeed <= safeSettleSpeed
    && remainingDistance <= safeSettleDistance
    && remainingSpeed <= safeSettleSpeed;
  if (settled) {
    state.x = targetX;
    state.y = targetY;
    state.vx = 0;
    state.vy = 0;
    state.lagDistance = 0;
    state.snapped = true;
  } else {
    state.x = nextX;
    state.y = nextY;
    state.vx = nextVx;
    state.vy = nextVy;
    state.lagDistance = remainingDistance;
    state.snapped = false;
  }
  state.at = Math.max(previousAt, now);
  return state;
}

export function createCameraFollowState({
  target = [0, 0, 0],
  at = 0,
} = {}) {
  const resolvedTarget = Array.from(
    { length: 3 },
    (_, index) => finiteNumber(target?.[index], 0),
  );
  return {
    position: [...resolvedTarget],
    velocity: [0, 0, 0],
    target: [...resolvedTarget],
    at: finiteNumber(at),
    lagDistance: 0,
    snapped: true,
  };
}

export function resetCameraFollow(state, {
  target = [0, 0, 0],
  at = state?.at ?? 0,
} = {}) {
  if (!state || typeof state !== 'object') return null;
  const resolvedTarget = Array.from(
    { length: 3 },
    (_, index) => finiteNumber(target?.[index], 0),
  );
  state.position = [...resolvedTarget];
  state.velocity = [0, 0, 0];
  state.target = [...resolvedTarget];
  state.at = finiteNumber(at, state.at);
  state.lagDistance = 0;
  state.snapped = true;
  return state;
}

export function stepCameraFollow(state, {
  timestamp,
  target,
  omega = CAMERA_FOLLOW_OMEGA,
  maxLag = CAMERA_FOLLOW_MAX_LAG,
  snapDistance = CAMERA_FOLLOW_SNAP_DISTANCE,
  settleDistance = CAMERA_FOLLOW_SETTLE_DISTANCE,
  settleSpeed = CAMERA_FOLLOW_SETTLE_SPEED,
  maxSubstepSeconds = VISUAL_MOTION_MAX_SUBSTEP_SECONDS,
  immediateAxes = [],
} = {}) {
  if (!state || typeof state !== 'object') return null;
  const resolvedTarget = Array.from(
    { length: 3 },
    (_, index) => finiteNumber(target?.[index], state.target?.[index] ?? 0),
  );
  const immediateAxisIndices = new Set(
    Array.isArray(immediateAxes)
      ? immediateAxes.filter((axis) => (
        Number.isInteger(axis) && axis >= 0 && axis < 3
      ))
      : [],
  );
  const now = finiteNumber(timestamp, state.at);
  const previousAt = finiteNumber(state.at, now);
  const seconds = clampStepSeconds((now - previousAt) / 1000);
  const targetMoveDistance = Math.hypot(
    resolvedTarget[0] - state.target[0],
    resolvedTarget[1] - state.target[1],
    resolvedTarget[2] - state.target[2],
  );
  const previousTarget = [...state.target];
  state.target = resolvedTarget;

  const safeSnapDistance = Math.max(
    0,
    finiteNumber(snapDistance, CAMERA_FOLLOW_SNAP_DISTANCE),
  );
  if (seconds <= 0 || targetMoveDistance >= safeSnapDistance) {
    state.position = [...resolvedTarget];
    state.velocity = [0, 0, 0];
    state.at = Math.max(previousAt, now);
    state.lagDistance = 0;
    state.snapped = true;
    return state;
  }

  const resolved = criticallyDampedVector({
    value: state.position,
    velocity: state.velocity,
    target: resolvedTarget,
    startTarget: previousTarget,
    omega: positiveNumber(omega, CAMERA_FOLLOW_OMEGA),
    seconds,
    maxSubstepSeconds,
  });
  for (const axis of immediateAxisIndices) {
    resolved.value[axis] = resolvedTarget[axis];
    resolved.velocity[axis] = 0;
  }
  const dx = resolvedTarget[0] - resolved.value[0];
  const dy = resolvedTarget[1] - resolved.value[1];
  const dz = resolvedTarget[2] - resolved.value[2];
  const actualDistance = Math.hypot(dx, dy, dz);
  const safeMaxLag = Math.max(0, finiteNumber(maxLag, CAMERA_FOLLOW_MAX_LAG));
  if (actualDistance > safeMaxLag && actualDistance > 0) {
    const scale = safeMaxLag / actualDistance;
    resolved.value[0] = resolvedTarget[0] - dx * scale;
    resolved.value[1] = resolvedTarget[1] - dy * scale;
    resolved.value[2] = resolvedTarget[2] - dz * scale;
    const normal = [dx / actualDistance, dy / actualDistance, dz / actualDistance];
    const along = (
      resolved.velocity[0] * normal[0]
      + resolved.velocity[1] * normal[1]
      + resolved.velocity[2] * normal[2]
    );
    if (along > 0) {
      for (let axis = 0; axis < 3; axis += 1) {
        resolved.velocity[axis] -= normal[axis] * along;
      }
    }
  }
  const remainingDistance = Math.hypot(
    resolvedTarget[0] - resolved.value[0],
    resolvedTarget[1] - resolved.value[1],
    resolvedTarget[2] - resolved.value[2],
  );
  const remainingSpeed = Math.hypot(...resolved.velocity);
  const targetSpeed = seconds > 0 ? targetMoveDistance / seconds : 0;
  const settled = targetSpeed <= finiteNumber(settleSpeed, CAMERA_FOLLOW_SETTLE_SPEED)
    && remainingDistance <= finiteNumber(settleDistance, CAMERA_FOLLOW_SETTLE_DISTANCE)
    && remainingSpeed <= finiteNumber(settleSpeed, CAMERA_FOLLOW_SETTLE_SPEED);
  if (settled) {
    state.position = [...resolvedTarget];
    state.velocity = [0, 0, 0];
    state.lagDistance = 0;
    state.snapped = true;
  } else {
    state.position = resolved.value;
    state.velocity = resolved.velocity;
    state.lagDistance = remainingDistance;
    state.snapped = false;
  }
  state.at = Math.max(previousAt, now);
  return state;
}

function finiteMotionSamples(samples) {
  if (!Array.isArray(samples)) return [];
  return samples.filter((sample) => (
    sample
    && Number.isFinite(Number(sample.at))
    && Number.isFinite(Number(sample.x))
    && Number.isFinite(Number(sample.y))
  ));
}

function endpointSlope(h0, h1, delta0, delta1) {
  const slope = ((2 * h0 + h1) * delta0 - h0 * delta1) / (h0 + h1);
  if (slope * delta0 <= 0) return 0;
  if (delta0 * delta1 < 0 && Math.abs(slope) > 3 * Math.abs(delta0)) {
    return 3 * delta0;
  }
  return slope;
}

function monotoneSlopes(samples, axis) {
  const count = samples.length;
  const slopes = new Array(count).fill(0);
  if (count < 2) return { slopes, secants: [] };
  const secants = new Array(count - 1);
  for (let index = 0; index < count - 1; index += 1) {
    const left = samples[index];
    const right = samples[index + 1];
    const seconds = Math.max(1e-6, right.at - left.at);
    secants[index] = (right[axis] - left[axis]) / seconds;
  }
  if (count === 2) {
    slopes[0] = secants[0];
    slopes[1] = secants[0];
    return { slopes, secants };
  }
  const firstSpan = Math.max(1e-6, samples[1].at - samples[0].at);
  const secondSpan = Math.max(1e-6, samples[2].at - samples[1].at);
  slopes[0] = endpointSlope(
    firstSpan,
    secondSpan,
    secants[0],
    secants[1],
  );
  for (let index = 1; index < count - 1; index += 1) {
    const before = secants[index - 1];
    const after = secants[index];
    if (before * after <= 0) {
      slopes[index] = 0;
      continue;
    }
    const previousSpan = Math.max(
      1e-6,
      samples[index].at - samples[index - 1].at,
    );
    const nextSpan = Math.max(
      1e-6,
      samples[index + 1].at - samples[index].at,
    );
    const beforeWeight = 2 * nextSpan + previousSpan;
    const afterWeight = nextSpan + 2 * previousSpan;
    slopes[index] = (beforeWeight + afterWeight) / (
      beforeWeight / before + afterWeight / after
    );
  }
  const lastIndex = count - 1;
  const penultimateSpan = Math.max(
    1e-6,
    samples[lastIndex].at - samples[lastIndex - 1].at,
  );
  const antepenultimateSpan = Math.max(
    1e-6,
    samples[lastIndex - 1].at - samples[lastIndex - 2].at,
  );
  slopes[lastIndex] = endpointSlope(
    penultimateSpan,
    antepenultimateSpan,
    secants[lastIndex - 1],
    secants[lastIndex - 2],
  );
  return { slopes, secants };
}

function hermiteAxis({
  left,
  right,
  slopeLeft,
  slopeRight,
  ratio,
  axis,
}) {
  const span = Math.max(1e-6, right.at - left.at);
  const ratioSquared = ratio * ratio;
  const ratioCubed = ratioSquared * ratio;
  const basis00 = 2 * ratioCubed - 3 * ratioSquared + 1;
  const basis10 = ratioCubed - 2 * ratioSquared + ratio;
  const basis01 = -2 * ratioCubed + 3 * ratioSquared;
  const basis11 = ratioCubed - ratioSquared;
  const value = (
    basis00 * left[axis]
    + basis10 * span * slopeLeft
    + basis01 * right[axis]
    + basis11 * span * slopeRight
  );
  const minimum = Math.min(left[axis], right[axis]);
  const maximum = Math.max(left[axis], right[axis]);
  return Math.max(minimum, Math.min(maximum, value));
}

function hermiteVelocity({
  left,
  right,
  slopeLeft,
  slopeRight,
  ratio,
  axis,
}) {
  const span = Math.max(1e-6, right.at - left.at);
  const ratioSquared = ratio * ratio;
  const basisDerivative00 = (6 * ratioSquared - 6 * ratio) / span;
  const basisDerivative10 = 3 * ratioSquared - 4 * ratio + 1;
  const basisDerivative01 = (-6 * ratioSquared + 6 * ratio) / span;
  const basisDerivative11 = 3 * ratioSquared - 2 * ratio;
  return (
    basisDerivative00 * left[axis]
    + basisDerivative10 * slopeLeft
    + basisDerivative01 * right[axis]
    + basisDerivative11 * slopeRight
  );
}

export function sampleActorMotion(
  samples,
  renderAt,
  { extrapolationMs = 0 } = {},
) {
  const resolved = finiteMotionSamples(samples)
    .map((sample) => {
      const entry = {
        at: Number(sample.at),
        x: Number(sample.x),
        y: Number(sample.y),
      };
      if (
        sample.z !== null
        && sample.z !== undefined
        && sample.z !== ''
        && Number.isFinite(Number(sample.z))
      ) {
        entry.z = Number(sample.z);
      }
      return entry;
    })
    .sort((left, right) => left.at - right.at);
  const hasZ = resolved.length > 0 && resolved.every(
    (sample) => Number.isFinite(sample.z),
  );
  if (resolved.length === 0) {
    return {
      x: 0,
      y: 0,
      z: null,
      vx: 0,
      vy: 0,
      vz: 0,
      segment: -1,
      extrapolated: false,
    };
  }
  if (resolved.length === 1) {
    return {
      x: resolved[0].x,
      y: resolved[0].y,
      z: hasZ ? resolved[0].z : null,
      vx: 0,
      vy: 0,
      vz: 0,
      segment: 0,
      extrapolated: false,
    };
  }
  const first = resolved[0];
  const last = resolved[resolved.length - 1];
  const requestedAt = finiteNumber(renderAt, first.at);
  const extrapolationLimit = Math.max(0, finiteNumber(extrapolationMs, 0));
  const sampleAt = requestedAt > last.at
    ? Math.min(requestedAt, last.at + extrapolationLimit)
    : requestedAt;
  if (sampleAt <= first.at) {
    const firstSpan = Math.max(1e-6, resolved[1].at - first.at);
    return {
      x: first.x,
      y: first.y,
      z: hasZ ? first.z : null,
      vx: (resolved[1].x - first.x) / firstSpan,
      vy: (resolved[1].y - first.y) / firstSpan,
      vz: hasZ ? (resolved[1].z - first.z) / firstSpan : 0,
      segment: 0,
      extrapolated: false,
    };
  }
  if (sampleAt >= last.at) {
    const lastIndex = resolved.length - 1;
    const lastSpan = Math.max(1e-6, last.at - resolved[lastIndex - 1].at);
    return {
      x: last.x,
      y: last.y,
      z: hasZ ? last.z : null,
      vx: (last.x - resolved[lastIndex - 1].x) / lastSpan,
      vy: (last.y - resolved[lastIndex - 1].y) / lastSpan,
      vz: hasZ ? (last.z - resolved[lastIndex - 1].z) / lastSpan : 0,
      segment: lastIndex,
      extrapolated: sampleAt > last.at,
    };
  }
  let segment = 0;
  for (let index = 0; index < resolved.length - 1; index += 1) {
    if (sampleAt <= resolved[index + 1].at) {
      segment = index;
      break;
    }
  }
  const left = resolved[segment];
  const right = resolved[segment + 1];
  const ratio = Math.max(
    0,
    Math.min(1, (sampleAt - left.at) / Math.max(1e-6, right.at - left.at)),
  );
  const xSlopes = monotoneSlopes(resolved, 'x').slopes;
  const ySlopes = monotoneSlopes(resolved, 'y').slopes;
  const zSlopes = hasZ ? monotoneSlopes(resolved, 'z').slopes : null;
  return {
    x: hermiteAxis({
      left,
      right,
      slopeLeft: xSlopes[segment],
      slopeRight: xSlopes[segment + 1],
      ratio,
      axis: 'x',
    }),
    y: hermiteAxis({
      left,
      right,
      slopeLeft: ySlopes[segment],
      slopeRight: ySlopes[segment + 1],
      ratio,
      axis: 'y',
    }),
    z: hasZ
      ? hermiteAxis({
        left,
        right,
        slopeLeft: zSlopes[segment],
        slopeRight: zSlopes[segment + 1],
        ratio,
        axis: 'z',
      })
      : null,
    vx: hermiteVelocity({
      left,
      right,
      slopeLeft: xSlopes[segment],
      slopeRight: xSlopes[segment + 1],
      ratio,
      axis: 'x',
    }),
    vy: hermiteVelocity({
      left,
      right,
      slopeLeft: ySlopes[segment],
      slopeRight: ySlopes[segment + 1],
      ratio,
      axis: 'y',
    }),
    vz: hasZ
      ? hermiteVelocity({
        left,
        right,
        slopeLeft: zSlopes[segment],
        slopeRight: zSlopes[segment + 1],
        ratio,
        axis: 'z',
      })
      : 0,
    segment,
    extrapolated: sampleAt > last.at,
  };
}

export function actorMotionMetrics(samples) {
  const resolved = finiteMotionSamples(samples)
    .map((sample) => ({
      at: Number(sample.at),
      x: Number(sample.x),
      y: Number(sample.y),
    }))
    .sort((left, right) => left.at - right.at);
  if (resolved.length < 2) {
    return {
      sampleCount: resolved.length,
      durationMs: 0,
      pathLength: 0,
      maxSpeed: 0,
      meanSpeed: 0,
    };
  }
  let pathLength = 0;
  let maxSpeed = 0;
  for (let index = 0; index < resolved.length - 1; index += 1) {
    const left = resolved[index];
    const right = resolved[index + 1];
    const distance = Math.hypot(right.x - left.x, right.y - left.y);
    const seconds = Math.max(1e-6, (right.at - left.at) / 1000);
    pathLength += distance;
    maxSpeed = Math.max(maxSpeed, distance / seconds);
  }
  const durationMs = Math.max(0, resolved[resolved.length - 1].at - resolved[0].at);
  return {
    sampleCount: resolved.length,
    durationMs,
    pathLength,
    maxSpeed,
    meanSpeed: durationMs > 0 ? pathLength / (durationMs / 1000) : 0,
  };
}
