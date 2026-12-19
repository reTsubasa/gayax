#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W044_BROWSER_EVENT_NAMES,
  RF_W044_RESIDUAL_SPECS,
  RF_W044_ROUND,
  RF_W044_SCHEDULER_CONTRACT,
  RF_W044_TITLE_DELAY_ARGUMENTS,
  RF_W044_TITLE_STEPS,
  RF_W044_TITLE_STYLE,
  RF_W044_TITLE_Y_VALUES,
  RF_W044_WORK_ITEM,
} from '../public/rf-w044-classic-title-animation.js';

export const RF_W044_BROWSER_SCHEMA =
  'gayax-rf-w044-classic-title-animation-browser-v1';
export const RF_W044_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w044-classic-title-animation-browser-manifest-v1';
export const RF_W044_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W044_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W044_BROWSER_OUTPUT_DIRECTORY = path.join(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  'output',
  'rf-w044-classic-title-animation-browser',
);
export const RF_W044_BROWSER_ASSERTION_NAMES = Object.freeze([
  'publicApiSeedsTwoStarterVillages',
  'warmup299And399CompleteCleanly',
  'warmup299FourteenStepDomMatchesContract',
  'computedStyleMatchesAnchoredOverlayMapping',
  'twentyMsQueueTimingMatchesReadinessWindow',
  'reentered299Step4ScreenshotShowsY100',
  'travel299To399CancelsActiveRunAsSessionTransition',
  'reentered399Step4ScreenshotShowsY100',
  'travel399To321CancelsAsZoneSuppressed',
  'zone321KeepsHudMapWithoutWaterTitleOrAnnouncement',
  'lobbyLeaveCleansTitleDomAndEmitsNoLateSteps',
  'screenshotManifestExactSetAndHashes',
  'browserNetworkServerDiagnosticsClean',
  'boundedClaimsAndResidualsPreserved',
]);

const PLAYWRIGHT_MODULE_URL =
  'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const defaultOutputDirectory = RF_W044_BROWSER_OUTPUT_DIRECTORY;
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const username = 'w044_browser_player';
const password = 'W044-Browser-2026!';
const storageKey = 'gayax-web-session-v1';
const screenshotNames = Object.freeze([
  'w044-zone-299-step4',
  'w044-zone-399-reentry-step4',
  'w044-zone-321-suppressed',
]);
const characters = Object.freeze([
  Object.freeze({
    zoneId: '299',
    placeName: '维奥瓦',
    worldName: '辽野之国',
    raceId: 2,
    starterVillageId: 'esfargo-维奥瓦',
    spawn: Object.freeze({ x: 18612, y: 8133 }),
    name: 'W044维奥瓦',
  }),
  Object.freeze({
    zoneId: '399',
    placeName: '兰蒂',
    worldName: '日出之国',
    raceId: 3,
    starterVillageId: 'elrunie-兰蒂',
    spawn: Object.freeze({ x: 3830, y: 1375 }),
    name: 'W044兰蒂',
  }),
]);
const waterPrison = Object.freeze({
  zoneId: '321',
  placeName: '水牢',
  spawn: Object.freeze({ x: 4612, y: 1814 }),
});
const sourcePaths = Object.freeze([
  'Gayax逆向知识库/06-分析轮次/2026-12-18-74-RR-06-RR-07-E123-地区公告与2D地图UI静态复核.md',
  'Gayax逆向知识库/06-分析轮次/2026-12-18-60-RR-06-U08-U09-E110-zone-reconnect-ring-tinfo-ui-contract.md',
  'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RF-W044-原版14步地区标题动画调度合同与最小实现.md',
  'gayax-web/public/rf-w044-classic-title-animation.js',
  'gayax-web/public/game-app.js',
  'gayax-web/public/index.html',
  'gayax-web/public/game.css',
  'gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs',
  'gayax-web/scripts/qa-rf-w044-classic-title-animation-browser.mjs',
  'gayax-web/package.json',
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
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

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function readSourceInputs() {
  return sourcePaths.map((relativePath) => {
    const buffer = fs.readFileSync(path.join(repoRoot, relativePath));
    return {
      path: normalizeRelative(relativePath),
      bytes: buffer.length,
      lines: lineCount(buffer.toString('utf8')),
      sha256: sha256(buffer),
    };
  }).sort((left, right) => (
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0
  ));
}

function packageVersion() {
  return JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'),
  ).version;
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
      try {
        const raw = Buffer.isBuffer(event.payload)
          ? event.payload.toString('utf8')
          : String(event.payload ?? '');
        const message = JSON.parse(raw);
        if (message.v !== 1) return;
        if (
          message.type !== 'session.ready'
          && message.type !== 'travel.arrived'
        ) {
          return;
        }
        const payload = message.payload ?? {};
        websocketMessages.push({
          sequence: websocketMessages.length,
          type: message.type,
          worldId: payload.world?.id != null
            ? String(payload.world.id)
            : null,
          worldName: payload.world?.name ?? null,
          hasZoneAnnouncementAuthority: Boolean(
            payload.zoneAnnouncementAuthority,
          ),
        });
      } catch {}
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
  await page.locator('#gameLoading').waitFor({
    state: 'hidden',
    timeout: 90_000,
  });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return assets.environment?.loading === 0
      && assets.render?.loading === 0
      && assets.render?.real > 0
      && assets.render?.fallback === 0;
  }, undefined, { timeout: 90_000 });
}

async function enterCharacter(page, item) {
  const card = page.locator('#characterList .character-card').filter({
    hasText: item.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
}

async function leaveWorld(page) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.locator('#gameView').waitFor({
    state: 'hidden',
    timeout: 30_000,
  });
}

async function travelTo(page, zoneId) {
  await page.locator('#zoneMapOpenButton').click();
  await page.locator('#utilityDrawer').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
  const direct = page.locator(
    `.travel-destination button[data-travel-world="${zoneId}"]`,
  ).first();
  await direct.waitFor({ state: 'visible', timeout: 10_000 });
  await direct.click();
  await page.locator('#utilityDrawer').waitFor({
    state: 'hidden',
    timeout: 15_000,
  });
}

async function resetEventCapture(page) {
  await page.evaluate(() => {
    if (Array.isArray(window.__rfW044BrowserEvents)) {
      window.__rfW044BrowserEvents.length = 0;
    }
  });
}

async function readEvents(page) {
  return page.evaluate(() => (
    window.__rfW044BrowserEvents ?? []
  ));
}

async function waitForNamedEvent(page, type, name, minimum = 1) {
  await page.waitForFunction(({ eventType, expectedName, count }) => (
    (window.__rfW044BrowserEvents ?? []).filter((entry) => (
      entry.type === eventType
      && entry.detail?.name === expectedName
    )).length >= count
  ), {
    eventType: type,
    expectedName: name,
    count: minimum,
  }, { timeout: 30_000 });
}

async function waitForStep(page, name, step) {
  await page.waitForFunction(({ eventType, expectedName, expectedStep }) => (
    (window.__rfW044BrowserEvents ?? []).some((entry) => (
      entry.type === eventType
      && entry.detail?.name === expectedName
      && entry.detail?.step === expectedStep
    ))
  ), {
    eventType: RF_W044_BROWSER_EVENT_NAMES.step,
    expectedName: name,
    expectedStep: step,
  }, { timeout: 30_000 });
}

async function waitForTitleClean(page) {
  await page.waitForFunction(() => {
    const root = document.querySelector('#classicZoneTitle');
    const text = document.querySelector('#classicZoneTitleText');
    if (!root || !text) return false;
    const classicDatasetKeys = Object.keys(root.dataset).filter(
      (key) => key.startsWith('classicTitle'),
    );
    return root.hidden
      && !root.classList.contains('is-visible')
      && text.textContent === ''
      && classicDatasetKeys.length === 0
      && root.style.getPropertyValue('--classic-title-x') === ''
      && root.style.getPropertyValue('--classic-title-y') === ''
      && root.style.getPropertyValue('--classic-title-third-argument') === '';
  }, undefined, { timeout: 10_000 });
}

async function readTitleState(page) {
  return page.evaluate(() => {
    const root = document.querySelector('#classicZoneTitle');
    const text = document.querySelector('#classicZoneTitleText');
    const rootStyle = getComputedStyle(root);
    const textStyle = getComputedStyle(text);
    const rootRect = root.getBoundingClientRect();
    const textRect = text.getBoundingClientRect();
    return {
      hidden: root.hidden,
      visible: root.classList.contains('is-visible'),
      text: text.textContent,
      dataset: { ...root.dataset },
      inline: {
        x: root.style.getPropertyValue('--classic-title-x'),
        y: root.style.getPropertyValue('--classic-title-y'),
        third: root.style.getPropertyValue('--classic-title-third-argument'),
      },
      computed: {
        root: {
          display: rootStyle.display,
          overflow: rootStyle.overflow,
          position: rootStyle.position,
          zIndex: rootStyle.zIndex,
          pointerEvents: rootStyle.pointerEvents,
          width: rootStyle.width,
          height: rootStyle.height,
        },
        text: {
          fontFamily: textStyle.fontFamily,
          fontWeight: textStyle.fontWeight,
          fontSize: textStyle.fontSize,
          lineHeight: textStyle.lineHeight,
          color: textStyle.color,
          left: textStyle.left,
          bottom: textStyle.bottom,
          position: textStyle.position,
          whiteSpace: textStyle.whiteSpace,
        },
        rootRect: {
          left: rootRect.left,
          top: rootRect.top,
          right: rootRect.right,
          bottom: rootRect.bottom,
          width: rootRect.width,
          height: rootRect.height,
        },
        textRect: {
          left: textRect.left,
          top: textRect.top,
          right: textRect.right,
          bottom: textRect.bottom,
          width: textRect.width,
          height: textRect.height,
        },
      },
    };
  });
}

async function captureScreenshot(page, outputDirectory, screenshots, name) {
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath });
  const dimensions = pngDimensions(buffer);
  assert.deepEqual(dimensions, {
    width: RF_W044_BROWSER_VIEWPORT.width,
    height: RF_W044_BROWSER_VIEWPORT.height,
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

function assertClose(actual, expected, tolerance, label) {
  assert.ok(
    Number.isFinite(actual)
      && Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} != ${expected} (±${tolerance})`,
  );
}

function compactStepEvent(entry) {
  return {
    at: entry.at,
    runId: entry.detail.runId,
    name: entry.detail.name,
    step: entry.detail.step,
    x: entry.detail.x,
    y: entry.detail.y,
    thirdArgument: entry.detail.thirdArgument,
    delayArgument: entry.detail.delayArgument,
    registeredAt: entry.detail.registeredAt,
    dueAt: entry.detail.dueAt,
    dataset: entry.detail.dom.dataset,
    dom: {
      hidden: entry.detail.dom.hidden,
      visible: entry.detail.dom.visible,
      text: entry.detail.dom.text,
      x: entry.detail.dom.x,
      y: entry.detail.dom.y,
    },
    computed: entry.computed,
    live: entry.live,
  };
}

function validateFullRun(events, expectedName, label) {
  const plays = events.filter((entry) => (
    entry.type === RF_W044_BROWSER_EVENT_NAMES.play
    && entry.detail.name === expectedName
  ));
  assert.equal(plays.length, 1, `${label} play count`);
  const play = plays[0];
  const runId = play.detail.runId;
  assert.equal(play.detail.pending, 14, `${label} armed pending`);
  assert.equal(play.detail.totalSteps, 14, `${label} armed total steps`);
  assert.equal(play.detail.dom.hidden, true, `${label} armed hidden`);
  assert.equal(
    play.detail.dom.dataset.classicTitleState,
    'armed',
    `${label} armed dataset`,
  );
  const steps = events.filter((entry) => (
    entry.type === RF_W044_BROWSER_EVENT_NAMES.step
    && entry.detail.runId === runId
  ));
  const completions = events.filter((entry) => (
    entry.type === RF_W044_BROWSER_EVENT_NAMES.complete
    && entry.detail.runId === runId
  ));
  const cancels = events.filter((entry) => (
    entry.type === RF_W044_BROWSER_EVENT_NAMES.cancel
    && entry.detail.runId === runId
  ));
  assert.equal(steps.length, 14, `${label} completed step count`);
  assert.equal(completions.length, 1, `${label} complete count`);
  assert.equal(cancels.length, 0, `${label} unexpected cancel`);
  assert.equal(
    completions[0].detail.totalSteps,
    14,
    `${label} complete total`,
  );
  assert.equal(
    completions[0].detail.dom.hidden,
    true,
    `${label} complete dom hidden`,
  );
  assert.equal(
    completions[0].detail.dom.text,
    '',
    `${label} complete dom text cleared`,
  );

  steps.forEach((entry, index) => {
    assert.equal(entry.detail.step, index + 1, `${label} step order`);
    assert.equal(entry.detail.x, 0x80, `${label} step ${index + 1} x`);
    assert.equal(
      entry.detail.y,
      RF_W044_TITLE_Y_VALUES[index],
      `${label} step ${index + 1} y`,
    );
    assert.equal(
      entry.detail.thirdArgument,
      0x49,
      `${label} step ${index + 1} third`,
    );
    assert.equal(
      entry.detail.delayArgument,
      RF_W044_TITLE_DELAY_ARGUMENTS[index],
      `${label} step ${index + 1} delay`,
    );
    assertClose(
      entry.detail.dueAt - entry.detail.registeredAt,
      RF_W044_TITLE_DELAY_ARGUMENTS[index],
      0.001,
      `${label} step ${index + 1} due`,
    );
    assert.equal(entry.detail.dom.hidden, false);
    assert.equal(entry.detail.dom.visible, true);
    assert.equal(entry.detail.dom.text, expectedName);
    assert.equal(entry.detail.dom.x, '128px');
    assert.equal(entry.detail.dom.y, `${entry.detail.y}px`);
    assert.equal(entry.detail.dom.dataset.classicTitleState, 'running');
    assert.equal(entry.detail.dom.dataset.classicTitleRunId, String(runId));
    assert.equal(entry.detail.dom.dataset.classicTitleName, expectedName);
    assert.equal(
      entry.detail.dom.dataset.classicTitleStep,
      String(index + 1),
    );
    assert.equal(entry.detail.dom.dataset.classicTitleX, '128');
    assert.equal(
      entry.detail.dom.dataset.classicTitleY,
      String(entry.detail.y),
    );
    assert.equal(entry.detail.dom.dataset.classicTitleThirdArgument, '73');
    assert.equal(
      entry.detail.dom.dataset.classicTitleDelayArgument,
      String(entry.detail.delayArgument),
    );
    assert.equal(
      entry.computed?.root?.overflow,
      'hidden',
      `${label} root overflow`,
    );
    assert.equal(
      entry.computed?.root?.position,
      'absolute',
      `${label} root position`,
    );
    assert.equal(
      entry.computed?.root?.zIndex,
      '17',
      `${label} root z-index`,
    );
    assert.equal(
      entry.computed?.root?.pointerEvents,
      'none',
      `${label} root pointer events`,
    );
    assert.equal(
      entry.computed?.root?.height,
      '100px',
      `${label} root height`,
    );
    assert.match(
      entry.computed?.text?.fontFamily ?? '',
      /Arial/,
      `${label} Arial font`,
    );
    assert.equal(
      entry.computed?.text?.fontWeight,
      '700',
      `${label} font weight`,
    );
    assert.equal(
      entry.computed?.text?.fontSize,
      '20px',
      `${label} font size`,
    );
    assert.equal(
      entry.computed?.text?.lineHeight,
      '20px',
      `${label} line height`,
    );
    assert.equal(
      entry.computed?.text?.color,
      'rgb(0, 200, 0)',
      `${label} color`,
    );
    assert.equal(
      entry.computed?.text?.left,
      '128px',
      `${label} left`,
    );
    assert.equal(
      entry.computed?.text?.whiteSpace,
      'nowrap',
      `${label} nowrap`,
    );
    assert.ok(
      entry.computed?.rootRect?.width >= 1000,
      `${label} root width`,
    );
    assertClose(
      entry.computed?.rootRect?.height,
      100,
      0.01,
      `${label} root rect height`,
    );
    assertClose(
      entry.computed?.textRect?.left,
      entry.computed.rootRect.left + 128,
      0.1,
      `${label} text rect left`,
    );
    if (index > 0) {
      assert.ok(entry.at >= steps[index - 1].at);
    }
  });

  assert.equal(steps[3].detail.y, 100);
  assert.equal(steps[3].computed.text.bottom, '0px');
  assert.equal(steps[13].detail.y, 0);
  assert.equal(steps[13].computed.text.bottom, '100px');
  assert.ok(
    steps[3].computed.textRect.bottom
      <= steps[3].computed.rootRect.bottom + 0.1,
    `${label} step4 text fully inside root band`,
  );
  assert.ok(
    steps[13].computed.textRect.bottom
      <= steps[13].computed.rootRect.top + 0.1,
    `${label} step14 text clipped above root band`,
  );

  const registeredAt = steps[0].detail.registeredAt;
  const offsets = steps.map((entry) => entry.at - registeredAt);
  assert.ok(
    offsets[0] >= 20 && offsets[0] <= 1000,
    `${label} first step offset ${offsets[0]}`,
  );
  assert.ok(
    offsets[3] >= 100 && offsets[3] <= 1600,
    `${label} step4 offset ${offsets[3]}`,
  );
  assert.ok(
    offsets[4] >= 3500 && offsets[4] <= 5000,
    `${label} step5 offset ${offsets[4]}`,
  );
  assert.ok(
    offsets[13] >= 4500 && offsets[13] <= 6000,
    `${label} last step offset ${offsets[13]}`,
  );
  const visibleSpan = steps[13].at - steps[0].at;
  assert.ok(
    visibleSpan >= 4200 && visibleSpan <= 5600,
    `${label} visible span ${visibleSpan}`,
  );
  assert.ok(
    visibleSpan < 10_000 && visibleSpan !== 46_500,
    `${label} must not use serial wait sum`,
  );

  return {
    name: expectedName,
    runId,
    playAt: play.at,
    registeredAt,
    firstStepOffsetMs: Number(offsets[0].toFixed(3)),
    step4OffsetMs: Number(offsets[3].toFixed(3)),
    step5OffsetMs: Number(offsets[4].toFixed(3)),
    lastStepOffsetMs: Number(offsets[13].toFixed(3)),
    visibleSpanMs: Number(visibleSpan.toFixed(3)),
    steps: steps.map(compactStepEvent),
    completion: {
      at: completions[0].at,
      runId,
      name: expectedName,
      totalSteps: completions[0].detail.totalSteps,
      dom: completions[0].detail.dom,
    },
  };
}

function createInitialReport() {
  const assertions = Object.fromEntries(
    RF_W044_BROWSER_ASSERTION_NAMES.map((name) => [name, false]),
  );
  return {
    schema: RF_W044_BROWSER_SCHEMA,
    generatedAt: '2026-12-19T00:00:00.000Z',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    version: packageVersion(),
    workItem: RF_W044_WORK_ITEM,
    round: RF_W044_ROUND,
    account: username,
    browser: RF_W044_CHROME_PATH,
    node: process.version,
    command: 'node gayax-web/scripts/qa-rf-w044-classic-title-animation-browser.mjs --write',
    originalLocator: [
      'E123：0x0047bd2e -> 0x00555fc0 在地区名称变化后创建标题；0x00555feb -> 0x004f3490(name,0x14,0xff00c800)，Arial/700。',
      'E123：14 次 0x004fa150(0x80,y,0x49,delay,0,0)，y=[10,50,70,100,90,80,70,60,50,40,30,20,10,0]，delay=[100,200,300,400,4100..5000]。',
      'E110：GetTickCount()+delay 写入高优先队列 +0x14；due <= now+0x14（20ms）弹出；同步注册而非串行等待。',
      'E110/W043：bit0=1（含 Zone 321）无标题动画与地区公告；bit0=0 按解析地区名称创建标题。',
    ],
    requirements: [
      '真实浏览器必须使用公开 API 建角，并从 lobby 进入 299/399 两个新手村。',
      '真实 DOM/CSS 必须按原版 14 步 x/y/third/delay 更新；标题名称来自当前地区解析。',
      '20ms 就绪队列应以首个约 80ms、末步约 4980ms 的调度包络运行，而不是 46.5s 串行和。',
      '299→399 旅行必须在旧运行活动时以 session-transition 清理并启动兰蒂；未证实的像素/节拍边界继续登记。',
      '399→321 旅行必须在旧运行活动时以 zone-suppressed 清理，不产生“水牢”标题或播报，HUD/主图保留。',
      '离场必须清空 DOM、dataset、样式与计时器，诊断计数为 0，并输出含 PNG SHA 的 self-excluded manifest。',
    ],
    acceptance: [
      '两个角色由公开 API 建角，warm-up 299/399 均完成 14/14。',
      '299 warm-up 的 14 步 DOM 与 computedStyle 全部匹配锚定合同，时序落在 20ms 队列包络内。',
      '重入 299 的 step4（y=100）与重入 399 的 step4（y=100）各输出一张 1440×900 PNG。',
      '299→399 取消原 run 并启动新 run；399→321 取消原 run，水牢零 play/step，公告抑制且 HUD/主图/到达 toast 保留。',
      '离场后标题 DOM 清空且无迟到事件；3 张 PNG、报告、manifest exact-set 与 SHA 全部回读。',
    ],
    contract: {
      style: RF_W044_TITLE_STYLE,
      scheduler: RF_W044_SCHEDULER_CONTRACT,
      expectedY: RF_W044_TITLE_Y_VALUES,
      expectedDelay: RF_W044_TITLE_DELAY_ARGUMENTS,
      stepCount: RF_W044_TITLE_STEPS.length,
      screenshotNames,
    },
    steps: {
      seededCharacters: [],
      warmup299: null,
      warmup399: null,
      reentry299To399: null,
      reentry399To321: null,
      cleanup: null,
      websocketMessages: [],
    },
    assertions,
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
    serverErrors: [],
    screenshots: [],
    residuals: RF_W044_RESIDUAL_SPECS.map((entry) => ({
      id: entry.id,
      status: entry.status,
      boundary: entry.boundary,
      remainsOpen: entry.status !== 'closed',
    })),
    boundaries: [
      '静态二进制合同 + 真实浏览器 DOM/CSS 夹具不等于原版运行态像素/字体光栅/音频见证；RF-W044-R02/R04/R05 保持开放。',
      '20ms pump 含边界就绪与原版调度公式一致，但浏览器 timer jitter 不等于原版应用事件循环的精确节拍。',
      '本切片不修改 W043 历史 fixture/输出，不修改共享台账、版本或 Git。',
    ],
  };
}

function mark(report, name) {
  assert.ok(
    RF_W044_BROWSER_ASSERTION_NAMES.includes(name),
    `unknown assertion ${name}`,
  );
  report.assertions[name] = true;
}

function reportSummary(report) {
  const values = Object.values(report.assertions);
  return {
    status: report.status,
    assertionsPassed: values.filter(Boolean).length,
    assertionsTotal: values.length,
    warmupFullRuns: [
      report.steps.warmup299,
      report.steps.warmup399,
    ].filter(Boolean).length,
    fullStepCount: report.steps.warmup299?.steps?.length ?? 0,
    visibleSpanMs: report.steps.warmup299?.visibleSpanMs ?? null,
    screenshotCount: report.screenshots.length,
    screenshotNames: report.screenshots.map((entry) => entry.name),
    diagnosticsClean: Boolean(report.diagnostics?.clean),
    residualIds: report.residuals.map((entry) => entry.id),
  };
}

export function buildRfW044BrowserMarkdown(report) {
  const lines = [
    '# RF-W044 14 步地区标题动画真实浏览器验收',
    '',
    `- Work item：\`${report.workItem}\`；Round：\`${report.round}\`；版本：\`${report.version}\`；状态：\`${report.status}\`。`,
    `- 断言：\`${report.summary.assertionsPassed}/${report.summary.assertionsTotal}\`；截图：\`${report.summary.screenshotCount}\`；诊断 clean：\`${report.summary.diagnosticsClean}\`。`,
    '',
    '## 原版锚点',
    '',
    ...report.originalLocator.map((entry) => `- ${entry}`),
    '',
    '## 真实 DOM / CSS / 时序',
    '',
    ...(report.steps.warmup299
      ? [
        `- 299 完整运行：runId=\`${report.steps.warmup299.runId}\`，14 步；首步偏移 \`${report.steps.warmup299.firstStepOffsetMs}ms\`，step4=\`${report.steps.warmup299.step4OffsetMs}ms\`，step5=\`${report.steps.warmup299.step5OffsetMs}ms\`，末步=\`${report.steps.warmup299.lastStepOffsetMs}ms\`，步跨度 \`${report.steps.warmup299.visibleSpanMs}ms\`。`,
        '- 样式：`Arial`、700、20px/20px、`rgb(0, 200, 0)`、left 128px；root 高 100px、overflow hidden、z-index 17、pointer-events none；step4 y=100 完整可见，step14 y=0 裁剪在带外。',
      ]
      : ['- 299 warm-up 未完成。']),
    ...(report.steps.warmup399
      ? [`- 399 warm-up：runId=\`${report.steps.warmup399.runId}\`，14/14 完成。`]
      : ['- 399 warm-up 未完成。']),
    '',
    '## 旅行与抑制',
    '',
    ...(report.steps.reentry299To399
      ? [
        `- 299→399：旧 runId=\`${report.steps.reentry299To399.oldRunId}\` 以 \`${report.steps.reentry299To399.cancelReason}\` 取消；新兰蒂 runId=\`${report.steps.reentry299To399.newRunId}\` 启动并在 step4 截图。`,
        `- 新 run cancel event DOM：hidden=\`${report.steps.reentry299To399.cancelDom.hidden}\`，text=\`${report.steps.reentry299To399.cancelDom.text}\`。`,
      ]
      : ['- 299→399 未完成。']),
    ...(report.steps.reentry399To321
      ? [
        `- 399→321：旧 runId=\`${report.steps.reentry399To321.oldRunId}\` 以 \`${report.steps.reentry399To321.cancelReason}\` 取消；水牢 play/step 数=\`${report.steps.reentry399To321.waterTitleEventCount}\`。`,
        `- 水牢 HUD=\`${report.steps.reentry399To321.state.hudWorldName}\`、主图 zoneId=\`${report.steps.reentry399To321.state.mapZoneId}\`、live suppressed=\`${report.steps.reentry399To321.state.liveAnnouncement.suppressed}\`、live text=\`${report.steps.reentry399To321.state.liveAnnouncement.text}\`，到达 toast 保留。`,
      ]
      : ['- 399→321 未完成。']),
    '',
    '## 截图与清理',
    '',
    ...report.screenshots.map((entry) => (
      `- \`${entry.path}\`：${entry.width}×${entry.height}，${entry.bytes} B，\`${entry.sha256}\`。`
    )),
    ...(report.steps.cleanup
      ? [
        `- 离场 DOM：hidden=\`${report.steps.cleanup.state.hidden}\`，text=\`${report.steps.cleanup.state.text}\`，datasetKeys=\`${report.steps.cleanup.state.classicDatasetKeys.length}\`；等待后迟到事件增量=\`${report.steps.cleanup.lateEventDelta}\`。`,
      ]
      : ['- 离场清理未完成。']),
    '',
    '## 诊断与残余',
    '',
    `- console/page/request/unexpected/server = \`${report.diagnostics.consoleErrors.length}/${report.diagnostics.pageErrors.length}/${report.diagnostics.requestFailures.length}/${report.diagnostics.unexpectedResponses.length}/${report.diagnostics.serverErrors.length}\`。`,
    ...report.residuals.map((entry) => (
      `- \`${entry.id}\`（${entry.status}，\`${entry.boundary}\`）`
    )),
    '',
    '## 边界',
    '',
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复验',
    '',
    '```powershell',
    'node gayax-web/scripts/qa-rf-w044-classic-title-animation-browser.mjs --write',
    'node gayax-web/scripts/qa-rf-w044-classic-title-animation-browser.mjs --verify',
    '```',
    '',
  ];
  return lines.join('\n');
}

export function buildRfW044BrowserArtifacts(
  report,
  screenshotRecords,
  outputDirectory,
) {
  const screenshotMap = new Map(
    screenshotRecords.map((entry) => [entry.path, entry]),
  );
  const exactFileSet = [
    MANIFEST_JSON,
    REPORT_JSON,
    REPORT_MARKDOWN,
    ...screenshotNames.map((name) => `${name}.png`),
  ].sort();
  const contentFiles = exactFileSet.filter(
    (name) => name !== MANIFEST_JSON,
  );
  const reportMarkdown = buildRfW044BrowserMarkdown(report);
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson, 'utf8')),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown, 'utf8')),
  ];
  for (const name of screenshotNames) {
    const pathName = `${name}.png`;
    const screenshot = screenshotMap.get(pathName);
    assert.ok(screenshot, `missing screenshot ${pathName}`);
    const buffer = fs.readFileSync(path.join(outputDirectory, pathName));
    assert.deepEqual(pngDimensions(buffer), {
      width: screenshot.width,
      height: screenshot.height,
    });
    assert.equal(buffer.length, screenshot.bytes);
    assert.equal(sha256(buffer), screenshot.sha256);
    files.push(fileRecord(pathName, buffer));
  }
  files.sort((left, right) => (
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0
  ));
  const manifest = {
    schema: RF_W044_BROWSER_MANIFEST_SCHEMA,
    generatedAt: report.generatedAt,
    version: report.version,
    workItem: report.workItem,
    round: report.round,
    command: report.command,
    browser: report.browser,
    node: report.node,
    exactFileSet,
    contentFiles,
    selfExcluded: MANIFEST_JSON,
    assertions: { ...report.assertions },
    screenshots: [...screenshotRecords],
    diagnostics: report.diagnostics,
    sourceInputs: readSourceInputs(),
    residualIds: report.residuals.map((entry) => entry.id),
    summary: report.summary,
    files,
  };
  return {
    manifest,
    manifestJson: `${JSON.stringify(manifest, null, 2)}\n`,
    report,
    reportJson,
    reportMarkdown,
  };
}

export function verifyRfW044BrowserArtifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  const push = (code, details = {}) => mismatches.push({ code, ...details });
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch (error) {
    push('output-directory-missing', {
      path: normalizeRelative(outputDirectory),
      error: error?.code ?? null,
    });
    return { status: 'failed', mismatches };
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    push('output-directory-invalid', {
      path: normalizeRelative(outputDirectory),
    });
    return { status: 'failed', mismatches };
  }
  const entries = fs.readdirSync(outputDirectory).sort();
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    push('manifest-missing');
    return { status: 'failed', mismatches };
  }
  let manifest;
  let manifestText;
  try {
    manifestText = fs.readFileSync(manifestPath, 'utf8');
    manifest = JSON.parse(manifestText);
  } catch {
    push('manifest-invalid-json');
    return { status: 'failed', mismatches };
  }
  if (manifest.schema !== RF_W044_BROWSER_MANIFEST_SCHEMA) {
    push('manifest-schema-mismatch');
  }
  if (manifest.selfExcluded !== MANIFEST_JSON) {
    push('manifest-self-exclusion-mismatch');
  }
  if ((manifest.files ?? []).some((entry) => entry.path === MANIFEST_JSON)) {
    push('manifest-files-include-self');
  }
  if (manifestText.includes(sha256(Buffer.from(manifestText, 'utf8')))) {
    push('manifest-self-hash-violation');
  }
  const expectedSet = Array.isArray(manifest.exactFileSet)
    ? [...manifest.exactFileSet].sort()
    : [];
  const expectedMaterialized = [
    MANIFEST_JSON,
    REPORT_JSON,
    REPORT_MARKDOWN,
    ...screenshotNames.map((name) => `${name}.png`),
  ].sort();
  if (JSON.stringify(expectedSet) !== JSON.stringify(expectedMaterialized)) {
    push('manifest-exact-set-mismatch', {
      expected: expectedMaterialized,
      actual: expectedSet,
    });
  }
  if (JSON.stringify(entries) !== JSON.stringify(expectedMaterialized)) {
    push('directory-exact-set-mismatch', {
      expected: expectedMaterialized,
      actual: entries,
    });
  }
  const listedPaths = (manifest.files ?? []).map((entry) => entry.path).sort();
  const expectedListed = expectedMaterialized.filter(
    (name) => name !== MANIFEST_JSON,
  );
  if (JSON.stringify(listedPaths) !== JSON.stringify(expectedListed)) {
    push('manifest-files-set-mismatch', {
      expected: expectedListed,
      actual: listedPaths,
    });
  }
  for (const record of manifest.files ?? []) {
    const entryPath = path.join(outputDirectory, record.path);
    let entryStat;
    try {
      entryStat = fs.lstatSync(entryPath);
    } catch {
      push('manifest-listed-file-missing', { path: record.path });
      continue;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      push('manifest-listed-entry-not-regular', { path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(entryPath);
    if (buffer.length !== record.bytes) {
      push('file-bytes-mismatch', {
        path: record.path,
        actual: buffer.length,
        expected: record.bytes,
      });
    }
    if (sha256(buffer) !== record.sha256) {
      push('file-sha256-mismatch', { path: record.path });
    }
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (
        !dimensions
        || dimensions.width !== RF_W044_BROWSER_VIEWPORT.width
        || dimensions.height !== RF_W044_BROWSER_VIEWPORT.height
        || buffer.length < MINIMUM_SCREENSHOT_BYTES
      ) {
        push('screenshot-quality-mismatch', {
          path: record.path,
          bytes: buffer.length,
          dimensions,
        });
      }
    } else if (lineCount(buffer.toString('utf8')) !== record.lines) {
      push('file-lines-mismatch', { path: record.path });
    }
  }
  let report = null;
  try {
    report = JSON.parse(
      fs.readFileSync(path.join(outputDirectory, REPORT_JSON), 'utf8'),
    );
  } catch {
    push('report-invalid-json');
  }
  if (report) {
    if (report.schema !== RF_W044_BROWSER_SCHEMA) {
      push('report-schema-mismatch');
    }
    if (report.status !== 'passed') push('report-not-passed');
    if (report.workItem !== RF_W044_WORK_ITEM) push('report-work-item-mismatch');
    if (report.round !== RF_W044_ROUND) push('report-round-mismatch');
    if (JSON.stringify(Object.keys(report.assertions ?? {}).sort())
      !== JSON.stringify([...RF_W044_BROWSER_ASSERTION_NAMES].sort())) {
      push('report-assertion-set-mismatch');
    }
    for (const name of RF_W044_BROWSER_ASSERTION_NAMES) {
      if (report.assertions?.[name] !== true) {
        push('report-assertion-failed', { name });
      }
    }
    if (report.summary?.assertionsPassed !== RF_W044_BROWSER_ASSERTION_NAMES.length) {
      push('report-assertions-passed-count-mismatch');
    }
    if (report.diagnostics?.clean !== true) {
      push('report-diagnostics-not-clean');
    }
    for (const key of [
      'consoleErrors',
      'pageErrors',
      'requestFailures',
      'unexpectedResponses',
      'serverErrors',
    ]) {
      if ((report.diagnostics?.[key] ?? []).length !== 0) {
        push('report-diagnostic-nonempty', { key });
      }
    }
    if (JSON.stringify(report.summary) !== JSON.stringify(manifest.summary)) {
      push('manifest-summary-mismatch');
    }
    if (report.diagnostics?.clean !== manifest.diagnostics?.clean) {
      push('manifest-diagnostics-mismatch');
    }
    const reportScreenshots = report.screenshots ?? [];
    if (JSON.stringify(reportScreenshots.map((entry) => entry.name).sort())
      !== JSON.stringify([...screenshotNames].sort())) {
      push('report-screenshot-set-mismatch');
    }
    for (const screenshot of reportScreenshots) {
      const listRecord = (manifest.files ?? []).find(
        (entry) => entry.path === screenshot.path,
      );
      if (
        !listRecord
        || listRecord.bytes !== screenshot.bytes
        || listRecord.sha256 !== screenshot.sha256
      ) {
        push('screenshot-manifest-mismatch', {
          path: screenshot.path,
        });
      }
    }
    const expectedResidualIds = RF_W044_RESIDUAL_SPECS.map((entry) => entry.id);
    if (JSON.stringify(report.residuals?.map((entry) => entry.id))
      !== JSON.stringify(expectedResidualIds)) {
      push('report-residual-set-mismatch');
    }
    if (JSON.stringify(manifest.residualIds) !== JSON.stringify(expectedResidualIds)) {
      push('manifest-residual-set-mismatch');
    }
  }
  const reportMarkdownPath = path.join(outputDirectory, REPORT_MARKDOWN);
  if (fs.existsSync(reportMarkdownPath)) {
    const markdown = fs.readFileSync(reportMarkdownPath, 'utf8');
    for (const marker of [
      '# RF-W044 14 步地区标题动画真实浏览器验收',
      '299→399',
      '399→321',
      'w044-zone-299-step4.png',
      'w044-zone-399-reentry-step4.png',
      'w044-zone-321-suppressed.png',
    ]) {
      if (!markdown.includes(marker)) {
        push('report-markdown-marker-missing', { marker });
      }
    }
  } else {
    push('report-markdown-missing');
  }
  for (const source of manifest.sourceInputs ?? []) {
    const currentPath = path.join(repoRoot, source.path);
    if (!fs.existsSync(currentPath)) {
      push('source-input-missing', { path: source.path });
      continue;
    }
    const buffer = fs.readFileSync(currentPath);
    if (
      buffer.length !== source.bytes
      || sha256(buffer) !== source.sha256
    ) {
      push('source-input-drift', { path: source.path });
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
  };
}

function prepareOutputDirectory(outputDirectory) {
  if (!fs.existsSync(outputDirectory)) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    return;
  }
  const stat = fs.lstatSync(outputDirectory);
  assert.equal(stat.isSymbolicLink(), false, 'output directory must not be symlink');
  assert.equal(stat.isDirectory(), true, 'output path must be directory');
  for (const entry of fs.readdirSync(outputDirectory)) {
    const entryPath = path.join(outputDirectory, entry);
    const entryStat = fs.lstatSync(entryPath);
    assert.equal(
      entryStat.isSymbolicLink() || !entryStat.isFile(),
      false,
      `refusing to clear non-regular entry ${entry}`,
    );
    fs.unlinkSync(entryPath);
  }
}

export async function runRfW044BrowserEvidence(
  outputDirectory = defaultOutputDirectory,
) {
  prepareOutputDirectory(outputDirectory);
  const [
    { chromium },
    { createApplication },
  ] = await Promise.all([
    import(PLAYWRIGHT_MODULE_URL),
    import('../src/server.js'),
  ]);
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
    const registration = await api(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'W044浏览器验收',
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
      assert.equal(character.origin.starterVillage.id, item.starterVillageId);
      assertClose(character.x, item.spawn.x, 1, `${item.zoneId} spawn x`);
      assertClose(character.y, item.spawn.y, 1, `${item.zoneId} spawn y`);
      report.steps.seededCharacters.push({
        id: String(character.id),
        name: character.name,
        zoneId: character.worldId,
        world: item.worldName,
        originVillageId: character.origin.starterVillage.id,
        x: character.x,
        y: character.y,
      });
    }
    mark(report, 'publicApiSeedsTwoStarterVillages');

    browser = await chromium.launch({
      executablePath: RF_W044_CHROME_PATH,
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    context = await browser.newContext({
      viewport: {
        width: RF_W044_BROWSER_VIEWPORT.width,
        height: RF_W044_BROWSER_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W044_BROWSER_VIEWPORT.deviceScaleFactor,
    });
    const page = await context.newPage();
    attachDiagnostics(page, report.diagnostics, report.steps.websocketMessages);
    await page.addInitScript(({ eventNames }) => {
      window.__rfW044BrowserEvents = [];
      const readDom = () => {
        const root = document.querySelector('#classicZoneTitle');
        const text = document.querySelector('#classicZoneTitleText');
        if (!root || !text) return null;
        const rootStyle = getComputedStyle(root);
        const textStyle = getComputedStyle(text);
        const rootRect = root.getBoundingClientRect();
        const textRect = text.getBoundingClientRect();
        return {
          hidden: root.hidden,
          visible: root.classList.contains('is-visible'),
          text: text.textContent,
          dataset: { ...root.dataset },
          inline: {
            x: root.style.getPropertyValue('--classic-title-x'),
            y: root.style.getPropertyValue('--classic-title-y'),
            third: root.style.getPropertyValue('--classic-title-third-argument'),
          },
          computed: {
            root: {
              display: rootStyle.display,
              overflow: rootStyle.overflow,
              position: rootStyle.position,
              zIndex: rootStyle.zIndex,
              pointerEvents: rootStyle.pointerEvents,
              width: rootStyle.width,
              height: rootStyle.height,
            },
            text: {
              fontFamily: textStyle.fontFamily,
              fontWeight: textStyle.fontWeight,
              fontSize: textStyle.fontSize,
              lineHeight: textStyle.lineHeight,
              color: textStyle.color,
              left: textStyle.left,
              bottom: textStyle.bottom,
              position: textStyle.position,
              whiteSpace: textStyle.whiteSpace,
            },
            rootRect: {
              left: rootRect.left,
              top: rootRect.top,
              right: rootRect.right,
              bottom: rootRect.bottom,
              width: rootRect.width,
              height: rootRect.height,
            },
            textRect: {
              left: textRect.left,
              top: textRect.top,
              right: textRect.right,
              bottom: textRect.bottom,
              width: textRect.width,
              height: textRect.height,
            },
          },
        };
      };
      for (const eventName of eventNames) {
        document.addEventListener(eventName, (event) => {
          const detail = event.detail ?? {};
          const dom = detail.dom
            ? {
              hidden: detail.dom.hidden,
              visible: detail.dom.visible,
              text: detail.dom.text,
              x: detail.dom.x,
              y: detail.dom.y,
              dataset: { ...(detail.dom.dataset ?? {}) },
            }
            : null;
          window.__rfW044BrowserEvents.push({
            type: eventName,
            at: performance.now(),
            detail: {
              runId: detail.runId ?? null,
              name: detail.name ?? null,
              step: detail.step ?? null,
              x: detail.x ?? null,
              y: detail.y ?? null,
              thirdArgument: detail.thirdArgument ?? null,
              delayArgument: detail.delayArgument ?? null,
              registeredAt: detail.registeredAt ?? null,
              dueAt: detail.dueAt ?? null,
              pending: detail.pending ?? null,
              totalSteps: detail.totalSteps ?? null,
              reason: detail.reason ?? null,
              firedCount: detail.firedCount ?? null,
              dom,
            },
            computed: null,
            live: readDom(),
          });
          const live = window.__rfW044BrowserEvents[
            window.__rfW044BrowserEvents.length - 1
          ];
          live.computed = live.live?.computed ?? null;
        }, true);
      }
    }, {
      eventNames: Object.values(RF_W044_BROWSER_EVENT_NAMES),
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#titleView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.evaluate(({ key, value }) => {
      localStorage.setItem(key, value);
    }, { key: storageKey, value: token });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });

    await resetEventCapture(page);
    await enterCharacter(page, characters[0]);
    await waitForWorld(page, characters[0].worldName);
    await waitForNamedEvent(
      page,
      RF_W044_BROWSER_EVENT_NAMES.play,
      characters[0].placeName,
    );
    await waitForNamedEvent(
      page,
      RF_W044_BROWSER_EVENT_NAMES.complete,
      characters[0].placeName,
    );
    const warmup299Events = await readEvents(page);
    report.steps.warmup299 = validateFullRun(
      warmup299Events,
      characters[0].placeName,
      'warmup299',
    );
    await waitForTitleClean(page);
    await leaveWorld(page);
    await waitForTitleClean(page);

    await resetEventCapture(page);
    await enterCharacter(page, characters[1]);
    await waitForWorld(page, characters[1].worldName);
    await waitForNamedEvent(
      page,
      RF_W044_BROWSER_EVENT_NAMES.play,
      characters[1].placeName,
    );
    await waitForNamedEvent(
      page,
      RF_W044_BROWSER_EVENT_NAMES.complete,
      characters[1].placeName,
    );
    const warmup399Events = await readEvents(page);
    report.steps.warmup399 = validateFullRun(
      warmup399Events,
      characters[1].placeName,
      'warmup399',
    );
    const warmup399Completed = await readTitleState(page);
    assert.equal(warmup399Completed.hidden, true);
    assert.equal(warmup399Completed.text, '');
    await waitForTitleClean(page);
    await leaveWorld(page);
    await waitForTitleClean(page);
    mark(report, 'warmup299And399CompleteCleanly');
    mark(report, 'warmup299FourteenStepDomMatchesContract');
    mark(report, 'computedStyleMatchesAnchoredOverlayMapping');
    mark(report, 'twentyMsQueueTimingMatchesReadinessWindow');

    await resetEventCapture(page);
    await enterCharacter(page, characters[0]);
    await waitForWorld(page, characters[0].worldName);
    await waitForStep(page, characters[0].placeName, 4);
    const captured299 = await readTitleState(page);
    assert.equal(captured299.hidden, false);
    assert.equal(captured299.visible, true);
    assert.equal(captured299.text, characters[0].placeName);
    assert.equal(captured299.dataset.classicTitleStep, '4');
    assert.equal(captured299.dataset.classicTitleY, '100');
    assert.equal(captured299.inline.y, '100px');
    assert.equal(captured299.computed.text.bottom, '0px');
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w044-zone-299-step4',
    );
    mark(report, 'reentered299Step4ScreenshotShowsY100');

    await travelTo(page, characters[1].zoneId);
    await waitForWorld(page, characters[1].worldName);
    await waitForNamedEvent(
      page,
      RF_W044_BROWSER_EVENT_NAMES.play,
      characters[1].placeName,
    );
    const eventsAfter399 = await readEvents(page);
    const captured299RunId = Number(captured299.dataset.classicTitleRunId);
    const cancel299 = eventsAfter399.find((entry) => (
      entry.type === RF_W044_BROWSER_EVENT_NAMES.cancel
      && entry.detail.runId === captured299RunId
    ));
    const play399 = eventsAfter399.find((entry) => (
      entry.type === RF_W044_BROWSER_EVENT_NAMES.play
      && entry.detail.name === characters[1].placeName
    ));
    assert.ok(cancel299, 'missing 299 cancel event');
    assert.ok(play399, 'missing 399 play event');
    assert.equal(cancel299.detail.reason, 'session-transition');
    assert.equal(cancel299.detail.dom.hidden, true);
    assert.equal(cancel299.detail.dom.text, '');
    const stale299Steps = eventsAfter399.filter((entry) => (
      entry.type === RF_W044_BROWSER_EVENT_NAMES.step
      && entry.detail.runId === captured299RunId
      && entry.at > cancel299.at
    ));
    assert.equal(stale299Steps.length, 0);
    await waitForStep(page, characters[1].placeName, 4);
    const captured399 = await readTitleState(page);
    assert.equal(captured399.hidden, false);
    assert.equal(captured399.visible, true);
    assert.equal(captured399.text, characters[1].placeName);
    assert.equal(captured399.dataset.classicTitleStep, '4');
    assert.equal(captured399.dataset.classicTitleY, '100');
    assert.equal(captured399.inline.y, '100px');
    assert.equal(captured399.computed.text.bottom, '0px');
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w044-zone-399-reentry-step4',
    );
    report.steps.reentry299To399 = {
      oldRunId: captured299RunId,
      oldStep4: captured299,
      screenshot: 'w044-zone-299-step4.png',
      cancelReason: cancel299.detail.reason,
      cancelAt: cancel299.at,
      cancelDom: cancel299.detail.dom,
      staleOldSteps: stale299Steps.length,
      newRunId: play399.detail.runId,
      newPlayPending: play399.detail.pending,
      newStep4: captured399,
      newScreenshot: 'w044-zone-399-reentry-step4.png',
    };
    mark(report, 'travel299To399CancelsActiveRunAsSessionTransition');
    mark(report, 'reentered399Step4ScreenshotShowsY100');

    await travelTo(page, waterPrison.zoneId);
    await waitForWorld(page, waterPrison.placeName);
    await waitForTitleClean(page);
    await page.waitForFunction(() => {
      const live = document.querySelector('#zoneAnnouncement');
      const canvas = document.querySelector('#zoneMapCanvas');
      return document.querySelector('#hudWorldName')?.textContent?.trim()
          === '水牢'
        && live?.dataset.zoneAnnouncementSuppressed === 'true'
        && live.textContent === ''
        && canvas?.dataset.zoneId === '321';
    }, undefined, { timeout: 20_000 });
    const eventsAfter321 = await readEvents(page);
    const old399RunId = Number(captured399.dataset.classicTitleRunId);
    const cancel399 = eventsAfter321.find((entry) => (
      entry.type === RF_W044_BROWSER_EVENT_NAMES.cancel
      && entry.detail.runId === old399RunId
    ));
    assert.ok(cancel399, 'missing 399 suppress cancel');
    assert.equal(cancel399.detail.reason, 'zone-suppressed');
    assert.equal(cancel399.detail.dom.hidden, true);
    assert.equal(cancel399.detail.dom.text, '');
    const waterTitleEvents = eventsAfter321.filter((entry) => (
      entry.detail?.name === waterPrison.placeName
      && [
        RF_W044_BROWSER_EVENT_NAMES.play,
        RF_W044_BROWSER_EVENT_NAMES.step,
        RF_W044_BROWSER_EVENT_NAMES.complete,
      ].includes(entry.type)
    ));
    assert.equal(waterTitleEvents.length, 0);
    const stale399Steps = eventsAfter321.filter((entry) => (
      entry.type === RF_W044_BROWSER_EVENT_NAMES.step
      && entry.detail.runId === old399RunId
      && entry.at > cancel399.at
    ));
    assert.equal(stale399Steps.length, 0);
    const waterState = await page.evaluate(() => {
      const live = document.querySelector('#zoneAnnouncement');
      const canvas = document.querySelector('#zoneMapCanvas');
      const toast = document.querySelector('#toast');
      return {
        hudWorldName:
          document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
        mapTitle:
          document.querySelector('#zoneMapTitle')?.textContent?.trim() ?? '',
        mapZoneId: canvas?.dataset.zoneId ?? null,
        gameViewVisible:
          !document.querySelector('#gameView')?.hidden,
        loadingHidden: Boolean(document.querySelector('#gameLoading')?.hidden),
        liveAnnouncement: {
          text: live?.textContent?.trim() ?? '',
          visible: Boolean(live?.classList.contains('is-visible')),
          suppressed: live?.dataset.zoneAnnouncementSuppressed ?? null,
          branch: live?.dataset.zoneAnnouncementBranch ?? null,
          name: live?.dataset.zoneAnnouncementName ?? null,
        },
        toast: {
          text: toast?.textContent?.trim() ?? '',
          visible: Boolean(toast?.classList.contains('is-visible')),
        },
      };
    });
    assert.equal(waterState.hudWorldName, waterPrison.placeName);
    assert.equal(waterState.mapTitle, waterPrison.placeName);
    assert.equal(waterState.mapZoneId, waterPrison.zoneId);
    assert.equal(waterState.gameViewVisible, true);
    assert.equal(waterState.loadingHidden, true);
    assert.equal(waterState.liveAnnouncement.text, '');
    assert.equal(waterState.liveAnnouncement.visible, false);
    assert.equal(waterState.liveAnnouncement.suppressed, 'true');
    assert.equal(waterState.liveAnnouncement.branch, 'zone-direct-name');
    assert.equal(waterState.liveAnnouncement.name, waterPrison.placeName);
    assert.match(waterState.toast.text, /已传送至 水牢/);
    await captureScreenshot(
      page,
      outputDirectory,
      screenshotRecords,
      'w044-zone-321-suppressed',
    );
    report.steps.reentry399To321 = {
      oldRunId: old399RunId,
      oldStep4: captured399,
      cancelReason: cancel399.detail.reason,
      cancelAt: cancel399.at,
      cancelDom: cancel399.detail.dom,
      staleOldSteps: stale399Steps.length,
      waterTitleEventCount: waterTitleEvents.length,
      state: waterState,
      screenshot: 'w044-zone-321-suppressed.png',
    };
    mark(report, 'travel399To321CancelsAsZoneSuppressed');
    mark(report, 'zone321KeepsHudMapWithoutWaterTitleOrAnnouncement');

    const eventCountBeforeLeave = (await readEvents(page)).length;
    await leaveWorld(page);
    await waitForTitleClean(page);
    const cleanupState = await page.evaluate(() => {
      const root = document.querySelector('#classicZoneTitle');
      const text = document.querySelector('#classicZoneTitleText');
      return {
        hidden: root.hidden,
        visible: root.classList.contains('is-visible'),
        text: text.textContent,
        classicDatasetKeys: Object.keys(root.dataset).filter(
          (key) => key.startsWith('classicTitle'),
        ),
        styleX: root.style.getPropertyValue('--classic-title-x'),
        styleY: root.style.getPropertyValue('--classic-title-y'),
        styleThird:
          root.style.getPropertyValue('--classic-title-third-argument'),
      };
    });
    assert.equal(cleanupState.hidden, true);
    assert.equal(cleanupState.visible, false);
    assert.equal(cleanupState.text, '');
    assert.deepEqual(cleanupState.classicDatasetKeys, []);
    assert.equal(cleanupState.styleX, '');
    assert.equal(cleanupState.styleY, '');
    assert.equal(cleanupState.styleThird, '');
    await delay(650);
    const eventsAfterCleanup = await readEvents(page);
    const lateEventDelta = eventsAfterCleanup.length - eventCountBeforeLeave;
    assert.equal(lateEventDelta, 0);
    report.steps.cleanup = {
      eventCountBeforeLeave,
      eventCountAfterWait: eventsAfterCleanup.length,
      lateEventDelta,
      state: cleanupState,
    };
    mark(report, 'lobbyLeaveCleansTitleDomAndEmitsNoLateSteps');

    const diagnostics = classifyDiagnostics(report.diagnostics, serverErrors);
    report.diagnostics = diagnostics;
    assert.equal(diagnostics.clean, true, JSON.stringify(diagnostics));
    mark(report, 'browserNetworkServerDiagnosticsClean');

    assert.deepEqual(
      screenshotRecords.map((entry) => entry.name),
      [...screenshotNames],
    );
    assert.equal(screenshotRecords.length, 3);
    report.screenshots = screenshotRecords;
    mark(report, 'screenshotManifestExactSetAndHashes');

    assert.equal(
      RF_W044_TITLE_STYLE.browserColorCss,
      '#00c800',
    );
    assert.equal(RF_W044_SCHEDULER_CONTRACT.exactOriginalLoopCadenceObserved, false);
    assert.deepEqual(
      report.residuals.map((entry) => [entry.id, entry.status, entry.remainsOpen]),
      [
        ['RF-W044-R01', 'closed', false],
        ['RF-W044-R02', 'open', true],
        ['RF-W044-R03', 'closed', false],
        ['RF-W044-R04', 'open', true],
        ['RF-W044-R05', 'open', true],
      ],
    );
    mark(report, 'boundedClaimsAndResidualsPreserved');

    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
    throw error;
  } finally {
    report.serverErrors = [...serverErrors];
    report.finishedAt = new Date().toISOString();
    if (!report.diagnostics.clean) {
      report.diagnostics = classifyDiagnostics(
        report.diagnostics,
        serverErrors,
      );
    }
    report.screenshots = screenshotRecords;
    report.summary = reportSummary(report);
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    try {
      const artifacts = buildRfW044BrowserArtifacts(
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
    } catch (artifactError) {
      report.artifactError =
        artifactError?.stack || artifactError?.message || String(artifactError);
      try {
        fs.writeFileSync(
          path.join(outputDirectory, REPORT_JSON),
          `${JSON.stringify(report, null, 2)}\n`,
        );
        fs.writeFileSync(
          path.join(outputDirectory, REPORT_MARKDOWN),
          buildRfW044BrowserMarkdown(report),
        );
      } catch {}
    }
  }
  return report;
}

export function parseRfW044BrowserArgs(argv) {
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
    '用法：node scripts/qa-rf-w044-classic-title-animation-browser.mjs [--write|--verify|--help]',
    '',
    '  --write   运行真实 Chromium QA，写入 report/manifest/3 张 1440×900 PNG 后回读',
    '  --verify  只读回读 manifest exact-set、截图 SHA、诊断与 source-input 哈希（默认）',
    '  --help    显示帮助',
    '',
  ].join('\n');
}

export async function runRfW044BrowserCli(
  argv = process.argv.slice(2),
  outputDirectory = defaultOutputDirectory,
) {
  let options;
  try {
    options = parseRfW044BrowserArgs(argv);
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
  try {
    if (options.mode === 'write') {
      await runRfW044BrowserEvidence(outputDirectory);
    }
    const verified = verifyRfW044BrowserArtifacts(outputDirectory);
    if (verified.status !== 'verified') {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[qa-rf-w044-classic-title-animation-browser] verify-failed',
          `mismatches=${verified.mismatches.length}`,
          JSON.stringify(verified.mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const report = JSON.parse(
      fs.readFileSync(path.join(outputDirectory, REPORT_JSON), 'utf8'),
    );
    return {
      exitCode: 0,
      stdout: [
        '[qa-rf-w044-classic-title-animation-browser] readback-match',
        `mode=${options.mode}`,
        `status=${report.status}`,
        `assertions=${manifest.summary.assertionsPassed}/${manifest.summary.assertionsTotal}`,
        `screenshots=${manifest.summary.screenshotCount}`,
        `fullSteps=${manifest.summary.fullStepCount}`,
        `visibleSpanMs=${manifest.summary.visibleSpanMs}`,
        `diagnosticsClean=${manifest.summary.diagnosticsClean}`,
        `manifest.sha256=${sha256(Buffer.from(fs.readFileSync(manifestPath)))}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w044-classic-title-animation-browser] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = await runRfW044BrowserCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
