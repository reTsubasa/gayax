import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getEnvironmentMeshPackage,
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from './environment-assets.js';
import {
  getMob,
  getZone,
  listSpawnGroups,
} from './game-data.js';
import {
  getTerrain,
  isTerrainForbidden,
} from './terrain.js';
import {
  getTerrainHeightSampler,
  terrainHeightCapability,
} from './terrain-height.js';
import {
  getWaterAssetManifest,
  getWaterZonePlacement,
} from './water-assets.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  parseNif,
  transformPoint,
} from './nif-format.js';
import {
  ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
  buildEnvironmentModelMatrix,
} from '../public/world-renderer.js';
import {
  decodePrimitiveGeometry,
} from '../public/character-mesh-format.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

export const SCENE_GROUNDING_QA_SCHEMA = 1;
export const SCENE_GROUNDING_QA_STATUS = 'diagnostic-only';
export const SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD = 3;
export const SCENE_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION = 0.05;
export const SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS = 600;
export const SCENE_GROUNDING_DEFAULT_LIMIT = 200;
export const SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE = 0.5;
export const WATER_TERRAIN_INTERSECTION_TOLERANCE = 0.5;
export const PATROL_NODES_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-patrol-nodes.json',
);

export const SCENE_GROUNDING_EVIDENCE = Object.freeze({
  terrain: 'A: server-zoned bilinear height sampler',
  sceneLayout: 'A/B: imported client TOB/GOB/vegetation placement records',
  supportRule:
    'C: lowest-height-band vertex-to-terrain gap heuristic; source elevation '
    + 'and pivot are applied, while bridge support and collision semantics '
    + 'are not yet fully recovered',
  boundsOverlapRule:
    'C: world-axis-aligned bounding-box overlap among environment/bridge '
    + 'instances; rotated/composite geometry can legitimately overlap and '
    + 'must be verified against source collision meshes',
  runtime:
    'D: this report is diagnostic only; game runtime uses source elevation '
    + 'for buildings/groups and terrain anchoring for scatter/vegetation, '
    + 'while collision remains unapplied',
});

export const SCENE_GROUNDING_RULE =
  'gap = meshWorldY - bilinearTerrainZ; support band is the lowest 5% of '
  + 'mesh world height; mismatch is heuristic evidence, not proof of original '
  + 'client placement validity';
export const SCENE_GROUNDING_BOUNDS_OVERLAP_RULE =
  'independent environment/bridge world AABBs overlap by more than the '
  + 'configured tolerance on X, Y and Z; overlap is a C-level screening '
  + 'candidate and does not prove visible mesh interpenetration';
export const WATER_TERRAIN_INTERSECTION_RULE =
  'gap = waterWorldY - bilinearTerrainZ at water mesh vertices mapped through '
  + 'modern-zone bounds; both above and below terrain is reported as a '
  + 'C-level intersection candidate because original water level, riverbed '
  + 'and waterfall semantics are not yet recovered';

const WATER_NIF_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_BLOCK_TYPES,
  'NiTriStrips',
  'NiTriStripsData',
]);
const WATER_NIF_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

const DEFAULT_SUPPORT_BAND_FRACTION =
  SCENE_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundPoint(point, digits = 4) {
  return point.map((value) => round(value, digits));
}

function roundNullable(value, digits = 4) {
  const number = Number(value);
  return Number.isFinite(number) ? round(number, digits) : null;
}

function finiteVector3(value) {
  return Array.isArray(value)
    && value.length >= 3
    && value.slice(0, 3).every((entry) => Number.isFinite(Number(entry)));
}

function normalizedBounds(bounds) {
  if (!bounds || !finiteVector3(bounds.min) || !finiteVector3(bounds.max)) {
    return null;
  }
  const min = bounds.min.slice(0, 3).map(Number);
  const max = bounds.max.slice(0, 3).map(Number);
  if (min.some((value, axis) => value > max[axis])) return null;
  return {
    min,
    max,
    size: max.map((value, axis) => value - min[axis]),
  };
}

export function normalizeFocus(focus) {
  if (focus === null || focus === undefined || focus === '') return null;
  let x;
  let y;
  if (typeof focus === 'string') {
    const parts = focus.split(',').map((part) => Number(part.trim()));
    [x, y] = parts;
  } else if (Array.isArray(focus)) {
    [x, y] = focus.map(Number);
  } else if (typeof focus === 'object') {
    x = Number(focus.x ?? focus.localX);
    y = Number(focus.y ?? focus.localY);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new TypeError('focus 必须是 x,y 坐标或包含有限 x/y 的对象');
  }
  return { x, y };
}

function normalizeRadius(value, fallback = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS) {
  const radius = Number(value);
  return Number.isFinite(radius) && radius >= 0 ? radius : fallback;
}

function normalizeLimit(value, fallback = SCENE_GROUNDING_DEFAULT_LIMIT) {
  const limit = Number(value);
  return Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : fallback;
}

function normalizeThreshold(
  value,
  fallback = SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
) {
  const threshold = Number(value);
  return Number.isFinite(threshold) && threshold >= 0 ? threshold : fallback;
}

function normalizeBandFraction(
  value,
  fallback = DEFAULT_SUPPORT_BAND_FRACTION,
) {
  const fraction = Number(value);
  if (!Number.isFinite(fraction) || fraction <= 0) return fallback;
  return Math.min(1, fraction);
}

function readableError(error, fallbackCode) {
  return {
    code: error?.code ?? fallbackCode,
    message: error instanceof Error ? error.message : String(error),
  };
}

function percentile(sortedValues, fraction) {
  if (!sortedValues.length) return null;
  const position = Math.max(
    0,
    Math.min(sortedValues.length - 1, (sortedValues.length - 1) * fraction),
  );
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sortedValues[lower];
  const weight = position - lower;
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

function summarizeNumbers(values) {
  const valid = values.filter(Number.isFinite);
  if (!valid.length) {
    return {
      count: 0,
      min: null,
      max: null,
      mean: null,
      median: null,
      p05: null,
      p95: null,
    };
  }
  const sorted = [...valid].sort((left, right) => left - right);
  const mean = valid.reduce((total, value) => total + value, 0) / valid.length;
  return {
    count: valid.length,
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1]),
    mean: round(mean),
    median: round(percentile(sorted, 0.5)),
    p05: round(percentile(sorted, 0.05)),
    p95: round(percentile(sorted, 0.95)),
  };
}

function worldBoundsCorners(bounds) {
  const normalized = normalizedBounds(bounds);
  if (!normalized) return [];
  const corners = [];
  for (const x of [normalized.min[0], normalized.max[0]]) {
    for (const y of [normalized.min[1], normalized.max[1]]) {
      for (const z of [normalized.min[2], normalized.max[2]]) {
        corners.push([x, y, z]);
      }
    }
  }
  return corners;
}

export function transformModelPointToWorld(matrix, point) {
  const x = Number(point?.[0]);
  const y = Number(point?.[1]);
  const z = Number(point?.[2]);
  if (![x, y, z].every(Number.isFinite)) return null;
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

function computePointBounds(points) {
  const valid = points.filter(Boolean);
  if (!valid.length) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const point of valid) {
    for (let axis = 0; axis < 3; axis += 1) {
      if (!Number.isFinite(point[axis])) continue;
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  }
  if (min.some((value) => !Number.isFinite(value))) return null;
  return {
    min,
    max,
    size: max.map((value, axis) => value - min[axis]),
  };
}

function publicWorldBounds(bounds) {
  if (!bounds) return null;
  return {
    min: roundPoint(bounds.min),
    max: roundPoint(bounds.max),
    size: roundPoint(bounds.size),
  };
}

export function worldBoundsFromMesh(matrix, bounds) {
  if (!matrix || matrix.length < 16) return null;
  const corners = worldBoundsCorners(bounds);
  if (!corners.length) return null;
  const worldCorners = corners.map((corner) => (
    transformModelPointToWorld(matrix, corner)
  ));
  return computePointBounds(worldCorners);
}

export function sampleTerrainAtInstance(record, sampler) {
  if (!sampler || typeof sampler.sample !== 'function') {
    return {
      available: false,
      x: null,
      y: null,
      z: null,
      reason: 'terrain-sampler-unavailable',
    };
  }
  const x = Number(record?.x);
  const y = Number(record?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return {
      available: false,
      x: Number.isFinite(x) ? x : null,
      y: Number.isFinite(y) ? y : null,
      z: null,
      reason: 'instance-position-invalid',
    };
  }
  const sample = sampler.sample(x, y);
  if (!sample || !Number.isFinite(sample.z)) {
    return {
      available: false,
      x,
      y,
      z: null,
      reason: 'origin-out-of-bounds',
    };
  }
  return {
    available: true,
    x,
    y,
    z: sample.z,
    source: sample.source ?? sampler.source ?? null,
    evidenceLevel: sample.evidenceLevel ?? null,
    reason: null,
  };
}

export function buildWorldFootprint(matrix, bounds, sampler) {
  const corners = worldBoundsCorners(bounds);
  if (!matrix || !corners.length) return null;
  const worldCorners = corners.map((corner) => (
    transformModelPointToWorld(matrix, corner)
  ));
  const terrainSamples = worldCorners.map((point) => {
    if (!point || !sampler || typeof sampler.sample !== 'function') {
      return null;
    }
    const sample = sampler.sample(point[0], point[2]);
    return sample && Number.isFinite(sample.z) ? sample.z : null;
  });
  const validTerrain = terrainSamples.filter(Number.isFinite);
  const terrainSummary = summarizeNumbers(validTerrain);
  const bottomY = Math.min(...worldCorners.filter(Boolean).map((point) => point[1]));
  const bottomCorners = worldCorners.filter(
    (point) => point && Math.abs(point[1] - bottomY) <= 1e-6,
  );
  return {
    mode: 'world-bounds-8-corners',
    corners: worldCorners.filter(Boolean),
    bottomCorners,
    bounds: computePointBounds(worldCorners),
    terrainSampleCount: worldCorners.length,
    terrainAvailableSampleCount: validTerrain.length,
    terrainZMin: terrainSummary.min,
    terrainZMax: terrainSummary.max,
    terrainZMean: terrainSummary.mean,
    terrainMedian: terrainSummary.median,
  };
}

function distanceToWorldBounds(focus, bounds) {
  if (!focus || !bounds) return null;
  const dx = Math.max(
    bounds.min[0] - focus.x,
    0,
    focus.x - bounds.max[0],
  );
  const dz = Math.max(
    bounds.min[2] - focus.y,
    0,
    focus.y - bounds.max[2],
  );
  return Math.hypot(dx, dz);
}

export function classifySceneAsset(record, layer) {
  const assetId = String(record?.assetId ?? '').trim().toLowerCase();
  if (
    /(?:^|[-_])(?:bridge|titanbridge|viaduct|aqueduct|trestle)(?:[-_\d]|$)/.test(
      assetId,
    )
    || /titanbridge|titan-bottom/.test(assetId)
  ) {
    return 'bridge';
  }
  if (layer === 'vegetation') {
    return record?.kind === 'grass' ? 'grass' : 'tree';
  }
  if (layer === 'scatter') {
    return record?.kind === 'scatter-special'
      ? 'scatter-special'
      : 'scatter-object';
  }
  if (layer === 'environment') {
    return String(record?.kind ?? '').startsWith('group')
      ? 'environment-group'
      : 'building';
  }
  return 'other';
}

function isBridgeRelatedAsset(record, layer) {
  return classifySceneAsset(record, layer) === 'bridge';
}

function buildSupportAnalysis({
  gaps,
  threshold,
  bandMinY,
  bandMaxY,
  bandFraction,
  analysisMode,
  bridgeRelated,
  assetClass,
}) {
  const summary = summarizeNumbers(gaps);
  const validGaps = gaps.filter(Number.isFinite);
  const groundedCount = validGaps.filter(
    (gap) => Math.abs(gap) <= threshold,
  ).length;
  const floatingCount = validGaps.filter((gap) => gap > threshold).length;
  const penetrationCount = validGaps.filter(
    (gap) => gap < -threshold,
  ).length;
  const gapRange = (
    Number.isFinite(summary.min) && Number.isFinite(summary.max)
  )
    ? round(summary.max - summary.min)
    : null;
  const supportFloatingCandidate = (
    Number.isFinite(summary.min)
    && summary.min > threshold
  );
  const terrainPenetrationCandidate = (
    Number.isFinite(summary.min)
    && summary.min < -threshold
  );
  const boundsFloatingCandidate = supportFloatingCandidate;
  const boundsPenetrationCandidate = terrainPenetrationCandidate;
  const unevenSupportCandidate = (
    gapRange !== null
    && gapRange > threshold * 2
    && Number.isFinite(summary.max)
    && summary.max > threshold
  );
  const groundingMismatchCandidate = (
    boundsFloatingCandidate
    || boundsPenetrationCandidate
    || unevenSupportCandidate
  );
  const boundsGroundingMismatchCandidate = groundingMismatchCandidate;
  const supportVertexCount = validGaps.length;
  return {
    analysisMode,
    supportBandFraction: bandFraction,
    supportBandMinY: roundNullable(bandMinY),
    supportBandMaxY: roundNullable(bandMaxY),
    supportVertexCount,
    supportGapMin: summary.min,
    supportGapMax: summary.max,
    supportGapMean: summary.mean,
    supportGapMedian: summary.median,
    supportGapP05: summary.p05,
    supportGapP95: summary.p95,
    supportGapRange: gapRange,
    meshSupportMinGap: summary.min,
    meshSupportMaxGap: summary.max,
    supportGroundedCount: groundedCount,
    supportFloatingCount: floatingCount,
    supportPenetrationCount: penetrationCount,
    supportGroundedRatio: supportVertexCount
      ? round(groundedCount / supportVertexCount)
      : null,
    supportFloatingRatio: supportVertexCount
      ? round(floatingCount / supportVertexCount)
      : null,
    supportPenetrationRatio: supportVertexCount
      ? round(penetrationCount / supportVertexCount)
      : null,
    supportFloatingCandidate,
    terrainPenetrationCandidate,
    boundsFloatingCandidate,
    boundsPenetrationCandidate,
    boundsGroundingMismatchCandidate,
    unevenSupportCandidate,
    groundingMismatchCandidate,
    bridgeCandidate: bridgeRelated && groundingMismatchCandidate,
    assetClass,
    evidenceGrade: 'C',
    rule: SCENE_GROUNDING_RULE,
  };
}

function decodeMeshPositions(mesh) {
  const lod = mesh?.lods?.[0];
  if (!lod || !Array.isArray(lod.primitives)) {
    return {
      positions: new Float32Array(0),
      vertexCount: 0,
      primitiveCount: 0,
    };
  }
  const primitivePositions = [];
  let vertexCount = 0;
  let primitiveCount = 0;
  for (const primitive of lod.primitives) {
    try {
      const geometry = decodePrimitiveGeometry(primitive);
      if (!geometry.positions?.length) continue;
      primitivePositions.push(geometry.positions);
      vertexCount += Math.floor(geometry.positions.length / 3);
      primitiveCount += 1;
    } catch {
      continue;
    }
  }
  const positions = new Float32Array(vertexCount * 3);
  let writeOffset = 0;
  for (const source of primitivePositions) {
    const usableLength = Math.min(
      source.length,
      positions.length - writeOffset,
    );
    positions.set(source.subarray(0, usableLength), writeOffset);
    writeOffset += usableLength;
  }
  return { positions, vertexCount, primitiveCount };
}

function meshBoundsOrFallback(mesh, meshPositions) {
  const explicit = normalizedBounds(mesh?.bounds);
  if (explicit) return explicit;
  if (!meshPositions?.length) return null;
  const points = [];
  for (let offset = 0; offset + 2 < meshPositions.length; offset += 3) {
    points.push([
      meshPositions[offset],
      meshPositions[offset + 1],
      meshPositions[offset + 2],
    ]);
  }
  return computePointBounds(points);
}

function analyzeDetailedMesh({
  meshPositions,
  matrix,
  sampler,
  threshold,
  bandFraction,
  bridgeRelated,
  assetClass,
}) {
  const vertexCount = Math.floor(meshPositions.length / 3);
  const worldPositions = new Float64Array(vertexCount * 3);
  const terrainSamples = new Float64Array(vertexCount);
  terrainSamples.fill(Number.NaN);
  let finiteVertexCount = 0;
  let terrainSampleCount = 0;
  let worldMinY = Infinity;
  let worldMaxY = -Infinity;

  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    const sourceOffset = vertex * 3;
    const point = transformModelPointToWorld(matrix, [
      meshPositions[sourceOffset],
      meshPositions[sourceOffset + 1],
      meshPositions[sourceOffset + 2],
    ]);
    if (!point) continue;
    worldPositions[sourceOffset] = point[0];
    worldPositions[sourceOffset + 1] = point[1];
    worldPositions[sourceOffset + 2] = point[2];
    finiteVertexCount += 1;
    worldMinY = Math.min(worldMinY, point[1]);
    worldMaxY = Math.max(worldMaxY, point[1]);
    const sample = sampler.sample(point[0], point[2]);
    if (sample && Number.isFinite(sample.z)) {
      terrainSamples[vertex] = sample.z;
      terrainSampleCount += 1;
    }
  }

  if (finiteVertexCount === 0) return null;
  const height = worldMaxY - worldMinY;
  const bandMaxY = worldMinY + height * bandFraction;
  const supportGaps = [];
  const allGaps = [];
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    const terrainZ = terrainSamples[vertex];
    if (!Number.isFinite(terrainZ)) continue;
    const sourceOffset = vertex * 3;
    const worldY = worldPositions[sourceOffset + 1];
    const gap = worldY - terrainZ;
    allGaps.push(gap);
    if (worldY <= bandMaxY + 1e-6) {
      supportGaps.push(gap);
    }
  }
  const allGapSummary = summarizeNumbers(allGaps);
  const supportAnalysis = buildSupportAnalysis({
    gaps: supportGaps,
    threshold,
    bandMinY: worldMinY,
    bandMaxY,
    bandFraction,
    analysisMode: 'mesh-vertices',
    bridgeRelated,
    assetClass,
  });
  return {
    ...supportAnalysis,
    meshVertexCount: vertexCount,
    meshFiniteVertexCount: finiteVertexCount,
    meshTerrainSampleCount: terrainSampleCount,
    meshOutOfBoundsVertexCount: vertexCount - terrainSampleCount,
    meshTerrainGapMin: allGapSummary.min,
    meshTerrainGapMax: allGapSummary.max,
    meshTerrainGapMean: allGapSummary.mean,
    meshTerrainGapMedian: allGapSummary.median,
    worldBounds: computePointBounds(worldPositions.length
      ? Array.from(
        { length: finiteVertexCount },
        (_, index) => {
          const offset = index * 3;
          return [
            worldPositions[offset],
            worldPositions[offset + 1],
            worldPositions[offset + 2],
          ];
        },
      )
      : []),
  };
}

function analyzeCoarseBounds({
  matrix,
  bounds,
  sampler,
  threshold,
  bandFraction,
  bridgeRelated,
  assetClass,
}) {
  const corners = worldBoundsCorners(bounds);
  const worldCorners = corners
    .map((corner) => transformModelPointToWorld(matrix, corner))
    .filter(Boolean);
  if (!worldCorners.length) return null;
  const worldMinY = Math.min(...worldCorners.map((point) => point[1]));
  const worldMaxY = Math.max(...worldCorners.map((point) => point[1]));
  const bandMaxY = worldMinY + (worldMaxY - worldMinY) * bandFraction;
  const supportGaps = [];
  const allGaps = [];
  for (const point of worldCorners) {
    const sample = sampler.sample(point[0], point[2]);
    if (!sample || !Number.isFinite(sample.z)) continue;
    const gap = point[1] - sample.z;
    allGaps.push(gap);
    if (point[1] <= bandMaxY + 1e-6) {
      supportGaps.push(gap);
    }
  }
  const allGapSummary = summarizeNumbers(allGaps);
  const supportAnalysis = buildSupportAnalysis({
    gaps: supportGaps,
    threshold,
    bandMinY: worldMinY,
    bandMaxY,
    bandFraction,
    analysisMode: 'bounds-corners',
    bridgeRelated,
    assetClass,
  });
  return {
    ...supportAnalysis,
    meshVertexCount: 0,
    meshFiniteVertexCount: 0,
    meshTerrainSampleCount: allGaps.length,
    meshOutOfBoundsVertexCount: worldCorners.length - allGaps.length,
    meshTerrainGapMin: allGapSummary.min,
    meshTerrainGapMax: allGapSummary.max,
    meshTerrainGapMean: allGapSummary.mean,
    meshTerrainGapMedian: allGapSummary.median,
    worldBounds: computePointBounds(worldCorners),
  };
}

function compareBySeverity(left, right) {
  const leftSeverity = Math.max(
    Math.abs(left.supportGapMin ?? 0),
    Math.abs(left.supportGapMax ?? 0),
  );
  const rightSeverity = Math.max(
    Math.abs(right.supportGapMin ?? 0),
    Math.abs(right.supportGapMax ?? 0),
  );
  return (
    rightSeverity - leftSeverity
    || String(left.instanceId).localeCompare(String(right.instanceId))
  );
}

function compareByFocusDistance(left, right) {
  return (
    finiteNumber(left.focusDistance, Infinity)
      - finiteNumber(right.focusDistance, Infinity)
    || finiteNumber(left.focusBoundsDistance, Infinity)
      - finiteNumber(right.focusBoundsDistance, Infinity)
    || String(left.instanceId).localeCompare(String(right.instanceId))
  );
}

function buildBoundsOverlapCandidates(
  entries,
  {
    tolerance,
    limit,
    focus,
    radius,
  },
) {
  const eligible = entries
    .filter(
      (entry) => (
        (entry.layer === 'environment' || entry.assetClass === 'bridge')
        && Array.isArray(entry.worldBounds?.min)
        && Array.isArray(entry.worldBounds?.max)
      ),
    )
    .map((entry) => ({
      entry,
      bounds: entry.worldBounds,
      instanceId: String(entry.instanceId ?? ''),
    }))
    .sort((left, right) => (
      left.bounds.min[0] - right.bounds.min[0]
      || left.bounds.min[2] - right.bounds.min[2]
      || left.instanceId.localeCompare(right.instanceId)
    ));
  const candidates = [];
  let nearFocusCount = 0;

  for (let leftIndex = 0; leftIndex < eligible.length; leftIndex += 1) {
    const left = eligible[leftIndex];
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < eligible.length;
      rightIndex += 1
    ) {
      const right = eligible[rightIndex];
      if (right.bounds.min[0] > left.bounds.max[0] + tolerance) break;
      if (left.instanceId === right.instanceId) continue;
      const overlapX = (
        Math.min(left.bounds.max[0], right.bounds.max[0])
        - Math.max(left.bounds.min[0], right.bounds.min[0])
      );
      if (overlapX <= tolerance) continue;
      const overlapY = (
        Math.min(left.bounds.max[1], right.bounds.max[1])
        - Math.max(left.bounds.min[1], right.bounds.min[1])
      );
      if (overlapY <= tolerance) continue;
      const overlapZ = (
        Math.min(left.bounds.max[2], right.bounds.max[2])
        - Math.max(left.bounds.min[2], right.bounds.min[2])
      );
      if (overlapZ <= tolerance) continue;
      const focusBoundsDistance = focus
        ? Math.min(
          finiteNumber(left.entry.focusBoundsDistance, Infinity),
          finiteNumber(right.entry.focusBoundsDistance, Infinity),
        )
        : null;
      const nearFocus = Boolean(
        focus
        && Number.isFinite(focusBoundsDistance)
        && focusBoundsDistance <= radius,
      );
      if (nearFocus) nearFocusCount += 1;
      const axisEntries = [
        ['x', overlapX],
        ['y', overlapY],
        ['z', overlapZ],
      ].sort((leftAxis, rightAxis) => rightAxis[1] - leftAxis[1]);
      candidates.push({
        pairId: `${left.instanceId}|${right.instanceId}`,
        left: {
          instanceId: left.entry.instanceId,
          assetId: left.entry.assetId,
          assetClass: left.entry.assetClass,
          layer: left.entry.layer,
          x: left.entry.x,
          y: left.entry.y,
          worldBounds: left.bounds,
        },
        right: {
          instanceId: right.entry.instanceId,
          assetId: right.entry.assetId,
          assetClass: right.entry.assetClass,
          layer: right.entry.layer,
          x: right.entry.x,
          y: right.entry.y,
          worldBounds: right.bounds,
        },
        overlap: {
          x: round(overlapX),
          y: round(overlapY),
          z: round(overlapZ),
          maxAxis: axisEntries[0][0],
          maxExtent: round(axisEntries[0][1]),
          volume: round(overlapX * overlapY * overlapZ),
        },
        focusBoundsDistance: roundNullable(focusBoundsDistance),
        nearFocus,
        evidenceGrade: 'C',
        rule: SCENE_GROUNDING_BOUNDS_OVERLAP_RULE,
      });
    }
  }

  candidates.sort((left, right) => (
    Number(right.nearFocus) - Number(left.nearFocus)
    || right.overlap.maxExtent - left.overlap.maxExtent
    || right.overlap.volume - left.overlap.volume
    || left.pairId.localeCompare(right.pairId)
  ));
  return {
    candidateCount: candidates.length,
    nearFocusCount,
    candidates: candidates.slice(0, limit),
  };
}

function defaultSceneLayouts(zoneId) {
  return [
    {
      layer: 'environment',
      scene: getEnvironmentSceneLayout(zoneId),
    },
    {
      layer: 'vegetation',
      scene: getVegetationSceneLayout(zoneId),
    },
    {
      layer: 'scatter',
      scene: getScatterSceneLayout(zoneId),
    },
  ].filter((entry) => entry.scene);
}

export function auditEnvironmentGrounding({
  zoneId,
  focus = null,
  radius = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  detail = false,
  gapThreshold = SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
  supportBandFraction = DEFAULT_SUPPORT_BAND_FRACTION,
  boundsOverlapTolerance =
    SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  limit = SCENE_GROUNDING_DEFAULT_LIMIT,
  terrain = getTerrain(zoneId),
  sampler = terrain ? getTerrainHeightSampler(terrain) : null,
  layouts = null,
  meshLoader = getEnvironmentMeshPackage,
} = {}) {
  const normalizedZoneId = String(zoneId ?? terrain?.id ?? '');
  const normalizedFocus = normalizeFocus(focus);
  const safeRadius = normalizeRadius(radius);
  const safeThreshold = normalizeThreshold(gapThreshold);
  const safeBandFraction = normalizeBandFraction(supportBandFraction);
  const safeOverlapTolerance = normalizeThreshold(
    boundsOverlapTolerance,
    SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  );
  const safeLimit = normalizeLimit(limit);
  const capability = terrainHeightCapability(terrain);
  const sceneLayouts = Array.isArray(layouts)
    ? layouts
    : defaultSceneLayouts(normalizedZoneId);
  const labels = sceneLayouts
    .map((entry) => entry.scene?.label)
    .filter(Boolean);
  const bounds = sceneLayouts[0]?.scene?.bounds ?? null;
  const cache = {
    meshes: new Map(),
    decoded: new Map(),
  };
  const unresolved = [];
  const nearFocus = [];
  const analyzed = [];
  const layerCounts = {};
  const analysisModeCounts = {
    'mesh-vertices': 0,
    'bounds-corners': 0,
  };
  let candidateCount = 0;
  let checked = 0;
  let withMesh = 0;
  let bridgeRelatedCount = 0;
  let supportFloatingCandidateCount = 0;
  let terrainPenetrationCandidateCount = 0;
  let unevenSupportCandidateCount = 0;
  let groundingMismatchCandidateCount = 0;
  let bridgeCandidateCount = 0;
  let boundsFloatingCandidateCount = 0;
  let boundsPenetrationCandidateCount = 0;

  function cachedMesh(assetId) {
    if (!assetId) return { mesh: null, error: 'asset-id-missing' };
    if (cache.meshes.has(assetId)) return cache.meshes.get(assetId);
    let result;
    try {
      const mesh = meshLoader(assetId);
      result = mesh
        ? { mesh, error: null }
        : { mesh: null, error: 'mesh-package-unavailable' };
    } catch (error) {
      result = {
        mesh: null,
        error: 'mesh-package-load-failed',
        detail: readableError(error, 'MESH_PACKAGE_LOAD_FAILED'),
      };
    }
    cache.meshes.set(assetId, result);
    return result;
  }

  function cachedDecodedMesh(assetId, mesh) {
    if (cache.decoded.has(assetId)) return cache.decoded.get(assetId);
    const decoded = decodeMeshPositions(mesh);
    cache.decoded.set(assetId, decoded);
    return decoded;
  }

  for (const layoutEntry of sceneLayouts) {
    const layer = layoutEntry.layer ?? 'environment';
    const records = layoutEntry.scene?.records ?? [];
    layerCounts[layer] = (layerCounts[layer] ?? 0) + records.length;
    for (const record of records) {
      candidateCount += 1;
      const assetId = String(record?.assetId ?? '').trim().toLowerCase();
      const x = Number(record?.x);
      const y = Number(record?.y);
      const base = {
        instanceId: String(record?.instanceId ?? ''),
        assetId: assetId || null,
        layer,
        kind: record?.kind ?? null,
        sourceZoneId: record?.sourceZoneId ?? null,
        sourceFile: record?.sourceFile ?? null,
        x: Number.isFinite(x) ? round(x) : null,
        y: Number.isFinite(y) ? round(y) : null,
        elevationWorld: roundNullable(record?.elevationWorld),
        yawRadians: roundNullable(record?.yawRadians ?? 0),
        scale: roundNullable(record?.scale ?? 1),
      };
      if (!assetId || !Number.isFinite(x) || !Number.isFinite(y)) {
        unresolved.push({
          ...base,
          reason: !assetId ? 'asset-id-missing' : 'position-invalid',
        });
        continue;
      }
      const terrainOrigin = sampleTerrainAtInstance(record, sampler);
      if (!terrainOrigin.available) {
        unresolved.push({
          ...base,
          originTerrainZ: null,
          reason: terrainOrigin.reason,
        });
        continue;
      }
      const anchorToTerrain = layer === 'scatter' || layer === 'vegetation';
      const rawElevation = record?.elevationWorld
        ?? record?.coordinate?.elevationWorld;
      const sourceElevation = rawElevation === null
        || rawElevation === undefined
        || rawElevation === ''
        ? Number.NaN
        : Number(rawElevation);
      const hasSourceElevation = Number.isFinite(sourceElevation);
      const elevation = anchorToTerrain || !hasSourceElevation
        ? terrainOrigin.z
        : sourceElevation;
      const loaded = cachedMesh(assetId);
      if (!loaded.mesh) {
        unresolved.push({
          ...base,
          originTerrainZ: round(terrainOrigin.z),
          reason: loaded.error,
          detail: loaded.detail ?? null,
        });
        continue;
      }
      withMesh += 1;
      const mesh = loaded.mesh;
      let decoded = null;
      if (detail) {
        decoded = cachedDecodedMesh(assetId, mesh);
      }
      let meshBounds = meshBoundsOrFallback(mesh, decoded?.positions);
      if (!meshBounds) {
        unresolved.push({
          ...base,
          originTerrainZ: round(terrainOrigin.z),
          reason: 'mesh-bounds-unavailable',
        });
        continue;
      }
      const recommendedScale = finiteNumber(
        mesh.recommendedScale
          ?? mesh.scale
          ?? record.recommendedScale,
        ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
      );
      let placement;
      let matrix;
      try {
        const built = buildEnvironmentModelMatrix(record, {
          elevation,
          bounds: meshBounds,
          recommendedScale,
          anchorToTerrain,
        });
        placement = built.placement;
        matrix = built.matrix;
      } catch (error) {
        unresolved.push({
          ...base,
          originTerrainZ: round(terrainOrigin.z),
          reason: 'model-matrix-failed',
          detail: readableError(error, 'MODEL_MATRIX_FAILED'),
        });
        continue;
      }
      const footprint = buildWorldFootprint(matrix, meshBounds, sampler);
      const boundsOnly = worldBoundsFromMesh(matrix, meshBounds);
      const assetClass = classifySceneAsset(record, layer);
      const bridgeRelated = isBridgeRelatedAsset(record, layer);
      if (bridgeRelated) bridgeRelatedCount += 1;
      let support;
      if (detail && decoded?.positions?.length) {
        support = analyzeDetailedMesh({
          meshPositions: decoded.positions,
          matrix,
          sampler,
          threshold: safeThreshold,
          bandFraction: safeBandFraction,
          bridgeRelated,
          assetClass,
        });
      }
      if (!support) {
        support = analyzeCoarseBounds({
          matrix,
          bounds: meshBounds,
          sampler,
          threshold: safeThreshold,
          bandFraction: safeBandFraction,
          bridgeRelated,
          assetClass,
        });
      }
      if (!support) {
        unresolved.push({
          ...base,
          originTerrainZ: round(terrainOrigin.z),
          reason: 'support-analysis-unavailable',
        });
        continue;
      }
      checked += 1;
      analysisModeCounts[support.analysisMode] =
        (analysisModeCounts[support.analysisMode] ?? 0) + 1;
      if (support.supportFloatingCandidate) {
        supportFloatingCandidateCount += 1;
      }
      if (support.terrainPenetrationCandidate) {
        terrainPenetrationCandidateCount += 1;
      }
      if (support.boundsFloatingCandidate) {
        boundsFloatingCandidateCount += 1;
      }
      if (support.boundsPenetrationCandidate) {
        boundsPenetrationCandidateCount += 1;
      }
      if (support.unevenSupportCandidate) {
        unevenSupportCandidateCount += 1;
      }
      if (support.groundingMismatchCandidate) {
        groundingMismatchCandidateCount += 1;
      }
      if (support.bridgeCandidate) bridgeCandidateCount += 1;

      const focusDistance = normalizedFocus
        ? Math.hypot(x - normalizedFocus.x, y - normalizedFocus.y)
        : null;
      const focusBoundsDistance = normalizedFocus
        ? distanceToWorldBounds(normalizedFocus, boundsOnly)
        : null;
      const entry = {
        ...base,
        assetClass,
        bridgeRelated,
        originTerrainZ: round(terrainOrigin.z),
        placementBaseY: round(matrix[13]),
        effectiveScale: round(placement.scale),
        recommendedScale: round(recommendedScale),
        worldBounds: publicWorldBounds(
          support.worldBounds ?? boundsOnly,
        ),
        footprintTerrainMinZ: footprint?.terrainZMin ?? null,
        footprintTerrainMaxZ: footprint?.terrainZMax ?? null,
        footprintTerrainMeanZ: footprint?.terrainZMean ?? null,
        footprintTerrainSampleCount: footprint?.terrainAvailableSampleCount ?? 0,
        focusDistance: roundNullable(focusDistance),
        focusBoundsDistance: roundNullable(focusBoundsDistance),
        placementStatus: {
          collisionApplied: false,
          terrainAnchored: anchorToTerrain,
          elevationAuthoritative: !anchorToTerrain && hasSourceElevation,
          elevationUsedSource: anchorToTerrain || !hasSourceElevation
            ? 'authoritative-terrain-origin-sample'
            : 'client-tob-elevation-over-20',
        },
        ...support,
      };
      delete entry.worldBoundsFromSupport;
      entry.worldBounds = publicWorldBounds(
        support.worldBounds ?? boundsOnly,
      );
      analyzed.push(entry);
      if (
        normalizedFocus
        && (
          focusDistance <= safeRadius
          || (
            focusBoundsDistance !== null
            && focusBoundsDistance <= safeRadius
          )
        )
      ) {
        nearFocus.push(entry);
      }
    }
  }

  const floatingCandidates = analyzed
    .filter((entry) => entry.supportFloatingCandidate)
    .sort(compareBySeverity);
  const terrainPenetrationCandidates = analyzed
    .filter((entry) => entry.terrainPenetrationCandidate)
    .sort(compareBySeverity);
  const unevenSupportCandidates = analyzed
    .filter((entry) => entry.unevenSupportCandidate)
    .sort(compareBySeverity);
  const bridgeCandidates = analyzed
    .filter((entry) => entry.bridgeCandidate)
    .sort(compareBySeverity);
  const groundingMismatchCandidates = analyzed
    .filter((entry) => entry.groundingMismatchCandidate)
    .sort(compareBySeverity);
  const boundsOverlap = buildBoundsOverlapCandidates(analyzed, {
    tolerance: safeOverlapTolerance,
    limit: safeLimit,
    focus: normalizedFocus,
    radius: safeRadius,
  });
  nearFocus.sort(compareByFocusDistance);

  return {
    zoneId: normalizedZoneId || null,
    label: labels[0] ?? null,
    bounds,
    focus: normalizedFocus,
    radius: safeRadius,
    detail: Boolean(detail),
    gapThreshold: safeThreshold,
    supportBandFraction: safeBandFraction,
    boundsOverlapTolerance: safeOverlapTolerance,
    terrain: {
      available: capability.supported,
      registered: capability.registered === true,
      source: capability.source,
      evidenceLevel: capability.evidenceLevel ?? null,
      reason: capability.reason ?? null,
    },
    coordinateMapping: {
      root: 'scene record x/y are modern local WebGL X/Z',
      terrainSample: 'sampler x/y corresponds to modern local X/Z',
      elevation:
        'renderer uses TOB elevationWorld plus source pivot for buildings and '
        + 'groups; scatter and vegetation anchor to origin terrain height',
    },
    candidateCount,
    checked,
    withMesh,
    unresolvedCount: unresolved.length,
    layerCounts,
    analysisModeCounts,
    bridgeRelatedCount,
    supportFloatingCandidateCount,
    terrainPenetrationCandidateCount,
    boundsFloatingCandidateCount,
    boundsPenetrationCandidateCount,
    unevenSupportCandidateCount,
    groundingMismatchCandidateCount,
    bridgeCandidateCount,
    boundsOverlapCandidateCount: boundsOverlap.candidateCount,
    boundsOverlapNearFocusCount: boundsOverlap.nearFocusCount,
    nearFocusCount: nearFocus.length,
    nearFocus: nearFocus.slice(0, safeLimit),
    floatingCandidates: floatingCandidates.slice(0, safeLimit),
    terrainPenetrationCandidates:
      terrainPenetrationCandidates.slice(0, safeLimit),
    unevenSupportCandidates: unevenSupportCandidates.slice(0, safeLimit),
    bridgeCandidates: bridgeCandidates.slice(0, safeLimit),
    groundingMismatchCandidates:
      groundingMismatchCandidates.slice(0, safeLimit),
    boundsOverlapCandidates: boundsOverlap.candidates,
    unresolved: unresolved.slice(0, safeLimit),
    summary: {
      candidatesAreTruncatedTo: safeLimit,
      analysisStatus: SCENE_GROUNDING_QA_STATUS,
      evidenceGrade: 'C',
      checked,
      unresolved: unresolved.length,
      bridgeRelated: bridgeRelatedCount,
      bridgeCandidates: bridgeCandidateCount,
      supportFloatingCandidates: supportFloatingCandidateCount,
      terrainPenetrationCandidates: terrainPenetrationCandidateCount,
      boundsFloatingCandidates: boundsFloatingCandidateCount,
      boundsPenetrationCandidates: boundsPenetrationCandidateCount,
      unevenSupportCandidates: unevenSupportCandidateCount,
      groundingMismatchCandidates: groundingMismatchCandidateCount,
      nearFocus: nearFocus.length,
      boundsOverlapCandidates: boundsOverlap.candidateCount,
      boundsOverlapNearFocusCandidates: boundsOverlap.nearFocusCount,
    },
  };
}

export function auditNpcGrounding({
  zoneId,
  focus = null,
  radius = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  outlierThreshold = 10,
  gapThreshold = SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
  limit = SCENE_GROUNDING_DEFAULT_LIMIT,
  terrain = getTerrain(zoneId),
  sampler = terrain ? getTerrainHeightSampler(terrain) : null,
  spawnGroups = listSpawnGroups(zoneId),
  mobLookup = getMob,
  forbiddenChecker = isTerrainForbidden,
} = {}) {
  const normalizedZoneId = String(zoneId ?? terrain?.id ?? '');
  const normalizedFocus = normalizeFocus(focus);
  const safeRadius = normalizeRadius(radius);
  const safeGapThreshold = normalizeThreshold(gapThreshold);
  const safeOutlierThreshold = normalizeThreshold(outlierThreshold, 10);
  const safeLimit = normalizeLimit(limit);
  const capability = terrainHeightCapability(terrain);
  const records = [];
  const nearFocus = [];
  const outliers = [];
  let compared = 0;
  let activeCompared = 0;
  let groupsWithMobs = 0;
  let exact = 0;
  let within1 = 0;
  let between1And10 = 0;
  let over10 = 0;
  let overOutlierThreshold = 0;
  let activeWithin1 = 0;
  let activeBetween1And10 = 0;
  let activeOver10 = 0;
  let activeOverOutlierThreshold = 0;
  let nonFiniteTableZ = 0;
  let nonFiniteTerrainZ = 0;
  let outOfBounds = 0;
  let forbiddenCenters = 0;
  let sumAbsoluteDelta = 0;
  let maxAbsoluteDelta = 0;
  let maxAbsoluteDeltaGroupId = null;
  let floatingCandidateCount = 0;
  let embeddedCandidateCount = 0;
  let activeFloatingCandidateCount = 0;
  let activeEmbeddedCandidateCount = 0;

  for (const group of spawnGroups) {
    const mobs = Array.isArray(group?.mobs) ? group.mobs : [];
    const hasMobs = mobs.length > 0;
    if (hasMobs) groupsWithMobs += 1;
    const x = Number(group?.localX);
    const y = Number(group?.localY);
    const tableZ = Number(group?.z);
    if (!Number.isFinite(tableZ)) {
      nonFiniteTableZ += 1;
      continue;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      nonFiniteTerrainZ += 1;
      continue;
    }
    const roleMobs = mobs.map((mob) => {
      const mobId = Number(mob?.mobId);
      const definition = Number.isFinite(mobId) && typeof mobLookup === 'function'
        ? mobLookup(mobId)
        : null;
      return {
        npcSpawnId: mob?.npcSpawnId ?? null,
        mobId: Number.isFinite(mobId) ? mobId : null,
        name: definition?.name ?? null,
        weight: Number.isFinite(Number(mob?.weight))
          ? Number(mob.weight)
          : null,
        heading: Number.isFinite(Number(mob?.heading))
          ? Number(mob.heading)
          : null,
      };
    });
    const sample = sampler?.sample?.(x, y) ?? null;
    if (!sample || !Number.isFinite(sample.z)) {
      outOfBounds += 1;
      nonFiniteTerrainZ += 1;
      continue;
    }
    compared += 1;
    if (hasMobs) activeCompared += 1;
    if (
      typeof forbiddenChecker === 'function'
      && forbiddenChecker(terrain, x, y)
    ) {
      forbiddenCenters += 1;
    }
    const delta = sample.z - tableZ;
    const absoluteDelta = Math.abs(delta);
    sumAbsoluteDelta += absoluteDelta;
    if (absoluteDelta > maxAbsoluteDelta) {
      maxAbsoluteDelta = absoluteDelta;
      maxAbsoluteDeltaGroupId = group.id ?? null;
    }
    let bucket;
    if (absoluteDelta <= 1e-6) {
      exact += 1;
      within1 += 1;
      if (hasMobs) activeWithin1 += 1;
      bucket = 'exact';
    } else if (absoluteDelta <= 1) {
      within1 += 1;
      if (hasMobs) activeWithin1 += 1;
      bucket = 'within1';
    } else if (absoluteDelta <= 10) {
      between1And10 += 1;
      if (hasMobs) activeBetween1And10 += 1;
      bucket = 'between1And10';
    } else {
      over10 += 1;
      if (hasMobs) activeOver10 += 1;
      bucket = 'over10';
    }
    if (absoluteDelta > safeOutlierThreshold) {
      overOutlierThreshold += 1;
      if (hasMobs) activeOverOutlierThreshold += 1;
    }
    const focusDistance = normalizedFocus
      ? Math.hypot(x - normalizedFocus.x, y - normalizedFocus.y)
      : null;
    const tableZMinusTerrainZ = tableZ - sample.z;
    const npcFloatingCandidate = tableZMinusTerrainZ > safeGapThreshold;
    const npcEmbeddedCandidate = sample.z - tableZ > safeGapThreshold;
    if (npcFloatingCandidate) {
      floatingCandidateCount += 1;
      if (hasMobs) activeFloatingCandidateCount += 1;
    }
    if (npcEmbeddedCandidate) {
      embeddedCandidateCount += 1;
      if (hasMobs) activeEmbeddedCandidateCount += 1;
    }
    const record = {
      groupId: group.id ?? null,
      zoneId: group.zoneId ?? Number(normalizedZoneId),
      serverWorldX: roundNullable(group.x),
      serverWorldY: roundNullable(group.y),
      localX: round(x),
      localY: round(y),
      tableZ: round(tableZ),
      terrainZ: round(sample.z),
      delta: round(delta),
      tableZMinusTerrainZ: round(tableZMinusTerrainZ),
      absoluteDelta: round(absoluteDelta),
      bucket,
      npcFloatingCandidate,
      npcEmbeddedCandidate,
      overOutlierThreshold: absoluteDelta > safeOutlierThreshold,
      radius: roundNullable(group.radius ?? 0),
      territoryRadius: roundNullable(group.territoryRadius ?? 0),
      respawnSeconds: roundNullable(group.respawnSeconds),
      patrolPathId: group.patrolPathId ?? 0,
      linkMobFlag: group.linkMobFlag ?? 0,
      hasMobs,
      mobs: roleMobs,
      focusDistance: roundNullable(focusDistance),
      evidenceGrade: sample.evidenceLevel ?? capability.evidenceLevel ?? null,
    };
    records.push(record);
    if (normalizedFocus && focusDistance <= safeRadius) {
      nearFocus.push(record);
    }
    if (absoluteDelta > safeOutlierThreshold) {
      outliers.push(record);
    }
  }

  nearFocus.sort((left, right) => (
    finiteNumber(left.focusDistance, Infinity)
      - finiteNumber(right.focusDistance, Infinity)
    || Number(left.groupId) - Number(right.groupId)
  ));
  outliers.sort((left, right) => (
    finiteNumber(right.absoluteDelta, 0)
      - finiteNumber(left.absoluteDelta, 0)
    || Number(left.groupId) - Number(right.groupId)
  ));

  return {
    zoneId: normalizedZoneId || null,
    focus: normalizedFocus,
    radius: safeRadius,
    gapThreshold: safeGapThreshold,
    outlierThreshold: safeOutlierThreshold,
    terrain: {
      available: capability.supported,
      registered: capability.registered === true,
      source: capability.source,
      evidenceLevel: capability.evidenceLevel ?? null,
      reason: capability.reason ?? null,
    },
    coordinateMapping: {
      source: 'spawn group localX/localY',
      localFormula: 'serverWorldX = localX + bounds.minX; '
        + 'serverWorldY = localY + bounds.minY',
      delta: 'terrainZ - spawnTableZ',
      candidateRule: `tableZ - terrainZ > ${safeGapThreshold} is a floating `
        + `candidate; terrainZ - tableZ > ${safeGapThreshold} is an embedded `
        + 'candidate',
      runtimeWarning:
        'createZoneMobRuntime resolves radius-zero, water, out-of-bounds and '
        + 'missing-heightmap spawns to group.z and sampled land to bilinear '
        + 'terrain height; a bare ZoneMobRuntime default still uses group.z; '
        + 'table deltas are diagnostic, not proof of runtime placement',
    },
    compared,
    activeCompared,
    groups: spawnGroups.length,
    groupsWithMobs,
    exact,
    within1,
    between1And10,
    within10: between1And10,
    over10,
    overOutlierThreshold,
    floatingCandidateCount,
    embeddedCandidateCount,
    activeFloatingCandidateCount,
    activeEmbeddedCandidateCount,
    activeWithin1,
    activeBetween1And10,
    activeOver10,
    activeOverOutlierThreshold,
    nonFiniteTableZ,
    nonFiniteTerrainZ,
    outOfBounds,
    forbiddenCenters,
    meanAbsoluteDelta: compared
      ? round(sumAbsoluteDelta / compared)
      : null,
    maxAbsoluteDelta: compared ? round(maxAbsoluteDelta) : null,
    maxAbsoluteDeltaGroupId,
    nearFocusCount: nearFocus.length,
    nearFocus: nearFocus.slice(0, safeLimit),
    nearFocusGroups: nearFocus.slice(0, safeLimit).map((entry) => entry.groupId),
    outlierCount: outliers.length,
    outliers: outliers.slice(0, safeLimit),
    summary: {
      candidatesAreTruncatedTo: safeLimit,
      bucketsAreExclusive: true,
      compared,
      groupsWithMobs,
      activeCompared,
      exact,
      within1,
      between1And10,
      over10,
      overOutlierThreshold,
      floatingCandidateCount,
      embeddedCandidateCount,
      activeFloatingCandidateCount,
      activeEmbeddedCandidateCount,
      activeWithin1,
      activeBetween1And10,
      activeOver10,
      activeOverOutlierThreshold,
      maxAbsoluteDelta: compared ? round(maxAbsoluteDelta) : null,
      nearFocus: nearFocus.length,
      outlierCount: outliers.length,
      evidenceGrade: capability.evidenceLevel ?? null,
    },
  };
}

let cachedPatrolArchive = null;

function readPatrolArchive(patrolArchive = null) {
  if (patrolArchive && typeof patrolArchive === 'object') {
    return patrolArchive;
  }
  if (!cachedPatrolArchive) {
    cachedPatrolArchive = JSON.parse(
      fs.readFileSync(PATROL_NODES_PATH, 'utf8'),
    );
  }
  return cachedPatrolArchive;
}

function summarizePatrolNodes(entries, threshold) {
  let compared = 0;
  let exact = 0;
  let within1 = 0;
  let between1And10 = 0;
  let over10 = 0;
  let overThreshold = 0;
  let nonFiniteTableZ = 0;
  let outOfBounds = 0;
  let sumAbsoluteDelta = 0;
  let maxAbsoluteDelta = 0;
  for (const entry of entries) {
    if (!Number.isFinite(entry.tableZ)) {
      nonFiniteTableZ += 1;
      continue;
    }
    if (!entry.inBounds || !Number.isFinite(entry.terrainZ)) {
      outOfBounds += 1;
      continue;
    }
    compared += 1;
    const absoluteDelta = Math.abs(entry.delta);
    sumAbsoluteDelta += absoluteDelta;
    maxAbsoluteDelta = Math.max(maxAbsoluteDelta, absoluteDelta);
    if (absoluteDelta <= 1e-6) {
      exact += 1;
      within1 += 1;
    } else if (absoluteDelta <= 1) {
      within1 += 1;
    } else if (absoluteDelta <= 10) {
      between1And10 += 1;
    } else {
      over10 += 1;
    }
    if (absoluteDelta > threshold) overThreshold += 1;
  }
  return {
    compared,
    exact,
    within1,
    between1And10,
    over10,
    overThreshold,
    nonFiniteTableZ,
    outOfBounds,
    meanAbsoluteDelta: compared
      ? round(sumAbsoluteDelta / compared)
      : null,
    maxAbsoluteDelta: compared ? round(maxAbsoluteDelta) : null,
  };
}

export function auditPatrolGrounding({
  zoneId,
  focus = null,
  radius = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  gapThreshold = 10,
  limit = SCENE_GROUNDING_DEFAULT_LIMIT,
  terrain = getTerrain(zoneId),
  sampler = terrain ? getTerrainHeightSampler(terrain) : null,
  patrolArchive = null,
  zone = getZone(zoneId),
} = {}) {
  const normalizedZoneId = String(zoneId ?? terrain?.id ?? '');
  const normalizedFocus = normalizeFocus(focus);
  const safeRadius = normalizeRadius(radius);
  const safeThreshold = normalizeThreshold(gapThreshold, 10);
  const safeLimit = normalizeLimit(limit);
  const capability = terrainHeightCapability(terrain);
  const archive = readPatrolArchive(patrolArchive);
  const bounds = zone?.server?.bounds ?? null;
  if (!bounds) {
    return {
      zoneId: normalizedZoneId || null,
      focus: normalizedFocus,
      radius: safeRadius,
      pathCount: 0,
      nodeCount: 0,
      compared: 0,
      within1: 0,
      within10: 0,
      over10: 0,
      outliers: [],
      paths: [],
      nearFocus: [],
      summary: {
        state: 'zone-server-bounds-unavailable',
        pathCount: 0,
        nodeCount: 0,
        compared: 0,
      },
    };
  }
  const paths = (archive.paths ?? []).filter(
    (entry) => String(entry?.zoneId) === normalizedZoneId,
  );
  const allEntries = [];
  const nearFocus = [];
  const outliers = [];
  const pathSummaries = [];

  for (const patrolPath of paths) {
    const entries = [];
    for (const node of patrolPath.nodes ?? []) {
      const serverWorldX = Number(node.x);
      const serverWorldY = Number(node.y);
      const localX = serverWorldX - Number(bounds.minX);
      const localY = serverWorldY - Number(bounds.minY);
      const tableZ = Number(node.z);
      const inBounds = Boolean(
        sampler?.inBounds?.(localX, localY)
          || (
            Number.isFinite(localX)
            && Number.isFinite(localY)
            && sampler?.sample?.(localX, localY)
          ),
      );
      const sample = Number.isFinite(localX) && Number.isFinite(localY)
        ? sampler?.sample?.(localX, localY) ?? null
        : null;
      const terrainZ = sample && Number.isFinite(sample.z)
        ? sample.z
        : null;
      const delta = Number.isFinite(tableZ) && Number.isFinite(terrainZ)
        ? terrainZ - tableZ
        : null;
      const focusDistance = normalizedFocus
        ? Math.hypot(localX - normalizedFocus.x, localY - normalizedFocus.y)
        : null;
      const entry = {
        patrolPathId: patrolPath.patrolPathId ?? null,
        serial: node.serial ?? null,
        waitTime: roundNullable(node.waitTime ?? 0),
        sayStringId: node.sayStringId ?? 0,
        serverWorldX: roundNullable(serverWorldX),
        serverWorldY: roundNullable(serverWorldY),
        localX: roundNullable(localX),
        localY: roundNullable(localY),
        tableZ: roundNullable(tableZ),
        terrainZ: roundNullable(terrainZ),
        delta: roundNullable(delta),
        absoluteDelta: delta === null ? null : round(Math.abs(delta)),
        bucket: !Number.isFinite(tableZ) || !Number.isFinite(terrainZ)
          ? 'unresolved'
          : Math.abs(delta) <= 1e-6
            ? 'exact'
            : Math.abs(delta) <= 1
              ? 'within1'
              : Math.abs(delta) <= 10
                ? 'between1And10'
                : 'over10',
        overOutlierThreshold: delta !== null
          && Math.abs(delta) > safeThreshold,
        inBounds,
        focusDistance: roundNullable(focusDistance),
        evidenceGrade: sample?.evidenceLevel
          ?? capability.evidenceLevel
          ?? null,
      };
      entries.push(entry);
      allEntries.push(entry);
      if (normalizedFocus && focusDistance <= safeRadius) {
        nearFocus.push(entry);
      }
      if (delta !== null && Math.abs(delta) > safeThreshold) {
        outliers.push(entry);
      }
    }
    const stats = summarizePatrolNodes(entries, safeThreshold);
    pathSummaries.push({
      patrolPathId: patrolPath.patrolPathId ?? null,
      spawnGroupReferenceCount: patrolPath.spawnGroupReferenceCount ?? 0,
      nodeCount: entries.length,
      ...stats,
      nearFocusCount: entries.filter(
        (entry) => (
          normalizedFocus
          && finiteNumber(entry.focusDistance, Infinity) <= safeRadius
        ),
      ).length,
      overThresholdCount: entries.filter(
        (entry) => entry.overOutlierThreshold,
      ).length,
    });
  }

  const stats = summarizePatrolNodes(allEntries, safeThreshold);
  nearFocus.sort((left, right) => (
    finiteNumber(left.focusDistance, Infinity)
      - finiteNumber(right.focusDistance, Infinity)
    || Number(left.patrolPathId) - Number(right.patrolPathId)
    || Number(left.serial) - Number(right.serial)
  ));
  outliers.sort((left, right) => (
    finiteNumber(right.absoluteDelta, 0)
      - finiteNumber(left.absoluteDelta, 0)
    || Number(left.patrolPathId) - Number(right.patrolPathId)
    || Number(left.serial) - Number(right.serial)
  ));

  return {
    zoneId: normalizedZoneId || null,
    focus: normalizedFocus,
    radius: safeRadius,
    outlierThreshold: safeThreshold,
    terrain: {
      available: capability.supported,
      registered: capability.registered === true,
      source: capability.source,
      evidenceLevel: capability.evidenceLevel ?? null,
      reason: capability.reason ?? null,
    },
    coordinateMapping: {
      source: 'PatrolNode server-world x/y',
      serverBounds: bounds,
      localFormula: 'localX = node.x - bounds.minX; '
        + 'localY = node.y - bounds.minY',
      delta: 'terrainZ - patrolTableZ',
    },
    pathCount: paths.length,
    nodeCount: allEntries.length,
    compared: stats.compared,
    exact: stats.exact,
    within1: stats.within1,
    between1And10: stats.between1And10,
    within10: stats.between1And10,
    over10: stats.over10,
    overOutlierThreshold: stats.overThreshold,
    nonFiniteTableZ: stats.nonFiniteTableZ,
    outOfBounds: stats.outOfBounds,
    meanAbsoluteDelta: stats.meanAbsoluteDelta,
    maxAbsoluteDelta: stats.maxAbsoluteDelta,
    paths: pathSummaries,
    nearFocusCount: nearFocus.length,
    nearFocus: nearFocus.slice(0, safeLimit),
    outlierCount: outliers.length,
    outliers: outliers.slice(0, safeLimit),
    summary: {
      candidatesAreTruncatedTo: safeLimit,
      bucketsAreExclusive: true,
      pathCount: paths.length,
      nodeCount: allEntries.length,
      ...stats,
      nearFocus: nearFocus.length,
      outlierCount: outliers.length,
      overallEvidenceGrade: 'B',
      terrainEvidenceGrade: capability.evidenceLevel ?? null,
    },
  };
}

function waterShapeSourceEntry(source, nifId) {
  if (source instanceof Map) return source.get(nifId) ?? null;
  if (source && typeof source === 'object') return source[nifId] ?? null;
  return null;
}

function loadWaterNifShapes(nifId, manifestEntry, { projectRootPath = projectRoot } = {}) {
  const relativePath = manifestEntry?.path;
  if (typeof relativePath !== 'string' || !relativePath) {
    throw new Error(`水面 ${nifId} 缺少归档 NIF 路径`);
  }
  const filePath = path.resolve(projectRootPath, relativePath);
  if (!fs.existsSync(filePath)) {
    throw new Error(`水面 ${nifId} 归档 NIF 不存在：${relativePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const parsed = parseNif(buffer, {
    extraBlockTypes: WATER_NIF_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_NIF_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsed);
  const shapes = (lods[0]?.shapes ?? []).filter(
    (shape) => (
      shape?.geometry?.positions?.length
      && !shape.geometry.particleSystem
    ),
  );
  return {
    shapes,
    bytes: buffer.length,
    blockCount: parsed.blockCount,
    lodCount: lods.length,
    sourcePath: relativePath.replaceAll('\\', '/'),
  };
}

function shapeNodePath(shape) {
  const ancestors = Array.isArray(shape?.ancestorNames)
    ? shape.ancestorNames.filter(Boolean)
    : [];
  const name = shape?.name ? [shape.name] : [];
  return [...ancestors, ...name].join('/');
}

function analyzeWaterShape({
  nifId,
  shape,
  shapeIndex,
  bounds,
  sampler,
  tolerance,
  focus,
  radius,
}) {
  const positions = shape?.geometry?.positions ?? [];
  const matrix = shape?.worldMatrix;
  let vertexCount = 0;
  let sampledVertexCount = 0;
  let outOfBoundsVertexCount = 0;
  let aboveTerrainCount = 0;
  let belowTerrainCount = 0;
  let withinToleranceCount = 0;
  const waterValues = [];
  const terrainValues = [];
  const gaps = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minLocalZ = Infinity;
  let maxLocalZ = -Infinity;
  let minWaterY = Infinity;
  let maxWaterY = -Infinity;

  for (let offset = 0; offset + 2 < positions.length; offset += 3) {
    const sourcePoint = [
      Number(positions[offset]),
      Number(positions[offset + 1]),
      Number(positions[offset + 2]),
    ];
    if (!sourcePoint.every(Number.isFinite)) continue;
    const world = Array.isArray(matrix) && matrix.length >= 16
      ? transformPoint(matrix, sourcePoint)
      : sourcePoint;
    if (!world.every(Number.isFinite)) continue;
    vertexCount += 1;
    const serverWorldX = world[0] * 0.05;
    const serverWorldY = world[1] * 0.05;
    const waterY = world[2] * 0.05;
    const localX = serverWorldX - bounds.minX;
    const localZ = serverWorldY - bounds.minY;
    minX = Math.min(minX, localX);
    maxX = Math.max(maxX, localX);
    minLocalZ = Math.min(minLocalZ, localZ);
    maxLocalZ = Math.max(maxLocalZ, localZ);
    minWaterY = Math.min(minWaterY, waterY);
    maxWaterY = Math.max(maxWaterY, waterY);
    const sample = sampler?.sample?.(localX, localZ) ?? null;
    if (!sample || !Number.isFinite(sample.z)) {
      outOfBoundsVertexCount += 1;
      continue;
    }
    sampledVertexCount += 1;
    waterValues.push(waterY);
    terrainValues.push(sample.z);
    const gap = waterY - sample.z;
    gaps.push(gap);
    if (gap > tolerance) {
      aboveTerrainCount += 1;
    } else if (gap < -tolerance) {
      belowTerrainCount += 1;
    } else {
      withinToleranceCount += 1;
    }
  }

  const finiteBounds = vertexCount > 0
    && [minX, maxX, minLocalZ, maxLocalZ, minWaterY, maxWaterY]
      .every(Number.isFinite);
  const localWorldBounds = finiteBounds
    ? {
      min: [minX, minWaterY, minLocalZ],
      max: [maxX, maxWaterY, maxLocalZ],
      size: [
        maxX - minX,
        maxWaterY - minWaterY,
        maxLocalZ - minLocalZ,
      ],
    }
    : null;
  const horizontalSpan = finiteBounds
    ? Math.hypot(maxX - minX, maxLocalZ - minLocalZ)
    : null;
  const heightSpan = finiteBounds ? maxWaterY - minWaterY : null;
  const materialName = shape?.material?.name ?? null;
  const nodePath = shapeNodePath(shape);
  const waterfallName = /fall|stream|spray/i.test(
    `${materialName ?? ''} ${nodePath}`,
  );
  const surfaceLike = finiteBounds
    && !waterfallName
    && heightSpan <= Math.max(1, horizontalSpan * 0.35);
  const gapSummary = summarizeNumbers(gaps);
  const waterSummary = summarizeNumbers(waterValues);
  const terrainSummary = summarizeNumbers(terrainValues);
  const terrainIntersectionCandidate = (
    surfaceLike
    && (
      withinToleranceCount > 0
      || (aboveTerrainCount > 0 && belowTerrainCount > 0)
    )
  );
  const terrainPenetrationCandidate = (
    surfaceLike && belowTerrainCount > 0
  );
  const waterfallTerrainContactCandidate = (
    !surfaceLike
    && (withinToleranceCount > 0 || belowTerrainCount > 0)
  );
  const focusBoundsDistance = focus && localWorldBounds
    ? distanceToWorldBounds(focus, localWorldBounds)
    : null;
  return {
    nifId,
    shapeIndex,
    shapeBlockIndex: shape?.blockIndex ?? null,
    nodePath,
    materialName,
    isParticleShape: Boolean(shape?.geometry?.particleSystem),
    vertexCount,
    sampledVertexCount,
    outOfBoundsVertexCount,
    boundsLocal: finiteBounds
      ? {
        minX: round(minX),
        maxX: round(maxX),
        minZ: round(minLocalZ),
        maxZ: round(maxLocalZ),
        minWaterY: round(minWaterY),
        maxWaterY: round(maxWaterY),
        horizontalSpan: round(horizontalSpan),
        heightSpan: round(heightSpan),
      }
      : null,
    surfaceLike,
    waterfallLike: Boolean(finiteBounds && !surfaceLike),
    aboveTerrainCount,
    belowTerrainCount,
    withinToleranceCount,
    aboveTerrainRatio: sampledVertexCount
      ? round(aboveTerrainCount / sampledVertexCount)
      : null,
    belowTerrainRatio: sampledVertexCount
      ? round(belowTerrainCount / sampledVertexCount)
      : null,
    withinToleranceRatio: sampledVertexCount
      ? round(withinToleranceCount / sampledVertexCount)
      : null,
    waterYMin: waterSummary.min,
    waterYMax: waterSummary.max,
    waterYMean: waterSummary.mean,
    terrainZMin: terrainSummary.min,
    terrainZMax: terrainSummary.max,
    terrainZMean: terrainSummary.mean,
    terrainGapMin: gapSummary.min,
    terrainGapMax: gapSummary.max,
    terrainGapMean: gapSummary.mean,
    terrainGapMedian: gapSummary.median,
    terrainIntersectionCandidate,
    terrainPenetrationCandidate,
    waterfallTerrainContactCandidate,
    focusDistance: roundNullable(
      focus && finiteBounds
        ? Math.hypot(
          (minX + maxX) / 2 - focus.x,
          (minLocalZ + maxLocalZ) / 2 - focus.y,
        )
        : null,
    ),
    focusBoundsDistance: roundNullable(focusBoundsDistance),
    nearFocus: Boolean(
      focus
      && (
        focusBoundsDistance <= radius
      ),
    ),
    evidenceGrade: 'C',
    rule: WATER_TERRAIN_INTERSECTION_RULE,
  };
}

function compareWaterShapes(left, right) {
  const severity = (shape) => (
    (shape.terrainPenetrationCandidate ? 1000 : 0)
    + (shape.terrainIntersectionCandidate ? 100 : 0)
    + (shape.belowTerrainRatio ?? 0) * 10
    + (shape.withinToleranceRatio ?? 0)
  );
  return (
    severity(right) - severity(left)
    || finiteNumber(right.sampledVertexCount, 0)
      - finiteNumber(left.sampledVertexCount, 0)
    || String(left.nifId).localeCompare(String(right.nifId))
    || Number(left.shapeIndex) - Number(right.shapeIndex)
  );
}

export function auditWaterTerrainIntersection({
  zoneId,
  focus = null,
  radius = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  tolerance = WATER_TERRAIN_INTERSECTION_TOLERANCE,
  limit = SCENE_GROUNDING_DEFAULT_LIMIT,
  terrain = getTerrain(zoneId),
  sampler = terrain ? getTerrainHeightSampler(terrain) : null,
  zone = getZone(zoneId),
  placement = getWaterZonePlacement(zoneId),
  manifest = getWaterAssetManifest(),
  waterShapesByNif = null,
} = {}) {
  const normalizedZoneId = String(zoneId ?? terrain?.id ?? '');
  const normalizedFocus = normalizeFocus(focus);
  const safeRadius = normalizeRadius(radius);
  const safeTolerance = normalizeThreshold(
    tolerance,
    WATER_TERRAIN_INTERSECTION_TOLERANCE,
  );
  const safeLimit = normalizeLimit(limit);
  const capability = terrainHeightCapability(terrain);
  const bounds = zone?.server?.bounds ?? null;
  const baseResult = {
    zoneId: normalizedZoneId || null,
    focus: normalizedFocus,
    radius: safeRadius,
    tolerance: safeTolerance,
    terrain: {
      available: capability.supported,
      registered: capability.registered === true,
      source: capability.source,
      evidenceLevel: capability.evidenceLevel ?? null,
      reason: capability.reason ?? null,
    },
    evidenceGrade: 'C',
    rule: WATER_TERRAIN_INTERSECTION_RULE,
  };
  if (!placement || !Array.isArray(placement.nifIds)) {
    return {
      ...baseResult,
      placementStatus: 'zone-water-family-unavailable',
      placementEvidenceGrade: null,
      loaderFamily: null,
      nifIds: [],
      nifCount: 0,
      shapeCount: 0,
      vertexCount: 0,
      sampledVertexCount: 0,
      outOfBoundsVertexCount: 0,
      aboveTerrainCount: 0,
      belowTerrainCount: 0,
      withinToleranceCount: 0,
      surfaceShapeCount: 0,
      waterfallShapeCount: 0,
      terrainIntersectionCandidateCount: 0,
      terrainPenetrationCandidateCount: 0,
      waterfallTerrainContactCandidateCount: 0,
      nearFocus: [],
      terrainIntersectionCandidates: [],
      terrainPenetrationCandidates: [],
      waterfallTerrainContactCandidates: [],
      shapes: [],
      nifs: [],
      errors: [],
      summary: {
        state: 'zone-water-family-unavailable',
        nifCount: 0,
        shapeCount: 0,
        sampledVertexCount: 0,
      },
    };
  }
  if (!bounds) {
    return {
      ...baseResult,
      placementStatus: 'zone-server-bounds-unavailable',
      placementEvidenceGrade: placement.evidenceGrade ?? null,
      loaderFamily: placement.loaderFamily ?? null,
      nifIds: [...placement.nifIds],
      nifCount: placement.nifIds.length,
      shapeCount: 0,
      vertexCount: 0,
      sampledVertexCount: 0,
      outOfBoundsVertexCount: 0,
      aboveTerrainCount: 0,
      belowTerrainCount: 0,
      withinToleranceCount: 0,
      surfaceShapeCount: 0,
      waterfallShapeCount: 0,
      terrainIntersectionCandidateCount: 0,
      terrainPenetrationCandidateCount: 0,
      waterfallTerrainContactCandidateCount: 0,
      nearFocus: [],
      terrainIntersectionCandidates: [],
      terrainPenetrationCandidates: [],
      waterfallTerrainContactCandidates: [],
      shapes: [],
      nifs: [],
      errors: [],
      summary: {
        state: 'zone-server-bounds-unavailable',
        nifCount: 0,
        shapeCount: 0,
        sampledVertexCount: 0,
      },
    };
  }

  const manifestByNif = new Map(
    (manifest?.nifs ?? []).map((entry) => [String(entry.id), entry]),
  );
  const shapes = [];
  const nearFocus = [];
  const nifSummaries = [];
  const errors = [];
  let shapeCount = 0;
  let vertexCount = 0;
  let sampledVertexCount = 0;
  let outOfBoundsVertexCount = 0;
  let aboveTerrainCount = 0;
  let belowTerrainCount = 0;
  let withinToleranceCount = 0;
  let surfaceShapeCount = 0;
  let waterfallShapeCount = 0;

  for (const rawNifId of placement.nifIds) {
    const nifId = String(rawNifId);
    let sourceShapes = waterShapeSourceEntry(waterShapesByNif, nifId);
    let loadMeta = {
      bytes: null,
      blockCount: null,
      sourcePath: null,
    };
    try {
      if (!Array.isArray(sourceShapes)) {
        const loaded = loadWaterNifShapes(
          nifId,
          manifestByNif.get(nifId),
        );
        sourceShapes = loaded.shapes;
        loadMeta = {
          bytes: loaded.bytes,
          blockCount: loaded.blockCount,
          sourcePath: loaded.sourcePath,
        };
      }
    } catch (error) {
      const detail = readableError(error, 'WATER_NIF_LOAD_FAILED');
      errors.push({
        nifId,
        ...detail,
      });
      nifSummaries.push({
        nifId,
        loadError: detail,
        shapeCount: 0,
        vertexCount: 0,
        sampledVertexCount: 0,
      });
      continue;
    }
    const usableShapes = sourceShapes.filter(
      (shape) => (
        shape?.geometry?.positions?.length
        && !shape.geometry.particleSystem
      ),
    );
    const analyzedShapes = [];
    for (let index = 0; index < usableShapes.length; index += 1) {
      const analyzed = analyzeWaterShape({
        nifId,
        shape: usableShapes[index],
        shapeIndex: index,
        bounds,
        sampler,
        tolerance: safeTolerance,
        focus: normalizedFocus,
        radius: safeRadius,
      });
      analyzedShapes.push(analyzed);
      shapes.push(analyzed);
      if (analyzed.nearFocus) nearFocus.push(analyzed);
      shapeCount += 1;
      vertexCount += analyzed.vertexCount;
      sampledVertexCount += analyzed.sampledVertexCount;
      outOfBoundsVertexCount += analyzed.outOfBoundsVertexCount;
      aboveTerrainCount += analyzed.aboveTerrainCount;
      belowTerrainCount += analyzed.belowTerrainCount;
      withinToleranceCount += analyzed.withinToleranceCount;
      if (analyzed.surfaceLike) surfaceShapeCount += 1;
      if (analyzed.waterfallLike) waterfallShapeCount += 1;
    }
    nifSummaries.push({
      nifId,
      sourcePath: loadMeta.sourcePath,
      bytes: loadMeta.bytes,
      blockCount: loadMeta.blockCount,
      shapeCount: analyzedShapes.length,
      vertexCount: analyzedShapes.reduce(
        (total, shape) => total + shape.vertexCount,
        0,
      ),
      sampledVertexCount: analyzedShapes.reduce(
        (total, shape) => total + shape.sampledVertexCount,
        0,
      ),
      outOfBoundsVertexCount: analyzedShapes.reduce(
        (total, shape) => total + shape.outOfBoundsVertexCount,
        0,
      ),
      aboveTerrainCount: analyzedShapes.reduce(
        (total, shape) => total + shape.aboveTerrainCount,
        0,
      ),
      belowTerrainCount: analyzedShapes.reduce(
        (total, shape) => total + shape.belowTerrainCount,
        0,
      ),
      withinToleranceCount: analyzedShapes.reduce(
        (total, shape) => total + shape.withinToleranceCount,
        0,
      ),
      surfaceShapeCount: analyzedShapes.filter(
        (shape) => shape.surfaceLike,
      ).length,
      waterfallShapeCount: analyzedShapes.filter(
        (shape) => shape.waterfallLike,
      ).length,
      terrainIntersectionCandidateCount: analyzedShapes.filter(
        (shape) => shape.terrainIntersectionCandidate,
      ).length,
      terrainPenetrationCandidateCount: analyzedShapes.filter(
        (shape) => shape.terrainPenetrationCandidate,
      ).length,
      waterfallTerrainContactCandidateCount: analyzedShapes.filter(
        (shape) => shape.waterfallTerrainContactCandidate,
      ).length,
    });
  }

  const terrainIntersectionCandidates = shapes
    .filter((shape) => shape.terrainIntersectionCandidate)
    .sort(compareWaterShapes);
  const terrainPenetrationCandidates = shapes
    .filter((shape) => shape.terrainPenetrationCandidate)
    .sort(compareWaterShapes);
  const waterfallTerrainContactCandidates = shapes
    .filter((shape) => shape.waterfallTerrainContactCandidate)
    .sort(compareWaterShapes);
  const sortedShapes = [...shapes].sort(compareWaterShapes);
  nearFocus.sort(compareWaterShapes);

  return {
    ...baseResult,
    placementStatus: 'zone-water-family-candidate',
    placementEvidenceGrade: placement.evidenceGrade ?? null,
    requiresDynamicVerification:
      placement.requiresDynamicVerification === true,
    loaderFamily: placement.loaderFamily ?? null,
    nifIds: placement.nifIds.map(String),
    nifCount: placement.nifIds.length,
    shapeCount,
    vertexCount,
    sampledVertexCount,
    outOfBoundsVertexCount,
    aboveTerrainCount,
    belowTerrainCount,
    withinToleranceCount,
    aboveTerrainRatio: sampledVertexCount
      ? round(aboveTerrainCount / sampledVertexCount)
      : null,
    belowTerrainRatio: sampledVertexCount
      ? round(belowTerrainCount / sampledVertexCount)
      : null,
    withinToleranceRatio: sampledVertexCount
      ? round(withinToleranceCount / sampledVertexCount)
      : null,
    surfaceShapeCount,
    waterfallShapeCount,
    terrainIntersectionCandidateCount:
      terrainIntersectionCandidates.length,
    terrainPenetrationCandidateCount:
      terrainPenetrationCandidates.length,
    waterfallTerrainContactCandidateCount:
      waterfallTerrainContactCandidates.length,
    nearFocusCount: nearFocus.length,
    nearFocus: nearFocus.slice(0, safeLimit),
    terrainIntersectionCandidates:
      terrainIntersectionCandidates.slice(0, safeLimit),
    terrainPenetrationCandidates:
      terrainPenetrationCandidates.slice(0, safeLimit),
    waterfallTerrainContactCandidates:
      waterfallTerrainContactCandidates.slice(0, safeLimit),
    shapes: sortedShapes.slice(0, safeLimit),
    nifs: nifSummaries,
    errors,
    summary: {
      candidatesAreTruncatedTo: safeLimit,
      state: errors.length ? 'partial' : 'diagnostic-complete',
      nifCount: placement.nifIds.length,
      shapeCount,
      vertexCount,
      sampledVertexCount,
      outOfBoundsVertexCount,
      aboveTerrainCount,
      belowTerrainCount,
      withinToleranceCount,
      surfaceShapeCount,
      waterfallShapeCount,
      terrainIntersectionCandidates:
        terrainIntersectionCandidates.length,
      terrainPenetrationCandidates:
        terrainPenetrationCandidates.length,
      waterfallTerrainContactCandidates:
        waterfallTerrainContactCandidates.length,
      nearFocus: nearFocus.length,
      loadErrors: errors.length,
      evidenceGrade: 'C',
    },
  };
}

function buildZoneGroundingAudit({
  zoneId,
  focus,
  radius,
  detail,
  gapThreshold,
  npcOutlierThreshold,
  patrolOutlierThreshold,
  waterTolerance,
  supportBandFraction,
  boundsOverlapTolerance,
  limit,
}) {
  const terrain = getTerrain(zoneId);
  const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
  const environment = auditEnvironmentGrounding({
    zoneId,
    focus,
    radius,
    detail,
    gapThreshold,
    supportBandFraction,
    boundsOverlapTolerance,
    limit,
    terrain,
    sampler,
  });
  const npcs = auditNpcGrounding({
    zoneId,
    focus,
    radius,
    outlierThreshold: npcOutlierThreshold,
    limit,
    terrain,
    sampler,
  });
  const patrols = auditPatrolGrounding({
    zoneId,
    focus,
    radius,
    gapThreshold: patrolOutlierThreshold,
    limit,
    terrain,
    sampler,
  });
  const water = auditWaterTerrainIntersection({
    zoneId,
    focus,
    radius,
    tolerance: waterTolerance,
    limit,
    terrain,
    sampler,
  });
  return { environment, npcs, patrols, water };
}

export function buildSceneGroundingReport({
  zoneIds = ['299'],
  focus = null,
  radius = SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  detail = false,
  gapThreshold = SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
  npcOutlierThreshold = 10,
  patrolOutlierThreshold = 10,
  waterTolerance = WATER_TERRAIN_INTERSECTION_TOLERANCE,
  supportBandFraction = DEFAULT_SUPPORT_BAND_FRACTION,
  boundsOverlapTolerance =
    SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  limit = SCENE_GROUNDING_DEFAULT_LIMIT,
  generatedAt = new Date().toISOString(),
} = {}) {
  const normalizedZoneIds = (Array.isArray(zoneIds) ? zoneIds : [zoneIds])
    .map((zoneId) => String(zoneId).trim())
    .filter(Boolean);
  const normalizedFocus = normalizeFocus(focus);
  const safeRadius = normalizeRadius(radius);
  const safeThreshold = normalizeThreshold(gapThreshold);
  const safeNpcThreshold = normalizeThreshold(npcOutlierThreshold, 10);
  const safePatrolThreshold = normalizeThreshold(patrolOutlierThreshold, 10);
  const safeWaterTolerance = normalizeThreshold(
    waterTolerance,
    WATER_TERRAIN_INTERSECTION_TOLERANCE,
  );
  const safeBandFraction = normalizeBandFraction(supportBandFraction);
  const safeOverlapTolerance = normalizeThreshold(
    boundsOverlapTolerance,
    SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  );
  const safeLimit = normalizeLimit(limit);
  const zones = {};
  const zoneErrors = [];

  for (const zoneId of normalizedZoneIds) {
    if (!getTerrain(zoneId)) {
      zoneErrors.push({ zoneId, reason: 'terrain-unavailable' });
      zones[zoneId] = {
        environment: {
          zoneId,
          checked: 0,
          nearFocus: [],
          floatingCandidates: [],
          terrainPenetrationCandidates: [],
          bridgeCandidates: [],
          boundsOverlapCandidates: [],
          unresolved: [],
          summary: { state: 'terrain-unavailable' },
        },
        npcs: {
          zoneId,
          compared: 0,
          within1: 0,
          within10: 0,
          over10: 0,
          outliers: [],
          summary: { state: 'terrain-unavailable' },
        },
        patrols: {
          zoneId,
          pathCount: 0,
          nodeCount: 0,
          outliers: [],
          summary: { state: 'terrain-unavailable' },
        },
        water: {
          zoneId,
          nifCount: 0,
          shapeCount: 0,
          sampledVertexCount: 0,
          terrainIntersectionCandidates: [],
          terrainPenetrationCandidates: [],
          summary: { state: 'terrain-unavailable' },
        },
      };
      continue;
    }
    zones[zoneId] = buildZoneGroundingAudit({
      zoneId,
      focus: normalizedFocus,
      radius: safeRadius,
      detail,
      gapThreshold: safeThreshold,
      npcOutlierThreshold: safeNpcThreshold,
      patrolOutlierThreshold: safePatrolThreshold,
      waterTolerance: safeWaterTolerance,
      supportBandFraction: safeBandFraction,
      boundsOverlapTolerance: safeOverlapTolerance,
      limit: safeLimit,
    });
  }

  const zoneReports = Object.values(zones);
  const summary = {
    zones: normalizedZoneIds.length,
    zoneErrorCount: zoneErrors.length,
    environmentChecked: zoneReports.reduce(
      (total, zone) => total + (zone.environment.checked ?? 0),
      0,
    ),
    environmentUnresolved: zoneReports.reduce(
      (total, zone) => total + (zone.environment.unresolvedCount ?? 0),
      0,
    ),
    bridgeRelated: zoneReports.reduce(
      (total, zone) => total + (zone.environment.bridgeRelatedCount ?? 0),
      0,
    ),
    bridgeCandidates: zoneReports.reduce(
      (total, zone) => total + (zone.environment.bridgeCandidateCount ?? 0),
      0,
    ),
    environmentFloatingCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.environment.supportFloatingCandidateCount ?? 0)
      ),
      0,
    ),
    environmentPenetrationCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.environment.terrainPenetrationCandidateCount ?? 0)
      ),
      0,
    ),
    environmentBoundsOverlapCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.environment.boundsOverlapCandidateCount ?? 0)
      ),
      0,
    ),
    environmentBoundsOverlapNearFocusCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.environment.boundsOverlapNearFocusCount ?? 0)
      ),
      0,
    ),
    npcGroupsCompared: zoneReports.reduce(
      (total, zone) => total + (zone.npcs.compared ?? 0),
      0,
    ),
    npcActiveGroups: zoneReports.reduce(
      (total, zone) => total + (zone.npcs.activeCompared ?? 0),
      0,
    ),
    npcOver10: zoneReports.reduce(
      (total, zone) => total + (zone.npcs.over10 ?? 0),
      0,
    ),
    patrolPaths: zoneReports.reduce(
      (total, zone) => total + (zone.patrols.pathCount ?? 0),
      0,
    ),
    patrolNodes: zoneReports.reduce(
      (total, zone) => total + (zone.patrols.nodeCount ?? 0),
      0,
    ),
    patrolOver10: zoneReports.reduce(
      (total, zone) => total + (zone.patrols.over10 ?? 0),
      0,
    ),
    waterNifs: zoneReports.reduce(
      (total, zone) => total + (zone.water.nifCount ?? 0),
      0,
    ),
    waterShapes: zoneReports.reduce(
      (total, zone) => total + (zone.water.shapeCount ?? 0),
      0,
    ),
    waterSampledVertices: zoneReports.reduce(
      (total, zone) => total + (zone.water.sampledVertexCount ?? 0),
      0,
    ),
    waterTerrainIntersectionCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.water.terrainIntersectionCandidateCount ?? 0)
      ),
      0,
    ),
    waterTerrainPenetrationCandidates: zoneReports.reduce(
      (total, zone) => (
        total + (zone.water.terrainPenetrationCandidateCount ?? 0)
      ),
      0,
    ),
    zoneErrors,
  };

  return {
    schema: SCENE_GROUNDING_QA_SCHEMA,
    generatedAt,
    status: SCENE_GROUNDING_QA_STATUS,
    evidence: SCENE_GROUNDING_EVIDENCE,
    source: {
      environment: 'imports/gayax-environment.json',
      terrain: 'imports/gayax-terrain.json',
      spawns: 'imports/gayax-content.json',
      patrols: 'imports/gayax-patrol-nodes.json',
      water: 'imports/gayax-water-assets.json + source/nif/wNNN.nif',
    },
    query: {
      zones: normalizedZoneIds,
      focus: normalizedFocus,
      radius: safeRadius,
      detail: Boolean(detail),
      gapThreshold: safeThreshold,
      npcOutlierThreshold: safeNpcThreshold,
      patrolOutlierThreshold: safePatrolThreshold,
      waterTolerance: safeWaterTolerance,
      supportBandFraction: safeBandFraction,
      boundsOverlapTolerance: safeOverlapTolerance,
      limit: safeLimit,
    },
    summary,
    zones,
  };
}

export default {
  SCENE_GROUNDING_QA_SCHEMA,
  SCENE_GROUNDING_QA_STATUS,
  SCENE_GROUNDING_EVIDENCE,
  SCENE_GROUNDING_RULE,
  SCENE_GROUNDING_BOUNDS_OVERLAP_RULE,
  SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  WATER_TERRAIN_INTERSECTION_RULE,
  auditEnvironmentGrounding,
  auditNpcGrounding,
  auditPatrolGrounding,
  auditWaterTerrainIntersection,
  buildSceneGroundingReport,
  buildWorldFootprint,
  classifySceneAsset,
  normalizeFocus,
  sampleTerrainAtInstance,
  transformModelPointToWorld,
  worldBoundsFromMesh,
};
