#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  getRfW043HistoricalAuthority,
  getRfW043HistoricalModules,
  inspectRfW043BrowserWriteGuard,
  verifyRfW043HistoricalBrowserWitness,
} from './verify-rf-w043-zone-announcement.mjs';

export const RF_W043_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W043_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PLAYWRIGHT_MODULE_URL =
  'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(projectRoot, '..');
export const RF_W043_BROWSER_OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'rf-w043-zone-announcement-browser',
);
const defaultOutputDirectory = RF_W043_BROWSER_OUTPUT_DIRECTORY;
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const username = 'w043_browser_player';
const password = 'W043-Browser-2026!';
const storageKey = 'gayax-web-session-v1';
const characterNames = Object.freeze({
  '199': 'W043图本萨',
  '299': 'W043维奥瓦',
  '399': 'W043兰蒂',
});
const historicalModules = getRfW043HistoricalModules();
const {
  createZoneAnnouncementState,
  resolveZoneRefresh,
} = historicalModules.contract;
const {
  RF_W043_BROWSER_ALL_DATASET_KEYS,
  RF_W043_BROWSER_ASSERTION_NAMES,
  RF_W043_BROWSER_GENERATED_AT,
  RF_W043_BROWSER_ISSUE,
  RF_W043_BROWSER_ISSUE_NUMBER,
  RF_W043_BROWSER_MANIFEST_SCHEMA,
  RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO,
  RF_W043_BROWSER_REPORT_SCHEMA,
  RF_W043_BROWSER_ROUND,
  RF_W043_BROWSER_STARTERS,
  RF_W043_BROWSER_STARTER_SCENARIOS,
  RF_W043_BROWSER_WORK_ITEM,
  RF_W043_BROWSER_ZONE321_SCENARIO,
  assertRfW043BrowserContractInvariants,
  buildExpectedAnnouncementDataset,
} = historicalModules.browserContract;
const getZoneAnnouncementAuthority = getRfW043HistoricalAuthority;

function sha256(value) {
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

function countOccurrences(text, needle) {
  if (!needle) return 0;
  return String(text).split(needle).length - 1;
}

function close(actual, expected, tolerance = 1e-6, label = 'value') {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} != ${expected} (±${tolerance})`,
  );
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

function attachDiagnostics(page, diagnostics, websocketMessages) {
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
      const self = payload.self
        ?? payload.players?.find((player) => player.id === payload.selfId)
        ?? null;
      websocketMessages.push({
        sequence: websocketMessages.length,
        type: message.type,
        worldId: payload.world?.id != null ? String(payload.world.id) : null,
        worldName: payload.world?.name ?? null,
        selfId: payload.selfId != null ? String(payload.selfId) : null,
        self: self ? {
          x: Number(self.x),
          y: Number(self.y),
        } : null,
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

async function readObservation(page) {
  return page.evaluate((datasetKeys) => {
    const live = document.querySelector('#zoneAnnouncement');
    const canvas = document.querySelector('#zoneMapCanvas');
    const toast = document.querySelector('#toast');
    const dataset = { ...live.dataset };
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      zoneMapTitle: document.querySelector('#zoneMapTitle')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      canvas: {
        zoneId: canvas?.dataset.zoneId ?? null,
        generation: Number(canvas?.dataset.zoneMapGeneration ?? 0),
        coverage: canvas?.dataset.mapCoverage ?? null,
        baseMapLayers: Number(canvas?.dataset.baseMapLayers ?? 0),
        terrainFallback: canvas?.dataset.terrainFallback ?? null,
      },
      announcement: {
        text: live?.textContent?.trim() ?? '',
        isVisible: Boolean(live?.classList.contains('is-visible')),
        dataset,
        datasetPresence: Object.fromEntries(
          datasetKeys.map((key) => [key, Object.hasOwn(dataset, key)]),
        ),
      },
      chatText: document.querySelector('#chatMessages')?.innerText ?? '',
      toast: {
        text: toast?.textContent?.trim() ?? '',
        isVisible: Boolean(toast?.classList.contains('is-visible')),
        history: (window.__rfW043ToastHistory ?? []).map((entry) => ({ ...entry })),
      },
      announcementHistory:
        (window.__rfW043AnnouncementHistory ?? []).map((entry) => ({ ...entry })),
    };
  }, RF_W043_BROWSER_ALL_DATASET_KEYS);
}

async function leaveWorld(page) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({ state: 'visible', timeout: 10_000 });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('#gameView').waitFor({ state: 'hidden', timeout: 30_000 });
  await page.waitForFunction((datasetKeys) => {
    const live = document.querySelector('#zoneAnnouncement');
    if (!live) return false;
    return live.textContent === ''
      && !live.classList.contains('is-visible')
      && datasetKeys.every((key) => !Object.hasOwn(live.dataset, key));
  }, RF_W043_BROWSER_ALL_DATASET_KEYS, { timeout: 10_000 });
  return readObservation(page);
}

async function travelTo(page, zoneId) {
  await page.locator('#zoneMapOpenButton').click();
  await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 10_000 });
  const direct = page.locator(
    `.travel-destination button[data-travel-world="${zoneId}"]`,
  ).first();
  await direct.waitFor({ state: 'visible', timeout: 10_000 });
  await direct.click();
  await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 15_000 });
}

async function captureScreenshot(page, outputDirectory, screenshots, name) {
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath });
  const dimensions = pngDimensions(buffer);
  assert.deepEqual(dimensions, {
    width: RF_W043_BROWSER_VIEWPORT.width,
    height: RF_W043_BROWSER_VIEWPORT.height,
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

function resolveScenarioExpectation(scenario, state = createZoneAnnouncementState()) {
  const authority = getZoneAnnouncementAuthority(scenario.toZoneId);
  const resolution = resolveZoneRefresh(
    state,
    authority,
    {
      zoneId: scenario.toZoneId,
      x: scenario.spawn.x,
      y: scenario.spawn.y,
      acp: 936,
    },
  );
  assert.equal(resolution.branch, scenario.branch, `${scenario.key} branch`);
  assert.equal(resolution.changed, scenario.changed, `${scenario.key} changed`);
  assert.equal(
    resolution.shouldAnnounce,
    !scenario.suppressed,
    `${scenario.key} shouldAnnounce`,
  );
  if (scenario.suppressed) {
    assert.equal(resolution.text, null, `${scenario.key} text`);
  } else {
    assert.equal(resolution.text, scenario.announcement, `${scenario.key} text`);
  }
  return {
    key: scenario.key,
    zoneId: scenario.toZoneId,
    branch: resolution.branch,
    changed: resolution.changed,
    shouldAnnounce: resolution.shouldAnnounce,
    suppressed: !resolution.shouldAnnounce,
    name: resolution.name,
    text: resolution.text,
    nearestRecordId: resolution.nearestRecordId,
  };
}

function createBrowserExpectations() {
  const starters = RF_W043_BROWSER_STARTER_SCENARIOS.map((scenario) => (
    resolveScenarioExpectation(scenario)
  ));
  const ordinary = resolveScenarioExpectation(
    RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO,
  );
  const zone321 = resolveScenarioExpectation(
    RF_W043_BROWSER_ZONE321_SCENARIO,
  );
  return {
    starters,
    ordinary,
    zone321,
  };
}

function check(report, name, assertion) {
  try {
    assertion();
    report.assertions[name] = true;
  } catch (error) {
    report.assertions[name] = false;
    report.assertionErrors[name] = error?.message || String(error);
  }
}

function assertAnnouncementContract({
  observation,
  scenario,
  chatOccurrences,
  history = [],
}) {
  const expectedDataset = buildExpectedAnnouncementDataset(scenario);
  const failures = [];
  if (observation.worldName !== scenario.worldName) {
    failures.push(
      `worldName: ${JSON.stringify(observation.worldName)} != ${JSON.stringify(scenario.worldName)}`,
    );
  }
  if (observation.zoneMapTitle !== scenario.placeName) {
    failures.push(
      `zoneMapTitle: ${JSON.stringify(observation.zoneMapTitle)} != ${JSON.stringify(scenario.placeName)}`,
    );
  }
  for (const [key, expected] of Object.entries(expectedDataset)) {
    const actual = observation.announcement.dataset[key] ?? null;
    if (actual !== expected) {
      failures.push(
        `#zoneAnnouncement.dataset.${key}: ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`,
      );
    }
  }
  const announcement = scenario.suppressed ? '' : scenario.announcement;
  if (observation.announcement.text !== announcement) {
    failures.push(
      `announcement text: ${JSON.stringify(observation.announcement.text)} != ${JSON.stringify(announcement)}`,
    );
  }
  const expectedOccurrences = scenario.suppressed ? 0 : 1;
  if (chatOccurrences !== expectedOccurrences) {
    failures.push(
      `announcement occurrences in chat: ${chatOccurrences} != ${expectedOccurrences}`,
    );
  }
  if (scenario.suppressed) {
    if (observation.announcement.isVisible !== false) {
      failures.push('live region must not remain visible after suppression');
    }
    if (!history.some((entry) => (
        entry.branch === scenario.branch
        && entry.changed === 'true'
        && entry.suppressed === 'true'
        && entry.name === scenario.placeName
      ))) {
      failures.push('missing suppressed direct-name telemetry transition');
    }
    if (
      history.some(
        (entry) => entry.text === scenario.suppressedAnnouncement,
      )
    ) {
      failures.push(
        `suppressed announcement entered live region history: ${scenario.suppressedAnnouncement}`,
      );
    }
  } else {
    if (!history.some((entry) => (
      entry.text === scenario.announcement
      && entry.visible === true
      && entry.mode === scenario.mode
    ))) {
      failures.push('missing visible announcement transition');
    }
  }
  if (failures.length > 0) {
    throw new Error(failures.join('; '));
  }
}

function createInitialReport() {
  const assertions = Object.fromEntries(
    RF_W043_BROWSER_ASSERTION_NAMES.map((name) => [name, false]),
  );
  return {
    schema: RF_W043_BROWSER_REPORT_SCHEMA,
    generatedAt: RF_W043_BROWSER_GENERATED_AT,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    workItem: RF_W043_BROWSER_WORK_ITEM,
    issue: RF_W043_BROWSER_ISSUE,
    issueNumber: RF_W043_BROWSER_ISSUE_NUMBER,
    round: RF_W043_BROWSER_ROUND,
    account: username,
    browser: RF_W043_CHROME_PATH,
    node: process.version,
    originalLocator: [
      'E123：0x0047bca1..0x0047bdcf 先检查 zones.txt bit0；bit0=0 走 location 解析器，名称变化发送消息 0x1a（进入%s地区。），bit0=1 仅七个 ID 白名单直接刷新名称且不播报。',
      'E126：0x00587b70 以严格最近点、严格半径、flag 清除与半开 zone 回退实现 location 解析；现代本地坐标映射为 (local + serverBounds.min) * 20。',
      'E123：Zone 321 为 type=3、runtimeFlags=5，branch=zone-direct-name，changed=true、shouldAnnounce=false、text=null。',
    ],
    requirements: [
      '199/299/399 三国新手村必须由公开 API 建角，初始进入分别命中图本萨/维奥瓦/兰蒂 location 记录并播报一次。',
      '普通 bit0=0 Zone 的旅行到达必须按 W043 状态机正常播报一次，且到达 toast 保留。',
      'Zone 321 旅行必须保留 HUD、主地图、generation 与“已传送至 水牢”到达反馈，但不得把“进入水牢地区。”写入公告区或聊天。',
      '浏览器必须消费 session/travel payload 的 zoneAnnouncementAuthority，并输出可回读的 branch/changed/suppressed/name dataset；离场必须对称清理。',
      '不得凭猜测硬编码 Zone 321 文案；运行时必须调用 W043 纯状态机。',
    ],
    acceptance: [
      '三村公开 API 建角、初始播报、dataset 与聊天各一次全部通过。',
      '299→399 普通旅行播报“进入兰蒂地区。”一次，dataset 为 location-resolver/changed=true/suppressed=false。',
      '399→321 清除旧兰蒂公告，dataset 为 zone-direct-name/changed=true/suppressed=true/name=水牢，聊天不含“进入水牢地区。”，HUD/主图/到达 toast 保留。',
      'session.ready 与 travel.arrived 载荷均携带 47/49 条 authority 且 currentZoneId 与目标世界一致。',
      '离场后六个公告 dataset、文本与可见态全部清理；浏览器/服务端诊断计数均为 0。',
    ],
    contractProof: createBrowserExpectations(),
    steps: {
      seededCharacters: [],
      scenarios: {},
      cleanup: null,
      websocketMessages: [],
    },
    assertions,
    assertionErrors: {},
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
    serverErrors: [],
    screenshots: [],
    residuals: [
      'RF-W043-R01/R02：浏览器 authority 消费、三村/普通旅行播报与 Zone321 抑制已由本脚本见证；动态证据不替代 W043 确定性合同证明。',
      'RF-W043-R03：原版 14 步标题动画仍不在本切片；本脚本只验收文案、状态机分流、到达反馈与清理。',
      'location 解析器随连续移动坐标触发的 live 行为由 W043 纯状态机单测覆盖，本浏览器脚本只驱动入场与相邻旅行。',
    ],
    boundaries: [
      '本脚本只读驱动既有浏览器产物，不修改 game-app.js、W042/W042B、E151-E153、共享索引、版本、数据库或 Git。',
      'Zone 321 的到达反馈由 HUD、主地图和 toast 保留；#zoneAnnouncement 与聊天不得出现“进入水牢地区。”。',
      '浏览器截图与报告不是确定性字节产物；manifest 负责记录 exact-set 与 SHA-256。',
    ],
  };
}

export function buildRfW043BrowserMarkdown(report) {
  const lines = [
    '# RF-W043 地区播报浏览器验收',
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
    '## 断言结果',
    '',
    ...RF_W043_BROWSER_ASSERTION_NAMES.map((name) => {
      const reason = report.assertionErrors?.[name];
      const compactReason = reason?.replace(/\s+/g, ' ').trim();
      return `- ${report.assertions[name] ? 'PASS' : 'FAIL'} \`${name}\`${compactReason ? ` — ${compactReason}` : ''}`;
    }),
    '',
    '## 关键观察',
    '',
    `- 三村初始：${report.steps.scenarios.zone199Initial?.observation?.announcement?.text ?? '-'} / ${report.steps.scenarios.zone299Initial?.observation?.announcement?.text ?? '-'} / ${report.steps.scenarios.zone399Initial?.observation?.announcement?.text ?? '-'}`,
    `- 299→399：${report.steps.scenarios.zone399Travel?.observation?.announcement?.text ?? '-'}；mode=\`${report.steps.scenarios.zone399Travel?.observation?.announcement?.dataset?.mode ?? '-'}\``,
    `- 399→321：文本=\`${report.steps.scenarios.zone321Travel?.observation?.announcement?.text ?? '-'}\`；branch=\`${report.steps.scenarios.zone321Travel?.observation?.announcement?.dataset?.zoneAnnouncementBranch ?? '-'}\`；suppressed=\`${report.steps.scenarios.zone321Travel?.observation?.announcement?.dataset?.zoneAnnouncementSuppressed ?? '-'}\`；toast=${report.steps.scenarios.zone321Travel?.toastSlice?.map((entry) => entry.text).join(' / ') || '-'}`,
    `- WebSocket authority 消息：${report.steps.websocketMessages?.length ?? 0}`,
    '',
    '## 截图',
    '',
    ...(report.screenshots.length > 0
      ? report.screenshots.map((entry) => (
        `- \`${entry.path}\` · ${entry.bytes} B · ${entry.width}×${entry.height} · \`${entry.sha256}\``
      ))
      : ['- （无）']),
    '',
    '## 残余与边界',
    '',
    ...report.residuals.map((entry) => `- ${entry}`),
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w043-zone-announcement-browser.mjs',
    'node scripts/qa-rf-w043-zone-announcement-browser.mjs --write',
    'node scripts/qa-rf-w043-zone-announcement-browser.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW043BrowserArtifacts(
  report,
  screenshotRecords,
  outputDirectory = RF_W043_BROWSER_OUTPUT_DIRECTORY,
) {
  const finalized = {
    ...report,
    finishedAt: report.finishedAt ?? new Date().toISOString(),
    screenshots: screenshotRecords.map((entry) => ({ ...entry })),
  };
  finalized.diagnosticsSummary = classifyDiagnostics(
    finalized.diagnostics,
    finalized.serverErrors,
  );
  const failedAssertions = RF_W043_BROWSER_ASSERTION_NAMES.filter(
    (name) => !finalized.assertions[name],
  );
  finalized.failedAssertions = failedAssertions;
  finalized.summary = {
    assertionsPassed: RF_W043_BROWSER_ASSERTION_NAMES.length - failedAssertions.length,
    assertionsTotal: RF_W043_BROWSER_ASSERTION_NAMES.length,
    screenshots: screenshotRecords.length,
    browserConsoleErrors: finalized.diagnosticsSummary.consoleErrors.length,
    browserPageErrors: finalized.diagnosticsSummary.pageErrors.length,
    requestFailures: finalized.diagnosticsSummary.requestFailures.length,
    failedResponses: finalized.diagnosticsSummary.unexpectedResponses.length,
    serverErrors: finalized.diagnosticsSummary.serverErrors.length,
    websocketMessages: finalized.steps.websocketMessages?.length ?? 0,
  };
  const reportJson = `${JSON.stringify(finalized, null, 2)}\n`;
  const reportMarkdown = buildRfW043BrowserMarkdown(finalized);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson, 'utf8')),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown, 'utf8')),
    ...screenshotRecords.map((entry) => fileRecord(
      entry.path,
      fs.readFileSync(path.join(outputDirectory, entry.path)),
    )),
  ];
  const exactFileSet = [
    MANIFEST_JSON,
    ...files.map((entry) => entry.path),
  ].sort();
  const manifest = {
    schema: RF_W043_BROWSER_MANIFEST_SCHEMA,
    generatedAt: finalized.generatedAt,
    workItem: finalized.workItem,
    issue: finalized.issue,
    status: finalized.status,
    exactFileSet,
    selfExcluded: MANIFEST_JSON,
    files,
    summary: finalized.summary,
    repro: {
      write: 'node scripts/qa-rf-w043-zone-announcement-browser.mjs --write',
      verify: 'node scripts/qa-rf-w043-zone-announcement-browser.mjs --verify',
    },
  };
  return {
    report: finalized,
    reportJson,
    reportMarkdown,
    manifest,
    manifestJson: `${JSON.stringify(manifest, null, 2)}\n`,
  };
}

export function verifyRfW043BrowserArtifacts(
  outputDirectory = RF_W043_BROWSER_OUTPUT_DIRECTORY,
  { requirePassed = true } = {},
) {
  const mismatches = [];
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch {
    return { status: 'failed', mismatches: [{ code: 'output-directory-missing' }] };
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    return {
      status: 'failed',
      mismatches: [{ code: 'output-directory-not-regular' }],
    };
  }
  const actualEntries = fs.readdirSync(outputDirectory).sort();
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return { status: 'failed', mismatches: [{ code: 'manifest-missing' }] };
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return { status: 'failed', mismatches: [{ code: 'manifest-invalid-json' }] };
  }
  if (manifest.schema !== RF_W043_BROWSER_MANIFEST_SCHEMA) {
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
  if (!expectedSet.includes(MANIFEST_JSON)) {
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
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
      } else if (
        dimensions.width !== RF_W043_BROWSER_VIEWPORT.width
        || dimensions.height !== RF_W043_BROWSER_VIEWPORT.height
      ) {
        mismatches.push({ code: 'screenshot-dimensions-mismatch', path: record.path });
      }
      if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
        mismatches.push({ code: 'screenshot-too-small', path: record.path });
      }
    } else if (lineCount(buffer.toString('utf8')) !== record.lines) {
      mismatches.push({ code: 'file-lines-mismatch', path: record.path });
    }
    if (record.path === REPORT_JSON) {
      let report;
      try {
        report = JSON.parse(buffer.toString('utf8'));
      } catch {
        mismatches.push({ code: 'report-invalid-json' });
        continue;
      }
      if (report.schema !== RF_W043_BROWSER_REPORT_SCHEMA) {
        mismatches.push({ code: 'report-schema-mismatch' });
      }
      if (requirePassed && report.status !== 'passed') {
        mismatches.push({ code: 'report-status-not-passed' });
      }
      if (requirePassed && !Object.values(report.assertions ?? {}).every(Boolean)) {
        mismatches.push({ code: 'report-assertions-not-all-passed' });
      }
      if (requirePassed && report.diagnosticsSummary?.clean !== true) {
        mismatches.push({ code: 'report-diagnostics-not-clean' });
      }
      if (JSON.stringify(report.summary) !== JSON.stringify(manifest.summary)) {
        mismatches.push({ code: 'manifest-summary-mismatch' });
      }
      for (const screenshot of report.screenshots ?? []) {
        const entry = (manifest.files ?? []).find(
          (candidate) => candidate.path === screenshot.path,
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
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
  };
}

function prepareOutputDirectory(outputDirectory) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const entry of fs.readdirSync(outputDirectory, { withFileTypes: true })) {
    const known = [REPORT_JSON, REPORT_MARKDOWN, MANIFEST_JSON].includes(entry.name)
      || /^rf-w043-.*\.png$/.test(entry.name);
    if (!known) {
      throw new Error(`输出目录包含未知条目：${entry.name}`);
    }
    if (!entry.isFile()) {
      throw new Error(`输出条目不是普通文件：${entry.name}`);
    }
    fs.rmSync(path.join(outputDirectory, entry.name), { force: true });
  }
}

export async function runRfW043BrowserEvidence(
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
  const writeGuard = inspectRfW043BrowserWriteGuard(guardOptions);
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
  const postImportGuard =
    inspectRfW043BrowserWriteGuard(guardOptions);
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
  const report = createInitialReport();
  const expectations = report.contractProof;
  assertRfW043BrowserContractInvariants({
    schema: 'gayax-rf-w043-zone-announcement-browser-contract-v1',
    workItem: RF_W043_BROWSER_WORK_ITEM,
    issue: RF_W043_BROWSER_ISSUE,
    issueNumber: RF_W043_BROWSER_ISSUE_NUMBER,
    round: RF_W043_BROWSER_ROUND,
    assertionNames: RF_W043_BROWSER_ASSERTION_NAMES,
    starterScenarios: RF_W043_BROWSER_STARTER_SCENARIOS,
  });
  const screenshotRecords = [];
  const serverErrors = [];
  const websocketMessages = [];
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
  let fatalError = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    report.baseUrl = baseUrl;
    const registration = await api(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'W043浏览器验收',
        password,
      },
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const login = await api(baseUrl, '/api/login', {
      method: 'POST',
      body: { username, password },
    });
    assert.equal(login.status, 200, JSON.stringify(login.data));
    const token = login.data.token;
    assert.ok(token);

    for (const starter of RF_W043_BROWSER_STARTERS) {
      const name = characterNames[starter.zoneId];
      const response = await api(baseUrl, '/api/characters', {
        method: 'POST',
        token,
        body: {
          starterVillageId: starter.starterVillageId,
          name,
          color: '#65d6c4',
          raceId: starter.raceId,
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
      report.steps.seededCharacters.push({
        id: String(character.id),
        name: character.name,
        zoneId: String(character.worldId),
        world: starter.worldName,
        originVillageId: character.origin.starterVillage.id,
        x: character.x,
        y: character.y,
      });
    }
    check(report, 'threeStarterVillagesSeededFromPublicApi', () => {
      assert.equal(report.steps.seededCharacters.length, 3);
      for (const starter of RF_W043_BROWSER_STARTERS) {
        const seeded = report.steps.seededCharacters.find(
          (entry) => entry.zoneId === starter.zoneId,
        );
        assert.ok(seeded, `missing seeded ${starter.zoneId}`);
        assert.equal(seeded.name, characterNames[starter.zoneId]);
        assert.equal(seeded.originVillageId, starter.starterVillageId);
        close(seeded.x, starter.spawn.x, 1, `${starter.zoneId} seeded x`);
        close(seeded.y, starter.spawn.y, 1, `${starter.zoneId} seeded y`);
      }
    });

    browser = await chromium.launch({
      executablePath: RF_W043_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: {
        width: RF_W043_BROWSER_VIEWPORT.width,
        height: RF_W043_BROWSER_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W043_BROWSER_VIEWPORT.deviceScaleFactor,
    });
    const page = await context.newPage();
    attachDiagnostics(page, report.diagnostics, websocketMessages);
    await page.addInitScript(() => {
      window.__rfW043ToastHistory = [];
      window.__rfW043AnnouncementHistory = [];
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
        const last = window.__rfW043ToastHistory.at(-1);
        if (last?.text === text && last?.visible === visible) return;
        window.__rfW043ToastHistory.push({
          text,
          visible,
          at: Number(performance.now().toFixed(2)),
        });
      };
      const recordAnnouncement = () => {
        const current = readAnnouncement();
        if (!current) return;
        const last = window.__rfW043AnnouncementHistory.at(-1);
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
        window.__rfW043AnnouncementHistory.push({
          ...current,
          at: Number(performance.now().toFixed(2)),
        });
      };
      document.addEventListener('DOMContentLoaded', () => {
        recordToast();
        recordAnnouncement();
        const observer = new MutationObserver(() => {
          recordToast();
          recordAnnouncement();
        });
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['class', 'data-zone-id', 'data-mode', ...[
            'data-zone-announcement-branch',
            'data-zone-announcement-changed',
            'data-zone-announcement-suppressed',
            'data-zone-announcement-name',
          ]],
        });
      }, { once: true });
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.evaluate(({ key, value }) => {
      localStorage.setItem(key, value);
    }, { key: storageKey, value: token });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });

    const enterCharacter = async (zoneId) => {
      const name = characterNames[zoneId];
      const card = page.locator('#characterList .character-card').filter({
        hasText: name,
      }).first();
      await card.waitFor({ state: 'visible', timeout: 20_000 });
      const characterId = await card.getAttribute('data-character-id');
      assert.ok(characterId);
      await card.locator('.enter-button').click();
      await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
      return characterId;
    };

    const readHistoryAfter = async (toastMark, announcementMark) => {
      const observation = await readObservation(page);
      return {
        observation,
        toastSlice: observation.toast.history.slice(toastMark),
        announcementSlice: observation.announcementHistory.slice(announcementMark),
      };
    };

    const marker = async () => page.evaluate(() => ({
      toast: window.__rfW043ToastHistory?.length ?? 0,
      announcement: window.__rfW043AnnouncementHistory?.length ?? 0,
      websocket: null,
    }));

    report.steps.scenarios = {};
    const scenarioKeys = [
      'zone199Initial',
      'zone299Initial',
      'zone399Initial',
      'zone399Travel',
      'zone321Travel',
    ];
    for (const key of scenarioKeys) {
      report.steps.scenarios[key] = null;
    }

    await enterCharacter('199');
    await waitForWorld(page, '北海之国');
    await page.waitForTimeout(250);
    const state199 = await readObservation(page);
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'rf-w043-zone-199-initial',
    );
    report.steps.scenarios.zone199Initial = {
      observation: state199,
      expected: expectations.starters[0],
    };
    check(report, 'zone199InitialMatchesW043Contract', () => {
      assertAnnouncementContract({
        observation: state199,
        scenario: RF_W043_BROWSER_STARTER_SCENARIOS[0],
        chatOccurrences: countOccurrences(
          state199.chatText,
          RF_W043_BROWSER_STARTER_SCENARIOS[0].announcement,
        ),
        history: state199.announcementHistory,
      });
      close(
        Number(state199.coords.split(',')[0]),
        RF_W043_BROWSER_STARTERS[0].spawn.x,
        2,
        '199 x',
      );
      close(
        Number(state199.coords.split(',')[1]),
        RF_W043_BROWSER_STARTERS[0].spawn.y,
        2,
        '199 y',
      );
    });
    report.steps.scenarios.zone199Initial.observation = state199;
    const cleanupAfter199 = await leaveWorld(page);
    report.steps.cleanupAfter199 = cleanupAfter199;

    await enterCharacter('399');
    await waitForWorld(page, '日出之国');
    await page.waitForTimeout(250);
    const state399Initial = await readObservation(page);
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'rf-w043-zone-399-initial',
    );
    report.steps.scenarios.zone399Initial = {
      observation: state399Initial,
      expected: expectations.starters[2],
    };
    check(report, 'zone399InitialMatchesW043Contract', () => {
      assertAnnouncementContract({
        observation: state399Initial,
        scenario: RF_W043_BROWSER_STARTER_SCENARIOS[2],
        chatOccurrences: countOccurrences(
          state399Initial.chatText,
          RF_W043_BROWSER_STARTER_SCENARIOS[2].announcement,
        ),
        history: state399Initial.announcementHistory,
      });
    });
    await leaveWorld(page);

    await enterCharacter('299');
    await waitForWorld(page, '辽野之国');
    await page.waitForTimeout(250);
    const state299 = await readObservation(page);
    report.steps.scenarios.zone299Initial = {
      observation: state299,
      expected: expectations.starters[1],
    };
    check(report, 'zone299InitialMatchesW043Contract', () => {
      assertAnnouncementContract({
        observation: state299,
        scenario: RF_W043_BROWSER_STARTER_SCENARIOS[1],
        chatOccurrences: countOccurrences(
          state299.chatText,
          RF_W043_BROWSER_STARTER_SCENARIOS[1].announcement,
        ),
        history: state299.announcementHistory,
      });
    });

    const travel399Mark = await marker();
    await travelTo(page, '399');
    await waitForWorld(page, '日出之国');
    await page.waitForTimeout(250);
    const state399Travel = await readHistoryAfter(
      travel399Mark.toast,
      travel399Mark.announcement,
    );
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'rf-w043-zone-399-travel',
    );
    report.steps.scenarios.zone399Travel = {
      observation: state399Travel.observation,
      toastSlice: state399Travel.toastSlice,
      announcementSlice: state399Travel.announcementSlice,
      expected: expectations.ordinary,
    };
    check(report, 'ordinaryTravelToZone399AnnouncesOnce', () => {
      assertAnnouncementContract({
        observation: state399Travel.observation,
        scenario: RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO,
        chatOccurrences: countOccurrences(
          state399Travel.observation.chatText,
          RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO.announcement,
        ),
        history: state399Travel.announcementSlice,
      });
      assert.ok(
        state399Travel.observation.canvas.generation
          > state299.canvas.generation,
        'zone399 generation did not advance',
      );
      assert.ok(
        state399Travel.toastSlice.some(
          (entry) => entry.text === RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO.expectedToast,
        ),
        'missing 399 arrival toast',
      );
    });

    const travel321Mark = await marker();
    await travelTo(page, '321');
    await waitForWorld(page, '水牢');
    await page.waitForTimeout(250);
    const state321 = await readHistoryAfter(
      travel321Mark.toast,
      travel321Mark.announcement,
    );
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'rf-w043-zone-321-suppressed',
    );
    report.steps.scenarios.zone321Travel = {
      observation: state321.observation,
      toastSlice: state321.toastSlice,
      announcementSlice: state321.announcementSlice,
      expected: expectations.zone321,
    };
    check(report, 'zone321ArrivesWithFeedbackPreserved', () => {
      assert.equal(state321.observation.worldName, '水牢');
      assert.equal(state321.observation.zoneMapTitle, '水牢');
      assert.equal(state321.observation.canvas.zoneId, '321');
      assert.ok(
        state321.observation.canvas.generation
          > state399Travel.observation.canvas.generation,
        'zone321 generation did not advance',
      );
      assert.equal(state321.observation.canvas.terrainFallback, 'true');
      assert.ok(
        state321.toastSlice.some(
          (entry) => entry.text === RF_W043_BROWSER_ZONE321_SCENARIO.expectedToast,
        ),
        'missing zone321 arrival toast',
      );
      close(
        Number(state321.observation.coords.split(',')[0]),
        RF_W043_BROWSER_ZONE321_SCENARIO.spawn.x,
        2,
        '321 x',
      );
      close(
        Number(state321.observation.coords.split(',')[1]),
        RF_W043_BROWSER_ZONE321_SCENARIO.spawn.y,
        2,
        '321 y',
      );
    });
    check(report, 'zone321DirectNameSuppressesClassicAnnouncement', () => {
      const failures = [];
      try {
        assertAnnouncementContract({
          observation: state321.observation,
          scenario: RF_W043_BROWSER_ZONE321_SCENARIO,
          chatOccurrences: countOccurrences(
            state321.observation.chatText,
            RF_W043_BROWSER_ZONE321_SCENARIO.suppressedAnnouncement,
          ),
          history: state321.announcementSlice,
        });
      } catch (error) {
        failures.push(error.message);
      }
      if (
        countOccurrences(state321.observation.chatText, '进入兰蒂地区。') !== 0
      ) {
        failures.push('previous 兰蒂 announcement leaked into chat');
      }
      if (failures.length > 0) {
        throw new Error(failures.join('; '));
      }
    });

    const cleanup = await leaveWorld(page);
    report.steps.cleanup = cleanup;
    check(report, 'cleanupClearsAllAnnouncementTelemetry', () => {
      assert.equal(cleanup.announcement.text, '');
      assert.equal(cleanup.announcement.isVisible, false);
      for (const key of RF_W043_BROWSER_ALL_DATASET_KEYS) {
        assert.equal(
          cleanup.announcement.datasetPresence[key],
          false,
          `dataset ${key} survived cleanup`,
        );
      }
    });
    report.steps.websocketMessages = websocketMessages.map((entry) => ({ ...entry }));
    check(report, 'websocketSessionPayloadsCarryZoneAnnouncementAuthority', () => {
      const sessionMessages = websocketMessages.filter(
        (entry) => entry.type === 'session.ready',
      );
      const travelMessages = websocketMessages.filter(
        (entry) => entry.type === 'travel.arrived',
      );
      assert.ok(sessionMessages.length >= 3, `session.ready=${sessionMessages.length}`);
      assert.ok(travelMessages.length >= 2, `travel.arrived=${travelMessages.length}`);
      for (const entry of [...sessionMessages, ...travelMessages]) {
        assert.ok(entry.authority, `${entry.type} missing authority`);
        assert.equal(
          entry.authority.schema,
          'gayax-rf-w043-zone-announcement-authority-v1',
        );
        assert.equal(entry.authority.locationRecordCount, 47);
        assert.equal(entry.authority.zoneRecordCount, 49);
        assert.equal(entry.authority.currentZoneId, entry.worldId);
      }
      const travel399Message = travelMessages.find(
        (entry) => entry.worldId === '399',
      );
      const travel321Message = travelMessages.find(
        (entry) => entry.worldId === '321',
      );
      assert.ok(travel399Message, 'missing 399 travel.arrived');
      assert.ok(travel321Message, 'missing 321 travel.arrived');
      assert.equal(travel399Message.authority.currentZoneId, '399');
      assert.equal(travel321Message.authority.currentZoneId, '321');
    });
  } catch (error) {
    fatalError = error;
    report.error = error?.stack || error?.message || String(error);
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    report.serverErrors = [...serverErrors];
    report.steps.websocketMessages = websocketMessages.map((entry) => ({ ...entry }));
    report.diagnosticsSummary = classifyDiagnostics(
      report.diagnostics,
      serverErrors,
    );
    check(report, 'browserNetworkAndServerDiagnosticsClean', () => {
      assert.equal(report.diagnosticsSummary.clean, true);
      assert.deepEqual(report.diagnosticsSummary.consoleErrors, []);
      assert.deepEqual(report.diagnosticsSummary.pageErrors, []);
      assert.deepEqual(report.diagnosticsSummary.requestFailures, []);
      assert.deepEqual(report.diagnosticsSummary.unexpectedResponses, []);
      assert.deepEqual(report.diagnosticsSummary.serverErrors, []);
    });
    report.finishedAt = new Date().toISOString();
    report.status = !report.error
      && RF_W043_BROWSER_ASSERTION_NAMES.every((name) => report.assertions[name])
      ? 'passed'
      : 'failed';
    const artifacts = buildRfW043BrowserArtifacts(
      report,
      screenshotRecords,
      outputDirectory,
    );
    fs.writeFileSync(path.join(outputDirectory, REPORT_JSON), artifacts.reportJson);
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
  if (fatalError) throw fatalError;
  if (report.status !== 'passed') {
    const failed = RF_W043_BROWSER_ASSERTION_NAMES.filter(
      (name) => !report.assertions[name],
    );
    throw new Error(
      `RF-W043 browser assertions failed: ${failed.join(', ')}`,
    );
  }
  return report;
}

export function parseRfW043BrowserArgs(argv) {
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
    '用法：node scripts/qa-rf-w043-zone-announcement-browser.mjs [--write|--verify|--help]',
    '',
    '  --write   先检查 12 源 source drift 与 RF-W044 supersession；任一命中即 fail-closed，不删除旧见证',
    '  --verify  只读回读不可变历史 fixture 中 10/10 断言、4 张 1440×900 PNG 与零诊断见证（默认）',
    '  --help    显示帮助',
    '',
  ].join('\n');
}

function historicalVerifyText(result) {
  const { fixture, witness } = result;
  return [
    '[qa-rf-w043-zone-announcement-browser] historical-witness-readback-match',
    'source=immutable-historical-fixture',
    `fixture=${fixture.fixtureIdentifier}`,
    `fixture.files=${fixture.exactFileSet.length}`,
    `status=${witness.report.status}`,
    `assertions=${witness.assertionsPassed}/${witness.assertionsTotal}`,
    `screenshots=${witness.screenshotCount}`,
    'diagnostics=0/0/0/0/0',
    'zone399->321,suppressedAnnouncement=进入水牢地区。',
    `manifest.sha256=${witness.manifestPin.sha256}`,
    '',
  ].join('\n');
}

export async function runRfW043BrowserCli(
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
    options = parseRfW043BrowserArgs(argv);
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
    const historical = verifyRfW043HistoricalBrowserWitness({
      repoRoot: rootDirectory,
      sourceFixtureRoot,
    });
    if (historical.status !== 'verified') {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[qa-rf-w043-zone-announcement-browser] historical-verify-failed',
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
  const preGuard = inspectRfW043BrowserWriteGuard(guardOptions);
  if (!preGuard.allowed) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w043-zone-announcement-browser] write-blocked',
        `blockingCodes=${preGuard.blockingCodes.join(',')}`,
        'outputDeletionPerformed=false',
        JSON.stringify(preGuard.blockingReasons, null, 2),
        '',
      ].join('\n'),
    };
  }
  try {
    const report = await runRfW043BrowserEvidence(
      outputDirectory,
      guardOptions,
    );
    const mismatches = verifyRfW043BrowserArtifacts(outputDirectory);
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
        '[qa-rf-w043-zone-announcement-browser] written',
        'sourceObservation=guarded-current-runtime',
        'sourceDrift=verified',
        'rfW044Supersession=clear',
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
          ? '[qa-rf-w043-zone-announcement-browser] write-blocked'
          : '[qa-rf-w043-zone-announcement-browser] write-failed',
        ...(guardBlocked ? ['outputDeletionPerformed=false'] : []),
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = await runRfW043BrowserCli();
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
