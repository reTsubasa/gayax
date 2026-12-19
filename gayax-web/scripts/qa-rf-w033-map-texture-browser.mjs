#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';

export const RF_W033_BROWSER_SCHEMA =
  'gayax-rf-w033-map-texture-browser-v1';
export const RF_W033_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w033-map-texture-browser-artifact-manifest-v1';
export const RF_W033_WORK_ITEM = 'RF-W033';
export const RF_W033_ISSUE = '#109';
export const RF_W033_GENERATED_AT = '2026-12-19T12:00:00.000Z';
export const RF_W033_PRE_MAPPING = Object.freeze({
  version: 'v0.4.7',
  changeId: 'V047-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W033_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W033_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W033_FIXED_RAF_TIMESTAMP = 160_000;
export const RF_W033_RAMP_FRAMES = 24;
export const RF_W033_MINIMUM_SCREENSHOT_BYTES = 50_000;
export const RF_W033_BROWSER_RENDERER_INSTANCE_COUNT = 2;
export const RF_W033_SCENARIOS = Object.freeze([
  Object.freeze({
    id: '499-dds',
    zoneId: '499',
    zoneName: '国界',
    position: Object.freeze({ x: 15028, y: 12585 }),
    layerCount: 11,
    sourceZoneIds: Object.freeze([
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ]),
    expectedEncoding: 'dds',
    expectedPolicyReason: 'texture-compression-and-dxt1-capability-enabled',
    expectedTextureReady: true,
    expectedTextureFormat: 'DXT1',
    expectedMipMapCount: 11,
    forceNoS3tc: false,
    failDds: false,
    expectedDdsFetchStatus: 200,
    expectedExpectedDdsErrors: 0,
    screenshot: 'w033-499-dds.png',
  }),
  Object.freeze({
    id: '410-dds',
    zoneId: '410',
    zoneName: '自由城市 妮塔',
    position: Object.freeze({ x: 2500, y: 2500 }),
    layerCount: 1,
    sourceZoneIds: Object.freeze(['410']),
    expectedEncoding: 'dds',
    expectedPolicyReason: 'texture-compression-and-dxt1-capability-enabled',
    expectedTextureReady: true,
    expectedTextureFormat: 'DXT1',
    expectedMipMapCount: 11,
    forceNoS3tc: false,
    failDds: false,
    expectedDdsFetchStatus: 200,
    expectedExpectedDdsErrors: 0,
    screenshot: 'w033-410-dds.png',
  }),
  Object.freeze({
    id: '499-png-forced',
    zoneId: '499',
    zoneName: '国界',
    position: Object.freeze({ x: 15028, y: 12585 }),
    layerCount: 11,
    sourceZoneIds: Object.freeze([
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ]),
    expectedEncoding: 'png',
    expectedPolicyReason: 's3tc-extension-unavailable',
    expectedTextureReady: true,
    expectedTextureFormat: 'RGBA8',
    expectedMipMapCount: 11,
    forceNoS3tc: true,
    failDds: false,
    expectedDdsFetchStatus: null,
    expectedExpectedDdsErrors: 0,
    screenshot: 'w033-499-png-forced.png',
  }),
  Object.freeze({
    id: '410-png-forced',
    zoneId: '410',
    zoneName: '自由城市 妮塔',
    position: Object.freeze({ x: 2500, y: 2500 }),
    layerCount: 1,
    sourceZoneIds: Object.freeze(['410']),
    expectedEncoding: 'png',
    expectedPolicyReason: 's3tc-extension-unavailable',
    expectedTextureReady: true,
    expectedTextureFormat: 'RGBA8',
    expectedMipMapCount: 11,
    forceNoS3tc: true,
    failDds: false,
    expectedDdsFetchStatus: null,
    expectedExpectedDdsErrors: 0,
    screenshot: 'w033-410-png-forced.png',
  }),
  Object.freeze({
    id: '499-dds-fail-closed',
    zoneId: '499',
    zoneName: '国界',
    position: Object.freeze({ x: 15028, y: 12585 }),
    layerCount: 11,
    sourceZoneIds: Object.freeze([
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ]),
    expectedEncoding: 'dds',
    expectedPolicyReason: 'texture-compression-and-dxt1-capability-enabled',
    expectedTextureReady: false,
    expectedTextureFormat: null,
    expectedMipMapCount: 0,
    forceNoS3tc: false,
    failDds: true,
    expectedDdsFetchStatus: 503,
    expectedExpectedDdsErrors: 11,
    screenshot: 'w033-499-dds-fail-closed.png',
  }),
  Object.freeze({
    id: '410-dds-fail-closed',
    zoneId: '410',
    zoneName: '自由城市 妮塔',
    position: Object.freeze({ x: 2500, y: 2500 }),
    layerCount: 1,
    sourceZoneIds: Object.freeze(['410']),
    expectedEncoding: 'dds',
    expectedPolicyReason: 'texture-compression-and-dxt1-capability-enabled',
    expectedTextureReady: false,
    expectedTextureFormat: null,
    expectedMipMapCount: 0,
    forceNoS3tc: false,
    failDds: true,
    expectedDdsFetchStatus: 503,
    expectedExpectedDdsErrors: 1,
    screenshot: 'w033-410-dds-fail-closed.png',
  }),
]);

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w033-map-texture-browser',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const DIAGNOSTICS_JSON = 'browser-diagnostics.json';
const MANIFEST_JSON = 'manifest.json';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const BASE_MAP_ASSET_PATH =
  /^\/api\/client-map\/assets\/base\d{3}\.(png|dds)$/;
const STORAGE_KEY = 'gayax-web-session-v1';

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = digits === 0 ? 1 : 10 ** digits;
  const result = Math.round(number * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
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

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort(compareText).map((key) => (
      `${JSON.stringify(key)}:${stableJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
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

export function comparePng(leftBuffer, rightBuffer) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  const dimensionsEqual =
    left.width === right.width && left.height === right.height;
  if (!dimensionsEqual) {
    return {
      dimensionsEqual: false,
      left: { width: left.width, height: left.height },
      right: { width: right.width, height: right.height },
    };
  }
  const totalPixels = left.width * left.height;
  let changedPixels = 0;
  let stronglyChangedPixels = 0;
  let sumAbsoluteRgbDelta = 0;
  let maxChannelDelta = 0;
  let changedMinX = left.width;
  let changedMinY = left.height;
  let changedMaxX = -1;
  let changedMaxY = -1;
  for (let pixel = 0; pixel < totalPixels; pixel += 1) {
    const offset = pixel * 4;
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
      const x = pixel % left.width;
      const y = Math.floor(pixel / left.width);
      changedPixels += 1;
      changedMinX = Math.min(changedMinX, x);
      changedMinY = Math.min(changedMinY, y);
      changedMaxX = Math.max(changedMaxX, x);
      changedMaxY = Math.max(changedMaxY, y);
    }
    if (pixelMaxDelta > 8) stronglyChangedPixels += 1;
  }
  return {
    dimensionsEqual: true,
    width: left.width,
    height: left.height,
    totalPixels,
    changedPixels,
    changedRatio: round(changedPixels / Math.max(1, totalPixels), 8),
    stronglyChangedPixels,
    stronglyChangedRatio: round(
      stronglyChangedPixels / Math.max(1, totalPixels),
      8,
    ),
    meanAbsoluteChannelDelta: round(
      sumAbsoluteRgbDelta / Math.max(1, totalPixels * 3),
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
      `${method} ${endpoint}: ${response.status} `
      + `${data.error?.code ?? data.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createRuntime() {
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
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
  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}`,
    serverErrors,
    runId: `${Date.now().toString(36)}${process.pid.toString(36)}`.slice(-8),
  };
}

async function createIdentity(app, baseUrl, scenario, index, runId) {
  const suffix = String(index + 1).padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w033${runId}${suffix}`,
      displayName: `纹理验收${suffix}`,
      password: 'RFW033QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `纹理旅人${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: {
        STR: 30,
        DEX: 0,
        VIT: 0,
        MET: 0,
        CHA: 0,
      },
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
      x: round(persisted.x, 4),
      y: round(persisted.y, 4),
    },
  };
}

async function attachDeterministicContext(context, token, forceNoS3tc) {
  await context.addInitScript(({
    sessionToken,
    storageKey,
    suppressS3tc,
    fixedTimestamp,
  }) => {
    try {
      localStorage.setItem(storageKey, sessionToken);
    } catch {
      localStorage.setItem(storageKey, sessionToken);
    }
    window.__gayaxCaptureCamera = true;

    const glCapability = {
      suppressS3tc,
      s3tcRequested: 0,
      s3tcGranted: 0,
      webgl2ContextCalls: 0,
      compressedTexImage3DCalls: 0,
      texImage3DCalls: 0,
      texSubImage3DCalls: 0,
      generateMipmapCalls: 0,
      baseMapFetchCalls: {},
      baseMapFetchStacks: {},
    };
    window.__w033GlCapability = glCapability;

    if (typeof HTMLCanvasElement !== 'undefined') {
      const originalGetContext = HTMLCanvasElement.prototype.getContext;
      if (typeof originalGetContext === 'function') {
        HTMLCanvasElement.prototype.getContext = function getContext(type) {
          if (typeof type === 'string' && type.toLowerCase() === 'webgl2') {
            glCapability.webgl2ContextCalls += 1;
          }
          return originalGetContext.apply(this, arguments);
        };
      }
    }
    if (typeof window.fetch === 'function') {
      const originalFetch = window.fetch.bind(window);
      window.fetch = function gayaxW033InstrumentedFetch(input, init) {
        const rawUrl = typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input?.url ?? '';
        const pathname = (() => {
          try {
            return new URL(rawUrl, location.href).pathname;
          } catch {
            return String(rawUrl);
          }
        })();
        if (/^\/api\/client-map\/assets\/base\d{3}\.(?:png|dds)$/.test(pathname)) {
          glCapability.baseMapFetchCalls[pathname] =
            (glCapability.baseMapFetchCalls[pathname] ?? 0) + 1;
          if (!glCapability.baseMapFetchStacks[pathname]) {
            glCapability.baseMapFetchStacks[pathname] =
              (new Error().stack ?? '').split('\n').slice(1, 7).join('\n');
          }
        }
        return originalFetch(input, init);
      };
    }

    const patchWebGlPrototype = (prototype) => {
      if (
        !prototype
        || prototype.__gayaxW033CapabilityProbeInstalled === true
      ) {
        return;
      }
      prototype.__gayaxW033CapabilityProbeInstalled = true;
      const originalGetExtension = prototype.getExtension;
      const originalCompressedTexImage3D = prototype.compressedTexImage3D;
      const originalTexImage3D = prototype.texImage3D;
      const originalTexSubImage3D = prototype.texSubImage3D;
      const originalGenerateMipmap = prototype.generateMipmap;
      if (typeof originalGetExtension === 'function') {
        prototype.getExtension = function getExtension(name) {
          if (String(name).toLowerCase() === 'webgl_compressed_texture_s3tc') {
            glCapability.s3tcRequested += 1;
            if (suppressS3tc) return null;
            const extension = originalGetExtension.call(this, name);
            if (extension) glCapability.s3tcGranted += 1;
            return extension;
          }
          return originalGetExtension.apply(this, arguments);
        };
      }
      if (typeof originalCompressedTexImage3D === 'function') {
        prototype.compressedTexImage3D = function compressedTexImage3D() {
          glCapability.compressedTexImage3DCalls += 1;
          return originalCompressedTexImage3D.apply(this, arguments);
        };
      }
      if (typeof originalTexImage3D === 'function') {
        prototype.texImage3D = function texImage3D() {
          glCapability.texImage3DCalls += 1;
          return originalTexImage3D.apply(this, arguments);
        };
      }
      if (typeof originalTexSubImage3D === 'function') {
        prototype.texSubImage3D = function texSubImage3D() {
          glCapability.texSubImage3DCalls += 1;
          return originalTexSubImage3D.apply(this, arguments);
        };
      }
      if (typeof originalGenerateMipmap === 'function') {
        prototype.generateMipmap = function generateMipmap() {
          glCapability.generateMipmapCalls += 1;
          return originalGenerateMipmap.apply(this, arguments);
        };
      }
    };
    if (typeof window.WebGLRenderingContext !== 'undefined') {
      patchWebGlPrototype(window.WebGLRenderingContext.prototype);
    }
    if (typeof window.WebGL2RenderingContext !== 'undefined') {
      patchWebGlPrototype(window.WebGL2RenderingContext.prototype);
    }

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
    window.__w033Raf = state;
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
    suppressS3tc: forceNoS3tc,
    fixedTimestamp: RF_W033_FIXED_RAF_TIMESTAMP,
  });
}

function attachPageDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    baseMapRequests: [],
    stats: {
      baseMapRequestEvents: 0,
      baseMapResponseEvents: 0,
      baseMapRequestFailureEvents: 0,
    },
  };
  const keyFor = (request) => {
    const pathname = new URL(request.url()).pathname;
    if (!BASE_MAP_ASSET_PATH.test(pathname)) return null;
    return [
      request.method(),
      pathname,
      request.resourceType(),
    ].join('|');
  };
  const pendingEntryFor = (request) => {
    const key = keyFor(request);
    if (!key) return null;
    return diagnostics.baseMapRequests.find((entry) => (
      !entry.settled
      && `${entry.method}|${entry.pathname}|${entry.resourceType}` === key
    )) ?? null;
  };
  const requestEntryFor = (request) => {
    const pathname = new URL(request.url()).pathname;
    if (!BASE_MAP_ASSET_PATH.test(pathname)) return null;
    diagnostics.stats.baseMapRequestEvents += 1;
    const extension = pathname.endsWith('.dds') ? 'dds' : 'png';
    const entry = {
      method: request.method(),
      pathname,
      encoding: extension,
      resourceType: request.resourceType(),
      status: null,
      contentType: null,
      failure: null,
      settled: false,
    };
    diagnostics.baseMapRequests.push(entry);
    return entry;
  };
  page.on('console', (message) => {
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('request', (request) => {
    requestEntryFor(request);
  });
  page.on('response', (response) => {
    const request = response.request();
    const pathname = new URL(response.url()).pathname;
    if (BASE_MAP_ASSET_PATH.test(pathname)) {
      diagnostics.stats.baseMapResponseEvents += 1;
      const entry = pendingEntryFor(request);
      if (entry) {
        entry.settled = true;
        entry.status = response.status();
        entry.contentType = response.headers()['content-type'] ?? null;
      }
    }
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        method: request.method(),
        pathname,
        resourceType: request.resourceType(),
        status: response.status(),
      });
    }
  });
  page.on('requestfailed', (request) => {
    const pathname = new URL(request.url()).pathname;
    const failure = request.failure()?.errorText || 'request-failed';
    if (BASE_MAP_ASSET_PATH.test(pathname)) {
      diagnostics.stats.baseMapRequestFailureEvents += 1;
      const entry = pendingEntryFor(request);
      if (entry) {
        entry.settled = true;
        entry.failure = failure;
      }
    }
    diagnostics.requestFailures.push(
      `${request.method()} ${pathname} ${failure}`.trim(),
    );
  });
  return diagnostics;
}

function serializeDiagnostics(diagnostics) {
  const baseMapRequests = diagnostics.baseMapRequests
    .map(({ settled, ...entry }) => ({ ...entry }))
    .sort((left, right) => (
      compareText(left.pathname, right.pathname)
      || compareText(left.resourceType, right.resourceType)
      || compareText(left.method, right.method)
    ));
  return {
    consoleErrors: [...diagnostics.consoleErrors],
    pageErrors: [...diagnostics.pageErrors],
    requestFailures: [...diagnostics.requestFailures],
    failedResponses: diagnostics.failedResponses
      .map((entry) => ({ ...entry }))
      .sort((left, right) => (
        compareText(left.pathname, right.pathname)
        || compareText(left.resourceType, right.resourceType)
        || left.status - right.status
      )),
    baseMapRequests,
    stats: { ...diagnostics.stats },
  };
}

function summarizeBaseMapNetwork(diagnostics) {
  const requests = diagnostics.baseMapRequests;
  const by = (resourceType, encoding) => requests.filter((entry) => (
    (!resourceType || entry.resourceType === resourceType)
    && (!encoding || entry.encoding === encoding)
  )).map((entry) => ({ ...entry }));
  return {
    ddsFetch: by('fetch', 'dds'),
    pngFetch: by('fetch', 'png'),
    ddsOther: requests.filter((entry) => (
      entry.encoding === 'dds' && entry.resourceType !== 'fetch'
    )).map((entry) => ({ ...entry })),
    pngImage: by('image', 'png'),
    all: requests.map((entry) => ({ ...entry })),
  };
}

async function waitForWorldReady(page, scenario) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 60_000,
  });
  await page.waitForFunction(({
    zoneId,
    zoneName,
    layerCount,
  }) => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const errorText = (
      !error?.hidden
        ? document.querySelector('#gameErrorText')?.textContent?.trim()
        : ''
    ) || '';
    if (errorText) {
      throw new Error(`进入 Zone ${zoneName} 失败：${errorText}`);
    }
    const canvas = document.querySelector('#gameCanvas');
    if (
      document.querySelector('#hudWorldName')?.textContent?.trim() !== zoneName
      || loading?.hidden !== true
      || error?.hidden !== true
      || !canvas?.dataset.characterAssets
    ) {
      return false;
    }
    let assets;
    try {
      assets = JSON.parse(canvas.dataset.characterAssets);
    } catch {
      return false;
    }
    const raf = window.__w033Raf;
    if (raf?.mode !== 'warming' || raf.warmFrames < 45) return false;
    const baseMap = assets.baseMap;
    const requestLog = baseMap?.requestLog;
    if (
      baseMap?.worldId !== zoneId
      || baseMap?.layerCount !== layerCount
      || !Array.isArray(requestLog)
      || requestLog.length !== layerCount
      || requestLog.some((entry) => !['ready', 'error'].includes(entry.status))
    ) {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    return (
      (scheduler.modelDecode?.active ?? 0) === 0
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
  }, {
    timeout: 180_000,
    polling: 250,
  });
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
      status: canvas?.dataset.stageStatus ?? null,
      ready: canvas?.dataset.stageReady === 'true',
      degraded: canvas?.dataset.stageDegraded === 'true',
      real: Number(canvas?.dataset.stageReal || 0),
      fallback: Number(canvas?.dataset.stageFallback || 0),
      loading: Number(canvas?.dataset.stageLoading || 0),
    };
  });
}

async function freezeAndSettle(page) {
  await page.evaluate(({
    fixedTimestamp,
    rampFrames,
  }) => {
    const state = window.__w033Raf;
    if (!state) throw new Error('W033 rAF 状态缺失');
    const step = 1000 / 60;
    state.synthetic = fixedTimestamp - rampFrames * step;
    state.fixedTimestamp = fixedTimestamp;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedTimestamp: RF_W033_FIXED_RAF_TIMESTAMP,
    rampFrames: RF_W033_RAMP_FRAMES,
  });
  await page.waitForFunction(({ fixedTimestamp }) => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    return (
      window.__w033Raf?.mode === 'frozen'
      && window.__w033Raf?.fixedTimestamp === fixedTimestamp
      && window.__w033Raf?.rampFrames >= 24
      && window.__w033Raf?.frozenFrames >= 8
      && (scheduler.modelDecode?.active ?? -1) === 0
      && (scheduler.modelDecode?.queued ?? -1) === 0
      && (scheduler.gpuUpload?.queueLength ?? -1) === 0
      && (scheduler.gpuUpload?.queued ?? -1) === 0
      && (scheduler.streaming?.pendingPatchCount ?? -1) === 0
      && (scheduler.streaming?.queuedPatchCount ?? -1) === 0
      && (scheduler.terrainPreparation?.activeCount ?? -1) === 0
      && (scheduler.terrainPreparation?.queuedCount ?? -1) === 0
    );
  }, {
    fixedTimestamp: RF_W033_FIXED_RAF_TIMESTAMP,
  }, {
    timeout: 120_000,
    polling: 250,
  });
  await page.waitForTimeout(400);
}

async function readPageState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    const baseMap = assets.baseMap ?? null;
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      loadingHidden: document.querySelector('#gameLoading')?.hidden === true,
      errorHidden: document.querySelector('#gameError')?.hidden === true,
      errorText: (
        !document.querySelector('#gameError')?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      baseMap: baseMap
        ? {
            ...baseMap,
            errors: { ...(baseMap.errors ?? {}) },
            blockers: (baseMap.blockers ?? []).map((entry) => ({ ...entry })),
            requestLog: (baseMap.requestLog ?? []).map((entry) => ({
              ...entry,
            })),
            layers: (baseMap.layers ?? []).map((entry) => ({
              ...entry,
              rect: { ...entry.rect },
              error: entry.error ? { ...entry.error } : null,
            })),
          }
        : null,
      render: assets.render
        ? {
            total: assets.render.total,
            real: assets.render.real,
            loading: assets.render.loading,
            fallback: assets.render.fallback,
          }
        : null,
      scheduler: assets.scheduler
        ? {
            modelDecode: {
              active: assets.scheduler.modelDecode?.active ?? null,
              queued: assets.scheduler.modelDecode?.queued ?? null,
              failures: assets.scheduler.modelDecode?.failures ?? null,
            },
            gpuUpload: {
              queueLength: assets.scheduler.gpuUpload?.queueLength ?? null,
              queued: assets.scheduler.gpuUpload?.queued ?? null,
              failed: assets.scheduler.gpuUpload?.failed ?? null,
            },
            streaming: {
              pendingPatchCount:
                assets.scheduler.streaming?.pendingPatchCount ?? null,
              queuedPatchCount:
                assets.scheduler.streaming?.queuedPatchCount ?? null,
            },
            terrainDraw: assets.scheduler.terrainDraw
              ? { ...assets.scheduler.terrainDraw }
              : null,
          }
        : null,
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      raf: window.__w033Raf ? {
        mode: window.__w033Raf.mode,
        fixedTimestamp: window.__w033Raf.fixedTimestamp,
        frames: window.__w033Raf.frames,
        warmFrames: window.__w033Raf.warmFrames,
        rampFrames: window.__w033Raf.rampFrames,
        frozenFrames: window.__w033Raf.frozenFrames,
      } : null,
      glCapability: window.__w033GlCapability
        ? { ...window.__w033GlCapability }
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
      zoneMapTitle: document.querySelector('#zoneMapTitle')?.textContent?.trim()
        ?? null,
    };
  });
}

async function captureCanvasScreenshot(page) {
  const initialOverlayState = await page.evaluate(() => {
    const view = document.querySelector('#gameView');
    const canvas = document.querySelector('#gameCanvas');
    if (!view || !canvas) {
      return {
        elementCount: 0,
        visibleOverlayCount: null,
        visibleCanvas: false,
        observerActive: false,
      };
    }
    const elements = [...view.children].filter((element) => element !== canvas);
    const hideOverlays = () => {
      for (const element of view.children) {
        if (element === canvas) continue;
        if (element.hidden !== true) element.hidden = true;
      }
    };
    hideOverlays();
    const previous = window.__w033OverlayGuard;
    if (previous?.observer) previous.observer.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w033OverlayGuard = guard;
    return {
      elementCount: elements.length,
      visibleOverlayCount: elements.filter((element) => (
        element.hidden !== true
        || getComputedStyle(element).display !== 'none'
      )).length,
      visibleCanvas: (
        canvas.hidden === false
        && getComputedStyle(canvas).display !== 'none'
      ),
      observerActive: true,
    };
  });
  assert.ok(initialOverlayState.elementCount > 0, '未找到 HUD 叠层');
  assert.equal(initialOverlayState.visibleCanvas, true);
  assert.equal(initialOverlayState.visibleOverlayCount, 0);
  await page.waitForTimeout(250);
  const first = await page.screenshot({ type: 'png', fullPage: false });
  await page.waitForTimeout(250);
  const second = await page.screenshot({ type: 'png', fullPage: false });
  const dimensions = pngDimensions(first);
  assert.deepEqual(dimensions, {
    width: RF_W033_VIEWPORT.width,
    height: RF_W033_VIEWPORT.height,
  });
  assert.ok(first.length >= RF_W033_MINIMUM_SCREENSHOT_BYTES);
  const withinRunDiff = comparePng(first, second);
  assert.equal(withinRunDiff.dimensionsEqual, true);
  assert.equal(withinRunDiff.changedPixels, 0, '同一冻结帧截图存在像素差');
  const colors = sampledColorCount(first);
  assert.ok(colors > 1, '截图像素为纯色');
  return {
    buffer: first,
    overlayState: initialOverlayState,
    withinRunDiff,
    sampledColorCount: colors,
  };
}

function compactCamera(camera) {
  if (!camera || typeof camera !== 'object') return null;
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
  if (!movement || typeof movement !== 'object') return null;
  return Object.fromEntries([
    'x', 'y', 'authoritativeX', 'authoritativeY', 'visualX', 'visualY',
  ].map((key) => [key, round(movement[key], 6)]));
}

function baseMapChecks(scenario, state) {
  const baseMap = state.baseMap;
  if (!baseMap) {
    return {
      baseMapPresent: false,
      baseMapLayersExact: false,
      baseMapPolicyExact: false,
      baseMapCapabilityExact: false,
      baseMapRequestLogExact: false,
      baseMapTextureExact: false,
      baseMapFailureBoundaryExact: false,
    };
  }
  const expectedUrl = (zoneId) => (
    `/api/client-map/assets/base${zoneId}`
    + `.${scenario.expectedEncoding}`
  );
  const expectedCapability = scenario.forceNoS3tc
    ? {
        s3tcSupported: false,
        compressedTextureArraySupported: true,
      }
    : {
        s3tcSupported: true,
        compressedTextureArraySupported: true,
      };
  const policy = baseMap.texturePolicy;
  const capability = baseMap.textureCapability;
  const textureExact = scenario.expectedTextureReady
    ? (
        baseMap.textureReady === true
        && baseMap.textureEncoding === scenario.expectedEncoding
        && baseMap.textureFormat === scenario.expectedTextureFormat
        && baseMap.mipMapCount === scenario.expectedMipMapCount
        && baseMap.textureWidth === 1024
        && baseMap.textureHeight === 1024
        && baseMap.uploadedLayerCount === scenario.layerCount
        && baseMap.failedLayerCount === 0
        && baseMap.errorCount === 0
        && baseMap.blockers.length === 0
        && (scenario.expectedEncoding !== 'dds' || baseMap.layers.every(
          (layer) => (
            layer.bytes === 699192
            && layer.width === 1024
            && layer.height === 1024
            && layer.mipMapCount === 11
            && layer.fourCC === 'DXT1'
          ),
        ))
      )
    : (
        baseMap.textureReady === false
        && baseMap.textureEncoding === 'dds'
        && baseMap.textureFormat === null
        && baseMap.mipMapCount === 0
        && baseMap.uploadedLayerCount === 0
        && baseMap.failedLayerCount === scenario.layerCount
        && baseMap.errorCount === scenario.layerCount
        && baseMap.errors.CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED
          === scenario.layerCount
        && baseMap.blockers.length === scenario.layerCount
        && baseMap.blockers.every((entry) => (
          entry.code === 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED'
          && entry.encoding === 'dds'
        ))
      );
  return {
    baseMapPresent: (
      baseMap.worldId === scenario.zoneId
      && baseMap.layerCount === scenario.layerCount
    ),
    baseMapLayersExact: (
      baseMap.layers.length === scenario.layerCount
      && baseMap.layers.every((layer, index) => (
        layer.layerIndex === index
        && layer.sourceZoneId === scenario.sourceZoneIds[index]
        && layer.encoding === scenario.expectedEncoding
        && layer.requestedAssetUrl === expectedUrl(layer.sourceZoneId)
        && layer.pngAssetUrl
          === `/api/client-map/assets/base${layer.sourceZoneId}.png`
        && layer.ddsAssetUrl
          === `/api/client-map/assets/base${layer.sourceZoneId}.dds`
        && layer.status === (scenario.expectedTextureReady ? 'ready' : 'error')
      ))
    ),
    baseMapPolicyExact: (
      policy?.schema === 1
      && policy?.policy === 'original-device-gated-codec'
      && policy?.selectedEncoding === scenario.expectedEncoding
      && policy?.reason === scenario.expectedPolicyReason
      && policy?.ddsFailureFallback === 'none'
      && policy?.useResourceControlsCodec === false
      && policy?.textureCompressionEnabled === true
    ),
    baseMapCapabilityExact: (
      capability?.webgl2 === true
      && capability?.extensionName === 'WEBGL_compressed_texture_s3tc'
      && capability?.s3tcSupported === expectedCapability.s3tcSupported
      && capability?.compressedTextureArraySupported
        === expectedCapability.compressedTextureArraySupported
    ),
    baseMapRequestLogExact: (
      baseMap.requestLog.length === scenario.layerCount
      && baseMap.requestLog.every((entry, index) => (
        entry.layerIndex === index
        && entry.sourceZoneId === scenario.sourceZoneIds[index]
        && entry.encoding === scenario.expectedEncoding
        && entry.assetUrl === expectedUrl(entry.sourceZoneId)
        && entry.status === (scenario.expectedTextureReady ? 'ready' : 'error')
        && (scenario.expectedTextureReady
          ? entry.errorCode === null
          : entry.errorCode === 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED')
      ))
      && baseMap.failureFallbackAttempted === false
    ),
    baseMapTextureExact: textureExact,
    baseMapFailureBoundaryExact: (
      (scenario.expectedEncoding === 'png'
        || baseMap.failureFallbackAttempted === false)
      && !baseMap.requestLog.some((entry) => (
        scenario.expectedEncoding === 'dds'
        && entry.encoding === 'png'
      ))
    ),
  };
}

function networkChecks(scenario, diagnostics, serverErrors) {
  const network = summarizeBaseMapNetwork(diagnostics);
  const rendererInstances = RF_W033_BROWSER_RENDERER_INSTANCE_COUNT;
  const expectedDdsFetchCount = scenario.failDds
    ? scenario.layerCount * rendererInstances
    : scenario.expectedEncoding === 'dds'
      ? scenario.layerCount * rendererInstances
      : 0;
  const expectedPngFetchCount = scenario.expectedEncoding === 'png'
    ? scenario.layerCount * rendererInstances
    : 0;
  const expectedPngImageCount = scenario.layerCount;
  const ddsStatusExact = expectedDdsFetchCount === 0
    ? network.ddsFetch.length === 0
    : (
        network.ddsFetch.length === expectedDdsFetchCount
        && network.ddsFetch.every((entry) => (
          entry.status === scenario.expectedDdsFetchStatus
        ))
      );
  const pngFetchExact = network.pngFetch.length === expectedPngFetchCount
    && network.pngFetch.every((entry) => (
      entry.status === 200 && entry.contentType === 'image/png'
    ));
  const pngImageExact = network.pngImage.length === expectedPngImageCount
    && network.pngImage.every((entry) => (
      entry.status === 200 && entry.contentType === 'image/png'
    ));
  const directFailClosed = scenario.expectedEncoding !== 'dds'
    ? true
    : (
        network.pngFetch.length === 0
        && network.ddsOther.length === 0
      );
  const failedResponsesExact = scenario.failDds
    ? (
        diagnostics.failedResponses.length
          === scenario.layerCount * rendererInstances
        && diagnostics.failedResponses.every((entry) => (
          entry.status === 503
          && /^\/api\/client-map\/assets\/base\d{3}\.dds$/.test(entry.pathname)
        ))
      )
    : diagnostics.failedResponses.length === 0;
  const consoleErrorsExpected = scenario.failDds
    ? (
        diagnostics.consoleErrors.length
          === scenario.layerCount * rendererInstances
        && diagnostics.consoleErrors.every((message) => (
          /503|Service Unavailable|base\d{3}\.dds/i.test(message)
        ))
      )
    : diagnostics.consoleErrors.length === 0;
  return {
    network,
    failedResponsesExact,
    checks: {
      rendererDdsFetchExact: ddsStatusExact,
      rendererPngFetchExact: pngFetchExact,
      twoDMapPngImageExact: pngImageExact,
      rendererImageDecoderIsolation: directFailClosed,
      failedResponsesExact,
      pageErrorsZero: diagnostics.pageErrors.length === 0,
      requestFailuresZero: diagnostics.requestFailures.length === 0,
      consoleErrorsAsExpected: consoleErrorsExpected,
      serverErrorsZero: serverErrors.length === 0,
    },
  };
}

function buildScenarioChecks({
  scenario,
  state,
  diagnostics,
  networkResult,
  serverErrors,
  screenshotCapture,
}) {
  const baseChecks = baseMapChecks(scenario, state);
  const positionTolerance = 0.51;
  const movement = state.movement ?? {};
  const camera = state.camera ?? {};
  const fixturePositionExact = (
    Math.abs(Number(movement.x) - scenario.position.x) <= positionTolerance
    && Math.abs(Number(movement.y) - scenario.position.y) <= positionTolerance
    && Math.abs(Number(camera.target?.[0]) - scenario.position.x)
      <= positionTolerance
    && Math.abs(Number(camera.target?.[2]) - scenario.position.y)
      <= positionTolerance
  );
  const expectedRenderAssetUrls = new Set(
    scenario.sourceZoneIds.map((zoneId) => (
      `/api/client-map/assets/base${zoneId}.${scenario.expectedEncoding}`
    )),
  );
  const rendererFetchCalls = state.glCapability?.baseMapFetchCalls ?? {};
  const perLayerRendererFetchExact = (
    Object.keys(rendererFetchCalls).length === scenario.layerCount
    && [...expectedRenderAssetUrls].every((url) => (
      rendererFetchCalls[url] === RF_W033_BROWSER_RENDERER_INSTANCE_COUNT
    ))
  );
  return {
    worldEntered: (
      state.worldName === scenario.zoneName
      && state.loadingHidden === true
      && state.errorHidden === true
      && state.errorText === ''
    ),
    fixturePositionExact,
    sceneReady: (
      state.scheduler?.modelDecode?.active === 0
      && state.scheduler?.modelDecode?.queued === 0
      && state.scheduler?.gpuUpload?.queueLength === 0
      && state.scheduler?.gpuUpload?.queued === 0
      && state.scheduler?.streaming?.pendingPatchCount === 0
      && state.scheduler?.streaming?.queuedPatchCount === 0
      && Boolean(state.scheduler?.terrainDraw?.drawn > 0)
      && Boolean(state.render?.real > 0)
    ),
    frozenFrame: (
      state.raf?.mode === 'frozen'
      && state.raf?.fixedTimestamp === RF_W033_FIXED_RAF_TIMESTAMP
      && state.raf?.rampFrames >= RF_W033_RAMP_FRAMES
      && state.raf?.frozenFrames >= 8
    ),
    screenshotValid: (
      screenshotCapture.screenshot.width === RF_W033_VIEWPORT.width
      && screenshotCapture.screenshot.height === RF_W033_VIEWPORT.height
      && screenshotCapture.screenshot.bytes
        >= RF_W033_MINIMUM_SCREENSHOT_BYTES
      && screenshotCapture.sampledColorCount > 1
    ),
    withinRunPixelStable: (
      screenshotCapture.withinRunDiff.dimensionsEqual
      && screenshotCapture.withinRunDiff.changedPixels === 0
    ),
    viewportExact: (
      state.viewport.innerWidth === RF_W033_VIEWPORT.width
      && state.viewport.innerHeight === RF_W033_VIEWPORT.height
    ),
    twoRendererContextsExact: (
      state.glCapability?.webgl2ContextCalls
        === RF_W033_BROWSER_RENDERER_INSTANCE_COUNT
    ),
    perLayerRendererFetchExact,
    ...baseChecks,
    ...networkResult.checks,
  };
}

async function runScenario(browser, runtime, scenario, index) {
  const {
    app,
    baseUrl,
    serverErrors,
    runId,
  } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createIdentity(
    app,
    baseUrl,
    scenario,
    index,
    runId,
  );
  const context = await browser.newContext({
    viewport: {
      width: RF_W033_VIEWPORT.width,
      height: RF_W033_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W033_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  try {
    await attachDeterministicContext(
      context,
      identity.token,
      scenario.forceNoS3tc,
    );
    const page = await context.newPage();
    const diagnostics = attachPageDiagnostics(page);
    if (scenario.failDds) {
      await page.route('**/api/client-map/assets/base*.dds', (route) => (
        route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'RF_W033_INJECTED_DDS_503',
              message: 'RF-W033 intentional DDS fail-closed probe',
            },
          }),
        })
      ));
    }
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const card = page.locator('#characterList .character-card').filter({
      hasText: identity.character.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    const lobbyStage = await waitForLobbyStage(page, {
      actorId: identity.character.id,
      worldId: scenario.zoneId,
    });
    await card.locator('.enter-button').click();
    await waitForWorldReady(page, scenario);
    await freezeAndSettle(page);
    await page.waitForTimeout(1_500);
    const screenshotCapture = await captureCanvasScreenshot(page);
    const screenshot = {
      path: scenario.screenshot,
      width: RF_W033_VIEWPORT.width,
      height: RF_W033_VIEWPORT.height,
      bytes: screenshotCapture.buffer.length,
      sha256: sha256(screenshotCapture.buffer),
      sampledColorCount: screenshotCapture.sampledColorCount,
    };
    const state = await readPageState(page);
    const compactDiagnostics = serializeDiagnostics(diagnostics);
    const networkResult = networkChecks(
      scenario,
      compactDiagnostics,
      serverErrors.slice(serverErrorStart),
    );
    const checks = buildScenarioChecks({
      scenario,
      state,
      diagnostics: compactDiagnostics,
      networkResult,
      serverErrors: serverErrors.slice(serverErrorStart),
      screenshotCapture: {
        screenshot,
        sampledColorCount: screenshotCapture.sampledColorCount,
        withinRunDiff: screenshotCapture.withinRunDiff,
      },
    });
    const failedChecks = Object.entries(checks)
      .filter(([, value]) => value !== true)
      .map(([key]) => key);
    if (failedChecks.length > 0) {
      throw new Error(
        `Scenario ${scenario.id} checks 失败：${failedChecks.join(', ')}；`
        + `baseMap=${JSON.stringify(state.baseMap)}；`
        + `network=${JSON.stringify(networkResult.network)}；`
        + `glCapability=${JSON.stringify(state.glCapability)}；`
        + `diagnostics=${JSON.stringify(compactDiagnostics)}；`
        + `serverErrors=${JSON.stringify(serverErrors.slice(serverErrorStart))}`,
      );
    }
    return {
      buffer: screenshotCapture.buffer,
      record: {
        id: scenario.id,
        zoneId: scenario.zoneId,
        zoneName: scenario.zoneName,
        layerCount: scenario.layerCount,
        expectedEncoding: scenario.expectedEncoding,
        expectedPolicyReason: scenario.expectedPolicyReason,
        forceNoS3tc: scenario.forceNoS3tc,
        failDds: scenario.failDds,
        fixture: {
          ...identity.fixture,
          position: { ...scenario.position },
        },
        lobbyStage,
        baseMap: state.baseMap,
        network: networkResult.network,
        diagnostics: compactDiagnostics,
        serverErrors: serverErrors.slice(serverErrorStart),
        render: state.render,
        scheduler: state.scheduler,
        camera: compactCamera(state.camera),
        movement: compactMovement(state.movement),
        raf: state.raf,
        glCapability: state.glCapability,
        viewport: state.viewport,
        canvas: state.canvas,
        zoneMapTitle: state.zoneMapTitle,
        overlayState: screenshotCapture.overlayState,
        withinRunPixelDiff: screenshotCapture.withinRunDiff,
        screenshot,
        checks,
      },
    };
  } finally {
    await context.close().catch(() => {});
  }
}

function buildCodecComparisons(records, screenshotBuffers) {
  const index = new Map(records.map((record) => [record.id, record]));
  const compare = (leftId, rightId) => {
    const left = index.get(leftId);
    const right = index.get(rightId);
    assert.ok(left && right, `比较场景缺失：${leftId}/${rightId}`);
    return {
      leftScenario: leftId,
      rightScenario: rightId,
      leftScreenshot: left.screenshot.path,
      rightScreenshot: right.screenshot.path,
      ...comparePng(
        screenshotBuffers.get(leftId),
        screenshotBuffers.get(rightId),
      ),
    };
  };
  return [
    compare('499-dds', '499-png-forced'),
    compare('410-dds', '410-png-forced'),
    compare('499-dds', '499-dds-fail-closed'),
    compare('410-dds', '410-dds-fail-closed'),
  ];
}

function buildReport({
  records,
  screenshotBuffers,
  runtimeSnapshot,
}) {
  const comparisons = buildCodecComparisons(records, screenshotBuffers);
  const allChecksPassed = records.every((record) => (
    Object.values(record.checks).every((value) => value === true)
  ));
  const summary = {
    scenarios: records.length,
    screenshots: records.length,
    allChecksPassed,
    ddsSuccessScenarios: records.filter((record) => (
      record.expectedEncoding === 'dds' && !record.failDds
    )).length,
    pngForcedScenarios: records.filter((record) => (
      record.expectedEncoding === 'png'
    )).length,
    ddsFailClosedScenarios: records.filter((record) => record.failDds).length,
    ddsVsPngChangedPixels: Object.fromEntries(
      comparisons.slice(0, 2).map((entry) => [
        entry.leftScenario.split('-')[0],
        entry.changedPixels,
      ]),
    ),
    allTwoDMapPngRequestsPreserved: records.every((record) => (
      record.network.pngImage.length === record.layerCount
      && record.network.pngImage.every((entry) => (
        entry.encoding === 'png'
        && entry.status === 200
        && entry.contentType === 'image/png'
      ))
      && record.network.ddsOther.length === 0
    )),
    rendererInstancesPerScenario:
      RF_W033_BROWSER_RENDERER_INSTANCE_COUNT,
    lobbyStageAndWorldRendererPreloadCount: records.every((record) => (
      record.lobbyStage?.ready === true
      && record.glCapability?.webgl2ContextCalls
        === RF_W033_BROWSER_RENDERER_INSTANCE_COUNT
    )),
  };
  return {
    schema: RF_W033_BROWSER_SCHEMA,
    generatedAt: RF_W033_GENERATED_AT,
    workItem: RF_W033_WORK_ITEM,
    issue: RF_W033_ISSUE,
    status: allChecksPassed
      ? 'map-texture-authority-runtime-verified'
      : 'failed',
    preMappedRelease: RF_W033_PRE_MAPPING,
    viewport: RF_W033_VIEWPORT,
    browser: {
      executablePath: RF_W033_CHROME_PATH,
      headless: true,
      backend: 'webkit2+s3tc+swiftshader',
      flags: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    },
    runtime: runtimeSnapshot,
    summary,
    codecComparisons: comparisons,
    scenarios: records,
    residuals: [
      {
        id: 'RF-W033-R01',
        status: 'open',
        note: 'DDS/DXT1 与 PNG/RGBA8 的 Web/SwiftShader 可见差异不等同原版客户端同机位像素等价。',
      },
      {
        id: 'RF-W033-R02',
        status: 'open',
        note: '499 canonical 11 层仍是 Web combined-parent 组合政策；本轮不宣称原版父组关系证明。',
      },
      {
        id: 'RF-W033-R03',
        status: 'bounded',
        note: '浏览器证据固定为 Chromium + SwiftShader；真实独显、移动端及部署环境矩阵未覆盖。',
      },
      {
        id: 'RF-W033-R04',
        status: 'bounded',
        note: 'Web 运行态以固定 TextureCompression=true 与设备能力门控切换；未新增图形设置 UI。',
      },
    ],
  };
}

function buildMarkdown(report, fileRecords) {
  const lines = [
    '# RF-W033 地图纹理权威与 DDS/PNG 运行态切换浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\``,
    `- 状态：\`${report.status}\``,
    `- 日期：\`${report.generatedAt}\``,
    `- 预映射建议：\`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- 浏览器：\`${report.browser.executablePath}\`；视口：\`${report.viewport.width}×${report.viewport.height}\``,
    '',
    '## 原版定位、实现要求与验收',
    '',
    '- 原版 `DAT_00806a19 = TextureCompression && DAT_00818938`：`gayax.ini` 默认 `TextureCompression=TRUE`，运行态探测 DXT1 后启用 DDS 分支。',
    '- `FUN_0057fd30` 在 DDS/PNG loader 间二选一；DDS 读取失败返回空对象，不调用 PNG loader 降级。',
    '- `UseResource` 独立控制磁盘/GRS 资源根，不决定编码；Web 运行态统一映射本地 HTTP 归档。',
    '- Web 运行态仅在 TextureCompression、S3TC 与 compressedTexImage3D 同时可用时选择 DDS；能力门控失败才在请求前选择 PNG。',
    '- DDS 运行态 fetch/解析/上传失败必须 fail-closed，保留明确 blocker 并禁止 PNG 回退。',
    '- 2D Zone 主地图继续只消费 PNG asset URL；3D terrain base-map 走本权威路径。',
    '- 大厅角色 3D 舞台与游戏世界各创建一个 WebGL2 renderer，两者均各自完成一轮 base-map 预载；网络验收按 2 个 renderer × 每层 1 次请求核算。',
    '- 499 canonical 11 层继续标注为 Web combined-parent 组合政策，不宣称原版父组证明；W016 历史字段保留。',
    '',
    '## 实测矩阵',
    '',
    '| 场景 | Zone | 预期/实际编码 | 层数 | 策略原因 | DDS fetch | PNG fetch | 2D PNG Image | 纹理就绪 | 格式/ mip | 结果 |',
    '| --- | ---: | --- | ---: | --- | ---: | ---: | ---: | --- | --- | --- |',
  ];
  for (const record of report.scenarios) {
    const passed = Object.values(record.checks).every((value) => value === true);
    lines.push(
      `| \`${record.id}\` | ${record.zoneId} | ${record.expectedEncoding}`
      + ` | ${record.layerCount} | \`${record.expectedPolicyReason}\``
      + ` | ${record.network.ddsFetch.length}`
      + ` | ${record.network.pngFetch.length}`
      + ` | ${record.network.pngImage.length}`
      + ` | ${record.baseMap?.textureReady}`
      + ` | ${record.baseMap?.textureFormat ?? 'null'}/${record.baseMap?.mipMapCount}`
      + ` | ${passed ? 'PASS' : 'FAIL'} |`,
    );
  }
  lines.push(...[
    '',
    '## DDS 与 PNG 画面差异',
    '',
    '| A | B | 变化像素 | 强变化 | 平均通道差 | 最大通道差 |',
    '| --- | --- | ---: | ---: | ---: | ---: |',
  ]);
  for (const comparison of report.codecComparisons) {
    lines.push(
      `| \`${comparison.leftScenario}\` | \`${comparison.rightScenario}\``
      + ` | ${comparison.changedPixels}`
      + ` | ${comparison.stronglyChangedPixels}`
      + ` | ${comparison.meanAbsoluteChannelDelta}`
      + ` | ${comparison.maxChannelDelta} |`,
    );
  }
  lines.push(...[
    '',
    '## 断言与诊断',
    '',
    `- 场景 / 截图：\`${report.summary.scenarios}/${report.summary.screenshots}\``,
    `- DDS 成功 / PNG 强制 / DDS fail-closed：\`${report.summary.ddsSuccessScenarios}/${report.summary.pngForcedScenarios}/${report.summary.ddsFailClosedScenarios}\``,
    `- 大厅舞台与游戏 renderer 双实例预载：\`${report.summary.lobbyStageAndWorldRendererPreloadCount}\``,
    `- 2D 主地图 PNG 请求链保持：\`${report.summary.allTwoDMapPngRequestsPreserved}\``,
    '- S3TC 成功场景：大厅舞台与游戏 renderer 各请求一轮 `.dds`（精确 2×层数），无 renderer PNG fetch；2D UI 的 PNG Image 请求与 3D renderer 隔离。',
    '- PNG 强制场景：通过浏览器能力探针屏蔽 S3TC，两轮预载均在请求前选择 PNG，DDS fetch 为 0。',
    '- DDS 失败场景：注入 503 后两轮预载均 fail-closed，游戏 renderer 记录失败层与 blocker，`textureReady=false` 且无 PNG fetch 回退；世界仍可进入并显示地形回退。',
    '- 所有场景在固定 rAF 帧连续截图同发；非纯色、1440×900，且同场景两次像素差为 0。',
    '',
    '## 产物',
    '',
  ]);
  for (const record of report.scenarios) {
    lines.push(
      `- \`${record.screenshot.path}\` · ${record.screenshot.bytes} B · `
      + `${record.screenshot.width}×${record.screenshot.height} · `
      + `\`${record.screenshot.sha256}\``,
    );
  }
  lines.push(
    `- \`${REPORT_JSON}\` · ${fileRecords.get(REPORT_JSON).bytes} B · \`${fileRecords.get(REPORT_JSON).sha256}\``,
    `- \`${DIAGNOSTICS_JSON}\` · ${fileRecords.get(DIAGNOSTICS_JSON).bytes} B · \`${fileRecords.get(DIAGNOSTICS_JSON).sha256}\``,
    `- \`${MANIFEST_JSON}\` · exact-set 总文件 ${report.scenarios.length + 4}`,
    '',
    '## 残余与边界',
    '',
  );
  for (const residual of report.residuals) {
    lines.push(`- \`${residual.id}\`（${residual.status}）：${residual.note}`);
  }
  lines.push(...[
    '- 本轮只修改 `src/client-map.js` 与 `public/world-renderer.js`，新增 RF-W033 专项测试、浏览器 QA、独立 verifier、ignored exact-set 产物与唯一 Obsidian 报告。',
    '- 未修改 2D zone-map PNG 路径、W031/W032 文件、原资产、共享索引、版本或 Git/GitHub；未联网、SSH、启动服务进程或虚拟机。',
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w033-map-texture-browser.mjs',
    'node scripts/qa-rf-w033-map-texture-browser.mjs --write',
    'node scripts/qa-rf-w033-map-texture-browser.mjs --verify',
    '```',
    '',
  ]);
  return lines.join('\n');
}

export function buildRfW033ArtifactNames() {
  return [
    REPORT_JSON,
    REPORT_MARKDOWN,
    DIAGNOSTICS_JSON,
    MANIFEST_JSON,
    ...RF_W033_SCENARIOS.map((scenario) => scenario.screenshot),
  ].sort();
}

function assertOutputDirectoryWritable(directory) {
  if (!fs.existsSync(directory)) return;
  const allowed = new Set(buildRfW033ArtifactNames());
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!allowed.has(entry.name)) {
      throw new Error(`输出目录存在 exact-set 之外条目：${entry.name}`);
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`输出目录含非普通条目：${entry.name}`);
    }
  }
}

export function verifyRfW033BrowserArtifacts(
  directory = defaultOutputDirectory,
) {
  const mismatches = [];
  const expected = buildRfW033ArtifactNames();
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    return [{ path: directory, reason: 'output-directory-missing' }];
  }
  const actual = fs.readdirSync(directory, { withFileTypes: true });
  const actualNames = actual.map((entry) => entry.name).sort();
  if (stableJson(actualNames) !== stableJson(expected)) {
    mismatches.push({
      path: directory,
      reason: 'exact-set-mismatch',
      expected,
      actual: actualNames,
    });
    return mismatches;
  }
  for (const entry of actual) {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      mismatches.push({
        path: entry.name,
        reason: 'non-regular-file',
      });
    }
  }
  const manifestPath = path.join(directory, MANIFEST_JSON);
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    mismatches.push({
      path: MANIFEST_JSON,
      reason: 'manifest-json-invalid',
      detail: error.message,
    });
    return mismatches;
  }
  if (manifest.schema !== RF_W033_BROWSER_MANIFEST_SCHEMA) {
    mismatches.push({
      path: MANIFEST_JSON,
      reason: 'manifest-schema-mismatch',
      actual: manifest.schema,
    });
  }
  if (stableJson(manifest.exactFileSet) !== stableJson(expected)) {
    mismatches.push({
      path: MANIFEST_JSON,
      reason: 'manifest-exact-set-mismatch',
    });
  }
  const filesWithoutManifest = expected.filter((name) => name !== MANIFEST_JSON);
  return mergeArtifactReadback(
    mismatches,
    filesWithoutManifest,
    directory,
    manifest,
  );
}

function mergeArtifactReadback(
  mismatches,
  filesWithoutManifest,
  directory,
  manifest,
) {
  const manifestFiles = Array.isArray(manifest.files) ? manifest.files : [];
  if (manifestFiles.length !== filesWithoutManifest.length) {
    mismatches.push({
      path: MANIFEST_JSON,
      reason: 'manifest-file-count-mismatch',
      expected: filesWithoutManifest.length,
      actual: manifestFiles.length,
    });
  }
  const byPath = new Map(manifestFiles.map((entry) => [entry.path, entry]));
  for (const name of filesWithoutManifest) {
    const fullPath = path.join(directory, name);
    const buffer = fs.readFileSync(fullPath);
    const expectedRecord = fileRecord(name, buffer);
    const actualRecord = byPath.get(name);
    if (!actualRecord) {
      mismatches.push({
        path: name,
        reason: 'manifest-entry-missing',
      });
      continue;
    }
    if (
      actualRecord.bytes !== expectedRecord.bytes
      || actualRecord.lines !== expectedRecord.lines
      || actualRecord.sha256 !== expectedRecord.sha256
    ) {
      mismatches.push({
        path: name,
        reason: 'manifest-entry-mismatch',
        expected: expectedRecord,
        actual: actualRecord,
      });
    }
    if (name.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (
        !dimensions
        || dimensions.width !== RF_W033_VIEWPORT.width
        || dimensions.height !== RF_W033_VIEWPORT.height
        || buffer.length < RF_W033_MINIMUM_SCREENSHOT_BYTES
      ) {
        mismatches.push({
          path: name,
          reason: 'screenshot-invalid',
          dimensions,
          bytes: buffer.length,
        });
      }
    }
  }
  try {
    const report = JSON.parse(
      fs.readFileSync(path.join(directory, REPORT_JSON), 'utf8'),
    );
    if (
      report.schema !== RF_W033_BROWSER_SCHEMA
      || report.workItem !== RF_W033_WORK_ITEM
      || report.issue !== RF_W033_ISSUE
      || report.summary?.scenarios !== RF_W033_SCENARIOS.length
      || report.summary?.screenshots !== RF_W033_SCENARIOS.length
      || report.summary?.allChecksPassed !== true
      || report.scenarios?.length !== RF_W033_SCENARIOS.length
    ) {
      mismatches.push({
        path: REPORT_JSON,
        reason: 'report-contract-mismatch',
      });
    }
    for (const scenario of RF_W033_SCENARIOS) {
      const record = report.scenarios?.find((entry) => entry.id === scenario.id);
      if (
        !record
        || record.screenshot?.path !== scenario.screenshot
        || Object.values(record.checks ?? {}).some((value) => value !== true)
        || record.screenshot?.sha256 !== sha256(
          fs.readFileSync(path.join(directory, scenario.screenshot)),
        )
      ) {
        mismatches.push({
          path: scenario.screenshot,
          reason: 'scenario-report-readback-mismatch',
        });
      }
    }
  } catch (error) {
    mismatches.push({
      path: REPORT_JSON,
      reason: 'report-readback-failed',
      detail: error.message,
    });
  }
  return mismatches;
}

async function runBrowserEvidence() {
  assertOutputDirectoryWritable(defaultOutputDirectory);
  const runtime = await createRuntime();
  const browser = await chromium.launch({
    executablePath: RF_W033_CHROME_PATH,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const records = [];
  const screenshotBuffers = new Map();
  const runtimeSnapshot = {
    server: 'isolated-in-memory-database',
    baseUrlOrigin: '127.0.0.1',
    runId: runtime.runId,
  };
  try {
    process.stdout.write(
      `[rf-w033] writing ${RF_W033_SCENARIOS.length} browser scenarios\n`,
    );
    for (let index = 0; index < RF_W033_SCENARIOS.length; index += 1) {
      const scenario = RF_W033_SCENARIOS[index];
      process.stdout.write(
        `[rf-w033] running ${index + 1}/${RF_W033_SCENARIOS.length} `
        + `${scenario.id} zone=${scenario.zoneId} `
        + `encoding=${scenario.expectedEncoding} `
        + `failDds=${scenario.failDds}\n`,
      );
      const result = await runScenario(browser, runtime, scenario, index);
      records.push(result.record);
      screenshotBuffers.set(scenario.id, result.buffer);
      process.stdout.write(
        `[rf-w033] captured ${scenario.id} `
        + `${result.record.screenshot.sha256}\n`,
      );
    }
    assert.deepEqual(
      runtime.serverErrors,
      [],
      `server logger errors: ${runtime.serverErrors.join('; ')}`,
    );
    const report = buildReport({
      records,
      screenshotBuffers,
      runtimeSnapshot,
    });
    if (!report.summary.allChecksPassed) {
      throw new Error('RF-W033 browser report checks are not all passed');
    }
    const diagnosticsDocument = {
      schema: `${RF_W033_BROWSER_SCHEMA}-diagnostics`,
      generatedAt: RF_W033_GENERATED_AT,
      workItem: RF_W033_WORK_ITEM,
      issue: RF_W033_ISSUE,
      scenarios: records.map((record) => ({
        id: record.id,
        zoneId: record.zoneId,
        network: record.network,
        diagnostics: record.diagnostics,
        serverErrors: record.serverErrors,
        glCapability: record.glCapability,
      })),
    };
    const diagnosticsJson = `${JSON.stringify(diagnosticsDocument, null, 2)}\n`;
    const reportJson = `${JSON.stringify(report, null, 2)}\n`;
    const reportMarkdown = buildMarkdown(
      report,
      new Map([
        [REPORT_JSON, fileRecord(
          REPORT_JSON,
          Buffer.from(reportJson),
        )],
        [DIAGNOSTICS_JSON, fileRecord(
          DIAGNOSTICS_JSON,
          Buffer.from(diagnosticsJson),
        )],
      ]),
    );
    assertOutputDirectoryWritable(defaultOutputDirectory);
    fs.mkdirSync(defaultOutputDirectory, { recursive: true });
    for (const scenario of RF_W033_SCENARIOS) {
      fs.writeFileSync(
        path.join(defaultOutputDirectory, scenario.screenshot),
        screenshotBuffers.get(scenario.id),
      );
    }
    fs.writeFileSync(
      path.join(defaultOutputDirectory, REPORT_JSON),
      reportJson,
    );
    fs.writeFileSync(
      path.join(defaultOutputDirectory, REPORT_MARKDOWN),
      reportMarkdown,
    );
    fs.writeFileSync(
      path.join(defaultOutputDirectory, DIAGNOSTICS_JSON),
      diagnosticsJson,
    );
    const files = buildRfW033ArtifactNames()
      .filter((name) => name !== MANIFEST_JSON)
      .map((name) => fileRecord(
        name,
        fs.readFileSync(path.join(defaultOutputDirectory, name)),
      ));
    const manifest = {
      schema: RF_W033_BROWSER_MANIFEST_SCHEMA,
      generatedAt: RF_W033_GENERATED_AT,
      workItem: RF_W033_WORK_ITEM,
      issue: RF_W033_ISSUE,
      status: report.status,
      preMappedRelease: RF_W033_PRE_MAPPING,
      exactFileSet: buildRfW033ArtifactNames(),
      expectedArtifactCount: buildRfW033ArtifactNames().length,
      files,
      summary: report.summary,
      artifactContract: {
        reportJson: '报告与逐场景请求链、检查、截图身份',
        diagnosticsJson: '浏览器网络/console/pageerror 与服务端错误归因',
        screenshots: '1440×900 固定 rAF 帧，隐藏 HUD 后画布截图',
        manifestIsSelfExcluded: true,
      },
      repro: [
        'node --check scripts/qa-rf-w033-map-texture-browser.mjs',
        'node scripts/qa-rf-w033-map-texture-browser.mjs --write',
        'node scripts/qa-rf-w033-map-texture-browser.mjs --verify',
      ],
    };
    const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
    fs.writeFileSync(
      path.join(defaultOutputDirectory, MANIFEST_JSON),
      manifestJson,
    );
    const mismatches = verifyRfW033BrowserArtifacts(defaultOutputDirectory);
    if (mismatches.length > 0) {
      throw new Error(
        `写入后回读失败：${JSON.stringify(mismatches, null, 2)}`,
      );
    }
    process.stdout.write(
      [
        '[rf-w033] written',
        `scenarios=${report.summary.scenarios}`,
        `screenshots=${report.summary.screenshots}`,
        `allChecksPassed=${report.summary.allChecksPassed}`,
        `ddsVsPng499=${report.summary.ddsVsPngChangedPixels['499']}`,
        `ddsVsPng410=${report.summary.ddsVsPngChangedPixels['410']}`,
        `report.sha256=${sha256(Buffer.from(reportJson))}`,
        `diagnostics.sha256=${sha256(Buffer.from(diagnosticsJson))}`,
        `manifest.sha256=${sha256(Buffer.from(manifestJson))}`,
        ...records.map((record) => (
          `${record.screenshot.path} ${record.screenshot.sha256}`
        )),
        '',
      ].join('\n'),
    );
  } finally {
    await browser.close().catch(() => {});
    await runtime.app.close().catch(() => {});
  }
}

function parseArgs(argv) {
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
    '用法：node scripts/qa-rf-w033-map-texture-browser.mjs [--write|--verify|--help]',
    '',
    '  --write   真实 headless Chromium 跑 499/410 × DDS/PNG/fail-closed 并写 10 文件 exact-set',
    '  --verify  只读核对 exact-set、manifest、报告、截图尺寸与 SHA-256',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

function printReadbackSummary(report, mismatches) {
  const manifestBuffer = fs.readFileSync(
    path.join(defaultOutputDirectory, MANIFEST_JSON),
  );
  process.stdout.write(
    [
      '[qa-rf-w033-map-texture-browser] readback-match',
      `scenarios=${report.summary.scenarios}`,
      `screenshots=${report.summary.screenshots}`,
      `allChecksPassed=${report.summary.allChecksPassed}`,
      `ddsSuccessScenarios=${report.summary.ddsSuccessScenarios}`,
      `pngForcedScenarios=${report.summary.pngForcedScenarios}`,
      `ddsFailClosedScenarios=${report.summary.ddsFailClosedScenarios}`,
      `mismatches=${mismatches.length}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
      ...report.scenarios.map((record) => (
        `${record.screenshot.path} ${record.screenshot.sha256}`
      )),
      '',
    ].join('\n'),
  );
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
  if (options.mode === 'help') {
    process.stdout.write(helpText());
    return;
  }
  if (options.mode === 'write') {
    await runBrowserEvidence();
    return;
  }
  const mismatches = verifyRfW033BrowserArtifacts(defaultOutputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const report = JSON.parse(
    fs.readFileSync(
      path.join(defaultOutputDirectory, REPORT_JSON),
      'utf8',
    ),
  );
  printReadbackSummary(report, mismatches);
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W033 地图纹理浏览器验收失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
