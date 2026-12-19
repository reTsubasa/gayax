import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W063_ACCEPTANCE_VECTORS,
  RF_W063_CAMERA_TOLERANCE,
  RF_W063_GENERATED_AT,
  RF_W063_MATRIX_TOLERANCE,
  RF_W063_SCHEMA,
  RF_W063_VIEWPORT,
  buildCameraInputPlan,
  buildRfW063Manifest,
  buildRfW063ProbePlan,
  buildRfW063Report,
  cameraYawTowardPoint,
  matchCapturedTargetDraws,
  normalizeAngle,
  renderRfW063Markdown,
  sha256,
  validateRfW063Report,
} from '../src/rf-w063-building-terrain-visual-qa.js';
import {
  parseArgs,
  verifyArtifactDirectory,
} from '../scripts/qa-rf-w063-building-terrain-visual-qa.mjs';

const W060_REPORT = Object.freeze({
  status: 'FAIL',
  terrainFootprintScreening: {
    rows: [
      {
        instanceId: '299:z201:69',
        zoneId: '299',
        assetId: 'building-es-stone04',
        flags: 0,
        elevationWorld: -27.35495,
        anchorTerrainZ: 108.78944,
        anchorGap: -136.14439,
        footprintXzAabb: {
          minX: 15195.2061,
          maxX: 15306.0252,
          minZ: 8064.4579,
          maxZ: 8136.2424,
          width: 110.8191,
          depth: 71.7845,
        },
        grid: {
          terrainMin: -15.6,
          terrainMax: 296.5763,
          terrainRange: 312.1763,
          terrainMean: 125.4085,
        },
        screenFlags: {
          evidenceGrade: 'C',
          staticOnly: true,
          runtimeClaim: false,
        },
      },
      {
        instanceId: '399:z301:159',
        zoneId: '399',
        assetId: 'building-es-stone04',
        flags: 0,
        elevationWorld: 12.85515,
        anchorTerrainZ: 12.897138,
        anchorGap: -0.041988,
        footprintXzAabb: {
          minX: 1378.1614,
          maxX: 1468.964,
          minZ: 1419.274,
          maxZ: 1468.8079,
          width: 90.8025,
          depth: 49.534,
        },
        grid: {
          terrainMin: 11.8983,
          terrainMax: 178.8541,
          terrainRange: 166.9558,
          terrainMean: 58.8569,
        },
        screenFlags: {
          evidenceGrade: 'C',
          staticOnly: true,
          runtimeClaim: false,
        },
      },
      {
        instanceId: '399:z303:310',
        zoneId: '399',
        assetId: 'building-el-camp01',
        flags: 0,
        elevationWorld: 283.320996,
        anchorTerrainZ: 262.784038,
        anchorGap: 20.536958,
        footprintXzAabb: {
          minX: 12010.4586,
          maxX: 12422.7659,
          minZ: 3846.6172,
          maxZ: 4246.0919,
          width: 412.3073,
          depth: 399.4747,
        },
        grid: {
          terrainMin: 253.816,
          terrainMax: 657.1373,
          terrainRange: 403.3214,
          terrainMean: 317.6225,
        },
        screenFlags: {
          evidenceGrade: 'C',
          staticOnly: true,
          runtimeClaim: false,
        },
      },
      {
        instanceId: '399:z304:301',
        zoneId: '399',
        assetId: 'group-el-well02',
        flags: 0,
        elevationWorld: 190.360999,
        anchorTerrainZ: 541.173599,
        anchorGap: -350.8126,
        footprintXzAabb: {
          minX: 14942.41,
          maxX: 15598.399,
          minZ: 2538.2702,
          maxZ: 2601.5833,
          width: 655.9891,
          depth: 63.3131,
        },
        grid: {
          terrainMin: 234.8,
          terrainMax: 737.2939,
          terrainRange: 502.4939,
          terrainMean: 500.6883,
        },
        screenFlags: {
          evidenceGrade: 'C',
          staticOnly: true,
          runtimeClaim: false,
        },
      },
      {
        instanceId: '499:z400:141',
        zoneId: '499',
        assetId: 'building-ge-bridge08',
        flags: 0,
        elevationWorld: -58.9,
        anchorTerrainZ: -468.7,
        anchorGap: 409.8,
        footprintXzAabb: {
          minX: 9644.6819,
          maxX: 10625.5299,
          minZ: 10479.2413,
          maxZ: 10974.8353,
          width: 980.848,
          depth: 495.594,
        },
        grid: {
          terrainMin: -468.7,
          terrainMax: -27.0904,
          terrainRange: 441.6096,
          terrainMean: -216.8162,
        },
        screenFlags: {
          evidenceGrade: 'C',
          staticOnly: true,
          runtimeClaim: false,
        },
      },
    ],
  },
});

function mockProbe(planEntry) {
  return {
    id: planEntry.id,
    assetId: planEntry.assetId,
    plan: planEntry,
    observed: {
      screenshot: {
        width: RF_W063_VIEWPORT.width,
        height: RF_W063_VIEWPORT.height,
        sha256: 'a'.repeat(64),
      },
      targetDrawMatch: {
        best: {
          matrixMaxAbsError: 1e-8,
        },
      },
    },
    checks: {
      runtimeCaptured: true,
      targetDrawMatched: true,
      sourceElevationPreserved: true,
      withinRunPixelStable: true,
      cleanDiagnostics: true,
    },
    classification: {
      confirmedVisibleDefect: false,
      originalParityClaimed: false,
      productChangesAuthorized: false,
    },
  };
}

test('RF-W063 plan preserves source elevation and validates camera geometry', () => {
  const plan = buildRfW063ProbePlan({ w060Report: W060_REPORT });
  assert.equal(plan.length, 5);
  for (const entry of plan) {
    assert.equal(entry.expectedPlacement.terrainAnchored, false);
    assert.equal(entry.expectedPlacement.elevationAuthoritative, true);
    assert.equal(entry.expectedPlacement.groundOffset, 0);
    assert.equal(entry.expectedPlacement.collisionApplied, false);
    assert.ok(
      Math.abs(
        entry.expectedModelTranslation[1] - entry.record.elevationWorld,
      ) < RF_W063_MATRIX_TOLERANCE,
    );
    assert.ok(entry.cameraRequest.distance >= 5);
    assert.ok(entry.cameraRequest.distance <= 75);
    assert.ok(
      entry.plannedCamera.desiredEye[1]
        > entry.plannedCamera.desiredEyeTerrainZ,
    );
    assert.equal(entry.screenshot, `${entry.id}.png`);
  }
  assert.ok(
    plan.find((entry) => entry.instanceId === '299:z201:69')
      .w060Screen.anchorGap < -100,
  );
});

test('RF-W063 camera plan converts yaw, pitch and distance gestures', () => {
  assert.ok(
    Math.abs(
      normalizeAngle(Math.PI * 3) - normalizeAngle(-Math.PI),
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      Math.abs(cameraYawTowardPoint({ x: 0, y: 0 }, { x: 0, y: 10 }))
        - Math.PI,
    )
      < 1e-12,
  );
  const plan = buildCameraInputPlan(
    { yaw: 0, pitch: 0.19948, distance: 34 },
    { yaw: -2.250846, pitch: 0.38, distance: 72 },
    RF_W063_VIEWPORT,
  );
  assert.equal(plan.expected.yaw, -2.250846);
  assert.equal(plan.expected.pitch, 0.38);
  assert.equal(plan.expected.distance, 72);
  assert.ok(plan.drag.endX > 12 && plan.drag.endX < 1428);
  assert.ok(plan.drag.endY > 12 && plan.drag.endY < 888);
  assert.ok(plan.wheel.deltaY > 0);
  assert.throws(
    () => buildCameraInputPlan(
      { yaw: 0, pitch: 0, distance: 34 },
      { yaw: 0, pitch: 3, distance: 34 },
      RF_W063_VIEWPORT,
    ),
    RangeError,
  );
});

test('RF-W063 GL matcher isolates the exact target instance and state', () => {
  const plan = buildRfW063ProbePlan({ w060Report: W060_REPORT });
  const expected = plan[0].expectedModelMatrix;
  const targetDraw = {
    frame: 23,
    programId: 1,
    mode: 4,
    type: 5123,
    count: 540,
    modelMatrix: expected,
    cullFaceEnabled: false,
    depthTestEnabled: true,
    depthMask: true,
    depthFunc: 0x0203,
    blendEnabled: false,
  };
  const shifted = {
    ...targetDraw,
    frame: 24,
    count: 300,
    modelMatrix: expected.map((value, index) => (
      index === 12 ? value + 0.1 : value
    )),
  };
  const wrongScale = {
    ...targetDraw,
    frame: 24,
    modelMatrix: expected.map((value, index) => (
      index === 5 ? value * 1.1 : value
    )),
  };
  const match = matchCapturedTargetDraws(
    [shifted, wrongScale, targetDraw],
    expected,
  );
  assert.equal(match.totalDrawsInspected, 3);
  assert.equal(match.matchedDrawCount, 1);
  assert.equal(match.matchedVertexElements, 540);
  assert.deepEqual(match.matchedFrames, [23]);
  assert.deepEqual(match.drawStates.cullFaceEnabled, [false]);
  assert.deepEqual(match.drawStates.depthTestEnabled, [true]);
  assert.deepEqual(match.drawStates.depthMask, [true]);
  assert.deepEqual(match.drawStates.depthFunc, [0x0203]);
  assert.ok(match.best.matrixMaxAbsError <= RF_W063_MATRIX_TOLERANCE);
});

test('RF-W063 report fails closed and rejects product mutation flags', () => {
  const plan = buildRfW063ProbePlan({ w060Report: W060_REPORT });
  const report = buildRfW063Report({
    probes: plan.map(mockProbe),
    generatedAt: RF_W063_GENERATED_AT,
    runtime: {
      dbPath: ':memory:',
      sourceFilesUnchanged: true,
      serverErrors: [],
    },
  });
  assert.deepEqual(validateRfW063Report(report), {
    valid: true,
    failures: [],
  });
  assert.equal(report.schema, RF_W063_SCHEMA);
  assert.equal(report.status, 'FAIL');
  assert.equal(report.evidenceGrade, 'C');
  assert.equal(report.productChangesApplied, false);
  assert.ok(report.failureCodes.includes(
    'original-runtime-visual-oracle-missing',
  ));
  assert.equal(report.summary.targetDrawMatched, 5);
  assert.throws(
    () => buildRfW063ProbePlan({
      w060Report: { ...W060_REPORT, status: 'PASS' },
    }),
    /must remain FAIL/,
  );
  const mutated = structuredClone(report);
  mutated.probes[0].classification.productChangesAuthorized = true;
  mutated.probes[1].checks.sourceElevationPreserved = false;
  mutated.productChangesApplied = true;
  const validation = validateRfW063Report(mutated);
  assert.equal(validation.valid, false);
  assert.ok(validation.failures.includes('productChangesApplied'));
  assert.ok(validation.failures.includes(
    'zone299-stone04-69-low-east:productChangesAuthorized',
  ));
  assert.ok(validation.failures.includes(
    'zone399-stone04-159-low-south:sourceElevationPreserved',
  ));
});

test('RF-W063 acceptance vectors and markdown forbid heuristic grounding', () => {
  assert.equal(RF_W063_ACCEPTANCE_VECTORS.length, 5);
  assert.deepEqual(
    RF_W063_ACCEPTANCE_VECTORS.map((entry) => entry.id),
    ['V-W063-01', 'V-W063-02', 'V-W063-03', 'V-W063-04', 'V-W063-05'],
  );
  for (const vector of RF_W063_ACCEPTANCE_VECTORS) {
    assert.match(vector.command, /--write/);
    assert.match(vector.verifyCommand, /--verify/);
    assert.ok(vector.forbiddenAutoFixes.includes('experience-y-offset'));
    assert.ok(vector.forbiddenAutoFixes.includes(
      'terrain-anchor-over-source-elevation',
    ));
    assert.ok(vector.forbiddenAutoFixes.includes(
      'default-property-descriptor-guess',
    ));
  }
  const plan = buildRfW063ProbePlan({ w060Report: W060_REPORT });
  const report = buildRfW063Report({
    probes: plan.map(mockProbe),
    generatedAt: RF_W063_GENERATED_AT,
  });
  const markdown = renderRfW063Markdown(report);
  assert.match(markdown, /状态：`FAIL`/);
  assert.match(markdown, /证据等级：`C`/);
  assert.match(markdown, /产品改动：`false`/);
  assert.match(markdown, /V-W063-05/);
  assert.match(markdown, /禁止经验 Y offset/);
});

test('RF-W063 manifest is deterministic and artifact verification fails closed', () => {
  const files = {
    'b.png': Buffer.from('png'),
    'report.md': Buffer.from('markdown'),
  };
  const first = buildRfW063Manifest({
    files,
    generatedAt: RF_W063_GENERATED_AT,
  });
  const second = buildRfW063Manifest({
    files,
    generatedAt: RF_W063_GENERATED_AT,
  });
  assert.deepEqual(first, second);
  assert.deepEqual(first.files.map((entry) => entry.name), ['b.png', 'report.md']);
  assert.equal(first.files[0].sha256, sha256(files['b.png']));

  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w063-'),
  );
  try {
    assert.deepEqual(
      verifyArtifactDirectory(temporaryRoot).map((entry) => entry.code),
      ['manifest-missing'],
    );
    assert.deepEqual(
      verifyArtifactDirectory(path.join(temporaryRoot, 'missing'))
        .map((entry) => entry.code),
      ['output-missing'],
    );
  } finally {
    const resolved = path.resolve(temporaryRoot);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.match(path.basename(resolved), /^gayax-rf-w063-/);
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});

test('RF-W063 CLI parser defaults to readback and rejects invalid modes', () => {
  const defaults = parseArgs([]);
  assert.equal(defaults.mode, 'verify');
  assert.match(defaults.outputDirectory, /forward-rf-w063/);
  const write = parseArgs([
    '--write',
    '--generated-at',
    '2026-12-20T00:00:00.000Z',
    '--output',
    './tmp-rf-w063',
  ]);
  assert.equal(write.mode, 'write');
  assert.equal(write.generatedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(write.outputDirectory, path.resolve('./tmp-rf-w063'));
  assert.throws(
    () => parseArgs(['--verify', '--generated-at', '2026-12-20T00:00:00.000Z']),
    /only valid with --write/,
  );
  assert.throws(() => parseArgs(['--unknown']), /unknown argument/);
});
