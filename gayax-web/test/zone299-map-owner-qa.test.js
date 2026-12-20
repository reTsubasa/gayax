import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ZONE_299_LAYER_SPECS,
  inspectMapOwnerShaderContract,
  inspectZone299OwnerBoundary,
  inspectZone299OwnerPolicy,
} from '../src/zone299-map-owner-qa.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const rendererSource = fs.readFileSync(
  path.join(projectRoot, 'public', 'world-renderer.js'),
  'utf8',
);

function zone299World() {
  return {
    worldZoneId: '299',
    layers: ZONE_299_LAYER_SPECS.map((layer) => ({
      sourceZoneId: layer.sourceZoneId,
      rect: { ...layer.rect },
    })),
  };
}

test('Zone 299 owner QA 核对五区归属、空隙与精确 patch 激活', () => {
  const result = inspectZone299OwnerPolicy(zone299World());
  assert.deepEqual(result.layerIds, [
    '200',
    '201',
    '202',
    '203',
    '204',
  ]);
  assert.equal(result.interiors.length, 5);
  assert.equal(result.gaps.length, 6);
  assert.equal(result.patches.length, 3);
  assert.deepEqual(result.failures, []);
});

test('Zone 299 owner QA 在共享边上只产生一个确定赢家', () => {
  const world = zone299World();
  const result = inspectZone299OwnerBoundary(
    world,
    world.layers[3],
    world.layers[2],
    {
      axis: 'x',
      value: 15000,
      from: 2000,
      to: 5000,
    },
  );
  assert.equal(result.mode, 'exact-atomic-zone-owner');
  assert.equal(result.blendWidth, 0);
  assert.equal(result.boundaryWinner, '202');
  assert.deepEqual(result.failures, []);
  for (const sample of result.samples) {
    assert.equal(sample.before.owner, '203');
    assert.equal(sample.at.owner, '202');
    assert.equal(sample.after.owner, '202');
  }
});

test('Zone 299 owner QA 拒绝重叠、错误布局与 220 外扩', () => {
  const world = zone299World();
  world.layers[1].rect.minX = 14990;
  world.layers[1].rect.minY = 6990;
  const result = inspectZone299OwnerPolicy(world);
  assert.ok(result.failures.some(
    (failure) => failure.code === 'ZONE299_LAYER_RECT_MISMATCH',
  ));
  assert.ok(result.failures.some(
    (failure) => failure.code === 'ZONE299_LAYER_INTERIOR_OVERLAP',
  ));
});

test('Zone 299 owner shader 与渲染器 wiring 完整', () => {
  assert.deepEqual(
    inspectMapOwnerShaderContract(rendererSource).filter(
      (entry) => !entry.passed,
    ),
    [],
  );
});
