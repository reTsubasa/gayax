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
  if (expected.zone) assert.match(text, new RegExp(`Zone ${expected.zone}`));
  return { card, text: text.replace(/\s+/g, ' ').trim() };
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

async function moveUntilChanged(page, initialCoords) {
  for (const key of ['w', 'd', 's', 'a']) {
    await page.keyboard.down(key);
    await delay(700);
    await page.keyboard.up(key);
    await delay(250);
    const next = parseCoords(await page.locator('#hudCoords').textContent());
    if (next && (next.x !== initialCoords.x || next.y !== initialCoords.y)) {
      await delay(350);
      const settled = parseCoords(await page.locator('#hudCoords').textContent());
      return { key, coords: settled ?? next };
    }
  }
  throw new Error('角色在出生点附近尝试四向移动后坐标均未变化');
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
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  let page = await context.newPage();
  let diagnostics = attachDiagnostics(page);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#titleView').waitFor({ state: 'visible' });
  report.artifacts.title = path.join(outputDir, 'client-entry-title.png');
  await page.screenshot({ path: report.artifacts.title });

  await page.locator('#registerTab').click();
  await page.locator('#registerUsername').fill(username);
  await page.locator('#registerDisplayName').fill('客户端流程验收');
  await page.locator('#registerPassword').fill(password);
  await page.locator('#registerForm button[type="submit"]').click();
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('#characterRace option').first().waitFor({ state: 'attached' });

  assert.equal(await page.locator('#worldList').count(), 0);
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
  report.artifacts.lobby = path.join(outputDir, 'client-entry-lobby.png');
  await page.screenshot({ path: report.artifacts.lobby, fullPage: true });

  await page.locator('#characterForm button[type="submit"]').click();
  const createdCard = await waitForCharacterCard(page, {
    location: '上次下线：日出之国',
    zone: '399',
  });
  assert.match(createdCard.text, /\(3830, 1375\)/);
  assert.match(createdCard.text, /继续冒险/);
  const createdCharacterId = await createdCard.card.getAttribute('data-character-id');
  assert.ok(createdCharacterId);
  await page.waitForFunction(() => (
    document.querySelector('#characterStarterVillage')?.value === 'gerania-图本萨'
  ));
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
  report.steps.registeredAndCreated = {
    cardText: createdCard.text,
    spawnedState,
  };

  const initialCoords = parseCoords(spawnedState.coords);
  const movement = await moveUntilChanged(page, initialCoords);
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

  page = await context.newPage();
  diagnostics = attachDiagnostics(page);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const restoredCard = await waitForCharacterCard(page, {
    location: '上次下线：日出之国',
    zone: '399',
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
    zone: '399',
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
    starterVillageDefaultsByRaceAndCanBeExplicitlyOverridden: true,
    creationStageLoadsRealModelEquipmentAndTerrain: true,
    femaleMageLegUnderlayAndOutfitOverlayRemainVisible: true,
    lobbyStageLoadsSelectedCharacterRealAppearance: true,
    characterCreatedInExplicitLantiVillage: true,
    createdCharacterResetsManualStarterAndRefreshesPreview: true,
    duplicateEntryClickOpensOnlyOneTicket: true,
    threeDWorldLoadsWithRealEnvironment: true,
    lobbyStageCtaEntersWorld: true,
    playerCanMoveInBrowser: true,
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
      ? `- 移动后下线坐标：\`${report.steps.persistedAfterDisconnect?.coords.x ?? '—'}, ${report.steps.persistedAfterDisconnect?.coords.y ?? '—'}\``
      : '- 移动后坐标：未执行',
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
