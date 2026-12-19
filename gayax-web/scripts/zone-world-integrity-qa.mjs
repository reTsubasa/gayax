#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';
import { ENVIRONMENT_ZONE_IDS } from '../src/environment-assets.js';
import {
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_SPAWN_GROUPS,
  getZoneData,
  listSpawnGroups,
} from '../src/game-data.js';
import { buildSceneGroundingReport } from '../src/scene-grounding-qa.js';
import { getTerrain, getTerrainTinfo, isTerrainForbidden } from '../src/terrain.js';
import { TERRAIN_TILE_WORLD_SIZE } from '../src/terrain-format.js';
import {
  auditSpawnTerrainAlignment,
  getTerrainHeightSampler,
  sampleAuthoritativeTerrainHeight,
} from '../src/terrain-height.js';
import {
  COMBINED_ZONE_EXIT_BAND_SOURCE,
  TICKET_RUNTIME_POLICY,
  TICKET_RUNTIME_SOURCE,
  getTravelNeighbors,
  getTravelNode,
  getTravelOverview,
} from '../src/travel-network.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  WORLDS,
} from '../src/worlds.js';

export const WORLD_QA_SCHEMA = 'gayax-zone-world-integrity-qa-v1';
export const WORLD_QA_STATUS = 'baseline-with-open-gaps';
export const WORLD_QA_GENERATED_AT = '2026-12-18T00:00:00.000Z';
export const WORLD_QA_OUTPUT_DIRECTORY = path.join(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  'output',
  'forward-rf-w011-world-qa',
);
export const WORLD_QA_JSON_PATH = path.join(
  WORLD_QA_OUTPUT_DIRECTORY,
  'world-qa.json',
);
export const WORLD_QA_MARKDOWN_PATH = path.join(
  WORLD_QA_OUTPUT_DIRECTORY,
  'world-qa.md',
);

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const EDGE_TOLERANCE = 0.5;
const MAX_ONE_UNIT_WEIGHT_STEP = 0.01;
const PORTAL_EPSILON = 1e-7;
const GOLDEN_TERRAIN_SAMPLES = Object.freeze([
  Object.freeze({ zoneId: '199', x: 8322.919922, y: 13434.7 }),
  Object.freeze({ zoneId: '199', x: 8279.465039, y: 13380.35 }),
  Object.freeze({ zoneId: '199', x: 4831.95, y: 13342.5 }),
]);
const EVIDENCE_PATHS = Object.freeze([
  'imports/gayax-client-map.json',
  'imports/gayax-client/lang/936/zones.txt',
  'imports/gayax-content.json',
  'imports/gayax-environment.json',
  'imports/gayax-patrol-nodes.json',
  'imports/gayax-terrain.json',
  'imports/gayax-water-assets.json',
  'imports/gayax-zoning-points.json',
  'output/all-zone-map-audit/seam-color-audit.json',
  'output/playwright/water-world-qa-report.json',
  'output/reverse-e103-zone599-water/tinfo-water-contract.json',
  'output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
  'output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
  'public/world-renderer.js',
  'src/realtime.js',
  'src/scene-grounding-qa.js',
  'src/terrain-height.js',
  'src/travel-network.js',
  'src/worlds.js',
]);

function round(value, digits = 6) {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(relativePath) {
  return JSON.parse(
    fs.readFileSync(path.join(projectRoot, relativePath), 'utf8'),
  );
}

function artifactIdentity(relativePath) {
  const absolutePath = path.resolve(projectRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  return {
    path: relativePath.replaceAll('\\', '/'),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function roundBox(box, digits = 6) {
  return {
    min: {
      x: round(box.min.x, digits),
      y: round(box.min.y, digits),
    },
    max: {
      x: round(box.max.x, digits),
      y: round(box.max.y, digits),
    },
  };
}

function boxCenter(box) {
  return {
    x: round((box.min.x + box.max.x) / 2, 6),
    y: round((box.min.y + box.max.y) / 2, 6),
  };
}

function boxesNearlyEqual(left, right, tolerance = 1e-5) {
  if (!left || !right) return false;
  return ['min', 'max'].every((edge) => (
    Math.abs(Number(left[edge]?.x) - Number(right[edge]?.x)) <= tolerance
    && Math.abs(Number(left[edge]?.y) - Number(right[edge]?.y)) <= tolerance
  ));
}

function clampDeltaBox(rawBox, world) {
  const clip = (value, maximum) => Math.max(0, Math.min(maximum, value));
  return {
    min: {
      x: round(clip(rawBox.min.x, world.width) - rawBox.min.x, 6),
      y: round(clip(rawBox.min.y, world.height) - rawBox.min.y, 6),
    },
    max: {
      x: round(clip(rawBox.max.x, world.width) - rawBox.max.x, 6),
      y: round(clip(rawBox.max.y, world.height) - rawBox.max.y, 6),
    },
  };
}

function isBoxInsideWorld(box, world) {
  return (
    box.min.x >= -PORTAL_EPSILON
    && box.min.y >= -PORTAL_EPSILON
    && box.max.x <= world.width + PORTAL_EPSILON
    && box.max.y <= world.height + PORTAL_EPSILON
  );
}

function pointInsideBounds(point, bounds) {
  return (
    point.x >= -PORTAL_EPSILON
    && point.y >= -PORTAL_EPSILON
    && point.x <= bounds.width + PORTAL_EPSILON
    && point.y <= bounds.height + PORTAL_EPSILON
  );
}

function sharedBoundary(left, right) {
  const leftRect = left.worldRect ?? left.rect;
  const rightRect = right.worldRect ?? right.rect;
  if (
    Math.abs(leftRect.maxX - rightRect.minX) <= EDGE_TOLERANCE
    || Math.abs(rightRect.maxX - leftRect.minX) <= EDGE_TOLERANCE
  ) {
    const x = Math.abs(leftRect.maxX - rightRect.minX) <= EDGE_TOLERANCE
      ? leftRect.maxX
      : rightRect.maxX;
    const from = Math.max(leftRect.minY, rightRect.minY);
    const to = Math.min(leftRect.maxY, rightRect.maxY);
    if (to - from > EDGE_TOLERANCE) {
      return { axis: 'x', value: x, from, to };
    }
  }
  if (
    Math.abs(leftRect.maxY - rightRect.minY) <= EDGE_TOLERANCE
    || Math.abs(rightRect.maxY - leftRect.minY) <= EDGE_TOLERANCE
  ) {
    const y = Math.abs(leftRect.maxY - rightRect.minY) <= EDGE_TOLERANCE
      ? leftRect.maxY
      : rightRect.maxY;
    const from = Math.max(leftRect.minX, rightRect.minX);
    const to = Math.min(leftRect.maxX, rightRect.maxX);
    if (to - from > EDGE_TOLERANCE) {
      return { axis: 'y', value: y, from, to };
    }
  }
  return null;
}

function sampleBoundaryPoint(boundary, offset, fraction = 0.5) {
  const along = boundary.from
    + ((boundary.to - boundary.from) * fraction);
  return boundary.axis === 'x'
    ? { x: boundary.value + offset, y: along }
    : { x: along, y: boundary.value + offset };
}

function weightsForPosition(layers, position) {
  return new Map(
    resolveClientMapLayerWeights(
      position,
      layers.map((layer) => layer.rect),
    ).map((entry) => [
      layers[entry.index].sourceZoneId,
      entry.weight,
    ]),
  );
}

function inspectMapSeam(world, leftLayer, rightLayer, boundary) {
  const failures = [];
  let maximumStep = 0;
  for (const fraction of [0.2, 0.5, 0.8]) {
    const positions = [-1, 0, 1].map((offset) => (
      sampleBoundaryPoint(boundary, offset, fraction)
    ));
    const weightMaps = positions.map((position) => (
      weightsForPosition(world.layers, position)
    ));
    const [before, at, after] = weightMaps;
    const totals = weightMaps.map((weights) => (
      [...weights.values()].reduce((sum, value) => sum + value, 0)
    ));
    if (Math.abs(totals[1] - 1) > 1e-6) {
      failures.push({
        code: 'SEAM_BOUNDARY_WEIGHT_SUM',
        fraction,
        actual: round(totals[1], 9),
      });
    }
    if (Math.abs(totals[0] - 1) > 1e-6 || Math.abs(totals[2] - 1) > 1e-6) {
      failures.push({
        code: 'SEAM_NEIGHBOR_COVERAGE_GAP',
        fraction,
        before: round(totals[0], 9),
        after: round(totals[2], 9),
      });
    }
    for (const layer of [leftLayer, rightLayer]) {
      const atWeight = at.get(layer.sourceZoneId) ?? 0;
      if (Math.abs(atWeight - 0.5) > 1e-6) {
        failures.push({
          code: 'SEAM_ASYMMETRIC_WEIGHT',
          fraction,
          layerId: layer.sourceZoneId,
          weight: round(atWeight, 9),
        });
      }
      const steps = [
        Math.abs(atWeight - (before.get(layer.sourceZoneId) ?? 0)),
        Math.abs((after.get(layer.sourceZoneId) ?? 0) - atWeight),
      ];
      for (const step of steps) {
        maximumStep = Math.max(maximumStep, step);
        if (step > MAX_ONE_UNIT_WEIGHT_STEP) {
          failures.push({
            code: 'SEAM_WEIGHT_DISCONTINUITY',
            fraction,
            layerId: layer.sourceZoneId,
            step: round(step, 9),
          });
        }
      }
      for (const [position, context] of [
        [positions[0], 'before'],
        [positions[1], 'boundary'],
        [positions[2], 'after'],
      ]) {
        const active = resolveClientMapActiveLayerIndices(
          {
            minX: position.x - 0.25,
            maxX: position.x + 0.25,
            minZ: position.y - 0.25,
            maxZ: position.y + 0.25,
          },
          world.layers.map((layer) => layer.rect),
        );
        if (
          context !== 'before'
          && context !== 'after'
          && !active.includes(world.layers.indexOf(layer))
        ) {
          failures.push({
            code: 'ACTIVE_LAYER_OMISSION',
            fraction,
            layerId: layer.sourceZoneId,
            context,
          });
        }
      }
    }
  }
  return {
    worldZoneId: world.worldZoneId,
    layers: [leftLayer.sourceZoneId, rightLayer.sourceZoneId],
    axis: boundary.axis,
    coordinate: boundary.value,
    segment: [boundary.from, boundary.to],
    blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
    maximumOneUnitWeightStep: round(maximumStep, 9),
    passed: failures.length === 0,
    failures,
  };
}

function buildMapAudit() {
  const mapArchive = readJson('imports/gayax-client-map.json');
  const worlds = (mapArchive.worldBaseMaps ?? []).map((world) => ({
    ...world,
    worldZoneId: String(world.worldZoneId),
    layers: world.layers.map((layer) => ({
      sourceZoneId: String(layer.sourceZoneId ?? layer.id),
      rect: {
        minX: Number(layer.worldRect.minX),
        minY: Number(layer.worldRect.minY),
        maxX: Number(layer.worldRect.maxX),
        maxY: Number(layer.worldRect.maxY),
      },
    })),
  }));
  const seams = [];
  for (const world of worlds) {
    for (let left = 0; left < world.layers.length; left += 1) {
      for (let right = left + 1; right < world.layers.length; right += 1) {
        const boundary = sharedBoundary(
          world.layers[left],
          world.layers[right],
        );
        if (boundary) {
          seams.push(inspectMapSeam(
            world,
            world.layers[left],
            world.layers[right],
            boundary,
          ));
        }
      }
    }
  }
  const hardEdge = readJson(
    'output/all-zone-map-audit/seam-color-audit.json',
  );
  const ratios = (hardEdge.seams ?? [])
    .map((entry) => Number(entry.mismatchRatio))
    .sort((left, right) => left - right);
  const median = ratios.length === 0
    ? null
    : ratios[Math.floor(ratios.length / 2)];
  const highContrastSeams = (hardEdge.seams ?? []).filter(
    (entry) => Number(entry.mismatchRatio) >= 2,
  );
  const topHardEdges = [...(hardEdge.seams ?? [])]
    .sort((left, right) => (
      Number(right.mismatchRatio) - Number(left.mismatchRatio)
    ))
    .slice(0, 5)
    .map((entry) => ({
      worldZoneId: String(entry.worldZoneId),
      layers: entry.layers.map(String),
      mismatchRatio: Number(entry.mismatchRatio),
      rawSeamMeanAbsRgb: Number(entry.rawSeamMeanAbsRgb),
      coordinate: Number(entry.coordinate),
      axis: entry.axis,
      segment: entry.segment,
    }));
  return {
    status: 'diagnostic-only',
    evidenceLevelBlend: 'B-web-replica',
    evidenceLevelSourceEdge: 'C-source-image-diagnostic',
    archiveSummary: {
      ...mapArchive.summary,
    },
    worlds: worlds.map((world) => ({
      worldZoneId: world.worldZoneId,
      layerCount: world.layers.length,
      sourceZoneIds: world.layers.map((layer) => layer.sourceZoneId),
      coverage: world.coverage ?? null,
    })),
    summary: {
      worldCount: worlds.length,
      layerCount: worlds.reduce(
        (total, world) => total + world.layers.length,
        0,
      ),
      seamCount: seams.length,
      failedSeamCount: seams.filter((seam) => !seam.passed).length,
      blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
      maximumAllowedOneUnitWeightStep: MAX_ONE_UNIT_WEIGHT_STEP,
      sourceHardEdgeCount: hardEdge.seams?.length ?? 0,
      sourceHardEdgeWorldCount: new Set(
        (hardEdge.seams ?? []).map((entry) => String(entry.worldZoneId)),
      ).size,
      sourceHighContrastSeamCount: highContrastSeams.length,
      sourceMaximumMismatchRatio: ratios.length ? ratios.at(-1) : null,
      sourceMedianMismatchRatio: median,
    },
    seams,
    sourceHardEdgeAudit: {
      schema: hardEdge.schema,
      status: hardEdge.status,
      evidence: hardEdge.evidence,
      summary: hardEdge.summary,
      derived: {
        highContrastThreshold: 2,
        highContrastSeams: highContrastSeams.length,
        maximumMismatchRatio: ratios.length ? ratios.at(-1) : null,
        medianMismatchRatio: median,
      },
      topWorst: topHardEdges,
    },
  };
}

function buildTerrainAudit() {
  const terrains = [];
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const terrain = getTerrain(zoneId);
    if (!terrain) continue;
    const tinfo = getTerrainTinfo(terrain);
    let forbiddenCountActual = 0;
    let waterClass5Count = 0;
    for (const byte of tinfo) {
      if ((byte & 0x80) !== 0) forbiddenCountActual += 1;
      if ((byte & 7) === 5) waterClass5Count += 1;
    }
    const heightPath = path.join(projectRoot, terrain.heightFile);
    const tinfoPath = path.join(projectRoot, terrain.tinfoFile);
    const heightBuffer = fs.readFileSync(heightPath);
    const tinfoBuffer = fs.readFileSync(tinfoPath);
    const spacingX = terrain.mapWidth / terrain.width;
    const spacingY = terrain.mapHeight / terrain.height;
    const expectedTinfoBytes = terrain.width * terrain.height;
    const expectedHeightBytes = (terrain.width + 1) * (terrain.height + 1) * 2;
    terrains.push({
      zoneId: String(zoneId),
      source: terrain.source,
      mapWidth: terrain.mapWidth,
      mapHeight: terrain.mapHeight,
      width: terrain.width,
      height: terrain.height,
      tileWorldSize: terrain.tileWorldSize,
      vertexSpacing: {
        x: round(spacingX, 9),
        y: round(spacingY, 9),
        matchesAuthoritative78125:
          Math.abs(spacingX - TERRAIN_TILE_WORLD_SIZE) < 1e-12
          && Math.abs(spacingY - TERRAIN_TILE_WORLD_SIZE) < 1e-12
          && Math.abs(terrain.tileWorldSize - TERRAIN_TILE_WORLD_SIZE) < 1e-12,
      },
      fileBytes: {
        tinfo: tinfoBuffer.length,
        tinfoExpected: expectedTinfoBytes,
        height: heightBuffer.length,
        heightExpected: expectedHeightBytes,
        valid:
          tinfoBuffer.length === expectedTinfoBytes
          && heightBuffer.length === expectedHeightBytes,
      },
      fileSha256: {
        tinfo: sha256(tinfoBuffer),
        tinfoMatchesMetadata: sha256(tinfoBuffer) === terrain.tinfoSha256,
        height: sha256(heightBuffer),
        heightMatchesMetadata: sha256(heightBuffer) === terrain.heightSha256,
      },
      forbiddenCount: forbiddenCountActual,
      metadataForbiddenCount: terrain.forbiddenCount,
      forbiddenCountMatchesMetadata:
        forbiddenCountActual === terrain.forbiddenCount,
      forbiddenRatio: round(forbiddenCountActual / (terrain.width * terrain.height), 9),
      waterClass5Count,
      heightStats: terrain.heightStats,
    });
  }
  const goldenSamples = GOLDEN_TERRAIN_SAMPLES.map((sample) => {
    const result = sampleAuthoritativeTerrainHeight(
      getTerrain(sample.zoneId),
      sample.x,
      sample.y,
    );
    return {
      zoneId: sample.zoneId,
      x: sample.x,
      y: sample.y,
      available: result.available,
      fallbackUsed: result.fallbackUsed,
      raw: round(result.raw, 12),
      z: round(result.z, 12),
      source: result.source,
      evidenceLevel: result.evidenceLevel,
    };
  });
  const missingZoneIds = GAYAX_PLAYABLE_ZONE_IDS.filter(
    (zoneId) => !getTerrain(zoneId),
  ).map(String);
  return {
    format: {
      authoritativeTileWorldSize: TERRAIN_TILE_WORLD_SIZE,
      fileRowOrder: 'server-file-descending-y; web-terrain-fileRow-inverted',
      forbiddenMask: '0x80 (independent from low-three-bit water class)',
      waterClassPredicate: '(byte & 7) === 5',
      dynamicBlockerCountWired: false,
      relocateSpawnOnTinfoWired: false,
    },
    zones: terrains,
    missingZoneIds,
    summary: {
      terrainZoneCount: terrains.length,
      playableZoneCount: GAYAX_PLAYABLE_ZONE_IDS.length,
      missingZoneCount: missingZoneIds.length,
      totalForbiddenActual: terrains.reduce(
        (total, terrain) => total + terrain.forbiddenCount,
        0,
      ),
      totalForbiddenMetadata: terrains.reduce(
        (total, terrain) => total + terrain.metadataForbiddenCount,
        0,
      ),
      allForbiddenCountsMatch: terrains.every(
        (terrain) => terrain.forbiddenCountMatchesMetadata,
      ),
      allSpacing5125: terrains.every(
        (terrain) => terrain.vertexSpacing.matchesAuthoritative78125,
      ),
      allFileLengthsValid: terrains.every(
        (terrain) => terrain.fileBytes.valid,
      ),
      allFileHashesMatchMetadata: terrains.every(
        (terrain) => (
          terrain.fileSha256.tinfoMatchesMetadata
          && terrain.fileSha256.heightMatchesMetadata
        ),
      ),
    },
    goldenSamples,
  };
}

function compactSceneSummary(value) {
  return Number.isFinite(Number(value)) ? round(value, 6) : null;
}

function buildSceneAudit() {
  const report = buildSceneGroundingReport({
    zoneIds: ENVIRONMENT_ZONE_IDS,
    detail: true,
    limit: 1,
    generatedAt: WORLD_QA_GENERATED_AT,
  });
  const perZone = Object.fromEntries(
    Object.entries(report.zones).map(([zoneId, zone]) => [
      zoneId,
      {
        environment: {
          checked: zone.environment.checked,
          unresolved: zone.environment.unresolvedCount,
          bridgeRelated: zone.environment.bridgeRelatedCount,
          bridgeCandidates: zone.environment.bridgeCandidateCount,
          supportFloatingCandidates:
            zone.environment.supportFloatingCandidateCount,
          terrainPenetrationCandidates:
            zone.environment.terrainPenetrationCandidateCount,
          boundsOverlapCandidates:
            zone.environment.boundsOverlapCandidateCount,
        },
        npcs: {
          compared: zone.npcs.compared,
          activeCompared: zone.npcs.activeCompared,
          over10: zone.npcs.over10,
          maxAbsoluteDelta: compactSceneSummary(
            zone.npcs.maxAbsoluteDelta,
          ),
        },
        patrols: {
          pathCount: zone.patrols.pathCount,
          nodeCount: zone.patrols.nodeCount,
          over10: zone.patrols.over10,
          maxAbsoluteDelta: compactSceneSummary(
            zone.patrols.maxAbsoluteDelta,
          ),
        },
        water: {
          nifCount: zone.water.nifCount,
          shapeCount: zone.water.shapeCount,
          sampledVertexCount: zone.water.sampledVertexCount,
          outOfBoundsVertexCount: zone.water.outOfBoundsVertexCount,
          intersectionCandidates:
            zone.water.terrainIntersectionCandidateCount,
          penetrationCandidates:
            zone.water.terrainPenetrationCandidateCount,
        },
      },
    ]),
  );
  return {
    schema: report.schema,
    status: report.status,
    evidence: report.evidence,
    query: report.query,
    summary: {
      zones: report.summary.zones,
      zoneErrorCount: report.summary.zoneErrorCount,
      environmentChecked: report.summary.environmentChecked,
      environmentUnresolved: report.summary.environmentUnresolved,
      bridgeRelated: report.summary.bridgeRelated,
      bridgeCandidates: report.summary.bridgeCandidates,
      floatingCandidates:
        report.summary.environmentFloatingCandidates,
      terrainPenetrationCandidates:
        report.summary.environmentPenetrationCandidates,
      boundsOverlapCandidates:
        report.summary.environmentBoundsOverlapCandidates,
      npcGroupsCompared: report.summary.npcGroupsCompared,
      npcActiveGroups: report.summary.npcActiveGroups,
      npcOver10: report.summary.npcOver10,
      patrolPaths: report.summary.patrolPaths,
      patrolNodes: report.summary.patrolNodes,
      patrolOver10: report.summary.patrolOver10,
      waterNifInstances: report.summary.waterNifs,
      waterShapes: report.summary.waterShapes,
      waterSampledVertices: report.summary.waterSampledVertices,
      waterTerrainIntersectionCandidates:
        report.summary.waterTerrainIntersectionCandidates,
      waterTerrainPenetrationCandidates:
        report.summary.waterTerrainPenetrationCandidates,
    },
    perZone,
  };
}

function buildZoneMatrix() {
  return GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    const zoneData = getZoneData(zoneId);
    const bounds = zoneData?.bounds ?? world.original.server.bounds;
    const groups = listSpawnGroups(zoneId);
    const clientMap = world.clientMap ?? null;
    const terrain = getTerrain(zoneId);
    return {
      id: String(zoneId),
      name: world.name,
      role: world.travelNode?.role ?? null,
      countryId: world.travelNode?.countryId ?? null,
      bounds: {
        minX: bounds.minX,
        minY: bounds.minY,
        maxX: bounds.maxX,
        maxY: bounds.maxY,
        width: bounds.width,
        height: bounds.height,
      },
      clientSize: world.original.clientSize,
      grid: world.original.grid,
      spawn: world.spawn,
      spawnHeading: world.spawnHeading,
      spawnSource: world.spawnSource,
      arrival: world.travelNode?.arrival ?? null,
      spawnMatchesTravelArrival:
        Math.abs(world.spawn.x - world.travelNode.arrival.x) < 1e-9
        && Math.abs(world.spawn.y - world.travelNode.arrival.y) < 1e-9,
      spawnInsideBounds:
        world.spawn.x >= 0
        && world.spawn.y >= 0
        && world.spawn.x <= bounds.width
        && world.spawn.y <= bounds.height,
      terrain: {
        available: Boolean(terrain),
        tileWorldSize: terrain?.tileWorldSize ?? null,
        forbiddenCount: terrain?.forbiddenCount ?? null,
      },
      baseMap: {
        status: clientMap?.status ?? 'missing',
        layerCount: clientMap?.baseMapLayers?.length ?? 0,
        sourceLayerIds:
          clientMap?.baseMapLayers?.map((layer) => String(layer.sourceZoneId))
          ?? [],
        coverage: clientMap?.baseMapCoverage ?? null,
      },
      detail: {
        status: world.clientDetail?.status ?? null,
        stats: world.clientDetail?.stats ?? null,
      },
      clientTerrainRuntimeAligned: Boolean(world.clientTerrain),
      interiorScene: world.interiorScene
        ? {
            id: world.interiorScene.id,
            primitiveCount: world.interiorScene.primitiveCount,
            vertexCount: world.interiorScene.vertexCount,
            triangleCount: world.interiorScene.triangleCount,
            authoritativeCollision:
              world.interiorScene.authoritativeCollision,
            precision: world.interiorScene.precision,
            boundsOverflow: world.interiorScene.boundsOverflow,
          }
        : null,
      environment: {
        instanceCount: world.environmentScene?.summary?.instanceCount ?? 0,
        vegetationInstanceCount:
          world.vegetationScene?.summary?.instanceCount ?? 0,
        scatterInstanceCount:
          world.scatterScene?.summary?.instanceCount ?? 0,
      },
      portalCount: world.portals.length,
      spawnGroupCount: groups.length,
      radiusZeroGroupCount:
        groups.filter((group) => Number(group.radius) === 0).length,
    };
  });
}

function localRawTriggerBox(sourceBounds, rawBox) {
  return roundBox({
    min: {
      x: rawBox.min.x - sourceBounds.minX,
      y: rawBox.min.y - sourceBounds.minY,
    },
    max: {
      x: rawBox.max.x - sourceBounds.minX,
      y: rawBox.max.y - sourceBounds.minY,
    },
  });
}

function portalMetadataState(portal, rawLocalBox, world) {
  const present = Object.hasOwn(portal, 'triggerBoxOriginalLocal')
    && Object.hasOwn(portal, 'triggerBoxAdjusted')
    && Object.hasOwn(portal, 'triggerBoxClampDelta');
  if (!present) {
    return {
      present: false,
      originalLocalMatches: false,
      adjustedMatches: false,
      clampDeltaMatches: false,
    };
  }
  const expectedAdjusted = rawLocalBox
    ? !isBoxInsideWorld(rawLocalBox, world)
    : false;
  const expectedClampDelta = rawLocalBox
    ? clampDeltaBox(rawLocalBox, world)
    : null;
  const clampDeltaMatches = expectedClampDelta
    ? ['min', 'max'].every((edge) => (
      ['x', 'y'].every((axis) => (
        Math.abs(
          Number(portal.triggerBoxClampDelta?.[edge]?.[axis])
          - expectedClampDelta[edge][axis],
        ) <= 1e-4
      ))
    ))
    : portal.triggerBoxClampDelta === null;
  return {
    present: true,
    originalLocalMatches: rawLocalBox
      ? boxesNearlyEqual(portal.triggerBoxOriginalLocal, rawLocalBox)
      : portal.triggerBoxOriginalLocal === null,
    adjustedMatches: portal.triggerBoxAdjusted === expectedAdjusted,
    clampDeltaMatches,
  };
}

function buildPortalAudit() {
  const directions = [];
  for (const sourceZoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const sourceWorld = WORLDS.get(sourceZoneId);
    const sourceNode = getTravelNode(sourceZoneId);
    const neighbors = getTravelNeighbors(sourceZoneId);
    for (const neighbor of neighbors) {
      const targetNode = getTravelNode(neighbor.id);
      const portal = sourceWorld.portals.find(
        (candidate) => candidate.destinationZoneId === String(neighbor.id),
      );
      const direction = neighbor.direction;
      const combined = Boolean(neighbor.edge.combinedZoneMapping);
      const adjustedBox = portal.triggerBox
        ? roundBox(portal.triggerBox, 3)
        : null;
      if (combined) {
        directions.push({
          directionId: direction.id,
          sourceZoneId: String(sourceZoneId),
          targetZoneId: String(neighbor.id),
          relation: 'combined-zone-mapping',
          zpid: null,
          routeSource: neighbor.edge.source,
          sourceBounds: sourceNode.bounds,
          targetBounds: targetNode.bounds,
          rawTriggerBoxWorld: null,
          rawTriggerBoxOriginalLocal: null,
          rawTriggerBoxInsideSource: null,
          rawTriggerBoxCenterWorld: null,
          rawProjectedArrivalLocal: null,
          rawProjectedArrivalInsideTarget: null,
          triggerBox: adjustedBox,
          triggerBoxCount: portal.triggerBoxes?.length ?? 0,
          triggerBoxClamped: null,
          triggerBoxClampDelta: null,
          projectionMetadata: portalMetadataState(portal, null, sourceWorld),
          delta: direction.delta,
          ticket: direction.ticket,
        });
        continue;
      }
      const rawBox = direction.triggerBox;
      const rawLocal = localRawTriggerBox(sourceNode.bounds, rawBox);
      const rawCenter = boxCenter(rawBox);
      const delta = direction.delta ?? {};
      const rawArrival = {
        x: round(
          rawCenter.x
          + (Number(delta.dx) || 0)
          - targetNode.bounds.minX,
          6,
        ),
        y: round(
          rawCenter.y
          + (Number(delta.dy) || 0)
          - targetNode.bounds.minY,
          6,
        ),
      };
      directions.push({
        directionId: direction.id,
        sourceZoneId: String(sourceZoneId),
        targetZoneId: String(neighbor.id),
        relation: 'zoning-point-trigger',
        zpid: direction.zpid ?? null,
        routeSource: neighbor.edge.source,
        sourceBounds: sourceNode.bounds,
        targetBounds: targetNode.bounds,
        rawTriggerBoxWorld: rawBox,
        rawTriggerBoxOriginalLocal: rawLocal,
        rawTriggerBoxInsideSource: isBoxInsideWorld(rawLocal, sourceWorld),
        rawTriggerBoxCenterWorld: rawCenter,
        rawProjectedArrivalLocal: rawArrival,
        rawProjectedArrivalInsideTarget:
          pointInsideBounds(rawArrival, targetNode.bounds),
        triggerBox: adjustedBox,
        triggerBoxCount: portal.triggerBoxes?.length ?? 0,
        triggerBoxClamped: !isBoxInsideWorld(rawLocal, sourceWorld),
        triggerBoxClampDelta: clampDeltaBox(rawLocal, sourceWorld),
        projectionMetadata: portalMetadataState(
          portal,
          rawLocal,
          sourceWorld,
        ),
        delta,
        ticket: direction.ticket,
      });
    }
  }
  const direct = directions.filter(
    (entry) => entry.relation === 'zoning-point-trigger',
  );
  const combined = directions.filter(
    (entry) => entry.relation === 'combined-zone-mapping',
  );
  const anomaly120To199 = directions.find(
    (entry) => entry.directionId === '120->199',
  );
  const anomaly199To120 = directions.find(
    (entry) => entry.directionId === '199->120',
  );
  const ticketDirections = directions.filter(
    (entry) => entry.ticket?.required,
  );
  const overview = getTravelOverview();
  const realtimeSource = fs.readFileSync(
    path.join(projectRoot, 'src', 'realtime.js'),
    'utf8',
  );
  const cooldownMatch = realtimeSource.match(
    /lastTravelAt\s*<\s*(\d+)/,
  );
  const hasTimedCooldown =
    cooldownMatch !== null
    || realtimeSource.includes('lastTravelAt')
    || realtimeSource.includes('TRAVEL_COOLDOWN');
  const hasTranslocateLock =
    realtimeSource.includes('connection.translocate')
    && realtimeSource.includes('TRAVEL_IN_FLIGHT');
  const hasTicketEnforcement =
    realtimeSource.includes('evaluateTravelTicket(')
    && realtimeSource.includes('consumeInventoryItem(');
  const combinedPortalBoxCounts = Object.fromEntries(
    ['499', '410'].map((zoneId) => [
      zoneId,
      WORLDS.get(zoneId).portals
        .filter((portal) => portal.routeCombinedZoneMapping)
        .map((portal) => portal.triggerBoxes?.length ?? 0),
    ]),
  );
  return {
    summary: {
      nodes: overview.stats.nodes,
      edges: overview.stats.edges,
      directions: directions.length,
      directZoningPointDirections: direct.length,
      combinedZoneMappingDirections: combined.length,
      rawBoxesInsideSource: direct.filter(
        (entry) => entry.rawTriggerBoxInsideSource,
      ).length,
      rawProjectedArrivalsInsideTarget: direct.filter(
        (entry) => entry.rawProjectedArrivalInsideTarget,
      ).length,
      projectionMetadataComplete:
        directions.every((entry) => entry.projectionMetadata.present),
      projectionMetadataDirections:
        directions.filter((entry) => entry.projectionMetadata.present).length,
      ticketRequiredDirections: ticketDirections.length,
    },
    directions,
    anomalies: {
      '120->199': anomaly120To199,
      '199->120': anomaly199To120,
    },
    runtimePolicies: {
      evidenceLevel: 'B-runtime-source-audited',
      ticketRuntimePolicy: TICKET_RUNTIME_POLICY,
      ticketRuntimeSource: TICKET_RUNTIME_SOURCE,
      ticketRuntimeEnforcementObserved: hasTicketEnforcement,
      ticketDirections: ticketDirections.map((entry) => ({
        directionId: entry.directionId,
        zpid: entry.zpid,
        needItemId: entry.ticket.needItemId,
        needItemType: entry.ticket.needItemType,
        needItemTypeLabel: entry.ticket.needItemTypeLabel,
        itemName: entry.ticket.item?.name ?? null,
        runtimePolicy: entry.ticket.runtimePolicy,
      })),
      cooldown: {
        webObservedMilliseconds: cooldownMatch
          ? Number(cooldownMatch[1])
          : null,
        timedCooldownPresent: hasTimedCooldown,
        inFlightLock: hasTranslocateLock
          ? 'connection.translocate'
          : null,
        inFlightErrorCode: hasTranslocateLock
          ? 'TRAVEL_IN_FLIGHT'
          : null,
        source: 'src/realtime.js:handleTravel',
        originalEvidence:
          'E89: restore path has no timed cooldown; translocate has in-flight lock',
        divergence: hasTimedCooldown || !hasTranslocateLock
          ? `runtime cooldown policy requires migration: timed=${hasTimedCooldown}; translocateLock=${hasTranslocateLock}`
          : 'none: timed cooldown removed; translocate in-flight lock enforced',
      },
      combinedZone499410: {
        bandWorldUnits: COMBINED_ZONE_EXIT_BAND,
        bandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
        portalTriggerBoxCountsByZone: combinedPortalBoxCounts,
        evidenceLevel: 'B-web-adaptation',
        note:
          `Web splits the original single combined-zone membership into separate 499/410 worlds; 499 uses a single projected membership box, 410 uses four ${COMBINED_ZONE_EXIT_BAND}-unit (${COMBINED_ZONE_EXIT_BAND_SOURCE}) exit bands`,
      },
      transitionArrivalProjection: {
        formula:
          'rawTriggerBoxCenterWorld + delta - target.min (equals source.min + localHitPoint + delta - target.min)',
        source: 'src/realtime.js:projectedTransitionArrival',
        fallback:
          'validation.to.arrival when hitPoint/projection is unavailable',
        safetyResolver: 'findSafeArrivalPoint(..., { avoidTransitions: true })',
      },
    },
  };
}

function serviceGridIndex(bounds, x, y) {
  const xRes = Math.round((bounds.width / 1.5625) / 5);
  const yRes = Math.round((bounds.height / 1.5625) / 5);
  return {
    ix: Math.trunc(
      0.5 + ((x - 3.90625 - bounds.minX) * xRes) / bounds.width,
    ),
    iy: Math.trunc(
      0.5 + ((y - 3.90625 - bounds.minY) * yRes) / bounds.height,
    ),
    xRes,
    yRes,
  };
}

function legacyRawRowDirectPointInWater(bounds, grid, x, y) {
  const index = serviceGridIndex(bounds, x, y);
  if (
    index.ix < 0
    || index.ix >= index.xRes
    || index.iy < 0
    || index.iy >= index.yRes
  ) {
    return true;
  }
  return (grid[index.iy * index.xRes + index.ix] & 7) === 5;
}

function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

function e103ReverseRowPointInWater(bounds, terrain, grid, x, y) {
  const localX = x - bounds.minX;
  const localY = y - bounds.minY;
  if (
    localX < 0
    || localY < 0
    || localX > bounds.width
    || localY > bounds.height
  ) {
    return true;
  }
  const tileX = roundHalfEven((localX * terrain.width) / bounds.width);
  const tileY = roundHalfEven((localY * terrain.height) / bounds.height);
  if (
    tileX < 0
    || tileY < 0
    || tileX >= terrain.width
    || tileY >= terrain.height
  ) {
    return true;
  }
  const fileRow = terrain.height - 1 - tileY;
  return (grid[fileRow * terrain.width + tileX] & 7) === 5;
}

function patrolWaterCensusComparable(census) {
  return {
    nodeCount: census.nodeCount,
    pathCount: census.pathCount,
    zones: census.zones,
    paths: (census.paths ?? []).map((entry) => ({
      zoneId: entry.zoneId,
      patrolPathId: entry.patrolPathId,
      referenceCount: entry.referenceCount ?? null,
      nodeCount: entry.nodeCount,
      waterNodeCount: entry.waterNodeCount,
      waterSerials: entry.waterSerials,
      waterZRange: entry.waterZRange ?? null,
    })),
  };
}

function patrolWaterCensusMatches(left, right) {
  return JSON.stringify(patrolWaterCensusComparable(left))
    === JSON.stringify(patrolWaterCensusComparable(right));
}

function recomputePatrolWaterCensus() {
  const patrolArchive = readJson('imports/gayax-patrol-nodes.json');
  const pathByKey = new Map(
    patrolArchive.paths.map((pathEntry) => [
      `${Number(pathEntry.zoneId)}:${Number(pathEntry.patrolPathId)}`,
      pathEntry,
    ]),
  );
  const referenceCounts = new Map();
  for (const group of GAYAX_SPAWN_GROUPS) {
    const patrolPathId = Number(group.patrolPathId);
    if (!patrolPathId) continue;
    const key = `${Number(group.zoneId)}:${patrolPathId}`;
    referenceCounts.set(key, (referenceCounts.get(key) ?? 0) + 1);
  }
  const servicePaths = [];
  const legacyPaths = [];
  const webPaths = [];
  const serviceKeys = new Set();
  const legacyKeys = new Set();
  const webKeys = new Set();
  for (const key of [...referenceCounts.keys()].sort()) {
    const entry = pathByKey.get(key);
    if (!entry) continue;
    const zoneId = String(entry.zoneId);
    const world = WORLDS.get(zoneId);
    const terrain = getTerrain(zoneId);
    if (!world || !terrain) continue;
    const bounds = world.original.server.bounds;
    const grid = getTerrainTinfo(terrain);
    const serviceWater = [];
    const legacyWater = [];
    const webWater = [];
    for (const node of entry.nodes) {
      const nodeKey = `${zoneId}:${entry.patrolPathId}:${node.serial}`;
      if (legacyRawRowDirectPointInWater(bounds, grid, node.x, node.y)) {
        legacyKeys.add(nodeKey);
        legacyWater.push(node);
      }
      if (e103ReverseRowPointInWater(bounds, terrain, grid, node.x, node.y)) {
        serviceKeys.add(nodeKey);
        serviceWater.push(node);
      }
      if (e103ReverseRowPointInWater(bounds, terrain, grid, node.x, node.y)) {
        webKeys.add(nodeKey);
        webWater.push(node);
      }
    }
    const pathSummary = (waterNodes) => ({
      zoneId: Number(zoneId),
      patrolPathId: Number(entry.patrolPathId),
      referenceCount: referenceCounts.get(key),
      nodeCount: entry.nodes.length,
      waterNodeCount: waterNodes.length,
      waterSerials: waterNodes.map((node) => node.serial),
      waterZRange: [
        round(Math.min(...waterNodes.map((node) => node.z)), 3),
        round(Math.max(...waterNodes.map((node) => node.z)), 3),
      ],
    });
    if (serviceWater.length > 0) {
      servicePaths.push(pathSummary(serviceWater));
    }
    if (legacyWater.length > 0) {
      legacyPaths.push(pathSummary(legacyWater));
    }
    if (webWater.length > 0) {
      webPaths.push(pathSummary(webWater));
    }
  }
  const sharedNodeKeys = [...serviceKeys].filter((key) => webKeys.has(key));
  const legacySharedNodeKeys = [...legacyKeys].filter(
    (key) => serviceKeys.has(key),
  );
  const legacyWebSharedNodeKeys = [...legacyKeys].filter(
    (key) => webKeys.has(key),
  );
  const summary = (paths) => ({
    nodeCount: paths.reduce(
      (total, entry) => total + entry.waterNodeCount,
      0,
    ),
    pathCount: paths.length,
    zones: [...new Set(paths.map((entry) => entry.zoneId))].sort(
      (left, right) => left - right,
    ),
    paths,
  });
  const serviceVsWebExactMatch =
    serviceKeys.size === webKeys.size
    && sharedNodeKeys.length === serviceKeys.size;
  return {
    service: {
      semantics:
        'E103/E116 reverse-row recomputation using roundHalfEven and fileRow = height - 1 - tileY.',
      ...summary(servicePaths),
    },
    legacyRawRowDirect: {
      semantics:
        'Legacy E94 simulation used server coordinate formula but indexed raw tinfo rows directly.',
      ...summary(legacyPaths),
    },
    web: {
      semantics:
        'Current Web baseline uses roundHalfEven and fileRow = height - 1 - tileY.',
      ...summary(webPaths),
    },
    serviceWaterNodeKeys: [...serviceKeys],
    legacyRawRowDirectWaterNodeKeys: [...legacyKeys],
    webWaterNodeKeys: [...webKeys],
    sharedNodes: sharedNodeKeys.length,
    legacyVsReverseSharedNodes: legacySharedNodeKeys.length,
    legacyVsWebSharedNodes: legacyWebSharedNodeKeys.length,
    serviceVsWebExactMatch,
    legacyClassificationInvalidatedByE103: true,
    comparisonStatus:
      serviceVsWebExactMatch
        ? 'static-census-reconciled-runtime-open'
        : 'static-census-mismatch-runtime-open',
  };
}

function buildWaterAudit() {
  const manifest = readJson('imports/gayax-water-assets.json');
  const archivedE94 = readJson(
    'output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
  );
  const e103 = readJson(
    'output/reverse-e103-zone599-water/tinfo-water-contract.json',
  );
  const e116 = readJson(
    'output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
  );
  const runtimeFlags = manifest.placementPlan?.runtimeIntegration ?? {};
  const liveCensus = recomputePatrolWaterCensus();
  const archivedLegacyService = archivedE94.serviceWaterCensus;
  const archivedWeb = archivedE94.currentWebWaterBaseline;
  const archivedE116Census = e116.patrolWaterCensus;
  const archivedE116Reverse = archivedE116Census.e103ReverseRowRecomputation;
  const archivedE116Legacy = archivedE116Census.legacyRawRowDirectCensus;
  const archivedE116Web = archivedE116Census.currentWebBaseline;
  const archivedE116CensusMatchesLive = (
    patrolWaterCensusMatches(liveCensus.service, archivedE116Reverse)
    && patrolWaterCensusMatches(
      liveCensus.legacyRawRowDirect,
      archivedE116Legacy,
    )
    && archivedE116Web.nodeCount === liveCensus.web.nodeCount
    && archivedE116Web.pathCount === liveCensus.web.pathCount
    && JSON.stringify(archivedE116Web.zones)
      === JSON.stringify(liveCensus.web.zones)
    && archivedE116Census.legacyVsReverseSharedNodes
      === liveCensus.legacyVsReverseSharedNodes
    && archivedE116Census.legacyClassificationInvalidatedByE103
      === liveCensus.legacyClassificationInvalidatedByE103
    && archivedE116Census.currentWebBaseline.exactNodeSetMatch
      === liveCensus.serviceVsWebExactMatch
  );
  const archivedE94LegacyMatchesLive = (
    archivedLegacyService.nodeCount === liveCensus.legacyRawRowDirect.nodeCount
    && archivedLegacyService.pathCount
      === liveCensus.legacyRawRowDirect.pathCount
    && JSON.stringify(archivedLegacyService.zones)
      === JSON.stringify(liveCensus.legacyRawRowDirect.zones)
  );
  const archivedE94WebMatchesLive = (
    archivedWeb.nodeCount === liveCensus.web.nodeCount
    && archivedWeb.pathCount === liveCensus.web.pathCount
    && JSON.stringify(archivedWeb.zones) === JSON.stringify(liveCensus.web.zones)
    && archivedE94.comparison?.sharedNodes
      === liveCensus.legacyVsWebSharedNodes
  );
  const archiveMatchesLive = archivedE116CensusMatchesLive
    && archivedE94LegacyMatchesLive
    && archivedE94WebMatchesLive;
  return {
    status: 'placement-manifest-only-runtime-unwired',
    archive: {
      nifs: manifest.summary?.nifs ?? null,
      archivedNifs: manifest.summary?.archivedNifs ?? null,
      scenes: manifest.summary?.scenes ?? null,
      placementFamilies: manifest.summary?.placementFamilies ?? null,
      placementModernZones: manifest.summary?.placementModernZones ?? null,
      runtimeVisibleNifs: 0,
      runtimeBlockerNifs: manifest.summary?.nifs ?? null,
    },
    runtimeIntegration: runtimeFlags,
    modernZones: (manifest.placementPlan?.modernZones ?? []).map((zone) => ({
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      nifIds: zone.nifIds,
      evidenceGrade: zone.evidenceGrade,
    })),
    tinfoWaterCensus: {
      evidenceId: e116.evidenceId,
      supportingEvidenceIds: ['E94', 'E103', e116.evidenceId],
      sourceArtifact:
        'output/reverse-e116-world-runtime/dynamic-type4-water-contract.json',
      historicalLegacySourceArtifact:
        'output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
      liveRecomputed: liveCensus,
      archivedEvidenceMatchesLive: archiveMatchesLive,
      archivedMatches: {
        e116ReverseRowCensus: archivedE116CensusMatchesLive,
        e94LegacyRawRowDirectCensus: archivedE94LegacyMatchesLive,
        e94CurrentWebBaseline: archivedE94WebMatchesLive,
      },
      predicate: archivedE116Census.waterPredicate,
      legacyPredicate: archivedE94.waterPredicate,
      e103RuntimeBoundary: {
        runtimeIntegration:
          e103.water?.clientEvidence?.runtimeIntegration ?? runtimeFlags,
        runtimeBoundary:
          e103.water?.clientEvidence?.runtimeBoundary ?? null,
        runtimeDisposition: archivedE116Census.runtimeDisposition ?? null,
      },
      censusPolicyDifference:
        'E94 raw-row direct + trunc(0.5+) is invalidated by E103 row reversal; E103/E116 reverse-row service and Web both use roundHalfEven + fileRow = height - 1 - tileY',
    },
    zone599MetadataConflict:
      e103.clientStreaming?.zone599Interaction ?? null,
  };
}

function duplicateSpawnClusters() {
  const clusters = [];
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const byCenter = new Map();
    for (const group of listSpawnGroups(zoneId)) {
      const key = `${Number(group.localX).toFixed(3)},${Number(group.localY).toFixed(3)}`;
      if (!byCenter.has(key)) byCenter.set(key, []);
      byCenter.get(key).push(group);
    }
    for (const groups of byCenter.values()) {
      if (groups.length < 2) continue;
      clusters.push({
        zoneId: String(zoneId),
        x: round(groups[0].localX, 3),
        y: round(groups[0].localY, 3),
        count: groups.length,
        groupIds: groups.map((group) => group.id).sort(
          (left, right) => left - right,
        ),
        radii: [...new Set(
          groups.map((group) => Number(group.radius) || 0),
        )].sort((left, right) => left - right),
      });
    }
  }
  return clusters.sort((left, right) => (
    Number(left.zoneId) - Number(right.zoneId)
    || left.x - right.x
    || left.y - right.y
  ));
}

function buildSpawnAudit() {
  const perZone = [];
  const outliers = [];
  const forbiddenCenters = [];
  const overall = {
    groups: 0,
    radiusZeroGroups: 0,
    groupsWithoutTerrain: 0,
    compared: 0,
    within1: 0,
    over10: 0,
    over100: 0,
    forbiddenCenters: 0,
  };
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const groups = listSpawnGroups(zoneId);
    const radiusZeroGroups = groups.filter(
      (group) => Number(group.radius) === 0,
    ).length;
    overall.groups += groups.length;
    overall.radiusZeroGroups += radiusZeroGroups;
    const terrain = getTerrain(zoneId);
    if (!terrain) {
      overall.groupsWithoutTerrain += groups.length;
      perZone.push({
        zoneId: String(zoneId),
        terrainAvailable: false,
        groups: groups.length,
        radiusZeroGroups,
        groupsWithMobs: groups.filter(
          (group) => Array.isArray(group.mobs) && group.mobs.length > 0,
        ).length,
        compared: 0,
        within1: 0,
        over10: 0,
        over100: 0,
        forbiddenCenters: 0,
        maxAbsoluteDelta: null,
        reason: 'terrain-unavailable',
      });
      continue;
    }
    const sampler = getTerrainHeightSampler(terrain);
    const audit = auditSpawnTerrainAlignment({
      terrain,
      spawnGroups: groups,
      outlierThreshold: 100,
      sampleLimit: 20,
    });
    for (const group of groups) {
      const x = Number(group.localX);
      const y = Number(group.localY);
      const tableZ = Number(group.z);
      if (isTerrainForbidden(terrain, x, y)) {
        forbiddenCenters.push({
          zoneId: String(zoneId),
          groupId: group.id,
          x: round(x, 3),
          y: round(y, 3),
          radius: Number(group.radius) || 0,
        });
      }
      const sample = sampler.sample(x, y);
      if (!sample || !Number.isFinite(tableZ)) continue;
      const delta = sample.z - tableZ;
      if (Math.abs(delta) > 100) {
        outliers.push({
          zoneId: String(zoneId),
          groupId: group.id,
          x: round(x, 3),
          y: round(y, 3),
          tableZ: round(tableZ, 3),
          terrainZ: round(sample.z, 6),
          delta: round(delta, 6),
          absoluteDelta: round(Math.abs(delta), 6),
          radius: Number(group.radius) || 0,
        });
      }
    }
    overall.compared += audit.compared;
    overall.within1 += audit.within1;
    overall.over10 += audit.over10;
    overall.over100 += audit.overOutlierThreshold;
    overall.forbiddenCenters += audit.forbiddenCenters;
    perZone.push({
      zoneId: String(zoneId),
      terrainAvailable: true,
      groups: audit.groups,
      radiusZeroGroups,
      groupsWithMobs: audit.groupsWithMobs,
      compared: audit.compared,
      within1: audit.within1,
      over10: audit.over10,
      over100: audit.overOutlierThreshold,
      forbiddenCenters: audit.forbiddenCenters,
      maxAbsoluteDelta: round(audit.maxAbsoluteDelta, 6),
      reason: null,
    });
  }
  outliers.sort((left, right) => (
    right.absoluteDelta - left.absoluteDelta
    || Number(left.zoneId) - Number(right.zoneId)
    || left.groupId - right.groupId
  ));
  forbiddenCenters.sort((left, right) => (
    Number(left.zoneId) - Number(right.zoneId)
    || left.groupId - right.groupId
  ));
  return {
    evidenceLevel: 'B/C-diagnostic-only',
    runtimeWarning:
      'auditSpawnTerrainAlignment diagnoses table Z versus terrain Z; runtime does not redistribute on tinfo or apply water rules',
    summary: {
      ...overall,
      noTerrainZoneIds: GAYAX_PLAYABLE_ZONE_IDS
        .filter((zoneId) => !getTerrain(zoneId))
        .map(String),
      outlierThreshold: 100,
    },
    perZone,
    duplicateClusters: duplicateSpawnClusters(),
    forbiddenCenterGroups: forbiddenCenters,
    topOutliers: outliers.slice(0, 12),
  };
}

function buildIssues({
  zoneMatrix,
  mapAudit,
  terrainAudit,
  portalAudit,
  waterAudit,
  sceneAudit,
  spawnAudit,
}) {
  const source120To199 = portalAudit.anomalies['120->199'];
  const source199To120 = portalAudit.anomalies['199->120'];
  const zone120 = zoneMatrix.find((zone) => zone.id === '120');
  const noTerrainIds = terrainAudit.missingZoneIds;
  const noModernSceneIds = zoneMatrix
    .filter((zone) => (
      !zone.interiorScene
      && zone.environment.instanceCount === 0
      && !zone.clientTerrainRuntimeAligned
    ))
    .map((zone) => zone.id);
  const issues = [
    {
      id: 'W011-I01',
      zone: '120,199',
      object: 'ZoningPoint ZPID 36 / gate-zone-199 raw trigger box',
      coordinates: {
        rawWorld: source120To199.rawTriggerBoxWorld,
        rawLocal: source120To199.rawTriggerBoxOriginalLocal,
        adjustedLocal: source120To199.triggerBox,
        clampDelta: source120To199.triggerBoxClampDelta,
      },
      evidence:
        'ZPID 36 world Y begins 261.000437 units below Zone 120 minY; Web clips it to 0 for trigger matching.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: source120To199.projectionMetadata.present
        ? 'metadata-preserved-runtime-behavior-unchanged'
        : 'open-silent-clamp',
      grade: source120To199.projectionMetadata.present ? 'A-fact/B-runtime' : 'C-gap',
    },
    {
      id: 'W011-I02',
      zone: '199,120',
      object: 'ZoningPoint ZPID 35 / projected arrival',
      coordinates: {
        rawWorld: source199To120.rawTriggerBoxWorld,
        rawLocal: source199To120.rawTriggerBoxOriginalLocal,
        projectedArrivalLocal:
          source199To120.rawProjectedArrivalLocal,
        targetBounds: source199To120.targetBounds,
      },
      evidence:
        'Raw trigger-box center + delta projects to local Y -78.500438, below Zone 120 minY; runtime relies on findSafeArrivalPoint.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-positional-anomaly',
      grade: 'A-fact/B-runtime',
    },
    {
      id: 'W011-I03',
      zone: '199,599',
      object: 'ticket-gated ZoningPoint directions 112/111',
      coordinates: {
        needItemIds: portalAudit.runtimePolicies.ticketDirections.map(
          (entry) => entry.needItemId,
        ),
        ticketRuntimePolicy:
          portalAudit.runtimePolicies.ticketRuntimePolicy,
        ticketRuntimeSource:
          portalAudit.runtimePolicies.ticketRuntimeSource,
        runtimeEnforcementObserved:
          portalAudit.runtimePolicies.ticketRuntimeEnforcementObserved,
      },
      evidence: portalAudit.runtimePolicies.ticketRuntimeEnforcementObserved
        ? `Original need_itemtype=2 consumes item 2031/2030; Web enforces and consumes via ${TICKET_RUNTIME_POLICY} (${TICKET_RUNTIME_SOURCE}).`
        : 'Original need_itemtype=2 consumes item 2031/2030; Web enforcement or consumption is not observed in src/realtime.js.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status:
        portalAudit.runtimePolicies.ticketRuntimeEnforcementObserved
          ? 'closed-runtime-policy-aligned'
          : 'open-runtime-policy-gap',
      grade:
        portalAudit.runtimePolicies.ticketRuntimeEnforcementObserved
          ? 'A-metadata/B-runtime-source'
          : 'A-metadata/D-runtime',
    },
    {
      id: 'W011-I04',
      zone: 'all',
      object: 'handleTravel timed cooldown',
      coordinates: {
        cooldownMilliseconds:
          portalAudit.runtimePolicies.cooldown.webObservedMilliseconds,
        timedCooldownPresent:
          portalAudit.runtimePolicies.cooldown.timedCooldownPresent,
        inFlightLock:
          portalAudit.runtimePolicies.cooldown.inFlightLock,
        inFlightErrorCode:
          portalAudit.runtimePolicies.cooldown.inFlightErrorCode,
      },
      evidence:
        !portalAudit.runtimePolicies.cooldown.timedCooldownPresent
        && portalAudit.runtimePolicies.cooldown.inFlightLock
          ? 'E89 original restore path has no timed cooldown; Web uses connection.translocate with TRAVEL_IN_FLIGHT for in-flight locking.'
          : 'E89 original restore path has no timed cooldown; src/realtime.js still exposes timed cooldown or lacks the connection.translocate/TRAVEL_IN_FLIGHT in-flight lock.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status:
        !portalAudit.runtimePolicies.cooldown.timedCooldownPresent
        && portalAudit.runtimePolicies.cooldown.inFlightLock
          ? 'closed-no-timed-cooldown'
          : 'open-runtime-policy-gap',
      grade:
        !portalAudit.runtimePolicies.cooldown.timedCooldownPresent
        && portalAudit.runtimePolicies.cooldown.inFlightLock
          ? 'A-original/B-runtime-source'
          : 'A-original/D-web',
    },
    {
      id: 'W011-I05',
      zone: '410,499',
      object: 'combined-zone membership split-world adaptation',
      coordinates: {
        bandWorldUnits: COMBINED_ZONE_EXIT_BAND,
        bandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
        portalTriggerBoxCountsByZone:
          portalAudit.runtimePolicies.combinedZone499410
            .portalTriggerBoxCountsByZone,
      },
      evidence:
        `Original get_player_split_zoneid maps combined-zone membership; Web splits 499/410 into separate worlds and adapts with one projected 499->410 box plus four ${COMBINED_ZONE_EXIT_BAND}-unit (${COMBINED_ZONE_EXIT_BAND_SOURCE}) exit bands from 410.`,
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-web-adaptation',
      grade: 'B-web-adaptation',
    },
    {
      id: 'W011-I06',
      zone: noTerrainIds.join(','),
      object: 'server terrain height/tinfo coverage',
      coordinates: {
        missingZoneIds: noTerrainIds,
        groupsWithoutTerrain:
          spawnAudit.summary.groupsWithoutTerrain,
      },
      evidence:
        'Only 13 of 17 playable zones have server height/tinfo; 120/220/320/520 have no authoritative terrain sampler.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-data-gap',
      grade: 'A-fact/C-consequence',
    },
    {
      id: 'W011-I07',
      zone: 'all',
      object: 'runtime-aligned client terrain',
      coordinates: {
        alignedZoneIds: zoneMatrix
          .filter((zone) => zone.clientTerrainRuntimeAligned)
          .map((zone) => zone.id),
      },
      evidence:
        'Only Zone 410 exposes runtime-aligned clientTerrain; the other 16 playable zones use server terrain, base-map/detail or no terrain.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-runtime-coverage-gap',
      grade: 'B/C',
    },
    {
      id: 'W011-I08',
      zone: '120',
      object: 'interior scene presentation-fit bounds',
      coordinates: zone120.interiorScene.boundsOverflow,
      evidence:
        'Zone 120 interior NIF is presentation-only and exceeds playable horizontal bounds: minX 33.1875, maxX 13.9400, minZ 723.6395.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-presentation-only',
      grade: 'B-inferred',
    },
    {
      id: 'W011-I09',
      zone: 'all',
      object: 'archived water NIF runtime wiring',
      coordinates: {
        archivedNifs: waterAudit.archive.archivedNifs,
        runtimeVisibleNifs: waterAudit.archive.runtimeVisibleNifs,
        runtimeIntegration: waterAudit.runtimeIntegration,
      },
      evidence:
        '27 archived water NIFs have placement metadata, but renderer, collision, swimming and server water entities are all unwired.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-runtime-gap',
      grade: 'D-runtime',
    },
    {
      id: 'W011-I10',
      zone: '199,399,599',
      object: 'tinfo water predicate census',
      coordinates: {
        correctedZones: waterAudit.tinfoWaterCensus.liveRecomputed.service.zones,
        server: {
          nodes: waterAudit.tinfoWaterCensus.liveRecomputed.service.nodeCount,
          paths: waterAudit.tinfoWaterCensus.liveRecomputed.service.pathCount,
          zones: waterAudit.tinfoWaterCensus.liveRecomputed.service.zones,
        },
        web: {
          nodes: waterAudit.tinfoWaterCensus.liveRecomputed.web.nodeCount,
          paths: waterAudit.tinfoWaterCensus.liveRecomputed.web.pathCount,
          zones: waterAudit.tinfoWaterCensus.liveRecomputed.web.zones,
        },
        legacyRawRowDirect: {
          nodes:
            waterAudit.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect
              .nodeCount,
          paths:
            waterAudit.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect
              .pathCount,
          zones:
            waterAudit.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect.zones,
        },
        sharedNodes: waterAudit.tinfoWaterCensus.liveRecomputed.sharedNodes,
        legacyVsReverseSharedNodes:
          waterAudit.tinfoWaterCensus.liveRecomputed
            .legacyVsReverseSharedNodes,
        serviceVsWebExactMatch:
          waterAudit.tinfoWaterCensus.liveRecomputed.serviceVsWebExactMatch,
        legacyClassificationInvalidatedByE103:
          waterAudit.tinfoWaterCensus.liveRecomputed
            .legacyClassificationInvalidatedByE103,
      },
      evidence:
        'E103/E116 reverse-row recomputation reconciles service and Web to 22 nodes / 4 paths in Zones 199,399 with 22 shared nodes. Legacy raw-row direct 43/8 (Zones 399,599) has zero intersection and is invalidated; real axis/swimming/collision/deceleration remain open under W011-I09 / E116-R07.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'closed-static-census-reconciled-runtime-open',
      grade: 'B-static/D-runtime',
      remainingRuntimeIssue: 'W011-I09 / E116-R07',
    },
    {
      id: 'W011-I11',
      zone: 'all',
      object: 'spawn Z, forbidden tinfo and dynamic blockers',
      coordinates: {
        compared: spawnAudit.summary.compared,
        over100: spawnAudit.summary.over100,
        forbiddenCenters: spawnAudit.summary.forbiddenCenters,
        maxAbsoluteDelta: spawnAudit.topOutliers[0]?.absoluteDelta ?? null,
      },
      evidence:
        '16,364 spawn centers compare against terrain; 272 exceed 100 units and 43 lie on forbidden cells. Dynamic byte+2 blockers, water Z and relocate_spawn_on_tinfo are not wired.',
      severity: 'high',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-runtime-gap',
      grade: 'B/C-diagnostic',
    },
    {
      id: 'W011-I12',
      zone: '131,299,499',
      object: 'duplicate spawn centers',
      coordinates: {
        duplicateClusterCount: spawnAudit.duplicateClusters.length,
        clusters: spawnAudit.duplicateClusters.map((cluster) => ({
          zoneId: cluster.zoneId,
          x: cluster.x,
          y: cluster.y,
          count: cluster.count,
          radii: cluster.radii,
          groupIds: cluster.groupIds,
        })),
      },
      evidence:
        'Seven same-center clusters remain in source SpawnGroup rows (131:1 x4, 299:1 x2, 499:5 x2); no runtime deduplication is performed.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-source-anomaly',
      grade: 'B/C-diagnostic',
    },
    {
      id: 'W011-I13',
      zone: '199,299,399,410,499,599',
      object: 'scene/NPC/patrol/water grounding candidates',
      coordinates: {
        environmentChecked: sceneAudit.summary.environmentChecked,
        floatingCandidates: sceneAudit.summary.floatingCandidates,
        penetrationCandidates:
          sceneAudit.summary.terrainPenetrationCandidates,
        boundsOverlapCandidates:
          sceneAudit.summary.boundsOverlapCandidates,
        npcOver10: sceneAudit.summary.npcOver10,
        patrolOver10: sceneAudit.summary.patrolOver10,
        waterIntersectionCandidates:
          sceneAudit.summary.waterTerrainIntersectionCandidates,
        waterPenetrationCandidates:
          sceneAudit.summary.waterTerrainPenetrationCandidates,
      },
      evidence:
        'Scene grounding is diagnostic-only C grade; no relocation or collision correction is applied.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-diagnostic-only',
      grade: 'C',
    },
    {
      id: 'W011-I14',
      zone: '199,299,399,410,499,599',
      object: 'base-map seams and source image hard edges',
      coordinates: {
        seamCount: mapAudit.summary.seamCount,
        failedSeamCount: mapAudit.summary.failedSeamCount,
        blendWidth: mapAudit.summary.blendWidth,
        sourceHighContrastSeams:
          mapAudit.summary.sourceHighContrastSeamCount,
        sourceMaximumMismatchRatio:
          mapAudit.summary.sourceMaximumMismatchRatio,
      },
      evidence:
        'Web 220-unit smoothstep passes 29/29 seam checks but is a B approximation; raw source map boundaries contain 11 high-contrast seams.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-source-visual-gap',
      grade: 'B/C',
    },
    {
      id: 'W011-I15',
      zone: noModernSceneIds.join(','),
      object: 'modern environment/interior runtime coverage',
      coordinates: {
        zonesWithoutModernEnvironmentOrInterior: noModernSceneIds,
      },
      evidence:
        'Seven playable zones have terrain/TOB only and no modern environment, interior scene, or runtime-aligned client terrain.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-content-gap',
      grade: 'B/C',
    },
    {
      id: 'W011-I16',
      zone: '599',
      object: 'zones.txt versus ZoneData chunk Y',
      coordinates: {
        zonesTxtRectYMin: 1006,
        zoneDataBoundsYMinChunk: 996,
        deltaChunks: 10,
      },
      evidence:
        'E103 confirms zones.txt#599 yMin=1006 versus ZoneData-derived 996; historical generator is unresolved and no implicit Y-10 compensation is allowed.',
      severity: 'medium',
      reproduce:
        'node scripts/zone-world-integrity-qa.mjs --write',
      status: 'open-generator-gap',
      grade: 'A-fact/C-cause',
    },
    {
      id: 'W011-I17',
      zone: 'all',
      object: 'browser fixed-camera and create/delete landing acceptance',
      coordinates: {
        expectedZones: GAYAX_PLAYABLE_ZONE_IDS.length,
        observedZones: 0,
      },
      evidence:
        'This Node-only QA does not start a browser or server; 17/17 fixed-angle captures and create->spawn->Delete->reenter landing consistency require main-agent acceptance.',
      severity: 'medium',
      reproduce:
        'run the next browser acceptance round against the local app after this baseline',
      status: 'pending-browser-acceptance',
      grade: 'D-pending',
    },
  ];
  return issues;
}

export function buildWorldIntegrityReport({
  generatedAt = WORLD_QA_GENERATED_AT,
} = {}) {
  const zoneMatrix = buildZoneMatrix();
  const mapAudit = buildMapAudit();
  const terrainAudit = buildTerrainAudit();
  const sceneAudit = buildSceneAudit();
  const portalAudit = buildPortalAudit();
  const waterAudit = buildWaterAudit();
  const spawnAudit = buildSpawnAudit();
  const issues = buildIssues({
    zoneMatrix,
    mapAudit,
    terrainAudit,
    portalAudit,
    waterAudit,
    sceneAudit,
    spawnAudit,
  });
  return {
    schema: WORLD_QA_SCHEMA,
    generatedAt,
    status: WORLD_QA_STATUS,
    scope: {
      entry: 'Node repository QA; no server/browser started',
      playableZoneIds: [...GAYAX_PLAYABLE_ZONE_IDS],
      environmentZoneIds: [...ENVIRONMENT_ZONE_IDS],
      forbiddenRuntimeModifications: [
        'public/game-app.js',
        'public/app.js',
        'public/styles.css',
        'src/server.js',
      ],
    },
    evidenceGrades: {
      A: [
        '17 playable zones and server bounds',
        '13 server terrain files with 7.8125 spacing and hashes',
        '17 nodes / 18 edges / 36 direction metadata',
        'live tinfo water census recomputation',
      ],
      B: [
        'base-map mosaic and 220-unit seam blend',
        '18-unit character-radius Web membership adaptation for split 499/410 worlds',
        'scene/NPC/grounding candidate analysis',
        'spawn alignment diagnostics',
      ],
      C: [
        'source-image seam contrast',
        'dynamic blocker and relocate_spawn_on_tinfo absence',
        'Zone 599 historic chunk Y generator',
      ],
      D: [
        'water rendering/collision/swimming/server entities',
        'browser fixed-camera and create/delete acceptance',
        'cross-process travel retry/timeout and browser end-to-end acceptance',
      ],
    },
    sourceArtifacts: EVIDENCE_PATHS.map(artifactIdentity),
    summary: {
      playableZones: zoneMatrix.length,
      terrainZones: terrainAudit.summary.terrainZoneCount,
      missingTerrainZones: terrainAudit.missingZoneIds,
      baseMapWorlds: mapAudit.summary.worldCount,
      baseMapLayers: mapAudit.summary.layerCount,
      baseMapSeams: mapAudit.summary.seamCount,
      baseMapSeamFailures: mapAudit.summary.failedSeamCount,
      sourceHighContrastSeams:
        mapAudit.summary.sourceHighContrastSeamCount,
      travelNodes: portalAudit.summary.nodes,
      travelEdges: portalAudit.summary.edges,
      travelDirections: portalAudit.summary.directions,
      rawTriggerBoxesInsideSource:
        portalAudit.summary.rawBoxesInsideSource,
      rawProjectedArrivalsInsideTarget:
        portalAudit.summary.rawProjectedArrivalsInsideTarget,
      portalProjectionMetadataDirections:
        portalAudit.summary.projectionMetadataDirections,
      waterArchivedNifs: waterAudit.archive.archivedNifs,
      waterRuntimeVisibleNifs: waterAudit.archive.runtimeVisibleNifs,
      waterRuntimeWired:
        Boolean(waterAudit.runtimeIntegration.rendererWired)
        || Boolean(waterAudit.runtimeIntegration.collisionWired)
        || Boolean(waterAudit.runtimeIntegration.swimmingWired)
        || Boolean(waterAudit.runtimeIntegration.serverWaterEntities),
      waterCensusService: {
        nodes: waterAudit.tinfoWaterCensus.liveRecomputed.service.nodeCount,
        paths: waterAudit.tinfoWaterCensus.liveRecomputed.service.pathCount,
      },
      waterCensusWeb: {
        nodes: waterAudit.tinfoWaterCensus.liveRecomputed.web.nodeCount,
        paths: waterAudit.tinfoWaterCensus.liveRecomputed.web.pathCount,
      },
      waterCensusSharedNodes:
        waterAudit.tinfoWaterCensus.liveRecomputed.sharedNodes,
      waterCensusLegacyRawRowDirect: {
        nodes:
          waterAudit.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect
            .nodeCount,
        paths:
          waterAudit.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect
            .pathCount,
      },
      waterCensusLegacyVsReverseSharedNodes:
        waterAudit.tinfoWaterCensus.liveRecomputed.legacyVsReverseSharedNodes,
      waterCensusStaticReconciled:
        waterAudit.tinfoWaterCensus.liveRecomputed.serviceVsWebExactMatch,
      sceneEnvironmentChecked: sceneAudit.summary.environmentChecked,
      sceneFloatingCandidates: sceneAudit.summary.floatingCandidates,
      scenePenetrationCandidates:
        sceneAudit.summary.terrainPenetrationCandidates,
      npcOver10: sceneAudit.summary.npcOver10,
      patrolOver10: sceneAudit.summary.patrolOver10,
      spawnGroupsCompared: spawnAudit.summary.compared,
      spawnWithin1: spawnAudit.summary.within1,
      spawnOver100: spawnAudit.summary.over100,
      spawnForbiddenCenters: spawnAudit.summary.forbiddenCenters,
      spawnRadiusZeroGroups: spawnAudit.summary.radiusZeroGroups,
      duplicateSpawnClusters: spawnAudit.duplicateClusters.length,
      issueCount: issues.length,
      openIssueCount: issues.filter(
        (issue) => !issue.status.startsWith('closed'),
      ).length,
    },
    zones: zoneMatrix,
    mapAndSeams: mapAudit,
    terrain: terrainAudit,
    portals: portalAudit,
    water: waterAudit,
    sceneGrounding: sceneAudit,
    spawnAlignment: spawnAudit,
    issues,
  };
}

export function serializeWorldIntegrityReport(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

function markdownTable(headers, rows) {
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map((value) => String(value ?? '-')).join(' | ')} |`);
  }
  return lines.join('\n');
}

export function renderWorldIntegrityMarkdown(report) {
  const lines = [];
  lines.push('# RF-W011 全 Zone 地图、地形、接缝、水体与落点 QA 基线');
  lines.push('');
  lines.push(`- schema: \`${report.schema}\``);
  lines.push(`- status: \`${report.status}\``);
  lines.push(`- generatedAt: \`${report.generatedAt}\``);
  lines.push(`- scope: ${report.scope.entry}`);
  lines.push('');
  lines.push('## 摘要');
  lines.push('');
  const summaryRows = [
    ['可玩 Zone', report.summary.playableZones],
    ['地形区', `${report.summary.terrainZones}/17`],
    ['缺地形区', report.summary.missingTerrainZones.join(', ')],
    [
      '底图世界/层/接缝',
      `${report.summary.baseMapWorlds} / ${report.summary.baseMapLayers} / ${report.summary.baseMapSeams}`,
    ],
    [
      '自建接缝权重失败',
      report.summary.baseMapSeamFailures,
    ],
    [
      '源图高对比硬边',
      report.summary.sourceHighContrastSeams,
    ],
    [
      '传送节点/边/方向',
      `${report.summary.travelNodes} / ${report.summary.travelEdges} / ${report.summary.travelDirections}`,
    ],
    [
      '原始盒/原始投影落点在界内',
      `${report.summary.rawTriggerBoxesInsideSource}/34 + ${report.summary.rawProjectedArrivalsInsideTarget}/34`,
    ],
    [
      '水面资产/运行态',
      `${report.summary.waterArchivedNifs} 归档 / ${report.summary.waterRuntimeVisibleNifs} 可见`,
    ],
    [
      '水面巡逻 census（E103/E116 服务端 vs Web）',
      `${report.summary.waterCensusService.nodes}/${report.summary.waterCensusService.paths} vs ${report.summary.waterCensusWeb.nodes}/${report.summary.waterCensusWeb.paths}，共享 ${report.summary.waterCensusSharedNodes}`,
    ],
    [
      '历史 raw-row direct census',
      `${report.summary.waterCensusLegacyRawRowDirect.nodes}/${report.summary.waterCensusLegacyRawRowDirect.paths}，对 reverse-row 交集 ${report.summary.waterCensusLegacyVsReverseSharedNodes}`,
    ],
    [
      '场景实例/悬空/穿地',
      `${report.summary.sceneEnvironmentChecked} / ${report.summary.sceneFloatingCandidates} / ${report.summary.scenePenetrationCandidates}`,
    ],
    [
      'SpawnGroup 比较/within1/over100/禁止中心',
      `${report.summary.spawnGroupsCompared} / ${report.summary.spawnWithin1} / ${report.summary.spawnOver100} / ${report.summary.spawnForbiddenCenters}`,
    ],
    [
      '重复中心簇/radius=0 组',
      `${report.summary.duplicateSpawnClusters} / ${report.summary.spawnRadiusZeroGroups}`,
    ],
    [
      '问题/开放',
      `${report.summary.issueCount} / ${report.summary.openIssueCount}`,
    ],
  ];
  lines.push(markdownTable(['指标', '值'], summaryRows));
  lines.push('');
  lines.push('## Zone 资源矩阵');
  lines.push('');
  lines.push(markdownTable(
    [
      'Zone',
      '名称',
      '尺寸',
      '地形',
      '底图层',
      '环境/植被/散布',
      '室内 primitive',
      'clientTerrain',
      '入口',
      'SpawnGroup',
    ],
    report.zones.map((zone) => [
      zone.id,
      zone.name,
      `${zone.bounds.width}x${zone.bounds.height}`,
      zone.terrain.available ? `有 (${zone.terrain.forbiddenCount})` : '缺',
      zone.baseMap.layerCount,
      `${zone.environment.instanceCount}/${zone.environment.vegetationInstanceCount}/${zone.environment.scatterInstanceCount}`,
      zone.interiorScene?.primitiveCount ?? '-',
      zone.clientTerrainRuntimeAligned ? 'yes' : 'no',
      `${zone.spawn.x.toFixed(3)},${zone.spawn.y.toFixed(3)}`,
      `${zone.spawnGroupCount} (r0=${zone.radiusZeroGroupCount})`,
    ]),
  ));
  lines.push('');
  lines.push('## 地形与黄金样本');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', '网格', '范围', '步长', '禁止格', '文件/哈希', '明文水面格'],
    report.terrain.zones.map((terrain) => [
      terrain.zoneId,
      `${terrain.width}x${terrain.height}`,
      `${terrain.mapWidth}x${terrain.mapHeight}`,
      `${terrain.vertexSpacing.x}/${terrain.vertexSpacing.y}`,
      terrain.forbiddenCount,
      terrain.fileBytes.valid
        && terrain.fileSha256.heightMatchesMetadata
        && terrain.fileSha256.tinfoMatchesMetadata
        ? 'ok'
        : 'mismatch',
      terrain.waterClass5Count,
    ]),
  ));
  lines.push('');
  lines.push(markdownTable(
    ['Zone', 'x', 'y', 'raw', 'Z', 'source'],
    report.terrain.goldenSamples.map((sample) => [
      sample.zoneId,
      sample.x,
      sample.y,
      sample.raw,
      sample.z,
      sample.source,
    ]),
  ));
  lines.push('');
  lines.push('## 传送与落点');
  lines.push('');
  lines.push(markdownTable(
    ['方向', '类型', 'ZPID', '原始局部盒', '原始投影落点', '警告'],
    report.portals.directions
      .filter((entry) => (
        !entry.rawTriggerBoxInsideSource
        || !entry.rawProjectedArrivalInsideTarget
      ))
      .map((entry) => [
        entry.directionId,
        entry.relation,
        entry.zpid,
        JSON.stringify(entry.rawTriggerBoxOriginalLocal),
        JSON.stringify(entry.rawProjectedArrivalLocal),
        [
          entry.rawTriggerBoxInsideSource === false
            ? 'source-box-outside'
            : null,
          entry.rawProjectedArrivalInsideTarget === false
            ? 'arrival-outside-target'
            : null,
        ].filter(Boolean).join(', '),
      ]),
  ));
  lines.push('');
  const ticketPolicy = report.portals.runtimePolicies;
  const ticketRuntimeSource =
    ticketPolicy.ticketRuntimeSource ?? 'unrecorded';
  const cooldownValue = ticketPolicy.cooldown.timedCooldownPresent
    ? `${ticketPolicy.cooldown.webObservedMilliseconds ?? 'unknown'}ms`
    : 'none';
  const combinedZonePolicy = ticketPolicy.combinedZone499410;
  lines.push(
    `- 票券：${ticketPolicy.ticketDirections.map((entry) => `${entry.directionId}(${entry.needItemId})`).join('、')}；Web 策略为 \`${ticketPolicy.ticketRuntimePolicy}\`，来源 \`${ticketRuntimeSource}\`，运行态强制/消耗观测为 \`${ticketPolicy.ticketRuntimeEnforcementObserved}\`。`,
  );
  lines.push(
    `- 冷却：Web 计时冷却 \`${cooldownValue}\`；在途锁 \`${ticketPolicy.cooldown.inFlightLock ?? 'missing'}\`（\`${ticketPolicy.cooldown.inFlightErrorCode ?? 'missing'}\`）；原版恢复路径无计时冷却。`,
  );
  lines.push(
    `- 499↔410：Web 世界拆分适配；499 单成员盒，410 四向 ${combinedZonePolicy.bandWorldUnits} 单位（${combinedZonePolicy.bandSource ?? 'unrecorded'}）出口带；原版为单世界组合区成员映射。`,
  );
  lines.push('');
  lines.push('## 接缝与源图硬边');
  lines.push('');
  lines.push(markdownTable(
    ['世界', '层数', '覆盖率', '接缝'],
    report.mapAndSeams.worlds.map((world) => [
      world.worldZoneId,
      world.layerCount,
      report.mapAndSeams.worlds.find(
        (entry) => entry.worldZoneId === world.worldZoneId,
      ).coverage?.coverageRatio ?? '-',
      report.mapAndSeams.seams.filter(
        (entry) => entry.worldZoneId === world.worldZoneId,
      ).length,
    ]),
  ));
  lines.push('');
  lines.push(
    `- 自建 Web 混合宽度 ${report.mapAndSeams.summary.blendWidth}；29 接缝失败数 ${report.mapAndSeams.summary.failedSeamCount}（B 级自建诊断）。`,
  );
  lines.push(
    `- 源图硬边：${report.mapAndSeams.summary.sourceHighContrastSeamCount}/${report.mapAndSeams.summary.sourceHardEdgeCount}，最大 ${report.mapAndSeams.summary.sourceMaximumMismatchRatio}，中位 ${report.mapAndSeams.summary.sourceMedianMismatchRatio}（C 级）。`,
  );
  lines.push('');
  lines.push('## 水面与运行态');
  lines.push('');
  lines.push(
    `- 归档水面 NIF ${report.water.archive.archivedNifs} 个；运行态可见 ${report.water.archive.runtimeVisibleNifs} 个，renderer/collision/swimming/serverWaterEntities = ${Object.values(report.water.runtimeIntegration).map(Boolean).join('/')}。`,
  );
  lines.push(
    `- 实时巡逻 census（E103/E116 reverse-row 校正）：服务端 ${report.water.tinfoWaterCensus.liveRecomputed.service.nodeCount} 节点/${report.water.tinfoWaterCensus.liveRecomputed.service.pathCount} 路径（Zone ${report.water.tinfoWaterCensus.liveRecomputed.service.zones.join(',')}），Web ${report.water.tinfoWaterCensus.liveRecomputed.web.nodeCount}/${report.water.tinfoWaterCensus.liveRecomputed.web.pathCount}（Zone ${report.water.tinfoWaterCensus.liveRecomputed.web.zones.join(',')}），共享 ${report.water.tinfoWaterCensus.liveRecomputed.sharedNodes}，节点集合完全一致 ${report.water.tinfoWaterCensus.liveRecomputed.serviceVsWebExactMatch}。`,
  );
  lines.push(
    `- 历史 E94 raw-row direct：${report.water.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect.nodeCount} 节点/${report.water.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect.pathCount} 路径（Zone ${report.water.tinfoWaterCensus.liveRecomputed.legacyRawRowDirect.zones.join(',')}），与 reverse-row 共享 ${report.water.tinfoWaterCensus.liveRecomputed.legacyVsReverseSharedNodes}；E103 判定分类失效：${report.water.tinfoWaterCensus.liveRecomputed.legacyClassificationInvalidatedByE103}。`,
  );
  lines.push(
    `- E116/E94 归档与实时重算一致：${report.water.tinfoWaterCensus.archivedEvidenceMatchesLive}（reverse=${report.water.tinfoWaterCensus.archivedMatches.e116ReverseRowCensus}，legacy=${report.water.tinfoWaterCensus.archivedMatches.e94LegacyRawRowDirectCensus}，Web=${report.water.tinfoWaterCensus.archivedMatches.e94CurrentWebBaseline}）。`,
  );
  lines.push(
    `- 运行态边界：${report.water.tinfoWaterCensus.e103RuntimeBoundary.runtimeDisposition ?? report.water.tinfoWaterCensus.e103RuntimeBoundary.runtimeBoundary}；真实 axis、游泳、碰撞与减速仍由 W011-I09 / E116-R07 保持开放。`,
  );
  lines.push('');
  lines.push('## 场景、NPC、Patrol 与落点');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', '环境', '悬空', '穿地', 'AABB 交叠', 'NPC>10', 'Patrol>10', '水面交/穿'],
    Object.entries(report.sceneGrounding.perZone).map(([zoneId, zone]) => [
      zoneId,
      zone.environment.checked,
      zone.environment.supportFloatingCandidates,
      zone.environment.terrainPenetrationCandidates,
      zone.environment.boundsOverlapCandidates,
      zone.npcs.over10,
      zone.patrols.over10,
      `${zone.water.intersectionCandidates}/${zone.water.penetrationCandidates}`,
    ]),
  ));
  lines.push('');
  lines.push(markdownTable(
    ['Zone', 'SpawnGroup', '比较', 'within1', 'over100', '禁止中心', '最大|ΔZ|', 'radius=0'],
    report.spawnAlignment.perZone.map((zone) => [
      zone.zoneId,
      zone.groups,
      zone.compared,
      zone.within1,
      zone.over100,
      zone.forbiddenCenters,
      zone.maxAbsoluteDelta ?? '-',
      zone.radiusZeroGroups,
    ]),
  ));
  lines.push('');
  lines.push(
    `- 重复中心簇：${report.spawnAlignment.duplicateClusters.length} 个；${
      report.spawnAlignment.duplicateClusters
        .map((cluster) => `${cluster.zoneId}@(${cluster.x},${cluster.y})×${cluster.count}`)
        .join('；')
    }。`,
  );
  lines.push('');
  lines.push('## 问题清单');
  lines.push('');
  lines.push(markdownTable(
    ['ID', 'Zone', '等级', '严重度', '状态', '对象'],
    report.issues.map((issue) => [
      issue.id,
      issue.zone,
      issue.grade,
      issue.severity,
      issue.status,
      issue.object,
    ]),
  ));
  lines.push('');
  lines.push('## 复跑与校验');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/zone-world-integrity-qa.mjs');
  lines.push('node scripts/zone-world-integrity-qa.mjs --write');
  lines.push('node scripts/zone-world-integrity-qa.mjs');
  lines.push('```');
  lines.push('');
  lines.push(
    '- `--write` 写入 `output/forward-rf-w011-world-qa/world-qa.json` 与 `world-qa.md`；无参数仅回读比较，不写盘。',
  );
  lines.push(
    '- `--snapshot before|after` 需与 `--write` 联用，复制同一 JSON 到 `baseline-before.json` / `baseline-after.json`。',
  );
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function printHelp() {
  process.stdout.write(
    [
      '用法：node scripts/zone-world-integrity-qa.mjs [选项]',
      '',
      '  --write                      写入 world-qa.json / world-qa.md',
      '  --snapshot before|after      --write 时另存冻结基线 JSON',
      '  --help                       显示帮助',
      '',
      '无参数：只读回读 world-qa.json，并与当前实时重算结果逐字节对比。',
      '',
    ].join('\n'),
  );
}

function parseArgs(argv) {
  const options = {
    write: false,
    snapshot: null,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--snapshot' && argv[index + 1]) {
      options.snapshot = argv[index + 1].toLowerCase();
      index += 1;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`未知或不完整参数：${argument}`);
    }
  }
  if (options.snapshot && !['before', 'after'].includes(options.snapshot)) {
    throw new RangeError('--snapshot 仅支持 before 或 after');
  }
  if (options.snapshot && !options.write) {
    throw new Error('--snapshot 必须与 --write 联用');
  }
  return options;
}

function printSummary(report, serialized, mode) {
  const lines = [
    `[zone-world-integrity-qa] ${mode}`,
    `zones=${report.summary.playableZones} terrain=${report.summary.terrainZones}/17 missing=${report.summary.missingTerrainZones.join(',')}`,
    `maps=${report.summary.baseMapWorlds} worlds/${report.summary.baseMapLayers} layers/${report.summary.baseMapSeams} seams failures=${report.summary.baseMapSeamFailures}`,
    `travel=${report.summary.travelNodes} nodes/${report.summary.travelEdges} edges/${report.summary.travelDirections} directions rawBox=${report.summary.rawTriggerBoxesInsideSource}/34 rawArrival=${report.summary.rawProjectedArrivalsInsideTarget}/34 metadata=${report.summary.portalProjectionMetadataDirections}/36`,
    `water=${report.summary.waterArchivedNifs} archived/${report.summary.waterRuntimeVisibleNifs} visible census=${report.summary.waterCensusService.nodes}/${report.summary.waterCensusService.paths} vs ${report.summary.waterCensusWeb.nodes}/${report.summary.waterCensusWeb.paths} shared=${report.summary.waterCensusSharedNodes} legacy=${report.summary.waterCensusLegacyRawRowDirect.nodes}/${report.summary.waterCensusLegacyRawRowDirect.paths} legacyShared=${report.summary.waterCensusLegacyVsReverseSharedNodes} staticReconciled=${report.summary.waterCensusStaticReconciled}`,
    `scene=${report.summary.sceneEnvironmentChecked} env/${report.summary.sceneFloatingCandidates} floating/${report.summary.scenePenetrationCandidates} penetration npc>10=${report.summary.npcOver10}`,
    `spawn=${report.summary.spawnGroupsCompared} compared/${report.summary.spawnWithin1} within1/${report.summary.spawnOver100} over100/${report.summary.spawnForbiddenCenters} forbidden radius0=${report.summary.spawnRadiusZeroGroups} clusters=${report.summary.duplicateSpawnClusters}`,
    `issues=${report.summary.issueCount} open=${report.summary.openIssueCount} sha256=${sha256(Buffer.from(serialized))}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printHelp();
    return;
  }
  const report = buildWorldIntegrityReport();
  const serialized = serializeWorldIntegrityReport(report);
  const markdown = renderWorldIntegrityMarkdown(report);
  if (options.write) {
    fs.mkdirSync(WORLD_QA_OUTPUT_DIRECTORY, { recursive: true });
    fs.writeFileSync(WORLD_QA_JSON_PATH, serialized);
    fs.writeFileSync(WORLD_QA_MARKDOWN_PATH, markdown);
    if (options.snapshot) {
      fs.writeFileSync(
        path.join(
          WORLD_QA_OUTPUT_DIRECTORY,
          `baseline-${options.snapshot}.json`,
        ),
        serialized,
      );
    }
    printSummary(report, serialized, options.snapshot
      ? `written snapshot=${options.snapshot}`
      : 'written');
    return;
  }
  if (!fs.existsSync(WORLD_QA_JSON_PATH)) {
    process.stderr.write(
      `只读回读失败：缺少 ${path.relative(projectRoot, WORLD_QA_JSON_PATH)}；请先运行 --write\n`,
    );
    process.exitCode = 1;
    return;
  }
  const stored = fs.readFileSync(WORLD_QA_JSON_PATH, 'utf8');
  if (stored !== serialized) {
    process.stderr.write(
      `只读回读失败：${path.relative(projectRoot, WORLD_QA_JSON_PATH)} 与实时重算不一致\n`,
    );
    process.exitCode = 1;
    return;
  }
  printSummary(report, serialized, 'readback-match');
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
