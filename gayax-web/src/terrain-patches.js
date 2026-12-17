import {
  getTerrainHeights,
  getTerrainTinfo,
} from './terrain.js';

export const TERRAIN_PATCH_MAGIC = 'G3TP';
export const TERRAIN_PATCH_VERSION = 1;
export const TERRAIN_PATCH_HEADER_BYTES = 32;
export const TERRAIN_PATCH_TILE_CELLS = 64;
export const TERRAIN_PATCH_VERTICES_PER_SIDE = TERRAIN_PATCH_TILE_CELLS + 1;
export const TERRAIN_PATCH_HEIGHT_BYTES =
  TERRAIN_PATCH_VERTICES_PER_SIDE * TERRAIN_PATCH_VERTICES_PER_SIDE * 2;
export const TERRAIN_PATCH_FLAG_BYTES =
  TERRAIN_PATCH_TILE_CELLS * TERRAIN_PATCH_TILE_CELLS;
export const TERRAIN_PATCH_BYTES =
  TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES + TERRAIN_PATCH_FLAG_BYTES;

export function terrainPatchGrid(terrain) {
  if (!terrain) {
    return null;
  }
  if (
    !Number.isInteger(terrain.width)
    || !Number.isInteger(terrain.height)
    || terrain.width < 1
    || terrain.height < 1
    || terrain.width % TERRAIN_PATCH_TILE_CELLS !== 0
    || terrain.height % TERRAIN_PATCH_TILE_CELLS !== 0
  ) {
    throw new Error(
      `Zone ${terrain.id} 地形尺寸 ${terrain.width}x${terrain.height} 无法按 64 格切片`,
    );
  }
  return {
    columns: Math.ceil(terrain.width / TERRAIN_PATCH_TILE_CELLS),
    rows: Math.ceil(terrain.height / TERRAIN_PATCH_TILE_CELLS),
    tileCells: TERRAIN_PATCH_TILE_CELLS,
    verticesPerSide: TERRAIN_PATCH_VERTICES_PER_SIDE,
    vertexWorldSpacingX: terrain.mapWidth / (terrain.width + 1),
    vertexWorldSpacingY: terrain.mapHeight / (terrain.height + 1),
    patchWorldSizeX:
      (terrain.mapWidth / (terrain.width + 1)) * TERRAIN_PATCH_TILE_CELLS,
    patchWorldSizeY:
      (terrain.mapHeight / (terrain.height + 1)) * TERRAIN_PATCH_TILE_CELLS,
    nominalTilePatchWorldSize: terrain.tileWorldSize * TERRAIN_PATCH_TILE_CELLS,
  };
}

export function terrainPatchRange(worldId, tileX, tileY) {
  const id = Number(worldId);
  if (!Number.isSafeInteger(id)) {
    return null;
  }
  if (
    !Number.isInteger(tileX)
    || !Number.isInteger(tileY)
    || tileX < 0
    || tileY < 0
    || tileX > 0xffff
    || tileY > 0xffff
  ) {
    return null;
  }
  return {
    worldId: id,
    tileX,
    tileY,
    originX: tileX * TERRAIN_PATCH_TILE_CELLS,
    originY: tileY * TERRAIN_PATCH_TILE_CELLS,
  };
}

export function buildTerrainPatch(terrain, tileX, tileY) {
  if (!terrain) {
    return null;
  }
  const grid = terrainPatchGrid(terrain);
  if (
    !Number.isInteger(tileX)
    || !Number.isInteger(tileY)
    || tileX < 0
    || tileY < 0
    || tileX >= grid.columns
    || tileY >= grid.rows
  ) {
    return null;
  }

  const heights = getTerrainHeights(terrain);
  const tinfo = getTerrainTinfo(terrain);
  const rawWidth = terrain.width + 1;
  const output = Buffer.alloc(TERRAIN_PATCH_BYTES);
  output.write(TERRAIN_PATCH_MAGIC, 0, 'ascii');
  output.writeUInt8(TERRAIN_PATCH_VERSION, 4);
  output.writeUInt8(TERRAIN_PATCH_HEADER_BYTES, 5);
  output.writeUInt8(TERRAIN_PATCH_TILE_CELLS, 6);
  output.writeUInt8(1, 7);
  output.writeUInt32LE(tileX, 8);
  output.writeUInt32LE(tileY, 12);
  output.writeUInt16LE(TERRAIN_PATCH_VERTICES_PER_SIDE, 16);
  output.writeUInt16LE(TERRAIN_PATCH_VERTICES_PER_SIDE, 18);
  output.writeUInt32LE(TERRAIN_PATCH_HEADER_BYTES, 20);
  output.writeUInt32LE(TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES, 24);
  output.writeUInt32LE(TERRAIN_PATCH_FLAG_BYTES, 28);

  const sourceX = tileX * TERRAIN_PATCH_TILE_CELLS;
  const sourceY = tileY * TERRAIN_PATCH_TILE_CELLS;
  let targetOffset = TERRAIN_PATCH_HEADER_BYTES;
  for (let row = 0; row < TERRAIN_PATCH_VERTICES_PER_SIDE; row += 1) {
    const sourceRow = sourceY + row;
    for (let column = 0; column < TERRAIN_PATCH_VERTICES_PER_SIDE; column += 1) {
      output.writeUInt16LE(
        heights[sourceRow * rawWidth + sourceX + column],
        targetOffset,
      );
      targetOffset += 2;
    }
  }

  let flagOffset = TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES;
  for (let row = 0; row < TERRAIN_PATCH_TILE_CELLS; row += 1) {
    const sourceYRow = sourceY + row;
    const fileRow = terrain.height - 1 - sourceYRow;
    for (let column = 0; column < TERRAIN_PATCH_TILE_CELLS; column += 1) {
      output[flagOffset] = tinfo[fileRow * terrain.width + sourceX + column];
      flagOffset += 1;
    }
  }

  return {
    buffer: output,
    worldId: String(terrain.id),
    tileX,
    tileY,
    columns: TERRAIN_PATCH_VERTICES_PER_SIDE,
    rows: TERRAIN_PATCH_VERTICES_PER_SIDE,
    flagsWidth: TERRAIN_PATCH_TILE_CELLS,
    flagsHeight: TERRAIN_PATCH_TILE_CELLS,
    tileWorldSize: terrain.tileWorldSize,
    patchWorldSizeX: grid.patchWorldSizeX,
    patchWorldSizeY: grid.patchWorldSizeY,
  };
}
