export const ZONE_299_CHUNK_MOSAIC_SCHEMA =
  'gayax.zone299.chunk-mosaic-plan.v1';
export const ZONE_299_CHUNK_MOSAIC_MODE =
  'candidate-first-hit-base-map-uv-plan';
export const ZONE_299_CHUNK_WORLD_UNITS = 500;
export const ZONE_299_PARENT_ZONE_ID = 299;

export const ZONE_299_PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});

export const ZONE_299_PARENT_CHUNK_GRID = Object.freeze({
  xMin: 992,
  xMaxExclusive: 1032,
  yMin: 1002,
  yMaxExclusive: 1026,
  width: 40,
  height: 24,
  cells: 960,
});

export const ZONE_299_NEIGHBOR_TABLE_SHA256 =
  'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235';
export const ZONE_299_NEIGHBOR_TABLE_VIRTUAL_ADDRESS = '0x00808198';

export const ZONE_299_NEIGHBOR_OFFSETS = Object.freeze([
  Object.freeze([0, 0]),
  Object.freeze([0, 1]),
  Object.freeze([1, 0]),
  Object.freeze([0, -1]),
  Object.freeze([-1, 0]),
  Object.freeze([1, 1]),
  Object.freeze([1, -1]),
  Object.freeze([-1, 1]),
  Object.freeze([-1, -1]),
  Object.freeze([2, 0]),
  Object.freeze([0, 2]),
  Object.freeze([0, -2]),
  Object.freeze([-2, 0]),
  Object.freeze([2, 1]),
  Object.freeze([2, -1]),
  Object.freeze([1, 2]),
  Object.freeze([-1, 2]),
  Object.freeze([1, -2]),
  Object.freeze([-1, -2]),
  Object.freeze([-2, 1]),
  Object.freeze([-2, -1]),
  Object.freeze([3, 0]),
  Object.freeze([-3, 0]),
  Object.freeze([0, 3]),
  Object.freeze([0, -3]),
  Object.freeze([1, 3]),
  Object.freeze([-1, 3]),
  Object.freeze([1, -3]),
  Object.freeze([-1, -3]),
  Object.freeze([3, 1]),
  Object.freeze([-3, 1]),
  Object.freeze([3, -1]),
  Object.freeze([-3, -1]),
  Object.freeze([2, 2]),
  Object.freeze([2, -2]),
  Object.freeze([-2, 2]),
  Object.freeze([-2, -2]),
]);

const SELECTOR_ZONE_SPECS = Object.freeze([
  Object.freeze({
    zoneId: 201,
    ordinal: 12,
    xMin: 1022,
    yMin: 1016,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 202,
    ordinal: 13,
    xMin: 1022,
    yMin: 1006,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 203,
    ordinal: 14,
    xMin: 1012,
    yMin: 1002,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 204,
    ordinal: 15,
    xMin: 1002,
    yMin: 1006,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 200,
    ordinal: 16,
    xMin: 992,
    yMin: 1011,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 405,
    ordinal: 35,
    xMin: 1012,
    yMin: 1026,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    zoneId: 406,
    ordinal: 36,
    xMin: 1022,
    yMin: 1026,
    gridWidth: 10,
    gridHeight: 10,
  }),
].map((spec) => Object.freeze({
  ...spec,
  xMaxExclusive: spec.xMin + spec.gridWidth,
  yMaxExclusive: spec.yMin + spec.gridHeight,
  sourceBounds: Object.freeze({
    minX: (spec.xMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
    minY: (spec.yMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
    maxX: (spec.xMin + spec.gridWidth - 1000)
      * ZONE_299_CHUNK_WORLD_UNITS,
    maxY: (spec.yMin + spec.gridHeight - 1000)
      * ZONE_299_CHUNK_WORLD_UNITS,
    width: spec.gridWidth * ZONE_299_CHUNK_WORLD_UNITS,
    height: spec.gridHeight * ZONE_299_CHUNK_WORLD_UNITS,
  }),
})));

export const ZONE_299_MEMBER_ZONE_IDS = Object.freeze([
  200,
  201,
  202,
  203,
  204,
]);
export const ZONE_299_REQUIRED_SOURCE_ZONE_IDS = Object.freeze([
  ...ZONE_299_MEMBER_ZONE_IDS,
  405,
]);
export const ZONE_299_EXTERNAL_CANDIDATE_ZONE_IDS = Object.freeze([405, 406]);
export const ZONE_299_UNUSED_CANDIDATE_ZONE_IDS = Object.freeze([406]);
export const ZONE_299_SOURCE_ZONE_BOUNDS = Object.freeze(
  Object.fromEntries(
    [...SELECTOR_ZONE_SPECS]
      .sort((left, right) => left.zoneId - right.zoneId)
      .map((spec) => [String(spec.zoneId), spec.sourceBounds]),
  ),
);

export const ZONE_299_MOSAIC_EXPECTED_COUNTS = Object.freeze({
  cells: 960,
  direct: 500,
  neighbor: 279,
  empty: 181,
  directByZone: Object.freeze({
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  }),
  neighborByZone: Object.freeze({
    200: 71,
    201: 26,
    202: 35,
    203: 35,
    204: 81,
    405: 31,
  }),
  selectedByZone: Object.freeze({
    200: 171,
    201: 126,
    202: 135,
    203: 135,
    204: 181,
    405: 31,
  }),
  selectedUniqueTargetCoordinates: 510,
  candidateCoordinateUniverse: 560,
  offsetChecks: 35_520,
  resolvedOffsetChecks: 17_720,
  unresolvedOffsetChecks: 17_800,
});

export const ZONE_299_MOSAIC_BOUNDARIES = Object.freeze([
  'Candidate-coordinate mapping only; 64-slot residency, pending/ready queue order, per-frame draw gate and GPU pixels are not claimed.',
  'Each non-empty cell records the first-hit source-zone chunk rectangle for base-map PNG UV0 sampling; decals, lighting, terrain detail UV1, water and collision are separate contracts.',
  'Zone 405 edge imagery exists in the archived resource set, but live binding, visibility and collision remain open under E202-R02 and E202-R04.',
  'The 181 empty cells carry an explicit terrain-fallback/no-owner instruction; their original runtime rendering, collision or fatal behavior remains open under E202-R03.',
  'Zone 406 belongs to the all-offset candidate universe but has zero first-hit cells, so no mosaic cell selects it.',
  'This plan does not synthesize Zone 299 client assets or claim original 1:1 runtime parity.',
]);

const EXPECTED_COVERAGE = Object.freeze({
  directMapped: 500,
  firstNeighborByZone: [
    { cells: 71, zoneId: 200 },
    { cells: 26, zoneId: 201 },
    { cells: 35, zoneId: 202 },
    { cells: 35, zoneId: 203 },
    { cells: 81, zoneId: 204 },
    { cells: 31, zoneId: 405 },
  ],
  firstNeighborMemberCells: 248,
  firstNeighborRecovered: 279,
  firstNeighborZone405: 31,
  firstNeighborZone406: 0,
  noCandidate: 181,
  unmapped: 460,
});

const EXPECTED_FULL_CANDIDATE_SCALARS = Object.freeze({
  evaluatedCenters: 960,
  offsetCount: 37,
  totalOffsetChecks: 35_520,
  resolvedOffsetChecks: 17_720,
  unresolvedOffsetChecks: 17_800,
  uniqueCandidateCoordinates: 560,
  perCenterUniqueCandidateCountDistribution: {
    0: 181,
    1: 482,
    2: 279,
    3: 18,
  },
});

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export class Zone299MosaicError extends Error {
  constructor(code, message, details = {}) {
    super(`${code}: ${message}`);
    this.name = 'Zone299MosaicError';
    this.code = code;
    this.details = details;
  }
}

function mosaicError(code, message, details = {}) {
  throw new Zone299MosaicError(code, message, details);
}

function requirePlainObject(value, label, code) {
  if (
    value === null
    || typeof value !== 'object'
    || Array.isArray(value)
  ) {
    mosaicError(code, `${label} 必须是对象`);
  }
  return value;
}

function requireFiniteNumber(value, label, code) {
  if (!Number.isFinite(value)) {
    mosaicError(code, `${label} 必须是有限数值`, { value });
  }
  return value;
}

function requireInteger(value, label, code) {
  if (!Number.isInteger(value)) {
    mosaicError(code, `${label} 必须是整数`, { value });
  }
  return value;
}

function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return value;
  }
  seen.add(value);
  for (const child of Object.values(value)) {
    deepFreeze(child, seen);
  }
  return Object.freeze(value);
}

function stableEqual(left, right) {
  return canonicalJson(left) === canonicalJson(right);
}

export function canonicalJson(value) {
  if (value === null || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      mosaicError(
        'ZONE299_MOSAIC_CANONICAL_JSON_INVALID',
        'canonical JSON 不接受非有限数值',
        { value },
      );
    }
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  mosaicError(
    'ZONE299_MOSAIC_CANONICAL_JSON_INVALID',
    'canonical JSON 不接受该值类型',
    { type: typeof value },
  );
}

function utf8Bytes(input) {
  const bytes = [];
  for (const character of String(input)) {
    const point = character.codePointAt(0);
    if (point <= 0x7f) {
      bytes.push(point);
    } else if (point <= 0x7ff) {
      bytes.push(
        0xc0 | (point >> 6),
        0x80 | (point & 0x3f),
      );
    } else if (point <= 0xffff) {
      bytes.push(
        0xe0 | (point >> 12),
        0x80 | ((point >> 6) & 0x3f),
        0x80 | (point & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (point >> 18),
        0x80 | ((point >> 12) & 0x3f),
        0x80 | ((point >> 6) & 0x3f),
        0x80 | (point & 0x3f),
      );
    }
  }
  return Uint8Array.from(bytes);
}

function rightRotate(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Hex(input) {
  const source = input instanceof Uint8Array
    ? input
    : utf8Bytes(input);
  const paddedLength = Math.ceil((source.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(source);
  padded[source.length] = 0x80;
  const view = new DataView(padded.buffer);
  const bitLength = source.length * 8;
  view.setUint32(
    paddedLength - 8,
    Math.floor(bitLength / 0x1_0000_0000),
    false,
  );
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const words = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4, false);
    }
    for (let index = 16; index < 64; index += 1) {
      const previous15 = words[index - 15];
      const previous2 = words[index - 2];
      const sigma0 = rightRotate(previous15, 7)
        ^ rightRotate(previous15, 18)
        ^ (previous15 >>> 3);
      const sigma1 = rightRotate(previous2, 17)
        ^ rightRotate(previous2, 19)
        ^ (previous2 >>> 10);
      words[index] = (
        words[index - 16] + sigma0 + words[index - 7] + sigma1
      ) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let index = 0; index < 64; index += 1) {
      const sum1 = rightRotate(e, 6)
        ^ rightRotate(e, 11)
        ^ rightRotate(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temporary1 = (
        h + sum1 + choose + SHA256_K[index] + words[index]
      ) >>> 0;
      const sum0 = rightRotate(a, 2)
        ^ rightRotate(a, 13)
        ^ rightRotate(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temporary2 = (sum0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temporary1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temporary1 + temporary2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [
    h0,
    h1,
    h2,
    h3,
    h4,
    h5,
    h6,
    h7,
  ].map((word) => word.toString(16).padStart(8, '0')).join('');
}

export function zone299NeighborTableSha256(
  offsets = ZONE_299_NEIGHBOR_OFFSETS,
) {
  if (!Array.isArray(offsets)) {
    mosaicError(
      'ZONE299_MOSAIC_NEIGHBOR_TABLE_INVALID',
      '37 邻域表必须是数组',
    );
  }
  const bytes = new Uint8Array(offsets.length * 8);
  const view = new DataView(bytes.buffer);
  offsets.forEach((offset, index) => {
    if (
      !Array.isArray(offset)
      || offset.length !== 2
      || !offset.every(Number.isInteger)
    ) {
      mosaicError(
        'ZONE299_MOSAIC_NEIGHBOR_TABLE_INVALID',
        '37 邻域表条目必须是两个整数',
        { index, offset },
      );
    }
    view.setInt32(index * 8, offset[0], true);
    view.setInt32(index * 8 + 4, offset[1], true);
  });
  return sha256Hex(bytes);
}

function normalizeRect(input, label) {
  requirePlainObject(input, label, 'ZONE299_MOSAIC_RECT_INVALID');
  const minX = requireFiniteNumber(
    input.minX,
    `${label}.minX`,
    'ZONE299_MOSAIC_RECT_INVALID',
  );
  const minY = requireFiniteNumber(
    input.minY,
    `${label}.minY`,
    'ZONE299_MOSAIC_RECT_INVALID',
  );
  const maxX = requireFiniteNumber(
    input.maxX,
    `${label}.maxX`,
    'ZONE299_MOSAIC_RECT_INVALID',
  );
  const maxY = requireFiniteNumber(
    input.maxY,
    `${label}.maxY`,
    'ZONE299_MOSAIC_RECT_INVALID',
  );
  const width = maxX - minX;
  const height = maxY - minY;
  if (width <= 0 || height <= 0) {
    mosaicError(
      'ZONE299_MOSAIC_RECT_INVALID',
      `${label} 必须是正尺寸矩形`,
      { input },
    );
  }
  if (
    input.width !== undefined
    && requireFiniteNumber(
      input.width,
      `${label}.width`,
      'ZONE299_MOSAIC_RECT_INVALID',
    ) !== width
  ) {
    mosaicError(
      'ZONE299_MOSAIC_RECT_INVALID',
      `${label}.width 与 maxX-minX 不一致`,
      { input },
    );
  }
  if (
    input.height !== undefined
    && requireFiniteNumber(
      input.height,
      `${label}.height`,
      'ZONE299_MOSAIC_RECT_INVALID',
    ) !== height
  ) {
    mosaicError(
      'ZONE299_MOSAIC_RECT_INVALID',
      `${label}.height 与 maxY-minY 不一致`,
      { input },
    );
  }
  return Object.freeze({
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
  });
}

function validateNeighborTable(model) {
  const table = model.neighborTable;
  requirePlainObject(
    table,
    'E202 neighborTable',
    'ZONE299_MOSAIC_E202_INVALID',
  );
  if (!Array.isArray(table.offsets)) {
    mosaicError(
      'ZONE299_MOSAIC_E202_INVALID',
      'E202 neighborTable.offsets 必须是数组',
    );
  }
  if (!stableEqual(table.offsets, ZONE_299_NEIGHBOR_OFFSETS)) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 37 邻域表与冻结原版顺序不一致',
    );
  }
  const digest = zone299NeighborTableSha256(table.offsets);
  if (
    table.sha256 !== undefined
    && table.sha256 !== ZONE_299_NEIGHBOR_TABLE_SHA256
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 neighborTable.sha256 与冻结源哈希不一致',
      { expected: ZONE_299_NEIGHBOR_TABLE_SHA256, actual: table.sha256 },
    );
  }
  if (digest !== ZONE_299_NEIGHBOR_TABLE_SHA256) {
    mosaicError(
      'ZONE299_MOSAIC_NEIGHBOR_TABLE_INVALID',
      '37 邻域表字节哈希不一致',
      { expected: ZONE_299_NEIGHBOR_TABLE_SHA256, actual: digest },
    );
  }
  if (table.bytes !== undefined && table.bytes !== 296) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 neighborTable.bytes 必须为 296',
      { actual: table.bytes },
    );
  }
  if (
    table.va !== undefined
    && table.va !== ZONE_299_NEIGHBOR_TABLE_VIRTUAL_ADDRESS
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 neighborTable.va 与冻结虚拟地址不一致',
      { actual: table.va },
    );
  }
  return table.offsets;
}

function selectorZoneAt(x, y) {
  for (const spec of SELECTOR_ZONE_SPECS) {
    if (
      x >= spec.xMin
      && x < spec.xMaxExclusive
      && y >= spec.yMin
      && y < spec.yMaxExclusive
    ) {
      return spec.zoneId;
    }
  }
  return 0;
}

function recomputeSelectorCell(x, y, offsets) {
  const directOwner = selectorZoneAt(x, y);
  const candidateSet = new Set();
  let firstNeighborZone = 0;
  let firstNeighborOffsetIndex = null;
  let firstNeighborTarget = null;
  for (let index = 0; index < offsets.length; index += 1) {
    const [dx, dy] = offsets[index];
    const targetX = x + dx;
    const targetY = y + dy;
    const zoneId = selectorZoneAt(targetX, targetY);
    if (zoneId !== 0) {
      candidateSet.add(zoneId);
      if (firstNeighborZone === 0) {
        firstNeighborZone = zoneId;
        firstNeighborOffsetIndex = index;
        firstNeighborTarget = [targetX, targetY];
      }
    }
  }
  const candidateZones = [...candidateSet].sort(
    (left, right) => left - right,
  );
  if (directOwner !== 0) {
    return Object.freeze({
      candidateCount: candidateZones.length,
      candidateZones,
      directOwner,
      firstNeighborOffsetIndex: 0,
      firstNeighborTarget: Object.freeze([x, y]),
      firstNeighborZone: directOwner,
      x,
      y,
      resolution: 'direct',
    });
  }
  if (firstNeighborZone !== 0) {
    return Object.freeze({
      candidateCount: candidateZones.length,
      candidateZones,
      directOwner: 0,
      firstNeighborOffsetIndex,
      firstNeighborTarget: Object.freeze(firstNeighborTarget),
      firstNeighborZone,
      x,
      y,
      resolution: 'neighbor',
    });
  }
  return Object.freeze({
    candidateCount: candidateZones.length,
    candidateZones,
    directOwner: 0,
    firstNeighborOffsetIndex: null,
    firstNeighborTarget: null,
    firstNeighborZone: 0,
    x,
    y,
    resolution: 'empty',
  });
}

function incrementCounter(counter, key, amount = 1) {
  counter[key] = (counter[key] ?? 0) + amount;
}

function sortedObject(counter) {
  return Object.fromEntries(
    Object.entries(counter).sort(([left], [right]) => (
      Number(left) - Number(right)
    )),
  );
}

function validateCellShape(cell, x, y, index) {
  requirePlainObject(
    cell,
    `E202 cells[${index}]`,
    'ZONE299_MOSAIC_E202_INVALID',
  );
  if (cell.x !== x || cell.y !== y) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      `E202 cells[${index}] 坐标顺序漂移`,
      { expected: [x, y], actual: [cell.x, cell.y] },
    );
  }
  if (!Array.isArray(cell.candidateZones)) {
    mosaicError(
      'ZONE299_MOSAIC_E202_INVALID',
      `E202 cells[${index}].candidateZones 必须是数组`,
    );
  }
  const candidateZones = cell.candidateZones.map((zoneId, candidateIndex) => (
    requireInteger(
      zoneId,
      `E202 cells[${index}].candidateZones[${candidateIndex}]`,
      'ZONE299_MOSAIC_E202_INVALID',
    )
  ));
  requireInteger(
    cell.candidateCount,
    `E202 cells[${index}].candidateCount`,
    'ZONE299_MOSAIC_E202_INVALID',
  );
  requireInteger(
    cell.directOwner,
    `E202 cells[${index}].directOwner`,
    'ZONE299_MOSAIC_E202_INVALID',
  );
  requireInteger(
    cell.firstNeighborZone,
    `E202 cells[${index}].firstNeighborZone`,
    'ZONE299_MOSAIC_E202_INVALID',
  );
  if (
    cell.firstNeighborOffsetIndex !== null
    && !Number.isInteger(cell.firstNeighborOffsetIndex)
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_INVALID',
      `E202 cells[${index}].firstNeighborOffsetIndex 必须是整数或 null`,
    );
  }
  const normalized = {
    candidateCount: cell.candidateCount,
    candidateZones,
    directOwner: cell.directOwner,
    firstNeighborOffsetIndex: cell.firstNeighborOffsetIndex,
    firstNeighborTarget: cell.firstNeighborTarget === null
      ? null
      : [...cell.firstNeighborTarget],
    firstNeighborZone: cell.firstNeighborZone,
    x: cell.x,
    y: cell.y,
  };
  return normalized;
}

function validateFirstForeignHit(model, recomputedCells) {
  const expected = {
    center: [1011, 1023],
    offsetIndex: 25,
    target: [1012, 1026],
    zoneId: 405,
  };
  const foreign = recomputedCells.filter((cell) => (
    cell.resolution === 'neighbor'
    && !ZONE_299_MEMBER_ZONE_IDS.includes(cell.firstNeighborZone)
  ));
  if (foreign.length !== 31) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 外来邻域命中数必须为 31',
      { actual: foreign.length },
    );
  }
  const first = foreign[0];
  const actual = {
    center: [first.x, first.y],
    offsetIndex: first.firstNeighborOffsetIndex,
    target: [...first.firstNeighborTarget],
    zoneId: first.firstNeighborZone,
  };
  if (!stableEqual(actual, expected)) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 首个外来邻域命中发生漂移',
      { expected, actual },
    );
  }
  const edge = model.slotLifecycle?.scenarios?.edge405FirstHit;
  if (
    !edge
    || !stableEqual(edge.center, expected.center)
    || edge.expectedFirstOffsetIndex !== expected.offsetIndex
    || !stableEqual(edge.expectedTarget, expected.target)
    || edge.expectedZoneId !== expected.zoneId
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 slotLifecycle.edge405FirstHit 与首命中合同不一致',
    );
  }
  return expected;
}

function validateE202Model(model) {
  requirePlainObject(
    model,
    'E202 slot-neighbor-model',
    'ZONE299_MOSAIC_E202_INVALID',
  );
  if (
    model.schema !== 'gayax.e202.slot-neighbor-model.v1'
    || model.evidenceId !== 'E202'
    || model.staticOnly !== true
    || model.runtimeClaim !== false
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_INVALID',
      'E202 slot-neighbor-model 身份或只读边界无效',
      {
        schema: model.schema,
        evidenceId: model.evidenceId,
        staticOnly: model.staticOnly,
        runtimeClaim: model.runtimeClaim,
      },
    );
  }
  if (
    !stableEqual(model.boundingGrid, {
      cells: 960,
      height: 24,
      width: 40,
      xMaxExclusive: 1032,
      xMin: 992,
      yMaxExclusive: 1026,
      yMin: 1002,
    })
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 boundingGrid 与 40x24 父区分块不一致',
      { actual: model.boundingGrid },
    );
  }
  const offsets = validateNeighborTable(model);
  if (!Array.isArray(model.cells) || model.cells.length !== 960) {
    mosaicError(
      'ZONE299_MOSAIC_E202_INVALID',
      'E202 cells 必须恰好包含 960 个父区块',
      { actual: model.cells?.length ?? null },
    );
  }

  const recomputedCells = [];
  const directCounts = {};
  const neighborCounts = {};
  const candidateCountDistribution = {};
  const perZoneOffsetChecks = {};
  const distinctCentersTouchingZone = {};
  const externalCoordinates = {
    405: new Set(),
    406: new Set(),
  };
  const uniqueCandidateCoordinates = new Set();
  let directCount = 0;
  let neighborCount = 0;
  let emptyCount = 0;
  let resolvedOffsetChecks = 0;
  let cellIndex = 0;

  for (
    let y = ZONE_299_PARENT_CHUNK_GRID.yMin;
    y < ZONE_299_PARENT_CHUNK_GRID.yMaxExclusive;
    y += 1
  ) {
    for (
      let x = ZONE_299_PARENT_CHUNK_GRID.xMin;
      x < ZONE_299_PARENT_CHUNK_GRID.xMaxExclusive;
      x += 1
    ) {
      const expected = recomputeSelectorCell(x, y, offsets);
      const actual = validateCellShape(
        model.cells[cellIndex],
        x,
        y,
        cellIndex,
      );
      const expectedComparable = {
        candidateCount: expected.candidateCount,
        candidateZones: [...expected.candidateZones],
        directOwner: expected.directOwner,
        firstNeighborOffsetIndex: expected.firstNeighborOffsetIndex,
        firstNeighborTarget: expected.firstNeighborTarget === null
          ? null
          : [...expected.firstNeighborTarget],
        firstNeighborZone: expected.firstNeighborZone,
        x: expected.x,
        y: expected.y,
      };
      if (!stableEqual(actual, expectedComparable)) {
        mosaicError(
          'ZONE299_MOSAIC_E202_CELL_DRIFT',
          `E202 cell (${x},${y}) 与 selector/37-offset 重算不一致`,
          { center: [x, y], expected: expectedComparable, actual },
        );
      }
      recomputedCells.push(expected);
      incrementCounter(
        candidateCountDistribution,
        expected.candidateCount,
      );
      if (expected.resolution === 'direct') {
        directCount += 1;
        incrementCounter(directCounts, expected.directOwner);
      } else if (expected.resolution === 'neighbor') {
        neighborCount += 1;
        incrementCounter(neighborCounts, expected.firstNeighborZone);
      } else {
        emptyCount += 1;
      }

      for (let offsetIndex = 0; offsetIndex < offsets.length; offsetIndex += 1) {
        const [dx, dy] = offsets[offsetIndex];
        const targetX = x + dx;
        const targetY = y + dy;
        const zoneId = selectorZoneAt(targetX, targetY);
        if (zoneId === 0) continue;
        resolvedOffsetChecks += 1;
        uniqueCandidateCoordinates.add(`${targetX},${targetY}`);
        perZoneOffsetChecks[zoneId] =
          (perZoneOffsetChecks[zoneId] ?? 0) + 1;
        if (!distinctCentersTouchingZone[zoneId]) {
          distinctCentersTouchingZone[zoneId] = new Set();
        }
        distinctCentersTouchingZone[zoneId].add(`${x},${y}`);
        if (Object.hasOwn(externalCoordinates, zoneId)) {
          externalCoordinates[zoneId].add(`${targetX},${targetY}`);
        }
      }
      cellIndex += 1;
    }
  }

  const memberCells = neighborCount - 31;
  const expectedCoverage = {
    directMapped: directCount,
    firstNeighborByZone: Object.entries(neighborCounts)
      .map(([zoneId, cells]) => ({ cells, zoneId: Number(zoneId) }))
      .sort((left, right) => left.zoneId - right.zoneId),
    firstNeighborMemberCells: memberCells,
    firstNeighborRecovered: neighborCount,
    firstNeighborZone405: neighborCounts[405] ?? 0,
    firstNeighborZone406: neighborCounts[406] ?? 0,
    noCandidate: emptyCount,
    unmapped: 960 - directCount,
  };
  if (
    !stableEqual(model.coverage, EXPECTED_COVERAGE)
    || !stableEqual(expectedCoverage, EXPECTED_COVERAGE)
    || directCount !== 500
    || neighborCount !== 279
    || emptyCount !== 181
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 coverage 统计与重算或冻结计数不一致',
      {
        expected: EXPECTED_COVERAGE,
        model: model.coverage,
        recomputed: expectedCoverage,
      },
    );
  }
  if (
    !stableEqual(sortedObject(directCounts), {
      200: 100,
      201: 100,
      202: 100,
      203: 100,
      204: 100,
    })
    || !stableEqual(sortedObject(neighborCounts), {
      200: 71,
      201: 26,
      202: 35,
      203: 35,
      204: 81,
      405: 31,
    })
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 分区分辨率计数漂移',
      {
        directCounts: sortedObject(directCounts),
        neighborCounts: sortedObject(neighborCounts),
      },
    );
  }

  const full = model.fullCandidateModel;
  requirePlainObject(
    full,
    'E202 fullCandidateModel',
    'ZONE299_MOSAIC_E202_INVALID',
  );
  const recomputedFullScalars = {
    evaluatedCenters: 960,
    offsetCount: offsets.length,
    totalOffsetChecks: 960 * offsets.length,
    resolvedOffsetChecks,
    unresolvedOffsetChecks: 960 * offsets.length - resolvedOffsetChecks,
    uniqueCandidateCoordinates: uniqueCandidateCoordinates.size,
    perCenterUniqueCandidateCountDistribution:
      sortedObject(candidateCountDistribution),
  };
  for (const [key, expectedValue] of Object.entries(
    EXPECTED_FULL_CANDIDATE_SCALARS,
  )) {
    if (!stableEqual(recomputedFullScalars[key], expectedValue)) {
      mosaicError(
        'ZONE299_MOSAIC_E202_DRIFT',
        `E202 全候选重算 ${key} 与冻结值不一致`,
        {
          key,
          expected: expectedValue,
          actual: recomputedFullScalars[key],
        },
      );
    }
    if (!stableEqual(full[key], expectedValue)) {
      mosaicError(
        'ZONE299_MOSAIC_E202_DRIFT',
        `E202 fullCandidateModel.${key} 发生漂移`,
        {
          key,
          expected: expectedValue,
          actual: full[key],
        },
      );
    }
  }

  const recomputedPerZone = SELECTOR_ZONE_SPECS.map((spec) => ({
    distinctCentersTouchingZone:
      distinctCentersTouchingZone[spec.zoneId]?.size ?? 0,
    offsetChecks: perZoneOffsetChecks[spec.zoneId] ?? 0,
    zoneId: spec.zoneId,
  })).sort((left, right) => left.zoneId - right.zoneId);
  if (!stableEqual(full.perZoneOffsetChecks, recomputedPerZone)) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 fullCandidateModel.perZoneOffsetChecks 与重算不一致',
      {
        expected: recomputedPerZone,
        actual: full.perZoneOffsetChecks,
      },
    );
  }
  for (const zoneId of ZONE_299_EXTERNAL_CANDIDATE_ZONE_IDS) {
    const key = String(zoneId);
    const coordinates = [...externalCoordinates[zoneId]]
      .map((entry) => entry.split(',').map(Number))
      .sort((left, right) => (
        left[0] - right[0] || left[1] - right[1]
      ));
    const actual = full.externalCandidateCoordinates?.[key];
    if (
      !actual
      || actual.count !== coordinates.length
      || actual.xMin !== coordinates[0]?.[0]
      || actual.xMax !== coordinates.at(-1)?.[0]
      || actual.yMin !== Math.min(...coordinates.map((entry) => entry[1]))
      || actual.yMax !== Math.max(...coordinates.map((entry) => entry[1]))
      || !stableEqual(actual.coordinates, coordinates)
    ) {
      mosaicError(
        'ZONE299_MOSAIC_E202_DRIFT',
        `E202 externalCandidateCoordinates[${zoneId}] 重算不一致`,
        { zoneId, expected: coordinates, actual },
      );
    }
  }

  const firstForeignHit = validateFirstForeignHit(model, recomputedCells);
  if (
    !stableEqual(model.slotLifecycle?.scenarios?.memberRecoveryFirstHit?.center, [
      1009,
      1002,
    ])
    || model.slotLifecycle.scenarios.memberRecoveryFirstHit
      .expectedFirstOffsetIndex !== 21
    || !stableEqual(
      model.slotLifecycle.scenarios.memberRecoveryFirstHit.expectedTarget,
      [1012, 1002],
    )
    || model.slotLifecycle.scenarios.memberRecoveryFirstHit.expectedZoneId
      !== 203
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 memberRecoveryFirstHit 与冻结合同不一致',
    );
  }
  if (
    !stableEqual(model.slotLifecycle?.scenarios?.noCandidate?.center, [
      992,
      1002,
    ])
  ) {
    mosaicError(
      'ZONE299_MOSAIC_E202_DRIFT',
      'E202 noCandidate 场景中心与冻结合同不一致',
    );
  }

  return Object.freeze({
    cells: Object.freeze(recomputedCells),
    offsets: Object.freeze(offsets.map((entry) => Object.freeze([...entry]))),
    directCount,
    neighborCount,
    emptyCount,
    firstForeignHit,
  });
}

function normalizeImageFile(file, label) {
  requirePlainObject(file, label, 'ZONE299_MOSAIC_SOURCE_INVALID');
  if (typeof file.path !== 'string' || file.path.trim() === '') {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_INVALID',
      `${label}.path 必须是非空字符串`,
    );
  }
  if (!Number.isInteger(file.bytes) || file.bytes <= 0) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_INVALID',
      `${label}.bytes 必须是正整数`,
      { bytes: file.bytes },
    );
  }
  if (typeof file.sha256 !== 'string' || !/^[0-9a-f]{64}$/u.test(file.sha256)) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_INVALID',
      `${label}.sha256 必须是 64 位小写十六进制`,
      { sha256: file.sha256 },
    );
  }
  return Object.freeze({
    path: file.path,
    bytes: file.bytes,
    sha256: file.sha256,
  });
}

function normalizeSourceZoneMap(rawMap, spec) {
  const label = `zoneMap[${spec.zoneId}]`;
  requirePlainObject(rawMap, label, 'ZONE299_MOSAIC_SOURCE_INVALID');
  if (!rawMap.sourceBounds) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_BOUNDS_INVALID',
      `${label} 缺少 sourceBounds`,
    );
  }
  const sourceBounds = normalizeRect(
    rawMap.sourceBounds,
    `${label}.sourceBounds`,
  );
  if (!stableEqual(sourceBounds, spec.sourceBounds)) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_BOUNDS_INVALID',
      `${label}.sourceBounds 与 zones.txt/E202 冻结矩形不一致`,
      { expected: spec.sourceBounds, actual: sourceBounds },
    );
  }
  const basePng = rawMap.basePng;
  requirePlainObject(
    basePng,
    `${label}.basePng`,
    'ZONE299_MOSAIC_SOURCE_INVALID',
  );
  requirePlainObject(
    basePng.header,
    `${label}.basePng.header`,
    'ZONE299_MOSAIC_SOURCE_INVALID',
  );
  const width = requireInteger(
    basePng.header.width,
    `${label}.basePng.header.width`,
    'ZONE299_MOSAIC_SOURCE_INVALID',
  );
  const height = requireInteger(
    basePng.header.height,
    `${label}.basePng.header.height`,
    'ZONE299_MOSAIC_SOURCE_INVALID',
  );
  if (width !== 1024 || height !== 1024) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_INVALID',
      `${label} 底图必须是冻结的 1024x1024 base PNG`,
      { width, height },
    );
  }
  if (typeof basePng.entryName !== 'string' || basePng.entryName === '') {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_INVALID',
      `${label}.basePng.entryName 必须是非空字符串`,
    );
  }
  return Object.freeze({
    zoneId: spec.zoneId,
    sourceBounds,
    image: Object.freeze({
      entryName: basePng.entryName,
      file: normalizeImageFile(
        basePng.file,
        `${label}.basePng.file`,
      ),
      width,
      height,
    }),
  });
}

function normalizeSourceZones(zoneMaps, clientMap = null) {
  const maps = zoneMaps ?? clientMap?.maps;
  if (!Array.isArray(maps)) {
    mosaicError(
      'ZONE299_MOSAIC_SOURCE_MISSING',
      '必须提供包含 200..204/405 base PNG 与 sourceBounds 的 zoneMaps 数组',
    );
  }
  const mapById = new Map();
  for (let index = 0; index < maps.length; index += 1) {
    const rawMap = maps[index];
    requirePlainObject(
      rawMap,
      `zoneMaps[${index}]`,
      'ZONE299_MOSAIC_SOURCE_INVALID',
    );
    const rawId = rawMap.id ?? rawMap.zoneId ?? rawMap.sourceZoneId;
    const zoneId = Number(rawId);
    if (!Number.isInteger(zoneId) || zoneId <= 0) {
      mosaicError(
        'ZONE299_MOSAIC_SOURCE_INVALID',
        `zoneMaps[${index}] 缺少有效 Zone ID`,
        { rawId },
      );
    }
    if (mapById.has(zoneId)) {
      mosaicError(
        'ZONE299_MOSAIC_SOURCE_INVALID',
        `zoneMaps 包含重复 Zone ${zoneId}`,
      );
    }
    mapById.set(zoneId, rawMap);
  }
  const specsById = new Map(
    SELECTOR_ZONE_SPECS.map((spec) => [spec.zoneId, spec]),
  );
  const sourceZones = ZONE_299_REQUIRED_SOURCE_ZONE_IDS.map((zoneId) => {
    const rawMap = mapById.get(zoneId);
    if (!rawMap) {
      mosaicError(
        'ZONE299_MOSAIC_SOURCE_MISSING',
        `缺少必需的源 Zone ${zoneId} base PNG 映射`,
        { zoneId },
      );
    }
    return normalizeSourceZoneMap(rawMap, specsById.get(zoneId));
  });
  const unusedCandidateZones = ZONE_299_UNUSED_CANDIDATE_ZONE_IDS.map(
    (zoneId) => {
      const rawMap = mapById.get(zoneId);
      return Object.freeze({
        zoneId,
        firstHitCells: 0,
        archivedBaseMap: rawMap
          ? normalizeSourceZoneMap(rawMap, specsById.get(zoneId))
          : null,
        runtimeVisibility: 'open',
      });
    },
  );
  return Object.freeze({
    byId: new Map(sourceZones.map((entry) => [entry.zoneId, entry])),
    sourceZones: Object.freeze(sourceZones),
    unusedCandidateZones: Object.freeze(unusedCandidateZones),
  });
}

export function zone299ChunkWorldRect(chunkX, chunkY) {
  requireInteger(
    chunkX,
    'chunkX',
    'ZONE299_MOSAIC_COORDINATE_INVALID',
  );
  requireInteger(
    chunkY,
    'chunkY',
    'ZONE299_MOSAIC_COORDINATE_INVALID',
  );
  const minX = (chunkX - 1000) * ZONE_299_CHUNK_WORLD_UNITS;
  const minY = (chunkY - 1000) * ZONE_299_CHUNK_WORLD_UNITS;
  return Object.freeze({
    minX,
    minY,
    maxX: minX + ZONE_299_CHUNK_WORLD_UNITS,
    maxY: minY + ZONE_299_CHUNK_WORLD_UNITS,
    width: ZONE_299_CHUNK_WORLD_UNITS,
    height: ZONE_299_CHUNK_WORLD_UNITS,
  });
}

function worldRectFromChunkRect(chunkRect) {
  return Object.freeze({
    minX: (chunkRect.xMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
    minY: (chunkRect.yMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
    maxX: (chunkRect.xMaxExclusive - 1000)
      * ZONE_299_CHUNK_WORLD_UNITS,
    maxY: (chunkRect.yMaxExclusive - 1000)
      * ZONE_299_CHUNK_WORLD_UNITS,
    width: chunkRect.width * ZONE_299_CHUNK_WORLD_UNITS,
    height: chunkRect.height * ZONE_299_CHUNK_WORLD_UNITS,
  });
}

function chunkRectFromOrigin(xMin, yMin, width, height) {
  return Object.freeze({
    xMin,
    yMin,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
    width,
    height,
  });
}

export function zone299TargetRects({
  targetChunk,
  sourceBounds,
  imageWidth = 1024,
  imageHeight = 1024,
}) {
  if (
    !targetChunk
    || !Number.isInteger(targetChunk.x)
    || !Number.isInteger(targetChunk.y)
  ) {
    mosaicError(
      'ZONE299_MOSAIC_COORDINATE_INVALID',
      'targetChunk 必须包含整数 x/y',
    );
  }
  const targetWorldRect = zone299ChunkWorldRect(
    targetChunk.x,
    targetChunk.y,
  );
  return targetRectsFromWorldRect(
    targetWorldRect,
    normalizeRect(sourceBounds ?? {}, 'sourceBounds'),
    requireInteger(
      imageWidth,
      'imageWidth',
      'ZONE299_MOSAIC_SOURCE_INVALID',
    ),
    requireInteger(
      imageHeight,
      'imageHeight',
      'ZONE299_MOSAIC_SOURCE_INVALID',
    ),
  );
}

function normalizeZero(value) {
  return Object.is(value, -0) ? 0 : value;
}

function targetRectsFromWorldRect(
  targetWorldRect,
  sourceBounds,
  imageWidth,
  imageHeight,
) {
  if (
    targetWorldRect.minX < sourceBounds.minX
    || targetWorldRect.minY < sourceBounds.minY
    || targetWorldRect.maxX > sourceBounds.maxX
    || targetWorldRect.maxY > sourceBounds.maxY
  ) {
    mosaicError(
      'ZONE299_MOSAIC_TARGET_OUT_OF_BOUNDS',
      '目标 chunk 超出源 Zone 底图边界',
      { targetWorldRect, sourceBounds },
    );
  }
  const localMinX = targetWorldRect.minX - sourceBounds.minX;
  const localMinY = targetWorldRect.minY - sourceBounds.minY;
  const localMaxX = targetWorldRect.maxX - sourceBounds.minX;
  const localMaxY = targetWorldRect.maxY - sourceBounds.minY;
  const targetZoneLocalRect = Object.freeze({
    minX: normalizeZero(localMinX),
    minY: normalizeZero(localMinY),
    maxX: normalizeZero(localMaxX),
    maxY: normalizeZero(localMaxY),
    width: normalizeZero(localMaxX - localMinX),
    height: normalizeZero(localMaxY - localMinY),
  });
  const u0 = normalizeZero(localMinX / sourceBounds.width);
  const v0 = normalizeZero(localMinY / sourceBounds.height);
  const u1 = normalizeZero(localMaxX / sourceBounds.width);
  const v1 = normalizeZero(localMaxY / sourceBounds.height);
  if (
    u0 < 0
    || v0 < 0
    || u1 > 1
    || v1 > 1
    || u1 <= u0
    || v1 <= v0
  ) {
    mosaicError(
      'ZONE299_MOSAIC_TARGET_OUT_OF_BOUNDS',
      '目标 UV 矩形超出 [0,1]',
      { u0, v0, u1, v1 },
    );
  }
  const targetZoneNormalizedRect = Object.freeze({
    u0,
    v0,
    u1,
    v1,
  });
  const targetImagePixelRect = Object.freeze({
    x0: normalizeZero(u0 * imageWidth),
    y0: normalizeZero(v0 * imageHeight),
    x1: normalizeZero(u1 * imageWidth),
    y1: normalizeZero(v1 * imageHeight),
    width: normalizeZero(
      (targetZoneLocalRect.width / sourceBounds.width) * imageWidth,
    ),
    height: normalizeZero(
      (targetZoneLocalRect.height / sourceBounds.height) * imageHeight,
    ),
  });
  return Object.freeze({
    targetWorldRect,
    targetZoneLocalRect,
    targetZoneNormalizedRect,
    targetImagePixelRect,
  });
}

function buildExactCells(e202, sourceZones) {
  const idByCoord = new Map();
  const cells = e202.cells.map((cell, index) => {
    const centerWorldRect = zone299ChunkWorldRect(cell.x, cell.y);
    const sourceZoneId = cell.firstNeighborZone;
    const resolution = cell.resolution;
    let selectorOffset = null;
    let targetChunk = null;
    let targetWorldRect = null;
    let targetZoneLocalRect = null;
    let targetZoneNormalizedRect = null;
    let targetImagePixelRect = null;
    let renderOwner = 'terrain-fallback';
    let terrainFallback = Object.freeze({
      kind: 'terrain-fallback/no-owner',
      reason: 'no-selector-candidate-across-37-offsets',
    });

    if (resolution !== 'empty') {
      const offset = e202.offsets[cell.firstNeighborOffsetIndex];
      selectorOffset = Object.freeze({
        index: cell.firstNeighborOffsetIndex,
        dx: offset[0],
        dy: offset[1],
      });
      targetChunk = Object.freeze({
        x: cell.firstNeighborTarget[0],
        y: cell.firstNeighborTarget[1],
      });
      const spec = sourceZones.byId.get(sourceZoneId);
      const rects = targetRectsFromWorldRect(
        zone299ChunkWorldRect(targetChunk.x, targetChunk.y),
        spec.sourceBounds,
        spec.image.width,
        spec.image.height,
      );
      targetWorldRect = rects.targetWorldRect;
      targetZoneLocalRect = rects.targetZoneLocalRect;
      targetZoneNormalizedRect = rects.targetZoneNormalizedRect;
      targetImagePixelRect = rects.targetImagePixelRect;
      renderOwner = 'source-zone';
      terrainFallback = null;
    }

    const normalizedCell = Object.freeze({
      index,
      centerChunk: Object.freeze({ x: cell.x, y: cell.y }),
      centerWorldRect,
      resolution,
      sourceZoneId,
      targetChunk,
      targetWorldRect,
      targetZoneLocalRect,
      targetZoneNormalizedRect,
      targetImagePixelRect,
      selectorOffset,
      candidateCount: cell.candidateCount,
      candidateZoneIds: Object.freeze([...cell.candidateZones]),
      renderOwner,
      terrainFallback,
      occupancyClaim: false,
    });
    idByCoord.set(`${cell.x},${cell.y}`, normalizedCell);
    return normalizedCell;
  });
  return Object.freeze({
    cells: Object.freeze(cells),
    idByCoord,
  });
}

function greedyTileGroup(coords, keyByCoord, key) {
  if (coords.length === 0) return [];
  const xMin = Math.min(...coords.map((entry) => entry.x));
  const xMax = Math.max(...coords.map((entry) => entry.x));
  const yMin = Math.min(...coords.map((entry) => entry.y));
  const yMax = Math.max(...coords.map((entry) => entry.y));
  const members = new Set(coords.map((entry) => `${entry.x},${entry.y}`));
  const visited = new Set();
  const rectangles = [];
  for (let y = yMin; y <= yMax; y += 1) {
    for (let x = xMin; x <= xMax; x += 1) {
      const startKey = `${x},${y}`;
      if (!members.has(startKey) || visited.has(startKey)) continue;
      if (keyByCoord.get(startKey) !== key) continue;
      let width = 1;
      while (x + width <= xMax) {
        const nextKey = `${x + width},${y}`;
        if (
          !members.has(nextKey)
          || visited.has(nextKey)
          || keyByCoord.get(nextKey) !== key
        ) {
          break;
        }
        width += 1;
      }
      let height = 1;
      while (y + height <= yMax) {
        let rowMatches = true;
        for (let offsetX = 0; offsetX < width; offsetX += 1) {
          const nextKey = `${x + offsetX},${y + height}`;
          if (
            !members.has(nextKey)
            || visited.has(nextKey)
            || keyByCoord.get(nextKey) !== key
          ) {
            rowMatches = false;
            break;
          }
        }
        if (!rowMatches) break;
        height += 1;
      }
      for (let offsetY = 0; offsetY < height; offsetY += 1) {
        for (let offsetX = 0; offsetX < width; offsetX += 1) {
          visited.add(`${x + offsetX},${y + offsetY}`);
        }
      }
      rectangles.push({
        xMin: x,
        yMin: y,
        width,
        height,
        cellCount: width * height,
        key,
      });
    }
  }
  return rectangles;
}

function buildPatches(cells, sourceZones, offsets) {
  const grouped = new Map();
  for (const cell of cells) {
    if (cell.renderOwner !== 'source-zone') continue;
    const key = `${cell.sourceZoneId}:${cell.selectorOffset.index}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push({
      x: cell.centerChunk.x,
      y: cell.centerChunk.y,
    });
  }
  const orderedGroups = [...grouped.entries()]
    .map(([key, coords]) => {
      const [sourceZoneId, offsetIndex] = key.split(':').map(Number);
      return { key, coords, sourceZoneId, offsetIndex };
    })
    .sort((left, right) => (
      left.sourceZoneId - right.sourceZoneId
      || left.offsetIndex - right.offsetIndex
    ));
  const patches = [];
  for (const group of orderedGroups) {
    const rectangles = greedyTileGroup(
      group.coords,
      new Map(group.coords.map((entry) => [
        `${entry.x},${entry.y}`,
        group.key,
      ])),
      group.key,
    );
    const spec = sourceZones.byId.get(group.sourceZoneId);
    const [dx, dy] = offsets[group.offsetIndex];
    for (const rectangle of rectangles) {
      const centerChunkRect = chunkRectFromOrigin(
        rectangle.xMin,
        rectangle.yMin,
        rectangle.width,
        rectangle.height,
      );
      const centerWorldRect = worldRectFromChunkRect(centerChunkRect);
      const targetChunkRect = chunkRectFromOrigin(
        rectangle.xMin + dx,
        rectangle.yMin + dy,
        rectangle.width,
        rectangle.height,
      );
      const targetWorldRect = worldRectFromChunkRect(targetChunkRect);
      const rects = targetRectsFromWorldRect(
        targetWorldRect,
        spec.sourceBounds,
        spec.image.width,
        spec.image.height,
      );
      patches.push({
        patchId: `P${String(patches.length + 1).padStart(3, '0')}`,
        sourceZoneId: group.sourceZoneId,
        resolution: group.offsetIndex === 0 ? 'direct' : 'neighbor',
        selectorOffset: {
          index: group.offsetIndex,
          dx,
          dy,
        },
        centerChunkRect,
        centerWorldRect,
        targetChunkRect,
        targetWorldRect: rects.targetWorldRect,
        targetZoneLocalRect: rects.targetZoneLocalRect,
        targetZoneNormalizedRect: rects.targetZoneNormalizedRect,
        targetImagePixelRect: rects.targetImagePixelRect,
        cellCount: rectangle.cellCount,
        coveredWorldArea:
          rectangle.cellCount * ZONE_299_CHUNK_WORLD_UNITS ** 2,
        occupancyClaim: false,
      });
    }
  }
  return Object.freeze(patches);
}

function buildTerrainFallbackRegions(cells) {
  const coords = cells
    .filter((cell) => cell.renderOwner === 'terrain-fallback')
    .map((cell) => ({
      x: cell.centerChunk.x,
      y: cell.centerChunk.y,
    }));
  const key = 'terrain-fallback/no-owner';
  const keyByCoord = new Map(coords.map((entry) => [
    `${entry.x},${entry.y}`,
    key,
  ]));
  return Object.freeze(greedyTileGroup(coords, keyByCoord, key).map(
    (rectangle, index) => {
      const centerChunkRect = chunkRectFromOrigin(
        rectangle.xMin,
        rectangle.yMin,
        rectangle.width,
        rectangle.height,
      );
      return Object.freeze({
        regionId: `F${String(index + 1).padStart(3, '0')}`,
        kind: key,
        renderOwner: 'terrain-fallback',
        reason: 'no-selector-candidate-across-37-offsets',
        centerChunkRect,
        centerWorldRect: worldRectFromChunkRect(centerChunkRect),
        cellCount: rectangle.cellCount,
        coveredWorldArea:
          rectangle.cellCount * ZONE_299_CHUNK_WORLD_UNITS ** 2,
        occupancyClaim: false,
      });
    },
  ));
}

function summarizePlan(cells, patches, terrainFallbackRegions, modelSummary) {
  const resolutionCounts = {
    direct: 0,
    neighbor: 0,
    empty: 0,
  };
  const sourceZoneCellCounts = {};
  const sourceZoneDirectCounts = {};
  const sourceZoneNeighborCounts = {};
  const uniqueTargets = new Set();
  for (const cell of cells) {
    resolutionCounts[cell.resolution] += 1;
    if (cell.sourceZoneId !== 0) {
      incrementCounter(sourceZoneCellCounts, cell.sourceZoneId);
      if (cell.resolution === 'direct') {
        incrementCounter(sourceZoneDirectCounts, cell.sourceZoneId);
      } else {
        incrementCounter(sourceZoneNeighborCounts, cell.sourceZoneId);
      }
      uniqueTargets.add(`${cell.targetChunk.x},${cell.targetChunk.y}`);
    }
  }
  const patchesByZone = {};
  const patchCellsByZone = {};
  for (const patch of patches) {
    incrementCounter(patchesByZone, patch.sourceZoneId);
    incrementCounter(patchCellsByZone, patch.sourceZoneId, patch.cellCount);
  }
  const renderableCells =
    resolutionCounts.direct + resolutionCounts.neighbor;
  const worldArea =
    ZONE_299_PARENT_CHUNK_GRID.width
    * ZONE_299_PARENT_CHUNK_GRID.height
    * ZONE_299_CHUNK_WORLD_UNITS ** 2;
  const coveredWorldArea =
    renderableCells * ZONE_299_CHUNK_WORLD_UNITS ** 2;
  const terrainFallbackWorldArea =
    resolutionCounts.empty * ZONE_299_CHUNK_WORLD_UNITS ** 2;
  const externalCandidateHits = {
    405: sourceZoneCellCounts[405] ?? 0,
    406: sourceZoneCellCounts[406] ?? 0,
  };
  return Object.freeze({
    cells: cells.length,
    renderableCells,
    resolutionCounts: Object.freeze(resolutionCounts),
    sourceZoneCellCounts: Object.freeze(sortedObject(sourceZoneCellCounts)),
    sourceZoneDirectCounts: Object.freeze(
      sortedObject(sourceZoneDirectCounts),
    ),
    sourceZoneNeighborCounts: Object.freeze(
      sortedObject(sourceZoneNeighborCounts),
    ),
    patchCount: patches.length,
    patchesByZone: Object.freeze(sortedObject(patchesByZone)),
    patchCellsByZone: Object.freeze(sortedObject(patchCellsByZone)),
    terrainFallbackRegionCount: terrainFallbackRegions.length,
    terrainFallbackCells: resolutionCounts.empty,
    selectedUniqueTargetCoordinates: uniqueTargets.size,
    candidateCoordinateUniverse:
      ZONE_299_MOSAIC_EXPECTED_COUNTS.candidateCoordinateUniverse,
    worldArea,
    coveredWorldArea,
    terrainFallbackWorldArea,
    coveredAreaRatio: normalizeZero(coveredWorldArea / worldArea),
    firstForeignHit: Object.freeze({
      centerChunk: Object.freeze({
        x: modelSummary.firstForeignHit.center[0],
        y: modelSummary.firstForeignHit.center[1],
      }),
      offsetIndex: modelSummary.firstForeignHit.offsetIndex,
      targetChunk: Object.freeze({
        x: modelSummary.firstForeignHit.target[0],
        y: modelSummary.firstForeignHit.target[1],
      }),
      sourceZoneId: modelSummary.firstForeignHit.zoneId,
    }),
    externalCandidateHits: Object.freeze(externalCandidateHits),
    occupancyClaim: false,
    slotResidencyClaimed: false,
    drawGateClaimed: false,
    pixelParityClaimed: false,
  });
}

export function computeZone299ChunkMosaicPlanDigest(plan) {
  requirePlainObject(
    plan,
    'Zone 299 chunk mosaic plan',
    'ZONE299_MOSAIC_PLAN_INVALID',
  );
  const core = { ...plan };
  delete core.integrity;
  return sha256Hex(canonicalJson(core));
}

export function assertZone299ChunkMosaicPlanIntegrity(plan) {
  requirePlainObject(
    plan,
    'Zone 299 chunk mosaic plan',
    'ZONE299_MOSAIC_PLAN_INVALID',
  );
  if (
    plan.integrity?.algorithm !== 'sha256'
    || plan.integrity?.scope !== 'canonical-json(plan-without-integrity.v1)'
    || typeof plan.integrity?.digest !== 'string'
  ) {
    mosaicError(
      'ZONE299_MOSAIC_PLAN_INVALID',
      'mosaic plan integrity 字段无效',
    );
  }
  const actual = computeZone299ChunkMosaicPlanDigest(plan);
  if (actual !== plan.integrity.digest) {
    mosaicError(
      'ZONE299_MOSAIC_PLAN_INTEGRITY_MISMATCH',
      'mosaic plan 内容摘要不匹配',
      { expected: plan.integrity.digest, actual },
    );
  }
  return Object.freeze({
    passed: true,
    algorithm: 'sha256',
    digest: actual,
  });
}

export function buildZone299ChunkMosaicPlan({
  model,
  zoneMaps,
  clientMap = null,
} = {}) {
  const e202 = validateE202Model(model);
  const sourceZones = normalizeSourceZones(zoneMaps, clientMap);
  const { cells, idByCoord } = buildExactCells(e202, sourceZones);
  if (
    idByCoord.size !== 960
    || cells.some((cell, index) => cell.index !== index)
  ) {
    mosaicError(
      'ZONE299_MOSAIC_PLAN_INVALID',
      '960 格 exact-cell 索引或坐标唯一性不变量失败',
    );
  }
  const patches = buildPatches(cells, sourceZones, e202.offsets);
  const terrainFallbackRegions = buildTerrainFallbackRegions(cells);
  const summary = summarizePlan(
    cells,
    patches,
    terrainFallbackRegions,
    e202,
  );
  const core = {
    schema: ZONE_299_CHUNK_MOSAIC_SCHEMA,
    mode: ZONE_299_CHUNK_MOSAIC_MODE,
    parentZoneId: ZONE_299_PARENT_ZONE_ID,
    evidenceContract: {
      evidenceId: 'E202',
      modelSchema: model.schema,
      modelRound: model.round,
      staticOnly: true,
      runtimeClaim: false,
      originalParityClaimed: false,
    },
    coordinateContract: {
      chunkWorldUnits: ZONE_299_CHUNK_WORLD_UNITS,
      worldBounds: ZONE_299_PARENT_BOUNDS,
      chunkGrid: ZONE_299_PARENT_CHUNK_GRID,
      centerFormula: {
        minX: '(chunkX - 1000) * 500',
        minY: '(chunkY - 1000) * 500',
        maxX: 'minX + 500',
        maxY: 'minY + 500',
      },
      orientation: 'world-y-down',
      baseMapUvSet: 0,
      uvFormula: {
        u0: '(targetWorld.minX - sourceBounds.minX) / sourceBounds.width',
        v0: '(targetWorld.minY - sourceBounds.minY) / sourceBounds.height',
        u1: '(targetWorld.maxX - sourceBounds.minX) / sourceBounds.width',
        v1: '(targetWorld.maxY - sourceBounds.minY) / sourceBounds.height',
      },
      imagePixelFormula: {
        x0: 'u0 * imageWidth',
        y0: 'v0 * imageHeight',
        x1: 'u1 * imageWidth',
        y1: 'v1 * imageHeight',
      },
      note:
        '1024px/10 chunks is 102.4px per chunk; pixel rects are fractional '
        + 'texture-sampling boundaries, not integer crop tiles.',
    },
    neighborTable: {
      count: e202.offsets.length,
      sha256: ZONE_299_NEIGHBOR_TABLE_SHA256,
      virtualAddress: ZONE_299_NEIGHBOR_TABLE_VIRTUAL_ADDRESS,
      offsets: e202.offsets,
    },
    sourceZones: sourceZones.sourceZones,
    unusedCandidateZones: sourceZones.unusedCandidateZones,
    cells,
    patches,
    terrainFallbackRegions,
    summary,
    boundaries: ZONE_299_MOSAIC_BOUNDARIES,
  };
  const digest = sha256Hex(canonicalJson(core));
  const plan = {
    ...core,
    integrity: {
      algorithm: 'sha256',
      scope: 'canonical-json(plan-without-integrity.v1)',
      digest,
    },
  };
  return deepFreeze(plan);
}

export function serializeZone299ChunkMosaicPlan(plan) {
  assertZone299ChunkMosaicPlanIntegrity(plan);
  return `${JSON.stringify(plan, null, 2)}\n`;
}
