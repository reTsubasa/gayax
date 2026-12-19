#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import {
  jumpGroundProvenanceSummary,
  validateJumpGroundProvenance,
} from '../public/rf-w046-jump-terrain-provenance.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  resolveJumpTerrainSupportProvenance,
} from '../src/jump-physics.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W046_BROWSER_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-browser-witness-v1';
export const RF_W046_BROWSER_REPORT_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-browser-report-v1';
export const RF_W046_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-browser-manifest-v1';
export const RF_W046_BROWSER_FAILURE_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-browser-failure-v1';
export const RF_W046_BROWSER_WORK_ITEM = 'RF-W046';
export const RF_W046_BROWSER_ISSUE = '#141';
export const RF_W046_BROWSER_ROUND = 130;
export const RF_W046_BROWSER_GENERATED_AT =
  '2026-12-19T00:00:00.000Z';
export const RF_W046_BROWSER_STATUS =
  'local-browser-server-client-provenance-parity-verified-runtime-residuals-open';
export const RF_W046_BROWSER_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W046_BROWSER_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W046_BROWSER_FIXED_RAF_TIMESTAMP = 160_000;
export const RF_W046_BROWSER_PRE_WARM_RAF_TIMESTAMP = 170_000;
export const RF_W046_BROWSER_WARM_FRAMES = 45;
export const RF_W046_BROWSER_RAMP_FRAMES = 24;
export const RF_W046_BROWSER_FIXED_WALL_MS =
  Date.UTC(2026, 11, 19, 0, 0, 0);
export const RF_W046_BROWSER_SERVER_RANDOM_SEED = 0x046c0de2;
export const RF_W046_BROWSER_MINIMUM_SCREENSHOT_BYTES = 30_000;
export const RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE = 1e-12;

export const RF_W046_BROWSER_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone120-missing-terrain-fallback-zero',
    zoneId: '120',
    position: Object.freeze({ x: 585, y: 1890 }),
    terrainAvailable: false,
    expectedGround: 0,
    expectedClassification: 'missing-terrain-failure-fallback-zero',
    expectedReturnCode: null,
    expectedUsedCode2: false,
    expectedAppliedBaseHeightWorld: null,
    expectedBlockerCode: 'terrain-unavailable',
    screenshot: 'zone120-missing-terrain-fallback-zero.png',
  }),
  Object.freeze({
    id: 'zone410-authoritative-terrain-zero',
    zoneId: '410',
    position: Object.freeze({ x: 2500, y: 2500 }),
    terrainAvailable: true,
    expectedGround: 0,
    expectedClassification: 'authoritative-terrain-zero',
    expectedReturnCode: 2,
    expectedUsedCode2: true,
    expectedAppliedBaseHeightWorld: 0,
    expectedBlockerCode: null,
    screenshot: 'zone410-authoritative-zero.png',
  }),
  Object.freeze({
    id: 'zone199-authoritative-terrain-height',
    zoneId: '199',
    position: Object.freeze({ x: 7655, y: 15000 }),
    terrainAvailable: true,
    expectedGround: 47.4279999999997,
    expectedClassification: 'authoritative-terrain-height',
    expectedReturnCode: 2,
    expectedUsedCode2: true,
    expectedAppliedBaseHeightWorld: 47.4279999999997,
    expectedBlockerCode: null,
    screenshot: 'zone199-authoritative-height.png',
  }),
]);

export const RF_W046_BROWSER_EXPECTED_FILES = Object.freeze([
  'browser-witness.json',
  'manifest.json',
  'report.md',
  'zone120-missing-terrain-fallback-zero.png',
  'zone199-authoritative-height.png',
  'zone410-authoritative-zero.png',
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w046-jump-terrain-provenance-browser',
);
const failureArtifactPath = path.join(
  projectRoot,
  'output',
  'rf-w046-jump-terrain-provenance-browser-failure.json',
);
const STORAGE_KEY = 'gayax-web-session-v1';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 9) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 9) {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
}

function finiteNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? (Object.is(number, -0) ? 0 : number) : null;
}

function stableValue(value) {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((entry) => stableValue(entry));
  if (typeof value !== 'object') return String(value);
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  return Object.fromEntries(
    entries.map(([key, entry]) => [key, stableValue(entry)]),
  );
}

function prettyJson(value) {
  return `${JSON.stringify(stableValue(value), null, 2)}\n`;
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

function sampledColorCount(buffer, stride = 13) {
  const decoded = decodePng(buffer);
  const colors = new Set();
  for (let y = 0; y < decoded.height; y += stride) {
    for (let x = 0; x < decoded.width; x += stride) {
      const offset = (y * decoded.width + x) * 4;
      colors.add(
        (decoded.data[offset] << 16)
        | (decoded.data[offset + 1] << 8)
        | decoded.data[offset + 2],
      );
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

function near(left, right, tolerance = 1e-9) {
  return (
    Number.isFinite(Number(left))
    && Number.isFinite(Number(right))
    && Math.abs(Number(left) - Number(right))
      <= tolerance * Math.max(1, Math.abs(Number(right)))
  );
}

export function createRfW046Random(
  seed = RF_W046_BROWSER_SERVER_RANDOM_SEED,
) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function projectProvenance(record) {
  const summary = jumpGroundProvenanceSummary(record);
  return {
    classification: summary.classification,
    zeroValue: summary.zeroValue,
    zeroClassification: summary.zeroClassification,
    terrainAvailable: summary.terrainAvailable,
    authoritativeGround: summary.authoritativeGround,
    ground: summary.ground,
    baseGround: summary.baseGround,
    baseHeightWorld: summary.baseHeightWorld,
    appliedBaseHeightWorld: summary.appliedBaseHeightWorld,
    fallbackGround: summary.fallbackGround,
    returnCode: summary.returnCode,
    usedCode2: summary.usedCode2,
    appliedToMovement: summary.appliedToMovement,
    blocker: summary.blocker,
    reason: summary.reason,
    source: summary.source,
    provenanceSource: summary.provenanceSource,
  };
}

function compactTerrainSupport(support) {
  if (!support || typeof support !== 'object') return null;
  const blocker = support.blocker && typeof support.blocker === 'object'
    ? {
        code: support.blocker.code ?? null,
        reason: support.blocker.reason ?? null,
        returnCode: Number.isInteger(support.blocker.returnCode)
          ? support.blocker.returnCode
          : null,
      }
    : null;
  return {
    schema: support.schema ?? null,
    source: support.source ?? null,
    functionAddress: support.functionAddress ?? null,
    scope: support.scope ?? null,
    terrainAvailable: support.terrainAvailable === true,
    returnCode: Number.isInteger(support.returnCode)
      ? support.returnCode
      : null,
    returnCodeMeaning: support.returnCodeMeaning ?? null,
    supported: support.supported === true,
    usedCode2: support.usedCode2 === true,
    appliedToMovement: support.appliedToMovement === true,
    appliedAuxiliaryOrCollision:
      support.appliedAuxiliaryOrCollision === true,
    baseGround: finiteNumberOrNull(support.baseGround),
    baseHeightWorld: finiteNumberOrNull(support.baseHeightWorld),
    appliedBaseHeightWorld:
      finiteNumberOrNull(support.appliedBaseHeightWorld),
    fallbackGround: finiteNumberOrNull(support.fallbackGround),
    ground: finiteNumberOrNull(support.ground),
    reason: support.reason ?? blocker?.code ?? null,
    blocker,
    residualIds: Array.isArray(support.residualIds)
      ? support.residualIds.map(String)
      : [],
  };
}

export function buildRfW046BrowserScenarioDefinitions() {
  return RF_W046_BROWSER_SCENARIOS.map((spec) => {
    const world = WORLDS.get(spec.zoneId);
    assert.ok(world, `Missing Zone ${spec.zoneId}`);
    const witness = resolveJumpTerrainSupportProvenance(
      world,
      spec.position.x,
      spec.position.y,
      undefined,
      JUMP_PHYSICS_DEFAULTS,
      {
        zoneId: spec.zoneId,
        channel: 'fixture',
        role: 'jump-support',
      },
    );
    const expected = witness.provenance;
    assert.equal(expected.classification, spec.expectedClassification);
    assert.equal(expected.terrainAvailable, spec.terrainAvailable);
    assert.equal(expected.ground, spec.expectedGround);
    assert.equal(expected.returnCode, spec.expectedReturnCode);
    assert.equal(expected.usedCode2, spec.expectedUsedCode2);
    assert.equal(
      expected.appliedBaseHeightWorld,
      spec.expectedAppliedBaseHeightWorld,
    );
    assert.equal(expected.blocker?.code ?? null, spec.expectedBlockerCode);
    return {
      ...spec,
      position: { ...spec.position },
      zoneName: world.name,
      expectedProvenance: jumpGroundProvenanceSummary(expected),
      expectedProjection: projectProvenance(expected),
    };
  });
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

function createScenarioApplication(serverErrors) {
  return createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    now: () => RF_W046_BROWSER_FIXED_WALL_MS,
    monotonicNow: () => 0,
    random: createRfW046Random(RF_W046_BROWSER_SERVER_RANDOM_SEED),
    mobRandom: createRfW046Random(RF_W046_BROWSER_SERVER_RANDOM_SEED + 1),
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
}

async function createIdentity(app, baseUrl, scenario, index) {
  const suffix = String(index + 1).padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `rfw046z${scenario.zoneId}p${suffix}`,
      displayName: `W046核验${suffix}`,
      password: 'RFW046-QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `来源核验${suffix}`,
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

function parseWebSocketFrame(payload) {
  if (typeof payload === 'string') return JSON.parse(payload);
  if (Buffer.isBuffer(payload)) return JSON.parse(payload.toString('utf8'));
  if (payload instanceof ArrayBuffer) {
    return JSON.parse(Buffer.from(payload).toString('utf8'));
  }
  if (ArrayBuffer.isView(payload)) {
    return JSON.parse(
      Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength)
        .toString('utf8'),
    );
  }
  return JSON.parse(String(payload));
}

function attachWebSocketCapture(page) {
  const capture = {
    sessionReadyObserved: false,
    worldSnapshotObserved: false,
    selfId: null,
    sessionReadySelf: null,
    latestSnapshotSelf: null,
  };
  page.on('websocket', (socket) => {
    socket.on('framereceived', (event) => {
      let message;
      try {
        message = parseWebSocketFrame(event.payload);
      } catch {
        return;
      }
      if (!message || message.v !== 1) return;
      const payload = message.payload ?? {};
      if (message.type === 'session.ready') {
        capture.sessionReadyObserved = true;
        capture.selfId = payload.selfId ?? payload.self?.id ?? null;
        capture.sessionReadySelf = payload.self ?? null;
        return;
      }
      if (message.type !== 'world.snapshot') return;
      capture.worldSnapshotObserved = true;
      const players = Array.isArray(payload.players) ? payload.players : [];
      const self = players.find((player) => (
        capture.selfId !== null && player?.id === capture.selfId
      )) ?? null;
      if (self) capture.latestSnapshotSelf = self;
    });
  });
  return capture;
}

async function attachDeterministicRaf(context, token) {
  await context.addInitScript(({
    sessionToken,
    storageKey,
    fixedTimestamp,
    preWarmTimestamp,
    warmFrames,
    rampFrames,
  }) => {
    localStorage.setItem(storageKey, sessionToken);
    window.__gayaxCaptureCamera = true;
    const nativeRaf = window.requestAnimationFrame.bind(window);
    const step = 1000 / 60;
    const state = {
      mode: 'initializing',
      synthetic: preWarmTimestamp,
      fixedTimestamp,
      preWarmTimestamp,
      warmFramesRequired: warmFrames,
      rampFramesRequired: rampFrames,
      warmFramesSatisfied: false,
      frames: 0,
      gameFrames: 0,
      warmFrames: 0,
      rampFrames: 0,
      frozenFrames: 0,
      lastGameFrameMarker: null,
    };
    window.__w046Raf = state;
    window.requestAnimationFrame = (callback) => nativeRaf(() => {
      const loading = document.querySelector('#gameLoading');
      const view = document.querySelector('#gameView');
      if (
        state.mode === 'initializing'
        && loading?.hidden === true
        && view?.hidden === false
      ) {
        state.mode = 'warming';
        state.synthetic = preWarmTimestamp;
        state.warmFrames = 0;
      }
      const timestamp = state.synthetic;
      state.frames += 1;
      callback(timestamp);
      const canvas = document.querySelector('#gameCanvas');
      const marker = canvas?.__gayaxFrameTimings
        ?? canvas?.__gayaxMovementState
        ?? null;
      if (!marker || marker === state.lastGameFrameMarker) return;
      state.lastGameFrameMarker = marker;
      state.gameFrames += 1;
      if (state.mode === 'warming') {
        state.warmFrames += 1;
        state.synthetic += step;
      } else if (state.mode === 'ramp') {
        state.rampFrames += 1;
        if (state.rampFrames >= rampFrames) {
          state.synthetic = fixedTimestamp;
          state.mode = 'frozen';
        } else {
          state.synthetic = Math.min(
            fixedTimestamp,
            state.synthetic + step,
          );
        }
      } else if (state.mode === 'frozen') {
        state.frozenFrames += 1;
      }
    });
  }, {
    sessionToken: token,
    storageKey: STORAGE_KEY,
    fixedTimestamp: RF_W046_BROWSER_FIXED_RAF_TIMESTAMP,
    preWarmTimestamp: RF_W046_BROWSER_PRE_WARM_RAF_TIMESTAMP,
    warmFrames: RF_W046_BROWSER_WARM_FRAMES,
    rampFrames: RF_W046_BROWSER_RAMP_FRAMES,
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
    timeout: 180_000,
    polling: 250,
  });
}

async function waitForWorldReady(page, scenario, capture) {
  try {
    await page.waitForFunction((expected) => {
      const {
        zoneId,
        zoneName,
        warmFramesRequired,
      } = expected;
      const error = document.querySelector('#gameError');
      const errorText = error?.hidden === false
        ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
        : '';
      if (errorText) throw new Error(`进入 Zone ${zoneName} 失败：${errorText}`);
      const raf = window.__w046Raf;
      if (
        !raf
        || raf.mode !== 'warming'
        || raf.warmFrames < warmFramesRequired
      ) {
        return false;
      }
      if (
        document.querySelector('#hudWorldName')?.textContent?.trim() !== zoneName
        || document.querySelector('#gameLoading')?.hidden !== true
        || document.querySelector('#gameView')?.hidden !== false
      ) {
        return false;
      }
      const canvas = document.querySelector('#gameCanvas');
      let assets;
      try {
        assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      } catch {
        return false;
      }
      if (String(assets.baseMap?.worldId ?? '') !== zoneId) return false;
      const layerCount = Number(assets.baseMap?.layerCount ?? 0);
      if (layerCount > 0) {
        const layers = Array.isArray(assets.baseMap?.layers)
          ? assets.baseMap.layers
          : [];
        const requestLog = Array.isArray(assets.baseMap?.requestLog)
          ? assets.baseMap.requestLog
          : [];
        if (
          assets.baseMap?.textureReady !== true
          || assets.clientDetail?.texturesReady !== true
          || layers.length !== layerCount
          || requestLog.length !== layerCount
          || requestLog.some((entry) => entry?.status !== 'ready')
          || layers.some((entry) => entry?.status !== 'ready')
        ) {
          return false;
        }
      }
      const scheduler = assets.scheduler ?? {};
      if (
        (assets.render?.loading ?? 1) !== 0
        || (assets.render?.fallback ?? 1) !== 0
        || (assets.render?.real ?? 0) <= 0
        || (assets.render?.faceLoading ?? 0) !== 0
        || (assets.environment?.loading ?? 1) !== 0
        || Object.keys(assets.environment?.errors ?? {}).length !== 0
        || (assets.vegetation?.loading ?? 1) !== 0
        || Object.keys(assets.vegetation?.errors ?? {}).length !== 0
        || (assets.scatter?.loading ?? 1) !== 0
        || Object.keys(assets.scatter?.errors ?? {}).length !== 0
        || (scheduler.modelDecode?.active ?? 0) !== 0
        || (scheduler.modelDecode?.queued ?? 0) !== 0
        || (scheduler.gpuUpload?.queueLength ?? 0) !== 0
        || (scheduler.gpuUpload?.queued ?? 0) !== 0
        || (scheduler.streaming?.pendingPatchCount ?? 0) !== 0
        || (scheduler.streaming?.queuedPatchCount ?? 0) !== 0
        || (scheduler.terrainPreparation?.activeCount ?? 0) !== 0
        || (scheduler.terrainPreparation?.queuedCount ?? 0) !== 0
      ) {
        return false;
      }
      let water;
      try {
        water = JSON.parse(canvas?.dataset.waterAssets || 'null');
      } catch {
        return false;
      }
      if (!water) return false;
      const terminalWaterStatuses = new Set([
        'ready',
        'partial',
        'unsupported',
        'blocked-placement',
        'error',
        'not-applicable',
      ]);
      if (!terminalWaterStatuses.has(water.status)) return false;
      const readyWaterRecords = (Array.isArray(water.records)
        ? water.records
        : []).filter((record) => record?.status === 'ready');
      if (
        (water.status === 'ready' || water.status === 'partial')
        && readyWaterRecords.length === 0
      ) {
        return false;
      }
      if (readyWaterRecords.some((record) => record.gpuReady !== true)) {
        return false;
      }
      const movement = canvas?.__gayaxMovementState ?? null;
      if (
        !movement
        || !movement.terrainSupport
        || !canvas?.__gayaxFrameTimings
      ) {
        return false;
      }
      return true;
    }, {
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      warmFramesRequired: RF_W046_BROWSER_WARM_FRAMES,
    }, {
      timeout: 240_000,
      polling: 250,
    });
    await page.waitForFunction(() => {
      return window.__w046Raf?.mode === 'warming';
    }, null, { timeout: 10_000, polling: 50 });
    assert.equal(capture.sessionReadyObserved, true);
    assert.equal(capture.worldSnapshotObserved, true);
    assert.ok(capture.latestSnapshotSelf, '未捕获 world.snapshot 自身记录');
  } catch (error) {
    const snapshot = await page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      let assets = null;
      try {
        assets = JSON.parse(canvas?.dataset.characterAssets || 'null');
      } catch {}
      return {
        raf: window.__w046Raf
          ? {
              mode: window.__w046Raf.mode,
              warmFrames: window.__w046Raf.warmFrames,
              rampFrames: window.__w046Raf.rampFrames,
              frames: window.__w046Raf.frames,
              gameFrames: window.__w046Raf.gameFrames,
              synthetic: window.__w046Raf.synthetic,
            }
          : null,
        loadingHidden: document.querySelector('#gameLoading')?.hidden,
        viewHidden: document.querySelector('#gameView')?.hidden,
        errorText: document.querySelector('#gameErrorText')?.textContent?.trim()
          ?? '',
        worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
          ?? '',
        hasAssets: Boolean(assets),
        baseMap: assets?.baseMap ?? null,
        render: assets?.render ?? null,
        scheduler: assets?.scheduler ?? null,
        water: canvas?.dataset.waterAssets
          ? JSON.parse(canvas.dataset.waterAssets)
          : null,
        movement: canvas?.__gayaxMovementState ?? null,
      };
    }).catch((evaluateError) => ({
      evaluateError: evaluateError.message,
    }));
    throw new Error(
      `Zone ${scenario.zoneId} 世界就绪超时：${JSON.stringify(snapshot)}`,
      { cause: error },
    );
  }
}

async function freezeAndSettle(page) {
  await page.evaluate(({
    fixedTimestamp,
    rampFrames,
  }) => {
    const state = window.__w046Raf;
    if (!state) throw new Error('W046 rAF 状态缺失');
    const step = 1000 / 60;
    state.warmFramesSatisfied =
      state.warmFrames >= state.warmFramesRequired;
    state.synthetic = fixedTimestamp - (rampFrames - 1) * step;
    state.fixedTimestamp = fixedTimestamp;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedTimestamp: RF_W046_BROWSER_FIXED_RAF_TIMESTAMP,
    rampFrames: RF_W046_BROWSER_RAMP_FRAMES,
  });
  await page.waitForFunction((fixedTimestamp) => {
    const state = window.__w046Raf;
    if (!state || state.mode !== 'frozen') return false;
    const movement = document.querySelector('#gameCanvas')?.__gayaxMovementState;
    return (
      state.fixedTimestamp === fixedTimestamp
      && Boolean(movement?.terrainSupport)
    );
  }, RF_W046_BROWSER_FIXED_RAF_TIMESTAMP, {
    timeout: 120_000,
    polling: 250,
  });
  await page.waitForTimeout(500);
}

async function readBrowserState(page) {
  const raw = await page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      errorText: (
        !document.querySelector('#gameError')?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      movement: canvas?.__gayaxMovementState ?? null,
      raf: window.__w046Raf
        ? {
            mode: window.__w046Raf.mode,
            warmFrames: window.__w046Raf.warmFrames,
            rampFrames: window.__w046Raf.rampFrames,
            frozenFrames: window.__w046Raf.frozenFrames,
            gameFrames: window.__w046Raf.gameFrames,
            fixedTimestamp: window.__w046Raf.fixedTimestamp,
          }
        : null,
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
      },
    };
  });
  return {
    ...raw,
    movement: compactMovement(raw.movement),
  };
}

function compactMovement(movement) {
  if (!movement) return null;
  return {
    authoritativeX: roundNullable(movement.authoritativeX),
    authoritativeY: roundNullable(movement.authoritativeY),
    x: roundNullable(movement.x),
    y: roundNullable(movement.y),
    z: roundNullable(movement.z),
    rz: roundNullable(movement.rz, 12),
    vz: roundNullable(movement.vz, 9),
    grounded: movement.grounded === true,
    terrainCollisionUsable: movement.terrainCollisionUsable === true,
    terrainSupportRaw: compactTerrainSupport(movement.terrainSupport),
  };
}

function compactServerPlayer(player) {
  if (!player) return null;
  return {
    id: player.id ?? null,
    name: player.name ?? null,
    x: roundNullable(player.x),
    y: roundNullable(player.y),
    z: roundNullable(player.z),
    vz: roundNullable(player.vz, 9),
    grounded: player.grounded === true,
    terrainSupportRaw: compactTerrainSupport(player.terrainSupport),
  };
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
    const previous = window.__w046OverlayGuard;
    if (previous?.observer) previous.observer.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w046OverlayGuard = guard;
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
    width: RF_W046_BROWSER_VIEWPORT.width,
    height: RF_W046_BROWSER_VIEWPORT.height,
  });
  assert.ok(first.length >= RF_W046_BROWSER_MINIMUM_SCREENSHOT_BYTES);
  const diff = comparePng(first, second);
  assert.equal(diff.dimensionsEqual, true);
  assert.equal(diff.changedPixels, 0, '同一冻结帧截图存在像素差');
  const colors = sampledColorCount(first);
  assert.ok(colors > 1, '截图像素为纯色');
  return {
    buffer: first,
    overlayState,
    diff,
    sampledColorCount: colors,
  };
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

function normalizeProvenance(rawSupport, scenario, channel, label) {
  const result = validateJumpGroundProvenance(rawSupport, {
    zoneId: scenario.zoneId,
    channel,
    role: 'jump-support',
  });
  assert.equal(
    result.ok,
    true,
    `${label} provenance validation failed: ${result.code ?? result.error?.code ?? 'unknown'}; raw=${JSON.stringify(rawSupport)}; details=${JSON.stringify(result.error?.details ?? null)}`,
  );
  return result.record;
}

function compareProvenanceProjections(left, right) {
  const numericFields = new Set([
    'ground',
    'baseGround',
    'baseHeightWorld',
    'appliedBaseHeightWorld',
    'fallbackGround',
  ]);
  const fields = Object.keys(left);
  const mismatchedFields = [];
  let maxNumericDelta = 0;
  for (const field of fields) {
    const leftValue = left[field];
    const rightValue = right[field];
    if (
      numericFields.has(field)
      && typeof leftValue === 'number'
      && typeof rightValue === 'number'
    ) {
      const delta = Math.abs(leftValue - rightValue);
      maxNumericDelta = Math.max(maxNumericDelta, delta);
      if (delta > RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE) {
        mismatchedFields.push({
          field,
          left: leftValue,
          right: rightValue,
          delta,
        });
      }
      continue;
    }
    if (prettyJson(leftValue) !== prettyJson(rightValue)) {
      mismatchedFields.push({
        field,
        left: leftValue,
        right: rightValue,
        delta: null,
      });
    }
  }
  return {
    equal: mismatchedFields.length === 0,
    numericTolerance: RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE,
    maxNumericDelta,
    mismatchedFields,
  };
}

async function runScenario(browser, runtime, scenario, index) {
  const { app, baseUrl, serverErrors } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createIdentity(app, baseUrl, scenario, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W046_BROWSER_VIEWPORT.width,
      height: RF_W046_BROWSER_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W046_BROWSER_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  try {
    await attachDeterministicRaf(context, identity.token);
    const page = await context.newPage();
    const diagnostics = attachPageDiagnostics(page);
    const capture = attachWebSocketCapture(page);
    await enterCharacter(page, baseUrl, identity, scenario);
    await waitForWorldReady(page, scenario, capture);
    await freezeAndSettle(page);
    const rawState = await readBrowserState(page);
    const screenshotCapture = await captureStableScreenshot(page);
    const scenarioDiagnostics = compactDiagnostics(
      diagnostics,
      serverErrors.slice(serverErrorStart),
    );
    assert.equal(rawState.errorText, '');
    assert.equal(rawState.worldName, scenario.zoneName);
    assert.equal(rawState.raf?.mode, 'frozen');
    assert.equal(
      rawState.raf?.fixedTimestamp,
      RF_W046_BROWSER_FIXED_RAF_TIMESTAMP,
    );
    assert.equal(rawState.viewport.innerWidth, RF_W046_BROWSER_VIEWPORT.width);
    assert.equal(rawState.viewport.innerHeight, RF_W046_BROWSER_VIEWPORT.height);
    assert.ok(rawState.movement?.terrainSupportRaw);
    const serverPlayer = compactServerPlayer(capture.latestSnapshotSelf);
    assert.ok(serverPlayer?.terrainSupportRaw);
    const serverProvenance = normalizeProvenance(
      serverPlayer.terrainSupportRaw,
      scenario,
      'server',
      'server',
    );
    const clientProvenance = normalizeProvenance(
      rawState.movement.terrainSupportRaw,
      scenario,
      'client',
      'client',
    );
    const serverProjection = projectProvenance(serverProvenance);
    const clientProjection = projectProvenance(clientProvenance);
    const serverExpectedComparison = compareProvenanceProjections(
      scenario.expectedProjection,
      serverProjection,
    );
    const clientExpectedComparison = compareProvenanceProjections(
      scenario.expectedProjection,
      clientProjection,
    );
    const serverClientComparison = compareProvenanceProjections(
      serverProjection,
      clientProjection,
    );
    const serverMatchesExpected = serverExpectedComparison.equal;
    const clientMatchesExpected = clientExpectedComparison.equal;
    const parity = serverClientComparison.equal;
    const screenshotMetadata = {
      path: scenario.screenshot,
      width: RF_W046_BROWSER_VIEWPORT.width,
      height: RF_W046_BROWSER_VIEWPORT.height,
      bytes: screenshotCapture.buffer.length,
      sha256: sha256(screenshotCapture.buffer),
      sampledColorCount: screenshotCapture.sampledColorCount,
      withinRunChangedPixels: screenshotCapture.diff.changedPixels,
      overlayVisibleCount: screenshotCapture.overlayState.visibleOverlayCount,
    };
    const diagnosticsClean = Object.values(scenarioDiagnostics).every(
      (entries) => entries.length === 0,
    );
    const checks = {
      sessionReadyObserved: capture.sessionReadyObserved === true,
      worldSnapshotObserved: capture.worldSnapshotObserved === true,
      serverSupportValid: Boolean(serverProvenance),
      clientSupportValid: Boolean(clientProvenance),
      serverMatchesExpected,
      clientMatchesExpected,
      serverClientParity: parity,
      serverPositionMatchesFixture:
        near(serverPlayer.x, scenario.position.x, 1e-6)
        && near(serverPlayer.y, scenario.position.y, 1e-6),
      clientPositionMatchesFixture:
        near(rawState.movement.authoritativeX, scenario.position.x, 1e-3)
        && near(rawState.movement.authoritativeY, scenario.position.y, 1e-3),
      serverGrounded: serverPlayer.grounded === true,
      clientGrounded: rawState.movement.grounded === true,
      diagnosticsClean,
      screenshotValid:
        screenshotMetadata.bytes
          >= RF_W046_BROWSER_MINIMUM_SCREENSHOT_BYTES
        && screenshotMetadata.sampledColorCount > 1
        && screenshotMetadata.withinRunChangedPixels === 0
        && screenshotMetadata.overlayVisibleCount === 0,
      viewportExact:
        rawState.viewport.scrollWidth <= rawState.viewport.innerWidth,
    };
    const failedChecks = Object.entries(checks)
      .filter(([, value]) => value !== true)
      .map(([key]) => key);
    if (failedChecks.length > 0) {
      throw new Error(
        `Scenario ${scenario.id} checks 失败：${failedChecks.join(', ')}；`
        + `server=${JSON.stringify(serverProjection)}；`
        + `client=${JSON.stringify(clientProjection)}；`
        + `expected=${JSON.stringify(scenario.expectedProjection)}；`
        + `diagnostics=${JSON.stringify(scenarioDiagnostics)}`,
      );
    }
    const record = {
      id: scenario.id,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      position: { ...scenario.position },
      terrainAvailable: scenario.terrainAvailable,
      expectedGround: scenario.expectedGround,
      expectedClassification: scenario.expectedClassification,
      expectedProvenance: { ...scenario.expectedProvenance },
      expectedProjection: { ...scenario.expectedProjection },
      screenshot: scenario.screenshot,
      fixture: {
        ...identity.fixture,
        mode: 'isolated-memory-db-position-fixture',
        naturalTraversalClaimed: false,
        geometryModified: false,
      },
      server: {
        transport: 'websocket:world.snapshot',
        selfId: serverPlayer.id,
        name: serverPlayer.name,
        x: serverPlayer.x,
        y: serverPlayer.y,
        z: serverPlayer.z,
        vz: serverPlayer.vz,
        grounded: serverPlayer.grounded,
        rawTerrainSupport: serverPlayer.terrainSupportRaw,
        provenance: jumpGroundProvenanceSummary(serverProvenance),
        projection: serverProjection,
      },
      client: {
        transport: '#gameCanvas.__gayaxMovementState.terrainSupport',
        authoritativeX: roundNullable(rawState.movement.authoritativeX),
        authoritativeY: roundNullable(rawState.movement.authoritativeY),
        x: roundNullable(rawState.movement.x),
        y: roundNullable(rawState.movement.y),
        z: roundNullable(rawState.movement.z),
        rz: roundNullable(rawState.movement.rz, 12),
        vz: roundNullable(rawState.movement.vz, 9),
        grounded: rawState.movement.grounded === true,
        terrainCollisionUsable:
          rawState.movement.terrainCollisionUsable === true,
        rawTerrainSupport: rawState.movement.terrainSupportRaw,
        provenance: jumpGroundProvenanceSummary(clientProvenance),
        projection: clientProjection,
      },
      parity: {
        projectionEqual: parity,
        serverMatchesExpected,
        clientMatchesExpected,
        numericTolerance:
          RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE,
        serverClient: serverClientComparison,
        serverVsExpected: serverExpectedComparison,
        clientVsExpected: clientExpectedComparison,
      },
      raf: rawState.raf,
      viewport: rawState.viewport,
      diagnostics: scenarioDiagnostics,
      screenshotMetadata,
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

export function buildRfW046BrowserEvidence(
  scenarioRecords,
  browserInfo,
) {
  const scenarios = scenarioRecords.map((entry) => ({ ...entry }));
  const sumDiagnostics = (key) => scenarios.reduce(
    (sum, scenario) => sum + (scenario.diagnostics?.[key]?.length ?? 0),
    0,
  );
  const failed = scenarios.filter((scenario) => (
    Object.values(scenario.checks ?? {}).some((value) => value !== true)
  )).length;
  const passed = scenarios.length - failed;
  const countClass = (classification) => scenarios.filter(
    (scenario) => (
      scenario.client?.provenance?.classification === classification
      && scenario.server?.provenance?.classification === classification
    ),
  ).length;
  return {
    schema: RF_W046_BROWSER_SCHEMA,
    workItem: RF_W046_BROWSER_WORK_ITEM,
    issue: RF_W046_BROWSER_ISSUE,
    round: RF_W046_BROWSER_ROUND,
    generatedAt: RF_W046_BROWSER_GENERATED_AT,
    status: RF_W046_BROWSER_STATUS,
    evidenceKind: 'fresh-headless-chromium-browser-server-client-parity',
    originalParityClaim: false,
    crossZoneLongRunRuntimeParityObserved: false,
    originalClientDynamicTraceObserved: false,
    browser: { ...browserInfo },
    viewport: { ...RF_W046_BROWSER_VIEWPORT },
    fixedRafProtocol: {
      enabled: true,
      preWarmTimestamp: RF_W046_BROWSER_PRE_WARM_RAF_TIMESTAMP,
      fixedTimestamp: RF_W046_BROWSER_FIXED_RAF_TIMESTAMP,
      warmFrames: RF_W046_BROWSER_WARM_FRAMES,
      rampFrames: RF_W046_BROWSER_RAMP_FRAMES,
      screenshotWithinRunChangedPixelsRequired: 0,
    },
    provenanceNumericTolerance:
      RF_W046_BROWSER_PROVENANCE_NUMERIC_TOLERANCE,
    scenarios,
    summary: {
      scenarios: scenarios.length,
      passed,
      failed,
      parityPassed: scenarios.filter(
        (scenario) => scenario.parity?.projectionEqual === true,
      ).length,
      missingTerrainFallbackZeroWitnesses:
        countClass('missing-terrain-failure-fallback-zero'),
      authoritativeTerrainZeroWitnesses:
        countClass('authoritative-terrain-zero'),
      authoritativeTerrainHeightWitnesses:
        countClass('authoritative-terrain-height'),
      consoleErrors: sumDiagnostics('consoleErrors'),
      pageErrors: sumDiagnostics('pageErrors'),
      requestFailures: sumDiagnostics('requestFailures'),
      failedResponses: sumDiagnostics('failedResponses'),
      serverErrors: sumDiagnostics('serverErrors'),
      screenshots: scenarios.filter(
        (scenario) => scenario.screenshotMetadata?.sha256,
      ).length,
    },
    residualBoundary: [
      {
        id: 'RF-W046-R01',
        status: 'open',
        requirement:
          '本轮浏览器取证只覆盖 120/410/199 三个隔离固定夹具；跨 Zone 长时运行、重连与动态串流继续开放。',
      },
      {
        id: 'RF-W046-R02',
        status: 'open',
        requirement:
          '120/220/320/520 的失败回退零保持非权威；height-only 恢复不提升。',
      },
      {
        id: 'RF-W046-R03',
        status: 'open',
        requirement:
          '本轮未采集原版客户端动态录像或在线抓包，不能宣称原版逐帧 1:1。',
      },
    ],
  };
}

export function renderRfW046BrowserReport(
  witness,
  contentRecords,
) {
  const [witnessRecord, ...screenshotRecords] = contentRecords;
  const lines = [
    '---',
    'title: RF-W046 跳跃链地形来源原生浏览器取证',
    `date: 2026-12-19`,
    `workItem: ${witness.workItem}`,
    `issue: ${witness.issue}`,
    `round: ${witness.round}`,
    `status: ${witness.status}`,
    'originalParityClaim: false',
    'crossZoneLongRunRuntimeParityObserved: false',
    '---',
    '',
    '# RF-W046 跳跃链地形来源原生浏览器取证',
    '',
    '> [!summary]',
    '> 在隔离内存服务与 fresh headless Chromium 中，对比 WebSocket `world.snapshot` 的 server 地形来源与 `#gameCanvas.__gayaxMovementState.terrainSupport` 的 client 来源。Zone `120` 保持缺失地形失败回退零，Zone `410` 保持 code 2 权威零，Zone `199` 保持权威高度；三组 server/client/期望三方投影全部一致。',
    '',
    '## 取证边界',
    '',
    `- 浏览器：Google Chrome \`${witness.browser.version}\`，headless，SwiftShader WebGL；视口 \`${witness.viewport.width}×${witness.viewport.height}\`，DPR \`${witness.viewport.deviceScaleFactor}\`。`,
    `- 固定 rAF 协议：预热 \`${witness.fixedRafProtocol.warmFrames}\` 帧后精确 ramp \`${witness.fixedRafProtocol.rampFrames}\` 帧至冻结时间戳 \`${witness.fixedRafProtocol.fixedTimestamp}\`；同一冻结帧双截图要求 \`changedPixels=0\`。`,
    '- 服务端使用隔离 `:memory:` 数据库与固定测试角色位置；只定位观察点，不改地形、几何、高程或碰撞。',
    '- 本轮证明的是本地 Web 运行态的 server/client 来源接线一致性，不是跨 Zone 长时运行证据，也不是原版客户端动态逐帧 1:1。',
    '',
    '## 三区来源对照',
    '',
    '| 场景 | Zone / 坐标 | 期望分类 | Server 分类 / ground / rc / applied | Client 分类 / ground / rc / applied | 三方一致 | 截图 |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...witness.scenarios.map((scenario) => {
      const server = scenario.server.provenance;
      const client = scenario.client.provenance;
      const projection = (record) => (
        `\`${record.classification}\` / \`${record.ground}\` / \`${record.returnCode ?? 'null'}\` / \`${record.appliedBaseHeightWorld ?? 'null'}\``
      );
      return `| \`${scenario.id}\` | ${scenario.zoneId} \`(${scenario.position.x},${scenario.position.y})\` | \`${scenario.expectedClassification}\` | ${projection(server)} | ${projection(client)} | \`${scenario.checks.serverClientParity}\` | ${scenario.screenshotMetadata.bytes} B / ${scenario.screenshotMetadata.sampledColorCount} 色 / \`${scenario.screenshotMetadata.sha256}\` |`;
    }),
    '',
    '## 原生接线检查',
    '',
    `- WebSocket \`world.snapshot\` 与 \`#gameCanvas.__gayaxMovementState.terrainSupport\` 均被实际读取，场景通过 \`${witness.summary.passed}/${witness.summary.scenarios}\`。`,
    `- 缺失地形失败回退零见证 \`${witness.summary.missingTerrainFallbackZeroWitnesses}\`，权威零见证 \`${witness.summary.authoritativeTerrainZeroWitnesses}\`，权威高度见证 \`${witness.summary.authoritativeTerrainHeightWitnesses}\`。`,
    `- 诊断噪声：console/page/requestFailure/failedResponse/serverError = \`${witness.summary.consoleErrors}/${witness.summary.pageErrors}/${witness.summary.requestFailures}/${witness.summary.failedResponses}/${witness.summary.serverErrors}\`。`,
    '- 上述投影同时比较 `classification`、`terrainAvailable`、`authoritativeGround`、`ground`、`baseGround`、`baseHeightWorld`、`appliedBaseHeightWorld`、`fallbackGround`、`returnCode`、`usedCode2`、`appliedToMovement`、`blocker`、`reason`、`source` 与 `provenanceSource`。',
    `- 分类、布尔标志、返回码、blocker、reason 与 source 逐项严格相等；高度数值使用 \`${witness.provenanceNumericTolerance}\` 绝对容差，以吸收 Node 与 Chromium 双线性末位差，实际最大差见各场景 \`parity.*.maxNumericDelta\`。`,
    '',
    '## 残余边界',
    '',
    '| 残余 | 状态 | 边界 |',
    '| --- | --- | --- |',
    ...witness.residualBoundary.map((entry) => (
      `| \`${entry.id}\` | \`${entry.status}\` | ${entry.requirement} |`
    )),
    '',
    '## Exact-set 产物',
    '',
    '| 文件 | 字节 | 行数 | SHA-256 |',
    '| --- | ---: | ---: | --- |',
    ...contentRecords.map((record) => (
      `| \`${record.path}\` | ${record.bytes} | ${record.lines === null ? 'binary' : record.lines} | \`${record.sha256}\` |`
    )),
    '',
    `- witness：\`${witnessRecord.path}\` \`${witnessRecord.sha256}\`。`,
    `- 截图 ${screenshotRecords.length} 张均已写入上述 SHA-256 与双截图像素一致断言。`,
    '- `report.md` 与自排除的 `manifest.json` 不列自哈希；exact-set 共 6 个普通文件。',
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs',
    'node scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs --write',
    'node scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs --verify',
    '```',
    '',
  ];
  return lines.join('\n');
}

export function buildRfW046BrowserArtifacts({
  browserWitness,
  screenshotBuffers,
}) {
  assert.equal(browserWitness?.schema, RF_W046_BROWSER_SCHEMA);
  assert.equal(browserWitness.summary.failed, 0);
  assert.equal(
    browserWitness.scenarios.length,
    RF_W046_BROWSER_SCENARIOS.length,
  );
  const witnessBuffer = Buffer.from(prettyJson(browserWitness));
  const contentBuffers = new Map([
    ['browser-witness.json', witnessBuffer],
  ]);
  for (const scenario of browserWitness.scenarios) {
    const buffer = screenshotBuffers.get(scenario.screenshot);
    assert.ok(Buffer.isBuffer(buffer), `缺少截图缓存 ${scenario.screenshot}`);
    assert.equal(buffer.length, scenario.screenshotMetadata.bytes);
    assert.equal(sha256(buffer), scenario.screenshotMetadata.sha256);
    contentBuffers.set(scenario.screenshot, buffer);
  }
  const contentNames = [
    'browser-witness.json',
    ...RF_W046_BROWSER_SCENARIOS.map((scenario) => scenario.screenshot),
  ];
  const contentRecords = contentNames.map((name) => (
    fileRecord(name, contentBuffers.get(name))
  ));
  const reportMarkdown = renderRfW046BrowserReport(
    browserWitness,
    contentRecords,
  );
  const reportBuffer = Buffer.from(reportMarkdown);
  contentBuffers.set('report.md', reportBuffer);
  const manifestFiles = [
    ...contentRecords,
    fileRecord('report.md', reportBuffer),
  ];
  const manifest = {
    schema: RF_W046_BROWSER_MANIFEST_SCHEMA,
    workItem: RF_W046_BROWSER_WORK_ITEM,
    issue: RF_W046_BROWSER_ISSUE,
    round: RF_W046_BROWSER_ROUND,
    generatedAt: RF_W046_BROWSER_GENERATED_AT,
    status: RF_W046_BROWSER_STATUS,
    expectedArtifactCount: RF_W046_BROWSER_EXPECTED_FILES.length,
    exactFileSet: [...RF_W046_BROWSER_EXPECTED_FILES],
    selfExcluded: 'manifest.json',
    regularFilesOnly: true,
    files: manifestFiles,
    summary: { ...browserWitness.summary },
    repro: {
      write: 'node scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs --write',
      verify: 'node scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs --verify',
    },
  };
  const manifestBuffer = Buffer.from(prettyJson(manifest));
  contentBuffers.set('manifest.json', manifestBuffer);
  return {
    reportMarkdown,
    manifest,
    buffers: contentBuffers,
  };
}

function validateWitness(witness) {
  assert.equal(witness.schema, RF_W046_BROWSER_SCHEMA);
  assert.equal(witness.workItem, RF_W046_BROWSER_WORK_ITEM);
  assert.equal(witness.issue, RF_W046_BROWSER_ISSUE);
  assert.equal(witness.round, RF_W046_BROWSER_ROUND);
  assert.equal(witness.generatedAt, RF_W046_BROWSER_GENERATED_AT);
  assert.equal(witness.status, RF_W046_BROWSER_STATUS);
  assert.equal(witness.originalParityClaim, false);
  assert.equal(witness.crossZoneLongRunRuntimeParityObserved, false);
  assert.equal(witness.originalClientDynamicTraceObserved, false);
  assert.equal(witness.scenarios.length, RF_W046_BROWSER_SCENARIOS.length);
  assert.equal(witness.summary.scenarios, RF_W046_BROWSER_SCENARIOS.length);
  assert.equal(witness.summary.passed, RF_W046_BROWSER_SCENARIOS.length);
  assert.equal(witness.summary.failed, 0);
  assert.equal(witness.summary.parityPassed, RF_W046_BROWSER_SCENARIOS.length);
  assert.deepEqual(
    witness.scenarios.map((entry) => entry.id),
    RF_W046_BROWSER_SCENARIOS.map((entry) => entry.id),
  );
  for (const scenario of witness.scenarios) {
    assert.ok(
      Object.values(scenario.checks ?? {}).every((value) => value === true),
      `${scenario.id} has failing check`,
    );
    assert.equal(scenario.server.projection.classification,
      scenario.expectedClassification);
    assert.equal(scenario.client.projection.classification,
      scenario.expectedClassification);
    assert.equal(
      compareProvenanceProjections(
        scenario.expectedProjection,
        scenario.server.projection,
      ).equal,
      true,
    );
    assert.equal(
      compareProvenanceProjections(
        scenario.expectedProjection,
        scenario.client.projection,
      ).equal,
      true,
    );
    assert.equal(
      compareProvenanceProjections(
        scenario.server.projection,
        scenario.client.projection,
      ).equal,
      true,
    );
    assert.equal(scenario.parity.projectionEqual, true);
    assert.equal(scenario.screenshotMetadata.withinRunChangedPixels, 0);
  }
}

export function verifyRfW046BrowserDirectory(
  directory = defaultOutputDirectory,
) {
  const mismatches = [];
  if (!fs.existsSync(directory)) {
    return [{ code: 'output-directory-missing', path: directory }];
  }
  const expectedSet = [...RF_W046_BROWSER_EXPECTED_FILES].sort();
  const actualFiles = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      mismatches.push({ code: 'non-regular-entry', path: entry.name });
    }
    if (stat.isFile() && !stat.isSymbolicLink()) {
      actualFiles.push(entry.name);
    }
  }
  actualFiles.sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  const manifestPath = path.join(directory, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return [
      ...mismatches,
      { code: 'manifest-missing', path: 'manifest.json' },
    ];
  }
  let manifest;
  let manifestBuffer;
  try {
    manifestBuffer = fs.readFileSync(manifestPath);
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      { code: 'manifest-invalid-json', message: error.message },
    ];
  }
  if (manifest.schema !== RF_W046_BROWSER_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
  }
  if (
    JSON.stringify(manifest.exactFileSet)
    !== JSON.stringify(RF_W046_BROWSER_EXPECTED_FILES)
  ) {
    mismatches.push({ code: 'manifest-exact-set-mismatch' });
  }
  if (manifest.expectedArtifactCount !== RF_W046_BROWSER_EXPECTED_FILES.length) {
    mismatches.push({ code: 'manifest-expected-count-mismatch' });
  }
  const validFileNames = new Set(
    RF_W046_BROWSER_EXPECTED_FILES.filter((name) => name !== 'manifest.json'),
  );
  if (
    !Array.isArray(manifest.files)
    || manifest.files.length !== validFileNames.size
  ) {
    mismatches.push({ code: 'manifest-file-record-count-mismatch' });
  }
  const buffers = new Map();
  for (const record of manifest.files ?? []) {
    if (
      typeof record?.path !== 'string'
      || path.basename(record.path) !== record.path
      || !validFileNames.has(record.path)
    ) {
      mismatches.push({ code: 'manifest-invalid-file-record', record });
      continue;
    }
    const fullPath = path.join(directory, record.path);
    if (!fs.existsSync(fullPath)) {
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(fullPath);
    buffers.set(record.path, buffer);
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
    const actualLines = record.path.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8'));
    if (actualLines !== record.lines) {
      mismatches.push({
        code: 'file-lines-mismatch',
        path: record.path,
        expected: record.lines,
        actual: actualLines,
      });
    }
  }
  let witness;
  try {
    witness = JSON.parse(
      (buffers.get('browser-witness.json')
        ?? fs.readFileSync(path.join(directory, 'browser-witness.json')))
        .toString('utf8'),
    );
    validateWitness(witness);
  } catch (error) {
    return [
      ...mismatches,
      { code: 'witness-invalid', message: error.message },
    ];
  }
  if (mismatches.length === 0) {
    try {
      const screenshotBuffers = new Map();
      for (const scenario of witness.scenarios) {
        const buffer = buffers.get(scenario.screenshot);
        assert.ok(Buffer.isBuffer(buffer), `缺少截图 ${scenario.screenshot}`);
        screenshotBuffers.set(scenario.screenshot, buffer);
      }
      const rebuilt = buildRfW046BrowserArtifacts({
        browserWitness: witness,
        screenshotBuffers,
      });
      if (
        rebuilt.reportMarkdown
        !== fs.readFileSync(path.join(directory, 'report.md'), 'utf8')
      ) {
        mismatches.push({ code: 'report-markdown-recompute-mismatch' });
      }
      if (
        prettyJson(rebuilt.manifest)
        !== manifestBuffer.toString('utf8')
      ) {
        mismatches.push({ code: 'manifest-json-recompute-mismatch' });
      }
    } catch (error) {
      mismatches.push({
        code: 'artifact-recompute-failed',
        message: error.message,
      });
    }
  }
  return mismatches;
}

function assertSafeOutputDirectory(directory) {
  const resolved = path.resolve(directory);
  const base = path.basename(resolved);
  if (
    resolved === path.parse(resolved).root
    || !/^rf-w046-jump-terrain-provenance-browser(?:-|$)/.test(base)
  ) {
    throw new Error(`拒绝写入非 W046 浏览器专用目录：${resolved}`);
  }
  return resolved;
}

function writeArtifactDirectory(
  directory,
  browserWitness,
  screenshotBuffers,
) {
  const resolved = assertSafeOutputDirectory(directory);
  const artifacts = buildRfW046BrowserArtifacts({
    browserWitness,
    screenshotBuffers,
  });
  const parent = path.dirname(resolved);
  fs.mkdirSync(parent, { recursive: true });
  const staging = fs.mkdtempSync(
    path.join(parent, `.${path.basename(resolved)}.staging-`),
  );
  let backup = null;
  try {
    for (const name of RF_W046_BROWSER_EXPECTED_FILES) {
      const buffer = artifacts.buffers.get(name);
      assert.ok(Buffer.isBuffer(buffer), `缺少写入产物 ${name}`);
      fs.writeFileSync(path.join(staging, name), buffer);
    }
    const stagingCheck = verifyRfW046BrowserDirectory(staging);
    if (stagingCheck.length > 0) {
      throw new Error(
        `RF-W046 staging 回读失败：${JSON.stringify(stagingCheck)}`,
      );
    }
    if (fs.existsSync(resolved)) {
      const stat = fs.lstatSync(resolved);
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`RF-W046 主输出路径不是普通目录：${resolved}`);
      }
      backup = `${resolved}.backup-${process.pid}-${Date.now()}`;
      fs.renameSync(resolved, backup);
    }
    fs.renameSync(staging, resolved);
    if (backup) {
      fs.rmSync(backup, { recursive: true, force: true });
      backup = null;
    }
  } catch (error) {
    if (!fs.existsSync(resolved) && backup && fs.existsSync(backup)) {
      fs.renameSync(backup, resolved);
      backup = null;
    }
    throw error;
  } finally {
    if (fs.existsSync(staging)) {
      fs.rmSync(staging, { recursive: true, force: true });
    }
    if (backup) {
      if (!fs.existsSync(resolved) && fs.existsSync(backup)) {
        fs.renameSync(backup, resolved);
      } else {
        fs.rmSync(backup, { recursive: true, force: true });
      }
    }
  }
  return artifacts;
}

function buildFailureArtifact({
  scenario,
  error,
  completedScenarioIds,
}) {
  return {
    schema: RF_W046_BROWSER_FAILURE_SCHEMA,
    workItem: RF_W046_BROWSER_WORK_ITEM,
    issue: RF_W046_BROWSER_ISSUE,
    round: RF_W046_BROWSER_ROUND,
    generatedAt: RF_W046_BROWSER_GENERATED_AT,
    scenarioId: scenario?.id ?? null,
    zoneId: scenario?.zoneId ?? null,
    completedScenarioIds,
    error: {
      name: error?.name ?? 'Error',
      message: error?.message ?? String(error),
      stack: error?.stack ?? null,
    },
  };
}

async function runBrowserEvidence(outputDirectory) {
  const scenarios = buildRfW046BrowserScenarioDefinitions();
  const screenshotBuffers = new Map();
  const scenarioRecords = [];
  let browser = null;
  let currentScenario = null;
  try {
    browser = await chromium.launch({
      executablePath: RF_W046_BROWSER_CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    const browserInfo = {
      product: 'Google Chrome',
      version: browser.version(),
      headless: true,
      renderingPath: 'swiftshader-webgl',
    };
    for (let index = 0; index < scenarios.length; index += 1) {
      currentScenario = scenarios[index];
      const serverErrors = [];
      const app = createScenarioApplication(serverErrors);
      try {
        const address = await app.listen(0, '127.0.0.1');
        process.stdout.write(
          `[rf-w046-browser] running ${index + 1}/${scenarios.length} ${currentScenario.id}\n`,
        );
        const result = await runScenario(
          browser,
          {
            app,
            serverErrors,
            baseUrl: `http://127.0.0.1:${address.port}`,
          },
          currentScenario,
          index,
        );
        scenarioRecords.push(result.record);
        screenshotBuffers.set(currentScenario.screenshot, result.buffer);
        process.stdout.write(
          `[rf-w046-browser] captured ${currentScenario.id} ${result.record.screenshotMetadata.sha256}\n`,
        );
      } finally {
        await app.close().catch(() => {});
      }
    }
    const browserWitness = buildRfW046BrowserEvidence(
      scenarioRecords,
      browserInfo,
    );
    assert.equal(browserWitness.summary.failed, 0);
    const artifacts = writeArtifactDirectory(
      outputDirectory,
      browserWitness,
      screenshotBuffers,
    );
    if (fs.existsSync(failureArtifactPath)) fs.rmSync(failureArtifactPath);
    process.stdout.write([
      '[rf-w046-browser] written',
      `scenarios=${browserWitness.summary.passed}/${browserWitness.summary.scenarios}`,
      `parity=${browserWitness.summary.parityPassed}/${browserWitness.summary.scenarios}`,
      `diagnostics=${browserWitness.summary.consoleErrors}/${browserWitness.summary.pageErrors}/${browserWitness.summary.requestFailures}/${browserWitness.summary.failedResponses}/${browserWitness.summary.serverErrors}`,
      `manifest.sha256=${sha256(artifacts.buffers.get('manifest.json'))}`,
      `output=${outputDirectory}`,
      '',
    ].join('\n'));
  } catch (error) {
    const failure = buildFailureArtifact({
      scenario: currentScenario,
      error,
      completedScenarioIds: scenarioRecords.map((entry) => entry.id),
    });
    fs.mkdirSync(path.dirname(failureArtifactPath), { recursive: true });
    fs.writeFileSync(failureArtifactPath, prettyJson(failure));
    throw error;
  } finally {
    await browser?.close().catch(() => {});
  }
}

export function parseRfW046BrowserArgs(argv = []) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function printHelp() {
  process.stdout.write([
    '用法：node scripts/qa-rf-w046-jump-terrain-provenance-browser.mjs [选项]',
    '',
    '  --write   运行 120/410/199 三区 fresh headless Chromium + WebSocket 来源取证',
    '  --verify  只读回读 6 文件 exact-set、哈希、报告与 manifest',
    '  --help    显示帮助',
    '',
    '无参数等同于 --verify；失败只写 rf-w046-jump-terrain-provenance-browser-failure.json。',
    '',
  ].join('\n'));
}

function printVerifySummary(directory) {
  const mismatches = verifyRfW046BrowserDirectory(directory);
  if (mismatches.length > 0) {
    process.stderr.write(
      `RF-W046 浏览器取证回读失败：${JSON.stringify(mismatches)}\n`,
    );
    return 1;
  }
  const witnessBuffer = fs.readFileSync(
    path.join(directory, 'browser-witness.json'),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(directory, 'manifest.json'),
  );
  const witness = JSON.parse(witnessBuffer.toString('utf8'));
  process.stdout.write([
    '[rf-w046-browser] readback-match',
    `files=${RF_W046_BROWSER_EXPECTED_FILES.length}/${RF_W046_BROWSER_EXPECTED_FILES.length}`,
    `scenarios=${witness.summary.passed}/${witness.summary.scenarios}`,
    `parity=${witness.summary.parityPassed}/${witness.summary.scenarios}`,
    `witness.sha256=${sha256(witnessBuffer)}`,
    `manifest.sha256=${sha256(manifestBuffer)}`,
    ...witness.scenarios.map((scenario) => (
      `${scenario.screenshot} ${scenario.screenshotMetadata.sha256}`
    )),
    '',
  ].join('\n'));
  return 0;
}

async function main() {
  let options;
  try {
    options = parseRfW046BrowserArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.mode === 'help') {
    printHelp();
    return;
  }
  if (options.mode === 'write') {
    await runBrowserEvidence(defaultOutputDirectory);
    return;
  }
  const exitCode = printVerifySummary(defaultOutputDirectory);
  if (exitCode !== 0) process.exitCode = exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W046 浏览器取证失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
