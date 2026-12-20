import assert from 'node:assert/strict';
import test, { before } from 'node:test';

import {
  PORTAL_RUNTIME_EXPECTED_COUNTS,
  buildPortalRuntimeAdmissionMatrix,
} from '../src/portal-runtime-admission.js';
import {
  getTravelNetwork,
} from '../src/travel-network.js';
import {
  ZONE299_BOUNDS,
  ZONE299_DOOR_PINS,
  ZONE299_GLOBAL_GATE_CENSUS,
  ZONE299_LEGACY_ZPID_PINS,
  ZONE299_PORTAL_ANCHOR_PINS,
  ZONE299_ROUTE_BINDING_PINS,
  ZONE299_SHARD_PINS,
  ZONE299_SHARD_ZONE_IDS,
  ZONE299_SHARED_EDGE_PINS,
  ZONE299_TRAVEL_AUTHORITY_SCHEMA,
  ZONE299_TRAVEL_AUTHORITY_STATUS,
  ZONE299_TRAVEL_ERROR_CODES,
  ZONE299_TRAVEL_SOURCE_PINS,
  Zone299TravelAuthorityError,
  buildZone299TravelAuthority,
  getZone299TravelAuthority,
  loadZone299TravelAuthorityInputs,
} from '../src/zone299-travel-authority.js';
import {
  WORLDS,
} from '../src/worlds.js';

const EXPECTED_ROUTE_ORDER = Object.freeze([
  ['199->299', 43, 'direct', 'G09'],
  ['220->299', 40, 'heuristic', 'G12'],
  ['221->299', 42, 'no-evidence', 'G13'],
  ['222->299', 52, 'no-evidence', 'G14'],
  ['299->199', 44, 'direct', 'G15'],
  ['299->220', 39, 'heuristic', 'G16'],
  ['299->221', 41, 'no-evidence', 'G17'],
  ['299->222', 51, 'no-evidence', 'G18'],
  ['299->399', 49, 'direct', 'G19'],
  ['299->499', 72, 'no-evidence', 'G20'],
  ['399->299', 50, 'direct', 'G24'],
  ['499->299', 71, 'no-evidence', 'G31'],
]);

let liveInputs;
let authority;

function cloneSceneTravelPatch(scene, travelPatch) {
  return {
    ...scene,
    travel: {
      ...scene.travel,
      ...travelPatch,
    },
  };
}

function withPortalPatch(scene, portalId, patch) {
  return cloneSceneTravelPatch(scene, {
    portals: scene.travel.portals.map((portal) => (
      Number(portal.id) === portalId
        ? { ...portal, ...patch }
        : portal
    )),
  });
}

function withClientMapOrientation(clientMap, zoneId, orientation) {
  return {
    ...clientMap,
    maps: clientMap.maps.map((map) => {
      if (Number(map.sourceZoneId) !== zoneId) return map;
      return {
        ...map,
        presentation: {
          ...map.presentation,
          pixelMapping: {
            ...map.presentation.pixelMapping,
            orientation,
          },
        },
      };
    }),
  };
}

function withWorldRectOverride(clientMap, zoneId, worldRect) {
  return {
    ...clientMap,
    worldBaseMaps: clientMap.worldBaseMaps.map((worldMap) => {
      if (String(worldMap.worldZoneId) !== '299') return worldMap;
      return {
        ...worldMap,
        layers: worldMap.layers.map((layer) => (
          Number(layer.id) === zoneId
            ? { ...layer, worldRect }
            : layer
        )),
      };
    }),
  };
}

function assertAuthorityError(fn, code) {
  assert.throws(
    fn,
    (error) => (
      error instanceof Zone299TravelAuthorityError
      && error.code === code
    ),
  );
}

before(() => {
  liveInputs = loadZone299TravelAuthorityInputs();
  authority = getZone299TravelAuthority();
});

test('Zone 299 权威合同冻结来源、状态与只读边界', () => {
  assert.equal(authority.schema, ZONE299_TRAVEL_AUTHORITY_SCHEMA);
  assert.equal(authority.schemaVersion, 1);
  assert.equal(authority.status, ZONE299_TRAVEL_AUTHORITY_STATUS);
  assert.equal(authority.evidenceId, 'E201');
  assert.equal(authority.staticOnly, true);
  assert.equal(authority.runtimeClaim, false);
  assert.equal(authority.originalParityClaimed, false);
  assert.equal(authority.evidenceBoundary.evidenceGrade, 'C');
  assert.equal(authority.evidenceBoundary.sourceArchivesReadOnly, true);
  assert.deepEqual(
    authority.evidenceBoundary.sourcePins,
    ZONE299_TRAVEL_SOURCE_PINS,
  );
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(ZONE299_TRAVEL_SOURCE_PINS).map(([key, pin]) => [
        key,
        { bytes: pin.bytes, sha256: pin.sha256 },
      ]),
    ),
    {
      zoningPoints: {
        bytes: 236_956,
        sha256:
          '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
      },
      clientMap: {
        bytes: 251_819,
        sha256:
          'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
      },
      portalAssets: {
        bytes: 53_234,
        sha256:
          '095c4183dc52df11156f076e3e79093e4a4d38102fb96f40789823cdcd41e13f',
      },
      zone299Scene: {
        bytes: 15_421_331,
        sha256:
          '5fa74873030e1420da47d1a60f5cdfd095d9ab6d833a32ae7b97ad88feda3cab',
      },
    },
  );
  assert.deepEqual(authority.parent.bounds, ZONE299_BOUNDS);
  assert.equal(authority.parent.zoneId, 299);
  assert.equal(authority.parent.name, '辽野之国');
  assert.equal(authority.parent.childZonesAreActiveTravelNodes, false);
  assert.deepEqual(
    authority.parent.childZoneIds,
    [...ZONE299_SHARD_ZONE_IDS],
  );
});

test('五个子区按 y-down 父区矩形精确拼合，且不作为独立传送节点', () => {
  assert.equal(authority.shards.length, 5);
  assert.deepEqual(
    authority.shards.map((shard) => shard.zoneId),
    [...ZONE299_SHARD_ZONE_IDS],
  );
  for (const shard of authority.shards) {
    const pin = ZONE299_SHARD_PINS.find(
      (entry) => entry.zoneId === shard.zoneId,
    );
    assert.ok(pin);
    assert.equal(shard.name, pin.name);
    assert.equal(shard.role, 'scene-shard');
    assert.equal(shard.activeTravelNode, false);
    assert.deepEqual(shard.bounds, pin.bounds);
    assert.deepEqual(shard.parentLocalRect, pin.parentLocalRect);
    assert.deepEqual(shard.parentTerrainTile, [...pin.parentTerrainTile]);
    assert.deepEqual(
      {
        x: shard.bounds.minX - ZONE299_BOUNDS.minX,
        y: shard.bounds.minY - ZONE299_BOUNDS.minY,
        width: shard.bounds.width,
        height: shard.bounds.height,
      },
      shard.parentLocalRect,
    );
    assert.equal(shard.baseMap.orientation, 'y-down');
    assert.equal(shard.baseMap.flipY, false);
    assert.equal(shard.baseMap.width, 1024);
    assert.equal(shard.baseMap.height, 1024);
    assert.equal(shard.baseMap.bytes, pin.baseMapBytes);
    assert.equal(shard.baseMap.sha256, pin.baseMapSha256);
    assert.equal(shard.tob.bytes, pin.tobBytes);
    assert.equal(shard.tob.sha256, pin.tobSha256);
    assert.equal(shard.tob.recordCount, pin.tobRecordCount);
  }
  assert.deepEqual(
    authority.sharedEdges,
    ZONE299_SHARED_EDGE_PINS,
  );
  assert.equal(
    authority.parent.staticBaseMapCoverage.coveredArea,
    125_000_000,
  );
  assert.equal(
    authority.parent.staticBaseMapCoverage.uncoveredArea,
    115_000_000,
  );
  assert.equal(
    authority.parent.staticBaseMapCoverage.coverageRatio,
    125_000_000 / 240_000_000,
  );
  assert.deepEqual(
    authority.sharedEdges.map((edge) => edge.zoneIds),
    [[200, 204], [201, 202], [202, 203], [203, 204]],
  );
});

test('8 个 Portal 锚点的父区/子区坐标与 1024² y-down 贴图投影精确一致', () => {
  assert.equal(authority.portalAnchors.length, 8);
  assert.deepEqual(
    authority.portalAnchors.map((anchor) => anchor.portalId),
    ZONE299_PORTAL_ANCHOR_PINS.map((pin) => pin.portalId),
  );
  for (const anchor of authority.portalAnchors) {
    const pin = ZONE299_PORTAL_ANCHOR_PINS.find(
      (entry) => entry.portalId === anchor.portalId,
    );
    const shard = authority.shards.find(
      (entry) => entry.zoneId === anchor.childZoneId,
    );
    assert.ok(pin && shard);
    assert.equal(anchor.nameId, pin.nameId);
    assert.equal(anchor.name, pin.name);
    assert.equal(anchor.childZoneId, pin.childZoneId);
    assert.equal(anchor.childZoneName, shard.name);
    assert.equal(anchor.playableZone, false);
    assert.deepEqual(anchor.serverGlobal, pin.serverGlobal);
    assert.deepEqual(anchor.childLocal, pin.childLocal);
    assert.deepEqual(anchor.parentLocal, pin.parentLocal);
    assert.deepEqual(
      {
        x: anchor.serverGlobal.x - shard.bounds.minX,
        y: anchor.serverGlobal.y - shard.bounds.minY,
      },
      anchor.childLocal,
    );
    assert.deepEqual(
      {
        x: anchor.serverGlobal.x - ZONE299_BOUNDS.minX,
        y: anchor.serverGlobal.y - ZONE299_BOUNDS.minY,
      },
      anchor.parentLocal,
    );
    assert.equal(anchor.childBaseMap.orientation, 'y-down');
    assert.equal(anchor.childBaseMap.flipY, false);
    assert.deepEqual(anchor.childBaseMap.texel, pin.childTexel);
    assert.deepEqual(anchor.childBaseMap.uv, pin.childUv);
    assert.equal(
      anchor.childBaseMap.texel.x,
      Math.floor(anchor.childBaseMap.continuousTexel.x),
    );
    assert.equal(
      anchor.childBaseMap.texel.y,
      Math.floor(anchor.childBaseMap.continuousTexel.y),
    );
    assert.equal(anchor.parentAtlas.orientation, 'y-down');
    assert.equal(anchor.parentAtlas.flipY, false);
    assert.deepEqual(anchor.parentAtlas.texel, pin.parentTexel);
    assert.deepEqual(anchor.parentAtlas.uv, pin.parentUv);
    assert.equal(
      anchor.parentAtlas.texel.x,
      Math.floor(anchor.parentAtlas.continuousTexel.x),
    );
    assert.equal(
      anchor.parentAtlas.texel.y,
      Math.floor(anchor.parentAtlas.continuousTexel.y),
    );
  }
  const portal20101 = authority.portalAnchors.find(
    (anchor) => anchor.portalId === 20101,
  );
  assert.deepEqual(portal20101.childBaseMap.texel, { x: 754, y: 235 });
  assert.deepEqual(portal20101.childBaseMap.uv, { u: 0.737, v: 0.2298 });
  assert.deepEqual(portal20101.parentAtlas.texel, { x: 956, y: 695 });
  assert.deepEqual(
    portal20101.parentAtlas.uv,
    { u: 0.93425, v: 0.679083 },
  );
  const portal20102 = authority.portalAnchors.find(
    (anchor) => anchor.portalId === 20102,
  );
  assert.deepEqual(portal20102.childBaseMap.texel, { x: 116, y: 751 });
  assert.deepEqual(portal20102.childBaseMap.uv, { u: 0.1134, v: 0.734 });
});

test('Zone 299 的 12 条有向路由与 17-Zone 图、原始 ZoningPoint 行零漂移', () => {
  const graph = authority.activeTravelGraph;
  assert.equal(graph.activeZoneCount, 17);
  assert.equal(graph.directedEdgeCount, 34);
  assert.equal(graph.undirectedPairCount, 17);
  assert.equal(graph.reciprocalPairCount, 17);
  assert.deepEqual(graph.isolatedZoneIds, ['410']);
  assert.deepEqual(graph.excludedShardZoneIds, [...ZONE299_SHARD_ZONE_IDS]);
  assert.equal(
    graph.activeZoneIds.some((zoneId) => ZONE299_SHARD_ZONE_IDS.includes(zoneId)),
    false,
  );
  assert.equal(graph.routes.length, 12);
  assert.deepEqual(
    graph.routes.map((route) => [
      route.id,
      route.zpid,
      route.binding.evidenceClass,
      route.binding.gateCode,
    ]),
    EXPECTED_ROUTE_ORDER,
  );
  const routeIds = new Set(graph.routes.map((route) => route.id));
  for (const route of graph.routes) {
    assert.equal(routeIds.has(`${route.to}->${route.from}`), true);
    assert.equal(route.ticket.required, false);
    assert.equal(route.staticZoningPointAvailable, true);
    assert.equal(route.runtimeClosed, false);
    assert.equal(route.binding.runtimeStatus, 'open');
    assert.equal(route.binding.webApplyAllowed, false);
    assert.equal(route.zpid === 101 || route.zpid === 102, false);
  }
  const g09 = graph.routes.find((route) => route.binding.gateCode === 'G09');
  assert.deepEqual(g09.triggerBox, {
    min: { x: -354.5, y: 38018.3984375, z: -500 },
    max: { x: -307.5, y: 38062.3984375, z: 1000 },
  });
  assert.deepEqual(g09.delta, {
    dx: 9998.599609375,
    dy: -36166.8984375,
    dz: 250,
    dh: 0,
  });
  assert.deepEqual(g09.raw, {
    sourcePhysicalIndex: 42,
    sourceOffset: 2646,
    sourceRecordSha256:
      'd1db8c81f0335eb721a1aa207cb4758ed78bb71d9859f9ffd7fb2fb1215172b6',
  });

  const network = getTravelNetwork();
  assert.deepEqual(network.zone299, getZone299TravelAuthority());
  assert.equal(network.playableZoneCount, 17);
  assert.equal(
    network.nodes.some((node) => ZONE299_SHARD_ZONE_IDS.includes(Number(node.id))),
    false,
  );
  assert.equal(network.edges.length, 18);
  for (const route of graph.routes) {
    const edge = network.edges.find(
      (entry) => entry.directions.some(
        (direction) => direction.id === route.id,
      ),
    );
    assert.ok(edge, `缺少 network edge ${route.id}`);
    const direction = edge.directions.find(
      (entry) => entry.id === route.id,
    );
    assert.deepEqual(
      [edge.from, edge.to].sort((left, right) => Number(left) - Number(right)),
      [route.from, route.to].sort((left, right) => Number(left) - Number(right)),
    );
    assert.equal(edge.kind, route.kind);
    assert.equal(edge.directZoningPoint, true);
    assert.equal(direction.zpid, route.zpid);
    assert.deepEqual(direction.triggerBox, route.triggerBox);
    assert.deepEqual(direction.delta, route.delta);
    assert.deepEqual(direction.ticket, route.ticket);
  }
  assert.deepEqual(
    network.zone299.routeBindingCensus,
    {
      total: 12,
      inbound: 6,
      outbound: 6,
      direct: 4,
      heuristic: 2,
      noEvidence: 6,
      zone299SceneType6Portal1Count: 2,
      directEndpointsTouchingZone299: 4,
    },
  );
});

test('legacy ZPID 101/102 仅保留为 internal-child 证据，不进入活跃图', () => {
  assert.equal(authority.legacyZpidRows.length, 2);
  assert.deepEqual(
    authority.legacyZpidRows.map((row) => [
      row.zpid,
      row.fromZoneId,
      row.toZoneId,
      row.scope,
    ]),
    [
      [101, 204, 200, 'internal-child'],
      [102, 200, 204, 'internal-child'],
    ],
  );
  for (const pin of ZONE299_LEGACY_ZPID_PINS) {
    const row = authority.legacyZpidRows.find(
      (entry) => entry.zpid === pin.zpid,
    );
    assert.ok(row);
    assert.equal(row.classification, 'legacy-scene-shard-boundary-not-active-travel-edge');
    assert.equal(row.includedInActiveGraph, false);
    assert.equal(row.activeTravelNode, false);
    assert.equal(row.runtimeTriggerLinked, false);
    assert.equal(row.webApplyAllowed, false);
    assert.equal(row.triggerInsideSourceBounds, false);
    assert.equal(row.triggerInsideTargetBounds, true);
    assert.deepEqual(row.triggerBox, pin.triggerBox);
    assert.deepEqual(row.delta, pin.delta);
    assert.equal(row.raw.sourcePhysicalIndex, pin.sourcePhysicalIndex);
    assert.equal(row.raw.sourceOffset, pin.sourceOffset);
    assert.equal(row.raw.sourceRecordSha256, pin.sourceRecordSha256);
  }
  const network = getTravelNetwork();
  assert.equal(
    network.edges.some(
      (edge) => edge.from === '200' || edge.to === '200'
        || edge.from === '204' || edge.to === '204',
    ),
    false,
  );
});

test('3 个 door ObjectSpawn 精确落在子区 204，运行态 Event/转换保持 open', () => {
  assert.equal(authority.doors.length, 3);
  assert.deepEqual(
    authority.doors.map((door) => door.objectSpawnId),
    ZONE299_DOOR_PINS.map((pin) => pin.objectSpawnId),
  );
  for (const pin of ZONE299_DOOR_PINS) {
    const door = authority.doors.find(
      (entry) => entry.objectSpawnId === pin.objectSpawnId,
    );
    assert.ok(door);
    assert.equal(door.spawnGroupId, pin.spawnGroupId);
    assert.equal(door.objectId, pin.objectId);
    assert.equal(door.sourcePhysicalIndex, pin.sourcePhysicalIndex);
    assert.equal(door.childZoneId, 204);
    assert.deepEqual(door.serverGlobal, pin.serverGlobal);
    assert.deepEqual(door.childLocal, pin.childLocal);
    assert.deepEqual(
      {
        x: door.serverGlobal.x - 1000,
        y: door.serverGlobal.y - 3000,
      },
      pin.childLocal,
    );
    assert.equal(door.object.nameId, pin.object.nameId);
    assert.equal(door.object.name, pin.object.name);
    assert.equal(door.object.model, 2001);
    assert.equal(door.object.category, 11);
    assert.equal(door.object.categoryLabel, 'door');
    assert.equal(door.spawnGroup.eventId, 0);
    assert.equal(door.spawnGroup.typeCode, 2);
    assert.equal(door.spawnGroup.typeLabel, 'SPAWN_NPC');
    assert.equal(door.spawnGroup.linkMobFlag, 0);
    assert.equal(door.spawnGroup.linkMobRadius, 0);
    assert.equal(door.sourceGroupType, 'SPAWN_NPC');
    assert.equal(door.groupTypeAnomaly, true);
    assert.equal(door.activeTravelNode, false);
    assert.equal(door.runtimeTriggerLinked, false);
    assert.equal(door.eventRuntimeStatus, 'open');
    assert.equal(door.doorRuntimeConversion, 'open');
    assert.equal(door.webApplyAllowed, false);
  }
});

test('direct/heuristic/no-evidence 绑定分层为 4/2/6，portal_1 保持 metadata-only', () => {
  assert.deepEqual(
    authority.directPortalBindings.gates.map((gate) => [
      gate.gateCode,
      gate.routeZpid,
      gate.tobKey,
      gate.sourceZoneId,
      gate.recordIndex,
    ]),
    [
      ['G09', 43, 'z103:411', 103, 411],
      ['G15', 44, 'z203:28', 203, 28],
      ['G19', 49, 'z203:453', 203, 453],
      ['G24', 50, 'z303:75', 303, 75],
    ],
  );
  assert.equal(authority.directPortalBindings.zone299SceneType6Portal1Count, 2);
  assert.equal(authority.directPortalBindings.runtimeClosed, false);
  assert.equal(authority.directPortalBindings.webApplyAllowed, false);
  const heuristicGates = authority.activeTravelGraph.routes
    .filter((route) => route.binding.evidenceClass === 'heuristic')
    .map((route) => route.binding.gateCode);
  assert.deepEqual(heuristicGates, ['G12', 'G16']);
  const g12 = authority.activeTravelGraph.routes.find(
    (route) => route.binding.gateCode === 'G12',
  );
  const g16 = authority.activeTravelGraph.routes.find(
    (route) => route.binding.gateCode === 'G16',
  );
  assert.equal(g12.binding.candidateModelId, 'es_portal');
  assert.equal(g12.binding.selectedModelId, null);
  assert.equal(g12.binding.heuristicAnchor.anchorPortalId, 22001);
  assert.equal(g16.binding.heuristicAnchor.anchorPortalId, 20101);
  assert.equal(g16.binding.selectedModelId, null);
  const noEvidence = authority.activeTravelGraph.routes
    .filter((route) => route.binding.evidenceClass === 'no-evidence')
    .map((route) => route.binding.gateCode);
  assert.deepEqual(
    noEvidence,
    ['G13', 'G14', 'G17', 'G18', 'G20', 'G31'],
  );
  for (const route of authority.activeTravelGraph.routes) {
    assert.equal(route.binding.webApplyAllowed, false);
  }
  assert.equal(authority.globalGateCensus.total, 36);
  assert.equal(authority.globalGateCensus.direct, 4);
  assert.equal(authority.globalGateCensus.heuristic, 6);
  assert.equal(authority.globalGateCensus.noEvidence, 26);
  assert.equal(authority.globalGateCensus.runtimeOpen, 36);
  assert.equal(authority.globalGateCensus.runtimeClosed, 0);

  const portal1 = authority.portal1;
  assert.equal(portal1.modelId, 'portal_1');
  assert.equal(portal1.metadataOnly, true);
  assert.equal(portal1.runtimeStatus, 'blocked-metadata-only');
  assert.equal(
    portal1.runtimeBlockReason,
    'PORTAL_1_RUNTIME_BLOCKED_METADATA_ONLY',
  );
  assert.equal(portal1.webApplyAllowed, false);
  assert.equal(portal1.runtimeClosed, false);
  assert.equal(portal1.artifact.model.bytes, 12_205);
  assert.equal(
    portal1.artifact.model.sha256,
    '675d5111f6a63610177ae157c0b694436cb028cd63572c40ca94b0c53704b98c',
  );
  assert.equal(portal1.artifact.nif.bytes, 582_544);
  assert.equal(
    portal1.artifact.nif.sha256,
    '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
  );
  assert.equal(portal1.artifact.texture.bytes, 6_368);
  assert.equal(
    portal1.artifact.texture.sha256,
    'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
  );
  assert.equal(portal1.staticMesh.sourceShapeCount, 2);
  assert.equal(portal1.staticMesh.renderablePrimitiveCount, 0);
  assert.equal(portal1.staticMesh.vertexCount, 0);
  assert.equal(portal1.staticMesh.triangleCount, 0);
  assert.equal(portal1.particles.slotCount, 8_060);
  assert.equal(portal1.particles.activeParticleCount, 1_279);
  assert.equal(portal1.particles.runtimeStatus, 'open');
  assert.equal(portal1.particles.grow, 0.3333333432674408);
  assert.equal(portal1.particles.fade, 0.3333333432674408);
  assert.deepEqual(portal1.runtimeBoundaries, {
    runtimeExecutionClaim: false,
    runtimeVisibility: 'open-runtime-unobserved',
    modelPlayback: 'open-runtime-unobserved',
    particlePlayback: 'open-runtime-unobserved',
    authoritativeCollision: 'open-runtime-unobserved',
    eventBinding: 'open-runtime-unobserved',
    onlineLanding: 'open-runtime-unobserved',
    reconnect: 'open-runtime-unobserved',
  });
});

test('当前 WORLDS 与 RF-W039 冻结矩阵保持 4 个隐藏 portal_1 门和 36 门全 blocked', () => {
  const allPortals = [...WORLDS.values()].flatMap((world) => world.portals);
  assert.equal(allPortals.length, 36);
  assert.equal(allPortals.filter((portal) => portal.modelAssetId === 'portal_1').length, 4);
  assert.equal(allPortals.filter((portal) => portal.modelAssetId === 'es_portal').length, 6);
  assert.equal(allPortals.filter((portal) => portal.modelAssetId === 'ge_portal').length, 26);
  assert.equal(allPortals.filter((portal) => portal.visible).length, 0);
  assert.equal(allPortals.filter((portal) => portal.visibleInWorld).length, 0);
  for (const gate of authority.directPortalBindings.gates) {
    const world = WORLDS.get(String(gate.zoneId));
    const portal = world.portals.find(
      (entry) => entry.destinationZoneId === String(gate.destinationZoneId)
        && entry.routeZpid === gate.routeZpid,
    );
    assert.ok(portal, `缺少世界门 ${gate.gateCode}`);
    assert.equal(portal.modelAssetId, 'portal_1');
    assert.equal(portal.visible, false);
    assert.equal(portal.visibleInWorld, false);
    assert.equal(portal.animationStatus, 'metadata-only-runtime-blocked');
    assert.equal(
      portal.modelSelectionSource,
      'e165-direct-tob-type6-active-zoningpoint',
    );
  }
  assert.deepEqual(
    PORTAL_RUNTIME_EXPECTED_COUNTS,
    {
      total: 36,
      direct: 4,
      heuristic: 6,
      noEvidence: 26,
      unclosedDirect: 32,
      currentWebVisible: 0,
      currentWebRendered: 0,
      currentWebModelMismatch: 4,
    },
  );
  const matrix = buildPortalRuntimeAdmissionMatrix();
  assert.equal(matrix.gates.length, 36);
  assert.equal(matrix.summary.totalGates, 36);
  assert.equal(matrix.summary.directGateCount, 4);
  assert.equal(matrix.summary.heuristicGateCount, 6);
  assert.equal(matrix.summary.noEvidenceGateCount, 26);
  assert.equal(matrix.summary.webRenderableGateCount, 0);
  assert.equal(matrix.summary.currentWebVisibleGateCount, 0);
  assert.ok(
    matrix.gates.every((gate) => (
      gate.admissionDecision === 'blocked'
      && gate.visible === false
      && gate.visibleInWorld === false
      && gate.modelFetchAllowed === false
    )),
  );
  const zone299Gates = matrix.gates.filter((gate) => (
    gate.zoneId === 299 || gate.destinationZoneId === 299
  ));
  assert.equal(zone299Gates.length, 12);
  assert.equal(zone299Gates.filter((gate) => gate.resourceBindingClass === 'direct').length, 4);
  assert.equal(zone299Gates.filter((gate) => gate.resourceBindingClass === 'heuristic').length, 2);
  assert.equal(zone299Gates.filter((gate) => gate.resourceBindingClass === 'no-evidence').length, 6);
});

test('权威合同对缺失、Y-up/镜像、路由、door 与 portal_1 漂移 fail-closed', () => {
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      portalAssetsArchive: null,
    }),
    ZONE299_TRAVEL_ERROR_CODES.INPUT_MISSING,
  );

  const yUpClientMap = withClientMapOrientation(
    liveInputs.clientMapArchive,
    201,
    'world-y-up',
  );
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      clientMapArchive: yUpClientMap,
    }),
    ZONE299_TRAVEL_ERROR_CODES.ORIENTATION_DRIFT,
  );

  const mirroredScene = withPortalPatch(
    liveInputs.zone299SceneArchive,
    20101,
    { y: 8000 + 13000 - 9149 },
  );
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      zone299SceneArchive: mirroredScene,
    }),
    ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
  );

  const outOfBoundsScene = withPortalPatch(
    liveInputs.zone299SceneArchive,
    20101,
    { y: 99999 },
  );
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      zone299SceneArchive: outOfBoundsScene,
    }),
    ZONE299_TRAVEL_ERROR_CODES.ANCHOR_GEOMETRY_INVALID,
  );

  const driftedZoningPoints = {
    ...liveInputs.zoningPointArchive,
    graph: {
      ...liveInputs.zoningPointArchive.graph,
      directedEdges: liveInputs.zoningPointArchive.graph.directedEdges.map(
        (edge) => (
          edge.id === '299->199'
            ? { ...edge, zpid: 999 }
            : edge
        ),
      ),
    },
  };
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      zoningPointArchive: driftedZoningPoints,
    }),
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
  );

  const missingDoorScene = {
    ...liveInputs.zone299SceneArchive,
    spawns: {
      ...liveInputs.zone299SceneArchive.spawns,
      objectSpawns: {
        ...liveInputs.zone299SceneArchive.spawns.objectSpawns,
        records: liveInputs.zone299SceneArchive.spawns.objectSpawns.records
          .filter((record) => Number(record?.ObjectSpawnId) !== 29933180),
      },
    },
  };
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      zone299SceneArchive: missingDoorScene,
    }),
    ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
  );

  const forgedPortal1 = {
    ...liveInputs.portalAssetsArchive,
    models: liveInputs.portalAssetsArchive.models.map((model) => (
      model.id === 'portal_1'
        ? {
            ...model,
            summary: {
              ...model.summary,
              primitiveCount: 1,
            },
          }
        : model
    )),
  };
  assertAuthorityError(
    () => buildZone299TravelAuthority({
      ...liveInputs,
      portalAssetsArchive: forgedPortal1,
    }),
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
  );
});

test('输出不可被源对象污染，且显式忽略 stale worldRect 元数据', () => {
  const first = getZone299TravelAuthority();
  first.shards[0].name = 'mutated';
  first.activeTravelGraph.routes[0].zpid = -1;
  const second = getZone299TravelAuthority();
  assert.equal(second.shards[0].name, '威灵山脉');
  assert.equal(second.activeTravelGraph.routes[0].zpid, 43);

  const built = buildZone299TravelAuthority(liveInputs);
  assert.equal(Object.isFrozen(built), true);
  assert.equal(Object.isFrozen(built.shards), true);
  assert.equal(Object.isFrozen(built.shards[0].bounds), true);
  assert.equal(Object.isFrozen(built.activeTravelGraph.routes[0]), true);

  const clientMapWithBogusWorldRect = withWorldRectOverride(
    liveInputs.clientMapArchive,
    200,
    { minX: 999999, minY: 999999, maxX: 999999, maxY: 999999 },
  );
  const fromBogusWorldRect = buildZone299TravelAuthority({
    ...liveInputs,
    clientMapArchive: clientMapWithBogusWorldRect,
  });
  assert.deepEqual(
    fromBogusWorldRect.shards[0].parentLocalRect,
    ZONE299_SHARD_PINS[0].parentLocalRect,
  );
  assert.deepEqual(fromBogusWorldRect.sharedEdges, ZONE299_SHARED_EDGE_PINS);
});
