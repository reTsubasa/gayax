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
  const nearInstanceCount = records.filter((record) => {
    const distance = Math.max(
      0,
      Math.hypot(record.x - world.spawn.x, record.y - world.spawn.y)
        - Math.max(0, Number(record.footprintRadiusWorld) || 0),
    );
    return distance <= ENVIRONMENT_PRELOAD_DISTANCE;
  }).length;
  return {
    recordCount: records.length,
    propCount: world.props.length,
    portalCount: world.portals.length,
    assetIds,
    nearInstanceCount,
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
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 15000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 20000 });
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
      && assets.portals?.real === assets.portals?.total
      && assets.portals?.fallback === 0
      && assets.render?.fallback === 0
      && assets.render?.loading === 0
    );
  }, {
    countryName: zone.countryName,
    recordCount: expected.recordCount,
    propCount: expected.propCount,
    assetIds: expected.assetIds,
  }, { timeout: 90000 });
}

function validateState(state, zone, expected) {
  assert.equal(state.worldName, zone.countryName);
  assert.ok(state.environment.real > 0, `${zone.worldId} 应实际绘制环境建筑`);
  assert.ok(
    state.environment.real >= Math.max(1, Math.floor(expected.nearInstanceCount * 0.5)),
    `${zone.worldId} 实际建筑数过少：${state.environment.real}/${expected.nearInstanceCount}`,
  );
  assert.equal(state.environment.loading, 0);
  assert.deepEqual(state.environment.errors, {});
  assert.equal(state.villageProps.real, 0);
  assert.equal(state.villageProps.skipped, expected.propCount);
  assert.deepEqual(state.villagePropModels, {});
  assert.equal(state.portals.real, expected.portalCount);
  assert.equal(state.portals.fallback, 0);
  assert.equal(state.characterRender.fallback, 0);
  for (const assetId of expected.assetIds) {
    const model = state.environmentModels[assetId];
    assert.equal(model.status, 'ready', `${assetId} 应为 ready`);
    assert.equal(model.hasGpu, true, `${assetId} 应有 GPU 资源`);
    assert.equal(model.error, null);
    assert.ok(model.triangles > 0, `${assetId} 应包含三角面`);
    assert.ok(model.textures > 0, `${assetId} 应包含真实纹理`);
  }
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
  validateState(state, zone, expected);
  validateNetwork(diagnostics, expected);
  const screenshotPath = path.join(outputDir, zone.screenshot);
  await page.screenshot({ path: screenshotPath });
  let contextRestore = null;
  if (zone.worldId === '199') {
    contextRestore = await exerciseContextRestore(page);
    await page.waitForTimeout(900);
    await waitForEnvironment(page, zone, expected);
    const restoredState = await readState(page);
    validateState(restoredState, zone, expected);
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
  validateState(state, zone, expected);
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
      + `近场预载 ${entry.expected.assetIds.length} 个模型`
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
    environmentAlphaBlendPassExercised: report.villages.some(
      (entry) => entry.state.environment.blended > 0,
    ),
    environmentMeshAndPngRequestsAllReturned200: report.villages.every(
      (entry) => entry.diagnostics.environmentAssetResponses.length > 0
        && entry.diagnostics.environmentAssetResponses.every(
          (response) => response.status === 200,
        ),
    ),
    portalsAndCharactersRemainReal: report.villages.every(
      (entry) => (
        entry.state.portals.real === entry.state.portals.total
        && entry.state.portals.fallback === 0
        && entry.state.characterRender.fallback === 0
      ),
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
