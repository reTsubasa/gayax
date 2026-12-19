#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodePng } from '../src/magic-frame-analysis.js';
import { WORLDS, publicWorld } from '../src/worlds.js';
import {
  WATER_RUNTIME_COORDINATE_CONVERSION,
  WATER_RUNTIME_MANIFEST_URL,
  WATER_RUNTIME_SCHEMA,
  buildWaterRuntimeDiagnostics,
  buildWaterRuntimeRenderData,
  isWaterRuntimeAssetUrlAllowed,
  resolveWaterRuntimeZonePlan,
} from '../public/world-renderer.js';
import {
  RF_W031_BROWSER_SCHEMA,
  RF_W031_CAMERA_TOLERANCE,
  RF_W031_CHROME_PATH,
  RF_W031_FIXED_RAF_TIMESTAMP,
  RF_W031_GENERATED_AT,
  RF_W031_IGNORED_UI_REGIONS,
  RF_W031_ISSUE,
  RF_W031_PIXEL_THRESHOLDS,
  RF_W031_PROBES,
  RF_W031_VIEWPORT,
  RF_W031_WORK_ITEM,
  cameraYawTowardPoint,
  normalizeAngle,
  sha256,
  verifyRfW031BrowserArtifacts,
} from './qa-rf-w031-water-runtime-browser.mjs';

export const RF_W031_VERIFIER_SCHEMA =
  'gayax-rf-w031-water-runtime-renderer-verifier-v1';
export const RF_W031_VERIFIER_MANIFEST_SCHEMA =
  'gayax-rf-w031-water-runtime-renderer-verifier-manifest-v1';
export const RF_W031_VERIFIER_TASK = 'RF-W031';
export const RF_W031_VERIFIER_ISSUE = '#103';
export const RF_W031_VERIFIER_GENERATED_AT = '2026-12-19T12:00:00.000Z';
export const RF_W031_VERIFIER_PRE_MAPPING = Object.freeze({
  version: 'v0.4.5',
  changeId: 'V045-01',
  note: '仅建议预映射；不修改公共版本、release map、CHANGELOG 或共享索引',
});
export const RF_W031_VERIFIER_FILE_NAME = 'verification.json';
export const RF_W031_VERIFIER_REPORT_NAME = 'report.md';
export const RF_W031_VERIFIER_MANIFEST_NAME = 'manifest.json';
export const RF_W031_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  RF_W031_VERIFIER_FILE_NAME,
  RF_W031_VERIFIER_REPORT_NAME,
  RF_W031_VERIFIER_MANIFEST_NAME,
].sort());

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultOutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w031-water-runtime-renderer',
);
const browserOutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w031-water-runtime-browser',
);
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const EXPECTED_BASELINE_CONSOLE_ERROR =
  'Failed to load resource: the server responded with a status of 404 (Not Found)';
const W026_FROZEN_FILES = Object.freeze([
  {
    logicalPath: 'gayax-web/test/rf-w026-water-http-world-wiring.test.js',
    bytes: 25876,
    sha256: '550f2d8427868e81ba3062080f1edd784ad4041db2028d77ebb7a91861fa9c2f',
  },
  {
    logicalPath:
      'gayax-web/output/forward-rf-w026-water-http-world-wiring/manifest.json',
    bytes: 47888,
    sha256: 'eeec43d779e0e4a1fbf1cdaea5436fdcd0284ba9f335c216f2a05fdf7f91922d',
  },
  {
    logicalPath:
      'gayax-web/output/forward-rf-w026-water-http-world-wiring/residuals.json',
    bytes: 2218,
    sha256: 'cbe16c9fa482f935b27f6f6a64e9e7a587324ceaf22c2df32f152b2b03b3d771',
  },
  {
    logicalPath:
      'gayax-web/output/forward-rf-w026-water-http-world-wiring/wiring-contract.json',
    bytes: 453403,
    sha256: '29636293563ffb0b396f3ac8cbbe71640020bd466a3f46d95b825738e770f437',
  },
]);
const EXPECTED_RESIDUALS = Object.freeze([
  'original-lighting-fog-reflection-refraction-deferred',
  'transparent-sorting-deferred',
  'particle-evaluation-deferred',
  'uv-controller-runtime-deferred',
  'detail-and-dark-texture-stages-deferred',
]);
const EXPECTED_BROWSER_FILES = Object.freeze([
  'manifest.json',
  'report.json',
  'report.md',
  'w031-zone199-water-off.png',
  'w031-zone199-water-on.png',
  'w031-zone399-water-off.png',
  'w031-zone399-water-on.png',
].sort());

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

function readRepoBuffer(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath));
}

function readRepoText(logicalPath) {
  return readRepoBuffer(logicalPath).toString('utf8');
}

function identityForLogicalPath(logicalPath, { binary = false } = {}) {
  const buffer = readRepoBuffer(logicalPath);
  return {
    logicalPath,
    bytes: buffer.length,
    lines: binary ? null : lineCount(buffer.toString('utf8')),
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

function createRecorder() {
  const rows = [];
  return {
    check(id, actual, expected, detail = null) {
      let passed = false;
      try {
        assert.deepEqual(actual, expected);
        passed = true;
      } catch {
        passed = false;
      }
      const row = {
        id,
        passed,
        detail: detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
      };
      rows.push(row);
      if (!passed) {
        throw new Error(
          `RF-W031 verifier assertion failed: ${id}: ${row.detail}`,
        );
      }
    },
    checkTruthy(id, condition, detail = '') {
      const passed = Boolean(condition);
      rows.push({ id, passed, detail: String(detail) });
      if (!passed) {
        throw new Error(
          `RF-W031 verifier assertion failed: ${id}: ${detail}`,
        );
      }
    },
    rows() {
      return rows.map((row) => ({ ...row }));
    },
  };
}

function worldFor(zoneId) {
  return publicWorld(WORLDS.get(String(zoneId)));
}

function readWaterFixture(nifId) {
  const root = path.join(webRoot, 'imports', 'gayax-water-assets');
  return {
    scene: JSON.parse(
      fs.readFileSync(path.join(root, 'scenes', `${nifId}.json`), 'utf8'),
    ),
    nifBuffer: fs.readFileSync(
      path.join(root, 'source', 'nif', `${nifId}.nif`),
    ),
  };
}

function functionSection(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) return '';
  const next = source.indexOf('\nexport function ', start + marker.length);
  return source.slice(start, next < 0 ? source.length : next);
}

function expectedRequests(probe) {
  const nifs = probe.zoneId === '199'
    ? ['w100', 'w101', 'w102', 'w103', 'w104']
    : ['w300', 'w301', 'w302', 'w303', 'w304'];
  const paths = [
    WATER_RUNTIME_MANIFEST_URL,
    `/api/water-assets/zones/${probe.zoneId}`,
    ...nifs.map((nifId) => `/api/water-assets/scenes/${nifId}.json`),
    ...nifs.map((nifId) => `/api/water-assets/nifs/${nifId}.nif`),
    ...probe.textures.map((fileName) => (
      `/api/water-assets/textures/${fileName}`
    )),
  ].flatMap((pathname) => [pathname, pathname]).sort();
  return paths.map((pathname) => ({ method: 'GET', pathname }));
}

function isInsideIgnoredUiRegion(x, y) {
  return RF_W031_IGNORED_UI_REGIONS.some((region) => (
    x >= region.x
    && x < region.x + region.width
    && y >= region.y
    && y < region.y + region.height
  ));
}

function recomputePixelDiff(onBuffer, offBuffer) {
  const left = decodePng(onBuffer);
  const right = decodePng(offBuffer);
  assert.equal(left.width, right.width);
  assert.equal(left.height, right.height);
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
  for (let y = 0; y < left.height; y += 1) {
    for (let x = 0; x < left.width; x += 1) {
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

function verifySourceAndPureContracts(recorder) {
  const rendererPath = 'gayax-web/public/world-renderer.js';
  const testPath = 'gayax-web/test/rf-w031-water-runtime-renderer.test.js';
  const qaPath =
    'gayax-web/scripts/qa-rf-w031-water-runtime-browser.mjs';
  const verifierPath =
    'gayax-web/scripts/verify-rf-w031-water-runtime-renderer.mjs';
  const rendererSource = readRepoText(rendererPath);
  const testSource = readRepoText(testPath);
  const qaSource = readRepoText(qaPath);

  recorder.check(
    'renderer.schema',
    WATER_RUNTIME_SCHEMA,
    'gayax-rf-w031-water-runtime-renderer-v1',
  );
  recorder.check(
    'renderer.manifestUrl',
    WATER_RUNTIME_MANIFEST_URL,
    '/api/water-assets/manifest',
  );
  recorder.check(
    'renderer.coordinateConversion',
    WATER_RUNTIME_COORDINATE_CONVERSION,
    'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
  );
  for (const [url, kind, expectedId] of [
    ['/api/water-assets/manifest', 'manifest', null],
    ['/api/water-assets/zones/199', 'zone', '199'],
    ['/api/water-assets/scenes/w100.json', 'scene', 'w100'],
    ['/api/water-assets/nifs/w100.nif', 'nif', 'w100'],
    ['/api/water-assets/textures/w100_00.png', 'texture', 'w100_00.png'],
  ]) {
    recorder.checkTruthy(
      `renderer.whitelist.${url}`,
      isWaterRuntimeAssetUrlAllowed(url, kind, expectedId),
      url,
    );
  }
  for (const url of [
    '/api/water-assets/nifs/../w100.nif',
    '/api/water-assets/nifs/w100.nif?x=1',
    '/api/water-assets/nifs/w999.nif',
    'https://example.invalid/api/water-assets/nifs/w100.nif',
  ]) {
    recorder.checkTruthy(
      `renderer.reject.${url}`,
      !isWaterRuntimeAssetUrlAllowed(url, 'nif', 'w100'),
      url,
    );
  }

  const plan199 = resolveWaterRuntimeZonePlan(worldFor('199'));
  const plan299 = resolveWaterRuntimeZonePlan(worldFor('299'));
  const plan410 = resolveWaterRuntimeZonePlan(worldFor('410'));
  const plan499 = resolveWaterRuntimeZonePlan(worldFor('499'));
  recorder.check('planner.199.eligible', plan199.eligibleEntries.map((entry) => entry.nifId), [
    'w100',
    'w101',
    'w102',
    'w103',
    'w104',
  ]);
  recorder.check('planner.299.blocked', plan299.blockedEntries.map((entry) => entry.nifId).sort(), [
    'w202',
    'w203',
  ]);
  recorder.check('planner.410.eligible', plan410.eligibleEntries.length, 0);
  recorder.check('planner.410.blocked', plan410.blockedEntries.length, 8);
  recorder.check('planner.499.eligible', plan499.eligibleEntries.length, 8);
  recorder.check(
    'planner.nonModern.notApplicable',
    resolveWaterRuntimeZonePlan(worldFor('120')).applicable,
    false,
  );

  for (const fixture of [
    {
      nifId: 'w100',
      zoneId: '199',
      texture: 'w100_00.png',
      shapeCount: 2,
      vertexCount: 289,
      triangleCount: 454,
      min: [-3450 + 10000, -21.53511962890625, 45000 - 30000],
      max: [-2649.99921875 + 10000, -18.07325439453125, 46400 - 30000],
    },
    {
      nifId: 'w300',
      zoneId: '399',
      texture: 'w300_00.png',
      shapeCount: 2,
      vertexCount: 1538,
      triangleCount: 2664,
      min: [25400 - 25000, 234.8433349609375, 25000 - 20000],
      max: [30000 - 25000, 234.8433349609375, 29700 - 20000],
    },
  ]) {
    const { scene, nifBuffer } = readWaterFixture(fixture.nifId);
    const renderData = buildWaterRuntimeRenderData({
      scene,
      nifBuffer,
      zoneBounds: worldFor(fixture.zoneId).waterPlacement.bounds,
      textureWhitelist: new Set([fixture.texture]),
    });
    recorder.check(
      `geometry.${fixture.nifId}.shapes`,
      renderData.shapes.length,
      fixture.shapeCount,
    );
    recorder.check(
      `geometry.${fixture.nifId}.vertices`,
      renderData.stats.vertexCount,
      fixture.vertexCount,
    );
    recorder.check(
      `geometry.${fixture.nifId}.triangles`,
      renderData.stats.triangleCount,
      fixture.triangleCount,
    );
    recorder.check(
      `geometry.${fixture.nifId}.boundsMin`,
      renderData.stats.bounds.min,
      fixture.min,
    );
    recorder.check(
      `geometry.${fixture.nifId}.boundsMax`,
      renderData.stats.bounds.max,
      fixture.max,
    );
    recorder.check(
      `geometry.${fixture.nifId}.blend`,
      renderData.shapes.map((shape) => ({
        blend: shape.alpha.blend,
        source: shape.alpha.sourceBlendName,
        destination: shape.alpha.destinationBlendName,
      })),
      renderData.shapes.map(() => ({
        blend: true,
        source: 'SRC_ALPHA',
        destination: 'ONE_MINUS_SRC_ALPHA',
      })),
    );
  }

  const drawSection = functionSection(
    rendererSource,
    'export function drawWaterRuntimeGpu(',
  );
  recorder.checkTruthy(
    'renderer.shaderOutput',
    rendererSource.includes(
      'outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
    ),
    'water fragment output uses texture RGB/A, diffuse and opacity',
  );
  recorder.checkTruthy(
    'renderer.drawDepthFunc',
    drawSection.includes('gl.depthFunc(gl.LEQUAL)'),
    'depth test LEQUAL',
  );
  recorder.checkTruthy(
    'renderer.drawBlendFunc',
    drawSection.includes(
      'gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)',
    ),
    'blend SRC_ALPHA / ONE_MINUS_SRC_ALPHA',
  );
  recorder.checkTruthy(
    'renderer.drawDepthMask',
    drawSection.includes('gl.depthMask(false)')
      && drawSection.includes('gl.depthMask(true)'),
    'depth mask disabled for water and restored',
  );
  recorder.checkTruthy(
    'renderer.drawCullDisabled',
    drawSection.includes('gl.disable(gl.CULL_FACE)'),
    'water culling disabled',
  );
  recorder.check(
    'renderer.preloadCallSites',
    rendererSource.split('preloadWaterRuntime(worldInput, requestGeneration)')
      .length - 1,
    3,
  );
  recorder.checkTruthy(
    'renderer.geometryDecoder',
    rendererSource.includes("block.type !== 'NiTriShapeData'")
      && rendererSource.includes("'WATER_NIF_TRUNCATED'"),
    'NiTriShapeData decoder and truncation guard present',
  );
  recorder.checkTruthy(
    'renderer.failClosedCode',
    rendererSource.includes("'WATER_RUNTIME_FETCH_FAILED'")
      && rendererSource.includes("'WATER_RUNTIME_HASH_MISMATCH'"),
    'fetch and hash failures fail closed',
  );

  const diag = buildWaterRuntimeDiagnostics({
    worldId: '199',
    plan: plan199,
    status: 'error',
    entries: [],
    errors: [{ code: 'WATER_RUNTIME_FETCH_FAILED', status: 404 }],
  });
  recorder.check('diagnostics.errorFlags', {
    rendererWired: diag.rendererWired,
    runtimeVisible: diag.runtimeVisible,
    realtimeWaterWired: diag.realtimeWaterWired,
    collisionWired: diag.collisionWired,
    swimmingWired: diag.swimmingWired,
    serverWaterEntities: diag.serverWaterEntities,
    blockers: diag.blockers,
  }, {
    rendererWired: false,
    runtimeVisible: false,
    realtimeWaterWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
    blockers: ['renderer-fetch-and-draw', 'realtime-water-state'],
  });

  const testNames = [...testSource.matchAll(/^test\('([^']+)'/gmu)]
    .map((match) => match[1]);
  recorder.check('test.count', testNames.length, 7);
  recorder.checkTruthy(
    'test.zone399Coverage',
    testNames.some((name) => name.includes('zone 399')),
    'Zone 399 GPU/loopback test present',
  );
  recorder.checkTruthy(
    'test.failClosedCoverage',
    testNames.some((name) => name.includes('fail closed')),
    'fail-closed test present',
  );
  recorder.checkTruthy(
    'qa.browserScriptSchema',
    qaSource.includes(
      "'gayax-rf-w031-water-runtime-browser-v1'",
    )
      && qaSource.includes('chromium.launch')
      && qaSource.includes("document.querySelector('#gameCanvas')"),
    'browser QA uses real Chromium and canvas evidence',
  );

  return {
    sourceIdentities: [
      identityForLogicalPath(rendererPath),
      identityForLogicalPath(testPath),
      identityForLogicalPath(qaPath),
      identityForLogicalPath(verifierPath),
      identityForLogicalPath(
        'gayax-web/imports/gayax-water-assets/scenes/w100.json',
      ),
      identityForLogicalPath(
        'gayax-web/imports/gayax-water-assets/source/nif/w100.nif',
        { binary: true },
      ),
      identityForLogicalPath(
        'gayax-web/imports/gayax-water-assets/scenes/w300.json',
      ),
      identityForLogicalPath(
        'gayax-web/imports/gayax-water-assets/source/nif/w300.nif',
        { binary: true },
      ),
    ],
    testNames,
  };
}

function verifyBrowserArtifacts(recorder) {
  const mismatches = verifyRfW031BrowserArtifacts(browserOutputDirectory);
  recorder.check('browser.artifactReadbackMismatches', mismatches, []);

  const browserFiles = fs.readdirSync(browserOutputDirectory).sort();
  recorder.check('browser.exactFileSet', browserFiles, [...EXPECTED_BROWSER_FILES]);
  const report = JSON.parse(fs.readFileSync(
    path.join(browserOutputDirectory, 'report.json'),
    'utf8',
  ));
  recorder.check('browser.schema', report.schema, RF_W031_BROWSER_SCHEMA);
  recorder.check('browser.status', report.status, 'passed');
  recorder.check('browser.generatedAt', report.generatedAt, RF_W031_GENERATED_AT);
  recorder.check('browser.workItem', report.workItem, RF_W031_WORK_ITEM);
  recorder.check('browser.issue', report.issue, RF_W031_ISSUE);
  recorder.check('browser.browserPath', report.browser, RF_W031_CHROME_PATH);
  recorder.check('browser.viewport', report.viewport, { ...RF_W031_VIEWPORT });
  recorder.check('browser.summary', report.summary, {
    assertionsPassed: 11,
    assertionsTotal: 11,
    probes: 2,
    screenshots: 4,
    mainConsoleErrors: 0,
    mainPageErrors: 0,
    mainRequestFailures: 0,
    mainFailedResponses: 0,
    baselineExpectedWater404: 4,
    baselineOtherDiagnostics: 0,
    serverErrors: 0,
  });
  recorder.checkTruthy(
    'browser.allAssertionsPassed',
    Object.values(report.assertions ?? {}).every(Boolean)
      && Object.keys(report.assertions ?? {}).length === 11,
    `${Object.values(report.assertions ?? {}).filter(Boolean).length}/11`,
  );
  recorder.check('browser.probeCount', report.probes.length, 2);

  const probesSummary = [];
  for (let index = 0; index < report.probes.length; index += 1) {
    const probe = RF_W031_PROBES[index];
    const entry = report.probes[index];
    recorder.check(`probe.${probe.zoneId}.id`, entry.zoneId, probe.zoneId);
    recorder.check(`probe.${probe.zoneId}.name`, entry.name, probe.name);
    recorder.check(`probe.${probe.zoneId}.observer`, entry.observer, {
      ...probe.observer,
    });
    recorder.check(`probe.${probe.zoneId}.waterTarget`, entry.waterTarget, {
      ...probe.waterTarget,
    });
    recorder.check(`probe.${probe.zoneId}.identity`, entry.identity, {
      characterId: index + 1,
      characterName: `水体观察${String(index + 1).padStart(2, '0')}`,
      persisted: {
        worldId: probe.zoneId,
        x: probe.observer.x,
        y: probe.observer.y,
      },
    });
    const expectedStage = {
      actorId: String(index + 1),
      worldId: probe.zoneId,
      modelId: 'p0001',
      real: 1,
      fallback: 0,
      loading: 0,
    };
    recorder.check(`probe.${probe.zoneId}.on.lobbyStage`, entry.waterOn.lobbyStage, expectedStage);
    recorder.check(`probe.${probe.zoneId}.off.lobbyStage`, entry.waterOff.lobbyStage, expectedStage);
    for (const mode of ['waterOn', 'waterOff']) {
      recorder.check(`probe.${probe.zoneId}.${mode}.frame`, entry[mode].frameState, {
        mode: 'frozen',
        timestamp: round(RF_W031_FIXED_RAF_TIMESTAMP + 800, 6),
      });
      const camera = entry[mode].camera;
      const expectedYaw = cameraYawTowardPoint(
        probe.observer,
        probe.waterTarget,
      );
      recorder.checkTruthy(
        `probe.${probe.zoneId}.${mode}.cameraYaw`,
        Math.abs(normalizeAngle(camera.yaw - expectedYaw))
          <= RF_W031_CAMERA_TOLERANCE.yaw,
        `${camera.yaw} vs ${round(expectedYaw, 6)}`,
      );
      recorder.checkTruthy(
        `probe.${probe.zoneId}.${mode}.cameraPitch`,
        Math.abs(camera.pitch - probe.camera.pitch)
          <= RF_W031_CAMERA_TOLERANCE.pitch,
        `${camera.pitch} vs ${probe.camera.pitch}`,
      );
      recorder.checkTruthy(
        `probe.${probe.zoneId}.${mode}.cameraDistance`,
        Math.abs(camera.distance - probe.camera.distance)
          <= RF_W031_CAMERA_TOLERANCE.distance,
        `${camera.distance} vs ${probe.camera.distance}`,
      );
      recorder.checkTruthy(
        `probe.${probe.zoneId}.${mode}.cameraFinite`,
        camera.target.every(Number.isFinite) && camera.eye.every(Number.isFinite),
        `target=${JSON.stringify(camera.target)} eye=${JSON.stringify(camera.eye)}`,
      );
    }
    recorder.check(`probe.${probe.zoneId}.cameraStable`, entry.waterOn.camera, entry.waterOff.camera);
    recorder.check(`probe.${probe.zoneId}.cameraSetupStable`, entry.waterOn.cameraSetup, entry.waterOff.cameraSetup);
    recorder.check(`probe.${probe.zoneId}.canvasRect`, entry.waterOn.canvasRect, {
      x: 0,
      y: 0,
      width: RF_W031_VIEWPORT.width,
      height: RF_W031_VIEWPORT.height,
    });

    const expectedWaterAssets = {
      ...probe.expected,
      schema: 'gayax-rf-w031-water-runtime-renderer-v1',
      status: 'ready',
      worldId: probe.zoneId,
      manifestFetched: true,
      zoneFetched: true,
      manifestNifCount: 27,
      manifestPngCount: 38,
      sceneLoadedCount: 5,
      drawnNifCount: 5,
      runtimeVisibleCount: 5,
      rendererWired: true,
      runtimeVisible: true,
      realtimeWaterWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
      blockers: ['realtime-water-state'],
      errors: [],
    };
    for (const [key, expected] of Object.entries(expectedWaterAssets)) {
      recorder.check(
        `probe.${probe.zoneId}.waterOn.waterAssets.${key}`,
        entry.waterOn.waterAssets[key],
        expected,
      );
    }
    for (const residual of EXPECTED_RESIDUALS) {
      recorder.checkTruthy(
        `probe.${probe.zoneId}.residual.${residual}`,
        entry.waterOn.waterAssets.residuals.includes(residual),
        residual,
      );
    }
    recorder.checkTruthy(
      `probe.${probe.zoneId}.renderInvariant`,
      entry.waterOn.render.total > 0
        && entry.waterOn.render.real === entry.waterOn.render.total
        && entry.waterOn.render.fallback === 0
        && entry.waterOn.render.loading === 0
        && Object.keys(entry.waterOn.render.fallbackReasons).length === 0,
      JSON.stringify(entry.waterOn.render),
    );
    recorder.checkTruthy(
      `probe.${probe.zoneId}.environmentInvariant`,
      entry.waterOn.environment.total === (probe.zoneId === '199' ? 307 : 156)
        && entry.waterOn.environment.recordCount === entry.waterOn.environment.total
        && entry.waterOn.environment.eligibleCount > 0
        && entry.waterOn.environment.pendingCount === 0
        && entry.waterOn.environment.loading === 0
        && entry.waterOn.environment.drawCalls >= 0
        && entry.waterOn.environment.drawCalls <= entry.waterOn.environment.total,
      JSON.stringify(entry.waterOn.environment),
    );
    recorder.check(`probe.${probe.zoneId}.renderStable`, entry.waterOn.render, entry.waterOff.render);
    recorder.check(
      `probe.${probe.zoneId}.environmentStable`,
      entry.waterOn.environment,
      entry.waterOff.environment,
    );

    const expectedMainRequests = expectedRequests(probe);
    recorder.check(
      `probe.${probe.zoneId}.on.waterRequests`,
      entry.waterOn.diagnostics.waterRequests,
      expectedMainRequests,
    );
    recorder.check(
      `probe.${probe.zoneId}.on.requestCount`,
      entry.waterOn.diagnostics.requestCategories.waterAssets,
      38,
    );
    for (const key of [
      'consoleErrors',
      'pageErrors',
      'requestFailures',
      'failedResponses',
    ]) {
      recorder.check(
        `probe.${probe.zoneId}.on.${key}`,
        entry.waterOn.diagnostics[key],
        [],
      );
    }

    recorder.check(
      `probe.${probe.zoneId}.off.consoleErrors`,
      entry.waterOff.diagnostics.consoleErrors,
      [
        EXPECTED_BASELINE_CONSOLE_ERROR,
        EXPECTED_BASELINE_CONSOLE_ERROR,
      ],
    );
    recorder.check(
      `probe.${probe.zoneId}.off.failedResponses`,
      entry.waterOff.diagnostics.failedResponses,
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
    );
    recorder.check(
      `probe.${probe.zoneId}.off.waterRequests`,
      entry.waterOff.diagnostics.waterRequests,
      [
        { method: 'GET', pathname: '/api/water-assets/manifest' },
        { method: 'GET', pathname: '/api/water-assets/manifest' },
      ],
    );
    recorder.check(
      `probe.${probe.zoneId}.off.waterAssets`,
      {
        status: entry.waterOff.waterAssets.status,
        manifestFetched: entry.waterOff.waterAssets.manifestFetched,
        zoneFetched: entry.waterOff.waterAssets.zoneFetched,
        gpuUploadedShapeCount: entry.waterOff.waterAssets.gpuUploadedShapeCount,
        textureUploadedCount: entry.waterOff.waterAssets.textureUploadedCount,
        drawCalls: entry.waterOff.waterAssets.drawCalls,
        drawnNifCount: entry.waterOff.waterAssets.drawnNifCount,
        rendererWired: entry.waterOff.waterAssets.rendererWired,
        runtimeVisible: entry.waterOff.waterAssets.runtimeVisible,
        blockers: entry.waterOff.waterAssets.blockers,
        errors: entry.waterOff.waterAssets.errors,
      },
      {
        status: 'error',
        manifestFetched: false,
        zoneFetched: false,
        gpuUploadedShapeCount: 0,
        textureUploadedCount: 0,
        drawCalls: 0,
        drawnNifCount: 0,
        rendererWired: false,
        runtimeVisible: false,
        blockers: [
          'renderer-fetch-and-draw',
          'realtime-water-state',
        ],
        errors: [{
          code: 'WATER_RUNTIME_FETCH_FAILED',
          message: '水体资源响应失败：/api/water-assets/manifest (404)',
          status: 404,
        }],
      },
    );

    const onPath = `w031-zone${probe.zoneId}-water-on.png`;
    const offPath = `w031-zone${probe.zoneId}-water-off.png`;
    const onBuffer = fs.readFileSync(path.join(browserOutputDirectory, onPath));
    const offBuffer = fs.readFileSync(path.join(browserOutputDirectory, offPath));
    recorder.check(
      `probe.${probe.zoneId}.on.pngDimensions`,
      pngDimensions(onBuffer),
      {
        width: RF_W031_VIEWPORT.width,
        height: RF_W031_VIEWPORT.height,
      },
    );
    recorder.check(
      `probe.${probe.zoneId}.off.pngDimensions`,
      pngDimensions(offBuffer),
      {
        width: RF_W031_VIEWPORT.width,
        height: RF_W031_VIEWPORT.height,
      },
    );
    const pixelDiff = recomputePixelDiff(onBuffer, offBuffer);
    recorder.check(
      `probe.${probe.zoneId}.pixelDiff`,
      entry.pixelDiff,
      pixelDiff,
    );
    recorder.checkTruthy(
      `probe.${probe.zoneId}.visibleThreshold`,
      pixelDiff.changedPixels
        >= RF_W031_PIXEL_THRESHOLDS.minimumChangedPixels
      && pixelDiff.stronglyChangedPixels
        >= RF_W031_PIXEL_THRESHOLDS.minimumStronglyChangedPixels
      && pixelDiff.meanAbsoluteChannelDelta
        >= RF_W031_PIXEL_THRESHOLDS.minimumMeanAbsoluteChannelDelta,
      `${pixelDiff.changedPixels}/${pixelDiff.stronglyChangedPixels}/${pixelDiff.meanAbsoluteChannelDelta}`,
    );
    probesSummary.push({
      zoneId: probe.zoneId,
      shapes: entry.waterOn.waterAssets.drawnShapeCount,
      triangles: entry.waterOn.waterAssets.triangles,
      vertices: entry.waterOn.waterAssets.vertices,
      textures: entry.waterOn.waterAssets.textureUploadedCount,
      drawCalls: entry.waterOn.waterAssets.drawCalls,
      changedPixels: pixelDiff.changedPixels,
      stronglyChangedPixels: pixelDiff.stronglyChangedPixels,
      meanAbsoluteChannelDelta: pixelDiff.meanAbsoluteChannelDelta,
      onScreenshot: {
        path: onPath,
        bytes: onBuffer.length,
        sha256: sha256(onBuffer),
      },
      offScreenshot: {
        path: offPath,
        bytes: offBuffer.length,
        sha256: sha256(offBuffer),
      },
    });
  }

  const browserArtifacts = EXPECTED_BROWSER_FILES.map((fileName) => {
    const buffer = fs.readFileSync(
      path.join(browserOutputDirectory, fileName),
    );
    return {
      fileName,
      bytes: buffer.length,
      lines: fileName.endsWith('.png')
        ? null
        : lineCount(buffer.toString('utf8')),
      sha256: sha256(buffer),
    };
  });
  return {
    browserArtifacts,
    probesSummary,
    reportSummary: report.summary,
  };
}

function verifyHistoricalBoundaries(recorder) {
  const actual = W026_FROZEN_FILES.map((expected) => {
    const buffer = readRepoBuffer(expected.logicalPath);
    return {
      logicalPath: expected.logicalPath,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  });
  recorder.check(
    'historical.w026FrozenHashes',
    actual,
    W026_FROZEN_FILES.map((entry) => ({ ...entry })),
  );
  const residuals = JSON.parse(readRepoText(W026_FROZEN_FILES[2].logicalPath));
  recorder.check('historical.w026ResidualState', {
    w019R06Status: residuals.w019R06Status,
    runtimeClaim: residuals.runtimeClaim,
    runtimeVisible: residuals.runtimeVisible,
    residualCount: residuals.residualCount,
  }, {
    w019R06Status: 'open',
    runtimeClaim: false,
    runtimeVisible: 0,
    residualCount: 6,
  });
  const w026Test = readRepoText(W026_FROZEN_FILES[0].logicalPath);
  const w025Test = readRepoText(
    'gayax-web/test/water-runtime-assets.test.js',
  );
  const rendererText = readRepoText('gayax-web/public/world-renderer.js');
  recorder.checkTruthy(
    'historical.w026FrozenRendererProbe',
    w026Test.includes('rendererApi: false'),
    'W026 frozen probe still expects dormant rendererApi=false',
  );
  recorder.checkTruthy(
    'historical.w025SchemaSubstringConflict',
    w025Test.includes('must not import the dormant adapter in RF-W025')
      && rendererText.includes('gayax-rf-w025-water-runtime-assets-v1-'),
    'W025 substring probe conflicts with W031 consuming the RF-W025 schemas',
  );

  return {
    w026FrozenFiles: actual,
    historicalConflicts: [
      {
        id: 'RF-W031-R06',
        source: 'gayax-web/test/rf-w026-water-http-world-wiring.test.js',
        detail: 'W026 fixed source probe expects rendererApi=false; W031 intentionally wires renderer fetch/decode/upload/draw. History is not rewritten; RF-W031 verifier is the live gate.',
      },
      {
        id: 'RF-W031-R06-W025',
        source: 'gayax-web/test/water-runtime-assets.test.js',
        detail: 'W025 substring probe forbids the literal water-runtime-assets in world-renderer.js; W031 references the RF-W025 manifest/zone schema strings without importing the dormant adapter.',
      },
    ],
  };
}

function buildVerificationCore() {
  const recorder = createRecorder();
  const source = verifySourceAndPureContracts(recorder);
  const browser = verifyBrowserArtifacts(recorder);
  const historical = verifyHistoricalBoundaries(recorder);
  const assertions = recorder.rows();
  const summary = {
    checked: assertions.length,
    matched: assertions.filter((entry) => entry.passed).length,
    failed: assertions.filter((entry) => !entry.passed).length,
  };
  return {
    assertionRows: assertions,
    source,
    browser,
    historical,
    summary,
  };
}

function buildMarkdown(verification, kernel) {
  const lines = [
    '# RF-W031 水体运行态渲染首切片独立验证',
    '',
    `- 工作项：\`${RF_W031_VERIFIER_TASK}\`；Issue：\`${RF_W031_VERIFIER_ISSUE}\``,
    `- 状态：\`${verification.status}\``,
    `- 断言：\`${kernel.summary.matched}/${kernel.summary.checked}\``,
    `- 预映射建议：\`${verification.preMappedRelease.version} / ${verification.preMappedRelease.changeId}\``,
    '',
    '## 浏览器证据',
    '',
    '| Zone | Shape / Triangle / Vertex | Textures | Draw | A/B 变化像素（强） | 平均通道差 |',
    '| ---: | --- | ---: | ---: | ---: | ---: |',
    ...kernel.browser.probesSummary.map((probe) => (
      `| ${probe.zoneId} | ${probe.shapes}/${probe.triangles}/${probe.vertices} | ${probe.textures} | ${probe.drawCalls} | ${probe.changedPixels} (${probe.stronglyChangedPixels}) | ${probe.meanAbsoluteChannelDelta} |`
    )),
    '',
    `- 浏览器：\`${RF_W031_CHROME_PATH}\`；视口 \`${RF_W031_VIEWPORT.width}×${RF_W031_VIEWPORT.height}\``,
    `- 主运行诊断：console \`${kernel.browser.reportSummary.mainConsoleErrors}\` / page \`${kernel.browser.reportSummary.mainPageErrors}\` / request \`${kernel.browser.reportSummary.mainRequestFailures}\` / HTTP≥400 \`${kernel.browser.reportSummary.mainFailedResponses}\` / server \`${kernel.browser.reportSummary.serverErrors}\``,
    `- A/B 基线：\`${kernel.browser.reportSummary.baselineExpectedWater404}\` 个预期 manifest 404；其余诊断 \`${kernel.browser.reportSummary.baselineOtherDiagnostics}\``,
    '',
    '## 独立断言类别',
    '',
    '- 源码与纯几何合同：schema、五路由白名单、`NiTriShapeData`、坐标转换、`SRC_ALPHA/ONE_MINUS_SRC_ALPHA`、shader 输出、深度/混合/CULL 状态、两处入口预载、失败闭合与诊断四 false。',
    '- 浏览器产物：exact-set、字节数、PNG 尺寸、SHA-256、固定相机/冻结帧、38 条主运行白名单请求、大厅舞台与游戏 renderer 双预载、A/B 像素独立重算。',
    '- 历史边界：W026 四个历史文件哈希不变，W026/W025 的 dormant 源码探针冲突单独记录，不回写历史产物。',
    '',
    '## 历史冲突',
    '',
    ...kernel.historical.historicalConflicts.map((entry) => (
      `- \`${entry.id}\`：${entry.detail}`
    )),
    '',
    '## 残余',
    '',
    ...verification.residuals.map((entry) => `- ${entry}`),
    '',
    '## 产物',
    '',
    ...kernel.browser.browserArtifacts.map((entry) => (
      `- \`${entry.fileName}\` · ${entry.bytes} B · \`${entry.sha256}\``
    )),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW031VerifierArtifacts() {
  const kernel = buildVerificationCore();
  const verification = {
    schema: RF_W031_VERIFIER_SCHEMA,
    generatedAt: RF_W031_VERIFIER_GENERATED_AT,
    status: 'passed',
    workItem: RF_W031_VERIFIER_TASK,
    issue: RF_W031_VERIFIER_ISSUE,
    preMappedRelease: { ...RF_W031_VERIFIER_PRE_MAPPING },
    originalLocator: [
      'E103/E133：27 个 canonical 水体 NIF、38 PNG/DDS、五 loader family；reverse-row 22/4（199/399）为权威。',
      'E116/E133：坐标合同 nif(x,y,z) -> webgl(x/20,z/20,+y/20)；原版动态符号与 gameplay 仍保持开放。',
      'E136：保留 base/alpha/material 合同；光照、雾、反射折射、detail/dark stage 与透明排序不猜测。',
      'RF-W026：五条白名单 HTTP 路由与世界载荷已闭合；RF-W031 仅接 renderer 运行态 fetch/decode/upload/draw 首切片。',
    ],
    summary: kernel.summary,
    assertions: kernel.assertionRows,
    browser: {
      summary: kernel.browser.reportSummary,
      probes: kernel.browser.probesSummary,
      artifacts: kernel.browser.browserArtifacts,
    },
    sourceIdentities: kernel.source.sourceIdentities,
    testNames: kernel.source.testNames,
    historical: kernel.historical,
    residuals: [
      'RF-W031-R01：原版光照、雾、反射、折射、detail/dark texture stage 与透明排序仍未运行态复现。',
      'RF-W031-R02：particle/GrowFade、NiTriStrips、morph、keyframe 与 UV controller 仍显式 deferred。',
      'RF-W031-R03：realtime 水位/体积状态、碰撞、游泳、氧气、水深、移速与服务器水体实体仍为 false。',
      'RF-W031-R04：299 partial-outside、410 outside-dynamic-verification 与现代区 clipping 策略不放宽。',
      'RF-W031-R05：固定机位证明当前 Web 运行态可见性，不是原版同机位像素 1:1 或部署环境证明；W019-R06 保持 open。',
      'RF-W031-R06：W026/W025 历史 dormant 源码探针按预期与当前接线冲突；历史产物不改写。',
    ],
    boundaries: [
      '仅验证 RF-W031 授权的 renderer、测试、浏览器 QA、verifier、output 与唯一 Obsidian 报告。',
      '未修改 game-app、server、worlds、water-http 路由、共享索引、版本文件、原版归档或 Git/GitHub。',
      '真实浏览器仅访问 127.0.0.1 临时服务；water-off 404 仅为显式 A/B 隔离。',
    ],
  };
  const markdown = buildMarkdown(verification, kernel);
  const files = [
    {
      fileName: RF_W031_VERIFIER_FILE_NAME,
      buffer: Buffer.from(`${JSON.stringify(verification, null, 2)}\n`),
    },
    {
      fileName: RF_W031_VERIFIER_REPORT_NAME,
      buffer: Buffer.from(markdown),
    },
  ].map((entry) => ({
    ...entry,
    record: {
      path: entry.fileName,
      bytes: entry.buffer.length,
      lines: lineCount(entry.buffer.toString('utf8')),
      sha256: sha256(entry.buffer),
    },
  }));
  const exactFileSet = [
    RF_W031_VERIFIER_MANIFEST_NAME,
    ...files.map((entry) => entry.fileName),
  ].sort();
  const manifest = {
    schema: RF_W031_VERIFIER_MANIFEST_SCHEMA,
    generatedAt: RF_W031_VERIFIER_GENERATED_AT,
    workItem: RF_W031_VERIFIER_TASK,
    issue: RF_W031_VERIFIER_ISSUE,
    status: 'passed',
    exactFileSet,
    files: files.map((entry) => entry.record),
    inputs: {
      sourceIdentities: kernel.source.sourceIdentities,
      browserArtifacts: kernel.browser.browserArtifacts,
      w026FrozenFiles: kernel.historical.w026FrozenFiles,
    },
    summary: kernel.summary,
    repro: {
      write: 'node scripts/verify-rf-w031-water-runtime-renderer.mjs --write',
      readback: 'node scripts/verify-rf-w031-water-runtime-renderer.mjs',
    },
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    verification,
    files,
    manifest,
    manifestText,
    allFiles: [
      ...files,
      {
        fileName: RF_W031_VERIFIER_MANIFEST_NAME,
        buffer: Buffer.from(manifestText),
      },
    ],
  };
}

export function verifyRfW031VerifierArtifacts(
  outputDirectory = defaultOutputDirectory,
  built = null,
) {
  const expected = built ?? buildRfW031VerifierArtifacts();
  const mismatches = [];
  if (!fs.existsSync(outputDirectory)) {
    return [{ code: 'output-directory-missing' }];
  }
  const actualFiles = fs.readdirSync(outputDirectory).sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(expected.allFiles
    .map((entry) => entry.fileName)
    .sort())) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expected.allFiles.map((entry) => entry.fileName).sort(),
      actual: actualFiles,
    });
  }
  for (const entry of expected.allFiles) {
    const target = path.join(outputDirectory, entry.fileName);
    if (!fs.existsSync(target)) {
      mismatches.push({
        code: 'file-missing',
        path: entry.fileName,
      });
      continue;
    }
    const actual = fs.readFileSync(target);
    if (actual.length !== entry.buffer.length) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: entry.fileName,
        expected: entry.buffer.length,
        actual: actual.length,
      });
    }
    if (sha256(actual) !== sha256(entry.buffer)) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: entry.fileName,
      });
    }
  }
  return mismatches;
}

export function writeRfW031VerifierArtifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const expected = buildRfW031VerifierArtifacts();
  if (fs.existsSync(outputDirectory)) {
    const unexpected = fs.readdirSync(outputDirectory)
      .filter((fileName) => !RF_W031_VERIFIER_ARTIFACT_NAMES.includes(fileName));
    if (unexpected.length > 0) {
      throw new Error(
        `unexpected RF-W031 verifier output entries: ${unexpected.sort().join(', ')}`,
      );
    }
  } else {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const entry of expected.allFiles) {
    fs.writeFileSync(
      path.join(outputDirectory, entry.fileName),
      entry.buffer,
    );
  }
  const mismatches = verifyRfW031VerifierArtifacts(
    outputDirectory,
    expected,
  );
  if (mismatches.length > 0) {
    throw new Error(`RF-W031 verifier readback failed: ${JSON.stringify(mismatches)}`);
  }
  return expected;
}

function parseArgs(args) {
  const options = {
    help: false,
    write: false,
    verify: false,
  };
  for (const argument of args) {
    if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else if (argument === '--write') {
      options.write = true;
    } else if (argument === '--verify') {
      options.verify = true;
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }
  if (options.write && options.verify) {
    throw new Error('--write and --verify cannot be combined');
  }
  return options;
}

function printHelp() {
  process.stdout.write(
    [
      'Usage: node scripts/verify-rf-w031-water-runtime-renderer.mjs [--write|--verify|--help]',
      '',
      '  --write   build exact-set verifier artifacts and verify readback',
      '  --verify  recompute source/browser/history checks and read back artifacts (default)',
      '  --help    show this message',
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
    const built = writeRfW031VerifierArtifacts();
    const manifestBuffer = built.allFiles.find(
      (entry) => entry.fileName === RF_W031_VERIFIER_MANIFEST_NAME,
    ).buffer;
    process.stdout.write(
      [
        '[verify-rf-w031-water-runtime-renderer] written',
        `status=${built.verification.status}`,
        `assertions=${built.manifest.summary.matched}/${built.manifest.summary.checked}`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
      ].join('\n') + '\n',
    );
    return;
  }
  const expected = buildRfW031VerifierArtifacts();
  const mismatches = verifyRfW031VerifierArtifacts(
    defaultOutputDirectory,
    expected,
  );
  if (mismatches.length > 0) {
    process.stderr.write(`${JSON.stringify(mismatches, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }
  const manifestBuffer = expected.allFiles.find(
    (entry) => entry.fileName === RF_W031_VERIFIER_MANIFEST_NAME,
  ).buffer;
  process.stdout.write(
    [
      '[verify-rf-w031-water-runtime-renderer] readback-match',
      `status=${expected.verification.status}`,
      `assertions=${expected.manifest.summary.matched}/${expected.manifest.summary.checked}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
    ].join('\n') + '\n',
  );
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath)
) {
  main().catch((error) => {
    process.stderr.write(`${error?.stack ?? error}\n`);
    process.exitCode = 1;
  });
}
