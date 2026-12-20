#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import { PNG } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js';

import {
  RF_W072_CAMERA_TOLERANCE,
  RF_W072_CHROME_PATH,
  RF_W072_FIXED_RAF_MS,
  RF_W072_FIXED_WALL_MS,
  RF_W072_GENERATED_AT,
  RF_W072_MATRIX_TOLERANCE,
  RF_W072_MIN_SCREENSHOT_BYTES,
  RF_W072_MIN_TARGET_PIXELS,
  RF_W072_OUTPUT_RELATIVE_PATH,
  RF_W072_RAMP_FRAMES,
  RF_W072_SCHEMA,
  RF_W072_VIEWPORT,
  analyzeTargetGeometry,
  buildCameraInputPlan,
  buildRfW072Manifest,
  buildRfW072ProbePlan,
  buildRfW072Report,
  buildTargetDiffMask,
  compareRgbaPixels,
  countTargetMaskNearScreenPoint,
  matchCapturedTargetDraws,
  normalizeAngle,
  projectPointMat4,
  renderRfW072Markdown,
  sampleTargetPixelRays,
  sha256,
  validateRfW072Report,
} from '../src/rf-w072-building-penetration-browser-qa.js';
import { buildCharacterModelRenderData } from '../public/world-renderer.js';
import { getEnvironmentMeshPackage } from '../src/environment-assets.js';
import { createApplication } from '../src/server.js';
import { getTerrain } from '../src/terrain.js';
import { getTerrainHeightSampler } from '../src/terrain-height.js';
import { WORLDS } from '../src/worlds.js';
import { importEnvironment } from './import-gayax-environment.js';

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultOutputDirectory = path.join(
  repoRoot,
  ...RF_W072_OUTPUT_RELATIVE_PATH.split('/'),
);
const defaultW070ReportPath = path.join(
  webRoot,
  'output',
  'forward-rf-w070-map-grounding-orientation',
  'report.json',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const EXPECTED_FRESH_ARCHIVE = Object.freeze({
  bytes: 61_957_096,
  sha256:
    'a0a872591a4a82356d3b47567c85e36eed8f51493db0c25ae6868cc72b65980b',
});
const EXPECTED_FRESH_MANIFEST = Object.freeze({
  bytes: 47_671,
  sha256:
    '5511f7834486ae14ba8378d4a3b3305f564d8a1e8b1f021ce5556f340e590f7b',
});
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const roundedValue = Math.round(number * factor) / factor;
  return Object.is(roundedValue, -0) ? 0 : roundedValue;
}

function roundNullable(value, digits = 4) {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
}

function roundPoint(point, digits = 6) {
  return Array.isArray(point)
    ? point.map((value) => roundNullable(value, digits))
    : null;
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

function sampledColorCount(data) {
  const colors = new Set();
  const pixelCount = data.length / 4;
  for (let pixel = 0; pixel < pixelCount; pixel += 97) {
    const offset = pixel * 4;
    colors.add(
      `${data[offset]},${data[offset + 1]},`
      + `${data[offset + 2]},${data[offset + 3]}`,
    );
    if (colors.size >= 4096) break;
  }
  return colors.size;
}

function createDiffPngBuffer(mask, width, height) {
  const png = new PNG({ width, height });
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const offset = pixel * 4;
    if (mask[pixel]) {
      png.data[offset] = 255;
      png.data[offset + 1] = 68;
      png.data[offset + 2] = 51;
      png.data[offset + 3] = 255;
    } else {
      png.data[offset] = 0;
      png.data[offset + 1] = 0;
      png.data[offset + 2] = 0;
      png.data[offset + 3] = 0;
    }
  }
  return PNG.sync.write(png);
}

function createDeterministicRandom() {
  let state = 0x072196;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

async function api(baseUrl, endpoint, { method = 'GET', token, body } = {}) {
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

async function createFixedIdentity(app, baseUrl, probe, index) {
  const suffix = `${index + 1}`.padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `rfw072p${suffix}`,
      displayName: `穿模复现${suffix}`,
      password: 'RFW072-qa-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `复现角色${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  const before = app.database.getCharacter(created.character.id);
  app.database.teleportCharacter(created.character.id, {
    worldId: probe.zoneId,
    x: probe.observer.x,
    y: probe.observer.y,
  });
  const after = app.database.getCharacter(created.character.id);
  assert.equal(after.worldId, probe.zoneId);
  assert.ok(Math.abs(after.x - probe.observer.x) < 0.01);
  assert.ok(Math.abs(after.y - probe.observer.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    fixture: {
      before: {
        worldId: before.worldId,
        x: roundNullable(before.x),
        y: roundNullable(before.y),
      },
      after: {
        worldId: after.worldId,
        x: roundNullable(after.x),
        y: roundNullable(after.y),
      },
    },
  };
}

async function attachDeterministicRaf(context, token) {
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
    window.__gayaxCaptureCamera = true;
    const nativeRaf = window.requestAnimationFrame.bind(window);
    const state = {
      mode: 'native',
      synthetic: null,
      fixedTimestamp: null,
      frames: 0,
      warmFrames: 0,
      rampFrames: 0,
      frozenFrames: 0,
      forceRenderPending: false,
      forcedRenderCount: 0,
    };
    window.__rfW072Raf = state;
    const step = 1000 / 60;
    window.requestAnimationFrame = (callback) => nativeRaf((nativeTimestamp) => {
      const loading = document.querySelector('#gameLoading');
      const view = document.querySelector('#gameView');
      if (state.mode === 'frozen' && state.forceRenderPending) {
        state.forceRenderPending = false;
        state.forcedRenderCount += 1;
        state.frozenFrames += 1;
        state.frames += 1;
        const fixedTimestamp = state.fixedTimestamp ?? 160000;
        let conversionCount = 0;
        const forcedTimestamp = {
          [Symbol.toPrimitive]() {
            conversionCount += 1;
            return conversionCount === 1 ? Number.NaN : fixedTimestamp;
          },
        };
        callback(forcedTimestamp);
        return;
      }
      if (
        state.mode === 'native'
        && loading?.hidden === true
        && view?.hidden === false
      ) {
        state.mode = 'warming';
        state.synthetic = 100000;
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
        if (next >= 160000 - 1e-6) {
          state.synthetic = 160000;
          state.fixedTimestamp = 160000;
          state.mode = 'frozen';
          timestamp = 160000;
        } else {
          state.synthetic = next;
          timestamp = next;
        }
      } else {
        timestamp = 160000;
        state.frozenFrames += 1;
      }
      state.frames += 1;
      callback(timestamp);
    });
  }, token);
}

async function attachWebGlCapture(context) {
  await context.addInitScript(() => {
    const contexts = [];
    const stateByContext = new WeakMap();
    let contextSequence = 0;
    let skipTargetEnabled = false;
    let skipTargetMatrix = null;
    let skipTargetTolerance = 0.002;
    let skippedTargetDrawCount = 0;

    function matrixNear(left, right, tolerance) {
      if (!left || !right || left.length !== 16 || right.length !== 16) {
        return false;
      }
      for (let index = 0; index < 16; index += 1) {
        if (Math.abs(Number(left[index]) - Number(right[index])) > tolerance) {
          return false;
        }
      }
      return true;
    }

    function getState(gl) {
      let state = stateByContext.get(gl);
      if (state) return state;
      contextSequence += 1;
      state = {
        contextId: contextSequence,
        canvasId: null,
        programSequence: 0,
        programIds: new Map(),
        programUniforms: new Map(),
        currentProgram: null,
        currentModelMatrix: null,
        currentViewProjection: null,
        cullFaceEnabled: false,
        depthTestEnabled: false,
        depthFunc: gl.LESS,
        depthMask: true,
        blendEnabled: false,
        stencilTestEnabled: false,
        frame: 0,
        draws: [],
        counters: {
          getUniformLocation: 0,
          uniformMatrix4fv: 0,
          enable: 0,
          disable: 0,
          depthFunc: 0,
          depthMask: 0,
          clear: 0,
          drawElements: 0,
          drawElementsWithModel: 0,
          drawElementsSkippedTarget: 0,
        },
      };
      stateByContext.set(gl, state);
      contexts.push({ gl, state });
      return state;
    }

    function programId(state, program) {
      if (!program) return null;
      if (!state.programIds.has(program)) {
        state.programSequence += 1;
        state.programIds.set(program, state.programSequence);
      }
      return state.programIds.get(program);
    }

    for (const ctorName of [
      'WebGLRenderingContext',
      'WebGL2RenderingContext',
    ]) {
      const ctor = globalThis[ctorName];
      const proto = ctor?.prototype;
      if (!proto || proto.__rfW072GlPatched) continue;
      Object.defineProperty(proto, '__rfW072GlPatched', {
        value: true,
        configurable: false,
      });
      const getUniformLocation = proto.getUniformLocation;
      proto.getUniformLocation = function patchedGetUniformLocation(
        program,
        name,
      ) {
        const location = getUniformLocation.call(this, program, name);
        getState(this).counters.getUniformLocation += 1;
        if (location) {
          const state = getState(this);
          if (!state.programUniforms.has(program)) {
            state.programUniforms.set(program, new Map());
          }
          state.programUniforms.get(program).set(location, String(name));
        }
        return location;
      };
      const useProgram = proto.useProgram;
      proto.useProgram = function patchedUseProgram(program) {
        const state = getState(this);
        state.currentProgram = program ?? null;
        state.currentModelMatrix = null;
        state.currentViewProjection = null;
        return useProgram.call(this, program);
      };
      const uniformMatrix4fv = proto.uniformMatrix4fv;
      proto.uniformMatrix4fv = function patchedUniformMatrix4fv(
        location,
        transpose,
        data,
        ...rest
      ) {
        const state = getState(this);
        state.counters.uniformMatrix4fv += 1;
        const name = state.currentProgram
          ? state.programUniforms.get(state.currentProgram)?.get(location)
          : null;
        if (
          name
          && (Array.isArray(data) || ArrayBuffer.isView(data))
        ) {
          const values = Array.from(data).slice(0, 16);
          if (name === 'uModel' && values.length === 16) {
            state.currentModelMatrix = values;
          } else if (
            /viewprojection/i.test(name)
            && values.length === 16
          ) {
            state.currentViewProjection = values;
          }
        }
        return uniformMatrix4fv.call(
          this,
          location,
          transpose,
          data,
          ...rest,
        );
      };
      const enable = proto.enable;
      proto.enable = function patchedEnable(capability) {
        const state = getState(this);
        state.counters.enable += 1;
        if (capability === this.CULL_FACE) state.cullFaceEnabled = true;
        if (capability === this.DEPTH_TEST) state.depthTestEnabled = true;
        if (capability === this.BLEND) state.blendEnabled = true;
        if (capability === this.STENCIL_TEST) state.stencilTestEnabled = true;
        return enable.call(this, capability);
      };
      const disable = proto.disable;
      proto.disable = function patchedDisable(capability) {
        const state = getState(this);
        state.counters.disable += 1;
        if (capability === this.CULL_FACE) state.cullFaceEnabled = false;
        if (capability === this.DEPTH_TEST) state.depthTestEnabled = false;
        if (capability === this.BLEND) state.blendEnabled = false;
        if (capability === this.STENCIL_TEST) state.stencilTestEnabled = false;
        return disable.call(this, capability);
      };
      const depthFunc = proto.depthFunc;
      proto.depthFunc = function patchedDepthFunc(func) {
        const state = getState(this);
        state.counters.depthFunc += 1;
        state.depthFunc = Number(func);
        return depthFunc.call(this, func);
      };
      const depthMask = proto.depthMask;
      proto.depthMask = function patchedDepthMask(flag) {
        const state = getState(this);
        state.counters.depthMask += 1;
        state.depthMask = Boolean(flag);
        return depthMask.call(this, flag);
      };
      const clear = proto.clear;
      proto.clear = function patchedClear(mask) {
        const state = getState(this);
        state.counters.clear += 1;
        state.frame += 1;
        if (state.draws.length > 80000) {
          state.draws.splice(0, state.draws.length - 40000);
        }
        return clear.call(this, mask);
      };
      const drawElements = proto.drawElements;
      proto.drawElements = function patchedDrawElements(
        mode,
        count,
        type,
        offset,
      ) {
        const state = getState(this);
        state.counters.drawElements += 1;
        if (
          skipTargetEnabled
          && matrixNear(
            state.currentModelMatrix,
            skipTargetMatrix,
            skipTargetTolerance,
          )
        ) {
          state.counters.drawElementsSkippedTarget += 1;
          skippedTargetDrawCount += 1;
          return;
        }
        if (state.currentModelMatrix) {
          state.counters.drawElementsWithModel += 1;
          state.draws.push({
            contextId: state.contextId,
            frame: state.frame,
            programId: programId(state, state.currentProgram),
            modelMatrix: [...state.currentModelMatrix],
            viewProjection: state.currentViewProjection
              ? [...state.currentViewProjection]
              : null,
            mode: Number(mode),
            count: Number(count),
            type: Number(type),
            offset: Number(offset) || 0,
            cullFaceEnabled: state.cullFaceEnabled,
            depthTestEnabled: state.depthTestEnabled,
            depthFunc: state.depthFunc,
            depthMask: state.depthMask,
            blendEnabled: state.blendEnabled,
            stencilTestEnabled: state.stencilTestEnabled,
          });
        }
        return drawElements.call(this, mode, count, type, offset);
      };
    }
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function patchedGetContext(
      type,
      ...args
    ) {
      const context = originalGetContext.call(this, type, ...args);
      if (
        context
        && (type === 'webgl' || type === 'webgl2')
      ) {
        const state = getState(context);
        state.canvasId = this.id || null;
        state.contextLost = Boolean(context.isContextLost?.());
      }
      return context;
    };

    window.__rfW072ConfigureTarget = ({
      expectedModelMatrix,
      tolerance = 0.002,
    }) => {
      skipTargetMatrix = Array.from(expectedModelMatrix ?? [], Number);
      skipTargetTolerance = Number(tolerance) || 0.002;
      skipTargetEnabled = false;
      skippedTargetDrawCount = 0;
    };
    window.__rfW072SetSkipTargetEnabled = (enabled) => {
      skipTargetEnabled = Boolean(enabled);
    };
    window.__rfW072ResetGlCapture = () => {
      for (const { state } of contexts) {
        state.frame = 0;
        state.draws = [];
      }
      skippedTargetDrawCount = 0;
      return contexts.length;
    };
    window.__rfW072ReadGlCapture = () => {
      const allDraws = contexts.flatMap(({ state }) => state.draws);
        const latestFrame = contexts.reduce(
        (maximum, { state }) => Math.max(maximum, state.frame),
        0,
      );
        const latestFrameDrawCount = allDraws.filter(
          (draw) => draw.frame === latestFrame,
        ).length;
        const snapshotFrame = latestFrameDrawCount > 0
          ? latestFrame
          : Math.max(0, latestFrame - 1);
      const frameDraws = allDraws
        .filter((draw) => draw.frame === snapshotFrame)
        .sort((left, right) => left.contextId - right.contextId);
      return {
        contextCount: contexts.length,
        latestFrame,
        snapshotFrame,
        storedDrawCount: allDraws.length,
        frameDrawCount: frameDraws.length,
        skippedTargetDrawCount,
        contexts: contexts.map(({ gl, state }) => ({
          contextId: state.contextId,
          canvasId: state.canvasId,
          contextLost: Boolean(gl.isContextLost?.()),
          frame: state.frame,
          drawCount: state.draws.length,
          counters: { ...state.counters },
        })),
        draws: frameDraws,
      };
    };
  });
}

function readWsPayload(event) {
  try {
    const raw = Buffer.isBuffer(event.payload)
      ? event.payload.toString('utf8')
      : String(event.payload ?? '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function attachPageDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    requestCategories: {
      total: 0,
      environmentMeshes: 0,
      environmentTextures: 0,
      terrainPatches: 0,
    },
  };
  const capture = {
    websocketCount: 0,
    sessionReadyCount: 0,
    worldSnapshotCount: 0,
    sessionWorldId: null,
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
    diagnostics.requestCategories.total += 1;
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith('/api/environment-assets/meshes/')) {
      diagnostics.requestCategories.environmentMeshes += 1;
    }
    if (pathname.startsWith('/api/environment-assets/textures/')) {
      diagnostics.requestCategories.environmentTextures += 1;
    }
    if (pathname.includes('/terrain')) {
      diagnostics.requestCategories.terrainPatches += 1;
    }
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.method()} ${new URL(request.url()).pathname} `
      + `${request.failure()?.errorText || 'request-failed'}`,
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        status: response.status(),
        pathname: new URL(response.url()).pathname,
      });
    }
  });
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/ws')) return;
    capture.websocketCount += 1;
    socket.on('framereceived', (event) => {
      const message = readWsPayload(event);
      if (!message || message.v !== 1) return;
      if (message.type === 'session.ready') {
        capture.sessionReadyCount += 1;
        capture.sessionWorldId = message.payload?.world?.id ?? null;
      } else if (message.type === 'world.snapshot') {
        capture.worldSnapshotCount += 1;
      }
    });
  });
  return { diagnostics, capture };
}

async function readCamera(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas) return null;
    if (canvas.__gayaxCameraState) return canvas.__gayaxCameraState;
    return JSON.parse(canvas.dataset.characterAssets || '{}').camera ?? null;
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
  }, { expected: desired, tolerance: RF_W072_CAMERA_TOLERANCE }, {
    timeout,
    polling: 50,
  });
}

async function applyFixedCamera(page, probe) {
  const current = await readCamera(page);
  assert.ok(current, `${probe.id} initial camera missing`);
  const plan = buildCameraInputPlan(
    current,
    probe.cameraRequest,
    RF_W072_VIEWPORT,
  );
  await page.mouse.move(plan.drag.startX, plan.drag.startY);
  await page.mouse.down({ button: plan.drag.button });
  await page.mouse.move(plan.drag.endX, plan.drag.endY, { steps: 1 });
  await page.mouse.up({ button: plan.drag.button });
  await page.waitForTimeout(150);
  const afterDrag = await readCamera(page);
  assert.ok(afterDrag, `${probe.id} camera unreadable after drag`);
  const yawError = Math.abs(
    normalizeAngle(afterDrag.yaw - plan.expected.yaw),
  );
  const pitchError = Math.abs(afterDrag.pitch - plan.expected.pitch);
  if (
    yawError > RF_W072_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W072_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `${probe.id} drag mismatch: yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    probe.cameraRequest,
    RF_W072_VIEWPORT,
  );
  await page.mouse.move(wheelPlan.wheel.x, wheelPlan.wheel.y);
  await page.mouse.wheel(0, wheelPlan.wheel.deltaY);
  await waitForCamera(page, wheelPlan.expected);
  return {
    initial: compactCamera(current),
    gesture: {
      drag: plan.drag,
      wheel: wheelPlan.wheel,
    },
  };
}

async function enterCharacter(page, baseUrl, identity, probe) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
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
    const errorText = !error?.hidden
      ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
      : '';
    if (errorText) throw new Error(`Zone ${zoneName}: ${errorText}`);
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && document.querySelector('#gameLoading')?.hidden === true
      && error?.hidden === true
    );
  }, { zoneName: WORLDS.get(probe.zoneId).name }, {
    timeout: 120_000,
    polling: 250,
  });
  await page.waitForTimeout(500);
}

async function waitForSceneReady(page, probe) {
  await page.waitForFunction(({ zoneName, assetId }) => {
    const error = document.querySelector('#gameError');
    if (error?.hidden === false) {
      throw new Error(
        `Zone ${zoneName}: `
        + `${document.querySelector('#gameErrorText')?.textContent?.trim()}`,
      );
    }
    const canvas = document.querySelector('#gameCanvas');
    let assets;
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const model = assets.environmentModels?.[assetId];
    const scheduler = assets.scheduler ?? {};
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && Number(assets.environment?.real) > 0
      && Number(assets.environment?.byAsset?.[assetId]) > 0
      && assets.environment?.loading === 0
      && Object.keys(assets.environment?.errors ?? {}).length === 0
      && assets.vegetation?.loading === 0
      && assets.scatter?.loading === 0
      && assets.render?.loading === 0
      && Number(assets.render?.fallback) === 0
      && assets.baseMap?.textureReady === true
      && assets.clientDetail?.texturesReady === true
      && model?.status === 'ready'
      && model?.hasGpu === true
      && (model?.error ?? null) === null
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
    zoneName: WORLDS.get(probe.zoneId).name,
    assetId: probe.assetId,
  }, {
    timeout: 120_000,
    polling: 250,
  });
}

async function freezeAndSettle(page) {
  await page.evaluate(() => window.__rfW072ResetGlCapture?.());
  await page.evaluate(({ fixedMs, rampFrames }) => {
    const state = window.__rfW072Raf;
    if (!state) throw new Error('rAF state missing');
    const step = 1000 / 60;
    state.synthetic = fixedMs - rampFrames * step;
    state.fixedTimestamp = fixedMs;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedMs: RF_W072_FIXED_RAF_MS,
    rampFrames: RF_W072_RAMP_FRAMES,
  });
  await page.waitForFunction(({ fixedMs }) => (
    window.__rfW072Raf?.mode === 'frozen'
    && window.__rfW072Raf?.fixedTimestamp === fixedMs
    && window.__rfW072Raf?.frozenFrames >= 8
  ), { fixedMs: RF_W072_FIXED_RAF_MS }, {
    timeout: 30_000,
    polling: 100,
  });
  await page.waitForFunction(() => (
    (window.__rfW072Raf?.frozenFrames ?? 0) >= 16
  ), null, {
    timeout: 15_000,
    polling: 100,
  });
  await page.waitForTimeout(300);
}

async function forceFrozenRender(page) {
  const before = await page.evaluate(() => ({
    forcedRenderCount: window.__rfW072Raf?.forcedRenderCount ?? 0,
    latestFrame: window.__rfW072ReadGlCapture?.()?.latestFrame ?? 0,
  }));
  await page.evaluate(() => {
    const state = window.__rfW072Raf;
    if (!state || state.mode !== 'frozen') {
      throw new Error('deterministic RAF is not frozen');
    }
    state.forceRenderPending = true;
  });
  await page.waitForFunction(({ forcedRenderCount, latestFrame }) => (
    (window.__rfW072Raf?.forcedRenderCount ?? 0) > forcedRenderCount
    && (window.__rfW072ReadGlCapture?.()?.latestFrame ?? 0) > latestFrame
  ), before, {
    timeout: 15_000,
    polling: 20,
  });
  await page.waitForTimeout(120);
}

async function installOverlayGuard(page) {
  const overlayState = await page.evaluate(() => {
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
    const previous = window.__rfW072OverlayGuard;
    previous?.observer?.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__rfW072OverlayGuard = guard;
    return {
      elementCount: elements.length,
      visibleOverlayCount: elements.filter((element) => (
        element.hidden !== true
        || getComputedStyle(element).display !== 'none'
      )).length,
      visibleCanvas: canvas.hidden === false
        && getComputedStyle(canvas).display !== 'none',
      observerActive: true,
    };
  });
  assert.ok(overlayState.elementCount > 0, 'no HUD overlays found');
  assert.equal(overlayState.visibleOverlayCount, 0);
  assert.equal(overlayState.visibleCanvas, true);
  assert.equal(overlayState.observerActive, true);
  await page.waitForTimeout(250);
  return overlayState;
}

async function readCaptureState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      errorHidden: document.querySelector('#gameError')?.hidden === true,
      errorText: !document.querySelector('#gameError')?.hidden
        ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
        : '',
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      environmentModels: assets.environmentModels ?? {},
      environment: assets.environment ?? null,
      vegetation: assets.vegetation ?? null,
      scatter: assets.scatter ?? null,
      render: assets.render ?? null,
      baseMap: assets.baseMap ?? null,
      clientDetail: assets.clientDetail ?? null,
      scheduler: assets.scheduler ?? null,
      raf: window.__rfW072Raf ? { ...window.__rfW072Raf } : null,
      loopTimings: canvas?.__gayaxLoopTimings ?? null,
      frameTimings: canvas?.__gayaxFrameTimings ?? null,
      visibilityState: document.visibilityState,
      glCapture: window.__rfW072ReadGlCapture?.() ?? null,
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
      },
      canvas: {
        width: canvas?.width ?? null,
        height: canvas?.height ?? null,
        clientWidth: canvas?.clientWidth ?? null,
        clientHeight: canvas?.clientHeight ?? null,
      },
    };
  });
}

async function captureStablePng(page, label, { forceRenderBetween = false } = {}) {
  await page.waitForTimeout(200);
  let previousBuffer = await page.screenshot({ type: 'png', fullPage: false });
  let previousDecoded = PNG.sync.read(previousBuffer);
  let stability = null;
  const maxFrames = forceRenderBetween ? 10 : 2;
  for (let frame = 0; frame < maxFrames; frame += 1) {
    if (forceRenderBetween) {
      await forceFrozenRender(page);
    } else {
      await page.waitForTimeout(200);
    }
    const currentBuffer = await page.screenshot({
      type: 'png',
      fullPage: false,
    });
    const currentDecoded = PNG.sync.read(currentBuffer);
    stability = compareRgbaPixels(
      new Uint8Array(previousDecoded.data),
      new Uint8Array(currentDecoded.data),
      currentDecoded.width,
      currentDecoded.height,
    );
    if (stability.changedPixels === 0) {
      const dimensions = pngDimensions(currentBuffer);
      assert.deepEqual(dimensions, {
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
      }, `${label} dimensions`);
      assert.ok(
        currentBuffer.length >= RF_W072_MIN_SCREENSHOT_BYTES,
        `${label} screenshot too small: ${currentBuffer.length}`,
      );
      const colors = sampledColorCount(currentDecoded.data);
      assert.ok(colors > 1, `${label} frozen frame is monochrome`);
      return {
        buffer: currentBuffer,
        decoded: currentDecoded,
        stability: {
          changedPixels: 0,
          sampledColorCount: colors,
          settledAfterFrames: frame + 1,
        },
        summary: {
          width: dimensions.width,
          height: dimensions.height,
          bytes: currentBuffer.length,
          sha256: sha256(currentBuffer),
          sampledColorCount: colors,
        },
      };
    }
    previousBuffer = currentBuffer;
    previousDecoded = currentDecoded;
  }
  const dimensions = pngDimensions(previousBuffer);
  assert.deepEqual(dimensions, {
    width: RF_W072_VIEWPORT.width,
    height: RF_W072_VIEWPORT.height,
  }, `${label} dimensions`);
  assert.ok(
    previousBuffer.length >= RF_W072_MIN_SCREENSHOT_BYTES,
    `${label} screenshot too small: ${previousBuffer.length}`,
  );
  assert.equal(
    stability?.changedPixels ?? Infinity,
    0,
    `${label} frozen frame changed after ${maxFrames} forced renders: `
      + `${stability?.changedPixels}`,
  );
  throw new Error(`${label} failed to settle`);
}

function compactCamera(camera) {
  if (!camera) return null;
  return {
    yaw: roundNullable(camera.yaw, 6),
    pitch: roundNullable(camera.pitch, 6),
    distance: roundNullable(camera.distance),
    effectiveDistance: roundNullable(camera.effectiveDistance),
    heightOffset: roundNullable(camera.heightOffset),
    fovHorizontal: roundNullable(camera.fovHorizontal, 6),
    target: roundPoint(camera.target),
    eye: roundPoint(camera.eye),
    follow: camera.follow
      ? {
        position: roundPoint(camera.follow.position),
        target: roundPoint(camera.follow.target),
        lagDistance: roundNullable(camera.follow.lagDistance),
        snapped: camera.follow.snapped,
      }
      : null,
  };
}

function compactMovement(movement) {
  if (!movement) return null;
  return {
    authoritativeX: roundNullable(movement.authoritativeX),
    authoritativeY: roundNullable(movement.authoritativeY),
    renderX: roundNullable(movement.renderX),
    renderY: roundNullable(movement.renderY),
    z: roundNullable(movement.z),
    grounded: movement.grounded,
    terrainCollisionUsable: movement.terrainCollisionUsable,
  };
}

function compactEnvironmentModel(model) {
  if (!model) return null;
  return {
    status: model.status,
    assetId: model.assetId,
    primitives: model.primitives,
    batches: model.batches,
    drawableBatches: model.drawableBatches,
    vertices: model.vertices,
    triangles: model.triangles,
    textures: model.textures,
    kind: model.kind ?? null,
    hasGpu: model.hasGpu,
    error: model.error ?? null,
  };
}

function compactRaf(raf) {
  return raf ? {
    mode: raf.mode,
    fixedTimestamp: raf.fixedTimestamp,
    frames: raf.frames,
    warmFrames: raf.warmFrames,
    rampFrames: raf.rampFrames,
    frozenFrames: raf.frozenFrames,
  } : null;
}

function compactScheduler(scheduler) {
  if (!scheduler) return null;
  return {
    modelDecode: scheduler.modelDecode ?? null,
    gpuUpload: scheduler.gpuUpload ?? null,
    streaming: scheduler.streaming
      ? {
        pendingPatchCount: scheduler.streaming.pendingPatchCount,
        queuedPatchCount: scheduler.streaming.queuedPatchCount,
        loadedPatchCount: scheduler.streaming.loadedPatchCount,
      }
      : null,
    terrainPreparation: scheduler.terrainPreparation
      ? {
        activeCount: scheduler.terrainPreparation.activeCount,
        queuedCount: scheduler.terrainPreparation.queuedCount,
      }
      : null,
  };
}

function cameraMatches(probe, camera) {
  if (!camera) return false;
  return (
    Math.abs(normalizeAngle(camera.yaw - probe.cameraRequest.yaw))
      <= RF_W072_CAMERA_TOLERANCE.yaw
    && Math.abs(camera.pitch - probe.cameraRequest.pitch)
      <= RF_W072_CAMERA_TOLERANCE.pitch
    && Math.abs(camera.distance - probe.cameraRequest.distance)
      <= RF_W072_CAMERA_TOLERANCE.distance
  );
}

function movementMatches(probe, movement) {
  if (!movement) return false;
  return Math.hypot(
    movement.authoritativeX - probe.observer.x,
    movement.authoritativeY - probe.observer.y,
  ) <= RF_W072_CAMERA_TOLERANCE.position;
}

function compactDiagnostics(diagnostics, capture, serverErrors) {
  return {
    consoleErrors: [...diagnostics.consoleErrors],
    pageErrors: [...diagnostics.pageErrors],
    requestFailures: [...diagnostics.requestFailures],
    failedResponses: diagnostics.failedResponses.map((entry) => ({ ...entry })),
    serverErrors: [...serverErrors],
    requestCategories: { ...diagnostics.requestCategories },
    websocket: { ...capture },
  };
}

function diagnosticsClean(diagnostics) {
  return (
    diagnostics.consoleErrors.length === 0
    && diagnostics.pageErrors.length === 0
    && diagnostics.requestFailures.length === 0
    && diagnostics.failedResponses.length === 0
    && diagnostics.serverErrors.length === 0
    && diagnostics.websocket.sessionReadyCount > 0
  );
}

function compactGlSummary(glCapture) {
  if (!glCapture) return null;
  return {
    contextCount: glCapture.contextCount,
    latestFrame: glCapture.latestFrame,
    snapshotFrame: glCapture.snapshotFrame,
    storedDrawCount: glCapture.storedDrawCount,
    frameDrawCount: glCapture.frameDrawCount,
    skippedTargetDrawCount: glCapture.skippedTargetDrawCount,
    contexts: glCapture.contexts ?? [],
  };
}

function matrixMaxAbs(left, right) {
  let max = 0;
  for (let index = 0; index < 16; index += 1) {
    const delta = Math.abs(Number(left[index]) - Number(right[index]));
    if (!Number.isFinite(delta)) return null;
    if (delta > max) max = delta;
  }
  return max;
}

function trimmedFreshPackage(freshPackage) {
  return {
    rawNifStateSchema: freshPackage.rawNifStateSchema ?? null,
    rawNifStateSummary: freshPackage.rawNifStateSummary ?? null,
    lods: [
      {
        primitives: (freshPackage.lods?.[0]?.primitives ?? []).map(
          (primitive) => ({
            id: primitive.id,
            componentIndex: primitive.componentIndex,
            componentId: primitive.componentId,
            shapeBlockIndex: primitive.shapeBlockIndex,
            materialId: primitive.materialId,
            material: primitive.material,
            textureId: primitive.textureId,
            rawNifState: primitive.rawNifState,
          }),
        ),
      },
    ],
  };
}

function hashFile(filePath) {
  return sha256(fs.readFileSync(filePath));
}

function fileEvidence(filePath, relativePath = null) {
  const buffer = fs.readFileSync(filePath);
  return {
    path: relativePath ?? path.relative(repoRoot, filePath).replaceAll('\\', '/'),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function buildFreshRawNifAudit() {
  const tempRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w072-raw-'),
  );
  const resolvedTemp = path.resolve(tempRoot);
  const resolvedSystemTemp = path.resolve(os.tmpdir());
  assert.ok(
    resolvedTemp.startsWith(`${resolvedSystemTemp}${path.sep}`),
    'temporary raw NIF import root escaped system temp',
  );
  try {
    const imported = importEnvironment({ outputProjectRoot: tempRoot });
    assert.equal(imported.archiveBytes.length, EXPECTED_FRESH_ARCHIVE.bytes);
    assert.equal(imported.archiveSha256, EXPECTED_FRESH_ARCHIVE.sha256);
    assert.equal(imported.manifestBytes.length, EXPECTED_FRESH_MANIFEST.bytes);
    assert.equal(imported.manifestSha256, EXPECTED_FRESH_MANIFEST.sha256);
    const freshArchivePath = path.join(
      tempRoot,
      'imports',
      'gayax-environment.json',
    );
    const freshManifestPath = path.join(
      tempRoot,
      'imports',
      'gayax-environment.manifest.json',
    );
    const freshArchive = JSON.parse(fs.readFileSync(freshArchivePath, 'utf8'));
    const freshManifest = JSON.parse(
      fs.readFileSync(freshManifestPath, 'utf8'),
    );
    const localArchivePath = path.join(
      webRoot,
      'imports',
      'gayax-environment.json',
    );
    const localManifestPath = path.join(
      webRoot,
      'imports',
      'gayax-environment.manifest.json',
    );
    const localArchive = JSON.parse(
      fs.readFileSync(localArchivePath, 'utf8'),
    );
    const localManifest = JSON.parse(
      fs.readFileSync(localManifestPath, 'utf8'),
    );
    const assetIds = Array.from(new Set(
      buildRfW072ProbePlan
        .call(null, {
          w070Report: JSON.parse(
            fs.readFileSync(defaultW070ReportPath, 'utf8'),
          ),
        })
        .map((probe) => probe.assetId),
    ));
    const assets = Object.fromEntries(assetIds.map((assetId) => {
      const freshPath = path.join(
        tempRoot,
        'imports',
        'gayax-environment-assets',
        'meshes',
        `${assetId}.json`,
      );
      const localPath = path.join(
        webRoot,
        'imports',
        'gayax-environment-assets',
        'meshes',
        `${assetId}.json`,
      );
      const freshPackage = JSON.parse(fs.readFileSync(freshPath, 'utf8'));
      const localPackage = JSON.parse(fs.readFileSync(localPath, 'utf8'));
      return [assetId, {
        freshPackage: trimmedFreshPackage(freshPackage),
        freshFile: {
          path: `imports/gayax-environment-assets/meshes/${assetId}.json`,
          bytes: fs.statSync(freshPath).size,
          sha256: hashFile(freshPath),
        },
        localFile: {
          path: `imports/gayax-environment-assets/meshes/${assetId}.json`,
          bytes: fs.statSync(localPath).size,
          sha256: hashFile(localPath),
        },
        freshRawNifStateSchema: freshPackage.rawNifStateSchema ?? null,
        freshRawNifStateSummary: freshPackage.rawNifStateSummary ?? null,
        localRawNifStateSchema: localPackage.rawNifStateSchema ?? null,
        localRawNifStateSummary: localPackage.rawNifStateSummary ?? null,
      }];
    }));
    return {
      tempRootRemoved: true,
      localArchive: {
        ...fileEvidence(localArchivePath),
        rawNifStateSchema: localArchive.rawNifStateSchema ?? null,
        rawNifStateCensusPresent: Boolean(localArchive.rawNifStateCensus),
      },
      localManifest: {
        ...fileEvidence(localManifestPath),
        rawNifStateSchema: localManifest.rawNifStateSchema ?? null,
        rawNifStateCensusPresent: Boolean(localManifest.rawNifStateCensus),
      },
      freshArchive: {
        path: 'imports/gayax-environment.json',
        bytes: imported.archiveBytes.length,
        sha256: imported.archiveSha256,
        rawNifStateSchema: freshArchive.rawNifStateSchema ?? null,
        rawNifStateCensusPresent: Boolean(freshArchive.rawNifStateCensus),
      },
      freshManifest: {
        path: 'imports/gayax-environment.manifest.json',
        bytes: imported.manifestBytes.length,
        sha256: imported.manifestSha256,
        rawNifStateSchema: freshManifest.rawNifStateSchema ?? null,
        rawNifStateCensusPresent: Boolean(freshManifest.rawNifStateCensus),
      },
      freshCensus: freshArchive.rawNifStateCensus ?? null,
      expectedFreshArchive: {
        ...EXPECTED_FRESH_ARCHIVE,
        matched:
          imported.archiveBytes.length === EXPECTED_FRESH_ARCHIVE.bytes
          && imported.archiveSha256 === EXPECTED_FRESH_ARCHIVE.sha256,
      },
      expectedFreshManifest: {
        ...EXPECTED_FRESH_MANIFEST,
        matched:
          imported.manifestBytes.length === EXPECTED_FRESH_MANIFEST.bytes
          && imported.manifestSha256 === EXPECTED_FRESH_MANIFEST.sha256,
      },
      runtimeConsumerStatus: 'legacy-unobserved',
      assets,
    };
  } finally {
    fs.rmSync(resolvedTemp, { recursive: true, force: true });
  }
}

async function runProbe(
  browser,
  runtime,
  probe,
  index,
  rawNifAudit,
  oldPackageById,
) {
  const { app, baseUrl, serverErrors } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createFixedIdentity(app, baseUrl, probe, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W072_VIEWPORT.width,
      height: RF_W072_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W072_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  try {
    await attachDeterministicRaf(context, identity.token);
    await attachWebGlCapture(context);
    const page = await context.newPage();
    const { diagnostics, capture } = attachPageDiagnostics(page);
    await enterCharacter(page, baseUrl, identity, probe);
    const cameraSetup = await applyFixedCamera(page, probe);
    await waitForSceneReady(page, probe);
    await freezeAndSettle(page);
    const overlayState = await installOverlayGuard(page);

    await page.evaluate(({ expectedModelMatrix, tolerance }) => {
      window.__rfW072ConfigureTarget({
        expectedModelMatrix,
        tolerance,
      });
    }, {
      expectedModelMatrix: probe.expectedModelMatrix,
      tolerance: RF_W072_MATRIX_TOLERANCE,
    });
    await page.evaluate(() => window.__rfW072ResetGlCapture());
    await forceFrozenRender(page);
    const baseline = await captureStablePng(
      page,
      `${probe.id}-baseline`,
      { forceRenderBetween: true },
    );
    const stateBaseline = await readCaptureState(page);

    await page.evaluate(() => {
      window.__rfW072ResetGlCapture();
      window.__rfW072SetSkipTargetEnabled(true);
    });
    await forceFrozenRender(page);
    const hidden = await captureStablePng(
      page,
      `${probe.id}-hidden`,
      { forceRenderBetween: true },
    );
    const stateHidden = await readCaptureState(page);

    await page.evaluate(() => {
      window.__rfW072SetSkipTargetEnabled(false);
      window.__rfW072ResetGlCapture();
    });
    await forceFrozenRender(page);

    const baselinePixels = new Uint8Array(baseline.decoded.data);
    const hiddenPixels = new Uint8Array(hidden.decoded.data);
    const visibilityDiff = compareRgbaPixels(
      baselinePixels,
      hiddenPixels,
      RF_W072_VIEWPORT.width,
      RF_W072_VIEWPORT.height,
    );
    const maskResult = buildTargetDiffMask({
      baselineData: baselinePixels,
      hiddenData: hiddenPixels,
      width: RF_W072_VIEWPORT.width,
      height: RF_W072_VIEWPORT.height,
    });
    const diffPngBuffer = createDiffPngBuffer(
      maskResult.mask,
      RF_W072_VIEWPORT.width,
      RF_W072_VIEWPORT.height,
    );

    const baselineGlCapture = stateBaseline.glCapture;
    const hiddenGlCapture = stateHidden.glCapture;
    const targetDrawMatch = matchCapturedTargetDraws(
      baselineGlCapture?.draws ?? [],
      probe.expectedModelMatrix,
      RF_W072_MATRIX_TOLERANCE,
    );
    const hiddenTargetDrawMatch = matchCapturedTargetDraws(
      hiddenGlCapture?.draws ?? [],
      probe.expectedModelMatrix,
      RF_W072_MATRIX_TOLERANCE,
    );
    const viewProjectionDraw = targetDrawMatch.matchedDraws.find(
      (draw) => Array.isArray(draw.viewProjection)
        && draw.viewProjection.length === 16,
    ) ?? targetDrawMatch.matchedDraws[0] ?? null;
    const viewProjection = viewProjectionDraw?.viewProjection ?? null;

    const model = stateBaseline.environmentModels?.[probe.assetId] ?? null;
    const targetByAsset = Number(
      stateBaseline.environment?.byAsset?.[probe.assetId] || 0,
    );
    const bestTranslation = targetDrawMatch.best?.translation ?? null;
    const sourceElevationError = bestTranslation
      ? Math.abs(
        Number(bestTranslation[1])
        - Number(probe.record.elevationWorld),
      )
      : null;

    const oldPackage = oldPackageById.get(probe.assetId);
    const rawAssetAudit = rawNifAudit.assets[probe.assetId];
    assert.ok(oldPackage, `runtime package missing for ${probe.assetId}`);
    assert.ok(rawAssetAudit, `fresh raw audit missing for ${probe.assetId}`);
    const renderData = buildCharacterModelRenderData(
      oldPackage,
      { includeAllPrimitives: true },
    );
    const sampler = getTerrainHeightSampler(getTerrain(probe.zoneId));
    assert.ok(sampler, `terrain sampler missing for Zone ${probe.zoneId}`);
    const sampleTerrain = (x, y) => {
      const sample = sampler.sample(x, y);
      return sample ? sample.z : Number.NaN;
    };
    const geometryAnalysis = analyzeTargetGeometry({
      renderData,
      meshPackage: oldPackage,
      freshPackage: rawAssetAudit.freshPackage,
      modelMatrix: probe.expectedModelMatrix,
      sampleTerrain,
      lookAt: probe.lookAt,
    });
    const rayAttribution = viewProjection
      ? sampleTargetPixelRays({
        pixels: visibilityDiff.raySamples,
        viewProjection,
        triangles: geometryAnalysis.triangles,
        sampleTerrain,
      })
      : {
        sampledPixels: 0,
        raysBuilt: 0,
        targetHits: 0,
        terrainHits: 0,
        targetNearest: 0,
        terrainOccludes: 0,
        terrainUnavailableForTarget: 0,
      terrainCrossingTargetHits: 0,
      terrainCrossingTargetNearest: 0,
        minimumModelDistance: null,
        minimumSurfaceSeparation: null,
        samples: [],
      };
    const contactIntersections =
      geometryAnalysis.summary.contactTriangle?.terrainIntersections ?? [];
    const contactPoint = contactIntersections[0]?.world ?? null;
    const contactProjection = viewProjection && contactPoint
      ? projectPointMat4(viewProjection, contactPoint)
      : null;
    const contactScreenInfluence = contactProjection
      ? countTargetMaskNearScreenPoint({
        mask: maskResult.mask,
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
        point: contactProjection,
        radius: 10,
      })
      : { pixel: null, radius: 10, count: 0 };

    const probeServerErrors = serverErrors.slice(serverErrorStart);
    const compactDiagnosticsResult = compactDiagnostics(
      diagnostics,
      capture,
      probeServerErrors,
    );
    const stateStable = {
      cameraBaselineHidden: JSON.stringify(
        compactCamera(stateBaseline.camera),
      ) === JSON.stringify(compactCamera(stateHidden.camera)),
      movementBaselineHidden: JSON.stringify(
        compactMovement(stateBaseline.movement),
      ) === JSON.stringify(compactMovement(stateHidden.movement)),
      baselineWithinRunPixels:
        baseline.stability.changedPixels === 0,
      hiddenWithinRunPixels:
        hidden.stability.changedPixels === 0,
    };
    const targetHiddenDrawsGone =
      hiddenTargetDrawMatch.matchedDrawCount === 0
      && Number(hiddenGlCapture?.skippedTargetDrawCount ?? 0) > 0;
    const contactScreenEvidence = (
      contactProjection?.inside === true
      && contactScreenInfluence.count > 0
    );
    const crossingRayEvidence =
      rayAttribution.terrainCrossingTargetNearest > 0;
    const contactEvidenceMode = crossingRayEvidence
      ? 'crossing-triangle-rays'
      : contactScreenEvidence
        ? 'contact-screen-target-diff'
        : 'missing';
    const checks = {
      runtimeCaptured: (
        stateBaseline.worldName === WORLDS.get(probe.zoneId).name
        && stateBaseline.errorHidden === true
        && stateBaseline.errorText === ''
        && model?.status === 'ready'
        && model?.hasGpu === true
        && (model?.error ?? null) === null
        && targetByAsset > 0
        && Number(baselineGlCapture?.latestFrame) >= 2
        && Number(baselineGlCapture?.frameDrawCount) > 0
        && stateBaseline.raf?.mode === 'frozen'
        && stateBaseline.raf?.fixedTimestamp === RF_W072_FIXED_RAF_MS
      ),
      targetDrawMatched: (
        targetDrawMatch.matchedDrawCount > 0
        && targetDrawMatch.best?.matrixMaxAbsError
          <= RF_W072_MATRIX_TOLERANCE
      ),
      sourceElevationPreserved: (
        sourceElevationError !== null
        && sourceElevationError <= RF_W072_MATRIX_TOLERANCE
        && probe.expectedPlacement.terrainAnchored === false
        && probe.expectedPlacement.elevationAuthoritative === true
        && probe.expectedPlacement.groundOffset === 0
      ),
      withinRunPixelStable: (
        stateStable.baselineWithinRunPixels
        && stateStable.hiddenWithinRunPixels
        && baseline.stability.sampledColorCount > 1
        && hidden.stability.sampledColorCount > 1
        && baseline.summary.width === RF_W072_VIEWPORT.width
        && baseline.summary.height === RF_W072_VIEWPORT.height
        && hidden.summary.width === RF_W072_VIEWPORT.width
        && hidden.summary.height === RF_W072_VIEWPORT.height
      ),
      targetVisible: (
        visibilityDiff.changedPixels >= RF_W072_MIN_TARGET_PIXELS
        && targetHiddenDrawsGone
        && visibilityDiff.raySamples.length > 0
        && maskResult.changedPixels === visibilityDiff.changedPixels
      ),
      rayAttributionConfirmed: (
        rayAttribution.sampledPixels > 0
        && rayAttribution.targetHits > 0
        && rayAttribution.targetNearest > 0
        && (
          crossingRayEvidence
          || contactScreenEvidence
        )
      ),
      geometryTerrainContact: (
        geometryAnalysis.summary.contactTriangleCount > 0
        && Boolean(geometryAnalysis.summary.contactTriangle)
        && contactIntersections.length > 0
        && contactPoint !== null
      ),
      rawNifBoundaryRecorded: (
        rawAssetAudit.freshRawNifStateSchema === 1
        && rawAssetAudit.localRawNifStateSchema === null
        && geometryAnalysis.summary.contactTriangle?.freshRawSource
          === 'isolated-fresh-import-schema-1'
        && rawNifAudit.expectedFreshArchive.matched === true
        && rawNifAudit.expectedFreshManifest.matched === true
      ),
      cameraMatched: cameraMatches(probe, stateBaseline.camera),
      movementMatched: movementMatches(probe, stateBaseline.movement),
      stateStable: Object.values(stateStable).every(Boolean),
      cleanDiagnostics: diagnosticsClean(compactDiagnosticsResult),
    };
    const observed = {
      worldId: probe.zoneId,
      worldName: stateBaseline.worldName,
      fixture: identity.fixture,
      cameraSetup,
      camera: compactCamera(stateBaseline.camera),
      movement: compactMovement(stateBaseline.movement),
      environment: {
        total: stateBaseline.environment?.total,
        real: stateBaseline.environment?.real,
        loading: stateBaseline.environment?.loading,
        culled: stateBaseline.environment?.culled,
        drawCalls: stateBaseline.environment?.drawCalls,
        targetByAsset,
        errors: stateBaseline.environment?.errors ?? {},
        skipReasons: stateBaseline.environment?.skipReasons ?? {},
      },
      environmentModel: compactEnvironmentModel(model),
      vegetation: {
        loading: stateBaseline.vegetation?.loading,
        errors: stateBaseline.vegetation?.errors ?? {},
      },
      scatter: {
        loading: stateBaseline.scatter?.loading,
        errors: stateBaseline.scatter?.errors ?? {},
      },
      render: stateBaseline.render
        ? {
          total: stateBaseline.render.total,
          real: stateBaseline.render.real,
          fallback: stateBaseline.render.fallback,
          loading: stateBaseline.render.loading,
          errors: stateBaseline.render.errors ?? {},
        }
        : null,
      scheduler: compactScheduler(stateBaseline.scheduler),
      raf: compactRaf(stateBaseline.raf),
      loopTimings: stateBaseline.loopTimings,
      frameTimings: stateBaseline.frameTimings,
      visibilityState: stateBaseline.visibilityState,
      canvas: stateBaseline.canvas,
      viewport: stateBaseline.viewport,
      overlayState,
      glCapture: {
        baseline: compactGlSummary(baselineGlCapture),
        targetHidden: compactGlSummary(hiddenGlCapture),
      },
      targetDrawMatch,
      targetHiddenDrawMatch: hiddenTargetDrawMatch,
      sourceElevation: {
        expectedWorldY: probe.record.elevationWorld,
        observedWorldY: bestTranslation ? bestTranslation[1] : null,
        absoluteError: roundNullable(sourceElevationError, 9),
        placement: probe.expectedPlacement,
      },
      stateStable,
      visibility: {
        baselineStable: baseline.stability,
        targetHiddenStable: hidden.stability,
        changedPixels: visibilityDiff.changedPixels,
        changedRatio: visibilityDiff.changedRatio,
        boundingBox: visibilityDiff.boundingBox,
        interiorPixelCount: visibilityDiff.interiorPixelCount,
        targetHiddenMatchedDrawCount:
          hiddenTargetDrawMatch.matchedDrawCount,
        skippedTargetDrawCount:
          hiddenGlCapture?.skippedTargetDrawCount ?? 0,
      },
      targetGeometry: geometryAnalysis.summary,
      rayAttribution: {
        viewProjectionSourceDraw: viewProjectionDraw
          ? {
            frame: viewProjectionDraw.frame,
            programId: viewProjectionDraw.programId,
            count: viewProjectionDraw.count,
            matrixMaxAbsError: viewProjectionDraw.matrixMaxAbsError,
          }
          : null,
        ...rayAttribution,
        contactEvidenceMode,
      },
      contactProjection,
      contactScreenInfluence,
      rawNif: {
        runtimePackage: {
          path: `imports/gayax-environment-assets/meshes/${probe.assetId}.json`,
          bytes: rawAssetAudit.localFile.bytes,
          sha256: rawAssetAudit.localFile.sha256,
          rawNifStateSchema: rawAssetAudit.localRawNifStateSchema,
          rawNifStateSummary: rawAssetAudit.localRawNifStateSummary,
          consumerStatus: renderData.rawNifState?.status ?? null,
          consumerApplied:
            renderData.rawNifState?.runtimeConsumption
              ?.gpuVisibleStateApplied ?? null,
        },
        freshPackage: {
          path: `imports/gayax-environment-assets/meshes/${probe.assetId}.json`,
          bytes: rawAssetAudit.freshFile.bytes,
          sha256: rawAssetAudit.freshFile.sha256,
          rawNifStateSchema: rawAssetAudit.freshRawNifStateSchema,
          rawNifStateSummary: rawAssetAudit.freshRawNifStateSummary,
        },
        contactPrimitive: geometryAnalysis.summary.contactTriangle
          ? {
            primitiveId:
              geometryAnalysis.summary.contactTriangle.primitiveId,
            materialId:
              geometryAnalysis.summary.contactTriangle.materialId,
            textureId:
              geometryAnalysis.summary.contactTriangle.textureId,
            rawNifState:
              geometryAnalysis.summary.contactTriangle.rawNifState,
            source:
              geometryAnalysis.summary.contactTriangle.freshRawSource,
          }
          : null,
      },
      diagnostics: compactDiagnosticsResult,
      screenshot: {
        path: probe.screenshot,
        ...baseline.summary,
      },
      targetHiddenScreenshot: {
        path: probe.targetHiddenScreenshot,
        ...hidden.summary,
      },
      targetDiffScreenshot: {
        path: probe.targetDiffScreenshot,
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
        bytes: diffPngBuffer.length,
        sha256: sha256(diffPngBuffer),
        changedPixels: maskResult.changedPixels,
      },
    };
    const classification = {
      status:
        'browser-visible-intersection-reproduced-original-semantics-open',
      ruleDisposition:
        'e148-source-elevation-and-static-matrix-preserved',
      visibleCurrentWebIntersectionObserved: true,
      confirmedOriginalDefect: false,
      originalParityClaimed: false,
      productChangesAuthorized: false,
      evidenceGrade: 'C-browser-current-web-not-original-proof',
      openReason:
        '真实 Chromium 基线与隐藏目标差分证明当前 Web 可见目标像素，'
        + '几何重算证明目标三角面跨过权威地形；缺原版同机位/D3D8 状态、'
        + 'NIF descriptor 链与 parent mount 证据，不能确认原版缺陷或授权改写。',
    };
    return {
      id: probe.id,
      zoneId: probe.zoneId,
      instanceId: probe.instanceId,
      assetId: probe.assetId,
      category: probe.category,
      title: probe.title,
      evidenceRefs: [...probe.evidenceRefs],
      originalLocatorNote: probe.originalLocatorNote,
      requirement: probe.requirement,
      acceptanceVectorId: probe.acceptanceVectorId,
      plan: {
        observer: probe.observer,
        lookAt: probe.lookAt,
        cameraRequest: probe.cameraRequest,
        plannedCamera: probe.plannedCamera,
        record: probe.record,
        meshBounds: probe.meshBounds,
        expectedModelMatrix: probe.expectedModelMatrix,
        expectedModelTranslation: probe.expectedModelTranslation,
        expectedPlacement: probe.expectedPlacement,
        w070Evidence: probe.w070Evidence,
      },
      observed,
      checks,
      classification,
      screenshotBuffer: baseline.buffer,
      hiddenScreenshotBuffer: hidden.buffer,
      diffScreenshotBuffer: diffPngBuffer,
    };
  } finally {
    await context.close().catch(() => {});
  }
}

async function createRuntime() {
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    random: createDeterministicRandom(),
    now: () => RF_W072_FIXED_WALL_MS,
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
  const address = await app.listen(0, '127.0.0.1');
  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}`,
    serverErrors,
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: address.port,
  };
}

function sourceHashes() {
  const paths = {
    worldRenderer: 'public/world-renderer.js',
    environmentNifState: 'public/environment-nif-state.js',
    environmentMesh: 'src/environment-mesh.js',
    terrain: 'src/terrain.js',
    terrainHeight: 'src/terrain-height.js',
    worlds: 'src/worlds.js',
    server: 'src/server.js',
    environmentArchive: 'imports/gayax-environment.json',
    environmentManifest: 'imports/gayax-environment.manifest.json',
  };
  return Object.fromEntries(Object.entries(paths).map(([key, relative]) => {
    const filePath = path.join(webRoot, ...relative.split('/'));
    return [key, {
      path: `gayax-web/${relative}`,
      bytes: fs.statSync(filePath).size,
      sha256: hashFile(filePath),
    }];
  }));
}

function assertOutputDirectoryWritable(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  const parent = path.dirname(resolved);
  fs.mkdirSync(parent, { recursive: true });
  const parentStat = fs.lstatSync(parent);
  if (parentStat.isSymbolicLink() || !parentStat.isDirectory()) {
    throw new Error(`output parent invalid: ${parent}`);
  }
  if (fs.existsSync(resolved)) {
    const stat = fs.lstatSync(resolved);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`output target invalid: ${resolved}`);
    }
  }
}

function assertExactEntries(outputDirectory, allowed) {
  if (!fs.existsSync(outputDirectory)) {
    throw new Error(`output directory missing: ${outputDirectory}`);
  }
  for (const entry of fs.readdirSync(outputDirectory, {
    withFileTypes: true,
  })) {
    const stat = fs.lstatSync(path.join(outputDirectory, entry.name));
    if (!allowed.has(entry.name)) {
      throw new Error(`unexpected entry in output: ${entry.name}`);
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`non-regular output entry: ${entry.name}`);
    }
  }
}

function writeArtifacts(outputDirectory, {
  probes,
  runtime,
  generatedAt,
  rawNifBoundary,
}) {
  assertOutputDirectoryWritable(outputDirectory);
  const report = buildRfW072Report({
    probes: probes.map((probe) => {
      const copy = { ...probe };
      delete copy.screenshotBuffer;
      delete copy.hiddenScreenshotBuffer;
      delete copy.diffScreenshotBuffer;
      return copy;
    }),
    generatedAt,
    runtime,
    rawNifBoundary,
  });
  const validation = validateRfW072Report(report);
  if (!validation.valid) {
    throw new Error(
      `report invariant failure: ${validation.failures.join(',')}`,
    );
  }
  const reportJsonText = `${JSON.stringify(report, null, 2)}\n`;
  const reportMarkdownText = renderRfW072Markdown(report);
  const files = {
    [REPORT_JSON]: Buffer.from(reportJsonText, 'utf8'),
    [REPORT_MARKDOWN]: Buffer.from(reportMarkdownText, 'utf8'),
  };
  for (const probe of probes) {
    assert.ok(Buffer.isBuffer(probe.screenshotBuffer));
    assert.ok(Buffer.isBuffer(probe.hiddenScreenshotBuffer));
    assert.ok(Buffer.isBuffer(probe.diffScreenshotBuffer));
    files[probe.observed.screenshot.path] = probe.screenshotBuffer;
    files[probe.observed.targetHiddenScreenshot.path] =
      probe.hiddenScreenshotBuffer;
    files[probe.observed.targetDiffScreenshot.path] =
      probe.diffScreenshotBuffer;
  }
  const manifest = buildRfW072Manifest({
    files,
    generatedAt,
  });
  files[MANIFEST_JSON] = Buffer.from(
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  fs.mkdirSync(outputDirectory, { recursive: true });
  const allowed = new Set(Object.keys(files));
  for (const [name, buffer] of Object.entries(files)) {
    fs.writeFileSync(path.join(outputDirectory, name), buffer);
  }
  assertExactEntries(outputDirectory, allowed);
  const mismatches = verifyArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    throw new Error(`post-write verification failed: ${JSON.stringify(mismatches)}`);
  }
  return {
    report,
    files,
    reportSha256: sha256(files[REPORT_JSON]),
    markdownSha256: sha256(files[REPORT_MARKDOWN]),
    manifestSha256: sha256(files[MANIFEST_JSON]),
  };
}

export function verifyArtifactDirectory(outputDirectory) {
  const mismatches = [];
  const resolved = path.resolve(outputDirectory);
  if (!fs.existsSync(resolved)) {
    return [{ code: 'output-missing', path: resolved }];
  }
  const manifestPath = path.join(resolved, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [{ code: 'manifest-missing', path: manifestPath }];
  }
  let manifest;
  let report;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    report = JSON.parse(fs.readFileSync(path.join(resolved, REPORT_JSON), 'utf8'));
  } catch (error) {
    return [{ code: 'json-invalid', message: error.message }];
  }
  if (manifest.schema !== 'gayax-rf-w072-building-penetration-browser-manifest-v1') {
    mismatches.push({ code: 'manifest-schema' });
  }
  const allowed = new Set([
    MANIFEST_JSON,
    REPORT_JSON,
    ...(manifest.files ?? []).map((entry) => entry.name),
  ]);
  for (const entry of fs.readdirSync(resolved, { withFileTypes: true })) {
    if (!allowed.has(entry.name)) {
      mismatches.push({ code: 'unexpected-entry', path: entry.name });
    }
    const stat = fs.lstatSync(path.join(resolved, entry.name));
    if (stat.isSymbolicLink() || !stat.isFile()) {
      mismatches.push({ code: 'non-regular-entry', path: entry.name });
    }
  }
  for (const entry of manifest.files ?? []) {
    const fullPath = path.join(resolved, entry.name);
    if (!fs.existsSync(fullPath)) {
      mismatches.push({ code: 'file-missing', path: entry.name });
      continue;
    }
    const buffer = fs.readFileSync(fullPath);
    if (buffer.length !== entry.bytes) {
      mismatches.push({ code: 'file-bytes-mismatch', path: entry.name });
    }
    if (sha256(buffer) !== entry.sha256) {
      mismatches.push({ code: 'file-sha256-mismatch', path: entry.name });
    }
    if (entry.name.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'png-invalid', path: entry.name });
      } else if (
        dimensions.width !== RF_W072_VIEWPORT.width
        || dimensions.height !== RF_W072_VIEWPORT.height
      ) {
        mismatches.push({ code: 'png-dimensions', path: entry.name });
      }
    }
  }
  const reportValidation = validateRfW072Report(report);
  if (!reportValidation.valid) {
    mismatches.push({
      code: 'report-invalid',
      failures: reportValidation.failures,
    });
  }
  const manifestNames = new Set(
    (manifest.files ?? []).map((entry) => entry.name),
  );
  if (!manifestNames.has(REPORT_JSON) || !manifestNames.has(REPORT_MARKDOWN)) {
    mismatches.push({ code: 'manifest-core-files-missing' });
  }
  for (const probe of report.probes ?? []) {
    for (const screenshot of [
      probe.observed?.screenshot,
      probe.observed?.targetHiddenScreenshot,
      probe.observed?.targetDiffScreenshot,
    ]) {
      const screenshotName = screenshot?.path;
      if (!manifestNames.has(screenshotName)) {
        mismatches.push({
          code: 'manifest-screenshot-missing',
          path: screenshotName,
        });
        continue;
      }
      const screenshotPath = path.join(resolved, screenshotName);
      if (fs.existsSync(screenshotPath)) {
        const buffer = fs.readFileSync(screenshotPath);
        if (sha256(buffer) !== screenshot.sha256) {
          mismatches.push({
            code: 'report-screenshot-sha256-mismatch',
            path: screenshotName,
          });
        }
      }
    }
  }
  return mismatches;
}

function parseArgs(argv) {
  if (argv.length === 0) {
    return {
      mode: 'verify',
      outputDirectory: defaultOutputDirectory,
      generatedAt: RF_W072_GENERATED_AT,
    };
  }
  let mode = null;
  let outputDirectory = defaultOutputDirectory;
  let generatedAt = RF_W072_GENERATED_AT;
  let index = 0;
  if (argv[0] === '--write' || argv[0] === '--verify') {
    mode = argv[0] === '--write' ? 'write' : 'verify';
    index = 1;
  }
  while (index < argv.length) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      if (argv.length !== 1) throw new Error('--help cannot be combined');
      return { mode: 'help' };
    }
    if (argument === '--output') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('--output requires a path');
      }
      outputDirectory = path.resolve(process.cwd(), value);
      index += 2;
      continue;
    }
    if (argument === '--generated-at') {
      if (mode !== 'write') {
        throw new Error('--generated-at is only valid with --write');
      }
      const value = argv[index + 1];
      const parsed = Date.parse(value);
      if (!value || !Number.isFinite(parsed)) {
        throw new Error('--generated-at requires an ISO timestamp');
      }
      generatedAt = new Date(parsed).toISOString();
      index += 2;
      continue;
    }
    throw new Error(`unknown argument: ${argument}`);
  }
  if (!mode) throw new Error('first argument must be --write or --verify');
  return { mode, outputDirectory, generatedAt };
}

function helpText() {
  return [
    'RF-W072 building penetration Chromium QA',
    '',
    'Usage:',
    '  node gayax-web/scripts/qa-rf-w072-building-penetration-browser-qa.mjs --write',
    '  node gayax-web/scripts/qa-rf-w072-building-penetration-browser-qa.mjs --verify',
    'Options:',
    '  --write                 Capture isolated :memory: Chromium evidence',
    '  --verify                Read back manifest, hashes, PNGs and report',
    '  --output <path>         Override output directory',
    '  --generated-at <ISO>    Deterministic report timestamp (write only)',
    '  --help                  Show help',
    '',
  ].join('\n');
}

function printReadbackSummary(report, mismatches) {
  const lines = [
    '[rf-w072] readback',
    `status=${report.status}`,
    `captureStatus=${report.captureStatus}`,
    `evidenceGrade=${report.evidenceGrade}`,
    `probes=${report.summary.probes}`,
    `runtimeCaptured=${report.summary.runtimeCaptured}`,
    `targetDrawMatched=${report.summary.targetDrawMatched}`,
    `sourceElevationPreserved=${report.summary.sourceElevationPreserved}`,
    `withinRunPixelStable=${report.summary.withinRunPixelStable}`,
    `targetVisible=${report.summary.targetVisible}`,
    `rayAttributionConfirmed=${report.summary.rayAttributionConfirmed}`,
    `geometryTerrainContact=${report.summary.geometryTerrainContact}`,
    `rawNifBoundaryRecorded=${report.summary.rawNifBoundaryRecorded}`,
    `cleanDiagnostics=${report.summary.cleanDiagnostics}`,
    `visiblePixelsTotal=${report.summary.visiblePixelsTotal}`,
    `contactTrianglesTotal=${report.summary.contactTrianglesTotal}`,
    `productChangesApplied=${report.productChangesApplied}`,
    `mismatches=${mismatches.length}`,
  ];
  return `${lines.join('\n')}\n`;
}

async function runWrite(outputDirectory, generatedAt) {
  assertOutputDirectoryWritable(outputDirectory);
  const w070Report = JSON.parse(
    fs.readFileSync(defaultW070ReportPath, 'utf8'),
  );
  const plan = buildRfW072ProbePlan({ w070Report });
  const oldPackageById = new Map(plan.map((probe) => {
    const packagePath = path.join(
      webRoot,
      'imports',
      'gayax-environment-assets',
      'meshes',
      `${probe.assetId}.json`,
    );
    return [probe.assetId, JSON.parse(fs.readFileSync(packagePath, 'utf8'))];
  }));
  process.stdout.write('[rf-w072] fresh isolated raw NIF audit\n');
  const rawNifAudit = buildFreshRawNifAudit();
  const sourceHashesBefore = sourceHashes();
  const runtime = await createRuntime();
  const browser = await chromium.launch({
    executablePath: RF_W072_CHROME_PATH,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const results = [];
  try {
    for (let index = 0; index < plan.length; index += 1) {
      const probe = plan[index];
      process.stdout.write(
        `[rf-w072] capture ${index + 1}/${plan.length} ${probe.id}\n`,
      );
      const result = await runProbe(
        browser,
        runtime,
        probe,
        index,
        rawNifAudit,
        oldPackageById,
      );
      const requiredChecks = [
        'runtimeCaptured',
        'targetDrawMatched',
        'sourceElevationPreserved',
        'withinRunPixelStable',
        'targetVisible',
        'rayAttributionConfirmed',
        'geometryTerrainContact',
        'rawNifBoundaryRecorded',
        'cameraMatched',
        'movementMatched',
        'stateStable',
        'cleanDiagnostics',
      ];
      const failedChecks = requiredChecks.filter(
        (key) => result.checks[key] !== true,
      );
      if (failedChecks.length > 0) {
        process.stderr.write(
          `[rf-w072] debug ${probe.id} ${JSON.stringify({
            failedChecks,
            checks: result.checks,
            glCapture: result.observed.glCapture,
            environment: result.observed.environment,
            environmentModel: result.observed.environmentModel,
            render: result.observed.render,
            diagnostics: result.observed.diagnostics,
            loopTimings: result.observed.loopTimings,
            frameTimings: result.observed.frameTimings,
            raf: result.observed.raf,
            visibility: result.observed.visibility,
            rayAttribution: result.observed.rayAttribution,
            contactProjection: result.observed.contactProjection,
            contactScreenInfluence:
              result.observed.contactScreenInfluence,
            targetDrawMatch: {
              totalDrawsInspected:
                result.observed.targetDrawMatch.totalDrawsInspected,
              matchedDrawCount:
                result.observed.targetDrawMatch.matchedDrawCount,
              best: result.observed.targetDrawMatch.best,
              drawStates: result.observed.targetDrawMatch.drawStates,
            },
            targetHiddenDrawMatch:
              result.observed.targetHiddenDrawMatch.matchedDrawCount,
            sourceElevation: result.observed.sourceElevation,
            geometry: {
              verticesScanned:
                result.observed.targetGeometry.verticesScanned,
              contactTriangleCount:
                result.observed.targetGeometry.contactTriangleCount,
              minimumTerrainGap:
                result.observed.targetGeometry.minimumTerrainGap,
              maximumTerrainGap:
                result.observed.targetGeometry.maximumTerrainGap,
            },
          })}\n`,
        );
        throw new Error(
          `${probe.id} checks failed: ${failedChecks.join(',')}`,
        );
      }
      results.push(result);
      process.stdout.write(
        `[rf-w072] captured ${probe.id} pixels=`
        + `${result.observed.visibility.changedPixels} rays=`
        + `${result.observed.rayAttribution.targetNearest}/`
        + `${result.observed.rayAttribution.sampledPixels} sha=`
        + `${result.observed.screenshot.sha256}\n`,
      );
    }
    const sourceHashesAfter = sourceHashes();
    assert.equal(
      JSON.stringify(sourceHashesBefore),
      JSON.stringify(sourceHashesAfter),
      'production or imports files changed during capture',
    );
    assert.equal(runtime.serverErrors.length, 0, runtime.serverErrors.join('; '));
    const artifacts = writeArtifacts(outputDirectory, {
      probes: results,
      generatedAt,
      rawNifBoundary: rawNifAudit,
      runtime: {
        dbPath: runtime.dbPath,
        host: runtime.host,
        port: runtime.port,
        chromeExecutable: RF_W072_CHROME_PATH,
        chromeVersion: browser.version(),
        nodeVersion: process.version,
        sourceHashesBefore,
        sourceHashesAfter,
        sourceFilesUnchanged: true,
        serverErrors: runtime.serverErrors,
        freshRawImportTempRootRemoved: rawNifAudit.tempRootRemoved,
      },
    });
    process.stdout.write(
      [
        '[rf-w072] written',
        `output=${path.relative(process.cwd(), outputDirectory).replaceAll('\\', '/')}`,
        `status=${artifacts.report.status}`,
        `captureStatus=${artifacts.report.captureStatus}`,
        `report.sha256=${artifacts.reportSha256}`,
        `markdown.sha256=${artifacts.markdownSha256}`,
        `manifest.sha256=${artifacts.manifestSha256}`,
        '',
      ].join('\n'),
    );
    return 0;
  } finally {
    await browser.close().catch(() => {});
    await runtime.app.close().catch(() => {});
  }
}

async function main(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(argv);
    if (options.mode === 'help') {
      process.stdout.write(helpText());
      return 0;
    }
    if (options.mode === 'write') {
      return await runWrite(options.outputDirectory, options.generatedAt);
    }
    const mismatches = verifyArtifactDirectory(options.outputDirectory);
    const report = JSON.parse(
      fs.readFileSync(
        path.join(options.outputDirectory, REPORT_JSON),
        'utf8',
      ),
    );
    process.stdout.write(printReadbackSummary(report, mismatches));
    return mismatches.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(
      `[rf-w072] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    return 2;
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = await main();
}

export {
  defaultOutputDirectory,
  parseArgs,
};
