import assert from 'node:assert/strict';
import test from 'node:test';

import {
  fitZoneMapLayout,
  resolveZoneEntryAnnouncement,
  resolveZoneMapArrow,
  resolveZoneMapCanvasLabel,
  resolveZoneMapSource,
  resolveZonePlaceName,
  worldRectToZoneMapCanvasRect,
  worldToZoneMapCanvasPoint,
} from '../public/zone-map-ux.js';

function close(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
}

test('真实 baseMap 层使用玩家可读地图文案，内部覆盖率与映射依据仍保留', () => {
  const world = { id: '399', name: '日出之国', width: 10000, height: 20000 };
  const mosaic = resolveZoneMapSource({
    status: 'base-map-mosaic',
    baseMapCoverage: {
      coverageRatio: 0.625,
      uncoveredPresentation: 'transparent-base-layer-with-terrain-fallback',
    },
    baseMapPresentation: { mappingBasis: 'B-inferred' },
    baseMapLayers: [
      {
        sourceZoneId: '300',
        assetUrl: '/api/client-map/assets/base300.png',
        worldRect: { minX: 0, minY: 10000, maxX: 5000, maxY: 15000 },
      },
      {
        sourceZoneId: '301',
        assetUrl: '/api/client-map/assets/base301.png',
        worldRect: { minX: 0, minY: 0, maxX: 5000, maxY: 5000 },
      },
      {
        sourceZoneId: 'out-of-bounds',
        assetUrl: '/api/client-map/assets/base999.png',
        worldRect: { minX: 12000, minY: 0, maxX: 15000, maxY: 5000 },
      },
    ],
  }, world);
  assert.equal(mosaic.status, 'base-map-mosaic');
  assert.equal(mosaic.layers.length, 2);
  assert.equal(mosaic.coverageRatio, 0.625);
  assert.equal(mosaic.coveragePercent, 62.5);
  assert.equal(mosaic.mappingBasis, 'B-inferred');
  assert.equal(mosaic.hasTerrainFallback, true);
  assert.equal(mosaic.label, '区域地图 · 已绘制 62.5%');
  assert.doesNotMatch(mosaic.label, /原版|证据|地形回退|B-inferred/);

  const raw = resolveZoneMapSource({
    status: 'raw-base-map',
    baseMapCoverage: { coverageRatio: 1 },
    baseMapPresentation: { mappingBasis: 'B-inferred' },
    basePng: { assetUrl: '/api/client-map/assets/base410.png' },
  }, { id: '410', name: '自由城市 妮塔', width: 5000, height: 5000 });
  assert.equal(raw.status, 'original-base-map');
  assert.equal(raw.layers.length, 1);
  assert.deepEqual(raw.layers[0].worldRect, {
    minX: 0,
    minY: 0,
    maxX: 5000,
    maxY: 5000,
  });
  assert.equal(raw.coveragePercent, 100);
  assert.equal(raw.hasTerrainFallback, false);
  assert.equal(raw.label, '完整区域地图');

  const fallback = resolveZoneMapSource(null, world);
  assert.equal(fallback.status, 'terrain-fallback');
  assert.equal(fallback.layers.length, 0);
  assert.equal(fallback.coverageRatio, 0);
  assert.equal(fallback.hasTerrainFallback, true);
  assert.equal(fallback.label, '区域地形图');
});

test('Zone 主地图使用 Y-down 坐标系并正确投影矩形', () => {
  const layout = fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: 5000,
    worldHeight: 10000,
    padding: 8,
  });
  close(layout.drawHeight, 132);
  close(layout.drawWidth, 66);
  close(layout.originX, 99);
  close(layout.originY, 8);

  const imageTopLeft = worldToZoneMapCanvasPoint(0, 0, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  const imageBottomRight = worldToZoneMapCanvasPoint(5000, 10000, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  const center = worldToZoneMapCanvasPoint(2500, 5000, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  close(imageTopLeft.x, 99);
  close(imageTopLeft.y, 8);
  close(imageBottomRight.x, 165);
  close(imageBottomRight.y, 140);
  close(center.x, 132);
  close(center.y, 74);

  const lowerLayer = worldRectToZoneMapCanvasRect({
    minX: 0,
    minY: 5000,
    maxX: 2500,
    maxY: 10000,
  }, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  close(lowerLayer.x, 99);
  close(lowerLayer.y, 74);
  close(lowerLayer.width, 33);
  close(lowerLayer.height, 66);
});

test('角色方向箭头按 Y-down 主地图与真实移动向量旋转', () => {
  const cases = [
    [{ dirX: 0, dirY: 1 }, Math.PI],
    [{ dirX: 1, dirY: 0 }, Math.PI / 2],
    [{ dirX: 0, dirY: -1 }, 0],
    [{ dirX: -1, dirY: 0 }, -Math.PI / 2],
    [{ dirX: 1, dirY: 1 }, 3 * Math.PI / 4],
  ];
  for (const [direction, expectedRotation] of cases) {
    const arrow = resolveZoneMapArrow({ ...direction, moving: true });
    assert.equal(arrow.hasDirection, true);
    assert.equal(arrow.isMoving, true);
    close(arrow.rotation, expectedRotation);
  }
  const fallback = resolveZoneMapArrow({
    dirX: 0,
    dirY: 0,
    fallbackRotation: Math.PI / 2,
    moving: true,
  });
  assert.equal(fallback.hasDirection, false);
  assert.equal(fallback.isMoving, false);
  close(fallback.rotation, Math.PI / 2);
  close(fallback.x, 1);
  close(fallback.y, 0);
});

test('首次进入与传送抵达使用同一地区播报并按键去重', () => {
  const starterPayload = {
    world: {
      id: '399',
      name: '日出之国',
      starterVillage: { villageName: '兰蒂' },
      spawn: { x: 3830, y: 1375 },
    },
    travel: {
      node: {
        id: '399',
        name: '日出之国',
        starterVillage: true,
        villageName: '兰蒂',
      },
    },
    tick: 42,
  };
  assert.equal(resolveZonePlaceName(starterPayload.world, starterPayload.travel), '兰蒂');
  const initial = resolveZoneEntryAnnouncement(starterPayload, { mode: 'initial' });
  assert.equal(initial.text, '进入兰蒂地区。');
  assert.equal(initial.key, '399:tick:42');
  assert.equal(initial.shouldAnnounce, true);
  assert.equal(initial.duplicate, false);

  const travel = resolveZoneEntryAnnouncement(starterPayload, {
    mode: 'travel',
    previousKey: initial.key,
  });
  assert.equal(travel.text, '进入兰蒂地区。');
  assert.equal(travel.key, initial.key);
  assert.equal(travel.shouldAnnounce, false);
  assert.equal(travel.duplicate, true);

  const nextEntry = resolveZoneEntryAnnouncement({
    world: {
      id: '399',
      name: '日出之国',
      starterVillage: { villageName: '兰蒂' },
      spawn: { x: 3830, y: 1375 },
    },
    tick: 43,
  }, { previousKey: initial.key });
  assert.equal(nextEntry.shouldAnnounce, true);
  assert.equal(nextEntry.key, '399:tick:43');

  const nonStarter = resolveZoneEntryAnnouncement({
    world: { id: '410', name: '自由城市 妮塔', spawn: { x: 2500, y: 2500 } },
    entrySequence: 7,
  }, { previousKey: null });
  assert.equal(nonStarter.text, '进入自由城市 妮塔地区。');
  assert.equal(nonStarter.key, '410:seq:7');
});

test('地图无障碍标签说明地区名称且不暴露内部映射依据', () => {
  const plan = resolveZoneMapSource({
    baseMapCoverage: { coverageRatio: 0.625 },
    baseMapPresentation: { mappingBasis: 'B-inferred' },
    baseMapLayers: [{
      assetUrl: '/api/client-map/assets/base300.png',
      worldRect: { minX: 0, minY: 0, maxX: 5000, maxY: 5000 },
    }],
  }, { id: '399', width: 10000, height: 20000 });
  const label = resolveZoneMapCanvasLabel({ title: '兰蒂', plan });
  assert.match(label, /^当前区域主地图：兰蒂。/);
  assert.match(label, /区域地图 · 已绘制 62\.5%/);
  assert.doesNotMatch(label, /原版|证据|地形回退|B-inferred/);
});
