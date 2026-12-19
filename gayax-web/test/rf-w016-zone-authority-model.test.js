import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GAYAX_CLIENT_MAP,
  clientMapSummary,
  getClientMapOverview,
} from '../src/client-map.js';
import {
  CANONICAL_ZONE_MEMBERS_BY_WORLD,
  LEGACY_ZONE_MEMBERS_BY_WORLD,
  buildCanonicalClientWorldBaseMaps,
  buildClientWorldBaseMaps,
} from '../src/client-map-placement.js';
import { GAYAX_ZONES } from '../src/game-data.js';
import {
  ACTIVE_ZONE_IDS,
  CANONICAL_499_MEMBER_ZONE_IDS,
  LEGACY_499_MEMBER_ZONE_IDS,
  PARENT_REGION_DEFINITIONS,
  THIRTY_REGION_IDS,
  ZONE_AUTHORITY_SCHEMA,
  buildZoneIdentity,
  getCanonicalVisualComposition499,
  getPortalAndCreateLocationAuthority,
  getTravelZoneAuthority,
  getZoneAnomalyAuthority,
  getZoneAuthorityModel,
} from '../src/map-zone-authority.js';
import { referenceOverview } from '../src/reference.js';
import { getTravelNetwork, validateTravel } from '../src/travel-network.js';

const ACTIVE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);

const LEGACY_REGION_IDS = Object.freeze([
  '100', '101', '102', '103', '104',
  '200', '201', '202', '203', '204',
  '300', '301', '302', '303', '304',
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409',
  '500', '501', '502', '503',
]);

test('W016 双层地区身份合同覆盖 49 区并保留 410 的父区归属', () => {
  assert.equal(ZONE_AUTHORITY_SCHEMA, 1);
  assert.deepEqual(ACTIVE_ZONE_IDS, ACTIVE_IDS.map(Number));
  assert.deepEqual(THIRTY_REGION_IDS, [
    100, 101, 102, 103, 104,
    200, 201, 202, 203, 204,
    300, 301, 302, 303, 304,
    400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
    500, 501, 502, 503,
  ]);
  assert.deepEqual(
    PARENT_REGION_DEFINITIONS.map((entry) => [
      entry.parentZoneId,
      entry.memberZoneIds.length,
    ]),
    [
      [199, 5],
      [299, 5],
      [399, 5],
      [499, 11],
      [599, 4],
    ],
  );
  assert.deepEqual(CANONICAL_499_MEMBER_ZONE_IDS, [
    400, 401, 402, 403, 404,
    405, 406, 407, 408, 409, 410,
  ]);
  assert.deepEqual(LEGACY_499_MEMBER_ZONE_IDS, [
    400, 401, 402, 403, 404,
    405, 406, 407, 408, 409,
  ]);

  const model = getZoneAuthorityModel();
  assert.equal(model.schema, 1);
  assert.equal(model.summary.totalZones, 49);
  assert.deepEqual(model.summary.counts, {
    playable: 17,
    legacyRegionInactive: 29,
    serverOnlyMarketOverlay: 1,
    clientNameOnly: 2,
  });
  assert.equal(model.zones.length, 49);
  assert.deepEqual(
    model.zones.filter((entry) => entry.status === 'playable').map((entry) => entry.zoneId),
    ACTIVE_IDS,
  );
  assert.deepEqual(
    model.zones
      .filter((entry) => entry.status === 'legacy-split-merged')
      .map((entry) => entry.zoneId),
    LEGACY_REGION_IDS,
  );

  assert.deepEqual(buildZoneIdentity('101'), {
    zoneId: '101',
    name: '哈坎雪原',
    status: 'legacy-split-merged',
    statusLabel: '旧版拆分并入',
    authorityClass: 'legacy-region-inactive',
    runtimeAvailability: 'legacy-region-inactive',
    parentZoneId: '199',
    regionZoneId: '101',
    runtimeZoneId: '101',
    parentDisplayName: '北海之国',
    regionDisplayName: '哈坎雪原',
    displayName: '北海之国 / 哈坎雪原',
    isPlayable: false,
    isActiveRuntime: false,
    isLegacyRegion: true,
    isParentZone: false,
    isServerOverlay: false,
    isClientNameOnly: false,
    serverOverlayZoneId: null,
    overlayZoneId: null,
    shareBoundsWithRegionZoneId: null,
    shadowRecord: null,
  });

  const zone410 = buildZoneIdentity('410');
  assert.equal(zone410.parentZoneId, '499');
  assert.equal(zone410.regionZoneId, '410');
  assert.equal(zone410.runtimeZoneId, '410');
  assert.equal(zone410.displayName, '国界 / 自由城市 妮塔');
  assert.equal(zone410.isPlayable, true);
  assert.equal(zone410.isLegacyRegion, false);
  assert.equal(zone410.authorityClass, 'active-region-and-canonical-member');

  const zone420 = buildZoneIdentity('420');
  assert.equal(zone420.parentZoneId, '499');
  assert.equal(zone420.regionZoneId, null);
  assert.equal(zone420.runtimeZoneId, '420');
  assert.equal(zone420.serverOverlayZoneId, '420');
  assert.equal(zone420.overlayZoneId, '420');
  assert.equal(zone420.shareBoundsWithRegionZoneId, '410');
  assert.equal(zone420.displayName, '国界 / Free Market');
  assert.equal(zone420.isServerOverlay, true);

  const zone1 = buildZoneIdentity('1');
  assert.equal(zone1.parentZoneId, null);
  assert.equal(zone1.regionZoneId, null);
  assert.equal(zone1.runtimeZoneId, null);
  assert.equal(zone1.authorityClass, 'client-name-only');
  assert.equal(buildZoneIdentity('9999'), null);
});

test('W016 420 作为 410 阴影 overlay 独立建模且不静默合并', () => {
  const model = getZoneAuthorityModel();
  const overlay = model.overlays.zone420;
  assert.equal(overlay.zoneId, '420');
  assert.equal(overlay.kind, 'server-only-market-overlay');
  assert.equal(overlay.recordKind, 'shadow');
  assert.equal(overlay.parentZoneId, '499');
  assert.equal(overlay.shareBoundsWithRegionZoneId, '410');
  assert.equal(overlay.boundsEqual, true);
  assert.deepEqual(overlay.bounds, {
    minX: 10000,
    minY: 25000,
    maxX: 15000,
    maxY: 30000,
    width: 5000,
    height: 5000,
  });
  assert.equal(overlay.zone410TypeMask, 0);
  assert.equal(overlay.zone420TypeMask, 5);
  assert.equal(overlay.runtimeOrder410Before420, true);
  assert.equal(overlay.split499Center.resolvedZoneId, '410');
  assert.equal(overlay.clientSelectorCenter.resolvedZoneId, '410');
  assert.equal(overlay.silentMergeAllowed, false);
  assert.deepEqual(overlay.alert, {
    level: 'warning',
    code: 'SERVER_OVERLAY_SHADOWED_BY_REGION_410',
    message:
      'Zone 420 与 Zone 410 共框且 Type=5；运行时 410 先命中，420 仅保留为独立 server-only overlay/shadow 记录。',
  });
  assert.deepEqual(overlay.shadowRecord, {
    kind: 'server-only-market-overlay',
    recordKind: 'shadow',
    zoneId: '420',
    parentZoneId: '499',
    shareBoundsWithRegionZoneId: '410',
    boundsEqual: true,
    runtimeOrder410Before420: true,
    split499CenterResult: '410',
    silentMergeAllowed: false,
    maskSource: 'region-410-first-match',
    split499Center: { x: 12500, y: 27500, resolvedZoneId: '410' },
    clientSelectorCenter: { chunkX: 1025, chunkY: 1055, resolvedZoneId: '410' },
    zone410TypeMask: 0,
    zone420TypeMask: 5,
  });
});

test('W016 499 权威视觉组合补齐 410 且保留旧读取与渲染切换边界', () => {
  const visual = getCanonicalVisualComposition499();
  assert.equal(visual.parentZoneId, '499');
  assert.equal(visual.parentDisplayName, '国界');
  assert.deepEqual(visual.canonicalMemberZoneIds, [
    '400', '401', '402', '403', '404',
    '405', '406', '407', '408', '409', '410',
  ]);
  assert.deepEqual(visual.raw.memberZoneIds, [
    '400', '401', '402', '403', '404',
    '405', '406', '407', '408', '409',
  ]);
  assert.equal(visual.raw.baseMapLayers, 10);
  assert.equal(visual.raw.baseMapCoveredArea, 250_000_000);
  assert.equal(visual.canonical.baseMapLayers, 11);
  assert.equal(visual.canonical.baseMapCoveredArea, 275_000_000);
  assert.equal(visual.canonical.baseMapCoverageRatio, 0.5);
  assert.equal(visual.canonical.worldArea, 550_000_000);
  assert.deepEqual(
    visual.canonical.baseMapLayerDetails.map((layer) => layer.sourceZoneId),
    visual.canonicalMemberZoneIds,
  );
  assert.deepEqual(visual.canonical.baseMapLayerDetails.at(-1).localRect, {
    x: 10000,
    y: 12000,
    width: 5000,
    height: 5000,
  });
  assert.equal(visual.raw.environmentBuildingRecords, 163);
  assert.equal(visual.canonical.environmentBuildingRecords, 171);
  assert.equal(visual.raw.vegetationRecords, 1812);
  assert.equal(visual.canonical.vegetationRecords, 1821);
  assert.equal(visual.raw.scatterRecords, 499);
  assert.equal(visual.canonical.scatterRecords, 512);
  assert.deepEqual(visual.raw.detail, {
    sourceLayoutCount: 10,
    chunkCount: 1000,
    baseDetailIds: [157],
    enabledOverlayChunks: 0,
  });
  assert.deepEqual(visual.canonical.detail, {
    sourceLayoutCount: 11,
    chunkCount: 1100,
    baseDetailIds: [157],
    enabledOverlayChunks: 0,
  });
  assert.deepEqual(visual.delta, {
    baseMapLayers: 1,
    baseMapCoveredArea: 25_000_000,
    environmentBuildingRecords: 8,
    vegetationRecords: 9,
    scatterRecords: 13,
    detailSourceLayouts: 1,
    detailChunks: 100,
    enabledOverlayChunks: 0,
  });
  assert.deepEqual(visual.terrainAuthority, {
    sourceZoneIds: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    heightExactMatch: true,
    tinfoExactMatch: true,
    canonicalTerrainIncludes410: true,
  });
  assert.deepEqual(visual.renderPlan, {
    rawRendererField: 'baseMapLayers',
    rawRendererLayerCount: 10,
    canonicalAuthorityField: 'canonicalBaseMapLayers',
    canonicalLayerCount: 11,
    rendererActivated: false,
    activationState: 'deferred-renderer-cutover',
    activationOwner: 'E123',
    withinWorldDedupeBy: 'sourceZoneId',
    sharedSourceZoneIds: ['410'],
    standalone410WorldPreserved: true,
  });
});

test('W016 客户端地图 API 保留旧 30 层读取并提供 499 canonical 11 层权威', () => {
  assert.deepEqual(
    GAYAX_CLIENT_MAP.worldBaseMaps
      .find((world) => world.worldZoneId === '499')
      .layers.map((layer) => layer.sourceZoneId),
    ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409'],
  );
  const overview = getClientMapOverview();
  assert.equal(overview.worldBaseMaps.length, 6);
  assert.equal(
    overview.worldBaseMaps.reduce((sum, world) => sum + world.layers.length, 0),
    30,
  );
  assert.equal(
    overview.worldBaseMaps
      .find((world) => world.worldZoneId === '499')
      .layers.length,
    10,
  );

  const canonical499 = overview.canonicalWorldBaseMaps.find(
    (world) => world.worldZoneId === '499',
  );
  assert.deepEqual(
    canonical499.layers.map((layer) => layer.sourceZoneId),
    ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  );
  assert.equal(canonical499.layers.length, 11);
  assert.equal(canonical499.coverage.coveredArea, 275_000_000);
  assert.equal(canonical499.coverage.coverageRatio, 0.5);
  assert.equal(
    overview.canonicalWorldBaseMaps.filter((world) => world.worldZoneId === '410').length,
    1,
  );
  assert.deepEqual(overview.canonicalSummary, {
    worldCount: 6,
    worldLayerCount: 31,
    uniqueSourceMapCount: 30,
    runtimeStandaloneWorldLayerCount: 1,
    canonical499LayerCount: 11,
    duplicateWithinWorldCount: 0,
  });
  assert.equal(overview.authority.schema, 1);
  assert.equal(overview.authority.visual499.canonical.baseMapLayers, 11);

  const summary499 = clientMapSummary('499');
  assert.equal(summary499.baseMapLayers.length, 10);
  assert.equal(summary499.canonicalBaseMapLayers.length, 11);
  assert.equal(summary499.canonicalBaseMapLayers.at(-1).sourceZoneId, '410');
  assert.equal(summary499.canonicalBaseMapCoverage.coverageRatio, 0.5);
  assert.equal(summary499.baseMapRenderAuthority.rendererActivated, false);
  assert.equal(
    summary499.baseMapRenderAuthority.activationState,
    'deferred-renderer-cutover',
  );
  assert.equal(summary499.authority.parentZoneId, '499');
  assert.equal(summary499.authority.regionZoneId, '499');

  const summary410 = clientMapSummary('410');
  assert.equal(summary410.baseMapLayers.length, 1);
  assert.equal(summary410.canonicalBaseMapLayers.length, 1);
  assert.equal(summary410.baseMapRenderAuthority.activationState, 'playable-standalone');
  assert.deepEqual(summary410.baseMapRenderAuthority.canonicalWorldZoneIds, ['410', '499']);
});

test('W016 底图构建器保持 legacy 默认并显式输出 410 standalone 与 499 成员角色', () => {
  assert.deepEqual([...LEGACY_ZONE_MEMBERS_BY_WORLD[499]], [
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409',
  ]);
  assert.deepEqual([...CANONICAL_ZONE_MEMBERS_BY_WORLD[499]], [
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410',
  ]);

  const legacyWorlds = buildClientWorldBaseMaps(
    GAYAX_ZONES,
    GAYAX_CLIENT_MAP.maps,
  );
  assert.equal(
    legacyWorlds.reduce((sum, world) => sum + world.layers.length, 0),
    30,
  );
  assert.equal(
    legacyWorlds.find((world) => world.worldZoneId === '499').layers.length,
    10,
  );
  assert.equal(
    legacyWorlds.find((world) => world.worldZoneId === '410').kind,
    'standalone-base-map',
  );

  const canonicalWorlds = buildCanonicalClientWorldBaseMaps(
    GAYAX_ZONES,
    GAYAX_CLIENT_MAP.maps,
  );
  const world499 = canonicalWorlds.find((world) => world.worldZoneId === '499');
  const world410 = canonicalWorlds.find((world) => world.worldZoneId === '410');
  assert.equal(world499.layers.length, 11);
  assert.equal(world499.kind, 'canonical-composite-mosaic');
  assert.deepEqual(world499.renderDedup, {
    scope: 'within-world',
    key: 'sourceZoneId',
    duplicateLayerCount: 0,
    sharedSourceZoneIds: ['410'],
    activationPolicy: 'per-world-single-active-world',
  });
  assert.equal(world499.layers.at(-1).renderRole, 'canonical-composite-visual-member');
  assert.equal(world499.layers.at(-1).dedupeKey, 'base-map:410');
  assert.equal(world410.kind, 'standalone-base-map');
  assert.equal(world410.layers.length, 1);
  assert.equal(world410.layers[0].renderRole, 'playable-runtime-standalone');
  assert.equal(world410.layers[0].dedupeKey, 'base-map:410');
  assert.equal(world410.renderRole, 'playable-runtime-standalone');
  assert.equal(
    canonicalWorlds.reduce((sum, world) => sum + world.layers.length, 0),
    31,
  );
});

test('W016 active17 传送权威保持 18 边 36 方向并标识 410 直接子图孤立', () => {
  const network = getTravelNetwork();
  const authority = network.authority;
  assert.equal(authority.schema, 1);
  assert.equal(authority.active.nodeCount, 17);
  assert.deepEqual(authority.active.nodeIds, ACTIVE_IDS);
  assert.equal(authority.active.directZoningPointPairCount, 17);
  assert.equal(authority.active.directZoningPointDirectionCount, 34);
  assert.equal(authority.active.directZoningPointComponentCount, 2);
  assert.deepEqual(authority.active.directZoningPointComponents, [
    [
      120, 121, 122, 131, 199, 220, 221, 222,
      299, 320, 321, 322, 399, 499, 520, 599,
    ],
    [410],
  ]);
  assert.equal(authority.active.combinedMappingEdgeCount, 1);
  assert.equal(authority.active.combinedMappingDirectionCount, 2);
  assert.equal(authority.active.totalEdgeCount, 18);
  assert.equal(authority.active.totalDirectionCount, 36);
  assert.deepEqual(authority.active.regionNodesInOnlineGraph, ['410']);
  assert.equal(authority.active.onlineConsumedLegacyRegionRowCount, 0);
  assert.deepEqual(authority.active.combinedMapping, {
    from: '499',
    to: '410',
    pairKey: '410-499',
    edgesAdded: 1,
    directionsAdded: 2,
    legacySplitZpids: [61, 62, 81, 82, 85, 86],
  });

  for (const node of network.nodes) {
    assert.equal(node.authority.zoneId, node.id);
    assert.equal(node.authority.runtimeZoneId, node.id);
    assert.equal(node.authority.isPlayable, true);
  }
  assert.equal(
    network.nodes.find((node) => node.id === '410').authority.parentZoneId,
    '499',
  );
  assert.ok(network.edges.every((edge) => (
    edge.authority.availableForOnlineTravel === true
    && edge.authority.scope === 'active-playable-graph'
  )));
});

test('W016 旧 62 条 region ZoningPoint 显式不可用于在线传送且校验错误可辨识', () => {
  const authority = getTravelZoneAuthority();
  const legacy = authority.legacyRegion;
  assert.equal(legacy.rowCount, 62);
  assert.equal(legacy.uniquePairCount, 30);
  assert.deepEqual(legacy.pairDistribution, { 2: 28, 3: 2 });
  assert.equal(legacy.componentCount, 7);
  assert.deepEqual(legacy.components, [
    [100, 101, 102, 103, 104],
    [200, 204],
    [201],
    [202],
    [203],
    [300, 301, 302, 303, 304, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410],
    [500, 501, 502, 503],
  ]);
  assert.equal(legacy.availableForOnlineTravel, false);
  assert.equal(legacy.consumedByOnlineGraph, false);
  assert.equal(legacy.rows.length, 62);
  assert.ok(legacy.rows.every((row) => (
    row.availableForOnlineTravel === false
    && row.availability === 'legacy-region-inactive-unavailable'
    && row.reason.includes('30-region')
  )));

  const fromLegacy = validateTravel('101', '199');
  assert.equal(fromLegacy.ok, false);
  assert.equal(fromLegacy.allowed, false);
  assert.equal(fromLegacy.code, 'LEGACY_REGION_UNAVAILABLE');
  assert.equal(fromLegacy.authority.legacyRegionId, '101');
  assert.equal(fromLegacy.authority.availableForOnlineTravel, false);

  const toLegacy = validateTravel('199', '101');
  assert.equal(toLegacy.ok, false);
  assert.equal(toLegacy.code, 'LEGACY_REGION_UNAVAILABLE');
  assert.equal(toLegacy.authority.legacyRegionId, '101');

  const overlayTravel = validateTravel('420', '199');
  assert.equal(overlayTravel.ok, false);
  assert.equal(overlayTravel.code, 'SERVER_ONLY_OVERLAY_NOT_PLAYABLE');
  assert.equal(overlayTravel.authority.overlayZoneId, '420');

  assert.equal(validateTravel('9999', '199').code, 'CURRENT_ZONE_NOT_PLAYABLE');
  assert.equal(validateTravel('199', '9999').code, 'DESTINATION_ZONE_NOT_PLAYABLE');
});

test('W016 42 Portal 与 5 CreateLocation 的覆盖缺口保持显式不可用', () => {
  const authority = getPortalAndCreateLocationAuthority();
  assert.equal(authority.portal.rawRowCount, 42);
  assert.equal(authority.portal.regionRowCount, 39);
  assert.equal(authority.portal.regionsWithPortalCount, 22);
  assert.deepEqual(authority.portal.regionsWithPortalIds, [
    '100', '101', '102', '103', '104',
    '201', '202', '203', '204',
    '301', '302', '303', '304',
    '401', '402', '403', '404', '405', '406', '407', '408', '409',
  ]);
  assert.deepEqual(authority.portal.regionsWithoutPortalIds, [
    '200', '300', '400', '410', '500', '501', '502', '503',
  ]);
  assert.equal(authority.portal.consumedRowCount, 6);
  assert.deepEqual(authority.portal.consumedPortalIds, [
    10101, 12001, 20101, 22001, 30101, 32001,
  ]);
  assert.equal(authority.portal.unconsumedRowCount, 36);
  assert.equal(authority.portal.unconsumedRegionRowCount, 36);
  assert.equal(authority.portal.coverageComplete, false);
  assert.equal(authority.portal.rows.length, 42);
  assert.ok(authority.portal.rows.every((row) => (
    row.portalDestinationSemantics === 'destination-anchor-not-source-zone'
    && row.destinationZoneId === row.regionZoneId
  )));
  assert.ok(
    authority.portal.rows
      .filter((row) => !row.consumed)
      .every((row) => (
        row.availableForOnlineTravel === false
        && row.coverageStatus === 'unavailable-unconsumed-region-portal'
      )),
  );

  assert.equal(authority.createLocations.rawRowCount, 5);
  assert.equal(authority.createLocations.consumedRowCount, 3);
  assert.deepEqual(authority.createLocations.consumedCreateLocationIds, [1, 3, 5]);
  assert.deepEqual(authority.createLocations.unconsumedCreateLocationIds, [2, 4]);
  assert.equal(authority.createLocations.coverageComplete, false);
  assert.deepEqual(
    authority.createLocations.rows.map((row) => [
      row.createLocationId,
      row.destinationZoneId,
      row.parentZoneId,
      row.regionZoneId,
      row.consumed,
      row.coverageStatus,
    ]),
    [
      [1, '101', '199', '101', true, 'consumed-starter-spawn-anchor'],
      [2, '102', '199', '102', false, 'unavailable-unconsumed-create-location'],
      [3, '201', '299', '201', true, 'consumed-starter-spawn-anchor'],
      [4, '204', '299', '204', false, 'unavailable-unconsumed-create-location'],
      [5, '301', '399', '301', true, 'consumed-starter-spawn-anchor'],
    ],
  );
  assert.equal(authority.fullyConsumed, false);
});

test('W016 599 Y+10、500 重复别名与 base410 DDS/PNG 路径保持只读告警模型', () => {
  const anomalies = getZoneAnomalyAuthority();
  assert.deepEqual(anomalies.zone599YShift, {
    zoneId: '599',
    parentZoneId: '599',
    regionZoneId: '599',
    source: 'imports/gayax-client/lang/936/zones.txt',
    rawDeclaredRect: { xMin: 960, yMin: 1006, width: 20, height: 20 },
    correctedRegionRect: { xMin: 960, yMin: 996, width: 20, height: 20 },
    yShiftChunks: 10,
    correctionDeltaYChunks: -10,
    overlapChunks: 200,
    outsideDeclaredBoundsChunks: 200,
    outsideYRange: { min: 1016, maxInclusive: 1025 },
    declaredRectMappedCounts: { 500: 100, 501: 100, 599: 200 },
    correctedRectMappedCounts: { 500: 100, 501: 100, 502: 100, 503: 100 },
    targetWinsInDeclaredRect: 200,
    targetWinsInsideCorrectedBounds: 0,
    rawFileMutated: false,
    authoritativeForClientSelector: false,
    alert: {
      level: 'warning',
      code: 'ZONE_599_SELECTOR_Y_SHIFT_10',
      message:
        'zones.txt#599 声明矩形相对 ZoneData 真实边界 Y+10 chunk；保留 raw/corrected 双矩形，不得静默修正。',
    },
  });

  const aliases = anomalies.zone500DuplicateAliases;
  assert.equal(aliases.zoneId, '500');
  assert.equal(aliases.parentZoneId, '599');
  assert.equal(aliases.regionZoneId, '500');
  assert.equal(aliases.sourceFile, 'Resource/Zone/500.grs');
  assert.equal(aliases.sourceBytes, 8_305_479);
  assert.equal(
    aliases.sourceSha256,
    'a56e83235401f2f97288128b10248d1a77fd315a7bbe82c16328670ad94f5ff9',
  );
  assert.equal(aliases.archiveEntryCount, 700);
  assert.deepEqual(aliases.layers.h, {
    totalEntries: 200,
    inBoundsEntries: 100,
    outsideDeclaredBoundsEntries: 100,
    inBoundsRange: { xMin: 960, xMax: 969, yMin: 1006, yMax: 1015 },
    aliasRange: { xMin: 960, xMax: 969, yMin: 106, yMax: 115 },
    aliasYShiftChunks: -900,
    comparedPairs: 100,
    identicalPairs: 100,
    differingBytes: 0,
    allAliasesIdentical: true,
  });
  assert.deepEqual(aliases.layers.t, aliases.layers.h);
  assert.deepEqual(aliases.renderPolicy, {
    rawAliasesPreserved: true,
    mutationAllowed: false,
    dedupeCandidate: true,
    dedupeStrategy: 'identical-byte-alias-pair',
    suppressionAppliedInRenderer: false,
    canonicalCoordinateRange: 'in-bounds',
    aliasCoordinateRange: 'outside-declared-bounds',
    pendingRuntimeProof: 'loader-overwrite-vs-deduplicate-vs-double-slot',
  });

  assert.deepEqual(anomalies.base410DdsPngPath, {
    originalDiskPath: 'Data/zone/map/base%03d.dds',
    originalArchivePath: '/textures/zone/map/base%03d.dds',
    importedRendererPattern: '/api/client-map/assets/base\\d{3}\\.png',
    rendererAcceptsDds: false,
    dds: {
      bytes: 699_192,
      sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
      fourCC: 'DXT1',
      mipMapCount: 11,
    },
    png: {
      bytes: 1_239_069,
      sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
    },
    comparison: {
      exactRgbPixels: 4672,
      totalPixels: 1_048_576,
      meanAbsoluteRgbChannelDifference: 2.530264218648275,
      maxAbsoluteRgbChannelDifference: 101,
    },
    aligned: false,
    status: 'read-only-evidence-renderer-cutover-pending',
  });
  assert.equal(anomalies.base410DdsPngPath.png.sha256.length, 64);
  assert.match(anomalies.base410DdsPngPath.png.sha256, /^[0-9a-f]{64}$/u);

  assert.deepEqual(anomalies.clientSelectorCache, {
    source: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    recordCount: 49,
    bit1PassCount: 36,
    bit2PassCount: 46,
    orderPolicy: 'file-order',
    eligibility: 'runtimeFlags & 2',
    rectanglePolicy: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
    parentBoundsGate: false,
    authoritative: false,
  });
});

test('W016 reference 档案接入身份、overlay 与异常，并保持调用方副本隔离', () => {
  const reference = referenceOverview();
  assert.equal(reference.zoneArchive.length, 49);
  assert.equal(reference.zoneAuthority.schema, 1);
  assert.equal(reference.zoneAuthority.visual499.canonical.baseMapLayers, 11);
  assert.equal(reference.zoneAuthority.portalsAndCreateLocations.fullyConsumed, false);

  const zone101 = reference.zoneArchive.find((entry) => entry.id === '101');
  assert.equal(zone101.activeZoneId, '199');
  assert.equal(zone101.parentZoneId, '199');
  assert.equal(zone101.regionZoneId, '101');
  assert.equal(zone101.runtimeZoneId, '101');
  assert.equal(zone101.parentDisplayName, '北海之国');
  assert.equal(zone101.regionDisplayName, '哈坎雪原');
  assert.equal(zone101.displayName, '北海之国 / 哈坎雪原');

  const zone420 = reference.zoneArchive.find((entry) => entry.id === '420');
  assert.equal(zone420.activeZoneId, '410');
  assert.equal(zone420.parentZoneId, '499');
  assert.equal(zone420.regionZoneId, null);
  assert.equal(zone420.runtimeZoneId, '420');
  assert.equal(zone420.serverOverlayZoneId, '420');
  assert.equal(zone420.overlayZoneId, '420');
  assert.equal(zone420.shareBoundsWithRegionZoneId, '410');
  assert.equal(zone420.shadowRecord.kind, 'server-only-market-overlay');
  assert.equal(zone420.shadowRecord.silentMergeAllowed, false);

  const zone599 = reference.zoneArchive.find((entry) => entry.id === '599');
  assert.equal(zone599.authorityAnomaly.yShiftChunks, 10);
  assert.deepEqual(
    zone599.authorityAnomaly.rawDeclaredRect,
    { xMin: 960, yMin: 1006, width: 20, height: 20 },
  );
  const zone500 = reference.zoneArchive.find((entry) => entry.id === '500');
  assert.equal(zone500.authorityAnomaly.layers.h.aliasYShiftChunks, -900);
  assert.equal(zone500.authorityAnomaly.layers.h.allAliasesIdentical, true);

  const model = getZoneAuthorityModel();
  model.zones[0].parentZoneId = 'changed';
  model.overlays.zone420.shadowRecord.silentMergeAllowed = true;
  assert.notEqual(getZoneAuthorityModel().zones[0].parentZoneId, 'changed');
  assert.equal(
    getZoneAuthorityModel().overlays.zone420.shadowRecord.silentMergeAllowed,
    false,
  );

  const visual = getCanonicalVisualComposition499();
  visual.canonical.baseMapLayerDetails.length = 0;
  assert.equal(
    getCanonicalVisualComposition499().canonical.baseMapLayerDetails.length,
    11,
  );

  const portals = getPortalAndCreateLocationAuthority();
  portals.portal.rows.length = 0;
  assert.equal(getPortalAndCreateLocationAuthority().portal.rows.length, 42);

  const travel = getTravelZoneAuthority();
  travel.legacyRegion.rows.length = 0;
  assert.equal(getTravelZoneAuthority().legacyRegion.rows.length, 62);

  const anomalies = getZoneAnomalyAuthority();
  anomalies.zone599YShift.yShiftChunks = 0;
  assert.equal(getZoneAnomalyAuthority().zone599YShift.yShiftChunks, 10);
});
