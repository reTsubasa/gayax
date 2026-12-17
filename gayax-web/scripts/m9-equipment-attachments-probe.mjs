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
  'm9-equipment-attachments-probe-report.json',
);
const reportMarkdownPath = path.join(
  outputDir,
  'm9-equipment-attachments-probe-report.md',
);
const screenshots = {
  baseline: path.join(outputDir, 'm9-attachments-baseline.png'),
  equipped: path.join(outputDir, 'm9-attachments-equipped.png'),
  unequipped: path.join(outputDir, 'm9-attachments-unequipped.png'),
  restored: path.join(outputDir, 'm9-attachments-restored.png'),
};
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const targetZoneId = '499';
const targetSpawn = { x: 12500, y: 9500 };
const fixtureLevel = 80;
const crop = {
  x: 550,
  y: 500,
  width: 360,
  height: 265,
};
const suffix = Date.now().toString().slice(-8);
const username = `attach${suffix}`;
const password = 'EquipmentAttach-2026!';
const characterName = `挂点验收${suffix.slice(-3)}`;
const serverErrors = [];

const fixtureItems = [
  {
    itemId: 10346,
    name: '智慧耳环',
    equipSlot: 'ear_L',
    keySlot: 5,
    modelId: 234,
    textureId: 49,
    expectedBones: ['Dummy_ear_l'],
  },
  {
    itemId: 5020,
    name: '可利特耳环',
    equipSlot: 'ear_R',
    keySlot: 6,
    modelId: 236,
    textureId: 49,
    expectedBones: ['Dummy_ear_r'],
  },
  {
    itemId: 10428,
    name: '魔柳丝项链',
    equipSlot: 'neck',
    keySlot: 7,
    modelId: 231,
    textureId: 49,
    expectedBones: ['Dummy_necklace'],
  },
  {
    itemId: 5021,
    name: '可利特手镯',
    equipSlot: 'wrist_L',
    keySlot: 9,
    modelId: 237,
    textureId: 55,
    expectedBones: ['Dummy_wrist_l'],
  },
  {
    itemId: 5015,
    name: '可牢乌手镯',
    equipSlot: 'wrist_R',
    keySlot: 10,
    modelId: 237,
    textureId: 55,
    expectedBones: ['Dummy_wrist_r'],
  },
  {
    itemId: 20747,
    name: '权威王冠',
    equipSlot: 'armor_head',
    keySlot: 16,
    modelId: 241,
    textureId: 55,
    expectedBones: ['Dummy_helm'],
  },
  {
    itemId: 20756,
    name: '吸血皮护肩',
    equipSlot: 'armor_shoulder',
    keySlot: 17,
    modelId: 224,
    textureId: 134,
    expectedBones: ['Dummy_shoulder_l', 'Dummy_shoulder_r'],
  },
];
const expectedNonWeaponBones = fixtureItems
  .flatMap((entry) => entry.expectedBones)
  .sort();
const expectedEquippedBones = [
  'Dummy_shield',
  'Dummy_weapon_r',
  ...expectedNonWeaponBones,
].sort();
const expectedBaselineBones = ['Dummy_shield', 'Dummy_weapon_r'];

const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
  random: () => 0.5,
  mobRandom: () => 0.5,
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
    items: fixtureItems.map(({ expectedBones, ...entry }) => ({
      ...entry,
      expectedBones,
    })),
    expectedNonWeaponBones,
    expectedEquippedBones,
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
  return Array.from(app.hub.connections).find((connection) => (
    connection.state === 'active'
    && connection.entity?.id === characterId
  ));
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
    nonWeaponMeshes,
    weaponMeshes = 2,
    attachmentActors = 1,
  },
) {
  const totalMeshes = nonWeaponMeshes + weaponMeshes;
  await page.waitForFunction(
    ({ expected }) => {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      if (!raw) return false;
      const assets = JSON.parse(raw);
      const render = assets.render ?? {};
      return render.real >= 1
        && render.fallback === 0
        && render.loading === 0
        && render.attachmentMeshes === expected.totalMeshes
        && render.attachmentActors === expected.attachmentActors
        && render.weaponAttachmentMeshes === expected.weaponMeshes
        && render.nonWeaponAttachmentMeshes === expected.nonWeaponMeshes
        && render.attachmentLoading === 0
        && Object.keys(render.fallbackReasons ?? {}).length === 0
        && Object.keys(render.attachmentErrors ?? {}).length === 0;
    },
    {
      expected: {
        totalMeshes,
        attachmentActors,
        weaponMeshes,
        nonWeaponMeshes,
      },
    },
    { timeout: 45_000 },
  );
}

async function rotateToFrontAndZoom(page) {
  const before = await captureState(page);
  await page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    canvas.dispatchEvent(new WheelEvent('wheel', {
      deltaY: -700,
      bubbles: true,
      cancelable: true,
    }));
  });
  await page.waitForFunction(() => {
    const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
    return raw ? JSON.parse(raw).camera?.distance < 400 : false;
  }, null, { timeout: 10_000 });
  const yawBefore = before.characterAssets?.camera?.yaw ?? 0;
  await page.mouse.move(1100, 600);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(472, 600, { steps: 20 });
  await page.mouse.up({ button: 'right' });
  await page.waitForFunction(
    ({ previousYaw }) => {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      if (!raw) return false;
      const yaw = JSON.parse(raw).camera?.yaw;
      if (!Number.isFinite(yaw)) return false;
      let delta = yaw - previousYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      return Math.abs(delta) > 2.8;
    },
    { previousYaw: yawBefore },
    { timeout: 10_000 },
  );
  await page.waitForTimeout(600);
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

async function equipFixtureItems(token, characterId) {
  for (const entry of fixtureItems) {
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
}

async function unequipFixtureItems(token, characterId) {
  for (const entry of fixtureItems) {
    await api('/api/inventory/unequip', {
      method: 'POST',
      token,
      body: {
        characterId,
        equipSlot: entry.equipSlot,
      },
    });
  }
}

try {
  fs.mkdirSync(outputDir, { recursive: true });
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: `挂点验收${suffix.slice(-3)}`,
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
  const existingInventory = app.database.getInventory(character.id);
  const existingIds = new Set(existingInventory.map((row) => row.id));
  const definitions = Object.fromEntries(
    [...new Set(fixtureItems.map((entry) => entry.itemId))].map((itemId) => [
      String(itemId),
      { stackable: false, maxStack: 1 },
    ]),
  );
  app.database.addInventoryItems(
    character.id,
    fixtureItems.map((entry) => ({
      itemKey: String(entry.itemId),
      quantity: 1,
    })),
    definitions,
    24,
  );
  const addedRows = app.database
    .getInventory(character.id)
    .filter((row) => !existingIds.has(row.id));
  assert.equal(addedRows.length, fixtureItems.length);
  const addedByItem = new Map();
  for (const row of addedRows) {
    const list = addedByItem.get(Number(row.item_key)) ?? [];
    list.push(row);
    addedByItem.set(Number(row.item_key), list);
  }
  for (const entry of fixtureItems) {
    const row = addedByItem.get(entry.itemId)?.shift();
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
  const uniqueAssets = new Map();
  for (const entry of fixtureItems) {
    uniqueAssets.set(`${entry.modelId}:${entry.textureId}`, entry);
  }
  for (const entry of uniqueAssets.values()) {
    const meshUrl = `/api/appearance-assets/meshes/${String(entry.modelId).padStart(4, '0')}.json?texture=${String(entry.textureId).padStart(4, '0')}`;
    const meshResponse = await fetch(`${baseUrl}${meshUrl}`);
    assert.equal(meshResponse.status, 200, `${meshUrl} status`);
    const meshBody = await meshResponse.json();
    meshManifest[entry.modelId] = {
      url: meshUrl,
      packageFormat: meshBody.packageFormat,
      vertexCount: meshBody.summary.vertexCount,
      triangleCount: meshBody.summary.triangleCount,
      textureUrl: meshBody.textures[0].url,
    };
  }
  for (const textureId of new Set(fixtureItems.map((entry) => entry.textureId))) {
    const textureUrl = `/api/appearance-assets/textures/${String(textureId).padStart(4, '0')}.png`;
    const textureResponse = await fetch(`${baseUrl}${textureUrl}`);
    assert.equal(textureResponse.status, 200, `${textureUrl} status`);
    assert.match(textureResponse.headers.get('content-type'), /image\/png/);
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
    starterVillageId: 'gerania-图本萨',
    targetZoneId,
    targetSpawn,
    inventorySlots: 24,
    existingInventoryCount: existingInventory.length,
    addedInventoryIds: fixtureItems.map((entry) => entry.inventoryItemId),
    meshManifest,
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
    nonWeaponMeshes: 0,
    weaponMeshes: 2,
    attachmentActors: 1,
  });
  const camera = await rotateToFrontAndZoom(page);
  await waitForAttachmentState(page, {
    nonWeaponMeshes: 0,
    weaponMeshes: 2,
    attachmentActors: 1,
  });
  await page.waitForTimeout(900);

  const baselineConnection = activeConnection(character.id);
  assert.ok(baselineConnection, '基础态在线连接不存在');
  const baselineAppearance = structuredClone(
    baselineConnection.entity.appearance ?? null,
  );
  const baselineState = await captureState(page);
  const baselineBuffer = await page.screenshot({
    path: screenshots.baseline,
  });

  await equipFixtureItems(token, character.id);
  await waitForAttachmentState(page, {
    nonWeaponMeshes: 8,
    weaponMeshes: 2,
    attachmentActors: 1,
  });
  await page.waitForTimeout(900);
  const equippedConnection = activeConnection(character.id);
  assert.ok(equippedConnection, '穿戴态在线连接不存在');
  const equippedAppearance = structuredClone(
    equippedConnection.entity.appearance ?? null,
  );
  const equippedState = await captureState(page);
  const equippedBuffer = await page.screenshot({
    path: screenshots.equipped,
  });

  await unequipFixtureItems(token, character.id);
  await waitForAttachmentState(page, {
    nonWeaponMeshes: 0,
    weaponMeshes: 2,
    attachmentActors: 1,
  });
  await page.waitForTimeout(900);
  const unequippedConnection = activeConnection(character.id);
  assert.ok(unequippedConnection, '卸下态在线连接不存在');
  const unequippedAppearance = structuredClone(
    unequippedConnection.entity.appearance ?? null,
  );
  const unequippedState = await captureState(page);
  const unequippedBuffer = await page.screenshot({
    path: screenshots.unequipped,
  });

  await equipFixtureItems(token, character.id);
  await waitForAttachmentState(page, {
    nonWeaponMeshes: 8,
    weaponMeshes: 2,
    attachmentActors: 1,
  });
  await page.waitForTimeout(900);
  const restoredConnection = activeConnection(character.id);
  assert.ok(restoredConnection, '复装态在线连接不存在');
  const restoredAppearance = structuredClone(
    restoredConnection.entity.appearance ?? null,
  );
  const restoredState = await captureState(page);
  const restoredBuffer = await page.screenshot({
    path: screenshots.restored,
  });

  const baselineToEquipped = await analyzeScreenshots(
    page,
    baselineBuffer,
    equippedBuffer,
  );
  const equippedToUnequipped = await analyzeScreenshots(
    page,
    equippedBuffer,
    unequippedBuffer,
  );
  const baselineToUnequipped = await analyzeScreenshots(
    page,
    baselineBuffer,
    unequippedBuffer,
  );
  const unequippedToRestored = await analyzeScreenshots(
    page,
    unequippedBuffer,
    restoredBuffer,
  );

  report.observations = {
    camera,
    baseline: {
      state: baselineState,
      nonWeaponAttachments: baselineAppearance?.attachments ?? [],
      weaponAttachments: baselineAppearance?.weaponAttachments ?? [],
      equipmentMeshes: baselineState.characterAssets?.equipmentMeshes ?? [],
    },
    equipped: {
      state: equippedState,
      nonWeaponAttachments: equippedAppearance?.attachments ?? [],
      weaponAttachments: equippedAppearance?.weaponAttachments ?? [],
      equipmentMeshes: equippedState.characterAssets?.equipmentMeshes ?? [],
    },
    unequipped: {
      state: unequippedState,
      nonWeaponAttachments: unequippedAppearance?.attachments ?? [],
      weaponAttachments: unequippedAppearance?.weaponAttachments ?? [],
      equipmentMeshes: unequippedState.characterAssets?.equipmentMeshes ?? [],
    },
    restored: {
      state: restoredState,
      nonWeaponAttachments: restoredAppearance?.attachments ?? [],
      weaponAttachments: restoredAppearance?.weaponAttachments ?? [],
      equipmentMeshes: restoredState.characterAssets?.equipmentMeshes ?? [],
    },
    pixels: {
      baselineToEquipped,
      equippedToUnequipped,
      baselineToUnequipped,
      unequippedToRestored,
    },
  };

  const baselineRender = baselineState.characterAssets?.render ?? {};
  const equippedRender = equippedState.characterAssets?.render ?? {};
  const unequippedRender = unequippedState.characterAssets?.render ?? {};
  const restoredRender = restoredState.characterAssets?.render ?? {};
  const equippedAttachments = report.observations.equipped.nonWeaponAttachments;
  const baselineAttachments = report.observations.baseline.nonWeaponAttachments;
  const unequippedAttachments = report.observations.unequipped.nonWeaponAttachments;
  const restoredAttachments = report.observations.restored.nonWeaponAttachments;
  const readyEquippedMeshes = report.observations.equipped.equipmentMeshes
    .filter((entry) => entry.status === 'ready');

  assert.ok(baselineState.worldName.includes('国界'));
  assert.ok(camera.yawDeltaRadians > 2.8, `镜头未旋转到正面：${camera.yawDeltaRadians}`);
  assert.ok(
    camera.distanceAfter < camera.distanceBefore * 0.6,
    `镜头缩放不足：${camera.distanceBefore} -> ${camera.distanceAfter}`,
  );
  assert.equal(baselineAttachments.length, 0);
  assert.equal(equippedAttachments.length, 8);
  assert.equal(unequippedAttachments.length, 0);
  assert.equal(restoredAttachments.length, 8);
  assert.deepEqual(
    equippedAttachments
      .map((entry) => [entry.keySlot, entry.sourceSlotName, entry.targetBoneName])
      .sort((left, right) => left[2].localeCompare(right[2])),
    fixtureItems
      .flatMap((entry) => entry.expectedBones.map((boneName) => [
        entry.keySlot,
        entry.equipSlot,
        boneName,
      ]))
      .sort((left, right) => left[2].localeCompare(right[2])),
  );
  assert.ok(equippedAttachments.every((entry) => (
    entry.webRenderReady === true
    && entry.visible === true
    && entry.notRenderedReason === null
  )));
  assert.ok(equippedAttachments.every((entry) => (
    String(entry.meshUrl).startsWith('/api/appearance-assets/meshes/')
    && String(entry.textureUrl).startsWith('/api/appearance-assets/textures/')
  )));
  for (const entry of fixtureItems) {
    const attachments = equippedAttachments.filter((attachment) => (
      attachment.itemId === entry.itemId
    ));
    assert.equal(
      attachments.length,
      entry.expectedBones.length,
      `${entry.name} 附件数量`,
    );
    assert.ok(attachments.every((attachment) => (
      attachment.selectorModel === entry.modelId
      && attachment.selectorTexture === entry.textureId
    )));
  }

  assert.equal(baselineRender.attachmentMeshes, 2);
  assert.equal(baselineRender.weaponAttachmentMeshes, 2);
  assert.equal(baselineRender.nonWeaponAttachmentMeshes, 0);
  assert.deepEqual(
    Object.keys(baselineRender.attachmentBones ?? {}).sort(),
    expectedBaselineBones,
  );
  assert.equal(equippedRender.attachmentMeshes, 10);
  assert.equal(equippedRender.weaponAttachmentMeshes, 2);
  assert.equal(equippedRender.nonWeaponAttachmentMeshes, 8);
  assert.equal(equippedRender.attachmentActors, 1);
  assert.equal(equippedRender.attachmentLoading, 0);
  assert.deepEqual(equippedRender.attachmentErrors, {});
  assert.deepEqual(
    Object.keys(equippedRender.attachmentBones ?? {}).sort(),
    expectedEquippedBones,
  );
  assert.ok(equippedRender.attachmentBones.Dummy_shoulder_l >= 1);
  assert.ok(equippedRender.attachmentBones.Dummy_shoulder_r >= 1);
  assert.equal(unequippedRender.attachmentMeshes, 2);
  assert.equal(unequippedRender.nonWeaponAttachmentMeshes, 0);
  assert.deepEqual(
    Object.keys(unequippedRender.attachmentBones ?? {}).sort(),
    expectedBaselineBones,
  );
  assert.equal(restoredRender.attachmentMeshes, 10);
  assert.equal(restoredRender.nonWeaponAttachmentMeshes, 8);
  assert.deepEqual(restoredRender.attachmentErrors, {});
  assert.ok(
    readyEquippedMeshes.some((entry) => (
      entry.modelId === 241 && entry.textureId === 55 && entry.hasGpu
    )),
    '王冠附件未进入 GPU ready 状态',
  );
  assert.ok(
    readyEquippedMeshes.some((entry) => (
      entry.modelId === 224 && entry.textureId === 134 && entry.hasGpu
    )),
    '护肩附件未进入 GPU ready 状态',
  );
  assert.equal(equippedRender.fallback, 0);
  assert.equal(unequippedRender.fallback, 0);
  assert.equal(restoredRender.fallback, 0);

  for (const comparison of [
    ['baselineToEquipped', baselineToEquipped],
    ['equippedToUnequipped', equippedToUnequipped],
    ['unequippedToRestored', unequippedToRestored],
  ]) {
    const [name, stats] = comparison;
    assert.ok(stats.changedPixels >= 500, `${name} 变化像素过少：${stats.changedPixels}`);
    assert.ok(
      stats.stronglyChangedPixels >= 150,
      `${name} 强变化像素过少：${stats.stronglyChangedPixels}`,
    );
    assert.ok(
      stats.changedPixels > baselineToUnequipped.changedPixels * 1.5,
      `${name} 变化未显著超过未装备基线漂移：${stats.changedPixels} vs ${baselineToUnequipped.changedPixels}`,
    );
  }
  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.failedRequests.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  assert.ok(diagnostics.equipmentMeshResponses.length >= 6);
  assert.ok(
    diagnostics.equipmentMeshResponses.every((entry) => entry.status === 200),
  );
  assert.ok(
    diagnostics.equipmentTextureResponses.every((entry) => entry.status === 200),
  );
  assert.equal(serverErrors.length, 0);

  report.assertions = {
    inMemoryIsolation: true,
    realApiEquipAndUnequip: true,
    frontOrbitAndZoomCaptured: true,
    allEightNonWeaponBonesResolved: true,
    allSevenRealItemModelsAndTexturesReadyOnGpu: true,
    attachmentMeshesIncreaseFromTwoToTen: true,
    unequipReturnsToTwoBaseWeaponMeshes: true,
    reequipRestoresEightNonWeaponAttachments: true,
    pixelDeltaExceedsBaselineDrift: true,
    noBrowserOrServerErrors: true,
  };
  report.status = 'passed';
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, [
    '# M9 非武器装备 Dummy_* 挂点浏览器探针',
    '',
    `- 结果：**PASS**（${report.finishedAt}）`,
    '- 环境：进程内应用 + `:memory:` SQLite，独立测试账号与角色，不污染正式数据库。',
    '- 流程：注册 → 三国新手村建角 → 临时库存放入 7 件原版物品并将测试角色等级设为 80 → 写入 Zone 499 安全点 `(12500, 9500)` → 基础态截图 → 真实 `/api/inventory/equip` 穿戴 → 截图 → `/api/inventory/unequip` 卸下 → 截图 → 再次穿戴恢复 → 截图。',
    `- 镜头：缩放到 \`${Number(camera.distanceAfter).toFixed(1)}\`，绕角色旋转 \`${camera.yawDeltaRadians.toFixed(3)} rad\` 后固定同一视角。`,
    `- 挂点：\`${expectedNonWeaponBones.join('`、`')}\`；对应 key 5/6/7/9/10/16/17。`,
    `- GPU 统计：基础态 \`attachmentMeshes=${baselineRender.attachmentMeshes}\`；穿戴态 \`attachmentMeshes=${equippedRender.attachmentMeshes}\`（武器 2 + 非武器 8）；卸下态 \`attachmentMeshes=${unequippedRender.attachmentMeshes}\`；复装态 \`attachmentMeshes=${restoredRender.attachmentMeshes}\`。`,
    `- 像素：基础→穿戴变化 \`${baselineToEquipped.changedPixels}\`（强变化 ${baselineToEquipped.stronglyChangedPixels}）；穿戴→卸下变化 \`${equippedToUnequipped.changedPixels}\`；基础→卸下基线漂移 \`${baselineToUnequipped.changedPixels}\`；卸下→复装变化 \`${unequippedToRestored.changedPixels}\`。`,
    `- 截图：\`${Object.values(report.artifacts).join('`、`')}\`。`,
    '- 边界：`Dummy_*` 目标节点和 key 分支已有原版证据；局部轴向/尺度仍属 `web-replica-temporary`，本探针证明附件确实进入 GPU 与像素管线，不等同于逐件原版最终摆放校准。',
    '',
  ].join('\n'));
  console.log(JSON.stringify({
    ok: true,
    report: reportJsonPath,
    assertions: report.assertions,
    camera,
    render: {
      baseline: baselineRender,
      equipped: equippedRender,
      unequipped: unequippedRender,
      restored: restoredRender,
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
