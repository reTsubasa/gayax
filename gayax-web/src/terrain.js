import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TERRAIN_FORBIDDEN_MASK,
  decodeTerrainHeights,
  sampleTerrainHeight,
  terrainTileIndex,
} from './terrain-format.js';
import {
  encodeTerrainForbiddenRle,
} from '../public/terrain-collision.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const terrainPath = path.join(projectRoot, 'imports', 'gayax-terrain.json');

export const GAYAX_TERRAIN = fs.existsSync(terrainPath)
  ? JSON.parse(fs.readFileSync(terrainPath, 'utf8'))
  : { schema: 1, zones: [] };

const terrainByZone = new Map(
  GAYAX_TERRAIN.zones.map((terrain) => [String(terrain.id), terrain]),
);
const tinfoCache = new Map();
const heightCache = new Map();
const collisionSnapshotCache = new Map();

function terrainFile(terrain, relativePath, expectedSize) {
  const filePath = path.join(projectRoot, relativePath);
  const buffer = fs.readFileSync(filePath);
  if (buffer.length !== expectedSize) {
    throw new Error(
      `Zone ${terrain.id} 地形文件长度不符：${relativePath} 为 ${buffer.length}，应为 ${expectedSize}`,
    );
  }
  return buffer;
}

function loadTinfo(terrain) {
  const id = String(terrain.id);
  let buffer = tinfoCache.get(id);
  if (!buffer) {
    buffer = terrainFile(terrain, terrain.tinfoFile, terrain.width * terrain.height);
    tinfoCache.set(id, buffer);
  }
  return buffer;
}

function loadHeights(terrain) {
  const id = String(terrain.id);
  let heights = heightCache.get(id);
  if (!heights) {
    const raw = terrainFile(
      terrain,
      terrain.heightFile,
      (terrain.width + 1) * (terrain.height + 1) * 2,
    );
    heights = decodeTerrainHeights(raw, terrain);
    heightCache.set(id, heights);
  }
  return heights;
}

export function getTerrain(zoneId) {
  return terrainByZone.get(String(zoneId)) ?? null;
}

export function getTerrainHeights(terrain) {
  return terrain ? loadHeights(terrain) : null;
}

export function getTerrainTinfo(terrain) {
  return terrain ? loadTinfo(terrain) : null;
}

export function terrainCollisionSnapshot(terrain) {
  if (!terrain) return null;
  const id = String(terrain.id);
  if (collisionSnapshotCache.has(id)) {
    return collisionSnapshotCache.get(id);
  }
  const tinfo = loadTinfo(terrain);
  const width = terrain.width;
  const height = terrain.height;
  const snapshot = encodeTerrainForbiddenRle(
    terrain,
    (x, y) => (
      tinfo[(height - 1 - y) * width + x] & TERRAIN_FORBIDDEN_MASK
    ) !== 0,
  );
  collisionSnapshotCache.set(id, snapshot);
  return snapshot;
}

export function isTerrainForbidden(terrain, localX, localY) {
  if (!terrain) return false;
  const tile = terrainTileIndex(terrain, localX, localY);
  if (!tile) return true;
  const fileRow = terrain.height - 1 - tile.y;
  const fileOffset = fileRow * terrain.width + tile.x;
  return (loadTinfo(terrain)[fileOffset] & TERRAIN_FORBIDDEN_MASK) !== 0;
}

export function getTerrainHeight(terrain, localX, localY) {
  if (!terrain) return null;
  return sampleTerrainHeight(terrain, loadHeights(terrain), localX, localY);
}

export function publicTerrain(terrain) {
  if (!terrain) return null;
  return {
    id: terrain.id,
    source: terrain.source,
    sourceFiles: {
      height: terrain.heightFile,
      tinfo: terrain.tinfoFile,
    },
    mapWidth: terrain.mapWidth,
    mapHeight: terrain.mapHeight,
    width: terrain.width,
    height: terrain.height,
    tileWorldSize: terrain.tileWorldSize,
    forbiddenCount: terrain.forbiddenCount,
    forbiddenRatio: terrain.forbiddenRatio,
    heightStats: terrain.heightStats,
    preview: terrain.preview,
    patchCells: 64,
    patchGrid: {
      columns: Math.ceil(terrain.width / 64),
      rows: Math.ceil(terrain.height / 64),
      verticesPerSide: 65,
      tileWorldSize: terrain.tileWorldSize,
      vertexWorldSpacingX: terrain.mapWidth / (terrain.width + 1),
      vertexWorldSpacingY: terrain.mapHeight / (terrain.height + 1),
      patchWorldSizeX: (terrain.mapWidth / (terrain.width + 1)) * 64,
      patchWorldSizeY: (terrain.mapHeight / (terrain.height + 1)) * 64,
      nominalTilePatchWorldSize: 64 * terrain.tileWorldSize,
      format: 'g3tp-v1',
    },
  };
}

export function terrainSummary() {
  return {
    zones: GAYAX_TERRAIN.zones.length,
    forbiddenTiles: GAYAX_TERRAIN.zones.reduce(
      (sum, terrain) => sum + terrain.forbiddenCount,
      0,
    ),
    heightSamples: GAYAX_TERRAIN.zones.reduce(
      (sum, terrain) => sum + (terrain.width + 1) * (terrain.height + 1),
      0,
    ),
  };
}
