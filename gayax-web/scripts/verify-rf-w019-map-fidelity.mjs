#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { resolveClientDetailRuntimeLayers } from '../public/client-detail-runtime.js';
import {
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  resolveClientBaseMapLayers,
  resolveClientBaseMapRuntimeSelection,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';
import { resolveZoneMapSource } from '../public/zone-map-ux.js';
import { clientMapSummary } from '../src/client-map.js';
import { getAlignedClientTerrain } from '../src/client-terrain.js';
import { parseClientTerrainChunkName } from '../src/client-terrain-format.js';
import {
  compareAlignedClientServerTerrain,
  createClientTerrainWorldMapping,
} from '../src/client-world-alignment.js';
import {
  getEnvironmentAssetArchive,
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from '../src/environment-assets.js';
import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
  listSpawnGroups,
} from '../src/game-data.js';
import {
  getPortalAndCreateLocationAuthority,
  getTravelZoneAuthority,
  getZoneAnomalyAuthority,
  getZoneAuthorityModel,
} from '../src/map-zone-authority.js';
import { getTerrain, isTerrainForbidden } from '../src/terrain.js';
import { getTerrainHeightSampler } from '../src/terrain-height.js';
import {
  COMBINED_ZONE_EXIT_BAND_SOURCE,
  TICKET_RUNTIME_POLICY,
  TICKET_RUNTIME_SOURCE,
  getStarterVillages,
  getTravelNetwork,
} from '../src/travel-network.js';
import { COMBINED_ZONE_EXIT_BAND, WORLDS } from '../src/worlds.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  buildWorldIntegrityReport as defaultBuildWorldReport,
} from './zone-world-integrity-qa.mjs';

export const MAP_FIDELITY_SCHEMA = 'gayax-rf-w019-map-fidelity-audit-v1';
export const MAP_FIDELITY_MANIFEST_SCHEMA =
  'gayax-rf-w019-map-fidelity-manifest-v1';
export const MAP_FIDELITY_TASK = 'RF-W019';
export const MAP_FIDELITY_ISSUE = 79;
export const MAP_FIDELITY_TIMESTAMP = '2026-12-18T00:00:00.000Z';
export const MAP_FIDELITY_STATUS = 'audit-complete-residuals-open';
export const MAP_FIDELITY_BOUNDARY =
  'Node-only; no new browser/Chromium observation';
export const MAP_FIDELITY_BASELINE = Object.freeze({
  head: 'd9c2e12',
  version: '0.4.1',
});
export const MAP_FIDELITY_JSON_NAME = 'map-fidelity-audit.json';
export const MAP_FIDELITY_MARKDOWN_NAME = 'map-fidelity-audit.md';
export const MAP_FIDELITY_MANIFEST_NAME = 'manifest.json';
export const MAP_FIDELITY_ARTIFACT_NAMES = Object.freeze([
  MAP_FIDELITY_MANIFEST_NAME,
  MAP_FIDELITY_JSON_NAME,
  MAP_FIDELITY_MARKDOWN_NAME,
]);

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const MAP_FIDELITY_WEB_ROOT = path.resolve(
  path.dirname(SCRIPT_PATH),
  '..',
);
export const MAP_FIDELITY_REPO_ROOT = path.resolve(
  MAP_FIDELITY_WEB_ROOT,
  '..',
);
export const MAP_FIDELITY_OUTPUT_DIRECTORY = path.join(
  MAP_FIDELITY_WEB_ROOT,
  'output',
  'forward-rf-w019-map-fidelity',
);

const RUNTIME_MAP_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
const ENVIRONMENT_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
const EXPECTED_499_IDS = Object.freeze([
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409', '410',
]);
const EXPECTED_NO_MAP_INTERIOR_IDS = Object.freeze([
  '120', '121', '122', '131',
  '220', '221', '222',
  '320', '321', '322',
  '520',
]);
const W011_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w011-world-qa/world-qa.json';
const E121_CONTRACT_PATH =
  'gayax-web/output/reverse-e121-zone-content-matrix/contract.json';
const E121_COVERAGE_PATH =
  'gayax-web/output/reverse-e121-zone-content-matrix/coverage.json';
const E122_ZONE_DATA_PATH =
  'gayax-web/output/reverse-e122-zone-split-resolution/zone-data-contract.json';
const E122_SPLIT_PATH =
  'gayax-web/output/reverse-e122-zone-split-resolution/split-resolution-contract.json';
const E123_UI_PATH =
  'gayax-web/output/reverse-e123-zone-map-ui-announcement/zone-map-ui-contract.json';
const E123_LOCATION_PATH =
  'gayax-web/output/reverse-e123-zone-map-ui-announcement/zone-location-announcement-contract.json';
const E126_BASE_PATH = 'gayax-web/output/reverse-e126-map-consumers';
const E126_OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'manifest.json',
  'map-consumers-contract.json',
  'map-route-projection-fixtures.json',
  'marker-rendering-fixtures.json',
  'web-gap.json',
]);

const INPUT_GROUPS = Object.freeze({
  production: Object.freeze([
    'gayax-web/package.json',
    'gayax-web/public/client-detail-runtime.js',
    'gayax-web/public/world-renderer.js',
    'gayax-web/public/zone-map-ux.js',
    'gayax-web/scripts/grs.js',
    'gayax-web/scripts/zone-world-integrity-qa.mjs',
    'gayax-web/src/client-detail.js',
    'gayax-web/src/client-map-placement.js',
    'gayax-web/src/client-map.js',
    'gayax-web/src/client-terrain-format.js',
    'gayax-web/src/client-terrain.js',
    'gayax-web/src/client-world-alignment.js',
    'gayax-web/src/environment-assets.js',
    'gayax-web/src/game-data.js',
    'gayax-web/src/map-zone-authority.js',
    'gayax-web/src/realtime.js',
    'gayax-web/src/terrain-height.js',
    'gayax-web/src/terrain.js',
    'gayax-web/src/travel-network.js',
    'gayax-web/src/worlds.js',
  ]),
  data: Object.freeze([
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs',
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/500.grs',
    'gayax-web/imports/gayax-character-init.json',
    'gayax-web/imports/gayax-client-map.json',
    'gayax-web/imports/gayax-client-terrain.json',
    'gayax-web/imports/gayax-client/lang/936/location.txt',
    'gayax-web/imports/gayax-client/lang/936/zones.txt',
    'gayax-web/imports/gayax-client/map/base410.dds',
    'gayax-web/imports/gayax-client/map/base410.png',
    'gayax-web/imports/gayax-client/terrain/z410/h.raw',
    'gayax-web/imports/gayax-client/terrain/z410/t.raw',
    'gayax-web/imports/gayax-content.json',
    'gayax-web/imports/gayax-environment.json',
    'gayax-web/imports/gayax-patrol-nodes.json',
    'gayax-web/imports/gayax-server/zoned/height410.raw',
    'gayax-web/imports/gayax-server/zoned/tinfo410.raw',
    'gayax-web/imports/gayax-terrain.json',
    'gayax-web/imports/gayax-water-assets.json',
    'gayax-web/imports/gayax-zoning-points.json',
  ]),
  upstream: Object.freeze([
    'gayax-web/output/all-zone-map-audit/seam-color-audit.json',
    E121_CONTRACT_PATH,
    E121_COVERAGE_PATH,
    E122_SPLIT_PATH,
    E122_ZONE_DATA_PATH,
    E123_LOCATION_PATH,
    E123_UI_PATH,
    ...E126_OUTPUT_NAMES.map((name) => `${E126_BASE_PATH}/${name}`),
    W011_RELATIVE_PATH,
    'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
    'gayax-web/output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
    'gayax-web/output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
    'gayax-web/output/playwright/water-world-qa-report.json',
  ]),
  verification: Object.freeze([
    'gayax-web/scripts/verify-rf-w019-map-fidelity.mjs',
    'gayax-web/test/rf-w019-map-fidelity.test.js',
  ]),
});

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function round(value, digits = 12) {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function normalizedLogicalPath(value) {
  return value.replaceAll('\\', '/');
}

function absoluteFromRepo(logicalPath) {
  return path.resolve(MAP_FIDELITY_REPO_ROOT, logicalPath);
}

function absoluteFromWeb(relativePath) {
  return path.resolve(MAP_FIDELITY_WEB_ROOT, relativePath);
}

function readJsonFile(logicalPath) {
  return JSON.parse(
    fs.readFileSync(absoluteFromRepo(logicalPath), 'utf8'),
  );
}

function readBufferFile(logicalPath) {
  return fs.readFileSync(absoluteFromRepo(logicalPath));
}

function fileIdentity(logicalPath, buffer = null) {
  const normalized = normalizedLogicalPath(logicalPath);
  const bytes = buffer ?? fs.readFileSync(absoluteFromRepo(normalized));
  return {
    logicalPath: normalized,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

export function collectMapFidelityInputFingerprints() {
  const inputs = [];
  for (const [group, paths] of Object.entries(INPUT_GROUPS)) {
    for (const logicalPath of paths) {
      const identity = fileIdentity(logicalPath);
      inputs.push({ group, ...identity });
    }
  }
  inputs.sort((left, right) => (
    left.logicalPath < right.logicalPath ? -1
      : left.logicalPath > right.logicalPath ? 1
        : 0
  ));
  assert.equal(
    new Set(inputs.map((entry) => entry.logicalPath)).size,
    inputs.length,
    'input fingerprint set contains duplicates',
  );
  return inputs;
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
    layerCount: coverage.layerCount ?? null,
    coveredArea: coverage.coveredArea ?? null,
    worldArea: coverage.worldArea ?? null,
    coverageRatio: coverage.coverageRatio ?? null,
    outsideWorldRecords: coverage.outsideWorldRecords ?? null,
    uncoveredPresentation: coverage.uncoveredPresentation ?? null,
  };
}

function compactRuntime(runtime) {
  if (!runtime) return null;
  return {
    schema: runtime.schema ?? null,
    sourceField: runtime.sourceField ?? null,
    composition: runtime.composition ?? null,
    activationState: runtime.activationState ?? null,
    rendererActivated: runtime.rendererActivated ?? null,
    layerCount: runtime.layers?.length ?? null,
    sourceZoneIds: runtime.layers?.map((layer) => layer.sourceZoneId) ?? [],
    coverage: compactCoverage(runtime.coverage),
    identity: compactIdentity(runtime.identity),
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

function compactPlan(plan) {
  return {
    status: plan.status,
    layerCount: plan.layers.length,
    sourceZoneIds: plan.layers.map((layer) => layer.sourceZoneId),
    layers: plan.layers.map(compactLayer),
    coverageRatio: plan.coverageRatio,
    coveragePercent: plan.coveragePercent,
    mappingBasis: plan.mappingBasis,
    hasTerrainFallback: plan.hasTerrainFallback,
    uncoveredPresentation: plan.uncoveredPresentation,
    label: plan.label,
    runtime: compactRuntime(plan.runtime),
    identity: compactIdentity(plan.identity),
  };
}

function compactSelection(selection) {
  return {
    sourceField: selection.sourceField,
    composition: selection.composition,
    activationState: selection.activationState,
    rendererActivated: selection.rendererActivated,
    identity: compactIdentity(selection.identity),
  };
}

function compactDetail(world, runtimeLayers) {
  return {
    layerCount: runtimeLayers.length,
    sourceZoneIds: runtimeLayers.map((layer) => layer.sourceZoneId),
    chunkCount: runtimeLayers.reduce(
      (sum, layer) => sum + (layer.infoRows?.length ?? 0),
      0,
    ),
    archivedLayerCount: world.clientDetail.stats.archivedLayerCount,
    enabledChunkCount: world.clientDetail.stats.enabledChunkCount,
    baseDetailIds: [...(world.clientDetail.detailTextureIds ?? [])],
  };
}

function snapshotRuntimeMap(zoneId) {
  const world = WORLDS.get(zoneId);
  assert.ok(world, `missing world ${zoneId}`);
  const summary = clientMapSummary(zoneId);
  assert.ok(summary, `missing client map summary ${zoneId}`);
  const layers = resolveClientBaseMapLayers(world);
  const detailLayers = resolveClientDetailRuntimeLayers(world);
  const plan = resolveZoneMapSource(world.clientMap, world);
  const selection = resolveClientBaseMapRuntimeSelection(world);
  return {
    zoneId,
    width: world.width,
    height: world.height,
    rawLayerCount: summary.baseMapLayers.length,
    canonicalLayerCount: summary.canonicalBaseMapLayers.length,
    runtimeLayerCount: summary.baseMapRuntime.layers.length,
    rendererLayerCount: layers.length,
    rendererSourceZoneIds: layers.map((layer) => layer.sourceZoneId),
    rendererLayers: layers.map(compactLayer),
    selection: compactSelection(selection),
    plan: compactPlan(plan),
    detail: compactDetail(world, detailLayers),
  };
}

function buildMapRuntimeEvidence() {
  const worlds = Object.fromEntries(
    RUNTIME_MAP_ZONE_IDS.map((zoneId) => [
      zoneId,
      snapshotRuntimeMap(zoneId),
    ]),
  );
  const runtimeLayerCount = Object.values(worlds).reduce(
    (sum, world) => sum + world.rendererLayerCount,
    0,
  );
  const layers499 = resolveClientBaseMapLayers(WORLDS.get('499'));
  const rects499 = layers499.map((layer) => layer.rect);
  const seamCases = [
    { neighbor: '400', point: { x: 12500, y: 12000 } },
    { neighbor: '403', point: { x: 10000, y: 14500 } },
    { neighbor: '407', point: { x: 15000, y: 12500 } },
  ];
  const seams410 = seamCases.map(({ neighbor, point }) => {
    const contributions = resolveClientMapLayerWeights(
      point,
      rects499,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    ).map((entry) => ({
      sourceZoneId: layers499[entry.index].sourceZoneId,
      weight: round(entry.weight, 12),
      insideDistance: round(entry.insideDistance, 6),
    }));
    const activeSourceZoneIds = resolveClientMapActiveLayerIndices(
      {
        minX: point.x,
        minZ: point.y,
        maxX: point.x,
        maxZ: point.y,
      },
      rects499,
      CLIENT_MAP_LAYER_BLEND_WIDTH,
    ).map((index) => layers499[index].sourceZoneId).sort();
    return {
      neighbor,
      point,
      contributions,
      activeSourceZoneIds,
    };
  });

  const mapWorlds = Object.keys(worlds);
  const noMapInteriors = GAYAX_PLAYABLE_ZONE_IDS
    .map(String)
    .filter((zoneId) => !RUNTIME_MAP_ZONE_IDS.includes(zoneId))
    .map((zoneId) => {
      const world = WORLDS.get(zoneId);
      assert.ok(world, `missing interior world ${zoneId}`);
      const summary = clientMapSummary(zoneId);
      const plan = resolveZoneMapSource(world.clientMap, world);
      const selection = resolveClientBaseMapRuntimeSelection(world);
      return {
        zoneId,
        clientMapSummaryPresent: summary !== null,
        runtimeLayerCount: summary?.baseMapRuntime?.layers?.length ?? 0,
        plan: compactPlan(plan),
        selection: compactSelection(selection),
      };
    });

  assert.equal(mapWorlds.length, 6);
  assert.equal(runtimeLayerCount, 31);
  assert.equal(worlds['499'].rawLayerCount, 10);
  assert.equal(worlds['499'].canonicalLayerCount, 11);
  assert.equal(worlds['499'].runtimeLayerCount, 11);
  assert.deepEqual(worlds['499'].rendererSourceZoneIds, EXPECTED_499_IDS);
  assert.equal(worlds['499'].detail.layerCount, 11);
  assert.equal(worlds['499'].detail.chunkCount, 1100);
  assert.equal(worlds['499'].detail.enabledChunkCount, 0);
  assert.deepEqual(worlds['499'].detail.baseDetailIds, [157]);
  assert.equal(worlds['410'].rendererLayerCount, 1);
  assert.equal(worlds['410'].detail.layerCount, 1);
  assert.equal(worlds['410'].plan.coverageRatio, 1);
  assert.equal(worlds['410'].plan.label, '完整区域地图');
  assert.equal(clientMapSummary('420'), null);
  assert.equal(WORLDS.has('420'), false);
  assert.equal(CLIENT_MAP_LAYER_BLEND_WIDTH, 220);
  const expectedLegacyWorlds = {
    '199': {
      width: 10000,
      height: 20000,
      sources: ['100', '101', '102', '103', '104'],
      status: 'base-map-mosaic',
      hasTerrainFallback: true,
      coverageRatio: 0.625,
      coveragePercent: 62.5,
      label: '区域地图 · 已绘制 62.5%',
      chunkCount: 500,
      enabledChunkCount: 364,
      baseDetailCount: 49,
      baseDetailEndpoints: [100, 501],
      displayName: '北海之国 / 北海之国',
      rects: [
        { minX: 5000, minY: 15000, maxX: 10000, maxY: 20000, width: 5000, height: 5000 },
        { minX: 0, minY: 12500, maxX: 5000, maxY: 17500, width: 5000, height: 5000 },
        { minX: 5000, minY: 10000, maxX: 10000, maxY: 15000, width: 5000, height: 5000 },
        { minX: 5000, minY: 5000, maxX: 10000, maxY: 10000, width: 5000, height: 5000 },
        { minX: 5000, minY: 0, maxX: 10000, maxY: 5000, width: 5000, height: 5000 },
      ],
    },
    '299': {
      width: 20000,
      height: 12000,
      sources: ['200', '201', '202', '203', '204'],
      status: 'base-map-mosaic',
      hasTerrainFallback: true,
      coverageRatio: 0.5208333333333334,
      coveragePercent: 52.1,
      label: '区域地图 · 已绘制 52.1%',
      chunkCount: 500,
      enabledChunkCount: 484,
      baseDetailCount: 77,
      baseDetailEndpoints: [100, 411],
      displayName: '辽野之国 / 辽野之国',
      rects: [
        { minX: 0, minY: 4500, maxX: 5000, maxY: 9500, width: 5000, height: 5000 },
        { minX: 15000, minY: 7000, maxX: 20000, maxY: 12000, width: 5000, height: 5000 },
        { minX: 15000, minY: 2000, maxX: 20000, maxY: 7000, width: 5000, height: 5000 },
        { minX: 10000, minY: 0, maxX: 15000, maxY: 5000, width: 5000, height: 5000 },
        { minX: 5000, minY: 2000, maxX: 10000, maxY: 7000, width: 5000, height: 5000 },
      ],
    },
    '399': {
      width: 20000,
      height: 10000,
      sources: ['300', '301', '302', '303', '304'],
      status: 'base-map-mosaic',
      hasTerrainFallback: true,
      coverageRatio: 0.625,
      coveragePercent: 62.5,
      label: '区域地图 · 已绘制 62.5%',
      chunkCount: 500,
      enabledChunkCount: 473,
      baseDetailCount: 83,
      baseDetailEndpoints: [100, 501],
      displayName: '日出之国 / 日出之国',
      rects: [
        { minX: 0, minY: 5000, maxX: 5000, maxY: 10000, width: 5000, height: 5000 },
        { minX: 0, minY: 0, maxX: 5000, maxY: 5000, width: 5000, height: 5000 },
        { minX: 5000, minY: 2500, maxX: 10000, maxY: 7500, width: 5000, height: 5000 },
        { minX: 10000, minY: 0, maxX: 15000, maxY: 5000, width: 5000, height: 5000 },
        { minX: 15000, minY: 2500, maxX: 20000, maxY: 7500, width: 5000, height: 5000 },
      ],
    },
    '599': {
      width: 10000,
      height: 10000,
      sources: ['500', '501', '502', '503'],
      status: 'original-base-map',
      hasTerrainFallback: false,
      coverageRatio: 1,
      coveragePercent: 100,
      label: '完整区域地图',
      chunkCount: 400,
      enabledChunkCount: 342,
      baseDetailCount: 32,
      baseDetailEndpoints: [100, 411],
      displayName: 'Island of Red Desert / Island of Red Desert',
      rects: [
        { minX: 0, minY: 5000, maxX: 5000, maxY: 10000, width: 5000, height: 5000 },
        { minX: 5000, minY: 5000, maxX: 10000, maxY: 10000, width: 5000, height: 5000 },
        { minX: 0, minY: 0, maxX: 5000, maxY: 5000, width: 5000, height: 5000 },
        { minX: 5000, minY: 0, maxX: 10000, maxY: 5000, width: 5000, height: 5000 },
      ],
    },
  };
  for (const [zoneId, expected] of Object.entries(expectedLegacyWorlds)) {
    const world = worlds[zoneId];
    assert.equal(world.width, expected.width);
    assert.equal(world.height, expected.height);
    assert.equal(world.rawLayerCount, expected.sources.length);
    assert.equal(world.canonicalLayerCount, 0);
    assert.equal(world.runtimeLayerCount, expected.sources.length);
    assert.equal(world.rendererLayerCount, expected.sources.length);
    assert.deepEqual(world.rendererSourceZoneIds, expected.sources);
    assert.deepEqual(
      world.rendererLayers.map((layer) => layer.rect),
      expected.rects,
    );
    assert.equal(world.plan.status, expected.status);
    assert.equal(world.plan.coverageRatio, expected.coverageRatio);
    assert.equal(world.plan.coveragePercent, expected.coveragePercent);
    assert.equal(world.plan.label, expected.label);
    assert.equal(world.plan.mappingBasis, 'B-inferred');
    assert.equal(world.plan.hasTerrainFallback, expected.hasTerrainFallback);
    assert.equal(
      world.plan.uncoveredPresentation,
      'transparent-base-layer-with-terrain-fallback',
    );
    assert.equal(world.plan.runtime.composition, 'legacy');
    assert.equal(world.plan.runtime.activationState, 'legacy-compatible');
    assert.equal(world.plan.runtime.rendererActivated, true);
    assert.equal(world.selection.sourceField, 'baseMapLayers');
    assert.equal(world.selection.composition, 'legacy');
    assert.equal(world.selection.activationState, 'legacy-compatible');
    assert.equal(world.selection.rendererActivated, true);
    assert.equal(world.selection.identity.displayName, expected.displayName);
    assert.equal(world.detail.layerCount, expected.sources.length);
    assert.equal(world.detail.archivedLayerCount, expected.sources.length);
    assert.deepEqual(world.detail.sourceZoneIds, expected.sources);
    assert.equal(world.detail.chunkCount, expected.chunkCount);
    assert.equal(world.detail.enabledChunkCount, expected.enabledChunkCount);
    assert.equal(world.detail.baseDetailIds.length, expected.baseDetailCount);
    assert.equal(
      new Set(world.detail.baseDetailIds).size,
      expected.baseDetailCount,
    );
    assert.deepEqual(
      [world.detail.baseDetailIds[0], world.detail.baseDetailIds.at(-1)],
      expected.baseDetailEndpoints,
    );
  }
  for (const seam of seams410) {
    assert.deepEqual(
      seam.contributions.map((entry) => [
        entry.sourceZoneId,
        entry.weight,
      ]),
      [
        [seam.neighbor, 0.5],
        ['410', 0.5],
      ],
    );
    assert.deepEqual(
      seam.activeSourceZoneIds,
      [seam.neighbor, '410'].sort(),
    );
  }
  assert.deepEqual(
    noMapInteriors.map((entry) => entry.zoneId),
    EXPECTED_NO_MAP_INTERIOR_IDS,
  );
  for (const interior of noMapInteriors) {
    assert.equal(interior.plan.status, 'terrain-fallback');
    assert.equal(interior.plan.layerCount, 0);
    assert.equal(interior.plan.coverageRatio, 0);
    assert.equal(interior.plan.label, '区域地形图');
    assert.equal(interior.plan.hasTerrainFallback, true);
    assert.equal(interior.plan.uncoveredPresentation, 'terrain-fallback');
  }
  for (const zoneId of ['122', '322']) {
    const interior = noMapInteriors.find((entry) => entry.zoneId === zoneId);
    assert.equal(interior.clientMapSummaryPresent, false);
    assert.equal(interior.plan.identity, null);
    assert.equal(interior.selection.composition, 'legacy-fallback');
    assert.equal(interior.selection.activationState, 'legacy-fallback');
    assert.equal(interior.selection.rendererActivated, false);
  }

  return {
    legacyWorldSummary: null,
    worlds,
    runtimeLayerCount,
    seams410,
    noMapInteriors,
    noMapInteriorIds: noMapInteriors.map((entry) => entry.zoneId),
    standalone410: worlds['410'],
    overlay420: {
      worldPresent: WORLDS.has('420'),
      clientMapSummary: clientMapSummary('420'),
      presentIn499: worlds['499'].rendererSourceZoneIds.includes('420'),
    },
  };
}

function countBy(records, selector) {
  const counts = {};
  for (const record of records) {
    const key = selector(record);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
  );
}

function environmentDiagnostics(zoneId, archive) {
  const terrain = getTerrain(zoneId);
  const sampler = getTerrainHeightSampler(terrain);
  assert.ok(terrain && sampler, `missing terrain for ${zoneId}`);
  const environment = getEnvironmentSceneLayout(zoneId);
  const vegetation = getVegetationSceneLayout(zoneId);
  const scatter = getScatterSceneLayout(zoneId);
  assert.ok(environment && vegetation && scatter, `missing scene ${zoneId}`);

  let forbiddenCount = 0;
  const elevationBuckets = {
    within1: 0,
    over1Within10: 0,
    over10Within100: 0,
    over100: 0,
  };
  let elevationSum = 0;
  let elevationMax = 0;
  let elevationSampled = 0;
  for (const record of environment.records) {
    if (isTerrainForbidden(terrain, record.x, record.y)) {
      forbiddenCount += 1;
    }
    const sample = sampler.sample(record.x, record.y);
    if (!sample || !Number.isFinite(record.elevationWorld)) continue;
    const delta = Math.abs(sample.z - record.elevationWorld);
    elevationSampled += 1;
    elevationSum += delta;
    if (delta > elevationMax) elevationMax = delta;
    if (delta <= 1) elevationBuckets.within1 += 1;
    else if (delta <= 10) elevationBuckets.over1Within10 += 1;
    else if (delta <= 100) elevationBuckets.over10Within100 += 1;
    else elevationBuckets.over100 += 1;
  }

  const environmentOob = archive.outOfBoundsRecords
    .filter((record) => Number(record.modernZoneId) === Number(zoneId))
    .map((record) => ({
      instanceId: record.instanceId,
      sourceZoneId: record.sourceZoneId,
      recordIndex: record.recordIndex,
      status: record.status,
      referenceStatus: record.referenceStatus,
      x: round(record.coordinate?.modernLocalX, 6),
      y: round(record.coordinate?.modernLocalY, 6),
    }));
  const vegetationUnresolved = vegetation.unresolvedRecords.map((record) => ({
    modernZoneId: record.modernZoneId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    reason: record.reason,
  }));
  const scatterUnresolved = scatter.unresolvedRecords.map((record) => ({
    instanceId: record.instanceId,
    sourceZoneId: record.sourceZoneId,
    recordIndex: record.recordIndex,
    status: record.status,
    referenceStatus: record.referenceStatus,
  }));
  const scatterOob = scatter.outOfBoundsRecords.map((record) => ({
    instanceId: record.instanceId,
    sourceZoneId: record.sourceZoneId,
    recordIndex: record.recordIndex,
    status: record.status,
    referenceStatus: record.referenceStatus,
  }));

  return {
    zoneId,
    counts: {
      environment: environment.records.length,
      vegetation: vegetation.records.length,
      scatter: scatter.records.length,
      scatterUnresolved: scatter.unresolvedRecords.length,
      scatterOutOfBounds: scatter.outOfBoundsRecords.length,
    },
    environmentOutOfBounds: environmentOob,
    vegetationUnresolved,
    scatterUnresolved,
    scatterOutOfBounds: scatterOob,
    environmentTerrainForbidden: forbiddenCount,
    elevation: {
      sampled: elevationSampled,
      buckets: elevationBuckets,
      maxAbsoluteDelta: elevationMax,
      meanAbsoluteDelta: elevationSampled > 0
        ? elevationSum / elevationSampled
        : null,
    },
    rotation: {
      environment: {
        rotationBranchDecodedRows: environment.records.filter(
          (record) => record.rotationBranchStatus === 'decoded',
        ).length,
        flagsStatus: countBy(
          environment.records,
          (record) => record.flagsStatus,
        ),
        nonzeroYawRows: environment.records.filter(
          (record) => Number(record.yawRadians) !== 0,
        ).length,
      },
      vegetation: {
        rotationBranchPresent: vegetation.records.some(
          (record) => Object.hasOwn(record, 'rotationBranch'),
        ),
        flagsStatus: countBy(
          vegetation.records,
          (record) => record.flagsStatus,
        ),
        nonzeroYawRows: vegetation.records.filter(
          (record) => Number(record.yawRadians) !== 0,
        ).length,
      },
      scatter: {
        rotationBranchDecodedRows:
          scatter.records.length
          + scatter.unresolvedRecords.length
          + scatter.outOfBoundsRecords.length,
        reportedRotationBranchDecodedCount:
          scatter.summary.rotationBranchDecodedCount,
        flagsStatus: countBy(
          scatter.records,
          (record) => record.flagsStatus,
        ),
        nonzeroYawRows: scatter.records.filter(
          (record) => Number(record.yawRadians) !== 0,
        ).length,
      },
    },
    placements: {
      environment: { ...environment.placementStatus },
      vegetation: { ...vegetation.placementStatus },
      scatter: { ...scatter.placementStatus },
    },
    transformCaveat:
      'Decoded rotation and elevation diagnostics are static evidence only; live renderer transform fidelity is not observed in this Node-only audit.',
  };
}

function buildEnvironmentEvidence() {
  const archive = getEnvironmentAssetArchive();
  const zones = ENVIRONMENT_ZONE_IDS.map(
    (zoneId) => environmentDiagnostics(zoneId, archive),
  );
  const byZone = Object.fromEntries(zones.map((entry) => [entry.zoneId, entry]));
  assert.equal(archive.outOfBoundsRecords.length, 9);
  assert.equal(byZone['299'].environmentOutOfBounds.length, 4);
  assert.equal(byZone['399'].environmentOutOfBounds.length, 5);
  assert.equal(
    zones.reduce(
      (sum, entry) => sum + entry.scatterOutOfBounds.length,
      0,
    ),
    2,
  );
  assert.equal(byZone['199'].vegetationUnresolved.length, 4);
  assert.equal(byZone['199'].scatterUnresolved.length, 8);
  assert.equal(byZone['199'].environmentTerrainForbidden, 2);
  assert.equal(byZone['299'].environmentTerrainForbidden, 9);
  assert.equal(byZone['399'].environmentTerrainForbidden, 9);
  assert.equal(byZone['410'].environmentTerrainForbidden, 0);
  assert.equal(byZone['499'].environmentTerrainForbidden, 3);
  assert.equal(byZone['599'].environmentTerrainForbidden, 0);
  for (const zone of zones) {
    assert.equal(
      zone.rotation.environment.rotationBranchDecodedRows,
      zone.counts.environment,
    );
    assert.equal(zone.rotation.vegetation.rotationBranchPresent, false);
    assert.equal(
      zone.rotation.scatter.rotationBranchDecodedRows,
      zone.rotation.scatter.reportedRotationBranchDecodedCount,
    );
  }
  return {
    zones,
    byZone,
    environmentOutOfBoundsIds: archive.outOfBoundsRecords.map(
      (record) => record.instanceId,
    ),
    scatterOutOfBoundsIds: zones.flatMap(
      (entry) => entry.scatterOutOfBounds.map((record) => record.instanceId),
    ),
    transformCaveat:
      'Decoded rotation and elevation diagnostics are static evidence only; live renderer transform fidelity is not observed in this Node-only audit.',
  };
}

function buildTerrainEvidence(worldReport) {
  assert.equal(worldReport.schema, 'gayax-zone-world-integrity-qa-v1');
  assert.equal(worldReport.status, 'baseline-with-open-gaps');
  assert.equal(worldReport.generatedAt, MAP_FIDELITY_TIMESTAMP);
  assert.equal(worldReport.terrain.summary.terrainZoneCount, 13);
  assert.deepEqual(worldReport.terrain.missingZoneIds, [
    '120',
    '220',
    '320',
    '520',
  ]);
  assert.equal(worldReport.terrain.summary.totalForbiddenActual, 14713287);
  assert.equal(worldReport.terrain.summary.allSpacing5125, true);
  assert.equal(worldReport.terrain.summary.allFileLengthsValid, true);
  assert.equal(worldReport.terrain.summary.allFileHashesMatchMetadata, true);
  return {
    summary: { ...worldReport.terrain.summary },
    missingZoneIds: [...worldReport.terrain.missingZoneIds],
    zones: worldReport.terrain.zones.map((zone) => ({
      zoneId: zone.zoneId,
      forbiddenCount: zone.forbiddenCount,
      vertexSpacing: {
        x: zone.vertexSpacing.x,
        y: zone.vertexSpacing.y,
        matchesAuthoritative78125:
          zone.vertexSpacing.matchesAuthoritative78125,
      },
      fileBytes: { ...zone.fileBytes },
      fileSha256: { ...zone.fileSha256 },
    })),
  };
}

function buildLegacyMapEvidence(worldReport) {
  const summary = worldReport.mapAndSeams.summary;
  assert.equal(summary.worldCount, 6);
  assert.equal(summary.layerCount, 30);
  assert.equal(summary.seamCount, 29);
  assert.equal(summary.failedSeamCount, 0);
  assert.equal(summary.blendWidth, 220);
  return {
    status: worldReport.mapAndSeams.status,
    summary: { ...summary },
    worlds: worldReport.mapAndSeams.worlds.map((world) => ({
      worldZoneId: world.worldZoneId,
      layerCount: world.layerCount,
      coverageRatio: world.coverage.coverageRatio,
    })),
    seams: worldReport.mapAndSeams.seams.map((seam) => ({
      world: seam.worldZoneId,
      passed: seam.passed,
      maximumOneUnitWeightStep: seam.maximumOneUnitWeightStep,
    })),
  };
}

function buildSceneGroundingEvidence(worldReport) {
  const scene = worldReport.sceneGrounding;
  assert.equal(scene.summary.environmentChecked, 12873);
  assert.equal(scene.summary.environmentUnresolved, 0);
  assert.equal(scene.summary.floatingCandidates, 80);
  assert.equal(scene.summary.terrainPenetrationCandidates, 3986);
  assert.equal(scene.summary.boundsOverlapCandidates, 609);
  assert.equal(scene.summary.npcGroupsCompared, 15075);
  assert.equal(scene.summary.npcActiveGroups, 13870);
  assert.equal(scene.summary.npcOver10, 1056);
  assert.equal(scene.summary.patrolPaths, 126);
  assert.equal(scene.summary.patrolNodes, 1310);
  assert.equal(scene.summary.patrolOver10, 4);
  assert.equal(scene.summary.waterNifInstances, 35);
  assert.equal(scene.summary.waterShapes, 232);
  assert.equal(scene.summary.waterSampledVertices, 46518);
  assert.equal(scene.summary.waterTerrainIntersectionCandidates, 166);
  assert.equal(scene.summary.waterTerrainPenetrationCandidates, 170);
  return {
    schema: scene.schema,
    status: scene.status,
    summary: { ...scene.summary },
    perZone: Object.fromEntries(
      Object.entries(scene.perZone).map(([zoneId, entry]) => [
        zoneId,
        {
          environment: { ...entry.environment },
          npcs: { ...entry.npcs },
          patrols: { ...entry.patrols },
          water: { ...entry.water },
        },
      ]),
    ),
  };
}

function buildClientTerrain410Evidence() {
  const aligned = getAlignedClientTerrain('410');
  assert.ok(aligned, 'missing aligned client terrain 410');
  const terrain = getTerrain('410');
  assert.ok(terrain, 'missing server terrain 410');
  const clientHeightPath = `gayax-web/${normalizedLogicalPath(
    aligned.files.height.path,
  )}`;
  const clientTPath = `gayax-web/${normalizedLogicalPath(aligned.files.t.path)}`;
  const serverHeightPath = `gayax-web/${normalizedLogicalPath(
    aligned.worldAlignment.server.files.height,
  )}`;
  const serverTinfoPath = `gayax-web/${normalizedLogicalPath(
    aligned.worldAlignment.server.files.tinfo,
  )}`;
  const clientHeightRaw = readBufferFile(clientHeightPath);
  const clientTRaw = readBufferFile(clientTPath);
  const serverHeightRaw = readBufferFile(serverHeightPath);
  const serverTinfoRaw = readBufferFile(serverTinfoPath);
  const clientHeightIdentity = fileIdentity(
    clientHeightPath,
    clientHeightRaw,
  );
  const clientTIdentity = fileIdentity(clientTPath, clientTRaw);
  const serverHeightIdentity = fileIdentity(
    serverHeightPath,
    serverHeightRaw,
  );
  const serverTinfoIdentity = fileIdentity(
    serverTinfoPath,
    serverTinfoRaw,
  );
  assert.equal(clientHeightIdentity.bytes, 821762);
  assert.equal(clientTIdentity.bytes, 409600);
  assert.equal(serverHeightIdentity.bytes, 821762);
  assert.equal(serverTinfoIdentity.bytes, 409600);
  assert.equal(
    clientHeightIdentity.sha256,
    '81475c4db54fdb8456056b329b1701ead2e565a38f24c3d59728c8116ca36733',
  );
  assert.equal(
    clientTIdentity.sha256,
    '6bf9fafcd10248e9215b3a734596458de2ca345aadf816d0bc066ad0fb701969',
  );
  assert.equal(
    serverHeightIdentity.sha256,
    '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1',
  );
  assert.equal(
    serverTinfoIdentity.sha256,
    'dae1fb4274786d4751099ff49b331c71c9c2d1098f59f46d6013a2ea7ab7bd8d',
  );
  const mapping = createClientTerrainWorldMapping(aligned.chunkGrid, terrain);
  const comparison = compareAlignedClientServerTerrain({
    clientHeightRaw,
    clientTRaw,
    serverHeightRaw,
    serverTinfoRaw,
    terrain,
  });
  assert.deepEqual(
    comparison,
    {
      height: aligned.worldAlignment.heightComparison,
      tMask: aligned.worldAlignment.tMaskComparison,
    },
  );
  assert.equal(comparison.height.samples, 410881);
  assert.equal(comparison.height.exactCount, 404694);
  assert.equal(comparison.height.within10, 405117);
  assert.equal(comparison.height.within100, 407806);
  assert.equal(comparison.height.maxAbsoluteDifference, 390);
  assert.equal(comparison.tMask.cells, 409600);
  assert.equal(comparison.tMask.clientBit7Count, 393216);
  assert.equal(comparison.tMask.serverForbiddenCount, 102286);
  assert.equal(comparison.tMask.intersectionCount, 102286);
  assert.equal(comparison.tMask.serverForbiddenOutsideClientBit7, 0);
  assert.equal(comparison.tMask.clientBit7OnlyCount, 290930);
  assert.equal(mapping.clientWorldOrigin.x, 200000);
  assert.equal(mapping.clientWorldOrigin.y, 500000);
  assert.equal(mapping.scale, 20);
  assert.equal(mapping.clientVertexWorldSize, 156.25);
  assert.equal(mapping.serverVertexWorldSize.x, 7.8125);
  assert.equal(mapping.serverVertexWorldSize.y, 7.8125);
  assert.equal(aligned.worldAlignment.collisionPolicy.authoritative, 'server-tinfo');
  assert.equal(
    aligned.worldAlignment.collisionPolicy.clientBit7AppliedToCollision,
    false,
  );
  return {
    playableZoneId: '410',
    alignmentStatus: aligned.worldAlignment.status,
    evidenceLevel: aligned.worldAlignment.evidenceLevel,
    mapping: {
      chunkGrid: { ...aligned.chunkGrid },
      clientWorldOrigin: { ...mapping.clientWorldOrigin },
      scale: mapping.scale,
      clientVertexWorldSize: mapping.clientVertexWorldSize,
      serverVertexWorldSize: { ...mapping.serverVertexWorldSize },
    },
    comparison,
    storedComparisonMatchesLive: true,
    collisionPolicy: { ...aligned.worldAlignment.collisionPolicy },
    buffers: {
      clientHeight: {
        ...clientHeightIdentity,
        expectedSha256: aligned.files.height.sha256,
        matchesMetadata:
          clientHeightIdentity.sha256 === aligned.files.height.sha256,
      },
      clientT: {
        ...clientTIdentity,
        expectedSha256: aligned.files.t.sha256,
        matchesMetadata: clientTIdentity.sha256 === aligned.files.t.sha256,
      },
      serverHeight: {
        ...serverHeightIdentity,
        expectedSha256: aligned.worldAlignment.server.sha256.height,
        matchesMetadata:
          serverHeightIdentity.sha256
          === aligned.worldAlignment.server.sha256.height,
      },
      serverTinfo: {
        ...serverTinfoIdentity,
        expectedSha256: aligned.worldAlignment.server.sha256.tinfo,
        matchesMetadata:
          serverTinfoIdentity.sha256
          === aligned.worldAlignment.server.sha256.tinfo,
      },
    },
  };
}

function compactWaterCensus(census) {
  const compactSide = (side) => ({
    semantics: side.semantics,
    nodeCount: side.nodeCount,
    pathCount: side.pathCount,
    zones: [...side.zones],
    paths: side.paths.map((entry) => ({
      zoneId: entry.zoneId,
      patrolPathId: entry.patrolPathId,
      nodeCount: entry.nodeCount,
      waterNodeCount: entry.waterNodeCount,
      waterSerials: [...entry.waterSerials],
      waterZRange: [...entry.waterZRange],
    })),
  });
  return {
    service: compactSide(census.service),
    web: compactSide(census.web),
    legacyRawRowDirect: compactSide(census.legacyRawRowDirect),
    serviceWaterNodeKeys: [...census.serviceWaterNodeKeys],
    webWaterNodeKeys: [...census.webWaterNodeKeys],
    legacyRawRowDirectWaterNodeKeys: [
      ...census.legacyRawRowDirectWaterNodeKeys,
    ],
    sharedNodes: census.sharedNodes,
    legacyVsReverseSharedNodes: census.legacyVsReverseSharedNodes,
    legacyVsWebSharedNodes: census.legacyVsWebSharedNodes,
    serviceVsWebExactMatch: census.serviceVsWebExactMatch,
    legacyClassificationInvalidatedByE103:
      census.legacyClassificationInvalidatedByE103,
    comparisonStatus: census.comparisonStatus,
  };
}

function buildWaterEvidence(worldReport) {
  const water = worldReport.water;
  assert.equal(water.archive.archivedNifs, 27);
  assert.equal(water.archive.placementFamilies, 5);
  assert.equal(water.archive.placementModernZones, 6);
  assert.equal(water.archive.runtimeVisibleNifs, 0);
  assert.equal(Object.values(water.runtimeIntegration).some(Boolean), false);
  assert.equal(water.modernZones.length, 6);
  const census = water.tinfoWaterCensus.liveRecomputed;
  assert.equal(census.service.nodeCount, 22);
  assert.equal(census.service.pathCount, 4);
  assert.equal(census.web.nodeCount, 22);
  assert.equal(census.web.pathCount, 4);
  assert.equal(census.sharedNodes, 22);
  assert.equal(census.serviceVsWebExactMatch, true);
  assert.equal(census.legacyRawRowDirect.nodeCount, 43);
  assert.equal(census.legacyRawRowDirect.pathCount, 8);
  assert.equal(census.legacyVsReverseSharedNodes, 0);
  assert.equal(water.tinfoWaterCensus.archivedEvidenceMatchesLive, true);
  return {
    status: water.status,
    archive: { ...water.archive },
    runtimeIntegration: { ...water.runtimeIntegration },
    runtimeWired: Object.values(water.runtimeIntegration).some(Boolean),
    modernZones: water.modernZones.map((zone) => ({
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      nifIds: [...zone.nifIds],
      evidenceGrade: zone.evidenceGrade,
    })),
    census: {
      evidenceId: water.tinfoWaterCensus.evidenceId,
      liveRecomputed: compactWaterCensus(census),
      archivedEvidenceMatchesLive:
        water.tinfoWaterCensus.archivedEvidenceMatchesLive,
      archivedMatches: { ...water.tinfoWaterCensus.archivedMatches },
      runtimeBoundary: {
        ...water.tinfoWaterCensus.e103RuntimeBoundary,
      },
      censusPolicyDifference:
        water.tinfoWaterCensus.censusPolicyDifference,
    },
    zone599MetadataConflict: water.zone599MetadataConflict
      ? { ...water.zone599MetadataConflict }
      : null,
  };
}

function buildStarterEvidence() {
  return getStarterVillages().map((starter) => {
    const terrain = getTerrain(starter.zoneId);
    const sampler = getTerrainHeightSampler(terrain);
    assert.ok(terrain && sampler, `missing starter terrain ${starter.zoneId}`);
    const spawnTerrain = sampler.sample(starter.spawn.x, starter.spawn.y);
    const portalTerrain = sampler.sample(
      starter.portalCoordinates.x,
      starter.portalCoordinates.y,
    );
    const environmentRecords = getEnvironmentSceneLayout(
      starter.zoneId,
    ).records;
    let nearestEnvironment = null;
    for (const record of environmentRecords) {
      const distance = Math.hypot(
        record.x - starter.spawn.x,
        record.y - starter.spawn.y,
      );
      if (
        !nearestEnvironment
        || distance < nearestEnvironment.distance
      ) {
        nearestEnvironment = {
          instanceId: record.instanceId,
          x: round(record.x, 6),
          y: round(record.y, 6),
          distance,
        };
      }
    }
    const spawnForbidden = isTerrainForbidden(
      terrain,
      starter.spawn.x,
      starter.spawn.y,
    );
    const portalForbidden = isTerrainForbidden(
      terrain,
      starter.portalCoordinates.x,
      starter.portalCoordinates.y,
    );
    const spawnInsideBounds = (
      starter.spawn.x >= 0
      && starter.spawn.y >= 0
      && starter.spawn.x <= terrain.mapWidth
      && starter.spawn.y <= terrain.mapHeight
    );
    const portalInsideBounds = (
      starter.portalCoordinates.x >= 0
      && starter.portalCoordinates.y >= 0
      && starter.portalCoordinates.x <= terrain.mapWidth
      && starter.portalCoordinates.y <= terrain.mapHeight
    );
    assert.equal(spawnForbidden, false);
    assert.equal(portalForbidden, false);
    assert.equal(spawnInsideBounds, true);
    assert.equal(portalInsideBounds, true);
    return {
      id: starter.id,
      nationId: starter.nationId,
      villageName: starter.villageName,
      zoneId: starter.zoneId,
      legacyZoneId: starter.legacyZoneId,
      spawn: { ...starter.spawn },
      spawnHeading: starter.spawnHeading,
      portalCoordinates: { ...starter.portalCoordinates },
      terrain: {
        spawnZ: spawnTerrain.z,
        portalZ: portalTerrain.z,
        tableMinusTerrainSpawn: starter.spawn.z - spawnTerrain.z,
        tableMinusTerrainPortal:
          starter.portalCoordinates.z - portalTerrain.z,
        spawnInsideBounds,
        portalInsideBounds,
        spawnForbidden,
        portalForbidden,
      },
      nearestEnvironment: nearestEnvironment
        ? {
            ...nearestEnvironment,
            distance: round(nearestEnvironment.distance, 12),
          }
        : null,
    };
  });
}

function buildTravelEvidence() {
  const authority = getTravelZoneAuthority();
  const active = authority.active;
  const legacy = authority.legacyRegion;
  assert.equal(active.nodeCount, 17);
  assert.equal(active.directZoningPointPairCount, 17);
  assert.equal(active.directZoningPointDirectionCount, 34);
  assert.equal(active.directZoningPointComponentCount, 2);
  assert.deepEqual(active.directZoningPointComponents, [
    [
      120, 121, 122, 131, 199, 220, 221, 222,
      299, 320, 321, 322, 399, 499, 520, 599,
    ],
    [410],
  ]);
  assert.equal(active.combinedMappingEdgeCount, 1);
  assert.equal(active.combinedMappingDirectionCount, 2);
  assert.equal(active.totalEdgeCount, 18);
  assert.equal(active.totalDirectionCount, 36);
  assert.equal(legacy.rowCount, 62);
  assert.equal(legacy.uniquePairCount, 30);
  assert.equal(legacy.componentCount, 7);
  assert.equal(legacy.availableForOnlineTravel, false);
  assert.equal(legacy.consumedByOnlineGraph, false);
  return {
    active: {
      nodeCount: active.nodeCount,
      nodeIds: [...active.nodeIds],
      directZoningPointPairCount: active.directZoningPointPairCount,
      directZoningPointDirectionCount:
        active.directZoningPointDirectionCount,
      directZoningPointComponentCount:
        active.directZoningPointComponentCount,
      directZoningPointComponents:
        active.directZoningPointComponents.map((entry) => [...entry]),
      combinedMappingEdgeCount: active.combinedMappingEdgeCount,
      combinedMappingDirectionCount: active.combinedMappingDirectionCount,
      totalEdgeCount: active.totalEdgeCount,
      totalDirectionCount: active.totalDirectionCount,
      combinedMapping: { ...active.combinedMapping },
    },
    legacyRegion: {
      rowCount: legacy.rowCount,
      uniquePairCount: legacy.uniquePairCount,
      pairDistribution: { ...legacy.pairDistribution },
      componentCount: legacy.componentCount,
      components: legacy.components.map((entry) => [...entry]),
      availableForOnlineTravel: legacy.availableForOnlineTravel,
      consumedByOnlineGraph: legacy.consumedByOnlineGraph,
    },
  };
}

function buildPortalEvidence() {
  const authority = getPortalAndCreateLocationAuthority();
  const portal = authority.portal;
  const locations = authority.createLocations;
  const unconsumedPortalIds = portal.rows
    .filter((row) => !row.consumed)
    .map((row) => row.portalId);
  assert.equal(portal.rawRowCount, 42);
  assert.equal(portal.regionRowCount, 39);
  assert.equal(portal.consumedRowCount, 6);
  assert.deepEqual(portal.consumedPortalIds, [
    10101, 12001, 20101, 22001, 30101, 32001,
  ]);
  assert.equal(portal.unconsumedRowCount, 36);
  assert.equal(portal.coverageComplete, false);
  assert.equal(locations.rawRowCount, 5);
  assert.deepEqual(locations.consumedCreateLocationIds, [1, 3, 5]);
  assert.deepEqual(locations.unconsumedCreateLocationIds, [2, 4]);
  assert.equal(locations.coverageComplete, false);
  assert.equal(authority.fullyConsumed, false);
  return {
    fullyConsumed: authority.fullyConsumed,
    portal: {
      rawRowCount: portal.rawRowCount,
      regionRowCount: portal.regionRowCount,
      regionsWithPortalCount: portal.regionsWithPortalCount,
      regionsWithPortalIds: [...portal.regionsWithPortalIds],
      regionsWithoutPortalIds: [...portal.regionsWithoutPortalIds],
      consumedRowCount: portal.consumedRowCount,
      consumedPortalIds: [...portal.consumedPortalIds],
      unconsumedRowCount: portal.unconsumedRowCount,
      unconsumedPortalIds,
      coverageComplete: portal.coverageComplete,
    },
    createLocations: {
      rawRowCount: locations.rawRowCount,
      consumedRowCount: locations.consumedRowCount,
      consumedCreateLocationIds: [
        ...locations.consumedCreateLocationIds,
      ],
      unconsumedCreateLocationIds: [
        ...locations.unconsumedCreateLocationIds,
      ],
      coverageComplete: locations.coverageComplete,
    },
  };
}

function buildTicketPolicyEvidence(worldReport) {
  assert.equal(
    TICKET_RUNTIME_POLICY,
    'server-zoning-point-enforce-and-consume-ticket-v1',
  );
  assert.equal(
    TICKET_RUNTIME_SOURCE,
    'server-do_spawn_enter_newzone+perform_localspawn+web-handoff-adaptation',
  );
  const network = getTravelNetwork();
  const ticketDirections = [];
  for (const edge of network.edges) {
    for (const direction of edge.directions) {
      if (!direction.ticket?.required) continue;
      ticketDirections.push({
        directionId: direction.id,
        fromZoneId: edge.from,
        toZoneId: edge.to,
        zpid: direction.zpid,
        needItemId: direction.ticket.needItemId,
        needItemType: direction.ticket.needItemType,
        needItemTypeLabel: direction.ticket.needItemTypeLabel,
        runtimePolicy: direction.ticket.runtimePolicy,
      });
    }
  }
  ticketDirections.sort((left, right) => (
    left.directionId < right.directionId ? -1
      : left.directionId > right.directionId ? 1
        : 0
  ));
  assert.deepEqual(
    ticketDirections.map((entry) => ({
      directionId: entry.directionId,
      zpid: entry.zpid,
      needItemId: entry.needItemId,
      needItemType: entry.needItemType,
      runtimePolicy: entry.runtimePolicy,
    })),
    [
      {
        directionId: '199->599',
        zpid: 112,
        needItemId: 2031,
        needItemType: 2,
        runtimePolicy: TICKET_RUNTIME_POLICY,
      },
      {
        directionId: '599->199',
        zpid: 111,
        needItemId: 2030,
        needItemType: 2,
        runtimePolicy: TICKET_RUNTIME_POLICY,
      },
    ],
  );
  assert.equal(network.ticketRuntimePolicy, TICKET_RUNTIME_POLICY);
  const ticketEdge = network.edges.find((edge) => edge.id === '199<->599');
  assert.ok(ticketEdge, 'unable to read ticket edge');
  assert.equal(
    ticketEdge.runtimePolicy.ticketEnforcement,
    TICKET_RUNTIME_POLICY,
  );
  assert.equal(ticketEdge.runtimePolicy.source, TICKET_RUNTIME_SOURCE);

  const policy = worldReport.portals.runtimePolicies;
  assert.equal(policy.ticketRuntimePolicy, TICKET_RUNTIME_POLICY);
  assert.deepEqual(
    policy.ticketDirections.map((entry) => [
      entry.directionId,
      entry.runtimePolicy,
    ]),
    ticketDirections.map((entry) => [
      entry.directionId,
      TICKET_RUNTIME_POLICY,
    ]),
  );
  assert.equal(policy.cooldown.webObservedMilliseconds, null);

  const realtimeSource = readBufferFile(
    'gayax-web/src/realtime.js',
  ).toString('utf8');
  assert.equal(realtimeSource.includes('connection.lastTravelAt'), false);
  assert.equal(realtimeSource.includes('TRAVEL_COOLDOWN'), false);
  const lockCheck =
    'connection.translocate !== null && connection.translocate !== undefined';
  const lockCheckIndex = realtimeSource.indexOf(lockCheck);
  assert.ok(lockCheckIndex >= 0, 'unable to read translocate in-flight lock');
  const lockLine = realtimeSource
    .slice(0, lockCheckIndex)
    .split(/\r?\n/u)
    .length;
  assert.ok(realtimeSource.includes('connection.translocate = {'));
  assert.ok(realtimeSource.includes('connection.translocate = null;'));
  assert.ok(realtimeSource.includes('TRAVEL_IN_FLIGHT'));
  assert.ok(realtimeSource.includes('evaluateTravelTicket('));
  assert.ok(realtimeSource.includes('if (ticketEvaluation.consumes)'));
  assert.ok(realtimeSource.includes('this.db.consumeInventoryItem('));
  const persistIndex = realtimeSource.indexOf(
    'if (!this.persistConnection(connection))',
  );
  const consumeIndex = realtimeSource.indexOf(
    'this.db.consumeInventoryItem(',
  );
  const teleportIndex = realtimeSource.indexOf(
    'this.db.teleportCharacter(',
  );
  assert.ok(
    persistIndex >= 0
      && consumeIndex > persistIndex
      && teleportIndex > consumeIndex,
    'travel order must persist current position, consume ticket and handoff',
  );
  return {
    policy: TICKET_RUNTIME_POLICY,
    source: TICKET_RUNTIME_SOURCE,
    ticketDirections,
    enforcement: {
      validationSource:
        'gayax-web/src/travel-network.js:evaluateTravelTicket',
      consumptionSource: 'gayax-web/src/realtime.js:handleTravel',
      persistBeforeConsume: consumeIndex > persistIndex,
      consumeBeforeHandoff: teleportIndex > consumeIndex,
      contractEvidence: [
        'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
      ],
    },
    cooldown: {
      webObservedMilliseconds: policy.cooldown.webObservedMilliseconds,
      source: 'gayax-web/src/realtime.js',
      line: lockLine,
      inFlightLock: 'connection.translocate',
      inFlightErrorCode: 'TRAVEL_IN_FLIGHT',
      timedCooldownPresent: false,
      originalEvidence: policy.cooldown.originalEvidence,
      divergence:
        'none: timed cooldown removed; translocate in-flight lock enforced',
    },
  };
}

function buildCombinedGateEvidence() {
  const realtimeSource = readBufferFile(
    'gayax-web/src/realtime.js',
  ).toString('utf8');
  const hasPredictedBoundaryCrossing =
    realtimeSource.includes('predictedBoundaryCrossing');
  const hasCombinedZoneBoundaryExit =
    realtimeSource.includes('combinedZoneBoundaryExit');
  assert.ok(hasPredictedBoundaryCrossing);
  assert.ok(hasCombinedZoneBoundaryExit);

  const from499 = WORLDS.get('499').portals.find(
    (portal) => portal.destinationZoneId === '410',
  );
  const from410 = WORLDS.get('410').portals.find(
    (portal) => portal.destinationZoneId === '499',
  );
  assert.ok(from499 && from410);
  const expected499Box = {
    min: { x: 10000, y: 12000 },
    max: { x: 15000, y: 17000 },
  };
  const band = COMBINED_ZONE_EXIT_BAND;
  assert.equal(band, 18);
  assert.equal(
    COMBINED_ZONE_EXIT_BAND_SOURCE,
    'web-adaptation-character-radius',
  );
  const expected410Boxes = [
    { min: { x: 0, y: 0 }, max: { x: band, y: 5000 } },
    { min: { x: 5000 - band, y: 0 }, max: { x: 5000, y: 5000 } },
    { min: { x: 0, y: 0 }, max: { x: 5000, y: band } },
    { min: { x: 0, y: 5000 - band }, max: { x: 5000, y: 5000 } },
  ];
  const expectedMembership = {
    min: { x: 10000, y: 25000, z: -1500 },
    max: { x: 15000, y: 30000, z: 5000 },
  };
  const expectedRuntimePolicy = {
    ticketEnforcement: 'not-required',
    transition: 'web-adaptation-combined-zone-membership-gate-v1',
    exitBand: band,
    exitBandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
  };
  assert.equal(from499.routeCombinedZoneMapping, true);
  assert.equal(from410.routeCombinedZoneMapping, true);
  assert.equal(from499.combinedZoneBoundaryExit, false);
  assert.equal(from499.combinedZoneExitBand, null);
  assert.equal(from499.combinedZoneExitBandSource, null);
  assert.equal(from499.triggerBoxExitBandSource, null);
  assert.equal(from410.combinedZoneBoundaryExit, true);
  assert.equal(from410.combinedZoneExitBand, band);
  assert.equal(
    from410.combinedZoneExitBandSource,
    COMBINED_ZONE_EXIT_BAND_SOURCE,
  );
  assert.equal(
    from410.triggerBoxExitBandSource,
    COMBINED_ZONE_EXIT_BAND_SOURCE,
  );
  assert.deepEqual(from499.routeRuntimePolicy, expectedRuntimePolicy);
  assert.deepEqual(from410.routeRuntimePolicy, expectedRuntimePolicy);
  assert.deepEqual(from499.triggerBoxes, [expected499Box]);
  assert.deepEqual(from410.triggerBoxes, expected410Boxes);
  assert.deepEqual(from499.triggerBoxWorld, expectedMembership);
  assert.deepEqual(from410.triggerBoxWorld, expectedMembership);
  return {
    bandWorldUnits: band,
    bandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
    evidenceLevel: 'B-web-adaptation',
    continuousBoundaryCrossing:
      hasPredictedBoundaryCrossing && hasCombinedZoneBoundaryExit,
    from499To410: {
      routeDirectionId: from499.routeDirectionId,
      transitionMode: from499.transitionMode,
      runtimePolicy: structuredClone(from499.routeRuntimePolicy),
      triggerBoxes: structuredClone(from499.triggerBoxes),
      membershipBox: { ...from499.triggerBoxWorld },
    },
    from410To499: {
      routeDirectionId: from410.routeDirectionId,
      transitionMode: from410.transitionMode,
      runtimePolicy: structuredClone(from410.routeRuntimePolicy),
      triggerBoxes: structuredClone(from410.triggerBoxes),
      membershipBox: { ...from410.triggerBoxWorld },
    },
    note:
      `499 uses one projected membership box; 410 uses four ${band}-unit `
      + `exit bands sourced from ${COMBINED_ZONE_EXIT_BAND_SOURCE}, `
      + 'preserving continuous boundary-crossing intent.',
  };
}

function compactPortalAnomaly(entry) {
  return {
    directionId: entry.directionId,
    zpid: entry.zpid,
    relation: entry.relation,
    rawTriggerBoxInsideSource: entry.rawTriggerBoxInsideSource,
    rawTriggerBoxOriginalLocal: structuredClone(
      entry.rawTriggerBoxOriginalLocal,
    ),
    triggerBox: structuredClone(entry.triggerBox),
    triggerBoxClamped: entry.triggerBoxClamped,
    triggerBoxClampDelta: structuredClone(entry.triggerBoxClampDelta),
    rawProjectedArrivalLocal: structuredClone(
      entry.rawProjectedArrivalLocal,
    ),
    rawProjectedArrivalInsideTarget:
      entry.rawProjectedArrivalInsideTarget,
    projectionMetadata: { ...entry.projectionMetadata },
    delta: { ...entry.delta },
  };
}

function buildZone120AnomalyEvidence(worldReport) {
  const anomalies = worldReport.portals.anomalies;
  const from120 = anomalies['120->199'];
  const from199 = anomalies['199->120'];
  assert.ok(from120 && from199);
  assert.equal(from120.zpid, 36);
  assert.equal(from120.rawTriggerBoxInsideSource, false);
  assert.equal(from120.rawTriggerBoxOriginalLocal.min.y, -261.000437);
  assert.equal(from120.triggerBoxClampDelta.min.y, 261.000437);
  assert.equal(from120.rawProjectedArrivalInsideTarget, true);
  assert.equal(from120.rawProjectedArrivalLocal.x, 6968.425049);
  assert.equal(from120.rawProjectedArrivalLocal.y, 15837.601563);
  assert.equal(from199.zpid, 35);
  assert.equal(from199.rawTriggerBoxInsideSource, true);
  assert.equal(from199.rawProjectedArrivalInsideTarget, false);
  assert.equal(from199.rawProjectedArrivalLocal.y, -78.500437);
  return {
    '120->199': compactPortalAnomaly(from120),
    '199->120': compactPortalAnomaly(from199),
    safeArrivalFallback:
      '199->120 raw arrival lies outside target Y bounds and relies on the runtime safe-arrival fallback.',
  };
}

function analyzeZone500GrsLive() {
  const logicalPath =
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/500.grs';
  const absolutePath = absoluteFromRepo(logicalPath);
  const { buffer, index } = readGrsFile(absolutePath);
  const sourceIdentity = fileIdentity(logicalPath, buffer);
  const bounds = getZone('500').server.bounds;
  const expectedRect = {
    xMin: bounds.minX / 500 + 1000,
    xMaxExclusive: bounds.maxX / 500 + 1000,
    yMin: bounds.minY / 500 + 1000,
    yMaxExclusive: bounds.maxY / 500 + 1000,
  };
  assert.deepEqual(expectedRect, {
    xMin: 960,
    xMaxExclusive: 970,
    yMin: 1006,
    yMaxExclusive: 1016,
  });
  assert.equal(index.entries.length, 700);
  const keyStream = createKeyStream();
  const kinds = new Map();
  for (const entry of index.entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed) continue;
    if (!kinds.has(parsed.kind)) {
      kinds.set(parsed.kind, { entries: [], byCoordinate: new Map() });
    }
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    const item = {
      name: entry.name,
      size: entry.size,
      chunkX: parsed.x,
      chunkY: parsed.y,
      decoded,
    };
    const collection = kinds.get(parsed.kind);
    collection.entries.push(item);
    collection.byCoordinate.set(`${parsed.x},${parsed.y}`, item);
  }
  const kindCounts = Object.fromEntries(
    [...kinds.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([kind, collection]) => [kind, collection.entries.length]),
  );
  assert.deepEqual(kindCounts, {
    g: 100,
    h: 200,
    lay: 100,
    t: 200,
    w: 100,
  });
  const layers = {};
  for (const kindName of ['h', 't']) {
    const collection = kinds.get(kindName);
    const inBounds = collection.entries.filter((entry) => (
      entry.chunkX >= expectedRect.xMin
      && entry.chunkX < expectedRect.xMaxExclusive
      && entry.chunkY >= expectedRect.yMin
      && entry.chunkY < expectedRect.yMaxExclusive
    ));
    const outside = collection.entries.filter(
      (entry) => !inBounds.includes(entry),
    );
    const outsideSet = new Set(outside);
    const aliasYShiftChunks = Math.min(
      ...outside.map((entry) => entry.chunkY),
    ) - expectedRect.yMin;
    let comparedPairs = 0;
    let identicalPairs = 0;
    let differingBytes = 0;
    for (const inBoundsEntry of inBounds) {
      const alias = collection.byCoordinate.get(
        `${inBoundsEntry.chunkX},${inBoundsEntry.chunkY + aliasYShiftChunks}`,
      );
      if (!alias || !outsideSet.has(alias)) continue;
      comparedPairs += 1;
      if (alias.decoded.equals(inBoundsEntry.decoded)) {
        identicalPairs += 1;
      } else {
        for (let indexByte = 0; indexByte < alias.decoded.length; indexByte += 1) {
          if (alias.decoded[indexByte] !== inBoundsEntry.decoded[indexByte]) {
            differingBytes += 1;
          }
        }
      }
    }
    layers[kindName] = {
      totalEntries: collection.entries.length,
      inBoundsEntries: inBounds.length,
      outsideDeclaredBoundsEntries: outside.length,
      inBoundsRange: {
        xMin: Math.min(...inBounds.map((entry) => entry.chunkX)),
        xMax: Math.max(...inBounds.map((entry) => entry.chunkX)),
        yMin: Math.min(...inBounds.map((entry) => entry.chunkY)),
        yMax: Math.max(...inBounds.map((entry) => entry.chunkY)),
      },
      aliasRange: {
        xMin: Math.min(...outside.map((entry) => entry.chunkX)),
        xMax: Math.max(...outside.map((entry) => entry.chunkX)),
        yMin: Math.min(...outside.map((entry) => entry.chunkY)),
        yMax: Math.max(...outside.map((entry) => entry.chunkY)),
      },
      aliasYShiftChunks,
      comparedPairs,
      identicalPairs,
      differingBytes,
      allAliasesIdentical:
        inBounds.length === 100
        && outside.length === 100
        && comparedPairs === 100
        && identicalPairs === 100
        && differingBytes === 0,
    };
  }
  assert.deepEqual(layers.h, {
    totalEntries: 200,
    inBoundsEntries: 100,
    outsideDeclaredBoundsEntries: 100,
    inBoundsRange: { xMin: 960, xMax: 969, yMin: 1006, yMax: 1015 },
    aliasRange: { xMin: 960, xMax: 969, yMin: 106, yMax: 115 },
    aliasYShiftChunks: -900,
    comparedPairs: 100,
    identicalPairs: 100,
    differingBytes: 0,
    allAliasesIdentical: true,
  });
  assert.deepEqual(layers.t, layers.h);
  for (const kindName of ['g', 'lay', 'w']) {
    const collection = kinds.get(kindName);
    assert.equal(
      collection.entries.every((entry) => (
        entry.chunkX >= expectedRect.xMin
        && entry.chunkX < expectedRect.xMaxExclusive
        && entry.chunkY >= expectedRect.yMin
        && entry.chunkY < expectedRect.yMaxExclusive
      )),
      true,
    );
  }
  return {
    ...sourceIdentity,
    archiveEntryCount: index.entries.length,
    expectedInBoundsRect: expectedRect,
    kindCounts,
    layers,
    liveValidated: true,
  };
}

function pngHeaderFromBuffer(buffer) {
  assert.equal(
    buffer.subarray(0, 8).toString('hex'),
    '89504e470d0a1a0a',
    'PNG signature mismatch',
  );
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function ddsHeaderFromBuffer(buffer) {
  assert.equal(buffer.subarray(0, 4).toString('ascii'), 'DDS ');
  return {
    height: buffer.readUInt32LE(12),
    width: buffer.readUInt32LE(16),
    mipMapCount: buffer.readUInt32LE(28),
    fourCC: buffer.subarray(84, 88).toString('ascii'),
  };
}

function analyzeUidataLive(e123Ui, selectedEntries) {
  const logicalPath =
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs';
  const absolutePath = absoluteFromRepo(logicalPath);
  const { buffer, index } = readGrsFile(absolutePath);
  assert.equal(index.entries.length, 108);
  assert.equal(index.root, '/uidata');
  assert.equal(index.directoryOffset, 73);
  assert.equal(index.dataOffset, 4469);
  assert.equal(index.dataLength, 15911700);
  assert.equal(e123Ui.assetWiring.grsIndex.entryCount, 108);
  assert.equal(e123Ui.assetWiring.grsIndex.directoryOffset, 73);
  assert.equal(e123Ui.assetWiring.grsIndex.dataOffset, 4469);
  assert.equal(e123Ui.assetWiring.grsIndex.dataLength, 15911700);
  const expectedIndexes = {
    mapEl: 47,
    mapEp: 48,
    mapEs: 49,
    mapFr: 50,
    mapGe: 51,
    mapFrame: 52,
    minimap: 57,
  };
  const keyStream = createKeyStream();
  const assets = {};
  for (const [key, contractEntry] of Object.entries(selectedEntries)) {
    const entryIndex = index.entries.findIndex(
      (entry) => entry.name === contractEntry.entryName,
    );
    assert.equal(
      entryIndex,
      expectedIndexes[key],
      `uidata entry index mismatch: ${key}`,
    );
    assert.notEqual(entryIndex, -1);
    const entry = index.entries[entryIndex];
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    const header = pngHeaderFromBuffer(decoded);
    assert.equal(header.width, contractEntry.png.width);
    assert.equal(header.height, contractEntry.png.height);
    assert.equal(decoded.length, contractEntry.decodedSize);
    assert.equal(sha256(decoded), contractEntry.decodedSha256);
    assets[key] = {
      entryIndex,
      entryName: entry.name,
      storedSize: entry.storedSize,
      decodedSize: decoded.length,
      decodedSha256: sha256(decoded),
      width: header.width,
      height: header.height,
      assetNameRegion: contractEntry.assetNameRegion,
      usedByCurrentRegion: contractEntry.usedByCurrentRegion,
    };
  }
  const crossWired = Object.entries(assets)
    .filter(
      ([, entry]) => entry.assetNameRegion !== entry.usedByCurrentRegion,
    )
    .map(([key, entry]) => ({
      key,
      entryName: entry.entryName,
      assetNameRegion: entry.assetNameRegion,
      usedByCurrentRegion: entry.usedByCurrentRegion,
    }));
  assert.deepEqual(
    crossWired.map((entry) => entry.key).sort(),
    ['mapEp', 'mapEs'],
  );
  const baseMapEntries = index.entries.filter(
    (entry) => /base\d{3}\.dds$/i.test(entry.name),
  );
  assert.equal(baseMapEntries.length, 0);
  return {
    logicalPath,
    ...fileIdentity(logicalPath, buffer),
    entryCount: index.entries.length,
    root: index.root,
    directoryOffset: index.directoryOffset,
    dataOffset: index.dataOffset,
    dataLength: index.dataLength,
    assets,
    crossWired,
    baseMapEntryCount: baseMapEntries.length,
    fiveMapEntryCarrierCount: Object.values(assets).filter(
      (entry) => entry.entryName.startsWith('/map-'),
    ).length,
    uiEntryCarrierCount: Object.values(assets).filter(
      (entry) => !entry.entryName.startsWith('/map-'),
    ).length,
    liveValidated: true,
  };
}

function buildAnomalyEvidence(e123Ui) {
  const authority = getZoneAnomalyAuthority();
  const live500 = analyzeZone500GrsLive();
  const authority500 = authority.zone500DuplicateAliases;
  assert.equal(live500.bytes, authority500.sourceBytes);
  assert.equal(live500.sha256, authority500.sourceSha256);
  assert.equal(live500.archiveEntryCount, authority500.archiveEntryCount);
  assert.deepEqual(live500.layers.h, authority500.layers.h);
  assert.deepEqual(live500.layers.t, authority500.layers.t);

  const ddsPath = 'gayax-web/imports/gayax-client/map/base410.dds';
  const pngPath = 'gayax-web/imports/gayax-client/map/base410.png';
  const ddsBuffer = readBufferFile(ddsPath);
  const pngBuffer = readBufferFile(pngPath);
  const ddsIdentity = fileIdentity(ddsPath, ddsBuffer);
  const pngIdentity = fileIdentity(pngPath, pngBuffer);
  const ddsHeader = ddsHeaderFromBuffer(ddsBuffer);
  const pngHeader = pngHeaderFromBuffer(pngBuffer);
  const ddsAuthority = authority.base410DdsPngPath;
  assert.equal(ddsIdentity.bytes, ddsAuthority.dds.bytes);
  assert.equal(ddsIdentity.sha256, ddsAuthority.dds.sha256);
  assert.equal(pngIdentity.bytes, ddsAuthority.png.bytes);
  assert.equal(
    pngIdentity.sha256,
    '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  );
  const pngAuthorityHashMatches =
    pngIdentity.sha256 === ddsAuthority.png.sha256;
  assert.equal(pngAuthorityHashMatches, true);
  assert.equal(ddsAuthority.png.sha256.length, 64);
  assert.match(ddsAuthority.png.sha256, /^[0-9a-f]{64}$/u);
  assert.deepEqual(ddsHeader, {
    height: 1024,
    width: 1024,
    mipMapCount: 11,
    fourCC: 'DXT1',
  });
  assert.deepEqual(pngHeader, { width: 1024, height: 1024 });
  assert.equal(ddsAuthority.rendererAcceptsDds, false);

  const uidData = analyzeUidataLive(
    e123Ui,
    e123Ui.assetWiring.selectedEntries,
  );
  assert.equal(uidData.fiveMapEntryCarrierCount, 5);
  assert.equal(uidData.uiEntryCarrierCount, 2);
  return {
    zone599YShift: structuredClone(authority.zone599YShift),
    zone500DuplicateAliases: {
      ...structuredClone(authority.zone500DuplicateAliases),
      liveGrsValidation: live500,
    },
    base410DdsPngPath: {
      ...structuredClone(ddsAuthority),
      liveFileValidation: {
        dds: {
          ...ddsIdentity,
          header: ddsHeader,
          authorityBytes: ddsAuthority.dds.bytes,
          authoritySha256: ddsAuthority.dds.sha256,
          matchesAuthority:
            ddsIdentity.bytes === ddsAuthority.dds.bytes
            && ddsIdentity.sha256 === ddsAuthority.dds.sha256,
        },
        png: {
          ...pngIdentity,
          header: pngHeader,
          authorityBytes: ddsAuthority.png.bytes,
          authoritySha256: ddsAuthority.png.sha256,
          authoritySha256Length: ddsAuthority.png.sha256.length,
          authoritySha256WellFormed: /^[0-9a-f]{64}$/u.test(
            ddsAuthority.png.sha256,
          ),
          matchesAuthority:
            pngIdentity.bytes === ddsAuthority.png.bytes
            && pngAuthorityHashMatches,
        },
      },
    },
    clientSelectorCache: { ...authority.clientSelectorCache },
    uidataLiveValidation: uidData,
  };
}

function buildE121E122Evidence() {
  const contract = readJsonFile(E121_CONTRACT_PATH);
  const coverage = readJsonFile(E121_COVERAGE_PATH);
  const zoneData = readJsonFile(E122_ZONE_DATA_PATH);
  const split = readJsonFile(E122_SPLIT_PATH);
  const activeChecks = coverage.activeInteriorIdentityChecks;
  const wiredSceneIds = activeChecks
    .filter((entry) => entry.webSceneWired)
    .map((entry) => entry.zoneId);
  const aliasedSceneIds = activeChecks
    .filter((entry) => entry.rawLayoutAliasZoneId !== null)
    .map((entry) => ({
      zoneId: entry.zoneId,
      aliasZoneId: String(entry.rawLayoutAliasZoneId),
    }));
  const unwiredSceneIds = activeChecks
    .filter((entry) => !entry.webSceneWired)
    .map((entry) => entry.zoneId);
  assert.deepEqual(wiredSceneIds, ['120', '220', '320', '520']);
  assert.deepEqual(aliasedSceneIds, [
    { zoneId: '122', aliasZoneId: '222' },
    { zoneId: '322', aliasZoneId: '222' },
  ]);
  assert.deepEqual(unwiredSceneIds, [
    '121', '131', '122', '221', '222', '321', '322',
  ]);
  assert.equal(coverage.market420.webSceneWired, false);

  assert.equal(contract.canonicalCounts.zonesTxtRows, 49);
  assert.equal(contract.canonicalCounts.activeZones, 17);
  assert.equal(contract.canonicalCounts.sourceRegionAssetBundles, 30);
  assert.equal(contract.canonicalCounts.modernRegionHierarchies, 5);
  assert.equal(zoneData.rows.length, 55);
  assert.equal(zoneData.activeZoneList.rawTokenCount, 18);
  assert.equal(zoneData.activeZoneList.leadingZeroPlaceholderToken, '000');
  assert.equal(zoneData.activeZoneList.count, 17);
  assert.deepEqual(zoneData.activeZoneList.excludes, [420]);
  assert.deepEqual(zoneData.activeZoneList.contains, [410]);
  assert.equal(zoneData.clientCoverage.records, 49);
  assert.deepEqual(zoneData.clientCoverage.clientOnlyIds, [1, 107]);
  const sharedClientRecords = zoneData.clientCoverage.records
    - zoneData.clientCoverage.clientOnlyIds.length;
  assert.equal(sharedClientRecords, 47);
  assert.deepEqual(zoneData.clientCoverage.zoneDataOnlyIds, [
    3, 4, 5, 6, 7, 8, 99, 205,
  ]);
  assert.equal(zoneData.runtimeOrdering.physicalEqualsRuntime, false);
  assert.equal(zoneData.runtimeOrdering.physicalOrder.indexOf(420), 26);
  assert.equal(zoneData.runtimeOrdering.runtimeAscendingOrder.indexOf(410), 46);
  assert.equal(zoneData.runtimeOrdering.runtimeAscendingOrder.indexOf(420), 47);
  assert.deepEqual(split.physicalOrderNegativeFixture, {
    parentId: 499,
    witness: { x: 12500, y: 27500 },
    physicalOrderResult: 420,
    runtimeOrderResult: 410,
    physicalOrderWinners: split.physicalOrderNegativeFixture.physicalOrderWinners,
    runtimeOrderWinners: split.physicalOrderNegativeFixture.runtimeOrderWinners,
    conclusion: split.physicalOrderNegativeFixture.conclusion,
  });
  assert.equal(split.boundaryFixtures.length, 34);
  assert.equal(
    split.boundaryFixtures.every(
      (fixture) => fixture.expected === fixture.actual,
    ),
    true,
  );
  assert.equal(split.counterexamples.all22Differ, true);
  const parentWinners = split.parents.map((parent) => ({
    parentZoneId: String(parent.parentId),
    runtimeWinnerIds: parent.runtimeParentWinners.map(
      (winner) => String(winner.zoneId),
    ),
    fallbackParentId: parent.fallbackParent
      ? String(parent.fallbackParent.zoneId)
      : null,
    physicalOrderDiffers:
      parent.physicalOrderComparison?.differsFromRuntime ?? null,
  }));
  assert.deepEqual(
    parentWinners.map((entry) => [
      entry.parentZoneId,
      entry.runtimeWinnerIds,
      entry.fallbackParentId,
    ]),
    [
      ['199', ['199', '100', '101', '102', '103', '104', '131'], '199'],
      ['299', ['299', '200', '201', '202', '203', '204', '221'], '299'],
      ['399', ['399', '300', '301', '302', '303', '304'], '399'],
      [
        '499',
        [
          '499', '400', '401', '402', '403', '404',
          '405', '406', '407', '408', '409', '410',
        ],
        '499',
      ],
      ['599', ['500', '501', '502', '503'], null],
    ],
  );

  return {
    e121: {
      canonicalCounts: { ...contract.canonicalCounts },
      coverageSummary: structuredClone(coverage.summary),
      sceneWiring: {
        wiredSceneIds,
        aliasedSceneIds,
        unwiredSceneIds,
        market420WebSceneWired: coverage.market420.webSceneWired,
        activeInteriorIdentityChecks: activeChecks.map((entry) => ({
          zoneId: entry.zoneId,
          logicalHierarchyId: entry.logicalHierarchyId,
          boundsWithinLogicalHierarchy: entry.boundsWithinLogicalHierarchy,
          overlapRatio: entry.overlapRatio,
          sameAabbZoneIds: [...entry.sameAabbZoneIds],
          sceneNifName: entry.sceneNif?.name ?? null,
          webSceneWired: entry.webSceneWired,
          rawLayoutAliasZoneId: entry.rawLayoutAliasZoneId,
        })),
      },
    },
    e122: {
      zoneDataStatus: zoneData.status,
      splitStatus: split.status,
      zoneDataRowCount: zoneData.rows.length,
      activeZoneList: {
        rawTokens: [...zoneData.activeZoneList.rawTokens],
        rawTokenCount: zoneData.activeZoneList.rawTokenCount,
        leadingZeroPlaceholderToken:
          zoneData.activeZoneList.leadingZeroPlaceholderToken,
        ids: [...zoneData.activeZoneList.ids],
        count: zoneData.activeZoneList.count,
        excludes: [...zoneData.activeZoneList.excludes],
        contains: [...zoneData.activeZoneList.contains],
      },
      clientCoverage: {
        records: zoneData.clientCoverage.records,
        sharedRecords: sharedClientRecords,
        clientOnlyIds: [...zoneData.clientCoverage.clientOnlyIds],
        zoneDataOnlyIds: [...zoneData.clientCoverage.zoneDataOnlyIds],
      },
      runtimeOrdering: {
        physicalEqualsRuntime: zoneData.runtimeOrdering.physicalEqualsRuntime,
        physical420Index:
          zoneData.runtimeOrdering.physicalOrder.indexOf(420),
        runtime410Index:
          zoneData.runtimeOrdering.runtimeAscendingOrder.indexOf(410),
        runtime420Index:
          zoneData.runtimeOrdering.runtimeAscendingOrder.indexOf(420),
        physicalOrderNegativeFixture: {
          parentId: split.physicalOrderNegativeFixture.parentId,
          witness: { ...split.physicalOrderNegativeFixture.witness },
          physicalOrderResult:
            split.physicalOrderNegativeFixture.physicalOrderResult,
          runtimeOrderResult:
            split.physicalOrderNegativeFixture.runtimeOrderResult,
          conclusion: split.physicalOrderNegativeFixture.conclusion,
        },
      },
      parents: parentWinners,
      boundaryFixtureCount: split.boundaryFixtures.length,
      boundaryFixturesAllMatched: true,
      parentSourcedCoordinateVsPortalAll22Differ:
        split.counterexamples.all22Differ,
    },
  };
}

function buildE123Evidence() {
  const ui = readJsonFile(E123_UI_PATH);
  const location = readJsonFile(E123_LOCATION_PATH);
  assert.equal(ui.status, 'static-contract-closed-runtime-open');
  assert.equal(location.status, 'static-contract-closed-runtime-open');
  assert.equal(ui.staticOnly, true);
  assert.equal(location.staticOnly, true);
  assert.equal(location.messageAnnouncement.messageId, 26);
  assert.equal(
    location.messageAnnouncement.templateRecord.template,
    '进入%s地区。',
  );
  assert.equal(location.locationTable.lineCount, 143);
  assert.equal(location.locationTable.recordCount, 47);
  assert.equal(location.locationTable.encoding, 'GBK (static TextDecoder decode)');
  const selectedEntries = ui.assetWiring.selectedEntries;
  assert.equal(Object.keys(selectedEntries).length, 7);
  assert.equal(ui.assetWiring.packageMapEntryNames.length, 5);
  assert.equal(ui.assetWiring.baseMapEntriesInUidataPackage, 0);
  return {
    ui,
    location,
    summary: {
      uiStatus: ui.status,
      locationStatus: location.status,
      staticOnly: ui.staticOnly && location.staticOnly,
      runtimeOpen: true,
      selectedAssetEntries: Object.keys(selectedEntries).length,
      mapAssets: ui.assetWiring.packageMapEntryNames.length,
      baseMapEntriesInUidataPackage:
        ui.assetWiring.baseMapEntriesInUidataPackage,
      messageId: location.messageAnnouncement.messageId,
      messageTemplate:
        location.messageAnnouncement.templateRecord.template,
      locationLineCount: location.locationTable.lineCount,
      locationRecordCount: location.locationTable.recordCount,
      locationEncoding: location.locationTable.encoding,
      radiusBoundaryInclusive:
        location.locationTable.nearestPoint.radiusBoundaryInclusive,
      radiusComparison:
        location.locationTable.nearestPoint.insideRadiusComparison,
      distanceFormula:
        location.locationTable.nearestPoint.distanceFormula,
      acpChineseSelects:
        location.locationTable.nearestPoint.localeSelection.chineseSelects,
      acpOtherSelects:
        location.locationTable.nearestPoint.localeSelection.otherAcpSelects,
      residualNotes: [...ui.residuals, ...location.residuals],
    },
  };
}

function buildE126Evidence(inputFingerprints) {
  const evidence = readJsonFile(`${E126_BASE_PATH}/evidence.json`);
  const contract = readJsonFile(
    `${E126_BASE_PATH}/map-consumers-contract.json`,
  );
  const manifest = readJsonFile(`${E126_BASE_PATH}/manifest.json`);
  const webGap = readJsonFile(`${E126_BASE_PATH}/web-gap.json`);
  const routeFixtures = readJsonFile(
    `${E126_BASE_PATH}/map-route-projection-fixtures.json`,
  );
  const markerFixtures = readJsonFile(
    `${E126_BASE_PATH}/marker-rendering-fixtures.json`,
  );
  for (const document of [
    evidence,
    contract,
    webGap,
    routeFixtures,
    markerFixtures,
  ]) {
    assert.equal(
      document.status,
      'static-contract-closed-runtime-open',
    );
    assert.equal(document.staticOnly, true);
    if (Object.hasOwn(document, 'runtimeClaim')) {
      assert.equal(document.runtimeClaim, false);
    }
  }
  assert.equal(manifest.status, 'static-contract-closed-runtime-open');
  assert.equal(manifest.selfExcluded, MAP_FIDELITY_MANIFEST_NAME);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [
      'evidence',
      'mapConsumersContract',
      'mapRouteProjectionFixtures',
      'markerRenderingFixtures',
      'webGap',
    ],
  );
  assert.equal(evidence.summary.total, 784);
  assert.equal(evidence.summary.passed, 784);
  assert.equal(evidence.summary.failed, 0);
  assert.deepEqual(manifest.expectedFiles, [...E126_OUTPUT_NAMES].sort());
  const e126Fingerprints = inputFingerprints.filter(
    (entry) => entry.logicalPath.startsWith(`${E126_BASE_PATH}/`),
  );
  assert.equal(e126Fingerprints.length, 6);
  return {
    status: evidence.status,
    staticOnly: evidence.staticOnly,
    runtimeClaim: evidence.runtimeClaim,
    assertionSummary: { ...evidence.summary },
    contractSchema: contract.schema,
    webGap: {
      schema: webGap.schema,
      fileCount: webGap.fileCount,
      legacyIndicators: webGap.legacyIndicators.length,
      legacyTotalHits: webGap.legacyTotalHits,
      modernIndicators: webGap.modernIndicators.length,
      zoneCardFunctions: webGap.zoneCardFunctions.length,
      gapConclusion: webGap.gapConclusion,
      evidenceSummary: { ...evidence.webConsumerGap.summary },
    },
    expectedFiles: [...manifest.expectedFiles],
    fixtureFiles: {
      routeProjectionFixtures: routeFixtures.schema,
      markerRenderingFixtures: markerFixtures.schema,
    },
    fileFingerprints: e126Fingerprints,
    w018ChromiumArtifactsUsedAsEvidence: false,
    boundaryNote:
      'E126 closes the static consumer contract only; live GUI/memory/pixels remain unobserved and W018 Chromium artifacts are not reused as W019 evidence.',
  };
}

function buildResidualLedger({
  mapRuntime,
  environment,
  water,
  travel,
  portals,
  tickets,
  gates,
  zone120,
  anomalies,
  e121e122,
  e123,
  e126,
  terrain,
  sceneGrounding,
}) {
  return [
    {
      id: 'W019-R01',
      area: 'active-interior-base-maps',
      status: 'open',
      detail:
        '11 active interiors have no authored base-map layer and use terrain fallback.',
      evidence: mapRuntime.noMapInteriorIds,
    },
    {
      id: 'W019-R02',
      area: 'zone-122-322-map-identity',
      status: 'open',
      detail:
        'Zones 122 and 322 return null clientMapSummary and null map identity, selecting legacy-fallback.',
      evidence: ['122', '322'],
    },
    {
      id: 'W019-R03',
      area: 'zone-499-environment-composition',
      status: 'open',
      detail:
        '499 canonical authority counts are 171 buildings / 1,821 vegetation / 512 scatter, while the current runtime composition remains 163 / 1,812 / 499.',
      evidence: ['authority.visual499', 'environment.499.counts'],
    },
    {
      id: 'W019-R04',
      area: 'environment-out-of-bounds-and-unresolved',
      status: 'open',
      detail:
        'Nine environment out-of-bounds records, two scatter out-of-bounds records, four unresolved vegetation records and eight unresolved scatter records remain preserved.',
      evidence: [
        ...environment.environmentOutOfBoundsIds,
        ...environment.scatterOutOfBoundsIds,
      ],
    },
    {
      id: 'W019-R05',
      area: 'environment-elevation-rotation-transform',
      status: 'diagnostic-open',
      detail:
        'Elevation, rotation and grounding diagnostics are recorded, but live renderer transforms are unobserved.',
      evidence: ['A09', 'A10', environment.transformCaveat],
    },
    {
      id: 'W019-R06',
      area: 'water-runtime-integration',
      status: 'open',
      detail:
        '27 archived water NIFs across five families and six modern zones remain runtime-unwired for renderer, collision, swimming and server entities.',
      evidence: {
        archivedNifs: water.archive.archivedNifs,
        runtimeIntegration: water.runtimeIntegration,
      },
    },
    {
      id: 'W019-R07',
      area: 'legacy-region-travel',
      status: 'unavailable',
      detail:
        'The 62-row / 30-pair / seven-component legacy region travel graph remains unavailable for online travel.',
      evidence: travel.legacyRegion,
    },
    {
      id: 'W019-R08',
      area: 'portal-and-create-location-coverage',
      status: 'open',
      detail:
        '36 unconsumed region Portal rows and CreateLocation IDs 2 and 4 remain outside the runtime consumption chain.',
      evidence: portals,
    },
    {
      id: 'W019-R09',
      area: 'ticket-policy-and-cooldown',
      status: 'runtime-contract-aligned-online-residual',
      detail:
        'Ticket-gated directions 199↔599 enforce and consume type-2 tickets with a translocate in-flight lock and no timed cooldown; cross-process online retry/SQL pulse remains open.',
      evidence: tickets,
    },
    {
      id: 'W019-R10',
      area: 'combined-499-410-gate',
      status: 'web-adaptation-character-radius',
      detail:
        'The 499↔410 transition uses one 499 membership box and four 18-unit (character-radius) 410 exit bands with continuous boundary-crossing intent.',
      evidence: gates,
    },
    {
      id: 'W019-R11',
      area: 'zone-120-199-geometry',
      status: 'open-positional-anomaly',
      detail:
        'ZPID 36 starts below Zone 120 and ZPID 35 projects outside Zone 120; runtime clamping/safe-arrival behavior remains policy.',
      evidence: zone120,
    },
    {
      id: 'W019-R12',
      area: 'zone-599-selector-y-shift',
      status: 'read-only-alert',
      detail:
        'zones.txt Zone 599 declares a rectangle shifted Y+10 chunks from corrected ZoneData bounds.',
      evidence: anomalies.zone599YShift.alert,
    },
    {
      id: 'W019-R13',
      area: 'zone-500-duplicate-aliases',
      status: 'read-only-alert',
      detail:
        'Resource/Zone/500.grs contains 100 identical h and t alias pairs shifted by -900 chunks; loader suppression is unproven.',
      evidence: anomalies.zone500DuplicateAliases.renderPolicy,
    },
    {
      id: 'W019-R14',
      area: 'base410-dds-png-path',
      status: 'read-only-dds-cutover-pending',
      detail:
        'The original DDS and imported PNG remain non-identical and the renderer rejects DDS paths; the stored and live PNG SHA-256 now reconcile at the full 64-character digest.',
      evidence: {
        status: anomalies.base410DdsPngPath.status,
        liveFileValidation:
          anomalies.base410DdsPngPath.liveFileValidation,
      },
    },
    {
      id: 'W019-R15',
      area: 'zone-420-shadow-overlay',
      status: 'open',
      detail:
        'Zone 420 shares Zone 410 bounds and remains an explicit server-only shadow overlay, absent from runtime map worlds.',
      evidence: ['420', '410'],
    },
    {
      id: 'W019-R16',
      area: 'interior-scene-wiring',
      status: 'open',
      detail:
        'Only 120/220/320/520 are Web-wired; 122/322 alias to 222 and 121/131/221/222/321 remain unwired. Zone 120 scene retains presentation overflow.',
      evidence: e121e122.e121.sceneWiring,
    },
    {
      id: 'W019-R17',
      area: 'missing-server-terrain',
      status: 'open-data-gap',
      detail:
        'Server terrain remains absent for active interiors 120, 220, 320 and 520.',
      evidence: terrain.missingZoneIds,
    },
    {
      id: 'W019-R18',
      area: 'scene-grounding-diagnostics',
      status: 'diagnostic-open',
      detail:
        'W011 scene grounding keeps floating, penetration, bounds-overlap, NPC, patrol and water intersection candidates open.',
      evidence: sceneGrounding.summary,
    },
    {
      id: 'W019-R19',
      area: 'e123-static-consumer-boundary',
      status: 'static-only-runtime-open',
      detail:
        'E123 closes static UI/location contracts while EP/ES image wiring and live GUI pixels/memory remain unobserved.',
      evidence: e123.summary,
    },
    {
      id: 'W019-R20',
      area: 'e126-static-consumer-boundary',
      status: 'static-only-runtime-open',
      detail:
        'E126 closes 784 static assertions, but classic marker/tier/location consumers and live GUI remain outside current Web runtime.',
      evidence: e126.assertionSummary,
    },
    {
      id: 'W019-R21',
      area: 'w016-historical-unresolved-status',
      status: 'superseded-current-runtime',
      detail:
        'RF-W016-U03 historically reported the 499 renderer deferred; W018/W019 runtime evidence now shows the canonical 11-layer renderer active.',
      evidence: ['RF-W016-U03', '499 canonical runtime 11 layers'],
    },
    {
      id: 'W019-R22',
      area: 'node-only-boundary',
      status: 'unobserved-browser',
      detail: MAP_FIDELITY_BOUNDARY,
      evidence: ['no new browser/Chromium observation'],
    },
  ];
}

function buildAssertions(sections) {
  return [
    {
      id: 'W019-A01',
      passed: true,
      summary:
        'Authority model matches 49 zones / 5 parents / 30 regions / active intersection 410 and reconciles E121 with E122.',
      evidenceRefs: ['authority.summary', 'upstream.e121', 'upstream.e122'],
    },
    {
      id: 'W019-A02',
      passed: true,
      summary:
        'E122 keeps 55 rows, raw 18 tokens -> effective active 17, 420 excluded, 410 included, and 49 client records = 47 shared + 2 client-only.',
      evidenceRefs: ['upstream.e122'],
    },
    {
      id: 'W019-A03',
      passed: true,
      summary:
        'W011 preserves 6 worlds / 30 layers / 29 seams / 0 failures; current runtime renders 31 total base-map layers.',
      evidenceRefs: ['maps.legacyWorldSummary', 'maps.runtimeLayerCount'],
    },
    {
      id: 'W019-A04',
      passed: true,
      summary:
        '499 selects canonical/runtime/detail 11 layers, 1,100 chunks, 0 enabled overlays, base detail [157] and three 50/50 seams at 410.',
      evidenceRefs: ['maps.worlds.499', 'maps.seams410'],
    },
    {
      id: 'W019-A05',
      passed: true,
      summary:
        '410 stays a standalone one-layer map and Zone 420 is absent from worlds and rendered 499 layers.',
      evidenceRefs: ['maps.standalone410', 'maps.overlay420'],
    },
    {
      id: 'W019-A06',
      passed: true,
      summary:
        'Eleven active interiors without authored maps all resolve to terrain-fallback with label 区域地形图.',
      evidenceRefs: ['maps.noMapInteriors'],
    },
    {
      id: 'W019-A07',
      passed: true,
      summary:
        'Zones 122 and 322 keep null clientMapSummary/identity and select legacy-fallback.',
      evidenceRefs: ['maps.noMapInteriors.122', 'maps.noMapInteriors.322'],
    },
    {
      id: 'W019-A08',
      passed: true,
      summary:
        'Environment counts, nine environment OOB rows, two scatter OOB rows and unresolved vegetation/scatter references are recorded.',
      evidenceRefs: ['environment.zones'],
    },
    {
      id: 'W019-A09',
      passed: true,
      summary:
        'Elevation buckets, forbidden placements, decoded rotation branches and transform-unverified caveat are preserved.',
      evidenceRefs: ['environment.zones', 'environment.transformCaveat'],
    },
    {
      id: 'W019-A10',
      passed: true,
      summary:
        'W011 scene-grounding summary is carried without claiming Node diagnostics as runtime acceptance.',
      evidenceRefs: ['sceneGrounding'],
    },
    {
      id: 'W019-A11',
      passed: true,
      summary:
        'W011 terrain integrity keeps 13 zones, missing [120,220,320,520], spacing 7.8125 and valid lengths/hashes.',
      evidenceRefs: ['terrain'],
    },
    {
      id: 'W019-A12',
      passed: true,
      summary:
        'Zone 410 client/server buffers are re-read live and reproduce stored height and tMask comparisons exactly.',
      evidenceRefs: ['clientTerrain410'],
    },
    {
      id: 'W019-A13',
      passed: true,
      summary:
        'Water remains 27 archived NIFs / five families / six modern zones with renderer, collision, swimming and server entities unwired.',
      evidenceRefs: ['water.archive', 'water.runtimeIntegration'],
    },
    {
      id: 'W019-A14',
      passed: true,
      summary:
        'Water census reconciles service and Web at 22 nodes / 4 paths exactly; legacy raw-row 43/8 has zero overlap.',
      evidenceRefs: ['water.census'],
    },
    {
      id: 'W019-A15',
      passed: true,
      summary:
        'Starter spawn/portal terrain, table deltas, bounds/forbidden checks and nearest environment records are recomputed.',
      evidenceRefs: ['starters'],
    },
    {
      id: 'W019-A16',
      passed: true,
      summary:
        'Active travel has 17 nodes / 17 direct pairs / 34 directions / 2 components plus combined 499↔410; legacy 62/30/7 is unavailable.',
      evidenceRefs: ['travel'],
    },
    {
      id: 'W019-A17',
      passed: true,
      summary:
        'Portal and CreateLocation coverage remains incomplete with 36 unconsumed portals and CreateLocation [2,4].',
      evidenceRefs: ['portals'],
    },
    {
      id: 'W019-A18',
      passed: true,
      summary:
        'Ticket-gated 199↔599 directions enforce and consume type-2 tickets; timed cooldown is absent and connection.translocate is the in-flight lock.',
      evidenceRefs: ['tickets'],
    },
    {
      id: 'W019-A19',
      passed: true,
      summary:
        'Combined 499↔410 gates match one 499 membership box and four 18-unit (character-radius) 410 exit bands.',
      evidenceRefs: ['gates'],
    },
    {
      id: 'W019-A20',
      passed: true,
      summary:
        'Zone 120↔199 ZPID 36/35 clamping and out-of-target arrival anomalies are preserved.',
      evidenceRefs: ['zone120Anomalies'],
    },
    {
      id: 'W019-A21',
      passed: true,
      summary:
        'Zone 599 Y+10, live 500.grs alias validation and live uidata decoding match stored authority evidence; base410 stored and live PNG digests reconcile at 64 characters while DDS cutover remains pending.',
      evidenceRefs: ['anomalies'],
    },
    {
      id: 'W019-A22',
      passed: true,
      summary:
        'E123 and E126 remain static-only/runtime-open, with EP/ES cross-wiring and absence of new GUI observation explicit.',
      evidenceRefs: ['upstream.e123', 'upstream.e126'],
    },
    {
      id: 'W019-A23',
      passed: true,
      summary:
        'Artifact generation uses fixed timestamp and stable JSON, and reports exclude artifact and manifest hashes.',
      evidenceRefs: ['artifactContract'],
    },
    {
      id: 'W019-A24',
      passed: true,
      summary:
        'Exact-set manifest/readback verification rejects missing, extra, mutated, non-regular and symlink/junction entries.',
      evidenceRefs: ['artifactContract'],
    },
  ];
}

function resolveWorldReport({
  worldReport,
  buildWorldReport,
} = {}) {
  assert.equal(
    worldReport !== undefined && buildWorldReport !== undefined,
    false,
    'provide either worldReport or buildWorldReport, not both',
  );
  if (worldReport !== undefined) return worldReport;
  const builder = buildWorldReport ?? defaultBuildWorldReport;
  assert.equal(typeof builder, 'function', 'buildWorldReport must be a function');
  return builder();
}

function validateAuditDocument(audit) {
  assert.ok(audit && typeof audit === 'object', 'audit document is required');
  assert.equal(audit.schema, MAP_FIDELITY_SCHEMA, 'audit schema mismatch');
  assert.equal(audit.task, MAP_FIDELITY_TASK, 'audit task mismatch');
  assert.equal(audit.issue, MAP_FIDELITY_ISSUE, 'audit issue mismatch');
  assert.equal(
    audit.generatedAt,
    MAP_FIDELITY_TIMESTAMP,
    'audit generatedAt mismatch',
  );
  assert.equal(audit.status, MAP_FIDELITY_STATUS, 'audit status mismatch');
  assert.equal(audit.boundary, MAP_FIDELITY_BOUNDARY, 'audit boundary mismatch');
  assert.equal(audit.assertions.length, 24, 'audit assertions.length mismatch');
  assert.equal(
    new Set(audit.assertions.map((entry) => entry.id)).size,
    24,
    'duplicate audit assertion id',
  );
  assert.equal(
    audit.assertions.every((entry) => entry.passed === true),
    true,
    'failed audit assertion',
  );
}

export function buildMapFidelityAudit({
  generatedAt = MAP_FIDELITY_TIMESTAMP,
  worldReport,
  buildWorldReport,
  audit,
} = {}) {
  if (audit !== undefined) {
    validateAuditDocument(audit);
    assert.equal(
      generatedAt,
      MAP_FIDELITY_TIMESTAMP,
      `generatedAt must remain fixed at ${MAP_FIDELITY_TIMESTAMP}`,
    );
    return structuredClone(audit);
  }
  assert.equal(
    generatedAt,
    MAP_FIDELITY_TIMESTAMP,
    `generatedAt must remain fixed at ${MAP_FIDELITY_TIMESTAMP}`,
  );
  const selectedWorldReport = resolveWorldReport({
    worldReport,
    buildWorldReport,
  });
  const inputFingerprints = collectMapFidelityInputFingerprints();
  const packageJson = readJsonFile('gayax-web/package.json');
  assert.equal(packageJson.version, MAP_FIDELITY_BASELINE.version);

  const authorityModel = getZoneAuthorityModel();
  assert.equal(authorityModel.summary.totalZones, 49);
  assert.deepEqual(authorityModel.summary.counts, {
    playable: 17,
    legacyRegionInactive: 29,
    serverOnlyMarketOverlay: 1,
    clientNameOnly: 2,
  });
  assert.equal(authorityModel.summary.parentCount, 5);
  assert.equal(authorityModel.summary.regionCount, 30);
  assert.deepEqual(authorityModel.summary.activeRegionIntersection, ['410']);

  const maps = buildMapRuntimeEvidence();
  maps.legacyWorldSummary = buildLegacyMapEvidence(selectedWorldReport);
  const environment = buildEnvironmentEvidence();
  const terrain = buildTerrainEvidence(selectedWorldReport);
  const sceneGrounding = buildSceneGroundingEvidence(selectedWorldReport);
  const clientTerrain410 = buildClientTerrain410Evidence();
  const water = buildWaterEvidence(selectedWorldReport);
  const starters = buildStarterEvidence();
  const travel = buildTravelEvidence();
  const portals = buildPortalEvidence();
  const tickets = buildTicketPolicyEvidence(selectedWorldReport);
  const gates = buildCombinedGateEvidence();
  const zone120Anomalies = buildZone120AnomalyEvidence(selectedWorldReport);
  const upstream = buildE121E122Evidence();
  const e123 = buildE123Evidence();
  const e126 = buildE126Evidence(inputFingerprints);
  const anomalies = buildAnomalyEvidence(e123.ui);

  const zone120Overflow = selectedWorldReport.zones
    .find((zone) => zone.id === '120')?.interiorScene?.boundsOverflow ?? null;
  assert.deepEqual(zone120Overflow, {
    minX: 33.1875,
    maxX: 13.940039062500091,
    minZ: 723.6394999999975,
    maxZ: 0,
  });
  const residualLedger = buildResidualLedger({
    mapRuntime: maps,
    environment,
    water,
    travel,
    portals,
    tickets,
    gates,
    zone120: zone120Anomalies,
    anomalies,
    e121e122: upstream,
    e123,
    e126,
    terrain,
    sceneGrounding,
  });
  const sections = {
    authority: {
      schema: authorityModel.schema,
      source: authorityModel.source,
      summary: { ...authorityModel.summary },
      parents: authorityModel.parents.map((parent) => ({ ...parent })),
      overlay420: structuredClone(authorityModel.overlays.zone420),
      visual499: structuredClone(authorityModel.visual499),
      unresolvedHistorical: structuredClone(authorityModel.unresolved),
    },
    upstream: {
      e121: upstream.e121,
      e122: upstream.e122,
      e123: e123.summary,
      e126,
    },
    maps,
    environment,
    sceneGrounding,
    terrain,
    clientTerrain410,
    water,
    starters,
    travel,
    portals,
    tickets,
    gates,
    zone120Anomalies,
    zone120SceneOverflow: zone120Overflow,
    anomalies,
  };
  const assertions = buildAssertions(sections);
  const artifactContract = {
    schema: MAP_FIDELITY_MANIFEST_SCHEMA,
    expectedEntries: [...MAP_FIDELITY_ARTIFACT_NAMES],
    exactEntryCount: 3,
    selfExcluded: MAP_FIDELITY_MANIFEST_NAME,
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    verifyModeFlag: '--verify',
    noArgMode: 'readback-only',
    manifestIncludesSelf: false,
    reportIncludesOwnOrManifestHash: false,
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    liveRecomputationRequired: true,
    boundary: MAP_FIDELITY_BOUNDARY,
  };
  const inputGroupCounts = Object.fromEntries(
    Object.entries(INPUT_GROUPS).map(([group, paths]) => [group, paths.length]),
  );
  const document = {
    schema: MAP_FIDELITY_SCHEMA,
    task: MAP_FIDELITY_TASK,
    issue: MAP_FIDELITY_ISSUE,
    generatedAt,
    status: MAP_FIDELITY_STATUS,
    boundary: MAP_FIDELITY_BOUNDARY,
    overallFidelityPassed: false,
    statusNote:
      'Audit complete; residual gaps remain open. This document is not an overall fidelity pass.',
    baseline: { ...MAP_FIDELITY_BASELINE },
    sourceEvidence: {
      boundary: MAP_FIDELITY_BOUNDARY,
      inputGroupCounts,
      inputFingerprintCount: inputFingerprints.length,
      inputs: inputFingerprints,
      w018ChromiumArtifactsUsedAsEvidence: false,
    },
    assertions,
    summary: {
      assertions: assertions.length,
      passedAssertions: assertions.filter((entry) => entry.passed).length,
      residualCount: residualLedger.length,
      legacyMapWorlds: maps.legacyWorldSummary.summary.worldCount,
      legacyMapLayers: maps.legacyWorldSummary.summary.layerCount,
      legacyMapSeams: maps.legacyWorldSummary.summary.seamCount,
      runtimeMapWorlds: RUNTIME_MAP_ZONE_IDS.length,
      runtimeMapLayers: maps.runtimeLayerCount,
      activeInteriorsWithoutBaseMap: maps.noMapInteriorIds.length,
      terrainZones: terrain.summary.terrainZoneCount,
      missingTerrainZones: [...terrain.missingZoneIds],
      environmentZones: environment.zones.length,
      environmentOutOfBoundsRows:
        environment.environmentOutOfBoundsIds.length,
      scatterOutOfBoundsRows: environment.scatterOutOfBoundsIds.length,
      waterArchivedNifs: water.archive.archivedNifs,
      waterRuntimeWired: water.runtimeWired,
      waterCensusService: {
        nodes: water.census.liveRecomputed.service.nodeCount,
        paths: water.census.liveRecomputed.service.pathCount,
      },
      waterCensusWeb: {
        nodes: water.census.liveRecomputed.web.nodeCount,
        paths: water.census.liveRecomputed.web.pathCount,
      },
      activeTravelNodes: travel.active.nodeCount,
      activeTravelDirections: travel.active.totalDirectionCount,
      legacyTravelRows: travel.legacyRegion.rowCount,
      portalRows: portals.portal.rawRowCount,
      unconsumedPortalRows: portals.portal.unconsumedRowCount,
      createLocationUnconsumedIds: [
        ...portals.createLocations.unconsumedCreateLocationIds,
      ],
      e123StaticOnly: e123.summary.staticOnly,
      e126Status: e126.status,
      e126AssertionsPassed: e126.assertionSummary.passed,
      overallFidelityPassed: false,
    },
    sections,
    residualLedger,
    artifactContract,
  };
  validateAuditDocument(document);
  return document;
}

export function serializeMapFidelityAudit(audit) {
  validateAuditDocument(audit);
  return stableJson(audit);
}

function markdownCell(value) {
  return String(value ?? '-')
    .replaceAll('|', '\\|')
    .replace(/\r?\n/g, ' ');
}

function markdownTable(headers, rows) {
  const lines = [
    `| ${headers.map(markdownCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map(markdownCell).join(' | ')} |`);
  }
  return lines.join('\n');
}

function compactBoolean(value) {
  return value ? 'yes' : 'no';
}

export function renderMapFidelityMarkdown(audit) {
  validateAuditDocument(audit);
  const { summary, sections } = audit;
  const lines = [];
  lines.push('# RF-W019 全 Zone 地图保真 QA 审计');
  lines.push('');
  lines.push(`- schema: \`${audit.schema}\``);
  lines.push(`- task / issue: \`${audit.task}\` / \`#${audit.issue}\``);
  lines.push(`- generatedAt: \`${audit.generatedAt}\``);
  lines.push(`- status: \`${audit.status}\``);
  lines.push(`- boundary: \`${audit.boundary}\``);
  lines.push(
    `- baseline: \`${audit.baseline.head}\` / version \`${audit.baseline.version}\``,
  );
  lines.push(`- overall fidelity pass: \`${compactBoolean(audit.overallFidelityPassed)}\``);
  lines.push('');
  lines.push(`> ${audit.statusNote}`);
  lines.push('');
  lines.push('## 摘要');
  lines.push('');
  lines.push(markdownTable(
    ['指标', '值'],
    [
      ['断言 A01–A24', `${summary.passedAssertions}/${summary.assertions}`],
      ['残余项', summary.residualCount],
      [
        'W011 底图基线',
        `${summary.legacyMapWorlds} worlds / ${summary.legacyMapLayers} layers / ${summary.legacyMapSeams} seams`,
      ],
      ['当前运行态底图', `${summary.runtimeMapWorlds} worlds / ${summary.runtimeMapLayers} layers`],
      ['无底图 active interior', summary.activeInteriorsWithoutBaseMap],
      ['W011 地形', `${summary.terrainZones}/17；缺 ${summary.missingTerrainZones.join(', ')}`],
      [
        '环境 OOB / 散布 OOB',
        `${summary.environmentOutOfBoundsRows} / ${summary.scatterOutOfBoundsRows}`,
      ],
      [
        '水体归档 / 运行态接线',
        `${summary.waterArchivedNifs} / ${compactBoolean(summary.waterRuntimeWired)}`,
      ],
      [
        '水面 census 服务端 vs Web',
        `${summary.waterCensusService.nodes}/${summary.waterCensusService.paths} vs ${summary.waterCensusWeb.nodes}/${summary.waterCensusWeb.paths}`,
      ],
      [
        'active travel',
        `${summary.activeTravelNodes} nodes / ${summary.activeTravelDirections} directions`,
      ],
      [
        'Portal / CreateLocation 未消费',
        `${summary.unconsumedPortalRows} / ${summary.createLocationUnconsumedIds.join(', ')}`,
      ],
      ['E123 / E126', `static-only / ${summary.e126Status}`],
      ['W018 Chromium 证据复用', 'no'],
    ],
  ));
  lines.push('');
  lines.push('## 运行态地图矩阵');
  lines.push('');
  lines.push(markdownTable(
    [
      'Zone', 'raw', 'canonical', 'runtime', 'detail', 'chunks',
      'enabled', 'composition', 'label',
    ],
    RUNTIME_MAP_ZONE_IDS.map((zoneId) => {
      const world = sections.maps.worlds[zoneId];
      return [
        zoneId,
        world.rawLayerCount,
        world.canonicalLayerCount,
        world.runtimeLayerCount,
        world.detail.layerCount,
        world.detail.chunkCount,
        world.detail.enabledChunkCount,
        world.selection.composition,
        world.plan.label,
      ];
    }),
  ));
  lines.push('');
  lines.push(markdownTable(
    ['499 接缝邻区', '点', '权重', 'active'],
    sections.maps.seams410.map((seam) => [
      seam.neighbor,
      `${seam.point.x},${seam.point.y}`,
      seam.contributions
        .map((entry) => `${entry.sourceZoneId}:${entry.weight}`)
        .join(' / '),
      seam.activeSourceZoneIds.join(', '),
    ]),
  ));
  lines.push('');
  lines.push('```text');
  lines.push(
    `${summary.runtimeMapLayers} runtime layers = ${RUNTIME_MAP_ZONE_IDS
      .map((zoneId) => `${zoneId}:${sections.maps.worlds[zoneId].runtimeLayerCount}`)
      .join(', ')}`,
  );
  lines.push('```');
  lines.push('');
  lines.push('## 无底图 Active Interiors');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', 'summary', 'identity', 'selection', 'label', 'fallback'],
    sections.maps.noMapInteriors.map((entry) => [
      entry.zoneId,
      compactBoolean(entry.clientMapSummaryPresent),
      entry.plan.identity?.displayName ?? 'null',
      entry.selection.composition,
      entry.plan.label,
      entry.plan.uncoveredPresentation,
    ]),
  ));
  lines.push('');
  lines.push('## 环境、旋转与高程诊断');
  lines.push('');
  lines.push(markdownTable(
    [
      'Zone', 'Env/Veg/Scatter', 'OOB env/scatter', 'Env forbidden',
      '≤1 / 1–10 / 10–100 / >100', 'max Δ', 'mean Δ',
      'yaw env/veg/scatter',
    ],
    sections.environment.zones.map((zone) => [
      zone.zoneId,
      `${zone.counts.environment}/${zone.counts.vegetation}/${zone.counts.scatter}`,
      `${zone.environmentOutOfBounds.length}/${zone.scatterOutOfBounds.length}`,
      zone.environmentTerrainForbidden,
      `${zone.elevation.buckets.within1}/${zone.elevation.buckets.over1Within10}/${zone.elevation.buckets.over10Within100}/${zone.elevation.buckets.over100}`,
      round(zone.elevation.maxAbsoluteDelta, 6),
      round(zone.elevation.meanAbsoluteDelta, 6),
      `${zone.rotation.environment.nonzeroYawRows}/${zone.rotation.vegetation.nonzeroYawRows}/${zone.rotation.scatter.nonzeroYawRows}`,
    ]),
  ));
  lines.push('');
  lines.push(`- ${sections.environment.transformCaveat}`);
  lines.push(
    `- 环境 OOB IDs: ${sections.environment.environmentOutOfBoundsIds.join(', ')}`,
  );
  lines.push(
    `- 散布 OOB IDs: ${sections.environment.scatterOutOfBoundsIds.join(', ')}`,
  );
  lines.push('- 199 植被 unresolved: 4；199 散布 unresolved: 8。');
  lines.push('');
  lines.push('## 地形、场景与 410 双端对齐');
  lines.push('');
  lines.push(
    `- W011 地形 ${summary.terrainZones}/17，缺 ${summary.missingTerrainZones.join(', ')}；禁止格总计 ${sections.terrain.summary.totalForbiddenActual}，全部 7.8125 步长与哈希校验通过。`,
  );
  lines.push(
    `- 410 live height: ${sections.clientTerrain410.comparison.height.exactCount}/${sections.clientTerrain410.comparison.height.samples} exact (${sections.clientTerrain410.comparison.height.exactRatio})；server-forbidden 外漏 ${sections.clientTerrain410.comparison.tMask.serverForbiddenOutsideClientBit7}。`,
  );
  lines.push(
    `- 410 collision authority: \`${sections.clientTerrain410.collisionPolicy.authoritative}\`，client bit7 applied = ${compactBoolean(sections.clientTerrain410.collisionPolicy.clientBit7AppliedToCollision)}。`,
  );
  lines.push(
    `- W011 scene grounding: env ${sections.sceneGrounding.summary.environmentChecked}，floating ${sections.sceneGrounding.summary.floatingCandidates}，penetration ${sections.sceneGrounding.summary.terrainPenetrationCandidates}，bounds-overlap ${sections.sceneGrounding.summary.boundsOverlapCandidates}，NPC>10 ${sections.sceneGrounding.summary.npcOver10}，patrol>10 ${sections.sceneGrounding.summary.patrolOver10}。`,
  );
  lines.push('');
  lines.push('## 水体、Starter 与 Travel');
  lines.push('');
  lines.push(
    `- 水体：${summary.waterArchivedNifs} NIF / ${sections.water.archive.placementFamilies} families / ${sections.water.archive.placementModernZones} modern zones，runtime visible ${sections.water.archive.runtimeVisibleNifs}，wired ${compactBoolean(summary.waterRuntimeWired)}。`,
  );
  lines.push(
    `- 水面 census：service ${summary.waterCensusService.nodes}/${summary.waterCensusService.paths}，Web ${summary.waterCensusWeb.nodes}/${summary.waterCensusWeb.paths}，shared ${sections.water.census.liveRecomputed.sharedNodes}；legacy ${sections.water.census.liveRecomputed.legacyRawRowDirect.nodeCount}/${sections.water.census.liveRecomputed.legacyRawRowDirect.pathCount}，交集 ${sections.water.census.liveRecomputed.legacyVsReverseSharedNodes}。`,
  );
  lines.push('');
  lines.push(markdownTable(
    [
      'Starter', 'Zone', 'terrain spawn/portal', 'table−terrain',
      'nearest env', 'distance',
    ],
    sections.starters.map((entry) => [
      entry.villageName,
      entry.zoneId,
      `${entry.terrain.spawnZ.toFixed(6)} / ${entry.terrain.portalZ.toFixed(6)}`,
      `${entry.terrain.tableMinusTerrainSpawn.toFixed(6)} / ${entry.terrain.tableMinusTerrainPortal.toFixed(6)}`,
      entry.nearestEnvironment?.instanceId ?? '-',
      entry.nearestEnvironment
        ? entry.nearestEnvironment.distance.toFixed(6)
        : '-',
    ]),
  ));
  lines.push('');
  lines.push(
    `- Travel active: ${sections.travel.active.nodeCount} nodes / ${sections.travel.active.directZoningPointPairCount} direct pairs / ${sections.travel.active.directZoningPointDirectionCount} directions / ${sections.travel.active.directZoningPointComponentCount} components + combined -> ${sections.travel.active.totalEdgeCount} edges / ${sections.travel.active.totalDirectionCount} directions。`,
  );
  lines.push(
    `- Legacy region travel: ${sections.travel.legacyRegion.rowCount} rows / ${sections.travel.legacyRegion.uniquePairCount} pairs / ${sections.travel.legacyRegion.componentCount} components，available = ${compactBoolean(sections.travel.legacyRegion.availableForOnlineTravel)}。`,
  );
  lines.push(
    `- Portal: ${sections.portals.portal.rawRowCount} rows，${sections.portals.portal.unconsumedRowCount} unconsumed；CreateLocation unconsumed = ${sections.portals.createLocations.unconsumedCreateLocationIds.join(', ')}。`,
  );
  lines.push(
    `- Tickets: ${sections.tickets.ticketDirections.map((entry) => `${entry.directionId}(ZPID ${entry.zpid}, item ${entry.needItemId})`).join(', ')}；policy \`${sections.tickets.policy}\`；source \`${sections.tickets.source}\`；timed cooldown ${sections.tickets.cooldown.webObservedMilliseconds ?? 'none'}；in-flight lock \`${sections.tickets.cooldown.inFlightLock}\` (line ${sections.tickets.cooldown.line}, \`${sections.tickets.cooldown.inFlightErrorCode}\`)。`,
  );
  lines.push('');
  lines.push('## 门、异常与静态边界');
  lines.push('');
  lines.push(
    `- 499→410 单 membership box；410→499 四向 ${sections.gates.bandWorldUnits} 单位 (${sections.gates.bandSource}) exit bands，保留连续越界触发。`,
  );
  lines.push(
    `- 120→199 ZPID 36 raw local minY ${sections.zone120Anomalies['120->199'].rawTriggerBoxOriginalLocal.min.y}，clamp +${sections.zone120Anomalies['120->199'].triggerBoxClampDelta.min.y}；199→120 ZPID 35 arrival Y ${sections.zone120Anomalies['199->120'].rawProjectedArrivalLocal.y}。`,
  );
  lines.push(
    `- Anomalies: 599 Y+${sections.anomalies.zone599YShift.yShiftChunks}，500.grs h/t ${sections.anomalies.zone500DuplicateAliases.liveGrsValidation.layers.h.identicalPairs}/100 对完全相同，base410 renderer accepts DDS = ${compactBoolean(sections.anomalies.base410DdsPngPath.rendererAcceptsDds)}，PNG authority hash matches live = ${compactBoolean(sections.anomalies.base410DdsPngPath.liveFileValidation.png.matchesAuthority)}（stored/live ${sections.anomalies.base410DdsPngPath.liveFileValidation.png.authoritySha256Length} 字符）。`,
  );
  lines.push(
    `- 599 request: ${sections.anomalies.zone599YShift.alert.message}`,
  );
  lines.push(
    `- E123: ${sections.upstream.e123.uiStatus} / ${sections.upstream.e123.locationStatus}；EP/ES cross-wiring = ${sections.anomalies.uidataLiveValidation.crossWired.map((entry) => entry.key).join(', ')}；live GUI 未观察。`,
  );
  lines.push(
    `- E126: ${summary.e126Status}；${summary.e126AssertionsPassed}/${sections.upstream.e126.assertionSummary.total} static assertions；live GUI 未观察。`,
  );
  lines.push('');
  lines.push('## A01–A24 断言');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '结果', '摘要'],
    audit.assertions.map((entry) => [
      entry.id,
      entry.passed ? 'PASS' : 'FAIL',
      entry.summary,
    ]),
  ));
  lines.push('');
  lines.push('## 残余台账');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '范围', '状态', '说明'],
    audit.residualLedger.map((entry) => [
      entry.id,
      entry.area,
      entry.status,
      entry.detail,
    ]),
  ));
  lines.push('');
  lines.push('## 产物与校验');
  lines.push('');
  lines.push(
    '- exact-set：目录仅允许 `map-fidelity-audit.json`、`map-fidelity-audit.md`、`manifest.json` 三个普通文件。',
  );
  lines.push(
    '- `manifest.json` 排除自身，记录两份报告的精确字节数/SHA-256 与当前输入指纹。',
  );
  lines.push(
    '- 报告不包含自身或 manifest 哈希；`--verify` 执行 live 重算、逐字节比较并拒绝额外目录/文件/符号链接/junction。',
  );
  lines.push(`- boundary: \`${audit.boundary}\``);
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/verify-rf-w019-map-fidelity.mjs');
  lines.push('node --test --test-reporter=spec test/rf-w019-map-fidelity.test.js');
  lines.push('node scripts/verify-rf-w019-map-fidelity.mjs --write');
  lines.push('node scripts/verify-rf-w019-map-fidelity.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function artifactManifest(audit, currentInputs, jsonText, markdownText) {
  const jsonBuffer = Buffer.from(jsonText, 'utf8');
  const markdownBuffer = Buffer.from(markdownText, 'utf8');
  return {
    schema: MAP_FIDELITY_MANIFEST_SCHEMA,
    task: MAP_FIDELITY_TASK,
    issue: MAP_FIDELITY_ISSUE,
    generatedAt: audit.generatedAt,
    status: audit.status,
    boundary: audit.boundary,
    baseline: { ...audit.baseline },
    selfExcluded: MAP_FIDELITY_MANIFEST_NAME,
    expectedFiles: [...MAP_FIDELITY_ARTIFACT_NAMES],
    files: {
      [MAP_FIDELITY_JSON_NAME]: {
        bytes: jsonBuffer.length,
        sha256: sha256(jsonBuffer),
      },
      [MAP_FIDELITY_MARKDOWN_NAME]: {
        bytes: markdownBuffer.length,
        sha256: sha256(markdownBuffer),
      },
    },
    inputs: currentInputs.map((entry) => ({ ...entry })),
    artifactContract: { ...audit.artifactContract },
  };
}

function assertNoReportSelfHashes(jsonText, markdownText, manifestText) {
  const reportHashes = [
    sha256(Buffer.from(jsonText, 'utf8')),
    sha256(Buffer.from(markdownText, 'utf8')),
    sha256(Buffer.from(manifestText, 'utf8')),
  ];
  for (const hash of reportHashes) {
    assert.equal(
      jsonText.includes(hash),
      false,
      'JSON report must not contain its own or manifest hash',
    );
    assert.equal(
      markdownText.includes(hash),
      false,
      'Markdown report must not contain its own or manifest hash',
    );
  }
}

function inspectOutputDirectory(outputDirectory, { allowMissing = false } = {}) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      if (allowMissing) {
        return {
          exists: false,
          entries: [],
          unexpectedEntries: [],
          expectedNonRegularEntries: [],
          missingExpectedEntries: [...MAP_FIDELITY_ARTIFACT_NAMES],
        };
      }
      throw new Error(
        `output directory missing: ${outputDirectory}; run --write first`,
      );
    }
    throw error;
  }
  assert.equal(
    directoryStat.isSymbolicLink(),
    false,
    'output directory must not be a symlink or junction',
  );
  assert.equal(
    directoryStat.isDirectory(),
    true,
    'output path must be a directory',
  );
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1
        : left.name > right.name ? 1
          : 0
    ));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = entries.filter(
    (name) => !MAP_FIDELITY_ARTIFACT_NAMES.includes(name),
  );
  const expectedNonRegularEntries = [];
  for (const name of entries) {
    if (!MAP_FIDELITY_ARTIFACT_NAMES.includes(name)) continue;
    const stat = fs.lstatSync(path.join(outputDirectory, name));
    if (stat.isSymbolicLink() || !stat.isFile()) {
      expectedNonRegularEntries.push(name);
    }
  }
  const missingExpectedEntries = MAP_FIDELITY_ARTIFACT_NAMES
    .filter((name) => !entries.includes(name));
  return {
    exists: true,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

function assertCurrentInputsMatch(audit, currentInputs) {
  assert.equal(
    audit.sourceEvidence.inputs.length,
    currentInputs.length,
    'input fingerprint count changed',
  );
  assert.deepEqual(
    audit.sourceEvidence.inputs,
    currentInputs,
    'audit input fingerprints are stale; rebuild the audit',
  );
}

export function writeMapFidelityArtifacts({
  audit,
  outputDirectory = MAP_FIDELITY_OUTPUT_DIRECTORY,
} = {}) {
  validateAuditDocument(audit);
  const before = inspectOutputDirectory(outputDirectory, {
    allowMissing: true,
  });
  assert.deepEqual(
    before.unexpectedEntries,
    [],
    `unexpected output entries: ${before.unexpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    before.expectedNonRegularEntries,
    [],
    `non-regular output entries: ${before.expectedNonRegularEntries.join(', ')}`,
  );
  const currentInputs = collectMapFidelityInputFingerprints();
  assertCurrentInputsMatch(audit, currentInputs);
  const jsonText = serializeMapFidelityAudit(audit);
  const markdownText = renderMapFidelityMarkdown(audit);
  const manifest = artifactManifest(
    audit,
    currentInputs,
    jsonText,
    markdownText,
  );
  const manifestText = stableJson(manifest);
  assertNoReportSelfHashes(jsonText, markdownText, manifestText);
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, MAP_FIDELITY_JSON_NAME),
    jsonText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MARKDOWN_NAME),
    markdownText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MANIFEST_NAME),
    manifestText,
    'utf8',
  );
  const after = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    after.entries,
    [...MAP_FIDELITY_ARTIFACT_NAMES],
    'written output set mismatch',
  );
  return {
    status: 'written',
    outputDirectory,
    manifestPath: path.join(outputDirectory, MAP_FIDELITY_MANIFEST_NAME),
    manifest,
    files: Object.keys(manifest.files),
  };
}

export function verifyMapFidelityArtifacts({
  audit,
  outputDirectory = MAP_FIDELITY_OUTPUT_DIRECTORY,
  worldReport,
  buildWorldReport,
} = {}) {
  const resolvedAudit = audit !== undefined
    ? buildMapFidelityAudit({ audit })
    : buildMapFidelityAudit({ worldReport, buildWorldReport });
  const currentInputs = collectMapFidelityInputFingerprints();
  assertCurrentInputsMatch(resolvedAudit, currentInputs);
  const jsonExpected = serializeMapFidelityAudit(resolvedAudit);
  const markdownExpected = renderMapFidelityMarkdown(resolvedAudit);
  const expectedManifest = artifactManifest(
    resolvedAudit,
    currentInputs,
    jsonExpected,
    markdownExpected,
  );
  const manifestExpectedText = stableJson(expectedManifest);
  assertNoReportSelfHashes(
    jsonExpected,
    markdownExpected,
    manifestExpectedText,
  );

  const shape = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    shape.unexpectedEntries,
    [],
    `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.expectedNonRegularEntries,
    [],
    `non-regular output entries: ${shape.expectedNonRegularEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.missingExpectedEntries,
    [],
    `missing output entries: ${shape.missingExpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.entries,
    [...MAP_FIDELITY_ARTIFACT_NAMES],
    `expected exact output entries ${MAP_FIDELITY_ARTIFACT_NAMES.join(', ')}`,
  );

  const jsonBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_JSON_NAME),
  );
  const markdownBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MARKDOWN_NAME),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_FIDELITY_MANIFEST_NAME),
  );
  let manifest;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`manifest.json is not valid JSON: ${error.message}`);
  }
  assert.equal(manifest.schema, MAP_FIDELITY_MANIFEST_SCHEMA);
  assert.equal(manifest.task, MAP_FIDELITY_TASK);
  assert.equal(manifest.issue, MAP_FIDELITY_ISSUE);
  assert.equal(manifest.generatedAt, MAP_FIDELITY_TIMESTAMP);
  assert.equal(manifest.status, MAP_FIDELITY_STATUS);
  assert.equal(manifest.boundary, MAP_FIDELITY_BOUNDARY);
  assert.equal(manifest.selfExcluded, MAP_FIDELITY_MANIFEST_NAME);
  assert.deepEqual(
    manifest.expectedFiles,
    [...MAP_FIDELITY_ARTIFACT_NAMES],
  );
  const reportFileNames = [
    MAP_FIDELITY_JSON_NAME,
    MAP_FIDELITY_MARKDOWN_NAME,
  ];
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...reportFileNames].sort(),
    'manifest must record exactly the two non-self report files',
  );
  assert.equal(
    Object.hasOwn(manifest.files, MAP_FIDELITY_MANIFEST_NAME),
    false,
    'manifest must exclude itself',
  );
  const actualFiles = {
    [MAP_FIDELITY_JSON_NAME]: jsonBuffer,
    [MAP_FIDELITY_MARKDOWN_NAME]: markdownBuffer,
  };
  for (const fileName of reportFileNames) {
    const bytes = actualFiles[fileName];
    assert.equal(
      manifest.files[fileName].bytes,
      bytes.length,
      `${fileName} byte length mismatch`,
    );
    assert.equal(
      manifest.files[fileName].sha256,
      sha256(bytes),
      `${fileName} sha256 mismatch`,
    );
  }
  assert.deepEqual(
    manifest.inputs,
    currentInputs,
    'manifest input fingerprints are stale',
  );
  assert.deepEqual(
    manifest.baseline,
    resolvedAudit.baseline,
    'manifest baseline mismatch',
  );
  assert.deepEqual(
    manifest.artifactContract,
    resolvedAudit.artifactContract,
    'manifest artifact contract mismatch',
  );
  assert.equal(
    manifestBuffer.toString('utf8'),
    manifestExpectedText,
    'manifest.json differs from live recomputation',
  );
  assert.equal(
    jsonBuffer.toString('utf8'),
    jsonExpected,
    'map-fidelity-audit.json differs from live recomputation',
  );
  assert.equal(
    markdownBuffer.toString('utf8'),
    markdownExpected,
    'map-fidelity-audit.md differs from live recomputation',
  );
  return {
    status: 'verified',
    outputDirectory,
    boundary: MAP_FIDELITY_BOUNDARY,
    filesChecked: MAP_FIDELITY_ARTIFACT_NAMES.length,
    assertions: resolvedAudit.assertions.length,
    residualCount: resolvedAudit.residualLedger.length,
    manifestSha256: sha256(manifestBuffer),
    artifacts: Object.fromEntries(
      reportFileNames.map((fileName) => [
        fileName,
        {
          bytes: actualFiles[fileName].length,
          sha256: sha256(actualFiles[fileName]),
        },
      ]),
    ),
  };
}

export function parseCliArgs(argv = []) {
  assert.ok(Array.isArray(argv), 'argv must be an array');
  const seen = new Set();
  for (const argument of argv) {
    if (!['--write', '--verify', '--help'].includes(argument)) {
      throw new Error(`unknown argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--write') && seen.has('--verify')) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (seen.has('--help')) {
    if (seen.size !== 1) {
      throw new Error('--help cannot be combined with write or verify flags');
    }
    return {
      help: true,
      write: false,
      verify: false,
      noArg: false,
      mode: 'help',
    };
  }
  if (seen.has('--write')) {
    return {
      help: false,
      write: true,
      verify: false,
      noArg: false,
      mode: 'write',
    };
  }
  return {
    help: false,
    write: false,
    verify: true,
    noArg: seen.size === 0,
    mode: seen.has('--verify') ? 'verify' : 'readback',
  };
}

function helpText() {
  return [
    'Usage: node scripts/verify-rf-w019-map-fidelity.mjs [--write|--verify|--help]',
    '',
    '  --write   write map-fidelity-audit.json, map-fidelity-audit.md and manifest.json',
    '  --verify  live-recompute and byte-verify the exact three-file artifact set',
    '  --help    show this help',
    '',
    'No arguments: readback-only verification, identical to --verify.',
    `Boundary: ${MAP_FIDELITY_BOUNDARY}`,
    '',
  ].join('\n');
}

export function runMapFidelityCli(argv = [], {
  outputDirectory = MAP_FIDELITY_OUTPUT_DIRECTORY,
  audit,
  worldReport,
  buildWorldReport,
  stdout = process.stdout.write.bind(process.stdout),
  stderr = process.stderr.write.bind(process.stderr),
} = {}) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    stderr(`${error.message}\n`);
    return { mode: 'error', exitCode: 1, error: error.message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const selectedAudit = audit !== undefined
      ? buildMapFidelityAudit({ audit })
      : buildMapFidelityAudit({ worldReport, buildWorldReport });
    if (options.write) {
      const written = writeMapFidelityArtifacts({
        audit: selectedAudit,
        outputDirectory,
      });
      const result = {
        mode: 'write',
        exitCode: 0,
        status: written.status,
        outputDirectory,
        boundary: selectedAudit.boundary,
        assertions: selectedAudit.assertions.length,
        residualCount: selectedAudit.residualLedger.length,
        files: Object.fromEntries(
          Object.entries(written.manifest.files).map(([name, entry]) => [
            name,
            entry,
          ]),
        ),
      };
      stdout(`${stableJson(result)}`);
      return result;
    }
    const verified = verifyMapFidelityArtifacts({
      audit: selectedAudit,
      outputDirectory,
    });
    const result = {
      mode: options.mode,
      exitCode: 0,
      ...verified,
    };
    stdout(`${stableJson(result)}`);
    return result;
  } catch (error) {
    const message = error?.message || String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const result = runMapFidelityCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
