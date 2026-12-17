import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportJsonPath = path.join(outputDir, 'client-entry-flow-report.json');
const reportMarkdownPath = path.join(outputDir, 'client-entry-flow-report.md');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const runId = Date.now().toString().slice(-8);
const username = `entry${runId}`;
const password = 'Entry-Flow-2026!';
const characterName = '风铃星灵';

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });
  return diagnostics;
}

function parseCoords(text) {
  const match = String(text).match(/^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}

async function api(pathname, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  assert.equal(response.ok, true, JSON.stringify(data));
  return data;
}

async function readWorldState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      environment: assets.environment ?? null,
      characterRender: assets.render ?? null,
      portals: assets.portals ?? null,
      movement: assets.movement ?? null,
    };
  });
}

async function waitForCharacterCard(page, expected = {}) {
  const card = page.locator('#characterList .character-card').filter({
    hasText: characterName,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 15_000 });
  const text = await card.textContent();
  if (expected.location) assert.match(text, new RegExp(expected.location));
  return { card, text: text.replace(/\s+/g, ' ').trim() };
}

async function assertPlayerCopyClean(page, screenLabel) {
  const visibleText = await page.locator('body').innerText();
  assert.doesNotMatch(
    visibleText,
    /原版|证据|边界|反汇编|Mob #|Item #|IChar|skill_def|真实 3D|真实高程|旧版档案|Zone \d+|服务端|客户端/i,
    `${screenLabel} 仍向玩家显示内部术语`,
  );
}

async function waitForStage(page, selector, expected = {}) {
  await page.waitForFunction(({ selector: canvasSelector, worldId, actorId }) => {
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
      actorId: canvas.dataset.stageActorId,
      worldId: canvas.dataset.stageWorldId,
      modelId: canvas.dataset.stageModelId,
      real: Number(canvas.dataset.stageReal || 0),
      fallback: Number(canvas.dataset.stageFallback || 0),
      loading: Number(canvas.dataset.stageLoading || 0),
      animated: Number(canvas.dataset.stageAnimated || 0),
      attachmentMeshes: Number(canvas.dataset.stageAttachmentMeshes || 0),
      attachmentStates: canvas.dataset.stageAttachmentStates || '',
      textureIds: canvas.dataset.stageTextureIds || '',
      textureStates: canvas.dataset.stageTextureStates || '',
      visibleGroups: canvas.dataset.stageVisibleGroups || '',
      cameraDistance: Number(canvas.dataset.stageCameraDistance || 0),
      statusText: canvas.closest('[class*="stage"]')
        ?.querySelector('.stage-status-badge span')?.textContent?.trim() ?? '',
    };
  }, selector);
}

async function measureStageCharacterPixels(page, selector) {
  const screenshot = await page.locator(selector).screenshot();
  return page.evaluate(async ({ imageBase64 }) => {
    const bytes = Uint8Array.from(atob(imageBase64), (character) => (
      character.charCodeAt(0)
    ));
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: 'image/png' }),
    );
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const pixels = context.getImageData(
      0,
      0,
      canvas.width,
      canvas.height,
    ).data;
    const regions = {
      torso: { x0: 0.44, x1: 0.59, y0: 0.27, y1: 0.49 },
      legs: { x0: 0.43, x1: 0.59, y0: 0.50, y1: 0.72 },
      background: { x0: 0.68, x1: 0.76, y0: 0.18, y1: 0.32 },
    };
    const stats = {};
    for (const [name, region] of Object.entries(regions)) {
      const startX = Math.max(0, Math.floor(canvas.width * region.x0));
      const endX = Math.min(canvas.width, Math.ceil(canvas.width * region.x1));
      const startY = Math.max(0, Math.floor(canvas.height * region.y0));
      const endY = Math.min(canvas.height, Math.ceil(canvas.height * region.y1));
      let skinPixels = 0;
      let totalPixels = 0;
      for (let y = startY; y < endY; y += 2) {
        for (let x = startX; x < endX; x += 2) {
          const index = (y * canvas.width + x) * 4;
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          totalPixels += 1;
          if (
            red > 65
            && red > green * 1.13
            && green > blue * 1.18
            && red - blue > 25
          ) {
            skinPixels += 1;
          }
        }
      }
      stats[name] = {
        ...region,
        skinPixels,
        totalPixels,
        skinRatio: Number(
          (skinPixels / Math.max(1, totalPixels)).toFixed(4),
        ),
      };
    }
    return {
      width: canvas.width,
      height: canvas.height,
      ...stats,
    };
  }, { imageBase64: screenshot.toString('base64') });
}

async function measureBrowserMovement(page, initialCoords) {
  await page.bringToFront();
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.focus();
  });
  const attempts = [];
  for (const key of ['w']) {
    await page.keyboard.down(key);
    let capture;
    try {
      capture = await page.evaluate(() => new Promise((resolve) => {
        const records = [];
        const startedAt = performance.now();
        let firstState = null;
        let movedAt = null;
        const sample = (timestamp) => {
          const canvas = document.querySelector('#gameCanvas');
          const movement = canvas?.__gayaxMovementState;
          if (movement) {
            const record = {
              at: Number.isFinite(movement.at) ? movement.at : timestamp,
              x: movement.x,
              y: movement.y,
              authoritativeX: movement.authoritativeX,
              authoritativeY: movement.authoritativeY,
              speed: movement.speed,
              terrainCollisionUsable: movement.terrainCollisionUsable === true,
              frameTimings: canvas?.__gayaxFrameTimings ?? null,
              loopTimings: canvas?.__gayaxLoopTimings ?? null,
            };
            records.push(record);
            if (!firstState) firstState = record;
            if (
              movedAt === null
              && (
                Math.hypot(
                  record.x - firstState.x,
                  record.y - firstState.y,
                ) > 0.05
                || Math.hypot(
                  record.authoritativeX - firstState.authoritativeX,
                  record.authoritativeY - firstState.authoritativeY,
                ) > 0.05
              )
            ) {
              movedAt = timestamp;
            }
            if (movedAt !== null && timestamp - movedAt >= 1_600) {
              resolve({
                records,
                movedAt,
                waitedMs: movedAt - startedAt,
                timedOut: false,
              });
              return;
            }
          }
          if (movedAt === null && timestamp - startedAt >= 1_000) {
            resolve({
              records,
              movedAt: null,
              waitedMs: timestamp - startedAt,
              timedOut: true,
            });
            return;
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }));
    } finally {
      await page.keyboard.up(key);
    }
    await delay(260);
    const coords = parseCoords(await page.locator('#hudCoords').textContent());
    const samples = capture.records;
    let pathDistance = 0;
    let activeDurationMs = 0;
    let movingFrameCount = 0;
    let eligibleFrameCount = 0;
    let rawMaxFrameGapMs = 0;
    const rawFrameGapMs = [];
    let skippedFrameCount = 0;
    const positiveSpeeds = [];
    for (let index = 1; index < samples.length; index += 1) {
      const dt = samples[index].at - samples[index - 1].at;
      if (Number.isFinite(dt) && dt > 0) {
        rawFrameGapMs.push(dt);
        rawMaxFrameGapMs = Math.max(rawMaxFrameGapMs, dt);
      }
    }
    rawFrameGapMs.sort((left, right) => left - right);
    const rawFrameGapP95Ms = rawFrameGapMs.length > 0
      ? rawFrameGapMs[Math.ceil(rawFrameGapMs.length * 0.95) - 1]
      : 0;
    const loopTotalTimes = samples
      .map((sample) => sample.loopTimings?.totalMs)
      .filter(Number.isFinite)
      .sort((left, right) => left - right);
    const loopTotalP95Ms = loopTotalTimes.length > 0
      ? loopTotalTimes[Math.ceil(loopTotalTimes.length * 0.95) - 1]
      : 0;
    const loopTotalMaxMs = loopTotalTimes.at(-1) ?? 0;
    for (let index = 1; index < samples.length; index += 1) {
      const previous = samples[index - 1];
      const current = samples[index];
      const dt = current.at - previous.at;
      if (
        capture.movedAt === null
        || current.at < capture.movedAt + 180
      ) {
        continue;
      }
      const distance = Math.hypot(
        current.x - previous.x,
        current.y - previous.y,
      );
      if (!Number.isFinite(dt) || dt <= 0 || dt > 250) {
        skippedFrameCount += 1;
        continue;
      }
      eligibleFrameCount += 1;
      activeDurationMs += dt;
      pathDistance += distance;
      if (distance > 0.01) {
        movingFrameCount += 1;
        positiveSpeeds.push((distance / dt) * 1_000);
      }
    }
    positiveSpeeds.sort((left, right) => left - right);
    const medianSpeed = positiveSpeeds.length > 0
      ? positiveSpeeds[Math.floor(positiveSpeeds.length / 2)]
      : 0;
    const authoritativeSpeeds = Array.from(new Set(
      samples.map((sample) => sample.speed).filter(Number.isFinite),
    ));
    const lastFrameTimings = samples.at(-1)?.frameTimings ?? null;
    const lastLoopTimings = samples.at(-1)?.loopTimings ?? null;
    const sampleTimes = samples.map((sample) => sample.at);
    const distinctSampleTimes = new Set(sampleTimes).size;
    const terrainCollisionUsable = samples.length > 0
      && samples.every((sample) => sample.terrainCollisionUsable === true);
    const coordsChanged = Boolean(
      coords
      && (coords.x !== initialCoords.x || coords.y !== initialCoords.y)
    );
    const metrics = {
      key,
      coords,
      coordsChanged,
      sampleCount: samples.length,
      distinctSampleTimes,
      sampleFirstAt: Number((sampleTimes[0] ?? 0).toFixed(1)),
      sampleLastAt: Number((sampleTimes.at(-1) ?? 0).toFixed(1)),
      sampleTimespanMs: Number(
        ((sampleTimes.at(-1) ?? 0) - (sampleTimes[0] ?? 0)).toFixed(1),
      ),
      eligibleFrameCount,
      skippedFrameCount,
      waitedForMotionMs: Number(capture.waitedMs.toFixed(1)),
      motionTimedOut: capture.timedOut,
      pathDistance: Number(pathDistance.toFixed(2)),
      activeDurationMs: Number(activeDurationMs.toFixed(1)),
      averageSpeed: Number(
        (pathDistance / Math.max(1, activeDurationMs / 1_000)).toFixed(2),
      ),
      medianMovingFrameSpeed: Number(medianSpeed.toFixed(2)),
      movingFrameRatio: Number(
        (movingFrameCount / Math.max(1, eligibleFrameCount)).toFixed(3),
      ),
      rawFrameGapP95Ms: Number(rawFrameGapP95Ms.toFixed(1)),
      rawMaxFrameGapMs: Number(rawMaxFrameGapMs.toFixed(1)),
      loopTotalP95Ms: Number(loopTotalP95Ms.toFixed(2)),
      loopTotalMaxMs: Number(loopTotalMaxMs.toFixed(2)),
      lastFrameTimings,
      lastLoopTimings,
      authoritativeSpeeds,
      terrainCollisionUsable,
    };
    metrics.accepted = Boolean(
      coordsChanged
      && !capture.timedOut
      && metrics.pathDistance >= 10
      && metrics.eligibleFrameCount >= 12
      && metrics.activeDurationMs >= 900
      && metrics.averageSpeed >= 8.5
      && metrics.averageSpeed <= 11.5
      && metrics.movingFrameRatio >= 0.8
      && metrics.medianMovingFrameSpeed >= 9.2
      && metrics.medianMovingFrameSpeed <= 10.8
      && metrics.waitedForMotionMs <= 180
      && metrics.rawFrameGapP95Ms <= 60
      && metrics.rawMaxFrameGapMs <= 120
      && metrics.loopTotalP95Ms <= 20
      && metrics.skippedFrameCount === 0
      && authoritativeSpeeds.length === 1
      && authoritativeSpeeds[0] === 10
      && terrainCollisionUsable
    );
    attempts.push(metrics);
    if (metrics.accepted) {
      return { ...metrics, attempts };
    }
  }
  const best = attempts.sort((left, right) => (
    Number(right.accepted) - Number(left.accepted)
    || right.pathDistance - left.pathDistance
    || right.eligibleFrameCount - left.eligibleFrameCount
  ))[0];
  return { ...best, attempts };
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
  mobAiEnabled: false,
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;
fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  baseUrl,
  account: username,
  browser: chromePath,
  node: process.version,
  steps: {},
  assertions: {},
  diagnostics: [],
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
      ...(process.env.GAYAX_SMOKE_SOFTWARE === '1'
        ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  let page = await context.newPage();
  let diagnostics = attachDiagnostics(page);
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#titleView').waitFor({ state: 'visible' });
  await assertPlayerCopyClean(page, '标题页');
  report.artifacts.title = path.join(outputDir, 'client-entry-title.png');
  await page.screenshot({ path: report.artifacts.title });

  await page.locator('#registerTab').click();
  await page.locator('#registerUsername').fill(username);
  await page.locator('#registerDisplayName').fill('远行者');
  await page.locator('#registerPassword').fill(password);
  await page.locator('#registerForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  await assertPlayerCopyClean(page, '角色大厅');

  assert.equal(await page.locator('#worldList').count(), 0);
  assert.equal(await page.locator('#lobbyView #characterForm').count(), 0);
  assert.equal(await page.locator('#characterCreateView').isVisible(), false);
  assert.equal(await page.locator('#openCharacterCreate').isVisible(), true);
  await page.locator('#openCharacterCreate').click();
  await page.locator('#characterCreateView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  assert.equal(await page.locator('#lobbyView').isVisible(), false);
  await page.locator('#characterRace option').first().waitFor({ state: 'attached' });
  assert.equal(await page.locator('select#characterStarterVillage').count(), 1);
  assert.equal(await page.locator('#characterStarterVillage option').count(), 3);
  assert.deepEqual(
    await page.locator('#characterStarterVillage option').evaluateAll(
      (options) => options.map((option) => option.value),
    ),
    ['gerania-图本萨', 'esfargo-维奥瓦', 'elrunie-兰蒂'],
  );
  assert.equal(await page.locator('#lobbyStageCanvas').count(), 1);
  assert.equal(await page.locator('#characterPreviewCanvas').count(), 1);
  await page.locator('#characterRace').selectOption('1');
  await page.waitForFunction(() => (
    document.querySelector('#characterStarterVillage')?.value === 'gerania-图本萨'
  ));
  await page.locator('#characterRace').selectOption('3');
  await page.waitForFunction(() => (
    document.querySelector('#characterStarterVillage')?.value === 'elrunie-兰蒂'
  ));
  await page.locator('#characterRace').selectOption('1');
  await page.waitForFunction(() => (
    document.querySelector('#characterStarterVillage')?.value === 'gerania-图本萨'
  ));
  await page.locator('#characterStarterVillage').selectOption('elrunie-兰蒂');
  assert.match(
    await page.locator('#characterStarterNote').textContent(),
    /已选 日出之国 · 兰蒂[\s\S]*已覆盖默认推荐 图本萨/,
  );
  assert.doesNotMatch(
    await page.locator('#characterStarterVillage option').evaluateAll(
      (options) => options.map((option) => option.value).join(' '),
    ),
    /(?:^|\s)(?:120|199|299|399|410|520)(?:\s|$)/,
  );

  await page.locator('#characterClass').selectOption('6');
  await page.locator('#characterGender').selectOption('2');
  await page.locator('#characterName').fill(characterName);
  await page.waitForFunction(() => (
    document.querySelector('#characterResourcesPreview')?.textContent?.includes('HP ')
    && document.querySelector('#characterForm button[type="submit"]')?.disabled === false
  ), undefined, { timeout: 15_000 });
  const previewStage = await waitForStage(page, '#characterPreviewCanvas', {
    worldId: '399',
  });
  assert.equal(previewStage.fallback, 0);
  assert.ok(previewStage.real > 0);
  assert.ok(previewStage.attachmentMeshes > 0);
  assert.match(previewStage.textureStates, /ready:\d+/);
  assert.match(previewStage.attachmentStates, /ready:\d+/);
  const previewPixels = await measureStageCharacterPixels(
    page,
    '#characterPreviewCanvas',
  );
  assert.ok(previewPixels.torso.skinPixels >= 500, JSON.stringify(previewPixels));
  assert.ok(previewPixels.legs.skinPixels >= 500, JSON.stringify(previewPixels));
  assert.ok(previewPixels.legs.skinRatio >= 0.15, JSON.stringify(previewPixels));
  assert.ok(
    previewPixels.legs.skinPixels > previewPixels.background.skinPixels * 4,
    JSON.stringify(previewPixels),
  );
  await page.locator('#previewStageZoomIn').click();
  await page.waitForFunction((initialDistance) => (
    Math.abs(
      Number(document.querySelector('#characterPreviewCanvas')?.dataset.stageCameraDistance)
      - initialDistance,
    ) > 1
  ), previewStage.cameraDistance);
  const previewZoomedDistance = Number(await page
    .locator('#characterPreviewCanvas')
    .getAttribute('data-stage-camera-distance'));
  await page.locator('#previewStageReset').click();
  await page.waitForFunction((initialDistance) => (
    Math.abs(
      Number(document.querySelector('#characterPreviewCanvas')?.dataset.stageCameraDistance)
      - initialDistance,
    ) < 0.01
  ), previewStage.cameraDistance);
  previewStage.zoomControlDistance = previewZoomedDistance;
  previewStage.skinPixels = previewPixels;
  report.steps.characterPreviewStage = previewStage;
  report.artifacts.characterCreate = path.join(
    outputDir,
    'client-entry-character-create.png',
  );
  await page.screenshot({
    path: report.artifacts.characterCreate,
    fullPage: true,
  });
  await assertPlayerCopyClean(page, '创建角色页');

  await page.locator('#characterForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  await page.locator('#characterCreateView').waitFor({
    state: 'hidden',
    timeout: 20_000,
  });
  const createdCard = await waitForCharacterCard(page, {
    location: '上次下线：日出之国',
  });
  assert.match(createdCard.text, /\(3830, 1375\)/);
  assert.match(createdCard.text, /继续冒险/);
  const createdCharacterId = await createdCard.card.getAttribute('data-character-id');
  assert.ok(createdCharacterId);
  assert.equal(await page.locator('#characterName').inputValue(), '');
  assert.equal(await page.locator('#characterStarterVillage').inputValue(), 'gerania-图本萨');
  await page.locator('#openCharacterCreate').click();
  await page.locator('#characterCreateView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  assert.match(
    await page.locator('#characterPreviewMeta').textContent(),
    /图本萨/,
  );
  const postCreationPreview = await waitForStage(page, '#characterPreviewCanvas', {
    worldId: '199',
  });
  assert.equal(postCreationPreview.fallback, 0);
  assert.ok(postCreationPreview.real > 0);
  report.steps.postCreationPreviewReset = postCreationPreview;
  await page.locator('#characterCreateBack').click();
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  await page.locator('#characterCreateView').waitFor({
    state: 'hidden',
    timeout: 20_000,
  });
  const lobbyStage = await waitForStage(page, '#lobbyStageCanvas', {
    worldId: '399',
    actorId: createdCharacterId,
  });
  assert.equal(lobbyStage.fallback, 0);
  assert.ok(lobbyStage.real > 0);
  assert.ok(lobbyStage.attachmentMeshes > 0);
  assert.match(lobbyStage.textureStates, /ready:\d+/);
  assert.match(lobbyStage.attachmentStates, /ready:\d+/);
  const lobbyPixels = await measureStageCharacterPixels(
    page,
    '#lobbyStageCanvas',
  );
  assert.ok(lobbyPixels.torso.skinPixels >= 500, JSON.stringify(lobbyPixels));
  assert.ok(lobbyPixels.legs.skinPixels >= 500, JSON.stringify(lobbyPixels));
  assert.ok(lobbyPixels.legs.skinRatio >= 0.15, JSON.stringify(lobbyPixels));
  assert.ok(
    lobbyPixels.legs.skinPixels > lobbyPixels.background.skinPixels * 4,
    JSON.stringify(lobbyPixels),
  );
  assert.equal(await page.locator('#lobbyStageName').textContent(), characterName);
  assert.match(await page.locator('#lobbyStageMeta').textContent(), /日出之国/);
  assert.match(await page.locator('#lobbyStageMeta').textContent(), /\(3830, 1375\)/);
  assert.equal(await page.locator('#lobbyStageEnter').isEnabled(), true);
  await page.locator('#lobbyStageZoomIn').click();
  await page.waitForFunction((initialDistance) => (
    Math.abs(
      Number(document.querySelector('#lobbyStageCanvas')?.dataset.stageCameraDistance)
      - initialDistance,
    ) > 1
  ), lobbyStage.cameraDistance);
  await page.locator('#lobbyStageReset').click();
  await page.waitForFunction((initialDistance) => (
    Math.abs(
      Number(document.querySelector('#lobbyStageCanvas')?.dataset.stageCameraDistance)
      - initialDistance,
    ) < 0.01
  ), lobbyStage.cameraDistance);
  lobbyStage.skinPixels = lobbyPixels;
  report.steps.lobbyCharacterStage = lobbyStage;
  report.artifacts.lobbyWithCharacter = path.join(outputDir, 'client-entry-lobby-character.png');
  await page.screenshot({
    path: report.artifacts.lobbyWithCharacter,
    fullPage: true,
  });
  await assertPlayerCopyClean(page, '角色大厅 3D');
  let firstEntryTicketRequests = 0;
  const countEntryTicketRequest = (request) => {
    if (
      request.method() === 'POST'
      && new URL(request.url()).pathname === '/api/tickets'
    ) {
      firstEntryTicketRequests += 1;
    }
  };
  page.on('request', countEntryTicketRequest);
  await createdCard.card.locator('.enter-button').evaluate(() => {
    const clickCurrentEntryButton = () => {
      document.querySelector('#characterList .character-card .enter-button')?.click();
    };
    clickCurrentEntryButton();
    clickCurrentEntryButton();
  });
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 20_000 });
  page.off('request', countEntryTicketRequest);
  assert.equal(
    firstEntryTicketRequests,
    1,
    `连续点击继续冒险应只申请一次入场票据，实际 ${firstEntryTicketRequests} 次`,
  );
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
  await page.waitForFunction(() => (
    document.querySelector('#hudWorldName')?.textContent?.trim() === '日出之国'
  ), undefined, { timeout: 30_000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return assets.environment?.loading === 0
      && assets.environment?.real > 0
      && assets.render?.fallback === 0;
  }, undefined, { timeout: 90_000 });
  const spawnedState = await readWorldState(page);
  assert.equal(spawnedState.worldName, '日出之国');
  assert.deepEqual(parseCoords(spawnedState.coords), { x: 3830, y: 1375 });
  assert.ok(spawnedState.environment.real > 0);
  assert.equal(spawnedState.characterRender.fallback, 0);
  await assertPlayerCopyClean(page, '游戏内 HUD');
  assert.equal(
    spawnedState.movement?.terrainCollision?.encoding,
    'terrain-forbidden-rle-v1',
  );
  assert.equal(spawnedState.movement?.terrainCollision?.usable, true);
  assert.ok(spawnedState.movement?.terrainCollision?.forbiddenCount > 0);
  assert.ok(spawnedState.movement?.terrainCollision?.runCount > 0);
  report.steps.registeredAndCreated = {
    cardText: createdCard.text,
    spawnedState,
  };

  const initialCoords = parseCoords(spawnedState.coords);
  const movement = await measureBrowserMovement(page, initialCoords);
  report.steps.moved = movement;
  report.diagnostics.push(diagnostics);
  assert.equal(
    movement.coordsChanged,
    true,
    '持续按键后角色坐标没有变化',
  );
  assert.equal(
    movement.motionTimedOut,
    false,
    `等待角色开始移动超时（${movement.waitedForMotionMs}ms）`,
  );
  assert.ok(
    movement.eligibleFrameCount >= 12,
    `有效移动帧不足：${movement.eligibleFrameCount}`,
  );
  assert.ok(
    movement.activeDurationMs >= 900,
    `有效移动时长不足：${movement.activeDurationMs}ms`,
  );
  assert.equal(
    movement.skippedFrameCount,
    0,
    `移动采样丢弃了 ${movement.skippedFrameCount} 帧`,
  );
  assert.equal(movement.accepted, true);
  assert.ok(
    movement.averageSpeed >= 8.5 && movement.averageSpeed <= 11.5,
    `浏览器实测平均移速应接近原版 100 原始速度对应的 10 世界单位/秒，实际 ${movement.averageSpeed}`,
  );
  assert.ok(
    movement.movingFrameRatio >= 0.8,
    `连续移动帧比例过低，疑似 10Hz 步进：${movement.movingFrameRatio}`,
  );
  assert.ok(
    movement.medianMovingFrameSpeed >= 9.2
      && movement.medianMovingFrameSpeed <= 10.8,
    `移动帧中位速度异常：${movement.medianMovingFrameSpeed}`,
  );
  assert.ok(
    movement.rawMaxFrameGapMs <= 250,
    `移动采样出现异常帧间隔：${movement.rawMaxFrameGapMs}ms`,
  );
  assert.ok(
    movement.attempts.length === 1 && movement.key === 'w',
    '首次 W 按键必须直接通过，不能靠后续方向键重试掩盖卡顿',
  );
  assert.ok(
    movement.waitedForMotionMs <= 180,
    `首次输入延迟过高：${movement.waitedForMotionMs}ms`,
  );
  assert.ok(
    movement.rawFrameGapP95Ms <= 60 && movement.rawMaxFrameGapMs <= 120,
    `移动帧间隔抖动：${movement.rawFrameGapP95Ms}/${movement.rawMaxFrameGapMs}ms`,
  );
  assert.ok(
    movement.loopTotalP95Ms <= 20,
    `游戏循环耗时过高：${movement.loopTotalP95Ms}ms`,
  );
  assert.deepEqual(movement.authoritativeSpeeds, [10]);
  report.steps.moved = movement;
  report.artifacts.world = path.join(outputDir, 'client-entry-world.png');
  await page.screenshot({ path: report.artifacts.world });
  report.diagnostics.push(diagnostics);
  await page.close();
  await delay(400);
  const loginForPersistence = await api('/api/login', {
    method: 'POST',
    body: { username, password },
  });
  const persistedRoster = await api('/api/characters', {
    token: loginForPersistence.token,
  });
  const persistedCharacter = persistedRoster.characters.find(
    (character) => character.name === characterName,
  );
  assert.ok(persistedCharacter);
  const persistedCoords = {
    x: Math.round(persistedCharacter.x),
    y: Math.round(persistedCharacter.y),
  };
  assert.notDeepEqual(persistedCoords, initialCoords);
  report.steps.persistedAfterDisconnect = {
    worldId: persistedCharacter.worldId,
    coords: persistedCoords,
  };
  const disposableCharacter = await api('/api/characters', {
    method: 'POST',
    token: loginForPersistence.token,
    body: {
      name: '待删角色',
      color: '#ff8f70',
      starterVillageId: 'gerania-图本萨',
    },
  });
  assert.ok(disposableCharacter.character.id);

  page = await context.newPage();
  diagnostics = attachDiagnostics(page);
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const disposableCard = page.locator('#characterList .character-card').filter({
    hasText: '待删角色',
  }).first();
  await disposableCard.waitFor({ state: 'visible', timeout: 20_000 });
  await disposableCard.locator('.delete-character-button').click();
  const deleteDialog = page.locator('#deleteCharacterDialog');
  await deleteDialog.waitFor({ state: 'visible', timeout: 5_000 });
  assert.match(
    await page.locator('#deleteCharacterCopy').textContent(),
    /待删角色/,
  );
  assert.match(
    await page.locator('#deleteCharacterMeta').textContent(),
    /Lv\.\d+/,
  );
  assert.doesNotMatch(
    await page.locator('#deleteCharacterMeta').textContent(),
    /Zone \d+/,
  );
  report.artifacts.deleteCharacter = path.join(
    outputDir,
    'client-entry-delete-confirm.png',
  );
  await page.screenshot({ path: report.artifacts.deleteCharacter });
  await page.locator('#cancelDeleteCharacter').click();
  await deleteDialog.waitFor({ state: 'hidden', timeout: 5_000 });
  assert.equal(await disposableCard.count(), 1);
  await disposableCard.locator('.delete-character-button').click();
  await deleteDialog.waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('#confirmDeleteCharacter').click();
  await disposableCard.waitFor({ state: 'detached', timeout: 10_000 });
  await deleteDialog.waitFor({ state: 'hidden', timeout: 5_000 });
  const rosterAfterDelete = await api('/api/characters', {
    token: loginForPersistence.token,
  });
  assert.deepEqual(
    rosterAfterDelete.characters.map((character) => character.name),
    [characterName],
  );
  report.steps.characterDeletion = {
    deletedCharacterId: disposableCharacter.character.id,
    remainingNames: rosterAfterDelete.characters.map((character) => character.name),
  };
  const restoredCard = await waitForCharacterCard(page, {
    location: '上次下线：日出之国',
  });
  assert.match(
    restoredCard.text,
    new RegExp(`\\(${persistedCoords.x}, ${persistedCoords.y}\\)`),
  );
  const restoredStage = await waitForStage(page, '#lobbyStageCanvas', {
    worldId: '399',
    actorId: await restoredCard.card.getAttribute('data-character-id'),
  });
  assert.equal(restoredStage.fallback, 0);
  assert.ok(restoredStage.real > 0);
  assert.match(restoredStage.textureStates, /ready:\d+/);
  report.steps.reloginLobbyStage = restoredStage;
  report.steps.reloginRoster = { cardText: restoredCard.text };

  await page.locator('#logoutButton').click();
  await page.locator('#titleView').waitFor({ state: 'visible' });
  await page.locator('#loginUsername').fill(username);
  await page.locator('#loginPassword').fill(password);
  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const loginCard = await waitForCharacterCard(page, {
    location: '上次下线：日出之国',
  });
  await waitForStage(page, '#lobbyStageCanvas', {
    worldId: '399',
    actorId: await loginCard.card.getAttribute('data-character-id'),
  });
  assert.equal(await page.locator('#lobbyStageEnter').isEnabled(), true);
  await page.locator('#lobbyStageEnter').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
  await page.waitForFunction(({ x, y }) => (
    document.querySelector('#hudWorldName')?.textContent?.trim() === '日出之国'
    && document.querySelector('#hudCoords')?.textContent?.trim() === `${x}, ${y}`
  ), persistedCoords, { timeout: 30_000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return assets.environment?.loading === 0
      && assets.environment?.real > 0
      && assets.render?.loading === 0
      && assets.render?.fallback === 0;
  }, undefined, { timeout: 90_000 });
  const restoredWorldState = await readWorldState(page);
  assert.ok(restoredWorldState.environment.real > 0);
  assert.equal(restoredWorldState.characterRender.fallback, 0);
  report.steps.reloginWorld = restoredWorldState;
  report.artifacts.restoredWorld = path.join(outputDir, 'client-entry-restored-world.png');
  await page.screenshot({ path: report.artifacts.restoredWorld });
  report.diagnostics.push(diagnostics);

  for (const entry of report.diagnostics) {
    assert.deepEqual(entry.consoleErrors, []);
    assert.deepEqual(entry.pageErrors, []);
    assert.deepEqual(entry.requestFailures, []);
    assert.deepEqual(entry.failedResponses, []);
  }
  assert.deepEqual(serverErrors, []);

  report.assertions = {
    accountRegistrationAndLoginWork: true,
    lobbyHasNoWorldDirectoryAndOnlyThreeStarterVillages: true,
    characterSelectionAndCreationUseSeparatePages: true,
    starterVillageDefaultsByRaceAndCanBeExplicitlyOverridden: true,
    creationStageLoadsRealModelEquipmentAndTerrain: true,
    femaleMageLegUnderlayAndOutfitOverlayRemainVisible: true,
    lobbyStageLoadsSelectedCharacterRealAppearance: true,
    characterCreatedInExplicitLantiVillage: true,
    characterCreationReturnsToLobbyAndResetsDraft: true,
    characterDeleteConfirmationRemovesRosterEntry: true,
    duplicateEntryClickOpensOnlyOneTicket: true,
    threeDWorldLoadsWithRealEnvironment: true,
    lobbyStageCtaEntersWorld: true,
    playerCanMoveInBrowser: true,
    movementUsesOriginal100SpeedWithoutTenHzStepping: true,
    clientPredictionUsesAuthoritativeTerrainForbiddenGrid: true,
    reconnectRestoresLastWorldAndCoordinates: true,
    browserAndServerDiagnosticsClean: true,
  };
  assert.equal(Object.values(report.assertions).every(Boolean), true);
  report.status = 'passed';
  await context.close();
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  const markdown = [
    '# 客户端账号、建角与重连浏览器验收',
    '',
    `- 状态：${report.status}`,
    `- 账号：\`${username}\``,
    `- 角色：\`${characterName}\``,
    `- 建角起点：显式选择日出之国 · 兰蒂（Zone 399）`,
    report.steps.characterPreviewStage
      ? `- 建角 3D 预览：模型 \`${report.steps.characterPreviewStage.modelId}\`，贴图 \`${report.steps.characterPreviewStage.textureStates}\``
      : '- 建角 3D 预览：未执行',
    report.steps.lobbyCharacterStage?.skinPixels
      ? `- 服饰叠层像素：腿部肤色采样 \`${report.steps.lobbyCharacterStage.skinPixels.legs.skinPixels}/${report.steps.lobbyCharacterStage.skinPixels.legs.totalPixels}\`，背景对照 \`${report.steps.lobbyCharacterStage.skinPixels.background.skinPixels}\``
      : '- 服饰叠层像素：未执行',
    report.steps.lobbyCharacterStage
      ? `- 大厅 3D 角色舞台：模型 \`${report.steps.lobbyCharacterStage.modelId}\`，持械网格 \`${report.steps.lobbyCharacterStage.attachmentMeshes}\``
      : '- 大厅 3D 角色舞台：未执行',
    report.steps.moved
      ? `- 移动实测：平均 \`${report.steps.moved.averageSpeed}\` 单位/秒，移动帧占比 \`${report.steps.moved.movingFrameRatio}\`，帧中位速度 \`${report.steps.moved.medianMovingFrameSpeed}\`，最大帧间隔 \`${report.steps.moved.rawMaxFrameGapMs}ms\``
      : '- 移动后坐标：未执行',
    report.steps.moved?.terrainCollisionUsable
      ? '- 客户端预测：已加载 `terrain-forbidden-rle-v1` 权威禁止格快照'
      : '- 客户端预测：未验证权威禁止格快照',
    report.steps.persistedAfterDisconnect
      ? `- 移动后下线坐标：\`${report.steps.persistedAfterDisconnect.coords.x}, ${report.steps.persistedAfterDisconnect.coords.y}\``
      : '- 移动后下线坐标：未执行',
    report.steps.characterDeletion
      ? `- 删除角色：\`#${report.steps.characterDeletion.deletedCharacterId}\`，剩余名册 \`${report.steps.characterDeletion.remainingNames.join('、')}\``
      : '- 删除角色：未执行',
    report.steps.reloginRoster
      ? `- 重新登录角色卡：${report.steps.reloginRoster.cardText}`
      : '- 重新登录角色卡：未执行',
    '',
    '## 断言',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 产物',
    '',
    ...Object.values(report.artifacts).map((file) => `- \`${path.basename(file)}\``),
    '',
  ].join('\n');
  fs.writeFileSync(reportMarkdownPath, markdown);
}

console.log(JSON.stringify({
  report: reportJsonPath,
  markdown: reportMarkdownPath,
  status: report.status,
  assertions: report.assertions,
  steps: report.steps,
}, null, 2));
