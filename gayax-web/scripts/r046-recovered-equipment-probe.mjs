import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createApplication } from '../src/server.js';

const outputDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'output',
  'playwright',
);
const reportJsonPath = path.join(
  outputDir,
  'r046-recovered-equipment-probe-report.json',
);
const reportMarkdownPath = path.join(
  outputDir,
  'r046-recovered-equipment-probe-report.md',
);
const screenshots = {
  baseline: path.join(outputDir, 'r046-recovered-baseline.png'),
  hammer: path.join(outputDir, 'r046-recovered-hammer.png'),
  clearedAfterHammer: path.join(
    outputDir,
    'r046-recovered-cleared-after-hammer.png',
  ),
  shield: path.join(outputDir, 'r046-recovered-shield.png'),
  clearedAfterShield: path.join(
    outputDir,
    'r046-recovered-cleared-after-shield.png',
  ),
};
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const targetZoneId = '499';
const targetSpawn = { x: 12500, y: 9500 };
const fixtureLevel = 80;
const crop = {
  x: 400,
  y: 420,
  width: 650,
  height: 480,
};
const suffix = Date.now().toString().slice(-8);
const username = `recover${suffix}`;
const password = 'RecoveredEquip-2026!';
const characterName = `恢复装备${suffix.slice(-3)}`;
const serverErrors = [];

const recoveredMeshes = [
  {
    modelId: 135,
    textureId: 49,
    sourceShapes: 15,
    sourceVertices: 168,
    sourceTriangles: 188,
    skippedBillboardShapes: 0,
    runtimeBillboardShapes: 14,
    runtimePathControllers: 5,
    runtimeUvControllers: 0,
    runtimeAlphaControllers: 0,
    nativeTextures: ['0135_00', '0135_01'],
    shapes: 15,
    vertices: 168,
    triangles: 188,
  },
  {
    modelId: 189,
    textureId: 55,
    sourceShapes: 4,
    sourceVertices: 238,
    sourceTriangles: 360,
    skippedBillboardShapes: 0,
    runtimeBillboardShapes: 0,
    runtimePathControllers: 0,
    runtimeUvControllers: 0,
    runtimeAlphaControllers: 2,
    nativeTextures: ['0189_00'],
    shapes: 4,
    vertices: 238,
    triangles: 360,
  },
  {
    modelId: 294,
    textureId: 107,
    sourceShapes: 13,
    sourceVertices: 203,
    sourceTriangles: 206,
    skippedBillboardShapes: 0,
    runtimeBillboardShapes: 12,
    runtimePathControllers: 6,
    runtimeUvControllers: 0,
    runtimeAlphaControllers: 0,
    nativeTextures: ['0294_00'],
    shapes: 13,
    vertices: 203,
    triangles: 206,
  },
  {
    modelId: 305,
    textureId: 106,
    sourceShapes: 9,
    sourceVertices: 392,
    sourceTriangles: 620,
    skippedBillboardShapes: 0,
    runtimeBillboardShapes: 4,
    runtimePathControllers: 0,
    runtimeUvControllers: 4,
    runtimeAlphaControllers: 1,
    nativeTextures: ['0305_00', '0305_01'],
    shapes: 9,
    vertices: 392,
    triangles: 620,
  },
  {
    modelId: 307,
    textureId: 106,
    sourceShapes: 13,
    sourceVertices: 360,
    sourceTriangles: 592,
    skippedBillboardShapes: 0,
    runtimeBillboardShapes: 4,
    runtimePathControllers: 0,
    runtimeUvControllers: 8,
    runtimeAlphaControllers: 1,
    nativeTextures: ['0307_00', '0307_01'],
    shapes: 13,
    vertices: 360,
    triangles: 592,
  },
];
const recoveredRuntimeBillboards = recoveredMeshes.reduce(
  (total, entry) => total + entry.runtimeBillboardShapes,
  0,
);
const fixtureItems = [
  {
    itemId: 1039,
    name: '节锤',
    equipSlot: 'weapon_2hand',
    modelId: 135,
    textureId: 49,
    expectedBone: 'Dummy_weapon_r',
  },
  {
    itemId: 1073,
    name: '圆月盾',
    equipSlot: 'weapon_L',
    modelId: 189,
    textureId: 55,
    expectedBone: 'Dummy_shield',
  },
];

const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
  random: () => 0.5,
  mobRandom: () => 0.5,
  mobAiEnabled: false,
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
const diagnostics = {
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  failedResponses: [],
  equipmentMeshResponses: [],
  equipmentTextureResponses: [],
  equipmentNifTextureResponses: [],
};
const report = {
  startedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    browser: chromePath,
    renderer: 'chromium-swiftshader',
  },
  account: { username, characterName },
  target: { zoneId: targetZoneId, spawn: targetSpawn },
  fixture: {
    database: ':memory:',
    levelForCompatibility: fixtureLevel,
    items: fixtureItems,
    recoveredMeshes,
  },
  setup: {},
  observations: {},
  crop,
  assertions: {},
  diagnostics,
  serverErrors,
  artifacts: Object.fromEntries(
    Object.entries(screenshots).map(([name, filePath]) => [
      name,
      path.basename(filePath),
    ]),
  ),
};
let browser = null;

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
      `${method} ${endpoint}: ${response.status} ${data.error?.code}`,
    );
  }
  return data;
}

function activeConnection(characterId) {
  return Array.from(app.hub.connections).reverse().find((connection) => (
    connection.state === 'active'
    && connection.entity?.id === characterId
  ));
}

function connectionAppearance(connection) {
  return connection.appearance ?? connection.entity?.appearance ?? null;
}

function normalizedYawDelta(from, to) {
  let delta = to - from;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return Math.abs(delta);
}

async function captureState(page) {
  return page.evaluate(() => {
    const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
    return {
      characterAssets: raw ? JSON.parse(raw) : null,
      worldName: document.querySelector('#hudWorldName')?.textContent ?? null,
      characterName: document.querySelector('#hudCharacterName')?.textContent
        ?? null,
      coords: document.querySelector('#hudCoords')?.textContent ?? null,
    };
  });
}

async function waitForAttachmentState(
  page,
  {
    totalMeshes,
    attachmentActors,
    weaponMeshes = totalMeshes,
    nonWeaponMeshes = 0,
    expectedBones = [],
    expectedMesh = null,
  },
) {
  await page.waitForFunction(
    ({
      expected,
    }) => {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      if (!raw) return false;
      const assets = JSON.parse(raw);
      const render = assets.render ?? {};
      const bones = render.attachmentBones ?? {};
      const expectedBonesReady = expected.bones.every((boneName) => (
        Number.isFinite(bones[boneName]) && bones[boneName] >= 1
      ));
      const meshReady = !expected.mesh || (assets.equipmentMeshes ?? []).some(
        (entry) => (
          entry.modelId === expected.mesh.modelId
          && entry.textureId === expected.mesh.textureId
          && entry.status === 'ready'
          && entry.hasGpu === true
          && entry.error === null
        ),
      );
      const exactBoneSet = expected.bones.length === 0
        ? Object.keys(bones).length === 0
        : Object.keys(bones).sort().join('|') === [...expected.bones].sort().join('|');
      return render.real >= 1
        && render.fallback === 0
        && render.loading === 0
        && render.attachmentMeshes === expected.totalMeshes
        && render.attachmentActors === expected.attachmentActors
        && render.weaponAttachmentMeshes === expected.weaponMeshes
        && render.nonWeaponAttachmentMeshes === expected.nonWeaponMeshes
        && render.attachmentLoading === 0
        && Object.keys(render.fallbackReasons ?? {}).length === 0
        && Object.keys(render.attachmentErrors ?? {}).length === 0
        && expectedBonesReady
        && exactBoneSet
        && meshReady;
    },
    {
      expected: {
        totalMeshes,
        attachmentActors,
        weaponMeshes,
        nonWeaponMeshes,
        bones: expectedBones,
        mesh: expectedMesh,
      },
    },
    { timeout: 45_000 },
  );
}

async function rotateToFrontAndZoom(page) {
  const before = await captureState(page);
  await page.locator('.dock-actions [data-drawer="character"]').click();
  await page.locator('#gameDrawer').waitFor({ state: 'visible', timeout: 10_000 });
  const focusButton = page.locator('button[data-equipment-view="focus"]');
  await focusButton.waitFor({ state: 'visible', timeout: 10_000 });
  await focusButton.click();
  const yawBefore = before.characterAssets?.camera?.yaw ?? 0;
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#gameCanvas');
      if (canvas?.dataset.equipmentView !== 'focused') return false;
      const raw = canvas.dataset.characterAssets;
      if (!raw) return false;
      const assets = JSON.parse(raw);
      return assets.equipmentView?.active === true
        && assets.camera?.distance < 400
        && Number.isFinite(assets.camera?.yaw);
    },
    null,
    { timeout: 10_000 },
  );
  await page.locator('#drawerClose').click();
  await page.locator('#gameDrawer').waitFor({ state: 'hidden', timeout: 10_000 });
  await page.waitForTimeout(300);
  const after = await captureState(page);
  const yawAfter = after.characterAssets?.camera?.yaw ?? yawBefore;
  return {
    distanceBefore: before.characterAssets?.camera?.distance ?? null,
    distanceAfter: after.characterAssets?.camera?.distance ?? null,
    yawBefore,
    yawAfter,
    yawDeltaRadians: normalizedYawDelta(yawBefore, yawAfter),
  };
}

async function stabilizeAnimationFrameClock(page, stepMs = 2_000) {
  return page.evaluate((frameStepMs) => new Promise((resolve) => {
    window.__gayaxR046FrameStepMs = frameStepMs;
    requestAnimationFrame(() => resolve({
      stepMs: window.__gayaxR046FrameStepMs,
      startAt: window.__gayaxR046ControlledFrameAt,
    }));
  }), stepMs);
}

async function analyzeScreenshots(page, left, right) {
  return page.evaluate(async ({ leftBase64, rightBase64, region }) => {
    async function loadPixels(base64) {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const bitmap = await createImageBitmap(new Blob([bytes], {
        type: 'image/png',
      }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(
        region.x,
        region.y,
        region.width,
        region.height,
      );
    }
    const before = await loadPixels(leftBase64);
    const after = await loadPixels(rightBase64);
    let changedPixels = 0;
    let stronglyChangedPixels = 0;
    let totalAbsoluteDelta = 0;
    let maximumChannelDelta = 0;
    let minX = region.width;
    let minY = region.height;
    let maxX = -1;
    let maxY = -1;
    for (let pixel = 0; pixel < region.width * region.height; pixel += 1) {
      const offset = pixel * 4;
      let changed = false;
      let stronglyChanged = false;
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(
          before.data[offset + channel] - after.data[offset + channel],
        );
        totalAbsoluteDelta += delta;
        maximumChannelDelta = Math.max(maximumChannelDelta, delta);
        if (delta > 18) changed = true;
        if (delta > 40) stronglyChanged = true;
      }
      if (changed) {
        changedPixels += 1;
        const x = pixel % region.width;
        const y = Math.floor(pixel / region.width);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
      if (stronglyChanged) stronglyChangedPixels += 1;
    }
    const totalPixels = region.width * region.height;
    return {
      crop: region,
      totalPixels,
      changedPixels,
      stronglyChangedPixels,
      changedPixelRatio: changedPixels / totalPixels,
      meanAbsoluteChannelDelta: totalAbsoluteDelta / (totalPixels * 3),
      maximumChannelDelta,
      changedBoundingBox: maxX >= 0
        ? {
          x: region.x + minX,
          y: region.y + minY,
          width: maxX - minX + 1,
          height: maxY - minY + 1,
        }
        : null,
    };
  }, {
    leftBase64: left.toString('base64'),
    rightBase64: right.toString('base64'),
    region: crop,
  });
}

async function equipItem(token, characterId, entry) {
  await api('/api/inventory/equip', {
    method: 'POST',
    token,
    body: {
      characterId,
      inventoryItemId: entry.inventoryItemId,
      equipSlot: entry.equipSlot,
    },
  });
}

async function unequipSlot(token, characterId, equipSlot) {
  await api('/api/inventory/unequip', {
    method: 'POST',
    token,
    body: { characterId, equipSlot },
  });
}

try {
  fs.mkdirSync(outputDir, { recursive: true });
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: `恢复装备${suffix.slice(-3)}`,
      password,
    },
  });
  const token = registration.token;
  const created = await api('/api/characters', {
    method: 'POST',
    token,
    body: {
      name: characterName,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  const character = created.character;
  const initialInventory = app.database.getInventory(character.id);
  const clearedStarterSlots = [];
  for (const slot of [
    'weapon_L',
    'weapon_R',
    'weapon_2hand',
    'weapon_range',
    'weapon_ammo',
  ]) {
    if (app.database.unequipInventorySlot(character.id, slot)) {
      clearedStarterSlots.push(slot);
    }
  }
  const afterClearInventory = app.database.getInventory(character.id);
  const existingIds = new Set(afterClearInventory.map((row) => row.id));
  app.database.addInventoryItems(
    character.id,
    fixtureItems.map((entry) => ({
      itemKey: String(entry.itemId),
      quantity: 1,
    })),
    Object.fromEntries(fixtureItems.map((entry) => [
      String(entry.itemId),
      { stackable: false, maxStack: 1 },
    ])),
    24,
  );
  const addedRows = app.database
    .getInventory(character.id)
    .filter((row) => !existingIds.has(row.id));
  assert.equal(addedRows.length, fixtureItems.length);
  for (const entry of fixtureItems) {
    const row = addedRows.find((candidate) => (
      Number(candidate.item_key) === entry.itemId
    ));
    assert.ok(row, `缺少测试物品 ${entry.itemId}`);
    entry.inventoryItemId = row.id;
  }
  app.database.db.prepare(
    `UPDATE characters
     SET world_id = ?, x = ?, y = ?, level = ?, version = version + 1, saved_at = ?
     WHERE id = ?`,
  ).run(
    targetZoneId,
    targetSpawn.x,
    targetSpawn.y,
    fixtureLevel,
    Date.now(),
    character.id,
  );

  const meshManifest = {};
  for (const expected of recoveredMeshes) {
    const model = String(expected.modelId).padStart(4, '0');
    const texture = String(expected.textureId).padStart(4, '0');
    const meshUrl = `/api/appearance-assets/meshes/${model}.json?texture=${texture}`;
    const meshResponse = await fetch(`${baseUrl}${meshUrl}`);
    assert.equal(meshResponse.status, 200, `${meshUrl} status`);
    const meshBody = await meshResponse.json();
    assert.equal(meshBody.source.modelId, expected.modelId);
    assert.equal(meshBody.source.textureId, expected.textureId);
    assert.equal(meshBody.lods[0].sourceShapeCount, expected.sourceShapes);
    assert.equal(
      meshBody.lods[0].skippedBillboardShapeCount,
      expected.skippedBillboardShapes,
    );
    assert.equal(
      meshBody.summary.skippedBillboardShapes,
      expected.skippedBillboardShapes,
    );
    assert.equal(meshBody.summary.vertexCount, expected.vertices);
    assert.equal(meshBody.summary.triangleCount, expected.triangles);
    assert.equal(meshBody.lods[0].primitives.length, expected.shapes);
    assert.equal(
      meshBody.summary.runtimeBillboardShapes,
      expected.runtimeBillboardShapes,
    );
    assert.equal(
      meshBody.summary.runtimePathControllers,
      expected.runtimePathControllers,
    );
    assert.equal(
      meshBody.summary.runtimeUvControllers,
      expected.runtimeUvControllers,
    );
    assert.equal(
      meshBody.summary.runtimeAlphaControllers,
      expected.runtimeAlphaControllers,
    );
    const nativeTextureRecords = meshBody.textures.filter(
      (texture) => texture.kind === 'appearance-nif-texture',
    );
    assert.deepEqual(
      nativeTextureRecords.map((texture) => texture.id),
      expected.nativeTextures,
    );
    meshManifest[expected.modelId] = {
      url: meshUrl,
      packageFormat: meshBody.packageFormat,
      sourceShapes: meshBody.lods[0].sourceShapeCount,
      skippedBillboardShapes: meshBody.summary.skippedBillboardShapes,
      runtimeBillboardShapes: meshBody.summary.runtimeBillboardShapes,
      runtimePathControllers: meshBody.summary.runtimePathControllers,
      runtimeUvControllers: meshBody.summary.runtimeUvControllers,
      runtimeAlphaControllers: meshBody.summary.runtimeAlphaControllers,
      shapes: meshBody.lods[0].primitives.length,
      vertexCount: meshBody.summary.vertexCount,
      triangleCount: meshBody.summary.triangleCount,
      textureUrl: meshBody.textures[0].url,
      textureUrls: meshBody.textures.map((texture) => texture.url),
    };
  }
  const textureManifest = {};
  for (const textureId of new Set(
    recoveredMeshes.map((entry) => entry.textureId),
  )) {
    const textureUrl = `/api/appearance-assets/textures/${String(textureId).padStart(4, '0')}.png`;
    const textureResponse = await fetch(`${baseUrl}${textureUrl}`);
    assert.equal(textureResponse.status, 200, `${textureUrl} status`);
    assert.match(textureResponse.headers.get('content-type'), /image\/png/);
    textureManifest[textureId] = {
      url: textureUrl,
      bytes: (await textureResponse.arrayBuffer()).byteLength,
    };
  }
  const nativeTextureManifest = {};
  for (const nativeTexture of new Set(
    recoveredMeshes.flatMap((entry) => entry.nativeTextures),
  )) {
    const textureUrl =
      `/api/appearance-assets/nif-textures/${nativeTexture}.png`;
    const textureResponse = await fetch(`${baseUrl}${textureUrl}`);
    assert.equal(textureResponse.status, 200, `${textureUrl} status`);
    assert.match(textureResponse.headers.get('content-type'), /image\/png/);
    nativeTextureManifest[nativeTexture] = {
      url: textureUrl,
      bytes: (await textureResponse.arrayBuffer()).byteLength,
    };
  }

  report.character = {
    id: character.id,
    name: character.name,
    raceId: character.raceId,
    classId: character.classId,
    genderId: character.genderId,
  };
  report.setup = {
    baseUrl,
    targetZoneId,
    targetSpawn,
    starterVillageId: 'gerania-图本萨',
    initialInventoryCount: initialInventory.length,
    clearedStarterSlots,
    addedInventoryIds: fixtureItems.map((entry) => entry.inventoryItemId),
    meshManifest,
    textureManifest,
    nativeTextureManifest,
  };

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
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
    const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    window.__gayaxR046FrameStepMs = null;
    window.__gayaxR046ControlledFrameAt = null;
    window.requestAnimationFrame = (callback) => nativeRequestAnimationFrame(
      (timestamp) => {
        const frameStepMs = Number(window.__gayaxR046FrameStepMs);
        if (!Number.isFinite(frameStepMs) || frameStepMs < 9) {
          callback(timestamp);
          return;
        }
        window.__gayaxR046ControlledFrameAt = Number.isFinite(
          window.__gayaxR046ControlledFrameAt,
        )
          ? window.__gayaxR046ControlledFrameAt + frameStepMs
          : timestamp;
        callback(window.__gayaxR046ControlledFrameAt);
      },
    );
  }, token);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.failedRequests.push(
      `${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    const record = { url: response.url(), status: response.status() };
    if (response.status() >= 400) diagnostics.failedResponses.push(record);
    if (response.url().includes('/api/appearance-assets/meshes/')) {
      diagnostics.equipmentMeshResponses.push(record);
    }
    if (response.url().includes('/api/appearance-assets/textures/')) {
      diagnostics.equipmentTextureResponses.push(record);
    }
    if (response.url().includes('/api/appearance-assets/nif-textures/')) {
      diagnostics.equipmentNifTextureResponses.push(record);
    }
  });

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: characterName,
  });
  await card.waitFor({ state: 'visible', timeout: 15_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 60_000 });
  await waitForAttachmentState(page, {
    totalMeshes: 0,
    attachmentActors: 0,
    expectedBones: [],
  });
  const camera = await rotateToFrontAndZoom(page);
  await waitForAttachmentState(page, {
    totalMeshes: 0,
    attachmentActors: 0,
    expectedBones: [],
  });
  await page.waitForTimeout(900);
  const animationClock = await stabilizeAnimationFrameClock(page, 2_000);
  await page.waitForTimeout(150);

  const baselineConnection = activeConnection(character.id);
  assert.ok(baselineConnection, '基础态在线连接不存在');
  const baselineAppearance = structuredClone(
    connectionAppearance(baselineConnection),
  );
  const baselineState = await captureState(page);
  const baselineBuffer = await page.screenshot({
    path: screenshots.baseline,
  });

  const hammer = fixtureItems[0];
  await equipItem(token, character.id, hammer);
  await waitForAttachmentState(page, {
    totalMeshes: 1,
    attachmentActors: 1,
    expectedBones: [hammer.expectedBone],
    expectedMesh: {
      modelId: hammer.modelId,
      textureId: hammer.textureId,
    },
  });
  await page.waitForTimeout(900);
  const hammerConnection = activeConnection(character.id);
  assert.ok(hammerConnection, '节锤穿戴态在线连接不存在');
  const hammerAppearance = structuredClone(
    connectionAppearance(hammerConnection),
  );
  const hammerState = await captureState(page);
  const hammerBuffer = await page.screenshot({
    path: screenshots.hammer,
  });

  await unequipSlot(token, character.id, hammer.equipSlot);
  await waitForAttachmentState(page, {
    totalMeshes: 0,
    attachmentActors: 0,
    expectedBones: [],
  });
  await page.waitForTimeout(900);
  const clearedAfterHammerState = await captureState(page);
  const clearedAfterHammerBuffer = await page.screenshot({
    path: screenshots.clearedAfterHammer,
  });

  const shield = fixtureItems[1];
  await equipItem(token, character.id, shield);
  await waitForAttachmentState(page, {
    totalMeshes: 1,
    attachmentActors: 1,
    expectedBones: [shield.expectedBone],
    expectedMesh: {
      modelId: shield.modelId,
      textureId: shield.textureId,
    },
  });
  await page.waitForTimeout(900);
  const shieldConnection = activeConnection(character.id);
  assert.ok(shieldConnection, '圆月盾穿戴态在线连接不存在');
  const shieldAppearance = structuredClone(
    connectionAppearance(shieldConnection),
  );
  const shieldState = await captureState(page);
  const shieldBuffer = await page.screenshot({
    path: screenshots.shield,
  });

  await unequipSlot(token, character.id, shield.equipSlot);
  await waitForAttachmentState(page, {
    totalMeshes: 0,
    attachmentActors: 0,
    expectedBones: [],
  });
  await page.waitForTimeout(900);
  const clearedAfterShieldState = await captureState(page);
  const clearedAfterShieldBuffer = await page.screenshot({
    path: screenshots.clearedAfterShield,
  });

  const baselineToHammer = await analyzeScreenshots(
    page,
    baselineBuffer,
    hammerBuffer,
  );
  const hammerToCleared = await analyzeScreenshots(
    page,
    hammerBuffer,
    clearedAfterHammerBuffer,
  );
  const baselineToShield = await analyzeScreenshots(
    page,
    baselineBuffer,
    shieldBuffer,
  );
  const shieldToCleared = await analyzeScreenshots(
    page,
    shieldBuffer,
    clearedAfterShieldBuffer,
  );
  const baselineToCleared = await analyzeScreenshots(
    page,
    baselineBuffer,
    clearedAfterShieldBuffer,
  );

  report.observations = {
    camera,
    stabilization: {
      mobAiEnabled: false,
      cameraSource: 'equipment-focus',
      animationFrameStepMs: animationClock.stepMs,
      animationFrameStartAt: animationClock.startAt,
    },
    finalConnectionCount: Array.from(app.hub.connections).filter(
      (connection) => (
        connection.state === 'active' && connection.entity?.id === character.id
      ),
    ).length,
    baseline: {
      state: baselineState,
      appearance: {
        attachments: baselineAppearance?.attachments ?? [],
        weaponAttachments: baselineAppearance?.weaponAttachments ?? [],
      },
    },
    hammer: {
      state: hammerState,
      appearance: {
        attachments: hammerAppearance?.attachments ?? [],
        weaponAttachments: hammerAppearance?.weaponAttachments ?? [],
      },
    },
    clearedAfterHammer: { state: clearedAfterHammerState },
    shield: {
      state: shieldState,
      appearance: {
        attachments: shieldAppearance?.attachments ?? [],
        weaponAttachments: shieldAppearance?.weaponAttachments ?? [],
      },
    },
    clearedAfterShield: { state: clearedAfterShieldState },
    pixels: {
      baselineToHammer,
      hammerToCleared,
      baselineToShield,
      shieldToCleared,
      baselineToCleared,
    },
  };

  const baselineRender = baselineState.characterAssets?.render ?? {};
  const hammerRender = hammerState.characterAssets?.render ?? {};
  const shieldRender = shieldState.characterAssets?.render ?? {};
  const clearedAfterHammerRender =
    clearedAfterHammerState.characterAssets?.render ?? {};
  const clearedAfterShieldRender =
    clearedAfterShieldState.characterAssets?.render ?? {};
  const hammerAttachments = report.observations.hammer.appearance
    .weaponAttachments;
  const shieldAttachments = report.observations.shield.appearance
    .weaponAttachments;

  assert.ok(baselineState.worldName.includes('国界'));
  assert.ok(camera.yawDeltaRadians > 2.8, `镜头未旋转到正面：${camera.yawDeltaRadians}`);
  assert.ok(
    camera.distanceAfter < camera.distanceBefore * 0.6,
    `镜头缩放不足：${camera.distanceBefore} -> ${camera.distanceAfter}`,
  );
  assert.equal(baselineRender.attachmentMeshes, 0);
  assert.equal(baselineRender.attachmentActors, 0);

  assert.equal(hammerAttachments.length, 1);
  assert.equal(hammerAttachments[0].itemId, 1039);
  assert.equal(hammerAttachments[0].selectorModel, 135);
  assert.equal(hammerAttachments[0].selectorTexture, 49);
  assert.equal(hammerAttachments[0].sourceSlotName, 'weapon_2hand');
  assert.equal(hammerAttachments[0].targetBoneName, 'Dummy_weapon_r');
  assert.equal(hammerAttachments[0].webRenderReady, true);
  assert.equal(hammerRender.attachmentMeshes, 1);
  assert.equal(hammerRender.weaponAttachmentMeshes, 1);
  assert.equal(hammerRender.attachmentActors, 1);
  assert.equal(hammerRender.attachmentLoading, 0);
  assert.deepEqual(hammerRender.attachmentErrors, {});
  assert.deepEqual(hammerRender.attachmentBones, { Dummy_weapon_r: 1 });
  assert.ok(
    hammerState.characterAssets.equipmentMeshes.some((entry) => (
      entry.modelId === 135
      && entry.textureId === 49
      && entry.status === 'ready'
      && entry.hasGpu === true
      && entry.vertices === 168
      && entry.triangles === 188
    )),
    '节锤模型 135 未进入 GPU ready 状态',
  );
  assert.equal(hammerRender.fallback, 0);

  assert.equal(clearedAfterHammerRender.attachmentMeshes, 0);
  assert.deepEqual(clearedAfterHammerRender.attachmentBones, {});

  assert.equal(shieldAttachments.length, 1);
  assert.equal(shieldAttachments[0].itemId, 1073);
  assert.equal(shieldAttachments[0].selectorModel, 189);
  assert.equal(shieldAttachments[0].selectorTexture, 55);
  assert.equal(shieldAttachments[0].sourceSlotName, 'weapon_L');
  assert.equal(shieldAttachments[0].targetBoneName, 'Dummy_shield');
  assert.equal(shieldAttachments[0].webRenderReady, true);
  assert.equal(shieldRender.attachmentMeshes, 1);
  assert.equal(shieldRender.weaponAttachmentMeshes, 1);
  assert.equal(shieldRender.attachmentActors, 1);
  assert.equal(shieldRender.attachmentLoading, 0);
  assert.deepEqual(shieldRender.attachmentErrors, {});
  assert.deepEqual(shieldRender.attachmentBones, { Dummy_shield: 1 });
  assert.ok(
    shieldState.characterAssets.equipmentMeshes.some((entry) => (
      entry.modelId === 189
      && entry.textureId === 55
      && entry.status === 'ready'
      && entry.hasGpu === true
      && entry.vertices === 238
      && entry.triangles === 360
    )),
    '圆月盾模型 189 未进入 GPU ready 状态',
  );
  assert.equal(shieldRender.fallback, 0);

  assert.equal(clearedAfterShieldRender.attachmentMeshes, 0);
  assert.deepEqual(clearedAfterShieldRender.attachmentBones, {});

  for (const [name, stats] of [
    ['baselineToHammer', baselineToHammer],
    ['hammerToCleared', hammerToCleared],
    ['baselineToShield', baselineToShield],
    ['shieldToCleared', shieldToCleared],
  ]) {
    assert.ok(stats.changedPixels >= 500, `${name} 变化像素过少：${stats.changedPixels}`);
    assert.ok(
      stats.stronglyChangedPixels >= 150,
      `${name} 强变化像素过少：${stats.stronglyChangedPixels}`,
    );
    assert.ok(
      stats.changedPixels > baselineToCleared.changedPixels * 1.5,
      `${name} 变化未显著超过基线漂移：${stats.changedPixels} vs ${baselineToCleared.changedPixels}`,
    );
    assert.ok(
      stats.stronglyChangedPixels
        > baselineToCleared.stronglyChangedPixels * 1.5,
      `${name} 强变化未显著超过基线漂移：${stats.stronglyChangedPixels} vs ${baselineToCleared.stronglyChangedPixels}`,
    );
  }

  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.failedRequests.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  assert.ok(diagnostics.equipmentMeshResponses.length >= 2);
  assert.ok(
    diagnostics.equipmentMeshResponses.every((entry) => entry.status === 200),
  );
  assert.ok(
    diagnostics.equipmentMeshResponses.some((entry) => (
      entry.url.includes('/meshes/0135.json')
    )),
  );
  assert.ok(
    diagnostics.equipmentMeshResponses.some((entry) => (
      entry.url.includes('/meshes/0189.json')
    )),
  );
  assert.ok(
    diagnostics.equipmentTextureResponses.every((entry) => entry.status === 200),
  );
  assert.ok(
    diagnostics.equipmentNifTextureResponses.length >= 3,
  );
  assert.ok(
    diagnostics.equipmentNifTextureResponses.every(
      (entry) => entry.status === 200,
    ),
  );
  assert.ok(
    diagnostics.equipmentNifTextureResponses.some((entry) => (
      entry.url.includes('/nif-textures/0135_00.png')
    )),
  );
  assert.ok(
    diagnostics.equipmentNifTextureResponses.some((entry) => (
      entry.url.includes('/nif-textures/0189_00.png')
    )),
  );
  assert.equal(serverErrors.length, 0);

  report.assertions = {
    inMemoryIsolation: true,
    fiveRecoveredMeshesDecodeViaHttp: true,
    realApiEquipAndUnequip: true,
    frontOrbitAndZoomCaptured: true,
    baselineHasNoWeaponAttachments: true,
    hammerModel135ReadyOnGpuAtDummyWeaponR: true,
    shieldModel189ReadyOnGpuAtDummyShield: true,
    attachAndDetachBothReturnToCleanBaseline: true,
    pixelDeltaExceedsBaselineDrift: true,
    runtimeBillboardMeshesIncluded: true,
    controllerRuntimeAndNativeTexturesActive: true,
    noBrowserOrServerErrors: true,
  };
  report.status = 'passed';
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, [
    '# R-046 恢复控制器装备浏览器探针',
    '',
    `- 结果：**PASS**（${report.finishedAt}）`,
    '- 环境：进程内应用 + `:memory:` SQLite，独立测试账号与角色，不污染正式数据库。',
    '- 流程：注册 → 三国新手村建角 → 清空新手武器槽并放入 `1039 节锤` 与 `1073 圆月盾` → 等级 80 → Zone 499 安全点 `(12500, 9500)` → 基础态截图 → 真实 `/api/inventory/equip` 穿戴节锤 → 卸下 → 穿戴圆月盾 → 卸下。',
    `- 镜头：缩放到 \`${Number(camera.distanceAfter).toFixed(1)}\`，绕角色旋转 \`${camera.yawDeltaRadians.toFixed(3)} rad\` 后固定同一视角。`,
    `- 稳定性：关闭探针世界 Mob AI，并通过角色抽屉“近景查看装备”固定镜头；截图阶段将测试渲染时钟按 \`${animationClock.stepMs} ms\`（\`p0001\` 待机完整周期）单调步进，对齐姿态相位且不阻断 9ms 帧节流。`,
    `- API：\`0135/0189/0294/0305/0307\` 五个恢复模型全部 \`200\`；装备包完整输出 \`135=15/168/188\`、\`294=13/203/206\`、\`305=9/392/620\`、\`307=13/360/592\` 与 ${recoveredRuntimeBillboards} 个运行时 Billboard 平面；原生贴图 \`0135_00/0135_01/0189_00/0294_00/0305_00/0305_01/0307_00/0307_01\` 与选择器贴图 \`0049/0055/0106/0107\` 全部 \`200\`。`,
    `- 节锤：\`model=135 texture=49\` → \`Dummy_weapon_r\`，GPU ready（168 顶点 / 188 三角形，14 个运行时 Billboard 与 5 个路径控制器），基础→穿戴变化 ${baselineToHammer.changedPixels}（强变化 ${baselineToHammer.stronglyChangedPixels}）。`,
    `- 圆月盾：\`model=189 texture=55\` → \`Dummy_shield\`，GPU ready（238 顶点 / 360 三角形，2 个 Alpha 控制器），基础→穿戴变化 ${baselineToShield.changedPixels}（强变化 ${baselineToShield.stronglyChangedPixels}）。`,
    `- 卸下：节锤卸下变化 ${hammerToCleared.changedPixels}，圆月盾卸下变化 ${shieldToCleared.changedPixels}，两次均回到 0 附件；基础→清空基线漂移 ${baselineToCleared.changedPixels}。`,
    `- 截图：\`${Object.values(report.artifacts).join('`、`')}\`。`,
    '- 边界：`NiPathController` 仅应用原始平移、不模拟 bank/roll；`NiBillboardNode` 模式 0/1 精确面向相机，其余模式近似全向；内嵌 `NiPixelData` 尚未支持；控制器时间从页面全局时钟起算。',
    '',
  ].join('\n'));
  console.log(JSON.stringify({
    ok: true,
    report: reportJsonPath,
    assertions: report.assertions,
    camera,
    render: {
      baseline: baselineRender,
      hammer: hammerRender,
      shield: shieldRender,
    },
    pixels: report.observations.pixels,
  }, null, 2));
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  console.error(JSON.stringify({
    ok: false,
    report: reportJsonPath,
    error: report.error,
  }, null, 2));
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  await app.close().catch(() => {});
}
