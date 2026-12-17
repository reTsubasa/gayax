import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseClientTob } from '../src/client-map-format.js';
import {
  CLIENT_BASE_MAP_IMAGE_ORIENTATION,
  CLIENT_BASE_MAP_PLACEMENT_POLICY,
} from '../src/client-map-placement.js';
import { WORLDS } from '../src/worlds.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import { resolveClientDetailRuntimeLayers, sampleClientDetailWorld } from '../public/client-detail-runtime.js';
import {
  fitZoneMapLayout,
  resolveZoneMapArrow,
  worldRectToZoneMapCanvasRect,
  worldToZoneMapCanvasPoint,
} from '../public/zone-map-ux.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const importsDir = path.join(projectRoot, 'imports');
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportPath = path.join(outputDir, 'map-orientation-qa-report.json');

export const EXPECTED_MAP_ORIENTATION = CLIENT_BASE_MAP_IMAGE_ORIENTATION;
const LEGACY_Y_UP_ORIENTATION = 'north-up';
const PATCH_RADIUS = 8;
const VILLAGE_BUILDING_RADIUS_WORLD = 600;
const VILLAGE_MAX_PORTAL_SPAWN_DISTANCE = 100;
const VILLAGE_MAX_CLUSTER_RADIUS_PX = 160;
const VILLAGE_MIN_BUILDINGS = 4;
const VILLAGE_MIN_WARMTH_ADVANTAGE = 4;
const VILLAGE_SPECS = Object.freeze([
  {
    zoneId: '101',
    createLocationId: 1,
    portalId: 10101,
    villageName: '图本萨',
  },
  {
    zoneId: '201',
    createLocationId: 3,
    portalId: 20101,
    villageName: '维奥瓦',
  },
  {
    zoneId: '301',
    createLocationId: 5,
    portalId: 30101,
    villageName: '兰蒂',
  },
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function round(value, digits = 2) {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function projectWorldToMapPixel({
  worldX,
  worldY,
  bounds,
  imageWidth,
  imageHeight,
  orientation = EXPECTED_MAP_ORIENTATION,
}) {
  const u = clamp(
    (Number(worldX) - bounds.minX) / Math.max(1e-9, bounds.maxX - bounds.minX),
    0,
    1,
  );
  const v = clamp(
    (Number(worldY) - bounds.minY) / Math.max(1e-9, bounds.maxY - bounds.minY),
    0,
    1,
  );
  const imageV = orientation === EXPECTED_MAP_ORIENTATION ? v : 1 - v;
  return {
    x: Math.round(u * (imageWidth - 1)),
    y: Math.round(imageV * (imageHeight - 1)),
    normalized: {
      x: round(u, 6),
      y: round(imageV, 6),
    },
  };
}

export function evaluateOrientationProbe({
  orientation,
  worldX,
  worldY,
  bounds,
  imageWidth,
  imageHeight,
  expectedPixel,
}) {
  const pixel = projectWorldToMapPixel({
    worldX,
    worldY,
    bounds,
    imageWidth,
    imageHeight,
    orientation,
  });
  const errors = [];
  if (orientation !== EXPECTED_MAP_ORIENTATION) {
    errors.push('LEGACY_Y_UP_ORIENTATION');
  }
  if (
    !expectedPixel
    || pixel.x !== expectedPixel.x
    || pixel.y !== expectedPixel.y
  ) {
    errors.push('PIXEL_COORDINATE_MISMATCH');
  }
  return {
    accepted: errors.length === 0,
    orientation,
    world: { x: round(Number(worldX)), y: round(Number(worldY)) },
    pixel,
    expectedPixel: expectedPixel ?? null,
    errors,
  };
}

function patchStats(png, pixelX, pixelY, radius = PATCH_RADIUS) {
  const left = Math.max(0, pixelX - radius);
  const right = Math.min(png.width - 1, pixelX + radius);
  const top = Math.max(0, pixelY - radius);
  const bottom = Math.min(png.height - 1, pixelY + radius);
  let count = 0;
  let samples = 0;
  let red = 0;
  let green = 0;
  let blue = 0;
  let luma = 0;
  let saturation = 0;
  let edge = 0;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const index = (y * png.width + x) * 4;
      const r = png.data[index];
      const g = png.data[index + 1];
      const b = png.data[index + 2];
      red += r;
      green += g;
      blue += b;
      luma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const maximum = Math.max(r, g, b);
      saturation += maximum > 0 ? (maximum - Math.min(r, g, b)) / maximum : 0;
      count += 1;
      if (x === left || y === top) continue;
      const leftIndex = (y * png.width + (x - 1)) * 4;
      const upIndex = ((y - 1) * png.width + x) * 4;
      edge += (
        Math.abs(r - png.data[leftIndex])
        + Math.abs(g - png.data[leftIndex + 1])
        + Math.abs(b - png.data[leftIndex + 2])
        + Math.abs(r - png.data[upIndex])
        + Math.abs(g - png.data[upIndex + 1])
        + Math.abs(b - png.data[upIndex + 2])
      ) / 6;
      samples += 1;
    }
  }
  const safeCount = Math.max(1, count);
  const meanRed = red / safeCount;
  const meanGreen = green / safeCount;
  const meanBlue = blue / safeCount;
  return {
    meanRgb: [
      Math.round(meanRed),
      Math.round(meanGreen),
      Math.round(meanBlue),
    ],
    warmth: round(meanRed - meanGreen),
    luma: round(luma / safeCount),
    saturation: round(saturation / safeCount, 4),
    edge: round(edge / Math.max(1, samples)),
  };
}

function averagePatchStats(statsList) {
  if (statsList.length === 0) {
    return {
      samples: 0,
      meanRgb: [0, 0, 0],
      warmth: 0,
      luma: 0,
      saturation: 0,
      edge: 0,
    };
  }
  const total = {
    red: 0,
    green: 0,
    blue: 0,
    warmth: 0,
    luma: 0,
    saturation: 0,
    edge: 0,
  };
  for (const stats of statsList) {
    total.red += stats.meanRgb[0];
    total.green += stats.meanRgb[1];
    total.blue += stats.meanRgb[2];
    total.warmth += stats.warmth;
    total.luma += stats.luma;
    total.saturation += stats.saturation;
    total.edge += stats.edge;
  }
  const count = statsList.length;
  return {
    samples: count,
    meanRgb: [
      round(total.red / count, 1),
      round(total.green / count, 1),
      round(total.blue / count, 1),
    ],
    warmth: round(total.warmth / count),
    luma: round(total.luma / count),
    saturation: round(total.saturation / count, 4),
    edge: round(total.edge / count),
  };
}

function sampleAnchor(png, bounds, anchor) {
  const down = projectWorldToMapPixel({
    worldX: anchor.x,
    worldY: anchor.y,
    bounds,
    imageWidth: png.width,
    imageHeight: png.height,
    orientation: EXPECTED_MAP_ORIENTATION,
  });
  const legacyUp = projectWorldToMapPixel({
    worldX: anchor.x,
    worldY: anchor.y,
    bounds,
    imageWidth: png.width,
    imageHeight: png.height,
    orientation: LEGACY_Y_UP_ORIENTATION,
  });
  return {
    kind: anchor.kind,
    id: anchor.id ?? null,
    world: { x: round(anchor.x), y: round(anchor.y) },
    yDown: {
      pixel: [down.x, down.y],
      ...patchStats(png, down.x, down.y),
    },
    legacyYUp: {
      pixel: [legacyUp.x, legacyUp.y],
      ...patchStats(png, legacyUp.x, legacyUp.y),
    },
  };
}

function renderChainChecks() {
  const rendererSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  const detailSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'client-detail-runtime.js'),
    'utf8',
  );
  const zoneMapSource = fs.readFileSync(
    path.join(projectRoot, 'public', 'zone-map-ux.js'),
    'utf8',
  );
  const indexHtml = fs.readFileSync(
    path.join(projectRoot, 'public', 'index.html'),
    'utf8',
  );

  const detailWorld = WORLDS.get('199');
  const detailLayers = resolveClientDetailRuntimeLayers(detailWorld);
  const detailTopLeft = sampleClientDetailWorld(detailLayers, 5000, 15000);
  const detailLegacyYUp = sampleClientDetailWorld(detailLayers, 5000, 20000);
  const layout = fitZoneMapLayout({
    canvasWidth: 264,
    canvasHeight: 148,
    worldWidth: 5000,
    worldHeight: 10000,
    padding: 8,
  });
  const mapTopLeft = worldToZoneMapCanvasPoint(0, 0, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  const mapBottomRight = worldToZoneMapCanvasPoint(5000, 10000, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  const mapRect = worldRectToZoneMapCanvasRect({
    minX: 0,
    minY: 5000,
    maxX: 2500,
    maxY: 10000,
  }, {
    worldWidth: 5000,
    worldHeight: 10000,
    layout,
  });
  const arrowDown = resolveZoneMapArrow({ dirX: 0, dirY: 1, moving: true });
  const arrowUp = resolveZoneMapArrow({ dirX: 0, dirY: -1, moving: true });

  const checks = {
    baseDetailDecalLightingShareYDownUv:
      /\(worldPosition\.x - rect\.x\) \/ rectWidth,\s*\(worldPosition\.y - rect\.y\) \/ rectHeight/u
        .test(rendererSource)
      && !/\(rect\.w - worldPosition\.y\) \/ rectHeight/u.test(rendererSource)
      && /vec2 zoneTileCoordinate = uv \* 640\.0;/u.test(rendererSource)
      && /vec3\(uv, float\(lightingLayer\)\)/u.test(rendererSource)
      && /vec3\(uv, float\(decalLayers\.x\)\)/u.test(rendererSource),
    detailRuntimeSamplesYDown:
      /const uvY = \(y - rect\.minY\) \/ rect\.height;/u.test(detailSource)
      && detailTopLeft?.uv0?.[0] === 0
      && detailTopLeft?.uv0?.[1] === 0
      && detailLegacyYUp?.uv0?.[1] === 1,
    zoneMapProjectsYDown:
      Math.abs(mapTopLeft.y - layout.originY) < 1e-6
      && Math.abs(mapBottomRight.y - (layout.originY + layout.drawHeight)) < 1e-6
      && Math.abs(mapRect.y - (layout.originY + layout.drawHeight / 2)) < 1e-6
      && /resolvedLayout\.originY \+ normalizedY \* resolvedLayout\.drawHeight/u
        .test(zoneMapSource),
    playerArrowRotatesForYDown:
      Math.abs(Math.abs(arrowDown.rotation) - Math.PI) < 1e-6
      && Math.abs(arrowUp.rotation) < 1e-6
      && /Math\.atan2\(normalizedX, -normalizedY\)/u.test(zoneMapSource),
    mapLegendAvoidsFalseNorthLabel:
      /区域全图/u.test(indexHtml)
      && !/世界 \+Y 向下|\+Y ↓|北向朝上/u.test(indexHtml),
  };
  return {
    passed: Object.values(checks).every(Boolean),
    checks,
    probes: {
      detailTopLeft,
      detailLegacyYUp,
      mapTopLeft,
      mapBottomRight,
      mapRect,
      arrowDownRotation: round(arrowDown.rotation, 6),
      arrowUpRotation: round(arrowUp.rotation, 6),
    },
  };
}

function buildAnchorList({ zoneId, bounds, portals, createLocations, zoneData, buildings }) {
  const anchors = [];
  const origin = zoneData?.origin;
  if (
    origin
    && origin.x >= bounds.minX
    && origin.x <= bounds.maxX
    && origin.y >= bounds.minY
    && origin.y <= bounds.maxY
  ) {
    anchors.push({ kind: 'zone-origin', id: zoneId, x: origin.x, y: origin.y });
  }
  for (const portal of portals) {
    if (
      portal.x < bounds.minX
      || portal.x > bounds.maxX
      || portal.y < bounds.minY
      || portal.y > bounds.maxY
    ) {
      continue;
    }
    anchors.push({
      kind: 'portal',
      id: portal.id,
      x: portal.x,
      y: portal.y,
    });
  }
  for (const location of createLocations) {
    anchors.push({
      kind: 'spawn',
      id: location.id,
      x: location.x,
      y: location.y,
    });
  }
  for (const building of buildings) {
    anchors.push({
      kind: 'building',
      id: building.id,
      x: building.x,
      y: building.y,
    });
  }
  return anchors;
}

function evaluateVillage(spec, context) {
  const { map, png, bounds, portals, createLocations, buildings } = context;
  const spawn = createLocations.find(
    (location) => Number(location.id) === spec.createLocationId,
  );
  const portal = portals.find(
    (candidate) => Number(candidate.id) === spec.portalId,
  );
  if (!spawn || !portal) {
    return {
      ...spec,
      pass: false,
      errors: ['VILLAGE_ANCHOR_MISSING'],
    };
  }
  const nearbyBuildings = buildings
    .filter(
      (building) => Math.hypot(building.x - spawn.x, building.y - spawn.y)
        <= VILLAGE_BUILDING_RADIUS_WORLD,
    )
    .slice()
    .sort(
      (left, right) => (
        Math.hypot(left.x - spawn.x, left.y - spawn.y)
        - Math.hypot(right.x - spawn.x, right.y - spawn.y)
      ),
    );
  const villageAnchors = [
    { kind: 'spawn', id: spawn.id, x: spawn.x, y: spawn.y },
    { kind: 'portal', id: portal.id, x: portal.x, y: portal.y },
    ...nearbyBuildings.map((building) => ({
      kind: 'building',
      id: building.id,
      x: building.x,
      y: building.y,
    })),
  ];
  const sampledAnchors = villageAnchors.map(
    (anchor) => sampleAnchor(png, bounds, anchor),
  );
  const downStats = averagePatchStats(sampledAnchors.map((anchor) => anchor.yDown));
  const legacyYUpStats = averagePatchStats(
    sampledAnchors.map((anchor) => anchor.legacyYUp),
  );
  const warmthAdvantage = round(downStats.warmth - legacyYUpStats.warmth);
  const spawnPortalDistance = Math.hypot(
    spawn.x - portal.x,
    spawn.y - portal.y,
  );
  const centroidWorld = {
    x: villageAnchors.reduce((sum, anchor) => sum + anchor.x, 0)
      / villageAnchors.length,
    y: villageAnchors.reduce((sum, anchor) => sum + anchor.y, 0)
      / villageAnchors.length,
  };
  const clusterRadiusWorld = Math.max(
    ...villageAnchors.map(
      (anchor) => Math.hypot(anchor.x - centroidWorld.x, anchor.y - centroidWorld.y),
    ),
  );
  const clusterRadiusPx = round(
    (clusterRadiusWorld / Math.max(1, bounds.width)) * (png.width - 1),
  );
  const spawnPixel = sampledAnchors[0].yDown.pixel;
  const legacySample = evaluateOrientationProbe({
    orientation: LEGACY_Y_UP_ORIENTATION,
    worldX: spawn.x,
    worldY: spawn.y,
    bounds,
    imageWidth: png.width,
    imageHeight: png.height,
    expectedPixel: { x: spawnPixel[0], y: spawnPixel[1] },
  });
  const checks = {
    spawnPortalWithinVillage:
      spawnPortalDistance <= VILLAGE_MAX_PORTAL_SPAWN_DISTANCE,
    buildingClusterPresent: nearbyBuildings.length >= VILLAGE_MIN_BUILDINGS,
    anchorsClusterInOneImageRegion:
      clusterRadiusPx <= VILLAGE_MAX_CLUSTER_RADIUS_PX,
    yDownHasVillageWarmthAdvantage:
      warmthAdvantage >= VILLAGE_MIN_WARMTH_ADVANTAGE,
    legacyYUpSampleRejected: legacySample.accepted === false,
  };
  const errors = Object.entries(checks)
    .filter(([, pass]) => !pass)
    .map(([name]) => name);
  return {
    zoneId: spec.zoneId,
    mapId: map.id,
    villageName: spec.villageName,
    spawn: {
      id: spawn.id,
      world: { x: round(spawn.x), y: round(spawn.y) },
      pixel: spawnPixel,
    },
    portal: {
      id: portal.id,
      name: portal.name,
      world: { x: round(portal.x), y: round(portal.y) },
      pixel: sampledAnchors[1].yDown.pixel,
    },
    spawnPortalDistanceWorld: round(spawnPortalDistance),
    nearbyBuildingCount: nearbyBuildings.length,
    anchorCount: villageAnchors.length,
    clusterRadiusWorld: round(clusterRadiusWorld),
    clusterRadiusPx,
    yDownStats: downStats,
    legacyYUpStats,
    warmthAdvantage,
    sampledAnchors,
    legacyYUpSample: legacySample,
    checks,
    errors,
    pass: errors.length === 0,
  };
}

export function runMapOrientationQa() {
  const metadata = readJson(path.join(importsDir, 'gayax-client-map.json'));
  const content = readJson(path.join(importsDir, 'gayax-content.json'));
  const characterInit = readJson(path.join(importsDir, 'gayax-character-init.json'));
  const zoneById = new Map(
    (content.zones ?? []).map((zone) => [String(zone.id), zone]),
  );
  const zoneDataById = new Map(
    (content.zoneData ?? []).map((zone) => [String(zone.zoneId), zone]),
  );
  const portalsByZone = new Map();
  for (const portal of content.portals ?? []) {
    const zoneId = String(portal.zoneId);
    const list = portalsByZone.get(zoneId) ?? [];
    list.push(portal);
    portalsByZone.set(zoneId, list);
  }
  const createLocationsByZone = new Map();
  for (const location of characterInit.characterDefaults?.createLocations ?? []) {
    const zoneId = String(location.zoneId);
    const list = createLocationsByZone.get(zoneId) ?? [];
    list.push(location);
    createLocationsByZone.set(zoneId, list);
  }

  const maps = [];
  const mapContexts = new Map();
  const legacyYUpSamples = [];
  for (const map of metadata.maps ?? []) {
    const zone = zoneById.get(String(map.id));
    const worldEntry = (metadata.worldBaseMaps ?? []).find(
      (entry) => String(entry.worldZoneId) === String(zone?.id),
    ) ?? (metadata.worldBaseMaps ?? []).find(
      (entry) => entry.layers?.some(
        (layer) => String(layer.sourceZoneId) === String(map.id),
      ),
    );
    const layer = worldEntry?.layers?.find(
      (candidate) => String(candidate.sourceZoneId) === String(map.id),
    );
    const worldZone = zoneById.get(String(worldEntry?.worldZoneId));
    const bounds = layer?.bounds ?? zone?.server?.bounds ?? map.sourceBounds;
    const pngPath = path.join(projectRoot, map.basePng.file.path);
    const png = decodePng(fs.readFileSync(pngPath));
    const tobPath = path.join(projectRoot, map.tob.file.path);
    const tobRecords = parseClientTob(fs.readFileSync(tobPath)).records;
    const buildings = tobRecords
      .filter((record) => record.type === 2 && record.fields)
      .map((record) => ({
        id: record.id,
        x: record.fields.clientWorldX / 20,
        y: record.fields.clientWorldY / 20,
      }))
      .filter(
        (building) => (
          building.x >= bounds.minX
          && building.x <= bounds.maxX
          && building.y >= bounds.minY
          && building.y <= bounds.maxY
        ),
      );
    const portals = portalsByZone.get(String(map.id)) ?? [];
    const createLocations = createLocationsByZone.get(String(map.id)) ?? [];
    const zoneData = zoneDataById.get(String(map.id));
    const anchors = buildAnchorList({
      zoneId: String(map.id),
      bounds,
      portals,
      createLocations,
      zoneData,
      buildings,
    });
    const sampledAnchors = anchors.map(
      (anchor) => sampleAnchor(png, bounds, anchor),
    );
    const yDownStats = averagePatchStats(sampledAnchors.map((anchor) => anchor.yDown));
    const legacyYUpStats = averagePatchStats(
      sampledAnchors.map((anchor) => anchor.legacyYUp),
    );
    const warmthAdvantage = round(yDownStats.warmth - legacyYUpStats.warmth);
    const cornerDown = projectWorldToMapPixel({
      worldX: bounds.minX,
      worldY: bounds.minY,
      bounds,
      imageWidth: png.width,
      imageHeight: png.height,
      orientation: EXPECTED_MAP_ORIENTATION,
    });
    const legacyCornerProbe = evaluateOrientationProbe({
      orientation: LEGACY_Y_UP_ORIENTATION,
      worldX: bounds.minX,
      worldY: bounds.minY,
      bounds,
      imageWidth: png.width,
      imageHeight: png.height,
      expectedPixel: { x: cornerDown.x, y: cornerDown.y },
    });
    legacyYUpSamples.push({
      mapId: String(map.id),
      kind: 'corner-probe',
      ...legacyCornerProbe,
    });
    const expectedLocalY = layer
      ? Number(bounds.minY) - Number(worldZone?.server?.bounds?.minY)
      : 0;
    const metadataChecks = {
      orientation:
        map.presentation?.pixelMapping?.orientation === EXPECTED_MAP_ORIENTATION,
      sourceBoundsPresent: Boolean(
        bounds
        && Number.isFinite(bounds.width)
        && Number.isFinite(bounds.height)
        && bounds.width > 0
        && bounds.height > 0,
      ),
      imageSize:
        png.width === map.basePng.header.width
        && png.height === map.basePng.header.height,
      placementPolicy:
        !layer || (
          worldEntry.policy === CLIENT_BASE_MAP_PLACEMENT_POLICY
          || worldEntry.policy === 'standalone-zone-bounds-y-down'
        ),
      localRectYDown:
        !layer || (
          layer.localRect.y === expectedLocalY
          && layer.worldRect.minY === expectedLocalY
        ),
      yDownEvidence:
        /世界 Y 增大对应图像底部/u.test(
          worldEntry?.evidence?.orientation ?? '',
        ),
      legacyYUpProbeRejected: legacyCornerProbe.accepted === false,
    };
    const metadataPass = Object.values(metadataChecks).every(Boolean);
    const mapResult = {
      sourceZoneId: String(map.id),
      name: map.name,
      worldZoneId: worldEntry?.worldZoneId ?? null,
      imageSize: [png.width, png.height],
      bounds: layer?.worldRect ?? bounds,
      orientation: map.presentation?.pixelMapping?.orientation ?? null,
      policy: worldEntry?.policy ?? null,
      metadataChecks,
      metadataPass,
      recordCount: tobRecords.length,
      tobType2BuildingCount: buildings.length,
      anchorCount: anchors.length,
      anchorKinds: anchors.reduce((counts, anchor) => {
        counts[anchor.kind] = (counts[anchor.kind] ?? 0) + 1;
        return counts;
      }, {}),
      yDownStats,
      legacyYUpStats,
      warmthAdvantage,
      rawWarmthDirection:
        warmthAdvantage > 0
          ? 'y-down'
          : warmthAdvantage < 0
            ? 'y-up'
            : 'tie',
      legacyYUpSample: legacyCornerProbe,
    };
    maps.push(mapResult);
    mapContexts.set(String(map.id), {
      map,
      png,
      bounds,
      portals,
      createLocations,
      buildings,
    });
  }

  const villages = VILLAGE_SPECS.map((spec) => {
    const context = mapContexts.get(spec.zoneId);
    if (!context) {
      return {
        ...spec,
        pass: false,
        errors: ['MAP_CONTEXT_MISSING'],
      };
    }
    return evaluateVillage(spec, context);
  });
  const renderChain = renderChainChecks();
  const metadataPassCount = maps.filter((map) => map.metadataPass).length;
  const legacyRejectedCount = legacyYUpSamples.filter(
    (sample) => sample.accepted === false,
  ).length;
  const warmthSupportCount = maps.filter(
    (map) => map.warmthAdvantage >= VILLAGE_MIN_WARMTH_ADVANTAGE,
  ).length;
  const checks = {
    mapCount: maps.length === 30,
    allMapMetadataAligned: metadataPassCount === maps.length,
    renderChainConsistent: renderChain.passed,
    allVillagesAligned: villages.every((village) => village.pass),
    allLegacyYUpSamplesRejected: legacyRejectedCount === maps.length,
  };
  const report = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    expectedOrientation: EXPECTED_MAP_ORIENTATION,
    legacyOrientationRejected: LEGACY_Y_UP_ORIENTATION,
    methodology: {
      coordinateContract:
        'world +Y -> image bottom (Y-down); map pixel x/y use normalized bounds directly.',
      patchRadiusPx: PATCH_RADIUS,
      warmthMetric: 'mean(R) - mean(G) in local patch; supporting visual signal, not sole orientation authority.',
      villageAlignment:
        'spawn + village portal + nearby type2 buildings; checks clustered pixels and Y-down warmth advantage over legacy Y-up mirror.',
      legacyNegative:
        'every map and all three villages include an explicit north-up probe that must be rejected by contract and pixel mismatch.',
    },
    summary: {
      status: Object.values(checks).every(Boolean) ? 'passed' : 'failed',
      maps: maps.length,
      metadataAligned: metadataPassCount,
      legacyYUpSamplesRejected: legacyRejectedCount,
      warmthSupportingYDown: warmthSupportCount,
      warmthInconclusive: maps.length - warmthSupportCount,
      villageAnchorsPassed: villages.filter((village) => village.pass).length,
      renderChainChecksPassed: Object.values(renderChain.checks)
        .filter(Boolean).length,
      renderChainChecksTotal: Object.values(renderChain.checks).length,
    },
    checks,
    renderChain,
    maps,
    villageAnchorAlignment: villages,
    legacyYUpNegativeSamples: legacyYUpSamples,
  };
  return report;
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  fs.mkdirSync(outputDir, { recursive: true });
  const report = runMapOrientationQa();
  const reportBuffer = Buffer.from(`${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(reportPath, reportBuffer);
  const digest = sha256(reportBuffer);
  console.log(JSON.stringify({
    status: report.summary.status,
    reportPath: path.relative(projectRoot, reportPath).replaceAll('\\', '/'),
    sha256: digest,
    summary: report.summary,
    checks: report.checks,
    villages: report.villageAnchorAlignment.map((village) => ({
      zoneId: village.zoneId,
      villageName: village.villageName,
      pass: village.pass,
      warmthAdvantage: village.warmthAdvantage,
      nearbyBuildingCount: village.nearbyBuildingCount,
      clusterRadiusPx: village.clusterRadiusPx,
      errors: village.errors,
    })),
  }, null, 2));
  if (report.summary.status !== 'passed') process.exitCode = 1;
}
