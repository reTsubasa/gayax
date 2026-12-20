import path from 'node:path';

import {
  ENVIRONMENT_ZONE_IDS,
  getEnvironmentAssetArchive,
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} from './environment-assets.js';
import {
  SCENE_GROUNDING_CATEGORY_POLICY,
  resolveSceneGroundingTobTypePolicy,
} from './environment-layout.js';
import {
  getZone,
  listSpawnGroups,
} from './game-data.js';
import {
  createZoneMobRuntime,
} from './mob-runtime.js';
import {
  listPatrolNodes,
} from './patrol-nodes.js';
import {
  buildSceneGroundingReport,
  classifySceneAsset,
} from './scene-grounding-qa.js';
import {
  getTerrain,
  getTerrainTinfo,
} from './terrain.js';
import {
  terrainTileIndex,
} from './terrain-format.js';
import {
  getTerrainHeightSampler,
} from './terrain-height.js';

export const RF_W027_SCHEMA =
  'gayax-rf-w027-scene-grounding-attribution-v1';
export const RF_W027_ISSUE = '#95';
export const RF_W027_WORK_ITEM = 'RF-W027';
export const RF_W027_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W027_PRE_MAPPING = Object.freeze({
  version: 'v0.4.1',
  changeId: 'V041-02',
  note: '报告预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W027_DETAIL_LIMIT = 40000;
export const RF_W027_ANCHOR_TOLERANCE = 0.0005;
export const RF_W027_RUNTIME_NOW_MS = 1_000_000_000_000;
export const RF_W027_RUNTIME_SEED_BASE = 0x9e37_79b9;
export const RF_W027_GAP_THRESHOLD = 3;
export const RF_W027_NPC_OUTLIER_THRESHOLD = 10;
export const RF_W027_PATROL_OUTLIER_THRESHOLD = 10;
const RF_W027_TABLE_Z_RETAINING_REASONS = Object.freeze([
  'radius-zero-preserve-table-z',
  'radius-zero-table-z',
  'sampled-water-table-z',
]);

export const RF_W027_ORIGINAL_ANCHORS = Object.freeze([
  {
    evidenceId: 'E70',
    grade: 'A/B',
    scope: 'TOB/GOB pivot-elevation contract and NPC spawn/movement Z resolver',
    requirement:
      'Buildings/groups preserve source pivot and elevationWorld; scatter/vegetation '
      + 'anchor to terrain; radius<=0, water, out-of-bounds and missing-heightmap '
      + 'spawn branches retain table Z, while sampled land uses bilinear terrain Z.',
    acceptance:
      'No source elevation or pivot may be overwritten without A-grade original '
      + 'collision/render evidence; runtime branch behavior must match the resolver.',
  },
  {
    evidenceId: 'E77',
    grade: 'A/B',
    scope: 'TOB spatial tree and NiAVObject propagation/collision flags',
    requirement:
      'Bit 0 is m_bAppCulled; bits 1-3 are propagation; propagate=4 skips collision. '
      + 'Bridge pier geometry such as building-ge-bridge05 must not be forced to terrain.',
    acceptance:
      'Candidate diagnostics preserve source transforms and report bridge geometry '
      + 'without relocating it.',
  },
  {
    evidenceId: 'E80',
    grade: 'A/B/C',
    scope: 'Modern type3 ground surface and Zone 599 selector offset',
    requirement:
      'Modern NIF ground material is self-contained; Zone 599 zones.txt Y+10 chunk '
      + 'offset is a selector fact, not an implicit grounding correction.',
    acceptance:
      'No implicit Y-10 shift, terrain overwrite or base-map replacement is applied.',
  },
  {
    evidenceId: 'E106',
    grade: 'A-for-protocol',
    scope: 'Combat, item, drop-held and protocol state machine',
    requirement:
      'This evidence does not define scene grounding, pivot or elevation rules and '
      + 'must not be used as a height-change basis.',
    acceptance:
      'No grounding or height change cites E106.',
  },
  {
    evidenceId: 'E131',
    grade: 'A/B/C',
    scope: 'Scene placement/transform contract and grounding root causes',
    requirement:
      'Keep 12,873 mapped records distinct from 23 raw archive exceptions; all '
      + 'grounding candidates remain C-level screening evidence until original '
      + 'collision/render proof exists.',
    acceptance:
      'Candidate arrays are complete, deterministic and explicitly separated from '
      + 'raw unresolved/OOB records.',
  },
  {
    evidenceId: 'E132',
    grade: 'A/B/C',
    scope: 'Canonical 499 composition and Zone 410 identity',
    requirement:
      'Canonical 499 composition adds Zone 410 (8 environment + 9 vegetation + 13 '
      + 'scatter records) with coordinate conversion; it is a composition scope '
      + 'difference, not a grounding height rule.',
    acceptance:
      'RF-W027 preserves the reported 12,873 mapped baseline and records the '
      + 'composition difference without silently merging records.',
  },
]);

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 4) {
  const number = finiteNumber(value);
  return number === null ? null : round(number, digits);
}

function compareText(left, right) {
  const leftText = String(left ?? '');
  const rightText = String(right ?? '');
  return leftText < rightText ? -1 : leftText > rightText ? 1 : 0;
}

function compareZoneIds(left, right) {
  return Number(left) - Number(right) || compareText(left, right);
}

function histogram(values, keyResolver) {
  const counts = new Map();
  for (const value of values) {
    const key = String(keyResolver(value) ?? 'unknown');
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => compareText(left, right)),
  );
}

function topCounts(values, keyResolver, limit = 20) {
  const counts = histogram(values, keyResolver);
  return Object.entries(counts)
    .map(([key, count]) => ({ key, count }))
    .sort((left, right) => (
      right.count - left.count || compareText(left.key, right.key)
    ))
    .slice(0, limit);
}

function assetCounts(values, limit = 20) {
  return topCounts(values, (entry) => entry.assetId ?? 'unknown', limit)
    .map((entry) => ({ assetId: entry.key, count: entry.count }));
}

function normalizeClassPair(left, right) {
  return [String(left ?? 'unknown'), String(right ?? 'unknown')]
    .sort(compareText)
    .join('|');
}

function normalizeAssetPair(left, right) {
  return [String(left ?? 'unknown'), String(right ?? 'unknown')]
    .sort(compareText)
    .join('|');
}

function placementPolicy(candidate) {
  const status = candidate?.placementStatus ?? {};
  if (status.terrainAnchored === true) {
    return 'terrain-anchored-origin';
  }
  if (status.elevationAuthoritative === true) {
    return 'source-elevation-authoritative';
  }
  if (candidate?.layer === 'scatter' || candidate?.layer === 'vegetation') {
    return 'terrain-anchored-origin';
  }
  if (finiteNumber(candidate?.elevationWorld) !== null) {
    return 'source-elevation-authoritative';
  }
  return 'unknown';
}

function triggerFlags(candidate) {
  return {
    supportFloating: candidate?.supportFloatingCandidate === true,
    terrainPenetration: candidate?.terrainPenetrationCandidate === true,
    unevenSupport: candidate?.unevenSupportCandidate === true,
    bridgeCandidate: candidate?.bridgeCandidate === true,
  };
}

function compactEnvironmentCandidate(candidate, zoneId) {
  const policy = placementPolicy(candidate);
  const originTerrainZ = finiteNumber(candidate?.originTerrainZ);
  const placementBaseY = finiteNumber(candidate?.placementBaseY);
  const elevationWorld = finiteNumber(candidate?.elevationWorld);
  const supportBandMinY = finiteNumber(candidate?.supportBandMinY);
  const supportBandMaxY = finiteNumber(candidate?.supportBandMaxY);
  const anchorError = policy === 'terrain-anchored-origin'
    && originTerrainZ !== null
    && supportBandMinY !== null
    ? round(Math.abs(supportBandMinY - originTerrainZ))
    : null;
  const sourceBaseError = policy === 'source-elevation-authoritative'
    && placementBaseY !== null
    && elevationWorld !== null
    ? round(Math.abs(placementBaseY - elevationWorld))
    : null;
  let attributionCode;
  let disposition;
  if (
    policy === 'terrain-anchored-origin'
    && anchorError !== null
    && anchorError <= RF_W027_ANCHOR_TOLERANCE
  ) {
    attributionCode = 'terrain-anchored-origin-exact-footprint-support';
    disposition =
      'origin matches terrain within rounding tolerance; mismatch is a C-level '
      + 'footprint/slope support heuristic candidate';
  } else if (policy === 'terrain-anchored-origin') {
    attributionCode = 'terrain-anchored-origin-offset';
    disposition =
      'origin-to-support-band offset exceeds quantization tolerance; keep open';
  } else if (policy === 'source-elevation-authoritative') {
    attributionCode = 'source-elevation-authoritative-support';
    disposition =
      'source pivot/elevation policy preserved; requires original render or '
      + 'collision proof before any relocation';
  } else {
    attributionCode = 'placement-policy-unresolved';
    disposition = 'placement policy unavailable; keep open';
  }
  const boundsMin = candidate?.worldBounds?.min;
  const boundsMax = candidate?.worldBounds?.max;
  return {
    instanceId: candidate?.instanceId ?? null,
    zoneId: String(zoneId),
    assetId: candidate?.assetId ?? null,
    assetClass: candidate?.assetClass ?? null,
    layer: candidate?.layer ?? null,
    kind: candidate?.kind ?? null,
    sourceZoneId: candidate?.sourceZoneId ?? null,
    sourceFile: candidate?.sourceFile ?? null,
    x: roundNullable(candidate?.x),
    y: roundNullable(candidate?.y),
    yawRadians: roundNullable(candidate?.yawRadians),
    scale: roundNullable(candidate?.scale),
    placementPolicy: policy,
    bridgeRelated: candidate?.bridgeRelated === true,
    triggers: triggerFlags(candidate),
    anchorError,
    sourceBaseError,
    geometry: {
      originTerrainZ: roundNullable(originTerrainZ),
      placementBaseY: roundNullable(placementBaseY),
      elevationWorld: roundNullable(elevationWorld),
      supportBandMinY: roundNullable(supportBandMinY),
      supportBandMaxY: roundNullable(supportBandMaxY),
      supportGapMin: roundNullable(candidate?.supportGapMin),
      supportGapMax: roundNullable(candidate?.supportGapMax),
      supportGapRange: roundNullable(candidate?.supportGapRange),
      meshTerrainGapMin: roundNullable(candidate?.meshTerrainGapMin),
      meshTerrainGapMax: roundNullable(candidate?.meshTerrainGapMax),
      worldBoundsYMin: Array.isArray(boundsMin)
        ? roundNullable(boundsMin[1])
        : null,
      worldBoundsYMax: Array.isArray(boundsMax)
        ? roundNullable(boundsMax[1])
        : null,
    },
    attributionCode,
    disposition,
    evidenceGrade: 'C',
  };
}

function compactOverlapSide(side) {
  return {
    instanceId: side?.instanceId ?? null,
    assetId: side?.assetId ?? null,
    assetClass: side?.assetClass ?? null,
    layer: side?.layer ?? null,
    kind: side?.kind ?? null,
  };
}

function compactBoundsOverlap(candidate, zoneId) {
  const left = compactOverlapSide(candidate?.left);
  const right = compactOverlapSide(candidate?.right);
  return {
    pairId: candidate?.pairId
      ?? `${left.instanceId ?? 'unknown'}|${right.instanceId ?? 'unknown'}`,
    zoneId: String(zoneId),
    pairClass: normalizeClassPair(left.assetClass, right.assetClass),
    assetPair: normalizeAssetPair(left.assetId, right.assetId),
    left,
    right,
    overlap: candidate?.overlap
      ? {
        x: roundNullable(candidate.overlap.x),
        y: roundNullable(candidate.overlap.y),
        z: roundNullable(candidate.overlap.z),
        maxAxis: candidate.overlap.maxAxis ?? null,
        maxExtent: roundNullable(candidate.overlap.maxExtent),
        volume: roundNullable(candidate.overlap.volume),
      }
      : null,
    attributionCode: 'world-aabb-overlap-screening',
    disposition:
      'rotated/composite AABB overlap is C-level screening evidence; visible '
      + 'interpenetration is not proven',
    evidenceGrade: 'C',
  };
}

function maxAbsoluteSupportGap(candidate) {
  return Math.max(
    Math.abs(candidate?.supportGapMin ?? 0),
    Math.abs(candidate?.supportGapMax ?? 0),
  );
}

function compareCandidateSeverity(left, right) {
  return maxAbsoluteSupportGap(right) - maxAbsoluteSupportGap(left)
    || compareZoneIds(left.zoneId, right.zoneId)
    || compareText(left.instanceId, right.instanceId);
}

function rawRecordToken(sourceFile, fallback) {
  if (!sourceFile) return fallback;
  return path.posix.basename(String(sourceFile), '.tob');
}

function compactRawException(record, category, layerPrefix) {
  const modernZoneId = finiteNumber(record?.modernZoneId);
  const sourceZoneId = finiteNumber(record?.sourceZoneId);
  const token = rawRecordToken(record?.sourceFile, `zone${sourceZoneId ?? 'unknown'}`);
  const instanceId = record?.instanceId
    ?? `${modernZoneId ?? 'unknown'}:${layerPrefix}:${token}:${record?.recordIndex ?? 'unknown'}`;
  const raw = record?.raw ?? {};
  const coordinate = record?.coordinate ?? {};
  return {
    instanceId: String(instanceId),
    category,
    status: record?.status ?? record?.reason ?? 'unresolved',
    reason: record?.reason ?? null,
    kind: record?.kind ?? null,
    assetId: record?.assetId ?? null,
    modernZoneId,
    sourceZoneId,
    sourceFile: record?.sourceFile ?? null,
    recordIndex: finiteNumber(record?.recordIndex),
    type: finiteNumber(record?.type),
    typeLabel: record?.typeLabel ?? null,
    rawModelId: finiteNumber(record?.id),
    flags: finiteNumber(record?.flags),
    inModernBounds: typeof record?.inModernBounds === 'boolean'
      ? record.inModernBounds
      : null,
    serverWorldX: roundNullable(coordinate.serverWorldX),
    serverWorldY: roundNullable(coordinate.serverWorldY),
    elevationWorld: roundNullable(coordinate.elevationWorld),
    clientWorldX: roundNullable(raw.clientWorldX),
    clientWorldY: roundNullable(raw.clientWorldY),
    rawElevation: roundNullable(raw.elevation),
    transformA: roundNullable(raw.transformA),
    transformB: roundNullable(raw.transformB),
    boundExtent: roundNullable(raw.boundExtent),
  };
}

export function buildRawExceptionScope(
  archive = getEnvironmentAssetArchive(),
) {
  const groups = [
    {
      category: 'environmentOutOfBounds',
      prefix: 'e',
      records: archive?.outOfBoundsRecords ?? [],
    },
    {
      category: 'scatterOutOfBounds',
      prefix: 's',
      records: archive?.scatter?.outOfBoundsRecords ?? [],
    },
    {
      category: 'vegetationUnresolved',
      prefix: 'v',
      records: archive?.vegetation?.unresolvedReferences ?? [],
    },
    {
      category: 'scatterUnresolved',
      prefix: 's',
      records: archive?.scatter?.unresolvedReferences ?? [],
    },
  ];
  const records = [];
  const counts = {};
  for (const group of groups) {
    const normalized = group.records
      .map((record) => compactRawException(
        record,
        group.category,
        group.prefix,
      ))
      .sort((left, right) => (
        (left.modernZoneId ?? 0) - (right.modernZoneId ?? 0)
        || (left.sourceZoneId ?? 0) - (right.sourceZoneId ?? 0)
        || (left.recordIndex ?? 0) - (right.recordIndex ?? 0)
        || compareText(left.instanceId, right.instanceId)
      ));
    counts[group.category] = normalized.length;
    records.push(...normalized);
  }
  counts.total = records.length;
  return {
    source: 'imports/gayax-environment.json',
    anchor: 'E131 R04',
    counts,
    scopeBoundary:
      'Raw unresolved and out-of-modern-bounds records are excluded from the '
      + '12,873 mapped grounding audit; they are data exceptions, not grounding '
      + 'failures or successes.',
    records,
  };
}

export function attributeEnvironmentGrounding(reportZones = {}) {
  const zoneIds = Object.keys(reportZones ?? {}).sort(compareZoneIds);
  const mismatchCandidates = [];
  const floatingCandidates = [];
  const bridgeCandidates = [];
  const boundsOverlaps = [];
  const byZone = {};
  const reported = {
    checked: 0,
    unresolved: 0,
    bridgeRelated: 0,
    floating: 0,
    penetration: 0,
    boundsOverlap: 0,
  };
  const completeness = {};

  for (const zoneId of zoneIds) {
    const environment = reportZones?.[zoneId]?.environment ?? {};
    const zoneMismatch = (environment.groundingMismatchCandidates ?? [])
      .map((candidate) => compactEnvironmentCandidate(candidate, zoneId));
    const zoneFloating = (environment.floatingCandidates ?? [])
      .map((candidate) => compactEnvironmentCandidate(candidate, zoneId));
    const zoneBridge = (environment.bridgeCandidates ?? [])
      .map((candidate) => compactEnvironmentCandidate(candidate, zoneId));
    const zoneOverlaps = (environment.boundsOverlapCandidates ?? [])
      .map((candidate) => compactBoundsOverlap(candidate, zoneId));
    mismatchCandidates.push(...zoneMismatch);
    floatingCandidates.push(...zoneFloating);
    bridgeCandidates.push(...zoneBridge);
    boundsOverlaps.push(...zoneOverlaps);
    reported.checked += environment.checked ?? 0;
    reported.unresolved += environment.unresolvedCount ?? 0;
    reported.bridgeRelated += environment.bridgeRelatedCount ?? 0;
    reported.floating += environment.supportFloatingCandidateCount ?? 0;
    reported.penetration += environment.terrainPenetrationCandidateCount ?? 0;
    reported.boundsOverlap += environment.boundsOverlapCandidateCount ?? 0;
    const zoneCompleteness = {
      floating: zoneFloating.length
        === (environment.supportFloatingCandidateCount ?? 0),
      penetration: (environment.terrainPenetrationCandidates ?? []).length
        === (environment.terrainPenetrationCandidateCount ?? 0),
      mismatch: zoneMismatch.length
        === (environment.groundingMismatchCandidateCount ?? 0),
      boundsOverlap: zoneOverlaps.length
        === (environment.boundsOverlapCandidateCount ?? 0),
    };
    completeness[zoneId] = {
      candidateArraysComplete: Object.values(zoneCompleteness).every(Boolean),
      ...zoneCompleteness,
      candidateArrayLengths: {
        floating: zoneFloating.length,
        penetration: (environment.terrainPenetrationCandidates ?? []).length,
        mismatch: zoneMismatch.length,
        boundsOverlap: zoneOverlaps.length,
      },
      reportedCounts: {
        floating: environment.supportFloatingCandidateCount ?? 0,
        penetration: environment.terrainPenetrationCandidateCount ?? 0,
        mismatch: environment.groundingMismatchCandidateCount ?? 0,
        boundsOverlap: environment.boundsOverlapCandidateCount ?? 0,
      },
    };
    byZone[zoneId] = {
      zoneId,
      checked: environment.checked ?? 0,
      unresolved: environment.unresolvedCount ?? 0,
      bridgeRelated: environment.bridgeRelatedCount ?? 0,
      floating: environment.supportFloatingCandidateCount ?? 0,
      terrainPenetration: environment.terrainPenetrationCandidateCount ?? 0,
      unevenSupport: environment.unevenSupportCandidateCount ?? 0,
      groundingMismatch: environment.groundingMismatchCandidateCount ?? 0,
      boundsOverlap: environment.boundsOverlapCandidateCount ?? 0,
      mismatchPolicies: histogram(
        zoneMismatch,
        (entry) => entry.placementPolicy,
      ),
      mismatchAssetClasses: histogram(
        zoneMismatch,
        (entry) => entry.assetClass,
      ),
    };
  }

  mismatchCandidates.sort((left, right) => (
    compareZoneIds(left.zoneId, right.zoneId)
    || compareText(left.instanceId, right.instanceId)
  ));
  floatingCandidates.sort(compareCandidateSeverity);
  bridgeCandidates.sort(compareCandidateSeverity);
  boundsOverlaps.sort((left, right) => (
    compareZoneIds(left.zoneId, right.zoneId)
    || compareText(left.pairId, right.pairId)
  ));

  const penetrationCandidates = mismatchCandidates.filter(
    (entry) => entry.triggers.terrainPenetration,
  );
  const anchors = mismatchCandidates.filter(
    (entry) => entry.placementPolicy === 'terrain-anchored-origin',
  );
  const anchoredOffsets = anchors.filter(
    (entry) => (
      entry.anchorError === null
      || entry.anchorError > RF_W027_ANCHOR_TOLERANCE
    ),
  );
  const anchorErrors = anchors
    .map((entry) => entry.anchorError)
    .filter(Number.isFinite);
  const overlapPairClasses = histogram(
    boundsOverlaps,
    (entry) => entry.pairClass,
  );
  const overlapAssetPairs = topCounts(
    boundsOverlaps,
    (entry) => entry.assetPair,
    25,
  ).map((entry) => ({ assetPair: entry.key, count: entry.count }));
  const mismatchPolicyCounts = histogram(
    mismatchCandidates,
    (entry) => entry.placementPolicy,
  );
  const mismatchPolicyByZone = Object.fromEntries(
    zoneIds.map((zoneId) => [
      zoneId,
      histogram(
        mismatchCandidates.filter((entry) => entry.zoneId === zoneId),
        (entry) => entry.placementPolicy,
      ),
    ]),
  );
  const mismatchAssetClassCounts = histogram(
    mismatchCandidates,
    (entry) => entry.assetClass,
  );
  const mismatchPolicyByAssetClass = histogram(
    mismatchCandidates,
    (entry) => `${entry.placementPolicy}|${entry.assetClass}`,
  );
  const triggerCounts = {
    floating: floatingCandidates.length,
    terrainPenetration: penetrationCandidates.length,
    unevenSupport: mismatchCandidates.filter(
      (entry) => entry.triggers.unevenSupport,
    ).length,
    bridge: bridgeCandidates.length,
  };
  const triggerPolicyCrossTab = histogram(
    mismatchCandidates,
    (entry) => {
      const flags = [];
      if (entry.triggers.supportFloating) flags.push('floating');
      if (entry.triggers.terrainPenetration) flags.push('penetration');
      if (entry.triggers.unevenSupport) flags.push('uneven');
      return `${entry.placementPolicy}|${flags.join('+') || 'none'}`;
    },
  );
  const anchorPolicySplit = {
    terrainAnchored: anchors.length,
    sourceElevationAuthoritative: mismatchPolicyCounts[
      'source-elevation-authoritative'
    ] ?? 0,
    unknown: mismatchPolicyCounts.unknown ?? 0,
    terrainAnchoredWithinTolerance:
      anchors.length - anchoredOffsets.length,
    terrainAnchoredOutsideTolerance: anchoredOffsets.length,
    maxAnchorError: anchorErrors.length ? round(Math.max(...anchorErrors)) : null,
    anchorTolerance: RF_W027_ANCHOR_TOLERANCE,
  };

  return {
    reported,
    completeness: {
      allCandidateArraysComplete: Object.values(completeness).every(
        (entry) => entry.candidateArraysComplete,
      ),
      byZone: completeness,
    },
    summary: {
      checked: reported.checked,
      unresolved: reported.unresolved,
      bridgeRelated: reported.bridgeRelated,
      floatingCandidates: reported.floating,
      terrainPenetrationCandidates: reported.penetration,
      unevenSupportCandidates: triggerCounts.unevenSupport,
      groundingMismatchCandidates: mismatchCandidates.length,
      boundsOverlapCandidates: reported.boundsOverlap,
      policySplit: anchorPolicySplit,
      triggerCounts,
    },
    byZone,
    mismatchAttribution: {
      total: mismatchCandidates.length,
      uniqueInstanceCount: new Set(
        mismatchCandidates.map((entry) => entry.instanceId),
      ).size,
      policyCounts: mismatchPolicyCounts,
      policyByZone: mismatchPolicyByZone,
      assetClassCounts: mismatchAssetClassCounts,
      policyByAssetClass: mismatchPolicyByAssetClass,
      triggerPolicyCrossTab,
      anchorPolicySplit,
      topAssets: assetCounts(mismatchCandidates, 25),
      anchoredTopAssets: assetCounts(anchors, 20),
      sourceElevationTopAssets: assetCounts(
        mismatchCandidates.filter(
          (entry) => entry.placementPolicy === 'source-elevation-authoritative',
        ),
        20,
      ),
      candidates: mismatchCandidates,
    },
    floating: {
      count: floatingCandidates.length,
      byZone: histogram(floatingCandidates, (entry) => entry.zoneId),
      byAssetClass: histogram(
        floatingCandidates,
        (entry) => entry.assetClass,
      ),
      byAssetId: histogram(floatingCandidates, (entry) => entry.assetId),
      policyCounts: histogram(
        floatingCandidates,
        (entry) => entry.placementPolicy,
      ),
      candidates: floatingCandidates,
    },
    penetration: {
      count: penetrationCandidates.length,
      byZone: histogram(penetrationCandidates, (entry) => entry.zoneId),
      byAssetClass: histogram(
        penetrationCandidates,
        (entry) => entry.assetClass,
      ),
      byAssetId: histogram(
        penetrationCandidates,
        (entry) => entry.assetId,
      ),
      policyCounts: histogram(
        penetrationCandidates,
        (entry) => entry.placementPolicy,
      ),
      policyByAssetClass: histogram(
        penetrationCandidates,
        (entry) => `${entry.placementPolicy}|${entry.assetClass}`,
      ),
      topAssets: assetCounts(penetrationCandidates, 25),
      examples: [...penetrationCandidates]
        .sort(compareCandidateSeverity)
        .slice(0, 20),
      allCandidatesIncludedInMismatchIndex: true,
    },
    bridge: {
      relatedCount: reported.bridgeRelated,
      candidateCount: bridgeCandidates.length,
      byZone: histogram(bridgeCandidates, (entry) => entry.zoneId),
      byAssetId: histogram(bridgeCandidates, (entry) => entry.assetId),
      candidates: bridgeCandidates,
    },
    boundsOverlap: {
      count: boundsOverlaps.length,
      byZone: histogram(boundsOverlaps, (entry) => entry.zoneId),
      byPairClass: overlapPairClasses,
      topAssetPairs: overlapAssetPairs,
      attributionCode: 'world-aabb-overlap-screening',
      disposition:
        '609 world AABB overlap pairs remain C-level screening candidates; '
        + 'rotated or composite geometry may legitimately overlap without '
        + 'visible mesh interpenetration',
      candidates: boundsOverlaps,
    },
  };
}

export function createRfW027Random(seed) {
  let state = (Number(seed) >>> 0) || 0x6d2b_79f5;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function spawnPolicyRuntimeRule(policy) {
  switch (policy) {
    case 'no-mob-or-non-npc':
      return 'not-materialized-by-runtime';
    case 'radius-zero-table-z':
      return 'table-z-retained-by-radius-zero-rule';
    case 'sampled-water-table-z':
      return 'table-z-retained-by-water-rule';
    case 'out-of-bounds-table-z':
      return 'table-z-retained-by-out-of-bounds-rule';
    case 'terrain-missing-table-z':
      return 'table-z-retained-by-missing-terrain-rule';
    case 'sampled-land-terrain-z':
      return 'terrain-z-recomputed-by-land-rule';
    default:
      return 'unknown-runtime-rule';
  }
}

export function classifySpawnGroupPolicy(group, {
  terrain = null,
  tinfo = null,
  sampler = null,
} = {}) {
  const x = finiteNumber(group?.localX);
  const y = finiteNumber(group?.localY);
  const tableZ = finiteNumber(group?.z);
  const radiusValue = finiteNumber(group?.radius);
  const radius = radiusValue === null ? 0 : Math.floor(radiusValue);
  const mobs = Array.isArray(group?.mobs) ? group.mobs : [];
  const type = group?.type === undefined || group?.type === null
    ? 'SPAWN_NPC'
    : String(group.type);
  const hasMobs = mobs.length > 0;
  const activeSampler = sampler
    ?? (terrain && x !== null && y !== null
      ? getTerrainHeightSampler(terrain)
      : null);
  const sample = activeSampler && x !== null && y !== null
    ? activeSampler.sample(x, y)
    : null;
  const terrainZ = finiteNumber(sample?.z);
  const tile = terrain && x !== null && y !== null
    ? terrainTileIndex(terrain, x, y)
    : null;
  let sampledWater = false;
  if (terrain && tinfo && tile) {
    const fileRow = terrain.height - 1 - tile.y;
    const tileByte = tinfo[fileRow * terrain.width + tile.x];
    sampledWater = (tileByte & 7) === 5;
  }
  let policy;
  if (type !== 'SPAWN_NPC' || !hasMobs) {
    policy = 'no-mob-or-non-npc';
  } else if (radius <= 0) {
    policy = 'radius-zero-table-z';
  } else if (terrain && x !== null && y !== null && !tile) {
    policy = 'out-of-bounds-table-z';
  } else if (sampledWater) {
    policy = 'sampled-water-table-z';
  } else if (terrainZ === null) {
    policy = 'terrain-missing-table-z';
  } else {
    policy = 'sampled-land-terrain-z';
  }
  const delta = tableZ !== null && terrainZ !== null
    ? terrainZ - tableZ
    : null;
  return {
    policy,
    runtimeRule: spawnPolicyRuntimeRule(policy),
    hasMobs,
    mobCount: mobs.length,
    radius,
    tableZ: roundNullable(tableZ),
    terrainZ: roundNullable(terrainZ),
    delta: roundNullable(delta),
    absoluteDelta: delta === null ? null : round(Math.abs(delta)),
    sampledWater,
    tileInBounds: Boolean(tile),
  };
}

function compactNpcOutlier(outlier, group, classification) {
  const zoneId = String(outlier?.zoneId ?? group?.zoneId ?? 'unknown');
  const groupId = outlier?.groupId ?? group?.id ?? null;
  return {
    zoneId,
    groupId,
    type: group?.type ?? null,
    localX: roundNullable(outlier?.localX ?? group?.localX),
    localY: roundNullable(outlier?.localY ?? group?.localY),
    tableZ: roundNullable(outlier?.tableZ ?? group?.z),
    terrainZ: classification.terrainZ,
    delta: classification.delta,
    absoluteDelta: classification.absoluteDelta,
    radius: classification.radius,
    mobCount: classification.mobCount,
    patrolPathId: finiteNumber(group?.patrolPathId) ?? 0,
    policy: classification.policy,
    runtimeRule: classification.runtimeRule,
    disposition:
      classification.policy === 'sampled-land-terrain-z'
        ? 'runtime resolver recomputes sampled land Z'
        : classification.policy === 'no-mob-or-non-npc'
          ? 'not an active NPC entity; excluded from runtime materialization'
          : 'table Z retained by E70 original branch; original placement proof remains open',
    evidenceGrade: 'A-for-terrain-and-policy',
  };
}

export function probeNpcRuntimePlacements({
  zoneIds = ENVIRONMENT_ZONE_IDS,
} = {}) {
  const orderedZoneIds = [...new Set(zoneIds.map(String))].sort(compareZoneIds);
  const aggregateReasons = new Map();
  const aggregateOverReasons = new Map();
  const over10Groups = new Set();
  const byZone = {};
  let sourceGroups = 0;
  let materializedEntities = 0;
  let over10Entities = 0;
  let unresolvedTerrainSamples = 0;
  let landResolvedOver10Entities = 0;
  let maxAbsoluteDelta = 0;
  let maxAbsoluteDeltaEntityId = null;

  for (const zoneId of orderedZoneIds) {
    const terrain = getTerrain(zoneId);
    const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
    const seed = (RF_W027_RUNTIME_SEED_BASE ^ Number(zoneId)) >>> 0;
    const runtime = createZoneMobRuntime(zoneId, {
      random: createRfW027Random(seed),
      now: () => RF_W027_RUNTIME_NOW_MS,
      strictSpawnLayout: false,
    });
    const zone299Grounding = runtime.stats.zone299Grounding
      ? structuredClone(runtime.stats.zone299Grounding)
      : null;
    const reasonCounts = new Map();
    const overReasonCounts = new Map();
    const zoneOver10Groups = new Set();
    const over10Samples = [];
    let zoneOver10 = 0;
    let zoneMaxAbsoluteDelta = 0;
    let zoneMaxEntityId = null;
    for (const entity of runtime.entities) {
      const reason = entity.resolutionReason
        ?? entity.zResolution?.reason
        ?? 'unknown';
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
      aggregateReasons.set(reason, (aggregateReasons.get(reason) ?? 0) + 1);
      const sample = sampler ? sampler.sample(entity.x, entity.y) : null;
      const terrainZ = finiteNumber(sample?.z);
      if (terrainZ === null) {
        unresolvedTerrainSamples += 1;
        continue;
      }
      const absoluteDelta = Math.abs(terrainZ - entity.z);
      if (absoluteDelta > zoneMaxAbsoluteDelta) {
        zoneMaxAbsoluteDelta = absoluteDelta;
        zoneMaxEntityId = entity.id;
      }
      if (absoluteDelta > maxAbsoluteDelta) {
        maxAbsoluteDelta = absoluteDelta;
        maxAbsoluteDeltaEntityId = entity.id;
      }
      if (absoluteDelta > RF_W027_NPC_OUTLIER_THRESHOLD) {
        zoneOver10 += 1;
        over10Entities += 1;
        zoneOver10Groups.add(entity.spawnGroupId);
        over10Groups.add(`${zoneId}:${entity.spawnGroupId}`);
        overReasonCounts.set(reason, (overReasonCounts.get(reason) ?? 0) + 1);
        aggregateOverReasons.set(
          reason,
          (aggregateOverReasons.get(reason) ?? 0) + 1,
        );
        if (reason === 'sampled-land-terrain-z') {
          landResolvedOver10Entities += 1;
        }
        over10Samples.push({
          entityId: entity.id,
          spawnGroupId: entity.spawnGroupId,
          resolutionReason: reason,
          x: round(entity.x),
          y: round(entity.y),
          z: round(entity.z),
          terrainZ: round(terrainZ),
          terrainZMinusRuntimeZ: round(terrainZ - entity.z),
          absoluteDelta: round(absoluteDelta),
        });
      }
    }
    over10Samples.sort((left, right) => (
      right.absoluteDelta - left.absoluteDelta
      || compareText(left.entityId, right.entityId)
    ));
    byZone[zoneId] = {
      zoneId,
      seed,
      sourceGroups: runtime.stats.sourceGroups,
      materializedEntities: runtime.entities.length,
      over10Entities: zoneOver10,
      over10Groups: zoneOver10Groups.size,
      entityCountByResolutionReason: Object.fromEntries(
        [...reasonCounts.entries()].sort(([left], [right]) => (
          compareText(left, right)
        )),
      ),
      over10ByResolutionReason: Object.fromEntries(
        [...overReasonCounts.entries()].sort(([left], [right]) => (
          compareText(left, right)
        )),
      ),
      maxAbsoluteDelta: round(zoneMaxAbsoluteDelta),
      maxAbsoluteDeltaEntityId: zoneMaxEntityId,
      topOver10Samples: over10Samples.slice(0, 5),
      ...(zone299Grounding ? { zone299Grounding } : {}),
    };
    sourceGroups += runtime.stats.sourceGroups;
    materializedEntities += runtime.entities.length;
  }

  const retainedTableZOver10 = RF_W027_TABLE_Z_RETAINING_REASONS.reduce(
    (sum, reason) => sum + (aggregateOverReasons.get(reason) ?? 0),
    0,
  );
  return {
    mode: 'deterministic-prng-createZoneMobRuntime-relaxed-layout-v1',
    deterministic: true,
    randomAlgorithm: 'lcg-1664525-1013904223-uint32',
    seedFormula: '0x9e3779b9 XOR Number(zoneId)',
    seedBase: RF_W027_RUNTIME_SEED_BASE,
    nowMs: RF_W027_RUNTIME_NOW_MS,
    strictSpawnLayout: false,
    terrainOutlierThreshold: RF_W027_NPC_OUTLIER_THRESHOLD,
    sourceGroups,
    materializedEntities,
    over10Entities,
    over10Groups: over10Groups.size,
    unresolvedTerrainSamples,
    landResolvedOver10Entities,
    maxAbsoluteDelta: round(maxAbsoluteDelta),
    maxAbsoluteDeltaEntityId,
    entityCountByResolutionReason: Object.fromEntries(
      [...aggregateReasons.entries()].sort(([left], [right]) => (
        compareText(left, right)
      )),
    ),
    over10ByResolutionReason: Object.fromEntries(
      [...aggregateOverReasons.entries()].sort(([left], [right]) => (
        compareText(left, right)
      )),
    ),
    policyConsistency: {
      sampledLandOver10MustBeZero: landResolvedOver10Entities === 0,
      allOver10RetainedTableZ: retainedTableZOver10 === over10Entities,
    },
    boundary:
      'Deterministic Node runtime snapshot using createZoneMobRuntime with '
      + 'relaxed presentation layout; not a browser/GPU observation and not proof '
      + 'that E70 table-Z branches are wrong.',
    byZone,
  };
}

export function buildNpcAttribution(reportZones = {}, {
  includeRuntimeProbe = true,
} = {}) {
  const zoneIds = Object.keys(reportZones ?? {}).sort(compareZoneIds);
  const outlierIndex = [];
  const byZone = {};
  const policyCounts = {};
  let groups = 0;
  let compared = 0;
  let activeCompared = 0;
  let over10 = 0;
  let activeOver10 = 0;
  let exact = 0;
  let within1 = 0;
  let between1And10 = 0;
  let complete = true;

  for (const zoneId of zoneIds) {
    const npcReport = reportZones?.[zoneId]?.npcs ?? {};
    const groupsInZone = listSpawnGroups(zoneId);
    const groupById = new Map(
      groupsInZone.map((group) => [String(group.id), group]),
    );
    const terrain = getTerrain(zoneId);
    const tinfo = terrain ? getTerrainTinfo(terrain) : null;
    const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
    const outliers = Array.isArray(npcReport.outliers)
      ? npcReport.outliers
      : [];
    const zoneComplete = outliers.length === (npcReport.over10 ?? 0);
    complete = complete && zoneComplete;
    const zoneItems = outliers.map((outlier) => {
      const group = groupById.get(String(outlier?.groupId));
      const classification = group
        ? classifySpawnGroupPolicy(group, { terrain, tinfo, sampler })
        : {
          policy: 'spawn-group-missing',
          runtimeRule: 'unknown-runtime-rule',
          hasMobs: outlier?.hasMobs === true,
          mobCount: Array.isArray(outlier?.mobs) ? outlier.mobs.length : 0,
          radius: finiteNumber(outlier?.radius) ?? 0,
          tableZ: roundNullable(outlier?.tableZ),
          terrainZ: roundNullable(outlier?.terrainZ),
          delta: roundNullable(outlier?.delta),
          absoluteDelta: roundNullable(outlier?.absoluteDelta),
          sampledWater: false,
          tileInBounds: false,
        };
      return compactNpcOutlier(outlier, group, classification);
    }).sort((left, right) => (
      (right.absoluteDelta ?? 0) - (left.absoluteDelta ?? 0)
      || Number(left.groupId) - Number(right.groupId)
    ));
    outlierIndex.push(...zoneItems);
    const zonePolicies = histogram(zoneItems, (entry) => entry.policy);
    for (const [policy, count] of Object.entries(zonePolicies)) {
      policyCounts[policy] = (policyCounts[policy] ?? 0) + count;
    }
    byZone[zoneId] = {
      zoneId,
      groups: npcReport.groups ?? 0,
      compared: npcReport.compared ?? 0,
      activeCompared: npcReport.activeCompared ?? 0,
      over10: npcReport.over10 ?? 0,
      activeOver10: npcReport.activeOver10 ?? 0,
      outlierIndexCount: zoneItems.length,
      outlierIndexComplete: zoneComplete,
      policyCounts: zonePolicies,
      maxAbsoluteDelta: roundNullable(npcReport.maxAbsoluteDelta),
      maxAbsoluteDeltaGroupId: npcReport.maxAbsoluteDeltaGroupId ?? null,
    };
    groups += npcReport.groups ?? 0;
    compared += npcReport.compared ?? 0;
    activeCompared += npcReport.activeCompared ?? 0;
    over10 += npcReport.over10 ?? 0;
    activeOver10 += npcReport.activeOver10 ?? 0;
    exact += npcReport.exact ?? 0;
    within1 += npcReport.within1 ?? 0;
    between1And10 += npcReport.between1And10 ?? 0;
  }

  outlierIndex.sort((left, right) => (
    compareZoneIds(left.zoneId, right.zoneId)
    || (right.absoluteDelta ?? 0) - (left.absoluteDelta ?? 0)
    || Number(left.groupId) - Number(right.groupId)
  ));
  const sortedPolicies = Object.fromEntries(
    Object.entries(policyCounts).sort(([left], [right]) => (
      compareText(left, right)
    )),
  );
  const topByPolicy = {};
  for (const policy of Object.keys(sortedPolicies).sort(compareText)) {
    topByPolicy[policy] = outlierIndex
      .filter((entry) => entry.policy === policy)
      .slice(0, 5);
  }
  return {
    summary: {
      groups,
      compared,
      activeCompared,
      exact,
      within1,
      between1And10,
      over10,
      activeOver10,
      inactiveOver10: over10 - activeOver10,
      outlierIndexCount: outlierIndex.length,
      outlierIndexComplete: complete,
      policyCounts: sortedPolicies,
      coordinateDeltaRule: 'terrainZ - spawnTableZ',
      outlierThreshold: RF_W027_NPC_OUTLIER_THRESHOLD,
    },
    byZone,
    over10Attribution: {
      policyCounts: sortedPolicies,
      topByPolicy,
      candidates: outlierIndex,
    },
    runtimeProbe: includeRuntimeProbe
      ? probeNpcRuntimePlacements({ zoneIds })
      : null,
    e70Rule:
      'radius<=0, water, out-of-bounds and missing-heightmap retain table Z; '
      + 'sampled land uses bilinear terrain Z; non-NPC/no-mob groups do not '
      + 'materialize as runtime mobs.',
  };
}

function patrolNodeEntry(node, bounds, sampler, threshold) {
  const serverWorldX = finiteNumber(node?.x);
  const serverWorldY = finiteNumber(node?.y);
  const localX = serverWorldX !== null && bounds
    ? serverWorldX - Number(bounds.minX)
    : null;
  const localY = serverWorldY !== null && bounds
    ? serverWorldY - Number(bounds.minY)
    : null;
  const tableZ = finiteNumber(node?.z);
  const sample = sampler && localX !== null && localY !== null
    ? sampler.sample(localX, localY)
    : null;
  const terrainZ = finiteNumber(sample?.z);
  const staticTerrainMinusTableZ =
    terrainZ !== null && tableZ !== null ? terrainZ - tableZ : null;
  return {
    serial: node?.serial ?? null,
    waitTime: roundNullable(node?.waitTime ?? 0),
    serverWorldX: roundNullable(serverWorldX),
    serverWorldY: roundNullable(serverWorldY),
    localX: roundNullable(localX),
    localY: roundNullable(localY),
    tableZ: roundNullable(tableZ),
    terrainZ: roundNullable(terrainZ),
    staticTerrainMinusTableZ: roundNullable(staticTerrainMinusTableZ),
    staticAbsoluteDelta: staticTerrainMinusTableZ === null
      ? null
      : round(Math.abs(staticTerrainMinusTableZ)),
    overStaticThreshold: staticTerrainMinusTableZ !== null
      && Math.abs(staticTerrainMinusTableZ) > threshold,
  };
}

function probePatrolRuntimePath({
  zoneId,
  group,
  nodes,
  terrain,
  sampler,
}) {
  if (!group || !terrain || !sampler || nodes.length === 0) return null;
  const seed = (RF_W027_RUNTIME_SEED_BASE ^ Number(zoneId)) >>> 0;
  const runtime = createZoneMobRuntime(zoneId, {
    spawnGroups: [group],
    random: createRfW027Random(seed),
    now: () => RF_W027_RUNTIME_NOW_MS,
    strictSpawnLayout: false,
  });
  const entity = runtime.entities[0] ?? null;
  if (!entity) return null;
  const runtimeNodes = nodes.map((node) => {
    const localX = Number(node.localX);
    const localY = Number(node.localY);
    runtime.moveEntity(entity.id, localX, localY);
    const sample = sampler.sample(localX, localY);
    const terrainZ = finiteNumber(sample?.z);
    const runtimeZ = finiteNumber(entity.z);
    return {
      serial: node.serial,
      localX: roundNullable(localX),
      localY: roundNullable(localY),
      nodeTableZ: node.tableZ,
      terrainZ: roundNullable(terrainZ),
      runtimeZ: roundNullable(runtimeZ),
      runtimeResolutionReason:
        entity.resolutionReason
        ?? entity.zResolution?.reason
        ?? null,
      runtimeZMinusTerrainZ:
        runtimeZ !== null && terrainZ !== null
          ? round(runtimeZ - terrainZ)
          : null,
      runtimeTableZMinusTerrainZ:
        runtimeZ !== null && terrainZ !== null
          ? round(terrainZ - runtimeZ)
          : null,
    };
  });
  const over10Nodes = runtimeNodes.filter(
    (entry) => (
      entry.runtimeZMinusTerrainZ !== null
      && Math.abs(entry.runtimeZMinusTerrainZ)
        > RF_W027_PATROL_OUTLIER_THRESHOLD
    ),
  );
  return {
    mode: 'runtime-moveEntity-at-patrol-node-xy-v1',
    entityId: entity.id,
    spawnGroupId: group.id,
    groupTableZ: roundNullable(group.z),
    groupRadius: finiteNumber(group.radius) ?? 0,
    resolverReason: runtimeNodes[0]?.runtimeResolutionReason ?? null,
    nodeCount: runtimeNodes.length,
    over10Nodes: over10Nodes.length,
    nodes: runtimeNodes,
    boundary:
      'Calls the real mob runtime moveEntity for each node XY; patrol AI '
      + 'positions and the radius-zero resolver are exercised, while browser '
      + 'rendering and original server patrol Z semantics remain unobserved.',
  };
}

export function attributePatrolGrounding(reportZones = {}) {
  const zoneIds = Object.keys(reportZones ?? {}).sort(compareZoneIds);
  const byZone = {};
  const outlierPaths = new Map();
  let pathCount = 0;
  let nodeCount = 0;
  let over10 = 0;
  let complete = true;

  for (const zoneId of zoneIds) {
    const patrolReport = reportZones?.[zoneId]?.patrols ?? {};
    const outliers = Array.isArray(patrolReport.outliers)
      ? patrolReport.outliers
      : [];
    const zoneComplete = outliers.length === (patrolReport.over10 ?? 0);
    complete = complete && zoneComplete;
    byZone[zoneId] = {
      zoneId,
      pathCount: patrolReport.pathCount ?? 0,
      nodeCount: patrolReport.nodeCount ?? 0,
      compared: patrolReport.compared ?? 0,
      over10: patrolReport.over10 ?? 0,
      outlierIndexCount: outliers.length,
      outlierIndexComplete: zoneComplete,
      maxAbsoluteDelta: roundNullable(patrolReport.maxAbsoluteDelta),
    };
    pathCount += patrolReport.pathCount ?? 0;
    nodeCount += patrolReport.nodeCount ?? 0;
    over10 += patrolReport.over10 ?? 0;
    for (const outlier of outliers) {
      const patrolPathId = outlier?.patrolPathId ?? null;
      if (patrolPathId === null) continue;
      const key = `${zoneId}:${patrolPathId}`;
      if (!outlierPaths.has(key)) {
        outlierPaths.set(key, {
          zoneId,
          patrolPathId,
          serials: new Set(),
        });
      }
      outlierPaths.get(key).serials.add(outlier.serial);
    }
  }

  const pathCandidates = [];
  for (const key of [...outlierPaths.keys()].sort((left, right) => {
    const [leftZone, leftPath] = left.split(':');
    const [rightZone, rightPath] = right.split(':');
    return compareZoneIds(leftZone, rightZone)
      || Number(leftPath) - Number(rightPath);
  })) {
    const outlier = outlierPaths.get(key);
    const zoneId = outlier.zoneId;
    const patrolPathId = outlier.patrolPathId;
    const terrain = getTerrain(zoneId);
    const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
    const bounds = getZone(zoneId)?.server?.bounds ?? null;
    const rawNodes = listPatrolNodes(zoneId, patrolPathId);
    const nodes = rawNodes.map((node) => patrolNodeEntry(
      node,
      bounds,
      sampler,
      RF_W027_PATROL_OUTLIER_THRESHOLD,
    ));
    const groups = listSpawnGroups(zoneId)
      .filter((group) => Number(group.patrolPathId) === Number(patrolPathId))
      .sort((left, right) => Number(left.id) - Number(right.id));
    const groupSummaries = groups.map((group) => ({
      id: group.id,
      zoneId: group.zoneId,
      type: group.type,
      localX: roundNullable(group.localX),
      localY: roundNullable(group.localY),
      tableZ: roundNullable(group.z),
      radius: finiteNumber(group.radius) ?? 0,
      mobCount: Array.isArray(group.mobs) ? group.mobs.length : 0,
      linkMobFlag: group.linkMobFlag ?? 0,
      patrolPathId: group.patrolPathId ?? 0,
    }));
    const runtimeProbe = probePatrolRuntimePath({
      zoneId,
      group: groups[0] ?? null,
      nodes,
      terrain,
      sampler,
    });
    const staticOutliers = nodes.filter((entry) => entry.overStaticThreshold);
    pathCandidates.push({
      zoneId,
      patrolPathId,
      nodeCount: nodes.length,
      staticOutlierCount: staticOutliers.length,
      staticOutlierSerials: staticOutliers.map((entry) => entry.serial),
      spawnGroupReferenceCount: groups.length,
      spawnGroups: groupSummaries,
      nodes,
      runtimeProbe,
      attributionCode:
        'patrol-node-table-z-and-radius-zero-runtime-divergence',
      disposition:
        'static PatrolNode Z is below terrain by about 11.7 units on serials '
        + '2-5, while radius-zero runtime movement resolves every XY to the '
        + 'spawn-group table Z; original patrol Z semantics remain open',
      evidenceGrade: 'A-for-data-and-node-source/C-for-original-runtime',
    });
  }

  return {
    summary: {
      pathCount,
      nodeCount,
      over10,
      outlierPathCount: pathCandidates.length,
      outlierIndexComplete: complete,
      outlierThreshold: RF_W027_PATROL_OUTLIER_THRESHOLD,
      coordinateDeltaRule: 'terrainZ - patrolTableZ',
    },
    byZone,
    outlierPaths: pathCandidates,
    runtimeSourceFacts: {
      patrolStep:
        'mob-ai.js stepPatrol/moveTowards computes XY travel only',
      zUpdate:
        'mob-runtime.js moveEntity/reconcileMovedEntity calls resolvePlacementZ '
        + 'at the new XY',
      radiusZeroResult:
        'resolveZoneSpawnZ returns group.z with reason radius-zero-table-z',
      realtimeMove:
        'realtime.js move callback calls moveWithCollision on XY then '
        + 'mobRuntime.moveEntity',
    },
  };
}

function buildResidualLedger(report) {
  const environment = report.environment;
  const npc = report.npcs;
  const patrol = report.patrols;
  const policySplit = environment.mismatchAttribution.anchorPolicySplit;
  const statics = npc.summary.policyCounts;
  const runtime = npc.runtimeProbe;
  const outlierPath = patrol.outlierPaths[0] ?? null;
  return [
    {
      id: 'RF-W027-R01',
      area: 'environment-source-elevation',
      status: 'open',
      candidateCount: policySplit.sourceElevationAuthoritative,
      evidenceGrade: 'B/C',
      requirement:
        'Source elevation/pivot candidates require original render, GPU frame '
        + 'or collision triangulation proof before any height or pivot change.',
      acceptance:
        'No source-authoritative transform is modified in RF-W027.',
      nextEvidence:
        'Per-asset original client render or collision sweep for bridge/building/group candidates.',
    },
    {
      id: 'RF-W027-R02',
      area: 'environment-terrain-footprint-heuristic',
      status: 'open-diagnostic-heuristic',
      candidateCount: policySplit.terrainAnchored,
      evidenceGrade: 'C',
      requirement:
        'Terrain-anchored origins are already exact within 0.0005; remaining '
        + 'mismatch comes from lowest-5% band and wide/rotated footprint sampling.',
      acceptance:
        'Keep as C-level false-positive/disposition candidates; do not relocate origins.',
      nextEvidence:
        'Compare per-model support vertices/triangles and source collision footprint.',
    },
    {
      id: 'RF-W027-R03',
      area: 'environment-aabb-overlap',
      status: 'open-diagnostic-screening',
      candidateCount: environment.boundsOverlap.count,
      evidenceGrade: 'C',
      requirement:
        'World AABBs overlap for rotated/composite meshes without proving '
        + 'visible interpenetration.',
      acceptance:
        'Report 609 pairs with zone/pair/asset histogram and keep all open until visible mesh proof.',
      nextEvidence:
        'Triangle-pair visibility/interpenetration check or original client camera frames.',
    },
    {
      id: 'RF-W027-R04',
      area: 'npc-table-z-and-runtime-layout',
      status: 'open-original-branch-semantics',
      candidateCount: npc.summary.over10,
      evidenceGrade: 'A-data/B-runtime/C-original-semantics',
      requirement:
        'Classify 1,056 static >10 groups by E70 branch and verify deterministic '
        + 'runtime placement without changing rules.',
      staticPolicyCounts: statics,
      runtimeOver10Entities: runtime?.over10Entities ?? null,
      runtimeOver10ByReason: runtime?.over10ByResolutionReason ?? null,
      acceptance:
        'Land-resolved runtime over10 entities must be zero; radius-zero/water '
        + 'inputs remain open because E70 retains table Z.',
      nextEvidence:
        'Original server/client placement behavior on radius-zero and water '
        + 'entities, plus live browser rendering.',
    },
    {
      id: 'RF-W027-R05',
      area: 'patrol-zone599-path-5990310',
      status: 'open-runtime-semantics',
      candidateCount: patrol.summary.over10,
      evidenceGrade: 'A/B/C',
      requirement:
        'Expose all five nodes of path 5990310, static terrain deltas and the '
        + 'radius-zero runtime moveEntity outcome.',
      staticOutlierSerials:
        outlierPath?.staticOutlierSerials ?? [],
      runtimeOver10Nodes: outlierPath?.runtimeProbe?.over10Nodes ?? null,
      acceptance:
        'No patrol Z override is applied without original patrol-node and '
        + 'collision semantics.',
      nextEvidence:
        'Original server patrol update and client patrol rendering/ground contact.',
    },
    {
      id: 'RF-W027-R06',
      area: 'raw-archive-exceptions',
      status: 'open-data-exception',
      candidateCount: environment.rawExceptions.counts.total,
      counts: environment.rawExceptions.counts,
      evidenceGrade: 'A-data',
      requirement:
        'Keep 9 environment OOB, 2 scatter OOB, 4 vegetation unresolved and 8 '
        + 'scatter unresolved records outside the mapping audit.',
      acceptance:
        'Raw records remain byte-derived and are never counted as grounding '
        + 'successes or failures.',
      nextEvidence:
        'Legacy model-table and bounds ownership decision by data/import track.',
    },
    {
      id: 'RF-W027-R07',
      area: 'bridge-and-type4-platform-semantics',
      status: 'open-source-geometry-boundary',
      candidateCount: environment.bridge.candidateCount,
      evidenceGrade: 'A-numbers/B-design/C-runtime',
      requirement:
        'Preserve building-ge-bridge05 pair geometry (199:z101:414) and keep '
        + 'type4 slope/platform authority unresolved.',
      acceptance:
        'No bridge pier or terrain intersection is silently relocated to terrain.',
      nextEvidence:
        'Original bridge render/collision and type4 vertical support proof.',
    },
  ];
}

export function assertRfW027BaseReportComplete(baseReport) {
  const zoneIds = baseReport?.query?.zones ?? [];
  const problems = [];
  if (!baseReport || baseReport.query?.detail !== true) {
    problems.push('detail must be true');
  }
  if ((baseReport?.query?.limit ?? 0) < RF_W027_DETAIL_LIMIT) {
    problems.push(`limit must be >= ${RF_W027_DETAIL_LIMIT}`);
  }
  if ((baseReport?.summary?.zoneErrorCount ?? 0) !== 0) {
    problems.push('zoneErrorCount must be 0');
  }
  for (const zoneId of zoneIds) {
    const zone = baseReport?.zones?.[zoneId];
    const environment = zone?.environment;
    const npcs = zone?.npcs;
    const patrols = zone?.patrols;
    if (!environment || !npcs || !patrols) {
      problems.push(`${zoneId}: missing zone audit`);
      continue;
    }
    if ((environment.floatingCandidates?.length ?? -1)
      !== environment.supportFloatingCandidateCount) {
      problems.push(`${zoneId}: floating candidates truncated`);
    }
    if ((environment.terrainPenetrationCandidates?.length ?? -1)
      !== environment.terrainPenetrationCandidateCount) {
      problems.push(`${zoneId}: penetration candidates truncated`);
    }
    if ((environment.groundingMismatchCandidates?.length ?? -1)
      !== environment.groundingMismatchCandidateCount) {
      problems.push(`${zoneId}: mismatch candidates truncated`);
    }
    if ((environment.boundsOverlapCandidates?.length ?? -1)
      !== environment.boundsOverlapCandidateCount) {
      problems.push(`${zoneId}: bounds-overlap candidates truncated`);
    }
    if ((npcs.outliers?.length ?? -1) !== (npcs.over10 ?? 0)) {
      problems.push(`${zoneId}: NPC outliers truncated`);
    }
    if ((patrols.outliers?.length ?? -1) !== (patrols.over10 ?? 0)) {
      problems.push(`${zoneId}: patrol outliers truncated`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`RF-W027 base report incomplete: ${problems.join('; ')}`);
  }
  return true;
}

export function buildRfW027AttributionReport({
  generatedAt = RF_W027_GENERATED_AT,
  baseReport = null,
  includeRuntimeProbe = true,
  rawExceptionArchive = undefined,
} = {}) {
  const report = baseReport ?? buildSceneGroundingReport({
    zoneIds: [...ENVIRONMENT_ZONE_IDS],
    detail: true,
    gapThreshold: RF_W027_GAP_THRESHOLD,
    npcOutlierThreshold: RF_W027_NPC_OUTLIER_THRESHOLD,
    patrolOutlierThreshold: RF_W027_PATROL_OUTLIER_THRESHOLD,
    limit: RF_W027_DETAIL_LIMIT,
    generatedAt,
  });
  assertRfW027BaseReportComplete(report);
  const environmentAttribution = attributeEnvironmentGrounding(report.zones);
  const rawExceptions = buildRawExceptionScope(
    rawExceptionArchive === undefined
      ? getEnvironmentAssetArchive()
      : rawExceptionArchive,
  );
  const npcs = buildNpcAttribution(report.zones, { includeRuntimeProbe });
  const patrols = attributePatrolGrounding(report.zones);
  const reportShape = {
    schema: RF_W027_SCHEMA,
    generatedAt,
    workItem: RF_W027_WORK_ITEM,
    issue: RF_W027_ISSUE,
    preMappedRelease: RF_W027_PRE_MAPPING,
    status: 'diagnostic-attribution-complete-runtime-proof-open',
    scope: {
      zoneIds: [...report.query.zones],
      mappedEnvironmentRecords: report.summary.environmentChecked,
      diagnosticOnly: true,
      staticOnly: true,
      liveRendererObserved: false,
      visibleInterpenetrationProven: false,
      runtimeRelocationApplied: false,
      terrainCollisionApplied: false,
      npcOrPatrolZCorrected: false,
      heightPivotChangesAuthorized: 0,
      heightPivotChangesApplied: 0,
      forbiddenRuntimeFilesModified: false,
      note:
        'RF-W027 is an attribution and QA-closure change only. No runtime '
        + 'height, pivot, collision, teleport, water or version file is changed.',
    },
    evidencePriority:
      'Original client/server evidence first; no felt-based implementation, '
      + 'height override or pivot rewrite is permitted.',
    originalAnchors: RF_W027_ORIGINAL_ANCHORS,
    sourceReport: {
      schema: report.schema,
      status: report.status,
      generatedAt: report.generatedAt,
      query: report.query,
      summary: report.summary,
    },
    environment: {
      ...environmentAttribution,
      rawExceptions,
      compositionScope: {
        auditedMappedRecords: report.summary.environmentChecked,
        rawExceptions: rawExceptions.counts.total,
        canonical499Difference:
          'E131/E132 canonical 499 composition adds Zone 410 records '
          + '(8 environment + 9 vegetation + 13 scatter) over legacy 400..409; '
          + 'RF-W027 preserves the reported 12,873 mapped layouts and records '
          + 'the composition difference without implicit merging.',
      },
    },
    npcs,
    patrols,
    waterOutOfScope: {
      ownerTrack: 'W019-R06 / RF-W025 water runtime track',
      reportCounts: {
        nifInstances: report.summary.waterNifs,
        shapes: report.summary.waterShapes,
        sampledVertices: report.summary.waterSampledVertices,
        intersectionCandidates:
          report.summary.waterTerrainIntersectionCandidates,
        penetrationCandidates:
          report.summary.waterTerrainPenetrationCandidates,
      },
      disposition:
        'Out of RF-W027 modification scope; water geometry/runtime is not '
        + 'changed by this task.',
    },
    verification: {
      baseReportComplete: true,
      candidateArraysComplete: (
        environmentAttribution.completeness.allCandidateArraysComplete
        && npcs.summary.outlierIndexComplete
        && patrols.summary.outlierIndexComplete
      ),
      environmentCandidateIndexCount:
        environmentAttribution.mismatchAttribution.total,
      npcOutlierIndexCount: npcs.summary.outlierIndexCount,
      patrolOutlierPathCount: patrols.outlierPaths.length,
      runtimeProbeDeterministic: true,
      runtimeEntityCount: npcs.runtimeProbe?.materializedEntities ?? null,
      runtimeOver10Entities: npcs.runtimeProbe?.over10Entities ?? null,
      originalRuntimeHeightChangeAuthorized: false,
    },
  };
  return {
    ...reportShape,
    residualLedger: buildResidualLedger(reportShape),
  };
}

function tableRow(values) {
  const escaped = values.map((value) => String(value).replaceAll('|', '\\|'));
  return `| ${escaped.join(' | ')} |`;
}

function markdownTable(headers, rows) {
  return [
    tableRow(headers),
    tableRow(headers.map(() => '---')),
    ...rows.map(tableRow),
  ].join('\n');
}

export function renderRfW027Markdown(report) {
  const lines = [];
  const zoneIds = report.scope.zoneIds;
  lines.push('# RF-W027 场景接地、建筑与 NPC 高程漂移 QA 归因');
  lines.push('');
  lines.push(`- workItem: \`${report.workItem}\` / Issue \`${report.issue}\``);
  lines.push(`- 预映射: \`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``);
  lines.push(`- schema: \`${report.schema}\``);
  lines.push(`- generatedAt: \`${report.generatedAt}\``);
  lines.push(`- status: \`${report.status}\``);
  lines.push(`- 范围: \`${zoneIds.join(', ')}\`；仅 Node 诊断，未启动服务/浏览器`);
  lines.push('');
  lines.push('## 摘要');
  lines.push('');
  const env = report.environment;
  const npc = report.npcs;
  const patrol = report.patrols;
  const runtime = npc.runtimeProbe;
  lines.push(markdownTable(['指标', '结果'], [
    ['环境映射实例', env.summary.checked],
    ['floating / penetration / uneven / mismatch', `${env.summary.floatingCandidates} / ${env.summary.terrainPenetrationCandidates} / ${env.summary.unevenSupportCandidates} / ${env.summary.groundingMismatchCandidates}`],
    ['mismatch 策略', `${env.summary.policySplit.terrainAnchored} terrain-anchored / ${env.summary.policySplit.sourceElevationAuthoritative} source-elevation`],
    ['AABB overlap 候选', env.boundsOverlap.count],
    ['raw archive 例外', env.rawExceptions.counts.total],
    ['NPC 组 / active / >10', `${npc.summary.groups} / ${npc.summary.activeCompared} / ${npc.summary.over10}`],
    ['NPC >10 分支', `${npc.summary.policyCounts['radius-zero-table-z'] ?? 0} radius-zero / ${npc.summary.policyCounts['sampled-water-table-z'] ?? 0} water / ${npc.summary.policyCounts['sampled-land-terrain-z'] ?? 0} land / ${npc.summary.policyCounts['no-mob-or-non-npc'] ?? 0} non-NPC`],
    ['运行态确定性探针', runtime ? `${runtime.materializedEntities} entities / ${runtime.over10Entities} >10` : 'disabled'],
    ['巡逻路径 / 节点 / >10', `${patrol.summary.pathCount} / ${patrol.summary.nodeCount} / ${patrol.summary.over10}`],
    ['授权高度/pivot 修改', report.scope.heightPivotChangesAuthorized],
  ]));
  lines.push('');
  lines.push('## 环境逐 Zone 与策略归因');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', 'checked', 'floating', 'penetration', 'uneven', 'mismatch', 'AABB', 'anchored', 'source'],
    zoneIds.map((zoneId) => {
      const zone = env.byZone[zoneId];
      return [
        zoneId,
        zone.checked,
        zone.floating,
        zone.terrainPenetration,
        zone.unevenSupport,
        zone.groundingMismatch,
        zone.boundsOverlap,
        zone.mismatchPolicies['terrain-anchored-origin'] ?? 0,
        zone.mismatchPolicies['source-elevation-authoritative'] ?? 0,
      ];
    }),
  ));
  lines.push('');
  lines.push(markdownTable(
    ['mismatch 资产类', '数量'],
    Object.entries(env.mismatchAttribution.assetClassCounts)
      .sort((left, right) => right[1] - left[1])
      .map(([assetClass, count]) => [assetClass, count]),
  ));
  lines.push('');
  lines.push(markdownTable(
    ['AABB pair class', '数量'],
    Object.entries(env.boundsOverlap.byPairClass)
      .sort((left, right) => right[1] - left[1])
      .map(([pairClass, count]) => [pairClass, count]),
  ));
  lines.push('');
  lines.push(
    `- terrain-anchored origin 最大误差 \`${env.summary.policySplit.maxAnchorError ?? '-'}\`，`
      + `容差 \`${env.summary.policySplit.anchorTolerance}\`；超容差 \`${env.summary.policySplit.terrainAnchoredOutsideTolerance}\`。`,
  );
  lines.push(
    `- raw archive 例外：环境越界 \`${env.rawExceptions.counts.environmentOutOfBounds}\`、`
      + `散布越界 \`${env.rawExceptions.counts.scatterOutOfBounds}\`、`
      + `植被 unresolved \`${env.rawExceptions.counts.vegetationUnresolved}\`、`
      + `散布 unresolved \`${env.rawExceptions.counts.scatterUnresolved}\`。`,
  );
  lines.push('');
  lines.push('## NPC 表差与运行态探针');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', '组', 'active', '>10', 'radius-zero', 'water', 'land', 'non-NPC'],
    zoneIds.map((zoneId) => {
      const zone = npc.byZone[zoneId];
      return [
        zoneId,
        zone.groups,
        zone.activeCompared,
        zone.over10,
        zone.policyCounts['radius-zero-table-z'] ?? 0,
        zone.policyCounts['sampled-water-table-z'] ?? 0,
        zone.policyCounts['sampled-land-terrain-z'] ?? 0,
        zone.policyCounts['no-mob-or-non-npc'] ?? 0,
      ];
    }),
  ));
  lines.push('');
  if (runtime) {
    lines.push(markdownTable(
      ['运行态探针', '值'],
      [
        ['source groups', runtime.sourceGroups],
        ['materialized entities', runtime.materializedEntities],
        ['>10 entities', runtime.over10Entities],
        [
          'radius-zero preserve >10',
          runtime.over10ByResolutionReason['radius-zero-preserve-table-z'] ?? 0,
        ],
        ['radius-zero >10', runtime.over10ByResolutionReason['radius-zero-table-z'] ?? 0],
        ['water >10', runtime.over10ByResolutionReason['sampled-water-table-z'] ?? 0],
        ['land >10', runtime.over10ByResolutionReason['sampled-land-terrain-z'] ?? 0],
        ['max |ΔZ|', runtime.maxAbsoluteDelta],
      ],
    ));
    lines.push('');
    lines.push(`- ${runtime.boundary}`);
    lines.push('');
  }
  lines.push('## 巡逻离群路径');
  lines.push('');
  for (const pathEntry of patrol.outlierPaths) {
    lines.push(`### Zone ${pathEntry.zoneId} / path ${pathEntry.patrolPathId}`);
    lines.push('');
    lines.push(markdownTable(
      ['serial', 'localX', 'localY', 'node tableZ', 'terrainZ', 'terrain-tableZ', 'runtimeZ', 'runtime-terrainZ'],
      pathEntry.nodes.map((node) => {
        const runtimeNode = pathEntry.runtimeProbe?.nodes?.find(
          (entry) => entry.serial === node.serial,
        );
        return [
          node.serial,
          node.localX,
          node.localY,
          node.tableZ,
          node.terrainZ,
          node.staticTerrainMinusTableZ,
          runtimeNode?.runtimeZ ?? '-',
          runtimeNode?.runtimeZMinusTerrainZ ?? '-',
        ];
      }),
    ));
    lines.push('');
    lines.push(`- ${pathEntry.disposition}`);
    lines.push('');
  }
  lines.push('## 水体边界');
  lines.push('');
  lines.push(
    `- ${report.waterOutOfScope.ownerTrack}：NIF 实例 \`${report.waterOutOfScope.reportCounts.nifInstances}\`、`
      + `shape \`${report.waterOutOfScope.reportCounts.shapes}\`、`
      + `交点候选 \`${report.waterOutOfScope.reportCounts.intersectionCandidates}\`、`
      + `穿地候选 \`${report.waterOutOfScope.reportCounts.penetrationCandidates}\`；RF-W027 不修改水体。`,
  );
  lines.push('');
  lines.push('## 残余台账');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '领域', '状态', '候选数', '要求'],
    report.residualLedger.map((entry) => [
      entry.id,
      entry.area,
      entry.status,
      entry.candidateCount,
      entry.requirement,
    ]),
  ));
  lines.push('');
  lines.push('## 复跑');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/qa-rf-w027-scene-grounding.mjs');
  lines.push('node scripts/qa-rf-w027-scene-grounding.mjs --write');
  lines.push('node scripts/qa-rf-w027-scene-grounding.mjs');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}`;
}

export function serializeRfW027Report(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export const RF_W036_SCHEMA =
  'gayax-rf-w036-scene-grounding-alignment-v1';
export const RF_W036_CLASSIFICATION_SCHEMA =
  'gayax-rf-w036-classification-approval-matrix-v1';
export const RF_W036_ACTIVE_ZONE_SCHEMA =
  'gayax-rf-w036-active-zone-matrix-v1';
export const RF_W036_BROWSER_SCHEMA =
  'gayax-rf-w036-browser-evidence-v1';
export const RF_W036_MANIFEST_SCHEMA =
  'gayax-rf-w036-artifact-manifest-v1';
export const RF_W036_WORK_ITEM = 'RF-W036';
export const RF_W036_ISSUE = '#113';
export const RF_W036_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W036_PRE_MAPPING = Object.freeze({
  version: 'pending-root-release',
  changeId: 'pending-root-release',
  note: '共享版本、发布映射与 Git 由 root 独占；本切片不改共享索引',
});
export const RF_W036_ACTIVE_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W036_AUDITED_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '520',
]);
export const RF_W036_CATEGORY_IDS = Object.freeze([
  'building',
  'bridge',
  'environment-group',
  'type0-tree',
  'type1-grass',
  'type3-scatter-object',
  'type4-scatter-special',
  'type6-noconvert',
  'type7-tree',
  'type10-color-effect',
  'unknown-tob-type',
]);

const RF_W036_TYPE_CATEGORY_IDS = Object.freeze({
  0: 'type0-tree',
  1: 'type1-grass',
  3: 'type3-scatter-object',
  4: 'type4-scatter-special',
  6: 'type6-noconvert',
  7: 'type7-tree',
  10: 'type10-color-effect',
  100: 'environment-group',
  101: 'environment-group',
  102: 'environment-group',
  103: 'environment-group',
});

function createEmptyW036CategoryCounts() {
  return Object.fromEntries(
    RF_W036_CATEGORY_IDS.map((categoryId) => [categoryId, 0]),
  );
}

function addW036Count(target, categoryId, amount = 1) {
  const key = Object.hasOwn(target, categoryId)
    ? categoryId
    : 'unknown-tob-type';
  target[key] = (target[key] ?? 0) + amount;
}

function normalizeW036Layer(layer) {
  const value = String(layer ?? '').trim().toLowerCase();
  return ['environment', 'vegetation', 'scatter'].includes(value)
    ? value
    : null;
}

function resolveW036SceneRecordType(record, layer) {
  if (layer === 'vegetation') {
    return {
      rawType: record?.type ?? null,
      sourceType: record?.sourceType ?? record?.type ?? null,
    };
  }
  return {
    rawType: record?.type ?? null,
    sourceType: record?.type ?? null,
  };
}

export function classifySceneGroundingRecord(record, layer) {
  const normalizedLayer = normalizeW036Layer(layer);
  const { rawType, sourceType } = resolveW036SceneRecordType(
    record,
    normalizedLayer,
  );
  const typePolicy = resolveSceneGroundingTobTypePolicy(sourceType);
  let categoryId = typePolicy.categoryIds[0];
  if (sourceType === 2) {
    categoryId = classifySceneAsset(record, 'environment') === 'bridge'
      ? 'bridge'
      : 'building';
  } else if ([100, 101, 102, 103].includes(Number(sourceType))) {
    categoryId = 'environment-group';
  }
  const policy = SCENE_GROUNDING_CATEGORY_POLICY[categoryId]
    ?? SCENE_GROUNDING_CATEGORY_POLICY['unknown-tob-type'];
  const actualCategoryId = SCENE_GROUNDING_CATEGORY_POLICY[categoryId]
    ? categoryId
    : 'unknown-tob-type';
  return {
    categoryId: actualCategoryId,
    layer: normalizedLayer,
    rawType,
    sourceType: Number.isFinite(Number(sourceType))
      ? Number(sourceType)
      : sourceType,
    failClosed: actualCategoryId === 'unknown-tob-type'
      ? true
      : policy.failClosed,
    runtimeCorrectionApproved: false,
    runtimeCorrectionApplied: false,
    assetRelocationApproved: false,
    assetRelocationApplied: 0,
    defaultPlacementPolicyChanged: false,
    blocker: { ...policy.blocker },
  };
}

function rawExceptionLayer(record) {
  const explicit = normalizeW036Layer(record?.layer);
  if (explicit) return explicit;
  const category = String(record?.category ?? '').toLowerCase();
  if (category.includes('vegetation')) return 'vegetation';
  if (category.includes('scatter')) return 'scatter';
  if (category.includes('environment')) return 'environment';
  return null;
}

function collectW036SceneRecords(zoneId) {
  const environment = getEnvironmentSceneLayout(zoneId);
  const vegetation = getVegetationSceneLayout(zoneId);
  const scatter = getScatterSceneLayout(zoneId);
  if (!environment || !vegetation || !scatter) {
    throw new Error(`RF-W036 Zone ${zoneId} 缺少场景布局`);
  }
  return [
    ...environment.records.map((record) => ({
      ...record,
      layer: 'environment',
    })),
    ...vegetation.records.map((record) => ({
      ...record,
      layer: 'vegetation',
    })),
    ...scatter.records.map((record) => ({
      ...record,
      layer: 'scatter',
    })),
  ];
}

function collectW036RawExceptionCounts(rawExceptions) {
  const byZone = Object.fromEntries(
    RF_W036_AUDITED_OUTDOOR_ZONE_IDS.map((zoneId) => [
      zoneId,
      {
        total: 0,
        byCategory: createEmptyW036CategoryCounts(),
        byLayer: { environment: 0, vegetation: 0, scatter: 0 },
      },
    ]),
  );
  for (const record of rawExceptions.records ?? []) {
    const zoneId = String(record.modernZoneId ?? record.zoneId ?? '');
    const target = byZone[zoneId];
    if (!target) {
      throw new Error(`RF-W036 raw exception 位于未审计 Zone ${zoneId}`);
    }
    const layer = rawExceptionLayer(record);
    const classified = classifySceneGroundingRecord(record, layer);
    target.total += 1;
    addW036Count(target.byCategory, classified.categoryId);
    if (layer) target.byLayer[layer] += 1;
  }
  return byZone;
}

function addW036ObjectCounts(target, source) {
  for (const categoryId of RF_W036_CATEGORY_IDS) {
    target[categoryId] += source[categoryId] ?? 0;
  }
}

function groundingSummaryForW036(report, zoneId) {
  const zone = report.environment.byZone[zoneId];
  if (!zone) throw new Error(`RF-W036 缺少 Zone ${zoneId} 的 W027 归因`);
  return {
    checked: zone.checked,
    unresolved: zone.unresolved,
    bridgeRelated: zone.bridgeRelated,
    floating: zone.floating,
    terrainPenetration: zone.terrainPenetration,
    unevenSupport: zone.unevenSupport,
    groundingMismatch: zone.groundingMismatch,
    boundsOverlap: zone.boundsOverlap,
    mismatchPolicies: { ...zone.mismatchPolicies },
    mismatchAssetClasses: { ...zone.mismatchAssetClasses },
  };
}

export function buildRfW036ClassificationMatrix({
  attributionReport = null,
  archive = getEnvironmentAssetArchive(),
} = {}) {
  const report = attributionReport ?? buildRfW027AttributionReport({
    includeRuntimeProbe: false,
  });
  const rawScope = buildRawExceptionScope(archive);
  const rawExceptionCounts = collectW036RawExceptionCounts(rawScope);
  const recordLookup = new Map();
  const mappedTotals = createEmptyW036CategoryCounts();
  const rawTotals = createEmptyW036CategoryCounts();
  const exceptionTotals = createEmptyW036CategoryCounts();
  const diagnosticTotals = createEmptyW036CategoryCounts();
  const mismatchTotals = createEmptyW036CategoryCounts();
  const mappedByZone = Object.fromEntries(
    RF_W036_CATEGORY_IDS.map((categoryId) => [categoryId, {}]),
  );
  const rawByZone = Object.fromEntries(
    RF_W036_CATEGORY_IDS.map((categoryId) => [categoryId, {}]),
  );
  const exceptionByZone = Object.fromEntries(
    RF_W036_CATEGORY_IDS.map((categoryId) => [categoryId, {}]),
  );
  const diagnosticByZone = Object.fromEntries(
    RF_W036_CATEGORY_IDS.map((categoryId) => [categoryId, {}]),
  );
  const layerTotals = {
    environment: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
    vegetation: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
    scatter: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
  };
  const zones = {};

  for (const zoneId of RF_W036_AUDITED_OUTDOOR_ZONE_IDS) {
    const records = collectW036SceneRecords(zoneId);
    const mappedCounts = createEmptyW036CategoryCounts();
    for (const record of records) {
      if (recordLookup.has(record.instanceId)) {
        throw new Error(`RF-W036 重复 instanceId ${record.instanceId}`);
      }
      const classified = classifySceneGroundingRecord(record, record.layer);
      recordLookup.set(record.instanceId, {
        ...record,
        classification: classified,
      });
      addW036Count(mappedCounts, classified.categoryId);
    }

    const layout = archive.layoutsByZone[zoneId];
    if (!layout) throw new Error(`RF-W036 缺少 Zone ${zoneId} 原始计数`);
    const rawTypeCounts = layout.rawTypeCounts ?? {};
    const rawCounts = createEmptyW036CategoryCounts();
    for (const [typeKey, rawCount] of Object.entries(rawTypeCounts)) {
      const numericType = Number(typeKey);
      if (numericType === 2) continue;
      const categoryId = numericType >= 100 && numericType <= 103
        ? 'environment-group'
        : RF_W036_TYPE_CATEGORY_IDS[numericType] ?? 'unknown-tob-type';
      rawCounts[categoryId] += Number(rawCount) || 0;
    }
    const exceptions = rawExceptionCounts[zoneId];
    rawCounts.building = mappedCounts.building + exceptions.byCategory.building;
    rawCounts.bridge = mappedCounts.bridge + exceptions.byCategory.bridge;
    const observedType2 = Number(rawTypeCounts['2']) || 0;
    const accountedType2 = rawCounts.building + rawCounts.bridge;
    if (observedType2 !== accountedType2) {
      throw new Error(
        `RF-W036 Zone ${zoneId} type2 未闭合：raw=${observedType2}, accounted=${accountedType2}`,
      );
    }

    const diagnostics = createEmptyW036CategoryCounts();
    diagnostics['type6-noconvert'] = rawCounts['type6-noconvert'];
    diagnostics['type10-color-effect'] = rawCounts['type10-color-effect'];
    for (const categoryId of RF_W036_CATEGORY_IDS) {
      if (categoryId === 'unknown-tob-type') continue;
      const expectedRaw = mappedCounts[categoryId]
        + exceptions.byCategory[categoryId]
        + diagnostics[categoryId];
      if (rawCounts[categoryId] !== expectedRaw) {
        throw new Error(
          `RF-W036 Zone ${zoneId} ${categoryId} 未闭合：`
          + `raw=${rawCounts[categoryId]}, mapped+exceptions+diagnostic=${expectedRaw}`,
        );
      }
    }

    const zoneLayerTotals = {
      environment: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
      vegetation: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
      scatter: { raw: 0, mapped: 0, rawExceptions: 0, diagnosticOnly: 0 },
    };
    for (const categoryId of RF_W036_CATEGORY_IDS) {
      const policy = SCENE_GROUNDING_CATEGORY_POLICY[categoryId];
      const layer = policy.layers.length === 1 ? policy.layers[0] : null;
      if (!layer) continue;
      zoneLayerTotals[layer].raw += rawCounts[categoryId];
      zoneLayerTotals[layer].mapped += mappedCounts[categoryId];
      zoneLayerTotals[layer].rawExceptions += exceptions.byCategory[categoryId];
      zoneLayerTotals[layer].diagnosticOnly += diagnostics[categoryId];
    }
    for (const [layer, values] of Object.entries(zoneLayerTotals)) {
      layerTotals[layer].raw += values.raw;
      layerTotals[layer].mapped += values.mapped;
      layerTotals[layer].rawExceptions += values.rawExceptions;
      layerTotals[layer].diagnosticOnly += values.diagnosticOnly;
    }

    addW036ObjectCounts(mappedTotals, mappedCounts);
    addW036ObjectCounts(rawTotals, rawCounts);
    addW036ObjectCounts(exceptionTotals, exceptions.byCategory);
    addW036ObjectCounts(diagnosticTotals, diagnostics);
    for (const categoryId of RF_W036_CATEGORY_IDS) {
      mappedByZone[categoryId][zoneId] = mappedCounts[categoryId];
      rawByZone[categoryId][zoneId] = rawCounts[categoryId];
      exceptionByZone[categoryId][zoneId] = exceptions.byCategory[categoryId];
      diagnosticByZone[categoryId][zoneId] = diagnostics[categoryId];
    }
    zones[zoneId] = {
      zoneId,
      auditStatus: 'audited-mapped-outdoor',
      mappedBaselineZone: true,
      sourceZoneIds: [...(layout.sourceZoneIds ?? [])],
      rawTotal: Object.values(rawCounts).reduce((sum, value) => sum + value, 0),
      mappedTotal: Object.values(mappedCounts).reduce((sum, value) => sum + value, 0),
      rawExceptionTotal: exceptions.total,
      diagnosticOnlyTotal: Object.values(diagnostics).reduce((sum, value) => sum + value, 0),
      mappedByCategory: { ...mappedCounts },
      rawByCategory: { ...rawCounts },
      rawExceptionByCategory: { ...exceptions.byCategory },
      diagnosticByCategory: { ...diagnostics },
      layerTotals: zoneLayerTotals,
      grounding: groundingSummaryForW036(report, zoneId),
    };
    if (zones[zoneId].mappedTotal !== report.environment.byZone[zoneId].checked) {
      throw new Error(
        `RF-W036 Zone ${zoneId} mapped=${zones[zoneId].mappedTotal} 与 W027 checked 不一致`,
      );
    }
  }

  const mismatchCandidates = report.environment
    .mismatchAttribution?.candidates ?? [];
  if (mismatchCandidates.length !== report.environment.summary.groundingMismatchCandidates) {
    throw new Error('RF-W036 W027 mismatch 候选数组不完整');
  }
  for (const candidate of mismatchCandidates) {
    const record = recordLookup.get(candidate.instanceId);
    if (!record) {
      throw new Error(`RF-W036 mismatch 缺少源记录 ${candidate.instanceId}`);
    }
    addW036Count(mismatchTotals, record.classification.categoryId);
  }

  const rawModernRecords = Object.values(zones)
    .reduce((sum, zone) => sum + zone.rawTotal, 0);
  const mappedSceneRecords = Object.values(zones)
    .reduce((sum, zone) => sum + zone.mappedTotal, 0);
  const rawExceptions = Object.values(zones)
    .reduce((sum, zone) => sum + zone.rawExceptionTotal, 0);
  const diagnosticOnlyRecords = Object.values(zones)
    .reduce((sum, zone) => sum + zone.diagnosticOnlyTotal, 0);
  const reconciledRawRecords = mappedSceneRecords
    + rawExceptions
    + diagnosticOnlyRecords;
  const unclassifiedRawRecords = rawTotals['unknown-tob-type'];
  const categories = RF_W036_CATEGORY_IDS.map((categoryId) => {
    const policy = SCENE_GROUNDING_CATEGORY_POLICY[categoryId];
    return {
      ...policy,
      rawRecords: rawTotals[categoryId],
      mappedRecords: mappedTotals[categoryId],
      rawExceptionRecords: exceptionTotals[categoryId],
      diagnosticOnlyRecords: diagnosticTotals[categoryId],
      groundingMismatchRecords: mismatchTotals[categoryId],
      rawByZone: { ...rawByZone[categoryId] },
      mappedByZone: { ...mappedByZone[categoryId] },
      rawExceptionByZone: { ...exceptionByZone[categoryId] },
      diagnosticOnlyByZone: { ...diagnosticByZone[categoryId] },
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApproved: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      applied: false,
      notApplied: true,
    };
  });
  const policySplit = report.environment.summary.policySplit;
  const baselineInvariants = {
    groundedChecked: report.environment.summary.checked,
    environmentChecked: layerTotals.environment.mapped,
    vegetationChecked: layerTotals.vegetation.mapped,
    scatterChecked: layerTotals.scatter.mapped,
    floatingCandidates: report.environment.summary.floatingCandidates,
    terrainPenetrationCandidates:
      report.environment.summary.terrainPenetrationCandidates,
    unevenSupportCandidates:
      report.environment.summary.unevenSupportCandidates,
    groundingMismatchCandidates:
      report.environment.summary.groundingMismatchCandidates,
    webTransformDrift: policySplit.terrainAnchored,
    sourceGeometryDesign: policySplit.sourceElevationAuthoritative,
    bridgeRelated: report.environment.summary.bridgeRelated,
    boundsOverlapPairs: report.environment.summary.boundsOverlapCandidates,
    npcOver10Groups: report.npcs.summary.over10,
    patrolOver10Nodes: report.patrols.summary.over10,
    rawExceptions: rawScope.counts.total,
  };

  return {
    schema: RF_W036_CLASSIFICATION_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    preMappedRelease: { ...RF_W036_PRE_MAPPING },
    status: unclassifiedRawRecords === 0
      ? 'classification-complete-runtime-correction-blocked'
      : 'classification-fail-closed-unclassified-raw-type',
    scope: {
      auditedZoneIds: [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
      activeZoneIds: [...RF_W036_ACTIVE_ZONE_IDS],
      explicitlyUnauditedActiveInteriorIds: [
        ...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
      ],
      staticOnly: true,
      runtimeProbeUsed: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
    },
    capabilityDeclaration: {
      applied: [
        'classification-matrix',
        'fail-closed-approval-gate',
        'active-zone-matrix',
        'chromium-runtime-diagnostics',
      ],
      notApplied: [
        'runtime-relocation',
        'asset-height-edit',
        'pivot-rewrite',
        'default-placement-policy-change',
        'collision-change',
        'terrain-movement-change',
        'importer-change',
        'canonical-499-change',
        'npc-portal-water-change',
      ],
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      note:
        'applied 仅指分类矩阵、blocker 门禁、Active17 矩阵与浏览器诊断；'
        + '不代表任何运行态高度、pivot、碰撞或默认落点策略已修改。',
    },
    summary: {
      categories: RF_W036_CATEGORY_IDS.length,
      rawReconciliation: {
        rawModernRecords,
        mappedSceneRecords,
        rawExceptions,
        diagnosticOnlyRecords,
        reconciledRawRecords,
        unclassifiedRawRecords,
        rawEqualsMappedPlusExceptionsPlusDiagnostics:
          rawModernRecords === reconciledRawRecords,
      },
      runtimeCorrectionApprovedCount: categories.filter(
        (entry) => entry.runtimeCorrectionApproved === true,
      ).length,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      layerTotals,
    },
    baselineInvariants,
    typeDispatch: {
      sourceTypes: [0, 1, 2, 3, 4, 6, 7, 10, 100, 101, 102, 103],
      unknownPolicy: SCENE_GROUNDING_CATEGORY_POLICY['unknown-tob-type'],
    },
    categories,
    zones,
  };
}

export function buildRfW036ActiveZoneMatrix({
  classificationMatrix = null,
} = {}) {
  const matrix = classificationMatrix ?? buildRfW036ClassificationMatrix();
  const zones = RF_W036_ACTIVE_ZONE_IDS.map((zoneId) => {
    if (RF_W036_AUDITED_OUTDOOR_ZONE_IDS.includes(zoneId)) {
      const zone = matrix.zones[zoneId];
      if (!zone) throw new Error(`RF-W036 分类矩阵缺少 Zone ${zoneId}`);
      return {
        zoneId,
        auditStatus: 'audited-mapped-outdoor',
        mappedBaselineZone: true,
        counts: {
          rawTotal: zone.rawTotal,
          mappedTotal: zone.mappedTotal,
          rawExceptions: zone.rawExceptionTotal,
          diagnosticOnlyRecords: zone.diagnosticOnlyTotal,
          layerTotals: zone.layerTotals,
          rawByCategory: zone.rawByCategory,
          mappedByCategory: zone.mappedByCategory,
          rawExceptionByCategory: zone.rawExceptionByCategory,
          diagnosticByCategory: zone.diagnosticByCategory,
        },
        classificationCounts: { ...zone.mappedByCategory },
        grounding: { ...zone.grounding },
        disposition:
          '保留原版候选与当前 Web 策略；运行态修正未批准、未施加。',
      };
    }
    if (!RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS.includes(zoneId)) {
      throw new Error(`RF-W036 未登记 Active Zone ${zoneId}`);
    }
    return {
      zoneId,
      auditStatus: 'explicitly-unaudited-active-interior',
      mappedBaselineZone: false,
      counts: null,
      classificationCounts: null,
      grounding: null,
      disposition:
        '11 个 Active Interior 尚无映射/接地基线；保持显式 null，禁止写成 0。',
    };
  });
  return {
    schema: RF_W036_ACTIVE_ZONE_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    activeZoneIds: [...RF_W036_ACTIVE_ZONE_IDS],
    auditedOutdoorZoneIds: [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
    explicitlyUnauditedActiveInteriorZoneIds: [
      ...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
    ],
    summary: {
      activeZoneCount: RF_W036_ACTIVE_ZONE_IDS.length,
      auditedMappedZoneCount: RF_W036_AUDITED_OUTDOOR_ZONE_IDS.length,
      explicitlyUnauditedActiveInteriorCount:
        RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS.length,
      unauditedCountsRepresentZero: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
    },
    zones,
  };
}

export function buildRfW036ResidualLedger({
  browserEvidence = null,
} = {}) {
  let browserStatus = 'pending-browser-run';
  let browserFailure = null;
  let browserResidualCount = 4;
  if (browserEvidence) {
    const failed = Number(browserEvidence.summary?.failed ?? 0);
    const errorCount = [
      'consoleErrors',
      'pageErrors',
      'requestFailures',
      'failedResponses',
      'serverErrors',
    ].reduce((sum, key) => (
      sum + Number(browserEvidence.summary?.[key] ?? 0)
    ), 0);
    browserResidualCount = failed;
    if (failed === 0 && errorCount === 0) {
      browserStatus = 'closed-web-diagnostics-original-proof-open';
    } else {
      browserStatus = 'fail-closed-browser-failure';
      browserFailure = browserEvidence.failure ?? {
        failedScenarios: failed,
        diagnosticErrors: errorCount,
      };
    }
  }
  const entries = [
    {
      id: 'RF-W036-R01',
      area: 'web-transform-drift-product-policy',
      status: 'open',
      candidateCount: 3_675,
      evidenceGrade: 'A/B-static/C-open',
      requirement:
        '3,675 条 mismatch 受当前 scatter/vegetation 地形锚定政策影响；'
        + '不得把分类矩阵当作原版落点证明。',
      acceptance:
        '逐资产原版 matrix/pivot/渲染/碰撞闭合并取得明确产品批准后才可改变政策。',
    },
    {
      id: 'RF-W036-R02',
      area: 'source-elevation-building-group-bridge',
      status: 'open',
      candidateCount: 883,
      evidenceGrade: 'A/B-static/C-open',
      requirement:
        '883 条 source-elevation 候选为 building 552 / group 279 / bridge 52；'
        + '桥体不得被强行贴地。',
      acceptance: '逐资产原版渲染与三角/地形接触仲裁前保持源 pivot/elevation。',
    },
    {
      id: 'RF-W036-R03',
      area: 'type7-fun-005749f0-downstream',
      status: 'open',
      candidateCount: 1_835,
      evidenceGrade: 'A-static/C-open',
      requirement:
        'type7 路径直接调用 FUN_005749f0；函数体、输出矩阵、pivot 与 PI_F32 初值仍未闭合。',
      acceptance: '单样本从 type7 准备、FUN_005749f0 到原版 GPU/碰撞闭环。',
    },
    {
      id: 'RF-W036-R04',
      area: 'type0-type1-type3-type4-final-install',
      status: 'open',
      candidateCount: 3_675,
      evidenceGrade: 'A/B-static/C-open',
      requirement:
        '普通 raw XYZ loader、grass metadata 与 type4 specials dispatch 已区分，'
        + '但四类最终 install/pivot/draw/collision 仍未逐一闭合。',
      acceptance: '每类至少一条完整原版端到端样本与碰撞/渲染证据。',
    },
    {
      id: 'RF-W036-R05',
      area: 'aabb-overlap-and-triangle-contact',
      status: 'open',
      candidateCount: 609,
      evidenceGrade: 'C-screening-open',
      requirement:
        '609 对 AABB 重叠只是筛查候选，尚缺逐对三角相交与原版多视角仲裁。',
      acceptance: '完成三角面碰撞/原版渲染仲裁前，不得把重叠候选写成可见穿模或触发位移。',
    },
    {
      id: 'RF-W036-R06',
      area: 'eleven-active-interiors-unaudited',
      status: 'open',
      candidateCount: 11,
      evidenceGrade: 'A-inventory/C-open',
      requirement:
        '120/121/122/131/220/221/222/320/321/322/520 仍无映射接地基线。',
      acceptance: '逐区建立映射布局并复算后，才能把 null 替换为审计数值。',
    },
    {
      id: 'RF-W036-R07',
      area: 'chromium-runtime-diagnostics',
      status: browserStatus,
      candidateCount: browserResidualCount,
      evidenceGrade: 'C-browser-runtime',
      requirement:
        '499、410、三国新手区与桥/建筑重点区必须由新运行捕获；'
        + '任一场景、服务器或截图失败时 fail-closed，禁止复用旧图。',
      acceptance:
        '四场景真实 Chromium 截图与五类错误为零；失败时保留具名 failure 与残余。',
      ...(browserFailure ? { failure: browserFailure } : {}),
    },
    {
      id: 'RF-W036-R08',
      area: 'npc-patrol-original-runtime-semantics',
      status: 'open',
      candidateCount: 1_060,
      evidenceGrade: 'A/B-static/C-open',
      requirement:
        '1,056 个 NPC over10 组与 4 个巡逻节点继续保留原版分支语义问题。',
      acceptance: '原版 server spawn/movement 与客户端 packet/render 对照闭合。',
    },
  ];
  return entries;
}

export function buildRfW036Report({
  classificationMatrix = null,
  activeZoneMatrix = null,
  browserEvidence = null,
} = {}) {
  const matrix = classificationMatrix ?? buildRfW036ClassificationMatrix();
  const active = activeZoneMatrix ?? buildRfW036ActiveZoneMatrix({
    classificationMatrix: matrix,
  });
  let status = 'classification-blocked-browser-pending';
  if (browserEvidence) {
    const failed = Number(browserEvidence.summary?.failed ?? 0);
    const errors = [
      'consoleErrors',
      'pageErrors',
      'requestFailures',
      'failedResponses',
      'serverErrors',
    ].reduce((sum, key) => (
      sum + Number(browserEvidence.summary?.[key] ?? 0)
    ), 0);
    status = failed === 0 && errors === 0
      ? 'classification-blocked-browser-diagnostics-complete-original-proof-open'
      : 'classification-blocked-browser-failure-residual-open';
  }
  const residualLedger = buildRfW036ResidualLedger({ browserEvidence });
  return {
    schema: RF_W036_SCHEMA,
    generatedAt: RF_W036_GENERATED_AT,
    workItem: RF_W036_WORK_ITEM,
    issue: RF_W036_ISSUE,
    preMappedRelease: { ...RF_W036_PRE_MAPPING },
    status,
    evidencePriority:
      'A/B 原版静态与运行态证据 > 当前 Web Chromium 运行诊断 > 静态候选归因；禁止凭感觉修复。',
    scope: {
      activeZoneIds: [...RF_W036_ACTIVE_ZONE_IDS],
      auditedOutdoorZoneIds: [...RF_W036_AUDITED_OUTDOOR_ZONE_IDS],
      explicitlyUnauditedActiveInteriorIds: [
        ...RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
      ],
      browser: browserEvidence?.browser ?? null,
      viewport: browserEvidence?.viewport ?? null,
      fixture: browserEvidence
        ? '隔离内存服务固定角色位置；不宣称自然漫游'
        : null,
      naturalTraversalClaimed: false,
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      productRuntimeSourceModified: false,
    },
    capabilityDeclaration: { ...matrix.capabilityDeclaration },
    baselineInvariants: { ...matrix.baselineInvariants },
    summary: {
      ...matrix.summary,
      activeZones: active.summary.activeZoneCount,
      auditedMappedZones: active.summary.auditedMappedZoneCount,
      explicitlyUnauditedActiveInteriors:
        active.summary.explicitlyUnauditedActiveInteriorCount,
      browserPassed:
        browserEvidence?.summary?.passed ?? 0,
      browserFailed:
        browserEvidence?.summary?.failed ?? 0,
    },
    classificationMatrix: matrix,
    activeZoneMatrix: active,
    browserEvidence,
    residualLedger,
    boundaries: [
      'applied 仅包含分类矩阵、fail-closed 门禁、Active17 矩阵与 Chromium 运行诊断。',
      'runtimeCorrectionApproved=false、runtimeCorrectionApplied=false、assetRelocationApplied=0。',
      '11 个 Active Interior 的 counts/grounding 必须保持 null，禁止当作 0 或已覆盖。',
      'RF-W027 既有字段、候选与结论保持不变；本报告只做增量对齐。',
      '固定 Chromium 帧只是当前 Web 的 C 级运行态观察，不是原版 1:1 或可见穿模证明。',
      '未修改 importer、mesh、renderer、terrain、movement、collision、NPC resolver、canonical 499 或共享索引。',
    ],
  };
}

function w036MarkdownTable(headers, rows) {
  return markdownTable(headers, rows);
}

export function renderRfW036Markdown(report) {
  const lines = [
    '# RF-W036 17 Active Zone 场景接地分类批准矩阵与 Chromium 对齐',
    '',
    `- workItem: \`${report.workItem}\` / Issue \`${report.issue}\``,
    `- schema: \`${report.schema}\``,
    `- generatedAt: \`${report.generatedAt}\``,
    `- status: \`${report.status}\``,
    '- runtimeCorrectionApproved=false / runtimeCorrectionApplied=false / assetRelocationApplied=0',
    '',
    '## 摘要',
    '',
  ];
  const reconciliation = report.classificationMatrix.summary.rawReconciliation;
  lines.push(w036MarkdownTable(['指标', '结果'], [
    ['raw / mapped / exceptions / diagnostic', `${reconciliation.rawModernRecords} / ${reconciliation.mappedSceneRecords} / ${reconciliation.rawExceptions} / ${reconciliation.diagnosticOnlyRecords}`],
    ['raw reconciliation', `${reconciliation.reconciledRawRecords} / balanced=${reconciliation.rawEqualsMappedPlusExceptionsPlusDiagnostics}`],
    ['runtimeCorrectionApproved', report.capabilityDeclaration.runtimeCorrectionApproved],
    ['runtimeCorrectionApplied', report.capabilityDeclaration.runtimeCorrectionApplied],
    ['assetRelocationApplied', report.capabilityDeclaration.assetRelocationApplied],
    ['Active17 / audited / explicit null', `${report.summary.activeZones} / ${report.summary.auditedMappedZones} / ${report.summary.explicitlyUnauditedActiveInteriors}`],
    ['Chromium passed / failed', `${report.summary.browserPassed} / ${report.summary.browserFailed}`],
  ]));
  lines.push('', '## 能力声明', '');
  lines.push(w036MarkdownTable(['范围', '项目'], [
    ['applied', report.capabilityDeclaration.applied.join(', ')],
    ['notApplied', report.capabilityDeclaration.notApplied.join(', ')],
  ]));
  lines.push('', '## 分类证据与批准矩阵', '');
  lines.push(w036MarkdownTable(
    ['类别', 'raw', 'mapped', 'exceptions', 'diagnostic', 'mismatch', '批准', 'blocker'],
    report.classificationMatrix.categories.map((entry) => [
      entry.id,
      entry.rawRecords,
      entry.mappedRecords,
      entry.rawExceptionRecords,
      entry.diagnosticOnlyRecords,
      entry.groundingMismatchRecords,
      'blocked',
      entry.blocker.code,
    ]),
  ));
  lines.push('', '### 原版定位、实现要求与验收', '');
  for (const entry of report.classificationMatrix.categories) {
    lines.push(
      `#### ${entry.id}`,
      '',
      `- 当前 Web 策略: \`${entry.currentWebPolicy}\``,
      `- 原版定位: ${entry.originalLocator.map((locator) => (
        `${locator.evidenceId}/${locator.function} (${locator.file})`
      )).join('；')}`,
      `- 原版行为: ${entry.originalBehavior}`,
      `- 实现要求: ${entry.requirement}`,
      `- 验收: ${entry.acceptance}`,
      `- 开放下游: ${entry.downstreamOpen.join(', ')}`,
      `- blocker: \`${entry.blocker.code}\` — ${entry.blocker.summary}`,
      `- 运行态: runtimeCorrectionApproved=${entry.runtimeCorrectionApproved} / runtimeCorrectionApplied=${entry.runtimeCorrectionApplied} / assetRelocationApplied=${entry.assetRelocationApplied}`,
      '',
    );
  }
  lines.push('## 17 Active Zone 矩阵', '');
  lines.push(w036MarkdownTable(
    ['Zone', '状态', 'raw', 'mapped', 'exceptions', 'diagnostic', 'mismatch'],
    report.activeZoneMatrix.zones.map((zone) => [
      zone.zoneId,
      zone.auditStatus,
      zone.counts?.rawTotal ?? 'null',
      zone.counts?.mappedTotal ?? 'null',
      zone.counts?.rawExceptions ?? 'null',
      zone.counts?.diagnosticOnlyRecords ?? 'null',
      zone.grounding?.groundingMismatch ?? 'null',
    ]),
  ));
  lines.push('', '## Chromium 运行诊断', '');
  const browser = report.browserEvidence;
  if (!browser) {
    lines.push('- 尚未运行真实 Chromium；`RF-W036-R07` 保持 pending。');
  } else {
    lines.push(w036MarkdownTable(
      ['场景', 'Zone', '位置', '截图', 'SHA-256', '错误'],
      browser.scenarios.map((scenario) => [
        scenario.id,
        scenario.zoneId,
        `${scenario.position.x},${scenario.position.y}`,
        scenario.screenshot,
        scenario.screenshotMetadata?.sha256 ?? '-',
        [
          scenario.diagnostics?.consoleErrors?.length ?? 0,
          scenario.diagnostics?.pageErrors?.length ?? 0,
          scenario.diagnostics?.requestFailures?.length ?? 0,
          scenario.diagnostics?.failedResponses?.length ?? 0,
          scenario.diagnostics?.serverErrors?.length ?? 0,
        ].join('/'),
      ]),
    ));
  }
  lines.push('', '## 残余台账', '');
  lines.push(w036MarkdownTable(
    ['ID', '领域', '状态', '候选数', '要求'],
    report.residualLedger.map((entry) => [
      entry.id,
      entry.area,
      entry.status,
      entry.candidateCount,
      entry.requirement,
    ]),
  ));
  lines.push('', '## 边界', '');
  lines.push(...report.boundaries.map((boundary) => `- ${boundary}`));
  lines.push(
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --test --test-reporter=spec test/rf-w036-scene-grounding-alignment.test.js',
    'node scripts/qa-rf-w036-scene-grounding-browser.mjs --write',
    'node scripts/qa-rf-w036-scene-grounding-browser.mjs --verify',
    'node scripts/verify-rf-w036-scene-grounding-alignment.mjs',
    '```',
    '',
  );
  return `${lines.join('\n')}`;
}

export function serializeRfW036Report(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export default {
  RF_W027_ANCHOR_TOLERANCE,
  RF_W027_DETAIL_LIMIT,
  RF_W027_GAP_THRESHOLD,
  RF_W027_GENERATED_AT,
  RF_W027_ISSUE,
  RF_W027_NPC_OUTLIER_THRESHOLD,
  RF_W027_ORIGINAL_ANCHORS,
  RF_W027_PATROL_OUTLIER_THRESHOLD,
  RF_W027_PRE_MAPPING,
  RF_W027_RUNTIME_NOW_MS,
  RF_W027_RUNTIME_SEED_BASE,
  RF_W027_SCHEMA,
  RF_W027_WORK_ITEM,
  RF_W036_ACTIVE_ZONE_IDS,
  RF_W036_ACTIVE_ZONE_SCHEMA,
  RF_W036_AUDITED_OUTDOOR_ZONE_IDS,
  RF_W036_BROWSER_SCHEMA,
  RF_W036_CATEGORY_IDS,
  RF_W036_CLASSIFICATION_SCHEMA,
  RF_W036_GENERATED_AT,
  RF_W036_ISSUE,
  RF_W036_MANIFEST_SCHEMA,
  RF_W036_PRE_MAPPING,
  RF_W036_SCHEMA,
  RF_W036_UNAUDITED_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W036_WORK_ITEM,
  assertRfW027BaseReportComplete,
  attributeEnvironmentGrounding,
  attributePatrolGrounding,
  buildNpcAttribution,
  buildRawExceptionScope,
  buildRfW036ActiveZoneMatrix,
  buildRfW036ClassificationMatrix,
  buildRfW036Report,
  buildRfW036ResidualLedger,
  buildRfW027AttributionReport,
  classifySceneGroundingRecord,
  classifySpawnGroupPolicy,
  createRfW027Random,
  probeNpcRuntimePlacements,
  renderRfW027Markdown,
  renderRfW036Markdown,
  serializeRfW027Report,
  serializeRfW036Report,
};
