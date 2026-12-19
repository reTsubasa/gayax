import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  RF_W049_ACTIVE_ZONE_IDS,
  RF_W049_ALIAS_MAP,
  RF_W049_CANONICAL_SCENE_IDS,
  RF_W049_INTERIOR_ZONE_IDS,
  RF_W049_OUTDOOR_ZONE_IDS,
  RF_W049_REPO_ROOT,
  RF_W049_SERVER_TERRAIN_MISSING_IDS,
  RF_W049_SERVER_TERRAIN_PRESENT_IDS,
} from './rf-w049-active-zone-grounding-contract.js';

export const RF_W057_SCHEMA =
  'gayax-rf-w057-all-zone-building-grounding-qa-v1';
export const RF_W057_WORK_ITEM = 'RF-W057';
export const RF_W057_EVIDENCE_GRADE = 'C';
export const RF_W057_GAP_THRESHOLD_METERS = 3;
export const RF_W057_OVERLAP_TOLERANCE_METERS = 0.5;
export const RF_W057_INTERIOR_WORLD_SCALE = 0.05;
export const RF_W057_INTERIOR_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const RF_W057_INTERIOR_AXIS_SIGNS = Object.freeze([1, 1, -1]);
export const RF_W057_KNOWN_TOB_TYPES = Object.freeze([0, 1, 2, 3, 4, 6, 7]);
export const RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/rf-w057-all-zone-building-grounding/report.json';

export const RF_W057_ACTIVE_ZONE_IDS = Object.freeze([
  ...RF_W049_ACTIVE_ZONE_IDS,
]);
export const RF_W057_OUTDOOR_ZONE_IDS = Object.freeze([
  ...RF_W049_OUTDOOR_ZONE_IDS,
]);
export const RF_W057_INTERIOR_ZONE_IDS = Object.freeze([
  ...RF_W049_INTERIOR_ZONE_IDS,
]);
export const RF_W057_CANONICAL_SCENE_IDS = Object.freeze([
  ...RF_W049_CANONICAL_SCENE_IDS,
]);
export const RF_W057_ALIAS_MAP = Object.freeze({
  ...RF_W049_ALIAS_MAP,
});
export const RF_W057_SERVER_TERRAIN_PRESENT_IDS = Object.freeze([
  ...RF_W049_SERVER_TERRAIN_PRESENT_IDS,
]);
export const RF_W057_SERVER_TERRAIN_MISSING_IDS = Object.freeze([
  ...RF_W049_SERVER_TERRAIN_MISSING_IDS,
]);

export const RF_W057_DEFAULT_INPUT_PATHS_RELATIVE = Object.freeze({
  e144CoverageMatrix:
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/'
    + 'active-interior-coverage-matrix.json',
  e144GroundingMatrix:
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/'
    + 'grounding-candidate-matrix.json',
  e162Matrix:
    'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/'
    + 'grounding-reconciliation-matrix.json',
});

export const RF_W057_EXPECTED_SCHEMAS = Object.freeze({
  outdoorReport: 'gayax-building-grounding-qa-v2',
  e162Matrix: 'gayax.e162.grounding-reconciliation-matrix.v1',
  e144CoverageMatrix: 'gayax.e144.active-interior-coverage-matrix.v1',
  e144GroundingMatrix: 'gayax.e144.grounding-candidate-matrix.v1',
});

export const RF_W057_EVIDENCE_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  evidenceGrade: RF_W057_EVIDENCE_GRADE,
  originalParityClaimed: false,
  visiblePenetrationConfirmed: false,
  productChangesApplied: false,
  outdoorRule:
    'Outdoor rows recompute the existing lowest-height-band mesh-vertex '
    + 'grounding rule and independent world-AABB overlap screening against '
    + 'authoritative server terrain.',
  interiorRule:
    'Interior rows verify canonical model resources, transforms, TOB layout '
    + 'records and footprint AABBs; terrain-present zones additionally compare '
    + 'TOB anchor elevation with bilinear server terrain using a 3m threshold.',
  interiorSupportBandRule:
    'Interior uneven-support is unavailable because no authoritative interior '
    + 'mesh support-band rule exists; it is never inferred from outdoor rules.',
  overlapRule:
    'Footprint and world-AABB overlaps are C-level screening candidates, not '
    + 'triangle intersection or visible-defect proof.',
});

export const RF_W057_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only',
  passExitCode: 0,
  candidateFailExitCode: 1,
  inputErrorExitCode: 2,
  onMissingInput:
    'exit 2 before writing; preserve any existing report',
  onMissingTerrain:
    'FAIL the zone with blocker server-terrain-missing; never substitute zero '
    + 'or report terrain comparison as PASS',
  onMissingAssetOrTob:
    'FAIL interior asset integrity and the affected zone; never infer valid '
    + 'resources or zero TOB records',
  onMissingMatrix:
    'FAIL input integrity and reconciliation; CLI input loading exits 2',
  onOwnershipMismatch:
    'FAIL E162/E144 reconciliation and the affected zone',
  onCandidates:
    'preserve placement and geometry; require original-render or runtime '
    + 'adjudication before any product change',
  productMutationAllowed: false,
});

const OUTDOOR_TRIGGER_KEYS = Object.freeze([
  'supportFloating',
  'terrainPenetration',
  'unevenSupport',
  'bridgeCandidate',
]);
const KNOWN_TOB_TYPE_SET = new Set(RF_W057_KNOWN_TOB_TYPES);
const OUTDOOR_ZONE_SET = new Set(RF_W057_OUTDOOR_ZONE_IDS);
const ACTIVE_ZONE_SET = new Set(RF_W057_ACTIVE_ZONE_IDS);
const INTERIOR_ZONE_SET = new Set(RF_W057_INTERIOR_ZONE_IDS);
const CANONICAL_SCENE_SET = new Set(RF_W057_CANONICAL_SCENE_IDS);

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 6) {
  const numeric = finiteNumber(value);
  return numeric === null ? null : round(numeric, digits);
}

function compareZoneIds(left, right) {
  return Number(left) - Number(right)
    || String(left).localeCompare(String(right), 'en');
}

function sortedZoneIds(values) {
  return [...new Set(values.map((value) => String(value)))].sort(compareZoneIds);
}

function uniqueSorted(values) {
  return [...new Set(values)].sort();
}

function sortedObject(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => String(left).localeCompare(String(right))),
  );
}

function countBy(values, keyResolver = (value) => String(value)) {
  const counts = new Map();
  for (const value of values) {
    if (value === null || value === undefined) continue;
    const key = String(keyResolver(value));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return sortedObject(counts.entries());
}

function numericSummary(values, digits = 6) {
  if (!values.length) {
    return {
      count: 0,
      min: null,
      median: null,
      mean: null,
      max: null,
      above3: 0,
      above10: 0,
    };
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
  return {
    count: values.length,
    min: round(sorted[0], digits),
    median: round(median, digits),
    mean: round(
      values.reduce((sum, value) => sum + value, 0) / values.length,
      digits,
    ),
    max: round(sorted[sorted.length - 1], digits),
    above3: values.filter((value) => value > RF_W057_GAP_THRESHOLD_METERS).length,
    above10: values.filter((value) => value > 10).length,
  };
}

function signedNumericSummary(values, digits = 6) {
  const absoluteValues = values.map((value) => Math.abs(value));
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const median = !sorted.length
    ? null
    : sorted.length % 2 === 1
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  return {
    ...numericSummary(absoluteValues, digits),
    signedMin: sorted.length ? round(sorted[0], digits) : null,
    signedMedian: median === null ? null : round(median, digits),
    signedMax: sorted.length
      ? round(sorted[sorted.length - 1], digits)
      : null,
    floatingOver3: values.filter(
      (value) => value > RF_W057_GAP_THRESHOLD_METERS,
    ).length,
    penetrationBelowMinus3: values.filter(
      (value) => value < -RF_W057_GAP_THRESHOLD_METERS,
    ).length,
  };
}

function nullableApproxEqual(actual, expected, tolerance = 1e-5) {
  if (actual === null && expected === null) return true;
  if (actual === undefined && expected === null) return true;
  if (actual === null || expected === null) return false;
  const left = finiteNumber(actual);
  const right = finiteNumber(expected);
  if (left === null || right === null) return false;
  return Math.abs(left - right) <= tolerance;
}

function approximateEqual(actual, expected, tolerance = 1e-5) {
  return nullableApproxEqual(actual, expected, tolerance);
}

function arraysApproxEqual(actual, expected, tolerance = 1e-5) {
  if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
  if (actual.length !== expected.length) return false;
  return actual.every(
    (value, index) => approximateEqual(value, expected[index], tolerance),
  );
}

function objectCountsApproxEqual(actual, expected, tolerance = 1e-5) {
  if (!actual || typeof actual !== 'object') return false;
  if (!expected || typeof expected !== 'object') return false;
  const actualKeys = Object.keys(actual).sort();
  const expectedKeys = Object.keys(expected).sort();
  if (actualKeys.join('|') !== expectedKeys.join('|')) return false;
  return actualKeys.every(
    (key) => approximateEqual(actual[key], expected[key], tolerance),
  );
}

function validBounds(bounds) {
  return Boolean(
    bounds
    && Array.isArray(bounds.min)
    && bounds.min.length === 3
    && Array.isArray(bounds.max)
    && bounds.max.length === 3
    && bounds.min.every((value) => finiteNumber(value) !== null)
    && bounds.max.every((value) => finiteNumber(value) !== null)
    && bounds.min.every((value, index) => value <= bounds.max[index]),
  );
}

function normalizeBounds(bounds) {
  if (!validBounds(bounds)) return null;
  const min = bounds.min.map((value) => Number(value));
  const max = bounds.max.map((value) => Number(value));
  return {
    min,
    max,
    size: max.map((value, index) => value - min[index]),
  };
}

function validServer(server) {
  const bounds = server?.bounds;
  const origin = server?.origin;
  return Boolean(
    bounds
    && finiteNumber(bounds.minX) !== null
    && finiteNumber(bounds.minY) !== null
    && finiteNumber(bounds.maxX) !== null
    && finiteNumber(bounds.maxY) !== null
    && origin
    && finiteNumber(origin.x) !== null
    && finiteNumber(origin.y) !== null
    && finiteNumber(origin.z) !== null,
  );
}

export function recomputeInteriorSceneTransform({
  bounds,
  server,
  worldWidth,
  worldHeight,
} = {}) {
  const sourceBounds = normalizeBounds(bounds);
  if (!sourceBounds || !validServer(server)) return null;
  const serverBounds = server.bounds;
  const serverOrigin = server.origin;
  const scale = RF_W057_INTERIOR_WORLD_SCALE;
  const translation = {
    x: -Number(serverBounds.minX),
    y: -Number(serverOrigin.z),
    z: -Number(serverBounds.minY),
  };
  const mappedBounds = {
    min: [
      sourceBounds.min[0] * scale + translation.x,
      sourceBounds.min[1] * scale + translation.y,
      -sourceBounds.max[2] * scale + translation.z,
    ],
    max: [
      sourceBounds.max[0] * scale + translation.x,
      sourceBounds.max[1] * scale + translation.y,
      -sourceBounds.min[2] * scale + translation.z,
    ],
  };
  mappedBounds.size = mappedBounds.max.map(
    (value, index) => value - mappedBounds.min[index],
  );
  const width = finiteNumber(worldWidth)
    ?? finiteNumber(serverBounds.width)
    ?? (Number(serverBounds.maxX) - Number(serverBounds.minX));
  const height = finiteNumber(worldHeight)
    ?? finiteNumber(serverBounds.height)
    ?? (Number(serverBounds.maxY) - Number(serverBounds.minY));
  const xBounds = { min: 0, max: width };
  const zBounds = { min: 0, max: height };
  return {
    scale,
    sourceToWorldRatio: RF_W057_INTERIOR_CLIENT_UNITS_PER_WORLD_UNIT,
    axisSigns: [...RF_W057_INTERIOR_AXIS_SIGNS],
    reflectionAxis: 'z',
    determinantSign: -1,
    yawRadians: 0,
    translation,
    mappedBounds,
    boundsOverflow: {
      minX: Math.max(0, xBounds.min - mappedBounds.min[0]),
      maxX: Math.max(0, mappedBounds.max[0] - xBounds.max),
      minZ: Math.max(0, zBounds.min - mappedBounds.min[2]),
      maxZ: Math.max(0, mappedBounds.max[2] - zBounds.max),
    },
  };
}

export function computeInteriorFootprintAudit({
  validRecords = [],
  mappedBounds,
  translation = { x: 0, z: 0 },
  zoneId = 'audit',
  overlapToleranceMeters = RF_W057_OVERLAP_TOLERANCE_METERS,
  worldScale = RF_W057_INTERIOR_WORLD_SCALE,
} = {}) {
  const normalizedBounds = normalizeBounds(mappedBounds);
  if (!normalizedBounds) {
    return {
      valid: false,
      failureCode: 'mapped-bounds-invalid',
      footprints: [],
      overlaps: [],
      overflows: [],
    };
  }
  if (worldScale !== RF_W057_INTERIOR_WORLD_SCALE) {
    return {
      valid: false,
      failureCode: 'world-scale-unsupported',
      footprints: [],
      overlaps: [],
      overflows: [],
      invalidRadiusRecords: [],
    };
  }
  const artifacts = buildFootprintArtifacts({
    zoneId,
    validRecords,
    renderedBounds: normalizedBounds,
    translation: {
      x: Number(translation?.x ?? 0),
      z: Number(translation?.z ?? 0),
    },
    overlapToleranceMeters,
  });
  return {
    valid: true,
    ...artifacts,
  };
}

function buildFootprintArtifacts({
  zoneId,
  validRecords,
  renderedBounds,
  translation,
  overlapToleranceMeters = RF_W057_OVERLAP_TOLERANCE_METERS,
} = {}) {
  const footprints = [];
  const invalidRadiusRecords = [];
  for (const record of validRecords) {
    const fields = record.fields;
    const radius = Math.abs(Number(fields.boundExtent))
      * RF_W057_INTERIOR_WORLD_SCALE;
    if (!Number.isFinite(radius)) {
      invalidRadiusRecords.push({
        zoneId,
        recordIndex: record.index,
        type: record.type,
        id: record.id,
      });
      continue;
    }
    const renderedX = Number(fields.clientWorldX)
      * RF_W057_INTERIOR_WORLD_SCALE
      + translation.x;
    const renderedZ = Number(fields.clientWorldY)
      * RF_W057_INTERIOR_WORLD_SCALE
      + translation.z;
    footprints.push({
      record,
      renderedX,
      renderedZ,
      radius,
    });
  }
  const overflows = [];
  const overlaps = [];
  for (const footprint of footprints) {
    const minX = footprint.renderedX - footprint.radius;
    const maxX = footprint.renderedX + footprint.radius;
    const minZ = footprint.renderedZ - footprint.radius;
    const maxZ = footprint.renderedZ + footprint.radius;
    const outside = (
      minX < renderedBounds.min[0]
      || maxX > renderedBounds.max[0]
      || minZ < renderedBounds.min[2]
      || maxZ > renderedBounds.max[2]
    );
    if (!outside) continue;
    overflows.push({
      zoneId,
      recordIndex: footprint.record.index,
      type: footprint.record.type,
      id: footprint.record.id,
      radius: round(footprint.radius),
      center: {
        x: round(footprint.renderedX),
        z: round(footprint.renderedZ),
      },
      footprint: {
        minX: round(minX),
        maxX: round(maxX),
        minZ: round(minZ),
        maxZ: round(maxZ),
      },
      outOfBoundsDistance: {
        minX: round(Math.max(0, renderedBounds.min[0] - minX)),
        maxX: round(Math.max(0, maxX - renderedBounds.max[0])),
        minZ: round(Math.max(0, renderedBounds.min[2] - minZ)),
        maxZ: round(Math.max(0, maxZ - renderedBounds.max[2])),
      },
      classification: 'footprint-outside-presentation-mapped-bounds',
      evidenceGrade: RF_W057_EVIDENCE_GRADE,
    });
  }
  let pairIndex = 0;
  for (let leftIndex = 0; leftIndex < footprints.length; leftIndex += 1) {
    const left = footprints[leftIndex];
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < footprints.length;
      rightIndex += 1
    ) {
      const right = footprints[rightIndex];
      const deltaX = Math.abs(left.renderedX - right.renderedX);
      const deltaZ = Math.abs(left.renderedZ - right.renderedZ);
      const threshold = left.radius + right.radius - overlapToleranceMeters;
      if (deltaX > threshold || deltaZ > threshold) continue;
      const typePair = [left.record.type, right.record.type]
        .sort((first, second) => first - second)
        .join('|');
      overlaps.push({
        domain: 'interior',
        zoneId,
        pairIndex,
        pairId: `${zoneId}:${left.record.index}:${right.record.index}`,
        first: {
          recordIndex: left.record.index,
          type: left.record.type,
          id: left.record.id,
        },
        second: {
          recordIndex: right.record.index,
          type: right.record.type,
          id: right.record.id,
        },
        typePair,
        deltaX: round(deltaX),
        deltaZ: round(deltaZ),
        threshold: round(threshold),
        centerDistance: round(Math.hypot(deltaX, deltaZ)),
        classification: 'rendered-footprint-aabb-overlap-candidate',
        evidenceGrade: RF_W057_EVIDENCE_GRADE,
      });
      pairIndex += 1;
    }
  }
  return {
    footprints,
    overlaps,
    overflows,
    invalidRadiusRecords,
  };
}

function makeIssueCollector() {
  const codes = new Set();
  const zoneIds = new Set();
  const details = [];
  let total = 0;
  return {
    add(code, detail = null) {
      total += 1;
      codes.add(code);
      if (detail?.zoneId) zoneIds.add(String(detail.zoneId));
      if (details.length < 100) details.push({ code, ...(detail ?? {}) });
    },
    merge(other) {
      if (!other) return;
      total += other.total;
      for (const code of other.codes ?? []) codes.add(code);
      for (const zoneId of other.zoneIds ?? []) zoneIds.add(zoneId);
      for (const detail of other.details ?? []) {
        if (details.length < 100) details.push(detail);
      }
    },
    get codes() {
      return [...codes].sort();
    },
    get zoneIds() {
      return [...zoneIds].sort(compareZoneIds);
    },
    get details() {
      return details;
    },
    get total() {
      return total;
    },
  };
}

function makeZoneFailureMap() {
  const state = new Map();
  const ensure = (zoneId) => {
    const normalized = String(zoneId);
    if (!state.has(normalized)) state.set(normalized, makeIssueCollector());
    return state.get(normalized);
  };
  return {
    add(zoneId, code, detail = null) {
      if (!zoneId) return;
      ensure(zoneId).add(code, detail);
    },
    get(zoneId) {
      return ensure(zoneId);
    },
    has(zoneId) {
      return state.has(String(zoneId)) && state.get(zoneId).total > 0;
    },
    entries() {
      return state.entries();
    },
  };
}

function checkSummary(id, collector, extra = {}) {
  return {
    status: collector.total === 0 ? 'PASS' : 'FAIL',
    failureCodes: collector.codes,
    totalFailureCount: collector.total,
    failures: collector.details,
    ...extra,
  };
}

function readJsonFailClosed(filePath, label) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    const error = new Error(`${label} not found: ${resolved}`);
    error.code = 'RF_W057_INPUT_ERROR';
    throw error;
  }
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch (cause) {
    const error = new Error(`${label} cannot be read: ${resolved}`);
    error.code = 'RF_W057_INPUT_ERROR';
    error.cause = cause;
    throw error;
  }
  if (!stat.isFile()) {
    const error = new Error(`${label} is not a regular file: ${resolved}`);
    error.code = 'RF_W057_INPUT_ERROR';
    throw error;
  }
  const buffer = fs.readFileSync(resolved);
  let parsed;
  try {
    parsed = JSON.parse(buffer.toString('utf8'));
  } catch (cause) {
    const error = new Error(`${label} is not valid JSON: ${resolved}`);
    error.code = 'RF_W057_INPUT_ERROR';
    error.cause = cause;
    throw error;
  }
  return {
    value: parsed,
    identity: {
      bytes: buffer.length,
      sha256: createHash('sha256').update(buffer).digest('hex'),
    },
  };
}

function logicalPath(filePath, repoRoot = RF_W049_REPO_ROOT) {
  return path.relative(repoRoot, path.resolve(filePath)).replaceAll('\\', '/');
}

function inputError(message, details = {}) {
  const error = new Error(message);
  error.code = 'RF_W057_INPUT_ERROR';
  error.details = details;
  return error;
}

function projectCanonicalModelView({
  zoneId,
  manifestEntry,
  sceneAsset,
  model,
  bytes,
  sha256,
}) {
  const lods = Array.isArray(model?.lods) ? model.lods : null;
  if (!lods) {
    throw inputError(`canonical model missing lods for z${zoneId}`);
  }
  const actualPrimitiveCount = lods.reduce(
    (total, lod) => total + (Array.isArray(lod?.primitives)
      ? lod.primitives.length
      : 0),
    0,
  );
  return {
    zoneId,
    manifestEntry,
    sceneAsset: {
      filePath: sceneAsset.filePath ?? null,
      bytes: sceneAsset.bytes ?? bytes,
    },
    model: {
      bounds: model.bounds ?? null,
      summary: model.summary ?? null,
      lodCount: lods.length,
      actualPrimitiveCount,
    },
    bytes,
    sha256,
  };
}

export async function loadLiveRfW057Inputs({
  paths = {},
  repoRoot = RF_W049_REPO_ROOT,
  webRoot = null,
  generatedAt = null,
} = {}) {
  const resolvedWebRoot = path.resolve(
    webRoot ?? path.join(repoRoot, 'gayax-web'),
  );
  const resolvedPaths = {
    e144CoverageMatrix: path.resolve(
      paths.e144CoverageMatrix
      ?? path.join(
        repoRoot,
        RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e144CoverageMatrix,
      ),
    ),
    e144GroundingMatrix: path.resolve(
      paths.e144GroundingMatrix
      ?? path.join(
        repoRoot,
        RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e144GroundingMatrix,
      ),
    ),
    e162Matrix: path.resolve(
      paths.e162Matrix
      ?? path.join(
        repoRoot,
        RF_W057_DEFAULT_INPUT_PATHS_RELATIVE.e162Matrix,
      ),
    ),
  };
  const e144CoverageRead = readJsonFailClosed(
    resolvedPaths.e144CoverageMatrix,
    'E144 coverage matrix',
  );
  const e144GroundingRead = readJsonFailClosed(
    resolvedPaths.e144GroundingMatrix,
    'E144 grounding matrix',
  );
  const e162Read = readJsonFailClosed(
    resolvedPaths.e162Matrix,
    'E162 matrix',
  );

  const moduleUrl = (relativePath) => pathToFileURL(
    path.join(resolvedWebRoot, relativePath),
  ).href;
  let modules;
  try {
    modules = await Promise.all([
      import(moduleUrl('src/building-grounding-qa.js')),
      import(moduleUrl('src/worlds.js')),
      import(moduleUrl('src/etc-zone-assets.js')),
      import(moduleUrl('public/etc-zone-identity.js')),
      import(moduleUrl('src/terrain.js')),
      import(moduleUrl('src/terrain-height.js')),
      import(moduleUrl('src/client-map-format.js')),
    ]);
  } catch (cause) {
    throw inputError('required live QA modules could not be loaded', {
      cause: cause?.message ?? String(cause),
    });
  }
  const [
    buildingGroundingModule,
    worldsModule,
    etcZoneAssetsModule,
    etcZoneIdentityModule,
    terrainModule,
    terrainHeightModule,
    clientMapFormatModule,
  ] = modules;

  const requiredFunctions = [
    ['buildBuildingGroundingReport', buildingGroundingModule],
    ['validateBuildingGroundingReport', buildingGroundingModule],
    ['getEtcZoneAssetManifest', etcZoneAssetsModule],
    ['getEtcZoneScene', etcZoneAssetsModule],
    ['getEtcZoneSceneIdentity', etcZoneIdentityModule],
    ['getTerrain', terrainModule],
    ['getTerrainHeightSampler', terrainHeightModule],
    ['parseClientTob', clientMapFormatModule],
  ];
  for (const [name, module] of requiredFunctions) {
    if (typeof module?.[name] !== 'function') {
      throw inputError(`required module function missing: ${name}`);
    }
  }

  const outdoorReport = buildingGroundingModule.buildBuildingGroundingReport({
    zoneIds: RF_W057_OUTDOOR_ZONE_IDS,
  });
  const outdoorValidation = (
    buildingGroundingModule.validateBuildingGroundingReport(outdoorReport)
  );
  if (outdoorValidation?.valid !== true) {
    throw inputError('outdoor building grounding report failed validation', {
      failures: outdoorValidation?.failures ?? [],
    });
  }

  const manifest = etcZoneAssetsModule.getEtcZoneAssetManifest();
  if (!manifest || !Array.isArray(manifest.zones)) {
    throw inputError('canonical zone asset manifest missing or malformed');
  }
  const manifestByZone = new Map(
    manifest.zones.map((entry) => [String(entry.zoneId), entry]),
  );
  const canonicalModels = {};
  for (const zoneId of RF_W057_CANONICAL_SCENE_IDS) {
    const manifestEntry = manifestByZone.get(zoneId) ?? null;
    if (!manifestEntry) {
      throw inputError(`canonical model manifest entry missing: z${zoneId}`);
    }
    const sceneAsset = etcZoneAssetsModule.getEtcZoneScene(zoneId);
    if (!sceneAsset?.filePath) {
      throw inputError(`canonical model file missing: z${zoneId}`);
    }
    const buffer = fs.readFileSync(sceneAsset.filePath);
    const digest = createHash('sha256').update(buffer).digest('hex');
    if (
      Number.isInteger(manifestEntry.bytes)
      && buffer.length !== manifestEntry.bytes
    ) {
      throw inputError(`canonical model byte size mismatch: z${zoneId}`, {
        expected: manifestEntry.bytes,
        actual: buffer.length,
      });
    }
    if (
      typeof manifestEntry.sha256 === 'string'
      && manifestEntry.sha256.length > 0
      && digest !== manifestEntry.sha256
    ) {
      throw inputError(`canonical model sha256 mismatch: z${zoneId}`, {
        expected: manifestEntry.sha256,
        actual: digest,
      });
    }
    let model;
    try {
      model = JSON.parse(buffer.toString('utf8'));
    } catch (cause) {
      throw inputError(`canonical model JSON invalid: z${zoneId}`, {
        cause: cause?.message ?? String(cause),
      });
    }
    canonicalModels[zoneId] = projectCanonicalModelView({
      zoneId,
      manifestEntry,
      sceneAsset,
      model,
      bytes: buffer.length,
      sha256: digest,
    });
  }

  const worlds = {};
  const terrains = {};
  const terrainSamplers = {};
  for (const zoneId of RF_W057_INTERIOR_ZONE_IDS) {
    const world = worldsModule.WORLDS?.get?.(zoneId) ?? null;
    if (!world) {
      throw inputError(`interior world missing: ${zoneId}`);
    }
    const scene = world.interiorScene;
    if (!scene) {
      throw inputError(`interior scene missing: ${zoneId}`);
    }
    const identity = etcZoneIdentityModule.getEtcZoneSceneIdentity(zoneId);
    if (!identity) {
      throw inputError(`interior identity missing: ${zoneId}`);
    }
    worlds[zoneId] = {
      zoneId,
      width: world.width,
      height: world.height,
      server: {
        bounds: {
          minX: world.original?.server?.bounds?.minX,
          minY: world.original?.server?.bounds?.minY,
          maxX: world.original?.server?.bounds?.maxX,
          maxY: world.original?.server?.bounds?.maxY,
          width: world.original?.server?.bounds?.width,
          height: world.original?.server?.bounds?.height,
        },
        origin: {
          x: world.original?.server?.origin?.x,
          y: world.original?.server?.origin?.y,
          z: world.original?.server?.origin?.z,
        },
      },
      identity: {
        assetZoneId: identity.assetZoneId,
        isAlias: identity.isAlias,
      },
      interiorScene: {
        logicalZoneId: scene.logicalZoneId,
        assetZoneId: scene.assetZoneId,
        modelId: scene.modelId,
        transform: scene.transform
          ? {
            scale: scene.transform.scale,
            axisSigns: scene.transform.axisSigns,
            translation: scene.transform.translation,
          }
          : null,
        mappedBounds: scene.mappedBounds,
        boundsOverflow: scene.boundsOverflow,
      },
    };
    const terrain = terrainModule.getTerrain(zoneId);
    const present = Boolean(terrain);
    let sampler = null;
    if (present) {
      sampler = terrainHeightModule.getTerrainHeightSampler(terrain);
      if (!sampler || typeof sampler.sample !== 'function') {
        throw inputError(`interior terrain sampler missing: ${zoneId}`);
      }
    }
    terrains[zoneId] = {
      present,
      id: terrain?.id ?? null,
      source: terrain?.source ?? null,
      width: terrain?.width ?? null,
      height: terrain?.height ?? null,
      mapWidth: terrain?.mapWidth ?? null,
      mapHeight: terrain?.mapHeight ?? null,
    };
    terrainSamplers[zoneId] = sampler;
  }

  const tobs = {};
  for (const zoneId of RF_W057_CANONICAL_SCENE_IDS) {
    const tobPath = path.join(
      resolvedWebRoot,
      'imports',
      'gayax-client',
      'map',
      'tob',
      `z${zoneId}.tob`,
    );
    if (!fs.existsSync(tobPath)) {
      throw inputError(`canonical TOB missing: z${zoneId}`);
    }
    const buffer = fs.readFileSync(tobPath);
    let parsed;
    try {
      parsed = clientMapFormatModule.parseClientTob(buffer);
    } catch (cause) {
      throw inputError(`canonical TOB parse failed: z${zoneId}`, {
        cause: cause?.message ?? String(cause),
      });
    }
    if (parsed?.kind !== 'records' || parsed.recordBytes !== 32) {
      throw inputError(`canonical TOB format unsupported: z${zoneId}`, {
        kind: parsed?.kind ?? null,
        recordBytes: parsed?.recordBytes ?? null,
      });
    }
    tobs[zoneId] = {
      bytes: buffer.length,
      sha256: createHash('sha256').update(buffer).digest('hex'),
      recordBytes: parsed.recordBytes,
      records: parsed.records,
    };
  }

  return {
    generatedAt,
    e162Matrix: e162Read.value,
    e144CoverageMatrix: e144CoverageRead.value,
    e144GroundingMatrix: e144GroundingRead.value,
    outdoorReport,
    interiorInputs: {
      manifest,
      canonicalModels,
      worlds,
      terrains,
      terrainSamplers,
      tobs,
    },
    inputMetadata: {
      e162Matrix: {
        logicalPath: logicalPath(resolvedPaths.e162Matrix, repoRoot),
        ...e162Read.identity,
      },
      e144CoverageMatrix: {
        logicalPath: logicalPath(
          resolvedPaths.e144CoverageMatrix,
          repoRoot,
        ),
        ...e144CoverageRead.identity,
      },
      e144GroundingMatrix: {
        logicalPath: logicalPath(
          resolvedPaths.e144GroundingMatrix,
          repoRoot,
        ),
        ...e144GroundingRead.identity,
      },
      outdoorReport: {
        evaluator: 'buildBuildingGroundingReport()',
        schema: outdoorReport.schema,
        validated: true,
      },
    },
  };
}

function compareTransformFields(actual, expected) {
  const mismatches = [];
  if (!actual || typeof actual !== 'object') {
    return ['missing'];
  }
  if (!approximateEqual(actual.scale, expected.scale, 1e-9)) {
    mismatches.push('scale');
  }
  if (
    !Array.isArray(actual.axisSigns)
    || actual.axisSigns.length !== expected.axisSigns.length
    || actual.axisSigns.some(
      (value, index) => Number(value) !== expected.axisSigns[index],
    )
  ) {
    mismatches.push('axisSigns');
  }
  for (const axis of ['x', 'y', 'z']) {
    if (!approximateEqual(
      actual.translation?.[axis],
      expected.translation[axis],
    )) {
      mismatches.push(`translation.${axis}`);
    }
  }
  const actualBounds = normalizeBounds(actual.mappedBounds);
  if (!actualBounds) {
    mismatches.push('mappedBounds');
  } else {
    for (const side of ['min', 'max']) {
      if (!arraysApproxEqual(actualBounds[side], expected.mappedBounds[side])) {
        mismatches.push(`mappedBounds.${side}`);
      }
    }
  }
  if (actual.boundsOverflow && typeof actual.boundsOverflow === 'object') {
    for (const key of ['minX', 'maxX', 'minZ', 'maxZ']) {
      if (!approximateEqual(
        actual.boundsOverflow[key],
        expected.boundsOverflow[key],
      )) {
        mismatches.push(`boundsOverflow.${key}`);
      }
    }
  }
  return mismatches;
}

function projectOutdoorCandidates(candidates = [], failureByZone) {
  const result = [];
  const seen = new Set();
  for (const candidate of candidates) {
    const instanceId = String(candidate?.instanceId ?? '');
    const zoneId = String(candidate?.zoneId ?? '');
    if (!instanceId) {
      failureByZone.add(zoneId || null, 'outdoor-candidate-instance-id-missing');
      continue;
    }
    if (seen.has(instanceId)) {
      failureByZone.add(zoneId, 'outdoor-candidate-duplicate', { instanceId });
    }
    seen.add(instanceId);
    const triggers = candidate?.triggers ?? {};
    if (
      OUTDOOR_TRIGGER_KEYS.some(
        (key) => typeof triggers[key] !== 'boolean',
      )
    ) {
      failureByZone.add(zoneId, 'outdoor-candidate-triggers-invalid', {
        instanceId,
      });
    }
    result.push({
      domain: 'outdoor',
      zoneId,
      instanceId,
      assetId: candidate?.assetId ?? null,
      assetClass: candidate?.assetClass ?? null,
      kind: candidate?.kind ?? null,
      sourceZoneId: candidate?.sourceZoneId ?? null,
      sourceFile:
        candidate?.triage?.originalEvidence?.sourceFile
        ?? candidate?.sourceFile
        ?? null,
      placementPolicy:
        candidate?.triage?.originalEvidence?.placementPolicy ?? null,
      coordinates: {
        x: roundNullable(candidate?.x),
        y: roundNullable(candidate?.y),
      },
      elevationWorld: roundNullable(candidate?.elevationWorld),
      originTerrainZ: roundNullable(candidate?.originTerrainZ),
      placementBaseY: roundNullable(candidate?.placementBaseY),
      analysisMode: candidate?.analysisMode ?? null,
      meshVertexCount: candidate?.meshVertexCount ?? null,
      supportVertexCount: candidate?.supportVertexCount ?? null,
      supportGapMin: roundNullable(candidate?.supportGapMin),
      supportGapMax: roundNullable(candidate?.supportGapMax),
      supportGapRange: roundNullable(candidate?.supportGapRange),
      penetrationDepthMeters: roundNullable(
        candidate?.penetrationDepthMeters,
      ),
      floatingGapMeters: roundNullable(candidate?.floatingGapMeters),
      severityMeters: roundNullable(candidate?.severityMeters),
      triggers: {
        supportFloating: triggers.supportFloating === true,
        terrainPenetration: triggers.terrainPenetration === true,
        unevenSupport: triggers.unevenSupport === true,
        bridgeCandidate: triggers.bridgeCandidate === true,
      },
      triggerCodes: Array.isArray(candidate?.triggerCodes)
        ? [...candidate.triggerCodes]
        : [],
      evidenceGrade: candidate?.evidenceGrade ?? RF_W057_EVIDENCE_GRADE,
      triage: candidate?.triage
        ? {
          bucket: candidate.triage.bucket ?? null,
          priority: candidate.triage.priority ?? null,
          reasonCodes: Array.isArray(candidate.triage.reasonCodes)
            ? [...candidate.triage.reasonCodes]
            : [],
        }
        : null,
      requiredNextEvidence: Array.isArray(candidate?.triage?.requiredNextEvidence)
        ? [...candidate.triage.requiredNextEvidence]
        : [],
    });
  }
  return result;
}

function projectOutdoorOverlaps(overlaps = [], failureByZone) {
  const result = [];
  const seen = new Set();
  for (const overlap of overlaps) {
    const pairId = String(overlap?.pairId ?? '');
    const zoneId = String(overlap?.zoneId ?? '');
    if (!pairId) {
      failureByZone.add(zoneId || null, 'outdoor-overlap-pair-id-missing');
      continue;
    }
    if (seen.has(pairId)) {
      failureByZone.add(zoneId, 'outdoor-overlap-duplicate', { pairId });
    }
    seen.add(pairId);
    result.push({
      domain: 'outdoor',
      zoneId,
      pairId,
      pairType: overlap?.pairType ?? null,
      left: {
        instanceId: overlap?.left?.instanceId ?? null,
        assetId: overlap?.left?.assetId ?? null,
        assetClass: overlap?.left?.assetClass ?? null,
      },
      right: {
        instanceId: overlap?.right?.instanceId ?? null,
        assetId: overlap?.right?.assetId ?? null,
        assetClass: overlap?.right?.assetClass ?? null,
      },
      overlap: overlap?.overlap
        ? {
          x: roundNullable(overlap.overlap.x),
          y: roundNullable(overlap.overlap.y),
          z: roundNullable(overlap.overlap.z),
          maxAxis: overlap.overlap.maxAxis ?? null,
          maxExtent: roundNullable(overlap.overlap.maxExtent),
          volume: roundNullable(overlap.overlap.volume),
        }
        : null,
      evidenceGrade: overlap?.evidenceGrade ?? RF_W057_EVIDENCE_GRADE,
      triage: overlap?.triage
        ? {
          bucket: overlap.triage.bucket ?? null,
          priority: overlap.triage.priority ?? null,
          reasonCodes: Array.isArray(overlap.triage.reasonCodes)
            ? [...overlap.triage.reasonCodes]
            : [],
        }
        : null,
    });
  }
  return result;
}

function evaluateOutdoor({
  outdoorReport,
  e162Matrix,
  failureByZone,
  issues,
}) {
  const zonesInput = Array.isArray(outdoorReport?.zones)
    ? outdoorReport.zones
    : [];
  const instancesInput = Array.isArray(outdoorReport?.instances)
    ? outdoorReport.instances
    : [];
  const candidatesInput = Array.isArray(outdoorReport?.candidates)
    ? outdoorReport.candidates
    : [];
  const overlapsInput = Array.isArray(outdoorReport?.overlaps)
    ? outdoorReport.overlaps
    : [];
  const zoneById = new Map();
  for (const zone of zonesInput) {
    const zoneId = String(zone?.zoneId ?? '');
    if (!zoneId) {
      issues.add('outdoor-zone-id-missing');
      continue;
    }
    if (zoneById.has(zoneId)) {
      issues.add('outdoor-zone-duplicate', { zoneId });
    }
    zoneById.set(zoneId, zone);
  }
  const expectedSet = new Set(RF_W057_OUTDOOR_ZONE_IDS);
  for (const zoneId of RF_W057_OUTDOOR_ZONE_IDS) {
    if (!zoneById.has(zoneId)) {
      issues.add('outdoor-zone-missing', { zoneId });
      failureByZone.add(zoneId, 'outdoor-zone-missing');
    }
  }
  for (const zoneId of zoneById.keys()) {
    if (!expectedSet.has(zoneId)) {
      issues.add('outdoor-zone-unexpected', { zoneId });
    }
  }

  const instanceById = new Map();
  for (const instance of instancesInput) {
    const instanceId = String(instance?.instanceId ?? '');
    const zoneId = String(instance?.zoneId ?? '');
    if (!instanceId) {
      issues.add('outdoor-instance-id-missing', { zoneId });
      failureByZone.add(zoneId || null, 'outdoor-instance-id-missing');
      continue;
    }
    if (instanceById.has(instanceId)) {
      issues.add('outdoor-instance-duplicate', { instanceId });
      failureByZone.add(zoneId, 'outdoor-instance-duplicate', { instanceId });
    }
    instanceById.set(instanceId, instance);
    const prefix = instanceId.includes(':')
      ? instanceId.slice(0, instanceId.indexOf(':'))
      : null;
    if (!OUTDOOR_ZONE_SET.has(zoneId)) {
      issues.add('outdoor-instance-zone-invalid', { instanceId, zoneId });
      failureByZone.add(zoneId || null, 'outdoor-instance-ownership');
    }
    if (prefix !== zoneId) {
      issues.add('outdoor-instance-ownership-mismatch', {
        instanceId,
        zoneId,
        prefix,
      });
      failureByZone.add(zoneId, 'outdoor-instance-ownership');
    }
    if (!instance.assetId) {
      issues.add('outdoor-instance-asset-missing', { instanceId });
      failureByZone.add(zoneId, 'outdoor-instance-asset-missing');
    }
  }

  const candidates = projectOutdoorCandidates(
    candidatesInput,
    failureByZone,
  );
  const candidateById = new Map();
  for (const candidate of candidates) {
    if (candidateById.has(candidate.instanceId)) {
      failureByZone.add(candidate.zoneId, 'outdoor-candidate-duplicate', {
        instanceId: candidate.instanceId,
      });
    }
    candidateById.set(candidate.instanceId, candidate);
    const instance = instanceById.get(candidate.instanceId) ?? null;
    if (!instance) {
      issues.add('outdoor-candidate-instance-unknown', {
        instanceId: candidate.instanceId,
      });
      failureByZone.add(
        candidate.zoneId || null,
        'outdoor-candidate-instance-ownership',
      );
    } else {
      if (candidate.zoneId !== String(instance.zoneId)) {
        issues.add('outdoor-candidate-zone-mismatch', {
          instanceId: candidate.instanceId,
        });
        failureByZone.add(
          candidate.zoneId || null,
          'outdoor-candidate-instance-ownership',
        );
      }
      if (
        candidate.assetId
        && instance.assetId
        && candidate.assetId !== instance.assetId
      ) {
        issues.add('outdoor-candidate-asset-mismatch', {
          instanceId: candidate.instanceId,
        });
        failureByZone.add(candidate.zoneId, 'outdoor-candidate-asset-mismatch');
      }
    }
  }

  const overlaps = projectOutdoorOverlaps(overlapsInput, failureByZone);
  const overlapById = new Map();
  for (const overlap of overlaps) {
    if (overlapById.has(overlap.pairId)) {
      failureByZone.add(overlap.zoneId, 'outdoor-overlap-duplicate', {
        pairId: overlap.pairId,
      });
    }
    overlapById.set(overlap.pairId, overlap);
    for (const side of ['left', 'right']) {
      const instance = instanceById.get(overlap[side].instanceId) ?? null;
      if (!instance) {
        issues.add('outdoor-overlap-instance-unknown', {
          pairId: overlap.pairId,
          instanceId: overlap[side].instanceId,
        });
        failureByZone.add(
          overlap.zoneId || null,
          'outdoor-overlap-instance-ownership',
        );
      } else if (String(instance.zoneId) !== overlap.zoneId) {
        issues.add('outdoor-overlap-zone-mismatch', {
          pairId: overlap.pairId,
          instanceId: overlap[side].instanceId,
        });
        failureByZone.add(
          overlap.zoneId || null,
          'outdoor-overlap-instance-ownership',
        );
      }
    }
  }

  const summary = outdoorReport?.summary ?? {};
  if (
    summary.environmentInstancesChecked !== undefined
    && summary.environmentInstancesChecked !== instancesInput.length
  ) {
    issues.add('outdoor-summary-instance-count-mismatch', {
      summary: summary.environmentInstancesChecked,
      actual: instancesInput.length,
    });
  }
  if (
    summary.mismatchCandidateCount !== undefined
    && summary.mismatchCandidateCount !== candidatesInput.length
  ) {
    issues.add('outdoor-summary-candidate-count-mismatch', {
      summary: summary.mismatchCandidateCount,
      actual: candidatesInput.length,
    });
  }
  if (
    summary.overlapCandidateCount !== undefined
    && summary.overlapCandidateCount !== overlapsInput.length
  ) {
    issues.add('outdoor-summary-overlap-count-mismatch', {
      summary: summary.overlapCandidateCount,
      actual: overlapsInput.length,
    });
  }

  const e162Issues = makeIssueCollector();
  const e162ZoneIds = new Set();
  const mapRows = Array.isArray(e162Matrix?.mappingRows)
    ? e162Matrix.mappingRows.filter((row) => row?.layer === 'environment')
    : null;
  const candidateRows = Array.isArray(e162Matrix?.candidateRows)
    ? e162Matrix.candidateRows.filter((row) => row?.layer === 'environment')
    : null;
  if (!e162Matrix || typeof e162Matrix !== 'object') {
    e162Issues.add('e162-matrix-missing');
  } else {
    if (e162Matrix.schema !== RF_W057_EXPECTED_SCHEMAS.e162Matrix) {
      e162Issues.add('e162-schema-mismatch', {
        expected: RF_W057_EXPECTED_SCHEMAS.e162Matrix,
        actual: e162Matrix.schema ?? null,
      });
    }
    if (!mapRows) e162Issues.add('e162-mapping-rows-missing');
    if (!candidateRows) e162Issues.add('e162-candidate-rows-missing');
    const summaryMappingCount =
      e162Matrix.summary?.mappingSummary?.layerCounts?.environment;
    if (
      summaryMappingCount !== undefined
      && mapRows
      && summaryMappingCount !== mapRows.length
    ) {
      e162Issues.add('e162-summary-mapping-count-mismatch', {
        expected: summaryMappingCount,
        actual: mapRows.length,
      });
    }
    const summaryCandidateCount =
      e162Matrix.summary?.candidateSummary?.layerCounts?.environment;
    if (
      summaryCandidateCount !== undefined
      && candidateRows
      && summaryCandidateCount !== candidateRows.length
    ) {
      e162Issues.add('e162-summary-candidate-count-mismatch', {
        expected: summaryCandidateCount,
        actual: candidateRows.length,
      });
    }
  }
  const e162MappingById = new Map();
  if (mapRows) {
    for (const row of mapRows) {
      const instanceId = String(row?.instanceId ?? '');
      const zoneId = String(row?.zoneId ?? '');
      if (!instanceId) {
        e162Issues.add('e162-mapping-instance-id-missing', { zoneId });
        continue;
      }
      if (e162MappingById.has(instanceId)) {
        e162Issues.add('e162-mapping-duplicate-instance-id', { instanceId });
      }
      e162MappingById.set(instanceId, row);
      const prefix = instanceId.includes(':')
        ? instanceId.slice(0, instanceId.indexOf(':'))
        : null;
      if (prefix !== zoneId || !OUTDOOR_ZONE_SET.has(zoneId)) {
        e162Issues.add('e162-mapping-instance-ownership-mismatch', {
          instanceId,
          zoneId,
          prefix,
        });
        e162ZoneIds.add(zoneId);
      }
      const instance = instanceById.get(instanceId) ?? null;
      if (!instance) {
        e162Issues.add('e162-mapping-unexpected-instance', {
          instanceId,
          zoneId,
        });
        e162ZoneIds.add(zoneId);
        continue;
      }
      if (String(instance.zoneId) !== zoneId) {
        e162Issues.add('e162-mapping-zone-mismatch', {
          instanceId,
          expected: String(instance.zoneId),
          actual: zoneId,
        });
        e162ZoneIds.add(zoneId);
      }
      if (row.assetId !== instance.assetId) {
        e162Issues.add('e162-mapping-asset-mismatch', {
          instanceId,
          expected: instance.assetId,
          actual: row.assetId ?? null,
        });
        e162ZoneIds.add(zoneId);
      }
      if (
        row.assetClass !== undefined
        && row.assetClass !== instance.assetClass
      ) {
        e162Issues.add('e162-mapping-asset-class-mismatch', {
          instanceId,
          expected: instance.assetClass,
          actual: row.assetClass,
        });
        e162ZoneIds.add(zoneId);
      }
      if (
        row.sourceZoneId !== undefined
        && instance.sourceZoneId !== undefined
        && String(row.sourceZoneId) !== String(instance.sourceZoneId)
      ) {
        e162Issues.add('e162-mapping-source-zone-mismatch', {
          instanceId,
          expected: instance.sourceZoneId,
          actual: row.sourceZoneId,
        });
        e162ZoneIds.add(zoneId);
      }
    }
    for (const instanceId of instanceById.keys()) {
      if (!e162MappingById.has(instanceId)) {
        e162Issues.add('e162-mapping-missing-instance', { instanceId });
        e162ZoneIds.add(String(instanceById.get(instanceId).zoneId));
      }
    }
  }

  const e162CandidateById = new Map();
  if (candidateRows) {
    for (const row of candidateRows) {
      const instanceId = String(row?.instanceId ?? '');
      const zoneId = String(row?.zoneId ?? '');
      if (!instanceId) {
        e162Issues.add('e162-candidate-instance-id-missing', { zoneId });
        continue;
      }
      if (e162CandidateById.has(instanceId)) {
        e162Issues.add('e162-candidate-duplicate-instance-id', { instanceId });
      }
      e162CandidateById.set(instanceId, row);
      if (!e162MappingById.has(instanceId)) {
        e162Issues.add('e162-candidate-not-in-mapping', {
          instanceId,
          zoneId,
        });
        e162ZoneIds.add(zoneId);
      }
      const instance = instanceById.get(instanceId) ?? null;
      const candidate = candidateById.get(instanceId) ?? null;
      if (!instance || !candidate) {
        e162Issues.add('e162-candidate-unexpected-instance', {
          instanceId,
          zoneId,
        });
        e162ZoneIds.add(zoneId);
        continue;
      }
      if (String(instance.zoneId) !== zoneId) {
        e162Issues.add('e162-candidate-zone-mismatch', {
          instanceId,
          expected: String(instance.zoneId),
          actual: zoneId,
        });
        e162ZoneIds.add(zoneId);
      }
      if (row.assetId !== candidate.assetId) {
        e162Issues.add('e162-candidate-asset-mismatch', {
          instanceId,
          expected: candidate.assetId,
          actual: row.assetId ?? null,
        });
        e162ZoneIds.add(zoneId);
      }
      if (
        row.sourceZoneId !== undefined
        && candidate.sourceZoneId !== undefined
        && String(row.sourceZoneId) !== String(candidate.sourceZoneId)
      ) {
        e162Issues.add('e162-candidate-source-zone-mismatch', {
          instanceId,
          expected: candidate.sourceZoneId,
          actual: row.sourceZoneId,
        });
        e162ZoneIds.add(zoneId);
      }
      for (const triggerKey of OUTDOOR_TRIGGER_KEYS) {
        if (
          row.triggers?.[triggerKey] !== undefined
          && Boolean(row.triggers[triggerKey]) !== candidate.triggers[triggerKey]
        ) {
          e162Issues.add('e162-candidate-trigger-mismatch', {
            instanceId,
            triggerKey,
            expected: candidate.triggers[triggerKey],
            actual: Boolean(row.triggers[triggerKey]),
          });
          e162ZoneIds.add(zoneId);
        }
      }
    }
    for (const instanceId of candidateById.keys()) {
      if (!e162CandidateById.has(instanceId)) {
        const candidate = candidateById.get(instanceId);
        e162Issues.add('e162-candidate-missing-instance', { instanceId });
        e162ZoneIds.add(candidate.zoneId);
      }
    }
  }
  for (const zoneId of e162ZoneIds) {
    if (OUTDOOR_ZONE_SET.has(zoneId)) {
      failureByZone.add(zoneId, 'e162-instance-reconciliation');
    }
  }

  const candidateByZone = new Map();
  for (const candidate of candidates) {
    if (!candidateByZone.has(candidate.zoneId)) {
      candidateByZone.set(candidate.zoneId, []);
    }
    candidateByZone.get(candidate.zoneId).push(candidate);
  }
  const overlapByZone = new Map();
  for (const overlap of overlaps) {
    if (!overlapByZone.has(overlap.zoneId)) {
      overlapByZone.set(overlap.zoneId, []);
    }
    overlapByZone.get(overlap.zoneId).push(overlap);
  }
  const zoneRows = RF_W057_OUTDOOR_ZONE_IDS.map((zoneId) => {
    const reportZone = zoneById.get(zoneId) ?? null;
    const zoneInstances = instancesInput.filter(
      (instance) => String(instance?.zoneId ?? '') === zoneId,
    );
    const zoneCandidates = candidateByZone.get(zoneId) ?? [];
    const zoneOverlaps = overlapByZone.get(zoneId) ?? [];
    const zoneInstanceMap = new Map(
      zoneInstances.map((instance) => [String(instance.instanceId), instance]),
    );
    const assetIds = uniqueSorted(
      zoneInstances.map((instance) => String(instance.assetId ?? '')),
    ).filter(Boolean);
    const classCounts = countBy(zoneInstances, (instance) => instance.assetClass);
    const triggerCounts = Object.fromEntries(
      OUTDOOR_TRIGGER_KEYS.map((key) => [
        key,
        zoneCandidates.filter((candidate) => candidate.triggers[key]).length,
      ]),
    );
    if (!reportZone) {
      failureByZone.add(zoneId, 'outdoor-zone-missing');
    } else {
      for (const failure of reportZone.failures ?? []) {
        const code = typeof failure === 'string' ? failure : failure?.code;
        if (code) failureByZone.add(zoneId, code);
      }
      if (reportZone.terrain?.available !== true) {
        issues.add('outdoor-terrain-unavailable', { zoneId });
        failureByZone.add(zoneId, 'outdoor-terrain-unavailable');
      }
      if (reportZone.environmentInstanceCount !== zoneInstances.length) {
        issues.add('outdoor-zone-instance-count-mismatch', {
          zoneId,
          report: reportZone.environmentInstanceCount,
          actual: zoneInstances.length,
        });
        failureByZone.add(zoneId, 'outdoor-zone-instance-count-mismatch');
      }
      if (reportZone.checkedCount !== zoneInstances.length) {
        issues.add('outdoor-zone-checked-count-mismatch', { zoneId });
        failureByZone.add(zoneId, 'outdoor-zone-checked-count-mismatch');
      }
      if ((reportZone.unresolvedCount ?? 0) !== 0) {
        issues.add('outdoor-zone-unresolved-instances', {
          zoneId,
          count: reportZone.unresolvedCount,
        });
        failureByZone.add(zoneId, 'outdoor-zone-unresolved-instances');
      }
      if (
        reportZone.meshVertexAnalysisCount !== zoneInstances.length
        || (reportZone.coarseBoundsAnalysisCount ?? 0) !== 0
      ) {
        issues.add('outdoor-zone-analysis-mode-incomplete', { zoneId });
        failureByZone.add(zoneId, 'outdoor-zone-analysis-mode-incomplete');
      }
      if (
        reportZone.mismatchCandidateCount !== zoneCandidates.length
      ) {
        issues.add('outdoor-zone-candidate-count-mismatch', { zoneId });
        failureByZone.add(zoneId, 'outdoor-zone-candidate-count-mismatch');
      }
      if (reportZone.overlapCandidateCount !== zoneOverlaps.length) {
        issues.add('outdoor-zone-overlap-count-mismatch', { zoneId });
        failureByZone.add(zoneId, 'outdoor-zone-overlap-count-mismatch');
      }
    }
    if (zoneCandidates.length > 0) {
      failureByZone.add(zoneId, 'outdoor-grounding-candidates');
    }
    if (zoneOverlaps.length > 0) {
      failureByZone.add(zoneId, 'outdoor-overlap-candidates');
    }
    const zoneFailures = failureByZone.get(zoneId);
    return {
      zoneId,
      category: 'outdoor',
      label: reportZone?.label ?? null,
      status: zoneFailures.total === 0 ? 'PASS' : 'FAIL',
      failureCodes: zoneFailures.codes,
      failures: zoneFailures.details,
      terrain: {
        available: reportZone?.terrain?.available === true,
        present: reportZone?.terrain?.available === true,
        missing: reportZone?.terrain?.available !== true,
        blocker: reportZone?.terrain?.available === true
          ? null
          : 'server-terrain-missing',
        source: reportZone?.terrain?.source ?? null,
        evidenceLevel: reportZone?.terrain?.evidenceLevel ?? null,
      },
      modelCount: assetIds.length,
      modelIds: assetIds,
      instanceCount: zoneInstances.length,
      checkedCount: reportZone?.checkedCount ?? 0,
      unresolvedCount: reportZone?.unresolvedCount ?? 0,
      meshVertexAnalysisCount: reportZone?.meshVertexAnalysisCount ?? 0,
      coarseBoundsAnalysisCount: reportZone?.coarseBoundsAnalysisCount ?? 0,
      classCounts,
      groundingCandidateCount: zoneCandidates.length,
      triggerCounts,
      overlapCandidateCount: zoneOverlaps.length,
      candidateInstanceIds: zoneCandidates.map(
        (candidate) => candidate.instanceId,
      ),
      overlapPairIds: zoneOverlaps.map((overlap) => overlap.pairId),
      instanceIds: [...zoneInstanceMap.keys()],
      resources: null,
    };
  });

  const modelMap = new Map();
  const modelKeyFor = (instance) => String(instance?.assetId || 'unknown-asset');
  for (const instance of instancesInput) {
    const key = modelKeyFor(instance);
    if (!modelMap.has(key)) {
      modelMap.set(key, {
        domain: 'outdoor',
        modelKey: `asset:${key}`,
        assetId: instance.assetId ?? null,
        assetClasses: new Set(),
        zoneCounts: new Map(),
        instanceCount: 0,
        groundingCandidateCount: 0,
        overlapPairCount: 0,
        overlapEndpointCount: 0,
        triggerCounts: Object.fromEntries(
          OUTDOOR_TRIGGER_KEYS.map((triggerKey) => [triggerKey, 0]),
        ),
        maxPenetrationDepthMeters: null,
        maxFloatingGapMeters: null,
        maxSupportGapRangeMeters: null,
        maxSeverityMeters: null,
      });
    }
    const row = modelMap.get(key);
    if (instance.assetClass) row.assetClasses.add(instance.assetClass);
    const zoneId = String(instance.zoneId ?? '');
    row.zoneCounts.set(zoneId, (row.zoneCounts.get(zoneId) ?? 0) + 1);
    row.instanceCount += 1;
  }
  for (const candidate of candidates) {
    const key = candidate.assetId || 'unknown-asset';
    const row = modelMap.get(key);
    if (!row) continue;
    row.groundingCandidateCount += 1;
    for (const triggerKey of OUTDOOR_TRIGGER_KEYS) {
      if (candidate.triggers[triggerKey]) row.triggerCounts[triggerKey] += 1;
    }
    if (
      candidate.penetrationDepthMeters !== null
      && (
        row.maxPenetrationDepthMeters === null
        || candidate.penetrationDepthMeters > row.maxPenetrationDepthMeters
      )
    ) {
      row.maxPenetrationDepthMeters = candidate.penetrationDepthMeters;
    }
    if (
      candidate.floatingGapMeters !== null
      && (
        row.maxFloatingGapMeters === null
        || candidate.floatingGapMeters > row.maxFloatingGapMeters
      )
    ) {
      row.maxFloatingGapMeters = candidate.floatingGapMeters;
    }
    if (
      candidate.supportGapRange !== null
      && (
        row.maxSupportGapRangeMeters === null
        || candidate.supportGapRange > row.maxSupportGapRangeMeters
      )
    ) {
      row.maxSupportGapRangeMeters = candidate.supportGapRange;
    }
    if (
      candidate.severityMeters !== null
      && (
        row.maxSeverityMeters === null
        || candidate.severityMeters > row.maxSeverityMeters
      )
    ) {
      row.maxSeverityMeters = candidate.severityMeters;
    }
  }
  const overlapEndpointIdsByModel = new Map();
  for (const overlap of overlaps) {
    const endpoints = [overlap.left, overlap.right];
    const keys = uniqueSorted(endpoints.map((endpoint) => String(endpoint.assetId ?? 'unknown-asset')));
    for (const key of keys) {
      const row = modelMap.get(key);
      if (row) row.overlapPairCount += 1;
      if (!overlapEndpointIdsByModel.has(key)) {
        overlapEndpointIdsByModel.set(key, new Set());
      }
      for (const endpoint of endpoints) {
        if (String(endpoint.assetId ?? 'unknown-asset') === key) {
          overlapEndpointIdsByModel.get(key).add(endpoint.instanceId);
        }
      }
    }
  }
  const models = [...modelMap.values()].map((row) => ({
    ...row,
    assetClass: row.assetClasses.size === 1
      ? [...row.assetClasses][0]
      : row.assetClasses.size === 0
        ? null
        : 'mixed',
    assetClasses: [...row.assetClasses].sort(),
    zoneCounts: sortedObject(row.zoneCounts.entries()),
    overlapEndpointCount:
      overlapEndpointIdsByModel.get(
        String(row.assetId || 'unknown-asset'),
      )?.size ?? 0,
  })).map(({ assetClasses, ...row }) => ({
    ...row,
    assetClasses,
  })).sort((left, right) => left.modelKey.localeCompare(right.modelKey));

  return {
    zones: zoneRows,
    instances: instancesInput,
    candidates,
    overlaps,
    models,
    e162: checkSummary('e162', e162Issues, {
      mappingRowCount: mapRows?.length ?? null,
      candidateRowCount: candidateRows?.length ?? null,
      expectedMappingRowCount: instancesInput.length,
      expectedCandidateRowCount: candidates.length,
    }),
    summary: {
      zoneCount: zoneRows.length,
      instanceCount: instancesInput.length,
      checkedCount: zoneRows.reduce((sum, zone) => sum + zone.checkedCount, 0),
      unresolvedCount: zoneRows.reduce(
        (sum, zone) => sum + zone.unresolvedCount,
        0,
      ),
      classCounts: countBy(instancesInput, (instance) => instance.assetClass),
      groundingCandidateCount: candidates.length,
      overlapCandidateCount: overlaps.length,
      triggerCounts: Object.fromEntries(
        OUTDOOR_TRIGGER_KEYS.map((key) => [
          key,
          candidates.filter((candidate) => candidate.triggers[key]).length,
        ]),
      ),
      modelCount: models.length,
      zoneCounts: sortedObject(
        zoneRows.map((zone) => [zone.zoneId, zone.instanceCount]),
      ),
    },
  };
}

function extractTobCounts(parsedTob, records) {
  const layoutRecords = [];
  const unknownRecords = [];
  const malformedKnownTypeRecords = [];
  const typeCountsMap = new Map();
  for (const record of records) {
    const type = Number(record?.type);
    typeCountsMap.set(String(type), (typeCountsMap.get(String(type)) ?? 0) + 1);
    if (!KNOWN_TOB_TYPE_SET.has(type)) {
      unknownRecords.push(record);
      continue;
    }
    if (!record?.fields) {
      malformedKnownTypeRecords.push(record);
      continue;
    }
    layoutRecords.push(record);
  }
  const validRecords = layoutRecords.filter((record) => (
    Number.isFinite(record.fields.clientWorldX)
    && Number.isFinite(record.fields.clientWorldY)
    && Math.abs(record.fields.clientWorldX) < 2_000_000
    && Math.abs(record.fields.clientWorldY) < 2_000_000
  ));
  const invalidRecords = layoutRecords.filter(
    (record) => !validRecords.includes(record),
  );
  const layoutTypeCountsMap = new Map();
  for (const record of layoutRecords) {
    const key = String(record.type);
    layoutTypeCountsMap.set(key, (layoutTypeCountsMap.get(key) ?? 0) + 1);
  }
  return {
    allRecordCount: records.length,
    unknownTypeRecordCount: unknownRecords.length,
    malformedKnownTypeRecordCount: malformedKnownTypeRecords.length,
    layoutRecords,
    validRecords,
    invalidRecords,
    typeCounts: sortedObject(typeCountsMap.entries()),
    knownLayoutTypeCounts: sortedObject(layoutTypeCountsMap.entries()),
    type4Records: layoutRecords.filter((record) => record.type === 4),
  };
}

function buildInteriorTobEvaluation({
  zoneId,
  assetZoneId,
  tob,
  world,
  terrain,
  terrainSampler,
  failureByZone,
}) {
  const records = Array.isArray(tob?.records) ? tob.records : null;
  if (!records) {
    failureByZone.add(zoneId, 'interior-tob-missing');
    return {
      available: false,
      counts: null,
      terrainComparison: {
        available: terrain?.available === true,
        status: 'blocked-tob-missing',
        compared: null,
        blocker: 'tob-missing',
        statistics: null,
        floatingCandidateCount: null,
        penetrationCandidateCount: null,
      },
      terrainCandidates: [],
      footprint: {
        available: false,
        overlapPairCount: null,
        overflowCount: null,
      },
      overlaps: [],
      overflows: [],
      invalidRecords: [],
      invalidRadiusRecords: [],
      recordMap: new Map(),
    };
  }
  const extracted = extractTobCounts(tob, records);
  const invalidRecords = extracted.invalidRecords.map((record) => ({
    domain: 'interior',
    kind: 'invalid-tob-coordinate',
    zoneId,
    assetZoneId,
    recordIndex: record.index,
    type: record.type,
    id: record.id,
    flags: record.flags ?? null,
    fields: {
      clientWorldX: record.fields.clientWorldX,
      clientWorldY: record.fields.clientWorldY,
      elevation: record.fields.elevation,
      transformA: record.fields.transformA,
      transformB: record.fields.transformB,
      boundExtent: record.fields.boundExtent,
    },
    evidenceGrade: RF_W057_EVIDENCE_GRADE,
  }));
  if (extracted.malformedKnownTypeRecordCount > 0) {
    failureByZone.add(zoneId, 'interior-tob-known-type-fields-missing', {
      count: extracted.malformedKnownTypeRecordCount,
    });
  }
  if (invalidRecords.length > 0) {
    failureByZone.add(zoneId, 'interior-tob-invalid-coordinates', {
      count: invalidRecords.length,
    });
  }
  let footprint = {
    available: false,
    overlapPairCount: null,
    overflowCount: null,
  };
  let overlaps = [];
  let overflows = [];
  let invalidRadiusRecords = [];
  let renderedBounds = null;
  let translation = null;
  if (world?.interiorScene?.mappedBounds) {
    renderedBounds = normalizeBounds(world.interiorScene.mappedBounds);
  }
  if (!renderedBounds) {
    failureByZone.add(zoneId, 'interior-footprint-bounds-missing');
  } else {
    translation = world.interiorScene.transform?.translation ?? {
      x: -Number(world.server.bounds.minX),
      y: -Number(world.server.origin.z),
      z: -Number(world.server.bounds.minY),
    };
    const footprintArtifacts = buildFootprintArtifacts({
      zoneId,
      validRecords: extracted.validRecords,
      renderedBounds,
      translation,
    });
    overlaps = footprintArtifacts.overlaps;
    overflows = footprintArtifacts.overflows;
    invalidRadiusRecords = footprintArtifacts.invalidRadiusRecords;
    footprint = {
      available: true,
      overlapPairCount: overlaps.length,
      overflowCount: overflows.length,
    };
    if (invalidRadiusRecords.length > 0) {
      failureByZone.add(zoneId, 'interior-footprint-radius-invalid', {
        count: invalidRadiusRecords.length,
      });
    }
    if (overlaps.length > 0) {
      failureByZone.add(zoneId, 'interior-footprint-overlap-candidates', {
        count: overlaps.length,
      });
    }
    if (overflows.length > 0) {
      failureByZone.add(zoneId, 'interior-footprint-overflow-candidates', {
        count: overflows.length,
      });
    }
  }

  let terrainComparison;
  let terrainCandidates = [];
  if (!terrain?.available) {
    terrainComparison = {
      available: false,
      status: 'blocked-server-terrain-missing',
      compared: null,
      blocker: 'server-terrain-missing',
      statistics: null,
      floatingCandidateCount: null,
      penetrationCandidateCount: null,
    };
  } else if (!terrainSampler || typeof terrainSampler.sample !== 'function') {
    terrainComparison = {
      available: false,
      status: 'blocked-terrain-sampler-missing',
      compared: null,
      blocker: 'terrain-sampler-missing',
      statistics: null,
      floatingCandidateCount: null,
      penetrationCandidateCount: null,
    };
    failureByZone.add(zoneId, 'terrain-sampler-missing');
  } else if (extracted.validRecords.length === 0) {
    terrainComparison = {
      available: true,
      status: 'no-known-layout-samples',
      compared: 0,
      blocker: null,
      statistics: numericSummary([]),
      floatingCandidateCount: 0,
      penetrationCandidateCount: 0,
    };
  } else if (!translation) {
    terrainComparison = {
      available: true,
      status: 'blocked-transform-missing',
      compared: null,
      blocker: 'interior-transform-missing',
      statistics: null,
      floatingCandidateCount: null,
      penetrationCandidateCount: null,
    };
  } else {
    const absoluteDeltas = [];
    const signedDeltas = [];
    let sampleUnavailableCount = 0;
    for (const record of extracted.validRecords) {
      const fields = record.fields;
      const renderedX = Number(fields.clientWorldX)
        * RF_W057_INTERIOR_WORLD_SCALE
        + translation.x;
      const renderedZ = Number(fields.clientWorldY)
        * RF_W057_INTERIOR_WORLD_SCALE
        + translation.z;
      const sample = terrainSampler.sample(renderedX, renderedZ);
      if (!sample || finiteNumber(sample.z) === null) {
        sampleUnavailableCount += 1;
        continue;
      }
      const elevationWorld = Number(fields.elevation)
        * RF_W057_INTERIOR_WORLD_SCALE;
      const terrainZ = Number(sample.z);
      const signedDelta = elevationWorld - terrainZ;
      const absoluteDelta = Math.abs(signedDelta);
      const triggers = {
        supportFloating: signedDelta > RF_W057_GAP_THRESHOLD_METERS,
        terrainPenetration: signedDelta < -RF_W057_GAP_THRESHOLD_METERS,
        unevenSupport: false,
        bridgeCandidate: false,
      };
      signedDeltas.push(signedDelta);
      absoluteDeltas.push(absoluteDelta);
      if (!triggers.supportFloating && !triggers.terrainPenetration) continue;
      terrainCandidates.push({
        domain: 'interior',
        zoneId,
        assetZoneId,
        recordIndex: record.index,
        type: record.type,
        id: record.id,
        flags: record.flags ?? null,
        coordinates: {
          auditX: round(renderedX),
          auditZ: round(renderedZ),
          renderedX: round(renderedX),
          renderedZ: round(renderedZ),
        },
        elevationWorld: round(elevationWorld),
        terrainZ: round(terrainZ),
        signedDeltaMeters: round(signedDelta),
        absoluteDeltaMeters: round(absoluteDelta),
        triggers,
        triggerCodes: [
          ...(triggers.supportFloating ? ['support-floating'] : []),
          ...(triggers.terrainPenetration ? ['terrain-penetration'] : []),
        ],
        evidenceGrade: RF_W057_EVIDENCE_GRADE,
        rule:
          'signedDelta = TOB elevation * 0.05 - bilinear server terrain Z; '
          + 'triggers use > 3m floating and < -3m penetration without an '
          + 'invented interior support band',
      });
    }
    if (sampleUnavailableCount > 0) {
      failureByZone.add(zoneId, 'terrain-sample-unavailable', {
        count: sampleUnavailableCount,
      });
    }
    const statistics = numericSummary(absoluteDeltas);
    const signedSummary = signedNumericSummary(signedDeltas);
    terrainComparison = {
      available: true,
      status: absoluteDeltas.length === 0
        ? 'no-terrain-samples'
        : 'compared',
      compared: absoluteDeltas.length,
      blocker: null,
      statistics,
      signedDelta: {
        min: signedSummary.signedMin,
        median: signedSummary.signedMedian,
        max: signedSummary.signedMax,
      },
      floatingCandidateCount: terrainCandidates.filter(
        (candidate) => candidate.triggers.supportFloating,
      ).length,
      penetrationCandidateCount: terrainCandidates.filter(
        (candidate) => candidate.triggers.terrainPenetration,
      ).length,
      supportBand: {
        available: false,
        blocker: 'no-authoritative-interior-support-band',
      },
    };
    if (terrainCandidates.length > 0) {
      failureByZone.add(zoneId, 'interior-tob-terrain-candidates', {
        count: terrainCandidates.length,
      });
    }
  }

  const recordMap = new Map();
  for (const record of extracted.layoutRecords) {
    recordMap.set(record.index, record);
  }
  const counts = {
    allRecordCount: extracted.allRecordCount,
    unknownTypeRecordCount: extracted.unknownTypeRecordCount,
    layoutRecordCount: extracted.layoutRecords.length,
    validRecordCount: extracted.validRecords.length,
    invalidRecordCount: extracted.invalidRecords.length,
    typeCounts: extracted.typeCounts,
    knownLayoutTypeCounts: extracted.knownLayoutTypeCounts,
    type4RecordCount: extracted.type4Records.length,
  };
  return {
    available: true,
    counts,
    terrainComparison,
    terrainCandidates,
    footprint,
    overlaps,
    overflows,
    invalidRecords,
    invalidRadiusRecords,
    recordMap,
  };
}

function sumTobTotals(extractedByCanonical) {
  const totals = {
    allRecordCount: 0,
    knownLayoutRecordCount: 0,
    validInBoundsRecordCount: 0,
    invalidCoordinateRecordCount: 0,
    unknownTypeRecordCount: 0,
  };
  for (const extracted of Object.values(extractedByCanonical)) {
    if (!extracted) continue;
    totals.allRecordCount += extracted.allRecordCount;
    totals.knownLayoutRecordCount += extracted.layoutRecords.length;
    totals.validInBoundsRecordCount += extracted.validRecords.length;
    totals.invalidCoordinateRecordCount += extracted.invalidRecords.length;
    totals.unknownTypeRecordCount += extracted.unknownTypeRecordCount;
  }
  return totals;
}

function evaluateInterior({
  e144CoverageMatrix,
  e144GroundingMatrix,
  interiorInputs,
  failureByZone,
  issues,
  assetIssues,
  transformIssues,
  e144Issues,
}) {
  const manifest = interiorInputs?.manifest ?? null;
  const canonicalModelsInput = interiorInputs?.canonicalModels ?? {};
  const worlds = interiorInputs?.worlds ?? {};
  const terrains = interiorInputs?.terrains ?? {};
  const terrainSamplers = interiorInputs?.terrainSamplers ?? {};
  const tobs = interiorInputs?.tobs ?? {};
  if (!manifest || !Array.isArray(manifest.zones)) {
    assetIssues.add('interior-manifest-missing');
    failureByZone.add('122', 'interior-manifest-missing');
  }
  if (!interiorInputs || typeof interiorInputs !== 'object') {
    assetIssues.add('interior-inputs-missing');
  }

  const canonicalModels = new Map();
  for (const zoneId of RF_W057_CANONICAL_SCENE_IDS) {
    const view = canonicalModelsInput?.[zoneId];
    if (!view) {
      assetIssues.add('canonical-model-missing', { zoneId });
      continue;
    }
    const manifestEntry = view.manifestEntry ?? null;
    const summary = view.model?.summary ?? null;
    const bounds = normalizeBounds(view.model?.bounds);
    const modelFailures = [];
    if (!manifestEntry) modelFailures.push('manifest-entry');
    if (!summary) modelFailures.push('summary');
    if (!bounds) modelFailures.push('bounds');
    if (!Number.isFinite(view.model?.lodCount) || view.model.lodCount < 1) {
      modelFailures.push('lod-count');
    }
    if (
      !Number.isFinite(view.model?.actualPrimitiveCount)
      || !Number.isFinite(summary?.primitiveCount)
      || view.model.actualPrimitiveCount !== summary.primitiveCount
      || summary.primitiveCount <= 0
    ) {
      modelFailures.push('primitive-count');
    }
    if (
      !Number.isFinite(summary?.vertexCount)
      || summary.vertexCount <= 0
      || !Number.isFinite(summary?.triangleCount)
      || summary.triangleCount < 0
      || !Number.isFinite(summary?.usedTextureCount)
      || summary.usedTextureCount < 0
    ) {
      modelFailures.push('resource-summary');
    }
    if (
      manifestEntry
      && Number.isInteger(manifestEntry.bytes)
      && view.bytes !== manifestEntry.bytes
    ) {
      modelFailures.push('byte-size');
    }
    if (
      manifestEntry?.sha256
      && view.sha256 !== manifestEntry.sha256
    ) {
      modelFailures.push('sha256');
    }
    if (manifestEntry?.bounds && bounds) {
      const manifestBounds = normalizeBounds(manifestEntry.bounds);
      if (
        !manifestBounds
        || !arraysApproxEqual(bounds.min, manifestBounds.min, 1e-4)
        || !arraysApproxEqual(bounds.max, manifestBounds.max, 1e-4)
      ) {
        modelFailures.push('manifest-bounds');
      }
    }
    if (manifestEntry?.summary && summary) {
      for (const [modelKey, manifestKey] of [
        ['primitiveCount', 'primitiveCount'],
        ['vertexCount', 'vertexCount'],
        ['triangleCount', 'triangleCount'],
        ['usedTextureCount', 'usedTextureCount'],
      ]) {
        if (!approximateEqual(
          summary[modelKey],
          manifestEntry.summary[manifestKey],
          0,
        )) {
          modelFailures.push(`manifest-summary.${modelKey}`);
        }
      }
    }
    if (modelFailures.length > 0) {
      for (const failure of modelFailures) {
        assetIssues.add('canonical-model-invalid', { zoneId, failure });
      }
      continue;
    }
    canonicalModels.set(zoneId, {
      zoneId,
      bounds,
      summary: {
        primitiveCount: Number(summary.primitiveCount),
        vertexCount: Number(summary.vertexCount),
        triangleCount: Number(summary.triangleCount),
        usedTextureCount: Number(summary.usedTextureCount),
      },
      lodCount: Number(view.model.lodCount),
      actualPrimitiveCount: Number(view.model.actualPrimitiveCount),
      bytes: view.bytes,
      sha256: view.sha256,
    });
  }

  const extractedByCanonical = {};
  for (const zoneId of RF_W057_CANONICAL_SCENE_IDS) {
    const tob = tobs?.[zoneId] ?? null;
    if (!tob || !Array.isArray(tob.records)) {
      assetIssues.add('canonical-tob-missing', { zoneId });
      extractedByCanonical[zoneId] = null;
      continue;
    }
    extractedByCanonical[zoneId] = extractTobCounts(tob, tob.records);
  }

  const coverageZones = Array.isArray(e144CoverageMatrix?.zones)
    ? e144CoverageMatrix.zones
    : null;
  const coverageZoneMap = new Map();
  if (!e144CoverageMatrix || typeof e144CoverageMatrix !== 'object') {
    e144Issues.add('e144-coverage-matrix-missing');
  } else {
    if (e144CoverageMatrix.schema !== RF_W057_EXPECTED_SCHEMAS.e144CoverageMatrix) {
      e144Issues.add('e144-coverage-schema-mismatch', {
        expected: RF_W057_EXPECTED_SCHEMAS.e144CoverageMatrix,
        actual: e144CoverageMatrix.schema ?? null,
      });
    }
    if (!coverageZones) e144Issues.add('e144-coverage-zones-missing');
  }
  if (coverageZones) {
    for (const row of coverageZones) {
      const zoneId = String(row?.zoneId ?? '');
      if (!zoneId) {
        e144Issues.add('e144-coverage-zone-id-missing');
        continue;
      }
      if (coverageZoneMap.has(zoneId)) {
        e144Issues.add('e144-coverage-zone-duplicate', { zoneId });
      }
      coverageZoneMap.set(zoneId, row);
      if (!ACTIVE_ZONE_SET.has(zoneId)) {
        e144Issues.add('e144-coverage-zone-unexpected', { zoneId });
      }
    }
    for (const zoneId of RF_W057_ACTIVE_ZONE_IDS) {
      if (!coverageZoneMap.has(zoneId)) {
        e144Issues.add('e144-coverage-zone-missing', { zoneId });
      }
    }
  }

  const canonicalTobTotals = sumTobTotals(extractedByCanonical);
  const canonicalOverlapByZone = {};
  const canonicalOverflowByZone = {};
  const canonicalType4ByZone = {};
  const canonicalPairTypeMap = new Map();
  const allCanonicalOverlaps = [];
  const allCanonicalOverflows = [];
  const allInvalidTobRecords = [];
  const allInvalidRadiusRecords = [];
  const coveredCanonical = new Set();
  let canonicalTerrainComparedCount = 0;
  let canonicalTerrainSampleUnavailableCount = 0;

  const canonicalWorlds = {};
  const canonicalTransforms = {};
  for (const canonicalId of RF_W057_CANONICAL_SCENE_IDS) {
    const world = worlds?.[canonicalId] ?? null;
    const model = canonicalModels.get(canonicalId) ?? null;
    if (!world) {
      assetIssues.add('interior-world-missing', { zoneId: canonicalId });
      failureByZone.add(canonicalId, 'interior-world-missing');
      continue;
    }
    if (!validServer(world.server)) {
      assetIssues.add('interior-server-bounds-missing', {
        zoneId: canonicalId,
      });
      failureByZone.add(canonicalId, 'interior-server-bounds-missing');
      continue;
    }
    if (!model) continue;
    const recomputed = recomputeInteriorSceneTransform({
      bounds: model.bounds,
      server: world.server,
      worldWidth: world.width,
      worldHeight: world.height,
    });
    if (!recomputed) {
      transformIssues.add('interior-transform-recompute-failed', {
        zoneId: canonicalId,
      });
      failureByZone.add(canonicalId, 'interior-transform-recompute-failed');
      continue;
    }
    canonicalWorlds[canonicalId] = world;
    canonicalTransforms[canonicalId] = recomputed;
    const worldScene = world.interiorScene ?? {};
    if (String(worldScene.logicalZoneId ?? '') !== canonicalId) {
      transformIssues.add('interior-world-logical-zone-mismatch', {
        zoneId: canonicalId,
        actual: worldScene.logicalZoneId ?? null,
      });
      failureByZone.add(canonicalId, 'interior-scene-ownership');
    }
    if (String(worldScene.assetZoneId ?? '') !== canonicalId) {
      transformIssues.add('interior-world-asset-zone-mismatch', {
        zoneId: canonicalId,
        actual: worldScene.assetZoneId ?? null,
      });
      failureByZone.add(canonicalId, 'interior-scene-ownership');
    }
    if (String(worldScene.modelId ?? '') !== `z${canonicalId}`) {
      transformIssues.add('interior-world-model-id-mismatch', {
        zoneId: canonicalId,
        actual: worldScene.modelId ?? null,
      });
      failureByZone.add(canonicalId, 'interior-scene-ownership');
    }
    for (const field of compareTransformFields(
      {
        ...(worldScene.transform ?? {}),
        mappedBounds: worldScene.mappedBounds,
        boundsOverflow: worldScene.boundsOverflow,
      },
      recomputed,
    )) {
      transformIssues.add('interior-world-transform-mismatch', {
        zoneId: canonicalId,
        field,
      });
      failureByZone.add(canonicalId, 'interior-transform-mismatch');
    }
    const worldBounds = normalizeBounds(worldScene.mappedBounds);
    if (
      !worldBounds
      || !arraysApproxEqual(worldBounds.min, recomputed.mappedBounds.min)
      || !arraysApproxEqual(worldBounds.max, recomputed.mappedBounds.max)
    ) {
      transformIssues.add('interior-world-mapped-bounds-mismatch', {
        zoneId: canonicalId,
      });
      failureByZone.add(canonicalId, 'interior-transform-mismatch');
    }
    if (worldScene.boundsOverflow) {
      for (const key of ['minX', 'maxX', 'minZ', 'maxZ']) {
        if (!approximateEqual(
          worldScene.boundsOverflow[key],
          recomputed.boundsOverflow[key],
        )) {
          transformIssues.add('interior-world-bounds-overflow-mismatch', {
            zoneId: canonicalId,
            key,
          });
          failureByZone.add(canonicalId, 'interior-transform-mismatch');
        }
      }
    }
  }

  const canonicalEvaluations = {};
  for (const canonicalId of RF_W057_CANONICAL_SCENE_IDS) {
    const world = canonicalWorlds[canonicalId] ?? null;
    const transform = canonicalTransforms[canonicalId] ?? null;
    const tok = tobs?.[canonicalId] ?? null;
    const tob = tok && Array.isArray(tok.records) ? tok : null;
    const e144Row = coverageZoneMap.get(canonicalId) ?? null;
    const terrainPresent = terrains?.[canonicalId]?.present === true;
    const expectedPresent = RF_W057_SERVER_TERRAIN_PRESENT_IDS.includes(
      canonicalId,
    );
    const terrain = {
      available: terrainPresent,
      present: terrainPresent,
      expectedPresent,
      missing: !terrainPresent,
      blocker: terrainPresent ? null : 'server-terrain-missing',
    };
    if (terrainPresent !== expectedPresent) {
      assetIssues.add('interior-terrain-presence-mismatch', {
        zoneId: canonicalId,
        expected: expectedPresent,
        actual: terrainPresent,
      });
      failureByZone.add(canonicalId, 'interior-terrain-presence-mismatch');
    }
    if (!terrainPresent) {
      failureByZone.add(canonicalId, 'server-terrain-missing');
    }
    const worldForFootprint = world
      ? {
        ...world,
        interiorScene: {
          ...world.interiorScene,
          transform: {
            ...(world.interiorScene?.transform ?? {}),
            translation: transform?.translation
              ?? world.interiorScene?.transform?.translation,
          },
          mappedBounds: transform?.mappedBounds
            ?? world.interiorScene?.mappedBounds,
        },
      }
      : null;
    const evaluation = buildInteriorTobEvaluation({
      zoneId: canonicalId,
      assetZoneId: canonicalId,
      tob,
      world: worldForFootprint,
      terrain,
      terrainSampler: terrainSamplers?.[canonicalId] ?? null,
      failureByZone,
    });
    canonicalEvaluations[canonicalId] = evaluation;
    coveredCanonical.add(canonicalId);
    if (evaluation.available) {
      canonicalOverlapByZone[canonicalId] = evaluation.overlaps.length;
      canonicalOverflowByZone[canonicalId] = evaluation.overflows.length;
      canonicalType4ByZone[canonicalId] = evaluation.counts.type4RecordCount;
      allCanonicalOverlaps.push(...evaluation.overlaps);
      allCanonicalOverflows.push(...evaluation.overflows);
      for (const overlap of evaluation.overlaps) {
        canonicalPairTypeMap.set(
          overlap.typePair,
          (canonicalPairTypeMap.get(overlap.typePair) ?? 0) + 1,
        );
      }
    } else {
      canonicalOverlapByZone[canonicalId] = null;
      canonicalOverflowByZone[canonicalId] = null;
      canonicalType4ByZone[canonicalId] = null;
    }
    allInvalidTobRecords.push(...evaluation.invalidRecords);
    allInvalidRadiusRecords.push(...evaluation.invalidRadiusRecords);
    if (evaluation.terrainComparison?.available === true) {
      canonicalTerrainComparedCount +=
        evaluation.terrainComparison.compared ?? 0;
    }
  }

  for (const invalid of allInvalidTobRecords) {
    failureByZone.add(invalid.zoneId, 'interior-tob-invalid-coordinates', {
      recordIndex: invalid.recordIndex,
    });
  }

  const coverageAggregate = e144CoverageMatrix?.aggregate ?? null;
  const coverageScope = e144CoverageMatrix?.coverage ?? null;
  if (!coverageScope) {
    e144Issues.add('e144-coverage-scope-missing');
  } else {
    if (!arraysApproxEqual(
      coverageScope.activeZoneIds,
      RF_W057_ACTIVE_ZONE_IDS,
      0,
    )) {
      e144Issues.add('e144-coverage-active-zone-set-mismatch');
    }
    if (!arraysApproxEqual(
      coverageScope.activeInteriorIds,
      RF_W057_INTERIOR_ZONE_IDS,
      0,
    )) {
      e144Issues.add('e144-coverage-interior-zone-set-mismatch');
    }
    if (!arraysApproxEqual(
      coverageScope.canonicalSceneIds,
      RF_W057_CANONICAL_SCENE_IDS,
      0,
    )) {
      e144Issues.add('e144-coverage-canonical-scene-set-mismatch');
    }
    if (
      JSON.stringify(
        sortedObject(Object.entries(coverageScope.aliasSceneIds ?? {})),
      )
      !== JSON.stringify(
        sortedObject(Object.entries(RF_W057_ALIAS_MAP)),
      )
    ) {
      e144Issues.add('e144-coverage-alias-map-mismatch');
    }
  }

  if (coverageAggregate) {
    for (const [key, expected] of [
      [
        'serverTerrainPresentIds',
        RF_W057_INTERIOR_ZONE_IDS.filter((zoneId) => (
          RF_W057_SERVER_TERRAIN_PRESENT_IDS.includes(zoneId)
        )),
      ],
      [
        'serverTerrainMissingIds',
        RF_W057_INTERIOR_ZONE_IDS.filter((zoneId) => (
          RF_W057_SERVER_TERRAIN_MISSING_IDS.includes(zoneId)
        )),
      ],
    ]) {
      if (
        !arraysApproxEqual(coverageAggregate?.[key], expected, 0)
      ) {
        e144Issues.add('e144-aggregate-terrain-list-mismatch', { key });
      }
    }
    for (const [key, computedKey] of [
      ['allRecordCount', 'allRecordCount'],
      ['knownLayoutRecordCount', 'knownLayoutRecordCount'],
      ['validInBoundsRecordCount', 'validInBoundsRecordCount'],
      ['invalidCoordinateRecordCount', 'invalidCoordinateRecordCount'],
      ['unknownTypeRecordCount', 'unknownTypeRecordCount'],
    ]) {
      if (!approximateEqual(
        coverageAggregate?.tob?.[key],
        canonicalTobTotals[computedKey],
        0,
      )) {
        e144Issues.add('e144-aggregate-tob-total-mismatch', { key });
      }
    }
    const footprint = coverageAggregate?.footprint;
    if (footprint) {
      if (!approximateEqual(
        footprint.overlapCount,
        allCanonicalOverlaps.length,
        0,
      )) {
        e144Issues.add('e144-aggregate-footprint-overlap-total-mismatch');
      }
      if (!approximateEqual(
        footprint.overflowCount,
        allCanonicalOverflows.length,
        0,
      )) {
        e144Issues.add('e144-aggregate-footprint-overflow-total-mismatch');
      }
      if (!objectCountsApproxEqual(
        footprint.overlapByZone,
        Object.fromEntries(
          RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
            zoneId,
            canonicalOverlapByZone[zoneId] ?? 0,
          ]),
        ),
        0,
      )) {
        e144Issues.add('e144-aggregate-footprint-overlap-zone-mismatch');
      }
      if (!objectCountsApproxEqual(
        footprint.overflowByZone,
        Object.fromEntries(
          RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
            zoneId,
            canonicalOverflowByZone[zoneId] ?? 0,
          ]),
        ),
        0,
      )) {
        e144Issues.add('e144-aggregate-footprint-overflow-zone-mismatch');
      }
      if (!objectCountsApproxEqual(
        footprint.overlapByPairClass,
        Object.fromEntries(canonicalPairTypeMap.entries()),
        0,
      )) {
        e144Issues.add('e144-aggregate-footprint-pair-class-mismatch');
      }
    }
    if (!approximateEqual(
      coverageAggregate?.type4?.nonModernRecordCount,
      Object.values(canonicalType4ByZone).reduce(
        (sum, value) => sum + (value ?? 0),
        0,
      ),
      0,
    )) {
      e144Issues.add('e144-aggregate-type4-count-mismatch');
    }
    if ((coverageAggregate?.semanticBridgeProjection?.value ?? null) !== null) {
      e144Issues.add('e144-aggregate-semantic-bridge-not-null');
    }
  }

  const interiorZoneRows = RF_W057_INTERIOR_ZONE_IDS.map((zoneId) => {
    const isAlias = Object.hasOwn(RF_W057_ALIAS_MAP, zoneId);
    const assetZoneId = RF_W057_ALIAS_MAP[zoneId] ?? zoneId;
    const world = worlds?.[zoneId] ?? null;
    const model = canonicalModels.get(assetZoneId) ?? null;
    const identity = world?.identity ?? null;
    if (identity) {
      if (String(identity.assetZoneId ?? '') !== assetZoneId) {
        assetIssues.add('interior-identity-asset-mismatch', {
          zoneId,
          expected: assetZoneId,
          actual: identity.assetZoneId ?? null,
        });
        failureByZone.add(zoneId, 'interior-identity-mismatch');
      }
      if (Boolean(identity.isAlias) !== isAlias) {
        assetIssues.add('interior-identity-alias-mismatch', {
          zoneId,
          expected: isAlias,
          actual: Boolean(identity.isAlias),
        });
        failureByZone.add(zoneId, 'interior-identity-mismatch');
      }
    }
    if (!world) {
      failureByZone.add(zoneId, 'interior-world-missing');
      assetIssues.add('interior-world-missing', { zoneId });
    }
    if (world?.interiorScene) {
      if (String(world.interiorScene.logicalZoneId ?? '') !== zoneId) {
        assetIssues.add('interior-world-logical-zone-mismatch', {
          zoneId,
          actual: world.interiorScene.logicalZoneId ?? null,
        });
        failureByZone.add(zoneId, 'interior-scene-ownership');
      }
      if (String(world.interiorScene.assetZoneId ?? '') !== assetZoneId) {
        assetIssues.add('interior-world-asset-zone-mismatch', {
          zoneId,
          expected: assetZoneId,
          actual: world.interiorScene.assetZoneId ?? null,
        });
        failureByZone.add(zoneId, 'interior-scene-ownership');
      }
      if (String(world.interiorScene.modelId ?? '') !== `z${assetZoneId}`) {
        assetIssues.add('interior-world-model-id-mismatch', {
          zoneId,
          expected: `z${assetZoneId}`,
          actual: world.interiorScene.modelId ?? null,
        });
        failureByZone.add(zoneId, 'interior-scene-ownership');
      }
    }
    const baseEvaluation = canonicalEvaluations[assetZoneId] ?? null;
    const terrainPresent = terrains?.[zoneId]?.present === true;
    const expectedPresent = RF_W057_SERVER_TERRAIN_PRESENT_IDS.includes(
      zoneId,
    );
    const terrain = {
      available: terrainPresent,
      present: terrainPresent,
      expectedPresent,
      missing: !terrainPresent,
      blocker: terrainPresent ? null : 'server-terrain-missing',
      compared: baseEvaluation?.terrainComparison?.compared ?? null,
      statistics: baseEvaluation?.terrainComparison?.statistics ?? null,
      status: baseEvaluation?.terrainComparison?.status ?? null,
      floatingCandidateCount:
        baseEvaluation?.terrainComparison?.floatingCandidateCount ?? null,
      penetrationCandidateCount:
        baseEvaluation?.terrainComparison?.penetrationCandidateCount ?? null,
      supportBand:
        baseEvaluation?.terrainComparison?.supportBand
        ?? {
          available: false,
          blocker: 'no-authoritative-interior-support-band',
        },
    };
    if (terrainPresent !== expectedPresent) {
      assetIssues.add('interior-terrain-presence-mismatch', {
        zoneId,
        expected: expectedPresent,
        actual: terrainPresent,
      });
      failureByZone.add(zoneId, 'interior-terrain-presence-mismatch');
    }
    if (!terrainPresent) {
      failureByZone.add(zoneId, 'server-terrain-missing');
    }
    const transform = world && model
      ? recomputeInteriorSceneTransform({
        bounds: model.bounds,
        server: world.server,
        worldWidth: world.width,
        worldHeight: world.height,
      })
      : null;
    if (!transform) {
      transformIssues.add('interior-transform-unavailable', { zoneId });
      failureByZone.add(zoneId, 'interior-transform-unavailable');
    } else if (world?.interiorScene) {
      for (const field of compareTransformFields(
        {
          ...(world.interiorScene.transform ?? {}),
          mappedBounds: world.interiorScene.mappedBounds,
          boundsOverflow: world.interiorScene.boundsOverflow,
        },
        transform,
      )) {
        transformIssues.add('interior-world-transform-mismatch', {
          zoneId,
          field,
        });
        failureByZone.add(zoneId, 'interior-transform-mismatch');
      }
      const worldBounds = normalizeBounds(world.interiorScene.mappedBounds);
      if (
        !worldBounds
        || !arraysApproxEqual(worldBounds.min, transform.mappedBounds.min)
        || !arraysApproxEqual(worldBounds.max, transform.mappedBounds.max)
      ) {
        transformIssues.add('interior-world-mapped-bounds-mismatch', { zoneId });
        failureByZone.add(zoneId, 'interior-transform-mismatch');
      }
      if (world.interiorScene.boundsOverflow) {
        for (const key of ['minX', 'maxX', 'minZ', 'maxZ']) {
          if (!approximateEqual(
            world.interiorScene.boundsOverflow[key],
            transform.boundsOverflow[key],
          )) {
            transformIssues.add('interior-world-bounds-overflow-mismatch', {
              zoneId,
              key,
            });
            failureByZone.add(zoneId, 'interior-transform-mismatch');
          }
        }
      }
    }
    const coverageRow = coverageZoneMap.get(zoneId) ?? null;
    if (coverageRow) {
      if (coverageRow.mappedBaselineZone !== false) {
        e144Issues.add('e144-interior-marked-baseline', { zoneId });
      }
      const counts = coverageRow.counts ?? {};
      if (String(counts.logicalZoneId ?? '') !== zoneId) {
        e144Issues.add('e144-logical-zone-mismatch', { zoneId });
      }
      if (String(counts.assetZoneId ?? '') !== assetZoneId) {
        e144Issues.add('e144-asset-zone-mismatch', { zoneId });
      }
      if (Boolean(counts.isAlias) !== isAlias) {
        e144Issues.add('e144-alias-flag-mismatch', { zoneId });
      }
      if (model) {
        const resources = counts.resources ?? {};
        for (const [key, value] of [
          ['primitives', model.summary.primitiveCount],
          ['vertices', model.summary.vertexCount],
          ['triangles', model.summary.triangleCount],
          ['textures', model.summary.usedTextureCount],
        ]) {
          if (!approximateEqual(resources[key], value, 0)) {
            e144Issues.add('e144-resource-count-mismatch', {
              zoneId,
              key,
              expected: value,
              actual: resources[key] ?? null,
            });
          }
        }
      }
      if (transform) {
        const e144Transform = counts.transform ?? {};
        for (const field of compareTransformFields(e144Transform, transform)) {
          e144Issues.add('e144-transform-mismatch', {
            zoneId,
            field,
          });
        }
      }
      const e144Terrain = counts.terrain ?? {};
      if (Boolean(e144Terrain.serverTerrainPresent) !== terrainPresent) {
        e144Issues.add('e144-terrain-presence-mismatch', {
          zoneId,
          expected: terrainPresent,
          actual: e144Terrain.serverTerrainPresent ?? null,
        });
      }
      if (e144Terrain.clientTerrainPresent !== false) {
        e144Issues.add('e144-client-terrain-present', { zoneId });
      }
      const baseTob = baseEvaluation?.counts ?? null;
      if (!baseTob) {
        e144Issues.add('e144-tob-comparison-unavailable', { zoneId });
      } else {
        const e144Tob = counts.tob ?? {};
        for (const [key, expected] of [
          ['layoutRecordCount', baseTob.layoutRecordCount],
          ['validRecordCount', baseTob.validRecordCount],
          ['invalidRecordCount', baseTob.invalidRecordCount],
        ]) {
          if (!approximateEqual(e144Tob[key], expected, 0)) {
            e144Issues.add('e144-tob-count-mismatch', {
              zoneId,
              key,
              expected,
              actual: e144Tob[key] ?? null,
            });
          }
        }
      }
      const e144Footprint = counts.footprint ?? {};
      if (baseEvaluation?.footprint?.available) {
        if (!approximateEqual(
          e144Footprint.overlapCount,
          baseEvaluation.footprint.overlapPairCount,
          0,
        )) {
          e144Issues.add('e144-footprint-overlap-count-mismatch', { zoneId });
        }
        if (!approximateEqual(
          e144Footprint.overflowCount,
          baseEvaluation.footprint.overflowCount,
          0,
        )) {
          e144Issues.add('e144-footprint-overflow-count-mismatch', { zoneId });
        }
      }
      if (
        baseEvaluation?.counts
        && !approximateEqual(
          counts.type4SpecialsReferenceCount,
          baseEvaluation.counts.type4RecordCount,
          0,
        )
      ) {
        e144Issues.add('e144-type4-count-mismatch', {
          zoneId,
          expected: baseEvaluation.counts.type4RecordCount,
          actual: counts.type4SpecialsReferenceCount ?? null,
        });
      }
      const e144Comparison =
        counts.terrain?.knownElevationVersusServerTerrain ?? null;
      const terrainComparison = baseEvaluation?.terrainComparison ?? null;
      if (!e144Comparison || !terrainComparison) {
        e144Issues.add('e144-terrain-comparison-missing', { zoneId });
      } else {
        for (const key of ['available', 'status', 'compared', 'blocker']) {
          if (e144Comparison[key] !== terrainComparison[key]) {
            e144Issues.add('e144-terrain-comparison-mismatch', {
              zoneId,
              key,
              expected: terrainComparison[key],
              actual: e144Comparison[key] ?? null,
            });
          }
        }
        if (
          terrainComparison.statistics === null
            ? e144Comparison.statistics !== null
            : !objectCountsApproxEqual(
              e144Comparison.statistics,
              terrainComparison.statistics,
              1e-5,
            )
        ) {
          e144Issues.add('e144-terrain-statistics-mismatch', { zoneId });
        }
      }
    } else {
      e144Issues.add('e144-zone-row-missing', { zoneId });
    }
    const baseCandidates = baseEvaluation?.terrainCandidates ?? [];
    const baseOverlaps = baseEvaluation?.overlaps ?? [];
    const baseOverflows = baseEvaluation?.overflows ?? [];
    const baseInvalid = baseEvaluation?.invalidRecords ?? [];
    const tobCounts = baseEvaluation?.counts ?? null;
    const zoneFailureCollector = failureByZone.get(zoneId);
    return {
      zoneId,
      category: 'interior',
      label: coverageRow?.name ?? coverageRow?.displayName ?? null,
      modelId: `z${assetZoneId}`,
      assetZoneId,
      isAlias,
      sharedCanonicalAssetZoneId: isAlias ? assetZoneId : null,
      status: zoneFailureCollector.total === 0 ? 'PASS' : 'FAIL',
      failureCodes: zoneFailureCollector.codes,
      failures: zoneFailureCollector.details,
      terrain,
      resources: model
        ? {
          primitives: model.summary.primitiveCount,
          vertices: model.summary.vertexCount,
          triangles: model.summary.triangleCount,
          textures: model.summary.usedTextureCount,
        }
        : null,
      transform: transform
        ? {
          scale: transform.scale,
          axisSigns: transform.axisSigns,
          translation: {
            x: round(transform.translation.x),
            y: round(transform.translation.y),
            z: round(transform.translation.z),
          },
          mappedBounds: {
            min: transform.mappedBounds.min.map((value) => round(value)),
            max: transform.mappedBounds.max.map((value) => round(value)),
          },
          boundsOverflow: {
            minX: round(transform.boundsOverflow.minX),
            maxX: round(transform.boundsOverflow.maxX),
            minZ: round(transform.boundsOverflow.minZ),
            maxZ: round(transform.boundsOverflow.maxZ),
          },
        }
        : null,
      tob: tobCounts
        ? {
          available: true,
          ...tobCounts,
        }
        : {
          available: false,
          allRecordCount: null,
          unknownTypeRecordCount: null,
          layoutRecordCount: null,
          validRecordCount: null,
          invalidRecordCount: null,
          type4RecordCount: null,
        },
      footprint: {
        available: baseEvaluation?.footprint?.available === true,
        overlapPairCount: baseEvaluation?.footprint?.overlapPairCount ?? null,
        overflowCount: baseEvaluation?.footprint?.overflowCount ?? null,
      },
      groundingCandidateCount: baseCandidates.length,
      overlapCandidateCount: baseOverlaps.length,
      overflowCandidateCount: baseOverflows.length,
      unresolvedRecordCount: baseInvalid.length,
      candidateRecordKeys: baseCandidates.map(
        (candidate) => `${zoneId}:${candidate.recordIndex}`,
      ),
      overlapPairIds: baseOverlaps.map((overlap) => overlap.pairId),
      overflowRecordKeys: baseOverflows.map(
        (overflow) => `${zoneId}:${overflow.recordIndex}`,
      ),
      unresolvedRecordKeys: baseInvalid.map(
        (invalid) => `${zoneId}:${invalid.recordIndex}`,
      ),
    };
  });

  const models = RF_W057_CANONICAL_SCENE_IDS.map((canonicalId) => {
    const model = canonicalModels.get(canonicalId) ?? null;
    const evaluation = canonicalEvaluations[canonicalId] ?? null;
    const logicalZoneIds = RF_W057_INTERIOR_ZONE_IDS.filter(
      (zoneId) => (RF_W057_ALIAS_MAP[zoneId] ?? zoneId) === canonicalId,
    );
    const terrain = terrains?.[canonicalId]?.present === true;
    return {
      domain: 'interior',
      modelKey: `interior-model:z${canonicalId}`,
      assetZoneId: canonicalId,
      logicalZoneIds,
      zoneCounts: Object.fromEntries(
        logicalZoneIds.map((zoneId) => [zoneId, 1]),
      ),
      resourceCounts: model
        ? model.summary
        : null,
      tobRecordCounts: evaluation?.counts
        ? {
          allRecordCount: evaluation.counts.allRecordCount,
          layoutRecordCount: evaluation.counts.layoutRecordCount,
          validRecordCount: evaluation.counts.validRecordCount,
          invalidRecordCount: evaluation.counts.invalidRecordCount,
          unknownTypeRecordCount: evaluation.counts.unknownTypeRecordCount,
          type4RecordCount: evaluation.counts.type4RecordCount,
        }
        : null,
      terrainPresent: terrain,
      terrainBlocker: terrain ? null : 'server-terrain-missing',
      triggerCounts: {
        supportFloating:
          evaluation?.terrainComparison?.floatingCandidateCount ?? null,
        terrainPenetration:
          evaluation?.terrainComparison?.penetrationCandidateCount ?? null,
        unevenSupport: 0,
        bridgeCandidate: 0,
      },
      unevenSupportAvailable: false,
      footprintOverlapPairCount:
        evaluation?.overlaps?.length ?? null,
      footprintOverflowCount:
        evaluation?.overflows?.length ?? null,
      anomalyCount:
        (evaluation?.terrainCandidates?.length ?? 0)
        + (evaluation?.invalidRecords?.length ?? 0),
      evidenceGrade: RF_W057_EVIDENCE_GRADE,
    };
  }).sort((left, right) => left.modelKey.localeCompare(right.modelKey));

  const tobObjectMap = new Map();
  const terrainCandidateByRecord = new Map();
  for (const canonicalId of RF_W057_CANONICAL_SCENE_IDS) {
    const evaluation = canonicalEvaluations[canonicalId] ?? null;
    for (const candidate of evaluation?.terrainCandidates ?? []) {
      terrainCandidateByRecord.set(
        `${canonicalId}:${candidate.recordIndex}`,
        candidate,
      );
    }
    const records = extractedByCanonical[canonicalId]?.layoutRecords ?? [];
    for (const record of records) {
      const key = `${record.type}:${record.id}`;
      if (!tobObjectMap.has(key)) {
        tobObjectMap.set(key, {
          domain: 'interior-tob',
          modelKey: `tob:${key}`,
          type: record.type,
          id: record.id,
          recordCount: 0,
          validRecordCount: 0,
          invalidRecordCount: 0,
          type4RecordCount: 0,
          zoneCounts: new Map(),
          triggerCounts: {
            supportFloating: 0,
            terrainPenetration: 0,
            unevenSupport: 0,
            bridgeCandidate: 0,
          },
        });
      }
      const row = tobObjectMap.get(key);
      row.recordCount += 1;
      if (record.type === 4) row.type4RecordCount += 1;
      row.zoneCounts.set(
        canonicalId,
        (row.zoneCounts.get(canonicalId) ?? 0) + 1,
      );
      const coordinateValid = (
        finiteNumber(record.fields?.clientWorldX) !== null
        && finiteNumber(record.fields?.clientWorldY) !== null
        && Math.abs(record.fields.clientWorldX) < 2_000_000
        && Math.abs(record.fields.clientWorldY) < 2_000_000
      );
      if (!coordinateValid) {
        row.invalidRecordCount += 1;
      } else {
        row.validRecordCount += 1;
        const candidate = terrainCandidateByRecord.get(
          `${canonicalId}:${record.index}`,
        );
        if (candidate?.triggers?.supportFloating) {
          row.triggerCounts.supportFloating += 1;
        }
        if (candidate?.triggers?.terrainPenetration) {
          row.triggerCounts.terrainPenetration += 1;
        }
      }
    }
  }
  const tobObjects = [...tobObjectMap.values()].map((row) => ({
    ...row,
    zoneCounts: sortedObject(row.zoneCounts.entries()),
  })).sort((left, right) => (
    left.type - right.type || left.id - right.id
  ));

  const groundMatrixIssues = makeIssueCollector();
  if (!e144GroundingMatrix || typeof e144GroundingMatrix !== 'object') {
    groundMatrixIssues.add('e144-grounding-matrix-missing');
  } else {
    if (
      e144GroundingMatrix.schema
      !== RF_W057_EXPECTED_SCHEMAS.e144GroundingMatrix
    ) {
      groundMatrixIssues.add('e144-grounding-schema-mismatch', {
        expected: RF_W057_EXPECTED_SCHEMAS.e144GroundingMatrix,
        actual: e144GroundingMatrix.schema ?? null,
      });
    }
    const totals = e144GroundingMatrix.tob?.totals ?? null;
    if (!totals) {
      groundMatrixIssues.add('e144-grounding-tob-totals-missing');
    } else {
      for (const key of [
        'allRecordCount',
        'knownLayoutRecordCount',
        'validInBoundsRecordCount',
        'invalidCoordinateRecordCount',
        'unknownTypeRecordCount',
      ]) {
        if (!approximateEqual(
          totals[key],
          canonicalTobTotals[key],
          0,
        )) {
          groundMatrixIssues.add('e144-grounding-tob-total-mismatch', {
            key,
            expected: canonicalTobTotals[key],
            actual: totals[key] ?? null,
          });
        }
      }
    }
    const perZone = Array.isArray(e144GroundingMatrix.tob?.perZone)
      ? e144GroundingMatrix.tob.perZone
      : null;
    if (!perZone) {
      groundMatrixIssues.add('e144-grounding-tob-per-zone-missing');
    } else {
      const perZoneMap = new Map(
        perZone.map((row) => [String(row?.zoneId ?? ''), row]),
      );
      for (const canonicalId of RF_W057_CANONICAL_SCENE_IDS) {
        const row = perZoneMap.get(canonicalId) ?? null;
        const extracted = extractedByCanonical[canonicalId] ?? null;
        if (!row || !extracted) {
          groundMatrixIssues.add('e144-grounding-tob-zone-missing', {
            zoneId: canonicalId,
          });
          continue;
        }
        for (const [key, expected] of [
          ['allRecordCount', extracted.allRecordCount],
          ['unknownTypeRecordCount', extracted.unknownTypeRecordCount],
          ['layoutRecordCount', extracted.layoutRecords.length],
          ['finiteInBoundsRecordCount', extracted.validRecords.length],
        ]) {
          if (!approximateEqual(row[key], expected, 0)) {
            groundMatrixIssues.add('e144-grounding-tob-zone-count-mismatch', {
              zoneId: canonicalId,
              key,
              expected,
              actual: row[key] ?? null,
            });
          }
        }
        if (!objectCountsApproxEqual(row.typeCounts, extracted.typeCounts, 0)) {
          groundMatrixIssues.add('e144-grounding-tob-type-counts-mismatch', {
            zoneId: canonicalId,
          });
        }
        if (!objectCountsApproxEqual(
          row.knownLayoutTypeCounts,
          extracted.knownLayoutTypeCounts,
          0,
        )) {
          groundMatrixIssues.add(
            'e144-grounding-tob-layout-type-counts-mismatch',
            { zoneId: canonicalId },
          );
        }
        if (!approximateEqual(
          row.invalidCoordinateRecordCount,
          extracted.invalidRecords.length,
          0,
        )) {
          groundMatrixIssues.add(
            'e144-grounding-tob-invalid-count-mismatch',
            { zoneId: canonicalId },
          );
        }
      }
    }
    const expectedInvalidKeys = allInvalidTobRecords
      .map((row) => `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`)
      .sort();
    const e144InvalidKeys = Array.isArray(e144GroundingMatrix.tob?.invalidRecords)
      ? e144GroundingMatrix.tob.invalidRecords
        .map((row) => `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`)
        .sort()
      : null;
    if (!e144InvalidKeys) {
      groundMatrixIssues.add('e144-grounding-invalid-records-missing');
    } else if (JSON.stringify(e144InvalidKeys) !== JSON.stringify(expectedInvalidKeys)) {
      groundMatrixIssues.add('e144-grounding-invalid-records-mismatch', {
        expected: expectedInvalidKeys.length,
        actual: e144InvalidKeys.length,
      });
    }
    const overlap = e144GroundingMatrix.footprintScreening?.overlap ?? null;
    if (!overlap) {
      groundMatrixIssues.add('e144-grounding-footprint-overlap-missing');
    } else {
      if (!approximateEqual(overlap.total, allCanonicalOverlaps.length, 0)) {
        groundMatrixIssues.add(
          'e144-grounding-footprint-overlap-total-mismatch',
        );
      }
      const expectedZoneCounts = Object.fromEntries(
        RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
          zoneId,
          canonicalOverlapByZone[zoneId] ?? 0,
        ]),
      );
      if (!objectCountsApproxEqual(overlap.byZone, expectedZoneCounts, 0)) {
        groundMatrixIssues.add(
          'e144-grounding-footprint-overlap-zone-mismatch',
        );
      }
      if (!objectCountsApproxEqual(
        overlap.byPairClass,
        Object.fromEntries(canonicalPairTypeMap.entries()),
        0,
      )) {
        groundMatrixIssues.add(
          'e144-grounding-footprint-overlap-pair-class-mismatch',
        );
      }
    }
    const overflow = e144GroundingMatrix.footprintScreening?.overflow ?? null;
    if (!overflow) {
      groundMatrixIssues.add('e144-grounding-footprint-overflow-missing');
    } else {
      if (!approximateEqual(overflow.total, allCanonicalOverflows.length, 0)) {
        groundMatrixIssues.add(
          'e144-grounding-footprint-overflow-total-mismatch',
        );
      }
      const expectedZoneCounts = Object.fromEntries(
        RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
          zoneId,
          canonicalOverflowByZone[zoneId] ?? 0,
        ]),
      );
      if (!objectCountsApproxEqual(overflow.byZone, expectedZoneCounts, 0)) {
        groundMatrixIssues.add(
          'e144-grounding-footprint-overflow-zone-mismatch',
        );
      }
      const expectedKeys = allCanonicalOverflows
        .map((row) => `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`)
        .sort();
      const actualKeys = Array.isArray(overflow.rows)
        ? overflow.rows
          .map((row) => `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`)
          .sort()
        : null;
      if (!actualKeys || JSON.stringify(actualKeys) !== JSON.stringify(expectedKeys)) {
        groundMatrixIssues.add('e144-grounding-footprint-overflow-rows-mismatch');
      }
    }
    const type4 = e144GroundingMatrix.type4AndSpecials ?? null;
    if (!type4) {
      groundMatrixIssues.add('e144-grounding-type4-missing');
    } else {
      const expectedType4Count = Object.values(canonicalType4ByZone).reduce(
        (sum, value) => sum + (value ?? 0),
        0,
      );
      if (
        !approximateEqual(
          type4.nonModernType4RecordCount,
          expectedType4Count,
          0,
        )
      ) {
        groundMatrixIssues.add('e144-grounding-type4-total-mismatch');
      }
      const expectedType4ByZone = Object.fromEntries(
        RF_W057_CANONICAL_SCENE_IDS.filter(
          (zoneId) => (canonicalType4ByZone[zoneId] ?? 0) > 0,
        ).map((zoneId) => [zoneId, canonicalType4ByZone[zoneId]]),
      );
      const actualType4ByZone = type4.byZone ?? {};
      if (!objectCountsApproxEqual(
        actualType4ByZone,
        expectedType4ByZone,
        0,
      )) {
        groundMatrixIssues.add('e144-grounding-type4-zone-mismatch');
      }
    }
    if (e144GroundingMatrix.semanticBridgeProjection?.value !== null) {
      groundMatrixIssues.add('e144-grounding-semantic-bridge-not-null');
    }
    if (
      e144GroundingMatrix.semanticBridgeProjection?.tokenMatchCount !== 0
    ) {
      groundMatrixIssues.add('e144-grounding-semantic-bridge-token-mismatch');
    }
  }
  e144Issues.merge(groundMatrixIssues);

  for (const outdoorZoneId of RF_W057_OUTDOOR_ZONE_IDS) {
    const row = coverageZoneMap.get(outdoorZoneId) ?? null;
    if (!row) {
      e144Issues.add('e144-outdoor-zone-missing', {
        zoneId: outdoorZoneId,
      });
      continue;
    }
    if (row.mappedBaselineZone !== true) {
      e144Issues.add('e144-outdoor-baseline-flag-mismatch', {
        zoneId: outdoorZoneId,
      });
    }
    if (row.counts?.zoneId !== outdoorZoneId) {
      e144Issues.add('e144-outdoor-counts-zone-mismatch', {
        zoneId: outdoorZoneId,
      });
    }
  }

  const interiorByZone = new Map(
    interiorZoneRows.map((row) => [row.zoneId, row]),
  );
  for (const zoneId of e144Issues.zoneIds) {
    if (INTERIOR_ZONE_SET.has(zoneId)) {
      failureByZone.add(zoneId, 'e144-reconciliation-mismatch');
    }
  }

  return {
    zones: interiorZoneRows,
    models,
    tobObjects,
    terrainCandidates: RF_W057_CANONICAL_SCENE_IDS.flatMap(
      (zoneId) => canonicalEvaluations[zoneId]?.terrainCandidates ?? [],
    ),
    overlaps: allCanonicalOverlaps,
    overflows: allCanonicalOverflows,
    invalidRecords: allInvalidTobRecords,
    invalidRadiusRecords: allInvalidRadiusRecords,
    canonicalModelCount: canonicalModels.size,
    canonicalEvaluations,
    extractedByCanonical,
    canonicalTobTotals,
    canonicalOverlapByZone,
    canonicalOverflowByZone,
    canonicalType4ByZone,
    canonicalPairTypeCounts: Object.fromEntries(canonicalPairTypeMap.entries()),
    canonicalTerrainComparedCount,
    canonicalTerrainSampleUnavailableCount,
    e144Issues,
    interiorByZone,
  };
}

function compactFailureCollectorToCheck(collector, extra = {}) {
  return checkSummary('internal', collector, extra);
}

export function evaluateRfW057AllZoneBuildingGroundingQA(bundle = {}) {
  const inputIssues = makeIssueCollector();
  const zoneFailureMap = makeZoneFailureMap();
  const outdoorIssues = makeIssueCollector();
  const assetIssues = makeIssueCollector();
  const transformIssues = makeIssueCollector();
  const e144Issues = makeIssueCollector();
  const outdoorReport = bundle.outdoorReport ?? null;
  const e162Matrix = bundle.e162Matrix ?? null;
  const e144CoverageMatrix = bundle.e144CoverageMatrix ?? null;
  const e144GroundingMatrix = bundle.e144GroundingMatrix ?? null;
  const interiorInputs = bundle.interiorInputs ?? null;

  if (!outdoorReport || typeof outdoorReport !== 'object') {
    inputIssues.add('outdoor-report-missing');
  } else if (
    outdoorReport.schema !== RF_W057_EXPECTED_SCHEMAS.outdoorReport
  ) {
    inputIssues.add('outdoor-report-schema-mismatch', {
      expected: RF_W057_EXPECTED_SCHEMAS.outdoorReport,
      actual: outdoorReport.schema ?? null,
    });
  }
  if (!e162Matrix) inputIssues.add('e162-matrix-missing');
  if (!e144CoverageMatrix) inputIssues.add('e144-coverage-matrix-missing');
  if (!e144GroundingMatrix) inputIssues.add('e144-grounding-matrix-missing');
  if (!interiorInputs) inputIssues.add('interior-inputs-missing');

  const outdoor = outdoorReport
    ? evaluateOutdoor({
      outdoorReport,
      e162Matrix,
      failureByZone: zoneFailureMap,
      issues: outdoorIssues,
    })
    : {
      zones: RF_W057_OUTDOOR_ZONE_IDS.map((zoneId) => ({
        zoneId,
        category: 'outdoor',
        label: null,
        status: 'FAIL',
        failureCodes: ['outdoor-report-missing'],
        failures: [{ code: 'outdoor-report-missing' }],
        terrain: {
          available: false,
          present: false,
          missing: true,
          blocker: 'outdoor-report-missing',
          source: null,
          evidenceLevel: null,
        },
        modelCount: 0,
        modelIds: [],
        instanceCount: 0,
        checkedCount: 0,
        unresolvedCount: 0,
        meshVertexAnalysisCount: 0,
        coarseBoundsAnalysisCount: 0,
        classCounts: {},
        groundingCandidateCount: 0,
        triggerCounts: Object.fromEntries(
          OUTDOOR_TRIGGER_KEYS.map((key) => [key, 0]),
        ),
        overlapCandidateCount: 0,
        candidateInstanceIds: [],
        overlapPairIds: [],
        instanceIds: [],
        resources: null,
      })),
      instances: [],
      candidates: [],
      overlaps: [],
      models: [],
      e162: {
        status: 'FAIL',
        failureCodes: ['e162-matrix-missing'],
        totalFailureCount: 1,
        failures: [{ code: 'e162-matrix-missing' }],
        mappingRowCount: null,
        candidateRowCount: null,
        expectedMappingRowCount: 0,
        expectedCandidateRowCount: 0,
      },
      summary: {
        zoneCount: RF_W057_OUTDOOR_ZONE_IDS.length,
        instanceCount: 0,
        checkedCount: 0,
        unresolvedCount: 0,
        classCounts: {},
        groundingCandidateCount: 0,
        overlapCandidateCount: 0,
        triggerCounts: Object.fromEntries(
          OUTDOOR_TRIGGER_KEYS.map((key) => [key, 0]),
        ),
        modelCount: 0,
        zoneCounts: Object.fromEntries(
          RF_W057_OUTDOOR_ZONE_IDS.map((zoneId) => [zoneId, 0]),
        ),
      },
    };

  const interior = evaluateInterior({
    e144CoverageMatrix,
    e144GroundingMatrix,
    interiorInputs,
    failureByZone: zoneFailureMap,
    issues: inputIssues,
    assetIssues,
    transformIssues,
    e144Issues,
  });

  const zonesById = new Map([
    ...outdoor.zones.map((row) => [row.zoneId, row]),
    ...interior.zones.map((row) => [row.zoneId, row]),
  ]);
  const zones = RF_W057_ACTIVE_ZONE_IDS.map((zoneId) => {
    const row = zonesById.get(zoneId);
    const zoneFailures = zoneFailureMap.get(zoneId);
    const base = row ?? null;
    if (!base) {
      inputIssues.add('active-zone-row-missing', { zoneId });
      zoneFailures.add('active-zone-row-missing');
    } else {
      for (const code of base.failureCodes ?? []) {
        zoneFailures.add(code);
      }
    }
    return base
      ? {
        ...base,
        status: zoneFailures.total === 0 ? 'PASS' : 'FAIL',
        failureCodes: zoneFailures.codes,
        failures: zoneFailures.details,
      }
      : {
        zoneId,
        category: OUTDOOR_ZONE_SET.has(zoneId) ? 'outdoor' : 'interior',
        status: 'FAIL',
        failureCodes: zoneFailures.codes,
        failures: zoneFailures.details,
      };
  });

  const outdoorGroundingCandidates = outdoor.candidates;
  const interiorGroundingCandidates = interior.terrainCandidates;
  const groundingCandidates = [
    ...outdoorGroundingCandidates,
    ...interiorGroundingCandidates,
  ];
  const floatingCandidates = groundingCandidates.filter(
    (candidate) => candidate.triggers.supportFloating,
  );
  const penetrationCandidates = groundingCandidates.filter(
    (candidate) => candidate.triggers.terrainPenetration,
  );
  const unevenSupportCandidates = groundingCandidates.filter(
    (candidate) => candidate.triggers.unevenSupport,
  );
  const overlapCandidates = [
    ...outdoor.overlaps,
    ...interior.overlaps,
  ];
  const overflowCandidates = interior.overflows;
  const unresolved = [
    ...interior.invalidRecords,
    ...interior.invalidRadiusRecords,
    ...outdoor.zones
      .filter((zone) => (zone.unresolvedCount ?? 0) > 0)
      .map((zone) => ({
        domain: 'outdoor',
        kind: 'unresolved-instance-summary',
        zoneId: zone.zoneId,
        count: zone.unresolvedCount,
        evidenceGrade: RF_W057_EVIDENCE_GRADE,
      })),
  ];

  const zoneCoverageIssues = makeIssueCollector();
  const uniqueZoneIds = new Set(zones.map((zone) => zone.zoneId));
  for (const zoneId of RF_W057_ACTIVE_ZONE_IDS) {
    if (!uniqueZoneIds.has(zoneId)) {
      zoneCoverageIssues.add('active-zone-missing', { zoneId });
    }
  }
  if (zones.length !== RF_W057_ACTIVE_ZONE_IDS.length) {
    zoneCoverageIssues.add('active-zone-count-mismatch', {
      expected: RF_W057_ACTIVE_ZONE_IDS.length,
      actual: zones.length,
    });
  }
  for (const zoneId of uniqueZoneIds) {
    if (!ACTIVE_ZONE_SET.has(zoneId)) {
      zoneCoverageIssues.add('active-zone-unexpected', { zoneId });
    }
  }

  const outdoorCoverageIssues = makeIssueCollector();
  if (outdoor.zones.length !== RF_W057_OUTDOOR_ZONE_IDS.length) {
    outdoorCoverageIssues.add('outdoor-zone-count-mismatch');
  }
  if (outdoor.instances.length !== outdoor.summary.checkedCount) {
    outdoorCoverageIssues.add('outdoor-instance-check-count-mismatch');
  }
  if (outdoor.summary.unresolvedCount !== 0) {
    outdoorCoverageIssues.add('outdoor-unresolved-instances');
  }
  for (const zone of outdoor.zones) {
    if (!zone.terrain.available) {
      outdoorCoverageIssues.add('outdoor-terrain-unavailable', zone.zoneId);
    }
    if (zone.checkedCount !== zone.instanceCount) {
      outdoorCoverageIssues.add('outdoor-zone-covered-incomplete', zone.zoneId);
    }
    if (zone.meshVertexAnalysisCount !== zone.instanceCount) {
      outdoorCoverageIssues.add('outdoor-zone-not-mesh-checked', zone.zoneId);
    }
    if (zone.coarseBoundsAnalysisCount !== 0) {
      outdoorCoverageIssues.add('outdoor-zone-coarse-analysis', zone.zoneId);
    }
  }

  const assetIntegrityIssues = makeIssueCollector();
  assetIntegrityIssues.merge(assetIssues);
  if (interior.canonicalModelCount !== RF_W057_CANONICAL_SCENE_IDS.length) {
    assetIntegrityIssues.add('canonical-model-count-incomplete', {
      expected: RF_W057_CANONICAL_SCENE_IDS.length,
      actual: interior.canonicalModelCount,
    });
  }
  for (const zoneId of RF_W057_INTERIOR_ZONE_IDS) {
    if (!interiorInputs?.worlds?.[zoneId]) {
      assetIntegrityIssues.add('interior-world-missing', { zoneId });
    }
    if (
      !interiorInputs?.tobs?.[RF_W057_ALIAS_MAP[zoneId] ?? zoneId]
      && !RF_W057_ALIAS_MAP[zoneId]
    ) {
      assetIntegrityIssues.add('interior-tob-missing', { zoneId });
    }
  }

  const transformIntegrityIssues = makeIssueCollector();
  transformIntegrityIssues.merge(transformIssues);
  for (const zoneId of RF_W057_INTERIOR_ZONE_IDS) {
    const zone = interior.interiorByZone.get(zoneId);
    if (!zone?.transform) {
      transformIntegrityIssues.add('interior-transform-missing', { zoneId });
    }
  }

  const terrainMissingZoneIds = RF_W057_ACTIVE_ZONE_IDS.filter((zoneId) => {
    const zone = zonesById.get(zoneId);
    return zone?.terrain?.available !== true;
  });
  const terrainIssues = makeIssueCollector();
  for (const zoneId of terrainMissingZoneIds) {
    terrainIssues.add('server-terrain-missing', { zoneId });
  }
  if (terrainMissingZoneIds.length === 0) {
    terrainIssues.add('expected-missing-terrain-not-fail-closed');
  }
  for (const zone of zones) {
    if (zone.terrain?.missing) {
      if (zone.terrain.compared !== null && zone.terrain.compared !== undefined) {
        terrainIssues.add('missing-terrain-converted-to-comparison', {
          zoneId: zone.zoneId,
        });
      }
      if (zone.terrain.blocker !== 'server-terrain-missing') {
        terrainIssues.add('missing-terrain-blocker-invalid', {
          zoneId: zone.zoneId,
        });
      }
    }
  }

  const unresolvedIssues = makeIssueCollector();
  if (unresolved.length > 0) {
    unresolvedIssues.add('unresolved-instances', {
      count: unresolved.length,
    });
  }
  if (outdoor.summary.unresolvedCount > 0) {
    unresolvedIssues.add('outdoor-unresolved-instances', {
      count: outdoor.summary.unresolvedCount,
    });
  }

  const defectiveGroundingIssues = makeIssueCollector();
  if (groundingCandidates.length > 0) {
    defectiveGroundingIssues.add('grounding-candidates', {
      count: groundingCandidates.length,
    });
  }
  const defectiveOverlapIssues = makeIssueCollector();
  if (overlapCandidates.length > 0) {
    defectiveOverlapIssues.add('overlap-candidates', {
      count: overlapCandidates.length,
    });
  }
  if (overflowCandidates.length > 0) {
    defectiveOverlapIssues.add('footprint-overflow-candidates', {
      count: overflowCandidates.length,
    });
  }

  const e144Check = makeIssueCollector();
  e144Check.merge(interior.e144Issues);
  if (interior.e144Issues.total > 0 && e144Check.total === 0) {
    e144Check.add('e144-reconciliation-failed');
  }
  const e144FailureCount = interior.e144Issues.total;

  const checks = {
    inputIntegrity: checkSummary('inputIntegrity', inputIssues, {
      expectedSchemas: RF_W057_EXPECTED_SCHEMAS,
    }),
    zoneCoverage: checkSummary('zoneCoverage', zoneCoverageIssues, {
      expectedZones: RF_W057_ACTIVE_ZONE_IDS.length,
      evaluatedZones: zones.length,
      outdoorZones: outdoor.zones.length,
      interiorZones: interior.zones.length,
    }),
    outdoorBuildingGrounding: compactFailureCollectorToCheck(
      outdoorIssues,
      {
        instancesExpected: outdoor.summary.instanceCount,
        instancesChecked: outdoor.summary.checkedCount,
        unresolvedInstances: outdoor.summary.unresolvedCount,
      },
    ),
    outdoorCoverage: checkSummary('outdoorCoverage', outdoorCoverageIssues, {
      expectedZones: RF_W057_OUTDOOR_ZONE_IDS.length,
      evaluatedZones: outdoor.zones.length,
      instanceCount: outdoor.summary.instanceCount,
      checkedCount: outdoor.summary.checkedCount,
    }),
    interiorAssetIntegrity: checkSummary(
      'interiorAssetIntegrity',
      assetIntegrityIssues,
      {
        canonicalModelsExpected: RF_W057_CANONICAL_SCENE_IDS.length,
        canonicalModelsAvailable: interior.canonicalModelCount,
        interiorRoutes: RF_W057_INTERIOR_ZONE_IDS.length,
      },
    ),
    interiorTransformIntegrity: checkSummary(
      'interiorTransformIntegrity',
      transformIntegrityIssues,
      {
        interiorRoutes: RF_W057_INTERIOR_ZONE_IDS.length,
        formula:
          'scale=0.05, axisSigns=[1,1,-1], translation='
          + '(-serverBounds.minX, -serverOrigin.z, -serverBounds.minY)',
      },
    ),
    e162Reconciliation: {
      ...outdoor.e162,
      mappingRowCount: outdoor.e162.mappingRowCount,
      candidateRowCount: outdoor.e162.candidateRowCount,
      expectedMappingRowCount: outdoor.summary.instanceCount,
      expectedCandidateRowCount: outdoor.summary.groundingCandidateCount,
    },
    e144Reconciliation: checkSummary('e144Reconciliation', e144Check, {
      coverageZoneCount: e144CoverageMatrix?.zones?.length ?? null,
      groundingMatrixPresent: Boolean(e144GroundingMatrix),
      mismatchTotal: e144FailureCount,
    }),
    terrainAvailability: checkSummary(
      'terrainAvailability',
      terrainIssues,
      {
        presentZoneIds: RF_W057_ACTIVE_ZONE_IDS.filter(
          (zoneId) => !terrainMissingZoneIds.includes(zoneId),
        ),
        missingZoneIds: terrainMissingZoneIds,
        expectedMissingZoneIds: RF_W057_SERVER_TERRAIN_MISSING_IDS,
        failClosed: true,
      },
    ),
    unresolvedInstances: checkSummary(
      'unresolvedInstances',
      unresolvedIssues,
      {
        total: unresolved.length + outdoor.summary.unresolvedCount,
        interiorInvalidCoordinateCount: interior.invalidRecords.length,
        interiorInvalidRadiusCount: interior.invalidRadiusRecords.length,
        outdoorUnresolvedCount: outdoor.summary.unresolvedCount,
      },
    ),
    groundingDefects: checkSummary(
      'groundingDefects',
      defectiveGroundingIssues,
      {
        total: groundingCandidates.length,
        outdoor: outdoorGroundingCandidates.length,
        interior: interiorGroundingCandidates.length,
        supportFloating: floatingCandidates.length,
        terrainPenetration: penetrationCandidates.length,
        unevenSupport: unevenSupportCandidates.length,
        bridgeCandidate: groundingCandidates.filter(
          (candidate) => candidate.triggers.bridgeCandidate,
        ).length,
      },
    ),
    overlapDefects: checkSummary('overlapDefects', defectiveOverlapIssues, {
      overlapPairTotal: overlapCandidates.length,
      outdoorWorldAabbOverlap: outdoor.overlaps.length,
      interiorFootprintOverlap: interior.overlaps.length,
      interiorFootprintOverflow: interior.overflows.length,
    }),
  };

  const failureCodes = uniqueSorted(
    Object.values(checks).flatMap((check) => check.failureCodes ?? []),
  );
  const status = failureCodes.length === 0 ? 'PASS' : 'FAIL';

  const outdoorTriggerTotals = outdoor.summary.triggerCounts;
  const interiorTerrainComparisonZones = interior.zones.filter(
    (zone) => zone.terrain?.available && zone.terrain?.compared !== null,
  );
  const interiorTerrainComparedCount = interiorTerrainComparisonZones.reduce(
    (sum, zone) => sum + (zone.terrain.compared ?? 0),
    0,
  );
  const interiorFloatingCount = interior.terrainCandidates.filter(
    (candidate) => candidate.triggers.supportFloating,
  ).length;
  const interiorPenetrationCount = interior.terrainCandidates.filter(
    (candidate) => candidate.triggers.terrainPenetration,
  ).length;

  const summary = {
    activeZonesExpected: RF_W057_ACTIVE_ZONE_IDS.length,
    zonesEvaluated: zones.length,
    zonesPassed: zones.filter((zone) => zone.status === 'PASS').length,
    zonesFailed: zones.filter((zone) => zone.status === 'FAIL').length,
    outdoorZoneCount: outdoor.zones.length,
    interiorZoneCount: interior.zones.length,
    canonicalModelCount: interior.canonicalModelCount,
    interiorModelCount: interior.models.length,
    interiorTobObjectCount: interior.tobObjects.length,
    outdoorModelCount: outdoor.models.length,
    outdoorEnvironmentInstanceCount: outdoor.summary.instanceCount,
    outdoorEnvironmentCheckedCount: outdoor.summary.checkedCount,
    outdoorUnresolvedInstanceCount: outdoor.summary.unresolvedCount,
    outdoorEnvironmentClassCounts: outdoor.summary.classCounts,
    outdoorGroundingCandidateCount: outdoorGroundingCandidates.length,
    outdoorOverlapCandidateCount: outdoor.overlaps.length,
    outdoorTriggerCounts: outdoorTriggerTotals,
    outdoorSupportFloatingCandidateCount: outdoorTriggerTotals.supportFloating,
    outdoorTerrainPenetrationCandidateCount:
      outdoorTriggerTotals.terrainPenetration,
    outdoorUnevenSupportCandidateCount: outdoorTriggerTotals.unevenSupport,
    outdoorBridgeCandidateCount: outdoorTriggerTotals.bridgeCandidate,
    interiorKnownLayoutRecordCount:
      interior.canonicalTobTotals.knownLayoutRecordCount,
    interiorValidLayoutRecordCount:
      interior.canonicalTobTotals.validInBoundsRecordCount,
    interiorInvalidCoordinateRecordCount:
      interior.canonicalTobTotals.invalidCoordinateRecordCount,
    interiorUnknownTypeRecordCount:
      interior.canonicalTobTotals.unknownTypeRecordCount,
    interiorType4RecordCount: Object.values(interior.canonicalType4ByZone)
      .reduce((sum, value) => sum + (value ?? 0), 0),
    interiorTerrainComparedRecordCount: interiorTerrainComparedCount,
    interiorTerrainSampleUnavailableCount:
      interior.canonicalTerrainSampleUnavailableCount,
    interiorSupportFloatingCandidateCount: interiorFloatingCount,
    interiorTerrainPenetrationCandidateCount: interiorPenetrationCount,
    interiorUnevenSupportCandidateCount: null,
    interiorGroundingCandidateCount: interiorGroundingCandidates.length,
    interiorFootprintOverlapPairCount: interior.overlaps.length,
    interiorFootprintOverflowCount: interior.overflows.length,
    interiorInvalidRadiusRecordCount: interior.invalidRadiusRecords.length,
    interiorFootprintOverlapByZone: Object.fromEntries(
      RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
        zoneId,
        interior.canonicalOverlapByZone[zoneId] ?? null,
      ]),
    ),
    interiorFootprintOverflowByZone: Object.fromEntries(
      RF_W057_CANONICAL_SCENE_IDS.map((zoneId) => [
        zoneId,
        interior.canonicalOverflowByZone[zoneId] ?? null,
      ]),
    ),
    interiorFootprintOverlapByPairClass: interior.canonicalPairTypeCounts,
    terrainPresentZoneIds: RF_W057_ACTIVE_ZONE_IDS.filter(
      (zoneId) => !terrainMissingZoneIds.includes(zoneId),
    ),
    terrainMissingZoneIds,
    terrainBlockedZoneCount: terrainMissingZoneIds.length,
    groundingCandidateCount: groundingCandidates.length,
    supportFloatingCandidateCount: floatingCandidates.length,
    terrainPenetrationCandidateCount: penetrationCandidates.length,
    unevenSupportCandidateCount: unevenSupportCandidates.length,
    bridgeCandidateCount: groundingCandidates.filter(
      (candidate) => candidate.triggers.bridgeCandidate,
    ).length,
    overlapCandidateCount: overlapCandidates.length,
    footprintOverflowCandidateCount: overflowCandidates.length,
    unresolvedInstanceCount: unresolved.length,
    e162ReconciliationStatus: checks.e162Reconciliation.status,
    e144ReconciliationStatus: checks.e144Reconciliation.status,
    e144MismatchCount: e144FailureCount,
  };

  return {
    schema: RF_W057_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W057_WORK_ITEM,
    generatedAt: bundle.generatedAt ?? null,
    status,
    evidenceGrade: RF_W057_EVIDENCE_GRADE,
    evidenceBoundary: RF_W057_EVIDENCE_BOUNDARY,
    failureFallback: RF_W057_FAILURE_FALLBACK,
    scope: {
      activeZoneIds: [...RF_W057_ACTIVE_ZONE_IDS],
      outdoorZoneIds: [...RF_W057_OUTDOOR_ZONE_IDS],
      interiorZoneIds: [...RF_W057_INTERIOR_ZONE_IDS],
      canonicalSceneIds: [...RF_W057_CANONICAL_SCENE_IDS],
      aliasMap: { ...RF_W057_ALIAS_MAP },
      terrainPresentZoneIds: [...RF_W057_SERVER_TERRAIN_PRESENT_IDS],
      terrainMissingZoneIds: [...RF_W057_SERVER_TERRAIN_MISSING_IDS],
      gapThresholdMeters: RF_W057_GAP_THRESHOLD_METERS,
      overlapToleranceMeters: RF_W057_OVERLAP_TOLERANCE_METERS,
    },
    authorization: Object.freeze({
      productMutationAllowed: false,
      readOnly: true,
      networkUsed: false,
      databaseAccess: false,
      gitWritePerformed: false,
    }),
    inputMetadata: bundle.inputMetadata ?? null,
    checks,
    failureCodes,
    summary,
    zones,
    models: [...outdoor.models, ...interior.models].sort((left, right) => (
      left.domain.localeCompare(right.domain)
      || left.modelKey.localeCompare(right.modelKey)
    )),
    tobObjects: interior.tobObjects,
    groundingCandidates,
    floatingCandidates,
    penetrationCandidates,
    unevenSupportCandidates,
    overlapCandidates,
    overflowCandidates,
    unresolved,
  };
}

export function validateRfW057Report(report) {
  const failures = [];
  const push = (code) => failures.push(code);
  if (!report || typeof report !== 'object') {
    return { valid: false, failures: ['report-not-object'] };
  }
  if (report.schema !== RF_W057_SCHEMA) push('schema-mismatch');
  if (report.workItem !== RF_W057_WORK_ITEM) push('work-item-mismatch');
  if (report.status !== 'PASS' && report.status !== 'FAIL') {
    push('status-invalid');
  }
  const expectedFailureStatus =
    Array.isArray(report.failureCodes) && report.failureCodes.length === 0
      ? 'PASS'
      : 'FAIL';
  if (report.status !== expectedFailureStatus) {
    push('status-failure-codes-mismatch');
  }
  const checks = report.checks ?? {};
  const expectedFailureCodes = uniqueSorted(
    Object.values(checks).flatMap((check) => check?.failureCodes ?? []),
  );
  if (
    JSON.stringify(report.failureCodes ?? [])
    !== JSON.stringify(expectedFailureCodes)
  ) {
    push('failure-codes-check-union-mismatch');
  }
  for (const [checkId, check] of Object.entries(checks)) {
    if (!check || (check.status !== 'PASS' && check.status !== 'FAIL')) {
      push(`check-status-invalid:${checkId}`);
      continue;
    }
    const codes = Array.isArray(check.failureCodes) ? check.failureCodes : null;
    if (!codes) {
      push(`check-failure-codes-missing:${checkId}`);
      continue;
    }
    const expectedCheckStatus = codes.length === 0 ? 'PASS' : 'FAIL';
    if (check.status !== expectedCheckStatus) {
      push(`check-status-codes-mismatch:${checkId}`);
    }
  }
  const zones = Array.isArray(report.zones) ? report.zones : [];
  if (zones.length !== RF_W057_ACTIVE_ZONE_IDS.length) {
    push('zone-count-mismatch');
  }
  if (
    JSON.stringify(zones.map((zone) => String(zone.zoneId)).sort(compareZoneIds))
    !== JSON.stringify([...RF_W057_ACTIVE_ZONE_IDS].sort(compareZoneIds))
  ) {
    push('zone-set-mismatch');
  }
  const summary = report.summary ?? {};
  if (summary.zonesEvaluated !== zones.length) push('summary-zone-count-mismatch');
  if (
    summary.zonesPassed !== zones.filter((zone) => zone.status === 'PASS').length
    || summary.zonesFailed !== zones.filter((zone) => zone.status === 'FAIL').length
  ) {
    push('summary-zone-status-count-mismatch');
  }
  const groundingCandidates = Array.isArray(report.groundingCandidates)
    ? report.groundingCandidates
    : [];
  const overlapCandidates = Array.isArray(report.overlapCandidates)
    ? report.overlapCandidates
    : [];
  const overflowCandidates = Array.isArray(report.overflowCandidates)
    ? report.overflowCandidates
    : [];
  const unresolved = Array.isArray(report.unresolved) ? report.unresolved : [];
  if (summary.groundingCandidateCount !== groundingCandidates.length) {
    push('summary-grounding-candidate-count-mismatch');
  }
  if (summary.overlapCandidateCount !== overlapCandidates.length) {
    push('summary-overlap-candidate-count-mismatch');
  }
  if (summary.footprintOverflowCandidateCount !== overflowCandidates.length) {
    push('summary-overflow-count-mismatch');
  }
  if (summary.unresolvedInstanceCount !== unresolved.length) {
    push('summary-unresolved-count-mismatch');
  }
  for (const [key, predicate] of [
    ['floatingCandidates', (candidate) => candidate.triggers?.supportFloating],
    ['penetrationCandidates', (candidate) => candidate.triggers?.terrainPenetration],
    ['unevenSupportCandidates', (candidate) => candidate.triggers?.unevenSupport],
  ]) {
    const list = Array.isArray(report[key]) ? report[key] : null;
    if (!list) {
      push(`${key}-missing`);
      continue;
    }
    const expected = groundingCandidates.filter(predicate);
    if (list.length !== expected.length) {
      push(`${key}-count-mismatch`);
    }
  }
  const missingTerrainZones = zones
    .filter((zone) => zone.terrain?.available !== true)
    .map((zone) => String(zone.zoneId))
    .sort(compareZoneIds);
  if (
    JSON.stringify(missingTerrainZones)
    !== JSON.stringify([...RF_W057_SERVER_TERRAIN_MISSING_IDS].sort(compareZoneIds))
  ) {
    push('terrain-missing-zone-set-mismatch');
  }
  for (const zone of zones) {
    if (zone.terrain?.missing) {
      if (zone.terrain.compared !== null) {
        push(`missing-terrain-compared:${zone.zoneId}`);
      }
      if (zone.terrain.blocker !== 'server-terrain-missing') {
        push(`missing-terrain-blocker:${zone.zoneId}`);
      }
    }
  }
  const modelDomains = countBy(
    Array.isArray(report.models) ? report.models : [],
    (model) => model.domain,
  );
  if (
    summary.interiorModelCount !== (modelDomains.interior ?? 0)
    || summary.outdoorModelCount !== (modelDomains.outdoor ?? 0)
  ) {
    push('summary-model-count-mismatch');
  }
  return {
    valid: failures.length === 0,
    failures,
  };
}

export default {
  RF_W057_SCHEMA,
  RF_W057_WORK_ITEM,
  RF_W057_ACTIVE_ZONE_IDS,
  RF_W057_OUTDOOR_ZONE_IDS,
  RF_W057_INTERIOR_ZONE_IDS,
  RF_W057_CANONICAL_SCENE_IDS,
  RF_W057_ALIAS_MAP,
  RF_W057_SERVER_TERRAIN_PRESENT_IDS,
  RF_W057_SERVER_TERRAIN_MISSING_IDS,
  RF_W057_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W057_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W057_EXPECTED_SCHEMAS,
  RF_W057_EVIDENCE_BOUNDARY,
  RF_W057_FAILURE_FALLBACK,
  loadLiveRfW057Inputs,
  recomputeInteriorSceneTransform,
  computeInteriorFootprintAudit,
  evaluateRfW057AllZoneBuildingGroundingQA,
  validateRfW057Report,
};
