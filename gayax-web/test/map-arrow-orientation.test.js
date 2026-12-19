import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { getPortal, getZone } from '../src/game-data.js';
import {
  getStarterVillages,
  projectLegacyWorldCoordinate,
} from '../src/travel-network.js';
import { resolveZoneMapArrow } from '../public/zone-map-ux.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const gameApp = fs.readFileSync(
  path.join(projectRoot, 'public', 'game-app.js'),
  'utf8',
);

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

function extractRegionMapsBlock(source) {
  const start = source.indexOf('const regionMaps = new Map(');
  assert.notEqual(start, -1, 'missing regionMaps declaration');
  const openParenthesis = source.indexOf('(', start);
  const end = findBalancedEnd(source, openParenthesis);
  return source.slice(start, end + 1);
}

function createProjectionRuntime() {
  const source = [
    extractRegionMapsBlock(gameApp),
    extractFunctionBlock(gameApp, 'projectRegionPoint'),
    extractFunctionBlock(gameApp, 'updateAtlasPointer'),
    '({ projectRegionPoint, updateAtlasPointer });',
  ].join('\n');
  return vm.runInNewContext(source, {});
}

function projectZonePoint(runtime, zoneId, local, image) {
  const zone = getZone(zoneId);
  assert.ok(zone?.server?.bounds, `missing bounds for zone ${zoneId}`);
  const point = runtime.projectRegionPoint(
    String(zoneId),
    { original: { server: { bounds: zone.server.bounds } } },
    { rx: local.x, ry: local.y },
    image,
  );
  assert.ok(point, `projection rejected ${zoneId} (${local.x},${local.y})`);
  return { x: Number(point.x), y: Number(point.y) };
}

function assertClose(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
}

test('区域主地图和 atlas 使用 resolveZoneMapArrow 的 Y-down rotation', () => {
  assert.doesNotMatch(
    gameApp,
    /Math\.atan2\(\s*arrow\.x\s*,\s*arrow\.y\s*\)/,
  );

  const drawZoneMap = extractFunctionBlock(gameApp, 'drawZoneMap');
  assert.doesNotMatch(
    drawZoneMap,
    /Math\.atan2\(\s*arrow\.x\s*,\s*arrow\.y\s*\)/,
  );
  assert.match(
    drawZoneMap,
    /drawZoneMapPlayerArrow\(\s*ctx,\s*point,\s*(?:arrow|\{[\s\S]*?\.\.\.arrow[\s\S]*?rotation:\s*arrow\.rotation[\s\S]*?\})\s*\);/,
  );
  assert.match(drawZoneMap, /pointerRotation:\s*arrow\.rotation/);

  const updateAtlasPointer = extractFunctionBlock(
    gameApp,
    'updateAtlasPointer',
  );
  assert.doesNotMatch(
    updateAtlasPointer,
    /Math\.atan2\(\s*arrow\.x\s*,\s*arrow\.y\s*\)/,
  );

  const runtime = createProjectionRuntime();
  const zone = getZone('299');
  const world = {
    original: { server: { bounds: zone.server.bounds } },
  };
  const image = { naturalWidth: 1250, naturalHeight: 850 };
  const self = { rx: 5560, ry: 6060 };

  for (const [direction, expectedRotation] of [
    [{ dirX: 0, dirY: -1, moving: true }, 0],
    [{ dirX: 0, dirY: 1, moving: true }, Math.PI],
  ]) {
    const pointer = { hidden: false, style: {} };
    const atlas = {
      dataset: { region: '299' },
      querySelector(selector) {
        if (selector === 'img') return image;
        if (selector === '.atlas-pointer') return pointer;
        return null;
      },
    };
    const arrow = resolveZoneMapArrow(direction);
    assert.equal(arrow.rotation, expectedRotation);

    runtime.updateAtlasPointer(atlas, world, self, arrow);

    assert.equal(pointer.hidden, false);
    assert.equal(pointer.style.left, `${403 / 1250 * 100}%`);
    assert.equal(pointer.style.top, `${422 / 850 * 100}%`);
    assert.equal(
      pointer.style.transform,
      `translate(-50%, -50%) rotate(${expectedRotation}rad)`,
    );
  }
});

test('resolveZoneMapArrow 的 W/S/E/A 旋转使用精确 Y-down 值', () => {
  const cases = [
    ['W', { dirX: 0, dirY: -1 }, 0, 0, -1],
    ['S', { dirX: 0, dirY: 1 }, Math.PI, 0, 1],
    ['E', { dirX: 1, dirY: 0 }, Math.PI / 2, 1, 0],
    ['A', { dirX: -1, dirY: 0 }, -Math.PI / 2, -1, 0],
  ];

  for (
    const [key, direction, expectedRotation, expectedX, expectedY] of cases
  ) {
    const arrow = resolveZoneMapArrow({ ...direction, moving: true });
    assert.equal(arrow.hasDirection, true, key);
    assert.equal(arrow.isMoving, true, key);
    assert.equal(arrow.rotation, expectedRotation, key);
    assert.equal(arrow.x, expectedX, key);
    assert.equal(arrow.y, expectedY, key);
  }
});

test('三国新手村在区域主地图使用固定 Y-down 投影像素', () => {
  const runtime = createProjectionRuntime();
  const expected = new Map([
    ['gerania-图本萨', {
      x: 177,
      y: 348,
      image: { naturalWidth: 750, naturalHeight: 1126 },
    }],
    ['esfargo-维奥瓦', {
      x: 1055,
      y: 318,
      image: { naturalWidth: 1250, naturalHeight: 850 },
    }],
    ['elrunie-兰蒂', {
      x: 316,
      y: 556,
      image: { naturalWidth: 1251, naturalHeight: 751 },
    }],
  ]);
  const villages = getStarterVillages();
  assert.equal(villages.length, 3);

  for (const village of villages) {
    const projection = expected.get(village.id);
    assert.ok(projection, `missing expected projection for ${village.id}`);
    assert.deepEqual(
      projectZonePoint(runtime, village.zoneId, village.spawn, projection.image),
      { x: projection.x, y: projection.y },
      village.villageName,
    );
  }
});

test('299 的 Portal 4/20401 经旧区世界到现代本地后再投影到固定像素', () => {
  const runtime = createProjectionRuntime();
  const zone299 = getZone('299');
  const image = { naturalWidth: 1250, naturalHeight: 850 };
  const cases = [
    {
      portalId: 4,
      legacyWorld: { x: 1560, y: 7060 },
      modernLocal: { x: 5560, y: 6060 },
      pixel: { x: 403, y: 422 },
    },
    {
      portalId: 20401,
      legacyWorld: { x: 4592, y: 4818 },
      modernLocal: { x: 8592, y: 3818 },
      pixel: { x: 554, y: 534 },
    },
  ];

  for (const entry of cases) {
    const portal = getPortal(entry.portalId);
    assert.ok(portal, `missing portal ${entry.portalId}`);
    assert.equal(portal.zoneId, 204);
    assert.deepEqual(
      { x: portal.x, y: portal.y },
      entry.legacyWorld,
      `portal ${entry.portalId} legacy world`,
    );

    const modern = projectLegacyWorldCoordinate(
      zone299,
      portal.x,
      portal.y,
    );
    assertClose(modern.x, entry.modernLocal.x);
    assertClose(modern.y, entry.modernLocal.y);
    assert.deepEqual(
      {
        x: Math.round(modern.x),
        y: Math.round(modern.y),
      },
      entry.modernLocal,
      `portal ${entry.portalId} modern local`,
    );
    assert.deepEqual(
      projectZonePoint(runtime, '299', modern, image),
      entry.pixel,
      `portal ${entry.portalId} region-map pixel`,
    );
  }
});
