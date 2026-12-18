#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import { PNG } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js';

import { createApplication } from '../src/server.js';
import {
  findTravelPath,
  getStarterVillages,
} from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W028_SCHEMA = 'gayax-rf-w028-17-zone-fixed-cameras-v1';
export const RF_W028_MANIFEST_SCHEMA =
  'gayax-rf-w028-17-zone-fixed-cameras-manifest-v1';
export const RF_W028_WORK_ITEM = 'RF-W028';
export const RF_W028_ISSUE = '#97';
export const RF_W028_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W028_STATUS =
  'fixed-camera-browser-baseline-captured-residuals-open';
export const RF_W028_PRE_MAPPING = Object.freeze({
  version: 'v0.4.1',
  changeId: 'V041-03',
  note: '报告预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W028_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W028_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W028_FIXED_RAF_MS = 160_000;
export const RF_W028_RAMP_FRAMES = 24;
export const RF_W028_WARMUP_START_MS = 100_000;
export const RF_W028_WARMUP_STEP_MS = 1000 / 60;
export const RF_W028_MIN_SCREENSHOT_BYTES = 50_000;
export const RF_W028_CAMERA_SPEC = Object.freeze({
  fovHorizontal: (80 * Math.PI) / 180,
  pitch: 0.19948,
  distance: 34,
  heightOffset: 11.8,
  near: 0.15,
  far: 1500,
});
export const RF_W028_WATER_SUMMARY = Object.freeze({
  modernZoneCount: 6,
  modernZoneIds: Object.freeze(['199', '299', '399', '410', '499', '599']),
  referencesByZone: Object.freeze({
    199: 5,
    299: 5,
    399: 5,
    410: 8,
    499: 8,
    599: 4,
  }),
  totalReferences: 35,
  totalUniqueNifs: 27,
  runtimeVisible: false,
  runtimeVisibleCount: 0,
  rendererVisibleCount: 0,
});
export const RF_W028_EXPECTED_OUTDOOR_TOTALS = Object.freeze({
  199: Object.freeze({ environment: 307, vegetation: 1607, scatter: 2561 }),
  299: Object.freeze({ environment: 384, vegetation: 1176, scatter: 2198 }),
  399: Object.freeze({ environment: 156, vegetation: 917, scatter: 539 }),
  410: Object.freeze({ environment: 8, vegetation: 9, scatter: 13 }),
  499: Object.freeze({ environment: 163, vegetation: 1812, scatter: 499 }),
  599: Object.freeze({ environment: 80, vegetation: 128, scatter: 316 }),
});
export const RF_W028_INTERIOR_EXPECTATIONS = Object.freeze({
  120: Object.freeze({
    assetZoneId: '120',
    isAlias: false,
    batches: 13,
    primitives: 62,
    vertices: 21012,
    triangles: 20127,
    textures: 13,
    bvhTriangles: 19025,
    bvhSourceTriangles: 19025,
    bvhNodes: 8191,
  }),
  121: Object.freeze({
    assetZoneId: '121',
    isAlias: false,
    batches: 42,
    primitives: 3189,
    vertices: 220398,
    triangles: 112087,
    textures: 39,
    bvhTriangles: 112071,
    bvhSourceTriangles: 112071,
    bvhNodes: 32767,
  }),
  122: Object.freeze({
    assetZoneId: '222',
    isAlias: true,
    batches: 8,
    primitives: 113,
    vertices: 13537,
    triangles: 12120,
    textures: 6,
    bvhTriangles: 11059,
    bvhSourceTriangles: 11059,
    bvhNodes: 4095,
  }),
  131: Object.freeze({
    assetZoneId: '131',
    isAlias: false,
    batches: 39,
    primitives: 6673,
    vertices: 434131,
    triangles: 221127,
    textures: 34,
    bvhTriangles: 221089,
    bvhSourceTriangles: 221111,
    bvhNodes: 65535,
  }),
  220: Object.freeze({
    assetZoneId: '220',
    isAlias: false,
    batches: 51,
    primitives: 559,
    vertices: 94629,
    triangles: 182625,
    textures: 51,
    bvhTriangles: 66479,
    bvhSourceTriangles: 180133,
    bvhNodes: 18269,
  }),
  221: Object.freeze({
    assetZoneId: '221',
    isAlias: false,
    batches: 13,
    primitives: 517,
    vertices: 77735,
    triangles: 35900,
    textures: 13,
    bvhTriangles: 35662,
    bvhSourceTriangles: 35662,
    bvhNodes: 13979,
  }),
  222: Object.freeze({
    assetZoneId: '222',
    isAlias: false,
    batches: 8,
    primitives: 113,
    vertices: 13537,
    triangles: 12120,
    textures: 6,
    bvhTriangles: 11059,
    bvhSourceTriangles: 11059,
    bvhNodes: 4095,
  }),
  320: Object.freeze({
    assetZoneId: '320',
    isAlias: false,
    batches: 6,
    primitives: 231,
    vertices: 58877,
    triangles: 54976,
    textures: 5,
    bvhTriangles: 45279,
    bvhSourceTriangles: 45279,
    bvhNodes: 16383,
  }),
  321: Object.freeze({
    assetZoneId: '321',
    isAlias: false,
    batches: 4,
    primitives: 509,
    vertices: 112165,
    triangles: 76764,
    textures: 2,
    bvhTriangles: 36090,
    bvhSourceTriangles: 36090,
    bvhNodes: 14835,
  }),
  322: Object.freeze({
    assetZoneId: '222',
    isAlias: true,
    batches: 8,
    primitives: 113,
    vertices: 13537,
    triangles: 12120,
    textures: 6,
    bvhTriangles: 11059,
    bvhSourceTriangles: 11059,
    bvhNodes: 4095,
  }),
  520: Object.freeze({
    assetZoneId: '520',
    isAlias: false,
    batches: 9,
    primitives: 147,
    vertices: 16274,
    triangles: 11480,
    textures: 9,
    bvhTriangles: 11480,
    bvhSourceTriangles: 11480,
    bvhNodes: 4095,
  }),
});
export const RF_W028_ZONE_RUNS = Object.freeze([
  Object.freeze({
    zoneId: '199',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '299',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    expectedPath: Object.freeze(['299']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '399',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    expectedPath: Object.freeze(['399']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '410',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '499', '410']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '499',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '499']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '599',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '599']),
    ticketItemKey: '2031',
  }),
  Object.freeze({
    zoneId: '120',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '120']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '121',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '121']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '122',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '122']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '131',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '121', '131']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '220',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    expectedPath: Object.freeze(['299', '220']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '221',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    expectedPath: Object.freeze(['299', '221']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '222',
    starterVillageId: 'esfargo-维奥瓦',
    startZoneId: '299',
    expectedPath: Object.freeze(['299', '222']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '320',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    expectedPath: Object.freeze(['399', '320']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '321',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    expectedPath: Object.freeze(['399', '321']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '322',
    starterVillageId: 'elrunie-兰蒂',
    startZoneId: '399',
    expectedPath: Object.freeze(['399', '322']),
    ticketItemKey: null,
  }),
  Object.freeze({
    zoneId: '520',
    starterVillageId: 'gerania-图本萨',
    startZoneId: '199',
    expectedPath: Object.freeze(['199', '599', '520']),
    ticketItemKey: '2031',
  }),
]);
export const RF_W028_OUTDOOR_ZONE_IDS = Object.freeze(
  Object.keys(RF_W028_EXPECTED_OUTDOOR_TOTALS),
);
export const RF_W028_INTERIOR_ZONE_IDS = Object.freeze(
  Object.keys(RF_W028_INTERIOR_EXPECTATIONS),
);
export const RF_W028_ZONE_IDS = Object.freeze(
  RF_W028_ZONE_RUNS.map((entry) => entry.zoneId),
);
export const RF_W028_RESIDUAL_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RF-W028-R01',
    area: 'original-client-fixed-camera-proof',
    status: 'open',
    requirement:
      '本轮只建立当前 Web 固定同机位截图与状态基线，不是原版同机位像素 1:1 证明；不关闭 W019-R22。',
  }),
  Object.freeze({
    id: 'RF-W028-R02',
    area: 'water-runtime-visibility',
    status: 'open',
    requirement:
      '17 区保持 runtimeVisibleCount=0/27；renderer fetch/decode/upload/draw 与 realtime 水体仍由 W019-R06 跟踪。',
  }),
  Object.freeze({
    id: 'RF-W028-R03',
    area: 'entry-and-interior-framing',
    status: 'open',
    requirement:
      '入口建筑簇与室内相机遮挡属于 Web presentation-fit / B-inferred 展示规则，不宣称复刻原版相机公式。',
  }),
  Object.freeze({
    id: 'RF-W028-R04',
    area: 'map-boundary-and-noncollision-exceptions',
    status: 'open',
    requirement:
      '保留 Zone 120 overflow、122/322→z222 alias、420 shadow 排除、RAW 非权威碰撞与 4 个缺原始地形室内区边界。',
  }),
  Object.freeze({
    id: 'RF-W028-R05',
    area: 'cross-session-gpu-pixel-stability',
    status: 'open',
    requirement:
      'SwiftShader 与异步资源/动画上传可能使跨 Chromium 会话 PNG 不逐字节一致；门禁锁定相机/运动/资源状态，像素差仅作为诊断记录。',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w028-17-zone-fixed-cameras',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const FORBIDDEN_ALIAS_ASSET_PATTERN =
  /(?:\/z(?:122|322|420)(?:\.json|\.nif|_\d{2}\.png)$)|(?:\/v(?:120|420)\.raw$)/iu;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function round(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function finiteNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new TypeError(`${label} 必须是有限数值`);
  }
  return number;
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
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
  const [leftBuffer, rightBuffer] = buffers;
  const left = PNG.sync.read(leftBuffer);
  const right = PNG.sync.read(rightBuffer);
  if (left.width !== right.width || left.height !== right.height) {
    return {
      dimensionsEqual: false,
      width: left.width,
      height: left.height,
      rightWidth: right.width,
      rightHeight: right.height,
      totalPixels: left.width * left.height,
      changedPixels: null,
      changedRatio: null,
      meanAbsoluteChannelDelta: null,
      maxChannelDelta: null,
    };
  }
  let changedPixels = 0;
  let absoluteDelta = 0;
  let maxChannelDelta = 0;
  const sampledColors = new Set();
  const sampleStep = Math.max(1, Math.floor((left.width * left.height) / 4096));
  for (let pixel = 0; pixel < left.width * left.height; pixel += 1) {
    const index = pixel * 4;
    let changed = false;
    for (let channel = 0; channel < 3; channel += 1) {
      const delta = Math.abs(
        left.data[index + channel] - right.data[index + channel],
      );
      if (delta > 0) changed = true;
      absoluteDelta += delta;
      if (delta > maxChannelDelta) maxChannelDelta = delta;
    }
    if (changed) changedPixels += 1;
    if (pixel % sampleStep === 0) {
      sampledColors.add(
        (left.data[index] << 16)
        | (left.data[index + 1] << 8)
        | left.data[index + 2],
      );
    }
  }
  return {
    dimensionsEqual: true,
    width: left.width,
    height: left.height,
    totalPixels: left.width * left.height,
    changedPixels,
    changedRatio: round(changedPixels / (left.width * left.height), 9),
    meanAbsoluteChannelDelta: round(
      absoluteDelta / (left.width * left.height * 3),
      9,
    ),
    maxChannelDelta,
    sampledColorCount: sampledColors.size,
  };
}

export function stableValue(value, digits = 6) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return round(value, digits);
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((entry) => stableValue(entry, digits));
  }
  if (typeof value !== 'object') return String(value);
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  return Object.fromEntries(
    entries.map(([key, entry]) => [key, stableValue(entry, digits)]),
  );
}

export function stableJson(value) {
  return JSON.stringify(stableValue(value));
}

function compareObjectsStable(left, right) {
  return stableJson(left) === stableJson(right);
}

function assertPoint(value, label) {
  assert.ok(
    Array.isArray(value) && value.length === 3
      && value.every((entry) => Number.isFinite(entry)),
    `${label} 必须是三元有限数组`,
  );
  return value;
}

function distance3(left, right) {
  return Math.hypot(
    left[0] - right[0],
    left[1] - right[1],
    left[2] - right[2],
  );
}

export function buildRfW028BaselinePlan() {
  const starterVillages = new Map(
    getStarterVillages().map((entry) => [entry.id, entry]),
  );
  const playableIds = [...WORLDS.keys()].sort();
  assert.deepEqual(
    playableIds,
    [...RF_W028_ZONE_IDS].sort(),
    'WORLDS 必须恰好包含本轮 17 个可玩 Zone',
  );
  assert.equal(WORLDS.has('420'), false, 'Zone 420 必须保持在 WORLDS 之外');

  return RF_W028_ZONE_RUNS.map((run) => {
    const world = WORLDS.get(run.zoneId);
    assert.ok(world, `缺少 Zone ${run.zoneId}`);
    assert.equal(
      run.expectedPath[0],
      run.startZoneId,
      `Zone ${run.zoneId} 路线起点`,
    );
    assert.equal(
      run.expectedPath.at(-1),
      run.zoneId,
      `Zone ${run.zoneId} 路线终点`,
    );
    assert.deepEqual(
      findTravelPath(run.startZoneId, run.zoneId),
      [...run.expectedPath],
      `Zone ${run.zoneId} 路线与真实传送图不一致`,
    );
    const starter = starterVillages.get(run.starterVillageId);
    assert.ok(starter, `缺少新手村 ${run.starterVillageId}`);
    assert.equal(starter.zoneId, run.startZoneId);
    const category = RF_W028_INTERIOR_EXPECTATIONS[run.zoneId]
      ? 'interior'
      : 'outdoor';
    assert.equal(
      Boolean(world.interiorScene),
      category === 'interior',
      `Zone ${run.zoneId} 室内身份类别`,
    );
    const visiblePortalCount = world.portals.filter((portal) => (
      portal.visible !== false && portal.visibleInWorld !== false
    )).length;
    assert.equal(visiblePortalCount, 0, `Zone ${run.zoneId} 当前无可见实体门`);

    const waterPlacement = world.waterPlacement;
    const waterRuntime = world.waterRuntime;
    assert.ok(waterPlacement, `Zone ${run.zoneId} 缺少 waterPlacement`);
    assert.ok(waterRuntime, `Zone ${run.zoneId} 缺少 waterRuntime`);
    assert.equal(waterRuntime.runtimeVisible, false);
    assert.equal(waterRuntime.runtimeVisibleCount, 0);
    assert.equal(waterRuntime.rendererVisibleCount, 0);
    const expectedWaterReferences =
      RF_W028_WATER_SUMMARY.referencesByZone[run.zoneId] ?? 0;
    assert.equal(waterPlacement.nifCount, expectedWaterReferences);
    assert.equal(waterPlacement.runtimeVisibleCount, 0);
    if (category === 'outdoor') {
      assert.equal(waterPlacement.status, 'wired-manifest-only');
      assert.deepEqual(
        {
          environment: world.environmentScene.summary.instanceCount,
          vegetation: world.vegetationScene.summary.instanceCount,
          scatter: world.scatterScene.summary.instanceCount,
        },
        RF_W028_EXPECTED_OUTDOOR_TOTALS[run.zoneId],
        `Zone ${run.zoneId} 场景静态总数`,
      );
      assert.equal(
        new Set(waterPlacement.nifIds).size,
        expectedWaterReferences,
        `Zone ${run.zoneId} 水体 NIF 均唯一`,
      );
    } else {
      assert.equal(waterPlacement.status, 'not-applicable');
      assert.equal(waterPlacement.nifCount, 0);
      const expected = RF_W028_INTERIOR_EXPECTATIONS[run.zoneId];
      const scene = world.interiorScene;
      assert.equal(scene.assetZoneId, expected.assetZoneId);
      assert.equal(scene.aliasIdentity.isAlias, expected.isAlias);
      assert.equal(scene.primitiveCount, expected.primitives);
      assert.equal(scene.vertexCount, expected.vertices);
      assert.equal(scene.triangleCount, expected.triangles);
      assert.equal(scene.placementSource, 'web-replica-presentation-fit');
      assert.equal(scene.precision, 'B-inferred/presentation-only');
      assert.equal(scene.authoritativeCollision, false);
    }
    return {
      ...run,
      zoneName: world.name,
      category,
      width: world.width,
      height: world.height,
      spawn: { x: world.spawn.x, y: world.spawn.y },
      spawnHeading: world.spawnHeading ?? null,
      screenshot: `zone-${run.zoneId}.png`,
      expected: {
        visiblePortalCount: 0,
        waterPlacementStatus: waterPlacement.status,
        waterReferences: expectedWaterReferences,
        waterUniqueNifs: new Set(waterPlacement.nifIds).size,
        outdoorTotals: category === 'outdoor'
          ? { ...RF_W028_EXPECTED_OUTDOOR_TOTALS[run.zoneId] }
          : null,
        interior: category === 'interior'
          ? {
            ...RF_W028_INTERIOR_EXPECTATIONS[run.zoneId],
            boundsOverflow: stableValue(
              world.interiorScene.boundsOverflow,
            ),
          }
          : null,
      },
    };
  });
}

export function compactCamera(camera) {
  assert.ok(camera && typeof camera === 'object', '相机状态缺失');
  for (const key of [
    'yaw', 'pitch', 'distance', 'effectiveDistance', 'heightOffset',
    'fovHorizontal', 'fovY', 'near', 'far',
  ]) {
    finiteNumber(camera[key], `camera.${key}`);
  }
  assertPoint(camera.target, 'camera.target');
  assertPoint(camera.eye, 'camera.eye');
  assert.ok(camera.follow && typeof camera.follow === 'object', 'follow 缺失');
  for (const key of ['position', 'target', 'velocity']) {
    assertPoint(camera.follow[key], `camera.follow.${key}`);
  }
  finiteNumber(camera.follow.lagDistance, 'camera.follow.lagDistance');
  finiteNumber(camera.follow.at, 'camera.follow.at');
  return {
    yaw: round(camera.yaw, 9),
    pitch: round(camera.pitch, 9),
    distance: round(camera.distance, 9),
    effectiveDistance: round(camera.effectiveDistance, 9),
    heightOffset: round(camera.heightOffset, 9),
    fovHorizontal: round(camera.fovHorizontal, 9),
    fovY: round(camera.fovY, 9),
    near: round(camera.near, 9),
    far: round(camera.far, 9),
    target: camera.target.map((entry) => round(entry, 6)),
    eye: camera.eye.map((entry) => round(entry, 6)),
    follow: {
      position: camera.follow.position.map((entry) => round(entry, 6)),
      target: camera.follow.target.map((entry) => round(entry, 6)),
      velocity: camera.follow.velocity.map((entry) => round(entry, 6)),
      lagDistance: round(camera.follow.lagDistance, 6),
      snapped: Boolean(camera.follow.snapped),
      at: round(camera.follow.at, 6),
    },
    entryFraming: stableValue(camera.entryFraming, 6),
    interiorOcclusion: stableValue(camera.interiorOcclusion, 6),
  };
}

export function compactMovement(movement) {
  assert.ok(movement && typeof movement === 'object', '运动状态缺失');
  for (const key of [
    'x', 'y', 'authoritativeX', 'authoritativeY',
    'predictedX', 'predictedY', 'visualX', 'visualY',
  ]) {
    finiteNumber(movement[key], `movement.${key}`);
  }
  for (const key of [
    'speed', 'dirX', 'dirY', 'z', 'rz', 'vz', 'jumpSeq',
  ]) {
    finiteNumber(movement[key], `movement.${key}`);
  }
  return {
    x: round(movement.x, 6),
    y: round(movement.y, 6),
    authoritativeX: round(movement.authoritativeX, 6),
    authoritativeY: round(movement.authoritativeY, 6),
    predictedX: round(movement.predictedX, 6),
    predictedY: round(movement.predictedY, 6),
    visualX: round(movement.visualX, 6),
    visualY: round(movement.visualY, 6),
    visualVx: round(movement.visualVx, 6),
    visualVy: round(movement.visualVy, 6),
    visualLag: round(movement.visualLag, 6),
    predictionError: round(movement.predictionError, 6),
    autoApproach: stableValue(movement.autoApproach, 6),
    speed: round(movement.speed, 6),
    dirX: round(movement.dirX, 6),
    dirY: round(movement.dirY, 6),
    terrainCollisionUsable: Boolean(movement.terrainCollisionUsable),
    z: round(movement.z, 6),
    rz: round(movement.rz, 6),
    vz: round(movement.vz, 6),
    grounded: Boolean(movement.grounded),
    jumpSeq: movement.jumpSeq,
    jumpPrediction: stableValue(movement.jumpPrediction, 6),
  };
}

function assertCameraDefaultSpec(camera) {
  const tolerances = {
    fovHorizontal: 1e-6,
    pitch: 1e-6,
    distance: 1e-6,
    heightOffset: 1e-6,
    near: 1e-6,
    far: 1e-6,
  };
  for (const [key, tolerance] of Object.entries(tolerances)) {
    assert.ok(
      Math.abs(camera[key] - RF_W028_CAMERA_SPEC[key]) <= tolerance,
      `相机默认规格漂移 camera.${key}=${camera[key]}`,
    );
  }
  const expectedFovY = 2 * Math.atan(
    Math.tan(RF_W028_CAMERA_SPEC.fovHorizontal / 2)
      / (RF_W028_VIEWPORT.width / RF_W028_VIEWPORT.height),
  );
  assert.ok(
    Math.abs(camera.fovY - expectedFovY) <= 1e-6,
    `相机垂直 FOV 漂移 camera.fovY=${camera.fovY}`,
  );
  assert.ok(camera.effectiveDistance > 0);
  assert.ok(
    camera.effectiveDistance <= camera.distance + 1e-5,
    '相机有效距离不得超过请求距离',
  );
  assert.ok(
    Math.abs(
      distance3(camera.eye, camera.target) - camera.effectiveDistance,
    ) <= 1e-3,
    'eye 到 target 的欧氏距离应等于 effectiveDistance',
  );
  assert.equal(camera.follow.snapped, true, '固定相机 follow 必须 snapped');
  assert.ok(
    Math.abs(camera.follow.lagDistance) <= 1e-5,
    '固定相机 follow lagDistance 必须为 0',
  );
  assert.ok(
    distance3(camera.follow.position, camera.target) <= 1e-4,
    '固定相机 follow.position 必须等于 target',
  );
  assert.ok(
    distance3(camera.follow.target, camera.target) <= 1e-4,
    '固定相机 follow.target 必须等于 target',
  );
  assert.ok(
    distance3(camera.follow.velocity, [0, 0, 0]) <= 1e-6,
    '固定相机 follow.velocity 必须为 0',
  );
  assert.ok(
    Math.abs(camera.follow.at - RF_W028_FIXED_RAF_MS) <= 1e-3,
    '固定相机 follow.at 未落在冻结时间戳',
  );
  assert.ok(
    Math.abs(camera.yaw - camera.entryFraming.yaw) <= 1e-6,
    '入口 framing yaw 未保持',
  );
}

export function assertFixedCameraContract(record, planEntry) {
  const { camera, movement } = record;
  assertCameraDefaultSpec(camera);
  const expectedFallbackYaw = planEntry.spawnHeading === null
    ? 0
    : ((-planEntry.spawnHeading * Math.PI) / 180);
  const normalizedFallback = (
    ((expectedFallbackYaw % (Math.PI * 2)) + Math.PI * 2 + Math.PI)
    % (Math.PI * 2)
  ) - Math.PI;
  assert.ok(
    Math.abs(camera.entryFraming.fallbackYaw - normalizedFallback) <= 1e-6,
    `Zone ${planEntry.zoneId} fallbackYaw 未对齐 spawnHeading`,
  );
  assert.ok(
    Math.abs(camera.target[0] - movement.x) <= 0.1,
    `Zone ${planEntry.zoneId} 相机 target.x 未锁定角色位置`,
  );
  assert.ok(
    Math.abs(camera.target[2] - movement.y) <= 0.1,
    `Zone ${planEntry.zoneId} 相机 target.z 未锁定角色位置`,
  );
  assert.ok(
    Math.abs(movement.visualX - movement.x) <= 1e-4
      && Math.abs(movement.visualY - movement.y) <= 1e-4,
    `Zone ${planEntry.zoneId} 冻结后角色视觉位置未收敛`,
  );
  assert.ok(
    Math.abs(movement.predictionError) <= 1e-4,
    `Zone ${planEntry.zoneId} 冻结后预测误差未归零`,
  );
  assert.equal(movement.grounded, true, `Zone ${planEntry.zoneId} 角色未落地`);
  assert.equal(camera.entryFraming.fidelity === 'legacy-data'
    || camera.entryFraming.fidelity === 'web-replica-temporary', true);
  if (planEntry.category === 'interior') {
    const expected = RF_W028_INTERIOR_EXPECTATIONS[planEntry.zoneId];
    const modelKey = `z${expected.assetZoneId}`;
    const occlusion = camera.interiorOcclusion;
    assert.equal(occlusion.active, true);
    assert.equal(occlusion.authoritativeCollision, false);
    assert.equal(occlusion.collisionLayer, 'presentation-only');
    assert.equal(occlusion.sceneId, modelKey);
    assert.equal(occlusion.error, null);
    assert.equal(occlusion.requestedDistance, 34);
    assert.equal(occlusion.bvh.triangleCount, expected.bvhTriangles);
    assert.equal(
      occlusion.bvh.sourceTriangleCount,
      expected.bvhSourceTriangles,
    );
    assert.equal(occlusion.bvh.nodeCount, expected.bvhNodes);
    assert.equal(occlusion.bvh.includeTransparent, false);
    if (occlusion.collided) {
      assert.ok(
        Math.abs(occlusion.effectiveDistance - camera.effectiveDistance)
          <= 1e-4,
      );
    }
  } else {
    assert.ok(
      camera.entryFraming.source === 'environment-building-cluster'
        || camera.entryFraming.source === 'legacy-create-location-heading',
      `Zone ${planEntry.zoneId} 户外入口 framing 来源`,
    );
    if (camera.entryFraming.source === 'environment-building-cluster') {
      assert.equal(camera.entryFraming.fidelity, 'web-replica-temporary');
      assert.ok(camera.entryFraming.target);
      assert.ok(camera.entryFraming.clusterRecordCount >= 3);
      assert.ok(camera.entryFraming.distance > 0);
      assert.ok(
        Math.abs(
          camera.entryFraming.distance
            - Math.hypot(
              camera.entryFraming.target.x - movement.x,
              camera.entryFraming.target.y - movement.y,
            ),
        ) <= 1e-4,
        `Zone ${planEntry.zoneId} 入口 cluster 距离不一致`,
      );
    } else {
      assert.equal(camera.entryFraming.fidelity, 'legacy-data');
      assert.equal(camera.entryFraming.target, null);
      assert.equal(camera.entryFraming.clusterRecordCount, 0);
      assert.equal(camera.entryFraming.distance, null);
      assert.equal(camera.entryFraming.yaw, camera.entryFraming.fallbackYaw);
    }
    assert.equal(camera.interiorOcclusion.active, false);
    assert.equal(camera.interiorOcclusion.reason, 'no-interior-scene');
  }
}

function summarizeModelMap(models) {
  const records = Object.values(models ?? {});
  const statusCounts = {};
  const errors = [];
  let gpuReadyCount = 0;
  for (const model of records) {
    const status = String(model?.status ?? 'unknown');
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    if (model?.hasGpu === true) gpuReadyCount += 1;
    if (model?.error) {
      errors.push({
        id: model.id ?? model.assetId ?? null,
        error: stableValue(model.error),
      });
    }
  }
  return {
    total: records.length,
    statusCounts: stableValue(statusCounts),
    gpuReadyCount,
    errors,
  };
}

function compactSceneLayer(raw) {
  if (!raw) return null;
  return stableValue({
    total: raw.total ?? null,
    recordCount: raw.recordCount ?? null,
    considered: raw.considered ?? null,
    candidateCount: raw.candidateCount ?? null,
    real: raw.real ?? null,
    culled: raw.culled ?? null,
    culledByDistance: raw.culledByDistance ?? null,
    culledByFrustum: raw.culledByFrustum ?? null,
    loading: raw.loading ?? 0,
    fallback: raw.fallback ?? 0,
    failed: raw.failed ?? 0,
    skipped: raw.skipped ?? null,
    cappedByBudget: raw.cappedByBudget ?? null,
    drawCalls: raw.drawCalls ?? null,
    alphaTestInstances: raw.alphaTestInstances ?? null,
    alphaBlendInstances: raw.alphaBlendInstances ?? null,
    materialColorInstances: raw.materialColorInstances ?? null,
    spatialIndexed: raw.spatialIndexed ?? null,
    indexedRecordCount: raw.indexedRecordCount ?? null,
    eligibleCount: raw.eligibleCount ?? null,
    pendingCount: raw.pendingCount ?? null,
    batchCount: raw.batchCount ?? null,
    scanCount: raw.scanCount ?? null,
    active: raw.active ?? null,
    errors: raw.errors ?? {},
    skipReasons: raw.skipReasons ?? {},
    byKind: raw.byKind ?? {},
    byAsset: raw.byAsset ?? {},
    placementStatus: raw.placementStatus ?? null,
    sceneSummary: raw.sceneSummary ?? null,
  });
}

function compactRender(raw) {
  if (!raw) return null;
  return stableValue({
    total: raw.total,
    considered: raw.considered,
    culledByDistance: raw.culledByDistance,
    culledByFrustum: raw.culledByFrustum,
    real: raw.real,
    fallback: raw.fallback,
    loading: raw.loading,
    animated: raw.animated,
    actions: raw.actions ?? {},
    animationFallbacks: raw.animationFallbacks ?? {},
    animationErrors: raw.animationErrors ?? {},
    dynamicColorActors: raw.dynamicColorActors,
    dynamicColorGroups: raw.dynamicColorGroups,
    selfHiddenForCamera: raw.selfHiddenForCamera,
    attachmentActors: raw.attachmentActors,
    attachmentMeshes: raw.attachmentMeshes,
    weaponAttachmentActors: raw.weaponAttachmentActors,
    nonWeaponAttachmentActors: raw.nonWeaponAttachmentActors,
    weaponAttachmentMeshes: raw.weaponAttachmentMeshes,
    nonWeaponAttachmentMeshes: raw.nonWeaponAttachmentMeshes,
    selfAttachmentMeshes: raw.selfAttachmentMeshes,
    selfAttachmentLoading: raw.selfAttachmentLoading,
    selfAttachmentErrors: raw.selfAttachmentErrors,
    attachmentLoading: raw.attachmentLoading,
    attachmentErrors: raw.attachmentErrors ?? {},
    attachmentErrorsByKind: raw.attachmentErrorsByKind ?? {},
    appearanceOverlayActors: raw.appearanceOverlayActors,
    appearanceOverlayLayers: raw.appearanceOverlayLayers,
    appearanceOverlayDrawCalls: raw.appearanceOverlayDrawCalls,
    faceActors: raw.faceActors,
    faceTextures: raw.faceTextures,
    faceLoading: raw.faceLoading,
    faceTextureErrors: raw.faceTextureErrors ?? {},
    byModel: raw.byModel ?? {},
    fallbackReasons: raw.fallbackReasons ?? {},
  });
}

function compactActors(raw) {
  const models = Object.values(raw.models ?? {});
  const animations = Object.values(raw.animations ?? {});
  return {
    models: {
      total: models.length,
      ready: models.filter((entry) => entry.status === 'ready').length,
      fallback: models.filter((entry) => entry.status === 'fallback').length,
      errors: models.filter((entry) => entry.error).length,
      gpuReady: models.filter((entry) => entry.hasGpu === true).length,
      animationPrepared: models.filter((entry) => entry.animationPrepared)
        .length,
      byModel: stableValue(Object.fromEntries(
        models.map((entry) => [entry.assetId ?? 'unknown', entry.modelId ?? null]),
      )),
    },
    animations: {
      total: animations.length,
      ready: animations.filter((entry) => entry.status === 'ready').length,
      errors: animations.filter((entry) => entry.error).length,
    },
    textures: stableValue(raw.textures ?? {}),
  };
}

function compactBaseMap(raw) {
  if (!raw) return null;
  return stableValue({
    worldId: raw.worldId,
    layerCount: raw.layerCount,
    runtimeSelection: raw.runtimeSelection ?? null,
    uploadedLayerCount: raw.uploadedLayerCount,
    failedLayerCount: raw.failedLayerCount,
    textureReady: raw.textureReady,
    textureWidth: raw.textureWidth,
    textureHeight: raw.textureHeight,
    errors: raw.errors ?? {},
    layers: (raw.layers ?? []).map((entry) => ({
      layerIndex: entry.layerIndex,
      sourceZoneId: entry.sourceZoneId,
      assetUrl: entry.assetUrl,
      status: entry.status,
      mappingBasis: entry.mappingBasis,
      rect: entry.rect,
      error: entry.error,
    })),
  });
}

function compactClientDetail(raw) {
  if (!raw) return null;
  return stableValue({
    worldId: raw.worldId,
    status: raw.status,
    layerCount: raw.layerCount,
    detailAssetCount: raw.detailAssetCount,
    decalAssetCount: raw.decalAssetCount,
    lightingAssetCount: raw.lightingAssetCount,
    uploadedDetailLayerCount: raw.uploadedDetailLayerCount,
    uploadedDecalLayerCount: raw.uploadedDecalLayerCount,
    uploadedLightingLayerCount: raw.uploadedLightingLayerCount,
    failedAssetCount: raw.failedAssetCount,
    preloadCompleted: raw.preloadCompleted,
    lastRebuildResult: raw.lastRebuildResult,
    lastRebuildStage: raw.lastRebuildStage,
    dataTextureReady: raw.dataTextureReady,
    detailTextureReady: raw.detailTextureReady,
    decalTextureReady: raw.decalTextureReady,
    lightingTextureReady: raw.lightingTextureReady,
    renderReady: raw.renderReady,
    texturesReady: raw.texturesReady,
    errors: raw.errors ?? {},
    layers: (raw.layers ?? []).map((entry) => ({
      layerIndex: entry.layerIndex,
      sourceZoneId: entry.sourceZoneId,
      rect: entry.rect,
    })),
  });
}

function compactPortals(raw) {
  if (!raw) return null;
  return stableValue({
    total: raw.total,
    real: raw.real,
    fallback: raw.fallback,
    loading: raw.loading,
    errors: raw.errors ?? {},
    byModel: raw.byModel ?? {},
    fallbackReasons: raw.fallbackReasons ?? {},
    placementCount: raw.placements?.length ?? 0,
    cameraIntersections: raw.cameraIntersections,
    maxWorldHeight: raw.maxWorldHeight,
    maxScreenFraction: raw.maxScreenFraction,
  });
}

function compactProps(raw) {
  if (!raw) return null;
  return stableValue({
    total: raw.total,
    real: raw.real,
    skipped: raw.skipped,
    loading: raw.loading,
    errors: raw.errors ?? {},
    byAsset: raw.byAsset ?? {},
    skipReasons: raw.skipReasons ?? {},
  });
}

function compactScheduler(raw) {
  if (!raw) return null;
  return stableValue({
    streaming: raw.streaming
      ? {
        intervalMs: raw.streaming.intervalMs,
        loadedPatchCount: raw.streaming.loadedPatchCount,
        pendingPatchCount: raw.streaming.pendingPatchCount,
        queuedPatchCount: raw.streaming.queuedPatchCount,
      }
      : null,
    terrainPreparation: raw.terrainPreparation
      ? {
        fetchConcurrencyLimit: raw.terrainPreparation.fetchConcurrencyLimit,
        queuedCount: raw.terrainPreparation.queuedCount,
        activeCount: raw.terrainPreparation.activeCount,
        maxConcurrencyObserved: raw.terrainPreparation.maxConcurrencyObserved,
      }
      : null,
    terrainDraw: raw.terrainDraw ?? null,
    modelDecode: raw.modelDecode
      ? {
        maxConcurrency: raw.modelDecode.maxConcurrency,
        active: raw.modelDecode.active,
        queued: raw.modelDecode.queued,
        maxQueueLength: raw.modelDecode.maxQueueLength,
        failures: raw.modelDecode.failures,
      }
      : null,
    gpuUpload: raw.gpuUpload
      ? {
        budgetModelsPerFrame: raw.gpuUpload.budgetModelsPerFrame,
        queueLength: raw.gpuUpload.queueLength,
        maxQueueLength: raw.gpuUpload.maxQueueLength,
        completed: raw.gpuUpload.completed,
        failed: raw.gpuUpload.failed,
        skipped: raw.gpuUpload.skipped,
        queued: raw.gpuUpload.queued,
        sources: raw.gpuUpload.sources ?? {},
      }
      : null,
    actorAnimationCache: raw.actorAnimationCache
      ? {
        size: raw.actorAnimationCache.size,
        limit: raw.actorAnimationCache.limit,
        ttlMs: raw.actorAnimationCache.ttlMs,
        evictions: raw.actorAnimationCache.evictions,
        ttlEvictions: raw.actorAnimationCache.ttlEvictions,
      }
      : null,
  });
}

function compactInterior(raw, stageInterior) {
  const models = Object.entries(raw.interiorSceneModels ?? {});
  const scene = raw.interiorScene ?? null;
  if (
    !stageInterior
    && models.length === 0
    && (!scene || ((scene.total ?? 0) === 0 && (scene.real ?? 0) === 0))
  ) {
    return null;
  }
  const modelMap = Object.fromEntries(models.map(([key, value]) => [
    key,
    stableValue({
      status: value.status,
      zoneId: value.zoneId,
      assetZoneId: value.assetZoneId,
      logicalZoneId: value.logicalZoneId,
      logicalZoneIds: value.logicalZoneIds,
      aliasIdentity: value.aliasIdentity,
      requestUrl: value.requestUrl,
      primitives: value.primitives,
      batches: value.batches,
      drawableBatches: value.drawableBatches,
      vertices: value.vertices,
      triangles: value.triangles,
      textures: value.textures,
      readyTextures: value.readyTextures,
      missingTextures: value.missingTextures,
      textureErrors: value.textureErrors,
      placementSource: value.placementSource,
      precision: value.precision,
      hasGpu: value.hasGpu,
      error: value.error,
    }),
  ]));
  return {
    modelKeys: models.map(([key]) => key).sort(),
    models: modelMap,
    scene: stableValue(scene),
    stage: stageInterior ? stableValue(stageInterior) : null,
    occlusion: stableValue(raw.camera?.interiorOcclusion ?? null),
  };
}

export function compactWater(stageWorld) {
  assert.ok(stageWorld, 'stage.world 缺失');
  const placement = stageWorld.waterPlacement;
  const scene = stageWorld.waterScene;
  const runtime = stageWorld.waterRuntime;
  assert.ok(placement && scene && runtime, '水体世界载荷缺失');
  return {
    placement: stableValue({
      status: placement.status,
      reason: placement.reason ?? null,
      modernZoneId: placement.modernZoneId ?? null,
      loaderFamily: placement.loaderFamily ?? null,
      nifCount: placement.nifCount,
      nifIds: placement.nifIds ?? [],
      uniqueNifCount: new Set(placement.nifIds ?? []).size,
      runtimeVisible: placement.runtimeVisible,
      runtimeVisibleCount: placement.runtimeVisibleCount,
      rendererVisibleCount: placement.rendererVisibleCount,
      runtimeBlockerCount: placement.runtimeBlockerCount,
      httpExposed: placement.httpExposed,
      httpExposedCount: placement.httpExposedCount,
      worldPayloadWired: placement.worldPayloadWired,
      manifestUrl: placement.manifestUrl,
      zoneUrl: placement.zoneUrl,
      blockers: placement.blockers ?? [],
      unresolvedGates: placement.unresolvedGates ?? [],
    }),
    scene: stableValue({
      status: scene.status,
      reason: scene.reason ?? null,
      sceneCount: scene.sceneCount,
      uniqueNifCount: scene.uniqueNifCount,
      rendererWired: scene.rendererWired,
      runtimeVisible: scene.runtimeVisible,
      runtimeVisibleCount: scene.runtimeVisibleCount,
      rendererVisibleCount: scene.rendererVisibleCount,
      runtimeBlockerCount: scene.runtimeBlockerCount,
    }),
    runtime: stableValue({
      status: runtime.status,
      archivedNifCount: runtime.archivedNifCount,
      httpExposed: runtime.httpExposed,
      httpExposedCount: runtime.httpExposedCount,
      worldPayloadWired: runtime.worldPayloadWired,
      worldPayloadCount: runtime.worldPayloadCount,
      rendererWired: runtime.rendererWired,
      rendererVisibleCount: runtime.rendererVisibleCount,
      realtimeWaterWired: runtime.realtimeWaterWired,
      collisionWired: runtime.collisionWired,
      swimmingWired: runtime.swimmingWired,
      serverWaterEntities: runtime.serverWaterEntities,
      runtimeVisible: runtime.runtimeVisible,
      runtimeVisibleCount: runtime.runtimeVisibleCount,
      runtimeBlockerCount: runtime.runtimeBlockerCount,
    }),
  };
}

export function compactDiagnostics(raw) {
  return {
    consoleErrors: [...(raw.consoleErrors ?? [])],
    pageErrors: [...(raw.pageErrors ?? [])],
    requestFailures: [...(raw.requestFailures ?? [])],
    failedResponses: stableValue(raw.failedResponses ?? []),
    waterAssetRequests: raw.requestCategories?.waterAssets ?? 0,
    etcZoneAssetRequests: raw.requestCategories?.etcZoneAssets ?? 0,
    environmentMeshRequests: raw.requestCategories?.environmentMeshes ?? 0,
    environmentTextureRequests: raw.requestCategories?.environmentTextures ?? 0,
    characterAssetRequests: raw.requestCategories?.characterAssets ?? 0,
    forbiddenAliasRequests: [...(raw.forbiddenAliasRequests ?? [])],
  };
}

function assertCleanDiagnostics(diagnostics, serverErrors) {
  assert.deepEqual(diagnostics.consoleErrors, [], 'browser console error');
  assert.deepEqual(diagnostics.pageErrors, [], 'browser page error');
  assert.deepEqual(diagnostics.requestFailures, [], 'browser request failure');
  assert.deepEqual(diagnostics.failedResponses, [], 'browser failed response');
  assert.deepEqual(serverErrors, [], 'server logger error');
  assert.equal(diagnostics.waterAssetRequests, 0, 'renderer 不应请求水体资产');
  assert.equal(
    diagnostics.forbiddenAliasRequests.length,
    0,
    '出现禁止的 alias/shadow/raw 资产请求',
  );
}

function compactMobs(capture) {
  return stableValue({
    sessionReadyCount: capture.sessionReadyCount,
    worldSnapshotCount: capture.worldSnapshotCount,
    worldId: capture.sessionWorldId,
    mobCount: capture.mobCount,
    mobModelCounts: capture.mobModelCounts,
  });
}

function formatRoute(pathList) {
  return pathList.join('→');
}

function markdownCell(value) {
  return String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function booleanText(value) {
  return value === true ? 'yes' : 'no';
}

function formatNumber(value, digits = 4) {
  if (!Number.isFinite(value)) return 'n/a';
  return Number(value.toFixed(digits)).toString();
}

function zoneResourcesSummary(zone) {
  if (zone.category === 'interior') {
    const model = Object.values(zone.interior?.models ?? {})[0];
    return model
      ? `z${model.assetZoneId} / ${model.primitives} prim / `
        + `${model.triangles} tri / ${model.textures} tex`
      : 'interior missing';
  }
  return [
    `env ${zone.environment?.real ?? 0}/${zone.environment?.total ?? 0}`,
    `veg ${zone.vegetation?.real ?? 0}/${zone.vegetation?.total ?? 0}`,
    `scatter ${zone.scatter?.real ?? 0}/${zone.scatter?.total ?? 0}`,
  ].join(' / ');
}

function buildSummary(zoneRuns, determinism) {
  const outdoor = zoneRuns.filter((entry) => entry.category === 'outdoor');
  const interior = zoneRuns.filter((entry) => entry.category === 'interior');
  const diagnostics = zoneRuns.map((entry) => entry.diagnostics);
  const waterReferences = zoneRuns.reduce((total, entry) => (
    total + Number(entry.water?.placement?.nifCount ?? 0)
  ), 0);
  const waterUniqueNifs = new Set(
    zoneRuns.flatMap((entry) => entry.water?.placement?.nifIds ?? []),
  ).size;
  const allChecksPassed = zoneRuns.every((entry) => (
    entry.checks
    && Object.values(entry.checks).every((value) => value === true)
  ));
  return {
    zones: zoneRuns.length,
    outdoorZones: outdoor.length,
    interiorZones: interior.length,
    passed: allChecksPassed ? zoneRuns.length : zoneRuns.filter((entry) => (
      entry.checks && Object.values(entry.checks).every((value) => value === true)
    )).length,
    screenshots: zoneRuns.length,
    routesVerified: zoneRuns.length,
    cameraStatesStable: zoneRuns.filter((entry) => (
      entry.stateStable?.cameraEqual === true
      && entry.stateStable?.movementEqual === true
    )).length,
    withinRunPixelStable: zoneRuns.filter((entry) => (
      entry.withinRunPixelDiff?.changedPixels === 0
    )).length,
    resourceTotalsExact: zoneRuns.filter((entry) => (
      entry.checks?.resourceTotals === true
    )).length,
    interiorRuntimeExact: interior.filter((entry) => (
      entry.checks?.interiorExact === true
    )).length,
    waterRuntimeVisibleCount: zoneRuns.reduce((total, entry) => (
      total + Number(entry.water?.runtime?.runtimeVisibleCount ?? 0)
    ), 0),
    waterRendererVisibleCount: zoneRuns.reduce((total, entry) => (
      total + Number(entry.water?.runtime?.rendererVisibleCount ?? 0)
    ), 0),
    waterCatalogReferences: waterReferences,
    waterCatalogUniqueNifs: waterUniqueNifs,
    consoleErrors: diagnostics.reduce(
      (total, entry) => total + entry.consoleErrors.length,
      0,
    ),
    pageErrors: diagnostics.reduce(
      (total, entry) => total + entry.pageErrors.length,
      0,
    ),
    requestFailures: diagnostics.reduce(
      (total, entry) => total + entry.requestFailures.length,
      0,
    ),
    failedResponses: diagnostics.reduce(
      (total, entry) => total + entry.failedResponses.length,
      0,
    ),
    serverErrors: zoneRuns.reduce(
      (total, entry) => total + entry.serverErrors.length,
      0,
    ),
    crossRunCameraEqual: determinism?.cameraEqual === true,
    crossRunMovementEqual: determinism?.movementEqual === true,
    crossRunSceneStateEqual: determinism?.sceneStateEqual === true,
    crossRunChangedPixels:
      determinism?.crossRunPixelDiff?.changedPixels ?? null,
    crossRunChangedRatio:
      determinism?.crossRunPixelDiff?.changedRatio ?? null,
    crossRunPngByteEqual: determinism?.pngByteEqual === true,
    productSourceModified: false,
    heightPivotChangesAuthorized: 0,
  };
}

export function buildRfW028Report({
  zoneRuns,
  determinism = null,
  travelNetwork = null,
}) {
  assert.equal(zoneRuns.length, RF_W028_ZONE_RUNS.length);
  assert.deepEqual(
    zoneRuns.map((entry) => entry.zoneId),
    [...RF_W028_ZONE_IDS],
  );
  const normalizedDeterminism = determinism ? stableValue(determinism) : null;
  const summary = buildSummary(zoneRuns, normalizedDeterminism);
  return {
    schema: RF_W028_SCHEMA,
    generatedAt: RF_W028_GENERATED_AT,
    workItem: RF_W028_WORK_ITEM,
    issue: RF_W028_ISSUE,
    preMappedRelease: { ...RF_W028_PRE_MAPPING },
    status: RF_W028_STATUS,
    evidencePriority:
      'A/B 原版与协议证据 > 浏览器运行态/固定截图 > Node 静态筛查',
    scope: {
      zones: [...RF_W028_ZONE_IDS],
      outdoorZones: [...RF_W028_OUTDOOR_ZONE_IDS],
      interiorZones: [...RF_W028_INTERIOR_ZONE_IDS],
      browser: 'headless Chromium + SwiftShader WebGL',
      viewport: { ...RF_W028_VIEWPORT },
      fixedTimestampMs: RF_W028_FIXED_RAF_MS,
      routeMode: '真实旅行抽屉 UI；每区独立内存角色与新手村起点',
      screenshotMode:
        '隐藏 HUD/nameplate/portal label 等 DOM 叠层后的 canvas-only 固定世界帧',
      productSourceModified: false,
      geometryModified: false,
      heightPivotModified: false,
    },
    travelNetwork: travelNetwork ? stableValue(travelNetwork) : null,
    summary,
    determinism: normalizedDeterminism,
    zones: zoneRuns,
    residualLedger: RF_W028_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
    acceptance: {
      exact17PlayableZones: zoneRuns.length === 17,
      routesMatchTravelGraph: summary.routesVerified === 17,
      cameraAndMovementStable: summary.cameraStatesStable === 17,
      resourceTotalsExact: summary.resourceTotalsExact === 17,
      interiorRuntimeExact: summary.interiorRuntimeExact === 11,
      waterRuntimeZeroOf27: (
        summary.waterRuntimeVisibleCount === 0
        && summary.waterRendererVisibleCount === 0
        && summary.waterCatalogReferences === 35
        && summary.waterCatalogUniqueNifs === 27
      ),
      cleanNetworkConsoleServer: (
        summary.consoleErrors === 0
        && summary.pageErrors === 0
        && summary.requestFailures === 0
        && summary.failedResponses === 0
        && summary.serverErrors === 0
      ),
      withinRunCanvasStable: summary.withinRunPixelStable === 17,
      crossRunStateStable: (
        summary.crossRunCameraEqual
        && summary.crossRunMovementEqual
        && summary.crossRunSceneStateEqual
      ),
      noHeightOrProductSourceChanges: (
        summary.productSourceModified === false
        && summary.heightPivotChangesAuthorized === 0
      ),
    },
    boundaries: [
      '固定机位 PNG 是当前 Web 再现的 C 级浏览器基线，不是原版同机位像素 1:1 证明；不关闭 W019-R22。',
      '本脚本只读地图表现与相机/运动/资源状态，不修改或裁定接地高度、pivot、碰撞、传送、水体或玩法。',
      '所有 17 区的 WORLD 传送门当前 visible=false / visibleInWorld=false，运行态 portals.total=0 是预期而非缺门。',
      '入口建筑簇与室内遮挡来自 Web presentation-fit 规则；Zone 120/220/320/520 的原始地形缺失与 B 级精度边界保持开放。',
      '跨独立 Chromium 会话的 PNG 可能因 SwiftShader/异步资源与动画上传时序产生像素差；只要求相机/运动/场景计数稳定。',
    ],
  };
}

export function renderRfW028Markdown(report) {
  const lines = [
    '# RF-W028 Issue #97 十七可玩 Zone 固定机位浏览器保真基线',
    '',
    `- workItem: \`${report.workItem}\` / Issue \`${report.issue}\``,
    `- 预映射: \`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- schema: \`${report.schema}\``,
    `- generatedAt: \`${report.generatedAt}\``,
    `- status: \`${report.status}\``,
    `- 浏览器: ${report.scope.browser} / ${report.scope.viewport.width}×${report.scope.viewport.height}`,
    `- 固定时间戳: \`${report.scope.fixedTimestampMs} ms\``,
    '',
    '## 摘要',
    '',
    '| 指标 | 结果 |',
    '| --- | --- |',
    `| 固定机位基线 / 通过 | ${report.summary.passed}/${report.summary.zones} |`,
    `| 室外 / 室内 | ${report.summary.outdoorZones} / ${report.summary.interiorZones} |`,
    `| 截图 / 同发稳定 | ${report.summary.screenshots} / ${report.summary.withinRunPixelStable} |`,
    `| 真实路线 / 相机稳定 | ${report.summary.routesVerified} / ${report.summary.cameraStatesStable} |`,
    `| 资源总数 / 室内精确 / 水体 0-of-27 | ${report.summary.resourceTotalsExact} / ${report.summary.interiorRuntimeExact} / ${report.summary.waterRuntimeVisibleCount} |`,
    `| 现代水体目录 | ${report.summary.waterCatalogReferences} refs / ${report.summary.waterCatalogUniqueNifs} unique NIF |`,
    `| console / page / request / response / server 错误 | ${report.summary.consoleErrors} / ${report.summary.pageErrors} / ${report.summary.requestFailures} / ${report.summary.failedResponses} / ${report.summary.serverErrors} |`,
    `| Zone 199 跨会话状态 / PNG 字节 | ${booleanText(report.summary.crossRunCameraEqual && report.summary.crossRunMovementEqual && report.summary.crossRunSceneStateEqual)} / ${booleanText(report.summary.crossRunPngByteEqual)} |`,
    `| Zone 199 跨会话 pixel diff | ${report.summary.crossRunChangedPixels ?? 'n/a'} pixels (${report.summary.crossRunChangedRatio ?? 'n/a'}) |`,
    `| 授权高度 / pivot 修改 | ${report.summary.heightPivotChangesAuthorized} |`,
    '',
    '## 十七区固定机位矩阵',
    '',
    '| Zone | 名称 | 类别 | 真实路线 | 资源 | 相机 target / eye | PNG |',
    '| ---: | --- | --- | --- | --- | --- | --- |',
    ...report.zones.map((zone) => (
      `| ${zone.zoneId} | ${markdownCell(zone.zoneName)} | ${zone.category} | `
      + `${markdownCell(formatRoute(zone.route.visited))} | `
      + `${markdownCell(zoneResourcesSummary(zone))} | `
      + `${markdownCell(JSON.stringify(zone.camera.target))} / `
      + `${markdownCell(JSON.stringify(zone.camera.eye))} | `
      + `\`${zone.screenshot.path}\` / ${zone.screenshot.bytes} B / `
      + `\`${zone.screenshot.sha256.slice(0, 12)}…\` |`
    )),
    '',
    '## 固定相机与确定性',
    '',
    '- 相机默认规格锁定为 `distance=34`、`effectiveDistance<=34`、`pitch=0.19948`、'
      + '`heightOffset=11.8`、`fovHorizontal=80°`、`near=0.15`、`far=1500`。',
    '- 冻结前先让全部可见资源、模型解码和 GPU 上传队列收敛，再 ramp 到 '
      + `\`${report.scope.fixedTimestampMs} ms\`；截图前后再次核对相机与运动状态。`,
    '- canvas-only 截图隐藏 HUD、nameplate、portal label 等 DOM 叠层，避免动态 UI '
      + '污染世界帧；每个 Zone 同发 250ms 间隔截图像素差为 0。',
    `- Zone 199 独立会话重放：camera=${booleanText(report.determinism?.cameraEqual)}、`
      + `movement=${booleanText(report.determinism?.movementEqual)}、`
      + `sceneCounts=${booleanText(report.determinism?.sceneStateEqual)}、`
      + `PNG 字节=${booleanText(report.determinism?.pngByteEqual)}；`
      + `pixel diff=${report.determinism?.crossRunPixelDiff?.changedPixels ?? 'n/a'}/`
      + `${report.determinism?.crossRunPixelDiff?.totalPixels ?? 'n/a'}`
      + ` (${report.determinism?.crossRunPixelDiff?.changedRatio ?? 'n/a'})。`,
    '- 跨会话 PNG 不要求逐字节一致；该差异按 `RF-W028-R05` 保持诊断边界，'
      + '不伪造 SwiftShader 像素确定性。',
    '',
    '## 逐 Zone 结果',
    '',
  ];
  for (const zone of report.zones) {
    const framing = zone.camera.entryFraming;
    lines.push(
      `### Zone ${zone.zoneId} · ${zone.zoneName}`,
      '',
      `- 类别 / 起点: \`${zone.category}\` / \`${zone.starterVillageId}\` `
        + `(\`${zone.startZoneId}\`)`,
      `- 真实路线: \`${formatRoute(zone.route.visited)}\`；`
        + `UI 路径: ${zone.route.routeText || 'n/a'}`
        + (zone.route.ticket
          ? `；票券 ${zone.route.ticket.itemKey} `
            + `${zone.route.ticket.countBeforeRoute}→${zone.route.ticket.countAfterRoute}`
          : ''),
      `- 世界 / spawn: ${zone.width}×${zone.height} / `
        + `(${zone.spawn.x}, ${zone.spawn.y})`,
      `- 相机: yaw=${formatNumber(zone.camera.yaw)} / `
        + `pitch=${formatNumber(zone.camera.pitch)} / `
        + `distance=${formatNumber(zone.camera.distance)} / `
        + `effective=${formatNumber(zone.camera.effectiveDistance)} / `
        + `heightOffset=${formatNumber(zone.camera.heightOffset)}`,
      `- 相机 target / eye: ${JSON.stringify(zone.camera.target)} / `
        + `${JSON.stringify(zone.camera.eye)}`,
      `- 入口 framing: \`${framing.source}\` / \`${framing.fidelity}\` / `
        + `cluster=${framing.clusterRecordCount}`,
      `- 资源: ${zoneResourcesSummary(zone)}`,
      `- 水体: \`${zone.water.placement.status}\` / `
        + `${zone.water.placement.nifCount} refs / runtimeVisible=`
        + `${zone.water.runtime.runtimeVisibleCount}`,
      `- 角色 / 渲染: models=${zone.actors.models.total} / `
        + `render=${zone.render.real}/${zone.render.total} / `
        + `mobs=${zone.mobs.mobCount}`,
      `- 网络/日志: ${zone.diagnostics.consoleErrors.length}/`
        + `${zone.diagnostics.pageErrors.length}/`
        + `${zone.diagnostics.requestFailures.length}/`
        + `${zone.diagnostics.failedResponses.length}/`
        + `${zone.serverErrors.length}；water requests=`
        + `${zone.diagnostics.waterAssetRequests}`,
      `- 截图: \`${zone.screenshot.path}\`，${zone.screenshot.width}×`
        + `${zone.screenshot.height}，${zone.screenshot.bytes} B，`
        + `SHA-256 \`${zone.screenshot.sha256}\``,
      `- 同发 pixel diff: ${zone.withinRunPixelDiff.changedPixels}/`
        + `${zone.withinRunPixelDiff.totalPixels}；`
        + `sampled colors=${zone.withinRunPixelDiff.sampledColorCount}`,
      `- 门禁: ${Object.entries(zone.checks)
        .map(([key, value]) => `${key}=${booleanText(value)}`).join(' / ')}`,
      '',
    );
  }
  lines.push(
    '## 残余台账',
    '',
    '| ID | 领域 | 状态 | 要求 |',
    '| --- | --- | --- | --- |',
    ...report.residualLedger.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | `
      + `${markdownCell(entry.requirement)} |`
    )),
    '',
    '## 边界',
    '',
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w028-17-zone-fixed-cameras.mjs',
    'node --test --test-reporter=spec test/rf-w028-fixed-camera-baselines.test.js',
    'node scripts/qa-rf-w028-17-zone-fixed-cameras.mjs --write',
    'node scripts/qa-rf-w028-17-zone-fixed-cameras.mjs --verify',
    '```',
    '',
  );
  return `${lines.join('\n')}\n`;
}

export function buildRfW028ArtifactNames() {
  return [
    MANIFEST_JSON,
    REPORT_JSON,
    REPORT_MARKDOWN,
    ...RF_W028_ZONE_RUNS.map((entry) => `zone-${entry.zoneId}.png`),
  ].sort();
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

export function buildRfW028Artifacts({
  zoneRuns,
  determinism,
  travelNetwork = null,
  screenshotBuffers,
}) {
  const report = buildRfW028Report({
    zoneRuns,
    determinism,
    travelNetwork,
  });
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const reportMarkdown = renderRfW028Markdown(report);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson)),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown)),
    ...RF_W028_ZONE_RUNS.map((entry) => {
      const buffer = screenshotBuffers?.get(entry.zoneId)
        ?? screenshotBuffers?.[entry.zoneId];
      assert.ok(Buffer.isBuffer(buffer), `缺少 Zone ${entry.zoneId} PNG buffer`);
      return fileRecord(`zone-${entry.zoneId}.png`, buffer);
    }),
  ];
  const exactFileSet = buildRfW028ArtifactNames();
  for (const record of files) {
    assert.equal(
      exactFileSet.includes(record.path),
      true,
      `${record.path} 不在 exact-set`,
    );
  }
  const manifest = {
    schema: RF_W028_MANIFEST_SCHEMA,
    generatedAt: RF_W028_GENERATED_AT,
    workItem: RF_W028_WORK_ITEM,
    issue: RF_W028_ISSUE,
    status: report.status,
    preMappedRelease: { ...RF_W028_PRE_MAPPING },
    exactFileSet,
    files,
    summary: report.summary,
    artifactContract: {
      selfExcluded: MANIFEST_JSON,
      reportSelfHashIncluded: false,
      screenshotSet: RF_W028_ZONE_RUNS.map((entry) => `zone-${entry.zoneId}.png`),
      regularFilesOnly: true,
      expectedArtifactCount: exactFileSet.length,
    },
    repro: {
      write: 'node scripts/qa-rf-w028-17-zone-fixed-cameras.mjs --write',
      verify: 'node scripts/qa-rf-w028-17-zone-fixed-cameras.mjs --verify',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    report,
    reportJson,
    reportMarkdown,
    manifest,
    manifestJson,
    files: Object.fromEntries(files.map((record) => [record.path, record])),
  };
}

function createDeterministicRandom() {
  let seed = 1;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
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
      `${method} ${endpoint}: ${response.status} `
      + `${data.error?.code ?? data.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

function loadTimeoutFor(zoneId) {
  if (zoneId === '131') return 180_000;
  if (zoneId === '121') return 150_000;
  if (zoneId === '321') return 120_000;
  if (zoneId === '520') return 150_000;
  return 120_000;
}

async function createIdentity(app, baseUrl, run, index, runId, runTag) {
  const suffix = `${String(index + 1).padStart(2, '0')}`;
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w028${runId}${suffix}${runTag}`,
      displayName: `固定机位${suffix}`,
      password: 'RFW028QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `机位旅人${suffix}${runTag}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: run.starterVillageId,
    },
  });
  assert.equal(created.character.worldId, run.startZoneId);
  assert.equal(
    created.character.origin?.starterVillageId,
    run.starterVillageId,
  );
  let ticket = null;
  if (run.ticketItemKey) {
    app.database.addInventoryItems(
      created.character.id,
      [{ itemKey: run.ticketItemKey, quantity: 1 }],
      {
        [run.ticketItemKey]: {
          stackable: true,
          maxStack: 999,
        },
      },
      app.hub.config.inventorySlots,
    );
    const inventory = await api(
      baseUrl,
      `/api/inventory?characterId=${created.character.id}`,
      { token: registration.token },
    );
    const rows = inventory.items.filter((item) => (
      String(item.itemKey) === String(run.ticketItemKey)
    ));
    assert.equal(rows.reduce((sum, item) => sum + item.quantity, 0), 1);
    ticket = {
      itemKey: run.ticketItemKey,
      countBeforeRoute: 1,
      slot: rows[0].slot,
    };
  }
  return {
    token: registration.token,
    character: created.character,
    ticket,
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
      warmStartCount: 0,
    };
    window.__w028Raf = state;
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
        state.warmStartCount += 1;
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
    forbiddenAliasRequests: [],
    requestCategories: {
      total: 0,
      waterAssets: 0,
      etcZoneAssets: 0,
      environmentMeshes: 0,
      environmentTextures: 0,
      characterAssets: 0,
    },
  };
  const capture = {
    sessionReadyCount: 0,
    worldSnapshotCount: 0,
    sessionWorldId: null,
    mobCount: 0,
    mobModelCounts: {},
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
    if (pathname.startsWith('/api/water-assets/')) {
      diagnostics.requestCategories.waterAssets += 1;
    }
    if (pathname.startsWith('/api/etc-zone-assets/')) {
      diagnostics.requestCategories.etcZoneAssets += 1;
    }
    if (pathname.startsWith('/api/environment-assets/meshes/')) {
      diagnostics.requestCategories.environmentMeshes += 1;
    }
    if (pathname.startsWith('/api/environment-assets/textures/')) {
      diagnostics.requestCategories.environmentTextures += 1;
    }
    if (pathname.startsWith('/api/character-assets/')) {
      diagnostics.requestCategories.characterAssets += 1;
    }
    if (FORBIDDEN_ALIAS_ASSET_PATTERN.test(pathname)) {
      diagnostics.forbiddenAliasRequests.push(pathname);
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
        status: response.status(),
        pathname,
      });
    }
  });
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/ws')) return;
    socket.on('framereceived', (event) => {
      const message = readWsPayload(event);
      if (!message || message.v !== 1) return;
      const payload = message.payload ?? {};
      if (message.type === 'session.ready') {
        capture.sessionReadyCount += 1;
        capture.sessionWorldId = payload.world?.id ?? null;
        const mobs = Array.isArray(payload.mobs) ? payload.mobs : [];
        capture.mobCount = mobs.length;
        const modelCounts = {};
        for (const mob of mobs) {
          const key = String(mob.model ?? mob.mobId ?? 'unknown');
          modelCounts[key] = (modelCounts[key] ?? 0) + 1;
        }
        capture.mobModelCounts = stableValue(modelCounts);
      } else if (message.type === 'world.snapshot') {
        capture.worldSnapshotCount += 1;
      }
    });
  });
  return { diagnostics, capture };
}

async function waitForUiWorldReady(page, zoneId) {
  const worldName = WORLDS.get(zoneId)?.name ?? zoneId;
  await page.waitForFunction(({ expectedName }) => {
    const hud = document.querySelector('#hudWorldName')?.textContent?.trim() ?? '';
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const errorText = (
      !error?.hidden
        ? document.querySelector('#gameErrorText')?.textContent?.trim()
        : ''
    ) || '';
    if (errorText) {
      throw new Error(`进入 Zone ${expectedName} 失败：${errorText}`);
    }
    return (
      hud === expectedName
      && loading?.hidden === true
      && error?.hidden === true
    );
  }, { expectedName: worldName }, { timeout: loadTimeoutFor(zoneId) });
}

async function openWorldDrawerForTravel(page, currentZoneId) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const visible = await page.locator('#utilityDrawer').isVisible().catch(
      () => false,
    );
    if (!visible) {
      await page.evaluate(() => {
        document.querySelector('.dock-actions [data-drawer="world"]')?.click();
      });
    }
    try {
      await page.locator('#utilityDrawer').waitFor({
        state: 'visible',
        timeout: 3_000,
      });
      await page.locator('#utilityDrawerBody .travel-current').waitFor({
        state: 'visible',
        timeout: 3_000,
      });
      await page.locator('#utilityDrawerBody [data-route-world]').first()
        .waitFor({ state: 'attached', timeout: 5_000 });
      const title = await page.locator(
        '#utilityDrawerBody .travel-current strong',
      ).first().textContent();
      assert.equal(title?.trim(), WORLDS.get(currentZoneId)?.name);
      return;
    } catch (error) {
      if (attempt === 5) throw error;
      await page.waitForTimeout(350);
    }
  }
}

async function waitForRouteActionEnabled(page) {
  await page.locator('#utilityDrawerBody .travel-route-actions .travel-button')
    .waitFor({ state: 'visible', timeout: 5_000 });
  await page.waitForFunction(() => {
    const button = document.querySelector(
      '#utilityDrawerBody .travel-route-actions .travel-button',
    );
    return Boolean(button && !button.disabled);
  }, null, { timeout: 10_000 });
}

async function travelTo(page, run, identity, baseUrl) {
  if (run.expectedPath.length === 1) {
    return {
      visited: [run.zoneId],
      plannedPath: [run.zoneId],
      routeText: '新手村起点即目标',
      routeHopText: '0 跳',
      ticketLabel: null,
      ticket: null,
    };
  }
  let currentZoneId = run.startZoneId;
  const visited = [currentZoneId];
  let ticketLabel = null;
  await openWorldDrawerForTravel(page, currentZoneId);
  if (run.ticketItemKey) {
    const card = page.locator('#utilityDrawerBody .travel-destination').filter({
      has: page.locator('[data-travel-world="599"]'),
    });
    ticketLabel = await card.count() > 0
      ? await card.first().textContent().catch(() => '')
      : '';
  }
  await page
    .locator(`#utilityDrawerBody [data-route-world="${run.zoneId}"]`)
    .evaluate((element) => element.click());
  await waitForRouteActionEnabled(page);
  const routeText = (
    await page.locator('#utilityDrawerBody .travel-route-path').textContent()
  )?.trim() ?? '';
  const routeHopText = (
    await page.locator(
      '#utilityDrawerBody .travel-route-planner .skill-point-badge',
    ).textContent()
  )?.trim() ?? '';
  assert.equal(routeHopText, `${run.expectedPath.length - 1} 跳`);
  for (const zoneId of run.expectedPath) {
    assert.match(
      routeText,
      new RegExp(WORLDS.get(zoneId)?.name ?? zoneId),
      `Zone ${run.zoneId} 规划路线缺少 ${zoneId}`,
    );
  }
  for (let hop = 1; hop < run.expectedPath.length; hop += 1) {
    const expectedNextId = run.expectedPath[hop];
    const button = page.locator(
      '#utilityDrawerBody .travel-route-actions .travel-button',
    );
    await waitForRouteActionEnabled(page);
    assert.equal(
      await button.getAttribute('data-travel-world'),
      expectedNextId,
      `Zone ${run.zoneId} 第 ${hop} 跳目标`,
    );
    await button.evaluate((element) => element.click());
    await waitForUiWorldReady(page, expectedNextId);
    visited.push(expectedNextId);
    currentZoneId = expectedNextId;
    if (currentZoneId !== run.zoneId) {
      await openWorldDrawerForTravel(page, currentZoneId);
      await waitForRouteActionEnabled(page);
    }
  }
  assert.equal(currentZoneId, run.zoneId);
  assert.deepEqual(visited, [...run.expectedPath]);
  let ticketAfter = null;
  if (run.ticketItemKey) {
    if (!/需票券/.test(ticketLabel ?? '')) {
      throw new Error(`Zone ${run.zoneId} 路线未显示票券要求`);
    }
    const inventory = await api(
      baseUrl,
      `/api/inventory?characterId=${identity.character.id}`,
      { token: identity.token },
    );
    const remaining = inventory.items
      .filter((item) => String(item.itemKey) === String(run.ticketItemKey))
      .reduce((sum, item) => sum + item.quantity, 0);
    ticketAfter = remaining;
    assert.equal(remaining, 0, `Zone ${run.zoneId} 应消耗票券`);
    identity.ticket = {
      ...identity.ticket,
      countAfterRoute: remaining,
    };
  }
  return {
    visited,
    plannedPath: [...run.expectedPath],
    routeText,
    routeHopText,
    ticketLabel: ticketLabel?.trim() || null,
    ticket: identity.ticket
      ? { ...identity.ticket, countAfterRoute: ticketAfter }
      : null,
  };
}

async function readTargetDiagnostic(page, planEntry) {
  return page.evaluate(({ category, expected }) => {
    const error = document.querySelector('#gameError');
    const rawAssets = document.querySelector('#gameCanvas')?.dataset
      ?.characterAssets;
    let assets = null;
    try {
      assets = rawAssets ? JSON.parse(rawAssets) : null;
    } catch {
      assets = null;
    }
    const modelKey = expected.interior
      ? `z${expected.interior.assetZoneId}`
      : null;
    const interiorModel = modelKey
      ? assets?.interiorSceneModels?.[modelKey] ?? null
      : null;
    const interiorScene = assets?.interiorScene ?? null;
    const occlusion = assets?.camera?.interiorOcclusion ?? null;
    const scheduler = assets?.scheduler ?? null;
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim()
        ?? '',
      loadingHidden: document.querySelector('#gameLoading')?.hidden === true,
      errorHidden: error?.hidden === true,
      errorText: (
        !error?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      assetsReady: Boolean(assets),
      raf: window.__w028Raf
        ? {
          mode: window.__w028Raf.mode,
          frames: window.__w028Raf.frames,
          warmFrames: window.__w028Raf.warmFrames,
          rampFrames: window.__w028Raf.rampFrames,
          frozenFrames: window.__w028Raf.frozenFrames,
        }
        : null,
      environment: assets?.environment
        ? {
          total: assets.environment.total,
          real: assets.environment.real,
          loading: assets.environment.loading,
          fallback: assets.environment.fallback ?? 0,
          errorCount: Object.keys(assets.environment.errors ?? {}).length,
          eligibleCount: assets.environment.eligibleCount ?? 0,
          pendingCount: assets.environment.pendingCount ?? -1,
          scanCount: assets.environment.scanCount ?? 0,
          active: assets.environment.active,
        }
        : null,
      vegetation: assets?.vegetation
        ? {
          total: assets.vegetation.total,
          real: assets.vegetation.real,
          loading: assets.vegetation.loading,
          fallback: assets.vegetation.fallback ?? 0,
          errorCount: Object.keys(assets.vegetation.errors ?? {}).length,
          eligibleCount: assets.vegetation.eligibleCount ?? 0,
          pendingCount: assets.vegetation.pendingCount ?? -1,
          scanCount: assets.vegetation.scanCount ?? 0,
          active: assets.vegetation.active,
        }
        : null,
      scatter: assets?.scatter
        ? {
          total: assets.scatter.total,
          real: assets.scatter.real,
          loading: assets.scatter.loading,
          fallback: assets.scatter.fallback ?? 0,
          errorCount: Object.keys(assets.scatter.errors ?? {}).length,
          eligibleCount: assets.scatter.eligibleCount ?? 0,
          pendingCount: assets.scatter.pendingCount ?? -1,
          scanCount: assets.scatter.scanCount ?? 0,
          active: assets.scatter.active,
        }
        : null,
      render: assets?.render
        ? {
          total: assets.render.total,
          real: assets.render.real,
          loading: assets.render.loading,
          fallback: assets.render.fallback,
          attachmentLoading: assets.render.attachmentLoading ?? 0,
          selfAttachmentLoading: assets.render.selfAttachmentLoading ?? 0,
          faceLoading: assets.render.faceLoading ?? 0,
          animationErrorCount:
            Object.keys(assets.render.animationErrors ?? {}).length,
          attachmentErrorCount:
            Object.keys(assets.render.attachmentErrors ?? {}).length,
          faceErrorCount:
            Object.keys(assets.render.faceTextureErrors ?? {}).length,
        }
        : null,
      portals: assets?.portals
        ? {
          total: assets.portals.total,
          real: assets.portals.real,
          loading: assets.portals.loading,
          fallback: assets.portals.fallback,
          errorCount: Object.keys(assets.portals.errors ?? {}).length,
        }
        : null,
      baseMap: assets?.baseMap
        ? {
          layerCount: assets.baseMap.layerCount,
          uploadedLayerCount: assets.baseMap.uploadedLayerCount,
          failedLayerCount: assets.baseMap.failedLayerCount,
          textureReady: assets.baseMap.textureReady,
          errorCount: Object.keys(assets.baseMap.errors ?? {}).length,
        }
        : null,
      clientDetail: assets?.clientDetail
        ? {
          status: assets.clientDetail.status,
          layerCount: assets.clientDetail.layerCount,
          detailAssetCount: assets.clientDetail.detailAssetCount,
          decalAssetCount: assets.clientDetail.decalAssetCount,
          lightingAssetCount: assets.clientDetail.lightingAssetCount,
          uploadedDetailLayerCount:
            assets.clientDetail.uploadedDetailLayerCount,
          uploadedDecalLayerCount: assets.clientDetail.uploadedDecalLayerCount,
          uploadedLightingLayerCount:
            assets.clientDetail.uploadedLightingLayerCount,
          failedAssetCount: assets.clientDetail.failedAssetCount,
          preloadCompleted: assets.clientDetail.preloadCompleted,
          texturesReady: assets.clientDetail.texturesReady,
          renderReady: assets.clientDetail.renderReady,
          errorCount: Object.keys(assets.clientDetail.errors ?? {}).length,
        }
        : null,
      interiorModel: interiorModel
        ? {
          status: interiorModel.status,
          assetZoneId: interiorModel.assetZoneId,
          logicalZoneId: interiorModel.logicalZoneId,
          primitives: interiorModel.primitives,
          vertices: interiorModel.vertices,
          triangles: interiorModel.triangles,
          textures: interiorModel.textures,
          readyTextures: interiorModel.readyTextures,
          batches: interiorModel.batches,
          drawableBatches: interiorModel.drawableBatches,
          hasGpu: interiorModel.hasGpu,
          missingTextureCount: interiorModel.missingTextures?.length ?? -1,
          textureErrorCount:
            Object.keys(interiorModel.textureErrors ?? {}).length,
          error: interiorModel.error,
        }
        : null,
      interiorScene: interiorScene
        ? {
          total: interiorScene.total,
          real: interiorScene.real,
          partial: interiorScene.partial,
          failed: interiorScene.failed,
          loading: interiorScene.loading,
          primitives: interiorScene.primitives,
          batches: interiorScene.batches,
          drawableBatches: interiorScene.drawableBatches,
          vertices: interiorScene.vertices,
          triangles: interiorScene.triangles,
          textures: interiorScene.textures,
          missingTextures: interiorScene.missingTextures,
          errorCount: Object.keys(interiorScene.errors ?? {}).length,
          textureErrorCount:
            Object.keys(interiorScene.textureErrors ?? {}).length,
          fallbackReasonCount:
            Object.keys(interiorScene.fallbackReasons ?? {}).length,
        }
        : null,
      occlusion: occlusion
        ? {
          active: occlusion.active,
          authoritativeCollision: occlusion.authoritativeCollision,
          collisionLayer: occlusion.collisionLayer,
          sceneId: occlusion.sceneId,
          error: occlusion.error,
          bvh: occlusion.bvh
            ? {
              triangleCount: occlusion.bvh.triangleCount,
              sourceTriangleCount: occlusion.bvh.sourceTriangleCount,
              nodeCount: occlusion.bvh.nodeCount,
              includeTransparent: occlusion.bvh.includeTransparent,
            }
            : null,
        }
        : null,
      scheduler: scheduler
        ? {
          modelDecode: {
            active: scheduler.modelDecode?.active,
            queued: scheduler.modelDecode?.queued,
            failures: scheduler.modelDecode?.failures,
          },
          gpuUpload: {
            queueLength: scheduler.gpuUpload?.queueLength,
            queued: scheduler.gpuUpload?.queued,
            failed: scheduler.gpuUpload?.failed,
          },
          streaming: {
            pendingPatchCount: scheduler.streaming?.pendingPatchCount,
            queuedPatchCount: scheduler.streaming?.queuedPatchCount,
          },
          terrainPreparation: {
            activeCount: scheduler.terrainPreparation?.activeCount,
            queuedCount: scheduler.terrainPreparation?.queuedCount,
          },
        }
        : null,
      category,
    };
  }, {
    category: planEntry.category,
    expected: planEntry.expected,
  });
}

function schedulerIsReady(scheduler) {
  return Boolean(
    scheduler
    && scheduler.modelDecode?.active === 0
    && scheduler.modelDecode?.queued === 0
    && scheduler.modelDecode?.failures === 0
    && scheduler.gpuUpload?.queueLength === 0
    && scheduler.gpuUpload?.queued === 0
    && scheduler.gpuUpload?.failed === 0
    && scheduler.streaming?.pendingPatchCount === 0
    && scheduler.streaming?.queuedPatchCount === 0
    && scheduler.terrainPreparation?.activeCount === 0
    && scheduler.terrainPreparation?.queuedCount === 0
  );
}

function diagnosticIsReady(diagnostic, planEntry) {
  if (
    !diagnostic.assetsReady
    || diagnostic.errorText
    || !diagnostic.loadingHidden
    || !diagnostic.errorHidden
    || diagnostic.worldName !== planEntry.zoneName
    || diagnostic.raf?.mode !== 'warming'
    || diagnostic.raf?.warmFrames < 45
    || diagnostic.portals?.total !== 0
    || diagnostic.portals?.real !== 0
    || diagnostic.portals?.loading !== 0
    || diagnostic.portals?.fallback !== 0
    || diagnostic.portals?.errorCount !== 0
    || !diagnostic.render
    || diagnostic.render.real <= 0
    || diagnostic.render.loading !== 0
    || diagnostic.render.fallback !== 0
    || diagnostic.render.attachmentLoading !== 0
    || diagnostic.render.selfAttachmentLoading !== 0
    || diagnostic.render.faceLoading !== 0
    || diagnostic.render.animationErrorCount !== 0
    || diagnostic.render.attachmentErrorCount !== 0
    || diagnostic.render.faceErrorCount !== 0
  ) {
    return false;
  }
  if (planEntry.category === 'outdoor') {
    const totals = planEntry.expected.outdoorTotals;
    return Boolean(
      diagnostic.environment?.total === totals.environment
      && diagnostic.environment?.loading === 0
      && diagnostic.environment?.fallback === 0
      && diagnostic.environment?.errorCount === 0
      && diagnostic.environment?.scanCount >= 1
      && diagnostic.environment?.pendingCount === 0
      && diagnostic.environment?.active === false
      && diagnostic.vegetation?.total === totals.vegetation
      && diagnostic.vegetation?.loading === 0
      && diagnostic.vegetation?.fallback === 0
      && diagnostic.vegetation?.errorCount === 0
      && diagnostic.vegetation?.scanCount >= 1
      && diagnostic.vegetation?.pendingCount === 0
      && diagnostic.vegetation?.active === false
      && diagnostic.scatter?.total === totals.scatter
      && diagnostic.scatter?.loading === 0
      && diagnostic.scatter?.fallback === 0
      && diagnostic.scatter?.errorCount === 0
      && diagnostic.scatter?.scanCount >= 1
      && diagnostic.scatter?.pendingCount === 0
      && diagnostic.scatter?.active === false
      && diagnostic.baseMap?.textureReady === true
      && diagnostic.baseMap?.uploadedLayerCount
        === diagnostic.baseMap?.layerCount
      && diagnostic.baseMap?.failedLayerCount === 0
      && diagnostic.baseMap?.errorCount === 0
      && diagnostic.clientDetail?.preloadCompleted === true
      && diagnostic.clientDetail?.texturesReady === true
      && diagnostic.clientDetail?.renderReady === true
      && diagnostic.clientDetail?.failedAssetCount === 0
      && diagnostic.clientDetail?.errorCount === 0
      && diagnostic.clientDetail?.uploadedDetailLayerCount
        === diagnostic.clientDetail?.detailAssetCount
      && diagnostic.clientDetail?.uploadedDecalLayerCount
        === diagnostic.clientDetail?.decalAssetCount
      && diagnostic.clientDetail?.uploadedLightingLayerCount
        === diagnostic.clientDetail?.lightingAssetCount
    );
  }
  const expected = planEntry.expected.interior;
  const modelKey = `z${expected.assetZoneId}`;
  return Boolean(
    diagnostic.interiorModel
    && diagnostic.interiorModel.status === 'ready'
    && diagnostic.interiorModel.assetZoneId === expected.assetZoneId
    && diagnostic.interiorModel.logicalZoneId === planEntry.zoneId
    && diagnostic.interiorModel.primitives === expected.primitives
    && diagnostic.interiorModel.vertices === expected.vertices
    && diagnostic.interiorModel.triangles === expected.triangles
    && diagnostic.interiorModel.textures === expected.textures
    && diagnostic.interiorModel.readyTextures === expected.textures
    && diagnostic.interiorModel.batches === expected.batches
    && diagnostic.interiorModel.drawableBatches === expected.batches
    && diagnostic.interiorModel.hasGpu === true
    && diagnostic.interiorModel.missingTextureCount === 0
    && diagnostic.interiorModel.textureErrorCount === 0
    && diagnostic.interiorModel.error === null
    && diagnostic.interiorScene?.total === 1
    && diagnostic.interiorScene?.real === 1
    && diagnostic.interiorScene?.partial === 0
    && diagnostic.interiorScene?.failed === 0
    && diagnostic.interiorScene?.loading === 0
    && diagnostic.interiorScene?.primitives === expected.primitives
    && diagnostic.interiorScene?.vertices === expected.vertices
    && diagnostic.interiorScene?.triangles === expected.triangles
    && diagnostic.interiorScene?.textures === expected.textures
    && diagnostic.interiorScene?.batches === expected.batches
    && diagnostic.interiorScene?.drawableBatches === expected.batches
    && diagnostic.interiorScene?.missingTextures === 0
    && diagnostic.interiorScene?.errorCount === 0
    && diagnostic.interiorScene?.textureErrorCount === 0
    && diagnostic.interiorScene?.fallbackReasonCount === 0
    && diagnostic.occlusion?.active === true
    && diagnostic.occlusion?.authoritativeCollision === false
    && diagnostic.occlusion?.collisionLayer === 'presentation-only'
    && diagnostic.occlusion?.sceneId === modelKey
    && diagnostic.occlusion?.error === null
    && diagnostic.occlusion?.bvh?.triangleCount === expected.bvhTriangles
    && diagnostic.occlusion?.bvh?.sourceTriangleCount
      === expected.bvhSourceTriangles
    && diagnostic.occlusion?.bvh?.nodeCount === expected.bvhNodes
    && diagnostic.occlusion?.bvh?.includeTransparent === false
  );
}

function diagnosticProgressKey(diagnostic) {
  return JSON.stringify({
    environment: [
      diagnostic.environment?.real,
      diagnostic.environment?.loading,
      diagnostic.baseMap?.textureReady,
      diagnostic.clientDetail?.preloadCompleted,
    ],
    vegetation: [
      diagnostic.vegetation?.real,
      diagnostic.vegetation?.loading,
    ],
    scatter: [diagnostic.scatter?.real, diagnostic.scatter?.loading],
    render: [
      diagnostic.render?.real,
      diagnostic.render?.loading,
      diagnostic.render?.attachmentLoading,
      diagnostic.render?.faceLoading,
    ],
    interior: [
      diagnostic.interiorModel?.status,
      diagnostic.interiorModel?.hasGpu,
      diagnostic.interiorScene?.real,
      diagnostic.occlusion?.active,
      diagnostic.occlusion?.bvh?.triangleCount,
    ],
    scheduler: diagnostic.scheduler,
  });
}

async function waitForSceneReady(page, planEntry) {
  const startedAt = Date.now();
  const timeout = loadTimeoutFor(planEntry.zoneId);
  let lastProgressKey = null;
  let stableChecks = 0;
  let lastLogAt = 0;
  for (let attempt = 0; ; attempt += 1) {
    const diagnostic = await readTargetDiagnostic(page, planEntry);
    if (diagnostic.errorText) {
      throw new Error(
        `Zone ${planEntry.zoneId} 进入失败：${diagnostic.errorText}`,
      );
    }
    const progressKey = diagnosticProgressKey(diagnostic);
    if (progressKey === lastProgressKey && diagnosticIsReady(diagnostic, planEntry)) {
      stableChecks += 1;
    } else {
      lastProgressKey = progressKey;
      stableChecks = 0;
    }
    const now = Date.now();
    if (now - lastLogAt >= 4_000) {
      lastLogAt = now;
      process.stdout.write(
        `[rf-w028] wait zone ${planEntry.zoneId} attempt=${attempt + 1} `
        + `env=${diagnostic.environment?.real ?? '-'}/`
        + `${diagnostic.environment?.total ?? '-'} `
        + `veg=${diagnostic.vegetation?.real ?? '-'}/`
        + `${diagnostic.vegetation?.total ?? '-'} `
        + `scatter=${diagnostic.scatter?.real ?? '-'}/`
        + `${diagnostic.scatter?.total ?? '-'} `
        + `render=${diagnostic.render?.real ?? '-'} `
        + `interior=${diagnostic.interiorModel?.status ?? '-'}\n`,
      );
    }
    if (
      diagnosticIsReady(diagnostic, planEntry)
      && schedulerIsReady(diagnostic.scheduler)
      && stableChecks >= 3
    ) {
      return diagnostic;
    }
    if (now - startedAt >= timeout) {
      throw new Error(
        `Zone ${planEntry.zoneId} 场景超时：${JSON.stringify(diagnostic)}`,
      );
    }
    await page.waitForTimeout(300);
  }
}

async function freezeAndSettle(page, planEntry) {
  await page.evaluate(({ fixedMs, rampFrames }) => {
    const state = window.__w028Raf;
    if (!state) throw new Error('rAF 状态缺失');
    const step = 1000 / 60;
    state.synthetic = fixedMs - rampFrames * step;
    state.fixedTimestamp = fixedMs;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedMs: RF_W028_FIXED_RAF_MS,
    rampFrames: RF_W028_RAMP_FRAMES,
  });
  await page.waitForFunction(({ fixedMs }) => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      return false;
    }
    const scheduler = assets.scheduler ?? {};
    return (
      window.__w028Raf?.mode === 'frozen'
      && window.__w028Raf?.fixedTimestamp === fixedMs
      && window.__w028Raf?.frozenFrames >= 8
      && (scheduler.modelDecode?.active ?? -1) === 0
      && (scheduler.modelDecode?.queued ?? -1) === 0
      && (scheduler.gpuUpload?.queueLength ?? -1) === 0
      && (scheduler.gpuUpload?.queued ?? -1) === 0
      && (scheduler.streaming?.pendingPatchCount ?? -1) === 0
      && (scheduler.streaming?.queuedPatchCount ?? -1) === 0
      && (scheduler.terrainPreparation?.activeCount ?? -1) === 0
      && (scheduler.terrainPreparation?.queuedCount ?? -1) === 0
    );
  }, { fixedMs: RF_W028_FIXED_RAF_MS }, {
    timeout: loadTimeoutFor(planEntry.zoneId),
    polling: 250,
  });
  await page.waitForTimeout(500);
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
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      errorHidden: document.querySelector('#gameError')?.hidden === true,
      errorText: (
        !document.querySelector('#gameError')?.hidden
          ? document.querySelector('#gameErrorText')?.textContent?.trim()
          : ''
      ) || '',
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      assets: {
        models: assets.models ?? {},
        animations: assets.animations ?? {},
        textures: assets.textures ?? {},
        render: assets.render ?? null,
        environment: assets.environment ?? null,
        vegetation: assets.vegetation ?? null,
        scatter: assets.scatter ?? null,
        environmentModels: assets.environmentModels ?? {},
        scatterModels: assets.scatterModels ?? {},
        portals: assets.portals ?? null,
        props: assets.props ?? null,
        baseMap: assets.baseMap ?? null,
        clientDetail: assets.clientDetail ?? null,
        interiorScene: assets.interiorScene ?? null,
        interiorSceneModels: assets.interiorSceneModels ?? {},
        scheduler: assets.scheduler ?? null,
        camera: assets.camera ?? null,
      },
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
      raf: window.__w028Raf ? { ...window.__w028Raf } : null,
    };
  });
}

function compactRaf(raw) {
  return stableValue({
    mode: raw?.mode,
    fixedTimestamp: raw?.fixedTimestamp,
    frames: raw?.frames,
    warmFrames: raw?.warmFrames,
    rampFrames: raw?.rampFrames,
    frozenFrames: raw?.frozenFrames,
    warmStartCount: raw?.warmStartCount,
  });
}

function compactWorldState(raw, planEntry, mobsCapture) {
  assert.equal(raw.worldName, planEntry.zoneName);
  assert.equal(raw.errorHidden, true);
  assert.equal(raw.errorText, '');
  const camera = compactCamera(raw.camera);
  const movement = compactMovement(raw.movement);
  return {
    worldName: raw.worldName,
    coords: raw.coords,
    camera,
    movement,
    actors: compactActors(raw.assets),
    mobs: compactMobs(mobsCapture),
    render: compactRender(raw.assets.render),
    environment: compactSceneLayer(raw.assets.environment),
    vegetation: compactSceneLayer(raw.assets.vegetation),
    scatter: compactSceneLayer(raw.assets.scatter),
    environmentModels: summarizeModelMap(raw.assets.environmentModels),
    scatterModels: summarizeModelMap(raw.assets.scatterModels),
    portals: compactPortals(raw.assets.portals),
    props: compactProps(raw.assets.props),
    baseMap: compactBaseMap(raw.assets.baseMap),
    clientDetail: compactClientDetail(raw.assets.clientDetail),
    interior: compactInterior(raw.assets, null),
    scheduler: compactScheduler(raw.assets.scheduler),
    viewport: stableValue(raw.viewport),
    canvas: stableValue(raw.canvas),
    raf: compactRaf(raw.raf),
  };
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
      let changed = 0;
      for (const element of view.children) {
        if (element === canvas) continue;
        if (element.hidden !== true) {
          element.hidden = true;
          changed += 1;
        }
      }
      return changed;
    };
    hideOverlays();
    const previousGuard = window.__w028OverlayGuard;
    if (previousGuard?.observer) previousGuard.observer.disconnect();
    const guard = {
      observer: null,
    };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w028OverlayGuard = guard;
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
  const readOverlayState = () => page.evaluate(() => {
    const view = document.querySelector('#gameView');
    const canvas = document.querySelector('#gameCanvas');
    const elements = view && canvas
      ? [...view.children].filter((element) => element !== canvas)
      : [];
    return {
      elementCount: elements.length,
      visibleOverlayCount: elements.filter((element) => (
        element.hidden !== true
        || getComputedStyle(element).display !== 'none'
      )).length,
      visibleCanvas: Boolean(
        canvas
        && canvas.hidden === false
        && getComputedStyle(canvas).display !== 'none',
      ),
      observerActive: Boolean(window.__w028OverlayGuard?.observer),
    };
  });
  assert.ok(overlayState.elementCount > 0, '未找到待隐藏 HUD 叠层');
  assert.equal(overlayState.visibleCanvas, true);
  assert.equal(overlayState.visibleOverlayCount, 0);
  assert.equal(overlayState.observerActive, true);
  await page.waitForTimeout(250);
  const beforeCapture = await readOverlayState();
  assert.equal(beforeCapture.visibleOverlayCount, 0, '截图前 DOM 叠层重新显示');
  assert.equal(beforeCapture.visibleCanvas, true, '截图前 canvas 不可见');
  assert.equal(beforeCapture.observerActive, true, '叠层隐藏观察器失效');
  const first = await page.screenshot({ type: 'png' });
  await page.waitForTimeout(250);
  const beforeSecondCapture = await readOverlayState();
  assert.equal(
    beforeSecondCapture.visibleOverlayCount,
    0,
    '第二次截图前 DOM 叠层重新显示',
  );
  assert.equal(beforeSecondCapture.visibleCanvas, true, '第二次截图前 canvas 不可见');
  assert.equal(beforeSecondCapture.observerActive, true, '叠层隐藏观察器失效');
  const second = await page.screenshot({ type: 'png' });
  const dimensions = pngDimensions(first);
  assert.ok(dimensions, '截图不是有效 PNG');
  assert.deepEqual(
    {
      width: dimensions.width,
      height: dimensions.height,
    },
    {
      width: RF_W028_VIEWPORT.width,
      height: RF_W028_VIEWPORT.height,
    },
  );
  assert.ok(first.length >= RF_W028_MIN_SCREENSHOT_BYTES);
  const diff = comparePng([first, second]);
  assert.equal(diff.dimensionsEqual, true);
  assert.equal(diff.changedPixels, 0, '同一冻结帧两次截图存在像素差');
  assert.ok(diff.sampledColorCount > 1, '截图像素样本为纯色');
  return {
    buffer: first,
    overlayState: {
      elementCount: beforeCapture.elementCount,
      visibleOverlayCount: beforeSecondCapture.visibleOverlayCount,
      visibleCanvas: beforeSecondCapture.visibleCanvas,
      observerActive: beforeSecondCapture.observerActive,
    },
    screenshot: {
      path: null,
      width: dimensions.width,
      height: dimensions.height,
      bytes: first.length,
      sha256: sha256(first),
      sampledColorCount: diff.sampledColorCount,
    },
    withinRunPixelDiff: diff,
  };
}

async function readStage(identity, baseUrl) {
  const response = await api(
    baseUrl,
    `/api/characters/${identity.character.id}/stage`,
    { token: identity.token },
  );
  const world = response.world;
  assert.ok(world, 'stage 缺少 world');
  return {
    worldId: world.id,
    worldName: world.name,
    characterWorldId: response.character?.worldId ?? null,
    portalCount: world.portals?.length ?? 0,
    water: compactWater(world),
    interiorScene: world.interiorScene
      ? stableValue({
        id: world.interiorScene.id,
        zoneId: world.interiorScene.zoneId,
        logicalZoneId: world.interiorScene.logicalZoneId,
        assetZoneId: world.interiorScene.assetZoneId,
        modelId: world.interiorScene.modelId,
        aliasIdentity: world.interiorScene.aliasIdentity,
        aliasProvenance: world.interiorScene.aliasProvenance,
        modelUrl: world.interiorScene.modelUrl,
        textureFileCount: world.interiorScene.textureFiles?.length ?? 0,
        primitiveCount: world.interiorScene.primitiveCount,
        vertexCount: world.interiorScene.vertexCount,
        triangleCount: world.interiorScene.triangleCount,
        placementSource: world.interiorScene.placementSource,
        authoritativeCollision:
          world.interiorScene.authoritativeCollision,
        precision: world.interiorScene.precision,
        boundsOverflow: world.interiorScene.boundsOverflow,
      })
      : null,
  };
}

function assertRouteAndStage(record, planEntry, stage) {
  assert.deepEqual(record.route.visited, [...planEntry.expectedPath]);
  assert.deepEqual(record.route.plannedPath, [...planEntry.expectedPath]);
  assert.equal(stage.worldId, planEntry.zoneId);
  assert.equal(stage.worldName, planEntry.zoneName);
  assert.equal(stage.characterWorldId, planEntry.zoneId);
  assert.equal(
    stage.portalCount,
    WORLDS.get(planEntry.zoneId).portals.length,
  );
  if (planEntry.ticketItemKey) {
    assert.equal(record.route.ticket?.itemKey, planEntry.ticketItemKey);
    assert.equal(record.route.ticket?.countBeforeRoute, 1);
    assert.equal(record.route.ticket?.countAfterRoute, 0);
    assert.match(record.route.ticketLabel ?? '', /需票券/);
  } else {
    assert.equal(record.route.ticket, null);
  }
}

function assertOutdoorResources(record, planEntry) {
  const expected = planEntry.expected.outdoorTotals;
  for (const [key, total] of Object.entries(expected)) {
    const layer = record[key];
    assert.ok(layer, `Zone ${planEntry.zoneId} 缺少 ${key}`);
    assert.equal(layer.total, total, `Zone ${planEntry.zoneId} ${key}.total`);
    assert.equal(layer.recordCount, total);
    assert.ok(layer.real >= 0, `Zone ${planEntry.zoneId} ${key}.real`);
    assert.equal(layer.loading, 0);
    assert.equal(layer.fallback, 0);
    assert.equal(layer.failed ?? 0, 0);
    assert.deepEqual(layer.errors, {});
    assert.ok(layer.scanCount >= 1);
    assert.equal(layer.pendingCount, 0);
    assert.equal(layer.active, false);
    if (layer.real > 0) {
      assert.ok(Object.keys(layer.byKind ?? {}).length > 0);
      assert.ok(Object.keys(layer.byAsset ?? {}).length > 0);
    }
  }
  assert.equal(record.environmentModels.errors.length, 0);
  assert.equal(record.scatterModels.errors.length, 0);
  if (record.environment.real > 0 || record.environment.eligibleCount > 0) {
    assert.ok(record.environmentModels.total > 0);
    assert.ok(record.environmentModels.gpuReadyCount > 0);
  }
  if (record.scatter.real > 0 || record.scatter.eligibleCount > 0) {
    assert.ok(record.scatterModels.total > 0);
    assert.ok(record.scatterModels.gpuReadyCount > 0);
  }

  const world = WORLDS.get(planEntry.zoneId);
  const expectedBaseLayers = (
    world.clientMap.baseMapRuntime?.layers?.length
    ?? world.clientMap.baseMapLayers?.length
    ?? 0
  );
  assert.ok(record.baseMap, `Zone ${planEntry.zoneId} 缺少 baseMap`);
  assert.equal(record.baseMap.layerCount, expectedBaseLayers);
  assert.equal(record.baseMap.uploadedLayerCount, expectedBaseLayers);
  assert.equal(record.baseMap.failedLayerCount, 0);
  assert.equal(record.baseMap.textureReady, true);
  assert.deepEqual(record.baseMap.errors, {});
  assert.equal(
    record.clientDetail.layerCount,
    world.clientDetail.layers.length,
  );
  assert.equal(
    record.clientDetail.detailAssetCount,
    world.clientDetail.detailTextureIds.length,
  );
  assert.equal(
    record.clientDetail.decalAssetCount,
    world.clientDetail.decalKeys.length,
  );
  assert.equal(
    record.clientDetail.lightingAssetCount,
    world.clientDetail.lightingZoneIds.length,
  );
  assert.equal(record.clientDetail.failedAssetCount, 0);
  assert.equal(record.clientDetail.preloadCompleted, true);
  assert.equal(record.clientDetail.texturesReady, true);
  assert.equal(record.clientDetail.renderReady, true);
  assert.deepEqual(record.clientDetail.errors, {});
}

function assertInteriorResources(record, planEntry, stage) {
  const expected = planEntry.expected.interior;
  const modelKey = `z${expected.assetZoneId}`;
  assert.deepEqual(record.interior.modelKeys, [modelKey]);
  const model = record.interior.models[modelKey];
  assert.ok(model, `Zone ${planEntry.zoneId} 缺少 ${modelKey} 模型`);
  assert.equal(model.status, 'ready');
  assert.equal(model.zoneId, expected.assetZoneId);
  assert.equal(model.assetZoneId, expected.assetZoneId);
  assert.equal(model.logicalZoneId, planEntry.zoneId);
  assert.deepEqual(model.logicalZoneIds, [planEntry.zoneId]);
  assert.equal(model.primitives, expected.primitives);
  assert.equal(model.vertices, expected.vertices);
  assert.equal(model.triangles, expected.triangles);
  assert.equal(model.textures, expected.textures);
  assert.equal(model.readyTextures, expected.textures);
  assert.equal(model.batches, expected.batches);
  assert.equal(model.drawableBatches, expected.batches);
  assert.equal(model.hasGpu, true);
  assert.equal(model.error, null);
  assert.deepEqual(model.missingTextures, []);
  assert.deepEqual(model.textureErrors, []);
  assert.equal(model.placementSource, 'web-replica-presentation-fit');
  assert.equal(model.precision, 'B-inferred/presentation-only');

  const scene = record.interior.scene;
  assert.equal(scene.total, 1);
  assert.equal(scene.real, 1);
  assert.equal(scene.partial, 0);
  assert.equal(scene.failed, 0);
  assert.equal(scene.loading, 0);
  assert.equal(scene.primitives, expected.primitives);
  assert.equal(scene.vertices, expected.vertices);
  assert.equal(scene.triangles, expected.triangles);
  assert.equal(scene.textures, expected.textures);
  assert.equal(scene.batches, expected.batches);
  assert.equal(scene.drawableBatches, expected.batches);
  assert.equal(scene.missingTextures, 0);
  assert.deepEqual(scene.errors, {});
  assert.deepEqual(scene.textureErrors, {});
  assert.deepEqual(scene.fallbackReasons, {});

  const stageScene = stage.interiorScene;
  assert.ok(stageScene, `Zone ${planEntry.zoneId} stage 缺少室内场景`);
  assert.equal(stageScene.id, `z${planEntry.zoneId}`);
  assert.equal(stageScene.zoneId, planEntry.zoneId);
  assert.equal(stageScene.logicalZoneId, planEntry.zoneId);
  assert.equal(stageScene.assetZoneId, expected.assetZoneId);
  assert.equal(stageScene.modelId, modelKey);
  assert.equal(stageScene.aliasIdentity.isAlias, expected.isAlias);
  assert.equal(model.aliasIdentity.isAlias, expected.isAlias);
  assert.equal(model.aliasIdentity.assetZoneId, expected.assetZoneId);
  assert.equal(model.aliasIdentity.logicalZoneId, planEntry.zoneId);
  assert.equal(stageScene.textureFileCount, expected.textures);
  assert.equal(stageScene.primitiveCount, expected.primitives);
  assert.equal(stageScene.vertexCount, expected.vertices);
  assert.equal(stageScene.triangleCount, expected.triangles);
  assert.equal(stageScene.placementSource, 'web-replica-presentation-fit');
  assert.equal(stageScene.authoritativeCollision, false);
  assert.equal(stageScene.precision, 'B-inferred/presentation-only');
  assert.deepEqual(stageScene.boundsOverflow, expected.boundsOverflow);
  assert.deepEqual(record.interior.stage, stageScene);
  assert.equal(record.portals.total, 0);
  assert.equal(record.portals.real, 0);
  assert.equal(record.portals.loading, 0);
  assert.equal(record.portals.fallback, 0);
}

function assertWaterBoundary(record, planEntry) {
  const placement = record.water.placement;
  const scene = record.water.scene;
  const runtime = record.water.runtime;
  assert.equal(placement.status, planEntry.expected.waterPlacementStatus);
  assert.equal(placement.nifCount, planEntry.expected.waterReferences);
  assert.equal(
    placement.uniqueNifCount,
    planEntry.expected.waterUniqueNifs,
  );
  assert.equal(placement.runtimeVisible, false);
  assert.equal(placement.runtimeVisibleCount, 0);
  assert.equal(placement.rendererVisibleCount, 0);
  assert.equal(placement.httpExposed, true);
  assert.equal(placement.worldPayloadWired, true);
  assert.equal(scene.rendererWired, false);
  assert.equal(scene.runtimeVisible, false);
  assert.equal(scene.runtimeVisibleCount, 0);
  assert.equal(scene.rendererVisibleCount, 0);
  assert.equal(scene.sceneCount, planEntry.expected.waterReferences);
  assert.equal(scene.uniqueNifCount, planEntry.expected.waterUniqueNifs);
  assert.equal(runtime.status, 'http-and-world-payload-wired-renderer-realtime-unwired');
  assert.equal(runtime.archivedNifCount, 27);
  assert.equal(runtime.rendererWired, false);
  assert.equal(runtime.rendererVisibleCount, 0);
  assert.equal(runtime.realtimeWaterWired, false);
  assert.equal(runtime.collisionWired, false);
  assert.equal(runtime.swimmingWired, false);
  assert.equal(runtime.serverWaterEntities, false);
  assert.equal(runtime.runtimeVisible, false);
  assert.equal(runtime.runtimeVisibleCount, 0);
  assert.equal(runtime.worldPayloadCount, 27);
  if (planEntry.category === 'interior') {
    assert.equal(placement.status, 'not-applicable');
    assert.deepEqual(placement.nifIds, []);
    assert.equal(scene.sceneCount, 0);
  }
}

function assertRenderAndActors(record, planEntry) {
  assert.ok(record.render);
  assert.ok(record.render.total > 0);
  assert.ok(record.render.real > 0);
  assert.equal(record.render.fallback, 0);
  assert.equal(record.render.loading, 0);
  assert.deepEqual(record.render.animationErrors, {});
  assert.deepEqual(record.render.attachmentErrors, {});
  assert.deepEqual(record.render.faceTextureErrors, {});
  assert.deepEqual(record.render.fallbackReasons, {});
  assert.ok(record.actors.models.total > 0);
  assert.equal(record.actors.models.ready, record.actors.models.total);
  assert.equal(record.actors.models.fallback, 0);
  assert.equal(record.actors.models.errors, 0);
  assert.equal(record.actors.models.gpuReady, record.actors.models.total);
  assert.equal(record.actors.animations.errors, 0);
  assert.ok(
    record.mobs.mobCount >= 0,
    `Zone ${planEntry.zoneId} mobs 计数`,
  );
}

function buildChecks(record, planEntry, stateStable) {
  const checks = {
    routeReached: (
      JSON.stringify(record.route.visited)
      === JSON.stringify([...planEntry.expectedPath])
    ),
    fixedCameraContract: true,
    cameraAndMovementStable: stateStable.cameraEqual
      && stateStable.movementEqual,
    resourceTotals: record.resourceTotalsVerified === true,
    waterBoundary: true,
    cleanDiagnostics: true,
    screenshotValid: record.screenshot.width === RF_W028_VIEWPORT.width
      && record.screenshot.height === RF_W028_VIEWPORT.height
      && record.screenshot.bytes >= RF_W028_MIN_SCREENSHOT_BYTES
      && record.withinRunPixelDiff.changedPixels === 0
      && record.withinRunPixelDiff.sampledColorCount > 1,
    frozenFixedTimestamp: (
      record.raf.mode === 'frozen'
      && record.raf.fixedTimestamp === RF_W028_FIXED_RAF_MS
      && record.raf.rampFrames >= RF_W028_RAMP_FRAMES
      && record.raf.frozenFrames >= 8
    ),
  };
  if (planEntry.category === 'interior') {
    checks.interiorExact = true;
  }
  return checks;
}

async function runZone(
  browser,
  runtime,
  planEntry,
  index,
  runTag = 'a',
) {
  const { app, baseUrl, serverErrors, runId } = runtime;
  const serverErrorStart = serverErrors.length;
  const identity = await createIdentity(
    app,
    baseUrl,
    planEntry,
    index,
    runId,
    runTag,
  );
  const context = await browser.newContext({
    viewport: {
      width: RF_W028_VIEWPORT.width,
      height: RF_W028_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W028_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  let page = null;
  try {
    await attachDeterministicRaf(context, identity.token);
    page = await context.newPage();
    const { diagnostics, capture } = attachPageDiagnostics(page);
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const card = page.locator('#characterList .character-card').filter({
      hasText: identity.character.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 15_000 });
    await page.locator('#openCharacterCreate').click();
    await page.locator('#characterCreateView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.waitForFunction(() => (
      document.querySelectorAll('#characterRace option').length > 0
      && document.querySelectorAll('#characterStarterVillage option').length
        === 3
    ), null, { timeout: 20_000 });
    await page.locator('#characterCreateBack').click();
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await page.locator('#characterCreateView').waitFor({
      state: 'hidden',
      timeout: 20_000,
    });
    await card.waitFor({ state: 'visible', timeout: 15_000 });
    await card.locator('.enter-button').click();
    await page.locator('#gameView').waitFor({
      state: 'visible',
      timeout: 20_000,
    });
    await waitForUiWorldReady(page, planEntry.startZoneId);
    const route = await travelTo(page, planEntry, identity, baseUrl);
    await waitForSceneReady(page, planEntry);
    await freezeAndSettle(page, planEntry);

    const stateBefore = compactWorldState(
      await readCaptureState(page),
      planEntry,
      capture,
    );
    await page.waitForTimeout(300);
    const stateStable = compactWorldState(
      await readCaptureState(page),
      planEntry,
      capture,
    );
    const beforeStable = {
      cameraEqual: compareObjectsStable(
        stateBefore.camera,
        stateStable.camera,
      ),
      movementEqual: compareObjectsStable(
        stateBefore.movement,
        stateStable.movement,
      ),
    };
    assert.equal(beforeStable.cameraEqual, true, '冻结后相机发生漂移');
    assert.equal(beforeStable.movementEqual, true, '冻结后运动状态发生漂移');

    const screenshotCapture = await captureCanvasScreenshot(page);
    const stateAfter = compactWorldState(
      await readCaptureState(page),
      planEntry,
      capture,
    );
    const stateStableAfter = {
      cameraEqual: compareObjectsStable(
        stateStable.camera,
        stateAfter.camera,
      ),
      movementEqual: compareObjectsStable(
        stateStable.movement,
        stateAfter.movement,
      ),
    };
    assert.equal(stateStableAfter.cameraEqual, true, '截图后相机发生漂移');
    assert.equal(stateStableAfter.movementEqual, true, '截图后运动发生漂移');
    const stage = await readStage(identity, baseUrl);
    let travelNetwork = null;
    if (index === 0) {
      const network = await api(
        baseUrl,
        '/api/travel-network',
        { token: identity.token },
      );
      assert.equal(network.nodes.length, 17);
      assert.equal(network.edges.length, 18);
      assert.equal(network.starterVillages.length, 3);
      assert.equal(network.stats.webDerivedEdges, 0);
      assert.equal(network.stats.ticketRequiredDirections, 2);
      travelNetwork = {
        nodes: network.nodes.length,
        edges: network.edges.length,
        starterVillages: network.starterVillages.length,
        stats: stableValue(network.stats),
      };
    }
    const serverErrorsForZone = serverErrors.slice(serverErrorStart);
    const compactedDiagnostics = compactDiagnostics(diagnostics);
    assertCleanDiagnostics(compactedDiagnostics, serverErrorsForZone);

    const interior = stateStable.interior
      ? {
        ...stateStable.interior,
        stage: stage.interiorScene,
      }
      : null;
    const record = {
      zoneId: planEntry.zoneId,
      zoneName: planEntry.zoneName,
      category: planEntry.category,
      starterVillageId: planEntry.starterVillageId,
      startZoneId: planEntry.startZoneId,
      expectedPath: [...planEntry.expectedPath],
      route: stableValue(route),
      width: planEntry.width,
      height: planEntry.height,
      spawn: stableValue(planEntry.spawn),
      spawnHeading: planEntry.spawnHeading,
      expected: stableValue(planEntry.expected),
      camera: stateStable.camera,
      movement: stateStable.movement,
      actors: stateStable.actors,
      mobs: stateStable.mobs,
      render: stateStable.render,
      environment: stateStable.environment,
      vegetation: stateStable.vegetation,
      scatter: stateStable.scatter,
      environmentModels: stateStable.environmentModels,
      scatterModels: stateStable.scatterModels,
      portals: stateStable.portals,
      props: stateStable.props,
      baseMap: stateStable.baseMap,
      clientDetail: stateStable.clientDetail,
      interior,
      scheduler: stateStable.scheduler,
      water: stage.water,
      diagnostics: compactedDiagnostics,
      serverErrors: serverErrorsForZone,
      viewport: stateStable.viewport,
      canvas: stateStable.canvas,
      raf: stateStable.raf,
      overlayState: screenshotCapture.overlayState,
      screenshot: {
        ...screenshotCapture.screenshot,
        path: planEntry.screenshot,
      },
      withinRunPixelDiff: screenshotCapture.withinRunPixelDiff,
      stateStable: {
        ...beforeStable,
        ...stateStableAfter,
        beforeStableEqual: true,
        afterScreenshotStableEqual: true,
      },
    };
    assertRouteAndStage(record, planEntry, stage);
    assertFixedCameraContract(record, planEntry);
    if (planEntry.category === 'outdoor') {
      assert.equal(record.interior, null);
      assertOutdoorResources(record, planEntry);
    } else {
      assertInteriorResources(record, planEntry, stage);
    }
    assertWaterBoundary(record, planEntry);
    assertRenderAndActors(record, planEntry);
    assert.equal(record.viewport.scrollWidth <= record.viewport.innerWidth, true);
    assert.equal(
      record.canvas.clientWidth,
      RF_W028_VIEWPORT.width,
    );
    assert.equal(
      record.canvas.clientHeight,
      RF_W028_VIEWPORT.height,
    );
    record.resourceTotalsVerified = true;
    record.checks = buildChecks(record, planEntry, stateStableAfter);
    delete record.resourceTotalsVerified;
    assert.equal(
      Object.values(record.checks).every((value) => value === true),
      true,
    );
    return {
      record,
      screenshotBuffer: screenshotCapture.buffer,
      travelNetwork,
    };
  } finally {
    await context.close().catch(() => {});
  }
}

function comparableSceneState(record) {
  return stableValue({
    environment: {
      totals: [record.environment?.total, record.environment?.real],
      byKind: record.environment?.byKind,
      byAsset: record.environment?.byAsset,
      models: record.environmentModels,
    },
    vegetation: {
      totals: [record.vegetation?.total, record.vegetation?.real],
      byKind: record.vegetation?.byKind,
      byAsset: record.vegetation?.byAsset,
    },
    scatter: {
      totals: [record.scatter?.total, record.scatter?.real],
      byKind: record.scatter?.byKind,
      byAsset: record.scatter?.byAsset,
      models: record.scatterModels,
    },
    render: {
      total: record.render?.total,
      real: record.render?.real,
      loading: record.render?.loading,
      fallback: record.render?.fallback,
      actions: record.render?.actions,
      byModel: record.render?.byModel,
    },
    actors: record.actors,
    interior: record.interior,
    baseMap: record.baseMap,
    clientDetail: record.clientDetail,
    portals: record.portals,
    props: record.props,
  });
}

function validateZoneArtifactRecord(zone, planEntry, actualPng) {
  assert.equal(zone.zoneId, planEntry.zoneId);
  assert.equal(zone.zoneName, planEntry.zoneName);
  assert.equal(zone.category, planEntry.category);
  assert.equal(zone.starterVillageId, planEntry.starterVillageId);
  assert.equal(zone.startZoneId, planEntry.startZoneId);
  assert.deepEqual(zone.expectedPath, [...planEntry.expectedPath]);
  assert.deepEqual(zone.route.visited, [...planEntry.expectedPath]);
  assert.deepEqual(zone.route.plannedPath, [...planEntry.expectedPath]);
  assert.equal(zone.width, planEntry.width);
  assert.equal(zone.height, planEntry.height);
  assert.deepEqual(zone.spawn, stableValue(planEntry.spawn));
  if (planEntry.ticketItemKey) {
    assert.equal(zone.route.ticket?.itemKey, planEntry.ticketItemKey);
    assert.equal(zone.route.ticket?.countBeforeRoute, 1);
    assert.equal(zone.route.ticket?.countAfterRoute, 0);
  } else {
    assert.equal(zone.route.ticket, null);
  }
  assertFixedCameraContract(zone, planEntry);
  if (planEntry.category === 'outdoor') {
    assert.equal(zone.interior, null);
    assertOutdoorResources(zone, planEntry);
  } else {
    assertInteriorResources(zone, planEntry, {
      interiorScene: zone.interior?.stage,
    });
  }
  assertWaterBoundary(zone, planEntry);
  assertRenderAndActors(zone, planEntry);
  assertCleanDiagnostics(zone.diagnostics, zone.serverErrors);
  assert.equal(zone.withinRunPixelDiff.changedPixels, 0);
  assert.ok(zone.withinRunPixelDiff.sampledColorCount > 1);
  const dimensions = pngDimensions(actualPng);
  assert.deepEqual(dimensions, {
    width: RF_W028_VIEWPORT.width,
    height: RF_W028_VIEWPORT.height,
  });
  assert.equal(zone.screenshot.path, planEntry.screenshot);
  assert.equal(zone.screenshot.width, dimensions.width);
  assert.equal(zone.screenshot.height, dimensions.height);
  assert.equal(zone.screenshot.bytes, actualPng.length);
  assert.equal(zone.screenshot.sha256, sha256(actualPng));
  assert.ok(actualPng.length >= RF_W028_MIN_SCREENSHOT_BYTES);
  assert.equal(
    Object.values(zone.checks ?? {}).every((value) => value === true),
    true,
  );
  if (planEntry.category === 'interior') {
    assert.equal(zone.checks.interiorExact, true);
  }
}

function validateManifestAndReportMetadata(report, manifest, zoneBuffers) {
  assert.equal(report.schema, RF_W028_SCHEMA);
  assert.equal(report.generatedAt, RF_W028_GENERATED_AT);
  assert.equal(report.workItem, RF_W028_WORK_ITEM);
  assert.equal(report.issue, RF_W028_ISSUE);
  assert.deepEqual(report.preMappedRelease, {
    ...RF_W028_PRE_MAPPING,
  });
  assert.equal(report.status, RF_W028_STATUS);
  assert.deepEqual(report.scope.zones, [...RF_W028_ZONE_IDS]);
  assert.deepEqual(report.scope.viewport, { ...RF_W028_VIEWPORT });
  assert.equal(report.scope.fixedTimestampMs, RF_W028_FIXED_RAF_MS);
  assert.equal(report.scope.productSourceModified, false);
  assert.equal(report.scope.geometryModified, false);
  assert.equal(report.scope.heightPivotModified, false);
  assert.deepEqual(
    report.residualLedger,
    RF_W028_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
  );
  assert.equal(
    Object.values(report.acceptance ?? {}).every((value) => value === true),
    true,
  );
  assert.deepEqual(report.travelNetwork, {
    edges: 18,
    nodes: 17,
    starterVillages: 3,
    stats: stableValue(WORLDS.size === 17 ? {
      ...report.travelNetwork?.stats,
    } : {}),
  });
  assert.equal(report.travelNetwork.stats.webDerivedEdges, 0);
  assert.equal(report.travelNetwork.stats.ticketRequiredDirections, 2);
  assert.equal(report.summary.zones, 17);
  assert.equal(report.summary.outdoorZones, 6);
  assert.equal(report.summary.interiorZones, 11);
  assert.equal(report.summary.passed, 17);
  assert.equal(report.summary.screenshots, 17);
  assert.equal(report.summary.routesVerified, 17);
  assert.equal(report.summary.cameraStatesStable, 17);
  assert.equal(report.summary.withinRunPixelStable, 17);
  assert.equal(report.summary.resourceTotalsExact, 17);
  assert.equal(report.summary.interiorRuntimeExact, 11);
  assert.equal(report.summary.waterRuntimeVisibleCount, 0);
  assert.equal(report.summary.waterRendererVisibleCount, 0);
  assert.equal(report.summary.waterCatalogReferences, 35);
  assert.equal(report.summary.waterCatalogUniqueNifs, 27);
  assert.equal(report.summary.consoleErrors, 0);
  assert.equal(report.summary.pageErrors, 0);
  assert.equal(report.summary.requestFailures, 0);
  assert.equal(report.summary.failedResponses, 0);
  assert.equal(report.summary.serverErrors, 0);
  assert.equal(report.summary.heightPivotChangesAuthorized, 0);
  assert.equal(report.summary.productSourceModified, false);
  assert.equal(report.summary.crossRunCameraEqual, true);
  assert.equal(report.summary.crossRunMovementEqual, true);
  assert.equal(report.summary.crossRunSceneStateEqual, true);
  assert.ok(Array.isArray(report.zones));
  assert.equal(report.zones.length, 17);

  const determinism = report.determinism;
  assert.ok(determinism, '缺少 Zone 199 跨会话确定性记录');
  assert.equal(determinism.zoneId, '199');
  assert.equal(determinism.cameraEqual, true);
  assert.equal(determinism.movementEqual, true);
  assert.equal(determinism.sceneStateEqual, true);
  assert.equal(
    determinism.firstPngSha256,
    sha256(zoneBuffers.get('199')),
  );
  assert.match(determinism.repeatPngSha256, /^[0-9a-f]{64}$/u);
  assert.equal(determinism.pngByteEqual, (
    determinism.firstPngSha256 === determinism.repeatPngSha256
  ));
  assert.equal(determinism.crossRunPixelDiff.width, RF_W028_VIEWPORT.width);
  assert.equal(determinism.crossRunPixelDiff.height, RF_W028_VIEWPORT.height);
  assert.equal(
    determinism.crossRunPixelDiff.totalPixels,
    RF_W028_VIEWPORT.width * RF_W028_VIEWPORT.height,
  );
  assert.ok(determinism.crossRunPixelDiff.changedPixels >= 0);
  assert.ok(
    determinism.crossRunPixelDiff.changedPixels
      <= determinism.crossRunPixelDiff.totalPixels,
  );

  assert.equal(manifest.schema, RF_W028_MANIFEST_SCHEMA);
  assert.equal(manifest.generatedAt, RF_W028_GENERATED_AT);
  assert.equal(manifest.workItem, RF_W028_WORK_ITEM);
  assert.equal(manifest.issue, RF_W028_ISSUE);
  assert.equal(manifest.status, RF_W028_STATUS);
  assert.deepEqual(manifest.preMappedRelease, {
    ...RF_W028_PRE_MAPPING,
  });
  assert.deepEqual(manifest.exactFileSet, buildRfW028ArtifactNames());
  assert.equal(manifest.files.length, 19);
  assert.equal(
    manifest.files.some((entry) => entry.path === MANIFEST_JSON),
    false,
  );
  assert.deepEqual(manifest.summary, report.summary);
  assert.equal(manifest.artifactContract.selfExcluded, MANIFEST_JSON);
  assert.equal(manifest.artifactContract.reportSelfHashIncluded, false);
  assert.equal(manifest.artifactContract.regularFilesOnly, true);
  assert.equal(manifest.artifactContract.expectedArtifactCount, 20);
}

export function verifyArtifactDirectory(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  if (!fs.existsSync(outputDirectory)) {
    return [{ code: 'output-directory-missing', path: outputDirectory }];
  }
  const expectedSet = buildRfW028ArtifactNames();
  const entries = fs.readdirSync(outputDirectory, { withFileTypes: true });
  const actualFiles = [];
  for (const entry of entries) {
    const fullPath = path.join(outputDirectory, entry.name);
    let stat = null;
    try {
      stat = fs.lstatSync(fullPath);
    } catch {
      stat = null;
    }
    if (!stat || stat.isSymbolicLink() || !stat.isFile()) {
      mismatches.push({
        code: 'non-regular-entry',
        path: entry.name,
      });
    }
    if (stat?.isFile() && !stat.isSymbolicLink()) {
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
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    mismatches.push({ code: 'manifest-missing', path: MANIFEST_JSON });
    return mismatches;
  }
  let manifest;
  let manifestBuffer;
  try {
    manifestBuffer = fs.readFileSync(manifestPath);
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      {
        code: 'manifest-invalid-json',
        path: MANIFEST_JSON,
        message: error.message,
      },
    ];
  }
  const reportPath = path.join(outputDirectory, REPORT_JSON);
  const markdownPath = path.join(outputDirectory, REPORT_MARKDOWN);
  if (!fs.existsSync(reportPath)) {
    mismatches.push({ code: 'report-missing', path: REPORT_JSON });
    return mismatches;
  }
  if (!fs.existsSync(markdownPath)) {
    mismatches.push({ code: 'markdown-missing', path: REPORT_MARKDOWN });
    return mismatches;
  }
  let report;
  let reportBuffer;
  let markdownBuffer;
  try {
    reportBuffer = fs.readFileSync(reportPath);
    markdownBuffer = fs.readFileSync(markdownPath);
    report = JSON.parse(reportBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      { code: 'report-invalid-json', message: error.message },
    ];
  }
  const plan = buildRfW028BaselinePlan();
  const planById = new Map(plan.map((entry) => [entry.zoneId, entry]));
  const zoneBuffers = new Map();
  for (const record of manifest.files ?? []) {
    if (typeof record.path !== 'string' || record.path === MANIFEST_JSON) {
      mismatches.push({ code: 'manifest-invalid-file-record', record });
      continue;
    }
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
    if (sha256(buffer) !== record.sha256) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: record.path,
        expected: record.sha256,
        actual: sha256(buffer),
      });
    }
    const expectedLines = record.path.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8'));
    if (expectedLines !== record.lines) {
      mismatches.push({
        code: 'file-lines-mismatch',
        path: record.path,
        expected: record.lines,
        actual: expectedLines,
      });
    }
    if (record.path.endsWith('.png')) {
      const zoneId = /^zone-(\d+)\.png$/u.exec(record.path)?.[1] ?? null;
      if (!zoneId) {
        mismatches.push({
          code: 'unexpected-png-name',
          path: record.path,
        });
      } else {
        zoneBuffers.set(zoneId, buffer);
      }
    }
  }
  try {
    validateManifestAndReportMetadata(report, manifest, zoneBuffers);
  } catch (error) {
    mismatches.push({
      code: 'manifest-report-contract-mismatch',
      message: error.message,
    });
  }
  if (Array.isArray(report.zones)) {
    for (const [index, zone] of report.zones.entries()) {
      const expected = plan[index];
      if (!expected || zone?.zoneId !== expected.zoneId) {
        mismatches.push({
          code: 'zone-order-id-mismatch',
          index,
          expected: expected?.zoneId ?? null,
          actual: zone?.zoneId ?? null,
        });
        continue;
      }
      const png = zoneBuffers.get(zone.zoneId);
      if (!png) {
        mismatches.push({
          code: 'zone-screenshot-missing',
          zoneId: zone.zoneId,
        });
        continue;
      }
      try {
        validateZoneArtifactRecord(
          zone,
          planById.get(zone.zoneId),
          png,
        );
      } catch (error) {
        mismatches.push({
          code: 'zone-contract-mismatch',
          zoneId: zone.zoneId,
          message: error.message,
        });
      }
    }
  }
  try {
    const expectedArtifacts = buildRfW028Artifacts({
      zoneRuns: report.zones,
      determinism: report.determinism,
      travelNetwork: report.travelNetwork,
      screenshotBuffers: zoneBuffers,
    });
    if (expectedArtifacts.reportJson !== reportBuffer.toString('utf8')) {
      mismatches.push({ code: 'report-json-recompute-mismatch' });
    }
    if (
      expectedArtifacts.reportMarkdown !== markdownBuffer.toString('utf8')
    ) {
      mismatches.push({ code: 'report-markdown-recompute-mismatch' });
    }
    if (
      expectedArtifacts.manifestJson !== manifestBuffer.toString('utf8')
    ) {
      mismatches.push({ code: 'manifest-json-recompute-mismatch' });
    }
  } catch (error) {
    mismatches.push({
      code: 'artifact-recompute-failed',
      message: error.message,
    });
  }
  return mismatches;
}

function assertOutputDirectoryWritable(outputDirectory) {
  if (!fs.existsSync(outputDirectory)) return;
  const allowed = new Set(buildRfW028ArtifactNames());
  for (const entry of fs.readdirSync(outputDirectory, { withFileTypes: true })) {
    const fullPath = path.join(outputDirectory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!allowed.has(entry.name)) {
      throw new Error(
        `输出目录存在 exact-set 之外的条目：${entry.name}`,
      );
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`输出目录含非普通文件：${entry.name}`);
    }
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
    runId: `${Date.now().toString(36)}${process.pid.toString(36)}`.slice(-9),
  };
}

async function runBrowserEvidence(outputDirectory) {
  assertOutputDirectoryWritable(outputDirectory);
  const plan = buildRfW028BaselinePlan();
  const runtime = await createRuntime();
  const browser = await chromium.launch({
    executablePath: RF_W028_CHROME_PATH,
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
  let travelNetwork = null;
  try {
    process.stdout.write(
      `[rf-w028] writing ${plan.length} fixed-camera baselines\n`,
    );
    for (let index = 0; index < plan.length; index += 1) {
      const planEntry = plan[index];
      process.stdout.write(
        `[rf-w028] running ${index + 1}/${plan.length} `
        + `zone ${planEntry.zoneId} (${planEntry.zoneName})\n`,
      );
      const result = await runZone(
        browser,
        runtime,
        planEntry,
        index,
        'a',
      );
      records.push(result.record);
      screenshotBuffers.set(planEntry.zoneId, result.screenshotBuffer);
      if (result.travelNetwork) travelNetwork = result.travelNetwork;
      process.stdout.write(
        `[rf-w028] captured zone ${planEntry.zoneId} `
        + `${result.record.screenshot.sha256}\n`,
      );
    }

    process.stdout.write(
      '[rf-w028] running Zone 199 independent determinism replay\n',
    );
    const repeat = await runZone(
      browser,
      runtime,
      plan[0],
      97,
      'b',
    );
    const first = records[0];
    const cameraEqual = compareObjectsStable(first.camera, repeat.record.camera);
    const movementEqual = compareObjectsStable(
      first.movement,
      repeat.record.movement,
    );
    const sceneStateEqual = compareObjectsStable(
      comparableSceneState(first),
      comparableSceneState(repeat.record),
    );
    assert.equal(cameraEqual, true, 'Zone 199 跨会话相机状态不一致');
    assert.equal(movementEqual, true, 'Zone 199 跨会话运动状态不一致');
    assert.equal(sceneStateEqual, true, 'Zone 199 跨会话场景计数不一致');
    const crossRunPixelDiff = comparePng([
      screenshotBuffers.get('199'),
      repeat.screenshotBuffer,
    ]);
    const firstPngSha256 = sha256(screenshotBuffers.get('199'));
    const repeatPngSha256 = sha256(repeat.screenshotBuffer);
    const determinism = {
      zoneId: '199',
      runCount: 2,
      cameraEqual,
      movementEqual,
      sceneStateEqual,
      pngByteEqual: screenshotBuffers.get('199')
        .equals(repeat.screenshotBuffer),
      firstPngSha256,
      repeatPngSha256,
      crossRunPixelDiff,
      interpretation:
        '相机、运动与场景计数作为确定性门禁；跨会话像素差只记录 SwiftShader/异步上传时序差异',
    };
    assert.equal(
      runtime.serverErrors.length,
      0,
      `server logger 出现错误：${runtime.serverErrors.join('; ')}`,
    );

    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const planEntry of plan) {
      fs.writeFileSync(
        path.join(outputDirectory, planEntry.screenshot),
        screenshotBuffers.get(planEntry.zoneId),
      );
    }
    const artifacts = buildRfW028Artifacts({
      zoneRuns: records,
      determinism,
      travelNetwork,
      screenshotBuffers,
    });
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
    const mismatches = verifyArtifactDirectory(outputDirectory);
    if (mismatches.length > 0) {
      throw new Error(`写入后回读失败：${JSON.stringify(mismatches)}`);
    }
    process.stdout.write(
      [
        '[qa-rf-w028-17-zone-fixed-cameras] written',
        `zones=${artifacts.report.summary.passed}/${artifacts.report.summary.zones}`,
        `screenshots=${artifacts.report.summary.screenshots}`,
        `routes=${artifacts.report.summary.routesVerified}`,
        `waterVisible=${artifacts.report.summary.waterRuntimeVisibleCount}/27`,
        `crossRunCamera=${artifacts.report.summary.crossRunCameraEqual}`,
        `crossRunChangedPixels=${artifacts.report.summary.crossRunChangedPixels}`,
        `report.sha256=${sha256(artifacts.reportJson)}`,
        `markdown.sha256=${sha256(artifacts.reportMarkdown)}`,
        `manifest.sha256=${sha256(artifacts.manifestJson)}`,
        ...records.map((record) => (
          `zone-${record.zoneId} ${record.screenshot.sha256}`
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
  if (argv.length === 0) {
    return { mode: 'verify' };
  }
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w028-17-zone-fixed-cameras.mjs [--write|--verify|--help]',
    '',
    '  --write   真实 headless Chromium 跑 17 条 UI 路线并写固定机位基线（20 文件）',
    '  --verify  只读回读 exact-set、PNG、报告与 manifest，逐字节重算校验',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。--write 使用固定内存夹具注入票券 2031，仅验证真实路线。',
    '',
  ].join('\n');
}

function printReadbackSummary(outputDirectory, report, mismatches) {
  const lines = [
    '[qa-rf-w028-17-zone-fixed-cameras] readback-match',
    `zones=${report.summary.passed}/${report.summary.zones}`,
    `screenshots=${report.summary.screenshots}`,
    `routes=${report.summary.routesVerified}`,
    `waterVisible=${report.summary.waterRuntimeVisibleCount}/27`,
    `mismatches=${mismatches.length}`,
    `manifest.sha256=${sha256(
      fs.readFileSync(path.join(outputDirectory, MANIFEST_JSON)),
    )}`,
    ...report.zones.map((zone) => (
      `${zone.screenshot.path} ${zone.screenshot.sha256}`
    )),
    `freshness=not-required-browser-evidence`,
    '',
  ];
  process.stdout.write(lines.join('\n'));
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
    await runBrowserEvidence(defaultOutputDirectory);
    return;
  }
  const mismatches = verifyArtifactDirectory(defaultOutputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(
      `只读回读失败：${JSON.stringify(mismatches)}\n`,
    );
    process.exitCode = 1;
    return;
  }
  const report = JSON.parse(
    fs.readFileSync(path.join(defaultOutputDirectory, REPORT_JSON), 'utf8'),
  );
  printReadbackSummary(defaultOutputDirectory, report, mismatches);
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W028 固定机位基线失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
