import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  WORLD_QA_JSON_PATH,
  WORLD_QA_MARKDOWN_PATH,
  buildWorldIntegrityReport,
  renderWorldIntegrityMarkdown,
  serializeWorldIntegrityReport,
} from '../scripts/zone-world-integrity-qa.mjs';
import {
  COMBINED_ZONE_EXIT_BAND_SOURCE,
  TICKET_RUNTIME_POLICY,
  TICKET_RUNTIME_SOURCE,
} from '../src/travel-network.js';
import { COMBINED_ZONE_EXIT_BAND } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDirectory = path.dirname(WORLD_QA_JSON_PATH);

let cachedReport = null;

function report() {
  if (!cachedReport) {
    cachedReport = buildWorldIntegrityReport();
  }
  return cachedReport;
}

test('W011 全 Zone 资源、底图、地形、水面与落点摘要冻结', () => {
  const current = report();
  assert.equal(current.schema, 'gayax-zone-world-integrity-qa-v1');
  assert.equal(current.generatedAt, '2026-12-18T00:00:00.000Z');
  assert.deepEqual(current.summary, {
    playableZones: 17,
    terrainZones: 13,
    missingTerrainZones: ['120', '220', '320', '520'],
    baseMapWorlds: 6,
    baseMapLayers: 30,
    baseMapSeams: 29,
    baseMapSeamFailures: 0,
    sourceHighContrastSeams: 11,
    travelNodes: 17,
    travelEdges: 18,
    travelDirections: 36,
    rawTriggerBoxesInsideSource: 33,
    rawProjectedArrivalsInsideTarget: 33,
    portalProjectionMetadataDirections: 36,
    waterArchivedNifs: 27,
    waterRuntimeVisibleNifs: 0,
    waterRuntimeWired: false,
    waterCensusService: { nodes: 22, paths: 4 },
    waterCensusWeb: { nodes: 22, paths: 4 },
    waterCensusSharedNodes: 22,
    waterCensusLegacyRawRowDirect: { nodes: 43, paths: 8 },
    waterCensusLegacyVsReverseSharedNodes: 0,
    waterCensusStaticReconciled: true,
    sceneEnvironmentChecked: 12873,
    sceneFloatingCandidates: 80,
    scenePenetrationCandidates: 3986,
    npcOver10: 1056,
    patrolOver10: 4,
    spawnGroupsCompared: 16364,
    spawnWithin1: 14616,
    spawnOver100: 272,
    spawnForbiddenCenters: 43,
    spawnRadiusZeroGroups: 4035,
    duplicateSpawnClusters: 7,
    issueCount: 17,
    openIssueCount: 14,
  });
  assert.equal(current.zones.length, 17);
  assert.equal(current.terrain.summary.totalForbiddenActual, 14_713_287);
  assert.equal(current.terrain.summary.allSpacing5125, true);
  assert.equal(current.terrain.summary.allFileLengthsValid, true);
  assert.equal(current.terrain.summary.allFileHashesMatchMetadata, true);
  assert.equal(current.mapAndSeams.summary.sourceMedianMismatchRatio, 1.39);
  assert.equal(current.mapAndSeams.summary.sourceMaximumMismatchRatio, 21.95);
});

test('W011 地形黄金样本、水面 census 与场景诊断使用实时结果', () => {
  const current = report();
  assert.deepEqual(
    current.terrain.goldenSamples.map((sample) => [
      sample.x,
      sample.y,
      sample.raw,
      sample.z,
    ]),
    [
      [8322.919922, 13434.7, 10145.074677167708, 7.253733858385],
      [8279.465039, 13380.35, 10106.67253184348, 5.333626592174],
      [4831.95, 13342.5, 9408.449536, -29.5775232],
    ],
  );
  const waterCensus = current.water.tinfoWaterCensus;
  const liveCensus = waterCensus.liveRecomputed;
  assert.equal(waterCensus.archivedEvidenceMatchesLive, true);
  assert.deepEqual(waterCensus.archivedMatches, {
    e116ReverseRowCensus: true,
    e94LegacyRawRowDirectCensus: true,
    e94CurrentWebBaseline: true,
  });
  assert.equal(liveCensus.service.nodeCount, 22);
  assert.equal(liveCensus.service.pathCount, 4);
  assert.equal(liveCensus.web.nodeCount, 22);
  assert.equal(liveCensus.web.pathCount, 4);
  assert.deepEqual(
    liveCensus.service.zones,
    [199, 399],
  );
  assert.deepEqual(
    liveCensus.web.zones,
    [199, 399],
  );
  assert.equal(liveCensus.sharedNodes, 22);
  assert.equal(liveCensus.serviceVsWebExactMatch, true);
  assert.deepEqual(
    liveCensus.serviceWaterNodeKeys,
    liveCensus.webWaterNodeKeys,
  );
  assert.equal(new Set(liveCensus.serviceWaterNodeKeys).size, 22);
  assert.equal(liveCensus.legacyRawRowDirect.nodeCount, 43);
  assert.equal(liveCensus.legacyRawRowDirect.pathCount, 8);
  assert.deepEqual(
    liveCensus.legacyRawRowDirect.zones,
    [399, 599],
  );
  assert.equal(liveCensus.legacyVsReverseSharedNodes, 0);
  assert.equal(liveCensus.legacyClassificationInvalidatedByE103, true);
  assert.equal(
    liveCensus.comparisonStatus,
    'static-census-reconciled-runtime-open',
  );
  assert.equal(
    current.water.status,
    'placement-manifest-only-runtime-unwired',
  );
  assert.deepEqual(current.water.runtimeIntegration, {
    rendererWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
  });
  assert.match(
    waterCensus.e103RuntimeBoundary.runtimeDisposition,
    /runtime swimming, north-south axis and server movement remain unobserved/,
  );
  assert.equal(
    current.issues.find((issue) => issue.id === 'W011-I09').status,
    'open-runtime-gap',
  );
  assert.equal(
    current.issues.find((issue) => issue.id === 'W011-I10').status,
    'closed-static-census-reconciled-runtime-open',
  );
  assert.deepEqual(current.sceneGrounding.summary, {
    zones: 6,
    zoneErrorCount: 0,
    environmentChecked: 12873,
    environmentUnresolved: 0,
    bridgeRelated: 52,
    bridgeCandidates: 52,
    floatingCandidates: 80,
    terrainPenetrationCandidates: 3986,
    boundsOverlapCandidates: 609,
    npcGroupsCompared: 15075,
    npcActiveGroups: 13870,
    npcOver10: 1056,
    patrolPaths: 126,
    patrolNodes: 1310,
    patrolOver10: 4,
    waterNifInstances: 35,
    waterShapes: 232,
    waterSampledVertices: 46518,
    waterTerrainIntersectionCandidates: 166,
    waterTerrainPenetrationCandidates: 170,
  });
  const expectedNpcMaxima = {
    199: 806.3257,
    299: 422.1791,
    399: 127.852,
    499: 189.101,
    599: 132.1689,
  };
  for (const [zoneId, expected] of Object.entries(expectedNpcMaxima)) {
    assert.equal(
      current.sceneGrounding.perZone[zoneId].npcs.maxAbsoluteDelta,
      expected,
    );
  }
});

test('W011 传送 120↔199 异常、票券强制执行与组合区 18 单位出口带保持显式', () => {
  const current = report();
  const outbound = current.portals.anomalies['120->199'];
  assert.equal(outbound.zpid, 36);
  assert.equal(outbound.rawTriggerBoxInsideSource, false);
  assert.deepEqual(outbound.rawTriggerBoxOriginalLocal, {
    min: { x: 511.750098, y: -261.000437 },
    max: { x: 579.9, y: 103.999563 },
  });
  assert.deepEqual(outbound.triggerBox, {
    min: { x: 511.75, y: 0 },
    max: { x: 579.9, y: 104 },
  });
  assert.deepEqual(outbound.triggerBoxClampDelta, {
    min: { x: 0, y: 261.000437 },
    max: { x: 0, y: 0 },
  });
  assert.deepEqual(outbound.projectionMetadata, {
    present: true,
    originalLocalMatches: true,
    adjustedMatches: true,
    clampDeltaMatches: true,
  });
  assert.deepEqual(outbound.rawProjectedArrivalLocal, {
    x: 6968.425049,
    y: 15837.601563,
  });

  const inbound = current.portals.anomalies['199->120'];
  assert.equal(inbound.zpid, 35);
  assert.equal(inbound.rawTriggerBoxInsideSource, true);
  assert.equal(inbound.rawProjectedArrivalInsideTarget, false);
  assert.deepEqual(inbound.rawProjectedArrivalLocal, {
    x: 470.624976,
    y: -78.500437,
  });
  assert.equal(inbound.triggerBoxClamped, false);
  assert.equal(inbound.projectionMetadata.adjustedMatches, true);

  const combined = current.portals.directions.filter(
    (direction) => direction.relation === 'combined-zone-mapping',
  );
  assert.equal(combined.length, 2);
  for (const direction of combined) {
    assert.equal(direction.rawTriggerBoxOriginalLocal, null);
    assert.equal(direction.triggerBoxClamped, null);
    assert.equal(direction.triggerBoxClampDelta, null);
    assert.deepEqual(direction.projectionMetadata, {
      present: true,
      originalLocalMatches: true,
      adjustedMatches: true,
      clampDeltaMatches: true,
    });
  }
  assert.deepEqual(
    current.portals.runtimePolicies.combinedZone499410
      .portalTriggerBoxCountsByZone,
    { 499: [1], 410: [4] },
  );
  assert.deepEqual(
    current.portals.runtimePolicies.ticketDirections.map(
      (direction) => [
        direction.directionId,
        direction.zpid,
        direction.needItemId,
        direction.needItemType,
        direction.runtimePolicy,
      ],
    ),
    [
      ['199->599', 112, 2031, 2, TICKET_RUNTIME_POLICY],
      ['599->199', 111, 2030, 2, TICKET_RUNTIME_POLICY],
    ],
  );
  assert.equal(
    current.portals.runtimePolicies.ticketRuntimePolicy,
    TICKET_RUNTIME_POLICY,
  );
  assert.equal(
    current.portals.runtimePolicies.ticketRuntimeSource,
    TICKET_RUNTIME_SOURCE,
  );
  assert.equal(
    current.portals.runtimePolicies.ticketRuntimeEnforcementObserved,
    true,
  );
  assert.equal(
    current.portals.runtimePolicies.evidenceLevel,
    'B-runtime-source-audited',
  );
  assert.equal(
    TICKET_RUNTIME_POLICY,
    'server-zoning-point-enforce-and-consume-ticket-v1',
  );
  assert.equal(
    TICKET_RUNTIME_SOURCE,
    'server-do_spawn_enter_newzone+perform_localspawn+web-handoff-adaptation',
  );
  assert.equal(
    current.portals.runtimePolicies.cooldown.webObservedMilliseconds,
    null,
  );
  assert.equal(
    current.portals.runtimePolicies.cooldown.timedCooldownPresent,
    false,
  );
  assert.equal(
    current.portals.runtimePolicies.cooldown.inFlightLock,
    'connection.translocate',
  );
  assert.equal(
    current.portals.runtimePolicies.cooldown.inFlightErrorCode,
    'TRAVEL_IN_FLIGHT',
  );
  assert.equal(
    current.portals.runtimePolicies.cooldown.divergence,
    'none: timed cooldown removed; translocate in-flight lock enforced',
  );
  assert.equal(
    current.portals.runtimePolicies.combinedZone499410.bandWorldUnits,
    COMBINED_ZONE_EXIT_BAND,
  );
  assert.equal(
    current.portals.runtimePolicies.combinedZone499410.bandSource,
    COMBINED_ZONE_EXIT_BAND_SOURCE,
  );
  assert.equal(
    current.portals.runtimePolicies.combinedZone499410.evidenceLevel,
    'B-web-adaptation',
  );
  assert.equal(COMBINED_ZONE_EXIT_BAND, 18);
  assert.equal(COMBINED_ZONE_EXIT_BAND_SOURCE, 'web-adaptation-character-radius');
  assert.match(
    current.portals.runtimePolicies.combinedZone499410.note,
    /four 18-unit \(web-adaptation-character-radius\) exit bands/,
  );

  const issue03 = current.issues.find((issue) => issue.id === 'W011-I03');
  const issue04 = current.issues.find((issue) => issue.id === 'W011-I04');
  const issue05 = current.issues.find((issue) => issue.id === 'W011-I05');
  assert.equal(issue03.status, 'closed-runtime-policy-aligned');
  assert.equal(issue03.grade, 'A-metadata/B-runtime-source');
  assert.match(issue03.evidence, /Web enforces and consumes via/);
  assert.equal(issue04.status, 'closed-no-timed-cooldown');
  assert.equal(issue04.grade, 'A-original/B-runtime-source');
  assert.match(issue04.evidence, /connection\.translocate with TRAVEL_IN_FLIGHT/);
  assert.equal(issue05.status, 'open-web-adaptation');
  assert.equal(issue05.grade, 'B-web-adaptation');
  assert.match(
    issue05.evidence,
    /four 18-unit \(web-adaptation-character-radius\) exit bands/,
  );
  for (const issue of [issue03, issue04, issue05]) {
    assert.doesNotMatch(
      issue.evidence,
      /without enforcement or consumption|1500\s*ms|four 220-unit/u,
    );
  }
  assert.equal(
    current.evidenceGrades.B.includes(
      'base-map mosaic and 220-unit seam blend',
    ),
    true,
  );
  assert.equal(
    current.evidenceGrades.B.includes(
      '18-unit character-radius Web membership adaptation for split 499/410 worlds',
    ),
    true,
  );
  assert.equal(
    current.evidenceGrades.B.some((entry) => (
      entry === 'combined 499/410 membership gate approximation'
    )),
    false,
  );
  assert.equal(
    current.evidenceGrades.D.includes(
      'cross-process travel retry/timeout and browser end-to-end acceptance',
    ),
    true,
  );
  assert.equal(
    current.evidenceGrades.D.some((entry) => (
      entry === 'ticket enforcement/consumption and timed cooldown policy'
    )),
    false,
  );

  const realtimeSource = fs.readFileSync(
    path.join(projectRoot, 'src', 'realtime.js'),
    'utf8',
  );
  assert.equal(realtimeSource.includes('lastTravelAt'), false);
  assert.equal(realtimeSource.includes('TRAVEL_COOLDOWN'), false);
  assert.equal(realtimeSource.includes('TRAVEL_IN_FLIGHT'), true);
  assert.equal(
    realtimeSource.includes('connection.translocate !== null'),
    true,
  );
  assert.equal(
    realtimeSource.includes('connection.translocate !== undefined'),
    true,
  );
  assert.equal(realtimeSource.includes('evaluateTravelTicket('), true);
  assert.equal(realtimeSource.includes('this.db.consumeInventoryItem('), true);
});

test('W011 SpawnGroup 落点、禁止中心与重复簇保持可复核', () => {
  const current = report();
  assert.equal(current.spawnAlignment.summary.groups, 16_629);
  assert.equal(current.spawnAlignment.summary.noTerrainZoneIds.join(','), '120,220,320,520');
  assert.equal(current.spawnAlignment.summary.groupsWithoutTerrain, 265);
  assert.equal(current.spawnAlignment.forbiddenCenterGroups.length, 43);
  assert.deepEqual(
    current.spawnAlignment.duplicateClusters.map((cluster) => ({
      zoneId: cluster.zoneId,
      x: cluster.x,
      y: cluster.y,
      count: cluster.count,
      groupIds: cluster.groupIds,
      radii: cluster.radii,
    })),
    [
      {
        zoneId: '131',
        x: 2492.93,
        y: 2269.199,
        count: 4,
        groupIds: [1310001, 1310002, 1310003, 1310517],
        radii: [0],
      },
      {
        zoneId: '299',
        x: 4123.075,
        y: 8338.58,
        count: 2,
        groupIds: [2990210, 2990211],
        radii: [100],
      },
      {
        zoneId: '499',
        x: 7679.7,
        y: 6255.6,
        count: 2,
        groupIds: [4991499, 4991500],
        radii: [300],
      },
      {
        zoneId: '499',
        x: 22371.1,
        y: 8891.1,
        count: 2,
        groupIds: [4994220, 4994221],
        radii: [50],
      },
      {
        zoneId: '499',
        x: 22657,
        y: 9137.5,
        count: 2,
        groupIds: [4994227, 4994228],
        radii: [50],
      },
      {
        zoneId: '499',
        x: 22860.6,
        y: 9050.1,
        count: 2,
        groupIds: [4994045, 4994046],
        radii: [50],
      },
      {
        zoneId: '499',
        x: 22931.301,
        y: 15036.801,
        count: 2,
        groupIds: [4993388, 4993389],
        radii: [300],
      },
    ],
  );
  const topOutlier = current.spawnAlignment.topOutliers[0];
  assert.equal(topOutlier.zoneId, '199');
  assert.equal(topOutlier.groupId, 1991328);
  assert.ok(Math.abs(topOutlier.absoluteDelta - 806.325718) < 1e-6);
});

test('W011 冻结前后快照仅新增 portal 投影元数据而不改变触发行为', (t) => {
  const beforePath = path.join(outputDirectory, 'baseline-before.json');
  const afterPath = path.join(outputDirectory, 'baseline-after.json');
  if (!fs.existsSync(beforePath) || !fs.existsSync(afterPath)) {
    t.skip('缺少 baseline-before/after 快照');
    return;
  }
  const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
  const after = JSON.parse(fs.readFileSync(afterPath, 'utf8'));
  assert.equal(before.summary.portalProjectionMetadataDirections, 0);
  assert.equal(after.summary.portalProjectionMetadataDirections, 36);
  for (const directionId of ['120->199', '199->120']) {
    const beforeDirection = before.portals.directions.find(
      (direction) => direction.directionId === directionId,
    );
    const afterDirection = after.portals.directions.find(
      (direction) => direction.directionId === directionId,
    );
    assert.deepEqual(
      afterDirection.triggerBox,
      beforeDirection.triggerBox,
    );
    assert.deepEqual(
      afterDirection.rawTriggerBoxOriginalLocal,
      beforeDirection.rawTriggerBoxOriginalLocal,
    );
    assert.equal(beforeDirection.projectionMetadata.present, false);
    assert.equal(afterDirection.projectionMetadata.present, true);
  }
  assert.equal(
    before.issues.find((issue) => issue.id === 'W011-I01').status,
    'open-silent-clamp',
  );
  assert.equal(
    after.issues.find((issue) => issue.id === 'W011-I01').status,
    'metadata-preserved-runtime-behavior-unchanged',
  );
});

test('W011 只读回读与 Markdown 产物逐字节一致', () => {
  const current = report();
  const serialized = serializeWorldIntegrityReport(current);
  const markdown = renderWorldIntegrityMarkdown(current);
  assert.ok(serialized.endsWith('\n'));
  assert.ok(markdown.endsWith('\n'));
  assert.equal(fs.readFileSync(WORLD_QA_JSON_PATH, 'utf8'), serialized);
  assert.equal(fs.readFileSync(WORLD_QA_MARKDOWN_PATH, 'utf8'), markdown);
  assert.match(markdown, /W011 全 Zone 地图、地形、接缝、水体与落点 QA 基线/);
  assert.match(markdown, /22\/4 vs 22\/4，共享 22/);
  assert.match(markdown, /节点集合完全一致 true/);
  assert.match(markdown, /历史 E94 raw-row direct：43 节点\/8 路径/);
  assert.match(markdown, /E103 判定分类失效：true/);
  assert.match(markdown, /metadata-preserved-runtime-behavior-unchanged/);
  assert.match(markdown, /运行态强制\/消耗观测为 `true`/);
  assert.match(
    markdown,
    /Web 计时冷却 `none`；在途锁 `connection\.translocate`（`TRAVEL_IN_FLIGHT`）/,
  );
  assert.match(
    markdown,
    /410 四向 18 单位（web-adaptation-character-radius）出口带/,
  );
  assert.doesNotMatch(
    markdown,
    /1500ms|temporary runtime policy|显式组合区近似|four 220-unit/u,
  );
  assert.doesNotMatch(serialized, /new Date\(\)/);
});
