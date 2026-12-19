import {
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
} from './terrain-format.js';
import {
  getTerrainHeights,
  isTerrainForbidden,
} from './terrain.js';
import {
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY,
  BASE_ONLY_CODE2_SUPPORT_MODE,
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  BASE_ONLY_CODE2_SUPPORT_SOURCE,
} from '../public/terrain-collision.js';
import {
  applyBaseOnlyCode2SupportGate,
} from '../public/predicted-movement.js';

export const AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE =
  'server-zoned-height-bilinear-v1';

export const AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE = Object.freeze({
  binary: 'zoned',
  binarySha256:
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  functionName: 'get_zPos_on_map_position',
  functionAddress: '0x80fa7e8',
  interpolation: 'bilinear',
  heightBase: TERRAIN_HEIGHT_BASE,
  heightScale: TERRAIN_HEIGHT_SCALE,
  fileRowOrder: 'descending-y',
  runtimeRowOrder: 'ascending-y',
  evidenceLevel: 'A',
});

export const ORIGINAL_TERRAIN_SLOPE_SOURCE =
  'original-client-FUN_00581850-diagnostic-v1';
export const ORIGINAL_TERRAIN_SLOPE_PROBE_STEP = 0.10000000149011612;
export const ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE = 0.06400000303983688;
export const ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET = 1.5707600116729736;
export const ORIGINAL_TERRAIN_SLOPE_EVIDENCE = Object.freeze({
  binary: 'gayax.bin',
  binarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  functionName: 'FUN_00581850',
  functionAddress: '0x581850',
  probeStep: ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  probeStepFloat32Hex: 'cdcccc3d',
  slopeAtanScale: ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
  slopeAtanScaleFloat32Hex: '6f12833d',
  orthogonalOffset: ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
  orthogonalOffsetFloat32Hex: 'aa0ec93f',
  heightBase: TERRAIN_HEIGHT_BASE,
  coordinateBias: 10000,
  probeMode: 'same-base-cell-bilinear-extrapolation',
  headingSemantics: 'B-inferred-not-authoritative',
  callerFunction: 'FUN_0057cc70',
  callerObservedHeadings: Object.freeze([0, 0]),
  evidenceLevel: 'A-formula-and-constants; B-heading-business-semantics',
  appliedToMovement: false,
});

export const ORIGINAL_SUPPORT_STATE_SOURCE =
  'original-client-FUN_004a41f0-v1';
export const ORIGINAL_SUPPORT_FUNCTION_ADDRESS = '0x004a41f0';
export const ORIGINAL_SUPPORT_SENTINEL = -10000;
export const ORIGINAL_SUPPORT_SENTINEL_LIFT = 200;
export const ORIGINAL_SUPPORT_QUERY_START_DROP = 5000;
export const ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT = 500;
export const ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE = 10000;
export const ORIGINAL_SUPPORT_LOCAL44_PADDING = 100;
export const ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const ORIGINAL_SUPPORT_MODE2_FACTOR = 0.6499999761581421;
export const ORIGINAL_SUPPORT_DEFAULT_FACTOR = 0.800000011920929;
export const ORIGINAL_SUPPORT_FACTORS = Object.freeze({
  half: 0.5,
  mode2: ORIGINAL_SUPPORT_MODE2_FACTOR,
  default: ORIGINAL_SUPPORT_DEFAULT_FACTOR,
});
export const ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS = Object.freeze({
  0: 'no-supported-candidate',
  1: 'second-auxiliary-surface-fallback',
  2: 'terrain-base-height',
  3: 'collision-support',
  4: 'first-auxiliary-surface-support',
  5: 'secondary-collision-attachment',
});
export const ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT = false;
export const ORIGINAL_SUPPORT_STATE_CAPABILITY = Object.freeze({
  source: ORIGINAL_SUPPORT_STATE_SOURCE,
  functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
  appliedToMovement: false,
  auxiliarySurfaceSemantics: 'first-and-second-auxiliary-surfaces-only',
  staticNifProxy0x85Consumed: false,
  triangleMeshCollisionApplied: false,
  dynamicTrajectoryGoldenParityClaimed: false,
  queryModel: 'explicit-pure-callbacks',
  evidenceLevel:
    'A-branch-and-constants; B-business-field-names; D-dynamic-golden-trajectories',
});
export const BASE_ONLY_CODE2_SUPPORT_APPLIED_TO_MOVEMENT = true;
export const BASE_ONLY_CODE2_SUPPORT_CAPABILITY = Object.freeze({
  ...BASE_ONLY_CODE2_SUPPORT_AUTHORITY,
  source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
  appliedToMovement: true,
  historicalW035FlagRetained: true,
});

const samplerCache = new WeakMap();

function normalizedTerrainMetadata(terrain) {
  if (
    !terrain
    || !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.width < 1
    || terrain.height < 1
    || !Number.isFinite(Number(terrain.mapWidth))
    || !Number.isFinite(Number(terrain.mapHeight))
    || Number(terrain.mapWidth) <= 0
    || Number(terrain.mapHeight) <= 0
  ) {
    return null;
  }
  return {
    zoneId: terrain.id === undefined || terrain.id === null
      ? null
      : String(terrain.id),
    width: terrain.width,
    height: terrain.height,
    rawWidth: terrain.width + 1,
    rawHeight: terrain.height + 1,
    mapWidth: Number(terrain.mapWidth),
    mapHeight: Number(terrain.mapHeight),
    vertexSpacingX: Number(terrain.mapWidth) / terrain.width,
    vertexSpacingY: Number(terrain.mapHeight) / terrain.height,
  };
}

export function terrainHeightCapability(terrain) {
  const metadata = normalizedTerrainMetadata(terrain);
  if (!metadata) {
    return {
      supported: false,
      reason: 'terrain-metadata-invalid',
      source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
      evidence: AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE,
    };
  }
  const expectedSamples = metadata.rawWidth * metadata.rawHeight;
  const declaredSamples = Number(terrain.heightStats?.samples);
  const sampleCountMatches = !Number.isFinite(declaredSamples)
    || declaredSamples === expectedSamples;
  const supportsRegisteredSource = terrain.source === 'server-zoned'
    && typeof terrain.heightFile === 'string'
    && terrain.heightFile.length > 0
    && sampleCountMatches;
  return {
    supported: true,
    registered: supportsRegisteredSource,
    zoneId: metadata.zoneId,
    bounds: {
      minX: 0,
      minY: 0,
      maxX: metadata.mapWidth,
      maxY: metadata.mapHeight,
    },
    grid: {
      tilesWidth: metadata.width,
      tilesHeight: metadata.height,
      verticesWidth: metadata.rawWidth,
      verticesHeight: metadata.rawHeight,
      vertexSpacingX: metadata.vertexSpacingX,
      vertexSpacingY: metadata.vertexSpacingY,
      expectedSamples,
    },
    source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
    evidence: AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE,
    evidenceLevel: supportsRegisteredSource ? 'A' : 'B',
  };
}

function validateHeights(metadata, heights) {
  const expectedSamples = metadata.rawWidth * metadata.rawHeight;
  if (!heights || typeof heights.length !== 'number') {
    throw new TypeError('地形高度采样网格缺失');
  }
  if (heights.length !== expectedSamples) {
    throw new RangeError(
      `地形高度采样网格长度不符：${heights.length}，应为 ${expectedSamples}`,
    );
  }
}

export function createTerrainHeightSampler(
  terrain,
  { heights = null, heightLoader = getTerrainHeights } = {},
) {
  const metadata = normalizedTerrainMetadata(terrain);
  if (!metadata) {
    throw new TypeError('无法为无效地形创建权威高度采样器');
  }
  const resolvedHeights = heights ?? heightLoader(terrain);
  validateHeights(metadata, resolvedHeights);

  function sample(x, y) {
    const worldX = Number(x);
    const worldY = Number(y);
    if (
      !Number.isFinite(worldX)
      || !Number.isFinite(worldY)
      || worldX < 0
      || worldY < 0
      || worldX > metadata.mapWidth
      || worldY > metadata.mapHeight
    ) {
      return null;
    }

    const gridX = Math.min(
      metadata.width,
      Math.max(0, worldX / metadata.vertexSpacingX),
    );
    const gridY = Math.min(
      metadata.height,
      Math.max(0, worldY / metadata.vertexSpacingY),
    );
    const left = Math.min(metadata.width - 1, Math.floor(gridX));
    const top = Math.min(metadata.height - 1, Math.floor(gridY));
    const right = left + 1;
    const bottom = top + 1;
    const fractionX = Math.max(0, Math.min(1, gridX - left));
    const fractionY = Math.max(0, Math.min(1, gridY - top));
    const at = (column, row) => (
      resolvedHeights[row * metadata.rawWidth + column]
    );
    const topLeft = at(left, top);
    const topRight = at(right, top);
    const bottomLeft = at(left, bottom);
    const bottomRight = at(right, bottom);
    const upper = topLeft + (topRight - topLeft) * fractionX;
    const lower = bottomLeft + (bottomRight - bottomLeft) * fractionX;
    const raw = upper + (lower - upper) * fractionY;
    return {
      z: (raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
      raw,
      zoneId: metadata.zoneId,
      x: worldX,
      y: worldY,
      gridX,
      gridY,
      cellX: left,
      cellY: top,
      fractionX,
      fractionY,
      source: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
      evidenceLevel: terrain.source === 'server-zoned' ? 'A' : 'B',
    };
  }

  function sampleHeadingSlope(x, y, heading) {
    const resolvedHeading = Number(heading);
    if (!Number.isFinite(resolvedHeading)) return null;
    const base = sample(x, y);
    if (!base) return null;
    const probeRawAt = (probe) => {
      const at = (column, row) => (
        resolvedHeights[row * metadata.rawWidth + column]
      );
      const topLeft = at(base.cellX, base.cellY);
      const topRight = at(base.cellX + 1, base.cellY);
      const bottomLeft = at(base.cellX, base.cellY + 1);
      const bottomRight = at(base.cellX + 1, base.cellY + 1);
      const upper = topLeft
        + (topRight - topLeft) * probe.xFraction;
      const lower = bottomLeft
        + (bottomRight - bottomLeft) * probe.xFraction;
      return upper + (lower - upper) * probe.yFraction;
    };
    const evaluateProbe = (probeHeading) => {
      const sin = Math.sin(probeHeading);
      const cos = Math.cos(probeHeading);
      const xOffset = sin * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
      const yOffset = cos * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
      const probeX = base.x + xOffset * metadata.vertexSpacingX;
      const probeY = base.y + yOffset * metadata.vertexSpacingY;
      if (!inBounds(probeX, probeY)) return null;
      const probe = {
        heading: probeHeading,
        x: probeX,
        y: probeY,
        xFraction: base.fractionX + xOffset,
        yFraction: base.fractionY + yOffset,
      };
      probe.raw = probeRawAt(probe);
      probe.z = (probe.raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
      probe.slope = Math.atan(
        (base.raw - probe.raw) * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
      );
      return probe;
    };
    const forward = evaluateProbe(resolvedHeading);
    const orthogonal = evaluateProbe(
      resolvedHeading - ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
    );
    if (!forward || !orthogonal) return null;
    return {
      x: base.x,
      y: base.y,
      heading: resolvedHeading,
      base,
      forward,
      orthogonal,
      probeMode: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.probeMode,
      source: ORIGINAL_TERRAIN_SLOPE_SOURCE,
      evidence: ORIGINAL_TERRAIN_SLOPE_EVIDENCE,
      evidenceLevel: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.evidenceLevel,
      headingSemantics: ORIGINAL_TERRAIN_SLOPE_EVIDENCE.headingSemantics,
      appliedToMovement: false,
    };
  }

  function inBounds(x, y) {
    const worldX = Number(x);
    const worldY = Number(y);
    return Number.isFinite(worldX)
      && Number.isFinite(worldY)
      && worldX >= 0
      && worldY >= 0
      && worldX <= metadata.mapWidth
      && worldY <= metadata.mapHeight;
  }

  return {
    terrain,
    metadata,
    sample,
    sampleHeadingSlope,
    elevation(x, y) {
      return sample(x, y)?.z ?? null;
    },
    inBounds,
  };
}

export function getTerrainHeightSampler(terrain) {
  if (!terrain || typeof terrain !== 'object') {
    return null;
  }
  let sampler = samplerCache.get(terrain);
  if (!sampler) {
    sampler = createTerrainHeightSampler(terrain);
    samplerCache.set(terrain, sampler);
  }
  return sampler;
}

export function sampleAuthoritativeTerrainHeight(
  worldOrTerrain,
  x,
  y,
  { fallback = 0, sampledAt = null } = {},
) {
  const terrain = worldOrTerrain?.terrain ?? worldOrTerrain;
  const capability = terrainHeightCapability(terrain);
  const normalizedFallback = Number.isFinite(Number(fallback))
    ? Number(fallback)
    : 0;
  if (!capability.supported) {
    return {
      available: false,
      fallbackUsed: true,
      z: normalizedFallback,
      reason: capability.reason,
      source: capability.source,
      zoneId: null,
      sampledAt,
    };
  }
  const sampler = getTerrainHeightSampler(terrain);
  const sample = sampler.sample(x, y);
  if (!sample) {
    return {
      available: false,
      fallbackUsed: true,
      z: normalizedFallback,
      reason: 'out-of-bounds',
      source: capability.source,
      zoneId: capability.zoneId,
      sampledAt,
    };
  }
  return {
    available: true,
    fallbackUsed: false,
    z: sample.z,
    raw: sample.raw,
    reason: null,
    source: sample.source,
    evidenceLevel: sample.evidenceLevel,
    zoneId: sample.zoneId,
    x: sample.x,
    y: sample.y,
    gridX: sample.gridX,
    gridY: sample.gridY,
    cellX: sample.cellX,
    cellY: sample.cellY,
    fractionX: sample.fractionX,
    fractionY: sample.fractionY,
    sampledAt,
  };
}

export function sampleAuthoritativeGroundElevation(
  worldOrTerrain,
  x,
  y,
  options = {},
) {
  return sampleAuthoritativeTerrainHeight(worldOrTerrain, x, y, options).z;
}

function supportFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function supportError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function supportUnsupported(reason, details = {}) {
  return {
    supported: false,
    reason,
    source: ORIGINAL_SUPPORT_STATE_SOURCE,
    functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
    appliedToMovement: false,
    returnCode: null,
    supportHeight: null,
    baseHeight: details.baseHeight ?? null,
    referenceZ: details.referenceZ ?? null,
    referenceZOriginal: details.referenceZOriginal ?? null,
    referenceZLift: details.referenceZLift ?? null,
    errorMessage: details.errorMessage ?? null,
  };
}

function supportReadBoolean(input, keys, fallback) {
  for (const key of keys) {
    const value = input?.[key];
    if (typeof value === 'function') {
      return Boolean(value());
    }
    if (value !== undefined && value !== null) {
      return Boolean(value);
    }
  }
  return fallback;
}

function supportNodeAccessor(input) {
  const node = input?.collisionNode;
  if (!node) return null;
  let readWord;
  let writeWord;
  let propertyName = null;
  const callbackPairs = [
    ['readWord14', 'writeWord14'],
    ['getWord14', 'setWord14'],
    ['readRawFlags', 'writeRawFlags'],
    ['getRawFlags', 'setRawFlags'],
  ];
  for (const [readName, writeName] of callbackPairs) {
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
    throw supportError(
      'propagate-node-invalid',
      'collisionNode 缺少可读写的 word14/flags 访问器',
    );
  }
  const read = () => {
    const value = Number(readWord());
    if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
      throw supportError(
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

function supportQueryResult(value, defaultDistance) {
  if (value === null || value === undefined || value === false) {
    return {
      hit: false,
      distance: defaultDistance,
      node: null,
      attachment: null,
      raw: value,
    };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw supportError('query-invalid', '查询距离必须为有限数值');
    }
    return {
      hit: true,
      distance: value,
      node: null,
      attachment: null,
      raw: value,
    };
  }
  if (typeof value !== 'object') {
    throw supportError('query-invalid', '查询结果必须为对象、数值或空值');
  }
  if (
    Object.prototype.hasOwnProperty.call(value, 'distance')
    && !Number.isFinite(Number(value.distance))
  ) {
    throw supportError('query-invalid', '查询结果 distance 非有限');
  }
  const hitValue = value.hit ?? value.found;
  const attachment = value.attachment
    ?? value.contact
    ?? value.attach
    ?? value.object
    ?? null;
  const node = value.node ?? value.hitNode ?? value.object ?? null;
  const inferredHit = node !== null || attachment !== null;
  const hit = typeof hitValue === 'boolean'
    ? hitValue
    : value.miss === true
      ? false
      : Object.prototype.hasOwnProperty.call(value, 'distance')
        ? true
        : inferredHit;
  const distance = hit ? Number(value.distance) : defaultDistance;
  if (!Number.isFinite(distance)) {
    throw supportError('query-invalid', '命中查询结果缺少有限 distance');
  }
  return {
    hit,
    distance,
    node,
    attachment,
    raw: value,
  };
}

function supportInvokeQuery(callback, context, defaultDistance) {
  if (typeof callback !== 'function') {
    return {
      ...supportQueryResult(null, defaultDistance),
      called: false,
    };
  }
  const raw = callback(context);
  return {
    ...supportQueryResult(raw, defaultDistance),
    called: true,
  };
}

function supportReadAuxiliaryValue(callback, directValue) {
  const raw = typeof callback === 'function' ? callback() : directValue;
  if (raw === null || raw === undefined) return ORIGINAL_SUPPORT_SENTINEL;
  const candidate = typeof raw === 'object' && raw !== null
    ? raw.height ?? raw.value
    : raw;
  const number = supportFiniteNumber(candidate);
  if (number === null) {
    throw supportError('auxiliary-invalid', '辅助表面高度必须为有限数值');
  }
  return number;
}

export function resolveOriginalSupportState(input = {}) {
  if (!input || typeof input !== 'object') {
    return supportUnsupported('support-input-invalid');
  }
  const x = input.x ?? input.coord?.x ?? 0;
  const y = input.y ?? input.coord?.y ?? 0;
  const zInput = input.z ?? input.coord?.z;
  const z = supportFiniteNumber(zInput);
  const xNumber = supportFiniteNumber(x);
  const yNumber = supportFiniteNumber(y);
  const radius = supportFiniteNumber(input.radius ?? input.R);
  const modeInput = input.mode === undefined ? 1 : input.mode;
  const mode = supportFiniteNumber(modeInput);
  const baseHeight = supportFiniteNumber(input.baseHeight);
  if (xNumber === null || yNumber === null || z === null) {
    return supportUnsupported('support-input-invalid');
  }
  if (radius === null || radius < 0 || mode === null) {
    return supportUnsupported('support-input-invalid');
  }
  if (baseHeight === null) {
    return supportUnsupported('base-height-invalid');
  }

  const referenceZOriginal = z + radius;
  const baseDelta = referenceZOriginal - baseHeight;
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
      accessor = supportNodeAccessor(input);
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
      const intermediateWord14 = accessor.writeMode(4);
      propagate.intermediateWord14 = intermediateWord14;
      propagate.events.push({
        type: 'set',
        mode: 4,
        word14: intermediateWord14,
      });
    }

    const spatialQueryEnabled = supportReadBoolean(
      input,
      ['spatialQueryEnabled', 'spatialQueryMode', 'flag586370'],
      typeof input.querySpatial === 'function',
    );
    const collisionLayerEnabled = supportReadBoolean(
      input,
      ['collisionLayerEnabled', 'collisionPaddingEnabled', 'flag586380'],
      false,
    );
    const firstAuxiliary = supportReadAuxiliaryValue(
      input.queryFirstAuxiliary,
      input.auxiliaryF,
    );
    const firstValid = firstAuxiliary !== ORIGINAL_SUPPORT_SENTINEL;
    const secondAuxiliary = firstValid
      ? supportFiniteNumber(input.auxiliaryW) ?? ORIGINAL_SUPPORT_SENTINEL
      : supportReadAuxiliaryValue(
        input.querySecondAuxiliary,
        input.auxiliaryW,
      );
    const auxiliarySource = firstValid
      ? 'first'
      : secondAuxiliary !== ORIGINAL_SUPPORT_SENTINEL
        ? 'second'
        : 'none';
    const selectedAuxiliary = firstValid
      ? firstAuxiliary
      : secondAuxiliary;
    const auxiliary = {
      first: firstAuxiliary,
      second: secondAuxiliary,
      firstValid,
      selected: selectedAuxiliary,
      source: auxiliarySource,
      usedFirst: firstValid,
      usedSecond: auxiliarySource === 'second',
      firstName: 'first-auxiliary-surface',
      secondName: 'second-auxiliary-surface',
    };

    let referenceZ = referenceZOriginal;
    let surfaceGap = referenceZOriginal - selectedAuxiliary;
    const rayStart = Object.freeze({
      x: xNumber,
      y: yNumber,
      z: z - ORIGINAL_SUPPORT_QUERY_START_DROP,
    });
    const spatialWindow = spatialQueryEnabled
      ? Object.freeze({
        minX: xNumber - ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        minY: yNumber - ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        maxX: xNumber + ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        maxY: yNumber + ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
      })
      : null;
    const makeContext = (stage, currentReferenceZ, extra = {}) => ({
      stage,
      source: ORIGINAL_SUPPORT_STATE_SOURCE,
      functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
      x: xNumber,
      y: yNumber,
      z,
      coord: Object.freeze({ x: xNumber, y: yNumber, z }),
      referenceZ: currentReferenceZ,
      referenceZOriginal,
      referenceLift: currentReferenceZ - referenceZOriginal,
      rayStart,
      segment: Object.freeze({
        start: rayStart,
        end: Object.freeze({
          x: xNumber,
          y: yNumber,
          z: currentReferenceZ,
        }),
        delta: Object.freeze({
          x: 0,
          y: 0,
          z: currentReferenceZ - rayStart.z,
        }),
      }),
      spatialWindow,
      radius,
      mode,
      baseHeight,
      firstAuxiliary,
      secondAuxiliary,
      selectedAuxiliary,
      collisionLayerEnabled,
      spatialQueryEnabled,
      ...extra,
    });
    const events = [];

    let sentinel = {
      entered: false,
      preliminaryCalled: false,
      preliminaryHit: false,
      restored: false,
      initialReferenceZ: referenceZOriginal,
      liftedReferenceZ: null,
      restoredReferenceZ: referenceZOriginal,
      defaultDistance: ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
    };
    let preliminary = {
      called: false,
      hit: false,
      distance: null,
      node: null,
      attachment: null,
    };
    if (!spatialQueryEnabled && selectedAuxiliary === ORIGINAL_SUPPORT_SENTINEL) {
      referenceZ = referenceZOriginal + ORIGINAL_SUPPORT_SENTINEL_LIFT;
      sentinel = {
        ...sentinel,
        entered: true,
        preliminaryCalled: true,
        liftedReferenceZ: referenceZ,
      };
      preliminary = supportInvokeQuery(
        input.queryPreliminary,
        makeContext('preliminary', referenceZ),
        ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
      );
      sentinel.preliminaryHit = preliminary.hit;
      if (preliminary.hit) {
        surfaceGap = preliminary.distance;
      } else {
        referenceZ = referenceZOriginal;
        surfaceGap = ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE;
        sentinel.restored = true;
        sentinel.restoredReferenceZ = referenceZOriginal;
      }
      events.push({
        type: 'preliminary',
        hit: preliminary.hit,
        distance: preliminary.distance,
        referenceZ,
        surfaceGap,
      });
    }

    let primary = {
      called: false,
      hit: false,
      distance: null,
      node: null,
      attachment: null,
    };
    let spatial = {
      called: false,
      hit: false,
      distance: null,
      node: null,
      attachment: null,
    };
    let candidateDistance;
    let candidateHit;
    let candidateAttachment = null;
    let primaryOrSpatialHit = false;
    if (spatialQueryEnabled) {
      spatial = supportInvokeQuery(
        input.querySpatial,
        makeContext('spatial', referenceZ, {
          halfExtent: ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
          window: spatialWindow,
        }),
        ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
      );
      candidateDistance = spatial.distance;
      candidateHit = spatial.hit;
      primaryOrSpatialHit = spatial.hit;
      candidateAttachment = spatial.attachment;
      events.push({
        type: 'spatial',
        hit: spatial.hit,
        distance: spatial.distance,
      });
    } else {
      primary = supportInvokeQuery(
        input.queryPrimary,
        makeContext('primary', referenceZ),
        ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
      );
      candidateDistance = primary.distance;
      candidateHit = primary.hit;
      primaryOrSpatialHit = primary.hit;
      candidateAttachment = primary.attachment;
      events.push({
        type: 'primary',
        hit: primary.hit,
        distance: primary.distance,
      });
    }

    const secondary = supportInvokeQuery(
      input.querySecondary,
      makeContext('secondary', referenceZ),
      ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
    );
    const secondaryResult = secondary;
    const secondaryReplaced = secondaryResult.hit
      && secondaryResult.distance < candidateDistance;
    if (secondaryReplaced) {
      candidateDistance = secondaryResult.distance;
      candidateHit = true;
      candidateAttachment = secondaryResult.attachment;
    }
    events.push({
      type: 'secondary',
      hit: secondaryResult.hit,
      distance: secondaryResult.distance,
      replaced: secondaryReplaced,
    });
    const auxiliariesCalled =
      typeof input.queryFirstAuxiliary === 'function'
      || (
        !firstValid
        && typeof input.querySecondAuxiliary === 'function'
      );
    const collisionQueriesCalled =
      preliminary.called
      || primary.called
      || spatial.called
      || secondaryResult.called;

    const local44 = collisionLayerEnabled && !spatialQueryEnabled
      ? ORIGINAL_SUPPORT_LOCAL44_PADDING
      : 0;
    const hasSupport = primaryOrSpatialHit || secondaryResult.hit;
    const spatialDistance = spatialQueryEnabled
      ? spatial.distance
      : null;
    const supportDistance = spatialQueryEnabled && spatial.hit
      ? spatial.distance
      : candidateDistance;
    const collisionCondition = (
      baseDelta - radius * ORIGINAL_SUPPORT_FACTORS.half <= surfaceGap
      || candidateDistance - radius * ORIGINAL_SUPPORT_FACTORS.half <= surfaceGap
    );

    let returnCode;
    let supportHeight;
    let factor = null;
    let branch;
    let attachment = null;
    if (collisionCondition) {
      if (candidateDistance - local44 <= baseDelta) {
        supportHeight = referenceZ - supportDistance;
        if (!hasSupport) {
          returnCode = 0;
          branch = 'no-supported-candidate';
        } else if (secondaryReplaced) {
          returnCode = 5;
          branch = 'secondary-collision-attachment';
          attachment = secondaryResult.attachment;
        } else {
          returnCode = 3;
          branch = spatialQueryEnabled
            ? 'spatial-collision-support'
            : 'primary-collision-support';
        }
      } else {
        returnCode = 2;
        supportHeight = baseHeight;
        branch = 'terrain-base-height';
      }
    } else {
      let supportFactor;
      if (mode === 3 || mode === 4) {
        supportFactor = ORIGINAL_SUPPORT_FACTORS.half;
      } else if (mode === 2) {
        supportFactor = ORIGINAL_SUPPORT_MODE2_FACTOR;
      } else {
        supportFactor = ORIGINAL_SUPPORT_DEFAULT_FACTOR;
      }
      factor = supportFactor;
      supportHeight = (
        referenceZ - surfaceGap
      ) - radius * supportFactor;
      returnCode = firstValid ? 4 : 1;
      branch = firstValid
        ? 'first-auxiliary-surface'
        : 'second-auxiliary-surface-fallback';
    }

    outcome = {
      supported: true,
      reason: null,
      source: ORIGINAL_SUPPORT_STATE_SOURCE,
      functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
      appliedToMovement: false,
      coordinates: Object.freeze({ x: xNumber, y: yNumber, z }),
      z,
      radius,
      mode,
      referenceZOriginal,
      referenceZ,
      referenceZLift: referenceZ - referenceZOriginal,
      baseHeight,
      baseDelta,
      auxiliary,
      surfaceGap,
      surfaceHeight: referenceZ - surfaceGap,
      returnCode,
      returnCodeMeaning: ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS[returnCode],
      supportHeight,
      factor,
      branch,
      attachment,
      secondaryAttachment: returnCode === 5
        ? secondaryResult.attachment
        : null,
      local44,
      padding: local44,
      collision: {
        preliminary,
        preliminaryDistance: preliminary.distance,
        primary,
        primaryDistance: primary.distance,
        spatial,
        spatialDistance,
        secondary: secondaryResult,
        candidateDistance,
        candidateHit,
        primaryOrSpatialHit,
        hasSupport,
        secondaryReplaced,
        supportDistance,
        candidateAttachment: returnCode === 5 ? attachment : null,
        events,
      },
      sentinel,
      propagate,
      queryOrder: events.map((event) => event.type),
      auxiliariesCalled,
      collisionQueriesCalled,
    };
  } catch (error) {
    const reason = error?.code && [
      'query-invalid',
      'query-error',
      'auxiliary-invalid',
      'propagate-node-invalid',
    ].includes(error.code)
      ? error.code
      : 'query-error';
    outcome = supportUnsupported(reason, {
      baseHeight,
      referenceZ: referenceZOriginal,
      referenceZOriginal,
      referenceZLift: 0,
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
          outcome = supportUnsupported('propagate-restore-failed', {
            baseHeight,
            referenceZ: referenceZOriginal,
            referenceZOriginal,
            referenceZLift: 0,
            errorMessage: propagate.errorMessage,
          });
        }
      }
    }
  }
  if (outcome?.supported) {
    outcome.propagate = propagate;
  } else if (outcome) {
    outcome.propagate = propagate;
  }
  return outcome;
}

function terrainSupportUnsupported(reason, details = {}) {
  return {
    supported: false,
    terrainAvailable: details.terrainAvailable === true,
    reason,
    source: ORIGINAL_SUPPORT_STATE_SOURCE,
    functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
    returnCode: null,
    supportHeight: null,
    supportHeightClient: null,
    supportHeightWorld: null,
    baseHeight: null,
    baseHeightClient: null,
    baseHeightWorld: null,
    zoneId: details.zoneId ?? null,
    appliedToMovement: false,
    errorMessage: details.errorMessage ?? null,
  };
}

export function resolveTerrainSupportState(input = {}) {
  if (!input || typeof input !== 'object') {
    return terrainSupportUnsupported('support-input-invalid');
  }
  const rawTerrain = input.terrain ?? input.world?.terrain ?? null;
  const terrain = rawTerrain?.terrain ?? rawTerrain;
  const capability = terrainHeightCapability(terrain);
  const zoneId = terrain?.id ?? input.zoneId ?? capability.zoneId ?? null;
  if (!capability.supported) {
    return terrainSupportUnsupported('terrain-unavailable', {
      terrainAvailable: false,
      zoneId,
    });
  }
  const xClient = supportFiniteNumber(input.xClient ?? input.x);
  const yClient = supportFiniteNumber(input.yClient ?? input.y);
  const zClient = supportFiniteNumber(input.zClient ?? input.z);
  const radius = supportFiniteNumber(input.radius ?? input.R);
  const modeInput = input.mode === undefined ? 1 : input.mode;
  const mode = supportFiniteNumber(modeInput);
  if (
    xClient === null
    || yClient === null
    || zClient === null
    || radius === null
    || radius < 0
    || mode === null
  ) {
    return terrainSupportUnsupported('support-input-invalid', {
      terrainAvailable: true,
      zoneId,
    });
  }
  const xWorld = xClient / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const yWorld = yClient / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const zWorld = zClient / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const sampler = getTerrainHeightSampler(terrain);
  const sample = sampler.sample(xWorld, yWorld);
  if (!sample) {
    return terrainSupportUnsupported('terrain-sample-unavailable', {
      terrainAvailable: true,
      zoneId,
    });
  }
  const baseHeightWorld = sample.z;
  const baseHeightClient =
    baseHeightWorld * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  const enrichContext = (context) => ({
    ...context,
    terrainZoneId: sample.zoneId,
    heightSource: sample.source,
    xClient,
    yClient,
    zClient,
    xWorld,
    yWorld,
    zWorld,
    baseHeightWorld,
    baseHeightClient,
    referenceZClient: context.referenceZ,
    referenceZWorld: context.referenceZ
      / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    referenceZOriginalClient: context.referenceZOriginal,
    terrainSample: Object.freeze({
      x: sample.x,
      y: sample.y,
      z: sample.z,
      raw: sample.raw,
      cellX: sample.cellX,
      cellY: sample.cellY,
      fractionX: sample.fractionX,
      fractionY: sample.fractionY,
    }),
  });
  const forwardQuery = (callback) => (
    typeof callback === 'function'
      ? (context) => callback(enrichContext(context))
      : undefined
  );
  const forwarded = {
    ...input,
    x: xClient,
    y: yClient,
    z: zClient,
    radius,
    mode,
    baseHeight: baseHeightClient,
    queryPreliminary: forwardQuery(input.queryPreliminary),
    queryPrimary: forwardQuery(input.queryPrimary),
    querySpatial: forwardQuery(input.querySpatial),
    querySecondary: forwardQuery(input.querySecondary),
    queryFirstAuxiliary: input.queryFirstAuxiliary,
    querySecondAuxiliary: input.querySecondAuxiliary,
  };
  const state = resolveOriginalSupportState(forwarded);
  if (!state.supported) {
    return {
      ...state,
      terrainAvailable: true,
      zoneId: sample.zoneId,
      heightSource: sample.source,
      xClient,
      yClient,
      zClient,
      xWorld,
      yWorld,
      zWorld,
      baseHeight: baseHeightWorld,
      baseHeightClient,
      baseHeightWorld,
      supportHeightClient: null,
      supportHeightWorld: null,
      state,
    };
  }
  return {
    ...state,
    terrainAvailable: true,
    zoneId: sample.zoneId,
    heightSource: sample.source,
    xClient,
    yClient,
    zClient,
    xWorld,
    yWorld,
    zWorld,
    baseHeight: baseHeightWorld,
    baseHeightClient,
    baseHeightWorld,
    supportHeight: state.supportHeight,
    supportHeightClient: state.supportHeight,
    supportHeightWorld: state.supportHeight
      / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    radiusWorld: radius / ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    state,
  };
}

export function resolveTerrainBaseOnlyCode2SupportState(input = {}) {
  const resolved = resolveTerrainSupportState(input);
  const fallbackGround = supportFiniteNumber(input?.fallbackGround);
  return applyBaseOnlyCode2SupportGate({
    terrainAvailable: resolved.terrainAvailable === true,
    x: resolved.xWorld,
    y: resolved.yWorld,
    z: resolved.zWorld,
    radiusClient: Number.isFinite(resolved.radius)
      ? resolved.radius
      : BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    mode: Number.isFinite(resolved.mode)
      ? resolved.mode
      : BASE_ONLY_CODE2_SUPPORT_MODE,
    baseHeight: resolved.baseHeightWorld,
    fallbackGround: fallbackGround ?? 0,
  }, resolved);
}

export function auditSpawnTerrainAlignment({
  terrain,
  spawnGroups = [],
  zoneId = terrain?.id ?? null,
  outlierThreshold = 100,
  sampleLimit = 20,
} = {}) {
  const capability = terrainHeightCapability(terrain);
  if (!capability.supported) {
    return {
      zoneId: zoneId === null ? null : String(zoneId),
      terrainAvailable: false,
      terrainCollisionAvailable: false,
      groups: 0,
      groupsWithMobs: 0,
      compared: 0,
      reason: capability.reason,
    };
  }
  const sampler = getTerrainHeightSampler(terrain);
  const stats = {
    compared: 0,
    exact: 0,
    within1: 0,
    within10: 0,
    over10: 0,
    overOutlierThreshold: 0,
    nonFiniteTableZ: 0,
    nonFiniteTerrainZ: 0,
    forbiddenCenters: 0,
    sumAbsoluteDelta: 0,
    maxAbsoluteDelta: 0,
  };
  let groupsWithMobs = 0;
  let activeCompared = 0;
  let activeWithin1 = 0;
  let activeOverOutlierThreshold = 0;
  const outliers = [];
  for (const group of spawnGroups) {
    const hasMobs = Array.isArray(group?.mobs) && group.mobs.length > 0;
    if (hasMobs) groupsWithMobs += 1;
    const tableZ = Number(group?.z);
    const x = Number(group?.localX);
    const y = Number(group?.localY);
    if (!Number.isFinite(tableZ)) {
      stats.nonFiniteTableZ += 1;
      continue;
    }
    const boundary = sampler.inBounds(x, y);
    const sample = boundary ? sampler.sample(x, y) : null;
    if (!sample || !Number.isFinite(sample.z)) {
      stats.nonFiniteTerrainZ += 1;
      continue;
    }
    stats.compared += 1;
    if (hasMobs) activeCompared += 1;
    if (isTerrainForbidden(terrain, x, y)) {
      stats.forbiddenCenters += 1;
    }
    const delta = sample.z - tableZ;
    const absoluteDelta = Math.abs(delta);
    stats.sumAbsoluteDelta += absoluteDelta;
    if (absoluteDelta > stats.maxAbsoluteDelta) {
      stats.maxAbsoluteDelta = absoluteDelta;
    }
    if (absoluteDelta <= 1e-6) stats.exact += 1;
    if (absoluteDelta <= 1) {
      stats.within1 += 1;
      if (hasMobs) activeWithin1 += 1;
    } else if (absoluteDelta <= 10) {
      stats.within10 += 1;
    } else {
      stats.over10 += 1;
    }
    if (absoluteDelta > outlierThreshold) {
      stats.overOutlierThreshold += 1;
      if (hasMobs) activeOverOutlierThreshold += 1;
    }
    if (absoluteDelta > 10) {
      outliers.push({
        groupId: group.id,
        x,
        y,
        tableZ,
        terrainZ: sample.z,
        delta,
        absoluteDelta,
        radius: Number(group.radius) || 0,
        hasMobs,
      });
    }
  }
  outliers.sort((left, right) => (
    right.absoluteDelta - left.absoluteDelta
    || Number(left.groupId) - Number(right.groupId)
  ));
  return {
    zoneId: zoneId === null ? capability.zoneId : String(zoneId),
    terrainAvailable: true,
    terrainCollisionAvailable: capability.registered,
    source: capability.source,
    evidenceLevel: capability.evidenceLevel,
    groups: spawnGroups.length,
    groupsWithMobs,
    compared: stats.compared,
    exact: stats.exact,
    within1: stats.within1,
    within10: stats.within10,
    over10: stats.over10,
    overOutlierThreshold: stats.overOutlierThreshold,
    nonFiniteTableZ: stats.nonFiniteTableZ,
    nonFiniteTerrainZ: stats.nonFiniteTerrainZ,
    forbiddenCenters: stats.forbiddenCenters,
    meanAbsoluteDelta: stats.compared === 0
      ? null
      : stats.sumAbsoluteDelta / stats.compared,
    maxAbsoluteDelta: stats.compared === 0 ? null : stats.maxAbsoluteDelta,
    activeGroups: {
      compared: activeCompared,
      within1: activeWithin1,
      overOutlierThreshold: activeOverOutlierThreshold,
    },
    outliers: outliers.slice(0, Math.max(0, sampleLimit)),
  };
}
