import { terrainTileIndex } from '../public/terrain-collision.js';

export { terrainTileIndex };

export const TERRAIN_TILE_WORLD_SIZE = 7.8125;
export const TERRAIN_HEIGHT_BASE = 10000;
export const TERRAIN_HEIGHT_SCALE = 20;
export const TERRAIN_FORBIDDEN_MASK = 0x80;

export function terrainGridSize(mapWidth, mapHeight) {
  return {
    width: Math.trunc(mapWidth / TERRAIN_TILE_WORLD_SIZE),
    height: Math.trunc(mapHeight / TERRAIN_TILE_WORLD_SIZE),
  };
}

export function expectedTerrainByteLengths(mapWidth, mapHeight) {
  const tiles = terrainGridSize(mapWidth, mapHeight);
  return {
    tiles,
    tinfoBytes: tiles.width * tiles.height,
    heightBytes: (tiles.width + 1) * (tiles.height + 1) * 2,
  };
}

export function decodeTerrainHeights(buffer, terrain) {
  const rawWidth = terrain.width + 1;
  const rawHeight = terrain.height + 1;
  if (buffer.length !== rawWidth * rawHeight * 2) {
    throw new Error(
      `Zone ${terrain.id} height 长度不符：${buffer.length}，应为 ${rawWidth * rawHeight * 2}`,
    );
  }

  const heights = new Uint16Array(rawWidth * rawHeight);
  for (let y = 0; y < rawHeight; y += 1) {
    const sourceRow = rawHeight - 1 - y;
    for (let x = 0; x < rawWidth; x += 1) {
      heights[y * rawWidth + x] = buffer.readUInt16LE((sourceRow * rawWidth + x) * 2);
    }
  }
  return heights;
}

export function sampleTerrainHeight(terrain, heights, localX, localY) {
  const rawWidth = terrain.width + 1;
  const cellWorldWidth = terrain.mapWidth / terrain.width;
  const cellWorldHeight = terrain.mapHeight / terrain.height;
  const gridX = Math.max(
    0,
    Math.min(terrain.width, localX / cellWorldWidth),
  );
  const gridY = Math.max(
    0,
    Math.min(terrain.height, localY / cellWorldHeight),
  );
  const rawX = Math.min(terrain.width - 1, Math.floor(gridX));
  const rawY = Math.min(terrain.height - 1, Math.floor(gridY));
  const fractionX = Math.max(
    0,
    Math.min(1, gridX - rawX),
  );
  const fractionY = Math.max(
    0,
    Math.min(1, gridY - rawY),
  );

  const topLeft = heights[rawY * rawWidth + rawX];
  const topRight = heights[rawY * rawWidth + rawX + 1];
  const bottomLeft = heights[(rawY + 1) * rawWidth + rawX];
  const bottomRight = heights[(rawY + 1) * rawWidth + rawX + 1];
  const top = topLeft + (topRight - topLeft) * fractionX;
  const bottom = bottomLeft + (bottomRight - bottomLeft) * fractionX;
  const interpolated = top + (bottom - top) * fractionY;
  return (interpolated - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
}
