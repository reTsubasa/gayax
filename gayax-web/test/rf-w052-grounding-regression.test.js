import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  RF_W052_ACTIVE_ZONE_IDS,
  RF_W052_INTERIOR_ZONE_IDS,
  RF_W052_OUTDOOR_ZONE_IDS,
  RF_W052_TERRAIN_PRESENT_ZONE_IDS,
  RF_W052_SCHEMA,
  boundsContainsPoint,
  evaluateActiveZoneCoverage,
  evaluateCameraBridgeAabb,
  evaluateGroundingRegressionQA,
  evaluateInteriorGrounding,
  formatRfW052Report,
  measureVerticalBoundsGap,
  normalizeWorldBounds,
} from '../src/rf-w052-grounding-regression-qa.js';
import {
  RF_W052_DEFAULT_PATHS,
  parseRfW052Args,
  runRfW052QaCli,
} from '../scripts/qa-rf-w052-grounding-regression.mjs';

function makeInteriorFixture() {
  const groundByZone = new Map([
    ['120', 0],
    ['121', -45],
    ['122', -422.15],
    ['131', -146.9],
    ['220', 0],
    ['221', -103.88],
    ['222', -422.15],
    ['320', 0],
    ['321', 240.05],
    ['322', -422.15],
    ['520', 0],
  ]);
  const boundsByZone = new Map([
    ['120', [-250.362036, 801.318555]],
    ['121', [-204.716125, 74.017993]],
    ['122', [-28.665918, 374.955005]],
    ['131', [-76.822681, 127.334125]],
    ['220', [-185.326514, 555.85]],
    ['221', [-338.397412, 135.181558]],
    ['222', [-28.665918, 374.955005]],
    ['320', [-327.55708, 453.334668]],
    ['321', [-775.86227, 37.139]],
    ['322', [-28.665918, 374.955005]],
    ['520', [-119.626953, 388.11261]],
  ]);
  return {
    e144Matrix: {
      zones: RF_W052_INTERIOR_ZONE_IDS.map((zoneId) => ({
        zoneId,
        name: `Zone ${zoneId}`,
        counts: {
          logicalZoneId: zoneId === '122' || zoneId === '322' ? '222' : zoneId,
          isAlias: zoneId === '122' || zoneId === '322',
          transform: {
            mappedBounds: {
              min: [-10, boundsByZone.get(zoneId)[0], -10],
              max: [10, boundsByZone.get(zoneId)[1], 10],
            },
          },
          terrain: {
            serverTerrainPresent:
              RF_W052_TERRAIN_PRESENT_ZONE_IDS.includes(zoneId),
          },
        },
      })),
    },
    w028Report: {
      zones: RF_W052_INTERIOR_ZONE_IDS.map((zoneId) => ({
        zoneId,
        zoneName: `Zone ${zoneId}`,
        movement: { z: groundByZone.get(zoneId) },
      })),
    },
  };
}

function makeCameraFixture({ eyeInside = true } = {}) {
  return {
    w029Report: {
      probes: [{
        id: 'zone299-bridge-titanbridge02',
        observer: { worldId: '299' },
        target: { instanceId: '299:z201:48' },
        observed: {
          camera: {
            eye: eyeInside ? [19099, 421.6, 7590] : [18400, 500, 7000],
            target: [19046, 402.4, 7590],
          },
        },
      }],
    },
    sceneGroundingReport: {
      zones: {
        299: {
          environment: {
            bridgeCandidates: [{
              instanceId: '299:z201:47',
              assetId: 'building-es-titanbridge01',
              worldBounds: {
                min: [18943.579, 257.0754, 7469.3642],
                max: [19347.2826, 438.5485, 7861.9143],
              },
            }, {
              instanceId: '299:z201:48',
              assetId: 'building-es-titanbridge02',
              worldBounds: {
                min: [18533.5347, 74.744, 7567.3009],
                max: [18982.8152, 421.8662, 8239.3574],
              },
            }],
          },
        },
      },
    },
  };
}

function makePassingInteriorFixture() {
  const fixture = makeInteriorFixture();
  for (const zone of fixture.e144Matrix.zones) {
    zone.counts.transform.mappedBounds.min[1] = Math.min(
      -500,
      zone.counts.transform.mappedBounds.min[1],
    );
    zone.counts.transform.mappedBounds.max[1] = Math.max(
      500,
      zone.counts.transform.mappedBounds.max[1],
    );
  }
  return fixture;
}

function makeCoverageFixture() {
  const interiorFixture = makeInteriorFixture();
  const activeZones = RF_W052_ACTIVE_ZONE_IDS.map((zoneId) => ({
    zoneId,
    zoneName: `Zone ${zoneId}`,
    category: RF_W052_OUTDOOR_ZONE_IDS.includes(zoneId)
      ? 'outdoor'
      : 'interior',
    canonicalSceneId:
      zoneId === '122' || zoneId === '322' ? '222' : zoneId,
    isAlias: zoneId === '122' || zoneId === '322',
    terrain: {
      serverTerrainPresent:
        RF_W052_TERRAIN_PRESENT_ZONE_IDS.includes(zoneId),
      authoritativeZero: zoneId === '410',
      blocker: RF_W052_TERRAIN_PRESENT_ZONE_IDS.includes(zoneId)
        ? null
        : 'server-terrain-missing',
    },
  }));
  const mappingRows = RF_W052_OUTDOOR_ZONE_IDS.map((zoneId) => ({ zoneId }));
  const candidateRows = [{
    zoneId: '199',
    instanceId: '199:z101:20',
    assetClass: 'building',
    placementPolicy: 'source-elevation-authoritative',
    geometry: { placementBaseY: 12, originTerrainZ: 0 },
  }, {
    zoneId: '299',
    instanceId: '299:z201:47',
    assetClass: 'bridge',
    placementPolicy: 'terrain-anchored-origin',
    geometry: { placementBaseY: 100, originTerrainZ: 101 },
  }];
  return {
    ...interiorFixture,
    w049Contract: {
      summary: { activeZones: 17 },
      activeZones,
    },
    e162Matrix: {
      mappingRows,
      candidateRows,
      summary: {
        mappingSummary: { rows: mappingRows.length },
        candidateSummary: { count: candidateRows.length },
      },
    },
  };
}

test('RF-W052 vertical gap distinguishes floating, burial and intersection', () => {
  const bounds = { min: [0, 10, 0], max: [10, 20, 10] };
  assert.deepEqual(normalizeWorldBounds(bounds), {
    min: [0, 10, 0],
    max: [10, 20, 10],
    size: [10, 10, 10],
  });
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: -2,
  }).gap, 12);
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: -2,
  }).side, 'floating-above-ground');
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: 25,
  }).gap, 5);
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: 25,
  }).side, 'buried-below-ground');
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: 15,
  }).status, 'PASS');
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: 9.9,
    tolerance: 0.25,
  }).status, 'PASS');
  assert.equal(measureVerticalBoundsGap({
    sceneBounds: bounds,
    groundY: 9.5,
    tolerance: 0.25,
  }).status, 'FAIL');
});

test('RF-W052 bounds containment is inclusive at AABB faces', () => {
  const bounds = { min: [1, 2, 3], max: [4, 5, 6] };
  assert.equal(boundsContainsPoint(bounds, [1, 2, 3]), true);
  assert.equal(boundsContainsPoint(bounds, [4, 5, 6]), true);
  assert.equal(boundsContainsPoint(bounds, [2, 3, 4]), true);
  assert.equal(boundsContainsPoint(bounds, [0.9, 3, 4]), false);
});

test('RF-W052 interior evaluator detects the five whole-scene vertical gaps', () => {
  const result = evaluateInteriorGrounding(makeInteriorFixture());
  assert.equal(result.status, 'FAIL');
  assert.equal(result.checkedCount, 11);
  assert.equal(result.passedCount, 6);
  assert.equal(result.failedCount, 5);
  assert.deepEqual(result.failedZoneIds, ['122', '131', '222', '321', '322']);
  const byZone = new Map(result.results.map((row) => [row.zoneId, row]));
  assert.equal(byZone.get('122').gap, 393.4841);
  assert.equal(byZone.get('131').gap, 70.0773);
  assert.equal(byZone.get('321').gap, 202.911);
  assert.equal(byZone.get('321').side, 'buried-below-ground');
});

test('RF-W052 camera evaluator fails when the eye is inside the adjacent bridge AABB', () => {
  const failing = evaluateCameraBridgeAabb(makeCameraFixture());
  assert.equal(failing.status, 'FAIL');
  assert.equal(failing.checkedCount, 2);
  assert.equal(failing.collisionCount, 1);
  assert.equal(failing.collisions[0].instanceId, '299:z201:47');
  assert.equal(failing.collisions[0].assetId, 'building-es-titanbridge01');
  assert.equal(failing.targetBridgeContainsEye, false);
  const passing = evaluateCameraBridgeAabb(
    makeCameraFixture({ eyeInside: false }),
  );
  assert.equal(passing.status, 'PASS');
  assert.equal(passing.collisionCount, 0);
});

test('RF-W052 active-zone coverage checks roster, terrain and E162 reconciliation summary', () => {
  const result = evaluateActiveZoneCoverage(makeCoverageFixture());
  assert.equal(result.status, 'PASS');
  assert.deepEqual(result.failures, []);
  assert.equal(result.summary.activeZones, 17);
  assert.equal(result.summary.outdoorZones, 6);
  assert.equal(result.summary.interiorZones, 11);
  assert.equal(result.summary.terrainPresentZones, 13);
  assert.equal(result.summary.terrainMissingZones, 4);
  assert.equal(result.summary.authoritativeZeroZones, 1);
  assert.equal(result.summary.e162MappingZones, 6);
  assert.equal(result.summary.sourceElevationAuthoritativeRows, 1);
  assert.equal(result.summary.sourceElevationTerrainDelta.maxAbsoluteDelta, 12);
  assert.equal(result.summary.terrainAnchoredTerrainDelta.maxAbsoluteDelta, 1);
});

test('RF-W052 aggregate can pass synthetic evidence and render both text and JSON output', () => {
  const fixture = {
    ...makeCoverageFixture(),
    ...makePassingInteriorFixture(),
  };
  const camera = makeCameraFixture({ eyeInside: false });
  const report = evaluateGroundingRegressionQA({
    ...fixture,
    ...camera,
  });
  assert.equal(report.schema, RF_W052_SCHEMA);
  assert.equal(report.status, 'PASS');
  assert.deepEqual(report.summary, {
    checks: 3,
    passed: 3,
    failed: 0,
    failedChecks: [],
  });
  const text = formatRfW052Report(report);
  assert.match(text, /Overall: PASS \(3\/3 checks passed\)/);
  assert.match(text, /E162 mapping=6 zones \/ 6 rows; candidates=2/);
});

test('RF-W052 CLI argument parser supports overrides and rejects invalid inputs', () => {
  const parsed = parseRfW052Args([
    '--w028', 'a.json',
    '--probe', 'probe-x',
    '--tolerance', '0.5',
    '--json',
  ]);
  assert.equal(parsed.paths.w028Report.endsWith('a.json'), true);
  assert.equal(parsed.probeId, 'probe-x');
  assert.equal(parsed.tolerance, 0.5);
  assert.equal(parsed.json, true);
  assert.throws(() => parseRfW052Args(['--tolerance', '-1']), /non-negative/);
  assert.throws(() => parseRfW052Args(['--w028']), /requires a value/);
  assert.throws(() => parseRfW052Args(['--unknown']), /Unknown argument/);
  const help = runRfW052QaCli(['--help']);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /RF-W052/);
});

const reportsPresent = Object.values(RF_W052_DEFAULT_PATHS)
  .every((filePath) => fs.existsSync(filePath));

test(
  'RF-W052 current reports expose the known five interior gaps and 299 camera AABB collision',
  { skip: !reportsPresent },
  () => {
    const result = runRfW052QaCli([]);
    assert.equal(result.exitCode, 1);
    assert.equal(result.report.status, 'FAIL');
    assert.equal(result.report.checks.interiorGrounding.checkedCount, 11);
    assert.deepEqual(
      result.report.checks.interiorGrounding.failedZoneIds,
      ['122', '131', '222', '321', '322'],
    );
    assert.equal(result.report.checks.cameraBridgeAabb.status, 'FAIL');
    assert.equal(
      result.report.checks.cameraBridgeAabb.collisions[0].instanceId,
      '299:z201:47',
    );
    assert.equal(result.report.checks.activeZoneCoverage.status, 'PASS');
    assert.equal(result.report.checks.activeZoneCoverage.summary.activeZones, 17);
    assert.equal(
      result.report.checks.activeZoneCoverage.summary.e162MappingRows,
      12873,
    );
    assert.equal(
      result.report.checks.activeZoneCoverage.summary.e162CandidateRows,
      4558,
    );
    assert.equal(
      result.report.checks.activeZoneCoverage.summary
        .sourceElevationTerrainDelta.above10,
      433,
    );
    assert.equal(
      result.report.checks.activeZoneCoverage.summary
        .sourceElevationTerrainDelta.above30,
      206,
    );
  },
);
