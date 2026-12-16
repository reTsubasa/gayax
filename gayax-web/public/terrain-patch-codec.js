export const TERRAIN_PATCH_MAGIC = 'G3TP';
export const TERRAIN_PATCH_VERSION = 1;
export const TERRAIN_PATCH_HEADER_BYTES = 32;
export const TERRAIN_PATCH_TILE_CELLS = 64;
export const TERRAIN_PATCH_VERTICES_PER_SIDE = 65;
export const TERRAIN_PATCH_HEIGHT_BYTES = 65 * 65 * 2;
export const TERRAIN_PATCH_FLAG_BYTES = 64 * 64;
export const TERRAIN_PATCH_BYTES =
  TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES + TERRAIN_PATCH_FLAG_BYTES;
export const TERRAIN_HEIGHT_BASE = 10000;
export const TERRAIN_HEIGHT_SCALE = 20;

function asBytes(input) {
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  throw new Error('地形切片必须是 ArrayBuffer 或 TypedArray');
}

export function decodeTerrainPatch(input) {
  const bytes = asBytes(input);
  if (bytes.byteLength !== TERRAIN_PATCH_BYTES) {
    throw new Error(
      `地形切片长度不符：${bytes.byteLength}，应为 ${TERRAIN_PATCH_BYTES}`,
    );
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  if (magic !== TERRAIN_PATCH_MAGIC) {
    throw new Error(`地形切片 magic 无效：${magic}`);
  }
  const version = view.getUint8(4);
  if (version !== TERRAIN_PATCH_VERSION) {
    throw new Error(`不支持的地形切片版本：${version}`);
  }
  const headerBytes = view.getUint8(5);
  const tileCells = view.getUint8(6);
  const flagsPerCell = view.getUint8(7);
  if (
    headerBytes !== TERRAIN_PATCH_HEADER_BYTES
    || tileCells !== TERRAIN_PATCH_TILE_CELLS
    || flagsPerCell !== 1
  ) {
    throw new Error('地形切片头配置不受支持');
  }
  const columns = view.getUint16(16, true);
  const rows = view.getUint16(18, true);
  const heightOffset = view.getUint32(20, true);
  const flagOffset = view.getUint32(24, true);
  const flagBytes = view.getUint32(28, true);
  if (
    columns !== TERRAIN_PATCH_VERTICES_PER_SIDE
    || rows !== TERRAIN_PATCH_VERTICES_PER_SIDE
    || heightOffset !== TERRAIN_PATCH_HEADER_BYTES
    || flagOffset !== TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES
    || flagBytes !== TERRAIN_PATCH_FLAG_BYTES
  ) {
    throw new Error('地形切片分块布局无效');
  }

  const heights = new Uint16Array(columns * rows);
  let cursor = heightOffset;
  for (let index = 0; index < heights.length; index += 1) {
    heights[index] = view.getUint16(cursor, true);
    cursor += 2;
  }
  const flags = new Uint8Array(bytes.buffer, bytes.byteOffset + flagOffset, flagBytes);
  return {
    tileX: view.getUint32(8, true),
    tileY: view.getUint32(12, true),
    tileCells,
    columns,
    rows,
    heights,
    flags,
    byteLength: bytes.byteLength,
  };
}

export function terrainPatchRawHeight(patch, column, row) {
  if (
    !Number.isInteger(column)
    || !Number.isInteger(row)
    || column < 0
    || row < 0
    || column >= patch.columns
    || row >= patch.rows
  ) {
    return null;
  }
  return patch.heights[row * patch.columns + column];
}

export function terrainPatchElevation(patch, column, row) {
  const raw = terrainPatchRawHeight(patch, column, row);
  return raw === null ? null : (raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
}

export function terrainPatchFlag(patch, column, row) {
  if (
    !Number.isInteger(column)
    || !Number.isInteger(row)
    || column < 0
    || row < 0
    || column >= patch.tileCells
    || row >= patch.tileCells
  ) {
    return null;
  }
  return patch.flags[row * patch.tileCells + column];
}

export function sampleTerrainPatchElevation(
  patch,
  patchX,
  patchY,
  vertexSpacingX = 7.8125,
  vertexSpacingY = vertexSpacingX,
) {
  const patchWorldSizeX = patch.tileCells * vertexSpacingX;
  const patchWorldSizeY = patch.tileCells * vertexSpacingY;
  if (
    !Number.isFinite(patchX)
    || !Number.isFinite(patchY)
    || patchX < 0
    || patchY < 0
    || patchX > patchWorldSizeX
    || patchY > patchWorldSizeY
  ) {
    return null;
  }
  const gridX = Math.min(patch.columns - 1, patchX / vertexSpacingX);
  const gridY = Math.min(patch.rows - 1, patchY / vertexSpacingY);
  const left = Math.min(patch.columns - 2, Math.floor(gridX));
  const top = Math.min(patch.rows - 2, Math.floor(gridY));
  const right = left + 1;
  const bottom = top + 1;
  const fractionX = Math.max(0, Math.min(1, gridX - left));
  const fractionY = Math.max(0, Math.min(1, gridY - top));
  const at = (column, row) => patch.heights[row * patch.columns + column];
  const upper = at(left, top) + (at(right, top) - at(left, top)) * fractionX;
  const lower = at(left, bottom) + (at(right, bottom) - at(left, bottom)) * fractionX;
  const raw = upper + (lower - upper) * fractionY;
  return (raw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
}
