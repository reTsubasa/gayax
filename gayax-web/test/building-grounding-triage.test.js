import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildBuildingGroundingPriorityChecklist,
  classifyGroundingCandidateTriage,
  classifyOverlapCandidateTriage,
  evaluateComponentGrounding,
  evaluateDetailOverlap,
} from '../src/building-grounding-triage.js';

const NIF_EVIDENCE = {
  containerKind: 'grs-entry',
  packagePath: 'Resource/TObjects/building.grs',
  entryName: '/fixture.NIF',
  entrySha256: 'a'.repeat(64),
  componentNifEntryCount: 0,
};

const GOB_EVIDENCE = {
  containerKind: 'gob-container',
  entryName: '/fixture.gob',
  gobPath: 'imports/gayax-tobjects/gob/group0/fixture.gob',
  gobSha256: 'b'.repeat(64),
  componentNifEntryCount: 2,
};

function makeCandidate(overrides = {}) {
  return {
    zoneId: '199',
    instanceId: '199:candidate',
    assetId: 'building-fixture',
    assetClass: 'building',
    x: 10,
    y: 20,
    severityMeters: 4,
    triggerCodes: ['terrain-penetration'],
    ...overrides,
  };
}

function makeOverlap(overrides = {}) {
  const side = (instanceId, assetClass, x) => ({
    instanceId,
    assetId: `${assetClass}-fixture`,
    assetClass,
    layer: 'environment',
    x,
    y: 0,
    worldBounds: {
      min: [x, 0, 0],
      max: [x + 30, 30, 30],
      size: [30, 30, 30],
    },
  });
  return {
    zoneId: '199',
    pairId: '199:a|199:b',
    pairType: 'environment-group|environment-group',
    left: side('199:a', 'environment-group', 0),
    right: side('199:b', 'environment-group', 10),
    overlap: {
      x: 20,
      y: 30,
      z: 30,
      maxAxis: 'y',
      maxExtent: 30,
      volume: 18000,
    },
    ...overrides,
  };
}

function makeRecord(overrides = {}) {
  return {
    sourceFile: 'imports/gayax-client/map/tob/z101.tob',
    sourceZoneId: 101,
    recordIndex: 7,
    x: 10,
    y: 20,
    elevationWorld: 5,
    ...overrides,
  };
}

test('component grounding recomputes each GOB component support band and flags partial analysis', () => {
  const sampler = {
    sample(worldX) {
      if (worldX >= 100) return null;
      return { z: 0 };
    },
  };
  const analysis = evaluateComponentGrounding({
    components: [
      {
        componentIndex: '0',
        positions: Float64Array.from([0, 0, 0, 0, 10, 0]),
      },
      {
        componentIndex: '1',
        positions: Float64Array.from([5, -5, 0, 5, 5, 0]),
      },
      {
        componentIndex: '2',
        positions: Float64Array.from([10, 4, 0, 10, 8, 0]),
      },
      {
        componentIndex: '3',
        positions: Float64Array.from([100, 0, 0, 100, 10, 0]),
      },
    ],
    sampler,
    gapThresholdMeters: 3,
    supportBandFraction: 0.05,
  });
  assert.equal(analysis.status, 'partial');
  assert.equal(analysis.componentCount, 4);
  assert.equal(analysis.assessedComponentCount, 3);
  assert.equal(analysis.unavailableComponentCount, 1);
  assert.equal(analysis.triggeredComponentCount, 2);
  assert.equal(analysis.triggeredComponentRatio, 0.5);
  assert.equal(analysis.assessedTriggeredComponentRatio, 0.6667);
  assert.equal(analysis.maxComponentGapMagnitudeMeters, 5);
  assert.equal(analysis.maxTriggeredComponentGapMagnitudeMeters, 5);
  assert.deepEqual(
    analysis.topTriggeredComponents.map((component) => ({
      index: component.componentIndex,
      codes: component.triggerCodes,
      min: component.supportGapMin,
    })),
    [
      {
        index: '1',
        codes: ['terrain-penetration'],
        min: -5,
      },
      {
        index: '2',
        codes: ['support-floating'],
        min: 4,
      },
    ],
  );

  const triage = classifyGroundingCandidateTriage(
    makeCandidate({
      assetClass: 'environment-group',
      assetId: 'group-fixture',
    }),
    {
      componentAnalysis: analysis,
      instanceGeometry: {
        status: 'complete',
        failureCodes: [],
        components: [],
      },
      record: makeRecord({ sourceFile: 'z101.tob', recordIndex: 12 }),
      sourceEvidence: GOB_EVIDENCE,
    },
  );
  assert.equal(triage.bucket, 'must-review');
  assert.equal(triage.priority, 'P1');
  assert.equal(triage.visiblePenetrationConfirmed, false);
  assert.equal(triage.evidenceGrade, 'C');
  assert.equal(triage.reasonCodes.includes('component-decomposition-partial'), true);
  assert.equal(triage.reasonCodes.includes('fallback-candidate-preserved'), true);
  assert.equal(
    triage.reasonCodes.includes('major-gob-component-grounding-anomaly'),
    true,
  );
  assert.match(
    triage.originalEvidence.evidenceRefs.join('\n'),
    /GOB:imports\/gayax-tobjects\/gob\/group0\/fixture\.gob:sha256:bbbb/u,
  );
});

test('detail AABB decomposition separates coarse composite artifacts from retained hits', () => {
  const groupOverlap = makeOverlap();
  const coarseOnlyDetail = evaluateDetailOverlap({
    leftUnits: [{
      unitId: 'component:0',
      bounds: { min: [0, 0, 0], max: [10, 10, 10] },
    }],
    rightUnits: [{
      unitId: 'component:0',
      bounds: { min: [12, 0, 0], max: [20, 10, 10] },
    }],
    toleranceMeters: 0.5,
    leftWorldBounds: groupOverlap.left.worldBounds,
    rightWorldBounds: groupOverlap.right.worldBounds,
  });
  assert.equal(coarseOnlyDetail.status, 'complete');
  assert.equal(coarseOnlyDetail.hitCount, 0);
  assert.equal(coarseOnlyDetail.maxMinAxisOverlapMeters, -2);
  const likely = classifyOverlapCandidateTriage(groupOverlap, {
    detailAnalysis: coarseOnlyDetail,
    leftGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    rightGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    leftRecord: makeRecord({ recordIndex: 1 }),
    rightRecord: makeRecord({ recordIndex: 2 }),
    leftSourceEvidence: GOB_EVIDENCE,
    rightSourceEvidence: GOB_EVIDENCE,
    toleranceMeters: 0.5,
  });
  assert.equal(likely.bucket, 'likely-legitimate');
  assert.equal(likely.priority, 'P3');
  assert.equal(likely.evidenceGrade, 'C');
  assert.equal(likely.visiblePenetrationConfirmed, false);
  assert.equal(likely.geometryEvidence.coarseBoundsArtifactLikely, true);
  assert.deepEqual(likely.reasonCodes, [
    'coarse-instance-aabb-overlap',
    'coarse-only-aabb-overlap',
    'detail-aabb-beyond-tolerance',
  ]);
  assert.match(
    likely.requiredNextEvidence.join('\n'),
    /visible overlap/u,
  );

  const buildingOverlap = makeOverlap({
    pairId: '199:building-a|199:building-b',
    pairType: 'building|building',
    left: {
      instanceId: '199:building-a',
      assetId: 'building-a',
      assetClass: 'building',
      x: 0,
      y: 0,
      worldBounds: {
        min: [0, 0, 0],
        max: [60, 60, 60],
        size: [60, 60, 60],
      },
    },
    right: {
      instanceId: '199:building-b',
      assetId: 'building-b',
      assetClass: 'building',
      x: 20,
      y: 20,
      worldBounds: {
        min: [20, 20, 20],
        max: [80, 80, 80],
        size: [60, 60, 60],
      },
    },
    overlap: {
      x: 40,
      y: 40,
      z: 40,
      maxAxis: 'x',
      maxExtent: 40,
      volume: 64000,
    },
  });
  const retainedDetail = evaluateDetailOverlap({
    leftUnits: [{
      unitId: 'primitive:0',
      bounds: { min: [0, 0, 0], max: [60, 60, 60] },
    }],
    rightUnits: [{
      unitId: 'primitive:0',
      bounds: { min: [20, 20, 20], max: [80, 80, 80] },
    }],
    toleranceMeters: 0.5,
    leftWorldBounds: buildingOverlap.left.worldBounds,
    rightWorldBounds: buildingOverlap.right.worldBounds,
  });
  assert.equal(retainedDetail.hitCount, 1);
  assert.equal(retainedDetail.maxHitExtentMeters, 40);
  assert.equal(retainedDetail.maxHitVolumeM3, 64000);
  assert.equal(retainedDetail.relativeOverlap, 0.6667);
  const retained = classifyOverlapCandidateTriage(buildingOverlap, {
    detailAnalysis: retainedDetail,
    leftGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    rightGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    leftRecord: makeRecord({ recordIndex: 3 }),
    rightRecord: makeRecord({ recordIndex: 4 }),
    leftSourceEvidence: NIF_EVIDENCE,
    rightSourceEvidence: NIF_EVIDENCE,
    toleranceMeters: 0.5,
  });
  assert.equal(retained.bucket, 'unresolved');
  assert.equal(retained.priority, 'P1');
  assert.equal(retained.visiblePenetrationConfirmed, false);
  assert.equal(retained.reasonCodes.includes('detail-aabb-overlap-retained'), true);
  assert.equal(retained.reasonCodes.includes('high-priority-building-overlap'), true);
  assert.match(
    retained.requiredNextEvidence.join('\n'),
    /triangle-level mesh intersection/u,
  );
});

test('incomplete decomposition stays fail-closed unresolved even with zero detail hits', () => {
  const overlap = makeOverlap();
  const detail = evaluateDetailOverlap({
    leftUnits: [{
      unitId: 'component:0',
      bounds: { min: [0, 0, 0], max: [10, 10, 10] },
    }],
    rightUnits: [{
      unitId: 'component:0',
      bounds: { min: [12, 0, 0], max: [20, 10, 10] },
    }],
    toleranceMeters: 0.5,
    leftWorldBounds: overlap.left.worldBounds,
    rightWorldBounds: overlap.right.worldBounds,
  });
  const triage = classifyOverlapCandidateTriage(overlap, {
    detailAnalysis: detail,
    leftGeometry: {
      status: 'partial',
      detailUnits: [{}],
      failureCodes: ['vertex-transform-failed:1'],
    },
    rightGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    leftRecord: makeRecord({ recordIndex: 5 }),
    rightRecord: makeRecord({ recordIndex: 6 }),
    leftSourceEvidence: GOB_EVIDENCE,
    rightSourceEvidence: GOB_EVIDENCE,
    toleranceMeters: 0.5,
  });
  assert.equal(detail.hitCount, 0);
  assert.equal(triage.bucket, 'unresolved');
  assert.equal(triage.priority, 'P1');
  assert.equal(triage.geometryEvidence.coarseBoundsArtifactLikely, false);
  assert.equal(triage.reasonCodes.includes('detail-decomposition-partial'), true);
  assert.equal(triage.reasonCodes.includes('fallback-fail-closed-unresolved'), true);
  assert.equal(triage.reasonCodes.includes('coarse-only-aabb-overlap'), false);
});

test('direct building, bridge and minority-group triage rules remain explicit', () => {
  const criticalBuilding = classifyGroundingCandidateTriage(
    makeCandidate({
      instanceId: '199:critical-building',
      severityMeters: 35,
      triggerCodes: ['support-floating'],
    }),
    {
      record: makeRecord({ recordIndex: 20 }),
      sourceEvidence: NIF_EVIDENCE,
    },
  );
  assert.equal(criticalBuilding.bucket, 'must-review');
  assert.equal(criticalBuilding.priority, 'P0');
  assert.equal(criticalBuilding.reasonCodes.includes('critical-grounding-gap'), true);
  assert.match(
    criticalBuilding.originalEvidence.evidenceRefs.join('\n'),
    /TOB:imports\/gayax-client\/map\/tob\/z101\.tob@20/u,
  );
  assert.match(
    criticalBuilding.originalEvidence.evidenceRefs.join('\n'),
    /NIF:Resource\/TObjects\/building\.grs:\/fixture\.NIF:sha256:aaaa/u,
  );
  assert.match(
    criticalBuilding.originalEvidence.evidenceRefs.join('\n'),
    /E162:source-elevation-authoritative/u,
  );

  const bridge = classifyGroundingCandidateTriage(
    makeCandidate({
      instanceId: '199:bridge',
      assetClass: 'bridge',
      assetId: 'building-fixture-bridge',
      severityMeters: 80,
      triggerCodes: ['terrain-penetration', 'bridge-candidate'],
    }),
    {
      record: makeRecord({ recordIndex: 21 }),
      sourceEvidence: NIF_EVIDENCE,
    },
  );
  assert.equal(bridge.bucket, 'unresolved');
  assert.equal(bridge.priority, 'P1');
  assert.deepEqual(bridge.geometryEvidence.structuralSemanticLabels, {
    deck: null,
    pier: null,
    approachSlab: null,
  });
  assert.equal(bridge.reasonCodes.includes('bridge-structural-semantics-open'), true);
  assert.equal(bridge.reasonCodes.includes('bridge-deck-pier-approach-labels-null'), true);
  assert.match(bridge.originalEvidence.evidenceRefs.join('\n'), /E148:/u);

  const minorityGroup = classifyGroundingCandidateTriage(
    makeCandidate({
      instanceId: '299:minority-group',
      assetClass: 'environment-group',
      assetId: 'group-fixture',
    }),
    {
      componentAnalysis: {
        status: 'complete',
        reasonCodes: [],
        componentCount: 10,
        assessedComponentCount: 10,
        unavailableComponentCount: 0,
        triggeredComponentCount: 1,
        triggeredComponentRatio: 0.1,
        assessedTriggeredComponentRatio: 0.1,
        maxComponentGapMagnitudeMeters: 3.7438,
        maxTriggeredComponentGapMagnitudeMeters: 3.7438,
        topTriggeredComponents: [],
      },
      instanceGeometry: {
        status: 'complete',
        failureCodes: [],
        components: [],
      },
      record: makeRecord({ recordIndex: 22 }),
      sourceEvidence: GOB_EVIDENCE,
    },
  );
  assert.equal(minorityGroup.bucket, 'unresolved');
  assert.equal(minorityGroup.priority, 'P2');
  assert.equal(minorityGroup.reasonCodes.includes('minority-gob-components-triggered'), true);
  assert.equal(minorityGroup.visiblePenetrationConfirmed, false);
});

test('priority checklist is stable, bucket-ordered and priority-ordered', () => {
  const criticalCandidate = makeCandidate({
    instanceId: '199:p0',
    severityMeters: 30,
  });
  criticalCandidate.triage = classifyGroundingCandidateTriage(
    criticalCandidate,
    {
      record: makeRecord({ recordIndex: 30 }),
      sourceEvidence: NIF_EVIDENCE,
    },
  );
  const lowerCandidate = makeCandidate({
    instanceId: '199:p2',
    severityMeters: 4,
  });
  lowerCandidate.triage = classifyGroundingCandidateTriage(
    lowerCandidate,
    {
      record: makeRecord({ recordIndex: 31 }),
      sourceEvidence: NIF_EVIDENCE,
    },
  );

  const likelyOverlap = makeOverlap({ pairId: '199:p3-likely' });
  likelyOverlap.triage = classifyOverlapCandidateTriage(likelyOverlap, {
    detailAnalysis: {
      status: 'complete',
      hitCount: 0,
      maxMinAxisOverlapMeters: -0.2,
      maxHitExtentMeters: 0,
      relativeOverlap: 0,
    },
    leftGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    rightGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
    leftRecord: makeRecord({ recordIndex: 32 }),
    rightRecord: makeRecord({ recordIndex: 33 }),
    leftSourceEvidence: GOB_EVIDENCE,
    rightSourceEvidence: GOB_EVIDENCE,
  });
  const unresolvedOverlap = makeOverlap({ pairId: '199:p1-unresolved' });
  unresolvedOverlap.triage = classifyOverlapCandidateTriage(
    unresolvedOverlap,
    {
      detailAnalysis: {
        status: 'complete',
        hitCount: 1,
        maxMinAxisOverlapMeters: 5,
        maxHitExtentMeters: 20,
        relativeOverlap: 0.6667,
      },
      leftGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
      rightGeometry: { status: 'complete', detailUnits: [{}], failureCodes: [] },
      leftRecord: makeRecord({ recordIndex: 34 }),
      rightRecord: makeRecord({ recordIndex: 35 }),
      leftSourceEvidence: GOB_EVIDENCE,
      rightSourceEvidence: GOB_EVIDENCE,
    },
  );
  assert.equal(likelyOverlap.triage.bucket, 'likely-legitimate');
  assert.equal(unresolvedOverlap.triage.bucket, 'unresolved');
  assert.equal(unresolvedOverlap.triage.priority, 'P2');

  const first = buildBuildingGroundingPriorityChecklist({
    candidates: [lowerCandidate, criticalCandidate],
    overlaps: [likelyOverlap, unresolvedOverlap],
  });
  const second = buildBuildingGroundingPriorityChecklist({
    candidates: [criticalCandidate, lowerCandidate],
    overlaps: [unresolvedOverlap, likelyOverlap],
  });
  assert.deepEqual(first, second);
  assert.equal(first.totalItems, 4);
  assert.deepEqual(
    first.items.map((item) => ({
      order: item.order,
      id: item.id,
      bucket: item.bucket,
      priority: item.priority,
    })),
    [
      {
        order: 1,
        id: '199:p0',
        bucket: 'must-review',
        priority: 'P0',
      },
      {
        order: 2,
        id: '199:p2',
        bucket: 'must-review',
        priority: 'P2',
      },
      {
        order: 3,
        id: '199:p1-unresolved',
        bucket: 'unresolved',
        priority: 'P2',
      },
      {
        order: 4,
        id: '199:p3-likely',
        bucket: 'likely-legitimate',
        priority: 'P3',
      },
    ],
  );
  assert.deepEqual(first.buckets, {
    'must-review': {
      count: 2,
      priorityCounts: { P0: 1, P1: 0, P2: 1, P3: 0 },
    },
    unresolved: {
      count: 1,
      priorityCounts: { P0: 0, P1: 0, P2: 1, P3: 0 },
    },
    'likely-legitimate': {
      count: 1,
      priorityCounts: { P0: 0, P1: 0, P2: 0, P3: 1 },
    },
  });
});
