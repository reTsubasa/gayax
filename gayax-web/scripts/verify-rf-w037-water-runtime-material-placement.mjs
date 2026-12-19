#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import { WORLDS, publicWorld } from '../src/worlds.js';
import {
  loadWaterRuntimeZoneAssets,
  resolveWaterRuntimeZonePlan,
} from '../public/world-renderer.js';

export const RF_W037_VERIFIER_SCHEMA =
  'gayax-rf-w037-water-runtime-material-placement-verifier-v1';
export const RF_W037_VERIFIER_WORK_ITEM = 'RF-W037';
export const RF_W037_VERIFIER_ISSUE = '#116';
export const RF_W037_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'manifest.json',
  'report.json',
  'report.md',
  'zone299-placement-request-boundary.png',
  'zone410-blocked-placement.png',
  'zone499-opaque-water-on.png',
  'zone499-opaque-water-off.png',
  'zone599-tristrips-water-on.png',
  'zone599-tristrips-water-off.png',
]);
export const RF_W037_VERIFIER_PIXEL_THRESHOLDS = Object.freeze({
  minimumChangedPixels: 500,
  minimumStronglyChangedPixels: 250,
  strongChannelDelta: 18,
  minimumMeanAbsoluteChannelDelta: 0.08,
});
export const RF_W037_VERIFIER_IGNORED_UI_REGIONS = Object.freeze([
  Object.freeze({ x: 0, y: 0, width: 410, height: 150 }),
  Object.freeze({ x: 500, y: 0, width: 500, height: 160 }),
  Object.freeze({ x: 1090, y: 0, width: 350, height: 430 }),
  Object.freeze({ x: 0, y: 780, width: 410, height: 120 }),
  Object.freeze({ x: 410, y: 700, width: 600, height: 200 }),
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const waterRoot = path.join(webRoot, 'imports', 'gayax-water-assets');
const defaultOutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w037-water-runtime-material-placement',
);
const rendererPath = path.join(webRoot, 'public', 'world-renderer.js');
const EXPECTED_GENERATED_AT = '2026-12-19T12:00:00.000Z';
const EXPECTED_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
const FIXED_RAF_TIMESTAMP = 300_000;
const FROZEN_FRAME_COUNT = 12;
const FROZEN_TIMESTAMP = FIXED_RAF_TIMESTAMP
  + FROZEN_FRAME_COUNT * (1000 / 60);
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const BROWSER_SCHEMA =
  'gayax-rf-w037-water-runtime-material-placement-browser-v1';
const MANIFEST_SCHEMA =
  'gayax-rf-w037-water-runtime-material-placement-browser-manifest-v1';
const WATER_SCHEMA = 'gayax-rf-w031-water-runtime-renderer-v1';
const CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const EXPECTED_BASELINE_ERROR = Object.freeze({
  code: 'WATER_RUNTIME_FETCH_FAILED',
  message: '水体资源响应失败：/api/water-assets/manifest (404)',
  status: 404,
});
const EXPECTED_BASELINE_CONSOLE_ERROR =
  'Failed to load resource: the server responded with a status of 404 (Not Found)';
const EXPECTED_COMMON_RESIDUALS = Object.freeze([
  'uv-controller-runtime-deferred',
  'detail-and-dark-texture-stages-deferred',
  'original-lighting-fog-reflection-refraction-deferred',
  'transparent-sorting-deferred',
  'depth-function-enum-label-inferred',
  'transparent-depth-write-policy-deferred',
]);
const EXPECTED_ASSERTION_NAMES = Object.freeze([
  'zone299PlacementBoundaryExact',
  'zone299NoBlockedWaterRequests',
  'zone410BlockedPlacementFailClosed',
  'zone410ZeroWaterRequests',
  'zone499MaterialStateAndDepthCountsExact',
  'zone499OpaqueVisibleOverBaseline',
  'zone599TriStripsCountsExact',
  'zone599TriStripsVisibleOverBaseline',
  'allCapturesStableDoubleScreenshots',
  'allCapturesFixedCameraAndFrozenFrame',
  'mainBrowserNetworkAndServerDiagnosticsClean',
  'baselineContainsOnlyExpectedLobbyAndGameManifest404',
  'screenshotsExactSetAndReadbackReady',
]);
const EXPECTED_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone299-placement-request-boundary',
    mode: 'single',
    zoneId: '299',
    name: '辽野之国',
    observer: Object.freeze({ x: 18611.5, y: 8133.400390625 }),
    waterTarget: Object.freeze({ x: 18125, y: 9500 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
  }),
  Object.freeze({
    id: 'zone410-blocked-placement',
    mode: 'single',
    zoneId: '410',
    name: '自由城市 妮塔',
    observer: Object.freeze({ x: 2500, y: 2500 }),
    waterTarget: Object.freeze({ x: 2500, y: 4000 }),
    camera: Object.freeze({ pitch: 0.32, distance: 52 }),
  }),
  Object.freeze({
    id: 'zone499-material-state',
    mode: 'ab',
    zoneId: '499',
    name: '国界',
    observer: Object.freeze({ x: 17000, y: 12000 }),
    waterTarget: Object.freeze({ x: 17400, y: 11000 }),
    camera: Object.freeze({ pitch: 0.55, distance: 70 }),
  }),
  Object.freeze({
    id: 'zone599-tristrips',
    mode: 'ab',
    zoneId: '599',
    name: 'Island of Red Desert',
    observer: Object.freeze({ x: 6465, y: 3057 }),
    waterTarget: Object.freeze({ x: 8200, y: 6500 }),
    camera: Object.freeze({ pitch: 0.55, distance: 70 }),
  }),
]);

const EXPECTED_ZONE_STATS = Object.freeze({
  '199': Object.freeze({
    status: 'ready',
    sceneCount: 5,
    decodedShapeCount: 93,
    skippedShapeCount: 5,
    gpuUploadedShapeCount: 93,
    textureUploadedCount: 7,
    materialInstanceCount: 93,
    drawCalls: 93,
    drawnShapeCount: 93,
    drawnNifCount: 5,
    triangles: 28499,
    vertices: 16988,
    materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 93 }),
    depthStateCounts: Object.freeze({
      tested: 93,
      writeEnabled: 0,
      writeDisabled: 93,
      rawWriteRequested: 77,
    }),
    deferredParticleShapeCount: 5,
    tristripsShapeCount: 0,
    eligibleEntryCount: 5,
    blockedEntryCount: 0,
    blockReasons: Object.freeze([]),
    boundaryToleranceNifIds: Object.freeze(['w104']),
  }),
  '299': Object.freeze({
    status: 'ready',
    sceneCount: 3,
    decodedShapeCount: 27,
    skippedShapeCount: 1,
    gpuUploadedShapeCount: 27,
    textureUploadedCount: 4,
    materialInstanceCount: 27,
    drawCalls: 27,
    drawnShapeCount: 27,
    drawnNifCount: 3,
    triangles: 9878,
    vertices: 5964,
    materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 27 }),
    depthStateCounts: Object.freeze({
      tested: 27,
      writeEnabled: 0,
      writeDisabled: 27,
      rawWriteRequested: 27,
    }),
    deferredParticleShapeCount: 1,
    tristripsShapeCount: 0,
    eligibleEntryCount: 3,
    blockedEntryCount: 2,
    blockReasons: Object.freeze([
      'placement-partial-outside-modern-zone',
    ]),
    boundaryToleranceNifIds: Object.freeze([]),
  }),
  '399': Object.freeze({
    status: 'ready',
    sceneCount: 5,
    decodedShapeCount: 27,
    skippedShapeCount: 4,
    gpuUploadedShapeCount: 27,
    textureUploadedCount: 7,
    materialInstanceCount: 27,
    drawCalls: 27,
    drawnShapeCount: 27,
    drawnNifCount: 5,
    triangles: 7439,
    vertices: 4814,
    materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 27 }),
    depthStateCounts: Object.freeze({
      tested: 27,
      writeEnabled: 0,
      writeDisabled: 27,
      rawWriteRequested: 27,
    }),
    deferredParticleShapeCount: 4,
    tristripsShapeCount: 0,
    eligibleEntryCount: 5,
    blockedEntryCount: 0,
    blockReasons: Object.freeze([]),
    boundaryToleranceNifIds: Object.freeze([]),
  }),
  '410': Object.freeze({
    status: 'blocked-placement',
    sceneCount: 0,
    decodedShapeCount: 0,
    skippedShapeCount: 0,
    gpuUploadedShapeCount: 0,
    textureUploadedCount: 0,
    materialInstanceCount: 0,
    drawCalls: 0,
    drawnShapeCount: 0,
    drawnNifCount: 0,
    triangles: 0,
    vertices: 0,
    materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 0 }),
    depthStateCounts: Object.freeze({
      tested: 0,
      writeEnabled: 0,
      writeDisabled: 0,
      rawWriteRequested: 0,
    }),
    deferredParticleShapeCount: 0,
    tristripsShapeCount: 0,
    eligibleEntryCount: 0,
    blockedEntryCount: 8,
    blockReasons: Object.freeze([
      'placement-requires-dynamic-verification',
    ]),
    boundaryToleranceNifIds: Object.freeze([]),
  }),
  '499': Object.freeze({
    status: 'ready',
    sceneCount: 8,
    decodedShapeCount: 13,
    skippedShapeCount: 0,
    gpuUploadedShapeCount: 13,
    textureUploadedCount: 9,
    materialInstanceCount: 13,
    drawCalls: 13,
    drawnShapeCount: 13,
    drawnNifCount: 8,
    triangles: 3852,
    vertices: 2537,
    materialStateCounts: Object.freeze({ opaque: 6, alphaBlended: 7 }),
    depthStateCounts: Object.freeze({
      tested: 13,
      writeEnabled: 6,
      writeDisabled: 7,
      rawWriteRequested: 13,
    }),
    deferredParticleShapeCount: 0,
    tristripsShapeCount: 0,
    eligibleEntryCount: 8,
    blockedEntryCount: 0,
    blockReasons: Object.freeze([]),
    boundaryToleranceNifIds: Object.freeze(['w409']),
  }),
  '599': Object.freeze({
    status: 'ready',
    sceneCount: 4,
    decodedShapeCount: 6,
    skippedShapeCount: 0,
    gpuUploadedShapeCount: 6,
    textureUploadedCount: 4,
    materialInstanceCount: 6,
    drawCalls: 6,
    drawnShapeCount: 6,
    drawnNifCount: 4,
    triangles: 14065,
    vertices: 5220,
    materialStateCounts: Object.freeze({ opaque: 0, alphaBlended: 6 }),
    depthStateCounts: Object.freeze({
      tested: 6,
      writeEnabled: 0,
      writeDisabled: 6,
      rawWriteRequested: 6,
    }),
    deferredParticleShapeCount: 0,
    tristripsShapeCount: 6,
    eligibleEntryCount: 4,
    blockedEntryCount: 0,
    blockReasons: Object.freeze([]),
    boundaryToleranceNifIds: Object.freeze(['w501', 'w503']),
  }),
});

const EXPECTED_RECORDS = Object.freeze({
  '299': Object.freeze([
    ['w200', 1, 0, 0, 1, 0, 0, 0],
    ['w201', 15, 1, 0, 15, 0, 0, 1],
    ['w204', 11, 0, 0, 11, 0, 0, 0],
  ].map(([
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  ]) => Object.freeze({
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  }))),
  '499': Object.freeze([
    ['w400', 1, 0, 1, 0, 1, 0, 0],
    ['w401', 1, 0, 0, 1, 0, 0, 0],
    ['w402', 2, 0, 0, 2, 0, 0, 0],
    ['w403', 4, 0, 4, 0, 4, 0, 0],
    ['w404', 2, 0, 1, 1, 1, 0, 0],
    ['w406', 1, 0, 0, 1, 0, 0, 0],
    ['w407', 1, 0, 0, 1, 0, 0, 0],
    ['w409', 1, 0, 0, 1, 0, 0, 0],
  ].map(([
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  ]) => Object.freeze({
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  }))),
  '599': Object.freeze([
    ['w500', 2, 0, 0, 2, 0, 2, 0],
    ['w501', 1, 0, 0, 1, 0, 1, 0],
    ['w502', 2, 0, 0, 2, 0, 2, 0],
    ['w503', 1, 0, 0, 1, 0, 1, 0],
  ].map(([
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  ]) => Object.freeze({
    nifId,
    shapeCount,
    skippedShapeCount,
    opaqueShapeCount,
    alphaBlendedShapeCount,
    depthWriteShapeCount,
    tristripsShapeCount,
    deferredParticleShapeCount,
  }))),
});

const EXPECTED_OPAQUE_KEYS = Object.freeze([
  'w400#7',
  'w403#7',
  'w403#16',
  'w403#22',
  'w403#28',
  'w404#20',
]);

const HISTORICAL_OUTPUT_PINS = Object.freeze([
  Object.freeze({
    directory: 'rf-w031-water-runtime-renderer',
    files: 3,
    bytes: 68177,
    sha256: '7243e714dc1a0874229eee1431bd375e9db97660aa91a46df9a4bd8b2c3549e2',
  }),
  Object.freeze({
    directory: 'rf-w031-water-runtime-browser',
    files: 7,
    bytes: 4347854,
    sha256: '7d471c5019ba2bb04bf2361ae6a26eeecf2bbc8b2a96c9f4f4cee207db48fa2b',
  }),
  Object.freeze({
    directory: 'rf-w033-map-texture-authority',
    files: 7,
    bytes: 122175,
    sha256: '04ce25a96f19a5976127cb6473ce53072697de26e00f5c332f5a97d79758dbeb',
  }),
  Object.freeze({
    directory: 'rf-w033-map-texture-browser',
    files: 10,
    bytes: 4581913,
    sha256: 'dd81d2ec775f95473fbcd115487a651a6e2060ed31dd2bf000988149ad4439fe',
  }),
  Object.freeze({
    directory: 'rf-w036-scene-grounding-alignment',
    files: 9,
    bytes: 4585845,
    sha256: '2ab5ce07af1eef72584aac47d01fe69e79cf07b165a329090a96f7f5ac496f8f',
  }),
  Object.freeze({
    directory: 'reverse-e141-portal-gates-resource-binding-closure',
    files: 4,
    bytes: 576016,
    sha256: '253f345d29c70ebbe1c38e094eb3faba72a73b0989fcf2a99cdb73b1c1f53c8a',
  }),
  Object.freeze({
    directory: 'reverse-e143-map-loader-neighborhood-state-closure',
    files: 6,
    bytes: 713015,
    sha256: '8806a2c5a4a92ab39e8df133b885966be465d02c0bf99c4eb1d0b13336dd62e0',
  }),
  Object.freeze({
    directory: 'reverse-e144-active-interior-grounding-baseline',
    files: 6,
    bytes: 20100188,
    sha256: '8e65a1d735da4bc39070d0b6d3cd880c04ed04531f1c23b2fbc504e1290c655d',
    previousSha256:
      'b5d07d0a865fcd4f0a08333bcbde3bff3bc3ed7500f39df954804083198a5661',
    migration:
      'E144 was re-frozen after W038 product source changes; previousSha256 is historical provenance only and is not accepted as the current pin.',
  }),
  Object.freeze({
    directory: 'reverse-e145-portal-runtime-evidence-closure',
    files: 4,
    bytes: 992263,
    sha256: '405545ed2631cb97d3924b53b34bd2aa620621c5d97280dfd08f1aa04cf3a860',
  }),
]);

const PINNED_RENDERER_HASHES = Object.freeze([
  Object.freeze({
    evidence: 'RF-W031',
    bytes: 528641,
    lines: 16751,
    sha256: '6029c04b181c55b25c2ff55d873447cddeea39591bb60e6b510121dae5c9bc04',
  }),
  Object.freeze({
    evidence: 'RF-W033/E143/E144',
    bytes: 545852,
    lines: 17256,
    sha256: 'b6cefb2cfd705d31bafcef807493eb92fd489090722ad3140ca25f3061d8412d',
  }),
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function round(value, digits = 8) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function same(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function mismatch(code, detail = {}) {
  return { code, ...detail };
}

function assertSame(mismatches, code, actual, expected, detail = {}) {
  if (!same(actual, expected)) {
    mismatches.push(mismatch(code, { actual, expected, ...detail }));
  }
}

function assertTrue(mismatches, code, condition, detail = {}) {
  if (!condition) mismatches.push(mismatch(code, detail));
}

function dedupeMismatches(mismatches) {
  const seen = new Set();
  const result = [];
  for (const entry of mismatches) {
    const key = JSON.stringify(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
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

function isInsideIgnoredUiRegion(x, y) {
  return RF_W037_VERIFIER_IGNORED_UI_REGIONS.some((region) => (
    x >= region.x
    && x < region.x + region.width
    && y >= region.y
    && y < region.y + region.height
  ));
}

function recomputePngDiff(leftBuffer, rightBuffer, crop = null) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  assert.equal(left.width, right.width, 'PNG width mismatch');
  assert.equal(left.height, right.height, 'PNG height mismatch');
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
      if (
        pixelMaxDelta
        > RF_W037_VERIFIER_PIXEL_THRESHOLDS.strongChannelDelta
      ) {
        stronglyChangedPixels += 1;
      }
    }
  }
  return {
    width: left.width,
    height: left.height,
    comparedPixels,
    ignoredUiPixels,
    ignoredUiRegions: RF_W037_VERIFIER_IGNORED_UI_REGIONS.map((entry) => ({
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

function expectedMarkdown(report) {
  const lines = [
    '# RF-W037 水体材质状态、NiTriStrips 与 placement 边界浏览器验收',
    '',
    `- 工作项：\`${report.workItem}\`；Issue：\`${report.issue}\``,
    `- 状态：\`${report.status}\``,
    `- 生成的固定时间戳：\`${report.generatedAt}\``,
    `- 浏览器：\`${report.browser}\`；视口：\`${report.viewport.width}×${report.viewport.height}\`；DPR=\`${report.viewport.deviceScaleFactor}\``,
    '',
    '## 浏览器实测',
    '',
    '| Zone | 场景 | Shape / Tri / Vert | 纹理 | Draw | 材质 (opaque / alpha) | Depth write | Strips | A/B 变化像素（强） |',
    '| ---: | --- | --- | ---: | ---: | --- | ---: | ---: | ---: |',
    ...report.scenarios.map((entry) => {
      const assets = entry.waterOn?.waterAssets ?? entry.capture.waterAssets;
      const pixel = entry.pixelDiff
        ? `${entry.pixelDiff.changedPixels} (${entry.pixelDiff.stronglyChangedPixels})`
        : 'single';
      return `| ${entry.zoneId} | ${entry.id} | ${assets.drawnShapeCount}/${assets.triangles}/${assets.vertices} | ${assets.textureUploadedCount} | ${assets.drawCalls} | ${assets.materialStateCounts.opaque}/${assets.materialStateCounts.alphaBlended} | ${assets.depthStateCounts.writeEnabled} | ${assets.tristripsShapeCount} | ${pixel} |`;
    }),
    '',
    `- 断言：\`${report.summary.assertionsPassed}/${report.summary.assertionsTotal}\``,
    `- 场景 / 截图：\`${report.summary.scenarios}/${report.summary.screenshots}\``,
    `- 主运行诊断：console \`${report.summary.mainConsoleErrors}\` / page \`${report.summary.mainPageErrors}\` / request \`${report.summary.mainRequestFailures}\` / HTTP≥400 \`${report.summary.mainFailedResponses}\` / server \`${report.summary.serverErrors}\``,
    `- A/B 基线：\`${report.summary.baselineExpectedWater404}\` 个预期 manifest 404，其余诊断 \`${report.summary.baselineOtherDiagnostics}\``,
    `- 双截图稳定：\`${report.summary.stableDoubleCaptures}/${report.summary.screenshots}\` 次冻结帧非 HUD 像素零变化`,
    '',
    '## 场景摘要',
    '',
    ...report.scenarios.map((entry) => {
      const capture = entry.waterOn ?? entry.capture;
      const assets = capture.waterAssets;
      const boundary = assets.placementDiagnostics.blockedNifIds.length > 0
        ? `blocked=${assets.placementDiagnostics.blockedNifIds.join(',')}`
        : 'blocked=none';
      return `- Zone ${entry.zoneId} \`${entry.id}\`：status=\`${assets.status}\`，draw=\`${assets.drawCalls}\`，opaque=\`${assets.materialStateCounts.opaque}\`，alpha=\`${assets.materialStateCounts.alphaBlended}\`，strips=\`${assets.tristripsShapeCount}\`，${boundary}，geometryClipped=\`${assets.geometryClipped}\`。`;
    }),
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
    'node --check scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs',
    'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --write',
    'node scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function inspectDirectoryShape(directory, failureArtifactPath) {
  const mismatches = [];
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        mismatches: [mismatch('output-directory-missing', {
          path: directory,
        })],
        entries: [],
        buffers: new Map(),
      };
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      mismatches: [mismatch('output-directory-is-symlink-or-junction', {
        path: directory,
      })],
      entries: [],
      buffers: new Map(),
    };
  }
  if (!stat.isDirectory()) {
    return {
      mismatches: [mismatch('output-path-is-not-directory', {
        path: directory,
      })],
      entries: [],
      buffers: new Map(),
    };
  }
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort(compareText);
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    [...RF_W037_VERIFIER_ARTIFACT_NAMES].sort(compareText),
  );
  for (const name of entries) {
    const entryPath = path.join(directory, name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
    }
  }
  if (failureArtifactPath && fs.existsSync(failureArtifactPath)) {
    mismatches.push(mismatch('failure-artifact-present', {
      path: failureArtifactPath,
    }));
  }
  return { mismatches, entries, buffers: new Map() };
}

function expectedCaptureForScenario(scenario) {
  return scenario.mode === 'ab' ? scenario.waterOn : scenario.capture;
}

function validateCaptureShape(capture, scenario, expected, mismatches) {
  const captureName = scenario.mode === 'ab' ? 'waterOn' : 'capture';
  const assets = capture?.waterAssets;
  if (!assets) {
    mismatches.push(mismatch('report-capture-missing', {
      zoneId: scenario.zoneId,
      capture: captureName,
    }));
    return;
  }
  assertSame(mismatches, 'report-water-schema-mismatch', assets.schema, WATER_SCHEMA, {
    zoneId: scenario.zoneId,
  });
  assertSame(mismatches, 'report-water-world-mismatch', assets.worldId, scenario.zoneId, {
    zoneId: scenario.zoneId,
  });
  for (const key of [
    'status',
    'sceneCount',
    'decodedShapeCount',
    'skippedShapeCount',
    'gpuUploadedShapeCount',
    'textureUploadedCount',
    'materialInstanceCount',
    'drawCalls',
    'drawnShapeCount',
    'drawnNifCount',
    'triangles',
    'vertices',
    'deferredParticleShapeCount',
    'tristripsShapeCount',
  ]) {
    assertSame(
      mismatches,
      'report-water-stat-mismatch',
      assets[key],
      expected[key],
      { zoneId: scenario.zoneId, key },
    );
  }
  assertSame(
    mismatches,
    'report-material-counts-mismatch',
    assets.materialStateCounts,
    expected.materialStateCounts,
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-depth-counts-mismatch',
    assets.depthStateCounts,
    expected.depthStateCounts,
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-placement-counts-mismatch',
    {
      eligibleEntryCount: assets.placementDiagnostics?.eligibleEntryCount,
      blockedEntryCount: assets.placementDiagnostics?.blockedEntryCount,
      blockReasons: assets.placementDiagnostics?.blockReasons,
      geometryClipped: assets.placementDiagnostics?.geometryClipped,
      modernZoneGeometryClippingImplemented:
        assets.placementDiagnostics?.modernZoneGeometryClippingImplemented,
    },
    {
      eligibleEntryCount: expected.eligibleEntryCount,
      blockedEntryCount: expected.blockedEntryCount,
      blockReasons: [...expected.blockReasons],
      geometryClipped: false,
      modernZoneGeometryClippingImplemented: false,
    },
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-geometry-clipped-mismatch',
    assets.geometryClipped,
    false,
    { zoneId: scenario.zoneId },
  );
  if (expected.status === 'ready') {
    const records = (assets.records ?? []).map((record) => ({
      nifId: record.nifId,
      shapeCount: record.gpuShapeCount,
      skippedShapeCount: record.skippedShapeCount,
      opaqueShapeCount: record.opaqueShapeCount,
      alphaBlendedShapeCount: record.alphaBlendedShapeCount,
      depthWriteShapeCount: record.depthWriteShapeCount,
      tristripsShapeCount: record.tristripsShapeCount,
      deferredParticleShapeCount: record.deferredParticleShapeCount,
    }));
    assertSame(
      mismatches,
      'report-records-mismatch',
      records,
      [...(EXPECTED_RECORDS[scenario.zoneId] ?? [])],
      { zoneId: scenario.zoneId },
    );
    assertSame(
      mismatches,
      'report-four-gameplay-flags-mismatch',
      {
        realtimeWaterWired: assets.realtimeWaterWired,
        collisionWired: assets.collisionWired,
        swimmingWired: assets.swimmingWired,
        serverWaterEntities: assets.serverWaterEntities,
      },
      {
        realtimeWaterWired: false,
        collisionWired: false,
        swimmingWired: false,
        serverWaterEntities: false,
      },
      { zoneId: scenario.zoneId },
    );
    assertTrue(
      mismatches,
      'report-water-errors',
      same(assets.errors, []),
      { zoneId: scenario.zoneId, actual: assets.errors },
    );
    assertTrue(
      mismatches,
      'report-capture-common-residuals',
      EXPECTED_COMMON_RESIDUALS.every((value) => (
        assets.residuals?.includes(value)
      )),
      { zoneId: scenario.zoneId, actual: assets.residuals },
    );
    assertSame(
      mismatches,
      'report-boundary-tolerance-residual-mismatch',
      assets.residuals?.includes('modern-zone-clipping-deferred'),
      expected.boundaryToleranceNifIds.length > 0,
      { zoneId: scenario.zoneId },
    );
  } else {
    assertSame(
      mismatches,
      'report-blocked-records-mismatch',
      assets.records,
      [],
      { zoneId: scenario.zoneId },
    );
    assertSame(
      mismatches,
      'report-blocked-residuals-mismatch',
      [...(assets.residuals ?? [])].sort(compareText),
      [
        'placement-blocked-assets-deferred',
        'placement-requires-dynamic-verification',
      ].sort(compareText),
      { zoneId: scenario.zoneId },
    );
  }
  const camera = capture.camera;
  const expectedYaw = normalizeAngle(Math.atan2(
    -(scenario.waterTarget.x - scenario.observer.x),
    -(scenario.waterTarget.y - scenario.observer.y),
  ));
  assertTrue(
    mismatches,
    'report-camera-contract-mismatch',
    camera
      && Math.abs(normalizeAngle(camera.yaw - expectedYaw)) <= 0.0006
      && Math.abs(camera.pitch - scenario.camera.pitch) <= 0.0006
      && Math.abs(camera.distance - scenario.camera.distance) <= 0.02,
    { zoneId: scenario.zoneId, actual: camera, expectedYaw },
  );
  assertSame(
    mismatches,
    'report-frozen-frame-mismatch',
    capture.frameState,
    { mode: 'frozen', timestamp: FROZEN_TIMESTAMP },
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-canvas-rect-mismatch',
    capture.canvasRect,
    { x: 0, y: 0, width: 1440, height: 900 },
    { zoneId: scenario.zoneId },
  );
  assertTrue(
    mismatches,
    'report-main-diagnostics-not-clean',
    capture.diagnostics
      && same(capture.diagnostics.consoleErrors, [])
      && same(capture.diagnostics.pageErrors, [])
      && same(capture.diagnostics.requestFailures, [])
      && same(capture.diagnostics.failedResponses, []),
    { zoneId: scenario.zoneId },
  );
  if (scenario.zoneId === '410') {
    assertSame(
      mismatches,
      'report-zone410-requests-mismatch',
      capture.diagnostics?.waterRequests,
      [],
    );
  }
  if (scenario.zoneId === '299') {
    assertTrue(
      mismatches,
      'report-zone299-blocked-request',
      !(capture.diagnostics?.waterRequests ?? []).some((entry) => (
        /w20[23](?:\.|_)/u.test(entry.pathname)
      )),
    );
  }
  assertTrue(
    mismatches,
    'report-double-screenshot-stability-mismatch',
    capture.screenshot?.repeatScreenshot?.pixelDiff?.changedPixels === 0
      && /^[a-f0-9]{64}$/u.test(
        capture.screenshot?.repeatScreenshot?.sha256 ?? '',
      ),
    { zoneId: scenario.zoneId },
  );
}

function validateScenarioPair(scenario, mismatches) {
  const on = scenario.waterOn;
  const off = scenario.waterOff;
  if (!on || !off) {
    mismatches.push(mismatch('report-ab-capture-missing', {
      zoneId: scenario.zoneId,
    }));
    return;
  }
  for (const key of [
    'lobbyStage',
    'render',
    'environment',
    'camera',
    'frameState',
    'canvasRect',
  ]) {
    assertSame(
      mismatches,
      'report-ab-instability',
      on[key],
      off[key],
      { zoneId: scenario.zoneId, key },
    );
  }
  assertSame(
    mismatches,
    'report-water-off-status-mismatch',
    off.waterAssets?.status,
    'error',
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-water-off-errors-mismatch',
    off.waterAssets?.errors,
    [{ ...EXPECTED_BASELINE_ERROR }],
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-water-off-requests-mismatch',
    off.diagnostics?.waterRequests,
    [
      { method: 'GET', pathname: '/api/water-assets/manifest' },
      { method: 'GET', pathname: '/api/water-assets/manifest' },
    ],
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-water-off-failed-responses-mismatch',
    off.diagnostics?.failedResponses,
    [
      { method: 'GET', pathname: '/api/water-assets/manifest', status: 404 },
      { method: 'GET', pathname: '/api/water-assets/manifest', status: 404 },
    ],
    { zoneId: scenario.zoneId },
  );
  assertSame(
    mismatches,
    'report-water-off-console-errors-mismatch',
    off.diagnostics?.consoleErrors,
    [
      EXPECTED_BASELINE_CONSOLE_ERROR,
      EXPECTED_BASELINE_CONSOLE_ERROR,
    ],
    { zoneId: scenario.zoneId },
  );
}

function recomputeSummary(report) {
  const scenarios = report.scenarios ?? [];
  const mainCaptures = scenarios.flatMap((entry) => (
    entry.mode === 'ab' ? [entry.waterOn] : [entry.capture]
  ));
  const baselineCaptures = scenarios.flatMap((entry) => (
    entry.mode === 'ab' ? [entry.waterOff] : []
  ));
  const assertions = Object.values(report.assertions ?? {});
  return {
    assertionsPassed: assertions.filter(Boolean).length,
    assertionsTotal: assertions.length,
    scenarios: scenarios.length,
    captures: mainCaptures.length + baselineCaptures.length,
    screenshots: report.screenshots?.length ?? 0,
    stableDoubleCaptures: [...mainCaptures, ...baselineCaptures].filter(
      (capture) => (
        capture.screenshot?.repeatScreenshot?.pixelDiff?.changedPixels === 0
      ),
    ).length,
    mainConsoleErrors: mainCaptures.reduce(
      (sum, capture) => sum + (capture.diagnostics?.consoleErrors?.length ?? 0),
      0,
    ),
    mainPageErrors: mainCaptures.reduce(
      (sum, capture) => sum + (capture.diagnostics?.pageErrors?.length ?? 0),
      0,
    ),
    mainRequestFailures: mainCaptures.reduce(
      (sum, capture) => sum + (capture.diagnostics?.requestFailures?.length ?? 0),
      0,
    ),
    mainFailedResponses: mainCaptures.reduce(
      (sum, capture) => sum + (capture.diagnostics?.failedResponses?.length ?? 0),
      0,
    ),
    baselineExpectedWater404: baselineCaptures.reduce(
      (sum, capture) => sum + (capture.diagnostics?.failedResponses?.length ?? 0),
      0,
    ),
    baselineOtherDiagnostics: baselineCaptures.reduce(
      (sum, capture) => (
        sum
        + (capture.diagnostics?.consoleErrors ?? []).filter(
          (message) => message !== EXPECTED_BASELINE_CONSOLE_ERROR,
        ).length
        + (capture.diagnostics?.pageErrors?.length ?? 0)
        + (capture.diagnostics?.requestFailures?.length ?? 0)
        + (capture.diagnostics?.failedResponses ?? []).filter((failed) => !(
          failed.method === 'GET'
          && failed.pathname === '/api/water-assets/manifest'
          && failed.status === 404
        )).length
      ),
      0,
    ),
    serverErrors: report.serverErrors?.length ?? 0,
  };
}

function readArtifactDirectory(directory, options = {}) {
  const resolved = path.resolve(directory);
  const failureArtifactPath = options.failureArtifactPath
    ?? path.join(path.dirname(resolved), 'rf-w037-browser-failure.json');
  const shape = inspectDirectoryShape(resolved, failureArtifactPath);
  const mismatches = [...shape.mismatches];
  if (mismatches.some((entry) => (
    entry.code === 'output-directory-missing'
    || entry.code === 'output-directory-is-symlink-or-junction'
    || entry.code === 'output-path-is-not-directory'
  ))) {
    return {
      mismatches,
      entries: shape.entries,
      buffers: new Map(),
    };
  }
  const buffers = new Map();
  for (const name of RF_W037_VERIFIER_ARTIFACT_NAMES) {
    const filePath = path.join(resolved, name);
    let stat;
    try {
      stat = fs.lstatSync(filePath);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
      mismatches.push(mismatch('file-missing', { path: name }));
      continue;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      mismatches.push(mismatch('file-non-regular', { path: name }));
      continue;
    }
    buffers.set(name, fs.readFileSync(filePath));
  }

  let manifest = null;
  let report = null;
  if (buffers.has(MANIFEST_JSON)) {
    try {
      manifest = JSON.parse(buffers.get(MANIFEST_JSON).toString('utf8'));
    } catch {
      mismatches.push(mismatch('manifest-invalid-json'));
    }
  }
  if (buffers.has(REPORT_JSON)) {
    try {
      report = JSON.parse(buffers.get(REPORT_JSON).toString('utf8'));
    } catch {
      mismatches.push(mismatch('report-invalid-json'));
    }
  }

  assertSame(
    mismatches,
    'rf-w037-verifier-artifact-names-mismatch',
    [...RF_W037_VERIFIER_ARTIFACT_NAMES].sort(compareText),
    [
      'manifest.json',
      'report.json',
      'report.md',
      'zone299-placement-request-boundary.png',
      'zone410-blocked-placement.png',
      'zone499-opaque-water-off.png',
      'zone499-opaque-water-on.png',
      'zone599-tristrips-water-off.png',
      'zone599-tristrips-water-on.png',
    ],
  );

  if (manifest) {
    assertSame(mismatches, 'manifest-schema-mismatch', manifest.schema, MANIFEST_SCHEMA);
    assertSame(mismatches, 'manifest-generated-at-mismatch', manifest.generatedAt, EXPECTED_GENERATED_AT);
    assertSame(mismatches, 'manifest-work-item-mismatch', manifest.workItem, 'RF-W037');
    assertSame(mismatches, 'manifest-issue-mismatch', manifest.issue, '#116');
    assertSame(mismatches, 'manifest-status-mismatch', manifest.status, 'passed');
    assertSame(
      mismatches,
      'manifest-exact-set-mismatch',
      manifest.exactFileSet,
      [...RF_W037_VERIFIER_ARTIFACT_NAMES].sort(compareText),
    );
    assertSame(mismatches, 'manifest-self-exclusion-invalid', manifest.selfExcluded, MANIFEST_JSON);
    assertSame(mismatches, 'manifest-self-hash-included', manifest.outputsExcludeManifestHash, true);
    const expectedList = RF_W037_VERIFIER_ARTIFACT_NAMES
      .filter((name) => name !== MANIFEST_JSON);
    assertSame(
      mismatches,
      'manifest-files-order-mismatch',
      (manifest.files ?? []).map((entry) => entry.path),
      expectedList,
    );
    for (const record of manifest.files ?? []) {
      const buffer = buffers.get(record.path);
      if (!buffer) {
        mismatches.push(mismatch('manifest-file-missing', { path: record.path }));
        continue;
      }
      assertSame(mismatches, 'file-bytes-mismatch', buffer.length, record.bytes, {
        path: record.path,
      });
      const actualLines = record.path.endsWith('.png')
        ? null
        : lineCount(buffer.toString('utf8'));
      assertSame(mismatches, 'file-lines-mismatch', actualLines, record.lines, {
        path: record.path,
      });
      assertSame(mismatches, 'file-sha256-mismatch', sha256(buffer), record.sha256, {
        path: record.path,
      });
    }
  }

  if (report) {
    assertSame(mismatches, 'report-schema-mismatch', report.schema, BROWSER_SCHEMA);
    assertSame(mismatches, 'report-generated-at-mismatch', report.generatedAt, EXPECTED_GENERATED_AT);
    assertSame(mismatches, 'report-work-item-mismatch', report.workItem, 'RF-W037');
    assertSame(mismatches, 'report-issue-mismatch', report.issue, '#116');
    assertSame(mismatches, 'report-status-mismatch', report.status, 'passed');
    assertSame(mismatches, 'report-browser-mismatch', report.browser, CHROME_PATH);
    assertSame(mismatches, 'report-viewport-mismatch', report.viewport, EXPECTED_VIEWPORT);
    assertSame(mismatches, 'report-fixed-raf-mismatch', report.fixedRafTimestamp, FIXED_RAF_TIMESTAMP);
    assertSame(mismatches, 'report-frozen-frame-count-mismatch', report.frozenFrameCount, FROZEN_FRAME_COUNT);
    assertSame(mismatches, 'report-server-errors-mismatch', report.serverErrors, []);
    assertSame(
      mismatches,
      'report-assertion-order-mismatch',
      Object.keys(report.assertions ?? {}),
      [...EXPECTED_ASSERTION_NAMES],
    );
    assertTrue(
      mismatches,
      'report-assertions-not-all-passed',
      EXPECTED_ASSERTION_NAMES.every((key) => report.assertions?.[key] === true),
    );
    assertSame(
      mismatches,
      'report-scenario-order-mismatch',
      (report.scenarios ?? []).map((entry) => entry.id),
      EXPECTED_SCENARIOS.map((entry) => entry.id),
    );
    for (let index = 0; index < EXPECTED_SCENARIOS.length; index += 1) {
      const expected = EXPECTED_SCENARIOS[index];
      const scenario = report.scenarios?.[index];
      if (!scenario) continue;
      assertSame(mismatches, 'report-scenario-mode-mismatch', scenario.mode, expected.mode, {
        zoneId: expected.zoneId,
      });
      assertSame(mismatches, 'report-scenario-zone-mismatch', scenario.zoneId, expected.zoneId);
      assertSame(mismatches, 'report-scenario-name-mismatch', scenario.name, expected.name, {
        zoneId: expected.zoneId,
      });
      assertSame(
        mismatches,
        'report-scenario-observer-mismatch',
        scenario.observer,
        { ...expected.observer },
        { zoneId: expected.zoneId },
      );
      assertSame(
        mismatches,
        'report-scenario-target-mismatch',
        scenario.waterTarget,
        { ...expected.waterTarget },
        { zoneId: expected.zoneId },
      );
      const capture = expectedCaptureForScenario(scenario);
      validateCaptureShape(
        capture,
        { ...scenario, camera: expected.camera },
        EXPECTED_ZONE_STATS[expected.zoneId],
        mismatches,
      );
      if (scenario.mode === 'ab') validateScenarioPair(scenario, mismatches);
    }
    assertSame(
      mismatches,
      'report-summary-mismatch',
      report.summary,
      recomputeSummary(report),
    );

    const screenshots = report.screenshots ?? [];
    const expectedPngs = RF_W037_VERIFIER_ARTIFACT_NAMES
      .filter((name) => name.endsWith('.png'));
    assertSame(
      mismatches,
      'report-screenshot-order-mismatch',
      screenshots.map((entry) => entry.path),
      expectedPngs,
    );
    for (const entry of screenshots) {
      const buffer = buffers.get(entry.path);
      if (!buffer) {
        mismatches.push(mismatch('screenshot-missing', { path: entry.path }));
        continue;
      }
      const dimensions = pngDimensions(buffer);
      assertTrue(mismatches, 'screenshot-invalid-png', Boolean(dimensions), {
        path: entry.path,
      });
      assertSame(
        mismatches,
        'screenshot-dimensions-mismatch',
        dimensions,
        { width: EXPECTED_VIEWPORT.width, height: EXPECTED_VIEWPORT.height },
        { path: entry.path },
      );
      assertTrue(
        mismatches,
        'screenshot-too-small',
        buffer.length >= MINIMUM_SCREENSHOT_BYTES,
        { path: entry.path, bytes: buffer.length },
      );
      assertSame(mismatches, 'screenshot-bytes-mismatch', entry.bytes, buffer.length, {
        path: entry.path,
      });
      assertSame(mismatches, 'screenshot-sha256-mismatch', entry.sha256, sha256(buffer), {
        path: entry.path,
      });
      assertTrue(
        mismatches,
        'screenshot-repeat-stability-mismatch',
        entry.repeatScreenshot?.pixelDiff?.changedPixels === 0
          && /^[a-f0-9]{64}$/u.test(
            entry.repeatScreenshot?.sha256 ?? '',
          ),
        { path: entry.path },
      );
    }

    for (const scenario of report.scenarios ?? []) {
      if (scenario.mode !== 'ab') continue;
      const left = buffers.get(scenario.waterOn?.screenshot?.path);
      const right = buffers.get(scenario.waterOff?.screenshot?.path);
      if (!left || !right) continue;
      try {
        const expectedDiff = recomputePngDiff(
          left,
          right,
          scenario.waterOn.canvasRect,
        );
        assertSame(
          mismatches,
          'report-pixel-diff-mismatch',
          scenario.pixelDiff,
          expectedDiff,
          { zoneId: scenario.zoneId },
        );
        assertTrue(
          mismatches,
          'report-pixel-diff-below-threshold',
          expectedDiff.changedPixels
            >= RF_W037_VERIFIER_PIXEL_THRESHOLDS.minimumChangedPixels
            && expectedDiff.stronglyChangedPixels
            >= RF_W037_VERIFIER_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
            && expectedDiff.meanAbsoluteChannelDelta
            >= RF_W037_VERIFIER_PIXEL_THRESHOLDS
              .minimumMeanAbsoluteChannelDelta,
          { zoneId: scenario.zoneId },
        );
      } catch (error) {
        mismatches.push(mismatch('report-pixel-decode-error', {
          zoneId: scenario.zoneId,
          message: error?.message ?? String(error),
        }));
      }
    }

    const markdown = buffers.get(REPORT_MARKDOWN)?.toString('utf8');
    if (markdown !== undefined) {
      assertTrue(
        mismatches,
        'report-markdown-mismatch',
        markdown === expectedMarkdown(report),
      );
      assertTrue(
        mismatches,
        'report-markdown-lf-only',
        !markdown.includes('\r'),
      );
    }
    if (manifest && report) {
      assertSame(
        mismatches,
        'manifest-summary-mismatch',
        manifest.summary,
        report.summary,
      );
    }
  }

  return {
    directory: resolved,
    buffers,
    manifest,
    report,
    mismatches: dedupeMismatches(mismatches),
  };
}

function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

function readU16(buffer, offset) {
  assert.ok(offset + 2 <= buffer.length, 'u16 out of range');
  return buffer.readUInt16LE(offset);
}

function readU32(buffer, offset) {
  assert.ok(offset + 4 <= buffer.length, 'u32 out of range');
  return buffer.readUInt32LE(offset);
}

function scanNifBlocks(buffer) {
  const firstNewline = buffer.indexOf(0x0a);
  assert.ok(firstNewline > 0 && firstNewline <= 80, 'invalid NIF header newline');
  assert.equal(
    buffer.subarray(0, firstNewline).toString('ascii'),
    'NetImmerse File Format, Version 4.2.1.0',
  );
  assert.deepEqual(
    [...buffer.subarray(firstNewline + 1, firstNewline + 5)],
    [0x00, 0x01, 0x02, 0x04],
  );
  const countOffset = firstNewline + 5;
  const declaredCount = readU32(buffer, countOffset);
  const dataOffset = countOffset + 4;
  const hits = [];
  const seen = new Set();
  let searchFrom = dataOffset;
  while (searchFrom < buffer.length - 1) {
    const niIndex = buffer.indexOf(0x4e, searchFrom);
    if (niIndex < 0 || niIndex + 1 >= buffer.length) break;
    searchFrom = niIndex + 2;
    if (buffer[niIndex + 1] !== 0x69) continue;
    const blockOffset = niIndex - 4;
    if (blockOffset < dataOffset || seen.has(blockOffset)) continue;
    const typeLength = readU32(buffer, blockOffset);
    if (
      typeLength < 3
      || typeLength > 64
      || blockOffset + 4 + typeLength > buffer.length
    ) {
      continue;
    }
    const type = buffer
      .subarray(niIndex, niIndex + typeLength)
      .toString('ascii');
    if (!/^Ni[A-Za-z0-9_]+$/u.test(type)) continue;
    seen.add(blockOffset);
    hits.push({ offset: blockOffset, type, typeLength });
  }
  assert.equal(hits.length, declaredCount, 'NIF block table count mismatch');
  assert.equal(hits[0]?.offset, dataOffset, 'NIF block table start mismatch');
  return hits.map((hit, index) => ({
    index,
    type: hit.type,
    offset: hit.offset,
    endOffset: hits[index + 1]?.offset ?? buffer.length,
    bodyOffset: hit.offset + 4 + hit.typeLength,
  }));
}

function createBlockReader(buffer, block) {
  let offset = block.bodyOffset;
  const ensure = (length, label) => {
    assert.ok(
      Number.isInteger(length)
        && length >= 0
        && offset + length <= block.endOffset,
      `${block.type} truncated at ${label}`,
    );
  };
  return {
    get offset() {
      return offset;
    },
    u8(label) {
      ensure(1, label);
      return buffer.readUInt8(offset++);
    },
    bool(label) {
      const value = this.u8(label);
      assert.ok(value === 0 || value === 1, `${label} is not boolean`);
      return value === 1;
    },
    u16(label) {
      ensure(2, label);
      const value = buffer.readUInt16LE(offset);
      offset += 2;
      return value;
    },
    u32(label) {
      ensure(4, label);
      const value = buffer.readUInt32LE(offset);
      offset += 4;
      return value;
    },
    i32(label) {
      ensure(4, label);
      const value = buffer.readInt32LE(offset);
      offset += 4;
      return value;
    },
    skip(length, label) {
      ensure(length, label);
      offset += length;
    },
    floats(count, label) {
      ensure(count * 4, label);
      const values = new Float32Array(count);
      for (let index = 0; index < count; index += 1) {
        values[index] = buffer.readFloatLE(offset);
        offset += 4;
      }
      return values;
    },
  };
}

function readRawZBuffer(buffer, block) {
  assert.equal(block.type, 'NiZBufferProperty');
  const reader = createBlockReader(buffer, block);
  const nameLength = reader.u32('name.length');
  reader.skip(nameLength, 'name');
  reader.i32('extraDataRef');
  reader.i32('controllerRef');
  const flags = reader.u16('flags');
  const functionCode = reader.u32('function');
  return {
    flags,
    test: (flags & 1) !== 0,
    write: (flags & 2) !== 0,
    functionCode,
  };
}

function readRawGeometry(buffer, block, sceneShape) {
  assert.equal(block.type, sceneShape.geometryType);
  const reader = createBlockReader(buffer, block);
  const vertexCount = reader.u16('vertexCount');
  assert.equal(vertexCount, sceneShape.sourceVertexCount);
  assert.equal(reader.bool('hasVertices'), true);
  const positions = reader.floats(vertexCount * 3, 'vertices');
  assert.ok(positions.every(Number.isFinite));
  assert.equal(reader.bool('hasNormals'), true);
  const normals = reader.floats(vertexCount * 3, 'normals');
  assert.ok(normals.every(Number.isFinite));
  reader.floats(4, 'boundingSphere');
  if (reader.bool('hasVertexColors')) {
    reader.floats(vertexCount * 4, 'vertexColors');
  }
  const dataFlags = reader.u16('dataFlags');
  const uvSetCount = dataFlags & 0x003f;
  assert.equal(uvSetCount, sceneShape.uvSetCount);
  for (let set = 0; set < uvSetCount; set += 1) {
    const uvs = reader.floats(vertexCount * 2, `uvSets[${set}]`);
    assert.ok(uvs.every(Number.isFinite));
  }
  if (sceneShape.geometryType === 'NiTriShapeData') {
    const triangleCount = reader.u16('triangleCount');
    const trianglePointCount = reader.u32('trianglePointCount');
    assert.equal(trianglePointCount, triangleCount * 3);
    assert.equal(triangleCount, sceneShape.sourceTriangleCount);
    const indices = new Uint16Array(trianglePointCount);
    for (let index = 0; index < trianglePointCount; index += 1) {
      const value = reader.u16(`triangles[${index}]`);
      assert.ok(value < vertexCount);
      indices[index] = value;
    }
    return { vertexCount, triangleCount, indices };
  }
  assert.equal(sceneShape.geometryType, 'NiTriStripsData');
  const triangleCount = reader.u16('triangleCount');
  const stripCount = reader.u16('stripCount');
  assert.equal(stripCount, sceneShape.stripCount);
  const stripLengths = [];
  let stripPointCount = 0;
  let expandedTriangleCount = 0;
  for (let strip = 0; strip < stripCount; strip += 1) {
    const length = reader.u16(`stripLengths[${strip}]`);
    stripLengths.push(length);
    stripPointCount += length;
    expandedTriangleCount += Math.max(0, length - 2);
  }
  assert.equal(stripPointCount, sceneShape.stripPointCount);
  assert.equal(triangleCount, sceneShape.sourceTriangleCount);
  assert.equal(expandedTriangleCount, triangleCount);
  const stripIndices = new Uint16Array(stripPointCount);
  for (let index = 0; index < stripPointCount; index += 1) {
    const value = reader.u16(`stripIndices[${index}]`);
    assert.ok(value < vertexCount);
    stripIndices[index] = value;
  }
  const indices = new Uint16Array(triangleCount * 3);
  let outputOffset = 0;
  let stripOffset = 0;
  for (const length of stripLengths) {
    for (let index = 0; index + 2 < length; index += 1) {
      const a = stripIndices[stripOffset + index];
      const b = stripIndices[stripOffset + index + 1];
      const c = stripIndices[stripOffset + index + 2];
      if ((index & 1) === 0) {
        indices[outputOffset] = a;
        indices[outputOffset + 1] = b;
        indices[outputOffset + 2] = c;
      } else {
        indices[outputOffset] = a;
        indices[outputOffset + 1] = c;
        indices[outputOffset + 2] = b;
      }
      outputOffset += 3;
    }
    stripOffset += length;
  }
  return {
    vertexCount,
    triangleCount,
    indices,
    stripCount,
    stripPointCount,
    stripLengths,
  };
}

function recomputeRawWaterCensus() {
  const files = fs.readdirSync(path.join(waterRoot, 'scenes'))
    .filter((name) => /^w\d{3}\.json$/u.test(name))
    .sort(compareText);
  const sceneData = new Map();
  const zBufferBlocks = {
    total: 0,
    flags1: 0,
    flags3: 0,
    function3: 0,
    unsupported: [],
  };
  const census = {
    scenes: 0,
    sourceShapes: 0,
    renderedShapes: 0,
    skippedParticles: 0,
    opaqueShapes: 0,
    alphaBlendedShapes: 0,
    rawDepthWriteShapes: 0,
    rawDepthReadOnlyShapes: 0,
    depthWriteShapes: 0,
    strips: 0,
  };
  const opaqueKeys = [];
  for (const fileName of files) {
    const scene = JSON.parse(
      fs.readFileSync(path.join(waterRoot, 'scenes', fileName), 'utf8'),
    );
    const buffer = fs.readFileSync(
      path.join(waterRoot, 'source', 'nif', `${scene.id}.nif`),
    );
    const blocks = scanNifBlocks(buffer);
    assert.equal(blocks.length, scene.summary.blockCount);
    for (const block of blocks) {
      if (block.type !== 'NiZBufferProperty') continue;
      const raw = readRawZBuffer(buffer, block);
      zBufferBlocks.total += 1;
      if (raw.flags === 1) zBufferBlocks.flags1 += 1;
      if (raw.flags === 3) zBufferBlocks.flags3 += 1;
      if (raw.functionCode === 3) zBufferBlocks.function3 += 1;
      if (
        ![1, 3].includes(raw.flags)
        || raw.functionCode !== 3
      ) {
        zBufferBlocks.unsupported.push({
          nifId: scene.id,
          blockIndex: block.index,
          flags: raw.flags,
          functionCode: raw.functionCode,
        });
      }
    }
    const renderedShapes = [];
    const skippedShapes = [];
    const rawShapes = [];
    for (const shape of scene.shapes) {
      census.sourceShapes += 1;
      if (
        shape.primitiveKind !== 'mesh'
        || !['NiTriShapeData', 'NiTriStripsData'].includes(shape.geometryType)
      ) {
        assert.equal(shape.geometryType, 'NiRotatingParticlesData');
        census.skippedParticles += 1;
        skippedShapes.push(shape);
        continue;
      }
      const geometryBlock = blocks[Number(shape.geometryBlockIndex)];
      assert.ok(geometryBlock);
      const geometry = readRawGeometry(buffer, geometryBlock, shape);
      const zBufferBlock = blocks[Number(shape.zBuffer?.blockIndex)];
      assert.ok(zBufferBlock);
      const zBuffer = readRawZBuffer(buffer, zBufferBlock);
      assert.equal(zBuffer.flags, Number(shape.zBuffer.flags));
      assert.equal(zBuffer.test, true);
      assert.equal(zBuffer.functionCode, 3);
      assert.equal(shape.material.alpha >= 0 && shape.material.alpha <= 1, true);
      const isTransparent = Boolean(shape.alpha);
      if (isTransparent) {
        assert.equal(shape.alpha.blend, true);
        assert.equal(
          shape.alpha.sourceBlendName ?? shape.alpha.blendSourceName,
          'SRC_ALPHA',
        );
        assert.equal(
          shape.alpha.destinationBlendName
            ?? shape.alpha.blendDestinationName,
          'ONE_MINUS_SRC_ALPHA',
        );
        assert.equal(shape.alpha.test, false);
        census.alphaBlendedShapes += 1;
      } else {
        assert.equal(shape.material.alpha, 1);
        assert.equal(zBuffer.write, true);
        census.opaqueShapes += 1;
        opaqueKeys.push(`${scene.id}#${shape.blockIndex}`);
      }
      if (zBuffer.write) census.rawDepthWriteShapes += 1;
      else census.rawDepthReadOnlyShapes += 1;
      if (!isTransparent) census.depthWriteShapes += 1;
      if (shape.geometryType === 'NiTriStripsData') census.strips += 1;
      const shapeRecord = {
        nifId: scene.id,
        blockIndex: shape.blockIndex,
        geometryType: shape.geometryType,
        geometry,
        zBuffer,
        materialKind: isTransparent ? 'alpha-blended' : 'opaque',
        depthWrite: !isTransparent,
        rawDepthWrite: zBuffer.write,
      };
      renderedShapes.push(shapeRecord);
      rawShapes.push(shapeRecord);
    }
    census.scenes += 1;
    census.renderedShapes += renderedShapes.length;
    const modernCandidates = new Map(
      (scene.placement?.modernZoneCandidates ?? []).map((candidate) => [
        Number(candidate.modernZoneId),
        candidate,
      ]),
    );
    sceneData.set(scene.id, {
      scene,
      buffer,
      blocks,
      renderedShapes,
      skippedShapes,
      modernCandidates,
    });
  }
  return { sceneData, zBufferBlocks, census, opaqueKeys };
}

function recomputeZonePlans(rawCensus) {
  const zoneIds = ['199', '299', '399', '410', '499', '599'];
  const plans = new Map();
  for (const zoneId of zoneIds) {
    const world = publicWorld(WORLDS.get(zoneId));
    const entries = world.waterScene.scenes.map((entry) => {
      const data = rawCensus.sceneData.get(entry.nifId);
      assert.ok(data, `missing raw scene ${entry.nifId}`);
      const candidate = data.modernCandidates.get(Number(zoneId));
      assert.ok(candidate, `missing modern candidate ${entry.nifId}->${zoneId}`);
      const blockedReason = candidate.requiresDynamicVerification
        ? 'placement-requires-dynamic-verification'
        : candidate.status === 'partial-outside-modern-zone'
          ? 'placement-partial-outside-modern-zone'
          : candidate.status === 'outside-modern-zone'
            ? 'placement-outside-modern-zone'
            : null;
      const eligible = blockedReason === null;
      return {
        nifId: entry.nifId,
        data,
        candidate,
        eligible,
        blockReason: blockedReason,
      };
    });
    const eligibleEntries = entries.filter((entry) => entry.eligible);
    const blockedEntries = entries.filter((entry) => !entry.eligible);
    const stats = {
      status: eligibleEntries.length === 0 ? 'blocked-placement' : 'ready',
      sceneCount: eligibleEntries.length,
      decodedShapeCount: 0,
      skippedShapeCount: 0,
      gpuUploadedShapeCount: 0,
      textureUploadedCount: 0,
      materialInstanceCount: 0,
      drawCalls: 0,
      drawnShapeCount: 0,
      drawnNifCount: eligibleEntries.length,
      triangles: 0,
      vertices: 0,
      materialStateCounts: { opaque: 0, alphaBlended: 0 },
      depthStateCounts: {
        tested: 0,
        writeEnabled: 0,
        writeDisabled: 0,
        rawWriteRequested: 0,
      },
      deferredParticleShapeCount: 0,
      tristripsShapeCount: 0,
      eligibleEntryCount: eligibleEntries.length,
      blockedEntryCount: blockedEntries.length,
      blockReasons: [
        ...new Set(blockedEntries.map((entry) => entry.blockReason)),
      ],
      boundaryToleranceNifIds: eligibleEntries
        .filter((entry) => entry.candidate.boundaryToleranceApplied)
        .map((entry) => entry.nifId),
    };
    const textureFiles = new Set();
    const records = [];
    let nextActorId = 1;
    for (const entry of eligibleEntries) {
      const rendered = entry.data.renderedShapes;
      const skipped = entry.data.skippedShapes;
      const opaque = rendered.filter(
        (shape) => shape.materialKind === 'opaque',
      ).length;
      const alpha = rendered.length - opaque;
      const depthWrite = rendered.filter((shape) => shape.depthWrite).length;
      const rawWrite = rendered.filter((shape) => shape.rawDepthWrite).length;
      const strips = rendered.filter(
        (shape) => shape.geometryType === 'NiTriStripsData',
      ).length;
      const vertices = rendered.reduce(
        (sum, shape) => sum + shape.geometry.vertexCount,
        0,
      );
      const triangles = rendered.reduce(
        (sum, shape) => sum + shape.geometry.triangleCount,
        0,
      );
      for (const shape of entry.data.scene.shapes) {
        if (
          shape.primitiveKind !== 'mesh'
          || !['NiTriShapeData', 'NiTriStripsData'].includes(shape.geometryType)
        ) {
          continue;
        }
        const baseSlot = shape.texturing?.slots?.find(
          (slot) => slot?.slot === 'base',
        );
        assert.ok(baseSlot?.pngFileName);
        textureFiles.add(baseSlot.pngFileName);
      }
      stats.decodedShapeCount += rendered.length;
      stats.skippedShapeCount += skipped.length;
      stats.gpuUploadedShapeCount += rendered.length;
      stats.materialInstanceCount += rendered.length;
      stats.drawCalls += rendered.length;
      stats.drawnShapeCount += rendered.length;
      stats.triangles += triangles;
      stats.vertices += vertices;
      stats.materialStateCounts.opaque += opaque;
      stats.materialStateCounts.alphaBlended += alpha;
      stats.depthStateCounts.tested += rendered.length;
      stats.depthStateCounts.writeEnabled += depthWrite;
      stats.depthStateCounts.writeDisabled += rendered.length - depthWrite;
      stats.depthStateCounts.rawWriteRequested += rawWrite;
      stats.deferredParticleShapeCount += skipped.length;
      stats.tristripsShapeCount += strips;
      records.push({
        nifId: entry.nifId,
        shapeCount: rendered.length,
        skippedShapeCount: skipped.length,
        opaqueShapeCount: opaque,
        alphaBlendedShapeCount: alpha,
        depthWriteShapeCount: depthWrite,
        tristripsShapeCount: strips,
        deferredParticleShapeCount: skipped.length,
      });
      nextActorId += 1;
    }
    stats.textureUploadedCount = eligibleEntries.length > 0
      ? textureFiles.size
      : 0;
    plans.set(zoneId, {
      world,
      entries,
      eligibleEntries,
      blockedEntries,
      stats,
      records,
    });
  }
  return plans;
}

async function recomputeLoopbackLoader(rawCensus, plans) {
  const results = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    logger: { error() {}, warn() {}, info() {}, log() {} },
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    for (const zoneId of ['199', '299', '399', '410', '499', '599']) {
      const plan = plans.get(zoneId);
      const requested = [];
      const loaded = await loadWaterRuntimeZoneAssets({
        world: plan.world,
        fetchImpl: (url, options) => {
          requested.push(String(url));
          return fetch(`${baseUrl}${url}`, options);
        },
      });
      assert.equal(loaded.status, plan.stats.status, `zone ${zoneId} loader status`);
      if (zoneId === '410') {
        assert.equal(requested.length, 0, 'zone 410 must not fetch');
      } else {
        assert.equal(loaded.manifestFetched, true);
        assert.equal(loaded.zoneFetched, true);
        for (const blocked of plan.blockedEntries) {
          assert.equal(
            requested.some((url) => url.includes(`/${blocked.nifId}.`)),
            false,
            `blocked ${blocked.nifId} fetched in zone ${zoneId}`,
          );
        }
        for (const entry of loaded.entries) {
          const rawEntry = plan.entries.find((item) => item.nifId === entry.nifId);
          assert.ok(rawEntry);
          assert.equal(entry.status, 'ready');
          assert.equal(
            entry.renderData.stats.renderedShapeCount,
            rawEntry.data.renderedShapes.length,
          );
          assert.equal(
            entry.renderData.stats.skippedShapeCount,
            rawEntry.data.skippedShapes.length,
          );
          assert.equal(
            entry.renderData.shapes.length,
            rawEntry.data.renderedShapes.length,
          );
          for (let index = 0; index < entry.renderData.shapes.length; index += 1) {
            const live = entry.renderData.shapes[index];
            const raw = rawEntry.data.renderedShapes[index];
            assert.equal(live.blockIndex, raw.blockIndex);
            assert.equal(live.geometryType, raw.geometryType);
            assert.equal(live.vertexCount, raw.geometry.vertexCount);
            assert.equal(live.triangleCount, raw.geometry.triangleCount);
            assert.deepEqual(
              Array.from(live.indices),
              Array.from(raw.geometry.indices),
              `strip/triangle expansion mismatch ${zoneId}/${entry.nifId}#${raw.blockIndex}`,
            );
            assert.equal(live.zBuffer.flags, raw.zBuffer.flags);
            assert.equal(live.zBuffer.functionCode, 3);
            assert.equal(live.zBuffer.functionName, 'LEQUAL');
            assert.equal(live.zBuffer.test, true);
            assert.equal(live.zBuffer.write, raw.zBuffer.write);
            assert.equal(live.materialState.kind, raw.materialKind);
            assert.equal(live.materialState.depthWrite, raw.depthWrite);
            assert.equal(live.materialState.rawDepthWrite, raw.rawDepthWrite);
            assert.equal(
              live.materialState.depthWritePolicy,
              raw.materialKind === 'opaque'
                ? 'opaque-raw-zbuffer'
                : 'w031-transparent-compat',
            );
          }
          const liveRecords = entry.renderData.stats;
          const opaque = rawEntry.data.renderedShapes.filter(
            (shape) => shape.materialKind === 'opaque',
          ).length;
          assert.equal(liveRecords.opaqueShapeCount, opaque);
          assert.equal(
            liveRecords.alphaBlendedShapeCount,
            rawEntry.data.renderedShapes.length - opaque,
          );
          assert.equal(
            liveRecords.rawDepthWriteShapeCount,
            rawEntry.data.renderedShapes.filter(
              (shape) => shape.rawDepthWrite,
            ).length,
          );
        }
      }
      results.push({
        zoneId,
        status: loaded.status,
        requestedCount: requested.length,
        stats: loaded.stats,
        residuals: loaded.residuals,
      });
    }
  } finally {
    await app.close().catch(() => {});
  }
  return results;
}

function treeHash(directory) {
  const names = fs.readdirSync(directory)
    .filter((name) => fs.lstatSync(path.join(directory, name)).isFile())
    .sort(compareText);
  let bytes = 0;
  const records = [];
  for (const name of names) {
    const buffer = fs.readFileSync(path.join(directory, name));
    bytes += buffer.length;
    records.push(`${name}\0${buffer.length}\0${sha256(buffer)}\n`);
  }
  return {
    files: names.length,
    bytes,
    sha256: sha256(Buffer.from(records.join(''), 'utf8')),
  };
}

export function verifyRfW037RepositoryEvidence() {
  const mismatches = [];
  let rawCensus;
  let plans;
  try {
    rawCensus = recomputeRawWaterCensus();
    plans = recomputeZonePlans(rawCensus);
  } catch (error) {
    return {
      mismatches: [mismatch('raw-recomputation-error', {
        message: error?.message ?? String(error),
      })],
      details: null,
    };
  }
  assertSame(
    mismatches,
    'raw-census-mismatch',
    rawCensus.census,
    {
      scenes: 27,
      sourceShapes: 229,
      renderedShapes: 219,
      skippedParticles: 10,
      opaqueShapes: 6,
      alphaBlendedShapes: 213,
      rawDepthWriteShapes: 203,
      rawDepthReadOnlyShapes: 16,
      depthWriteShapes: 6,
      strips: 6,
    },
  );
  assertSame(
    mismatches,
    'raw-zbuffer-block-census-mismatch',
    rawCensus.zBufferBlocks,
    {
      total: 31,
      flags1: 4,
      flags3: 27,
      function3: 31,
      unsupported: [],
    },
  );
  assertSame(
    mismatches,
    'opaque-shape-keys-mismatch',
    rawCensus.opaqueKeys,
    [...EXPECTED_OPAQUE_KEYS],
  );

  for (const zoneId of Object.keys(EXPECTED_ZONE_STATS)) {
    const expected = EXPECTED_ZONE_STATS[zoneId];
    const plan = plans.get(zoneId);
    assertSame(
      mismatches,
      'raw-zone-stats-mismatch',
      {
        status: plan.stats.status,
        sceneCount: plan.stats.sceneCount,
        decodedShapeCount: plan.stats.decodedShapeCount,
        skippedShapeCount: plan.stats.skippedShapeCount,
        gpuUploadedShapeCount: plan.stats.gpuUploadedShapeCount,
        textureUploadedCount: plan.stats.textureUploadedCount,
        materialInstanceCount: plan.stats.materialInstanceCount,
        drawCalls: plan.stats.drawCalls,
        drawnShapeCount: plan.stats.drawnShapeCount,
        drawnNifCount: plan.stats.drawnNifCount,
        triangles: plan.stats.triangles,
        vertices: plan.stats.vertices,
        materialStateCounts: plan.stats.materialStateCounts,
        depthStateCounts: plan.stats.depthStateCounts,
        deferredParticleShapeCount: plan.stats.deferredParticleShapeCount,
        tristripsShapeCount: plan.stats.tristripsShapeCount,
        eligibleEntryCount: plan.stats.eligibleEntryCount,
        blockedEntryCount: plan.stats.blockedEntryCount,
        blockReasons: plan.stats.blockReasons,
        boundaryToleranceNifIds: plan.stats.boundaryToleranceNifIds,
      },
      {
        status: expected.status,
        sceneCount: expected.sceneCount,
        decodedShapeCount: expected.decodedShapeCount,
        skippedShapeCount: expected.skippedShapeCount,
        gpuUploadedShapeCount: expected.gpuUploadedShapeCount,
        textureUploadedCount: expected.textureUploadedCount,
        materialInstanceCount: expected.materialInstanceCount,
        drawCalls: expected.drawCalls,
        drawnShapeCount: expected.drawnShapeCount,
        drawnNifCount: expected.drawnNifCount,
        triangles: expected.triangles,
        vertices: expected.vertices,
        materialStateCounts: expected.materialStateCounts,
        depthStateCounts: expected.depthStateCounts,
        deferredParticleShapeCount: expected.deferredParticleShapeCount,
        tristripsShapeCount: expected.tristripsShapeCount,
        eligibleEntryCount: expected.eligibleEntryCount,
        blockedEntryCount: expected.blockedEntryCount,
        blockReasons: [...expected.blockReasons],
        boundaryToleranceNifIds: [...expected.boundaryToleranceNifIds],
      },
      { zoneId },
    );
    if (EXPECTED_RECORDS[zoneId]) {
      assertSame(
        mismatches,
        'raw-zone-records-mismatch',
        plan.records,
        [...EXPECTED_RECORDS[zoneId]],
        { zoneId },
      );
    }
    const livePlan = resolveWaterRuntimeZonePlan(plan.world);
    assertSame(
      mismatches,
      'live-plan-summary-mismatch',
      {
        eligible: livePlan.eligibleEntries.map((entry) => entry.nifId),
        blocked: livePlan.blockedEntries.map((entry) => entry.nifId),
        reasons: livePlan.placementDiagnostics.blockReasons,
        geometryClipped: livePlan.placementDiagnostics.geometryClipped,
        modernZoneGeometryClippingImplemented:
          livePlan.placementDiagnostics
            .modernZoneGeometryClippingImplemented,
      },
      {
        eligible: plan.eligibleEntries.map((entry) => entry.nifId),
        blocked: plan.blockedEntries.map((entry) => entry.nifId),
        reasons: [...plan.stats.blockReasons],
        geometryClipped: false,
        modernZoneGeometryClippingImplemented: false,
      },
      { zoneId },
    );
  }

  for (const pin of HISTORICAL_OUTPUT_PINS) {
    const directory = path.join(webRoot, 'output', pin.directory);
    let actual;
    try {
      actual = treeHash(directory);
    } catch (error) {
      mismatches.push(mismatch('historical-output-missing', {
        directory: pin.directory,
        message: error?.message ?? String(error),
      }));
      continue;
    }
    assertSame(
      mismatches,
      'historical-output-digest-drift',
      actual,
      {
        files: pin.files,
        bytes: pin.bytes,
        sha256: pin.sha256,
      },
      {
        directory: pin.directory,
        ...(pin.previousSha256
          ? { previousSha256: pin.previousSha256 }
          : {}),
      },
    );
    assertTrue(
      mismatches,
      'historical-output-previous-sha-reused',
      pin.previousSha256 !== pin.sha256,
      {
        directory: pin.directory,
        previousSha256: pin.previousSha256,
        sha256: pin.sha256,
      },
    );
  }

  let renderer;
  try {
    const buffer = fs.readFileSync(rendererPath);
    const text = buffer.toString('utf8');
    renderer = {
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  } catch (error) {
    mismatches.push(mismatch('renderer-source-missing', {
      message: error?.message ?? String(error),
    }));
  }
  if (renderer) {
    assertTrue(
      mismatches,
      'renderer-source-drift-not-recorded',
      PINNED_RENDERER_HASHES.every(
        (pin) => pin.sha256 !== renderer.sha256,
      ),
      { renderer, pinned: PINNED_RENDERER_HASHES },
    );
  }

  return {
    mismatches: dedupeMismatches(mismatches),
    details: {
      rawCensus: rawCensus.census,
      zBufferBlocks: rawCensus.zBufferBlocks,
      opaqueKeys: rawCensus.opaqueKeys,
      zonePlans: Object.fromEntries(
        [...plans.entries()].map(([zoneId, plan]) => [
          zoneId,
          {
            status: plan.stats.status,
            eligibleNifIds: plan.eligibleEntries.map((entry) => entry.nifId),
            blockedNifIds: plan.blockedEntries.map((entry) => entry.nifId),
            stats: plan.stats,
          },
        ]),
      ),
      historicalOutputs: HISTORICAL_OUTPUT_PINS.length,
      renderer,
      pinnedRendererHashes: PINNED_RENDERER_HASHES,
      loopback: [],
    },
  };
}

export function verifyRfW037ArtifactDirectory(
  outputDirectory = defaultOutputDirectory,
  options = { repositoryAudit: true },
) {
  const artifact = readArtifactDirectory(outputDirectory, options);
  const mismatches = [...artifact.mismatches];
  if (options.repositoryAudit !== false) {
    const repository = verifyRfW037RepositoryEvidence();
    mismatches.push(...repository.mismatches);
  }
  return dedupeMismatches(mismatches);
}

export function parseRfW037VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w037-water-runtime-material-placement.mjs [--verify|--help]',
    '',
    '  --verify  只读验证 9 文件 exact-set、原始 NIF/ZBuffer/strip、placement、PNG、历史摘要与源码漂移',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；任何额外文件、目录、符号链接/junction、缺失或篡改均 fail-closed。',
    '',
  ].join('\n');
}

export async function runRfW037VerifierCli(
  argv = process.argv.slice(2),
  directory = defaultOutputDirectory,
) {
  let options;
  try {
    options = parseRfW037VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  const artifact = readArtifactDirectory(directory);
  const repository = verifyRfW037RepositoryEvidence();
  const mismatches = dedupeMismatches([
    ...artifact.mismatches,
    ...repository.mismatches,
  ]);
  if (mismatches.length > 0) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w037-water-runtime-material-placement] verify-failed',
        `mismatches=${mismatches.length}`,
        `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
        JSON.stringify(mismatches),
        '',
      ].join('\n'),
    };
  }
  let loopback = [];
  try {
    const rawCensus = recomputeRawWaterCensus();
    const plans = recomputeZonePlans(rawCensus);
    loopback = await recomputeLoopbackLoader(rawCensus, plans);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w037-water-runtime-material-placement] loopback-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
  const report = artifact.report;
  const manifestBuffer = artifact.buffers.get(MANIFEST_JSON);
  return {
    exitCode: 0,
    stdout: [
      '[verify-rf-w037-water-runtime-material-placement] readback-match',
      `exactFiles=${RF_W037_VERIFIER_ARTIFACT_NAMES.length}`,
      'mismatches=0',
      `assertions=${report.summary.assertionsPassed}/${report.summary.assertionsTotal}`,
      `scenarios=${report.summary.scenarios}`,
      `screenshots=${report.summary.screenshots}`,
      `rawScenes=${repository.details.rawCensus.scenes}`,
      `rawShapes=${repository.details.rawCensus.renderedShapes}/${repository.details.rawCensus.sourceShapes}`,
      `zBuffer=31(27/4,f3=31)`,
      `strips=${repository.details.rawCensus.strips}`,
      `historicalOutputs=${repository.details.historicalOutputs}/${HISTORICAL_OUTPUT_PINS.length}`,
      `loopbackZones=${loopback.length}/${loopback.length}`,
      `renderer.sha256=${repository.details.renderer.sha256}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
      '',
    ].join('\n'),
    stderr: '',
  };
}

async function main() {
  const result = await runRfW037VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
