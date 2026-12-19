#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W042_SOURCE_OBSERVATION_BINDING,
  RF_W042_SOURCE_FIXTURE_IDENTIFIER,
  getRfW042HistoricalModules,
  inspectRfW042BrowserWriteGuard,
  verifyRfW042HistoricalBrowserWitness,
} from './verify-rf-w042-zone-map-hud.mjs';

export const RF_W042_BROWSER_SCHEMA =
  'gayax-rf-w042-zone-map-hud-browser-v1';
export const RF_W042_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w042-zone-map-hud-browser-manifest-v1';
export const RF_W042_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W042_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PLAYWRIGHT_MODULE_URL =
  'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'forward-rf-w042-browser',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const username = 'w042_browser_player';
const password = 'W042-Browser-2026!';
const storageKey = 'gayax-web-session-v1';
const historicalModules = getRfW042HistoricalModules();
const {
  RF_W042_CROSS_ZONE_ACCEPTANCE,
  RF_W042_HUD_DATASET_ATTRIBUTES,
  RF_W042_HUD_DATASET_KEYS,
  RF_W042_MAIN_MAP_KIND,
  RF_W042_PROJECTION_KIND,
  RF_W042_RESIDUAL_SPECS,
  RF_W042_THREE_STARTER_VILLAGES,
} = historicalModules.contract;
const {
  fitZoneMapLayout,
  worldToZoneMapCanvasPoint,
} = historicalModules.zoneMapUx;
const characters = Object.freeze([
  Object.freeze({ ...RF_W042_THREE_STARTER_VILLAGES[0], name: 'W042图本萨' }),
  Object.freeze({ ...RF_W042_THREE_STARTER_VILLAGES[1], name: 'W042维奥瓦' }),
  Object.freeze({ ...RF_W042_THREE_STARTER_VILLAGES[2], name: 'W042兰蒂' }),
]);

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

function fileRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: relativePath.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function close(actual, expected, tolerance = 1e-6, label = 'value') {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} != ${expected} (±${tolerance})`,
  );
}

function angularDistance(first, second) {
  return Math.abs(
    Math.atan2(Math.sin(first - second), Math.cos(first - second)),
  );
}

function expectedProjection(worldSize, point, canvas = { width: 264, height: 148 }) {
  const layout = fitZoneMapLayout({
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    worldWidth: worldSize.width,
    worldHeight: worldSize.height,
    padding: 7,
  });
  return worldToZoneMapCanvasPoint(point.x, point.y, {
    worldWidth: worldSize.width,
    worldHeight: worldSize.height,
    layout,
  });
}

function attachDiagnostics(page, diagnostics) {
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
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        method: response.request().method(),
        url: response.url(),
        path: new URL(response.url()).pathname,
        status: response.status(),
      });
    }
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

async function waitForWorld(page, worldName) {
  await page.waitForFunction((expected) => (
    document.querySelector('#hudWorldName')?.textContent?.trim() === expected
  ), worldName, { timeout: 90_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return assets.environment?.loading === 0
      && assets.render?.loading === 0
      && assets.render?.real > 0
      && assets.render?.fallback === 0;
  }, undefined, { timeout: 90_000 });
}

async function clearMapCapture(page) {
  await page.evaluate(() => {
    if (Array.isArray(window.__w042MapLoads)) {
      window.__w042MapLoads.length = 0;
    }
  });
}

async function waitForZoneHud(page, expected) {
  const projected = expectedProjection(
    expected.worldSize,
    expected.point,
  );
  await page.waitForFunction(({
    title,
    source,
    coverage,
    layers,
    fallback,
    zoneId,
    aria,
    announcement,
    announcementMode,
    worldX,
    worldY,
    pointerX,
    pointerY,
  }) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const live = document.querySelector('#zoneAnnouncement');
    const loads = window.__w042MapLoads ?? [];
    const loaded = loads.filter((entry) => entry.status === 'loaded').length;
    const failed = loads.filter((entry) => entry.status === 'failed').length;
    const generation = Number(canvas?.dataset.zoneMapGeneration);
    return document.querySelector('#zoneMapTitle')?.textContent?.trim() === title
      && document.querySelector('#zoneMapSource')?.textContent?.trim() === source
      && canvas?.dataset.mapKind === 'main-map'
      && canvas?.dataset.zoneId === zoneId
      && Number.isSafeInteger(generation)
      && generation > 0
      && canvas?.dataset.pointerProjection === 'modern-y-down-fit'
      && canvas?.dataset.mapCoverage === coverage
      && Number(canvas?.dataset.baseMapLayers || 0) === layers
      && canvas?.dataset.terrainFallback === fallback
      && canvas?.getAttribute('aria-label') === aria
      && canvas?.dataset.pointerState === 'stationary'
      && canvas?.dataset.pointerRotationSource === 'initial-frame0'
      && Math.abs(Number(canvas?.dataset.pointerRotation)) <= 1e-9
      && Math.abs(Number(canvas?.dataset.pointerWorldX) - worldX) <= 0.5
      && Math.abs(Number(canvas?.dataset.pointerWorldY) - worldY) <= 0.5
      && Math.abs(Number(canvas?.dataset.pointerX) - pointerX) <= 0.2
      && Math.abs(Number(canvas?.dataset.pointerY) - pointerY) <= 0.2
      && loaded >= layers
      && failed === 0
      && live?.textContent?.trim() === announcement
      && live?.dataset.zoneId === zoneId
      && live?.dataset.mode === announcementMode;
  }, {
    title: expected.title,
    source: expected.source,
    coverage: expected.coverage,
    layers: expected.layers,
    fallback: String(expected.hasTerrainFallback),
    zoneId: expected.zoneId,
    aria: expected.ariaLabel,
    announcement: expected.announcement,
    announcementMode: expected.announcementMode,
    worldX: expected.point.x,
    worldY: expected.point.y,
    pointerX: projected.x,
    pointerY: projected.y,
  }, { timeout: 60_000 });
}

async function readHudState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const context = canvas?.getContext('2d');
    const colorCounts = new Set();
    let opaqueSamples = 0;
    if (canvas && context) {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let y = 7; y < canvas.height - 7; y += 4) {
        for (let x = 7; x < canvas.width - 7; x += 4) {
          const offset = (y * canvas.width + x) * 4;
          if (pixels[offset + 3] === 0) continue;
          opaqueSamples += 1;
          colorCounts.add(
            `${pixels[offset] >> 3},${pixels[offset + 1] >> 3},${pixels[offset + 2] >> 3}`,
          );
        }
      }
    }
    const announcement = document.querySelector('#zoneAnnouncement');
    const announcementText = announcement?.textContent?.trim() ?? '';
    const chatText = document.querySelector('#chatMessages')?.innerText ?? '';
    const drawer = document.querySelector('#utilityDrawer');
    const gameCanvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(gameCanvas?.dataset.characterAssets || '{}');
    const movement = gameCanvas?.__gayaxMovementState ?? null;
    const dataset = Object.fromEntries(
      Object.entries(canvas?.dataset ?? {}),
    );
    const descriptor = {
      mapKind: dataset.mapKind ?? null,
      zoneId: dataset.zoneId ?? null,
      generation: Number(dataset.zoneMapGeneration),
      projectionKind: dataset.pointerProjection ?? null,
      world: {
        x: Number(dataset.pointerWorldX),
        y: Number(dataset.pointerWorldY),
      },
      point: {
        x: Number(dataset.pointerX),
        y: Number(dataset.pointerY),
      },
      rotation: Number(dataset.pointerRotation),
      state: dataset.pointerState ?? null,
      rotationSource: dataset.pointerRotationSource ?? null,
    };
    return {
      world: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      title: document.querySelector('#zoneMapTitle')?.textContent?.trim() ?? '',
      source: document.querySelector('#zoneMapSource')?.textContent?.trim() ?? '',
      aria: canvas?.getAttribute('aria-label') ?? '',
      coverage: canvas?.dataset.mapCoverage ?? '',
      layers: Number(canvas?.dataset.baseMapLayers ?? 0),
      fallback: canvas?.dataset.terrainFallback ?? '',
      canvas: {
        width: canvas?.width ?? 0,
        height: canvas?.height ?? 0,
        opaqueSamples,
        uniqueQuantizedColors: colorCounts.size,
      },
      dataset,
      descriptor,
      membership: {
        insideZoneMapCard: canvas?.closest('#zoneMapCard')?.id === 'zoneMapCard',
        insideUtilityDrawer: Boolean(canvas?.closest('#utilityDrawer')),
        drawerHasMapKind: Boolean(drawer?.dataset.mapKind),
        drawerVisible: Boolean(drawer && !drawer.hidden),
      },
      announcement: announcementText,
      announcementZone: announcement?.dataset.zoneId ?? '',
      announcementMode: announcement?.dataset.mode ?? '',
      announcementOccurrencesInChat: announcementText
        ? chatText.split(announcementText).length - 1
        : 0,
      chat: chatText,
      mapLoads: (window.__w042MapLoads ?? []).slice(-16),
      environment: assets.environment ?? null,
      render: assets.render ?? null,
      movement: movement
        ? {
            x: movement.x,
            y: movement.y,
            authoritativeX: movement.authoritativeX,
            authoritativeY: movement.authoritativeY,
            predictedX: movement.predictedX,
            predictedY: movement.predictedY,
            visualX: movement.visualX,
            visualY: movement.visualY,
            speed: movement.speed,
            dirX: movement.dirX,
            dirY: movement.dirY,
          }
        : null,
    };
  });
}

function assertDatasetShape(state) {
  for (const key of RF_W042_HUD_DATASET_KEYS) {
    assert.equal(
      Object.hasOwn(RF_W042_HUD_DATASET_ATTRIBUTES, key),
      true,
      `missing attribute spec ${key}`,
    );
    assert.ok(
      Object.hasOwn(state.dataset, key),
      `missing canvas.dataset.${key}`,
    );
  }
  assert.equal(state.descriptor.mapKind, RF_W042_MAIN_MAP_KIND);
  assert.equal(state.descriptor.projectionKind, RF_W042_PROJECTION_KIND);
  assert.ok(Number.isSafeInteger(state.descriptor.generation));
  assert.ok(state.descriptor.generation > 0);
  assert.ok(Number.isFinite(state.descriptor.rotation));
  assert.ok(Number.isFinite(state.descriptor.world.x));
  assert.ok(Number.isFinite(state.descriptor.world.y));
  assert.ok(Number.isFinite(state.descriptor.point.x));
  assert.ok(Number.isFinite(state.descriptor.point.y));
}

function assertPointerProjection(state, worldSize, label) {
  const expected = expectedProjection(
    worldSize,
    state.descriptor.world,
    state.canvas,
  );
  close(state.descriptor.point.x, expected.x, 1e-6, `${label} pointer x`);
  close(state.descriptor.point.y, expected.y, 1e-6, `${label} pointer y`);
  return {
    expected,
    errorX: state.descriptor.point.x - expected.x,
    errorY: state.descriptor.point.y - expected.y,
  };
}

function assertInitialPointer(state, worldSize, expectedPosition, label) {
  assertDatasetShape(state);
  assert.equal(state.membership.insideZoneMapCard, true, `${label} card`);
  assert.equal(state.membership.insideUtilityDrawer, false, `${label} drawer`);
  assert.equal(state.membership.drawerHasMapKind, false, `${label} drawer dataset`);
  assert.equal(state.descriptor.state, 'stationary');
  assert.equal(state.descriptor.rotationSource, 'initial-frame0');
  assert.equal(state.descriptor.rotation, 0);
  assert.ok(
    Math.abs(state.descriptor.world.x - expectedPosition.x) <= 0.5,
    `${label} world x ${state.descriptor.world.x}`,
  );
  assert.ok(
    Math.abs(state.descriptor.world.y - expectedPosition.y) <= 0.5,
    `${label} world y ${state.descriptor.world.y}`,
  );
  return assertPointerProjection(state, worldSize, label);
}

async function leaveWorld(page) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({ state: 'visible', timeout: 10_000 });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('#gameView').waitFor({ state: 'hidden', timeout: 30_000 });
  await waitForHudCleanup(page);
}

async function waitForHudCleanup(page) {
  await page.waitForFunction((attributes) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const drawer = document.querySelector('#utilityDrawer');
    if (!canvas) return false;
    return attributes.every((attribute) => !canvas.hasAttribute(attribute))
      && !drawer?.hasAttribute('data-map-kind');
  }, Object.values(RF_W042_HUD_DATASET_ATTRIBUTES), { timeout: 10_000 });
  const cleanup = await page.evaluate((attributes) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const drawer = document.querySelector('#utilityDrawer');
    return {
      remainingAttributes: attributes.filter((attribute) => (
        canvas.hasAttribute(attribute)
      )),
      drawerMapKind: drawer?.hasAttribute('data-map-kind') ?? false,
      announcement: document.querySelector('#zoneAnnouncement')?.textContent ?? '',
      announcementZone:
        document.querySelector('#zoneAnnouncement')?.dataset.zoneId ?? null,
    };
  }, Object.values(RF_W042_HUD_DATASET_ATTRIBUTES));
  assert.deepEqual(cleanup.remainingAttributes, []);
  assert.equal(cleanup.drawerMapKind, false);
  assert.equal(cleanup.announcement, '');
  assert.equal(cleanup.announcementZone, null);
}

async function waitForMovementSettled(page) {
  await page.evaluate(() => new Promise((resolve) => {
    let previous = null;
    let stableMs = 0;
    const startedAt = performance.now();
    const step = (now) => {
      const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
      const current = movement
        ? `${movement.authoritativeX.toFixed(2)},${movement.authoritativeY.toFixed(2)}`
        : null;
      if (current && current === previous) stableMs += 16;
      else stableMs = 0;
      previous = current;
      if (stableMs >= 300 || now - startedAt >= 5_000) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }));
  await page.waitForFunction(() => {
    const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
    const canvas = document.querySelector('#zoneMapCanvas');
    if (!movement || !canvas) return false;
    return canvas.dataset.pointerState === 'stationary'
      && canvas.dataset.pointerRotationSource === 'retained-rotation'
      && Math.abs(Number(canvas.dataset.pointerWorldX) - movement.x) <= 0.05
      && Math.abs(Number(canvas.dataset.pointerWorldY) - movement.y) <= 0.05;
  }, undefined, { timeout: 10_000 });
}

async function captureScreenshot(page, outputDirectory, screenshots, name) {
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath });
  const dimensions = pngDimensions(buffer);
  assert.deepEqual(dimensions, {
    width: RF_W042_BROWSER_VIEWPORT.width,
    height: RF_W042_BROWSER_VIEWPORT.height,
  });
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

function createInitialReport(writeGuard = null) {
  return {
    schema: RF_W042_BROWSER_SCHEMA,
    generatedAt: '2026-12-19T00:00:00.000Z',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    workItem: 'RF-W042',
    issue: '#128',
    issueNumber: 128,
    round: 124,
    account: username,
    browser: RF_W042_CHROME_PATH,
    node: process.version,
    sourceObservation: {
      mode: 'guarded-current-runtime-observation',
      historicalFixtureIdentifier:
        RF_W042_SOURCE_FIXTURE_IDENTIFIER,
      historicalFixtureBinding: RF_W042_SOURCE_OBSERVATION_BINDING,
      currentWorkingTreeUsedForHistoricalReadback: false,
      currentWorkingTreeUsedForRuntimeObservation: true,
      sourceDriftCheckedBeforeOutputDeletion: true,
      w043SupersessionCheckedBeforeOutputDeletion: true,
      writeGuard: writeGuard
        ? {
          schema: writeGuard.schema,
          allowed: writeGuard.allowed,
          blockingCodes: [...writeGuard.blockingCodes],
        }
        : null,
    },
    originalLocator: [
      'E123：原版 Zone 主图 512×512、MapFrame 540×540、Minimap 141×146、Direction 480×20/20×20；公告 messageId 26 与模板“进入%s地区。”。',
      'E126：原版五区路由顺序 ge→noImageBand→ep→el→es→fr、开区间、EP/ES 交换、noImage throttle 未初始化尺寸风险，以及 Y-up 投影公式均冻结为静态证据。',
      'E127：DirectionWidget 初始量化缓存为 0，frame 量化仅 24→0；heading 100 为 sentinel，live atlas 像素方向保持开放。',
      'E129：Minimap child IDs 1..4 无 id0、tier 8 行且 writer 无边界检查、UseMinimapExt 只写 +0xf8/+0xfc/+0x100。',
    ],
    requirements: [
      '当前 Zone 主地图必须是玩家 HUD 的 #zoneMapCard #zoneMapCanvas，不得用 #utilityDrawer 工作台地图或 Minimap 冒充。',
      '主图指针位置必须按当前世界尺寸与 264×148 canvas 归一化 Y-down 投影，并输出确定性 dataset 便于复验。',
      '移动时箭头随真实方向向量旋转；松键后位置与最后旋转保持；首次入场与重连从 frame 0 开始。',
      '跨区必须换图、递增 generation、播报目标地区且不重复；399→321 保留现代播报并记录与原版 bit0 抑制差异。',
      '离场 cleanup 必须删除全部 W042 dataset；既有视觉、服务端、数据库与 W041 证据不得改动。',
    ],
    acceptance: [
      '图本萨 199、维奥瓦 299、兰蒂 399 三村均进入正确主图、5 层、覆盖率、ARIA、播报与初始 frame0 指针。',
      '399 移动时 pointer-state=moving / rotation-source=motion，位置与旋转匹配移动状态和 Y-down 投影。',
      '松键后 pointer-state=stationary / rotation-source=retained-rotation，位置保持且旋转等于最后移动方向。',
      '离线重登恢复 399 最后坐标，重新入场指针为 stationary / initial-frame0。',
      '399→321 后主图切到水牢地形回退、generation 递增、坐标 4612,1814、播报与聊天各仅一次。',
      '离场后 11 个 dataset 与公告状态清空；公告、工作台主图混淆与浏览器/服务端诊断均为零。',
    ],
    steps: {},
    assertions: {
      threeVillagesSeededByPublicApi: false,
      zone199MainMapAndInitialPointer: false,
      zone299MainMapAndInitialPointer: false,
      zone399MainMapAndInitialPointer: false,
      mainMapIsNotWorldDrawerOrMinimap: false,
      movementProjectsPointerAndRotation: false,
      stopRetainsPositionAndRotation: false,
      offlineReconnectRestoresCoordinatesAndInitialPointer: false,
      crossZoneReplacesMainMapAndAnnouncesOnce: false,
      cleanupClearsAllHudTelemetry: false,
      browserNetworkAndServerDiagnosticsClean: false,
    },
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
    serverErrors: [],
    screenshots: [],
    residuals: RF_W042_RESIDUAL_SPECS.map((entry) => (
      `${entry.id} (${entry.boundary})：${entry.summary}`
    )),
    boundaries: [
      '本报告只验收当前 Web HUD 主图与确定性指针投影，不宣称原版 MapFrame/Minimap/五区 PNG 或原版投影已 1:1 接线。',
      '原版 bit0 白名单可能抑制 Zone 321 的 0x1a 公告；当前 Web travel 流继续播报“进入水牢地区。”并保持 RF-W042-R06 开放。',
      'W041 仍固定修改前 game-app.js；本切片不改 W041，最终由 root 协调 post-W042 重 pin。',
      '未修改数据库持久化、服务器、资产、共享索引、版本、Git 或 W041/W036/W038/E144/E147/E148 夹具。',
      '浏览器写入只记录通过 source drift 与 RF-W043 supersession 守卫的当前运行时观察，不回写历史 fixture。',
    ],
  };
}

export function buildRfW042BrowserMarkdown(report) {
  const lines = [
    '# RF-W042 Zone 主地图、方向箭头与播报浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\`；状态：\`${report.status}\``,
    `- 执行时间：\`${report.startedAt}\` → \`${report.finishedAt ?? '-'}\``,
    `- 账号：\`${report.account}\`；浏览器：\`${report.browser}\`；Node：\`${report.node}\``,
    '',
    '## 原版定位与要求',
    '',
    ...report.originalLocator.map((entry) => `- ${entry}`),
    ...report.requirements.map((entry) => `- 要求：${entry}`),
    ...report.acceptance.map((entry) => `- 验收：${entry}`),
    '',
    '## 结果摘要',
    '',
    `- 断言：\`${report.summary.assertionsPassed}/${report.summary.assertionsTotal}\``,
    `- 截图：\`${report.summary.screenshots}\``,
    `- 诊断：console \`${report.summary.browserConsoleErrors}\` / page \`${report.summary.browserPageErrors}\` / request \`${report.summary.requestFailures}\` / HTTP≥400 \`${report.summary.failedResponses}\` / server \`${report.summary.serverErrors}\``,
    `- 三村初始生成：\`${report.steps.seededCharacters?.map((entry) => `${entry.zoneId}:${entry.id}`).join(', ') ?? '-'}\``,
    `- 399 停止：坐标 \`${report.steps.movement?.stopped?.coords ?? '-'}\`，旋转 \`${report.steps.movement?.stopped?.descriptor?.rotation ?? '-'}\``,
    `- 重连：\`${report.steps.reconnect?.restoredCharacter?.worldId ?? '-'}\` / \`${report.steps.reconnect?.restoredCharacter?.coordsText ?? '-'}\``,
    `- 跨区：\`${report.steps.crossZone?.zoneId ?? '-'}\`，generation \`${report.steps.crossZone?.generation ?? '-'}\`，公告计数 \`${report.steps.crossZone?.announcementOccurrencesInChat ?? '-'}\``,
    '',
    '## 断言清单',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 截图',
    '',
    ...report.screenshots.map((entry) => (
      `- \`${entry.path}\` · ${entry.bytes} B · ${entry.width}×${entry.height} · \`${entry.sha256}\``
    )),
    '',
    '## 残余与边界',
    '',
    ...report.residuals.map((entry) => `- ${entry}`),
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w042-zone-map-hud-browser.mjs',
    'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --write',
    'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW042BrowserArtifacts(
  report,
  screenshotRecords,
  outputDirectory = defaultOutputDirectory,
) {
  const finalizedReport = {
    ...report,
    finishedAt: report.finishedAt ?? new Date().toISOString(),
    screenshots: screenshotRecords.map((entry) => ({ ...entry })),
  };
  const diagnosticsSummary = classifyDiagnostics(
    finalizedReport.diagnostics,
    finalizedReport.serverErrors,
  );
  finalizedReport.diagnosticsSummary = diagnosticsSummary;
  finalizedReport.summary = {
    assertionsPassed: Object.values(finalizedReport.assertions)
      .filter(Boolean).length,
    assertionsTotal: Object.keys(finalizedReport.assertions).length,
    screenshots: screenshotRecords.length,
    browserConsoleErrors: diagnosticsSummary.consoleErrors.length,
    browserPageErrors: diagnosticsSummary.pageErrors.length,
    requestFailures: diagnosticsSummary.requestFailures.length,
    failedResponses: diagnosticsSummary.unexpectedResponses.length,
    serverErrors: diagnosticsSummary.serverErrors.length,
  };
  const reportJson = `${JSON.stringify(finalizedReport, null, 2)}\n`;
  const reportMarkdown = buildRfW042BrowserMarkdown(finalizedReport);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson, 'utf8')),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown, 'utf8')),
    ...screenshotRecords.map((entry) => (
      fileRecord(
        entry.path,
        fs.readFileSync(path.join(outputDirectory, entry.path)),
      )
    )),
  ];
  const exactFileSet = [
    MANIFEST_JSON,
    ...files.map((entry) => entry.path),
  ].sort();
  const manifest = {
    schema: RF_W042_BROWSER_MANIFEST_SCHEMA,
    generatedAt: finalizedReport.generatedAt,
    workItem: finalizedReport.workItem,
    issue: finalizedReport.issue,
    status: finalizedReport.status,
    exactFileSet,
    selfExcluded: MANIFEST_JSON,
    outputsExcludeManifestHash: true,
    files,
    summary: finalizedReport.summary,
    repro: {
      write: 'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --write',
      verify: 'node scripts/qa-rf-w042-zone-map-hud-browser.mjs --verify',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    report: finalizedReport,
    reportJson,
    reportMarkdown,
    manifest,
    manifestJson,
  };
}

export function verifyRfW042BrowserArtifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch {
    return [{ code: 'output-directory-missing' }];
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    return [{ code: 'output-directory-not-regular' }];
  }
  const actualEntries = fs.readdirSync(outputDirectory).sort();
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [{ code: 'manifest-missing' }];
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return [{ code: 'manifest-invalid-json' }];
  }
  if (manifest.schema !== RF_W042_BROWSER_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
  }
  if (manifest.selfExcluded !== MANIFEST_JSON) {
    mismatches.push({ code: 'manifest-self-exclusion-mismatch' });
  }
  if ((manifest.files ?? []).some((entry) => entry.path === MANIFEST_JSON)) {
    mismatches.push({ code: 'manifest-files-include-self' });
  }
  const expectedSet = Array.isArray(manifest.exactFileSet)
    ? [...manifest.exactFileSet].sort()
    : [];
  if (JSON.stringify(actualEntries) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualEntries,
    });
  }
  if (expectedSet.includes(MANIFEST_JSON) === false) {
    mismatches.push({ code: 'manifest-exact-set-omits-self' });
  }
  const manifestBuffer = fs.readFileSync(manifestPath);
  if (manifestBuffer.toString('utf8').includes(sha256(manifestBuffer))) {
    mismatches.push({ code: 'manifest-self-hash-violation' });
  }
  for (const record of manifest.files ?? []) {
    const filePath = path.join(outputDirectory, record.path);
    if (!fs.existsSync(filePath)) {
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    const entryStat = fs.lstatSync(filePath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push({ code: 'non-regular-entry', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(filePath);
    if (buffer.length !== record.bytes) {
      mismatches.push({ code: 'file-bytes-mismatch', path: record.path });
    }
    if (sha256(buffer) !== record.sha256) {
      mismatches.push({ code: 'file-sha256-mismatch', path: record.path });
    }
    if (!record.path.endsWith('.png') && lineCount(buffer.toString('utf8')) !== record.lines) {
      mismatches.push({ code: 'file-lines-mismatch', path: record.path });
    }
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
      } else if (
        dimensions.width !== RF_W042_BROWSER_VIEWPORT.width
        || dimensions.height !== RF_W042_BROWSER_VIEWPORT.height
      ) {
        mismatches.push({ code: 'screenshot-dimensions-mismatch', path: record.path });
      }
      if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
        mismatches.push({ code: 'screenshot-too-small', path: record.path });
      }
    }
    if (record.path === REPORT_JSON) {
      let report;
      try {
        report = JSON.parse(buffer.toString('utf8'));
      } catch {
        mismatches.push({ code: 'report-invalid-json' });
        continue;
      }
      if (report.schema !== RF_W042_BROWSER_SCHEMA) {
        mismatches.push({ code: 'report-schema-mismatch' });
      }
      if (report.status !== 'passed') {
        mismatches.push({ code: 'report-status-not-passed' });
      }
      if (!Object.values(report.assertions ?? {}).every(Boolean)) {
        mismatches.push({ code: 'report-assertions-not-all-passed' });
      }
      if (report.diagnosticsSummary?.clean !== true) {
        mismatches.push({ code: 'report-diagnostics-not-clean' });
      }
      if (JSON.stringify(report.summary) !== JSON.stringify(manifest.summary)) {
        mismatches.push({ code: 'manifest-summary-mismatch' });
      }
      for (const screenshot of report.screenshots ?? []) {
        const entry = (manifest.files ?? []).find(
          (recordEntry) => recordEntry.path === screenshot.path,
        );
        if (
          !entry
          || entry.bytes !== screenshot.bytes
          || entry.sha256 !== screenshot.sha256
        ) {
          mismatches.push({
            code: 'screenshot-manifest-mismatch',
            path: screenshot.path,
          });
        }
      }
    }
  }
  return mismatches;
}

function prepareOutputDirectory(outputDirectory) {
  let outputStat = null;
  try {
    outputStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (!outputStat) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    return;
  }
  if (outputStat.isSymbolicLink() || !outputStat.isDirectory()) {
    throw new Error('输出目录不是普通目录');
  }
  const entries = fs.readdirSync(outputDirectory)
    .map((name) => ({
      name,
      fullPath: path.join(outputDirectory, name),
    }));
  for (const entry of entries) {
    const entryStat = fs.lstatSync(entry.fullPath);
    const known = [REPORT_JSON, REPORT_MARKDOWN, MANIFEST_JSON].includes(entry.name)
      || /^w042-.*\.png$/.test(entry.name);
    if (!known) {
      throw new Error(`输出目录包含未知条目：${entry.name}`);
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      throw new Error(`输出条目不是普通文件：${entry.name}`);
    }
  }
  for (const entry of entries) {
    fs.rmSync(entry.fullPath, { force: true });
  }
}

export async function runRfW042BrowserEvidence(
  outputDirectory = defaultOutputDirectory,
  {
    repoRoot: rootDirectory = repoRoot,
    sourceFixtureRoot = undefined,
    currentSourceRoot = rootDirectory,
    supersessionRoot = currentSourceRoot,
  } = {},
) {
  const guardOptions = {
    repoRoot: rootDirectory,
    sourceFixtureRoot,
    currentSourceRoot,
    supersessionRoot,
  };
  const writeGuard = inspectRfW042BrowserWriteGuard(guardOptions);
  if (!writeGuard.allowed) {
    const error = new Error(JSON.stringify({
      code: 'browser-write-blocked-before-output-deletion',
      blockingReasons: writeGuard.blockingReasons,
    }));
    error.code = 'browser-write-blocked-before-output-deletion';
    error.guard = writeGuard;
    throw error;
  }
  const [
    { chromium },
    { createApplication },
  ] = await Promise.all([
    import(PLAYWRIGHT_MODULE_URL),
    import('../src/server.js'),
  ]);
  const postImportGuard = inspectRfW042BrowserWriteGuard(guardOptions);
  if (!postImportGuard.allowed) {
    const error = new Error(JSON.stringify({
      code: 'browser-write-blocked-after-runtime-import',
      blockingReasons: postImportGuard.blockingReasons,
    }));
    error.code = 'browser-write-blocked-after-runtime-import';
    error.guard = postImportGuard;
    throw error;
  }
  prepareOutputDirectory(outputDirectory);
  const report = createInitialReport(postImportGuard);
  const screenshotRecords = [];
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: {
      error(...args) {
        serverErrors.push(args.map(String).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
    mobAiEnabled: false,
  });
  let browser = null;
  let context = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    report.baseUrl = baseUrl;
    const registration = await api(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'W042浏览器验收',
        password,
      },
    });
    assert.equal(registration.status, 201);
    const login = await api(baseUrl, '/api/login', {
      method: 'POST',
      body: { username, password },
    });
    assert.equal(login.status, 200);
    let token = login.data.token;
    assert.ok(token);

    const seeded = [];
    for (const item of characters) {
      const response = await api(baseUrl, '/api/characters', {
        method: 'POST',
        token,
        body: {
          starterVillageId: item.starterVillageId,
          name: item.name,
          color: '#65d6c4',
          raceId: item.raceId,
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
      const character = response.data.character;
      assert.equal(character.worldId, item.zoneId);
      close(character.x, item.spawn.x, 1, `${item.zoneId} x`);
      close(character.y, item.spawn.y, 1, `${item.zoneId} y`);
      assert.equal(character.origin.starterVillage.id, item.starterVillageId);
      seeded.push({
        id: String(character.id),
        name: character.name,
        zoneId: character.worldId,
        world: item.worldName,
        originVillageId: character.origin.starterVillage.id,
      });
    }
    report.steps.seededCharacters = seeded;
    report.assertions.threeVillagesSeededByPublicApi = true;

    browser = await chromium.launch({
      executablePath: RF_W042_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: {
        width: RF_W042_BROWSER_VIEWPORT.width,
        height: RF_W042_BROWSER_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W042_BROWSER_VIEWPORT.deviceScaleFactor,
    });
    const page = await context.newPage();
    attachDiagnostics(page, report.diagnostics);
    await page.addInitScript(() => {
      window.__w042MapLoads = [];
      const NativeImage = window.Image;
      function TrackedImage(...args) {
        const image = new NativeImage(...args);
        const record = (status) => {
          const source = image.currentSrc || image.src || '';
          if (source.includes('/api/client-map/assets/base')) {
            window.__w042MapLoads.push({ source, status });
            if (window.__w042MapLoads.length > 120) {
              window.__w042MapLoads.splice(
                0,
                window.__w042MapLoads.length - 120,
              );
            }
          }
        };
        image.addEventListener('load', () => record('loaded'));
        image.addEventListener('error', () => record('failed'));
        return image;
      }
      TrackedImage.prototype = NativeImage.prototype;
      Object.setPrototypeOf(TrackedImage, NativeImage);
      window.Image = TrackedImage;
    });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.evaluate(({ key, value }) => {
      localStorage.setItem(key, value);
    }, { key: storageKey, value: token });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });

    const enterCharacter = async (item) => {
      const card = page.locator('#characterList .character-card').filter({
        hasText: item.name,
      }).first();
      await card.waitFor({ state: 'visible', timeout: 20_000 });
      const characterId = await card.getAttribute('data-character-id');
      await card.locator('.enter-button').click();
      await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
      return characterId;
    };

    report.steps.villages = {};
    let lanDiState = null;
    let lanDiItem = null;
    for (const item of characters) {
      await clearMapCapture(page);
      await enterCharacter(item);
      await waitForWorld(page, item.worldName);
      await waitForZoneHud(page, {
        title: item.placeName,
        source: item.coverageLabel,
        coverage: item.coverage,
        layers: item.baseMapLayers,
        hasTerrainFallback: true,
        zoneId: item.zoneId,
        ariaLabel: `当前区域主地图：${item.placeName}。${item.coverageLabel}。`,
        announcement: item.announcement,
        announcementMode: 'initial',
        worldSize: item.worldSize,
        point: item.spawn,
      });
      const state = await readHudState(page);
      const projection = assertInitialPointer(
        state,
        item.worldSize,
        item.spawn,
        `zone ${item.zoneId}`,
      );
      assert.equal(state.title, item.placeName);
      assert.equal(state.source, item.coverageLabel);
      assert.equal(state.aria, `当前区域主地图：${item.placeName}。${item.coverageLabel}。`);
      assert.equal(state.coverage, item.coverage);
      assert.equal(state.layers, item.baseMapLayers);
      assert.equal(state.fallback, 'true');
      assert.equal(state.canvas.width, 264);
      assert.equal(state.canvas.height, 148);
      assert.ok(state.canvas.opaqueSamples > 0);
      assert.ok(state.canvas.uniqueQuantizedColors > 8);
      assert.equal(state.announcement, item.announcement);
      assert.equal(state.announcementZone, item.zoneId);
      assert.equal(state.announcementMode, 'initial');
      assert.equal(state.announcementOccurrencesInChat, 1);
      assert.equal(
        state.mapLoads.filter((entry) => entry.status === 'loaded').length,
        item.baseMapLayers,
      );
      assert.equal(
        state.mapLoads.filter((entry) => entry.status === 'failed').length,
        0,
      );
      await captureScreenshot(
        page,
        outputDirectory,
        screenshotRecords,
        `w042-zone-${item.zoneId}`,
      );
      report.assertions[`zone${item.zoneId}MainMapAndInitialPointer`] = true;
      report.steps.villages[item.zoneId] = {
        character: item.name,
        state,
        projectionError: {
          x: projection.errorX,
          y: projection.errorY,
        },
      };
      if (item.zoneId === '399') {
        lanDiState = state;
        lanDiItem = item;
      } else {
        await leaveWorld(page);
      }
    }
    assert.ok(lanDiState && lanDiItem);

    const initialMainMapMembership = await page.evaluate(() => {
      const canvas = document.querySelector('#zoneMapCanvas');
      const drawer = document.querySelector('#utilityDrawer');
      return {
        insideCard: canvas?.closest('#zoneMapCard')?.id === 'zoneMapCard',
        insideDrawer: Boolean(canvas?.closest('#utilityDrawer')),
        drawerHasMapKind: Boolean(drawer?.dataset.mapKind),
        drawerHidden: Boolean(drawer?.hidden),
        canvasSize: [canvas?.width, canvas?.height],
      };
    });
    assert.deepEqual(initialMainMapMembership, {
      insideCard: true,
      insideDrawer: false,
      drawerHasMapKind: false,
      drawerHidden: true,
      canvasSize: [264, 148],
    });
    report.assertions.mainMapIsNotWorldDrawerOrMinimap = true;

    await page.bringToFront();
    await page.evaluate(() => {
      document.activeElement?.blur?.();
      window.focus();
    });
    await page.keyboard.down('w');
    let moving;
    try {
      await page.waitForFunction(({ startX, startY }) => {
        const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
        const canvas = document.querySelector('#zoneMapCanvas');
        return movement
          && Math.hypot(movement.x - startX, movement.y - startY) > 3
          && Math.abs(movement.dirX) + Math.abs(movement.dirY) > 0.1
          && canvas?.dataset.pointerState === 'moving'
          && canvas?.dataset.pointerRotationSource === 'motion';
      }, {
        startX: lanDiItem.spawn.x,
        startY: lanDiItem.spawn.y,
      }, { timeout: 15_000 });
      await delay(220);
      await captureScreenshot(
        page,
        outputDirectory,
        screenshotRecords,
        'w042-zone-399-moving',
      );
      moving = await readHudState(page);
    } finally {
      await page.keyboard.up('w');
    }
    assertDatasetShape(moving);
    assert.ok(moving.movement);
    assert.equal(moving.descriptor.state, 'moving');
    assert.equal(moving.descriptor.rotationSource, 'motion');
    assert.ok(Math.hypot(moving.descriptor.world.x - lanDiItem.spawn.x, moving.descriptor.world.y - lanDiItem.spawn.y) > 2);
    const movingRefreshTolerance = Math.max(
      0.05,
      Math.abs(moving.movement.speed ?? 0) * 0.12,
    );
    close(
      moving.descriptor.world.x,
      moving.movement.x,
      movingRefreshTolerance,
      'moving world x',
    );
    close(
      moving.descriptor.world.y,
      moving.movement.y,
      movingRefreshTolerance,
      'moving world y',
    );
    const movingExpectedRotation = Math.atan2(
      moving.movement.dirX,
      -moving.movement.dirY,
    );
    assert.ok(
      angularDistance(moving.descriptor.rotation, movingExpectedRotation) <= 1e-6,
      `${moving.descriptor.rotation} != ${movingExpectedRotation}`,
    );
    assertPointerProjection(moving, lanDiItem.worldSize, 'moving 399');
    report.assertions.movementProjectsPointerAndRotation = true;

    await waitForMovementSettled(page);
    const stopped = await readHudState(page);
    assertDatasetShape(stopped);
    assert.ok(stopped.movement);
    assert.equal(stopped.descriptor.state, 'stationary');
    assert.equal(stopped.descriptor.rotationSource, 'retained-rotation');
    close(stopped.descriptor.world.x, stopped.movement.x, 0.05, 'stopped world x');
    close(stopped.descriptor.world.y, stopped.movement.y, 0.05, 'stopped world y');
    assert.ok(
      angularDistance(stopped.descriptor.rotation, moving.descriptor.rotation) <= 1e-6,
      'stopped rotation must retain movement rotation',
    );
    assertPointerProjection(stopped, lanDiItem.worldSize, 'stopped 399');
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w042-zone-399-stopped',
    );
    report.steps.movement = {
      initial: {
        coords: lanDiState.coords,
        descriptor: lanDiState.descriptor,
      },
      moving: {
        coords: `${Math.round(moving.movement.x)}, ${Math.round(moving.movement.y)}`,
        movement: moving.movement,
        descriptor: moving.descriptor,
        expectedRotation: movingExpectedRotation,
      },
      stopped: {
        coords: stopped.coords,
        movement: stopped.movement,
        descriptor: stopped.descriptor,
      },
    };
    report.assertions.stopRetainsPositionAndRotation = true;

    await leaveWorld(page);
    await page.locator('#logoutButton').click();
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#loginUsername').fill(username);
    await page.locator('#loginPassword').fill(password);
    await page.locator('#loginForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    token = await page.evaluate((key) => localStorage.getItem(key), storageKey);
    assert.ok(token);

    const roster = await api(baseUrl, '/api/characters', { token });
    assert.equal(roster.status, 200);
    const restoredCharacter = roster.data.characters.find(
      (character) => character.name === lanDiItem.name,
    );
    assert.ok(restoredCharacter);
    assert.equal(restoredCharacter.worldId, '399');
    assert.ok(
      Math.abs(restoredCharacter.x - stopped.movement.authoritativeX) <= 0.25,
    );
    assert.ok(
      Math.abs(restoredCharacter.y - stopped.movement.authoritativeY) <= 0.25,
    );

    await clearMapCapture(page);
    await enterCharacter(lanDiItem);
    await waitForWorld(page, lanDiItem.worldName);
    const restoredPosition = {
      x: restoredCharacter.x,
      y: restoredCharacter.y,
    };
    await waitForZoneHud(page, {
      title: lanDiItem.placeName,
      source: lanDiItem.coverageLabel,
      coverage: lanDiItem.coverage,
      layers: lanDiItem.baseMapLayers,
      hasTerrainFallback: true,
      zoneId: '399',
      ariaLabel: `当前区域主地图：${lanDiItem.placeName}。${lanDiItem.coverageLabel}。`,
      announcement: lanDiItem.announcement,
      announcementMode: 'initial',
      worldSize: lanDiItem.worldSize,
      point: restoredPosition,
    });
    const reconnected = await readHudState(page);
    assertInitialPointer(
      reconnected,
      lanDiItem.worldSize,
      restoredPosition,
      'reconnect 399',
    );
    assert.equal(reconnected.announcementOccurrencesInChat, 1);
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w042-reconnect-399',
    );
    report.steps.reconnect = {
      restoredCharacter: {
        id: restoredCharacter.id,
        worldId: restoredCharacter.worldId,
        x: restoredCharacter.x,
        y: restoredCharacter.y,
        coordsText: reconnected.coords,
      },
      state: reconnected,
    };
    report.assertions.offlineReconnectRestoresCoordinatesAndInitialPointer = true;

    const previousGeneration = reconnected.descriptor.generation;
    await page.locator('#zoneMapOpenButton').click();
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 10_000 });
    const drawerState = await page.evaluate(() => {
      const drawer = document.querySelector('#utilityDrawer');
      const canvas = document.querySelector('#zoneMapCanvas');
      return {
        visible: drawer && !drawer.hidden,
        mapKind: drawer?.dataset.mapKind ?? null,
        mainCanvasInsideDrawer: Boolean(canvas?.closest('#utilityDrawer')),
        targets: [...drawer.querySelectorAll('[data-travel-world]')]
          .map((node) => node.dataset.travelWorld),
      };
    });
    assert.equal(drawerState.visible, true);
    assert.equal(drawerState.mapKind, null);
    assert.equal(drawerState.mainCanvasInsideDrawer, false);
    assert.ok(drawerState.targets.includes('321'));
    await clearMapCapture(page);
    await page.locator('[data-travel-world="321"]').click();
    await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 10_000 });
    await waitForWorld(page, RF_W042_CROSS_ZONE_ACCEPTANCE.toWorldName);
    await waitForZoneHud(page, {
      title: RF_W042_CROSS_ZONE_ACCEPTANCE.toPlaceName,
      source: RF_W042_CROSS_ZONE_ACCEPTANCE.coverageLabel,
      coverage: RF_W042_CROSS_ZONE_ACCEPTANCE.coverage,
      layers: RF_W042_CROSS_ZONE_ACCEPTANCE.baseMapLayers,
      hasTerrainFallback: RF_W042_CROSS_ZONE_ACCEPTANCE.hasTerrainFallback,
      zoneId: RF_W042_CROSS_ZONE_ACCEPTANCE.toZoneId,
      ariaLabel: RF_W042_CROSS_ZONE_ACCEPTANCE.ariaLabel,
      announcement: RF_W042_CROSS_ZONE_ACCEPTANCE.announcement,
      announcementMode: 'travel',
      worldSize: RF_W042_CROSS_ZONE_ACCEPTANCE.worldSize,
      point: RF_W042_CROSS_ZONE_ACCEPTANCE.spawn,
    });
    const crossZone = await readHudState(page);
    const crossProjection = assertInitialPointer(
      crossZone,
      RF_W042_CROSS_ZONE_ACCEPTANCE.worldSize,
      RF_W042_CROSS_ZONE_ACCEPTANCE.spawn,
      'cross-zone 321',
    );
    assert.equal(crossZone.descriptor.zoneId, '321');
    assert.ok(crossZone.descriptor.generation > previousGeneration);
    assert.equal(crossZone.title, '水牢');
    assert.equal(crossZone.source, '区域地形图');
    assert.equal(crossZone.coverage, '0.000');
    assert.equal(crossZone.layers, 0);
    assert.equal(crossZone.fallback, 'true');
    assert.equal(crossZone.aria, '当前区域主地图：水牢。区域地形图。');
    assert.equal(crossZone.announcement, '进入水牢地区。');
    assert.equal(crossZone.announcementZone, '321');
    assert.equal(crossZone.announcementMode, 'travel');
    assert.equal(crossZone.announcementOccurrencesInChat, 1);
    assert.equal(
      crossZone.mapLoads.filter((entry) => entry.status === 'loaded').length,
      0,
    );
    assert.equal(
      crossZone.mapLoads.filter((entry) => entry.status === 'failed').length,
      0,
    );
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w042-zone-321',
    );
    report.steps.crossZone = {
      previousGeneration,
      generation: crossZone.descriptor.generation,
      zoneId: crossZone.descriptor.zoneId,
      announcementOccurrencesInChat:
        crossZone.announcementOccurrencesInChat,
      state: crossZone,
      projectionError: {
        x: crossProjection.errorX,
        y: crossProjection.errorY,
      },
    };
    report.assertions.crossZoneReplacesMainMapAndAnnouncesOnce = true;

    await leaveWorld(page);
    report.assertions.cleanupClearsAllHudTelemetry = true;

    const diagnostics = classifyDiagnostics(report.diagnostics, serverErrors);
    assert.deepEqual(diagnostics.consoleErrors, []);
    assert.deepEqual(diagnostics.pageErrors, []);
    assert.deepEqual(diagnostics.requestFailures, []);
    assert.deepEqual(diagnostics.unexpectedResponses, []);
    assert.deepEqual(diagnostics.serverErrors, []);
    assert.equal(diagnostics.clean, true);
    report.assertions.browserNetworkAndServerDiagnosticsClean = true;
    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
    throw error;
  } finally {
    report.serverErrors = [...serverErrors];
    report.finishedAt = new Date().toISOString();
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    const artifacts = buildRfW042BrowserArtifacts(
      report,
      screenshotRecords,
      outputDirectory,
    );
    fs.writeFileSync(
      path.join(outputDirectory, REPORT_JSON),
      artifacts.reportJson,
    );
    fs.writeFileSync(
      path.join(outputDirectory, REPORT_MARKDOWN),
      artifacts.reportMarkdown,
    );
    fs.writeFileSync(
      path.join(outputDirectory, MANIFEST_JSON),
      artifacts.manifestJson,
    );
    report.artifacts = artifacts;
  }
  return report.artifacts.report;
}

export function parseRfW042BrowserArgs(argv) {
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
    '用法：node scripts/qa-rf-w042-zone-map-hud-browser.mjs [--write|--verify|--help]',
    '',
    '  --write   先检查 8 源 source drift 与 RF-W043 supersession；任一命中即 fail-closed，仅通过后才可删除旧见证并运行当前 Chromium 验收',
    '  --verify  只读回读不可变历史 fixture 中 11/11 断言、7 张 1440×900 PNG 与零诊断见证（默认）',
    '  --help    显示帮助',
    '',
  ].join('\n');
}

function historicalVerifyText(result) {
  const { fixture, witness } = result;
  return [
    '[qa-rf-w042-zone-map-hud-browser] historical-witness-readback-match',
    'source=immutable-historical-fixture',
    `fixture=${fixture.fixtureIdentifier}`,
    `fixture.files=${fixture.exactFileSet.length}`,
    `status=${witness.report.status}`,
    `assertions=${witness.assertionsPassed}/${witness.assertionsTotal}`,
    `screenshots=${witness.screenshotCount}`,
    'diagnostics=0/0/0/0/0',
    `crossZone=${witness.crossZone.fromZoneId}->${witness.crossZone.toZoneId},coords=${witness.crossZone.coordsText},announcement=${witness.crossZone.announcementText},chatCount=${witness.crossZone.announcementOccurrencesInChat}`,
    `manifest.sha256=${witness.manifestPin.sha256}`,
    '',
  ].join('\n');
}

export async function runRfW042BrowserCli(
  argv = process.argv.slice(2),
  outputDirectory = defaultOutputDirectory,
  {
    repoRoot: rootDirectory = repoRoot,
    sourceFixtureRoot = undefined,
    currentSourceRoot = rootDirectory,
    supersessionRoot = currentSourceRoot,
  } = {},
) {
  let options;
  try {
    options = parseRfW042BrowserArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  if (options.mode === 'verify') {
    const historical = verifyRfW042HistoricalBrowserWitness({
      repoRoot: rootDirectory,
      sourceFixtureRoot,
    });
    if (historical.status !== 'verified') {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[qa-rf-w042-zone-map-hud-browser] historical-verify-failed',
          JSON.stringify(historical.mismatches),
          '',
        ].join('\n'),
      };
    }
    return {
      exitCode: 0,
      stdout: historicalVerifyText(historical),
      stderr: '',
    };
  }
  const guardOptions = {
    repoRoot: rootDirectory,
    sourceFixtureRoot,
    currentSourceRoot,
    supersessionRoot,
  };
  const preGuard = inspectRfW042BrowserWriteGuard(guardOptions);
  if (!preGuard.allowed) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w042-zone-map-hud-browser] write-blocked',
        `blockingCodes=${preGuard.blockingCodes.join(',')}`,
        'outputDeletionPerformed=false',
        JSON.stringify(preGuard.blockingReasons, null, 2),
        '',
      ].join('\n'),
    };
  }
  try {
    const report = await runRfW042BrowserEvidence(
      outputDirectory,
      guardOptions,
    );
    const mismatches = verifyRfW042BrowserArtifacts(outputDirectory);
    if (mismatches.length > 0) {
      throw new Error(JSON.stringify(mismatches, null, 2));
    }
    const manifestText = fs.readFileSync(
      path.join(outputDirectory, MANIFEST_JSON),
      'utf8',
    );
    return {
      exitCode: 0,
      stdout: [
        '[qa-rf-w042-zone-map-hud-browser] written',
        'sourceObservation=guarded-current-runtime',
        'sourceDrift=verified',
        'w043Supersession=clear',
        `status=${report.status}`,
        `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
        `screenshots=${report.summary.screenshots}`,
        `diagnostics=${report.summary.browserConsoleErrors}/${report.summary.browserPageErrors}/${report.summary.requestFailures}/${report.summary.failedResponses}/${report.summary.serverErrors}`,
        `manifest.sha256=${sha256(Buffer.from(manifestText))}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    const guardBlocked = (
      error?.code === 'browser-write-blocked-before-output-deletion'
      || error?.code === 'browser-write-blocked-after-runtime-import'
    );
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        guardBlocked
          ? '[qa-rf-w042-zone-map-hud-browser] write-blocked'
          : '[qa-rf-w042-zone-map-hud-browser] write-failed',
        ...(guardBlocked ? ['outputDeletionPerformed=false'] : []),
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = await runRfW042BrowserCli();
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
