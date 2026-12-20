import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { publicWorld, WORLDS } from '../src/worlds.js';
import {
  getStarterVillages,
  getTravelNeighbors,
  getTravelNode,
} from '../src/travel-network.js';
import {
  createRfW058ExpectedMatrix,
  RF_W058_CHARACTER_PATHS,
  RF_W058_HISTORY_MARKERS,
} from '../scripts/qa-rf-w058-five-country-hud-map-browser.mjs';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const gameApp = fs.readFileSync(
  path.join(projectRoot, 'public', 'game-app.js'),
  'utf8',
);

const ACTIVE_ZONE_IDS = Object.freeze([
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

const E126_ROUTE_RULES = Object.freeze([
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

const REGION_CODES = Object.freeze({
  '199': Object.freeze({
    regionZoneId: '199',
    name: '北海之国',
    mapCode: 'ge',
    targetX: 2000,
    targetY: 9500,
  }),
  '299': Object.freeze({
    regionZoneId: '299',
    name: '辽野之国',
    mapCode: 'es',
    targetX: 800,
    targetY: 2600,
  }),
  '399': Object.freeze({
    regionZoneId: '399',
    name: '日出之国',
    mapCode: 'el',
    targetX: -5000,
    targetY: 6000,
  }),
  '499': Object.freeze({
    regionZoneId: '499',
    name: '国界战区',
    mapCode: 'fr',
    targetX: 0,
    targetY: 7000,
  }),
  '599': Object.freeze({
    regionZoneId: '599',
    name: '沙漠',
    mapCode: 'ep',
    targetX: 4000,
    targetY: 1600,
  }),
});

const REGION_IMAGE_SIZES = Object.freeze({
  ge: Object.freeze({ width: 750, height: 1126 }),
  es: Object.freeze({ width: 1250, height: 850 }),
  el: Object.freeze({ width: 1251, height: 751 }),
  fr: Object.freeze({ width: 1500, height: 1350 }),
  ep: Object.freeze({ width: 750, height: 750 }),
});

const EXPECTED_MAP_BEARING_ZONE_IDS = Object.freeze([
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

function findBalancedEnd(source, openIndex) {
  const expectedClosers = {
    '(': ')',
    '[': ']',
    '{': '}',
  };
  const stack = [];
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = openIndex; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (character === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (character === '*' && next === '/') {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === '/' && next === '/') {
      lineComment = true;
      index += 1;
      continue;
    }
    if (character === '/' && next === '*') {
      blockComment = true;
      index += 1;
      continue;
    }
    if (character === "'" || character === '"' || character === '`') {
      quote = character;
      continue;
    }
    if (Object.hasOwn(expectedClosers, character)) {
      stack.push(expectedClosers[character]);
      continue;
    }
    if (character === ')' || character === ']' || character === '}') {
      const expected = stack.pop();
      assert.equal(
        character,
        expected,
        `unbalanced source at offset ${index}`,
      );
      if (stack.length === 0) return index;
    }
  }

  throw new Error(`unclosed balanced block at offset ${openIndex}`);
}

function extractFunctionBlock(source, name) {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `missing function ${name}`);
  const openBrace = source.indexOf('{', start + marker.length);
  assert.notEqual(openBrace, -1, `missing body for function ${name}`);
  const end = findBalancedEnd(source, openBrace);
  return source.slice(start, end + 1);
}

function extractConstBlock(source, declaration) {
  const start = source.indexOf(declaration);
  assert.notEqual(start, -1, `missing declaration ${declaration}`);
  const openIndex = start + declaration.length - 1;
  const end = findBalancedEnd(source, openIndex);
  return source.slice(start, end + 1);
}

function createRegionMapRuntime() {
  const source = [
    extractConstBlock(gameApp, 'const regionMaps = new Map('),
    extractConstBlock(gameApp, 'const regionMapEligibleZones = new Set('),
    extractFunctionBlock(gameApp, 'resolveAtlasRegion'),
    extractFunctionBlock(gameApp, 'isRegionMapEligible'),
    extractFunctionBlock(gameApp, 'projectRegionPoint'),
    '({ regionMaps, resolveAtlasRegion, isRegionMapEligible, projectRegionPoint });',
  ].join('\n');
  return vm.runInNewContext(source, {});
}

function routeForZone(zoneId) {
  const world = publicWorld(WORLDS.get(zoneId));
  const bounds = world.original.server.bounds;
  const globalX = (bounds.minX + world.spawn.x) / 5;
  const globalY = (bounds.minY + world.spawn.y) / 5;
  const numericZoneId = String(zoneId);
  const rule = E126_ROUTE_RULES.find((candidate) => (
    globalX > candidate.minX
    && globalX < candidate.maxX
    && globalY > candidate.minY
    && globalY < candidate.maxY
  )) ?? null;
  const excluded = rule?.excludedZoneIds.includes(numericZoneId) ?? false;
  return {
    world,
    globalX,
    globalY,
    rule,
    excluded,
    mapCode: rule && !excluded ? rule.mapCode : null,
  };
}

function expectedRegionForZone(zoneId) {
  const world = publicWorld(WORLDS.get(zoneId));
  const parentZoneId = world.clientMap?.authority?.parentZoneId
    ?? (String(zoneId) === '410' ? '499' : String(zoneId));
  return REGION_CODES[String(parentZoneId)] ?? null;
}

function expectedProjection(zoneId) {
  const route = routeForZone(zoneId);
  assert.ok(route.mapCode, `${zoneId} has no map route`);
  assert.equal(route.rule.targetX, REGION_CODES[
    expectedRegionForZone(zoneId).regionZoneId
  ].targetX);
  assert.equal(route.rule.targetY, REGION_CODES[
    expectedRegionForZone(zoneId).regionZoneId
  ].targetY);
  const globalX = Math.trunc(Math.fround(route.globalX));
  const globalY = Math.trunc(Math.fround(route.globalY));
  const image = REGION_IMAGE_SIZES[route.mapCode];
  const x = 125 + Math.trunc((route.rule.targetX + globalX) / 4);
  const y = 125 + Math.trunc((route.rule.targetY - globalY) / 4);
  return {
    x,
    y,
    image: { naturalWidth: image.width, naturalHeight: image.height },
  };
}

test('RF-W058 E126 主路由夹具锁定 17 区开区间、排除表与 EP/ES 交叉接线', () => {
  const matrix = ACTIVE_ZONE_IDS.map((zoneId) => {
    const route = routeForZone(zoneId);
    return {
      zoneId,
      routeId: route.rule?.id ?? null,
      excluded: route.excluded,
      mapCode: route.mapCode,
    };
  });
  assert.deepEqual(matrix, [
    { zoneId: '120', routeId: 'noImageBand', excluded: false, mapCode: null },
    { zoneId: '121', routeId: 'ge', excluded: true, mapCode: null },
    { zoneId: '122', routeId: 'ep', excluded: true, mapCode: null },
    { zoneId: '131', routeId: 'ge', excluded: true, mapCode: null },
    { zoneId: '199', routeId: 'ge', excluded: false, mapCode: 'ge' },
    { zoneId: '220', routeId: 'ep', excluded: false, mapCode: 'es' },
    { zoneId: '221', routeId: 'ep', excluded: true, mapCode: null },
    { zoneId: '222', routeId: 'ep', excluded: true, mapCode: null },
    { zoneId: '299', routeId: 'ep', excluded: false, mapCode: 'es' },
    { zoneId: '320', routeId: 'el', excluded: false, mapCode: 'el' },
    { zoneId: '321', routeId: 'el', excluded: true, mapCode: null },
    { zoneId: '322', routeId: 'ep', excluded: true, mapCode: null },
    { zoneId: '399', routeId: 'el', excluded: false, mapCode: 'el' },
    { zoneId: '410', routeId: 'fr', excluded: false, mapCode: 'fr' },
    { zoneId: '499', routeId: 'fr', excluded: false, mapCode: 'fr' },
    { zoneId: '520', routeId: 'es', excluded: false, mapCode: 'ep' },
    { zoneId: '599', routeId: 'es', excluded: false, mapCode: 'ep' },
  ]);
  assert.equal(ACTIVE_ZONE_IDS.length, WORLDS.size);
  assert.deepEqual(
    ACTIVE_ZONE_IDS.filter((zoneId) => routeForZone(zoneId).mapCode),
    EXPECTED_MAP_BEARING_ZONE_IDS,
  );
  assert.equal(REGION_CODES['299'].mapCode, 'es');
  assert.equal(REGION_CODES['599'].mapCode, 'ep');
});

test('RF-W058 HUD 路由资格覆盖九个可承载地图区域并排除其余八区', () => {
  const runtime = createRegionMapRuntime();
  for (const zoneId of ACTIVE_ZONE_IDS) {
    const world = publicWorld(WORLDS.get(zoneId));
    const expected = routeForZone(zoneId).mapCode !== null;
    assert.equal(
      Boolean(runtime.isRegionMapEligible(world)),
      expected,
      `eligibility mismatch for ${zoneId}`,
    );
  }
  for (const zoneId of EXPECTED_MAP_BEARING_ZONE_IDS) {
    const world = publicWorld(WORLDS.get(zoneId));
    const expected = expectedRegionForZone(zoneId);
    assert.equal(runtime.isRegionMapEligible(world), expected.regionZoneId);
  }
});

test('RF-W058 九个可承载地图区域在出生点投影到 E126 固定像素', () => {
  const runtime = createRegionMapRuntime();
  for (const zoneId of EXPECTED_MAP_BEARING_ZONE_IDS) {
    const world = publicWorld(WORLDS.get(zoneId));
    const expected = expectedProjection(zoneId);
    const region = expectedRegionForZone(zoneId).regionZoneId;
    const point = runtime.projectRegionPoint(
      region,
      world,
      { rx: world.spawn.x, ry: world.spawn.y },
      expected.image,
    );
    assert.deepEqual(
      { x: Number(point.x), y: Number(point.y) },
      { x: expected.x, y: expected.y },
      `projection mismatch for ${zoneId}`,
    );
  }
});

test('RF-W058 源码在 HUD 载图与 atlas 指针两处共用资格判定', () => {
  const initializeZoneMap = extractFunctionBlock(gameApp, 'initializeZoneMap');
  const appendRegionMap = extractFunctionBlock(gameApp, 'appendRegionMap');
  assert.match(initializeZoneMap, /isRegionMapEligible\(world\)/);
  assert.match(appendRegionMap, /if \(isRegionMapEligible\(world\)\)/);
  assert.doesNotMatch(
    initializeZoneMap,
    /String\(world\.id\) === region \|\| String\(world\.id\) === '410'/,
  );
  assert.doesNotMatch(
    appendRegionMap,
    /String\(world\.id\) === region \|\| String\(world\.id\) === '410'/,
  );

  const runtime = createRegionMapRuntime();
  assert.deepEqual(
    Object.fromEntries(
      [...runtime.regionMaps.entries()].map(([region, spec]) => [
        region,
        [spec[0], spec[1], spec[2], spec[3]],
      ]),
    ),
    {
      199: ['北海之国', 'ge', 2000, 9500],
      299: ['辽野之国', 'es', 800, 2600],
      399: ['日出之国', 'el', -5000, 6000],
      499: ['国界战区', 'fr', 0, 7000],
      599: ['沙漠', 'ep', 4000, 1600],
    },
  );
});

test('RF-W058 三村来源与活动区 ID 集合保持 17 区完整', () => {
  assert.deepEqual(
    getStarterVillages().map((village) => village.zoneId),
    ['199', '299', '399'],
  );
  for (const zoneId of ACTIVE_ZONE_IDS) {
    assert.ok(WORLDS.has(zoneId), `missing world ${zoneId}`);
    assert.ok(getTravelNode(zoneId), `missing travel node ${zoneId}`);
  }
});

test('RF-W058 浏览器见证路线只走真实相邻边并保持 17 主访问 / 10 过境重访', () => {
  assert.deepEqual(
    RF_W058_CHARACTER_PATHS.map((character) => character.zoneId),
    ['199', '299', '399'],
  );
  let visits = 0;
  let transitRevisits = 0;
  const primaryZones = new Set();
  for (const character of RF_W058_CHARACTER_PATHS) {
    assert.equal(character.path[0], character.zoneId);
    const seen = new Set();
    for (let index = 1; index < character.path.length; index += 1) {
      const fromZoneId = character.path[index - 1];
      const toZoneId = character.path[index];
      assert.ok(
        getTravelNeighbors(fromZoneId).some((neighbor) => (
          String(neighbor.id) === toZoneId
        )),
        `${fromZoneId} is not adjacent to ${toZoneId}`,
      );
    }
    for (const zoneId of character.path) {
      visits += 1;
      if (seen.has(zoneId)) transitRevisits += 1;
      else {
        seen.add(zoneId);
        primaryZones.add(zoneId);
      }
    }
  }
  assert.deepEqual([...primaryZones].sort(), [...ACTIVE_ZONE_IDS].sort());
  assert.equal(primaryZones.size, 17);
  assert.equal(visits, 27);
  assert.equal(transitRevisits, 10);
});

test('RF-W058 离场清理覆盖全部 HUD 与公告遥测键', () => {
  const cleanupGame = extractFunctionBlock(gameApp, 'cleanupGame');
  for (const key of [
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
  ]) {
    assert.match(
      cleanupGame,
      new RegExp(`delete canvas\\.dataset\\.${key};`),
      `cleanupGame must clear HUD dataset key ${key}`,
    );
  }
  for (const key of [
    'zoneId',
    'mode',
    'zoneAnnouncementBranch',
    'zoneAnnouncementChanged',
    'zoneAnnouncementSuppressed',
    'zoneAnnouncementName',
  ]) {
    assert.match(
      cleanupGame,
      new RegExp(`delete zoneAnnouncement\\.dataset\\.${key};`),
      `cleanupGame must clear announcement dataset key ${key}`,
    );
  }
});

test('RF-W058 时间线 marker 精确对应五类浏览器历史集合', () => {
  assert.deepEqual(RF_W058_HISTORY_MARKERS, {
    announcement: 'announcementHistory',
    toast: 'toastHistory',
    classicTitle: 'classicTitleHistory',
    chat: 'chatHistory',
    mapImageSources: 'mapImageSources',
  });
});

test('RF-W058 仅三村初始进入为 initial，其余到达均为 travel', () => {
  const matrix = createRfW058ExpectedMatrix();
  assert.deepEqual(
    Object.fromEntries(
      matrix.map((entry) => [entry.zoneId, entry.expectedMode]),
    ),
    {
      120: 'travel',
      121: 'travel',
      122: 'travel',
      131: 'travel',
      199: 'initial',
      220: 'travel',
      221: 'travel',
      222: 'travel',
      299: 'initial',
      320: 'travel',
      321: 'travel',
      322: 'travel',
      399: 'initial',
      410: 'travel',
      499: 'travel',
      520: 'travel',
      599: 'travel',
    },
  );
});
