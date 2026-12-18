import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W032_BLEND_WIDTH,
  RF_W032_DIAGNOSTICS_SCHEMA,
  RF_W032_E136_MATRIX_SHA256,
  RF_W032_E140_BOUNDARY,
  RF_W032_FOCUS_SEAMS,
  RF_W032_GENERATED_AT,
  RF_W032_INTERIOR_ZONE_IDS,
  RF_W032_ISSUE,
  RF_W032_MANIFEST_SCHEMA,
  RF_W032_OUTDOOR_ZONE_IDS,
  RF_W032_PRE_MAPPING,
  RF_W032_PROBE_FRACTIONS,
  RF_W032_PROBE_OFFSETS,
  RF_W032_RESIDUAL_LEDGER,
  RF_W032_SCHEMA,
  RF_W032_STATUS,
  RF_W032_VIEWPORT,
  RF_W032_WORK_ITEM,
  RF_W032_ZONE_IDS,
  buildRfW032ArtifactNames,
  buildRfW032Artifacts,
  buildRfW032StaticDiagnostics,
  buildRfW032ZonePlan,
  probeSeamBand,
  verifyRfW032ArtifactDirectory,
} from '../scripts/qa-rf-w032-map-seam-diagnostics.mjs';

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const EXPECTED_EXACT_SET = Object.freeze([
  'manifest.json',
  'report.json',
  'report.md',
  'seam-diagnostics.json',
  ...[
    '199', '299', '399', '410', '499', '599',
    '120', '121', '122', '131', '220', '221',
    '222', '320', '321', '322', '520',
  ].map((zoneId) => `zone-${zoneId}-band.png`),
].sort());

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function syntheticPng(seed = 0x32) {
  const buffer = Buffer.alloc(52_000, seed);
  PNG_SIGNATURE.copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(RF_W032_VIEWPORT.width, 16);
  buffer.writeUInt32BE(RF_W032_VIEWPORT.height, 20);
  return buffer;
}

function seamKey(seam) {
  return [
    seam.worldZoneId ?? seam.worldId,
    seam.layers.join('/'),
    seam.axis,
    seam.coordinate,
  ].join(':');
}

function layerIndicesFor(planEntry, sourceIds) {
  const byId = new Map(
    planEntry.layers.map((layer, index) => [
      String(layer.sourceZoneId ?? layer.id),
      index,
    ]),
  );
  return sourceIds
    .map((sourceId) => byId.get(String(sourceId)))
    .filter((value) => Number.isInteger(value))
    .sort((left, right) => left - right);
}

function makeSyntheticRuntimeZone(planEntry, buffer, index) {
  const target = planEntry.capture.target;
  const focusLayerIndices = planEntry.focusSeam
    ? layerIndicesFor(planEntry, planEntry.focusSeam.layers)
    : planEntry.category === 'outdoor'
      ? [0]
      : [];
  const activeLayers = planEntry.focusSeam
    ? [{
      count: focusLayerIndices.length,
      indices: focusLayerIndices,
      frame: 100 + index,
    }]
    : planEntry.category === 'outdoor'
      ? [{ count: 1, indices: [0], frame: 100 + index }]
      : [];
  return {
    zoneId: planEntry.zoneId,
    zoneName: planEntry.zoneName,
    category: planEntry.category,
    parentZoneId: planEntry.parentZoneId,
    starterVillageId: planEntry.starterVillageId,
    composition: planEntry.composition,
    sourceField: planEntry.sourceField,
    activationState: planEntry.activationState,
    captureKind: planEntry.capture.kind,
    focusSeam: planEntry.focusSeam
      ? {
        worldZoneId: planEntry.focusSeam.worldZoneId,
        layers: [...planEntry.focusSeam.layers],
        axis: planEntry.focusSeam.axis,
        coordinate: planEntry.focusSeam.coordinate,
        segment: [...planEntry.focusSeam.segment],
        mismatchRatio: planEntry.focusSeam.mismatchRatio,
      }
      : null,
    probePoint: {
      ideal: { ...planEntry.capture.ideal },
      target: { ...target },
      seamOffset: planEntry.capture.seamOffset,
      occupiable: planEntry.capture.occupiable,
      sourceRgbDifference: planEntry.capture.sourceRgbDifference,
    },
    layers: planEntry.layers.map((layer, layerIndex) => ({
      layerIndex,
      sourceZoneId: String(layer.sourceZoneId),
      assetUrl: layer.assetUrl ?? `/api/client-map/assets/base${layer.sourceZoneId}.png`,
      status: planEntry.category === 'outdoor' ? 'ready' : 'idle',
      rect: { ...layer.rect },
    })),
    runtimeSelection: {
      sourceField: planEntry.sourceField,
      composition: planEntry.composition,
      activationState: planEntry.activationState,
      rendererActivated: planEntry.category === 'outdoor',
    },
    camera: {
      yaw: 0.5,
      pitch: 0.19948,
      distance: 34,
      effectiveDistance: 34,
      heightOffset: 11.8,
      target: [target.x, 11.8, target.y],
      eye: [target.x, 18.53, target.y + 33.3],
    },
    movement: {
      x: target.x,
      y: target.y,
      authoritativeX: target.x,
      authoritativeY: target.y,
      visualX: target.x,
      visualY: target.y,
    },
    baseMap: {
      worldId: planEntry.zoneId,
      layerCount: planEntry.layerCount,
      uploadedLayerCount: planEntry.layerCount,
      failedLayerCount: 0,
      textureReady: planEntry.category === 'outdoor',
      errorCount: 0,
      runtimeSelection: {
        sourceField: planEntry.sourceField,
        composition: planEntry.composition,
        activationState: planEntry.activationState,
        rendererActivated: planEntry.category === 'outdoor',
      },
    },
    clientDetail: planEntry.category === 'outdoor'
      ? {
        status: 'ready',
        layerCount: planEntry.layerCount,
        uploadedDetailLayerCount: planEntry.layerCount,
        uploadedDecalLayerCount: 0,
        uploadedLightingLayerCount: 0,
        failedAssetCount: 0,
        preloadCompleted: true,
        texturesReady: true,
        renderReady: true,
        errorCount: 0,
      }
      : {
        status: 'not-applicable',
        layerCount: 0,
        uploadedDetailLayerCount: 0,
        uploadedDecalLayerCount: 0,
        uploadedLightingLayerCount: 0,
        failedAssetCount: 0,
        preloadCompleted: true,
        texturesReady: false,
        renderReady: false,
        errorCount: 0,
      },
    terrainDraw: planEntry.category === 'outdoor'
      ? {
        total: 9,
        desired: 9,
        tested: 9,
        culledByFrustum: 0,
        drawn: 9,
        fallbackDrawn: 0,
      }
      : {
        total: 0,
        desired: 0,
        tested: 0,
        culledByFrustum: 0,
        drawn: 0,
        fallbackDrawn: 0,
      },
    glBandProbe: {
      sampleFrames: 8,
      observations: activeLayers,
      expectedFocusIndices: focusLayerIndices,
      focusIndicesObserved: planEntry.category === 'outdoor',
    },
    scene: {
      settled: true,
      environmentReal: planEntry.category === 'outdoor' ? 1 : 0,
      vegetationReal: planEntry.category === 'outdoor' ? 1 : 0,
      scatterReal: planEntry.category === 'outdoor' ? 1 : 0,
      renderReal: 1,
      interiorSceneReal: planEntry.category === 'interior' ? 1 : 0,
      schedulerIdle: true,
    },
    diagnostics: {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
      forbiddenAliasRequests: [],
    },
    serverErrors: [],
    viewport: {
      innerWidth: RF_W032_VIEWPORT.width,
      innerHeight: RF_W032_VIEWPORT.height,
      scrollWidth: RF_W032_VIEWPORT.width,
      scrollHeight: RF_W032_VIEWPORT.height,
    },
    canvas: {
      width: RF_W032_VIEWPORT.width,
      height: RF_W032_VIEWPORT.height,
      clientWidth: RF_W032_VIEWPORT.width,
      clientHeight: RF_W032_VIEWPORT.height,
    },
    raf: {
      mode: 'frozen',
      fixedTimestamp: 160_000,
      rampFrames: 24,
      frozenFrames: 12,
    },
    screenshot: {
      path: planEntry.capture.path,
      width: RF_W032_VIEWPORT.width,
      height: RF_W032_VIEWPORT.height,
      bytes: buffer.length,
      sha256: sha256(buffer),
      sampledColorCount: 8,
    },
    withinRunPixelDiff: {
      dimensionsEqual: true,
      changedPixels: 0,
      totalPixels: RF_W032_VIEWPORT.width * RF_W032_VIEWPORT.height,
      changedRatio: 0,
      sampledColorCount: 8,
    },
    descriptiveBand: {
      centerRgb: [96, 112, 88],
      cornerRgb: [72, 84, 77],
      meanAbsoluteCenterRowGradient: 7.25,
      maxCenterRowGradient: 24,
      interpretation: 'descriptive-only-not-original-pixel-equivalence',
    },
    checks: {
      zoneIdentityMatch: true,
      witnessOccupiable: true,
      positionMatch: true,
      cameraFrozen: true,
      baseMapRuntimeExact: true,
      baseMapLayerSetExact: true,
      terrainStateReady: true,
      glActiveLayersObserved: true,
      sceneSettled: true,
      screenshotValid: true,
      withinRunPixelStable: true,
      diagnosticsClean: true,
      forbiddenRequestsZero: true,
    },
  };
}

let staticPromise = null;
function getStatic() {
  if (!staticPromise) {
    staticPromise = Promise.resolve().then(() => buildRfW032StaticDiagnostics());
  }
  return staticPromise;
}

test('E136 legacy29/canonical49932 与 407/410=2.35 可独立复算且保持 E140 未闭合边界', async () => {
  const staticDiagnostics = await getStatic();
  assert.equal(staticDiagnostics.schema, RF_W032_SCHEMA);
  assert.equal(staticDiagnostics.generatedAt, RF_W032_GENERATED_AT);
  assert.equal(staticDiagnostics.workItem, RF_W032_WORK_ITEM);
  assert.equal(staticDiagnostics.issue, RF_W032_ISSUE);
  assert.equal(staticDiagnostics.status, RF_W032_STATUS);
  assert.deepEqual(staticDiagnostics.preMappedRelease, {
    ...RF_W032_PRE_MAPPING,
  });

  assert.equal(
    staticDiagnostics.e136Consumption.matrixSha256,
    RF_W032_E136_MATRIX_SHA256,
  );
  assert.equal(staticDiagnostics.e136Consumption.matrixMatches, true);
  assert.equal(staticDiagnostics.e136Consumption.sourceRecomputed, true);
  assert.equal(staticDiagnostics.e136Consumption.matchesE136, true);
  assert.deepEqual(staticDiagnostics.e136Consumption.residualRefs, [
    'E136-R05',
    'E136-R06',
  ]);
  assert.deepEqual(
    staticDiagnostics.e136Consumption.e140Boundary,
    RF_W032_E140_BOUNDARY,
  );
  assert.equal(staticDiagnostics.e140Boundary.closed, false);
  assert.equal(staticDiagnostics.e140Boundary.status, 'open-at-w032-snapshot');

  assert.deepEqual(staticDiagnostics.legacy.summary, {
    seams: 29,
    worlds: 5,
    highContrast: 11,
    maximum: 21.95,
    median: 1.39,
  });
  assert.deepEqual(staticDiagnostics.canonical499.summary, {
    seams: 32,
    worlds: 5,
    highContrast: 12,
    maximum: 21.95,
    median: 1.39,
  });
  assert.equal(staticDiagnostics.legacy.seams.length, 29);
  assert.equal(staticDiagnostics.canonical499.seams.length, 32);

  const canonicalByKey = new Map(
    staticDiagnostics.canonical499.seams.map((seam) => [seamKey(seam), seam]),
  );
  for (const legacySeam of staticDiagnostics.legacy.seams) {
    const canonicalSeam = canonicalByKey.get(seamKey(legacySeam));
    assert.ok(canonicalSeam, `canonical499 缺少 legacy seam ${seamKey(legacySeam)}`);
    assert.equal(canonicalSeam.mismatchRatio, legacySeam.mismatchRatio);
    assert.equal(canonicalSeam.highContrast, legacySeam.highContrast);
  }
  const legacyKeys = new Set(staticDiagnostics.legacy.seams.map(seamKey));
  const added = staticDiagnostics.canonical499.seams.filter(
    (seam) => !legacyKeys.has(seamKey(seam)),
  );
  assert.equal(added.length, 3);
  assert.deepEqual(
    added.map((seam) => ({
      layers: seam.layers,
      axis: seam.axis,
      coordinate: seam.coordinate,
      segment: seam.segment,
      samples: seam.samples,
      mismatchRatio: seam.mismatchRatio,
      highContrast: seam.highContrast,
    })),
    [
      {
        layers: ['400', '410'],
        axis: 'y',
        coordinate: 12000,
        segment: [10000, 15000],
        samples: 129,
        mismatchRatio: 0.48,
        highContrast: false,
      },
      {
        layers: ['403', '410'],
        axis: 'x',
        coordinate: 10000,
        segment: [12000, 15000],
        samples: 131,
        mismatchRatio: 0.63,
        highContrast: false,
      },
      {
        layers: ['407', '410'],
        axis: 'x',
        coordinate: 15000,
        segment: [12000, 14500],
        samples: 132,
        mismatchRatio: 2.35,
        highContrast: true,
      },
    ],
  );
  assert.equal(staticDiagnostics.e136Consumption.seam407To410Ratio, 2.35);
  assert.equal(staticDiagnostics.e136Consumption.highContrastAdded, 1);
  assert.deepEqual(
    staticDiagnostics.e136Consumption.openResiduals,
    ['E136-R05', 'E136-R06'],
  );
});

test('17 个可玩 Zone 覆盖 32 条 canonical 接缝并锁定一个可复算浏览器边界带证人', async () => {
  const staticDiagnostics = await getStatic();
  const plan = buildRfW032ZonePlan(staticDiagnostics);
  assert.equal(plan.length, 17);
  assert.deepEqual(plan.map((entry) => entry.zoneId), [...RF_W032_ZONE_IDS]);
  assert.deepEqual(
    plan.filter((entry) => entry.category === 'outdoor').map((entry) => entry.zoneId),
    [...RF_W032_OUTDOOR_ZONE_IDS],
  );
  assert.deepEqual(
    plan.filter((entry) => entry.category === 'interior').map((entry) => entry.zoneId),
    [...RF_W032_INTERIOR_ZONE_IDS],
  );
  assert.deepEqual(
    Object.fromEntries(plan.map((entry) => [entry.zoneId, entry.layerCount])),
    {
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
    },
  );
  assert.deepEqual(
    Object.fromEntries(plan.map((entry) => [entry.zoneId, entry.seamCount])),
    {
      199: 5,
      299: 4,
      399: 5,
      410: 0,
      499: 14,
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
    },
  );
  assert.equal(
    plan
      .filter((entry) => entry.category === 'outdoor')
      .reduce((sum, entry) => sum + entry.seamCount, 0),
    32,
  );
  assert.equal(
    RF_W032_BLEND_WIDTH,
    220,
  );
  assert.deepEqual(RF_W032_PROBE_OFFSETS, [-220, -110, -1, 0, 1, 110, 220]);
  assert.deepEqual(RF_W032_PROBE_FRACTIONS, [0.2, 0.5, 0.8]);

  const byId = new Map(plan.map((entry) => [entry.zoneId, entry]));
  for (const [zoneId, expectation] of Object.entries(RF_W032_FOCUS_SEAMS)) {
    const entry = byId.get(zoneId);
    assert.ok(entry, `缺少 Zone ${zoneId}`);
    assert.deepEqual(
      {
        layers: entry.focusSeam.layers,
        axis: entry.focusSeam.axis,
        coordinate: entry.focusSeam.coordinate,
        segment: entry.focusSeam.segment,
        mismatchRatio: entry.focusSeam.mismatchRatio,
      },
      expectation,
    );
  }
  assert.equal(byId.get('499').focusSeam.layers.join('/'), '407/410');
  assert.equal(byId.get('499').focusSeam.mismatchRatio, 2.35);
  assert.equal(byId.get('499').capture.kind, 'outdoor-seam-band');
  assert.equal(byId.get('499').capture.occupiable, true);
  assert.ok(byId.get('499').capture.seamOffset > 0);
  assert.ok(byId.get('499').capture.seamOffset <= RF_W032_BLEND_WIDTH);
  assert.equal(byId.get('410').capture.kind, 'outdoor-standalone-control');
  assert.equal(byId.get('410').focusSeam, null);
  assert.equal(byId.get('199').capture.ideal.x, 7500);
  assert.equal(byId.get('199').capture.ideal.y, 15000);
  assert.equal(byId.get('299').capture.ideal.x, 10000);
  assert.equal(byId.get('299').capture.ideal.y, 3500);
  assert.equal(byId.get('399').capture.ideal.x, 2500);
  assert.equal(byId.get('399').capture.ideal.y, 5000);
  assert.equal(byId.get('599').capture.ideal.x, 7500);
  assert.equal(byId.get('599').capture.ideal.y, 5000);
  for (const zoneId of RF_W032_INTERIOR_ZONE_IDS) {
    const entry = byId.get(zoneId);
    assert.equal(entry.capture.kind, 'interior-control');
    assert.equal(entry.seamApplicable, false);
    assert.equal(entry.focusSeam, null);
    assert.equal(entry.layers.length, 0);
    assert.equal(entry.capture.occupiable, true);
    assert.equal(entry.capture.seamOffset, null);
  }
  for (const entry of plan) {
    assert.equal(
      entry.capture.path,
      `zone-${entry.zoneId}-band.png`,
    );
    assert.ok(entry.capture.target.x >= 0);
    assert.ok(entry.capture.target.x <= entry.width);
    assert.ok(entry.capture.target.y >= 0);
    assert.ok(entry.capture.target.y <= entry.height);
  }
});

test('220 宽平滑带权重、活动层与源图 407/410 接缝可重算且无连续性失败', async () => {
  const staticDiagnostics = await getStatic();
  const plan = buildRfW032ZonePlan(staticDiagnostics);
  const byId = new Map(plan.map((entry) => [entry.zoneId, entry]));

  for (const entry of plan.filter((candidate) => candidate.focusSeam)) {
    const probe = probeSeamBand(entry.focusSeam, entry.layers);
    assert.equal(probe.worldZoneId, entry.zoneId);
    assert.deepEqual(probe.offsets, [-220, -110, -1, 0, 1, 110, 220]);
    assert.deepEqual(probe.fractions, [0.2, 0.5, 0.8]);
    assert.equal(probe.samples.length, 21);
    assert.equal(probe.failures.length, 0);
    assert.equal(probe.recomputeMatchesRenderer, true);
    assert.ok(probe.maximumOneUnitWeightStep > 0);
    assert.ok(probe.maximumOneUnitWeightStep <= 0.01);
    for (const sample of probe.samples) {
      assert.equal(sample.weightSum, 1);
      assert.equal(sample.leftWeight + sample.rightWeight, 1);
      if (sample.offset === 0) {
        assert.ok(Math.abs(sample.leftWeight - 0.5) < 1e-9);
        assert.ok(Math.abs(sample.rightWeight - 0.5) < 1e-9);
      }
      assert.ok(sample.activeLayerIndices.includes(entry.focusSeam.layerIndices[0]));
      assert.ok(sample.activeLayerIndices.includes(entry.focusSeam.layerIndices[1]));
    }
  }

  const seam499 = byId.get('499').focusSeam;
  assert.equal(seam499.mismatchRatio, 2.35);
  assert.equal(seam499.highContrast, true);
  assert.equal(seam499.rawSeamMeanAbsRgb, 18.01);
  assert.equal(seam499.rawSeamMaxAbsRgb, 57.67);
  assert.equal(seam499.nearbyEdgeGradientMeanAbsRgb, 7.65);
  assert.equal(seam499.samples, 132);

  const standalone410 = probeSeamBand(null, byId.get('410').layers);
  assert.equal(standalone410.applicable, false);
  assert.equal(standalone410.reason, 'no-focus-seam');
  assert.equal(standalone410.samples.length, 0);
});

test('exact-set 21 文件可重算回读并拒绝增删、字节、哈希、尺寸突变', async () => {
  const staticDiagnostics = await getStatic();
  const plan = buildRfW032ZonePlan(staticDiagnostics);
  const screenshotBuffers = new Map();
  const runtimeZones = plan.map((entry, index) => {
    const buffer = syntheticPng(0x20 + index);
    screenshotBuffers.set(entry.zoneId, buffer);
    return makeSyntheticRuntimeZone(entry, buffer, index);
  });
  const artifacts = buildRfW032Artifacts({
    runtimeZones,
    staticDiagnostics,
    screenshotBuffers,
  });
  assert.equal(artifacts.report.schema, RF_W032_SCHEMA);
  assert.equal(artifacts.diagnostics.schema, RF_W032_DIAGNOSTICS_SCHEMA);
  assert.equal(artifacts.manifest.schema, RF_W032_MANIFEST_SCHEMA);
  assert.deepEqual(artifacts.manifest.exactFileSet, EXPECTED_EXACT_SET);
  assert.deepEqual(buildRfW032ArtifactNames(), EXPECTED_EXACT_SET);
  assert.equal(artifacts.manifest.expectedArtifactCount, 21);
  assert.equal(artifacts.manifest.files.length, 20);
  assert.equal(
    artifacts.manifest.files.some((record) => record.path === 'manifest.json'),
    false,
  );
  assert.equal(artifacts.report.summary.zones, 17);
  assert.equal(artifacts.report.summary.outdoorZones, 6);
  assert.equal(artifacts.report.summary.interiorZones, 11);
  assert.equal(artifacts.report.summary.screenshots, 17);
  assert.equal(artifacts.report.summary.legacySeams, 29);
  assert.equal(artifacts.report.summary.canonical499Seams, 32);
  assert.equal(artifacts.report.summary.seam407To410Ratio, 2.35);
  assert.equal(artifacts.report.summary.e140Closed, false);
  assert.equal(artifacts.report.summary.allChecksPassed, true);
  assert.equal(artifacts.report.summary.diagnosticsClean, true);
  assert.deepEqual(
    artifacts.report.residualLedger,
    RF_W032_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
  );

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w032-'));
  try {
    for (const record of artifacts.manifest.files) {
      const buffer = record.path === 'report.json'
        ? Buffer.from(artifacts.reportJson)
        : record.path === 'report.md'
          ? Buffer.from(artifacts.reportMarkdown)
          : record.path === 'seam-diagnostics.json'
            ? Buffer.from(artifacts.diagnosticsJson)
            : path.basename(record.path).startsWith('zone-')
              ? screenshotBuffers.get(
                /^zone-(\d+)-band\.png$/u.exec(record.path)[1],
              )
              : null;
      assert.ok(buffer, `缺少夹具内容 ${record.path}`);
      fs.writeFileSync(path.join(directory, record.path), buffer);
    }
    fs.writeFileSync(
      path.join(directory, 'manifest.json'),
      artifacts.manifestJson,
    );
    assert.deepEqual(verifyRfW032ArtifactDirectory(directory), []);

    const extraDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w032-extra-'));
    fs.cpSync(directory, extraDirectory, { recursive: true });
    fs.writeFileSync(path.join(extraDirectory, 'unexpected.txt'), 'x');
    assert.ok(
      verifyRfW032ArtifactDirectory(extraDirectory).some(
        (entry) => entry.code === 'exact-file-set-mismatch',
      ),
    );
    fs.rmSync(extraDirectory, { recursive: true, force: true });

    const tamperDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w032-tamper-'));
    fs.cpSync(directory, tamperDirectory, { recursive: true });
    const reportPath = path.join(tamperDirectory, 'report.json');
    fs.appendFileSync(reportPath, '\n');
    assert.ok(
      verifyRfW032ArtifactDirectory(tamperDirectory).some(
        (entry) => entry.code === 'file-bytes-mismatch'
          || entry.code === 'file-sha256-mismatch',
      ),
    );
    fs.rmSync(tamperDirectory, { recursive: true, force: true });

    const pngTamperDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w032-png-'));
    fs.cpSync(directory, pngTamperDirectory, { recursive: true });
    const pngPath = path.join(pngTamperDirectory, 'zone-199-band.png');
    const png = Buffer.from(fs.readFileSync(pngPath));
    png.writeUInt32BE(RF_W032_VIEWPORT.width - 1, 16);
    fs.writeFileSync(pngPath, png);
    assert.ok(
      verifyRfW032ArtifactDirectory(pngTamperDirectory).some(
        (entry) => entry.code === 'screenshot-dimensions-mismatch',
      ),
    );
    fs.rmSync(pngTamperDirectory, { recursive: true, force: true });

    const deleteDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w032-delete-'));
    fs.cpSync(directory, deleteDirectory, { recursive: true });
    fs.rmSync(path.join(deleteDirectory, 'zone-410-band.png'));
    assert.ok(
      verifyRfW032ArtifactDirectory(deleteDirectory).some(
        (entry) => entry.code === 'exact-file-set-mismatch'
          || entry.code === 'file-missing',
      ),
    );
    fs.rmSync(deleteDirectory, { recursive: true, force: true });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('报告显式区分候选缺陷与证据不足且不把截图观感宣称为原版接管缝', async () => {
  const staticDiagnostics = await getStatic();
  assert.ok(Array.isArray(staticDiagnostics.candidateDefects));
  assert.ok(staticDiagnostics.candidateDefects.length >= 2);
  assert.ok(Array.isArray(staticDiagnostics.evidenceGaps));
  const allDefects = JSON.stringify(staticDiagnostics.candidateDefects);
  assert.match(allDefects, /W032-C01/u);
  assert.match(allDefects, /W032-C02/u);
  assert.match(allDefects, /407\/410/u);
  assert.match(allDefects, /E136-R05/u);
  assert.match(allDefects, /E136-R06/u);
  const gaps = JSON.stringify(staticDiagnostics.evidenceGaps);
  assert.match(gaps, /原版客户端/u);
  assert.match(gaps, /像素/u);
  assert.match(gaps, /E140/u);
  assert.match(gaps, /descriptive/u);
});
