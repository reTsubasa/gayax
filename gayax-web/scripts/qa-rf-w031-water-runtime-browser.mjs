#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W031_BROWSER_SCHEMA =
  'gayax-rf-w031-water-runtime-browser-v1';
export const RF_W031_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w031-water-runtime-browser-artifact-manifest-v1';
export const RF_W031_WORK_ITEM = 'RF-W031';
export const RF_W031_ISSUE = '#103';
export const RF_W031_GENERATED_AT = '2026-12-19T12:00:00.000Z';
export const RF_W031_PRE_MAPPING = Object.freeze({
  version: 'v0.4.5',
  changeId: 'V045-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W031_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W031_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W031_FIXED_RAF_TIMESTAMP = 300_000;
export const RF_W031_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0006,
  pitch: 0.0006,
  distance: 0.02,
});
export const RF_W031_PIXEL_THRESHOLDS = Object.freeze({
  minimumChangedPixels: 500,
  minimumStronglyChangedPixels: 250,
  strongChannelDelta: 18,
  minimumMeanAbsoluteChannelDelta: 0.08,
});
export const RF_W031_IGNORED_UI_REGIONS = Object.freeze([
  Object.freeze({ x: 0, y: 0, width: 410, height: 150 }),
  Object.freeze({ x: 500, y: 0, width: 500, height: 160 }),
  Object.freeze({ x: 1090, y: 0, width: 350, height: 430 }),
  Object.freeze({ x: 0, y: 780, width: 410, height: 120 }),
  Object.freeze({ x: 410, y: 700, width: 600, height: 200 }),
]);
export const RF_W031_PROBES = Object.freeze([
  Object.freeze({
    zoneId: '199',
    name: '北海之国',
    nifHighlight: 'w102',
    textures: Object.freeze([
      'w100_00.png',
      'w101_00.png',
      'w102_00.png',
      'w102_01.png',
      'w103_00.png',
      'w103_01.png',
      'w104_00.png',
    ]),
    observer: Object.freeze({ x: 5950, y: 10500 }),
    waterTarget: Object.freeze({ x: 5910, y: 10560, yValue: -191 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    expected: Object.freeze({
      sceneCount: 5,
      decodedShapeCount: 93,
      skippedShapeCount: 5,
      gpuUploadedShapeCount: 93,
      textureUploadedCount: 7,
      drawCalls: 93,
      drawnShapeCount: 93,
      drawnNifCount: 5,
      triangles: 28499,
      vertices: 16988,
    }),
  }),
  Object.freeze({
    zoneId: '399',
    name: '日出之国',
    nifHighlight: 'w302',
    textures: Object.freeze([
      'w300_00.png',
      'w301_00.png',
      'w301_01.png',
      'w302_00.png',
      'w302_01.png',
      'w303_00.png',
      'w304_00.png',
    ]),
    observer: Object.freeze({ x: 5850, y: 4300 }),
    waterTarget: Object.freeze({ x: 5790, y: 4340, yValue: 78.6 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
    expected: Object.freeze({
      sceneCount: 5,
      decodedShapeCount: 27,
      skippedShapeCount: 4,
      gpuUploadedShapeCount: 27,
      textureUploadedCount: 7,
      drawCalls: 27,
      drawnShapeCount: 27,
      drawnNifCount: 5,
      triangles: 7439,
      vertices: 4814,
    }),
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w031-water-runtime-browser',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const STORAGE_KEY = 'gayax-web-session-v1';
const EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR =
  'Failed to load resource: the server responded with a status of 404 (Not Found)';
const EXPECTED_RESIDUALS = Object.freeze([
  'original-lighting-fog-reflection-refraction-deferred',
  'transparent-sorting-deferred',
  'particle-evaluation-deferred',
  'uv-controller-runtime-deferred',
  'detail-and-dark-texture-stages-deferred',
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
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
  viewport = RF_W031_VIEWPORT,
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

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function sortedObjectKeys(value) {
  if (Array.isArray(value)) return value.map(sortedObjectKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort(compareText)
      .map((key) => [key, sortedObjectKeys(value[key])]),
  );
}

function isInsideIgnoredUiRegion(x, y) {
  return RF_W031_IGNORED_UI_REGIONS.some((region) => (
    x >= region.x
    && x < region.x + region.width
    && y >= region.y
    && y < region.y + region.height
  ));
}

function comparePng(leftBuffer, rightBuffer, crop = null) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  if (left.width !== right.width || left.height !== right.height) {
    throw new Error('水面 A/B 截图尺寸不一致');
  }
  const minX = Math.max(0, Math.floor(crop?.x ?? 0));
  const minY = Math.max(0, Math.floor(crop?.y ?? 0));
  const maxX = Math.min(
    left.width,
    Math.ceil((crop?.x ?? 0) + (crop?.width ?? left.width)),
  );
  const maxY = Math.min(
    left.height,
    Math.ceil((crop?.y ?? 0) + (crop?.height ?? left.height)),
  );
  let comparedPixels = 0;
  let ignoredUiPixels = 0;
  let changedPixels = 0;
  let stronglyChangedPixels = 0;
  let sumAbsoluteRgbDelta = 0;
  let maxChannelDelta = 0;
  let changedMinX = left.width;
  let changedMinY = left.height;
  let changedMaxX = -1;
  let changedMaxY = -1;
  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      if (isInsideIgnoredUiRegion(x, y)) {
        ignoredUiPixels += 1;
        continue;
      }
      comparedPixels += 1;
      const offset = (y * left.width + x) * 4;
      let pixelMaxDelta = 0;
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(
          left.data[offset + channel] - right.data[offset + channel],
        );
        sumAbsoluteRgbDelta += delta;
        if (delta > maxChannelDelta) maxChannelDelta = delta;
        if (delta > pixelMaxDelta) pixelMaxDelta = delta;
      }
      if (pixelMaxDelta > 0) {
        changedPixels += 1;
        changedMinX = Math.min(changedMinX, x);
        changedMinY = Math.min(changedMinY, y);
        changedMaxX = Math.max(changedMaxX, x);
        changedMaxY = Math.max(changedMaxY, y);
      }
      if (pixelMaxDelta > RF_W031_PIXEL_THRESHOLDS.strongChannelDelta) {
        stronglyChangedPixels += 1;
      }
    }
  }
  return {
    width: left.width,
    height: left.height,
    comparedPixels,
    ignoredUiPixels,
    ignoredUiRegions: RF_W031_IGNORED_UI_REGIONS.map((entry) => ({
      ...entry,
    })),
    changedPixels,
    changedRatio: round(changedPixels / Math.max(1, comparedPixels), 8),
    stronglyChangedPixels,
    stronglyChangedRatio: round(
      stronglyChangedPixels / Math.max(1, comparedPixels),
      8,
    ),
    meanAbsoluteChannelDelta: round(
      sumAbsoluteRgbDelta / Math.max(1, comparedPixels * 3),
      8,
    ),
    maxChannelDelta,
    changedBounds: changedPixels > 0
      ? {
          minX: changedMinX,
          minY: changedMinY,
          maxX: changedMaxX,
          maxY: changedMaxY,
        }
      : null,
  };
}

function createDiagnostics() {
  return {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    waterRequests: [],
    requestCategories: {
      total: 0,
      waterAssets: 0,
      terrain: 0,
      environment: 0,
      character: 0,
    },
  };
}

function canonicalizeDiagnostics(diagnostics) {
  return {
    consoleErrors: [...diagnostics.consoleErrors].sort(),
    pageErrors: [...diagnostics.pageErrors].sort(),
    requestFailures: [...diagnostics.requestFailures].sort(),
    failedResponses: diagnostics.failedResponses
      .map((entry) => ({ ...entry }))
      .sort((left, right) => (
        compareText(left.pathname, right.pathname)
        || compareText(left.method, right.method)
        || left.status - right.status
      )),
    waterRequests: diagnostics.waterRequests
      .map((entry) => ({ ...entry }))
      .sort((left, right) => (
        compareText(left.pathname, right.pathname)
        || compareText(left.method, right.method)
      )),
    requestCategories: {
      waterAssets: diagnostics.requestCategories.waterAssets,
    },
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
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestCategories.total += 1;
    if (pathname.startsWith('/api/water-assets/')) {
      diagnostics.requestCategories.waterAssets += 1;
      diagnostics.waterRequests.push({
        method: request.method(),
        pathname,
      });
    }
    if (pathname.includes('/terrain')) diagnostics.requestCategories.terrain += 1;
    if (pathname.startsWith('/api/environment-assets/')) {
      diagnostics.requestCategories.environment += 1;
    }
    if (pathname.startsWith('/api/character-assets/')) {
      diagnostics.requestCategories.character += 1;
    }
  });
  page.on('requestfailed', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestFailures.push(
      `${request.method()} ${pathname} `
      + `${request.failure()?.errorText || 'request-failed'}`.trim(),
    );
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        method: response.request().method(),
        pathname,
        status: response.status(),
      });
    }
  });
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
  if (!response.ok) {
    throw new Error(
      `${method} ${pathname}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createProbeIdentity(app, baseUrl, probe, index) {
  const suffix = `${index + 1}`.padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w031water${probe.zoneId}p${suffix}`,
      displayName: `水体取证${suffix}`,
      password: 'W031-Water-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `水体观察${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: probe.zoneId === '399'
        ? 'elrunie-兰蒂'
        : 'gerania-图本萨',
    },
  });
  app.database.teleportCharacter(created.character.id, {
    worldId: probe.zoneId,
    x: probe.observer.x,
    y: probe.observer.y,
  });
  const persisted = app.database.getCharacter(created.character.id);
  assert.equal(persisted.worldId, probe.zoneId);
  assert.ok(Math.abs(persisted.x - probe.observer.x) < 0.01);
  assert.ok(Math.abs(persisted.y - probe.observer.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    persisted: {
      worldId: persisted.worldId,
      x: round(persisted.x),
      y: round(persisted.y),
    },
  };
}

async function attachDeterministicContext(context, token) {
  await context.addInitScript(({
    sessionToken,
    fixedTimestamp,
    storageKey,
  }) => {
    localStorage.setItem(storageKey, sessionToken);
    window.__gayaxCaptureCamera = true;
    const nativeRaf = window.requestAnimationFrame.bind(window);
    const step = 1000 / 60;
    const state = {
      mode: 'native',
      synthetic: fixedTimestamp,
      remaining: 0,
      frozenFrames: 0,
      totalFrames: 0,
      lastTimestamp: fixedTimestamp,
    };
    window.__w031FrameState = state;
    window.__w031FreezeFrames = (count = 48) => {
      state.mode = 'stepping';
      state.synthetic = fixedTimestamp;
      state.remaining = Math.max(1, Number(count) || 1);
      state.frozenFrames = 0;
    };
    window.requestAnimationFrame = (callback) => nativeRaf((nativeTimestamp) => {
      state.totalFrames += 1;
      let timestamp = nativeTimestamp;
      if (state.mode === 'stepping') {
        timestamp = state.synthetic;
        state.synthetic += step;
        state.remaining -= 1;
        if (state.remaining <= 0) state.mode = 'frozen';
      } else if (state.mode === 'frozen') {
        timestamp = state.synthetic;
        state.frozenFrames += 1;
      }
      state.lastTimestamp = timestamp;
      callback(timestamp);
    });
  }, {
    sessionToken: token,
    fixedTimestamp: RF_W031_FIXED_RAF_TIMESTAMP,
    storageKey: STORAGE_KEY,
  });
}

async function waitForWorldReady(page, probe) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction(({ zoneName }) => {
    const error = document.querySelector('#gameError');
    const errorText = error?.hidden === false
      ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
      : '';
    if (errorText) throw new Error(zoneName + ' 进入失败：' + errorText);
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && document.querySelector('#gameLoading')?.hidden === true
      && error?.hidden === true
      && assets.environment?.loading === 0
      && assets.render?.loading === 0
      && Number(assets.render?.real || 0) > 0
      && Number(assets.render?.fallback || 0) === 0
    );
  }, { zoneName: probe.name }, { timeout: 180_000, polling: 250 });
}

async function waitForLobbyStage(page, { actorId, worldId }) {
  await page.waitForFunction(({
    expectedActorId,
    expectedWorldId,
  }) => {
    const canvas = document.querySelector('#lobbyStageCanvas');
    if (!canvas || canvas.dataset.stageReady !== 'true') return false;
    return (
      canvas.dataset.stageActorId === String(expectedActorId)
      && canvas.dataset.stageWorldId === String(expectedWorldId)
      && Number(canvas.dataset.stageReal || 0) > 0
      && Number(canvas.dataset.stageFallback || 0) === 0
      && Number(canvas.dataset.stageLoading || 0) === 0
    );
  }, {
    expectedActorId: actorId,
    expectedWorldId: worldId,
  }, { timeout: 90_000, polling: 100 });
  return page.evaluate(() => {
    const canvas = document.querySelector('#lobbyStageCanvas');
    return {
      actorId: canvas?.dataset.stageActorId ?? null,
      worldId: canvas?.dataset.stageWorldId ?? null,
      modelId: canvas?.dataset.stageModelId ?? null,
      real: Number(canvas?.dataset.stageReal || 0),
      fallback: Number(canvas?.dataset.stageFallback || 0),
      loading: Number(canvas?.dataset.stageLoading || 0),
    };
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

async function waitForCamera(page, desired, timeout = 20_000) {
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
  }, { expected: desired, tolerance: RF_W031_CAMERA_TOLERANCE }, {
    timeout,
    polling: 50,
  });
}

async function applyFixedCamera(page, probe) {
  const current = await readCamera(page);
  assert.ok(current, `Zone ${probe.zoneId} 初始相机不可读`);
  const desired = {
    yaw: cameraYawTowardPoint(probe.observer, probe.waterTarget),
    pitch: probe.camera.pitch,
    distance: probe.camera.distance,
  };
  const plan = buildCameraInputPlan(current, desired, RF_W031_VIEWPORT);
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
    yawError > RF_W031_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W031_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `Zone ${probe.zoneId} 相机拖拽未命中：yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    desired,
    RF_W031_VIEWPORT,
  );
  await page.mouse.move(wheelPlan.wheel.x, wheelPlan.wheel.y);
  await page.mouse.wheel(0, wheelPlan.wheel.deltaY);
  await waitForCamera(page, wheelPlan.expected);
  return {
    initial: {
      yaw: roundNullable(current.yaw, 6),
      pitch: roundNullable(current.pitch, 6),
      distance: roundNullable(current.distance),
      target: roundPoint(current.target),
      eye: roundPoint(current.eye),
    },
    gesture: {
      drag: plan.drag,
      wheel: wheelPlan.wheel,
    },
    expected: {
      yaw: roundNullable(desired.yaw, 6),
      pitch: roundNullable(desired.pitch, 6),
      distance: roundNullable(desired.distance),
    },
  };
}

async function readWaterState(page) {
  const state = await page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const raw = canvas?.dataset.waterAssets;
    let waterAssets = null;
    try {
      waterAssets = raw ? JSON.parse(raw) : null;
    } catch {
      waterAssets = null;
    }
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const rect = canvas?.getBoundingClientRect();
    const frameState = window.__w031FrameState ?? null;
    const camera = canvas?.__gayaxCameraState
      ?? assets.camera
      ?? null;
    return {
      waterAssets,
      camera,
      frameState: frameState
        ? {
            mode: frameState.mode,
            timestamp: Number.isFinite(frameState.lastTimestamp)
              ? frameState.lastTimestamp
              : null,
          }
        : null,
      canvasRect: rect
        ? {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          }
        : null,
      render: assets.render ?? null,
      environment: assets.environment ?? null,
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
    };
  });
  if (state.frameState) {
    state.frameState.timestamp = roundNullable(
      state.frameState.timestamp,
      6,
    );
  }
  return state;
}

async function waitForWaterState(page, { ready }) {
  await page.waitForFunction(({ expectReady }) => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas?.dataset.waterAssets) return false;
    let diagnostics;
    try {
      diagnostics = JSON.parse(canvas.dataset.waterAssets);
    } catch {
      return false;
    }
    if (expectReady) {
      return (
        diagnostics.status === 'ready'
        && diagnostics.rendererWired === true
        && diagnostics.runtimeVisible === true
        && diagnostics.drawCalls > 0
        && diagnostics.errors?.length === 0
      );
    }
    return (
      diagnostics.status === 'error'
      && diagnostics.rendererWired === false
      && diagnostics.runtimeVisible === false
      && diagnostics.drawCalls === 0
      && diagnostics.errors?.length > 0
    );
  }, { expectReady: ready }, { timeout: 60_000, polling: 200 });
}

async function freezeAndWait(page, count = 48) {
  await page.evaluate((frameCount) => {
    window.__w031FreezeFrames(frameCount);
  }, count);
  await page.waitForFunction(() => {
    const state = window.__w031FrameState;
    return state?.mode === 'frozen' && state.frozenFrames >= 4;
  }, undefined, { timeout: 30_000, polling: 50 });
}

async function captureScreenshot(
  page,
  outputDirectory,
  screenshots,
  probe,
  mode,
) {
  const name = `w031-zone${probe.zoneId}-water-${mode}`;
  const relativePath = `${name}.png`;
  const fullPath = path.join(outputDirectory, relativePath);
  const buffer = await page.screenshot({ path: fullPath, fullPage: false });
  const dimensions = pngDimensions(buffer);
  assert.ok(dimensions, `${relativePath} 不是有效 PNG`);
  assert.deepEqual(dimensions, {
    width: RF_W031_VIEWPORT.width,
    height: RF_W031_VIEWPORT.height,
  });
  assert.ok(buffer.length >= MINIMUM_SCREENSHOT_BYTES, `${relativePath} 过小`);
  const record = {
    name,
    path: relativePath,
    zoneId: probe.zoneId,
    mode,
    bytes: buffer.length,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(buffer),
  };
  screenshots.push(record);
  return { record, buffer };
}

function expectedMainWaterRequests(probe) {
  const nifs = [...(probe.zoneId === '199'
    ? ['w100', 'w101', 'w102', 'w103', 'w104']
    : ['w300', 'w301', 'w302', 'w303', 'w304'])];
  const paths = [
    '/api/water-assets/manifest',
    `/api/water-assets/zones/${probe.zoneId}`,
    ...nifs.map((nifId) => `/api/water-assets/scenes/${nifId}.json`),
    ...nifs.map((nifId) => `/api/water-assets/nifs/${nifId}.nif`),
    ...probe.textures.map((fileName) => (
      `/api/water-assets/textures/${fileName}`
    )),
  ].flatMap((pathname) => [pathname, pathname]).sort(compareText);
  return paths.map((pathname) => ({
    method: 'GET',
    pathname,
  }));
}

function assertMainDiagnostics(probe, diagnostics, label) {
  assert.deepEqual(diagnostics.consoleErrors, [], `${label} console error`);
  assert.deepEqual(diagnostics.pageErrors, [], `${label} page error`);
  assert.deepEqual(diagnostics.requestFailures, [], `${label} request failure`);
  assert.deepEqual(diagnostics.failedResponses, [], `${label} HTTP>=400`);
  const expectedRequests = expectedMainWaterRequests(probe);
  assert.deepEqual(diagnostics.waterRequests, expectedRequests);
  assert.equal(
    diagnostics.requestCategories.waterAssets,
    expectedRequests.length,
  );
}

function assertBaselineDiagnostics(diagnostics, label) {
  assert.deepEqual(
    diagnostics.consoleErrors,
    [
      EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
      EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
    ],
    `${label} 仅允许两次预期 manifest 404 console error`,
  );
  assert.deepEqual(diagnostics.pageErrors, [], `${label} page error`);
  assert.deepEqual(diagnostics.requestFailures, [], `${label} request failure`);
  assert.deepEqual(
    diagnostics.failedResponses,
    [
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
        status: 404,
      },
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
        status: 404,
      },
    ],
    `${label} 仅允许大厅舞台与游戏 renderer 各一次 manifest 404`,
  );
  assert.deepEqual(
    diagnostics.waterRequests,
    [
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
      },
      {
        method: 'GET',
        pathname: '/api/water-assets/manifest',
      },
    ],
  );
  assert.equal(diagnostics.requestCategories.waterAssets, 2);
}

function assertWaterDiagnostics(probe, waterAssets) {
  assert.ok(waterAssets, `Zone ${probe.zoneId} 缺少水体诊断`);
  assert.equal(waterAssets.status, 'ready');
  assert.equal(waterAssets.worldId, probe.zoneId);
  assert.equal(waterAssets.manifestFetched, true);
  assert.equal(waterAssets.zoneFetched, true);
  assert.equal(waterAssets.manifestNifCount, 27);
  assert.equal(waterAssets.manifestPngCount, 38);
  for (const [key, expected] of Object.entries(probe.expected)) {
    assert.equal(
      waterAssets[key],
      expected,
      `Zone ${probe.zoneId} ${key}`,
    );
  }
  assert.equal(waterAssets.rendererWired, true);
  assert.equal(waterAssets.runtimeVisible, true);
  assert.equal(waterAssets.runtimeVisibleCount, 5);
  assert.equal(waterAssets.materialInstanceCount, probe.expected.drawCalls);
  assert.deepEqual(waterAssets.drawnNifIds, [
    ...(probe.zoneId === '199'
      ? ['w100', 'w101', 'w102', 'w103', 'w104']
      : ['w300', 'w301', 'w302', 'w303', 'w304']),
  ]);
  assert.equal(waterAssets.realtimeWaterWired, false);
  assert.equal(waterAssets.collisionWired, false);
  assert.equal(waterAssets.swimmingWired, false);
  assert.equal(waterAssets.serverWaterEntities, false);
  assert.deepEqual(waterAssets.blockers, ['realtime-water-state']);
  assert.deepEqual(waterAssets.errors, []);
  for (const residual of EXPECTED_RESIDUALS) {
    assert.ok(
      waterAssets.residuals.includes(residual),
      `Zone ${probe.zoneId} 缺少残余 ${residual}`,
    );
  }
}

function assertBaselineWaterDiagnostics(probe, waterAssets) {
  assert.ok(waterAssets, `Zone ${probe.zoneId} A/B baseline 缺少水体诊断`);
  assert.equal(waterAssets.status, 'error');
  assert.equal(waterAssets.manifestFetched, false);
  assert.equal(waterAssets.zoneFetched, false);
  assert.equal(waterAssets.rendererWired, false);
  assert.equal(waterAssets.runtimeVisible, false);
  assert.equal(waterAssets.gpuUploadedShapeCount, 0);
  assert.equal(waterAssets.textureUploadedCount, 0);
  assert.equal(waterAssets.drawCalls, 0);
  assert.equal(waterAssets.drawnNifCount, 0);
  assert.deepEqual(waterAssets.blockers, [
    'renderer-fetch-and-draw',
    'realtime-water-state',
  ]);
  assert.equal(waterAssets.errors.length, 1);
  assert.equal(waterAssets.errors[0].code, 'WATER_RUNTIME_FETCH_FAILED');
  assert.equal(waterAssets.errors[0].status, 404);
}

function summarizeRenderState(render) {
  if (!render || typeof render !== 'object') return null;
  return sortedObjectKeys({
    total: render.total ?? null,
    real: render.real ?? null,
    fallback: render.fallback ?? null,
    loading: render.loading ?? null,
    fallbackReasons: render.fallbackReasons ?? {},
  });
}

function summarizeEnvironmentState(environment) {
  if (!environment || typeof environment !== 'object') return null;
  return sortedObjectKeys({
    total: environment.total ?? null,
    real: environment.real ?? null,
    loading: environment.loading ?? null,
    drawCalls: environment.drawCalls ?? null,
    recordCount: environment.recordCount ?? null,
    eligibleCount: environment.eligibleCount ?? null,
    pendingCount: environment.pendingCount ?? null,
    byKind: environment.byKind ?? {},
    byAsset: environment.byAsset ?? {},
  });
}

async function runContextCapture({
  browser,
  baseUrl,
  outputDirectory,
  screenshots,
  probe,
  identity,
  waterEnabled,
}) {
  const context = await browser.newContext({
    viewport: {
      width: RF_W031_VIEWPORT.width,
      height: RF_W031_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W031_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    reducedMotion: 'reduce',
  });
  await attachDeterministicContext(context, identity.token);
  const page = await context.newPage();
  const diagnostics = createDiagnostics();
  attachDiagnostics(page, diagnostics);
  if (!waterEnabled) {
    await page.route('**/api/water-assets/**', (route) => route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: 'WATER_RUNTIME_DISABLED_FOR_AB_COMPARISON',
          message: 'RF-W031 water-off A/B baseline',
        },
      }),
    }));
  }
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const card = page.locator('#characterList .character-card').filter({
      hasText: identity.character.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    await card.locator('.character-card-select[aria-pressed="true"]').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    const lobbyStage = await waitForLobbyStage(page, {
      actorId: identity.character.id,
      worldId: probe.zoneId,
    });
    await card.locator('.enter-button').click();
    await waitForWorldReady(page, probe);
    const cameraSetup = await applyFixedCamera(page, probe);
    await waitForWaterState(page, { ready: waterEnabled });
    await freezeAndWait(page, 48);
    await waitForWaterState(page, { ready: waterEnabled });
    const state = await readWaterState(page);
    assert.equal(state.worldName, probe.name);
    assert.equal(state.frameState?.mode, 'frozen');
    assert.equal(
      state.frameState.timestamp,
      round(RF_W031_FIXED_RAF_TIMESTAMP + 800, 6),
    );
    const stableDiagnostics = canonicalizeDiagnostics(diagnostics);
    if (waterEnabled) {
      assertWaterDiagnostics(probe, state.waterAssets);
      assertMainDiagnostics(
        probe,
        stableDiagnostics,
        `Zone ${probe.zoneId} water-on`,
      );
    } else {
      assertBaselineWaterDiagnostics(probe, state.waterAssets);
      assertBaselineDiagnostics(
        stableDiagnostics,
        `Zone ${probe.zoneId} water-off`,
      );
    }
    const screenshot = await captureScreenshot(
      page,
      outputDirectory,
      screenshots,
      probe,
      waterEnabled ? 'on' : 'off',
    );
    return {
      state,
      cameraSetup,
      lobbyStage,
      diagnostics: stableDiagnostics,
      screenshot,
    };
  } finally {
    await context.close();
  }
}

async function runProbe({
  browser,
  baseUrl,
  app,
  outputDirectory,
  screenshots,
  probe,
  index,
}) {
  const identity = await createProbeIdentity(app, baseUrl, probe, index);
  const on = await runContextCapture({
    browser,
    baseUrl,
    outputDirectory,
    screenshots,
    probe,
    identity,
    waterEnabled: true,
  });
  const off = await runContextCapture({
    browser,
    baseUrl,
    outputDirectory,
    screenshots,
    probe,
    identity,
    waterEnabled: false,
  });
  const pixelDiff = comparePng(
    on.screenshot.buffer,
    off.screenshot.buffer,
    on.state.canvasRect,
  );
  assert.ok(
    pixelDiff.changedPixels >= RF_W031_PIXEL_THRESHOLDS.minimumChangedPixels,
    `Zone ${probe.zoneId} 水面 A/B 变化像素过少：${pixelDiff.changedPixels}`,
  );
  assert.ok(
    pixelDiff.stronglyChangedPixels
      >= RF_W031_PIXEL_THRESHOLDS.minimumStronglyChangedPixels,
    `Zone ${probe.zoneId} 水面 A/B 强变化像素过少：${pixelDiff.stronglyChangedPixels}`,
  );
  assert.ok(
    pixelDiff.meanAbsoluteChannelDelta
      >= RF_W031_PIXEL_THRESHOLDS.minimumMeanAbsoluteChannelDelta,
    `Zone ${probe.zoneId} 水面 A/B 平均绝对差过小`,
  );
  return {
    zoneId: probe.zoneId,
    name: probe.name,
    observer: probe.observer,
    waterTarget: probe.waterTarget,
    identity: {
      characterId: identity.character.id,
      characterName: identity.character.name,
      persisted: identity.persisted,
    },
    waterOn: {
      lobbyStage: on.lobbyStage,
      cameraSetup: on.cameraSetup,
      camera: {
        yaw: roundNullable(on.state.camera?.yaw, 6),
        pitch: roundNullable(on.state.camera?.pitch, 6),
        distance: roundNullable(on.state.camera?.distance),
        target: roundPoint(on.state.camera?.target),
        eye: roundPoint(on.state.camera?.eye),
      },
      frameState: on.state.frameState,
      canvasRect: on.state.canvasRect,
      waterAssets: on.state.waterAssets,
      render: summarizeRenderState(on.state.render),
      environment: summarizeEnvironmentState(on.state.environment),
      diagnostics: on.diagnostics,
      screenshot: on.screenshot.record,
    },
    waterOff: {
      lobbyStage: off.lobbyStage,
      cameraSetup: off.cameraSetup,
      camera: {
        yaw: roundNullable(off.state.camera?.yaw, 6),
        pitch: roundNullable(off.state.camera?.pitch, 6),
        distance: roundNullable(off.state.camera?.distance),
        target: roundPoint(off.state.camera?.target),
        eye: roundPoint(off.state.camera?.eye),
      },
      frameState: off.state.frameState,
      canvasRect: off.state.canvasRect,
      waterAssets: off.state.waterAssets,
      render: summarizeRenderState(off.state.render),
      environment: summarizeEnvironmentState(off.state.environment),
      diagnostics: off.diagnostics,
      screenshot: off.screenshot.record,
    },
    pixelDiff,
  };
}

export function buildRfW031BrowserMarkdown(report) {
  const lines = [
    '# RF-W031 水体运行态渲染首切片浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\``,
    `- 状态：\`${report.status}\``,
    `- 日期：\`${report.generatedAt}\``,
    `- 预映射建议：\`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- 浏览器：\`${report.browser}\`；视口：\`${report.viewport.width}×${report.viewport.height}\``,
    '',
    '## 原版定位、实现要求与验收',
    '',
    ...report.originalLocator.map((entry) => `- ${entry}`),
    ...report.requirements.map((entry) => `- 要求：${entry}`),
    ...report.acceptance.map((entry) => `- 验收：${entry}`),
    '',
    '## 浏览器实测',
    '',
    '| Zone | 观察点 / 相机 | 水面 NIF | Shape/Tri/Vert | 纹理 | Draw | A/B 变化像素（强） | 平均通道差 |',
    '| ---: | --- | --- | --- | ---: | ---: | ---: | ---: |',
    ...report.probes.map((entry) => (
      `| ${entry.zoneId} | (${entry.observer.x}, ${entry.observer.y}) yaw=${entry.waterOn.camera.yaw} pitch=${entry.waterOn.camera.pitch} d=${entry.waterOn.camera.distance} | ${entry.waterOn.waterAssets.drawnNifIds.join(', ')} | ${entry.waterOn.waterAssets.drawnShapeCount}/${entry.waterOn.waterAssets.triangles}/${entry.waterOn.waterAssets.vertices} | ${entry.waterOn.waterAssets.textureUploadedCount} | ${entry.waterOn.waterAssets.drawCalls} | ${entry.pixelDiff.changedPixels} (${entry.pixelDiff.stronglyChangedPixels}) | ${entry.pixelDiff.meanAbsoluteChannelDelta} |`
    )),
    '',
    `- 断言：\`${report.summary.assertionsPassed}/${report.summary.assertionsTotal}\``,
    `- 截图：\`${report.summary.screenshots}\``,
    `- 主运行诊断：console \`${report.summary.mainConsoleErrors}\` / page \`${report.summary.mainPageErrors}\` / request \`${report.summary.mainRequestFailures}\` / HTTP≥400 \`${report.summary.mainFailedResponses}\` / server \`${report.summary.serverErrors}\``,
    `- A/B 基线诊断：大厅舞台与游戏 renderer 合计 \`${report.summary.baselineExpectedWater404}\` 个预期水体 manifest 404，其余干净`,
    `- A/B 像素口径：仅比较画布内 \`${report.probes[0]?.pixelDiff.comparedPixels ?? 0}\` 个非 HUD 像素，屏蔽顶部、右侧与底部固定 HUD 覆盖区，避免动态延迟文本干扰水面判断`,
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
    'node --check scripts/qa-rf-w031-water-runtime-browser.mjs',
    'node scripts/qa-rf-w031-water-runtime-browser.mjs --write',
    'node scripts/qa-rf-w031-water-runtime-browser.mjs',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW031BrowserArtifacts(
  report,
  screenshotRecords,
  outputDirectory = defaultOutputDirectory,
) {
  const finalizedReport = {
    ...report,
    screenshots: screenshotRecords.map((entry) => ({ ...entry })),
  };
  const assertions = Object.values(finalizedReport.assertions);
  const probeDiagnostics = finalizedReport.probes.flatMap((entry) => [
    entry.waterOn.diagnostics,
    entry.waterOff.diagnostics,
  ]);
  finalizedReport.summary = {
    assertionsPassed: assertions.filter(Boolean).length,
    assertionsTotal: assertions.length,
    probes: finalizedReport.probes.length,
    screenshots: screenshotRecords.length,
    mainConsoleErrors: finalizedReport.probes.reduce(
      (sum, entry) => sum + entry.waterOn.diagnostics.consoleErrors.length,
      0,
    ),
    mainPageErrors: finalizedReport.probes.reduce(
      (sum, entry) => sum + entry.waterOn.diagnostics.pageErrors.length,
      0,
    ),
    mainRequestFailures: finalizedReport.probes.reduce(
      (sum, entry) => sum + entry.waterOn.diagnostics.requestFailures.length,
      0,
    ),
    mainFailedResponses: finalizedReport.probes.reduce(
      (sum, entry) => sum + entry.waterOn.diagnostics.failedResponses.length,
      0,
    ),
    baselineExpectedWater404: finalizedReport.probes.reduce(
      (sum, entry) => sum + entry.waterOff.diagnostics.failedResponses.length,
      0,
    ),
    baselineOtherDiagnostics: finalizedReport.probes
      .map((entry) => entry.waterOff.diagnostics)
      .reduce((sum, entry) => (
        sum
        + Math.max(
          0,
          entry.consoleErrors.length
            - entry.consoleErrors.filter(
              (message) => message === EXPECTED_BASELINE_MANIFEST_CONSOLE_ERROR,
            ).length,
        )
        + entry.pageErrors.length
        + entry.requestFailures.length
        + entry.failedResponses.filter((failed) => !(
          failed.method === 'GET'
          && failed.pathname === '/api/water-assets/manifest'
          && failed.status === 404
        )).length
      ), 0),
    serverErrors: finalizedReport.serverErrors.length,
  };
  const reportJson = `${JSON.stringify(finalizedReport, null, 2)}\n`;
  const reportMarkdown = buildRfW031BrowserMarkdown(finalizedReport);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson)),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown)),
    ...screenshotRecords.map((entry) => (
      fileRecord(
        entry.path,
        fs.readFileSync(path.join(outputDirectory, entry.path)),
      )
    )),
  ];
  const exactFileSet = [
    MANIFEST_JSON,
    ...files.map((entry) => entry.path),
  ].sort();
  const manifest = {
    schema: RF_W031_BROWSER_MANIFEST_SCHEMA,
    generatedAt: RF_W031_GENERATED_AT,
    workItem: RF_W031_WORK_ITEM,
    issue: RF_W031_ISSUE,
    status: finalizedReport.status,
    exactFileSet,
    files,
    summary: finalizedReport.summary,
    repro: {
      write: 'node scripts/qa-rf-w031-water-runtime-browser.mjs --write',
      readback: 'node scripts/qa-rf-w031-water-runtime-browser.mjs',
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

export function verifyRfW031BrowserArtifacts(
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
  if (manifest.schema !== RF_W031_BROWSER_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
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
        dimensions.width !== RF_W031_VIEWPORT.width
        || dimensions.height !== RF_W031_VIEWPORT.height
      ) {
        mismatches.push({
          code: 'screenshot-dimensions-mismatch',
          path: record.path,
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
      if (report.schema !== RF_W031_BROWSER_SCHEMA) {
        mismatches.push({ code: 'report-schema-mismatch' });
      }
      if (report.status !== 'passed') {
        mismatches.push({ code: 'report-status-not-passed' });
      }
      if (!Object.values(report.assertions ?? {}).every(Boolean)) {
        mismatches.push({ code: 'report-assertions-not-all-passed' });
      }
      if (report.summary?.assertionsPassed !== report.summary?.assertionsTotal) {
        mismatches.push({ code: 'report-assertion-summary-mismatch' });
      }
      if (report.probes?.length !== RF_W031_PROBES.length) {
        mismatches.push({ code: 'report-probe-count-mismatch' });
      }
      if (report.summary?.mainConsoleErrors !== 0) {
        mismatches.push({ code: 'report-main-console-errors' });
      }
      if (report.summary?.mainPageErrors !== 0) {
        mismatches.push({ code: 'report-main-page-errors' });
      }
      if (report.summary?.mainRequestFailures !== 0) {
        mismatches.push({ code: 'report-main-request-failures' });
      }
      if (report.summary?.mainFailedResponses !== 0) {
        mismatches.push({ code: 'report-main-failed-responses' });
      }
      if (report.summary?.serverErrors !== 0) {
        mismatches.push({ code: 'report-server-errors' });
      }
      if (report.summary?.baselineOtherDiagnostics !== 0) {
        mismatches.push({ code: 'report-baseline-unexpected-diagnostics' });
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
    schema: RF_W031_BROWSER_SCHEMA,
    generatedAt: RF_W031_GENERATED_AT,
    status: 'running',
    workItem: RF_W031_WORK_ITEM,
    issue: RF_W031_ISSUE,
    browser: RF_W031_CHROME_PATH,
    node: process.version,
    viewport: { ...RF_W031_VIEWPORT },
    preMappedRelease: { ...RF_W031_PRE_MAPPING },
    originalLocator: [
      'E103/E133：27 个 canonical 水体 NIF、38 PNG/DDS、五 loader family；服务端 trunc + reverse-row census 为 22/4（199/399），拒绝 raw-row 43/8 与 modern-composite 36/7。',
      'E116/E133：坐标合同固定为 nif(x,y,z) → webgl(x/20,z/20,+y/20)，300/301 等现代区摆放与地形保持独立；游泳、碰撞、氧气与服务器水体实体保持开放。',
      'E136：保留 base/alpha/material 合同；detail/dark stage、光照雾、反射折射与透明排序不得猜测补写。',
      'RF-W026：五条白名单 HTTP 路由与世界载荷已闭合；RF-W031 仅接 renderer 运行态 fetch/decode/upload/draw 首切片。',
    ],
    requirements: [
      '只在 `/api/water-assets/` 五条白名单路由内读取 manifest、zone、scene、NIF 与 PNG，并校验字节数与 SHA-256。',
      '按 canonical loader family 解码 NiTriShapeData，转换到 Zone 本地 WebGL 坐标，保留 W026 placement 状态边界。',
      '以纹理、diffuse、material alpha 与 SRC_ALPHA/ONE_MINUS_SRC_ALPHA 上传并绘制水面；失败必须 fail-closed，不阻断地图进入。',
      '诊断必须同时给出 rendererWired/runtimeVisible 与实际 draw/triangle/vertex/texture 计数，并继续声明 realtime-water-state 未接线。',
      '浏览器必须以相同固定机位与固定帧完成 water-on/water-off A/B 像素对照，不能用静态 HTTP 回执替代可见绘制证据。',
    ],
    acceptance: [
      'Zone 199 真实 Chromium 进入后水体诊断 ready，5 NIF、93 shapes、28,499 triangles、16,988 vertices、7 textures、93 draw calls。',
      'Zone 399 真实 Chromium 进入后水体诊断 ready，5 NIF、27 shapes、7,439 triangles、4,814 vertices、7 textures、27 draw calls。',
      '两区 water-on 与 water-off 固定帧截图的差异像素与强变化像素超过既定阈值；像素比较屏蔽已记录的固定 HUD 覆盖区，仅统计 3D 画布可用区。',
      'water-off 通过 404 隔离 manifest 后，大厅舞台与游戏 renderer 各记录一次该预期响应；地图仍进入，水体诊断 error、drawCalls=0 且 fail-closed。',
      '主运行无 console/page error、request failure、HTTP≥400 或服务端 logger.error；截图 1440×900 且 exact-set 可回读。',
    ],
    probes: [],
    assertions: {},
    serverErrors: [],
    screenshots: [],
    residuals: [
      'RF-W031-R01：原版光照、雾、反射、折射、detail/dark texture stage 与透明排序仍未运行态复现。',
      'RF-W031-R02：particle/GrowFade、NiTriStrips、morph、keyframe 与 UV controller 仍显式 deferred；Zone 199 解码 93/98 shapes，Zone 399 解码 27/31 shapes。',
      'RF-W031-R03：realtime 水位/体积状态、碰撞、游泳、氧气、水深、移速与服务器水体实体仍为 false。',
      'RF-W031-R04：299 partial-outside、410 outside-dynamic-verification 与现代区 clipping 策略不在首切片内放宽。',
      'RF-W031-R05：固定机位是当前 Web 运行态可见性证据，不是原版同机位像素 1:1 或部署环境证明；W019-R06 继续保持 open。',
      'RF-W031-R06：W026 历史测试中“rendererApi 必须 false”的冻结探针按预期与当前接线冲突；历史 W026 产物不改写，由 W031 独立 verifier 承担 live gate。',
    ],
    boundaries: [
      '本轮仅修改 `public/world-renderer.js`，新增 RF-W031 测试、浏览器 QA、verifier、output 与唯一 Obsidian 报告。',
      '未修改 game-app、server、worlds、water-http 路由、共享索引、版本文件、原版归档或 Git/GitHub；未联网、SSH 或启动虚拟机。',
      '真实浏览器仅访问 127.0.0.1 临时内存服务；water-off 中大厅角色舞台与游戏 renderer 各触发一次 manifest 404，是明确隔离手段且单独归类，不混入主运行诊断。',
    ],
  };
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
  const screenshots = [];
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    logger: {
      error(...args) {
        serverErrors.push(args.map(String).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });
  let browser = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({
      executablePath: RF_W031_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    for (let index = 0; index < RF_W031_PROBES.length; index += 1) {
      const probe = RF_W031_PROBES[index];
      const result = await runProbe({
        browser,
        baseUrl,
        app,
        outputDirectory,
        screenshots,
        probe,
        index,
      });
      report.probes.push(result);
      report.assertions[`zone${probe.zoneId}BrowserWaterDiagnosticsExact`] = true;
      report.assertions[`zone${probe.zoneId}BrowserWaterVisibleOverBaseline`] = true;
      report.assertions[`zone${probe.zoneId}WaterOffFailsClosed`] = true;
      report.assertions[`zone${probe.zoneId}FixedCameraAndFrozenFrame`] = true;
    }
    assert.deepEqual(serverErrors, []);
    report.assertions.mainBrowserNetworkAndServerDiagnosticsClean = true;
    report.assertions.baselineContainsOnlyExpectedLobbyAndGameManifest404 = true;
    report.assertions.screenshotsExactSetAndReadbackReady = false;
    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
    throw error;
  } finally {
    report.serverErrors = [...serverErrors];
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    report.assertions.screenshotsExactSetAndReadbackReady = (
      report.status === 'passed'
      && screenshots.length === RF_W031_PROBES.length * 2
    );
    const artifacts = buildRfW031BrowserArtifacts(
      report,
      screenshots,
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
      '用法：node scripts/qa-rf-w031-water-runtime-browser.mjs [选项]',
      '',
      '  --write   运行真实 headless Chromium A/B 验收并写报告、截图与 manifest',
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
    const mismatches = verifyRfW031BrowserArtifacts(defaultOutputDirectory);
    assert.deepEqual(mismatches, []);
    const manifestText = fs.readFileSync(
      path.join(defaultOutputDirectory, MANIFEST_JSON),
      'utf8',
    );
    process.stdout.write(
      [
        '[qa-rf-w031-water-runtime-browser] written',
        `status=${report.status}`,
        `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
        `screenshots=${report.summary.screenshots}`,
        ...report.probes.map((entry) => (
          `zone${entry.zoneId}.diff=${entry.pixelDiff.changedPixels}/${entry.pixelDiff.stronglyChangedPixels}`
        )),
        `manifest.sha256=${sha256(Buffer.from(manifestText))}`,
      ].join('\n') + '\n',
    );
    return;
  }
  const mismatches = verifyRfW031BrowserArtifacts(defaultOutputDirectory);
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
      '[qa-rf-w031-water-runtime-browser] readback-match',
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
