import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
  BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  BUILDING_GROUNDING_EVIDENCE_BOUNDARY,
  BUILDING_GROUNDING_FAILURE_FALLBACK,
  BUILDING_GROUNDING_QA_SCHEMA,
  BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  BUILDING_GROUNDING_TRIAGE_BOUNDARY,
  BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  BUILDING_GROUNDING_TRIAGE_FALLBACK,
  BUILDING_GROUNDING_TRIAGE_SCHEMA,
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
  assert.equal(report.triage.schema, BUILDING_GROUNDING_TRIAGE_SCHEMA);
  assert.equal(report.triage.boundary, BUILDING_GROUNDING_TRIAGE_BOUNDARY);
  assert.equal(report.triage.fallback, BUILDING_GROUNDING_TRIAGE_FALLBACK);
  assert.deepEqual(
    report.triage.thresholds,
    BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  );
  assert.equal(report.triage.boundary.visiblePenetrationConfirmed, false);
  assert.equal(report.triage.boundary.triangleIntersectionPerformed, false);
  assert.equal(
    report.priorityChecklist.schema,
    BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  );
  assert.equal(report.priorityChecklist.totalItems, 0);
  assert.deepEqual(report.priorityChecklist.items, []);
  assert.equal(report.evidenceLedger.placementPolicy, 'source-elevation-authoritative');
  assert.deepEqual(report.evidenceLedger.assets, []);
  assert.deepEqual(report.summary.triageGroundingCandidateCounts, {
    'must-review': 0,
    unresolved: 0,
    'likely-legitimate': 0,
  });
  assert.deepEqual(report.summary.triageOverlapCandidateCounts, {
    'must-review': 0,
    unresolved: 0,
    'likely-legitimate': 0,
  });
  assert.equal(report.summary.priorityChecklistItemCount, 0);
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
  assert.equal(candidate.triage.bucket, 'must-review');
  assert.equal(candidate.triage.priority, 'P2');
  assert.equal(candidate.triage.visiblePenetrationConfirmed, false);
  assert.equal(report.overlaps[0].triage.bucket, 'unresolved');
  assert.equal(report.overlaps[0].triage.priority, 'P1');
  assert.equal(
    report.overlaps[0].triage.geometryEvidence.decompositionStatus,
    'unavailable',
  );
  assert.equal(
    report.overlaps[0].triage.reasonCodes.includes(
      'detail-decomposition-unavailable',
    ),
    true,
  );
  assert.equal(
    report.overlaps[0].triage.reasonCodes.includes(
      'fallback-fail-closed-unresolved',
    ),
    true,
  );
  assert.deepEqual(report.summary.triageGroundingCandidateCounts, {
    'must-review': 1,
    unresolved: 0,
    'likely-legitimate': 0,
  });
  assert.deepEqual(report.summary.triageOverlapCandidateCounts, {
    'must-review': 0,
    unresolved: 1,
    'likely-legitimate': 0,
  });
  assert.deepEqual(
    report.priorityChecklist.items.map((item) => ({
      id: item.id,
      bucket: item.bucket,
      priority: item.priority,
    })),
    [
      {
        id: '199:penetrating',
        bucket: 'must-review',
        priority: 'P2',
      },
      {
        id: '199:overlap-a|199:overlap-b',
        bucket: 'unresolved',
        priority: 'P1',
      },
    ],
  );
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
  const wrongTriageSummary = structuredClone(report);
  wrongTriageSummary.summary.triageGroundingCandidateCounts['must-review'] = 1;
  assert.equal(
    validateBuildingGroundingReport(wrongTriageSummary).failures.includes(
      'triage-summary-count-mismatch:triageGroundingCandidateCounts',
    ),
    true,
  );
  const forgedLikelyOverlap = structuredClone(failing);
  forgedLikelyOverlap.overlaps[0].triage.bucket = 'likely-legitimate';
  forgedLikelyOverlap.overlaps[0].triage.priority = 'P3';
  assert.equal(
    validateBuildingGroundingReport(forgedLikelyOverlap).failures.includes(
      'overlap-likely-legitimate-not-supported:199:overlap-a|199:overlap-b',
    ),
    true,
  );
  const forgedBridgeCandidate = structuredClone(failing);
  forgedBridgeCandidate.candidates[0].assetClass = 'bridge';
  forgedBridgeCandidate.candidates[0].triage.bucket = 'likely-legitimate';
  forgedBridgeCandidate.candidates[0].triage.priority = 'P3';
  assert.equal(
    validateBuildingGroundingReport(forgedBridgeCandidate).failures.includes(
      'bridge-cannot-be-likely-legitimate:199:penetrating',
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
  assert.equal(liveReport.triage.schema, BUILDING_GROUNDING_TRIAGE_SCHEMA);
  assert.equal(liveReport.triage.boundary, BUILDING_GROUNDING_TRIAGE_BOUNDARY);
  assert.equal(liveReport.triage.fallback, BUILDING_GROUNDING_TRIAGE_FALLBACK);
  assert.equal(liveReport.triage.boundary.visiblePenetrationConfirmed, false);
  assert.equal(
    liveReport.triage.boundary.triangleIntersectionPerformed,
    false,
  );
  assert.deepEqual(liveReport.summary.triageGroundingCandidateCounts, {
    'must-review': 786,
    unresolved: 97,
    'likely-legitimate': 0,
  });
  assert.deepEqual(liveReport.summary.triageOverlapCandidateCounts, {
    'must-review': 0,
    unresolved: 575,
    'likely-legitimate': 34,
  });
  assert.deepEqual(liveReport.summary.triageCombinedCandidateCounts, {
    'must-review': 786,
    unresolved: 672,
    'likely-legitimate': 34,
  });
  assert.deepEqual(liveReport.summary.triagePriorityCounts, {
    P0: 314,
    P1: 479,
    P2: 665,
    P3: 34,
  });
  assert.equal(liveReport.summary.coarseCompositeAabbArtifactCount, 34);
  assert.equal(liveReport.summary.triageDecompositionFallbackCount, 1);
  assert.equal(liveReport.summary.priorityChecklistItemCount, 1492);
  assert.equal(
    liveReport.priorityChecklist.schema,
    BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  );
  assert.equal(liveReport.priorityChecklist.totalItems, 1492);
  assert.deepEqual(liveReport.priorityChecklist.buckets, {
    'must-review': {
      count: 786,
      priorityCounts: { P0: 314, P1: 193, P2: 279, P3: 0 },
    },
    unresolved: {
      count: 672,
      priorityCounts: { P0: 0, P1: 286, P2: 386, P3: 0 },
    },
    'likely-legitimate': {
      count: 34,
      priorityCounts: { P0: 0, P1: 0, P2: 0, P3: 34 },
    },
  });
  assert.equal(
    liveReport.priorityChecklist.items.slice(0, 786).every(
      (item) => item.bucket === 'must-review',
    ),
    true,
  );
  assert.equal(
    liveReport.priorityChecklist.items.slice(786, 1458).every(
      (item) => item.bucket === 'unresolved',
    ),
    true,
  );
  assert.equal(
    liveReport.priorityChecklist.items.slice(1458).every(
      (item, index) => (
        item.bucket === 'likely-legitimate'
        && item.priority === 'P3'
        && item.order === 1459 + index
      ),
    ),
    true,
  );
  assert.equal(
    liveReport.priorityChecklist.items.every(
      (item, index) => (
        item.order === index + 1
        && item.evidenceGrade === 'C'
        && item.visiblePenetrationConfirmed === false
      ),
    ),
    true,
  );
  assert.equal(liveReport.priorityChecklist.items[0].id, '399:z301:574');
  assert.equal(liveReport.priorityChecklist.items[0].priority, 'P0');

  assert.equal(liveReport.evidenceLedger.assets.length, 141);
  const buildingArchive = liveReport.evidenceLedger.assets.find(
    (asset) => asset.assetId === 'building-ge-tru-ston02',
  );
  assert.equal(buildingArchive.sourceArchive.containerKind, 'grs-entry');
  assert.equal(
    buildingArchive.sourceArchive.entrySha256,
    '8890d24eae690517332f734789d4e05db594609c727fe39f5dccc5e516afb3dd',
  );
  const groupArchive = liveReport.evidenceLedger.assets.find(
    (asset) => asset.assetId === 'group-fge-fence03',
  );
  assert.equal(groupArchive.sourceArchive.containerKind, 'gob-container');
  assert.equal(groupArchive.sourceArchive.componentNifEntryCount, 5);
  assert.equal(
    groupArchive.sourceArchive.gobSha256,
    '6d2857c82f2a2d0c29a27f94bc3b9d2b5167915941214dc299421097ef1fa388',
  );
  assert.equal(groupArchive.sourceArchive.componentNifHashMatchedCount, 5);
  assert.equal(
    groupArchive.sourceArchive.componentNifEvidence.every(
      (entry) => (
        /^\/fge_fence0[1-5]\.NIF$/u.test(entry.componentEntryName)
        && /^[0-9a-f]{64}$/u.test(entry.entrySha256)
        && entry.packagePath === 'Resource/TObjects/objects.grs'
      ),
    ),
    true,
  );
  const gobArchives = liveReport.evidenceLedger.assets.filter(
    (asset) => asset.sourceArchive?.containerKind === 'gob-container',
  );
  assert.equal(gobArchives.length, 40);
  assert.equal(
    gobArchives.every((asset) => (
      asset.sourceArchive.componentNifHashMatchedCount
        === asset.sourceArchive.componentNifEntryCount
      && asset.sourceArchive.componentNifEvidence.every(
        (entry) => (
          entry.matchStatus === 'matched'
          && /^[0-9a-f]{64}$/u.test(entry.entrySha256)
        ),
      )
    )),
    true,
  );
  const bridgeArchive = liveReport.evidenceLedger.assets.find(
    (asset) => asset.assetId === 'building-ge-bridge07',
  );
  assert.deepEqual(bridgeArchive.bridgeStructuralSemantics, {
    status: 'open',
    deck: null,
    pier: null,
    approachSlab: null,
    evidenceRef: 'E148:bridge-semantics-matrix',
  });

  assert.equal(knownBuilding.triage.bucket, 'must-review');
  assert.equal(knownBuilding.triage.priority, 'P2');
  const floatingBuilding = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '199:z101:152',
  );
  assert.equal(floatingBuilding.triage.bucket, 'must-review');
  assert.equal(floatingBuilding.triage.priority, 'P0');
  assert.equal(
    floatingBuilding.triage.reasonCodes.includes('critical-grounding-gap'),
    true,
  );
  assert.match(
    floatingBuilding.triage.originalEvidence.evidenceRefs.join('\n'),
    /NIF:Resource\/TObjects\/building\.grs:\/ge_tru_ston02\.NIF:sha256:/u,
  );

  const majorGroup = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '199:z104:896',
  );
  assert.equal(majorGroup.triage.bucket, 'must-review');
  assert.equal(majorGroup.triage.priority, 'P0');
  assert.equal(majorGroup.triage.geometryEvidence.decompositionStatus, 'complete');
  const majorGroupAnalysis =
    majorGroup.triage.geometryEvidence.componentAnalysis;
  assert.equal(majorGroupAnalysis.componentCount, 27);
  assert.equal(majorGroupAnalysis.triggeredComponentCount, 13);
  assert.equal(majorGroupAnalysis.triggeredComponentRatio, 0.4815);
  assert.equal(majorGroupAnalysis.maxTriggeredComponentGapMagnitudeMeters, 250.0293);
  assert.match(
    majorGroup.triage.originalEvidence.evidenceRefs.join('\n'),
    /GOB:imports\/gayax-tobjects\/gob\/group0\/fge_fence03\.gob:sha256:/u,
  );

  const minorityGroup = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '299:z201:992',
  );
  assert.equal(minorityGroup.triage.bucket, 'unresolved');
  assert.equal(minorityGroup.triage.priority, 'P2');
  assert.equal(
    minorityGroup.triage.reasonCodes.includes(
      'minority-gob-components-triggered',
    ),
    true,
  );
  assert.equal(
    minorityGroup.triage.geometryEvidence.componentAnalysis.triggeredComponentCount,
    1,
  );
  assert.equal(
    minorityGroup.triage.geometryEvidence.componentAnalysis.componentCount,
    10,
  );

  const partialGroup = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '299:z201:1003',
  );
  assert.equal(partialGroup.triage.bucket, 'must-review');
  assert.equal(partialGroup.triage.priority, 'P0');
  assert.equal(partialGroup.triage.geometryEvidence.decompositionStatus, 'partial');
  assert.equal(
    partialGroup.triage.reasonCodes.includes('fallback-candidate-preserved'),
    true,
  );
  assert.equal(
    partialGroup.triage.reasonCodes.includes(
      'majority-assessed-gob-components-triggered',
    ),
    true,
  );
  assert.equal(
    partialGroup.triage.geometryEvidence.componentAnalysis.assessedComponentCount,
    10,
  );
  assert.equal(
    partialGroup.triage.geometryEvidence.componentAnalysis.unavailableComponentCount,
    14,
  );

  const bridgeCandidate = liveReport.candidates.find(
    (candidate) => candidate.instanceId === '199:z104:446',
  );
  assert.equal(bridgeCandidate.triage.bucket, 'unresolved');
  assert.equal(bridgeCandidate.triage.priority, 'P1');
  assert.deepEqual(
    bridgeCandidate.triage.geometryEvidence.structuralSemanticLabels,
    { deck: null, pier: null, approachSlab: null },
  );
  assert.equal(
    bridgeCandidate.triage.reasonCodes.includes(
      'bridge-structural-semantics-open',
    ),
    true,
  );

  const likelyOverlap = liveReport.overlaps.find(
    (overlap) => overlap.pairId === '199:z102:216|199:z102:210',
  );
  assert.equal(likelyOverlap.triage.bucket, 'likely-legitimate');
  assert.equal(likelyOverlap.triage.priority, 'P3');
  assert.equal(likelyOverlap.triage.geometryEvidence.decompositionStatus, 'complete');
  assert.equal(
    likelyOverlap.triage.geometryEvidence.detailAnalysis.hitCount,
    0,
  );
  assert.equal(likelyOverlap.triage.visiblePenetrationConfirmed, false);
  const likelyBridgeOverlap = liveReport.overlaps.find(
    (overlap) => overlap.pairId === '299:z202:336|299:z202:168',
  );
  assert.equal(likelyBridgeOverlap.triage.bucket, 'likely-legitimate');
  assert.equal(
    likelyBridgeOverlap.triage.geometryEvidence.detailAnalysis.maxMinAxisOverlapMeters,
    -0.5801,
  );
  const retainedBuildingOverlap = liveReport.overlaps.find(
    (overlap) => overlap.pairId === '299:z202:335|299:z202:168',
  );
  assert.equal(retainedBuildingOverlap.triage.bucket, 'unresolved');
  assert.equal(retainedBuildingOverlap.triage.priority, 'P1');
  assert.equal(
    retainedBuildingOverlap.triage.geometryEvidence.detailAnalysis.hitCount,
    99,
  );
  assert.equal(
    retainedBuildingOverlap.triage.geometryEvidence.detailAnalysis.maxHitExtentMeters,
    87.3078,
  );
  assert.equal(
    retainedBuildingOverlap.triage.reasonCodes.includes(
      'high-priority-building-overlap',
    ),
    true,
  );
  const retainedGroupOverlap = liveReport.overlaps.find(
    (overlap) => overlap.pairId === '499:z402:313|499:z402:312',
  );
  assert.equal(retainedGroupOverlap.triage.bucket, 'unresolved');
  assert.equal(retainedGroupOverlap.triage.priority, 'P2');
  assert.equal(
    retainedGroupOverlap.triage.geometryEvidence.detailAnalysis.hitCount,
    68,
  );
  assert.equal(
    retainedGroupOverlap.triage.geometryEvidence.detailAnalysis.maxHitExtentMeters,
    149.3436,
  );
  const largestBuildingOverlap = liveReport.overlaps.find(
    (overlap) => overlap.pairId === '199:z101:152|199:z101:147',
  );
  assert.equal(largestBuildingOverlap.triage.bucket, 'unresolved');
  assert.equal(largestBuildingOverlap.triage.priority, 'P1');
  assert.equal(
    largestBuildingOverlap.triage.geometryEvidence.detailAnalysis.hitCount,
    1,
  );
  assert.equal(
    largestBuildingOverlap.triage.geometryEvidence.detailAnalysis.maxHitExtentMeters,
    104.5767,
  );
  assert.deepEqual(
    liveReport.overlaps.filter(
      (overlap) => overlap.triage.bucket === 'likely-legitimate',
    ).reduce((counts, overlap) => {
      counts[overlap.pairType] = (counts[overlap.pairType] ?? 0) + 1;
      return counts;
    }, {}),
    {
      'environment-group|environment-group': 14,
      'building|building': 12,
      'building|bridge': 3,
      'building|environment-group': 4,
      'bridge|environment-group': 1,
    },
  );
  assert.equal(
    liveReport.overlaps.every(
      (overlap) => (
        overlap.triage.visiblePenetrationConfirmed === false
        && overlap.triage.evidenceGrade === 'C'
      ),
    ),
    true,
  );
  assert.equal(
    liveReport.overlaps
      .filter((overlap) => overlap.triage.bucket === 'likely-legitimate')
      .every(
        (overlap) => (
          overlap.triage.geometryEvidence.decompositionStatus === 'complete'
          && overlap.triage.geometryEvidence.detailAnalysis.hitCount === 0
          && overlap.triage.geometryEvidence.detailAnalysis.maxMinAxisOverlapMeters
            <= 0.5 + 1e-6
        ),
      ),
    true,
  );
});
