export const ZONE299_WATER_RUNTIME_SCHEMA =
  'gayax.zone299-water-runtime.v1';
export const ZONE299_WATER_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const ZONE299_WATER_WORLD_SCALE =
  1 / ZONE299_WATER_CLIENT_UNITS_PER_WORLD_UNIT;
export const ZONE299_WATER_SOURCE_ZONE_IDS = Object.freeze([
  200,
  201,
  202,
  203,
  204,
]);
export const ZONE299_WATER_PRESERVED_PARTIAL_NIF_IDS = Object.freeze([
  'w202',
  'w203',
]);
export const ZONE299_WATER_PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});
export const ZONE299_WATER_PARENT_LOCAL_SHIFT = Object.freeze({
  x: 4000,
  y: -1000,
});
export const ZONE299_WATER_GRID_SIZE = 641;
export const ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL = -10000;
export const ZONE299_WATER_AUXILIARY_RETURN_CODES = Object.freeze({
  f: 4,
  w: 1,
});

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeMatrix(matrix) {
  if (
    !Array.isArray(matrix)
    || matrix.length !== 16
    || !matrix.every(Number.isFinite)
  ) {
    throw new TypeError('Zone 299 water worldMatrix must contain 16 finite numbers');
  }
  return matrix;
}

function normalizePoint(point) {
  const x = finiteNumber(point?.x);
  const y = finiteNumber(point?.y);
  const z = finiteNumber(point?.z);
  if (x === null || y === null || z === null) {
    throw new TypeError('Zone 299 water point must contain finite x/y/z');
  }
  return { x, y, z };
}

export function transformZone299WaterPoint(point, worldMatrix) {
  const source = normalizePoint(point);
  const matrix = normalizeMatrix(worldMatrix);
  const serverWorldX = (
    matrix[0] * source.x
    + matrix[1] * source.y
    + matrix[2] * source.z
    + matrix[3]
  ) * ZONE299_WATER_WORLD_SCALE;
  const serverWorldY = (
    matrix[4] * source.x
    + matrix[5] * source.y
    + matrix[6] * source.z
    + matrix[7]
  ) * ZONE299_WATER_WORLD_SCALE;
  const serverWorldZ = (
    matrix[8] * source.x
    + matrix[9] * source.y
    + matrix[10] * source.z
    + matrix[11]
  ) * ZONE299_WATER_WORLD_SCALE;
  return {
    serverWorld: Object.freeze({
      x: serverWorldX,
      y: serverWorldY,
      z: serverWorldZ,
    }),
    parentLocal: Object.freeze({
      x: serverWorldX + ZONE299_WATER_PARENT_LOCAL_SHIFT.x,
      y: serverWorldY + ZONE299_WATER_PARENT_LOCAL_SHIFT.y,
      z: serverWorldZ,
    }),
  };
}

export function resolveZone299PartialOutsideRuntimePolicy({
  modernZoneId,
  nifId,
  placementStatus,
  requiresDynamicVerification = false,
} = {}) {
  const preserved = (
    Number(modernZoneId) === 299
    && ZONE299_WATER_PRESERVED_PARTIAL_NIF_IDS.includes(String(nifId))
    && placementStatus === 'partial-outside-modern-zone'
    && requiresDynamicVerification !== true
  );
  return {
    schema: ZONE299_WATER_RUNTIME_SCHEMA,
    preserved,
    runtimeEligible: preserved,
    evidenceRef: preserved ? 'E203-R02' : null,
    policy: preserved
      ? 'preserve-unclipped-zone299-partial-geometry'
      : 'no-zone299-partial-geometry-exemption',
    clippingPolicy: preserved
      ? 'preserve-source-geometry-without-clipping'
      : null,
    geometryClipped: false,
  };
}

function normalizeBounds(bounds) {
  const minX = finiteNumber(bounds?.minX);
  const minY = finiteNumber(bounds?.minY);
  const maxX = finiteNumber(bounds?.maxX);
  const maxY = finiteNumber(bounds?.maxY);
  if (
    minX === null
    || minY === null
    || maxX === null
    || maxY === null
    || maxX <= minX
    || maxY <= minY
  ) {
    throw new TypeError('Zone 299 water child bounds are invalid');
  }
  return { minX, minY, maxX, maxY };
}

const validatedWaterGrids = new WeakSet();

function normalizeGrid(grid) {
  const expectedLength = ZONE299_WATER_GRID_SIZE ** 2;
  if (
    (!Array.isArray(grid) && !ArrayBuffer.isView(grid))
    || grid.length !== expectedLength
  ) {
    return null;
  }
  if (validatedWaterGrids.has(grid)) return grid;
  for (let index = 0; index < expectedLength; index += 1) {
    if (!Number.isFinite(Number(grid[index]))) return null;
  }
  validatedWaterGrids.add(grid);
  return grid;
}

function sampleGrid(grid, worldX, worldY, bounds) {
  const normalizedGrid = normalizeGrid(grid);
  if (!normalizedGrid) return null;
  if (
    worldX < bounds.minX
    || worldX > bounds.maxX
    || worldY < bounds.minY
    || worldY > bounds.maxY
  ) {
    return null;
  }
  const gridX = (
    (worldX - bounds.minX) / (bounds.maxX - bounds.minX)
  ) * (ZONE299_WATER_GRID_SIZE - 1);
  const gridY = (
    (worldY - bounds.minY) / (bounds.maxY - bounds.minY)
  ) * (ZONE299_WATER_GRID_SIZE - 1);
  const x0 = gridX >= ZONE299_WATER_GRID_SIZE - 1
    ? ZONE299_WATER_GRID_SIZE - 2
    : Math.floor(gridX);
  const y0 = gridY >= ZONE299_WATER_GRID_SIZE - 1
    ? ZONE299_WATER_GRID_SIZE - 2
    : Math.floor(gridY);
  const tx = gridX - x0;
  const ty = gridY - y0;
  const stride = ZONE299_WATER_GRID_SIZE;
  const a = Number(normalizedGrid[y0 * stride + x0]);
  const b = Number(normalizedGrid[y0 * stride + x0 + 1]);
  const c = Number(normalizedGrid[(y0 + 1) * stride + x0]);
  const d = Number(normalizedGrid[(y0 + 1) * stride + x0 + 1]);
  return (
    a * (1 - tx) * (1 - ty)
    + b * tx * (1 - ty)
    + c * (1 - tx) * ty
    + d * tx * ty
  );
}

function worldHeightFromRaw(raw) {
  return (
    raw - 10000
  ) / ZONE299_WATER_CLIENT_UNITS_PER_WORLD_UNIT;
}

export function sampleZone299AuxiliarySupport({
  worldX,
  worldY,
  bounds,
  fPresence = 0,
  fGrid = null,
  wGrid = null,
} = {}) {
  const x = finiteNumber(worldX);
  const y = finiteNumber(worldY);
  const normalizedBounds = normalizeBounds(bounds);
  if (x === null || y === null) {
    throw new TypeError('Zone 299 water support sample coordinates are invalid');
  }
  const presenceByte = Math.trunc(Number(fPresence) || 0);
  let fallbackReason = presenceByte !== 0
    ? null
    : 'f-presence-absent';

  if (presenceByte !== 0) {
    const fRaw = sampleGrid(fGrid, x, y, normalizedBounds);
    if (fRaw === null) {
      fallbackReason = 'f-grid-invalid-or-out-of-bounds';
    } else if (fRaw > 0) {
      return {
        schema: ZONE299_WATER_RUNTIME_SCHEMA,
        valid: true,
        source: 'f',
        returnCode: ZONE299_WATER_AUXILIARY_RETURN_CODES.f,
        fallbackUsed: false,
        fallbackReason: null,
        raw: fRaw,
        height: worldHeightFromRaw(fRaw),
        sentinel: ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL,
      };
    } else {
      fallbackReason = 'f-sentinel-minus-10000';
    }
  }

  const wRaw = sampleGrid(wGrid, x, y, normalizedBounds);
  if (wRaw !== null && wRaw > 0) {
    return {
      schema: ZONE299_WATER_RUNTIME_SCHEMA,
      valid: true,
      source: 'w',
      returnCode: ZONE299_WATER_AUXILIARY_RETURN_CODES.w,
      fallbackUsed: true,
      fallbackReason,
      raw: wRaw,
      height: worldHeightFromRaw(wRaw),
      sentinel: ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL,
    };
  }
  return {
    schema: ZONE299_WATER_RUNTIME_SCHEMA,
    valid: false,
    source: 'w',
    returnCode: ZONE299_WATER_AUXILIARY_RETURN_CODES.w,
    fallbackUsed: true,
    fallbackReason: wRaw === null
      ? 'w-grid-invalid-or-out-of-bounds'
      : 'w-sentinel-minus-10000',
    raw: ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL,
    height: null,
    sentinel: ZONE299_WATER_AUXILIARY_HEIGHT_SENTINEL,
  };
}
