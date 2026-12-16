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
  'r053-extended-equipment-probe-report.json',
);
const reportMarkdownPath = path.join(
  outputDir,
  'r053-extended-equipment-probe-report.md',
);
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
const username = `extended${suffix}`;
const password = 'ExtendedEquip-2026!';
const displayName = `扩展装备${suffix.slice(-3)}`;
const runtimeStatKeys = [
  'runtimePrimitiveEvaluations',
  'runtimeBillboardEvaluations',
  'runtimePathEvaluations',
  'runtimeUvEvaluations',
  'runtimeAlphaEvaluations',
];

const recoveredMeshes = {
  294: {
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
  305: {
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
  307: {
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
};

const scenarios = [
  {
    key: 'knight',
    classId: 1,
    color: '#65d6c4',
    characterName: `扩展斧骑${suffix.slice(-3)}`,
    steps: [
      {
        key: 'model305',
        itemId: 11123,
        itemName: '人身牛头怪角斧',
        equipSlot: 'weapon_2hand',
        mesh: recoveredMeshes[305],
        requiredEvaluations: {
          runtimePrimitiveEvaluations: 1,
          runtimeBillboardEvaluations: 4,
          runtimeUvEvaluations: 4,
          runtimeAlphaEvaluations: 1,
        },
        zeroEvaluations: ['runtimePathEvaluations'],
      },
      {
        key: 'model307',
        itemId: 20789,
        itemName: '南方食人魔双刃剑',
        equipSlot: 'weapon_R',
        mesh: recoveredMeshes[307],
        requiredEvaluations: {
          runtimePrimitiveEvaluations: 1,
          runtimeBillboardEvaluations: 4,
          runtimeUvEvaluations: 8,
          runtimeAlphaEvaluations: 1,
        },
        zeroEvaluations: ['runtimePathEvaluations'],
      },
    ],
  },
  {
    key: 'warlock',
    classId: 2,
    color: '#7cb8ff',
    characterName: `扩展法杖${suffix.slice(-3)}`,
    steps: [
      {
        key: 'model294',
        itemId: 10445,
        itemName: '古代兽纹杖',
        equipSlot: 'weapon_2hand',
        mesh: recoveredMeshes[294],
        requiredEvaluations: {
          runtimePrimitiveEvaluations: 1,
          runtimeBillboardEvaluations: 12,
          runtimePathEvaluations: 6,
        },
        zeroEvaluations: [
          'runtimeUvEvaluations',
          'runtimeAlphaEvaluations',
        ],
      },
    ],
  },
];

const screenshotFiles = {
  knightBaseline: 'r053-knight-baseline.png',
  'knight-model305': 'r053-knight-model305.png',
  'knight-model305-cleared': 'r053-knight-cleared-after-305.png',
  'knight-model307': 'r053-knight-model307.png',
  'knight-model307-cleared': 'r053-knight-cleared-after-307.png',
  warlockBaseline: 'r053-warlock-baseline.png',
  'warlock-model294': 'r053-warlock-model294.png',
  'warlock-model294-cleared': 'r053-warlock-cleared-after-294.png',
};
const screenshotPaths = Object.fromEntries(
  Object.entries(screenshotFiles).map(([name, fileName]) => [
    name,
    path.join(outputDir, fileName),
  ]),
);
const expectedNativeTextures = Array.from(new Set(
  Object.values(recoveredMeshes).flatMap((mesh) => mesh.nativeTextures),
));
const serverErrors = [];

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
  account: { username, displayName },
  target: { zoneId: targetZoneId, spawn: targetSpawn },
  fixture: {
    database: ':memory:',
    levelForCompatibility: fixtureLevel,
    recoveredMeshes: Object.values(recoveredMeshes),
    scenarios: scenarios.map((scenario) => ({
      key: scenario.key,
      classId: scenario.classId,
      characterName: scenario.characterName,
      steps: scenario.steps.map((step) => ({
        key: step.key,
        itemId: step.itemId,
        itemName: step.itemName,
        equipSlot: step.equipSlot,
        modelId: step.mesh.modelId,
        textureId: step.mesh.textureId,
        expectedBone: 'Dummy_weapon_r',
      })),
    })),
  },
  setup: {},
  observations: {},
  crop,
  assertions: {},
  diagnostics,
  serverErrors,
  artifacts: screenshotFiles,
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

function expectedRuntimeDiagnostics(mesh) {
  return {
    runtimeAnimationReady: true,
    runtimeBillboardNodes: mesh.runtimeBillboardShapes,
    runtimePathControllers: mesh.runtimePathControllers,
    runtimeUvControllers: mesh.runtimeUvControllers,
    runtimeAlphaControllers: mesh.runtimeAlphaControllers,
  };
}

async function waitForAttachmentState(
  page,
  descriptor,
) {
  const {
    totalMeshes,
    attachmentActors,
    weaponMeshes = totalMeshes,
    expectedBones = [],
    expectedMesh = null,
    requiredEvaluations = {},
    zeroEvaluations = [],
  } = descriptor;
  const expected = {
    totalMeshes,
    attachmentActors,
    weaponMeshes,
    bones: expectedBones,
    mesh: expectedMesh
      ? {
        ...expectedMesh,
        runtime: expectedRuntimeDiagnostics(expectedMesh),
      }
      : null,
    requiredEvaluations,
    zeroEvaluations,
  };
  try {
    await page.waitForFunction(
    ({ expected }) => {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      if (!raw) return false;
      const assets = JSON.parse(raw);
      const render = assets.render ?? {};
      const bones = render.attachmentBones ?? {};
      const expectedBonesReady = expected.bones.every((boneName) => (
        Number.isFinite(bones[boneName]) && bones[boneName] >= 1
      ));
      const exactBoneSet = expected.bones.length === 0
        ? Object.keys(bones).length === 0
        : Object.keys(bones).sort().join('|')
          === [...expected.bones].sort().join('|');
      const meshReady = !expected.mesh || (
        assets.equipmentMeshes ?? []
      ).some((entry) => (
        entry.modelId === expected.mesh.modelId
        && entry.textureId === expected.mesh.textureId
        && entry.status === 'ready'
        && entry.hasGpu === true
        && entry.error === null
        && entry.vertices === expected.mesh.vertices
        && entry.triangles === expected.mesh.triangles
        && entry.runtimeAnimationReady === expected.mesh.runtime.runtimeAnimationReady
        && entry.runtimeBillboardNodes === expected.mesh.runtime.runtimeBillboardNodes
        && entry.runtimePathControllers === expected.mesh.runtime.runtimePathControllers
        && entry.runtimeUvControllers === expected.mesh.runtime.runtimeUvControllers
        && entry.runtimeAlphaControllers === expected.mesh.runtime.runtimeAlphaControllers
      ));
      const requiredReady = Object.entries(expected.requiredEvaluations)
        .every(([key, minimum]) => Number(render[key]) >= minimum);
      const zeroReady = expected.zeroEvaluations
        .every((key) => Number(render[key]) === 0);
      return render.real >= 1
        && render.fallback === 0
        && render.loading === 0
        && render.attachmentMeshes === expected.totalMeshes
        && render.attachmentActors === expected.attachmentActors
        && render.weaponAttachmentMeshes === expected.weaponMeshes
        && render.attachmentLoading === 0
        && Object.keys(render.fallbackReasons ?? {}).length === 0
        && Object.keys(render.attachmentErrors ?? {}).length === 0
        && expectedBonesReady
        && exactBoneSet
        && meshReady
        && requiredReady
        && zeroReady;
    },
    {
      expected,
    },
    { timeout: 45_000 },
    );
  } catch (error) {
    const snapshot = await page.evaluate(() => {
      const raw = document.querySelector('#gameCanvas')?.dataset.characterAssets;
      const assets = raw ? JSON.parse(raw) : null;
      return {
        worldName: document.querySelector('#hudWorldName')?.textContent ?? null,
        render: assets?.render ?? null,
        equipmentMeshes: assets?.equipmentMeshes ?? [],
        attachments: assets?.render?.attachmentBones ?? {},
      };
    }).catch((snapshotError) => ({
      snapshotError: snapshotError.message,
    }));
    throw new Error(
      `${error.message}\nexpected=${JSON.stringify(expected)}\nsnapshot=${JSON.stringify(snapshot)}`,
    );
  }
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
    window.__gayaxR053FrameStepMs = frameStepMs;
    requestAnimationFrame(() => resolve({
      stepMs: window.__gayaxR053FrameStepMs,
      startAt: window.__gayaxR053ControlledFrameAt,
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

function hookPageDiagnostics(page) {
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
}

function assertEquipmentRenderState(render, mesh, step, required, zero) {
  assert.equal(render.real >= 1, true, `${step.key} 未进入真实角色渲染`);
  assert.equal(render.fallback, 0, `${step.key} 存在 fallback`);
  assert.equal(render.attachmentMeshes, 1, `${step.key} 附件数量`);
  assert.equal(render.weaponAttachmentMeshes, 1, `${step.key} 武器附件数量`);
  assert.equal(render.attachmentActors, 1, `${step.key} 附件角色数量`);
  assert.equal(render.attachmentLoading, 0, `${step.key} 仍在加载附件`);
  assert.deepEqual(render.attachmentErrors, {}, `${step.key} 附件错误`);
  assert.deepEqual(
    render.attachmentBones,
    { Dummy_weapon_r: 1 },
    `${step.key} 挂点`,
  );
  for (const [key, minimum] of Object.entries(required)) {
    assert.ok(
      Number(render[key]) >= minimum,
      `${step.key} ${key}=${render[key]}，期望至少 ${minimum}`,
    );
  }
  for (const key of zero) {
    assert.equal(
      render[key],
      0,
      `${step.key} ${key}=${render[key]}，期望为 0`,
    );
  }
  for (const key of runtimeStatKeys) {
    assert.equal(
      Number.isFinite(render[key]),
      true,
      `${step.key} 缺少渲染统计 ${key}`,
    );
  }
  assert.equal(mesh.status, 'ready');
  assert.equal(mesh.hasGpu, true);
  assert.equal(mesh.error, null);
  assert.equal(mesh.vertices, step.mesh.vertices);
  assert.equal(mesh.triangles, step.mesh.triangles);
  assert.equal(mesh.runtimeAnimationReady, true);
  assert.equal(mesh.runtimeBillboardNodes, step.mesh.runtimeBillboardShapes);
  assert.equal(mesh.runtimePathControllers, step.mesh.runtimePathControllers);
  assert.equal(mesh.runtimeUvControllers, step.mesh.runtimeUvControllers);
  assert.equal(mesh.runtimeAlphaControllers, step.mesh.runtimeAlphaControllers);
}

function assertCleanRenderState(render, label) {
  assert.equal(render.attachmentMeshes, 0, `${label} 仍残留附件`);
  assert.equal(render.weaponAttachmentMeshes ?? 0, 0, `${label} 仍残留武器`);
  assert.equal(render.attachmentActors, 0, `${label} 仍残留附件角色`);
  assert.deepEqual(render.attachmentBones, {}, `${label} 挂点未清空`);
  for (const key of runtimeStatKeys) {
    assert.equal(render[key], 0, `${label} ${key} 未归零`);
  }
}

async function setupCharacter(scenario, token) {
  const created = await api('/api/characters', {
    method: 'POST',
    token,
    body: {
      name: scenario.characterName,
      color: scenario.color,
      raceId: 1,
      classId: scenario.classId,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  const character = created.character;
  const initialInventory = app.database.getInventory(character.id);
  const equippedSlots = Array.from(new Set(
    initialInventory
      .map((row) => row.equipped_slot)
      .filter(Boolean),
  ));
  const clearedStarterSlots = [];
  for (const slot of equippedSlots) {
    if (app.database.unequipInventorySlot(character.id, slot)) {
      clearedStarterSlots.push(slot);
    }
  }
  const afterClear = app.database.getInventory(character.id);
  const existingIds = new Set(afterClear.map((row) => row.id));
  app.database.addInventoryItems(
    character.id,
    scenario.steps.map((step) => ({
      itemKey: String(step.itemId),
      quantity: 1,
    })),
    Object.fromEntries(scenario.steps.map((step) => [
      String(step.itemId),
      { stackable: false, maxStack: 1 },
    ])),
    24,
  );
  const addedRows = app.database
    .getInventory(character.id)
    .filter((row) => !existingIds.has(row.id));
  assert.equal(addedRows.length, scenario.steps.length);
  for (const step of scenario.steps) {
    const row = addedRows.find((candidate) => (
      Number(candidate.item_key) === step.itemId
    ));
    assert.ok(row, `角色 ${character.name} 缺少测试物品 ${step.itemId}`);
    step.inventoryItemId = row.id;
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
  return {
    character,
    initialInventoryCount: initialInventory.length,
    clearedStarterSlots,
    addedInventoryIds: scenario.steps.map((step) => step.inventoryItemId),
  };
}

async function runScenario({ token, scenario, characterSetup, baselineKey }) {
  const character = characterSetup.character;
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
    const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    window.__gayaxR053FrameStepMs = null;
    window.__gayaxR053ControlledFrameAt = null;
    window.requestAnimationFrame = (callback) => nativeRequestAnimationFrame(
      (timestamp) => {
        const frameStepMs = Number(window.__gayaxR053FrameStepMs);
        if (!Number.isFinite(frameStepMs) || frameStepMs < 9) {
          callback(timestamp);
          return;
        }
        window.__gayaxR053ControlledFrameAt = Number.isFinite(
          window.__gayaxR053ControlledFrameAt,
        )
          ? window.__gayaxR053ControlledFrameAt + frameStepMs
          : timestamp;
        callback(window.__gayaxR053ControlledFrameAt);
      },
    );
  }, token);
  const page = await context.newPage();
  hookPageDiagnostics(page);
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 20_000 });
    const card = page.locator('#characterList .character-card').filter({
      hasText: scenario.characterName,
    });
    await card.waitFor({ state: 'visible', timeout: 15_000 });
    await card.locator('.enter-button').click();
    await page.locator('#gameView').waitFor({ state: 'visible', timeout: 15_000 });
    await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 60_000 });
    await waitForAttachmentState(page, {
      totalMeshes: 0,
      attachmentActors: 0,
      expectedBones: [],
      zeroEvaluations: runtimeStatKeys,
    });
    const camera = await rotateToFrontAndZoom(page);
    await waitForAttachmentState(page, {
      totalMeshes: 0,
      attachmentActors: 0,
      expectedBones: [],
      zeroEvaluations: runtimeStatKeys,
    });
    await page.waitForTimeout(900);
    const animationClock = await stabilizeAnimationFrameClock(page, 2_000);
    await page.waitForTimeout(150);

    const initialConnection = activeConnection(character.id);
    assert.ok(initialConnection, `${scenario.key} 基础态在线连接不存在`);
    const initialAppearance = structuredClone(
      connectionAppearance(initialConnection),
    );
    const baselineState = await captureState(page);
    const baselineBuffer = await page.screenshot({
      path: screenshotPaths[baselineKey],
    });
    const observations = {
      character: {
        id: character.id,
        name: character.name,
        raceId: character.raceId,
        classId: character.classId,
        genderId: character.genderId,
      },
      camera,
      stabilization: {
        mobAiEnabled: false,
        cameraSource: 'equipment-focus',
        animationFrameStepMs: animationClock.stepMs,
        animationFrameStartAt: animationClock.startAt,
      },
      baseline: {
        state: baselineState,
        appearance: {
          attachments: initialAppearance?.attachments ?? [],
          weaponAttachments: initialAppearance?.weaponAttachments ?? [],
        },
      },
      steps: {},
    };

    assertCleanRenderState(baselineState.characterAssets?.render ?? {}, scenario.key);
    assert.equal(observations.baseline.appearance.attachments.length, 0);
    assert.equal(observations.baseline.appearance.weaponAttachments.length, 0);
    assert.ok(
      baselineState.worldName.includes('国界'),
      `${scenario.key} 未进入目标 3D 世界`,
    );
    assert.ok(
      camera.yawDeltaRadians > 2.8,
      `${scenario.key} 镜头未旋转到正面：${camera.yawDeltaRadians}`,
    );
    assert.ok(
      camera.distanceAfter < camera.distanceBefore * 0.6,
      `${scenario.key} 镜头缩放不足：${camera.distanceBefore} -> ${camera.distanceAfter}`,
    );

    let previousClearedBuffer = baselineBuffer;
    let previousClearedState = baselineState;
    for (const step of scenario.steps) {
      await equipItem(token, character.id, step);
      await waitForAttachmentState(page, {
        totalMeshes: 1,
        attachmentActors: 1,
        expectedBones: ['Dummy_weapon_r'],
        expectedMesh: {
          modelId: step.mesh.modelId,
          textureId: step.mesh.textureId,
          vertices: step.mesh.vertices,
          triangles: step.mesh.triangles,
          runtimeBillboardShapes: step.mesh.runtimeBillboardShapes,
          runtimePathControllers: step.mesh.runtimePathControllers,
          runtimeUvControllers: step.mesh.runtimeUvControllers,
          runtimeAlphaControllers: step.mesh.runtimeAlphaControllers,
        },
        requiredEvaluations: step.requiredEvaluations,
        zeroEvaluations: step.zeroEvaluations,
      });
      await page.waitForTimeout(900);
      const equippedConnection = activeConnection(character.id);
      assert.ok(equippedConnection, `${step.key} 穿戴态在线连接不存在`);
      const equippedAppearance = structuredClone(
        connectionAppearance(equippedConnection),
      );
      const equippedState = await captureState(page);
      const equippedBuffer = await page.screenshot({
        path: screenshotPaths[`${scenario.key}-${step.key}`],
      });
      const equippedWeaponAttachments =
        equippedAppearance?.weaponAttachments ?? [];
      assert.equal(equippedWeaponAttachments.length, 1);
      assert.equal(equippedWeaponAttachments[0].itemId, step.itemId);
      assert.equal(equippedWeaponAttachments[0].selectorModel, step.mesh.modelId);
      assert.equal(
        equippedWeaponAttachments[0].selectorTexture,
        step.mesh.textureId,
      );
      assert.equal(equippedWeaponAttachments[0].sourceSlotName, step.equipSlot);
      assert.equal(
        equippedWeaponAttachments[0].targetBoneName,
        'Dummy_weapon_r',
      );
      assert.equal(equippedWeaponAttachments[0].webRenderReady, true);
      assert.equal(equippedWeaponAttachments[0].visible, true);
      const equippedRender = equippedState.characterAssets?.render ?? {};
      const equippedMesh = (equippedState.characterAssets?.equipmentMeshes ?? [])
        .find((entry) => (
          entry.modelId === step.mesh.modelId
          && entry.textureId === step.mesh.textureId
        ));
      assert.ok(equippedMesh, `${step.key} 缺少装备诊断项`);
      assertEquipmentRenderState(
        equippedRender,
        equippedMesh,
        step,
        step.requiredEvaluations,
        step.zeroEvaluations,
      );

      await unequipSlot(token, character.id, step.equipSlot);
      await waitForAttachmentState(page, {
        totalMeshes: 0,
        attachmentActors: 0,
        expectedBones: [],
        zeroEvaluations: runtimeStatKeys,
      });
      await page.waitForTimeout(900);
      const clearedState = await captureState(page);
      const clearedBuffer = await page.screenshot({
        path: screenshotPaths[`${scenario.key}-${step.key}-cleared`],
      });
      assertCleanRenderState(
        clearedState.characterAssets?.render ?? {},
        `${scenario.key}-${step.key}-cleared`,
      );

      const baselineToEquipped = await analyzeScreenshots(
        page,
        previousClearedBuffer,
        equippedBuffer,
      );
      const equippedToCleared = await analyzeScreenshots(
        page,
        equippedBuffer,
        clearedBuffer,
      );
      const baselineToCleared = await analyzeScreenshots(
        page,
        previousClearedBuffer,
        clearedBuffer,
      );
      for (const [label, stats] of [
        [`${step.key} 穿戴`, baselineToEquipped],
        [`${step.key} 卸下`, equippedToCleared],
      ]) {
        assert.ok(
          stats.changedPixels >= 500,
          `${label} 变化像素过少：${stats.changedPixels}`,
        );
        assert.ok(
          stats.stronglyChangedPixels >= 150,
          `${label} 强变化像素过少：${stats.stronglyChangedPixels}`,
        );
        assert.ok(
          stats.changedPixels > baselineToCleared.changedPixels * 1.5,
          `${label} 未显著超过基线漂移：${stats.changedPixels} vs ${baselineToCleared.changedPixels}`,
        );
        assert.ok(
          stats.stronglyChangedPixels
            > baselineToCleared.stronglyChangedPixels * 1.5,
          `${label} 强变化未显著超过基线漂移：${stats.stronglyChangedPixels} vs ${baselineToCleared.stronglyChangedPixels}`,
        );
      }

      observations.steps[step.key] = {
        item: {
          itemId: step.itemId,
          itemName: step.itemName,
          equipSlot: step.equipSlot,
          inventoryItemId: step.inventoryItemId,
        },
        state: equippedState,
        appearance: {
          attachments: equippedAppearance?.attachments ?? [],
          weaponAttachments: equippedWeaponAttachments,
        },
        clearedState,
        pixels: {
          baselineToEquipped,
          equippedToCleared,
          baselineToCleared,
        },
      };
      previousClearedBuffer = clearedBuffer;
      previousClearedState = clearedState;
    }

    assertCleanRenderState(
      previousClearedState.characterAssets?.render ?? {},
      `${scenario.key}-final`,
    );
    return observations;
  } finally {
    await context.close().catch(() => {});
  }
}

try {
  fs.mkdirSync(outputDir, { recursive: true });
  const registration = await api('/api/register', {
    method: 'POST',
    body: { username, displayName, password },
  });
  const token = registration.token;

  const characterSetups = {};
  for (const scenario of scenarios) {
    characterSetups[scenario.key] = await setupCharacter(scenario, token);
  }

  const meshManifest = {};
  for (const expected of Object.values(recoveredMeshes)) {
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
      (entry) => entry.kind === 'appearance-nif-texture',
    );
    assert.deepEqual(
      nativeTextureRecords.map((entry) => entry.id),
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
      textureUrls: meshBody.textures.map((entry) => entry.url),
    };
  }
  const textureManifest = {};
  for (const textureId of [...new Set(
    Object.values(recoveredMeshes).map((mesh) => mesh.textureId),
  )]) {
    const textureUrl =
      `/api/appearance-assets/textures/${String(textureId).padStart(4, '0')}.png`;
    const response = await fetch(`${baseUrl}${textureUrl}`);
    assert.equal(response.status, 200, `${textureUrl} status`);
    assert.match(response.headers.get('content-type'), /image\/png/);
    textureManifest[textureId] = {
      url: textureUrl,
      bytes: (await response.arrayBuffer()).byteLength,
    };
  }
  const nativeTextureManifest = {};
  for (const nativeTexture of expectedNativeTextures) {
    const textureUrl =
      `/api/appearance-assets/nif-textures/${nativeTexture}.png`;
    const response = await fetch(`${baseUrl}${textureUrl}`);
    assert.equal(response.status, 200, `${textureUrl} status`);
    assert.match(response.headers.get('content-type'), /image\/png/);
    nativeTextureManifest[nativeTexture] = {
      url: textureUrl,
      bytes: (await response.arrayBuffer()).byteLength,
    };
  }

  report.setup = {
    baseUrl,
    targetZoneId,
    targetSpawn,
    starterVillageId: 'gerania-图本萨',
    characters: Object.fromEntries(scenarios.map((scenario) => [
      scenario.key,
      {
        id: characterSetups[scenario.key].character.id,
        name: characterSetups[scenario.key].character.name,
        classId: characterSetups[scenario.key].character.classId,
        initialInventoryCount:
          characterSetups[scenario.key].initialInventoryCount,
        clearedStarterSlots:
          characterSetups[scenario.key].clearedStarterSlots,
        addedInventoryIds:
          characterSetups[scenario.key].addedInventoryIds,
      },
    ])),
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

  report.observations.knight = await runScenario({
    token,
    scenario: scenarios[0],
    characterSetup: characterSetups.knight,
    baselineKey: 'knightBaseline',
  });
  report.observations.warlock = await runScenario({
    token,
    scenario: scenarios[1],
    characterSetup: characterSetups.warlock,
    baselineKey: 'warlockBaseline',
  });

  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.failedRequests.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  for (const expected of Object.values(recoveredMeshes)) {
    const model = String(expected.modelId).padStart(4, '0');
    const response = diagnostics.equipmentMeshResponses.find((entry) => (
      new URL(entry.url).pathname.endsWith(`/meshes/${model}.json`)
    ));
    assert.ok(response, `浏览器未请求模型 ${expected.modelId}`);
    assert.equal(response.status, 200);
  }
  assert.ok(
    diagnostics.equipmentMeshResponses.every((entry) => entry.status === 200),
  );
  assert.ok(
    diagnostics.equipmentTextureResponses.every((entry) => entry.status === 200),
  );
  for (const nativeTexture of expectedNativeTextures) {
    const response = diagnostics.equipmentNifTextureResponses.find((entry) => (
      new URL(entry.url).pathname.endsWith(
        `/nif-textures/${nativeTexture}.png`,
      )
    ));
    assert.ok(response, `浏览器未请求原生贴图 ${nativeTexture}`);
    assert.equal(response.status, 200);
  }
  assert.ok(
    diagnostics.equipmentNifTextureResponses.every(
      (entry) => entry.status === 200,
    ),
  );
  assert.equal(serverErrors.length, 0);

  report.assertions = {
    inMemoryIsolation: true,
    threeExtendedMeshesDecodeViaHttp: true,
    realClass1AndClass2CharactersCreated: true,
    realApiEquipAndUnequip: true,
    frontOrbitAndZoomCaptured: true,
    baselineHasNoAttachmentsOrRuntimeEvaluations: true,
    knightModel305ReadyOnGpuAtDummyWeaponR: true,
    knightModel307ReadyOnGpuAtDummyWeaponR: true,
    warlockModel294ReadyOnGpuAtDummyWeaponR: true,
    runtimeBillboardsEvaluated: true,
    runtimePathControllersEvaluatedFor294: true,
    runtimeUvAndAlphaControllersEvaluatedFor305And307: true,
    nativeTexturesRequestedAndReturned200: true,
    attachAndDetachReturnToCleanBaseline: true,
    pixelDeltaExceedsBaselineDrift: true,
    noBrowserOrServerErrors: true,
  };
  report.status = 'passed';
  report.finishedAt = new Date().toISOString();

  const pixelSummary = {
    knight305: report.observations.knight.steps.model305.pixels,
    knight307: report.observations.knight.steps.model307.pixels,
    warlock294: report.observations.warlock.steps.model294.pixels,
  };
  const renderSummary = {
    knight305:
      report.observations.knight.steps.model305.state.characterAssets.render,
    knight307:
      report.observations.knight.steps.model307.state.characterAssets.render,
    warlock294:
      report.observations.warlock.steps.model294.state.characterAssets.render,
  };
  fs.writeFileSync(reportJsonPath, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportMarkdownPath, [
    '# R-053 扩展恢复装备浏览器闭环探针',
    '',
    `- 结果：**PASS**（${report.finishedAt}）`,
    '- 环境：进程内应用 + `:memory:` SQLite，独立测试账号与角色，不污染正式数据库。',
    '- 角色：`class=1` 骑士与 `class=2` 术士；均位于 Zone 499 安全点 `(12500, 9500)`、等级 80。',
    '- 流程：真实 `/api/inventory/equip` 与 `/api/inventory/unequip` 依次验证骑士 `11123→305`、`20789→307` 与术士 `10445→294`，每次卸下都回到零附件基线。',
    '- API：三个恢复模型 HTTP 解码均返回 `200`，摘要与网格包控制器计数一致。',
    `- 模型 305：392 顶点 / 620 三角形，运行时索引 4 Billboard / 4 UV / 1 Alpha；控制器求值 ${JSON.stringify(renderSummary.knight305)}。`,
    `- 模型 307：360 顶点 / 592 三角形，运行时索引 4 Billboard / 8 UV / 1 Alpha；控制器求值 ${JSON.stringify(renderSummary.knight307)}。`,
    `- 模型 294：203 顶点 / 206 三角形，运行时索引 12 Billboard / 6 Path；控制器求值 ${JSON.stringify(renderSummary.warlock294)}。`,
    `- 原生贴图：\`${expectedNativeTextures.map((name) => `${name}.png`).join('`、`')}\` 均在浏览器端实际请求并返回 \`200\`。`,
    `- 像素变化：305=${pixelSummary.knight305.baselineToEquipped.changedPixels}/${pixelSummary.knight305.baselineToEquipped.stronglyChangedPixels}，307=${pixelSummary.knight307.baselineToEquipped.changedPixels}/${pixelSummary.knight307.baselineToEquipped.stronglyChangedPixels}，294=${pixelSummary.warlock294.baselineToEquipped.changedPixels}/${pixelSummary.warlock294.baselineToEquipped.stronglyChangedPixels}（变化/强变化像素）。`,
    `- 截图：\`${Object.values(report.artifacts).join('`、`')}\`。`,
    '- 边界：`NiPathController` 仅应用原始平移、不模拟 bank/roll；`NiBillboardNode` 非 0/1 模式仍按全向近似；内嵌 `NiPixelData` 尚未支持；未在本探针内评估装备槽持久化跨重启。',
    '',
  ].join('\n'));
  console.log(JSON.stringify({
    ok: true,
    report: reportJsonPath,
    render: renderSummary,
    pixels: pixelSummary,
  }, null, 2));
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  report.finishedAt = new Date().toISOString();
  fs.mkdirSync(outputDir, { recursive: true });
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
