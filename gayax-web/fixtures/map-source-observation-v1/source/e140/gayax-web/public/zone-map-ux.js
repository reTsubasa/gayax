const FULL_COVERAGE_EPSILON = 0.0005;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeAngle(angle) {
  const value = finiteNumber(angle, 0);
  return Math.atan2(Math.sin(value), Math.cos(value));
}

function normalizePlaceName(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  return text.replace(/地区$/u, '').trim();
}

function readablePercent(ratio) {
  return Number((clamp(ratio, 0, 1) * 100).toFixed(1));
}

function finiteOptionalNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function compactZoneIdentity(authority) {
  if (!authority) return null;
  return {
    zoneId: authority.zoneId ?? null,
    parentZoneId: authority.parentZoneId ?? null,
    regionZoneId: authority.regionZoneId ?? null,
    runtimeZoneId: authority.runtimeZoneId ?? null,
    parentDisplayName: authority.parentDisplayName ?? null,
    regionDisplayName: authority.regionDisplayName ?? null,
    displayName: authority.displayName ?? null,
  };
}

function resolveBaseMapRuntimeSource(clientMap) {
  const runtime = clientMap?.baseMapRuntime;
  if (!runtime || !Array.isArray(runtime.layers)) {
    return {
      runtime: null,
      layers: Array.isArray(clientMap?.baseMapLayers)
        ? clientMap.baseMapLayers
        : [],
      coverage: clientMap?.baseMapCoverage ?? null,
      mappingBasis:
        clientMap?.baseMapPresentation?.mappingBasis
        ?? clientMap?.presentation?.pixelMappingStatus
        ?? null,
      identity: compactZoneIdentity(clientMap?.authority),
    };
  }
  return {
    runtime,
    layers: runtime.layers,
    coverage: runtime.coverage ?? null,
    mappingBasis:
      runtime.mappingBasis
      ?? runtime.layers.find((layer) => layer?.mappingBasis)?.mappingBasis
      ?? clientMap?.baseMapPresentation?.mappingBasis
      ?? clientMap?.presentation?.pixelMappingStatus
      ?? null,
    identity: compactZoneIdentity(runtime.identity ?? clientMap?.authority),
  };
}

function normalizeLayerRect(rect, worldWidth, worldHeight) {
  const minX = finiteNumber(rect?.minX, finiteNumber(rect?.x, 0));
  const minY = finiteNumber(rect?.minY, finiteNumber(rect?.y, 0));
  const maxX = finiteNumber(
    rect?.maxX,
    minX + finiteNumber(rect?.width, 0),
  );
  const maxY = finiteNumber(
    rect?.maxY,
    minY + finiteNumber(rect?.height, 0),
  );
  return {
    minX: clamp(minX, 0, worldWidth),
    minY: clamp(minY, 0, worldHeight),
    maxX: clamp(maxX, 0, worldWidth),
    maxY: clamp(maxY, 0, worldHeight),
  };
}

export function resolveZoneMapSource(clientMap, world = {}) {
  const worldWidth = Math.max(
    1,
    finiteNumber(world?.width, finiteNumber(world?.terrain?.mapWidth, 1)),
  );
  const worldHeight = Math.max(
    1,
    finiteNumber(world?.height, finiteNumber(world?.terrain?.mapHeight, 1)),
  );
  const runtimeSource = resolveBaseMapRuntimeSource(clientMap);
  const rawLayers = runtimeSource.layers;
  const seen = new Set();
  const layers = [];
  for (const rawLayer of rawLayers) {
    const assetUrl = typeof rawLayer?.assetUrl === 'string'
      ? rawLayer.assetUrl.trim()
      : '';
    if (!assetUrl) continue;
    const worldRect = normalizeLayerRect(
      rawLayer?.worldRect,
      worldWidth,
      worldHeight,
    );
    if (worldRect.maxX <= worldRect.minX || worldRect.maxY <= worldRect.minY) {
      continue;
    }
    const signature = [
      assetUrl,
      worldRect.minX,
      worldRect.minY,
      worldRect.maxX,
      worldRect.maxY,
    ].join('|');
    if (seen.has(signature)) continue;
    seen.add(signature);
    layers.push({
      assetUrl,
      sourceZoneId: String(rawLayer?.sourceZoneId ?? rawLayer?.id ?? ''),
      sourceZoneName: rawLayer?.sourceZoneName ?? null,
      worldRect,
    });
  }

  if (layers.length === 0 && typeof clientMap?.basePng?.assetUrl === 'string') {
    const assetUrl = clientMap.basePng.assetUrl.trim();
    if (assetUrl) {
      layers.push({
        assetUrl,
        sourceZoneId: String(clientMap.basePng.sourceZoneId ?? world?.id ?? ''),
        sourceZoneName: world?.name ?? null,
        worldRect: {
          minX: 0,
          minY: 0,
          maxX: worldWidth,
          maxY: worldHeight,
        },
      });
    }
  }

  const declaredCoverage = Number(runtimeSource.coverage?.coverageRatio);
  const computedArea = layers.reduce(
    (sum, layer) => (
      sum
      + (layer.worldRect.maxX - layer.worldRect.minX)
        * (layer.worldRect.maxY - layer.worldRect.minY)
    ),
    0,
  );
  const fallbackCoverage = Math.min(
    1,
    computedArea / Math.max(1, worldWidth * worldHeight),
  );
  const coverageRatio = layers.length === 0
    ? 0
    : Number.isFinite(declaredCoverage)
      ? clamp(declaredCoverage, 0, 1)
      : fallbackCoverage;
  const mappingBasis = runtimeSource.mappingBasis;
  const hasTerrainFallback = layers.length === 0
    || coverageRatio < 1 - FULL_COVERAGE_EPSILON;
  const coveragePercent = readablePercent(coverageRatio);
  const label = layers.length === 0
    ? '区域地形图'
    : hasTerrainFallback
      ? `区域地图 · 已绘制 ${coveragePercent}%`
      : '完整区域地图';
  const uncoveredPresentation =
    runtimeSource.coverage?.uncoveredPresentation
    ?? 'terrain-fallback';
  const runtime = runtimeSource.runtime
    ? {
        schema: runtimeSource.runtime.schema ?? null,
        sourceField: runtimeSource.runtime.sourceField ?? null,
        composition: runtimeSource.runtime.composition ?? null,
        activationState: runtimeSource.runtime.activationState ?? null,
        rendererActivated:
          runtimeSource.runtime.rendererActivated === true,
      }
    : null;

  return {
    status: layers.length === 0
      ? 'terrain-fallback'
      : hasTerrainFallback
        ? 'base-map-mosaic'
        : 'original-base-map',
    layers,
    coverageRatio,
    coveragePercent,
    mappingBasis,
    hasTerrainFallback,
    uncoveredPresentation,
    label,
    runtime,
    identity: runtimeSource.identity
      ? { ...runtimeSource.identity }
      : null,
  };
}

export function fitZoneMapLayout({
  canvasWidth,
  canvasHeight,
  worldWidth,
  worldHeight,
  padding = 8,
} = {}) {
  const width = Math.max(1, finiteNumber(canvasWidth, 1));
  const height = Math.max(1, finiteNumber(canvasHeight, 1));
  const mapWidth = Math.max(1, finiteNumber(worldWidth, 1));
  const mapHeight = Math.max(1, finiteNumber(worldHeight, 1));
  const safePadding = clamp(
    finiteNumber(padding, 0),
    0,
    Math.min(width, height) / 3,
  );
  const scale = Math.min(
    (width - safePadding * 2) / mapWidth,
    (height - safePadding * 2) / mapHeight,
  );
  const drawWidth = mapWidth * scale;
  const drawHeight = mapHeight * scale;
  return {
    scale,
    drawWidth,
    drawHeight,
    originX: (width - drawWidth) / 2,
    originY: (height - drawHeight) / 2,
  };
}

export function worldToZoneMapCanvasPoint(
  x,
  y,
  { worldWidth, worldHeight, layout } = {},
) {
  const mapWidth = Math.max(1, finiteNumber(worldWidth, 1));
  const mapHeight = Math.max(1, finiteNumber(worldHeight, 1));
  const normalizedX = clamp(finiteNumber(x, 0) / mapWidth, 0, 1);
  const normalizedY = clamp(finiteNumber(y, 0) / mapHeight, 0, 1);
  const resolvedLayout = layout ?? {
    originX: 0,
    originY: 0,
    drawWidth: mapWidth,
    drawHeight: mapHeight,
  };
  return {
    x: resolvedLayout.originX + normalizedX * resolvedLayout.drawWidth,
    y: resolvedLayout.originY + normalizedY * resolvedLayout.drawHeight,
  };
}

export function worldRectToZoneMapCanvasRect(
  rect,
  { worldWidth, worldHeight, layout } = {},
) {
  const mapWidth = Math.max(1, finiteNumber(worldWidth, 1));
  const mapHeight = Math.max(1, finiteNumber(worldHeight, 1));
  const bounds = normalizeLayerRect(rect, mapWidth, mapHeight);
  const topLeft = worldToZoneMapCanvasPoint(
    bounds.minX,
    bounds.minY,
    { worldWidth: mapWidth, worldHeight: mapHeight, layout },
  );
  const bottomRight = worldToZoneMapCanvasPoint(
    bounds.maxX,
    bounds.maxY,
    { worldWidth: mapWidth, worldHeight: mapHeight, layout },
  );
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: Math.max(0, bottomRight.x - topLeft.x),
    height: Math.max(0, bottomRight.y - topLeft.y),
  };
}

export function resolveZoneMapArrow({
  dirX = 0,
  dirY = 0,
  fallbackRotation = 0,
  moving = false,
} = {}) {
  const x = finiteNumber(dirX, 0);
  const y = finiteNumber(dirY, 0);
  const length = Math.hypot(x, y);
  if (length > 0.0001) {
    const normalizedX = x / length;
    const normalizedY = y / length;
    return {
      rotation: Math.atan2(normalizedX, -normalizedY),
      x: normalizedX,
      y: normalizedY,
      hasDirection: true,
      isMoving: Boolean(moving),
    };
  }
  const rotation = normalizeAngle(fallbackRotation);
  return {
    rotation,
    x: Math.sin(rotation),
    y: -Math.cos(rotation),
    hasDirection: false,
    isMoving: false,
  };
}

export function resolveZonePlaceName(world, travel = null) {
  const travelNode = travel?.node ?? null;
  const nodeStarter = travelNode?.starterVillage;
  const travelStarterName = nodeStarter
    ? travelNode?.villageName
      ?? (typeof nodeStarter === 'object'
        ? nodeStarter.villageName ?? nodeStarter.name
        : null)
    : null;
  const worldStarterName = typeof world?.starterVillage === 'object'
    ? world.starterVillage?.villageName ?? world.starterVillage?.name
    : null;
  const starterCandidate = travelStarterName
    ?? worldStarterName
    ?? travelNode?.villageName;
  const placeName = normalizePlaceName(
    starterCandidate
      ?? world?.name
      ?? travelNode?.name
      ?? (world?.id !== undefined ? `区域 ${world.id}` : '未知区域'),
  );
  return placeName || '未知区域';
}

export function resolveZoneMapCanvasLabel({ title, plan } = {}) {
  const placeName = normalizePlaceName(title) || '当前区域';
  const summary = plan?.label || '区域地形图';
  return `当前区域主地图：${placeName}。${summary}。`;
}

export function resolveZoneEntryAnnouncement(
  payload = {},
  { mode = 'initial', previousKey = null } = {},
) {
  const world = payload?.world ?? null;
  const travel = payload?.travel ?? null;
  const placeName = resolveZonePlaceName(world, travel);
  const identity = compactZoneIdentity(
    world?.clientMap?.baseMapRuntime?.identity
    ?? world?.clientMap?.authority,
  );
  const worldId = String(world?.id ?? 'unknown');
  const explicitSequence = payload?.entrySequence
    ?? payload?.travelSequence
    ?? travel?.entrySequence;
  const tick = payload?.tick;
  let eventRef;
  const normalizedSequence = finiteOptionalNumber(explicitSequence);
  const normalizedTick = finiteOptionalNumber(tick);
  if (normalizedSequence !== null) {
    eventRef = `seq:${normalizedSequence}`;
  } else if (normalizedTick !== null) {
    eventRef = `tick:${normalizedTick}`;
  } else {
    const spawnX = Math.round(finiteNumber(world?.spawn?.x, 0));
    const spawnY = Math.round(finiteNumber(world?.spawn?.y, 0));
    eventRef = `pos:${spawnX},${spawnY}`;
  }
  const key = `${worldId}:${eventRef}`;
  const duplicate = previousKey !== null && previousKey === key;
  return {
    key,
    mode,
    worldId,
    placeName,
    text: `进入${placeName}地区。`,
    identity,
    duplicate,
    shouldAnnounce: !duplicate,
  };
}
