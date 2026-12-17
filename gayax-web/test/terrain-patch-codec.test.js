import assert from 'node:assert/strict';
import test from 'node:test';

import {
  sampleTerrainHeight,
} from '../src/terrain-format.js';
import {
  TERRAIN_PATCH_HEADER_BYTES,
  buildTerrainPatch,
} from '../src/terrain-patches.js';
import {
  getTerrain,
  getTerrainHeights,
} from '../src/terrain.js';
import {
  TERRAIN_PATCH_BYTES,
  decodeTerrainPatch,
  sampleTerrainPatchElevation,
  terrainPatchElevation,
  terrainPatchFlag,
  terrainPatchRawHeight,
} from '../public/terrain-patch-codec.js';

test('浏览器解码 G3TP v1 并保留全部高度与 tinfo 字节', () => {
  const terrain = getTerrain('410');
  const built = buildTerrainPatch(terrain, 2, 3);
  const decoded = decodeTerrainPatch(built.buffer);
  assert.equal(decoded.byteLength, TERRAIN_PATCH_BYTES);
  assert.equal(decoded.tileX, 2);
  assert.equal(decoded.tileY, 3);
  assert.equal(decoded.tileCells, 64);
  assert.equal(decoded.columns, 65);
  assert.equal(decoded.rows, 65);
  assert.equal(decoded.heights.length, 65 * 65);
  assert.equal(decoded.flags.length, 64 * 64);
  assert.equal(decoded.heights[0], terrainPatchRawHeight(decoded, 0, 0));
  assert.equal(
    decoded.heights[decoded.heights.length - 1],
    terrainPatchRawHeight(decoded, 64, 64),
  );
  assert.equal(terrainPatchRawHeight(decoded, 65, 0), null);
  assert.equal(terrainPatchFlag(decoded, 64, 0), null);

  let flagMatches = 0;
  for (let row = 0; row < 65; row += 1) {
    for (let column = 0; column < 65; column += 1) {
      const offset = TERRAIN_PATCH_HEADER_BYTES + (row * 65 + column) * 2;
      assert.equal(decoded.heights[row * 65 + column], built.buffer.readUInt16LE(offset));
      flagMatches += 1;
    }
  }
  assert.equal(flagMatches, 65 * 65);
});

test('客户端切片双线性高度采样与服务端权威采样逐点一致', () => {
  const terrain = getTerrain('410');
  const built = buildTerrainPatch(terrain, 1, 1);
  const patch = decodeTerrainPatch(built.buffer);
  const heights = getTerrainHeights(terrain);
  const spacingX = terrain.mapWidth / (terrain.width + 1);
  const spacingY = terrain.mapHeight / (terrain.height + 1);
  const originX = 64 * spacingX;
  const originY = 64 * spacingY;
  for (const [localX, localY] of [
    [originX, originY],
    [507.8125, 503.90625],
    [621.09375, 777.34375],
    [950.5, 950.5],
  ]) {
    const expected = sampleTerrainHeight(terrain, heights, localX, localY);
    const actual = sampleTerrainPatchElevation(
      patch,
      localX - originX,
      localY - originY,
      spacingX,
      spacingY,
    );
    assert.ok(Math.abs(actual - expected) < 1e-9, `${localX},${localY}`);
  }
  assert.equal(sampleTerrainPatchElevation(patch, -0.1, 0), null);
  assert.equal(terrainPatchElevation(patch, 0, 0), (patch.heights[0] - 10000) / 20);
});

test('损坏、截断或版本错误的切片会被严格拒绝', () => {
  const terrain = getTerrain('410');
  const built = buildTerrainPatch(terrain, 0, 0);
  assert.throws(() => decodeTerrainPatch(new ArrayBuffer(4)), /长度不符/);
  const wrongMagic = Buffer.from(built.buffer);
  wrongMagic.write('NOPE', 0, 'ascii');
  assert.throws(() => decodeTerrainPatch(wrongMagic), /magic/);
  const wrongVersion = Buffer.from(built.buffer);
  wrongVersion[4] = 9;
  assert.throws(() => decodeTerrainPatch(wrongVersion), /版本/);
  const wrongOffset = Buffer.from(built.buffer);
  wrongOffset.writeUInt32LE(999, 24);
  assert.throws(() => decodeTerrainPatch(wrongOffset), /布局/);
});
