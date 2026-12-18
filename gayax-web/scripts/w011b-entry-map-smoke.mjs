import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.resolve(
  process.env.GAYAX_W011B_OUTPUT_DIR
    ?? path.join(projectRoot, 'output', 'forward-rf-w011b-browser', 'final'),
);
const reportJsonPath = path.join(outputDir, 'w011b-entry-map-report.json');
const reportMarkdownPath = path.join(outputDir, 'w011b-entry-map-report.md');
const chromePath = process.env.GAYAX_CHROME_PATH
  ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const runId = Date.now().toString().slice(-8);
const username = `w011b${runId}`;
const password = 'W011B-Flow-2026!';
const storageKey = 'gayax-web-session-v1';
const mapPadding = 7;

const villageCases = [
  {
    name: '图本萨旅人',
    raceId: 1,
    raceKey: 'woden',
    villageId: 'gerania-图本萨',
    zoneId: '199',
    worldName: '北海之国',
    mapTitle: '图本萨',
    announcement: '进入图本萨地区。',
    coords: { x: 1038, y: 13036 },
    worldWidth: 10000,
    worldHeight: 20000,
    coverage: '0.625',
    coverageLabel: '区域地图 · 已绘制 62.5%',
  },
  {
    name: '维奥瓦旅人',
    raceId: 2,
    raceKey: 'pelithian',
    villageId: 'esfargo-维奥瓦',
    zoneId: '299',
    worldName: '辽野之国',
    mapTitle: '维奥瓦',
    announcement: '进入维奥瓦地区。',
    coords: { x: 18612, y: 8133 },
    worldWidth: 20000,
    worldHeight: 12000,
    coverage: '0.521',
    coverageLabel: '区域地图 · 已绘制 52.1%',
  },
  {
    name: '兰蒂旅人',
    raceId: 3,
    raceKey: 'elf',
    villageId: 'elrunie-兰蒂',
    zoneId: '399',
    worldName: '日出之国',
    mapTitle: '兰蒂',
    announcement: '进入兰蒂地区。',
    coords: { x: 3830, y: 1375 },
    worldWidth: 20000,
    worldHeight: 10000,
    coverage: '0.625',
    coverageLabel: '区域地图 · 已绘制 62.5%',
  },
];

fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  finishedAt: null,
  status: 'running',
  baseUrl: null,
  account: username,
  browser: chromePath,
  node: process.version,
  scope: {
    route: 'RF-W011B',
    evidence: ['E111', 'E105', 'E70', 'E67', 'E54'],
    browser: 'Chromium / hardware GPU',
    server: '127.0.0.1 temporary in-memory application',
  },
  steps: {},
  assertions: {},
  expectedErrors: {
    wrongPasswordLogin401: false,
    onlineCharacterDelete409: false,
  },
  diagnostics: [],
  serverErrors: [],
  openObservations: [],
  artifacts: {},
};

function attachDiagnostics(page, label) {
  const diagnostics = {
    page: label,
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
        path: new URL(response.url()).pathname,
        method: response.request().method(),
        status: response.status(),
      });
    }
  });
  report.diagnostics.push(diagnostics);
  return diagnostics;
}

function parseCoords(text) {
  const match = String(text).match(/^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}

function fitMapLayout({ canvasWidth, canvasHeight, worldWidth, worldHeight }) {
  const scale = Math.min(
    (canvasWidth - mapPadding * 2) / worldWidth,
    (canvasHeight - mapPadding * 2) / worldHeight,
  );
  const drawWidth = worldWidth * scale;
  const drawHeight = worldHeight * scale;
  return {
    scale,
    drawWidth,
    drawHeight,
    originX: (canvasWidth - drawWidth) / 2,
    originY: (canvasHeight - drawHeight) / 2,
  };
}

function projectMapPoint(x, y, item, canvasSize) {
  const layout = fitMapLayout({
    canvasWidth: canvasSize.canvasWidth ?? canvasSize.width,
    canvasHeight: canvasSize.canvasHeight ?? canvasSize.height,
    worldWidth: item.worldWidth,
    worldHeight: item.worldHeight,
  });
  return {
    x: layout.originX + (x / item.worldWidth) * layout.drawWidth,
    y: layout.originY + (y / item.worldHeight) * layout.drawHeight,
    layout,
  };
}

function angularDistance(first, second) {
  const delta = Math.atan2(Math.sin(first - second), Math.cos(first - second));
  return Math.abs(delta);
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
  return { status: response.status, data };
}

async function assertPlayerCopyClean(page, screenLabel) {
  const visibleText = await page.locator('body').innerText();
  assert.doesNotMatch(
    visibleText,
    /原版|证据|边界|反汇编|Mob #|Item #|IChar|skill_def|真实 3D|真实高程|旧版档案|Zone \d+|服务端|客户端/i,
    `${screenLabel} 仍向玩家显示内部术语`,
  );
  return true;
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
    const assets = JSON.parse(
      document.querySelector('#gameCanvas')?.dataset.characterAssets || '{}',
    );
    const announcement = document.querySelector('#zoneAnnouncement');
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
      arrowFrames: window.__zoneMapArrowFrames?.slice(-3) ?? [],
      mapImageLoads: window.__zoneMapImageLoads?.slice(-12) ?? [],
      environment: assets.environment ?? null,
      movement: assets.movement ?? null,
      portals: assets.portals ?? null,
      chat: document.querySelector('#chatMessages')?.innerText ?? '',
    };
  });
}

async function waitForZoneMap(page, item) {
  const expectedPoint = projectMapPoint(
    item.coords.x,
    item.coords.y,
    item,
    { width: 264, height: 148 },
  );
  await waitForWorld(page, item.worldName);
  await page.waitForFunction(({ title, layers, expectedX, expectedY }) => {
    const canvas = document.querySelector('#zoneMapCanvas');
    const loads = window.__zoneMapImageLoads ?? [];
    const latest = window.__zoneMapArrowFrames?.at(-1);
    return document.querySelector('#zoneMapTitle')?.textContent?.trim() === title
      && (window.__zoneMapArrowFrames?.length ?? 0) > 0
      && latest
      && Math.abs(latest.x - expectedX) < 0.05
      && Math.abs(latest.y - expectedY) < 0.05
      && loads.length >= layers;
  }, {
    title: item.mapTitle,
    layers: 5,
    expectedX: expectedPoint.x,
    expectedY: expectedPoint.y,
  }, { timeout: 60_000 });
}

async function leaveWorld(page) {
  await page.locator('#menuButton').click();
  await page.locator('#gameMenu').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('#menuLeave').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#gameView').waitFor({ state: 'hidden', timeout: 20_000 });
}

async function enterCharacter(page, name, expectedWorld = null) {
  const card = page.locator('#characterList .character-card').filter({
    hasText: name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  const characterId = await card.getAttribute('data-character-id');
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 20_000 });
  if (expectedWorld) await waitForWorld(page, expectedWorld);
  return { card, characterId };
}

async function clearMapCapture(page) {
  await page.evaluate(() => {
    window.__zoneMapArrowFrames.length = 0;
    window.__zoneMapImageLoads.length = 0;
  });
}

function classifyDiagnostics(diagnostics, expectedDeleteCharacterId) {
  const expectedResponses = [];
  const unexpectedResponses = [];
  for (const entry of diagnostics.failedResponses) {
    const isWrongLogin = entry.method === 'POST'
      && entry.path === '/api/login'
      && entry.status === 401;
    const isOnlineDelete = entry.method === 'DELETE'
      && entry.path === `/api/characters/${expectedDeleteCharacterId}`
      && entry.status === 409;
    if (isWrongLogin || isOnlineDelete) expectedResponses.push(entry);
    else unexpectedResponses.push(entry);
  }
  const allowedConsoleErrors = diagnostics.consoleErrors.filter((text) => (
    /Failed to load resource: the server responded with a status of (401|409)/i.test(text)
  ));
  const unexpectedConsoleErrors = diagnostics.consoleErrors.filter(
    (text) => !allowedConsoleErrors.includes(text),
  );
  return {
    ...diagnostics,
    expectedResponses,
    unexpectedResponses,
    allowedConsoleErrors,
    unexpectedConsoleErrors,
  };
}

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
let baseUrl = null;
let browser = null;
let context = null;
let rosterRows = [];

try {
  const address = await app.listen(0, '127.0.0.1');
  baseUrl = `http://127.0.0.1:${address.port}`;
  report.baseUrl = baseUrl;
  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });
  context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  attachDiagnostics(page, 'primary');
  await page.addInitScript(() => {
    const frames = [];
    const imageLoads = [];
    let pendingPoint = null;
    const translate = CanvasRenderingContext2D.prototype.translate;
    const rotate = CanvasRenderingContext2D.prototype.rotate;
    CanvasRenderingContext2D.prototype.translate = function translatePatched(x, y) {
      if (this.canvas?.id === 'zoneMapCanvas') pendingPoint = { x, y };
      return translate.call(this, x, y);
    };
    CanvasRenderingContext2D.prototype.rotate = function rotatePatched(angle) {
      if (this.canvas?.id === 'zoneMapCanvas') {
        frames.push({
          x: pendingPoint?.x ?? null,
          y: pendingPoint?.y ?? null,
          angle,
          at: performance.now(),
        });
        if (frames.length > 360) frames.splice(0, frames.length - 360);
      }
      return rotate.call(this, angle);
    };
    const NativeImage = window.Image;
    function TrackedImage(...args) {
      const image = new NativeImage(...args);
      const record = (status) => {
        const source = image.currentSrc || image.src || '';
        if (source.includes('/api/client-map/assets/base')) {
          imageLoads.push({ source, status, at: performance.now() });
          if (imageLoads.length > 120) imageLoads.splice(0, imageLoads.length - 120);
        }
      };
      image.addEventListener('load', () => record('loaded'));
      image.addEventListener('error', () => record('failed'));
      return image;
    }
    TrackedImage.prototype = NativeImage.prototype;
    Object.setPrototypeOf(TrackedImage, NativeImage);
    window.Image = TrackedImage;
    window.__zoneMapArrowFrames = frames;
    window.__zoneMapImageLoads = imageLoads;
  });

  const requestBodies = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/api/characters')) {
      requestBodies.push(request.postDataJSON());
    }
  });

  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#titleView').waitFor({ state: 'visible' });
  report.steps.title = {
    title: await page.title(),
    copyClean: await assertPlayerCopyClean(page, '标题页'),
  };

  await page.locator('#registerTab').click();
  await page.locator('#registerUsername').fill(username);
  await page.locator('#registerDisplayName').fill('W011B验收者');
  await page.locator('#registerPassword').fill(password);
  await page.locator('#registerForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#logoutButton').click();
  await page.locator('#titleView').waitFor({ state: 'visible' });

  await page.locator('#loginUsername').fill(username);
  await page.locator('#loginPassword').fill('deliberately-wrong');
  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForFunction(() => (
    document.querySelector('#toast')?.classList.contains('is-visible')
    && document.querySelector('#toast')?.textContent?.includes('账号或密码错误')
  ), undefined, { timeout: 10_000 });
  const wrongLogin = {
    toast: await page.locator('#toast').textContent(),
    titleStillVisible: await page.locator('#titleView').isVisible(),
    passwordValue: await page.locator('#loginPassword').inputValue(),
  };
  assert.equal(wrongLogin.titleStillVisible, true);
  assert.match(wrongLogin.toast, /账号或密码错误/);
  report.steps.wrongLogin = wrongLogin;
  report.expectedErrors.wrongPasswordLogin401 = true;
  report.artifacts.wrongLogin = path.join(outputDir, 'w011b-login-error.png');
  await page.screenshot({ path: report.artifacts.wrongLogin });

  await page.locator('#loginPassword').fill(password);
  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const sessionToken = await page.evaluate((key) => localStorage.getItem(key), storageKey);
  assert.ok(sessionToken, '登录后应写入会话 token');
  report.steps.loginRecovery = {
    recoveredAfterWrongPassword: true,
    sessionTokenPresent: true,
    lobbyCopyClean: await assertPlayerCopyClean(page, '大堂'),
  };

  await page.locator('#openCharacterCreate').click();
  await page.locator('#characterCreateView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#characterRace option').first().waitFor({ state: 'attached' });
  const creatorOptions = await page.evaluate(() => {
    const options = (selector) => [...document.querySelectorAll(selector)].map((node) => ({
      value: node.value,
      text: node.textContent.trim(),
    }));
    return {
      races: options('#characterRace option'),
      classes: options('#characterClass option'),
      genders: options('#characterGender option'),
      starterVillages: options('#characterStarterVillage option'),
    };
  });
  assert.equal(creatorOptions.races.length, 8);
  assert.equal(creatorOptions.classes.length, 8);
  assert.equal(creatorOptions.genders.length, 3);
  assert.equal(creatorOptions.starterVillages.length, 3);
  report.steps.creatorOptions = {
    raceCount: creatorOptions.races.length,
    classCount: creatorOptions.classes.length,
    genderCount: creatorOptions.genders.length,
    starterVillageCount: creatorOptions.starterVillages.length,
    raceLabels: creatorOptions.races.map((option) => option.text),
    classLabels: creatorOptions.classes.map((option) => option.text),
  };

  const createdCases = [];
  for (const [index, item] of villageCases.entries()) {
    if (index > 0) {
      await page.locator('#openCharacterCreate').click();
      await page.locator('#characterCreateView').waitFor({
        state: 'visible',
        timeout: 20_000,
      });
      await page.locator('#characterRace option').first().waitFor({
        state: 'attached',
        timeout: 10_000,
      });
    }
    const requestStart = requestBodies.length;
    await page.locator('#characterRace').selectOption(String(item.raceId));
    await page.waitForFunction((village) => (
      document.querySelector('#characterStarterVillage')?.value === village
    ), item.villageId, { timeout: 10_000 });
    await page.locator('#characterClass').selectOption('6');
    await page.locator('#characterGender').selectOption('2');
    await page.locator('#characterName').fill(item.name);
    await waitForStage(page, '#characterPreviewCanvas', { worldId: item.zoneId });
    const defaultVillage = await page.locator('#characterStarterVillage').inputValue();
    const note = (await page.locator('#characterStarterNote').textContent())
      .replace(/\s+/g, ' ').trim();
    const previewMeta = (await page.locator('#characterPreviewMeta').textContent())
      .replace(/\s+/g, ' ').trim();
    const vocabulary = await page.evaluate(() => ({
      raceLabel: document.querySelector('#characterRace')
        ?.selectedOptions?.[0]?.textContent?.trim() ?? '',
      classLabel: document.querySelector('#characterClass')
        ?.selectedOptions?.[0]?.textContent?.trim() ?? '',
      originTitle: document.querySelector('#characterOriginLore')?.getAttribute('title') ?? '',
      originText: document.querySelector('#characterOriginLore')?.textContent?.trim() ?? '',
      loadoutText: document.querySelector('#characterLoadoutPreview')?.textContent?.trim() ?? '',
      loadoutTitle: document.querySelector('#characterLoadoutPreview')?.getAttribute('title') ?? '',
    }));
    const previewStage = await waitForStage(page, '#characterPreviewCanvas', {
      worldId: item.zoneId,
    });
    assert.equal(defaultVillage, item.villageId);
    assert.match(note, new RegExp(`已选 .*${item.mapTitle}`));
    assert.equal(previewStage.fallback, 0);
    assert.equal(previewStage.loading, 0);
    assert.ok(previewStage.real > 0);
    assert.match(previewStage.modelId, /^p\d{4}$/);
    assert.ok(previewStage.attachmentMeshes > 0);
    assert.match(previewStage.attachmentStates, /ready:\d+/);
    assert.match(previewStage.textureStates, /ready:\d+/);
    assert.doesNotMatch(previewStage.textureStates, /(?:error|loading|fallback)/i);
    const previewCopyClean = await assertPlayerCopyClean(page, `${item.mapTitle}建角页`);
    const previewArtifact = path.join(
      outputDir,
      `w011b-create-${item.zoneId}.png`,
    );
    await page.screenshot({ path: previewArtifact });
    report.artifacts[`create${item.zoneId}`] = previewArtifact;

    await page.waitForFunction(() => (
      document.querySelector('#characterForm button[type="submit"]')?.disabled === false
    ), undefined, { timeout: 20_000 });
    await page.locator('#characterForm button[type="submit"]').click();
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#characterCreateView').waitFor({ state: 'hidden', timeout: 20_000 });
    assert.equal(requestBodies.length, requestStart + 1);
    const requestBody = requestBodies.at(-1);
    assert.equal(requestBody.name, item.name);
    assert.equal(requestBody.raceId, item.raceId);
    assert.equal(requestBody.classId, 6);
    assert.equal(requestBody.genderId, 2);
    assert.equal(requestBody.starterVillageId, item.villageId);
    assert.equal(
      Object.values(requestBody.statAllocation).reduce(
        (total, value) => total + Number(value),
        0,
      ),
      30,
    );
    for (const forbidden of ['worldId', 'x', 'y', 'spawn', 'coordinates']) {
      assert.equal(
        Object.prototype.hasOwnProperty.call(requestBody, forbidden),
        false,
        `建角请求不应携带 ${forbidden}`,
      );
    }
    const card = page.locator('#characterList .character-card').filter({
      hasText: item.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 15_000 });
    createdCases.push({
      ...item,
      characterId: await card.getAttribute('data-character-id'),
      defaultVillage,
      note,
      previewMeta,
      vocabulary,
      previewStage,
      previewCopyClean,
      requestBody,
    });
  }

  assert.equal(requestBodies.length, 3);
  const rosterAfterCreate = await api('/api/characters', { token: sessionToken });
  assert.equal(rosterAfterCreate.status, 200);
  assert.equal(rosterAfterCreate.data.characters.length, 3);
  rosterRows = [];
  for (const item of createdCases) {
    const persisted = rosterAfterCreate.data.characters.find(
      (character) => character.name === item.name,
    );
    assert.ok(persisted, `名册应包含 ${item.name}`);
    assert.equal(String(persisted.id), item.characterId);
    assert.equal(persisted.worldId, item.zoneId);
    assert.equal(Math.round(persisted.x), item.coords.x);
    assert.equal(Math.round(persisted.y), item.coords.y);
    assert.ok(Math.hypot(
      persisted.x - item.coords.x,
      persisted.y - item.coords.y,
    ) < 1);
    assert.equal(persisted.race.id, item.raceId);
    assert.equal(persisted.class.id, 6);
    assert.equal(persisted.origin.realmId, item.raceId);
    assert.equal(persisted.origin.raceRealmId, item.raceId);
    assert.equal(persisted.origin.starterVillage.id, item.villageId);
    rosterRows.push({
      id: persisted.id,
      name: persisted.name,
      zoneId: persisted.worldId,
      coords: { x: persisted.x, y: persisted.y },
      origin: persisted.origin,
    });
  }
  report.steps.uiCharacterCreation = {
    requestCount: requestBodies.length,
    rosterRows,
    cases: createdCases.map((item) => ({
      name: item.name,
      raceId: item.raceId,
      defaultVillage: item.defaultVillage,
      note: item.note,
      previewMeta: item.previewMeta,
      previewStage: item.previewStage,
      vocabulary: item.vocabulary,
      previewCopyClean: item.previewCopyClean,
    })),
  };

  const rawKeyPattern = /\b(woden|pelithian|elf|wizard)\b/i;
  const englishLoadoutPresent = createdCases.some((item) => (
    /\b[A-Za-z][A-Za-z'-]{2,}\b/.test(item.vocabulary.loadoutText)
  ));
  if (
    rawKeyPattern.test(createdCases[0].vocabulary.raceLabel)
    || rawKeyPattern.test(createdCases[0].vocabulary.classLabel)
    || rawKeyPattern.test(createdCases[0].vocabulary.originTitle)
    || englishLoadoutPresent
  ) {
    report.openObservations.push({
      id: 'W011B-OBS-01',
      severity: 'player-vocabulary-gap',
      status: 'open-evidence-gap',
      summary: '建角页向玩家显示原始 race/class key，默认装备摘要还出现英文条目名；因缺少原版对应屏逐项文案，本轮不猜改。',
      evidence: {
        raceLabel: createdCases[0].vocabulary.raceLabel,
        classLabel: createdCases[0].vocabulary.classLabel,
        originTitle: createdCases[0].vocabulary.originTitle,
        loadoutText: createdCases[0].vocabulary.loadoutText,
        loadoutTitle: createdCases[0].vocabulary.loadoutTitle,
      },
    });
  }

  report.steps.zoneRuns = {};
  let movingObservation = null;
  let drawerObservation = null;
  let travelObservation = null;
  for (const [index, item] of createdCases.entries()) {
    await clearMapCapture(page);
    await enterCharacter(page, item.name, item.worldName);
    await waitForZoneMap(page, item);
    await page.waitForFunction(({ title, announcement }) => (
      document.querySelector('#zoneMapTitle')?.textContent?.trim() === title
      && document.querySelector('#zoneAnnouncement')?.textContent?.trim() === announcement
    ), { title: item.mapTitle, announcement: item.announcement }, { timeout: 20_000 });
    const state = await readZoneMapState(page);
    const coords = parseCoords(state.coords);
    const expectedPoint = projectMapPoint(
      item.coords.x,
      item.coords.y,
      item,
      state.canvas,
    );
    const arrow = state.arrowFrames.at(-1);
    const loadedMapImages = state.mapImageLoads.filter((entry) => entry.status === 'loaded');
    const failedMapImages = state.mapImageLoads.filter((entry) => entry.status === 'failed');
    const aria = `当前区域主地图：${item.mapTitle}。${item.coverageLabel}。`;
    assert.deepEqual(coords, item.coords);
    assert.equal(state.world, item.worldName);
    assert.equal(state.title, item.mapTitle);
    assert.equal(state.source, item.coverageLabel);
    assert.equal(state.aria, aria);
    assert.equal(state.coverage, item.coverage);
    assert.equal(state.layers, 5);
    assert.equal(state.fallback, 'true');
    assert.equal(state.canvas.width, 264);
    assert.equal(state.canvas.height, 148);
    assert.ok(state.canvas.opaqueSamples > 0);
    assert.ok(state.canvas.uniqueQuantizedColors > 8);
    assert.equal(state.announcement, item.announcement);
    assert.equal(state.announcementZone, item.zoneId);
    assert.equal(state.announcementMode, 'initial');
    assert.equal(state.environment.loading, 0);
    assert.ok(state.environment.real > 0);
    assert.equal(state.movement.speed, 10);
    assert.equal(state.movement.terrainCollision.usable, true);
    assert.equal(state.movement.terrainCollision.mapWidth, item.worldWidth);
    assert.equal(state.movement.terrainCollision.mapHeight, item.worldHeight);
    assert.equal(loadedMapImages.length, 5);
    assert.equal(failedMapImages.length, 0);
    assert.ok(Number.isFinite(arrow?.x) && Number.isFinite(arrow?.y));
    assert.ok(Math.abs(arrow.x - expectedPoint.x) < 0.05);
    assert.ok(Math.abs(arrow.y - expectedPoint.y) < 0.05);
    assert.ok(
      Math.abs(
        arrow.y - (expectedPoint.layout.originY
          + (1 - item.coords.y / item.worldHeight) * expectedPoint.layout.drawHeight),
      ) > 0.5,
      'Y-down 投影应与常规 Y-up 对照点区分',
    );
    assert.equal(
      await assertPlayerCopyClean(page, `${item.mapTitle}世界`),
      true,
    );
    const artifact = path.join(outputDir, `w011b-zone-${item.zoneId}.png`);
    await page.screenshot({ path: artifact });
    report.artifacts[`zone${item.zoneId}`] = artifact;
    report.steps.zoneRuns[item.zoneId] = {
      character: item.name,
      state,
      expectedProjection: expectedPoint,
      arrowProjectionError: {
        x: arrow.x - expectedPoint.x,
        y: arrow.y - expectedPoint.y,
      },
      loadedMapImages,
      failedMapImages,
    };

    if (item.zoneId !== '399') {
      await leaveWorld(page);
      continue;
    }

    await page.bringToFront();
    await page.evaluate(() => {
      document.activeElement?.blur?.();
      window.focus();
    });
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(({ startX, startY }) => {
        const movement = JSON.parse(
          document.querySelector('#gameCanvas')?.dataset.characterAssets || '{}',
        ).movement;
        const latest = window.__zoneMapArrowFrames?.at(-1);
        return movement
          && Math.hypot(movement.visualX - startX, movement.visualY - startY) > 5
          && latest
          && Math.abs(latest.angle) > 0.1;
      }, {
        startX: item.coords.x,
        startY: item.coords.y,
      }, { timeout: 10_000 });
      const moving = await readZoneMapState(page);
      const movingArrow = moving.arrowFrames.at(-1);
      const dx = moving.movement.visualX - item.coords.x;
      const dy = moving.movement.visualY - item.coords.y;
      const expectedAngle = Math.atan2(dx, -dy);
      const expectedMovingPoint = projectMapPoint(
        moving.movement.visualX,
        moving.movement.visualY,
        item,
        moving.canvas,
      );
      assert.ok(Number.isFinite(movingArrow.angle));
      assert.ok(angularDistance(movingArrow.angle, expectedAngle) < 0.25);
      assert.ok(Math.hypot(movingArrow.x - arrow.x, movingArrow.y - arrow.y) > 0.01);
      assert.ok(Math.abs(movingArrow.x - expectedMovingPoint.x) < 1.5);
      assert.ok(Math.abs(movingArrow.y - expectedMovingPoint.y) < 1.5);
      assert.equal(
        Math.sign(movingArrow.y - arrow.y),
        Math.sign(moving.movement.visualY - item.coords.y),
      );
      assert.equal(
        Math.sign(movingArrow.x - arrow.x),
        Math.sign(moving.movement.visualX - item.coords.x),
      );
      const movingArtifact = path.join(outputDir, 'w011b-zone-399-moving.png');
      await page.screenshot({ path: movingArtifact });
      report.artifacts.zone399Moving = movingArtifact;
      movingObservation = {
        initialCoords: item.coords,
        visualCoords: {
          x: moving.movement.visualX,
          y: moving.movement.visualY,
        },
        initialPoint: { x: arrow.x, y: arrow.y },
        movingPoint: { x: movingArrow.x, y: movingArrow.y },
        expectedMovingPoint,
        expectedAngle,
        actualAngle: movingArrow.angle,
        angularError: angularDistance(movingArrow.angle, expectedAngle),
      };
      report.steps.zoneMapMovement = movingObservation;
    } finally {
      await page.keyboard.up('w');
    }

    await page.locator('#zoneMapOpenButton').click();
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 5_000 });
    const drawer = await page.evaluate(() => ({
      title: document.querySelector('#utilityDrawerTitle')?.textContent?.trim() ?? '',
      kicker: document.querySelector('#utilityDrawerKicker')?.textContent?.trim() ?? '',
      bodyText: document.querySelector('#utilityDrawerBody')?.innerText
        ?.replace(/\s+/g, ' ').trim() ?? '',
      neighbors: [...document.querySelectorAll('[data-travel-world]')].map((node) => ({
        world: node.dataset.travelWorld,
        text: node.textContent.trim(),
        disabled: node.disabled,
      })),
      starterCards: [...document.querySelectorAll('.starter-country-card')].map(
        (node) => node.innerText.replace(/\s+/g, ' ').trim(),
      ),
      activePanel: document.querySelector('#utilityDrawer')?.dataset.activePanel ?? '',
      expanded: document.querySelector('#zoneMapOpenButton')
        ?.getAttribute('aria-expanded') ?? '',
      activeElement: document.activeElement?.id
        ?? document.activeElement?.tagName?.toLowerCase()
        ?? '',
    }));
    assert.equal(drawer.title, '世界地图');
    assert.equal(drawer.kicker, 'WORLD MAP');
    assert.equal(drawer.activePanel, 'world');
    assert.equal(drawer.expanded, 'true');
    assert.deepEqual(
      drawer.neighbors.map((entry) => entry.world).sort(),
      ['299', '320', '321', '322', '499'].sort(),
    );
    assert.equal(drawer.neighbors.every((entry) => entry.disabled === false), true);
    assert.deepEqual(drawer.starterCards, [
      '北海之国 · 图本萨 三国新手出生地',
      '辽野之国 · 维奥瓦 三国新手出生地',
      '日出之国 · 兰蒂 三国新手出生地',
    ]);
    assert.match(drawer.bodyText, /5 条相邻路线/);
    assert.match(drawer.bodyText, /三国新手村/);
    const drawerArtifact = path.join(outputDir, 'w011b-world-drawer-399.png');
    await page.screenshot({ path: drawerArtifact });
    report.artifacts.worldDrawer = drawerArtifact;

    await page.keyboard.press('Escape');
    await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 5_000 });
    const expandedAfterEscape = await page.locator('#zoneMapOpenButton')
      .getAttribute('aria-expanded');
    assert.equal(expandedAfterEscape, 'false');

    await page.keyboard.press('m');
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 5_000 });
    const titleViaM = await page.locator('#utilityDrawerTitle').textContent();
    assert.equal(titleViaM.trim(), '世界地图');
    await page.keyboard.press('m');
    await page.locator('#utilityDrawer').waitFor({ state: 'hidden', timeout: 5_000 });
    const expandedAfterToggle = await page.locator('#zoneMapOpenButton')
      .getAttribute('aria-expanded');
    assert.equal(expandedAfterToggle, 'false');

    await page.keyboard.press('m');
    await page.locator('#utilityDrawer').waitFor({ state: 'visible', timeout: 5_000 });
    drawerObservation = {
      openedByButton: true,
      closedByEscape: true,
      openedByM: true,
      toggledClosedByM: true,
      ...drawer,
    };
    report.steps.worldMapDrawer = drawerObservation;

    const travelButton = page.locator('[data-travel-world="321"]');
    await travelButton.waitFor({ state: 'visible', timeout: 5_000 });
    assert.equal(await travelButton.isEnabled(), true);
    await travelButton.click();
    await page.waitForFunction(() => (
      document.querySelector('#hudWorldName')?.textContent?.trim() === '水牢'
      && document.querySelector('#zoneMapTitle')?.textContent?.trim() === '水牢'
      && document.querySelector('#zoneAnnouncement')?.dataset.zoneId === '321'
      && document.querySelector('#zoneAnnouncement')?.dataset.mode === 'travel'
    ), undefined, { timeout: 90_000 });
    await waitForWorld(page, '水牢');
    const waterExpectedPoint = projectMapPoint(
      4612,
      1814,
      {
        worldWidth: 5000,
        worldHeight: 5000,
      },
      { width: 264, height: 148 },
    );
    await page.waitForFunction(({ expectedX, expectedY }) => {
      const latest = window.__zoneMapArrowFrames?.at(-1);
      return latest
        && Math.abs(latest.x - expectedX) < 0.05
        && Math.abs(latest.y - expectedY) < 0.05;
    }, {
      expectedX: waterExpectedPoint.x,
      expectedY: waterExpectedPoint.y,
    }, { timeout: 30_000 });
    const water = await readZoneMapState(page);
    const waterArrow = water.arrowFrames.at(-1);
    assert.equal(water.title, '水牢');
    assert.equal(water.coords, '4612, 1814');
    assert.equal(water.source, '区域地形图');
    assert.equal(water.coverage, '0.000');
    assert.equal(water.layers, 0);
    assert.equal(water.fallback, 'true');
    assert.equal(water.aria, '当前区域主地图：水牢。区域地形图。');
    assert.equal(water.announcement, '进入水牢地区。');
    assert.equal(water.announcementZone, '321');
    assert.equal(water.announcementMode, 'travel');
    assert.match(water.chat, /进入水牢地区。/);
    assert.equal(water.environment.loading, 0);
    assert.ok(water.canvas.uniqueQuantizedColors > 8);
    assert.ok(Math.abs(waterArrow.x - waterExpectedPoint.x) < 0.05);
    assert.ok(Math.abs(waterArrow.y - waterExpectedPoint.y) < 0.05);
    assert.equal(await assertPlayerCopyClean(page, '水牢世界'), true);
    const waterArtifact = path.join(outputDir, 'w011b-zone-321.png');
    await page.screenshot({ path: waterArtifact });
    report.artifacts.zone321 = waterArtifact;
    travelObservation = {
      world: water.world,
      coords: water.coords,
      title: water.title,
      source: water.source,
      aria: water.aria,
      coverage: water.coverage,
      layers: water.layers,
      fallback: water.fallback,
      announcement: water.announcement,
      announcementZone: water.announcementZone,
      announcementMode: water.announcementMode,
      chat: water.chat,
      arrowProjectionError: {
        x: waterArrow.x - waterExpectedPoint.x,
        y: waterArrow.y - waterExpectedPoint.y,
      },
    };
    report.steps.zoneTravel = travelObservation;
    await leaveWorld(page);
    break;
  }

  assert.ok(movingObservation);
  assert.ok(drawerObservation);
  assert.ok(travelObservation);
  report.openObservations.push({
    id: 'W011B-OBS-02',
    severity: 'heading-projection-open',
    status: 'needs-original-map-evidence',
    summary: '静止时初始地图箭头固定向上，服务端 CreateLocID heading 仅用于 3D 朝向；缺少原版主地图是否投影初始朝向的证据，本轮不猜改。',
    evidence: {
      initialArrowAngle: report.steps.zoneRuns['399'].state.arrowFrames.at(-1)?.angle ?? null,
      movingArrowAngle: movingObservation.actualAngle,
    },
  });

  const page2 = await context.newPage();
  attachDiagnostics(page2, 'secondary');
  await page2.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page2.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const deleteTarget = createdCases[2];
  const onlineCard = page2.locator('#characterList .character-card').filter({
    hasText: deleteTarget.name,
  }).first();
  await onlineCard.waitFor({ state: 'visible', timeout: 15_000 });
  await onlineCard.locator('.delete-character-button').click();
  await page2.locator('#deleteCharacterDialog').waitFor({ state: 'visible', timeout: 5_000 });
  const deleteMeta = (await page2.locator('#deleteCharacterMeta').textContent())
    .replace(/\s+/g, ' ').trim();
  assert.match(deleteMeta, /Lv\.\d+/);
  assert.match(deleteMeta, /水牢/);

  await enterCharacter(page, deleteTarget.name, '水牢');
  await page2.locator('#confirmDeleteCharacter').click();
  await page2.waitForFunction(() => (
    document.querySelector('#deleteCharacterError')?.hidden === false
  ), undefined, { timeout: 10_000 });
  const onlineDeleteError = {
    dialogError: (await page2.locator('#deleteCharacterError').textContent()).trim(),
    characterStillVisible: await onlineCard.isVisible(),
    dialogOpen: await page2.locator('#deleteCharacterDialog').evaluate((dialog) => dialog.open),
    confirmDisabled: await page2.locator('#confirmDeleteCharacter').isDisabled(),
    meta: deleteMeta,
  };
  assert.equal(onlineDeleteError.dialogError, '该角色正在世界中在线，请先退出游戏再删除');
  assert.equal(onlineDeleteError.characterStillVisible, true);
  assert.equal(onlineDeleteError.dialogOpen, true);
  assert.equal(onlineDeleteError.confirmDisabled, false);
  const onlineDeleteArtifact = path.join(outputDir, 'w011b-delete-online-error.png');
  await page2.screenshot({ path: onlineDeleteArtifact });
  report.artifacts.onlineDeleteError = onlineDeleteArtifact;
  report.steps.onlineDeleteRejected = onlineDeleteError;
  report.expectedErrors.onlineCharacterDelete409 = true;

  await leaveWorld(page);
  await page2.locator('#confirmDeleteCharacter').click();
  await onlineCard.waitFor({ state: 'detached', timeout: 15_000 });
  await page2.locator('#deleteCharacterDialog')
    .waitFor({ state: 'hidden', timeout: 5_000 });
  const remainingCardNames = await page2.locator('#characterList .character-card')
    .evaluateAll((cards) => cards.map((card) => (
      card.querySelector('h3')?.textContent?.trim() ?? card.textContent.trim()
    )));
  assert.equal(remainingCardNames.length, 2);
  const rosterAfterDelete = await api('/api/characters', { token: sessionToken });
  assert.equal(rosterAfterDelete.status, 200);
  assert.equal(rosterAfterDelete.data.characters.length, 2);
  assert.deepEqual(
    rosterAfterDelete.data.characters.map((character) => character.name).sort(),
    createdCases.slice(0, 2).map((item) => item.name).sort(),
  );
  const deleteFinalArtifact = path.join(outputDir, 'w011b-lobby-after-delete.png');
  await page2.screenshot({ path: deleteFinalArtifact });
  report.artifacts.lobbyAfterDelete = deleteFinalArtifact;
  report.steps.onlineDeleteCompleted = {
    deletedCharacterId: deleteTarget.characterId,
    deletedCharacterName: deleteTarget.name,
    remainingCardNames,
    remainingApiNames: rosterAfterDelete.data.characters.map((character) => character.name),
  };

  const classified = report.diagnostics.map((entry) => (
    classifyDiagnostics(entry, deleteTarget.characterId)
  ));
  report.diagnostics = classified;
  for (const entry of classified) {
    assert.deepEqual(entry.pageErrors, []);
    assert.deepEqual(entry.requestFailures, []);
    assert.deepEqual(entry.unexpectedResponses, []);
    assert.deepEqual(entry.unexpectedConsoleErrors, []);
  }
  const allExpectedResponses = classified.flatMap((entry) => entry.expectedResponses);
  assert.equal(
    allExpectedResponses.filter((entry) => entry.path === '/api/login' && entry.status === 401)
      .length,
    1,
  );
  assert.equal(
    allExpectedResponses.filter((entry) => (
      entry.path === `/api/characters/${deleteTarget.characterId}`
      && entry.status === 409
    )).length,
    1,
  );
  const allAllowedConsole = classified.flatMap((entry) => entry.allowedConsoleErrors);
  assert.equal(allAllowedConsole.length, 2);
  assert.equal(allAllowedConsole.some((text) => text.includes('401')), true);
  assert.equal(allAllowedConsole.some((text) => text.includes('409')), true);
  assert.deepEqual(serverErrors, []);
  report.serverErrors = [...serverErrors];

  report.assertions = {
    wrongPasswordShowsErrorAndKeepsTitlePage: true,
    correctPasswordCanRecoverAfterWrongAttempt: true,
    characterCreatorExposesEightRacesEightClassesThreeStarterVillages: true,
    uiRaceDefaultsMapToOneOfThreeStarterVillages: true,
    uiCreateRequestsOmitClientWorldAndCoordinates: true,
    threeCreatedCharactersPersistExpectedZoneOriginAndSpawn: true,
    previews199299399LoadRealModelEquipmentAndTerrain: true,
    allThreeStarterVillagesEnterWorldAtExpectedCoordinates: true,
    zoneMap199299399ShowExpectedCoverageLayersAndYDownProjection: true,
    zoneMapArrowRotatesAndMovesWithPlayerDirection: true,
    worldMapDrawerOpensByButtonAndMWithFiveNeighborsAndThreeVillages: true,
    drawerClosesByEscapeAndMToggle: true,
    adjacentTravel399To321ReloadsMapAnnouncementAndChat: true,
    onlineCharacterDeleteReturns409AndKeepsCharacter: true,
    offlineRetryDeletesCharacterAndRefreshesRoster: true,
    expected401And409AreClassifiedWithoutMaskingOtherDiagnostics: true,
    browserAndServerDiagnosticsCleanApartFromExpectedErrors: true,
  };
  assert.equal(Object.values(report.assertions).every(Boolean), true);
  report.status = 'passed';
  await context.close();
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  throw error;
} finally {
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  report.serverErrors = [...serverErrors];
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  const markdown = [
    '# RF-W011B 登录、建删角与 Zone 主地图扩展浏览器验收',
    '',
    `- 状态：\`${report.status}\``,
    `- 账号：\`${username}\``,
    `- 时间：\`${report.startedAt}\` → \`${report.finishedAt ?? '-'}\``,
    `- 临时服务：\`${baseUrl ?? '-'}\``,
    `- 三村落库：${rosterRows?.map((row) => (
      `\`${row.zoneId}\` (${row.coords.x}, ${row.coords.y})`
    )).join('；') || '未完成'}`,
    report.steps.zoneMapMovement
      ? `- 399 移动箭头：角度 \`${report.steps.zoneMapMovement.actualAngle}\`（预期 \`${report.steps.zoneMapMovement.expectedAngle}\`），画布点 \`(${report.steps.zoneMapMovement.initialPoint.x.toFixed(3)}, ${report.steps.zoneMapMovement.initialPoint.y.toFixed(3)}) → (${report.steps.zoneMapMovement.movingPoint.x.toFixed(3)}, ${report.steps.zoneMapMovement.movingPoint.y.toFixed(3)})\``
      : '- 399 移动箭头：未完成',
    report.steps.worldMapDrawer
      ? `- 世界地图抽屉：${report.steps.worldMapDrawer.neighbors.length} 条邻路、${report.steps.worldMapDrawer.starterCards.length} 张三国村卡；按钮、Escape、M 开关均验证`
      : '- 世界地图抽屉：未完成',
    report.steps.zoneTravel
      ? `- 399→321：\`${report.steps.zoneTravel.world}\` \`${report.steps.zoneTravel.coords}\`，播报 \`${report.steps.zoneTravel.announcement}\``
      : '- 399→321：未完成',
    report.steps.onlineDeleteCompleted
      ? `- 删角：在线 409 后离开再删除 \`#${report.steps.onlineDeleteCompleted.deletedCharacterId}\`，剩余 \`${report.steps.onlineDeleteCompleted.remainingApiNames.join('、')}\``
      : '- 删角：未完成',
    '',
    '## 断言',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 预期错误分类',
    '',
    `- 错误密码登录 401：\`${report.expectedErrors.wrongPasswordLogin401}\``,
    `- 在线删角 409：\`${report.expectedErrors.onlineCharacterDelete409}\``,
    '- 未预期响应、未预期 console error、page error、request failure 与 server error 均须为空。',
    '',
    '## 开放观察',
    '',
    ...(report.openObservations.length
      ? report.openObservations.map((entry) => `- \`${entry.id}\`：${entry.summary}`)
      : ['- 无']),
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
  openObservations: report.openObservations,
}, null, 2));
