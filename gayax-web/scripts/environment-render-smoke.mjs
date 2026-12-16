import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { getEnvironmentAssetArchive } from '../src/environment-assets.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';
import {
  ENVIRONMENT_PRELOAD_DISTANCE,
  selectEnvironmentPreloadEntries,
  WORLD_CLIENT_UNIT_SCALE,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportJsonPath = path.join(outputDir, 'environment-render-report.json');
const reportMarkdownPath = path.join(outputDir, 'environment-render-report.md');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const archive = getEnvironmentAssetArchive();
const archiveAssets = new Map(
  archive.assets.map((asset) => [asset.id, asset]),
);
const alphaBlendAssetCache = new Map();

function environmentAssetHasAlphaBlend(assetId) {
  if (alphaBlendAssetCache.has(assetId)) {
    return alphaBlendAssetCache.get(assetId);
  }
  const asset = archiveAssets.get(assetId);
  let hasBlend = false;
  if (asset?.meshPath) {
    const packagePath = path.resolve(projectRoot, asset.meshPath);
    const packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const primitives = (packageData.lods ?? [])
      .flatMap((lod) => lod.primitives ?? []);
    hasBlend = primitives.some((primitive) => {
      const alpha = primitive?.alpha ?? {};
      if (
        alpha.blend === true
        || alpha.blending === true
        || alpha.alphaMode === 'blend'
      ) {
        return true;
      }
      return primitive?.materialOnly === true
        && Number.isFinite(Number(primitive?.material?.opacity))
        && Number(primitive.material.opacity) < 1;
    });
  }
  alphaBlendAssetCache.set(assetId, hasBlend);
  return hasBlend;
}

const ZONES = [
  {
    id: 'gerania-图本萨',
    name: '图本萨',
    countryName: '北海之国',
    worldId: '199',
    screenshot: 'environment-zone199.png',
  },
  {
    id: 'esfargo-维奥瓦',
    name: '维奥瓦',
    countryName: '辽野之国',
    worldId: '299',
    screenshot: 'environment-zone299.png',
  },
  {
    id: 'elrunie-兰蒂',
    name: '兰蒂',
    countryName: '日出之国',
    worldId: '399',
    screenshot: 'environment-zone399.png',
  },
];

function expectedEnvironment(zone) {
  const world = WORLDS.get(zone.worldId);
  assert.ok(world, `Zone ${zone.worldId} 必须存在`);
  const records = world.environmentScene?.records ?? [];
  const nearEntries = selectEnvironmentPreloadEntries(records, {
    focus: { x: world.spawn.x, y: world.spawn.y },
    distance: ENVIRONMENT_PRELOAD_DISTANCE,
    limit: Number.MAX_SAFE_INTEGER,
  });
  const assetIds = nearEntries.map((entry) => entry.assetId).sort();
  const nearRecords = records.filter((record) => {
    const distance = Math.max(
      0,
      Math.hypot(record.x - world.spawn.x, record.y - world.spawn.y)
        - Math.max(0, Number(record.footprintRadiusWorld) || 0),
    );
    return distance <= ENVIRONMENT_PRELOAD_DISTANCE;
  });
  const alphaBlendAssetIds = assetIds.filter(environmentAssetHasAlphaBlend);
  const alphaBlendAssetIdSet = new Set(alphaBlendAssetIds);
  return {
    recordCount: records.length,
    propCount: world.props.length,
    portalTriggerCount: world.portals.length,
    visiblePortalCount: world.portals.filter((portal) => portal.visible !== false).length,
    baseMapLayerCount: world.clientDetail?.stats?.layerCount ?? 0,
    detailTextureCount: world.clientDetail?.stats?.detailTextureCount ?? 0,
    decalTextureCount: world.clientDetail?.stats?.decalTextureCount ?? 0,
    lightingTextureCount: world.clientDetail?.stats?.lightingTextureCount ?? 0,
    assetIds,
    nearInstanceCount: nearRecords.length,
    alphaBlendAssetIds,
    alphaBlendCandidateInstanceCount: nearRecords.filter((record) => (
      alphaBlendAssetIdSet.has(record.assetId)
    )).length,
    meshBytes: assetIds.reduce(
      (total, assetId) => total + (archiveAssets.get(assetId)?.meshBytes ?? 0),
      0,
    ),
  };
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    environmentAssetResponses: [],
    clientDetailAssetResponses: [],
  };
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
  page.on('response', (response) => {
    if (response.url().includes('/api/environment-assets/')) {
      diagnostics.environmentAssetResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
    if (response.url().includes('/api/client-detail/assets/')) {
      diagnostics.clientDetailAssetResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });
  return diagnostics;
}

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

async function createIdentity(zone, suffix) {
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username: `env${runId}${suffix}`,
      displayName: `建筑验收${suffix}`,
      password: 'Environment-2026!',
    },
  });
  const created = await api('/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `建筑旅人${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: zone.id,
    },
  });
  return {
    token: registration.token,
    character: created.character,
  };
}

async function enterCharacter(page, identity, zone) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 60000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 30000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90000 });
  await page.waitForFunction((countryName) => (
    document.querySelector('#hudWorldName')?.textContent?.trim() === countryName
  ), zone.countryName, { timeout: 30000 });
}

async function readState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      environment: assets.environment ?? null,
      environmentModels: assets.environmentModels ?? {},
      baseMap: assets.baseMap ?? null,
      clientDetail: assets.clientDetail ?? null,
      villageProps: assets.villageProps ?? null,
      villagePropModels: assets.villagePropModels ?? {},
      portals: assets.portals ?? null,
      characterRender: assets.render ?? null,
      camera: assets.camera ?? null,
    };
  });
}

async function waitForEnvironment(page, zone, expected) {
  await page.waitForFunction(({
    countryName,
    recordCount,
    propCount,
    detailTextureCount,
    decalTextureCount,
    assetIds,
  }) => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    if (document.querySelector('#hudWorldName')?.textContent?.trim() !== countryName) {
      return false;
    }
    const environment = assets.environment;
    const models = assets.environmentModels ?? {};
    const props = assets.villageProps;
    const detail = assets.clientDetail;
    return (
      environment?.total === recordCount
      && environment?.real > 0
      && environment?.loading === 0
      && Object.keys(environment?.errors ?? {}).length === 0
      && assetIds.every((assetId) => (
        models[assetId]?.status === 'ready'
        && models[assetId]?.hasGpu === true
        && models[assetId]?.error === null
      ))
      && props?.real === 0
      && props?.skipped === propCount
      && assets.portals?.total === 0
      && assets.portals?.real === 0
      && assets.portals?.fallback === 0
      && assets.portals?.placements?.length === assets.portals?.total
      && assets.portals?.cameraIntersections === 0
      && assets.portals?.maxWorldHeight === 0
      && assets.portals?.maxScreenFraction === 0
      && assets.render?.fallback === 0
      && assets.render?.loading === 0
      && assets.baseMap?.textureReady === true
      && detail?.texturesReady === true
      && detail?.uploadedDetailLayerCount === detailTextureCount
      && detail?.uploadedDecalLayerCount === decalTextureCount
      && Object.keys(detail?.errors ?? {}).length === 0
    );
  }, {
    countryName: zone.countryName,
    recordCount: expected.recordCount,
    propCount: expected.propCount,
    detailTextureCount: expected.detailTextureCount,
    decalTextureCount: expected.decalTextureCount,
    assetIds: expected.assetIds,
  }, { timeout: 90000 });
}

function drawnAlphaBlendCandidateCount(state, expected) {
  const byAsset = state.environment?.byAsset ?? {};
  return expected.alphaBlendAssetIds.reduce((total, assetId) => (
    total + (Number(byAsset[assetId]) || 0)
  ), 0);
}

function alphaBlendPassMatchesCandidates(state, expected) {
  if (drawnAlphaBlendCandidateCount(state, expected) > 0) {
    return state.environment.alphaBlendInstances > 0;
  }
  if (
    expected.alphaBlendCandidateInstanceCount > 0
    && state.environment.onDemandRequested > 0
  ) {
    return true;
  }
  return state.environment.alphaBlendInstances === 0;
}

function validateState(state, zone, expected, diagnostics) {
  assert.equal(state.worldName, zone.countryName);
  assert.ok(state.environment.real > 0, `${zone.worldId} 应实际绘制环境建筑`);
  assert.ok(
    state.environment.frustumTested > 0,
    `${zone.worldId} 应执行环境视锥裁剪`,
  );
  assert.equal(
    state.environment.real
      + state.environment.cappedByBudget
      + state.environment.culledByFrustum,
    state.environment.frustumTested,
    `${zone.worldId} 视锥内候选、预算裁剪与实绘数量不守恒`,
  );
  assert.equal(
    state.environment.culled,
    state.environment.culledByDistance + state.environment.culledByFrustum,
    `${zone.worldId} 剔除统计不守恒`,
  );
  assert.equal(
    state.environment.real
      + state.environment.culled
      + state.environment.skipped,
    state.environment.total,
    `${zone.worldId} 环境实例总数不守恒`,
  );
  const nearAssetIds = new Set(expected.assetIds);
  assert.ok(
    Object.keys(state.environment.byAsset ?? {}).some((assetId) => (
      nearAssetIds.has(assetId)
    )),
    `${zone.worldId} 出生相机内应有近场真实建筑`,
  );
  assert.equal(state.environment.loading, 0);
  assert.deepEqual(state.environment.errors, {});
  assert.equal(state.villageProps.real, 0);
  assert.equal(state.villageProps.skipped, expected.propCount);
  assert.deepEqual(state.villagePropModels, {});
  assert.equal(state.portals.total, expected.visiblePortalCount);
  assert.equal(state.portals.real, expected.visiblePortalCount);
  assert.equal(state.portals.fallback, 0);
  validatePortalPlacements(state, zone, expected);
  assert.equal(state.characterRender.fallback, 0);
  assert.equal(state.baseMap.textureReady, true);
  assert.equal(
    state.baseMap.uploadedLayerCount,
    expected.baseMapLayerCount,
  );
  assert.equal(state.clientDetail.status, 'runtime-ready');
  assert.equal(state.clientDetail.texturesReady, true);
  assert.equal(state.clientDetail.dataTextureReady, true);
  assert.equal(state.clientDetail.detailTextureReady, true);
  assert.equal(state.clientDetail.decalTextureReady, true);
  assert.equal(
    state.clientDetail.uploadedDetailLayerCount,
    expected.detailTextureCount,
  );
  assert.equal(
    state.clientDetail.uploadedDecalLayerCount,
    expected.decalTextureCount,
  );
  assert.deepEqual(state.clientDetail.errors, {});
  if (drawnAlphaBlendCandidateCount(state, expected) > 0) {
    assert.ok(
      state.environment.alphaBlendInstances > 0,
      `${zone.worldId} 已选中的半透明环境实例应触发半透明绘制`,
    );
  } else if (
    expected.alphaBlendCandidateInstanceCount === 0
    || state.environment.onDemandRequested === 0
  ) {
    assert.equal(
      state.environment.alphaBlendInstances,
      0,
      `${zone.worldId} 未选中已知半透明环境实例，不应出现半透明建筑实例`,
    );
  }
  for (const assetId of expected.assetIds) {
    const model = state.environmentModels[assetId];
    assert.equal(model.status, 'ready', `${assetId} 应为 ready`);
    assert.equal(model.hasGpu, true, `${assetId} 应有 GPU 资源`);
    assert.equal(model.error, null);
    assert.ok(model.triangles > 0, `${assetId} 应包含三角面`);
    assert.ok(model.textures > 0, `${assetId} 应包含真实纹理`);
  }
  assert.equal(
    new Set(diagnostics.clientDetailAssetResponses.map((entry) => entry.url)).size,
    expected.detailTextureCount
      + expected.decalTextureCount
      + expected.lightingTextureCount,
  );
  assert.equal(
    diagnostics.clientDetailAssetResponses.every((entry) => entry.status === 200),
    true,
  );
}

function validatePortalPlacements(state, zone, expected) {
  const portals = state.portals;
  assert.equal(expected.visiblePortalCount, 0);
  assert.ok(expected.portalTriggerCount > 0);
  assert.equal(portals.total, 0, `${zone.worldId} 出生点不应再显示临时实体门`);
  assert.equal(portals.real, 0);
  assert.equal(portals.fallback, 0);
  assert.equal(portals.placements.length, 0);
  assert.deepEqual(portals.byModel, {});
  assert.equal(portals.cameraIntersections, 0);
  assert.equal(portals.maxWorldHeight, 0);
  assert.equal(portals.maxScreenFraction, 0);
}

function validateNetwork(diagnostics, expected) {
  const meshResponses = diagnostics.environmentAssetResponses.filter((entry) => (
    entry.url.includes('/meshes/')
  ));
  const textureResponses = diagnostics.environmentAssetResponses.filter((entry) => (
    entry.url.includes('/textures/')
  ));
  assert.ok(meshResponses.length >= expected.assetIds.length);
  assert.ok(textureResponses.length > 0);
  assert.equal(
    diagnostics.environmentAssetResponses.every((entry) => entry.status === 200),
    true,
  );
  for (const assetId of expected.assetIds) {
    assert.ok(
      meshResponses.some((entry) => entry.url.endsWith(`/meshes/${assetId}.json`)),
      `缺少环境模型请求：${assetId}`,
    );
  }
}

async function exerciseContextRestore(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const canvas = document.querySelector('#gameCanvas');
    const gl = canvas?.getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!gl || !extension) {
      resolve({ supported: false, restored: false });
      return;
    }
    let lostAt = 0;
    const timer = setTimeout(() => {
      reject(new Error('WebGL 上下文恢复超时'));
    }, 15000);
    canvas.addEventListener('webglcontextlost', () => {
      lostAt = performance.now();
      setTimeout(() => extension.restoreContext(), 250);
    }, { once: true });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(timer);
      requestAnimationFrame(() => {
        resolve({
          supported: true,
          restored: gl.isContextLost() === false,
          restoreLatencyMs: performance.now() - lostAt,
        });
      });
    }, { once: true });
    extension.loseContext();
  }));
}

async function runZone(browser, zone, index) {
  const expected = expectedEnvironment(zone);
  const identity = await createIdentity(zone, `${index + 1}`);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, identity.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  await enterCharacter(page, identity, zone);
  await waitForEnvironment(page, zone, expected);
  await page.waitForTimeout(1200);
  const state = await readState(page);
  validateState(state, zone, expected, diagnostics);
  validateNetwork(diagnostics, expected);
  const screenshotPath = path.join(outputDir, zone.screenshot);
  await page.screenshot({ path: screenshotPath });
  let contextRestore = null;
  if (zone.worldId === '199') {
    contextRestore = await exerciseContextRestore(page);
    await page.waitForTimeout(900);
    await waitForEnvironment(page, zone, expected);
    const restoredState = await readState(page);
    validateState(restoredState, zone, expected, diagnostics);
    contextRestore.restoredState = restoredState;
  }
  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.requestFailures.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  await context.close();
  return {
    identity,
    expected,
    screenshotPath,
    result: {
      worldId: zone.worldId,
      villageName: zone.name,
      countryName: zone.countryName,
      expected,
      state,
      diagnostics,
      screenshot: zone.screenshot,
      contextRestore,
    },
  };
}

async function runMobile(browser, zone) {
  const expected = expectedEnvironment(zone);
  const identity = await createIdentity(zone, 'm');
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, identity.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  await enterCharacter(page, identity, zone);
  await waitForEnvironment(page, zone, expected);
  await page.waitForTimeout(900);
  const state = await readState(page);
  validateState(state, zone, expected, diagnostics);
  const screenshotPath = path.join(outputDir, 'environment-mobile-zone199.png');
  await page.screenshot({ path: screenshotPath });
  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.requestFailures.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  await context.close();
  return {
    expected,
    screenshotPath,
    result: {
      worldId: zone.worldId,
      expected,
      state,
      diagnostics,
      screenshot: 'environment-mobile-zone199.png',
    },
  };
}

function buildMarkdown(data) {
  const lines = [
    '# 真实建筑环境 Chromium 验收',
    '',
    `- 状态：${data.status}`,
    `- 开始：${data.startedAt}`,
    `- 结束：${data.finishedAt}`,
    `- 结论：${data.villages.map((entry) => (
      `Zone ${entry.worldId} 实际绘制 ${entry.state.environment.real}/${entry.expected.recordCount}，`
      + `近场预载 ${entry.expected.assetIds.length} 个模型，`
      + `半透明候选 ${entry.expected.alphaBlendCandidateInstanceCount} / 实例 ${entry.state.environment.alphaBlendInstances}`
    )).join('；')}`,
    '',
    '## 断言',
    '',
    ...Object.entries(data.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 产物',
    '',
    ...data.villages.map((entry) => `- \`${entry.screenshot}\``),
    '- `environment-mobile-zone199.png`',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

const serverErrors = [];
const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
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
fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  baseUrl,
  environment: {
    browser: chromePath,
    node: process.version,
    swiftshader: true,
  },
  villages: [],
  mobile: null,
  assertions: {},
  serverErrors,
  artifacts: {},
};

let browser = null;
try {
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
  const runs = [];
  for (const [index, zone] of ZONES.entries()) {
    const run = await runZone(browser, zone, index);
    runs.push(run);
    report.villages.push(run.result);
  }
  const mobile = await runMobile(browser, ZONES[0]);
  report.mobile = mobile.result;
  const zone199 = runs.find((run) => run.result.worldId === '199');
  report.assertions = {
    threeStarterVillagesRenderRealEnvironment: report.villages.every((entry) => (
      entry.state.environment.real > 0
      && entry.state.environment.loading === 0
      && Object.keys(entry.state.environment.errors).length === 0
    )),
    nearModelsReadyWithRealGpuGeometryAndTextures: report.villages.every(
      (entry) => entry.expected.assetIds.every((assetId) => (
        entry.state.environmentModels[assetId]?.status === 'ready'
        && entry.state.environmentModels[assetId]?.hasGpu === true
        && entry.state.environmentModels[assetId]?.triangles > 0
        && entry.state.environmentModels[assetId]?.textures > 0
      )),
    ),
    temporaryVillagePropsYieldToOriginalEnvironment: report.villages.every(
      (entry) => (
        entry.state.villageProps.real === 0
        && entry.state.villageProps.skipped === entry.expected.propCount
        && Object.keys(entry.state.villagePropModels).length === 0
      ),
    ),
    environmentAlphaBlendPassMatchesCandidateBudget: report.villages.every(
      (entry) => alphaBlendPassMatchesCandidates(entry.state, entry.expected),
    ),
    environmentMeshAndPngRequestsAllReturned200: report.villages.every(
      (entry) => entry.diagnostics.environmentAssetResponses.length > 0
        && entry.diagnostics.environmentAssetResponses.every(
          (response) => response.status === 200,
        ),
    ),
    temporaryPortalsRemovedFromStarterView: report.villages.every(
      (entry) => (
        entry.state.portals.total === 0
        && entry.state.portals.real === 0
        && entry.state.portals.fallback === 0
        && entry.expected.portalTriggerCount > 0
      ),
    ),
    charactersRemainReal: report.villages.every((entry) => (
      entry.state.characterRender.fallback === 0
    )),
    portalPlacementsAbsentAsExpected: report.villages.every(
      (entry) => (
        entry.state.portals.placements.length === 0
        && entry.state.portals.maxWorldHeight === 0
      ),
    ),
    zoningPromptsStayFramedWithoutPortalModels: (
      report.villages.every((entry) => (
        entry.state.portals.cameraIntersections === 0
        && entry.state.portals.maxScreenFraction === 0
      ))
      && mobile.result.state.portals.cameraIntersections === 0
      && mobile.result.state.portals.maxScreenFraction === 0
    ),
    contextLossRebuildsEnvironmentWithoutModelErrors: (
      zone199.result.contextRestore?.restored === true
      && zone199.result.contextRestore.restoredState.environment.errors
        && Object.keys(zone199.result.contextRestore.restoredState.environment.errors).length === 0
      && zone199.result.contextRestore.restoredState.environmentModels[
        zone199.expected.assetIds[0]
      ]?.hasGpu === true
    ),
    mobileViewportRendersEnvironmentCleanly: (
      mobile.result.state.environment.real > 0
      && mobile.result.diagnostics.consoleErrors.length === 0
      && mobile.result.diagnostics.pageErrors.length === 0
      && mobile.result.diagnostics.failedResponses.length === 0
    ),
    desktopAndMobileNetworkClean: (
      report.villages.every((entry) => (
        entry.diagnostics.consoleErrors.length === 0
        && entry.diagnostics.pageErrors.length === 0
        && entry.diagnostics.requestFailures.length === 0
        && entry.diagnostics.failedResponses.length === 0
      ))
      && mobile.result.diagnostics.consoleErrors.length === 0
      && mobile.result.diagnostics.pageErrors.length === 0
      && mobile.result.diagnostics.requestFailures.length === 0
      && mobile.result.diagnostics.failedResponses.length === 0
    ),
    serverLoggerClean: serverErrors.length === 0,
  };
  assert.equal(Object.values(report.assertions).every(Boolean), true);
  report.artifacts = {
    zone199: zone199.screenshotPath,
    zone299: runs[1].screenshotPath,
    zone399: runs[2].screenshotPath,
    mobile: mobile.screenshotPath,
  };
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, buildMarkdown(report));
}

console.log(JSON.stringify({
  report: reportJsonPath,
  markdown: reportMarkdownPath,
  status: report.status,
  assertions: report.assertions,
  villages: report.villages.map((entry) => ({
    worldId: entry.worldId,
    environment: entry.state.environment,
    nearModels: entry.expected.assetIds.length,
    screenshot: entry.screenshot,
  })),
}, null, 2));
