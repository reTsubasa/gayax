#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import { PNG } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js';

import {
  RF_W063_CAMERA_TOLERANCE,
  RF_W063_CHROME_PATH,
  RF_W063_FIXED_RAF_MS,
  RF_W063_FIXED_WALL_MS,
  RF_W063_GENERATED_AT,
  RF_W063_MIN_SCREENSHOT_BYTES,
  RF_W063_MATRIX_TOLERANCE,
  RF_W063_OUTPUT_RELATIVE_PATH,
  RF_W063_RAMP_FRAMES,
  RF_W063_SCHEMA,
  RF_W063_VIEWPORT,
  buildCameraInputPlan,
  buildRfW063Manifest,
  buildRfW063ProbePlan,
  buildRfW063Report,
  cameraYawTowardPoint,
  matchCapturedTargetDraws,
  normalizeAngle,
  renderRfW063Markdown,
  sha256,
  validateRfW063Report,
} from '../src/rf-w063-building-terrain-visual-qa.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';

const scriptPath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(scriptPath), '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultOutputDirectory = path.join(
  repoRoot,
  ...RF_W063_OUTPUT_RELATIVE_PATH.split('/'),
);
const defaultW060ReportPath = path.join(
  webRoot,
  'output',
  'rf-w060-building-terrain-state',
  'report.json',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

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

function comparePng(buffers) {
  const decoded = buffers.map((buffer) => PNG.sync.read(buffer));
  const [first, ...rest] = decoded;
  let changedPixels = 0;
  const sampledColors = new Set();
  for (const image of rest) {
    if (image.width !== first.width || image.height !== first.height) {
      return {
        dimensionsEqual: false,
        changedPixels: null,
        changedRatio: null,
        sampledColorCount: sampledColors.size,
      };
    }
  }
  for (let pixel = 0; pixel < first.width * first.height; pixel += 1) {
    const offset = pixel * 4;
    const same = decoded.every((image) => (
      image.data[offset] === first.data[offset]
      && image.data[offset + 1] === first.data[offset + 1]
      && image.data[offset + 2] === first.data[offset + 2]
      && image.data[offset + 3] === first.data[offset + 3]
    ));
    if (!same) changedPixels += 1;
    if (
      pixel % 97 === 0
      && sampledColors.size < 4096
    ) {
      sampledColors.add(
        `${first.data[offset]},${first.data[offset + 1]},`
        + `${first.data[offset + 2]},${first.data[offset + 3]}`,
      );
    }
  }
  return {
    dimensionsEqual: true,
    changedPixels,
    changedRatio: round(changedPixels / (first.width * first.height), 6),
    sampledColorCount: sampledColors.size,
  };
}

function createDeterministicRandom() {
  let state = 0x063170;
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
      username: `rfw063p${suffix}`,
      displayName: `穿模取证${suffix}`,
      password: 'RFW063-qa-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `建筑观察${suffix}`,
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
    };
    window.__rfW063Raf = state;
    const step = 1000 / 60;
    window.requestAnimationFrame = (callback) => nativeRaf((nativeTimestamp) => {
      const loading = document.querySelector('#gameLoading');
      const view = document.querySelector('#gameView');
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

    function getState(gl) {
      let state = stateByContext.get(gl);
      if (state) return state;
      contextSequence += 1;
      state = {
        contextId: contextSequence,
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
        frame: 0,
        draws: [],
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
      if (!proto || proto.__rfW063GlPatched) continue;
      Object.defineProperty(proto, '__rfW063GlPatched', {
        value: true,
        configurable: false,
      });
      const getUniformLocation = proto.getUniformLocation;
      proto.getUniformLocation = function patchedGetUniformLocation(
        program,
        name,
      ) {
        const location = getUniformLocation.call(this, program, name);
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
        const name = state.currentProgram
          ? state.programUniforms.get(state.currentProgram)?.get(location)
          : null;
        if (
          name
          && Array.isArray(data)
          || (
            name
            && ArrayBuffer.isView(data)
          )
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
        if (capability === this.CULL_FACE) state.cullFaceEnabled = true;
        if (capability === this.DEPTH_TEST) state.depthTestEnabled = true;
        if (capability === this.BLEND) state.blendEnabled = true;
        return enable.call(this, capability);
      };
      const disable = proto.disable;
      proto.disable = function patchedDisable(capability) {
        const state = getState(this);
        if (capability === this.CULL_FACE) state.cullFaceEnabled = false;
        if (capability === this.DEPTH_TEST) state.depthTestEnabled = false;
        if (capability === this.BLEND) state.blendEnabled = false;
        return disable.call(this, capability);
      };
      const depthFunc = proto.depthFunc;
      proto.depthFunc = function patchedDepthFunc(func) {
        getState(this).depthFunc = Number(func);
        return depthFunc.call(this, func);
      };
      const depthMask = proto.depthMask;
      proto.depthMask = function patchedDepthMask(flag) {
        getState(this).depthMask = Boolean(flag);
        return depthMask.call(this, flag);
      };
      const clear = proto.clear;
      proto.clear = function patchedClear(mask) {
        const state = getState(this);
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
        if (state.currentModelMatrix) {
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
          });
        }
        return drawElements.call(this, mode, count, type, offset);
      };
    }

    window.__rfW063ResetGlCapture = () => {
      for (const { state } of contexts) {
        state.frame = 0;
        state.draws = [];
      }
      return contexts.length;
    };

    window.__rfW063ReadGlCapture = () => {
      const allDraws = contexts.flatMap(({ state }) => state.draws);
      const latestFrame = contexts.reduce(
        (maximum, { state }) => Math.max(maximum, state.frame),
        0,
      );
      const snapshotFrame = Math.max(0, latestFrame - 1);
      const frameDraws = allDraws
        .filter((draw) => draw.frame === snapshotFrame)
        .sort((left, right) => left.contextId - right.contextId);
      return {
        contextCount: contexts.length,
        latestFrame,
        snapshotFrame,
        storedDrawCount: allDraws.length,
        frameDrawCount: frameDraws.length,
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
  }, { expected: desired, tolerance: RF_W063_CAMERA_TOLERANCE }, {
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
    RF_W063_VIEWPORT,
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
    yawError > RF_W063_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W063_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `${probe.id} drag mismatch: yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    probe.cameraRequest,
    RF_W063_VIEWPORT,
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
  await page.evaluate(() => window.__rfW063ResetGlCapture?.());
  await page.evaluate(({ fixedMs, rampFrames }) => {
    const state = window.__rfW063Raf;
    if (!state) throw new Error('rAF state missing');
    const step = 1000 / 60;
    state.synthetic = fixedMs - rampFrames * step;
    state.fixedTimestamp = fixedMs;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedMs: RF_W063_FIXED_RAF_MS,
    rampFrames: RF_W063_RAMP_FRAMES,
  });
  await page.waitForFunction(({ fixedMs }) => (
    window.__rfW063Raf?.mode === 'frozen'
    && window.__rfW063Raf?.fixedTimestamp === fixedMs
    && window.__rfW063Raf?.frozenFrames >= 8
  ), { fixedMs: RF_W063_FIXED_RAF_MS }, {
    timeout: 30_000,
    polling: 100,
  });
  await page.waitForFunction(() => (
    (window.__rfW063Raf?.frozenFrames ?? 0) >= 16
  ), null, {
    timeout: 15_000,
    polling: 100,
  });
  await page.waitForTimeout(300);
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
      raf: window.__rfW063Raf ? { ...window.__rfW063Raf } : null,
      glCapture: window.__rfW063ReadGlCapture?.() ?? null,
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

async function captureCanvasScreenshot(page) {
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
    const previous = window.__rfW063OverlayGuard;
    previous?.observer?.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__rfW063OverlayGuard = guard;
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
  const first = await page.screenshot({ type: 'png', fullPage: false });
  await page.waitForTimeout(250);
  const second = await page.screenshot({ type: 'png', fullPage: false });
  const dimensions = pngDimensions(first);
  assert.deepEqual(dimensions, {
    width: RF_W063_VIEWPORT.width,
    height: RF_W063_VIEWPORT.height,
  });
  assert.ok(first.length >= RF_W063_MIN_SCREENSHOT_BYTES);
  const diff = comparePng([first, second]);
  assert.equal(diff.dimensionsEqual, true);
  assert.equal(diff.changedPixels, 0, 'frozen frame screenshots differ');
  assert.ok(diff.sampledColorCount > 1, 'frozen screenshot is monochrome');
  return {
    buffer: first,
    overlayState,
    screenshot: {
      width: dimensions.width,
      height: dimensions.height,
      bytes: first.length,
      sha256: sha256(first),
      sampledColorCount: diff.sampledColorCount,
    },
    withinRunPixelDiff: diff,
  };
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
      <= RF_W063_CAMERA_TOLERANCE.yaw
    && Math.abs(camera.pitch - probe.cameraRequest.pitch)
      <= RF_W063_CAMERA_TOLERANCE.pitch
    && Math.abs(camera.distance - probe.cameraRequest.distance)
      <= RF_W063_CAMERA_TOLERANCE.distance
  );
}

function movementMatches(probe, movement) {
  if (!movement) return false;
  return Math.hypot(
    movement.authoritativeX - probe.observer.x,
    movement.authoritativeY - probe.observer.y,
  ) <= RF_W063_CAMERA_TOLERANCE.position;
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

async function runProbe(browser, runtime, probe, index) {
  const { app, baseUrl, serverErrors } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createFixedIdentity(app, baseUrl, probe, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W063_VIEWPORT.width,
      height: RF_W063_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W063_VIEWPORT.deviceScaleFactor,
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

    const stateBefore = await readCaptureState(page);
    await page.waitForTimeout(300);
    const stateAfterWait = await readCaptureState(page);
    const screenshotCapture = await captureCanvasScreenshot(page);
    const stateAfterShot = await readCaptureState(page);
    const probeServerErrors = serverErrors.slice(serverErrorStart);
    const compactDiagnosticsResult = compactDiagnostics(
      diagnostics,
      capture,
      probeServerErrors,
    );
    const targetDrawMatch = matchCapturedTargetDraws(
      stateAfterWait.glCapture?.draws ?? [],
      probe.expectedModelMatrix,
      RF_W063_MATRIX_TOLERANCE,
    );
    const model = stateAfterWait.environmentModels?.[probe.assetId] ?? null;
    const targetByAsset = Number(
      stateAfterWait.environment?.byAsset?.[probe.assetId] || 0,
    );
    const bestTranslation = targetDrawMatch.best?.translation ?? null;
    const sourceElevationError = bestTranslation
      ? Math.abs(
        Number(bestTranslation[1])
        - Number(probe.record.elevationWorld),
      )
      : null;
    const stateStable = {
      cameraBeforeAfterWait: JSON.stringify(
        compactCamera(stateBefore.camera),
      ) === JSON.stringify(compactCamera(stateAfterWait.camera)),
      cameraBeforeAfterShot: JSON.stringify(
        compactCamera(stateAfterWait.camera),
      ) === JSON.stringify(compactCamera(stateAfterShot.camera)),
      movementBeforeAfterWait: JSON.stringify(
        compactMovement(stateBefore.movement),
      ) === JSON.stringify(compactMovement(stateAfterWait.movement)),
      movementBeforeAfterShot: JSON.stringify(
        compactMovement(stateAfterWait.movement),
      ) === JSON.stringify(compactMovement(stateAfterShot.movement)),
    };
    const checks = {
      runtimeCaptured: (
        stateAfterWait.worldName === WORLDS.get(probe.zoneId).name
        && stateAfterWait.errorHidden === true
        && stateAfterWait.errorText === ''
        && model?.status === 'ready'
        && model?.hasGpu === true
        && (model?.error ?? null) === null
        && targetByAsset > 0
        && Number(stateAfterWait.glCapture?.latestFrame) >= 2
        && Number(stateAfterWait.glCapture?.frameDrawCount) > 0
        && stateAfterWait.raf?.mode === 'frozen'
        && stateAfterWait.raf?.fixedTimestamp === RF_W063_FIXED_RAF_MS
      ),
      targetDrawMatched: (
        targetDrawMatch.matchedDrawCount > 0
        && targetDrawMatch.best?.matrixMaxAbsError
          <= RF_W063_MATRIX_TOLERANCE
      ),
      sourceElevationPreserved: (
        sourceElevationError !== null
        && sourceElevationError <= RF_W063_MATRIX_TOLERANCE
        && probe.expectedPlacement.terrainAnchored === false
        && probe.expectedPlacement.elevationAuthoritative === true
        && probe.expectedPlacement.groundOffset === 0
      ),
      withinRunPixelStable: (
        screenshotCapture.withinRunPixelDiff.dimensionsEqual === true
        && screenshotCapture.withinRunPixelDiff.changedPixels === 0
        && screenshotCapture.withinRunPixelDiff.sampledColorCount > 1
        && screenshotCapture.screenshot.width === RF_W063_VIEWPORT.width
        && screenshotCapture.screenshot.height === RF_W063_VIEWPORT.height
      ),
      cameraMatched: cameraMatches(probe, stateAfterWait.camera),
      movementMatched: movementMatches(probe, stateAfterWait.movement),
      stateStable: Object.values(stateStable).every(Boolean),
      cleanDiagnostics: diagnosticsClean(compactDiagnosticsResult),
    };
    const observed = {
      worldId: probe.zoneId,
      worldName: stateAfterWait.worldName,
      fixture: identity.fixture,
      cameraSetup,
      camera: compactCamera(stateAfterWait.camera),
      movement: compactMovement(stateAfterWait.movement),
      environment: {
        total: stateAfterWait.environment?.total,
        real: stateAfterWait.environment?.real,
        loading: stateAfterWait.environment?.loading,
        culled: stateAfterWait.environment?.culled,
        drawCalls: stateAfterWait.environment?.drawCalls,
        targetByAsset,
        errors: stateAfterWait.environment?.errors ?? {},
        skipReasons: stateAfterWait.environment?.skipReasons ?? {},
      },
      environmentModel: compactEnvironmentModel(model),
      vegetation: {
        loading: stateAfterWait.vegetation?.loading,
        errors: stateAfterWait.vegetation?.errors ?? {},
      },
      scatter: {
        loading: stateAfterWait.scatter?.loading,
        errors: stateAfterWait.scatter?.errors ?? {},
      },
      render: stateAfterWait.render
        ? {
          total: stateAfterWait.render.total,
          real: stateAfterWait.render.real,
          fallback: stateAfterWait.render.fallback,
          loading: stateAfterWait.render.loading,
          errors: stateAfterWait.render.errors ?? {},
        }
        : null,
      scheduler: compactScheduler(stateAfterWait.scheduler),
      raf: compactRaf(stateAfterWait.raf),
      canvas: stateAfterWait.canvas,
      viewport: stateAfterWait.viewport,
      glCapture: {
        contextCount: stateAfterWait.glCapture?.contextCount,
        latestFrame: stateAfterWait.glCapture?.latestFrame,
        snapshotFrame: stateAfterWait.glCapture?.snapshotFrame,
        storedDrawCount: stateAfterWait.glCapture?.storedDrawCount,
        frameDrawCount: stateAfterWait.glCapture?.frameDrawCount,
      },
      targetDrawMatch,
      sourceElevation: {
        expectedWorldY: probe.record.elevationWorld,
        observedWorldY: bestTranslation ? bestTranslation[1] : null,
        absoluteError: roundNullable(sourceElevationError, 9),
        placement: probe.expectedPlacement,
      },
      stateStable,
      overlayState: screenshotCapture.overlayState,
      withinRunPixelDiff: screenshotCapture.withinRunPixelDiff,
      diagnostics: compactDiagnosticsResult,
      screenshot: {
        path: probe.screenshot,
        ...screenshotCapture.screenshot,
      },
    };
    const classification = {
      status: 'browser-frame-captured-original-arbitration-open',
      ruleDisposition:
        'e172-source-elevation-and-static-matrix-preserved',
      visualDefectStatus: 'open-original-same-view-oracle',
      confirmedVisibleDefect: false,
      originalParityClaimed: false,
      productChangesAuthorized: false,
      evidenceGrade: 'C-browser-frame-not-original-proof',
      openReason:
        '固定帧确认真实 GPU 绘制、源高程 uModel 与 cull/depth 原值；'
        + '未取得原版同机位渲染或 D3D8 状态捕获，不能判定地形遮挡是原版行为'
        + '还是 Web 可见缺陷，不授权任何偏移、缩放、隐藏或默认状态修改。',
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
        w060Screen: probe.w060Screen,
      },
      observed,
      checks,
      classification,
      screenshotBuffer: screenshotCapture.buffer,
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
    now: () => RF_W063_FIXED_WALL_MS,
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

function hashFile(filePath) {
  return sha256(fs.readFileSync(filePath));
}

function sourceHashes() {
  const paths = {
    worldRenderer: 'public/world-renderer.js',
    environmentMesh: 'src/environment-mesh.js',
    nifFormat: 'src/nif-format.js',
    server: 'src/server.js',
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
}) {
  assertOutputDirectoryWritable(outputDirectory);
  const report = buildRfW063Report({
    probes: probes.map((probe) => {
      const copy = { ...probe };
      delete copy.screenshotBuffer;
      return copy;
    }),
    generatedAt,
    runtime,
  });
  const validation = validateRfW063Report(report);
  if (!validation.valid) {
    throw new Error(
      `report invariant failure: ${validation.failures.join(',')}`,
    );
  }
  const reportJsonText = `${JSON.stringify(report, null, 2)}\n`;
  const reportMarkdownText = renderRfW063Markdown(report);
  const files = {
    [REPORT_JSON]: Buffer.from(reportJsonText, 'utf8'),
    [REPORT_MARKDOWN]: Buffer.from(reportMarkdownText, 'utf8'),
  };
  for (const probe of probes) {
    assert.ok(Buffer.isBuffer(probe.screenshotBuffer));
    files[probe.observed.screenshot.path] = probe.screenshotBuffer;
  }
  const manifest = buildRfW063Manifest({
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
  if (manifest.schema !== 'gayax-rf-w063-building-terrain-visual-manifest-v1') {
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
        dimensions.width !== RF_W063_VIEWPORT.width
        || dimensions.height !== RF_W063_VIEWPORT.height
      ) {
        mismatches.push({ code: 'png-dimensions', path: entry.name });
      }
    }
  }
  const reportValidation = validateRfW063Report(report);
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
    const screenshotName = probe.observed?.screenshot?.path;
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
      if (sha256(buffer) !== probe.observed.screenshot.sha256) {
        mismatches.push({
          code: 'report-screenshot-sha256-mismatch',
          path: screenshotName,
        });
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
      generatedAt: RF_W063_GENERATED_AT,
    };
  }
  let mode = null;
  let outputDirectory = defaultOutputDirectory;
  let generatedAt = RF_W063_GENERATED_AT;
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
    'RF-W063 building/terrain fixed-camera Chromium QA',
    '',
    'Usage:',
    '  node gayax-web/scripts/qa-rf-w063-building-terrain-visual-qa.mjs --write',
    '  node gayax-web/scripts/qa-rf-w063-building-terrain-visual-qa.mjs --verify',
    'Options:',
    '  --write                 Capture isolated :memory: Chromium evidence',
    '  --verify                Read back manifest, hashes, PNGs and report',
    `  --output <path>         Override output directory`,
    `  --generated-at <ISO>    Deterministic report timestamp (write only)`,
    '  --help                  Show help',
    '',
  ].join('\n');
}

function printReadbackSummary(report, mismatches) {
  const lines = [
    '[rf-w063] readback',
    `status=${report.status}`,
    `evidenceGrade=${report.evidenceGrade}`,
    `probes=${report.summary.probes}`,
    `runtimeCaptured=${report.summary.runtimeCaptured}`,
    `targetDrawMatched=${report.summary.targetDrawMatched}`,
    `sourceElevationPreserved=${report.summary.sourceElevationPreserved}`,
    `withinRunPixelStable=${report.summary.withinRunPixelStable}`,
    `cleanDiagnostics=${report.summary.cleanDiagnostics}`,
    `productChangesApplied=${report.productChangesApplied}`,
    `mismatches=${mismatches.length}`,
  ];
  return `${lines.join('\n')}\n`;
}

async function runWrite(outputDirectory, generatedAt) {
  assertOutputDirectoryWritable(outputDirectory);
  const w060Report = JSON.parse(
    fs.readFileSync(defaultW060ReportPath, 'utf8'),
  );
  const plan = buildRfW063ProbePlan({ w060Report });
  const sourceHashesBefore = sourceHashes();
  const runtime = await createRuntime();
  const browser = await chromium.launch({
    executablePath: RF_W063_CHROME_PATH,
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
        `[rf-w063] capture ${index + 1}/${plan.length} ${probe.id}\n`,
      );
      const result = await runProbe(browser, runtime, probe, index);
      if (!Object.values(result.checks).every((value) => value === true)) {
        process.stderr.write(
          `[rf-w063] debug ${probe.id} ${JSON.stringify({
            checks: result.checks,
            glCapture: result.observed.glCapture,
            environmentModel: result.observed.environmentModel,
            environment: result.observed.environment,
            targetDrawMatch: {
              totalDrawsInspected:
                result.observed.targetDrawMatch.totalDrawsInspected,
              matchedDrawCount:
                result.observed.targetDrawMatch.matchedDrawCount,
              best: result.observed.targetDrawMatch.best,
              drawStates: result.observed.targetDrawMatch.drawStates,
            },
            sourceElevation: result.observed.sourceElevation,
          })}\n`,
        );
      }
      assert.equal(
        Object.values(result.checks).every((value) => value === true),
        true,
        `${probe.id} checks failed: ${JSON.stringify(result.checks)}`,
      );
      results.push(result);
      process.stdout.write(
        `[rf-w063] captured ${probe.id} `
        + `${result.observed.screenshot.sha256}\n`,
      );
    }
    const sourceHashesAfter = sourceHashes();
    assert.equal(
      JSON.stringify(sourceHashesBefore),
      JSON.stringify(sourceHashesAfter),
      'production source files changed during capture',
    );
    assert.equal(runtime.serverErrors.length, 0, runtime.serverErrors.join('; '));
    const artifacts = writeArtifacts(outputDirectory, {
      probes: results,
      generatedAt,
      runtime: {
        dbPath: runtime.dbPath,
        host: runtime.host,
        port: runtime.port,
        chromeExecutable: RF_W063_CHROME_PATH,
        chromeVersion: browser.version(),
        nodeVersion: process.version,
        sourceHashesBefore,
        sourceHashesAfter,
        sourceFilesUnchanged: true,
        serverErrors: runtime.serverErrors,
      },
    });
    process.stdout.write(
      [
        '[rf-w063] written',
        `output=${path.relative(process.cwd(), outputDirectory).replaceAll('\\', '/')}`,
        `status=${artifacts.report.status}`,
        `report.sha256=${artifacts.reportSha256}`,
        `markdown.sha256=${artifacts.markdownSha256}`,
        `manifest.sha256=${artifacts.manifestSha256}`,
        '',
      ].join('\n'),
    );
    return 1;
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
      `[rf-w063] ERROR: ${error?.stack || error?.message || error}\n`,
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
  RF_W063_SCHEMA,
  defaultOutputDirectory,
  parseArgs,
};
