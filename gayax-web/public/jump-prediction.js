import {
  validateJumpGroundProvenance,
} from './rf-w046-jump-terrain-provenance.js';

export const JUMP_RULES_SOURCE = 'original-client-rr-w006d';
export const JUMP_RULES_UNITS = 'world-units';

export const JUMP_PREDICTION_DEFAULT_RULES = Object.freeze({
  source: JUMP_RULES_SOURCE,
  units: JUMP_RULES_UNITS,
  initialSpeed: 25,
  gravity: 49,
  landingCooldownMs: 100,
  groundSnapDistance: 1.2,
  terrainFallback: 0,
  airControl: 'same-as-ground',
});

export const JUMP_PREDICTION_CORRECTION_OMEGA = 26;
export const JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE = 4.8;
export const JUMP_PREDICTION_PENDING_TIMEOUT_MS = 1800;

function optionalNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function finiteNumber(value, fallback = 0) {
  return optionalNumber(value) ?? fallback;
}

function positiveNumber(value, fallback) {
  const number = optionalNumber(value);
  return number !== null && number > 0 ? number : fallback;
}

function nonNegativeNumber(value, fallback) {
  const number = optionalNumber(value);
  return number !== null && number >= 0 ? number : fallback;
}

function safeSequence(value, fallback = 0) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : fallback;
}

function optionalGroundSupport(groundSupport) {
  if (groundSupport === undefined) {
    return {
      provided: false,
      ok: true,
      record: null,
      error: null,
    };
  }
  const validation = validateJumpGroundProvenance(groundSupport);
  return {
    provided: true,
    ...validation,
  };
}

function blockedGroundSupportResult(state, validation) {
  return {
    blocked: true,
    landed: false,
    reason: 'terrain-provenance-invalid',
    supportError: {
      code: validation.code ?? validation.error?.code ?? null,
      message: validation.error?.message ?? 'invalid terrain provenance',
      details: validation.error?.details ?? null,
    },
    z: state.z,
    vz: state.vz,
    grounded: state.grounded,
    visualZ: state.visualZ,
    pendingSeq: state.pendingSeq,
    groundProvenance: state.lastGroundProvenance ?? null,
    groundAuthoritative: state.lastGroundAuthoritative === true,
  };
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function normalizeJumpRules(input = {}, base = JUMP_PREDICTION_DEFAULT_RULES) {
  const fallback = base ?? JUMP_PREDICTION_DEFAULT_RULES;
  return Object.freeze({
    source: typeof input?.source === 'string' && input.source
      ? input.source
      : fallback.source,
    units: typeof input?.units === 'string' && input.units
      ? input.units
      : fallback.units,
    initialSpeed: positiveNumber(input?.initialSpeed, fallback.initialSpeed),
    gravity: positiveNumber(input?.gravity, fallback.gravity),
    landingCooldownMs: nonNegativeNumber(
      input?.landingCooldownMs,
      fallback.landingCooldownMs,
    ),
    groundSnapDistance: nonNegativeNumber(
      input?.groundSnapDistance,
      fallback.groundSnapDistance,
    ),
    terrainFallback: optionalNumber(input?.terrainFallback)
      ?? fallback.terrainFallback,
    airControl: typeof input?.airControl === 'string' && input.airControl
      ? input.airControl
      : fallback.airControl,
  });
}

export function evaluateJumpTrajectory({
  startZ = 0,
  startVz = 0,
  gravity = JUMP_PREDICTION_DEFAULT_RULES.gravity,
  startedAt = 0,
  timestamp = startedAt,
} = {}) {
  const elapsedSeconds = Math.max(
    0,
    (finiteNumber(timestamp, startedAt) - finiteNumber(startedAt)) / 1000,
  );
  const safeGravity = positiveNumber(gravity, JUMP_PREDICTION_DEFAULT_RULES.gravity);
  const initialZ = finiteNumber(startZ);
  const initialVz = finiteNumber(startVz);
  return {
    elapsedSeconds,
    z: initialZ + initialVz * elapsedSeconds
      - 0.5 * safeGravity * elapsedSeconds * elapsedSeconds,
    vz: initialVz - safeGravity * elapsedSeconds,
  };
}

export function createJumpPredictionState({
  z = null,
  vz = 0,
  grounded = true,
  jumpSeq = 0,
  rules = {},
  groundSupport = undefined,
  at = 0,
} = {}) {
  const normalizedRules = normalizeJumpRules(rules);
  const supportValidation = optionalGroundSupport(groundSupport);
  if (!supportValidation.ok) {
    throw supportValidation.error;
  }
  const resolvedSupport = supportValidation.record;
  const resolvedAt = finiteNumber(at);
  const resolvedGrounded = grounded !== false;
  const explicitZ = optionalNumber(z);
  const resolvedZ = resolvedGrounded && resolvedSupport
    ? resolvedSupport.ground
    : explicitZ
      ?? resolvedSupport?.ground
      ?? normalizedRules.terrainFallback;
  const resolvedVz = resolvedGrounded ? 0 : finiteNumber(vz);
  const resolvedSeq = safeSequence(jumpSeq);
  return {
    rules: normalizedRules,
    z: resolvedZ,
    vz: resolvedVz,
    grounded: resolvedGrounded,
    pendingSeq: null,
    pendingAuthority: null,
    confirmedSeq: resolvedSeq,
    authoritySeq: resolvedSeq,
    authorityTick: null,
    authorityGrounded: resolvedGrounded,
    source: resolvedGrounded ? 'grounded' : 'authoritative',
    startedAt: resolvedAt,
    startZ: resolvedZ,
    startVz: resolvedVz,
    lastGroundZ: resolvedGrounded ? resolvedZ : null,
    lastGroundProvenance: resolvedSupport,
    lastGroundAuthoritative:
      resolvedSupport?.authoritativeGround === true,
    landingCooldownUntil: 0,
    landedAt: null,
    at: resolvedAt,
    visualZ: resolvedZ,
    visualOffset: 0,
    ackLatencyMs: null,
  };
}

export function canStartJumpPrediction(state, timestamp = state?.at ?? 0) {
  if (!state || state.grounded !== true || state.pendingSeq !== null) {
    return false;
  }
  return finiteNumber(timestamp, state.at) + 1e-6
    >= finiteNumber(state.landingCooldownUntil);
}

export function beginJumpPrediction(state, {
  seq,
  timestamp = state?.at ?? 0,
  z = null,
  groundZ = null,
  groundSupport = undefined,
  rules = null,
} = {}) {
  const resolvedSeq = safeSequence(seq, 0);
  if (!state || resolvedSeq < 1 || !canStartJumpPrediction(state, timestamp)) {
    return null;
  }
  const supportValidation = optionalGroundSupport(groundSupport);
  if (!supportValidation.ok) {
    return blockedGroundSupportResult(state, supportValidation);
  }
  const resolvedSupport = supportValidation.record;
  const now = finiteNumber(timestamp, state.at);
  const nextRules = rules
    ? normalizeJumpRules(rules, state.rules)
    : state.rules;
  const startZ = resolvedSupport?.ground
    ?? optionalNumber(z)
    ?? optionalNumber(groundZ)
    ?? optionalNumber(state.lastGroundZ)
    ?? state.z;
  const lastGroundZ = resolvedSupport?.ground
    ?? optionalNumber(groundZ)
    ?? optionalNumber(state.lastGroundZ)
    ?? startZ;
  state.rules = nextRules;
  state.pendingAuthority = {
    z: state.z,
    vz: state.vz,
    grounded: state.grounded,
  };
  state.pendingSeq = resolvedSeq;
  state.sentAt = now;
  state.startedAt = now;
  state.startZ = startZ;
  state.startVz = nextRules.initialSpeed;
  state.z = startZ;
  state.vz = nextRules.initialSpeed;
  state.grounded = false;
  state.source = 'predicted';
  state.lastGroundZ = lastGroundZ;
  state.lastGroundProvenance = resolvedSupport;
  state.lastGroundAuthoritative =
    resolvedSupport?.authoritativeGround === true;
  state.landingCooldownUntil = 0;
  state.landedAt = null;
  state.at = now;
  state.visualOffset = 0;
  state.visualZ = startZ;
  return {
    started: true,
    seq: resolvedSeq,
    z: state.z,
    vz: state.vz,
    grounded: false,
    visualZ: state.visualZ,
    groundProvenance: resolvedSupport,
    groundAuthoritative:
      resolvedSupport?.authoritativeGround === true,
  };
}

function decayVisualOffset(state, seconds) {
  if (!Number.isFinite(state.visualOffset) || state.visualOffset === 0) {
    state.visualOffset = 0;
    return;
  }
  const decayed = state.visualOffset * Math.exp(
    -JUMP_PREDICTION_CORRECTION_OMEGA * Math.max(0, seconds),
  );
  state.visualOffset = Math.abs(decayed) <= 0.01 ? 0 : decayed;
}

function currentVisualZAt(state, timestamp) {
  if (state.grounded) return state.z;
  const now = finiteNumber(timestamp, state.at);
  const trajectory = evaluateJumpTrajectory({
    startZ: state.startZ,
    startVz: state.startVz,
    gravity: state.rules.gravity,
    startedAt: state.startedAt,
    timestamp: now,
  });
  const seconds = Math.max(0, (now - state.at) / 1000);
  const offset = Number.isFinite(state.visualOffset)
    ? state.visualOffset * Math.exp(-JUMP_PREDICTION_CORRECTION_OMEGA * seconds)
    : 0;
  return trajectory.z + offset;
}

function applyRulesWithContinuity(state, nextRules, timestamp) {
  const previous = state.rules;
  if (
    previous.initialSpeed === nextRules.initialSpeed
    && previous.gravity === nextRules.gravity
    && previous.landingCooldownMs === nextRules.landingCooldownMs
    && previous.groundSnapDistance === nextRules.groundSnapDistance
    && previous.terrainFallback === nextRules.terrainFallback
  ) {
    state.rules = nextRules;
    return;
  }
  if (!state.grounded) {
    const trajectory = evaluateJumpTrajectory({
      startZ: state.startZ,
      startVz: state.startVz,
      gravity: previous.gravity,
      startedAt: state.startedAt,
      timestamp,
    });
    state.startZ = trajectory.z;
    state.startVz = trajectory.vz;
    state.startedAt = timestamp;
    state.z = trajectory.z;
    state.vz = trajectory.vz;
  }
  state.rules = nextRules;
}

export function stepJumpPrediction(state, {
  timestamp = state?.at ?? 0,
  groundZ = null,
  groundSupport = undefined,
  rules = null,
} = {}) {
  if (!state) return null;
  const supportValidation = optionalGroundSupport(groundSupport);
  if (!supportValidation.ok) {
    return blockedGroundSupportResult(state, supportValidation);
  }
  const resolvedSupport = supportValidation.record;
  const now = finiteNumber(timestamp, state.at);
  const previousAt = finiteNumber(state.at, now);
  const seconds = Math.max(0, (now - previousAt) / 1000);
  if (rules) {
    applyRulesWithContinuity(
      state,
      normalizeJumpRules(rules, state.rules),
      now,
    );
  }
  const sampledGround = resolvedSupport
    ? resolvedSupport.ground
    : optionalNumber(groundZ);
  if (state.grounded) {
    if (sampledGround !== null) {
      state.lastGroundZ = sampledGround;
      state.lastGroundProvenance = resolvedSupport;
      state.lastGroundAuthoritative =
        resolvedSupport?.authoritativeGround === true;
      state.z = sampledGround;
      state.startZ = sampledGround;
      state.startVz = 0;
      state.startedAt = now;
      state.vz = 0;
      state.source = 'grounded';
      decayVisualOffset(state, seconds);
      state.visualZ = state.z + state.visualOffset;
      state.at = Math.max(previousAt, now);
      return {
        landed: false,
        z: state.z,
        vz: state.vz,
        grounded: true,
        visualZ: state.visualZ,
        pendingSeq: state.pendingSeq,
        groundProvenance: resolvedSupport,
        groundAuthoritative:
          resolvedSupport?.authoritativeGround === true,
      };
    }
  }

  const trajectory = evaluateJumpTrajectory({
    startZ: state.startZ,
    startVz: state.startVz,
    gravity: state.rules.gravity,
    startedAt: state.startedAt,
    timestamp: now,
  });
  const knownGround = optionalNumber(state.lastGroundZ);
  const ground = sampledGround ?? knownGround ?? state.rules.terrainFallback;
  state.lastGroundZ = ground;
  state.lastGroundProvenance = resolvedSupport;
  state.lastGroundAuthoritative =
    resolvedSupport?.authoritativeGround === true;
  if (ground > trajectory.z) {
    state.z = ground;
    state.vz = 0;
    state.grounded = true;
    state.source = 'grounded';
    state.landedAt = now;
    state.landingCooldownUntil = now + state.rules.landingCooldownMs;
    state.visualOffset = 0;
    state.visualZ = ground;
    state.at = Math.max(previousAt, now);
    return {
      landed: true,
      z: state.z,
      vz: 0,
      grounded: true,
      visualZ: state.visualZ,
      pendingSeq: state.pendingSeq,
      groundProvenance: resolvedSupport,
      groundAuthoritative:
        resolvedSupport?.authoritativeGround === true,
    };
  }

  state.z = trajectory.z;
  state.vz = trajectory.vz;
  state.grounded = false;
  state.source = state.pendingSeq !== null ? 'predicted' : 'authoritative';
  decayVisualOffset(state, seconds);
  state.visualZ = state.z + state.visualOffset;
  state.at = Math.max(previousAt, now);
  return {
    landed: false,
    z: state.z,
    vz: state.vz,
    grounded: false,
    visualZ: state.visualZ,
    pendingSeq: state.pendingSeq,
    groundProvenance: resolvedSupport,
    groundAuthoritative:
      resolvedSupport?.authoritativeGround === true,
  };
}

export function rejectJumpPrediction(state, {
  timestamp = state?.at ?? 0,
  z = null,
  vz = null,
  grounded = null,
} = {}) {
  if (!state) return null;
  const now = finiteNumber(timestamp, state.at);
  const pendingSeq = state.pendingSeq;
  const authority = state.pendingAuthority ?? null;
  const resolvedGrounded = typeof grounded === 'boolean'
    ? grounded
    : authority?.grounded !== false;
  const resolvedZ = optionalNumber(z)
    ?? optionalNumber(authority?.z)
    ?? optionalNumber(state.lastGroundZ)
    ?? state.z;
  const resolvedVz = resolvedGrounded
    ? 0
    : optionalNumber(vz) ?? optionalNumber(authority?.vz) ?? 0;
  state.pendingSeq = null;
  state.pendingAuthority = null;
  state.sentAt = null;
  state.z = resolvedZ;
  state.vz = resolvedVz;
  state.grounded = resolvedGrounded;
  state.source = resolvedGrounded ? 'grounded' : 'authoritative';
  state.authorityGrounded = resolvedGrounded;
  state.startedAt = now;
  state.startZ = resolvedZ;
  state.startVz = resolvedVz;
  state.lastGroundZ = resolvedGrounded ? resolvedZ : state.lastGroundZ;
  state.lastGroundProvenance = null;
  state.lastGroundAuthoritative = false;
  state.at = now;
  state.visualOffset = 0;
  state.visualZ = resolvedZ;
  state.landedAt = null;
  return {
    rejected: true,
    pendingSeq,
    z: state.z,
    vz: state.vz,
    grounded: state.grounded,
    visualZ: state.visualZ,
  };
}

export function expireJumpPrediction(state, {
  timestamp = state?.at ?? 0,
  timeoutMs = JUMP_PREDICTION_PENDING_TIMEOUT_MS,
} = {}) {
  if (!state || state.pendingSeq === null) return false;
  const now = finiteNumber(timestamp, state.at);
  const sentAt = finiteNumber(state.sentAt, now);
  if (now - sentAt < Math.max(0, finiteNumber(timeoutMs))) {
    return false;
  }
  rejectJumpPrediction(state, { timestamp: now });
  return true;
}

export function reconcileJumpAck(state, {
  jumpSeq,
  accepted = true,
  z = null,
  vz = null,
  grounded = false,
  timestamp = state?.at ?? 0,
} = {}) {
  if (!state) return null;
  const seq = safeSequence(jumpSeq, 0);
  if (seq < 1 || seq < state.confirmedSeq) {
    return { ignored: true, reason: 'stale-seq', jumpSeq: seq };
  }
  const now = finiteNumber(timestamp, state.at);
  const previouslyConfirmedSeq = state.confirmedSeq;
  const pendingMatched = state.pendingSeq === seq;
  if (!pendingMatched && previouslyConfirmedSeq >= seq) {
    return {
      accepted: true,
      confirmed: true,
      ignored: true,
      reason: 'already-confirmed-seq',
      realigned: false,
      jumpSeq: seq,
      z: state.z,
      vz: state.vz,
      grounded: state.grounded,
      visualZ: state.visualZ,
    };
  }
  if (accepted === false) {
    return {
      ...rejectJumpPrediction(state, {
        timestamp: now,
        z,
        vz,
        grounded,
      }),
      accepted: false,
      jumpSeq: seq,
    };
  }
  const previousVisualZ = state.visualZ;
  const ackZ = optionalNumber(z) ?? state.startZ;
  const ackVz = optionalNumber(vz) ?? state.rules.initialSpeed;
  const ackGrounded = grounded === true;
  if (pendingMatched) {
    state.ackLatencyMs = Math.max(0, now - finiteNumber(state.sentAt, now));
  }
  if (pendingMatched || (state.pendingSeq !== null && seq >= state.pendingSeq)) {
    state.pendingSeq = null;
    state.pendingAuthority = null;
    state.sentAt = null;
  }
  state.confirmedSeq = Math.max(state.confirmedSeq, seq);
  state.authoritySeq = Math.max(state.authoritySeq, seq);
  state.authorityGrounded = ackGrounded;

  const heightTolerance = Math.max(1, state.rules.groundSnapDistance);
  const speedTolerance = Math.max(3.2, state.rules.initialSpeed * 0.25);
  const mismatch = Math.abs(ackZ - state.startZ) > heightTolerance + 1e-6
    || Math.abs(ackVz - state.startVz) > speedTolerance;
  if (ackGrounded) {
    state.z = ackZ;
    state.vz = 0;
    state.grounded = true;
    state.source = 'grounded';
    state.lastGroundZ = ackZ;
    state.lastGroundProvenance = null;
    state.lastGroundAuthoritative = false;
    state.visualOffset = 0;
    state.visualZ = ackZ;
    state.at = now;
    return {
      accepted: true,
      confirmed: true,
      realigned: true,
      jumpSeq: seq,
      z: state.z,
      vz: state.vz,
      grounded: true,
      visualZ: state.visualZ,
    };
  }
  if (mismatch) {
    const difference = previousVisualZ - ackZ;
    const offset = Math.abs(difference) > JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE
      ? 0
      : clamp(
        difference,
        -JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE,
        JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE,
      );
    state.startedAt = now;
    state.startZ = ackZ;
    state.startVz = ackVz;
    state.z = ackZ;
    state.vz = ackVz;
    state.grounded = false;
    state.source = 'authoritative';
    state.visualOffset = offset;
    state.visualZ = ackZ + offset;
    state.lastGroundZ = ackZ;
    state.lastGroundProvenance = null;
    state.lastGroundAuthoritative = false;
    state.at = now;
    return {
      accepted: true,
      confirmed: true,
      realigned: true,
      jumpSeq: seq,
      z: state.z,
      vz: state.vz,
      grounded: false,
      visualZ: state.visualZ,
    };
  }
  state.grounded = false;
  return {
    accepted: true,
    confirmed: true,
    realigned: false,
    jumpSeq: seq,
    z: state.z,
    vz: state.vz,
    grounded: false,
    visualZ: state.visualZ,
  };
}

export function reconcileJumpSnapshot(state, {
  jumpSeq = 0,
  z = null,
  vz = null,
  grounded = true,
  timestamp = state?.at ?? 0,
  tick = null,
} = {}) {
  if (!state) return null;
  const seq = safeSequence(jumpSeq, 0);
  const now = finiteNumber(timestamp, state.at);
  const nextTick = optionalNumber(tick);
  if (
    nextTick !== null
    && state.authorityTick !== null
    && nextTick <= state.authorityTick
  ) {
    return {
      ignored: true,
      reason: 'stale-authority-tick',
      jumpSeq: seq,
      tick: nextTick,
      authorityTick: state.authorityTick,
    };
  }
  if (state.pendingSeq !== null && seq < state.pendingSeq) {
    return {
      ignored: true,
      reason: 'awaiting-pending-ack',
      jumpSeq: seq,
      pendingSeq: state.pendingSeq,
    };
  }
  if (state.authoritySeq > seq) {
    return {
      ignored: true,
      reason: 'stale-authority-seq',
      jumpSeq: seq,
      authoritySeq: state.authoritySeq,
    };
  }

  const previousVisualZ = currentVisualZAt(state, now);
  const wasGrounded = state.grounded;
  const wasPending = state.pendingSeq !== null && seq >= state.pendingSeq;
  const previousAuthoritySeq = state.authoritySeq;
  const nextGrounded = grounded !== false;
  const authoritativeZ = optionalNumber(z) ?? state.z;
  const authoritativeVz = nextGrounded
    ? 0
    : optionalNumber(vz) ?? 0;
  if (wasPending) {
    state.pendingSeq = null;
    state.pendingAuthority = null;
    state.sentAt = null;
  }
  state.confirmedSeq = Math.max(state.confirmedSeq, seq);
  state.authoritySeq = Math.max(state.authoritySeq, seq);
  if (nextTick !== null) state.authorityTick = nextTick;
  state.authorityGrounded = nextGrounded;
  state.at = now;

  if (nextGrounded) {
    const landed = !wasGrounded;
    state.z = authoritativeZ;
    state.vz = 0;
    state.grounded = true;
    state.source = 'grounded';
    state.startedAt = now;
    state.startZ = authoritativeZ;
    state.startVz = 0;
    state.lastGroundZ = authoritativeZ;
    state.lastGroundProvenance = null;
    state.lastGroundAuthoritative = false;
    state.visualOffset = 0;
    state.visualZ = authoritativeZ;
    if (landed) {
      state.landedAt = now;
      state.landingCooldownUntil = now + state.rules.landingCooldownMs;
    }
    return {
      accepted: true,
      ignored: false,
      realigned: true,
      landed,
      jumpSeq: seq,
      z: state.z,
      vz: state.vz,
      grounded: true,
      visualZ: state.visualZ,
    };
  }

  if (!wasGrounded && (wasPending || seq <= previousAuthoritySeq)) {
    state.visualZ = previousVisualZ;
    return {
      accepted: true,
      ignored: false,
      realigned: false,
      landed: false,
      jumpSeq: seq,
      z: state.z,
      vz: state.vz,
      grounded: false,
      visualZ: state.visualZ,
    };
  }

  const difference = previousVisualZ - authoritativeZ;
  const offset = Math.abs(difference) > JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE
    ? 0
    : clamp(
      difference,
      -JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE,
      JUMP_PREDICTION_SNAPSHOT_SNAP_DISTANCE,
    );
  state.z = authoritativeZ;
  state.vz = authoritativeVz;
  state.grounded = false;
  state.source = 'authoritative';
  state.startedAt = now;
  state.startZ = authoritativeZ;
  state.startVz = authoritativeVz;
  state.visualOffset = offset;
  state.visualZ = authoritativeZ + offset;
  state.lastGroundProvenance = null;
  state.lastGroundAuthoritative = false;
  state.landedAt = null;
  return {
    accepted: true,
    ignored: false,
    realigned: true,
    landed: false,
    jumpSeq: seq,
    z: state.z,
    vz: state.vz,
    grounded: false,
    visualZ: state.visualZ,
  };
}
