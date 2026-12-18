import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  AUDIT_ID,
  AUDIT_SCHEMA,
  CHUNK_GRID_ORIGIN,
  CHUNK_WORLD_SIZE,
  PARENT_REGION_DEFINITIONS,
  REGION_AREA_PER_CHUNK,
  THIRTY_REGION_IDS,
  THIRTY_REGION_PARENT_BY_ZONE,
  TWO_LAYER_IDENTITY_CONTRACT,
  buildAuditReport,
  parseClientZonesText,
  renderMarkdown,
  resolveClientSelectorZoneId,
  resolveRegionGraphComponents,
  resolveServerPositionZoneId,
  resolveServerSplitZoneId,
} from '../scripts/audit-zone-authority-drift.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDirectory, '..');
const repoRoot = path.dirname(projectRoot);
const outputDirectory = path.join(projectRoot, 'output', 'forward-rf-w015-zone-drift');
const jsonPath = path.join(outputDirectory, 'zone-authority-drift.json');
const markdownPath = path.join(outputDirectory, 'zone-authority-drift.md');

const report = buildAuditReport({ projectRoot, repoRoot });
const persistedReport = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const persistedMarkdown = fs.readFileSync(markdownPath, 'utf8');
const failureMarker = '[RF-W015 EXPECTED FAILURE]';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function inputByPath(relativePath) {
  return report.inputs.find((input) => input.path === relativePath);
}

function probeById(id) {
  return report.serverAuthority.probes.find((probe) => probe.id === id);
}

function fixtureById(id) {
  return report.webModel.expectedFailureFixtures.find((fixture) => fixture.id === id);
}

function assertExpectedModeledDrift(fixtureId, checkName) {
  const fixture = fixtureById(fixtureId);
  assert.ok(fixture, `缺少夹具 ${fixtureId}`);
  assert.equal(fixture.marker, failureMarker);
  assert.equal(
    report.webModel.checks[checkName],
    true,
    `${failureMarker} ${fixtureId}: ${fixture.condition}; observed=${JSON.stringify(fixture.observed)}`,
  );
}

test('W015 报告产物、输入身份与确定性渲染一致', () => {
  assert.equal(AUDIT_ID, 'RF-W015');
  assert.equal(AUDIT_SCHEMA, 1);
  assert.equal(CHUNK_WORLD_SIZE, 500);
  assert.equal(CHUNK_GRID_ORIGIN, 1000);
  assert.equal(REGION_AREA_PER_CHUNK, 250_000);
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.auditId, 'RF-W015');
  assert.equal(report.metadata.baselineCommit, 'd7cd9cbb24c5b2407d151fe8c04c54264a37b3a8');
  assert.equal(report.metadata.auditedHead, '770f2bc4b493a6ee05581f1f30ce3a4fd852d645');
  assert.equal(report.metadata.productionMappingModified, false);
  assert.deepEqual(persistedReport, report);
  assert.equal(persistedMarkdown, `${renderMarkdown(report)}\n`);

  assert.ok(report.inputs.length >= 25);
  assert.equal(
    new Set(report.inputs.map((input) => input.path)).size,
    report.inputs.length,
  );
  for (const input of report.inputs) {
    assert.ok(input.role, `${input.path} 缺少 role`);
    assert.match(input.sha256, /^[a-f0-9]{64}$/);
    assert.ok(input.bytes > 0);
    const sourceBytes = fs.readFileSync(path.join(repoRoot, input.path));
    assert.equal(input.bytes, sourceBytes.length, input.path);
    assert.equal(input.sha256, sha256(sourceBytes), input.path);
  }
  assert.equal(
    inputByPath(
      'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json',
    ).role,
    'e80-base-map-paths-and-zone599-report',
  );
  assert.equal(
    inputByPath('gayax-web/imports/gayax-client-terrain.json').role,
    'web-imported-client-terrain',
  );
});

test('W015 纯函数复现服务端、客户端与图组件规则', () => {
  const serverRows = [
    {
      zoneId: 410,
      type: 0,
      bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    },
    {
      zoneId: 420,
      type: 5,
      bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    },
    {
      zoneId: 499,
      type: 0,
      bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    },
  ];
  assert.equal(resolveServerSplitZoneId(serverRows, 499, 10, 10), 410);
  assert.equal(resolveServerSplitZoneId(serverRows, 499, -1, 0), 499);
  assert.equal(resolveServerPositionZoneId(serverRows, 499, 10, 10), 410);
  assert.equal(resolveServerPositionZoneId(serverRows, 499, -1, 0), 499);
  assert.equal(resolveServerPositionZoneId(serverRows, 420, 5, 5), 420);

  const clientRows = [
    {
      id: 410,
      runtimeFlags: 2,
      xMin: 0,
      yMin: 0,
      xMaxExclusive: 10,
      yMaxExclusive: 10,
    },
    {
      id: 420,
      runtimeFlags: 0,
      xMin: 0,
      yMin: 0,
      xMaxExclusive: 10,
      yMaxExclusive: 10,
    },
  ];
  assert.equal(resolveClientSelectorZoneId(clientRows, 9, 9), 410);
  assert.equal(resolveClientSelectorZoneId(clientRows, 10, 9), 0);
  assert.deepEqual(
    resolveRegionGraphComponents(
      [1, 2, 3, 4],
      [
        { ZoneID: 1, ToZoneID: 2 },
        { ZoneID: 2, ToZoneID: 3 },
      ],
    ),
    [[1, 2, 3], [4]],
  );
  assert.deepEqual(
    resolveRegionGraphComponents([1, 2, 3, 4], [{ ZoneID: 1, ToZoneID: 2 }]),
    [[1, 2], [3], [4]],
  );

  const zonesText = fs.readFileSync(
    path.join(repoRoot, 'gayax-web/imports/gayax-client/lang/936/zones.txt'),
  );
  const records = parseClientZonesText(zonesText);
  assert.equal(records.length, 49);
  assert.equal(records.filter((record) => (record.runtimeFlags & 2) !== 0).length, 36);
  assert.equal(records.filter((record) => (record.runtimeFlags & 4) !== 0).length, 46);
  assert.deepEqual(
    {
      order: records[48].order,
      id: records[48].id,
      xMin: records[48].xMin,
      yMin: records[48].yMin,
      width: records[48].width,
      height: records[48].height,
      runtimeFlags: records[48].runtimeFlags,
    },
    {
      order: 48,
      id: 599,
      xMin: 960,
      yMin: 1006,
      width: 20,
      height: 20,
      runtimeFlags: 6,
    },
  );
});

test('W015 ZoneData 物理序、运行时序与 410/420 阴影关系闭合', () => {
  const zoneData = report.serverAuthority.zoneData;
  assert.equal(zoneData.table.physicalRowCount, 55);
  assert.equal(zoneData.table.activeRowCount, 55);
  assert.equal(zoneData.table.recordLength, 341);
  assert.equal(zoneData.table.columnCount, 23);
  assert.equal(zoneData.physicalOrder.length, 55);
  assert.equal(zoneData.runtimeOrder.length, 55);
  assert.deepEqual(
    [...zoneData.runtimeOrder].sort((left, right) => left - right),
    zoneData.runtimeOrder,
  );
  assert.equal(zoneData.physicalRuntimeDiffer, true);
  assert.deepEqual(zoneData.positions[410], {
    physicalRowOneBased: 42,
    runtimeRowOneBased: 47,
  });
  assert.deepEqual(zoneData.positions[420], {
    physicalRowOneBased: 27,
    runtimeRowOneBased: 48,
  });
  assert.ok(
    zoneData.positions[410].physicalRowOneBased
      > zoneData.positions[420].physicalRowOneBased,
  );
  assert.ok(
    zoneData.positions[410].runtimeRowOneBased
      < zoneData.positions[420].runtimeRowOneBased,
  );

  const shadow = report.zoningPoints.zone410420Shadow;
  assert.equal(shadow.boundsEqual, true);
  assert.equal(shadow.type410, 0);
  assert.equal(shadow.type420, 5);
  assert.equal(shadow.runtimeOrder410Before420, true);
  assert.equal(shadow.split499CenterResult, 410);
  assert.equal(report.serverAuthority.directCalls.split419Center, 410);
  assert.equal(report.serverAuthority.directCalls.position420Center, 420);
  assert.equal(report.serverAuthority.directCalls.split599OutOfBoundsMarket, 520);
  assert.equal(report.serverAuthority.directCalls.position599OutOfBoundsMarket, 520);

  const expectedMatrices = new Map([
    [199, { total: 800, covered: 550, fallback: 250, mapped: 500, unmapped: 300 }],
    [299, { total: 960, covered: 520, fallback: 440, mapped: 500, unmapped: 460 }],
    [399, { total: 800, covered: 500, fallback: 300, mapped: 500, unmapped: 300 }],
    [499, { total: 2200, covered: 1100, fallback: 1100, mapped: 1100, unmapped: 1100 }],
    [599, { total: 400, covered: 400, fallback: 0, mapped: 400, unmapped: 0 }],
  ]);
  assert.deepEqual(
    report.serverAuthority.parentMatrices.map((matrix) => matrix.parentZoneId),
    [...expectedMatrices.keys()],
  );
  for (const matrix of report.serverAuthority.parentMatrices) {
    const expected = expectedMatrices.get(matrix.parentZoneId);
    assert.equal(matrix.totalChunks, expected.total);
    assert.equal(matrix.serverSplit.coveredChildChunks, expected.covered);
    assert.equal(matrix.serverSplit.fallbackToParentChunks, expected.fallback);
    assert.equal(matrix.serverPosition.equalsSplit, true);
    assert.equal(matrix.clientSelector.mappedChunks, expected.mapped);
    assert.equal(matrix.clientSelector.unmappedChunks, expected.unmapped);
  }
  assert.equal(
    report.serverAuthority.parentMatrices
      .find((matrix) => matrix.parentZoneId === 499)
      .serverSplit.counts[410],
    100,
  );
  for (const check of Object.values(report.serverAuthority.combinedZoneChecks)) {
    assert.equal(check.actual, check.expected);
  }
});

test('W015 49 Zone 清单、30 region 层级与父区聚合闭合', () => {
  const inventory = report.zoneInventory;
  assert.equal(inventory.total, 49);
  assert.deepEqual(inventory.counts, {
    activePlayable: 17,
    legacyRegionInactive: 29,
    serverOnlyMarketOverlay: 1,
    clientNameOnly: 2,
  });
  assert.equal(
    Object.values(inventory.counts).reduce((sum, count) => sum + count, 0),
    49,
  );
  assert.deepEqual(inventory.activeRegionIntersection, [410]);
  assert.deepEqual(inventory.zoneDataWithoutClientMetadata, [3, 4, 5, 6, 7, 8, 99, 205]);
  assert.deepEqual(inventory.clientMetadataWithoutZoneData, [1, 107]);
  assert.equal(inventory.entries.length, 49);

  assert.equal(THIRTY_REGION_IDS.length, 30);
  assert.equal(new Set(THIRTY_REGION_IDS).size, 30);
  assert.equal(PARENT_REGION_DEFINITIONS.length, 5);
  for (const definition of PARENT_REGION_DEFINITIONS) {
    for (const zoneId of definition.memberZoneIds) {
      assert.equal(THIRTY_REGION_PARENT_BY_ZONE[zoneId], definition.parentZoneId);
    }
  }

  const hierarchy = report.regionHierarchy;
  assert.equal(hierarchy.regionCount, 30);
  assert.equal(hierarchy.parentCount, 5);
  const regions = new Map(hierarchy.regions.map((region) => [region.parentZoneId, region]));
  assert.equal(regions.get(199).parentArea, 200_000_000);
  assert.equal(regions.get(199).memberAreaSum, 125_000_000);
  assert.equal(regions.get(199).coverageRatio, 0.625);
  assert.equal(regions.get(299).parentArea, 240_000_000);
  assert.ok(Math.abs(regions.get(299).coverageRatio - (125_000_000 / 240_000_000)) < 1e-12);
  assert.equal(regions.get(399).parentArea, 200_000_000);
  assert.equal(regions.get(499).parentArea, 550_000_000);
  assert.equal(regions.get(499).memberAreaSum, 275_000_000);
  assert.equal(regions.get(499).coverageRatio, 0.5);
  assert.equal(regions.get(599).coverageRatio, 1);
  for (const region of hierarchy.regions) {
    assert.equal(region.allMembersInsideParent, true);
    assert.equal(region.memberCount, region.memberZoneIds.length);
  }
});

test('W015 客户端 zones.txt 与 599 Y+10 投影逐 chunk 复算', () => {
  const projection = report.clientProjection;
  assert.equal(projection.recordCount, 49);
  assert.equal(projection.bit1PassCount, 36);
  assert.equal(projection.bit2PassCount, 46);
  assert.equal(projection.archivedReportChecks.recordCount, 49);
  assert.equal(projection.archivedReportChecks.bit1PassCount, 36);
  assert.equal(projection.archivedReportChecks.checks.legacyRectanglesMatch, 30);
  for (const [name, value] of Object.entries(projection.archivedReportChecks.checks)) {
    if (name === 'legacyRectanglesMatch') continue;
    assert.equal(value, true);
  }
  assert.equal(projection.selectorRules.parentBoundsGate, false);

  const shift = projection.yShift599;
  assert.deepEqual(shift.declaredRect, {
    xMin: 960,
    yMin: 1006,
    width: 20,
    height: 20,
  });
  assert.deepEqual(shift.expectedRect, {
    xMin: 960,
    yMin: 996,
    width: 20,
    height: 20,
  });
  assert.equal(shift.yShiftChunks, 10);
  assert.equal(shift.overlapChunks, 200);
  assert.equal(shift.outsideDeclaredBoundsChunks, 200);
  assert.deepEqual(shift.outsideYRange, { min: 1016, maxInclusive: 1025 });
  assert.deepEqual(shift.declaredRectMappedCounts, { 500: 100, 501: 100, 599: 200 });
  assert.deepEqual(shift.expectedRectMappedCounts, {
    500: 100,
    501: 100,
    502: 100,
    503: 100,
  });
  assert.equal(shift.targetWinsInDeclaredRect, 200);
  assert.equal(shift.targetWinsInsideTrueBounds, 0);

  assert.equal(probeById('zone-499-center-maps-410').serverSplitZoneId, 410);
  assert.equal(probeById('zone-499-center-maps-410').serverPositionZoneId, 410);
  assert.equal(probeById('zone-499-center-maps-410').clientSelectorZoneId, 410);
  assert.equal(probeById('zone-199-uncovered-band-maps-131').serverSplitZoneId, 131);
  assert.equal(probeById('zone-299-uncovered-band-maps-221').serverSplitZoneId, 221);
  assert.deepEqual(
    {
      split: probeById('zpid-106-110-center-maps-501').serverSplitZoneId,
      position: probeById('zpid-106-110-center-maps-501').serverPositionZoneId,
      client: probeById('zpid-106-110-center-maps-501').clientSelectorZoneId,
    },
    { split: 501, position: 501, client: 501 },
  );
  assert.deepEqual(
    {
      split: probeById('zone-599-external-point-leaks-520').serverSplitZoneId,
      position: probeById('zone-599-external-point-leaks-520').serverPositionZoneId,
      client: probeById('zone-599-external-point-leaks-520').clientSelectorZoneId,
    },
    { split: 520, position: 520, client: 0 },
  );
  assert.deepEqual(
    {
      split: probeById('zone-599-shifted-outside-bound-point').serverSplitZoneId,
      position: probeById('zone-599-shifted-outside-bound-point').serverPositionZoneId,
      client: probeById('zone-599-shifted-outside-bound-point').clientSelectorZoneId,
    },
    { split: 599, position: 599, client: 599 },
  );
  assert.deepEqual(
    {
      split: probeById('zone-420-type-gate').serverSplitZoneId,
      position: probeById('zone-420-type-gate').serverPositionZoneId,
      client: probeById('zone-420-type-gate').clientSelectorZoneId,
    },
    { split: 410, position: 420, client: 410 },
  );
});

test('W015 42 Portal 与 5 CreateLocation 原始覆盖边界闭合', () => {
  const portal = report.portalsAndCreateLocations;
  assert.equal(portal.rawPortalRowCount, 42);
  assert.equal(portal.contentPortalRowCount, 42);
  assert.equal(portal.rawPortalIds.length, 42);
  assert.equal(portal.contentPortalIds.length, 42);
  assert.equal(portal.portalIdSetsEqual, true);
  assert.equal(portal.regionPortalRowCount, 39);
  assert.equal(portal.regionsWithPortalCount, 22);
  assert.equal(portal.regionsWithPortalIds.length, 22);
  assert.deepEqual(portal.regionsWithoutPortalIds, [200, 300, 400, 410, 500, 501, 502, 503]);

  assert.equal(portal.webConsumedPortalRowCount, portal.webConsumedPortalIds.length);
  assert.equal(new Set(portal.webConsumedPortalIds).size, portal.webConsumedPortalIds.length);
  assert.ok(portal.webConsumedPortalIds.every((id) => portal.rawPortalIds.includes(id)));
  assert.ok(
    portal.webConsumedRegionPortalIds.every((id) => portal.rawPortalIds.includes(id)),
  );
  assert.ok(
    portal.webConsumedNonRegionPortalIds.every((id) => portal.rawPortalIds.includes(id)),
  );
  assert.equal(
    portal.webUnusedRegionPortalRowCount,
    portal.regionPortalRowCount - portal.webConsumedRegionPortalIds.length,
  );

  assert.equal(portal.createLocationCount, 5);
  assert.deepEqual(
    portal.createLocations.map((location) => [location.id, location.zoneId, location.parentZoneId]),
    [
      [1, 101, 199],
      [2, 102, 199],
      [3, 201, 299],
      [4, 204, 299],
      [5, 301, 399],
    ],
  );
  assert.equal(
    portal.webUnusedCreateLocationIds.length,
    portal.createLocationCount - portal.webConsumedCreateLocationIds.length,
  );
});

test('W015 110/62/30/7 ZoningPoint 子图、方向与共框风险闭合', () => {
  const zoningPoints = report.zoningPoints;
  assert.equal(zoningPoints.rawRecordCount, 110);
  assert.equal(zoningPoints.rawPhysicalRowCount, 110);
  assert.equal(zoningPoints.recordLength, 63);
  assert.equal(zoningPoints.fieldCount, 17);
  assert.equal(zoningPoints.recordSha256VerifiedCount, 110);
  assert.equal(zoningPoints.allRecordHashesValid, true);
  assert.equal(zoningPoints.selectedRegionRowCount, 62);
  assert.equal(zoningPoints.uniqueRegionPairCount, 30);
  assert.deepEqual(zoningPoints.rowsPerPairDistribution, { 2: 28, 3: 2 });
  assert.equal(zoningPoints.regionComponentCount, 7);
  assert.deepEqual(zoningPoints.regionComponents, [
    [100, 101, 102, 103, 104],
    [200, 204],
    [201],
    [202],
    [203],
    [300, 301, 302, 303, 304, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410],
    [500, 501, 502, 503],
  ]);
  assert.equal(zoningPoints.directionalAudit.triggerCenterInTargetCount, 60);
  assert.equal(zoningPoints.directionalAudit.triggerCenterInSourceOnlyCount, 2);
  assert.deepEqual(zoningPoints.directionalAudit.sourceOnlyZpids, [105, 110]);
  assert.equal(zoningPoints.directionalAudit.triggerCenterInNeitherZoneCount, 0);
  assert.equal(zoningPoints.directionalAudit.dxZeroCount, 62);
  assert.equal(zoningPoints.directionalAudit.dyZeroCount, 62);
  assert.equal(zoningPoints.directionalAudit.needItemZeroCount, 62);
  assert.deepEqual(zoningPoints.directionalAudit.dzValues, [0, 50]);
  assert.deepEqual(zoningPoints.crossParentRows, [
    { zpid: 77, fromZoneId: 408, toZoneId: 300 },
    { zpid: 78, fromZoneId: 300, toZoneId: 408 },
  ]);
  assert.equal(zoningPoints.remainingRowCount, 48);
  assert.equal(zoningPoints.remainingActiveDirectRowCount, 34);
  assert.equal(zoningPoints.remainingActiveDirectPairCount, 17);
  assert.equal(zoningPoints.remainingInactiveZoneRowCount, 14);
  assert.deepEqual(zoningPoints.remainingInactiveZoneIds, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(zoningPoints.rowsTouching420, 0);

  const overlap = zoningPoints.overlapRisk;
  assert.equal(overlap.exactTriggerBoxMatch, true);
  assert.deepEqual(overlap.zpid106, {
    fromZoneId: 599,
    toZoneId: 520,
    triggerBox: { xMin: -12426, yMin: 3824, xMax: -12301, yMax: 3949 },
    priority: 1,
  });
  assert.deepEqual(overlap.zpid110, {
    fromZoneId: 501,
    toZoneId: 503,
    triggerBox: { xMin: -12426, yMin: 3824, xMax: -12301, yMax: 3949 },
    priority: 2,
  });
});

test('W015 499 补齐 410 的 base/environment/vegetation/scatter/detail 增量闭合', () => {
  const visual = report.visualCompositionDrift;
  const canonical = [400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410];
  assert.equal(visual.parentZoneId, 499);
  assert.deepEqual(visual.canonicalMemberZoneIds, canonical);
  assert.ok(visual.current.baseMapMembers.every((zoneId) => canonical.includes(zoneId)));
  assert.ok(
    visual.current.environmentComposition.every((zoneId) => canonical.includes(zoneId)),
  );
  assert.ok(visual.current.scatterMembers.every((zoneId) => canonical.includes(zoneId)));
  assert.deepEqual(visual.with410.baseMapMembers, canonical);
  assert.deepEqual(visual.with410.environmentComposition, canonical);
  assert.deepEqual(visual.with410.scatterMembers, canonical);
  assert.equal(visual.with410.baseMapLayers, 11);
  assert.equal(visual.with410.baseMapCoveredArea, 275_000_000);
  assert.equal(visual.with410.baseMapCoverageRatio, 0.5);
  assert.equal(visual.with410.environmentBuildingRecords, 171);
  assert.equal(visual.with410.vegetationRecords, 1_821);
  assert.equal(visual.with410.scatterRecords, 512);
  assert.equal(visual.with410.detail.sourceLayoutCount, 11);
  assert.equal(visual.with410.detail.chunkCount, 1_100);
  assert.deepEqual(visual.with410.detail.baseDetailIds, [157]);

  assert.equal(
    visual.delta.baseMapLayers,
    visual.with410.baseMapLayers - visual.current.baseMapLayers,
  );
  assert.equal(
    visual.delta.baseMapCoveredArea,
    visual.with410.baseMapCoveredArea - visual.current.baseMapCoveredArea,
  );
  assert.equal(
    visual.delta.environmentBuildingRecords,
    visual.with410.environmentBuildingRecords - visual.current.environmentBuildingRecords,
  );
  assert.equal(
    visual.delta.vegetationRecords,
    visual.with410.vegetationRecords - visual.current.vegetationRecords,
  );
  assert.equal(
    visual.delta.scatterRecords,
    visual.with410.scatterRecords - visual.current.scatterRecords,
  );
  assert.equal(
    visual.delta.detailSourceLayouts,
    visual.with410.detail.sourceLayoutCount - visual.current.detail.sourceLayoutCount,
  );
  assert.deepEqual(visual.terrainAuthority.sourceZoneIds, canonical);
  assert.equal(visual.terrainAuthority.canonicalTerrainIncludes410, true);
  assert.equal(visual.terrainAuthority.heightExactMatch, true);
  assert.equal(visual.terrainAuthority.tinfoExactMatch, true);
});

test('W015 37 邻域、500.grs 重复层与 height 样本精确闭合', () => {
  const neighborhood = report.terrainAndNeighborhood.neighborhood37;
  assert.equal(neighborhood.tableVirtualAddress, '0x00808198');
  assert.equal(neighborhood.tableBytes, 296);
  assert.equal(
    neighborhood.tableSha256,
    'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
  );
  assert.equal(neighborhood.exactExpectedOffsets, true);
  assert.equal(neighborhood.endString, 'Data/TObjects/trees/table.txt');
  assert.equal(neighborhood.allChecksPass, true);
  assert.deepEqual(neighborhood.summary, {
    totalChunks: 5_160,
    uncoveredChunks: 2_160,
    neighborhoodRecoveredGaps: 1_054,
    allNeighborhoodEmptyGaps: 1_106,
    foreignZoneGapHits: 31,
  });
  assert.deepEqual(
    neighborhood.zones.map((zone) => [
      zone.zoneId,
      zone.totalChunks,
      zone.selfCoveredChunks,
      zone.uncoveredChunks,
      zone.neighborhoodRecoveredGaps,
      zone.allNeighborhoodEmptyGaps,
      zone.gapHitsForeignZone,
    ]),
    [
      [199, 800, 500, 300, 132, 168, 0],
      [299, 960, 500, 460, 279, 181, 31],
      [399, 800, 500, 300, 198, 102, 0],
      [499, 2200, 1100, 1100, 445, 655, 0],
      [599, 400, 400, 0, 0, 0, 0],
    ],
  );
  assert.equal(neighborhood.zones.find((zone) => zone.zoneId === 299).firstForeignGapHit.resolvedZoneId, 405);

  const height = report.terrainAndNeighborhood.heightAuthority;
  assert.equal(height.checks.allFuseHeightsExact, true);
  assert.equal(height.checks.allFuseTinfoExact, true);
  assert.equal(height.checks.sourceZoneCount, 30);
  assert.equal(height.checks.fuseTargetCount, 5);
  assert.equal(height.fuseTargets.length, 5);
  for (const fuse of height.fuseTargets) {
    assert.equal(fuse.heightExactMatch, true);
    assert.equal(fuse.tinfoExactMatch, true);
    assert.equal(fuse.heightMismatchedBytes, 0);
    assert.equal(fuse.tinfoMismatchedBytes, 0);
  }
  assert.equal(height.zone500.serverEqualsClientHExactSamples, 410_881);
  assert.equal(height.zone500.expectedSamples, 410_881);
  assert.equal(height.zone500.reportCoverage.h.presentChunks, 100);
  assert.equal(height.zone500.reportCoverage.h.outsideDeclaredBounds, 100);

  const grs500 = height.zone500Grs;
  assert.equal(grs500.archiveEntryCount, 700);
  assert.equal(grs500.layerSummary.g.totalEntries, 100);
  assert.equal(grs500.layerSummary.h.totalEntries, 200);
  assert.equal(grs500.layerSummary.lay.totalEntries, 100);
  assert.equal(grs500.layerSummary.t.totalEntries, 200);
  assert.equal(grs500.layerSummary.w.totalEntries, 100);
  for (const kind of ['h', 't']) {
    assert.equal(grs500.layerSummary[kind].inBoundsEntries, 100);
    assert.equal(grs500.layerSummary[kind].outsideDeclaredBoundsEntries, 100);
    assert.deepEqual(grs500.layerSummary[kind].inBoundsRange, {
      xMin: 960,
      xMax: 969,
      yMin: 1006,
      yMax: 1015,
    });
    assert.deepEqual(grs500.layerSummary[kind].outsideRange, {
      xMin: 960,
      xMax: 969,
      yMin: 106,
      yMax: 115,
    });
    assert.deepEqual(grs500.duplicateAudit[kind], {
      expectedPairs: 100,
      aliasYShiftChunks: -900,
      comparedPairs: 100,
      identicalPairs: 100,
      differingBytes: 0,
      allAliasesIdentical: true,
    });
  }
  assert.deepEqual(
    neighborhood.probes599.map((probe) => [
      probe.chunkX,
      probe.chunkY,
      probe.insideBounds,
      probe.selfResolvedZoneId,
      probe.targetRecordWinsAtPoint,
    ]),
    [
      [960, 996, true, 502, false],
      [960, 1005, true, 502, false],
      [960, 1006, true, 500, false],
      [960, 1016, false, 599, false],
    ],
  );
});

test('W015 base410 DDS/PNG 解码与 E80 路径证据一致', () => {
  const encoding = report.mapEncodingAndRuntimePath;
  assert.deepEqual(encoding.dimensions, { width: 1024, height: 1024 });
  assert.equal(encoding.dds.fourCC, 'DXT1');
  assert.equal(encoding.dds.mipMapCount, 11);
  assert.equal(encoding.dds.bytes, 699_192);
  assert.equal(encoding.png.sourceChannels, 3);
  assert.equal(encoding.png.hasAlphaMetadata, false);
  assert.equal(encoding.comparison.exactRgbPixels, 4_672);
  assert.equal(encoding.comparison.totalPixels, 1_048_576);
  assert.equal(encoding.comparison.exactRgbRatio, 0.00445556640625);
  assert.equal(encoding.comparison.exactRgbPercent, 0.445556640625);
  assert.ok(
    Math.abs(encoding.comparison.meanAbsoluteRgbChannelDifference - 2.530264218648275)
      < 1e-12,
  );
  assert.equal(encoding.comparison.maxAbsoluteRgbChannelDifference, 101);
  assert.equal(encoding.comparison.alphaAbsoluteDifferenceSum, 0);
  assert.equal(encoding.comparison.maxAlphaDifference, 0);

  const runtimePath = encoding.runtimePath;
  assert.equal(runtimePath.pathEvidenceComplete, true);
  assert.equal(runtimePath.originalDiskPath, 'Data/zone/map/base%03d.dds');
  assert.deepEqual(runtimePath.originalDiskFileOffsets, ['0x00408cc8']);
  assert.equal(runtimePath.originalArchivePath, '/textures/zone/map/base%03d.dds');
  assert.deepEqual(runtimePath.originalArchiveFileOffsets, ['0x00408ce4']);
  assert.equal(runtimePath.importedRendererPattern, '/api/client-map/assets/base\\d{3}\\.png');
});

test('W015 双层身份合同、六项夹具与残余边界自洽', () => {
  assert.deepEqual(report.twoLayerIdentity, TWO_LAYER_IDENTITY_CONTRACT);
  assert.equal(TWO_LAYER_IDENTITY_CONTRACT.model, 'parent-zone-plus-region-zone');
  assert.deepEqual(
    [...TWO_LAYER_IDENTITY_CONTRACT.requiredFields],
    ['parentZoneId', 'regionZoneId', 'runtimeZoneId', 'parentDisplayName', 'regionDisplayName'],
  );
  assert.deepEqual(TWO_LAYER_IDENTITY_CONTRACT.displayContract, {
    pattern: '${parentDisplayName} / ${regionDisplayName}',
    exampleParentZoneId: 199,
    exampleRegionZoneId: 101,
    exampleLabel: '北海之国 / 哈坎雪原',
    preserveBothIds: true,
    regionPageAggregation: 'parentZoneId',
    travelNodeAndTriggerIdentity: 'regionZoneId',
    currentZoneFallback: 'parentZoneId',
  });
  assert.equal(TWO_LAYER_IDENTITY_CONTRACT.serverOverlayContract.zoneId, 420);
  assert.equal(TWO_LAYER_IDENTITY_CONTRACT.serverOverlayContract.parentZoneId, 499);
  assert.equal(TWO_LAYER_IDENTITY_CONTRACT.serverOverlayContract.shareBoundsWithRegionZoneId, 410);
  assert.equal(TWO_LAYER_IDENTITY_CONTRACT.serverOverlayContract.silentMergeAllowed, false);

  const checks = report.webModel.checks;
  assert.deepEqual(Object.keys(checks), [
    'regionGraphConsumed',
    'visual499Includes410',
    'portalAndCreateLocationFullyConsumed',
    'twoLayerIdentityAnd420OverlayModeled',
    'anomalies599And500Modeled',
    'ddsPngPathAligned',
  ]);
  assert.ok(Object.values(checks).every((value) => typeof value === 'boolean'));
  assert.equal(
    report.summary.modeledDriftChecksPassed + report.summary.modeledDriftChecksFailed,
    Object.keys(checks).length,
  );
  assert.equal(report.webModel.expectedFailureFixtures.length, 6);
  assert.equal(report.summary.expectedFailureCount, 6);
  assert.deepEqual(
    report.webModel.expectedFailureFixtures.map((fixture) => fixture.id),
    ['RF-W015-FX01', 'RF-W015-FX02', 'RF-W015-FX03', 'RF-W015-FX04', 'RF-W015-FX05', 'RF-W015-FX06'],
  );
  for (const fixture of report.webModel.expectedFailureFixtures) {
    assert.equal(fixture.marker, failureMarker);
    assert.ok(persistedMarkdown.includes(fixture.id));
    assert.ok(persistedMarkdown.includes(fixture.condition));
  }

  const referenceAudit = report.webModel.referenceArchiveAudit;
  assert.ok(Array.isArray(referenceAudit.zoneArchiveFields));
  assert.ok(Array.isArray(referenceAudit.twoLayerFields));
  assert.ok(Array.isArray(referenceAudit.serverOverlayFields));
  assert.ok(
    referenceAudit.zone420ResolvedActiveZoneId === null
      || referenceAudit.zone420ResolvedActiveZoneId === 410,
  );
  assert.equal(typeof referenceAudit.zone420ActiveZoneNameMatches410, 'boolean');

  assert.equal(report.coarseBlend220GridHistorical.authoritative, false);
  assert.equal(
    report.coarseBlend220GridHistorical.verificationStatus,
    'inherited-not-independently-recomputed',
  );
  assert.equal(report.coarseBlend220GridHistorical.values.length, 5);
  assert.ok(report.residuals.some((entry) => entry.id === 'RF-W015-R01'));
  assert.ok(report.recommendations.some((entry) => entry.id === 'RF-W015-A01'));
  assert.equal(report.residuals.length, 6);
  assert.equal(report.findings.length, 9);
  assert.equal(report.recommendations.length, 9);
});

test('[RF-W015 EXPECTED FAILURE] FX01: 30-region ZoningPoint 图进入 Web travel 模型', () => {
  assertExpectedModeledDrift('RF-W015-FX01', 'regionGraphConsumed');
});

test('[RF-W015 EXPECTED FAILURE] FX02: 499 视觉组合纳入 410 并与地形权威一致', () => {
  assertExpectedModeledDrift('RF-W015-FX02', 'visual499Includes410');
});

test('[RF-W015 EXPECTED FAILURE] FX03: Web 消费全部 region Portal 与 CreateLocation', () => {
  assertExpectedModeledDrift('RF-W015-FX03', 'portalAndCreateLocationFullyConsumed');
});

test('[RF-W015 EXPECTED FAILURE] FX04: 双层身份与 420 server overlay 合同被显式建模', () => {
  assertExpectedModeledDrift('RF-W015-FX04', 'twoLayerIdentityAnd420OverlayModeled');
});

test('[RF-W015 EXPECTED FAILURE] FX05: 599 Y+10 与 zone500 重复 h/t 异常被显式建模', () => {
  assertExpectedModeledDrift('RF-W015-FX05', 'anomalies599And500Modeled');
});

test('[RF-W015 EXPECTED FAILURE] FX06: 原版 DDS 与 Web renderer 路径闭合', () => {
  assertExpectedModeledDrift('RF-W015-FX06', 'ddsPngPathAligned');
});
