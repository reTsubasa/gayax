import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
} from './game-data.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  COMBINED_ZONE_EXIT_BAND_SOURCE,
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
  clientDetailWorldLayout,
  summarizeClientDetailLayout,
} from './client-detail.js';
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
  getEtcZoneSceneIdentity,
} from '../public/etc-zone-identity.js';
import {
  resolvePortal1DirectGateBinding,
} from '../public/rf-w064-portal1-direct-gate-contract.js';
import {
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from './environment-assets.js';
import {
  ZONE_299_RUNTIME_METADATA_SCHEMA,
  isZone299SceneManifestMissingError,
  loadZone299RuntimeScenes,
} from './zone299-scene-manifest.js';
import { getWaterAssetManifest } from './water-assets.js';
import {
  createWaterRuntimeWiring,
  summarizeWaterRuntimeWorldPayload,
} from './water-runtime-wiring.js';

const WATER_RUNTIME_WIRING = createWaterRuntimeWiring({
  metadata: getWaterAssetManifest(),
});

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
export const ZONING_TRANSITION_POSITION_SOURCE =
  'server-zoning-point-trigger-box-projection';
export const COMBINED_ZONE_TRANSITION_POSITION_SOURCE =
  'server-combined-zone-split-mapping';
export const PORTAL_GATE_MODEL_SELECTION_SOURCE = 'web-replica-temporary';
export const PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE =
  'e165-direct-tob-type6-active-zoningpoint';
export const PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY =
  'original-direct-tob-type6-active-zoningpoint';
export const PORTAL_GATE_PORTAL1_ANIMATION_STATUS =
  'metadata-only-runtime-blocked';
export const PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS =
  'e165-static-direct-binding-evidenced';
export const PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS =
  'open-runtime-unobserved';
export const PORTAL_GATE_VISUAL_SOURCE = 'client-noconvert-static-model';
export const PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE =
  'web-replica-temporary-procedural-portal';
export { COMBINED_ZONE_EXIT_BAND };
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
  '121': Object.freeze({
    layoutRecordCount: 137,
    finiteInBoundsRecordCount: 136,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 5.07730547164511,
    nearestRenderedVertexMaxWorldUnits: 28.064540582564746,
  }),
  '131': Object.freeze({
    layoutRecordCount: 0,
    finiteInBoundsRecordCount: 0,
    invalidCoordinateRecordCount: 0,
    nearestRenderedVertexMedianWorldUnits: null,
    nearestRenderedVertexMaxWorldUnits: null,
    status: 'no-known-layout-samples',
  }),
  '220': Object.freeze({
    layoutRecordCount: 98,
    finiteInBoundsRecordCount: 98,
    invalidCoordinateRecordCount: 0,
    nearestRenderedVertexMedianWorldUnits: 8.4099743371705,
    nearestRenderedVertexMaxWorldUnits: 16.897125545934912,
  }),
  '221': Object.freeze({
    layoutRecordCount: 70,
    finiteInBoundsRecordCount: 69,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 4.40041848706841,
    nearestRenderedVertexMaxWorldUnits: 13.124375223457221,
  }),
  '222': Object.freeze({
    layoutRecordCount: 0,
    finiteInBoundsRecordCount: 0,
    invalidCoordinateRecordCount: 0,
    nearestRenderedVertexMedianWorldUnits: null,
    nearestRenderedVertexMaxWorldUnits: null,
    status: 'no-known-layout-samples',
  }),
  '320': Object.freeze({
    layoutRecordCount: 27,
    finiteInBoundsRecordCount: 26,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 3.523586338369305,
    nearestRenderedVertexMaxWorldUnits: 10.547511554864494,
  }),
  '321': Object.freeze({
    layoutRecordCount: 152,
    finiteInBoundsRecordCount: 151,
    invalidCoordinateRecordCount: 1,
    nearestRenderedVertexMedianWorldUnits: 4.357712776742786,
    nearestRenderedVertexMaxWorldUnits: 14.320162045713563,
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
  const identity = getEtcZoneSceneIdentity(zone.id);
  if (!identity) return null;
  const metadata = getEtcZoneAssetManifest();
  if (metadata.status !== 'ready') return null;
  const zoneEntry = (metadata.zones ?? []).find(
    (entry) => entry.zoneId === identity.assetZoneId,
  );
  if (!zoneEntry || !validSceneBounds(zoneEntry.bounds)) return null;
  const sceneAsset = getEtcZoneScene(identity.assetZoneId);
  if (!sceneAsset) return null;
  const transform = buildInteriorSceneTransform({
    bounds: zoneEntry.bounds,
    server: zone.server,
    worldWidth: world.width,
    worldHeight: world.height,
  });
  const tobAlignment = INTERIOR_SCENE_TOB_AUDIT[identity.assetZoneId];
  if (!tobAlignment) return null;
  return {
    id: `z${identity.logicalZoneId}`,
    zoneId: identity.logicalZoneId,
    logicalZoneId: identity.logicalZoneId,
    assetZoneId: identity.assetZoneId,
    modelId: `z${identity.assetZoneId}`,
    label: identity.isAlias
      ? `${zone.name}（共享 z${identity.assetZoneId} 场景）`
      : zoneEntry.label,
    aliasIdentity: { ...identity },
    aliasProvenance: identity.isAlias
      ? {
          logicalZoneId: identity.logicalZoneId,
          assetZoneId: identity.assetZoneId,
          sourceEntryName: zoneEntry.sourceEntryName,
          aliasRule: identity.aliasRule,
        }
      : null,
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
        ...tobAlignment,
      },
      collidesWithMovement: false,
    },
  };
}

function roundCoordinate(value) {
  return Math.round(value * 1000) / 1000;
}

function roundTriggerBox(box) {
  return {
    min: {
      x: roundCoordinate(box.min.x),
      y: roundCoordinate(box.min.y),
    },
    max: {
      x: roundCoordinate(box.max.x),
      y: roundCoordinate(box.max.y),
    },
  };
}

function roundProjectionMetadata(value) {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function roundProjectionMetadataBox(box) {
  return {
    min: {
      x: roundProjectionMetadata(box.min.x),
      y: roundProjectionMetadata(box.min.y),
    },
    max: {
      x: roundProjectionMetadata(box.max.x),
      y: roundProjectionMetadata(box.max.y),
    },
  };
}

function clampProjectionMetadataBox(box, world) {
  return {
    min: {
      x: Math.max(0, Math.min(world.width, box.min.x)),
      y: Math.max(0, Math.min(world.height, box.min.y)),
    },
    max: {
      x: Math.max(0, Math.min(world.width, box.max.x)),
      y: Math.max(0, Math.min(world.height, box.max.y)),
    },
  };
}

function projectTriggerBox(world, sourceBounds, rawBox, { clampToWorld = true } = {}) {
  const minX = rawBox.min.x - sourceBounds.minX;
  const minY = rawBox.min.y - sourceBounds.minY;
  const maxX = rawBox.max.x - sourceBounds.minX;
  const maxY = rawBox.max.y - sourceBounds.minY;
  const box = {
    min: {
      x: clampToWorld ? Math.max(0, minX) : minX,
      y: clampToWorld ? Math.max(0, minY) : minY,
    },
    max: {
      x: clampToWorld ? Math.min(world.width, maxX) : maxX,
      y: clampToWorld ? Math.min(world.height, maxY) : maxY,
    },
  };
  if (box.min.x > box.max.x || box.min.y > box.max.y) {
    return null;
  }
  return roundTriggerBox(box);
}

function projectZoningPointTriggerBox(world, sourceBounds, rawBox) {
  const box = projectTriggerBox(world, sourceBounds, rawBox);
  if (!box) return null;
  const originalLocal = roundProjectionMetadataBox({
    min: {
      x: rawBox.min.x - sourceBounds.minX,
      y: rawBox.min.y - sourceBounds.minY,
    },
    max: {
      x: rawBox.max.x - sourceBounds.minX,
      y: rawBox.max.y - sourceBounds.minY,
    },
  });
  const clamped = clampProjectionMetadataBox(originalLocal, world);
  const clampDelta = roundProjectionMetadataBox({
    min: {
      x: clamped.min.x - originalLocal.min.x,
      y: clamped.min.y - originalLocal.min.y,
    },
    max: {
      x: clamped.max.x - originalLocal.max.x,
      y: clamped.max.y - originalLocal.max.y,
    },
  });
  return {
    box,
    originalLocal,
    adjusted:
      originalLocal.min.x < 0
        || originalLocal.min.y < 0
        || originalLocal.max.x > world.width
        || originalLocal.max.y > world.height,
    clampDelta,
  };
}

function triggerBoxCenter(box) {
  return {
    x: roundCoordinate((box.min.x + box.max.x) / 2),
    y: roundCoordinate((box.min.y + box.max.y) / 2),
  };
}

function combinedZoneExitBoxes(world, band = COMBINED_ZONE_EXIT_BAND) {
  const width = world.width;
  const height = world.height;
  return [
    { min: { x: 0, y: 0 }, max: { x: band, y: height } },
    { min: { x: width - band, y: 0 }, max: { x: width, y: height } },
    { min: { x: 0, y: 0 }, max: { x: width, y: band } },
    { min: { x: 0, y: height - band }, max: { x: width, y: height } },
  ].map(roundTriggerBox);
}

function combinedZoneEntryBox(world, sourceBounds, membershipBox) {
  return projectTriggerBox(world, sourceBounds, {
    min: { x: membershipBox.min.x, y: membershipBox.min.y },
    max: { x: membershipBox.max.x, y: membershipBox.max.y },
  });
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
  return neighbors.map((neighbor, index) => {
    const isPreferredAnchorNeighbor = preferredAnchorDestinationId
      ? neighbor.id === preferredAnchorDestinationId
      : index === 0;
    const usesRealAnchor = Boolean(isPreferredAnchorNeighbor && anchor);
    const combinedZoneMapping = Boolean(neighbor.edge.combinedZoneMapping);
    let triggerBoxes;
    let triggerBoxProjection = null;
    if (combinedZoneMapping) {
      if (world.id === '499') {
        const entryBox = combinedZoneEntryBox(
          world,
          node.bounds,
          neighbor.direction.membershipBox,
        );
        triggerBoxes = entryBox ? [entryBox] : [];
      } else {
        triggerBoxes = combinedZoneExitBoxes(world);
      }
    } else {
      triggerBoxProjection = projectZoningPointTriggerBox(
        world,
        node.bounds,
        neighbor.direction.triggerBox,
      );
      triggerBoxes = triggerBoxProjection
        ? [triggerBoxProjection.box]
        : [];
    }
    if (triggerBoxes.length === 0) {
      throw new Error(`Zone ${world.id} 到 Zone ${neighbor.id} 缺少有效触发区域`);
    }
    const position = triggerBoxCenter(triggerBoxes[0]);
    const directPortal1Binding = resolvePortal1DirectGateBinding({
      zoneId: world.id,
      destinationZoneId: neighbor.id,
      routeZpid: neighbor.direction.zpid,
    });
    const usesPortal1DirectBinding = Boolean(directPortal1Binding);
    const modelAssetId = usesPortal1DirectBinding
      ? 'portal_1'
      : usesRealAnchor
        ? 'es_portal'
        : 'ge_portal';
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
      combinedZoneBoundaryExit: Boolean(neighbor.direction.exitBand),
      combinedZoneExitBand:
        neighbor.direction.exitBand ?? null,
      combinedZoneExitBandSource:
        neighbor.direction.exitBandSource ?? null,
      routeTicket: neighbor.direction.ticket,
      routeTicketRequired: Boolean(neighbor.direction.ticket?.required),
      routeRuntimePolicy: neighbor.edge.runtimePolicy,
      x: position.x,
      y: position.y,
      visible: false,
      visibleInWorld: false,
      transitionMode: combinedZoneMapping
        ? 'combined-zone-membership'
        : 'zoning-point-trigger',
      triggerBox: triggerBoxes[0],
      triggerBoxes,
      triggerBoxSource: combinedZoneMapping
        ? COMBINED_ZONE_TRANSITION_POSITION_SOURCE
        : ZONING_TRANSITION_POSITION_SOURCE,
      triggerBoxExitBandSource: neighbor.direction.exitBand
        ? COMBINED_ZONE_EXIT_BAND_SOURCE
        : null,
      triggerBoxWorld: combinedZoneMapping
        ? structuredClone(neighbor.direction.membershipBox)
        : structuredClone(neighbor.direction.triggerBox),
      triggerBoxOriginalLocal: triggerBoxProjection
        ? structuredClone(triggerBoxProjection.originalLocal)
        : null,
      triggerBoxAdjusted: triggerBoxProjection?.adjusted ?? false,
      triggerBoxClampDelta: triggerBoxProjection
        ? structuredClone(triggerBoxProjection.clampDelta)
        : null,
      delta: structuredClone(neighbor.direction.delta),
      interactionRadius: PORTAL_GATE_INTERACTION_RADIUS,
      preferredAnchor: usesRealAnchor,
      exactAnchor: usesRealAnchor,
      anchorPortalId: usesRealAnchor ? node.portalId : null,
      anchorPortalCoordinates: usesRealAnchor ? anchor : null,
      anchorPortalSource: usesRealAnchor ? node.portalSource : null,
      portalAnchorUsedForTransition: false,
      positionSource: combinedZoneMapping
        ? COMBINED_ZONE_TRANSITION_POSITION_SOURCE
        : ZONING_TRANSITION_POSITION_SOURCE,
      visualSource: PORTAL_GATE_VISUAL_SOURCE,
      proceduralFallbackVisualSource:
        usesPortal1DirectBinding
          ? null
          : PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
      modelAssetId,
      modelPath: `/api/portal-assets/meshes/${modelAssetId}.json`,
      modelSelectionSource: usesPortal1DirectBinding
        ? PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE
        : PORTAL_GATE_MODEL_SELECTION_SOURCE,
      modelSelectionPolicy: usesPortal1DirectBinding
        ? PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY
        : usesRealAnchor
          ? 'exact-portal-anchor'
          : 'web-derived-gate',
      modelVisualSource: PORTAL_GATE_VISUAL_SOURCE,
      animationStatus: usesPortal1DirectBinding
        ? PORTAL_GATE_PORTAL1_ANIMATION_STATUS
        : 'static-only',
      originalJoinStatus: usesPortal1DirectBinding
        ? PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS
        : 'not-evidenced',
      ...(usesPortal1DirectBinding
        ? {
            runtimeVisibilityStatus:
              PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS,
            fallbackModelId: null,
          }
        : {}),
    };
  });
}

function pointInsideTriggerBox(box, x, y) {
  return (
    x >= box.min.x
    && x <= box.max.x
    && y >= box.min.y
    && y <= box.max.y
  );
}

function segmentIntersectsTriggerBox(x0, y0, x1, y1, box) {
  let tMin = 0;
  let tMax = 1;
  const axes = [
    [x0, x1, box.min.x, box.max.x],
    [y0, y1, box.min.y, box.max.y],
  ];
  for (const [start, end, minimum, maximum] of axes) {
    const delta = end - start;
    if (Math.abs(delta) < 1e-9) {
      if (start < minimum || start > maximum) {
        return null;
      }
      continue;
    }
    let near = (minimum - start) / delta;
    let far = (maximum - start) / delta;
    if (near > far) {
      [near, far] = [far, near];
    }
    tMin = Math.max(tMin, near);
    tMax = Math.min(tMax, far);
    if (tMin > tMax) {
      return null;
    }
  }
  return tMin;
}

export function findWorldTransitionAt(world, x, y) {
  if (!world?.portals?.length || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  for (const portal of world.portals) {
    const boxes = Array.isArray(portal.triggerBoxes)
      ? portal.triggerBoxes
      : portal.triggerBox
        ? [portal.triggerBox]
        : [];
    if (boxes.some((box) => pointInsideTriggerBox(box, x, y))) {
      return structuredClone(portal);
    }
  }
  return null;
}

export function findWorldTransitionCrossed(world, x0, y0, x1, y1) {
  if (
    !world?.portals?.length
    || ![x0, y0, x1, y1].every(Number.isFinite)
  ) {
    return null;
  }
  let best = null;
  for (const portal of world.portals) {
    const boxes = Array.isArray(portal.triggerBoxes)
      ? portal.triggerBoxes
      : portal.triggerBox
        ? [portal.triggerBox]
        : [];
    for (const box of boxes) {
      const offset = segmentIntersectsTriggerBox(x0, y0, x1, y1, box);
      if (offset !== null && (!best || offset < best.offset)) {
        best = {
          portal,
          offset,
          x: roundCoordinate(x0 + (x1 - x0) * offset),
          y: roundCoordinate(y0 + (y1 - y0) * offset),
        };
      }
    }
  }
  return best
    ? {
        portal: structuredClone(best.portal),
        x: best.x,
        y: best.y,
      }
    : null;
}

function distanceToTriggerBox(x, y, box) {
  const dx = x < box.min.x
    ? box.min.x - x
    : x > box.max.x
      ? x - box.max.x
      : 0;
  const dy = y < box.min.y
    ? box.min.y - y
    : y > box.max.y
      ? y - box.max.y
      : 0;
  return Math.hypot(dx, dy);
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
  const clientMap = clientMapSummary(zone.id);
  const clientDetailLayers = Array.isArray(clientMap?.baseMapRuntime?.layers)
    ? clientMap.baseMapRuntime.layers
    : clientMap?.baseMapLayers;
  const clientDetail = clientDetailWorldLayout(clientDetailLayers);
  const world = {
    id: zone.id,
    name: zone.name,
    tagline: `原版 Zone ${zone.id} · ${width}×${height} 服务端坐标域`,
    playerTagline: starterVillage
      ? `${starterVillage.countryName} · ${starterVillage.villageName}`
      : '探索区域',
    width,
    height,
    spawn,
    spawnHeading: starterVillage?.spawnHeading ?? null,
    spawnHeadingSource: starterVillage?.spawnHeadingSource ?? null,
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
    clientMap,
    clientDetail,
  };
  world.interiorScene = buildInteriorScene(zone, world);
  world.portals = buildPortalGates(world);
  world.props = buildStarterVillageProps(world, { canOccupy });
  world.propSummary = starterVillagePropPlacementSummary(world);
  if (String(zone.id) === '299') {
    try {
      const zone299Scenes = loadZone299RuntimeScenes();
      world.environmentScene = zone299Scenes.environmentScene;
      world.vegetationScene = zone299Scenes.vegetationScene;
      world.scatterScene = zone299Scenes.scatterScene;
      world.zone299SceneManifest = zone299Scenes.runtimeMetadata;
      world.zone299ManifestFallbackUsed = false;
    } catch (error) {
      if (!isZone299SceneManifestMissingError(error)) {
        throw error;
      }
      world.environmentScene = getEnvironmentSceneLayout(zone.id);
      world.vegetationScene = getVegetationSceneLayout(zone.id);
      world.scatterScene = getScatterSceneLayout(zone.id);
      world.zone299SceneManifest = {
        schema: ZONE_299_RUNTIME_METADATA_SCHEMA,
        status: 'fallback-missing',
        authority: 'legacy-environment-assets',
        fallbackUsed: true,
        fallbackReason: 'manifest-file-missing',
        errorCode: error.code,
        manifestPath:
          error.details?.displayPath ?? 'imports/gayax-zone299-scene.json',
        manifestSha256: null,
        zoneId: 299,
        counts: null,
      };
      world.zone299ManifestFallbackUsed = true;
    }
  } else {
    world.environmentScene = getEnvironmentSceneLayout(zone.id);
    world.vegetationScene = getVegetationSceneLayout(zone.id);
    world.scatterScene = getScatterSceneLayout(zone.id);
  }
  const waterPayload = WATER_RUNTIME_WIRING.buildWorldPayload(world);
  world.waterPlacement = waterPayload.waterPlacement;
  world.waterScene = waterPayload.waterScene;
  world.waterRuntime = waterPayload.waterRuntime;
  world.waterRuntimeSummary =
    summarizeWaterRuntimeWorldPayload(waterPayload);
  return world;
}

export const WORLDS = new Map(
  GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => {
    const world = buildWorld(getZone(zoneId));
    return [world.id, world];
  }),
);

function waterPayloadForWorld(world) {
  if (world.waterPlacement && world.waterScene && world.waterRuntime) {
    return {
      waterPlacement: world.waterPlacement,
      waterScene: world.waterScene,
      waterRuntime: world.waterRuntime,
    };
  }
  return WATER_RUNTIME_WIRING.buildWorldPayload(world);
}

function waterSummaryForWorld(world, payload = null) {
  if (world.waterRuntimeSummary) {
    return world.waterRuntimeSummary;
  }
  return summarizeWaterRuntimeWorldPayload(
    payload ?? waterPayloadForWorld(world),
  );
}

export function publicWorld(world) {
  const waterPayload = waterPayloadForWorld(world);
  return {
    id: world.id,
    name: world.name,
    tagline: world.tagline,
    playerTagline: world.playerTagline,
    width: world.width,
    height: world.height,
    spawn: world.spawn,
    spawnHeading: world.spawnHeading,
    spawnHeadingSource: world.spawnHeadingSource,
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
    scatterScene: world.scatterScene,
    scatterSceneCount: world.scatterScene ? 1 : 0,
    ...(world.zone299SceneManifest
      ? {
          zone299SceneManifest: world.zone299SceneManifest,
          zone299ManifestFallbackUsed:
            world.zone299ManifestFallbackUsed === true,
        }
      : {}),
    waterPlacement: waterPayload.waterPlacement,
    waterPlacementCount:
      waterPayload.waterPlacement.status === 'not-applicable' ? 0 : 1,
    waterScene: waterPayload.waterScene,
    waterSceneCount: waterPayload.waterScene.sceneCount,
    waterRuntime: waterPayload.waterRuntime,
    original: world.original,
    terrain: publicTerrain(world.terrain),
    clientTerrain: clientTerrainAlignmentSummary(world.clientTerrain),
    clientMap: world.clientMap,
    clientDetail: world.clientDetail,
  };
}

export function worldSummary(world) {
  const waterPayload = waterPayloadForWorld(world);
  const waterSummary = waterSummaryForWorld(world, waterPayload);
  return {
    id: world.id,
    name: world.name,
    tagline: world.tagline,
    playerTagline: world.playerTagline,
    capacity: 64,
    spawn: world.spawn,
    spawnHeading: world.spawnHeading,
    spawnHeadingSource: world.spawnHeadingSource,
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
          logicalZoneId: world.interiorScene.logicalZoneId,
          assetZoneId: world.interiorScene.assetZoneId,
          modelId: world.interiorScene.modelId,
          aliasIdentity: { ...world.interiorScene.aliasIdentity },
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
    scatterScene: world.scatterScene
      ? {
          zoneId: world.scatterScene.zoneId,
          bounds: world.scatterScene.bounds,
          sourceZoneIds: world.scatterScene.sourceZoneIds,
          summary: world.scatterScene.summary,
          placementStatus: world.scatterScene.placementStatus,
        }
      : null,
    ...(world.zone299SceneManifest
      ? {
          zone299SceneManifest: world.zone299SceneManifest,
          zone299ManifestFallbackUsed:
            world.zone299ManifestFallbackUsed === true,
        }
      : {}),
    waterPlacement: waterSummary.waterPlacement,
    waterScene: waterSummary.waterScene,
    waterRuntime: waterSummary.waterRuntime,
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
    clientDetail: summarizeClientDetailLayout(world.clientDetail),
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
    const boxes = Array.isArray(portal.triggerBoxes)
      ? portal.triggerBoxes
      : portal.triggerBox
        ? [portal.triggerBox]
        : [];
    const distance = boxes.length > 0
      ? Math.min(...boxes.map((box) => distanceToTriggerBox(x, y, box)))
      : Math.hypot(x - portal.x, y - portal.y);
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

