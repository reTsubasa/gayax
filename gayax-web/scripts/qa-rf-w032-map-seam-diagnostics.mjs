#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import {
  WORLDS,
  canOccupy,
} from '../src/worlds.js';
import {
  resolveClientBaseMapLayers,
  resolveClientBaseMapRuntimeSelection,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';

export const RF_W032_SCHEMA = 'gayax-rf-w032-map-seam-diagnostics-v1';
export const RF_W032_DIAGNOSTICS_SCHEMA =
  'gayax-rf-w032-map-seam-diagnostics-artifact-v1';
export const RF_W032_MANIFEST_SCHEMA =
  'gayax-rf-w032-map-seam-diagnostics-manifest-v1';
export const RF_W032_WORK_ITEM = 'RF-W032';
export const RF_W032_ISSUE = '#105';
export const RF_W032_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W032_STATUS =
  'map-seam-band-diagnostics-captured-residuals-open';
export const RF_W032_PRE_MAPPING = Object.freeze({
  version: 'v0.4.6',
  changeId: 'V046-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W032_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W032_BLEND_WIDTH = 220;
export const RF_W032_PROBE_OFFSETS = Object.freeze([
  -220, -110, -1, 0, 1, 110, 220,
]);
export const RF_W032_PROBE_FRACTIONS = Object.freeze([0.2, 0.5, 0.8]);
export const RF_W032_E136_MATRIX_SHA256 =
  'fef686c00f60e6b99478040df3a55ede7b5d451282af161efcb2365e7b8b0936';
export const RF_W032_E140_BOUNDARY = Object.freeze({
  id: 'E140',
  issue: '#104',
  status: 'open-at-w032-snapshot',
  closed: false,
  scope: 'standalone410-canonical499-authority-composition-and-407-410-seam',
  observedAuthorityRendererActivated: false,
  observedRuntimeComposition: 'canonical',
  observedCanonicalLayerCount: 11,
  observedLegacyLayerCount: 10,
  seam407To410Ratio: 2.35,
  note: 'E140 在本轮启动窗口内尚未闭合；W032 只记录冻结边界，不代替 E140 裁定。',
});
export const RF_W032_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
  '120', '121', '122', '131', '220', '221',
  '222', '320', '321', '322', '520',
]);
export const RF_W032_OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
export const RF_W032_INTERIOR_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '220', '221',
  '222', '320', '321', '322', '520',
]);
export const RF_W032_FOCUS_SEAMS = Object.freeze({
  199: Object.freeze({
    layers: Object.freeze(['100', '102']),
    axis: 'y',
    coordinate: 15000,
    segment: Object.freeze([5000, 10000]),
    mismatchRatio: 21.95,
  }),
  299: Object.freeze({
    layers: Object.freeze(['203', '204']),
    axis: 'x',
    coordinate: 10000,
    segment: Object.freeze([2000, 5000]),
    mismatchRatio: 3.06,
  }),
  399: Object.freeze({
    layers: Object.freeze(['300', '301']),
    axis: 'y',
    coordinate: 5000,
    segment: Object.freeze([0, 5000]),
    mismatchRatio: 1.39,
  }),
  499: Object.freeze({
    layers: Object.freeze(['407', '410']),
    axis: 'x',
    coordinate: 15000,
    segment: Object.freeze([12000, 14500]),
    mismatchRatio: 2.35,
  }),
  599: Object.freeze({
    layers: Object.freeze(['501', '503']),
    axis: 'y',
    coordinate: 5000,
    segment: Object.freeze([5000, 10000]),
    mismatchRatio: 1.66,
  }),
});
export const RF_W032_RESIDUAL_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RF-W032-R01',
    area: 'e136-r05-e140-authority-and-407-seam',
    status: 'open',
    requirement:
      '保留 E136-R05 与 E140 未闭合边界：canonical499 11 层、stale authority/composition 元数据及 407/410=2.35 需由权威与运行像素证据裁定。',
  }),
  Object.freeze({
    id: 'RF-W032-R02',
    area: 'e136-r06-599-neighbor-retention',
    status: 'open',
    requirement:
      '保留 E136-R06：Zone 599 邻域扫描 31 个 foreign hit 到 405，但 64 槽占用与 pending 队列保留仍需真实 selector 运行态证据。',
  }),
  Object.freeze({
    id: 'RF-W032-R03',
    area: 'original-client-pixel-equivalence',
    status: 'open',
    requirement:
      '当前 SwiftShader Chromium 边界带截图与 descriptiveBand 只作 Web 诊断，不是原版客户端同机位像素等价证明。',
  }),
  Object.freeze({
    id: 'RF-W032-R04',
    area: 'browser-position-fixture',
    status: 'bounded',
    requirement:
      '浏览器证人使用隔离内存数据库直接定位到可占用接缝带坐标，不宣称自然路线；自然路线由 W028 独立覆盖。',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w032-map-seam-diagnostics',
);
const clientMapPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
const e136MatrixPath = path.join(
  projectRoot,
  'output',
  'reverse-e136-map-material-pipeline',
  'seam-neighborhood-matrix.json',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const DIAGNOSTICS_JSON = 'seam-diagnostics.json';
const MANIFEST_JSON = 'manifest.json';
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const CHARACTER_RADIUS = 18;
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FIXED_RAF_MS = 160_000;
const RAMP_FRAMES = 24;
const FORBIDDEN_ALIAS_ASSET_PATTERN =
  /(?:\/z(?:122|322|420)(?:\.json|\.nif|_\d{2}\.png)$)|(?:\/v(?:120|420)\.raw$)/iu;
const STARTER_BY_ZONE = Object.freeze({
  199: 'gerania-图本萨',
  299: 'esfargo-维奥瓦',
  399: 'elrunie-兰蒂',
  410: 'gerania-图本萨',
  499: 'gerania-图本萨',
  599: 'gerania-图本萨',
  120: 'gerania-图本萨',
  121: 'gerania-图本萨',
  122: 'gerania-图本萨',
  131: 'gerania-图本萨',
  220: 'esfargo-维奥瓦',
  221: 'esfargo-维奥瓦',
  222: 'esfargo-维奥瓦',
  320: 'elrunie-兰蒂',
  321: 'elrunie-兰蒂',
  322: 'elrunie-兰蒂',
  520: 'gerania-图本萨',
});
const EXPECTED_LAYER_COUNTS = Object.freeze({
  199: 5,
  299: 5,
  399: 5,
  410: 1,
  499: 11,
  599: 4,
  120: 0,
  121: 0,
  122: 0,
  131: 0,
  220: 0,
  221: 0,
  222: 0,
  320: 0,
  321: 0,
  322: 0,
  520: 0,
});

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function stableValue(value, digits = 6) {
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

function stableJson(value) {
  return JSON.stringify(stableValue(value));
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

function comparePng(leftBuffer, rightBuffer) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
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
      sampledColorCount: 0,
    };
  }
  let changedPixels = 0;
  const sampledColors = new Set();
  const step = Math.max(1, Math.floor((left.width * left.height) / 4096));
  for (let pixel = 0; pixel < left.width * left.height; pixel += 1) {
    const offset = pixel * 4;
    if (
      left.data[offset] !== right.data[offset]
      || left.data[offset + 1] !== right.data[offset + 1]
      || left.data[offset + 2] !== right.data[offset + 2]
      || left.data[offset + 3] !== right.data[offset + 3]
    ) {
      changedPixels += 1;
    }
    if (pixel % step === 0) {
      sampledColors.add(
        (left.data[offset] << 16)
        | (left.data[offset + 1] << 8)
        | left.data[offset + 2],
      );
    }
  }
  const totalPixels = left.width * left.height;
  return {
    dimensionsEqual: true,
    width: left.width,
    height: left.height,
    totalPixels,
    changedPixels,
    changedRatio: round(changedPixels / totalPixels, 9),
    sampledColorCount: sampledColors.size,
  };
}

function rgbAt(image, x, y) {
  const offset = (y * image.width + x) * 4;
  return [
    image.data[offset],
    image.data[offset + 1],
    image.data[offset + 2],
  ];
}

function meanRgbRegion(image, centerX, centerY, radius) {
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let y = Math.max(0, centerY - radius); y <= Math.min(image.height - 1, centerY + radius); y += 1) {
    for (let x = Math.max(0, centerX - radius); x <= Math.min(image.width - 1, centerX + radius); x += 1) {
      const [r, g, b] = rgbAt(image, x, y);
      red += r;
      green += g;
      blue += b;
      count += 1;
    }
  }
  return [red, green, blue].map((value) => Math.round(value / count));
}

function descriptiveBand(buffer) {
  const image = decodePng(buffer);
  const centerX = Math.floor(image.width / 2);
  const centerY = Math.floor(image.height / 2);
  const cornerRadius = 4;
  const cornerCenters = [
    [cornerRadius, cornerRadius],
    [image.width - cornerRadius - 1, cornerRadius],
    [cornerRadius, image.height - cornerRadius - 1],
    [image.width - cornerRadius - 1, image.height - cornerRadius - 1],
  ];
  const cornerRgb = cornerCenters
    .map(([x, y]) => meanRgbRegion(image, x, y, cornerRadius))
    .reduce((sum, rgb) => [
      sum[0] + rgb[0],
      sum[1] + rgb[1],
      sum[2] + rgb[2],
    ], [0, 0, 0])
    .map((value) => Math.round(value / 4));
  let gradientSum = 0;
  let gradientMax = 0;
  for (let x = 1; x < image.width; x += 1) {
    const [leftR, leftG, leftB] = rgbAt(image, x - 1, centerY);
    const [rightR, rightG, rightB] = rgbAt(image, x, centerY);
    const left = (leftR + leftG + leftB) / 3;
    const right = (rightR + rightG + rightB) / 3;
    const gradient = Math.abs(right - left);
    gradientSum += gradient;
    if (gradient > gradientMax) gradientMax = gradient;
  }
  return {
    centerRgb: meanRgbRegion(image, centerX, centerY, 4),
    cornerRgb,
    meanAbsoluteCenterRowGradient: round(
      gradientSum / Math.max(1, image.width - 1),
      6,
    ),
    maxCenterRowGradient: round(gradientMax, 6),
    interpretation: 'descriptive-only-not-original-pixel-equivalence',
  };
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

function sharedSeamBoundary(left, right, tolerance = 0.5) {
  if (
    Math.abs(left.maxX - right.minX) <= tolerance
    || Math.abs(right.maxX - left.minX) <= tolerance
  ) {
    const coordinate = Math.abs(left.maxX - right.minX) <= tolerance
      ? left.maxX
      : right.maxX;
    const from = Math.max(left.minY, right.minY);
    const to = Math.min(left.maxY, right.maxY);
    if (to - from > tolerance) {
      return { axis: 'x', coordinate, segment: [from, to] };
    }
  }
  if (
    Math.abs(left.maxY - right.minY) <= tolerance
    || Math.abs(right.maxY - left.minY) <= tolerance
  ) {
    const coordinate = Math.abs(left.maxY - right.minY) <= tolerance
      ? left.maxY
      : right.maxY;
    const from = Math.max(left.minX, right.minX);
    const to = Math.min(left.maxX, right.maxX);
    if (to - from > tolerance) {
      return { axis: 'y', coordinate, segment: [from, to] };
    }
  }
  return null;
}

function sharedSeamSampleRows(from, to) {
  const first = Math.ceil(from);
  const last = Math.floor(to);
  const stride = Math.max(1, Math.floor((last - first + 1) / 128));
  const rows = [];
  for (let value = first; value <= last; value += stride) rows.push(value);
  return rows;
}

function sharedSeamRgbDifference(left, leftIndex, right, rightIndex) {
  const leftOffset = leftIndex * 4;
  const rightOffset = rightIndex * 4;
  return (
    Math.abs(left.data[leftOffset] - right.data[rightOffset])
    + Math.abs(left.data[leftOffset + 1] - right.data[rightOffset + 1])
    + Math.abs(left.data[leftOffset + 2] - right.data[rightOffset + 2])
  ) / 3;
}

function numericalSort(left, right) {
  return Number(left) - Number(right);
}

function collectSeams(worlds, decodedMap) {
  function inspectSeam(worldZoneId, leftLayer, rightLayer, boundary) {
    const leftId = String(leftLayer.sourceZoneId);
    const rightId = String(rightLayer.sourceZoneId);
    const left = decodedMap(leftId);
    const right = decodedMap(rightId);
    const leftRect = leftLayer.rect;
    const rightRect = rightLayer.rect;
    const seamValues = [];
    const leftBaseline = [];
    const rightBaseline = [];
    if (boundary.axis === 'x') {
      const rows = sharedSeamSampleRows(
        boundary.segment[0],
        boundary.segment[1],
      );
      for (const worldY of rows) {
        const leftY = Math.max(
          0,
          Math.min(
            left.height - 1,
            Math.round(
              ((worldY - leftRect.minY)
                / (leftRect.maxY - leftRect.minY))
                * (left.height - 1),
            ),
          ),
        );
        const rightY = Math.max(
          0,
          Math.min(
            right.height - 1,
            Math.round(
              ((worldY - rightRect.minY)
                / (rightRect.maxY - rightRect.minY))
                * (right.height - 1),
            ),
          ),
        );
        seamValues.push(sharedSeamRgbDifference(
          left,
          leftY * left.width + left.width - 1,
          right,
          rightY * right.width,
        ));
        leftBaseline.push(sharedSeamRgbDifference(
          left,
          leftY * left.width + left.width - 8,
          left,
          leftY * left.width + left.width - 1,
        ));
        rightBaseline.push(sharedSeamRgbDifference(
          right,
          rightY * right.width,
          right,
          rightY * right.width + 7,
        ));
      }
    } else {
      const columns = sharedSeamSampleRows(
        boundary.segment[0],
        boundary.segment[1],
      );
      for (const worldX of columns) {
        const leftX = Math.max(
          0,
          Math.min(
            left.width - 1,
            Math.round(
              ((worldX - leftRect.minX)
                / (leftRect.maxX - leftRect.minX))
                * (left.width - 1),
            ),
          ),
        );
        const rightX = Math.max(
          0,
          Math.min(
            right.width - 1,
            Math.round(
              ((worldX - rightRect.minX)
                / (rightRect.maxX - rightRect.minX))
                * (right.width - 1),
            ),
          ),
        );
        seamValues.push(sharedSeamRgbDifference(
          left,
          (left.height - 1) * left.width + leftX,
          right,
          rightX,
        ));
        leftBaseline.push(sharedSeamRgbDifference(
          left,
          (left.height - 8) * left.width + leftX,
          left,
          (left.height - 1) * left.width + leftX,
        ));
        rightBaseline.push(sharedSeamRgbDifference(
          right,
          rightX,
          right,
          7 * right.width + rightX,
        ));
      }
    }
    const seamMean = seamValues.reduce(
      (sum, value) => sum + value,
      0,
    ) / seamValues.length;
    const baselines = [...leftBaseline, ...rightBaseline];
    const baselineMean = baselines.reduce(
      (sum, value) => sum + value,
      0,
    ) / baselines.length;
    const mismatchRatio = seamMean / Math.max(1, baselineMean);
    return {
      worldZoneId: String(worldZoneId),
      layers: [leftId, rightId],
      axis: boundary.axis,
      coordinate: boundary.coordinate,
      segment: boundary.segment,
      samples: seamValues.length,
      rawSeamMeanAbsRgb: round(seamMean, 2),
      rawSeamMaxAbsRgb: round(Math.max(...seamValues), 2),
      nearbyEdgeGradientMeanAbsRgb: round(baselineMean, 2),
      mismatchRatio: round(mismatchRatio, 2),
      highContrast: mismatchRatio >= 2,
    };
  }

  const seams = [];
  for (const world of worlds) {
    for (let left = 0; left < world.layers.length; left += 1) {
      for (
        let right = left + 1;
        right < world.layers.length;
        right += 1
      ) {
        const boundary = sharedSeamBoundary(
          world.layers[left].rect,
          world.layers[right].rect,
        );
        if (!boundary) continue;
        seams.push(inspectSeam(
          world.worldZoneId,
          world.layers[left],
          world.layers[right],
          boundary,
        ));
      }
    }
  }
  return seams;
}

function summarizeSeams(seams) {
  const ratios = seams.map((seam) => seam.mismatchRatio).sort(numericalSort);
  return {
    seams: seams.length,
    worlds: new Set(seams.map((seam) => seam.worldZoneId)).size,
    highContrast: seams.filter((seam) => seam.highContrast).length,
    maximum: ratios.at(-1) ?? 0,
    median: ratios[Math.floor(ratios.length / 2)] ?? 0,
  };
}

function normalizeWorldLayer(layer) {
  const rect = layer.worldRect ?? layer.rect;
  return {
    sourceZoneId: String(layer.sourceZoneId ?? layer.id),
    rect: {
      minX: Number(rect.minX),
      minY: Number(rect.minY),
      maxX: Number(rect.maxX),
      maxY: Number(rect.maxY),
    },
  };
}

function buildStaticEvidence() {
  const archiveBuffer = fs.readFileSync(clientMapPath);
  const archive = JSON.parse(archiveBuffer.toString('utf8'));
  const matrixBuffer = fs.readFileSync(e136MatrixPath);
  const matrixSha256 = sha256(matrixBuffer);
  assert.equal(matrixSha256, RF_W032_E136_MATRIX_SHA256);
  const frozenMatrix = JSON.parse(matrixBuffer.toString('utf8'));

  const mapsById = new Map(
    (archive.maps ?? []).map((map) => [String(map.id), map]),
  );
  const decodedCache = new Map();
  function decodedMap(zoneId) {
    const id = String(zoneId);
    if (decodedCache.has(id)) return decodedCache.get(id);
    const record = mapsById.get(id);
    assert.ok(record, `缺少源底图 ${id}`);
    const filePath = path.resolve(projectRoot, record.basePng.file.path);
    const decoded = decodePng(fs.readFileSync(filePath));
    decodedCache.set(id, decoded);
    return decoded;
  }

  const legacyWorlds = (archive.worldBaseMaps ?? []).map((world) => ({
    worldZoneId: String(world.worldZoneId),
    layers: (world.layers ?? []).map(normalizeWorldLayer),
  }));
  const runtime499 = WORLDS.get('499');
  assert.ok(runtime499, '缺少运行时 Zone 499');
  const runtime499Selection = resolveClientBaseMapRuntimeSelection(runtime499);
  const runtime499Layers = resolveClientBaseMapLayers(runtime499);
  assert.equal(runtime499Selection.composition, 'canonical');
  assert.equal(runtime499Selection.rendererActivated, true);
  assert.deepEqual(
    runtime499Layers.map((layer) => layer.sourceZoneId),
    ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  );
  const canonicalWorlds = legacyWorlds.map((world) => (
    world.worldZoneId === '499'
      ? {
        worldZoneId: '499',
        layers: runtime499Layers.map((layer) => normalizeWorldLayer(layer)),
      }
      : world
  ));

  const legacySeams = collectSeams(legacyWorlds, decodedMap);
  const canonicalSeams = collectSeams(canonicalWorlds, decodedMap);
  const legacySummary = summarizeSeams(legacySeams);
  const canonicalSummary = summarizeSeams(canonicalSeams);
  const frozenLegacy = frozenMatrix.base410AndSeams.legs.legacy;
  const frozenCanonical = frozenMatrix.base410AndSeams.legs.canonical499;
  const legacySeamsMatch = JSON.stringify(legacySeams)
    === JSON.stringify(frozenLegacy.seams);
  const canonicalSeamsMatch = JSON.stringify(canonicalSeams)
    === JSON.stringify(frozenCanonical.seams);
  const legacySummaryMatch = JSON.stringify(legacySummary)
    === JSON.stringify(frozenLegacy.summary);
  const canonicalSummaryMatch = JSON.stringify(canonicalSummary)
    === JSON.stringify(frozenCanonical.summary);
  assert.equal(legacySeamsMatch, true, 'legacy 29 seams 与 E136 冻结矩阵不一致');
  assert.equal(canonicalSeamsMatch, true, 'canonical499 32 seams 与 E136 冻结矩阵不一致');
  assert.equal(legacySummaryMatch, true);
  assert.equal(canonicalSummaryMatch, true);

  const legacyKeys = new Set(
    legacySeams.map((seam) => [
      seam.worldZoneId,
      seam.layers.join('/'),
      seam.axis,
      seam.coordinate,
    ].join(':')),
  );
  const addedSeams = canonicalSeams.filter((seam) => (
    !legacyKeys.has([
      seam.worldZoneId,
      seam.layers.join('/'),
      seam.axis,
      seam.coordinate,
    ].join(':'))
  ));
  const seam407To410 = addedSeams.find(
    (seam) => seam.layers.join('/') === '407/410',
  );
  assert.ok(seam407To410, '缺少 407/410 seam');
  assert.equal(seam407To410.mismatchRatio, 2.35);
  assert.equal(seam407To410.highContrast, true);
  assert.equal(
    runtime499.clientMap.baseMapRenderAuthority.rendererActivated,
    false,
  );
  assert.equal(runtime499.clientMap.baseMapRenderAuthority.rawRendererLayerCount, 10);

  return {
    archiveBuffer,
    matrixBuffer,
    matrixSha256,
    frozenMatrix,
    legacySeams,
    canonicalSeams,
    legacySummary,
    canonicalSummary,
    addedSeams,
    seam407To410,
    runtime499Selection,
    runtime499Layers,
    legacyWorlds,
    canonicalWorlds,
  };
}

export function buildRfW032StaticDiagnostics() {
  const evidence = buildStaticEvidence();
  const e140Boundary = { ...RF_W032_E140_BOUNDARY };
  const layerIdsByWorld = Object.fromEntries(
    evidence.canonicalWorlds.map((world) => [
      world.worldZoneId,
      world.layers.map((layer) => layer.sourceZoneId),
    ]),
  );
  return {
    schema: RF_W032_SCHEMA,
    generatedAt: RF_W032_GENERATED_AT,
    workItem: RF_W032_WORK_ITEM,
    issue: RF_W032_ISSUE,
    status: RF_W032_STATUS,
    preMappedRelease: { ...RF_W032_PRE_MAPPING },
    evidenceMode:
      'independent-source-png-computation-vs-frozen-e136-matrix',
    legacy: {
      worldIds: evidence.legacyWorlds.map((world) => world.worldZoneId),
      layerIdsByWorld: Object.fromEntries(
        evidence.legacyWorlds.map((world) => [
          world.worldZoneId,
          world.layers.map((layer) => layer.sourceZoneId),
        ]),
      ),
      summary: evidence.legacySummary,
      seams: evidence.legacySeams,
    },
    canonical499: {
      worldIds: evidence.canonicalWorlds.map((world) => world.worldZoneId),
      layerIdsByWorld,
      summary: evidence.canonicalSummary,
      addedSeams: evidence.addedSeams,
      seams: evidence.canonicalSeams,
    },
    e136Consumption: {
      matrixPath:
        'gayax-web/output/reverse-e136-map-material-pipeline/seam-neighborhood-matrix.json',
      matrixBytes: evidence.matrixBuffer.length,
      matrixSha256: evidence.matrixSha256,
      matrixMatches: evidence.matrixSha256 === RF_W032_E136_MATRIX_SHA256,
      sourceRecomputed: true,
      matchesE136: true,
      legacySeamsMatch: true,
      canonical499SeamsMatch: true,
      legacySummaryMatch: true,
      canonical499SummaryMatch: true,
      residualRefs: ['E136-R05', 'E136-R06'],
      openResiduals: ['E136-R05', 'E136-R06'],
      seam407To410Ratio: evidence.seam407To410.mismatchRatio,
      highContrastAdded: evidence.addedSeams.filter(
        (seam) => seam.highContrast,
      ).length,
      runtime499Selection: evidence.runtime499Selection,
      runtime499LayerIds: evidence.runtime499Layers.map(
        (layer) => layer.sourceZoneId,
      ),
      e140Boundary,
    },
    e140Boundary,
    sourceInputs: {
      clientMapPath: 'gayax-web/imports/gayax-client-map.json',
      clientMapBytes: evidence.archiveBuffer.length,
      clientMapSha256: sha256(evidence.archiveBuffer),
      e136MatrixBytes: evidence.matrixBuffer.length,
      e136MatrixSha256: evidence.matrixSha256,
    },
    candidateDefects: [
      {
        id: 'W032-C01',
        severity: 'candidate-open',
        status: 'awaits-e140-authority-composition-and-runtime-pixel-adjudication',
        worldZoneId: '499',
        seam: '407/410',
        residualRefs: ['E136-R05', 'E140'],
        finding:
          'canonical499 407/410 源接缝 ratio=2.35、raw seam mean=18.01、max=57.67，属高对比候选；本轮只记录源图与浏览器边界带，不裁定保留或遮盖。',
      },
      {
        id: 'W032-C02',
        severity: 'candidate-open',
        status: 'authority-metadata-drift-plus-599-neighbor-retention-open',
        worldZoneId: '499',
        seam: '499-runtime-vs-stale-authority-and-599-neighbor',
        residualRefs: ['E136-R05', 'E136-R06'],
        finding:
          '499 运行态已选 11 层 canonical，但 baseMapRenderAuthority 仍声明 rendererActivated=false/10 层等待切流；另保留 599 邻域 31 个 foreign hit 到 405 的占用与 pending 队列证据缺口。',
      },
    ],
    evidenceGaps: [
      {
        id: 'W032-G01',
        gap:
          '缺少原版客户端同机位像素证据；不能把 Web/SwiftShader 边界带等同于原版接缝表现。',
      },
      {
        id: 'W032-G02',
        gap:
          '当前 PNG 像素与 descriptiveBand 仅用于 Web 运行态描述性诊断，不构成原版像素等价或接管缝裁定。',
      },
      {
        id: 'W032-G03',
        gap:
          'E140 在本轮启动窗口内未闭合；407/410 与 499/410 authority composition 的最终裁定仍归 E140/E136-R05。',
      },
      {
        id: 'W032-G04',
        gap:
          'descriptiveBand 的 centerRgb/cornerRgb/中心行梯度仅记录截图观感，禁止据此宣称原版接管缝或自动修复源图。',
      },
    ],
  };
}

function focusIdealPoint(focus) {
  const midpoint = (
    Number(focus.segment[0]) + Number(focus.segment[1])
  ) / 2;
  return focus.axis === 'x'
    ? { x: focus.coordinate, y: midpoint }
    : { x: midpoint, y: focus.coordinate };
}

function searchControlTarget(world, ideal) {
  if (canOccupy(world, ideal.x, ideal.y, CHARACTER_RADIUS)) {
    return {
      x: round(ideal.x, 3),
      y: round(ideal.y, 3),
      seamOffset: null,
    };
  }
  for (let ring = 16; ring <= 720; ring += 8) {
    const steps = Math.max(12, Math.round((2 * Math.PI * ring) / 24));
    for (let index = 0; index < steps; index += 1) {
      const angle = (index / steps) * Math.PI * 2;
      const x = ideal.x + Math.cos(angle) * ring;
      const y = ideal.y + Math.sin(angle) * ring;
      if (canOccupy(world, x, y, CHARACTER_RADIUS)) {
        return {
          x: round(x, 3),
          y: round(y, 3),
          seamOffset: null,
        };
      }
    }
  }
  throw new Error(`Zone ${world.id} 未找到可占用控制点`);
}

function searchSeamTarget(world, ideal, focus) {
  const segmentStart = Number(focus.segment[0]);
  const segmentEnd = Number(focus.segment[1]);
  const midpoint = (
    segmentStart + segmentEnd
  ) / 2;
  const alongCandidates = [midpoint];
  const alongStep = 5;
  const maxAlongDelta = Math.ceil((segmentEnd - segmentStart) / 2);
  for (let delta = alongStep; delta <= maxAlongDelta; delta += alongStep) {
    for (const candidate of [midpoint - delta, midpoint + delta]) {
      if (candidate >= segmentStart && candidate <= segmentEnd) {
        alongCandidates.push(candidate);
      }
    }
  }
  for (
    let seamOffset = 0;
    seamOffset <= RF_W032_BLEND_WIDTH;
    seamOffset += 1
  ) {
    const perpendiculars = seamOffset === 0
      ? [0]
      : [-seamOffset, seamOffset];
    for (const perpendicular of perpendiculars) {
      for (const along of alongCandidates) {
        const x = focus.axis === 'x'
          ? focus.coordinate + perpendicular
          : along;
        const y = focus.axis === 'x'
          ? along
          : focus.coordinate + perpendicular;
        if (
          x >= 0
          && x <= world.width
          && y >= 0
          && y <= world.height
          && canOccupy(world, x, y, CHARACTER_RADIUS)
        ) {
          return {
            x: round(x, 3),
            y: round(y, 3),
            seamOffset,
          };
        }
      }
    }
  }
  throw new Error(
    `Zone ${world.id} 接缝 ${focus.layers.join('/')} 在 ${RF_W032_BLEND_WIDTH} 单位带内无可占用点`,
  );
}

function localBlendWeight(insideDistance, halfWidth = RF_W032_BLEND_WIDTH) {
  const distance = Number(insideDistance);
  if (!Number.isFinite(distance)) return 0;
  const blend = Math.max(0, Math.min(1, (distance + halfWidth) / (halfWidth * 2)));
  return blend * blend * (3 - 2 * blend);
}

function independentContributions(position, rects) {
  const contributions = [];
  rects.forEach((rect, index) => {
    const minX = Number(rect.minX);
    const minY = Number(rect.minY);
    const maxX = Number(rect.maxX);
    const maxY = Number(rect.maxY);
    if (
      [minX, minY, maxX, maxY].some((value) => !Number.isFinite(value))
      || maxX <= minX
      || maxY <= minY
    ) {
      return;
    }
    const insideDistance = Math.min(
      position.x - minX,
      maxX - position.x,
      position.y - minY,
      maxY - position.y,
    );
    const weight = localBlendWeight(insideDistance);
    if (weight > 0.00001) {
      contributions.push({ index, weight, insideDistance });
    }
  });
  return contributions;
}

function normalizePlanLayers(layers) {
  assert.ok(Array.isArray(layers), 'layers 必须是数组');
  return layers.map((layer, index) => {
    const rect = layer.rect ?? layer.worldRect;
    return {
      layerIndex: Number.isInteger(layer.layerIndex)
        ? layer.layerIndex
        : index,
      sourceZoneId: String(layer.sourceZoneId ?? layer.id),
      rect: {
        minX: Number(rect?.minX),
        minY: Number(rect?.minY),
        maxX: Number(rect?.maxX),
        maxY: Number(rect?.maxY),
      },
    };
  });
}

export function probeSeamBand(focusSeam, layers) {
  if (!focusSeam) {
    return {
      applicable: false,
      reason: 'no-focus-seam',
      samples: [],
    };
  }
  const normalizedLayers = normalizePlanLayers(layers);
  const rects = normalizedLayers.map((layer) => layer.rect);
  const bySourceId = new Map(
    normalizedLayers.map((layer, index) => [layer.sourceZoneId, index]),
  );
  const layerIndices = focusSeam.layers.map(
    (sourceId) => bySourceId.get(String(sourceId)),
  );
  assert.ok(
    layerIndices.every(Number.isInteger),
    `focus seam 缺少图层 ${focusSeam.layers.join('/')}`,
  );
  const normalizedFocus = {
    ...focusSeam,
    layerIndices,
  };
  const samples = [];
  const failures = [];
  let recomputeMatchesRenderer = true;
  for (const offset of RF_W032_PROBE_OFFSETS) {
    for (const fraction of RF_W032_PROBE_FRACTIONS) {
      const along = focusSeam.segment[0]
        + (focusSeam.segment[1] - focusSeam.segment[0]) * fraction;
      const position = focusSeam.axis === 'x'
        ? { x: focusSeam.coordinate + offset, y: along }
        : { x: along, y: focusSeam.coordinate + offset };
      const contributions = resolveClientMapLayerWeights(
        position,
        rects,
        RF_W032_BLEND_WIDTH,
      );
      const independent = independentContributions(position, rects);
      const rendererMap = new Map(
        contributions.map((entry) => [entry.index, entry.weight]),
      );
      const independentMap = new Map(
        independent.map((entry) => [entry.index, entry.weight]),
      );
      const indices = new Set([
        ...rendererMap.keys(),
        ...independentMap.keys(),
      ]);
      let matchesRenderer = true;
      for (const index of indices) {
        const left = rendererMap.get(index) ?? 0;
        const right = independentMap.get(index) ?? 0;
        if (Math.abs(left - right) > 1e-12) {
          matchesRenderer = false;
          recomputeMatchesRenderer = false;
          failures.push({
            code: 'WEIGHT_RECOMPUTE_MISMATCH',
            offset,
            fraction,
            layerIndex: index,
            rendererWeight: left,
            independentWeight: right,
          });
        }
      }
      const leftWeight = rendererMap.get(layerIndices[0]) ?? 0;
      const rightWeight = rendererMap.get(layerIndices[1]) ?? 0;
      const weightSum = leftWeight + rightWeight;
      const totalContributionWeight = contributions.reduce(
        (sum, entry) => sum + entry.weight,
        0,
      );
      const activeLayerIndices = resolveClientMapActiveLayerIndices(
        {
          minX: position.x - 0.25,
          maxX: position.x + 0.25,
          minZ: position.y - 0.25,
          maxZ: position.y + 0.25,
        },
        rects,
        RF_W032_BLEND_WIDTH,
      );
      if (Math.abs(weightSum - 1) > 1e-9) {
        failures.push({
          code: 'SEAM_WEIGHT_SUM_INVALID',
          offset,
          fraction,
          weightSum,
        });
      }
      if (Math.abs(totalContributionWeight - 1) > 1e-9) {
        failures.push({
          code: 'EXTRA_CONTRIBUTION_AT_FOCUS_SEAM',
          offset,
          fraction,
          totalContributionWeight,
        });
      }
      if (
        offset === 0
        && (
          Math.abs(leftWeight - 0.5) > 1e-9
          || Math.abs(rightWeight - 0.5) > 1e-9
        )
      ) {
        failures.push({
          code: 'SEAM_CENTER_NOT_HALF',
          offset,
          fraction,
          leftWeight,
          rightWeight,
        });
      }
      for (const layerIndex of layerIndices) {
        if (!activeLayerIndices.includes(layerIndex)) {
          failures.push({
            code: 'FOCUS_LAYER_NOT_ACTIVE',
            offset,
            fraction,
            layerIndex,
            activeLayerIndices,
          });
        }
      }
      samples.push({
        offset,
        fraction,
        position,
        leftLayerId: focusSeam.layers[0],
        rightLayerId: focusSeam.layers[1],
        leftWeight: round(leftWeight, 12),
        rightWeight: round(rightWeight, 12),
        weightSum: round(weightSum, 12),
        totalContributionWeight: round(totalContributionWeight, 12),
        activeLayerIndices,
        matchesRenderer,
      });
    }
  }

  let maximumOneUnitWeightStep = 0;
  for (const fraction of RF_W032_PROBE_FRACTIONS) {
    const rows = new Map(
      samples
        .filter((sample) => sample.fraction === fraction)
        .map((sample) => [sample.offset, sample]),
    );
    for (const [leftOffset, rightOffset] of [
      [-1, 0],
      [0, 1],
    ]) {
      const left = rows.get(leftOffset);
      const right = rows.get(rightOffset);
      assert.ok(left && right, '缺少连续性探针样本');
      for (const weightKey of ['leftWeight', 'rightWeight']) {
        const step = Math.abs(right[weightKey] - left[weightKey]);
        maximumOneUnitWeightStep = Math.max(maximumOneUnitWeightStep, step);
        if (step > 0.01) {
          failures.push({
            code: 'WEIGHT_DISCONTINUITY',
            fraction,
            leftOffset,
            rightOffset,
            weightKey,
            step,
          });
        }
      }
    }
  }

  return {
    applicable: true,
    worldZoneId: String(focusSeam.worldZoneId),
    offsets: [...RF_W032_PROBE_OFFSETS],
    fractions: [...RF_W032_PROBE_FRACTIONS],
    samples,
    failures,
    maximumOneUnitWeightStep: round(maximumOneUnitWeightStep, 12),
    recomputeMatchesRenderer,
    focusSeam: {
      worldZoneId: String(focusSeam.worldZoneId),
      layers: [...focusSeam.layers],
      axis: focusSeam.axis,
      coordinate: focusSeam.coordinate,
      segment: [...focusSeam.segment],
      mismatchRatio: focusSeam.mismatchRatio,
      layerIndices,
    },
  };
}

function findCanonicalSeam(staticDiagnostics, zoneId, expectation) {
  const candidates = staticDiagnostics.canonical499.seams.filter((seam) => (
    seam.worldZoneId === zoneId
    && seam.layers.join('/') === expectation.layers.join('/')
    && seam.axis === expectation.axis
    && seam.coordinate === expectation.coordinate
    && seam.segment[0] === expectation.segment[0]
    && seam.segment[1] === expectation.segment[1]
  ));
  assert.equal(candidates.length, 1, `Zone ${zoneId} focus seam 唯一性`);
  return candidates[0];
}

export function buildRfW032ZonePlan(staticDiagnostics) {
  assert.equal(staticDiagnostics?.schema, RF_W032_SCHEMA);
  return RF_W032_ZONE_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    assert.ok(world, `缺少运行时 Zone ${zoneId}`);
    const category = RF_W032_OUTDOOR_ZONE_IDS.includes(zoneId)
      ? 'outdoor'
      : 'interior';
    const layers = resolveClientBaseMapLayers(world).map((layer) => ({
      layerIndex: layer.layerIndex,
      sourceZoneId: layer.sourceZoneId,
      assetUrl: layer.assetUrl,
      rect: { ...layer.rect },
      mappingBasis: layer.mappingBasis,
    }));
    assert.equal(
      layers.length,
      EXPECTED_LAYER_COUNTS[zoneId],
      `Zone ${zoneId} canonical layer count`,
    );
    const selection = resolveClientBaseMapRuntimeSelection(world);
    const zoneSeams = staticDiagnostics.canonical499.seams.filter(
      (seam) => seam.worldZoneId === zoneId,
    );
    const expectation = RF_W032_FOCUS_SEAMS[zoneId] ?? null;
    let focusSeam = null;
    if (expectation) {
      const seam = findCanonicalSeam(
        staticDiagnostics,
        zoneId,
        expectation,
      );
      const layerIndices = seam.layers.map((sourceId) => {
        const index = layers.findIndex(
          (layer) => layer.sourceZoneId === String(sourceId),
        );
        assert.ok(index >= 0, `Zone ${zoneId} 缺少 focus layer ${sourceId}`);
        return index;
      });
      focusSeam = {
        ...seam,
        layerIndices,
      };
    }
    const ideal = focusSeam
      ? focusIdealPoint(focusSeam)
      : { x: world.spawn.x, y: world.spawn.y };
    const target = focusSeam
      ? searchSeamTarget(world, ideal, focusSeam)
      : searchControlTarget(world, ideal);
    const occupiable = canOccupy(
      world,
      target.x,
      target.y,
      CHARACTER_RADIUS,
    );
    assert.equal(occupiable, true, `Zone ${zoneId} target 不可占用`);
    const captureKind = focusSeam
      ? 'outdoor-seam-band'
      : category === 'outdoor'
        ? 'outdoor-standalone-control'
        : 'interior-control';
    const expected = {
      outdoorTotals: category === 'outdoor'
        ? {
          environment: world.environmentScene.summary.instanceCount,
          vegetation: world.vegetationScene.summary.instanceCount,
          scatter: world.scatterScene.summary.instanceCount,
        }
        : null,
      clientDetail: {
        layerCount: world.clientDetail.layers.length,
        detailAssetCount: world.clientDetail.detailTextureIds.length,
        decalAssetCount: world.clientDetail.decalKeys.length,
        lightingAssetCount: world.clientDetail.lightingZoneIds.length,
      },
      interior: world.interiorScene
        ? {
          assetZoneId: String(world.interiorScene.assetZoneId),
          primitives: world.interiorScene.primitiveCount,
          vertices: world.interiorScene.vertexCount,
          triangles: world.interiorScene.triangleCount,
          textures: world.interiorScene.textureFiles.length,
        }
        : null,
    };
    return {
      zoneId,
      zoneName: world.name,
      category,
      parentZoneId: String(
        world.clientMap?.authority?.parentZoneId ?? world.id,
      ),
      starterVillageId: STARTER_BY_ZONE[zoneId],
      width: world.width,
      height: world.height,
      layers,
      layerCount: layers.length,
      seamCount: zoneSeams.length,
      composition: selection.composition,
      sourceField: selection.sourceField,
      activationState: selection.activationState,
      rendererActivated: selection.rendererActivated,
      seamApplicable: Boolean(focusSeam),
      focusSeam,
      expected,
      capture: {
        kind: captureKind,
        ideal,
        target: { x: target.x, y: target.y },
        seamOffset: target.seamOffset,
        occupiable,
        sourceRgbDifference: focusSeam
          ? focusSeam.rawSeamMeanAbsRgb
          : null,
        path: `zone-${zoneId}-band.png`,
      },
    };
  });
}

export function buildRfW032ArtifactNames() {
  return [
    MANIFEST_JSON,
    REPORT_JSON,
    REPORT_MARKDOWN,
    DIAGNOSTICS_JSON,
    ...RF_W032_ZONE_IDS.map((zoneId) => `zone-${zoneId}-band.png`),
  ].sort();
}

function resolveScreenshotBuffer(screenshotBuffers, zoneId) {
  if (screenshotBuffers instanceof Map) {
    return screenshotBuffers.get(zoneId);
  }
  return screenshotBuffers?.[zoneId];
}

function diagnosticsStats(zones) {
  const sum = (picker) => zones.reduce(
    (total, zone) => total + Number(picker(zone) ?? 0),
    0,
  );
  const consoleErrors = sum((zone) => zone.diagnostics?.consoleErrors?.length);
  const pageErrors = sum((zone) => zone.diagnostics?.pageErrors?.length);
  const requestFailures = sum(
    (zone) => zone.diagnostics?.requestFailures?.length,
  );
  const failedResponses = sum(
    (zone) => zone.diagnostics?.failedResponses?.length,
  );
  const forbiddenAliasRequests = sum(
    (zone) => zone.diagnostics?.forbiddenAliasRequests?.length,
  );
  const serverErrors = sum((zone) => zone.serverErrors?.length);
  return {
    consoleErrors,
    pageErrors,
    requestFailures,
    failedResponses,
    forbiddenAliasRequests,
    serverErrors,
    clean: (
      consoleErrors === 0
      && pageErrors === 0
      && requestFailures === 0
      && failedResponses === 0
      && forbiddenAliasRequests === 0
      && serverErrors === 0
    ),
  };
}

function buildSummary(runtimeZones, staticDiagnostics) {
  const diagnostics = diagnosticsStats(runtimeZones);
  const allChecksPassed = runtimeZones.length === RF_W032_ZONE_IDS.length
    && runtimeZones.every((zone) => (
      zone.checks
      && Object.keys(zone.checks).length > 0
      && Object.values(zone.checks).every((value) => value === true)
    ));
  const seam407To410 = staticDiagnostics.canonical499.seams.find(
    (seam) => seam.layers.join('/') === '407/410',
  );
  return {
    zones: runtimeZones.length,
    outdoorZones: runtimeZones.filter(
      (zone) => zone.category === 'outdoor',
    ).length,
    interiorZones: runtimeZones.filter(
      (zone) => zone.category === 'interior',
    ).length,
    screenshots: new Set(
      runtimeZones.map((zone) => zone.screenshot?.path).filter(Boolean),
    ).size,
    focusSeams: Object.keys(RF_W032_FOCUS_SEAMS).length,
    legacySeams: staticDiagnostics.legacy.summary.seams,
    canonical499Seams: staticDiagnostics.canonical499.summary.seams,
    seam407To410Ratio: seam407To410?.mismatchRatio ?? null,
    e140Closed: staticDiagnostics.e140Boundary.closed,
    withinRunPixelStable: runtimeZones.filter(
      (zone) => zone.withinRunPixelDiff?.changedPixels === 0,
    ).length,
    allChecksPassed,
    diagnosticsClean: diagnostics.clean,
    ...diagnostics,
  };
}

function markdownCell(value) {
  return String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function renderMarkdown(report) {
  const summary = report.summary;
  const lines = [
    '# RF-W032 Issue #105 地图接缝可复算 QA 与 17 区边界带诊断',
    '',
    `- workItem: \`${report.workItem}\` / Issue \`${report.issue}\``,
    `- 预映射: \`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- schema: \`${report.schema}\``,
    `- generatedAt: \`${report.generatedAt}\``,
    `- status: \`${report.status}\``,
    `- 浏览器: headless Chromium + SwiftShader / ${RF_W032_VIEWPORT.width}×${RF_W032_VIEWPORT.height}`,
    '',
    '## 摘要',
    '',
    '| 指标 | 结果 |',
    '| --- | --- |',
    `| Zone / 室外 / 室内 | ${summary.zones} / ${summary.outdoorZones} / ${summary.interiorZones} |`,
    `| 截图 / 同发稳定 | ${summary.screenshots} / ${summary.withinRunPixelStable} |`,
    `| legacy / canonical499 seams | ${summary.legacySeams} / ${summary.canonical499Seams} |`,
    `| 407/410 ratio / E140 closed | ${summary.seam407To410Ratio} / ${summary.e140Closed} |`,
    `| allChecksPassed / diagnosticsClean | ${summary.allChecksPassed} / ${summary.diagnosticsClean} |`,
    `| console / page / request / response / server | ${summary.consoleErrors} / ${summary.pageErrors} / ${summary.requestFailures} / ${summary.failedResponses} / ${summary.serverErrors} |`,
    '',
    '## E136 与 E140 边界',
    '',
    `- E136 冻结矩阵 SHA-256: \`${report.staticDiagnostics.e136Consumption.matrixSha256}\``,
    `- 源图独立复算: \`${report.staticDiagnostics.e136Consumption.sourceRecomputed}\`，匹配 E136: \`${report.staticDiagnostics.e136Consumption.matchesE136}\``,
    `- 新增 canonical seams: ${report.staticDiagnostics.canonical499.addedSeams.map((seam) => (
      `\`${seam.layers.join('/')} ${seam.axis}@${seam.coordinate} ratio=${seam.mismatchRatio}\``
    )).join('；')}`,
    `- E140 边界: \`${report.staticDiagnostics.e140Boundary.status}\` / closed=\`${report.staticDiagnostics.e140Boundary.closed}\``,
    '- canonical499 runtime 为 11 层，但 `baseMapRenderAuthority` 仍声明 10 层且 `rendererActivated=false`；保留为候选缺陷而非静默修正。',
    '',
    '## 17 区边界带矩阵',
    '',
    '| Zone | 类别 | 构图/激活 | 接缝 | 理想点 → 定位点 | off | GL 观测 | PNG |',
    '| ---: | --- | --- | --- | --- | ---: | --- | --- |',
    ...report.zones.map((zone) => {
      const seam = zone.focusSeam
        ? `${zone.focusSeam.layers.join('/')} ${zone.focusSeam.axis}@${zone.focusSeam.coordinate} (${zone.focusSeam.mismatchRatio})`
        : zone.captureKind;
      const ideal = zone.probePoint.ideal;
      const target = zone.probePoint.target;
      return `| ${zone.zoneId} | ${zone.category} | ${zone.composition}/${zone.activationState} | `
        + `${markdownCell(seam)} | `
        + `(${ideal.x}, ${ideal.y}) → (${target.x}, ${target.y}) | `
        + `${zone.probePoint.seamOffset ?? 'n/a'} | `
        + `${markdownCell(JSON.stringify(zone.glBandProbe.observations.map((entry) => entry.indices)))} | `
        + `\`${zone.screenshot.path}\` / \`${zone.screenshot.sha256.slice(0, 12)}…\` |`;
    }),
    '',
    '## 探针与确定性',
    '',
    `- 接缝带宽度固定为 \`${RF_W032_BLEND_WIDTH}\`；探针 offset=\`${JSON.stringify(RF_W032_PROBE_OFFSETS)}\`，fraction=\`${JSON.stringify(RF_W032_PROBE_FRACTIONS)}\`。`,
    '- 每个 focus seam 均按源图、运行时图层和独立 smoothstep 公式重算 21 个样本；中心权重 0.5/0.5，单单位最大权重步进不超过 0.01。',
    '- 浏览器使用隔离内存数据库直接定位到已通过 `canOccupy()` 校验的证人点；这是 `isolated-memory-db-position-fixture`，不宣称自然路线。',
    '- 固定 rAF 在预热后 ramp 至 `160000 ms` 并冻结；GL 探针记录地形 `drawElements` 前的 `uBaseMapActiveLayerIndices`/`Count` 实际 uniform。',
    '- 同一冻结帧间隔 250ms 连续截图，17 区均要求 changedPixels=0、1440×900 且像素非纯色。',
    '- `descriptiveBand` 仅作 `descriptive-only-not-original-pixel-equivalence` 诊断，不是原版客户端同机位像素证明。',
    '',
    '## 候选缺陷与证据不足',
    '',
    ...report.staticDiagnostics.candidateDefects.map((entry) => (
      `- **${entry.id}**（${entry.status}）：${entry.finding}`
    )),
    ...report.staticDiagnostics.evidenceGaps.map((entry) => (
      `- **${entry.id}**：${entry.gap}`
    )),
    '',
    '## 残余台账',
    '',
    '| ID | 领域 | 状态 | 要求 |',
    '| --- | --- | --- | --- |',
    ...report.residualLedger.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | ${markdownCell(entry.requirement)} |`
    )),
    '',
    '## 边界',
    '',
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w032-map-seam-diagnostics.mjs',
    'node --test --test-reporter=spec test/rf-w032-map-seam-diagnostics.test.js',
    'node scripts/qa-rf-w032-map-seam-diagnostics.mjs --write',
    'node scripts/qa-rf-w032-map-seam-diagnostics.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW032Artifacts({
  runtimeZones,
  staticDiagnostics,
  screenshotBuffers,
}) {
  assert.ok(Array.isArray(runtimeZones), 'runtimeZones 必须是数组');
  assert.equal(runtimeZones.length, RF_W032_ZONE_IDS.length);
  assert.deepEqual(
    runtimeZones.map((zone) => zone.zoneId),
    [...RF_W032_ZONE_IDS],
    'runtimeZones 顺序必须固定为 17 区',
  );
  assert.equal(staticDiagnostics?.schema, RF_W032_SCHEMA);
  for (const zoneId of RF_W032_ZONE_IDS) {
    const buffer = resolveScreenshotBuffer(screenshotBuffers, zoneId);
    assert.ok(Buffer.isBuffer(buffer), `缺少 Zone ${zoneId} 截图 buffer`);
    const dimensions = pngDimensions(buffer);
    assert.ok(dimensions, `Zone ${zoneId} 截图不是有效 PNG`);
    assert.deepEqual(dimensions, {
      width: RF_W032_VIEWPORT.width,
      height: RF_W032_VIEWPORT.height,
    });
  }
  const summary = buildSummary(runtimeZones, staticDiagnostics);
  const report = {
    schema: RF_W032_SCHEMA,
    generatedAt: RF_W032_GENERATED_AT,
    workItem: RF_W032_WORK_ITEM,
    issue: RF_W032_ISSUE,
    status: RF_W032_STATUS,
    preMappedRelease: { ...RF_W032_PRE_MAPPING },
    evidencePriority:
      'E136 冻结矩阵与源 PNG 独立复算；真实 Chromium 运行态/GL uniform/固定帧；描述性截图指标',
    scope: {
      zones: [...RF_W032_ZONE_IDS],
      outdoorZones: [...RF_W032_OUTDOOR_ZONE_IDS],
      interiorZones: [...RF_W032_INTERIOR_ZONE_IDS],
      viewport: { ...RF_W032_VIEWPORT },
      blendWidth: RF_W032_BLEND_WIDTH,
      probeOffsets: [...RF_W032_PROBE_OFFSETS],
      probeFractions: [...RF_W032_PROBE_FRACTIONS],
      browser: 'headless Chromium + SwiftShader WebGL',
      fixedTimestampMs: FIXED_RAF_MS,
      positionFixture: 'isolated-memory-db-position-fixture',
      productSourceModified: false,
    },
    summary,
    staticDiagnostics,
    zones: runtimeZones,
    residualLedger: RF_W032_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
    boundaries: [
      '本轮只新增/修改 W032 QA 脚本、专项测试、ignored exact-set 产物与一份 Obsidian 分析轮次；不改产品源码、W028/W031 文件、共享索引、版本或 Git/GitHub。',
      '浏览器证人来自隔离内存数据库直接定位，不是自然旅行路线；17 区自然路线由 RF-W028 独立覆盖。',
      '407/410 的 2.35 高对比接缝与 499 authority/composition 漂移保持候选开放；E140 未闭合前不由 W032 裁定接管缝。',
      'E136-R05、E136-R06、E140 以及原版客户端像素等价证据保持开放；descriptiveBand 不得作为原版接管缝证明。',
    ],
  };
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const reportMarkdown = renderMarkdown(report);
  const diagnostics = {
    schema: RF_W032_DIAGNOSTICS_SCHEMA,
    generatedAt: RF_W032_GENERATED_AT,
    workItem: RF_W032_WORK_ITEM,
    issue: RF_W032_ISSUE,
    status: RF_W032_STATUS,
    preMappedRelease: { ...RF_W032_PRE_MAPPING },
    e136Consumption: { ...staticDiagnostics.e136Consumption },
    e140Boundary: { ...staticDiagnostics.e140Boundary },
    legacySummary: { ...staticDiagnostics.legacy.summary },
    canonical499Summary: { ...staticDiagnostics.canonical499.summary },
    candidateDefects: staticDiagnostics.candidateDefects.map(
      (entry) => ({ ...entry }),
    ),
    evidenceGaps: staticDiagnostics.evidenceGaps.map(
      (entry) => ({ ...entry }),
    ),
    runtimeSummary: summary,
    zones: runtimeZones,
    residualLedger: RF_W032_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
  };
  const diagnosticsJson = `${JSON.stringify(diagnostics, null, 2)}\n`;
  const contentByPath = new Map([
    [REPORT_JSON, Buffer.from(reportJson)],
    [REPORT_MARKDOWN, Buffer.from(reportMarkdown)],
    [DIAGNOSTICS_JSON, Buffer.from(diagnosticsJson)],
  ]);
  for (const zoneId of RF_W032_ZONE_IDS) {
    contentByPath.set(
      `zone-${zoneId}-band.png`,
      resolveScreenshotBuffer(screenshotBuffers, zoneId),
    );
  }
  const exactFileSet = buildRfW032ArtifactNames();
  const files = exactFileSet
    .filter((relativePath) => relativePath !== MANIFEST_JSON)
    .map((relativePath) => fileRecord(
      relativePath,
      contentByPath.get(relativePath),
    ));
  const manifest = {
    schema: RF_W032_MANIFEST_SCHEMA,
    generatedAt: RF_W032_GENERATED_AT,
    workItem: RF_W032_WORK_ITEM,
    issue: RF_W032_ISSUE,
    status: RF_W032_STATUS,
    preMappedRelease: { ...RF_W032_PRE_MAPPING },
    exactFileSet,
    expectedArtifactCount: exactFileSet.length,
    files,
    summary,
    artifactContract: {
      selfExcluded: MANIFEST_JSON,
      reportSelfHashIncluded: false,
      screenshotSet: RF_W032_ZONE_IDS.map(
        (zoneId) => `zone-${zoneId}-band.png`,
      ),
      regularFilesOnly: true,
      expectedArtifactCount: exactFileSet.length,
    },
    repro: {
      write: 'node scripts/qa-rf-w032-map-seam-diagnostics.mjs --write',
      verify: 'node scripts/qa-rf-w032-map-seam-diagnostics.mjs --verify',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    report,
    reportJson,
    reportMarkdown,
    diagnostics,
    diagnosticsJson,
    manifest,
    manifestJson,
    files: Object.fromEntries(files.map((entry) => [entry.path, entry])),
  };
}

function validateArtifactReport(report, manifest) {
  assert.equal(report.schema, RF_W032_SCHEMA);
  assert.equal(manifest.schema, RF_W032_MANIFEST_SCHEMA);
  assert.equal(report.generatedAt, RF_W032_GENERATED_AT);
  assert.equal(report.workItem, RF_W032_WORK_ITEM);
  assert.equal(report.issue, RF_W032_ISSUE);
  assert.equal(report.status, RF_W032_STATUS);
  assert.deepEqual(report.preMappedRelease, { ...RF_W032_PRE_MAPPING });
  assert.equal(report.summary.zones, 17);
  assert.equal(report.summary.outdoorZones, 6);
  assert.equal(report.summary.interiorZones, 11);
  assert.equal(report.summary.screenshots, 17);
  assert.equal(report.summary.legacySeams, 29);
  assert.equal(report.summary.canonical499Seams, 32);
  assert.equal(report.summary.seam407To410Ratio, 2.35);
  assert.equal(report.summary.e140Closed, false);
  assert.equal(report.summary.allChecksPassed, true);
  assert.equal(report.summary.diagnosticsClean, true);
  assert.deepEqual(manifest.exactFileSet, buildRfW032ArtifactNames());
  assert.equal(manifest.files.length, 20);
  assert.equal(manifest.artifactContract.expectedArtifactCount, 21);
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function verifyRfW032ArtifactDirectory(directory) {
  const mismatches = [];
  if (!fs.existsSync(directory)) {
    return [{ code: 'output-directory-missing', path: directory }];
  }
  const expectedSet = buildRfW032ArtifactNames();
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const actualFiles = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      mismatches.push({
        code: 'non-regular-entry',
        path: entry.name,
      });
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
  const manifestPath = path.join(directory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [
      ...mismatches,
      { code: 'manifest-missing', path: MANIFEST_JSON },
    ];
  }
  let manifestBuffer;
  let manifest;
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
  if (manifest.schema !== RF_W032_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
  }
  if (JSON.stringify(manifest.exactFileSet) !== JSON.stringify(expectedSet)) {
    mismatches.push({ code: 'manifest-exact-set-mismatch' });
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== 20) {
    mismatches.push({ code: 'manifest-file-record-count-mismatch' });
  }
  const buffers = new Map();
  for (const record of manifest.files ?? []) {
    if (
      typeof record?.path !== 'string'
      || record.path === MANIFEST_JSON
      || path.basename(record.path) !== record.path
      || !expectedSet.includes(record.path)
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
    if (record.path.endsWith('.png')) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({
          code: 'screenshot-invalid-png',
          path: record.path,
        });
      } else if (
        dimensions.width !== RF_W032_VIEWPORT.width
        || dimensions.height !== RF_W032_VIEWPORT.height
      ) {
        mismatches.push({
          code: 'screenshot-dimensions-mismatch',
          path: record.path,
          expected: {
            width: RF_W032_VIEWPORT.width,
            height: RF_W032_VIEWPORT.height,
          },
          actual: dimensions,
        });
      }
    }
  }
  let reportBuffer = null;
  let markdownBuffer = null;
  let diagnosticsBuffer = null;
  let report = null;
  try {
    reportBuffer = buffers.get(REPORT_JSON)
      ?? fs.readFileSync(path.join(directory, REPORT_JSON));
    markdownBuffer = buffers.get(REPORT_MARKDOWN)
      ?? fs.readFileSync(path.join(directory, REPORT_MARKDOWN));
    diagnosticsBuffer = buffers.get(DIAGNOSTICS_JSON)
      ?? fs.readFileSync(path.join(directory, DIAGNOSTICS_JSON));
    report = JSON.parse(reportBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      {
        code: 'report-invalid-json',
        message: error.message,
      },
    ];
  }
  try {
    validateArtifactReport(report, manifest);
  } catch (error) {
    mismatches.push({
      code: 'manifest-report-contract-mismatch',
      message: error.message,
    });
  }
  try {
    const recomputedStatic = buildRfW032StaticDiagnostics();
    if (stableJson(recomputedStatic) !== stableJson(report.staticDiagnostics)) {
      mismatches.push({ code: 'static-diagnostics-recompute-mismatch' });
    }
  } catch (error) {
    mismatches.push({
      code: 'static-diagnostics-recompute-failed',
      message: error.message,
    });
  }
  try {
    const screenshotBuffers = new Map();
    for (const zoneId of RF_W032_ZONE_IDS) {
      const buffer = buffers.get(`zone-${zoneId}-band.png`);
      if (buffer) screenshotBuffers.set(zoneId, buffer);
    }
    if (screenshotBuffers.size === RF_W032_ZONE_IDS.length) {
      const rebuilt = buildRfW032Artifacts({
        runtimeZones: report.zones,
        staticDiagnostics: report.staticDiagnostics,
        screenshotBuffers,
      });
      if (rebuilt.reportJson !== reportBuffer.toString('utf8')) {
        mismatches.push({ code: 'report-json-recompute-mismatch' });
      }
      if (rebuilt.reportMarkdown !== markdownBuffer.toString('utf8')) {
        mismatches.push({ code: 'report-markdown-recompute-mismatch' });
      }
      if (rebuilt.diagnosticsJson !== diagnosticsBuffer.toString('utf8')) {
        mismatches.push({ code: 'diagnostics-json-recompute-mismatch' });
      }
      if (rebuilt.manifestJson !== manifestBuffer.toString('utf8')) {
        mismatches.push({ code: 'manifest-json-recompute-mismatch' });
      }
    }
  } catch (error) {
    mismatches.push({
      code: 'artifact-recompute-failed',
      message: error.message,
    });
  }
  return mismatches;
}

function createDeterministicRandom() {
  let seed = 1;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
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

async function createIdentity(app, baseUrl, planEntry, index, runId) {
  const suffix = String(index + 1).padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w032${runId}${suffix}`,
      displayName: `接缝诊断${suffix}`,
      password: 'RFW032QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `接缝旅人${suffix}`,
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
      starterVillageId: planEntry.starterVillageId,
    },
  });
  const before = app.database.getCharacter(created.character.id);
  const target = planEntry.capture.target;
  app.database.teleportCharacter(created.character.id, {
    worldId: planEntry.zoneId,
    x: target.x,
    y: target.y,
  });
  const after = app.database.getCharacter(created.character.id);
  assert.equal(after.worldId, planEntry.zoneId);
  assert.ok(Math.abs(after.x - target.x) < 0.01);
  assert.ok(Math.abs(after.y - target.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    fixture: {
      mode: 'isolated-memory-db-position-fixture',
      before: {
        worldId: before.worldId,
        x: round(before.x, 4),
        y: round(before.y, 4),
      },
      after: {
        worldId: after.worldId,
        x: round(after.x, 4),
        y: round(after.y, 4),
      },
    },
  };
}

async function attachDeterministicContext(context, token) {
  await context.addInitScript((sessionToken) => {
    try {
      localStorage.setItem('gayax-web-session-v1', sessionToken);
    } catch {
      localStorage.setItem('gayax-web-session-v1', sessionToken);
    }
    window.__gayaxCaptureCamera = true;

    const nativeRaf = window.requestAnimationFrame.bind(window);
    const step = 1000 / 60;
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
    window.__w032Raf = state;

    const glProbe = {
      draws: 0,
      totalObservations: 0,
      uniformLocations: 0,
      observations: [],
      reset() {
        this.draws = 0;
        this.totalObservations = 0;
        this.observations = [];
      },
    };
    window.__w032GlProbe = glProbe;
    const locationNames = new WeakMap();
    const contextStates = new WeakMap();

    function contextState(gl) {
      let entry = contextStates.get(gl);
      if (!entry) {
        entry = { activeCount: 0, activeIndices: [] };
        contextStates.set(gl, entry);
      }
      return entry;
    }

    function installGlProbe(prototype) {
      if (
        !prototype
        || prototype.__gayaxW032GlProbeInstalled === true
      ) {
        return;
      }
      prototype.__gayaxW032GlProbeInstalled = true;
      const originalGetUniformLocation = prototype.getUniformLocation;
      const originalUniform1i = prototype.uniform1i;
      const originalUniform1iv = prototype.uniform1iv;
      const originalDrawElements = prototype.drawElements;
      if (
        typeof originalGetUniformLocation !== 'function'
        || typeof originalUniform1i !== 'function'
        || typeof originalUniform1iv !== 'function'
        || typeof originalDrawElements !== 'function'
      ) {
        return;
      }
      prototype.getUniformLocation = function getUniformLocation(
        program,
        name,
      ) {
        const location = originalGetUniformLocation.call(
          this,
          program,
          name,
        );
        if (location) {
          const text = String(name);
          locationNames.set(location, text);
          if (
            text.includes('uBaseMapActiveLayerIndices')
            || text === 'uBaseMapActiveLayerCount'
          ) {
            glProbe.uniformLocations += 1;
          }
        }
        return location;
      };
      prototype.uniform1iv = function uniform1iv(
        location,
        values,
        srcOffset,
        srcLength,
      ) {
        const name = locationNames.get(location) ?? '';
        if (name.includes('uBaseMapActiveLayerIndices')) {
          const offset = Number(srcOffset) || 0;
          const length = srcLength === undefined
            ? Math.max(0, values.length - offset)
            : Number(srcLength);
          const entry = contextState(this);
          entry.activeIndices = Array.from(
            values.slice(offset, offset + length),
            (value) => Number(value),
          );
        }
        return originalUniform1iv.apply(this, arguments);
      };
      prototype.uniform1i = function uniform1i(location, value) {
        const name = locationNames.get(location) ?? '';
        if (name === 'uBaseMapActiveLayerCount') {
          const entry = contextState(this);
          entry.activeCount = Math.max(0, Math.floor(Number(value)));
        }
        return originalUniform1i.apply(this, arguments);
      };
      prototype.drawElements = function drawElements(...args) {
        const entry = contextState(this);
        glProbe.draws += 1;
        if (
          entry.activeCount > 0
          && entry.activeIndices.length > 0
        ) {
          glProbe.totalObservations += 1;
          if (glProbe.observations.length >= 2000) {
            glProbe.observations.shift();
          }
          glProbe.observations.push({
            count: entry.activeCount,
            indices: entry.activeIndices.slice(0, entry.activeCount),
            frame: state.frames,
            rafMode: state.mode,
          });
        }
        entry.activeCount = 0;
        return originalDrawElements.apply(this, args);
      };
    }

    if (typeof window.WebGLRenderingContext !== 'undefined') {
      installGlProbe(window.WebGLRenderingContext.prototype);
    }
    if (typeof window.WebGL2RenderingContext !== 'undefined') {
      installGlProbe(window.WebGL2RenderingContext.prototype);
    }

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
  };
  const capture = {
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
  page.on('requestfailed', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestFailures.push(
      `${request.method()} ${pathname} `
      + `${request.failure()?.errorText || 'request-failed'}`.trim(),
    );
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (FORBIDDEN_ALIAS_ASSET_PATTERN.test(pathname)) {
      diagnostics.forbiddenAliasRequests.push(pathname);
    }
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
      } else if (message.type === 'world.snapshot') {
        capture.worldSnapshotCount += 1;
      }
    });
  });
  return { diagnostics, capture };
}

async function waitForWorldReady(page, planEntry) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 60_000,
  });
  await page.waitForFunction(({ zoneName }) => {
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
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim()
        === zoneName
      && loading?.hidden === true
      && error?.hidden === true
      && Boolean(document.querySelector('#gameCanvas')?.dataset.characterAssets)
    );
  }, { zoneName: planEntry.zoneName }, {
    timeout: loadTimeoutFor(planEntry.zoneId),
    polling: 250,
  });
}

const READ_PAGE_STATE_SCRIPT = ({ modelKey }) => {
  const canvas = document.querySelector('#gameCanvas');
  let assets = {};
  try {
    assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
  } catch {
    assets = {};
  }
  const countKeys = (value) => Object.keys(value ?? {}).length;
  const environment = assets.environment
    ? {
      total: assets.environment.total,
      real: assets.environment.real,
      loading: assets.environment.loading,
      fallback: assets.environment.fallback ?? 0,
      errorCount: countKeys(assets.environment.errors),
      eligibleCount: assets.environment.eligibleCount ?? 0,
      pendingCount: assets.environment.pendingCount ?? -1,
      scanCount: assets.environment.scanCount ?? 0,
      active: assets.environment.active,
    }
    : null;
  const vegetation = assets.vegetation
    ? {
      total: assets.vegetation.total,
      real: assets.vegetation.real,
      loading: assets.vegetation.loading,
      fallback: assets.vegetation.fallback ?? 0,
      errorCount: countKeys(assets.vegetation.errors),
      eligibleCount: assets.vegetation.eligibleCount ?? 0,
      pendingCount: assets.vegetation.pendingCount ?? -1,
      scanCount: assets.vegetation.scanCount ?? 0,
      active: assets.vegetation.active,
    }
    : null;
  const scatter = assets.scatter
    ? {
      total: assets.scatter.total,
      real: assets.scatter.real,
      loading: assets.scatter.loading,
      fallback: assets.scatter.fallback ?? 0,
      errorCount: countKeys(assets.scatter.errors),
      eligibleCount: assets.scatter.eligibleCount ?? 0,
      pendingCount: assets.scatter.pendingCount ?? -1,
      scanCount: assets.scatter.scanCount ?? 0,
      active: assets.scatter.active,
    }
    : null;
  const render = assets.render
    ? {
      total: assets.render.total,
      real: assets.render.real,
      loading: assets.render.loading,
      fallback: assets.render.fallback,
      attachmentLoading: assets.render.attachmentLoading ?? 0,
      selfAttachmentLoading: assets.render.selfAttachmentLoading ?? 0,
      faceLoading: assets.render.faceLoading ?? 0,
      animationErrorCount: countKeys(assets.render.animationErrors),
      attachmentErrorCount: countKeys(assets.render.attachmentErrors),
      selfAttachmentErrorCount: assets.render.selfAttachmentErrors ?? 0,
      faceErrorCount: countKeys(assets.render.faceTextureErrors),
    }
    : null;
  const portals = assets.portals
    ? {
      total: assets.portals.total,
      real: assets.portals.real,
      loading: assets.portals.loading,
      fallback: assets.portals.fallback,
      errorCount: countKeys(assets.portals.errors),
    }
    : null;
  const baseMap = assets.baseMap
    ? {
      worldId: assets.baseMap.worldId,
      layerCount: assets.baseMap.layerCount,
      uploadedLayerCount: assets.baseMap.uploadedLayerCount,
      failedLayerCount: assets.baseMap.failedLayerCount,
      textureReady: assets.baseMap.textureReady,
      errorCount: countKeys(assets.baseMap.errors),
      runtimeSelection: assets.baseMap.runtimeSelection ?? null,
      layers: (assets.baseMap.layers ?? []).map((layer) => ({
        layerIndex: layer.layerIndex,
        sourceZoneId: layer.sourceZoneId,
        assetUrl: layer.assetUrl,
        status: layer.status,
        rect: { ...layer.rect },
        error: layer.error ?? null,
      })),
    }
    : null;
  const clientDetail = assets.clientDetail
    ? {
      worldId: assets.clientDetail.worldId,
      status: assets.clientDetail.status,
      layerCount: assets.clientDetail.layerCount,
      detailAssetCount: assets.clientDetail.detailAssetCount,
      decalAssetCount: assets.clientDetail.decalAssetCount,
      lightingAssetCount: assets.clientDetail.lightingAssetCount,
      uploadedDetailLayerCount:
        assets.clientDetail.uploadedDetailLayerCount,
      uploadedDecalLayerCount:
        assets.clientDetail.uploadedDecalLayerCount,
      uploadedLightingLayerCount:
        assets.clientDetail.uploadedLightingLayerCount,
      failedAssetCount: assets.clientDetail.failedAssetCount,
      preloadCompleted: assets.clientDetail.preloadCompleted,
      texturesReady: assets.clientDetail.texturesReady,
      renderReady: assets.clientDetail.renderReady,
      errorCount: countKeys(assets.clientDetail.errors),
    }
    : null;
  const rawInteriorModel = modelKey
    ? assets.interiorSceneModels?.[modelKey] ?? null
    : null;
  const interiorModel = rawInteriorModel
    ? {
      status: rawInteriorModel.status,
      assetZoneId: rawInteriorModel.assetZoneId,
      logicalZoneId: rawInteriorModel.logicalZoneId,
      primitives: rawInteriorModel.primitives,
      vertices: rawInteriorModel.vertices,
      triangles: rawInteriorModel.triangles,
      textures: rawInteriorModel.textures,
      readyTextures: rawInteriorModel.readyTextures,
      batches: rawInteriorModel.batches,
      drawableBatches: rawInteriorModel.drawableBatches,
      hasGpu: rawInteriorModel.hasGpu,
      missingTextureCount: rawInteriorModel.missingTextures?.length ?? -1,
      textureErrorCount: countKeys(rawInteriorModel.textureErrors),
      error: rawInteriorModel.error ?? null,
    }
    : null;
  const rawInteriorScene = assets.interiorScene ?? null;
  const interiorScene = rawInteriorScene
    ? {
      total: rawInteriorScene.total,
      real: rawInteriorScene.real,
      partial: rawInteriorScene.partial,
      failed: rawInteriorScene.failed,
      loading: rawInteriorScene.loading,
      primitives: rawInteriorScene.primitives,
      vertices: rawInteriorScene.vertices,
      triangles: rawInteriorScene.triangles,
      textures: rawInteriorScene.textures,
      batches: rawInteriorScene.batches,
      drawableBatches: rawInteriorScene.drawableBatches,
      missingTextures: rawInteriorScene.missingTextures,
      errorCount: countKeys(rawInteriorScene.errors),
      textureErrorCount: countKeys(rawInteriorScene.textureErrors),
      fallbackReasonCount: countKeys(rawInteriorScene.fallbackReasons),
    }
    : null;
  const rawOcclusion = assets.camera?.interiorOcclusion ?? null;
  const occlusion = rawOcclusion
    ? {
      active: rawOcclusion.active,
      authoritativeCollision: rawOcclusion.authoritativeCollision,
      collisionLayer: rawOcclusion.collisionLayer,
      sceneId: rawOcclusion.sceneId,
      error: rawOcclusion.error ?? null,
    }
    : null;
  const scheduler = assets.scheduler ?? null;
  const glProbe = window.__w032GlProbe ?? null;
  const raf = window.__w032Raf ?? null;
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
    assetsReady: Boolean(assets),
    environment,
    vegetation,
    scatter,
    render,
    portals,
    baseMap,
    clientDetail,
    interiorModel,
    interiorScene,
    occlusion,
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
        terrainDraw: scheduler.terrainDraw
          ? {
            total: scheduler.terrainDraw.total,
            desired: scheduler.terrainDraw.desired,
            tested: scheduler.terrainDraw.tested,
            culledByFrustum: scheduler.terrainDraw.culledByFrustum,
            drawn: scheduler.terrainDraw.drawn,
            fallbackDrawn: scheduler.terrainDraw.fallbackDrawn,
          }
          : null,
      }
      : null,
    glProbe: glProbe
      ? {
        draws: glProbe.draws,
        totalObservations: glProbe.totalObservations,
        uniformLocations: glProbe.uniformLocations,
        observations: glProbe.observations.slice(-600),
      }
      : null,
    camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
    movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
    raf: raf
      ? {
        mode: raf.mode,
        fixedTimestamp: raf.fixedTimestamp,
        frames: raf.frames,
        warmFrames: raf.warmFrames,
        rampFrames: raf.rampFrames,
        frozenFrames: raf.frozenFrames,
        warmStartCount: raf.warmStartCount,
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
};

async function readPageState(page, planEntry) {
  const expected = planEntry.expected?.interior;
  const modelKey = expected ? `z${expected.assetZoneId}` : null;
  return page.evaluate(READ_PAGE_STATE_SCRIPT, { modelKey });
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

function terrainStateIsReady(state, planEntry) {
  const terrain = state.scheduler?.terrainDraw;
  if (!terrain || terrain.fallbackDrawn !== 0) return false;
  if (planEntry.category === 'outdoor') {
    return terrain.desired > 0 && terrain.drawn > 0;
  }
  return (
    terrain.total >= 0
    && terrain.desired >= 0
    && terrain.tested === terrain.total
    && terrain.drawn >= 0
    && terrain.drawn <= terrain.desired
  );
}

function runtimeSelectionMatches(planEntry, state) {
  const selection = state.baseMap?.runtimeSelection;
  return Boolean(
    selection
    && selection.sourceField === planEntry.sourceField
    && selection.composition === planEntry.composition
    && selection.activationState === planEntry.activationState
    && selection.rendererActivated === planEntry.rendererActivated
  );
}

function baseMapLayerSetMatches(planEntry, state) {
  const actualLayers = state.baseMap?.layers;
  if (!Array.isArray(actualLayers)) return false;
  if (actualLayers.length !== planEntry.layers.length) return false;
  if (
    actualLayers.some((layer) => (
      layer.sourceZoneId !== planEntry.layers[layer.layerIndex]?.sourceZoneId
      || layer.assetUrl !== planEntry.layers[layer.layerIndex]?.assetUrl
    ))
  ) {
    return false;
  }
  for (let index = 0; index < actualLayers.length; index += 1) {
    const actual = actualLayers[index].rect;
    const expected = planEntry.layers[index].rect;
    for (const key of ['minX', 'minY', 'maxX', 'maxY']) {
      if (Math.abs(Number(actual?.[key]) - Number(expected?.[key])) > 1e-6) {
        return false;
      }
    }
  }
  return true;
}

function diagnosticIsReady(state, planEntry, options = {}) {
  const rafMode = options.rafMode ?? 'warming';
  const minimumWarmFrames = options.minimumWarmFrames ?? 45;
  if (
    !state.assetsReady
    || state.errorText
    || !state.loadingHidden
    || !state.errorHidden
    || state.worldName !== planEntry.zoneName
    || state.raf?.mode !== rafMode
    || state.raf?.warmFrames < minimumWarmFrames
    || state.portals?.total !== 0
    || state.portals?.real !== 0
    || state.portals?.loading !== 0
    || state.portals?.fallback !== 0
    || state.portals?.errorCount !== 0
    || !state.render
    || state.render.real <= 0
    || state.render.total <= 0
    || state.render.loading !== 0
    || state.render.fallback !== 0
    || state.render.attachmentLoading !== 0
    || state.render.selfAttachmentLoading !== 0
    || state.render.faceLoading !== 0
    || state.render.animationErrorCount !== 0
    || state.render.attachmentErrorCount !== 0
    || state.render.selfAttachmentErrorCount !== 0
    || state.render.faceErrorCount !== 0
  ) {
    return false;
  }
  if (planEntry.category === 'outdoor') {
    const totals = planEntry.expected.outdoorTotals;
    const detail = planEntry.expected.clientDetail;
    return Boolean(
      state.environment?.total === totals.environment
      && state.environment?.loading === 0
      && state.environment?.fallback === 0
      && state.environment?.errorCount === 0
      && state.environment?.scanCount >= 1
      && state.environment?.pendingCount === 0
      && state.environment?.active === false
      && state.vegetation?.total === totals.vegetation
      && state.vegetation?.loading === 0
      && state.vegetation?.fallback === 0
      && state.vegetation?.errorCount === 0
      && state.vegetation?.scanCount >= 1
      && state.vegetation?.pendingCount === 0
      && state.vegetation?.active === false
      && state.scatter?.total === totals.scatter
      && state.scatter?.loading === 0
      && state.scatter?.fallback === 0
      && state.scatter?.errorCount === 0
      && state.scatter?.scanCount >= 1
      && state.scatter?.pendingCount === 0
      && state.scatter?.active === false
      && state.baseMap?.worldId === planEntry.zoneId
      && state.baseMap?.layerCount === planEntry.layerCount
      && state.baseMap?.uploadedLayerCount === planEntry.layerCount
      && state.baseMap?.failedLayerCount === 0
      && state.baseMap?.textureReady === true
      && state.baseMap?.errorCount === 0
      && runtimeSelectionMatches(planEntry, state)
      && baseMapLayerSetMatches(planEntry, state)
      && state.baseMap?.layers.every((layer) => layer.status === 'ready')
      && state.clientDetail?.layerCount === detail.layerCount
      && state.clientDetail?.detailAssetCount === detail.detailAssetCount
      && state.clientDetail?.decalAssetCount === detail.decalAssetCount
      && state.clientDetail?.lightingAssetCount
        === detail.lightingAssetCount
      && state.clientDetail?.uploadedDetailLayerCount
        === detail.detailAssetCount
      && state.clientDetail?.uploadedDecalLayerCount
        === detail.decalAssetCount
      && state.clientDetail?.uploadedLightingLayerCount
        === detail.lightingAssetCount
      && state.clientDetail?.failedAssetCount === 0
      && state.clientDetail?.preloadCompleted === true
      && state.clientDetail?.texturesReady === true
      && state.clientDetail?.renderReady === true
      && state.clientDetail?.errorCount === 0
      && terrainStateIsReady(state, planEntry)
    );
  }
  const expected = planEntry.expected.interior;
  const modelKey = `z${expected.assetZoneId}`;
  return Boolean(
    state.interiorModel
    && state.interiorModel.status === 'ready'
    && state.interiorModel.assetZoneId === expected.assetZoneId
    && state.interiorModel.logicalZoneId === planEntry.zoneId
    && state.interiorModel.primitives === expected.primitives
    && state.interiorModel.vertices === expected.vertices
    && state.interiorModel.triangles === expected.triangles
    && state.interiorModel.textures === expected.textures
    && state.interiorModel.readyTextures === expected.textures
    && state.interiorModel.drawableBatches > 0
    && state.interiorModel.hasGpu === true
    && state.interiorModel.missingTextureCount === 0
    && state.interiorModel.textureErrorCount === 0
    && state.interiorModel.error === null
    && state.interiorScene?.total === 1
    && state.interiorScene?.real === 1
    && state.interiorScene?.partial === 0
    && state.interiorScene?.failed === 0
    && state.interiorScene?.loading === 0
    && state.interiorScene?.primitives === expected.primitives
    && state.interiorScene?.vertices === expected.vertices
    && state.interiorScene?.triangles === expected.triangles
    && state.interiorScene?.textures === expected.textures
    && state.interiorScene?.missingTextures === 0
    && state.interiorScene?.errorCount === 0
    && state.interiorScene?.textureErrorCount === 0
    && state.interiorScene?.fallbackReasonCount === 0
    && state.occlusion?.active === true
    && state.occlusion?.authoritativeCollision === false
    && state.occlusion?.collisionLayer === 'presentation-only'
    && state.occlusion?.sceneId === modelKey
    && state.occlusion?.error === null
    && state.baseMap?.worldId === planEntry.zoneId
    && state.baseMap?.layerCount === 0
    && state.baseMap?.uploadedLayerCount === 0
    && state.baseMap?.failedLayerCount === 0
    && state.baseMap?.textureReady === false
    && state.baseMap?.errorCount === 0
    && runtimeSelectionMatches(planEntry, state)
    && baseMapLayerSetMatches(planEntry, state)
    && terrainStateIsReady(state, planEntry)
  );
}

function diagnosticProgressKey(state) {
  return JSON.stringify({
    environment: [
      state.environment?.real,
      state.environment?.loading,
      state.environment?.pendingCount,
    ],
    vegetation: [
      state.vegetation?.real,
      state.vegetation?.loading,
      state.vegetation?.pendingCount,
    ],
    scatter: [
      state.scatter?.real,
      state.scatter?.loading,
      state.scatter?.pendingCount,
    ],
    render: [
      state.render?.real,
      state.render?.loading,
      state.render?.attachmentLoading,
      state.render?.faceLoading,
    ],
    baseMap: [
      state.baseMap?.uploadedLayerCount,
      state.baseMap?.textureReady,
      state.clientDetail?.preloadCompleted,
      state.clientDetail?.renderReady,
    ],
    interior: [
      state.interiorModel?.status,
      state.interiorModel?.hasGpu,
      state.interiorScene?.real,
      state.occlusion?.active,
    ],
    terrain: state.scheduler?.terrainDraw,
    scheduler: state.scheduler,
  });
}

async function waitForSceneReady(page, planEntry) {
  const startedAt = Date.now();
  const timeout = loadTimeoutFor(planEntry.zoneId);
  let previousKey = null;
  let stableChecks = 0;
  let lastLogAt = 0;
  for (let attempt = 0; ; attempt += 1) {
    const state = await readPageState(page, planEntry);
    if (state.errorText) {
      throw new Error(`Zone ${planEntry.zoneId} 失败：${state.errorText}`);
    }
    const progressKey = diagnosticProgressKey(state);
    if (
      progressKey === previousKey
      && diagnosticIsReady(state, planEntry)
      && schedulerIsReady(state.scheduler)
    ) {
      stableChecks += 1;
    } else {
      previousKey = progressKey;
      stableChecks = 0;
    }
    const now = Date.now();
    if (now - lastLogAt >= 5_000) {
      lastLogAt = now;
      process.stdout.write(
        `[rf-w032] wait zone ${planEntry.zoneId} attempt=${attempt + 1} `
        + `base=${state.baseMap?.uploadedLayerCount ?? '-'}/`
        + `${planEntry.layerCount} `
        + `detail=${state.clientDetail?.preloadCompleted ?? '-'} `
        + `terrain=${state.scheduler?.terrainDraw?.drawn ?? '-'}/`
        + `${state.scheduler?.terrainDraw?.desired ?? '-'} `
        + `interior=${state.interiorModel?.status ?? '-'}\n`,
      );
    }
    if (
      diagnosticIsReady(state, planEntry)
      && schedulerIsReady(state.scheduler)
      && stableChecks >= 3
    ) {
      return state;
    }
    if (now - startedAt >= timeout) {
      throw new Error(
        `Zone ${planEntry.zoneId} 场景超时：${JSON.stringify(state)}`,
      );
    }
    await page.waitForTimeout(300);
  }
}

async function freezeAndSettle(page, planEntry) {
  await page.evaluate(({ fixedMs, rampFrames }) => {
    const state = window.__w032Raf;
    if (!state) throw new Error('W032 rAF 状态缺失');
    const step = 1000 / 60;
    window.__w032GlProbe?.reset?.();
    state.synthetic = fixedMs - rampFrames * step;
    state.fixedTimestamp = fixedMs;
    state.rampFrames = 0;
    state.frozenFrames = 0;
    state.mode = 'ramp';
  }, {
    fixedMs: FIXED_RAF_MS,
    rampFrames: RAMP_FRAMES,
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
      window.__w032Raf?.mode === 'frozen'
      && window.__w032Raf?.fixedTimestamp === fixedMs
      && window.__w032Raf?.frozenFrames >= 8
      && (scheduler.modelDecode?.active ?? -1) === 0
      && (scheduler.modelDecode?.queued ?? -1) === 0
      && (scheduler.gpuUpload?.queueLength ?? -1) === 0
      && (scheduler.gpuUpload?.queued ?? -1) === 0
      && (scheduler.streaming?.pendingPatchCount ?? -1) === 0
      && (scheduler.streaming?.queuedPatchCount ?? -1) === 0
      && (scheduler.terrainPreparation?.activeCount ?? -1) === 0
      && (scheduler.terrainPreparation?.queuedCount ?? -1) === 0
    );
  }, { fixedMs: FIXED_RAF_MS }, {
    timeout: loadTimeoutFor(planEntry.zoneId),
    polling: 250,
  });
  await page.waitForTimeout(500);
}

function compactCameraState(camera) {
  assert.ok(camera && typeof camera === 'object', '缺少相机状态');
  for (const key of [
    'yaw',
    'pitch',
    'distance',
    'effectiveDistance',
    'heightOffset',
  ]) {
    assert.ok(Number.isFinite(Number(camera[key])), `camera.${key} 无效`);
  }
  assert.ok(
    Array.isArray(camera.target) && camera.target.length === 3,
    'camera.target 无效',
  );
  assert.ok(
    Array.isArray(camera.eye) && camera.eye.length === 3,
    'camera.eye 无效',
  );
  return {
    yaw: round(camera.yaw, 9),
    pitch: round(camera.pitch, 9),
    distance: round(camera.distance, 9),
    effectiveDistance: round(camera.effectiveDistance, 9),
    heightOffset: round(camera.heightOffset, 9),
    target: camera.target.map((value) => round(value, 6)),
    eye: camera.eye.map((value) => round(value, 6)),
  };
}

function compactMovementState(movement) {
  assert.ok(movement && typeof movement === 'object', '缺少运动状态');
  for (const key of [
    'x',
    'y',
    'authoritativeX',
    'authoritativeY',
    'visualX',
    'visualY',
  ]) {
    assert.ok(
      Number.isFinite(Number(movement[key])),
      `movement.${key} 无效`,
    );
  }
  return {
    x: round(movement.x, 6),
    y: round(movement.y, 6),
    authoritativeX: round(movement.authoritativeX, 6),
    authoritativeY: round(movement.authoritativeY, 6),
    visualX: round(movement.visualX, 6),
    visualY: round(movement.visualY, 6),
  };
}

function motionSignature(state) {
  return stableJson({
    camera: compactCameraState(state.camera),
    movement: compactMovementState(state.movement),
  });
}

async function readStage(identity, baseUrl) {
  const response = await api(
    baseUrl,
    `/api/characters/${identity.character.id}/stage`,
    { token: identity.token },
  );
  return {
    worldId: response.world?.id ?? null,
    worldName: response.world?.name ?? null,
    characterWorldId: response.character?.worldId ?? null,
    characterX: round(response.character?.x, 4),
    characterY: round(response.character?.y, 4),
    portalCount: response.world?.portals?.length ?? 0,
    interiorSceneId: response.world?.interiorScene?.id ?? null,
  };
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
    const previousGuard = window.__w032OverlayGuard;
    if (previousGuard?.observer) previousGuard.observer.disconnect();
    const guard = { observer: null };
    guard.observer = new MutationObserver(hideOverlays);
    guard.observer.observe(view, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    });
    window.__w032OverlayGuard = guard;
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
      observerActive: Boolean(window.__w032OverlayGuard?.observer),
    };
  });
  assert.ok(initialOverlayState.elementCount > 0, '未找到 HUD 叠层');
  assert.equal(initialOverlayState.visibleCanvas, true);
  assert.equal(initialOverlayState.visibleOverlayCount, 0);
  assert.equal(initialOverlayState.observerActive, true);
  await page.waitForTimeout(250);
  const beforeFirst = await readOverlayState();
  assert.equal(beforeFirst.visibleOverlayCount, 0);
  assert.equal(beforeFirst.visibleCanvas, true);
  const first = await page.screenshot({ type: 'png', fullPage: false });
  await page.waitForTimeout(250);
  const beforeSecond = await readOverlayState();
  assert.equal(beforeSecond.visibleOverlayCount, 0);
  assert.equal(beforeSecond.visibleCanvas, true);
  const second = await page.screenshot({ type: 'png', fullPage: false });
  const dimensions = pngDimensions(first);
  assert.ok(dimensions, '截图不是有效 PNG');
  assert.deepEqual(dimensions, {
    width: RF_W032_VIEWPORT.width,
    height: RF_W032_VIEWPORT.height,
  });
  assert.ok(first.length >= MINIMUM_SCREENSHOT_BYTES);
  const diff = comparePng(first, second);
  assert.equal(diff.dimensionsEqual, true);
  assert.equal(diff.changedPixels, 0, '同一冻结帧截图存在像素差');
  assert.ok(diff.sampledColorCount > 1, '截图像素为纯色');
  return {
    buffer: first,
    overlayState: {
      elementCount: beforeSecond.elementCount,
      visibleOverlayCount: beforeSecond.visibleOverlayCount,
      visibleCanvas: beforeSecond.visibleCanvas,
      observerActive: beforeSecond.observerActive,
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

function summarizeGlProbe(rawProbe, planEntry) {
  const observations = rawProbe?.observations ?? [];
  const expectedFocusIndices = planEntry.focusSeam
    ? [...planEntry.focusSeam.layerIndices]
    : planEntry.category === 'outdoor'
      ? [0]
      : [];
  const uniqueByIndices = new Map();
  for (const observation of observations) {
    const key = observation.indices.join(',');
    if (!uniqueByIndices.has(key)) {
      uniqueByIndices.set(key, {
        count: observation.count,
        indices: [...observation.indices],
        firstFrame: observation.frame,
        rafMode: observation.rafMode,
      });
    }
  }
  const sampleFrames = new Set(
    observations.map((observation) => observation.frame),
  ).size;
  const focusIndicesObserved = expectedFocusIndices.length === 0
    ? true
    : observations.some((observation) => expectedFocusIndices.every(
      (index) => observation.indices.includes(index),
    ));
  return {
    sampleFrames,
    drawsObserved: rawProbe?.draws ?? 0,
    totalObservations: rawProbe?.totalObservations ?? 0,
    uniformLocations: rawProbe?.uniformLocations ?? 0,
    observations: [...uniqueByIndices.values()].slice(0, 24),
    expectedFocusIndices,
    focusIndicesObserved,
  };
}

function targetPositionMatches(target, movement, camera) {
  const tolerance = 0.51;
  return Boolean(
    Math.abs(movement.x - target.x) <= tolerance
    && Math.abs(movement.y - target.y) <= tolerance
    && Math.abs(movement.authoritativeX - target.x) <= tolerance
    && Math.abs(movement.authoritativeY - target.y) <= tolerance
    && Math.abs(camera.target[0] - target.x) <= tolerance
    && Math.abs(camera.target[2] - target.y) <= tolerance
  );
}

function buildRuntimeChecks({
  planEntry,
  state,
  identity,
  stage,
  screenshot,
  glBandProbe,
  diagnostics,
  serverErrors,
  stateStable,
}) {
  const diagnosticsClean = (
    diagnostics.consoleErrors.length === 0
    && diagnostics.pageErrors.length === 0
    && diagnostics.requestFailures.length === 0
    && diagnostics.failedResponses.length === 0
    && diagnostics.forbiddenAliasRequests.length === 0
    && serverErrors.length === 0
  );
  return {
    zoneIdentityMatch: (
      state.worldName === planEntry.zoneName
      && state.baseMap?.worldId === planEntry.zoneId
      && stage.worldId === planEntry.zoneId
      && stage.worldName === planEntry.zoneName
      && stage.characterWorldId === planEntry.zoneId
    ),
    witnessOccupiable: (
      planEntry.capture.occupiable === true
      && identity.fixture.after.worldId === planEntry.zoneId
      && Math.abs(
        identity.fixture.after.x - planEntry.capture.target.x,
      ) <= 0.01
      && Math.abs(
        identity.fixture.after.y - planEntry.capture.target.y,
      ) <= 0.01
    ),
    positionMatch: targetPositionMatches(
      planEntry.capture.target,
      state.movement,
      state.camera,
    ),
    cameraFrozen: (
      state.raf?.mode === 'frozen'
      && state.raf?.fixedTimestamp === FIXED_RAF_MS
      && state.raf?.rampFrames >= RAMP_FRAMES
      && state.raf?.frozenFrames >= 8
      && stateStable.beforeEqual
      && stateStable.afterEqual
    ),
    baseMapRuntimeExact: runtimeSelectionMatches(planEntry, state),
    baseMapLayerSetExact: (
      baseMapLayerSetMatches(planEntry, state)
      && state.baseMap?.layerCount === planEntry.layerCount
      && state.baseMap?.failedLayerCount === 0
    ),
    terrainStateReady: terrainStateIsReady(state, planEntry),
    glActiveLayersObserved: glBandProbe.focusIndicesObserved,
    sceneSettled: (
      diagnosticIsReady(state, planEntry, { rafMode: 'frozen' })
      && schedulerIsReady(state.scheduler)
    ),
    screenshotValid: (
      screenshot.width === RF_W032_VIEWPORT.width
      && screenshot.height === RF_W032_VIEWPORT.height
      && screenshot.bytes >= MINIMUM_SCREENSHOT_BYTES
      && screenshot.sampledColorCount > 1
    ),
    withinRunPixelStable: (
      screenshot.withinRunPixelDiff.dimensionsEqual
      && screenshot.withinRunPixelDiff.changedPixels === 0
    ),
    diagnosticsClean,
    forbiddenRequestsZero:
      diagnostics.forbiddenAliasRequests.length === 0,
  };
}

async function runZone(browser, runtime, planEntry, index, staticDiagnostics) {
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
    planEntry,
    index,
    runId,
  );
  const context = await browser.newContext({
    viewport: {
      width: RF_W032_VIEWPORT.width,
      height: RF_W032_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W032_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  try {
    await attachDeterministicContext(context, identity.token);
    const page = await context.newPage();
    const { diagnostics, capture } = attachPageDiagnostics(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    const card = page.locator('#characterList .character-card').filter({
      hasText: identity.character.name,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    await card.locator('.enter-button').click();
    await waitForWorldReady(page, planEntry);
    await waitForSceneReady(page, planEntry);
    await freezeAndSettle(page, planEntry);

    const stateBefore = await readPageState(page, planEntry);
    const signatureBefore = motionSignature(stateBefore);
    await page.waitForTimeout(300);
    const stateMiddle = await readPageState(page, planEntry);
    const signatureMiddle = motionSignature(stateMiddle);
    const screenshotCapture = await captureCanvasScreenshot(page);
    const stateAfter = await readPageState(page, planEntry);
    const signatureAfter = motionSignature(stateAfter);
    const stateStable = {
      beforeEqual: signatureBefore === signatureMiddle,
      afterEqual: signatureMiddle === signatureAfter,
    };
    const stage = await readStage(identity, baseUrl);
    const camera = compactCameraState(stateMiddle.camera);
    const movement = compactMovementState(stateMiddle.movement);
    const glBandProbe = summarizeGlProbe(stateMiddle.glProbe, planEntry);
    const compactedDiagnostics = stableValue({
      ...diagnostics,
      consoleErrors: [...diagnostics.consoleErrors],
      pageErrors: [...diagnostics.pageErrors],
      requestFailures: [...diagnostics.requestFailures],
      failedResponses: diagnostics.failedResponses.map((entry) => ({
        ...entry,
      })),
      forbiddenAliasRequests: [...diagnostics.forbiddenAliasRequests],
    });
    const serverErrorsForZone = serverErrors.slice(serverErrorStart);
    const screenshot = {
      ...screenshotCapture.screenshot,
      path: planEntry.capture.path,
    };
    const checks = buildRuntimeChecks({
      planEntry,
      state: stateMiddle,
      identity,
      stage,
      screenshot: {
        ...screenshot,
        withinRunPixelDiff: screenshotCapture.withinRunPixelDiff,
      },
      glBandProbe,
      diagnostics: compactedDiagnostics,
      serverErrors: serverErrorsForZone,
      stateStable,
    });
    const failedChecks = Object.entries(checks)
      .filter(([, value]) => value !== true)
      .map(([key]) => key);
    if (failedChecks.length > 0) {
      throw new Error(
        `Zone ${planEntry.zoneId} checks 失败：${failedChecks.join(', ')}；`
        + `gl=${JSON.stringify(glBandProbe)}；`
        + `state=${JSON.stringify({
          camera,
          movement,
          raf: stateMiddle.raf,
          baseMap: stateMiddle.baseMap,
          terrainDraw: stateMiddle.scheduler?.terrainDraw,
          diagnostics: compactedDiagnostics,
          serverErrors: serverErrorsForZone,
        })}`,
      );
    }
    const bandProbe = probeSeamBand(planEntry.focusSeam, planEntry.layers);
    if (planEntry.focusSeam) {
      assert.equal(bandProbe.failures.length, 0);
      assert.equal(bandProbe.recomputeMatchesRenderer, true);
    }
    return {
      buffer: screenshotCapture.buffer,
      record: {
        zoneId: planEntry.zoneId,
        zoneName: planEntry.zoneName,
        category: planEntry.category,
        parentZoneId: planEntry.parentZoneId,
        starterVillageId: planEntry.starterVillageId,
        composition: planEntry.composition,
        sourceField: planEntry.sourceField,
        activationState: planEntry.activationState,
        captureKind: planEntry.capture.kind,
        fixture: {
          ...identity.fixture,
          stage,
          websocket: stableValue(capture),
        },
        focusSeam: planEntry.focusSeam
          ? {
            worldZoneId: planEntry.focusSeam.worldZoneId,
            layers: [...planEntry.focusSeam.layers],
            axis: planEntry.focusSeam.axis,
            coordinate: planEntry.focusSeam.coordinate,
            segment: [...planEntry.focusSeam.segment],
            samples: planEntry.focusSeam.samples,
            rawSeamMeanAbsRgb:
              planEntry.focusSeam.rawSeamMeanAbsRgb,
            rawSeamMaxAbsRgb:
              planEntry.focusSeam.rawSeamMaxAbsRgb,
            nearbyEdgeGradientMeanAbsRgb:
              planEntry.focusSeam.nearbyEdgeGradientMeanAbsRgb,
            mismatchRatio: planEntry.focusSeam.mismatchRatio,
            highContrast: planEntry.focusSeam.highContrast,
            layerIndices: [...planEntry.focusSeam.layerIndices],
          }
          : null,
        probePoint: {
          ideal: { ...planEntry.capture.ideal },
          target: { ...planEntry.capture.target },
          seamOffset: planEntry.capture.seamOffset,
          occupiable: planEntry.capture.occupiable,
          sourceRgbDifference:
            planEntry.capture.sourceRgbDifference,
        },
        layers: planEntry.layers.map((layer) => ({
          layerIndex: layer.layerIndex,
          sourceZoneId: layer.sourceZoneId,
          assetUrl: layer.assetUrl,
          status: planEntry.category === 'outdoor'
            ? stateMiddle.baseMap.layers[layer.layerIndex]?.status
            : 'idle',
          rect: { ...layer.rect },
        })),
        runtimeSelection: {
          sourceField: planEntry.sourceField,
          composition: planEntry.composition,
          activationState: planEntry.activationState,
          rendererActivated: planEntry.rendererActivated,
        },
        camera,
        movement,
        baseMap: {
          worldId: stateMiddle.baseMap?.worldId,
          layerCount: stateMiddle.baseMap?.layerCount,
          uploadedLayerCount:
            stateMiddle.baseMap?.uploadedLayerCount,
          failedLayerCount: stateMiddle.baseMap?.failedLayerCount,
          textureReady: stateMiddle.baseMap?.textureReady,
          errorCount: stateMiddle.baseMap?.errorCount,
          runtimeSelection: {
            sourceField: planEntry.sourceField,
            composition: planEntry.composition,
            activationState: planEntry.activationState,
            rendererActivated: planEntry.rendererActivated,
          },
        },
        clientDetail: stateMiddle.clientDetail,
        terrainDraw: stateMiddle.scheduler?.terrainDraw ?? null,
        glBandProbe,
        seamBandProbe: bandProbe,
        scene: {
          settled: checks.sceneSettled,
          environmentReal: stateMiddle.environment?.real ?? 0,
          vegetationReal: stateMiddle.vegetation?.real ?? 0,
          scatterReal: stateMiddle.scatter?.real ?? 0,
          renderReal: stateMiddle.render?.real ?? 0,
          interiorSceneReal: stateMiddle.interiorScene?.real ?? 0,
          schedulerIdle: schedulerIsReady(stateMiddle.scheduler),
        },
        diagnostics: compactedDiagnostics,
        serverErrors: [...serverErrorsForZone],
        viewport: stableValue(stateMiddle.viewport),
        canvas: stableValue(stateMiddle.canvas),
        raf: stableValue(stateMiddle.raf),
        stateStable: {
          ...stateStable,
          beforeStableEqual: stateStable.beforeEqual,
          afterScreenshotStableEqual: stateStable.afterEqual,
        },
        overlayState: screenshotCapture.overlayState,
        screenshot,
        withinRunPixelDiff: screenshotCapture.withinRunPixelDiff,
        descriptiveBand: descriptiveBand(screenshotCapture.buffer),
        checks,
      },
    };
  } finally {
    await context.close().catch(() => {});
  }
}

function assertOutputDirectoryWritable(directory) {
  if (!fs.existsSync(directory)) return;
  const allowed = new Set(buildRfW032ArtifactNames());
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

async function runBrowserEvidence() {
  assertOutputDirectoryWritable(outputDirectory);
  const staticDiagnostics = buildRfW032StaticDiagnostics();
  const plan = buildRfW032ZonePlan(staticDiagnostics);
  const runtime = await createRuntime();
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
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
  try {
    process.stdout.write(
      `[rf-w032] writing ${plan.length} map seam band diagnostics\n`,
    );
    for (let index = 0; index < plan.length; index += 1) {
      const planEntry = plan[index];
      process.stdout.write(
        `[rf-w032] running ${index + 1}/${plan.length} `
        + `zone ${planEntry.zoneId} (${planEntry.zoneName}) `
        + `kind=${planEntry.capture.kind} `
        + `target=(${planEntry.capture.target.x},`
        + `${planEntry.capture.target.y}) `
        + `offset=${planEntry.capture.seamOffset ?? 'n/a'}\n`,
      );
      const result = await runZone(
        browser,
        runtime,
        planEntry,
        index,
        staticDiagnostics,
      );
      records.push(result.record);
      screenshotBuffers.set(planEntry.zoneId, result.buffer);
      if (result.record.diagnostics.consoleErrors.length > 0) {
        throw new Error(
          `Zone ${planEntry.zoneId} console errors: `
          + result.record.diagnostics.consoleErrors.join('; '),
        );
      }
      process.stdout.write(
        `[rf-w032] captured zone ${planEntry.zoneId} `
        + `${result.record.screenshot.sha256}\n`,
      );
    }
    assert.deepEqual(
      runtime.serverErrors,
      [],
      `server logger errors: ${runtime.serverErrors.join('; ')}`,
    );
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const entry of plan) {
      fs.writeFileSync(
        path.join(outputDirectory, entry.capture.path),
        screenshotBuffers.get(entry.zoneId),
      );
    }
    const artifacts = buildRfW032Artifacts({
      runtimeZones: records,
      staticDiagnostics,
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
      path.join(outputDirectory, DIAGNOSTICS_JSON),
      artifacts.diagnosticsJson,
    );
    fs.writeFileSync(
      path.join(outputDirectory, MANIFEST_JSON),
      artifacts.manifestJson,
    );
    const mismatches = verifyRfW032ArtifactDirectory(outputDirectory);
    if (mismatches.length > 0) {
      throw new Error(`写入后回读失败：${JSON.stringify(mismatches)}`);
    }
    process.stdout.write(
      [
        '[rf-w032] written',
        `zones=${artifacts.report.summary.zones}`,
        `screenshots=${artifacts.report.summary.screenshots}`,
        `legacySeams=${artifacts.report.summary.legacySeams}`,
        `canonical499Seams=${artifacts.report.summary.canonical499Seams}`,
        `seam407To410Ratio=${artifacts.report.summary.seam407To410Ratio}`,
        `e140Closed=${artifacts.report.summary.e140Closed}`,
        `report.sha256=${sha256(Buffer.from(artifacts.reportJson))}`,
        `diagnostics.sha256=${sha256(Buffer.from(artifacts.diagnosticsJson))}`,
        `manifest.sha256=${sha256(Buffer.from(artifacts.manifestJson))}`,
        ...records.map((record) => (
          `zone-${record.zoneId}-band.png ${record.screenshot.sha256}`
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
    '用法：node scripts/qa-rf-w032-map-seam-diagnostics.mjs [--write|--verify|--help]',
    '',
    '  --write   真实 headless Chromium 跑 17 区接缝/控制带并写 21 文件 exact-set',
    '  --verify  只读重算 E136、21 文件 exact-set、PNG 尺寸、报告与 manifest',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

function printReadbackSummary(report, mismatches) {
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MANIFEST_JSON),
  );
  process.stdout.write(
    [
      '[qa-rf-w032-map-seam-diagnostics] readback-match',
      `zones=${report.summary.zones}`,
      `screenshots=${report.summary.screenshots}`,
      `legacySeams=${report.summary.legacySeams}`,
      `canonical499Seams=${report.summary.canonical499Seams}`,
      `seam407To410Ratio=${report.summary.seam407To410Ratio}`,
      `e140Closed=${report.summary.e140Closed}`,
      `allChecksPassed=${report.summary.allChecksPassed}`,
      `diagnosticsClean=${report.summary.diagnosticsClean}`,
      `mismatches=${mismatches.length}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
      ...report.zones.map((zone) => (
        `${zone.screenshot.path} ${zone.screenshot.sha256}`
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
  const mismatches = verifyRfW032ArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const report = readJsonFile(path.join(outputDirectory, REPORT_JSON));
  printReadbackSummary(report, mismatches);
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W032 地图接缝诊断失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}

