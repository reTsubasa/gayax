import {
  composeMatrix4,
  collectSceneLods,
  identityMatrix4,
  parseNif,
  transformPoint,
} from './nif-format.js';
import { createClientTransformMatrix } from './environment-layout.js';
import {
  ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  describeEnvironmentShapeCollision,
} from './environment-mesh.js';

export const SCENE_COLLISION_SCHEMA = 1;
export const SCENE_COLLISION_SOURCE =
  'client-nif-propagate-candidates-plus-tob-gob-vegetation-layout';
export const SCENE_COLLISION_CANDIDATE_STATUS =
  'candidate-diagnostic-index-applied';
export const SCENE_COLLISION_AUTHORITY = 'candidate-diagnostic-only';
export const SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS = 500;
export const SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS =
  SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS
  / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
export const SCENE_COLLISION_CANDIDATE_INDEX_POLICY = Object.freeze({
  status: SCENE_COLLISION_CANDIDATE_STATUS,
  authority: SCENE_COLLISION_AUTHORITY,
  candidateIndexApplied: true,
  authoritativeBlockingApplied: false,
  spatialQueryHalfExtentClientUnits:
    SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS,
  spatialQueryHalfExtentWorldUnits:
    SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
});
export const SCENE_COLLISION_EVIDENCE = Object.freeze({
  geometry:
    'A: NiTriBasedGeom descendants unless effective m_ePropagate=4; NiStringExtraData containing nocollision maps to propagate=4; bit0 m_bAppCulled is not a collision gate',
  layout:
    'A/B: client TOB/GOB/vegetation records with decoded placement transforms and E77 spatial-tree insertion/query contract',
  candidateIndex:
    'A-pointer-contract: coarse spatial candidates are queried with the original +/-500 client-unit window before diagnostic hull tests',
  projection:
    'C: XZ convex hull is a Web diagnostic projection; original triangle sweep, three-probe sweep and stop margin are not applied',
  elevation:
    'B: template vertices use each asset mesh normalization translation; XZ diagnostics do not consume vertical position or assert terrain/platform authority',
  authority:
    'candidate-diagnostic-only: never passed to authoritative canOccupy/moveWithCollision',
});
export const SCENE_COLLISION_BOUNDARIES = Object.freeze([
  '未接入权威移动阻挡；本模块只输出空间候选过滤后的诊断命中，明确不参与 canOccupy/moveWithCollision',
  '碰撞参与只按 E76/E77 的 m_ePropagate 位 1–3 与 nocollision->propagate=4 规则判定；bit0 m_bAppCulled 仅属于渲染可见性',
  '空间候选以原版 ±500 客户端单位（±25 世界单位）为下限；诊断半径更大时会扩大候选窗口，不构成权威碰撞等价',
  '当前 Web 仍以二维圆与 XZ 凸包做诊断投影，未恢复原版三角网扫掠、三路探针、100 client-unit 安全余量或 3D 胶囊体',
  'FUN_004a4cd0 中 param_1[0xf]==1 且 propagate=1 的特殊跳过参数尚无 A 级调用方映射，本模块不猜测启用',
  'XZ 诊断查询不消费垂直位置；type4 坡度、垂直平台层与完整三维碰撞仍未闭合',
]);

const ZERO_TRANSLATION = Object.freeze([0, 0, 0]);

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundPoint(point) {
  return point.map((value) => round(value));
}

function normalizeVector3(value, fallback = ZERO_TRANSLATION) {
  if (!Array.isArray(value) || value.length < 3) return [...fallback];
  return value.slice(0, 3).map((entry, index) => (
    finiteNumber(entry, fallback[index] ?? 0)
  ));
}

function resolveSourceScale(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number === 0) return 1;
  return Math.abs(number);
}

function cross2(origin, left, right) {
  return (
    (left[0] - origin[0]) * (right[1] - origin[1])
    - (left[1] - origin[1]) * (right[0] - origin[0])
  );
}

export function convexHull2D(points, epsilon = 1e-7) {
  if (!Array.isArray(points) || points.length === 0) return [];
  const unique = [];
  const keys = new Set();
  for (const point of points) {
    if (!Array.isArray(point) || point.length < 2) continue;
    const x = round(Number(point[0]));
    const y = round(Number(point[1]));
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const key = `${x},${y}`;
    if (keys.has(key)) continue;
    keys.add(key);
    unique.push([x, y]);
  }
  unique.sort((left, right) => left[0] - right[0] || left[1] - right[1]);
  if (unique.length <= 2) return unique;

  const lower = [];
  for (const point of unique) {
    while (
      lower.length >= 2
      && cross2(lower[lower.length - 2], lower[lower.length - 1], point)
        <= epsilon
    ) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper = [];
  for (let index = unique.length - 1; index >= 0; index -= 1) {
    const point = unique[index];
    while (
      upper.length >= 2
      && cross2(upper[upper.length - 2], upper[upper.length - 1], point)
        <= epsilon
    ) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

export function computePointSetBounds(points) {
  if (!Array.isArray(points) || points.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const point of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(point?.[axis]);
      if (!Number.isFinite(value)) continue;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  if (min.some((value) => !Number.isFinite(value))) return null;
  return {
    min: min.map((value) => round(value)),
    max: max.map((value) => round(value)),
    size: max.map((value, axis) => round(value - min[axis])),
  };
}

export function computePointSetBounds2D(points) {
  if (!Array.isArray(points) || points.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    const x = Number(point?.[0]);
    const y = Number(point?.[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
  return {
    minX: round(minX),
    minY: round(minY),
    maxX: round(maxX),
    maxY: round(maxY),
    width: round(maxX - minX),
    height: round(maxY - minY),
  };
}

function mergeBounds(boundsList) {
  const valid = boundsList.filter(Boolean);
  if (valid.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const bounds of valid) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], bounds.min[axis]);
      max[axis] = Math.max(max[axis], bounds.max[axis]);
    }
  }
  return {
    min: min.map((value) => round(value)),
    max: max.map((value) => round(value)),
    size: max.map((value, axis) => round(value - min[axis])),
  };
}

function triangleVertices(shape, matrix, normalizationTranslation) {
  const geometry = shape?.geometry;
  if (!geometry || !geometry.positions || !geometry.indices) return [];
  const positions = geometry.positions;
  const indices = geometry.indices;
  const declaredTriangleCount = Number.isInteger(geometry.triangleCount)
    ? geometry.triangleCount
    : Math.floor(indices.length / 3);
  const triangleCount = Math.min(
    Math.max(0, declaredTriangleCount),
    Math.floor(indices.length / 3),
  );
  const translation = normalizeVector3(normalizationTranslation);
  const used = new Set();
  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    for (let corner = 0; corner < 3; corner += 1) {
      const index = indices[triangle * 3 + corner];
      if (!Number.isInteger(index) || index < 0) continue;
      if (index * 3 + 2 >= positions.length) continue;
      const x = Number(positions[index * 3]);
      const y = Number(positions[index * 3 + 1]);
      const z = Number(positions[index * 3 + 2]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        continue;
      }
      used.add(index);
    }
  }
  const vertices = [];
  for (const index of [...used].sort((left, right) => left - right)) {
    const transformed = transformPoint(matrix, [
      Number(positions[index * 3]),
      Number(positions[index * 3 + 1]),
      Number(positions[index * 3 + 2]),
    ]);
    vertices.push([
      transformed[0] + translation[0],
      transformed[2] + translation[1],
      transformed[1] + translation[2],
    ]);
  }
  return vertices;
}

function shapeEvidence(collisionDetails) {
  return {
    grade: 'A',
    basis: collisionDetails.nocollisionMarker
      ? 'source-nif-nocollision-propagate-4'
      : 'source-nif-propagate-allows-ni-tribasedgeom-collision',
  };
}

export function extractCollisionTemplateFromNif(
  buffer,
  {
    assetId = null,
    componentIndex = 0,
    componentLabel = null,
    componentMatrix = identityMatrix4(),
    normalizationTranslation = ZERO_TRANSLATION,
    parsed = null,
    lodPolicy = 'first',
  } = {},
) {
  if (!parsed && !Buffer.isBuffer(buffer)) {
    throw new TypeError('碰撞模板提取需要 NIF Buffer 或已解析对象');
  }
  const parsedNif = parsed ?? parseNif(buffer, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsedNif);
  const selectedLods = lodPolicy === 'all' ? lods : lods.slice(0, 1);
  const shapes = [];
  const skippedShapes = [];
  const skippedReasons = {};
  let classifiedShapeCount = 0;
  let sourceShapeOrdinal = 0;

  for (let lodIndex = 0; lodIndex < selectedLods.length; lodIndex += 1) {
    const lod = selectedLods[lodIndex];
    for (const shape of lod.shapes) {
      const shapeOrdinal = sourceShapeOrdinal;
      sourceShapeOrdinal += 1;
      classifiedShapeCount += 1;
      const collisionDetails = describeEnvironmentShapeCollision(shape);
      const skipReason = collisionDetails.skipReason;
      if (skipReason) {
        skippedReasons[skipReason] = (skippedReasons[skipReason] ?? 0) + 1;
        skippedShapes.push({
          shapeOrdinal,
          blockIndex: shape.blockIndex ?? null,
          lodIndex,
          componentIndex,
          componentLabel,
          name: shape.name || null,
          ancestorNames: [...(shape.ancestorNames ?? [])],
          flags: Number(shape.flags ?? 0),
          m_bAppCulled: collisionDetails.m_bAppCulled,
          m_ePropagate: collisionDetails.m_ePropagate,
          effectivePropagate: collisionDetails.effectivePropagate,
          nocollisionMarker: collisionDetails.nocollisionMarker,
          skipReason,
        });
        continue;
      }
      const matrix = composeMatrix4(componentMatrix, shape.worldMatrix);
      const vertices = triangleVertices(
        shape,
        matrix,
        normalizationTranslation,
      );
      const declaredTriangleCount = Number.isInteger(shape.geometry?.triangleCount)
        ? shape.geometry.triangleCount
        : 0;
      if (vertices.length === 0 || declaredTriangleCount <= 0) {
        skippedReasons['no-valid-triangle'] =
          (skippedReasons['no-valid-triangle'] ?? 0) + 1;
        skippedShapes.push({
          shapeOrdinal,
          blockIndex: shape.blockIndex ?? null,
          lodIndex,
          componentIndex,
          componentLabel,
          name: shape.name || null,
          ancestorNames: [...(shape.ancestorNames ?? [])],
          flags: Number(shape.flags ?? 0),
          m_bAppCulled: collisionDetails.m_bAppCulled,
          m_ePropagate: collisionDetails.m_ePropagate,
          effectivePropagate: collisionDetails.effectivePropagate,
          nocollisionMarker: collisionDetails.nocollisionMarker,
          skipReason: 'no-valid-triangle',
        });
        continue;
      }
      const uniqueVertices = [];
      const vertexKeys = new Set();
      for (const vertex of vertices) {
        const rounded = roundPoint(vertex);
        const key = rounded.join(',');
        if (vertexKeys.has(key)) continue;
        vertexKeys.add(key);
        uniqueVertices.push(rounded);
      }
      const hullXZ = convexHull2D(
        uniqueVertices.map((vertex) => [vertex[0], vertex[2]]),
      );
      const bounds = computePointSetBounds(uniqueVertices);
      const evidence = shapeEvidence(collisionDetails);
      shapes.push({
        shapeIndex: shapes.length,
        shapeOrdinal,
        blockIndex: shape.blockIndex ?? null,
        lodIndex,
        componentIndex,
        componentLabel,
        name: shape.name || null,
        ancestorNames: [...(shape.ancestorNames ?? [])],
        flags: Number(shape.flags ?? 0),
        m_bAppCulled: collisionDetails.m_bAppCulled,
        m_ePropagate: collisionDetails.m_ePropagate,
        effectivePropagate: collisionDetails.effectivePropagate,
        nocollisionMarker: collisionDetails.nocollisionMarker,
        evidenceGrade: evidence.grade,
        evidenceBasis: evidence.basis,
        triangleCount: declaredTriangleCount,
        vertexCount: uniqueVertices.length,
        vertices: uniqueVertices,
        hullXZ,
        bounds,
        heightRange: bounds
          ? { minY: bounds.min[1], maxY: bounds.max[1] }
          : null,
      });
    }
  }

  const bounds = mergeBounds(shapes.map((shape) => shape.bounds));
  return {
    assetId,
    componentIndex,
    componentLabel,
    normalizedTranslation: normalizeVector3(normalizationTranslation),
    shapes,
    skippedShapes,
    classifiedShapeCount,
    usableShapeCount: shapes.length,
    skippedShapeCount: skippedShapes.length,
    skippedReasons,
    bounds,
    summary: {
      classifiedShapeCount,
      usableShapeCount: shapes.length,
      skippedShapeCount: skippedShapes.length,
      triangleCount: shapes.reduce(
        (total, shape) => total + shape.triangleCount,
        0,
      ),
      vertexCount: shapes.reduce(
        (total, shape) => total + shape.vertexCount,
        0,
      ),
      hullPointCount: shapes.reduce(
        (total, shape) => total + shape.hullXZ.length,
        0,
      ),
      propagateEligibleShapeCount: shapes.length,
      appCulledShapeCount: shapes.filter(
        (shape) => shape.m_bAppCulled,
      ).length,
      propagate4SkippedShapeCount: skippedShapes.filter(
        (shape) => String(shape.skipReason).startsWith('nif-propagate-4'),
      ).length,
    },
  };
}

export function mergeCollisionTemplates(assetId, componentTemplates) {
  const templates = Array.isArray(componentTemplates)
    ? componentTemplates.filter(Boolean)
    : [];
  const shapes = [];
  const skippedShapes = [];
  const skippedReasons = {};
  for (const template of templates) {
    for (const shape of template.shapes ?? []) {
      shapes.push({
        ...shape,
        shapeIndex: shapes.length,
        componentIndex: shape.componentIndex ?? template.componentIndex ?? 0,
        componentLabel:
          shape.componentLabel ?? template.componentLabel ?? null,
      });
    }
    for (const skipped of template.skippedShapes ?? []) {
      skippedShapes.push({
        ...skipped,
        componentIndex: template.componentIndex ?? 0,
        componentLabel: template.componentLabel ?? null,
      });
    }
    for (const [reason, count] of Object.entries(
      template.skippedReasons ?? {},
    )) {
      skippedReasons[reason] = (skippedReasons[reason] ?? 0) + count;
    }
  }
  const classifiedShapeCount = templates.reduce(
    (total, template) => total + (template.classifiedShapeCount ?? 0),
    0,
  );
  return {
    assetId,
    shapes,
    skippedShapes,
    classifiedShapeCount,
    usableShapeCount: shapes.length,
    skippedShapeCount: skippedShapes.length,
    skippedReasons,
    bounds: mergeBounds(shapes.map((shape) => shape.bounds)),
    summary: {
      componentCount: templates.length,
      classifiedShapeCount,
      usableShapeCount: shapes.length,
      skippedShapeCount: skippedShapes.length,
      triangleCount: shapes.reduce(
        (total, shape) => total + shape.triangleCount,
        0,
      ),
      vertexCount: shapes.reduce(
        (total, shape) => total + shape.vertexCount,
        0,
      ),
      hullPointCount: shapes.reduce(
        (total, shape) => total + shape.hullXZ.length,
        0,
      ),
      propagateEligibleShapeCount: shapes.length,
      appCulledShapeCount: shapes.filter(
        (shape) => shape.m_bAppCulled,
      ).length,
      propagate4SkippedShapeCount: skippedShapes.filter(
        (shape) => String(shape.skipReason).startsWith('nif-propagate-4'),
      ).length,
    },
  };
}

export function buildSceneCollisionBundle({
  archive,
  assetTemplates,
  zoneIds = null,
  inventoryAudit = null,
}) {
  if (!archive || typeof archive !== 'object') {
    throw new TypeError('构建场景碰撞索引需要环境归档');
  }
  const templatesById = assetTemplates instanceof Map
    ? new Map(assetTemplates)
    : new Map(Object.entries(assetTemplates ?? {}));
  const assetsById = new Map(
    (archive.assets ?? []).map((asset) => [asset.id, asset]),
  );
  const requestedZones = Array.isArray(zoneIds) && zoneIds.length > 0
    ? zoneIds.map((zoneId) => String(zoneId))
    : Object.keys(archive.layoutsByZone ?? {}).sort(
      (left, right) => Number(left) - Number(right),
    );
  const zones = {};
  const usedTemplateIds = new Set();
  let totalCandidateInstances = 0;
  let totalInstances = 0;
  let totalNoTemplate = 0;
  let totalNoUsableShapes = 0;

  for (const zoneKey of requestedZones) {
    const zoneId = Number(zoneKey);
    if (!Number.isFinite(zoneId)) continue;
    const environment = archive.layoutsByZone?.[zoneKey] ?? null;
    const scatter = archive.scatter?.layoutsByZone?.[zoneKey] ?? null;
    const vegetation = archive.vegetation?.layoutsByZone?.[zoneKey] ?? null;
    const layerLayouts = [
      ['environment', environment],
      ['scatter', scatter],
      ['vegetation', vegetation],
    ];
    const instances = [];
    let candidateInstanceCount = 0;
    let skippedNoTemplateCount = 0;
    let skippedNoUsableShapesCount = 0;
    let skippedInvalidPositionCount = 0;

    for (const [layer, layout] of layerLayouts) {
      for (const record of layout?.records ?? []) {
        candidateInstanceCount += 1;
        const assetId = String(record?.assetId ?? '').trim().toLowerCase();
        const template = assetId ? templatesById.get(assetId) : null;
        if (!template) {
          skippedNoTemplateCount += 1;
          continue;
        }
        if (template.summary.usableShapeCount <= 0) {
          skippedNoUsableShapesCount += 1;
          continue;
        }
        const coordinate = record.coordinate ?? {};
        const derived = record.derivedTransform ?? {};
        const x = finiteNumber(
          coordinate.modernLocalX ?? record.x,
          Number.NaN,
        );
        const y = finiteNumber(
          coordinate.modernLocalY ?? record.y,
          Number.NaN,
        );
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          skippedInvalidPositionCount += 1;
          continue;
        }
        const asset = assetsById.get(assetId) ?? null;
        const recommendedScale = finiteNumber(
          asset?.recommendedScale,
          0.05,
        );
        const scale = resolveSourceScale(
          derived.scale ?? record.scale ?? record.raw?.transformB,
        );
        const yawRadians = finiteNumber(
          derived.yawRadians ?? record.yawRadians,
          0,
        );
        const flags = Number(record.flags ?? 0) & 0xffff;
        const elevationWorld = finiteNumber(
          coordinate.elevationWorld ?? record.elevationWorld,
          0,
        );
        usedTemplateIds.add(assetId);
        instances.push({
          instanceId: String(record.instanceId ?? ''),
          layer,
          kind: record.kind ?? null,
          assetId,
          sourceZoneId: record.sourceZoneId ?? null,
          sourceFile: record.sourceFile ?? null,
          recordIndex: record.recordIndex ?? null,
          x: round(x),
          y: round(y),
          elevationWorld: round(elevationWorld),
          yawRadians: round(yawRadians),
          scale: round(scale),
          recommendedScale: round(recommendedScale),
          effectiveScale: round(scale * recommendedScale),
          flags,
          footprintRadiusSource: round(
            derived.footprintRadiusWorld ?? record.footprintRadiusWorld,
          ),
        });
      }
    }
    totalCandidateInstances += candidateInstanceCount;
    totalInstances += instances.length;
    totalNoTemplate += skippedNoTemplateCount;
    totalNoUsableShapes += skippedNoUsableShapesCount;
    zones[zoneKey] = {
      zoneId,
      label: environment?.label ?? scatter?.label ?? vegetation?.label ?? null,
      bounds: environment?.bounds ?? scatter?.bounds ?? vegetation?.bounds ?? null,
      sourceZoneIds: environment?.sourceZoneIds
        ?? scatter?.sourceZoneIds
        ?? vegetation?.sourceZoneIds
        ?? [],
      status: SCENE_COLLISION_CANDIDATE_STATUS,
      authority: SCENE_COLLISION_AUTHORITY,
      authoritativeBlockingApplied: false,
      instances,
      summary: {
        candidateInstanceCount,
        instanceCount: instances.length,
        skippedNoTemplateCount,
        skippedNoUsableShapesCount,
        skippedInvalidPositionCount,
        uniqueAssetCount: new Set(instances.map((entry) => entry.assetId)).size,
        layerCounts: Object.fromEntries(
          layerLayouts.map(([layer]) => [
            layer,
            instances.filter((entry) => entry.layer === layer).length,
          ]),
        ),
      },
    };
  }

  const templateEntries = [...usedTemplateIds]
    .sort()
    .map((assetId) => [assetId, templatesById.get(assetId)]);
  const templates = Object.fromEntries(templateEntries);
  const audit = inventoryAudit
    ?? {
      comparedAssetCount: templateEntries.length,
      matchedAssetCount: templateEntries.length,
      mismatchedAssetCount: 0,
      mismatches: [],
    };
  return {
    schema: SCENE_COLLISION_SCHEMA,
    status: SCENE_COLLISION_CANDIDATE_STATUS,
    authority: SCENE_COLLISION_AUTHORITY,
    authoritativeBlockingApplied: false,
    candidateIndexApplied: true,
    source: SCENE_COLLISION_SOURCE,
    evidence: SCENE_COLLISION_EVIDENCE,
    boundaries: [...SCENE_COLLISION_BOUNDARIES],
    candidateIndexPolicy: { ...SCENE_COLLISION_CANDIDATE_INDEX_POLICY },
    coordinateSystem: {
      local: 'webgl-x-up-y-z-forward-from-source-nif-x-z-y',
      worldXZ: 'client-x-y-equivalent-to-webgl-x-z',
      vertical: 'source-mesh-normalization-translation-without-vertical-authority',
      xzProjection:
        'diagnostic-convex-hull-of-propagate-eligible-spatial-candidates',
    },
    summary: {
      zones: Object.keys(zones).length,
      candidateInstanceCount: totalCandidateInstances,
      instanceCount: totalInstances,
      skippedNoTemplateCount: totalNoTemplate,
      skippedNoUsableShapesCount: totalNoUsableShapes,
      collisionAssetCount: templateEntries.length,
      classifiedShapeCount: templateEntries.reduce(
        (total, [, template]) => total + template.classifiedShapeCount,
        0,
      ),
      usableShapeCount: templateEntries.reduce(
        (total, [, template]) => total + template.summary.usableShapeCount,
        0,
      ),
      triangleCount: templateEntries.reduce(
        (total, [, template]) => total + template.summary.triangleCount,
        0,
      ),
      appCulledShapeCount: templateEntries.reduce(
        (total, [, template]) => (
          total + (template.summary.appCulledShapeCount ?? 0)
        ),
        0,
      ),
      propagate4SkippedShapeCount: templateEntries.reduce(
        (total, [, template]) => (
          total + (template.summary.propagate4SkippedShapeCount ?? 0)
        ),
        0,
      ),
      candidateIndexApplied: true,
      authoritativeBlockingApplied: false,
      inventoryMatchedAssetCount: audit.matchedAssetCount ?? 0,
      inventoryMismatchedAssetCount: audit.mismatchedAssetCount ?? 0,
    },
    inventoryAudit: audit,
    templates,
    zones,
  };
}

export function sceneCollisionClientMatrix(instance) {
  const recommendedScale = finiteNumber(instance?.recommendedScale, 0.05);
  const sourceScale = resolveSourceScale(instance?.scale);
  return createClientTransformMatrix({
    x: finiteNumber(instance?.x, 0),
    y: finiteNumber(instance?.y, 0),
    z: 0,
    yaw: finiteNumber(instance?.yawRadians, 0),
    scale: sourceScale * recommendedScale,
    flags: Number(instance?.flags ?? 0) & 0xffff,
  });
}

export function transformSceneLocalPointToWorld(instance, localPoint) {
  const matrix = sceneCollisionClientMatrix(instance);
  const client = transformPoint(matrix, [
    Number(localPoint?.[0]),
    Number(localPoint?.[2]),
    Number(localPoint?.[1]),
  ]);
  return [client[0], client[2], client[1]];
}

function buildWorldEntry(instance, template) {
  const shapes = [];
  const worldBoundsList = [];
  for (const shape of template.shapes ?? []) {
    const worldPoints = shape.vertices.map((vertex) => (
      transformSceneLocalPointToWorld(instance, vertex)
    ));
    const hullXZ = convexHull2D(
      worldPoints.map((point) => [point[0], point[2]]),
    );
    const bounds2D = computePointSetBounds2D(hullXZ);
    if (!bounds2D || hullXZ.length === 0) continue;
    shapes.push({
      shapeIndex: shape.shapeIndex,
      hullXZ,
      bounds2D,
      evidenceGrade: shape.evidenceGrade,
      triangleCount: shape.triangleCount,
      m_bAppCulled: Boolean(shape.m_bAppCulled),
      m_ePropagate: shape.m_ePropagate,
    });
    worldBoundsList.push(bounds2D);
  }
  if (shapes.length === 0) return null;
  const bounds2D = {
    minX: Math.min(...worldBoundsList.map((bounds) => bounds.minX)),
    minY: Math.min(...worldBoundsList.map((bounds) => bounds.minY)),
    maxX: Math.max(...worldBoundsList.map((bounds) => bounds.maxX)),
    maxY: Math.max(...worldBoundsList.map((bounds) => bounds.maxY)),
  };
  bounds2D.width = bounds2D.maxX - bounds2D.minX;
  bounds2D.height = bounds2D.maxY - bounds2D.minY;
  return {
    instanceId: instance.instanceId,
    layer: instance.layer,
    kind: instance.kind,
    assetId: instance.assetId,
    sourceZoneId: instance.sourceZoneId,
    sourceFile: instance.sourceFile,
    recordIndex: instance.recordIndex,
    x: instance.x,
    y: instance.y,
    bounds2D,
    shapes,
  };
}

function cellKey(x, y) {
  return `${x},${y}`;
}

export function buildSceneCollisionIndex(
  bundle,
  { zoneId = null, cellSize = 512 } = {},
) {
  if (!bundle || typeof bundle !== 'object') {
    throw new TypeError('构建场景碰撞查询索引需要碰撞包');
  }
  const zoneKeys = Object.keys(bundle.zones ?? {});
  const resolvedZoneKey = zoneId === null
    ? zoneKeys.length === 1
      ? zoneKeys[0]
      : null
    : String(zoneId);
  if (!resolvedZoneKey || !bundle.zones?.[resolvedZoneKey]) {
    throw new RangeError('场景碰撞查询索引必须指定 bundle 中存在的单个 zoneId');
  }
  const safeCellSize = finiteNumber(cellSize, 512);
  if (safeCellSize <= 0) {
    throw new RangeError('场景碰撞空间网格大小必须大于 0');
  }
  const zone = bundle.zones[resolvedZoneKey];
  const entries = [];
  for (const instance of zone.instances ?? []) {
    const template = bundle.templates?.[instance.assetId];
    if (!template) continue;
    const entry = buildWorldEntry(instance, template);
    if (entry) entries.push(entry);
  }
  const buckets = new Map();
  for (let entryIndex = 0; entryIndex < entries.length; entryIndex += 1) {
    const bounds = entries[entryIndex].bounds2D;
    const minCellX = Math.floor(bounds.minX / safeCellSize);
    const minCellY = Math.floor(bounds.minY / safeCellSize);
    const maxCellX = Math.floor(bounds.maxX / safeCellSize);
    const maxCellY = Math.floor(bounds.maxY / safeCellSize);
    for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
      for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
        const key = cellKey(cellX, cellY);
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = [];
          buckets.set(key, bucket);
        }
        bucket.push(entryIndex);
      }
    }
  }
  return {
    schema: bundle.schema,
    zoneId: zone.zoneId,
    status: SCENE_COLLISION_CANDIDATE_STATUS,
    authority: SCENE_COLLISION_AUTHORITY,
    authoritativeBlockingApplied: false,
    candidateIndexApplied: true,
    spatialQuery: {
      halfExtentClientUnits:
        SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS,
      halfExtentWorldUnits:
        SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
    },
    cellSize: safeCellSize,
    entryCount: entries.length,
    shapeCount: entries.reduce(
      (total, entry) => total + entry.shapes.length,
      0,
    ),
    bucketCount: buckets.size,
    entries,
    buckets,
  };
}

function distanceSquaredToSegment(x, y, start, end) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 1e-12) {
    return (x - start[0]) ** 2 + (y - start[1]) ** 2;
  }
  const ratio = Math.max(
    0,
    Math.min(1, ((x - start[0]) * dx + (y - start[1]) * dy) / lengthSquared),
  );
  const nearestX = start[0] + ratio * dx;
  const nearestY = start[1] + ratio * dy;
  return (x - nearestX) ** 2 + (y - nearestY) ** 2;
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (
    let current = 0, previous = polygon.length - 1;
    current < polygon.length;
    previous = current, current += 1
  ) {
    const currentPoint = polygon[current];
    const previousPoint = polygon[previous];
    const intersects = (
      (currentPoint[1] > y) !== (previousPoint[1] > y)
      && x < (
        (previousPoint[0] - currentPoint[0]) * (y - currentPoint[1])
        / (previousPoint[1] - currentPoint[1])
        + currentPoint[0]
      )
    );
    if (intersects) inside = !inside;
  }
  return inside;
}

export function circleIntersectsHull(x, y, radius, hull) {
  if (!Array.isArray(hull) || hull.length === 0) return false;
  const safeRadius = Math.max(0, finiteNumber(radius, 0));
  const radiusSquared = safeRadius * safeRadius;
  if (hull.length === 1) {
    return (x - hull[0][0]) ** 2 + (y - hull[0][1]) ** 2 <= radiusSquared + 1e-9;
  }
  if (hull.length === 2) {
    return distanceSquaredToSegment(x, y, hull[0], hull[1])
      <= radiusSquared + 1e-9;
  }
  if (pointInPolygon(x, y, hull)) return true;
  for (let index = 0; index < hull.length; index += 1) {
    const edgeStart = hull[index];
    const edgeEnd = hull[(index + 1) % hull.length];
    if (
      distanceSquaredToSegment(x, y, edgeStart, edgeEnd)
      <= radiusSquared + 1e-9
    ) {
      return true;
    }
  }
  return false;
}

export function querySceneCollisionCandidates(
  index,
  { x, y, radius = 18 } = {},
) {
  const queryMetadata = {
    x: Number.isFinite(x) ? x : null,
    y: Number.isFinite(y) ? y : null,
    radius: Math.max(0, finiteNumber(radius, 18)),
    candidateHalfExtentWorldUnits:
      SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
  };
  if (
    !index
    || !index.cellSize
    || !index.buckets
    || !Array.isArray(index.entries)
    || !Number.isFinite(x)
    || !Number.isFinite(y)
  ) {
    return {
      status: SCENE_COLLISION_CANDIDATE_STATUS,
      authority: SCENE_COLLISION_AUTHORITY,
      authoritativeBlockingApplied: false,
      candidateIndexApplied: true,
      query: queryMetadata,
      candidateEntryCount: 0,
      candidateShapeCount: 0,
      candidateEntries: [],
      hits: [],
    };
  }
  const safeRadius = Math.max(0, finiteNumber(radius, 18));
  const candidateHalfExtent = Math.max(
    safeRadius,
    SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_WORLD_UNITS,
  );
  queryMetadata.candidateHalfExtentWorldUnits = candidateHalfExtent;
  const minCellX = Math.floor((x - candidateHalfExtent) / index.cellSize);
  const maxCellX = Math.floor((x + candidateHalfExtent) / index.cellSize);
  const minCellY = Math.floor((y - candidateHalfExtent) / index.cellSize);
  const maxCellY = Math.floor((y + candidateHalfExtent) / index.cellSize);
  const seenEntries = new Set();
  const candidateEntries = [];
  const candidateShapes = [];
  const hits = [];
  for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
    for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
      const bucket = index.buckets.get(cellKey(cellX, cellY));
      if (!bucket) continue;
      for (const entryIndex of bucket) {
        if (seenEntries.has(entryIndex)) continue;
        seenEntries.add(entryIndex);
        const entry = index.entries[entryIndex];
        if (!entry?.bounds2D || !Array.isArray(entry.shapes)) continue;
        const bounds = entry.bounds2D;
        if (
          x + candidateHalfExtent < bounds.minX
          || x - candidateHalfExtent > bounds.maxX
          || y + candidateHalfExtent < bounds.minY
          || y - candidateHalfExtent > bounds.maxY
        ) {
          continue;
        }
        candidateEntries.push({
          entryIndex,
          instanceId: entry.instanceId,
          layer: entry.layer,
          kind: entry.kind,
          assetId: entry.assetId,
          bounds2D: bounds,
        });
        for (const shape of entry.shapes) {
          if (shape.bounds2D) {
            const shapeBounds = shape.bounds2D;
            if (
              x + candidateHalfExtent < shapeBounds.minX
              || x - candidateHalfExtent > shapeBounds.maxX
              || y + candidateHalfExtent < shapeBounds.minY
              || y - candidateHalfExtent > shapeBounds.maxY
            ) {
              continue;
            }
          }
          candidateShapes.push({ entryIndex, shapeIndex: shape.shapeIndex });
          if (!circleIntersectsHull(x, y, safeRadius, shape.hullXZ)) continue;
          hits.push({
            instanceId: entry.instanceId,
            layer: entry.layer,
            kind: entry.kind,
            assetId: entry.assetId,
            shapeIndex: shape.shapeIndex,
            evidenceGrade: shape.evidenceGrade,
            triangleCount: shape.triangleCount,
            m_bAppCulled: Boolean(shape.m_bAppCulled),
            m_ePropagate: shape.m_ePropagate,
            candidateStage: 'spatial-candidate-index',
            candidateSource: 'spatial-candidate-index',
            authority: SCENE_COLLISION_AUTHORITY,
            authoritativeBlocking: false,
          });
        }
      }
    }
  }
  return {
    status: SCENE_COLLISION_CANDIDATE_STATUS,
    authority: SCENE_COLLISION_AUTHORITY,
    authoritativeBlockingApplied: false,
    candidateIndexApplied: true,
    query: queryMetadata,
    candidateEntryCount: candidateEntries.length,
    candidateShapeCount: candidateShapes.length,
    candidateEntries,
    hits,
  };
}

export function querySceneCollisionHits(
  index,
  options = {},
) {
  return querySceneCollisionCandidates(index, options).hits;
}

export function findSceneCollisionHit(
  index,
  x,
  y,
  radius = 18,
) {
  const hits = querySceneCollisionHits(index, { x, y, radius });
  return hits[0] ?? null;
}

export function collidesWithSceneCollision(
  index,
  x,
  y,
  radius = 18,
) {
  return findSceneCollisionHit(index, x, y, radius) !== null;
}
