import {
  CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
  CLIENT_TERRAIN_TILES_PER_CHUNK,
  CLIENT_TERRAIN_TILE_WORLD_SIZE,
} from './client-terrain-format.js';
import { decodeTerrainHeights } from './terrain-format.js';

function validateTerrain(terrain) {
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
    throw new Error('服务端地形尺寸无效');
  }
}

export function createClientTerrainWorldMapping(chunkGrid, terrain) {
  validateTerrain(terrain);
  if (
    !chunkGrid
    || !Number.isInteger(chunkGrid.minX)
    || !Number.isInteger(chunkGrid.minY)
    || !Number.isInteger(chunkGrid.width)
    || !Number.isInteger(chunkGrid.height)
  ) {
    throw new Error('客户端区块边界无效');
  }
  const clientTiles = {
    width: chunkGrid.width * CLIENT_TERRAIN_TILES_PER_CHUNK,
    height: chunkGrid.height * CLIENT_TERRAIN_TILES_PER_CHUNK,
  };
  if (clientTiles.width !== terrain.width || clientTiles.height !== terrain.height) {
    throw new Error(
      `客户端与服务端网格不一致：${clientTiles.width}×${clientTiles.height}，`
        + `服务端 ${terrain.width}×${terrain.height}`,
    );
  }

  const serverVertexWorldSize = {
    x: terrain.mapWidth / terrain.width,
    y: terrain.mapHeight / terrain.height,
  };
  const scaleX = CLIENT_TERRAIN_TILE_WORLD_SIZE / serverVertexWorldSize.x;
  const scaleY = CLIENT_TERRAIN_TILE_WORLD_SIZE / serverVertexWorldSize.y;
  if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY) || Math.abs(scaleX - scaleY) > 1e-9) {
    throw new Error('客户端与服务端顶点尺度不是统一比例');
  }
  const clientWorldOrigin = {
    x: (chunkGrid.minX - 1000) * CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
    y: (chunkGrid.minY - 1000) * CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
  };
  return {
    clientWorldOrigin,
    clientVertexWorldSize: CLIENT_TERRAIN_TILE_WORLD_SIZE,
    serverVertexWorldSize,
    scale: scaleX,
    clientWorldToServerLocal: (clientX, clientY) => ({
      x: (clientX - clientWorldOrigin.x) / scaleX,
      y: (clientY - clientWorldOrigin.y) / scaleY,
    }),
    serverLocalToClientWorld: (localX, localY) => ({
      x: clientWorldOrigin.x + localX * scaleX,
      y: clientWorldOrigin.y + localY * scaleY,
    }),
  };
}

function validateAlignedBuffers(clientHeightRaw, clientTRaw, serverHeightRaw, serverTinfoRaw, terrain) {
  const verticesWidth = terrain.width + 1;
  const verticesHeight = terrain.height + 1;
  const expectedHeightBytes = verticesWidth * verticesHeight * 2;
  const expectedTiles = terrain.width * terrain.height;
  if (clientHeightRaw.length !== expectedHeightBytes || serverHeightRaw.length !== expectedHeightBytes) {
    throw new Error('对齐高度缓冲区长度与服务端顶点网格不符');
  }
  if (clientTRaw.length !== expectedTiles || serverTinfoRaw.length !== expectedTiles) {
    throw new Error('对齐 t/tinfo 缓冲区长度与服务端格网不符');
  }
}

export function compareAlignedClientServerTerrain({
  clientHeightRaw,
  clientTRaw,
  serverHeightRaw,
  serverTinfoRaw,
  terrain,
}) {
  validateTerrain(terrain);
  validateAlignedBuffers(clientHeightRaw, clientTRaw, serverHeightRaw, serverTinfoRaw, terrain);
  const serverHeights = decodeTerrainHeights(serverHeightRaw, terrain);
  const verticesWidth = terrain.width + 1;
  const verticesHeight = terrain.height + 1;
  const heightSamples = verticesWidth * verticesHeight;
  let exactCount = 0;
  let within10 = 0;
  let within100 = 0;
  let sumAbsoluteDifference = 0;
  let maxAbsoluteDifference = 0;
  for (let index = 0; index < heightSamples; index += 1) {
    const difference = Math.abs(
      clientHeightRaw.readUInt16LE(index * 2) - serverHeights[index],
    );
    if (difference === 0) exactCount += 1;
    if (difference <= 10) within10 += 1;
    if (difference <= 100) within100 += 1;
    if (difference > maxAbsoluteDifference) maxAbsoluteDifference = difference;
    sumAbsoluteDifference += difference;
  }

  const tileCount = terrain.width * terrain.height;
  let clientBit7Count = 0;
  let serverForbiddenCount = 0;
  let intersectionCount = 0;
  let serverForbiddenOutsideClientBit7 = 0;
  for (let y = 0; y < terrain.height; y += 1) {
    const serverRow = terrain.height - 1 - y;
    for (let x = 0; x < terrain.width; x += 1) {
      const clientBit7 = (clientTRaw[y * terrain.width + x] & 0x80) !== 0;
      const serverForbidden = (serverTinfoRaw[serverRow * terrain.width + x] & 0x80) !== 0;
      if (clientBit7) clientBit7Count += 1;
      if (serverForbidden) serverForbiddenCount += 1;
      if (clientBit7 && serverForbidden) intersectionCount += 1;
      if (serverForbidden && !clientBit7) serverForbiddenOutsideClientBit7 += 1;
    }
  }
  return {
    height: {
      samples: heightSamples,
      exactCount,
      exactRatio: exactCount / heightSamples,
      within10,
      within100,
      sumAbsoluteDifference,
      meanAbsoluteDifference: sumAbsoluteDifference / heightSamples,
      maxAbsoluteDifference,
      comparedValues: 'client raw uint16 vertices against server decoded raw uint16 vertices',
    },
    tMask: {
      cells: tileCount,
      clientBit7Count,
      serverForbiddenCount,
      intersectionCount,
      serverForbiddenOutsideClientBit7,
      clientBit7OnlyCount: clientBit7Count - intersectionCount,
    },
  };
}

export function alignClientTerrainWithServer({
  chunkGrid,
  clientHeightRaw,
  clientTRaw,
  serverHeightRaw,
  serverTinfoRaw,
  terrain,
}) {
  const mapping = createClientTerrainWorldMapping(chunkGrid, terrain);
  const comparison = compareAlignedClientServerTerrain({
    clientHeightRaw,
    clientTRaw,
    serverHeightRaw,
    serverTinfoRaw,
    terrain,
  });
  return {
    mapping,
    ...comparison,
  };
}
