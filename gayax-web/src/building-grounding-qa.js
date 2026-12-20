import {
  auditEnvironmentGrounding,
  classifySceneAsset,
} from './scene-grounding-qa.js';
import { getEnvironmentSceneLayout } from './environment-assets.js';
import {
  BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  BUILDING_GROUNDING_TRIAGE_BOUNDARY,
  BUILDING_GROUNDING_TRIAGE_BUCKETS,
  BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  BUILDING_GROUNDING_TRIAGE_FALLBACK,
  BUILDING_GROUNDING_TRIAGE_PRIORITIES,
  BUILDING_GROUNDING_TRIAGE_RULES,
  BUILDING_GROUNDING_TRIAGE_SCHEMA,
  triageBuildingGroundingEvidence,
} from './building-grounding-triage.js';

export {
  BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  BUILDING_GROUNDING_TRIAGE_BOUNDARY,
  BUILDING_GROUNDING_TRIAGE_BUCKETS,
  BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  BUILDING_GROUNDING_TRIAGE_FALLBACK,
  BUILDING_GROUNDING_TRIAGE_PRIORITIES,
  BUILDING_GROUNDING_TRIAGE_RULES,
  BUILDING_GROUNDING_TRIAGE_SCHEMA,
};

export const BUILDING_GROUNDING_QA_SCHEMA =
  'gayax-building-grounding-qa-v2';

export const BUILDING_GROUNDING_REQUIRED_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);

export const BUILDING_GROUNDING_ASSET_CLASSES = Object.freeze([
  'building',
  'bridge',
  'environment-group',
]);

export const BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS = 3;
export const BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION = 0.05;
export const BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS = 0.5;
export const BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT = 20_000;
export const BUILDING_GROUNDING_EVIDENCE_GRADE = 'C';

export const BUILDING_GROUNDING_SUPPORT_RULE =
  'gap = meshWorldY - bilinearTerrainZ(x, z); support band is the lowest '
  + 'configured fraction of each environment mesh in world Y; trigger '
  + 'comparisons use the thresholds recorded in this report';

export const BUILDING_GROUNDING_OVERLAP_RULE =
  'independent environment building, bridge and environment-group world '
  + 'AABBs overlap beyond the configured tolerance on X, Y and Z; this is '
  + 'a C-level screening candidate and does not prove visible mesh '
  + 'penetration';

export const BUILDING_GROUNDING_EVIDENCE_BOUNDARY = Object.freeze({
  evidenceGrade: BUILDING_GROUNDING_EVIDENCE_GRADE,
  geometryReevaluatedFromCurrentInputs: true,
  usesExistingReportsAsTruth: false,
  sourceTerrainEvidence: 'A/B: imported client layout plus server terrain',
  terrainSupportEvidence:
    'C: lowest-height-band mesh-vertex gap heuristic against bilinear '
    + 'terrain; not triangle collision or original runtime arbitration',
  overlapEvidence:
    'C: world AABB overlap across independent environment instances; '
    + 'rotated or composite geometry may legitimately overlap',
  visiblePenetrationConfirmed: false,
  originalParityClaimed: false,
  runtimeCollisionApplied: false,
  productChangesApplied: false,
});

export const BUILDING_GROUNDING_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only',
  passExitCode: 0,
  candidateFailExitCode: 1,
  inputErrorExitCode: 2,
  onInputError:
    'return ERROR before writing; never overwrite an existing report',
  onMissingOrUnresolvedInstance:
    'FAIL; never infer an absent or unresolved instance as grounded',
  onCandidateTruncation:
    'FAIL; never treat a truncated candidate list as complete coverage',
  onCandidates:
    'FAIL; preserve source placement, pivot and elevation; no automatic '
    + 'relocation without original-render or collision adjudication',
  onTriageDecompositionUnavailable:
    'mark unresolved and preserve the candidate; never downgrade to '
    + 'likely-legitimate without complete GOB-component/primitive '
    + 'decomposition',
  productMutationAllowed: false,
});

const ASSET_CLASS_ORDER = new Map(
  BUILDING_GROUNDING_ASSET_CLASSES.map((assetClass, index) => [
    assetClass,
    index,
  ]),
);

const CANDIDATE_ARRAY_SPECS = Object.freeze([
  Object.freeze({
    arrayKey: 'floatingCandidates',
    countKey: 'supportFloatingCandidateCount',
    triggerKey: 'supportFloating',
  }),
  Object.freeze({
    arrayKey: 'terrainPenetrationCandidates',
    countKey: 'terrainPenetrationCandidateCount',
    triggerKey: 'terrainPenetration',
  }),
  Object.freeze({
    arrayKey: 'unevenSupportCandidates',
    countKey: 'unevenSupportCandidateCount',
    triggerKey: 'unevenSupport',
  }),
  Object.freeze({
    arrayKey: 'bridgeCandidates',
    countKey: 'bridgeCandidateCount',
    triggerKey: 'bridgeCandidate',
  }),
]);

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 4) {
  const numeric = finiteNumber(value);
  return numeric === null ? null : round(numeric, digits);
}

function countBy(values) {
  const counts = {};
  for (const value of values) {
    if (value === null || value === undefined) continue;
    const key = String(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function sortZoneIds(zoneIds) {
  return [...new Set(zoneIds.map((zoneId) => String(zoneId).trim()))]
    .filter(Boolean)
    .sort((left, right) => (
      Number(left) - Number(right) || left.localeCompare(right)
    ));
}

function sameStringSet(left, right) {
  const normalizedLeft = sortZoneIds(left);
  const normalizedRight = sortZoneIds(right);
  return normalizedLeft.length === normalizedRight.length
    && normalizedLeft.every(
      (value, index) => value === normalizedRight[index],
    );
}

function normalizeZoneIds(zoneIds) {
  const source = Array.isArray(zoneIds) ? zoneIds : [zoneIds];
  return sortZoneIds(source);
}

function normalizeNonNegativeNumber(value, label, fallback) {
  if (value === undefined || value === null) return fallback;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new RangeError(`${label} must be a non-negative finite number`);
  }
  return numeric;
}

export function normalizeBuildingGroundingOptions({
  gapThresholdMeters = BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  supportBandFraction =
    BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  overlapToleranceMeters =
    BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  candidateLimit = BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
} = {}) {
  const gap = normalizeNonNegativeNumber(
    gapThresholdMeters,
    'gapThresholdMeters',
    BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  );
  const band = normalizeNonNegativeNumber(
    supportBandFraction,
    'supportBandFraction',
    BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  );
  if (band <= 0 || band > 1) {
    throw new RangeError(
      'supportBandFraction must be within (0, 1]',
    );
  }
  const overlap = normalizeNonNegativeNumber(
    overlapToleranceMeters,
    'overlapToleranceMeters',
    BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  );
  const limit = Number(candidateLimit);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(
      'candidateLimit must be a positive integer',
    );
  }
  return {
    gapThresholdMeters: gap,
    supportBandFraction: band,
    overlapToleranceMeters: overlap,
    candidateLimit: limit,
  };
}

function toThresholdReport(options) {
  const gap = options.gapThresholdMeters;
  return {
    ...options,
    rules: {
      supportFloating:
        `supportGapMin > ${gap}m`,
      terrainPenetration:
        `supportGapMin < -${gap}m`,
      unevenSupport:
        `supportGapRange > ${gap * 2}m and supportGapMax > ${gap}m`,
      bridgeCandidate:
        'assetClass === bridge and any grounding candidate',
      boundsOverlap:
        'independent environment world AABBs overlap by more than '
        + `${options.overlapToleranceMeters}m on X, Y and Z`,
    },
  };
}

function publicWorldBounds(bounds) {
  if (!bounds) return null;
  const min = Array.isArray(bounds.min)
    ? bounds.min.slice(0, 3).map(finiteNumber)
    : null;
  const max = Array.isArray(bounds.max)
    ? bounds.max.slice(0, 3).map(finiteNumber)
    : null;
  const size = Array.isArray(bounds.size)
    ? bounds.size.slice(0, 3).map((value) => roundNullable(value))
    : min && max
      ? max.map((value, axis) => (
        value === null || min[axis] === null
          ? null
          : round(value - min[axis])
      ))
      : null;
  if (
    !min
    || !max
    || min.some((value) => value === null)
    || max.some((value) => value === null)
  ) {
    return null;
  }
  return {
    min: min.map((value) => round(value)),
    max: max.map((value) => round(value)),
    size,
  };
}

function pairTypeFor(leftClass, rightClass) {
  const leftOrder = ASSET_CLASS_ORDER.get(leftClass) ?? Number.MAX_SAFE_INTEGER;
  const rightOrder =
    ASSET_CLASS_ORDER.get(rightClass) ?? Number.MAX_SAFE_INTEGER;
  if (
    leftOrder < rightOrder
    || (
      leftOrder === rightOrder
      && String(leftClass) <= String(rightClass)
    )
  ) {
    return `${leftClass}|${rightClass}`;
  }
  return `${rightClass}|${leftClass}`;
}

function triggerCodesFor(triggers) {
  const codes = [];
  if (triggers.terrainPenetration) codes.push('terrain-penetration');
  if (triggers.supportFloating) codes.push('support-floating');
  if (triggers.unevenSupport) codes.push('uneven-support');
  if (triggers.bridgeCandidate) codes.push('bridge-candidate');
  return codes;
}

function triggersForEntry(entry) {
  return {
    supportFloating: entry?.supportFloatingCandidate === true,
    terrainPenetration: entry?.terrainPenetrationCandidate === true,
    unevenSupport: entry?.unevenSupportCandidate === true,
    bridgeCandidate: entry?.bridgeCandidate === true,
  };
}

function candidateSeverity(entry) {
  const values = [
    finiteNumber(entry?.supportGapMin),
    finiteNumber(entry?.supportGapMax),
  ].filter((value) => value !== null);
  return values.length > 0
    ? round(Math.max(...values.map((value) => Math.abs(value))))
    : 0;
}

function projectCandidate(entry, zoneId) {
  const triggers = triggersForEntry(entry);
  const supportGapMin = roundNullable(entry?.supportGapMin);
  const supportGapMax = roundNullable(entry?.supportGapMax);
  const supportGapRange = roundNullable(entry?.supportGapRange);
  return {
    zoneId,
    instanceId: String(entry?.instanceId ?? ''),
    assetId: entry?.assetId ?? null,
    assetClass: entry?.assetClass ?? null,
    kind: entry?.kind ?? null,
    sourceZoneId: entry?.sourceZoneId ?? null,
    sourceFile: entry?.sourceFile ?? null,
    x: roundNullable(entry?.x),
    y: roundNullable(entry?.y),
    elevationWorld: roundNullable(entry?.elevationWorld),
    originTerrainZ: roundNullable(entry?.originTerrainZ),
    placementBaseY: roundNullable(entry?.placementBaseY),
    effectiveScale: roundNullable(entry?.effectiveScale),
    yawRadians: roundNullable(entry?.yawRadians ?? 0),
    scale: roundNullable(entry?.scale ?? 1),
    analysisMode: entry?.analysisMode ?? null,
    meshVertexCount: finiteNumber(entry?.meshVertexCount) ?? 0,
    meshTerrainSampleCount:
      finiteNumber(entry?.meshTerrainSampleCount) ?? 0,
    meshOutOfBoundsVertexCount:
      finiteNumber(entry?.meshOutOfBoundsVertexCount) ?? 0,
    supportBandFraction:
      roundNullable(entry?.supportBandFraction ?? 0.05),
    supportBandMinY: roundNullable(entry?.supportBandMinY),
    supportBandMaxY: roundNullable(entry?.supportBandMaxY),
    supportVertexCount: finiteNumber(entry?.supportVertexCount) ?? 0,
    supportGapMin,
    supportGapMax,
    supportGapRange,
    penetrationDepthMeters:
      supportGapMin !== null && supportGapMin < 0
        ? round(-supportGapMin)
        : 0,
    floatingGapMeters:
      supportGapMin !== null && supportGapMin > 0
        ? round(supportGapMin)
        : 0,
    triggers,
    triggerCodes: triggerCodesFor(triggers),
    severityMeters: candidateSeverity(entry),
    worldBounds: publicWorldBounds(entry?.worldBounds),
    evidenceGrade: BUILDING_GROUNDING_EVIDENCE_GRADE,
    rule: BUILDING_GROUNDING_SUPPORT_RULE,
  };
}

function projectOverlapSide(side) {
  return {
    instanceId: String(side?.instanceId ?? ''),
    assetId: side?.assetId ?? null,
    assetClass: side?.assetClass ?? null,
    layer: side?.layer ?? null,
    x: roundNullable(side?.x),
    y: roundNullable(side?.y),
    worldBounds: publicWorldBounds(side?.worldBounds),
  };
}

function projectOverlap(overlap, zoneId) {
  const left = projectOverlapSide(overlap?.left);
  const right = projectOverlapSide(overlap?.right);
  return {
    zoneId,
    pairId: String(
      overlap?.pairId
      ?? `${left.instanceId}|${right.instanceId}`,
    ),
    pairType: pairTypeFor(left.assetClass, right.assetClass),
    left,
    right,
    overlap: {
      x: roundNullable(overlap?.overlap?.x),
      y: roundNullable(overlap?.overlap?.y),
      z: roundNullable(overlap?.overlap?.z),
      maxAxis: overlap?.overlap?.maxAxis ?? null,
      maxExtent: roundNullable(overlap?.overlap?.maxExtent),
      volume: roundNullable(overlap?.overlap?.volume),
    },
    evidenceGrade: BUILDING_GROUNDING_EVIDENCE_GRADE,
    rule: BUILDING_GROUNDING_OVERLAP_RULE,
  };
}

function collectZoneMismatchCandidates(zoneId, audit, failures) {
  const byInstanceId = new Map();
  const mergeTriggers = (left, right, forcedKey = null) => {
    const merged = { ...left, ...right };
    for (const spec of CANDIDATE_ARRAY_SPECS) {
      merged[`${spec.triggerKey}Candidate`] = (
        left?.[`${spec.triggerKey}Candidate`] === true
        || right?.[`${spec.triggerKey}Candidate`] === true
        || spec.triggerKey === forcedKey
      );
    }
    return merged;
  };
  for (const spec of CANDIDATE_ARRAY_SPECS) {
    const rows = Array.isArray(audit?.[spec.arrayKey])
      ? audit[spec.arrayKey]
      : [];
    for (const row of rows) {
      if (
        !row
        || row.layer !== 'environment'
        || !ASSET_CLASS_ORDER.has(row.assetClass)
      ) {
        failures.push(
          `unexpected-candidate-scope:${zoneId}:${spec.arrayKey}`,
        );
        continue;
      }
      const instanceId = String(row.instanceId ?? '');
      if (!instanceId) {
        failures.push(
          `candidate-instance-id-missing:${zoneId}:${spec.arrayKey}`,
        );
        continue;
      }
      const triggerKey = spec.triggerKey;
      const existing = byInstanceId.get(instanceId);
      if (existing) {
        existing.entry = mergeTriggers(
          existing.entry,
          row,
          triggerKey,
        );
      } else {
        byInstanceId.set(instanceId, {
          entry: mergeTriggers({}, row, triggerKey),
        });
      }
    }
  }
  const declaredCount = finiteNumber(audit?.groundingMismatchCandidateCount);
  if (declaredCount !== byInstanceId.size) {
    failures.push(`grounding-candidate-accounting-mismatch:${zoneId}`);
  }
  return byInstanceId;
}

function collectZoneOverlaps(zoneId, audit, failures) {
  const rows = Array.isArray(audit?.boundsOverlapCandidates)
    ? audit.boundsOverlapCandidates
    : [];
  const overlaps = [];
  for (const row of rows) {
    const left = row?.left;
    const right = row?.right;
    const valid = (
      left?.layer === 'environment'
      && right?.layer === 'environment'
      && ASSET_CLASS_ORDER.has(left?.assetClass)
      && ASSET_CLASS_ORDER.has(right?.assetClass)
      && String(left?.instanceId ?? '') !== ''
      && String(right?.instanceId ?? '') !== ''
      && left.instanceId !== right.instanceId
      && finiteNumber(row?.overlap?.x) !== null
      && finiteNumber(row?.overlap?.y) !== null
      && finiteNumber(row?.overlap?.z) !== null
    );
    if (!valid) {
      failures.push(`invalid-overlap-candidate:${zoneId}`);
      continue;
    }
    overlaps.push(projectOverlap(row, zoneId));
  }
  return overlaps;
}

function verifyCandidateArrayCounts(zoneId, audit, failures) {
  for (const spec of CANDIDATE_ARRAY_SPECS) {
    const rows = Array.isArray(audit?.[spec.arrayKey])
      ? audit[spec.arrayKey]
      : [];
    const declaredCount = finiteNumber(audit?.[spec.countKey]);
    if (declaredCount === null) {
      failures.push(`candidate-count-missing:${zoneId}:${spec.countKey}`);
      continue;
    }
    if (rows.length < declaredCount) {
      failures.push(
        `candidate-list-truncated:${zoneId}:${spec.arrayKey}`,
      );
    } else if (rows.length > declaredCount) {
      failures.push(
        `candidate-list-exceeds-count:${zoneId}:${spec.arrayKey}`,
      );
    }
  }
  const overlapRows = Array.isArray(audit?.boundsOverlapCandidates)
    ? audit.boundsOverlapCandidates
    : [];
  const overlapCount = finiteNumber(audit?.boundsOverlapCandidateCount);
  if (overlapCount === null) {
    failures.push(
      `candidate-count-missing:${zoneId}:boundsOverlapCandidateCount`,
    );
  } else if (overlapRows.length < overlapCount) {
    failures.push(
      `candidate-list-truncated:${zoneId}:boundsOverlapCandidates`,
    );
  } else if (overlapRows.length > overlapCount) {
    failures.push(
      `candidate-list-exceeds-count:${zoneId}:boundsOverlapCandidates`,
    );
  }
}

function compareZones(left, right) {
  return (
    Number(left.zoneId) - Number(right.zoneId)
    || left.zoneId.localeCompare(right.zoneId)
  );
}

function compareCandidates(left, right) {
  return (
    compareZones(left, right)
    || right.severityMeters - left.severityMeters
    || left.instanceId.localeCompare(right.instanceId)
  );
}

function compareOverlaps(left, right) {
  return (
    compareZones(left, right)
    || (right.overlap.maxExtent ?? 0) - (left.overlap.maxExtent ?? 0)
    || (right.overlap.volume ?? 0) - (left.overlap.volume ?? 0)
    || left.pairId.localeCompare(right.pairId)
  );
}

function compareInstances(left, right) {
  return (
    compareZones(left, right)
    || left.instanceId.localeCompare(right.instanceId)
  );
}

export function collectBuildingGroundingAudits({
  zoneIds = BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  gapThresholdMeters,
  supportBandFraction,
  overlapToleranceMeters,
  candidateLimit,
} = {}) {
  const normalizedZoneIds = normalizeZoneIds(zoneIds);
  const options = normalizeBuildingGroundingOptions({
    gapThresholdMeters,
    supportBandFraction,
    overlapToleranceMeters,
    candidateLimit,
  });
  const result = {};
  for (const zoneId of normalizedZoneIds) {
    const scene = getEnvironmentSceneLayout(zoneId);
    if (!scene) {
      throw new Error(
        `building-grounding-qa: environment layout missing for zone ${zoneId}`,
      );
    }
    const audit = auditEnvironmentGrounding({
      zoneId,
      detail: true,
      gapThreshold: options.gapThresholdMeters,
      supportBandFraction: options.supportBandFraction,
      boundsOverlapTolerance: options.overlapToleranceMeters,
      limit: options.candidateLimit,
      layouts: [{ layer: 'environment', scene }],
    });
    result[zoneId] = {
      zoneId,
      label: scene.label ?? null,
      layout: scene,
      audit,
    };
  }
  return result;
}

export function buildBuildingGroundingReport({
  zoneIds = BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  gapThresholdMeters,
  supportBandFraction,
  overlapToleranceMeters,
  candidateLimit,
  generatedAt = null,
  zoneAuditsByZone = null,
} = {}) {
  const normalizedZoneIds = normalizeZoneIds(zoneIds);
  const options = normalizeBuildingGroundingOptions({
    gapThresholdMeters,
    supportBandFraction,
    overlapToleranceMeters,
    candidateLimit,
  });
  const audits = zoneAuditsByZone
    ?? collectBuildingGroundingAudits({
      zoneIds: normalizedZoneIds,
      ...options,
    });
  const coverageFailures = [];
  const zones = [];
  const instances = [];
  let candidates = [];
  let overlaps = [];

  if (
    !sameStringSet(
      normalizedZoneIds,
      BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
    )
  ) {
    coverageFailures.push('mapped-zone-set-mismatch');
  }

  for (const zoneId of normalizedZoneIds) {
    const zoneRowFailures = [];
    const source = audits?.[zoneId] ?? null;
    const layout = source?.layout ?? null;
    const audit = source?.audit ?? null;
    const records = Array.isArray(layout?.records) ? layout.records : [];
    const expectedCount = records.length;
    const checkedCount = finiteNumber(audit?.checked) ?? 0;
    const unresolvedCount = finiteNumber(audit?.unresolvedCount) ?? 0;
    const auditCandidateCount = finiteNumber(audit?.candidateCount) ?? 0;
    const meshVertexCount =
      finiteNumber(audit?.analysisModeCounts?.['mesh-vertices']) ?? 0;
    const boundsCornerCount =
      finiteNumber(audit?.analysisModeCounts?.['bounds-corners']) ?? 0;
    const layerCounts = audit?.layerCounts ?? {};

    if (!source || !layout || !audit) {
      zoneRowFailures.push(`zone-audit-missing:${zoneId}`);
    }
    if (expectedCount === 0) {
      zoneRowFailures.push(`zone-environment-record-count-zero:${zoneId}`);
    }
    if (audit?.terrain?.available !== true) {
      zoneRowFailures.push(`zone-terrain-unavailable:${zoneId}`);
    }
    if (checkedCount !== expectedCount) {
      zoneRowFailures.push(`zone-checked-count-mismatch:${zoneId}`);
    }
    if (unresolvedCount !== 0) {
      zoneRowFailures.push(`zone-unresolved-instances:${zoneId}`);
    }
    if (auditCandidateCount !== expectedCount) {
      zoneRowFailures.push(`zone-record-accounting-mismatch:${zoneId}`);
    }
    if (meshVertexCount !== checkedCount) {
      zoneRowFailures.push(
        `zone-mesh-vertex-analysis-incomplete:${zoneId}`,
      );
    }
    if (boundsCornerCount !== 0) {
      zoneRowFailures.push(
        `zone-coarse-bounds-analysis-present:${zoneId}`,
      );
    }
    const nonEnvironmentLayerCount = Object.entries(layerCounts)
      .filter(([layer]) => layer !== 'environment')
      .reduce((total, [, count]) => total + (finiteNumber(count) ?? 0), 0);
    if (
      finiteNumber(layerCounts.environment) !== expectedCount
      || nonEnvironmentLayerCount !== 0
    ) {
      zoneRowFailures.push(`zone-environment-scope-mismatch:${zoneId}`);
    }
    verifyCandidateArrayCounts(zoneId, audit, zoneRowFailures);

    const recordIds = new Set();
    for (const record of records) {
      const instanceId = String(record?.instanceId ?? '');
      if (!instanceId) {
        zoneRowFailures.push(`environment-instance-id-missing:${zoneId}`);
        continue;
      }
      if (recordIds.has(instanceId)) {
        zoneRowFailures.push(
          `duplicate-environment-instance-id:${zoneId}:${instanceId}`,
        );
      }
      recordIds.add(instanceId);
    }

    const mismatchById = collectZoneMismatchCandidates(
      zoneId,
      audit,
      zoneRowFailures,
    );
    const zoneOverlaps = collectZoneOverlaps(
      zoneId,
      audit,
      zoneRowFailures,
    );
    const overlapEndpointIds = new Set();
    for (const overlap of zoneOverlaps) {
      overlapEndpointIds.add(overlap.left.instanceId);
      overlapEndpointIds.add(overlap.right.instanceId);
      if (!recordIds.has(overlap.left.instanceId)) {
        zoneRowFailures.push(
          `overlap-instance-not-in-layout:${zoneId}:${overlap.left.instanceId}`,
        );
      }
      if (!recordIds.has(overlap.right.instanceId)) {
        zoneRowFailures.push(
          `overlap-instance-not-in-layout:${zoneId}:${overlap.right.instanceId}`,
        );
      }
    }

    const zoneClassCounts = {};
    for (const record of records) {
      const instanceId = String(record?.instanceId ?? '');
      if (!instanceId) continue;
      const assetClass = classifySceneAsset(record, 'environment');
      zoneClassCounts[assetClass] = (zoneClassCounts[assetClass] ?? 0) + 1;
      const mismatch = mismatchById.get(instanceId) ?? null;
      const triggers = triggersForEntry(mismatch?.entry);
      const overlapCandidate = overlapEndpointIds.has(instanceId);
      instances.push({
        zoneId,
        instanceId,
        assetId: record?.assetId ?? null,
        assetClass,
        sourceZoneId: record?.sourceZoneId ?? null,
        x: roundNullable(record?.x),
        y: roundNullable(record?.y),
        status: mismatch || overlapCandidate
          ? 'candidate'
          : 'no-diagnostic-candidate',
        supportCandidate: Boolean(mismatch),
        overlapCandidate,
        triggerCodes: triggerCodesFor(triggers),
      });
    }
    for (const [instanceId, mismatch] of mismatchById) {
      if (!recordIds.has(instanceId)) {
        zoneRowFailures.push(
          `candidate-instance-not-in-layout:${zoneId}:${instanceId}`,
        );
      }
      candidates.push(projectCandidate(mismatch.entry, zoneId));
    }
    overlaps.push(...zoneOverlaps);
    coverageFailures.push(...zoneRowFailures);

    zones.push({
      zoneId,
      label: source?.label ?? layout?.label ?? null,
      terrain: {
        available: audit?.terrain?.available === true,
        registered: audit?.terrain?.registered === true,
        source: audit?.terrain?.source ?? null,
        evidenceLevel: audit?.terrain?.evidenceLevel ?? null,
      },
      environmentInstanceCount: expectedCount,
      checkedCount,
      unresolvedCount,
      meshVertexAnalysisCount: meshVertexCount,
      coarseBoundsAnalysisCount: boundsCornerCount,
      environmentClassCounts: zoneClassCounts,
      mismatchCandidateCount: mismatchById.size,
      overlapCandidateCount: zoneOverlaps.length,
      candidateClassCounts: countBy(
        [...mismatchById.values()].map(({ entry }) => entry.assetClass),
      ),
      failures: zoneRowFailures,
    });
  }

  candidates.sort(compareCandidates);
  overlaps.sort(compareOverlaps);
  instances.sort(compareInstances);
  const triageResult = triageBuildingGroundingEvidence({
    candidates,
    overlaps,
    zoneAuditsByZone: audits,
    gapThresholdMeters: options.gapThresholdMeters,
    supportBandFraction: options.supportBandFraction,
    overlapToleranceMeters: options.overlapToleranceMeters,
  });
  candidates = triageResult.candidates;
  overlaps = triageResult.overlaps;

  const triggerCounts = {
    supportFloating: candidates.filter(
      (candidate) => candidate.triggers.supportFloating,
    ).length,
    terrainPenetration: candidates.filter(
      (candidate) => candidate.triggers.terrainPenetration,
    ).length,
    unevenSupport: candidates.filter(
      (candidate) => candidate.triggers.unevenSupport,
    ).length,
    bridgeCandidate: candidates.filter(
      (candidate) => candidate.triggers.bridgeCandidate,
    ).length,
  };
  const groundingFailures = [];
  if (triggerCounts.supportFloating > 0) {
    groundingFailures.push('support-floating-candidates');
  }
  if (triggerCounts.terrainPenetration > 0) {
    groundingFailures.push('terrain-penetration-candidates');
  }
  if (triggerCounts.unevenSupport > 0) {
    groundingFailures.push('uneven-support-candidates');
  }
  if (triggerCounts.bridgeCandidate > 0) {
    groundingFailures.push('bridge-candidate-instances');
  }
  const overlapFailures = overlaps.length > 0
    ? ['environment-aabb-overlap-candidates']
    : [];
  const failureCodes = [
    ...coverageFailures,
    ...groundingFailures,
    ...overlapFailures,
  ];
  const checks = {
    coverage: {
      status: coverageFailures.length === 0 ? 'PASS' : 'FAIL',
      failures: coverageFailures,
      checkedZones: zones.length,
      requiredZones: BUILDING_GROUNDING_REQUIRED_ZONE_IDS.length,
    },
    terrainGrounding: {
      status: groundingFailures.length === 0 ? 'PASS' : 'FAIL',
      failures: groundingFailures,
      candidateCount: candidates.length,
      triggerCounts,
    },
    instanceOverlaps: {
      status: overlapFailures.length === 0 ? 'PASS' : 'FAIL',
      failures: overlapFailures,
      candidateCount: overlaps.length,
    },
  };
  const instanceIdsWithAnyCandidate = new Set([
    ...candidates.map((candidate) => candidate.instanceId),
    ...overlaps.flatMap((overlap) => [
      overlap.left.instanceId,
      overlap.right.instanceId,
    ]),
  ]);
  const summary = {
    zonesExpected: BUILDING_GROUNDING_REQUIRED_ZONE_IDS.length,
    zonesEvaluated: normalizedZoneIds.length,
    mappedZoneSetComplete: sameStringSet(
      normalizedZoneIds,
      BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
    ),
    environmentInstancesExpected: zones.reduce(
      (total, zone) => total + zone.environmentInstanceCount,
      0,
    ),
    environmentInstancesChecked: zones.reduce(
      (total, zone) => total + zone.checkedCount,
      0,
    ),
    unresolvedInstanceCount: zones.reduce(
      (total, zone) => total + zone.unresolvedCount,
      0,
    ),
    meshVertexAnalysisCount: zones.reduce(
      (total, zone) => total + zone.meshVertexAnalysisCount,
      0,
    ),
    coarseBoundsAnalysisCount: zones.reduce(
      (total, zone) => total + zone.coarseBoundsAnalysisCount,
      0,
    ),
    environmentClassCounts: countBy(
      instances.map((instance) => instance.assetClass),
    ),
    mismatchCandidateCount: candidates.length,
    overlapCandidateCount: overlaps.length,
    instancesWithAnyCandidateCount: instanceIdsWithAnyCandidate.size,
    candidateClassCounts: countBy(
      candidates.map((candidate) => candidate.assetClass),
    ),
    triggerCounts,
    pairTypeCounts: countBy(
      overlaps.map((overlap) => overlap.pairType),
    ),
    zoneMismatchCandidateCounts: Object.fromEntries(
      zones.map((zone) => [zone.zoneId, zone.mismatchCandidateCount]),
    ),
    zoneOverlapCandidateCounts: Object.fromEntries(
      zones.map((zone) => [zone.zoneId, zone.overlapCandidateCount]),
    ),
    triageGroundingCandidateCounts:
      triageResult.summary.groundingCandidateCounts,
    triageOverlapCandidateCounts:
      triageResult.summary.overlapCandidateCounts,
    triageCombinedCandidateCounts:
      triageResult.summary.combinedCandidateCounts,
    triagePriorityCounts: triageResult.summary.priorityCounts,
    coarseCompositeAabbArtifactCount:
      triageResult.summary.coarseCompositeAabbArtifactCount,
    triageDecompositionFallbackCount:
      triageResult.summary.groundingDecompositionFallbackCount
      + triageResult.summary.overlapDecompositionFallbackCount,
    priorityChecklistItemCount:
      triageResult.summary.priorityChecklistItemCount,
  };

  return {
    schema: BUILDING_GROUNDING_QA_SCHEMA,
    generatedAt,
    status: failureCodes.length === 0 ? 'PASS' : 'FAIL',
    evidenceBoundary: BUILDING_GROUNDING_EVIDENCE_BOUNDARY,
    failureFallback: BUILDING_GROUNDING_FAILURE_FALLBACK,
    source: {
      environment: 'imports/gayax-environment.json',
      terrain: 'imports/gayax-terrain.json',
      mesh: 'imports/gayax-environment-assets',
      evaluator:
        'scene-grounding-qa.auditEnvironmentGrounding(detail=true, '
        + 'environment-only)',
    },
    scope: {
      requiredZoneIds: [...BUILDING_GROUNDING_REQUIRED_ZONE_IDS],
      evaluatedZoneIds: [...normalizedZoneIds],
    },
    thresholds: toThresholdReport(options),
    triage: triageResult.triage,
    checks,
    failureCodes,
    summary,
    zones,
    priorityChecklist: triageResult.checklist,
    evidenceLedger: triageResult.evidenceLedger,
    candidates,
    overlaps,
    instances,
  };
}

export function validateBuildingGroundingReport(report) {
  const failures = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, failures: ['report-not-object'] };
  }
  if (report.schema !== BUILDING_GROUNDING_QA_SCHEMA) {
    failures.push('schema-mismatch');
  }
  const candidates = Array.isArray(report.candidates)
    ? report.candidates
    : [];
  const overlaps = Array.isArray(report.overlaps) ? report.overlaps : [];
  const instances = Array.isArray(report.instances) ? report.instances : [];
  if (report.summary?.mismatchCandidateCount !== candidates.length) {
    failures.push('mismatch-candidate-count-mismatch');
  }
  if (report.summary?.overlapCandidateCount !== overlaps.length) {
    failures.push('overlap-candidate-count-mismatch');
  }
  if (
    report.summary?.environmentInstancesChecked
    !== instances.length
  ) {
    failures.push('instance-count-mismatch');
  }
  if (report.triage?.schema !== BUILDING_GROUNDING_TRIAGE_SCHEMA) {
    failures.push('triage-schema-mismatch');
  }
  if (
    report.triage?.boundary?.visiblePenetrationConfirmed !== false
    || report.triage?.boundary?.triangleIntersectionPerformed !== false
  ) {
    failures.push('triage-boundary-invalid');
  }
  if (
    report.priorityChecklist?.schema
    !== BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA
  ) {
    failures.push('priority-checklist-schema-mismatch');
  }
  if (!report.evidenceLedger || !Array.isArray(report.evidenceLedger.assets)) {
    failures.push('evidence-ledger-missing');
  }
  const uniqueInstances = new Set(
    instances.map((instance) => instance.instanceId),
  );
  if (uniqueInstances.size !== instances.length) {
    failures.push('duplicate-instance-id');
  }
  if (
    candidates.some(
      (candidate) => candidate.evidenceGrade !== 'C',
    )
    || overlaps.some(
      (overlap) => overlap.evidenceGrade !== 'C',
    )
  ) {
    failures.push('evidence-grade-mismatch');
  }
  const validBuckets = new Set(BUILDING_GROUNDING_TRIAGE_BUCKETS);
  const validPriorities = new Set(BUILDING_GROUNDING_TRIAGE_PRIORITIES);
  for (const candidate of candidates) {
    const triage = candidate.triage;
    if (!triage) {
      failures.push(`candidate-triage-missing:${candidate.instanceId}`);
      continue;
    }
    if (!validBuckets.has(triage.bucket)) {
      failures.push(`candidate-triage-bucket-invalid:${candidate.instanceId}`);
    }
    if (!validPriorities.has(triage.priority)) {
      failures.push(
        `candidate-triage-priority-invalid:${candidate.instanceId}`,
      );
    }
    if (
      triage.evidenceGrade !== 'C'
      || triage.visiblePenetrationConfirmed !== false
    ) {
      failures.push(
        `candidate-triage-evidence-invalid:${candidate.instanceId}`,
      );
    }
    if (
      candidate.assetClass === 'bridge'
      && triage.bucket === 'likely-legitimate'
    ) {
      failures.push(`bridge-cannot-be-likely-legitimate:${candidate.instanceId}`);
    }
    if (triage.bucket === 'likely-legitimate') {
      const geometry = triage.geometryEvidence ?? {};
      if (
        candidate.assetClass !== 'environment-group'
        || geometry.decompositionStatus !== 'complete'
        || geometry.componentAnalysis?.triggeredComponentCount !== 0
      ) {
        failures.push(
          `candidate-likely-legitimate-not-supported:${candidate.instanceId}`,
        );
      }
    }
  }
  const overlapTolerance =
    finiteNumber(report.thresholds?.overlapToleranceMeters) ?? 0.5;
  for (const overlap of overlaps) {
    const triage = overlap.triage;
    if (!triage) {
      failures.push(`overlap-triage-missing:${overlap.pairId}`);
      continue;
    }
    if (!validBuckets.has(triage.bucket)) {
      failures.push(`overlap-triage-bucket-invalid:${overlap.pairId}`);
    }
    if (!validPriorities.has(triage.priority)) {
      failures.push(`overlap-triage-priority-invalid:${overlap.pairId}`);
    }
    if (
      triage.evidenceGrade !== 'C'
      || triage.visiblePenetrationConfirmed !== false
    ) {
      failures.push(`overlap-triage-evidence-invalid:${overlap.pairId}`);
    }
    if (triage.bucket === 'likely-legitimate') {
      const geometry = triage.geometryEvidence ?? {};
      const detail = geometry.detailAnalysis ?? {};
      if (
        geometry.decompositionStatus !== 'complete'
        || detail.status !== 'complete'
        || detail.hitCount !== 0
        || (
          !Number.isFinite(detail.maxMinAxisOverlapMeters)
          || detail.maxMinAxisOverlapMeters > overlapTolerance + 1e-6
        )
      ) {
        failures.push(
          `overlap-likely-legitimate-not-supported:${overlap.pairId}`,
        );
      }
    }
  }
  const countsByBucket = (items) => Object.fromEntries(
    BUILDING_GROUNDING_TRIAGE_BUCKETS.map((bucket) => [
      bucket,
      items.filter((item) => item.triage?.bucket === bucket).length,
    ]),
  );
  const prioritiesOf = (items) => Object.fromEntries(
    BUILDING_GROUNDING_TRIAGE_PRIORITIES.map((priority) => [
      priority,
      items.filter((item) => item.triage?.priority === priority).length,
    ]),
  );
  const expectedSummaryCounts = {
    triageGroundingCandidateCounts: countsByBucket(candidates),
    triageOverlapCandidateCounts: countsByBucket(overlaps),
    triageCombinedCandidateCounts: countsByBucket([
      ...candidates,
      ...overlaps,
    ]),
    triagePriorityCounts: prioritiesOf([...candidates, ...overlaps]),
  };
  for (const [key, expected] of Object.entries(expectedSummaryCounts)) {
    if (JSON.stringify(report.summary?.[key]) !== JSON.stringify(expected)) {
      failures.push(`triage-summary-count-mismatch:${key}`);
    }
  }
  const checklist = report.priorityChecklist;
  const checklistItems = Array.isArray(checklist?.items)
    ? checklist.items
    : [];
  if (
    checklist?.totalItems !== checklistItems.length
    || checklistItems.length !== candidates.length + overlaps.length
  ) {
    failures.push('priority-checklist-count-mismatch');
  }
  if (
    report.summary?.priorityChecklistItemCount
    !== checklistItems.length
  ) {
    failures.push('priority-checklist-summary-mismatch');
  }
  if (
    report.summary?.coarseCompositeAabbArtifactCount
    !== overlaps.filter(
      (overlap) => overlap.triage?.bucket === 'likely-legitimate',
    ).length
  ) {
    failures.push('triage-coarse-artifact-count-mismatch');
  }
  for (const bucket of BUILDING_GROUNDING_TRIAGE_BUCKETS) {
    const bucketItems = checklistItems.filter(
      (item) => item.bucket === bucket,
    );
    if (checklist?.buckets?.[bucket]?.count !== bucketItems.length) {
      failures.push(`priority-checklist-bucket-count-mismatch:${bucket}`);
    }
    for (const priority of BUILDING_GROUNDING_TRIAGE_PRIORITIES) {
      const count = bucketItems.filter(
        (item) => item.priority === priority,
      ).length;
      if (
        checklist?.buckets?.[bucket]?.priorityCounts?.[priority] !== count
      ) {
        failures.push(
          `priority-checklist-priority-count-mismatch:${bucket}:${priority}`,
        );
      }
    }
  }
  const checkedKeys = new Set();
  for (const item of checklistItems) {
    const key = `${item.itemType}:${item.zoneId}:${item.id}`;
    if (checkedKeys.has(key)) {
      failures.push(`priority-checklist-item-duplicate:${key}`);
    }
    checkedKeys.add(key);
    if (
      !validBuckets.has(item.bucket)
      || !validPriorities.has(item.priority)
      || item.evidenceGrade !== 'C'
      || item.visiblePenetrationConfirmed !== false
    ) {
      failures.push(`priority-checklist-item-invalid:${key}`);
    }
  }
  for (const candidate of candidates) {
    const key = `grounding-candidate:${candidate.zoneId}:${candidate.instanceId}`;
    if (!checkedKeys.has(key)) {
      failures.push(`priority-checklist-candidate-missing:${key}`);
    }
  }
  for (const overlap of overlaps) {
    const key = `overlap-candidate:${overlap.zoneId}:${overlap.pairId}`;
    if (!checkedKeys.has(key)) {
      failures.push(`priority-checklist-overlap-missing:${key}`);
    }
  }
  const failureCodes = Array.isArray(report.failureCodes)
    ? report.failureCodes
    : null;
  if (!failureCodes) {
    failures.push('failure-codes-missing');
  } else {
    const expectedStatus = failureCodes.length === 0 ? 'PASS' : 'FAIL';
    if (report.status !== expectedStatus) {
      failures.push('status-failure-codes-mismatch');
    }
  }
  if (report.status !== 'PASS' && report.status !== 'FAIL') {
    failures.push('status-invalid');
  }
  return {
    valid: failures.length === 0,
    failures,
  };
}

export default {
  BUILDING_GROUNDING_QA_SCHEMA,
  BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  BUILDING_GROUNDING_ASSET_CLASSES,
  BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
  BUILDING_GROUNDING_EVIDENCE_BOUNDARY,
  BUILDING_GROUNDING_FAILURE_FALLBACK,
  BUILDING_GROUNDING_TRIAGE_SCHEMA,
  BUILDING_GROUNDING_TRIAGE_BUCKETS,
  BUILDING_GROUNDING_TRIAGE_PRIORITIES,
  BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  BUILDING_GROUNDING_TRIAGE_RULES,
  BUILDING_GROUNDING_TRIAGE_BOUNDARY,
  BUILDING_GROUNDING_TRIAGE_FALLBACK,
  normalizeBuildingGroundingOptions,
  collectBuildingGroundingAudits,
  buildBuildingGroundingReport,
  validateBuildingGroundingReport,
};
