import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WORLDS } from '../src/worlds.js';
import {
  RF_W072_GENERATED_AT,
  RF_W072_GL_LEQUAL,
  RF_W072_MANIFEST_SCHEMA,
  RF_W072_MATRIX_TOLERANCE,
  RF_W072_MIN_TARGET_PIXELS,
  RF_W072_PROBE_SPECS,
  RF_W072_SCHEMA,
  RF_W072_VIEWPORT,
  analyzeTargetGeometry,
  buildCameraInputPlan,
  buildRfW072Manifest,
  buildRfW072ProbePlan,
  buildRfW072Report,
  buildTargetDiffMask,
  compareRgbaPixels,
  countTargetMaskNearScreenPoint,
  invertMat4,
  matchCapturedTargetDraws,
  normalizeAngle,
  projectPointMat4,
  rayTerrainIntersection,
  rayTriangleIntersection,
  renderRfW072Markdown,
  sampleTargetPixelRays,
  screenPixelRay,
  sha256,
  transformPointMat4,
  validateRfW072Report,
} from '../src/rf-w072-building-penetration-browser-qa.js';
import {
  defaultOutputDirectory,
  parseArgs,
  verifyArtifactDirectory,
} from '../scripts/qa-rf-w072-building-penetration-browser-qa.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const w070ReportPath = path.join(
  webRoot,
  'output',
  'forward-rf-w070-map-grounding-orientation',
  'report.json',
);
const IDENTITY_MATRIX = Object.freeze([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);

function round(value, digits = 6) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function assertVectorClose(actual, expected, tolerance = 1e-6) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => {
    assert.ok(
      Math.abs(value - expected[index]) <= tolerance,
      `index ${index}: ${value} vs ${expected[index]}`,
    );
  });
}

function makePngHeader(width = RF_W072_VIEWPORT.width, height = RF_W072_VIEWPORT.height) {
  const header = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    .copy(header, 0);
  header.writeUInt32BE(13, 8);
  header.write('IHDR', 12, 'ascii');
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}

function createSyntheticProbe(index, files) {
  const id = `synthetic-probe-${String(index + 1).padStart(2, '0')}`;
  const screenshotPath = `${id}.png`;
  const hiddenPath = `${id}-target-hidden.png`;
  const diffPath = `${id}-target-diff.png`;
  const screenshotBuffer = Buffer.concat([
    makePngHeader(),
    Buffer.from([index, 1]),
  ]);
  const hiddenBuffer = Buffer.concat([
    makePngHeader(),
    Buffer.from([index, 2]),
  ]);
  const diffBuffer = Buffer.concat([
    makePngHeader(),
    Buffer.from([index, 3]),
  ]);
  files[screenshotPath] = screenshotBuffer;
  files[hiddenPath] = hiddenBuffer;
  files[diffPath] = diffBuffer;
  return {
    id,
    zoneId: RF_W072_PROBE_SPECS[index].zoneId,
    instanceId: RF_W072_PROBE_SPECS[index].instanceId,
    assetId: RF_W072_PROBE_SPECS[index].assetId,
    category: RF_W072_PROBE_SPECS[index].category,
    title: `合成探针 ${index + 1}`,
    evidenceRefs: [...RF_W072_PROBE_SPECS[index].evidenceRefs],
    originalLocatorNote: 'test-only fixture',
    requirement: 'test-only fixture',
    acceptanceVectorId: `V-W072-0${index + 1}`,
    plan: {
      observer: {
        x: RF_W072_PROBE_SPECS[index].observer.x,
        y: RF_W072_PROBE_SPECS[index].observer.y,
        terrainZ: 10,
      },
      lookAt: {
        x: RF_W072_PROBE_SPECS[index].lookAt.x,
        y: RF_W072_PROBE_SPECS[index].lookAt.y,
        terrainZ: 10,
      },
      cameraRequest: {
        yaw: 0,
        pitch: RF_W072_PROBE_SPECS[index].camera.pitch,
        distance: RF_W072_PROBE_SPECS[index].camera.distance,
        viewport: { ...RF_W072_VIEWPORT },
      },
      plannedCamera: {
        desiredEye: [0, 20, 0],
        desiredEyeClearance: 10,
      },
      record: {
        elevationWorld: 10,
        raw: null,
      },
    },
    observed: {
      screenshot: {
        path: screenshotPath,
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
        bytes: screenshotBuffer.length,
        sha256: sha256(screenshotBuffer),
      },
      targetHiddenScreenshot: {
        path: hiddenPath,
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
        bytes: hiddenBuffer.length,
        sha256: sha256(hiddenBuffer),
      },
      targetDiffScreenshot: {
        path: diffPath,
        width: RF_W072_VIEWPORT.width,
        height: RF_W072_VIEWPORT.height,
        bytes: diffBuffer.length,
        sha256: sha256(diffBuffer),
        changedPixels: RF_W072_MIN_TARGET_PIXELS + 10,
      },
      visibility: {
        changedPixels: RF_W072_MIN_TARGET_PIXELS + 10,
        changedRatio: 0.002,
        boundingBox: {
          minX: 100,
          minY: 100,
          maxX: 140,
          maxY: 140,
          width: 41,
          height: 41,
        },
      },
      targetDrawMatch: {
        best: { matrixMaxAbsError: 0.0001 },
        drawStates: {
          cullFaceEnabled: [],
          depthTestEnabled: [true],
          depthFunc: [RF_W072_GL_LEQUAL],
          depthMask: [true],
          blendEnabled: [false],
          stencilTestEnabled: [false],
        },
      },
      targetHiddenDrawMatch: { matchedDrawCount: 0 },
      targetHiddenGlCapture: { skippedTargetDrawCount: 2 },
      targetGeometry: {
        verticesScanned: 12,
        trianglesScanned: 4,
        contactTriangleCount: 2,
        verticesBelow3: 2,
        verticesAbove3: 2,
        minimumTerrainGap: -4,
        maximumTerrainGap: 4,
        contactTriangle: {
          scanTriangleIndex: 17,
          primitiveId: 'test-primitive',
          materialId: 1,
          textureId: 2,
          gaps: [-4, 1, 4],
          rawNifState: { schema: 1, stencil: null, zBuffer: true },
          freshRawSource: 'isolated-fresh-import-schema-1',
          terrainIntersections: [
            {
              edge: 'v0-v1',
              world: [0, 10, 0],
              terrainY: 10,
              gap: 0,
            },
          ],
        },
        deepestTriangle: {
          scanTriangleIndex: 18,
          primitiveId: 'test-primitive',
          textureId: 2,
          gaps: [-4, -2, -1],
        },
      },
      rayAttribution: {
        sampledPixels: 4,
        targetHits: 4,
        targetNearest: 4,
        terrainOccludes: 0,
        terrainCrossingTargetHits: 4,
        terrainCrossingTargetNearest: 4,
        contactEvidenceMode: 'crossing-triangle-rays',
        minimumModelDistance: 12,
        minimumSurfaceSeparation: 2,
      },
      contactProjection: {
        screenX: 720,
        screenY: 450,
        inside: true,
      },
      contactScreenInfluence: {
        pixel: { x: 720, y: 450 },
        radius: 10,
        count: 120,
      },
    },
    checks: {
      runtimeCaptured: true,
      targetDrawMatched: true,
      sourceElevationPreserved: true,
      withinRunPixelStable: true,
      targetVisible: true,
      rayAttributionConfirmed: true,
      geometryTerrainContact: true,
      rawNifBoundaryRecorded: true,
      cleanDiagnostics: true,
    },
    classification: {
      visibleCurrentWebIntersectionObserved: true,
      confirmedOriginalDefect: false,
      originalParityClaimed: false,
      productChangesAuthorized: false,
    },
  };
}

function createSyntheticReportPackage() {
  const files = {};
  const probes = RF_W072_PROBE_SPECS.map((_, index) => (
    createSyntheticProbe(index, files)
  ));
  const report = buildRfW072Report({
    probes,
    generatedAt: RF_W072_GENERATED_AT,
    runtime: { fixture: true },
    rawNifBoundary: null,
  });
  files['report.json'] = Buffer.from(`${JSON.stringify(report, null, 2)}\n`);
  files['report.md'] = Buffer.from(renderRfW072Markdown(report));
  const manifest = buildRfW072Manifest({
    files,
    generatedAt: RF_W072_GENERATED_AT,
  });
  files['manifest.json'] = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  return { files, manifest, probes, report };
}

test('RF-W072 probe plan pins all five source-elevation cameras', () => {
  const w070Report = JSON.parse(fs.readFileSync(w070ReportPath, 'utf8'));
  const plan = buildRfW072ProbePlan({ w070Report });
  assert.equal(plan.length, 5);
  assert.deepEqual(
    plan.map((probe) => probe.id),
    RF_W072_PROBE_SPECS.map((spec) => spec.id),
  );
  assert.equal(new Set(plan.map((probe) => probe.instanceId)).size, 5);
  for (const probe of plan) {
    assert.ok(probe.w070Evidence, probe.id);
    assert.equal(probe.expectedPlacement.terrainAnchored, false);
    assert.equal(probe.expectedPlacement.elevationAuthoritative, true);
    assert.equal(probe.expectedPlacement.groundOffset, 0);
    assert.ok(
      Math.abs(
        probe.expectedModelMatrix[13] - probe.record.elevationWorld,
      ) < RF_W072_MATRIX_TOLERANCE,
    );
    assert.ok(probe.plannedCamera.desiredEyeClearance > 0);
    assert.equal(
      probe.expectedModelMatrix[13],
      probe.expectedModelTranslation[1],
    );
    const world = WORLDS.get(probe.zoneId);
    assert.ok(world);
    assert.ok(
      world.environmentScene.records.some(
        (record) => record.instanceId === probe.instanceId,
      ),
    );
  }

  assert.throws(
    () => buildRfW072ProbePlan({
      w070Report: { ...w070Report, status: 'PASS' },
    }),
    /W070 candidate report must remain FAIL/,
  );
  assert.throws(
    () => buildRfW072ProbePlan({
      w070Report: {
        ...w070Report,
        summary: { ...w070Report.summary, activeZonesEvaluated: 16 },
      },
    }),
    /17 active zones/,
  );
});

test('RF-W072 camera and matrix helpers preserve fixed probe math', () => {
  assert.ok(Math.abs(normalizeAngle((3 * Math.PI) / 2) + Math.PI / 2) < 1e-12);
  assertVectorClose(
    transformPointMat4(IDENTITY_MATRIX, [3, -4, 5]).slice(0, 3),
    [3, -4, 5],
  );
  const translation = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    5, 6, 7, 1,
  ];
  const inverseTranslation = invertMat4(translation);
  assert.ok(inverseTranslation);
  assertVectorClose(
    inverseTranslation,
    [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      -5, -6, -7, 1,
    ],
  );
  assert.equal(invertMat4([1, 2, 3]), null);
  assert.equal(invertMat4(new Array(16).fill(0)), null);

  const projected = projectPointMat4(IDENTITY_MATRIX, [0, 0, 0, 1]);
  assert.equal(projected.inside, true);
  assert.equal(projected.screenX, RF_W072_VIEWPORT.width / 2);
  assert.equal(projected.screenY, RF_W072_VIEWPORT.height / 2);
  const centerRay = screenPixelRay(
    IDENTITY_MATRIX,
    RF_W072_VIEWPORT.width / 2 - 0.5,
    RF_W072_VIEWPORT.height / 2 - 0.5,
  );
  assertVectorClose(centerRay.origin, [0, 0, -1]);
  assertVectorClose(centerRay.direction, [0, 0, 1]);

  const cameraPlan = buildCameraInputPlan(
    { yaw: 0.1, pitch: 0.2, distance: 20 },
    { yaw: 0.2, pitch: 0.25, distance: 30 },
  );
  assert.ok(Math.abs(cameraPlan.expected.yaw - 0.2) < 1e-12);
  assert.equal(cameraPlan.expected.pitch, 0.25);
  assert.equal(cameraPlan.expected.distance, 30);
  assert.equal(cameraPlan.drag.startX, RF_W072_VIEWPORT.width / 2);
  assert.ok(Math.abs(cameraPlan.drag.endX - 700) < 1e-9);
  assert.equal(cameraPlan.drag.endY, 462.5);
  assert.ok(cameraPlan.wheel.deltaY > 0);
  assert.throws(
    () => buildCameraInputPlan(
      { yaw: 0, pitch: 0, distance: 10 },
      { yaw: 1.5, pitch: 0.1, distance: 10 },
      { width: 400, height: 300 },
    ),
    /outside viewport/,
  );
});

test('RF-W072 geometry identifies terrain-crossing triangles and ray depth', () => {
  const interleaved = new Float32Array([
    -1, -4, 0, 0, 0, 1, 0, 0,
    0, 1, 0, 0, 0, 1, 0, 0,
    1, 4, 0, 0, 0, 1, 0, 0,
  ]);
  const renderData = {
    batches: [{
      vertexCount: 3,
      interleaved,
      indices: [0, 1, 2],
      subPrimitives: [{
        primitiveId: 'shape-17',
        indexOffset: 0,
        indexCount: 3,
      }],
    }],
  };
  const rawNifState = {
    schemaVersion: 1,
    zBuffer: true,
    stencil: { enabled: false },
  };
  const meshPackage = {
    lods: [{
      primitives: [{
        id: 'shape-17',
        componentIndex: 3,
        materialId: 42,
        textureId: 'stone',
        rawNifState: null,
      }],
    }],
  };
  const freshPackage = {
    lods: [{
      primitives: [{
        id: 'shape-17',
        componentIndex: 3,
        materialId: 42,
        textureId: 'stone',
        material: { name: 'stone.mat' },
        rawNifState,
      }],
    }],
  };
  const analysis = analyzeTargetGeometry({
    renderData,
    meshPackage,
    freshPackage,
    modelMatrix: IDENTITY_MATRIX,
    sampleTerrain: () => 0,
    lookAt: { x: 0, y: 0 },
  });
  assert.equal(analysis.triangles.length, 1);
  assert.equal(analysis.summary.verticesScanned, 3);
  assert.equal(analysis.summary.trianglesScanned, 1);
  assert.equal(analysis.summary.contactTriangleCount, 1);
  assert.equal(analysis.summary.verticesBelow3, 1);
  assert.equal(analysis.summary.verticesAbove3, 1);
  assert.equal(analysis.summary.minimumTerrainGap, -4);
  assert.equal(analysis.summary.maximumTerrainGap, 4);
  assert.equal(analysis.summary.contactTriangle.primitiveId, 'shape-17');
  assert.equal(analysis.summary.contactTriangle.materialId, 42);
  assert.equal(analysis.summary.contactTriangle.textureId, 'stone');
  assert.deepEqual(analysis.summary.contactTriangle.rawNifState, rawNifState);
  assert.equal(
    analysis.summary.contactTriangle.freshRawSource,
    'isolated-fresh-import-schema-1',
  );
  assert.equal(
    analysis.summary.contactTriangle.terrainIntersections.length,
    2,
  );
  for (
    const intersection
    of analysis.summary.contactTriangle.terrainIntersections
  ) {
    assert.ok(Math.abs(intersection.gap) < 1e-4);
  }

  const triangleHit = rayTriangleIntersection(
    [0, 5, 0],
    [0, -1, 0],
    [-1, 0, -1],
    [0, 0, 1],
    [1, 0, -1],
  );
  assert.equal(triangleHit.distance, 5);
  assertVectorClose(triangleHit.point, [0, 0, 0]);
  assert.equal(
    rayTriangleIntersection(
      [0, 5, 0],
      [0, 1, 0],
      [-1, 0, -1],
      [0, 0, 1],
      [1, 0, -1],
    ),
    null,
  );
  const terrainHit = rayTerrainIntersection(
    [0, 2, -1],
    [0, 0, 1],
    (x, z) => z - 1,
    { maxDistance: 5, step: 0.5 },
  );
  assert.ok(terrainHit);
  assert.ok(Math.abs(terrainHit.distance - 4) < 1e-4);

  const rayResult = sampleTargetPixelRays({
    pixels: [{
      x: RF_W072_VIEWPORT.width / 2 - 0.5,
      y: RF_W072_VIEWPORT.height / 2 - 0.5,
      delta: 12,
    }],
    viewProjection: IDENTITY_MATRIX,
    triangles: [{
      scanTriangleIndex: 0,
      descriptor: {
        primitiveId: 'ray-target',
        materialId: 11,
        textureId: 'terrain',
      },
      worldVertices: [
        [-0.5, -1.5, 0],
        [0.5, -1.5, 0],
        [0, 2, 0],
      ],
    }],
    sampleTerrain: (x, z) => z - 1,
  });
  assert.equal(rayResult.sampledPixels, 1);
  assert.equal(rayResult.raysBuilt, 1);
  assert.equal(rayResult.targetHits, 1);
  assert.equal(rayResult.terrainHits, 1);
  assert.equal(rayResult.targetNearest, 1);
  assert.equal(rayResult.terrainOccludes, 0);
  assert.equal(rayResult.terrainCrossingTargetHits, 1);
  assert.equal(rayResult.terrainCrossingTargetNearest, 1);
  assert.equal(rayResult.minimumSurfaceSeparation, 1);
  assert.equal(rayResult.samples[0].primitiveId, 'ray-target');
  assert.equal(rayResult.samples[0].terrainCrossing, true);
});

test('RF-W072 pixel diff, mask affinity and draw matcher stay deterministic', () => {
  const width = 5;
  const height = 5;
  const baseline = Buffer.alloc(width * height * 4, 255);
  const hidden = Buffer.from(baseline);
  for (let y = 1; y <= 3; y += 1) {
    for (let x = 1; x <= 3; x += 1) {
      const offset = (y * width + x) * 4;
      hidden[offset] = 200;
      hidden[offset + 1] = 100;
      hidden[offset + 2] = 50;
    }
  }
  const diff = compareRgbaPixels(baseline, hidden, width, height);
  assert.equal(diff.changedPixels, 9);
  assert.equal(diff.changedRatio, round(9 / 25));
  assert.deepEqual(diff.boundingBox, {
    minX: 1,
    minY: 1,
    maxX: 3,
    maxY: 3,
    width: 3,
    height: 3,
  });
  assert.equal(diff.interiorPixelCount, 1);
  assert.deepEqual(diff.raySamples, [{ x: 2, y: 2, delta: 415 }]);
  const mask = buildTargetDiffMask({
    baselineData: baseline,
    hiddenData: hidden,
    width,
    height,
  });
  assert.equal(mask.changedPixels, 9);
  assert.equal(mask.mask[2 * width + 2], 1);
  assert.deepEqual(
    countTargetMaskNearScreenPoint({
      mask: mask.mask,
      width,
      height,
      point: { screenX: 2, screenY: 2 },
      radius: 1,
    }),
    { pixel: { x: 2, y: 2 }, radius: 1, count: 9 },
  );
  assert.throws(
    () => compareRgbaPixels(baseline, Buffer.alloc(4), width, height),
    /equal length/,
  );

  const expected = [...IDENTITY_MATRIX];
  const near = [...IDENTITY_MATRIX];
  near[13] = RF_W072_MATRIX_TOLERANCE / 2;
  const far = [...IDENTITY_MATRIX];
  far[13] = RF_W072_MATRIX_TOLERANCE * 4;
  const match = matchCapturedTargetDraws([
    {
      frame: 4,
      programId: 9,
      count: 30,
      modelMatrix: far,
      cullFaceEnabled: true,
      depthTestEnabled: true,
      depthFunc: RF_W072_GL_LEQUAL,
      depthMask: true,
      blendEnabled: false,
      stencilTestEnabled: false,
    },
    {
      frame: 2,
      programId: 7,
      count: 60,
      modelMatrix: near,
      cullFaceEnabled: false,
      depthTestEnabled: true,
      depthFunc: RF_W072_GL_LEQUAL,
      depthMask: true,
      blendEnabled: false,
      stencilTestEnabled: false,
      viewProjection: [...IDENTITY_MATRIX],
    },
    { frame: 3, modelMatrix: [1, 2, 3] },
    null,
  ], expected);
  assert.equal(match.totalDrawsInspected, 4);
  assert.equal(match.matchedDrawCount, 1);
  assert.deepEqual(match.matchedFrames, [2]);
  assert.deepEqual(match.matchedProgramIds, [7]);
  assert.equal(match.matchedVertexElements, 60);
  assert.equal(match.best.matrixMaxAbsError, RF_W072_MATRIX_TOLERANCE / 2);
  assert.deepEqual(match.drawStates.cullFaceEnabled, [false]);
  assert.deepEqual(match.drawStates.depthFunc, [RF_W072_GL_LEQUAL]);
  assert.equal(match.matchedDraws[0].viewProjection.length, 16);
});

test('RF-W072 report invariants fail closed on product or evidence mutations', () => {
  const { report } = createSyntheticReportPackage();
  assert.equal(report.schema, RF_W072_SCHEMA);
  assert.equal(report.status, 'FAIL');
  assert.equal(report.captureStatus, 'PASS');
  assert.equal(report.productChangesApplied, false);
  assert.equal(report.versionMapping.baselineVersion, '0.5.9');
  assert.equal(report.versionMapping.proposedMinimumVersion, '0.5.10');
  assert.equal(report.versionMapping.changed, false);
  assert.equal(report.summary.probes, 5);
  assert.equal(report.summary.targetVisible, 5);
  assert.equal(report.summary.cleanDiagnostics, 5);
  assert.deepEqual(validateRfW072Report(report), {
    valid: true,
    failures: [],
  });

  const productMutation = structuredClone(report);
  productMutation.productChangesApplied = true;
  assert.deepEqual(
    validateRfW072Report(productMutation).failures.includes(
      'productChangesApplied',
    ),
    true,
  );
  const boundaryMutation = structuredClone(report);
  boundaryMutation.evidenceBoundary.productFixAuthorized = true;
  assert.ok(
    validateRfW072Report(boundaryMutation).failures.includes(
      'evidenceBoundary',
    ),
  );
  const parityMutation = structuredClone(report);
  parityMutation.probes[0].classification.originalParityClaimed = true;
  assert.ok(
    validateRfW072Report(parityMutation).failures.includes(
      'synthetic-probe-01:originalParityClaimed',
    ),
  );
  const summaryMutation = structuredClone(report);
  summaryMutation.summary.cleanDiagnostics = 4;
  assert.ok(
    validateRfW072Report(summaryMutation).failures.includes(
      'summary.cleanDiagnostics',
    ),
  );
  const pixelMutation = structuredClone(report);
  pixelMutation.probes[2].observed.visibility.changedPixels =
    RF_W072_MIN_TARGET_PIXELS - 1;
  assert.ok(
    validateRfW072Report(pixelMutation).failures.includes(
      'synthetic-probe-03:visiblePixelThreshold',
    ),
  );
  const evidenceMutation = structuredClone(report);
  evidenceMutation.probes[0].observed.rayAttribution.terrainCrossingTargetHits = 0;
  evidenceMutation.probes[0].observed.rayAttribution.terrainCrossingTargetNearest = 0;
  evidenceMutation.probes[0].observed.contactProjection = { inside: false };
  evidenceMutation.probes[0].observed.contactScreenInfluence = { count: 0 };
  assert.ok(
    validateRfW072Report(evidenceMutation).failures.includes(
      'synthetic-probe-01:rayAttribution',
    ),
  );
});

test('RF-W072 markdown, manifest and artifact verifier detect tampering', () => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w072-test-'),
  );
  try {
    const { files, manifest, report } = createSyntheticReportPackage();
    assert.equal(manifest.schema, RF_W072_MANIFEST_SCHEMA);
    assert.deepEqual(
      manifest.files.map((entry) => entry.name),
      [...manifest.files.map((entry) => entry.name)].sort(
        (left, right) => left.localeCompare(right),
      ),
    );
    assert.equal(
      manifest.files.find((entry) => entry.name === 'report.json').sha256,
      sha256(files['report.json']),
    );
    const summary = renderRfW072Markdown(report);
    assert.match(summary, /RF-W072 建筑穿模真实 Chromium 复现/);
    assert.match(summary, /候选根因逐项对账/);
    assert.match(summary, /可执行验收向量/);
    assert.match(summary, /raw NIF 与本地归档边界/);
    assert.match(summary, /失败回退与版本映射/);
    assert.doesNotMatch(summary, /\bundefined\b/);
    for (const [name, buffer] of Object.entries(files)) {
      fs.writeFileSync(path.join(directory, name), buffer);
    }
    assert.deepEqual(verifyArtifactDirectory(directory), []);

    fs.appendFileSync(path.join(directory, 'report.json'), '\n');
    const sizeMismatch = verifyArtifactDirectory(directory);
    assert.ok(
      sizeMismatch.some((entry) => entry.code === 'file-bytes-mismatch'),
    );
    assert.ok(
      sizeMismatch.some((entry) => entry.code === 'file-sha256-mismatch'),
    );

    const intact = createSyntheticReportPackage();
    const cleanDirectory = fs.mkdtempSync(
      path.join(os.tmpdir(), 'gayax-rf-w072-test-clean-'),
    );
    try {
      for (const [name, buffer] of Object.entries(intact.files)) {
        fs.writeFileSync(path.join(cleanDirectory, name), buffer);
      }
      fs.writeFileSync(path.join(cleanDirectory, 'unexpected.txt'), 'x');
      assert.ok(
        verifyArtifactDirectory(cleanDirectory).some(
          (entry) => entry.code === 'unexpected-entry',
        ),
      );
    } finally {
      fs.rmSync(cleanDirectory, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
  assert.deepEqual(
    verifyArtifactDirectory(path.join(os.tmpdir(), 'gayax-rf-w072-missing')),
    [{
      code: 'output-missing',
      path: path.resolve(
        path.join(os.tmpdir(), 'gayax-rf-w072-missing'),
      ),
    }],
  );
});

test('RF-W072 CLI argument parser enforces write and verify modes', () => {
  assert.deepEqual(parseArgs([]), {
    mode: 'verify',
    outputDirectory: defaultOutputDirectory,
    generatedAt: RF_W072_GENERATED_AT,
  });
  assert.deepEqual(parseArgs(['--help']), { mode: 'help' });
  const parsed = parseArgs([
    '--write',
    '--output',
    'tmp/rf-w072-test',
    '--generated-at',
    RF_W072_GENERATED_AT,
  ]);
  assert.equal(parsed.mode, 'write');
  assert.equal(
    parsed.outputDirectory,
    path.resolve(process.cwd(), 'tmp/rf-w072-test'),
  );
  assert.equal(parsed.generatedAt, RF_W072_GENERATED_AT);
  assert.throws(
    () => parseArgs(['--verify', '--generated-at', RF_W072_GENERATED_AT]),
    /only valid with --write/,
  );
  assert.throws(
    () => parseArgs(['--write', '--unknown']),
    /unknown argument/,
  );
  assert.throws(
    () => parseArgs(['--output', 'foo']),
    /first argument must be --write or --verify/,
  );
  assert.throws(
    () => parseArgs(['--verify', '--output']),
    /requires a path/,
  );
});
