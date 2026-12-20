import {
  overlapMetrics,
  normalizeHorizontalRect,
} from './water-placement.js';
import { transformPoint } from './nif-format.js';

export const WATER_QA_SCHEMA = 'gayax-water-world-qa-v1';

export const WATER_QA_THRESHOLDS = Object.freeze({
  weldPrecision: 1000,
  horizontalSurfaceMinNormalZ: 0.7,
  slopedSurfaceMinNormalZ: 0.35,
  terrainHeightTolerance: 2,
  heightDiscontinuityTolerance: 2,
  edgeContactHorizontalTolerance: 1.25,
  edgeContactVerticalTolerance: 2,
  objectOverlapTolerance: 0.5,
  bridgeSubmergedTolerance: 0.5,
  steepBoundarySlope: 10,
  spatialCellSize: 64,
  maxFailureSamplesPerCategory: 40,
  maxWarningSamplesPerCategory: 40,
  maxExceptionSamplesPerCategory: 80,
});

const RUNTIME_CONTRACT_PATTERNS = Object.freeze({
  serverRoute: /\/api\/water-assets(?:\/|['"`])|waterAssetSummary\s*\(/,
  serverImport: /from\s+['"][^'"]*water-assets\.js['"]/,
  worldPayload: /(?:waterScene|waterZone|waterAssets|waterPlacement|waterBodies)\s*:/,
  worldImport: /from\s+['"][^'"]*water-(?:assets|placement)\.js['"]/,
  rendererApi: /\/api\/water-assets|waterScene|waterPlacement|waterMesh|waterProgram|waterMaterial|drawWater|renderWater/i,
  clientFetch: /\/api\/water-assets|waterScene|waterPlacement|waterAssets/,
  realtimeWater: /waterBodies|waterEntities|waterHeight|swimming/i,
});

export function roundValue(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function stableCompare(left, right) {
  return String(left).localeCompare(String(right));
}

export function quantile(values, probability) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.max(
    0,
    Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * probability)),
  );
  return sorted[index];
}

export function summarizeDistribution(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return {
      count: 0,
      min: null,
      p01: null,
      p05: null,
      p25: null,
      p50: null,
      p75: null,
      p95: null,
      p99: null,
      max: null,
      mean: null,
    };
  }
  const sorted = [...values].sort((left, right) => left - right);
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  const at = (probability) => (
    sorted[Math.floor((sorted.length - 1) * probability)]
  );
  return {
    count: sorted.length,
    min: roundValue(sorted[0]),
    p01: roundValue(at(0.01)),
    p05: roundValue(at(0.05)),
    p25: roundValue(at(0.25)),
    p50: roundValue(at(0.5)),
    p75: roundValue(at(0.75)),
    p95: roundValue(at(0.95)),
    p99: roundValue(at(0.99)),
    max: roundValue(sorted.at(-1)),
    mean: roundValue(mean),
  };
}

function normalizedBounds(bounds) {
  if (!bounds) return null;
  const sourceMin = bounds.source?.min ?? bounds.min;
  const sourceMax = bounds.source?.max ?? bounds.max;
  const serverMin = bounds.serverWorld?.min;
  const serverMax = bounds.serverWorld?.max;
  const webglMin = bounds.webgl?.min;
  const webglMax = bounds.webgl?.max;
  if (
    !Array.isArray(sourceMin)
    || !Array.isArray(sourceMax)
    || !Array.isArray(serverMin)
    || !Array.isArray(serverMax)
    || !Array.isArray(webglMin)
    || !Array.isArray(webglMax)
  ) {
    return null;
  }
  return {
    source: { min: sourceMin.map(Number), max: sourceMax.map(Number) },
    serverWorld: { min: serverMin.map(Number), max: serverMax.map(Number) },
    webgl: { min: webglMin.map(Number), max: webglMax.map(Number) },
  };
}

function vectorDelta(left, right, componentIndex = null) {
  if (!Array.isArray(left) || !Array.isArray(right)) return Infinity;
  if (componentIndex !== null) {
    return Math.abs(left[componentIndex] - right[componentIndex]);
  }
  return left.reduce(
    (maximum, value, index) => Math.max(
      maximum,
      Math.abs(value - right[index]),
    ),
    0,
  );
}

export function validateWaterCoordinateBounds({
  nifId,
  sceneBounds,
  geometryBounds = null,
  worldScale = 0.05,
  tolerance = 0.002,
}) {
  const failures = [];
  const bounds = normalizedBounds(sceneBounds);
  if (!bounds) {
    return {
      nifId,
      passed: false,
      failures: [{
        code: 'BOUNDS_MISSING',
        nifId,
      }],
    };
  }

  const expectedServer = {
    min: bounds.source.min.map((value) => value * worldScale),
    max: bounds.source.max.map((value) => value * worldScale),
  };
  const expectedWebgl = {
    min: [
      expectedServer.min[0],
      expectedServer.min[2],
      expectedServer.min[1],
    ],
    max: [
      expectedServer.max[0],
      expectedServer.max[2],
      expectedServer.max[1],
    ],
  };

  const serverError = Math.max(
    vectorDelta(bounds.serverWorld.min, expectedServer.min),
    vectorDelta(bounds.serverWorld.max, expectedServer.max),
  );
  if (!(serverError <= tolerance)) {
    failures.push({
      code: 'SERVER_WORLD_SCALE_MISMATCH',
      nifId,
      maximumError: roundValue(serverError),
    });
  }

  const webglError = Math.max(
    vectorDelta(bounds.webgl.min, expectedWebgl.min),
    vectorDelta(bounds.webgl.max, expectedWebgl.max),
  );
  if (!(webglError <= tolerance)) {
    failures.push({
      code: 'WEBGL_AXIS_MISMATCH',
      nifId,
      maximumError: roundValue(webglError),
      expectedTransform: 'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
      observedWebgl: bounds.webgl,
    });
  }

  const plusYMatches = bounds.webgl.min[2] >= bounds.webgl.max[2] - tolerance
    ? false
    : bounds.webgl.min[2] === expectedServer.min[1]
      && bounds.webgl.max[2] === expectedServer.max[1];
  const mirroredWebglMatches = (
    Math.abs(bounds.webgl.min[2] + expectedServer.max[1]) <= tolerance
    && Math.abs(bounds.webgl.max[2] + expectedServer.min[1]) <= tolerance
  );
  if (mirroredWebglMatches && !plusYMatches) {
    failures.push({
      code: 'WEBGL_Y_SIGN_MIRRORED',
      nifId,
      expectedWebglZRange: [expectedServer.min[1], expectedServer.max[1]],
      observedWebglZRange: [bounds.webgl.min[2], bounds.webgl.max[2]],
    });
  }

  if (geometryBounds) {
    const geometryError = Math.max(
      vectorDelta(geometryBounds.min, bounds.source.min),
      vectorDelta(geometryBounds.max, bounds.source.max),
    );
    if (!(geometryError <= tolerance)) {
      failures.push({
        code: 'GEOMETRY_BOUNDS_MISMATCH',
        nifId,
        maximumError: roundValue(geometryError),
        metadataSourceBounds: bounds.source,
        geometryBounds: {
          min: geometryBounds.min.map((value) => roundValue(value, 4)),
          max: geometryBounds.max.map((value) => roundValue(value, 4)),
        },
      });
    }
  }

  return {
    nifId,
    passed: failures.length === 0,
    sourceBounds: bounds.source,
    serverWorldBounds: bounds.serverWorld,
    webglBounds: bounds.webgl,
    plusYConversion: plusYMatches,
    mirroredMinusYConversion: mirroredWebglMatches,
    maximumErrors: {
      serverWorld: roundValue(serverError),
      webgl: roundValue(webglError),
      geometry: geometryBounds
        ? roundValue(Math.max(
          vectorDelta(geometryBounds.min, bounds.source.min),
          vectorDelta(geometryBounds.max, bounds.source.max),
        ))
        : null,
    },
    failures,
  };
}

export function buildWaterSceneGeometry({
  shapes = [],
  worldScale = 0.05,
  originX = 0,
  originY = 0,
}) {
  const triangles = [];
  const sourceBounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  const shapeSummaries = [];
  let finiteVertexCount = 0;
  let meshShapeCount = 0;
  let particleShapeCount = 0;
  let skippedShapeCount = 0;
  let degenerateInputTriangleCount = 0;

  for (const shape of shapes) {
    const geometry = shape?.geometry;
    const positions = geometry?.positions ?? [];
    const matrix = shape?.worldMatrix;
    if (!positions.length || !Array.isArray(matrix) || matrix.length < 16) {
      skippedShapeCount += 1;
      continue;
    }
    const isParticle = Boolean(geometry.particleSystem);
    if (isParticle) {
      particleShapeCount += 1;
    } else if (geometry.indices?.length) {
      meshShapeCount += 1;
    }

    let shapeVertexCount = 0;
    for (let offset = 0; offset + 2 < positions.length; offset += 3) {
      const source = [
        Number(positions[offset]),
        Number(positions[offset + 1]),
        Number(positions[offset + 2]),
      ];
      if (!source.every(Number.isFinite)) continue;
      const world = transformPoint(matrix, source);
      if (!world.every(Number.isFinite)) continue;
      shapeVertexCount += 1;
      finiteVertexCount += 1;
      for (let axis = 0; axis < 3; axis += 1) {
        sourceBounds.min[axis] = Math.min(sourceBounds.min[axis], world[axis]);
        sourceBounds.max[axis] = Math.max(sourceBounds.max[axis], world[axis]);
      }
    }

    const indices = geometry.indices ?? [];
    if (!isParticle && indices.length > 0) {
      const toQaPoint = (vertexIndex) => {
        const offset = vertexIndex * 3;
        const world = transformPoint(matrix, [
          Number(positions[offset]),
          Number(positions[offset + 1]),
          Number(positions[offset + 2]),
        ]);
        return {
          x: world[0] * worldScale - originX,
          y: world[1] * worldScale - originY,
          z: world[2] * worldScale,
        };
      };
      let shapeTriangleCount = 0;
      for (let index = 0; index + 2 < indices.length; index += 3) {
        const triangle = {
          a: toQaPoint(indices[index]),
          b: toQaPoint(indices[index + 1]),
          c: toQaPoint(indices[index + 2]),
          blockIndex: shape.blockIndex ?? null,
          shapeName: shape.name ?? null,
        };
        const pointsFinite = [
          triangle.a,
          triangle.b,
          triangle.c,
        ].every((point) => (
          Number.isFinite(point.x)
          && Number.isFinite(point.y)
          && Number.isFinite(point.z)
        ));
        if (!pointsFinite) {
          degenerateInputTriangleCount += 1;
          continue;
        }
        triangles.push(triangle);
        shapeTriangleCount += 1;
      }
      shapeSummaries.push({
        blockIndex: shape.blockIndex ?? null,
        name: shape.name ?? null,
        vertexCount: shapeVertexCount,
        triangleCount: shapeTriangleCount,
        surfaceKind: 'mesh',
      });
    } else {
      shapeSummaries.push({
        blockIndex: shape.blockIndex ?? null,
        name: shape.name ?? null,
        vertexCount: shapeVertexCount,
        triangleCount: 0,
        surfaceKind: isParticle ? 'particle' : 'empty',
      });
    }
  }

  const hasBounds = finiteVertexCount > 0;
  return {
    triangles,
    bounds: hasBounds
      ? {
        min: sourceBounds.min,
        max: sourceBounds.max,
      }
      : null,
    shapeCount: shapes.length,
    meshShapeCount,
    particleShapeCount,
    skippedShapeCount,
    finiteVertexCount,
    triangleCount: triangles.length,
    degenerateInputTriangleCount,
    shapeSummaries,
  };
}

export function auditModernZoneJoin({
  placementPlan,
  expectedFamilyCounts = Object.freeze({
    1: 5,
    2: 5,
    3: 5,
    4: 8,
    5: 4,
  }),
  evidenceGradeByZone = Object.freeze({
    199: 'B',
    299: 'B',
    399: 'B',
    410: 'C',
    499: 'B',
    599: 'B',
  }),
}) {
  const failures = [];
  const warnings = [];
  const families = (placementPlan?.families ?? []).map((family) => {
    const expected = expectedFamilyCounts[family.loaderFamily];
    const passed = Array.isArray(family.nifIds)
      && family.nifIds.length === expected;
    if (!passed) {
      failures.push({
        code: 'LOADER_FAMILY_COUNT_MISMATCH',
        loaderFamily: family.loaderFamily,
        expected,
        actual: family.nifIds?.length ?? 0,
      });
    }
    return {
      loaderFamily: family.loaderFamily,
      expectedNifCount: expected,
      actualNifCount: family.nifIds?.length ?? 0,
      passed,
      nifIds: family.nifIds ?? [],
    };
  });

  const modernZones = (placementPlan?.modernZones ?? []).map((zone) => {
    const zoneId = String(zone.modernZoneId);
    const expectedEvidence = evidenceGradeByZone[zoneId] ?? 'C';
    const assetChecks = (zone.assets ?? []).map((asset) => {
      const assetFailures = [];
      const source = asset.bounds?.serverWorld;
      const rect = source
        ? normalizeHorizontalRect({
          minX: source.min[0],
          minY: source.min[1],
          maxX: source.max[0],
          maxY: source.max[1],
        })
        : null;
      if (!rect) {
        assetFailures.push({
          code: 'ASSET_WORLD_BOUNDS_MISSING',
          nifId: asset.nifId,
        });
      }

      const plusMetrics = rect
        ? overlapMetrics(rect, zone.bounds)
        : null;
      const mirroredRect = rect
        ? normalizeHorizontalRect({
          minX: rect.minX,
          minY: -rect.maxY,
          maxX: rect.maxX,
          maxY: -rect.minY,
        })
        : null;
      const mirroredMetrics = mirroredRect
        ? overlapMetrics(mirroredRect, zone.bounds)
        : null;
      const localBounds = source
        ? {
          minX: roundValue(source.min[0] - zone.bounds.minX),
          maxX: roundValue(source.max[0] - zone.bounds.minX),
          minZ: roundValue(source.min[1] - zone.bounds.minY),
          maxZ: roundValue(source.max[1] - zone.bounds.minY),
          minY: roundValue(source.min[2]),
          maxY: roundValue(source.max[2]),
        }
        : null;

      if (expectedEvidence === 'B' && plusMetrics) {
        if (plusMetrics.bboxContainment < 0.8) {
          assetFailures.push({
            code: 'MODERN_ZONE_CONTAINMENT_LOW',
            nifId: asset.nifId,
            bboxContainment: plusMetrics.bboxContainment,
          });
        }
        if (!(plusMetrics.bboxContainment > mirroredMetrics.bboxContainment + 0.05)) {
          assetFailures.push({
            code: 'ORIENTATION_PLUS_Y_NOT_DISTINGUISHED',
            nifId: asset.nifId,
            plusYContainment: plusMetrics.bboxContainment,
            minusYContainment: mirroredMetrics.bboxContainment,
          });
        }
      }

      if (
        expectedEvidence === 'B'
        && plusMetrics
        && plusMetrics.bboxContainment < 0.999999
      ) {
        warnings.push({
          code: 'PARTIAL_MODERN_ZONE_EXTENSION',
          modernZoneId: Number(zone.modernZoneId),
          nifId: asset.nifId,
          evidenceGrade: expectedEvidence,
          bboxContainment: plusMetrics.bboxContainment,
          outsideArea: roundValue(
            Math.max(
              0,
              (source.max[0] - source.min[0]) * (source.max[1] - source.min[1])
                - plusMetrics.overlapArea,
            ),
          ),
        });
      }

      failures.push(...assetFailures.map((failure) => ({
        ...failure,
        modernZoneId: Number(zone.modernZoneId),
      })));
      return {
        nifId: asset.nifId,
        passed: assetFailures.length === 0,
        plusYContainment: plusMetrics?.bboxContainment ?? null,
        minusYContainment: mirroredMetrics?.bboxContainment ?? null,
        mirroredOverlapArea: mirroredMetrics?.overlapArea ?? null,
        localBounds,
        failures: assetFailures,
      };
    });

    if (zone.evidenceGrade !== expectedEvidence) {
      warnings.push({
        code: 'EVIDENCE_GRADE_CHANGED',
        modernZoneId: Number(zone.modernZoneId),
        expected: expectedEvidence,
        actual: zone.evidenceGrade,
      });
    }
    if (expectedEvidence === 'C') {
      warnings.push({
        code: 'DYNAMIC_ZONE_VERIFICATION_REQUIRED',
        modernZoneId: Number(zone.modernZoneId),
        evidenceGrade: 'C',
      });
    }

    return {
      modernZoneId: Number(zone.modernZoneId),
      modernZoneName: zone.modernZoneName,
      loaderFamily: zone.loaderFamily,
      evidenceGrade: zone.evidenceGrade,
      requiresDynamicVerification: Boolean(zone.requiresDynamicVerification),
      expectedNifCount: (zone.nifIds ?? []).length,
      assetChecks,
    };
  });

  const requiredZoneIds = Object.keys(evidenceGradeByZone).map(Number);
  const presentZoneIds = new Set(
    modernZones.map((zone) => zone.modernZoneId),
  );
  for (const zoneId of requiredZoneIds) {
    if (!presentZoneIds.has(zoneId)) {
      failures.push({
        code: 'MODERN_ZONE_MISSING',
        modernZoneId: zoneId,
      });
    }
  }

  return {
    passed: failures.length === 0,
    families,
    modernZones,
    failures,
    warnings,
  };
}

function normalizePoint(point) {
  if (!point || typeof point !== 'object') return null;
  const x = finiteNumber(point.x);
  const y = finiteNumber(point.y);
  const z = finiteNumber(point.z);
  if (x === null || y === null || z === null) return null;
  return { x, y, z };
}

function triangleNormal(triangle) {
  const { a, b, c } = triangle;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz);
  return {
    nx,
    ny,
    nz,
    length,
    normalZ: length > 1e-12 ? nz / length : 0,
  };
}

function classifyTriangle(triangle, thresholds = WATER_QA_THRESHOLDS) {
  const normal = triangleNormal(triangle);
  if (normal.length <= 1e-8) {
    return { ...triangle, ...normal, surfaceType: 'degenerate' };
  }
  const absNormalZ = Math.abs(normal.normalZ);
  const surfaceType = absNormalZ >= thresholds.horizontalSurfaceMinNormalZ
    ? 'horizontal'
    : absNormalZ >= thresholds.slopedSurfaceMinNormalZ
      ? 'sloped'
      : 'vertical';
  return { ...triangle, ...normal, absNormalZ, surfaceType };
}

function weldVertexKey(point, precision = 1000) {
  return [
    Math.round(point.x * precision),
    Math.round(point.y * precision),
    Math.round(point.z * precision),
  ].join(',');
}

function edgeKey(left, right) {
  return left < right ? `${left}|${right}` : `${right}|${left}`;
}

function pointInTriangle2D(px, py, triangle, epsilon = 1e-6) {
  const { a, b, c } = triangle;
  const d1 = (px - b.x) * (a.y - b.y) - (a.x - b.x) * (py - b.y);
  const d2 = (px - c.x) * (b.y - c.y) - (b.x - c.x) * (py - c.y);
  const d3 = (px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y);
  const hasNegative = d1 < -epsilon || d2 < -epsilon || d3 < -epsilon;
  const hasPositive = d1 > epsilon || d2 > epsilon || d3 > epsilon;
  return !(hasNegative && hasPositive);
}

function planeElevation(triangle, x, y) {
  const { a, b, c } = triangle;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  const nz = ux * vy - uy * vx;
  if (Math.abs(nz) <= 1e-10) return null;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  return a.z - (nx * (x - a.x) + ny * (y - a.y)) / nz;
}

function segmentIntersection2D(a, b, c, d) {
  const rX = b.x - a.x;
  const rY = b.y - a.y;
  const sX = d.x - c.x;
  const sY = d.y - c.y;
  const denominator = rX * sY - rY * sX;
  if (Math.abs(denominator) <= 1e-10) return null;
  const qX = c.x - a.x;
  const qY = c.y - a.y;
  const t = (qX * sY - qY * sX) / denominator;
  const u = (qX * rY - qY * rX) / denominator;
  if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) {
    return null;
  }
  return {
    x: a.x + t * rX,
    y: a.y + t * rY,
    t: Math.max(0, Math.min(1, t)),
    u: Math.max(0, Math.min(1, u)),
  };
}

function triangleProjectionOverlapPoints(left, right) {
  const points = [];
  const pushUnique = (x, y) => {
    if (!points.some((point) => (
      Math.hypot(point.x - x, point.y - y) <= 1e-5
    ))) {
      points.push({ x, y });
    }
  };
  for (const point of [left.a, left.b, left.c]) {
    if (pointInTriangle2D(point.x, point.y, right)) {
      pushUnique(point.x, point.y);
    }
  }
  for (const point of [right.a, right.b, right.c]) {
    if (pointInTriangle2D(point.x, point.y, left)) {
      pushUnique(point.x, point.y);
    }
  }
  for (const [a, b] of [
    [left.a, left.b],
    [left.b, left.c],
    [left.c, left.a],
  ]) {
    for (const [c, d] of [
      [right.a, right.b],
      [right.b, right.c],
      [right.c, right.a],
    ]) {
      const hit = segmentIntersection2D(a, b, c, d);
      if (hit) pushUnique(hit.x, hit.y);
    }
  }
  for (const triangle of [left, right]) {
    const x = (triangle.a.x + triangle.b.x + triangle.c.x) / 3;
    const y = (triangle.a.y + triangle.b.y + triangle.c.y) / 3;
    if (
      pointInTriangle2D(x, y, left)
      && pointInTriangle2D(x, y, right)
    ) {
      pushUnique(x, y);
    }
  }
  return points;
}

function forEachGridCell(bounds, cellSize, callback) {
  const minX = Math.floor(bounds.minX / cellSize);
  const maxX = Math.floor(bounds.maxX / cellSize);
  const minY = Math.floor(bounds.minY / cellSize);
  const maxY = Math.floor(bounds.maxY / cellSize);
  const cellCount = (maxX - minX + 1) * (maxY - minY + 1);
  if (cellCount > 4096) return false;
  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      callback(`${x}:${y}`);
    }
  }
  return true;
}

function nearestPointOnSegment2D(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > 0
    ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lengthSquared))
    : 0;
  return {
    x: a.x + t * dx,
    y: a.y + t * dy,
    t,
  };
}

export function closestPointsBetweenSegments2D(a, b, c, d) {
  const intersection = segmentIntersection2D(a, b, c, d);
  if (intersection) {
    return {
      distance: 0,
      left: {
        x: intersection.x,
        y: intersection.y,
        z: a.z + (b.z - a.z) * intersection.t,
      },
      right: {
        x: intersection.x,
        y: intersection.y,
        z: c.z + (d.z - c.z) * intersection.u,
      },
      leftT: intersection.t,
      rightU: intersection.u,
    };
  }

  const candidates = [];
  for (const [point, start, end, side] of [
    [a, c, d, 'left'],
    [b, c, d, 'left'],
    [c, a, b, 'right'],
    [d, a, b, 'right'],
  ]) {
    const nearest = nearestPointOnSegment2D(point.x, point.y, start, end);
    const leftPoint = side === 'left'
      ? { x: point.x, y: point.y, z: point.z }
      : {
        x: nearest.x,
        y: nearest.y,
        z: a.z + (b.z - a.z) * nearest.t,
      };
    const rightPoint = side === 'left'
      ? {
        x: nearest.x,
        y: nearest.y,
        z: c.z + (d.z - c.z) * nearest.t,
      }
      : { x: point.x, y: point.y, z: point.z };
    candidates.push({
      distance: Math.hypot(leftPoint.x - rightPoint.x, leftPoint.y - rightPoint.y),
      left: leftPoint,
      right: rightPoint,
      leftT: side === 'left'
        ? (point === a ? 0 : 1)
        : nearest.t,
      rightU: side === 'left'
        ? nearest.t
        : (point === c ? 0 : 1),
    });
  }
  candidates.sort((left, right) => left.distance - right.distance);
  return candidates[0];
}

function componentPairKey(left, right) {
  return left < right ? `${left}:${right}` : `${right}:${left}`;
}

export function auditWaterMesh({
  nifId = null,
  triangles = [],
  thresholds = WATER_QA_THRESHOLDS,
}) {
  const invalidTriangleCount = [];
  const rawValid = [];
  for (let index = 0; index < triangles.length; index += 1) {
    const source = triangles[index];
    const a = normalizePoint(source?.a);
    const b = normalizePoint(source?.b);
    const c = normalizePoint(source?.c);
    if (!a || !b || !c) {
      invalidTriangleCount.push(index);
      continue;
    }
    rawValid.push({
      a,
      b,
      c,
      blockIndex: source.blockIndex ?? null,
      sourceNifId: source.nifId ?? nifId,
    });
  }

  const classified = rawValid.map((triangle) => (
    classifyTriangle(triangle, thresholds)
  ));
  const validTriangles = classified.filter(
    (triangle) => triangle.surfaceType !== 'degenerate',
  );
  const degenerateTriangleCount = classified.length - validTriangles.length;

  const parent = validTriangles.map((_, index) => index);
  const find = (index) => {
    let current = index;
    while (parent[current] !== current) {
      parent[current] = parent[parent[current]];
      current = parent[current];
    }
    return current;
  };
  const union = (left, right) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot;
  };

  const edgeEntries = new Map();
  validTriangles.forEach((triangle, triangleIndex) => {
    const keys = [
      weldVertexKey(triangle.a, thresholds.weldPrecision),
      weldVertexKey(triangle.b, thresholds.weldPrecision),
      weldVertexKey(triangle.c, thresholds.weldPrecision),
    ];
    triangle.weldKeys = keys;
    triangle.edges = [
      { key: edgeKey(keys[0], keys[1]), a: triangle.a, b: triangle.b },
      { key: edgeKey(keys[1], keys[2]), a: triangle.b, b: triangle.c },
      { key: edgeKey(keys[2], keys[0]), a: triangle.c, b: triangle.a },
    ];
    for (const edge of triangle.edges) {
      if (!edgeEntries.has(edge.key)) edgeEntries.set(edge.key, []);
      edgeEntries.get(edge.key).push(triangleIndex);
    }
  });
  for (const entries of edgeEntries.values()) {
    for (let index = 1; index < entries.length; index += 1) {
      union(entries[0], entries[index]);
    }
  }

  const rootToComponentId = new Map();
  const components = [];
  validTriangles.forEach((triangle, triangleIndex) => {
    const root = find(triangleIndex);
    let componentId = rootToComponentId.get(root);
    if (componentId === undefined) {
      componentId = components.length;
      rootToComponentId.set(root, componentId);
      components.push({
        componentId,
        triangleCount: 0,
        horizontalTriangleCount: 0,
        slopedTriangleCount: 0,
        verticalTriangleCount: 0,
        shapeBlockIndices: new Set(),
        bounds: {
          minX: Infinity,
          minY: Infinity,
          minZ: Infinity,
          maxX: -Infinity,
          maxY: -Infinity,
          maxZ: -Infinity,
        },
      });
    }
    triangle.componentId = componentId;
    const component = components[componentId];
    component.triangleCount += 1;
    component[`${triangle.surfaceType}TriangleCount`] += 1;
    if (triangle.blockIndex !== null) {
      component.shapeBlockIndices.add(triangle.blockIndex);
    }
    for (const point of [triangle.a, triangle.b, triangle.c]) {
      component.bounds.minX = Math.min(component.bounds.minX, point.x);
      component.bounds.minY = Math.min(component.bounds.minY, point.y);
      component.bounds.minZ = Math.min(component.bounds.minZ, point.z);
      component.bounds.maxX = Math.max(component.bounds.maxX, point.x);
      component.bounds.maxY = Math.max(component.bounds.maxY, point.y);
      component.bounds.maxZ = Math.max(component.bounds.maxZ, point.z);
    }
  });

  const boundaryEdges = [];
  let nonManifoldEdgeCount = 0;
  for (const [key, entries] of edgeEntries) {
    if (entries.length > 2) {
      nonManifoldEdgeCount += entries.length - 2;
    }
    if (entries.length !== 1) continue;
    const triangleIndex = entries[0];
    const triangle = validTriangles[triangleIndex];
    const edge = triangle.edges.find((candidate) => candidate.key === key);
    const horizontalLength = Math.hypot(
      edge.b.x - edge.a.x,
      edge.b.y - edge.a.y,
    );
    const verticalDelta = Math.abs(edge.b.z - edge.a.z);
    boundaryEdges.push({
      edgeKey: key,
      triangleIndex,
      componentId: triangle.componentId,
      blockIndex: triangle.blockIndex,
      normalZ: triangle.normalZ,
      a: edge.a,
      b: edge.b,
      horizontalLength,
      verticalDelta,
      slope: horizontalLength > 1e-8 ? verticalDelta / horizontalLength : 0,
      midpoint: {
        x: (edge.a.x + edge.b.x) / 2,
        y: (edge.a.y + edge.b.y) / 2,
        z: (edge.a.z + edge.b.z) / 2,
      },
    });
  }
  const steepBoundaryEdgeCount = boundaryEdges.filter(
    (edge) => edge.slope >= thresholds.steepBoundarySlope,
  ).length;

  const horizontalTriangles = validTriangles.filter(
    (triangle) => triangle.surfaceType === 'horizontal',
  );
  const overlapGrid = new Map();
  const looseHorizontalTriangles = [];
  horizontalTriangles.forEach((triangle, triangleIndex) => {
    const bounds = {
      minX: Math.min(triangle.a.x, triangle.b.x, triangle.c.x),
      maxX: Math.max(triangle.a.x, triangle.b.x, triangle.c.x),
      minY: Math.min(triangle.a.y, triangle.b.y, triangle.c.y),
      maxY: Math.max(triangle.a.y, triangle.b.y, triangle.c.y),
    };
    const inserted = forEachGridCell(
      bounds,
      thresholds.spatialCellSize,
      (cell) => {
        if (!overlapGrid.has(cell)) overlapGrid.set(cell, []);
        overlapGrid.get(cell).push(triangleIndex);
      },
    );
    if (!inserted) {
      looseHorizontalTriangles.push({ triangleIndex, bounds });
    }
  });

  const testedTrianglePairs = new Set();
  const overlapByComponentPair = new Map();
  let overlapTrianglePairCount = 0;
  const testOverlapPair = (leftIndex, rightIndex) => {
    const left = horizontalTriangles[leftIndex];
    const right = horizontalTriangles[rightIndex];
    if (left.componentId === right.componentId) return;
    const pairKey = leftIndex < rightIndex
      ? `${leftIndex}:${rightIndex}`
      : `${rightIndex}:${leftIndex}`;
    if (testedTrianglePairs.has(pairKey)) return;
    testedTrianglePairs.add(pairKey);
    const points = triangleProjectionOverlapPoints(left, right);
    if (points.length === 0) return;
    let worst = null;
    for (const point of points) {
      const leftZ = planeElevation(left, point.x, point.y);
      const rightZ = planeElevation(right, point.x, point.y);
      if (leftZ === null || rightZ === null) continue;
      const delta = Math.abs(leftZ - rightZ);
      if (!worst || delta > worst.delta) {
        worst = {
          x: point.x,
          y: point.y,
          leftZ,
          rightZ,
          delta,
        };
      }
    }
    if (!worst || worst.delta <= thresholds.heightDiscontinuityTolerance) {
      return;
    }
    overlapTrianglePairCount += 1;
    const componentKey = componentPairKey(
      left.componentId,
      right.componentId,
    );
    const existing = overlapByComponentPair.get(componentKey);
    const record = {
      componentA: Math.min(left.componentId, right.componentId),
      componentB: Math.max(left.componentId, right.componentId),
      triangleHits: (existing?.triangleHits ?? 0) + 1,
      worst: existing && existing.worst.delta >= worst.delta ? existing.worst : worst,
      shapeBlocks: [
        ...new Set([
          ...(existing?.shapeBlocks ?? []),
          left.blockIndex,
          right.blockIndex,
        ].filter((value) => value !== null)),
      ].sort((first, second) => first - second),
    };
    overlapByComponentPair.set(componentKey, record);
  };

  for (const triangleIndices of overlapGrid.values()) {
    for (let left = 0; left < triangleIndices.length; left += 1) {
      for (let right = left + 1; right < triangleIndices.length; right += 1) {
        testOverlapPair(triangleIndices[left], triangleIndices[right]);
      }
    }
  }
  for (const loose of looseHorizontalTriangles) {
    for (let other = 0; other < horizontalTriangles.length; other += 1) {
      if (other === loose.triangleIndex) continue;
      const candidate = horizontalTriangles[other];
      const bounds = {
        minX: Math.min(candidate.a.x, candidate.b.x, candidate.c.x),
        maxX: Math.max(candidate.a.x, candidate.b.x, candidate.c.x),
        minY: Math.min(candidate.a.y, candidate.b.y, candidate.c.y),
        maxY: Math.max(candidate.a.y, candidate.b.y, candidate.c.y),
      };
      if (
        bounds.maxX >= loose.bounds.minX
        && bounds.minX <= loose.bounds.maxX
        && bounds.maxY >= loose.bounds.minY
        && bounds.minY <= loose.bounds.maxY
      ) {
        testOverlapPair(loose.triangleIndex, other);
      }
    }
  }

  const edgeGrid = new Map();
  const tolerance = thresholds.edgeContactHorizontalTolerance;
  boundaryEdges.forEach((edge, edgeIndex) => {
    const minX = Math.min(edge.a.x, edge.b.x) - tolerance;
    const maxX = Math.max(edge.a.x, edge.b.x) + tolerance;
    const minY = Math.min(edge.a.y, edge.b.y) - tolerance;
    const maxY = Math.max(edge.a.y, edge.b.y) + tolerance;
    forEachGridCell({ minX, maxX, minY, maxY }, thresholds.spatialCellSize, (cell) => {
      if (!edgeGrid.has(cell)) edgeGrid.set(cell, []);
      edgeGrid.get(cell).push(edgeIndex);
    });
  });
  const testedEdgePairs = new Set();
  const rawEdgeContacts = [];
  for (const edgeIndices of edgeGrid.values()) {
    for (let leftSlot = 0; leftSlot < edgeIndices.length; leftSlot += 1) {
      for (
        let rightSlot = leftSlot + 1;
        rightSlot < edgeIndices.length;
        rightSlot += 1
      ) {
        const leftIndex = edgeIndices[leftSlot];
        const rightIndex = edgeIndices[rightSlot];
        const left = boundaryEdges[leftIndex];
        const right = boundaryEdges[rightIndex];
        if (left.componentId === right.componentId) continue;
        const pairKey = leftIndex < rightIndex
          ? `${leftIndex}:${rightIndex}`
          : `${rightIndex}:${leftIndex}`;
        if (testedEdgePairs.has(pairKey)) continue;
        testedEdgePairs.add(pairKey);
        const closest = closestPointsBetweenSegments2D(
          left.a,
          left.b,
          right.a,
          right.b,
        );
        if (closest.distance > tolerance) continue;
        const verticalDelta = Math.abs(closest.left.z - closest.right.z);
        const bothVertical = (
          Math.abs(left.normalZ) < thresholds.slopedSurfaceMinNormalZ
          && Math.abs(right.normalZ) < thresholds.slopedSurfaceMinNormalZ
        );
        const kind = verticalDelta > thresholds.edgeContactVerticalTolerance
          ? bothVertical
            ? 'waterfall-edge-contact'
            : 'height-discontinuity'
          : 'edge-contact';
        const midpoint = {
          x: (closest.left.x + closest.right.x) / 2,
          y: (closest.left.y + closest.right.y) / 2,
        };
        rawEdgeContacts.push({
          kind,
          componentA: Math.min(left.componentId, right.componentId),
          componentB: Math.max(left.componentId, right.componentId),
          horizontalGap: closest.distance,
          verticalDelta,
          midpoint,
          pointA: closest.left,
          pointB: closest.right,
          shapeBlocks: [
            ...new Set([left.blockIndex, right.blockIndex].filter(
              (value) => value !== null,
            )),
          ].sort((first, second) => first - second),
          normalZ: {
            A: left.normalZ,
            B: right.normalZ,
          },
        });
      }
    }
  }

  const edgeContactClusters = new Map();
  for (const contact of rawEdgeContacts) {
    const clusterKey = [
      contact.kind,
      contact.componentA,
      contact.componentB,
      Math.round(contact.midpoint.x / 2),
      Math.round(contact.midpoint.y / 2),
    ].join(':');
    const existing = edgeContactClusters.get(clusterKey);
    if (!existing || contact.verticalDelta > existing.verticalDelta) {
      edgeContactClusters.set(clusterKey, contact);
    }
  }
  const edgeContacts = [...edgeContactClusters.values()];

  const heightDiscontinuityMap = new Map();
  for (const [key, overlap] of overlapByComponentPair) {
    heightDiscontinuityMap.set(key, {
      kind: 'overlapping-horizontal-sheets',
      componentA: overlap.componentA,
      componentB: overlap.componentB,
      verticalDelta: roundValue(overlap.worst.delta),
      position: {
        x: roundValue(overlap.worst.x),
        y: roundValue(overlap.worst.y),
      },
      elevations: {
        A: roundValue(overlap.worst.leftZ),
        B: roundValue(overlap.worst.rightZ),
      },
      trianglePairHits: overlap.triangleHits,
      shapeBlocks: overlap.shapeBlocks,
    });
  }
  for (const contact of edgeContacts) {
    if (contact.kind !== 'height-discontinuity') continue;
    const key = componentPairKey(contact.componentA, contact.componentB);
    if (heightDiscontinuityMap.has(key)) continue;
    heightDiscontinuityMap.set(key, {
      kind: 'nearcoincident-boundary',
      componentA: contact.componentA,
      componentB: contact.componentB,
      verticalDelta: roundValue(contact.verticalDelta),
      horizontalGap: roundValue(contact.horizontalGap),
      position: {
        x: roundValue(contact.midpoint.x),
        y: roundValue(contact.midpoint.y),
      },
      elevations: {
        A: roundValue(contact.pointA.z),
        B: roundValue(contact.pointB.z),
      },
      shapeBlocks: contact.shapeBlocks,
    });
  }
  const heightDiscontinuities = [...heightDiscontinuityMap.values()].sort(
    (left, right) => (
      right.verticalDelta - left.verticalDelta
      || left.componentA - right.componentA
      || left.componentB - right.componentB
    ),
  );

  const edgeContactWarnings = edgeContacts
    .filter((contact) => contact.kind !== 'height-discontinuity')
    .map((contact) => ({
      kind: contact.kind,
      componentA: contact.componentA,
      componentB: contact.componentB,
      horizontalGap: roundValue(contact.horizontalGap),
      verticalDelta: roundValue(contact.verticalDelta),
      position: {
        x: roundValue(contact.midpoint.x),
        y: roundValue(contact.midpoint.y),
      },
      shapeBlocks: contact.shapeBlocks,
      evidenceGrade: 'B',
    }))
    .sort((left, right) => (
      right.verticalDelta - left.verticalDelta
      || stableCompare(JSON.stringify(left), JSON.stringify(right))
    ));

  return {
    nifId,
    rawTriangleCount: triangles.length,
    invalidTriangleCount: invalidTriangleCount.length,
    degenerateTriangleCount,
    validTriangleCount: validTriangles.length,
    horizontalTriangleCount: validTriangles.filter(
      (triangle) => triangle.surfaceType === 'horizontal',
    ).length,
    slopedTriangleCount: validTriangles.filter(
      (triangle) => triangle.surfaceType === 'sloped',
    ).length,
    verticalTriangleCount: validTriangles.filter(
      (triangle) => triangle.surfaceType === 'vertical',
    ).length,
    componentCount: components.length,
    components: components.map((component) => ({
      componentId: component.componentId,
      triangleCount: component.triangleCount,
      horizontalTriangleCount: component.horizontalTriangleCount,
      slopedTriangleCount: component.slopedTriangleCount,
      verticalTriangleCount: component.verticalTriangleCount,
      shapeBlockIndices: [...component.shapeBlockIndices].sort(
        (left, right) => left - right,
      ),
      zMin: roundValue(component.bounds.minZ),
      zMax: roundValue(component.bounds.maxZ),
      zRange: roundValue(component.bounds.maxZ - component.bounds.minZ),
      bounds: {
        minX: roundValue(component.bounds.minX),
        maxX: roundValue(component.bounds.maxX),
        minY: roundValue(component.bounds.minY),
        maxY: roundValue(component.bounds.maxY),
      },
    })),
    topology: {
      boundaryEdgeCount: boundaryEdges.length,
      nonManifoldEdgeCount,
      steepBoundaryEdgeCount,
    },
    overlapTrianglePairCount,
    heightDiscontinuities,
    edgeContactCount: edgeContactWarnings.length,
    edgeContacts: edgeContactWarnings,
  };
}

function topSamples(items, limit, compare) {
  const sorted = [...items].sort(compare);
  return sorted.slice(0, limit);
}

export function auditWaterTerrain({
  nifId,
  modernZoneId,
  triangles = [],
  sampleTerrain,
  thresholds = WATER_QA_THRESHOLDS,
  onSample = null,
}) {
  const horizontalDeltas = [];
  const slopedDeltas = [];
  const penetrationSamples = [];
  const floatingSamples = [];
  const slopedPenetrationSamples = [];
  const slopedFloatingSamples = [];
  let horizontalSamples = 0;
  let slopedSamples = 0;
  let outOfBoundsSamples = 0;
  let horizontalPenetrationCount = 0;
  let horizontalFloatingCount = 0;
  let slopedPenetrationCount = 0;
  let slopedFloatingCount = 0;

  for (const source of triangles) {
    const a = normalizePoint(source?.a);
    const b = normalizePoint(source?.b);
    const c = normalizePoint(source?.c);
    if (!a || !b || !c) continue;
    const triangle = classifyTriangle({ ...source, a, b, c }, thresholds);
    if (
      triangle.surfaceType === 'degenerate'
      || triangle.surfaceType === 'vertical'
    ) {
      continue;
    }
    const x = (a.x + b.x + c.x) / 3;
    const y = (a.y + b.y + c.y) / 3;
    const waterZ = (a.z + b.z + c.z) / 3;
    const terrainZ = sampleTerrain(x, y);
    if (!Number.isFinite(terrainZ)) {
      if (triangle.surfaceType === 'horizontal') {
        outOfBoundsSamples += 1;
      }
      continue;
    }
    const delta = waterZ - terrainZ;
    const sample = {
      nifId,
      modernZoneId,
      blockIndex: source.blockIndex ?? null,
      surfaceType: triangle.surfaceType,
      x: roundValue(x),
      y: roundValue(y),
      waterZ: roundValue(waterZ),
      terrainZ: roundValue(terrainZ),
      delta: roundValue(delta),
      absoluteDelta: roundValue(Math.abs(delta)),
    };
    if (typeof onSample === 'function') {
      onSample({
        nifId,
        modernZoneId,
        surfaceType: triangle.surfaceType,
        delta,
        sample,
      });
    }
    if (triangle.surfaceType === 'horizontal') {
      horizontalSamples += 1;
      horizontalDeltas.push(delta);
      if (delta < -thresholds.terrainHeightTolerance) {
        horizontalPenetrationCount += 1;
        penetrationSamples.push({ ...sample, depth: roundValue(-delta) });
      } else if (delta > thresholds.terrainHeightTolerance) {
        horizontalFloatingCount += 1;
        floatingSamples.push({ ...sample, clearance: roundValue(delta) });
      }
    } else {
      slopedSamples += 1;
      slopedDeltas.push(delta);
      if (delta < -thresholds.terrainHeightTolerance) {
        slopedPenetrationCount += 1;
        slopedPenetrationSamples.push({ ...sample, depth: roundValue(-delta) });
      } else if (delta > thresholds.terrainHeightTolerance) {
        slopedFloatingCount += 1;
        slopedFloatingSamples.push({ ...sample, clearance: roundValue(delta) });
      }
    }
  }

  const byDepth = (left, right) => (
    right.depth - left.depth
    || stableCompare(JSON.stringify(left), JSON.stringify(right))
  );
  const byClearance = (left, right) => (
    right.clearance - left.clearance
    || stableCompare(JSON.stringify(left), JSON.stringify(right))
  );

  return {
    nifId,
    modernZoneId,
    evidenceGrade: 'B',
    counts: {
      horizontalSamples,
      slopedSamples,
      outOfBoundsSamples,
      horizontalPenetration: horizontalPenetrationCount,
      horizontalFloating: horizontalFloatingCount,
      slopedPenetration: slopedPenetrationCount,
      slopedFloating: slopedFloatingCount,
    },
    distributions: {
      horizontalDelta: summarizeDistribution(horizontalDeltas),
      slopedDelta: summarizeDistribution(slopedDeltas),
    },
    worstSamples: {
      penetration: topSamples(penetrationSamples, 3, byDepth),
      floating: topSamples(floatingSamples, 3, byClearance),
      slopedPenetration: topSamples(slopedPenetrationSamples, 2, byDepth),
      slopedFloating: topSamples(slopedFloatingSamples, 2, byClearance),
    },
  };
}

function circleEdgeIntersections(a, b, cx, cy, radius) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const fx = a.x - cx;
  const fy = a.y - cy;
  const quadraticA = dx * dx + dy * dy;
  if (quadraticA <= 1e-12) return [];
  const quadraticB = 2 * (fx * dx + fy * dy);
  const quadraticC = fx * fx + fy * fy - radius * radius;
  const discriminant = quadraticB * quadraticB - 4 * quadraticA * quadraticC;
  if (discriminant < -1e-9) return [];
  const root = Math.sqrt(Math.max(0, discriminant));
  const solutions = discriminant <= 1e-9
    ? [-quadraticB / (2 * quadraticA)]
    : [
      (-quadraticB - root) / (2 * quadraticA),
      (-quadraticB + root) / (2 * quadraticA),
    ];
  return solutions
    .filter((t) => t >= -1e-6 && t <= 1 + 1e-6)
    .map((t) => ({
      x: a.x + dx * t,
      y: a.y + dy * t,
      z: a.z + (b.z - a.z) * t,
      t,
    }));
}

function triangleBarycentricElevation(triangle, x, y) {
  const { a, b, c } = triangle;
  const denominator = (
    (b.y - c.y) * (a.x - c.x)
    + (c.x - b.x) * (a.y - c.y)
  );
  if (Math.abs(denominator) <= 1e-12) return null;
  const weightA = (
    (b.y - c.y) * (x - c.x)
    + (c.x - b.x) * (y - c.y)
  ) / denominator;
  const weightB = (
    (c.y - a.y) * (x - c.x)
    + (a.x - c.x) * (y - c.y)
  ) / denominator;
  const weightC = 1 - weightA - weightB;
  return a.z * weightA + b.z * weightB + c.z * weightC;
}

export function intersectWaterTriangleCircle(triangle, cx, cy, radius) {
  const { a, b, c } = triangle;
  const radiusSquared = radius * radius;
  const points = [];
  const pushPoint = (point) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    if (!Number.isFinite(point.z)) return;
    if (!points.some((candidate) => (
      Math.hypot(candidate.x - point.x, candidate.y - point.y) <= 1e-5
      && Math.abs(candidate.z - point.z) <= 1e-5
    ))) {
      points.push(point);
    }
  };

  for (const point of [a, b, c]) {
    if ((point.x - cx) ** 2 + (point.y - cy) ** 2 <= radiusSquared + 1e-7) {
      pushPoint(point);
    }
  }
  for (const [start, end] of [[a, b], [b, c], [c, a]]) {
    for (const hit of circleEdgeIntersections(start, end, cx, cy, radius)) {
      pushPoint(hit);
    }
    const nearest = nearestPointOnSegment2D(cx, cy, start, end);
    if (
      (nearest.x - cx) ** 2 + (nearest.y - cy) ** 2
        <= radiusSquared + 1e-7
    ) {
      pushPoint({
        x: nearest.x,
        y: nearest.y,
        z: start.z + (end.z - start.z) * nearest.t,
      });
    }
  }
  if (pointInTriangle2D(cx, cy, triangle)) {
    const centerZ = triangleBarycentricElevation(triangle, cx, cy);
    if (centerZ !== null) {
      pushPoint({ x: cx, y: cy, z: centerZ });
    }
  }
  if (points.length === 0) return null;
  const elevations = points.map((point) => point.z);
  return {
    points,
    minZ: Math.min(...elevations),
    maxZ: Math.max(...elevations),
  };
}

function buildTriangleSpatialGrid(triangles, cellSize) {
  const grid = new Map();
  const looseIndices = [];
  triangles.forEach((triangle, index) => {
    const bounds = {
      minX: Math.min(triangle.a.x, triangle.b.x, triangle.c.x),
      maxX: Math.max(triangle.a.x, triangle.b.x, triangle.c.x),
      minY: Math.min(triangle.a.y, triangle.b.y, triangle.c.y),
      maxY: Math.max(triangle.a.y, triangle.b.y, triangle.c.y),
    };
    const inserted = forEachGridCell(bounds, cellSize, (cell) => {
      if (!grid.has(cell)) grid.set(cell, []);
      grid.get(cell).push(index);
    });
    if (!inserted) looseIndices.push(index);
  });
  return { grid, looseIndices };
}

function isPillarLikeRecord(record, asset) {
  const identifier = [
    record?.assetId,
    record?.model?.assetId,
    record?.model?.entryName,
  ].filter(Boolean).join(' ');
  if (/pillar|column|post|stake|milepost|obelisk|statue|watchtower/i.test(identifier)) {
    return true;
  }
  const size = asset?.bounds?.size;
  if (!Array.isArray(size) || size.length < 3) return false;
  const height = Number(size[1]);
  const horizontal = Math.max(Number(size[0]), Number(size[2]));
  return Number.isFinite(height)
    && Number.isFinite(horizontal)
    && height >= 2 * horizontal
    && horizontal > 0
    && Number(record?.derivedTransform?.footprintRadiusWorld) <= 40;
}

function classifyWaterEnvironmentSource(record) {
  const explicit = String(record?.source ?? '').trim().toLowerCase();
  if (explicit) return explicit;
  const kind = String(record?.kind ?? '').trim().toLowerCase();
  if (kind.startsWith('scatter-')) return 'scatter';
  if (kind === 'tree' || kind === 'grass') return 'vegetation';
  return 'layout';
}

function classifyWaterEnvironmentRole(record, asset) {
  const source = classifyWaterEnvironmentSource(record);
  const identifier = [
    record?.assetId,
    record?.model?.assetId,
    record?.model?.entryName,
  ].filter(Boolean).join(' ').toLowerCase();
  if (identifier.includes('bridge')) return 'bridge';
  if (identifier.includes('waterwheel')) return 'water-structure';
  if (source === 'vegetation') {
    return record?.kind === 'grass' ? 'grass' : 'tree';
  }
  if (source === 'scatter') {
    return isPillarLikeRecord(record, asset) ? 'pillar' : 'prop';
  }
  return record?.kind === 'group0' ? 'building-group' : 'building';
}

export function auditWaterEnvironment({
  modernZoneId,
  triangles = [],
  records = [],
  assetsById,
  sampleTerrain = null,
  thresholds = WATER_QA_THRESHOLDS,
}) {
  const classifiedTriangles = triangles
    .map((source) => {
      const a = normalizePoint(source?.a);
      const b = normalizePoint(source?.b);
      const c = normalizePoint(source?.c);
      if (!a || !b || !c) return null;
      const triangle = classifyTriangle({ ...source, a, b, c }, thresholds);
      return triangle.surfaceType === 'degenerate' ? null : triangle;
    })
    .filter(Boolean);
  const { grid, looseIndices } = buildTriangleSpatialGrid(
    classifiedTriangles,
    thresholds.spatialCellSize,
  );
  const bridgeRecords = [];
  const overlapRecords = [];
  const relationCounts = {};
  const roleCounts = {};
  const staticOverlapByRole = {};
  const missingAssetBounds = [];
  let eligibleRecordCount = 0;

  for (const record of records) {
    const cx = finiteNumber(record?.coordinate?.modernLocalX);
    const cy = finiteNumber(record?.coordinate?.modernLocalY);
    const radius = finiteNumber(
      record?.derivedTransform?.footprintRadiusWorld,
    );
    if (cx === null || cy === null || radius === null || radius <= 0) {
      continue;
    }
    eligibleRecordCount += 1;
    const assetId = String(record?.assetId ?? '').trim().toLowerCase();
    const asset = assetsById?.get(assetId) ?? null;
    const role = classifyWaterEnvironmentRole(record, asset);
    const source = classifyWaterEnvironmentSource(record);

    const candidateIndices = new Set();
    const minCellX = Math.floor((cx - radius) / thresholds.spatialCellSize);
    const maxCellX = Math.floor((cx + radius) / thresholds.spatialCellSize);
    const minCellY = Math.floor((cy - radius) / thresholds.spatialCellSize);
    const maxCellY = Math.floor((cy + radius) / thresholds.spatialCellSize);
    for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
      for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
        for (const index of grid.get(`${cellX}:${cellY}`) ?? []) {
          candidateIndices.add(index);
        }
      }
    }
    for (const index of looseIndices) candidateIndices.add(index);

    let intersectingTriangleCount = 0;
    let waterMinZ = Infinity;
    let waterMaxZ = -Infinity;
    let waterNifIds = new Set();
    for (const index of candidateIndices) {
      const triangle = classifiedTriangles[index];
      const hit = intersectWaterTriangleCircle(triangle, cx, cy, radius);
      if (!hit) continue;
      intersectingTriangleCount += 1;
      waterMinZ = Math.min(waterMinZ, hit.minZ);
      waterMaxZ = Math.max(waterMaxZ, hit.maxZ);
      if (triangle.nifId) waterNifIds.add(triangle.nifId);
    }
    if (intersectingTriangleCount === 0) {
      if (role === 'bridge') {
        bridgeRecords.push({
          instanceId: record?.instanceId ?? null,
          assetId,
          modernZoneId,
          projectedWaterOverlap: false,
          radius: roundValue(radius),
        });
      }
      continue;
    }

    const elevation = finiteNumber(record?.coordinate?.elevationWorld) ?? 0;
    let objectMinZ = elevation;
    let objectMaxZ = elevation;
    let verticalBoundsAvailable = false;
    if (asset?.bounds?.min && asset?.bounds?.max) {
      const recommendedScale = finiteNumber(asset.recommendedScale) ?? 0.05;
      const instanceScale = Math.abs(
        finiteNumber(record?.derivedTransform?.scale)
        ?? finiteNumber(record?.scale)
        ?? 1,
      ) || 1;
      const scale = recommendedScale * instanceScale;
      objectMinZ = elevation + Number(asset.bounds.min[1]) * scale;
      objectMaxZ = elevation + Number(asset.bounds.max[1]) * scale;
      verticalBoundsAvailable = true;
    } else {
      missingAssetBounds.push({
        instanceId: record?.instanceId ?? null,
        assetId,
      });
    }

    const verticalOverlap = Math.min(waterMaxZ, objectMaxZ)
      - Math.max(waterMinZ, objectMinZ);
    const waterInsideObject = (
      waterMinZ > objectMinZ + thresholds.objectOverlapTolerance
      && waterMaxZ < objectMaxZ - thresholds.objectOverlapTolerance
    );
    const objectInsideWater = (
      objectMinZ > waterMinZ + thresholds.objectOverlapTolerance
      && objectMaxZ < waterMaxZ - thresholds.objectOverlapTolerance
    );
    let relation = 'touch';
    if (
      verticalOverlap > thresholds.objectOverlapTolerance
      || waterInsideObject
      || objectInsideWater
    ) {
      relation = 'overlap';
    } else if (
      waterMaxZ < objectMinZ - thresholds.objectOverlapTolerance
    ) {
      relation = 'water-below';
    } else if (
      waterMinZ > objectMaxZ + thresholds.objectOverlapTolerance
    ) {
      relation = 'water-above';
    }
    relationCounts[role] ??= {};
    relationCounts[role][relation] = (relationCounts[role][relation] ?? 0) + 1;
    roleCounts[role] = (roleCounts[role] ?? 0) + 1;

    const centerTerrainZ = sampleTerrain ? sampleTerrain(cx, cy) : null;
    const result = {
      instanceId: record?.instanceId ?? null,
      assetId,
      assetEntryName: record?.model?.entryName ?? asset?.displayName ?? null,
      source,
      kind: record?.kind ?? null,
      role,
      modernZoneId,
      footprintRadius: roundValue(radius),
      intersectingTriangleCount,
      waterNifIds: [...waterNifIds].sort(),
      waterRangeZ: {
        min: roundValue(waterMinZ),
        max: roundValue(waterMaxZ),
      },
      objectRangeZ: {
        min: roundValue(objectMinZ),
        max: roundValue(objectMaxZ),
        verticalBoundsAvailable,
      },
      verticalOverlap: roundValue(verticalOverlap),
      relation,
      centerTerrainZ: Number.isFinite(centerTerrainZ)
        ? roundValue(centerTerrainZ)
        : null,
      terrainVsWaterMax: Number.isFinite(centerTerrainZ)
        ? roundValue(centerTerrainZ - waterMaxZ)
        : null,
      objectBaseVsTerrain: Number.isFinite(centerTerrainZ)
        ? roundValue(objectMinZ - centerTerrainZ)
        : null,
      evidenceGrade: source === 'vegetation' ? 'C' : 'B',
      footprintMethod: 'record-bound-extent-circle-vs-water-triangles',
      collisionApplied: false,
    };

    if (role === 'bridge') {
      bridgeRecords.push({
        ...result,
        projectedWaterOverlap: true,
        staticRangeOverlap: relation === 'overlap',
      });
    }
    if (relation === 'overlap') {
      overlapRecords.push(result);
      staticOverlapByRole[role] = (staticOverlapByRole[role] ?? 0) + 1;
    }
  }

  return {
    modernZoneId,
    recordCount: records.length,
    eligibleRecordCount,
    bridgeCount: bridgeRecords.length,
    counts: {
      roleCounts,
      relationCounts,
      bridgeProjectedOverlap: bridgeRecords.filter(
        (record) => record.projectedWaterOverlap,
      ).length,
      bridgeCount: bridgeRecords.length,
      projectedOverlapRecords: Object.values(relationCounts).reduce(
        (sum, values) => sum + Object.values(values).reduce(
          (roleSum, count) => roleSum + count,
          0,
        ),
        0,
      ),
      staticOverlapRecords: overlapRecords.length,
      staticOverlapByRole,
    },
    bridgeRelationCounts: relationCounts.bridge ?? {},
    bridges: bridgeRecords,
    overlaps: overlapRecords,
    missingAssetBounds,
  };
}

export function auditWaterRuntimeVisibility({
  metadata,
  runtimeSources,
  placementPlan = null,
}) {
  const sources = runtimeSources ?? {};
  const normalized = Object.fromEntries(
    Object.entries(sources).map(([key, value]) => [key, String(value ?? '')]),
  );
  const contractChecks = {
    serverRoute: RUNTIME_CONTRACT_PATTERNS.serverRoute.test(
      normalized.server ?? '',
    ),
    serverImport: RUNTIME_CONTRACT_PATTERNS.serverImport.test(
      normalized.server ?? '',
    ),
    worldPayload: RUNTIME_CONTRACT_PATTERNS.worldPayload.test(
      normalized.worlds ?? '',
    ),
    worldImport: RUNTIME_CONTRACT_PATTERNS.worldImport.test(
      normalized.worlds ?? '',
    ),
    rendererApi: RUNTIME_CONTRACT_PATTERNS.rendererApi.test(
      normalized.renderer ?? '',
    ),
    clientFetch: RUNTIME_CONTRACT_PATTERNS.clientFetch.test(
      normalized.gameApp ?? '',
    ),
    realtimeWater: RUNTIME_CONTRACT_PATTERNS.realtimeWater.test(
      normalized.realtime ?? '',
    ),
  };

  const nifs = metadata?.nifs ?? [];
  const archivedCount = nifs.length;
  const scenesAvailable = nifs.filter((entry) => entry.scenePath).length;
  const httpExposed = contractChecks.serverRoute
    && contractChecks.serverImport;
  const worldPayloadWired = contractChecks.worldPayload
    && contractChecks.worldImport;
  const rendererWired = contractChecks.rendererApi
    && contractChecks.clientFetch;
  const runtimeVisibleCount = httpExposed && worldPayloadWired && rendererWired
    ? archivedCount
    : 0;
  const assetVisibility = nifs.map((entry) => {
    const blockers = [];
    if (!httpExposed) blockers.push('server-http-route');
    if (!worldPayloadWired) blockers.push('world-payload');
    if (!rendererWired) blockers.push('renderer-fetch-and-draw');
    if (!contractChecks.realtimeWater) blockers.push('realtime-water-state');
    return {
      nifId: entry.id,
      sceneUrl: entry.sceneUrl,
      nifUrl: entry.url,
      archived: Boolean(entry.path && entry.scenePath),
      httpExposed,
      worldPayloadWired,
      rendererWired,
      realtimeWired: contractChecks.realtimeWater,
      runtimeVisible: blockers.length === 0,
      blockers,
    };
  });

  const expectedApiRoutes = Object.freeze([
    '/api/water-assets/manifest',
    '/api/water-assets/zones/:zoneId',
    '/api/water-assets/scenes/:nifId.json',
    '/api/water-assets/nifs/:nifId.nif',
    '/api/water-assets/textures/:fileName',
  ]);

  return {
    evidenceGrade: 'A-static-source-contract',
    runtimeBoundary:
      'Static wiring audit only; this does not prove visual correctness or swimming/collision behavior.',
    contractChecks,
    expectedApiRoutes,
    archivedCount,
    scenesAvailable,
    httpExposedCount: httpExposed ? archivedCount : 0,
    worldPayloadCount: worldPayloadWired ? archivedCount : 0,
    rendererVisibleCount: rendererWired ? archivedCount : 0,
    runtimeVisibleCount,
    assetVisibility,
    runtimeFlags: placementPlan?.runtimeIntegration ?? null,
  };
}

export function buildWaterRootCauseHints({
  runtimeVisibility,
  terrainSummary,
  environmentSummary,
  placementAudit,
  heightSummary,
}) {
  const runtimeVisible = runtimeVisibility?.runtimeVisibleCount ?? 0;
  const archived = runtimeVisibility?.archivedCount ?? 0;
  const bridgeProjected = environmentSummary?.counts?.bridgeProjectedOverlap ?? 0;
  const bridgeTotal = environmentSummary?.counts?.bridgeCount ?? 0;
  const staticOverlapRecords =
    environmentSummary?.counts?.staticOverlapRecords ?? 0;
  const bridgeRelations = environmentSummary?.bridgeRelationCounts ?? {};
  const terrainFloating = terrainSummary?.floatingCount ?? 0;
  const warnings = placementAudit?.warnings ?? [];
  const partial = warnings.filter(
    (warning) => warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION',
  ).length;
  const hints = [];

  if (archived > 0 && runtimeVisible === 0) {
    hints.push({
      id: 'RC-RUNTIME-01',
      evidenceGrade: 'A',
      category: 'runtime-visibility',
      finding:
        `归档 ${archived}/${archived} 个水面 NIF 已解析，但运行时可见 ${runtimeVisible}/${archived}；HTTP、世界载荷与渲染器均未接线。`,
      impact:
        '当前页面看不到任何真实水面；桥体/水面关系仅为静态几何审计，不能以桥水贴图或地形外观推断已恢复。',
      evidence: runtimeVisibility?.contractChecks ?? {},
      fix:
        '补齐 /api/water-assets 白名单路由、publicWorld 的 waterPlacement/waterScene 字段与 world-renderer 的水面实例编译、双 UV/alpha 渲染和诊断计数。',
    });
  }

  if (partial > 0) {
    hints.push({
      id: 'RC-PLACEMENT-02',
      evidenceGrade: 'B',
      category: 'zone-join',
      finding:
        `有 ${partial} 个水面实例越过现代 Zone 边界；客户端按旧 ZoneID 的百位整族共载 wNNN，旧区/现代区并非严格一对一。`,
      impact:
        '若直接按现代 Zone 无裁剪渲染，水面会在相邻现代区边界或桥体附近露出重复、错位与悬空边缘。',
      evidence: warnings
        .filter((warning) => warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION')
        .slice(0, 8),
      fix:
        '保留整族共载策略，但在关卡编译阶段按现代 Zone 多边形/裁剪盒裁切，或先通过动态画面与逐文件坐标 join 建立权威归属。',
    });
  }

  if ((terrainSummary?.penetrationCount ?? 0) > 0 || terrainFloating > 0) {
    hints.push({
      id: 'RC-HEIGHT-03',
      evidenceGrade: 'B',
      category: 'terrain-height',
      finding:
        `水平水面三角心相对现代权威地形有 ${terrainSummary?.penetrationCount ?? 0} 个穿透样本、${terrainSummary?.floatingCount ?? 0} 个悬空样本（容差 ${WATER_QA_THRESHOLDS.terrainHeightTolerance} 世界单位）。`,
      impact:
        '水面 NIF 的预摆放高度与当前现代组合区高度栅格未统一调和；桥面海拔与水面海拔便会同时表现为明显断开或穿桥。',
      evidence: {
        penetrationCount: terrainSummary?.penetrationCount ?? 0,
        floatingCount: terrainSummary?.floatingCount ?? 0,
        horizontalDelta: terrainSummary?.horizontalDelta ?? null,
      },
      fix:
        '先以权威地形与水面三角形做高度分层：静态湖面校准到水岸/地形水位，瀑布/斜坡段单独标记，禁止把所有水面统一拉到同一高度。',
    });
  }

  if (bridgeTotal > 0) {
    hints.push({
      id: 'RC-BRIDGE-04',
      evidenceGrade: 'B',
      category: 'bridge-water-alignment',
      finding:
        `${bridgeProjected}/${bridgeTotal} 座桥的静态足迹与水面投影重叠；桥关系统计 ${JSON.stringify(bridgeRelations)}，环境记录另有 ${staticOverlapRecords} 条垂直包围盒重叠（含桥/柱体/建筑，非精确网格碰撞）。桥高程来自 TOB elevationWorld，水面高程来自 NIF 预摆放 Z，两者缺少权威水岸/桥墩锚点 join。`,
      impact:
        '同一座桥可同时出现水面整体低于桥底、穿桥墩或跨过不同高程水面段；当前环境 footprint 只是 boundExtent 圆代理且 collisionApplied=false。',
      evidence: {
        bridgeCount: bridgeTotal,
        bridgeProjectedOverlapCount: bridgeProjected,
        bridgeRelations,
        staticOverlapRecords,
      },
      fix:
        '在接入水面渲染前，为桥体建立“水面锚点/桥墩跨度/deck clearance”校验：优先使用桥 mesh 精确碰撞与原始 TOB 高程，校验两端桥台落入水岸、桥底高于水面；异常资产按旧区/现代区逐文件 join 修正。',
    });
  }

  if ((heightSummary?.discontinuityCount ?? 0) > 0) {
    hints.push({
      id: 'RC-CONTINUITY-05',
      evidenceGrade: 'B',
      category: 'height-continuity',
      finding:
        `检测到 ${heightSummary.discontinuityCount} 组未焊接的水面高度断层；另有 ${heightSummary.edgeContactCount ?? 0} 组边界接触/瀑布缝。`,
      impact:
        '同 XY 投影的水平水面组件高度突变，或相邻水面边界未焊接，水面在瀑布口/池面交界会出现裂缝、叠层和阶梯。',
      evidence: heightSummary,
      fix:
        '对水平组件按最高水面分层并焊接同高边界；瀑布保留为显式 waterfall 例外，并由桥墩/岸边接缝检查单独验证，不把陡坡误判为断裂。',
    });
  }

  return hints;
}
