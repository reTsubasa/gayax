const DEGREES_TO_RADIANS = Math.PI / 180;

export const GAYAX_HORIZONTAL_FOV = 80 * DEGREES_TO_RADIANS;
export const GAYAX_CAMERA_SPEC = Object.freeze({
  fovHorizontal: GAYAX_HORIZONTAL_FOV,
  pitch: 0.19948,
  distance: 680,
  heightOffset: 236,
  minDistance: 100,
  maxDistance: 1500,
  minHeightOffset: 50,
  maxHeightOffset: 400,
  minPitch: -Math.PI / 2,
  maxPitch: Math.PI / 2,
  near: 3,
  far: 30000,
  collisionSafetyMargin: 100,
});

export function worldToGl(x, z, y = 0) {
  return [x, y, z];
}

export function glToWorld(vector) {
  return {
    x: vector[0],
    y: vector[2],
    z: vector[1],
  };
}

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function clampCameraPitch(pitch) {
  return Math.max(
    GAYAX_CAMERA_SPEC.minPitch,
    Math.min(GAYAX_CAMERA_SPEC.maxPitch, pitch),
  );
}

export function clampCameraHeightOffset(heightOffset) {
  return Math.max(
    GAYAX_CAMERA_SPEC.minHeightOffset,
    Math.min(GAYAX_CAMERA_SPEC.maxHeightOffset, heightOffset),
  );
}

export function horizontalFovToVerticalFov(horizontalFov, aspect) {
  if (
    !Number.isFinite(horizontalFov)
    || horizontalFov <= 0
    || horizontalFov >= Math.PI
  ) {
    throw new RangeError(`水平 FOV 必须在 (0, π) 内: ${horizontalFov}`);
  }
  if (!Number.isFinite(aspect) || aspect <= 0) {
    throw new RangeError(`视口宽高比必须大于 0: ${aspect}`);
  }
  return 2 * Math.atan(Math.tan(horizontalFov / 2) / aspect);
}

export function gayaxOrbitCameraPose({
  target,
  entityYaw = 0,
  yawOffset = 0,
  pitch = GAYAX_CAMERA_SPEC.pitch,
  distance = GAYAX_CAMERA_SPEC.distance,
  heightOffset = GAYAX_CAMERA_SPEC.heightOffset,
}) {
  if (!Array.isArray(target) || target.length !== 3 || !target.every(Number.isFinite)) {
    throw new TypeError('相机目标必须是含三个有限数值的数组');
  }
  if (
    ![entityYaw, yawOffset, pitch, distance, heightOffset].every(Number.isFinite)
  ) {
    throw new TypeError('相机参数必须是有限数值');
  }
  const yaw = normalizeAngle(entityYaw + yawOffset);
  const horizontal = Math.cos(pitch) * distance;
  const eye = [
    target[0] - Math.sin(yaw) * horizontal,
    target[1] + Math.sin(pitch) * distance + heightOffset,
    target[2] - Math.cos(yaw) * horizontal,
  ];
  return {
    yaw,
    target: [...target],
    eye,
    up: [0, 1, 0],
  };
}

export function cameraOrbitOffset(yaw, pitch, distance, heightOffset = 0) {
  const pose = gayaxOrbitCameraPose({
    target: [0, 0, 0],
    entityYaw: normalizeAngle(yaw + Math.PI),
    pitch,
    distance,
    heightOffset,
  });
  return [
    pose.eye[0],
    pose.eye[1],
    pose.eye[2],
  ];
}

export function resolveCameraOrbitCollision({
  target,
  yaw,
  pitch,
  distance,
  heightOffset = GAYAX_CAMERA_SPEC.heightOffset,
  safetyMargin = GAYAX_CAMERA_SPEC.collisionSafetyMargin,
  steps = 64,
  minimumDistance = 0,
  sampleHeight,
}) {
  if (
    !Array.isArray(target)
    || target.length !== 3
    || !target.every(Number.isFinite)
  ) {
    throw new TypeError('相机目标必须是含三个有限数值的数组');
  }
  if (![yaw, pitch, distance, heightOffset, safetyMargin].every(Number.isFinite)) {
    throw new TypeError('相机碰撞参数必须是有限数值');
  }
  if (typeof sampleHeight !== 'function') {
    throw new TypeError('地形高度采样器必须是函数');
  }
  const safeDistance = Math.max(0, distance);
  const safeSteps = Math.max(1, Math.floor(steps));
  const rayOrigin = [
    target[0],
    target[1] + heightOffset,
    target[2],
  ];
  const offset = cameraOrbitOffset(yaw, pitch, safeDistance, 0);
  const desiredEye = [
    target[0] + offset[0],
    target[1] + Math.sin(pitch) * safeDistance + heightOffset,
    target[2] + offset[2],
  ];
  const delta = [
    desiredEye[0] - rayOrigin[0],
    desiredEye[1] - rayOrigin[1],
    desiredEye[2] - rayOrigin[2],
  ];

  let hitFraction = null;
  let previousClearFraction = 0;
  let hasPreviousClear = false;
  for (let step = 1; step <= safeSteps; step += 1) {
    const fraction = step / safeSteps;
    const x = rayOrigin[0] + delta[0] * fraction;
    const y = rayOrigin[1] + delta[1] * fraction;
    const z = rayOrigin[2] + delta[2] * fraction;
    const ground = sampleHeight(x, z);
    if (!Number.isFinite(ground)) {
      continue;
    }
    const clearance = y - ground;
    if (clearance <= 0) {
      let low = hasPreviousClear ? previousClearFraction : Math.max(0, fraction - 1 / safeSteps);
      let high = fraction;
      for (let iteration = 0; iteration < 10; iteration += 1) {
        const middle = (low + high) / 2;
        const middleX = rayOrigin[0] + delta[0] * middle;
        const middleY = rayOrigin[1] + delta[1] * middle;
        const middleZ = rayOrigin[2] + delta[2] * middle;
        const middleGround = sampleHeight(middleX, middleZ);
        if (Number.isFinite(middleGround) && middleY - middleGround <= 0) {
          high = middle;
        } else {
          low = middle;
        }
      }
      hitFraction = high;
      break;
    }
    previousClearFraction = fraction;
    hasPreviousClear = true;
  }

  if (hitFraction === null) {
    return {
      eye: desiredEye,
      rayOrigin,
      distance: safeDistance,
      collided: false,
      hitDistance: null,
    };
  }

  const hitDistance = hitFraction * safeDistance;
  const collisionDistance = Math.max(
    minimumDistance,
    hitDistance - Math.max(0, safetyMargin),
  );
  const resolvedDistance = Math.min(safeDistance, collisionDistance);
  const fraction = safeDistance > 0 ? resolvedDistance / safeDistance : 0;
  return {
    eye: [
      rayOrigin[0] + delta[0] * fraction,
      rayOrigin[1] + delta[1] * fraction,
      rayOrigin[2] + delta[2] * fraction,
    ],
    rayOrigin,
    distance: resolvedDistance,
    collided: true,
    hitDistance,
  };
}

export function movementFromCamera(forwardInput, rightInput, yaw) {
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const x = forwardX * forwardInput + rightX * rightInput;
  const z = forwardZ * forwardInput + rightZ * rightInput;
  const length = Math.hypot(x, z);
  if (length > 1) {
    return [x / length, z / length];
  }
  return [x, z];
}

export function mat4Identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

export function mat4Multiply(left, right) {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      result[column * 4 + row] =
        left[row] * right[column * 4]
        + left[4 + row] * right[column * 4 + 1]
        + left[8 + row] * right[column * 4 + 2]
        + left[12 + row] * right[column * 4 + 3];
    }
  }
  return result;
}

export function mat4Perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const rangeInverse = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * rangeInverse, -1,
    0, 0, 2 * far * near * rangeInverse, 0,
  ]);
}

export function mat4PerspectiveHorizontal(horizontalFov, aspect, near, far) {
  return mat4Perspective(
    horizontalFovToVerticalFov(horizontalFov, aspect),
    aspect,
    near,
    far,
  );
}

export function mat4LookAt(eye, target, up = [0, 1, 0]) {
  let zX = eye[0] - target[0];
  let zY = eye[1] - target[1];
  let zZ = eye[2] - target[2];
  let length = Math.hypot(zX, zY, zZ);
  if (length === 0) {
    zZ = 1;
    length = 1;
  }
  zX /= length;
  zY /= length;
  zZ /= length;

  let xX = up[1] * zZ - up[2] * zY;
  let xY = up[2] * zX - up[0] * zZ;
  let xZ = up[0] * zY - up[1] * zX;
  length = Math.hypot(xX, xY, xZ);
  if (length === 0) {
    xX = 1;
    xY = 0;
    xZ = 0;
  } else {
    xX /= length;
    xY /= length;
    xZ /= length;
  }

  const yX = zY * xZ - zZ * xY;
  const yY = zZ * xX - zX * xZ;
  const yZ = zX * xY - zY * xX;
  return new Float32Array([
    xX, yX, zX, 0,
    xY, yY, zY, 0,
    xZ, yZ, zZ, 0,
    -(xX * eye[0] + xY * eye[1] + xZ * eye[2]),
    -(yX * eye[0] + yY * eye[1] + yZ * eye[2]),
    -(zX * eye[0] + zY * eye[1] + zZ * eye[2]),
    1,
  ]);
}

export function mat4Translation(x, y, z) {
  const result = mat4Identity();
  result[12] = x;
  result[13] = y;
  result[14] = z;
  return result;
}

export function mat4Scale(x, y, z) {
  const result = mat4Identity();
  result[0] = x;
  result[5] = y;
  result[10] = z;
  return result;
}

export function projectPoint(viewProjection, point) {
  const x = point[0];
  const y = point[1];
  const z = point[2];
  const clipX =
    viewProjection[0] * x
    + viewProjection[4] * y
    + viewProjection[8] * z
    + viewProjection[12];
  const clipY =
    viewProjection[1] * x
    + viewProjection[5] * y
    + viewProjection[9] * z
    + viewProjection[13];
  const clipZ =
    viewProjection[2] * x
    + viewProjection[6] * y
    + viewProjection[10] * z
    + viewProjection[14];
  const clipW =
    viewProjection[3] * x
    + viewProjection[7] * y
    + viewProjection[11] * z
    + viewProjection[15];
  const visible = clipW > 0.0001;
  const safeW = visible ? clipW : 1;
  return {
    x: clipX / safeW,
    y: clipY / safeW,
    z: clipZ / safeW,
    w: clipW,
    visible,
  };
}

export function ndcToScreen(ndc, width, height) {
  return {
    x: (ndc.x * 0.5 + 0.5) * width,
    y: (0.5 - ndc.y * 0.5) * height,
  };
}
