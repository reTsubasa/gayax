import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { decodeTerrainHeights } from '../src/terrain-format.js';
import {
  TERRAIN_PATCH_BYTES,
  TERRAIN_PATCH_FLAG_BYTES,
  TERRAIN_PATCH_HEADER_BYTES,
  TERRAIN_PATCH_HEIGHT_BYTES,
  TERRAIN_PATCH_MAGIC,
  TERRAIN_PATCH_TILE_CELLS,
  TERRAIN_PATCH_VERSION,
  buildTerrainPatch,
  terrainPatchGrid,
  terrainPatchRange,
} from '../src/terrain-patches.js';
import {
  getTerrain,
  publicTerrain,
} from '../src/terrain.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('地形切片按 64 格划分并覆盖全部可玩真实地形尺寸', () => {
  const zone410 = terrainPatchGrid(getTerrain('410'));
  assert.deepEqual({
    columns: zone410.columns,
    rows: zone410.rows,
    tileCells: zone410.tileCells,
    verticesPerSide: zone410.verticesPerSide,
  }, {
    columns: 10,
    rows: 10,
    tileCells: 64,
    verticesPerSide: 65,
  });
  assert.equal(zone410.vertexWorldSpacingX, 5000 / 641);
  assert.equal(zone410.vertexWorldSpacingY, 5000 / 641);
  assert.equal(zone410.patchWorldSizeX, (5000 / 641) * 64);
  assert.equal(zone410.nominalTilePatchWorldSize, 500);

  const zone499 = terrainPatchGrid(getTerrain('499'));
  assert.deepEqual({
    columns: zone499.columns,
    rows: zone499.rows,
    tileCells: zone499.tileCells,
    verticesPerSide: zone499.verticesPerSide,
  }, {
    columns: 50,
    rows: 44,
    tileCells: 64,
    verticesPerSide: 65,
  });

  const published = publicTerrain(getTerrain('410'));
  assert.equal(published.patchCells, TERRAIN_PATCH_TILE_CELLS);
  assert.deepEqual(published.patchGrid, {
    columns: 10,
    rows: 10,
    verticesPerSide: 65,
    tileWorldSize: 7.8125,
    vertexWorldSpacingX: 5000 / 641,
    vertexWorldSpacingY: 5000 / 641,
    patchWorldSizeX: (5000 / 641) * 64,
    patchWorldSizeY: (5000 / 641) * 64,
    nominalTilePatchWorldSize: 500,
    format: 'g3tp-v1',
  });
});

test('G3TP v1 二进制头、长度和真实高度字节与源 height 完全一致', () => {
  const terrain = getTerrain('410');
  const patch = buildTerrainPatch(terrain, 0, 0);
  assert.ok(patch);
  const buffer = patch.buffer;
  assert.equal(buffer.length, TERRAIN_PATCH_BYTES);
  assert.equal(buffer.toString('ascii', 0, 4), TERRAIN_PATCH_MAGIC);
  assert.equal(buffer.readUInt8(4), TERRAIN_PATCH_VERSION);
  assert.equal(buffer.readUInt8(5), TERRAIN_PATCH_HEADER_BYTES);
  assert.equal(buffer.readUInt8(6), TERRAIN_PATCH_TILE_CELLS);
  assert.equal(buffer.readUInt8(7), 1);
  assert.equal(buffer.readUInt32LE(8), 0);
  assert.equal(buffer.readUInt32LE(12), 0);
  assert.equal(buffer.readUInt16LE(16), 65);
  assert.equal(buffer.readUInt16LE(18), 65);
  assert.equal(buffer.readUInt32LE(20), TERRAIN_PATCH_HEADER_BYTES);
  assert.equal(buffer.readUInt32LE(24), TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES);
  assert.equal(buffer.readUInt32LE(28), TERRAIN_PATCH_FLAG_BYTES);
  assert.equal(patch.patchWorldSizeX, (5000 / 641) * 64);

  const rawHeight = fs.readFileSync(path.join(projectRoot, terrain.heightFile));
  const decoded = decodeTerrainHeights(rawHeight, terrain);
  const rawWidth = terrain.width + 1;
  for (const [column, row] of [[0, 0], [64, 0], [0, 64], [64, 64], [37, 19]]) {
    const target = TERRAIN_PATCH_HEADER_BYTES + (row * 65 + column) * 2;
    const expected = decoded[row * rawWidth + column];
    assert.equal(buffer.readUInt16LE(target), expected);
  }
});

test('G3TP tinfo 标记反转为世界 Y 递增行序并保持原始字节', () => {
  const terrain = getTerrain('410');
  const patch = buildTerrainPatch(terrain, 0, 0);
  assert.ok(patch);
  const sourceX = 0;
  const sourceY = 0;
  const tinfo = fs.readFileSync(path.join(projectRoot, terrain.tinfoFile));
  const flagOffset = TERRAIN_PATCH_HEADER_BYTES + TERRAIN_PATCH_HEIGHT_BYTES;
  let forbidden = 0;
  for (let row = 0; row < 64; row += 1) {
    const fileRow = terrain.height - 1 - (sourceY + row);
    for (let column = 0; column < 64; column += 1) {
      const value = tinfo[fileRow * terrain.width + sourceX + column];
      assert.equal(patch.buffer[flagOffset + row * 64 + column], value);
      if ((value & 0x80) !== 0) forbidden += 1;
    }
  }
  assert.ok(forbidden > 0);
});

test('越界、非法坐标与缺失地形拒绝切片', () => {
  assert.equal(buildTerrainPatch(getTerrain('410'), -1, 0), null);
  assert.equal(buildTerrainPatch(getTerrain('410'), 10, 0), null);
  assert.equal(buildTerrainPatch(getTerrain('410'), 0, 10), null);
  assert.equal(buildTerrainPatch(getTerrain('410'), 1.5, 0), null);
  assert.equal(buildTerrainPatch(getTerrain('120'), 0, 0), null);
  assert.equal(terrainPatchGrid(null), null);
  assert.deepEqual(terrainPatchRange('410', 9, 9), {
    worldId: 410,
    tileX: 9,
    tileY: 9,
    originX: 576,
    originY: 576,
  });
  assert.equal(terrainPatchRange('bad', 0, 0), null);
  assert.equal(terrainPatchRange('410', -1, 0), null);
});
