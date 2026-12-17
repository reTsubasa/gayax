import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CLIENT_BASE_MAP_IMAGE_ORIENTATION,
  CLIENT_BASE_MAP_PLACEMENT_POLICY,
  buildClientWorldBaseMaps,
} from '../src/client-map-placement.js';

const ZONES = [
  { id: '100', name: '100', server: { bounds: { minX: -5000, minY: 45000, maxX: 0, maxY: 50000, width: 5000, height: 5000 } } },
  { id: '101', name: '101', server: { bounds: { minX: -10000, minY: 42500, maxX: -5000, maxY: 47500, width: 5000, height: 5000 } } },
  { id: '102', name: '102', server: { bounds: { minX: -5000, minY: 40000, maxX: 0, maxY: 45000, width: 5000, height: 5000 } } },
  { id: '103', name: '103', server: { bounds: { minX: -5000, minY: 35000, maxX: 0, maxY: 40000, width: 5000, height: 5000 } } },
  { id: '104', name: '104', server: { bounds: { minX: -5000, minY: 30000, maxX: 0, maxY: 35000, width: 5000, height: 5000 } } },
  { id: '199', name: '199', server: { bounds: { minX: -10000, minY: 30000, maxX: 0, maxY: 50000, width: 10000, height: 20000 } } },
  { id: '500', name: '500', server: { bounds: { minX: -20000, minY: 3000, maxX: -15000, maxY: 8000, width: 5000, height: 5000 } } },
  { id: '501', name: '501', server: { bounds: { minX: -15000, minY: 3000, maxX: -10000, maxY: 8000, width: 5000, height: 5000 } } },
  { id: '502', name: '502', server: { bounds: { minX: -20000, minY: -2000, maxX: -15000, maxY: 3000, width: 5000, height: 5000 } } },
  { id: '503', name: '503', server: { bounds: { minX: -15000, minY: -2000, maxX: -10000, maxY: 3000, width: 5000, height: 5000 } } },
  { id: '599', name: '599', server: { bounds: { minX: -20000, minY: -2000, maxX: -10000, maxY: 8000, width: 10000, height: 10000 } } },
  { id: '410', name: '410', server: { bounds: { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000, width: 5000, height: 5000 } } },
];

function map(id) {
  return {
    id,
    basePng: {
      entryName: `/base${id}.png`,
      file: { path: `imports/gayax-client/map/base${id}.png` },
      header: { width: 1024, height: 1024 },
    },
    tob: {
      entryName: `/z${id}.tob`,
      file: { path: `imports/gayax-client/map/tob/z${id}.tob` },
      recordCount: 1,
      typeCounts: { 2: 1 },
    },
  };
}

test('现代大区底图按旧子区全局 bounds 的 Y-down 坐标拼合且保留未覆盖空洞', () => {
  const ids = ['100', '101', '102', '103', '104', '500', '501', '502', '503', '410'];
  const worlds = buildClientWorldBaseMaps(ZONES, ids.map(map));
  const world199 = worlds.find((entry) => entry.worldZoneId === '199');
  assert.equal(world199.kind, 'legacy-subzone-mosaic');
  assert.equal(world199.policy, CLIENT_BASE_MAP_PLACEMENT_POLICY);
  assert.equal(world199.mappingBasis, 'B-inferred');
  assert.equal(CLIENT_BASE_MAP_IMAGE_ORIENTATION, 'world-y-down');
  assert.match(world199.evidence.orientation, /世界 Y 增大对应图像底部/);
  assert.doesNotMatch(world199.evidence.orientation, /北向朝上/);
  assert.deepEqual(
    world199.layers.map((layer) => [layer.sourceZoneId, layer.localRect]),
    [
      ['100', { x: 5000, y: 15000, width: 5000, height: 5000 }],
      ['101', { x: 0, y: 12500, width: 5000, height: 5000 }],
      ['102', { x: 5000, y: 10000, width: 5000, height: 5000 }],
      ['103', { x: 5000, y: 5000, width: 5000, height: 5000 }],
      ['104', { x: 5000, y: 0, width: 5000, height: 5000 }],
    ],
  );
  assert.deepEqual(
    world199.layers.map((layer) => layer.worldRect.minY),
    [15000, 12500, 10000, 5000, 0],
  );
  assert.equal(world199.coverage.coverageRatio, 0.625);
  assert.equal(world199.coverage.outsideWorldRecords, 0);
  assert.match(world199.evidence.gaps, /不伪造原版底图/);

  const world599 = worlds.find((entry) => entry.worldZoneId === '599');
  assert.deepEqual(
    world599.layers.map((layer) => layer.localRect),
    [
      { x: 0, y: 5000, width: 5000, height: 5000 },
      { x: 5000, y: 5000, width: 5000, height: 5000 },
      { x: 0, y: 0, width: 5000, height: 5000 },
      { x: 5000, y: 0, width: 5000, height: 5000 },
    ],
  );
  assert.equal(world599.coverage.coverageRatio, 1);

  const world410 = worlds.find((entry) => entry.worldZoneId === '410');
  assert.equal(world410.kind, 'standalone-base-map');
  assert.equal(world410.policy, 'standalone-zone-bounds-y-down');
  assert.deepEqual(world410.layers[0].localRect, {
    x: 0,
    y: 0,
    width: 5000,
    height: 5000,
  });
});

test('底图层拒绝越界源区且不吞掉输入数组', () => {
  const zones = structuredClone(ZONES);
  const original = JSON.stringify(zones);
  const maps = ['100'].map(map);
  const worlds = buildClientWorldBaseMaps(zones, maps);
  assert.equal(worlds.length, 1);
  assert.equal(JSON.stringify(zones), original);

  zones.find((zone) => zone.id === '100').server.bounds = {
    minX: -10001,
    minY: 45000,
    maxX: 0,
    maxY: 50000,
    width: 10001,
    height: 5000,
  };
  assert.throws(
    () => buildClientWorldBaseMaps(zones, maps),
    /bounds 不在世界 Zone 199 内/,
  );
});
