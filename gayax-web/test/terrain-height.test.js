import assert from 'node:assert/strict';
import test from 'node:test';

import { getSpawnGroup, listSpawnGroups } from '../src/game-data.js';
import { sampleGroundElevation } from '../src/jump-physics.js';
import {
  getTerrain,
  getTerrainHeight,
} from '../src/terrain.js';
import {
  AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE,
  AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
  auditSpawnTerrainAlignment,
  createTerrainHeightSampler,
  getTerrainHeightSampler,
  sampleAuthoritativeTerrainHeight,
  terrainHeightCapability,
} from '../src/terrain-height.js';

test('严格高度采样器按原始 10000/20 双线性公式拒绝越界', () => {
  const terrain = {
    id: 'synthetic',
    width: 2,
    height: 1,
    mapWidth: 31.25,
    mapHeight: 15.625,
    source: 'server-zoned',
    heightFile: 'synthetic.raw',
    heightStats: { samples: 6 },
  };
  const heights = Uint16Array.from([
    10000, 10020, 10040,
    10100, 10120, 10140,
  ]);
  const sampler = createTerrainHeightSampler(terrain, { heights });

  assert.equal(sampler.elevation(0, 0), 0);
  assert.equal(sampler.elevation(31.25, 15.625), 7);
  const midpoint = sampler.sample(31.25 / 4, 15.625 / 2);
  assert.ok(midpoint);
  assert.ok(Math.abs(midpoint.z - 3) < 1e-12);
  assert.equal(midpoint.cellX, 0);
  assert.equal(midpoint.cellY, 0);
  assert.equal(midpoint.fractionX, 0.5);
  assert.equal(midpoint.fractionY, 0.5);
  assert.equal(sampler.elevation(-0.001, 0), null);
  assert.equal(sampler.elevation(31.2501, 0), null);
  assert.equal(sampler.elevation(Number.NaN, 0), null);
});

test('权威能力元数据与回退结果明确区分高地形来源与越界', () => {
  const terrain = getTerrain('199');
  const capability = terrainHeightCapability(terrain);
  assert.equal(capability.supported, true);
  assert.equal(capability.registered, true);
  assert.equal(capability.source, AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE);
  assert.equal(capability.evidence, AUTHORITATIVE_TERRAIN_HEIGHT_EVIDENCE);
  assert.deepEqual(capability.bounds, {
    minX: 0,
    minY: 0,
    maxX: 10000,
    maxY: 20000,
  });
  assert.equal(capability.grid.expectedSamples, 1281 * 2561);
  assert.equal(capability.grid.vertexSpacingX, 7.8125);
  assert.equal(capability.grid.vertexSpacingY, 7.8125);

  const valid = sampleAuthoritativeTerrainHeight(
    terrain,
    5000,
    10000,
    { fallback: 77 },
  );
  assert.equal(valid.available, true);
  assert.equal(valid.fallbackUsed, false);
  assert.ok(Math.abs(valid.z - getTerrainHeight(terrain, 5000, 10000)) < 1e-12);
  assert.equal(valid.zoneId, '199');

  const invalid = sampleAuthoritativeTerrainHeight(
    terrain,
    -1,
    10000,
    { fallback: 77 },
  );
  assert.deepEqual(
    {
      available: invalid.available,
      fallbackUsed: invalid.fallbackUsed,
      z: invalid.z,
      reason: invalid.reason,
    },
    {
      available: false,
      fallbackUsed: true,
      z: 77,
      reason: 'out-of-bounds',
    },
  );

  const missing = sampleAuthoritativeTerrainHeight(
    { terrain: null },
    10,
    20,
    { fallback: 11 },
  );
  assert.equal(missing.z, 11);
  assert.equal(missing.reason, 'terrain-metadata-invalid');
});

test('Zone 199 高度采样与旧客户端 GRS 黄金样本逐点对齐', () => {
  const terrain = getTerrain('199');
  const sampler = getTerrainHeightSampler(terrain);
  const samples = [
    {
      x: 8322.919922,
      y: 13434.7,
      raw: 10145.074677167713,
      z: 7.253733858385658,
    },
    {
      x: 8279.465039,
      y: 13380.35,
      raw: 10106.67253184349,
      z: 5.3336265921744594,
    },
  ];
  for (const expected of samples) {
    const actual = sampler.sample(expected.x, expected.y);
    assert.ok(actual);
    assert.ok(Math.abs(actual.raw - expected.raw) < 1e-9);
    assert.ok(Math.abs(actual.z - expected.z) < 1e-9);
  }
});

test('缓存采样器与旧查询在真实 Zone 199 一致，跳跃复用严格地面接口', () => {
  const terrain = getTerrain('199');
  const sampler = getTerrainHeightSampler(terrain);
  assert.equal(sampler, getTerrainHeightSampler(terrain));
  for (const [x, y] of [
    [0, 0],
    [1234.5, 6789.25],
    [5000, 10000],
    [10000, 20000],
  ]) {
    assert.ok(
      Math.abs(sampler.elevation(x, y) - getTerrainHeight(terrain, x, y))
        < 1e-12,
    );
    assert.equal(
      sampleGroundElevation(
        { terrain },
        x,
        y,
        { terrainFallback: 99 },
      ),
      getTerrainHeight(terrain, x, y),
    );
  }
  assert.equal(
    sampleGroundElevation(
      { terrain },
      -1,
      0,
      { terrainFallback: 99 },
    ),
    99,
  );
});

test('Zone 199 刷点中心审计量化地形对齐并保留高差异组', () => {
  const terrain = getTerrain('199');
  const groups = listSpawnGroups('199');
  const audit = auditSpawnTerrainAlignment({
    terrain,
    spawnGroups: groups,
  });
  assert.equal(audit.zoneId, '199');
  assert.equal(audit.terrainAvailable, true);
  assert.equal(audit.groups, 3077);
  assert.equal(audit.compared, 3077);
  assert.equal(audit.groupsWithMobs, 2663);
  assert.equal(audit.within1, 2743);
  assert.equal(audit.overOutlierThreshold, 19);
  assert.equal(audit.forbiddenCenters, 0);
  assert.equal(audit.outliers[0].groupId, 1991328);
  assert.ok(Math.abs(audit.outliers[0].delta - (-806.3257184)) < 1e-9);
  assert.equal(getSpawnGroup(1991328).localX, 8492.1);
});
