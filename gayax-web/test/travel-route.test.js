import assert from 'node:assert/strict';
import test from 'node:test';

import { findTravelRoute } from '../public/travel-route.js';
import { getTravelOverview } from '../src/travel-network.js';

test('远程地图路线按邻接边逐站规划，并保留每跳证据类型', () => {
  const overview = getTravelOverview();
  const route = findTravelRoute(overview, '199', '599');
  assert.equal(route.reachable, true);
  assert.equal(route.direct, true);
  assert.deepEqual(route.path, ['199', '599']);
  assert.equal(route.hopCount, 1);
  assert.equal(route.zoningPointHopCount, 1);
  assert.equal(route.combinedZoneMappingHopCount, 0);
  assert.equal(route.webDerivedHopCount, 0);
  assert.equal(route.ticketRequiredHopCount, 0);
  assert.deepEqual(route.hops.map((hop) => [hop.from, hop.to]), [['199', '599']]);
  assert.equal(route.hops[0].source, 'server-zoning-point');
  assert.equal(route.hops[0].zpid, 112);
  assert.equal(route.hops[0].ticketRequired, false);
  assert.equal(route.hops[0].ticket.needItemId, 0);
  assert.equal(route.hops[0].ticket.waiver.sourceNeedItemId, 2031);
  assert.ok(route.hops.every((hop) => hop.edgeId && hop.kind));

  const villageToIsland = findTravelRoute(overview, '399', '599');
  assert.deepEqual(villageToIsland.path, ['399', '299', '199', '599']);
  assert.equal(villageToIsland.hopCount, 3);
  assert.equal(villageToIsland.zoningPointHopCount, 3);
  assert.equal(villageToIsland.combinedZoneMappingHopCount, 0);
  assert.equal(villageToIsland.webDerivedHopCount, 0);
  assert.equal(villageToIsland.ticketRequiredHopCount, 0);
  assert.equal(villageToIsland.hops.at(-1).ticket.required, false);
  assert.equal(villageToIsland.hops.at(-1).ticket.waiver.sourceNeedItemId, 2031);

  const islandToVillage = findTravelRoute(overview, '599', '199');
  assert.equal(islandToVillage.direct, true);
  assert.equal(islandToVillage.ticketRequiredHopCount, 1);
  assert.equal(islandToVillage.hops[0].ticketRequired, true);
  assert.equal(islandToVillage.hops[0].ticket.needItemId, 2030);

  const combinedRoute = findTravelRoute(overview, '410', '199');
  assert.deepEqual(combinedRoute.path, ['410', '499', '199']);
  assert.equal(combinedRoute.zoningPointHopCount, 1);
  assert.equal(combinedRoute.combinedZoneMappingHopCount, 1);
  assert.equal(combinedRoute.hops[0].source, 'server-combined-zone-split-mapping');
  assert.equal(combinedRoute.hops[0].combinedZoneMapping, true);
  assert.equal(combinedRoute.hops[0].ticketRequired, false);

  const boundaryRoute = findTravelRoute(overview, '299', '499');
  assert.deepEqual(boundaryRoute.path, ['299', '499']);
  assert.equal(boundaryRoute.direct, true);
  assert.equal(boundaryRoute.webDerivedHopCount, 0);
  assert.equal(boundaryRoute.zoningPointHopCount, 1);
  assert.equal(boundaryRoute.hops[0].source, 'server-zoning-point');
  assert.equal(boundaryRoute.hops[0].zpid, 72);
});

test('全部 17 张地图可从三国新手村在四跳内到达', () => {
  const overview = getTravelOverview();
  for (const start of ['199', '299', '399']) {
    for (const node of overview.nodes) {
      const route = findTravelRoute(overview, start, node.id);
      assert.equal(route.reachable, true, `${start} -> ${node.id}`);
      assert.ok(route.hopCount <= 4, `${start} -> ${node.id}: ${route.hopCount}`);
    }
  }
  const current = findTravelRoute(overview, '199', '199');
  assert.equal(current.reachable, true);
  assert.equal(current.hopCount, 0);
  assert.deepEqual(current.path, ['199']);
});

test('未知节点返回不可达而不是猜造路线', () => {
  const overview = getTravelOverview();
  const route = findTravelRoute(overview, '199', '9999');
  assert.equal(route.reachable, false);
  assert.deepEqual(route.path, []);
  assert.equal(route.hopCount, 0);
});
