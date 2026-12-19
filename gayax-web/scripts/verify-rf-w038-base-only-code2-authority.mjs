#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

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
import {
  getTerrain,
  terrainCollisionSnapshot,
} from '../src/terrain.js';
import {
  ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
  resolveTerrainSupportState,
} from '../src/terrain-height.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W038_VERIFIER_SCHEMA =
  'gayax-rf-w038-base-only-code2-authority-verifier-v1';
export const RF_W038_VERIFIER_WORK_ITEM = 'RF-W038';
export const RF_W038_VERIFIER_ISSUE = '#117';
export const RF_W038_VERIFIER_ARTIFACT_NAMES = Object.freeze([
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

const SCHEMAS = Object.freeze({
  matrix: 'gayax-rf-w038-active-zone-entry-matrix-v1',
  browser: 'gayax-rf-w038-base-only-code2-browser-witness-v1',
  report: 'gayax-rf-w038-base-only-code2-authority-report-v1',
  manifest: 'gayax-rf-w038-base-only-code2-authority-manifest-v1',
});
const WORK_ITEM = 'RF-W038';
const ISSUE = '#117';
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const STATUS =
  'base-only-code2-authority-integrated-with-browser-evidence-and-open-residuals';
const RELEASE_MAPPING = Object.freeze({
  status: 'integrated',
  version: '0.4.12',
  changeId: 'V052-01',
  requirement:
    '已由 root 映射为 v0.4.12 / V052-01，并同步 package、release-map、CHANGELOG 与发布追溯测试。',
});
const VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
const FIXED_RAF_TIMESTAMP = 160_000;
const WARM_FRAMES = 45;
const RAMP_FRAMES = 24;
const PRE_WARM_RAF_TIMESTAMP = 170_000;
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.01,
});
const ACTIVE_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '520', '599',
]);
const PRESENT_ZONE_IDS = Object.freeze([
  '121', '122', '131', '199', '221', '222', '299',
  '321', '322', '399', '410', '499', '599',
]);
const MISSING_ZONE_IDS = Object.freeze(['120', '220', '320', '520']);
const OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
const WITNESSES = Object.freeze([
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
const MISSING_WITNESSES = Object.freeze([
  Object.freeze({ zoneId: '120', x: 585, y: 1890 }),
  Object.freeze({ zoneId: '220', x: 1482.5, y: 3542.9 }),
  Object.freeze({ zoneId: '320', x: 2325, y: 3040 }),
  Object.freeze({ zoneId: '520', x: 637, y: 1886 }),
]);
const SCENARIO_SPECS = Object.freeze([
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
      viewport: Object.freeze(VIEWPORT),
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
const CHECK_KEYS = Object.freeze([
  'worldNameExact',
  'errorTextEmpty',
  'fixturePositionExact',
  'terrainSupportExact',
  'terrainZExact',
  'baseMapExact',
  'waterRuntimeSettled',
  'interiorReady',
  'outdoorSceneReady',
  'targetAssetReady',
  'sceneDrawn',
  'terrainDrawExact',
  'characterRenderReady',
  'cameraExact',
  'frozenRafExact',
  'diagnosticsClean',
  'screenshotValid',
  'viewportExact',
]);
const RESIDUAL_IDS = Object.freeze(
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map((entry) => entry.id),
);

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w038-base-only-code2-authority',
);
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function fileRecord(filePath, buffer) {
  return {
    path: filePath,
    bytes: buffer.length,
    lines: filePath.endsWith('.png')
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

function near(left, right, tolerance = 1e-9) {
  return (
    Number.isFinite(Number(left))
    && Number.isFinite(Number(right))
    && Math.abs(Number(left) - Number(right))
      <= tolerance * Math.max(1, Math.abs(Number(right)))
  );
}

function addMismatch(mismatches, code, details = {}) {
  mismatches.push({ code, ...details });
}

function fileContents(buffer) {
  return {
    path: buffer,
  };
}

function expectedResidualIds() {
  return [...RESIDUAL_IDS];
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
    residualIds: (result?.residuals ?? []).map((entry) => (
      typeof entry === 'string' ? entry : entry.id
    )),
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
  if (state?.supported !== true) {
    throw new Error('canonical state 必须 supported');
  }
  return cloneState(state);
}

function recomputeSupportStateConsistencyCases({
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

function recomputeForgedProbes() {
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
    return {
      returnCode,
      usedCode2: compact.usedCode2,
      appliedToMovement: compact.appliedToMovement,
      ground: compact.ground,
      blocker: compact.blocker,
      passed: (
        compact.usedCode2 === false
        && compact.appliedToMovement === false
        && compact.ground === 21
        && compact.blocker?.code === 'return-code-not-2'
        && compact.blocker?.returnCode === returnCode
      ),
    };
  });
  const consistencyCases = recomputeSupportStateConsistencyCases({
    x,
    y,
    z,
    baseHeight,
    canonical,
  });
  const mismatch = consistencyCases.find(
    (entry) => entry.id === 'support-height-world-mismatch',
  );
  if (!mismatch) {
    throw new Error('缺少 support-height-world-mismatch 负例');
  }
  const heightMismatch = {
    usedCode2: mismatch.usedCode2,
    appliedToMovement: mismatch.appliedToMovement,
    ground: mismatch.ground,
    blockerCode: mismatch.actualBlocker,
    passed: mismatch.passed,
  };
  return {
    returnCode2HeightMismatch: heightMismatch,
    forgedReturnCodes: rejections,
    forgedStateConsistency: consistencyCases,
    forgedCode2StateCasesTotal: consistencyCases.length,
    forgedCode2StateRejected:
      consistencyCases.filter((entry) => entry.passed).length,
    allPassed: rejections.every((entry) => entry.passed)
      && consistencyCases.every((entry) => entry.passed),
  };
}

function recomputeOutOfBoundsProbe() {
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

function recomputeInvalidInputProbe() {
  const result = compactSupportResult(
    resolveBaseOnlyCode2Support({
      terrain: getTerrain('299'),
      terrainAvailable: true,
      x: Number.NaN,
      y: 1,
      z: 2,
      baseHeight: 3,
      fallbackGround: 33,
    }),
  );
  return {
    usedCode2: result.usedCode2,
    appliedToMovement: result.appliedToMovement,
    ground: result.ground,
    blockerCode: result.blocker?.code ?? null,
    passed:
      result.usedCode2 === false
      && result.appliedToMovement === false
      && result.ground === 33
      && result.blocker?.code === 'support-input-invalid',
  };
}

function recomputeMovementConstants() {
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

function recomputeEntryChecks(zoneId, terrain, witness, server, client, jump) {
  const present = PRESENT_ZONE_IDS.includes(zoneId);
  const expectedGround = witness.expectedGround;
  const groundChecks = present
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
  const collisionClear = (result) => (
    result.collisionCalls === null
    || (
      result.collisionCalls.preliminary === false
      && result.collisionCalls.primary === false
      && result.collisionCalls.spatial === false
      && result.collisionCalls.secondary === false
    )
  );
  const checks = {
    terrainPresenceMatchesContract: Boolean(terrain) === present,
    serverMatchesContract: present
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
    clientMatchesContract: present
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
    jumpMatchesContract: present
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
      && [server, client, jump].every(collisionClear),
    residualLedgerExact: [server, client, jump].every((result) => (
      isDeepStrictEqual(result.residualIds, RESIDUAL_IDS)
    )),
  };
  checks.allPassed = Object.values(checks).every((value) => value === true);
  return checks;
}

function findWitness(zoneId) {
  const present = WITNESSES.find((entry) => entry.zoneId === zoneId);
  if (present) {
    return {
      x: present.x,
      y: present.y,
      expectedGround: present.expectedGround,
    };
  }
  const missing = MISSING_WITNESSES.find((entry) => entry.zoneId === zoneId);
  return {
    x: missing.x,
    y: missing.y,
    expectedGround: null,
  };
}

function recomputeMatrix() {
  const entries = ACTIVE_ZONE_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    const witness = findWitness(zoneId);
    const terrain = getTerrain(zoneId);
    const present = PRESENT_ZONE_IDS.includes(zoneId);
    const z = present ? witness.expectedGround : 0;
    const baseHeight = present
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
        terrainAvailable: present,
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
      residualIds: (jumpRaw.residuals ?? []).map((entry) => entry.id),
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
    return {
      zoneId,
      name: world.name,
      category: OUTDOOR_ZONE_IDS.includes(zoneId) ? 'outdoor' : 'interior',
      terrainAvailable: present,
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
      checks: recomputeEntryChecks(
        zoneId,
        terrain,
        witness,
        server,
        client,
        jump,
      ),
    };
  });
  const probes = {
    forged: recomputeForgedProbes(),
    outOfBounds: recomputeOutOfBoundsProbe(),
    invalidInput: recomputeInvalidInputProbe(),
  };
  const movementConstants = recomputeMovementConstants();
  const summary = {
    activeZones: ACTIVE_ZONE_IDS.length,
    presentTerrainZones: entries.filter((entry) => entry.terrainAvailable).length,
    missingTerrainZones: entries.filter((entry) => !entry.terrainAvailable).length,
    outdoorZones: entries.filter((entry) => entry.category === 'outdoor').length,
    interiorZones: entries.filter((entry) => entry.category === 'interior').length,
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
    activeZoneOrderExact: isDeepStrictEqual(
      entries.map((entry) => entry.zoneId),
      ACTIVE_ZONE_IDS,
    ),
    presentZoneOrderExact: isDeepStrictEqual(
      entries
        .filter((entry) => entry.terrainAvailable)
        .map((entry) => entry.zoneId)
        .sort(),
      [...PRESENT_ZONE_IDS].sort(),
    ),
    missingZoneOrderExact: isDeepStrictEqual(
      entries
        .filter((entry) => !entry.terrainAvailable)
        .map((entry) => entry.zoneId)
        .sort(),
      [...MISSING_ZONE_IDS].sort(),
    ),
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
    schema: SCHEMAS.matrix,
    generatedAt: GENERATED_AT,
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: STATUS,
    releaseMapping: { ...RELEASE_MAPPING },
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
    summary: { ...summary, allPassed: checks.allPassed },
  };
}

function expectedSceneForWorld(zoneId) {
  const world = WORLDS.get(zoneId);
  const layers = world?.clientMap?.baseMapRuntime?.layers ?? [];
  return {
    waterApplicable:
      Boolean(world?.waterPlacement)
      && world.waterPlacement.status !== 'not-applicable',
    zoneName: world.name,
    sourceZoneIds: layers.map((layer) => String(layer.sourceZoneId)),
    layerCount: layers.length,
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

function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

function validateScreenshot(
  mismatches,
  scenario,
  buffer,
  actualFileRecords,
) {
  const expectedPath = scenario.screenshot;
  const dimensions = pngDimensions(buffer);
  if (!dimensions) {
    addMismatch(mismatches, 'screenshot-invalid-png', {
      path: expectedPath,
    });
    return;
  }
  if (
    dimensions.width !== VIEWPORT.width
    || dimensions.height !== VIEWPORT.height
  ) {
    addMismatch(mismatches, 'screenshot-dimensions-mismatch', {
      path: expectedPath,
      actual: dimensions,
      expected: {
        width: VIEWPORT.width,
        height: VIEWPORT.height,
      },
    });
  }
  if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
    addMismatch(mismatches, 'screenshot-too-small', {
      path: expectedPath,
      actual: buffer.length,
      minimum: MINIMUM_SCREENSHOT_BYTES,
    });
  }
  let colors = 0;
  try {
    colors = sampledColorCount(buffer);
  } catch {
    addMismatch(mismatches, 'screenshot-decode-error', {
      path: expectedPath,
    });
    return;
  }
  if (colors <= 1) {
    addMismatch(mismatches, 'screenshot-solid-color', {
      path: expectedPath,
      colors,
    });
  }
  const metadata = scenario.screenshotMetadata;
  const actualRecord = actualFileRecords.get(expectedPath);
  if (!metadata || typeof metadata !== 'object') {
    addMismatch(mismatches, 'screenshot-metadata-missing', {
      path: expectedPath,
    });
    return;
  }
  if (
    metadata.path !== expectedPath
    || metadata.width !== dimensions.width
    || metadata.height !== dimensions.height
    || metadata.bytes !== buffer.length
    || metadata.sha256 !== sha256(buffer)
    || metadata.sampledColorCount !== colors
    || metadata.withinRunChangedPixels !== 0
    || metadata.overlayVisibleCount !== 0
  ) {
    addMismatch(mismatches, 'screenshot-metadata-mismatch', {
      path: expectedPath,
      actual: metadata,
      expected: {
        path: expectedPath,
        width: dimensions.width,
        height: dimensions.height,
        bytes: buffer.length,
        sha256: sha256(buffer),
        sampledColorCount: colors,
        withinRunChangedPixels: 0,
        overlayVisibleCount: 0,
      },
      fileRecord: actualRecord ?? null,
    });
  }
}

function validateBrowserScenario(
  mismatches,
  scenario,
  scenarioSpec,
  buffer,
  actualFileRecords,
) {
  const scene = expectedSceneForWorld(scenarioSpec.zoneId);
  const expected = {
    ...scenarioSpec,
    zoneName: scene.zoneName,
    sourceZoneIds: scene.sourceZoneIds,
    layerCount: scene.layerCount,
    environmentTotal: scene.environmentTotal,
    vegetationTotal: scene.vegetationTotal,
    scatterTotal: scene.scatterTotal,
    interiorModelId: scene.interiorModelId,
    cameraRequest: scenarioSpec.cameraRequest
      ? {
          ...scenarioSpec.cameraRequest,
          yaw: normalizeAngle(scenarioSpec.cameraRequest.yaw),
          viewport: { ...VIEWPORT },
        }
      : null,
  };
  const metadataFields = [
    'id',
    'zoneId',
    'zoneName',
    'kind',
    'position',
    'terrainAvailable',
    'expectedGround',
    'sourceZoneIds',
    'layerCount',
    'environmentTotal',
    'vegetationTotal',
    'scatterTotal',
    'interiorModelId',
    'targetInstanceId',
    'targetAssetId',
    'screenshot',
    'cameraRequest',
  ];
  for (const field of metadataFields) {
    if (!isDeepStrictEqual(scenario[field], expected[field])) {
      addMismatch(mismatches, 'browser-scenario-metadata-mismatch', {
        scenarioId: scenario.id,
        field,
        actual: scenario[field],
        expected: expected[field],
      });
    }
  }
  if (scenario.fixture?.mode !== 'isolated-memory-db-position-fixture') {
    addMismatch(mismatches, 'browser-fixture-mode-mismatch', {
      scenarioId: scenario.id,
    });
  }
  if (
    scenario.fixture?.worldId !== scenario.zoneId
    || Math.abs(Number(scenario.fixture?.x) - scenario.position.x) > 0.01
    || Math.abs(Number(scenario.fixture?.y) - scenario.position.y) > 0.01
  ) {
    addMismatch(mismatches, 'browser-fixture-position-mismatch', {
      scenarioId: scenario.id,
      actual: scenario.fixture,
    });
  }
  if (!isDeepStrictEqual(Object.keys(scenario.checks ?? {}).sort(), [...CHECK_KEYS].sort())) {
    addMismatch(mismatches, 'browser-check-key-set-mismatch', {
      scenarioId: scenario.id,
      actual: Object.keys(scenario.checks ?? {}).sort(),
      expected: [...CHECK_KEYS].sort(),
    });
  }
  if (!Object.values(scenario.checks ?? {}).every((value) => value === true)) {
    addMismatch(mismatches, 'browser-scenario-check-failed', {
      scenarioId: scenario.id,
      checks: scenario.checks,
    });
  }
  const diagnostics = scenario.diagnostics ?? {};
  for (const key of [
    'consoleErrors',
    'pageErrors',
    'requestFailures',
    'failedResponses',
    'serverErrors',
  ]) {
    if (!Array.isArray(diagnostics[key]) || diagnostics[key].length !== 0) {
      addMismatch(mismatches, 'browser-diagnostics-not-clean', {
        scenarioId: scenario.id,
        key,
        actual: diagnostics[key],
      });
    }
  }
  const observation = scenario.observed ?? {};
  const movement = observation.movement;
  const support = movement?.terrainSupport;
  const authority = movement?.terrainSupportAuthority;
  if (
    !movement
    || movement.grounded !== true
    || movement.speed !== 10
    || movement.terrainCollisionUsable !== scenario.terrainAvailable
    || Math.abs(movement.authoritativeX - scenario.position.x) > 0.5
    || Math.abs(movement.authoritativeY - scenario.position.y) > 0.5
  ) {
    addMismatch(mismatches, 'browser-movement-contract-mismatch', {
      scenarioId: scenario.id,
      actual: movement,
    });
  }
  const expectedZ = scenario.terrainAvailable ? scenario.expectedGround : 0;
  if (!near(movement?.rz, expectedZ, 1e-9)) {
    addMismatch(mismatches, 'browser-z-mismatch', {
      scenarioId: scenario.id,
      actual: movement?.rz,
      expected: expectedZ,
    });
  }
  if (
    !support
    || !authority
    || support.schema !== BASE_ONLY_CODE2_SUPPORT_SCHEMA
    || support.source !== BASE_ONLY_CODE2_SUPPORT_SOURCE
    || support.functionAddress !== BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS
    || support.scope !== 'base-height-only-return-code-2'
    || support.radiusClient !== BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT
    || support.mode !== BASE_ONLY_CODE2_SUPPORT_MODE
    || support.appliedAuxiliaryOrCollision !== false
    || !isDeepStrictEqual(support.residualIds, RESIDUAL_IDS)
    || authority.schema !== BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA
    || authority.source !== BASE_ONLY_CODE2_SUPPORT_SOURCE
    || authority.scope !== 'base-height-only-return-code-2'
    || !isDeepStrictEqual(authority.residualIds, RESIDUAL_IDS)
    || authority.applied?.baseHeightOnly !== true
    || authority.applied?.returnCode2Only !== true
    || authority.applied?.otherReturnCodesFailClosed !== true
    || authority.applied?.terrainUnavailableFailClosed !== true
    || authority.applied?.invalidInputFailClosed !== true
    || authority.notApplied?.auxiliarySurfacesFOrW !== true
    || authority.notApplied?.threeProbeSweepAndSideSlip !== true
    || authority.notApplied?.staticNifProxy0x85 !== true
    || authority.notApplied?.dynamicBridgeStepWallGoldenTrajectories !== true
    || authority.notApplied?.swimmingOrWaterLevel !== true
  ) {
    addMismatch(mismatches, 'browser-support-contract-mismatch', {
      scenarioId: scenario.id,
      support,
      authority,
    });
  }
  if (scenario.terrainAvailable) {
    if (
      support?.terrainAvailable !== true
      || support?.returnCode !== 2
      || support?.usedCode2 !== true
      || support?.appliedToMovement !== true
      || support?.supported !== true
      || support?.blocker !== null
      || support?.reason !== null
      || !near(support?.ground, scenario.expectedGround, 1e-9)
      || !near(support?.baseHeightWorld, scenario.expectedGround, 1e-9)
      || !near(
        support?.appliedBaseHeightWorld,
        scenario.expectedGround,
        1e-9,
      )
      || authority?.ready !== true
    ) {
      addMismatch(mismatches, 'browser-code2-support-mismatch', {
        scenarioId: scenario.id,
        support,
        authority,
      });
    }
  } else if (
    support?.terrainAvailable !== false
    || support?.returnCode !== null
    || support?.usedCode2 !== false
    || support?.appliedToMovement !== false
    || support?.supported !== false
    || support?.appliedBaseHeightWorld !== null
    || support?.blocker?.code !== 'terrain-unavailable'
    || support?.reason !== 'terrain-unavailable'
    || authority?.ready !== false
    || authority?.snapshot !== null
  ) {
    addMismatch(mismatches, 'browser-missing-failclosed-mismatch', {
      scenarioId: scenario.id,
      support,
      authority,
    });
  }
  const sceneObserved = observation.scene ?? {};
  if (
    !waterRuntimeSettled(
      sceneObserved.water,
      scene.waterApplicable,
    )
  ) {
    addMismatch(mismatches, 'browser-water-runtime-not-settled', {
      scenarioId: scenario.id,
      waterApplicable: scene.waterApplicable,
      actual: sceneObserved.water ?? null,
    });
  }
  const baseMap = sceneObserved.baseMap;
  if (
    !baseMap
    || String(baseMap.worldId) !== scenario.zoneId
    || baseMap.layerCount !== scenario.layerCount
  ) {
    addMismatch(mismatches, 'browser-base-map-mismatch', {
      scenarioId: scenario.id,
      actual: baseMap,
    });
  } else if (scenario.layerCount === 0) {
    if (
      baseMap.textureReady !== false
      || baseMap.layers.length !== 0
      || baseMap.requestLog.length !== 0
      || baseMap.failedLayerCount !== 0
      || baseMap.errorCount !== 0
    ) {
      addMismatch(mismatches, 'browser-base-map-mismatch', {
        scenarioId: scenario.id,
        actual: baseMap,
      });
    }
  } else if (
    baseMap.textureReady !== true
    || baseMap.uploadedLayerCount !== scenario.layerCount
    || baseMap.failedLayerCount !== 0
    || baseMap.errorCount !== 0
    || baseMap.blockers.length !== 0
    || baseMap.layers.length !== scenario.layerCount
    || baseMap.requestLog.length !== scenario.layerCount
    || baseMap.requestLog.some((entry) => entry.status !== 'ready')
    || baseMap.layers.some((layer, index) => (
      layer.layerIndex !== index
      || String(layer.sourceZoneId) !== scenario.sourceZoneIds[index]
      || layer.status !== 'ready'
    ))
    || sceneObserved.clientDetail?.texturesReady !== true
  ) {
    addMismatch(mismatches, 'browser-base-map-mismatch', {
      scenarioId: scenario.id,
      actual: baseMap,
      clientDetail: sceneObserved.clientDetail,
    });
  }
  if (scenario.kind === 'outdoor') {
    if (
      sceneObserved.environment?.total < scenario.environmentTotal
      || sceneObserved.environment?.loading !== 0
      || Object.keys(sceneObserved.environment?.errors ?? {}).length !== 0
      || sceneObserved.vegetation?.total < scenario.vegetationTotal
      || sceneObserved.vegetation?.loading !== 0
      || Object.keys(sceneObserved.vegetation?.errors ?? {}).length !== 0
      || sceneObserved.scatter?.total < scenario.scatterTotal
      || sceneObserved.scatter?.loading !== 0
      || Object.keys(sceneObserved.scatter?.errors ?? {}).length !== 0
      || sceneObserved.terrainDraw?.drawn <= 0
      || sceneObserved.terrainDraw?.fallbackDrawn !== 0
    ) {
      addMismatch(mismatches, 'browser-outdoor-scene-mismatch', {
        scenarioId: scenario.id,
        scene: sceneObserved,
      });
    }
  }
  if (scenario.interiorModelId) {
    const interior = sceneObserved.interiorScene;
    const model = sceneObserved.interiorModel;
    if (
      !interior
      || !model
      || model.id !== scenario.interiorModelId
      || model.status !== 'ready'
      || model.hasGpu !== true
      || model.error !== null
      || model.missingTextures.length !== 0
      || model.textureErrors.length !== 0
      || interior.total !== 1
      || interior.real !== 1
      || interior.loading !== 0
      || interior.failed !== 0
      || Object.keys(interior.errors).length !== 0
      || Object.keys(interior.textureErrors).length !== 0
    ) {
      addMismatch(mismatches, 'browser-interior-scene-mismatch', {
        scenarioId: scenario.id,
        interior,
        model,
      });
    }
  }
  if (scenario.terrainAvailable) {
    if (
      sceneObserved.terrainDraw?.drawn <= 0
      || sceneObserved.terrainDraw?.fallbackDrawn !== 0
    ) {
      addMismatch(mismatches, 'browser-terrain-draw-mismatch', {
        scenarioId: scenario.id,
        terrainDraw: sceneObserved.terrainDraw,
      });
    }
  } else if (
    sceneObserved.terrainDraw?.drawn !== 0
    || sceneObserved.terrainDraw?.fallbackDrawn !== 0
  ) {
    addMismatch(mismatches, 'browser-terrain-draw-mismatch', {
      scenarioId: scenario.id,
      terrainDraw: sceneObserved.terrainDraw,
    });
  }
  if (scenario.targetAssetId) {
    const target = sceneObserved.targetModel;
    const environment = sceneObserved.environment;
    if (
      !target
      || target.assetId !== scenario.targetAssetId
      || target.status !== 'ready'
      || target.hasGpu !== true
      || target.error !== null
      || Number(environment?.targetDrawn ?? 0) <= 0
    ) {
      addMismatch(mismatches, 'browser-target-asset-mismatch', {
        scenarioId: scenario.id,
        target,
        targetDrawn: environment?.targetDrawn,
      });
    }
  }
  const render = sceneObserved.characterRender;
  if (
    !render
    || render.loading !== 0
    || render.fallback !== 0
    || render.real <= 0
    || Object.keys(render.errors ?? {}).length !== 0
    || Object.keys(render.animationErrors ?? {}).length !== 0
    || render.faceLoading !== 0
  ) {
    addMismatch(mismatches, 'browser-character-render-mismatch', {
      scenarioId: scenario.id,
      render,
    });
  }
  if (!isDeepStrictEqual(observation.raf, {
    mode: 'frozen',
    fixedTimestamp: FIXED_RAF_TIMESTAMP,
    preWarmTimestamp: PRE_WARM_RAF_TIMESTAMP,
    warmFramesRequired: WARM_FRAMES,
    warmFramesSatisfied: true,
    rampFrames: RAMP_FRAMES,
    rampFramesRequired: RAMP_FRAMES,
  })) {
    addMismatch(mismatches, 'browser-raf-freeze-mismatch', {
      scenarioId: scenario.id,
      raf: observation.raf,
    });
  }
  if (
    observation.viewport?.innerWidth !== VIEWPORT.width
    || observation.viewport?.innerHeight !== VIEWPORT.height
    || observation.viewport?.scrollWidth > observation.viewport?.innerWidth
  ) {
    addMismatch(mismatches, 'browser-viewport-mismatch', {
      scenarioId: scenario.id,
      viewport: observation.viewport,
    });
  }
  const camera = observation.camera;
  if (scenario.cameraRequest) {
    if (
      !camera
      || Math.abs(
        normalizeAngle(camera.yaw - scenario.cameraRequest.yaw),
      ) > CAMERA_TOLERANCE.yaw
      || Math.abs(camera.pitch - scenario.cameraRequest.pitch)
        > CAMERA_TOLERANCE.pitch
      || Math.abs(camera.distance - scenario.cameraRequest.distance)
        > CAMERA_TOLERANCE.distance
    ) {
      addMismatch(mismatches, 'browser-camera-mismatch', {
        scenarioId: scenario.id,
        camera,
        expected: scenario.cameraRequest,
      });
    }
  }
  if (buffer) {
    validateScreenshot(
      mismatches,
      scenario,
      buffer,
      actualFileRecords,
    );
  }
}

function validateBrowserEvidence(
  mismatches,
  browserEvidence,
  buffers,
  actualFileRecords,
) {
  if (!browserEvidence || typeof browserEvidence !== 'object') {
    addMismatch(mismatches, 'browser-witness-missing');
    return;
  }
  const expectedTop = {
    schema: SCHEMAS.browser,
    generatedAt: GENERATED_AT,
    workItem: WORK_ITEM,
    issue: ISSUE,
    matrixSchema: SCHEMAS.matrix,
    viewport: { ...VIEWPORT },
    fixedRafTimestamp: FIXED_RAF_TIMESTAMP,
    preWarmRafTimestamp: PRE_WARM_RAF_TIMESTAMP,
    warmFrames: WARM_FRAMES,
    rampFrames: RAMP_FRAMES,
  };
  for (const [key, value] of Object.entries(expectedTop)) {
    if (!isDeepStrictEqual(browserEvidence[key], value)) {
      addMismatch(mismatches, 'browser-witness-top-level-mismatch', {
        field: key,
        actual: browserEvidence[key],
        expected: value,
      });
    }
  }
  if (
    !browserEvidence.browser
    || browserEvidence.browser.product !== 'Google Chrome'
    || typeof browserEvidence.browser.version !== 'string'
    || browserEvidence.browser.version.length === 0
    || browserEvidence.browser.version === 'unknown'
    || browserEvidence.browser.headless !== true
    || browserEvidence.browser.renderingPath !== 'swiftshader-webgl'
  ) {
    addMismatch(mismatches, 'browser-runtime-identity-mismatch', {
      actual: browserEvidence.browser,
    });
  }
  if (
    !Array.isArray(browserEvidence.scenarios)
    || browserEvidence.scenarios.length !== SCENARIO_SPECS.length
  ) {
    addMismatch(mismatches, 'browser-scenario-count-mismatch', {
      actual: browserEvidence.scenarios?.length ?? null,
      expected: SCENARIO_SPECS.length,
    });
    return;
  }
  for (let index = 0; index < SCENARIO_SPECS.length; index += 1) {
    const spec = SCENARIO_SPECS[index];
    const scenario = browserEvidence.scenarios[index];
    if (scenario.id !== spec.id || scenario.screenshot !== spec.screenshot) {
      addMismatch(mismatches, 'browser-scenario-order-mismatch', {
        index,
        actual: {
          id: scenario.id,
          screenshot: scenario.screenshot,
        },
        expected: {
          id: spec.id,
          screenshot: spec.screenshot,
        },
      });
    }
    if (scenario.matrixSchema !== SCHEMAS.matrix) {
      addMismatch(mismatches, 'browser-scenario-matrix-schema-mismatch', {
        scenarioId: scenario.id,
      });
    }
    validateBrowserScenario(
      mismatches,
      scenario,
      spec,
      buffers.get(spec.screenshot),
      actualFileRecords,
    );
  }
  const errorCount = (key) => browserEvidence.scenarios.reduce(
    (sum, scenario) => sum + (scenario.diagnostics?.[key]?.length ?? 0),
    0,
  );
  const expectedSummary = {
    scenarios: SCENARIO_SPECS.length,
    passed: SCENARIO_SPECS.length,
    failed: 0,
    screenshots: SCENARIO_SPECS.length,
    consoleErrors: errorCount('consoleErrors'),
    pageErrors: errorCount('pageErrors'),
    requestFailures: errorCount('requestFailures'),
    failedResponses: errorCount('failedResponses'),
    serverErrors: errorCount('serverErrors'),
    allPassed: true,
  };
  if (!isDeepStrictEqual(browserEvidence.summary, expectedSummary)) {
    addMismatch(mismatches, 'browser-summary-mismatch', {
      actual: browserEvidence.summary,
      expected: expectedSummary,
    });
  }
}

function recomputeReport(matrix, browserEvidence) {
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
    exactFiles: RF_W038_VERIFIER_ARTIFACT_NAMES.length,
    movementConstantsUnchanged: matrix.summary.movementConstantsUnchanged,
    allChecksPassed:
      matrix.checks.allPassed && browserEvidence.summary.allPassed,
  };
  return {
    schema: SCHEMAS.report,
    generatedAt: GENERATED_AT,
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: STATUS,
    releaseMapping: { ...RELEASE_MAPPING },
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

function recomputeMarkdown(report, contentFileRecords) {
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
    `Exact-set 共 **${RF_W038_VERIFIER_ARTIFACT_NAMES.length}** 个普通文件；上表列 **${contentFileRecords.length}** 个内容哈希，\`report.md\` 与自排除的 \`manifest.json\` 不列自哈希。`,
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

function recomputeManifest(report, actualFileRecords) {
  const files = RF_W038_VERIFIER_ARTIFACT_NAMES
    .filter((name) => name !== 'manifest.json')
    .map((name) => actualFileRecords.get(name));
  return {
    schema: SCHEMAS.manifest,
    generatedAt: GENERATED_AT,
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: STATUS,
    artifactContract: {
      expectedArtifactCount: RF_W038_VERIFIER_ARTIFACT_NAMES.length,
      regularFilesOnly: true,
      reportSelfHashIncluded: false,
      selfExcluded: 'manifest.json',
      requiresByteIdenticalDoubleRun: true,
    },
    exactFileSet: [...RF_W038_VERIFIER_ARTIFACT_NAMES],
    expectedArtifactCount: RF_W038_VERIFIER_ARTIFACT_NAMES.length,
    files,
    summary: { ...report.summary },
    repro: {
      write: 'node scripts/qa-rf-w038-base-only-code2-authority.mjs --write',
      verify: 'node scripts/verify-rf-w038-base-only-code2-authority.mjs --verify',
    },
  };
}

function readJsonFile(mismatches, name, buffers) {
  const buffer = buffers.get(name);
  if (!buffer) return null;
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    addMismatch(mismatches, 'json-invalid', { path: name });
    return null;
  }
}

export function verifyRfW038ArtifactDirectory(
  directory = defaultOutputDirectory,
) {
  const mismatches = [];
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(directory);
  } catch {
    addMismatch(mismatches, 'output-directory-missing', { directory });
    return mismatches;
  }
  if (directoryStat.isSymbolicLink()) {
    addMismatch(mismatches, 'output-directory-symlink', { directory });
    return mismatches;
  }
  if (!directoryStat.isDirectory()) {
    addMismatch(mismatches, 'output-directory-non-regular', { directory });
    return mismatches;
  }
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    addMismatch(mismatches, 'output-directory-read-error', { directory });
    return mismatches;
  }
  const actualNames = entries.map((entry) => entry.name).sort();
  const expectedNames = [...RF_W038_VERIFIER_ARTIFACT_NAMES].sort();
  if (!isDeepStrictEqual(actualNames, expectedNames)) {
    addMismatch(mismatches, 'exact-file-set-mismatch', {
      expected: expectedNames,
      actual: actualNames,
      missing: expectedNames.filter((name) => !actualNames.includes(name)),
      extra: actualNames.filter((name) => !expectedNames.includes(name)),
    });
  }
  const buffers = new Map();
  const actualFileRecords = new Map();
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    let stat;
    try {
      stat = fs.lstatSync(fullPath);
    } catch {
      addMismatch(mismatches, 'entry-stat-error', { path: entry.name });
      continue;
    }
    if (stat.isSymbolicLink() || entry.isSymbolicLink()) {
      addMismatch(mismatches, 'symlink-entry', { path: entry.name });
      if (expectedNames.includes(entry.name)) {
        addMismatch(mismatches, 'file-symlink', { path: entry.name });
      }
      continue;
    }
    if (!stat.isFile() || entry.isDirectory() || !entry.isFile()) {
      addMismatch(mismatches, 'non-regular-entry', { path: entry.name });
      if (expectedNames.includes(entry.name)) {
        addMismatch(mismatches, 'file-non-regular', { path: entry.name });
      }
      continue;
    }
    if (!expectedNames.includes(entry.name)) {
      addMismatch(mismatches, 'unexpected-entry', { path: entry.name });
      continue;
    }
    const buffer = fs.readFileSync(fullPath);
    buffers.set(entry.name, buffer);
    actualFileRecords.set(entry.name, fileRecord(entry.name, buffer));
  }
  for (const name of expectedNames) {
    if (actualNames.includes(name) && !actualFileRecords.has(name)) {
      continue;
    }
    if (!actualNames.includes(name)) {
      addMismatch(mismatches, 'file-missing', { path: name });
    }
  }
  if (actualFileRecords.size !== RF_W038_VERIFIER_ARTIFACT_NAMES.length) {
    return mismatches;
  }

  const matrix = readJsonFile(mismatches, 'matrix.json', buffers);
  const browserEvidence = readJsonFile(
    mismatches,
    'browser-witness.json',
    buffers,
  );
  const report = readJsonFile(mismatches, 'report.json', buffers);
  const manifest = readJsonFile(mismatches, 'manifest.json', buffers);
  const reportMarkdown = buffers.get('report.md')?.toString('utf8') ?? '';

  const expectedMatrix = recomputeMatrix();
  if (matrix && !isDeepStrictEqual(matrix, expectedMatrix)) {
    addMismatch(mismatches, 'matrix-recomputation-mismatch');
  }
  if (matrix) {
    const referencedZones = matrix.entries?.map((entry) => entry.zoneId);
    if (!isDeepStrictEqual(referencedZones, ACTIVE_ZONE_IDS)) {
      addMismatch(mismatches, 'matrix-zone-order-mismatch', {
        actual: referencedZones ?? null,
      });
    }
    if (
      matrix.summary?.activeZones !== 17
      || matrix.summary?.presentTerrainZones !== 13
      || matrix.summary?.missingTerrainZones !== 4
      || matrix.summary?.serverCode2Witnesses !== 13
      || matrix.summary?.clientCode2Witnesses !== 13
      || matrix.summary?.jumpCode2Witnesses !== 13
      || matrix.summary?.missingFailClosedEntries !== 4
      || matrix.summary?.forgedReturnCodesRejected !== 5
      || matrix.summary?.forgedCode2StateCasesTotal !== 33
      || matrix.summary?.forgedCode2StateRejected !== 33
      || matrix.summary?.outOfBoundsFailClosed !== 3
      || matrix.summary?.invalidInputFailClosed !== 1
    ) {
      addMismatch(mismatches, 'matrix-summary-contract-mismatch', {
        actual: matrix.summary ?? null,
      });
    }
  }
  validateBrowserEvidence(
    mismatches,
    browserEvidence,
    buffers,
    actualFileRecords,
  );
  if (report && manifest) {
    if (matrix && browserEvidence) {
      const expectedReport = recomputeReport(matrix, browserEvidence);
      if (!isDeepStrictEqual(report, expectedReport)) {
        addMismatch(mismatches, 'report-recomputation-mismatch');
      }
    }
    const reportedFiles = (
      report.entryMatrix?.summary?.activeZones === 17
      && report.browserEvidence?.summary?.allPassed === true
    );
    if (!reportedFiles) {
      addMismatch(mismatches, 'report-summary-mismatch', {
        summary: report.summary ?? null,
      });
    }
    if (
      report.schema !== SCHEMAS.report
      || report.generatedAt !== GENERATED_AT
      || report.workItem !== WORK_ITEM
      || report.issue !== ISSUE
      || report.status !== STATUS
    ) {
      addMismatch(mismatches, 'report-contract-mismatch');
    }
    if (
      report.summary?.activeZones !== 17
      || report.summary?.presentTerrainZones !== 13
      || report.summary?.missingTerrainZones !== 4
      || report.summary?.browserScenarios !== 5
      || report.summary?.browserPassed !== 5
      || report.summary?.browserFailed !== 0
      || report.summary?.screenshots !== 5
      || report.summary?.exactFiles !== 10
      || report.summary?.allChecksPassed !== true
      || report.summary?.consoleErrors !== 0
      || report.summary?.pageErrors !== 0
      || report.summary?.requestFailures !== 0
      || report.summary?.failedResponses !== 0
      || report.summary?.serverErrors !== 0
      || report.summary?.forgedCode2StateCasesTotal !== 33
      || report.summary?.forgedCode2StateRejected !== 33
    ) {
      addMismatch(mismatches, 'report-summary-mismatch', {
        actual: report.summary ?? null,
      });
    }
    const contentRecords = RF_W038_VERIFIER_ARTIFACT_NAMES
      .filter((name) => name !== 'report.md' && name !== 'manifest.json')
      .map((name) => actualFileRecords.get(name));
    const expectedMarkdown = recomputeMarkdown(report, contentRecords);
    if (reportMarkdown !== expectedMarkdown) {
      addMismatch(mismatches, 'report-markdown-mismatch');
    }
    if (
      /\| `report\.md` \|/.test(reportMarkdown)
      || /\| `manifest\.json` \|/.test(reportMarkdown)
    ) {
      addMismatch(mismatches, 'report-markdown-self-hash-included');
    }
    const expectedManifest = recomputeManifest(report, actualFileRecords);
    if (!isDeepStrictEqual(manifest, expectedManifest)) {
      addMismatch(mismatches, 'manifest-contract-mismatch');
    }
  }

  if (manifest) {
    if (manifest.schema !== SCHEMAS.manifest) {
      addMismatch(mismatches, 'manifest-schema-mismatch');
    }
    if (
      manifest.generatedAt !== GENERATED_AT
      || manifest.workItem !== WORK_ITEM
      || manifest.issue !== ISSUE
      || manifest.status !== STATUS
    ) {
      addMismatch(mismatches, 'manifest-metadata-mismatch');
    }
    if (
      manifest.artifactContract?.expectedArtifactCount !== 10
      || manifest.artifactContract?.regularFilesOnly !== true
      || manifest.artifactContract?.reportSelfHashIncluded !== false
      || manifest.artifactContract?.selfExcluded !== 'manifest.json'
      || manifest.artifactContract?.requiresByteIdenticalDoubleRun !== true
      || manifest.expectedArtifactCount !== 10
      || !isDeepStrictEqual(
        manifest.exactFileSet,
        RF_W038_VERIFIER_ARTIFACT_NAMES,
      )
    ) {
      addMismatch(mismatches, 'manifest-contract-mismatch');
    }
    const expectedManifestPaths = RF_W038_VERIFIER_ARTIFACT_NAMES.filter(
      (name) => name !== 'manifest.json',
    );
    if (
      !isDeepStrictEqual(
        (manifest.files ?? []).map((entry) => entry.path),
        expectedManifestPaths,
      )
    ) {
      addMismatch(mismatches, 'manifest-file-list-mismatch', {
        actual: (manifest.files ?? []).map((entry) => entry.path),
        expected: expectedManifestPaths,
      });
    }
    for (const record of manifest.files ?? []) {
      const actual = actualFileRecords.get(record.path);
      if (!actual) {
        addMismatch(mismatches, 'manifest-file-missing', {
          path: record.path,
        });
        continue;
      }
      if (record.bytes !== actual.bytes) {
        addMismatch(mismatches, 'file-bytes-mismatch', {
          path: record.path,
          actual: actual.bytes,
          expected: record.bytes,
        });
      }
      if (record.lines !== actual.lines) {
        addMismatch(mismatches, 'file-lines-mismatch', {
          path: record.path,
          actual: actual.lines,
          expected: record.lines,
        });
      }
      if (record.sha256 !== actual.sha256) {
        addMismatch(mismatches, 'file-sha256-mismatch', {
          path: record.path,
          actual: actual.sha256,
          expected: record.sha256,
        });
      }
    }
  }
  return mismatches;
}

export function parseRfW038VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w038-base-only-code2-authority.mjs [--verify|--help]',
    '',
    '  --verify  只读验证 10 文件 exact-set、独立重算 17 区矩阵、五场景、PNG、report 与 manifest',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

export function runRfW038VerifierCli(
  argv = process.argv.slice(2),
  directory = defaultOutputDirectory,
) {
  let parsed;
  try {
    parsed = parseRfW038VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (parsed.mode === 'help') {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
    };
  }
  const mismatches = verifyRfW038ArtifactDirectory(directory);
  if (mismatches.length > 0) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        `[verify-rf-w038-base-only-code2-authority] verify-failed exactFiles=${RF_W038_VERIFIER_ARTIFACT_NAMES.length} mismatches=${mismatches.length}`,
        ...mismatches.map((entry) => JSON.stringify(entry)),
        '',
      ].join('\n'),
    };
  }
  const manifestText = fs.readFileSync(
    path.join(directory, 'manifest.json'),
    'utf8',
  );
  const report = JSON.parse(
    fs.readFileSync(path.join(directory, 'report.json'), 'utf8'),
  );
  const checks = (
    RF_W038_VERIFIER_ARTIFACT_NAMES.length
    + ACTIVE_ZONE_IDS.length * 3
    + 24
    + report.entryMatrix.probes.forged.forgedStateConsistency.length
    + report.browserEvidence.scenarios.length * 18
  );
  return {
    exitCode: 0,
    stdout: [
      '[verify-rf-w038-base-only-code2-authority] readback-match',
      `exactFiles=${RF_W038_VERIFIER_ARTIFACT_NAMES.length}`,
      `zones=${ACTIVE_ZONE_IDS.length} scenarios=${report.browserEvidence.scenarios.length}`,
      `mismatches=0 checks=${checks}`,
      `manifest.sha256=${sha256(manifestText)}`,
      '',
    ].join('\n'),
    stderr: '',
  };
}

function main() {
  const result = runRfW038VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
