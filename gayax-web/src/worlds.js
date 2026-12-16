import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
} from './game-data.js';
import {
  getStarterVillages,
  getTravelNeighbors,
  getTravelNode,
} from './travel-network.js';
import {
  clientTerrainAlignmentSummary,
  getAlignedClientTerrain,
} from './client-terrain.js';
import { clientMapSummary } from './client-map.js';
import {
  getTerrain,
  isTerrainForbidden,
  publicTerrain,
} from './terrain.js';
import {
  buildStarterVillageProps,
  starterVillagePropPlacementSummary,
} from './village-prop-placement.js';
import {
  getEtcZoneAssetManifest,
  getEtcZoneScene,
} from './etc-zone-assets.js';
import {
  getEnvironmentSceneLayout,
  getVegetationSceneLayout,
} from './environment-assets.js';

const THEME_BY_KIND = {
  2: {
    sky: '#1d2d25',
    ground: '#7f8f6b',
    groundAlt: '#8d9d78',
    path: '#a59d82',
    pathEdge: '#d8d1b8',
    water: '#3c6a72',
    waterHi: '#7fb0b2',
    accent: '#e6b56d',
    accentSoft: '#ffe1ae',
    ink: '#1f2821',
    roof: '#42503f',
    wall: '#9aa089',
    tree: '#405c39',
    lamp: '#ffd08a',
  },
  3: {
    sky: '#172029',
    ground: '#59636b',
    groundAlt: '#646e76',
    path: '#8e877b',
    pathEdge: '#d6d0c6',
    water: '#385264',
    waterHi: '#7e9fb0',
    accent: '#d5a766',
    accentSoft: '#f5d7a3',
    ink: '#1a2026',
    roof: '#3d4349',
    wall: '#888b8c',
    tree: '#49564c',
    lamp: '#ffd38f',
  },
  default: {
    sky: '#1f2731',
    ground: '#8b877b',
    groundAlt: '#969186',
    path: '#b5aa95',
    pathEdge: '#e3dac8',
    water: '#3e6375',
    waterHi: '#83a9b8',
    accent: '#e4b06b',
    accentSoft: '#fbdab0',
    ink: '#22272d',
    roof: '#49505a',
    wall: '#9b9a94',
    tree: '#4f6150',
    lamp: '#ffd28d',
  },
};

const STARTER_VILLAGE_BY_ZONE = new Map(
  getStarterVillages().map((village) => [village.zoneId, village]),
);

export const PORTAL_GATE_INTERACTION_RADIUS = 135;
export const PORTAL_GATE_POSITION_SOURCE = 'web-replica-temporary';
export const PORTAL_GATE_MODEL_SELECTION_SOURCE = 'web-replica-temporary';
export const PORTAL_GATE_VISUAL_SOURCE = 'client-noconvert-static-model';
export const PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE =
  'web-replica-temporary-procedural-portal';
export const INTERIOR_SCENE_PRESENTATION_SOURCE =
  'web-replica-presentation-fit';
export const INTERIOR_SCENE_PRECISION = 'B-inferred/presentation-only';
export const INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const INTERIOR_SCENE_WORLD_SCALE =
  1 / INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT;
export const INTERIOR_SCENE_TEXTURE_BASE_PATH =
  '/api/etc-zone-assets/textures';
const INTERIOR_SCENE_TOB_AUDIT = Object.freeze({
  '120': Object.freeze({
    layoutRecordCount: 408,
    finiteInBoundsRecordCount: 407,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 9.353009627956446,
    nearestRenderedVertexMaxWorldUnits: 22.739689080386725,
  }),
  '220': Object.freeze({
    layoutRecordCount: 98,
    finiteInBoundsRecordCount: 98,
    invalidCoordinateRecordCount: 0,
    nearestRenderedVertexMedianWorldUnits: 8.4099743371705,
    nearestRenderedVertexMaxWorldUnits: 16.897125545934912,
  }),
  '320': Object.freeze({
    layoutRecordCount: 27,
    finiteInBoundsRecordCount: 26,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 3.523586338369305,
    nearestRenderedVertexMaxWorldUnits: 10.547511554864494,
  }),
  '520': Object.freeze({
    layoutRecordCount: 12,
    finiteInBoundsRecordCount: 12,
    invalidCoordinateRecordCount: 0,
    nearestRenderedVertexMedianWorldUnits: 8.83016322191142,
    nearestRenderedVertexMaxWorldUnits: 18.085908498390292,
  }),
});

function finiteSceneNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function validSceneBounds(bounds) {
  return Boolean(
    bounds
    && Array.isArray(bounds.min)
    && bounds.min.length === 3
    && Array.isArray(bounds.max)
    && bounds.max.length === 3
    && bounds.min.every((value) => Number.isFinite(Number(value)))
    && bounds.max.every((value) => Number.isFinite(Number(value)))
  );
}

export function buildInteriorSceneTransform({
  bounds,
  server,
  worldWidth,
  worldHeight,
}) {
  if (!validSceneBounds(bounds)) {
    throw new TypeError('室内场景缺少有效 bounds');
  }
  const serverBounds = server?.bounds;
  const serverOrigin = server?.origin;
  if (
    !serverBounds
    || !Number.isFinite(finiteSceneNumber(serverBounds.minX))
    || !Number.isFinite(finiteSceneNumber(serverBounds.minY))
    || !Number.isFinite(finiteSceneNumber(serverOrigin?.x))
    || !Number.isFinite(finiteSceneNumber(serverOrigin?.y))
    || !Number.isFinite(finiteSceneNumber(serverOrigin?.z))
  ) {
    throw new TypeError('室内场景缺少有效的服务端边界或原点');
  }
  const sourceMin = bounds.min.map(Number);
  const sourceMax = bounds.max.map(Number);
  const scale = INTERIOR_SCENE_WORLD_SCALE;
  const axisSigns = [1, 1, -1];
  const translation = {
    x: -Number(serverBounds.minX),
    y: -Number(serverOrigin.z),
    z: -Number(serverBounds.minY),
  };
  const matrix = new Float32Array([
    scale, 0, 0, 0,
    0, scale, 0, 0,
    0, 0, -scale, 0,
    translation.x, translation.y, translation.z, 1,
  ]);
  const mappedBounds = {
    min: [
      sourceMin[0] * scale + translation.x,
      sourceMin[1] * scale + translation.y,
      -sourceMax[2] * scale + translation.z,
    ],
    max: [
      sourceMax[0] * scale + translation.x,
      sourceMax[1] * scale + translation.y,
      -sourceMin[2] * scale + translation.z,
    ],
  };
  mappedBounds.size = mappedBounds.max.map(
    (value, index) => value - mappedBounds.min[index],
  );
  const sourceOrigin = {
    x: Number(serverOrigin.x) * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
    y: Number(serverOrigin.z) * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
    z: -Number(serverOrigin.y) * INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
  };
  const width = finiteSceneNumber(worldWidth) ?? Number(serverBounds.width);
  const height = finiteSceneNumber(worldHeight) ?? Number(serverBounds.height);
  const xBounds = { min: 0, max: width };
  const zBounds = { min: 0, max: height };
  return {
    scale,
    sourceToWorldRatio: INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
    axisSigns,
    reflectionAxis: 'z',
    determinantSign: -1,
    yawRadians: 0,
    translation,
    matrix: Array.from(matrix),
    sourceOrigin,
    sourceOriginWorld: {
      x: sourceOrigin.x * scale + translation.x,
      y: sourceOrigin.y * scale + translation.y,
      z: -sourceOrigin.z * scale + translation.z,
    },
    mappedBounds,
    playableHorizontalBounds: { x: xBounds, z: zBounds },
    boundsOverflow: {
      minX: Math.max(0, xBounds.min - mappedBounds.min[0]),
      maxX: Math.max(0, mappedBounds.max[0] - xBounds.max),
      minZ: Math.max(0, zBounds.min - mappedBounds.min[2]),
      maxZ: Math.max(0, mappedBounds.max[2] - zBounds.max),
    },
  };
}

function buildInteriorScene(zone, world) {
  const metadata = getEtcZoneAssetManifest();
  if (metadata.status !== 'ready') return null;
  const zoneEntry = (metadata.zones ?? []).find(
    (entry) => entry.zoneId === String(zone.id),
  );
  if (!zoneEntry || !validSceneBounds(zoneEntry.bounds)) return null;
  const sceneAsset = getEtcZoneScene(zone.id);
  if (!sceneAsset) return null;
  const transform = buildInteriorSceneTransform({
    bounds: zoneEntry.bounds,
    server: zone.server,
    worldWidth: world.width,
    worldHeight: world.height,
  });
  return {
    id: zoneEntry.id,
    zoneId: zoneEntry.zoneId,
    label: zoneEntry.label,
    modelUrl: sceneAsset.url,
    textureBasePath: INTERIOR_SCENE_TEXTURE_BASE_PATH,
    sourceEntryName: zoneEntry.sourceEntryName,
    meshSource: zoneEntry.meshSource,
    animationStatus: zoneEntry.animationStatus,
    sourceBounds: zoneEntry.bounds,
    placementSource: INTERIOR_SCENE_PRESENTATION_SOURCE,
    authoritativeCollision: false,
    precision: INTERIOR_SCENE_PRECISION,
    transform,
    mappedBounds: transform.mappedBounds,
    boundsOverflow: transform.boundsOverflow,
    textureFiles: zoneEntry.usedTextureFiles ?? [],
    sourceTextureFiles: zoneEntry.textureFiles ?? [],
    rawStatus: zoneEntry.rawStatus,
    missingOriginalPngTextures:
      zoneEntry.missingOriginalPngTextures ?? [],
    primitiveCount: zoneEntry.summary?.primitiveCount ?? 0,
    vertexCount: zoneEntry.summary?.vertexCount ?? 0,
    triangleCount: zoneEntry.summary?.triangleCount ?? 0,
    evidence: {
      scaleBasis:
        'uniform 20:1 clientWorld-to-server-world ratio cross-checked against Zone 410 and TOB coordinates',
      axisMapping:
        'scene X -> world X; scene Y -> elevation; scene Z -> reflected world Y',
      serverOrigin: {
        x: zone.server.origin.x,
        y: zone.server.origin.y,
        z: zone.server.origin.z,
        localX: zone.server.origin.localX,
        localY: zone.server.origin.localY,
      },
      sourceOrigin: transform.sourceOrigin,
      sourceOriginMappingError: 0,
      tobAlignment: {
        method:
          'finite known-layout TOB records mapped by the transform to nearest rendered scene vertex, horizontal world-unit distance',
        ...INTERIOR_SCENE_TOB_AUDIT[String(zone.id)],
      },
      collidesWithMovement: false,
    },
  };
}

function roundCoordinate(value) {
  return Math.round(value * 1000) / 1000;
}

function portalCandidateIsOpen(world, point, occupied, { allowAnchor = false } = {}) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
  const margin = allowAnchor ? 8 : 34;
  if (
    point.x < margin
    || point.y < margin
    || point.x > world.width - margin
    || point.y > world.height - margin
  ) {
    return false;
  }
  if (!allowAnchor && !canOccupy(world, point.x, point.y, 26)) {
    return false;
  }
  for (const other of occupied) {
    if (Math.hypot(point.x - other.x, point.y - other.y) < 155) {
      return false;
    }
  }
  return true;
}

function findPortalGatePosition(
  world,
  origin,
  index,
  occupied,
  { preferred = null, allowAnchor = false } = {},
) {
  if (preferred && portalCandidateIsOpen(world, preferred, occupied, { allowAnchor })) {
    return { ...preferred, exactAnchor: allowAnchor };
  }
  const angleOffset = -Math.PI / 2 + index * 0.73;
  for (const radius of [185, 235, 290, 350, 420, 500, 620]) {
    for (let step = 0; step < 18; step += 1) {
      const direction = step % 2 === 0 ? 1 : -1;
      const angle = angleOffset + direction * Math.ceil(step / 2) * (Math.PI / 9);
      const candidate = {
        x: roundCoordinate(origin.x + Math.cos(angle) * radius),
        y: roundCoordinate(origin.y + Math.sin(angle) * radius),
      };
      if (portalCandidateIsOpen(world, candidate, occupied)) {
        return { ...candidate, exactAnchor: false };
      }
    }
  }
  return {
    x: roundCoordinate(world.spawn.x),
    y: roundCoordinate(world.spawn.y),
    exactAnchor: false,
  };
}

function buildPortalGates(world) {
  const node = world.travelNode;
  const neighbors = getTravelNeighbors(world.id);
  const preferredAnchorDestinationId = node?.starterVillage && node.countryId
    ? {
        gerania: '120',
        esfargo: '220',
        elrunie: '320',
      }[node.countryId]
    : null;
  const anchor = node?.portalCoordinates
    ? {
        ...node.portalCoordinates,
        x: roundCoordinate(node.portalCoordinates.x),
        y: roundCoordinate(node.portalCoordinates.y),
      }
    : null;
  const anchorOrigin = anchor ?? {
    x: roundCoordinate(world.spawn.x),
    y: roundCoordinate(world.spawn.y),
  };
  const occupied = [];
  return neighbors.map((neighbor, index) => {
    const isPreferredAnchorNeighbor = preferredAnchorDestinationId
      ? neighbor.id === preferredAnchorDestinationId
      : index === 0;
    const preferred = isPreferredAnchorNeighbor ? anchor : null;
    const position = findPortalGatePosition(
      world,
      isPreferredAnchorNeighbor ? anchorOrigin : (anchor ?? anchorOrigin),
      index,
      occupied,
      { preferred, allowAnchor: Boolean(preferred) },
    );
    occupied.push(position);
    const usesRealAnchor = Boolean(preferred)
      && position.x === preferred.x
      && position.y === preferred.y;
    const modelAssetId = usesRealAnchor ? 'es_portal' : 'ge_portal';
    return {
      id: `gate-zone-${neighbor.id}`,
      zoneId: world.id,
      destinationZoneId: neighbor.id,
      destinationName: neighbor.name,
      destinationRole: neighbor.role,
      routeKind: neighbor.edge.kind,
      webDerived: neighbor.edge.webDerived,
      routeSource: neighbor.edge.source,
      routeEvidence: neighbor.edge.evidence,
      routeDirectionId: neighbor.direction.id,
      routeZpid: neighbor.direction.zpid ?? null,
      routeCombinedZoneMapping: Boolean(neighbor.edge.combinedZoneMapping),
      routeTicket: neighbor.direction.ticket,
      routeTicketRequired: Boolean(neighbor.direction.ticket?.required),
      routeRuntimePolicy: neighbor.edge.runtimePolicy,
      x: position.x,
      y: position.y,
      interactionRadius: PORTAL_GATE_INTERACTION_RADIUS,
      preferredAnchor: Boolean(preferred),
      exactAnchor: usesRealAnchor,
      anchorPortalId: usesRealAnchor ? node.portalId : null,
      anchorPortalCoordinates: usesRealAnchor ? anchor : null,
      anchorPortalSource: usesRealAnchor ? node.portalSource : null,
      positionSource: usesRealAnchor
        ? node.portalSource
        : PORTAL_GATE_POSITION_SOURCE,
      visualSource: PORTAL_GATE_VISUAL_SOURCE,
      proceduralFallbackVisualSource:
        PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
      modelAssetId,
      modelPath: `/api/portal-assets/meshes/${modelAssetId}.json`,
      modelSelectionSource: PORTAL_GATE_MODEL_SELECTION_SOURCE,
      modelSelectionPolicy: usesRealAnchor
        ? 'exact-portal-anchor'
        : 'web-derived-gate',
      modelVisualSource: PORTAL_GATE_VISUAL_SOURCE,
      animationStatus: 'static-only',
      originalJoinStatus: 'not-evidenced',
    };
  });
}

function buildWorld(zone) {
  if (!zone) {
    throw new Error('无法构建缺失的 Gayax Zone');
  }
  const serverBounds = zone.server?.bounds;
  const serverOrigin = zone.server?.origin;
  if (!serverBounds || !serverOrigin) {
    throw new Error(`Gayax Zone ${zone.id} 缺少服务端 ZoneData 边界或原点`);
  }
  const width = serverBounds.width;
  const height = serverBounds.height;
  const starterVillage = STARTER_VILLAGE_BY_ZONE.get(String(zone.id)) ?? null;
  const spawn = starterVillage
    ? { x: starterVillage.spawn.x, y: starterVillage.spawn.y }
    : { x: serverOrigin.localX, y: serverOrigin.localY };
  const world = {
    id: zone.id,
    name: zone.name,
    tagline: `原版 Zone ${zone.id} · ${width}×${height} 服务端坐标域`,
    width,
    height,
    spawn,
    spawnSource: starterVillage
      ? starterVillage.spawnSource
      : 'server-zonedata:origin',
    starterVillage,
    travelNode: getTravelNode(zone.id),
    theme: THEME_BY_KIND[zone.kind] || THEME_BY_KIND.default,
    obstacles: [],
    props: [],
    original: {
      zoneId: zone.id,
      kind: zone.kind,
      flags: zone.flags,
      grid: zone.grid,
      clientSize: { width: zone.width, height: zone.height },
      coordinateSpace: 'zone-local',
      server: zone.server,
    },
    terrain: getTerrain(zone.id),
    clientTerrain: getAlignedClientTerrain(zone.id),
    clientMap: clientMapSummary(zone.id),
  };
  world.interiorScene = buildInteriorScene(zone, world);
  world.portals = buildPortalGates(world);
  world.props = buildStarterVillageProps(world, { canOccupy });
  world.propSummary = starterVillagePropPlacementSummary(world);
  world.environmentScene = getEnvironmentSceneLayout(zone.id);
  world.vegetationScene = getVegetationSceneLayout(zone.id);
  return world;
}

export const WORLDS = new Map(
  GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => {
    const world = buildWorld(getZone(zoneId));
    return [world.id, world];
  }),
);

export function publicWorld(world) {
  return {
    id: world.id,
    name: world.name,
    tagline: world.tagline,
    width: world.width,
    height: world.height,
    spawn: world.spawn,
    spawnSource: world.spawnSource,
    starterVillage: world.starterVillage,
    travelNode: world.travelNode,
    theme: world.theme,
    obstacles: world.obstacles,
    props: world.props,
    propSummary: world.propSummary,
    portals: world.portals,
    portalCount: world.portals.length,
    portalAnchorCount: world.portals.filter((portal) => portal.exactAnchor).length,
    interiorScene: world.interiorScene,
    interiorSceneCount: world.interiorScene ? 1 : 0,
    propCount: world.props.length,
    propPlacementSource: world.propSummary.source,
    propJoinStatus: world.propSummary.objectSpawnJoinStatus,
    environmentScene: world.environmentScene,
    environmentSceneCount: world.environmentScene ? 1 : 0,
    vegetationScene: world.vegetationScene,
    vegetationSceneCount: world.vegetationScene ? 1 : 0,
    original: world.original,
    terrain: publicTerrain(world.terrain),
    clientTerrain: clientTerrainAlignmentSummary(world.clientTerrain),
    clientMap: world.clientMap,
  };
}

export function worldSummary(world) {
  return {
    id: world.id,
    name: world.name,
    tagline: world.tagline,
    capacity: 64,
    starterVillage: world.starterVillage,
    travelNode: world.travelNode,
    theme: {
      sky: world.theme.sky,
      accent: world.theme.accent,
      ground: world.theme.ground,
    },
    original: world.original,
    terrainReady: Boolean(world.terrain),
    portalCount: world.portals.length,
    portalAnchorCount: world.portals.filter((portal) => portal.exactAnchor).length,
    interiorScene: world.interiorScene
      ? {
          id: world.interiorScene.id,
          zoneId: world.interiorScene.zoneId,
          modelUrl: world.interiorScene.modelUrl,
          placementSource: world.interiorScene.placementSource,
          authoritativeCollision:
            world.interiorScene.authoritativeCollision,
          precision: world.interiorScene.precision,
          primitiveCount: world.interiorScene.primitiveCount,
          vertexCount: world.interiorScene.vertexCount,
          triangleCount: world.interiorScene.triangleCount,
          mappedBounds: world.interiorScene.mappedBounds,
          boundsOverflow: world.interiorScene.boundsOverflow,
        }
      : null,
    propCount: world.props.length,
    propPlacementSource: world.propSummary.source,
    propJoinStatus: world.propSummary.objectSpawnJoinStatus,
    environmentScene: world.environmentScene
      ? {
          zoneId: world.environmentScene.zoneId,
          sourceZoneIds: world.environmentScene.sourceZoneIds,
          summary: world.environmentScene.summary,
          placementStatus: world.environmentScene.placementStatus,
        }
      : null,
    vegetationScene: world.vegetationScene
      ? {
          zoneId: world.vegetationScene.zoneId,
          sourceZoneIds: world.vegetationScene.sourceZoneIds,
          summary: world.vegetationScene.summary,
          placementStatus: world.vegetationScene.placementStatus,
        }
      : null,
    terrainDimensions: world.terrain
      ? {
          mapWidth: world.terrain.mapWidth,
          mapHeight: world.terrain.mapHeight,
          tilesWidth: world.terrain.width,
          tilesHeight: world.terrain.height,
          minZ: world.terrain.heightStats.minZ,
          maxZ: world.terrain.heightStats.maxZ,
        }
      : null,
    clientTerrain: clientTerrainAlignmentSummary(world.clientTerrain),
    clientMap: world.clientMap,
  };
}

export function canOccupy(world, x, y, radius) {
  if (x < radius || y < radius || x > world.width - radius || y > world.height - radius) {
    return false;
  }

  for (const obstacle of world.obstacles) {
    const nearestX = Math.max(obstacle.x, Math.min(x, obstacle.x + obstacle.w));
    const nearestY = Math.max(obstacle.y, Math.min(y, obstacle.y + obstacle.h));
    const dx = x - nearestX;
    const dy = y - nearestY;
    if (dx * dx + dy * dy < radius * radius) {
      return false;
    }
  }
  if (world.terrain && isTerrainForbidden(world.terrain, x, y)) {
    return false;
  }
  return true;
}

export function getWorldPortal(world, portalId) {
  const id = String(portalId ?? '');
  if (!id) return null;
  return world?.portals?.find((portal) => portal.id === id) ?? null;
}

export function findNearbyWorldPortal(world, x, y) {
  if (!world?.portals?.length || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  let nearest = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const portal of world.portals) {
    const distance = Math.hypot(x - portal.x, y - portal.y);
    if (
      distance <= portal.interactionRadius
      && distance < nearestDistance
    ) {
      nearest = portal;
      nearestDistance = distance;
    }
  }
  return nearest ? { ...nearest, distance: roundCoordinate(nearestDistance) } : null;
}

export function moveWithCollision(world, x, y, dx, dy, radius) {
  let nextX = x;
  let nextY = y;

  if (canOccupy(world, nextX + dx, nextY, radius)) {
    nextX += dx;
  }
  if (canOccupy(world, nextX, nextY + dy, radius)) {
    nextY += dy;
  }
  return { x: nextX, y: nextY };
}

