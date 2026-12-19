#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { decodePng } from '../src/magic-frame-analysis.js';
import {
  RF_W027_RUNTIME_SEED_BASE,
  RF_W036_BROWSER_SCHEMA,
  RF_W036_GENERATED_AT,
  RF_W036_ISSUE,
  RF_W036_MANIFEST_SCHEMA,
  RF_W036_WORK_ITEM,
  buildRfW027AttributionReport,
  buildRfW036ActiveZoneMatrix,
  buildRfW036ClassificationMatrix,
  buildRfW036Report,
  createRfW027Random,
  renderRfW036Markdown,
  serializeRfW036Report,
} from '../src/scene-grounding-attribution-qa.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W036_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W036_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W036_FIXED_RAF_TIMESTAMP = 160_000;
export const RF_W036_RAMP_FRAMES = 24;
export const RF_W036_FIXED_WALL_MS = Date.UTC(2026, 11, 19, 0, 0, 0);
export const RF_W036_MINIMUM_SCREENSHOT_BYTES = 50_000;
export const RF_W036_EXPECTED_FILES = Object.freeze([
  'active-zone-matrix.json',
  'classification-matrix.json',
  'report.json',
  'report.md',
  'zone199-bridge-ge-bridge05.png',
  'zone299-village-weiowa.png',
  'zone410-nita.png',
  'zone499-guojie.png',
  'manifest.json',
]);
export const RF_W036_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.01,
});

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w036-scene-grounding-alignment',
);
const failureArtifactPath = path.join(
  projectRoot,
  'output',
  'rf-w036-browser-failure.json',
);
const STORAGE_KEY = 'gayax-web-session-v1';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 4) {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
}

function roundPoint(point, digits = 4) {
  if (!Array.isArray(point)) return null;
  return point.map((value) => roundNullable(value, digits));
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

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function cameraYawTowardPoint(from, target) {
  const dx = Number(target.x) - Number(from.x);
  const dy = Number(target.y) - Number(from.y);
  if (![dx, dy].every(Number.isFinite)) {
    throw new TypeError('相机目标坐标必须是有限数值');
  }
  if (Math.hypot(dx, dy) <= 0.001) return 0;
  return normalizeAngle(Math.atan2(-dx, -dy));
}

export function buildCameraInputPlan(
  currentCamera,
  desiredCamera,
  viewport = RF_W036_VIEWPORT,
) {
  const currentYaw = Number(currentCamera?.yaw);
  const currentPitch = Number(currentCamera?.pitch);
  const currentDistance = Number(currentCamera?.distance);
  const desiredYaw = Number(desiredCamera?.yaw);
  const desiredPitch = Number(desiredCamera?.pitch);
  const desiredDistance = Number(desiredCamera?.distance);
  if (
    ![currentYaw, currentPitch, currentDistance].every(Number.isFinite)
    || ![desiredYaw, desiredPitch, desiredDistance].every(Number.isFinite)
  ) {
    throw new TypeError('相机输入计划需要六个有限数值');
  }
  const width = Number(viewport.width);
  const height = Number(viewport.height);
  const startX = Math.round(width * 0.5);
  const startY = Math.round(height * 0.5);
  const deltaYaw = normalizeAngle(desiredYaw - currentYaw);
  const deltaPitch = desiredPitch - currentPitch;
  const endX = Number((startX - deltaYaw / 0.005).toFixed(3));
  const endY = Number((startY + deltaPitch / 0.004).toFixed(3));
  if (
    endX < 12
    || endX > width - 12
    || endY < 12
    || endY > height - 12
  ) {
    throw new RangeError(`固定相机手势超出视口：(${endX}, ${endY})`);
  }
  const wheelDeltaY = desiredDistance > 0 && currentDistance > 0
    ? Math.log(desiredDistance / currentDistance) / 0.0012
    : 0;
  return {
    drag: {
      button: 'right',
      startX,
      startY,
      endX,
      endY,
    },
    wheel: {
      x: startX,
      y: startY,
      deltaY: Number(wheelDeltaY.toFixed(6)),
    },
    expected: {
      yaw: normalizeAngle(desiredYaw),
      pitch: desiredPitch,
      distance: desiredDistance,
    },
  };
}

export function buildRfW036BrowserScenarios({
  attributionReport = null,
  classificationMatrix = null,
} = {}) {
  const report = attributionReport ?? buildRfW027AttributionReport({
    includeRuntimeProbe: false,
  });
  const matrix = classificationMatrix ?? buildRfW036ClassificationMatrix({
    attributionReport: report,
  });
  const bridge = report.environment.bridge.candidates.find(
    (entry) => entry.instanceId === '199:z101:414',
  );
  assert.ok(bridge, 'RF-W036 缺少桥梁重点场景 199:z101:414');
  assert.equal(bridge.assetId, 'building-ge-bridge05');
  const observer199 = { x: 4739.8, y: 13258.1 };
  const yaw199 = cameraYawTowardPoint(observer199, {
    x: bridge.x,
    y: bridge.y,
  });
  const specs = [
    {
      id: 'zone499-guojie',
      zoneId: '499',
      position: { x: 15028, y: 12585 },
      sourceZoneIds: [
        '400', '401', '402', '403', '404', '405',
        '406', '407', '408', '409', '410',
      ],
      screenshot: 'zone499-guojie.png',
      targetInstanceId: null,
      targetAssetId: null,
      cameraSpec: null,
    },
    {
      id: 'zone410-nita',
      zoneId: '410',
      position: { x: 2500, y: 2500 },
      sourceZoneIds: ['410'],
      screenshot: 'zone410-nita.png',
      targetInstanceId: null,
      targetAssetId: null,
      cameraSpec: null,
    },
    {
      id: 'zone299-village-weiowa',
      zoneId: '299',
      position: { x: 18612, y: 8133 },
      sourceZoneIds: ['200', '201', '202', '203', '204'],
      screenshot: 'zone299-village-weiowa.png',
      targetInstanceId: null,
      targetAssetId: null,
      cameraSpec: null,
    },
    {
      id: 'zone199-bridge-ge-bridge05',
      zoneId: '199',
      position: observer199,
      sourceZoneIds: ['100', '101', '102', '103', '104'],
      screenshot: 'zone199-bridge-ge-bridge05.png',
      targetInstanceId: '199:z101:414',
      targetAssetId: bridge.assetId,
      cameraSpec: {
        yaw: yaw199,
        yawRadians: yaw199,
        pitch: 0.12,
        distance: 60,
        viewport: { ...RF_W036_VIEWPORT },
      },
      target: {
        x: bridge.x,
        y: bridge.y,
      },
    },
  ];
  return specs.map((spec) => {
    const world = WORLDS.get(spec.zoneId);
    assert.ok(world, `RF-W036 缺少 Zone ${spec.zoneId}`);
    const zoneMatrix = matrix.zones[spec.zoneId];
    assert.ok(zoneMatrix, `RF-W036 分类矩阵缺少 Zone ${spec.zoneId}`);
    return {
      ...spec,
      zoneName: world.name,
      layerCount: spec.sourceZoneIds.length,
      expectedEnvironmentTotal:
        zoneMatrix.layerTotals.environment.mapped,
      expectedVegetationTotal:
        zoneMatrix.layerTotals.vegetation.mapped,
      expectedScatterTotal:
        zoneMatrix.layerTotals.scatter.mapped,
      cameraRequest: spec.cameraSpec,
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        naturalTraversalClaimed: false,
        geometryModified: false,
        note:
          '仅在隔离内存服务定位测试角色到固定观察点；未修改地形、几何、高程、pivot 或碰撞。',
      },
    };
  });
}

function sampledColorCount(buffer, stride = 13) {
  const decoded = decodePng(buffer);
  const colors = new Set();
  for (let y = 0; y < decoded.height; y += stride) {
    for (let x = 0; x < decoded.width; x += stride) {
      const offset = (y * decoded.width + x) * 4;
      const key = (
        (decoded.data[offset] << 16)
        | (decoded.data[offset + 1] << 8)
        | decoded.data[offset + 2]
      );
      colors.add(key);
    }
  }
  return colors.size;
}

function comparePng(leftBuffer, rightBuffer) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  if (left.width !== right.width || left.height !== right.height) {
    return { dimensionsEqual: false, changedPixels: null };
  }
  let changedPixels = 0;
  const pixels = left.width * left.height;
  for (let index = 0; index < pixels; index += 1) {
    const offset = index * 4;
    if (
      left.data[offset] !== right.data[offset]
      || left.data[offset + 1] !== right.data[offset + 1]
      || left.data[offset + 2] !== right.data[offset + 2]
    ) {
      changedPixels += 1;
    }
  }
  return {
    dimensionsEqual: true,
    width: left.width,
    height: left.height,
    totalPixels: pixels,
    changedPixels,
  };
}

async function api(baseUrl, endpoint, {
  method = 'GET',
  token,
  body,
} = {}) {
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
      `${method} ${endpoint}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

function createScenarioApplication(zoneId, serverErrors) {
  const seed = (RF_W027_RUNTIME_SEED_BASE ^ Number(zoneId)) >>> 0;
  const random = createRfW027Random(seed);
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    random,
    now: () => RF_W036_FIXED_WALL_MS,
    monotonicNow: () => 0,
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
  return { app, seed };
}

async function createIdentity(app, baseUrl, scenario, index) {
  const suffix = String(index + 1).padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `rfw036z${scenario.zoneId}p${suffix}`,
      displayName: `接地矩阵${suffix}`,
      password: 'RFW036-QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `接地观察${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  app.database.teleportCharacter(created.character.id, {
    worldId: scenario.zoneId,
    x: scenario.position.x,
    y: scenario.position.y,
  });
  const persisted = app.database.getCharacter(created.character.id);
  assert.equal(persisted.worldId, scenario.zoneId);
  assert.ok(Math.abs(persisted.x - scenario.position.x) < 0.01);
  assert.ok(Math.abs(persisted.y - scenario.position.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    fixture: {
      mode: 'isolated-memory-db-position-fixture',
      worldId: persisted.worldId,
      x: round(persisted.x),
      y: round(persisted.y),
    },
  };
}

function attachPageDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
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
        status: response.status(),
        pathname: new URL(response.url()).pathname,
      });
    }
  });
  return diagnostics;
}

async function attachDeterministicRaf(context, token) {
  await context.addInitScript(({
    sessionToken,
    storageKey,
    fixedTimestamp,
  }) => {
    localStorage.setItem(storageKey, sessionToken);
    window.__gayaxCaptureCamera = true;
    const nativeRaf = window.requestAnimationFrame.bind(window);
    const step = 1000 / 60;
    const state = {
      mode: 'native',
      synthetic: null,
      fixedTimestamp,
      frames: 0,
      warmFrames: 0,
      rampFrames: 0,
      frozenFrames: 0,
    };
    window.__w036Raf = state;
    window.requestAnimationFrame = (callback) => nativeRaf((nativeTimestamp) => {
      const loading = document.querySelector('#gameLoading');
      const view = document.querySelector('#gameView');
      if (
        state.mode === 'native'
        && loading?.hidden === true
        && view?.hidden === false
      ) {
        state.mode = 'warming';
        state.synthetic = 100_000;
        state.warmFrames = 0;
      }
      let timestamp;
      if (state.mode === 'native') {
        timestamp = nativeTimestamp;
      } else if (state.mode === 'warming') {
        timestamp = state.synthetic;
        state.synthetic += step;
        state.warmFrames += 1;
      } else if (state.mode === 'ramp') {
        const next = state.synthetic + step;
        state.rampFrames += 1;
        if (next >= fixedTimestamp - 1e-6) {
          state.synthetic = fixedTimestamp;
          state.mode = 'frozen';
          timestamp = fixedTimestamp;
        } else {
          state.synthetic = next;
          timestamp = next;
        }
      } else {
        timestamp = fixedTimestamp;
        state.frozenFrames += 1;
      }
      state.frames += 1;
      callback(timestamp);
    });
  }, {
    sessionToken: token,
    storageKey: STORAGE_KEY,
    fixedTimestamp: RF_W036_FIXED_RAF_TIMESTAMP,
  });
}

async function enterCharacter(page, baseUrl, identity, scenario) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 60_000,
  });
  await page.waitForFunction(({ zoneName }) => {
    const error = document.querySelector('#gameError');
    const errorText = error?.hidden === false
      ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
      : '';
    if (errorText) throw new Error(`进入 Zone ${zoneName} 失败：${errorText}`);
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && document.querySelector('#gameLoading')?.hidden === true
      && Boolean(document.querySelector('#gameCanvas')?.dataset.characterAssets)
    );
  }, { zoneName: scenario.zoneName }, {
    timeout: 120_000,
    polling: 250,
  });
}

async function readCamera(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas) return null;
    if (canvas.__gayaxCameraState) return canvas.__gayaxCameraState;
    const assets = JSON.parse(canvas.dataset.characterAssets || '{}');
    return assets.camera ?? null;
  });
}

async function waitForCamera(page, desired, timeout = 15_000) {
  await page.waitForFunction(({ expected, tolerance }) => {
    const canvas = document.querySelector('#gameCanvas');
    const camera = canvas?.__gayaxCameraState
      ?? JSON.parse(canvas?.dataset.characterAssets || '{}').camera
      ?? null;
    if (!camera) return false;
    const normalize = (radians) => {
      const turn = Math.PI * 2;
      return ((radians % turn) + turn + Math.PI) % turn - Math.PI;
    };
    return (
      Math.abs(normalize(camera.yaw - expected.yaw)) <= tolerance.yaw
      && Math.abs(camera.pitch - expected.pitch) <= tolerance.pitch
      && Math.abs(camera.distance - expected.distance) <= tolerance.distance
    );
  }, {
    expected: desired,
    tolerance: RF_W036_CAMERA_TOLERANCE,
  }, {
    timeout,
    polling: 50,
  });
}

async function applyFixedCamera(page, scenario) {
  if (!scenario.cameraRequest) return null;
  const current = await readCamera(page);
  assert.ok(current, `${scenario.id} 初始相机不可读`);
  const plan = buildCameraInputPlan(
    current,
    scenario.cameraRequest,
    RF_W036_VIEWPORT,
  );
  await page.mouse.move(plan.drag.startX, plan.drag.startY);
  await page.mouse.down({ button: plan.drag.button });
  await page.mouse.move(plan.drag.endX, plan.drag.endY, { steps: 1 });
  await page.mouse.up({ button: plan.drag.button });
  await page.waitForTimeout(120);
  const afterDrag = await readCamera(page);
  const yawError = Math.abs(
    normalizeAngle(afterDrag.yaw - plan.expected.yaw),
  );
  const pitchError = Math.abs(afterDrag.pitch - plan.expected.pitch);
  if (
    yawError > RF_W036_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W036_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `${scenario.id} 鼠标拖拽相机未命中：yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    scenario.cameraRequest,
    RF_W036_VIEWPORT,
  );
  await page.mouse.move(wheelPlan.wheel.x, wheelPlan.wheel.y);
  await page.mouse.wheel(0, wheelPlan.wheel.deltaY);
  await waitForCamera(page, wheelPlan.expected);
  return {
    gesture: {
      drag: plan.drag,
      wheel: wheelPlan.wheel,
    },
  };
}

async function waitForWorldLoaded(page, scenario) {
  await page.waitForFunction(({
    zoneId,
    zoneName,
    layerCount,
    expectedEnvironmentTotal,
    expectedVegetationTotal,
    expectedScatterTotal,
  }) => {
    const error = document.querySelector('#gameError');
    const errorText = !error?.hidden
      ? document.querySelector('#gameErrorText')?.textContent?.trim()
      : '';
    if (errorText) throw new Error(`进入 Zone ${zoneName} 失败：${errorText}`);
    const canvas = document.querySelector('#gameCanvas');
    let assets;
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const raf = window.__w036Raf;
    if (raf?.mode !== 'warming' || raf.warmFrames < 45) return false;
    const baseMap = assets.baseMap;
    const requestLog = baseMap?.requestLog;
    if (
      document.querySelector('#hudWorldName')?.textContent?.trim() !== zoneName
      || document.querySelector('#gameLoading')?.hidden !== true
      || !baseMap
      || String(baseMap.worldId) !== zoneId
      || baseMap?.layerCount !== layerCount
      || !Array.isArray(requestLog)
      || requestLog.length !== layerCount
      || requestLog.some((entry) => entry.status !== 'ready')
      || baseMap?.textureReady !== true
      || assets.clientDetail?.texturesReady !== true
    ) {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    return (
      (assets.environment?.total ?? -1) >= expectedEnvironmentTotal
      && (assets.environment?.loading ?? 1) === 0
      && Object.keys(assets.environment?.errors ?? {}).length === 0
      && (assets.vegetation?.total ?? -1) >= expectedVegetationTotal
      && (assets.vegetation?.loading ?? 1) === 0
      && Object.keys(assets.vegetation?.errors ?? {}).length === 0
      && (assets.scatter?.total ?? -1) >= expectedScatterTotal
      && (assets.scatter?.loading ?? 1) === 0
      && Object.keys(assets.scatter?.errors ?? {}).length === 0
      && (assets.render?.loading ?? 1) === 0
      && (assets.render?.fallback ?? 1) === 0
      && (assets.render?.real ?? 0) > 0
      && (scheduler.modelDecode?.active ?? 0) === 0
      && (scheduler.modelDecode?.queued ?? 0) === 0
      && (scheduler.gpuUpload?.queueLength ?? 0) === 0
      && (scheduler.gpuUpload?.queued ?? 0) === 0
      && (scheduler.streaming?.pendingPatchCount ?? 0) === 0
      && (scheduler.streaming?.queuedPatchCount ?? 0) === 0
      && (scheduler.terrainPreparation?.activeCount ?? 0) === 0
      && (scheduler.terrainPreparation?.queuedCount ?? 0) === 0
    );
  }, {
    zoneId: scenario.zoneId,
    zoneName: scenario.zoneName,
    layerCount: scenario.layerCount,
    expectedEnvironmentTotal: scenario.expectedEnvironmentTotal,
    expectedVegetationTotal: scenario.expectedVegetationTotal,
    expectedScatterTotal: scenario.expectedScatterTotal,
  }, {
    timeout: 180_000,
    polling: 250,
  });
}

async function freezeAndSettle(page, scenario) {
  await page.evaluate(({
    fixedTimestamp,
    rampFrames,
  }) => {
    const state = window.__w036Raf;
    if (!state) throw new Error('W036 rAF 状态缺失');
    const step = 1000 / 60;
    state.synthetic = fixedTimestamp - rampFrames * step;
    state.fixedTimestamp = fixedTimestamp;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedTimestamp: RF_W036_FIXED_RAF_TIMESTAMP,
    rampFrames: RF_W036_RAMP_FRAMES,
  });
  await page.waitForFunction(({ fixedTimestamp, scenario }) => {
    const state = window.__w036Raf;
    if (!state || state.mode !== 'frozen') return false;
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    if (
      scheduler.modelDecode?.active !== 0
      || scheduler.modelDecode?.queued !== 0
      || scheduler.gpuUpload?.queueLength !== 0
      || scheduler.gpuUpload?.queued !== 0
      || scheduler.streaming?.pendingPatchCount !== 0
      || scheduler.streaming?.queuedPatchCount !== 0
      || scheduler.terrainPreparation?.activeCount !== 0
      || scheduler.terrainPreparation?.queuedCount !== 0
    ) {
      return false;
    }
    const environment = assets.environment ?? {};
    const targetReady = !scenario.targetAssetId || (
      assets.environmentModels?.[scenario.targetAssetId]?.status === 'ready'
      && assets.environmentModels?.[scenario.targetAssetId]?.hasGpu === true
      && assets.environmentModels?.[scenario.targetAssetId]?.error === null
      && Number(environment.byAsset?.[scenario.targetAssetId]) > 0
    );
    return (
      environment.loading === 0
      && assets.vegetation?.loading === 0
      && assets.scatter?.loading === 0
      && (environment.real > 0
        || assets.vegetation?.real > 0
        || assets.scatter?.real > 0
        || assets.scheduler?.terrainDraw?.drawn > 0)
      && targetReady
      && state.fixedTimestamp === fixedTimestamp
    );
  }, {
    fixedTimestamp: RF_W036_FIXED_RAF_TIMESTAMP,
    scenario: {
      targetAssetId: scenario.targetAssetId,
    },
  }, {
    timeout: 120_000,
    polling: 250,
  });
  await page.waitForTimeout(400);
}

function compactCamera(camera) {
  if (!camera) return null;
  return {
    yaw: round(camera.yaw, 9),
    pitch: round(camera.pitch, 9),
    distance: round(camera.distance, 9),
    effectiveDistance: round(camera.effectiveDistance, 9),
    heightOffset: round(camera.heightOffset, 9),
    target: Array.isArray(camera.target)
      ? camera.target.map((value) => round(value, 6))
      : null,
    eye: Array.isArray(camera.eye)
      ? camera.eye.map((value) => round(value, 6))
      : null,
  };
}

function compactMovement(movement) {
  if (!movement) return null;
  return {
    at: roundNullable(movement.at),
    authoritativeX: roundNullable(movement.authoritativeX),
    authoritativeY: roundNullable(movement.authoritativeY),
    visualX: roundNullable(movement.visualX),
    visualY: roundNullable(movement.visualY),
    visualLag: roundNullable(movement.visualLag),
    predictionError: roundNullable(movement.predictionError),
    speed: roundNullable(movement.speed),
    z: roundNullable(movement.z),
    rz: roundNullable(movement.rz),
    grounded: movement.grounded,
    terrainCollisionUsable: movement.terrainCollisionUsable,
  };
}

function compactSceneStats(stats) {
  if (!stats) return null;
  return {
    total: stats.total,
    considered: stats.considered,
    real: stats.real,
    skipped: stats.skipped,
    loading: stats.loading,
    culled: stats.culled,
    culledByDistance: stats.culledByDistance,
    culledByFrustum: stats.culledByFrustum,
    candidateCount: stats.candidateCount,
    cappedByBudget: stats.cappedByBudget,
    drawCalls: stats.drawCalls,
    errors: { ...(stats.errors ?? {}) },
    byKind: { ...(stats.byKind ?? {}) },
    skipReasons: { ...(stats.skipReasons ?? {}) },
  };
}

async function readPageState(page, scenario) {
  return page.evaluate(({
    targetAssetId,
  }) => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    const environment = assets.environment ?? {};
    const baseMap = assets.baseMap ?? null;
    const targetModel = targetAssetId
      ? assets.environmentModels?.[targetAssetId] ?? null
      : null;
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      errorText: (
        !document.querySelector('#gameError')?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      environment: assets.environment
        ? {
            total: environment.total,
            considered: environment.considered,
            real: environment.real,
            skipped: environment.skipped,
            loading: environment.loading,
            culled: environment.culled,
            culledByDistance: environment.culledByDistance,
            culledByFrustum: environment.culledByFrustum,
            candidateCount: environment.candidateCount,
            cappedByBudget: environment.cappedByBudget,
            drawCalls: environment.drawCalls,
            alphaBlendInstances: environment.alphaBlendInstances,
            errors: { ...(environment.errors ?? {}) },
            byKind: { ...(environment.byKind ?? {}) },
            targetDrawn: targetAssetId
              ? Number(environment.byAsset?.[targetAssetId] ?? 0)
              : null,
          }
        : null,
      vegetation: assets.vegetation
        ? {
            total: assets.vegetation.total,
            considered: assets.vegetation.considered,
            real: assets.vegetation.real,
            loading: assets.vegetation.loading,
            culled: assets.vegetation.culled,
            drawCalls: assets.vegetation.drawCalls,
            errors: { ...(assets.vegetation.errors ?? {}) },
            byKind: { ...(assets.vegetation.byKind ?? {}) },
          }
        : null,
      scatter: assets.scatter
        ? {
            total: assets.scatter.total,
            considered: assets.scatter.considered,
            real: assets.scatter.real,
            loading: assets.scatter.loading,
            culled: assets.scatter.culled,
            drawCalls: assets.scatter.drawCalls,
            errors: { ...(assets.scatter.errors ?? {}) },
            byKind: { ...(assets.scatter.byKind ?? {}) },
          }
        : null,
      targetModel: targetModel
        ? {
            assetId: targetModel.assetId,
            status: targetModel.status,
            hasGpu: targetModel.hasGpu,
            error: targetModel.error ?? null,
            primitiveCount:
              targetModel.primitiveCount ?? targetModel.primitives ?? null,
            drawableBatchCount:
              targetModel.drawableBatchCount
              ?? targetModel.drawableBatches
              ?? null,
            vertexCount: targetModel.vertexCount ?? targetModel.vertices ?? null,
            triangleCount:
              targetModel.triangleCount ?? targetModel.triangles ?? null,
            textureCount:
              targetModel.textureCount ?? targetModel.textures ?? null,
          }
        : null,
      render: assets.render
        ? {
            total: assets.render.total,
            real: assets.render.real,
            loading: assets.render.loading,
            fallback: assets.render.fallback,
            errors: { ...(assets.render.errors ?? {}) },
          }
        : null,
      baseMap: baseMap
        ? {
            worldId: baseMap.worldId,
            layerCount: baseMap.layerCount,
            textureReady: baseMap.textureReady,
            textureEncoding: baseMap.textureEncoding,
            textureFormat: baseMap.textureFormat,
            uploadedLayerCount: baseMap.uploadedLayerCount,
            failedLayerCount: baseMap.failedLayerCount,
            errorCount: baseMap.errorCount,
            errors: { ...(baseMap.errors ?? {}) },
            blockers: (baseMap.blockers ?? []).map((entry) => ({ ...entry })),
            layers: (baseMap.layers ?? []).map((entry) => ({
              layerIndex: entry.layerIndex,
              sourceZoneId: entry.sourceZoneId,
              encoding: entry.encoding,
              requestedAssetUrl: entry.requestedAssetUrl,
              status: entry.status,
              bytes: entry.bytes,
              width: entry.width,
              height: entry.height,
              mipMapCount: entry.mipMapCount,
              fourCC: entry.fourCC,
            })),
          }
        : null,
      clientDetail: assets.clientDetail
        ? {
            status: assets.clientDetail.status,
            texturesReady: assets.clientDetail.texturesReady,
            renderReady: assets.clientDetail.renderReady,
            uploadedDetailLayerCount:
              assets.clientDetail.uploadedDetailLayerCount,
            uploadedDecalLayerCount:
              assets.clientDetail.uploadedDecalLayerCount,
            errors: { ...(assets.clientDetail.errors ?? {}) },
          }
        : null,
      terrainDraw: assets.scheduler?.terrainDraw
        ? { ...assets.scheduler.terrainDraw }
        : null,
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      raf: window.__w036Raf
        ? {
            mode: window.__w036Raf.mode,
            fixedTimestamp: window.__w036Raf.fixedTimestamp,
          }
        : null,
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
      },
      canvas: {
        width: canvas?.width ?? null,
        height: canvas?.height ?? null,
        clientWidth: canvas?.clientWidth ?? null,
        clientHeight: canvas?.clientHeight ?? null,
      },
    };
  }, { targetAssetId: scenario.targetAssetId });
}

async function captureStableScreenshot(page) {
  const overlayState = await page.evaluate(() => {
    const view = document.querySelector('#gameView');
    const canvas = document.querySelector('#gameCanvas');
    if (!view || !canvas) return { elementCount: 0, visibleOverlayCount: null };
    const elements = [...view.children].filter((element) => element !== canvas);
    const hideOverlays = () => {
      for (const element of view.children) {
        if (element !== canvas && element.hidden !== true) element.hidden = true;
      }
    };
    hideOverlays();
    const previous = window.__w036OverlayGuard;
    if (previous?.observer) previous.observer.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w036OverlayGuard = guard;
    return {
      elementCount: elements.length,
      visibleOverlayCount: elements.filter((element) => (
        element.hidden !== true
        || getComputedStyle(element).display !== 'none'
      )).length,
    };
  });
  assert.ok(overlayState.elementCount > 0, '未找到 HUD 叠层');
  assert.equal(overlayState.visibleOverlayCount, 0);
  await page.waitForTimeout(250);
  const first = await page.screenshot({ type: 'png', fullPage: false });
  await page.waitForTimeout(250);
  const second = await page.screenshot({ type: 'png', fullPage: false });
  const dimensions = pngDimensions(first);
  assert.deepEqual(dimensions, {
    width: RF_W036_VIEWPORT.width,
    height: RF_W036_VIEWPORT.height,
  });
  assert.ok(first.length >= RF_W036_MINIMUM_SCREENSHOT_BYTES);
  const diff = comparePng(first, second);
  assert.equal(diff.dimensionsEqual, true);
  assert.equal(diff.changedPixels, 0, '同一冻结帧截图存在像素差');
  const sampledColorCount = sampledColorCountForBuffer(first);
  assert.ok(sampledColorCount > 1, '截图像素为纯色');
  return {
    buffer: first,
    overlayState,
    diff,
    sampledColorCount,
  };
}

function sampledColorCountForBuffer(buffer) {
  return sampledColorCount(buffer);
}

function compactDiagnostics(diagnostics, serverErrors) {
  return {
    consoleErrors: [...diagnostics.consoleErrors],
    pageErrors: [...diagnostics.pageErrors],
    requestFailures: [...diagnostics.requestFailures],
    failedResponses: diagnostics.failedResponses.map((entry) => ({
      ...entry,
    })),
    serverErrors: [...serverErrors],
  };
}

function buildScenarioChecks({
  scenario,
  state,
  diagnostics,
  screenshot,
}) {
  const environment = state.environment;
  const baseMap = state.baseMap;
  const movement = state.movement;
  const camera = state.camera;
  const cameraExact = !scenario.cameraRequest || (
    camera
    && Math.abs(normalizeAngle(camera.yaw - scenario.cameraRequest.yaw))
      <= RF_W036_CAMERA_TOLERANCE.yaw
    && Math.abs(camera.pitch - scenario.cameraRequest.pitch)
      <= RF_W036_CAMERA_TOLERANCE.pitch
    && Math.abs(camera.distance - scenario.cameraRequest.distance)
      <= RF_W036_CAMERA_TOLERANCE.distance
  );
  return {
    worldNameExact: state.worldName === scenario.zoneName,
    fixturePositionExact: Boolean(
      movement
      && Math.abs(movement.authoritativeX - scenario.position.x) <= 0.5
      && Math.abs(movement.authoritativeY - scenario.position.y) <= 0.5,
    ),
    environmentReady: Boolean(
      environment
      && environment.total >= scenario.expectedEnvironmentTotal
      && environment.loading === 0
      && Object.keys(environment.errors).length === 0
    ),
    vegetationReady: Boolean(
      state.vegetation
      && state.vegetation.total >= scenario.expectedVegetationTotal
      && state.vegetation.loading === 0
      && Object.keys(state.vegetation.errors).length === 0
    ),
    scatterReady: Boolean(
      state.scatter
      && state.scatter.total >= scenario.expectedScatterTotal
      && state.scatter.loading === 0
      && Object.keys(state.scatter.errors).length === 0
    ),
    sceneDrawn: Boolean(
      environment?.real > 0
      || state.vegetation?.real > 0
      || state.scatter?.real > 0
      || state.terrainDraw?.drawn > 0
    ),
    targetAssetReady: !scenario.targetAssetId || Boolean(
      state.targetModel
      && state.targetModel.status === 'ready'
      && state.targetModel.hasGpu === true
      && state.targetModel.error === null
      && environment?.targetDrawn > 0,
    ),
    characterRenderReady: Boolean(
      state.render
      && state.render.loading === 0
      && state.render.fallback === 0
      && state.render.real > 0
    ),
    baseMapWorldExact: Boolean(
      baseMap
      && String(baseMap.worldId) === scenario.zoneId
      && baseMap.layerCount === scenario.layerCount
    ),
    baseMapLayersExact: Boolean(
      baseMap
      && baseMap.layers.length === scenario.layerCount
      && baseMap.layers.every((layer, index) => (
        layer.layerIndex === index
        && layer.sourceZoneId === scenario.sourceZoneIds[index]
        && layer.status === 'ready'
      ))
    ),
    baseMapTextureReady: Boolean(
      baseMap
      && baseMap.textureReady === true
      && baseMap.uploadedLayerCount === scenario.layerCount
      && baseMap.failedLayerCount === 0
      && baseMap.errorCount === 0
      && baseMap.blockers.length === 0,
    ),
    clientDetailReady: Boolean(
      state.clientDetail
      && state.clientDetail.texturesReady === true
      && Object.keys(state.clientDetail.errors ?? {}).length === 0,
    ),
    cameraExact,
    diagnosticsClean: [
      diagnostics.consoleErrors,
      diagnostics.pageErrors,
      diagnostics.requestFailures,
      diagnostics.failedResponses,
      diagnostics.serverErrors,
    ].every((entries) => entries.length === 0),
    screenshotValid: Boolean(
      screenshot
      && screenshot.width === RF_W036_VIEWPORT.width
      && screenshot.height === RF_W036_VIEWPORT.height
      && screenshot.bytes >= RF_W036_MINIMUM_SCREENSHOT_BYTES
      && screenshot.sampledColorCount > 1
      && screenshot.withinRunChangedPixels === 0
    ),
    viewportExact: Boolean(
      state.viewport.innerWidth === RF_W036_VIEWPORT.width
      && state.viewport.innerHeight === RF_W036_VIEWPORT.height
      && state.viewport.scrollWidth <= state.viewport.innerWidth
    ),
  };
}

async function runScenario(browser, runtime, scenario, index) {
  const {
    app,
    baseUrl,
    serverErrors,
  } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createIdentity(app, baseUrl, scenario, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W036_VIEWPORT.width,
      height: RF_W036_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W036_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  try {
    await attachDeterministicRaf(context, identity.token);
    const page = await context.newPage();
    const diagnostics = attachPageDiagnostics(page);
    await enterCharacter(page, baseUrl, identity, scenario);
    await waitForWorldLoaded(page, scenario);
    const cameraSetup = await applyFixedCamera(page, scenario);
    await freezeAndSettle(page, scenario);
    const state = await readPageState(page, scenario);
    const screenshotCapture = await captureStableScreenshot(page);
    const screenshot = {
      path: scenario.screenshot,
      width: RF_W036_VIEWPORT.width,
      height: RF_W036_VIEWPORT.height,
      bytes: screenshotCapture.buffer.length,
      sha256: sha256(screenshotCapture.buffer),
      sampledColorCount: screenshotCapture.sampledColorCount,
      withinRunChangedPixels: screenshotCapture.diff.changedPixels,
    };
    const scenarioDiagnostics = compactDiagnostics(
      diagnostics,
      serverErrors.slice(serverErrorStart),
    );
    const checks = buildScenarioChecks({
      scenario,
      state,
      diagnostics: scenarioDiagnostics,
      screenshot,
    });
    const failedChecks = Object.entries(checks)
      .filter(([, value]) => value !== true)
      .map(([key]) => key);
    if (failedChecks.length > 0) {
      throw new Error(
        `Scenario ${scenario.id} checks 失败：${failedChecks.join(', ')}；`
        + `state=${JSON.stringify(state)}；`
        + `diagnostics=${JSON.stringify(scenarioDiagnostics)}`,
      );
    }
    const record = {
      id: scenario.id,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      position: { ...scenario.position },
      sourceZoneIds: [...scenario.sourceZoneIds],
      layerCount: scenario.layerCount,
      targetInstanceId: scenario.targetInstanceId,
      targetAssetId: scenario.targetAssetId,
      screenshot: scenario.screenshot,
      fixture: {
        ...identity.fixture,
        ...scenario.fixture,
      },
      cameraRequest: scenario.cameraRequest,
      cameraSetup,
      observed: {
        camera: compactCamera(state.camera),
        movement: compactMovement(state.movement),
        environment: state.environment,
        vegetation: state.vegetation,
        scatter: state.scatter,
        targetModel: state.targetModel,
        render: state.render,
        baseMap: state.baseMap,
        clientDetail: state.clientDetail,
        terrainDraw: state.terrainDraw,
        raf: state.raf,
        viewport: state.viewport,
        canvas: state.canvas,
        overlayState: screenshotCapture.overlayState,
        withinRunPixelDiff: screenshotCapture.diff,
      },
      diagnostics: scenarioDiagnostics,
      screenshotMetadata: screenshot,
      checks,
    };
    return {
      record,
      buffer: screenshotCapture.buffer,
    };
  } finally {
    await context.close().catch(() => {});
  }
}

export function buildRfW036BrowserEvidence(scenarioRecords, staticReport) {
  const scenarios = scenarioRecords.map((entry) => ({
    ...entry,
    reportSchema: staticReport.schema,
  }));
  const errorCount = (key) => scenarios.reduce(
    (sum, scenario) => sum + (scenario.diagnostics?.[key]?.length ?? 0),
    0,
  );
  const failed = scenarios.filter((scenario) => (
    Object.values(scenario.checks ?? {}).some((value) => value !== true)
  )).length;
  return {
    schema: RF_W036_BROWSER_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    reportSchema: staticReport.schema,
    browser: 'headless Chromium + SwiftShader WebGL',
    viewport: { ...RF_W036_VIEWPORT },
    fixedRafTimestamp: RF_W036_FIXED_RAF_TIMESTAMP,
    scenarios,
    summary: {
      scenarios: scenarios.length,
      passed: scenarios.length - failed,
      failed,
      screenshots: scenarios.length,
      consoleErrors: errorCount('consoleErrors'),
      pageErrors: errorCount('pageErrors'),
      requestFailures: errorCount('requestFailures'),
      failedResponses: errorCount('failedResponses'),
      serverErrors: errorCount('serverErrors'),
    },
  };
}

export function buildRfW036FailureArtifact({
  scenario = null,
  error,
  completedScenarioIds = [],
} = {}) {
  const message = error instanceof Error
    ? error.stack || error.message
    : String(error);
  return {
    schema: 'gayax-rf-w036-browser-failure-v1',
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    status: 'fail-closed',
    residual: {
      id: 'RF-W036-R07',
      area: 'chromium-runtime-diagnostics',
      status: 'fail-closed-browser-failure',
      scenarioId: scenario?.id ?? null,
      zoneId: scenario?.zoneId ?? null,
      completedScenarioIds: [...completedScenarioIds],
      message,
      noFakeOrReusedImages: true,
      mainExactSetUntouched: true,
    },
    rule:
      '任一 Chromium 场景、服务器、截图或诊断失败均立即停止；不伪造截图、不复用旧图、不覆盖主 exact-set。',
  };
}

function assertSafeW036OutputDirectory(directory) {
  const resolved = path.resolve(directory);
  const base = path.basename(resolved);
  if (
    resolved === path.parse(resolved).root
    || !/^rf-w036(?:-|$)/.test(base)
  ) {
    throw new Error(`拒绝写入非 RF-W036 专用目录：${resolved}`);
  }
  return resolved;
}

export function buildRfW036OutputArtifacts(report, screenshotBuffers) {
  assert.ok(report?.browserEvidence, 'RF-W036 缺少 browserEvidence');
  assert.equal(report.browserEvidence.scenarios.length, 4);
  const expectedScreenshots = RF_W036_EXPECTED_FILES.filter(
    (name) => name.endsWith('.png'),
  );
  const actualScreenshots = report.browserEvidence.scenarios
    .map((scenario) => scenario.screenshot)
    .sort();
  assert.deepEqual(actualScreenshots, expectedScreenshots);
  const reportJsonText = serializeRfW036Report(report);
  const reportMarkdownText = `${renderRfW036Markdown(report)}`;
  const buffers = new Map([
    [
      'classification-matrix.json',
      Buffer.from(`${JSON.stringify(report.classificationMatrix, null, 2)}\n`),
    ],
    [
      'active-zone-matrix.json',
      Buffer.from(`${JSON.stringify(report.activeZoneMatrix, null, 2)}\n`),
    ],
    ['report.json', Buffer.from(reportJsonText)],
    ['report.md', Buffer.from(reportMarkdownText)],
  ]);
  for (const scenario of report.browserEvidence.scenarios) {
    const buffer = screenshotBuffers.get(scenario.screenshot);
    assert.ok(Buffer.isBuffer(buffer), `缺少截图缓存 ${scenario.screenshot}`);
    assert.equal(buffer.length, scenario.screenshotMetadata.bytes);
    assert.equal(sha256(buffer), scenario.screenshotMetadata.sha256);
    buffers.set(scenario.screenshot, buffer);
  }
  const orderedNonManifestFiles = RF_W036_EXPECTED_FILES.filter(
    (name) => name !== 'manifest.json',
  );
  const files = orderedNonManifestFiles.map((name) => {
    const buffer = buffers.get(name);
    assert.ok(Buffer.isBuffer(buffer), `缺少产物 ${name}`);
    return fileRecord(name, buffer);
  });
  const manifest = {
    schema: RF_W036_MANIFEST_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    exactFileSet: [...RF_W036_EXPECTED_FILES],
    selfExcluded: 'manifest.json',
    outputsExcludeManifestHash: true,
    files,
    summary: {
      rawModernRecords:
        report.classificationMatrix.summary.rawReconciliation.rawModernRecords,
      mappedSceneRecords:
        report.classificationMatrix.summary.rawReconciliation.mappedSceneRecords,
      rawExceptions:
        report.classificationMatrix.summary.rawReconciliation.rawExceptions,
      diagnosticOnlyRecords:
        report.classificationMatrix.summary.rawReconciliation
          .diagnosticOnlyRecords,
      activeZoneCount:
        report.activeZoneMatrix.summary.activeZoneCount,
      auditedMappedZoneCount:
        report.activeZoneMatrix.summary.auditedMappedZoneCount,
      explicitlyUnauditedActiveInteriorCount:
        report.activeZoneMatrix.summary.explicitlyUnauditedActiveInteriorCount,
      browserScenarios: report.browserEvidence.summary.scenarios,
      browserPassed: report.browserEvidence.summary.passed,
      browserFailed: report.browserEvidence.summary.failed,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
    },
  };
  const manifestJsonText = `${JSON.stringify(manifest, null, 2)}\n`;
  buffers.set('manifest.json', Buffer.from(manifestJsonText));
  return {
    buffers,
    manifest,
    reportJsonText,
    reportMarkdownText,
    manifestJsonText,
  };
}

export function writeRfW036OutputDirectory(
  outputDirectory,
  report,
  screenshotBuffers,
) {
  const resolved = assertSafeW036OutputDirectory(outputDirectory);
  const artifacts = buildRfW036OutputArtifacts(report, screenshotBuffers);
  fs.mkdirSync(resolved, { recursive: true });
  for (const entry of fs.readdirSync(resolved)) {
    fs.rmSync(path.join(resolved, entry), { recursive: true, force: true });
  }
  for (const name of RF_W036_EXPECTED_FILES) {
    const buffer = artifacts.buffers.get(name);
    assert.ok(Buffer.isBuffer(buffer), `缺少写入产物 ${name}`);
    fs.writeFileSync(path.join(resolved, name), buffer);
  }
  return artifacts;
}

export function verifyRfW036QaDirectory(directory) {
  const mismatches = [];
  let actualFiles = [];
  try {
    actualFiles = fs.readdirSync(directory).sort();
  } catch {
    return {
      passed: false,
      checkedFiles: 0,
      matchedFiles: 0,
      mismatches: [{ code: 'output-directory-missing' }],
    };
  }
  const expected = [...RF_W036_EXPECTED_FILES].sort();
  if (
    JSON.stringify(actualFiles) !== JSON.stringify(expected)
    || actualFiles.some((name) => (
      !fs.statSync(path.join(directory, name)).isFile()
    ))
  ) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected,
      actual: actualFiles,
    });
  }
  let manifest = null;
  try {
    manifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'),
    );
  } catch {
    mismatches.push({ code: 'manifest-invalid-json' });
  }
  if (manifest) {
    if (manifest.schema !== RF_W036_MANIFEST_SCHEMA) {
      mismatches.push({ code: 'manifest-schema-mismatch' });
    }
    if (manifest.selfExcluded !== 'manifest.json') {
      mismatches.push({ code: 'manifest-self-exclusion-invalid' });
    }
    if (manifest.outputsExcludeManifestHash !== true) {
      mismatches.push({ code: 'manifest-includes-self-hash' });
    }
    const expectedNonManifest = RF_W036_EXPECTED_FILES
      .filter((name) => name !== 'manifest.json');
    const listedPaths = (manifest.files ?? []).map((entry) => entry.path);
    if (JSON.stringify(listedPaths) !== JSON.stringify(expectedNonManifest)) {
      mismatches.push({
        code: 'manifest-file-list-mismatch',
        expected: expectedNonManifest,
        actual: listedPaths,
      });
    }
    if (
      !Array.isArray(manifest.exactFileSet)
      || JSON.stringify([...manifest.exactFileSet].sort())
        !== JSON.stringify(expected)
    ) {
      mismatches.push({ code: 'manifest-exact-set-mismatch' });
    }
    for (const record of manifest.files ?? []) {
      const target = path.join(directory, record.path);
      if (!fs.existsSync(target)) {
        mismatches.push({ code: 'file-missing', path: record.path });
        continue;
      }
      const buffer = fs.readFileSync(target);
      if (buffer.length !== record.bytes) {
        mismatches.push({ code: 'file-bytes-mismatch', path: record.path });
      }
      if (sha256(buffer) !== record.sha256) {
        mismatches.push({ code: 'file-sha256-mismatch', path: record.path });
      }
      if (record.path.endsWith('.png')) {
        const dimensions = pngDimensions(buffer);
        if (
          !dimensions
          || dimensions.width !== RF_W036_VIEWPORT.width
          || dimensions.height !== RF_W036_VIEWPORT.height
        ) {
          mismatches.push({ code: 'screenshot-dimensions-mismatch', path: record.path });
        }
        if (buffer.length < RF_W036_MINIMUM_SCREENSHOT_BYTES) {
          mismatches.push({ code: 'screenshot-too-small', path: record.path });
        }
        try {
          if (sampledColorCount(buffer) <= 1) {
            mismatches.push({ code: 'screenshot-solid-color', path: record.path });
          }
        } catch {
          mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
        }
      }
    }
  }
  return {
    passed: mismatches.length === 0,
    checkedFiles: RF_W036_EXPECTED_FILES.length,
    matchedFiles: mismatches.length === 0
      ? RF_W036_EXPECTED_FILES.length
      : 0,
    mismatches,
  };
}

function parseArgs(argv) {
  const options = { write: false, verify: false, help: false };
  for (const argument of argv) {
    if (argument === '--write') options.write = true;
    else if (argument === '--verify') options.verify = true;
    else if (argument === '--help' || argument === '-h') options.help = true;
    else throw new Error(`未知参数：${argument}`);
  }
  if (options.write && options.verify) {
    throw new Error('--write 与 --verify 不能同时使用');
  }
  return options;
}

function printHelp() {
  process.stdout.write([
    '用法：node scripts/qa-rf-w036-scene-grounding-browser.mjs [选项]',
    '',
    '  --write   运行真实 headless Chromium 四场景取证并写 9 文件 exact-set',
    '  --verify  只读回读既有 9 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等同于 --verify；任一浏览器/服务器/截图失败均 fail-closed。',
    '',
  ].join('\n'));
}

function printWriteSummary(outputDirectory, artifacts) {
  const report = JSON.parse(artifacts.reportJsonText);
  process.stdout.write([
    '[qa-rf-w036-scene-grounding-browser] written',
    `raw/mapped/exceptions/diagnostic=${report.classificationMatrix.summary.rawReconciliation.rawModernRecords}/${report.classificationMatrix.summary.rawReconciliation.mappedSceneRecords}/${report.classificationMatrix.summary.rawReconciliation.rawExceptions}/${report.classificationMatrix.summary.rawReconciliation.diagnosticOnlyRecords}`,
    `runtimeCorrectionApplied=${report.scope.runtimeCorrectionApplied}`,
    `assetRelocationApplied=${report.scope.assetRelocationApplied}`,
    `scenarios=${report.browserEvidence.summary.passed}/${report.browserEvidence.summary.scenarios}`,
    `errors=${report.browserEvidence.summary.consoleErrors}/${report.browserEvidence.summary.pageErrors}/${report.browserEvidence.summary.requestFailures}/${report.browserEvidence.summary.failedResponses}/${report.browserEvidence.summary.serverErrors}`,
    ...report.browserEvidence.scenarios.map((scenario) => (
      `${scenario.screenshot} ${scenario.screenshotMetadata.sha256}`
    )),
    `manifest.sha256=${sha256(artifacts.manifestJsonText)}`,
    `output=${outputDirectory}`,
  ].join('\n'));
  process.stdout.write('\n');
}

async function runBrowserEvidence(outputDirectory) {
  const attributionReport = buildRfW027AttributionReport({
    includeRuntimeProbe: false,
  });
  const classificationMatrix = buildRfW036ClassificationMatrix({
    attributionReport,
  });
  const activeZoneMatrix = buildRfW036ActiveZoneMatrix({
    classificationMatrix,
  });
  const staticReport = buildRfW036Report({
    classificationMatrix,
    activeZoneMatrix,
  });
  const scenarios = buildRfW036BrowserScenarios({
    attributionReport,
    classificationMatrix,
  });
  let currentScenario = null;
  const scenarioRecords = [];
  const screenshotBuffers = new Map();
  let browser = null;
  try {
    browser = await chromium.launch({
      executablePath: RF_W036_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    for (let index = 0; index < scenarios.length; index += 1) {
      currentScenario = scenarios[index];
      const serverErrors = [];
      const { app } = createScenarioApplication(
        currentScenario.zoneId,
        serverErrors,
      );
      try {
        const address = await app.listen(0, '127.0.0.1');
        const runtime = {
          app,
          serverErrors,
          baseUrl: `http://127.0.0.1:${address.port}`,
        };
        process.stdout.write(
          `[rf-w036] running ${index + 1}/${scenarios.length} ${currentScenario.id}\n`,
        );
        const result = await runScenario(
          browser,
          runtime,
          currentScenario,
          index,
        );
        scenarioRecords.push(result.record);
        screenshotBuffers.set(currentScenario.screenshot, result.buffer);
        process.stdout.write(
          `[rf-w036] captured ${currentScenario.id} ${result.record.screenshotMetadata.sha256}\n`,
        );
      } finally {
        await app.close().catch(() => {});
      }
    }
    const browserEvidence = buildRfW036BrowserEvidence(
      scenarioRecords,
      staticReport,
    );
    if (browserEvidence.summary.failed !== 0) {
      throw new Error(
        `RF-W036 浏览器场景失败：${JSON.stringify(browserEvidence.summary)}`,
      );
    }
    const report = buildRfW036Report({
      classificationMatrix,
      activeZoneMatrix,
      browserEvidence,
    });
    const artifacts = writeRfW036OutputDirectory(
      outputDirectory,
      report,
      screenshotBuffers,
    );
    const readback = verifyRfW036QaDirectory(outputDirectory);
    if (!readback.passed) {
      throw new Error(`RF-W036 写入后 exact-set 回读失败：${JSON.stringify(readback.mismatches)}`);
    }
    if (fs.existsSync(failureArtifactPath)) fs.rmSync(failureArtifactPath);
    printWriteSummary(outputDirectory, artifacts);
  } catch (error) {
    const failure = buildRfW036FailureArtifact({
      scenario: currentScenario,
      error,
      completedScenarioIds: scenarioRecords.map((entry) => entry.id),
    });
    fs.mkdirSync(path.dirname(failureArtifactPath), { recursive: true });
    fs.writeFileSync(
      failureArtifactPath,
      `${JSON.stringify(failure, null, 2)}\n`,
    );
    throw error;
  } finally {
    await browser?.close().catch(() => {});
  }
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printHelp();
    return;
  }
  if (options.write) {
    await runBrowserEvidence(defaultOutputDirectory);
    return;
  }
  const readback = verifyRfW036QaDirectory(defaultOutputDirectory);
  if (!readback.passed) {
    process.stderr.write(`RF-W036 只读回读失败：${JSON.stringify(readback.mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const reportText = fs.readFileSync(
    path.join(defaultOutputDirectory, 'report.json'),
    'utf8',
  );
  const report = JSON.parse(reportText);
  const manifestText = fs.readFileSync(
    path.join(defaultOutputDirectory, 'manifest.json'),
    'utf8',
  );
  process.stdout.write([
    '[qa-rf-w036-scene-grounding-browser] readback-match',
    `files=${readback.matchedFiles}/${readback.checkedFiles}`,
    `scenarios=${report.browserEvidence.summary.passed}/${report.browserEvidence.summary.scenarios}`,
    `manifest.sha256=${sha256(manifestText)}`,
    ...report.browserEvidence.scenarios.map((scenario) => (
      `${scenario.screenshot} ${scenario.screenshotMetadata.sha256}`
    )),
  ].join('\n'));
  process.stdout.write('\n');
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W036 Chromium 取证失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
