import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildCanonicalClientWorldBaseMaps,
} from './client-map-placement.js';
import { GAYAX_ZONES } from './game-data.js';
import {
  buildZoneIdentity,
  getZoneAuthorityModel,
} from './map-zone-authority.js';
import { createZone299MapSelector } from './zone299-map-selector.js';
import {
  ZONE_299_CHUNK_WORLD_UNITS,
  ZONE_299_MOSAIC_EXPECTED_COUNTS,
  ZONE_299_NEIGHBOR_OFFSETS,
  ZONE_299_PARENT_BOUNDS,
  ZONE_299_PARENT_CHUNK_GRID,
  ZONE_299_REQUIRED_SOURCE_ZONE_IDS,
  ZONE_299_SOURCE_ZONE_BOUNDS,
} from './zone299-map-mosaic.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
const assetRoot = path.resolve(projectRoot, 'imports', 'gayax-client', 'map');

export const BASE_MAP_TEXTURE_AUTHORITY_SCHEMA =
  'gayax-base-map-texture-authority-v1';
export const BASE_MAP_RUNTIME_AUTHORITY_SCHEMA =
  'gayax-base-map-runtime-authority-v1';
export const ZONE_299_RUNTIME_MOSAIC_SCHEMA =
  'gayax.zone299.runtime-mosaic.v1';
export const ZONE_299_RUNTIME_MOSAIC_POLICY = 'e202-chunk-mosaic';

export const GAYAX_CLIENT_MAP = fs.existsSync(metadataPath)
  ? JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
  : {
      schema: 1,
      format: {},
      evidence: {},
      summary: {},
      packages: {},
      tobZones: [],
      maps: [],
    };

let cachedCanonicalWorldBaseMaps = null;
let cachedZone299RuntimeMosaic = null;

function frozenRect(rect) {
  return Object.freeze({ ...rect });
}

function normalizeZero(value) {
  return Object.is(value, -0) ? 0 : value;
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const nested of Object.values(value)) {
    deepFreeze(nested);
  }
  return Object.freeze(value);
}

function zone299ChunkWorldRect(chunkX, chunkY, width = 1, height = 1) {
  const minX = (chunkX - 1000) * ZONE_299_CHUNK_WORLD_UNITS;
  const minY = (chunkY - 1000) * ZONE_299_CHUNK_WORLD_UNITS;
  return frozenRect({
    minX,
    minY,
    maxX: minX + width * ZONE_299_CHUNK_WORLD_UNITS,
    maxY: minY + height * ZONE_299_CHUNK_WORLD_UNITS,
    width: width * ZONE_299_CHUNK_WORLD_UNITS,
    height: height * ZONE_299_CHUNK_WORLD_UNITS,
  });
}

function zone299TargetRects(targetWorldRect, sourceBounds) {
  const targetZoneLocalRect = frozenRect({
    minX: targetWorldRect.minX - sourceBounds.minX,
    minY: targetWorldRect.minY - sourceBounds.minY,
    maxX: targetWorldRect.maxX - sourceBounds.minX,
    maxY: targetWorldRect.maxY - sourceBounds.minY,
    width: targetWorldRect.width,
    height: targetWorldRect.height,
  });
  const targetZoneNormalizedRect = Object.freeze({
    u0: normalizeZero(targetZoneLocalRect.minX / sourceBounds.width),
    v0: normalizeZero(targetZoneLocalRect.minY / sourceBounds.height),
    u1: normalizeZero(targetZoneLocalRect.maxX / sourceBounds.width),
    v1: normalizeZero(targetZoneLocalRect.maxY / sourceBounds.height),
  });
  const targetImagePixelRect = Object.freeze({
    x0: normalizeZero(targetZoneNormalizedRect.u0 * 1024),
    y0: normalizeZero(targetZoneNormalizedRect.v0 * 1024),
    x1: normalizeZero(targetZoneNormalizedRect.u1 * 1024),
    y1: normalizeZero(targetZoneNormalizedRect.v1 * 1024),
    width: normalizeZero(
      (targetZoneLocalRect.width / sourceBounds.width) * 1024,
    ),
    height: normalizeZero(
      (targetZoneLocalRect.height / sourceBounds.height) * 1024,
    ),
  });
  return Object.freeze({
    targetZoneLocalRect,
    targetZoneNormalizedRect,
    targetImagePixelRect,
  });
}

function greedyZone299ChunkRectangles(coords) {
  if (coords.length === 0) return [];
  const xMin = Math.min(...coords.map((entry) => entry.x));
  const xMax = Math.max(...coords.map((entry) => entry.x));
  const yMin = Math.min(...coords.map((entry) => entry.y));
  const yMax = Math.max(...coords.map((entry) => entry.y));
  const members = new Set(coords.map((entry) => `${entry.x},${entry.y}`));
  const visited = new Set();
  const rectangles = [];
  for (let y = yMin; y <= yMax; y += 1) {
    for (let x = xMin; x <= xMax; x += 1) {
      const startKey = `${x},${y}`;
      if (!members.has(startKey) || visited.has(startKey)) continue;
      let width = 1;
      while (
        x + width <= xMax
        && members.has(`${x + width},${y}`)
        && !visited.has(`${x + width},${y}`)
      ) {
        width += 1;
      }
      let height = 1;
      while (y + height <= yMax) {
        let rowMatches = true;
        for (let offsetX = 0; offsetX < width; offsetX += 1) {
          const nextKey = `${x + offsetX},${y + height}`;
          if (!members.has(nextKey) || visited.has(nextKey)) {
            rowMatches = false;
            break;
          }
        }
        if (!rowMatches) break;
        height += 1;
      }
      for (let offsetY = 0; offsetY < height; offsetY += 1) {
        for (let offsetX = 0; offsetX < width; offsetX += 1) {
          visited.add(`${x + offsetX},${y + offsetY}`);
        }
      }
      rectangles.push({
        xMin: x,
        yMin: y,
        width,
        height,
        cellCount: width * height,
      });
    }
  }
  return rectangles;
}

function zone299RuntimeMosaicFailure(error) {
  return deepFreeze({
    schema: ZONE_299_RUNTIME_MOSAIC_SCHEMA,
    status: 'blocked',
    layerSelectionPolicy: ZONE_299_RUNTIME_MOSAIC_POLICY,
    error: {
      code: error?.code ?? 'ZONE299_RUNTIME_MOSAIC_BUILD_FAILED',
      message: String(error?.message ?? error ?? 'unknown'),
    },
    layers: [],
    cells: [],
    patches: [],
    sourceZoneIds: [...ZONE_299_REQUIRED_SOURCE_ZONE_IDS].map(String),
    occupancyClaim: false,
    slotResidencyClaimed: false,
    drawGateClaimed: false,
    pixelParityClaimed: false,
  });
}

function buildZone299RuntimeMosaicUncached() {
  const selector = createZone299MapSelector();
  const candidates = selector.buildCandidateMap();
  const census = selector.getCensus();
  const layers = ZONE_299_REQUIRED_SOURCE_ZONE_IDS.map((zoneId, layerIndex) => {
    const id = String(zoneId);
    const sourceBounds = ZONE_299_SOURCE_ZONE_BOUNDS[id];
    const map = GAYAX_CLIENT_MAP.maps.find(
      (candidate) => candidate.id === id,
    );
    if (!sourceBounds || !map) {
      const error = new Error(`Zone 299 拼图缺少源区 ${id} 的底图记录`);
      error.code = 'ZONE299_RUNTIME_MOSAIC_SOURCE_MISSING';
      throw error;
    }
    const pngAssetUrl = `/api/client-map/assets/base${id}.png`;
    const ddsAssetUrl = `/api/client-map/assets/base${id}.dds`;
    return {
      layerIndex,
      sourceZoneId: id,
      rect: frozenRect(sourceBounds),
      worldRect: frozenRect(sourceBounds),
      sourceBounds: frozenRect(sourceBounds),
      assetUrl: pngAssetUrl,
      pngAssetUrl,
      ddsAssetUrl,
      mappingBasis: 'E202-candidate-first-hit-y-down',
      png: map.basePng?.file
        ? {
            bytes: map.basePng.file.bytes,
            sha256: map.basePng.file.sha256,
          }
        : null,
      dds: map.baseDds?.file
        ? {
            bytes: map.baseDds.file.bytes,
            sha256: map.baseDds.file.sha256,
          }
        : null,
    };
  });
  const layerIndexByZone = new Map(
    layers.map((layer) => [layer.sourceZoneId, layer.layerIndex]),
  );
  const cells = candidates.map((candidate, index) => {
    const resolution = candidate.resolution;
    const sourceZoneId = resolution === 'empty'
      ? null
      : String(candidate.candidateZoneId);
    const layerIndex = sourceZoneId === null
      ? -1
      : layerIndexByZone.get(sourceZoneId);
    if (sourceZoneId !== null && !Number.isInteger(layerIndex)) {
      const error = new Error(
        `Zone 299 拼图单元格 ${index} 指向未归档源区 ${sourceZoneId}`,
      );
      error.code = 'ZONE299_RUNTIME_MOSAIC_SOURCE_MISSING';
      throw error;
    }
    const offsetIndex = resolution === 'empty'
      ? null
      : (candidate.offsetIndex ?? 0);
    const offset = offsetIndex === null
      ? null
      : ZONE_299_NEIGHBOR_OFFSETS[offsetIndex];
    if (offsetIndex !== null && !offset) {
      const error = new Error(
        `Zone 299 拼图单元格 ${index} 的邻域 offset 越界`,
      );
      error.code = 'ZONE299_RUNTIME_MOSAIC_DRIFT';
      throw error;
    }
    if (
      resolution !== 'empty'
      && (
        candidate.targetChunkX !== candidate.chunkX + offset[0]
        || candidate.targetChunkY !== candidate.chunkY + offset[1]
      )
    ) {
      const error = new Error(
        `Zone 299 拼图单元格 ${index} 的目标坐标与邻域 offset 不一致`,
      );
      error.code = 'ZONE299_RUNTIME_MOSAIC_DRIFT';
      throw error;
    }
    let sourceChunkX = null;
    let sourceChunkY = null;
    if (sourceZoneId !== null) {
      const bounds = ZONE_299_SOURCE_ZONE_BOUNDS[sourceZoneId];
      const originChunkX =
        bounds.minX / ZONE_299_CHUNK_WORLD_UNITS + 1000;
      const originChunkY =
        bounds.minY / ZONE_299_CHUNK_WORLD_UNITS + 1000;
      sourceChunkX = candidate.targetChunkX - originChunkX;
      sourceChunkY = candidate.targetChunkY - originChunkY;
      if (
        !Number.isInteger(sourceChunkX)
        || !Number.isInteger(sourceChunkY)
        || sourceChunkX < 0
        || sourceChunkX >= 10
        || sourceChunkY < 0
        || sourceChunkY >= 10
      ) {
        const error = new Error(
          `Zone 299 拼图单元格 ${index} 的源区局部块越界`,
        );
        error.code = 'ZONE299_RUNTIME_MOSAIC_SOURCE_OUT_OF_BOUNDS';
        throw error;
      }
    }
    return {
      index,
      centerChunk: { x: candidate.chunkX, y: candidate.chunkY },
      resolution,
      sourceZoneId,
      layerIndex,
      targetChunk: sourceZoneId === null
        ? null
        : { x: candidate.targetChunkX, y: candidate.targetChunkY },
      sourceChunk: sourceZoneId === null
        ? null
        : { x: sourceChunkX, y: sourceChunkY },
      selectorOffsetIndex: offsetIndex,
      renderOwner: sourceZoneId === null
        ? 'terrain-fallback'
        : 'source-zone',
      terrainFallback: sourceZoneId === null,
      occupancyClaim: false,
    };
  });
  const counts = {
    direct: 0,
    neighbor: 0,
    empty: 0,
  };
  const selectedByZone = {};
  const neighborByZone = {};
  for (const cell of cells) {
    counts[cell.resolution] += 1;
    if (cell.sourceZoneId === null) continue;
    selectedByZone[cell.sourceZoneId] =
      (selectedByZone[cell.sourceZoneId] ?? 0) + 1;
    if (cell.resolution === 'neighbor') {
      neighborByZone[cell.sourceZoneId] =
        (neighborByZone[cell.sourceZoneId] ?? 0) + 1;
    }
  }
  const expected = ZONE_299_MOSAIC_EXPECTED_COUNTS;
  if (
    cells.length !== expected.cells
    || counts.direct !== expected.direct
    || counts.neighbor !== expected.neighbor
    || counts.empty !== expected.empty
    || JSON.stringify(selectedByZone) !== JSON.stringify(expected.selectedByZone)
    || JSON.stringify(neighborByZone) !== JSON.stringify(expected.neighborByZone)
  ) {
    const error = new Error('Zone 299 运行时拼图统计与 E202 冻结值不一致');
    error.code = 'ZONE299_RUNTIME_MOSAIC_DRIFT';
    throw error;
  }
  const groups = new Map();
  for (const cell of cells) {
    if (cell.sourceZoneId === null) continue;
    const key = `${cell.sourceZoneId}:${cell.selectorOffsetIndex}`;
    if (!groups.has(key)) {
      groups.set(key, {
        sourceZoneId: cell.sourceZoneId,
        selectorOffsetIndex: cell.selectorOffsetIndex,
        coords: [],
      });
    }
    groups.get(key).coords.push(cell.centerChunk);
  }
  const orderedGroups = [...groups.values()].sort((left, right) => (
    Number(left.sourceZoneId) - Number(right.sourceZoneId)
    || left.selectorOffsetIndex - right.selectorOffsetIndex
  ));
  const patches = [];
  for (const group of orderedGroups) {
    const [dx, dy] =
      ZONE_299_NEIGHBOR_OFFSETS[group.selectorOffsetIndex];
    const sourceBounds = ZONE_299_SOURCE_ZONE_BOUNDS[group.sourceZoneId];
    for (const rectangle of greedyZone299ChunkRectangles(group.coords)) {
      const centerChunkRect = frozenRect({
        xMin: rectangle.xMin,
        yMin: rectangle.yMin,
        xMaxExclusive: rectangle.xMin + rectangle.width,
        yMaxExclusive: rectangle.yMin + rectangle.height,
        width: rectangle.width,
        height: rectangle.height,
      });
      const targetChunkRect = frozenRect({
        xMin: rectangle.xMin + dx,
        yMin: rectangle.yMin + dy,
        xMaxExclusive: rectangle.xMin + dx + rectangle.width,
        yMaxExclusive: rectangle.yMin + dy + rectangle.height,
        width: rectangle.width,
        height: rectangle.height,
      });
      const targetWorldRect = zone299ChunkWorldRect(
        targetChunkRect.xMin,
        targetChunkRect.yMin,
        targetChunkRect.width,
        targetChunkRect.height,
      );
      const rects = zone299TargetRects(targetWorldRect, sourceBounds);
      patches.push({
        patchId: `P${String(patches.length + 1).padStart(3, '0')}`,
        sourceZoneId: group.sourceZoneId,
        layerIndex: layerIndexByZone.get(group.sourceZoneId),
        resolution: group.selectorOffsetIndex === 0
          ? 'direct'
          : 'neighbor',
        selectorOffsetIndex: group.selectorOffsetIndex,
        dx,
        dy,
        centerChunkRect,
        targetChunkRect,
        targetWorldRect,
        targetZoneLocalRect: rects.targetZoneLocalRect,
        targetZoneNormalizedRect: rects.targetZoneNormalizedRect,
        targetImagePixelRect: rects.targetImagePixelRect,
        cellCount: rectangle.cellCount,
        occupiedWorldArea:
          rectangle.cellCount * ZONE_299_CHUNK_WORLD_UNITS ** 2,
        occupancyClaim: false,
      });
    }
  }
  const firstForeign = cells.find(
    (cell) => (
      cell.centerChunk.x === 1011
      && cell.centerChunk.y === 1023
      && cell.sourceZoneId === '405'
    ),
  );
  if (
    patches.length !== 71
    || !firstForeign
    || firstForeign.selectorOffsetIndex !== 25
    || firstForeign.sourceChunk?.x !== 0
    || firstForeign.sourceChunk?.y !== 0
    || census.foreignHits !== expected.neighborByZone[405]
  ) {
    const error = new Error('Zone 299 拼图 patch 或首外来格漂移');
    error.code = 'ZONE299_RUNTIME_MOSAIC_DRIFT';
    throw error;
  }
  return deepFreeze({
    schema: ZONE_299_RUNTIME_MOSAIC_SCHEMA,
    status: 'ready',
    mode: 'e202-candidate-first-hit-runtime-mosaic',
    layerSelectionPolicy: ZONE_299_RUNTIME_MOSAIC_POLICY,
    mappingBasis: 'E202-candidate-first-hit-y-down',
    parentZoneId: 299,
    parentBounds: frozenRect(ZONE_299_PARENT_BOUNDS),
    chunkWorldUnits: ZONE_299_CHUNK_WORLD_UNITS,
    grid: Object.freeze({
      xMin: ZONE_299_PARENT_CHUNK_GRID.xMin,
      yMin: ZONE_299_PARENT_CHUNK_GRID.yMin,
      xMaxExclusive: ZONE_299_PARENT_CHUNK_GRID.xMaxExclusive,
      yMaxExclusive: ZONE_299_PARENT_CHUNK_GRID.yMaxExclusive,
      width: ZONE_299_PARENT_CHUNK_GRID.width,
      height: ZONE_299_PARENT_CHUNK_GRID.height,
    }),
    sourceZoneIds: layers.map((layer) => layer.sourceZoneId),
    layers,
    cells,
    patches,
    summary: {
      cellCount: cells.length,
      renderableCells: counts.direct + counts.neighbor,
      terrainFallbackCells: counts.empty,
      resolutionCounts: counts,
      selectedByZone,
      neighborByZone,
      patchCount: patches.length,
      coveredWorldArea:
        (counts.direct + counts.neighbor)
        * ZONE_299_CHUNK_WORLD_UNITS ** 2,
      terrainFallbackWorldArea:
        counts.empty * ZONE_299_CHUNK_WORLD_UNITS ** 2,
      firstForeignCell: {
        centerChunk: { x: 1011, y: 1023 },
        selectorOffsetIndex: 25,
        sourceZoneId: '405',
        sourceChunk: { x: 0, y: 0 },
      },
    },
    occupancyClaim: false,
    slotResidencyClaimed: false,
    drawGateClaimed: false,
    pixelParityClaimed: false,
  });
}

export function getZone299RuntimeMosaic() {
  if (cachedZone299RuntimeMosaic) return cachedZone299RuntimeMosaic;
  try {
    cachedZone299RuntimeMosaic = buildZone299RuntimeMosaicUncached();
    return cachedZone299RuntimeMosaic;
  } catch (error) {
    return zone299RuntimeMosaicFailure(error);
  }
}

function canonicalWorldBaseMaps() {
  if (!cachedCanonicalWorldBaseMaps) {
    cachedCanonicalWorldBaseMaps = buildCanonicalClientWorldBaseMaps(
      GAYAX_ZONES,
      GAYAX_CLIENT_MAP.maps ?? [],
    );
  }
  return cachedCanonicalWorldBaseMaps;
}

function publicMap(map) {
  const worldPlacement = (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).find(
    (entry) => entry.layers.some((layer) => layer.sourceZoneId === map.id),
  );
  const layer = worldPlacement?.layers.find(
    (candidate) => candidate.sourceZoneId === map.id,
  );
  return {
    ...map,
    worldZoneId: worldPlacement?.worldZoneId ?? map.id,
    worldPlacement: layer ?? null,
    basePng: {
      ...map.basePng,
      assetUrl: `/api/client-map/assets/base${map.id}.png`,
    },
    baseDds: {
      ...map.baseDds,
      assetUrl: `/api/client-map/assets/base${map.id}.dds`,
    },
  };
}

function publicBaseMapLayer(layer) {
  const pngAssetUrl = `/api/client-map/assets/base${layer.sourceZoneId}.png`;
  const ddsAssetUrl = `/api/client-map/assets/base${layer.sourceZoneId}.dds`;
  return {
    ...layer,
    assetUrl: pngAssetUrl,
    pngAssetUrl,
    ddsAssetUrl,
  };
}

function clonePublicBaseMapLayer(layer) {
  return {
    ...layer,
    bounds: layer?.bounds ? { ...layer.bounds } : layer?.bounds,
    localRect: layer?.localRect ? { ...layer.localRect } : layer?.localRect,
    worldRect: layer?.worldRect ? { ...layer.worldRect } : layer?.worldRect,
    file: layer?.file ? { ...layer.file } : layer?.file,
    tob: layer?.tob ? { ...layer.tob } : layer?.tob,
  };
}

function publicWorldBaseMap(entry) {
  return {
    ...entry,
    layers: entry.layers.map(publicBaseMapLayer),
  };
}

function knownLayoutRecordCount(typeCounts) {
  const knownTypes = new Set(GAYAX_CLIENT_MAP.format?.tobKnownObjectTypes || []);
  return Object.entries(typeCounts || {}).reduce(
    (sum, [type, count]) => sum + (knownTypes.has(Number(type)) ? count : 0),
    0,
  );
}

export function getClientMapOverview() {
  const canonicalWorlds = canonicalWorldBaseMaps();
  const publicCanonicalWorlds = canonicalWorlds.map(publicWorldBaseMap);
  return {
    schema: GAYAX_CLIENT_MAP.schema,
    format: GAYAX_CLIENT_MAP.format,
    evidence: GAYAX_CLIENT_MAP.evidence,
    summary: GAYAX_CLIENT_MAP.summary,
    packages: {
      info: GAYAX_CLIENT_MAP.packages.info,
      mapPng: GAYAX_CLIENT_MAP.packages.mapPng,
      mapDds: GAYAX_CLIENT_MAP.packages.mapDds,
    },
    tobZones: GAYAX_CLIENT_MAP.tobZones.map((zone) => ({ ...zone })),
    maps: GAYAX_CLIENT_MAP.maps.map(publicMap),
    worldBaseMaps: (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).map(publicWorldBaseMap),
    canonicalWorldBaseMaps: publicCanonicalWorlds,
    canonicalSummary: {
      worldCount: publicCanonicalWorlds.length,
      worldLayerCount: publicCanonicalWorlds.reduce(
        (sum, world) => sum + world.layers.length,
        0,
      ),
      uniqueSourceMapCount: new Set(
        publicCanonicalWorlds.flatMap((world) => (
          world.layers.map((layer) => layer.sourceZoneId)
        )),
      ).size,
      runtimeStandaloneWorldLayerCount: publicCanonicalWorlds
        .filter((world) => world.kind === 'standalone-base-map')
        .reduce((sum, world) => sum + world.layers.length, 0),
      canonical499LayerCount:
        publicCanonicalWorlds
          .find((world) => world.worldZoneId === '499')
          ?.layers.length ?? 0,
      duplicateWithinWorldCount: publicCanonicalWorlds.reduce(
        (sum, world) => (
          sum + (world.renderDedup?.duplicateLayerCount ?? 0)
        ),
        0,
      ),
    },
    authority: getZoneAuthorityModel(),
  };
}

function canonicalCompositionForZone(zoneId, rawWorldZoneId) {
  const canonicalWorlds = canonicalWorldBaseMaps();
  if (zoneId === '499') {
    const world = canonicalWorlds.find((entry) => entry.worldZoneId === '499');
    if (!world) return null;
    return {
      canonicalBaseMapLayers: world.layers.map(publicBaseMapLayer),
      canonicalBaseMapCoverage: { ...world.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: ['499', '410'],
        rawRendererLayerCount:
          (GAYAX_CLIENT_MAP.worldBaseMaps ?? [])
            .find((entry) => entry.worldZoneId === '499')
            ?.layers.length ?? 0,
        canonicalLayerCount: world.layers.length,
        rendererActivated: false,
        activationState: 'deferred-renderer-cutover',
        activationOwner: 'E123',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: ['410'],
        standalone410WorldPreserved: true,
      },
    };
  }
  if (zoneId === '410') {
    const world = canonicalWorlds.find((entry) => entry.worldZoneId === '410');
    if (!world) return null;
    return {
      canonicalBaseMapLayers: world.layers.map(publicBaseMapLayer),
      canonicalBaseMapCoverage: { ...world.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: ['410', '499'],
        rawRendererLayerCount: 1,
        canonicalLayerCount: world.layers.length,
        rendererActivated: true,
        activationState: 'playable-standalone',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: ['410'],
        standalone410WorldPreserved: true,
      },
    };
  }
  const parentWorld = rawWorldZoneId
    ? canonicalWorlds.find((entry) => entry.worldZoneId === rawWorldZoneId)
    : null;
  if (parentWorld) {
    const layer = parentWorld.layers.find(
      (candidate) => candidate.sourceZoneId === zoneId,
    );
    return {
      canonicalBaseMapLayers: layer ? [publicBaseMapLayer(layer)] : [],
      canonicalBaseMapCoverage: { ...parentWorld.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: [parentWorld.worldZoneId],
        rawRendererLayerCount: layer ? 1 : 0,
        canonicalLayerCount: layer ? 1 : 0,
        rendererActivated: true,
        activationState: 'legacy-compatible',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: [],
        standalone410WorldPreserved: true,
      },
    };
  }
  return null;
}

function compactZoneIdentity(authority) {
  if (!authority) return null;
  return {
    zoneId: authority.zoneId,
    parentZoneId: authority.parentZoneId,
    regionZoneId: authority.regionZoneId,
    runtimeZoneId: authority.runtimeZoneId,
    parentDisplayName: authority.parentDisplayName,
    regionDisplayName: authority.regionDisplayName,
    displayName: authority.displayName,
  };
}

function buildBaseMapRuntimeAuthority(zoneId, runtime, historicalAuthority) {
  const compositionPolicy = runtime.composition === 'canonical'
    ? 'web-combined-parent-composition-policy'
    : runtime.composition === 'standalone'
      ? 'standalone-runtime-composition-policy'
      : runtime.composition === 'legacy'
        ? 'legacy-runtime-composition-policy'
        : 'no-base-map-policy';
  const is499 = zoneId === '499';
  return {
    schema: BASE_MAP_RUNTIME_AUTHORITY_SCHEMA,
    workItem: 'RF-W073',
    authoritativeForRuntime: true,
    runtimeTruthField: 'baseMapRuntime',
    legacyHistoricalField: 'baseMapRenderAuthority',
    zoneId: runtime.identity?.runtimeZoneId ?? zoneId,
    parentZoneId: runtime.identity?.parentZoneId ?? null,
    regionZoneId: runtime.identity?.regionZoneId ?? null,
    sourceField: runtime.sourceField,
    composition: runtime.composition,
    activationState: runtime.activationState,
    rendererActivated: runtime.rendererActivated,
    layerCount: runtime.layers.length,
    layerSourceZoneIds: runtime.layers.map((layer) => layer.sourceZoneId),
    layerSelectionPolicy: runtime.layerSelectionPolicy,
    coverage: runtime.coverage ? { ...runtime.coverage } : null,
    compositionPolicy,
    originalParentGroupProof: runtime.composition === 'canonical' ? false : null,
    historicalProvenance: historicalAuthority
      ? {
          field: 'baseMapRenderAuthority',
          rawRendererLayerCount:
            historicalAuthority.rawRendererLayerCount ?? null,
          canonicalLayerCount:
            historicalAuthority.canonicalLayerCount ?? null,
          rendererActivated:
            historicalAuthority.rendererActivated ?? null,
          activationState:
            historicalAuthority.activationState ?? null,
          historicalOnly: true,
        }
      : null,
    metadataMigration: is499
      ? {
          workItem: 'RF-W073',
          residualId: 'E140-R03',
          legacyResidualId: 'RF-W016-U03',
          status: 'runtime-authority-aligned',
          historicalFieldsPreserved: true,
          originalParentGroupProofStillOpen: true,
        }
      : null,
    openResidualIds: is499
      ? [
          'E140-R01',
          'E140-R02',
          'E140-R05',
          'E183-R03',
          'E183-R10',
        ]
      : [],
  };
}

function buildBaseMapRuntime({
  zoneId,
  rawLayers,
  rawCoverage,
  rawMappingBasis,
  canonical,
  authority,
}) {
  const canonicalRuntime = zoneId === '499'
    && Array.isArray(canonical?.canonicalBaseMapLayers);
  const selectedLayers = canonicalRuntime
    ? canonical.canonicalBaseMapLayers
    : rawLayers;
  const selectedCoverage = canonicalRuntime
    ? canonical.canonicalBaseMapCoverage
    : rawCoverage;
  const layers = selectedLayers.map(clonePublicBaseMapLayer);
  const composition = canonicalRuntime
    ? 'canonical'
    : zoneId === '410' && layers.length > 0
      ? 'standalone'
      : layers.length > 0
        ? 'legacy'
        : 'none';
  const activationState = composition === 'canonical'
    ? 'canonical-runtime-active'
    : composition === 'standalone'
      ? 'playable-standalone'
      : composition === 'legacy'
        ? 'legacy-compatible'
        : 'no-base-map';
  return {
    schema: 1,
    sourceField: canonicalRuntime
      ? 'canonicalBaseMapLayers'
      : 'baseMapLayers',
    composition,
    activationState,
    rendererActivated: layers.length > 0,
    layerSelectionPolicy: zoneId === '299'
      ? 'exact-atomic-zone-owner'
      : 'weighted-neighbor-blend',
    mappingBasis:
      layers.find((layer) => layer?.mappingBasis)?.mappingBasis
      ?? rawMappingBasis
      ?? null,
    layers,
    mosaic: zoneId === '299' ? getZone299RuntimeMosaic() : null,
    coverage: selectedCoverage ? { ...selectedCoverage } : null,
    identity: compactZoneIdentity(authority),
  };
}

function originalBaseMapTextureEvidence() {
  return {
    configPath: 'gayax.ini',
    configSha256:
      '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    config: {
      fileName: 'gayax.ini',
      bytes: 4371,
      sha256:
        '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
      defaults: {
        textureQuality: 0,
        mipMapping: true,
        textureCompression: true,
        useResource: true,
        terrainLayer: 5,
      },
    },
    clientBinary: {
      path: 'gayax.bin',
      bytes: 4337664,
      sha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
    gate: {
      symbol: 'DAT_00806a19',
      expression: 'TextureCompression && DAT_00818938',
      configTextureCompression: {
        address: '0x568409',
        fieldOffset: '0x60',
      },
      dxt1Capability: {
        fourCC: 'DXT1',
        fourCCOpcode: '0x31545844',
        detectionAddress: '0x4185ba',
        storeAddress: '0x4185d2',
        field: 'DAT_00818938',
      },
      gateWriteAddresses: ['0x568422', '0x56842a'],
      selectorFunction: 'FUN_0057fd30',
      selectorReadAddresses: [
        '0x57fdc5',
        '0x58023f',
        '0x5809d5',
        '0x580bb7',
      ],
      ddsLoader: 'FUN_0057ead0',
      pngLoader: 'FUN_0057e7f0',
      trueBranch: 'dds',
      falseBranch: 'png',
      ddsFailureFallback: 'none',
    },
    useResource: {
      configField: 'UseResource',
      configOffset: '0x2c',
      readAddress: '0x5056af',
      writeAddress: '0x5056dd',
      symbol: 'DAT_007fd80c',
      controlsCodecSelection: false,
      falseSource: 'Data/zone/map',
      trueSource: '/textures/zone/map',
      independentOfTextureCompression: true,
    },
  };
}

function buildBaseMapTextureAuthority(zoneId, runtime) {
  const compositionPolicy = zoneId === '499'
    ? 'web-combined-parent-composition-policy'
    : runtime.composition === 'standalone'
      ? 'standalone-runtime-composition-policy'
      : runtime.composition === 'legacy'
        ? 'legacy-runtime-composition-policy'
        : 'no-base-map-policy';
  const combined499 = zoneId === '499';
  return {
    schema: BASE_MAP_TEXTURE_AUTHORITY_SCHEMA,
    workItem: 'RF-W033',
    policy: 'original-device-gated-codec',
    original: originalBaseMapTextureEvidence(),
    webRuntime: {
      textureCompressionEnabled: true,
      codecOrder: ['dds', 'png'],
      ddsGate: [
        'textureCompressionEnabled',
        's3tcSupported',
        'compressedTextureArraySupported',
      ],
      capabilityFallbackToPng: true,
      ddsFailureFallback: 'none',
      useResource: true,
      useResourceControlsCodec: false,
      assetTransfer: 'local-http-archive',
      mipMapping: {
        configEnabled: true,
        ddsUsesFileMipChain: true,
        pngUsesGenerateMipmap: true,
      },
    },
    composition: {
      worldZoneId: runtime.identity?.runtimeZoneId ?? zoneId,
      runtimeComposition: runtime.composition,
      runtimeActivationState: runtime.activationState,
      policy: compositionPolicy,
      originalParentGroupProof: false,
      note: combined499
        ? '499 canonical 11 层是当前 Web combined-parent 组合政策；不是原版父组关系证明。'
        : '该 Zone 按当前运行态组合政策加载；不据此宣称原版父组关系证明。',
    },
    zones: runtime.layers.map((layer) => {
      const map = GAYAX_CLIENT_MAP.maps.find(
        (candidate) => candidate.id === layer.sourceZoneId,
      );
      const png = map?.basePng;
      const dds = map?.baseDds;
      return {
        sourceZoneId: layer.sourceZoneId,
        assetUrl: layer.assetUrl,
        pngAssetUrl: layer.pngAssetUrl,
        ddsAssetUrl: layer.ddsAssetUrl,
        png: png?.file
          ? {
              bytes: png.file.bytes,
              sha256: png.file.sha256,
              width: png.header?.width ?? null,
              height: png.header?.height ?? null,
            }
          : null,
        dds: dds?.file
          ? {
              bytes: dds.file.bytes,
              sha256: dds.file.sha256,
              width: dds.header?.width ?? null,
              height: dds.header?.height ?? null,
              mipMapCount: dds.header?.mipMapCount ?? null,
              fourCC: dds.header?.fourCC ?? null,
            }
          : null,
      };
    }),
    historicalFields: {
      preserveBaseMapRenderAuthority: true,
      preservedBaseMapRenderAuthorityField: 'baseMapRenderAuthority',
      runtimeTruthField: 'baseMapRuntime',
      authoritativeRuntimeField: 'baseMapRuntimeAuthority',
      migrationWorkItem: 'RF-W073',
      preservedLegacyFields: [
        'baseMapRenderAuthority',
        'canonicalBaseMapLayers',
        'baseMapLayers',
      ],
      w016References: ['RF-W016-U03', 'RF-W016-U06'],
      note:
        'baseMapRenderAuthority 与 W016 字段保留为历史记录，不作为当前运行态选择真值；'
        + '当前运行态由 baseMapRuntime 与 baseMapRuntimeAuthority 驱动。',
    },
  };
}

export function clientMapSummary(zoneId) {
  const id = String(zoneId);
  const authority = buildZoneIdentity(id);
  const worldBaseMap = (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).find(
    (entry) => entry.worldZoneId === id,
  );
  const map = GAYAX_CLIENT_MAP.maps.find((candidate) => candidate.id === id);
  if (map) {
    const layer = worldBaseMap?.layers.find(
      (candidate) => candidate.sourceZoneId === id,
    );
    const layers = layer ? [publicBaseMapLayer(layer)] : [];
    const coverage = worldBaseMap?.coverage ?? null;
    const canonical = canonicalCompositionForZone(
      id,
      worldBaseMap?.worldZoneId ?? id,
    );
    const baseMapRuntime = buildBaseMapRuntime({
      zoneId: id,
      rawLayers: layers,
      rawCoverage: coverage,
      rawMappingBasis:
        worldBaseMap?.mappingBasis
        ?? map.presentation?.pixelMappingStatus
        ?? null,
      canonical,
      authority,
    });
    const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
      id,
      baseMapRuntime,
      canonical?.baseMapRenderAuthority ?? null,
    );
    return {
      status: 'raw-base-map',
      worldZoneId: worldBaseMap?.worldZoneId ?? id,
      baseMapLayers: layers,
      baseMapCoverage: coverage,
      baseMapPresentation: worldBaseMap
        ? {
            kind: worldBaseMap.kind,
            policy: worldBaseMap.policy,
            mappingBasis: worldBaseMap.mappingBasis,
            evidence: worldBaseMap.evidence,
          }
        : null,
      basePng: {
        entryName: map.basePng.entryName,
        file: map.basePng.file,
        header: map.basePng.header,
        assetUrl: `/api/client-map/assets/base${map.id}.png`,
      },
      baseDds: {
        entryName: map.baseDds.entryName,
        file: map.baseDds.file,
        header: map.baseDds.header,
        assetUrl: `/api/client-map/assets/base${map.id}.dds`,
      },
      tob: map.tob
        ? {
            entryName: map.tob.entryName,
            file: map.tob.file,
            recordCount: map.tob.recordCount,
            typeCounts: map.tob.typeCounts,
            knownLayoutRecordCount: knownLayoutRecordCount(map.tob.typeCounts),
            unresolvedLayoutRecordCount:
              map.tob.recordCount - knownLayoutRecordCount(map.tob.typeCounts),
            overlayApplied: false,
          }
        : null,
      ddsLayers: map.ddsLayers,
      presentation: map.presentation,
      ...(canonical ?? {}),
      baseMapRuntime,
      baseMapRuntimeAuthority,
      baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
      authority,
    };
  }

  if (worldBaseMap) {
    const layers = worldBaseMap.layers.map(publicBaseMapLayer);
    const canonical = canonicalCompositionForZone(
      id,
      worldBaseMap.worldZoneId,
    );
    const baseMapRuntime = buildBaseMapRuntime({
      zoneId: id,
      rawLayers: layers,
      rawCoverage: worldBaseMap.coverage,
      rawMappingBasis: worldBaseMap.mappingBasis ?? null,
      canonical,
      authority,
    });
    const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
      id,
      baseMapRuntime,
      canonical?.baseMapRenderAuthority ?? null,
    );
    return {
      status: 'base-map-mosaic',
      worldZoneId: worldBaseMap.worldZoneId,
      baseMapLayers: layers,
      baseMapCoverage: worldBaseMap.coverage,
      baseMapPresentation: {
        kind: worldBaseMap.kind,
        policy: worldBaseMap.policy,
        mappingBasis: worldBaseMap.mappingBasis,
        evidence: worldBaseMap.evidence,
      },
      basePng: null,
      baseDds: null,
      tob: null,
      ddsLayers: null,
      presentation: {
        mode: 'original-base-map-mosaic',
        baseMapDisplayed: true,
        decalComposited: false,
        lightingComposited: false,
        tobOverlayApplied: false,
        pixelMappingStatus: worldBaseMap.mappingBasis,
        pixelMapping: {
          policy: worldBaseMap.policy,
          basis: worldBaseMap.mappingBasis,
          evidence: worldBaseMap.evidence,
        },
        note:
          '按旧子区全局 bounds 的 Y-down 坐标拼入现代大区；仅在原版底图覆盖区域绘制，'
          + '未覆盖区域保留地形回退，不伪造底图。',
      },
      ...(canonical ?? {}),
      baseMapRuntime,
      baseMapRuntimeAuthority,
      baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
      authority,
    };
  }

  const tobZone = GAYAX_CLIENT_MAP.tobZones.find((zone) => zone.zoneId === id);
  if (!tobZone) return null;
  const baseMapRuntime = buildBaseMapRuntime({
    zoneId: id,
    rawLayers: [],
    rawCoverage: null,
    rawMappingBasis: null,
    canonical: null,
    authority,
  });
  const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
    id,
    baseMapRuntime,
    null,
  );
  return {
    status: 'tob-only',
    worldZoneId: null,
    baseMapLayers: [],
    baseMapCoverage: null,
    baseMapPresentation: null,
    basePng: null,
    baseDds: null,
    tob: {
      entryName: tobZone.entryName,
      file: {
        path: tobZone.output,
        bytes: tobZone.bytes,
        sha256: tobZone.sha256,
      },
      recordCount: tobZone.recordCount,
      typeCounts: tobZone.typeCounts,
      knownLayoutRecordCount: knownLayoutRecordCount(tobZone.typeCounts),
      unresolvedLayoutRecordCount:
        tobZone.recordCount - knownLayoutRecordCount(tobZone.typeCounts),
      overlayApplied: false,
    },
    ddsLayers: null,
    presentation: {
      mode: 'tob-only',
      baseMapDisplayed: false,
      tobOverlayApplied: false,
      pixelMappingStatus: 'not-applicable',
    },
    canonicalBaseMapLayers: [],
    canonicalBaseMapCoverage: null,
    baseMapRenderAuthority: {
      canonicalWorldZoneIds: [],
      rawRendererLayerCount: 0,
      canonicalLayerCount: 0,
      rendererActivated: false,
      activationState: 'no-base-map',
      withinWorldDedupeBy: 'sourceZoneId',
      sharedSourceZoneIds: [],
      standalone410WorldPreserved: true,
    },
    baseMapRuntime,
    baseMapRuntimeAuthority,
    baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
    authority,
  };
}

export function getBaseMapTextureAuthority(zoneId) {
  return clientMapSummary(zoneId)?.baseMapTextureAuthority ?? null;
}

export function getClientMapAsset(assetName) {
  const match = /^base(\d{3})\.(png|dds)$/.exec(String(assetName ?? ''));
  if (!match) return null;
  const map = GAYAX_CLIENT_MAP.maps.find((candidate) => candidate.id === match[1]);
  if (!map) return null;
  const asset = match[2] === 'png' ? map.basePng : map.baseDds;
  const filePath = path.resolve(projectRoot, asset.file.path);
  if (!filePath.startsWith(`${assetRoot}${path.sep}`)) return null;
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  return {
    filePath,
    bytes: fs.statSync(filePath).size,
    contentType: match[2] === 'png' ? 'image/png' : 'image/vnd-ms.dds',
  };
}
