import { resolveZoneMapArrow } from './zone-map-ux.js';

export const RF_W042_WORK_ITEM = 'RF-W042';
export const RF_W042_ISSUE = '#128';
export const RF_W042_ISSUE_NUMBER = 128;
export const RF_W042_ROUND = 124;
export const RF_W042_CONTRACT_SCHEMA = 'gayax-rf-w042-zone-map-hud-contract-v1';
export const RF_W042_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w042-zone-map-hud-residual-register-v1';
export const RF_W042_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W042_HUD_DESCRIPTOR_SCHEMA =
  'gayax-rf-w042-zone-map-hud-pointer-descriptor-v1';

export const RF_W042_MAIN_MAP_KIND = 'main-map';
export const RF_W042_PROJECTION_KIND = 'modern-y-down-fit';
export const RF_W042_ZONE_MAP_UX_SHA256 =
  'a6b488b788151274a6930a6f3df958ffe0939736ec44225663f1fd99097f302f';
export const RF_W042_PRIOR_W041_GAME_APP_PIN = Object.freeze({
  bytes: 271_683,
  sha256:
    'ab722f26fc11f69b89d543bb9bcd9a86acf0115c93906aded3be80f1a1e81843',
  note:
    'RF-W041 pinned game-app.js before RF-W042 runtime wiring; root must coordinate a post-W042 re-pin without editing W041 in this slice.',
});

export const RF_W042_HUD_DATASET_KEYS = Object.freeze([
  'mapKind',
  'zoneId',
  'zoneMapGeneration',
  'pointerProjection',
  'pointerX',
  'pointerY',
  'pointerWorldX',
  'pointerWorldY',
  'pointerRotation',
  'pointerState',
  'pointerRotationSource',
]);

export const RF_W042_HUD_DATASET_ATTRIBUTES = Object.freeze({
  mapKind: 'data-map-kind',
  zoneId: 'data-zone-id',
  zoneMapGeneration: 'data-zone-map-generation',
  pointerProjection: 'data-pointer-projection',
  pointerX: 'data-pointer-x',
  pointerY: 'data-pointer-y',
  pointerWorldX: 'data-pointer-world-x',
  pointerWorldY: 'data-pointer-world-y',
  pointerRotation: 'data-pointer-rotation',
  pointerState: 'data-pointer-state',
  pointerRotationSource: 'data-pointer-rotation-source',
});

export const RF_W042_POINTER_STATES = Object.freeze([
  'moving',
  'stationary',
]);
export const RF_W042_ROTATION_SOURCES = Object.freeze([
  'motion',
  'retained-rotation',
  'initial-frame0',
]);

export const RF_W042_THREE_STARTER_VILLAGES = Object.freeze([
  Object.freeze({
    zoneId: '199',
    placeName: '图本萨',
    worldName: '北海之国',
    raceId: 1,
    starterVillageId: 'gerania-图本萨',
    spawn: Object.freeze({ x: 1038, y: 13036 }),
    worldSize: Object.freeze({ width: 10000, height: 20000 }),
    coverageRatio: 0.625,
    coverage: '0.625',
    coverageLabel: '区域地图 · 已绘制 62.5%',
    baseMapLayers: 5,
    announcement: '进入图本萨地区。',
  }),
  Object.freeze({
    zoneId: '299',
    placeName: '维奥瓦',
    worldName: '辽野之国',
    raceId: 2,
    starterVillageId: 'esfargo-维奥瓦',
    spawn: Object.freeze({ x: 18612, y: 8133 }),
    worldSize: Object.freeze({ width: 20000, height: 12000 }),
    coverageRatio: 0.521,
    coverage: '0.521',
    coverageLabel: '区域地图 · 已绘制 52.1%',
    baseMapLayers: 5,
    announcement: '进入维奥瓦地区。',
  }),
  Object.freeze({
    zoneId: '399',
    placeName: '兰蒂',
    worldName: '日出之国',
    raceId: 3,
    starterVillageId: 'elrunie-兰蒂',
    spawn: Object.freeze({ x: 3830, y: 1375 }),
    worldSize: Object.freeze({ width: 20000, height: 10000 }),
    coverageRatio: 0.625,
    coverage: '0.625',
    coverageLabel: '区域地图 · 已绘制 62.5%',
    baseMapLayers: 5,
    announcement: '进入兰蒂地区。',
  }),
]);

export const RF_W042_CROSS_ZONE_ACCEPTANCE = Object.freeze({
  fromZoneId: '399',
  fromPlaceName: '兰蒂',
  toZoneId: '321',
  toPlaceName: '水牢',
  toWorldName: '水牢',
  spawn: Object.freeze({ x: 4612, y: 1814 }),
  worldSize: Object.freeze({ width: 5000, height: 5000 }),
  coverage: '0.000',
  coverageLabel: '区域地形图',
  baseMapLayers: 0,
  hasTerrainFallback: true,
  announcement: '进入水牢地区。',
  ariaLabel: '当前区域主地图：水牢。区域地形图。',
});

export const RF_W042_CLASSIC_EVIDENCE = Object.freeze({
  evidenceIds: Object.freeze(['E123', 'E126', 'E127', 'E129']),
  hudGeometry: Object.freeze({
    mainMapSize: Object.freeze([512, 512]),
    mapFrameSize: Object.freeze([540, 540]),
    minimapSize: Object.freeze([141, 146]),
    directionAtlasSize: Object.freeze([480, 20]),
    directionCellSize: Object.freeze([20, 20]),
    directionChildId: 4,
    mapFrameResource: 'uidata\\MapFrame.png',
    minimapResource: 'uidata\\Minimap.png',
    directionResource: 'uidata\\Direction.png',
  }),
  regionRouting: Object.freeze({
    priorityOrder: Object.freeze([
      'ge',
      'noImageBand',
      'ep',
      'el',
      'es',
      'fr',
    ]),
    openIntervals: true,
    swaps: Object.freeze([
      Object.freeze({
        routeId: 'ep',
        requested: 'uidata\\map-es.png',
        ownEntry: '/map-ep.png',
      }),
      Object.freeze({
        routeId: 'es',
        requested: 'uidata\\map-ep.png',
        ownEntry: '/map-es.png',
      }),
    ]),
    noImageBand: Object.freeze({
      x: Object.freeze([-2000, 0]),
      y: Object.freeze([9500, 100000]),
      mainTarget: Object.freeze([2000, 10000]),
      releasesAllFiveCachedGlobals: true,
      throttleUninitializedDimensionRisk: true,
    }),
  }),
  projection: Object.freeze({
    divisor: '4/scale',
    normX: 'targetX + ftol(float(worldX))',
    normY: 'targetY - ftol(float(worldY))',
    mainOffset: 'projected - halfRect',
    throttledOffset: 'projected + offset',
    mainMarkerRelative: 'markerProjection - offset',
    throttledMarkerRelative: 'markerProjection + offset',
    throttleDivergenceFixture: Object.freeze({
      offset: Object.freeze([-56, 394]),
      markerProjection: Object.freeze([400, 800]),
      mainRelative: Object.freeze([456, 406]),
      throttleRelative: Object.freeze([344, 1194]),
    }),
  }),
  direction: Object.freeze({
    initialQuantizedFrameCache: 0,
    quantizerFormula:
      'frame = floor((rawAngle >>> 0) * f32(1/15)); frame = (frame == 24) ? 0 : frame',
    frame24WrapsTo: 0,
    headingSentinel: 100,
    conversion:
      'trunc(f32(heading) * 180 / PI_F32) for ordered non-100 inputs',
    liveAtlasPixelDirectionClosed: false,
  }),
  locationTrigger: Object.freeze({
    recordCount: 47,
    radiusValues: Object.freeze([0, 200]),
    radiusRule: 'nearestDistance < radius * 100',
    boundaryInclusive: false,
    nearestTiePolicy: 'strictly smaller squared distance replaces',
    zoneCoordinateRule: 'floor((coord + 10000000) * 0.0001)',
    zoneRectangleRule: 'half-open [xMin,xMin+width) x [yMin,yMin+height)',
    bit0SetZoneIds: Object.freeze([
      107,
      120,
      121,
      131,
      122,
      221,
      222,
      321,
      322,
      420,
      520,
    ]),
    directNameWhitelist: Object.freeze([
      120,
      121,
      122,
      221,
      222,
      321,
      322,
    ]),
    bit0WhitelistSuppressesResolverAndAnnouncement: true,
  }),
  announcement: Object.freeze({
    messageId: 26,
    template: '进入%s地区。',
    colorIndex: 4,
    colorName: 'CLOG_GREEN',
  }),
  minimap: Object.freeze({
    childIds: Object.freeze([1, 2, 3, 4]),
    hasId0Sentinel: false,
    tierRowCount: 8,
    tierRowsValidRange: Object.freeze([0, 7]),
    tierWriterHasBoundsCheck: false,
    useMinimapExtChangesRoutingZoomTierOrFlags: false,
    useMinimapExtWriterFields: Object.freeze(['+0xf8', '+0xfc', '+0x100']),
  }),
});

export const RF_W042_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W042-R01',
    area: 'classic-hud-runtime',
    status: 'open',
    summary:
      'Classic MapFrame/Minimap/Direction and the five regional PNGs remain outside the public runtime; the shipped HUD main map is the W018 base-map mosaic adapter.',
    boundary: 'classicHudAssetsWired=false',
  }),
  Object.freeze({
    id: 'RF-W042-R02',
    area: 'classic-routing-projection',
    status: 'open',
    summary:
      'Open-interval five-region routing, EP/ES cross-wiring, noImage stack risk, and (targetX+worldX,targetY-worldY)/(4/scale) are static contracts only; the shipped map uses normalized Y-down fit.',
    boundary: 'classicRegionRoutingWired=false',
  }),
  Object.freeze({
    id: 'RF-W042-R03',
    area: 'live-direction-pixels',
    status: 'open',
    summary:
      'The initial DirectionWidget cache=0 and static 15-degree quantizer are documented, but live MinDirection atlas-frame pixels and their projection onto the main map remain unobserved.',
    boundary: 'liveMinDirectionPixelsClosed=false',
  }),
  Object.freeze({
    id: 'RF-W042-R04',
    area: 'location-trigger',
    status: 'open',
    summary:
      'location.txt nearest-radius triggering, strict distance < radius*100, tie retention, zone fallback, and current modern local-coordinate mapping are not wired into the browser runtime.',
    boundary: 'locationTriggerWired=false',
  }),
  Object.freeze({
    id: 'RF-W042-R05',
    area: 'minimap-extension',
    status: 'open',
    summary:
      'UseMinimapExt payload fields, Minimap child IDs 1..4 with no id0, tier rows 0..7, unchecked original writer behavior, and flags transitions remain outside the public main-map adapter.',
    boundary: 'useMinimapExtWired=false',
  }),
  Object.freeze({
    id: 'RF-W042-R06',
    area: 'zone321-announcement-difference',
    status: 'open',
    summary:
      'Classic Zone 321 has runtimeFlags bit0=1 and a direct-name whitelist path that suppresses the location resolver and 0x1a announcement; the modern travel flow still emits 进入水牢地区。 for observed cross-zone identity.',
    boundary: 'classic321SuppressionMatched=false',
  }),
]);

export const RF_W042_ASSERTION_NAMES = Object.freeze([
  'classic-hud-geometry-and-assets-pinned',
  'classic-region-routing-and-projection-pinned',
  'classic-direction-frame-quantizer-pinned',
  'classic-location-radius-and-bit0-boundary-pinned',
  'classic-announcement-template-pinned',
  'minimap-and-tier-runtime-boundary-preserved',
  'three-starter-villages-projected-y-down',
  'initial-stationary-pointer-is-frame0',
  'moving-pointer-projects-motion-direction',
  'stopped-pointer-retains-position-and-rotation',
  'cross-zone-399-to-321-replaces-main-map-and-projects-pointer',
  'cross-zone-announcement-is-unique',
  'reconnect-restores-saved-position-and-initial-pointer',
  'hud-main-map-is-not-world-drawer-or-minimap',
  'runtime-wiring-is-present-and-source-bounded',
  'named-residuals-six-remain-open',
  'manifest-self-exclusion-exact-set-and-hashes',
]);

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeRotation(angle) {
  const value = finiteNumber(angle, 0);
  const normalized = Math.atan2(Math.sin(value), Math.cos(value));
  return Math.abs(normalized) < 1e-12 ? 0 : normalized;
}

function assertCondition(condition, code, detail = null) {
  if (condition) return;
  const suffix = detail === null ? '' : ` (${detail})`;
  throw new Error(`RF-W042 contract invariant ${code}${suffix}`);
}

function sameNumberArray(actual, expected) {
  return Array.isArray(actual)
    && actual.length === expected.length
    && actual.every((value, index) => Number(value) === expected[index]);
}

export function classicDirectionFrame(rawAngle) {
  const numeric = Number(rawAngle);
  if (!Number.isFinite(numeric)) return null;
  const unsigned = Math.trunc(numeric) >>> 0;
  const frame = Math.floor(unsigned * Math.fround(1 / 15));
  return frame === 24 ? 0 : frame;
}

export function classicLocationInsideRadius(distance, radius) {
  const resolvedDistance = Number(distance);
  const resolvedRadius = Number(radius);
  if (
    !Number.isFinite(resolvedDistance)
    || !Number.isFinite(resolvedRadius)
    || resolvedDistance < 0
  ) {
    return false;
  }
  return resolvedDistance < resolvedRadius * 100;
}

export function resolveZoneMapPointerTelemetry({
  mapKind = RF_W042_MAIN_MAP_KIND,
  projectionKind = RF_W042_PROJECTION_KIND,
  zoneId,
  generation,
  actor,
  point,
  arrow = null,
  fallbackRotation = 0,
} = {}) {
  assertCondition(
    mapKind === RF_W042_MAIN_MAP_KIND,
    'main-map-kind-required',
    String(mapKind),
  );
  assertCondition(
    projectionKind === RF_W042_PROJECTION_KIND,
    'modern-projection-kind-required',
    String(projectionKind),
  );
  const normalizedZoneId = String(zoneId ?? '').trim();
  assertCondition(normalizedZoneId.length > 0, 'zone-id-required');
  assertCondition(
    Number.isSafeInteger(generation) && generation > 0,
    'generation-positive-integer-required',
    String(generation),
  );
  const worldX = Number(actor?.rx ?? actor?.x);
  const worldY = Number(actor?.ry ?? actor?.y);
  const pointX = Number(point?.x);
  const pointY = Number(point?.y);
  assertCondition(Number.isFinite(worldX), 'world-x-finite-required');
  assertCondition(Number.isFinite(worldY), 'world-y-finite-required');
  assertCondition(Number.isFinite(pointX), 'pointer-x-finite-required');
  assertCondition(Number.isFinite(pointY), 'pointer-y-finite-required');

  const resolvedArrow = arrow ?? resolveZoneMapArrow({
    dirX: actor?.dirX,
    dirY: actor?.dirY,
    fallbackRotation,
    moving: actor?.isMoving,
  });
  const hasDirection = resolvedArrow?.hasDirection === true;
  const isMoving = hasDirection && resolvedArrow?.isMoving === true;
  const fallback = normalizeRotation(fallbackRotation);
  const rotation = normalizeRotation(resolvedArrow?.rotation ?? fallback);
  const state = isMoving ? 'moving' : 'stationary';
  let rotationSource;
  if (isMoving) {
    rotationSource = 'motion';
  } else if (hasDirection || Math.abs(fallback) > 1e-9) {
    rotationSource = 'retained-rotation';
  } else {
    rotationSource = 'initial-frame0';
  }

  const descriptor = Object.freeze({
    schema: RF_W042_HUD_DESCRIPTOR_SCHEMA,
    mapKind,
    projectionKind,
    zoneId: normalizedZoneId,
    generation,
    world: Object.freeze({ x: worldX, y: worldY }),
    point: Object.freeze({ x: pointX, y: pointY }),
    rotation,
    state,
    rotationSource,
    hasDirection,
    isMoving,
    initialFrameZero: rotationSource === 'initial-frame0',
  });
  assertRfW042HudDescriptor(descriptor);
  return descriptor;
}

export function assertRfW042HudDescriptor(descriptor) {
  assertCondition(Boolean(descriptor), 'hud-descriptor-required');
  assertCondition(
    descriptor.schema === RF_W042_HUD_DESCRIPTOR_SCHEMA,
    'hud-descriptor-schema-mismatch',
    String(descriptor.schema),
  );
  assertCondition(
    descriptor.mapKind === RF_W042_MAIN_MAP_KIND,
    'hud-descriptor-must-be-main-map',
    String(descriptor.mapKind),
  );
  assertCondition(
    descriptor.projectionKind === RF_W042_PROJECTION_KIND,
    'hud-descriptor-projection-kind-mismatch',
    String(descriptor.projectionKind),
  );
  assertCondition(
    typeof descriptor.zoneId === 'string' && descriptor.zoneId.length > 0,
    'hud-descriptor-zone-id-required',
  );
  assertCondition(
    Number.isSafeInteger(descriptor.generation) && descriptor.generation > 0,
    'hud-descriptor-generation-invalid',
    String(descriptor.generation),
  );
  assertCondition(
    Number.isFinite(descriptor.world?.x) && Number.isFinite(descriptor.world?.y),
    'hud-descriptor-world-invalid',
  );
  assertCondition(
    Number.isFinite(descriptor.point?.x) && Number.isFinite(descriptor.point?.y),
    'hud-descriptor-point-invalid',
  );
  assertCondition(
    Number.isFinite(descriptor.rotation)
      && descriptor.rotation >= -Math.PI - 1e-9
      && descriptor.rotation <= Math.PI + 1e-9,
    'hud-descriptor-rotation-invalid',
    String(descriptor.rotation),
  );
  assertCondition(
    RF_W042_POINTER_STATES.includes(descriptor.state),
    'hud-descriptor-state-invalid',
    String(descriptor.state),
  );
  assertCondition(
    RF_W042_ROTATION_SOURCES.includes(descriptor.rotationSource),
    'hud-descriptor-rotation-source-invalid',
    String(descriptor.rotationSource),
  );
  assertCondition(
    (descriptor.state === 'moving') === (descriptor.rotationSource === 'motion'),
    'hud-descriptor-motion-state-source-mismatch',
  );
  assertCondition(
    descriptor.state === 'moving' || descriptor.rotationSource !== 'motion',
    'hud-descriptor-stationary-source-motion',
  );
  if (descriptor.rotationSource === 'initial-frame0') {
    assertCondition(
      descriptor.state === 'stationary',
      'hud-descriptor-frame0-must-be-stationary',
    );
    assertCondition(
      Math.abs(descriptor.rotation) <= 1e-9,
      'hud-descriptor-frame0-rotation-must-be-zero',
      String(descriptor.rotation),
    );
    assertCondition(
      descriptor.hasDirection === false,
      'hud-descriptor-frame0-has-no-direction',
    );
  }
  if (descriptor.state === 'moving') {
    assertCondition(
      descriptor.hasDirection === true && descriptor.isMoving === true,
      'hud-descriptor-moving-requires-direction',
    );
  }
  return true;
}

export function buildRfW042Contract() {
  return {
    schema: RF_W042_CONTRACT_SCHEMA,
    workItem: RF_W042_WORK_ITEM,
    issue: RF_W042_ISSUE,
    issueNumber: RF_W042_ISSUE_NUMBER,
    round: RF_W042_ROUND,
    generatedAt: RF_W042_GENERATED_AT,
    scope: {
      playerMapSurface: '#zoneMapCard #zoneMapCanvas',
      mainMapOnly: true,
      worldMapDrawerUsedAsMainMap: false,
      minimapUsedAsMainMap: false,
      classicHudAssetsWired: false,
      classicRegionRoutingWired: false,
      locationTriggerWired: false,
      useMinimapExtWired: false,
      liveMinDirectionPixelsClosed: false,
      originalParityClaim: false,
    },
    classicEvidence: RF_W042_CLASSIC_EVIDENCE,
    modernRuntime: {
      canvasSelector: '#zoneMapCanvas',
      canvasSize: [264, 148],
      padding: 7,
      mapKind: RF_W042_MAIN_MAP_KIND,
      projectionKind: RF_W042_PROJECTION_KIND,
      sourceAdapter: 'W018/client-map-base-mosaic',
      datasetKeys: RF_W042_HUD_DATASET_KEYS,
      datasetAttributes: RF_W042_HUD_DATASET_ATTRIBUTES,
      pointerStates: RF_W042_POINTER_STATES,
      rotationSources: RF_W042_ROTATION_SOURCES,
      retainedRotationField: 'zoneMap.selfRotation',
    },
    starterVillages: RF_W042_THREE_STARTER_VILLAGES,
    crossZoneAcceptance: RF_W042_CROSS_ZONE_ACCEPTANCE,
    residuals: RF_W042_RESIDUAL_SPECS,
    coordination: {
      priorW041GameAppPin: RF_W041_GAME_APP_PIN_TEXT(),
    },
  };
}

function RF_W041_GAME_APP_PIN_TEXT() {
  return {
    ...RF_W042_PRIOR_W041_GAME_APP_PIN,
    action:
      'After the sole-owner RF-W042 game-app.js change, root coordinates RF-W041 re-pinning without this slice editing W041 files.',
  };
}

export function buildRfW042ResidualRegister() {
  return {
    schema: RF_W042_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W042_WORK_ITEM,
    issue: RF_W042_ISSUE,
    issueNumber: RF_W042_ISSUE_NUMBER,
    round: RF_W042_ROUND,
    generatedAt: RF_W042_GENERATED_AT,
    policy: {
      failClosed: true,
      nonePromotedClosed: true,
      minimumOpenCount: RF_W042_RESIDUAL_SPECS.length,
    },
    residuals: RF_W042_RESIDUAL_SPECS,
  };
}

export function assertRfW042ContractInvariants(contract) {
  assertCondition(Boolean(contract), 'contract-required');
  assertCondition(
    contract.schema === RF_W042_CONTRACT_SCHEMA,
    'contract-schema-mismatch',
    String(contract.schema),
  );
  assertCondition(
    contract.workItem === RF_W042_WORK_ITEM,
    'work-item-mismatch',
    String(contract.workItem),
  );
  assertCondition(
    contract.issue === RF_W042_ISSUE
      && contract.issueNumber === RF_W042_ISSUE_NUMBER,
    'issue-mismatch',
  );
  assertCondition(
    contract.round === RF_W042_ROUND,
    'round-mismatch',
    String(contract.round),
  );
  assertCondition(
    contract.scope?.mainMapOnly === true
      && contract.scope?.playerMapSurface === '#zoneMapCard #zoneMapCanvas'
      && contract.scope?.worldMapDrawerUsedAsMainMap === false
      && contract.scope?.minimapUsedAsMainMap === false,
    'main-map-scope-violation',
  );
  assertCondition(
    contract.scope?.classicHudAssetsWired === false
      && contract.scope?.classicRegionRoutingWired === false
      && contract.scope?.locationTriggerWired === false
      && contract.scope?.useMinimapExtWired === false
      && contract.scope?.liveMinDirectionPixelsClosed === false
      && contract.scope?.originalParityClaim === false,
    'unsupported-classic-parity-claim',
  );
  assertCondition(
    contract.modernRuntime?.mapKind === RF_W042_MAIN_MAP_KIND
      && contract.modernRuntime?.projectionKind === RF_W042_PROJECTION_KIND
      && contract.modernRuntime?.sourceAdapter ===
        'W018/client-map-base-mosaic',
    'modern-runtime-boundary-mismatch',
  );
  assertCondition(
    JSON.stringify(contract.modernRuntime?.datasetKeys)
      === JSON.stringify(RF_W042_HUD_DATASET_KEYS),
    'dataset-key-contract-mismatch',
  );
  assertCondition(
    RF_W042_HUD_DATASET_KEYS.every(
      (key) => (
        typeof RF_W042_HUD_DATASET_ATTRIBUTES[key] === 'string'
        && RF_W042_HUD_DATASET_ATTRIBUTES[key].startsWith('data-')
      ),
    )
      && JSON.stringify(contract.modernRuntime?.datasetAttributes)
        === JSON.stringify(RF_W042_HUD_DATASET_ATTRIBUTES),
    'dataset-attribute-contract-mismatch',
  );
  assertCondition(
    contract.starterVillages?.length === 3
      && contract.starterVillages[0]?.zoneId === '199'
      && contract.starterVillages[1]?.zoneId === '299'
      && contract.starterVillages[2]?.zoneId === '399',
    'three-starter-village-set-mismatch',
  );
  const classic = contract.classicEvidence;
  assertCondition(
    sameNumberArray(classic?.hudGeometry?.mainMapSize, [512, 512])
      && sameNumberArray(classic?.hudGeometry?.mapFrameSize, [540, 540])
      && sameNumberArray(classic?.hudGeometry?.minimapSize, [141, 146])
      && sameNumberArray(classic?.hudGeometry?.directionAtlasSize, [480, 20])
      && sameNumberArray(classic?.hudGeometry?.directionCellSize, [20, 20]),
    'classic-hud-geometry-mismatch',
  );
  assertCondition(
    JSON.stringify(classic?.regionRouting?.priorityOrder)
      === JSON.stringify(['ge', 'noImageBand', 'ep', 'el', 'es', 'fr'])
      && classic?.regionRouting?.openIntervals === true
      && classic?.regionRouting?.noImageBand
        ?.throttleUninitializedDimensionRisk === true
      && classic?.regionRouting?.swaps?.length === 2,
    'classic-region-routing-mismatch',
  );
  assertCondition(
    classic?.projection?.divisor === '4/scale'
      && sameNumberArray(
        classic?.projection?.throttleDivergenceFixture?.mainRelative,
        [456, 406],
      )
      && sameNumberArray(
        classic?.projection?.throttleDivergenceFixture?.throttleRelative,
        [344, 1194],
      ),
    'classic-projection-mismatch',
  );
  assertCondition(
    classic?.direction?.initialQuantizedFrameCache === 0
      && classic?.direction?.frame24WrapsTo === 0
      && classic?.direction?.liveAtlasPixelDirectionClosed === false,
    'classic-direction-mismatch',
  );
  assertCondition(
    classic?.locationTrigger?.recordCount === 47
      && classic?.locationTrigger?.radiusRule ===
        'nearestDistance < radius * 100'
      && classic?.locationTrigger?.boundaryInclusive === false
      && classic?.locationTrigger?.directNameWhitelist?.includes(321) === true
      && classic?.locationTrigger?.bit0SetZoneIds?.includes(321) === true,
    'classic-location-trigger-mismatch',
  );
  assertCondition(
    classic?.announcement?.messageId === 26
      && classic?.announcement?.template === '进入%s地区。',
    'classic-announcement-mismatch',
  );
  assertCondition(
    JSON.stringify(classic?.minimap?.childIds) === JSON.stringify([1, 2, 3, 4])
      && classic?.minimap?.hasId0Sentinel === false
      && classic?.minimap?.tierRowCount === 8
      && classic?.minimap?.tierWriterHasBoundsCheck === false
      && classic?.minimap
        ?.useMinimapExtChangesRoutingZoomTierOrFlags === false,
    'classic-minimap-boundary-mismatch',
  );
  assertCondition(
    contract.crossZoneAcceptance?.fromZoneId === '399'
      && contract.crossZoneAcceptance?.toZoneId === '321'
      && contract.crossZoneAcceptance?.announcement === '进入水牢地区。'
      && contract.crossZoneAcceptance?.hasTerrainFallback === true,
    'cross-zone-acceptance-mismatch',
  );
  assertCondition(
    Array.isArray(contract.residuals)
      && contract.residuals.length === RF_W042_RESIDUAL_SPECS.length,
    'residual-count-mismatch',
  );
  const residualIds = contract.residuals.map((entry) => entry.id);
  assertCondition(
    new Set(residualIds).size === residualIds.length
      && RF_W042_RESIDUAL_SPECS.every(
        (expected, index) => (
          residualIds[index] === expected.id
          && contract.residuals[index].status === 'open'
          && contract.residuals[index].summary === expected.summary
        ),
      ),
    'residual-register-mismatch',
  );
  return true;
}

export function assertRfW042ResidualRegisterInvariants(register) {
  assertCondition(Boolean(register), 'residual-register-required');
  assertCondition(
    register.schema === RF_W042_RESIDUAL_REGISTER_SCHEMA,
    'residual-register-schema-mismatch',
    String(register.schema),
  );
  assertCondition(
    register.workItem === RF_W042_WORK_ITEM
      && register.issue === RF_W042_ISSUE
      && register.round === RF_W042_ROUND,
    'residual-register-identity-mismatch',
  );
  assertCondition(
    register.policy?.failClosed === true
      && register.policy?.nonePromotedClosed === true
      && register.policy?.minimumOpenCount === RF_W042_RESIDUAL_SPECS.length,
    'residual-register-policy-mismatch',
  );
  assertCondition(
    JSON.stringify(register.residuals)
      === JSON.stringify(RF_W042_RESIDUAL_SPECS),
    'residual-register-content-mismatch',
  );
  assertCondition(
    register.residuals.every(
      (entry) => entry.status === 'open' && typeof entry.id === 'string',
    ),
    'residual-promoted-closed',
  );
  return true;
}

export const RF_W042_REQUIRED_SOURCE_MARKERS = Object.freeze({
  contractImport:
    "from './rf-w042-zone-map-hud-contract.js'",
  telemetryImport: 'resolveZoneMapPointerTelemetry',
  mapKindAssignment: 'canvas.dataset.mapKind',
  zoneIdAssignment: 'canvas.dataset.zoneId',
  zoneMapGenerationAssignment: 'canvas.dataset.zoneMapGeneration',
  pointerProjectionAssignment: 'canvas.dataset.pointerProjection',
  pointerXAssignment: 'canvas.dataset.pointerX',
  pointerYAssignment: 'canvas.dataset.pointerY',
  pointerWorldXAssignment: 'canvas.dataset.pointerWorldX',
  pointerWorldYAssignment: 'canvas.dataset.pointerWorldY',
  pointerRotationAssignment: 'canvas.dataset.pointerRotation',
  pointerStateAssignment: 'canvas.dataset.pointerState',
  pointerRotationSourceAssignment:
    'canvas.dataset.pointerRotationSource',
  cleanupMapKindDeletion: 'delete canvas.dataset.mapKind',
  cleanupZoneIdDeletion: 'delete canvas.dataset.zoneId',
  cleanupZoneMapGenerationDeletion:
    'delete canvas.dataset.zoneMapGeneration',
  cleanupPointerProjectionDeletion:
    'delete canvas.dataset.pointerProjection',
  cleanupPointerXDeletion: 'delete canvas.dataset.pointerX',
  cleanupPointerYDeletion: 'delete canvas.dataset.pointerY',
  cleanupPointerWorldXDeletion: 'delete canvas.dataset.pointerWorldX',
  cleanupPointerWorldYDeletion: 'delete canvas.dataset.pointerWorldY',
  cleanupPointerRotationDeletion:
    'delete canvas.dataset.pointerRotation',
  cleanupPointerStateDeletion: 'delete canvas.dataset.pointerState',
  cleanupPointerRotationSourceDeletion:
    'delete canvas.dataset.pointerRotationSource',
});

export const RF_W042_FORBIDDEN_RUNTIME_MARKERS = Object.freeze([
  'map-ge.png',
  'map-el.png',
  'map-es.png',
  'map-ep.png',
  'map-fr.png',
  'MapFrame.png',
  'Minimap.png',
  'Direction.png',
]);

export function inspectRfW042SourceWiring(sourceText) {
  const source = String(sourceText ?? '');
  const markers = Object.fromEntries(
    Object.entries(RF_W042_REQUIRED_SOURCE_MARKERS).map(
      ([key, marker]) => [key, source.includes(marker)],
    ),
  );
  const mainMapDatasetWiring = (
    markers.mapKindAssignment
    && markers.zoneIdAssignment
    && markers.zoneMapGenerationAssignment
    && markers.pointerProjectionAssignment
    && markers.pointerXAssignment
    && markers.pointerYAssignment
    && markers.pointerWorldXAssignment
    && markers.pointerWorldYAssignment
    && markers.pointerRotationAssignment
    && markers.pointerStateAssignment
    && markers.pointerRotationSourceAssignment
  );
  const cleanupWiring = (
    markers.cleanupMapKindDeletion
    && markers.cleanupZoneIdDeletion
    && markers.cleanupZoneMapGenerationDeletion
    && markers.cleanupPointerProjectionDeletion
    && markers.cleanupPointerXDeletion
    && markers.cleanupPointerYDeletion
    && markers.cleanupPointerWorldXDeletion
    && markers.cleanupPointerWorldYDeletion
    && markers.cleanupPointerRotationDeletion
    && markers.cleanupPointerStateDeletion
    && markers.cleanupPointerRotationSourceDeletion
  );
  const forbiddenRuntimeMarkersFound =
    RF_W042_FORBIDDEN_RUNTIME_MARKERS.filter((marker) => source.includes(marker));
  const checks = {
    contractImport: markers.contractImport,
    telemetryImport: markers.telemetryImport,
    mainMapDatasetWiring,
    cleanupWiring,
    legacyHudAssetsAbsent: forbiddenRuntimeMarkersFound.length === 0,
    worldDrawerNotUsedForTelemetry: !source.includes(
      "querySelector('#utilityDrawer').dataset.mapKind",
    ),
  };
  return {
    checks,
    markers,
    forbiddenRuntimeMarkersFound,
    wired: Object.values(checks).every(Boolean),
  };
}

export function stableJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableJson(entry)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => (
    `${JSON.stringify(key)}:${stableJson(value[key])}`
  )).join(',')}}`;
}
