import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TERRAIN_HEIGHT_BASE,
  decodeTerrainHeights,
  expectedTerrainByteLengths,
  sampleTerrainHeight,
  terrainGridSize,
  terrainTileIndex,
} from '../src/terrain-format.js';
import {
  GAYAX_TERRAIN,
  getTerrain,
  getTerrainHeight,
  isTerrainForbidden,
  publicTerrain,
} from '../src/terrain.js';
import {
  WORLDS,
  canOccupy,
  moveWithCollision,
  publicWorld,
} from '../src/worlds.js';

test('真实地形格式按 ZoneData 尺寸、7.8125 格宽与反向行序解码', () => {
  const expected = expectedTerrainByteLengths(10000, 20000);
  assert.deepEqual(expected.tiles, { width: 1280, height: 2560 });
  assert.equal(expected.tinfoBytes, 3276800);
  assert.equal(expected.heightBytes, 6561282);
  assert.deepEqual(terrainGridSize(5000, 5000), { width: 640, height: 640 });

  const terrain = {
    id: 'synthetic',
    width: 2,
    height: 1,
    mapWidth: 15.625,
    mapHeight: 7.8125,
  };
  const raw = Buffer.alloc(expectedTerrainByteLengths(15.625, 7.8125).heightBytes);
  const fileValues = [30, 31, 32, 10, 11, 12];
  fileValues.forEach((value, index) => raw.writeUInt16LE(value, index * 2));
  const heights = decodeTerrainHeights(raw, terrain);
  assert.deepEqual(Array.from(heights), [10, 11, 12, 30, 31, 32]);

  const z = sampleTerrainHeight(
    {
      ...terrain,
      width: 2,
      height: 1,
      mapWidth: 31.25,
      mapHeight: 15.625,
    },
    Uint16Array.from([
      10000, 10020, 10040,
      10100, 10120, 10140,
    ]),
    7.8125,
    3.90625,
  );
  assert.equal(z, 1.75);
  assert.equal((10000 - TERRAIN_HEIGHT_BASE) / 20, 0);
});

test('服务端坐标到 tinfo 索引采用 FPU 最近偶数舍入并可越界拒绝', () => {
  const terrain = { width: 20, height: 10, mapWidth: 156.25, mapHeight: 78.125 };
  assert.deepEqual(terrainTileIndex(terrain, 3.90625, 3.90625), {
    x: 0,
    y: 0,
    offset: 0,
  });
  assert.equal(terrainTileIndex(terrain, 11.71875, 3.90625).x, 2);
  assert.equal(terrainTileIndex(terrain, -0.01, 0), null);
  assert.equal(terrainTileIndex(terrain, 156.25, 0), null);
});

test('13 个可玩区域保留原 height/tinfo 字节并生成真实高程预览', () => {
  assert.equal(GAYAX_TERRAIN.zones.length, 13);
  assert.ok(getTerrain('120') === null);
  assert.ok(getTerrain('220') === null);
  assert.ok(getTerrain('320') === null);
  assert.ok(getTerrain('520') === null);
  assert.ok(getTerrain('199'));
  assert.ok(getTerrain('321'));
  assert.ok(getTerrain('322'));

  const terrain = getTerrain('199');
  assert.equal(terrain.width, 1280);
  assert.equal(terrain.height, 2560);
  assert.equal(terrain.heightStats.samples, 1281 * 2561);
  assert.equal(terrain.heightStats.minRaw, 0);
  assert.equal(terrain.heightStats.maxRaw, 20926);
  assert.equal(terrain.forbiddenCount, 1483506);
  assert.match(terrain.preview.dataUrl, /^data:image\/png;base64,/);

  const world = WORLDS.get('199');
  const published = publicWorld(world);
  assert.equal(published.terrain.tileWorldSize, 7.8125);
  assert.equal(published.terrain.source, 'server-zoned');
  assert.equal(published.terrain.width, 1280);
  assert.equal(published.terrain.height, 2560);
  assert.equal(published.terrain.heightStats.interpolation, 'bilinear');
  assert.equal(published.terrain.preview, terrain.preview);
  assert.equal(getTerrainHeight(terrain, 0, 0), -500);
  assert.ok(Number.isFinite(getTerrainHeight(terrain, 5000, 10000)));
  assert.equal(publicTerrain(terrain).heightStats.interpolation, 'bilinear');
  assert.equal(publicTerrain(terrain).patchGrid.vertexWorldSpacingX, 7.8125);
  assert.equal(publicTerrain(terrain).patchGrid.vertexWorldSpacingY, 7.8125);
  assert.equal(publicTerrain(terrain).patchGrid.patchWorldSizeX, 500);
  assert.equal(publicTerrain(terrain).patchGrid.patchWorldSizeY, 500);

  const restored321 = getTerrain('321');
  assert.equal(restored321.width, 640);
  assert.equal(restored321.height, 640);
  assert.equal(restored321.forbiddenCount, 387806);
  assert.equal(restored321.heightStats.samples, 641 * 641);

  const restored322 = getTerrain('322');
  assert.equal(restored322.width, 640);
  assert.equal(restored322.height, 640);
  assert.equal(restored322.forbiddenCount, 404278);
  assert.equal(restored322.heightStats.maxRaw, 3057);
});

test('权威移动读取真实 tinfo 0x80 禁止格并阻挡进入', () => {
  const world = WORLDS.get('199');
  const terrain = world.terrain;
  const stepX = terrain.mapWidth / terrain.width;
  const stepY = terrain.mapHeight / terrain.height;
  let pair = null;
  for (let y = 80; y < terrain.height - 80 && !pair; y += 1) {
    for (let x = 80; x < terrain.width - 81; x += 1) {
      const left = { x: (x + 0.25) * stepX, y: (y + 0.25) * stepY };
      const right = { x: (x + 1.25) * stepX, y: (y + 0.25) * stepY };
      if (
        !isTerrainForbidden(terrain, left.x, left.y)
        && isTerrainForbidden(terrain, right.x, right.y)
      ) {
        pair = { left, right };
        break;
      }
    }
  }
  assert.ok(pair, '真实 Zone 199 应至少有相邻可通行/禁止格用于移动测试');
  assert.equal(canOccupy(world, pair.left.x, pair.left.y, 18), true);
  assert.equal(canOccupy(world, pair.right.x, pair.right.y, 18), false);
  const moved = moveWithCollision(
    world,
    pair.left.x,
    pair.left.y,
    stepX,
    0,
    18,
  );
  assert.equal(moved.x, pair.left.x);
  assert.equal(moved.y, pair.left.y);
});
