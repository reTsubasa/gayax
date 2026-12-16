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

function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

export function terrainTileIndex(terrain, localX, localY) {
  if (
    !Number.isFinite(localX)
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
  const rawHeight = terrain.height + 1;
  const rawX = Math.max(
    0,
    Math.min(rawWidth - 1, Math.trunc((localX * rawWidth) / terrain.mapWidth)),
  );
  const rawY = Math.max(
    0,
    Math.min(rawHeight - 1, Math.trunc((localY * rawHeight) / terrain.mapHeight)),
  );
  const cellWorldWidth = terrain.mapWidth / rawWidth;
  const cellWorldHeight = terrain.mapHeight / rawHeight;
  const fractionX = Math.max(
    0,
    Math.min(1, (localX - rawX * cellWorldWidth) / cellWorldWidth),
  );
  const fractionY = Math.max(
    0,
    Math.min(1, (localY - rawY * cellWorldHeight) / cellWorldHeight),
  );

  const topLeft = heights[rawY * rawWidth + rawX];
  const topRight = rawX + 1 < rawWidth ? heights[rawY * rawWidth + rawX + 1] : topLeft;
  const bottomLeft = rawY + 1 < rawHeight
    ? heights[(rawY + 1) * rawWidth + rawX]
    : topLeft;
  const bottomRight = rawX + 1 < rawWidth && rawY + 1 < rawHeight
    ? heights[(rawY + 1) * rawWidth + rawX + 1]
    : bottomLeft;
  const top = topLeft + (topRight - topLeft) * fractionX;
  const bottom = bottomLeft + (bottomRight - bottomLeft) * fractionX;
  const interpolated = top + (bottom - top) * fractionY;
  return (interpolated - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE;
}
