import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { PNG } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js';

import { decodePng } from '../src/magic-frame-analysis.js';
import {
  RF_W036_ACTIVE_ZONE_IDS,
  RF_W036_AUDITED_OUTDOOR_ZONE_IDS,
  RF_W036_BROWSER_SCHEMA,
  RF_W036_CATEGORY_IDS,
  RF_W036_CLASSIFICATION_SCHEMA,
  RF_W036_GENERATED_AT,
  RF_W036_ISSUE,
  RF_W036_SCHEMA,
  RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W036_WORK_ITEM,
  buildRfW036ActiveZoneMatrix,
  buildRfW036ClassificationMatrix,
  buildRfW036Report,
  classifySceneGroundingRecord,
  renderRfW036Markdown,
} from '../src/scene-grounding-attribution-qa.js';
import {
  SCENE_GROUNDING_CATEGORY_POLICY,
  resolveSceneGroundingTobTypePolicy,
} from '../src/environment-layout.js';
import {
  RF_W036_EXPECTED_FILES,
  writeRfW036OutputDirectory,
} from '../scripts/qa-rf-w036-scene-grounding-browser.mjs';
import {
  RF_W036_VERIFIER_EXPECTED_FILES,
  verifyRfW036OutputDirectory,
} from '../scripts/verify-rf-w036-scene-grounding-alignment.mjs';

let matrixPromise = null;

function getMatrix() {
  if (!matrixPromise) {
    matrixPromise = Promise.resolve().then(() => (
      buildRfW036ClassificationMatrix()
    ));
  }
  return matrixPromise;
}

const RF_W036_CHECK_IDS = Object.freeze([
  'worldNameExact',
  'fixturePositionExact',
  'environmentReady',
  'vegetationReady',
  'scatterReady',
  'sceneDrawn',
  'targetAssetReady',
  'characterRenderReady',
  'baseMapWorldExact',
  'baseMapLayersExact',
  'baseMapTextureReady',
  'clientDetailReady',
  'cameraExact',
  'diagnosticsClean',
  'screenshotValid',
  'viewportExact',
]);

const RF_W036_SYNTHETIC_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'zone499-guojie',
    zoneId: '499',
    zoneName: '国界',
    position: Object.freeze({ x: 15028, y: 12585 }),
    sourceZoneIds: Object.freeze([
      '400', '401', '402', '403', '404', '405',
      '406', '407', '408', '409', '410',
    ]),
    layerCount: 11,
    totals: Object.freeze({ environment: 163, vegetation: 1_812, scatter: 499 }),
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
    screenshot: 'zone499-guojie.png',
  }),
  Object.freeze({
    id: 'zone410-nita',
    zoneId: '410',
    zoneName: '自由城市 妮塔',
    position: Object.freeze({ x: 2500, y: 2500 }),
    sourceZoneIds: Object.freeze(['410']),
    layerCount: 1,
    totals: Object.freeze({ environment: 8, vegetation: 9, scatter: 13 }),
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
    screenshot: 'zone410-nita.png',
  }),
  Object.freeze({
    id: 'zone299-village-weiowa',
    zoneId: '299',
    zoneName: '辽野之国',
    position: Object.freeze({ x: 18612, y: 8133 }),
    sourceZoneIds: Object.freeze(['200', '201', '202', '203', '204']),
    layerCount: 5,
    totals: Object.freeze({
      environment: 384,
      vegetation: 1_176,
      scatter: 2_198,
    }),
    targetInstanceId: null,
    targetAssetId: null,
    cameraRequest: null,
    screenshot: 'zone299-village-weiowa.png',
  }),
  Object.freeze({
    id: 'zone199-bridge-ge-bridge05',
    zoneId: '199',
    zoneName: '北海之国',
    position: Object.freeze({ x: 4739.8, y: 13258.1 }),
    sourceZoneIds: Object.freeze(['100', '101', '102', '103', '104']),
    layerCount: 5,
    totals: Object.freeze({
      environment: 307,
      vegetation: 1_607,
      scatter: 2_561,
    }),
    targetInstanceId: '199:z101:414',
    targetAssetId: 'building-ge-bridge05',
    cameraRequest: Object.freeze({
      yaw: 0.25,
      yawRadians: 0.25,
      pitch: 0.12,
      distance: 60,
      viewport: Object.freeze({ width: 1440, height: 900, deviceScaleFactor: 1 }),
    }),
    screenshot: 'zone199-bridge-ge-bridge05.png',
  }),
]);

let syntheticPngCache = null;

function syntheticPng(width = 1440, height = 900) {
  if (
    syntheticPngCache
    && syntheticPngCache.width === width
    && syntheticPngCache.height === height
  ) {
    return syntheticPngCache.buffer;
  }
  const image = new PNG({ width, height });
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const mixed = Math.imul(x + 1, 374_761_393)
        + Math.imul(y + 1, 668_265_263);
      let value = Math.imul(mixed ^ (mixed >>> 13), 1_274_126_177);
      value ^= value >>> 16;
      const offset = (y * width + x) * 4;
      image.data[offset] = value & 0xff;
      image.data[offset + 1] = (value >>> 8) & 0xff;
      image.data[offset + 2] = (value >>> 16) & 0xff;
      image.data[offset + 3] = 255;
    }
  }
  const buffer = PNG.sync.write(image, {
    colorType: 6,
    filterType: 0,
    deflateLevel: 1,
  });
  syntheticPngCache = { width, height, buffer };
  return buffer;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function pngSampledColorCount(buffer, stride = 13) {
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

function syntheticBrowserEvidence(report) {
  const png = syntheticPng();
  const screenshotSha256 = sha256(png);
  const sampledColorCount = pngSampledColorCount(png);
  const checks = Object.fromEntries(
    RF_W036_CHECK_IDS.map((id) => [id, true]),
  );
  const scenarios = RF_W036_SYNTHETIC_SCENARIOS.map((spec) => {
    const targetModel = spec.targetAssetId
      ? {
        assetId: spec.targetAssetId,
        status: 'ready',
        hasGpu: true,
        error: null,
        primitiveCount: 1,
        drawableBatchCount: 1,
        vertexCount: 24,
        triangleCount: 12,
        textureCount: 1,
      }
      : null;
    const observedCamera = spec.cameraRequest
      ? {
        yaw: spec.cameraRequest.yaw,
        pitch: spec.cameraRequest.pitch,
        distance: spec.cameraRequest.distance,
        effectiveDistance: spec.cameraRequest.distance,
        heightOffset: 11.8,
        target: [0, 0, 0],
        eye: [0, 0, spec.cameraRequest.distance],
      }
      : {
        yaw: 0,
        pitch: 0.19948,
        distance: 34,
        effectiveDistance: 34,
        heightOffset: 11.8,
        target: [0, 0, 0],
        eye: [0, 0, 34],
      };
    return {
      id: spec.id,
      zoneId: spec.zoneId,
      zoneName: spec.zoneName,
      position: { ...spec.position },
      sourceZoneIds: [...spec.sourceZoneIds],
      layerCount: spec.layerCount,
      targetInstanceId: spec.targetInstanceId,
      targetAssetId: spec.targetAssetId,
      screenshot: spec.screenshot,
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        worldId: spec.zoneId,
        x: spec.position.x,
        y: spec.position.y,
        naturalTraversalClaimed: false,
        geometryModified: false,
        note: 'synthetic verifier fixture',
      },
      cameraRequest: spec.cameraRequest
        ? {
          ...spec.cameraRequest,
          viewport: { ...spec.cameraRequest.viewport },
        }
        : null,
      cameraSetup: spec.cameraRequest
        ? { gesture: { drag: { button: 'right' }, wheel: { deltaY: 0 } } }
        : null,
      observed: {
        camera: observedCamera,
        movement: {
          at: 160_000,
          authoritativeX: spec.position.x,
          authoritativeY: spec.position.y,
          visualX: spec.position.x,
          visualY: spec.position.y,
          visualLag: 0,
          predictionError: 0,
          speed: 12,
          z: 0,
          rz: 0,
          grounded: true,
          terrainCollisionUsable: true,
        },
        environment: {
          total: spec.totals.environment,
          considered: spec.totals.environment,
          real: spec.totals.environment,
          skipped: 0,
          loading: 0,
          culled: 0,
          culledByDistance: 0,
          culledByFrustum: 0,
          candidateCount: spec.totals.environment,
          cappedByBudget: 0,
          drawCalls: 1,
          alphaBlendInstances: 0,
          errors: {},
          byKind: {},
          targetDrawn: spec.targetAssetId ? 1 : null,
        },
        vegetation: {
          total: spec.totals.vegetation,
          considered: spec.totals.vegetation,
          real: spec.totals.vegetation,
          loading: 0,
          culled: 0,
          drawCalls: 1,
          errors: {},
          byKind: {},
        },
        scatter: {
          total: spec.totals.scatter,
          considered: spec.totals.scatter,
          real: spec.totals.scatter,
          loading: 0,
          culled: 0,
          drawCalls: 1,
          errors: {},
          byKind: {},
        },
        targetModel,
        render: {
          total: 1,
          real: 1,
          loading: 0,
          fallback: 0,
          errors: {},
        },
        baseMap: {
          worldId: spec.zoneId,
          layerCount: spec.layerCount,
          textureReady: true,
          textureEncoding: 'dds',
          textureFormat: 'DXT1',
          uploadedLayerCount: spec.layerCount,
          failedLayerCount: 0,
          errorCount: 0,
          errors: {},
          blockers: [],
          layers: spec.sourceZoneIds.map((sourceZoneId, layerIndex) => ({
            layerIndex,
            sourceZoneId,
            encoding: 'dds',
            requestedAssetUrl:
              `/api/client-map/assets/base${sourceZoneId}.dds`,
            status: 'ready',
            bytes: 1_024,
            width: 512,
            height: 512,
            mipMapCount: 10,
            fourCC: 'DXT1',
          })),
        },
        clientDetail: {
          status: 'runtime-ready',
          texturesReady: true,
          renderReady: true,
          uploadedDetailLayerCount: 1,
          uploadedDecalLayerCount: 0,
          errors: {},
        },
        terrainDraw: { drawn: 1 },
        raf: { mode: 'frozen', fixedTimestamp: 160_000 },
        viewport: {
          innerWidth: 1440,
          innerHeight: 900,
          scrollWidth: 1440,
          scrollHeight: 900,
        },
        canvas: {
          width: 1440,
          height: 900,
          clientWidth: 1440,
          clientHeight: 900,
        },
        overlayState: { elementCount: 1, visibleOverlayCount: 0 },
        withinRunPixelDiff: {
          dimensionsEqual: true,
          width: 1440,
          height: 900,
          totalPixels: 1_296_000,
          changedPixels: 0,
        },
      },
      diagnostics: {
        consoleErrors: [],
        pageErrors: [],
        requestFailures: [],
        failedResponses: [],
        serverErrors: [],
      },
      screenshotMetadata: {
        path: spec.screenshot,
        width: 1440,
        height: 900,
        bytes: png.length,
        sha256: screenshotSha256,
        sampledColorCount,
        withinRunChangedPixels: 0,
      },
      checks: { ...checks },
    };
  });
  return {
    schema: RF_W036_BROWSER_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    browser: 'headless Chromium + SwiftShader WebGL',
    viewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
    fixedRafTimestamp: 160_000,
    scenarios,
    summary: {
      scenarios: 4,
      passed: 4,
      failed: 0,
      screenshots: 4,
      consoleErrors: 0,
      pageErrors: 0,
      requestFailures: 0,
      failedResponses: 0,
      serverErrors: 0,
    },
    reportSchema: report.schema,
  };
}

test('RF-W036 类型策略表覆盖完整分类面且未知类型 fail-closed', () => {
  assert.deepEqual(
    Object.keys(SCENE_GROUNDING_CATEGORY_POLICY),
    [...RF_W036_CATEGORY_IDS],
  );
  const unknown = resolveSceneGroundingTobTypePolicy(999);
  assert.equal(unknown.categoryIds[0], 'unknown-tob-type');
  assert.equal(unknown.failClosed, true);
  assert.equal(unknown.runtimeCorrectionApproved, false);
  assert.equal(unknown.assetRelocationApproved, false);
  assert.equal(unknown.blocker.code, 'unknown-tob-type-fail-closed');

  const classifiedUnknown = classifySceneGroundingRecord(
    {
      type: 999,
      kind: 'unknown-asset-kind',
      assetId: 'unknown-asset',
    },
    'environment',
  );
  assert.equal(classifiedUnknown.categoryId, 'unknown-tob-type');
  assert.equal(classifiedUnknown.failClosed, true);
  assert.equal(classifiedUnknown.runtimeCorrectionApproved, false);
  assert.equal(classifiedUnknown.assetRelocationApproved, false);

  const type2 = resolveSceneGroundingTobTypePolicy(2);
  assert.deepEqual(type2.categoryIds, ['building', 'bridge']);
  assert.equal(
    classifySceneGroundingRecord(
      {
        type: 2,
        kind: 'building',
        assetId: 'building-ge-bridge05',
      },
      'environment',
    ).categoryId,
    'bridge',
  );
});

test('RF-W036 分类矩阵与 E142 原始/映射/例外/诊断总量精确闭合', async () => {
  const matrix = await getMatrix();
  assert.equal(matrix.schema, RF_W036_CLASSIFICATION_SCHEMA);
  assert.equal(matrix.workItem, RF_W036_WORK_ITEM);
  assert.equal(matrix.issue, RF_W036_ISSUE);
  assert.deepEqual(
    matrix.categories.map((entry) => entry.id),
    [...RF_W036_CATEGORY_IDS],
  );

  assert.deepEqual(matrix.summary.rawReconciliation, {
    rawModernRecords: 13_272,
    mappedSceneRecords: 12_873,
    rawExceptions: 23,
    diagnosticOnlyRecords: 376,
    reconciledRawRecords: 13_272,
    unclassifiedRawRecords: 0,
    rawEqualsMappedPlusExceptionsPlusDiagnostics: true,
  });
  assert.equal(matrix.summary.runtimeCorrectionApplied, false);
  assert.equal(matrix.summary.assetRelocationApplied, 0);
  assert.equal(matrix.summary.defaultPlacementPolicyChanged, false);
  assert.equal(matrix.summary.runtimeCorrectionApprovedCount, 0);

  const expectedRows = {
    building: { raw: 749, mapped: 744, rawExceptions: 5, diagnostic: 0, mismatch: 552 },
    bridge: { raw: 52, mapped: 52, rawExceptions: 0, diagnostic: 0, mismatch: 52 },
    'environment-group': { raw: 306, mapped: 302, rawExceptions: 4, diagnostic: 0, mismatch: 279 },
    'type7-tree': { raw: 3_488, mapped: 3_488, rawExceptions: 0, diagnostic: 0, mismatch: 1_835 },
    'type0-tree': { raw: 1_972, mapped: 1_968, rawExceptions: 4, diagnostic: 0, mismatch: 1_444 },
    'type1-grass': { raw: 193, mapped: 193, rawExceptions: 0, diagnostic: 0, mismatch: 0 },
    'type3-scatter-object': { raw: 5_053, mapped: 5_051, rawExceptions: 2, diagnostic: 0, mismatch: 278 },
    'type4-scatter-special': { raw: 1_083, mapped: 1_075, rawExceptions: 8, diagnostic: 0, mismatch: 118 },
    'type6-noconvert': { raw: 10, mapped: 0, rawExceptions: 0, diagnostic: 10, mismatch: 0 },
    'type10-color-effect': { raw: 366, mapped: 0, rawExceptions: 0, diagnostic: 366, mismatch: 0 },
    'unknown-tob-type': { raw: 0, mapped: 0, rawExceptions: 0, diagnostic: 0, mismatch: 0 },
  };
  for (const category of matrix.categories) {
    assert.deepEqual(
      {
        raw: category.rawRecords,
        mapped: category.mappedRecords,
        rawExceptions: category.rawExceptionRecords,
        diagnostic: category.diagnosticOnlyRecords,
        mismatch: category.groundingMismatchRecords,
      },
      expectedRows[category.id],
      category.id,
    );
    assert.equal(category.runtimeCorrectionApproved, false);
    assert.equal(category.runtimeCorrectionApplied, false);
    assert.equal(category.assetRelocationApplied, 0);
    assert.equal(category.assetRelocationApproved, false);
    assert.ok(category.originalLocator.length > 0, category.id);
    assert.ok(category.requirement.length > 0, category.id);
    assert.ok(category.acceptance.length > 0, category.id);
    assert.ok(category.blocker.code, category.id);
  }
  assert.equal(
    matrix.categories.reduce((sum, row) => sum + row.groundingMismatchRecords, 0),
    4_558,
  );
  assert.deepEqual(matrix.baselineInvariants, {
    groundedChecked: 12_873,
    environmentChecked: 1_098,
    vegetationChecked: 5_649,
    scatterChecked: 6_126,
    floatingCandidates: 80,
    terrainPenetrationCandidates: 3_986,
    unevenSupportCandidates: 3_235,
    groundingMismatchCandidates: 4_558,
    webTransformDrift: 3_675,
    sourceGeometryDesign: 883,
    bridgeRelated: 52,
    boundsOverlapPairs: 609,
    npcOver10Groups: 1_056,
    patrolOver10Nodes: 4,
    rawExceptions: 23,
  });
  assert.deepEqual(matrix.capabilityDeclaration.applied, [
    'classification-matrix',
    'fail-closed-approval-gate',
    'active-zone-matrix',
    'chromium-runtime-diagnostics',
  ]);
  assert.ok(
    matrix.capabilityDeclaration.notApplied.includes('runtime-relocation'),
  );
  assert.ok(
    matrix.capabilityDeclaration.notApplied.includes(
      'default-placement-policy-change',
    ),
  );
});

test('RF-W036 Active17 矩阵保持六区数值与十一室内显式 null', async () => {
  const matrix = await getMatrix();
  const active = buildRfW036ActiveZoneMatrix({
    classificationMatrix: matrix,
  });
  assert.deepEqual(active.activeZoneIds, [...RF_W036_ACTIVE_ZONE_IDS]);
  assert.deepEqual(
    active.auditedOutdoorZoneIds,
    [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
  );
  assert.deepEqual(
    active.explicitlyUnauditedActiveInteriorZoneIds,
    [...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS],
  );
  assert.equal(active.zones.length, 17);
  const audited = active.zones.filter((zone) => zone.mappedBaselineZone);
  const interiors = active.zones.filter(
    (zone) => zone.auditStatus === 'explicitly-unaudited-active-interior',
  );
  assert.deepEqual(audited.map((zone) => zone.zoneId), [
    '199', '299', '399', '410', '499', '599',
  ]);
  assert.deepEqual(interiors.map((zone) => zone.zoneId), [
    '120', '121', '122', '131', '220', '221',
    '222', '320', '321', '322', '520',
  ]);
  for (const zone of interiors) {
    assert.equal(zone.counts, null);
    assert.equal(zone.grounding, null);
    assert.equal(zone.classificationCounts, null);
  }
  assert.deepEqual(
    audited.map((zone) => [
      zone.zoneId,
      zone.counts.rawTotal,
      zone.counts.mappedTotal,
      zone.grounding.groundingMismatch,
    ]),
    [
      ['199', 4_623, 4_475, 1_017],
      ['299', 3_875, 3_758, 920],
      ['399', 1_701, 1_612, 759],
      ['410', 30, 30, 8],
      ['499', 2_519, 2_474, 1_632],
      ['599', 524, 524, 222],
    ],
  );
  assert.equal(active.summary.unauditedCountsRepresentZero, false);
  assert.equal(active.summary.activeZoneCount, 17);
  assert.equal(active.summary.auditedMappedZoneCount, 6);
  assert.equal(active.summary.explicitlyUnauditedActiveInteriorCount, 11);
});

test('RF-W036 report、Markdown 与独立 verifier 的 exact-set/负例闭环', async () => {
  const classificationMatrix = await getMatrix();
  const activeZoneMatrix = buildRfW036ActiveZoneMatrix({
    classificationMatrix,
  });
  const report = buildRfW036Report({
    classificationMatrix,
    activeZoneMatrix,
  });
  assert.equal(report.schema, RF_W036_SCHEMA);
  assert.equal(report.workItem, RF_W036_WORK_ITEM);
  assert.equal(report.issue, RF_W036_ISSUE);
  assert.equal(report.scope.runtimeCorrectionApplied, false);
  assert.equal(report.scope.assetRelocationApplied, 0);

  const browserEvidence = syntheticBrowserEvidence(report);
  const fullReport = buildRfW036Report({
    classificationMatrix,
    activeZoneMatrix,
    browserEvidence,
  });
  const markdown = renderRfW036Markdown(fullReport);
  assert.match(markdown, /RF-W036/);
  assert.match(markdown, /runtimeCorrectionApplied=false/);
  assert.match(markdown, /assetRelocationApplied=0/);
  assert.match(markdown, /unknown-tob-type/);
  assert.match(markdown, /RF-W036-R01/);

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w036-'));
  try {
    const png = syntheticPng();
    writeRfW036OutputDirectory(directory, fullReport, new Map(
      browserEvidence.scenarios.map((scenario) => [
        scenario.screenshot,
        png,
      ]),
    ));
    const valid = verifyRfW036OutputDirectory(directory);
    assert.equal(valid.passed, true, JSON.stringify(valid.mismatches));
    assert.equal(valid.checkedFiles, 9);
    assert.equal(valid.matchedFiles, 9);
    assert.deepEqual(valid.mismatches, []);

    fs.writeFileSync(path.join(directory, 'unexpected.txt'), 'x');
    const extra = verifyRfW036OutputDirectory(directory);
    assert.equal(extra.passed, false);
    assert.ok(extra.mismatches.some((entry) => (
      entry.code === 'exact-file-set-mismatch'
    )));
    fs.rmSync(path.join(directory, 'unexpected.txt'));

    const tamperedPath = path.join(directory, 'zone299-village-weiowa.png');
    const originalPng = fs.readFileSync(tamperedPath);
    fs.writeFileSync(
      tamperedPath,
      Buffer.concat([originalPng, Buffer.from([0])]),
    );
    const tampered = verifyRfW036OutputDirectory(directory);
    assert.equal(tampered.passed, false);
    assert.ok(tampered.mismatches.some((entry) => (
      entry.code === 'file-sha256-mismatch'
      && entry.path === 'zone299-village-weiowa.png'
    )));
    fs.writeFileSync(tamperedPath, originalPng);

    fs.rmSync(path.join(directory, 'zone410-nita.png'));
    const missing = verifyRfW036OutputDirectory(directory);
    assert.equal(missing.passed, false);
    assert.ok(missing.mismatches.some((entry) => (
      entry.code === 'exact-file-set-mismatch'
    )));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
  assert.deepEqual(RF_W036_EXPECTED_FILES, RF_W036_VERIFIER_EXPECTED_FILES);
});
