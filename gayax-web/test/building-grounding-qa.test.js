import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
  BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  BUILDING_GROUNDING_EVIDENCE_BOUNDARY,
  BUILDING_GROUNDING_FAILURE_FALLBACK,
  BUILDING_GROUNDING_QA_SCHEMA,
  BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  buildBuildingGroundingReport,
  normalizeBuildingGroundingOptions,
  validateBuildingGroundingReport,
} from '../src/building-grounding-qa.js';
import {
  BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH,
  formatBuildingGroundingSummary,
  parseBuildingGroundingArgs,
  runBuildingGroundingQaCli,
} from '../scripts/qa-building-grounding.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const temporaryRoots = [];
let liveReport;

before(() => {
  liveReport = buildBuildingGroundingReport();
});

after(() => {
  for (const root of temporaryRoots) {
    const resolvedRoot = path.resolve(root);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith(
        'gayax-building-grounding-',
      )
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory() {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-building-grounding-'),
  );
  temporaryRoots.push(root);
  return root;
}

function makeRecord(zoneId, suffix, overrides = {}) {
  return {
    instanceId: `${zoneId}:${suffix}`,
    assetId: 'building-fixture',
    kind: 'building',
    sourceZoneId: Number(zoneId),
    sourceFile: 'synthetic.tob',
    x: 0,
    y: 0,
    elevationWorld: 0,
    yawRadians: 0,
    scale: 1,
    flags: 0,
    ...overrides,
  };
}

function makeAudit(records, overrides = {}) {
  return {
    checked: records.length,
    unresolvedCount: 0,
    candidateCount: records.length,
    layerCounts: { environment: records.length },
    analysisModeCounts: {
      'mesh-vertices': records.length,
      'bounds-corners': 0,
    },
    terrain: {
      available: true,
      registered: true,
      source: 'synthetic-terrain',
      evidenceLevel: 'A',
    },
    supportFloatingCandidateCount: 0,
    terrainPenetrationCandidateCount: 0,
    unevenSupportCandidateCount: 0,
    bridgeCandidateCount: 0,
    boundsOverlapCandidateCount: 0,
    groundingMismatchCandidateCount: 0,
    floatingCandidates: [],
    terrainPenetrationCandidates: [],
    unevenSupportCandidates: [],
    bridgeCandidates: [],
    boundsOverlapCandidates: [],
    ...overrides,
  };
}

function makeZoneAudits() {
  return Object.fromEntries(
    BUILDING_GROUNDING_REQUIRED_ZONE_IDS.map((zoneId) => {
      const records = [makeRecord(zoneId, 'grounded')];
      return [
        zoneId,
        {
          zoneId,
          label: `Zone ${zoneId}`,
          layout: { label: `Zone ${zoneId}`, records },
          audit: makeAudit(records),
        },
      ];
    }),
  );
}

function penetratingEntry(overrides = {}) {
  return {
    instanceId: '199:penetrating',
    assetId: 'building-fixture',
    assetClass: 'building',
    layer: 'environment',
    kind: 'building',
    sourceZoneId: 199,
    sourceFile: 'synthetic.tob',
    x: 100,
    y: 100,
    elevationWorld: 30,
    originTerrainZ: 0,
    placementBaseY: 30,
    effectiveScale: 1,
    yawRadians: 0,
    scale: 1,
    analysisMode: 'mesh-vertices',
    meshVertexCount: 120,
    meshTerrainSampleCount: 120,
    meshOutOfBoundsVertexCount: 0,
    supportBandFraction: 0.05,
    supportBandMinY: 21.5,
    supportBandMaxY: 23,
    supportVertexCount: 8,
    supportGapMin: -8.5,
    supportGapMax: -2.25,
    supportGapRange: 6.25,
    supportFloatingCandidate: false,
    terrainPenetrationCandidate: true,
    unevenSupportCandidate: true,
    bridgeCandidate: false,
    worldBounds: {
      min: [90, 21.5, 90],
      max: [110, 40, 110],
      size: [20, 18.5, 20],
    },
    evidenceGrade: 'C',
    ...overrides,
  };
}

function overlapRow() {
  const side = (instanceId) => ({
    instanceId,
    assetId: 'building-fixture',
    assetClass: 'building',
    layer: 'environment',
    x: 200,
    y: 200,
    worldBounds: {
      min: [190, 0, 190],
      max: [210, 10, 210],
      size: [20, 10, 20],
    },
  });
  return {
    pairId: '199:overlap-a|199:overlap-b',
    left: side('199:overlap-a'),
    right: side('199:overlap-b'),
    overlap: {
      x: 4,
      y: 2,
      z: 6,
      maxAxis: 'z',
      maxExtent: 6,
      volume: 48,
    },
    evidenceGrade: 'C',
  };
}

function failingZoneAudits() {
  const zones = makeZoneAudits();
  const records = [
    makeRecord('199', 'grounded'),
    makeRecord('199', 'penetrating', { x: 100, y: 100 }),
    makeRecord('199', 'overlap-a', { x: 200, y: 200 }),
    makeRecord('199', 'overlap-b', { x: 205, y: 205 }),
  ];
  zones['199'].layout.records = records;
  zones['199'].audit = makeAudit(records, {
    terrainPenetrationCandidateCount: 1,
    unevenSupportCandidateCount: 1,
    groundingMismatchCandidateCount: 1,
    terrainPenetrationCandidates: [
      penetratingEntry({
        terrainPenetrationCandidate: true,
        unevenSupportCandidate: false,
      }),
    ],
    unevenSupportCandidates: [
      penetratingEntry({
        terrainPenetrationCandidate: false,
        unevenSupportCandidate: true,
      }),
    ],
    boundsOverlapCandidateCount: 1,
    boundsOverlapCandidates: [overlapRow()],
  });
  return zones;
}

test('building grounding report defaults and grounded fixture pass', () => {
  const report = buildBuildingGroundingReport({
    zoneAuditsByZone: makeZoneAudits(),
  });
  assert.equal(report.schema, BUILDING_GROUNDING_QA_SCHEMA);
  assert.equal(report.status, 'PASS');
  assert.deepEqual(report.failureCodes, []);
  assert.deepEqual(report.scope.requiredZoneIds, [
    ...BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  ]);
  assert.deepEqual(report.scope.evaluatedZoneIds, [
    ...BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  ]);
  assert.equal(report.thresholds.gapThresholdMeters, 3);
  assert.equal(report.thresholds.supportBandFraction, 0.05);
  assert.equal(report.thresholds.overlapToleranceMeters, 0.5);
  assert.equal(report.thresholds.candidateLimit, 20_000);
  assert.match(report.thresholds.rules.supportFloating, /> 3m/u);
  assert.match(report.thresholds.rules.unevenSupport, /> 6m/u);
  assert.match(
    report.thresholds.rules.boundsOverlap,
    /more than 0\.5m/u,
  );
  assert.equal(report.evidenceBoundary.evidenceGrade, 'C');
  assert.equal(
    report.evidenceBoundary.visiblePenetrationConfirmed,
    false,
  );
  assert.equal(report.evidenceBoundary.originalParityClaimed, false);
  assert.equal(report.evidenceBoundary.productChangesApplied, false);
  assert.deepEqual(
    report.failureFallback,
    BUILDING_GROUNDING_FAILURE_FALLBACK,
  );
  assert.equal(report.summary.environmentInstancesExpected, 6);
  assert.equal(report.summary.environmentInstancesChecked, 6);
  assert.equal(report.summary.unresolvedInstanceCount, 0);
  assert.equal(report.summary.meshVertexAnalysisCount, 6);
  assert.equal(report.summary.coarseBoundsAnalysisCount, 0);
  assert.equal(report.summary.mismatchCandidateCount, 0);
  assert.equal(report.summary.overlapCandidateCount, 0);
  assert.equal(report.instances.length, 6);
  assert.equal(
    report.instances.every(
      (instance) => instance.status === 'no-diagnostic-candidate',
    ),
    true,
  );
  assert.equal(report.checks.coverage.status, 'PASS');
  assert.equal(report.checks.terrainGrounding.status, 'PASS');
  assert.equal(report.checks.instanceOverlaps.status, 'PASS');
  assert.deepEqual(validateBuildingGroundingReport(report), {
    valid: true,
    failures: [],
  });
});

test('building grounding report merges trigger arrays and fails on penetration and overlap', () => {
  const zones = failingZoneAudits();
  const report = buildBuildingGroundingReport({
    zoneAuditsByZone: zones,
  });
  assert.equal(report.status, 'FAIL');
  assert.deepEqual(report.failureCodes, [
    'terrain-penetration-candidates',
    'uneven-support-candidates',
    'environment-aabb-overlap-candidates',
  ]);
  assert.equal(report.checks.coverage.status, 'PASS');
  assert.equal(report.checks.terrainGrounding.status, 'FAIL');
  assert.equal(report.checks.instanceOverlaps.status, 'FAIL');
  assert.equal(report.summary.environmentInstancesChecked, 9);
  assert.equal(report.summary.mismatchCandidateCount, 1);
  assert.equal(report.summary.overlapCandidateCount, 1);
  assert.equal(report.summary.instancesWithAnyCandidateCount, 3);
  assert.deepEqual(report.summary.candidateClassCounts, {
    building: 1,
  });
  assert.deepEqual(report.summary.pairTypeCounts, {
    'building|building': 1,
  });
  assert.deepEqual(report.summary.triggerCounts, {
    supportFloating: 0,
    terrainPenetration: 1,
    unevenSupport: 1,
    bridgeCandidate: 0,
  });
  const [candidate] = report.candidates;
  assert.equal(candidate.instanceId, '199:penetrating');
  assert.equal(candidate.supportGapMin, -8.5);
  assert.equal(candidate.supportGapMax, -2.25);
  assert.equal(candidate.supportGapRange, 6.25);
  assert.equal(candidate.penetrationDepthMeters, 8.5);
  assert.equal(candidate.floatingGapMeters, 0);
  assert.equal(candidate.severityMeters, 8.5);
  assert.deepEqual(candidate.triggers, {
    supportFloating: false,
    terrainPenetration: true,
    unevenSupport: true,
    bridgeCandidate: false,
  });
  assert.deepEqual(candidate.triggerCodes, [
    'terrain-penetration',
    'uneven-support',
  ]);
  assert.equal(candidate.evidenceGrade, 'C');
  assert.equal(report.overlaps.length, 1);
  assert.equal(report.overlaps[0].pairType, 'building|building');
  assert.equal(report.overlaps[0].overlap.volume, 48);
  assert.equal(report.overlaps[0].evidenceGrade, 'C');
  const instanceStatus = Object.fromEntries(
    report.instances
      .filter((instance) => instance.zoneId === '199')
      .map((instance) => [instance.instanceId, instance]),
  );
  assert.equal(instanceStatus['199:grounded'].status, 'no-diagnostic-candidate');
  assert.equal(instanceStatus['199:penetrating'].status, 'candidate');
  assert.deepEqual(
    instanceStatus['199:penetrating'].triggerCodes,
    ['terrain-penetration', 'uneven-support'],
  );
  assert.equal(instanceStatus['199:overlap-a'].overlapCandidate, true);
  assert.equal(instanceStatus['199:overlap-b'].status, 'candidate');
  assert.deepEqual(
    structuredClone(report),
    structuredClone(
      buildBuildingGroundingReport({
        zoneAuditsByZone: structuredClone(zones),
      }),
    ),
  );
});

test('custom thresholds validate and are recorded in rules', () => {
  const options = normalizeBuildingGroundingOptions({
    gapThresholdMeters: 4.5,
    supportBandFraction: 0.08,
    overlapToleranceMeters: 1.25,
    candidateLimit: 17,
  });
  assert.deepEqual(options, {
    gapThresholdMeters: 4.5,
    supportBandFraction: 0.08,
    overlapToleranceMeters: 1.25,
    candidateLimit: 17,
  });
  const report = buildBuildingGroundingReport({
    zoneAuditsByZone: makeZoneAudits(),
    ...options,
  });
  assert.equal(report.thresholds.gapThresholdMeters, 4.5);
  assert.equal(report.thresholds.supportBandFraction, 0.08);
  assert.equal(report.thresholds.overlapToleranceMeters, 1.25);
  assert.equal(report.thresholds.candidateLimit, 17);
  assert.match(report.thresholds.rules.terrainPenetration, /-4\.5m/u);
  assert.match(report.thresholds.rules.unevenSupport, /> 9m/u);
  assert.match(report.thresholds.rules.boundsOverlap, /1\.25m/u);
  assert.throws(
    () => normalizeBuildingGroundingOptions({ gapThresholdMeters: -1 }),
    /non-negative/u,
  );
  assert.throws(
    () => normalizeBuildingGroundingOptions({ supportBandFraction: 0 }),
    /\(0, 1\]/u,
  );
  assert.throws(
    () => normalizeBuildingGroundingOptions({ supportBandFraction: 1.1 }),
    /\(0, 1\]/u,
  );
  assert.throws(
    () => normalizeBuildingGroundingOptions({
      overlapToleranceMeters: Number.NaN,
    }),
    /non-negative/u,
  );
  assert.throws(
    () => normalizeBuildingGroundingOptions({ candidateLimit: 0 }),
    /positive integer/u,
  );
  assert.throws(
    () => normalizeBuildingGroundingOptions({ candidateLimit: 1.5 }),
    /positive integer/u,
  );
});

test('missing coverage, coarse bounds, unresolved or truncated candidates fail closed', () => {
  const unresolvedZones = makeZoneAudits();
  unresolvedZones['299'].audit = makeAudit(
    unresolvedZones['299'].layout.records,
    {
      checked: 0,
      unresolvedCount: 1,
      candidateCount: 1,
      analysisModeCounts: {
        'mesh-vertices': 0,
        'bounds-corners': 0,
      },
    },
  );
  const unresolvedReport = buildBuildingGroundingReport({
    zoneAuditsByZone: unresolvedZones,
  });
  assert.equal(unresolvedReport.status, 'FAIL');
  assert.equal(unresolvedReport.checks.coverage.status, 'FAIL');
  assert.deepEqual(unresolvedReport.failureCodes, [
    'zone-checked-count-mismatch:299',
    'zone-unresolved-instances:299',
  ]);

  const coarseZones = makeZoneAudits();
  coarseZones['399'].audit = makeAudit(
    coarseZones['399'].layout.records,
    {
      analysisModeCounts: {
        'mesh-vertices': 0,
        'bounds-corners': 1,
      },
    },
  );
  const coarseReport = buildBuildingGroundingReport({
    zoneAuditsByZone: coarseZones,
  });
  assert.equal(coarseReport.status, 'FAIL');
  assert.deepEqual(coarseReport.failureCodes, [
    'zone-mesh-vertex-analysis-incomplete:399',
    'zone-coarse-bounds-analysis-present:399',
  ]);

  const truncatedZones = makeZoneAudits();
  truncatedZones['199'].audit = makeAudit(
    truncatedZones['199'].layout.records,
    {
      terrainPenetrationCandidateCount: 2,
      groundingMismatchCandidateCount: 2,
    },
  );
  const truncatedReport = buildBuildingGroundingReport({
    zoneAuditsByZone: truncatedZones,
  });
  assert.equal(truncatedReport.status, 'FAIL');
  assert.equal(
    truncatedReport.failureCodes.includes(
      'candidate-list-truncated:199:terrainPenetrationCandidates',
    ),
    true,
  );
  assert.equal(
    truncatedReport.failureCodes.includes(
      'grounding-candidate-accounting-mismatch:199',
    ),
    true,
  );

  const partialZones = makeZoneAudits();
  const partialReport = buildBuildingGroundingReport({
    zoneIds: BUILDING_GROUNDING_REQUIRED_ZONE_IDS.slice(0, 5),
    zoneAuditsByZone: partialZones,
  });
  assert.equal(partialReport.status, 'FAIL');
  assert.equal(partialReport.summary.mappedZoneSetComplete, false);
  assert.equal(
    partialReport.failureCodes.includes('mapped-zone-set-mismatch'),
    true,
  );

  const missingZones = makeZoneAudits();
  delete missingZones['599'];
  const missingReport = buildBuildingGroundingReport({
    zoneAuditsByZone: missingZones,
  });
  assert.equal(missingReport.status, 'FAIL');
  assert.equal(
    missingReport.failureCodes.includes('zone-audit-missing:599'),
    true,
  );
  assert.equal(
    missingReport.checks.coverage.status,
    'FAIL',
  );
});

test('report validator rejects forged summaries, statuses and evidence grades', () => {
  const report = buildBuildingGroundingReport({
    zoneAuditsByZone: makeZoneAudits(),
  });
  const wrongSummary = structuredClone(report);
  wrongSummary.summary.mismatchCandidateCount = 1;
  assert.equal(
    validateBuildingGroundingReport(wrongSummary).failures.includes(
      'mismatch-candidate-count-mismatch',
    ),
    true,
  );
  const wrongStatus = structuredClone(report);
  wrongStatus.failureCodes = ['forged'];
  assert.equal(
    validateBuildingGroundingReport(wrongStatus).failures.includes(
      'status-failure-codes-mismatch',
    ),
    true,
  );
  const failing = buildBuildingGroundingReport({
    zoneAuditsByZone: failingZoneAudits(),
  });
  failing.candidates[0].evidenceGrade = 'A';
  assert.equal(
    validateBuildingGroundingReport(failing).failures.includes(
      'evidence-grade-mismatch',
    ),
    true,
  );
});

test('CLI parser covers defaults, overrides and fail-closed validation', () => {
  const defaults = parseBuildingGroundingArgs([]);
  assert.deepEqual(
    defaults.zoneIds,
    [...BUILDING_GROUNDING_REQUIRED_ZONE_IDS],
  );
  assert.equal(
    defaults.gapThresholdMeters,
    BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  );
  assert.equal(
    defaults.supportBandFraction,
    BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  );
  assert.equal(
    defaults.overlapToleranceMeters,
    BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  );
  assert.equal(
    defaults.candidateLimit,
    BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
  );
  assert.equal(
    defaults.outputPath,
    BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH,
  );
  assert.equal(defaults.write, true);
  assert.equal(defaults.json, false);
  assert.equal(defaults.help, false);
  assert.match(
    BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH,
    /output[\\/]building-grounding-qa[\\/]report\.json$/u,
  );
  assert.equal(
    path.dirname(BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH),
    path.join(webRoot, 'output', 'building-grounding-qa'),
  );

  assert.deepEqual(
    parseBuildingGroundingArgs([
      '--zone',
      '299',
      '--zone',
      '199',
    ]).zoneIds,
    ['199', '299'],
  );
  const overridden = parseBuildingGroundingArgs([
    '--zones',
    '199,299,399,410,499,599',
    '--gap-threshold',
    '4',
    '--support-band',
    '0.08',
    '--overlap-tolerance',
    '1.5',
    '--limit',
    '88',
    '--output',
    'tmp/building.json',
    '--no-write',
    '--json',
  ]);
  assert.equal(overridden.gapThresholdMeters, 4);
  assert.equal(overridden.supportBandFraction, 0.08);
  assert.equal(overridden.overlapToleranceMeters, 1.5);
  assert.equal(overridden.candidateLimit, 88);
  assert.equal(overridden.write, false);
  assert.equal(overridden.json, true);
  assert.equal(overridden.outputPath.endsWith(
    path.join('tmp', 'building.json'),
  ), true);
  assert.equal(parseBuildingGroundingArgs(['--help']).help, true);
  assert.equal(parseBuildingGroundingArgs(['-h']).help, true);

  assert.throws(
    () => parseBuildingGroundingArgs('--json'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--zone']),
    /requires a value/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--zones', ',']),
    /at least one zone id/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--gap-threshold', '-1']),
    /non-negative/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--support-band', '0']),
    /\(0, 1\]/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--overlap-tolerance', 'x']),
    /non-negative/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--limit', '0']),
    /positive integer/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--limit', '1', '--limit', '2']),
    /duplicate argument/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--json', '--json']),
    /duplicate argument/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--help', '--json']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseBuildingGroundingArgs(['--bogus']),
    /unknown argument/u,
  );
});

test('CLI returns PASS/FAIL, writes exact JSON, and never overwrites on invalid report', () => {
  const passReport = buildBuildingGroundingReport({
    zoneAuditsByZone: makeZoneAudits(),
  });
  let captured = null;
  const passResult = runBuildingGroundingQaCli(
    [
      '--gap-threshold',
      '7',
      '--support-band',
      '0.1',
      '--overlap-tolerance',
      '2',
      '--limit',
      '99',
      '--no-write',
    ],
    {
      buildReport(options) {
        captured = options;
        return passReport;
      },
    },
  );
  assert.equal(passResult.exitCode, 0);
  assert.equal(passResult.written, false);
  assert.match(passResult.stdout, /status=PASS/u);
  assert.match(passResult.stdout, /written=false/u);
  assert.equal(captured.gapThresholdMeters, 7);
  assert.equal(captured.supportBandFraction, 0.1);
  assert.equal(captured.overlapToleranceMeters, 2);
  assert.equal(captured.candidateLimit, 99);
  assert.deepEqual(captured.zoneIds, [
    ...BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  ]);

  const failReport = buildBuildingGroundingReport({
    zoneAuditsByZone: failingZoneAudits(),
  });
  const failResult = runBuildingGroundingQaCli(['--no-write'], {
    buildReport: () => failReport,
  });
  assert.equal(failResult.exitCode, 1);
  assert.match(failResult.stdout, /status=FAIL/u);
  assert.match(failResult.stdout, /mismatchCandidates=1/u);
  assert.match(failResult.stdout, /overlapCandidates=1/u);
  assert.match(failResult.stdout, /evidenceGrade=C/u);

  const helpResult = runBuildingGroundingQaCli(['--help'], {
    buildReport() {
      throw new Error('help must not evaluate reports');
    },
  });
  assert.equal(helpResult.exitCode, 0);
  assert.match(helpResult.stdout, /qa-building-grounding\.mjs/u);

  const root = makeTempDirectory();
  const outputPath = path.join(root, 'report.json');
  const writeResult = runBuildingGroundingQaCli(
    ['--output', outputPath, '--json'],
    { buildReport: () => passReport },
  );
  assert.equal(writeResult.exitCode, 0);
  assert.equal(writeResult.written, true);
  const writtenBytes = fs.readFileSync(outputPath);
  assert.equal(writtenBytes.toString('utf8'), writeResult.stdout);
  assert.deepEqual(JSON.parse(writtenBytes.toString('utf8')), passReport);
  assert.equal(
    writeResult.stdout.includes(
      createHash('sha256').update(writtenBytes).digest('hex'),
    ),
    false,
  );
  assert.match(
    formatBuildingGroundingSummary(passReport, {
      outputPath,
      written: true,
    }),
    /written=true/u,
  );

  const forged = structuredClone(passReport);
  forged.summary.mismatchCandidateCount = 99;
  const beforeBytes = fs.readFileSync(outputPath);
  assert.throws(
    () => runBuildingGroundingQaCli(
      ['--output', outputPath, '--json'],
      { buildReport: () => forged },
    ),
    /report invariant failure/u,
  );
  assert.equal(fs.readFileSync(outputPath).equals(beforeBytes), true);
  assert.throws(
    () => runBuildingGroundingQaCli(
      ['--output', outputPath],
      {
        buildReport() {
          throw new Error('collector exploded');
        },
      },
    ),
    /collector exploded/u,
  );
  assert.equal(fs.readFileSync(outputPath).equals(beforeBytes), true);
});

test('current six-zone baseline gate catches all E162 environment candidates and RF-W027 AABB pairs', () => {
  assert.equal(liveReport.schema, BUILDING_GROUNDING_QA_SCHEMA);
  assert.equal(liveReport.status, 'FAIL');
  assert.deepEqual(validateBuildingGroundingReport(liveReport), {
    valid: true,
    failures: [],
  });
  assert.equal(liveReport.summary.mappedZoneSetComplete, true);
  assert.equal(liveReport.summary.zonesExpected, 6);
  assert.equal(liveReport.summary.zonesEvaluated, 6);
  assert.equal(liveReport.summary.environmentInstancesExpected, 1098);
  assert.equal(liveReport.summary.environmentInstancesChecked, 1098);
  assert.equal(liveReport.summary.unresolvedInstanceCount, 0);
  assert.equal(liveReport.summary.meshVertexAnalysisCount, 1098);
  assert.equal(liveReport.summary.coarseBoundsAnalysisCount, 0);
  assert.deepEqual(liveReport.summary.environmentClassCounts, {
    building: 744,
    'environment-group': 302,
    bridge: 52,
  });
  assert.equal(liveReport.summary.mismatchCandidateCount, 883);
  assert.deepEqual(liveReport.summary.candidateClassCounts, {
    'environment-group': 279,
    bridge: 52,
    building: 552,
  });
  assert.equal(liveReport.summary.overlapCandidateCount, 609);
  assert.equal(liveReport.summary.instancesWithAnyCandidateCount, 1016);
  assert.deepEqual(liveReport.summary.triggerCounts, {
    supportFloating: 36,
    terrainPenetration: 831,
    unevenSupport: 47,
    bridgeCandidate: 52,
  });
  assert.deepEqual(liveReport.summary.pairTypeCounts, {
    'environment-group|environment-group': 236,
    'building|building': 330,
    'building|bridge': 9,
    'building|environment-group': 24,
    'bridge|bridge': 3,
    'bridge|environment-group': 7,
  });
  assert.deepEqual(liveReport.summary.zoneMismatchCandidateCounts, {
    199: 220,
    299: 280,
    399: 150,
    410: 4,
    499: 153,
    599: 76,
  });
  assert.deepEqual(liveReport.summary.zoneOverlapCandidateCounts, {
    199: 143,
    299: 214,
    399: 68,
    410: 6,
    499: 88,
    599: 90,
  });
  assert.equal(liveReport.checks.coverage.status, 'PASS');
  assert.equal(liveReport.checks.terrainGrounding.status, 'FAIL');
  assert.equal(liveReport.checks.instanceOverlaps.status, 'FAIL');
  assert.deepEqual(liveReport.failureCodes, [
    'support-floating-candidates',
    'terrain-penetration-candidates',
    'uneven-support-candidates',
    'bridge-candidate-instances',
    'environment-aabb-overlap-candidates',
  ]);
  assert.equal(
    liveReport.candidates.every(
      (candidate) => candidate.evidenceGrade === 'C',
    ),
    true,
  );
  assert.equal(
    liveReport.overlaps.every(
      (overlap) => overlap.evidenceGrade === 'C',
    ),
    true,
  );
  const knownBuilding = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '199:z101:20',
  );
  assert.ok(knownBuilding);
  assert.equal(knownBuilding.assetId, 'building-ge-tru-ston02');
  assert.equal(knownBuilding.assetClass, 'building');
  assert.equal(knownBuilding.supportGapMin, -5.6579);
  assert.equal(knownBuilding.penetrationDepthMeters, 5.6579);
  assert.deepEqual(knownBuilding.triggerCodes, ['terrain-penetration']);
  assert.equal(
    liveReport.evidenceBoundary.evidenceGrade,
    BUILDING_GROUNDING_EVIDENCE_BOUNDARY.evidenceGrade,
  );
  assert.equal(
    liveReport.evidenceBoundary.visiblePenetrationConfirmed,
    false,
  );
  assert.equal(liveReport.evidenceBoundary.productChangesApplied, false);
});
