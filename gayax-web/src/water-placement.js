export const WATER_PLACEMENT_SCHEMA = 1;
export const WATER_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const WATER_WORLD_SCALE = 1 / WATER_CLIENT_UNITS_PER_WORLD_UNIT;
export const WATER_WEBGL_CONVERSION =
  'nif(x,y,z) -> webgl(x/20,z/20,+y/20)';

export const WATER_LOADER_FAMILIES = Object.freeze({
  1: Object.freeze(['w100', 'w101', 'w102', 'w103', 'w104']),
  2: Object.freeze(['w200', 'w201', 'w202', 'w203', 'w204']),
  3: Object.freeze(['w300', 'w301', 'w302', 'w303', 'w304']),
  4: Object.freeze([
    'w400',
    'w401',
    'w402',
    'w403',
    'w404',
    'w406',
    'w407',
    'w409',
  ]),
  5: Object.freeze(['w500', 'w501', 'w502', 'w503']),
});

export const WATER_NIF_IDS = Object.freeze(
  Object.values(WATER_LOADER_FAMILIES).flat(),
);

export const WATER_FAMILY_MODERN_ZONE_CANDIDATES = Object.freeze({
  1: Object.freeze([
    Object.freeze({
      modernZoneId: 199,
      evidenceGrade: 'B',
      basis: 'modern-zone-membership-and-loader-family',
      requiresDynamicVerification: false,
    }),
  ]),
  2: Object.freeze([
    Object.freeze({
      modernZoneId: 299,
      evidenceGrade: 'B',
      basis: 'modern-zone-membership-and-loader-family',
      requiresDynamicVerification: false,
    }),
  ]),
  3: Object.freeze([
    Object.freeze({
      modernZoneId: 399,
      evidenceGrade: 'B',
      basis: 'modern-zone-membership-and-loader-family',
      requiresDynamicVerification: false,
    }),
  ]),
  4: Object.freeze([
    Object.freeze({
      modernZoneId: 499,
      evidenceGrade: 'B',
      basis: 'modern-zone-membership-and-loader-family',
      requiresDynamicVerification: false,
    }),
    Object.freeze({
      modernZoneId: 410,
      evidenceGrade: 'C',
      basis: 'legacy-zone-hundreds-branch-candidate',
      requiresDynamicVerification: true,
    }),
  ]),
  5: Object.freeze([
    Object.freeze({
      modernZoneId: 599,
      evidenceGrade: 'B',
      basis: 'modern-zone-membership-and-loader-family',
      requiresDynamicVerification: false,
    }),
  ]),
});

export const WATER_PLACEMENT_EVIDENCE = Object.freeze({
  loaderFamily: Object.freeze({
    grade: 'A',
    status: 'static-client-branch-confirmed',
    rule: 'floor(ZoneID / 100) selects families 1..5',
    reference: 'RR-W007A / FUN_0057A0E0',
  }),
  legacyZoneJoin: Object.freeze({
    grade: 'B',
    status: 'geometry-overlap-candidate',
    threshold: {
      overlapAreaGreaterThan: 100,
      overlapWidthGreaterThan: 0.01,
      overlapHeightGreaterThan: 0.01,
    },
  }),
  modernZoneJoin: Object.freeze({
    grade: 'B',
    status: 'loader-family-and-modern-membership-candidate',
    exception: 'Zone 410 is a C-level hundred-branch candidate until dynamically verified',
  }),
  serverEntityJoin: Object.freeze({
    grade: 'D',
    status: 'no-water-entity-in-archived-server-data',
  }),
  originalRuntimeOrientation: Object.freeze({
    grade: 'C',
    status: 'not-dynamically-verified-against-original-client',
  }),
  modernRuntimeOrientation: Object.freeze({
    grade: 'B',
    status: 'aligned-with-modern-environment-pipeline',
    environmentTransform: '(x, y, z) -> (x, z, +y)',
    conversion: WATER_WEBGL_CONVERSION,
  }),
});

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function round(value, digits = 6) {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

export function normalizeHorizontalRect(bounds) {
  if (!bounds || typeof bounds !== 'object') return null;
  const minX = finiteNumber(bounds.minX ?? bounds.min?.[0]);
  const minY = finiteNumber(bounds.minY ?? bounds.min?.[1]);
  const maxX = finiteNumber(bounds.maxX ?? bounds.max?.[0]);
  const maxY = finiteNumber(bounds.maxY ?? bounds.max?.[1]);
  if (
    minX === null
    || minY === null
    || maxX === null
    || maxY === null
    || maxX <= minX
    || maxY <= minY
  ) {
    return null;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function serverWorldHorizontalRect(bounds) {
  if (
    !Array.isArray(bounds?.serverWorld?.min)
    || !Array.isArray(bounds?.serverWorld?.max)
  ) {
    return null;
  }
  return normalizeHorizontalRect({
    minX: bounds.serverWorld.min[0],
    minY: bounds.serverWorld.min[1],
    maxX: bounds.serverWorld.max[0],
    maxY: bounds.serverWorld.max[1],
  });
}

export function buildWaterPlacementContext(clientMap) {
  const legacyZones = [];
  const legacyZoneIds = new Set();
  for (const entry of clientMap?.maps ?? []) {
    const legacyZoneId = String(entry?.sourceZoneId ?? entry?.id ?? '').trim();
    if (!legacyZoneId || legacyZoneIds.has(legacyZoneId)) continue;
    const bounds = normalizeHorizontalRect(entry?.sourceBounds);
    if (!bounds) continue;
    legacyZoneIds.add(legacyZoneId);
    legacyZones.push({
      legacyZoneId,
      legacyZoneName: entry?.name ?? null,
      bounds,
    });
  }
  legacyZones.sort((left, right) => (
    Number(left.legacyZoneId) - Number(right.legacyZoneId)
  ));

  const modernZones = [];
  const modernZoneIds = new Set();
  for (const entry of clientMap?.worldBaseMaps ?? []) {
    const modernZoneId = String(entry?.worldZoneId ?? '').trim();
    if (!modernZoneId || modernZoneIds.has(modernZoneId)) continue;
    const bounds = normalizeHorizontalRect(entry?.worldBounds);
    if (!bounds) continue;
    modernZoneIds.add(modernZoneId);
    modernZones.push({
      modernZoneId,
      modernZoneName: entry?.worldZoneName ?? null,
      bounds,
      expectedMemberZoneIds: (entry?.expectedMemberZoneIds ?? [])
        .map((zoneId) => String(zoneId)),
      mappingBasis: entry?.mappingBasis ?? null,
      coverage: entry?.coverage ?? null,
    });
  }
  modernZones.sort((left, right) => (
    Number(left.modernZoneId) - Number(right.modernZoneId)
  ));

  const requiredModernZoneIds = [199, 299, 399, 410, 499, 599]
    .map(String);
  const missingModernZoneIds = requiredModernZoneIds
    .filter((zoneId) => !modernZoneIds.has(zoneId));

  return {
    schema: WATER_PLACEMENT_SCHEMA,
    status: missingModernZoneIds.length === 0
      ? 'ready'
      : 'incomplete-client-map',
    source: 'gayax-client-map.json',
    legacyZones,
    modernZones,
    missingModernZoneIds,
  };
}

export function overlapMetrics(nifBounds, zoneBounds) {
  const source = normalizeHorizontalRect(nifBounds);
  const zone = normalizeHorizontalRect(zoneBounds);
  if (!source || !zone) {
    throw new Error('水面与 Zone 的二维包围盒无效');
  }
  const overlapWidth = Math.max(
    0,
    Math.min(source.maxX, zone.maxX) - Math.max(source.minX, zone.minX),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(source.maxY, zone.maxY) - Math.max(source.minY, zone.minY),
  );
  const overlapArea = overlapWidth * overlapHeight;
  const sourceArea = source.width * source.height;
  const zoneArea = zone.width * zone.height;
  return {
    overlapWidth: round(overlapWidth),
    overlapHeight: round(overlapHeight),
    overlapArea: round(overlapArea),
    bboxContainment: round(sourceArea > 0 ? overlapArea / sourceArea : 0),
    zoneCoverage: round(zoneArea > 0 ? overlapArea / zoneArea : 0),
  };
}

function isSignificantOverlap(metrics) {
  return metrics.overlapArea > 100
    && metrics.overlapWidth > 0.01
    && metrics.overlapHeight > 0.01;
}

function modernLocalBounds(bounds, modernBounds) {
  return {
    minX: round(bounds.serverWorld.min[0] - modernBounds.minX),
    maxX: round(bounds.serverWorld.max[0] - modernBounds.minX),
    minZ: round(bounds.serverWorld.min[1] - modernBounds.minY),
    maxZ: round(bounds.serverWorld.max[1] - modernBounds.minY),
    minY: round(bounds.serverWorld.min[2]),
    maxY: round(bounds.serverWorld.max[2]),
  };
}

function waterClientPaths(nifId) {
  return {
    packed: `/zone/water/${nifId}.nif`,
    loose: `Data/zone/${nifId}.nif`,
  };
}

function normalizePlacementContext(context) {
  if (!context || !Array.isArray(context.legacyZones)) {
    return {
      status: 'missing-client-map',
      legacyZones: [],
      modernZones: [],
      missingModernZoneIds: [199, 299, 399, 410, 499, 599].map(String),
    };
  }
  return context;
}

export function buildWaterNifPlacement({
  nifId,
  bounds,
  context,
}) {
  const family = Number(nifId.slice(1, 2));
  const resolvedContext = normalizePlacementContext(context);
  const worldRect = serverWorldHorizontalRect(bounds);
  if (!worldRect) {
    throw new Error(`水面 ${nifId} 缺少有效的服务端世界包围盒`);
  }
  const sourceArea = worldRect.width * worldRect.height;

  const legacyZoneCandidates = [];
  const legacyBoundaryFalsePositives = [];
  for (const zone of resolvedContext.legacyZones) {
    const metrics = overlapMetrics(worldRect, zone.bounds);
    if (metrics.overlapArea <= 0) continue;
    const candidate = {
      legacyZoneId: zone.legacyZoneId,
      legacyZoneName: zone.legacyZoneName,
      basis: 'B-inferred-bbox-overlap',
      ...metrics,
    };
    if (isSignificantOverlap(metrics)) {
      legacyZoneCandidates.push(candidate);
    } else {
      legacyBoundaryFalsePositives.push(candidate);
    }
  }
  legacyZoneCandidates.sort((left, right) => (
    right.overlapArea - left.overlapArea
      || Number(left.legacyZoneId) - Number(right.legacyZoneId)
  ));
  legacyBoundaryFalsePositives.sort((left, right) => (
    left.overlapArea - right.overlapArea
      || Number(left.legacyZoneId) - Number(right.legacyZoneId)
  ));

  const candidateDefinitions = WATER_FAMILY_MODERN_ZONE_CANDIDATES[family] ?? [];
  const modernZoneCandidates = candidateDefinitions.map((definition) => {
    const zone = resolvedContext.modernZones.find(
      (entry) => Number(entry.modernZoneId) === definition.modernZoneId,
    );
    if (!zone) {
      return {
        ...definition,
        status: 'modern-zone-missing-from-client-map',
        overlapWidth: 0,
        overlapHeight: 0,
        overlapArea: 0,
        bboxContainment: 0,
        zoneCoverage: 0,
        outsideArea: round(sourceArea),
        outsideRatio: 1,
        localBounds: null,
      };
    }
    const metrics = overlapMetrics(worldRect, zone.bounds);
    const outsideArea = Math.max(0, sourceArea - metrics.overlapArea);
    const outsideRatio = sourceArea > 0 ? outsideArea / sourceArea : 0;
    const outsideWidth = Math.max(0, worldRect.width - metrics.overlapWidth);
    const outsideHeight = Math.max(0, worldRect.height - metrics.overlapHeight);
    const boundaryToleranceApplied = outsideArea > 1e-6
      && outsideArea <= 100
      && (outsideWidth <= 0.01 || outsideHeight <= 0.01);
    const significantOverlap = isSignificantOverlap(metrics);
    const status = outsideArea <= 1e-6 || boundaryToleranceApplied
      ? 'within-modern-zone'
      : significantOverlap
        ? 'partial-outside-modern-zone'
        : 'outside-modern-zone';
    return {
      ...definition,
      modernZoneName: zone.modernZoneName,
      status,
      boundaryToleranceApplied,
      boundaryContactOnly:
        metrics.overlapArea > 0 && !significantOverlap,
      ...metrics,
      outsideArea: round(outsideArea),
      outsideRatio: round(outsideRatio),
      outsideWidth: round(outsideWidth),
      outsideHeight: round(outsideHeight),
      localBounds: modernLocalBounds(bounds, zone.bounds),
    };
  });

  const filenameLegacyZoneId = nifId.slice(1);
  const matchingLegacyCandidate = legacyZoneCandidates.some(
    (entry) => entry.legacyZoneId === filenameLegacyZoneId,
  );

  return {
    legacySourceFamily: String(family),
    legacyLoaderFamily: family,
    clientPaths: waterClientPaths(nifId),
    sourceCoordinates: 'nif-world-space-preplaced',
    filenameLegacyZoneId,
    filenameLegacyZoneCandidate: matchingLegacyCandidate,
    legacyZoneCandidates,
    legacyBoundaryFalsePositives,
    modernZoneId: null,
    modernZoneCandidates,
    placementStatus: 'source-world-space-unverified',
    runtimePlacementStatus: 'environment-aligned-candidate',
    runtimeReadiness: 'manifest-ready-renderer-not-wired',
    webglConversion: WATER_WEBGL_CONVERSION,
    evidence: WATER_PLACEMENT_EVIDENCE,
  };
}

export function buildWaterPlacementPlan({
  placements,
  context,
}) {
  const resolvedContext = normalizePlacementContext(context);
  const normalizedPlacements = (placements ?? []).map((entry) => ({
    id: entry.id ?? entry.nifId ?? null,
    ...(entry.placement ?? entry),
    url: entry.url ?? entry.nifUrl ?? null,
    sceneUrl: entry.sceneUrl ?? entry.scene?.url ?? null,
    bounds: entry.bounds ?? null,
  }));
  const placementsById = new Map(
    normalizedPlacements
      .filter((entry) => entry.id)
      .map((entry) => [entry.id, entry]),
  );
  const families = Object.entries(WATER_LOADER_FAMILIES).map(
    ([familyKey, nifIds]) => {
      const family = Number(familyKey);
      const modernCandidates = (
        WATER_FAMILY_MODERN_ZONE_CANDIDATES[family] ?? []
      ).map((candidate) => {
        const zone = resolvedContext.modernZones.find(
          (entry) => Number(entry.modernZoneId) === candidate.modernZoneId,
        );
        return {
          ...candidate,
          modernZoneName: zone?.modernZoneName ?? null,
          modernZonePresentInClientMap: Boolean(zone),
        };
      });
      return {
        loaderFamily: family,
        clientBranchCondition: `floor(ZoneID / 100) == ${family}`,
        evidenceGrade: 'A',
        nifIds: [...nifIds],
        clientPaths: nifIds.map((nifId) => ({
          nifId,
          ...waterClientPaths(nifId),
        })),
        modernZoneCandidates: modernCandidates,
      };
    },
  );

  const modernZones = resolvedContext.modernZones.map((zone) => {
    const matchingFamilies = Object.entries(
      WATER_FAMILY_MODERN_ZONE_CANDIDATES,
    ).flatMap(([familyKey, candidates]) => (
      candidates
        .filter((candidate) => Number(candidate.modernZoneId)
          === Number(zone.modernZoneId))
        .map((candidate) => ({
          loaderFamily: Number(familyKey),
          ...candidate,
        }))
    ));
    const chosen = matchingFamilies.find(
      (candidate) => candidate.evidenceGrade === 'B',
    ) ?? matchingFamilies[0] ?? null;
    const nifIds = chosen
      ? [...WATER_LOADER_FAMILIES[chosen.loaderFamily]]
      : [];
    return {
      modernZoneId: Number(zone.modernZoneId),
      modernZoneName: zone.modernZoneName,
      bounds: zone.bounds,
      expectedLegacyZoneIds: zone.expectedMemberZoneIds,
      loaderFamily: chosen?.loaderFamily ?? null,
      evidenceGrade: chosen?.evidenceGrade ?? 'C',
      basis: chosen?.basis ?? 'unresolved',
      requiresDynamicVerification:
        chosen?.requiresDynamicVerification ?? true,
      loadPolicy: 'load-all-family-nifs-once',
      nifIds,
      assets: nifIds.map((nifId) => {
        const placement = placementsById.get(nifId) ?? null;
        return {
          nifId,
          nifUrl: placement?.url ?? null,
          sceneUrl: placement?.sceneUrl ?? null,
          bounds: placement?.bounds ?? null,
          clientPaths: placement?.clientPaths ?? null,
          runtimePlacementStatus:
            placement?.runtimePlacementStatus ?? null,
        };
      }),
      candidates: matchingFamilies,
    };
  });

  const boundaryFalsePositives = normalizedPlacements.flatMap((placement) => (
    (placement.legacyBoundaryFalsePositives ?? []).map((entry) => ({
      nifId: placement.id,
      ...entry,
    }))
  ));

  return {
    schema: WATER_PLACEMENT_SCHEMA,
    status: resolvedContext.status ?? 'ready',
    source: resolvedContext.source ?? 'unavailable',
    evidence: WATER_PLACEMENT_EVIDENCE,
    coordinateSystem: {
      source: 'nif-z-up-right-handed',
      clientUnitsPerWorldUnit: WATER_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: WATER_WORLD_SCALE,
      clientToServerWorld: '(x,y,z) -> (x/20,y/20,z/20)',
      modernWebglConversion: WATER_WEBGL_CONVERSION,
      originalClientRuntimeSign: 'C-not-dynamically-verified',
      modernAlignmentBasis:
        'B-inferred-from-environment-pipeline-(x,y,z)->(x,z,+y)',
    },
    runtimeBoundary:
      'placement manifest only; renderer, collision, swimming and server water entities are not wired',
    runtimeIntegration: {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
    families,
    modernZones,
    missingModernZoneIds: resolvedContext.missingModernZoneIds ?? [],
    boundaryFalsePositives,
  };
}
