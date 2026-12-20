import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W070_ACCEPTANCE_VECTORS,
  RF_W070_ACTIVE_ZONE_IDS,
  RF_W070_EVIDENCE_GRADE,
  RF_W070_FAILURE_CODES,
  RF_W070_FAILURE_FALLBACK,
  RF_W070_GENERATED_AT,
  RF_W070_ISSUE,
  RF_W070_MANIFEST_SCHEMA,
  RF_W070_MAP_ALIGNMENT_CHECK_KEYS,
  RF_W070_MAP_LAYER_CHECK_KEYS,
  RF_W070_MAP_WORLD_CHECK_KEYS,
  RF_W070_ORIGINAL_LOCATOR,
  RF_W070_OUTDOOR_ZONE_IDS,
  RF_W070_PRODUCT_CHANGES_APPLIED,
  RF_W070_ROUND,
  RF_W070_SCHEMA,
  RF_W070_SCREENSHOT_POINT,
  RF_W070_SOURCE_PIN_KEYS,
  RF_W070_WORK_ITEM,
  boundsCorners,
  buildRfW070Manifest,
  evaluateArrowContract,
  projectPointToLayerRect,
  rectsEqual,
  renderRfW070Markdown,
  scanEnvironmentVerticalRay,
  sha256,
  transformPoint,
  translateSourceRectToWorld,
  triangleVerticalIntersection,
  validateRfW070Report,
} from '../src/rf-w070-map-grounding-orientation-qa.js';
import {
  RF_W070_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W070_DEFAULT_OUTPUT_DIRECTORY,
  RF_W070_QA_SCRIPT_RELATIVE_PATH,
  buildLiveRfW070Report,
  loadLiveRfW070Inputs,
  parseArgs,
  runRfW070QaCli,
  verifyArtifactDirectory,
  writeRfW070Artifacts,
} from '../scripts/qa-rf-w070-map-grounding-orientation.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repositoryRoot = path.resolve(webRoot, '..');

let temporaryRoots;
let liveReport;

before(async () => {
  temporaryRoots = [];
  liveReport = await buildLiveRfW070Report({
    generatedAt: RF_W070_GENERATED_AT,
  });
});

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w070-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory(prefix = 'gayax-rf-w070-') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

function cloneLiveReport() {
  return structuredClone(liveReport);
}

function assertInvalidReport(mutator, expectedFailure) {
  const forged = cloneLiveReport();
  mutator(forged);
  const validation = validateRfW070Report(forged);
  assert.equal(validation.valid, false);
  assert.ok(
    validation.failures.some((failure) => failure.includes(expectedFailure)),
    `expected ${expectedFailure}, got ${validation.failures.join(',')}`,
  );
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('RF-W070 几何与坐标辅助函数：射线三角面、平移、投影、箭头', () => {
  const triangle = [[0, 10, 0], [2, 10, 0], [0, 20, 2]];
  const center = triangleVerticalIntersection(
    { x: 0.5, y: 0.5 },
    triangle[0],
    triangle[1],
    triangle[2],
  );
  assert.ok(center);
  assert.equal(center.height, 12.5);
  assert.deepEqual(center.barycentric, [0.5, 0.25, 0.25]);
  const vertex = triangleVerticalIntersection(
    { x: 0, y: 0 },
    triangle[0],
    triangle[1],
    triangle[2],
  );
  assert.equal(vertex.height, 10);
  const edge = triangleVerticalIntersection(
    { x: 1, y: 0 },
    triangle[0],
    triangle[1],
    triangle[2],
  );
  assert.equal(edge.height, 10);
  assert.equal(
    triangleVerticalIntersection(
      { x: 2, y: 2 },
      triangle[0],
      triangle[1],
      triangle[2],
    ),
    null,
  );
  assert.equal(
    triangleVerticalIntersection(
      { x: 0.5, y: 0.5 },
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ),
    null,
  );
  assert.throws(
    () => triangleVerticalIntersection(
      { x: Number.NaN, y: 0 },
      triangle[0],
      triangle[1],
      triangle[2],
    ),
    /finite x\/y/,
  );

  const matrix = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    10, 20, 30, 1,
  ];
  assert.deepEqual(transformPoint(matrix, [1, 2, 3]), [11, 22, 33]);
  assert.deepEqual(boundsCorners({
    min: [0, 0, 0],
    max: [1, 2, 3],
  }), [
    [0, 0, 0],
    [0, 0, 3],
    [0, 2, 0],
    [0, 2, 3],
    [1, 0, 0],
    [1, 0, 3],
    [1, 2, 0],
    [1, 2, 3],
  ]);

  const translated = translateSourceRectToWorld(
    { minX: 11000, minY: 8000, maxX: 16000, maxY: 13000 },
    { minX: 5000, minY: -2000, maxX: 25000, maxY: 18000 },
  );
  assert.deepEqual(translated, {
    minX: 6000,
    minY: 10000,
    maxX: 11000,
    maxY: 15000,
  });
  assert.equal(rectsEqual(translated, {
    minX: 6000,
    minY: 10000,
    maxX: 11000,
    maxY: 15000,
  }), true);
  assert.equal(rectsEqual(translated, {
    minX: 6000,
    minY: 10000,
    maxX: 11000,
    maxY: 15000.1,
  }), false);
  assert.equal(
    translateSourceRectToWorld({ minX: 1 }, {
      minX: 0,
      minY: 0,
      maxX: 2,
      maxY: 2,
    }),
    null,
  );

  const rect = {
    minX: 15000,
    minY: 7000,
    maxX: 20000,
    maxY: 12000,
  };
  const projection = projectPointToLayerRect(
    RF_W070_SCREENSHOT_POINT,
    rect,
  );
  assert.deepEqual(projection.pixel, { x: 724, y: 345 });
  assert.deepEqual(projection.normalized, { x: 0.7074, y: 0.3374 });
  assert.equal(projection.inside, true);
  const horizontalMirror = projectPointToLayerRect(
    { x: 16463, y: 8687 },
    rect,
  );
  assert.deepEqual(horizontalMirror.pixel, { x: 299, y: 345 });
  assert.notEqual(horizontalMirror.pixel.x, projection.pixel.x);
  const verticalMirror = projectPointToLayerRect(
    { x: 18537, y: 10313 },
    rect,
  );
  assert.deepEqual(verticalMirror.pixel, { x: 724, y: 678 });
  assert.notEqual(verticalMirror.pixel.y, projection.pixel.y);
  assert.equal(
    projectPointToLayerRect({ x: 25000, y: 7000 }, rect).inside,
    false,
  );

  const arrows = evaluateArrowContract();
  assert.equal(arrows.passed, true);
  assert.deepEqual(
    arrows.cases.map((entry) => entry.id),
    ['E', 'S', 'W', 'N'],
  );
  const rotations = Object.fromEntries(
    arrows.cases.map((entry) => [entry.id, entry.rotation]),
  );
  assert.equal(rotations.N, 0);
  assert.ok(Math.abs(rotations.E - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(rotations.S - Math.PI) < 1e-6);
  assert.ok(Math.abs(rotations.W + Math.PI / 2) < 1e-6);
});

test('RF-W070 环境垂直射线：命中、净空分类与 AABB 过滤', () => {
  const positions = new Float32Array([
    -1, 2, -1,
    1, 2, -1,
    0, 2, 1,
  ]);
  const indices = new Uint16Array([0, 1, 2]);
  const mesh = {
    bounds: { min: [-1, 0, -1], max: [1, 3, 1] },
    recommendedScale: 1,
    lods: [{
      primitives: [{
        id: 'p0',
        materialId: 'mat-test',
        textureId: 'tex-test',
        buffers: { positions: null, indices: null },
      }],
    }],
  };
  const record = {
    instanceId: '299:test:1',
    assetId: 'asset-test',
    sourceZoneId: 201,
    x: 0,
    y: 0,
    elevationWorld: 10,
    derivedTransform: { scale: 1, yawRadians: 0 },
    flags: 0,
  };
  const scanOptions = {
    world: { id: '299', environmentScene: { records: [record] } },
    point: { x: 0.25, y: 0.25 },
    terrainZ: 8,
    meshForAsset: () => mesh,
    decodePositions: () => positions,
    decodeIndices: () => indices,
  };
  const hit = scanEnvironmentVerticalRay(scanOptions);
  assert.equal(hit.recordsWithinWorldAabb, 1);
  assert.equal(hit.recordsDecoded, 1);
  assert.equal(hit.trianglesTested, 1);
  assert.equal(hit.hits.length, 1);
  assert.equal(hit.hits[0].heightWorld, 12);
  assert.equal(hit.hits[0].clearanceMeters, 4);
  assert.equal(hit.hits[0].classification, 'overhead-within-10m');
  assert.equal(hit.hits[0].instanceId, '299:test:1');
  assert.deepEqual(
    hit.hits[0].barycentric.map((value) => Number(value.toFixed(3))),
    [0.063, 0.313, 0.625],
  );
  assert.equal(
    hit.hits[0].barycentric.reduce((total, value) => total + value, 0),
    1,
  );

  const below = scanEnvironmentVerticalRay({
    ...scanOptions,
    terrainZ: 16,
  });
  assert.equal(below.hits[0].clearanceMeters, -4);
  assert.equal(below.hits[0].classification, 'below-terrain');
  const outside = scanEnvironmentVerticalRay({
    ...scanOptions,
    point: { x: 5, y: 5 },
  });
  assert.equal(outside.recordsWithinWorldAabb, 0);
  assert.equal(outside.hits.length, 0);
  assert.throws(
    () => scanEnvironmentVerticalRay({}),
    /meshForAsset must be a function/,
  );
});

test('RF-W070 活体报告元数据、汇总与冻结基线一致', () => {
  assert.equal(liveReport.schema, RF_W070_SCHEMA);
  assert.equal(liveReport.schemaVersion, 1);
  assert.equal(liveReport.workItem, RF_W070_WORK_ITEM);
  assert.equal(liveReport.workItem, 'RF-W070');
  assert.equal(liveReport.issue, RF_W070_ISSUE);
  assert.equal(liveReport.issue, '#192');
  assert.equal(liveReport.round, RF_W070_ROUND);
  assert.equal(liveReport.round, 174);
  assert.equal(liveReport.generatedAt, RF_W070_GENERATED_AT);
  assert.equal(liveReport.status, 'FAIL');
  assert.equal(liveReport.evidenceGrade, RF_W070_EVIDENCE_GRADE);
  assert.equal(liveReport.evidenceGrade, 'C');
  assert.equal(liveReport.productChangesApplied, RF_W070_PRODUCT_CHANGES_APPLIED);
  assert.equal(liveReport.productChangesApplied, false);
  assert.deepEqual(liveReport.failureCodes, RF_W070_FAILURE_CODES);
  assert.deepEqual(liveReport.failureFallback, RF_W070_FAILURE_FALLBACK);
  assert.equal(liveReport.acceptanceVectors.length, 5);
  assert.equal(
    JSON.stringify(liveReport.acceptanceVectors),
    JSON.stringify(RF_W070_ACCEPTANCE_VECTORS),
  );
  assert.equal(
    liveReport.originalLocator.clientBinarySha256,
    RF_W070_ORIGINAL_LOCATOR.clientBinarySha256,
  );
  assert.deepEqual(
    liveReport.originalLocator.functions.map((entry) => entry.name),
    ['FUN_0056f0f0', 'FUN_005b7c90', 'FUN_00611010', 'FUN_00610620'],
  );
  assert.deepEqual(liveReport.summary, {
    activeZonesExpected: 17,
    activeZonesEvaluated: 17,
    outdoorZones: 6,
    interiorZones: 11,
    w057PassedZones: 4,
    w057FailedZones: 13,
    outdoorInstances: 1098,
    groundingCandidates: 1154,
    supportFloatingCandidates: 290,
    terrainPenetrationCandidates: 848,
    unevenSupportCandidates: 47,
    bridgeCandidates: 52,
    overlapCandidates: 3369,
    unresolvedCount: 5,
    terrainMissingZones: ['120', '220', '320', '520'],
    screenshotPointHits: 1,
    spawnPointsScanned: 6,
    spawnHits: 2,
    outdoorMapWorlds: 6,
    mapLayerEntriesValidated: 31,
    uniqueOrientationMaps: 30,
    villageAnchorsValidated: 3,
    legacySeams: 29,
    canonical499Seams: 32,
    seam407To410Ratio: 2.35,
    w032ZonesWithinRunPixelStable: 17,
    sourcePinCount: 7,
    currentRecordMismatchCount: 0,
  });
  assert.deepEqual(
    liveReport.sourcePins.map((pin) => pin.key),
    RF_W070_SOURCE_PIN_KEYS,
  );
  assert.equal(
    liveReport.sourcePins.length,
    Object.keys(RF_W070_DEFAULT_INPUT_PATHS_RELATIVE).length,
  );
  assert.deepEqual(validateRfW070Report(liveReport), {
    valid: true,
    failures: [],
  });
  assert.equal(liveReport.runtime.script, RF_W070_QA_SCRIPT_RELATIVE_PATH);
  assert.equal(liveReport.runtime.readOnly, true);
  assert.equal(liveReport.runtime.productChangesApplied, false);
  assert.equal(liveReport.evidenceBoundary.currentProductPassed, false);
});

test('RF-W070 截图归因、spawn 扫描、地图方向与 499 边界可复算', () => {
  const incident = liveReport.screenshotIncident;
  assert.equal(incident.point.zoneId, '299');
  assert.equal(incident.point.x, 18537);
  assert.equal(incident.point.y, 8687);
  assert.equal(incident.terrainZ, 81.3136);
  assert.equal(incident.rayScan.hits.length, 1);
  const hit = incident.rayScan.hits[0];
  assert.equal(hit.instanceId, '299:z201:456');
  assert.equal(hit.assetId, 'building-es-bridge02');
  assert.equal(hit.primitiveId, 'c00-l0-p0004');
  assert.equal(hit.textureId, 'es_bridge02_03');
  assert.equal(hit.elevationWorld, 40.5039);
  assert.equal(hit.heightWorld, 86.7992);
  assert.equal(hit.clearanceMeters, 5.4856);
  assert.equal(hit.classification, 'overhead-within-10m');
  assert.deepEqual(hit.barycentric, [0.377292, 0.121558, 0.50115]);
  assert.equal(incident.w057CandidateMatched, true);
  assert.equal(incident.classification.productFixAuthorized, false);

  const spawnRows = liveReport.spawnSweep.rows;
  assert.deepEqual(
    spawnRows.map((row) => row.zoneId),
    RF_W070_OUTDOOR_ZONE_IDS,
  );
  assert.deepEqual(
    spawnRows.map((row) => row.hits.length),
    [0, 2, 0, 0, 0, 0],
  );
  const spawn299 = spawnRows.find((row) => row.zoneId === '299');
  assert.deepEqual(spawn299.point, { x: 18611.5, y: 8133.400391 });
  assert.equal(spawn299.terrainZ, 165.6642);
  assert.equal(spawn299.aboveGroundHitCount, 0);
  assert.deepEqual(
    spawn299.hits.map((candidate) => candidate.primitiveId),
    ['c00-l0-p0018', 'c00-l0-p0017'],
  );
  assert.deepEqual(
    spawn299.hits.map((candidate) => candidate.clearanceMeters),
    [-13.3746, -37.1613],
  );
  assert.equal(
    spawn299.hits.every((candidate) => (
      candidate.instanceId === '299:z201:48'
      && candidate.assetId === 'building-es-titanbridge02'
      && candidate.classification === 'below-terrain'
    )),
    true,
  );

  const mapAlignment = liveReport.mapAlignment;
  assert.equal(mapAlignment.expectedOrientation, 'world-y-down');
  assert.deepEqual(
    Object.keys(mapAlignment.checks).sort(),
    [...RF_W070_MAP_ALIGNMENT_CHECK_KEYS].sort(),
  );
  assert.equal(
    Object.values(mapAlignment.checks).every((value) => value === true),
    true,
  );
  assert.equal(mapAlignment.outdoorWorlds.length, 6);
  assert.equal(
    mapAlignment.outdoorWorlds.reduce(
      (total, world) => total + world.layers.length,
      0,
    ),
    31,
  );
  for (const world of mapAlignment.outdoorWorlds) {
    assert.deepEqual(
      Object.keys(world.checks).sort(),
      [...RF_W070_MAP_WORLD_CHECK_KEYS].sort(),
    );
    assert.equal(
      Object.values(world.checks).every((value) => value === true),
      true,
    );
    for (const layer of world.layers) {
      assert.deepEqual(
        Object.keys(layer.checks).sort(),
        [...RF_W070_MAP_LAYER_CHECK_KEYS].sort(),
      );
      assert.equal(
        Object.values(layer.checks).every((value) => value === true),
        true,
      );
    }
  }
  assert.equal(mapAlignment.summary.originalAuthorityLayerCount, 30);
  assert.equal(mapAlignment.summary.sharedCanonicalExtraLayerCount, 1);
  assert.equal(
    mapAlignment.outdoorWorlds.find((world) => world.zoneId === '499')
      .runtimeLayerCount,
    11,
  );
  const projection = mapAlignment.screenshotPointProjection;
  assert.equal(projection.layerId, '201');
  assert.deepEqual(projection.projection.pixel, { x: 724, y: 345 });
  assert.deepEqual(
    projection.mirrorNegatives.horizontal.pixel,
    { x: 299, y: 345 },
  );
  assert.deepEqual(
    projection.mirrorNegatives.vertical.pixel,
    { x: 724, y: 678 },
  );
  assert.equal(projection.mirrorNegatives.horizontal.rejected, true);
  assert.equal(projection.mirrorNegatives.vertical.rejected, true);
  assert.equal(mapAlignment.villageAnchors.length, 3);
  assert.equal(
    mapAlignment.villageAnchors.every((anchor) => (
      anchor.pass === true
      && Math.abs(anchor.spawnDelta.x) <= 0.01
      && Math.abs(anchor.spawnDelta.y) <= 0.01
      && anchor.portalDelta.x === 0
      && anchor.portalDelta.y === 0
    )),
    true,
  );
  assert.equal(mapAlignment.arrowContract.passed, true);

  const canonical = liveReport.seamAudit.canonical499AuthorityMismatch;
  assert.equal(canonical.mismatch, true);
  assert.equal(canonical.runtimeLayerCount, 11);
  assert.equal(canonical.runtimeRendererActivated, true);
  assert.equal(canonical.authorityRawRendererLayerCount, 10);
  assert.equal(canonical.authorityCanonicalLayerCount, 11);
  assert.equal(canonical.authorityRendererActivated, false);
  assert.equal(liveReport.seamAudit.summary.e140Closed, false);
  assert.equal(liveReport.seamAudit.summary.withinRunPixelStable, 17);
  assert.equal(liveReport.seamAudit.e183SeamAndCompositionCrossCheck.runtimeClosed, false);
  assert.equal(liveReport.environmentInstanceReconciliation.mismatchCount, 0);
  assert.equal(liveReport.zones.find((zone) => zone.zoneId === '120').terrain.present, false);
  assert.equal(
    liveReport.zones.find((zone) => zone.zoneId === '499').map.label,
    '11 层 canonical / 0.5',
  );
});

test('RF-W070 报告不变量拒绝篡改截图、计数、方向、spawn、499 与产品边界', () => {
  assertInvalidReport(
    (report) => {
      report.screenshotIncident.rayScan.hits[0].assetId =
        'building-es-wrong';
    },
    'screenshotIncident.hit.assetId',
  );
  assertInvalidReport(
    (report) => {
      report.summary.groundingCandidates = 1153;
    },
    'summary.groundingCandidates',
  );
  assertInvalidReport(
    (report) => {
      report.mapAlignment.checks.arrowDirectionContractPassed = false;
    },
    'mapAlignment.checks.arrowDirectionContractPassed',
  );
  assertInvalidReport(
    (report) => {
      delete report.mapAlignment.checks.arrowDirectionContractPassed;
    },
    'mapAlignment.checks.keys',
  );
  assertInvalidReport(
    (report) => {
      report.mapAlignment.outdoorWorlds[1].layers
        .find((layer) => layer.layerId === '201')
        .checks.sourceAuthorityRectMatch = false;
    },
    'mapAlignment.outdoorWorlds.299.layer.201.checks.sourceAuthorityRectMatch',
  );
  assertInvalidReport(
    (report) => {
      report.mapAlignment.screenshotPointProjection.projection.pixel.x = 299;
    },
    'mapAlignment.screenshotPointProjection.pixel.x',
  );
  assertInvalidReport(
    (report) => {
      report.mapAlignment.arrowContract.cases[1].passed = false;
    },
    'mapAlignment.arrowContract',
  );
  assertInvalidReport(
    (report) => {
      report.spawnSweep.rows[1].hits[0].clearanceMeters = 1;
      report.spawnSweep.rows[1].hits[0].classification =
        'overhead-within-10m';
      report.spawnSweep.rows[1].aboveGroundHitCount = 1;
    },
    'spawnSweep.above-ground-hit:299',
  );
  assertInvalidReport(
    (report) => {
      report.zones.find((zone) => zone.zoneId === '199')
        .scene.environmentInstances += 1;
    },
    'zones.outdoorInstances',
  );
  assertInvalidReport(
    (report) => {
      report.seamAudit.canonical499AuthorityMismatch.mismatch = false;
    },
    'seamAudit.canonical499AuthorityMismatch',
  );
  assertInvalidReport(
    (report) => {
      report.productChangesApplied = true;
    },
    'productChangesApplied',
  );
  assertInvalidReport(
    (report) => {
      report.sourcePins.pop();
    },
    'sourcePins.count',
  );
  assertInvalidReport(
    (report) => {
      report.environmentInstanceReconciliation.mismatchCount = 1;
    },
    'environmentInstanceReconciliation',
  );
});

test('RF-W070 Markdown 可重渲染、无占位符并包含关键证据', () => {
  const markdown = renderRfW070Markdown(liveReport);
  assert.equal(markdown, renderRfW070Markdown(cloneLiveReport()));
  assert.ok(markdown.startsWith('# RF-W070 '));
  assert.ok(markdown.includes('`FAIL`'));
  assert.ok(markdown.includes('`C`'));
  assert.ok(markdown.includes('Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin'));
  assert.ok(markdown.includes('FUN_0056f0f0'));
  assert.ok(markdown.includes('FUN_005b7c90'));
  assert.ok(markdown.includes('FUN_00611010'));
  assert.ok(markdown.includes('FUN_00610620'));
  assert.ok(markdown.includes('不宣称原版 1:1'));
  assert.ok(markdown.includes('`(724, 345)`'));
  assert.ok(markdown.includes('`(18537, 8687)`'));
  assert.ok(markdown.includes('`299:z201:456`'));
  assert.ok(markdown.includes('299:z201:48'));
  assert.ok(markdown.includes('499 运行态已上传 11 层'));
  assert.ok(markdown.includes('120, 220, 320, 520'));
  for (const zoneId of RF_W070_ACTIVE_ZONE_IDS) {
    assert.ok(markdown.includes(`| ${zoneId} `), `missing zone row ${zoneId}`);
  }
  assert.doesNotMatch(markdown, /NaN|undefined|\[object Object\]/);
  assert.equal(
    markdown.split('\n').some((line) => /[ \t]+$/.test(line)),
    false,
  );
  assert.ok(markdown.endsWith('\n'));
  assert.equal(markdown.endsWith('\n\n'), false);
});

test('RF-W070 manifest 确定性、产物写入回读与失败保护', () => {
  const reportBuffer = Buffer.from(
    `${JSON.stringify(liveReport, null, 2)}\n`,
    'utf8',
  );
  const markdownBuffer = Buffer.from(
    renderRfW070Markdown(liveReport),
    'utf8',
  );
  const manifestA = buildRfW070Manifest({
    files: {
      'report.md': markdownBuffer,
      'report.json': reportBuffer,
    },
    generatedAt: liveReport.generatedAt,
  });
  const manifestB = buildRfW070Manifest({
    files: {
      'report.json': reportBuffer,
      'report.md': markdownBuffer,
    },
    generatedAt: liveReport.generatedAt,
  });
  assert.deepEqual(manifestA, manifestB);
  assert.equal(manifestA.schema, RF_W070_MANIFEST_SCHEMA);
  assert.deepEqual(
    manifestA.files.map((entry) => entry.name),
    ['report.json', 'report.md'],
  );
  assert.equal(manifestA.files[0].sha256, sha256(reportBuffer));
  assert.equal(manifestA.files[1].sha256, sha256(markdownBuffer));

  const root = makeTempDirectory();
  const firstDirectory = path.join(root, 'first');
  const secondDirectory = path.join(root, 'second');
  const first = writeRfW070Artifacts({
    outputDirectory: firstDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  const second = writeRfW070Artifacts({
    outputDirectory: secondDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  assert.deepEqual(first.mismatches, []);
  assert.equal(first.reportSha256, second.reportSha256);
  assert.equal(first.markdownSha256, second.markdownSha256);
  assert.equal(first.manifestSha256, second.manifestSha256);
  assert.deepEqual(
    fs.readdirSync(firstDirectory).sort(),
    ['manifest.json', 'report.json', 'report.md'],
  );
  assert.equal(
    fs.readFileSync(path.join(firstDirectory, 'report.md'), 'utf8'),
    renderRfW070Markdown(liveReport),
  );
  const manifest = readJson(path.join(firstDirectory, 'manifest.json'));
  assert.equal(
    manifest.files.find((entry) => entry.name === 'report.json').sha256,
    createHash('sha256')
      .update(fs.readFileSync(path.join(firstDirectory, 'report.json')))
      .digest('hex'),
  );
  assert.deepEqual(
    verifyArtifactDirectory(firstDirectory, { repoRoot: repositoryRoot }),
    [],
  );

  const emptyRepository = path.join(root, 'empty-repo');
  fs.mkdirSync(emptyRepository);
  const missingPins = verifyArtifactDirectory(firstDirectory, {
    repoRoot: emptyRepository,
  });
  assert.equal(
    missingPins.filter((entry) => entry.code === 'source-pin-missing').length,
    7,
  );
  assert.deepEqual(
    verifyArtifactDirectory(firstDirectory, {
      repoRoot: emptyRepository,
      verifySourcePins: false,
    }),
    [],
  );

  const tamperedDirectory = path.join(root, 'tampered');
  writeRfW070Artifacts({
    outputDirectory: tamperedDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  const tamperedPath = path.join(tamperedDirectory, 'report.json');
  const tamperedText = fs.readFileSync(tamperedPath, 'utf8')
    .replace('"productChangesApplied": false', '"productChangesApplied": true');
  fs.writeFileSync(tamperedPath, tamperedText);
  const tamperedMismatches = verifyArtifactDirectory(tamperedDirectory, {
    repoRoot: repositoryRoot,
  });
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'artifact-bytes-mismatch'
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'artifact-sha256-mismatch'
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'report-invariant:productChangesApplied'
  )));
  assert.ok(tamperedMismatches.some((entry) => (
    entry.code === 'markdown-content-mismatch'
  )));

  const extraDirectory = path.join(root, 'extra');
  writeRfW070Artifacts({
    outputDirectory: extraDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.writeFileSync(path.join(extraDirectory, 'unexpected.txt'), 'x');
  assert.ok(
    verifyArtifactDirectory(extraDirectory, { repoRoot: repositoryRoot })
      .some((entry) => entry.code === 'artifact-set-mismatch'),
  );
  assert.throws(
    () => writeRfW070Artifacts({
      outputDirectory: extraDirectory,
      report: liveReport,
      repoRoot: repositoryRoot,
    }),
    /unexpected entries/,
  );

  const missingManifestDirectory = path.join(root, 'missing-manifest');
  writeRfW070Artifacts({
    outputDirectory: missingManifestDirectory,
    report: liveReport,
    repoRoot: repositoryRoot,
  });
  fs.rmSync(path.join(missingManifestDirectory, 'manifest.json'));
  assert.ok(
    verifyArtifactDirectory(missingManifestDirectory, {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'manifest-missing'),
  );
  assert.ok(
    verifyArtifactDirectory(path.join(root, 'absent'), {
      repoRoot: repositoryRoot,
    }).some((entry) => entry.code === 'output-missing'),
  );

  const forged = cloneLiveReport();
  forged.productChangesApplied = true;
  const rejectedDirectory = path.join(root, 'rejected');
  assert.throws(
    () => writeRfW070Artifacts({
      outputDirectory: rejectedDirectory,
      report: forged,
      repoRoot: repositoryRoot,
    }),
    /report invariant failure before write/,
  );
  assert.equal(fs.existsSync(rejectedDirectory), false);
});

test('RF-W070 CLI 参数解析、写入 FAIL 退出码与 verify 回读', async () => {
  assert.deepEqual(parseArgs([], { cwd: repositoryRoot }), {
    mode: 'verify',
    outputDirectory: RF_W070_DEFAULT_OUTPUT_DIRECTORY,
    generatedAt: RF_W070_GENERATED_AT,
  });
  assert.equal(parseArgs(['--help'], { cwd: repositoryRoot }).mode, 'help');
  assert.equal(parseArgs(['-h'], { cwd: repositoryRoot }).mode, 'help');
  const parsedWrite = parseArgs([
    '--write',
    '--output',
    'qa-out',
    '--generated-at',
    '2026-12-20T08:30:00+08:00',
  ], { cwd: repositoryRoot });
  assert.equal(parsedWrite.mode, 'write');
  assert.equal(
    parsedWrite.outputDirectory,
    path.join(repositoryRoot, 'qa-out'),
  );
  assert.equal(parsedWrite.generatedAt, '2026-12-20T00:30:00.000Z');
  assert.equal(
    parseArgs(['--verify', '--output', 'qa-out'], {
      cwd: repositoryRoot,
    }).mode,
    'verify',
  );
  assert.throws(() => parseArgs('--verify'), /argv must be an array/);
  assert.throws(() => parseArgs(['--bad']), /first argument must be/);
  assert.throws(
    () => parseArgs(['--write', '--output']),
    /--output requires a non-empty path/,
  );
  assert.throws(
    () => parseArgs(['--write', '--output', '--verify']),
    /--output requires a non-empty path/,
  );
  assert.throws(
    () => parseArgs(['--write', '--output', 'a', '--output', 'b']),
    /duplicate argument: --output/,
  );
  assert.throws(
    () => parseArgs(['--write', '--generated-at']),
    /requires an ISO timestamp/,
  );
  assert.throws(
    () => parseArgs(['--write', '--generated-at', 'not-a-date']),
    /requires an ISO timestamp/,
  );
  assert.throws(
    () => parseArgs([
      '--verify',
      '--generated-at',
      '2026-12-20T00:00:00.000Z',
    ]),
    /only valid with --write/,
  );
  assert.throws(
    () => parseArgs(['--write', '--write']),
    /duplicate or misplaced/,
  );
  assert.throws(
    () => parseArgs(['--write', '--help']),
    /cannot be combined/,
  );
  assert.throws(
    () => parseArgs(['--verify', 'extra']),
    /unknown argument/,
  );

  const root = makeTempDirectory();
  const outputDirectory = path.join(root, 'cli-output');
  const timestamp = '2026-12-20T01:02:03.000Z';
  const buildReport = async ({ generatedAt }) => ({
    ...cloneLiveReport(),
    generatedAt,
  });
  const written = await runRfW070QaCli([
    '--write',
    '--output',
    outputDirectory,
    '--generated-at',
    timestamp,
  ], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(written.exitCode, 1);
  assert.equal(written.written, true);
  assert.equal(written.report.status, 'FAIL');
  assert.equal(written.report.generatedAt, timestamp);
  assert.deepEqual(written.mismatches, []);
  assert.match(written.stdout, /\[rf-w070\] written/);
  assert.match(written.stdout, /status=FAIL/);
  assert.match(written.stdout, /mismatches=0/);

  const verified = await runRfW070QaCli([
    '--verify',
    '--output',
    outputDirectory,
  ], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(verified.exitCode, 0);
  assert.equal(verified.written, false);
  assert.equal(verified.report.status, 'FAIL');
  assert.equal(verified.report.generatedAt, timestamp);
  assert.deepEqual(verified.mismatches, []);
  assert.match(verified.stdout, /\[rf-w070\] readback/);
  assert.match(verified.stdout, /mismatches=0/);

  const help = await runRfW070QaCli(['--help'], {
    buildReport,
    repoRoot: repositoryRoot,
  });
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /Usage:/);
  assert.equal(help.written, false);

  await assert.rejects(
    () => runRfW070QaCli([
      '--write',
      '--output',
      outputDirectory,
    ], {
      buildReport: async () => {
        throw new Error('simulated missing input');
      },
      repoRoot: repositoryRoot,
    }),
    /simulated missing input/,
  );
  assert.deepEqual(
    verifyArtifactDirectory(outputDirectory, { repoRoot: repositoryRoot }),
    [],
  );

  const emptyRepository = path.join(root, 'missing-inputs');
  fs.mkdirSync(emptyRepository);
  assert.throws(
    () => loadLiveRfW070Inputs({ repoRoot: emptyRepository }),
    (error) => (
      error?.code === 'RF_W070_INPUT_ERROR'
      && /w057Report not found/.test(error.message)
    ),
  );
});
