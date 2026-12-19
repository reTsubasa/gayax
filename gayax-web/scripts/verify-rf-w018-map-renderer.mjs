import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
  resolveZoneMapSource,
} from '../public/zone-map-ux.js';
import { clientMapSummary } from '../src/client-map.js';
import { clientDetailWorldLayout } from '../src/client-detail.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const webRoot = path.join(projectRoot, 'gayax-web');
const outputDirectory = path.join(
  webRoot,
  'output',
  'forward-rf-w018-map-renderer',
);
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const playwrightCorePath =
  'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

const EXPECTED_499_IDS = Object.freeze([
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409', '410',
]);

const PRODUCTION_INPUTS = Object.freeze({
  clientMap: 'gayax-web/src/client-map.js',
  worlds: 'gayax-web/src/worlds.js',
  worldRenderer: 'gayax-web/public/world-renderer.js',
  zoneMapUx: 'gayax-web/public/zone-map-ux.js',
  clientMapPlacement: 'gayax-web/src/client-map-placement.js',
  mapZoneAuthority: 'gayax-web/src/map-zone-authority.js',
  clientDetail: 'gayax-web/src/client-detail.js',
  clientDetailRuntime: 'gayax-web/public/client-detail-runtime.js',
});

const UPSTREAM_EVIDENCE = Object.freeze({
  E67: 'Gayax逆向知识库/06-分析轮次/2026-12-17-15-RR-W003D-地图方向反例与30图对位QA.md',
  E80: 'Gayax逆向知识库/06-分析轮次/2026-12-17-28-RR-MAP-E80-现代detail消费链与Zone599上偏取证.md',
  E116: 'Gayax逆向知识库/06-分析轮次/2026-12-18-64-RR-06-RR-07-E116-地图传送重连动态对象type4与水体运行态.md',
  E121: 'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-06-E121-49Zone地区内容与旧区分片场景资产完整性矩阵.md',
  E122: 'Gayax逆向知识库/06-分析轮次/2026-12-18-73-RR-06-E122-ZoneData55行地区解析与五组split传送边界静态复核.md',
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function readFileIdentity(logicalPath) {
  const absolutePath = path.resolve(projectRoot, logicalPath);
  if (!fs.existsSync(absolutePath)) {
    return {
      logicalPath,
      exists: false,
      bytes: null,
      sha256: null,
    };
  }
  const bytes = fs.readFileSync(absolutePath);
  return {
    logicalPath,
    exists: true,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

function pngIdentity(filePath) {
  const bytes = fs.readFileSync(filePath);
  assert.equal(
    bytes.subarray(0, 8).toString('hex'),
    '89504e470d0a1a0a',
    `${path.basename(filePath)} 不是 PNG`,
  );
  assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR');
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

function compactIdentity(identity) {
  if (!identity) return null;
  return {
    zoneId: identity.zoneId ?? null,
    parentZoneId: identity.parentZoneId ?? null,
    regionZoneId: identity.regionZoneId ?? null,
    runtimeZoneId: identity.runtimeZoneId ?? null,
    parentDisplayName: identity.parentDisplayName ?? null,
    regionDisplayName: identity.regionDisplayName ?? null,
    displayName: identity.displayName ?? null,
  };
}

function compactCoverage(coverage) {
  if (!coverage) return null;
  return {
    layerCount: coverage.layerCount,
    coveredArea: coverage.coveredArea,
    worldArea: coverage.worldArea,
    coverageRatio: coverage.coverageRatio,
    outsideWorldRecords: coverage.outsideWorldRecords,
    uncoveredPresentation: coverage.uncoveredPresentation,
  };
}

function compactLayer(layer) {
  return {
    layerIndex: layer.layerIndex ?? null,
    sourceZoneId: layer.sourceZoneId,
    assetUrl: layer.assetUrl ?? null,
    worldRect: layer.worldRect ? { ...layer.worldRect } : null,
    rect: layer.rect ? { ...layer.rect } : null,
    mappingBasis: layer.mappingBasis ?? null,
  };
}

function compactDetailStats(detail) {
  const layers = Array.isArray(detail?.layers) ? detail.layers : [];
  return {
    layerCount: layers.length,
    sourceZoneIds: layers.map((layer) => layer.sourceZoneId),
    chunkCount: layers.reduce(
      (sum, layer) => sum + (layer.infoRows?.length ?? 0),
      0,
    ),
    archivedLayerCount:
      detail?.stats?.archivedLayerCount
      ?? layers.filter((layer) => layer.archiveReady).length,
    enabledChunkCount:
      detail?.stats?.enabledChunkCount
      ?? layers.reduce((sum, layer) => sum + (layer.enabledChunkCount ?? 0), 0),
    baseDetailIds: [...(detail?.detailTextureIds ?? [])],
    baseDetailIdSource: 'detailTextureIds',
  };
}

function compactPlan(plan) {
  return {
    status: plan.status,
    layerCount: plan.layers.length,
    sourceZoneIds: plan.layers.map((layer) => layer.sourceZoneId),
    layers: plan.layers.map((layer) => ({
      sourceZoneId: layer.sourceZoneId,
      assetUrl: layer.assetUrl,
      worldRect: { ...layer.worldRect },
    })),
    coverageRatio: plan.coverageRatio,
    coveragePercent: plan.coveragePercent,
    mappingBasis: plan.mappingBasis,
    hasTerrainFallback: plan.hasTerrainFallback,
    uncoveredPresentation: plan.uncoveredPresentation,
    label: plan.label,
    runtime: plan.runtime ? { ...plan.runtime } : null,
    identity: compactIdentity(plan.identity),
  };
}

export function buildSourceEvidence() {
  return {
    schema: 'gayax-rf-w018-source-evidence-v1',
    task: 'RF-W018',
    baseline: {
      head: 'e165ee7',
      authorityBaseline: '93c3745',
      version: '0.2.6',
    },
    productionInputs: Object.fromEntries(
      Object.entries(PRODUCTION_INPUTS).map(([key, logicalPath]) => [
        key,
        readFileIdentity(logicalPath),
      ]),
    ),
    verificationInputs: {
      verifier: readFileIdentity(
        'gayax-web/scripts/verify-rf-w018-map-renderer.mjs',
      ),
      test: readFileIdentity(
        'gayax-web/test/rf-w018-map-renderer.test.js',
      ),
    },
    upstreamEvidence: Object.fromEntries(
      Object.entries(UPSTREAM_EVIDENCE).map(([key, logicalPath]) => [
        key,
        readFileIdentity(logicalPath),
      ]),
    ),
    evidenceBoundary: {
      e121:
        'terrain fuse 含 410；499 canonical 追加 410 是 RF-W016 B 级组合策略，不冒充原版 499 选择器 A 级事实。',
      e122:
        '410/420 共框；420 保持 server-only shadow，本轮不进入视觉层，也不由几何反推传送。',
      e123:
        '消费静态播报模板 进入%s地区。 与 Y-down 方向回归；五图地区主地图仍为残余。',
      e126:
        'location.txt 半径定位与 live GUI 接线尚无完整最终产物，本轮保持 residual。',
    },
  };
}

function snapshotWorld(zoneId) {
  const world = WORLDS.get(zoneId);
  assert.ok(world, `missing world ${zoneId}`);
  const summary = clientMapSummary(zoneId);
  const layers = resolveClientBaseMapLayers(world);
  const plan = resolveZoneMapSource(world.clientMap, world);
  const detailRuntime = resolveClientDetailRuntimeLayers(world);
  return {
    zoneId,
    width: world.width,
    height: world.height,
    summaryStatus: summary?.status ?? null,
    rawLayerCount: summary?.baseMapLayers?.length ?? 0,
    canonicalLayerCount: summary?.canonicalBaseMapLayers?.length ?? 0,
    historicalRenderAuthority: summary?.baseMapRenderAuthority
      ? { ...summary.baseMapRenderAuthority }
      : null,
    runtime: summary?.baseMapRuntime
      ? {
          schema: summary.baseMapRuntime.schema,
          sourceField: summary.baseMapRuntime.sourceField,
          composition: summary.baseMapRuntime.composition,
          activationState: summary.baseMapRuntime.activationState,
          rendererActivated: summary.baseMapRuntime.rendererActivated,
          layerCount: summary.baseMapRuntime.layers.length,
          sourceZoneIds:
            summary.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
          coverage: compactCoverage(summary.baseMapRuntime.coverage),
          identity: compactIdentity(summary.baseMapRuntime.identity),
        }
      : null,
    renderer: {
      selection: resolveClientBaseMapRuntimeSelection(world),
      layerCount: layers.length,
      sourceZoneIds: layers.map((layer) => layer.sourceZoneId),
      layers: layers.map(compactLayer),
    },
    plan: compactPlan(plan),
    detail: {
      server: compactDetailStats(world.clientDetail),
      runtime: compactDetailStats({
        layers: detailRuntime,
        detailTextureIds: world.clientDetail.detailTextureIds,
        stats: world.clientDetail.stats,
      }),
    },
  };
}

export function buildOffsetBefore() {
  const world499 = WORLDS.get('499');
  const rawSummary = clientMapSummary('499');
  const legacyClientMap = { ...rawSummary };
  delete legacyClientMap.baseMapRuntime;
  const legacyWorld = { ...world499, clientMap: legacyClientMap };
  const beforeLayers = resolveClientBaseMapLayers(legacyWorld);
  const beforePlan = resolveZoneMapSource(legacyClientMap, legacyWorld);
  const beforeDetail = clientDetailWorldLayout(rawSummary.baseMapLayers);
  const afterLayers = resolveClientBaseMapLayers(world499);
  const afterPlan = resolveZoneMapSource(world499.clientMap, world499);
  const afterDetail = world499.clientDetail;
  const beforeCoveredArea = rawSummary.baseMapCoverage.coveredArea;
  const afterCoveredArea = rawSummary.canonicalBaseMapCoverage.coveredArea;
  return {
    schema: 'gayax-rf-w018-offset-before-v1',
    task: 'RF-W018',
    baselineHead: 'e165ee7',
    before: {
      clientMapSummary: {
        baseMapLayerCount: rawSummary.baseMapLayers.length,
        canonicalBaseMapLayerCount: rawSummary.canonicalBaseMapLayers.length,
        rendererActivated:
          rawSummary.baseMapRenderAuthority.rendererActivated,
        activationState:
          rawSummary.baseMapRenderAuthority.activationState,
      },
      renderer: {
        layerCount: beforeLayers.length,
        sourceZoneIds: beforeLayers.map((layer) => layer.sourceZoneId),
      },
      zoneMap: compactPlan(beforePlan),
      detail: compactDetailStats(beforeDetail),
      coverageArea: beforeCoveredArea,
      coverageRatio: rawSummary.baseMapCoverage.coverageRatio,
    },
    after: {
      clientMapSummary: {
        baseMapLayerCount: rawSummary.baseMapLayers.length,
        canonicalBaseMapLayerCount: rawSummary.canonicalBaseMapLayers.length,
        runtimeBaseMapLayerCount: rawSummary.baseMapRuntime.layers.length,
        historicalRendererActivated:
          rawSummary.baseMapRenderAuthority.rendererActivated,
        runtimeRendererActivated: rawSummary.baseMapRuntime.rendererActivated,
      },
      renderer: {
        layerCount: afterLayers.length,
        sourceZoneIds: afterLayers.map((layer) => layer.sourceZoneId),
      },
      zoneMap: compactPlan(afterPlan),
      detail: compactDetailStats(afterDetail),
      coverageArea: afterCoveredArea,
      coverageRatio: rawSummary.canonicalBaseMapCoverage.coverageRatio,
    },
    delta: {
      layerCount: afterLayers.length - beforeLayers.length,
      sourceZoneIdsAdded: afterLayers
        .map((layer) => layer.sourceZoneId)
        .filter((zoneId) => !beforeLayers.some(
          (layer) => layer.sourceZoneId === zoneId,
        )),
      detailLayerCount:
        compactDetailStats(afterDetail).layerCount
        - compactDetailStats(beforeDetail).layerCount,
      detailChunkCount:
        compactDetailStats(afterDetail).chunkCount
        - compactDetailStats(beforeDetail).chunkCount,
      coveredArea: afterCoveredArea - beforeCoveredArea,
      coverageRatio:
        rawSummary.canonicalBaseMapCoverage.coverageRatio
        - rawSummary.baseMapCoverage.coverageRatio,
      displayedCoveragePercent:
        afterPlan.coveragePercent - beforePlan.coveragePercent,
    },
    invariantWorlds: {
      199: {
        layerCount: resolveClientBaseMapLayers(WORLDS.get('199')).length,
        detailLayerCount: WORLDS.get('199').clientDetail.stats.layerCount,
      },
      299: {
        layerCount: resolveClientBaseMapLayers(WORLDS.get('299')).length,
        detailLayerCount: WORLDS.get('299').clientDetail.stats.layerCount,
      },
      399: {
        layerCount: resolveClientBaseMapLayers(WORLDS.get('399')).length,
        detailLayerCount: WORLDS.get('399').clientDetail.stats.layerCount,
      },
      410: {
        layerCount: resolveClientBaseMapLayers(WORLDS.get('410')).length,
        detailLayerCount: WORLDS.get('410').clientDetail.stats.layerCount,
      },
      599: {
        layerCount: resolveClientBaseMapLayers(WORLDS.get('599')).length,
        detailLayerCount: WORLDS.get('599').clientDetail.stats.layerCount,
      },
    },
  };
}

function compareRuntimeWorlds() {
  const expected = {
    199: { count: 5, label: '区域地图 · 已绘制 62.5%' },
    299: { count: 5, label: '区域地图 · 已绘制 52.1%' },
    399: { count: 5, label: '区域地图 · 已绘制 62.5%' },
    410: { count: 1, label: '完整区域地图' },
    599: { count: 4, label: '完整区域地图' },
  };
  return Object.fromEntries(
    Object.entries(expected).map(([zoneId, spec]) => {
      const snapshot = snapshotWorld(zoneId);
      assert.equal(snapshot.renderer.layerCount, spec.count, zoneId);
      assert.equal(snapshot.detail.runtime.layerCount, spec.count, zoneId);
      assert.equal(snapshot.plan.layerCount, spec.count, zoneId);
      assert.equal(snapshot.plan.label, spec.label, zoneId);
      return [zoneId, snapshot];
    }),
  );
}

export function buildDeterministicAudit() {
  const snapshot499 = snapshotWorld('499');
  const snapshot410 = snapshotWorld('410');
  const summary499 = clientMapSummary('499');
  const world499 = WORLDS.get('499');
  const world410 = WORLDS.get('410');
  const layers499 = resolveClientBaseMapLayers(world499);
  const detailLayers499 = resolveClientDetailRuntimeLayers(world499);
  const detailStats499 = compactDetailStats(world499.clientDetail);
  const detailTextureLayers499 = mapClientDetailTextureLayers(
    world499.clientDetail.detailTextureIds,
    world499.clientDetail.decalKeys,
    world499.clientDetail.lightingZoneIds,
  );
  const detailDataTextures499 = buildClientDetailDataTextures(
    detailLayers499,
    detailTextureLayers499,
  );

  assert.equal(summary499.baseMapLayers.length, 10);
  assert.equal(summary499.canonicalBaseMapLayers.length, 11);
  assert.equal(summary499.baseMapRuntime.layers.length, 11);
  assert.equal(summary499.baseMapRenderAuthority.rendererActivated, false);
  assert.equal(
    summary499.baseMapRenderAuthority.activationState,
    'deferred-renderer-cutover',
  );
  assert.equal(summary499.baseMapRuntime.sourceField, 'canonicalBaseMapLayers');
  assert.equal(summary499.baseMapRuntime.composition, 'canonical');
  assert.equal(summary499.baseMapRuntime.activationState, 'canonical-runtime-active');
  assert.equal(summary499.baseMapRuntime.rendererActivated, true);

  assert.deepEqual(
    layers499.map((layer) => layer.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.equal(new Set(layers499.map((layer) => layer.sourceZoneId)).size, 11);
  assert.equal(layers499.some((layer) => layer.sourceZoneId === '420'), false);
  assert.ok(layers499.every((layer) => (
    /^\/api\/client-map\/assets\/base\d{3}\.png$/.test(layer.assetUrl)
  )));
  assert.deepEqual(layers499.at(-1).rect, {
    minX: 10000,
    minY: 12000,
    maxX: 15000,
    maxY: 17000,
    width: 5000,
    height: 5000,
  });
  const selection499 = resolveClientBaseMapRuntimeSelection(world499);
  assert.equal(selection499.sourceField, 'canonicalBaseMapLayers');
  assert.equal(selection499.rendererActivated, true);
  assert.equal(selection499.identity.displayName, '国界 / 国界');

  assert.equal(snapshot410.renderer.layerCount, 1);
  assert.deepEqual(snapshot410.renderer.sourceZoneIds, ['410']);
  assert.deepEqual(snapshot410.renderer.layers[0].rect, {
    minX: 0,
    minY: 0,
    maxX: 5000,
    maxY: 5000,
    width: 5000,
    height: 5000,
  });
  assert.equal(snapshot410.renderer.selection.sourceField, 'baseMapLayers');
  assert.equal(snapshot410.renderer.selection.composition, 'standalone');
  assert.equal(snapshot410.renderer.selection.activationState, 'playable-standalone');
  assert.equal(snapshot410.renderer.selection.rendererActivated, true);
  assert.equal(snapshot410.detail.runtime.layerCount, 1);
  assert.equal(snapshot410.plan.coverageRatio, 1);
  assert.equal(snapshot410.plan.label, '完整区域地图');
  assert.equal(snapshot410.renderer.sourceZoneIds.includes('420'), false);
  assert.equal(clientMapSummary('420'), null);

  assert.equal(detailStats499.layerCount, 11);
  assert.equal(detailStats499.chunkCount, 1100);
  assert.equal(detailStats499.archivedLayerCount, 11);
  assert.equal(detailStats499.enabledChunkCount, 0);
  assert.deepEqual(detailStats499.baseDetailIds, [157]);
  assert.equal(detailDataTextures499.layerCount, 11);
  assert.equal(detailDataTextures499.info0.length, 100 * 11 * 4);
  assert.equal(world499.clientDetail.stats.enabledChunkCount, 0);
  assert.equal(world410.clientDetail.stats.layerCount, 1);

  assert.equal(snapshot499.plan.layerCount, 11);
  assert.equal(snapshot499.plan.coverageRatio, 0.5);
  assert.equal(snapshot499.plan.coveragePercent, 50);
  assert.equal(snapshot499.plan.label, '区域地图 · 已绘制 50%');
  assert.equal(snapshot499.plan.runtime.sourceField, 'canonicalBaseMapLayers');
  assert.equal(
    snapshot499.plan.identity.displayName,
    '国界 / 国界',
  );

  const straightRuntime = compareRuntimeWorlds();
  assert.equal(straightRuntime[199].renderer.selection.sourceField, 'baseMapLayers');
  assert.equal(straightRuntime[599].detail.runtime.layerCount, 4);

  assert.equal(CLIENT_MAP_LAYER_BLEND_WIDTH, 220);
  const rects499 = layers499.map((layer) => layer.rect);
  const seamCases = [
    { id: '400-y12000', neighbor: '400', point: { x: 12500, y: 12000 } },
    { id: '403-x10000', neighbor: '403', point: { x: 10000, y: 14500 } },
    { id: '407-x15000', neighbor: '407', point: { x: 15000, y: 12500 } },
  ];
  const seams = seamCases.map(({ id, neighbor, point }) => {
    const contributions = resolveClientMapLayerWeights(
      point,
      rects499,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    ).map((entry) => ({
      sourceZoneId: layers499[entry.index].sourceZoneId,
      weight: round(entry.weight, 12),
      insideDistance: round(entry.insideDistance, 6),
    }));
    const active = resolveClientMapActiveLayerIndices(
      {
        minX: point.x,
        minZ: point.y,
        maxX: point.x,
        maxZ: point.y,
      },
      rects499,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    ).map((index) => layers499[index].sourceZoneId).sort();
    assert.deepEqual(contributions, [
      { sourceZoneId: neighbor, weight: 0.5, insideDistance: 0 },
      { sourceZoneId: '410', weight: 0.5, insideDistance: 0 },
    ]);
    assert.deepEqual(active, [neighbor, '410'].sort());
    return { id, point, neighbor, contributions, activeSourceZoneIds: active };
  });

  const directionCases = [
    [{ dirX: 0, dirY: 1 }, Math.PI],
    [{ dirX: 1, dirY: 0 }, Math.PI / 2],
    [{ dirX: 0, dirY: -1 }, 0],
    [{ dirX: -1, dirY: 0 }, -Math.PI / 2],
    [{ dirX: 1, dirY: 1 }, 3 * Math.PI / 4],
  ];
  const arrowCases = directionCases.map(([direction, expectedRotation]) => {
    const arrow = resolveZoneMapArrow({ ...direction, moving: true });
    assert.equal(arrow.hasDirection, true);
    assert.equal(arrow.isMoving, true);
    assert.ok(Math.abs(arrow.rotation - expectedRotation) <= 1e-12);
    return {
      direction,
      rotation: round(arrow.rotation, 12),
      hasDirection: arrow.hasDirection,
      isMoving: arrow.isMoving,
    };
  });

  const announcement499 = resolveZoneEntryAnnouncement({
    world: world499,
    tick: 1,
  });
  const announcement410 = resolveZoneEntryAnnouncement({
    world: world410,
    tick: 2,
  });
  assert.equal(announcement499.text, '进入国界地区。');
  assert.equal(announcement499.key, '499:tick:1');
  assert.deepEqual(compactIdentity(announcement499.identity), {
    zoneId: '499',
    parentZoneId: '499',
    regionZoneId: '499',
    runtimeZoneId: '499',
    parentDisplayName: '国界',
    regionDisplayName: '国界',
    displayName: '国界 / 国界',
  });
  assert.equal(announcement410.text, '进入自由城市 妮塔地区。');
  assert.equal(announcement410.key, '410:tick:2');
  assert.deepEqual(compactIdentity(announcement410.identity), {
    zoneId: '410',
    parentZoneId: '499',
    regionZoneId: '410',
    runtimeZoneId: '410',
    parentDisplayName: '国界',
    regionDisplayName: '自由城市 妮塔',
    displayName: '国界 / 自由城市 妮塔',
  });

  const legacyClientMap = { ...summary499 };
  delete legacyClientMap.baseMapRuntime;
  const legacyWorld = { ...world499, clientMap: legacyClientMap };
  const legacyLayers = resolveClientBaseMapLayers(legacyWorld);
  const legacyPlan = resolveZoneMapSource(legacyClientMap, legacyWorld);
  const legacySelection = resolveClientBaseMapRuntimeSelection(legacyWorld);
  assert.equal(legacyLayers.length, 10);
  assert.equal(legacyPlan.layers.length, 10);
  assert.equal(legacyPlan.coverageRatio, 250_000_000 / 550_000_000);
  assert.equal(legacyPlan.label, '区域地图 · 已绘制 45.5%');
  assert.equal(legacySelection.sourceField, 'baseMapLayers');
  assert.equal(legacySelection.composition, 'legacy-fallback');
  assert.equal(legacySelection.rendererActivated, false);

  return {
    schema: 'gayax-rf-w018-deterministic-audit-v1',
    task: 'RF-W018',
    assertions: [
      {
        id: 'W018-A02',
        passed: true,
        summary: '499 同时保留 raw 10、canonical 11、runtime 11 与 W016 历史 deferred 标记',
      },
      {
        id: 'W018-A03',
        passed: true,
        summary: 'renderer 消费 400..410，410 rect 为 (10000,12000)-(15000,17000)',
      },
      {
        id: 'W018-A04',
        passed: true,
        summary: '410 standalone 保持 1 层，420 无视觉层',
      },
      {
        id: 'W018-A05',
        passed: true,
        summary: '499 detail 为 11 层/1,100 chunks/base detail [157]，其他父区不变',
      },
      {
        id: 'W018-A06',
        passed: true,
        summary: '499 主地图卡 11 层/50%/区域地图 · 已绘制 50%，410 保持完整单图',
      },
      {
        id: 'W018-A07',
        passed: true,
        summary: '400/403/407 三处 410 接缝在 220 混合带内均为 50/50',
      },
      {
        id: 'W018-A08',
        passed: true,
        summary: 'Y-down 箭头、499/410 播报模板与双层 identity 元数据保持',
      },
      {
        id: 'W018-LEGACY-FALLBACK',
        passed: true,
        summary: '旧夹具缺 baseMapRuntime 时统一回退 raw 10 层',
      },
    ],
    observations: {
      summary499: {
        rawLayerCount: summary499.baseMapLayers.length,
        canonicalLayerCount: summary499.canonicalBaseMapLayers.length,
        runtimeLayerCount: summary499.baseMapRuntime.layers.length,
        rawCoverage: compactCoverage(summary499.baseMapCoverage),
        canonicalCoverage: compactCoverage(
          summary499.canonicalBaseMapCoverage,
        ),
        runtime: snapshot499.runtime,
        historicalRenderAuthority: {
          ...summary499.baseMapRenderAuthority,
        },
      },
      renderer499: snapshot499.renderer,
      plan499: snapshot499.plan,
      detail499: {
        server: detailStats499,
        runtime: snapshot499.detail.runtime,
        dataTexture: {
          layerCount: detailDataTextures499.layerCount,
          info0Length: detailDataTextures499.info0.length,
          info3Length: detailDataTextures499.info3.length,
        },
      },
      standalone410: snapshot410,
      otherWorlds: straightRuntime,
      seams,
      arrowCases,
      announcements: {
        499: {
          key: announcement499.key,
          text: announcement499.text,
          identity: compactIdentity(announcement499.identity),
        },
        410: {
          key: announcement410.key,
          text: announcement410.text,
          identity: compactIdentity(announcement410.identity),
        },
      },
      legacyFallback: {
        rendererLayerCount: legacyLayers.length,
        planLayerCount: legacyPlan.layers.length,
        coverageRatio: legacyPlan.coverageRatio,
        label: legacyPlan.label,
        selection: legacySelection,
      },
    },
    verdicts: {
      w016HistoricalModelPreserved: true,
      canonical499RuntimeSelected: true,
      standalone410Preserved: true,
      overlay420Excluded: true,
      detail1100Chunks: true,
      zoneMapFiftyPercent: true,
      three410SeamsMatched: true,
      yDownArrowAndAnnouncementsPreserved: true,
      legacyFallbackPreserved: true,
    },
  };
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    baseMapAssetRequests: [],
    baseMapAssetResponses: [],
    clientDetailAssetResponses: [],
  };
  page.on('request', (request) => {
    const url = request.url();
    if (/\/api\/client-map\/assets\/base\d{3}\.png$/.test(url)) {
      diagnostics.baseMapAssetRequests.push(url);
    }
  });
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    const url = response.url();
    if (/\/api\/client-map\/assets\/base\d{3}\.png$/.test(url)) {
      diagnostics.baseMapAssetResponses.push({
        url,
        asset: path.posix.basename(new URL(url).pathname),
        status: response.status(),
      });
    }
    if (url.includes('/api/client-detail/assets/')) {
      diagnostics.clientDetailAssetResponses.push({
        url,
        status: response.status(),
      });
    }
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url,
        status: response.status(),
      });
    }
  });
  return diagnostics;
}

function assetNames(urls) {
  return urls
    .map((url) => path.posix.basename(new URL(url).pathname))
    .sort();
}

async function readRuntimeState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const zoneCanvas = document.querySelector('#zoneMapCanvas');
    const render = assets.render ?? {};
    return {
      capturedAt: new Date().toISOString(),
      hud: {
        worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
        zoneMeta: document.querySelector('#hudZoneMeta')?.textContent?.trim() ?? '',
      },
      zoneMap: {
        title: document.querySelector('#zoneMapTitle')?.textContent?.trim() ?? '',
        source: document.querySelector('#zoneMapSource')?.textContent?.trim() ?? '',
        ariaLabel: zoneCanvas?.getAttribute('aria-label') ?? '',
        baseMapLayers: zoneCanvas?.dataset.baseMapLayers ?? null,
        mapCoverage: zoneCanvas?.dataset.mapCoverage ?? null,
        terrainFallback: zoneCanvas?.dataset.terrainFallback ?? null,
      },
      baseMap: assets.baseMap ?? null,
      clientDetail: assets.clientDetail ?? null,
      render: {
        real: render.real ?? null,
        fallback: render.fallback ?? null,
        loading: render.loading ?? null,
      },
    };
  });
}

async function waitForInitialStarterReady(page) {
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const baseMap = assets.baseMap;
    const detail = assets.clientDetail;
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === '北海之国'
      && baseMap?.worldId === '199'
      && baseMap?.layerCount === 5
      && baseMap?.uploadedLayerCount === 5
      && baseMap?.textureReady === true
      && baseMap?.failedLayerCount === 0
      && detail?.worldId === '199'
      && detail?.layerCount === 5
      && detail?.texturesReady === true
      && detail?.failedAssetCount === 0
      && assets.render?.real > 0
      && assets.render?.loading === 0
      && assets.render?.fallback === 0
      && Boolean(canvas?.__gayaxMovementState)
    );
  }, null, { timeout: 120_000 });
}

async function openWorldDrawer(page) {
  const drawer = page.locator('#utilityDrawer');
  if (!(await drawer.isVisible())) {
    await page.locator('.dock-actions [data-drawer="world"]').click();
  }
  await drawer.waitFor({ state: 'visible', timeout: 30_000 });
}

async function travelThroughWorldDrawer(page, targetZoneId) {
  await openWorldDrawer(page);
  const button = page.locator(
    `#utilityDrawer [data-travel-world="${targetZoneId}"]`,
  ).first();
  await button.waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForFunction((zoneId) => {
    const candidate = document.querySelector(
      `#utilityDrawer [data-travel-world="${zoneId}"]`,
    );
    return Boolean(candidate && !candidate.disabled);
  }, targetZoneId, { timeout: 30_000 });
  const label = (await button.textContent())?.trim() ?? '';
  await button.click();
  return { targetZoneId, label };
}

async function waitForZoneRuntime(page, {
  zoneId,
  worldName,
  layerCount,
  sourceZoneIds,
  detailLayerCount,
  label,
  coverage,
  terrainFallback,
}) {
  await page.waitForFunction((spec) => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const baseMap = assets.baseMap;
    const detail = assets.clientDetail;
    const zoneCanvas = document.querySelector('#zoneMapCanvas');
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === spec.worldName
      && baseMap?.worldId === spec.zoneId
      && baseMap?.layerCount === spec.layerCount
      && baseMap?.uploadedLayerCount === spec.layerCount
      && baseMap?.textureReady === true
      && baseMap?.failedLayerCount === 0
      && baseMap?.layers?.length === spec.layerCount
      && baseMap.layers.every((layer) => (
        layer.status === 'ready' && layer.error === null
      ))
      && baseMap.layers.map((layer) => layer.sourceZoneId).join(',')
        === spec.sourceZoneIds.join(',')
      && detail?.worldId === spec.zoneId
      && detail?.layerCount === spec.detailLayerCount
      && detail?.status === 'runtime-ready'
      && detail?.texturesReady === true
      && detail?.failedAssetCount === 0
      && detail?.layers?.map((layer) => layer.sourceZoneId).join(',')
        === spec.sourceZoneIds.join(',')
      && document.querySelector('#zoneMapSource')?.textContent?.trim()
        === spec.label
      && zoneCanvas?.dataset.baseMapLayers === String(spec.layerCount)
      && zoneCanvas?.dataset.mapCoverage === spec.coverage
      && zoneCanvas?.dataset.terrainFallback === spec.terrainFallback
    );
  }, {
    zoneId,
    worldName,
    layerCount,
    sourceZoneIds,
    detailLayerCount,
    label,
    coverage,
    terrainFallback,
  }, { timeout: 120_000 });
}

function validateBrowserZone({
  state,
  spec,
  screenshot,
  baseMapResponsesDuringStep,
}) {
  assert.equal(state.hud.worldName, spec.worldName);
  assert.equal(state.zoneMap.title, spec.worldName);
  assert.equal(state.zoneMap.source, spec.label);
  assert.equal(state.zoneMap.baseMapLayers, String(spec.layerCount));
  assert.equal(state.zoneMap.mapCoverage, spec.coverage);
  assert.equal(state.zoneMap.terrainFallback, spec.terrainFallback);
  assert.match(state.zoneMap.ariaLabel, new RegExp(spec.worldName));

  const baseMap = state.baseMap;
  assert.equal(baseMap.worldId, spec.zoneId);
  assert.equal(baseMap.layerCount, spec.layerCount);
  assert.equal(baseMap.uploadedLayerCount, spec.layerCount);
  assert.equal(baseMap.failedLayerCount, 0);
  assert.equal(baseMap.textureReady, true);
  assert.deepEqual(baseMap.errors, {});
  assert.equal(baseMap.runtimeSelection.sourceField, spec.sourceField);
  assert.equal(baseMap.runtimeSelection.composition, spec.composition);
  assert.equal(baseMap.runtimeSelection.activationState, spec.activationState);
  assert.equal(baseMap.runtimeSelection.rendererActivated, true);
  assert.equal(
    baseMap.runtimeSelection.identity.displayName,
    spec.identityDisplayName,
  );
  assert.deepEqual(
    baseMap.layers.map((layer) => layer.sourceZoneId),
    spec.sourceZoneIds,
  );
  assert.equal(
    new Set(baseMap.layers.map((layer) => layer.sourceZoneId)).size,
    spec.layerCount,
  );
  assert.equal(baseMap.layers.some((layer) => layer.sourceZoneId === '420'), false);
  assert.ok(baseMap.layers.every((layer) => (
    layer.status === 'ready'
    && layer.error === null
    && layer.assetUrl === `/api/client-map/assets/base${layer.sourceZoneId}.png`
  )));
  assert.equal(
    baseMap.layers.some((layer) => layer.assetUrl.endsWith('/base410.png')),
    true,
  );
  if (spec.zoneId === '499') {
    assert.deepEqual(baseMap.layers.at(-1).rect, {
      minX: 10000,
      minY: 12000,
      maxX: 15000,
      maxY: 17000,
      width: 5000,
      height: 5000,
    });
  } else {
    assert.deepEqual(baseMap.layers[0].rect, {
      minX: 0,
      minY: 0,
      maxX: 5000,
      maxY: 5000,
      width: 5000,
      height: 5000,
    });
  }

  const detail = state.clientDetail;
  assert.equal(detail.worldId, spec.zoneId);
  assert.equal(detail.status, 'runtime-ready');
  assert.equal(detail.layerCount, spec.detailLayerCount);
  assert.equal(detail.texturesReady, true);
  assert.equal(detail.failedAssetCount, 0);
  assert.deepEqual(detail.errors, {});
  assert.deepEqual(
    detail.layers.map((layer) => layer.sourceZoneId),
    spec.sourceZoneIds,
  );
  assert.equal(detail.layers.some((layer) => layer.sourceZoneId === '420'), false);
  assert.equal(detail.detailAssetCount, 1);
  assert.equal(detail.uploadedDetailLayerCount, 1);
  assert.deepEqual(detail.detailAssets.map((asset) => asset.id), [157]);
  assert.ok(detail.detailAssets.every((asset) => (
    asset.status === 'ready' && asset.error === null
  )));

  assert.equal(screenshot.width, 1280);
  assert.equal(screenshot.height, 800);
  assert.ok(screenshot.bytes > 50_000, '截图像素内容异常过小');
  if (spec.requireBaseMapResponses === true) {
    assert.ok(baseMapResponsesDuringStep.length > 0);
  }
  assert.ok(baseMapResponsesDuringStep.every((entry) => entry.status === 200));
}

async function runBrowserRuntime({ enabled = true } = {}) {
  if (!enabled) {
    return {
      schema: 'gayax-rf-w018-browser-runtime-v1',
      status: 'skipped',
      reason: '--no-browser',
    };
  }
  if (!fs.existsSync(chromePath)) {
    return {
      schema: 'gayax-rf-w018-browser-runtime-v1',
      status: 'blocked',
      reason: `chrome-not-found:${chromePath}`,
    };
  }
  const { chromium } = await import(playwrightCorePath);
  const runId = Date.now().toString().slice(-8);
  const username = `rfw018${runId}`;
  const password = 'RfW018-Map-2026!';
  const characterName = `地图渲染${runId.slice(-4)}`;
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    random: () => 0.5,
    mobRandom: () => 0.5,
    logger: {
      error(...args) {
        serverErrors.push(args.map((value) => (
          value instanceof Error ? value.stack || value.message : String(value)
        )).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
    mobAiEnabled: false,
  });
  const report = {
    schema: 'gayax-rf-w018-browser-runtime-v1',
    task: 'RF-W018',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    baseUrl: null,
    environment: {
      node: process.version,
      chromePath,
      headless: true,
      launchArgs: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    },
    setup: null,
    initial: null,
    steps: {},
    resourceEvidence: null,
    diagnostics: null,
    serverErrors,
    assertions: [],
  };
  let browser = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    report.baseUrl = baseUrl;
    const api = async (pathname, { method = 'GET', token, body } = {}) => {
      const response = await fetch(`${baseUrl}${pathname}`, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json();
      assert.equal(response.ok, true, JSON.stringify(payload));
      return payload;
    };
    const registration = await api('/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'RF-W018',
        password,
      },
    });
    const created = await api('/api/characters', {
      method: 'POST',
      token: registration.token,
      body: {
        name: characterName,
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    report.setup = {
      account: username,
      characterName,
      characterId: created.character.id,
      starterVillageId: 'gerania-图本萨',
      expectedInitialZoneId: '199',
      travelTargets: ['499', '410'],
    };
    browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: report.environment.launchArgs,
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript((sessionToken) => {
      localStorage.setItem('gayax-web-session-v1', sessionToken);
    }, registration.token);
    const page = await context.newPage();
    const diagnostics = attachDiagnostics(page);
    report.diagnostics = diagnostics;
    const loadStartedAt = Date.now();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const card = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    await card.locator('.enter-button').click();
    await page.locator('#gameView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    await page.locator('#gameLoading').waitFor({
      state: 'hidden',
      timeout: 120_000,
    });
    await waitForInitialStarterReady(page);
    report.setup.readyAtMs = Date.now() - loadStartedAt;
    report.initial = await readRuntimeState(page);

    const responsesBefore499 = diagnostics.baseMapAssetResponses.length;
    const step499StartedAt = Date.now();
    const ui499 = await travelThroughWorldDrawer(page, '499');
    await waitForZoneRuntime(page, {
      zoneId: '499',
      worldName: '国界',
      layerCount: 11,
      sourceZoneIds: EXPECTED_499_IDS,
      detailLayerCount: 11,
      label: '区域地图 · 已绘制 50%',
      coverage: '0.500',
      terrainFallback: 'true',
    });
    await delay(1_500);
    const state499 = await readRuntimeState(page);
    const screenshot499Path = path.join(
      outputDirectory,
      'zone499-map-renderer.png',
    );
    fs.mkdirSync(outputDirectory, { recursive: true });
    await page.screenshot({ path: screenshot499Path });
    const screenshot499 = pngIdentity(screenshot499Path);
    const responses499 = diagnostics.baseMapAssetResponses.slice(
      responsesBefore499,
    );
    validateBrowserZone({
      state: state499,
      spec: {
        zoneId: '499',
        worldName: '国界',
        layerCount: 11,
        sourceZoneIds: EXPECTED_499_IDS,
        detailLayerCount: 11,
        sourceField: 'canonicalBaseMapLayers',
        composition: 'canonical',
        activationState: 'canonical-runtime-active',
        identityDisplayName: '国界 / 国界',
        label: '区域地图 · 已绘制 50%',
        coverage: '0.500',
        terrainFallback: 'true',
        requireBaseMapResponses: true,
      },
      screenshot: screenshot499,
      baseMapResponsesDuringStep: responses499,
    });
    report.steps.zone499 = {
      readyAtMs: Date.now() - step499StartedAt,
      uiTravel: ui499,
      state: state499,
      baseMapAssetResponses: responses499,
      screenshot: {
        file: 'zone499-map-renderer.png',
        ...screenshot499,
      },
    };
    report.assertions.push({
      id: 'W018-A09',
      passed: true,
      summary: '浏览器真实进入 499：11 层底图上传、detail 11 层、主地图卡 11 层/50%',
    });

    const responsesBefore410 = diagnostics.baseMapAssetResponses.length;
    const step410StartedAt = Date.now();
    const ui410 = await travelThroughWorldDrawer(page, '410');
    await waitForZoneRuntime(page, {
      zoneId: '410',
      worldName: '自由城市 妮塔',
      layerCount: 1,
      sourceZoneIds: ['410'],
      detailLayerCount: 1,
      label: '完整区域地图',
      coverage: '1.000',
      terrainFallback: 'false',
    });
    await delay(1_500);
    const state410 = await readRuntimeState(page);
    const screenshot410Path = path.join(
      outputDirectory,
      'zone410-standalone.png',
    );
    await page.screenshot({ path: screenshot410Path });
    const screenshot410 = pngIdentity(screenshot410Path);
    const responses410 = diagnostics.baseMapAssetResponses.slice(
      responsesBefore410,
    );
    validateBrowserZone({
      state: state410,
      spec: {
        zoneId: '410',
        worldName: '自由城市 妮塔',
        layerCount: 1,
        sourceZoneIds: ['410'],
        detailLayerCount: 1,
        sourceField: 'baseMapLayers',
        composition: 'standalone',
        activationState: 'playable-standalone',
        identityDisplayName: '国界 / 自由城市 妮塔',
        label: '完整区域地图',
        coverage: '1.000',
        terrainFallback: 'false',
      },
      screenshot: screenshot410,
      baseMapResponsesDuringStep: responses410,
    });
    report.steps.zone410 = {
      readyAtMs: Date.now() - step410StartedAt,
      uiTravel: ui410,
      state: state410,
      baseMapAssetResponses: responses410,
      screenshot: {
        file: 'zone410-standalone.png',
        ...screenshot410,
      },
    };

    assert.equal(report.initial.baseMap.worldId, '199');
    assert.equal(report.initial.baseMap.layerCount, 5);
    assert.equal(report.initial.clientDetail.layerCount, 5);
    assert.equal(diagnostics.consoleErrors.length, 0);
    assert.equal(diagnostics.pageErrors.length, 0);
    assert.equal(diagnostics.requestFailures.length, 0);
    assert.equal(diagnostics.failedResponses.length, 0);
    assert.equal(serverErrors.length, 0);
    assert.ok(
      diagnostics.baseMapAssetResponses.some((entry) => (
        entry.asset === 'base410.png' && entry.status === 200
      )),
      '浏览器未成功请求 base410.png',
    );
    assert.ok(
      diagnostics.baseMapAssetResponses.every((entry) => entry.status === 200),
    );
    assert.ok(
      diagnostics.clientDetailAssetResponses.every((entry) => entry.status === 200),
    );
    assert.equal(
      diagnostics.baseMapAssetResponses.some((entry) => (
        /base420\.png$/.test(entry.url)
      )),
      false,
    );
    report.resourceEvidence = {
      baseMapRequestCount: diagnostics.baseMapAssetRequests.length,
      baseMapResponseCount: diagnostics.baseMapAssetResponses.length,
      requestedBaseMapAssets: assetNames(diagnostics.baseMapAssetRequests),
      baseMapAssetResponses: diagnostics.baseMapAssetResponses,
      base410Responses: diagnostics.baseMapAssetResponses.filter(
        (entry) => entry.asset === 'base410.png',
      ),
      clientDetailAssetResponses: diagnostics.clientDetailAssetResponses,
    };
    report.assertions.push({
      id: 'W018-A10',
      passed: true,
      summary: '浏览器真实进入 410：standalone 1 层 base410.png，无 420，控制台/请求/服务端错误为 0',
    });
    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    report.finishedAt = new Date().toISOString();
  }
  return report;
}

function manifestInputIdentities(sourceEvidence) {
  return {
    ...sourceEvidence.productionInputs,
    ...sourceEvidence.verificationInputs,
  };
}

function writeArtifacts({
  sourceEvidence,
  offsetBefore,
  deterministicAudit,
  browserRuntime,
}) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  const jsonFiles = {
    'source-evidence.json': stableJson(sourceEvidence),
    'offset-before.json': stableJson(offsetBefore),
    'deterministic-audit.json': stableJson(deterministicAudit),
    'browser-runtime.json': stableJson(browserRuntime),
  };
  for (const [name, content] of Object.entries(jsonFiles)) {
    fs.writeFileSync(path.join(outputDirectory, name), content);
  }
  const screenshotFiles = [
    'zone499-map-renderer.png',
    'zone410-standalone.png',
  ];
  const fileNames = [
    ...Object.keys(jsonFiles),
    ...screenshotFiles,
  ];
  const files = {};
  for (const name of fileNames) {
    const filePath = path.join(outputDirectory, name);
    assert.ok(fs.existsSync(filePath), `missing artifact ${name}`);
    const bytes = fs.readFileSync(filePath);
    files[name] = {
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  }
  const manifest = {
    schema: 'gayax-rf-w018-manifest-v1',
    task: 'RF-W018',
    generatedAt: new Date().toISOString(),
    selfExcluded: 'manifest.json',
    files,
    inputs: manifestInputIdentities(sourceEvidence),
  };
  const manifestText = stableJson(manifest);
  const manifestPath = path.join(outputDirectory, 'manifest.json');
  fs.writeFileSync(manifestPath, manifestText);
  return {
    outputDirectory,
    manifestPath,
    manifest,
  };
}

function verifyManifestAndFiles() {
  const manifestPath = path.join(outputDirectory, 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json 不存在，请先执行 --write');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.schema, 'gayax-rf-w018-manifest-v1');
  assert.equal(manifest.task, 'RF-W018');
  assert.equal(manifest.selfExcluded, 'manifest.json');
  const expectedNames = [
    'source-evidence.json',
    'offset-before.json',
    'deterministic-audit.json',
    'browser-runtime.json',
    'zone499-map-renderer.png',
    'zone410-standalone.png',
  ].sort();
  assert.deepEqual(Object.keys(manifest.files).sort(), expectedNames);
  for (const name of expectedNames) {
    const filePath = path.join(outputDirectory, name);
    assert.ok(fs.existsSync(filePath), `artifact missing: ${name}`);
    const stats = fs.lstatSync(filePath);
    assert.equal(stats.isSymbolicLink(), false, `${name} 不应为符号链接`);
    const bytes = fs.readFileSync(filePath);
    assert.equal(manifest.files[name].bytes, bytes.length, `${name} bytes`);
    assert.equal(manifest.files[name].sha256, sha256(bytes), `${name} sha256`);
  }
  for (const [key, identity] of Object.entries(manifest.inputs)) {
    assert.equal(identity.exists, true, `manifest input missing: ${key}`);
    const current = readFileIdentity(identity.logicalPath);
    assert.equal(current.exists, true, identity.logicalPath);
    assert.equal(current.bytes, identity.bytes, identity.logicalPath);
    assert.equal(current.sha256, identity.sha256, identity.logicalPath);
  }
  return manifest;
}

export function verifyRfW018Artifacts() {
  const manifest = verifyManifestAndFiles();
  const sourceEvidence = buildSourceEvidence();
  const offsetBefore = buildOffsetBefore();
  const deterministicAudit = buildDeterministicAudit();
  assert.equal(
    fs.readFileSync(path.join(outputDirectory, 'source-evidence.json'), 'utf8'),
    stableJson(sourceEvidence),
    'source-evidence.json 与当前输入不一致',
  );
  assert.equal(
    fs.readFileSync(path.join(outputDirectory, 'offset-before.json'), 'utf8'),
    stableJson(offsetBefore),
    'offset-before.json 与当前代码不一致',
  );
  assert.equal(
    fs.readFileSync(path.join(outputDirectory, 'deterministic-audit.json'), 'utf8'),
    stableJson(deterministicAudit),
    'deterministic-audit.json 与当前代码不一致',
  );
  const browserRuntime = JSON.parse(
    fs.readFileSync(path.join(outputDirectory, 'browser-runtime.json'), 'utf8'),
  );
  assert.equal(browserRuntime.schema, 'gayax-rf-w018-browser-runtime-v1');
  assert.equal(browserRuntime.task, 'RF-W018');
  assert.equal(browserRuntime.status, 'passed');
  assert.equal(browserRuntime.assertions.length, 2);
  assert.ok(browserRuntime.assertions.every((entry) => entry.passed === true));
  assert.equal(browserRuntime.steps.zone499.state.baseMap.layerCount, 11);
  assert.equal(
    browserRuntime.steps.zone499.state.baseMap.uploadedLayerCount,
    11,
  );
  assert.equal(browserRuntime.steps.zone499.state.baseMap.textureReady, true);
  assert.equal(browserRuntime.steps.zone499.state.clientDetail.layerCount, 11);
  assert.equal(browserRuntime.steps.zone499.state.zoneMap.baseMapLayers, '11');
  assert.equal(browserRuntime.steps.zone410.state.baseMap.layerCount, 1);
  assert.equal(browserRuntime.steps.zone410.state.clientDetail.layerCount, 1);
  assert.equal(browserRuntime.steps.zone410.state.zoneMap.baseMapLayers, '1');
  assert.equal(browserRuntime.diagnostics.consoleErrors.length, 0);
  assert.equal(browserRuntime.diagnostics.pageErrors.length, 0);
  assert.equal(browserRuntime.diagnostics.requestFailures.length, 0);
  assert.equal(browserRuntime.diagnostics.failedResponses.length, 0);
  assert.equal(browserRuntime.serverErrors.length, 0);
  assert.equal(browserRuntime.resourceEvidence.base410Responses.length >= 1, true);
  assert.equal(
    browserRuntime.resourceEvidence.base410Responses.every(
      (entry) => entry.status === 200,
    ),
    true,
  );
  for (const name of ['zone499-map-renderer.png', 'zone410-standalone.png']) {
    const png = pngIdentity(path.join(outputDirectory, name));
    assert.equal(png.width, 1280);
    assert.equal(png.height, 800);
  }
  return {
    status: 'verified',
    outputDirectory,
    files: Object.keys(manifest.files).length,
    deterministicAssertions: deterministicAudit.assertions.length,
    browserAssertions: browserRuntime.assertions.length,
    manifestSha256: sha256(fs.readFileSync(path.join(
      outputDirectory,
      'manifest.json',
    ))),
  };
}

export async function runRfW018MapRendererVerification({
  browser = true,
  write = true,
} = {}) {
  const sourceEvidence = buildSourceEvidence();
  const offsetBefore = buildOffsetBefore();
  const deterministicAudit = buildDeterministicAudit();
  const browserRuntime = await runBrowserRuntime({ enabled: browser });
  const artifacts = write
    ? writeArtifacts({
        sourceEvidence,
        offsetBefore,
        deterministicAudit,
        browserRuntime,
      })
    : null;
  return {
    sourceEvidence,
    offsetBefore,
    deterministicAudit,
    browserRuntime,
    artifacts,
  };
}

function parseArgs(argv) {
  const flags = new Set(argv);
  for (const flag of flags) {
    assert.ok(
      ['--write', '--verify', '--no-browser', '--help'].includes(flag),
      `未知参数：${flag}`,
    );
  }
  assert.equal(
    flags.has('--write') && flags.has('--verify'),
    false,
    '--write 与 --verify 不能同时使用',
  );
  return {
    help: flags.has('--help'),
    verify: flags.has('--verify'),
    browser: !flags.has('--no-browser'),
  };
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      console.log(
        'Usage: node scripts/verify-rf-w018-map-renderer.mjs [--write] [--verify] [--no-browser]',
      );
    } else if (options.verify) {
      const verified = verifyRfW018Artifacts();
      console.log(JSON.stringify(verified, null, 2));
    } else {
      const result = await runRfW018MapRendererVerification({
        browser: options.browser,
        write: true,
      });
      console.log(JSON.stringify({
        status: result.browserRuntime.status,
        error: result.browserRuntime.error ?? null,
        deterministic: {
          assertions: result.deterministicAudit.assertions.length,
          verdicts: result.deterministicAudit.verdicts,
        },
        browser: result.browserRuntime.status === 'passed'
          ? {
              initialZoneId: result.browserRuntime.initial?.baseMap?.worldId,
              zone499: {
                layerCount:
                  result.browserRuntime.steps.zone499.state.baseMap.layerCount,
                uploadedLayerCount:
                  result.browserRuntime.steps.zone499.state.baseMap
                    .uploadedLayerCount,
                detailLayerCount:
                  result.browserRuntime.steps.zone499.state.clientDetail.layerCount,
                zoneMapLayers:
                  result.browserRuntime.steps.zone499.state.zoneMap.baseMapLayers,
                readyAtMs: result.browserRuntime.steps.zone499.readyAtMs,
              },
              zone410: {
                layerCount:
                  result.browserRuntime.steps.zone410.state.baseMap.layerCount,
                uploadedLayerCount:
                  result.browserRuntime.steps.zone410.state.baseMap
                    .uploadedLayerCount,
                detailLayerCount:
                  result.browserRuntime.steps.zone410.state.clientDetail.layerCount,
                zoneMapLayers:
                  result.browserRuntime.steps.zone410.state.zoneMap.baseMapLayers,
                readyAtMs: result.browserRuntime.steps.zone410.readyAtMs,
              },
            }
          : null,
        artifacts: result.artifacts
          ? {
              outputDirectory: result.artifacts.outputDirectory,
              manifestPath: result.artifacts.manifestPath,
              files: result.artifacts.manifest.files,
            }
          : null,
      }, null, 2));
      if (result.browserRuntime.status !== 'passed') process.exitCode = 1;
    }
  } catch (error) {
    console.error(error?.stack || error?.message || String(error));
    process.exitCode = 1;
  }
}
