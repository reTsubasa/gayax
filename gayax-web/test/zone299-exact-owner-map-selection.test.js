import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  resolveClientBaseMapLayers,
  resolveClientMapOwnerLayerIndex,
  resolveClientMapOwnerLayerIndices,
} from '../public/world-renderer.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function zone299Layers() {
  const layers = resolveClientBaseMapLayers(WORLDS.get('299'));
  assert.equal(layers.length, 5);
  return layers;
}

test('Zone 299 以原子区精确 owner 采样，其他地图保留既有策略', () => {
  const world = WORLDS.get('299');
  assert.equal(
    world.clientMap.baseMapRuntime.layerSelectionPolicy,
    'exact-atomic-zone-owner',
  );
  assert.equal(
    world.clientMap.baseMapRuntimeAuthority.layerSelectionPolicy,
    'exact-atomic-zone-owner',
  );
  assert.equal(
    world.clientMap.baseMapRuntime.layerSelectionPolicy,
    'exact-atomic-zone-owner',
  );
  assert.equal(
    WORLDS.get('499').clientMap.baseMapRuntime.layerSelectionPolicy,
    'weighted-neighbor-blend',
  );
});

test('Zone 299 五个原子区按 world rect 精确归属且边界有确定赢家', () => {
  const layers = zone299Layers();
  const rects = layers.map((layer) => layer.rect);
  const owner = (x, y) => {
    const index = resolveClientMapOwnerLayerIndex({ x, y }, rects);
    return index >= 0 ? layers[index].sourceZoneId : null;
  };

  assert.equal(owner(2500, 6000), '200');
  assert.equal(owner(2500, 4501), '200');
  assert.equal(owner(7500, 4000), '204');
  assert.equal(owner(17000, 3500), '202');
  assert.equal(owner(17000, 9500), '201');
  assert.equal(owner(12500, 2500), '203');

  assert.equal(owner(10000, 2000), '203');
  assert.equal(owner(15000, 7000), '201');
  assert.equal(owner(5000, 6000), '200');

  assert.equal(owner(-1, 6000), null);
  assert.equal(owner(2500, 4499), null);
});

test('Zone 299 地形 patch 只激活精确相交的原子区，不向 220 区域外扩', () => {
  const layers = zone299Layers();
  const rects = layers.map((layer) => layer.rect);
  const activeIds = (bounds) => resolveClientMapOwnerLayerIndices(bounds, rects)
    .map((index) => layers[index].sourceZoneId);

  assert.deepEqual(
    activeIds({ minX: 14500, maxX: 15000, minZ: 2500, maxZ: 3000 }),
    ['202', '203'],
  );
  assert.deepEqual(
    activeIds({ minX: 16000, maxX: 16500, minZ: 6800, maxZ: 7300 }),
    ['201', '202'],
  );
  assert.deepEqual(
    activeIds({ minX: 15500, maxX: 16000, minZ: 3000, maxZ: 3500 }),
    ['202'],
  );
  assert.deepEqual(
    activeIds({ minX: 14500, maxX: 14900, minZ: 2500, maxZ: 3000 }),
    ['203'],
  );
  assert.deepEqual(
    activeIds({ minX: -200, maxX: -100, minZ: 5500, maxZ: 6000 }),
    [],
  );
});

test('地形片元着色器在 owner 模式跳过跨区混合，旧地图保留原有分支', () => {
  const renderer = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const shader = renderer.match(
    /const TERRAIN_FRAGMENT_SHADER = `([\s\S]*?)`;/,
  )?.[1] ?? '';
  assert.ok(shader);
  assert.match(shader, /uniform int uBaseMapOwnerOnly/);
  assert.match(shader, /bool ownerSelected = false/);
  assert.match(
    shader,
    /layerWeight = ownsPosition && !ownerSelected \? 1\.0 : 0\.0/,
  );
  assert.match(
    shader,
    /float layerWeight = smoothstep\([\s\S]*?insideDistance[\s\S]*?\);/,
  );
  assert.match(renderer, /'uBaseMapOwnerOnly'/);
  assert.match(renderer, /layerSelectionPolicy/);
  assert.match(renderer, /'exact-atomic-zone-owner'/);
});
