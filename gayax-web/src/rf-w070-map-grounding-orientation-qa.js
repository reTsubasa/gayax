import { createHash } from 'node:crypto';

import { buildEnvironmentModelMatrix } from '../public/world-renderer.js';
import { resolveZoneMapArrow } from '../public/zone-map-ux.js';

export const RF_W070_SCHEMA =
  'gayax-rf-w070-map-grounding-orientation-qa-v1';
export const RF_W070_MANIFEST_SCHEMA =
  'gayax-rf-w070-map-grounding-orientation-manifest-v1';
export const RF_W070_WORK_ITEM = 'RF-W070';
export const RF_W070_ISSUE = '#192';
export const RF_W070_ROUND = 174;
export const RF_W070_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W070_EVIDENCE_GRADE = 'C';
export const RF_W070_PRODUCT_CHANGES_APPLIED = false;
export const RF_W070_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w070-map-grounding-orientation';
export const RF_W070_ACTIVE_ZONE_IDS = Object.freeze([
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
export const RF_W070_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W070_MAP_ALIGNMENT_CHECK_KEYS = Object.freeze([
  'outdoorWorldCount',
  'mapLayerEntryCount',
  'serverBoundsMatchSceneBounds',
  'runtimeLayersPresent',
  'allLayerSourceBoundsTranslated',
  'allLayerLocalRectsMatchWorldRects',
  'allRuntimeLayersMatchSourceAuthority',
  'allRuntimeLayersMatchOrientationMetadata',
  'allRuntimeLayerImageSizesMatch',
  'allParentWorldBoundsMatchSceneBounds',
  'sourceOrientationMetadataAligned',
  'legacyYUpRejected',
  'villageAnchorsAligned',
  'renderChainConsistent',
  'e183OrientationCrossCheck',
  'screenshotLayerResolved',
  'screenshotProjectionExpected',
  'mirrorNegativesRejected',
  'arrowDirectionContractPassed',
]);
export const RF_W070_MAP_WORLD_CHECK_KEYS = Object.freeze([
  'serverBoundsMatchSceneBounds',
  'runtimeLayersPresent',
  'allLayerSourceBoundsTranslated',
  'allLayerLocalRectsMatchWorldRects',
  'allSourceBoundsWithinParentWorld',
  'allRuntimeLayersMatchSourceAuthority',
  'allRuntimeLayersMatchOrientationMetadata',
  'allRuntimeLayerImageSizesMatch',
]);
export const RF_W070_MAP_LAYER_CHECK_KEYS = Object.freeze([
  'sourceBoundsWithinParentWorld',
  'sourceBoundsTranslatedToActualWorldRect',
  'localRectMatchesWorldRect',
  'sourceAuthorityBoundsMatch',
  'sourceAuthorityRectMatch',
  'sourceImageSizeMatches',
  'orientationMetadataMatches',
]);
export const RF_W070_SOURCE_PIN_KEYS = Object.freeze([
  'w057Report',
  'w032Report',
  'mapOrientationReport',
  'mapSeamReport',
  'e183Audit',
  'clientMap',
  'w063Report',
]);
export const RF_W070_SCREENSHOT_POINT = Object.freeze({
  zoneId: '299',
  x: 18537,
  y: 8687,
  label: '用户截图 HUD 坐标',
});
export const RF_W070_ORIGINAL_LOCATOR = Object.freeze({
  clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  clientBinarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  parentEvidenceReports: Object.freeze([
    'E148',
    'E172',
    'E183',
    'RF-W032',
    'RF-W057',
    'RF-W063',
  ]),
  functions: Object.freeze([
    Object.freeze({
      name: 'FUN_0056f0f0',
      role: 'TOB building source transform/elevation load',
    }),
    Object.freeze({
      name: 'FUN_005b7c90',
      role: 'local/parent SRT composition',
    }),
    Object.freeze({
      name: 'FUN_00611010',
      role: 'explicit NiStencilProperty/tableC cull commit',
    }),
    Object.freeze({
      name: 'FUN_00610620',
      role: 'descriptor read; default receiver chain unresolved',
    }),
  ]),
  unresolved:
    'No original-client runtime capture, D3D8 draw-state trace, or live '
    + 'scene-collision trace for the reported Zone 299 point is available; '
    + 'source elevation must not be replaced or offset by observation alone.',
});
export const RF_W070_FAILURE_CODES = Object.freeze([
  'original-runtime-visual-oracle-missing',
  'bridge-overhead-player-view-unresolved',
  'map-orientation-runtime-chirality-open',
  'canonical-499-authority-runtime-mismatch',
  'terrain-missing-four-active-interiors',
  'no-a-grade-product-fix-authorized',
]);
export const RF_W070_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only-product',
  onUnresolvedOriginalSemantics:
    'emit FAIL/C report; preserve source elevation, transforms, textures and '
    + 'collision; never mirror coordinates, hide instances, or add Y offsets',
  onMissingInput:
    'fail before writing and preserve the previously verified output',
  productMutationAllowed: false,
});
export const RF_W070_ACCEPTANCE_VECTORS = Object.freeze([
  Object.freeze({
    id: 'V-W070-01',
    title: '17 Active Zone 归集与 W057 当前记录一致性',
    assertions: Object.freeze([
      '17/17 Active Zone 均存在；W057 保持 4 PASS / 13 FAIL',
      '6 个室外区当前 1,098 个 environment 实例与 W057 逐一一致',
      '1,154 个接地候选与 3,369 个重叠候选保持原计数和当前实例引用',
      '缺失地形 120/220/320/520 与 5 条 unresolved 保持 fail-closed',
    ]),
  }),
  Object.freeze({
    id: 'V-W070-02',
    title: '用户截图点垂直射线实例归因',
    assertions: Object.freeze([
      'Zone 299 (18537,8687) 的权威地形高度为 81.3136m',
      '唯一命中 299:z201:456 / building-es-bridge02 / c00-l0-p0004',
      '命中三角面高度 86.7992m、净空 5.4856m，且与 W057 桥候选一致',
      '6 个室外出生点扫描中，仅 299 spawn 命中 2 个埋入地形的 titanbridge02 三角面，二者不构成地表上方阻挡',
      '仅确认当前 Web 几何关系，不把缺少原版运行态证据的偏移当作修复',
    ]),
  }),
  Object.freeze({
    id: 'V-W070-03',
    title: '地图、地形、新手村与玩家箭头方向闭环',
    assertions: Object.freeze([
      '6 个室外玩家区 31 个运行时图层矩形全部等于源 bounds 减父区原点',
      '30 个唯一原版底图的 orientation 均为 world-y-down，旧 north-up 样本被拒绝',
      '3 个三国新手村局部位与世界坐标平移后的当前 spawn 在 ≤0.01m 内对齐',
      'Zone 299 截图坐标落在 base201 像素 (724,345)，左右/上下镜像均被拒绝',
      'N/E/S/W 玩家方向箭头与 Y-down 旋转合同一致',
    ]),
  }),
  Object.freeze({
    id: 'V-W070-04',
    title: '接缝与 canonical 499 运行态边界',
    assertions: Object.freeze([
      'W032 17/17 Zone 运行态截图稳定、诊断全 0 且结构检查通过',
      'legacy 29 seams / canonical 499 32 seams；407/410 mismatchRatio=2.35',
      '499 运行态确实上传 11 层，而 authority 仍声明 10 层且 rendererActivated=false',
      'E140/E183-R10 未闭合，不宣称接缝或运行手性已与原版像素等价',
    ]),
  }),
  Object.freeze({
    id: 'V-W070-05',
    title: 'Fail-closed 产品边界',
    assertions: Object.freeze([
      '报告 status=FAIL、evidenceGrade=C、productChangesApplied=false',
      '没有凭观感改写建筑/桥 XZ、Y、缩放、朝向、材质或碰撞',
      '任何产品修复须先补原版同机位/深度/碰撞证据并另建版本映射',
    ]),
  }),
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function roundNullable(value, digits = 4) {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
}

export function transformPoint(matrix, point) {
  const x = Number(point?.[0]);
  const y = Number(point?.[1]);
  const z = Number(point?.[2]);
  if (
    !Array.isArray(matrix)
    && !ArrayBuffer.isView(matrix)
  ) {
    throw new TypeError('matrix must be array-like');
  }
  if (matrix.length !== 16 || ![x, y, z].every(Number.isFinite)) {
    throw new TypeError('matrix and point must contain finite values');
  }
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

export function boundsCorners(bounds) {
  const minimum = bounds?.min;
  const maximum = bounds?.max;
  if (
    !Array.isArray(minimum)
    || !Array.isArray(maximum)
    || minimum.length < 3
    || maximum.length < 3
    || ![minimum[0], minimum[1], minimum[2], maximum[0], maximum[1], maximum[2]]
      .every(Number.isFinite)
  ) {
    throw new TypeError('bounds must provide finite min/max vectors');
  }
  const corners = [];
  for (const x of [minimum[0], maximum[0]]) {
    for (const y of [minimum[1], maximum[1]]) {
      for (const z of [minimum[2], maximum[2]]) {
        corners.push([x, y, z]);
      }
    }
  }
  return corners;
}

export function triangleVerticalIntersection(
  point,
  vertexA,
  vertexB,
  vertexC,
  epsilon = 1e-9,
) {
  const pointX = Number(point?.x);
  const pointZ = Number(point?.y);
  if (![pointX, pointZ].every(Number.isFinite)) {
    throw new TypeError('vertical ray point must provide finite x/y');
  }
  const [a, b, c] = [vertexA, vertexB, vertexC];
  if (
    ![a, b, c].every(
      (vertex) => (
        Array.isArray(vertex)
        && vertex.length >= 3
        && [vertex[0], vertex[1], vertex[2]].every(Number.isFinite)
      ),
    )
  ) {
    throw new TypeError('triangle vertices must be finite 3D points');
  }
  const v0x = b[0] - a[0];
  const v0z = b[2] - a[2];
  const v1x = c[0] - a[0];
  const v1z = c[2] - a[2];
  const v2x = pointX - a[0];
  const v2z = pointZ - a[2];
  const denominator = v0x * v1z - v1x * v0z;
  if (Math.abs(denominator) <= epsilon) return null;
  const weightB = (v2x * v1z - v1x * v2z) / denominator;
  const weightC = (v0x * v2z - v2x * v0z) / denominator;
  const weightA = 1 - weightB - weightC;
  if (
    weightA < -epsilon
    || weightB < -epsilon
    || weightC < -epsilon
  ) {
    return null;
  }
  const height =
    weightA * a[1] + weightB * b[1] + weightC * c[1];
  if (!Number.isFinite(height)) return null;
  return {
    height,
    barycentric: [weightA, weightB, weightC],
  };
}

export function scanEnvironmentVerticalRay({
  world,
  point,
  terrainZ = null,
  meshForAsset,
  decodePositions,
  decodeIndices,
  boundsPadding = 1,
} = {}) {
  if (typeof meshForAsset !== 'function') {
    throw new TypeError('meshForAsset must be a function');
  }
  if (
    typeof decodePositions !== 'function'
    || typeof decodeIndices !== 'function'
  ) {
    throw new TypeError('mesh buffer decoders must be functions');
  }
  const records = Array.isArray(world?.environmentScene?.records)
    ? world.environmentScene.records
    : [];
  const meshCache = new Map();
  const primitiveCache = new Map();
  const hits = [];
  let recordsWithinWorldAabb = 0;
  let recordsDecoded = 0;
  let trianglesTested = 0;

  const getMesh = (assetId) => {
    if (!meshCache.has(assetId)) {
      meshCache.set(assetId, meshForAsset(assetId));
    }
    return meshCache.get(assetId);
  };

  const getPrimitives = (assetId, mesh) => {
    if (!primitiveCache.has(assetId)) {
      primitiveCache.set(
        assetId,
        (mesh?.lods?.[0]?.primitives ?? []).map((primitive) => ({
          primitive,
          positions: decodePositions(primitive?.buffers?.positions),
          indices: decodeIndices(primitive?.buffers?.indices),
        })),
      );
    }
    return primitiveCache.get(assetId);
  };

  for (const record of records) {
    const mesh = getMesh(record.assetId);
    if (!mesh?.bounds?.min || !mesh?.bounds?.max) continue;
    const { matrix } = buildEnvironmentModelMatrix(record, {
      elevation: Number(record.elevationWorld),
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    });
    const worldCorners = boundsCorners(mesh.bounds)
      .map((corner) => transformPoint(matrix, corner));
    const minX = Math.min(...worldCorners.map((corner) => corner[0]));
    const maxX = Math.max(...worldCorners.map((corner) => corner[0]));
    const minZ = Math.min(...worldCorners.map((corner) => corner[2]));
    const maxZ = Math.max(...worldCorners.map((corner) => corner[2]));
    if (
      point.x < minX - boundsPadding
      || point.x > maxX + boundsPadding
      || point.y < minZ - boundsPadding
      || point.y > maxZ + boundsPadding
    ) {
      continue;
    }
    recordsWithinWorldAabb += 1;
    recordsDecoded += 1;
    for (const entry of getPrimitives(record.assetId, mesh)) {
      const positions = entry.positions;
      const indices = entry.indices;
      if (
        !(positions instanceof Float32Array)
        || !(indices instanceof Uint16Array)
      ) {
        continue;
      }
      const vertices = [];
      for (let offset = 0; offset < positions.length; offset += 3) {
        vertices.push(transformPoint(matrix, [
          positions[offset],
          positions[offset + 1],
          positions[offset + 2],
        ]));
      }
      for (let offset = 0; offset < indices.length; offset += 3) {
        const a = vertices[indices[offset]];
        const b = vertices[indices[offset + 1]];
        const c = vertices[indices[offset + 2]];
        if (!a || !b || !c) continue;
        trianglesTested += 1;
        const intersection = triangleVerticalIntersection(point, a, b, c);
        if (!intersection) continue;
        const clearanceMeters = Number.isFinite(terrainZ)
          ? intersection.height - terrainZ
          : null;
        hits.push({
          instanceId: record.instanceId,
          assetId: record.assetId,
          sourceZoneId: record.sourceZoneId,
          elevationWorld: round(record.elevationWorld),
          primitiveId: entry.primitive.id ?? null,
          materialId: entry.primitive.materialId ?? null,
          textureId: entry.primitive.textureId ?? null,
          heightWorld: round(intersection.height, 4),
          clearanceMeters: roundNullable(clearanceMeters, 4),
          classification:
            clearanceMeters === null
              ? 'terrain-unavailable'
              : clearanceMeters > 0
                ? clearanceMeters <= 10
                  ? 'overhead-within-10m'
                  : 'overhead-above-10m'
                : clearanceMeters >= -2
                  ? 'player-band-intersection'
                  : 'below-terrain',
          barycentric: intersection.barycentric.map(
            (value) => round(value, 6),
          ),
          triangle: [a, b, c].map(
            (vertex) => vertex.map((value) => round(value, 3)),
          ),
          primitiveMatrix: Array.from(matrix, (value) => round(value, 8)),
        });
      }
    }
  }
  hits.sort((left, right) => {
    const leftDistance = Math.abs(left.clearanceMeters ?? left.heightWorld);
    const rightDistance = Math.abs(right.clearanceMeters ?? right.heightWorld);
    return leftDistance - rightDistance;
  });
  return {
    zoneId: String(world?.id ?? ''),
    point: { x: round(point.x), y: round(point.y) },
    terrainZ: roundNullable(terrainZ, 4),
    recordsConsidered: records.length,
    recordsWithinWorldAabb,
    recordsDecoded,
    trianglesTested,
    hits,
  };
}

export function projectPointToLayerRect(
  point,
  rect,
  { imageWidth = 1024, imageHeight = 1024 } = {},
) {
  const width = Number(rect?.maxX) - Number(rect?.minX);
  const height = Number(rect?.maxY) - Number(rect?.minY);
  if (
    ![
      point?.x,
      point?.y,
      rect?.minX,
      rect?.minY,
      rect?.maxX,
      rect?.maxY,
      width,
      height,
      imageWidth,
      imageHeight,
    ].every(Number.isFinite)
    || width <= 0
    || height <= 0
    || imageWidth < 2
    || imageHeight < 2
  ) {
    return null;
  }
  const u = (Number(point.x) - Number(rect.minX)) / width;
  const v = (Number(point.y) - Number(rect.minY)) / height;
  return {
    inside: u >= 0 && u <= 1 && v >= 0 && v <= 1,
    normalized: { x: round(u, 6), y: round(v, 6) },
    pixel: {
      x: Math.round(u * (imageWidth - 1)),
      y: Math.round(v * (imageHeight - 1)),
    },
  };
}

export function translateSourceRectToWorld(
  sourceBounds,
  worldBounds,
) {
  const minX = Number(sourceBounds?.minX) - Number(worldBounds?.minX);
  const minY = Number(sourceBounds?.minY) - Number(worldBounds?.minY);
  const maxX = Number(sourceBounds?.maxX) - Number(worldBounds?.minX);
  const maxY = Number(sourceBounds?.maxY) - Number(worldBounds?.minY);
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
  return {
    minX: round(minX, 6),
    minY: round(minY, 6),
    maxX: round(maxX, 6),
    maxY: round(maxY, 6),
  };
}

export function rectsEqual(left, right, tolerance = 1e-6) {
  if (!left || !right) return false;
  return ['minX', 'minY', 'maxX', 'maxY'].every(
    (key) => Math.abs(Number(left[key]) - Number(right[key])) <= tolerance,
  );
}

export function evaluateArrowContract() {
  const cases = [
    { id: 'E', dirX: 1, dirY: 0, expectedRotation: Math.PI / 2 },
    { id: 'S', dirX: 0, dirY: 1, expectedRotation: Math.PI },
    { id: 'W', dirX: -1, dirY: 0, expectedRotation: -Math.PI / 2 },
    { id: 'N', dirX: 0, dirY: -1, expectedRotation: 0 },
  ].map((entry) => {
    const arrow = resolveZoneMapArrow({
      dirX: entry.dirX,
      dirY: entry.dirY,
      moving: true,
    });
    return {
      id: entry.id,
      dirX: entry.dirX,
      dirY: entry.dirY,
      rotation: round(arrow.rotation, 6),
      expectedRotation: round(entry.expectedRotation, 6),
      hasDirection: arrow.hasDirection,
      passed:
        arrow.hasDirection
        && Math.abs(arrow.rotation - entry.expectedRotation) < 1e-9,
    };
  });
  return {
    formula: 'Math.atan2(normalizedX, -normalizedY)',
    cases,
    passed: cases.every((entry) => entry.passed),
  };
}

export function buildRfW070Report({
  generatedAt = RF_W070_GENERATED_AT,
  sourcePins,
  screenshotIncident,
  spawnSweep,
  mapAlignment,
  seamAudit,
  zones,
  reconciliation,
  offenderClusters,
  bridgeCandidates,
  topGroundingCandidates,
  unresolvedRows,
  environmentInstanceReconciliation,
  runtime,
  externalScreenshotEvidence = null,
}) {
  const zoneList = Array.isArray(zones) ? zones : [];
  const outdoorZones = zoneList.filter(
    (zone) => RF_W070_OUTDOOR_ZONE_IDS.includes(zone.zoneId),
  );
  const w032Summary = seamAudit?.summary ?? {};
  const summary = {
    activeZonesExpected: RF_W070_ACTIVE_ZONE_IDS.length,
    activeZonesEvaluated: zoneList.length,
    outdoorZones: outdoorZones.length,
    interiorZones: zoneList.length - outdoorZones.length,
    w057PassedZones: zoneList.filter(
      (zone) => zone.w057?.status === 'PASS',
    ).length,
    w057FailedZones: zoneList.filter(
      (zone) => zone.w057?.status === 'FAIL',
    ).length,
    outdoorInstances: zoneList.reduce(
      (total, zone) => total + Number(zone.scene?.environmentInstances ?? 0),
      0,
    ),
    groundingCandidates:
      Number(reconciliation?.w057?.groundingCandidates ?? 0),
    supportFloatingCandidates:
      Number(reconciliation?.w057?.floatingCandidates ?? 0),
    terrainPenetrationCandidates:
      Number(reconciliation?.w057?.penetrationCandidates ?? 0),
    unevenSupportCandidates:
      Number(reconciliation?.w057?.unevenSupportCandidates ?? 0),
    bridgeCandidates:
      Number(reconciliation?.w057?.bridgeCandidates ?? 0),
    overlapCandidates:
      Number(reconciliation?.w057?.overlapCandidates ?? 0),
    unresolvedCount:
      Number(reconciliation?.w057?.unresolvedCount ?? 0),
    terrainMissingZones: zoneList.filter(
      (zone) => !zone.terrain?.present,
    ).map((zone) => zone.zoneId),
    screenshotPointHits: screenshotIncident?.rayScan?.hits?.length ?? 0,
    spawnPointsScanned: spawnSweep?.rows?.length ?? 0,
    spawnHits: (spawnSweep?.rows ?? []).reduce(
      (total, row) => total + (row.hits?.length ?? 0),
      0,
    ),
    outdoorMapWorlds: mapAlignment?.outdoorWorlds?.length ?? 0,
    mapLayerEntriesValidated:
      mapAlignment?.summary?.mapLayerEntriesValidated ?? 0,
    uniqueOrientationMaps:
      mapAlignment?.orientationSummary?.maps ?? 0,
    villageAnchorsValidated:
      mapAlignment?.villageAnchors?.length ?? 0,
    legacySeams: Number(w032Summary.legacySeams ?? 0),
    canonical499Seams: Number(w032Summary.canonical499Seams ?? 0),
    seam407To410Ratio:
      Number.isFinite(Number(w032Summary.seam407To410Ratio))
        ? Number(w032Summary.seam407To410Ratio)
        : null,
    w032ZonesWithinRunPixelStable:
      Number(w032Summary.withinRunPixelStable ?? 0),
    sourcePinCount: Array.isArray(sourcePins) ? sourcePins.length : 0,
    currentRecordMismatchCount:
      Number(environmentInstanceReconciliation?.mismatchCount ?? -1),
  };
  return {
    schema: RF_W070_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W070_WORK_ITEM,
    issue: RF_W070_ISSUE,
    round: RF_W070_ROUND,
    generatedAt,
    status: 'FAIL',
    evidenceGrade: RF_W070_EVIDENCE_GRADE,
    statusReason:
      '已完成 17 个 Active Zone 的建筑接地/重叠归集、截图点精确三角面归因、'
      + '地图坐标平移与 Y-down 方向闭环及接缝边界复核；仍缺原版同机位/'
      + 'D3D8/场景碰撞运行态证据，因此不授权修改任何建筑或桥的坐标、缩放、'
      + '材质、隐藏状态或碰撞。',
    productChangesApplied: RF_W070_PRODUCT_CHANGES_APPLIED,
    failureCodes: [...RF_W070_FAILURE_CODES],
    evidenceBoundary: {
      staticAndExistingRuntimeEvidenceOnly: true,
      originalClientExecuted: false,
      originalParityClaimed: false,
      runtimeChiralityClaimed: false,
      bridgeSemanticsClosed: false,
      productMutationAuthorized: false,
      currentProductPassed: false,
    },
    failureFallback: { ...RF_W070_FAILURE_FALLBACK },
    originalLocator: RF_W070_ORIGINAL_LOCATOR,
    implementationRequirements: [
      '建筑/桥保留 TOB transformA/transformB/elevation 源高程权威语义；'
        + '不得用 terrain sampler 重锚或用观感 Y offset 掩盖穿模。',
      '地图保持 legacy 全局 bounds 减去父区 worldBounds 原点后的本地矩形，'
        + '并保持 world-y-down、源图像未镜像和箭头 atan2(x,-y) 合同。',
      '截图像素、世界坐标、地形高度、实例三角面、W057 候选和源高程必须可'
        + '逐项复算；缺失项不得静默通过。',
      '任何修复须先给原版同机位/深度/场景碰撞或等价 A 级证据，再映射产品或'
        + '版本；本轮产品零改动。',
    ],
    acceptanceVectors: RF_W070_ACCEPTANCE_VECTORS,
    runtime: runtime ?? null,
    sourcePins,
    externalScreenshotEvidence,
    summary,
    reconciliation,
    environmentInstanceReconciliation,
    screenshotIncident,
    spawnSweep,
    mapAlignment,
    seamAudit,
    zones: zoneList,
    offenderClusters,
    bridgeCandidates,
    topGroundingCandidates,
    unresolvedRows,
  };
}

export function validateRfW070Report(report) {
  const failures = [];
  const fail = (message) => failures.push(message);
  const sameKeys = (value, expected) => (
    Boolean(value)
    && typeof value === 'object'
    && JSON.stringify(Object.keys(value).sort())
      === JSON.stringify([...expected].sort())
  );
  if (report?.schema !== RF_W070_SCHEMA) fail('schema');
  if (report?.schemaVersion !== 1) fail('schemaVersion');
  if (report?.workItem !== RF_W070_WORK_ITEM) fail('workItem');
  if (report?.issue !== RF_W070_ISSUE) fail('issue');
  if (report?.round !== RF_W070_ROUND) fail('round');
  if (report?.status !== 'FAIL') fail('status');
  if (report?.evidenceGrade !== RF_W070_EVIDENCE_GRADE) fail('evidenceGrade');
  if (report?.productChangesApplied !== false) fail('productChangesApplied');
  const evidenceBoundary = report?.evidenceBoundary ?? {};
  if (evidenceBoundary.staticAndExistingRuntimeEvidenceOnly !== true) {
    fail('evidenceBoundary.staticAndExistingRuntimeEvidenceOnly');
  }
  if (evidenceBoundary.originalClientExecuted !== false) {
    fail('evidenceBoundary.originalClientExecuted');
  }
  if (evidenceBoundary.originalParityClaimed !== false) {
    fail('evidenceBoundary.originalParityClaimed');
  }
  if (evidenceBoundary.runtimeChiralityClaimed !== false) {
    fail('evidenceBoundary.runtimeChiralityClaimed');
  }
  if (evidenceBoundary.bridgeSemanticsClosed !== false) {
    fail('evidenceBoundary.bridgeSemanticsClosed');
  }
  if (evidenceBoundary.productMutationAuthorized !== false) {
    fail('evidenceBoundary.productMutationAuthorized');
  }
  if (evidenceBoundary.currentProductPassed !== false) {
    fail('evidenceBoundary.currentProductPassed');
  }
  if (report?.failureFallback?.productMutationAllowed !== false) {
    fail('failureFallback.productMutationAllowed');
  }
  if (
    JSON.stringify(report?.failureCodes) !== JSON.stringify(RF_W070_FAILURE_CODES)
  ) {
    fail('failureCodes');
  }
  if ((report?.acceptanceVectors?.length ?? 0) !== 5) {
    fail('acceptanceVectors');
  }
  const summary = report?.summary ?? {};
  if (summary.activeZonesExpected !== 17) fail('summary.activeZonesExpected');
  if (summary.activeZonesEvaluated !== 17) fail('summary.activeZonesEvaluated');
  if (summary.outdoorZones !== 6) fail('summary.outdoorZones');
  if (summary.interiorZones !== 11) fail('summary.interiorZones');
  if (summary.w057PassedZones !== 4) fail('summary.w057PassedZones');
  if (summary.w057FailedZones !== 13) fail('summary.w057FailedZones');
  if (summary.outdoorInstances !== 1098) fail('summary.outdoorInstances');
  if (summary.groundingCandidates !== 1154) {
    fail('summary.groundingCandidates');
  }
  if (summary.supportFloatingCandidates !== 290) {
    fail('summary.supportFloatingCandidates');
  }
  if (summary.terrainPenetrationCandidates !== 848) {
    fail('summary.terrainPenetrationCandidates');
  }
  if (summary.unevenSupportCandidates !== 47) {
    fail('summary.unevenSupportCandidates');
  }
  if (summary.overlapCandidates !== 3369) fail('summary.overlapCandidates');
  if (summary.bridgeCandidates !== 52) fail('summary.bridgeCandidates');
  if (summary.unresolvedCount !== 5) fail('summary.unresolvedCount');
  if (summary.screenshotPointHits !== 1) fail('summary.screenshotPointHits');
  if (summary.spawnPointsScanned !== 6) fail('summary.spawnPointsScanned');
  if (summary.spawnHits !== 2) fail('summary.spawnHits');
  if (summary.outdoorMapWorlds !== 6) fail('summary.outdoorMapWorlds');
  if (summary.mapLayerEntriesValidated !== 31) {
    fail('summary.mapLayerEntriesValidated');
  }
  if (summary.uniqueOrientationMaps !== 30) {
    fail('summary.uniqueOrientationMaps');
  }
  if (summary.villageAnchorsValidated !== 3) {
    fail('summary.villageAnchorsValidated');
  }
  if (summary.w032ZonesWithinRunPixelStable !== 17) {
    fail('summary.w032ZonesWithinRunPixelStable');
  }
  if (
    JSON.stringify(summary.terrainMissingZones) !==
    JSON.stringify(['120', '220', '320', '520'])
  ) {
    fail('summary.terrainMissingZones');
  }
  if (summary.currentRecordMismatchCount !== 0) {
    fail('summary.currentRecordMismatchCount');
  }
  if (summary.sourcePinCount !== 7) fail('summary.sourcePinCount');
  const zoneRows = Array.isArray(report?.zones) ? report.zones : [];
  const zoneIds = zoneRows.map((zone) => zone.zoneId);
  if (
    zoneIds.length !== 17
    || new Set(zoneIds).size !== 17
    || RF_W070_ACTIVE_ZONE_IDS.some((zoneId) => !zoneIds.includes(zoneId))
  ) {
    fail('zones.activeSet');
  }
  const missingTerrainSet = new Set(['120', '220', '320', '520']);
  let zoneOutdoorInstances = 0;
  let zoneW057Passed = 0;
  let zoneW057Failed = 0;
  for (const zoneRow of zoneRows) {
    const zoneId = String(zoneRow?.zoneId ?? 'unknown');
    const isOutdoor = RF_W070_OUTDOOR_ZONE_IDS.includes(zoneId);
    if (zoneRow?.kind !== (isOutdoor ? 'outdoor' : 'interior')) {
      fail(`zones.kind:${zoneId}`);
    }
    if (zoneRow?.terrain?.present !== !missingTerrainSet.has(zoneId)) {
      fail(`zones.terrain:${zoneId}`);
    }
    if (zoneRow?.w057?.status === 'PASS') {
      zoneW057Passed += 1;
    } else if (zoneRow?.w057?.status === 'FAIL') {
      zoneW057Failed += 1;
    } else {
      fail(`zones.w057.status:${zoneId}`);
    }
    if (isOutdoor) {
      const count = Number(zoneRow?.scene?.environmentInstances);
      if (!Number.isInteger(count) || count < 0) {
        fail(`zones.instances:${zoneId}`);
      } else {
        zoneOutdoorInstances += count;
      }
    }
  }
  if (zoneOutdoorInstances !== 1098) fail('zones.outdoorInstances');
  if (zoneW057Passed !== 4) fail('zones.w057Passed');
  if (zoneW057Failed !== 13) fail('zones.w057Failed');
  const incident = report?.screenshotIncident;
  if (incident?.point?.zoneId !== RF_W070_SCREENSHOT_POINT.zoneId) {
    fail('screenshotIncident.point.zoneId');
  }
  if (incident?.point?.x !== RF_W070_SCREENSHOT_POINT.x) {
    fail('screenshotIncident.point.x');
  }
  if (incident?.point?.y !== RF_W070_SCREENSHOT_POINT.y) {
    fail('screenshotIncident.point.y');
  }
  if (Math.abs(Number(incident?.terrainZ) - 81.3136) > 0.001) {
    fail('screenshotIncident.terrainZ');
  }
  if (incident?.rayScan?.hits?.length !== 1) {
    fail('screenshotIncident.hits');
  }
  if (incident?.rayScan?.point?.x !== RF_W070_SCREENSHOT_POINT.x) {
    fail('screenshotIncident.rayScan.point.x');
  }
  if (incident?.rayScan?.point?.y !== RF_W070_SCREENSHOT_POINT.y) {
    fail('screenshotIncident.rayScan.point.y');
  }
  const hit = incident?.rayScan?.hits?.[0];
  if (hit?.instanceId !== '299:z201:456') {
    fail('screenshotIncident.hit.instanceId');
  }
  if (hit?.assetId !== 'building-es-bridge02') {
    fail('screenshotIncident.hit.assetId');
  }
  if (hit?.primitiveId !== 'c00-l0-p0004') {
    fail('screenshotIncident.hit.primitiveId');
  }
  if (hit?.sourceZoneId !== 201) {
    fail('screenshotIncident.hit.sourceZoneId');
  }
  if (hit?.materialId !== 'mat-0004') {
    fail('screenshotIncident.hit.materialId');
  }
  if (Math.abs(Number(hit?.heightWorld) - 86.7992) > 0.001) {
    fail('screenshotIncident.hit.heightWorld');
  }
  if (Math.abs(Number(hit?.clearanceMeters) - 5.4856) > 0.001) {
    fail('screenshotIncident.hit.clearanceMeters');
  }
  if (
    Math.abs(
      Number(hit?.heightWorld)
      - Number(incident?.terrainZ)
      - Number(hit?.clearanceMeters),
    ) > 0.001
  ) {
    fail('screenshotIncident.hit.clearanceArithmetic');
  }
  if (Math.abs(Number(hit?.elevationWorld) - 40.5039) > 0.0001) {
    fail('screenshotIncident.hit.elevationWorld');
  }
  if (hit?.textureId !== 'es_bridge02_03') {
    fail('screenshotIncident.hit.textureId');
  }
  if (hit?.classification !== 'overhead-within-10m') {
    fail('screenshotIncident.hit.classification');
  }
  if (Math.abs(Number(hit?.barycentric?.[0]) - 0.377292) > 1e-6) {
    fail('screenshotIncident.hit.barycentric');
  }
  if (Math.abs(Number(hit?.barycentric?.[1]) - 0.121558) > 1e-6) {
    fail('screenshotIncident.hit.barycentric[1]');
  }
  if (Math.abs(Number(hit?.barycentric?.[2]) - 0.50115) > 1e-6) {
    fail('screenshotIncident.hit.barycentric[2]');
  }
  const barycentricSum = (hit?.barycentric ?? [])
    .reduce((total, value) => total + Number(value), 0);
  if (Math.abs(barycentricSum - 1) > 1e-5) {
    fail('screenshotIncident.hit.barycentricSum');
  }
  if (incident?.classification?.confirmedCurrentWebRayHit !== true) {
    fail('screenshotIncident.classification.confirmedCurrentWebRayHit');
  }
  if (incident?.classification?.confirmedOriginalDefect !== false) {
    fail('screenshotIncident.classification.confirmedOriginalDefect');
  }
  if (incident?.classification?.productFixAuthorized !== false) {
    fail('screenshotIncident.classification.productFixAuthorized');
  }
  if (incident?.classification?.sourceElevationPreserved !== true) {
    fail('screenshotIncident.classification.sourceElevationPreserved');
  }
  if (incident?.classification?.originalRuntimeVisualEvidence !== false) {
    fail('screenshotIncident.classification.originalRuntimeVisualEvidence');
  }
  if (incident?.w057CandidateMatched !== true) {
    fail('screenshotIncident.w057CandidateMatched');
  }
  const spawnSweep = report?.spawnSweep ?? {};
  const spawnRows = report?.spawnSweep?.rows ?? [];
  if (
    spawnRows.length !== 6
    || JSON.stringify(spawnRows.map((row) => row?.zoneId))
      !== JSON.stringify(RF_W070_OUTDOOR_ZONE_IDS)
  ) {
    fail('spawnSweep.rows');
  }
  const expectedSpawnHitCounts = {
    199: 0,
    299: 2,
    399: 0,
    410: 0,
    499: 0,
    599: 0,
  };
  let spawnHitTotal = 0;
  let spawnAboveGroundTotal = 0;
  for (const row of spawnRows) {
    if (!row?.zoneId || !Array.isArray(row.hits)) {
      fail(`spawnSweep.invalid:${row?.zoneId ?? 'unknown'}`);
      continue;
    }
    if (row.hits.length !== expectedSpawnHitCounts[row.zoneId]) {
      fail(`spawnSweep.hit-count:${row.zoneId}`);
    }
    const aboveGroundHits = row.hits.filter(
      (candidate) => Number(candidate?.clearanceMeters) >= 0,
    ).length;
    spawnHitTotal += row.hits.length;
    spawnAboveGroundTotal += aboveGroundHits;
    if (row.aboveGroundHitCount !== aboveGroundHits) {
      fail(`spawnSweep.above-ground-count:${row.zoneId}`);
    }
    if (aboveGroundHits !== 0) {
      fail(`spawnSweep.above-ground-hit:${row.zoneId}`);
    }
    for (const candidate of row.hits) {
      if (
        !Number.isFinite(Number(candidate?.heightWorld))
        || !Number.isFinite(Number(row?.terrainZ))
        || !Number.isFinite(Number(candidate?.clearanceMeters))
        || Math.abs(
          Number(candidate.heightWorld)
          - Number(row.terrainZ)
          - Number(candidate.clearanceMeters),
        ) > 0.002
      ) {
        fail(`spawnSweep.hit-arithmetic:${row.zoneId}`);
      }
      if (candidate?.classification !== 'below-terrain') {
        fail(`spawnSweep.hit-classification:${row.zoneId}`);
      }
    }
  }
  if (spawnSweep.zoneCount !== 6) fail('spawnSweep.zoneCount');
  if (spawnSweep.hitCount !== 2 || spawnHitTotal !== 2) {
    fail('spawnSweep.hitCount');
  }
  if (spawnSweep.aboveGroundHitCount !== 0 || spawnAboveGroundTotal !== 0) {
    fail('spawnSweep.aboveGroundHitCount');
  }
  const mapAlignment = report?.mapAlignment ?? {};
  const outdoorWorlds = report?.mapAlignment?.outdoorWorlds ?? [];
  if (outdoorWorlds.length !== 6) fail('mapAlignment.outdoorWorlds');
  const mapChecks = report?.mapAlignment?.checks ?? {};
  if (!sameKeys(mapChecks, RF_W070_MAP_ALIGNMENT_CHECK_KEYS)) {
    fail('mapAlignment.checks.keys');
  }
  for (const key of RF_W070_MAP_ALIGNMENT_CHECK_KEYS) {
    if (mapChecks[key] !== true) fail(`mapAlignment.checks.${key}`);
  }
  let validatedMapLayers = 0;
  for (let index = 0; index < outdoorWorlds.length; index += 1) {
    const world = outdoorWorlds[index];
    const expectedZoneId = RF_W070_OUTDOOR_ZONE_IDS[index];
    const prefix = `mapAlignment.outdoorWorlds.${expectedZoneId}`;
    if (world?.zoneId !== expectedZoneId) {
      fail(`${prefix}.zoneId`);
    }
    if (!sameKeys(world?.checks, RF_W070_MAP_WORLD_CHECK_KEYS)) {
      fail(`${prefix}.checks.keys`);
    }
    for (const key of RF_W070_MAP_WORLD_CHECK_KEYS) {
      if (world?.checks?.[key] !== true) fail(`${prefix}.checks.${key}`);
    }
    const runtimeLayerCount = Number(world?.runtimeLayerCount);
    if (
      !Number.isInteger(runtimeLayerCount)
      || runtimeLayerCount < 1
      || world?.layers?.length !== runtimeLayerCount
    ) {
      fail(`${prefix}.layers`);
    }
    if (
      Number(world?.originalAuthorityLayerCount)
      + Number(world?.sharedCanonicalExtraLayerCount)
      !== runtimeLayerCount
    ) {
      fail(`${prefix}.layerAuthoritySplit`);
    }
    for (const layer of world?.layers ?? []) {
      validatedMapLayers += 1;
      if (!sameKeys(layer?.checks, RF_W070_MAP_LAYER_CHECK_KEYS)) {
        fail(`${prefix}.layer.${layer?.layerId}.checks.keys`);
      }
      for (const key of RF_W070_MAP_LAYER_CHECK_KEYS) {
        if (layer?.checks?.[key] !== true) {
          fail(`${prefix}.layer.${layer?.layerId}.checks.${key}`);
        }
      }
    }
  }
  if (validatedMapLayers !== 31) fail('mapAlignment.validatedLayers');
  if (
    mapAlignment.summary?.outdoorWorlds !== 6
    || mapAlignment.summary?.mapLayerEntriesValidated !== 31
    || mapAlignment.summary?.originalAuthorityLayerCount !== 30
    || mapAlignment.summary?.sharedCanonicalExtraLayerCount !== 1
    || mapAlignment.summary?.sourceAuthorityMatchedLayerCount !== 31
  ) {
    fail('mapAlignment.summary');
  }
  const zone499Map = outdoorWorlds.find((world) => world.zoneId === '499');
  if (
    zone499Map?.runtimeLayerCount !== 11
    || zone499Map?.originalAuthorityLayerCount !== 10
    || zone499Map?.sharedCanonicalExtraLayerCount !== 1
    || zone499Map?.composition !== 'canonical'
  ) {
    fail('mapAlignment.zone499Layers');
  }
  const villageAnchors = mapAlignment.villageAnchors ?? [];
  if (
    villageAnchors.length !== 3
    || JSON.stringify(villageAnchors.map((anchor) => anchor.sourceZoneId))
      !== JSON.stringify(['101', '201', '301'])
  ) {
    fail('mapAlignment.villageAnchors');
  }
  const villageCheckKeys = [
    'orientationReportAnchorPass',
    'spawnMatchesTranslatedLegacy',
    'portalMatchesTranslatedLegacy',
  ];
  for (const anchor of villageAnchors) {
    if (anchor?.pass !== true) {
      fail(`mapAlignment.villageAnchors.pass:${anchor?.sourceZoneId}`);
    }
    if (!sameKeys(anchor?.checks, villageCheckKeys)) {
      fail(`mapAlignment.villageAnchors.checks.keys:${anchor?.sourceZoneId}`);
    }
    for (const key of villageCheckKeys) {
      if (anchor?.checks?.[key] !== true) {
        fail(
          `mapAlignment.villageAnchors.checks.${key}:${anchor?.sourceZoneId}`,
        );
      }
    }
  }
  if (report?.mapAlignment?.expectedOrientation !== 'world-y-down') {
    fail('mapAlignment.expectedOrientation');
  }
  const projection = report?.mapAlignment?.screenshotPointProjection;
  if (projection?.layerId !== '201') {
    fail('mapAlignment.screenshotPointProjection.layerId');
  }
  if (projection?.projection?.inside !== true) {
    fail('mapAlignment.screenshotPointProjection.inside');
  }
  if (projection?.projection?.pixel?.x !== 724) {
    fail('mapAlignment.screenshotPointProjection.pixel.x');
  }
  if (projection?.projection?.pixel?.y !== 345) {
    fail('mapAlignment.screenshotPointProjection.pixel.y');
  }
  if (
    projection?.mirrorNegatives?.horizontal?.pixel?.x !== 299
    || projection?.mirrorNegatives?.horizontal?.pixel?.y !== 345
    || projection?.mirrorNegatives?.horizontal?.rejected !== true
  ) {
    fail('mapAlignment.screenshotPointProjection.mirrorNegatives.horizontal');
  }
  if (
    projection?.mirrorNegatives?.vertical?.pixel?.x !== 724
    || projection?.mirrorNegatives?.vertical?.pixel?.y !== 678
    || projection?.mirrorNegatives?.vertical?.rejected !== true
  ) {
    fail('mapAlignment.screenshotPointProjection.mirrorNegatives.vertical');
  }
  const arrowCases = report?.mapAlignment?.arrowContract?.cases ?? [];
  if (
    report?.mapAlignment?.arrowContract?.passed !== true
    || arrowCases.length !== 4
    || JSON.stringify(arrowCases.map((entry) => entry.id))
      !== JSON.stringify(['E', 'S', 'W', 'N'])
    || arrowCases.some((entry) => entry.passed !== true)
  ) {
    fail('mapAlignment.arrowContract');
  }
  const environmentReconciliation =
    report?.environmentInstanceReconciliation ?? {};
  if (
    environmentReconciliation.schema
      !== 'gayax-rf-w070-environment-instance-reconciliation-v1'
    || environmentReconciliation.outdoorZoneCount !== 6
    || environmentReconciliation.currentInstances !== 1098
    || environmentReconciliation.recordedInstances !== 1098
    || environmentReconciliation.candidateReferencesChecked !== 883
    || environmentReconciliation.candidateReferenceMismatchCount !== 0
    || environmentReconciliation.mismatchCount !== 0
    || environmentReconciliation.rows?.length !== 6
  ) {
    fail('environmentInstanceReconciliation');
  }
  for (const row of environmentReconciliation.rows ?? []) {
    if (
      row?.mismatchCount !== 0
      || row?.classCountsMatch !== true
      || row?.zoneCandidateMismatchCount !== 0
      || row?.currentInstanceCount !== row?.recordedInstanceCount
    ) {
      fail(`environmentInstanceReconciliation.zone:${row?.zoneId}`);
    }
  }
  if (report?.seamAudit?.summary?.canonical499Seams !== 32) {
    fail('seamAudit.canonical499Seams');
  }
  if (report?.seamAudit?.summary?.legacySeams !== 29) {
    fail('seamAudit.legacySeams');
  }
  if (report?.seamAudit?.summary?.e140Closed !== false) {
    fail('seamAudit.summary.e140Closed');
  }
  if (report?.seamAudit?.summary?.allChecksPassed !== true) {
    fail('seamAudit.summary.allChecksPassed');
  }
  if (report?.seamAudit?.summary?.diagnosticsClean !== true) {
    fail('seamAudit.summary.diagnosticsClean');
  }
  if (
    Math.abs(
      Number(report?.seamAudit?.summary?.seam407To410Ratio) - 2.35,
    ) > 0.001
  ) {
    fail('seamAudit.seam407To410Ratio');
  }
  if (
    report?.seamAudit?.summary?.zones !== 17
    || report?.seamAudit?.summary?.screenshots !== 17
    || report?.seamAudit?.summary?.withinRunPixelStable !== 17
    || report?.seamAudit?.summary?.mapSeamQaStatus !== 'pass'
    || report?.seamAudit?.summary?.mapSeamQaSeamCount !== 29
    || report?.seamAudit?.summary?.shaderChecksPassed !== 10
    || report?.seamAudit?.summary?.shaderChecksTotal !== 10
    || report?.seamAudit?.summary?.screenshotSamplesPassed !== 4
    || report?.seamAudit?.summary?.screenshotSamplesTotal !== 4
  ) {
    fail('seamAudit.summary.counts');
  }
  const seamChecks = report?.seamAudit?.checks ?? {};
  for (const key of [
    'w032SummaryFrozen',
    'mapSeamQaPassed',
    'allShaderChecksPassed',
    'allScreenshotSamplesPassed',
    'e183RatioMatches',
  ]) {
    if (seamChecks[key] !== true) fail(`seamAudit.checks.${key}`);
  }
  if (seamChecks.canonical499RuntimeClosed !== false) {
    fail('seamAudit.checks.canonical499RuntimeClosed');
  }
  const canonical499AuthorityMismatch =
    report?.seamAudit?.canonical499AuthorityMismatch ?? {};
  if (
    canonical499AuthorityMismatch.mismatch !== true
    || canonical499AuthorityMismatch.runtimeLayerCount !== 11
    || canonical499AuthorityMismatch.runtimeComposition !== 'canonical'
    || canonical499AuthorityMismatch.runtimeRendererActivated !== true
    || canonical499AuthorityMismatch.authorityRawRendererLayerCount !== 10
    || canonical499AuthorityMismatch.authorityCanonicalLayerCount !== 11
    || canonical499AuthorityMismatch.authorityRendererActivated !== false
  ) {
    fail('seamAudit.canonical499AuthorityMismatch');
  }
  const sourcePins = Array.isArray(report?.sourcePins)
    ? report.sourcePins
    : [];
  if (
    sourcePins.length !== 7
    || new Set(sourcePins.map((pin) => pin?.key)).size !== 7
  ) {
    fail('sourcePins.count');
  }
  for (const pin of sourcePins) {
    if (
      !RF_W070_SOURCE_PIN_KEYS.includes(pin?.key)
      || !pin?.path
      || !Number.isInteger(pin?.bytes)
      || pin.bytes < 0
      || !/^[a-f0-9]{64}$/.test(String(pin?.sha256 ?? ''))
    ) {
      fail(`sourcePins.invalid:${pin?.path ?? 'unknown'}`);
    }
  }
  const runtime = report?.runtime ?? {};
  if (
    runtime.readOnly !== true
    || runtime.networkUsed !== false
    || runtime.gitWritePerformed !== false
    || runtime.databaseAccess !== false
    || runtime.originalClientExecuted !== false
    || runtime.productChangesApplied !== false
    || runtime.script !== 'gayax-web/scripts/qa-rf-w070-map-grounding-orientation.mjs'
  ) {
    fail('runtime.boundary');
  }
  return { valid: failures.length === 0, failures };
}

function markdownCell(value) {
  return String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');
}

export function renderRfW070Markdown(report) {
  const summary = report.summary;
  const hit = report.screenshotIncident.rayScan.hits[0];
  const lines = [
    `# ${report.workItem} 地图/地形/建筑接地与方向接缝 QA（round ${report.round}）`,
    '',
    `- 状态：\`${report.status}\`；证据等级：\`${report.evidenceGrade}\`；`
      + `Issue：\`${report.issue}\``,
    `- 产品改动：\`${report.productChangesApplied}\`；地图方向：`
      + `\`${report.mapAlignment.expectedOrientation}\``,
    `- 边界：本报告证明当前实现与既有证据的可复算关系，不宣称原版 1:1 或全部穿模已修复。`,
    `- 结论：${report.statusReason}`,
    '',
    '## 原版定位、实现要求与回退',
    '',
    `- 原版客户端：\`${report.originalLocator.clientBinary}\``,
    `- 客户端 SHA-256：\`${report.originalLocator.clientBinarySha256}\``,
    `- 未闭合边界：${report.originalLocator.unresolved}`,
    `- 失败回退：\`${report.failureFallback.mode}\`；`
      + `onMissingInput=${report.failureFallback.onMissingInput}`,
    '',
    '### 原版函数定位',
    '',
    '| 函数 | 作用 |',
    '| --- | --- |',
    ...report.originalLocator.functions.map(
      (entry) => `| \`${entry.name}\` | ${markdownCell(entry.role)} |`,
    ),
    '',
    '### 实现要求',
    '',
    ...report.implementationRequirements.map((requirement) => (
      `- ${requirement}`
    )),
    '',
    '## 汇总',
    '',
    '| 指标 | 值 |',
    '| --- | ---: |',
    `| Active Zone | ${summary.activeZonesEvaluated}/${summary.activeZonesExpected} |`,
    `| 室外 / 室内 | ${summary.outdoorZones} / ${summary.interiorZones} |`,
    `| W057 PASS / FAIL | ${summary.w057PassedZones} / ${summary.w057FailedZones} |`,
    `| 室外环境实例 | ${summary.outdoorInstances} |`,
    `| 接地 / 重叠候选 | ${summary.groundingCandidates} / ${summary.overlapCandidates} |`,
    `| 桥候选 / unresolved | ${summary.bridgeCandidates} / ${summary.unresolvedCount} |`,
    `| 缺权威地形 Zone | ${summary.terrainMissingZones.join(', ')} |`,
    `| 截图点三角命中 / 室外 spawn 命中 | ${summary.screenshotPointHits} / ${summary.spawnHits} |`,
    `| 地图图层条目 / 唯一方向图 | ${summary.mapLayerEntriesValidated} / ${summary.uniqueOrientationMaps} |`,
    `| legacy / canonical499 seams | ${summary.legacySeams} / ${summary.canonical499Seams} |`,
    `| 407/410 ratio | ${summary.seam407To410Ratio} |`,
    `| offender cluster 数 | ${report.offenderClusters.length} |`,
    `| 当前实例引用 mismatch | ${summary.currentRecordMismatchCount} |`,
    '',
    '## 用户截图点归因',
    '',
    `- Zone \`${report.screenshotIncident.point.zoneId}\`，坐标 `
      + `\`(${report.screenshotIncident.point.x}, ${report.screenshotIncident.point.y})\`；`
      + `权威地形 \`${report.screenshotIncident.terrainZ}m\`。`,
    `- 唯一垂直射线命中：\`${hit.instanceId}\` / \`${hit.assetId}\` / `
      + `\`${hit.primitiveId}\`，三角面高度 \`${hit.heightWorld}m\`，`
      + `相对地形净空 \`${hit.clearanceMeters}m\`。`,
    `- 命中实例源高程 \`${hit.elevationWorld}m\`，属于 W057 的桥结构候选；`
      + '桥面/桥墩/引桥语义与原版场景碰撞仍未闭合。',
    `- 当前截图点投影到 Zone 299 主地图 base201 像素 `
      + `\`(${report.mapAlignment.screenshotPointProjection.pixel.x}, `
      + `${report.mapAlignment.screenshotPointProjection.pixel.y})\`。`,
    '- 结论：确认当前 Web 的几何遮挡关系；缺少原版同机位/深度/场景碰撞证据，'
      + '本轮不调整建筑、桥、材质或碰撞。',
    '',
    '## 17 Active Zone 归集',
    '',
    '| Zone | 类型 | 地形 | W057 | 实例 | 接地候选 | 重叠候选 | unresolved | 主地图 |',
    '| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |',
  ];
  for (const zone of report.zones) {
    lines.push(
      `| ${zone.zoneId} ${markdownCell(zone.label)} | ${zone.kind} | `
        + `${zone.terrain.present ? '有' : '缺'} | ${zone.w057.status} | `
        + `${zone.scene.environmentInstances} | `
        + `${zone.w057.groundingCandidateCount} | `
        + `${zone.w057.overlapCandidateCount} | `
        + `${zone.w057.unresolvedCount} | ${markdownCell(zone.map.label)} |`,
    );
  }
  lines.push(
    '',
    '## 室外区主地图平移对齐',
    '',
    '| Zone | 运行时图层 | 覆盖率 | 源 bounds 平移相等 | 源图层权威匹配 |',
    '| --- | ---: | ---: | ---: | ---: |',
  );
  for (const world of report.mapAlignment.outdoorWorlds) {
    lines.push(
      `| ${world.zoneId} ${markdownCell(world.label)} | `
        + `${world.runtimeLayerCount} | ${world.coverageRatio ?? 'n/a'} | `
        + `${world.checks.allLayerSourceBoundsTranslated ? '是' : '否'} | `
        + `${world.checks.allRuntimeLayersMatchSourceAuthority ? '是' : '否'} |`,
    );
  }
  lines.push(
    '',
    '## 地图、方向与接缝结论',
    '',
    `- 6 个室外区共 ${summary.mapLayerEntriesValidated} 个运行时图层矩形，`
      + '全部等于原版 legacy bounds 减去父区 `worldBounds` 原点后的本地坐标。',
    `- ${summary.uniqueOrientationMaps} 张唯一原版底图与 3 个新手村锚点保持 `
      + '`world-y-down`；旧 `north-up`、水平镜像、垂直镜像均被负例断言拒绝。',
    '- 截图像素 `(724,345)` 与玩家世界坐标、地图层矩形和地形采样处于同一'
      + '坐标系；没有证据支持把地图整体翻转。',
    `- W032 运行态保持 legacy ${summary.legacySeams} seams / canonical 499 `
      + `${summary.canonical499Seams} seams，407/410 对比度候选 2.35；`
      + `${summary.w032ZonesWithinRunPixelStable}/17 Zone 同次截图稳定。`,
    '- 499 运行态已上传 11 层，但 `baseMapRenderAuthority` 仍声明 10 层且 '
      + '`rendererActivated=false`；E140/E183-R10 仍未闭合。',
    '',
    '## Spawn 垂直射线扫描',
    '',
    '| Zone | Spawn | 命中数 | 结论 |',
    '| --- | --- | ---: | --- |',
  );
  for (const row of report.spawnSweep.rows) {
    lines.push(
      `| ${row.zoneId} | \`(${row.point.x}, ${row.point.y})\` | `
        + `${row.hits.length} | ${markdownCell(row.summary)} |`,
    );
  }
  const spawnHitRows = report.spawnSweep.rows.filter(
    (row) => row.hits.length > 0,
  );
  if (spawnHitRows.length > 0) {
    lines.push(
      '',
      '### Spawn 命中明细',
      '',
      '| Zone | 实例 | 资产 | Primitive | 三角面高度 | 地形 | 净空 | 判定 |',
      '| --- | --- | --- | --- | ---: | ---: | ---: | --- |',
    );
    for (const row of spawnHitRows) {
      for (const spawnHit of row.hits) {
        lines.push(
          `| ${row.zoneId} | ${markdownCell(spawnHit.instanceId)} | `
            + `${markdownCell(spawnHit.assetId)} | `
            + `${markdownCell(spawnHit.primitiveId)} | `
            + `${spawnHit.heightWorld}m | ${row.terrainZ}m | `
            + `${spawnHit.clearanceMeters}m | `
            + `${markdownCell(spawnHit.classification)} |`,
        );
      }
    }
  }
  lines.push(
    '',
    '## 接地候选 offender clusters（前 20）',
    '',
    '| Zone | 域 | 资产 | Source Zone | 触发 | 数量 | 最大严重度 |',
    '| --- | --- | --- | ---: | --- | ---: | ---: |',
  );
  for (const cluster of report.offenderClusters.slice(0, 20)) {
    lines.push(
      `| ${cluster.zoneId} | ${cluster.domain} | `
        + `${markdownCell(cluster.scopeLabel ?? cluster.assetId ?? 'unknown')} | `
        + `${cluster.sourceZoneId ?? 'n/a'} | `
        + `${markdownCell(cluster.triggerCodes.join(', '))} | `
        + `${cluster.groundingCandidateCount} | `
        + `${cluster.maxSeverityMeters ?? 'n/a'} |`,
    );
  }
  lines.push(
    '',
    '## 桥候选清单',
    '',
    '| Zone | 实例 | 资产 | 源高程 | 最大穿地/浮空 | 净空/触发 |',
    '| --- | --- | --- | ---: | ---: | --- |',
  );
  for (const candidate of report.bridgeCandidates) {
    lines.push(
      `| ${candidate.zoneId} | ${markdownCell(candidate.instanceId)} | `
        + `${markdownCell(candidate.assetId)} | `
        + `${candidate.elevationWorld}m | `
        + `${candidate.severityMeters}m | `
        + `${markdownCell(candidate.triggerCodes.join(', '))} |`,
    );
  }
  lines.push(
    '',
    '## Unresolved 记录',
    '',
    '| Zone | 域 | 类型 | 记录 | 结论 |',
    '| --- | --- | --- | ---: | --- |',
  );
  for (const unresolved of report.unresolvedRows) {
    lines.push(
      `| ${unresolved.zoneId} | ${unresolved.domain} | `
        + `${markdownCell(unresolved.kind)} | `
        + `${unresolved.recordIndex} | 保持 unresolved / fail-closed |`,
    );
  }
  lines.push(
    '',
    '## 可执行验收向量',
    '',
  );
  for (const vector of report.acceptanceVectors) {
    lines.push(
      `### ${vector.id} · ${vector.title}`,
      '',
      ...vector.assertions.map((assertion) => `- ${assertion}`),
      '',
    );
  }
  lines.push(
    '## 源证据 Pin',
    '',
    '| 路径 | 字节 | SHA-256 |',
    '| --- | ---: | --- |',
    ...report.sourcePins.map(
      (pin) => `| \`${pin.path}\` | ${pin.bytes} | \`${pin.sha256}\` |`,
    ),
  );
  return `${lines.join('\n').trimEnd()}\n`;
}

export function buildRfW070Manifest({ files, generatedAt }) {
  const entries = Object.entries(files)
    .map(([name, buffer]) => ({
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  return {
    schema: RF_W070_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W070_WORK_ITEM,
    generatedAt,
    files: entries,
  };
}
