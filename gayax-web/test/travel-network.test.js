import assert from 'node:assert/strict';
import test from 'node:test';

import { GAYAX_PLAYABLE_ZONE_IDS, getZone } from '../src/game-data.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  RUNTIME_TICKET_WAIVERS,
  TICKET_RUNTIME_POLICY,
  TRAVEL_RULES_SOURCE,
  findTravelPath,
  getStarterVillageForRealm,
  getStarterVillages,
  getTravelNetwork,
  getTravelNeighbors,
  getTravelNode,
  getTravelOverview,
  validateTravel,
} from '../src/travel-network.js';

const GUIDE_SHA256 =
  '3B0622C747B09DF5384DCEA19EC32B634C48FA9EEEA68EB012C5B286C28E6F1C';

test('三国新手村使用 CreateLocID 锚点并映射到现代可玩 Zone', () => {
  const villages = getStarterVillages();
  assert.equal(villages.length, 3);
  assert.deepEqual(
    villages.map(({ nationId, countryName, villageName, zoneId }) => ({
      nationId,
      countryName,
      villageName,
      zoneId,
    })),
    [
      {
        nationId: 'gerania',
        countryName: '北海之国',
        villageName: '图本萨',
        zoneId: '199',
      },
      {
        nationId: 'esfargo',
        countryName: '辽野之国',
        villageName: '维奥瓦',
        zoneId: '299',
      },
      {
        nationId: 'elrunie',
        countryName: '日出之国',
        villageName: '兰蒂',
        zoneId: '399',
      },
    ],
  );
  assert.deepEqual(villages[0].spawn, {
    x: 1038,
    y: 13035.6015625,
    z: 0,
  });
  assert.deepEqual(villages[1].spawn, {
    x: 18611.5,
    y: 8133.400390625,
    z: 165.6999969482422,
  });
  assert.deepEqual(villages[2].spawn, {
    x: 3830,
    y: 1375,
    z: 312.5,
  });
  assert.equal(villages[0].createLocationId, 1);
  assert.equal(villages[0].legacyZoneId, '101');
  assert.equal(villages[0].portalId, 10101);
  assert.equal(villages[0].realmId, 1);
  assert.equal(villages[0].realmKey, 'gerenia');
  assert.equal(villages[0].spawnHeading, 44);
  assert.equal(villages[0].spawnHeadingSource, 'legacy-create-location-heading');
  assert.equal(villages[1].createLocationId, 3);
  assert.equal(villages[1].realmId, 2);
  assert.equal(villages[1].realmKey, 'esfago');
  assert.equal(villages[1].spawnHeading, 248);
  assert.equal(villages[1].legacyZoneId, '201');
  assert.equal(villages[1].portalId, 20101);
  assert.equal(villages[1].confidence, 'documented');
  assert.ok(villages.every((village) => village.confidence === 'documented'));
  assert.ok(
    villages[1].evidence.some((entry) => (
      entry.kind === 'legacy-guide'
      && entry.sha256 === GUIDE_SHA256
      && entry.path === 'other/equip.html'
      && entry.detail.includes('辽野新手村维奥瓦')
    )),
  );
  assert.ok(villages.every((village) => village.evidence.some((entry) => (
    entry.kind === 'legacy-guide' && entry.sha256 === GUIDE_SHA256
  ))));
  assert.equal(villages[2].createLocationId, 5);
  assert.equal(villages[2].realmId, 3);
  assert.equal(villages[2].realmKey, 'elrunia');
  assert.equal(villages[2].spawnHeading, 196);
  assert.equal(villages[2].legacyZoneId, '301');
  assert.equal(villages[2].portalId, 30101);
  assert.match(villages[0].originalMotd, /게레니아/);
  assert.match(villages[1].originalMotd, /에스파고/);
  assert.match(villages[2].originalMotd, /엘루니에/);
  assert.equal(getStarterVillageForRealm(1).id, 'gerania-图本萨');
  assert.equal(getStarterVillageForRealm('esfago').id, 'esfargo-维奥瓦');
  assert.equal(getStarterVillageForRealm(3).id, 'elrunie-兰蒂');
  assert.equal(getStarterVillageForRealm(99), null);
});

test('17 个可玩 Zone 全部成为传送节点，到达坐标与服务端边界一致', () => {
  const network = getTravelNetwork();
  assert.equal(network.playableZoneCount, 17);
  assert.equal(network.nodes.length, 17);
  assert.deepEqual(
    network.nodes.map((node) => node.id).sort((a, b) => Number(a) - Number(b)),
    [...GAYAX_PLAYABLE_ZONE_IDS].sort((a, b) => Number(a) - Number(b)),
  );
  for (const node of network.nodes) {
    const zone = getZone(node.id);
    assert.equal(node.name, zone.name);
    assert.ok(node.arrival.x >= 0 && node.arrival.x <= zone.server.bounds.width);
    assert.ok(node.arrival.y >= 0 && node.arrival.y <= zone.server.bounds.height);
    assert.ok(node.description.length > 0);
    assert.ok(node.tags.length > 0);
    assert.ok(node.source);
  }
  assert.deepEqual(getTravelNode('199').arrival, {
    x: 1038,
    y: 13035.6015625,
  });
  assert.equal(getTravelNode('120').portalId, 12001);
  assert.equal(getTravelNode('120').portalSource, 'server-portal-table');
  assert.equal(getTravelNode('122').countryId, 'gerania');
  assert.equal(getTravelNode('222').countryId, 'esfargo');
  assert.equal(getTravelNode('322').countryId, 'elrunie');
  assert.match(getTravelNode('122').evidence[1].detail, /北海大地祭坛/);
  assert.equal(getTravelNode('122').evidence[1].sha256, GUIDE_SHA256);
  assert.match(getTravelNode('322').evidence[1].detail, /日出水系祭坛/);
  assert.equal(getTravelNode('322').evidence[1].sha256, GUIDE_SHA256);
});

test('传送图全连通、无重复边，并以 ZoningPoint 与组合区映射作为权威证据', () => {
  const overview = getTravelOverview();
  assert.equal(overview.schemaVersion, 2);
  assert.equal(overview.ticketRuntimePolicy, TICKET_RUNTIME_POLICY);
  assert.equal(overview.stats.nodes, 17);
  assert.equal(overview.stats.edges, 18);
  assert.equal(overview.stats.starterVillages, 3);
  assert.equal(overview.stats.zoningPointEdges, 17);
  assert.equal(overview.stats.combinedZoneMappingEdges, 1);
  assert.equal(overview.stats.serverEvidenceEdges, 18);
  assert.equal(overview.stats.webDerivedEdges, 0);
  assert.equal(overview.stats.ticketRequiredEdges, 1);
  assert.equal(overview.stats.ticketRequiredDirections, 1);

  const keys = overview.edges.map((edge) => (
    [edge.from, edge.to].sort((a, b) => Number(a) - Number(b)).join('<->')
  ));
  assert.equal(new Set(keys).size, keys.length);

  const zoningPointEdges = overview.edges.filter((edge) => edge.directZoningPoint);
  assert.equal(zoningPointEdges.length, 17);
  assert.ok(zoningPointEdges.every((edge) => (
    edge.source === 'server-zoning-point'
    && edge.webDerived === false
    && edge.combinedZoneMapping === false
    && edge.directions.length === 2
    && edge.evidence.basis === 'zoning-point-table'
    && edge.evidence.zpids.length === 2
  )));
  const combinedEdge = overview.edges.find((edge) => edge.combinedZoneMapping);
  assert.equal(combinedEdge.id, '499<->410');
  assert.equal(combinedEdge.source, 'server-combined-zone-split-mapping');
  assert.equal(combinedEdge.directZoningPoint, false);
  assert.equal(combinedEdge.evidence.basis, 'combined-zone-split-mapping');
  const exit410 = overview.edges.find((edge) => edge.id === '499<->410');
  const direction410To499 = exit410.directions.find(
    (direction) => direction.id === '410->499',
  );
  assert.equal(direction410To499.exitBand, COMBINED_ZONE_EXIT_BAND);
  assert.equal(
    direction410To499.exitBandSource,
    'web-adaptation-character-radius',
  );
  assert.deepEqual(
    combinedEdge.evidence.functions.map((entry) => entry.symbol),
    [
      'is_combined_zone',
      'get_player_split_zoneid',
      'adjust_current_zone_location',
      'adjust_current_zone_location_97',
    ],
  );
  assert.equal(overview.edges.some((edge) => edge.id === '199<->131'), false);
  assert.equal(overview.edges.some((edge) => edge.id === '410<->599'), false);
  for (const requiredId of [
    '121<->131',
    '199<->299',
    '299<->399',
    '199<->599',
  ]) {
    assert.equal(overview.edges.some((edge) => edge.id === requiredId), true);
  }
  assert.equal(overview.edges.every((edge) => edge.webDerived === false), true);
  assert.equal(overview.edges.some((edge) => edge.source === TRAVEL_RULES_SOURCE), false);

  for (const node of overview.nodes) {
    assert.ok(findTravelPath(node.id, '199').length > 0, `${node.id} 无法到达 199`);
    assert.ok(findTravelPath(node.id, '599').length > 0, `${node.id} 无法到达 599`);
  }
  for (const village of overview.starterVillages) {
    for (const node of overview.nodes) {
      const path = findTravelPath(village.zoneId, node.id);
      assert.ok(
        path.length > 0 && path.length - 1 <= 4,
        `${village.villageName} 到 Zone ${node.id} 应可 4 跳内到达`,
      );
    }
  }
  assert.deepEqual(findTravelPath('199', '299'), ['199', '299']);
  assert.deepEqual(findTravelPath('199', '399'), ['199', '299', '399']);
  assert.deepEqual(findTravelPath('199', '599'), ['199', '599']);
  assert.deepEqual(findTravelPath('299', '599'), ['299', '199', '599']);
  assert.deepEqual(findTravelPath('399', '599'), ['399', '299', '199', '599']);
  assert.deepEqual(findTravelPath('499', '410'), ['499', '410']);
  assert.deepEqual(findTravelPath('120', '520'), ['120', '199', '599', '520']);
  assert.deepEqual(findTravelPath('120', '120'), ['120']);
  assert.deepEqual(findTravelPath('bad', '120'), []);
});

test('邻接查询、票券元数据与校验只允许直接相连节点', () => {
  const neighbors = getTravelNeighbors('199');
  assert.deepEqual(
    neighbors.map((neighbor) => neighbor.id),
    ['120', '121', '122', '299', '499', '599'],
  );
  assert.deepEqual(
    getTravelNeighbors('299').map((neighbor) => neighbor.id),
    ['199', '220', '221', '222', '399', '499'],
  );
  assert.deepEqual(
    getTravelNeighbors('399').map((neighbor) => neighbor.id),
    ['299', '320', '321', '322', '499'],
  );
  assert.deepEqual(
    getTravelNeighbors('121').map((neighbor) => neighbor.id),
    ['131', '199'],
  );
  const nation299 = neighbors.find((neighbor) => neighbor.id === '299');
  assert.equal(nation299.edge.source, 'server-zoning-point');
  assert.equal(nation299.edge.webDerived, false);
  assert.equal(nation299.direction.id, '199->299');
  assert.equal(nation299.direction.ticket.required, false);
  const island599 = neighbors.find((neighbor) => neighbor.id === '599');
  assert.equal(island599.direction.id, '199->599');
  assert.equal(island599.direction.ticket.required, false);
  assert.equal(island599.direction.ticket.needItemId, 0);
  assert.equal(island599.direction.ticket.runtimePolicy, 'not-required');
  assert.deepEqual(island599.direction.ticket.waiver, {
    policy: 'red-desert-entry-waived-v1',
    sourceRequired: true,
    sourceNeedItemId: 2031,
    sourceNeedItemType: 2,
  });
  assert.equal(
    RUNTIME_TICKET_WAIVERS[0].directionId,
    '199->599',
  );
  assert.deepEqual(getTravelNeighbors('9999'), []);
  assert.equal(getTravelNode('9999'), null);

  const allowed = validateTravel('199', '120');
  assert.equal(allowed.ok, true);
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.direct, true);
  assert.equal(allowed.edge.id, '199<->120');
  assert.equal(allowed.edge.source, 'server-zoning-point');
  assert.equal(allowed.edge.webDerived, false);
  assert.equal(allowed.direction.id, '199->120');
  assert.equal(allowed.direction.zpid, 35);
  assert.deepEqual(allowed.path, ['199', '120']);

  const ticketTravel = validateTravel('199', '599');
  assert.equal(ticketTravel.ok, true);
  assert.equal(ticketTravel.edge.source, 'server-zoning-point');
  assert.equal(ticketTravel.ticket.required, false);
  assert.equal(ticketTravel.ticket.needItemId, 0);
  assert.equal(
    ticketTravel.runtimePolicy.ticketEnforcement,
    TICKET_RUNTIME_POLICY,
  );
  const returnTicketTravel = validateTravel('599', '199');
  assert.equal(returnTicketTravel.ok, true);
  assert.equal(returnTicketTravel.ticket.required, true);
  assert.equal(returnTicketTravel.ticket.needItemId, 2030);
  assert.equal(
    returnTicketTravel.ticket.runtimePolicy,
    TICKET_RUNTIME_POLICY,
  );

  const combinedTravel = validateTravel('499', '410');
  assert.equal(combinedTravel.ok, true);
  assert.equal(combinedTravel.edge.source, 'server-combined-zone-split-mapping');
  assert.equal(combinedTravel.edge.directZoningPoint, false);
  assert.equal(combinedTravel.edge.combinedZoneMapping, true);
  assert.equal(combinedTravel.direction.id, '499->410');

  const notAdjacent = validateTravel('199', '131');
  assert.equal(notAdjacent.ok, false);
  assert.equal(notAdjacent.allowed, false);
  assert.equal(notAdjacent.code, 'TRAVEL_NOT_ADJACENT');
  assert.deepEqual(notAdjacent.path, ['199', '121', '131']);
  assert.deepEqual(
    notAdjacent.neighbors.map((neighbor) => neighbor.id),
    ['120', '121', '122', '299', '499', '599'],
  );
  assert.match(notAdjacent.message, /直接相连/);
});

test('全局传送选项可直达任意可玩节点，仍拒绝未知或原地目标', () => {
  const globalTravel = validateTravel('120', '520', { allowFromAnywhere: true });
  assert.equal(globalTravel.ok, true);
  assert.equal(globalTravel.code, 'OK_GLOBAL_TRAVEL');
  assert.equal(globalTravel.direct, false);
  assert.equal(globalTravel.edge, null);
  assert.deepEqual(globalTravel.path, ['120', '199', '599', '520']);

  const sameZone = validateTravel('120', '120', { allowFromAnywhere: true });
  assert.equal(sameZone.ok, false);
  assert.equal(sameZone.code, 'ALREADY_THERE');

  const unknownCurrent = validateTravel(null, '120');
  assert.equal(unknownCurrent.ok, false);
  assert.equal(unknownCurrent.code, 'CURRENT_ZONE_NOT_PLAYABLE');

  const unknownDestination = validateTravel('120', 'zone-unknown');
  assert.equal(unknownDestination.ok, false);
  assert.equal(unknownDestination.code, 'DESTINATION_ZONE_NOT_PLAYABLE');
});

test('返回值是独立副本，调用方修改不会污染静态传送图', () => {
  const village = getStarterVillages()[0];
  village.name = '被修改';
  village.spawn.x = -1;
  assert.equal(getStarterVillages()[0].name, '北海之国 · 图本萨');
  assert.equal(getStarterVillages()[0].spawn.x, 1038);

  const node = getTravelNode('199');
  node.arrival.x = -999;
  assert.equal(getTravelNode('199').arrival.x, 1038);

  const network = getTravelNetwork();
  network.edges[0].to = '999';
  assert.notEqual(getTravelNetwork().edges[0].to, '999');
});
