import {
  getEnvironmentAssetArchive,
  getEnvironmentMeshPackage,
} from './environment-assets.js';
import {
  getTerrain,
} from './terrain.js';
import {
  getTerrainHeightSampler,
} from './terrain-height.js';
import {
  ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
  buildEnvironmentModelMatrix,
} from '../public/world-renderer.js';
import {
  decodePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  transformModelPointToWorld,
} from './scene-grounding-qa.js';

export const BUILDING_GROUNDING_TRIAGE_SCHEMA =
  'gayax-building-grounding-triage-v1';

export const BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA =
  'gayax-building-grounding-priority-checklist-v1';

export const BUILDING_GROUNDING_TRIAGE_BUCKETS = Object.freeze([
  'must-review',
  'unresolved',
  'likely-legitimate',
]);

export const BUILDING_GROUNDING_TRIAGE_PRIORITIES = Object.freeze([
  'P0',
  'P1',
  'P2',
  'P3',
]);

export const BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS = Object.freeze({
  directBuildingDeepGapMeters: 10,
  directBuildingCriticalGapMeters: 30,
  groupMajorTriggeredComponentRatio: 0.5,
  groupCriticalTriggeredComponentRatio: 0.75,
  groupCriticalComponentGapMeters: 30,
  overlapHighDetailMinExtentMeters: 10,
  overlapHighDetailRelativeFraction: 0.5,
  overlapMultiUnitHitCount: 5,
});

export const BUILDING_GROUNDING_ORIGINAL_EVIDENCE_ARTIFACTS =
  Object.freeze([
    Object.freeze({
      evidenceId: 'E148',
      path:
        'gayax-web/output/reverse-e148-original-transform-elevation-bridge-'
        + 'closure/bridge-semantics-matrix.json',
      use: 'bridge-deck-pier-approach-semantics-remain-open',
      readAsTruth: false,
    }),
    Object.freeze({
      evidenceId: 'E162',
      path:
        'gayax-web/output/reverse-e162-terrain-grounding-'
        + 'reconciliation/grounding-reconciliation-matrix.json',
      use: 'source-elevation-authoritative-placement-boundary',
      readAsTruth: false,
    }),
  ]);

export const BUILDING_GROUNDING_TRIAGE_RULES = Object.freeze({
  scope:
    'C-level static prioritization only; thresholds are QA heuristics, not '
    + 'recovered original game formulas; no bucket confirms visible '
    + 'penetration or authorizes product placement changes',
  groundingCandidates: Object.freeze({
    building:
      'all direct building candidates are must-review; support gap >= 30m '
      + 'is P0, >= 10m is P1, otherwise P2',
    environmentGroup:
      'recompute the 5% lowest support band per decoded GOB component; '
      + '>= 50% triggered or any triggered component gap >= 30m is '
      + 'must-review, otherwise unresolved; decisive triggered evidence '
      + 'remains must-review even when some components lack support '
      + 'samples, while incomplete or unavailable decomposition without '
      + 'decisive evidence stays unresolved (never likely-legitimate)',
    bridge:
      'always unresolved with original deck/pier/approach semantics marked '
      + 'open; any bridge grounding candidate remains a review item',
  }),
  overlaps: Object.freeze({
    likelyLegitimate:
      'only when both instances have complete NIF-derived detail '
      + 'decomposition and zero GOB-component/primitive 3D AABBs overlap '
      + 'beyond the configured tolerance; this clears only a coarse AABB '
      + 'screening candidate and never proves triangle separation',
    unresolved:
      'any retained detail AABB overlap or unavailable/partial detail '
      + 'decomposition remains unresolved; fail-closed fallback forbids '
      + 'downgrading missing decomposition to likely-legitimate',
    priority:
      'retained detail hits are P1 only for direct building|building pairs '
      + 'with >= 10m extent and either >= 50% relative extent or >= 5 unit '
      + 'pair hits; other retained hits are P2; coarse-only artifacts are P3',
  }),
});

export const BUILDING_GROUNDING_TRIAGE_BOUNDARY = Object.freeze({
  evidenceGrade: 'C',
  triageIsPrioritizationOnly: true,
  visiblePenetrationConfirmed: false,
  triangleIntersectionPerformed: false,
  originalRuntimeArbitrationApplied: false,
  coarseAabbClearedDoesNotProveTriangleSeparation: true,
  originalNifPlacementAuthorityClaimed: false,
  productChangesApplied: false,
  originalEvidenceSources:
    'original GOB/GRS container and component NIF entry hashes plus TOB '
    + 'placement rows; E148 bridge structural labels remain open and E162 '
    + 'fixes the source-elevation-authoritative boundary, neither report '
    + 'is treated as runtime truth',
});

export const BUILDING_GROUNDING_TRIAGE_FALLBACK = Object.freeze({
  onMeshOrGeometryUnavailable: 'unresolved-with-fallback-candidate-preserved',
  onPartialPrimitiveOrComponentDecomposition:
    'unresolved-with-fallback-candidate-preserved',
  onZeroDetailHitsWithIncompleteDecomposition:
    'unresolved-never-likely-legitimate',
  onBridgeStructuralSemanticsMissing:
    'unresolved-with-deck-pier-approach-labels-null',
  onUnknownAssetClass: 'unresolved-with-fallback-candidate-preserved',
  productMutationAllowed: false,
});

const BUCKET_ORDER = new Map(
  BUILDING_GROUNDING_TRIAGE_BUCKETS.map((bucket, index) => [bucket, index]),
);

const PRIORITY_ORDER = new Map(
  BUILDING_GROUNDING_TRIAGE_PRIORITIES.map((priority, index) => [
    priority,
    index,
  ]),
);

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

function normalizedBounds(bounds) {
  if (!bounds) return null;
  const min = Array.isArray(bounds.min)
    ? bounds.min.slice(0, 3).map(finiteNumber)
    : null;
  const max = Array.isArray(bounds.max)
    ? bounds.max.slice(0, 3).map(finiteNumber)
    : null;
  if (
    !min
    || !max
    || min.some((value) => value === null)
    || max.some((value) => value === null)
    || min.some((value, axis) => value > max[axis])
  ) {
    return null;
  }
  return {
    min,
    max,
    size: max.map((value, axis) => value - min[axis]),
  };
}

function boundsMaxSpan(bounds) {
  const normalized = normalizedBounds(bounds);
  return normalized ? Math.max(...normalized.size) : null;
}

function compareText(left, right) {
  return String(left ?? '').localeCompare(String(right ?? ''));
}

function compareZoneIds(left, right) {
  return (
    Number(left) - Number(right)
    || compareText(left, right)
  );
}

function compareComponentIndexes(left, right) {
  const numericLeft = Number(left);
  const numericRight = Number(right);
  const bothNumeric = Number.isFinite(numericLeft)
    && Number.isFinite(numericRight);
  return (
    (bothNumeric ? numericLeft - numericRight : 0)
    || compareText(left, right)
  );
}

function triggerCodesForGaps(gapMin, gapMax, threshold) {
  const codes = [];
  if (!Number.isFinite(gapMin)) return codes;
  if (gapMin > threshold) codes.push('support-floating');
  if (gapMin < -threshold) codes.push('terrain-penetration');
  if (
    Number.isFinite(gapMax)
    && gapMax - gapMin > threshold * 2
    && gapMax > threshold
  ) {
    codes.push('uneven-support');
  }
  return codes;
}

function normalizedSourceEvidence(mesh) {
  const source = mesh?.source ?? {};
  const componentNifReferenceMap = new Map();
  if (Array.isArray(source.components)) {
    for (const component of source.components) {
      const entryName = component?.entryName;
      if (typeof entryName !== 'string' || !entryName) continue;
      const sourcePackage = typeof component?.sourcePackage === 'string'
        ? component.sourcePackage
        : typeof source.packageKey === 'string'
          ? source.packageKey
          : null;
      const key = `${sourcePackage ?? ''}|${normalizedNifEntryName(entryName)}`;
      if (componentNifReferenceMap.has(key)) continue;
      componentNifReferenceMap.set(key, {
        componentIndex: String(component?.componentIndex ?? 0),
        componentId: component?.componentId ?? null,
        componentEntryName: entryName.startsWith('/')
          ? entryName
          : `/${entryName}`,
        sourcePackage,
      });
    }
  }
  const componentNifReferences = [...componentNifReferenceMap.values()]
    .sort((left, right) => (
      compareText(left.sourcePackage, right.sourcePackage)
      || compareText(left.componentEntryName, right.componentEntryName)
      || compareComponentIndexes(
        left.componentIndex,
        right.componentIndex,
      )
    ));
  const componentNifEntries = [...new Set(
    componentNifReferences.map((reference) => reference.componentEntryName),
  )].sort(compareText);
  const containerKind = typeof source.packagePath === 'string'
    ? 'grs-entry'
    : typeof source.gobPath === 'string'
      ? 'gob-container'
      : 'unavailable';
  return {
    containerKind,
    packagePath:
      typeof source.packagePath === 'string' ? source.packagePath : null,
    entryName:
      typeof source.entryName === 'string'
        ? source.entryName
        : typeof source.gobFileName === 'string'
          ? source.gobFileName
          : null,
    entryBytes: roundNullable(source.entryBytes ?? source.gobBytes),
    entrySha256:
      typeof source.entrySha256 === 'string'
        ? source.entrySha256
        : typeof source.gobSha256 === 'string'
          ? source.gobSha256
          : null,
    packageBytes: roundNullable(source.packageBytes),
    packageSha256:
      typeof source.packageSha256 === 'string' ? source.packageSha256 : null,
    gobPath:
      typeof source.gobPath === 'string' ? source.gobPath : null,
    gobBytes: roundNullable(source.gobBytes),
    gobSha256:
      typeof source.gobSha256 === 'string' ? source.gobSha256 : null,
    componentNifEntryCount: componentNifReferences.length,
    componentNifEntries,
    componentNifReferences,
    sourceShapes: roundNullable(source.sourceShapes),
    blockCount: roundNullable(source.blockCount),
  };
}

function normalizedNifEntryName(entryName) {
  return String(entryName ?? '')
    .trim()
    .replaceAll('\\', '/')
    .replace(/^\/+/u, '')
    .toLowerCase();
}

function buildNifEntryEvidenceLookup() {
  const lookup = new Map();
  let assets = [];
  try {
    const archive = getEnvironmentAssetArchive();
    assets = Array.isArray(archive?.assets) ? archive.assets : [];
  } catch {
    return lookup;
  }
  const sortedAssets = [...assets].sort((left, right) => (
    compareText(left?.id, right?.id)
  ));
  for (const asset of sortedAssets) {
    const source = asset?.source ?? {};
    const entryName = source.entryName;
    if (typeof entryName !== 'string' || !entryName) continue;
    const packageKey = String(
      source.packageKey ?? source.sourcePackage ?? '',
    ).toLowerCase();
    const key = `${packageKey}|${normalizedNifEntryName(entryName)}`;
    if (!lookup.has(key)) lookup.set(key, []);
    lookup.get(key).push({
      assetId: asset.id ?? null,
      entryName: entryName.startsWith('/') ? entryName : `/${entryName}`,
      packageKey: source.packageKey ?? null,
      packagePath: source.packagePath ?? null,
      packageBytes: roundNullable(source.packageBytes),
      packageSha256: source.packageSha256 ?? null,
      entryBytes: roundNullable(source.entryBytes),
      entrySha256: source.entrySha256 ?? null,
      modelType: roundNullable(source.modelType),
      tableKey: source.tableKey ?? null,
    });
  }
  return lookup;
}

function decodeAssetGeometry(assetId, meshLoader = getEnvironmentMeshPackage) {
  let mesh;
  try {
    mesh = meshLoader(assetId);
  } catch {
    return {
      assetId,
      status: 'unavailable',
      failureCodes: ['mesh-package-unavailable'],
      sourceEvidence: null,
      meshBounds: null,
      recommendedScale: null,
      primitives: [],
    };
  }
  if (!mesh) {
    return {
      assetId,
      status: 'unavailable',
      failureCodes: ['mesh-package-unavailable'],
      sourceEvidence: null,
      meshBounds: null,
      recommendedScale: null,
      primitives: [],
    };
  }
  const lod = mesh?.lods?.[0];
  const sourcePrimitives = Array.isArray(lod?.primitives)
    ? lod.primitives
    : [];
  const primitives = [];
  const failureCodes = [];
  for (let index = 0; index < sourcePrimitives.length; index += 1) {
    const primitive = sourcePrimitives[index];
    try {
      const geometry = decodePrimitiveGeometry(primitive);
      const positions = geometry?.positions;
      if (!positions?.length) {
        if (primitive?.materialOnly === true) continue;
        failureCodes.push(`primitive-decode-empty:${index}`);
        continue;
      }
      if (positions.length % 3 !== 0) {
        failureCodes.push(`primitive-position-length-invalid:${index}`);
        continue;
      }
      primitives.push({
        index,
        componentIndex: String(primitive?.componentIndex ?? 0),
        positions,
      });
    } catch {
      failureCodes.push(`primitive-decode-failed:${index}`);
    }
  }
  const normalizedMeshBounds = normalizedBounds(mesh?.bounds);
  const fallbackBounds = normalizedMeshBounds
    ? null
    : (() => {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const primitive of primitives) {
        const positions = primitive.positions;
        for (let offset = 0; offset + 2 < positions.length; offset += 3) {
          for (let axis = 0; axis < 3; axis += 1) {
            const value = finiteNumber(positions[offset + axis]);
            if (value === null) continue;
            min[axis] = Math.min(min[axis], value);
            max[axis] = Math.max(max[axis], value);
          }
        }
      }
      if (min.some((value) => !Number.isFinite(value))) return null;
      return {
        min,
        max,
        size: max.map((value, axis) => value - min[axis]),
      };
    })();
  const meshBounds = normalizedMeshBounds ?? fallbackBounds;
  if (!meshBounds) {
    failureCodes.push('mesh-bounds-unavailable');
  }
  if (primitives.length === 0) {
    failureCodes.push('mesh-primitives-unavailable');
  }
  const recommendedScale = finiteNumber(
    mesh?.recommendedScale
      ?? mesh?.scale
      ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
  ) ?? ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE;
  return {
    assetId,
    status: failureCodes.length === 0
      ? 'complete'
      : primitives.length > 0 && meshBounds
        ? 'partial'
        : 'unavailable',
    failureCodes,
    sourceEvidence: normalizedSourceEvidence(mesh),
    meshBounds,
    recommendedScale,
    primitives,
  };
}

function buildInstanceGeometry(
  record,
  assetGeometry,
  { assetClass, terrainSampler = null },
) {
  if (!record || assetGeometry?.status === 'unavailable') {
    return {
      status: 'unavailable',
      failureCodes: [
        ...(assetGeometry?.failureCodes ?? []),
        ...(!record ? ['layout-record-unavailable'] : []),
      ],
      primitives: [],
      components: [],
      detailUnits: [],
    };
  }
  const x = finiteNumber(record.x);
  const y = finiteNumber(record.y);
  let elevation = finiteNumber(record.elevationWorld);
  if (elevation === null && terrainSampler && x !== null && y !== null) {
    const sample = terrainSampler.sample(x, y);
    elevation = finiteNumber(sample?.z);
  }
  if (x === null || y === null || elevation === null) {
    return {
      status: 'unavailable',
      failureCodes: ['instance-transform-input-unavailable'],
      primitives: [],
      components: [],
      detailUnits: [],
    };
  }
  let matrix;
  try {
    matrix = buildEnvironmentModelMatrix(record, {
      elevation,
      bounds: assetGeometry.meshBounds,
      recommendedScale: assetGeometry.recommendedScale,
      anchorToTerrain: false,
    }).matrix;
  } catch {
    return {
      status: 'unavailable',
      failureCodes: ['model-matrix-failed'],
      primitives: [],
      components: [],
      detailUnits: [],
    };
  }
  const primitiveRows = [];
  const componentMap = new Map();
  let transformedVertexCount = 0;
  let transformFailureCount = 0;
  for (const primitive of assetGeometry.primitives) {
    const componentIndex = String(primitive.componentIndex ?? 0);
    if (!componentMap.has(componentIndex)) {
      componentMap.set(componentIndex, {
        componentIndex,
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
        pointValues: assetClass === 'environment-group' ? [] : null,
        primitiveCount: 0,
        vertexCount: 0,
      });
    }
    const component = componentMap.get(componentIndex);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    let primitiveVertexCount = 0;
    const positions = primitive.positions;
    for (let offset = 0; offset + 2 < positions.length; offset += 3) {
      const point = transformModelPointToWorld(matrix, [
        positions[offset],
        positions[offset + 1],
        positions[offset + 2],
      ]);
      if (!point) {
        transformFailureCount += 1;
        continue;
      }
      primitiveVertexCount += 1;
      transformedVertexCount += 1;
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis], point[axis]);
        max[axis] = Math.max(max[axis], point[axis]);
        component.min[axis] = Math.min(component.min[axis], point[axis]);
        component.max[axis] = Math.max(component.max[axis], point[axis]);
      }
      if (component.pointValues) {
        component.pointValues.push(point[0], point[1], point[2]);
      }
    }
    if (primitiveVertexCount === 0) {
      transformFailureCount += 1;
      continue;
    }
    component.primitiveCount += 1;
    component.vertexCount += primitiveVertexCount;
    primitiveRows.push({
      unitId: `primitive:${primitive.index}`,
      unitKind: 'primitive',
      componentIndex,
      primitiveIndex: primitive.index,
      bounds: {
        min,
        max,
        size: max.map((value, axis) => value - min[axis]),
      },
    });
  }
  const components = [...componentMap.values()]
    .filter((component) => component.vertexCount > 0)
    .sort((left, right) => (
      compareComponentIndexes(left.componentIndex, right.componentIndex)
    ))
    .map((component) => ({
      unitId: `component:${component.componentIndex}`,
      unitKind: 'gob-component',
      componentIndex: component.componentIndex,
      bounds: {
        min: component.min,
        max: component.max,
        size: component.max.map(
          (value, axis) => value - component.min[axis],
        ),
      },
      positions: component.pointValues
        ? Float64Array.from(component.pointValues)
        : null,
      primitiveCount: component.primitiveCount,
      vertexCount: component.vertexCount,
    }));
  const failureCodes = [
    ...assetGeometry.failureCodes,
    ...(transformFailureCount > 0
      ? [`vertex-transform-failed:${transformFailureCount}`]
      : []),
    ...(transformedVertexCount === 0
      ? ['world-geometry-empty']
      : []),
  ];
  const detailUnits = assetClass === 'environment-group'
    ? components
    : primitiveRows;
  const status = failureCodes.length === 0 && detailUnits.length > 0
    ? 'complete'
    : detailUnits.length > 0
      ? 'partial'
      : 'unavailable';
  return {
    status,
    failureCodes,
    primitives: primitiveRows,
    components,
    detailUnits,
  };
}

export function evaluateComponentGrounding({
  components,
  sampler,
  gapThresholdMeters = 3,
  supportBandFraction = 0.05,
}) {
  const rows = Array.isArray(components) ? components : [];
  if (rows.length === 0) {
    return {
      status: 'unavailable',
      reasonCodes: ['component-geometry-unavailable'],
      componentCount: 0,
      assessedComponentCount: 0,
      unavailableComponentCount: 0,
      triggeredComponentCount: 0,
      triggeredComponentRatio: null,
      assessedTriggeredComponentRatio: null,
      maxComponentGapMagnitudeMeters: null,
      maxTriggeredComponentGapMagnitudeMeters: null,
      topTriggeredComponents: [],
    };
  }
  const componentResults = [];
  let unavailableComponentCount = 0;
  for (const component of rows) {
    const positions = component?.positions;
    if (!positions?.length || positions.length % 3 !== 0) {
      unavailableComponentCount += 1;
      continue;
    }
    let minY = Infinity;
    let maxY = -Infinity;
    let finiteCount = 0;
    for (let offset = 0; offset + 2 < positions.length; offset += 3) {
      const worldY = finiteNumber(positions[offset + 1]);
      if (worldY === null) continue;
      finiteCount += 1;
      minY = Math.min(minY, worldY);
      maxY = Math.max(maxY, worldY);
    }
    if (finiteCount === 0) {
      unavailableComponentCount += 1;
      continue;
    }
    const bandMaxY =
      minY + (maxY - minY) * supportBandFraction;
    const supportGaps = [];
    if (typeof sampler?.sample === 'function') {
      for (let offset = 0; offset + 2 < positions.length; offset += 3) {
        const worldX = finiteNumber(positions[offset]);
        const worldY = finiteNumber(positions[offset + 1]);
        const worldZ = finiteNumber(positions[offset + 2]);
        if (
          worldX === null
          || worldY === null
          || worldZ === null
          || worldY > bandMaxY + 1e-6
        ) {
          continue;
        }
        const sample = sampler.sample(worldX, worldZ);
        const terrainZ = finiteNumber(sample?.z);
        if (terrainZ === null) continue;
        supportGaps.push(worldY - terrainZ);
      }
    }
    if (supportGaps.length === 0) {
      unavailableComponentCount += 1;
      continue;
    }
    let gapMin = Infinity;
    let gapMax = -Infinity;
    for (const gap of supportGaps) {
      gapMin = Math.min(gapMin, gap);
      gapMax = Math.max(gapMax, gap);
    }
    const triggerCodes = triggerCodesForGaps(
      gapMin,
      gapMax,
      gapThresholdMeters,
    );
    const magnitude = Math.max(Math.abs(gapMin), Math.abs(gapMax));
    componentResults.push({
      componentIndex: String(component?.componentIndex ?? 'unknown'),
      supportVertexCount: supportGaps.length,
      supportGapMin: gapMin,
      supportGapMax: gapMax,
      triggerCodes,
      magnitude,
    });
  }
  const assessedComponentCount = componentResults.length;
  const status = unavailableComponentCount === 0
    ? 'complete'
    : assessedComponentCount > 0
      ? 'partial'
      : 'unavailable';
  const triggeredComponents = componentResults.filter(
    (component) => component.triggerCodes.length > 0,
  );
  const maxComponentGapMagnitudeMeters = assessedComponentCount > 0
    ? Math.max(...componentResults.map((component) => component.magnitude))
    : null;
  const maxTriggeredComponentGapMagnitudeMeters =
    triggeredComponents.length > 0
      ? Math.max(
        ...triggeredComponents.map((component) => component.magnitude),
      )
      : 0;
  const topTriggeredComponents = [...triggeredComponents]
    .sort((left, right) => (
      right.magnitude - left.magnitude
      || compareComponentIndexes(
        left.componentIndex,
        right.componentIndex,
      )
    ))
    .slice(0, 8)
    .map((component) => ({
      componentIndex: component.componentIndex,
      supportVertexCount: component.supportVertexCount,
      supportGapMin: round(component.supportGapMin),
      supportGapMax: round(component.supportGapMax),
      triggerCodes: component.triggerCodes,
    }));
  return {
    status,
    reasonCodes: unavailableComponentCount > 0
      ? ['component-support-analysis-incomplete']
      : [],
    componentCount: rows.length,
    assessedComponentCount,
    unavailableComponentCount,
    triggeredComponentCount: triggeredComponents.length,
    triggeredComponentRatio: rows.length > 0
      ? round(triggeredComponents.length / rows.length)
      : null,
    assessedTriggeredComponentRatio: assessedComponentCount > 0
      ? round(triggeredComponents.length / assessedComponentCount)
      : null,
    maxComponentGapMagnitudeMeters:
      roundNullable(maxComponentGapMagnitudeMeters),
    maxTriggeredComponentGapMagnitudeMeters: roundNullable(
      maxTriggeredComponentGapMagnitudeMeters,
    ),
    topTriggeredComponents,
  };
}

export function evaluateDetailOverlap({
  leftUnits,
  rightUnits,
  toleranceMeters = 0.5,
  leftWorldBounds = null,
  rightWorldBounds = null,
}) {
  const left = Array.isArray(leftUnits) ? leftUnits : [];
  const right = Array.isArray(rightUnits) ? rightUnits : [];
  if (left.length === 0 || right.length === 0) {
    return {
      status: 'unavailable',
      reasonCodes: ['detail-units-unavailable'],
      pairCount: 0,
      hitCount: 0,
      maxMinAxisOverlapMeters: null,
      maxAxisOverlapMeters: null,
      maxHitExtentMeters: null,
      maxHitVolumeM3: null,
      relativeOverlap: null,
      topHitPairs: [],
    };
  }
  let pairCount = 0;
  let hitCount = 0;
  let maxMinAxisOverlap = -Infinity;
  let maxAxisOverlap = 0;
  let maxHitExtent = 0;
  let maxHitVolume = 0;
  let analysisFailureCount = 0;
  const hitPairs = [];
  for (const leftUnit of left) {
    const leftBounds = normalizedBounds(leftUnit?.bounds);
    if (!leftBounds) {
      analysisFailureCount += 1;
      continue;
    }
    for (const rightUnit of right) {
      const rightBounds = normalizedBounds(rightUnit?.bounds);
      if (!rightBounds) {
        analysisFailureCount += 1;
        continue;
      }
      pairCount += 1;
      const overlap = [0, 1, 2].map((axis) => (
        Math.min(leftBounds.max[axis], rightBounds.max[axis])
        - Math.max(leftBounds.min[axis], rightBounds.min[axis])
      ));
      const minAxis = Math.min(...overlap);
      const maxAxis = Math.max(...overlap);
      maxMinAxisOverlap = Math.max(maxMinAxisOverlap, minAxis);
      maxAxisOverlap = Math.max(maxAxisOverlap, maxAxis);
      if (minAxis > toleranceMeters) {
        const positive = overlap.map((value) => Math.max(0, value));
        const volume = positive[0] * positive[1] * positive[2];
        hitCount += 1;
        maxHitExtent = Math.max(maxHitExtent, maxAxis);
        maxHitVolume = Math.max(maxHitVolume, volume);
        hitPairs.push({
          leftUnitId: leftUnit.unitId ?? null,
          rightUnitId: rightUnit.unitId ?? null,
          minAxisOverlap: minAxis,
          maxAxisOverlap: maxAxis,
          volume,
        });
      }
    }
  }
  if (pairCount === 0 || analysisFailureCount > 0) {
    return {
      status: 'partial',
      reasonCodes: ['detail-unit-bounds-invalid'],
      pairCount,
      hitCount,
      maxMinAxisOverlapMeters: Number.isFinite(maxMinAxisOverlap)
        ? round(maxMinAxisOverlap)
        : null,
      maxAxisOverlapMeters: round(maxAxisOverlap),
      maxHitExtentMeters: round(hitCount > 0 ? maxHitExtent : 0),
      maxHitVolumeM3: round(hitCount > 0 ? maxHitVolume : 0),
      relativeOverlap: null,
      topHitPairs: [],
    };
  }
  const leftSpan = boundsMaxSpan(leftWorldBounds);
  const rightSpan = boundsMaxSpan(rightWorldBounds);
  const minSideMaxSpan = leftSpan !== null && rightSpan !== null
    ? Math.min(leftSpan, rightSpan)
    : null;
  const relativeOverlap = hitCount > 0
    && minSideMaxSpan !== null
    && minSideMaxSpan > 0
    ? round(maxHitExtent / minSideMaxSpan)
    : 0;
  return {
    status: 'complete',
    reasonCodes: [],
    pairCount,
    hitCount,
    maxMinAxisOverlapMeters: round(maxMinAxisOverlap),
    maxAxisOverlapMeters: round(maxAxisOverlap),
    maxHitExtentMeters: round(maxHitExtent),
    maxHitVolumeM3: round(maxHitVolume),
    relativeOverlap,
    topHitPairs: hitPairs
      .sort((leftHit, rightHit) => (
        rightHit.volume - leftHit.volume
        || rightHit.maxAxisOverlap - leftHit.maxAxisOverlap
        || compareText(leftHit.leftUnitId, rightHit.leftUnitId)
        || compareText(rightHit.leftUnitId, rightHit.rightUnitId)
      ))
      .slice(0, 5)
      .map((pair) => ({
        leftUnitId: pair.leftUnitId,
        rightUnitId: pair.rightUnitId,
        minAxisOverlapMeters: round(pair.minAxisOverlap),
        maxAxisOverlapMeters: round(pair.maxAxisOverlap),
        volumeM3: round(pair.volume),
      })),
  };
}

function compactComponentAnalysis(analysis) {
  if (!analysis) return null;
  return {
    status: analysis.status,
    reasonCodes: Array.isArray(analysis.reasonCodes)
      ? [...analysis.reasonCodes]
      : [],
    componentCount: analysis.componentCount,
    assessedComponentCount: analysis.assessedComponentCount,
    unavailableComponentCount: analysis.unavailableComponentCount,
    triggeredComponentCount: analysis.triggeredComponentCount,
    triggeredComponentRatio: analysis.triggeredComponentRatio,
    assessedTriggeredComponentRatio:
      analysis.assessedTriggeredComponentRatio,
    maxComponentGapMagnitudeMeters:
      analysis.maxComponentGapMagnitudeMeters,
    maxTriggeredComponentGapMagnitudeMeters:
      analysis.maxTriggeredComponentGapMagnitudeMeters,
    topTriggeredComponents: Array.isArray(analysis.topTriggeredComponents)
      ? analysis.topTriggeredComponents
      : [],
  };
}

function compactDetailAnalysis(analysis) {
  if (!analysis) return null;
  return {
    status: analysis.status,
    reasonCodes: Array.isArray(analysis.reasonCodes)
      ? [...analysis.reasonCodes]
      : [],
    pairCount: analysis.pairCount,
    hitCount: analysis.hitCount,
    maxMinAxisOverlapMeters: analysis.maxMinAxisOverlapMeters,
    maxAxisOverlapMeters: analysis.maxAxisOverlapMeters,
    maxHitExtentMeters: analysis.maxHitExtentMeters,
    maxHitVolumeM3: analysis.maxHitVolumeM3,
    relativeOverlap: analysis.relativeOverlap,
    topHitPairs: Array.isArray(analysis.topHitPairs)
      ? analysis.topHitPairs
      : [],
  };
}

function originalEvidenceFor(record, sourceEvidence, assetClass) {
  const evidenceRefs = [
    `TOB:${record?.sourceFile ?? 'unavailable'}@`
      + `${record?.recordIndex ?? 'unknown'}`,
  ];
  if (sourceEvidence?.containerKind === 'gob-container') {
    evidenceRefs.push(
      `GOB:${sourceEvidence.gobPath ?? sourceEvidence.entryName ?? 'unknown'}:`
      + `sha256:${sourceEvidence.gobSha256 ?? 'unavailable'}`,
    );
    if (sourceEvidence.componentNifEntryCount > 0) {
      evidenceRefs.push(
        `NIF-COMPONENTS:${sourceEvidence.componentNifEntryCount}`,
      );
    }
  } else if (sourceEvidence?.entrySha256) {
    evidenceRefs.push(
      `NIF:${sourceEvidence.packagePath ?? 'unknown'}:`
      + `${sourceEvidence.entryName ?? 'unknown'}:`
      + `sha256:${sourceEvidence.entrySha256}`,
    );
  } else {
    evidenceRefs.push('NIF:unavailable');
  }
  evidenceRefs.push('E162:source-elevation-authoritative');
  if (assetClass === 'bridge') {
    evidenceRefs.push('E148:bridge-structural-semantics-open');
  }
  return {
    placementPolicy: 'source-elevation-authoritative',
    sourceFile: record?.sourceFile ?? null,
    sourceZoneId: finiteNumber(record?.sourceZoneId),
    recordIndex: finiteNumber(record?.recordIndex),
    x: roundNullable(record?.x),
    y: roundNullable(record?.y),
    elevationWorld: roundNullable(record?.elevationWorld),
    sourceContainerKind: sourceEvidence?.containerKind ?? 'unavailable',
    nifPackagePath: sourceEvidence?.packagePath ?? null,
    nifEntryName: sourceEvidence?.entryName ?? null,
    nifEntrySha256: sourceEvidence?.entrySha256 ?? null,
    gobPath: sourceEvidence?.gobPath ?? null,
    gobSha256: sourceEvidence?.gobSha256 ?? null,
    componentNifEntryCount:
      sourceEvidence?.componentNifEntryCount ?? 0,
    evidenceRefs,
  };
}

function nextEvidenceForAssetClass(assetClass) {
  if (assetClass === 'bridge') {
    return [
      'recover original deck/pier/approach slab semantics from NIF and scene collision',
      'verify bridge anchor and collision behavior in original runtime',
    ];
  }
  if (assetClass === 'environment-group') {
    return [
      'verify GOB component transforms, NIF pivots and group anchor semantics',
      'compare candidate components against original rendered geometry or runtime collision',
    ];
  }
  return [
    'verify original TOB placement, GOB creator and NIF pivot chain',
    'compare the candidate against original rendered geometry or runtime collision',
  ];
}

export function classifyGroundingCandidateTriage(
  candidate,
  {
    componentAnalysis = null,
    instanceGeometry = null,
    record = null,
    sourceEvidence = null,
    thresholds = BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  } = {},
) {
  const assetClass = candidate?.assetClass ?? null;
  const severity = finiteNumber(candidate?.severityMeters) ?? 0;
  const candidateTriggers = Array.isArray(candidate?.triggerCodes)
    ? candidate.triggerCodes
    : [];
  const common = {
    evidenceGrade: 'C',
    visiblePenetrationConfirmed: false,
    originalEvidence: originalEvidenceFor(
      record,
      sourceEvidence,
      assetClass,
    ),
  };
  if (assetClass === 'building') {
    const critical = severity >= thresholds.directBuildingCriticalGapMeters;
    const deep = severity >= thresholds.directBuildingDeepGapMeters;
    const reasonCodes = [
      'direct-building-mesh-anomaly',
      ...candidateTriggers,
    ];
    if (critical) reasonCodes.push('critical-grounding-gap');
    else if (deep) reasonCodes.push('deep-grounding-gap');
    return {
      ...common,
      bucket: 'must-review',
      priority: critical ? 'P0' : deep ? 'P1' : 'P2',
      reasonCodes,
      geometryEvidence: {
        decompositionStatus: 'not-required',
        geometryKind: 'direct-building-mesh',
        componentAnalysis: null,
      },
      requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
    };
  }
  if (assetClass === 'bridge') {
    const reasonCodes = [
      'bridge-structural-semantics-open',
      'bridge-support-heuristic-ambiguous',
      'bridge-deck-pier-approach-labels-null',
      ...candidateTriggers,
    ];
    return {
      ...common,
      bucket: 'unresolved',
      priority: severity >= thresholds.directBuildingCriticalGapMeters
        ? 'P1'
        : 'P2',
      reasonCodes,
      geometryEvidence: {
        decompositionStatus: 'open',
        geometryKind: 'bridge-structural-semantics',
        structuralSemanticLabels: {
          deck: null,
          pier: null,
          approachSlab: null,
        },
        componentAnalysis: null,
      },
      requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
    };
  }
  if (assetClass === 'environment-group') {
    const analysis = componentAnalysis;
    const decompositionStatus =
      instanceGeometry?.status === 'complete' && analysis?.status === 'complete'
        ? 'complete'
        : analysis?.status === 'complete' || analysis?.status === 'partial'
          ? 'partial'
          : 'unavailable';
    const triggered = analysis?.triggeredComponentCount ?? 0;
    const ratio = decompositionStatus === 'partial'
      ? analysis?.assessedTriggeredComponentRatio ?? 0
      : analysis?.triggeredComponentRatio ?? 0;
    const maxGap =
      analysis?.maxTriggeredComponentGapMagnitudeMeters ?? 0;
    const major = ratio >= thresholds.groupMajorTriggeredComponentRatio
      || maxGap >= thresholds.groupCriticalComponentGapMeters;
    if (triggered > 0 && (decompositionStatus === 'complete' || major)) {
      const reasonCodes = [
        'gob-component-grounding-anomaly',
        ...candidateTriggers,
      ];
      if (decompositionStatus === 'partial') {
        reasonCodes.push(
          'component-decomposition-partial',
          'partial-component-analysis-major-anomaly',
          'fallback-candidate-preserved',
        );
      }
      if (major) {
        reasonCodes.push('major-gob-component-grounding-anomaly');
        if (
          ratio
          >= thresholds.groupCriticalTriggeredComponentRatio
        ) {
          reasonCodes.push(
            decompositionStatus === 'partial'
              ? 'majority-assessed-gob-components-triggered'
              : 'majority-gob-components-triggered',
          );
        }
        if (maxGap >= thresholds.groupCriticalComponentGapMeters) {
          reasonCodes.push('critical-component-gap');
        }
        const critical =
          maxGap >= thresholds.groupCriticalComponentGapMeters
          || ratio
            >= thresholds.groupCriticalTriggeredComponentRatio;
        return {
          ...common,
          bucket: 'must-review',
          priority: critical ? 'P0' : 'P1',
          reasonCodes,
          geometryEvidence: {
            decompositionStatus,
            geometryKind: 'gob-components',
            componentAnalysis: compactComponentAnalysis(analysis),
          },
          requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
        };
      }
      reasonCodes.push('minority-gob-components-triggered');
      if (maxGap >= thresholds.directBuildingDeepGapMeters) {
        reasonCodes.push('deep-component-gap');
      }
      return {
        ...common,
        bucket: 'unresolved',
        priority: 'P2',
        reasonCodes,
        geometryEvidence: {
          decompositionStatus,
          geometryKind: 'gob-components',
          componentAnalysis: compactComponentAnalysis(analysis),
        },
        requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
      };
    }
    if (decompositionStatus === 'complete') {
      if (triggered === 0) {
        return {
          ...common,
          bucket: 'unresolved',
          priority: 'P2',
          reasonCodes: [
            'gob-component-decomposition-conflict',
            'component-support-does-not-reproduce-whole-mesh-candidate',
            'fallback-candidate-preserved',
            ...candidateTriggers,
          ],
          geometryEvidence: {
            decompositionStatus,
            geometryKind: 'gob-components',
            componentAnalysis: compactComponentAnalysis(analysis),
          },
          requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
        };
      }
    }
    const fallbackCode = decompositionStatus === 'partial'
      ? 'component-decomposition-partial'
      : 'component-decomposition-unavailable';
    return {
      ...common,
      bucket: 'unresolved',
      priority: 'P1',
      reasonCodes: [
        fallbackCode,
        'fallback-candidate-preserved',
        ...candidateTriggers,
      ],
      geometryEvidence: {
        decompositionStatus,
        geometryKind: 'gob-components',
        componentAnalysis: compactComponentAnalysis(analysis),
        failureCodes: [...(instanceGeometry?.failureCodes ?? [])],
      },
      requiredNextEvidence: nextEvidenceForAssetClass(assetClass),
    };
  }
  return {
    ...common,
    bucket: 'unresolved',
    priority: 'P1',
    reasonCodes: [
      'unknown-asset-class',
      'fallback-candidate-preserved',
      ...candidateTriggers,
    ],
    geometryEvidence: {
      decompositionStatus: 'unavailable',
      geometryKind: 'unknown',
      componentAnalysis: compactComponentAnalysis(componentAnalysis),
    },
    requiredNextEvidence: [
      'restore environment asset classification before triage',
    ],
  };
}

export function classifyOverlapCandidateTriage(
  overlap,
  {
    detailAnalysis = null,
    leftGeometry = null,
    rightGeometry = null,
    leftRecord = null,
    rightRecord = null,
    leftSourceEvidence = null,
    rightSourceEvidence = null,
    toleranceMeters = 0.5,
    thresholds = BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  } = {},
) {
  const leftClass = overlap?.left?.assetClass ?? null;
  const rightClass = overlap?.right?.assetClass ?? null;
  const pairType = overlap?.pairType ?? `${leftClass}|${rightClass}`;
  const complete = (
    leftGeometry?.status === 'complete'
    && rightGeometry?.status === 'complete'
    && detailAnalysis?.status === 'complete'
  );
  const partial = (
    detailAnalysis?.status === 'partial'
    || leftGeometry?.status === 'partial'
    || rightGeometry?.status === 'partial'
  );
  const hitCount = detailAnalysis?.hitCount ?? 0;
  const maxHitExtent = detailAnalysis?.maxHitExtentMeters ?? 0;
  const relativeOverlap = detailAnalysis?.relativeOverlap ?? 0;
  const coarseMaxExtent = finiteNumber(overlap?.overlap?.maxExtent) ?? 0;
  const leftUnitKind = leftClass === 'environment-group'
    ? 'gob-component'
    : 'primitive';
  const rightUnitKind = rightClass === 'environment-group'
    ? 'gob-component'
    : 'primitive';
  const geometryEvidence = {
    decompositionStatus: complete
      ? 'complete'
      : partial
        ? 'partial'
        : 'unavailable',
    toleranceMeters,
    leftUnitKind,
    rightUnitKind,
    leftUnitCount: leftGeometry?.detailUnits?.length ?? 0,
    rightUnitCount: rightGeometry?.detailUnits?.length ?? 0,
    leftStatus: leftGeometry?.status ?? 'unavailable',
    rightStatus: rightGeometry?.status ?? 'unavailable',
    failureCodes: [
      ...(leftGeometry?.failureCodes ?? []),
      ...(rightGeometry?.failureCodes ?? []),
    ],
    detailAnalysis: compactDetailAnalysis(detailAnalysis),
    coarseBoundsArtifactLikely: false,
  };
  const originalEvidence = {
    placementPolicy: 'source-elevation-authoritative',
    left: originalEvidenceFor(leftRecord, leftSourceEvidence, leftClass),
    right: originalEvidenceFor(rightRecord, rightSourceEvidence, rightClass),
  };
  const common = {
    evidenceGrade: 'C',
    visiblePenetrationConfirmed: false,
    originalEvidence,
  };
  if (complete && hitCount === 0) {
    geometryEvidence.coarseBoundsArtifactLikely = true;
    return {
      ...common,
      bucket: 'likely-legitimate',
      priority: 'P3',
      reasonCodes: [
        'coarse-instance-aabb-overlap',
        'coarse-only-aabb-overlap',
        'detail-aabb-beyond-tolerance',
      ],
      geometryEvidence,
      requiredNextEvidence: [
        'check original rendered frame or runtime only if a visible overlap is implicated',
      ],
    };
  }
  if (complete) {
    const reasonCodes = [
      'coarse-instance-aabb-overlap',
      'detail-aabb-overlap-retained',
    ];
    if (hitCount >= thresholds.overlapMultiUnitHitCount) {
      reasonCodes.push('multi-unit-detail-overlap');
    }
    if (
      relativeOverlap >= thresholds.overlapHighDetailRelativeFraction
    ) {
      reasonCodes.push('high-relative-detail-overlap');
    }
    if (
      leftClass === 'bridge'
      || rightClass === 'bridge'
    ) {
      reasonCodes.push('bridge-structural-semantics-open');
    }
    const highPriorityBuilding =
      pairType === 'building|building'
      && maxHitExtent >= thresholds.overlapHighDetailMinExtentMeters
      && (
        relativeOverlap >= thresholds.overlapHighDetailRelativeFraction
        || hitCount >= thresholds.overlapMultiUnitHitCount
      );
    if (highPriorityBuilding) {
      reasonCodes.push('high-priority-building-overlap');
    }
    return {
      ...common,
      bucket: 'unresolved',
      priority: highPriorityBuilding ? 'P1' : 'P2',
      reasonCodes,
      geometryEvidence,
      requiredNextEvidence: [
        'triangle-level mesh intersection check',
        'original NIF collision shapes and scene collision semantics',
        'original runtime placement or visibility arbitration',
      ],
    };
  }
  return {
    ...common,
    bucket: 'unresolved',
    priority: 'P1',
    reasonCodes: [
      'coarse-instance-aabb-overlap',
      partial
        ? 'detail-decomposition-partial'
        : 'detail-decomposition-unavailable',
      'fallback-fail-closed-unresolved',
    ],
    geometryEvidence,
    requiredNextEvidence: [
      'restore complete NIF primitive/GOB component decomposition for both instances',
      'then perform triangle-level mesh intersection or original runtime adjudication',
    ],
  };
}

function checklistEvidenceSummary(triage) {
  const geometry = triage?.geometryEvidence ?? {};
  const component = geometry.componentAnalysis;
  const detail = geometry.detailAnalysis;
  return {
    decompositionStatus: geometry.decompositionStatus ?? null,
    componentCount: component?.componentCount ?? null,
    triggeredComponentCount: component?.triggeredComponentCount ?? null,
    triggeredComponentRatio: component?.triggeredComponentRatio ?? null,
    maxTriggeredComponentGapMagnitudeMeters:
      component?.maxTriggeredComponentGapMagnitudeMeters ?? null,
    detailPairCount: detail?.pairCount ?? null,
    detailPairHitCount: detail?.hitCount ?? null,
    detailMaxHitExtentMeters: detail?.maxHitExtentMeters ?? null,
    detailRelativeOverlap: detail?.relativeOverlap ?? null,
  };
}

function checklistItemForCandidate(candidate) {
  const triage = candidate.triage;
  return {
    itemType: 'grounding-candidate',
    bucket: triage.bucket,
    priority: triage.priority,
    zoneId: candidate.zoneId,
    id: candidate.instanceId,
    assetClass: candidate.assetClass,
    assetIds: candidate.assetId ? [candidate.assetId] : [],
    triggerCodes: [...candidate.triggerCodes],
    coordinates: {
      x: candidate.x,
      y: candidate.y,
    },
    metricMeters: candidate.severityMeters,
    reasonCodes: [...triage.reasonCodes],
    evidenceSummary: checklistEvidenceSummary(triage),
    requiredNextEvidence: [...triage.requiredNextEvidence],
    sourceRefs: [...(triage.originalEvidence?.evidenceRefs ?? [])],
    evidenceGrade: triage.evidenceGrade,
    visiblePenetrationConfirmed: false,
  };
}

function checklistItemForOverlap(overlap) {
  const triage = overlap.triage;
  const detail = triage.geometryEvidence.detailAnalysis;
  return {
    itemType: 'overlap-candidate',
    bucket: triage.bucket,
    priority: triage.priority,
    zoneId: overlap.zoneId,
    id: overlap.pairId,
    pairType: overlap.pairType,
    assetIds: [
      overlap.left.assetId,
      overlap.right.assetId,
    ].filter(Boolean),
    overlap: overlap.overlap,
    coordinates: {
      left: { x: overlap.left.x, y: overlap.left.y },
      right: { x: overlap.right.x, y: overlap.right.y },
    },
    metricMeters: detail?.hitCount > 0
      ? detail.maxHitExtentMeters
      : overlap.overlap.maxExtent,
    reasonCodes: [...triage.reasonCodes],
    evidenceSummary: checklistEvidenceSummary(triage),
    requiredNextEvidence: [...triage.requiredNextEvidence],
    sourceRefs: [
      ...(triage.originalEvidence?.left?.evidenceRefs ?? []),
      ...(triage.originalEvidence?.right?.evidenceRefs ?? []),
    ],
    evidenceGrade: triage.evidenceGrade,
    visiblePenetrationConfirmed: false,
  };
}

function comparePriorityChecklistItems(left, right) {
  return (
    (BUCKET_ORDER.get(left.bucket) ?? 99)
      - (BUCKET_ORDER.get(right.bucket) ?? 99)
    || (PRIORITY_ORDER.get(left.priority) ?? 99)
      - (PRIORITY_ORDER.get(right.priority) ?? 99)
    || (finiteNumber(right.metricMeters) ?? 0)
      - (finiteNumber(left.metricMeters) ?? 0)
    || compareZoneIds(left.zoneId, right.zoneId)
    || compareText(left.itemType, right.itemType)
    || compareText(left.id, right.id)
  );
}

export function buildBuildingGroundingPriorityChecklist({
  candidates,
  overlaps,
}) {
  const items = [
    ...candidates.map(checklistItemForCandidate),
    ...overlaps.map(checklistItemForOverlap),
  ].sort(comparePriorityChecklistItems);
  const orderedItems = items.map((item, index) => ({
    order: index + 1,
    ...item,
  }));
  const buckets = Object.fromEntries(
    BUILDING_GROUNDING_TRIAGE_BUCKETS.map((bucket) => {
      const bucketItems = orderedItems.filter(
        (item) => item.bucket === bucket,
      );
      const priorityCounts = Object.fromEntries(
        BUILDING_GROUNDING_TRIAGE_PRIORITIES.map((priority) => [
          priority,
          bucketItems.filter((item) => item.priority === priority).length,
        ]),
      );
      return [
        bucket,
        {
          count: bucketItems.length,
          priorityCounts,
        },
      ];
    }),
  );
  return {
    schema: BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
    totalItems: orderedItems.length,
    buckets,
    items: orderedItems,
  };
}

function countTriages(items) {
  return Object.fromEntries(
    BUILDING_GROUNDING_TRIAGE_BUCKETS.map((bucket) => [
      bucket,
      items.filter((item) => item.triage?.bucket === bucket).length,
    ]),
  );
}

function countPriorities(items) {
  return Object.fromEntries(
    BUILDING_GROUNDING_TRIAGE_PRIORITIES.map((priority) => [
      priority,
      items.filter((item) => item.triage?.priority === priority).length,
    ]),
  );
}

function buildEvidenceLedger({
  candidates,
  overlaps,
  assetCache,
}) {
  const nifEntryEvidenceLookup = buildNifEntryEvidenceLookup();
  const classByAsset = new Map();
  const collect = (assetId, assetClass) => {
    if (!assetId || !assetClass) return;
    if (!classByAsset.has(assetId)) classByAsset.set(assetId, new Set());
    classByAsset.get(assetId).add(assetClass);
  };
  for (const candidate of candidates) {
    collect(candidate.assetId, candidate.assetClass);
  }
  for (const overlap of overlaps) {
    collect(overlap.left.assetId, overlap.left.assetClass);
    collect(overlap.right.assetId, overlap.right.assetClass);
  }
  const assets = [...classByAsset.entries()]
    .sort(([left], [right]) => compareText(left, right))
    .map(([assetId, classes]) => {
      const asset = assetCache.get(assetId);
      const assetClasses = [...classes].sort(compareText);
      const sourceArchive = asset?.sourceEvidence ?? null;
      const {
        componentNifReferences = [],
        ...publicSourceArchive
      } = sourceArchive ?? {};
      const componentNifEvidence = sourceArchive?.containerKind
        === 'gob-container'
        ? componentNifReferences.flatMap((reference) => {
          const packageKey = String(
            reference.sourcePackage ?? '',
          ).toLowerCase();
          const key = `${packageKey}|`
            + normalizedNifEntryName(reference.componentEntryName);
          const matches = nifEntryEvidenceLookup.get(key) ?? [];
          if (matches.length === 0) {
            return [{
              ...reference,
              matchStatus: 'unavailable',
              packagePath: null,
              packageSha256: null,
              entryBytes: null,
              entrySha256: null,
            }];
          }
          return matches.map((entry) => ({
            ...reference,
            ...entry,
            matchStatus: 'matched',
          }));
        })
        : [];
      return {
        assetId,
        assetClasses,
        loadStatus: asset?.status ?? 'unavailable',
        failureCodes: [...(asset?.failureCodes ?? [])],
        sourceArchive: sourceArchive
          ? {
            ...publicSourceArchive,
            ...(sourceArchive.containerKind === 'gob-container'
              ? {
                componentNifHashMatchedCount: componentNifEvidence.filter(
                  (entry) => entry.entrySha256 !== null,
                ).length,
                componentNifEvidence,
              }
              : {}),
          }
          : null,
        bridgeStructuralSemantics: assetClasses.includes('bridge')
          ? {
            status: 'open',
            deck: null,
            pier: null,
            approachSlab: null,
            evidenceRef: 'E148:bridge-semantics-matrix',
          }
          : null,
      };
    });
  return {
    placementPolicy: 'source-elevation-authoritative',
    artifacts: BUILDING_GROUNDING_ORIGINAL_EVIDENCE_ARTIFACTS,
    assets,
  };
}

export function triageBuildingGroundingEvidence({
  candidates,
  overlaps,
  zoneAuditsByZone,
  gapThresholdMeters = 3,
  supportBandFraction = 0.05,
  overlapToleranceMeters = 0.5,
  meshLoader = getEnvironmentMeshPackage,
  terrainSamplerResolver = (zoneId) => (
    getTerrainHeightSampler(getTerrain(zoneId))
  ),
}) {
  const recordsByZone = new Map();
  for (const [zoneId, source] of Object.entries(zoneAuditsByZone ?? {})) {
    const records = Array.isArray(source?.layout?.records)
      ? source.layout.records
      : [];
    recordsByZone.set(
      String(zoneId),
      new Map(
        records.map((record) => [String(record.instanceId), record]),
      ),
    );
  }
  const assetCache = new Map();
  const instanceCache = new Map();
  const samplerCache = new Map();
  const componentAnalysisCache = new Map();

  const recordFor = (zoneId, instanceId) => (
    recordsByZone.get(String(zoneId))?.get(String(instanceId)) ?? null
  );
  const assetFor = (assetId) => {
    if (!assetId) return null;
    if (!assetCache.has(assetId)) {
      assetCache.set(assetId, decodeAssetGeometry(assetId, meshLoader));
    }
    return assetCache.get(assetId);
  };
  const samplerFor = (zoneId) => {
    if (!samplerCache.has(zoneId)) {
      let sampler = null;
      try {
        sampler = terrainSamplerResolver(zoneId);
      } catch {
        sampler = null;
      }
      samplerCache.set(zoneId, sampler);
    }
    return samplerCache.get(zoneId);
  };
  const instanceGeometryFor = (zoneId, instanceId, assetClass) => {
    const key = `${zoneId}|${instanceId}`;
    if (instanceCache.has(key)) return instanceCache.get(key);
    const record = recordFor(zoneId, instanceId);
    const asset = record ? assetFor(record.assetId) : null;
    const geometry = buildInstanceGeometry(record, asset, {
      assetClass,
      terrainSampler: samplerFor(zoneId),
    });
    const result = {
      record,
      asset,
      geometry,
    };
    instanceCache.set(key, result);
    return result;
  };

  const triagedCandidates = candidates.map((candidate) => {
    const instance = instanceGeometryFor(
      candidate.zoneId,
      candidate.instanceId,
      candidate.assetClass,
    );
    let componentAnalysis = null;
    if (candidate.assetClass === 'environment-group') {
      const key = `${candidate.zoneId}|${candidate.instanceId}`;
      componentAnalysis = evaluateComponentGrounding({
        components: instance.geometry.components,
        sampler: samplerFor(candidate.zoneId),
        gapThresholdMeters,
        supportBandFraction,
      });
      componentAnalysisCache.set(key, componentAnalysis);
    }
    const triage = classifyGroundingCandidateTriage(candidate, {
      componentAnalysis,
      instanceGeometry: instance.geometry,
      record: instance.record,
      sourceEvidence: instance.asset?.sourceEvidence ?? null,
    });
    return {
      ...candidate,
      triage,
    };
  });

  const triagedOverlaps = overlaps.map((overlap) => {
    const left = instanceGeometryFor(
      overlap.zoneId,
      overlap.left.instanceId,
      overlap.left.assetClass,
    );
    const right = instanceGeometryFor(
      overlap.zoneId,
      overlap.right.instanceId,
      overlap.right.assetClass,
    );
    const detailAnalysis = evaluateDetailOverlap({
      leftUnits: left.geometry.detailUnits,
      rightUnits: right.geometry.detailUnits,
      toleranceMeters: overlapToleranceMeters,
      leftWorldBounds: overlap.left.worldBounds,
      rightWorldBounds: overlap.right.worldBounds,
    });
    const triage = classifyOverlapCandidateTriage(overlap, {
      detailAnalysis,
      leftGeometry: left.geometry,
      rightGeometry: right.geometry,
      leftRecord: left.record,
      rightRecord: right.record,
      leftSourceEvidence: left.asset?.sourceEvidence ?? null,
      rightSourceEvidence: right.asset?.sourceEvidence ?? null,
      toleranceMeters: overlapToleranceMeters,
    });
    return {
      ...overlap,
      triage,
    };
  });

  const checklist = buildBuildingGroundingPriorityChecklist({
    candidates: triagedCandidates,
    overlaps: triagedOverlaps,
  });
  const evidenceLedger = buildEvidenceLedger({
    candidates: triagedCandidates,
    overlaps: triagedOverlaps,
    assetCache,
  });
  const groundingCounts = countTriages(triagedCandidates);
  const overlapCounts = countTriages(triagedOverlaps);
  const combinedCounts = countTriages([
    ...triagedCandidates,
    ...triagedOverlaps,
  ]);
  const priorityCounts = countPriorities([
    ...triagedCandidates,
    ...triagedOverlaps,
  ]);
  const overlapFallbackCount = triagedOverlaps.filter(
    (overlap) => (
      overlap.triage.geometryEvidence.decompositionStatus !== 'complete'
    ),
  ).length;
  const groundingFallbackCount = triagedCandidates.filter(
    (candidate) => (
      candidate.triage.geometryEvidence.decompositionStatus === 'partial'
      || candidate.triage.geometryEvidence.decompositionStatus === 'unavailable'
    ),
  ).length;
  return {
    candidates: triagedCandidates,
    overlaps: triagedOverlaps,
    triage: {
      schema: BUILDING_GROUNDING_TRIAGE_SCHEMA,
      thresholds: BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
      rules: BUILDING_GROUNDING_TRIAGE_RULES,
      boundary: BUILDING_GROUNDING_TRIAGE_BOUNDARY,
      fallback: BUILDING_GROUNDING_TRIAGE_FALLBACK,
    },
    checklist,
    evidenceLedger,
    summary: {
      groundingCandidateCounts: groundingCounts,
      overlapCandidateCounts: overlapCounts,
      combinedCandidateCounts: combinedCounts,
      priorityCounts,
      coarseCompositeAabbArtifactCount:
        overlapCounts['likely-legitimate'],
      groundingDecompositionFallbackCount: groundingFallbackCount,
      overlapDecompositionFallbackCount: overlapFallbackCount,
      priorityChecklistItemCount: checklist.totalItems,
    },
  };
}

export default {
  BUILDING_GROUNDING_TRIAGE_SCHEMA,
  BUILDING_GROUNDING_PRIORITY_CHECKLIST_SCHEMA,
  BUILDING_GROUNDING_TRIAGE_BUCKETS,
  BUILDING_GROUNDING_TRIAGE_PRIORITIES,
  BUILDING_GROUNDING_TRIAGE_DEFAULT_THRESHOLDS,
  BUILDING_GROUNDING_ORIGINAL_EVIDENCE_ARTIFACTS,
  BUILDING_GROUNDING_TRIAGE_RULES,
  BUILDING_GROUNDING_TRIAGE_BOUNDARY,
  BUILDING_GROUNDING_TRIAGE_FALLBACK,
  evaluateComponentGrounding,
  evaluateDetailOverlap,
  classifyGroundingCandidateTriage,
  classifyOverlapCandidateTriage,
  buildBuildingGroundingPriorityChecklist,
  triageBuildingGroundingEvidence,
};
