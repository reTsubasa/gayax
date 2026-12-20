import {
  BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
  BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
  BASE_ONLY_CODE2_SUPPORT_MODE,
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  BASE_ONLY_CODE2_SUPPORT_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_SOURCE,
  isTerrainCollisionForbidden,
} from './terrain-collision.js';

export const PREDICTION_HARD_CORRECTION_DISTANCE = 96;
export const PREDICTION_ACTIVE_CORRECTION_RATIO = 0.03;
export const PREDICTION_IDLE_CORRECTION_RATIO = 0.35;
export const PREDICTION_MAX_STEP_SECONDS = 0.25;
export const PREDICTION_SETTLE_DISTANCE = 1.5;
export const PREDICTION_CHARACTER_RADIUS = 18;
export const BASE_ONLY_CODE2_SUPPORT_SCOPE =
  'base-height-only-return-code-2';

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function optionalFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function terrainSupportMetadataUsable(terrain) {
  return Boolean(
    terrain
    && typeof terrain === 'object'
    && Number.isInteger(terrain.width)
    && Number.isInteger(terrain.height)
    && terrain.width > 0
    && terrain.height > 0
    && Number.isFinite(Number(terrain.mapWidth))
    && Number.isFinite(Number(terrain.mapHeight))
    && Number(terrain.mapWidth) > 0
    && Number(terrain.mapHeight) > 0
  );
}

function sameSupportCoordinate(actual, expected) {
  const value = optionalFiniteNumber(actual);
  if (value === null) return false;
  return Math.abs(value - expected) <= 1e-9;
}

function sameSupportHeight(actual, expected) {
  const value = optionalFiniteNumber(actual);
  if (value === null) return false;
  return Math.abs(value - expected) <= 1e-9 * Math.max(1, Math.abs(expected));
}

const ORIGINAL_SUPPORT_STATE_SOURCE = 'original-client-FUN_004a41f0-v1';
const ORIGINAL_SUPPORT_CODE2_MEANING = 'terrain-base-height';
const ORIGINAL_SUPPORT_SENTINEL = -10000;
const ORIGINAL_SUPPORT_SENTINEL_LIFT = 200;
const ORIGINAL_SUPPORT_FACTOR_LIMIT = 10000;

function requiredFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : null;
}

function sameCanonicalValue(actual, expected) {
  if (typeof expected === 'number') {
    return (
      typeof actual === 'number'
      && Number.isFinite(actual)
      && Math.abs(actual - expected)
        <= 1e-9 * Math.max(1, Math.abs(expected))
    );
  }
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual)
      && actual.length === expected.length
      && expected.every((entry, index) => (
        sameCanonicalValue(actual[index], entry)
      ))
    );
  }
  if (expected && typeof expected === 'object') {
    if (!actual || typeof actual !== 'object' || Array.isArray(actual)) {
      return false;
    }
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    return (
      actualKeys.length === expectedKeys.length
      && expectedKeys.every((key, index) => (
        actualKeys[index] === key
        && sameCanonicalValue(actual[key], expected[key])
      ))
    );
  }
  return actual === expected;
}

function firstCanonicalMismatch(actual, expected, prefix = '') {
  if (typeof expected === 'number') {
    return sameCanonicalValue(actual, expected) ? null : prefix || 'value';
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) return prefix || 'array';
    if (actual.length !== expected.length) return `${prefix}.length`;
    for (let index = 0; index < expected.length; index += 1) {
      const mismatch = firstCanonicalMismatch(
        actual[index],
        expected[index],
        `${prefix}[${index}]`,
      );
      if (mismatch) return mismatch;
    }
    return null;
  }
  if (expected && typeof expected === 'object') {
    if (!actual || typeof actual !== 'object' || Array.isArray(actual)) {
      return prefix || 'object';
    }
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    if (actualKeys.length !== expectedKeys.length) {
      return prefix ? `${prefix}.keys` : 'keys';
    }
    for (let index = 0; index < expectedKeys.length; index += 1) {
      if (actualKeys[index] !== expectedKeys[index]) {
        return prefix ? `${prefix}.keys` : 'keys';
      }
    }
    for (const key of expectedKeys) {
      const mismatch = firstCanonicalMismatch(
        actual[key],
        expected[key],
        prefix ? `${prefix}.${key}` : key,
      );
      if (mismatch) return mismatch;
    }
    return null;
  }
  return actual === expected ? null : prefix || 'value';
}

function canonicalAuxiliaryState() {
  return {
    first: ORIGINAL_SUPPORT_SENTINEL,
    second: ORIGINAL_SUPPORT_SENTINEL,
    firstValid: false,
    selected: ORIGINAL_SUPPORT_SENTINEL,
    source: 'none',
    usedFirst: false,
    usedSecond: false,
    firstName: 'first-auxiliary-surface',
    secondName: 'second-auxiliary-surface',
  };
}

function canonicalCollisionState(referenceZOriginal) {
  return {
    preliminary: {
      hit: false,
      distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
      node: null,
      attachment: null,
      raw: null,
      called: false,
    },
    preliminaryDistance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
    primary: {
      hit: false,
      distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
      node: null,
      attachment: null,
      raw: null,
      called: false,
    },
    primaryDistance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
    spatial: {
      called: false,
      hit: false,
      distance: null,
      node: null,
      attachment: null,
    },
    spatialDistance: null,
    secondary: {
      hit: false,
      distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
      node: null,
      attachment: null,
      raw: null,
      called: false,
    },
    candidateDistance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
    candidateHit: false,
    primaryOrSpatialHit: false,
    hasSupport: false,
    secondaryReplaced: false,
    supportDistance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
    candidateAttachment: null,
    events: [
      {
        type: 'preliminary',
        hit: false,
        distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
        referenceZ: referenceZOriginal,
        surfaceGap: ORIGINAL_SUPPORT_FACTOR_LIMIT,
      },
      {
        type: 'primary',
        hit: false,
        distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
      },
      {
        type: 'secondary',
        hit: false,
        distance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
        replaced: false,
      },
    ],
  };
}

function canonicalSentinelState(referenceZOriginal) {
  return {
    entered: true,
    preliminaryCalled: true,
    preliminaryHit: false,
    restored: true,
    initialReferenceZ: referenceZOriginal,
    liftedReferenceZ: referenceZOriginal + ORIGINAL_SUPPORT_SENTINEL_LIFT,
    restoredReferenceZ: referenceZOriginal,
    defaultDistance: ORIGINAL_SUPPORT_FACTOR_LIMIT,
  };
}

function canonicalPropagateState() {
  return {
    nodePresent: false,
    savedMode: null,
    setMode: null,
    initialWord14: null,
    intermediateWord14: null,
    restoredWord14: null,
    restoredMode: null,
    restored: true,
    events: [],
  };
}

function canonicalQueryOrder() {
  return ['preliminary', 'primary', 'secondary'];
}

function baseOnlySupportBlocker(code, details = {}) {
  return {
    code,
    returnCode: details.returnCode ?? null,
    reason: details.reason ?? code,
    ...details,
  };
}

function baseOnlySupportResult({
  terrainAvailable = false,
  coordinates = null,
  radiusClient = BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  mode = BASE_ONLY_CODE2_SUPPORT_MODE,
  baseHeight = null,
  fallbackGround = null,
  state = null,
  blocker = null,
} = {}) {
  const usedCode2 = blocker === null && state?.returnCode === 2;
  const sampledBaseHeight = optionalFiniteNumber(baseHeight);
  const resolvedBaseHeight = terrainAvailable ? sampledBaseHeight : null;
  const resolvedBaseGround = sampledBaseHeight
    ?? optionalFiniteNumber(fallbackGround);
  const resolvedGround = usedCode2
    ? sampledBaseHeight
    : optionalFiniteNumber(fallbackGround);
  return {
    schema: BASE_ONLY_CODE2_SUPPORT_SCHEMA,
    source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
    functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
    scope: BASE_ONLY_CODE2_SUPPORT_SCOPE,
    terrainAvailable: terrainAvailable === true,
    coordinates,
    radiusClient,
    mode,
    returnCode: state
      && Number.isInteger(state.returnCode)
      && state.returnCode >= 0
      && state.returnCode <= 5
      ? state.returnCode
      : null,
    returnCodeMeaning: state?.returnCodeMeaning ?? null,
    supported: usedCode2,
    usedCode2,
    appliedToMovement: usedCode2,
    appliedAuxiliaryOrCollision: false,
    baseGround: resolvedBaseGround,
    baseHeightWorld: resolvedBaseHeight,
    appliedBaseHeightWorld: usedCode2
      ? sampledBaseHeight
      : null,
    fallbackGround: optionalFiniteNumber(fallbackGround),
    ground: resolvedGround,
    state,
    blocker,
    reason: blocker?.code ?? null,
    residuals: BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  };
}

function normalizedSupportCoordinates(x, y, z) {
  const xWorld = optionalFiniteNumber(x);
  const yWorld = optionalFiniteNumber(y);
  const zWorld = optionalFiniteNumber(z);
  if (xWorld === null || yWorld === null || zWorld === null) return null;
  return {
    xWorld,
    yWorld,
    zWorld,
    xClient: xWorld * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    yClient: yWorld * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    zClient: zWorld * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  };
}

function computedBaseOnlyState({
  coordinates,
  radiusClient,
  mode,
  baseHeight,
}) {
  const baseHeightClient =
    baseHeight * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const referenceZOriginal = coordinates.zClient + radiusClient;
  const baseDelta = referenceZOriginal - baseHeightClient;
  const returnCode =
    BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE <= baseDelta ? 0 : 2;
  const supportHeightClient = returnCode === 2
    ? baseHeightClient
    : referenceZOriginal - BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE;
  const originalState = {
    supported: true,
    reason: null,
    source: ORIGINAL_SUPPORT_STATE_SOURCE,
    functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
    appliedToMovement: false,
    coordinates: {
      x: coordinates.xClient,
      y: coordinates.yClient,
      z: coordinates.zClient,
    },
    z: coordinates.zClient,
    radius: radiusClient,
    mode,
    referenceZOriginal,
    referenceZ: referenceZOriginal,
    referenceZLift: 0,
    baseHeight: baseHeightClient,
    baseDelta,
    auxiliary: canonicalAuxiliaryState(),
    surfaceGap: BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    surfaceHeight:
      referenceZOriginal - BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    returnCode,
    returnCodeMeaning: returnCode === 2
      ? ORIGINAL_SUPPORT_CODE2_MEANING
      : 'no-supported-candidate',
    supportHeight: supportHeightClient,
    factor: null,
    branch: returnCode === 2
      ? ORIGINAL_SUPPORT_CODE2_MEANING
      : 'no-supported-candidate',
    attachment: null,
    secondaryAttachment: null,
    local44: 0,
    padding: 0,
    collision: canonicalCollisionState(referenceZOriginal),
    sentinel: canonicalSentinelState(referenceZOriginal),
    propagate: canonicalPropagateState(),
    queryOrder: canonicalQueryOrder(),
    auxiliariesCalled: false,
    collisionQueriesCalled: false,
  };
  return {
    ...originalState,
    terrainAvailable: true,
    xClient: coordinates.xClient,
    yClient: coordinates.yClient,
    zClient: coordinates.zClient,
    xWorld: coordinates.xWorld,
    yWorld: coordinates.yWorld,
    zWorld: coordinates.zWorld,
    baseHeight,
    baseHeightClient,
    baseHeightWorld: baseHeight,
    supportHeight: supportHeightClient,
    supportHeightClient,
    supportHeightWorld: baseHeight,
    radiusWorld:
      radiusClient / BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    state: originalState,
  };
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function validateCode2Coordinates(state, shared, scope, wrapper) {
  const expectedClient = {
    x: shared.coordinates.xClient,
    y: shared.coordinates.yClient,
    z: shared.coordinates.zClient,
  };
  const expectedWorld = {
    x: shared.coordinates.xWorld,
    y: shared.coordinates.yWorld,
    z: shared.coordinates.zWorld,
  };
  if (
    !state.coordinates
    || typeof state.coordinates !== 'object'
    || Array.isArray(state.coordinates)
  ) {
    return baseOnlySupportBlocker('support-state-coordinate-missing', {
      scope,
      field: 'coordinates',
    });
  }
  for (const axis of ['x', 'y', 'z']) {
    const actual = requiredFiniteNumber(state.coordinates[axis]);
    if (actual === null) {
      return baseOnlySupportBlocker('support-state-coordinate-missing', {
        scope,
        field: `coordinates.${axis}`,
      });
    }
    if (!sameSupportCoordinate(actual, expectedClient[axis])) {
      return baseOnlySupportBlocker('support-state-coordinate-mismatch', {
        scope,
        field: `coordinates.${axis}`,
      });
    }
  }
  const z = requiredFiniteNumber(state.z);
  if (z === null || !sameSupportCoordinate(z, expectedClient.z)) {
    return baseOnlySupportBlocker('support-state-z-mismatch', {
      scope,
      field: 'z',
      actual: state.z ?? null,
      expected: expectedClient.z,
    });
  }
  const aliases = [
    ['xClient', expectedClient.x],
    ['yClient', expectedClient.y],
    ['zClient', expectedClient.z],
    ['xWorld', expectedWorld.x],
    ['yWorld', expectedWorld.y],
    ['zWorld', expectedWorld.z],
  ];
  for (const [field, expected] of aliases) {
    const present = hasOwn(state, field);
    if (!present && !wrapper) continue;
    const actual = requiredFiniteNumber(state[field]);
    if (actual === null) {
      return baseOnlySupportBlocker('support-state-coordinate-missing', {
        scope,
        field,
      });
    }
    if (!sameSupportCoordinate(actual, expected)) {
      return baseOnlySupportBlocker('support-state-coordinate-mismatch', {
        scope,
        field,
        actual,
        expected,
      });
    }
  }
  if (hasOwn(state, 'coord')) {
    const coord = state.coord;
    if (!coord || typeof coord !== 'object' || Array.isArray(coord)) {
      return baseOnlySupportBlocker('support-state-coordinate-missing', {
        scope,
        field: 'coord',
      });
    }
    for (const axis of ['x', 'y', 'z']) {
      const actual = requiredFiniteNumber(coord[axis]);
      if (actual === null || !sameSupportCoordinate(
        actual,
        expectedClient[axis],
      )) {
        return baseOnlySupportBlocker('support-state-coordinate-mismatch', {
          scope,
          field: `coord.${axis}`,
        });
      }
    }
  }
  return null;
}

function validateCode2Heights(state, shared, scope, wrapper) {
  const baseHeightWorld =
    shared.baseHeight
    * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const expectedBaseHeightWorld = shared.baseHeight;
  const expectedBaseHeightClient = baseHeightWorld;
  const requireHeight = ({
    field,
    expected,
    missingCode,
    mismatchCode,
  }) => {
    const value = requiredFiniteNumber(state[field]);
    if (value === null) {
      return baseOnlySupportBlocker(missingCode, {
        scope,
        field,
        reason: `${field}-missing`,
      });
    }
    if (!sameSupportHeight(value, expected)) {
      return baseOnlySupportBlocker(mismatchCode, {
        scope,
        field,
        actual: value,
        expected,
      });
    }
    return null;
  };

  if (wrapper) {
    for (const [field, expected, missingCode, mismatchCode] of [
      [
        'baseHeightWorld',
        expectedBaseHeightWorld,
        'support-state-base-height-missing',
        'support-base-height-mismatch',
      ],
      [
        'baseHeightClient',
        expectedBaseHeightClient,
        'support-state-base-height-missing',
        'support-base-height-mismatch',
      ],
      [
        'baseHeight',
        expectedBaseHeightWorld,
        'support-state-base-height-missing',
        'support-base-height-mismatch',
      ],
      [
        'supportHeight',
        expectedBaseHeightClient,
        'code2-support-height-mismatch',
        'code2-support-height-mismatch',
      ],
      [
        'supportHeightClient',
        expectedBaseHeightClient,
        'code2-support-height-mismatch',
        'code2-support-height-mismatch',
      ],
      [
        'supportHeightWorld',
        expectedBaseHeightWorld,
        'code2-support-height-mismatch',
        'code2-support-height-mismatch',
      ],
    ]) {
      const blocker = requireHeight({
        field,
        expected,
        missingCode,
        mismatchCode,
      });
      if (blocker) return blocker;
    }
    return null;
  }

  const baseHeightBlocker = requireHeight({
    field: 'baseHeight',
    expected: expectedBaseHeightClient,
    missingCode: 'support-state-base-height-missing',
    mismatchCode: 'support-base-height-mismatch',
  });
  if (baseHeightBlocker) return baseHeightBlocker;
  for (const [field, expected] of [
    ['baseHeightClient', expectedBaseHeightClient],
    ['baseHeightWorld', expectedBaseHeightWorld],
  ]) {
    if (!hasOwn(state, field)) continue;
    const value = requiredFiniteNumber(state[field]);
    if (value === null || !sameSupportHeight(value, expected)) {
      return baseOnlySupportBlocker('support-base-height-mismatch', {
        scope,
        field,
        actual: state[field] ?? null,
        expected,
      });
    }
  }
  const supportHeightBlocker = requireHeight({
    field: 'supportHeight',
    expected: expectedBaseHeightClient,
    missingCode: 'code2-support-height-mismatch',
    mismatchCode: 'code2-support-height-mismatch',
  });
  if (supportHeightBlocker) return supportHeightBlocker;
  for (const [field, expected] of [
    ['supportHeightClient', expectedBaseHeightClient],
    ['supportHeightWorld', expectedBaseHeightWorld],
  ]) {
    if (!hasOwn(state, field)) continue;
    const value = requiredFiniteNumber(state[field]);
    if (value === null || !sameSupportHeight(value, expected)) {
      return baseOnlySupportBlocker('code2-support-height-mismatch', {
        scope,
        field,
        actual: state[field] ?? null,
        expected,
      });
    }
  }
  return null;
}

function validateCode2Identity(state, shared, scope, wrapper) {
  if (state.supported !== true) {
    return baseOnlySupportBlocker('support-state-invalid', {
      scope,
      reason: 'state-supported-flag-invalid',
    });
  }
  if (state.reason !== null) {
    return baseOnlySupportBlocker('support-state-invalid', {
      scope,
      reason: 'state-reason-not-null',
    });
  }
  if (state.appliedToMovement !== false) {
    return baseOnlySupportBlocker('support-state-invalid', {
      scope,
      reason: 'state-applied-to-movement-flag-invalid',
    });
  }
  if (state.returnCode !== 2) {
    return baseOnlySupportBlocker('return-code-not-2', {
      scope,
      returnCode: Number.isInteger(state.returnCode)
        ? state.returnCode
        : null,
    });
  }
  if (wrapper && state.terrainAvailable !== true) {
    return baseOnlySupportBlocker('terrain-unavailable', { scope });
  }
  if (state.source !== ORIGINAL_SUPPORT_STATE_SOURCE) {
    return baseOnlySupportBlocker('support-state-source-mismatch', {
      scope,
      actual: state.source ?? null,
      expected: ORIGINAL_SUPPORT_STATE_SOURCE,
    });
  }
  if (
    state.functionAddress
    !== BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS
  ) {
    return baseOnlySupportBlocker(
      'support-state-function-address-mismatch',
      {
        scope,
        actual: state.functionAddress ?? null,
        expected: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
      },
    );
  }
  const radius = requiredFiniteNumber(state.radius);
  if (
    radius === null
    || !sameCanonicalValue(radius, BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT)
  ) {
    return baseOnlySupportBlocker('support-state-radius-mismatch', {
      scope,
      field: 'radius',
      actual: state.radius ?? null,
      expected: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    });
  }
  const radiusWorld = requiredFiniteNumber(state.radiusWorld);
  if (wrapper || hasOwn(state, 'radiusWorld')) {
    const expectedRadiusWorld =
      BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT
      / BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
    if (radiusWorld === null || !sameCanonicalValue(
      radiusWorld,
      expectedRadiusWorld,
    )) {
      return baseOnlySupportBlocker('support-state-radius-mismatch', {
        scope,
        field: 'radiusWorld',
        actual: state.radiusWorld ?? null,
        expected: expectedRadiusWorld,
      });
    }
  }
  const mode = requiredFiniteNumber(state.mode);
  if (
    mode === null
    || !sameCanonicalValue(mode, BASE_ONLY_CODE2_SUPPORT_MODE)
  ) {
    return baseOnlySupportBlocker('support-state-mode-mismatch', {
      scope,
      actual: state.mode ?? null,
      expected: BASE_ONLY_CODE2_SUPPORT_MODE,
    });
  }
  if (state.returnCodeMeaning !== ORIGINAL_SUPPORT_CODE2_MEANING) {
    return baseOnlySupportBlocker(
      'support-state-return-code-meaning-mismatch',
      {
        scope,
        actual: state.returnCodeMeaning ?? null,
        expected: ORIGINAL_SUPPORT_CODE2_MEANING,
      },
    );
  }
  if (state.branch !== ORIGINAL_SUPPORT_CODE2_MEANING) {
    return baseOnlySupportBlocker('support-state-branch-mismatch', {
      scope,
      actual: state.branch ?? null,
      expected: ORIGINAL_SUPPORT_CODE2_MEANING,
    });
  }
  if (!hasOwn(state, 'factor') || state.factor !== null) {
    return baseOnlySupportBlocker('support-state-factor-mismatch', {
      scope,
      actual: hasOwn(state, 'factor') ? state.factor : '<missing>',
      expected: null,
    });
  }
  return null;
}

function validateCode2Reference(state, shared, scope) {
  const referenceZOriginal =
    shared.coordinates.zClient + shared.radiusClient;
  const baseHeightClient =
    shared.baseHeight
    * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const baseDelta = referenceZOriginal - baseHeightClient;
  const supportHeightClient = baseHeightClient;
  if (!(baseDelta < BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE)) {
    return baseOnlySupportBlocker(
      'support-state-code2-distance-condition',
      {
        scope,
        baseDelta,
        defaultDistance: BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
      },
    );
  }
  for (const [field, expected] of [
    ['referenceZOriginal', referenceZOriginal],
    ['referenceZ', referenceZOriginal],
    ['referenceZLift', 0],
  ]) {
    const actual = requiredFiniteNumber(state[field]);
    if (actual === null || !sameSupportHeight(actual, expected)) {
      return baseOnlySupportBlocker('support-state-reference-mismatch', {
        scope,
        field,
        actual: state[field] ?? null,
        expected,
      });
    }
  }
  const actualBaseDelta = requiredFiniteNumber(state.baseDelta);
  if (
    actualBaseDelta === null
    || !sameSupportHeight(actualBaseDelta, baseDelta)
  ) {
    return baseOnlySupportBlocker('support-state-base-delta-mismatch', {
      scope,
      actual: state.baseDelta ?? null,
      expected: baseDelta,
    });
  }
  const surfaceGap = requiredFiniteNumber(state.surfaceGap);
  const surfaceHeight = requiredFiniteNumber(state.surfaceHeight);
  if (
    surfaceGap === null
    || !sameSupportHeight(
      surfaceGap,
      BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    )
  ) {
    return baseOnlySupportBlocker('support-state-surface-gap-mismatch', {
      scope,
      field: 'surfaceGap',
      actual: state.surfaceGap ?? null,
      expected: BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    });
  }
  if (
    surfaceHeight === null
    || !sameSupportHeight(
      surfaceHeight,
      referenceZOriginal - BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    )
  ) {
    return baseOnlySupportBlocker('support-state-surface-gap-mismatch', {
      scope,
      field: 'surfaceHeight',
      actual: state.surfaceHeight ?? null,
      expected:
        referenceZOriginal - BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
    });
  }
  if (
    !sameSupportHeight(
      requiredFiniteNumber(state.supportHeight) ?? Number.NaN,
      supportHeightClient,
    )
  ) {
    return baseOnlySupportBlocker('code2-support-height-mismatch', {
      scope,
      field: 'supportHeight',
      reason: 'support-height-client-mismatch',
    });
  }
  return null;
}

function validateCode2NoAuxiliaryOrCollision(
  state,
  shared,
  scope,
) {
  if (state.auxiliariesCalled !== false) {
    return baseOnlySupportBlocker('support-state-auxiliary-mismatch', {
      scope,
      field: 'auxiliariesCalled',
      actual: hasOwn(state, 'auxiliariesCalled')
        ? state.auxiliariesCalled
        : '<missing>',
      expected: false,
    });
  }
  const auxiliaryMismatch = firstCanonicalMismatch(
    state.auxiliary,
    canonicalAuxiliaryState(),
    'auxiliary',
  );
  if (auxiliaryMismatch) {
    return baseOnlySupportBlocker('support-state-auxiliary-mismatch', {
      scope,
      field: auxiliaryMismatch,
    });
  }
  if (state.collisionQueriesCalled !== false) {
    return baseOnlySupportBlocker('support-state-collision-mismatch', {
      scope,
      field: 'collisionQueriesCalled',
      actual: hasOwn(state, 'collisionQueriesCalled')
        ? state.collisionQueriesCalled
        : '<missing>',
      expected: false,
    });
  }
  const referenceZOriginal =
    shared.coordinates.zClient + shared.radiusClient;
  const collisionMismatch = firstCanonicalMismatch(
    state.collision,
    canonicalCollisionState(referenceZOriginal),
    'collision',
  );
  if (collisionMismatch) {
    return baseOnlySupportBlocker('support-state-collision-mismatch', {
      scope,
      field: collisionMismatch,
    });
  }
  for (const [field, expected] of [
    ['attachment', null],
    ['secondaryAttachment', null],
    ['local44', 0],
    ['padding', 0],
  ]) {
    if (!hasOwn(state, field) || state[field] !== expected) {
      return baseOnlySupportBlocker('support-state-collision-mismatch', {
        scope,
        field,
        actual: hasOwn(state, field) ? state[field] : '<missing>',
        expected,
      });
    }
  }
  const queryOrderMismatch = firstCanonicalMismatch(
    state.queryOrder,
    canonicalQueryOrder(),
    'queryOrder',
  );
  if (queryOrderMismatch) {
    return baseOnlySupportBlocker('support-state-query-order-mismatch', {
      scope,
      field: queryOrderMismatch,
    });
  }
  const sentinelMismatch = firstCanonicalMismatch(
    state.sentinel,
    canonicalSentinelState(referenceZOriginal),
    'sentinel',
  );
  if (sentinelMismatch) {
    return baseOnlySupportBlocker('support-state-sentinel-mismatch', {
      scope,
      field: sentinelMismatch,
    });
  }
  const propagateMismatch = firstCanonicalMismatch(
    state.propagate,
    canonicalPropagateState(),
    'propagate',
  );
  if (propagateMismatch) {
    return baseOnlySupportBlocker('support-state-propagate-mismatch', {
      scope,
      field: propagateMismatch,
    });
  }
  return null;
}

function validateBaseOnlyCode2SupportState(shared) {
  const wrapperState = shared.state;
  const originalState = wrapperState.state;
  if (
    !originalState
    || typeof originalState !== 'object'
    || Array.isArray(originalState)
  ) {
    return baseOnlySupportBlocker('support-state-canonical-missing', {
      scope: 'wrapper',
      field: 'state',
    });
  }
  const profiles = [
    [wrapperState, 'wrapper', true],
    [originalState, 'original', false],
  ];
  for (const [state, scope, wrapper] of profiles) {
    let blocker = validateCode2Coordinates(
      state,
      shared,
      scope,
      wrapper,
    );
    if (blocker) return blocker;
    blocker = validateCode2Heights(state, shared, scope, wrapper);
    if (blocker) return blocker;
    blocker = validateCode2Identity(state, shared, scope, wrapper);
    if (blocker) return blocker;
    blocker = validateCode2Reference(state, shared, scope);
    if (blocker) return blocker;
    blocker = validateCode2NoAuxiliaryOrCollision(state, shared, scope);
    if (blocker) return blocker;
  }
  return null;
}

export function applyBaseOnlyCode2SupportGate(
  input = {},
  state = input?.state ?? null,
) {
  const terrainAvailable =
    input?.terrainAvailable === true
    || (
      input?.terrainAvailable === undefined
      && state?.terrainAvailable === true
    );
  const coordinates = normalizedSupportCoordinates(
    input?.x,
    input?.y,
    input?.z,
  );
  const radiusClient = optionalFiniteNumber(
    input?.radiusClient
      ?? input?.supportRadiusClient
      ?? BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  );
  const mode = optionalFiniteNumber(
    input?.mode
      ?? input?.supportMode
      ?? BASE_ONLY_CODE2_SUPPORT_MODE,
  );
  const baseHeight = optionalFiniteNumber(
    input?.baseHeight
      ?? input?.baseHeightWorld,
  );
  const fallbackGround = optionalFiniteNumber(input?.fallbackGround);
  const shared = {
    terrainAvailable,
    coordinates,
    radiusClient: radiusClient ?? BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    mode: mode ?? BASE_ONLY_CODE2_SUPPORT_MODE,
    baseHeight,
    fallbackGround,
    state: state && typeof state === 'object' ? state : null,
  };

  if (!terrainAvailable) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('terrain-unavailable'),
    });
  }
  if (
    shared.state
    && shared.state.supported !== true
    && typeof shared.state.reason === 'string'
    && shared.state.reason.length > 0
  ) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker(
        shared.state.reason,
        { reason: shared.state.reason },
      ),
    });
  }
  if (
    coordinates === null
    || radiusClient === null
    || radiusClient < 0
    || mode === null
    || !sameCanonicalValue(
      radiusClient,
      BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    )
    || !sameCanonicalValue(mode, BASE_ONLY_CODE2_SUPPORT_MODE)
  ) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('support-input-invalid', {
        reason: 'base-only-code2-canonical-radius-and-mode-required',
      }),
    });
  }
  if (baseHeight === null) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('base-height-unavailable'),
    });
  }
  if (!shared.state) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('support-state-missing'),
    });
  }
  if (
    shared.state.supported !== true
  ) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker(
        typeof shared.state.reason === 'string' && shared.state.reason
          ? shared.state.reason
          : 'support-state-invalid',
        {
          reason: shared.state.reason ?? 'support-state-invalid',
        },
      ),
    });
  }
  if (
    !Number.isInteger(shared.state.returnCode)
    || shared.state.returnCode < 0
    || shared.state.returnCode > 5
  ) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('support-state-invalid', {
        reason: 'support-return-code-invalid',
      }),
    });
  }
  if (shared.state.terrainAvailable !== true) {
    return baseOnlySupportResult({
      ...shared,
      terrainAvailable: false,
      blocker: baseOnlySupportBlocker('terrain-unavailable'),
    });
  }
  if (shared.state.returnCode !== 2) {
    return baseOnlySupportResult({
      ...shared,
      blocker: baseOnlySupportBlocker('return-code-not-2', {
        returnCode: shared.state.returnCode,
        reason: `base-only-code2-rejected-return-code-${shared.state.returnCode}`,
      }),
    });
  }
  const consistencyBlocker = validateBaseOnlyCode2SupportState(shared);
  if (consistencyBlocker) {
    return baseOnlySupportResult({
      ...shared,
      blocker: consistencyBlocker,
    });
  }
  return baseOnlySupportResult(shared);
}

export function resolveBaseOnlyCode2Support(input = {}) {
  const terrain = input?.terrain ?? input?.world?.terrain ?? null;
  const terrainAvailable = (
    input?.terrainAvailable !== false
    && terrainSupportMetadataUsable(terrain)
  );
  const fallbackGround = optionalFiniteNumber(input?.fallbackGround);
  if (!terrainAvailable) {
    return applyBaseOnlyCode2SupportGate({
      ...input,
      terrainAvailable: false,
      fallbackGround,
    }, null);
  }
  if (input?.state && typeof input.state === 'object') {
    return applyBaseOnlyCode2SupportGate({
      ...input,
      terrainAvailable: true,
      fallbackGround,
    }, input.state);
  }

  const coordinates = normalizedSupportCoordinates(
    input?.x,
    input?.y,
    input?.z,
  );
  const radiusClient = optionalFiniteNumber(
    input?.radiusClient ?? BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  );
  const mode = optionalFiniteNumber(
    input?.mode ?? BASE_ONLY_CODE2_SUPPORT_MODE,
  );
  const baseHeight = optionalFiniteNumber(
    input?.baseHeight ?? input?.baseHeightWorld,
  );
  const shared = {
    terrainAvailable: true,
    terrain,
    fallbackGround,
  };
  if (
    coordinates === null
    || radiusClient === null
    || radiusClient < 0
    || mode === null
  ) {
    return applyBaseOnlyCode2SupportGate({
      ...shared,
      ...input,
      terrainAvailable: true,
    }, null);
  }
  if (baseHeight === null) {
    return applyBaseOnlyCode2SupportGate({
      ...shared,
      ...input,
      x: coordinates.xWorld,
      y: coordinates.yWorld,
      z: coordinates.zWorld,
      radiusClient,
      mode,
      baseHeight: null,
      terrainAvailable: true,
    }, null);
  }
  const state = computedBaseOnlyState({
    coordinates,
    radiusClient,
    mode,
    baseHeight,
  });
  return applyBaseOnlyCode2SupportGate({
    ...shared,
    x: coordinates.xWorld,
    y: coordinates.yWorld,
    z: coordinates.zWorld,
    radiusClient,
    mode,
    baseHeight,
  }, state);
}

function samplePredictionTerrain(source, x, y) {
  try {
    if (typeof source === 'function') {
      return optionalFiniteNumber(source(x, y));
    }
    if (typeof source?.sampleTerrainHeight === 'function') {
      return optionalFiniteNumber(source.sampleTerrainHeight(x, y));
    }
    if (typeof source?.sampleHeight === 'function') {
      return optionalFiniteNumber(source.sampleHeight(x, y));
    }
  } catch {
    return null;
  }
  return null;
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
  terrain = null,
  terrainAvailable = undefined,
  z = null,
  groundSampler = null,
  supportRadiusClient = BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  supportMode = BASE_ONLY_CODE2_SUPPORT_MODE,
  supportState = null,
  fallbackGround = null,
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
  const resolvedTerrain = terrain ?? world?.terrain ?? null;
  const sampledBaseGround = samplePredictionTerrain(
    groundSampler ?? world,
    state.x,
    state.y,
  );
  const support = resolveBaseOnlyCode2Support({
    terrain: resolvedTerrain,
    terrainAvailable: typeof terrainAvailable === 'boolean'
      ? terrainAvailable
      : undefined,
    x: state.x,
    y: state.y,
    z: optionalFiniteNumber(z) ?? optionalFiniteNumber(state.z),
    baseHeight: sampledBaseGround,
    fallbackGround:
      sampledBaseGround
      ?? optionalFiniteNumber(fallbackGround),
    radiusClient: supportRadiusClient,
    mode: supportMode,
    state: supportState,
  });
  state.supportState = support;
  state.supportReturnCode = support.returnCode;
  state.supportApplied = support.usedCode2;
  state.supportBlocker = support.blocker;
  state.supportResidualIds = BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER
    .map((entry) => entry.id);
  state.ground = support.ground;
  state.baseGround = support.baseGround;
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
