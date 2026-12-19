#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import {
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY,
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
  BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
  BASE_ONLY_CODE2_SUPPORT_MODE,
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  BASE_ONLY_CODE2_SUPPORT_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_SOURCE,
  baseOnlyCode2TerrainAuthorityCapability,
} from '../public/terrain-collision.js';
import {
  applyBaseOnlyCode2SupportGate,
  resolveBaseOnlyCode2Support,
} from '../public/predicted-movement.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  WORLD_JUMP_GRAVITY,
  WORLD_JUMP_INITIAL_SPEED_AT_100,
  resolveBaseOnlySupportState,
} from '../src/jump-physics.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import {
  WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
  resolveMoveSpeedProfile,
} from '../src/movement.js';
import { createApplication } from '../src/server.js';
import { getTerrain, terrainCollisionSnapshot } from '../src/terrain.js';
import {
  ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
  resolveTerrainSupportState,
} from '../src/terrain-height.js';
import { WORLDS } from '../src/worlds.js';
import {
  verifyRfW038ArtifactDirectory,
} from './verify-rf-w038-base-only-code2-authority.mjs';

export const RF_W038_SCHEMA =
  'gayax-rf-w038-base-only-code2-authority-report-v1';
export const RF_W038_MATRIX_SCHEMA =
  'gayax-rf-w038-active-zone-entry-matrix-v1';
export const RF_W038_BROWSER_SCHEMA =
  'gayax-rf-w038-base-only-code2-browser-witness-v1';
export const RF_W038_MANIFEST_SCHEMA =
  'gayax-rf-w038-base-only-code2-authority-manifest-v1';
export const RF_W038_FAILURE_SCHEMA =
  'gayax-rf-w038-browser-failure-v1';
export const RF_W038_WORK_ITEM = 'RF-W038';
export const RF_W038_ISSUE = '#117';
export const RF_W038_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W038_STATUS =
  'base-only-code2-authority-integrated-with-browser-evidence-and-open-residuals';
export const RF_W038_RELEASE_MAPPING = Object.freeze({
  status: 'integrated',
  version: '0.4.12',
  changeId: 'V052-01',
  requirement:
    '已由 root 映射为 v0.4.12 / V052-01，并同步 package、release-map、CHANGELOG 与发布追溯测试。',
});
export const RF_W038_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W038_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W038_FIXED_RAF_TIMESTAMP = 160_000;
export const RF_W038_RAMP_FRAMES = 24;
export const RF_W038_WARM_FRAMES = 45;
export const RF_W038_PRE_WARM_RAF_TIMESTAMP = 170_000;
export const RF_W038_FIXED_WALL_MS = Date.UTC(2026, 11, 19, 0, 0, 0);
export const RF_W038_SERVER_RANDOM_SEED = 0x038c0de2;
export const RF_W038_MINIMUM_SCREENSHOT_BYTES = 50_000;
export const RF_W038_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone299-slope',
    zoneId: '299',
    position: Object.freeze({ x: 18967, y: 8378 }),
    expectedGround: 392.87676800000156,
    terrainAvailable: true,
    kind: 'outdoor',
    screenshot: 'zone299-slope-code2.png',
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone199-bridge',
    zoneId: '199',
    position: Object.freeze({ x: 4739.8, y: 13258.1 }),
    expectedGround: -1.4119907840000452,
    terrainAvailable: true,
    kind: 'outdoor',
    screenshot: 'zone199-bridge-code2.png',
    targetInstanceId: '199:z101:414',
    targetAssetId: 'building-ge-bridge05',
    cameraRequest: Object.freeze({
      yaw: -2.3123257401402455,
      yawRadians: -2.3123257401402455,
      pitch: 0.12,
      distance: 60,
    }),
  }),
  Object.freeze({
    id: 'zone131-interior',
    zoneId: '131',
    position: Object.freeze({ x: 3328, y: 1352 }),
    expectedGround: -146.9,
    terrainAvailable: true,
    kind: 'interior',
    screenshot: 'zone131-interior-code2.png',
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone410-outdoor',
    zoneId: '410',
    position: Object.freeze({ x: 2500, y: 2500 }),
    expectedGround: 0,
    terrainAvailable: true,
    kind: 'outdoor',
    screenshot: 'zone410-outdoor-code2.png',
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
  }),
  Object.freeze({
    id: 'zone120-missing-failclosed',
    zoneId: '120',
    position: Object.freeze({ x: 585, y: 1890 }),
    expectedGround: null,
    terrainAvailable: false,
    kind: 'interior-missing',
    screenshot: 'zone120-missing-failclosed.png',
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
  }),
]);
export const RF_W038_EXPECTED_FILES = Object.freeze([
  'matrix.json',
  'browser-witness.json',
  'report.json',
  'report.md',
  'zone299-slope-code2.png',
  'zone199-bridge-code2.png',
  'zone131-interior-code2.png',
  'zone410-outdoor-code2.png',
  'zone120-missing-failclosed.png',
  'manifest.json',
]);
export const RF_W038_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.01,
});
export const RF_W038_ACTIVE_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '520', '599',
]);
export const RF_W038_PRESENT_ZONE_IDS = Object.freeze([
  '121', '122', '131', '199', '221', '222', '299',
  '321', '322', '399', '410', '499', '599',
]);
export const RF_W038_MISSING_ZONE_IDS = Object.freeze([
  '120', '220', '320', '520',
]);
export const RF_W038_OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
export const RF_W038_WITNESSES = Object.freeze([
  Object.freeze({ zoneId: '121', x: 2590, y: 3625, expectedGround: -45 }),
  Object.freeze({ zoneId: '122', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '131', x: 3328, y: 1352, expectedGround: -146.9 }),
  Object.freeze({ zoneId: '199', x: 7655, y: 15000, expectedGround: 47.4279999999997 }),
  Object.freeze({ zoneId: '221', x: 1942.75, y: 4541.08, expectedGround: -103.883632 }),
  Object.freeze({ zoneId: '222', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '299', x: 10000, y: 3500, expectedGround: -3.1 }),
  Object.freeze({ zoneId: '321', x: 4611.5, y: 1814.301, expectedGround: 240.05 }),
  Object.freeze({ zoneId: '322', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '399', x: 2500, y: 5000, expectedGround: 468.3 }),
  Object.freeze({ zoneId: '410', x: 2500, y: 2500, expectedGround: 0 }),
  Object.freeze({ zoneId: '499', x: 15028, y: 12585, expectedGround: 367.505984 }),
  Object.freeze({ zoneId: '599', x: 7480, y: 5000, expectedGround: 259.1200000000008 }),
]);
export const RF_W038_MISSING_WITNESSES = Object.freeze([
  Object.freeze({ zoneId: '120', x: 585, y: 1890 }),
  Object.freeze({ zoneId: '220', x: 1482.5, y: 3542.9 }),
  Object.freeze({ zoneId: '320', x: 2325, y: 3040 }),
  Object.freeze({ zoneId: '520', x: 637, y: 1886 }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w038-base-only-code2-authority',
);
const failureArtifactPath = path.join(
  projectRoot,
  'output',
  'rf-w038-browser-failure.json',
);
const STORAGE_KEY = 'gayax-web-session-v1';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const RESIDUAL_IDS = Object.freeze(
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map((entry) => entry.id),
);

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

function residualIds(result) {
  return (result?.residuals ?? []).map((entry) => (
    typeof entry === 'string' ? entry : entry.id
  ));
}

function compactSupportResult(result) {
  const state = result?.state ?? null;
  return {
    schema: result?.schema ?? null,
    source: result?.source ?? null,
    functionAddress: result?.functionAddress ?? null,
    scope: result?.scope ?? null,
    terrainAvailable: result?.terrainAvailable === true,
    coordinates: result?.coordinates ?? null,
    radiusClient: result?.radiusClient ?? null,
    mode: result?.mode ?? null,
    returnCode: result?.returnCode ?? null,
    returnCodeMeaning: result?.returnCodeMeaning ?? null,
    supported: result?.supported === true,
    usedCode2: result?.usedCode2 === true,
    appliedToMovement: result?.appliedToMovement === true,
    appliedAuxiliaryOrCollision:
      result?.appliedAuxiliaryOrCollision === true,
    baseGround: result?.baseGround ?? null,
    baseHeightWorld: result?.baseHeightWorld ?? null,
    appliedBaseHeightWorld: result?.appliedBaseHeightWorld ?? null,
    fallbackGround: result?.fallbackGround ?? null,
    ground: result?.ground ?? null,
    blocker: result?.blocker ?? null,
    reason: result?.reason ?? null,
    residualIds: residualIds(result),
    collisionCalls: state?.collision
      ? {
          preliminary: state.collision.preliminary?.called === true,
          primary: state.collision.primary?.called === true,
          spatial: state.collision.spatial?.called === true,
          secondary: state.collision.secondary?.called === true,
        }
      : null,
    sentinelRestored: state?.sentinel
      ? state.sentinel.restored === true
      : null,
    propagateRestored: state?.propagate
      ? state.propagate.restored === true
      : null,
  };
}

function cloneState(value) {
  return JSON.parse(JSON.stringify(value));
}

function canonicalCode2SupportState({
  x,
  y,
  z,
  radiusClient = BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
}) {
  const terrain = getTerrain('299');
  const state = resolveTerrainSupportState({
    terrain,
    xClient:
      x * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    yClient:
      y * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    zClient:
      z * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    radius: radiusClient,
    mode: BASE_ONLY_CODE2_SUPPORT_MODE,
  });
  assert.equal(state.supported, true, 'canonical state 必须 supported');
  return cloneState(state);
}

function buildSupportStateConsistencyCases({
  x,
  y,
  z,
  baseHeight,
  canonical,
}) {
  const definitions = [
    [
      'support-state-return-code-meaning-mismatch',
      'return-code-meaning-mismatch',
      'support-state-return-code-meaning-mismatch',
      (state) => {
        state.returnCodeMeaning = 'forged-return-code-meaning';
      },
    ],
    [
      'nested-return-code-mismatch',
      'nested canonical returnCode 被伪造成 3',
      'return-code-not-2',
      (state, original) => {
        original.returnCode = 3;
      },
    ],
    [
      'branch-mismatch',
      'wrapper branch 被伪造成 collision-support',
      'support-state-branch-mismatch',
      (state) => {
        state.branch = 'collision-support';
      },
    ],
    [
      'nested-branch-mismatch',
      'nested canonical branch 被伪造成 collision-support',
      'support-state-branch-mismatch',
      (state, original) => {
        original.branch = 'collision-support';
      },
    ],
    [
      'source-mismatch',
      'source 被伪造',
      'support-state-source-mismatch',
      (state) => {
        state.source = 'forged-source';
      },
    ],
    [
      'function-address-mismatch',
      'functionAddress 被伪造',
      'support-state-function-address-mismatch',
      (state) => {
        state.functionAddress = '0xdeadbeef';
      },
    ],
    [
      'radius-mismatch',
      'radius 被伪造成 200',
      'support-state-radius-mismatch',
      (state) => {
        state.radius = 200;
      },
    ],
    [
      'mode-mismatch',
      'mode 被伪造成 3',
      'support-state-mode-mismatch',
      (state) => {
        state.mode = 3;
      },
    ],
    [
      'z-mismatch',
      'canonical z 被伪造',
      'support-state-z-mismatch',
      (state) => {
        state.z += 1;
      },
    ],
    [
      'coordinates-missing',
      'wrapper coordinates 缺失',
      'support-state-coordinate-missing',
      (state) => {
        delete state.coordinates;
      },
    ],
    [
      'coordinate-alias-mismatch',
      'wrapper xWorld alias 与 canonical 坐标不一致',
      'support-state-coordinate-mismatch',
      (state) => {
        state.xWorld += 1;
      },
    ],
    [
      'nested-coordinate-mismatch',
      'nested canonical 坐标与输入不一致',
      'support-state-coordinate-mismatch',
      (state, original) => {
        original.coordinates.x += 1;
      },
    ],
    [
      'base-height-world-missing',
      'wrapper baseHeightWorld 缺失',
      'support-state-base-height-missing',
      (state) => {
        delete state.baseHeightWorld;
      },
    ],
    [
      'base-height-client-mismatch',
      'wrapper baseHeightClient 被伪造',
      'support-base-height-mismatch',
      (state) => {
        state.baseHeightClient += 1;
      },
    ],
    [
      'base-height-wrapper-mismatch',
      'wrapper baseHeight 与 baseHeightWorld 不一致',
      'support-base-height-mismatch',
      (state) => {
        state.baseHeight += 1;
      },
    ],
    [
      'base-height-nested-mismatch',
      'nested canonical baseHeight 被伪造',
      'support-base-height-mismatch',
      (state, original) => {
        original.baseHeight += 1;
      },
    ],
    [
      'reference-z-original-mismatch',
      'referenceZOriginal 被伪造成 999999',
      'support-state-reference-mismatch',
      (state) => {
        state.referenceZOriginal = 999999;
      },
    ],
    [
      'reference-z-mismatch',
      'referenceZ 被伪造',
      'support-state-reference-mismatch',
      (state) => {
        state.referenceZ += 1;
      },
    ],
    [
      'base-delta-mismatch',
      'baseDelta 被伪造',
      'support-state-base-delta-mismatch',
      (state) => {
        state.baseDelta += 1;
      },
    ],
    [
      'support-height-client-mismatch',
      'supportHeightClient 被伪造',
      'code2-support-height-mismatch',
      (state) => {
        state.supportHeightClient += 1;
      },
    ],
    [
      'support-height-world-mismatch',
      'supportHeightWorld 被伪造',
      'code2-support-height-mismatch',
      (state) => {
        state.supportHeightWorld += 1;
      },
    ],
    [
      'factor-mismatch',
      'code 2 factor 必须为 null',
      'support-state-factor-mismatch',
      (state) => {
        state.factor = 0.8;
      },
    ],
    [
      'auxiliaries-called-mismatch',
      'auxiliariesCalled 被伪造成 true',
      'support-state-auxiliary-mismatch',
      (state) => {
        state.auxiliariesCalled = true;
      },
    ],
    [
      'auxiliary-used-mismatch',
      'auxiliary.usedFirst 被伪造成 true',
      'support-state-auxiliary-mismatch',
      (state) => {
        state.auxiliary.usedFirst = true;
      },
    ],
    [
      'collision-queries-called-mismatch',
      'collisionQueriesCalled 被伪造成 true',
      'support-state-collision-mismatch',
      (state) => {
        state.collisionQueriesCalled = true;
      },
    ],
    [
      'collision-called-mismatch',
      'collision.preliminary.called 被伪造成 true',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.preliminary.called = true;
      },
    ],
    [
      'collision-hit-mismatch',
      'collision.primary.hit 被伪造成 true',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.primary.hit = true;
      },
    ],
    [
      'collision-support-mismatch',
      'collision.hasSupport 被伪造成 true',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.hasSupport = true;
      },
    ],
    [
      'query-order-mismatch',
      'queryOrder 被注入 spatial',
      'support-state-query-order-mismatch',
      (state) => {
        state.queryOrder.push('spatial');
      },
    ],
    [
      'propagate-mismatch',
      'propagate 被伪造成修改节点模式',
      'support-state-propagate-mismatch',
      (state) => {
        state.propagate.setMode = 4;
      },
    ],
    [
      'sentinel-mismatch',
      'sentinel.restored 被伪造成 false',
      'support-state-sentinel-mismatch',
      (state) => {
        state.sentinel.restored = false;
      },
    ],
    [
      'nested-state-missing',
      'nested canonical state 缺失',
      'support-state-canonical-missing',
      (state) => {
        delete state.state;
      },
    ],
  ];

  const input = {
    terrain: getTerrain('299'),
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  };
  const cases = definitions.map(([
    id,
    description,
    expectedBlocker,
    mutate,
  ]) => {
    const state = cloneState(canonical);
    mutate(state, state.state);
    const result = applyBaseOnlyCode2SupportGate(input, state);
    const compact = compactSupportResult(result);
    return {
      id,
      description,
      expectedBlocker,
      actualBlocker: compact.blocker?.code ?? null,
      blocker: compact.blocker,
      usedCode2: compact.usedCode2,
      appliedToMovement: compact.appliedToMovement,
      appliedAuxiliaryOrCollision:
        compact.appliedAuxiliaryOrCollision,
      appliedBaseHeightWorld: compact.appliedBaseHeightWorld,
      ground: compact.ground,
      passed: (
        compact.usedCode2 === false
        && compact.appliedToMovement === false
        && compact.appliedAuxiliaryOrCollision === false
        && compact.appliedBaseHeightWorld === null
        && compact.ground === 21
        && compact.blocker?.code === expectedBlocker
      ),
    };
  });

  const elevatedZ = baseHeight + 500;
  const distanceState = canonicalCode2SupportState({
    x,
    y,
    z: elevatedZ,
  });
  for (const state of [distanceState, distanceState.state]) {
    state.returnCode = 2;
    state.returnCodeMeaning = 'terrain-base-height';
    state.branch = 'terrain-base-height';
    state.supportHeight =
      baseHeight
      * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  }
  distanceState.supportHeightClient = distanceState.supportHeight;
  distanceState.supportHeightWorld = baseHeight;
  const distanceResult = applyBaseOnlyCode2SupportGate({
    ...input,
    z: elevatedZ,
  }, distanceState);
  const distanceCompact = compactSupportResult(distanceResult);
  cases.push({
    id: 'code2-distance-condition',
    description:
      'baseDelta 与 reference 自洽但不满足 code 2 的距离条件',
    expectedBlocker: 'support-state-code2-distance-condition',
    actualBlocker: distanceCompact.blocker?.code ?? null,
    blocker: distanceCompact.blocker,
    usedCode2: distanceCompact.usedCode2,
    appliedToMovement: distanceCompact.appliedToMovement,
    appliedAuxiliaryOrCollision:
      distanceCompact.appliedAuxiliaryOrCollision,
    appliedBaseHeightWorld: distanceCompact.appliedBaseHeightWorld,
    ground: distanceCompact.ground,
    passed: (
      distanceCompact.usedCode2 === false
      && distanceCompact.appliedToMovement === false
      && distanceCompact.appliedAuxiliaryOrCollision === false
      && distanceCompact.appliedBaseHeightWorld === null
      && distanceCompact.ground === 21
      && distanceCompact.blocker?.code
        === 'support-state-code2-distance-condition'
    ),
  });
  return cases;
}

function witnessCoordinates(zoneId) {
  const present = RF_W038_WITNESSES.find((entry) => entry.zoneId === zoneId);
  if (present) {
    return {
      x: present.x,
      y: present.y,
      expectedGround: present.expectedGround,
    };
  }
  const missing = RF_W038_MISSING_WITNESSES.find(
    (entry) => entry.zoneId === zoneId,
  );
  assert.ok(missing, `缺少 Zone ${zoneId} witness`);
  return {
    x: missing.x,
    y: missing.y,
    expectedGround: null,
  };
}

function entryChecksFor({
  zoneId,
  terrain,
  witness,
  server,
  client,
  jump,
}) {
  const expectedPresent = RF_W038_PRESENT_ZONE_IDS.includes(zoneId);
  const expectedGround = witness.expectedGround;
  const groundChecks = expectedPresent
    ? [
        near(server.ground, expectedGround),
        near(client.ground, expectedGround),
        near(jump.ground, expectedGround),
        near(client.ground, server.ground, 1e-12),
        near(jump.ground, server.ground, 1e-12),
        near(server.baseHeightWorld, expectedGround),
        near(client.baseHeightWorld, expectedGround),
        near(server.appliedBaseHeightWorld, expectedGround),
        near(client.appliedBaseHeightWorld, expectedGround),
      ]
    : [
        server.ground === 0,
        client.ground === 0,
        jump.ground === 0,
        server.baseHeightWorld === null,
        client.baseHeightWorld === null,
        server.appliedBaseHeightWorld === null,
        client.appliedBaseHeightWorld === null,
      ];
  const collisionCallsClear = (result) => (
    result.collisionCalls === null
    || (
      result.collisionCalls.preliminary === false
      && result.collisionCalls.primary === false
      && result.collisionCalls.spatial === false
      && result.collisionCalls.secondary === false
    )
  );
  const checks = {
    terrainPresenceMatchesContract: Boolean(terrain) === expectedPresent,
    serverMatchesContract: expectedPresent
      ? (
        server.terrainAvailable === true
        && server.returnCode === 2
        && server.supported === true
        && server.usedCode2 === true
        && server.appliedToMovement === true
        && server.blocker === null
        && server.reason === null
      )
      : (
        server.terrainAvailable === false
        && server.returnCode === null
        && server.supported === false
        && server.usedCode2 === false
        && server.appliedToMovement === false
        && server.blocker?.code === 'terrain-unavailable'
        && server.reason === 'terrain-unavailable'
      ),
    clientMatchesContract: expectedPresent
      ? (
        client.terrainAvailable === true
        && client.returnCode === 2
        && client.supported === true
        && client.usedCode2 === true
        && client.appliedToMovement === true
        && client.blocker === null
        && client.reason === null
      )
      : (
        client.terrainAvailable === false
        && client.returnCode === null
        && client.supported === false
        && client.usedCode2 === false
        && client.appliedToMovement === false
        && client.blocker?.code === 'terrain-unavailable'
        && client.reason === 'terrain-unavailable'
      ),
    jumpMatchesContract: expectedPresent
      ? (
        jump.returnCode === 2
        && jump.usedCode2 === true
        && jump.appliedToMovement === true
        && jump.blocker === null
        && jump.reason === null
      )
      : (
        jump.returnCode === null
        && jump.usedCode2 === false
        && jump.appliedToMovement === false
        && jump.blocker?.code === 'terrain-unavailable'
        && jump.reason === 'terrain-unavailable'
      ),
    groundAndHeightMatch: groundChecks.every(Boolean),
    noAuxiliaryOrCollisionOverreach: [
      server.appliedAuxiliaryOrCollision,
      client.appliedAuxiliaryOrCollision,
      jump.appliedAuxiliaryOrCollision,
    ].every((value) => value === false)
      && [server, client, jump].every(collisionCallsClear),
    residualLedgerExact: [server, client, jump].every((result) => (
      JSON.stringify(result.residualIds) === JSON.stringify(RESIDUAL_IDS)
    )),
  };
  checks.allPassed = Object.values(checks).every((value) => value === true);
  return checks;
}

function buildForgedProbes() {
  const terrain = getTerrain('299');
  const x = 10000;
  const y = 3500;
  const z = -3.1;
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  const canonical = canonicalCode2SupportState({ x, y, z });
  const rejections = [0, 1, 3, 4, 5].map((returnCode) => {
    const forged = cloneState(canonical);
    forged.returnCode = returnCode;
    forged.state.returnCode = returnCode;
    const result = resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z,
      baseHeight,
      fallbackGround: 21,
      state: forged,
    });
    const compact = compactSupportResult(result);
    const passed = (
      compact.usedCode2 === false
      && compact.appliedToMovement === false
      && compact.ground === 21
      && compact.blocker?.code === 'return-code-not-2'
      && compact.blocker?.returnCode === returnCode
    );
    return {
      returnCode,
      usedCode2: compact.usedCode2,
      appliedToMovement: compact.appliedToMovement,
      ground: compact.ground,
      blocker: compact.blocker,
      passed,
    };
  });
  const consistencyCases = buildSupportStateConsistencyCases({
    x,
    y,
    z,
    baseHeight,
    canonical,
  });
  const heightMismatch = consistencyCases.find(
    (entry) => entry.id === 'support-height-world-mismatch',
  );
  assert.ok(heightMismatch, '缺少 support-height-world-mismatch 负例');
  return {
    returnCode2HeightMismatch: {
      usedCode2: heightMismatch.usedCode2,
      appliedToMovement: heightMismatch.appliedToMovement,
      ground: heightMismatch.ground,
      blockerCode: heightMismatch.actualBlocker,
      passed: heightMismatch.passed,
    },
    forgedReturnCodes: rejections,
    forgedStateConsistency: consistencyCases,
    forgedCode2StateCasesTotal: consistencyCases.length,
    forgedCode2StateRejected:
      consistencyCases.filter((entry) => entry.passed).length,
    allPassed: rejections.every((entry) => entry.passed)
      && consistencyCases.every((entry) => entry.passed),
  };
}

function buildOutOfBoundsProbe() {
  const terrain = getTerrain('299');
  const x = terrain.mapWidth + 1;
  const y = 3500;
  const server = compactSupportResult(
    resolveTerrainBaseOnlyCode2SupportState({
      terrain,
      xClient: x * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
      yClient: y * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
      zClient: 0,
      radius: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
      mode: BASE_ONLY_CODE2_SUPPORT_MODE,
      fallbackGround: 7,
    }),
  );
  const client = compactSupportResult(
    resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z: 0,
      baseHeight: null,
      fallbackGround: 7,
    }),
  );
  const jumpRaw = resolveBaseOnlySupportState(
    terrain,
    x,
    y,
    0,
    JUMP_PHYSICS_DEFAULTS,
  );
  const jump = {
    usedCode2: jumpRaw.usedCode2,
    appliedToMovement: jumpRaw.appliedToMovement,
    ground: jumpRaw.ground,
    blockerCode: jumpRaw.blocker?.code ?? null,
    reason: jumpRaw.reason ?? null,
  };
  return {
    x,
    y,
    mapWidth: terrain.mapWidth,
    server: {
      usedCode2: server.usedCode2,
      appliedToMovement: server.appliedToMovement,
      ground: server.ground,
      blockerCode: server.blocker?.code ?? null,
      passed:
        server.usedCode2 === false
        && server.appliedToMovement === false
        && server.ground === 7
        && server.blocker?.code === 'terrain-sample-unavailable',
    },
    client: {
      usedCode2: client.usedCode2,
      appliedToMovement: client.appliedToMovement,
      ground: client.ground,
      blockerCode: client.blocker?.code ?? null,
      passed:
        client.usedCode2 === false
        && client.appliedToMovement === false
        && client.ground === 7
        && client.blocker?.code === 'base-height-unavailable',
    },
    jump: {
      ...jump,
      passed:
        jump.usedCode2 === false
        && jump.appliedToMovement === false
        && jump.blockerCode === 'terrain-sample-unavailable',
    },
  };
}

function buildInvalidInputProbe() {
  const terrain = getTerrain('299');
  const invalid = compactSupportResult(
    resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x: Number.NaN,
      y: 1,
      z: 2,
      baseHeight: 3,
      fallbackGround: 33,
    }),
  );
  return {
    usedCode2: invalid.usedCode2,
    appliedToMovement: invalid.appliedToMovement,
    ground: invalid.ground,
    blockerCode: invalid.blocker?.code ?? null,
    passed:
      invalid.usedCode2 === false
      && invalid.appliedToMovement === false
      && invalid.ground === 33
      && invalid.blocker?.code === 'support-input-invalid',
  };
}

function buildMovementConstantsEvidence() {
  const speedProfile = resolveMoveSpeedProfile({
    baseRunSpeed: 100,
    hp: 100,
    maxHp: 100,
  });
  const checks = {
    speedPointScaleUnchanged:
      WORLD_UNITS_PER_SPEED_POINT_PER_SECOND === 0.1,
    speedProfileUnchanged: speedProfile.worldUnitsPerSecond === 10,
    jumpInitialSpeedUnchanged: WORLD_JUMP_INITIAL_SPEED_AT_100 === 25,
    jumpGravityUnchanged: WORLD_JUMP_GRAVITY === 49,
    landingCooldownUnchanged: JUMP_PHYSICS_DEFAULTS.landingCooldownMs === 100,
    historicalW035FlagRetained:
      ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT === false,
  };
  return {
    values: {
      worldUnitsPerSpeedPointPerSecond:
        WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
      speed100WorldUnitsPerSecond: speedProfile.worldUnitsPerSecond,
      worldJumpInitialSpeedAt100: WORLD_JUMP_INITIAL_SPEED_AT_100,
      worldJumpGravity: WORLD_JUMP_GRAVITY,
      jumpPhysicsDefaults: {
        initialSpeed: JUMP_PHYSICS_DEFAULTS.initialSpeed,
        gravity: JUMP_PHYSICS_DEFAULTS.gravity,
        landingCooldownMs: JUMP_PHYSICS_DEFAULTS.landingCooldownMs,
        terrainFallback: JUMP_PHYSICS_DEFAULTS.terrainFallback,
      },
      historicalW035AppliedToMovement:
        ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
    },
    checks,
    allPassed: Object.values(checks).every((value) => value === true),
  };
}

export function buildRfW038EntryMatrix() {
  const witnesses = new Map(
    [...RF_W038_WITNESSES, ...RF_W038_MISSING_WITNESSES]
      .map((entry) => [entry.zoneId, entry]),
  );
  const entries = RF_W038_ACTIVE_ZONE_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    assert.ok(world, `缺少 Active Zone ${zoneId}`);
    const witness = witnessCoordinates(zoneId);
    const terrain = getTerrain(zoneId);
    const expectedPresent = RF_W038_PRESENT_ZONE_IDS.includes(zoneId);
    if (expectedPresent) {
      assert.ok(terrain, `Zone ${zoneId} 缺失已批准地形`);
      assert.ok(
        near(
          getTerrainHeightSampler(terrain).elevation(witness.x, witness.y),
          witness.expectedGround,
        ),
        `Zone ${zoneId} witness 地形高度不符`,
      );
    } else {
      assert.equal(terrain, null, `Zone ${zoneId} 不得伪造地形`);
    }
    const z = expectedPresent ? witness.expectedGround : 0;
    const baseHeight = expectedPresent
      ? getTerrainHeightSampler(terrain).elevation(witness.x, witness.y)
      : null;
    const server = compactSupportResult(
      resolveTerrainBaseOnlyCode2SupportState({
        terrain,
        zoneId,
        xClient: witness.x * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
        yClient: witness.y * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
        zClient: z * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
        radius: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
        mode: BASE_ONLY_CODE2_SUPPORT_MODE,
        fallbackGround: 0,
      }),
    );
    const client = compactSupportResult(
      resolveBaseOnlyCode2Support({
        terrain,
        terrainAvailable: expectedPresent,
        x: witness.x,
        y: witness.y,
        z,
        baseHeight,
        fallbackGround: 0,
        radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
        mode: BASE_ONLY_CODE2_SUPPORT_MODE,
      }),
    );
    const jumpRaw = resolveBaseOnlySupportState(
      terrain,
      witness.x,
      witness.y,
      z,
      JUMP_PHYSICS_DEFAULTS,
    );
    const jump = {
      source: jumpRaw.source,
      ground: jumpRaw.ground,
      baseGround: jumpRaw.baseGround,
      returnCode: jumpRaw.returnCode,
      usedCode2: jumpRaw.usedCode2,
      appliedToMovement: jumpRaw.appliedToMovement,
      appliedAuxiliaryOrCollision:
        jumpRaw.appliedAuxiliaryOrCollision,
      reason: jumpRaw.reason,
      blocker: jumpRaw.blocker,
      residualIds: residualIds(jumpRaw),
      collisionCalls: jumpRaw.state?.collision
        ? {
            preliminary:
              jumpRaw.state.collision.preliminary?.called === true,
            primary: jumpRaw.state.collision.primary?.called === true,
            spatial: jumpRaw.state.collision.spatial?.called === true,
            secondary: jumpRaw.state.collision.secondary?.called === true,
          }
        : null,
    };
    const checks = entryChecksFor({
      zoneId,
      terrain,
      witness,
      server,
      client,
      jump,
    });
    return {
      zoneId,
      name: world.name,
      category: RF_W038_OUTDOOR_ZONE_IDS.includes(zoneId)
        ? 'outdoor'
        : 'interior',
      terrainAvailable: expectedPresent,
      witness: {
        x: witness.x,
        y: witness.y,
        expectedGround: witness.expectedGround,
        sampleZ: z,
        fallbackGround: 0,
      },
      terrain: terrain
        ? {
            id: terrain.id,
            source: terrain.source,
            width: terrain.width,
            height: terrain.height,
            mapWidth: terrain.mapWidth,
            mapHeight: terrain.mapHeight,
            tileWorldSize: terrain.tileWorldSize,
          }
        : {
            available: false,
            fabricated: false,
          },
      server,
      client,
      jump,
      checks,
    };
  });
  const probes = {
    forged: buildForgedProbes(),
    outOfBounds: buildOutOfBoundsProbe(),
    invalidInput: buildInvalidInputProbe(),
  };
  const movementConstants = buildMovementConstantsEvidence();
  const presenceCounts = {
    activeZones: RF_W038_ACTIVE_ZONE_IDS.length,
    presentTerrainZones: entries.filter((entry) => entry.terrainAvailable).length,
    missingTerrainZones: entries.filter((entry) => !entry.terrainAvailable).length,
    outdoorZones: entries.filter((entry) => entry.category === 'outdoor').length,
    interiorZones: entries.filter((entry) => entry.category === 'interior').length,
  };
  const summary = {
    ...presenceCounts,
    serverCode2Witnesses: entries.filter(
      (entry) => entry.server.returnCode === 2,
    ).length,
    clientCode2Witnesses: entries.filter(
      (entry) => entry.client.returnCode === 2,
    ).length,
    jumpCode2Witnesses: entries.filter(
      (entry) => entry.jump.returnCode === 2,
    ).length,
    missingFailClosedEntries: entries.filter((entry) => (
      !entry.terrainAvailable
      && entry.server.blocker?.code === 'terrain-unavailable'
      && entry.client.blocker?.code === 'terrain-unavailable'
      && entry.jump.blocker?.code === 'terrain-unavailable'
    )).length,
    forgedReturnCodesRejected: probes.forged.forgedReturnCodes
      .filter((entry) => entry.passed).length,
    forgedCode2HeightMismatchRejected:
      probes.forged.returnCode2HeightMismatch.passed ? 1 : 0,
    forgedCode2StateCasesTotal:
      probes.forged.forgedCode2StateCasesTotal,
    forgedCode2StateRejected:
      probes.forged.forgedCode2StateRejected,
    outOfBoundsFailClosed: [
      probes.outOfBounds.server.passed,
      probes.outOfBounds.client.passed,
      probes.outOfBounds.jump.passed,
    ].filter(Boolean).length,
    invalidInputFailClosed: probes.invalidInput.passed ? 1 : 0,
    allEntryChecksPassed: entries.every((entry) => entry.checks.allPassed),
    allProbeChecksPassed: probes.forged.allPassed
      && probes.outOfBounds.server.passed
      && probes.outOfBounds.client.passed
      && probes.outOfBounds.jump.passed
      && probes.invalidInput.passed,
    movementConstantsUnchanged: movementConstants.allPassed,
  };
  const checks = {
    activeZoneOrderExact: JSON.stringify(
      entries.map((entry) => entry.zoneId),
    ) === JSON.stringify(RF_W038_ACTIVE_ZONE_IDS),
    presentZoneOrderExact: JSON.stringify(
      entries
        .filter((entry) => entry.terrainAvailable)
        .map((entry) => entry.zoneId)
        .sort(),
    ) === JSON.stringify([...RF_W038_PRESENT_ZONE_IDS].sort()),
    missingZoneOrderExact: JSON.stringify(
      entries
        .filter((entry) => !entry.terrainAvailable)
        .map((entry) => entry.zoneId)
        .sort(),
    ) === JSON.stringify([...RF_W038_MISSING_ZONE_IDS].sort()),
    allEntryChecksPassed: summary.allEntryChecksPassed,
    allProbeChecksPassed: summary.allProbeChecksPassed,
    movementConstantsUnchanged: summary.movementConstantsUnchanged,
    authorityScopeExact:
      BASE_ONLY_CODE2_SUPPORT_AUTHORITY.scope
        === 'base-height-only-return-code-2',
    authorityNotAppliedExact: (
      BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied
        .auxiliarySurfacesFOrW === true
      && BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied
        .threeProbeSweepAndSideSlip === true
      && BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied
        .staticNifProxy0x85 === true
      && BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied
        .dynamicBridgeStepWallGoldenTrajectories === true
      && BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied
        .swimmingOrWaterLevel === true
    ),
  };
  checks.allPassed = Object.values(checks).every((value) => value === true);
  return {
    schema: RF_W038_MATRIX_SCHEMA,
    generatedAt: RF_W038_GENERATED_AT,
    workItem: RF_W038_WORK_ITEM,
    issue: RF_W038_ISSUE,
    status: RF_W038_STATUS,
    releaseMapping: { ...RF_W038_RELEASE_MAPPING },
    authority: {
      schema: BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
      source: BASE_ONLY_CODE2_SUPPORT_SOURCE,
      functionAddress: BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
      clientUnitsPerWorldUnit:
        BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
      radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
      mode: BASE_ONLY_CODE2_SUPPORT_MODE,
      defaultDistance: BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
      scope: BASE_ONLY_CODE2_SUPPORT_AUTHORITY.scope,
      applied: { ...BASE_ONLY_CODE2_SUPPORT_AUTHORITY.applied },
      notApplied: { ...BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied },
      residualLedger: BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map(
        (entry) => ({ ...entry }),
      ),
      capabilityReadyFor299:
        baseOnlyCode2TerrainAuthorityCapability(
          terrainCollisionSnapshot(getTerrain('299')),
        ).ready,
    },
    movementConstants,
    entries,
    probes,
    checks,
    summary: {
      ...summary,
      allPassed: checks.allPassed,
    },
  };
}

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function buildCameraInputPlan(
  currentCamera,
  desiredCamera,
  viewport = RF_W038_VIEWPORT,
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

function sceneExpectationsForWorld(world) {
  const layers = world?.clientMap?.baseMapRuntime?.layers ?? [];
  return {
    waterApplicable:
      Boolean(world?.waterPlacement)
      && world.waterPlacement.status !== 'not-applicable',
    layerCount: layers.length,
    sourceZoneIds: layers.map((layer) => String(layer.sourceZoneId)),
    environmentTotal:
      world?.environmentScene?.summary?.instanceCount ?? 0,
    vegetationTotal:
      world?.vegetationScene?.summary?.instanceCount ?? 0,
    scatterTotal:
      world?.scatterScene?.summary?.instanceCount ?? 0,
    interiorModelId:
      world?.interiorScene?.modelId
      ?? world?.interiorScene?.id
      ?? null,
  };
}

export function buildRfW038BrowserScenarios() {
  return RF_W038_SCENARIOS.map((spec) => {
    const world = WORLDS.get(spec.zoneId);
    assert.ok(world, `缺少 Zone ${spec.zoneId}`);
    const scene = sceneExpectationsForWorld(world);
    return {
      ...spec,
      position: { ...spec.position },
      zoneName: world.name,
      screenshot: spec.screenshot,
      cameraRequest: spec.cameraRequest
        ? {
            ...spec.cameraRequest,
            yaw: normalizeAngle(spec.cameraRequest.yaw),
            viewport: { ...RF_W038_VIEWPORT },
          }
        : null,
      ...scene,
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
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    now: () => RF_W038_FIXED_WALL_MS,
    monotonicNow: () => 0,
    random: createRfW038Random(RF_W038_SERVER_RANDOM_SEED),
    mobRandom: createRfW038Random(RF_W038_SERVER_RANDOM_SEED + 1),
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
  return app;
}

export function createRfW038Random(seed = RF_W038_SERVER_RANDOM_SEED) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

async function createIdentity(app, baseUrl, scenario, index) {
  const suffix = String(index + 1).padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `rfw038z${scenario.zoneId}p${suffix}`,
      displayName: `W038矩阵${suffix}`,
      password: 'RFW038-QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `代码二观察${suffix}`,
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
    window.__w038Raf = state;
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
    fixedTimestamp: RF_W038_FIXED_RAF_TIMESTAMP,
    preWarmTimestamp: RF_W038_PRE_WARM_RAF_TIMESTAMP,
    warmFrames: RF_W038_WARM_FRAMES,
    rampFrames: RF_W038_RAMP_FRAMES,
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
    tolerance: RF_W038_CAMERA_TOLERANCE,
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
    RF_W038_VIEWPORT,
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
    yawError > RF_W038_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W038_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `${scenario.id} 鼠标拖拽相机未命中：yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    scenario.cameraRequest,
    RF_W038_VIEWPORT,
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
  try {
    await page.waitForFunction((expected) => {
    const {
      zoneId,
      zoneName,
      layerCount,
      sourceZoneIds,
      environmentTotal,
      vegetationTotal,
      scatterTotal,
      interiorModelId,
      waterApplicable,
      warmFramesRequired,
    } = expected;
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
    const raf = window.__w038Raf;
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
    ) {
      return false;
    }
    let water;
    try {
      water = JSON.parse(canvas?.dataset.waterAssets || 'null');
    } catch {
      return false;
    }
    if (!water || String(water.worldId) !== zoneId) return false;
    if (!waterApplicable) {
      if (water.status !== 'not-applicable') return false;
    } else {
      const terminalWaterStatuses = new Set([
        'ready',
        'partial',
        'unsupported',
        'blocked-placement',
        'error',
      ]);
      if (!terminalWaterStatuses.has(water.status)) return false;
      const waterRecords = Array.isArray(water.records)
        ? water.records
        : [];
      const readyWaterRecords = waterRecords.filter(
        (record) => record?.status === 'ready',
      );
      if (
        (water.status === 'ready' || water.status === 'partial')
        && readyWaterRecords.length === 0
      ) {
        return false;
      }
      if (readyWaterRecords.some((record) => record.gpuReady !== true)) {
        return false;
      }
    }
    const baseMap = assets.baseMap;
    if (
      !baseMap
      || String(baseMap.worldId) !== zoneId
      || baseMap.layerCount !== layerCount
    ) {
      return false;
    }
    if (layerCount > 0) {
      const requestLog = baseMap.requestLog;
      if (
        !Array.isArray(requestLog)
        || requestLog.length !== layerCount
        || requestLog.some((entry) => entry.status !== 'ready')
        || baseMap.textureReady !== true
        || assets.clientDetail?.texturesReady !== true
        || JSON.stringify(
          (baseMap.layers ?? []).map((layer) => String(layer.sourceZoneId)),
        ) !== JSON.stringify(sourceZoneIds)
      ) {
        return false;
      }
    } else if (
      baseMap.textureReady !== false
      || (baseMap.layers ?? []).length !== 0
    ) {
      return false;
    }
    if (
      (assets.environment?.total ?? -1) < environmentTotal
      || (assets.environment?.loading ?? 1) !== 0
      || Object.keys(assets.environment?.errors ?? {}).length !== 0
      || (assets.vegetation?.total ?? -1) < vegetationTotal
      || (assets.vegetation?.loading ?? 1) !== 0
      || Object.keys(assets.vegetation?.errors ?? {}).length !== 0
      || (assets.scatter?.total ?? -1) < scatterTotal
      || (assets.scatter?.loading ?? 1) !== 0
      || Object.keys(assets.scatter?.errors ?? {}).length !== 0
    ) {
      return false;
    }
    if (interiorModelId) {
      const model = assets.interiorSceneModels?.[interiorModelId];
      if (
        !model
        || model.status !== 'ready'
        || model.hasGpu !== true
        || model.error !== null
        || (model.missingTextures ?? []).length !== 0
        || (model.textureErrors ?? []).length !== 0
        || (assets.interiorScene?.loading ?? 1) !== 0
        || (assets.interiorScene?.real ?? 0) < 1
        || Object.keys(assets.interiorScene?.errors ?? {}).length !== 0
        || Object.keys(assets.interiorScene?.textureErrors ?? {}).length !== 0
      ) {
        return false;
      }
    }
    const scheduler = assets.scheduler ?? {};
    return (
      (assets.render?.loading ?? 1) === 0
      && (assets.render?.fallback ?? 1) === 0
      && (assets.render?.real ?? 0) > 0
      && (assets.render?.faceLoading ?? 0) === 0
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
      sourceZoneIds: scenario.sourceZoneIds,
      environmentTotal: scenario.environmentTotal,
      vegetationTotal: scenario.vegetationTotal,
      scatterTotal: scenario.scatterTotal,
      interiorModelId: scenario.interiorModelId,
      waterApplicable: scenario.waterApplicable,
      warmFramesRequired: RF_W038_WARM_FRAMES,
    }, {
      timeout: 240_000,
      polling: 250,
    });
  } catch (error) {
    const snapshot = await page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      let assets = null;
      try {
        assets = JSON.parse(canvas?.dataset.characterAssets || 'null');
      } catch {}
      return {
        raf: window.__w038Raf
          ? {
              mode: window.__w038Raf.mode,
              warmFrames: window.__w038Raf.warmFrames,
              rampFrames: window.__w038Raf.rampFrames,
              frames: window.__w038Raf.frames,
              gameFrames: window.__w038Raf.gameFrames,
              synthetic: window.__w038Raf.synthetic,
            }
          : null,
        loadingHidden: document.querySelector('#gameLoading')?.hidden,
        viewHidden: document.querySelector('#gameView')?.hidden,
        errorText: document.querySelector('#gameErrorText')?.textContent?.trim()
          ?? '',
        worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
          ?? '',
        hasAssets: Boolean(assets),
        baseMapTextureReady: assets?.baseMap?.textureReady ?? null,
        clientDetailReady: assets?.clientDetail?.texturesReady ?? null,
        environmentLoading: assets?.environment?.loading ?? null,
        vegetationLoading: assets?.vegetation?.loading ?? null,
        scatterLoading: assets?.scatter?.loading ?? null,
        render: assets?.render ?? null,
        scheduler: assets?.scheduler ?? null,
        water: canvas?.dataset.waterAssets
          ? JSON.parse(canvas.dataset.waterAssets)
          : null,
      };
    }).catch((evaluateError) => ({
      evaluateError: evaluateError.message,
    }));
    throw new Error(
      `Zone ${scenario.zoneId} 世界加载等待超时：${JSON.stringify(snapshot)}`,
      { cause: error },
    );
  }
}

async function freezeAndSettle(page, scenario) {
  await page.evaluate(({
    fixedTimestamp,
    rampFrames,
  }) => {
    const state = window.__w038Raf;
    if (!state) throw new Error('W038 rAF 状态缺失');
    const step = 1000 / 60;
    state.warmFramesSatisfied =
      state.warmFrames >= state.warmFramesRequired;
    state.synthetic = fixedTimestamp - (rampFrames - 1) * step;
    state.fixedTimestamp = fixedTimestamp;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedTimestamp: RF_W038_FIXED_RAF_TIMESTAMP,
    rampFrames: RF_W038_RAMP_FRAMES,
  });
  await page.waitForFunction(({
    fixedTimestamp,
    targetAssetId,
    layerCount,
    interiorModelId,
    waterApplicable,
  }) => {
    const state = window.__w038Raf;
    if (!state || state.mode !== 'frozen') return false;
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    let water;
    try {
      water = JSON.parse(canvas?.dataset.waterAssets || 'null');
    } catch {
      return false;
    }
    if (!water) return false;
    if (!waterApplicable) {
      if (water.status !== 'not-applicable') return false;
    } else {
      const terminalWaterStatuses = new Set([
        'ready',
        'partial',
        'unsupported',
        'blocked-placement',
        'error',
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
    }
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
    if (
      layerCount > 0
      && (
        assets.baseMap?.textureReady !== true
        || assets.clientDetail?.texturesReady !== true
      )
    ) {
      return false;
    }
    const targetReady = !targetAssetId || (
      assets.environmentModels?.[targetAssetId]?.status === 'ready'
      && assets.environmentModels?.[targetAssetId]?.hasGpu === true
      && assets.environmentModels?.[targetAssetId]?.error === null
      && Number(assets.environment?.byAsset?.[targetAssetId]) > 0
    );
    const interiorReady = !interiorModelId || (
      assets.interiorSceneModels?.[interiorModelId]?.status === 'ready'
      && assets.interiorSceneModels?.[interiorModelId]?.hasGpu === true
      && assets.interiorScene?.real === 1
      && assets.interiorScene?.loading === 0
    );
    return (
      assets.environment?.loading === 0
      && assets.vegetation?.loading === 0
      && assets.scatter?.loading === 0
      && assets.render?.loading === 0
      && assets.render?.fallback === 0
      && assets.render?.real > 0
      && (assets.render?.faceLoading ?? 0) === 0
      && targetReady
      && interiorReady
      && state.fixedTimestamp === fixedTimestamp
    );
  }, {
    fixedTimestamp: RF_W038_FIXED_RAF_TIMESTAMP,
    targetAssetId: scenario.targetAssetId,
    layerCount: scenario.layerCount,
    interiorModelId: scenario.interiorModelId,
    waterApplicable: scenario.waterApplicable,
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

function compactTerrainSupport(support) {
  if (!support || typeof support !== 'object') return null;
  return {
    schema: support.schema ?? null,
    source: support.source ?? null,
    functionAddress: support.functionAddress ?? null,
    scope: support.scope ?? null,
    terrainAvailable: support.terrainAvailable === true,
    coordinates: support.coordinates ?? null,
    radiusClient: roundNullable(support.radiusClient, 9),
    mode: roundNullable(support.mode, 9),
    returnCode: Number.isInteger(support.returnCode)
      ? support.returnCode
      : null,
    returnCodeMeaning: support.returnCodeMeaning ?? null,
    supported: support.supported === true,
    usedCode2: support.usedCode2 === true,
    appliedToMovement: support.appliedToMovement === true,
    appliedAuxiliaryOrCollision:
      support.appliedAuxiliaryOrCollision === true,
    baseGround: roundNullable(support.baseGround, 12),
    baseHeightWorld: roundNullable(support.baseHeightWorld, 12),
    appliedBaseHeightWorld:
      roundNullable(support.appliedBaseHeightWorld, 12),
    fallbackGround: roundNullable(support.fallbackGround, 12),
    ground: roundNullable(support.ground, 12),
    reason: support.reason ?? null,
    blocker: support.blocker
      ? {
          code: support.blocker.code ?? null,
          reason: support.blocker.reason ?? null,
          returnCode: Number.isInteger(support.blocker.returnCode)
            ? support.blocker.returnCode
            : null,
        }
      : null,
    residualIds: [...(support.residualIds ?? [])],
  };
}

function compactTerrainAuthority(authority) {
  if (!authority || typeof authority !== 'object') return null;
  return {
    schema: authority.schema ?? null,
    source: authority.source ?? null,
    ready: authority.ready === true,
    snapshot: authority.snapshot
      ? {
          encoding: authority.snapshot.encoding ?? null,
          source: authority.snapshot.source ?? null,
          width: authority.snapshot.width ?? null,
          height: authority.snapshot.height ?? null,
          mapWidth: authority.snapshot.mapWidth ?? null,
          mapHeight: authority.snapshot.mapHeight ?? null,
          forbiddenCount: authority.snapshot.forbiddenCount ?? null,
          runCount: authority.snapshot.runCount ?? null,
          usable: authority.snapshot.usable === true,
        }
      : null,
    scope: authority.scope ?? null,
    applied: { ...(authority.applied ?? {}) },
    notApplied: { ...(authority.notApplied ?? {}) },
    residualIds: (authority.residualLedger ?? []).map((entry) => entry.id),
  };
}

function compactMovement(movement) {
  if (!movement) return null;
  return {
    authoritativeX: roundNullable(movement.authoritativeX),
    authoritativeY: roundNullable(movement.authoritativeY),
    predictedX: roundNullable(movement.predictedX),
    predictedY: roundNullable(movement.predictedY),
    visualLag: roundNullable(movement.visualLag),
    predictionError: roundNullable(movement.predictionError),
    speed: roundNullable(movement.speed),
    z: roundNullable(movement.z),
    rz: roundNullable(movement.rz, 12),
    vz: roundNullable(movement.vz),
    grounded: movement.grounded === true,
    terrainCollisionUsable: movement.terrainCollisionUsable === true,
    terrainSupport: compactTerrainSupport(movement.terrainSupport),
    terrainSupportAuthority:
      compactTerrainAuthority(movement.terrainSupportAuthority),
    jumpPrediction: movement.jumpPrediction
      ? {
          z: roundNullable(movement.jumpPrediction.z, 12),
          vz: roundNullable(movement.jumpPrediction.vz),
          grounded: movement.jumpPrediction.grounded === true,
          source: movement.jumpPrediction.source ?? null,
          authoritySeq: movement.jumpPrediction.authoritySeq ?? null,
        }
      : null,
  };
}

function compactSceneStats(stats) {
  if (!stats) return null;
  return {
    total: stats.total ?? 0,
    considered: stats.considered ?? 0,
    real: stats.real ?? 0,
    loading: stats.loading ?? 0,
    culled: stats.culled ?? 0,
    drawCalls: stats.drawCalls ?? 0,
    errorCount: Object.keys(stats.errors ?? {}).length,
    errors: { ...(stats.errors ?? {}) },
  };
}

async function readPageState(page, scenario) {
  return page.evaluate(({ targetAssetId, interiorModelId }) => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    const baseMap = assets.baseMap ?? null;
    const environment = assets.environment ?? {};
    const targetModel = targetAssetId
      ? assets.environmentModels?.[targetAssetId] ?? null
      : null;
    const interiorModel = interiorModelId
      ? assets.interiorSceneModels?.[interiorModelId] ?? null
      : null;
    let waterAssets = null;
    try {
      const water = JSON.parse(canvas?.dataset.waterAssets || 'null');
      waterAssets = water
        ? {
            status: water.status ?? null,
            worldId: water.worldId ?? null,
            manifestFetched: water.manifestFetched === true,
            zoneFetched: water.zoneFetched === true,
            sceneCount: water.sceneCount ?? 0,
            sceneLoadedCount: water.sceneLoadedCount ?? 0,
            decodedShapeCount: water.decodedShapeCount ?? 0,
            gpuUploadedShapeCount: water.gpuUploadedShapeCount ?? 0,
            textureUploadedCount: water.textureUploadedCount ?? 0,
            drawCalls: water.drawCalls ?? 0,
            drawnShapeCount: water.drawnShapeCount ?? 0,
            drawnNifIds: [...(water.drawnNifIds ?? [])],
            rendererWired: water.rendererWired === true,
            runtimeVisible: water.runtimeVisible === true,
            records: (water.records ?? []).map((record) => ({
              nifId: record.nifId ?? null,
              status: record.status ?? null,
              gpuReady: record.gpuReady === true,
              gpuShapeCount: record.gpuShapeCount ?? 0,
              textureUploadCount: record.textureUploadCount ?? 0,
              drawCalls: record.drawCalls ?? 0,
            })),
          }
        : null;
    } catch {
      waterAssets = null;
    }
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      errorText: (
        !document.querySelector('#gameError')?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      baseMap: baseMap
        ? {
            worldId: baseMap.worldId ?? null,
            layerCount: baseMap.layerCount ?? 0,
            textureReady: baseMap.textureReady === true,
            textureEncoding: baseMap.textureEncoding ?? null,
            textureFormat: baseMap.textureFormat ?? null,
            uploadedLayerCount: baseMap.uploadedLayerCount ?? 0,
            failedLayerCount: baseMap.failedLayerCount ?? 0,
            errorCount: baseMap.errorCount ?? 0,
            errors: { ...(baseMap.errors ?? {}) },
            blockers: (baseMap.blockers ?? []).map((entry) => ({ ...entry })),
            layers: (baseMap.layers ?? []).map((entry) => ({
              layerIndex: entry.layerIndex,
              sourceZoneId: entry.sourceZoneId,
              status: entry.status,
              encoding: entry.encoding,
              fourCC: entry.fourCC,
              width: entry.width,
              height: entry.height,
            })),
            requestLog: (baseMap.requestLog ?? []).map((entry) => ({
              sourceZoneId: entry.sourceZoneId ?? null,
              status: entry.status ?? null,
            })),
          }
        : null,
      clientDetail: assets.clientDetail
        ? {
            status: assets.clientDetail.status ?? null,
            texturesReady: assets.clientDetail.texturesReady === true,
            renderReady: assets.clientDetail.renderReady === true,
            uploadedDetailLayerCount:
              assets.clientDetail.uploadedDetailLayerCount ?? 0,
            uploadedDecalLayerCount:
              assets.clientDetail.uploadedDecalLayerCount ?? 0,
            errors: { ...(assets.clientDetail.errors ?? {}) },
          }
        : null,
      waterAssets,
      interiorScene: assets.interiorScene
        ? {
            total: assets.interiorScene.total ?? 0,
            real: assets.interiorScene.real ?? 0,
            partial: assets.interiorScene.partial ?? 0,
            failed: assets.interiorScene.failed ?? 0,
            loading: assets.interiorScene.loading ?? 0,
            primitives: assets.interiorScene.primitives ?? 0,
            textures: assets.interiorScene.textures ?? 0,
            missingTextures: assets.interiorScene.missingTextures ?? 0,
            errors: { ...(assets.interiorScene.errors ?? {}) },
            textureErrors: { ...(assets.interiorScene.textureErrors ?? {}) },
          }
        : null,
      interiorModel: interiorModel
        ? {
            id: interiorModelId,
            zoneId: interiorModel.zoneId ?? null,
            status: interiorModel.status ?? null,
            requestUrl: interiorModel.requestUrl ?? null,
            primitiveCount:
              interiorModel.primitiveCount ?? interiorModel.primitives ?? 0,
            drawableBatchCount:
              interiorModel.drawableBatchCount
              ?? interiorModel.drawableBatches
              ?? 0,
            textureCount:
              interiorModel.textureCount ?? interiorModel.textures ?? 0,
            readyTextureCount:
              interiorModel.readyTextureCount
              ?? interiorModel.readyTextures
              ?? 0,
            missingTextures: [...(interiorModel.missingTextures ?? [])],
            textureErrors: (interiorModel.textureErrors ?? []).map(
              (entry) => ({ ...entry }),
            ),
            hasGpu: interiorModel.hasGpu === true,
            error: interiorModel.error ?? null,
          }
        : null,
      environment: assets.environment
        ? {
            total: environment.total ?? 0,
            considered: environment.considered ?? 0,
            real: environment.real ?? 0,
            loading: environment.loading ?? 0,
            culled: environment.culled ?? 0,
            drawCalls: environment.drawCalls ?? 0,
            errors: { ...(environment.errors ?? {}) },
            targetDrawn: targetAssetId
              ? Number(environment.byAsset?.[targetAssetId] ?? 0)
              : null,
          }
        : null,
      vegetation: assets.vegetation
        ? {
            total: assets.vegetation.total ?? 0,
            considered: assets.vegetation.considered ?? 0,
            real: assets.vegetation.real ?? 0,
            loading: assets.vegetation.loading ?? 0,
            culled: assets.vegetation.culled ?? 0,
            drawCalls: assets.vegetation.drawCalls ?? 0,
            errors: { ...(assets.vegetation.errors ?? {}) },
          }
        : null,
      scatter: assets.scatter
        ? {
            total: assets.scatter.total ?? 0,
            considered: assets.scatter.considered ?? 0,
            real: assets.scatter.real ?? 0,
            loading: assets.scatter.loading ?? 0,
            culled: assets.scatter.culled ?? 0,
            drawCalls: assets.scatter.drawCalls ?? 0,
            errors: { ...(assets.scatter.errors ?? {}) },
          }
        : null,
      targetModel: targetModel
        ? {
            id: targetAssetId,
            assetId: targetModel.assetId ?? null,
            status: targetModel.status ?? null,
            hasGpu: targetModel.hasGpu === true,
            error: targetModel.error ?? null,
            primitiveCount:
              targetModel.primitiveCount ?? targetModel.primitives ?? 0,
            drawableBatchCount:
              targetModel.drawableBatchCount
              ?? targetModel.drawableBatches
              ?? 0,
            textureCount:
              targetModel.textureCount ?? targetModel.textures ?? 0,
          }
        : null,
      render: assets.render
        ? {
            total: assets.render.total ?? 0,
            real: assets.render.real ?? 0,
            loading: assets.render.loading ?? 0,
            fallback: assets.render.fallback ?? 0,
            errors: { ...(assets.render.errors ?? {}) },
            animationErrors: { ...(assets.render.animationErrors ?? {}) },
            faceLoading: assets.render.faceLoading ?? 0,
          }
        : null,
      terrainDraw: assets.scheduler?.terrainDraw
        ? {
            total: assets.scheduler.terrainDraw.total ?? 0,
            desired: assets.scheduler.terrainDraw.desired ?? 0,
            drawn: assets.scheduler.terrainDraw.drawn ?? 0,
            fallbackDrawn: assets.scheduler.terrainDraw.fallbackDrawn ?? 0,
            invalidBounds: assets.scheduler.terrainDraw.invalidBounds ?? 0,
            culledByFrustum:
              assets.scheduler.terrainDraw.culledByFrustum ?? 0,
          }
        : null,
      raf: window.__w038Raf
        ? {
            mode: window.__w038Raf.mode,
            fixedTimestamp: window.__w038Raf.fixedTimestamp,
            preWarmTimestamp: window.__w038Raf.preWarmTimestamp,
            warmFramesRequired: window.__w038Raf.warmFramesRequired,
            warmFramesSatisfied:
              window.__w038Raf.warmFramesSatisfied === true,
            rampFrames: window.__w038Raf.rampFrames,
            rampFramesRequired: window.__w038Raf.rampFramesRequired,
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
  }, {
    targetAssetId: scenario.targetAssetId,
    interiorModelId: scenario.interiorModelId,
  });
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
    const previous = window.__w038OverlayGuard;
    if (previous?.observer) previous.observer.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w038OverlayGuard = guard;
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
    width: RF_W038_VIEWPORT.width,
    height: RF_W038_VIEWPORT.height,
  });
  assert.ok(first.length >= RF_W038_MINIMUM_SCREENSHOT_BYTES);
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

function terrainSupportMatchesScenario(support, authority, scenario) {
  if (!support || !authority) return false;
  const common = (
    support.schema === BASE_ONLY_CODE2_SUPPORT_SCHEMA
    && support.source === BASE_ONLY_CODE2_SUPPORT_SOURCE
    && support.functionAddress === BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS
    && support.scope === 'base-height-only-return-code-2'
    && support.radiusClient === BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT
    && support.mode === BASE_ONLY_CODE2_SUPPORT_MODE
    && support.appliedAuxiliaryOrCollision === false
    && JSON.stringify(support.residualIds) === JSON.stringify(RESIDUAL_IDS)
    && authority.schema === BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA
    && authority.source === BASE_ONLY_CODE2_SUPPORT_SOURCE
    && authority.scope === 'base-height-only-return-code-2'
    && JSON.stringify(authority.residualIds) === JSON.stringify(RESIDUAL_IDS)
    && authority.applied?.baseHeightOnly === true
    && authority.applied?.returnCode2Only === true
    && authority.notApplied?.auxiliarySurfacesFOrW === true
    && authority.notApplied?.threeProbeSweepAndSideSlip === true
    && authority.notApplied?.staticNifProxy0x85 === true
    && authority.notApplied?.dynamicBridgeStepWallGoldenTrajectories === true
    && authority.notApplied?.swimmingOrWaterLevel === true
  );
  if (!common) return false;
  if (scenario.terrainAvailable) {
    return (
      support.terrainAvailable === true
      && support.returnCode === 2
      && support.returnCodeMeaning === 'terrain-base-height'
      && support.supported === true
      && support.usedCode2 === true
      && support.appliedToMovement === true
      && support.blocker === null
      && support.reason === null
      && near(support.ground, scenario.expectedGround, 1e-9)
      && near(support.baseHeightWorld, scenario.expectedGround, 1e-9)
      && near(
        support.appliedBaseHeightWorld,
        scenario.expectedGround,
        1e-9,
      )
      && authority.ready === true
    );
  }
  return (
    support.terrainAvailable === false
    && support.returnCode === null
    && support.supported === false
    && support.usedCode2 === false
    && support.appliedToMovement === false
    && support.appliedBaseHeightWorld === null
    && support.blocker?.code === 'terrain-unavailable'
    && support.reason === 'terrain-unavailable'
    && authority.ready === false
    && authority.snapshot === null
  );
}

function baseMapMatchesScenario(baseMap, scenario) {
  if (!baseMap) return false;
  if (String(baseMap.worldId) !== scenario.zoneId) return false;
  if (baseMap.layerCount !== scenario.layerCount) return false;
  if (scenario.layerCount === 0) {
    return baseMap.textureReady === false
      && baseMap.layers.length === 0
      && baseMap.requestLog.length === 0
      && baseMap.errorCount === 0
      && baseMap.failedLayerCount === 0;
  }
  return (
    baseMap.textureReady === true
    && baseMap.uploadedLayerCount === scenario.layerCount
    && baseMap.failedLayerCount === 0
    && baseMap.errorCount === 0
    && baseMap.blockers.length === 0
    && baseMap.layers.length === scenario.layerCount
    && baseMap.requestLog.length === scenario.layerCount
    && baseMap.requestLog.every((entry) => entry.status === 'ready')
    && baseMap.layers.every((layer, index) => (
      layer.layerIndex === index
      && String(layer.sourceZoneId) === scenario.sourceZoneIds[index]
      && layer.status === 'ready'
    ))
  );
}

function waterRuntimeSettled(water, waterApplicable) {
  if (!water) return false;
  if (!waterApplicable) return water.status === 'not-applicable';
  const terminalWaterStatuses = new Set([
    'ready',
    'partial',
    'unsupported',
    'blocked-placement',
    'error',
  ]);
  if (!terminalWaterStatuses.has(water.status)) return false;
  const readyWaterRecords = (water.records ?? []).filter(
    (record) => record?.status === 'ready',
  );
  if (
    (water.status === 'ready' || water.status === 'partial')
    && readyWaterRecords.length === 0
  ) {
    return false;
  }
  return readyWaterRecords.every((record) => record.gpuReady === true);
}

function buildScenarioChecks({
  scenario,
  observation,
  diagnostics,
  screenshot,
}) {
  const environment = observation.scene.environment;
  const vegetation = observation.scene.vegetation;
  const scatter = observation.scene.scatter;
  const baseMap = observation.scene.baseMap;
  const movement = observation.movement;
  const camera = observation.camera;
  const interior = observation.scene.interiorScene;
  const interiorModel = observation.scene.interiorModel;
  const targetModel = observation.scene.targetModel;
  const render = observation.scene.characterRender;
  const terrainDraw = observation.scene.terrainDraw;
  const water = observation.scene.water;
  const cameraExact = !scenario.cameraRequest || Boolean(
    camera
    && Math.abs(normalizeAngle(camera.yaw - scenario.cameraRequest.yaw))
      <= RF_W038_CAMERA_TOLERANCE.yaw
    && Math.abs(camera.pitch - scenario.cameraRequest.pitch)
      <= RF_W038_CAMERA_TOLERANCE.pitch
    && Math.abs(camera.distance - scenario.cameraRequest.distance)
      <= RF_W038_CAMERA_TOLERANCE.distance,
  );
  const supportExact = terrainSupportMatchesScenario(
    movement?.terrainSupport,
    movement?.terrainSupportAuthority,
    scenario,
  );
  const expectedZ = scenario.terrainAvailable ? scenario.expectedGround : 0;
  const targetReady = !scenario.targetAssetId || Boolean(
    targetModel
    && targetModel.status === 'ready'
    && targetModel.hasGpu === true
    && targetModel.error === null
    && environment?.targetDrawn > 0,
  );
  const interiorReady = !scenario.interiorModelId || Boolean(
    interior
    && interiorModel
    && interiorModel.status === 'ready'
    && interiorModel.hasGpu === true
    && interiorModel.error === null
    && interiorModel.missingTextures.length === 0
    && interiorModel.textureErrors.length === 0
    && interior.total === 1
    && interior.real === 1
    && interior.loading === 0
    && interior.failed === 0
    && Object.keys(interior.errors).length === 0
    && Object.keys(interior.textureErrors).length === 0,
  );
  const outdoorReady = scenario.kind !== 'outdoor' || Boolean(
    baseMapMatchesScenario(baseMap, scenario)
    && observation.scene.clientDetail?.texturesReady === true
    && environment?.total >= scenario.environmentTotal
    && environment?.loading === 0
    && Object.keys(environment?.errors ?? {}).length === 0
    && vegetation?.total >= scenario.vegetationTotal
    && vegetation?.loading === 0
    && Object.keys(vegetation?.errors ?? {}).length === 0
    && scatter?.total >= scenario.scatterTotal
    && scatter?.loading === 0
    && Object.keys(scatter?.errors ?? {}).length === 0,
  );
  const sceneDrawn = scenario.kind === 'interior'
    ? interior?.real === 1
    : scenario.kind === 'interior-missing'
      ? interior?.real === 1
      : Boolean(
          terrainDraw?.drawn > 0
          && (
            environment?.real > 0
            || vegetation?.real > 0
            || scatter?.real > 0
          ),
        );
  return {
    worldNameExact: observation.worldName === scenario.zoneName,
    errorTextEmpty: observation.errorText === '',
    fixturePositionExact: Boolean(
      movement
      && Math.abs(movement.authoritativeX - scenario.position.x) <= 0.5
      && Math.abs(movement.authoritativeY - scenario.position.y) <= 0.5,
    ),
    terrainSupportExact: supportExact,
    terrainZExact: Boolean(
      movement
      && Math.abs(movement.rz - expectedZ) <= 1e-6
      && movement.grounded === true
      && movement.terrainCollisionUsable === scenario.terrainAvailable,
    ),
    baseMapExact: baseMapMatchesScenario(baseMap, scenario),
    waterRuntimeSettled: waterRuntimeSettled(
      water,
      scenario.waterApplicable,
    ),
    interiorReady,
    outdoorSceneReady: outdoorReady,
    targetAssetReady: targetReady,
    sceneDrawn,
    terrainDrawExact: scenario.terrainAvailable
      ? terrainDraw?.drawn > 0 && terrainDraw?.fallbackDrawn === 0
      : terrainDraw?.drawn === 0 && terrainDraw?.fallbackDrawn === 0,
    characterRenderReady: Boolean(
      render
      && render.loading === 0
      && render.fallback === 0
      && render.real > 0
      && Object.keys(render.errors).length === 0
      && Object.keys(render.animationErrors).length === 0
      && render.faceLoading === 0,
    ),
    cameraExact,
    frozenRafExact: Boolean(
      observation.raf?.mode === 'frozen'
      && observation.raf?.fixedTimestamp === RF_W038_FIXED_RAF_TIMESTAMP
      && observation.raf?.preWarmTimestamp
        === RF_W038_PRE_WARM_RAF_TIMESTAMP
      && observation.raf?.warmFramesRequired === RF_W038_WARM_FRAMES
      && observation.raf?.warmFramesSatisfied === true
      && observation.raf?.rampFrames === RF_W038_RAMP_FRAMES
      && observation.raf?.rampFramesRequired === RF_W038_RAMP_FRAMES,
    ),
    diagnosticsClean: [
      diagnostics.consoleErrors,
      diagnostics.pageErrors,
      diagnostics.requestFailures,
      diagnostics.failedResponses,
      diagnostics.serverErrors,
    ].every((entries) => entries.length === 0),
    screenshotValid: Boolean(
      screenshot
      && screenshot.width === RF_W038_VIEWPORT.width
      && screenshot.height === RF_W038_VIEWPORT.height
      && screenshot.bytes >= RF_W038_MINIMUM_SCREENSHOT_BYTES
      && screenshot.sampledColorCount > 1
      && screenshot.withinRunChangedPixels === 0
      && screenshot.overlayVisibleCount === 0,
    ),
    viewportExact: observation.viewport.innerWidth === RF_W038_VIEWPORT.width
      && observation.viewport.innerHeight === RF_W038_VIEWPORT.height
      && observation.viewport.scrollWidth <= observation.viewport.innerWidth,
  };
}

async function runScenario(browser, runtime, scenario, index) {
  const { app, baseUrl, serverErrors } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createIdentity(app, baseUrl, scenario, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W038_VIEWPORT.width,
      height: RF_W038_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W038_VIEWPORT.deviceScaleFactor,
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
    const cameraSetup = await applyFixedCamera(page, scenario);
    await waitForWorldLoaded(page, scenario);
    await freezeAndSettle(page, scenario);
    const rawState = await readPageState(page, scenario);
    const screenshotCapture = await captureStableScreenshot(page);
    const screenshot = {
      path: scenario.screenshot,
      width: RF_W038_VIEWPORT.width,
      height: RF_W038_VIEWPORT.height,
      bytes: screenshotCapture.buffer.length,
      sha256: sha256(screenshotCapture.buffer),
      sampledColorCount: screenshotCapture.sampledColorCount,
      withinRunChangedPixels: screenshotCapture.diff.changedPixels,
      overlayVisibleCount: screenshotCapture.overlayState.visibleOverlayCount,
    };
    const scenarioDiagnostics = compactDiagnostics(
      diagnostics,
      serverErrors.slice(serverErrorStart),
    );
    const observation = {
      worldName: rawState.worldName,
      errorText: rawState.errorText,
      camera: compactCamera(rawState.camera),
      movement: compactMovement(rawState.movement),
      scene: {
        baseMap: rawState.baseMap,
        clientDetail: rawState.clientDetail,
        water: rawState.waterAssets,
        interiorScene: rawState.interiorScene,
        interiorModel: rawState.interiorModel,
        environment: rawState.environment,
        vegetation: rawState.vegetation,
        scatter: rawState.scatter,
        targetModel: rawState.targetModel,
        characterRender: rawState.render,
        terrainDraw: rawState.terrainDraw,
      },
      raf: rawState.raf,
      viewport: rawState.viewport,
      canvas: rawState.canvas,
    };
    const checks = buildScenarioChecks({
      scenario,
      observation,
      diagnostics: scenarioDiagnostics,
      screenshot,
    });
    const failedChecks = Object.entries(checks)
      .filter(([, value]) => value !== true)
      .map(([key]) => key);
    if (failedChecks.length > 0) {
      throw new Error(
        `Scenario ${scenario.id} checks 失败：${failedChecks.join(', ')}；`
        + `observation=${JSON.stringify(observation)}；`
        + `diagnostics=${JSON.stringify(scenarioDiagnostics)}`,
      );
    }
    const record = {
      id: scenario.id,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneName,
      kind: scenario.kind,
      position: { ...scenario.position },
      terrainAvailable: scenario.terrainAvailable,
      expectedGround: scenario.expectedGround,
      sourceZoneIds: [...scenario.sourceZoneIds],
      layerCount: scenario.layerCount,
      environmentTotal: scenario.environmentTotal,
      vegetationTotal: scenario.vegetationTotal,
      scatterTotal: scenario.scatterTotal,
      interiorModelId: scenario.interiorModelId,
      targetInstanceId: scenario.targetInstanceId,
      targetAssetId: scenario.targetAssetId,
      screenshot: scenario.screenshot,
      fixture: {
        ...identity.fixture,
        ...scenario.fixture,
      },
      cameraRequest: scenario.cameraRequest,
      cameraSetup,
      observed: observation,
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

export function buildRfW038BrowserEvidence(
  scenarioRecords,
  browserInfo = {
    product: 'Google Chrome',
    version: 'unknown',
    headless: true,
    renderingPath: 'swiftshader-webgl',
  },
) {
  const scenarios = scenarioRecords.map((entry) => ({
    ...entry,
    matrixSchema: RF_W038_MATRIX_SCHEMA,
  }));
  const errorCount = (key) => scenarios.reduce(
    (sum, scenario) => sum + (scenario.diagnostics?.[key]?.length ?? 0),
    0,
  );
  const failed = scenarios.filter((scenario) => (
    Object.values(scenario.checks ?? {}).some((value) => value !== true)
  )).length;
  return {
    schema: RF_W038_BROWSER_SCHEMA,
    generatedAt: RF_W038_GENERATED_AT,
    workItem: RF_W038_WORK_ITEM,
    issue: RF_W038_ISSUE,
    matrixSchema: RF_W038_MATRIX_SCHEMA,
    browser: {
      product: browserInfo.product ?? 'Google Chrome',
      version: browserInfo.version ?? 'unknown',
      headless: browserInfo.headless !== false,
      renderingPath: browserInfo.renderingPath ?? 'swiftshader-webgl',
    },
    viewport: { ...RF_W038_VIEWPORT },
    fixedRafTimestamp: RF_W038_FIXED_RAF_TIMESTAMP,
    preWarmRafTimestamp: RF_W038_PRE_WARM_RAF_TIMESTAMP,
    warmFrames: RF_W038_WARM_FRAMES,
    rampFrames: RF_W038_RAMP_FRAMES,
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
      allPassed: failed === 0,
    },
  };
}

export function buildRfW038FailureArtifact({
  scenario = null,
  error,
  completedScenarioIds = [],
} = {}) {
  const message = error instanceof Error
    ? error.stack || error.message
    : String(error);
  return {
    schema: RF_W038_FAILURE_SCHEMA,
    generatedAt: RF_W038_GENERATED_AT,
    workItem: RF_W038_WORK_ITEM,
    issue: RF_W038_ISSUE,
    status: 'fail-closed',
    scenarioId: scenario?.id ?? null,
    zoneId: scenario?.zoneId ?? null,
    completedScenarioIds: [...completedScenarioIds],
    message,
    noFakeOrReusedImages: true,
    stagingOnly: true,
    mainExactSetUntouched: true,
    rule:
      '任一 Chromium 场景、服务器、截图、哈希或诊断失败均立即停止；仅在 staging 写产物，不伪造截图、不复用旧图、不覆盖既有主 exact-set。',
  };
}

export function buildRfW038Report({ matrix, browserEvidence }) {
  assert.equal(matrix?.schema, RF_W038_MATRIX_SCHEMA);
  assert.equal(browserEvidence?.schema, RF_W038_BROWSER_SCHEMA);
  const summary = {
    activeZones: matrix.summary.activeZones,
    presentTerrainZones: matrix.summary.presentTerrainZones,
    missingTerrainZones: matrix.summary.missingTerrainZones,
    outdoorZones: matrix.summary.outdoorZones,
    interiorZones: matrix.summary.interiorZones,
    serverCode2Witnesses: matrix.summary.serverCode2Witnesses,
    clientCode2Witnesses: matrix.summary.clientCode2Witnesses,
    jumpCode2Witnesses: matrix.summary.jumpCode2Witnesses,
    missingFailClosedEntries: matrix.summary.missingFailClosedEntries,
    forgedReturnCodesRejected: matrix.summary.forgedReturnCodesRejected,
    forgedCode2StateCasesTotal: matrix.summary.forgedCode2StateCasesTotal,
    forgedCode2StateRejected: matrix.summary.forgedCode2StateRejected,
    outOfBoundsFailClosed: matrix.summary.outOfBoundsFailClosed,
    invalidInputFailClosed: matrix.summary.invalidInputFailClosed,
    browserScenarios: browserEvidence.summary.scenarios,
    browserPassed: browserEvidence.summary.passed,
    browserFailed: browserEvidence.summary.failed,
    screenshots: browserEvidence.summary.screenshots,
    consoleErrors: browserEvidence.summary.consoleErrors,
    pageErrors: browserEvidence.summary.pageErrors,
    requestFailures: browserEvidence.summary.requestFailures,
    failedResponses: browserEvidence.summary.failedResponses,
    serverErrors: browserEvidence.summary.serverErrors,
    exactFiles: RF_W038_EXPECTED_FILES.length,
    movementConstantsUnchanged: matrix.summary.movementConstantsUnchanged,
    allChecksPassed:
      matrix.checks.allPassed && browserEvidence.summary.allPassed,
  };
  return {
    schema: RF_W038_SCHEMA,
    generatedAt: RF_W038_GENERATED_AT,
    workItem: RF_W038_WORK_ITEM,
    issue: RF_W038_ISSUE,
    status: RF_W038_STATUS,
    releaseMapping: { ...RF_W038_RELEASE_MAPPING },
    evidencePriority: [
      'original-client-FUN_004a41f0-return-code-2',
      'base-height-only-fail-closed-other-codes',
      'server-client-jump-parity-on-locked-witnesses',
      'fresh-headless-chromium-five-scenario-witness',
    ],
    scope: {
      appliedScope: 'base-height-only-return-code-2',
      runtimeIntegration: true,
      historicalW035FlagRetained:
        matrix.movementConstants.values.historicalW035AppliedToMovement
          === false,
      movementConstantsChanged: false,
      sharedIndexModified: false,
      releaseFilesModified: false,
      forbiddenCapabilitiesApplied: false,
    },
    summary,
    entryMatrix: matrix,
    browserEvidence,
    residualLedger: BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map(
      (entry) => ({ ...entry }),
    ),
    boundaries: [
      '仅接入 base-only code 2；返回码 0/1/3/4/5 与非法/缺失/越界采样均 fail-closed。',
      '第一/第二辅助面 f/w、三探针扫掠、静态 NIF 0x85、动态桥墙台阶黄金轨迹与游泳/水位保持未接入。',
      '浏览器坐标是隔离内存 DB 测试 fixture，不宣称自然漫游可达或原版动态等价。',
      '未修改移速、跳跃初速、重力、冷却或 ground > nextZ 落地规则；W035 历史 appliedToMovement=false 保留。',
    ],
  };
}

function buildRfW038Markdown(report, contentFileRecords) {
  const matrix = report.entryMatrix;
  const browser = report.browserEvidence;
  const lines = [
    '# RF-W038 base-only code 2 权威移动接入、17 Active Zone 入口矩阵与 Chromium 闭环',
    '',
    `> Work Item \`${report.workItem}\` / Issue \`${report.issue}\` / schema \`${report.schema}\``,
    `> generatedAt \`${report.generatedAt}\` / status \`${report.status}\``,
    '',
    '## 摘要',
    '',
    `- 17 Active Zone：${matrix.summary.presentTerrainZones} 个真实地形 + ${matrix.summary.missingTerrainZones} 个显式缺失；三类入口（server/client/jump）均逐区复算。`,
    `- 13 个真实区全部为 base-only code 2：server \`${matrix.summary.serverCode2Witnesses}/13\`、client \`${matrix.summary.clientCode2Witnesses}/13\`、jump \`${matrix.summary.jumpCode2Witnesses}/13\`。`,
    `- 缺失区 \`120/220/320/520\` 全部 \`terrain-unavailable\`、\`returnCode=null\`、\`usedCode2=false\`、不产生 applied base height。`,
    `- 伪造返回码 0/1/3/4/5 拒绝 \`${matrix.summary.forgedReturnCodesRejected}/5\`；伪造/缺失 code 2 canonical state 字段拒绝 \`${matrix.summary.forgedCode2StateRejected}/${matrix.summary.forgedCode2StateCasesTotal}\`；越界采样 \`${matrix.summary.outOfBoundsFailClosed}/3\` fail-closed，非法输入 \`${matrix.summary.invalidInputFailClosed}/1\` fail-closed。`,
    `- Fresh headless Chromium：${browser.summary.passed}/${browser.summary.scenarios} 场景通过，五类错误 \`${browser.summary.consoleErrors}/${browser.summary.pageErrors}/${browser.summary.requestFailures}/${browser.summary.failedResponses}/${browser.summary.serverErrors}\`。`,
    `- 移速 \`${matrix.movementConstants.values.worldUnitsPerSpeedPointPerSecond}\`、跳跃初速 \`${matrix.movementConstants.values.worldJumpInitialSpeedAt100}\`、重力 \`${matrix.movementConstants.values.worldJumpGravity}\`、冷却 \`${matrix.movementConstants.values.jumpPhysicsDefaults.landingCooldownMs}\` 与 W035 历史标记保持未变。`,
    '',
    '## 入口矩阵',
    '',
    '| Zone / 名称 | 类别 | 地形 | server | client | jump | 地面 | 结论 |',
    '| ---: | --- | --- | ---: | ---: | ---: | ---: | --- |',
    ...matrix.entries.map((entry) => {
      const ground = entry.terrainAvailable
        ? entry.witness.expectedGround
        : 'fallback 0';
      const conclusion = entry.terrainAvailable
        ? `code 2 / parity ${entry.checks.allPassed ? 'PASS' : 'FAIL'}`
        : `terrain-unavailable ${entry.checks.allPassed ? 'PASS' : 'FAIL'}`;
      return `| \`${entry.zoneId}\` ${entry.name} | ${entry.category} | ${entry.terrainAvailable ? 'present' : 'missing'} | \`${entry.server.returnCode ?? 'null'}\` | \`${entry.client.returnCode ?? 'null'}\` | \`${entry.jump.returnCode ?? 'null'}\` | \`${ground}\` | ${conclusion} |`;
    }),
    '',
    '## 失败闭合探针',
    '',
    `- 伪造返回码：${matrix.probes.forged.forgedReturnCodes.map((entry) => `\`${entry.returnCode}\`→\`${entry.blocker?.code ?? 'none'}\``).join('、')}。`,
    `- 伪造 code 2 高度改值：\`${matrix.probes.forged.returnCode2HeightMismatch.blockerCode}\`。`,
    `- 伪造/缺失 code 2 canonical state：\`${matrix.probes.forged.forgedStateConsistency.map((entry) => `\`${entry.id}\`→\`${entry.actualBlocker ?? 'none'}\``).join('、')}\`。`,
    `- 越界：server \`${matrix.probes.outOfBounds.server.blockerCode}\`、client \`${matrix.probes.outOfBounds.client.blockerCode}\`、jump \`${matrix.probes.outOfBounds.jump.blockerCode}\`。`,
    `- 非法输入：\`${matrix.probes.invalidInput.blockerCode}\`。`,
    '',
    '## Fresh Chromium 五场景',
    '',
    '| 场景 | Zone / 坐标 | 期望 | 观察 | 截图 | 错误 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...browser.scenarios.map((scenario) => {
      const support = scenario.observed.movement.terrainSupport;
      const expected = scenario.terrainAvailable
        ? `code 2 @ \`${scenario.expectedGround}\``
        : 'fail-closed';
      const observed = scenario.terrainAvailable
        ? `code 2 @ \`${support.ground}\` / authority \`${support.appliedToMovement}\``
        : `\`${support.blocker?.code}\` / used \`${support.usedCode2}\``;
      const errors = [
        scenario.diagnostics.consoleErrors.length,
        scenario.diagnostics.pageErrors.length,
        scenario.diagnostics.requestFailures.length,
        scenario.diagnostics.failedResponses.length,
        scenario.diagnostics.serverErrors.length,
      ].join('/');
      return `| \`${scenario.id}\` | ${scenario.zoneId} \`(${scenario.position.x},${scenario.position.y})\` | ${expected} | ${observed} | ${scenario.screenshotMetadata.bytes} B / ${scenario.screenshotMetadata.sampledColorCount} 色 / \`${scenario.screenshotMetadata.sha256}\` | \`${errors}\` |`;
    }),
    '',
    `- 浏览器：Google Chrome \`${browser.browser.version}\`，headless，SwiftShader WebGL；视口 \`${browser.viewport.width}×${browser.viewport.height}\`，DPR \`${browser.viewport.deviceScaleFactor}\`。`,
    `- 固定 rAF 协议：从 pre-warm 时间戳 \`${browser.preWarmRafTimestamp}\` 起按游戏帧推进，至少 warm ${browser.warmFrames} 帧并等待地形、模型、纹理、GPU 队列与水体运行态全部收敛，再精确 ramp ${browser.rampFrames} 帧回溯至冻结时间戳 \`${browser.fixedRafTimestamp}\`，使所有角色动画归零且相机吸附；同一冻结帧双截图要求 \`changedPixels=0\`。`,
    '- 水体运行态栅栏：等待 `waterAssets` 进入终态且 `ready` 记录 `gpuReady=true` 后才开始固定 rAF 冻结，避免异步 GPU 上传造成跨轮像素漂移。',
    '- 199 桥前场景使用固定相机 `yaw=-2.3123257401402455 / pitch=0.12 / distance=60`，目标 `199:z101:414 / building-ge-bridge05`；131/120 使用室内场景模型并保持缺失区无地形支撑。',
    '',
    '## 残余台账',
    '',
    '| ID | 领域 | 状态 | 要求 |',
    '| --- | --- | --- | --- |',
    ...report.residualLedger.map((entry) => (
      `| \`${entry.id}\` | \`${entry.area}\` | \`${entry.status}\` | ${entry.requirement} |`
    )),
    '',
    '## Exact-set 产物',
    '',
    '| 文件 | 字节 | 行数 | SHA-256 |',
    '| --- | ---: | ---: | --- |',
    ...contentFileRecords.map((record) => (
      `| \`${record.path}\` | ${record.bytes} | ${record.lines === null ? 'binary' : record.lines} | \`${record.sha256}\` |`
    )),
    '',
    `Exact-set 共 **${RF_W038_EXPECTED_FILES.length}** 个普通文件；上表列 **${contentFileRecords.length}** 个内容哈希，\`report.md\` 与自排除的 \`manifest.json\` 不列自哈希。`,
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w038-base-only-code2-authority.mjs',
    'node --check scripts/verify-rf-w038-base-only-code2-authority.mjs',
    'node --test --test-reporter=spec test/rf-w038-base-only-code2-authority.test.js test/rf-w038-base-only-code2-qa.test.js',
    'node scripts/qa-rf-w038-base-only-code2-authority.mjs --write',
    'node scripts/qa-rf-w038-base-only-code2-authority.mjs',
    'node scripts/verify-rf-w038-base-only-code2-authority.mjs --verify',
    '```',
    '',
  ];
  return lines.join('\n');
}

function assertSafeW038OutputDirectory(directory) {
  const resolved = path.resolve(directory);
  const base = path.basename(resolved);
  if (
    resolved === path.parse(resolved).root
    || !/^rf-w038(?:-|$)/.test(base)
  ) {
    throw new Error(`拒绝写入非 RF-W038 专用目录：${resolved}`);
  }
  return resolved;
}

function createStagingDirectory(resolvedOutputDirectory) {
  const parent = path.dirname(resolvedOutputDirectory);
  const base = path.basename(resolvedOutputDirectory);
  fs.mkdirSync(parent, { recursive: true });
  const staging = fs.mkdtempSync(
    path.join(parent, `.${base}.staging-`),
  );
  return staging;
}

export function buildRfW038OutputArtifacts({
  matrix,
  browserEvidence,
  screenshotBuffers,
}) {
  assert.equal(matrix?.schema, RF_W038_MATRIX_SCHEMA);
  assert.equal(browserEvidence?.schema, RF_W038_BROWSER_SCHEMA);
  assert.equal(browserEvidence.summary.failed, 0);
  assert.equal(browserEvidence.scenarios.length, RF_W038_SCENARIOS.length);
  const expectedScreenshots = RF_W038_SCENARIOS
    .map((scenario) => scenario.screenshot);
  const actualScreenshots = browserEvidence.scenarios
    .map((scenario) => scenario.screenshot);
  assert.deepEqual(actualScreenshots, expectedScreenshots);
  const report = buildRfW038Report({ matrix, browserEvidence });
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const buffers = new Map([
    ['matrix.json', Buffer.from(`${JSON.stringify(matrix, null, 2)}\n`)],
    [
      'browser-witness.json',
      Buffer.from(`${JSON.stringify(browserEvidence, null, 2)}\n`),
    ],
    ['report.json', Buffer.from(reportJson)],
  ]);
  for (const scenario of browserEvidence.scenarios) {
    const buffer = screenshotBuffers.get(scenario.screenshot);
    assert.ok(Buffer.isBuffer(buffer), `缺少截图缓存 ${scenario.screenshot}`);
    assert.equal(buffer.length, scenario.screenshotMetadata.bytes);
    assert.equal(sha256(buffer), scenario.screenshotMetadata.sha256);
    buffers.set(scenario.screenshot, buffer);
  }
  const contentFiles = RF_W038_EXPECTED_FILES
    .filter((name) => name !== 'report.md' && name !== 'manifest.json')
    .map((name) => {
      const buffer = buffers.get(name);
      assert.ok(Buffer.isBuffer(buffer), `缺少内容产物 ${name}`);
      return fileRecord(name, buffer);
    });
  const reportMarkdown = buildRfW038Markdown(report, contentFiles);
  buffers.set('report.md', Buffer.from(reportMarkdown));
  const manifestFiles = RF_W038_EXPECTED_FILES
    .filter((name) => name !== 'manifest.json')
    .map((name) => fileRecord(name, buffers.get(name)));
  const manifest = {
    schema: RF_W038_MANIFEST_SCHEMA,
    generatedAt: RF_W038_GENERATED_AT,
    workItem: RF_W038_WORK_ITEM,
    issue: RF_W038_ISSUE,
    status: RF_W038_STATUS,
    artifactContract: {
      expectedArtifactCount: RF_W038_EXPECTED_FILES.length,
      regularFilesOnly: true,
      reportSelfHashIncluded: false,
      selfExcluded: 'manifest.json',
      requiresByteIdenticalDoubleRun: true,
    },
    exactFileSet: [...RF_W038_EXPECTED_FILES],
    expectedArtifactCount: RF_W038_EXPECTED_FILES.length,
    files: manifestFiles,
    summary: { ...report.summary },
    repro: {
      write: 'node scripts/qa-rf-w038-base-only-code2-authority.mjs --write',
      verify: 'node scripts/verify-rf-w038-base-only-code2-authority.mjs --verify',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  buffers.set('manifest.json', Buffer.from(manifestJson));
  return {
    report,
    manifest,
    reportJson,
    reportMarkdown,
    manifestJson,
    buffers,
  };
}

export function writeRfW038OutputDirectory(
  outputDirectory,
  {
    matrix,
    browserEvidence,
    screenshotBuffers,
  },
) {
  const resolved = assertSafeW038OutputDirectory(outputDirectory);
  const artifacts = buildRfW038OutputArtifacts({
    matrix,
    browserEvidence,
    screenshotBuffers,
  });
  let staging = null;
  let backup = null;
  try {
    staging = createStagingDirectory(resolved);
    for (const name of RF_W038_EXPECTED_FILES) {
      const buffer = artifacts.buffers.get(name);
      assert.ok(Buffer.isBuffer(buffer), `缺少写入产物 ${name}`);
      fs.writeFileSync(path.join(staging, name), buffer);
    }
    const stagingCheck = verifyRfW038ArtifactDirectory(staging);
    if (stagingCheck.length > 0) {
      throw new Error(
        `RF-W038 staging 独立回读失败：${JSON.stringify(stagingCheck)}`,
      );
    }
    if (fs.existsSync(resolved)) {
      const stat = fs.lstatSync(resolved);
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`RF-W038 主输出路径不是普通目录：${resolved}`);
      }
      backup = `${resolved}.backup-${process.pid}-${Date.now()}`;
      fs.renameSync(resolved, backup);
    }
    fs.renameSync(staging, resolved);
    staging = null;
    if (backup) {
      fs.rmSync(backup, { recursive: true, force: true });
      backup = null;
    }
  } catch (error) {
    if (staging) {
      fs.rmSync(staging, { recursive: true, force: true });
    }
    if (backup && !fs.existsSync(resolved) && fs.existsSync(backup)) {
      fs.renameSync(backup, resolved);
      backup = null;
    }
    throw error;
  } finally {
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

export function verifyRfW038QaDirectory(
  directory = defaultOutputDirectory,
) {
  const mismatches = verifyRfW038ArtifactDirectory(directory);
  return {
    passed: mismatches.length === 0,
    checkedFiles: RF_W038_EXPECTED_FILES.length,
    matchedFiles: mismatches.length === 0
      ? RF_W038_EXPECTED_FILES.length
      : 0,
    mismatches,
  };
}

export function parseRfW038Args(argv) {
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
    '用法：node scripts/qa-rf-w038-base-only-code2-authority.mjs [选项]',
    '',
    '  --write   运行 17 区入口矩阵与 fresh headless Chromium 五场景取证，staging 校验后原子替换 10 文件 exact-set',
    '  --verify  只读回读既有 10 文件 exact-set 并通过独立 verifier',
    '  --help    显示帮助',
    '',
    '无参数等同于 --verify；任一场景或校验失败只写 rf-w038-browser-failure.json，不覆盖主 exact-set。',
    '',
  ].join('\n'));
}

function printWriteSummary(outputDirectory, artifacts) {
  const { report, manifestJson } = artifacts;
  process.stdout.write([
    '[qa-rf-w038-base-only-code2-authority] written',
    `zones=${report.entryMatrix.summary.activeZones} present=${report.entryMatrix.summary.presentTerrainZones} missing=${report.entryMatrix.summary.missingTerrainZones}`,
    `code2=server:${report.entryMatrix.summary.serverCode2Witnesses}/13 client:${report.entryMatrix.summary.clientCode2Witnesses}/13 jump:${report.entryMatrix.summary.jumpCode2Witnesses}/13`,
    `forgedRejected=${report.entryMatrix.summary.forgedReturnCodesRejected}/5 forgedState=${report.entryMatrix.summary.forgedCode2StateRejected}/${report.entryMatrix.summary.forgedCode2StateCasesTotal} outOfBounds=${report.entryMatrix.summary.outOfBoundsFailClosed}/3`,
    `browser=${report.summary.browserPassed}/${report.summary.browserScenarios} errors=${report.summary.consoleErrors}/${report.summary.pageErrors}/${report.summary.requestFailures}/${report.summary.failedResponses}/${report.summary.serverErrors}`,
    ...report.browserEvidence.scenarios.map((scenario) => (
      `${scenario.screenshot} ${scenario.screenshotMetadata.sha256}`
    )),
    `manifest.sha256=${sha256(manifestJson)}`,
    `output=${outputDirectory}`,
  ].join('\n'));
  process.stdout.write('\n');
}

function printReadbackSummary(directory) {
  const readback = verifyRfW038QaDirectory(directory);
  if (!readback.passed) {
    process.stderr.write(
      `RF-W038 只读回读失败：${JSON.stringify(readback.mismatches)}\n`,
    );
    return 1;
  }
  const reportText = fs.readFileSync(
    path.join(directory, 'report.json'),
    'utf8',
  );
  const report = JSON.parse(reportText);
  const manifestText = fs.readFileSync(
    path.join(directory, 'manifest.json'),
    'utf8',
  );
  process.stdout.write([
    '[qa-rf-w038-base-only-code2-authority] readback-match',
    `files=${readback.matchedFiles}/${readback.checkedFiles}`,
    `zones=${report.entryMatrix.summary.activeZones}`,
    `browser=${report.summary.browserPassed}/${report.summary.browserScenarios}`,
    `manifest.sha256=${sha256(manifestText)}`,
    ...report.browserEvidence.scenarios.map((scenario) => (
      `${scenario.screenshot} ${scenario.screenshotMetadata.sha256}`
    )),
  ].join('\n'));
  process.stdout.write('\n');
  return 0;
}

async function runBrowserEvidence(outputDirectory) {
  const matrix = buildRfW038EntryMatrix();
  if (!matrix.checks.allPassed) {
    throw new Error(
      `RF-W038 入口矩阵失败：${JSON.stringify(matrix.checks)}`,
    );
  }
  const scenarios = buildRfW038BrowserScenarios();
  let currentScenario = null;
  const scenarioRecords = [];
  const screenshotBuffers = new Map();
  let browser = null;
  try {
    browser = await chromium.launch({
      executablePath: RF_W038_CHROME_PATH,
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
      const app = createScenarioApplication(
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
          `[rf-w038] running ${index + 1}/${scenarios.length} ${currentScenario.id}\n`,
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
          `[rf-w038] captured ${currentScenario.id} ${result.record.screenshotMetadata.sha256}\n`,
        );
      } finally {
        await app.close().catch(() => {});
      }
    }
    const browserEvidence = buildRfW038BrowserEvidence(
      scenarioRecords,
      browserInfo,
    );
    if (browserEvidence.summary.failed !== 0) {
      throw new Error(
        `RF-W038 浏览器场景失败：${JSON.stringify(browserEvidence.summary)}`,
      );
    }
    const artifacts = writeRfW038OutputDirectory(outputDirectory, {
      matrix,
      browserEvidence,
      screenshotBuffers,
    });
    if (fs.existsSync(failureArtifactPath)) fs.rmSync(failureArtifactPath);
    printWriteSummary(outputDirectory, artifacts);
  } catch (error) {
    const failure = buildRfW038FailureArtifact({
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
    options = parseRfW038Args(process.argv.slice(2));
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
  const exitCode = printReadbackSummary(defaultOutputDirectory);
  if (exitCode !== 0) process.exitCode = exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W038 Chromium 取证失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
