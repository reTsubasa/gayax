import {
  cameraOrbitOffset,
} from './camera-math.js';

export const INTERIOR_SCENE_CAMERA_BVH_VERSION = 1;
export const INTERIOR_SCENE_CAMERA_DEFAULT_LEAF_SIZE = 8;
export const INTERIOR_SCENE_CAMERA_SAFETY_MARGIN = 24;
export const INTERIOR_SCENE_CAMERA_MIN_DISTANCE = 3;
export const INTERIOR_SCENE_CAMERA_COMFORT_EYE_DISTANCE = 120;
export const INTERIOR_SCENE_CAMERA_MAX_ELEVATION_DEGREES = 75;

const INTERIOR_SCENE_CAMERA_BINARY_ITERATIONS = 8;
const ADAPTIVE_HEIGHT_OFFSETS = Object.freeze([
  200,
  175,
  150,
  125,
  100,
  75,
  50,
  25,
  0,
]);

const RAY_EPSILON = 1e-8;
const TRIANGLE_EPSILON = 1e-9;

function finitePositiveInteger(value, fallback) {
  const number = Math.floor(Number(value));
  return Number.isFinite(number) && number >= 1 ? number : fallback;
}

function validateMatrix(matrix) {
  if (
    !matrix
    || typeof matrix.length !== 'number'
    || matrix.length !== 16
    || !Array.from(matrix).every((value) => Number.isFinite(Number(value)))
  ) {
    throw new TypeError('室内场景相机 BVH 需要 16 元素有限矩阵');
  }
  return Array.from(matrix, Number);
}

function validateRayPoint(point, label) {
  if (
    !point
    || typeof point.length !== 'number'
    || point.length !== 3
    || !Array.from(point).every((value) => Number.isFinite(Number(value)))
  ) {
    throw new TypeError(`${label}必须是含三个有限数值的数组`);
  }
  return [Number(point[0]), Number(point[1]), Number(point[2])];
}

function transformPoint(matrix, x, y, z) {
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

function selectKth(order, left, right, kth, axis, centroids) {
  let low = left;
  let high = right;
  while (low < high) {
    const pivot = centroids[order[(low + high) >> 1] * 3 + axis];
    let less = low;
    let scan = low;
    let greater = high;
    while (scan <= greater) {
      const value = centroids[order[scan] * 3 + axis];
      if (value < pivot) {
        const swap = order[less];
        order[less] = order[scan];
        order[scan] = swap;
        less += 1;
        scan += 1;
      } else if (value > pivot) {
        const swap = order[scan];
        order[scan] = order[greater];
        order[greater] = swap;
        greater -= 1;
      } else {
        scan += 1;
      }
    }
    if (kth < less) high = less - 1;
    else if (kth > greater) low = greater + 1;
    else return;
  }
}

function rayBoxEntry(
  origin,
  direction,
  minX,
  minY,
  minZ,
  maxX,
  maxY,
  maxZ,
  maximumDistance,
) {
  let minimum = 0;
  let maximum = maximumDistance;
  for (const [originValue, directionValue, minimumValue, maximumValue] of [
    [origin[0], direction[0], minX, maxX],
    [origin[1], direction[1], minY, maxY],
    [origin[2], direction[2], minZ, maxZ],
  ]) {
    if (Math.abs(directionValue) < RAY_EPSILON) {
      if (originValue < minimumValue || originValue > maximumValue) {
        return null;
      }
      continue;
    }
    const inverse = 1 / directionValue;
    let near = (minimumValue - originValue) * inverse;
    let far = (maximumValue - originValue) * inverse;
    if (near > far) {
      const swap = near;
      near = far;
      far = swap;
    }
    minimum = Math.max(minimum, near);
    maximum = Math.min(maximum, far);
    if (minimum > maximum) return null;
  }
  return minimum;
}

function triangleIntersection(
  positions,
  triangles,
  triangleIndex,
  origin,
  direction,
  minimumDistance,
  maximumDistance,
  allowedDeterminantSign,
) {
  const offset = triangleIndex * 3;
  const indexA = triangles[offset] * 3;
  const indexB = triangles[offset + 1] * 3;
  const indexC = triangles[offset + 2] * 3;
  const ax = positions[indexA];
  const ay = positions[indexA + 1];
  const az = positions[indexA + 2];
  const edge1X = positions[indexB] - ax;
  const edge1Y = positions[indexB + 1] - ay;
  const edge1Z = positions[indexB + 2] - az;
  const edge2X = positions[indexC] - ax;
  const edge2Y = positions[indexC + 1] - ay;
  const edge2Z = positions[indexC + 2] - az;
  const pX = direction[1] * edge2Z - direction[2] * edge2Y;
  const pY = direction[2] * edge2X - direction[0] * edge2Z;
  const pZ = direction[0] * edge2Y - direction[1] * edge2X;
  const determinant = edge1X * pX + edge1Y * pY + edge1Z * pZ;
  if (
    !Number.isFinite(determinant)
    || Math.abs(determinant) < RAY_EPSILON
    || (allowedDeterminantSign > 0 && determinant <= 0)
    || (allowedDeterminantSign < 0 && determinant >= 0)
  ) {
    return null;
  }
  const inverse = 1 / determinant;
  const tx = origin[0] - ax;
  const ty = origin[1] - ay;
  const tz = origin[2] - az;
  const u = (tx * pX + ty * pY + tz * pZ) * inverse;
  if (u < -TRIANGLE_EPSILON || u > 1 + TRIANGLE_EPSILON) return null;
  const qX = ty * edge1Z - tz * edge1Y;
  const qY = tz * edge1X - tx * edge1Z;
  const qZ = tx * edge1Y - ty * edge1X;
  const v = (
    direction[0] * qX + direction[1] * qY + direction[2] * qZ
  ) * inverse;
  if (v < -TRIANGLE_EPSILON || u + v > 1 + TRIANGLE_EPSILON) return null;
  const distance = (
    edge2X * qX + edge2Y * qY + edge2Z * qZ
  ) * inverse;
  if (
    !Number.isFinite(distance)
    || distance <= minimumDistance
    || distance >= maximumDistance
  ) {
    return null;
  }
  return { distance, u, v };
}

export function buildInteriorSceneCameraBvh({
  primitives,
  matrix,
  leafSize = INTERIOR_SCENE_CAMERA_DEFAULT_LEAF_SIZE,
  includeTransparent = false,
}) {
  if (!Array.isArray(primitives)) {
    throw new TypeError('室内场景相机 BVH 需要 primitive 数组');
  }
  const transform = validateMatrix(matrix);
  const safeLeafSize = finitePositiveInteger(
    leafSize,
    INTERIOR_SCENE_CAMERA_DEFAULT_LEAF_SIZE,
  );
  const positionValues = [];
  const triangleValues = [];
  const triangleDoubleSided = [];
  const triangleGroupIndices = [];
  const groups = [];
  const groupIndexByName = new Map();
  let sourceTriangleCount = 0;
  let skippedPrimitiveCount = 0;
  let skippedTriangleCount = 0;

  for (const primitive of primitives) {
    const geometry = primitive?.geometry;
    const alpha = primitive?.alpha ?? {};
    if (!geometry || !includeTransparent && alpha.blend === true) {
      skippedPrimitiveCount += 1;
      continue;
    }
    const { positions, indices } = geometry;
    if (
      !positions
      || !indices
      || positions.length === 0
      || indices.length < 3
    ) {
      skippedPrimitiveCount += 1;
      continue;
    }
    const baseVertex = positionValues.length / 3;
    for (let index = 0; index < positions.length; index += 3) {
      const transformed = transformPoint(
        transform,
        positions[index],
        positions[index + 1],
        positions[index + 2],
      );
      positionValues.push(transformed[0], transformed[1], transformed[2]);
    }
    const groupName = String(
      primitive.group ?? primitive.name ?? primitive.id ?? 'unknown',
    );
    let groupIndex = groupIndexByName.get(groupName);
    if (groupIndex === undefined) {
      groupIndex = groups.length;
      groups.push(groupName);
      groupIndexByName.set(groupName, groupIndex);
    }
    const allowBackFace = primitive.doubleSided === true;
    for (let index = 0; index < indices.length; index += 3) {
      sourceTriangleCount += 1;
      const localA = Number(indices[index]);
      const localB = Number(indices[index + 1]);
      const localC = Number(indices[index + 2]);
      const a = (baseVertex + localA) * 3;
      const b = (baseVertex + localB) * 3;
      const c = (baseVertex + localC) * 3;
      if (
        localA < 0
        || localB < 0
        || localC < 0
        || !Number.isInteger(localA)
        || !Number.isInteger(localB)
        || !Number.isInteger(localC)
        || a >= positionValues.length
        || b >= positionValues.length
        || c >= positionValues.length
      ) {
        skippedTriangleCount += 1;
        continue;
      }
      const ax = positionValues[a];
      const ay = positionValues[a + 1];
      const az = positionValues[a + 2];
      const bx = positionValues[b];
      const by = positionValues[b + 1];
      const bz = positionValues[b + 2];
      const cx = positionValues[c];
      const cy = positionValues[c + 1];
      const cz = positionValues[c + 2];
      if (
        ![
          ax, ay, az, bx, by, bz, cx, cy, cz,
        ].every(Number.isFinite)
      ) {
        skippedTriangleCount += 1;
        continue;
      }
      const abX = bx - ax;
      const abY = by - ay;
      const abZ = bz - az;
      const acX = cx - ax;
      const acY = cy - ay;
      const acZ = cz - az;
      const normalX = abY * acZ - abZ * acY;
      const normalY = abZ * acX - abX * acZ;
      const normalZ = abX * acY - abY * acX;
      if (normalX * normalX + normalY * normalY + normalZ * normalZ < 1e-12) {
        skippedTriangleCount += 1;
        continue;
      }
      triangleValues.push(
        baseVertex + localA,
        baseVertex + localB,
        baseVertex + localC,
      );
      triangleDoubleSided.push(allowBackFace);
      triangleGroupIndices.push(groupIndex);
    }
  }

  const positions = Float64Array.from(positionValues);
  const triangles = Uint32Array.from(triangleValues);
  const triangleCount = triangleValues.length / 3;
  const centroids = new Float32Array(triangleCount * 3);
  const triangleBounds = new Float32Array(triangleCount * 6);
  const order = new Uint32Array(triangleCount);
  for (let triangleIndex = 0; triangleIndex < triangleCount; triangleIndex += 1) {
    const offset = triangleIndex * 3;
    const indexA = triangles[offset] * 3;
    const indexB = triangles[offset + 1] * 3;
    const indexC = triangles[offset + 2] * 3;
    const minimumX = Math.min(
      positions[indexA],
      positions[indexB],
      positions[indexC],
    );
    const minimumY = Math.min(
      positions[indexA + 1],
      positions[indexB + 1],
      positions[indexC + 1],
    );
    const minimumZ = Math.min(
      positions[indexA + 2],
      positions[indexB + 2],
      positions[indexC + 2],
    );
    const maximumX = Math.max(
      positions[indexA],
      positions[indexB],
      positions[indexC],
    );
    const maximumY = Math.max(
      positions[indexA + 1],
      positions[indexB + 1],
      positions[indexC + 1],
    );
    const maximumZ = Math.max(
      positions[indexA + 2],
      positions[indexB + 2],
      positions[indexC + 2],
    );
    const boundOffset = triangleIndex * 6;
    triangleBounds[boundOffset] = minimumX;
    triangleBounds[boundOffset + 1] = minimumY;
    triangleBounds[boundOffset + 2] = minimumZ;
    triangleBounds[boundOffset + 3] = maximumX;
    triangleBounds[boundOffset + 4] = maximumY;
    triangleBounds[boundOffset + 5] = maximumZ;
    const centroidOffset = triangleIndex * 3;
    centroids[centroidOffset] = (minimumX + maximumX) * 0.5;
    centroids[centroidOffset + 1] = (minimumY + maximumY) * 0.5;
    centroids[centroidOffset + 2] = (minimumZ + maximumZ) * 0.5;
    order[triangleIndex] = triangleIndex;
  }

  const nodeMin = [];
  const nodeMax = [];
  const nodeLeft = [];
  const nodeRight = [];
  const nodeStart = [];
  const nodeTriangleCounts = [];
  let leafCount = 0;
  let maximumDepth = 0;

  function buildNode(start, end, depth) {
    maximumDepth = Math.max(maximumDepth, depth);
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let minZ = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    let maxZ = Number.NEGATIVE_INFINITY;
    let centroidMinX = Number.POSITIVE_INFINITY;
    let centroidMinY = Number.POSITIVE_INFINITY;
    let centroidMinZ = Number.POSITIVE_INFINITY;
    let centroidMaxX = Number.NEGATIVE_INFINITY;
    let centroidMaxY = Number.NEGATIVE_INFINITY;
    let centroidMaxZ = Number.NEGATIVE_INFINITY;
    for (let index = start; index < end; index += 1) {
      const triangleIndex = order[index];
      const boundOffset = triangleIndex * 6;
      minX = Math.min(minX, triangleBounds[boundOffset]);
      minY = Math.min(minY, triangleBounds[boundOffset + 1]);
      minZ = Math.min(minZ, triangleBounds[boundOffset + 2]);
      maxX = Math.max(maxX, triangleBounds[boundOffset + 3]);
      maxY = Math.max(maxY, triangleBounds[boundOffset + 4]);
      maxZ = Math.max(maxZ, triangleBounds[boundOffset + 5]);
      const centroidOffset = triangleIndex * 3;
      centroidMinX = Math.min(centroidMinX, centroids[centroidOffset]);
      centroidMinY = Math.min(centroidMinY, centroids[centroidOffset + 1]);
      centroidMinZ = Math.min(centroidMinZ, centroids[centroidOffset + 2]);
      centroidMaxX = Math.max(centroidMaxX, centroids[centroidOffset]);
      centroidMaxY = Math.max(centroidMaxY, centroids[centroidOffset + 1]);
      centroidMaxZ = Math.max(centroidMaxZ, centroids[centroidOffset + 2]);
    }
    const nodeIndex = nodeMin.length / 3;
    nodeMin.push(minX, minY, minZ);
    nodeMax.push(maxX, maxY, maxZ);
    nodeLeft.push(-1);
    nodeRight.push(-1);
    nodeStart.push(start);
    nodeTriangleCounts.push(end - start);
    const count = end - start;
    if (count <= safeLeafSize) {
      leafCount += 1;
      return nodeIndex;
    }
    const extents = [
      centroidMaxX - centroidMinX,
      centroidMaxY - centroidMinY,
      centroidMaxZ - centroidMinZ,
    ];
    let axis = 0;
    if (extents[1] > extents[axis]) axis = 1;
    if (extents[2] > extents[axis]) axis = 2;
    if (extents[axis] <= 0) {
      leafCount += 1;
      return nodeIndex;
    }
    const middle = (start + end) >> 1;
    selectKth(order, start, end - 1, middle, axis, centroids);
    const leftChild = buildNode(start, middle, depth + 1);
    const rightChild = buildNode(middle, end, depth + 1);
    nodeLeft[nodeIndex] = leftChild;
    nodeRight[nodeIndex] = rightChild;
    nodeStart[nodeIndex] = -1;
    nodeTriangleCounts[nodeIndex] = 0;
    return nodeIndex;
  }

  if (triangleCount > 0) buildNode(0, triangleCount, 0);
  return {
    schemaVersion: INTERIOR_SCENE_CAMERA_BVH_VERSION,
    positions,
    triangles,
    triangleOrder: order,
    triangleDoubleSided: Uint8Array.from(triangleDoubleSided),
    triangleGroupIndices: Uint32Array.from(triangleGroupIndices),
    groups,
    nodeMin: Float32Array.from(nodeMin),
    nodeMax: Float32Array.from(nodeMax),
    nodeLeft: Int32Array.from(nodeLeft),
    nodeRight: Int32Array.from(nodeRight),
    nodeStart: Int32Array.from(nodeStart),
    nodeTriangleCount: Int32Array.from(nodeTriangleCounts),
    triangleCount,
    nodeCount: nodeMin.length / 3,
    leafCount,
    maximumDepth,
    leafSize: safeLeafSize,
    sourceTriangleCount,
    skippedPrimitiveCount,
    skippedTriangleCount,
    includeTransparent,
  };
}

export function raycastInteriorSceneCameraBvh(
  bvh,
  originInput,
  endInput,
  {
    minimumDistance = 0,
    maximumDistance = Number.POSITIVE_INFINITY,
    cullMode = 'back',
  } = {},
) {
  if (!bvh || bvh.schemaVersion !== INTERIOR_SCENE_CAMERA_BVH_VERSION) {
    throw new TypeError('无效的室内场景相机 BVH');
  }
  if (!['back', 'front', 'none'].includes(cullMode)) {
    throw new TypeError('室内场景相机 BVH 剔除模式必须是 back、front 或 none');
  }
  const origin = validateRayPoint(originInput, '射线起点');
  const end = validateRayPoint(endInput, '射线终点');
  const delta = [
    end[0] - origin[0],
    end[1] - origin[1],
    end[2] - origin[2],
  ];
  const length = Math.hypot(delta[0], delta[1], delta[2]);
  if (!Number.isFinite(length) || length <= RAY_EPSILON) {
    return {
      hit: false,
      distance: null,
      fraction: null,
      point: null,
      triangleIndex: null,
      group: null,
      doubleSided: false,
      tests: { nodes: 0, triangles: 0 },
    };
  }
  const direction = [
    delta[0] / length,
    delta[1] / length,
    delta[2] / length,
  ];
  let bestDistance = Math.min(
    length,
    Number.isFinite(Number(maximumDistance))
      ? Math.max(0, Number(maximumDistance))
      : length,
  );
  let bestTriangle = -1;
  let testedNodes = 0;
  let testedTriangles = 0;
  const safeMinimumDistance = Math.max(0, Number(minimumDistance) || 0);

  if (bvh.nodeCount > 0 && bestDistance > safeMinimumDistance) {
    const stack = [0];
    const stackEntries = [0];
    while (stack.length > 0) {
      const nodeIndex = stack.pop();
      const nodeEntry = stackEntries.pop();
      if (nodeEntry >= bestDistance) continue;
      testedNodes += 1;
      const leftChild = bvh.nodeLeft[nodeIndex];
      if (leftChild < 0) {
        const start = bvh.nodeStart[nodeIndex];
        const count = bvh.nodeTriangleCount[nodeIndex];
        for (let index = start; index < start + count; index += 1) {
          const triangleIndex = bvh.triangleOrder[index];
          testedTriangles += 1;
          const hit = triangleIntersection(
            bvh.positions,
            bvh.triangles,
            triangleIndex,
            origin,
            direction,
            safeMinimumDistance,
            bestDistance,
            bvh.triangleDoubleSided[triangleIndex] === 1 || cullMode === 'none'
              ? 0
              : (cullMode === 'front' ? -1 : 1),
          );
          if (hit && hit.distance < bestDistance) {
            bestDistance = hit.distance;
            bestTriangle = triangleIndex;
          }
        }
        continue;
      }
      const rightChild = bvh.nodeRight[nodeIndex];
      const leftEntry = rayBoxEntry(
        origin,
        direction,
        bvh.nodeMin[leftChild * 3],
        bvh.nodeMin[leftChild * 3 + 1],
        bvh.nodeMin[leftChild * 3 + 2],
        bvh.nodeMax[leftChild * 3],
        bvh.nodeMax[leftChild * 3 + 1],
        bvh.nodeMax[leftChild * 3 + 2],
        bestDistance,
      );
      const rightEntry = rayBoxEntry(
        origin,
        direction,
        bvh.nodeMin[rightChild * 3],
        bvh.nodeMin[rightChild * 3 + 1],
        bvh.nodeMin[rightChild * 3 + 2],
        bvh.nodeMax[rightChild * 3],
        bvh.nodeMax[rightChild * 3 + 1],
        bvh.nodeMax[rightChild * 3 + 2],
        bestDistance,
      );
      if (leftEntry !== null && rightEntry !== null) {
        if (leftEntry <= rightEntry) {
          stack.push(rightChild, leftChild);
          stackEntries.push(rightEntry, leftEntry);
        } else {
          stack.push(leftChild, rightChild);
          stackEntries.push(leftEntry, rightEntry);
        }
      } else if (leftEntry !== null) {
        stack.push(leftChild);
        stackEntries.push(leftEntry);
      } else if (rightEntry !== null) {
        stack.push(rightChild);
        stackEntries.push(rightEntry);
      }
    }
  }

  if (bestTriangle < 0) {
    return {
      hit: false,
      distance: null,
      fraction: null,
      point: null,
      triangleIndex: null,
      group: null,
      doubleSided: false,
      tests: { nodes: testedNodes, triangles: testedTriangles },
    };
  }
  return {
    hit: true,
    distance: bestDistance,
    fraction: bestDistance / length,
    point: [
      origin[0] + direction[0] * bestDistance,
      origin[1] + direction[1] * bestDistance,
      origin[2] + direction[2] * bestDistance,
    ],
    triangleIndex: bestTriangle,
    group: bvh.groups[bvh.triangleGroupIndices[bestTriangle]] ?? null,
    doubleSided: bvh.triangleDoubleSided[bestTriangle] === 1,
    tests: { nodes: testedNodes, triangles: testedTriangles },
  };
}

export function resolveInteriorSceneCameraOrbit({
  bvh,
  target,
  yaw,
  pitch,
  distance,
  heightOffset,
  safetyMargin = INTERIOR_SCENE_CAMERA_SAFETY_MARGIN,
  minimumDistance = INTERIOR_SCENE_CAMERA_MIN_DISTANCE,
}) {
  const safeTarget = validateRayPoint(target, '相机目标');
  if (![yaw, pitch, distance, heightOffset, safetyMargin, minimumDistance]
    .every(Number.isFinite)) {
    throw new TypeError('室内场景相机碰撞参数必须是有限数值');
  }
  const safeDistance = Math.max(0, distance);
  const safeHeightOffset = Math.max(0, heightOffset);
  const safeSafetyMargin = Math.max(0, safetyMargin);
  const safeMinimumDistance = Math.max(0, minimumDistance);
  const orbitOffset = cameraOrbitOffset(yaw, pitch, safeDistance, 0);
  const pitchVertical = Math.sin(pitch) * safeDistance;
  const minimumFraction = safeDistance > 0
    ? Math.min(1, safeMinimumDistance / safeDistance)
    : 0;
  const marginFraction = safeDistance > 0
    ? safeSafetyMargin / safeDistance
    : 0;
  const tests = { rays: 0, nodes: 0, triangles: 0 };

  function candidateEye(fraction, offset) {
    return [
      safeTarget[0] + orbitOffset[0] * fraction,
      safeTarget[1] + pitchVertical * fraction + offset,
      safeTarget[2] + orbitOffset[2] * fraction,
    ];
  }

  function castTo(eye) {
    const ray = raycastInteriorSceneCameraBvh(
      bvh,
      safeTarget,
      eye,
      { cullMode: 'front' },
    );
    tests.rays += 1;
    tests.nodes += ray.tests.nodes;
    tests.triangles += ray.tests.triangles;
    return ray;
  }

  function measureEye(eye) {
    const horizontalDistance = Math.hypot(
      eye[0] - safeTarget[0],
      eye[2] - safeTarget[2],
    );
    const heightAboveTarget = eye[1] - safeTarget[1];
    const effectiveEyeDistance = Math.hypot(
      horizontalDistance,
      heightAboveTarget,
    );
    const elevationDegrees = Math.atan2(
      heightAboveTarget,
      horizontalDistance,
    ) * (180 / Math.PI);
    return {
      effectiveEyeDistance,
      horizontalDistance,
      heightAboveTarget,
      elevationDegrees,
      comfortable: (
        effectiveEyeDistance >= INTERIOR_SCENE_CAMERA_COMFORT_EYE_DISTANCE
        && elevationDegrees <= INTERIOR_SCENE_CAMERA_MAX_ELEVATION_DEGREES
        && horizontalDistance >= 16
      ),
    };
  }

  const requestedEye = candidateEye(1, safeHeightOffset);
  const requestedDelta = [
    requestedEye[0] - safeTarget[0],
    requestedEye[1] - safeTarget[1],
    requestedEye[2] - safeTarget[2],
  ];
  const requestedPathLength = Math.hypot(
    requestedDelta[0],
    requestedDelta[1],
    requestedDelta[2],
  );
  const requestedRay = castTo(requestedEye);
  const requestedMetrics = measureEye(requestedEye);
  if (!requestedRay.hit) {
    return {
      eye: requestedEye,
      target: safeTarget,
      desiredEye: requestedEye,
      requestedEye,
      rayOrigin: safeTarget,
      rayTarget: requestedEye,
      pathLength: requestedPathLength,
      effectiveEyeDistance: requestedPathLength,
      horizontalDistance: requestedMetrics.horizontalDistance,
      heightAboveTarget: requestedMetrics.heightAboveTarget,
      elevationDegrees: requestedMetrics.elevationDegrees,
      requestedDistance: safeDistance,
      distance: safeDistance,
      collided: false,
      collisionMode: 'none',
      requestedHeightOffset: safeHeightOffset,
      heightOffset: safeHeightOffset,
      heightOffsetAdapted: false,
      hitDistance: null,
      hitDistanceFromEye: null,
      hitDistanceFromTarget: null,
      hitPoint: null,
      hitGroup: null,
      hitTriangleIndex: null,
      clearDistance: null,
      resolvedFraction: 1,
      safetyMargin: safeSafetyMargin,
      minimumDistance: safeMinimumDistance,
      comfortable: requestedMetrics.comfortable,
      tests,
    };
  }

  function evaluateHeight(offset, knownFullRay = null) {
    const fullEye = candidateEye(1, offset);
    const fullRay = knownFullRay ?? castTo(fullEye);
    if (!fullRay.hit) {
      return {
        ok: true,
        heightOffset: offset,
        fraction: 1,
        eye: fullEye,
        ...measureEye(fullEye),
        fullRay,
      };
    }
    const minimumEye = candidateEye(minimumFraction, offset);
    const minimumRay = castTo(minimumEye);
    if (minimumRay.hit) {
      return {
        ok: false,
        heightOffset: offset,
        minimumRay,
        fullRay,
      };
    }
    let low = minimumFraction;
    let high = 1;
    for (
      let iteration = 0;
      iteration < INTERIOR_SCENE_CAMERA_BINARY_ITERATIONS;
      iteration += 1
    ) {
      const middle = (low + high) * 0.5;
      const ray = castTo(candidateEye(middle, offset));
      if (ray.hit) high = middle;
      else low = middle;
    }
    let fraction = Math.max(minimumFraction, low - marginFraction);
    if (fraction < low) {
      const backoffRay = castTo(candidateEye(fraction, offset));
      if (backoffRay.hit) {
        let safeLow = minimumFraction;
        let safeHigh = fraction;
        for (let iteration = 0; iteration < 6; iteration += 1) {
          const middle = (safeLow + safeHigh) * 0.5;
          const ray = castTo(candidateEye(middle, offset));
          if (ray.hit) safeHigh = middle;
          else safeLow = middle;
        }
        fraction = safeLow;
      }
    }
    const eye = candidateEye(fraction, offset);
    return {
      ok: true,
      heightOffset: offset,
      fraction,
      eye,
      ...measureEye(eye),
      fullRay,
    };
  }

  const heightCandidates = [safeHeightOffset];
  for (const candidate of ADAPTIVE_HEIGHT_OFFSETS) {
    if (
      candidate < safeHeightOffset
      && !heightCandidates.includes(candidate)
    ) {
      heightCandidates.push(candidate);
    }
  }
  if (!heightCandidates.includes(0)) heightCandidates.push(0);
  heightCandidates.sort((left, right) => right - left);

  function candidateScore(candidate) {
    const cappedDistance = Math.min(
      candidate.effectiveEyeDistance,
      INTERIOR_SCENE_CAMERA_COMFORT_EYE_DISTANCE * 2,
    );
    const anglePenalty = Math.max(
      0,
      candidate.elevationDegrees
        - INTERIOR_SCENE_CAMERA_MAX_ELEVATION_DEGREES,
    ) * 1.5;
    return cappedDistance - anglePenalty;
  }

  let chosen = null;
  let fallback = null;
  for (let index = 0; index < heightCandidates.length; index += 1) {
    const offset = heightCandidates[index];
    const candidate = evaluateHeight(
      offset,
      index === 0 ? requestedRay : null,
    );
    if (!candidate.ok) continue;
    if (!fallback || candidateScore(candidate) > candidateScore(fallback)) {
      fallback = candidate;
    }
    if (candidate.comfortable) {
      chosen = candidate;
      break;
    }
  }
  chosen ??= fallback;
  if (!chosen) {
    const eye = candidateEye(minimumFraction, 0);
    chosen = {
      ok: true,
      heightOffset: 0,
      fraction: minimumFraction,
      eye,
      ...measureEye(eye),
    };
  }
  const resolvedFraction = chosen.fraction;
  const resolvedDistance = safeDistance * resolvedFraction;
  const hitDistanceFromTarget = requestedRay.distance;
  const hitDistanceFromEye = Math.max(
    0,
    requestedPathLength - hitDistanceFromTarget,
  );
  const heightOffsetAdapted = chosen.heightOffset !== safeHeightOffset;
  return {
    eye: chosen.eye,
    target: safeTarget,
    desiredEye: candidateEye(1, chosen.heightOffset),
    requestedEye,
    rayOrigin: safeTarget,
    rayTarget: requestedEye,
    pathLength: requestedPathLength,
    effectiveEyeDistance: chosen.effectiveEyeDistance,
    horizontalDistance: chosen.horizontalDistance,
    heightAboveTarget: chosen.heightAboveTarget,
    elevationDegrees: chosen.elevationDegrees,
    requestedDistance: safeDistance,
    distance: resolvedDistance,
    collided: true,
    collisionMode: heightOffsetAdapted
      ? 'adaptive-height'
      : 'orbit-shortened',
    requestedHeightOffset: safeHeightOffset,
    heightOffset: chosen.heightOffset,
    heightOffsetAdapted,
    hitDistance: hitDistanceFromTarget,
    hitDistanceFromEye,
    hitDistanceFromTarget,
    hitPoint: requestedRay.point,
    hitGroup: requestedRay.group,
    hitTriangleIndex: requestedRay.triangleIndex,
    clearDistance: Math.max(
      0,
      hitDistanceFromTarget - safeSafetyMargin,
    ),
    resolvedFraction,
    safetyMargin: safeSafetyMargin,
    minimumDistance: safeMinimumDistance,
    comfortable: chosen.comfortable,
    tests,
  };
}

export function interiorSceneCameraBvhSummary(bvh) {
  if (!bvh) return null;
  return {
    schemaVersion: bvh.schemaVersion,
    triangleCount: bvh.triangleCount,
    sourceTriangleCount: bvh.sourceTriangleCount,
    nodeCount: bvh.nodeCount,
    leafCount: bvh.leafCount,
    maximumDepth: bvh.maximumDepth,
    leafSize: bvh.leafSize,
    skippedPrimitiveCount: bvh.skippedPrimitiveCount,
    skippedTriangleCount: bvh.skippedTriangleCount,
    includeTransparent: bvh.includeTransparent,
  };
}
