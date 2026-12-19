export const TERRAIN_COLLISION_ENCODING = 'terrain-forbidden-rle-v1';
export const TERRAIN_COLLISION_SOURCE = 'server-tinfo-0x80';
export const TERRAIN_MOVEMENT_AUTHORITY_SCHEMA =
  'gayax-terrain-movement-authority-v1';
export const TERRAIN_MOVEMENT_AUTHORITY_SOURCE =
  'server-tinfo-0x80-axis-separated-v1';
export const TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE = Object.freeze({
  terrainCollision: Object.freeze({
    source: TERRAIN_COLLISION_SOURCE,
    encoding: TERRAIN_COLLISION_ENCODING,
    mask: 0x80,
    evidenceLevel: 'A',
  }),
  terrainHeight: Object.freeze({
    source: 'server-zoned-height-bilinear-v1',
    evidenceLevel: 'A',
  }),
  horizontalMovement: Object.freeze({
    strategy: 'axis-separated-x-then-y',
    evidenceLevel: 'A-current-web-contract',
  }),
  verticalLanding: Object.freeze({
    predicate: 'ground > predictedZ',
    evidenceLevel: 'A-original-client-RR-W006F',
  }),
  slopeDiagnostic: Object.freeze({
    source: 'original-client-FUN_00581850-diagnostic-v1',
    appliedToMovement: false,
    headingSemantics: 'B-inferred-not-authoritative',
  }),
  applied: Object.freeze({
    worldBoundsAndObstacles: true,
    terrainForbiddenRle: true,
    axisSeparatedXThenY: true,
    clientPredictionParity: true,
    bilinearTerrainHeight: true,
    strictGroundGreaterThanPredictedZ: true,
  }),
  notApplied: Object.freeze({
    slopeSpeedOrSupport: true,
    auxiliarySurfacesFOrW: true,
    supportReturnCodes: true,
    threeProbeSweepAndSideSlip: true,
    triangleMeshCollision: true,
    staticNifProxy0x85: true,
    originalDynamicBridgeStepWallGoldenTrajectories: true,
  }),
});

export const BASE_ONLY_CODE2_SUPPORT_SCHEMA =
  'gayax-base-only-code2-support-v1';
export const BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA =
  'gayax-base-only-code2-terrain-authority-v1';
export const BASE_ONLY_CODE2_SUPPORT_SOURCE =
  'original-client-FUN_004a41f0-base-only-code2';
export const BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS = '0x004a41f0';
export const BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT = 180;
export const BASE_ONLY_CODE2_SUPPORT_MODE = 1;
export const BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE = 10000;
export const BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RF-W038-R01',
    area: 'auxiliary-surfaces-f-w',
    status: 'open',
    requirement:
      '第一/第二辅助面 f/w 未接入；base-only code 2 不读取辅助表面。',
  }),
  Object.freeze({
    id: 'RF-W038-R02',
    area: 'three-probe-sweep-and-side-slip',
    status: 'open',
    requirement:
      'FUN_004a36e0 三探针水平扫掠、停靠余量与侧滑未接入本切片。',
  }),
  Object.freeze({
    id: 'RF-W038-R03',
    area: 'static-nif-proxy-0x85',
    status: 'open',
    requirement:
      '静态 NIF 0x85 分派过滤、传播时序与运行态实例尚未接入。',
  }),
  Object.freeze({
    id: 'RF-W038-R04',
    area: 'dynamic-bridge-wall-step-golden',
    status: 'open',
    requirement:
      '动态桥面、墙角、台阶与黄金轨迹未接入；不得用经验几何替代。',
  }),
  Object.freeze({
    id: 'RF-W038-R05',
    area: 'swimming-and-water-level',
    status: 'open',
    requirement:
      '返回码 2 不代表水面、涉水或游泳；水位与游泳逻辑保持关闭。',
  }),
]);
export const BASE_ONLY_CODE2_SUPPORT_AUTHORITY = Object.freeze({
  schema: BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
  source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
  functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
  scope: 'base-height-only-return-code-2',
  applied: Object.freeze({
    baseHeightOnly: true,
    returnCode2Only: true,
    otherReturnCodesFailClosed: true,
    terrainUnavailableFailClosed: true,
    invalidInputFailClosed: true,
  }),
  notApplied: Object.freeze({
    auxiliarySurfacesFOrW: true,
    threeProbeSweepAndSideSlip: true,
    staticNifProxy0x85: true,
    dynamicBridgeStepWallGoldenTrajectories: true,
    swimmingOrWaterLevel: true,
  }),
  residualLedger: BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
});

export const ORIGINAL_HORIZONTAL_SWEEP_SOURCE =
  'original-client-FUN_004a36e0-v1';
export const ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS = '0x004a36e0';
export const ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE =
  'original-client-FUN_004a40c0-v1';
export const ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS =
  '0x004a40c0';
export const ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON =
  9.999999974752427e-7;
export const ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE = 1000;
export const ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN = 100;
export const ORIGINAL_HORIZONTAL_SWEEP_START_LIFT = 50;
export const ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE = 0.5;
export const ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE = 20;
export const ORIGINAL_SWEEP_DT_CLAMP = 0.20000000298023224;
export const ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT = false;
export const ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY = Object.freeze({
  source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
  functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
  wrapperSource: ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
  wrapperFunctionAddress:
    ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
  appliedToMovement: false,
  authoritativeBlockingApplied: false,
  queryModel: 'explicit-pure-callbacks',
  evidenceLevel:
    'A-branch-and-constants; B-manager-geometry-semantics; '
    + 'D-dynamic-golden-trajectories',
});

export function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

export function terrainTileIndex(terrain, localX, localY) {
  if (
    !terrain
    || !Number.isFinite(terrain.mapWidth)
    || !Number.isFinite(terrain.mapHeight)
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.mapWidth <= 0
    || terrain.mapHeight <= 0
    || terrain.width <= 0
    || terrain.height <= 0
    || !Number.isFinite(localX)
    || !Number.isFinite(localY)
    || localX < 0
    || localY < 0
    || localX > terrain.mapWidth
    || localY > terrain.mapHeight
  ) {
    return null;
  }
  const x = roundHalfEven((localX * terrain.width) / terrain.mapWidth);
  const y = roundHalfEven((localY * terrain.height) / terrain.mapHeight);
  if (x < 0 || y < 0 || x >= terrain.width || y >= terrain.height) {
    return null;
  }
  return { x, y, offset: y * terrain.width + x };
}

export function encodeTerrainForbiddenRle(terrain, isForbidden) {
  if (
    !terrain
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.width < 1
    || terrain.height < 1
    || !Number.isFinite(terrain.mapWidth)
    || !Number.isFinite(terrain.mapHeight)
    || terrain.mapWidth <= 0
    || terrain.mapHeight <= 0
  ) {
    throw new TypeError('无法为无效地形生成禁止格快照');
  }
  if (typeof isForbidden !== 'function') {
    throw new TypeError('禁止格快照需要 isForbidden 回调');
  }
  const tileCount = terrain.width * terrain.height;
  if (!Number.isSafeInteger(tileCount)) {
    throw new RangeError('地形格数量超出安全整数范围');
  }

  const initialForbidden = Boolean(isForbidden(0, 0));
  let current = initialForbidden;
  let runLength = 1;
  let forbiddenCount = initialForbidden ? 1 : 0;
  const runs = [];
  for (let y = 0; y < terrain.height; y += 1) {
    for (let x = 0; x < terrain.width; x += 1) {
      if (y === 0 && x === 0) continue;
      const forbidden = Boolean(isForbidden(x, y));
      if (forbidden) forbiddenCount += 1;
      if (forbidden === current) {
        runLength += 1;
        continue;
      }
      runs.push(runLength);
      current = forbidden;
      runLength = 1;
    }
  }
  runs.push(runLength);
  return Object.freeze({
    encoding: TERRAIN_COLLISION_ENCODING,
    source: TERRAIN_COLLISION_SOURCE,
    width: terrain.width,
    height: terrain.height,
    mapWidth: terrain.mapWidth,
    mapHeight: terrain.mapHeight,
    initialForbidden,
    forbiddenCount,
    runs: Object.freeze(runs),
  });
}

const collisionIndexCache = new WeakMap();

function collisionIndex(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  if (collisionIndexCache.has(snapshot)) {
    return collisionIndexCache.get(snapshot);
  }
  let index = null;
  try {
    if (
      snapshot.encoding !== TERRAIN_COLLISION_ENCODING
      || snapshot.source !== TERRAIN_COLLISION_SOURCE
      || !Number.isSafeInteger(snapshot.width)
      || !Number.isSafeInteger(snapshot.height)
      || snapshot.width < 1
      || snapshot.height < 1
      || !Number.isFinite(snapshot.mapWidth)
      || !Number.isFinite(snapshot.mapHeight)
      || snapshot.mapWidth <= 0
      || snapshot.mapHeight <= 0
      || typeof snapshot.initialForbidden !== 'boolean'
      || !Number.isSafeInteger(snapshot.forbiddenCount)
      || snapshot.forbiddenCount < 0
      || !Array.isArray(snapshot.runs)
      || snapshot.runs.length === 0
    ) {
      throw new TypeError('terrain collision snapshot metadata is invalid');
    }
    const tileCount = snapshot.width * snapshot.height;
    const ends = new Uint32Array(snapshot.runs.length);
    let total = 0;
    let forbiddenCount = 0;
    let current = snapshot.initialForbidden;
    for (let run = 0; run < snapshot.runs.length; run += 1) {
      const length = snapshot.runs[run];
      if (!Number.isSafeInteger(length) || length < 1) {
        throw new TypeError('terrain collision run length is invalid');
      }
      total += length;
      if (total > tileCount) {
        throw new RangeError('terrain collision runs exceed tile count');
      }
      ends[run] = total;
      if (current) forbiddenCount += length;
      current = !current;
    }
    if (total !== tileCount || forbiddenCount !== snapshot.forbiddenCount) {
      throw new RangeError('terrain collision runs do not match tile count');
    }
    index = {
      ends,
      initialForbidden: snapshot.initialForbidden,
    };
  } catch {
    index = null;
  }
  collisionIndexCache.set(snapshot, index);
  return index;
}

export function isTerrainCollisionSnapshotUsable(snapshot) {
  return collisionIndex(snapshot) !== null;
}

export function isTerrainCollisionForbidden(snapshot, localX, localY) {
  const index = collisionIndex(snapshot);
  if (!index) return false;
  const tile = terrainTileIndex(snapshot, localX, localY);
  if (!tile) return true;
  let low = 0;
  let high = index.ends.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (tile.offset < index.ends[middle]) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  return low % 2 === 0
    ? index.initialForbidden
    : !index.initialForbidden;
}

export function terrainCollisionSnapshotSummary(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  return {
    encoding: snapshot.encoding ?? null,
    source: snapshot.source ?? null,
    width: snapshot.width ?? null,
    height: snapshot.height ?? null,
    mapWidth: snapshot.mapWidth ?? null,
    mapHeight: snapshot.mapHeight ?? null,
    forbiddenCount: snapshot.forbiddenCount ?? null,
    runCount: Array.isArray(snapshot.runs) ? snapshot.runs.length : null,
    usable: isTerrainCollisionSnapshotUsable(snapshot),
  };
}

export function terrainMovementAuthorityCapability(snapshot) {
  const summary = terrainCollisionSnapshotSummary(snapshot);
  return {
    schema: TERRAIN_MOVEMENT_AUTHORITY_SCHEMA,
    source: TERRAIN_MOVEMENT_AUTHORITY_SOURCE,
    ready: summary?.usable === true,
    snapshot: summary,
    applied: { ...TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.applied },
    notApplied: { ...TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.notApplied },
    evidence: TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE,
    evidenceLevel:
      'A-current-web-contract; A-original-client-vertical-predicate; '
      + 'B-original-client-heading-semantics',
  };
}

export function baseOnlyCode2TerrainAuthorityCapability(snapshot = null) {
  const summary = terrainCollisionSnapshotSummary(snapshot);
  return {
    schema: BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
    source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
    ready: summary?.usable === true,
    snapshot: summary,
    scope: BASE_ONLY_CODE2_SUPPORT_AUTHORITY.scope,
    applied: { ...BASE_ONLY_CODE2_SUPPORT_AUTHORITY.applied },
    notApplied: { ...BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied },
    residualLedger: BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  };
}

const ORIGINAL_SWEEP_IDENTITY_MATRIX = Object.freeze([
  1, 0, 0,
  0, 1, 0,
  0, 0, 1,
]);

function sweepNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function sweepError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function sweepFloat(value) {
  return Math.fround(value);
}

function sweepVector(value, label) {
  let x;
  let y;
  let z;
  if (Array.isArray(value)) {
    [x, y, z] = value;
  } else if (value && typeof value === 'object') {
    x = value.x ?? value.dx ?? value.deltaX;
    y = value.y ?? value.dy ?? value.deltaY;
    z = value.z ?? value.dz ?? value.deltaZ;
  }
  const parsed = {
    x: sweepNumber(x),
    y: sweepNumber(y),
    z: sweepNumber(z),
  };
  if (parsed.x === null || parsed.y === null || parsed.z === null) {
    throw sweepError('sweep-input-invalid', `${label} 必须含有限 x/y/z`);
  }
  return {
    x: sweepFloat(parsed.x),
    y: sweepFloat(parsed.y),
    z: sweepFloat(parsed.z),
  };
}

function sweepMatrix(value) {
  const raw = value?.m ?? value?.elements ?? value;
  const values = raw === undefined || raw === null
    ? [...ORIGINAL_SWEEP_IDENTITY_MATRIX]
    : Array.isArray(raw)
      ? raw
      : null;
  if (!values || values.length !== 9) {
    throw sweepError('sweep-input-invalid', 'matrix 必须为 9 个有限数值');
  }
  const matrix = values.map(sweepNumber);
  if (matrix.some((entry) => entry === null)) {
    throw sweepError('sweep-input-invalid', 'matrix 含非有限数值');
  }
  return matrix.map(sweepFloat);
}

function sweepMatrixVector(matrix, vector) {
  return {
    x: sweepFloat(
      matrix[0] * vector.x + matrix[1] * vector.y + matrix[2] * vector.z,
    ),
    y: sweepFloat(
      matrix[3] * vector.x + matrix[4] * vector.y + matrix[5] * vector.z,
    ),
    z: sweepFloat(
      matrix[6] * vector.x + matrix[7] * vector.y + matrix[8] * vector.z,
    ),
  };
}

function sweepAdd(left, right) {
  return {
    x: sweepFloat(left.x + right.x),
    y: sweepFloat(left.y + right.y),
    z: sweepFloat(left.z + right.z),
  };
}

function sweepSubtract(left, right) {
  return {
    x: sweepFloat(left.x - right.x),
    y: sweepFloat(left.y - right.y),
    z: sweepFloat(left.z - right.z),
  };
}

function sweepScale(vector, scale) {
  return {
    x: sweepFloat(vector.x * scale),
    y: sweepFloat(vector.y * scale),
    z: sweepFloat(vector.z * scale),
  };
}

function sweepCopy(vector) {
  return { x: vector.x, y: vector.y, z: vector.z };
}

function sweepNodeAccessor(input) {
  const node = input?.collisionNode;
  if (!node) return null;
  let readWord;
  let writeWord;
  let propertyName = null;
  for (const [readName, writeName] of [
    ['readWord14', 'writeWord14'],
    ['getWord14', 'setWord14'],
    ['readRawFlags', 'writeRawFlags'],
    ['getRawFlags', 'setRawFlags'],
  ]) {
    if (
      typeof node[readName] === 'function'
      && typeof node[writeName] === 'function'
    ) {
      readWord = () => node[readName]();
      writeWord = (word) => node[writeName](word);
      break;
    }
  }
  if (!readWord) {
    for (const candidate of [
      'word14',
      'rawFlags',
      'flags',
      'flagWord',
      'm_flags',
    ]) {
      if (
        Object.prototype.hasOwnProperty.call(node, candidate)
        && Number.isFinite(Number(node[candidate]))
      ) {
        propertyName = candidate;
        readWord = () => node[candidate];
        writeWord = (word) => {
          node[candidate] = word;
        };
        break;
      }
    }
  }
  if (
    !readWord
    && typeof input?.readCollisionNodeFlags === 'function'
    && typeof input?.writeCollisionNodeFlags === 'function'
  ) {
    readWord = () => input.readCollisionNodeFlags(node);
    writeWord = (word) => input.writeCollisionNodeFlags(word, node);
  }
  if (!readWord || !writeWord) {
    throw sweepError(
      'propagate-node-invalid',
      'collisionNode 缺少可读写的 word14/flags 访问器',
    );
  }
  const read = () => {
    const value = Number(readWord());
    if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
      throw sweepError(
        'propagate-node-invalid',
        `collisionNode 原始标志无效：${readWord()}`,
      );
    }
    return value & 0xffff;
  };
  const writeMode = (mode) => {
    const current = read();
    const next = ((Number(mode) * 2) | (current & 0xfff1)) & 0xffff;
    writeWord(next);
    return next;
  };
  return {
    node,
    propertyName,
    read,
    readMode: () => (read() >> 1) & 7,
    writeMode,
  };
}

function sweepUnsupported(reason, details = {}) {
  return {
    supported: false,
    reason,
    source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
    functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
    appliedToAuthoritativeMovement: false,
    authoritativeBlockingApplied: false,
    returnCode: null,
    blocking: null,
    position: null,
    branch: 'unsupported',
    errorMessage: details.errorMessage ?? null,
  };
}

function sweepQueryResult(value, defaultDistance, allowMissingDistance = false) {
  if (value === null || value === undefined || value === false) {
    return {
      hit: false,
      distance: defaultDistance,
      node: null,
      attachment: null,
      raw: value,
    };
  }
  if (value === true) {
    if (!allowMissingDistance) {
      throw sweepError('query-invalid', '命中查询结果必须包含有限 distance');
    }
    return {
      hit: true,
      distance: defaultDistance,
      node: null,
      attachment: null,
      raw: value,
    };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw sweepError('query-invalid', '查询距离必须为有限数值');
    }
    return {
      hit: true,
      distance: sweepFloat(value),
      node: null,
      attachment: null,
      raw: value,
    };
  }
  if (typeof value !== 'object') {
    throw sweepError('query-invalid', '查询结果必须为对象、数值或空值');
  }
  if (
    Object.prototype.hasOwnProperty.call(value, 'distance')
    && !Number.isFinite(Number(value.distance))
  ) {
    throw sweepError('query-invalid', '查询结果 distance 非有限');
  }
  const attachment = value.attachment
    ?? value.contact
    ?? value.attach
    ?? value.object
    ?? null;
  const node = value.node ?? value.hitNode ?? value.object ?? null;
  const hitValue = value.hit ?? value.found;
  const inferredHit = node !== null || attachment !== null;
  const hit = typeof hitValue === 'boolean'
    ? hitValue
    : value.miss === true
      ? false
      : Object.prototype.hasOwnProperty.call(value, 'distance')
        ? true
        : inferredHit;
  let distance = defaultDistance;
  if (hit && Object.prototype.hasOwnProperty.call(value, 'distance')) {
    distance = sweepFloat(Number(value.distance));
    if (!Number.isFinite(distance)) {
      throw sweepError('query-invalid', '命中查询结果缺少有限 distance');
    }
  } else if (hit && !allowMissingDistance) {
    throw sweepError('query-invalid', '命中查询结果缺少有限 distance');
  }
  return {
    hit,
    distance,
    node,
    attachment,
    raw: value,
  };
}

function sweepInvokeProbe(
  callback,
  context,
  root,
  events,
) {
  const called = typeof callback === 'function';
  events.push(`${context.probe}:${root}`);
  const raw = called ? callback(context) : null;
  return {
    called,
    ...sweepQueryResult(
      raw,
      ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
      false,
    ),
  };
}

function sweepInvokeGuard(callback, context, events) {
  const called = typeof callback === 'function';
  events.push('guard:primary');
  const raw = called ? callback(context) : null;
  return {
    called,
    ...sweepQueryResult(
      raw,
      ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
      true,
    ),
  };
}

function sweepPreflightAction(value) {
  if (value === null || value === undefined || value === false) {
    return 'continue';
  }
  if (value === true) return 'blocked';
  if (typeof value !== 'object') {
    throw sweepError('query-invalid', 'preflight 返回值无效');
  }
  if (value.skip === true || value.disabled === true) return 'skip';
  if (value.blocked === true || value.returnCode === 1) return 'blocked';
  if (value.returnCode === 0) return 'skip';
  if (value.blocked === false) return 'continue';
  throw sweepError('query-invalid', 'preflight 返回值无法识别');
}

export function clampOriginalSweepDelta(value) {
  const delta = sweepNumber(value);
  if (delta === null) return null;
  return delta > ORIGINAL_SWEEP_DT_CLAMP
    ? ORIGINAL_SWEEP_DT_CLAMP
    : delta;
}

function sweepProbeGeometry(centerStart, unit, sampleLength, probeOffset) {
  const horizontal = sweepScale(unit, sampleLength);
  const displacement = {
    x: horizontal.x,
    y: horizontal.y,
    z: sweepFloat(horizontal.z + sampleLength),
  };
  const centerEnd = sweepAdd(centerStart, displacement);
  const minusStart = sweepSubtract(centerStart, probeOffset);
  const plusStart = sweepAdd(centerStart, probeOffset);
  return {
    displacement,
    center: {
      key: 'center',
      index: 0,
      start: centerStart,
      end: centerEnd,
      delta: displacement,
    },
    minus: {
      key: 'minus',
      index: 1,
      start: minusStart,
      end: sweepAdd(minusStart, displacement),
      delta: displacement,
    },
    plus: {
      key: 'plus',
      index: 2,
      start: plusStart,
      end: sweepAdd(plusStart, displacement),
      delta: displacement,
    },
  };
}

export function resolveOriginalHorizontalSweep(input = {}) {
  let position;
  let rawDelta;
  let matrix;
  let probeScale;
  let dt;
  try {
    if (!input || typeof input !== 'object') {
      throw sweepError('sweep-input-invalid', '扫掠输入必须为对象');
    }
    position = sweepVector(
      input.position ?? {
        x: input.x,
        y: input.y,
        z: input.z,
      },
      'position',
    );
    rawDelta = sweepVector(
      input.delta ?? {
        x: input.dx,
        y: input.dy,
        z: input.dz,
      },
      'delta',
    );
    const parsedProbeScale = sweepNumber(
      input.probeScale
      ?? input.manager30
      ?? input.probeRadius
      ?? 0,
    );
    if (parsedProbeScale === null) {
      throw sweepError('sweep-input-invalid', 'probeScale 非有限');
    }
    probeScale = sweepFloat(parsedProbeScale);
    const parsedDt = sweepNumber(input.dt ?? 0);
    if (parsedDt === null) {
      throw sweepError('sweep-input-invalid', 'dt 非有限');
    }
    dt = sweepFloat(parsedDt);
    matrix = sweepMatrix(input.matrix ?? input.M);
  } catch (error) {
    return sweepUnsupported(
      error?.code === 'sweep-input-invalid'
        ? 'sweep-input-invalid'
        : 'sweep-input-invalid',
      { errorMessage: error?.message ?? String(error) },
    );
  }

  let accessor = null;
  let propagate = {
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
  let toggled = false;
  let outcome;
  try {
    if (input.collisionNode) {
      accessor = sweepNodeAccessor(input);
      const initialWord14 = accessor.read();
      const savedMode = (initialWord14 >> 1) & 7;
      propagate = {
        nodePresent: true,
        savedMode,
        setMode: 4,
        initialWord14,
        intermediateWord14: null,
        restoredWord14: null,
        restoredMode: null,
        restored: false,
        events: [{ type: 'read', word14: initialWord14, mode: savedMode }],
      };
      toggled = true;
      propagate.intermediateWord14 = accessor.writeMode(4);
      propagate.events.push({
        type: 'set',
        mode: 4,
        word14: propagate.intermediateWord14,
      });
    }

    if (rawDelta.x === 0 && rawDelta.y === 0) {
      outcome = {
        supported: true,
        reason: null,
        source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
        functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
        appliedToAuthoritativeMovement: false,
        authoritativeBlockingApplied: false,
        returnCode: 0,
        blocking: false,
        earlyReturn: true,
        branch: 'early-zero',
        inputPosition: sweepCopy(position),
        position: sweepCopy(position),
        delta: sweepCopy(rawDelta),
        appliedDelta: { x: 0, y: 0, z: 0 },
        matrix,
        probeScale,
        dt,
        unit: null,
        transformedDirection: null,
        length: 0,
        sampleLength: null,
        probeOffset: null,
        probes: null,
        minDist: null,
        minProbe: null,
        side: null,
        guard: null,
        preflight: null,
        queryOrder: [],
      };
    } else {
      const squaredLength = (
        rawDelta.x * rawDelta.x
        + rawDelta.y * rawDelta.y
        + rawDelta.z * rawDelta.z
      );
      const exactLength = Math.sqrt(squaredLength);
      const cleared = exactLength <= ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON;
      const length = cleared ? 0 : sweepFloat(exactLength);
      const unit = cleared
        ? { x: 0, y: 0, z: 0 }
        : {
          x: sweepFloat(rawDelta.x / exactLength),
          y: sweepFloat(rawDelta.y / exactLength),
          z: sweepFloat(rawDelta.z / exactLength),
        };
      const sampleLength = exactLength < ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN
        ? ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN
        : sweepFloat(exactLength);
      const transformedDirection = sweepMatrixVector(matrix, unit);
      const transformedProbeRadius = sweepScale(
        transformedDirection,
        probeScale,
      );
      const probeOffset = sweepScale(
        transformedProbeRadius,
        ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
      );
      const centerStart = {
        x: position.x,
        y: position.y,
        z: sweepFloat(position.z + ORIGINAL_HORIZONTAL_SWEEP_START_LIFT),
      };
      const geometry = sweepProbeGeometry(
        centerStart,
        unit,
        sampleLength,
        probeOffset,
      );
      const queryOrder = [];
      const probeContext = (probe, root, extra = {}) => ({
        stage: 'probe',
        source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
        functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
        root,
        probe: probe.key,
        index: probe.index,
        start: sweepCopy(probe.start),
        end: sweepCopy(probe.end),
        delta: sweepCopy(probe.delta),
        position: sweepCopy(position),
        inputDelta: sweepCopy(rawDelta),
        unit: sweepCopy(unit),
        length,
        sampleLength,
        matrix: [...matrix],
        transformedDirection: sweepCopy(transformedDirection),
        probeScale,
        probeOffset: sweepCopy(probeOffset),
        ...extra,
      });

      if (
        typeof input.queryPreflight === 'function'
        || typeof input.preflight === 'function'
      ) {
        const callback = initialValueFunction(input.queryPreflight, input.preflight);
        queryOrder.push('preflight');
        const raw = callback({
          stage: 'preflight',
          source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
          functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
          position: sweepCopy(position),
          inputDelta: sweepCopy(rawDelta),
          start: sweepCopy(geometry.center.start),
          end: sweepCopy(geometry.center.end),
          delta: sweepCopy(geometry.displacement),
          unit: sweepCopy(unit),
          length,
          sampleLength,
          matrix: [...matrix],
          transformedDirection: sweepCopy(transformedDirection),
          probeScale,
          probeOffset: sweepCopy(probeOffset),
          probes: {
            center: {
              start: sweepCopy(geometry.center.start),
              end: sweepCopy(geometry.center.end),
            },
            minus: {
              start: sweepCopy(geometry.minus.start),
              end: sweepCopy(geometry.minus.end),
            },
            plus: {
              start: sweepCopy(geometry.plus.start),
              end: sweepCopy(geometry.plus.end),
            },
          },
          rawDelta: sweepCopy(rawDelta),
          dt,
        });
        const action = sweepPreflightAction(raw);
        if (action !== 'continue') {
          outcome = {
            supported: true,
            reason: null,
            source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
            functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
            appliedToAuthoritativeMovement: false,
            authoritativeBlockingApplied: false,
            returnCode: action === 'blocked' ? 1 : 0,
            blocking: action === 'blocked',
            earlyReturn: false,
            branch: action === 'blocked'
              ? 'preflight-blocked'
              : 'preflight-skip',
            inputPosition: sweepCopy(position),
            position: sweepCopy(position),
            delta: sweepCopy(rawDelta),
            appliedDelta: { x: 0, y: 0, z: 0 },
            matrix: [...matrix],
            probeScale,
            dt,
            unit: sweepCopy(unit),
            transformedDirection: sweepCopy(transformedDirection),
            length,
            sampleLength,
            probeOffset: sweepCopy(probeOffset),
            probes: {
              center: {
                start: sweepCopy(geometry.center.start),
                end: sweepCopy(geometry.center.end),
              },
              minus: {
                start: sweepCopy(geometry.minus.start),
                end: sweepCopy(geometry.minus.end),
              },
              plus: {
                start: sweepCopy(geometry.plus.start),
                end: sweepCopy(geometry.plus.end),
              },
            },
            minDist: null,
            minProbe: null,
            side: null,
            guard: null,
            preflight: {
              called: true,
              action,
              raw,
            },
            queryOrder,
          };
        }
      }

      if (!outcome) {
        const primaryCallback = input.queryPrimary ?? input.primary;
        const secondaryCallback = input.querySecondary ?? input.secondary;
        const probeResults = {};
        let minDist = ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE;
        let minProbe = 'center';
        for (const key of ['center', 'minus', 'plus']) {
          const probe = geometry[key];
          const primary = sweepInvokeProbe(
            typeof primaryCallback === 'function' ? primaryCallback : null,
            probeContext(probe, 'primary'),
            'primary',
            queryOrder,
          );
          const secondary = sweepInvokeProbe(
            typeof secondaryCallback === 'function' ? secondaryCallback : null,
            probeContext(probe, 'secondary'),
            'secondary',
            queryOrder,
          );
          let distance = ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE;
          if (primary.hit) {
            distance = primary.distance;
          }
          if (secondary.hit && secondary.distance < distance) {
            distance = secondary.distance;
          }
          probeResults[key] = {
            key,
            index: probe.index,
            start: sweepCopy(probe.start),
            end: sweepCopy(probe.end),
            delta: sweepCopy(probe.delta),
            primary,
            secondary,
            distance,
          };
          if (
            probe.index === 0
            || distance < minDist
          ) {
            if (probe.index === 0) {
              minDist = distance;
              minProbe = key;
            } else if (distance < minDist) {
              minDist = distance;
              minProbe = key;
            }
          }
        }

        let appliedPosition = sweepCopy(position);
        let appliedDelta = { x: 0, y: 0, z: 0 };
        let side = null;
        let guard = null;
        let branch;
        let returnCode;
        if (minDist > sampleLength) {
          appliedPosition = sweepAdd(position, rawDelta);
          appliedDelta = sweepCopy(rawDelta);
          returnCode = 0;
          branch = 'full-displacement';
        } else if (minDist > ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN) {
          const stopDistance = sweepFloat(
            minDist - ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN,
          );
          const step = sweepScale(unit, stopDistance);
          appliedPosition = sweepAdd(position, step);
          appliedDelta = step;
          returnCode = 1;
          branch = 'stop';
        } else {
          returnCode = 1;
          const minusDistance = probeResults.minus.distance;
          const plusDistance = probeResults.plus.distance;
          if (
            minusDistance <= minDist
            && plusDistance <= minDist
          ) {
            branch = 'side-tie-no-move';
            side = {
              side: null,
              stepVec: { x: 0, y: 0, z: 0 },
              minusDistance,
              plusDistance,
              tie: true,
            };
          } else {
            const sideDirection = minusDistance <= minDist ? 'plus' : 'minus';
            const transformedTwenty = sweepScale(
              transformedDirection,
              ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE,
            );
            const stepVec = sweepScale(transformedTwenty, dt);
            const candidateStart = sideDirection === 'plus'
              ? sweepAdd(centerStart, stepVec)
              : sweepSubtract(centerStart, stepVec);
            const verticalStep = sweepFloat(
              ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE * dt,
            );
            const guardEnd = {
              x: candidateStart.x,
              y: candidateStart.y,
              z: sweepFloat(candidateStart.z + verticalStep),
            };
            const guardDelta = sweepSubtract(guardEnd, centerStart);
            const guardCallback = typeof input.queryGuard === 'function'
              ? input.queryGuard
              : typeof primaryCallback === 'function'
                ? primaryCallback
                : null;
            const guardContext = {
              ...probeContext(geometry.center, 'primary'),
              stage: 'guard',
              probe: 'center',
              candidate: sideDirection,
              side: sideDirection,
              start: sweepCopy(centerStart),
              end: sweepCopy(guardEnd),
              delta: sweepCopy(guardDelta),
              candidateStart: sweepCopy(candidateStart),
              stepVec: sweepCopy(stepVec),
              verticalStep,
              minDist,
              minusDistance,
              plusDistance,
            };
            const guardResult = sweepInvokeGuard(
              guardCallback,
              guardContext,
              queryOrder,
            );
            if (guardResult.hit) {
              branch = 'side-slip-guard-hit';
            } else {
              appliedPosition = sideDirection === 'plus'
                ? sweepAdd(position, stepVec)
                : sweepSubtract(position, stepVec);
              appliedDelta = sideDirection === 'plus'
                ? sweepCopy(stepVec)
                : sweepScale(stepVec, -1);
              branch = 'side-slip';
            }
            side = {
              side: sideDirection,
              stepVec,
              candidateStart,
              minusDistance,
              plusDistance,
              tie: false,
            };
            guard = {
              called: guardResult.called,
              hit: guardResult.hit,
              distance: guardResult.distance,
              node: guardResult.node,
              attachment: guardResult.attachment,
              raw: guardResult.raw,
              start: sweepCopy(centerStart),
              end: sweepCopy(guardEnd),
              delta: sweepCopy(guardDelta),
              candidateStart: sweepCopy(candidateStart),
            };
          }
        }

        outcome = {
          supported: true,
          reason: null,
          source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
          functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
          appliedToAuthoritativeMovement: false,
          authoritativeBlockingApplied: false,
          returnCode,
          blocking: returnCode !== 0,
          earlyReturn: false,
          branch,
          inputPosition: sweepCopy(position),
          position: sweepCopy(appliedPosition),
          delta: sweepCopy(rawDelta),
          appliedDelta,
          matrix: [...matrix],
          probeScale,
          dt,
          unit: sweepCopy(unit),
          transformedDirection: sweepCopy(transformedDirection),
          length,
          sampleLength,
          probeOffset: sweepCopy(probeOffset),
          probes: probeResults,
          minDist,
          minProbe,
          side,
          guard,
          preflight: null,
          queryOrder,
        };
      }
    }
  } catch (error) {
    const reason = [
      'query-invalid',
      'query-error',
      'sweep-input-invalid',
      'propagate-node-invalid',
    ].includes(error?.code)
      ? error.code
      : 'query-error';
    outcome = sweepUnsupported(reason, {
      errorMessage: error?.message ?? String(error),
    });
  } finally {
    if (accessor && toggled) {
      try {
        const restoredWord14 = accessor.writeMode(propagate.savedMode);
        propagate.restoredWord14 = restoredWord14;
        propagate.restoredMode = accessor.readMode();
        propagate.restored = propagate.restoredMode === propagate.savedMode;
        propagate.events.push({
          type: 'restore',
          mode: propagate.savedMode,
          word14: restoredWord14,
        });
      } catch (error) {
        propagate.restored = false;
        propagate.errorMessage = error?.message ?? String(error);
        if (outcome?.supported) {
          outcome = sweepUnsupported('propagate-restore-failed', {
            errorMessage: propagate.errorMessage,
          });
        }
      }
    }
  }
  if (outcome) outcome.propagate = propagate;
  return outcome;
}

function initialValueFunction(...callbacks) {
  for (const callback of callbacks) {
    if (typeof callback === 'function') return callback;
  }
  return null;
}

export function resolveOriginalHorizontalCollision(input = {}) {
  const sweep = resolveOriginalHorizontalSweep(input);
  if (!sweep.supported) return sweep;
  return {
    ...sweep,
    wrapperSource: ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
    wrapperFunctionAddress:
      ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
    wrapperReturnCode: sweep.returnCode,
    booleanReturn: sweep.returnCode !== 0,
    blocking: sweep.returnCode !== 0,
  };
}
