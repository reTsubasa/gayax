export const TERRAIN_FRUSTUM_PLANE_COUNT = 6;
export const TERRAIN_FRUSTUM_COEFFICIENT_COUNT = 24;
export const TERRAIN_FRUSTUM_PLANE_NAMES = Object.freeze([
  'left',
  'right',
  'bottom',
  'top',
  'near',
  'far',
]);
export const TERRAIN_CULLING_REASONS = Object.freeze({
  VISIBLE: 'visible',
  AABB_OUTSIDE: 'aabb-outside',
  INVALID_PATCH: 'invalid-patch',
  EMPTY_PLANES: 'empty-planes',
  INVALID_PLANES: 'invalid-planes',
});

const CULL_EPSILON = 1e-9;
const DEGENERATE_NORMAL_LENGTH = 1e-12;

function vector3From(value) {
  if (
    !value
    || (typeof value.length !== 'number')
    || value.length < 3
  ) {
    return null;
  }
  const x = Number(value[0]);
  const y = Number(value[1]);
  const z = Number(value[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
    return null;
  }
  return [x, y, z];
}

function firstNumber(input, keys) {
  if (!input || typeof input !== 'object') return Number.NaN;
  for (const key of keys) {
    const value = input[key];
    if (value === undefined || value === null) continue;
    return typeof value === 'number' ? value : Number.NaN;
  }
  return Number.NaN;
}

function optionalNumber(input, key) {
  const value = input?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizedBounds(min, max, metadata = {}) {
  const minX = min[0];
  const minY = min[1];
  const minZ = min[2];
  const maxX = max[0];
  const maxY = max[1];
  const maxZ = max[2];
  if (
    maxX < minX
    || maxY < minY
    || maxZ < minZ
  ) {
    return null;
  }
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const sizeX = maxX - minX;
  const sizeY = maxY - minY;
  const sizeZ = maxZ - minZ;
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    center: [centerX, centerY, centerZ],
    size: [sizeX, sizeY, sizeZ],
    halfExtents: [sizeX * 0.5, sizeY * 0.5, sizeZ * 0.5],
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    centerX,
    centerY,
    centerZ,
    tileX: optionalNumber(metadata, 'tileX'),
    tileY: optionalNumber(metadata, 'tileY'),
  };
}

function normalizedBoundsFromInput(input) {
  if (!input || typeof input !== 'object') return null;
  const explicitMin = vector3From(input.min);
  const explicitMax = vector3From(input.max);
  if (explicitMin || explicitMax) {
    if (!explicitMin || !explicitMax) return null;
    return normalizedBounds(explicitMin, explicitMax, input);
  }
  const originX = firstNumber(input, ['originX', 'minX', 'x']);
  const originZ = firstNumber(input, ['originZ', 'minZ', 'z']);
  let sizeX = firstNumber(input, ['sizeX', 'width']);
  let sizeZ = firstNumber(input, ['sizeZ', 'depth']);
  const explicitMaxX = firstNumber(input, ['maxX']);
  const explicitMaxZ = firstNumber(input, ['maxZ']);
  if (!Number.isFinite(sizeX) && Number.isFinite(explicitMaxX)) {
    sizeX = explicitMaxX - originX;
  }
  if (!Number.isFinite(sizeZ) && Number.isFinite(explicitMaxZ)) {
    sizeZ = explicitMaxZ - originZ;
  }
  const minY = firstNumber(input, [
    'minElevation',
    'minY',
    'elevationMin',
  ]);
  const maxY = firstNumber(input, [
    'maxElevation',
    'maxY',
    'elevationMax',
  ]);
  if (
    !Number.isFinite(originX)
    || !Number.isFinite(originZ)
    || !Number.isFinite(sizeX)
    || !Number.isFinite(sizeZ)
    || !Number.isFinite(minY)
    || !Number.isFinite(maxY)
    || sizeX < 0
    || sizeZ < 0
    || maxY < minY
  ) {
    return null;
  }
  return normalizedBounds(
    [originX, minY, originZ],
    [originX + sizeX, maxY, originZ + sizeZ],
    input,
  );
}

function sphereFromBounds(bounds) {
  return {
    center: [...bounds.center],
    centerX: bounds.centerX,
    centerY: bounds.centerY,
    centerZ: bounds.centerZ,
    radius: Math.hypot(
      bounds.halfExtents[0],
      bounds.halfExtents[1],
      bounds.halfExtents[2],
    ),
  };
}

function normalizedSphereFromInput(input) {
  if (!input || typeof input !== 'object') return null;
  const explicitCenter = vector3From(input.center);
  const center = explicitCenter ?? (
    Number.isFinite(input.centerX)
    && Number.isFinite(input.centerY)
    && Number.isFinite(input.centerZ)
      ? [input.centerX, input.centerY, input.centerZ]
      : null
  );
  if (center && input.radius !== undefined && input.radius !== null) {
    if (!Number.isFinite(input.radius) || input.radius < 0) return null;
    return {
      center: [...center],
      centerX: center[0],
      centerY: center[1],
      centerZ: center[2],
      radius: input.radius,
    };
  }
  const bounds = normalizedBoundsFromInput(input);
  return bounds ? sphereFromBounds(bounds) : null;
}

export function buildTerrainPatchBounds(patch) {
  return normalizedBoundsFromInput(patch);
}

export function buildTerrainPatchBoundingSphere(patchOrBounds) {
  return normalizedSphereFromInput(patchOrBounds);
}

function prepareFrustumPlanes(planes) {
  const rawLength = planes && typeof planes.length === 'number'
    ? Math.max(0, Math.floor(planes.length))
    : 0;
  const providedPlaneCount = Math.min(
    TERRAIN_FRUSTUM_PLANE_COUNT,
    Math.floor(rawLength / 4),
  );
  const effectivePlanes = [];
  let emptyPlaneCount = TERRAIN_FRUSTUM_PLANE_COUNT - providedPlaneCount;
  let invalidPlaneCount = 0;
  let invalidCoefficientCount = 0;

  for (let index = 0; index < providedPlaneCount; index += 1) {
    const offset = index * 4;
    const values = [
      planes[offset],
      planes[offset + 1],
      planes[offset + 2],
      planes[offset + 3],
    ];
    let invalid = false;
    for (const value of values) {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        invalid = true;
        invalidCoefficientCount += 1;
      }
    }
    if (invalid) {
      invalidPlaneCount += 1;
      continue;
    }
    const [a, b, c, d] = values;
    const normalLength = Math.hypot(a, b, c);
    if (normalLength <= DEGENERATE_NORMAL_LENGTH) {
      if (a === 0 && b === 0 && c === 0 && d === 0) {
        emptyPlaneCount += 1;
      } else {
        invalidPlaneCount += 1;
      }
      continue;
    }
    effectivePlanes.push({
      index,
      name: TERRAIN_FRUSTUM_PLANE_NAMES[index],
      a,
      b,
      c,
      d,
    });
  }

  let reason = null;
  if (invalidPlaneCount > 0) {
    reason = TERRAIN_CULLING_REASONS.INVALID_PLANES;
  } else if (effectivePlanes.length === 0) {
    reason = TERRAIN_CULLING_REASONS.EMPTY_PLANES;
  }
  return {
    planes: effectivePlanes,
    providedPlaneCount,
    validPlaneCount: effectivePlanes.length,
    emptyPlaneCount,
    invalidPlaneCount,
    invalidCoefficientCount,
    failOpenReason: reason,
  };
}

function testBoundsAgainstPreparedPlanes(bounds, prepared) {
  let planesTested = 0;
  for (const plane of prepared.planes) {
    planesTested += 1;
    const x = plane.a >= 0 ? bounds.maxX : bounds.minX;
    const y = plane.b >= 0 ? bounds.maxY : bounds.minY;
    const z = plane.c >= 0 ? bounds.maxZ : bounds.minZ;
    const signedDistance = (
      plane.a * x
      + plane.b * y
      + plane.c * z
      + plane.d
    );
    if (signedDistance < -CULL_EPSILON) {
      return {
        visible: false,
        planesTested,
        planeIndex: plane.index,
        planeName: plane.name,
        signedDistance,
      };
    }
  }
  return {
    visible: true,
    planesTested,
    planeIndex: null,
    planeName: null,
    signedDistance: null,
  };
}

function testSphereAgainstPreparedPlanes(sphere, prepared) {
  let planesTested = 0;
  for (const plane of prepared.planes) {
    planesTested += 1;
    const signedDistance = (
      plane.a * sphere.centerX
      + plane.b * sphere.centerY
      + plane.c * sphere.centerZ
      + plane.d
    );
    if (signedDistance < -sphere.radius - CULL_EPSILON) {
      return {
        visible: false,
        planesTested,
        planeIndex: plane.index,
        planeName: plane.name,
        signedDistance,
      };
    }
  }
  return {
    visible: true,
    planesTested,
    planeIndex: null,
    planeName: null,
    signedDistance: null,
  };
}

function emptyAabbTest() {
  return {
    visible: true,
    planesTested: 0,
    planeIndex: null,
    planeName: null,
    signedDistance: null,
  };
}

function emptySphereTest() {
  return {
    visible: true,
    planesTested: 0,
    planeIndex: null,
    planeName: null,
    signedDistance: null,
  };
}

function evaluateTerrainPatch(patch, prepared, inputIndex = 0) {
  const bounds = normalizedBoundsFromInput(patch);
  const sphere = bounds ? sphereFromBounds(bounds) : null;
  if (!bounds || !sphere) {
    return {
      inputIndex,
      tileX: optionalNumber(patch, 'tileX'),
      tileY: optionalNumber(patch, 'tileY'),
      visible: true,
      culled: false,
      failOpen: true,
      reason: TERRAIN_CULLING_REASONS.INVALID_PATCH,
      bounds: null,
      sphere: null,
      aabbTest: emptyAabbTest(),
      sphereTest: emptySphereTest(),
      invalidPatch: true,
    };
  }
  if (prepared.failOpenReason) {
    return {
      inputIndex,
      tileX: bounds.tileX,
      tileY: bounds.tileY,
      visible: true,
      culled: false,
      failOpen: true,
      reason: prepared.failOpenReason,
      bounds,
      sphere,
      aabbTest: emptyAabbTest(),
      sphereTest: emptySphereTest(),
      invalidPatch: false,
    };
  }
  const aabb = testBoundsAgainstPreparedPlanes(bounds, prepared);
  const sphereResult = testSphereAgainstPreparedPlanes(sphere, prepared);
  return {
    inputIndex,
    tileX: bounds.tileX,
    tileY: bounds.tileY,
    visible: aabb.visible,
    culled: !aabb.visible,
    failOpen: false,
    reason: aabb.visible
      ? TERRAIN_CULLING_REASONS.VISIBLE
      : TERRAIN_CULLING_REASONS.AABB_OUTSIDE,
    bounds,
    sphere,
    aabbTest: aabb,
    sphereTest: sphereResult,
    invalidPatch: false,
  };
}

function emptyDiagnostics(patchCount, prepared) {
  return {
    patchCount,
    visibleCount: 0,
    culledCount: 0,
    invalidPatchCount: 0,
    failOpenCount: 0,
    expectedPlaneCount: TERRAIN_FRUSTUM_PLANE_COUNT,
    providedPlaneCount: prepared.providedPlaneCount,
    validPlaneCount: prepared.validPlaneCount,
    emptyPlaneCount: prepared.emptyPlaneCount,
    invalidPlaneCount: prepared.invalidPlaneCount,
    invalidCoefficientCount: prepared.invalidCoefficientCount,
    effectivePlaneCount: prepared.planes.length,
    aabbTestedCount: 0,
    aabbCulledCount: 0,
    sphereTestedCount: 0,
    sphereCulledCount: 0,
    aabbPlanesTested: 0,
    spherePlanesTested: 0,
  };
}

export function isTerrainPatchBoundsInFrustumPlanes(bounds, planes) {
  const normalizedBounds = normalizedBoundsFromInput(bounds);
  const prepared = prepareFrustumPlanes(planes);
  if (!normalizedBounds || prepared.failOpenReason) return true;
  return testBoundsAgainstPreparedPlanes(normalizedBounds, prepared).visible;
}

export function isTerrainPatchSphereInFrustumPlanes(sphere, planes) {
  const normalizedSphere = normalizedSphereFromInput(sphere);
  const prepared = prepareFrustumPlanes(planes);
  if (!normalizedSphere || prepared.failOpenReason) return true;
  return testSphereAgainstPreparedPlanes(normalizedSphere, prepared).visible;
}

export function cullTerrainPatches(patches, planes) {
  const list = Array.isArray(patches) ? patches : [];
  const prepared = prepareFrustumPlanes(planes);
  const diagnostics = emptyDiagnostics(list.length, prepared);
  const results = [];
  const visibleIndices = [];
  for (let index = 0; index < list.length; index += 1) {
    const result = evaluateTerrainPatch(list[index], prepared, index);
    results.push(result);
    if (result.visible) {
      visibleIndices.push(index);
      diagnostics.visibleCount += 1;
    } else {
      diagnostics.culledCount += 1;
    }
    if (result.invalidPatch) diagnostics.invalidPatchCount += 1;
    if (result.failOpen) diagnostics.failOpenCount += 1;
    if (result.aabbTest.planesTested > 0) {
      diagnostics.aabbTestedCount += 1;
      diagnostics.aabbPlanesTested += result.aabbTest.planesTested;
    }
    if (!result.aabbTest.visible) diagnostics.aabbCulledCount += 1;
    if (result.sphereTest.planesTested > 0) {
      diagnostics.sphereTestedCount += 1;
      diagnostics.spherePlanesTested += result.sphereTest.planesTested;
    }
    if (!result.sphereTest.visible) diagnostics.sphereCulledCount += 1;
  }
  return {
    results,
    visibleIndices,
    visibleCount: diagnostics.visibleCount,
    culledCount: diagnostics.culledCount,
    diagnostics,
  };
}

export function cullTerrainPatch(patch, planes) {
  const batch = cullTerrainPatches([patch], planes);
  return {
    ...batch.results[0],
    diagnostics: batch.diagnostics,
  };
}
