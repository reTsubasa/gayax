import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  clientMapLayerBlendWeight,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function zone299Rects() {
  const archive = JSON.parse(
    fs.readFileSync(
      path.join(projectRoot, 'imports', 'gayax-client-map.json'),
      'utf8',
    ),
  );
  const world = archive.worldBaseMaps.find(
    (entry) => entry.worldZoneId === '299',
  );
  assert.ok(world, '应存在 Zone 299 的拼接底图描述');
  return world.layers.map((layer) => ({
    id: layer.sourceZoneId,
    minX: layer.worldRect.minX,
    minY: layer.worldRect.minY,
    maxX: layer.worldRect.maxX,
    maxY: layer.worldRect.maxY,
  }));
}

function weightFor(rects, position, layerId) {
  const rectIndex = rects.findIndex((rect) => rect.id === layerId);
  assert.ok(rectIndex >= 0);
  return resolveClientMapLayerWeights(position, rects)
    .find((entry) => entry.index === rectIndex)?.weight ?? 0;
}

test('跨旧区边界权重连续穿过截图中的 x=15000 与 y=7000 接缝', () => {
  assert.equal(CLIENT_MAP_LAYER_BLEND_WIDTH, 220);
  assert.equal(
    clientMapLayerBlendWeight(-CLIENT_MAP_LAYER_BLEND_WIDTH),
    0,
  );
  assert.equal(clientMapLayerBlendWeight(0), 0.5);
  assert.equal(
    clientMapLayerBlendWeight(CLIENT_MAP_LAYER_BLEND_WIDTH),
    1,
  );

  const rects = zone299Rects();
  for (const position of [
    { x: 15000, y: 2834 },
    { x: 17027, y: 7000 },
  ]) {
    const contributions = resolveClientMapLayerWeights(position, rects);
    assert.equal(contributions.length, 2);
    assert.ok(Math.abs(contributions[0].weight - 0.5) < 1e-9);
    assert.ok(Math.abs(contributions[1].weight - 0.5) < 1e-9);
  }

  const left = weightFor(rects, { x: 14998, y: 2834 }, '203');
  const right = weightFor(rects, { x: 15002, y: 2834 }, '202');
  assert.ok(left > 0.5 && left < 0.53);
  assert.ok(right > 0.5 && right < 0.53);
  assert.ok(Math.abs(left - right) < 0.0001);

  const below = weightFor(rects, { x: 17027, y: 6991 }, '202');
  const above = weightFor(rects, { x: 17027, y: 7001 }, '201');
  assert.ok(below > 0.5 && below < 0.54);
  assert.ok(above > 0.5 && above < 0.51);
});

test('地形片元着色器按层混合 base/detail/decal/lighting 而非首层硬切', () => {
  const renderer = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const shader = renderer.match(
    /const TERRAIN_FRAGMENT_SHADER = `([\s\S]*?)`;/,
  )?.[1] ?? '';
  assert.ok(shader);
  assert.match(
    shader,
    /const float blendHalfWidth = \$\{CLIENT_MAP_LAYER_BLEND_WIDTH\.toFixed\(1\)\};/,
  );
  assert.match(shader, /uniform int uBaseMapActiveLayerIndices\[12\]/);
  assert.match(shader, /uniform int uBaseMapActiveLayerCount/);
  assert.match(
    shader,
    /for \(int activeIndex = 0; activeIndex < 12; activeIndex \+= 1\)/,
  );
  assert.match(
    shader,
    /int layer = uBaseMapActiveLayerIndices\[activeIndex\]/,
  );
  assert.doesNotMatch(shader, /uBaseMapLayerCount/);
  assert.match(shader, /float insideDistance = min\(/);
  assert.match(
    shader,
    /float layerWeight = smoothstep\([\s\S]*?insideDistance[\s\S]*?\);/,
  );
  assert.match(shader, /detailedBaseColor \+= layerColor \* layerWeight/);
  assert.match(shader, /weightedBaseMask \+= clamp\(baseMap\.a/);
  assert.match(shader, /layerWeightSum \+= layerWeight/);
  assert.match(shader, /detailedBaseColor \/= layerWeightSum/);
  assert.match(shader, /ivec3\(macroCell, layer\)/);
  assert.match(shader, /ivec3\(chunk, layer\)/);
  assert.match(shader, /uLightingLayerIndices\[layer\]/);
  assert.match(shader, /uDecalLayerIndices\[layer\]/);
  assert.doesNotMatch(
    shader,
    /sourceLayer = layer;[\s\S]*?break;/,
  );
});

test('地形切片只向片元传入与接缝混合带相交的旧区层', () => {
  const rects = zone299Rects();
  const atXSeam = resolveClientMapActiveLayerIndices(
    { minX: 14500, maxX: 15000, minZ: 2500, maxZ: 3000 },
    rects,
  );
  assert.deepEqual(atXSeam, [2, 3]);

  const atYSeam = resolveClientMapActiveLayerIndices(
    { minX: 16000, maxX: 16500, minZ: 6800, maxZ: 7300 },
    rects,
  );
  assert.deepEqual(atYSeam, [1, 2]);

  const interior = resolveClientMapActiveLayerIndices(
    { minX: 15500, maxX: 16000, minZ: 3000, maxZ: 3500 },
    rects,
  );
  assert.deepEqual(interior, [2]);

  assert.deepEqual(resolveClientMapActiveLayerIndices(null, rects), []);
});
