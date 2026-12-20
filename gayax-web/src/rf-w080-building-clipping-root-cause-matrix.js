import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

export const RF_W080_SCHEMA =
  'gayax-rf-w080-building-clipping-root-cause-matrix-v1';
export const RF_W080_MANIFEST_SCHEMA = 'gayax-rf-w080-manifest-v1';
export const RF_W080_WORK_ITEM = 'RF-W080';
export const RF_W080_ISSUE = '#205';
export const RF_W080_ISSUE_NUMBER = 205;
export const RF_W080_ROUND = 185;
export const RF_W080_DATE = '2026-12-20';
export const RF_W080_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W080_TITLE =
  'RF-W080 17 Active Zone 建筑穿模/接地根因证据矩阵与裁决 QA';
export const RF_W080_STATUS = 'FAIL';
export const RF_W080_EVIDENCE_GRADE = 'C';
export const RF_W080_STATUS_REASON =
  '17 个 Active Zone 的静态候选与 5 个真实浏览器接触探针已统一复算；当前仅对 5/1,154 个接地候选取得浏览器与静态父链交叉证据，且缺原版同机位、D3D8 活动 descriptor 与运行态碰撞 oracle，保持 fail-closed 与产品零改动';
export const RF_W080_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w080-building-clipping-root-cause-matrix';
export const RF_W080_OUTPUT_NAMES = Object.freeze([
  'root-cause-matrix.json',
  'report.md',
  'manifest.json',
]);

export const RF_W080_ACTIVE_ZONE_IDS = Object.freeze([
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

export const RF_W080_PROBE_IDS = Object.freeze([
  'zone299-user-point-bridge02-456',
  'zone299-spawn-titanbridge02-48',
  'zone299-stone02-72-cliff',
  'zone399-well02-400-slope',
  'zone599-ep01-130-red-sand',
]);

export const RF_W080_EXPECTED = Object.freeze({
  activeZones: 17,
  outdoorZones: 6,
  interiorZones: 11,
  w057PassZones: 4,
  w057FailZones: 13,
  w071FailZones: 13,
  w071BlockedZones: 4,
  terrainAvailableZones: 13,
  terrainMissingZones: 4,
  terrainAuthoritativeZeroZones: 1,
  groundingCandidates: 1_154,
  outdoorGroundingCandidates: 883,
  interiorGroundingCandidates: 271,
  supportFloatingCandidates: 290,
  terrainPenetrationCandidates: 848,
  unevenSupportCandidates: 47,
  bridgeCandidates: 52,
  overlapCandidates: 3_369,
  outdoorOverlapCandidates: 609,
  interiorOverlapCandidates: 2_760,
  overflowCandidates: 10,
  unresolvedCandidates: 5,
  probes: 5,
  probeZones: 3,
  browserChangedPixels: 742_836,
  browserInteriorChangedPixels: 731_786,
  browserContactTriangles: 411,
  e192Assets: 5,
  e192RenderedShapes: 98,
  e192TraversedShapes: 564,
  e192Blocks: 1_930,
  e192Vertices: 6_099,
  e192Triangles: 4_224,
  browserAdjudicatedGroundingCandidates: 5,
  browserAdjudicatedOverlapCandidates: 8,
});

const RF_W080_SUMMARY_EXPECTED = Object.freeze({
  activeZones: RF_W080_EXPECTED.activeZones,
  outdoorZones: RF_W080_EXPECTED.outdoorZones,
  interiorZones: RF_W080_EXPECTED.interiorZones,
  w057PassZones: RF_W080_EXPECTED.w057PassZones,
  w057FailZones: RF_W080_EXPECTED.w057FailZones,
  w071FailZones: RF_W080_EXPECTED.w071FailZones,
  w071BlockedZones: RF_W080_EXPECTED.w071BlockedZones,
  terrainAvailableZones: RF_W080_EXPECTED.terrainAvailableZones,
  terrainMissingZones: RF_W080_EXPECTED.terrainMissingZones,
  terrainAuthoritativeZeroZones: RF_W080_EXPECTED.terrainAuthoritativeZeroZones,
  groundingCandidates: RF_W080_EXPECTED.groundingCandidates,
  outdoorGroundingCandidates: RF_W080_EXPECTED.outdoorGroundingCandidates,
  interiorGroundingCandidates: RF_W080_EXPECTED.interiorGroundingCandidates,
  supportFloatingCandidates: RF_W080_EXPECTED.supportFloatingCandidates,
  terrainPenetrationCandidates: RF_W080_EXPECTED.terrainPenetrationCandidates,
  unevenSupportCandidates: RF_W080_EXPECTED.unevenSupportCandidates,
  bridgeCandidates: RF_W080_EXPECTED.bridgeCandidates,
  overlapCandidates: RF_W080_EXPECTED.overlapCandidates,
  outdoorOverlapCandidates: RF_W080_EXPECTED.outdoorOverlapCandidates,
  interiorOverlapCandidates: RF_W080_EXPECTED.interiorOverlapCandidates,
  overflowCandidates: RF_W080_EXPECTED.overflowCandidates,
  unresolvedCandidates: RF_W080_EXPECTED.unresolvedCandidates,
  probes: RF_W080_EXPECTED.probes,
  probeZones: RF_W080_EXPECTED.probeZones,
  browserTargetDrawMatched: RF_W080_EXPECTED.probes,
  browserSourceElevationPreserved: RF_W080_EXPECTED.probes,
  browserChangedPixelsTotal: RF_W080_EXPECTED.browserChangedPixels,
  browserInteriorChangedPixelsTotal:
    RF_W080_EXPECTED.browserInteriorChangedPixels,
  browserContactTrianglesTotal: RF_W080_EXPECTED.browserContactTriangles,
  browserConfirmedOriginalDefects: 0,
  browserProductFixesAuthorized: 0,
  browserAdjudicatedGroundingCandidates:
    RF_W080_EXPECTED.browserAdjudicatedGroundingCandidates,
  unadjudicatedGroundingCandidates:
    RF_W080_EXPECTED.groundingCandidates
    - RF_W080_EXPECTED.browserAdjudicatedGroundingCandidates,
  browserAdjudicatedOverlapCandidates:
    RF_W080_EXPECTED.browserAdjudicatedOverlapCandidates,
  e192Assets: RF_W080_EXPECTED.e192Assets,
  e192RenderedShapes: RF_W080_EXPECTED.e192RenderedShapes,
  e192TraversedShapes: RF_W080_EXPECTED.e192TraversedShapes,
  e192Blocks: RF_W080_EXPECTED.e192Blocks,
  e192Vertices: RF_W080_EXPECTED.e192Vertices,
  e192Triangles: RF_W080_EXPECTED.e192Triangles,
  e192ExactVertexMatchedShapes: RF_W080_EXPECTED.e192RenderedShapes,
  e192ExactIndexMatchedShapes: RF_W080_EXPECTED.e192RenderedShapes,
  e192MissingStencilShapes: RF_W080_EXPECTED.e192RenderedShapes,
  e192ZBufferFlags3Function3Shapes: RF_W080_EXPECTED.e192RenderedShapes,
});

export const RF_W080_FAILURE_CODES = Object.freeze([
  'grounding-candidates-open',
  'overlap-candidates-open',
  'footprint-overflow-candidates-open',
  'unresolved-instances-open',
  'terrain-authority-missing',
  'browser-adjudication-partial',
  'render-state-descriptor-open',
  'original-runtime-oracle-open',
]);

export const RF_W080_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only-product',
  productMutationAllowed: false,
  onMissingOrTamperedInput:
    'abort before writing artifacts and preserve any existing output bundle',
  onCurrentProductPinDrift:
    'reject verification and require a new evidence round before any product fix',
  onTerrainMissing:
    'keep terrainAvailable=false and zone status BLOCKED; never promote fallback Y=0',
  onUnresolvedOriginalSemantics:
    'keep source elevation, transforms, collision and draw defaults unchanged; produce FAIL/C',
  onOutputTamper:
    'reject verification without repairing or overwriting the tampered bundle',
});

const W057_SCHEMA = 'gayax-rf-w057-all-zone-building-grounding-qa-v1';
const W071_SCHEMA = 'gayax-rf-w071-active-zone-map-alignment-qa-v1';
const W072_SCHEMA = 'gayax-rf-w072-building-penetration-browser-qa-v1';
const E192_MATRIX_SCHEMA = 'gayax.e192.probe-mount-state-matrix.v1';
const E192_DESCRIPTOR_SCHEMA = 'gayax.e192.descriptor-boundary-contract.v1';
const E192_MANIFEST_SCHEMA = 'gayax.e192.manifest.v1';
const W072_CHECKS = Object.freeze([
  'runtimeCaptured',
  'targetDrawMatched',
  'sourceElevationPreserved',
  'withinRunPixelStable',
  'targetVisible',
  'rayAttributionConfirmed',
  'geometryTerrainContact',
  'rawNifBoundaryRecorded',
  'cameraMatched',
  'movementMatched',
  'stateStable',
  'cleanDiagnostics',
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function round(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 6) {
  if (value === null || value === undefined) return null;
  return round(value, digits);
}

function approxEqual(left, right, tolerance = 1e-6) {
  return (
    Number.isFinite(left)
    && Number.isFinite(right)
    && Math.abs(left - right) <= tolerance
  );
}

function bucketCount(items, keyOf) {
  const counts = {};
  for (const item of items) {
    const key = keyOf(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) =>
      left.localeCompare(right, 'en'),
    ),
  );
}

function stableKeyDigest(keys) {
  const sorted = [...keys].sort((left, right) =>
    left.localeCompare(right, 'en'),
  );
  return sha256(Buffer.from(sorted.length ? `${sorted.join('\n')}\n` : '', 'utf8'));
}

function requireCondition(condition, message) {
  if (!condition) throw new Error(`RF-W080 ${message}`);
}

function assertObject(value, label) {
  requireCondition(
    value !== null && typeof value === 'object' && !Array.isArray(value),
    `${label} 必须为对象`,
  );
  return value;
}

function assertArray(value, label) {
  requireCondition(Array.isArray(value), `${label} 必须为数组`);
  return value;
}

function ensureExactIdSet(actual, expected, label) {
  const sortedActual = [...actual].sort((left, right) =>
    left.localeCompare(right, 'en'),
  );
  const sortedExpected = [...expected].sort((left, right) =>
    left.localeCompare(right, 'en'),
  );
  requireCondition(
    isDeepStrictEqual(sortedActual, sortedExpected),
    `${label} ID 集合不符：actual=${sortedActual.join(',')} expected=${sortedExpected.join(',')}`,
  );
}

function triggerCountsFrom(candidates) {
  const counts = {
    supportFloating: 0,
    terrainPenetration: 0,
    unevenSupport: 0,
    bridgeCandidate: 0,
  };
  for (const candidate of candidates) {
    for (const key of Object.keys(counts)) {
      if (candidate.triggers?.[key] === true) counts[key] += 1;
    }
  }
  return counts;
}

export function groundingCandidateKey(candidate) {
  if (typeof candidate?.instanceId === 'string' && candidate.instanceId) {
    return candidate.instanceId;
  }
  return `${candidate?.zoneId}:${candidate?.recordIndex}:${candidate?.type}:${candidate?.id}`;
}

export function overlapCandidateKey(candidate) {
  if (typeof candidate?.pairId === 'string' && candidate.pairId) {
    return candidate.pairId;
  }
  const first = candidate?.first
    ? `${candidate.first.recordIndex}:${candidate.first.type}:${candidate.first.id}`
    : 'missing-first';
  const second = candidate?.second
    ? `${candidate.second.recordIndex}:${candidate.second.type}:${candidate.second.id}`
    : 'missing-second';
  return `${candidate?.zoneId}:${first}|${second}`;
}

export function recordCandidateKey(candidate) {
  return `${candidate?.zoneId}:${candidate?.recordIndex}:${candidate?.type}:${candidate?.id}`;
}

function candidatePriority(candidate) {
  return candidate?.triage?.priority ?? 'unprioritized';
}

function normalizedGroundingCandidate(candidate) {
  const severity =
    candidate.severityMeters
    ?? candidate.absoluteDeltaMeters
    ?? candidate.penetrationDepthMeters
    ?? candidate.floatingGapMeters
    ?? 0;
  return {
    key: groundingCandidateKey(candidate),
    domain: candidate.domain ?? null,
    assetId: candidate.assetId ?? null,
    assetClass: candidate.assetClass ?? null,
    recordIndex: candidate.recordIndex ?? null,
    type: candidate.type ?? null,
    id: candidate.id ?? null,
    severityMeters: round(severity),
    placementPolicy: candidate.placementPolicy ?? null,
    triggerCodes: [...(candidate.triggerCodes ?? [])].sort(),
    triggers: {
      supportFloating: candidate.triggers?.supportFloating === true,
      terrainPenetration: candidate.triggers?.terrainPenetration === true,
      unevenSupport: candidate.triggers?.unevenSupport === true,
      bridgeCandidate: candidate.triggers?.bridgeCandidate === true,
    },
    priority: candidatePriority(candidate),
    bucket: candidate.triage?.bucket ?? null,
  };
}

function normalizedOverlapCandidate(candidate) {
  return {
    key: overlapCandidateKey(candidate),
    domain: candidate.domain ?? null,
    pairType: candidate.pairType ?? candidate.typePair ?? null,
    classification: candidate.classification ?? null,
    volume:
      candidate.overlap?.volume !== undefined
        ? round(candidate.overlap.volume)
        : null,
    centerDistance:
      candidate.centerDistance !== undefined
        ? round(candidate.centerDistance)
        : null,
    maxExtent:
      candidate.overlap?.maxExtent !== undefined
        ? round(candidate.overlap.maxExtent)
        : null,
    priority: candidatePriority(candidate),
  };
}

function compareCandidateRows(left, right) {
  const leftSeverity = left.severityMeters ?? left.volume ?? left.centerDistance ?? 0;
  const rightSeverity =
    right.severityMeters ?? right.volume ?? right.centerDistance ?? 0;
  return (
    rightSeverity - leftSeverity
    || left.key.localeCompare(right.key, 'en')
  );
}

function analyzeW057(w057) {
  assertObject(w057, 'W057 report');
  requireCondition(w057.schema === W057_SCHEMA, `W057 schema 不符：${w057.schema}`);
  const zones = assertArray(w057.zones, 'W057 zones');
  const groundingCandidates = assertArray(
    w057.groundingCandidates,
    'W057 groundingCandidates',
  );
  const overlapCandidates = assertArray(
    w057.overlapCandidates,
    'W057 overlapCandidates',
  );
  const overflowCandidates = assertArray(
    w057.overflowCandidates,
    'W057 overflowCandidates',
  );
  const unresolved = assertArray(w057.unresolved, 'W057 unresolved');

  ensureExactIdSet(
    zones.map((zone) => zone.zoneId),
    RF_W080_ACTIVE_ZONE_IDS,
    'W057 zone',
  );

  const zoneById = new Map(zones.map((zone) => [zone.zoneId, zone]));
  const groups = {
    grounding: new Map(),
    overlap: new Map(),
    overflow: new Map(),
    unresolved: new Map(),
  };
  for (const zoneId of RF_W080_ACTIVE_ZONE_IDS) {
    for (const group of Object.values(groups)) group.set(zoneId, []);
  }
  for (const candidate of groundingCandidates) {
    requireCondition(
      groups.grounding.has(candidate.zoneId),
      `W057 grounding zone 未知：${candidate.zoneId}`,
    );
    groups.grounding.get(candidate.zoneId).push(candidate);
  }
  for (const candidate of overlapCandidates) {
    requireCondition(
      groups.overlap.has(candidate.zoneId),
      `W057 overlap zone 未知：${candidate.zoneId}`,
    );
    groups.overlap.get(candidate.zoneId).push(candidate);
  }
  for (const candidate of overflowCandidates) {
    requireCondition(
      groups.overflow.has(candidate.zoneId),
      `W057 overflow zone 未知：${candidate.zoneId}`,
    );
    groups.overflow.get(candidate.zoneId).push(candidate);
  }
  for (const candidate of unresolved) {
    requireCondition(
      groups.unresolved.has(candidate.zoneId),
      `W057 unresolved zone 未知：${candidate.zoneId}`,
    );
    groups.unresolved.get(candidate.zoneId).push(candidate);
  }

  const groundingKeys = groundingCandidates.map(groundingCandidateKey);
  const overlapKeys = overlapCandidates.map(overlapCandidateKey);
  const overflowKeys = overflowCandidates.map(recordCandidateKey);
  const unresolvedKeys = unresolved.map(recordCandidateKey);
  for (const [label, keys] of Object.entries({
    groundingKeys,
    overlapKeys,
    overflowKeys,
    unresolvedKeys,
  })) {
    requireCondition(
      new Set(keys).size === keys.length,
      `W057 ${label} 存在重复键`,
    );
  }

  const perZone = new Map();
  const crossChecks = {};
  for (const zoneId of RF_W080_ACTIVE_ZONE_IDS) {
    const zone = zoneById.get(zoneId);
    const zoneGrounding = groups.grounding.get(zoneId);
    const zoneOverlap = groups.overlap.get(zoneId);
    const zoneOverflow = groups.overflow.get(zoneId);
    const zoneUnresolved = groups.unresolved.get(zoneId);
    const counts = {
      groundingCandidateCount: zoneGrounding.length,
      overlapCandidateCount: zoneOverlap.length,
      overflowCandidateCount: zoneOverflow.length,
      unresolvedRecordCount: zoneUnresolved.length,
    };
    const reportedOverflowCount =
      zone.category === 'interior'
        ? zone.overflowCandidateCount
        : 0;
    const reportedUnresolvedCount =
      zone.category === 'interior'
        ? zone.unresolvedRecordCount
        : (zone.unresolvedCount ?? 0);
    const matchesReported =
      counts.groundingCandidateCount === zone.groundingCandidateCount
      && counts.overlapCandidateCount === zone.overlapCandidateCount
      && counts.overflowCandidateCount === reportedOverflowCount
      && counts.unresolvedRecordCount === reportedUnresolvedCount;
    crossChecks[`w057-zone-${zoneId}-counts-match-leaf-arrays`] = matchesReported;
    requireCondition(
      matchesReported,
      `W057 zone ${zoneId} 计数与叶节点不一致`,
    );
    const triggerCounts = triggerCountsFrom(zoneGrounding);
    if (zone.triggerCounts && typeof zone.triggerCounts === 'object') {
      requireCondition(
        isDeepStrictEqual(triggerCounts, zone.triggerCounts),
        `W057 zone ${zoneId} trigger 计数复算失败`,
      );
    }
    const topGrounding = zoneGrounding
      .map(normalizedGroundingCandidate)
      .sort(compareCandidateRows)
      .slice(0, 3);
    const topOverlaps = zoneOverlap
      .map(normalizedOverlapCandidate)
      .sort(compareCandidateRows)
      .slice(0, 3);
    perZone.set(zoneId, {
      zoneId,
      category: zone.category,
      label: zone.label ?? null,
      modelId: zone.modelId ?? null,
      isAlias: zone.isAlias === true,
      status: zone.status,
      failureCodes: [...(zone.failureCodes ?? [])].sort(),
      terrainAvailable: zone.terrain?.available === true,
      terrainMissing: zone.terrain?.missing === true,
      terrainBlocker: zone.terrain?.blocker ?? null,
      counts,
      triggerCounts,
      classCounts: bucketCount(zoneGrounding, (item) => item.assetClass ?? 'interior-tob'),
      priorityCounts: bucketCount(zoneGrounding, candidatePriority),
      placementPolicyCounts: bucketCount(
        zoneGrounding,
        (item) => item.placementPolicy ?? 'interior-tob-support-band',
      ),
      candidateKeyDigest: stableKeyDigest(zoneGrounding.map(groundingCandidateKey)),
      overlapKeyDigest: stableKeyDigest(zoneOverlap.map(overlapCandidateKey)),
      overflowKeyDigest: stableKeyDigest(zoneOverflow.map(recordCandidateKey)),
      unresolvedKeyDigest: stableKeyDigest(zoneUnresolved.map(recordCandidateKey)),
      topGrounding,
      topOverlaps,
      unresolved: zoneUnresolved.map((item) => ({
        key: recordCandidateKey(item),
        kind: item.kind ?? null,
        recordIndex: item.recordIndex ?? null,
        type: item.type ?? null,
        id: item.id ?? null,
      })),
    });
  }

  const computedSummary = {
    zones: zones.length,
    outdoorZones: zones.filter((zone) => zone.category === 'outdoor').length,
    interiorZones: zones.filter((zone) => zone.category === 'interior').length,
    zonesPassed: zones.filter((zone) => zone.status === 'PASS').length,
    zonesFailed: zones.filter((zone) => zone.status === 'FAIL').length,
    groundingCandidateCount: groundingCandidates.length,
    outdoorGroundingCandidateCount: groundingCandidates.filter(
      (item) => item.domain === 'outdoor',
    ).length,
    interiorGroundingCandidateCount: groundingCandidates.filter(
      (item) => item.domain === 'interior',
    ).length,
    ...triggerCountsFrom(groundingCandidates),
    overlapCandidateCount: overlapCandidates.length,
    outdoorOverlapCandidateCount: overlapCandidates.filter(
      (item) => item.domain === 'outdoor',
    ).length,
    interiorOverlapCandidateCount: overlapCandidates.filter(
      (item) => item.domain === 'interior',
    ).length,
    overflowCandidateCount: overflowCandidates.length,
    unresolvedInstanceCount: unresolved.length,
  };
  requireCondition(
    computedSummary.zones === RF_W080_EXPECTED.activeZones
      && computedSummary.outdoorZones === RF_W080_EXPECTED.outdoorZones
      && computedSummary.interiorZones === RF_W080_EXPECTED.interiorZones
      && computedSummary.zonesPassed === RF_W080_EXPECTED.w057PassZones
      && computedSummary.zonesFailed === RF_W080_EXPECTED.w057FailZones
      && computedSummary.groundingCandidateCount
        === RF_W080_EXPECTED.groundingCandidates
      && computedSummary.outdoorGroundingCandidateCount
        === RF_W080_EXPECTED.outdoorGroundingCandidates
      && computedSummary.interiorGroundingCandidateCount
        === RF_W080_EXPECTED.interiorGroundingCandidates
      && computedSummary.supportFloating
        === RF_W080_EXPECTED.supportFloatingCandidates
      && computedSummary.terrainPenetration
        === RF_W080_EXPECTED.terrainPenetrationCandidates
      && computedSummary.unevenSupport
        === RF_W080_EXPECTED.unevenSupportCandidates
      && computedSummary.bridgeCandidate
        === RF_W080_EXPECTED.bridgeCandidates
      && computedSummary.overlapCandidateCount
        === RF_W080_EXPECTED.overlapCandidates
      && computedSummary.outdoorOverlapCandidateCount
        === RF_W080_EXPECTED.outdoorOverlapCandidates
      && computedSummary.interiorOverlapCandidateCount
        === RF_W080_EXPECTED.interiorOverlapCandidates
      && computedSummary.overflowCandidateCount
        === RF_W080_EXPECTED.overflowCandidates
      && computedSummary.unresolvedInstanceCount
        === RF_W080_EXPECTED.unresolvedCandidates,
    'W057 冻结汇总不变量失败',
  );
  crossChecks['w057-global-summary-match-leaf-arrays'] = true;
  crossChecks['w057-candidate-keys-unique'] = true;
  return {
    perZone,
    candidates: {
      grounding: groundingCandidates,
      overlap: overlapCandidates,
      overflow: overflowCandidates,
      unresolved,
    },
    computedSummary,
    crossChecks,
  };
}

function analyzeW071(w071, w057Analysis) {
  assertObject(w071, 'W071 report');
  requireCondition(w071.schema === W071_SCHEMA, `W071 schema 不符：${w071.schema}`);
  const zones = assertArray(w071.zones, 'W071 zones');
  ensureExactIdSet(
    zones.map((zone) => zone.zoneId),
    RF_W080_ACTIVE_ZONE_IDS,
    'W071 zone',
  );
  const perZone = new Map();
  const crossChecks = {};
  let failureCount = 0;
  let blockedCount = 0;
  for (const zone of zones) {
    const zoneId = zone.zoneId;
    const w057Zone = w057Analysis.perZone.get(zoneId);
    const w057Embedded = zone.grounding?.w057;
    requireCondition(
      w057Embedded
        && w057Embedded.status === w057Zone.status
        && w057Embedded.terrainAvailable === w057Zone.terrainAvailable
        && w057Embedded.terrainMissing === w057Zone.terrainMissing
        && w057Embedded.groundingCandidateCount
          === w057Zone.counts.groundingCandidateCount
        && w057Embedded.overlapCandidateCount
          === w057Zone.counts.overlapCandidateCount
        && w057Embedded.overflowCandidateCount
          === w057Zone.counts.overflowCandidateCount
        && w057Embedded.unresolvedRecordCount
          === w057Zone.counts.unresolvedRecordCount,
      `W071 zone ${zoneId} 内嵌 W057 汇总与叶节点对账失败`,
    );
    crossChecks[`w071-zone-${zoneId}-w057-summary-match`] = true;
    if (zone.status === 'FAIL') failureCount += 1;
    if (zone.status === 'BLOCKED') blockedCount += 1;
    const gateCounts = zone.transport?.gateCounts ?? {};
    const water = zone.water ?? {};
    perZone.set(zoneId, {
      zoneId,
      name: zone.name,
      category: zone.category,
      activeRole: zone.activeRole,
      parentZoneId: zone.identity?.parentZoneId ?? null,
      status: zone.status,
      blockers: [...(zone.blockers ?? [])].sort(),
      terrain: {
        available: zone.terrain?.available === true,
        missing: zone.terrain?.missing === true,
        authoritativeZero: zone.terrain?.authoritativeZero === true,
        blocker: zone.terrain?.blocker ?? null,
        recoveryClass: zone.terrain?.recoveryClass ?? null,
      },
      selector: {
        anomaly: zone.selector?.anomaly ?? null,
        eligible: zone.selector?.selectorEligible === true,
        ownCenterProbeResult:
          zone.selector?.ownCenterProbe?.result ?? null,
      },
      seams: {
        applicable: zone.seams?.applicable === true,
        focusMismatchRatio:
          roundNullable(zone.seams?.focusSeam?.mismatchRatio, 4),
        e183AddedPngSeamCount:
          zone.seams?.e183AddedPngSeams?.length ?? 0,
        e183AddedDdsSeamCount:
          zone.seams?.e183AddedDdsSeams?.length ?? 0,
      },
      transport: {
        gateCount: gateCounts.total ?? 0,
        directGateCount: gateCounts.direct ?? 0,
        heuristicGateCount: gateCounts.heuristic ?? 0,
        noEvidenceGateCount: gateCounts.noEvidence ?? 0,
        renderedGateCount: gateCounts.rendered ?? 0,
        runtimeClosedGateCount: gateCounts.runtimeClosed ?? 0,
        activeNeighborCount: zone.transport?.activeNeighbors?.length ?? 0,
        incidentZoningEdgeCount:
          zone.transport?.incidentZoningEdges?.length ?? 0,
        combinedZoneEdge: zone.transport?.combinedZoneEdge ?? null,
      },
      water: {
        applicable: water.applicable === true,
        status: water.status ?? null,
        runtimeVisibleCount: water.runtimeVisibleCount ?? null,
        realtimeWaterWired: water.realtimeWaterWired === true,
        collisionWired: water.collisionWired === true,
        swimmingWired: water.swimmingWired === true,
      },
      resources: {
        primitives: zone.resources?.primitives ?? null,
        vertices: zone.resources?.vertices ?? null,
        triangles: zone.resources?.triangles ?? null,
        usedTextures: zone.resources?.usedTextures ?? null,
      },
      groundingBaseline: {
        w057Status: w057Embedded.status,
        w057TriggerCounts: w057Embedded.triggerCounts,
        w052EffectiveStatus: zone.grounding?.w052?.interior?.effectiveStatus ?? null,
        w063ProbeCount: zone.probes?.w063?.length ?? 0,
        w029ProbeCount: zone.probes?.w029?.length ?? 0,
      },
    });
  }
  requireCondition(
    failureCount === RF_W080_EXPECTED.w071FailZones
      && blockedCount === RF_W080_EXPECTED.w071BlockedZones,
    `W071 zone 状态计数不符：FAIL=${failureCount} BLOCKED=${blockedCount}`,
  );
  const terrainMissing = zones
    .filter((zone) => zone.terrain?.missing === true)
    .map((zone) => zone.zoneId)
    .sort();
  requireCondition(
    isDeepStrictEqual(terrainMissing, ['120', '220', '320', '520']),
    `W071 缺地形区集合不符：${terrainMissing.join(',')}`,
  );
  const authoritativeZero = zones.filter(
    (zone) => zone.terrain?.authoritativeZero === true,
  );
  requireCondition(
    authoritativeZero.length === 1 && authoritativeZero[0].zoneId === '410',
    'W071 authoritative-zero 区必须仅为 410',
  );
  return { perZone, crossChecks };
}

function analyzeE192(matrix, descriptor) {
  assertObject(matrix, 'E192 matrix');
  assertObject(descriptor, 'E192 descriptor');
  requireCondition(
    matrix.schema === E192_MATRIX_SCHEMA,
    `E192 matrix schema 不符：${matrix.schema}`,
  );
  requireCondition(
    descriptor.schema === E192_DESCRIPTOR_SCHEMA,
    `E192 descriptor schema 不符：${descriptor.schema}`,
  );
  const assets = assertArray(matrix.assets, 'E192 assets');
  const probes = assertArray(matrix.probes, 'E192 probes');
  ensureExactIdSet(
    assets.map((asset) => asset.assetId),
    [
      'building-es-bridge02',
      'building-es-titanbridge02',
      'building-es-stone02',
      'group-el-well02',
      'group-ge-ep01',
    ],
    'E192 asset',
  );
  ensureExactIdSet(
    probes.map((probe) => probe.probeId),
    RF_W080_PROBE_IDS,
    'E192 probe',
  );

  let vertices = 0;
  let triangles = 0;
  let renderedShapes = 0;
  let traversedShapes = 0;
  let blocks = 0;
  let exactVertexMatchedShapes = 0;
  let exactIndexMatchedShapes = 0;
  let missingStencilShapes = 0;
  let explicitStencilShapes = 0;
  let zBufferFlags3Function3Shapes = 0;
  let controllerBackedRenderedShapes = 0;
  let billboardRenderedShapes = 0;
  let indexMismatchCount = 0;
  let maximumPositionAbsError = 0;
  const assetById = new Map();
  const shapeByAssetAndPrimitive = new Map();
  const assetRows = [];
  for (const asset of assets) {
    const shapes = assertArray(asset.shapes, `E192 asset ${asset.assetId} shapes`);
    const assetVertices = shapes.reduce(
      (sum, shape) => sum + shape.outputVertexCount,
      0,
    );
    const assetTriangles = shapes.reduce(
      (sum, shape) => sum + shape.outputTriangleCount,
      0,
    );
    const exactVertexCount = shapes.filter(
      (shape) => shape.exactGeometryMatch?.positions === true,
    ).length;
    const exactIndexCount = shapes.filter(
      (shape) => shape.exactGeometryMatch?.indices === true,
    ).length;
    const assetMissingStencil = shapes.filter(
      (shape) => shape.rawNifState?.stencil === null,
    ).length;
    const assetExplicitStencil = shapes.filter(
      (shape) => shape.rawNifState?.stencil !== null,
    ).length;
    const assetZBuffer = shapes.filter(
      (shape) =>
        shape.rawNifState?.zBuffer?.blockIndex === 1
        && shape.rawNifState?.zBuffer?.flags === 3
        && shape.rawNifState?.zBuffer?.function === 3,
    ).length;
    const assetControllers = shapes.filter(
      (shape) =>
        shape.controllerRef !== -1
        || shape.materialControllerRef !== -1
        || (shape.ancestorControllers ?? []).some((value) => value !== -1),
    ).length;
    const assetBillboards = shapes.filter((shape) => shape.underBillboard === true).length;
    const assetIndexMismatch = shapes.reduce(
      (sum, shape) => sum + (shape.exactGeometryMatch?.indexMismatchCount ?? 0),
      0,
    );
    const assetMaxError = shapes.reduce(
      (max, shape) =>
        Math.max(max, shape.exactGeometryMatch?.maxPositionAbsError ?? 0),
      0,
    );
    const census = asset.census ?? {};
    const geometry = asset.geometryVerification ?? {};
    requireCondition(
      shapes.length === census.visibleRenderedShapeCount
        && assetVertices === geometry.vertexCount
        && assetTriangles === geometry.triangleCount
        && exactVertexCount === geometry.matchedShapeCount
        && exactIndexCount === geometry.matchedShapeCount
        && assetIndexMismatch === geometry.indexMismatchCount
        && assetMaxError === geometry.maximumPositionAbsError
        && assetMissingStencil === census.missingStencilShapes
        && assetExplicitStencil === census.explicitStencilShapes
        && assetZBuffer === census.zBufferShapesWithFlags3Function3
        && assetControllers === census.controllerBackedRenderedShapes
        && assetBillboards === census.billboardRenderedShapes,
      `E192 asset ${asset.assetId} 逐 shape 复算与 census/geometry 不一致`,
    );
    for (const shape of shapes) {
      const lookupKey = `${asset.assetId}|${shape.primitiveId}`;
      requireCondition(
        !shapeByAssetAndPrimitive.has(lookupKey),
        `E192 asset ${asset.assetId} primitiveId 重复：${shape.primitiveId}`,
      );
      shapeByAssetAndPrimitive.set(lookupKey, { asset, shape });
    }
    vertices += assetVertices;
    triangles += assetTriangles;
    renderedShapes += shapes.length;
    traversedShapes += census.traversedShapeCount;
    blocks += census.blockCount;
    exactVertexMatchedShapes += exactVertexCount;
    exactIndexMatchedShapes += exactIndexCount;
    missingStencilShapes += assetMissingStencil;
    explicitStencilShapes += assetExplicitStencil;
    zBufferFlags3Function3Shapes += assetZBuffer;
    controllerBackedRenderedShapes += assetControllers;
    billboardRenderedShapes += assetBillboards;
    indexMismatchCount += assetIndexMismatch;
    maximumPositionAbsError = Math.max(maximumPositionAbsError, assetMaxError);
    assetById.set(asset.assetId, asset);
    assetRows.push({
      assetId: asset.assetId,
      kind: asset.kind,
      blocks: census.blockCount,
      traversedShapes: census.traversedShapeCount,
      renderedShapes: shapes.length,
      vertices: assetVertices,
      triangles: assetTriangles,
      exactVertexMatchedShapes: exactVertexCount,
      exactIndexMatchedShapes: exactIndexCount,
      maximumPositionAbsError: assetMaxError,
      indexMismatchCount: assetIndexMismatch,
      explicitStencilShapes: assetExplicitStencil,
      missingStencilShapes: assetMissingStencil,
      zBufferFlags3Function3Shapes: assetZBuffer,
      controllerBackedRenderedShapes: assetControllers,
      billboardRenderedShapes: assetBillboards,
      packagePath: asset.packagePath,
      bytes: asset.package?.bytes ?? null,
      sha256: asset.package?.sha256 ?? null,
    });
  }

  const computedSummary = {
    assets: assets.length,
    probes: probes.length,
    blocks,
    traversedShapes,
    renderedShapes,
    vertices,
    triangles,
    exactVertexMatchedShapes,
    exactIndexMatchedShapes,
    missingStencilShapes,
    explicitStencilShapes,
    zBufferFlags3Function3Shapes,
    controllerBackedRenderedShapes,
    billboardRenderedShapes,
    maximumPositionAbsError,
    indexMismatchCount,
  };
  const expectedMatrixSummary = {
    assets: RF_W080_EXPECTED.e192Assets,
    probes: RF_W080_EXPECTED.probes,
    blocks: RF_W080_EXPECTED.e192Blocks,
    traversedShapes: RF_W080_EXPECTED.e192TraversedShapes,
    renderedShapes: RF_W080_EXPECTED.e192RenderedShapes,
    vertices: RF_W080_EXPECTED.e192Vertices,
    triangles: RF_W080_EXPECTED.e192Triangles,
    exactVertexMatchedShapes: RF_W080_EXPECTED.e192RenderedShapes,
    exactIndexMatchedShapes: RF_W080_EXPECTED.e192RenderedShapes,
    missingStencilShapes: RF_W080_EXPECTED.e192RenderedShapes,
    explicitStencilShapes: 0,
    zBufferFlags3Function3Shapes: RF_W080_EXPECTED.e192RenderedShapes,
    controllerBackedRenderedShapes: 0,
    billboardRenderedShapes: 0,
    maximumPositionAbsError: 0,
    indexMismatchCount: 0,
  };
  requireCondition(
    isDeepStrictEqual(computedSummary, expectedMatrixSummary)
      && isDeepStrictEqual(
        {
          assets: matrix.summary?.assets,
          probes: matrix.summary?.probes,
          blocks: matrix.summary?.blocks,
          traversedShapes: matrix.summary?.traversedShapes,
          renderedShapes: matrix.summary?.renderedShapes,
          vertices: matrix.summary?.vertices,
          triangles: matrix.summary?.triangles,
          exactVertexMatchedShapes: matrix.summary?.exactVertexMatchedShapes,
          exactIndexMatchedShapes: matrix.summary?.exactIndexMatchedShapes,
          missingStencilShapes: matrix.summary?.missingStencilShapes,
          explicitStencilShapes: matrix.summary?.explicitStencilShapes,
          zBufferFlags3Function3Shapes:
            matrix.summary?.zBufferFlags3Function3Shapes,
          controllerBackedRenderedShapes:
            matrix.summary?.controllerBackedRenderedShapes,
          billboardRenderedShapes: matrix.summary?.billboardRenderedShapes,
          maximumPositionAbsError: matrix.summary?.maximumPositionAbsError,
          indexMismatchCount: matrix.summary?.indexMismatchCount,
        },
        expectedMatrixSummary,
      ),
    'E192 全量 shape/census/summary 复算失败',
  );
  requireCondition(
    descriptor.summary?.rawVisibleShapes === RF_W080_EXPECTED.e192RenderedShapes
      && descriptor.summary?.exactMountedShapes
        === RF_W080_EXPECTED.e192RenderedShapes
      && descriptor.summary?.missingStencilShapes
        === RF_W080_EXPECTED.e192RenderedShapes
      && descriptor.summary?.zBufferShapes
        === RF_W080_EXPECTED.e192RenderedShapes
      && descriptor.summary?.explicitStencilShapes === 0
      && descriptor.summary?.webCullNoneProbes === RF_W080_EXPECTED.probes
      && descriptor.summary?.webDepthTestTrueProbes === RF_W080_EXPECTED.probes
      && descriptor.summary?.webDepthMaskTrueProbes === RF_W080_EXPECTED.probes
      && descriptor.summary?.webDepthFuncLequalProbes === RF_W080_EXPECTED.probes
      && descriptor.summary?.webStencilFalseProbes === RF_W080_EXPECTED.probes
      && descriptor.rawNifProbeCensus?.allRenderedShapesHaveNoControllerOrBillboard
        === true
      && descriptor.rawNifProbeCensus?.allRenderedShapesHaveNoStencilProperty
        === true
      && descriptor.rawNifProbeCensus
        ?.allRenderedShapesHaveZBufferBlock1Flags3Function3 === true,
    'E192 descriptor census 不一致',
  );
  const drawStateEntries = Array.isArray(
    descriptor.currentWebObserved?.drawStateByProbe,
  )
    ? descriptor.currentWebObserved.drawStateByProbe
    : Object.values(descriptor.currentWebObserved?.drawStateByProbe ?? {});
  requireCondition(
    drawStateEntries.length === RF_W080_EXPECTED.probes,
    'E192 descriptor drawStateByProbe 数量不符',
  );
  return {
    assets: assetRows,
    probes,
    assetById,
    shapeByAssetAndPrimitive,
    computedSummary,
    drawStateByProbe: new Map(
      drawStateEntries.map((entry) => [entry.probeId, entry]),
    ),
    descriptorBoundary: {
      rawVisibleShapes: descriptor.summary.rawVisibleShapes,
      exactMountedShapes: descriptor.summary.exactMountedShapes,
      missingStencilShapes: descriptor.summary.missingStencilShapes,
      explicitStencilShapes: descriptor.summary.explicitStencilShapes,
      zBufferShapes: descriptor.summary.zBufferShapes,
      runtimeClaimsClosed: descriptor.summary.runtimeClaimsClosed,
      allRenderedShapesHaveNoControllerOrBillboard:
        descriptor.rawNifProbeCensus
          .allRenderedShapesHaveNoControllerOrBillboard,
      allRenderedShapesHaveNoStencilProperty:
        descriptor.rawNifProbeCensus.allRenderedShapesHaveNoStencilProperty,
      allRenderedShapesHaveZBufferBlock1Flags3Function3:
        descriptor.rawNifProbeCensus
          .allRenderedShapesHaveZBufferBlock1Flags3Function3,
      conditionallyDerivedDefaultContract:
        descriptor.binary?.derivedDefaultContract ?? null,
      d3d8AliasBoundary: descriptor.binary?.d3d8AliasBoundary ?? null,
      interpretation: descriptor.currentWebObserved?.interpretation ?? null,
      runtimeOpen: true,
    },
  };
}

function allDrawStatesEqual(drawStates, predicate) {
  if (!drawStates) return false;
  for (const [key, values] of Object.entries(drawStates)) {
    if (!Array.isArray(values) || values.length === 0) return false;
    if (!values.every((value) => predicate(key, value))) return false;
  }
  return true;
}

function analyzeProbes(w072, w057Analysis, e192Analysis) {
  assertObject(w072, 'W072 report');
  requireCondition(w072.schema === W072_SCHEMA, `W072 schema 不符：${w072.schema}`);
  const probes = assertArray(w072.probes, 'W072 probes');
  ensureExactIdSet(
    probes.map((probe) => probe.id),
    RF_W080_PROBE_IDS,
    'W072 probe',
  );
  const e192ProbeById = new Map(
    e192Analysis.probes.map((probe) => [probe.probeId, probe]),
  );
  const groundingByKey = new Map(
    w057Analysis.candidates.grounding.map((candidate) => [
      groundingCandidateKey(candidate),
      candidate,
    ]),
  );
  const crossCheckEntries = [];
  function check(name, condition, detail = '') {
    const passed = condition === true;
    crossCheckEntries.push({ name, passed, detail });
    requireCondition(passed, `探针交叉对账失败 ${name}${detail ? `: ${detail}` : ''}`);
  }

  const rows = [];
  for (const probe of probes) {
    const e192Probe = e192ProbeById.get(probe.id);
    const observed = assertObject(probe.observed, `W072 ${probe.id} observed`);
    const w057Candidate = groundingByKey.get(probe.instanceId);
    check(
      `${probe.id}:probe-identity-match`,
      e192Probe?.zoneId === probe.zoneId
        && e192Probe?.instanceId === probe.instanceId
        && e192Probe?.assetId === probe.assetId,
      'W072/E192 zone/instance/asset mismatch',
    );
    check(
      `${probe.id}:all-checks-pass`,
      W072_CHECKS.every(
        (key) => probe.checks?.[key] === true || observed.checks?.[key] === true,
      ),
      'W072 checks 存在非 true 项',
    );
    const targetDraw = observed.targetDrawMatch ?? {};
    check(
      `${probe.id}:target-draw-matched`,
      targetDraw.matchedDrawCount > 0
        && targetDraw.best?.matrixMaxAbsError <= 1e-7
        && targetDraw.matchedDraws?.length === targetDraw.matchedDrawCount,
      'matchedDrawCount/matrix error/matchedDraws 不一致',
    );
    const best = targetDraw.best ?? {};
    const sourceElevation = observed.sourceElevation ?? {};
    const placement = sourceElevation.placement ?? {};
    const contact = observed.targetGeometry?.contactTriangle ?? {};
    const e192Contact = e192Probe?.contact ?? {};
    const e192ShapeRecord = e192Analysis.shapeByAssetAndPrimitive.get(
      `${probe.assetId}|${e192Contact.primitiveId}`,
    );
    const e192Shape = e192ShapeRecord?.shape;
    check(
      `${probe.id}:e192-contact-shape-resolves`,
      e192ShapeRecord?.asset?.assetId === probe.assetId,
      'E192 contact shape 未在 asset.shapes 中解析',
    );
    check(
      `${probe.id}:contact-identity-match`,
      contact.primitiveId === e192Contact.primitiveId
        && contact.componentIndex === e192Contact.componentIndex
        && contact.componentId === e192Contact.componentId
        && contact.shapeBlockIndex === e192Contact.shapeBlockIndex
        && contact.rawNifState?.shapeBlockIndex === e192Shape?.rawNifState?.shapeBlockIndex,
      'contact primitive/component/shapeBlockIndex mismatch',
    );
    check(
      `${probe.id}:raw-nif-state-match`,
      isDeepStrictEqual(observed.rawNif?.contactPrimitive?.rawNifState, e192Shape?.rawNifState)
        && isDeepStrictEqual(observed.rawNif?.contactPrimitive?.rawNifState, e192Contact.rawNifState)
        && e192Shape?.rawNifState?.stencil === null
        && e192Shape?.rawNifState?.zBuffer?.flags === 3
        && e192Shape?.rawNifState?.zBuffer?.function === 3,
      'rawNifState mismatch',
    );
    check(
      `${probe.id}:fresh-raw-summary-match`,
      isDeepStrictEqual(
        observed.rawNif?.freshPackage?.rawNifStateSummary,
        e192Probe?.freshRawNifStateSummary,
      ),
      'freshRawNifStateSummary mismatch',
    );
    check(
      `${probe.id}:runtime-package-pin-match`,
      observed.rawNif?.runtimePackage?.bytes === e192Probe?.package?.bytes
        && observed.rawNif?.runtimePackage?.sha256 === e192Probe?.package?.sha256,
      'runtime package bytes/sha256 mismatch',
    );
    check(
      `${probe.id}:source-elevation-preserved`,
      approxEqual(
        sourceElevation.expectedWorldY,
        probe.plan?.record?.elevationWorld,
        1e-3,
      )
        && sourceElevation.absoluteError <= 1e-4
        && placement.scale > 0
        && placement.groundOffset === 0
        && placement.terrainAnchored === false
        && placement.elevationAuthoritative === true
        && placement.collisionApplied === false
        && isDeepStrictEqual(
          placement,
          e192Probe?.webObserved?.sourceElevation?.placement,
        ),
      'source elevation/placement mismatch',
    );
    check(
      `${probe.id}:translation-matrix-match`,
      approxEqual(best.translation?.[0], e192Probe?.webObserved?.translation?.[0], 1e-6)
        && approxEqual(best.translation?.[1], sourceElevation.observedWorldY, 1e-6)
        && approxEqual(best.translation?.[1], e192Probe?.webObserved?.translation?.[1], 1e-6)
        && approxEqual(best.translation?.[2], e192Probe?.webObserved?.translation?.[2], 1e-6),
      'target draw best translation 与 source/E192 不一致',
    );
    check(
      `${probe.id}:draw-state-census-match`,
      allDrawStatesEqual(
        targetDraw.drawStates,
        (key, value) => {
          if (key === 'cullFaceEnabled') return value === false;
          if (key === 'depthTestEnabled') return value === true;
          if (key === 'depthMask') return value === true;
          if (key === 'depthFunc') return value === 515;
          if (key === 'blendEnabled') return value === false;
          if (key === 'stencilTestEnabled') return value === false;
          return false;
        },
      )
        && isDeepStrictEqual(
          targetDraw.drawStates,
          e192Analysis.drawStateByProbe.get(probe.id)?.drawStates,
        )
        && isDeepStrictEqual(
          targetDraw.drawStates,
          e192Probe?.webObserved?.drawStates,
        )
        && approxEqual(
          best.matrixMaxAbsError,
          e192Analysis.drawStateByProbe.get(probe.id)?.bestMatrixMaxAbsError,
          1e-12,
        ),
      'Web/E192 draw-state 或 matrixMaxAbsError mismatch',
    );
    check(
      `${probe.id}:classification-open`,
      observed.targetGeometry?.contactTriangleCount > 0
        && observed.visibility?.changedPixels > 0
        && observed.visibility?.interiorPixelCount > 0
        && probe.classification?.status
          === 'browser-visible-intersection-reproduced-original-semantics-open'
        && probe.classification?.visibleCurrentWebIntersectionObserved === true
        && probe.classification?.confirmedOriginalDefect === false
        && probe.classification?.originalParityClaimed === false
        && probe.classification?.productChangesAuthorized === false,
      'classification 或可见性证据不满足 fail-closed',
    );
    check(
      `${probe.id}:w057-candidate-matched`,
      w057Candidate?.assetId === probe.assetId
        && w057Candidate?.triggers?.terrainPenetration === true
        && w057Candidate?.severityMeters > 0,
      'W057 candidate asset/trigger/severity mismatch',
    );

    const w057SupportMinimumGap = w057Candidate.supportGapMin;
    const w072AllVertexMinimumGap =
      observed.targetGeometry.minimumTerrainGap;
    const gapDifference = round(
      w072AllVertexMinimumGap - w057SupportMinimumGap,
      6,
    );
    const gapComparison =
      Math.abs(gapDifference) <= 0.01
        ? 'exact-within-rounding'
        : observed.targetGeometry.verticesScanned
            === w057Candidate.meshVertexCount
          && w057Candidate.supportVertexCount
            < w057Candidate.meshVertexCount
          && w072AllVertexMinimumGap < w057SupportMinimumGap
          ? 'w072-full-vertex-scan-finds-deeper-gap'
          : 'unexpected-gap-divergence';
    check(
      `${probe.id}:w057-gap-comparable`,
      gapComparison !== 'unexpected-gap-divergence',
      `difference=${gapDifference}`,
    );

    const geometry = observed.targetGeometry;
    const ray = observed.rayAttribution;
    const visibility = observed.visibility;
    rows.push({
      probeId: probe.id,
      zoneId: probe.zoneId,
      instanceId: probe.instanceId,
      assetId: probe.assetId,
      category: probe.category,
      title: probe.title,
      evidenceGrade: probe.classification.evidenceGrade,
      source: {
        expectedWorldY: round(sourceElevation.expectedWorldY),
        observedWorldY: round(sourceElevation.observedWorldY),
        absoluteError: round(sourceElevation.absoluteError, 9),
        placement: {
          assetId: placement.assetId,
          scale: placement.scale,
          yawRadians: placement.yawRadians,
          groundOffset: placement.groundOffset,
          terrainAnchored: placement.terrainAnchored,
          elevationAuthoritative: placement.elevationAuthoritative,
          collisionApplied: placement.collisionApplied,
          flags: placement.flags,
        },
        targetDrawTranslation: best.translation,
        matrixMaxAbsError: best.matrixMaxAbsError,
        preserved: true,
      },
      geometry: {
        verticesScanned: geometry.verticesScanned,
        trianglesScanned: geometry.trianglesScanned,
        contactTriangleCount: geometry.contactTriangleCount,
        minimumTerrainGap: round(geometry.minimumTerrainGap),
        maximumTerrainGap: round(geometry.maximumTerrainGap),
        contactPrimitiveId: contact.primitiveId,
        contactComponentIndex: contact.componentIndex,
        contactComponentId: contact.componentId,
        contactShapeBlockIndex: contact.shapeBlockIndex,
        contactWorldVertices: contact.worldVertices,
        contactTerrainGaps: contact.gaps,
        rawNifState: contact.rawNifState,
      },
      browser: {
        runtimeCaptured: true,
        targetDrawMatchedCount: targetDraw.matchedDrawCount,
        targetDrawsInspected: targetDraw.totalDrawsInspected,
        matchedFrames: targetDraw.matchedFrames,
        drawStates: targetDraw.drawStates,
        baselineHiddenChangedPixels: visibility.changedPixels,
        interiorChangedPixels: visibility.interiorPixelCount,
        targetHiddenMatchedDrawCount:
          visibility.targetHiddenMatchedDrawCount,
        rayAttribution: {
          mode: ray.contactEvidenceMode,
          sampledPixels: ray.sampledPixels,
          targetHits: ray.targetHits,
          terrainHits: ray.terrainHits,
          terrainCrossingTargetHits: ray.terrainCrossingTargetHits,
          minimumSurfaceSeparation: ray.minimumSurfaceSeparation,
        },
        classification: {
          status: probe.classification.status,
          visibleCurrentWebIntersectionObserved:
            probe.classification.visibleCurrentWebIntersectionObserved,
          confirmedOriginalDefect:
            probe.classification.confirmedOriginalDefect,
          originalParityClaimed:
            probe.classification.originalParityClaimed,
          productChangesAuthorized:
            probe.classification.productChangesAuthorized,
          openReason: probe.classification.openReason,
        },
      },
      w057Candidate: {
        key: groundingCandidateKey(w057Candidate),
        assetClass: w057Candidate.assetClass,
        supportVertexCount: w057Candidate.supportVertexCount,
        meshVertexCount: w057Candidate.meshVertexCount,
        supportMinimumGap: round(w057Candidate.supportGapMin),
        w072AllVertexMinimumGap: round(w072AllVertexMinimumGap),
        gapDifference,
        gapComparison,
        severityMeters: round(w057Candidate.severityMeters),
        triggers: w057Candidate.triggers,
        triggerCodes: w057Candidate.triggerCodes,
        priority: w057Candidate.triage?.priority ?? null,
        bucket: w057Candidate.triage?.bucket ?? null,
      },
      e192: {
        kind: e192Probe.kind,
        componentIndex: e192Contact.componentIndex,
        componentId: e192Contact.componentId,
        componentNifEntry: e192Contact.entryName,
        shapeBlockIndex: e192Contact.shapeBlockIndex,
        primitiveId: e192Contact.primitiveId,
        outputVertexCount: e192Contact.outputVertexCount,
        outputTriangleCount: e192Contact.outputTriangleCount,
        exactVertexMatch: e192Contact.exactGeometryMatch?.positions === true,
        exactIndexMatch: e192Contact.exactGeometryMatch?.indices === true,
        maximumPositionAbsError:
          e192Shape?.exactGeometryMatch?.maxPositionAbsError ?? null,
        stencil: e192Shape?.rawNifState?.stencil ?? null,
        zBuffer: e192Shape?.rawNifState?.zBuffer ?? null,
        runtimeConsumerStatus: e192Probe.runtimeConsumerStatus,
        runtimeContainsRawNifState:
          e192Probe.runtimeRawNifStateSchema !== null,
      },
      crossChecks: Object.fromEntries(
        crossCheckEntries
          .filter((entry) => entry.name.startsWith(`${probe.id}:`))
          .map((entry) => [entry.name.slice(probe.id.length + 1), entry.passed]),
      ),
    });
  }

  const changedPixelsTotal = rows.reduce(
    (sum, row) => sum + row.browser.baselineHiddenChangedPixels,
    0,
  );
  const interiorChangedPixelsTotal = rows.reduce(
    (sum, row) => sum + row.browser.interiorChangedPixels,
    0,
  );
  const contactTrianglesTotal = rows.reduce(
    (sum, row) => sum + row.geometry.contactTriangleCount,
    0,
  );
  requireCondition(
    changedPixelsTotal === RF_W080_EXPECTED.browserChangedPixels
      && interiorChangedPixelsTotal
        === RF_W080_EXPECTED.browserInteriorChangedPixels
      && contactTrianglesTotal === RF_W080_EXPECTED.browserContactTriangles
      && changedPixelsTotal === w072.summary?.visiblePixelsTotal
      && contactTrianglesTotal === w072.summary?.contactTrianglesTotal,
    'W072 全局像素/接触三角面汇总复算失败',
  );
  return {
    rows,
    crossChecks: crossCheckEntries,
    summary: {
      probes: rows.length,
      probeZones: new Set(rows.map((row) => row.zoneId)).size,
      targetDrawMatched: rows.filter(
        (row) => row.browser.targetDrawMatchedCount > 0,
      ).length,
      sourceElevationPreserved: rows.filter((row) => row.source.preserved).length,
      baselineHiddenChangedPixelsTotal: changedPixelsTotal,
      interiorChangedPixelsTotal,
      contactTrianglesTotal,
      confirmedOriginalDefect: rows.filter(
        (row) => row.browser.classification.confirmedOriginalDefect,
      ).length,
      productFixAuthorized: rows.filter(
        (row) => row.browser.classification.productChangesAuthorized,
      ).length,
      gapComparisonCounts: bucketCount(
        rows,
        (row) => row.w057Candidate.gapComparison,
      ),
    },
  };
}

function classifyZoneRootCause(zone, w057Zone, probeRows) {
  const zoneProbes = probeRows.filter((probe) => probe.zoneId === zone.zoneId);
  const candidateOpen =
    w057Zone.counts.groundingCandidateCount > 0
    || w057Zone.counts.overlapCandidateCount > 0
    || w057Zone.counts.overflowCandidateCount > 0
    || w057Zone.counts.unresolvedRecordCount > 0;
  let primaryDisposition;
  if (!zone.terrain.available) {
    primaryDisposition = 'terrain-authority-missing-static-candidates-open';
  } else if (zoneProbes.length > 0) {
    primaryDisposition =
      'browser-visible-contact-source-preserved-runtime-open';
  } else if (candidateOpen) {
    primaryDisposition = 'static-screening-candidates-runtime-open';
  } else {
    primaryDisposition = 'w057-geometry-clean-map-oracle-open';
  }
  const blockerLanes = new Set(['original-runtime-oracle-open']);
  if (!zone.terrain.available) blockerLanes.add('terrain-authority-missing');
  if (w057Zone.counts.groundingCandidateCount > 0) {
    blockerLanes.add('grounding-candidates-open');
  }
  if (w057Zone.counts.overlapCandidateCount > 0) {
    blockerLanes.add('overlap-candidates-open');
  }
  if (w057Zone.counts.overflowCandidateCount > 0) {
    blockerLanes.add('footprint-overflow-candidates-open');
  }
  if (w057Zone.counts.unresolvedRecordCount > 0) {
    blockerLanes.add('unresolved-instances-open');
  }
  if (zone.selector.anomaly) blockerLanes.add('map-selector-anomaly');
  if (zone.seams.focusMismatchRatio !== null) blockerLanes.add('map-seam-open');
  if ((zone.transport.renderedGateCount ?? 0) === 0 && zone.transport.gateCount > 0) {
    blockerLanes.add('portal-runtime-open');
  }
  if (zone.water.applicable) blockerLanes.add('water-runtime-open');
  if (zoneProbes.length > 0) blockerLanes.add('browser-evidence-current-web-only');
  return {
    primaryDisposition,
    blockerLanes: [...blockerLanes].sort(),
    terrainBlocked: !zone.terrain.available,
    browserProbeCount: zoneProbes.length,
    browserProbeIds: zoneProbes.map((probe) => probe.probeId),
    runtimeOracleRequired: true,
    productMutationAuthorized: false,
  };
}

function buildCandidateCoverage(w057Analysis, probeRows) {
  const probeInstanceIds = new Set(probeRows.map((row) => row.instanceId));
  const grounding = w057Analysis.candidates.grounding;
  const overlap = w057Analysis.candidates.overlap;
  const adjudicatedGrounding = grounding.filter((candidate) =>
    probeInstanceIds.has(groundingCandidateKey(candidate)),
  );
  const adjudicatedOverlap = overlap.filter((candidate) =>
    [...probeInstanceIds].some((instanceId) =>
      overlapCandidateKey(candidate).includes(instanceId),
    ),
  );
  requireCondition(
    adjudicatedGrounding.length
      === RF_W080_EXPECTED.browserAdjudicatedGroundingCandidates
      && adjudicatedOverlap.length
        === RF_W080_EXPECTED.browserAdjudicatedOverlapCandidates,
    '候选浏览器裁决覆盖计数不符',
  );
  const adjudicatedGroundingKeys = new Set(
    adjudicatedGrounding.map(groundingCandidateKey),
  );
  const unadjudicatedGrounding = grounding
    .filter((candidate) => !adjudicatedGroundingKeys.has(groundingCandidateKey(candidate)))
    .map((candidate) => ({
      candidate: normalizedGroundingCandidate(candidate),
      raw: candidate,
    }));
  const priorityRank = { P0: 0, P1: 1, P2: 2, unprioritized: 3 };
  unadjudicatedGrounding.sort((left, right) => {
    const priorityDifference =
      (priorityRank[left.candidate.priority] ?? 3)
      - (priorityRank[right.candidate.priority] ?? 3);
    return priorityDifference || compareCandidateRows(left.candidate, right.candidate);
  });
  const coverage = {
    grounding: {
      total: grounding.length,
      browserAdjudicated: adjudicatedGrounding.length,
      browserAdjudicatedRatio: round(
        adjudicatedGrounding.length / grounding.length,
        6,
      ),
      staticOnly:
        grounding.length - adjudicatedGrounding.length,
      browserAdjudicatedKeys: [...adjudicatedGroundingKeys].sort(),
    },
    overlap: {
      total: overlap.length,
      browserProbeInvolving: adjudicatedOverlap.length,
      browserProbeInvolvingRatio: round(
        adjudicatedOverlap.length / overlap.length,
        6,
      ),
      staticOnly: overlap.length - adjudicatedOverlap.length,
    },
    overflow: {
      total: w057Analysis.candidates.overflow.length,
      browserAdjudicated: 0,
      staticOnly: w057Analysis.candidates.overflow.length,
    },
    unresolved: {
      total: w057Analysis.candidates.unresolved.length,
      browserAdjudicated: 0,
      staticOnly: w057Analysis.candidates.unresolved.length,
    },
  };
  const queue = unadjudicatedGrounding.slice(0, 20).map((item, index) => ({
    rank: index + 1,
    key: item.candidate.key,
    zoneId: item.raw.zoneId,
    domain: item.candidate.domain,
    assetId: item.candidate.assetId,
    assetClass: item.candidate.assetClass,
    recordIndex: item.candidate.recordIndex,
    type: item.candidate.type,
    id: item.candidate.id,
    severityMeters: item.candidate.severityMeters,
    priority: item.candidate.priority,
    triggerCodes: item.candidate.triggerCodes,
    requiredNextEvidence: [...(item.raw.requiredNextEvidence ?? [])],
    productMutationAuthorized: false,
  }));
  return { coverage, queue };
}

function buildInputIntegrity(input) {
  const integrity = assertObject(input.inputIntegrity, 'inputIntegrity');
  requireCondition(
    integrity.allPinnedInputsMatch === true
      && integrity.w071SourcePinsMatch === true
      && integrity.w071ManifestMatch === true
      && integrity.w072RuntimePinsMatch === true
      && integrity.w072ManifestMatch === true
      && integrity.e192ManifestMatch === true
      && integrity.e192MeshPinsMatch === true,
    '输入指纹或 live source pins 未全部通过',
  );
  return integrity;
}

export function analyzeBuildingClippingRootCauseMatrix(input) {
  assertObject(input, 'RF-W080 input');
  const inputIntegrity = buildInputIntegrity(input);
  const w057Analysis = analyzeW057(input.w057);
  const w071Analysis = analyzeW071(input.w071, w057Analysis);
  const e192Analysis = analyzeE192(input.e192Matrix, input.e192Descriptor);
  const probeAnalysis = analyzeProbes(input.w072, w057Analysis, e192Analysis);
  const probeRowsByZone = new Map(
    RF_W080_ACTIVE_ZONE_IDS.map((zoneId) => [
      zoneId,
      probeAnalysis.rows.filter((row) => row.zoneId === zoneId),
    ]),
  );
  const candidateEvidence = buildCandidateCoverage(
    w057Analysis,
    probeAnalysis.rows,
  );

  const zones = RF_W080_ACTIVE_ZONE_IDS.map((zoneId) => {
    const w057Zone = w057Analysis.perZone.get(zoneId);
    const w071Zone = w071Analysis.perZone.get(zoneId);
    const zoneProbes = probeRowsByZone.get(zoneId);
    return {
      zoneId,
      name: w071Zone.name,
      category: w071Zone.category,
      parentZoneId: w071Zone.parentZoneId,
      activeRole: w071Zone.activeRole,
      w057Status: w057Zone.status,
      w071Status: w071Zone.status,
      terrain: w071Zone.terrain,
      selector: w071Zone.selector,
      seams: w071Zone.seams,
      transport: w071Zone.transport,
      water: w071Zone.water,
      resources: w071Zone.resources,
      groundingBaseline: w071Zone.groundingBaseline,
      grounding: {
        ...w057Zone.counts,
        triggerCounts: w057Zone.triggerCounts,
        classCounts: w057Zone.classCounts,
        priorityCounts: w057Zone.priorityCounts,
        placementPolicyCounts: w057Zone.placementPolicyCounts,
        candidateKeyDigest: w057Zone.candidateKeyDigest,
        overlapKeyDigest: w057Zone.overlapKeyDigest,
        overflowKeyDigest: w057Zone.overflowKeyDigest,
        unresolvedKeyDigest: w057Zone.unresolvedKeyDigest,
        topGrounding: w057Zone.topGrounding,
        topOverlaps: w057Zone.topOverlaps,
        unresolved: w057Zone.unresolved,
      },
      evidenceState:
        zoneProbes.length > 0
          ? 'browser-and-static-raw-adjudicated'
          : w057Zone.counts.groundingCandidateCount
              + w057Zone.counts.overlapCandidateCount
              + w057Zone.counts.overflowCandidateCount
              + w057Zone.counts.unresolvedRecordCount
              > 0
            ? 'static-screening-only'
            : 'w057-clean-map-oracle-open',
      browserProbeIds: zoneProbes.map((row) => row.probeId),
      blockers: w071Zone.blockers,
      classification: classifyZoneRootCause(
        w071Zone,
        w057Zone,
        probeAnalysis.rows,
      ),
    };
  });

  const w057Summary = w057Analysis.computedSummary;
  const summary = {
    activeZones: zones.length,
    outdoorZones: zones.filter((zone) => zone.category === 'outdoor').length,
    interiorZones: zones.filter((zone) => zone.category === 'interior').length,
    w057PassZones: zones.filter((zone) => zone.w057Status === 'PASS').length,
    w057FailZones: zones.filter((zone) => zone.w057Status === 'FAIL').length,
    w071FailZones: zones.filter((zone) => zone.w071Status === 'FAIL').length,
    w071BlockedZones: zones.filter((zone) => zone.w071Status === 'BLOCKED').length,
    terrainAvailableZones: zones.filter((zone) => zone.terrain.available).length,
    terrainMissingZones: zones.filter((zone) => zone.terrain.missing).length,
    terrainAuthoritativeZeroZones: zones.filter(
      (zone) => zone.terrain.authoritativeZero,
    ).length,
    groundingCandidates: w057Summary.groundingCandidateCount,
    outdoorGroundingCandidates:
      w057Summary.outdoorGroundingCandidateCount,
    interiorGroundingCandidates:
      w057Summary.interiorGroundingCandidateCount,
    supportFloatingCandidates: w057Summary.supportFloating,
    terrainPenetrationCandidates: w057Summary.terrainPenetration,
    unevenSupportCandidates: w057Summary.unevenSupport,
    bridgeCandidates: w057Summary.bridgeCandidate,
    overlapCandidates: w057Summary.overlapCandidateCount,
    outdoorOverlapCandidates: w057Summary.outdoorOverlapCandidateCount,
    interiorOverlapCandidates: w057Summary.interiorOverlapCandidateCount,
    overflowCandidates: w057Summary.overflowCandidateCount,
    unresolvedCandidates: w057Summary.unresolvedInstanceCount,
    probes: probeAnalysis.summary.probes,
    probeZones: probeAnalysis.summary.probeZones,
    browserTargetDrawMatched: probeAnalysis.summary.targetDrawMatched,
    browserSourceElevationPreserved:
      probeAnalysis.summary.sourceElevationPreserved,
    browserChangedPixelsTotal:
      probeAnalysis.summary.baselineHiddenChangedPixelsTotal,
    browserInteriorChangedPixelsTotal:
      probeAnalysis.summary.interiorChangedPixelsTotal,
    browserContactTrianglesTotal:
      probeAnalysis.summary.contactTrianglesTotal,
    browserConfirmedOriginalDefects:
      probeAnalysis.summary.confirmedOriginalDefect,
    browserProductFixesAuthorized:
      probeAnalysis.summary.productFixAuthorized,
    browserAdjudicatedGroundingCandidates:
      candidateEvidence.coverage.grounding.browserAdjudicated,
    unadjudicatedGroundingCandidates:
      candidateEvidence.coverage.grounding.staticOnly,
    browserAdjudicatedOverlapCandidates:
      candidateEvidence.coverage.overlap.browserProbeInvolving,
    e192Assets: e192Analysis.computedSummary.assets,
    e192RenderedShapes: e192Analysis.computedSummary.renderedShapes,
    e192TraversedShapes: e192Analysis.computedSummary.traversedShapes,
    e192Blocks: e192Analysis.computedSummary.blocks,
    e192Vertices: e192Analysis.computedSummary.vertices,
    e192Triangles: e192Analysis.computedSummary.triangles,
    e192ExactVertexMatchedShapes:
      e192Analysis.computedSummary.exactVertexMatchedShapes,
    e192ExactIndexMatchedShapes:
      e192Analysis.computedSummary.exactIndexMatchedShapes,
    e192MissingStencilShapes:
      e192Analysis.computedSummary.missingStencilShapes,
    e192ZBufferFlags3Function3Shapes:
      e192Analysis.computedSummary.zBufferFlags3Function3Shapes,
    zoneDispositionCounts: bucketCount(
      zones,
      (zone) => zone.classification.primaryDisposition,
    ),
    evidenceStateCounts: bucketCount(zones, (zone) => zone.evidenceState),
  };

  for (const [key, expected] of Object.entries(RF_W080_SUMMARY_EXPECTED)) {
    if (summary[key] !== expected) {
      throw new Error(
        `RF-W080 summary ${key} 不符：actual=${summary[key]} expected=${expected}`,
      );
    }
  }

  const crossChecks = {
    ...w057Analysis.crossChecks,
    ...w071Analysis.crossChecks,
    probes: probeAnalysis.crossChecks,
    e192AllShapesExact:
      e192Analysis.computedSummary.exactVertexMatchedShapes
        === RF_W080_EXPECTED.e192RenderedShapes
      && e192Analysis.computedSummary.exactIndexMatchedShapes
        === RF_W080_EXPECTED.e192RenderedShapes,
    e192MissingStencilAndZBufferExact:
      e192Analysis.computedSummary.missingStencilShapes
        === RF_W080_EXPECTED.e192RenderedShapes
      && e192Analysis.computedSummary.zBufferFlags3Function3Shapes
        === RF_W080_EXPECTED.e192RenderedShapes,
    w072SummaryRecomputed:
      summary.browserChangedPixelsTotal
        === RF_W080_EXPECTED.browserChangedPixels
      && summary.browserContactTrianglesTotal
        === RF_W080_EXPECTED.browserContactTriangles,
    noProductMutationAuthorized:
      summary.browserProductFixesAuthorized === 0
        && zones.every(
          (zone) => zone.classification.productMutationAuthorized === false,
        ),
  };
  requireCondition(
    Object.values(crossChecks).every((value) =>
      Array.isArray(value)
        ? value.every((entry) => entry.passed === true)
        : value === true,
    ),
    '总交叉对账存在失败项',
  );

  const report = {
    schema: RF_W080_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W080_WORK_ITEM,
    issue: RF_W080_ISSUE,
    issueNumber: RF_W080_ISSUE_NUMBER,
    round: RF_W080_ROUND,
    date: RF_W080_DATE,
    generatedAt: RF_W080_GENERATED_AT,
    title: RF_W080_TITLE,
    status: RF_W080_STATUS,
    evidenceGrade: RF_W080_EVIDENCE_GRADE,
    statusReason: RF_W080_STATUS_REASON,
    productChangesApplied: false,
    productMutationAuthorized: false,
    runtimeClaim: false,
    originalParityClaimed: false,
    evidenceMode: 'frozen-report-and-live-pin-reconciliation',
    authorization: {
      readOnly: true,
      productMutationAllowed: false,
      networkUsed: false,
      browserLaunched: false,
      serviceStarted: false,
      databaseAccess: false,
      gitWritePerformed: false,
      originalClientExecuted: false,
      productChangesApplied: false,
    },
    inputIntegrity,
    failureCodes: [...RF_W080_FAILURE_CODES],
    failureFallback: RF_W080_FAILURE_FALLBACK,
    originalLocator: {
      clientBinary: inputIntegrity.clientBinary,
      parentEvidenceIds: ['E142', 'E144', 'E148', 'E162', 'E181', 'E182', 'E183', 'E192', 'RF-W057', 'RF-W070', 'RF-W071', 'RF-W072'],
      functions: [
        { name: 'FUN_00582f90', role: 'load scene transform' },
        { name: 'FUN_00582ed0', role: 'construct client yaw * axis rotation' },
        { name: 'FUN_0056f0f0', role: 'load TOB building transform/elevation' },
        { name: 'FUN_005b7c90', role: 'compose local/parent SRT' },
        { name: 'FUN_00610620', role: 'read active render descriptor' },
        { name: 'FUN_00611010', role: 'commit explicit stencil/cull table state' },
      ],
      unresolved: [
        'active descriptor/property chain for missing NiStencilProperty',
        'D3D8 device state for ZENABLE 1/2, ZWRITE=0, ZFUNC=8 and cull raw=2',
        'original same-view screenshots/depth/ray evidence for the five probes',
        'original runtime parent/pivot/collision and terrain-support semantics',
      ],
    },
    implementationRequirements: [
      {
        id: 'W080-I01',
        requirement:
          'Keep source elevation, placement transforms and collision defaults unchanged for all five probe instances until an original-runtime oracle exists.',
      },
      {
        id: 'W080-I02',
        requirement:
          'Capture active descriptor/property selection and D3D8 cull/zEnable/zWrite/zFunc values for the five raw NIF stencil-null draws before changing Web draw state.',
      },
      {
        id: 'W080-I03',
        requirement:
          'Capture original-client same-view pixels/depth/rays and runtime parent/pivot/collision for the five probe instances; do not infer source-asset defects from current Web alone.',
      },
      {
        id: 'W080-I04',
        requirement:
          'Keep 120/220/320/520 terrainAvailable=false until authoritative terrain/tinfo recovery; never promote fallback Y=0.',
      },
      {
        id: 'W080-I05',
        requirement:
          'Any product fix must identify an exact candidate key, original evidence, version mapping, acceptance delta and rollback; remaining static-only candidates cannot be batch-shifted.',
      },
      {
        id: 'W080-I06',
        requirement:
          'Track selector, seam, portal and water residuals separately; this matrix does not close full-map 1:1 parity.',
      },
    ],
    acceptanceVectors: [
      {
        id: 'V-W080-01',
        requirement:
          '17/17 Active Zone and 5/5 W072 probe identities are exact-set matched across W057, W071, W072 and E192.',
        verifiedBy: 'validateRfW080Report + analyzeProbes',
      },
      {
        id: 'V-W080-02',
        requirement:
          'W057 leaf arrays independently recompute 1,154 grounding / 3,369 overlap / 10 overflow / 5 unresolved and every per-zone count.',
        verifiedBy: 'analyzeW057',
      },
      {
        id: 'V-W080-03',
        requirement:
          'All five browser probes reconcile source elevation, contact geometry, raw NIF state, fresh raw census, draw state and candidate trigger linkage.',
        verifiedBy: 'analyzeProbes',
      },
      {
        id: 'V-W080-04',
        requirement:
          'E192 all-shape recomputation closes 98/98 exact vertices/indices, 98 missing-stencil and 98 ZBuffer (1,3,3) census.',
        verifiedBy: 'analyzeE192',
      },
      {
        id: 'V-W080-05',
        requirement:
          'All pinned inputs, W071 24 source pins and 2 manifest files, W072 9 runtime pins and 17 manifest files, E192 manifest and five current mesh packages match live bytes/SHA-256.',
        verifiedBy: 'generateRfW080Bundle input pin audit',
      },
      {
        id: 'V-W080-06',
        requirement:
          'Product mutation commands remain zero; status stays FAIL/C until original runtime evidence and candidate-specific fixes are accepted.',
        verifiedBy: 'validateRfW080Report fail-closed assertions',
      },
    ],
    summary,
    rootCauseLedger: {
      causalClaimAllowed: false,
      lanes: [
        {
          id: 'W080-L1',
          lane: 'static-source-geometry-and-candidate-screening',
          status: 'partial-static-screen-only',
          closed: false,
          summary:
            '17 zones retain 1,154 grounding / 3,369 overlap / 10 overflow / 5 unresolved static candidates; only five grounding candidates have browser evidence.',
          productMutationAuthorized: false,
        },
        {
          id: 'W080-L2',
          lane: 'browser-visible-contact-vs-source-elevation',
          status: '5-probes-reproduced-source-preserved',
          closed: false,
          summary:
            'Five frozen Chromium probe captures reproduce current Web contact; all source elevations and uModel translations remain preserved and exactly match E192 mounted geometry.',
          productMutationAuthorized: false,
        },
        {
          id: 'W080-L3',
          lane: 'raw-nif-vs-web-render-state',
          status: 'static-default-conditional-runtime-open',
          closed: false,
          summary:
            'E192 proves 98/98 raw shapes have no NiStencilProperty and ZBuffer (1,3,3); conditional static default cull/zWrite/zFunc differs from observed Web draw state, but active descriptor and D3D8 state are unproven.',
          productMutationAuthorized: false,
        },
        {
          id: 'W080-L4',
          lane: 'original-runtime-parent-pivot-collision-oracle',
          status: 'open-zero-of-five',
          closed: false,
          summary:
            'No original-client same-view pixel/depth/draw-state trace or runtime parent/pivot/collision capture has been closed for the five probes.',
          productMutationAuthorized: false,
        },
        {
          id: 'W080-L5',
          lane: 'terrain-authority',
          status: '13-available-4-missing-1-authoritative-zero',
          closed: false,
          summary:
            'Zones 120/220/320/520 remain BLOCKED by missing authoritative terrain; zone 410 alone carries authoritative-zero.',
          productMutationAuthorized: false,
        },
      ],
      dispositions: [
        'confirmed-current-web-contact: 5 probes (742,836 changed pixels; 731,786 interior changed pixels; 411 contact triangles)',
        'confirmed-static-mount-and-mesh-equality: 5 probes / 5 assets / 98 rendered shapes / 6,099 vertices / 4,224 triangles',
        'confirmed-raw-state-census: 98/98 stencil-null and 98/98 ZBuffer block 1 flags 3 function 3',
        'confirmed-conditional-static-default-gap: cull/depth defaults require active descriptor and D3D8 runtime capture',
        'not-proven-original-defect: 0/5 probes',
        'not-proven-web-source-elevation-drift: 5/5 probes preserve expected elevation and matrix',
        'not-adjudicated-static-candidates: 1,149/1,154 grounding, 3,361/3,369 overlap, 10/10 overflow, 5/5 unresolved',
        'terrain-authority-missing: 120, 220, 320, 520',
      ],
    },
    candidateEvidence: {
      ...candidateEvidence.coverage,
      priorityQueue: candidateEvidence.queue,
    },
    e192: {
      assets: e192Analysis.assets,
      descriptorBoundary: e192Analysis.descriptorBoundary,
      recomputedSummary: e192Analysis.computedSummary,
    },
    probes: probeAnalysis.rows,
    zones,
    crossChecks,
  };
  validateRfW080Report(report);
  return report;
}

export function validateRfW080Report(report) {
  assertObject(report, 'RF-W080 report');
  requireCondition(report.schema === RF_W080_SCHEMA, 'report schema 不符');
  requireCondition(report.schemaVersion === 1, 'report schemaVersion 不符');
  requireCondition(report.workItem === RF_W080_WORK_ITEM, 'workItem 不符');
  requireCondition(report.issueNumber === RF_W080_ISSUE_NUMBER, 'issueNumber 不符');
  requireCondition(report.round === RF_W080_ROUND, 'round 不符');
  requireCondition(report.status === RF_W080_STATUS, 'status 必须为 FAIL');
  requireCondition(
    report.evidenceGrade === RF_W080_EVIDENCE_GRADE,
    'evidenceGrade 必须为 C',
  );
  requireCondition(
    report.productChangesApplied === false
      && report.productMutationAuthorized === false
      && report.runtimeClaim === false
      && report.originalParityClaimed === false,
    'fail-closed 声明被破坏',
  );
  requireCondition(
    report.authorization?.readOnly === true
      && report.authorization?.productMutationAllowed === false
      && report.authorization?.networkUsed === false
      && report.authorization?.browserLaunched === false
      && report.authorization?.serviceStarted === false
      && report.authorization?.databaseAccess === false
      && report.authorization?.gitWritePerformed === false
      && report.authorization?.originalClientExecuted === false
      && report.authorization?.productChangesApplied === false,
    'authorization 边界被破坏',
  );
  requireCondition(
    report.inputIntegrity?.allPinnedInputsMatch === true
      && report.inputIntegrity?.w071SourcePinsMatch === true
      && report.inputIntegrity?.w071ManifestMatch === true
      && report.inputIntegrity?.w072RuntimePinsMatch === true
      && report.inputIntegrity?.w072ManifestMatch === true
      && report.inputIntegrity?.e192ManifestMatch === true
      && report.inputIntegrity?.e192MeshPinsMatch === true,
    'inputIntegrity 未全部通过',
  );
  ensureExactIdSet(
    report.zones.map((zone) => zone.zoneId),
    RF_W080_ACTIVE_ZONE_IDS,
    'report zone',
  );
  ensureExactIdSet(
    report.probes.map((probe) => probe.probeId),
    RF_W080_PROBE_IDS,
    'report probe',
  );
  for (const [key, expected] of Object.entries(RF_W080_SUMMARY_EXPECTED)) {
    requireCondition(
      report.summary?.[key] === expected,
      `report summary ${key} 不符：actual=${report.summary?.[key]} expected=${expected}`,
    );
  }
  requireCondition(
    report.summary.browserConfirmedOriginalDefects === 0
      && report.summary.browserProductFixesAuthorized === 0,
    '浏览器裁决不得声称原版缺陷或授权产品修复',
  );
  for (const zone of report.zones) {
    requireCondition(
      zone.classification?.runtimeOracleRequired === true
        && zone.classification?.productMutationAuthorized === false,
      `zone ${zone.zoneId} 分类未保持 fail-closed`,
    );
  }
  for (const probe of report.probes) {
    requireCondition(
      probe.source?.preserved === true
        && probe.browser?.classification?.visibleCurrentWebIntersectionObserved
          === true
        && probe.browser?.classification?.confirmedOriginalDefect === false
        && probe.browser?.classification?.productChangesAuthorized === false
        && Object.values(probe.crossChecks ?? {}).every(
          (value) => value === true,
        ),
      `probe ${probe.probeId} 交叉对账或 fail-closed 状态不符`,
    );
  }
  requireCondition(
    report.candidateEvidence.grounding.browserAdjudicated === 5
      && report.candidateEvidence.grounding.staticOnly
        === RF_W080_EXPECTED.groundingCandidates - 5
      && report.candidateEvidence.overlap.browserProbeInvolving === 8
      && report.candidateEvidence.overlap.staticOnly
        === RF_W080_EXPECTED.overlapCandidates - 8
      && report.candidateEvidence.overflow.staticOnly === 10
      && report.candidateEvidence.unresolved.staticOnly === 5,
    'candidateEvidence 覆盖不变量不符',
  );
  requireCondition(
    report.rootCauseLedger?.causalClaimAllowed === false
      && report.rootCauseLedger?.lanes?.every(
        (lane) =>
          lane.closed === false && lane.productMutationAuthorized === false,
      ),
    'rootCauseLedger fail-closed 边界不符',
  );
  requireCondition(
    report.crossChecks.e192AllShapesExact === true
      && report.crossChecks.e192MissingStencilAndZBufferExact === true
      && report.crossChecks.w072SummaryRecomputed === true
      && report.crossChecks.noProductMutationAuthorized === true
      && report.crossChecks.probes.every((entry) => entry.passed === true),
    '总 crossChecks 不完整',
  );
  return true;
}

export function createRfW080Manifest(report, { matrixBytes, reportBytes }) {
  validateRfW080Report(report);
  return {
    schema: RF_W080_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W080_WORK_ITEM,
    issue: RF_W080_ISSUE,
    issueNumber: RF_W080_ISSUE_NUMBER,
    round: RF_W080_ROUND,
    generatedAt: RF_W080_GENERATED_AT,
    status: report.status,
    evidenceGrade: report.evidenceGrade,
    selfExcluded: true,
    files: [
      {
        name: 'root-cause-matrix.json',
        bytes: matrixBytes.length,
        sha256: sha256(matrixBytes),
      },
      {
        name: 'report.md',
        bytes: reportBytes.length,
        sha256: sha256(reportBytes),
      },
    ],
  };
}

export function validateRfW080Manifest(manifest, files) {
  assertObject(manifest, 'RF-W080 manifest');
  requireCondition(
    manifest.schema === RF_W080_MANIFEST_SCHEMA
      && manifest.schemaVersion === 1,
    'manifest schema 不符',
  );
  requireCondition(
    manifest.workItem === RF_W080_WORK_ITEM
      && manifest.issueNumber === RF_W080_ISSUE_NUMBER
      && manifest.round === RF_W080_ROUND
      && manifest.selfExcluded === true,
    'manifest 身份或自排除声明不符',
  );
  requireCondition(
    Array.isArray(manifest.files) && manifest.files.length === 2,
    'manifest files 必须精确为 2 项',
  );
  const expectedNames = ['root-cause-matrix.json', 'report.md'];
  requireCondition(
    isDeepStrictEqual(
      manifest.files.map((entry) => entry.name),
      expectedNames,
    ),
    'manifest file 顺序或名称不符',
  );
  for (const entry of manifest.files) {
    const bytes = files[entry.name];
    requireCondition(Buffer.isBuffer(bytes), `manifest 文件缺失：${entry.name}`);
    requireCondition(
      bytes.length === entry.bytes && sha256(bytes) === entry.sha256,
      `manifest 指纹不匹配：${entry.name}`,
    );
  }
  return true;
}

function code(value) {
  return `\`${value}\``;
}

function formatRatio(value) {
  return value === null || value === undefined ? '—' : value.toFixed(2);
}

export function renderRfW080Markdown(report) {
  validateRfW080Report(report);
  const lines = [
    `# ${report.title}`,
    '',
    `- Round：${report.round}`,
    `- Issue：${report.issue}`,
    `- Date：${report.date}`,
    `- Status：**${report.status} / ${report.evidenceGrade}**`,
    `- Product changes：${report.productChangesApplied ? 'yes' : 'no'}`,
    `- Runtime claim：${report.runtimeClaim ? 'yes' : 'no'}`,
    '',
    '## 1. 结论',
    '',
    report.statusReason,
    '',
    '> 本报告只复算 W057/W071/W072/E192 冻结证据与当前 live pin，不启动浏览器、服务、数据库、原客户端或 Git，也不修改任何产品、版本或共享索引。5 个浏览器探针证明的是“当前 Web 可见接触且源高程/静态挂载一致”，不是“原版缺陷已确认”。',
    '',
    '| 指标 | 结果 |',
    '| --- | ---: |',
    `| Active Zone | ${report.summary.activeZones}（室外 ${report.summary.outdoorZones} / 室内 ${report.summary.interiorZones}） |`,
    `| W057 状态 | PASS ${report.summary.w057PassZones} / FAIL ${report.summary.w057FailZones} |`,
    `| W071 状态 | FAIL ${report.summary.w071FailZones} / BLOCKED ${report.summary.w071BlockedZones} |`,
    `| 地形可用 / 缺失 / authoritative-zero | ${report.summary.terrainAvailableZones} / ${report.summary.terrainMissingZones} / ${report.summary.terrainAuthoritativeZeroZones} |`,
    `| 接地候选 / 浮空 / 穿地 / 不均 / 桥 | ${report.summary.groundingCandidates} / ${report.summary.supportFloatingCandidates} / ${report.summary.terrainPenetrationCandidates} / ${report.summary.unevenSupportCandidates} / ${report.summary.bridgeCandidates} |`,
    `| 重叠 / 溢出 / unresolved | ${report.summary.overlapCandidates} / ${report.summary.overflowCandidates} / ${report.summary.unresolvedCandidates} |`,
    `| W072 浏览器探针 | ${report.summary.probes}（${report.summary.probeZones} 个 Zone），target draw matched ${report.summary.browserTargetDrawMatched} |`,
    `| 当前 Web 接触像素 / 内部变化像素 / 接触三角面 | ${report.summary.browserChangedPixelsTotal} / ${report.summary.browserInteriorChangedPixelsTotal} / ${report.summary.browserContactTrianglesTotal} |`,
    `| 浏览器裁决接地候选 | ${report.summary.browserAdjudicatedGroundingCandidates} / ${report.summary.groundingCandidates} |`,
    `| E192 静态几何 | ${report.summary.e192ExactVertexMatchedShapes}/${report.summary.e192RenderedShapes} 顶点精确、${report.summary.e192ExactIndexMatchedShapes}/${report.summary.e192RenderedShapes} 索引精确 |`,
    `| E192 raw 状态 | 缺 stencil ${report.summary.e192MissingStencilShapes}/${report.summary.e192RenderedShapes}，ZBuffer (1,3,3) ${report.summary.e192ZBufferFlags3Function3Shapes}/${report.summary.e192RenderedShapes} |`,
    '',
    '## 2. 原版定位、实现要求与验收',
    '',
    `- 客户端：${code(report.originalLocator.clientBinary.path)}，${report.originalLocator.clientBinary.bytes} B，SHA-256 ${code(report.originalLocator.clientBinary.sha256)}。`,
    `- 函数锚点：${report.originalLocator.functions.map((entry) => `${code(entry.name)}（${entry.role}）`).join('；')}。`,
    '- 实现要求：未取得原版运行态 oracle 前，不改源高程、位置矩阵、pivot、碰撞、cull/depth/stencil 默认值；四区缺地形保持 BLOCKED；任何修复须绑定候选键、原版证据、版本映射、验收差值与回滚。',
    '- 验收：17/17 Zone 与 5/5 探针精确集对账；W057 叶节点独立复算；W072/E192 逐探针对账；98/98 静态几何与 raw 状态复算；全部 live pins 通过；exact-set 输出可双跑回读。',
    '',
    '## 3. 根因证据车道（非观测因果裁决）',
    '',
    '| Lane | 状态 | 已冻结事实与开放边界 |',
    '| --- | --- | --- |',
    ...report.rootCauseLedger.lanes.map(
      (lane) =>
        `| ${code(lane.id)} ${lane.lane} | ${lane.status} | ${lane.summary} |`,
    ),
    '',
    '裁决：',
    '',
    ...report.rootCauseLedger.dispositions.map((item) => `- ${item}`),
    '',
    '## 4. 17 Active Zone 矩阵',
    '',
    '| Zone | 类别 | W057 / W071 | 地形 | 接地 | 重叠 / 溢出 / U | 浏览器探针 | 主处置 |',
    '| --- | --- | --- | --- | ---: | ---: | ---: | --- |',
    ...report.zones.map((zone) => {
      const terrain = zone.terrain.missing
        ? '缺'
        : zone.terrain.authoritativeZero
          ? 'zero'
          : '有';
      return `| ${code(zone.zoneId)} ${zone.name} | ${zone.category} | ${zone.w057Status} / ${zone.w071Status} | ${terrain} | ${zone.grounding.groundingCandidateCount} | ${zone.grounding.overlapCandidateCount} / ${zone.grounding.overflowCandidateCount} / ${zone.grounding.unresolvedRecordCount} | ${zone.browserProbeIds.length} | ${code(zone.classification.primaryDisposition)} |`;
    }),
    '',
    '### 4.1 高严重度候选（每区前 2）',
    '',
    '| Zone | 候选 | 资产 / 类型 | 严重度 m | 触发 |',
    '| --- | --- | --- | ---: | --- |',
    ...report.zones.flatMap((zone) =>
      zone.grounding.topGrounding.slice(0, 2).map((candidate) =>
        `| ${zone.zoneId} | ${code(candidate.key)} | ${candidate.assetId ?? `record ${candidate.recordIndex}/${candidate.type}/${candidate.id}`} | ${candidate.severityMeters} | ${candidate.triggerCodes.join(', ')} |`,
      ),
    ),
    '',
    '## 5. 五个浏览器探针交叉复算',
    '',
    '| 探针 / 实例 | 资产与接触组件 | 源高程保留 / matrix error | 全顶点 min gap / W057 gap | 像素 / 接触三角面 | 裁决 |',
    '| --- | --- | --- | ---: | ---: | --- |',
    ...report.probes.map((probe) =>
      `| ${code(probe.probeId)} / ${code(probe.instanceId)} | ${code(probe.assetId)} · ${code(probe.e192.componentIndex)}:${code(probe.e192.componentId)} · ${code(probe.geometry.contactPrimitiveId)} | ${probe.source.preserved ? 'yes' : 'no'} / ${probe.source.matrixMaxAbsError} | ${probe.geometry.minimumTerrainGap} / ${probe.w057Candidate.supportMinimumGap}（${probe.w057Candidate.gapComparison}） | ${probe.browser.baselineHiddenChangedPixels} / ${probe.geometry.contactTriangleCount} | ${probe.browser.classification.status} |`,
    ),
    '',
    '- 5/5 探针的 Web 观测均为 `cullFaceEnabled=false`、`depthTestEnabled=true`、`depthMask=true`、`depthFunc=515`、`blendEnabled=false`、`stencilTestEnabled=false`，且与 E192 `drawStateByProbe` 逐值一致。',
    '- `zone299-stone02-72-cliff` 的 W057 支撑点最小 gap 为 `-84.8388m`，W072 全 93 顶点扫描得到 `-89.6664m`；差 `-4.8276m` 来自 12/93 支撑抽样与全顶点扫描方法差异，是证据扩展，不是源高程漂移。',
    '',
    '## 6. E192 静态父链与原始状态',
    '',
    '| 资产 | blocks / traversed / rendered | vertices / triangles | 顶点 / 索引精确 | 缺 stencil / ZBuffer |',
    '| --- | --- | ---: | --- | --- |',
    ...report.e192.assets.map((asset) =>
      `| ${code(asset.assetId)} | ${asset.blocks} / ${asset.traversedShapes} / ${asset.renderedShapes} | ${asset.vertices} / ${asset.triangles} | ${asset.exactVertexMatchedShapes}/${asset.renderedShapes} · ${asset.exactIndexMatchedShapes}/${asset.renderedShapes} | ${asset.missingStencilShapes}/${asset.renderedShapes} · ${asset.zBufferFlags3Function3Shapes}/${asset.renderedShapes} |`,
    ),
    '',
    `E192 汇总：${report.e192.recomputedSummary.renderedShapes} 个可渲染 shape、${report.e192.recomputedSummary.vertices} 顶点、${report.e192.recomputedSummary.triangles} 三角面，顶点最大误差 ${report.e192.recomputedSummary.maximumPositionAbsError}，索引 mismatch ${report.e192.recomputedSummary.indexMismatchCount}。`,
    '',
    '条件性静态默认链（**不是活动运行态**）：',
    '',
    `- ${code('drawMode=0')}、${code('cull raw=2→D3DCULL_CW')}、${code('zEnable∈{1,2}')}、${code('zWrite raw=0')}、${code('zFunc raw=8→D3DCMP_ALWAYS')}；活动 descriptor 与 D3D8 设备态仍未闭合。`,
    '- 98/98 shape raw `NiStencilProperty=null`，不得推定原版一定启用或禁用 stencil；98/98 `NiZBufferProperty(block=1,flags=3,function=3)` 已由静态字节与导出逐值确认。',
    '',
    '## 7. 候选覆盖与首批原版证据队列',
    '',
    `- 接地：${report.candidateEvidence.grounding.browserAdjudicated}/${report.candidateEvidence.grounding.total} 已做浏览器裁决，${report.candidateEvidence.grounding.staticOnly} 仅静态筛查。`,
    `- 重叠：${report.candidateEvidence.overlap.browserProbeInvolving}/${report.candidateEvidence.overlap.total} 与探针实例相关，${report.candidateEvidence.overlap.staticOnly} 仅静态筛查。`,
    `- 溢出：${report.candidateEvidence.overflow.staticOnly}/${report.candidateEvidence.overflow.total} 未做运行态裁决；unresolved：${report.candidateEvidence.unresolved.staticOnly}/${report.candidateEvidence.unresolved.total} 未做运行态裁决。`,
    '',
    '| # | 候选 | Zone | 资产 / record | 严重度 m | 触发 / 优先级 |',
    '| ---: | --- | --- | --- | ---: | --- |',
    ...report.candidateEvidence.priorityQueue.slice(0, 10).map((entry) =>
      `| ${entry.rank} | ${code(entry.key)} | ${entry.zoneId} | ${entry.assetId ?? `${entry.recordIndex}/${entry.type}/${entry.id}`} | ${entry.severityMeters} | ${entry.triggerCodes.join(', ')} / ${entry.priority} |`,
    ),
    '',
    '以上队列仅用于取得原版运行态/像素/深度/碰撞或等价 A 级证据，未获证据前禁止修改高度、缩放、pivot、碰撞或默认渲染状态。',
    '',
    '## 8. 输入、失败回退与复验',
    '',
    `- Pinned inputs：${report.inputIntegrity.pinnedInputCount}/${report.inputIntegrity.pinnedInputCount} 匹配；W071 source pins：${report.inputIntegrity.w071SourcePinCount}/${report.inputIntegrity.w071SourcePinCount}，manifest files ${report.inputIntegrity.w071ManifestFileCount}/${report.inputIntegrity.w071ManifestFileCount}；W072 runtime pins：${report.inputIntegrity.w072RuntimePinCount}/${report.inputIntegrity.w072RuntimePinCount}，manifest files ${report.inputIntegrity.w072ManifestFileCount}/${report.inputIntegrity.w072ManifestFileCount}；E192 manifest content files：${report.inputIntegrity.e192ManifestFileCount}/${report.inputIntegrity.e192ManifestFileCount}；E192 mesh pins：${report.inputIntegrity.e192MeshPinCount}/${report.inputIntegrity.e192MeshPinCount}。`,
    '- 缺地形：保持 `terrainAvailable=false`、`BLOCKED`；禁止 fallback `Y=0` 被提升为权威地形。',
    '- 输入漂移或篡改：写前退出；输出 exact-set/内容漂移：verify 拒绝而不覆盖。',
    '',
    '```powershell',
    'node --check gayax-web/src/rf-w080-building-clipping-root-cause-matrix.js',
    'node --check gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs',
    'node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs --write',
    'node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs --verify',
    'node --test gayax-web/test/rf-w080-building-clipping-root-cause-matrix.test.js',
    '```',
    '',
  ];
  return `${lines.join('\n')}`;
}
