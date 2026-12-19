#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { publicWorld, WORLDS } from '../src/worlds.js';
import {
  getStarterVillages,
  getTravelNeighbors,
  getTravelNode,
} from '../src/travel-network.js';

export const RF_W058_BROWSER_SCHEMA =
  'gayax-rf-w058-five-country-hud-map-browser-v1';
export const RF_W058_MANIFEST_SCHEMA =
  'gayax-rf-w058-five-country-hud-map-browser-manifest-v1';
export const RF_W058_WORK_ITEM = 'RF-W058';
export const RF_W058_ROUND = 157;
export const RF_W058_DATE = '2026-12-20';
export const RF_W058_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W058_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W058_HUD_CANVAS = Object.freeze({
  width: 264,
  height: 148,
});
export const RF_W058_ACTIVE_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W058_MAP_BEARING_ZONE_IDS = Object.freeze([
  '199',
  '220',
  '299',
  '320',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W058_ASSERTION_NAMES = Object.freeze([
  'threeStarterVillagesSeededFromPublicApi',
  'mapAssetsMatchPinnedE126BytesAndDimensions',
  'allSeventeenActiveZonesVisitedThroughPublicTravel',
  'fiveCountryRootsUseExpectedCrossWiredHudMaps',
  'zone410UsesFrAtlasAndPointer',
  'validInteriorZonesUseRegionalHudMapAndPointer',
  'excludedAndNoImageZonesKeepTerrainHud',
  'eligibleSpawnsProjectToExactE126Pixels',
  'mKeyDrawerCoexistsWithHudAndAtlasPointers',
  'ordinaryZonesPlayClassicTitleAndAnnounceOnce',
  'directNameWhitelistSuppressesClassicAnnouncement',
  'unlistedBit0Zones131And520StaySilent',
  'websocketAuthorityConfirmsAllArrivals',
  'cleanupClearsHudAndAnnouncementTelemetry',
  'mapNetworkResponsesUseExactE126Assets',
  'browserNetworkAndServerDiagnosticsClean',
]);
export const RF_W058_HISTORY_MARKERS = Object.freeze({
  announcement: 'announcementHistory',
  toast: 'toastHistory',
  classicTitle: 'classicTitleHistory',
  chat: 'chatHistory',
  mapImageSources: 'mapImageSources',
});

const PLAYWRIGHT_MODULE_URL =
  'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'forward-rf-w058-five-country-hud-map-browser',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const STORAGE_KEY = 'gayax-web-session-v1';
const USERNAME = 'w058_browser_player';
const PASSWORD = 'W058-Browser-2026!';
const ANNOUNCEMENT_DATASET_KEYS = Object.freeze([
  'zoneId',
  'mode',
  'zoneAnnouncementBranch',
  'zoneAnnouncementChanged',
  'zoneAnnouncementSuppressed',
  'zoneAnnouncementName',
]);
const HUD_DATASET_KEYS = Object.freeze([
  'mapKind',
  'zoneId',
  'zoneMapGeneration',
  'pointerProjection',
  'pointerX',
  'pointerY',
  'pointerWorldX',
  'pointerWorldY',
  'pointerRotation',
  'pointerState',
  'pointerRotationSource',
  'region',
  'mapCoverage',
  'baseMapLayers',
  'terrainFallback',
]);

export const RF_W058_REGION_SPECS = Object.freeze({
  '199': Object.freeze({
    name: '北海之国',
    mapCode: 'ge',
    targetX: 2000,
    targetY: 9500,
  }),
  '299': Object.freeze({
    name: '辽野之国',
    mapCode: 'es',
    targetX: 800,
    targetY: 2600,
  }),
  '399': Object.freeze({
    name: '日出之国',
    mapCode: 'el',
    targetX: -5000,
    targetY: 6000,
  }),
  '499': Object.freeze({
    name: '国界战区',
    mapCode: 'fr',
    targetX: 0,
    targetY: 7000,
  }),
  '599': Object.freeze({
    name: '沙漠',
    mapCode: 'ep',
    targetX: 4000,
    targetY: 1600,
  }),
});

export const RF_W058_MAP_ASSETS = Object.freeze({
  ge: Object.freeze({
    path: '/map-ge.png',
    width: 750,
    height: 1126,
    bytes: 1_640_194,
    sha256:
      '6af85f4a985e33e5fa4837a93ed3ba8926858645ee22624c52b9250b2ba8818c',
  }),
  es: Object.freeze({
    path: '/map-es.png',
    width: 1250,
    height: 850,
    bytes: 2_129_803,
    sha256:
      'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
  }),
  el: Object.freeze({
    path: '/map-el.png',
    width: 1251,
    height: 751,
    bytes: 1_911_394,
    sha256:
      'ba960adada6a0042f78da7413936ea32e357e879edb0fe7d941de45990a10e33',
  }),
  fr: Object.freeze({
    path: '/map-fr.png',
    width: 1500,
    height: 1350,
    bytes: 3_833_735,
    sha256:
      'de8a2154ac017862a652592d6b349b08918cc345f8cecb74696f6be99c55a215',
  }),
  ep: Object.freeze({
    path: '/map-ep.png',
    width: 750,
    height: 750,
    bytes: 756_533,
    sha256:
      '11188471c8cc90015e953445aaed2ca3a91c07ebdd256e344368d36b771fecf9',
  }),
});

export const RF_W058_E126_RULES = Object.freeze([
  Object.freeze({
    id: 'ge',
    minX: -2000,
    maxX: 0,
    minY: 6000,
    maxY: 9500,
    excludedZoneIds: Object.freeze(['120', '121', '131']),
    mapCode: 'ge',
    targetX: 2000,
    targetY: 9500,
  }),
  Object.freeze({
    id: 'noImageBand',
    minX: -2000,
    maxX: 0,
    minY: 9500,
    maxY: 100000,
    excludedZoneIds: Object.freeze([]),
    mapCode: null,
    targetX: 2000,
    targetY: 10000,
  }),
  Object.freeze({
    id: 'ep',
    minX: -800,
    maxX: 3200,
    minY: 200,
    maxY: 2600,
    excludedZoneIds: Object.freeze(['122', '221', '222', '322']),
    mapCode: 'es',
    targetX: 800,
    targetY: 2600,
  }),
  Object.freeze({
    id: 'el',
    minX: 5000,
    maxX: 9000,
    minY: 4000,
    maxY: 6000,
    excludedZoneIds: Object.freeze(['321', '322']),
    mapCode: 'el',
    targetX: -5000,
    targetY: 6000,
  }),
  Object.freeze({
    id: 'es',
    minX: -4000,
    maxX: -2000,
    minY: -400,
    maxY: 1600,
    excludedZoneIds: Object.freeze(['420']),
    mapCode: 'ep',
    targetX: 4000,
    targetY: 1600,
  }),
  Object.freeze({
    id: 'fr',
    minX: 0,
    maxX: 5000,
    minY: 2600,
    maxY: 7000,
    excludedZoneIds: Object.freeze([]),
    mapCode: 'fr',
    targetX: 0,
    targetY: 7000,
  }),
]);

const ANNOUNCEMENT_MATRIX = Object.freeze({
  '120': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '肯塔城堡',
    suppressed: true,
    text: '',
  }),
  '121': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '遗忘的神殿',
    suppressed: true,
    text: '',
  }),
  '122': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '大地之祭坛',
    suppressed: true,
    text: '',
  }),
  '131': Object.freeze({
    branch: 'zone-direct-name-unlisted',
    changed: false,
    name: '遗忘的神殿',
    suppressed: true,
    text: '',
  }),
  '199': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '图本萨',
    suppressed: false,
    text: '进入图本萨地区。',
  }),
  '220': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '阿曼德城堡',
    suppressed: false,
    text: '进入阿曼德城堡地区。',
  }),
  '221': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '邪教徒的门厅',
    suppressed: true,
    text: '',
  }),
  '222': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '风之祭坛',
    suppressed: true,
    text: '',
  }),
  '299': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '维奥瓦',
    suppressed: false,
    text: '进入维奥瓦地区。',
  }),
  '320': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '斐罗城堡',
    suppressed: false,
    text: '进入斐罗城堡地区。',
  }),
  '321': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '水牢',
    suppressed: true,
    text: '',
  }),
  '322': Object.freeze({
    branch: 'zone-direct-name',
    changed: true,
    name: '水系变身',
    suppressed: true,
    text: '',
  }),
  '399': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '兰蒂',
    suppressed: false,
    text: '进入兰蒂地区。',
  }),
  '410': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '自由城市 妮塔',
    suppressed: false,
    text: '进入自由城市 妮塔地区。',
  }),
  '499': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: '韦斯伯',
    suppressed: false,
    text: '进入韦斯伯地区。',
  }),
  '520': Object.freeze({
    branch: 'zone-direct-name-unlisted',
    changed: false,
    name: 'Island of Red Desert',
    suppressed: true,
    text: '',
  }),
  '599': Object.freeze({
    branch: 'location-resolver',
    changed: true,
    name: 'Island of Red Desert',
    suppressed: false,
    text: '进入Island of Red Desert地区。',
  }),
});

const ZONE_WORLD_NAMES = Object.freeze({
  '120': '肯塔城堡',
  '121': '遗忘的神殿',
  '122': '大地之祭坛',
  '131': '遗忘的神殿2',
  '199': '北海之国',
  '220': '阿曼德城堡',
  '221': '邪教徒的门厅',
  '222': '风之祭坛',
  '299': '辽野之国',
  '320': '斐罗城堡',
  '321': '水牢',
  '322': '水系变身',
  '399': '日出之国',
  '410': '自由城市 妮塔',
  '499': '国界',
  '520': "Ekarde's Lair",
  '599': 'Island of Red Desert',
});

const ZONE_TITLES = Object.freeze({
  ...ZONE_WORLD_NAMES,
  '199': '图本萨',
  '299': '维奥瓦',
  '399': '兰蒂',
});

export const RF_W058_CHARACTER_PATHS = Object.freeze([
  Object.freeze({
    zoneId: '199',
    name: 'W058图本萨',
    starterVillageId: 'gerania-图本萨',
    raceId: 1,
    path: Object.freeze([
      '199',
      '120',
      '199',
      '121',
      '131',
      '121',
      '199',
      '122',
      '199',
      '499',
      '410',
      '499',
      '199',
      '599',
      '520',
    ]),
  }),
  Object.freeze({
    zoneId: '299',
    name: 'W058维奥瓦',
    starterVillageId: 'esfargo-维奥瓦',
    raceId: 2,
    path: Object.freeze([
      '299',
      '220',
      '299',
      '221',
      '299',
      '222',
    ]),
  }),
  Object.freeze({
    zoneId: '399',
    name: 'W058兰蒂',
    starterVillageId: 'elrunie-兰蒂',
    raceId: 3,
    path: Object.freeze([
      '399',
      '320',
      '399',
      '321',
      '399',
      '322',
    ]),
  }),
]);

const EXPECTED_PIXELS = Object.freeze({
  '199': Object.freeze({ x: 177, y: 348 }),
  '220': Object.freeze({ x: 199, y: 323 }),
  '299': Object.freeze({ x: 1055, y: 318 }),
  '320': Object.freeze({ x: 241, y: 223 }),
  '399': Object.freeze({ x: 316, y: 556 }),
  '410': Object.freeze({ x: 750, y: 500 }),
  '499': Object.freeze({ x: 750, y: 750 }),
  '520': Object.freeze({ x: 507, y: 330 }),
  '599': Object.freeze({ x: 448, y: 472 }),
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function pngDimensions(buffer) {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 24
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function fileRecord(relativePath, buffer, kind = 'file') {
  const dimensions = relativePath.endsWith('.png')
    ? pngDimensions(buffer)
    : null;
  return {
    path: relativePath,
    kind,
    bytes: buffer.length,
    lines: relativePath.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
    ...(dimensions ?? {}),
  };
}

function close(actual, expected, tolerance, label) {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} != ${expected} (±${tolerance})`,
  );
}

function countOccurrences(text, needle) {
  if (!needle) return 0;
  return String(text).split(needle).length - 1;
}

function sourcePin(relativePath) {
  const buffer = fs.readFileSync(path.join(repoRoot, ...relativePath.split('/')));
  return {
    path: relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

export function routeForActiveZone(zoneId) {
  const world = publicWorld(WORLDS.get(String(zoneId)));
  assert.ok(world, `missing world ${zoneId}`);
  const bounds = world.original.server.bounds;
  const globalX = (bounds.minX + world.spawn.x) / 5;
  const globalY = (bounds.minY + world.spawn.y) / 5;
  const rule = RF_W058_E126_RULES.find((candidate) => (
    globalX > candidate.minX
    && globalX < candidate.maxX
    && globalY > candidate.minY
    && globalY < candidate.maxY
  )) ?? null;
  const excluded = rule?.excludedZoneIds.includes(String(zoneId)) ?? false;
  const mapCode = rule && !excluded ? rule.mapCode : null;
  const authorityParent = world.clientMap?.authority?.parentZoneId ?? null;
  const atlasRegion = authorityParent && RF_W058_REGION_SPECS[authorityParent]
    ? String(authorityParent)
    : String(zoneId) === '410'
      ? '499'
      : RF_W058_REGION_SPECS[String(zoneId)]
        ? String(zoneId)
        : null;
  return {
    world,
    bounds,
    globalX,
    globalY,
    rule,
    excluded,
    mapCode,
    eligible: mapCode !== null,
    atlasRegion,
  };
}

function expectedRegionForMap(zoneId) {
  const route = routeForActiveZone(zoneId);
  if (!route.eligible) return null;
  const region = route.atlasRegion;
  assert.ok(region, `missing region for ${zoneId}`);
  return region;
}

export function expectedPixelForActiveZone(zoneId) {
  const route = routeForActiveZone(zoneId);
  assert.ok(route.mapCode, `${zoneId} is not map-bearing`);
  const globalX = Math.trunc(Math.fround(route.globalX));
  const globalY = Math.trunc(Math.fround(route.globalY));
  return {
    x: 125 + Math.trunc((route.rule.targetX + globalX) / 4),
    y: 125 + Math.trunc((route.rule.targetY - globalY) / 4),
  };
}

function expectedCanvasPoint(zoneId) {
  const pixel = EXPECTED_PIXELS[zoneId];
  const asset = RF_W058_MAP_ASSETS[
    RF_W058_REGION_SPECS[expectedRegionForMap(zoneId)].mapCode
  ];
  const scale = Math.min(
    RF_W058_HUD_CANVAS.width / asset.width,
    RF_W058_HUD_CANVAS.height / asset.height,
  );
  const drawWidth = asset.width * scale;
  const drawHeight = asset.height * scale;
  const originX = (RF_W058_HUD_CANVAS.width - drawWidth) / 2;
  const originY = (RF_W058_HUD_CANVAS.height - drawHeight) / 2;
  return {
    x: originX + pixel.x * scale,
    y: originY + pixel.y * scale,
    imageX: pixel.x / asset.width * 100,
    imageY: pixel.y / asset.height * 100,
  };
}

function expectedZoneDefinition(zoneId) {
  const route = routeForActiveZone(zoneId);
  const region = expectedRegionForMap(zoneId);
  const regionSpec = region ? RF_W058_REGION_SPECS[region] : null;
  const atlasSpec = route.atlasRegion
    ? RF_W058_REGION_SPECS[route.atlasRegion]
    : null;
  const starter = publicWorld(WORLDS.get(zoneId)).starterVillage
    ?? getStarterVillages().find((entry) => entry.zoneId === zoneId)
    ?? null;
  const initialMode = ['199', '299', '399'].includes(zoneId);
  return {
    zoneId,
    worldName: ZONE_WORLD_NAMES[zoneId],
    title: ZONE_TITLES[zoneId],
    spawn: { ...route.world.spawn },
    initialMode,
    expectedMode: initialMode ? 'initial' : 'travel',
    routeId: route.rule?.id ?? null,
    routeExcluded: route.excluded,
    eligible: route.eligible,
    mapCode: route.mapCode,
    mapPath: route.mapCode ? RF_W058_MAP_ASSETS[route.mapCode].path : null,
    regionZoneId: region,
    atlasRegionZoneId: route.atlasRegion,
    atlasMapCode: atlasSpec?.mapCode ?? null,
    atlasMapPath: atlasSpec ? RF_W058_MAP_ASSETS[atlasSpec.mapCode].path : null,
    sourceLabel: regionSpec?.name ?? '区域地形图',
    pixel: route.eligible ? { ...EXPECTED_PIXELS[zoneId] } : null,
    canvasPoint: route.eligible ? expectedCanvasPoint(zoneId) : null,
    announcement: { ...ANNOUNCEMENT_MATRIX[zoneId] },
    starter: starter
      ? {
          id: starter.id,
          villageName: starter.villageName,
          zoneId: starter.zoneId,
        }
      : null,
  };
}

export function createRfW058ExpectedMatrix() {
  return RF_W058_ACTIVE_ZONE_IDS.map(expectedZoneDefinition);
}

export function createInitialRfW058Report() {
  return {
    schema: RF_W058_BROWSER_SCHEMA,
    workItem: RF_W058_WORK_ITEM,
    round: RF_W058_ROUND,
    date: RF_W058_DATE,
    title: 'RF-W058 五国 HUD 主地图与 Zone 显示真实浏览器闭环',
    status: 'failed',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    runtime: null,
    contract: {
      sourceEvidence: [
        'Gayax逆向知识库/06-分析轮次/2026-12-18-80-RR-06-RR-07-E126-地图消费与定位投影复核.md',
        'Gayax逆向知识库/06-分析轮次/2026-12-18-74-RR-06-RR-07-E123-地区公告与2D地图UI静态复核.md',
      ],
      routeOrder: RF_W058_E126_RULES.map((rule) => rule.id),
      rules: RF_W058_E126_RULES,
      regionSpecs: RF_W058_REGION_SPECS,
      mapAssets: RF_W058_MAP_ASSETS,
      expectedMatrix: createRfW058ExpectedMatrix(),
      boundaries: [
        'E126 主路径按当前世界坐标做严格开区间裁决；本轮的 HUD 资格采用 17 个活动 Zone 的显式九 ID 集合，不动态追踪同一 Zone 内越界后的边界换图。',
        'EP/ES 交叉接线为原版行为：Zone 299 使用 /map-es.png，Zone 599 使用 /map-ep.png。',
        'E126 的扩展标记、tier、UseMinimapExt 与客户端经典 Minimap/MapFrame 像素表现不在 W058 范围。',
        'E123 Issue #164 在本地证据中无对应正文，本轮不猜测其语义或关闭状态。',
        '排除 Zone 的 M 抽屉仍可保留既有父区总览图（120/121/131/221/222/321）或没有 atlas（122/322）；本轮只修正 HUD 载图与 atlas 指针资格。',
        '为覆盖仅经 199↔599 可抵达的 Zone 599/520，测试在隔离 :memory: 数据库中以既有 W023/W028 夹具方式为 199 角色注入 1 张票券 2031，并继续断言真实路由校验与 1→0 消耗；不触及生产库。',
      ],
    },
    assertions: Object.fromEntries(
      RF_W058_ASSERTION_NAMES.map((name) => [name, false]),
    ),
    assertionFailures: {},
    summary: {
      assertionsPassed: 0,
      assertionsTotal: RF_W058_ASSERTION_NAMES.length,
      screenshots: 0,
      zonesCovered: 0,
      mapBearingZones: RF_W058_MAP_BEARING_ZONE_IDS.length,
      nonMapZones: RF_W058_ACTIVE_ZONE_IDS.length
        - RF_W058_MAP_BEARING_ZONE_IDS.length,
      visits: 0,
      primaryVisits: 0,
      transitRevisits: 0,
      browserConsoleErrors: 0,
      browserPageErrors: 0,
      requestFailures: 0,
      failedResponses: 0,
      serverErrors: 0,
    },
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
      serverErrors: [],
      mapAssetRequests: [],
      mapAssetResponses: [],
      baseAssetRequests: [],
      unexpectedResponses: [],
      clean: false,
    },
    steps: {
      seededCharacters: [],
      ticketFixtures: [],
      mapAssetFetches: [],
      visits: [],
      primaryZones: {},
      transitRevisits: [],
      screenshots: [],
      websocketMessages: [],
      cleanupSnapshots: [],
    },
    screenshots: [],
    error: null,
  };
}

function recordCheck(report, name, callback) {
  try {
    callback();
    report.assertions[name] = true;
    delete report.assertionFailures[name];
  } catch (error) {
    report.assertions[name] = false;
    report.assertionFailures[name] = error?.message ?? String(error);
  }
}

function sourcePins() {
  return [
    'gayax-web/public/game-app.js',
    'gayax-web/public/zone-map-ux.js',
    'gayax-web/public/game.css',
    'gayax-web/scripts/qa-rf-w058-five-country-hud-map-browser.mjs',
    'gayax-web/test/rf-w058-five-country-hud-map-browser.test.js',
  ].map(sourcePin);
}

function artifactPins() {
  return Object.values(RF_W058_MAP_ASSETS).map((asset) => ({
    path: `gayax-web/public${asset.path}`,
    bytes: asset.bytes,
    sha256: asset.sha256,
  }));
}

function markdownTable(rows, columns) {
  const header = `| ${columns.map((column) => column.label).join(' | ')} |`;
  const divider = `| ${columns.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => (
    `| ${columns.map((column) => row[column.key] ?? '-').join(' | ')} |`
  ));
  return [header, divider, ...body].join('\n');
}

function formatRfW058Markdown(report) {
  const summary = report.summary;
  const primaryRows = RF_W058_ACTIVE_ZONE_IDS.map((zoneId) => {
    const expected = createRfW058ExpectedMatrix().find(
      (entry) => entry.zoneId === zoneId,
    );
    const visit = report.steps.primaryZones[zoneId] ?? null;
    const actual = visit?.actual?.hud ?? null;
    return {
      zone: zoneId,
      world: expected.worldName,
      route: expected.routeId ?? '-',
      hud: expected.eligible
        ? `${expected.mapPath} → ${expected.pixel.x},${expected.pixel.y}`
        : '地形主图（无区域图）',
      observed: actual
        ? `${actual.mapKind ?? '-'} / ${actual.region ?? '-'} / ${actual.pointerProjection ?? '-'}`
        : '未观测',
      announcement: `${expected.announcement.branch} → ${expected.announcement.text || '静默'}`,
      visit: visit ? 'PASS' : 'MISSING',
    };
  });
  const assertionRows = RF_W058_ASSERTION_NAMES.map((name) => ({
    name,
    value: report.assertions[name] ? 'PASS' : 'FAIL',
    failure: report.assertionFailures[name] ?? '',
  }));
  const screenshotRows = report.screenshots.map((shot) => ({
    path: shot.path,
    bytes: shot.bytes,
    size: `${shot.width}x${shot.height}`,
    sha256: shot.sha256,
  }));
  return [
    `# ${report.title}`,
    '',
    `- 状态：\`${report.status}\``,
    `- 工作项：\`${report.workItem}\`；轮次：${report.round}；日期：${report.date}`,
    `- 断言：\`${summary.assertionsPassed}/${summary.assertionsTotal}\`；截图：${summary.screenshots}；Visits：${summary.visits}（主访问 ${summary.primaryVisits}，过境重访 ${summary.transitRevisits}）`,
    `- 诊断：浏览器 console/page/request/HTTP/服务端 = \`${summary.browserConsoleErrors}/${summary.browserPageErrors}/${summary.requestFailures}/${summary.failedResponses}/${summary.serverErrors}\``,
    '',
    '## 原始合同',
    '',
    '- `E126` 主路径顺序：`ge → noImageBand → ep → el → es → fr`，全开区间并带 Zone 排除表。',
    '- `EP/ES` 交叉接线保留原版行为：299 → `/map-es.png`，599 → `/map-ep.png`。',
    '- `E123` bit0=0 走 resolver/经典标题/消息；bit0=1 仅白名单七 ID 直接刷新名称，`131` 与 `520` 静默。',
    '- 本轮修复仅改 `gayax-web/public/game-app.js` 的九 Zone 资格集合，并让 HUD 载图与 atlas pointer 共用判定。',
    '',
    '## 17 Zone 覆盖矩阵',
    '',
    markdownTable(primaryRows, [
      { key: 'zone', label: 'Zone' },
      { key: 'world', label: '世界' },
      { key: 'route', label: 'E126 规则' },
      { key: 'hud', label: '期望 HUD' },
      { key: 'observed', label: '浏览器观测' },
      { key: 'announcement', label: '公告分支' },
      { key: 'visit', label: '访问' },
    ]),
    '',
    '## 断言',
    '',
    markdownTable(assertionRows, [
      { key: 'name', label: '断言' },
      { key: 'value', label: '结果' },
      { key: 'failure', label: '失败原因' },
    ]),
    '',
    '## 截图与产物',
    '',
    markdownTable(screenshotRows, [
      { key: 'path', label: '文件' },
      { key: 'bytes', label: '字节' },
      { key: 'size', label: '尺寸' },
      { key: 'sha256', label: 'SHA-256' },
    ]),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w058-five-country-hud-map-browser.mjs',
    'node scripts/qa-rf-w058-five-country-hud-map-browser.mjs --write',
    'node scripts/qa-rf-w058-five-country-hud-map-browser.mjs --verify',
    '```',
    '',
    '## 边界与残余',
    '',
    ...report.contract.boundaries.map((boundary) => `- ${boundary}`),
    '',
  ].join('\n');
}

function normalizeManifestFiles(files) {
  return [...files].sort((left, right) => left.path.localeCompare(right.path));
}

export function writeRfW058Artifacts(outputDirectory, report) {
  const resolvedDirectory = path.resolve(outputDirectory);
  fs.mkdirSync(resolvedDirectory, { recursive: true });
  assert.equal(report.schema, RF_W058_BROWSER_SCHEMA, 'report schema');
  assert.equal(report.workItem, RF_W058_WORK_ITEM, 'report work item');
  const reportText = `${JSON.stringify(report, null, 2)}\n`;
  const markdownText = formatRfW058Markdown(report);
  fs.writeFileSync(path.join(resolvedDirectory, REPORT_JSON), reportText, 'utf8');
  fs.writeFileSync(
    path.join(resolvedDirectory, REPORT_MARKDOWN),
    markdownText,
    'utf8',
  );
  const records = [
    fileRecord(REPORT_JSON, Buffer.from(reportText), 'report'),
    fileRecord(REPORT_MARKDOWN, Buffer.from(markdownText), 'markdown'),
  ];
  for (const screenshot of report.screenshots) {
    const screenshotPath = path.join(resolvedDirectory, ...screenshot.path.split('/'));
    const buffer = fs.readFileSync(screenshotPath);
    const record = fileRecord(screenshot.path, buffer, 'screenshot');
    records.push(record);
  }
  const files = normalizeManifestFiles(records);
  const manifest = {
    schema: RF_W058_MANIFEST_SCHEMA,
    workItem: RF_W058_WORK_ITEM,
    round: RF_W058_ROUND,
    date: RF_W058_DATE,
    generatedAt: report.finishedAt ?? new Date().toISOString(),
    selfExcluded: true,
    excludedPaths: [MANIFEST_JSON],
    exactFileSet: [...files.map((entry) => entry.path), MANIFEST_JSON].sort(),
    files,
    pins: {
      source: sourcePins(),
      mapAssets: artifactPins(),
      originalEvidence: report.contract.sourceEvidence.map(sourcePin),
    },
  };
  fs.writeFileSync(
    path.join(resolvedDirectory, MANIFEST_JSON),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  return manifest;
}

function validateReportStructure(report, { requirePassed = true } = {}) {
  const mismatches = [];
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    return ['report is not an object'];
  }
  if (report.schema !== RF_W058_BROWSER_SCHEMA) {
    mismatches.push(`report.schema != ${RF_W058_BROWSER_SCHEMA}`);
  }
  if (report.workItem !== RF_W058_WORK_ITEM) {
    mismatches.push(`report.workItem != ${RF_W058_WORK_ITEM}`);
  }
  if (report.round !== RF_W058_ROUND) {
    mismatches.push(`report.round != ${RF_W058_ROUND}`);
  }
  if (report.date !== RF_W058_DATE) {
    mismatches.push(`report.date != ${RF_W058_DATE}`);
  }
  if (!['passed', 'failed'].includes(report.status)) {
    mismatches.push(`invalid report.status ${report.status}`);
  }
  if (!report.assertions || typeof report.assertions !== 'object') {
    mismatches.push('missing report.assertions');
  } else {
    const names = Object.keys(report.assertions);
    if (names.length !== RF_W058_ASSERTION_NAMES.length) {
      mismatches.push('assertion count mismatch');
    }
    for (const name of RF_W058_ASSERTION_NAMES) {
      if (typeof report.assertions[name] !== 'boolean') {
        mismatches.push(`missing assertion ${name}`);
      }
    }
    const passed = names.filter((name) => report.assertions[name] === true).length;
    if (report.summary?.assertionsPassed !== passed) {
      mismatches.push('summary.assertionsPassed mismatch');
    }
    if (report.summary?.assertionsTotal !== names.length) {
      mismatches.push('summary.assertionsTotal mismatch');
    }
    if (requirePassed) {
      if (report.status !== 'passed') mismatches.push('report status is not passed');
      for (const name of RF_W058_ASSERTION_NAMES) {
        if (report.assertions[name] !== true) {
          mismatches.push(`assertion failed: ${name}`);
        }
      }
    }
  }
  if (!Array.isArray(report.screenshots)) {
    mismatches.push('missing report.screenshots');
  } else if (report.summary?.screenshots !== report.screenshots.length) {
    mismatches.push('summary.screenshots mismatch');
  }
  if (!report.steps?.primaryZones || typeof report.steps.primaryZones !== 'object') {
    mismatches.push('missing primary zone observations');
  } else {
    const covered = RF_W058_ACTIVE_ZONE_IDS.filter(
      (zoneId) => report.steps.primaryZones[zoneId],
    ).length;
    if (requirePassed && covered !== RF_W058_ACTIVE_ZONE_IDS.length) {
      mismatches.push(`primary zone coverage ${covered}/17`);
    }
  }
  const expectedDiagnostics = [
    report.diagnostics?.consoleErrors,
    report.diagnostics?.pageErrors,
    report.diagnostics?.requestFailures,
    report.diagnostics?.unexpectedResponses,
    report.diagnostics?.serverErrors,
  ];
  if (expectedDiagnostics.some((entries) => !Array.isArray(entries))) {
    mismatches.push('diagnostics arrays missing');
  } else if (
    requirePassed
    && expectedDiagnostics.some((entries) => entries.length !== 0)
  ) {
    mismatches.push('diagnostics are not clean');
  }
  if (requirePassed && report.error) {
    mismatches.push('report contains fatal error');
  }
  return mismatches;
}

export function verifyRfW058Artifacts(
  outputDirectory,
  { requirePassed = true } = {},
) {
  const resolvedDirectory = path.resolve(outputDirectory);
  const mismatches = [];
  const manifestPath = path.join(resolvedDirectory, MANIFEST_JSON);
  if (!fs.existsSync(resolvedDirectory)) {
    return {
      valid: false,
      mismatches: [`output directory missing: ${resolvedDirectory}`],
      report: null,
      manifest: null,
      manifestSha256: null,
      exactFileSet: [],
    };
  }
  const rootStat = fs.lstatSync(resolvedDirectory);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    return {
      valid: false,
      mismatches: ['output path is not a regular directory'],
      report: null,
      manifest: null,
      manifestSha256: null,
      exactFileSet: [],
    };
  }
  if (!fs.existsSync(manifestPath)) {
    mismatches.push(`missing ${MANIFEST_JSON}`);
  }
  let manifest = null;
  let manifestSha256 = null;
  let report = null;
  if (fs.existsSync(manifestPath)) {
    const manifestStat = fs.lstatSync(manifestPath);
    if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
      mismatches.push('manifest is not a regular file');
    }
    const manifestBuffer = fs.readFileSync(manifestPath);
    manifestSha256 = sha256(manifestBuffer);
    try {
      manifest = JSON.parse(manifestBuffer.toString('utf8'));
    } catch (error) {
      mismatches.push(`manifest JSON invalid: ${error?.message ?? error}`);
    }
  }
  const entries = fs.readdirSync(resolvedDirectory, { withFileTypes: true })
    .map((entry) => ({
      name: entry.name,
      file: entry.isFile(),
      directory: entry.isDirectory(),
      symbolicLink: entry.isSymbolicLink(),
    }));
  const exactFileSet = entries.map((entry) => entry.name).sort();
  for (const entry of entries) {
    if (!entry.file || entry.symbolicLink) {
      mismatches.push(`non-regular output entry: ${entry.name}`);
    }
  }
  if (manifest) {
    if (manifest.schema !== RF_W058_MANIFEST_SCHEMA) {
      mismatches.push(`manifest.schema != ${RF_W058_MANIFEST_SCHEMA}`);
    }
    if (manifest.workItem !== RF_W058_WORK_ITEM) {
      mismatches.push(`manifest.workItem != ${RF_W058_WORK_ITEM}`);
    }
    if (manifest.round !== RF_W058_ROUND) {
      mismatches.push(`manifest.round != ${RF_W058_ROUND}`);
    }
    if (manifest.selfExcluded !== true) {
      mismatches.push('manifest must be selfExcluded');
    }
    if (
      JSON.stringify(manifest.excludedPaths) !== JSON.stringify([MANIFEST_JSON])
    ) {
      mismatches.push('manifest excludedPaths mismatch');
    }
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
      mismatches.push('manifest.files missing');
    } else {
      const manifestPaths = manifest.files.map((entry) => entry.path);
      const expectedSet = [...manifestPaths, MANIFEST_JSON].sort();
      if (JSON.stringify(expectedSet) !== JSON.stringify(exactFileSet)) {
        mismatches.push('exact output file set mismatch');
      }
      if (JSON.stringify(expectedSet) !== JSON.stringify(manifest.exactFileSet)) {
        mismatches.push('manifest.exactFileSet mismatch');
      }
      for (const entry of manifest.files) {
        const filePath = path.join(resolvedDirectory, ...entry.path.split('/'));
        if (!fs.existsSync(filePath)) {
          mismatches.push(`missing manifest file ${entry.path}`);
          continue;
        }
        const buffer = fs.readFileSync(filePath);
        if (buffer.length !== entry.bytes) {
          mismatches.push(`byte mismatch ${entry.path}`);
        }
        if (sha256(buffer) !== entry.sha256) {
          mismatches.push(`sha256 mismatch ${entry.path}`);
        }
        if (entry.kind === 'screenshot') {
          const dimensions = pngDimensions(buffer);
          if (
            !dimensions
            || dimensions.width !== entry.width
            || dimensions.height !== entry.height
            || dimensions.width !== RF_W058_BROWSER_VIEWPORT.width
            || dimensions.height !== RF_W058_BROWSER_VIEWPORT.height
          ) {
            mismatches.push(`screenshot dimension mismatch ${entry.path}`);
          }
        }
      }
      const reportRecord = manifest.files.find(
        (entry) => entry.path === REPORT_JSON,
      );
      if (!reportRecord) {
        mismatches.push('manifest missing report.json');
      } else {
        try {
          report = JSON.parse(
            fs.readFileSync(
              path.join(resolvedDirectory, REPORT_JSON),
              'utf8',
            ),
          );
          mismatches.push(...validateReportStructure(report, { requirePassed }));
        } catch (error) {
          mismatches.push(`report JSON invalid: ${error?.message ?? error}`);
        }
      }
      if (report && Array.isArray(report.screenshots)) {
        const screenshotManifest = manifest.files.filter(
          (entry) => entry.kind === 'screenshot',
        );
        if (screenshotManifest.length !== report.screenshots.length) {
          mismatches.push('manifest/report screenshot count mismatch');
        }
        for (const screenshot of report.screenshots) {
          const pinned = screenshotManifest.find(
            (entry) => entry.path === screenshot.path,
          );
          if (!pinned) {
            mismatches.push(`manifest missing screenshot ${screenshot.path}`);
            continue;
          }
          if (
            pinned.bytes !== screenshot.bytes
            || pinned.sha256 !== screenshot.sha256
            || pinned.width !== screenshot.width
            || pinned.height !== screenshot.height
          ) {
            mismatches.push(`screenshot metadata mismatch ${screenshot.path}`);
          }
        }
      }
    }
    if (JSON.stringify(manifest.pins?.mapAssets) !== JSON.stringify(artifactPins())) {
      mismatches.push('manifest map asset pins mismatch');
    }
  }
  return {
    valid: mismatches.length === 0,
    mismatches,
    report,
    manifest,
    manifestSha256,
    exactFileSet,
  };
}

function cleanupDirectory(directory) {
  if (!fs.existsSync(directory)) return;
  const resolved = path.resolve(directory);
  const stat = fs.lstatSync(resolved);
  assert.equal(stat.isDirectory(), true, `${resolved} is not a directory`);
  assert.equal(stat.isSymbolicLink(), false, `${resolved} is a symlink`);
  for (const entry of fs.readdirSync(resolved)) {
    fs.rmSync(path.join(resolved, entry), { recursive: true, force: true });
  }
  fs.rmdirSync(resolved);
}

function createStagingDirectory(targetDirectory) {
  const resolvedTarget = path.resolve(targetDirectory);
  const parent = path.dirname(resolvedTarget);
  fs.mkdirSync(parent, { recursive: true });
  const suffix = `${process.pid}-${Date.now()}-${randomBytes(4).toString('hex')}`;
  return fs.mkdtempSync(path.join(parent, `.w058-stage-${suffix}-`));
}

function publishStagingDirectory(stagingDirectory, targetDirectory) {
  const resolvedTarget = path.resolve(targetDirectory);
  const parent = path.dirname(resolvedTarget);
  let backupDirectory = null;
  if (fs.existsSync(resolvedTarget)) {
    const stat = fs.lstatSync(resolvedTarget);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error('refusing to replace non-directory output target');
    }
    backupDirectory = path.join(
      parent,
      `.w058-backup-${process.pid}-${Date.now()}-${randomBytes(4).toString('hex')}`,
    );
    fs.renameSync(resolvedTarget, backupDirectory);
  }
  try {
    fs.renameSync(stagingDirectory, resolvedTarget);
    if (backupDirectory) {
      fs.rmSync(backupDirectory, { recursive: true, force: true });
    }
  } catch (error) {
    if (
      backupDirectory
      && fs.existsSync(backupDirectory)
      && !fs.existsSync(resolvedTarget)
    ) {
      fs.renameSync(backupDirectory, resolvedTarget);
    }
    throw error;
  }
}

export function parseRfW058Args(argv = []) {
  if (!Array.isArray(argv)) throw new TypeError('argv must be an array');
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w058-five-country-hud-map-browser.mjs [--write|--verify|--help]',
    '',
    '  --write   在隔离内存库和独立 Chrome 中真实巡访 17 Zone，原子替换见证输出目录',
    '  --verify  只读核对当前输出目录的 exact-set、manifest、报告与截图哈希（默认）',
    '  --help    显示帮助',
    '',
  ].join('\n');
}

function formatVerifySummary(verification) {
  const { report, manifestSha256 } = verification;
  return [
    '[qa-rf-w058-five-country-hud-map-browser] verify-match',
    `status=${report.status}`,
    `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
    `zones=${report.summary.zonesCovered}/17`,
    `visits=${report.summary.visits}`,
    `screenshots=${report.summary.screenshots}`,
    `diagnostics=${report.summary.browserConsoleErrors}/${report.summary.browserPageErrors}/${report.summary.requestFailures}/${report.summary.failedResponses}/${report.summary.serverErrors}`,
    `files=${verification.exactFileSet.length}`,
    `manifest.sha256=${manifestSha256}`,
    '',
  ].join('\n');
}

function formatWriteSummary(report, manifestSha256, exactFileCount) {
  return [
    '[qa-rf-w058-five-country-hud-map-browser] written',
    `status=${report.status}`,
    `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
    `zones=${report.summary.zonesCovered}/17`,
    `visits=${report.summary.visits}`,
    `screenshots=${report.summary.screenshots}`,
    `diagnostics=${report.summary.browserConsoleErrors}/${report.summary.browserPageErrors}/${report.summary.requestFailures}/${report.summary.failedResponses}/${report.summary.serverErrors}`,
    `files=${exactFileCount}`,
    `manifest.sha256=${manifestSha256}`,
    '',
  ].join('\n');
}

async function api(baseUrl, pathname, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  return { status: response.status, data };
}

function installRfW058BrowserInstrumentation() {
  if (window.__rfW058Instrumented) return;
  window.__rfW058Instrumented = true;
  window.__rfW058 = {
    announcementHistory: [],
    toastHistory: [],
    classicTitleHistory: [],
    chatHistory: [],
    mapImageSources: [],
  };

  const NativeImage = window.Image;
  const srcDescriptor = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    'src',
  );
  window.Image = new Proxy(NativeImage, {
    construct(target, args) {
      const image = Reflect.construct(target, args);
      const record = {
        rawSrc: '',
        path: null,
        at: 0,
        loaded: false,
        error: false,
        naturalWidth: 0,
        naturalHeight: 0,
      };
      Object.defineProperty(image, 'src', {
        configurable: true,
        enumerable: true,
        get() {
          return srcDescriptor.get.call(image);
        },
        set(value) {
          const raw = String(value);
          record.rawSrc = raw;
          record.at = Number(performance.now().toFixed(2));
          try {
            const resolved = new URL(raw, location.href);
            const match = resolved.pathname.match(
              /^\/map-(ge|es|el|fr|ep)\.png$/,
            );
            if (match) {
              record.path = resolved.pathname;
              window.__rfW058.mapImageSources.push(record);
            }
          } catch {}
          srcDescriptor.set.call(image, raw);
        },
      });
      image.addEventListener('load', () => {
        record.loaded = true;
        record.naturalWidth = image.naturalWidth;
        record.naturalHeight = image.naturalHeight;
      });
      image.addEventListener('error', () => {
        record.error = true;
      });
      return image;
    },
  });

  const readAnnouncement = () => {
    const live = document.querySelector('#zoneAnnouncement');
    if (!live) return null;
    return {
      text: live.textContent?.trim() ?? '',
      visible: live.classList.contains('is-visible'),
      zoneId: live.dataset.zoneId ?? null,
      mode: live.dataset.mode ?? null,
      branch: live.dataset.zoneAnnouncementBranch ?? null,
      changed: live.dataset.zoneAnnouncementChanged ?? null,
      suppressed: live.dataset.zoneAnnouncementSuppressed ?? null,
      name: live.dataset.zoneAnnouncementName ?? null,
    };
  };
  const recordToast = () => {
    const toast = document.querySelector('#toast');
    if (!toast) return;
    const text = toast.textContent?.trim() ?? '';
    if (!text) return;
    const visible = toast.classList.contains('is-visible');
    const last = window.__rfW058.toastHistory.at(-1);
    if (last?.text === text && last?.visible === visible) return;
    window.__rfW058.toastHistory.push({
      text,
      visible,
      at: Number(performance.now().toFixed(2)),
    });
  };
  const recordAnnouncement = () => {
    const current = readAnnouncement();
    if (!current) return;
    const last = window.__rfW058.announcementHistory.at(-1);
    if (
      last
      && last.text === current.text
      && last.visible === current.visible
      && last.zoneId === current.zoneId
      && last.mode === current.mode
      && last.branch === current.branch
      && last.changed === current.changed
      && last.suppressed === current.suppressed
      && last.name === current.name
    ) {
      return;
    }
    window.__rfW058.announcementHistory.push({
      ...current,
      at: Number(performance.now().toFixed(2)),
    });
  };
  for (const [eventName, type] of [
    ['rf-w044:classic-title-play', 'play'],
    ['rf-w044:classic-title-step', 'step'],
    ['rf-w044:classic-title-complete', 'complete'],
    ['rf-w044:classic-title-cancel', 'cancel'],
    ['rf-w044:classic-title-error', 'error'],
  ]) {
    document.addEventListener(eventName, (event) => {
      const detail = event.detail ?? {};
      window.__rfW058.classicTitleHistory.push({
        type,
        name: detail.name ?? detail.plan?.name ?? null,
        runId: detail.runId ?? null,
        reason: detail.reason ?? null,
        message: detail.message ?? null,
        at: Number(performance.now().toFixed(2)),
      });
    }, true);
  }
  document.addEventListener('DOMContentLoaded', () => {
    recordToast();
    recordAnnouncement();
    const recordChatNode = (node) => {
      if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
      const lines = node.matches('.chat-line')
        ? [node]
        : Array.from(node.querySelectorAll('.chat-line'));
      for (const line of lines) {
        window.__rfW058.chatHistory.push({
          text: line.textContent?.trim() ?? '',
          at: Number(performance.now().toFixed(2)),
        });
      }
    };
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) recordChatNode(node);
      }
      recordToast();
      recordAnnouncement();
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        'class',
        'data-zone-id',
        'data-mode',
        'data-zone-announcement-branch',
        'data-zone-announcement-changed',
        'data-zone-announcement-suppressed',
        'data-zone-announcement-name',
      ],
    });
  }, { once: true });
}

function readWsPayload(event) {
  try {
    const raw = Buffer.isBuffer(event.payload)
      ? event.payload.toString('utf8')
      : String(event.payload ?? '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function attachDiagnostics(page, diagnostics, websocketMessages, mapNetwork) {
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    if (/^\/map-(ge|es|el|fr|ep)\.png$/.test(pathname)) {
      mapNetwork.mapRequests.push(pathname);
      diagnostics.mapAssetRequests.push(pathname);
    }
    if (/^\/base[^/]*\.(png|dds)$/i.test(pathname)) {
      mapNetwork.baseRequests.push(pathname);
      diagnostics.baseAssetRequests.push(pathname);
    }
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        method: response.request().method(),
        url: response.url(),
        path: pathname,
        status: response.status(),
      });
    }
    if (/^\/map-(ge|es|el|fr|ep)\.png$/.test(pathname)) {
      mapNetwork.mapResponses.push({
        path: pathname,
        status: response.status(),
        contentType: response.headers()['content-type'] ?? null,
      });
      diagnostics.mapAssetResponses.push({
        path: pathname,
        status: response.status(),
        contentType: response.headers()['content-type'] ?? null,
      });
    }
  });
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/ws')) return;
    socket.on('framereceived', (event) => {
      const message = readWsPayload(event);
      if (!message || message.v !== 1) return;
      if (
        message.type !== 'session.ready'
        && message.type !== 'travel.arrived'
      ) {
        return;
      }
      const payload = message.payload ?? {};
      const authority = payload.zoneAnnouncementAuthority ?? null;
      websocketMessages.push({
        sequence: websocketMessages.length,
        type: message.type,
        worldId: payload.world?.id != null ? String(payload.world.id) : null,
        worldName: payload.world?.name ?? null,
        selfId: payload.selfId != null ? String(payload.selfId) : null,
        authority: authority ? {
          schema: authority.schema ?? null,
          locationRecordCount: Array.isArray(authority.locationRecords)
            ? authority.locationRecords.length
            : null,
          zoneRecordCount: Array.isArray(authority.zones)
            ? authority.zones.length
            : null,
          currentZoneId: authority.currentZone?.id != null
            ? String(authority.currentZone.id)
            : authority.currentZoneId != null
              ? String(authority.currentZoneId)
              : null,
        } : null,
      });
    });
  });
}

function classifyDiagnostics(diagnostics, serverErrors) {
  const unexpectedResponses = diagnostics.failedResponses.filter(
    (entry) => !(entry.method === 'GET' && entry.status === 304),
  );
  return {
    ...diagnostics,
    unexpectedResponses,
    serverErrors: [...serverErrors],
    clean: diagnostics.consoleErrors.length === 0
      && diagnostics.pageErrors.length === 0
      && diagnostics.requestFailures.length === 0
      && unexpectedResponses.length === 0
      && serverErrors.length === 0,
  };
}

async function captureMarkers(page) {
  return page.evaluate((historyMarkers) => Object.fromEntries(
    Object.entries(historyMarkers).map(([marker, collection]) => [
      marker,
      window.__rfW058?.[collection]?.length ?? 0,
    ]),
  ), RF_W058_HISTORY_MARKERS);
}

async function readBrowserObservation(page, markers = null) {
  return page.evaluate(({ marker, datasetKeys, hudKeys, historyMarkers }) => {
    const live = document.querySelector('#zoneAnnouncement');
    const canvas = document.querySelector('#zoneMapCanvas');
    const drawer = document.querySelector('#utilityDrawer');
    const classic = document.querySelector('#classicZoneTitle');
    const liveDataset = live?.dataset ? { ...live.dataset } : {};
    const canvasDataset = canvas?.dataset ? { ...canvas.dataset } : {};
    const classicDataset = classic?.dataset ? { ...classic.dataset } : {};
    const histories = Object.fromEntries(
      Object.entries(historyMarkers).map(([alias, collection]) => {
        const source = window.__rfW058?.[collection] ?? [];
        return [
          alias,
          marker ? source.slice(marker[alias] ?? 0) : source.slice(),
        ];
      }),
    );
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      title: document.querySelector('#zoneMapTitle')?.textContent?.trim() ?? '',
      source: document.querySelector('#zoneMapSource')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      ariaLabel: canvas?.getAttribute('aria-label') ?? '',
      canvas: {
        width: canvas?.width ?? 0,
        height: canvas?.height ?? 0,
        dataset: canvasDataset,
      },
      announcement: {
        text: live?.textContent?.trim() ?? '',
        visible: Boolean(live?.classList.contains('is-visible')),
        dataset: liveDataset,
        datasetPresence: Object.fromEntries(
          datasetKeys.map((key) => [key, Object.hasOwn(liveDataset, key)]),
        ),
      },
      classicTitle: {
        hidden: classic?.hidden ?? true,
        visible: Boolean(classic?.classList.contains('is-visible')),
        text: document.querySelector('#classicZoneTitleText')?.textContent?.trim() ?? '',
        dataset: classicDataset,
      },
      drawer: {
        visible: Boolean(drawer && !drawer.hidden),
        hidden: drawer?.hidden ?? true,
        activePanel: drawer?.dataset.activePanel ?? null,
        title: document.querySelector('#utilityDrawerTitle')?.textContent?.trim() ?? '',
        openButtonExpanded:
          document.querySelector('#zoneMapOpenButton')?.getAttribute('aria-expanded') ?? null,
        currentName:
          document.querySelector('.travel-current strong')?.textContent?.trim() ?? '',
        destinations: Array.from(
          document.querySelectorAll('.travel-destination button[data-travel-world]'),
        ).map((button) => button.dataset.travelWorld),
        atlas: {
          present: Boolean(document.querySelector('.region-atlas')),
          header: document.querySelector('.region-atlas header strong')?.textContent?.trim() ?? '',
          region: document.querySelector('.atlas-image')?.dataset.region ?? null,
          imageSrc: document.querySelector('.atlas-image img')?.getAttribute('src') ?? null,
          imageComplete: Boolean(
            document.querySelector('.atlas-image img')?.complete
            && document.querySelector('.atlas-image img')?.naturalWidth,
          ),
          imageNaturalWidth:
            document.querySelector('.atlas-image img')?.naturalWidth ?? 0,
          imageNaturalHeight:
            document.querySelector('.atlas-image img')?.naturalHeight ?? 0,
          zoomDisabled:
            document.querySelector('.region-atlas header button')?.disabled ?? null,
          pointerCount: document.querySelectorAll('.atlas-image .atlas-pointer').length,
          pointerHidden:
            document.querySelector('.atlas-image .atlas-pointer')?.hidden ?? null,
          pointerLeft:
            document.querySelector('.atlas-image .atlas-pointer')?.style.left ?? null,
          pointerTop:
            document.querySelector('.atlas-image .atlas-pointer')?.style.top ?? null,
          pointerTransform:
            document.querySelector('.atlas-image .atlas-pointer')?.style.transform ?? null,
        },
      },
      chatText: document.querySelector('#chatMessages')?.innerText ?? '',
      toast: {
        text: document.querySelector('#toast')?.textContent?.trim() ?? '',
        visible: Boolean(document.querySelector('#toast')?.classList.contains('is-visible')),
      },
      histories,
      mapImageSources: histories.mapImageSources,
      hudDatasetKeysPresent: Object.fromEntries(
        hudKeys.map((key) => [key, Object.hasOwn(canvasDataset, key)]),
      ),
    };
  }, {
    marker: markers,
    datasetKeys: ANNOUNCEMENT_DATASET_KEYS,
    hudKeys: HUD_DATASET_KEYS,
    historyMarkers: RF_W058_HISTORY_MARKERS,
  });
}

async function waitForArrival(page, zoneId, expectedMode, minimumGeneration) {
  await page.waitForFunction(({ expectedZoneId, mode, minGeneration }) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const live = document.querySelector('#zoneAnnouncement');
    return String(canvas?.dataset.zoneId ?? '') === expectedZoneId
      && Number(canvas?.dataset.zoneMapGeneration ?? 0) > minGeneration
      && String(live?.dataset.zoneId ?? '') === expectedZoneId
      && String(live?.dataset.mode ?? '') === mode;
  }, {
    expectedZoneId: zoneId,
    mode: expectedMode,
    minGeneration: minimumGeneration,
  }, { timeout: 90_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
  await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 30_000 });
  await page.waitForTimeout(120);
}

async function waitForExpectedHud(page, expected) {
  if (expected.eligible) {
    await page.waitForFunction(({ region }) => {
      const canvas = document.querySelector('#zoneMapCanvas');
      return canvas?.dataset.mapKind === 'regional-map'
        && canvas?.dataset.region === region
        && canvas?.dataset.pointerProjection === 'regional-image';
    }, { region: expected.regionZoneId }, { timeout: 15_000 }).catch(() => {});
  } else {
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#zoneMapCanvas');
      return canvas?.dataset.mapKind === 'main-map'
        && canvas?.dataset.pointerProjection === 'modern-y-down-fit';
    }, undefined, { timeout: 5_000 }).catch(() => {});
  }
  await page.waitForTimeout(240);
}

async function captureScreenshot(
  page,
  outputDirectory,
  screenshots,
  name,
) {
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath });
  const dimensions = pngDimensions(buffer);
  assert.deepEqual(dimensions, {
    width: RF_W058_BROWSER_VIEWPORT.width,
    height: RF_W058_BROWSER_VIEWPORT.height,
  });
  assert.ok(
    buffer.length >= MINIMUM_SCREENSHOT_BYTES,
    `${relativePath} too small: ${buffer.length}`,
  );
  const record = {
    name,
    path: relativePath,
    bytes: buffer.length,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(buffer),
  };
  screenshots.push(record);
  return record;
}

function mapImageRecords(records) {
  return records.filter((entry) => typeof entry.path === 'string');
}

async function openWorldDrawerWithM(page) {
  const wasOpen = await page.locator('#utilityDrawer').isVisible().catch(() => false);
  if (!wasOpen) {
    await page.keyboard.press('m');
  }
  await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForFunction(() => (
    document.querySelector('#utilityDrawer')?.dataset.activePanel === 'world'
  ), undefined, { timeout: 10_000 });
}

async function waitForAtlasReady(page, expected) {
  if (!expected.atlasRegionZoneId) {
    await page.waitForFunction(
      () => !document.querySelector('.region-atlas'),
      undefined,
      { timeout: 8_000 },
    ).catch(() => {});
    await page.waitForTimeout(180);
    return;
  }
  const regionSpec = RF_W058_REGION_SPECS[expected.atlasRegionZoneId];
  const asset = RF_W058_MAP_ASSETS[expected.atlasMapCode];
  const waitForZoomReady = () => page.waitForFunction(({
    regionName,
    imagePath,
    width,
    height,
  }) => {
    const section = document.querySelector('.region-atlas');
    const header = section?.querySelector('header strong')?.textContent?.trim();
    const image = section?.querySelector('.atlas-image img');
    const zoom = section?.querySelector('header button');
    return Boolean(
      section
      && header === regionName
      && image?.getAttribute('src') === imagePath
      && image.complete
      && image.naturalWidth === width
      && image.naturalHeight === height
      && zoom
      && zoom.hidden === false
      && zoom.disabled === false,
    );
  }, {
    regionName: regionSpec.name,
    imagePath: expected.atlasMapPath,
    width: asset.width,
    height: asset.height,
  }, { timeout: 4_000 });
  await waitForZoomReady().catch(async () => {
    await page.waitForTimeout(200);
    await waitForZoomReady().catch(() => {});
  });
  if (expected.eligible) {
    await page.waitForFunction(() => {
      const pointer = document.querySelector('.atlas-image .atlas-pointer');
      return Boolean(pointer && pointer.hidden === false);
    }, undefined, { timeout: 8_000 }).catch(() => {});
  } else {
    await page.waitForTimeout(180);
  }
}

async function closeWorldDrawerWithM(page) {
  await page.keyboard.press('m');
  await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 15_000 });
  await page.waitForFunction(() => (
    document.querySelector('#zoneMapOpenButton')?.getAttribute('aria-expanded') === 'false'
  ), undefined, { timeout: 8_000 });
}

async function inspectPrimaryVisit({
  page,
  expected,
  mode,
  previousZoneId,
  arrivalMarkers,
  outputDirectory,
  screenshots,
  sequence,
}) {
  const arrival = await readBrowserObservation(page, arrivalMarkers);
  const hudMapImages = mapImageRecords(arrival.mapImageSources);
  const screenshot = await captureScreenshot(
    page,
    outputDirectory,
    screenshots,
    `rf-w058-zone-${expected.zoneId}-hud`,
  );

  const atlasMarkers = await captureMarkers(page);
  await openWorldDrawerWithM(page);
  await waitForAtlasReady(page, expected);
  const drawerObservation = await readBrowserObservation(page, atlasMarkers);
  const atlasMapImages = mapImageRecords(drawerObservation.mapImageSources);
  let drawerScreenshot = null;
  if (expected.zoneId === '520') {
    drawerScreenshot = await captureScreenshot(
      page,
      outputDirectory,
      screenshots,
      'rf-w058-zone-520-m-drawer',
    );
  }
  if (expected.zoneId === '221') {
    drawerScreenshot = await captureScreenshot(
      page,
      outputDirectory,
      screenshots,
      'rf-w058-zone-221-excluded-m-drawer',
    );
  }
  await closeWorldDrawerWithM(page);
  const afterClose = await readBrowserObservation(page);

  return {
    sequence,
    zoneId: expected.zoneId,
    worldName: expected.worldName,
    mode,
    primary: true,
    previousZoneId,
    expected,
    actual: {
      hud: {
        worldName: arrival.worldName,
        title: arrival.title,
        source: arrival.source,
        coords: arrival.coords,
        ariaLabel: arrival.ariaLabel,
        canvas: arrival.canvas,
        announcement: arrival.announcement,
        classicTitle: arrival.classicTitle,
        chatText: arrival.chatText,
        toast: arrival.toast,
        announcementHistory: arrival.histories.announcement,
        toastHistory: arrival.histories.toast,
        classicTitleHistory: arrival.histories.classicTitle,
        chatHistory: arrival.histories.chat,
      },
      hudMapImages,
      drawer: {
        observation: drawerObservation.drawer,
        hudWhileOpen: {
          ariaLabel: drawerObservation.ariaLabel,
          canvas: drawerObservation.canvas,
          source: drawerObservation.source,
        },
        mapImages: atlasMapImages,
      },
      hudAfterClose: {
        ariaLabel: afterClose.ariaLabel,
        canvas: afterClose.canvas,
        source: afterClose.source,
        drawer: afterClose.drawer,
      },
      screenshot,
      drawerScreenshot,
    },
  };
}

async function inspectTransitVisit({
  page,
  expected,
  mode,
  previousZoneId,
  arrivalMarkers,
  sequence,
}) {
  const arrival = await readBrowserObservation(page, arrivalMarkers);
  return {
    sequence,
    zoneId: expected.zoneId,
    worldName: expected.worldName,
    mode,
    primary: false,
    previousZoneId,
    expected,
    actual: {
      hud: {
        worldName: arrival.worldName,
        title: arrival.title,
        source: arrival.source,
        coords: arrival.coords,
        ariaLabel: arrival.ariaLabel,
        canvas: arrival.canvas,
        announcement: arrival.announcement,
        classicTitle: arrival.classicTitle,
        chatText: arrival.chatText,
        toast: arrival.toast,
        announcementHistory: arrival.histories.announcement,
        toastHistory: arrival.histories.toast,
        classicTitleHistory: arrival.histories.classicTitle,
        chatHistory: arrival.histories.chat,
      },
      hudMapImages: mapImageRecords(arrival.mapImageSources),
      drawer: null,
      screenshot: null,
    },
  };
}

async function enterCharacter(page, character, generationBefore) {
  const card = page.locator('#characterList .character-card').filter({
    hasText: character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  const characterId = await card.getAttribute('data-character-id');
  assert.ok(characterId, `missing character id for ${character.name}`);
  const markers = await captureMarkers(page);
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
  try {
    await waitForArrival(page, character.zoneId, 'initial', generationBefore);
  } catch (error) {
    const state = await readBrowserObservation(page).catch(() => null);
    throw new Error(
      `enter ${character.zoneId} initial arrival failed: ${error.message}; `
      + `state=${JSON.stringify({
        worldName: state?.worldName,
        canvas: state?.canvas.dataset,
        announcement: state?.announcement.dataset,
      })}`,
    );
  }
  return { characterId, markers };
}

async function travelTo(page, fromZoneId, toZoneId, generationBefore) {
  assert.ok(
    getTravelNeighbors(fromZoneId).some((neighbor) => (
      String(neighbor.id) === String(toZoneId)
    )),
    `${fromZoneId} is not adjacent to ${toZoneId}`,
  );
  await openWorldDrawerWithM(page);
  const expectedFrom = expectedZoneDefinition(fromZoneId);
  await waitForAtlasReady(page, expectedFrom);
  await page.waitForTimeout(120);
  const button = page.locator(
    `.travel-destination button[data-travel-world="${toZoneId}"]:not([disabled])`,
  ).first();
  await button.waitFor({ state: 'visible', timeout: 15_000 });
  const ticketRequirementLabel = await button.locator('..').textContent();
  const markers = await captureMarkers(page);
  await button.click();
  try {
    await waitForArrival(page, toZoneId, 'travel', generationBefore);
  } catch (error) {
    const state = await readBrowserObservation(page).catch(() => null);
    throw new Error(
      `travel ${fromZoneId}->${toZoneId} arrival failed: ${error.message}; `
      + `state=${JSON.stringify({
        worldName: state?.worldName,
        canvas: state?.canvas.dataset,
        announcement: state?.announcement.dataset,
        toast: state?.toast,
      })}`,
    );
  }
  return { markers, ticketRequirementLabel };
}

async function leaveWorld(page) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({ state: 'visible', timeout: 10_000 });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('#gameView').waitFor({ state: 'hidden', timeout: 30_000 });
  await page.waitForFunction(({ announcementKeys, hudKeys }) => {
    const live = document.querySelector('#zoneAnnouncement');
    const canvas = document.querySelector('#zoneMapCanvas');
    const classic = document.querySelector('#classicZoneTitle');
    const classicText = document.querySelector('#classicZoneTitleText');
    return Boolean(
      live
      && canvas
      && classic
      && classicText
      && live.textContent === ''
      && !live.classList.contains('is-visible')
      && announcementKeys.every((key) => !Object.hasOwn(live.dataset, key))
      && hudKeys.every((key) => !Object.hasOwn(canvas.dataset, key))
      && classic.hidden
      && classicText.textContent === ''
      && Object.keys(classic.dataset).length === 0,
    );
  }, {
    announcementKeys: ANNOUNCEMENT_DATASET_KEYS,
    hudKeys: HUD_DATASET_KEYS,
  }, { timeout: 10_000 });
  return readBrowserObservation(page);
}

async function fetchMapAssets(baseUrl) {
  const records = [];
  for (const [code, asset] of Object.entries(RF_W058_MAP_ASSETS)) {
    const response = await fetch(`${baseUrl}${asset.path}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    const dimensions = pngDimensions(buffer);
    records.push({
      code,
      path: asset.path,
      status: response.status,
      contentType: response.headers.get('content-type'),
      bytes: buffer.length,
      sha256: sha256(buffer),
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
      expected: { ...asset },
    });
  }
  return records;
}

function primaryVisit(report, zoneId) {
  const visit = report.steps.primaryZones[zoneId];
  assert.ok(visit, `missing primary visit ${zoneId}`);
  return visit;
}

function assertHudRoute(visit) {
  const { expected, actual } = visit;
  const hud = actual.hud;
  const canvas = hud.canvas.dataset;
  assert.equal(hud.worldName, expected.worldName, `${expected.zoneId} world`);
  assert.equal(hud.title, expected.title, `${expected.zoneId} title`);
  assert.equal(canvas.zoneId, expected.zoneId, `${expected.zoneId} zoneId`);
  assert.equal(
    canvas.mapKind,
    expected.eligible ? 'regional-map' : 'main-map',
    `${expected.zoneId} mapKind`,
  );
  assert.equal(
    canvas.region ?? null,
    expected.eligible ? expected.regionZoneId : null,
    `${expected.zoneId} region`,
  );
  assert.equal(hud.source, expected.sourceLabel, `${expected.zoneId} source`);
  assert.equal(
    canvas.pointerProjection,
    expected.eligible ? 'regional-image' : 'modern-y-down-fit',
    `${expected.zoneId} pointerProjection`,
  );
  assert.equal(
    canvas.mapCoverage,
    expected.eligible ? '1.000' : '0.000',
    `${expected.zoneId} mapCoverage`,
  );
  assert.equal(
    canvas.baseMapLayers,
    expected.eligible ? '1' : '0',
    `${expected.zoneId} baseMapLayers`,
  );
  assert.equal(
    canvas.terrainFallback,
    expected.eligible ? 'false' : 'true',
    `${expected.zoneId} terrainFallback`,
  );
  const expectedAria = expected.eligible
    ? `${expected.sourceLabel}全图，${expected.title}`
    : `当前区域主地图：${expected.title}。区域地形图。`;
  assert.equal(hud.ariaLabel, expectedAria, `${expected.zoneId} aria-label`);
  assert.deepEqual(
    actual.hudMapImages.map((entry) => entry.path),
    expected.mapPath ? [expected.mapPath] : [],
    `${expected.zoneId} HUD map image`,
  );
  if (expected.mapPath) {
    const record = actual.hudMapImages[0];
    assert.equal(record.loaded, true, `${expected.zoneId} map image loaded`);
    assert.equal(record.error, false, `${expected.zoneId} map image error`);
    const asset = RF_W058_MAP_ASSETS[expected.mapCode];
    assert.equal(record.naturalWidth, asset.width, `${expected.zoneId} image width`);
    assert.equal(record.naturalHeight, asset.height, `${expected.zoneId} image height`);
  }
}

function assertAtlasRoute(visit) {
  const { expected, actual } = visit;
  const drawer = actual.drawer.observation;
  const atlas = drawer.atlas;
  assert.equal(drawer.visible, true, `${expected.zoneId} drawer visible`);
  assert.equal(drawer.activePanel, 'world', `${expected.zoneId} active panel`);
  assert.equal(drawer.title, '世界地图', `${expected.zoneId} drawer title`);
  assert.equal(drawer.openButtonExpanded, 'true', `${expected.zoneId} M expanded`);
  assert.equal(drawer.currentName, expected.worldName, `${expected.zoneId} current`);
  assert.deepEqual(
    [...drawer.destinations].sort(),
    getTravelNeighbors(expected.zoneId).map((entry) => String(entry.id)).sort(),
    `${expected.zoneId} travel neighbors`,
  );
  assert.equal(
    atlas.present,
    Boolean(expected.atlasRegionZoneId),
    `${expected.zoneId} atlas presence`,
  );
  assert.deepEqual(
    actual.drawer.mapImages.map((entry) => entry.path),
    expected.atlasMapPath ? [expected.atlasMapPath] : [],
    `${expected.zoneId} atlas map image`,
  );
  if (expected.atlasRegionZoneId) {
    const regionSpec = RF_W058_REGION_SPECS[expected.atlasRegionZoneId];
    const asset = RF_W058_MAP_ASSETS[regionSpec.mapCode];
    assert.equal(atlas.region, expected.atlasRegionZoneId, `${expected.zoneId} atlas region`);
    assert.equal(atlas.header, regionSpec.name, `${expected.zoneId} atlas header`);
    assert.equal(atlas.imageSrc, asset.path, `${expected.zoneId} atlas src`);
    assert.equal(atlas.imageComplete, true, `${expected.zoneId} atlas image complete`);
    assert.equal(atlas.imageNaturalWidth, asset.width, `${expected.zoneId} atlas width`);
    assert.equal(atlas.imageNaturalHeight, asset.height, `${expected.zoneId} atlas height`);
    assert.equal(atlas.zoomDisabled, false, `${expected.zoneId} atlas zoom enabled`);
    const record = actual.drawer.mapImages[0];
    assert.ok(record, `${expected.zoneId} atlas image construct missing`);
    assert.equal(record.loaded, true, `${expected.zoneId} atlas image loaded`);
    assert.equal(record.naturalWidth, asset.width, `${expected.zoneId} atlas construct width`);
    assert.equal(record.naturalHeight, asset.height, `${expected.zoneId} atlas construct height`);
  }
  assert.equal(
    atlas.pointerCount,
    expected.eligible ? 1 : 0,
    `${expected.zoneId} atlas pointer count`,
  );
  if (expected.eligible) {
    assert.equal(atlas.pointerHidden, false, `${expected.zoneId} atlas pointer hidden`);
    close(
      Number.parseFloat(atlas.pointerLeft),
      expected.canvasPoint.imageX,
      1e-4,
      `${expected.zoneId} atlas pointer left`,
    );
    close(
      Number.parseFloat(atlas.pointerTop),
      expected.canvasPoint.imageY,
      1e-4,
      `${expected.zoneId} atlas pointer top`,
    );
    assert.match(
      atlas.pointerTransform,
      /^translate\(-50%, -50%\) rotate\(.+rad\)$/,
      `${expected.zoneId} atlas pointer transform`,
    );
  }
  const hudOpen = actual.drawer.hudWhileOpen.canvas.dataset;
  const hudBefore = actual.hud.canvas.dataset;
  assert.equal(hudOpen.mapKind, hudBefore.mapKind, `${expected.zoneId} open HUD mapKind`);
  assert.equal(hudOpen.region ?? null, hudBefore.region ?? null, `${expected.zoneId} open HUD region`);
  assert.equal(hudOpen.pointerX, hudBefore.pointerX, `${expected.zoneId} open HUD pointerX`);
  assert.equal(hudOpen.pointerY, hudBefore.pointerY, `${expected.zoneId} open HUD pointerY`);
  assert.equal(actual.hudAfterClose.drawer.hidden, true, `${expected.zoneId} drawer closed`);
  assert.equal(actual.hudAfterClose.drawer.openButtonExpanded, 'false', `${expected.zoneId} M collapsed`);
  assert.equal(actual.hudAfterClose.canvas.dataset.mapKind, hudBefore.mapKind, `${expected.zoneId} closed HUD mapKind`);
  assert.equal(actual.hudAfterClose.canvas.dataset.region ?? null, hudBefore.region ?? null, `${expected.zoneId} closed HUD region`);
  assert.equal(actual.hudAfterClose.canvas.dataset.pointerX, hudBefore.pointerX, `${expected.zoneId} closed HUD pointerX`);
  assert.equal(actual.hudAfterClose.canvas.dataset.pointerY, hudBefore.pointerY, `${expected.zoneId} closed HUD pointerY`);
}

function assertProjection(visit) {
  const { expected, actual } = visit;
  const dataset = actual.hud.canvas.dataset;
  close(
    Number(dataset.pointerX),
    expected.canvasPoint.x,
    1e-6,
    `${expected.zoneId} canvas pointerX`,
  );
  close(
    Number(dataset.pointerY),
    expected.canvasPoint.y,
    1e-6,
    `${expected.zoneId} canvas pointerY`,
  );
  close(
    Number(dataset.pointerWorldX),
    expected.spawn.x,
    2.5,
    `${expected.zoneId} pointerWorldX`,
  );
  close(
    Number(dataset.pointerWorldY),
    expected.spawn.y,
    2.5,
    `${expected.zoneId} pointerWorldY`,
  );
  assert.ok(Number.isFinite(Number(dataset.pointerRotation)));
  assert.ok(
    ['direction', 'fallback', 'initial-frame0'].includes(
      dataset.pointerRotationSource,
    ),
    `${expected.zoneId} pointerRotationSource=${dataset.pointerRotationSource}`,
  );
}

function assertOrdinaryAnnouncement(visit, { requireToast = true } = {}) {
  const { expected, actual } = visit;
  const {
    announcement,
    classicTitleHistory,
    chatHistory,
    toastHistory,
  } = actual.hud;
  const dataset = announcement.dataset;
  assert.equal(dataset.zoneId, expected.zoneId);
  assert.equal(dataset.mode, expected.expectedMode);
  assert.equal(dataset.zoneAnnouncementBranch, expected.announcement.branch);
  assert.equal(dataset.zoneAnnouncementChanged, 'true');
  assert.equal(dataset.zoneAnnouncementSuppressed, 'false');
  assert.equal(dataset.zoneAnnouncementName, expected.announcement.name);
  assert.equal(announcement.text, expected.announcement.text);
  assert.equal(
    announcement.visible
      || actual.hud.announcementHistory.some((entry) => (
        entry.zoneId === expected.zoneId
        && entry.text === expected.announcement.text
        && entry.visible === true
      )),
    true,
    `${expected.zoneId} live announcement history`,
  );
  assert.equal(actual.hud.title, expected.title);
  const scopedChatText = chatHistory
    .map((entry) => entry.text)
    .join('\n');
  assert.equal(
    countOccurrences(scopedChatText, expected.announcement.text) >= 1,
    true,
    `${expected.zoneId} chat announcement`,
  );
  assert.ok(
    classicTitleHistory.some((entry) => (
      entry.type === 'play' && entry.name === expected.announcement.name
    )),
    `${expected.zoneId} classic title play`,
  );
  if (requireToast) {
    assert.ok(
      toastHistory.some((entry) => (
        entry.text === `已传送至 ${expected.worldName}`
        || entry.text.startsWith(`已抵达 ${expected.worldName}`)
      )),
      `${expected.zoneId} arrival toast`,
    );
  }
}

function assertSuppressedAnnouncement(visit, { requireToast = true } = {}) {
  const { expected, actual } = visit;
  const {
    announcement,
    classicTitle,
    classicTitleHistory,
    chatHistory,
    toastHistory,
  } = actual.hud;
  const dataset = announcement.dataset;
  assert.equal(dataset.zoneId, expected.zoneId);
  assert.equal(dataset.mode, expected.expectedMode);
  assert.equal(dataset.zoneAnnouncementBranch, expected.announcement.branch);
  assert.equal(
    dataset.zoneAnnouncementChanged,
    String(expected.announcement.changed),
  );
  assert.equal(dataset.zoneAnnouncementSuppressed, 'true');
  assert.equal(dataset.zoneAnnouncementName, expected.announcement.name);
  assert.equal(announcement.text, '');
  assert.equal(announcement.visible, false);
  assert.equal(classicTitle.hidden, true);
  assert.equal(classicTitle.text, '');
  assert.deepEqual(
    classicTitleHistory.filter((entry) => (
      entry.type !== 'cancel'
      || entry.reason !== 'zone-suppressed'
    )),
    [],
    `${expected.zoneId} classic title suppressed timeline: `
      + JSON.stringify(classicTitleHistory),
  );
  const wouldBeMessage = `进入${expected.announcement.name}地区。`;
  const scopedChatText = chatHistory
    .map((entry) => entry.text)
    .join('\n');
  assert.equal(
    countOccurrences(scopedChatText, wouldBeMessage),
    0,
    `${expected.zoneId} chat announcement`,
  );
  if (requireToast) {
    assert.ok(
      toastHistory.some((entry) => entry.text === `已传送至 ${expected.worldName}`),
      `${expected.zoneId} arrival toast`,
    );
  }
}

export function validateRfW058Report(report, options = {}) {
  const mismatches = validateReportStructure(report, options);
  if (!mismatches.length && report?.summary) {
    const visits = Array.isArray(report.steps?.visits)
      ? report.steps.visits.length
      : 0;
    if (report.summary.visits !== visits) {
      mismatches.push('summary.visits mismatch');
    }
    const primaryFiles = Object.keys(report.steps?.primaryZones ?? {});
    if (report.summary.primaryVisits !== primaryFiles.length) {
      mismatches.push('summary.primaryVisits mismatch');
    }
    if (
      report.summary.zonesCovered
      !== RF_W058_ACTIVE_ZONE_IDS.filter((id) => report.steps?.primaryZones?.[id]).length
    ) {
      mismatches.push('summary.zonesCovered mismatch');
    }
  }
  return { valid: mismatches.length === 0, mismatches };
}

export async function runRfW058BrowserEvidence(outputDirectory) {
  const outputRoot = path.resolve(outputDirectory);
  fs.mkdirSync(outputRoot, { recursive: true });
  const [chromiumModule, serverModule] = await Promise.all([
    import(PLAYWRIGHT_MODULE_URL),
    import('../src/server.js'),
  ]);
  const { chromium } = chromiumModule;
  const { createApplication } = serverModule;
  const report = createInitialRfW058Report();
  const screenshots = [];
  const websocketMessages = [];
  const serverErrors = [];
  const mapNetwork = {
    mapRequests: [],
    mapResponses: [],
    baseRequests: [],
  };
  let app = null;
  let browser = null;
  let context = null;
  let fatalError = null;
  try {
    app = createApplication({
      dbPath: ':memory:',
      host: '127.0.0.1',
      port: 0,
      mobAiEnabled: false,
      logger: {
        error(...args) {
          serverErrors.push(args.map(String).join(' '));
        },
        warn() {},
        info() {},
        log() {},
      },
    });
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    report.baseUrl = baseUrl;
    const registration = await api(baseUrl, '/api/register', {
      method: 'POST',
      body: { username: USERNAME, displayName: 'W058浏览器验收', password: PASSWORD },
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const login = await api(baseUrl, '/api/login', {
      method: 'POST',
      body: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(login.status, 200, JSON.stringify(login.data));
    const token = login.data.token;
    assert.ok(token, 'missing login token');

    report.steps.mapAssetFetches = await fetchMapAssets(baseUrl);
    recordCheck(report, 'mapAssetsMatchPinnedE126BytesAndDimensions', () => {
      for (const record of report.steps.mapAssetFetches) {
        assert.equal(record.status, 200, `${record.path} status`);
        assert.equal(record.bytes, record.expected.bytes, `${record.path} bytes`);
        assert.equal(record.sha256, record.expected.sha256, `${record.path} sha`);
        assert.equal(record.width, record.expected.width, `${record.path} width`);
        assert.equal(record.height, record.expected.height, `${record.path} height`);
      }
    });

    for (const character of RF_W058_CHARACTER_PATHS) {
      const response = await api(baseUrl, '/api/characters', {
        method: 'POST',
        token,
        body: {
          starterVillageId: character.starterVillageId,
          name: character.name,
          color: '#65d6c4',
          raceId: character.raceId,
          classId: 6,
          genderId: 2,
          statAllocation: {
            STR: 30,
            DEX: 0,
            VIT: 0,
            MET: 0,
            CHA: 0,
          },
        },
      });
      assert.equal(response.status, 201, JSON.stringify(response.data));
      const seeded = response.data.character;
      report.steps.seededCharacters.push({
        id: String(seeded.id),
        name: seeded.name,
        zoneId: String(seeded.worldId),
        world: ZONE_WORLD_NAMES[character.zoneId],
        originVillageId: seeded.origin?.starterVillage?.id ?? null,
        x: Number(seeded.x),
        y: Number(seeded.y),
      });
      if (character.zoneId === '199') {
        app.database.addInventoryItems(
          seeded.id,
          [{ itemKey: '2031', quantity: 1 }],
          {
            '2031': {
              stackable: true,
              maxStack: 999,
            },
          },
          app.hub.config.inventorySlots,
        );
        const inventory = await api(
          baseUrl,
          `/api/inventory?characterId=${seeded.id}`,
          { token },
        );
        const countBeforeRoute = inventory.data.items
          .filter((item) => String(item.itemKey) === '2031')
          .reduce((sum, item) => sum + item.quantity, 0);
        report.steps.ticketFixtures.push({
          characterId: String(seeded.id),
          characterName: seeded.name,
          itemKey: '2031',
          countBeforeRoute,
          countAfterRoute: null,
          ticketRequirementLabel: null,
          injection: 'isolated-memory-db-fixture',
          route: '199->599',
        });
      }
    }
    recordCheck(report, 'threeStarterVillagesSeededFromPublicApi', () => {
      assert.equal(report.steps.seededCharacters.length, 3);
      for (const character of RF_W058_CHARACTER_PATHS) {
        const seeded = report.steps.seededCharacters.find(
          (entry) => entry.zoneId === character.zoneId,
        );
        const expected = expectedZoneDefinition(character.zoneId);
        assert.ok(seeded, `missing seeded ${character.zoneId}`);
        assert.equal(seeded.name, character.name);
        assert.equal(seeded.originVillageId, character.starterVillageId);
        close(seeded.x, expected.spawn.x, 1, `${character.zoneId} seeded x`);
        close(seeded.y, expected.spawn.y, 1, `${character.zoneId} seeded y`);
      }
      const ticket = report.steps.ticketFixtures[0];
      assert.equal(ticket.itemKey, '2031');
      assert.equal(ticket.countBeforeRoute, 1);
    });

    assert.equal(
      fs.existsSync(RF_W058_CHROME_PATH),
      true,
      `missing Chrome at ${RF_W058_CHROME_PATH}`,
    );
    browser = await chromium.launch({
      executablePath: RF_W058_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    report.runtime = {
      chrome: browser.version(),
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      browserMode: 'headless-chromium',
      database: ':memory:',
      host: '127.0.0.1',
      port: address.port,
    };
    context = await browser.newContext({
      viewport: {
        width: RF_W058_BROWSER_VIEWPORT.width,
        height: RF_W058_BROWSER_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W058_BROWSER_VIEWPORT.deviceScaleFactor,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    attachDiagnostics(page, report.diagnostics, websocketMessages, mapNetwork);
    await page.addInitScript(installRfW058BrowserInstrumentation);
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.evaluate(({ key, value }) => {
      localStorage.setItem(key, value);
    }, { key: STORAGE_KEY, value: token });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });

    const seenPrimaryZones = new Set();
    let sequence = 0;
    for (const character of RF_W058_CHARACTER_PATHS) {
      const beforeEnter = await page.evaluate(() => ({
        generation: Number(
          document.querySelector('#zoneMapCanvas')?.dataset.zoneMapGeneration ?? 0,
        ),
      }));
      const { markers } = await enterCharacter(page, character, beforeEnter.generation);
      let previousZoneId = null;
      for (let index = 0; index < character.path.length; index += 1) {
        const zoneId = character.path[index];
        const expected = expectedZoneDefinition(zoneId);
        let arrivalMarkers = markers;
        if (index > 0) {
          const generationBefore = await page.evaluate(() => Number(
            document.querySelector('#zoneMapCanvas')?.dataset.zoneMapGeneration ?? 0,
          ));
          const travel = await travelTo(
            page,
            previousZoneId,
            zoneId,
            generationBefore,
          );
          arrivalMarkers = travel.markers;
          if (zoneId === '599') {
            const ticket = report.steps.ticketFixtures[0];
            assert.ok(ticket, 'missing 2031 ticket fixture');
            ticket.ticketRequirementLabel = travel.ticketRequirementLabel?.trim()
              ?? null;
          }
        }
        const mode = index === 0 ? 'initial' : 'travel';
        await waitForExpectedHud(page, expected);
        sequence += 1;
        if (process.env.RF_W058_DEBUG === '1') {
          process.stderr.write(
            `[w058] ${sequence} ${zoneId} ${mode} `
            + `${seenPrimaryZones.has(zoneId) ? 'transit' : 'primary'}\n`,
          );
        }
        if (!seenPrimaryZones.has(zoneId)) {
          seenPrimaryZones.add(zoneId);
          const visit = await inspectPrimaryVisit({
            page,
            expected,
            mode,
            previousZoneId,
            arrivalMarkers,
            outputDirectory: outputRoot,
            screenshots,
            sequence,
          });
          report.steps.visits.push(visit);
          report.steps.primaryZones[zoneId] = visit;
        } else {
          const visit = await inspectTransitVisit({
            page,
            expected,
            mode,
            previousZoneId,
            arrivalMarkers,
            sequence,
          });
          report.steps.visits.push(visit);
          report.steps.transitRevisits.push({
            sequence: visit.sequence,
            zoneId,
            previousZoneId,
            mode,
          });
        }
        previousZoneId = zoneId;
      }
      if (character.zoneId === '199') {
        const ticket = report.steps.ticketFixtures[0];
        const character = report.steps.seededCharacters.find(
          (entry) => entry.zoneId === '199',
        );
        const inventory = await api(
          baseUrl,
          `/api/inventory?characterId=${character.id}`,
          { token },
        );
        ticket.countAfterRoute = inventory.data.items
          .filter((item) => String(item.itemKey) === '2031')
          .reduce((sum, item) => sum + item.quantity, 0);
      }
      report.steps.cleanupSnapshots.push(await leaveWorld(page));
    }

    recordCheck(report, 'allSeventeenActiveZonesVisitedThroughPublicTravel', () => {
      assert.deepEqual(
        Object.keys(report.steps.primaryZones).sort(),
        [...RF_W058_ACTIVE_ZONE_IDS].sort(),
      );
      assert.equal(report.steps.visits.length, 27);
      assert.equal(report.steps.transitRevisits.length, 10);
      const ticket = report.steps.ticketFixtures[0];
      assert.equal(ticket.countBeforeRoute, 1);
      assert.equal(ticket.countAfterRoute, 0);
      assert.match(ticket.ticketRequirementLabel ?? '', /需票券/);
      for (const visit of report.steps.visits) {
        assertHudRoute(visit);
      }
      assert.deepEqual(
        getStarterVillages().map((entry) => entry.zoneId),
        ['199', '299', '399'],
      );
    });

    recordCheck(report, 'fiveCountryRootsUseExpectedCrossWiredHudMaps', () => {
      for (const zoneId of ['199', '299', '399', '499', '599']) {
        const visit = primaryVisit(report, zoneId);
        assertHudRoute(visit);
        assertAtlasRoute(visit);
      }
      assert.deepEqual(
        primaryVisit(report, '299').actual.hudMapImages.map((entry) => entry.path),
        ['/map-es.png'],
      );
      assert.deepEqual(
        primaryVisit(report, '599').actual.hudMapImages.map((entry) => entry.path),
        ['/map-ep.png'],
      );
    });

    recordCheck(report, 'zone410UsesFrAtlasAndPointer', () => {
      const visit = primaryVisit(report, '410');
      assertHudRoute(visit);
      assertAtlasRoute(visit);
      assertProjection(visit);
      assert.equal(visit.actual.hud.canvas.dataset.region, '499');
      assert.deepEqual(
        visit.actual.hudMapImages.map((entry) => entry.path),
        ['/map-fr.png'],
      );
    });

    recordCheck(report, 'validInteriorZonesUseRegionalHudMapAndPointer', () => {
      for (const [zoneId, region, mapPath] of [
        ['220', '299', '/map-es.png'],
        ['320', '399', '/map-el.png'],
        ['520', '599', '/map-ep.png'],
      ]) {
        const visit = primaryVisit(report, zoneId);
        assertHudRoute(visit);
        assertAtlasRoute(visit);
        assertProjection(visit);
        assert.equal(visit.actual.hud.canvas.dataset.region, region);
        assert.deepEqual(
          visit.actual.hudMapImages.map((entry) => entry.path),
          [mapPath],
        );
      }
    });

    recordCheck(report, 'excludedAndNoImageZonesKeepTerrainHud', () => {
      for (const zoneId of [
        '120',
        '121',
        '122',
        '131',
        '221',
        '222',
        '321',
        '322',
      ]) {
        const visit = primaryVisit(report, zoneId);
        assertHudRoute(visit);
        assertAtlasRoute(visit);
        assert.equal(visit.actual.hudMapImages.length, 0);
      }
      assert.equal(primaryVisit(report, '120').expected.routeId, 'noImageBand');
    });

    recordCheck(report, 'eligibleSpawnsProjectToExactE126Pixels', () => {
      for (const zoneId of RF_W058_MAP_BEARING_ZONE_IDS) {
        const visit = primaryVisit(report, zoneId);
        assertProjection(visit);
        assert.deepEqual(visit.expected.pixel, EXPECTED_PIXELS[zoneId]);
      }
    });

    recordCheck(report, 'mKeyDrawerCoexistsWithHudAndAtlasPointers', () => {
      for (const zoneId of RF_W058_ACTIVE_ZONE_IDS) {
        assertAtlasRoute(primaryVisit(report, zoneId));
      }
      const screenshotsByPath = new Map(
        screenshots.map((entry) => [entry.path, entry]),
      );
      assert.ok(screenshotsByPath.has('rf-w058-zone-520-m-drawer.png'));
      assert.ok(screenshotsByPath.has('rf-w058-zone-221-excluded-m-drawer.png'));
      assert.equal(
        primaryVisit(report, '221').actual.drawer.observation.atlas.pointerCount,
        0,
      );
      assert.equal(
        primaryVisit(report, '520').actual.drawer.observation.atlas.pointerCount,
        1,
      );
    });

    recordCheck(report, 'ordinaryZonesPlayClassicTitleAndAnnounceOnce', () => {
      for (const zoneId of [
        '199',
        '220',
        '299',
        '320',
        '399',
        '410',
        '499',
        '599',
      ]) {
        const visit = primaryVisit(report, zoneId);
        assertOrdinaryAnnouncement(visit, {
          requireToast: visit.mode === 'travel',
        });
      }
    });

    recordCheck(report, 'directNameWhitelistSuppressesClassicAnnouncement', () => {
      for (const zoneId of ['120', '121', '122', '221', '222', '321', '322']) {
        assertSuppressedAnnouncement(primaryVisit(report, zoneId));
      }
    });

    recordCheck(report, 'unlistedBit0Zones131And520StaySilent', () => {
      for (const zoneId of ['131', '520']) {
        const visit = primaryVisit(report, zoneId);
        assert.equal(visit.expected.announcement.branch, 'zone-direct-name-unlisted');
        assert.equal(visit.expected.announcement.changed, false);
        assertSuppressedAnnouncement(visit);
      }
    });

    report.steps.websocketMessages = websocketMessages.map((entry) => ({ ...entry }));
    recordCheck(report, 'websocketAuthorityConfirmsAllArrivals', () => {
      const sessionMessages = websocketMessages.filter(
        (entry) => entry.type === 'session.ready',
      );
      const travelMessages = websocketMessages.filter(
        (entry) => entry.type === 'travel.arrived',
      );
      assert.equal(sessionMessages.length, 3);
      assert.equal(travelMessages.length, 24);
      assert.equal(websocketMessages.length, 27);
      assert.deepEqual(
        [...new Set(websocketMessages.map((entry) => entry.worldId))].sort(),
        [...RF_W058_ACTIVE_ZONE_IDS].sort(),
      );
      for (const entry of websocketMessages) {
        assert.ok(entry.authority, `${entry.type} authority`);
        assert.equal(
          entry.authority.schema,
          'gayax-rf-w043-zone-announcement-authority-v1',
        );
        assert.equal(entry.authority.locationRecordCount, 47);
        assert.equal(entry.authority.zoneRecordCount, 49);
        assert.equal(entry.authority.currentZoneId, entry.worldId);
      }
      assert.ok(
        travelMessages.some((entry) => entry.worldId === '131'),
        'missing 131 travel.arrived',
      );
      assert.ok(
        travelMessages.some((entry) => entry.worldId === '520'),
        'missing 520 travel.arrived',
      );
    });

    recordCheck(report, 'cleanupClearsHudAndAnnouncementTelemetry', () => {
      assert.equal(report.steps.cleanupSnapshots.length, 3);
      for (const [index, snapshot] of report.steps.cleanupSnapshots.entries()) {
        assert.equal(snapshot.announcement.text, '', `cleanup ${index} text`);
        assert.equal(snapshot.announcement.visible, false, `cleanup ${index} visible`);
        for (const key of ANNOUNCEMENT_DATASET_KEYS) {
          assert.equal(
            snapshot.announcement.datasetPresence[key],
            false,
            `cleanup ${index} announcement ${key}`,
          );
        }
        for (const key of HUD_DATASET_KEYS) {
          assert.equal(
            snapshot.hudDatasetKeysPresent[key],
            false,
            `cleanup ${index} hud ${key}`,
          );
        }
        assert.equal(snapshot.classicTitle.hidden, true, `cleanup ${index} classic hidden`);
        assert.equal(snapshot.classicTitle.text, '', `cleanup ${index} classic text`);
      }
    });

    recordCheck(report, 'mapNetworkResponsesUseExactE126Assets', () => {
      const expectedPaths = Object.values(RF_W058_MAP_ASSETS)
        .map((entry) => entry.path)
        .sort();
      assert.deepEqual(
        [...new Set(mapNetwork.mapRequests)].sort(),
        expectedPaths,
      );
      assert.ok(mapNetwork.mapResponses.length >= expectedPaths.length);
      for (const response of mapNetwork.mapResponses) {
        assert.equal(response.status, 200, `${response.path} response status`);
        assert.equal(
          response.contentType,
          'image/png',
          `${response.path} content type`,
        );
      }
      assert.deepEqual(
        [...new Set(mapNetwork.mapResponses.map((entry) => entry.path))].sort(),
        expectedPaths,
      );
      const constructedPaths = new Set(
        report.steps.visits.flatMap((visit) => (
          visit.actual.hudMapImages.map((entry) => entry.path)
        )),
      );
      assert.deepEqual([...constructedPaths].sort(), expectedPaths);
    });
  } catch (error) {
    fatalError = error;
    report.error = error?.stack || error?.message || String(error);
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (app) await app.close().catch(() => {});
    report.diagnostics = classifyDiagnostics(report.diagnostics, serverErrors);
    report.steps.websocketMessages = websocketMessages.map((entry) => ({ ...entry }));
    recordCheck(report, 'browserNetworkAndServerDiagnosticsClean', () => {
      assert.equal(report.diagnostics.clean, true);
      assert.deepEqual(report.diagnostics.consoleErrors, []);
      assert.deepEqual(report.diagnostics.pageErrors, []);
      assert.deepEqual(report.diagnostics.requestFailures, []);
      assert.deepEqual(report.diagnostics.unexpectedResponses, []);
      assert.deepEqual(report.diagnostics.serverErrors, []);
    });
    report.finishedAt = new Date().toISOString();
    report.screenshots = screenshots.map((entry) => ({ ...entry }));
    report.steps.screenshots = screenshots.map((entry) => ({ ...entry }));
    const names = Object.keys(report.assertions);
    const passed = names.filter((name) => report.assertions[name] === true).length;
    report.summary = {
      ...report.summary,
      assertionsPassed: passed,
      assertionsTotal: names.length,
      screenshots: screenshots.length,
      zonesCovered: RF_W058_ACTIVE_ZONE_IDS.filter(
        (zoneId) => report.steps.primaryZones[zoneId],
      ).length,
      visits: report.steps.visits.length,
      primaryVisits: Object.keys(report.steps.primaryZones).length,
      transitRevisits: report.steps.transitRevisits.length,
      browserConsoleErrors: report.diagnostics.consoleErrors.length,
      browserPageErrors: report.diagnostics.pageErrors.length,
      requestFailures: report.diagnostics.requestFailures.length,
      failedResponses: report.diagnostics.failedResponses.length,
      serverErrors: report.diagnostics.serverErrors.length,
    };
    report.status = !report.error
      && passed === names.length
      ? 'passed'
      : 'failed';
  }
  if (fatalError) throw fatalError;
  return report;
}

export async function runRfW058BrowserCli(
  argv = process.argv.slice(2),
  {
    outputDirectory = defaultOutputDirectory,
    runEvidence = runRfW058BrowserEvidence,
    verifyArtifacts = verifyRfW058Artifacts,
  } = {},
) {
  let options;
  try {
    options = parseRfW058Args(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
      verification: null,
    };
  }
  if (options.mode === 'help') {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
      verification: null,
    };
  }
  if (options.mode === 'verify') {
    const verification = verifyArtifacts(outputDirectory);
    if (!verification.valid) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[qa-rf-w058-five-country-hud-map-browser] verify-failed',
          JSON.stringify(verification.mismatches, null, 2),
          '',
        ].join('\n'),
        verification,
      };
    }
    return {
      exitCode: 0,
      stdout: formatVerifySummary(verification),
      stderr: '',
      verification,
    };
  }
  let stagingDirectory = null;
  try {
    stagingDirectory = createStagingDirectory(outputDirectory);
    const report = await runEvidence(stagingDirectory);
    if (report.status !== 'passed') {
      throw new Error(
        `RF-W058 浏览器断言失败：${JSON.stringify(report.assertionFailures)}`,
      );
    }
    const manifest = writeRfW058Artifacts(stagingDirectory, report);
    const stagedVerification = verifyArtifacts(stagingDirectory);
    if (!stagedVerification.valid) {
      throw new Error(
        `RF-W058 staged artifact verification failed：${JSON.stringify(stagedVerification.mismatches)}`,
      );
    }
    publishStagingDirectory(stagingDirectory, outputDirectory);
    const finalVerification = verifyArtifacts(outputDirectory);
    if (!finalVerification.valid) {
      throw new Error(
        `RF-W058 published artifact verification failed：${JSON.stringify(finalVerification.mismatches)}`,
      );
    }
    return {
      exitCode: 0,
      stdout: formatWriteSummary(
        report,
        finalVerification.manifestSha256,
        finalVerification.exactFileSet.length,
      ),
      stderr: '',
      report,
      manifest,
      verification: finalVerification,
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w058-five-country-hud-map-browser] write-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
      verification: null,
    };
  } finally {
    if (stagingDirectory && fs.existsSync(stagingDirectory)) {
      cleanupDirectory(stagingDirectory);
    }
  }
}

async function main() {
  const result = await runRfW058BrowserCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

const invokedDirectly = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath);
if (
  invokedDirectly
  || pathToFileURL(process.argv[1] ?? '').href === import.meta.url
) {
  main().catch((error) => {
    process.stderr.write(`${error?.stack || error}\n`);
    process.exitCode = 1;
  });
}
