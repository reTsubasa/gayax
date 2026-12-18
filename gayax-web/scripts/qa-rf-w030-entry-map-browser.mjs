#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

export const RF_W030_SCHEMA = 'gayax-rf-w030-entry-map-browser-v1';
export const RF_W030_MANIFEST_SCHEMA =
  'gayax-rf-w030-entry-map-browser-artifact-manifest-v1';
export const RF_W030_WORK_ITEM = 'RF-W030';
export const RF_W030_ISSUE = '#101';
export const RF_W030_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W030_PRE_MAPPING = Object.freeze({
  version: 'v0.4.3',
  changeId: 'V043-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W030_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W030_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w030-entry-map-browser',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const username = 'w030_browser_player';
const password = 'W030-Browser-2026!';
const characterName = 'W030旅人';
const storageKey = 'gayax-web-session-v1';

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

function attachDiagnostics(page, diagnostics) {
  page.on('console', (message) => {
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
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

function parseCoords(text) {
  const match = String(text).match(/^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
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

async function waitForStage(page, selector, expected = {}) {
  await page.waitForFunction(({
    selector: canvasSelector,
    worldId,
    actorId,
  }) => {
    const canvas = document.querySelector(canvasSelector);
    if (!canvas || canvas.dataset.stageReady !== 'true') return false;
    if (worldId && canvas.dataset.stageWorldId !== String(worldId)) return false;
    if (actorId && canvas.dataset.stageActorId !== String(actorId)) return false;
    return Number(canvas.dataset.stageReal || 0) > 0
      && Number(canvas.dataset.stageFallback || 0) === 0
      && Number(canvas.dataset.stageLoading || 0) === 0;
  }, {
    selector,
    worldId: expected.worldId ?? null,
    actorId: expected.actorId ?? null,
  }, { timeout: 90_000 });
  return page.evaluate((canvasSelector) => {
    const canvas = document.querySelector(canvasSelector);
    return {
      actorId: canvas.dataset.stageActorId ?? null,
      worldId: canvas.dataset.stageWorldId ?? null,
      modelId: canvas.dataset.stageModelId ?? null,
      real: Number(canvas.dataset.stageReal || 0),
      fallback: Number(canvas.dataset.stageFallback || 0),
      loading: Number(canvas.dataset.stageLoading || 0),
      attachmentMeshes: Number(canvas.dataset.stageAttachmentMeshes || 0),
    };
  }, selector);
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
    window.__w030MapLoads.length = 0;
  });
}

async function waitForZoneMap(page, expected) {
  await page.waitForFunction(({
    title,
    source,
    coverage,
    layers,
    zoneId,
    announcement,
    announcementMode,
  }) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const loads = window.__w030MapLoads ?? [];
    const loaded = loads.filter((entry) => entry.status === 'loaded').length;
    const failed = loads.filter((entry) => entry.status === 'failed').length;
    const live = document.querySelector('#zoneAnnouncement');
    return document.querySelector('#zoneMapTitle')?.textContent?.trim() === title
      && document.querySelector('#zoneMapSource')?.textContent?.trim() === source
      && canvas?.dataset.mapCoverage === coverage
      && Number(canvas?.dataset.baseMapLayers || 0) === layers
      && loaded >= layers
      && failed === 0
      && live?.textContent?.trim() === announcement
      && live?.dataset.zoneId === zoneId
      && live?.dataset.mode === announcementMode;
  }, expected, { timeout: 60_000 });
}

async function readZoneMapState(page) {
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
    const gameCanvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(gameCanvas?.dataset.characterAssets || '{}');
    const movement = gameCanvas?.__gayaxMovementState ?? null;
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
      announcement: announcement?.textContent?.trim() ?? '',
      announcementZone: announcement?.dataset.zoneId ?? '',
      announcementMode: announcement?.dataset.mode ?? '',
      mapLoads: window.__w030MapLoads?.slice(-12) ?? [],
      environment: assets.environment ?? null,
      render: assets.render ?? null,
      movement,
      chat: document.querySelector('#chatMessages')?.innerText ?? '',
    };
  });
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
}

async function readMovement(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const movement = canvas?.__gayaxMovementState ?? null;
    return {
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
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

function classifyDiagnostics(diagnostics, serverErrors) {
  const unexpectedResponses = diagnostics.failedResponses.filter((entry) => (
    !(entry.method === 'GET' && entry.status === 304)
  ));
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

export function buildRfW030Markdown(report) {
  const lines = [
    '# RF-W030 入口、三国新手村、离线原址与 Zone 主地图浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\``,
    `- 状态：\`${report.status}\``,
    `- 日期：\`${report.generatedAt}\``,
    `- 执行时间：\`${report.startedAt}\` → \`${report.finishedAt ?? '-'}\``,
    `- 预映射建议：\`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- 账号：\`${report.account}\`；角色：\`${report.characterName}\``,
    '',
    '## 原版定位、实现要求与验收',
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
    `- 最新 Zone 恢复：\`${report.steps.restoredSummary?.worldId ?? '-'}\`，坐标 \`${report.steps.restoredSummary?.coordsText ?? '-'}\`，创建故乡保持 \`${report.steps.restoredSummary?.originVillage ?? '-'}\``,
    '',
    '## 断言清单',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 产物',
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
    'node --check scripts/qa-rf-w030-entry-map-browser.mjs',
    'node scripts/qa-rf-w030-entry-map-browser.mjs --write',
    'node scripts/qa-rf-w030-entry-map-browser.mjs',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW030Artifacts(
  report,
  screenshotRecords,
  outputDirectory = defaultOutputDirectory,
) {
  const finalizedReport = {
    ...report,
    finishedAt: report.finishedAt ?? new Date().toISOString(),
    screenshots: screenshotRecords.map((entry) => ({ ...entry })),
  };
  const checks = classifyDiagnostics(
    finalizedReport.diagnostics,
    finalizedReport.serverErrors,
  );
  finalizedReport.diagnosticsSummary = checks;
  finalizedReport.summary = {
    ...finalizedReport.summary,
    assertionsPassed: Object.values(finalizedReport.assertions)
      .filter(Boolean).length,
    assertionsTotal: Object.keys(finalizedReport.assertions).length,
    screenshots: screenshotRecords.length,
    browserConsoleErrors: checks.consoleErrors.length,
    browserPageErrors: checks.pageErrors.length,
    requestFailures: checks.requestFailures.length,
    failedResponses: checks.unexpectedResponses.length,
    serverErrors: checks.serverErrors.length,
  };
  const reportJson = `${JSON.stringify(finalizedReport, null, 2)}\n`;
  const reportMarkdown = buildRfW030Markdown(finalizedReport);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson)),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown)),
    ...screenshotRecords.map((entry) => {
      const buffer = fs.readFileSync(path.join(outputDirectory, entry.path));
      return fileRecord(entry.path, buffer);
    }),
  ];
  const exactFileSet = [
    MANIFEST_JSON,
    ...files.map((entry) => entry.path),
  ].sort();
  const manifest = {
    schema: RF_W030_MANIFEST_SCHEMA,
    generatedAt: RF_W030_GENERATED_AT,
    workItem: RF_W030_WORK_ITEM,
    issue: RF_W030_ISSUE,
    status: finalizedReport.status,
    exactFileSet,
    files,
    summary: finalizedReport.summary,
    repro: {
      write: 'node scripts/qa-rf-w030-entry-map-browser.mjs --write',
      readback: 'node scripts/qa-rf-w030-entry-map-browser.mjs',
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

export function verifyRfW030Artifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  if (!fs.existsSync(outputDirectory)) {
    return [{ code: 'output-directory-missing', path: outputDirectory }];
  }
  const actualFiles = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [{ code: 'manifest-missing', path: MANIFEST_JSON }];
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return [{ code: 'manifest-invalid-json', path: MANIFEST_JSON }];
  }
  if (manifest.schema !== RF_W030_MANIFEST_SCHEMA) {
    mismatches.push({
      code: 'manifest-schema-mismatch',
      expected: RF_W030_MANIFEST_SCHEMA,
      actual: manifest.schema,
    });
  }
  const expectedSet = Array.isArray(manifest.exactFileSet)
    ? [...manifest.exactFileSet].sort()
    : [];
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  for (const record of manifest.files ?? []) {
    const filePath = path.join(outputDirectory, record.path);
    if (!fs.existsSync(filePath)) {
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(filePath);
    if (buffer.length !== record.bytes) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: record.path,
        expected: record.bytes,
        actual: buffer.length,
      });
    }
    const digest = sha256(buffer);
    if (digest !== record.sha256) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: record.path,
        expected: record.sha256,
        actual: digest,
      });
    }
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
      } else if (
        dimensions.width !== RF_W030_VIEWPORT.width
        || dimensions.height !== RF_W030_VIEWPORT.height
      ) {
        mismatches.push({
          code: 'screenshot-dimensions-mismatch',
          path: record.path,
          expected: RF_W030_VIEWPORT,
          actual: dimensions,
        });
      }
      if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
        mismatches.push({
          code: 'screenshot-too-small',
          path: record.path,
          bytes: buffer.length,
        });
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
      if (report.schema !== RF_W030_SCHEMA) {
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
        const recordEntry = (manifest.files ?? []).find(
          (entry) => entry.path === screenshot.path,
        );
        if (
          !recordEntry
          || recordEntry.bytes !== screenshot.bytes
          || recordEntry.sha256 !== screenshot.sha256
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

function createInitialReport() {
  return {
    schema: RF_W030_SCHEMA,
    generatedAt: RF_W030_GENERATED_AT,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    workItem: RF_W030_WORK_ITEM,
    issue: RF_W030_ISSUE,
    account: username,
    characterName,
    browser: RF_W030_CHROME_PATH,
    node: process.version,
    preMappedRelease: { ...RF_W030_PRE_MAPPING },
    originalLocator: [
      'E52：原客户端实测登录、三页建角、三国新手村显式改选与入世；动态仅证实旧 301→399，101/201→199/299 保持批量投影。',
      'E38：三村固定投影坐标与后端拒绝任意 worldId/客户端坐标。',
      'E134：Portal 按运行时 portalID 排序；CreateLocation 1/3/5 为当前消费集合；Portal.zoneID 是目的地锚点。',
      'E111：原客户端建角/删角/名册与 EnterZone/ZoneInfo 静态合同。',
      'E137：原版 full ZoneData 与 Web active17 resolver 的 43 项发散保持显式残余。',
    ],
    requirements: [
      '新角色只能进入图本萨（Zone 199）、维奥瓦（Zone 299）、兰蒂（Zone 399）三国新手村，且默认按种族推荐。',
      '允许原版已实证的三国村显式覆盖，但拒绝任意 worldId、坐标字段与非三村目标。',
      '已有角色从数据库持久化的最后 Zone 与坐标恢复，不回到固定出生点或大厅选图。',
      '当前 Zone 主地图标题、底图来源、覆盖率和区域播报与当前会话 Zone 一致。',
      'Portal 与 CreateLocation 权威输出保持运行时 portalID 升序和 CreateLocID 1/2/3/4/5 顺序。',
    ],
    acceptance: [
      '建角页仅提供 3 个三国新手村且顺序为 1/3/5，独立建角页与大厅页分离。',
      '浏览器提交的建角载荷只含 starterVillageId，不含 worldId/x/y/spawn/coordinates。',
      '299 建角后在 299 维奥瓦显示 5 层主地图与 52.1% 覆盖；传入 399 后显示兰蒂 5 层与 62.5% 覆盖。',
      '离开世界并重新登录后，名册、3D 舞台、入场票据与 WebSocket 均恢复 399 的最后坐标，创建故乡仍为维奥瓦。',
      '点击全大陆网络远处节点仅生成逐站路线，下一站必须为当前相邻节点。',
    ],
    steps: {},
    assertions: {},
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
    serverErrors: [],
    screenshots: [],
    residuals: [
      'E134-R04：原版 full-table resolver 与 Web active17 的 43 项发散仍开放。',
      'E134-R05：Portal→Event 运行态视觉链与实机触发仍未闭合。',
      'E134-R06：CreateLocID 2/4 与 UseAllZone 的实际可达性保持开放，不猜测启用。',
      'E52：只有旧 301→399 经原客户端动态证实，101→199 与 201→299 仍为 B-inferred 投影。',
      'E137-R01..R08：Zone resolver 调用链与运行态分歧未因本次入口验收自动关闭。',
    ],
    boundaries: [
      '本报告证明当前 Web 的登录/建角/三村/离线恢复/Zone 主地图/逐站传送行为，不证明新游戏已对原版运行态 1:1。',
      '3D 舞台与 UI 属已验收的 Web 入口实现；本轮未重做角色模型、贴图、动画或大厅布局。',
      '未运行原客户端、服务端、VM、MySQL 或 SSH；未修改原始资源、共享索引、版本文件或 Git/GitHub。',
    ],
  };
}

async function captureScreenshot(page, outputDirectory, screenshots, name) {
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath });
  const dimensions = pngDimensions(buffer);
  assert.ok(dimensions, `${relativePath} 不是有效 PNG`);
  assert.deepEqual(dimensions, {
    width: RF_W030_VIEWPORT.width,
    height: RF_W030_VIEWPORT.height,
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

async function runBrowserEvidence(outputDirectory) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const knownFile of fs.readdirSync(outputDirectory)) {
    if (
      [REPORT_JSON, REPORT_MARKDOWN, MANIFEST_JSON].includes(knownFile)
      || knownFile.endsWith('.png')
    ) {
      fs.rmSync(path.join(outputDirectory, knownFile), { force: true });
    }
  }

  const report = createInitialReport();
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
    browser = await chromium.launch({
      executablePath: RF_W030_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    context = await browser.newContext({
      viewport: {
        width: RF_W030_VIEWPORT.width,
        height: RF_W030_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W030_VIEWPORT.deviceScaleFactor,
    });
    const page = await context.newPage();
    attachDiagnostics(page, report.diagnostics);
    await page.addInitScript(() => {
      window.__w030MapLoads = [];
      const NativeImage = window.Image;
      function TrackedImage(...args) {
        const image = new NativeImage(...args);
        const record = (status) => {
          const source = image.currentSrc || image.src || '';
          if (source.includes('/api/client-map/assets/base')) {
            window.__w030MapLoads.push({ source, status });
            if (window.__w030MapLoads.length > 120) {
              window.__w030MapLoads.splice(
                0,
                window.__w030MapLoads.length - 120,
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
    const createRequestBodies = [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST'
        && request.url().endsWith('/api/characters')
      ) {
        createRequestBodies.push(request.postDataJSON());
      }
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    const titleState = {
      worldListAbsent: await page.locator('#worldList').count() === 0,
      createViewSeparate: await page.locator('#characterCreateView').isHidden(),
    };
    assert.equal(titleState.worldListAbsent, true);
    assert.equal(titleState.createViewSeparate, true);
    report.steps.title = titleState;
    report.assertions.separateEntryViewsWithoutArbitraryWorldList = true;

    await page.locator('#registerTab').click();
    await page.locator('#registerUsername').fill(username);
    await page.locator('#registerDisplayName').fill('W030浏览器验收');
    await page.locator('#registerPassword').fill(password);
    await page.locator('#registerForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    report.steps.emptyLobby = {
      team: (await page.locator('#rosterStatus').textContent()).trim(),
      hasEmptyRoster: await page.locator('.empty-roster').isVisible(),
    };
    assert.equal(report.steps.emptyLobby.hasEmptyRoster, true);

    await page.locator('#openCharacterCreate').click();
    await page.locator('#characterCreateView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.locator('#characterStarterVillage option').first().waitFor({
      state: 'attached',
      timeout: 15_000,
    });
    const creatorOptions = await page.evaluate(() => ({
      starterVillages: [...document.querySelectorAll('#characterStarterVillage option')]
        .map((node) => ({
          value: node.value,
          text: node.textContent.trim(),
        })),
      worldSelectCount: document.querySelectorAll(
        'select[id*="world"], select[name*="world"]',
      ).length,
    }));
    assert.deepEqual(
      creatorOptions.starterVillages.map((option) => option.value),
      ['gerania-图本萨', 'esfargo-维奥瓦', 'elrunie-兰蒂'],
    );
    assert.equal(creatorOptions.worldSelectCount, 0);
    report.steps.creatorOptions = creatorOptions;
    report.assertions.starterSelectorOnlyThreeVillagesInOrder = true;

    await page.locator('#characterRace').selectOption('1');
    await page.waitForFunction(() => (
      document.querySelector('#characterStarterVillage')?.value === 'gerania-图本萨'
    ), undefined, { timeout: 10_000 });
    const defaultRecommendedVillage = await page
      .locator('#characterStarterVillage')
      .inputValue();
    assert.equal(defaultRecommendedVillage, 'gerania-图本萨');
    report.steps.defaultRecommendedVillage = {
      raceId: 1,
      starterVillageId: defaultRecommendedVillage,
      label: await page.locator('#characterStarterNote').textContent(),
    };

    await page.locator('#characterClass').selectOption('6');
    await page.locator('#characterGender').selectOption('2');
    await page.locator('#characterName').fill(characterName);
    await waitForStage(page, '#characterPreviewCanvas', { worldId: '199' });

    await page.locator('#characterStarterVillage').selectOption('esfargo-维奥瓦');
    const previewStage = await waitForStage(
      page,
      '#characterPreviewCanvas',
      { worldId: '299' },
    );
    const overrideState = await page.evaluate(() => ({
      starterVillageId: document.querySelector('#characterStarterVillage')?.value,
      note: document.querySelector('#characterStarterNote')?.textContent?.trim(),
      previewMeta: document.querySelector('#characterPreviewMeta')?.textContent?.trim(),
      spawnPreview: document.querySelector('#characterSpawnPreview')?.textContent?.trim(),
    }));
    assert.equal(overrideState.starterVillageId, 'esfargo-维奥瓦');
    assert.match(overrideState.note, /维奥瓦/);
    assert.equal(previewStage.worldId, '299');
    assert.equal(previewStage.fallback, 0);
    assert.equal(previewStage.loading, 0);
    assert.ok(previewStage.real > 0);
    assert.ok(previewStage.attachmentMeshes > 0);
    report.steps.createPreview = {
      defaultRecommendedVillage,
      override: overrideState,
      previewStage,
    };
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-create-override-299',
    );
    report.assertions.explicitOriginalVillageOverrideLoads3DPreview = true;

    await page.waitForFunction(() => (
      document.querySelector('#characterForm button[type="submit"]')?.disabled === false
    ), undefined, { timeout: 20_000 });
    await page.locator('#characterForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    await page.locator('#characterCreateView').waitFor({
      state: 'hidden',
      timeout: 20_000,
    });
    assert.equal(createRequestBodies.length, 1);
    const createBody = createRequestBodies[0];
    assert.equal(createBody.starterVillageId, 'esfargo-维奥瓦');
    for (const forbidden of ['worldId', 'x', 'y', 'spawn', 'coordinates']) {
      assert.equal(Object.hasOwn(createBody, forbidden), false);
    }
    assert.equal(
      Object.values(createBody.statAllocation).reduce(
        (total, value) => total + Number(value),
        0,
      ),
      30,
    );
    const card = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    const characterId = await card.getAttribute('data-character-id');
    assert.ok(characterId);
    const cardText = (await card.textContent()).replace(/\s+/g, ' ').trim();
    assert.match(cardText, /上次下线：辽野之国/);
    const lobbyStage = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '299',
      actorId: characterId,
    });
    assert.equal(lobbyStage.real > 0 && lobbyStage.fallback === 0, true);
    report.steps.characterCreation = {
      requestBody: createBody,
      characterId,
      cardText,
      lobbyStage,
    };
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-lobby-stage-299',
    );
    report.assertions.createPayloadRejectsMapAndPositionFields = true;
    report.assertions.newCharacterLobbyStageMatchesVillage = true;

    const token = await page.evaluate((key) => localStorage.getItem(key), storageKey);
    assert.ok(token);
    const rosterBeforeEnter = await api(baseUrl, '/api/characters', { token });
    const createdCharacter = rosterBeforeEnter.data.characters.find(
      (entry) => String(entry.id) === String(characterId),
    );
    assert.ok(createdCharacter);
    assert.equal(createdCharacter.worldId, '299');
    assert.equal(createdCharacter.origin.starterVillage.id, 'esfargo-维奥瓦');

    await clearMapCapture(page);
    await page.locator('#lobbyStageEnter').click();
    await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
    await waitForWorld(page, '辽野之国');
    await waitForZoneMap(page, {
      title: '维奥瓦',
      source: '区域地图 · 已绘制 52.1%',
      coverage: '0.521',
      layers: 5,
      zoneId: '299',
      announcement: '进入维奥瓦地区。',
      announcementMode: 'initial',
    });
    const originWorld = await readZoneMapState(page);
    const originCoords = parseCoords(originWorld.coords);
    assert.deepEqual(originCoords, { x: 18612, y: 8133 });
    assert.equal(originWorld.title, '维奥瓦');
    assert.equal(originWorld.layers, 5);
    assert.equal(
      originWorld.aria,
      '当前区域主地图：维奥瓦。区域地图 · 已绘制 52.1%。',
    );
    assert.equal(originWorld.mapLoads.filter((entry) => entry.status === 'loaded').length, 5);
    assert.equal(originWorld.mapLoads.filter((entry) => entry.status === 'failed').length, 0);
    assert.ok(originWorld.canvas.opaqueSamples > 0);
    assert.ok(originWorld.canvas.uniqueQuantizedColors > 8);
    report.steps.originWorld = {
      state: originWorld,
      coords: originCoords,
    };
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-world-299-origin',
    );
    report.assertions.newCharacterEntersSelectedNoviceVillageZone = true;
    report.assertions.originZoneMainMapMatchesCurrentZone = true;

    await page.locator('#zoneMapOpenButton').click();
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 10_000 });
    const directTravelTargets = await page.locator(
      '.travel-destination .travel-button[data-travel-world]',
    ).evaluateAll((nodes) => nodes.map((node) => node.dataset.travelWorld));
    assert.deepEqual(
      directTravelTargets.slice().sort((left, right) => Number(left) - Number(right)),
      ['199', '220', '221', '222', '399', '499'],
    );
    await clearMapCapture(page);
    await page.locator(
      '.travel-destination button[data-travel-world="399"]',
    ).click();
    await waitForWorld(page, '日出之国');
    await waitForZoneMap(page, {
      title: '兰蒂',
      source: '区域地图 · 已绘制 62.5%',
      coverage: '0.625',
      layers: 5,
      zoneId: '399',
      announcement: '进入兰蒂地区。',
      announcementMode: 'travel',
    });
    const travelWorld = await readZoneMapState(page);
    assert.equal(travelWorld.title, '兰蒂');
    assert.equal(travelWorld.coverage, '0.625');
    assert.equal(travelWorld.layers, 5);
    assert.equal(travelWorld.mapLoads.filter((entry) => entry.status === 'loaded').length, 5);
    assert.equal(travelWorld.mapLoads.filter((entry) => entry.status === 'failed').length, 0);
    assert.match(travelWorld.chat, /进入兰蒂地区。/);
    assert.ok(travelWorld.movement);
    report.steps.travelToLanDi = {
      directTravelTargets,
      state: travelWorld,
    };
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-world-399-travel',
    );
    report.assertions.adjacentTravelRefreshesCurrentZoneMapAndAnnouncement = true;

    if (await page.locator('#utilityDrawer').isVisible()) {
      await page.keyboard.press('Escape');
      await page.locator('#utilityDrawer').waitFor({
        state: 'hidden',
        timeout: 10_000,
      });
    }
    await page.bringToFront();
    await page.evaluate(() => {
      document.activeElement?.blur?.();
      window.focus();
    });
    const movementStart = await readMovement(page);
    assert.ok(movementStart.movement);
    await page.keyboard.down('w');
    await page.waitForFunction((startCoords) => (
      document.querySelector('#hudCoords')?.textContent?.trim() !== startCoords
    ), movementStart.coords, { timeout: 12_000 });
    await delay(600);
    await page.keyboard.up('w');
    await waitForMovementSettled(page);
    const movementEnd = await readMovement(page);
    assert.ok(movementEnd.movement);
    const movedDistance = Math.hypot(
      movementEnd.movement.authoritativeX - movementStart.movement.authoritativeX,
      movementEnd.movement.authoritativeY - movementStart.movement.authoritativeY,
    );
    report.steps.movementBeforeOffline = {
      start: movementStart,
      end: movementEnd,
      movedDistance,
    };
    assert.ok(
      movedDistance > 8,
      `移动到离起点仅 ${movedDistance.toFixed(2)}`,
    );

    await page.locator('#menuButton').click();
    await page.locator('#gameMenu').waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('#menuLeave').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '399',
      actorId: characterId,
    });
    await page.locator('#logoutButton').click();
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#loginUsername').fill(username);
    await page.locator('#loginPassword').fill(password);
    await page.locator('#loginForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    const reloginToken = await page.evaluate(
      (key) => localStorage.getItem(key),
      storageKey,
    );
    assert.ok(reloginToken);

    const restoredRoster = await api(baseUrl, '/api/characters', {
      token: reloginToken,
    });
    const restoredCharacter = restoredRoster.data.characters.find(
      (entry) => String(entry.id) === String(characterId),
    );
    assert.ok(restoredCharacter);
    assert.equal(restoredCharacter.worldId, '399');
    assert.ok(
      Math.abs(
        restoredCharacter.x - movementEnd.movement.authoritativeX,
      ) <= 0.25,
    );
    assert.ok(
      Math.abs(
        restoredCharacter.y - movementEnd.movement.authoritativeY,
      ) <= 0.25,
    );
    assert.equal(restoredCharacter.origin.starterVillage.id, 'esfargo-维奥瓦');
    const restoredCard = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await restoredCard.waitFor({ state: 'visible', timeout: 20_000 });
    const restoredCardText = (await restoredCard.textContent())
      .replace(/\s+/g, ' ')
      .trim();
    assert.match(restoredCardText, /上次下线：日出之国/);
    const restoredLobbyStage = await waitForStage(page, '#lobbyStageCanvas', {
      worldId: '399',
      actorId: characterId,
    });
    assert.equal(
      restoredLobbyStage.real > 0 && restoredLobbyStage.fallback === 0,
      true,
    );
    report.steps.reloginLobby = {
      cardText: restoredCardText,
      stage: restoredLobbyStage,
      persistedCharacter: {
        id: restoredCharacter.id,
        worldId: restoredCharacter.worldId,
        x: restoredCharacter.x,
        y: restoredCharacter.y,
        origin: restoredCharacter.origin,
      },
    };
    report.assertions.reloginRosterAndStageRestoreLastZoneAndCoordinates = true;

    await clearMapCapture(page);
    await restoredCard.locator('.enter-button').click();
    await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
    await waitForWorld(page, '日出之国');
    await waitForZoneMap(page, {
      title: '兰蒂',
      source: '区域地图 · 已绘制 62.5%',
      coverage: '0.625',
      layers: 5,
      zoneId: '399',
      announcement: '进入兰蒂地区。',
      announcementMode: 'initial',
    });
    const restoredWorld = await readZoneMapState(page);
    const restoredCoords = parseCoords(restoredWorld.coords);
    const expectedRestoredCoords = {
      x: Math.round(restoredCharacter.x),
      y: Math.round(restoredCharacter.y),
    };
    assert.ok(
      Math.abs(restoredCoords.x - expectedRestoredCoords.x) <= 1
      && Math.abs(restoredCoords.y - expectedRestoredCoords.y) <= 1,
    );
    assert.equal(restoredWorld.title, '兰蒂');
    assert.equal(restoredWorld.layers, 5);
    assert.equal(
      restoredWorld.aria,
      '当前区域主地图：兰蒂。区域地图 · 已绘制 62.5%。',
    );
    assert.equal(restoredWorld.mapLoads.filter((entry) => entry.status === 'loaded').length, 5);
    assert.equal(restoredWorld.mapLoads.filter((entry) => entry.status === 'failed').length, 0);
    report.steps.restoredSummary = {
      worldId: restoredCharacter.worldId,
      coordsText: restoredWorld.coords,
      originVillage: restoredCharacter.origin.starterVillage.name,
    };
    report.steps.restoredWorld = {
      state: restoredWorld,
      expectedRestoredCoords,
      persistedCoords: {
        x: restoredCharacter.x,
        y: restoredCharacter.y,
      },
    };
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-restored-world-399',
    );
    report.assertions.websocketReconnectRestoresLastCoordinatesAndMainMap = true;

    await page.locator('#zoneMapOpenButton').click();
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 10_000 });
    const restoredNeighbors = await page.locator(
      '.travel-destination .travel-button[data-travel-world]',
    ).evaluateAll((nodes) => nodes.map((node) => node.dataset.travelWorld));
    assert.deepEqual(
      restoredNeighbors.slice().sort((left, right) => Number(left) - Number(right)),
      ['299', '320', '321', '322', '499'],
    );
    await page.locator('button[data-route-world="120"]').click();
    await page.locator('.travel-route-planner').waitFor({
      state: 'visible',
      timeout: 10_000,
    });
    const routePlanner = await page.evaluate(() => {
      const planner = document.querySelector('.travel-route-planner');
      const nextButton = planner?.querySelector(
        '.travel-route-actions .travel-button[data-travel-world]',
      );
      return {
        target: planner?.dataset.routeTarget ?? null,
        heading: planner?.querySelector('h3')?.textContent?.trim() ?? '',
        steps: [...(planner?.querySelectorAll('.travel-route-step') ?? [])]
          .map((node) => node.textContent.trim()),
        nextHop: nextButton?.dataset.travelWorld ?? null,
        nextLabel: nextButton?.textContent?.trim() ?? '',
      };
    });
    assert.equal(routePlanner.target, '120');
    assert.match(routePlanner.heading, /肯塔城堡/);
    assert.ok(routePlanner.steps.length >= 3);
    assert.equal(routePlanner.steps.at(-1), '肯塔城堡');
    assert.ok(restoredNeighbors.includes(routePlanner.nextHop));
    assert.notEqual(routePlanner.nextHop, '120');
    report.steps.farRoutePlanner = routePlanner;
    await page.locator('.travel-route-planner').scrollIntoViewIfNeeded();
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w030-route-planner-399-to-120',
    );
    report.assertions.farWorldNodePlansAdjacentRouteInsteadOfArbitraryJump = true;

    const diagnostics = classifyDiagnostics(report.diagnostics, serverErrors);
    assert.deepEqual(diagnostics.consoleErrors, []);
    assert.deepEqual(diagnostics.pageErrors, []);
    assert.deepEqual(diagnostics.requestFailures, []);
    assert.deepEqual(diagnostics.unexpectedResponses, []);
    assert.deepEqual(diagnostics.serverErrors, []);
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
    const artifacts = buildRfW030Artifacts(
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
  return report.artifacts?.report ?? report;
}

function parseArgs(argv) {
  const options = { write: false, help: false };
  for (const argument of argv) {
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`未知参数：${argument}`);
    }
  }
  return options;
}

function printHelp() {
  process.stdout.write(
    [
      '用法：node scripts/qa-rf-w030-entry-map-browser.mjs [选项]',
      '',
      '  --write   运行真实 headless Chromium 验收并写报告、截图与 manifest',
      '  --help    显示帮助',
      '',
      '无参数：只读回读既有产物，校验 exact-set、字节数、PNG 尺寸与 SHA-256。',
      '',
    ].join('\n'),
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  if (options.write) {
    const report = await runBrowserEvidence(defaultOutputDirectory);
    const readback = verifyRfW030Artifacts(defaultOutputDirectory);
    assert.deepEqual(readback, []);
    const manifestText = fs.readFileSync(
      path.join(defaultOutputDirectory, MANIFEST_JSON),
      'utf8',
    );
    process.stdout.write(
      [
        '[qa-rf-w030-entry-map-browser] written',
        `status=${report.status}`,
        `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
        `screenshots=${report.summary.screenshots}`,
        `diagnostics=${report.summary.browserConsoleErrors}/${report.summary.browserPageErrors}/${report.summary.requestFailures}/${report.summary.failedResponses}/${report.summary.serverErrors}`,
        `manifest.sha256=${sha256(Buffer.from(manifestText))}`,
      ].join('\n') + '\n',
    );
    return;
  }
  const mismatches = verifyRfW030Artifacts(defaultOutputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`${JSON.stringify(mismatches, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }
  const report = JSON.parse(
    fs.readFileSync(path.join(defaultOutputDirectory, REPORT_JSON), 'utf8'),
  );
  const manifestText = fs.readFileSync(
    path.join(defaultOutputDirectory, MANIFEST_JSON),
    'utf8',
  );
  process.stdout.write(
    [
      '[qa-rf-w030-entry-map-browser] readback-match',
      `status=${report.status}`,
      `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
      `screenshots=${report.summary.screenshots}`,
      `manifest.sha256=${sha256(Buffer.from(manifestText))}`,
    ].join('\n') + '\n',
  );
}

const invokedDirectly = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(modulePath);
if (invokedDirectly || pathToFileURL(process.argv[1] ?? '').href === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(`${error?.stack || error}\n`);
    process.exitCode = 1;
  });
}
