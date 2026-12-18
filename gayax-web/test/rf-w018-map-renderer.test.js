import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildClientDetailDataTextures,
  mapClientDetailTextureLayers,
  resolveClientDetailRuntimeLayers,
} from '../public/client-detail-runtime.js';
import {
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  resolveClientBaseMapLayers,
  resolveClientBaseMapRuntimeSelection,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';
import {
  resolveZoneEntryAnnouncement,
  resolveZoneMapArrow,
  resolveZoneMapCanvasLabel,
  resolveZoneMapSource,
} from '../public/zone-map-ux.js';
import { clientMapSummary } from '../src/client-map.js';
import { WORLDS } from '../src/worlds.js';

const EXPECTED_499_IDS = Object.freeze([
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409', '410',
]);

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
}

test('499 显式运行时选择 canonical 11 层且保留 W016 历史字段', () => {
  const summary = clientMapSummary('499');
  assert.ok(summary);
  assert.equal(summary.baseMapLayers.length, 10);
  assert.deepEqual(
    summary.baseMapLayers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS.slice(0, 10),
  );
  assert.equal(summary.canonicalBaseMapLayers.length, 11);
  assert.deepEqual(
    summary.canonicalBaseMapLayers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(summary.baseMapCoverage.coveredArea, 250_000_000);
  close(summary.baseMapCoverage.coverageRatio, 250_000_000 / 550_000_000);
  assert.equal(summary.canonicalBaseMapCoverage.coveredArea, 275_000_000);
  assert.equal(summary.canonicalBaseMapCoverage.coverageRatio, 0.5);
  assert.equal(summary.baseMapRenderAuthority.rendererActivated, false);
  assert.equal(
    summary.baseMapRenderAuthority.activationState,
    'deferred-renderer-cutover',
  );

  const runtime = summary.baseMapRuntime;
  assert.equal(runtime.schema, 1);
  assert.equal(runtime.sourceField, 'canonicalBaseMapLayers');
  assert.equal(runtime.composition, 'canonical');
  assert.equal(runtime.activationState, 'canonical-runtime-active');
  assert.equal(runtime.rendererActivated, true);
  assert.equal(runtime.layers.length, 11);
  assert.deepEqual(
    runtime.layers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(runtime.coverage.coverageRatio, 0.5);
  assert.deepEqual(runtime.identity, {
    zoneId: '499',
    parentZoneId: '499',
    regionZoneId: '499',
    runtimeZoneId: '499',
    parentDisplayName: '国界',
    regionDisplayName: '国界',
    displayName: '国界 / 国界',
  });
});

test('499 WebGL 底图消费唯一 410 接缝成员并保持 Y-down 矩形', () => {
  const world = WORLDS.get('499');
  assert.ok(world);
  const layers = resolveClientBaseMapLayers(world);
  assert.equal(layers.length, 11);
  assert.deepEqual(
    layers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(new Set(layers.map((layer) => layer.sourceZoneId)).size, 11);
  assert.equal(layers.some((layer) => layer.sourceZoneId === '420'), false);
  assert.ok(layers.every((layer) => (
    layer.assetUrl === `/api/client-map/assets/base${layer.sourceZoneId}.png`
  )));
  assert.deepEqual(layers.at(-1).rect, {
    minX: 10000,
    minY: 12000,
    maxX: 15000,
    maxY: 17000,
    width: 5000,
    height: 5000,
  });

  assert.deepEqual(resolveClientBaseMapRuntimeSelection(world), {
    sourceField: 'canonicalBaseMapLayers',
    composition: 'canonical',
    activationState: 'canonical-runtime-active',
    rendererActivated: true,
    identity: {
      zoneId: '499',
      parentZoneId: '499',
      regionZoneId: '499',
      runtimeZoneId: '499',
      parentDisplayName: '国界',
      regionDisplayName: '国界',
      displayName: '国界 / 国界',
    },
  });
});

test('499 detail 与主地图卡同步为 11 层和 50% 覆盖', () => {
  const world = WORLDS.get('499');
  const detailLayers = resolveClientDetailRuntimeLayers(world);
  assert.equal(detailLayers.length, 11);
  assert.deepEqual(
    detailLayers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(
    detailLayers.reduce((sum, layer) => sum + layer.infoRows.length, 0),
    1100,
  );
  assert.equal(world.clientDetail.stats.layerCount, 11);
  assert.equal(world.clientDetail.stats.archivedLayerCount, 11);
  assert.equal(world.clientDetail.stats.enabledChunkCount, 0);
  assert.deepEqual(world.clientDetail.detailTextureIds, [157]);

  const textureLayers = mapClientDetailTextureLayers(
    world.clientDetail.detailTextureIds,
    world.clientDetail.decalKeys,
    world.clientDetail.lightingZoneIds,
  );
  const dataTextures = buildClientDetailDataTextures(
    detailLayers,
    textureLayers,
  );
  assert.equal(dataTextures.layerCount, 11);
  assert.equal(dataTextures.info0.length, 100 * 11 * 4);
  assert.equal(dataTextures.info3.length, 100 * 11);

  const plan = resolveZoneMapSource(world.clientMap, world);
  assert.equal(plan.status, 'base-map-mosaic');
  assert.equal(plan.layers.length, 11);
  assert.deepEqual(
    plan.layers.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(plan.coverageRatio, 0.5);
  assert.equal(plan.coveragePercent, 50);
  assert.equal(plan.label, '区域地图 · 已绘制 50%');
  assert.equal(plan.runtime.sourceField, 'canonicalBaseMapLayers');
  assert.equal(plan.identity.displayName, '国界 / 国界');
  assert.match(
    resolveZoneMapCanvasLabel({ title: '国界', plan }),
    /区域地图 · 已绘制 50%/,
  );
});

test('410 standalone、420 遮蔽与其余父区运行态保持不漂移', () => {
  const standalone = WORLDS.get('410');
  assert.ok(standalone);
  const standaloneLayers = resolveClientBaseMapLayers(standalone);
  assert.equal(standaloneLayers.length, 1);
  assert.equal(standaloneLayers[0].sourceZoneId, '410');
  assert.deepEqual(standaloneLayers[0].rect, {
    minX: 0,
    minY: 0,
    maxX: 5000,
    maxY: 5000,
    width: 5000,
    height: 5000,
  });
  assert.deepEqual(resolveClientBaseMapRuntimeSelection(standalone), {
    sourceField: 'baseMapLayers',
    composition: 'standalone',
    activationState: 'playable-standalone',
    rendererActivated: true,
    identity: {
      zoneId: '410',
      parentZoneId: '499',
      regionZoneId: '410',
      runtimeZoneId: '410',
      parentDisplayName: '国界',
      regionDisplayName: '自由城市 妮塔',
      displayName: '国界 / 自由城市 妮塔',
    },
  });
  const standalonePlan = resolveZoneMapSource(
    standalone.clientMap,
    standalone,
  );
  assert.equal(standalonePlan.layers.length, 1);
  assert.equal(standalonePlan.coverageRatio, 1);
  assert.equal(standalonePlan.label, '完整区域地图');
  assert.equal(standalone.clientDetail.stats.layerCount, 1);
  assert.equal(clientMapSummary('420'), null);

  const expected = {
    199: { count: 5, label: '区域地图 · 已绘制 62.5%' },
    299: { count: 5, label: '区域地图 · 已绘制 52.1%' },
    399: { count: 5, label: '区域地图 · 已绘制 62.5%' },
    599: { count: 4, label: '完整区域地图' },
  };
  for (const [zoneId, spec] of Object.entries(expected)) {
    const world = WORLDS.get(zoneId);
    const layers = resolveClientBaseMapLayers(world);
    const plan = resolveZoneMapSource(world.clientMap, world);
    const selection = resolveClientBaseMapRuntimeSelection(world);
    assert.equal(layers.length, spec.count, zoneId);
    assert.equal(world.clientDetail.stats.layerCount, spec.count, zoneId);
    assert.equal(plan.layers.length, spec.count, zoneId);
    assert.equal(plan.label, spec.label, zoneId);
    assert.equal(selection.sourceField, 'baseMapLayers', zoneId);
    assert.equal(selection.rendererActivated, true, zoneId);
  }
});

test('499 canonical 三处 410 接缝在 220 混合带内保持 50/50 权重', () => {
  assert.equal(CLIENT_MAP_LAYER_BLEND_WIDTH, 220);
  const layers = resolveClientBaseMapLayers(WORLDS.get('499'));
  const rects = layers.map((layer) => layer.rect);
  const cases = [
    {
      neighbor: '400',
      seam: { x: 12500, y: 12000 },
    },
    {
      neighbor: '403',
      seam: { x: 10000, y: 14500 },
    },
    {
      neighbor: '407',
      seam: { x: 15000, y: 12500 },
    },
  ];
  for (const { neighbor, seam } of cases) {
    const contributions = resolveClientMapLayerWeights(
      seam,
      rects,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    );
    assert.deepEqual(
      contributions.map((entry) => ({
        sourceZoneId: layers[entry.index].sourceZoneId,
        weight: entry.weight,
      })),
      [
        { sourceZoneId: neighbor, weight: 0.5 },
        { sourceZoneId: '410', weight: 0.5 },
      ],
    );
    const active = resolveClientMapActiveLayerIndices(
      { minX: seam.x, minZ: seam.y, maxX: seam.x, maxZ: seam.y },
      rects,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    );
    assert.deepEqual(
      active.map((index) => layers[index].sourceZoneId).sort(),
      [neighbor, '410'].sort(),
    );
  }

  const before = resolveClientMapLayerWeights(
    { x: 12500, y: 11900 },
    rects,
    CLIENT_MAP_LAYER_BLEND_WIDTH,
  );
  const after = resolveClientMapLayerWeights(
    { x: 12500, y: 12100 },
    rects,
    CLIENT_MAP_LAYER_BLEND_WIDTH,
  );
  assert.ok(
    before.find((entry) => layers[entry.index].sourceZoneId === '410').weight < 0.5,
  );
  assert.ok(
    after.find((entry) => layers[entry.index].sourceZoneId === '410').weight > 0.5,
  );
});

test('Y-down 箭头、地区播报模板与双层身份元数据保持一致', () => {
  const directions = [
    [{ dirX: 0, dirY: 1 }, Math.PI],
    [{ dirX: 1, dirY: 0 }, Math.PI / 2],
    [{ dirX: 0, dirY: -1 }, 0],
    [{ dirX: -1, dirY: 0 }, -Math.PI / 2],
    [{ dirX: 1, dirY: 1 }, 3 * Math.PI / 4],
  ];
  for (const [direction, expectedRotation] of directions) {
    const arrow = resolveZoneMapArrow({ ...direction, moving: true });
    assert.equal(arrow.hasDirection, true);
    assert.equal(arrow.isMoving, true);
    close(arrow.rotation, expectedRotation);
  }

  const entry499 = resolveZoneEntryAnnouncement({
    world: WORLDS.get('499'),
    tick: 1,
  });
  assert.equal(entry499.key, '499:tick:1');
  assert.equal(entry499.text, '进入国界地区。');
  assert.equal(entry499.identity.parentDisplayName, '国界');
  assert.equal(entry499.identity.regionDisplayName, '国界');

  const entry410 = resolveZoneEntryAnnouncement({
    world: WORLDS.get('410'),
    tick: 2,
  });
  assert.equal(entry410.key, '410:tick:2');
  assert.equal(entry410.text, '进入自由城市 妮塔地区。');
  assert.equal(entry410.identity.parentDisplayName, '国界');
  assert.equal(entry410.identity.regionDisplayName, '自由城市 妮塔');
  assert.equal(entry410.identity.displayName, '国界 / 自由城市 妮塔');
});

test('旧夹具缺少 baseMapRuntime 时三个消费者统一回退 raw 层', () => {
  const legacyWorld = {
    id: '199',
    name: '北海之国',
    width: 10000,
    height: 20000,
    clientMap: {
      status: 'base-map-mosaic',
      baseMapCoverage: { coverageRatio: 0.25 },
      baseMapPresentation: { mappingBasis: 'B-inferred' },
      baseMapLayers: [{
        sourceZoneId: '100',
        assetUrl: '/api/client-map/assets/base100.png',
        worldRect: { minX: 0, minY: 0, maxX: 5000, maxY: 10000 },
      }],
    },
  };
  const rendererLayers = resolveClientBaseMapLayers(legacyWorld);
  assert.equal(rendererLayers.length, 1);
  assert.equal(rendererLayers[0].sourceZoneId, '100');
  const selection = resolveClientBaseMapRuntimeSelection(legacyWorld);
  assert.equal(selection.sourceField, 'baseMapLayers');
  assert.equal(selection.composition, 'legacy-fallback');
  assert.equal(selection.rendererActivated, false);
  const plan = resolveZoneMapSource(legacyWorld.clientMap, legacyWorld);
  assert.equal(plan.layers.length, 1);
  assert.equal(plan.coverageRatio, 0.25);
  assert.equal(plan.label, '区域地图 · 已绘制 25%');

  const runtimeWorld = {
    ...legacyWorld,
    clientMap: {
      ...legacyWorld.clientMap,
      baseMapRuntime: {
        schema: 1,
        sourceField: 'canonicalBaseMapLayers',
        composition: 'canonical',
        activationState: 'canonical-runtime-active',
        rendererActivated: true,
        coverage: { coverageRatio: 0.5 },
        mappingBasis: 'B-inferred',
        layers: [{
          sourceZoneId: '410',
          assetUrl: '/api/client-map/assets/base410.png',
          worldRect: { minX: 5000, minY: 0, maxX: 10000, maxY: 5000 },
        }],
      },
    },
  };
  assert.deepEqual(
    resolveClientBaseMapLayers(runtimeWorld).map((layer) => layer.sourceZoneId),
    ['410'],
  );
  const runtimePlan = resolveZoneMapSource(
    runtimeWorld.clientMap,
    runtimeWorld,
  );
  assert.deepEqual(
    runtimePlan.layers.map((layer) => layer.sourceZoneId),
    ['410'],
  );
  assert.equal(runtimePlan.coverageRatio, 0.5);
});
