import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
  getEtcZoneAssetManifest,
} from '../src/etc-zone-assets.js';
import {
  ETC_ZONE_CANONICAL_SCENE_IDS,
  getEtcZoneSceneIdentity,
} from '../public/etc-zone-identity.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'rf-w023-interior-zones');
const reportJsonPath = path.join(outputDir, 'report.json');
const reportMarkdownPath = path.join(outputDir, 'report.md');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const manifest = getEtcZoneAssetManifest();
const zoneEntries = new Map(
  manifest.zones.map((entry) => [String(entry.zoneId), entry]),
);
const starterVillages = new Map(
  getStarterVillages().map((entry) => [entry.id, entry]),
);

fs.mkdirSync(outputDir, { recursive: true });

const EXPECTED_MANIFEST_SUMMARY = {
  zones: 9,
  zonesWithPrimitives: 9,
  primitives: 12000,
  vertexCount: 1048758,
  triangleCount: 727206,
  runtimeTextures: 180,
  originalPngEntries: 173,
  ddsDerivedTextures: 7,
  missingOriginalPngs: 7,
  unresolvedTextureRefs: 0,
  archivedNifs: 11,
  archivedRaws: 8,
  auxiliaryNifs: 2,
};

const EXPECTED_ZONE_RUNTIME = {
  120: {
    batches: 13,
    primitives: 62,
    vertices: 21012,
    triangles: 20127,
    textures: 13,
    bvhTriangles: 19025,
    bvhSourceTriangles: 19025,
    bvhNodes: 8191,
  },
  121: {
    batches: 42,
    primitives: 3189,
    vertices: 220398,
    triangles: 112087,
    textures: 39,
    bvhTriangles: 112071,
    bvhSourceTriangles: 112071,
    bvhNodes: 32767,
  },
  131: {
    batches: 39,
    primitives: 6673,
    vertices: 434131,
    triangles: 221127,
    textures: 34,
    bvhTriangles: 221089,
    bvhSourceTriangles: 221111,
    bvhNodes: 65535,
  },
  220: {
    batches: 51,
    primitives: 559,
    vertices: 94629,
    triangles: 182625,
    textures: 51,
    bvhTriangles: 66479,
    bvhSourceTriangles: 180133,
    bvhNodes: 18269,
  },
  221: {
    batches: 13,
    primitives: 517,
    vertices: 77735,
    triangles: 35900,
    textures: 13,
    bvhTriangles: 35662,
    bvhSourceTriangles: 35662,
    bvhNodes: 13979,
  },
  222: {
    batches: 8,
    primitives: 113,
    vertices: 13537,
    triangles: 12120,
    textures: 6,
    bvhTriangles: 11059,
    bvhSourceTriangles: 11059,
    bvhNodes: 4095,
  },
  320: {
    batches: 6,
    primitives: 231,
    vertices: 58877,
    triangles: 54976,
    textures: 5,
    bvhTriangles: 45279,
    bvhSourceTriangles: 45279,
    bvhNodes: 16383,
  },
  321: {
    batches: 4,
    primitives: 509,
    vertices: 112165,
    triangles: 76764,
    textures: 2,
    bvhTriangles: 36090,
    bvhSourceTriangles: 36090,
    bvhNodes: 14835,
  },
  520: {
    batches: 9,
    primitives: 147,
    vertices: 16274,
    triangles: 11480,
    textures: 9,
    bvhTriangles: 11480,
    bvhSourceTriangles: 11480,
    bvhNodes: 4095,
  },
};

const RUNS = [
  {
    zoneId: '120',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    countryName: '北海之国',
    expectedPath: ['199', '120'],
  },
  {
    zoneId: '121',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    countryName: '北海之国',
    expectedPath: ['199', '121'],
  },
  {
    zoneId: '122',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    countryName: '北海之国',
    expectedPath: ['199', '122'],
  },
  {
    zoneId: '131',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    countryName: '北海之国',
    expectedPath: ['199', '121', '131'],
  },
  {
    zoneId: '220',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    countryName: '辽野之国',
    expectedPath: ['299', '220'],
  },
  {
    zoneId: '221',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    countryName: '辽野之国',
    expectedPath: ['299', '221'],
  },
  {
    zoneId: '222',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    countryName: '辽野之国',
    expectedPath: ['299', '222'],
  },
  {
    zoneId: '320',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    countryName: '日出之国',
    expectedPath: ['399', '320'],
  },
  {
    zoneId: '321',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    countryName: '日出之国',
    expectedPath: ['399', '321'],
  },
  {
    zoneId: '322',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    countryName: '日出之国',
    expectedPath: ['399', '322'],
  },
  {
    zoneId: '520',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    countryName: '北海之国',
    expectedPath: ['199', '599', '520'],
    ticketItemKey: '2031',
  },
].map((run) => ({
  ...run,
  zoneName: WORLDS.get(run.zoneId)?.name ?? run.zoneId,
  screenshot: `zone-${run.zoneId}.png`,
}));

function loadTimeoutFor(zoneId) {
  if (zoneId === '131') return 180_000;
  if (zoneId === '121') return 150_000;
  if (zoneId === '321') return 120_000;
  return 90_000;
}

function createDeterministicRandom() {
  let seed = 1;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

const serverErrors = [];
const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
  mobAiEnabled: false,
  random: createDeterministicRandom(),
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
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;
const runId = Date.now().toString().slice(-8);

const report = {
  issue: '#90 / RF-W023',
  startedAt: new Date().toISOString(),
  baseUrl,
  environment: {
    browser: chromePath,
    node: process.version,
    mobAiEnabled: false,
    random: 'park-miller-seed-1',
  },
  manifest: {
    identity: manifest.identity ?? null,
    summary: manifest.summary ?? null,
    zoneIds: manifest.zones.map((entry) => entry.zoneId),
  },
  routes: null,
  forbiddenAssetRoutes: null,
  travelNetwork: null,
  zones: [],
  assertions: {},
  serverErrors,
  artifacts: {},
};

async function api(endpoint, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `${method} ${endpoint}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function requestStatus(endpoint, method = 'HEAD') {
  const response = await fetch(`${baseUrl}${endpoint}`, { method });
  await response.arrayBuffer();
  return response.status;
}

function runtimeExpectation(zoneId) {
  const identity = getEtcZoneSceneIdentity(zoneId);
  assert.ok(identity, `Zone ${zoneId} 缺少场景身份`);
  const entry = zoneEntries.get(identity.assetZoneId);
  assert.ok(entry, `Zone ${identity.assetZoneId} 缺少归档清单`);
  const expected = EXPECTED_ZONE_RUNTIME[identity.assetZoneId];
  assert.ok(expected, `Zone ${identity.assetZoneId} 缺少运行期期望`);
  assert.equal(entry.summary.primitiveCount, expected.primitives);
  assert.equal(entry.summary.vertexCount, expected.vertices);
  assert.equal(entry.summary.triangleCount, expected.triangles);
  assert.equal(entry.usedTextureFiles.length, expected.textures);
  return { identity, entry, expected };
}

function assertStaticContracts() {
  assert.deepEqual(ETC_ZONE_CANONICAL_SCENE_IDS, [
    '120', '121', '131', '220', '221', '222', '320', '321', '520',
  ]);
  assert.deepEqual(ETC_ZONE_ACTIVE_INTERIOR_IDS, [
    '120', '121', '122', '131', '220', '221', '222', '320', '321', '322', '520',
  ]);
  assert.deepEqual({ ...ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID }, {
    122: '222',
    322: '222',
  });
  assert.deepEqual(ETC_ZONE_SERVER_ONLY_SHADOW_IDS, ['420']);
  assert.deepEqual(ETC_ZONE_RAW_NAMES, [
    'v121.raw',
    'v131.raw',
    'v220.raw',
    'v221.raw',
    'v222.raw',
    'v320.raw',
    'v321.raw',
    'v520.raw',
  ]);
  assert.deepEqual(ETC_ZONE_AUXILIARY_NIF_NAMES, ['v220.nif', 'v520.nif']);

  for (const [key, expected] of Object.entries(EXPECTED_MANIFEST_SUMMARY)) {
    assert.equal(manifest.summary[key], expected, `manifest.summary.${key}`);
  }
  assert.deepEqual(
    manifest.zones.map((entry) => String(entry.zoneId)),
    [...ETC_ZONE_CANONICAL_SCENE_IDS],
  );
  assert.equal(WORLDS.has('420'), false);
  assert.deepEqual(
    [...WORLDS.values()]
      .filter((world) => world.interiorScene)
      .map((world) => world.id)
      .sort(),
    [...ETC_ZONE_ACTIVE_INTERIOR_IDS].sort(),
  );
  assert.deepEqual(
    [...WORLDS.values()]
      .filter((world) => !world.interiorScene)
      .map((world) => world.id)
      .sort(),
    ['199', '299', '399', '410', '499', '599'],
  );
  assert.deepEqual(
    RUNS.map((run) => run.zoneId).sort(),
    [...ETC_ZONE_ACTIVE_INTERIOR_IDS].sort(),
  );
  for (const run of RUNS) {
    const village = starterVillages.get(run.starterVillageId);
    assert.ok(village, `缺少新手村 ${run.starterVillageId}`);
    assert.equal(village.zoneId, run.startZoneId);
    assert.equal(village.countryName, run.countryName);
    assert.equal(run.expectedPath[0], run.startZoneId);
    assert.equal(run.expectedPath.at(-1), run.zoneId);
    runtimeExpectation(run.zoneId);
  }
}

async function assertServerAssetRoutes() {
  report.routes = {
    canonicalHeads: {},
    auxiliaryNifHeads: {},
    rawHeads: {},
  };
  for (const zoneId of ETC_ZONE_CANONICAL_SCENE_IDS) {
    const modelStatus = await requestStatus(
      `/api/etc-zone-assets/zones/z${zoneId}.json`,
    );
    const nifStatus = await requestStatus(
      `/api/etc-zone-assets/nifs/z${zoneId}.nif`,
    );
    report.routes.canonicalHeads[zoneId] = {
      model: modelStatus,
      nif: nifStatus,
    };
    assert.equal(modelStatus, 200, `z${zoneId}.json HEAD`);
    assert.equal(nifStatus, 200, `z${zoneId}.nif HEAD`);
  }
  for (const fileName of ETC_ZONE_AUXILIARY_NIF_NAMES) {
    const status = await requestStatus(
      `/api/etc-zone-assets/auxiliary-nifs/${fileName}`,
    );
    report.routes.auxiliaryNifHeads[fileName] = status;
    assert.equal(status, 200, `${fileName} HEAD`);
  }
  for (const fileName of ETC_ZONE_RAW_NAMES) {
    const status = await requestStatus(
      `/api/etc-zone-assets/raw/${fileName}`,
    );
    report.routes.rawHeads[fileName] = status;
    assert.equal(status, 200, `${fileName} HEAD`);
  }

  const forbiddenPaths = [
    '/api/etc-zone-assets/zones/z122.json',
    '/api/etc-zone-assets/zones/z322.json',
    '/api/etc-zone-assets/zones/z420.json',
    '/api/etc-zone-assets/nifs/z122.nif',
    '/api/etc-zone-assets/nifs/z322.nif',
    '/api/etc-zone-assets/nifs/z420.nif',
    '/api/etc-zone-assets/textures/z122_00.png',
    '/api/etc-zone-assets/textures/z322_00.png',
    '/api/etc-zone-assets/textures/z420_00.png',
    '/api/etc-zone-assets/raw/v120.raw',
    '/api/etc-zone-assets/raw/v420.raw',
    '/api/etc-zone-assets/raw/v121s.raw',
  ];
  report.forbiddenAssetRoutes = {};
  for (const endpoint of forbiddenPaths) {
    const status = await requestStatus(endpoint);
    report.forbiddenAssetRoutes[endpoint] = status;
    assert.equal(status, 404, `${endpoint} 必须保持 404`);
  }
}

async function createIdentity(run, index) {
  const suffix = `${String(index + 1).padStart(2, '0')}`;
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username: `w023${runId}${suffix}`,
      displayName: `地图验收${suffix}`,
      password: 'RFW023QA-2026!',
    },
  });
  const created = await api('/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `地图旅人${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: run.starterVillageId,
    },
  });
  assert.equal(created.character.worldId, run.startZoneId);
  assert.equal(
    created.character.origin?.starterVillageId,
    run.starterVillageId,
  );

  let ticket = null;
  if (run.ticketItemKey) {
    app.database.addInventoryItems(
      created.character.id,
      [{ itemKey: run.ticketItemKey, quantity: 1 }],
      {
        [run.ticketItemKey]: {
          stackable: true,
          maxStack: 999,
        },
      },
      app.hub.config.inventorySlots,
    );
    const inventory = await api(
      `/api/inventory?characterId=${created.character.id}`,
      { token: registration.token },
    );
    const ticketRows = inventory.items.filter(
      (item) => String(item.itemKey) === String(run.ticketItemKey),
    );
    assert.equal(ticketRows.reduce((sum, item) => sum + item.quantity, 0), 1);
    assert.ok(ticketRows.every((item) => (
      Number.isInteger(item.slot)
      && item.slot >= 0
      && item.slot < app.hub.config.inventorySlots
      && !item.equippedSlot
    )));
    ticket = {
      itemKey: run.ticketItemKey,
      countBeforeRoute: 1,
      slot: ticketRows[0].slot,
    };
  }

  return {
    token: registration.token,
    character: created.character,
    ticket,
  };
}

async function ensureTravelNetwork(identity) {
  if (report.travelNetwork) return report.travelNetwork;
  const network = await api('/api/travel-network', { token: identity.token });
  report.travelNetwork = {
    nodes: network.nodes.length,
    edges: network.edges.length,
    starterVillages: network.starterVillages.length,
    stats: network.stats,
  };
  assert.equal(network.nodes.length, 17);
  assert.equal(network.edges.length, 18);
  assert.equal(network.starterVillages.length, 3);
  assert.equal(network.stats.webDerivedEdges, 0);
  assert.equal(network.stats.ticketRequiredDirections, 2);
  return report.travelNetwork;
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    etcZoneAssetRequests: [],
    etcZoneAssetResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith('/api/etc-zone-assets/')) {
      diagnostics.etcZoneAssetRequests.push({
        method: request.method(),
        pathname,
        url: request.url(),
      });
    }
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.startsWith('/api/etc-zone-assets/')) {
      diagnostics.etcZoneAssetResponses.push({
        method: response.request().method(),
        pathname,
        status: response.status(),
        url: response.url(),
      });
    }
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        status: response.status(),
        url: response.url(),
      });
    }
  });
  return diagnostics;
}

async function enterCharacter(page, identity, run) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('#openCharacterCreate').click();
  await page.locator('#characterCreateView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  await page.waitForFunction(() => (
    document.querySelectorAll('#characterRace option').length > 0
    && document.querySelectorAll('#characterStarterVillage option').length === 3
  ), null, { timeout: 20_000 });
  await page.locator('#characterCreateBack').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#characterCreateView').waitFor({
    state: 'hidden',
    timeout: 20_000,
  });
  await card.waitFor({ state: 'visible', timeout: 15_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 20_000 });
  await waitForWorldReady(page, run.startZoneId);
}

async function waitForWorldReady(page, zoneId) {
  const worldName = WORLDS.get(zoneId)?.name ?? zoneId;
  await page.waitForFunction(({ expectedName }) => {
    const hud = document.querySelector('#hudWorldName')?.textContent?.trim() ?? '';
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const errorText = (
      !error?.hidden
        ? document.querySelector('#gameErrorText')?.textContent?.trim()
        : ''
    ) || '';
    if (errorText) {
      throw new Error(`进入 Zone ${expectedName} 失败：${errorText}`);
    }
    return (
      hud === expectedName
      && loading?.hidden === true
      && error?.hidden === true
    );
  }, { expectedName: worldName }, { timeout: loadTimeoutFor(zoneId) });
}

async function openWorldDrawerForTravel(page, currentZoneId) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const visible = await page
      .locator('#utilityDrawer')
      .isVisible()
      .catch(() => false);
    if (!visible) {
      await page.evaluate(() => {
        document.querySelector('.dock-actions [data-drawer="world"]')?.click();
      });
    }
    try {
      await page.locator('#utilityDrawer').waitFor({
        state: 'visible',
        timeout: 3_000,
      });
      await page.locator('#utilityDrawerBody .travel-current').waitFor({
        state: 'visible',
        timeout: 3_000,
      });
      await page.locator('#utilityDrawerBody [data-route-world]').first().waitFor({
        state: 'attached',
        timeout: 5_000,
      });
      const title = await page
        .locator('#utilityDrawerBody .travel-current strong')
        .first()
        .textContent();
      assert.equal(
        title?.trim(),
        WORLDS.get(currentZoneId)?.name,
        `Zone ${currentZoneId} 世界抽屉当前位置`,
      );
      return;
    } catch (error) {
      if (attempt === 5) throw error;
      await page.waitForTimeout(350);
    }
  }
}

async function waitForRouteActionEnabled(page) {
  await page.locator('#utilityDrawerBody .travel-route-actions .travel-button')
    .waitFor({ state: 'visible', timeout: 5_000 });
  await page.waitForFunction(() => {
    const button = document.querySelector(
      '#utilityDrawerBody .travel-route-actions .travel-button',
    );
    return Boolean(button && !button.disabled);
  }, null, { timeout: 10_000 });
}

async function travelTo(page, run, identity) {
  let currentZoneId = run.startZoneId;
  const visited = [currentZoneId];
  let ticketLabel = null;
  let routeText = '';
  let routeHopText = '';

  await openWorldDrawerForTravel(page, currentZoneId);
  if (run.ticketItemKey) {
    const ticketCard = page.locator('#utilityDrawerBody .travel-destination').filter({
      has: page.locator('[data-travel-world="599"]'),
    });
    ticketLabel = await ticketCard.count() > 0
      ? await ticketCard.first().textContent().catch(() => '')
      : '';
  }
  await page
    .locator(`#utilityDrawerBody [data-route-world="${run.zoneId}"]`)
    .evaluate((element) => element.click());
  await waitForRouteActionEnabled(page);
  routeText = (await page.locator('#utilityDrawerBody .travel-route-path').textContent())
    ?.trim() ?? '';
  routeHopText = (await page.locator(
    '#utilityDrawerBody .travel-route-planner .skill-point-badge',
  ).textContent())?.trim() ?? '';

  assert.equal(
    routeHopText,
    `${run.expectedPath.length - 1} 跳`,
    `Zone ${run.zoneId} 路线跳数`,
  );
  for (const zoneId of run.expectedPath) {
    assert.match(
      routeText,
      new RegExp(WORLDS.get(zoneId)?.name ?? zoneId),
      `Zone ${run.zoneId} 规划路径包含 ${zoneId}`,
    );
  }

  for (let hop = 1; hop < run.expectedPath.length; hop += 1) {
    const expectedNextId = run.expectedPath[hop];
    const button = page.locator(
      '#utilityDrawerBody .travel-route-actions .travel-button',
    );
    await waitForRouteActionEnabled(page);
    const nextZoneId = await button.getAttribute('data-travel-world');
    assert.equal(nextZoneId, expectedNextId, `Zone ${run.zoneId} 第 ${hop} 跳`);
    await button.evaluate((element) => element.click());
    await waitForWorldReady(page, nextZoneId);
    visited.push(nextZoneId);
    currentZoneId = nextZoneId;
    if (currentZoneId !== run.zoneId) {
      await openWorldDrawerForTravel(page, currentZoneId);
      await waitForRouteActionEnabled(page);
    }
  }

  assert.equal(currentZoneId, run.zoneId);
  assert.deepEqual(visited, run.expectedPath);

  let ticketAfter = null;
  if (run.ticketItemKey) {
    if (!/需票券/.test(ticketLabel ?? '')) {
      throw new Error(`Zone ${run.zoneId} 路线未显示票券要求`);
    }
    const inventory = await api(
      `/api/inventory?characterId=${identity.character.id}`,
      { token: identity.token },
    );
    const remaining = inventory.items
      .filter((item) => String(item.itemKey) === String(run.ticketItemKey))
      .reduce((sum, item) => sum + item.quantity, 0);
    ticketAfter = remaining;
    assert.equal(remaining, 0, `Zone ${run.zoneId} 应消耗票券 ${run.ticketItemKey}`);
    identity.ticket = {
      ...identity.ticket,
      countAfterRoute: remaining,
    };
  }

  return {
    visited,
    routeText,
    routeHopText,
    ticketLabel: ticketLabel?.trim() || null,
    ticket: identity.ticket
      ? { ...identity.ticket, countAfterRoute: ticketAfter }
      : null,
  };
}

async function waitForInteriorReady(page, run) {
  const { identity, expected } = runtimeExpectation(run.zoneId);
  const modelKey = `z${identity.assetZoneId}`;
  await page.waitForFunction(({
    targetKey,
    worldName,
    logicalZoneId,
    assetZoneId,
    primitives,
    vertices,
    triangles,
    textures,
    batches,
  }) => {
    const error = document.querySelector('#gameError');
    const errorText = (
      !error?.hidden
        ? document.querySelector('#gameErrorText')?.textContent?.trim()
        : ''
    ) || '';
    if (errorText) {
      throw new Error(`进入 Zone ${worldName} 失败：${errorText}`);
    }
    if (document.querySelector('#hudWorldName')?.textContent?.trim() !== worldName) {
      return false;
    }
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const model = assets.interiorSceneModels?.[targetKey];
    const scene = assets.interiorScene;
    if (model?.status === 'error' || model?.status === 'partial') {
      throw new Error(
        `Zone ${logicalZoneId} 模型状态 ${model.status}：`
        + `${model.error ?? model.missingTextures?.join(',') ?? 'unknown'}`,
      );
    }
    const occlusion = assets.camera?.interiorOcclusion;
    return (
      model?.status === 'ready'
      && model?.hasGpu === true
      && model?.assetZoneId === assetZoneId
      && model?.logicalZoneId === logicalZoneId
      && model?.primitives === primitives
      && model?.vertices === vertices
      && model?.triangles === triangles
      && model?.textures === textures
      && model?.readyTextures === textures
      && model?.batches === batches
      && model?.drawableBatches === batches
      && Array.isArray(model?.missingTextures)
      && model.missingTextures.length === 0
      && Array.isArray(model?.textureErrors)
      && model.textureErrors.length === 0
      && scene?.total === 1
      && scene?.real === 1
      && scene?.partial === 0
      && scene?.failed === 0
      && scene?.loading === 0
      && scene?.primitives === primitives
      && scene?.batches === batches
      && scene?.drawableBatches === batches
      && scene?.vertices === vertices
      && scene?.triangles === triangles
      && scene?.textures === textures
      && scene?.missingTextures === 0
      && Object.keys(scene?.errors ?? {}).length === 0
      && Object.keys(scene?.textureErrors ?? {}).length === 0
      && Object.keys(scene?.fallbackReasons ?? {}).length === 0
      && assets.portals?.loading === 0
      && assets.portals?.fallback === 0
      && assets.render?.loading === 0
      && assets.render?.fallback === 0
      && occlusion?.active === true
      && occlusion?.sceneId === targetKey
      && occlusion?.bvh?.triangleCount > 0
    );
  }, {
    targetKey: modelKey,
    worldName: run.zoneName,
    logicalZoneId: identity.logicalZoneId,
    assetZoneId: identity.assetZoneId,
    primitives: expected.primitives,
    vertices: expected.vertices,
    triangles: expected.triangles,
    textures: expected.textures,
    batches: expected.batches,
  }, {
    polling: 500,
    timeout: loadTimeoutFor(run.zoneId),
  });
}

async function readState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const interiorSceneModels = assets.interiorSceneModels ?? {};
    const portals = assets.portals ?? null;
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      zoneMeta: document.querySelector('#hudZoneMeta')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      interiorScene: assets.interiorScene ?? null,
      interiorSceneModels,
      interiorSceneModelKeys: Object.keys(interiorSceneModels).sort(),
      portals: portals ? {
        total: portals.total,
        real: portals.real,
        fallback: portals.fallback,
        loading: portals.loading,
      } : null,
      characterRender: assets.render ?? null,
      cameraOcclusion: assets.camera?.interiorOcclusion ?? null,
      viewport: {
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerHeight: window.innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
      },
    };
  });
}

async function readStage(identity) {
  const response = await api(
    `/api/characters/${identity.character.id}/stage`,
    { token: identity.token },
  );
  const scene = response.world?.interiorScene ?? null;
  return {
    raw: response,
    summary: {
      worldId: response.world?.id ?? null,
      worldName: response.world?.name ?? null,
      characterWorldId: response.character?.worldId ?? null,
      interiorScene: scene ? {
        id: scene.id,
        zoneId: scene.zoneId,
        logicalZoneId: scene.logicalZoneId,
        assetZoneId: scene.assetZoneId,
        modelId: scene.modelId,
        modelUrl: scene.modelUrl,
        aliasIdentity: scene.aliasIdentity,
        aliasProvenance: scene.aliasProvenance,
        textureFileCount: scene.textureFiles?.length ?? 0,
        primitiveCount: scene.primitiveCount,
        vertexCount: scene.vertexCount,
        triangleCount: scene.triangleCount,
      } : null,
    },
  };
}

function validateStageScene(stage, run) {
  const { identity, entry, expected } = runtimeExpectation(run.zoneId);
  const response = stage.raw;
  const scene = response.world?.interiorScene;
  assert.ok(scene, `Zone ${run.zoneId} stage 缺少 interiorScene`);
  assert.equal(response.world.id, run.zoneId);
  assert.equal(response.world.name, run.zoneName);
  assert.equal(response.character.worldId, run.zoneId);
  assert.equal(
    response.world.portals?.length,
    WORLDS.get(run.zoneId).portals.length,
  );
  assert.equal(scene.id, `z${identity.logicalZoneId}`);
  assert.equal(scene.zoneId, identity.logicalZoneId);
  assert.equal(scene.logicalZoneId, identity.logicalZoneId);
  assert.equal(scene.assetZoneId, identity.assetZoneId);
  assert.equal(scene.modelId, `z${identity.assetZoneId}`);
  assert.equal(
    scene.modelUrl,
    `/api/etc-zone-assets/zones/z${identity.assetZoneId}.json`,
  );
  assert.deepEqual({ ...scene.aliasIdentity }, { ...identity });
  assert.deepEqual(scene.textureFiles, entry.usedTextureFiles);
  assert.equal(scene.primitiveCount, expected.primitives);
  assert.equal(scene.vertexCount, expected.vertices);
  assert.equal(scene.triangleCount, expected.triangles);
  if (identity.isAlias) {
    assert.deepEqual(scene.aliasProvenance, {
      logicalZoneId: identity.logicalZoneId,
      assetZoneId: identity.assetZoneId,
      sourceEntryName: entry.sourceEntryName,
      aliasRule: identity.aliasRule,
    });
  } else {
    assert.equal(scene.aliasProvenance, null);
  }
}

function validateInteriorState(state, run, route) {
  const { identity, expected } = runtimeExpectation(run.zoneId);
  const modelKey = `z${identity.assetZoneId}`;
  const model = state.interiorSceneModels[modelKey];
  const scene = state.interiorScene;
  const occlusion = state.cameraOcclusion;

  assert.ok(model, `Zone ${run.zoneId} 缺少 ${modelKey} 模型诊断`);
  assert.deepEqual(state.interiorSceneModelKeys, [modelKey]);
  assert.equal(state.worldName, run.zoneName);
  assert.equal(model.status, 'ready');
  assert.equal(model.zoneId, identity.assetZoneId);
  assert.equal(model.assetZoneId, identity.assetZoneId);
  assert.equal(model.logicalZoneId, identity.logicalZoneId);
  assert.deepEqual(model.logicalZoneIds, [identity.logicalZoneId]);
  assert.deepEqual({ ...model.aliasIdentity }, { ...identity });
  assert.equal(
    model.requestUrl,
    `/api/etc-zone-assets/zones/z${identity.assetZoneId}.json`,
  );
  assert.equal(model.primitives, expected.primitives);
  assert.equal(model.vertices, expected.vertices);
  assert.equal(model.triangles, expected.triangles);
  assert.equal(model.textures, expected.textures);
  assert.equal(model.readyTextures, expected.textures);
  assert.equal(model.batches, expected.batches);
  assert.equal(model.drawableBatches, expected.batches);
  assert.equal(model.hasGpu, true);
  assert.equal(model.error, null);
  assert.deepEqual(model.missingTextures, []);
  assert.deepEqual(model.textureErrors, []);
  assert.equal(model.placementSource, 'web-replica-presentation-fit');
  assert.equal(model.precision, 'B-inferred/presentation-only');

  assert.ok(scene, `Zone ${run.zoneId} 缺少场景渲染诊断`);
  assert.equal(scene.total, 1);
  assert.equal(scene.real, 1);
  assert.equal(scene.partial, 0);
  assert.equal(scene.failed, 0);
  assert.equal(scene.loading, 0);
  assert.equal(scene.primitives, expected.primitives);
  assert.equal(scene.batches, expected.batches);
  assert.equal(scene.drawableBatches, expected.batches);
  assert.equal(scene.vertices, expected.vertices);
  assert.equal(scene.triangles, expected.triangles);
  assert.equal(scene.textures, expected.textures);
  assert.equal(scene.missingTextures, 0);
  assert.deepEqual(scene.errors, {});
  assert.deepEqual(scene.textureErrors, {});
  assert.deepEqual(scene.fallbackReasons, {});

  assert.ok(state.portals, `Zone ${run.zoneId} 缺少传送门诊断`);
  const expectedVisiblePortals = WORLDS.get(run.zoneId).portals.filter(
    (portal) => portal.visible !== false && portal.visibleInWorld !== false,
  ).length;
  assert.equal(state.portals.total, expectedVisiblePortals);
  assert.equal(state.portals.real, state.portals.total);
  assert.equal(state.portals.fallback, 0);
  assert.equal(state.portals.loading, 0);

  assert.ok(state.characterRender, `Zone ${run.zoneId} 缺少角色渲染诊断`);
  assert.ok(state.characterRender.real > 0);
  assert.equal(state.characterRender.fallback, 0);
  assert.equal(state.characterRender.loading, 0);

  assert.ok(occlusion, `Zone ${run.zoneId} 缺少室内相机遮挡诊断`);
  assert.equal(occlusion.active, true);
  assert.equal(occlusion.authoritativeCollision, false);
  assert.equal(occlusion.collisionLayer, 'presentation-only');
  assert.equal(occlusion.sceneId, modelKey);
  assert.equal(occlusion.error, null);
  assert.equal(occlusion.bvh?.triangleCount, expected.bvhTriangles);
  assert.equal(
    occlusion.bvh?.sourceTriangleCount,
    expected.bvhSourceTriangles,
  );
  assert.equal(occlusion.bvh?.nodeCount, expected.bvhNodes);
  assert.equal(occlusion.bvh?.includeTransparent, false);

  assert.deepEqual(route.visited, run.expectedPath);
  assert.equal(state.viewport.scrollWidth <= state.viewport.innerWidth, true);
}

function validateNetwork(diagnostics, run) {
  const { identity, entry } = runtimeExpectation(run.zoneId);
  const targetModelPath =
    `/api/etc-zone-assets/zones/z${identity.assetZoneId}.json`;
  const requestedAssetIds = new Set(
    run.expectedPath
      .map((zoneId) => getEtcZoneSceneIdentity(zoneId)?.assetZoneId)
      .filter(Boolean),
  );
  const requests = diagnostics.etcZoneAssetRequests;
  const responses = diagnostics.etcZoneAssetResponses;

  assert.ok(requests.length > 0);
  assert.ok(responses.length > 0);
  assert.equal(
    responses.every((response) => response.status === 200),
    true,
  );

  for (const entryItem of [...requests, ...responses]) {
    const match =
      /^\/api\/etc-zone-assets\/(?:zones\/z(\d{3})\.json|textures\/z(\d{3})_\d{2}\.png)$/
        .exec(entryItem.pathname);
    assert.ok(match, `意外的室内资产请求：${entryItem.pathname}`);
    const assetId = match[1] ?? match[2];
    assert.equal(
      requestedAssetIds.has(assetId),
      true,
      `Zone ${run.zoneId} 请求了路径外的资产 ${assetId}`,
    );
  }
  assert.equal(
    [...requests, ...responses].some((entryItem) => (
      /(?:z122|z322|z420)/i.test(entryItem.pathname)
    )),
    false,
  );

  const targetModelResponses = responses.filter(
    (response) => response.pathname === targetModelPath,
  );
  assert.equal(targetModelResponses.length, 1);
  for (const fileName of entry.usedTextureFiles) {
    const expectedPath = `/api/etc-zone-assets/textures/${fileName}`;
    assert.equal(
      responses.filter((response) => response.pathname === expectedPath).length,
      1,
      `Zone ${run.zoneId} 贴图请求次数 ${fileName}`,
    );
  }
}

function assertCleanDiagnostics(diagnostics) {
  assert.deepEqual(diagnostics.consoleErrors, []);
  assert.deepEqual(diagnostics.pageErrors, []);
  assert.deepEqual(diagnostics.requestFailures, []);
  assert.deepEqual(diagnostics.failedResponses, []);
}

async function runZone(browser, run, index) {
  const identity = await createIdentity(run, index);
  await ensureTravelNetwork(identity);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((token) => {
    localStorage.setItem('gayax-web-session-v1', token);
  }, identity.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);

  await enterCharacter(page, identity, run);
  const route = await travelTo(page, run, identity);
  await waitForInteriorReady(page, run);
  await page.waitForTimeout(800);
  const state = await readState(page);
  const stage = await readStage(identity);
  const screenshotPath = path.join(outputDir, run.screenshot);
  await page.screenshot({ path: screenshotPath });
  activeObservation = {
    zoneId: run.zoneId,
    zoneName: run.zoneName,
    route,
    stage: stage.summary,
    state,
    diagnostics,
  };

  validateInteriorState(state, run, route);
  validateStageScene(stage, run);
  validateNetwork(diagnostics, run);
  assertCleanDiagnostics(diagnostics);

  await context.close();
  const { identity: sceneIdentity } = runtimeExpectation(run.zoneId);
  return {
    zoneId: run.zoneId,
    zoneName: run.zoneName,
    logicalZoneId: sceneIdentity.logicalZoneId,
    assetZoneId: sceneIdentity.assetZoneId,
    modelId: `z${sceneIdentity.assetZoneId}`,
    starterVillageId: run.starterVillageId,
    countryName: run.countryName,
    route,
    stage: stage.summary,
    state,
    diagnostics,
    screenshot: run.screenshot,
  };
}

function buildMarkdown(data) {
  const lines = [
    '# RF-W023 九个主场景与十一个活动室内区浏览器验收',
    '',
    `- 状态：${data.status}`,
    `- Issue：\`${data.issue}\``,
    `- 开始时间：${data.startedAt}`,
    `- 结束时间：${data.finishedAt ?? '未完成'}`,
    `- 内存服务：\`${data.baseUrl}\``,
    `- 浏览器：\`${chromePath}\``,
    '',
    '## 资源与路由',
    '',
  ];
  if (data.manifest.summary) {
    const summary = data.manifest.summary;
    lines.push(
      `- 归档：9 主场景 / 11 活动内部区 / ${summary.archivedRaws} RAW / `
      + `${summary.auxiliaryNifs} 辅助 NIF；`
      + `${summary.primitives} 网格 / ${summary.vertexCount} 顶点 / `
      + `${summary.triangleCount} 三角面 / ${summary.runtimeTextures} 运行期贴图。`,
    );
  }
  if (data.travelNetwork) {
    lines.push(
      `- 传送网络：${data.travelNetwork.nodes} 节点 / `
      + `${data.travelNetwork.edges} 边 / `
      + `${data.travelNetwork.starterVillages} 新手村，`
      + `Web 推导边 ${data.travelNetwork.stats.webDerivedEdges}。`,
    );
  }
  lines.push('', '## 十一区实机路线', '');
  if (data.zones.length === 0) {
    lines.push('- 尚未完成区域验收。');
  } else {
    lines.push(
      '| 逻辑区 | 共享场景 | 路线 | 三角面 | 贴图 | 批次 | 结果 |',
      '| --- | --- | --- | ---: | ---: | ---: | --- |',
    );
    for (const entry of data.zones) {
      const scene = entry.state.interiorScene;
      const model = entry.state.interiorSceneModels[entry.modelId];
      lines.push(
        `| ${entry.logicalZoneId} | ${entry.modelId} | `
        + `${entry.route.visited.join('→')} | ${scene.triangles} | `
        + `${scene.textures} | ${model.batches} | PASS |`,
      );
    }
  }
  lines.push('', '## 关键断言', '');
  for (const [key, value] of Object.entries(data.assertions)) {
    lines.push(`- ${value ? 'PASS' : 'FAIL'} \`${key}\``);
  }
  if (data.error) {
    lines.push('', '## 失败', '', '```text', data.error, '```');
  }
  lines.push(
    '',
    '## 边界',
    '',
    '- 本验收覆盖 9 个 canonical 静态场景与 2 个共享 `z222` 的别名区；420 始终排除在场景资产与 `WORLDS` 之外。',
    '- z222/z520 的动态控制器与粒子未烘焙；RAW 仅归档，不作为权威碰撞。',
    '- Zone 199→599 的票券 2031 由内存测试夹具注入，仅用于验证真实路由校验与消耗链路。',
    '',
  );
  return `${lines.join('\n')}\n`;
}

let browser = null;
let fatalError = null;
let activeRun = null;
let activeObservation = null;
try {
  assertStaticContracts();
  const manifestResponse = await api('/api/etc-zone-assets/manifest');
  assert.deepEqual(
    manifestResponse.identity.canonicalSceneIds,
    [...ETC_ZONE_CANONICAL_SCENE_IDS],
  );
  assert.deepEqual(
    manifestResponse.identity.activeInteriorIds,
    [...ETC_ZONE_ACTIVE_INTERIOR_IDS],
  );
  assert.deepEqual(
    manifestResponse.identity.aliasSceneIds,
    { ...ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID },
  );
  assert.deepEqual(
    manifestResponse.identity.serverOnlyShadowIds,
    [...ETC_ZONE_SERVER_ONLY_SHADOW_IDS],
  );
  await assertServerAssetRoutes();

  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  for (const [index, run] of RUNS.entries()) {
    activeRun = run;
    activeObservation = null;
    const result = await runZone(browser, run, index);
    report.zones.push(result);
    activeRun = null;
    activeObservation = null;
    console.log(
      `PASS Zone ${run.zoneId} ${run.zoneName} `
      + `(${result.logicalZoneId}→${result.modelId})`,
    );
  }
  activeRun = null;

  const aliases = report.zones.filter((entry) => (
    entry.logicalZoneId === '122' || entry.logicalZoneId === '322'
  ));
  const ticketZone = report.zones.find((entry) => entry.zoneId === '520');
  report.assertions = {
    manifestNineCanonicalElevenActiveEightRawTwoAux: (
      manifestResponse.zones.length === 9
      && manifestResponse.identity.activeInteriorIds.length === 11
      && manifestResponse.textures.length === 180
      && ETC_ZONE_RAW_NAMES.length === 8
      && ETC_ZONE_AUXILIARY_NIF_NAMES.length === 2
    ),
    forbiddenAliasShadowAndNoncanonicalRoutesReturn404: (
      Object.values(report.forbiddenAssetRoutes).every((status) => status === 404)
    ),
    allElevenRealRoutesArriveAndRenderExactCounts: (
      report.zones.length === 11
      && report.zones.every((entry) => (
        entry.state.interiorScene.real === 1
        && entry.state.interiorSceneModels[entry.modelId].status === 'ready'
        && entry.state.interiorSceneModels[entry.modelId].hasGpu === true
      ))
    ),
    aggregateElevenRunsMatch12226Primitives1075832Vertices751446Triangles184Textures: (
      report.zones.reduce(
        (sum, entry) => sum + entry.state.interiorScene.primitives,
        0,
      ) === 12226
      && report.zones.reduce(
        (sum, entry) => sum + entry.state.interiorScene.vertices,
        0,
      ) === 1075832
      && report.zones.reduce(
        (sum, entry) => sum + entry.state.interiorScene.triangles,
        0,
      ) === 751446
      && report.zones.reduce(
        (sum, entry) => sum + entry.state.interiorScene.textures,
        0,
      ) === 184
    ),
    aliasesShareZ222AndRequestNoAliasOrShadowAssets: (
      aliases.length === 2
      && aliases.every((entry) => (
        entry.modelId === 'z222'
        && entry.assetZoneId === '222'
        && entry.state.interiorSceneModels.z222.aliasIdentity.isAlias === true
        && entry.stage.interiorScene.modelId === 'z222'
        && entry.diagnostics.etcZoneAssetRequests.every((request) => (
          !/(?:z122|z322|z420)/i.test(request.pathname)
        ))
      ))
    ),
    cameraOcclusionUsesCanonicalSharedSceneWithExactBvh: report.zones.every(
      (entry) => {
        const expected = EXPECTED_ZONE_RUNTIME[entry.assetZoneId];
        return (
          entry.state.cameraOcclusion.sceneId === entry.modelId
          && entry.state.cameraOcclusion.bvh.triangleCount
            === expected.bvhTriangles
          && entry.state.cameraOcclusion.bvh.nodeCount === expected.bvhNodes
          && entry.state.cameraOcclusion.authoritativeCollision === false
        );
      },
    ),
    ticket2031ReallyConsumedOnZone520Route: (
      ticketZone?.route.ticket?.itemKey === '2031'
      && ticketZone.route.ticket.countBeforeRoute === 1
      && ticketZone.route.ticket.countAfterRoute === 0
      && /需票券/.test(ticketZone.route.ticketLabel ?? '')
    ),
    visiblePortalsAndCharactersRenderWithoutFallback: report.zones.every(
      (entry) => (
        entry.state.portals.real === entry.state.portals.total
        && entry.state.portals.fallback === 0
        && entry.state.characterRender.real > 0
        && entry.state.characterRender.fallback === 0
      ),
    ),
    allBrowserRunsNetworkAndConsoleClean: report.zones.every((entry) => (
      entry.diagnostics.consoleErrors.length === 0
      && entry.diagnostics.pageErrors.length === 0
      && entry.diagnostics.requestFailures.length === 0
      && entry.diagnostics.failedResponses.length === 0
      && entry.diagnostics.etcZoneAssetResponses.every(
        (response) => response.status === 200,
      )
    )),
    serverLoggerClean: serverErrors.length === 0,
  };
  assert.equal(
    Object.values(report.assertions).every(Boolean),
    true,
    JSON.stringify(report.assertions),
  );
  report.artifacts = Object.fromEntries(
    report.zones.map((entry) => [
      `zone${entry.logicalZoneId}`,
      path.join(outputDir, entry.screenshot),
    ]),
  );
  report.status = 'passed';
} catch (error) {
  fatalError = error;
  report.status = 'failed';
  if (activeRun) {
    report.failedZone = {
      zoneId: activeRun.zoneId,
      zoneName: activeRun.zoneName,
      expectedPath: activeRun.expectedPath,
    };
  }
  if (activeObservation) {
    report.failureObservation = activeObservation;
  }
  report.error = error?.stack || error?.message || String(error);
} finally {
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, buildMarkdown(report));
}

const summary = {
  report: reportJsonPath,
  markdown: reportMarkdownPath,
  status: report.status,
  assertions: report.assertions,
  routeCount: report.zones.length,
  zones: report.zones.map((entry) => ({
    zoneId: entry.zoneId,
    zoneName: entry.zoneName,
    modelId: entry.modelId,
    route: entry.route.visited,
    primitives: entry.state.interiorScene.primitives,
    vertices: entry.state.interiorScene.vertices,
    triangles: entry.state.interiorScene.triangles,
    textures: entry.state.interiorScene.textures,
    batches: entry.state.interiorScene.batches,
  })),
};
console.log(JSON.stringify(summary, null, 2));
if (fatalError) {
  console.error(fatalError?.stack || fatalError?.message || String(fatalError));
  process.exitCode = 1;
}
