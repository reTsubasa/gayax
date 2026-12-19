export const RF_W052_SCHEMA = 'gayax-rf-w052-grounding-regression-qa-v1';

export const RF_W052_ACTIVE_ZONE_IDS = Object.freeze([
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

export const RF_W052_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);

export const RF_W052_INTERIOR_ZONE_IDS = Object.freeze([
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

export const RF_W052_TERRAIN_PRESENT_ZONE_IDS = Object.freeze([
  '121',
  '122',
  '131',
  '199',
  '221',
  '222',
  '299',
  '321',
  '322',
  '399',
  '410',
  '499',
  '599',
]);

export const RF_W052_TERRAIN_MISSING_ZONE_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);

export const RF_W052_DEFAULT_TOLERANCE_METERS = 0.25;
export const RF_W052_DEFAULT_CAMERA_PROBE_ID =
  'zone299-bridge-titanbridge02';

export const RF_W052_EVIDENCE_BOUNDARY = Object.freeze({
  evidenceGrade: 'C-diagnostic-only',
  originalParityClaim: false,
  productChangesApplied: false,
  interiorRule:
    'Ground plane is compared with the coarse mapped interior scene bounds; '
    + 'this detects whole-scene floating/burial but is not triangle-level collision.',
  cameraRule:
    'Camera eye containment is tested against coarse world AABBs; '
    + 'containment is a fail-closed diagnostic and does not alone prove mesh penetration.',
  coverageRule:
    'Active-zone roster, terrain availability and E162 outdoor reconciliation '
    + 'coverage are summarized without promoting C-level candidates to original facts.',
});

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function vector3(value) {
  if (!Array.isArray(value) || value.length < 3) return null;
  const point = value.slice(0, 3).map(finiteNumber);
  return point.every((entry) => entry !== null) ? point : null;
}

function sortIds(values) {
  return [...values].sort((left, right) => (
    Number(left) - Number(right) || String(left).localeCompare(String(right))
  ));
}

export function normalizeWorldBounds(bounds) {
  const min = vector3(bounds?.min);
  const max = vector3(bounds?.max);
  if (!min || !max) return null;
  if (min.some((value, axis) => value > max[axis])) return null;
  return {
    min,
    max,
    size: max.map((value, axis) => round(value - min[axis])),
  };
}

export function boundsPointMargins(bounds, point) {
  const normalized = normalizeWorldBounds(bounds);
  const normalizedPoint = vector3(point);
  if (!normalized || !normalizedPoint) return null;
  return normalizedPoint.flatMap((value, axis) => [
    round(value - normalized.min[axis]),
    round(normalized.max[axis] - value),
  ]);
}

export function boundsContainsPoint(
  bounds,
  point,
  { epsilon = 1e-6 } = {},
) {
  const margins = boundsPointMargins(bounds, point);
  if (!margins) return false;
  return margins.every((margin) => margin >= -Math.abs(Number(epsilon) || 0));
}

export function measureVerticalBoundsGap({
  sceneBounds,
  groundY,
  tolerance = RF_W052_DEFAULT_TOLERANCE_METERS,
} = {}) {
  const bounds = normalizeWorldBounds(sceneBounds);
  const normalizedGroundY = finiteNumber(groundY);
  const normalizedTolerance = finiteNumber(tolerance);
  if (
    !bounds
    || normalizedGroundY === null
    || normalizedTolerance === null
    || normalizedTolerance < 0
  ) {
    return {
      status: 'FAIL',
      reason: 'invalid-input',
      gap: null,
      side: 'unavailable',
      groundY: normalizedGroundY,
      sceneMinY: bounds?.min?.[1] ?? null,
      sceneMaxY: bounds?.max?.[1] ?? null,
      tolerance: normalizedTolerance,
    };
  }
  const sceneMinY = bounds.min[1];
  const sceneMaxY = bounds.max[1];
  let gap = 0;
  let side = 'intersects-ground-plane';
  if (normalizedGroundY < sceneMinY) {
    gap = sceneMinY - normalizedGroundY;
    side = 'floating-above-ground';
  } else if (normalizedGroundY > sceneMaxY) {
    gap = normalizedGroundY - sceneMaxY;
    side = 'buried-below-ground';
  }
  const roundedGap = round(gap);
  return {
    status: roundedGap <= normalizedTolerance ? 'PASS' : 'FAIL',
    reason: roundedGap <= normalizedTolerance ? null : 'vertical-bounds-gap',
    gap: roundedGap,
    side,
    groundY: round(normalizedGroundY),
    sceneMinY: round(sceneMinY),
    sceneMaxY: round(sceneMaxY),
    tolerance: round(normalizedTolerance),
  };
}

function zonesFromReport(report) {
  return Array.isArray(report?.zones) ? report.zones : [];
}

function buildZoneMap(report) {
  return new Map(
    zonesFromReport(report).map((zone) => [String(zone.zoneId), zone]),
  );
}

export function evaluateInteriorGrounding({
  e144Matrix,
  w028Report,
  zoneIds = RF_W052_INTERIOR_ZONE_IDS,
  tolerance = RF_W052_DEFAULT_TOLERANCE_METERS,
} = {}) {
  const e144Zones = new Map(
    zonesFromReport(e144Matrix).map((zone) => [String(zone.zoneId), zone]),
  );
  const w028Zones = buildZoneMap(w028Report);
  const results = [...zoneIds].map((zoneId) => {
    const e144Zone = e144Zones.get(zoneId);
    const w028Zone = w028Zones.get(zoneId);
    const mappedBounds = e144Zone?.counts?.transform?.mappedBounds ?? null;
    const groundY = finiteNumber(w028Zone?.movement?.z);
    const measured = measureVerticalBoundsGap({
      sceneBounds: mappedBounds,
      groundY,
      tolerance,
    });
    const missing = [];
    if (!e144Zone) missing.push('e144-zone');
    if (!mappedBounds) missing.push('e144-mapped-bounds');
    if (!w028Zone) missing.push('w028-zone');
    if (groundY === null) missing.push('w028-ground-y');
    return {
      zoneId,
      zoneName: w028Zone?.zoneName ?? e144Zone?.name ?? null,
      canonicalAssetZoneId:
        e144Zone?.counts?.logicalZoneId
        ?? e144Zone?.counts?.assetZoneId
        ?? w028Zone?.expected?.interior?.assetZoneId
        ?? zoneId,
      isAlias: Boolean(
        e144Zone?.counts?.isAlias ?? w028Zone?.expected?.interior?.isAlias,
      ),
      terrainAvailable:
        e144Zone?.counts?.terrain?.serverTerrainPresent ?? null,
      ...measured,
      status: missing.length === 0 ? measured.status : 'FAIL',
      reason: missing.length === 0 ? measured.reason : missing.join(','),
    };
  });
  const failed = results.filter((result) => result.status !== 'PASS');
  const gaps = results
    .map((result) => result.gap)
    .filter((gap) => Number.isFinite(gap));
  return {
    status: failed.length === 0 ? 'PASS' : 'FAIL',
    tolerance: round(tolerance),
    checkedCount: results.length,
    passedCount: results.length - failed.length,
    failedCount: failed.length,
    failedZoneIds: failed.map((result) => result.zoneId),
    maxGap: gaps.length > 0 ? round(Math.max(...gaps)) : null,
    results,
  };
}

function bridgeCandidateRows(sceneGroundingReport, worldId) {
  const zone = sceneGroundingReport?.zones?.[worldId]
    ?? sceneGroundingReport?.zones?.find?.(
      (entry) => String(entry?.zoneId) === String(worldId),
    );
  const candidates = zone?.environment?.bridgeCandidates;
  return Array.isArray(candidates) ? candidates : [];
}

export function evaluateCameraBridgeAabb({
  w029Report,
  sceneGroundingReport,
  probeId = RF_W052_DEFAULT_CAMERA_PROBE_ID,
} = {}) {
  const probes = Array.isArray(w029Report?.probes) ? w029Report.probes : [];
  const probe = probes.find((entry) => entry?.id === probeId) ?? null;
  const worldId = String(
    probe?.observer?.worldId
    ?? probe?.observed?.worldId
    ?? '',
  );
  const eye = vector3(probe?.observed?.camera?.eye);
  const target = vector3(probe?.observed?.camera?.target);
  const candidates = bridgeCandidateRows(sceneGroundingReport, worldId);
  const candidateRows = candidates.map((candidate) => {
    const bounds = normalizeWorldBounds(candidate?.worldBounds);
    const margins = bounds && eye ? boundsPointMargins(bounds, eye) : null;
    const containsEye = Boolean(
      bounds
      && eye
      && margins
      && margins.every((margin) => margin >= 0),
    );
    return {
      instanceId: candidate?.instanceId ?? null,
      assetId: candidate?.assetId ?? null,
      bounds,
      containsEye,
      insideDepth: containsEye && margins
        ? round(Math.min(...margins))
        : null,
    };
  });
  const collisions = candidateRows.filter((row) => row.containsEye);
  const targetInstanceId = probe?.target?.instanceId ?? null;
  const targetCandidate = candidateRows.find(
    (row) => row.instanceId === targetInstanceId,
  ) ?? null;
  const failures = [];
  if (!probe) failures.push('probe-missing');
  if (!eye) failures.push('camera-eye-missing');
  if (!worldId) failures.push('world-id-missing');
  if (candidates.length === 0) failures.push('bridge-candidates-missing');
  if (collisions.length > 0) failures.push('camera-eye-inside-bridge-aabb');
  return {
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    probeId,
    worldId: worldId || null,
    targetInstanceId,
    targetAssetId: targetCandidate?.assetId ?? null,
    targetBridgeContainsEye: targetCandidate?.containsEye ?? false,
    eye: eye?.map((value) => round(value)) ?? null,
    target: target?.map((value) => round(value)) ?? null,
    checkedCount: candidateRows.length,
    collisionCount: collisions.length,
    collisions,
    failures,
  };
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

function deltaThresholds(values) {
  const valid = values.filter(Number.isFinite);
  return {
    count: valid.length,
    maxAbsoluteDelta: valid.length > 0
      ? round(Math.max(...valid))
      : null,
    meanAbsoluteDelta: valid.length > 0
      ? round(valid.reduce((total, value) => total + value, 0) / valid.length)
      : null,
    above0_01: valid.filter((value) => value > 0.01).length,
    above1: valid.filter((value) => value > 1).length,
    above3: valid.filter((value) => value > 3).length,
    above10: valid.filter((value) => value > 10).length,
    above30: valid.filter((value) => value > 30).length,
  };
}

function sourceTerrainDelta(row) {
  const elevation = finiteNumber(
    row?.geometry?.placementBaseY ?? row?.geometry?.elevationWorld,
  );
  const originTerrainZ = finiteNumber(row?.geometry?.originTerrainZ);
  return elevation === null || originTerrainZ === null
    ? null
    : Math.abs(elevation - originTerrainZ);
}

function sameIdSet(left, right) {
  const normalizedLeft = sortIds(left);
  const normalizedRight = sortIds(right);
  return normalizedLeft.length === normalizedRight.length
    && normalizedLeft.every(
      (value, index) => value === normalizedRight[index],
    );
}

export function evaluateActiveZoneCoverage({
  w049Contract,
  w028Report,
  e144Matrix,
  e162Matrix,
} = {}) {
  const activeZones = Array.isArray(w049Contract?.activeZones)
    ? w049Contract.activeZones
    : [];
  const activeById = new Map(
    activeZones.map((zone) => [String(zone.zoneId), zone]),
  );
  const w028ById = buildZoneMap(w028Report);
  const e144ById = new Map(
    zonesFromReport(e144Matrix).map((zone) => [String(zone.zoneId), zone]),
  );
  const mappingRows = Array.isArray(e162Matrix?.mappingRows)
    ? e162Matrix.mappingRows
    : [];
  const candidateRows = Array.isArray(e162Matrix?.candidateRows)
    ? e162Matrix.candidateRows
    : [];
  const mappingByZone = countBy(mappingRows.map((row) => row?.zoneId));
  const candidateRowsByZone = new Map();
  for (const row of candidateRows) {
    const zoneId = String(row?.zoneId ?? '');
    const entries = candidateRowsByZone.get(zoneId) ?? [];
    entries.push(row);
    candidateRowsByZone.set(zoneId, entries);
  }

  const rows = RF_W052_ACTIVE_ZONE_IDS.map((zoneId) => {
    const activeZone = activeById.get(zoneId) ?? null;
    const zoneCandidates = candidateRowsByZone.get(zoneId) ?? [];
    const mappedBounds = e144ById.get(zoneId)?.counts?.transform?.mappedBounds
      ?? null;
    const runtimeGroundY = finiteNumber(w028ById.get(zoneId)?.movement?.z);
    const interiorGap = mappedBounds
      ? measureVerticalBoundsGap({
        sceneBounds: mappedBounds,
        groundY: runtimeGroundY,
      }).gap
      : null;
    return {
      zoneId,
      zoneName: activeZone?.zoneName ?? w028ById.get(zoneId)?.zoneName ?? null,
      category: activeZone?.category
        ?? (RF_W052_OUTDOOR_ZONE_IDS.includes(zoneId) ? 'outdoor' : 'interior'),
      canonicalSceneId: activeZone?.canonicalSceneId ?? zoneId,
      isAlias: Boolean(activeZone?.isAlias),
      terrainAvailable:
        activeZone?.terrain?.serverTerrainPresent ?? false,
      authoritativeZero:
        activeZone?.terrain?.authoritativeZero ?? false,
      terrainBlocker: activeZone?.terrain?.blocker ?? null,
      runtimeGroundY: runtimeGroundY === null ? null : round(runtimeGroundY),
      interiorBoundsGap: interiorGap,
      e162MappingRecordCount: mappingByZone[zoneId] ?? 0,
      e162CandidateCount: zoneCandidates.length,
      sourceElevationAuthoritativeCount: zoneCandidates.filter(
        (row) => row?.placementPolicy === 'source-elevation-authoritative',
      ).length,
      terrainAnchoredOriginCount: zoneCandidates.filter(
        (row) => row?.placementPolicy === 'terrain-anchored-origin',
      ).length,
      bridgeCandidateCount: zoneCandidates.filter(
        (row) => row?.assetClass === 'bridge',
      ).length,
    };
  });

  const activeIds = rows.map((row) => row.zoneId);
  const outdoorIds = rows
    .filter((row) => row.category === 'outdoor')
    .map((row) => row.zoneId);
  const interiorIds = rows
    .filter((row) => row.category === 'interior')
    .map((row) => row.zoneId);
  const terrainPresentIds = rows
    .filter((row) => row.terrainAvailable)
    .map((row) => row.zoneId);
  const terrainMissingIds = rows
    .filter((row) => !row.terrainAvailable)
    .map((row) => row.zoneId);
  const mappedZoneIds = [...new Set(
    mappingRows.map((row) => String(row?.zoneId ?? '')),
  )].filter(Boolean);
  const sourceRows = candidateRows.filter(
    (row) => row?.placementPolicy === 'source-elevation-authoritative',
  );
  const anchoredRows = candidateRows.filter(
    (row) => row?.placementPolicy === 'terrain-anchored-origin',
  );
  const sourceDelta = deltaThresholds(sourceRows.map(sourceTerrainDelta));
  const anchoredDelta = deltaThresholds(anchoredRows.map(sourceTerrainDelta));
  const candidateClassCounts = countBy(
    candidateRows.map((row) => row?.assetClass),
  );
  const policyCounts = countBy(
    candidateRows.map((row) => row?.placementPolicy),
  );
  const summary = {
    activeZones: rows.length,
    outdoorZones: outdoorIds.length,
    interiorZones: interiorIds.length,
    terrainPresentZones: terrainPresentIds.length,
    terrainMissingZones: terrainMissingIds.length,
    authoritativeZeroZones: rows.filter(
      (row) => row.authoritativeZero,
    ).length,
    terrainMissingIds,
    e162MappingZones: mappedZoneIds.length,
    e162MappingZoneIds: sortIds(mappedZoneIds),
    e162MappingRows: mappingRows.length,
    e162CandidateRows: candidateRows.length,
    sourceElevationAuthoritativeRows: sourceRows.length,
    terrainAnchoredRows: anchoredRows.length,
    candidateClassCounts,
    policyCounts,
    sourceElevationTerrainDelta: sourceDelta,
    terrainAnchoredTerrainDelta: anchoredDelta,
  };
  const failures = [];
  if (!sameIdSet(activeIds, RF_W052_ACTIVE_ZONE_IDS)) {
    failures.push('active-zone-roster-mismatch');
  }
  if (!sameIdSet(outdoorIds, RF_W052_OUTDOOR_ZONE_IDS)) {
    failures.push('outdoor-zone-set-mismatch');
  }
  if (!sameIdSet(interiorIds, RF_W052_INTERIOR_ZONE_IDS)) {
    failures.push('interior-zone-set-mismatch');
  }
  if (!sameIdSet(terrainPresentIds, RF_W052_TERRAIN_PRESENT_ZONE_IDS)) {
    failures.push('terrain-present-zone-set-mismatch');
  }
  if (!sameIdSet(terrainMissingIds, RF_W052_TERRAIN_MISSING_ZONE_IDS)) {
    failures.push('terrain-missing-zone-set-mismatch');
  }
  if (!sameIdSet(mappedZoneIds, RF_W052_OUTDOOR_ZONE_IDS)) {
    failures.push('e162-mapping-zone-set-mismatch');
  }
  const mappingSummary = e162Matrix?.summary?.mappingSummary;
  if (
    mappingSummary
    && finiteNumber(mappingSummary.rows) !== mappingRows.length
  ) {
    failures.push('e162-mapping-row-count-mismatch');
  }
  const candidateSummary = e162Matrix?.summary?.candidateSummary;
  if (
    candidateSummary
    && finiteNumber(candidateSummary.count) !== candidateRows.length
  ) {
    failures.push('e162-candidate-row-count-mismatch');
  }
  if (
    finiteNumber(w049Contract?.summary?.activeZones)
    && finiteNumber(w049Contract.summary.activeZones) !== rows.length
  ) {
    failures.push('w049-active-zone-count-mismatch');
  }
  const residuals = [
    {
      id: 'RF-W052-R01',
      note:
        'E162 地形接地逐条复算只覆盖 6 个室外 Active Zone；11 个室内区仅有 E144 bounds 与 W028 地面平面证据。',
    },
    {
      id: 'RF-W052-R02',
      note:
        '120/220/320/520 缺 server terrain；本 QA 只汇总其不可用状态，不折算为零。',
    },
    {
      id: 'RF-W052-R03',
      note:
        '室内 gap 与相机 AABB 均为 C 级诊断，未替代原版三角度量、碰撞网格或同机位像素 A/B。',
    },
  ];
  return {
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    failures,
    summary,
    rows,
    residuals,
  };
}

export function evaluateGroundingRegressionQA(input = {}) {
  const interiorGrounding = evaluateInteriorGrounding({
    e144Matrix: input.e144Matrix,
    w028Report: input.w028Report,
    tolerance: input.tolerance,
  });
  const cameraBridgeAabb = evaluateCameraBridgeAabb({
    w029Report: input.w029Report,
    sceneGroundingReport: input.sceneGroundingReport,
    probeId: input.probeId,
  });
  const activeZoneCoverage = evaluateActiveZoneCoverage({
    w049Contract: input.w049Contract,
    w028Report: input.w028Report,
    e144Matrix: input.e144Matrix,
    e162Matrix: input.e162Matrix,
  });
  const checks = {
    interiorGrounding,
    cameraBridgeAabb,
    activeZoneCoverage,
  };
  const failedChecks = Object.entries(checks)
    .filter(([, value]) => value.status !== 'PASS')
    .map(([name]) => name);
  return {
    schema: RF_W052_SCHEMA,
    evidenceBoundary: RF_W052_EVIDENCE_BOUNDARY,
    status: failedChecks.length === 0 ? 'PASS' : 'FAIL',
    summary: {
      checks: Object.keys(checks).length,
      passed: Object.keys(checks).length - failedChecks.length,
      failed: failedChecks.length,
      failedChecks,
    },
    checks,
  };
}

export function formatRfW052Report(report) {
  const lines = [
    'RF-W052 Grounding Regression QA',
    `Overall: ${report.status} (${report.summary.passed}/${report.summary.checks} checks passed)`,
    'Evidence: C diagnostic only; originalParityClaim=false; productChangesApplied=false.',
    '',
  ];
  const interior = report.checks.interiorGrounding;
  lines.push(
    `[${interior.status}] Interior scene bounds vs runtime ground`,
    `  checked=${interior.checkedCount} passed=${interior.passedCount} failed=${interior.failedCount} tolerance=${interior.tolerance}m maxGap=${interior.maxGap}m`,
  );
  for (const row of interior.results) {
    const detail = row.gap === null
      ? `reason=${row.reason ?? 'unknown'}`
      : `ground=${row.groundY} sceneY=[${row.sceneMinY},${row.sceneMaxY}] gap=${row.gap} side=${row.side}`;
    lines.push(`  ${row.status} zone=${row.zoneId} ${detail}`);
  }
  lines.push('');
  const camera = report.checks.cameraBridgeAabb;
  lines.push(
    `[${camera.status}] Outdoor camera eye vs bridge AABB`,
    `  probe=${camera.probeId} world=${camera.worldId} checked=${camera.checkedCount} collisions=${camera.collisionCount}`,
    `  eye=${JSON.stringify(camera.eye)} target=${camera.targetInstanceId} (${camera.targetAssetId})`,
  );
  if (camera.collisions.length === 0) {
    lines.push('  no camera-eye AABB containment detected');
  } else {
    for (const collision of camera.collisions) {
      lines.push(
        `  FAIL eye inside ${collision.instanceId} (${collision.assetId}) depth=${collision.insideDepth}m`,
      );
    }
  }
  if (camera.failures.length > 0) {
    lines.push(`  failures=${camera.failures.join(',')}`);
  }
  lines.push('');
  const coverage = report.checks.activeZoneCoverage;
  const summary = coverage.summary;
  lines.push(
    `[${coverage.status}] Active-zone grounding coverage and delta summary`,
    `  active=${summary.activeZones} outdoor=${summary.outdoorZones} interior=${summary.interiorZones}`,
    `  terrain present=${summary.terrainPresentZones} missing=${summary.terrainMissingZones} (${summary.terrainMissingIds.join(',')}) authoritativeZero=${summary.authoritativeZeroZones}`,
    `  E162 mapping=${summary.e162MappingZones} zones / ${summary.e162MappingRows} rows; candidates=${summary.e162CandidateRows}`,
    `  source-elevation rows=${summary.sourceElevationAuthoritativeRows} delta max=${summary.sourceElevationTerrainDelta.maxAbsoluteDelta}m >10m=${summary.sourceElevationTerrainDelta.above10} >30m=${summary.sourceElevationTerrainDelta.above30}`,
    `  terrain-anchored rows=${summary.terrainAnchoredRows} delta max=${summary.terrainAnchoredTerrainDelta.maxAbsoluteDelta}m >10m=${summary.terrainAnchoredTerrainDelta.above10}`,
    `  candidate classes=${JSON.stringify(summary.candidateClassCounts)}`,
  );
  if (coverage.failures.length > 0) {
    lines.push(`  failures=${coverage.failures.join(',')}`);
  }
  lines.push('');
  lines.push('Residuals:');
  for (const residual of coverage.residuals) {
    lines.push(`  ${residual.id}: ${residual.note}`);
  }
  return `${lines.join('\n')}\n`;
}
