import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  RF_W057_ACTIVE_ZONE_IDS,
  RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W057_INTERIOR_AXIS_SIGNS,
  RF_W057_INTERIOR_CLIENT_UNITS_PER_WORLD_UNIT,
  RF_W057_INTERIOR_WORLD_SCALE,
  RF_W057_SCHEMA,
  RF_W057_WORK_ITEM,
  computeInteriorFootprintAudit,
  evaluateRfW057AllZoneBuildingGroundingQA,
  loadLiveRfW057Inputs,
  recomputeInteriorSceneTransform,
  validateRfW057Report,
} from '../src/rf-w057-all-zone-building-grounding-qa.js';
import {
  RF_W057_DEFAULT_OUTPUT_PATH,
  parseRfW057Args,
  runRfW057QaCli,
} from '../scripts/qa-rf-w057-all-zone-building-grounding.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'qa-rf-w057-all-zone-building-grounding.mjs',
);
const LIVE_GENERATED_AT = '2026-12-20T00:00:00.000Z';

let temporaryRoot;
let liveBundle;
let liveReport;

function temporaryPath(name) {
  return path.join(temporaryRoot, name);
}

before(async () => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-rf-w057-'));
  liveBundle = await loadLiveRfW057Inputs({
    generatedAt: LIVE_GENERATED_AT,
  });
  liveReport = evaluateRfW057AllZoneBuildingGroundingQA(liveBundle);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-rf-w057-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('RF-W057 interior transform recomputes scale, axis reflection, translation, bounds and overflow', () => {
  const bounds = {
    min: [-100, -20, -200],
    max: [300, 80, 400],
  };
  const server = {
    bounds: {
      minX: 1000,
      minY: 2000,
      maxX: 1400,
      maxY: 2400,
      width: 400,
      height: 400,
    },
    origin: { x: 0, y: 0, z: 50 },
  };
  const transform = recomputeInteriorSceneTransform({
    bounds,
    server,
    worldWidth: 500,
    worldHeight: 500,
  });

  assert.ok(transform);
  assert.equal(transform.scale, RF_W057_INTERIOR_WORLD_SCALE);
  assert.equal(
    transform.sourceToWorldRatio,
    RF_W057_INTERIOR_CLIENT_UNITS_PER_WORLD_UNIT,
  );
  assert.deepEqual(transform.axisSigns, [...RF_W057_INTERIOR_AXIS_SIGNS]);
  assert.equal(transform.reflectionAxis, 'z');
  assert.equal(transform.determinantSign, -1);
  assert.equal(transform.yawRadians, 0);
  assert.deepEqual(transform.translation, {
    x: 1000 * -1,
    y: -50,
    z: -2000,
  });
  assert.deepEqual(transform.mappedBounds, {
    min: [-1005, -51, -2020],
    max: [-985, -46, -1990],
    size: [20, 5, 30],
  });
  assert.deepEqual(transform.boundsOverflow, {
    minX: 1005,
    maxX: 0,
    minZ: 2020,
    maxZ: 0,
  });

  const contained = recomputeInteriorSceneTransform({
    bounds: { min: [20000, 0, -50000], max: [22000, 100, -48000] },
    server,
    worldWidth: 500,
    worldHeight: 500,
  });
  assert.ok(contained);
  assert.deepEqual(contained.boundsOverflow, {
    minX: 0,
    maxX: 0,
    minZ: 0,
    maxZ: 0,
  });

  assert.equal(
    recomputeInteriorSceneTransform({
      bounds,
      server: { ...server, origin: null },
      worldWidth: 500,
      worldHeight: 500,
    }),
    null,
  );
  assert.equal(
    recomputeInteriorSceneTransform({
      bounds: { min: [1, 2], max: [3, 4] },
      server,
      worldWidth: 500,
      worldHeight: 500,
    }),
    null,
  );
});

test('RF-W057 interior footprint audit detects overlap, overflow and invalid radius', () => {
  const audit = computeInteriorFootprintAudit({
    zoneId: 'unit',
    mappedBounds: {
      min: [0, 0, 0],
      max: [200, 200, 200],
    },
    validRecords: [
      {
        index: 0,
        type: 2,
        id: 10,
        fields: { clientWorldX: 1000, clientWorldY: 2000, boundExtent: 100 },
      },
      {
        index: 1,
        type: 3,
        id: 11,
        fields: { clientWorldX: 1050, clientWorldY: 2050, boundExtent: 100 },
      },
      {
        index: 2,
        type: 4,
        id: 12,
        fields: { clientWorldX: 5000, clientWorldY: 5000, boundExtent: 100 },
      },
      {
        index: 3,
        type: 3,
        id: 13,
        fields: { clientWorldX: 500, clientWorldY: 500, boundExtent: 'bad' },
      },
    ],
  });

  assert.equal(audit.valid, true);
  assert.equal(audit.footprints.length, 3);
  assert.equal(audit.footprints[0].renderedX, 50);
  assert.equal(audit.footprints[0].renderedZ, 100);
  assert.equal(audit.footprints[0].radius, 5);
  assert.equal(audit.overlaps.length, 1);
  assert.equal(audit.overlaps[0].pairId, 'unit:0:1');
  assert.equal(audit.overlaps[0].typePair, '2|3');
  assert.equal(audit.overlaps[0].deltaX, 2.5);
  assert.equal(audit.overlaps[0].deltaZ, 2.5);
  assert.equal(audit.overlaps[0].threshold, 9.5);
  assert.equal(audit.overflows.length, 1);
  assert.equal(audit.overflows[0].recordIndex, 2);
  assert.deepEqual(audit.overflows[0].outOfBoundsDistance, {
    minX: 0,
    maxX: 55,
    minZ: 0,
    maxZ: 55,
  });
  assert.equal(audit.invalidRadiusRecords.length, 1);
  assert.equal(audit.invalidRadiusRecords[0].recordIndex, 3);

  assert.deepEqual(
    computeInteriorFootprintAudit({ mappedBounds: null }),
    {
      valid: false,
      failureCode: 'mapped-bounds-invalid',
      footprints: [],
      overlaps: [],
      overflows: [],
    },
  );
  const unsupportedScale = computeInteriorFootprintAudit({
    mappedBounds: { min: [0, 0, 0], max: [10, 10, 10] },
    worldScale: 0.1,
  });
  assert.equal(unsupportedScale.valid, false);
  assert.equal(unsupportedScale.failureCode, 'world-scale-unsupported');
});

test('RF-W057 report validator accepts the live report and rejects tampering', () => {
  assert.deepEqual(validateRfW057Report(liveReport), {
    valid: true,
    failures: [],
  });
  assert.deepEqual(validateRfW057Report(null), {
    valid: false,
    failures: ['report-not-object'],
  });

  const missingZone = validateRfW057Report({
    ...liveReport,
    zones: liveReport.zones.slice(0, -1),
  });
  assert.equal(missingZone.valid, false);
  assert.ok(missingZone.failures.includes('zone-count-mismatch'));

  const invalidStatus = validateRfW057Report({
    ...liveReport,
    status: 'UNKNOWN',
  });
  assert.equal(invalidStatus.valid, false);
  assert.ok(invalidStatus.failures.includes('status-invalid'));

  const missingTerrainCompared = validateRfW057Report({
    ...liveReport,
    zones: liveReport.zones.map((zone) => (
      zone.zoneId === '120'
        ? { ...zone, terrain: { ...zone.terrain, compared: 0 } }
        : zone
    )),
  });
  assert.equal(missingTerrainCompared.valid, false);
  assert.ok(
    missingTerrainCompared.failures.includes('missing-terrain-compared:120'),
  );
});

test('RF-W057 CLI argument parser enforces defaults, overrides and conflicts', () => {
  const isolatedRepo = temporaryPath('repo');
  const isolatedCwd = temporaryPath('cwd');
  const defaults = parseRfW057Args([], {
    repoRoot: isolatedRepo,
    cwd: isolatedCwd,
  });
  assert.equal(defaults.write, true);
  assert.equal(defaults.json, false);
  assert.equal(defaults.help, false);
  assert.equal(
    defaults.outputPath,
    path.join(
      isolatedRepo,
      ...RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
  );
  assert.equal(
    defaults.inputPaths.e144CoverageMatrix,
    path.join(
      isolatedRepo,
      'gayax-web',
      'output',
      'reverse-e144-active-interior-grounding-baseline',
      'active-interior-coverage-matrix.json',
    ),
  );

  const parsed = parseRfW057Args([
    '--json',
    '--no-write',
    '--output',
    'reports/out.json',
    '--e144-coverage',
    'inputs/coverage.json',
    '--e144-grounding',
    'inputs/grounding.json',
    '--e162',
    'inputs/e162.json',
  ], {
    repoRoot: isolatedRepo,
    cwd: isolatedCwd,
  });
  assert.equal(parsed.write, false);
  assert.equal(parsed.json, true);
  assert.equal(parsed.outputPath, path.join(isolatedCwd, 'reports', 'out.json'));
  assert.equal(
    parsed.inputPaths.e144CoverageMatrix,
    path.join(isolatedCwd, 'inputs', 'coverage.json'),
  );
  assert.equal(
    parsed.inputPaths.e144GroundingMatrix,
    path.join(isolatedCwd, 'inputs', 'grounding.json'),
  );
  assert.equal(
    parsed.inputPaths.e162Matrix,
    path.join(isolatedCwd, 'inputs', 'e162.json'),
  );

  const explicitWrite = parseRfW057Args(['--write'], {
    repoRoot: isolatedRepo,
    cwd: isolatedCwd,
  });
  assert.equal(explicitWrite.write, true);
  assert.equal(
    parseRfW057Args(['--help'], {
      repoRoot: isolatedRepo,
      cwd: isolatedCwd,
    }).help,
    true,
  );

  assert.throws(
    () => parseRfW057Args(['--write', '--no-write']),
    /cannot be combined/,
  );
  assert.throws(
    () => parseRfW057Args(['--json', '--json']),
    /duplicate argument/,
  );
  assert.throws(
    () => parseRfW057Args(['--unknown']),
    /unknown argument/,
  );
  assert.throws(
    () => parseRfW057Args(['--output']),
    /requires a non-empty value/,
  );
  assert.throws(
    () => parseRfW057Args(['--help', '--json']),
    /cannot be combined/,
  );
});

test('RF-W057 CLI help avoids input loading and exit codes follow report status', async () => {
  assert.equal(
    RF_W057_DEFAULT_OUTPUT_PATH,
    path.join(
      repoRoot,
      ...RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
  );

  const help = await runRfW057QaCli(['--help'], {
    loadInputs: () => {
      throw new Error('help must not load inputs');
    },
  });
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /Usage: node gayax-web\/scripts\/qa-rf-w057/);
  assert.equal(help.report, null);
  assert.equal(help.written, false);

  const passReport = {
    status: 'PASS',
    failureCodes: [],
  };
  let capturedLoadOptions = null;
  const noWriteOutput = temporaryPath('should-not-exist.json');
  const pass = await runRfW057QaCli([
    '--json',
    '--no-write',
    '--output',
    noWriteOutput,
  ], {
    parseArgs: (argv) => parseRfW057Args(argv, {
      repoRoot,
      cwd: repoRoot,
    }),
    loadInputs: async (options) => {
      capturedLoadOptions = options;
      return { stub: true };
    },
    evaluate: () => passReport,
    validate: (report) => ({
      valid: report.status === 'PASS',
      failures: [],
    }),
    now: () => LIVE_GENERATED_AT,
  });
  assert.equal(pass.exitCode, 0);
  assert.equal(pass.written, false);
  assert.deepEqual(JSON.parse(pass.stdout), passReport);
  assert.equal(fs.existsSync(noWriteOutput), false);
  assert.equal(capturedLoadOptions.generatedAt, LIVE_GENERATED_AT);
  assert.equal(capturedLoadOptions.repoRoot, repoRoot);
  assert.equal(capturedLoadOptions.webRoot, path.join(repoRoot, 'gayax-web'));

  const outputPath = temporaryPath('live-report.json');
  fs.writeFileSync(outputPath, '{"old":"report"}\n', 'utf8');
  const written = await runRfW057QaCli([
    '--write',
    '--output',
    outputPath,
  ], {
    parseArgs: (argv) => parseRfW057Args(argv, {
      repoRoot,
      cwd: repoRoot,
    }),
    loadInputs: async () => ({}),
    evaluate: () => liveReport,
    validate: validateRfW057Report,
  });
  assert.equal(written.exitCode, 1);
  assert.equal(written.written, true);
  assert.equal(written.outputPath, outputPath);
  assert.equal(written.sha256.length, 64);
  assert.match(written.stdout, /status=FAIL/);
  assert.match(written.stdout, /written=true/);
  const readback = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  assert.equal(readback.status, 'FAIL');
  assert.deepEqual(readback.summary, liveReport.summary);
  assert.deepEqual(validateRfW057Report(readback), {
    valid: true,
    failures: [],
  });
});

test('RF-W057 CLI preserves an existing report when validation or input loading fails', async () => {
  const sentinelPath = temporaryPath('preserve-validation.json');
  const sentinel = '{"sentinel":"unchanged"}\n';
  fs.writeFileSync(sentinelPath, sentinel, 'utf8');

  await assert.rejects(
    () => runRfW057QaCli(['--write', '--output', sentinelPath], {
      parseArgs: (argv) => parseRfW057Args(argv, {
        repoRoot,
        cwd: repoRoot,
      }),
      loadInputs: async () => ({}),
      evaluate: () => ({ invalid: true }),
      validate: () => ({ valid: false, failures: ['tampered-report'] }),
    }),
    /report invariant failure: tampered-report/,
  );
  assert.equal(fs.readFileSync(sentinelPath, 'utf8'), sentinel);

  const childSentinelPath = temporaryPath('preserve-input.json');
  fs.writeFileSync(childSentinelPath, sentinel, 'utf8');
  const missingOne = temporaryPath('missing-e144-coverage.json');
  const missingTwo = temporaryPath('missing-e144-grounding.json');
  const missingThree = temporaryPath('missing-e162.json');
  const child = spawnSync(
    process.execPath,
    [
      scriptPath,
      '--write',
      '--output',
      childSentinelPath,
      '--e144-coverage',
      missingOne,
      '--e144-grounding',
      missingTwo,
      '--e162',
      missingThree,
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
    },
  );
  assert.equal(child.status, 2);
  assert.equal(child.stdout, '');
  assert.match(child.stderr, /RF_W057_INPUT_ERROR/);
  assert.equal(fs.readFileSync(childSentinelPath, 'utf8'), sentinel);
});

test('RF-W057 loader fails closed for missing or malformed matrices', async () => {
  const missing = temporaryPath('missing-matrix.json');
  for (const [pathKey, label] of [
    ['e144CoverageMatrix', 'E144 coverage matrix'],
    ['e144GroundingMatrix', 'E144 grounding matrix'],
    ['e162Matrix', 'E162 matrix'],
  ]) {
    await assert.rejects(
      () => loadLiveRfW057Inputs({
        paths: { [pathKey]: missing },
      }),
      (error) => (
        error?.code === 'RF_W057_INPUT_ERROR'
        && error.message.includes(label)
        && error.message.includes('not found')
      ),
    );
  }

  const malformed = temporaryPath('malformed-matrix.json');
  fs.writeFileSync(malformed, '{"unterminated":', 'utf8');
  await assert.rejects(
    () => loadLiveRfW057Inputs({
      paths: { e162Matrix: malformed },
    }),
    (error) => (
      error?.code === 'RF_W057_INPUT_ERROR'
      && error.message.includes('E162 matrix')
      && error.message.includes('not valid JSON')
    ),
  );
});

test('RF-W057 evaluator fails closed on missing assets, TOB, ownership and matrices', () => {
  const canonicalModels = Object.fromEntries(
    Object.entries(liveBundle.interiorInputs.canonicalModels)
      .filter(([zoneId]) => zoneId !== '120'),
  );
  const tobs = Object.fromEntries(
    Object.entries(liveBundle.interiorInputs.tobs)
      .filter(([zoneId]) => zoneId !== '120'),
  );
  const assetReport = evaluateRfW057AllZoneBuildingGroundingQA({
    ...liveBundle,
    interiorInputs: {
      ...liveBundle.interiorInputs,
      canonicalModels,
      tobs,
    },
  });
  assert.equal(assetReport.checks.interiorAssetIntegrity.status, 'FAIL');
  assert.ok(
    assetReport.checks.interiorAssetIntegrity.failureCodes
      .includes('canonical-model-missing'),
  );
  assert.ok(
    assetReport.checks.interiorAssetIntegrity.failureCodes
      .includes('canonical-tob-missing'),
  );
  assert.equal(validateRfW057Report(assetReport).valid, true);

  const instances = liveBundle.outdoorReport.instances.slice();
  instances[0] = {
    ...instances[0],
    instanceId: `999:${instances[0].instanceId.split(':').slice(1).join(':')}`,
  };
  const ownershipReport = evaluateRfW057AllZoneBuildingGroundingQA({
    ...liveBundle,
    outdoorReport: {
      ...liveBundle.outdoorReport,
      instances,
    },
  });
  assert.equal(ownershipReport.checks.outdoorBuildingGrounding.status, 'FAIL');
  assert.ok(
    ownershipReport.checks.outdoorBuildingGrounding.failureCodes
      .includes('outdoor-instance-ownership-mismatch'),
  );
  assert.equal(ownershipReport.checks.e162Reconciliation.status, 'FAIL');
  assert.equal(validateRfW057Report(ownershipReport).valid, true);

  const matrixReport = evaluateRfW057AllZoneBuildingGroundingQA({
    ...liveBundle,
    e162Matrix: null,
    e144CoverageMatrix: null,
    e144GroundingMatrix: null,
  });
  assert.equal(matrixReport.checks.inputIntegrity.status, 'FAIL');
  assert.equal(matrixReport.checks.e162Reconciliation.status, 'FAIL');
  assert.equal(matrixReport.checks.e144Reconciliation.status, 'FAIL');
  assert.equal(validateRfW057Report(matrixReport).valid, true);
});

test('RF-W057 live audit covers all 17 active zones with exact frozen statistics', () => {
  assert.equal(liveReport.schema, RF_W057_SCHEMA);
  assert.equal(liveReport.workItem, RF_W057_WORK_ITEM);
  assert.equal(liveReport.generatedAt, LIVE_GENERATED_AT);
  assert.equal(liveReport.status, 'FAIL');
  assert.equal(liveReport.evidenceGrade, 'C');
  assert.deepEqual(liveReport.failureCodes, [
    'footprint-overflow-candidates',
    'grounding-candidates',
    'overlap-candidates',
    'server-terrain-missing',
    'unresolved-instances',
  ]);
  assert.deepEqual(validateRfW057Report(liveReport), {
    valid: true,
    failures: [],
  });

  assert.deepEqual(
    liveReport.scope.activeZoneIds,
    [...RF_W057_ACTIVE_ZONE_IDS],
  );
  assert.equal(liveReport.scope.activeZoneIds.length, 17);
  assert.equal(liveReport.scope.outdoorZoneIds.length, 6);
  assert.equal(liveReport.scope.interiorZoneIds.length, 11);
  assert.equal(liveReport.scope.canonicalSceneIds.length, 9);
  assert.deepEqual(liveReport.scope.aliasMap, {
    122: '222',
    322: '222',
  });
  assert.equal(liveReport.authorization.readOnly, true);
  assert.equal(liveReport.authorization.productMutationAllowed, false);
  assert.equal(liveReport.authorization.gitWritePerformed, false);
  assert.equal(liveReport.evidenceBoundary.staticOnly, true);
  assert.equal(liveReport.evidenceBoundary.runtimeClaim, false);
  assert.equal(liveReport.evidenceBoundary.originalParityClaimed, false);
  assert.equal(liveReport.evidenceBoundary.productChangesApplied, false);

  assert.deepEqual(
    Object.fromEntries(liveReport.zones.map((zone) => [
      zone.zoneId,
      zone.status,
    ])),
    {
      120: 'FAIL',
      121: 'FAIL',
      122: 'PASS',
      131: 'PASS',
      199: 'FAIL',
      220: 'FAIL',
      221: 'FAIL',
      222: 'PASS',
      299: 'FAIL',
      320: 'FAIL',
      321: 'FAIL',
      322: 'PASS',
      399: 'FAIL',
      410: 'FAIL',
      499: 'FAIL',
      520: 'FAIL',
      599: 'FAIL',
    },
  );
  assert.deepEqual(
    Object.fromEntries(Object.entries(liveReport.checks).map(([
      checkId,
      check,
    ]) => [checkId, check.status])),
    {
      inputIntegrity: 'PASS',
      zoneCoverage: 'PASS',
      outdoorBuildingGrounding: 'PASS',
      outdoorCoverage: 'PASS',
      interiorAssetIntegrity: 'PASS',
      interiorTransformIntegrity: 'PASS',
      e162Reconciliation: 'PASS',
      e144Reconciliation: 'PASS',
      terrainAvailability: 'FAIL',
      unresolvedInstances: 'FAIL',
      groundingDefects: 'FAIL',
      overlapDefects: 'FAIL',
    },
  );

  const summary = liveReport.summary;
  assert.equal(summary.activeZonesExpected, 17);
  assert.equal(summary.zonesEvaluated, 17);
  assert.equal(summary.zonesPassed, 4);
  assert.equal(summary.zonesFailed, 13);
  assert.equal(summary.outdoorZoneCount, 6);
  assert.equal(summary.interiorZoneCount, 11);
  assert.equal(summary.canonicalModelCount, 9);
  assert.equal(summary.interiorModelCount, 9);
  assert.equal(summary.outdoorModelCount, 145);
  assert.equal(summary.interiorTobObjectCount, 167);
  assert.equal(summary.outdoorEnvironmentInstanceCount, 1098);
  assert.equal(summary.outdoorEnvironmentCheckedCount, 1098);
  assert.equal(summary.outdoorUnresolvedInstanceCount, 0);
  assert.deepEqual(summary.outdoorEnvironmentClassCounts, {
    bridge: 52,
    building: 744,
    'environment-group': 302,
  });
  assert.equal(summary.outdoorGroundingCandidateCount, 883);
  assert.equal(summary.outdoorOverlapCandidateCount, 609);
  assert.deepEqual(summary.outdoorTriggerCounts, {
    supportFloating: 36,
    terrainPenetration: 831,
    unevenSupport: 47,
    bridgeCandidate: 52,
  });
  assert.equal(summary.interiorKnownLayoutRecordCount, 904);
  assert.equal(summary.interiorValidLayoutRecordCount, 899);
  assert.equal(summary.interiorInvalidCoordinateRecordCount, 5);
  assert.equal(summary.interiorUnknownTypeRecordCount, 279);
  assert.equal(summary.interiorType4RecordCount, 64);
  assert.equal(summary.interiorTerrainComparedRecordCount, 356);
  assert.equal(summary.interiorTerrainSampleUnavailableCount, 0);
  assert.equal(summary.interiorSupportFloatingCandidateCount, 254);
  assert.equal(summary.interiorTerrainPenetrationCandidateCount, 17);
  assert.equal(summary.interiorUnevenSupportCandidateCount, null);
  assert.equal(summary.interiorGroundingCandidateCount, 271);
  assert.equal(summary.interiorFootprintOverlapPairCount, 2760);
  assert.equal(summary.interiorFootprintOverflowCount, 10);
  assert.equal(summary.interiorInvalidRadiusRecordCount, 0);
  assert.deepEqual(summary.interiorFootprintOverlapByZone, {
    120: 2153,
    121: 121,
    131: 0,
    220: 228,
    221: 58,
    222: 0,
    320: 29,
    321: 160,
    520: 11,
  });
  assert.deepEqual(summary.interiorFootprintOverflowByZone, {
    120: 3,
    121: 4,
    131: 0,
    220: 0,
    221: 0,
    222: 0,
    320: 0,
    321: 3,
    520: 0,
  });
  assert.deepEqual(summary.interiorFootprintOverlapByPairClass, {
    '2|2': 56,
    '2|3': 677,
    '2|4': 33,
    '3|3': 1811,
    '3|4': 172,
    '4|4': 11,
  });
  assert.deepEqual(summary.terrainPresentZoneIds, [
    '121',
    '122',
    '131',
    '199',
    '221',
    '222',
    '299',
    '321',
    '322',
    '399',
    '410',
    '499',
    '599',
  ]);
  assert.deepEqual(summary.terrainMissingZoneIds, [
    '120',
    '220',
    '320',
    '520',
  ]);
  assert.equal(summary.terrainBlockedZoneCount, 4);
  assert.equal(summary.groundingCandidateCount, 1154);
  assert.equal(summary.supportFloatingCandidateCount, 290);
  assert.equal(summary.terrainPenetrationCandidateCount, 848);
  assert.equal(summary.unevenSupportCandidateCount, 47);
  assert.equal(summary.bridgeCandidateCount, 52);
  assert.equal(summary.overlapCandidateCount, 3369);
  assert.equal(summary.footprintOverflowCandidateCount, 10);
  assert.equal(summary.unresolvedInstanceCount, 5);
  assert.equal(summary.e162ReconciliationStatus, 'PASS');
  assert.equal(summary.e144ReconciliationStatus, 'PASS');
  assert.equal(summary.e144MismatchCount, 0);

  assert.equal(liveReport.zones.length, 17);
  assert.equal(liveReport.models.length, 154);
  assert.equal(liveReport.tobObjects.length, 167);
  assert.equal(liveReport.groundingCandidates.length, 1154);
  assert.equal(liveReport.floatingCandidates.length, 290);
  assert.equal(liveReport.penetrationCandidates.length, 848);
  assert.equal(liveReport.unevenSupportCandidates.length, 47);
  assert.equal(liveReport.overlapCandidates.length, 3369);
  assert.equal(liveReport.overflowCandidates.length, 10);
  assert.equal(liveReport.unresolved.length, 5);

  const zones = new Map(
    liveReport.zones.map((zone) => [zone.zoneId, zone]),
  );
  for (const zoneId of ['120', '220', '320', '520']) {
    const terrain = zones.get(zoneId).terrain;
    assert.equal(terrain.available, false);
    assert.equal(terrain.missing, true);
    assert.equal(terrain.blocker, 'server-terrain-missing');
    assert.equal(terrain.compared, null);
    assert.equal(terrain.supportBand.available, false);
  }
  assert.equal(zones.get('121').terrain.compared, 136);
  assert.equal(zones.get('221').terrain.compared, 69);
  assert.equal(zones.get('321').terrain.compared, 151);
  for (const zoneId of ['122', '131', '222', '322']) {
    assert.equal(zones.get(zoneId).terrain.status, 'no-known-layout-samples');
    assert.equal(zones.get(zoneId).terrain.compared, 0);
  }

  for (const zone of liveReport.zones.filter(
    (entry) => entry.category === 'outdoor',
  )) {
    assert.equal(zone.checkedCount, zone.instanceCount);
    assert.equal(zone.unresolvedCount, 0);
    assert.equal(zone.terrain.available, true);
    assert.equal(zone.terrain.missing, false);
  }

  assert.deepEqual(
    liveReport.unresolved.map((entry) => ({
      zoneId: entry.zoneId,
      kind: entry.kind,
      recordIndex: entry.recordIndex,
      type: entry.type,
      id: entry.id,
    })),
    [
      { zoneId: '120', kind: 'invalid-tob-coordinate', recordIndex: 0, type: 2, id: 26 },
      { zoneId: '121', kind: 'invalid-tob-coordinate', recordIndex: 0, type: 3, id: 248 },
      { zoneId: '221', kind: 'invalid-tob-coordinate', recordIndex: 0, type: 3, id: 204 },
      { zoneId: '320', kind: 'invalid-tob-coordinate', recordIndex: 0, type: 3, id: 251 },
      { zoneId: '321', kind: 'invalid-tob-coordinate', recordIndex: 0, type: 4, id: 69 },
    ],
  );
});
