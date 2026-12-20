import {
  WATER_RUNTIME_API_PREFIX,
  WATER_RUNTIME_MODERN_ZONE_IDS,
  WATER_RUNTIME_ROUTES,
  createWaterRuntimeAssetCatalog,
  createWaterRuntimeAssetsAdapter,
} from './water-runtime-assets.js';
import { getWaterAssetManifest } from './water-assets.js';

export const WATER_RUNTIME_WIRING_SCHEMA =
  'gayax-rf-w026-water-runtime-wiring-v1';
export const WATER_RUNTIME_WORLD_PLACEMENT_SCHEMA =
  'gayax-rf-w026-water-world-placement-v1';
export const WATER_RUNTIME_WORLD_SCENE_SCHEMA =
  'gayax-rf-w026-water-world-scene-v1';
export const WATER_RUNTIME_WIRING_STATUS =
  'http-and-world-payload-wired-renderer-realtime-unwired';

export const WATER_RUNTIME_WIRED_GATES = Object.freeze([
  'server-http-route',
  'world-payload',
]);

export const WATER_RUNTIME_WIRING_BLOCKERS = Object.freeze([
  'renderer-fetch-and-draw',
  'realtime-water-state',
]);

export const WATER_RUNTIME_WIRING_RESIDUALS = deepFreeze([
  {
    id: 'RF-W026-R01',
    area: 'renderer-fetch-decode-upload-draw',
    status: 'open',
    detail:
      'Five whitelist HTTP routes and explicit world payload are wired, but no client fetch, renderer decode/upload/draw or water program consumes them; runtimeVisible remains 0/27.',
  },
  {
    id: 'RF-W026-R02',
    area: 'realtime-water-state-and-gameplay',
    status: 'open',
    detail:
      'No realtime water state, swimming, collision, oxygen, depth, movement penalty or server water entity synchronization is implemented or observed.',
  },
  {
    id: 'RF-W026-R03',
    area: 'orientation-and-visual-parity',
    status: 'open',
    detail:
      'The WebGL conversion remains B-level modern alignment; original north/south axis sign, transparency ordering and visual parity are not dynamically observed.',
  },
  {
    id: 'RF-W026-R04',
    area: 'modern-zone-clipping-and-ownership',
    status: 'open',
    detail:
      'Zone 299 partial-outside geometry and Zone 410 all-outside family-4 membership are exposed as warnings; no clipping, ownership or transition policy is invented.',
  },
  {
    id: 'RF-W026-R05',
    area: 'particle-morph-evaluation',
    status: 'open',
    detail:
      'Static particle/GrowFade and w201 morph evidence remains archived; runtime emission and morph evaluation are not implemented.',
  },
  {
    id: 'RF-W026-R06',
    area: 'tinfo-failure-and-deployed-runtime-proof',
    status: 'open',
    detail:
      'tinfo failed-reload/free hazards, deployed environment behavior and original-runtime parity remain unobserved; loopback HTTP verification is not deployed visual proof.',
  },
]);

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}

function wiredAsset(asset) {
  return {
    ...asset,
    runtimeVisible: false,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    unresolvedGates: WATER_RUNTIME_WIRING_BLOCKERS,
  };
}

function wiredZone(zone) {
  return {
    ...zone,
    assets: zone.assets.map(wiredAsset),
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: zone.assets.length,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    unresolvedGates: WATER_RUNTIME_WIRING_BLOCKERS,
  };
}

export function applyWaterRuntimeWiring(catalog) {
  const wiredNifs = catalog.assets.nifs.map(wiredAsset);
  const wiredTextures = catalog.assets.textures.map(wiredAsset);
  const wiredZones = catalog.modernZones.map(wiredZone);
  const runtime = {
    ...catalog.runtime,
    status: WATER_RUNTIME_WIRING_STATUS,
    boundary:
      'whitelist HTTP routes and explicit world payload are wired; renderer fetch/decode/draw, realtime water state, collision and swimming remain unwired, so runtimeVisible stays 0/27',
    archivedNifCount: wiredNifs.length,
    httpExposed: true,
    httpExposedCount: wiredNifs.length,
    worldPayloadWired: true,
    worldPayloadCount: wiredNifs.length,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: wiredNifs.length,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    unresolvedGates: WATER_RUNTIME_WIRING_BLOCKERS,
    contractChecks: {
      serverRouteWired: true,
      worldPayloadWired: true,
      rendererWired: false,
      realtimeWaterWired: false,
    },
    runtimeIntegration: {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
  };
  const summary = {
    ...catalog.summary,
    httpExposedCount: wiredNifs.length,
    worldPayloadCount: wiredNifs.length,
    rendererVisibleCount: 0,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: wiredNifs.length,
  };
  const wiring = {
    schema: WATER_RUNTIME_WIRING_SCHEMA,
    schemaVersion: 1,
    status: WATER_RUNTIME_WIRING_STATUS,
    apiPrefix: WATER_RUNTIME_API_PREFIX,
    routeCount: WATER_RUNTIME_ROUTES.length,
    expectedApiRoutes: WATER_RUNTIME_ROUTES.map((route) => route.pathPattern),
    httpExposed: true,
    httpExposedCount: wiredNifs.length,
    worldPayloadWired: true,
    worldPayloadCount: wiredNifs.length,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    runtimeVisible: 0,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: wiredNifs.length,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
  };

  return deepFreeze({
    ...catalog,
    summary,
    assets: {
      ...catalog.assets,
      nifs: wiredNifs,
      textures: wiredTextures,
    },
    modernZones: wiredZones,
    runtime,
    wiring,
    residuals: WATER_RUNTIME_WIRING_RESIDUALS,
  });
}

function normalizeZoneId(worldOrZoneId) {
  const raw = typeof worldOrZoneId === 'object' && worldOrZoneId !== null
    ? worldOrZoneId.id ?? worldOrZoneId.modernZoneId
    : worldOrZoneId;
  const normalized = String(raw ?? '').trim();
  return /^\d+$/u.test(normalized) ? normalized : null;
}

function modernZonePayload(catalog, zone) {
  const manifestUrl = `${WATER_RUNTIME_API_PREFIX}/manifest`;
  const zoneUrl = `${WATER_RUNTIME_API_PREFIX}/zones/${zone.modernZoneId}`;
  const blockerSummary = {
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    rendererVisibleCount: 0,
    runtimeBlockerCount: zone.assets.length,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    unresolvedGates: WATER_RUNTIME_WIRING_BLOCKERS,
  };
  const waterPlacement = {
    schema: WATER_RUNTIME_WORLD_PLACEMENT_SCHEMA,
    schemaVersion: 1,
    status: 'wired-manifest-only',
    modernZoneId: zone.modernZoneId,
    modernZoneName: zone.modernZoneName,
    bounds: zone.bounds,
    expectedLegacyZoneIds: zone.expectedLegacyZoneIds,
    loaderFamily: zone.loaderFamily,
    evidenceGrade: zone.evidenceGrade,
    basis: zone.basis,
    requiresDynamicVerification: zone.requiresDynamicVerification,
    loadPolicy: zone.loadPolicy,
    clippingPolicy: zone.clippingPolicy,
    nifIds: zone.nifIds,
    nifCount: zone.nifIds.length,
    assets: zone.assets,
    warnings: zone.warnings,
    httpExposed: true,
    httpExposedCount: zone.assets.length,
    worldPayloadWired: true,
    manifestUrl,
    zoneUrl,
    coordinateSystem: catalog.coordinateSystem,
    census: catalog.census,
    ...blockerSummary,
  };
  const scenes = zone.assets.map((asset) => ({
    nifId: asset.nifId,
    family: asset.family,
    sceneUrl: asset.sceneUrl,
    nifUrl: asset.nifUrl,
    placementStatus: asset.placement.status,
    placementEvidenceGrade: asset.placement.evidenceGrade,
    requiresDynamicVerification:
      asset.placement.requiresDynamicVerification,
    boundaryToleranceApplied:
      asset.placement.boundaryToleranceApplied,
    sceneStatus: 'url-published-renderer-not-wired',
    runtimeVisible: false,
    rendererWired: false,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
  }));
  const waterScene = {
    schema: WATER_RUNTIME_WORLD_SCENE_SCHEMA,
    schemaVersion: 1,
    status: 'url-published-renderer-not-wired',
    modernZoneId: zone.modernZoneId,
    loaderFamily: zone.loaderFamily,
    loadPolicy: zone.loadPolicy,
    manifestUrl,
    zoneUrl,
    sceneCount: scenes.length,
    uniqueNifCount: new Set(scenes.map((scene) => scene.nifId)).size,
    scenes,
    warnings: zone.warnings,
    rendererWired: false,
    ...blockerSummary,
  };
  return { waterPlacement, waterScene };
}

function unavailableZonePayload(catalog) {
  const manifestUrl = `${WATER_RUNTIME_API_PREFIX}/manifest`;
  const reason = 'zone-not-in-modern-six-zone-water-catalog';
  const blockerSummary = {
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    rendererVisibleCount: 0,
    runtimeBlockerCount: 0,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
    wiredGates: WATER_RUNTIME_WIRED_GATES,
    unresolvedGates: WATER_RUNTIME_WIRING_BLOCKERS,
  };
  return {
    waterPlacement: {
      schema: WATER_RUNTIME_WORLD_PLACEMENT_SCHEMA,
      schemaVersion: 1,
      status: 'not-applicable',
      reason,
      modernZoneId: null,
      modernZoneName: null,
      loaderFamily: null,
      loadPolicy: 'none',
      clippingPolicy: null,
      nifIds: [],
      nifCount: 0,
      assets: [],
      warnings: [],
      httpExposed: true,
      httpExposedCount: 0,
      worldPayloadWired: true,
      manifestUrl,
      zoneUrl: null,
      coordinateSystem: catalog.coordinateSystem,
      census: catalog.census,
      ...blockerSummary,
    },
    waterScene: {
      schema: WATER_RUNTIME_WORLD_SCENE_SCHEMA,
      schemaVersion: 1,
      status: 'not-applicable',
      reason,
      modernZoneId: null,
      loaderFamily: null,
      loadPolicy: 'none',
      manifestUrl,
      zoneUrl: null,
      sceneCount: 0,
      uniqueNifCount: 0,
      scenes: [],
      warnings: [],
      rendererWired: false,
      ...blockerSummary,
    },
  };
}

function runtimeWorldState(catalog) {
  return {
    schema: WATER_RUNTIME_WIRING_SCHEMA,
    schemaVersion: 1,
    status: catalog.runtime.status,
    archivedNifCount: catalog.runtime.archivedNifCount,
    httpExposed: true,
    httpExposedCount: catalog.runtime.httpExposedCount,
    worldPayloadWired: true,
    worldPayloadCount: catalog.runtime.worldPayloadCount,
    rendererWired: false,
    rendererVisibleCount: 0,
    realtimeWaterWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    runtimeBlockerCount: catalog.runtime.runtimeBlockerCount,
    blockers: WATER_RUNTIME_WIRING_BLOCKERS,
  };
}

export function buildWaterRuntimeWorldPayload(catalog, worldOrZoneId) {
  const zoneId = normalizeZoneId(worldOrZoneId);
  const zone = zoneId
    ? catalog.modernZones.find(
        (entry) => String(entry.modernZoneId) === zoneId,
      ) ?? null
    : null;
  const fields = zone
    ? modernZonePayload(catalog, zone)
    : unavailableZonePayload(catalog);
  return deepFreeze({
    ...fields,
    waterRuntime: runtimeWorldState(catalog),
  });
}

export function summarizeWaterRuntimeWorldPayload(payload) {
  const placement = payload.waterPlacement;
  const scene = payload.waterScene;
  return deepFreeze({
    waterPlacement: {
      schema: placement.schema,
      schemaVersion: placement.schemaVersion,
      status: placement.status,
      reason: placement.reason ?? null,
      modernZoneId: placement.modernZoneId,
      modernZoneName: placement.modernZoneName,
      loaderFamily: placement.loaderFamily,
      nifCount: placement.nifCount,
      loadPolicy: placement.loadPolicy,
      clippingPolicy: placement.clippingPolicy,
      manifestUrl: placement.manifestUrl,
      zoneUrl: placement.zoneUrl,
      httpExposed: true,
      httpExposedCount: placement.httpExposedCount,
      worldPayloadWired: true,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      rendererVisibleCount: 0,
      runtimeBlockerCount: placement.runtimeBlockerCount,
      blockers: placement.blockers,
    },
    waterScene: {
      schema: scene.schema,
      schemaVersion: scene.schemaVersion,
      status: scene.status,
      reason: scene.reason ?? null,
      modernZoneId: scene.modernZoneId,
      loaderFamily: scene.loaderFamily,
      loadPolicy: scene.loadPolicy,
      manifestUrl: scene.manifestUrl,
      zoneUrl: scene.zoneUrl,
      sceneCount: scene.sceneCount,
      uniqueNifCount: scene.uniqueNifCount,
      rendererWired: false,
      rendererVisibleCount: 0,
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: scene.runtimeBlockerCount,
      blockers: scene.blockers,
    },
    waterRuntime: payload.waterRuntime,
  });
}

export function createWaterRuntimeWiring({
  metadata = getWaterAssetManifest(),
  catalog = null,
  loaders = {},
  readFile = undefined,
} = {}) {
  const baseCatalog = catalog
    ?? createWaterRuntimeAssetCatalog({ metadata });
  const wiredCatalog = applyWaterRuntimeWiring(baseCatalog);
  const adapter = createWaterRuntimeAssetsAdapter({
    metadata,
    catalog: wiredCatalog,
    loaders,
    ...(readFile ? { readFile } : {}),
  });
  const wiringObject = Object.freeze({
    schema: WATER_RUNTIME_WIRING_SCHEMA,
    status: WATER_RUNTIME_WIRING_STATUS,
    catalog: wiredCatalog,
    routes: WATER_RUNTIME_ROUTES,
    modernZoneIds: WATER_RUNTIME_MODERN_ZONE_IDS,
    wiring: wiredCatalog.wiring,
    residuals: WATER_RUNTIME_WIRING_RESIDUALS,
    handleRequest(request) {
      return adapter.handleRequest(request);
    },
    buildWorldPayload(worldOrZoneId) {
      return buildWaterRuntimeWorldPayload(wiredCatalog, worldOrZoneId);
    },
    summarizeWorldPayload(payload) {
      return summarizeWaterRuntimeWorldPayload(payload);
    },
  });
  return wiringObject;
}
