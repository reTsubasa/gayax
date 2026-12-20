export const NIF_RUNTIME_ANIMATION_FORMAT = 'gayax-nif-controller-runtime-v1';

export const NIF_CONTROLLER_FLAG_ACTIVE = 0x0008;
export const NIF_CONTROLLER_FLAG_PLAY_BACKWARDS = 0x0010;
export const NIF_CONTROLLER_CYCLE_MASK = 0x0006;
export const NIF_CONTROLLER_CYCLE_LOOP = 0x0000;
export const NIF_CONTROLLER_CYCLE_REVERSE = 0x0002;
export const NIF_CONTROLLER_CYCLE_CLAMP = 0x0004;

export const NIF_UV_IDENTITY_TRANSFORM = Object.freeze([1, 1, 0, 0]);

function finiteNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function positiveModulo(value, divisor) {
  if (!(divisor > 0)) return 0;
  return ((value % divisor) + divisor) % divisor;
}

function normalizeVector3(value, fallback = [0, 0, 1]) {
  const x = finiteNumber(value?.[0], fallback[0]);
  const y = finiteNumber(value?.[1], fallback[1]);
  const z = finiteNumber(value?.[2], fallback[2]);
  const length = Math.hypot(x, y, z);
  if (!(length > 1e-8)) {
    return [...fallback];
  }
  return [x / length, y / length, z / length];
}

function cross3(left, right) {
  return [
    left[1] * right[2] - left[2] * right[1],
    left[2] * right[0] - left[0] * right[2],
    left[0] * right[1] - left[1] * right[0],
  ];
}

function subtract3(left, right) {
  return [
    left[0] - right[0],
    left[1] - right[1],
    left[2] - right[2],
  ];
}

function vectorKeyValue(key, dimensions) {
  const raw = Array.isArray(key) ? key.slice(1, 1 + dimensions) : key?.value;
  if (Array.isArray(raw)) {
    return Array.from(
      { length: dimensions },
      (_, axis) => finiteNumber(raw[axis]),
    );
  }
  return Array.from(
    { length: dimensions },
    (_, axis) => finiteNumber(axis === 0 ? raw : 0),
  );
}

function normalizeKeyList(data, dimensions) {
  if (Array.isArray(data?.keys)) {
    return data.keys.map((key) => ({
      time: finiteNumber(key?.time),
      value: dimensions === 1
        ? finiteNumber(key?.value)
        : vectorKeyValue(key, dimensions),
      forward: dimensions === 1
        ? finiteNumber(key?.forward)
        : vectorKeyValue({ value: key?.forward }, dimensions),
      backward: dimensions === 1
        ? finiteNumber(key?.backward)
        : vectorKeyValue({ value: key?.backward }, dimensions),
    }));
  }
  if (Array.isArray(data?.values)) {
    return data.values.map((raw) => ({
      time: finiteNumber(raw?.[0]),
      value: dimensions === 1
        ? finiteNumber(raw?.[1])
        : Array.from(
          { length: dimensions },
          (_, axis) => finiteNumber(raw?.[1 + axis]),
        ),
      forward: dimensions === 1
        ? finiteNumber(raw?.[2])
        : Array.from(
          { length: dimensions },
          (_, axis) => finiteNumber(raw?.[2 + dimensions + axis]),
        ),
      backward: dimensions === 1
        ? finiteNumber(raw?.[3])
        : Array.from(
          { length: dimensions },
          (_, axis) => finiteNumber(raw?.[2 + dimensions * 2 + axis]),
        ),
    }));
  }
  return [];
}

function interpolateQuadratic(start, end, amount) {
  const startValue = Array.isArray(start.value)
    ? start.value
    : [start.value];
  const endValue = Array.isArray(end.value) ? end.value : [end.value];
  const startForward = Array.isArray(start.forward)
    ? start.forward
    : [start.forward];
  const endBackward = Array.isArray(end.backward)
    ? end.backward
    : [end.backward];
  return startValue.map((value, axis) => {
    const delta = finiteNumber(endValue[axis]) - finiteNumber(value);
    const forward = finiteNumber(startForward[axis]);
    const backward = finiteNumber(endBackward[axis]);
    const quadratic = 3 * delta - 2 * forward - backward;
    const cubic = forward + backward - 2 * delta;
    return finiteNumber(value)
      + amount * (
        forward + amount * (quadratic + amount * cubic)
      );
  });
}

export function sampleNifKeyframes(
  data,
  timeSeconds,
  {
    dimensions = 1,
    defaultValue = dimensions === 1 ? 0 : null,
  } = {},
) {
  const keys = normalizeKeyList(data, dimensions);
  const fallback = dimensions === 1
    ? finiteNumber(defaultValue)
    : Array.isArray(defaultValue)
      ? Array.from(
        { length: dimensions },
        (_, axis) => finiteNumber(defaultValue[axis]),
      )
      : Array.from({ length: dimensions }, () => 0);
  if (keys.length === 0) {
    return fallback;
  }
  const first = keys[0];
  const last = keys[keys.length - 1];
  const sampleTime = finiteNumber(timeSeconds);
  if (sampleTime <= first.time) {
    return dimensions === 1 ? first.value : [...first.value];
  }
  if (sampleTime >= last.time) {
    return dimensions === 1 ? last.value : [...last.value];
  }
  let low = 0;
  let high = keys.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (keys[middle].time <= sampleTime) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const start = keys[low];
  const end = keys[high];
  const span = end.time - start.time;
  if (!(span > 1e-12)) {
    return dimensions === 1 ? end.value : [...end.value];
  }
  const amount = clamp((sampleTime - start.time) / span, 0, 1);
  const interpolation = finiteNumber(data?.interpolation, 1);
  let values;
  if (interpolation === 2) {
    values = interpolateQuadratic(start, end, amount);
  } else if (interpolation === 4) {
    values = Array.isArray(start.value) ? [...start.value] : [start.value];
  } else {
    const startValue = Array.isArray(start.value)
      ? start.value
      : [start.value];
    const endValue = Array.isArray(end.value) ? end.value : [end.value];
    values = startValue.map((value, axis) => (
      finiteNumber(value)
      + (finiteNumber(endValue[axis]) - finiteNumber(value)) * amount
    ));
  }
  return dimensions === 1 ? values[0] : values;
}

export function sampleNifScalarKeyframes(data, timeSeconds, defaultValue = 0) {
  return sampleNifKeyframes(data, timeSeconds, {
    dimensions: 1,
    defaultValue,
  });
}

export function sampleNifVectorKeyframes(
  data,
  timeSeconds,
  defaultValue = [0, 0, 0],
) {
  return sampleNifKeyframes(data, timeSeconds, {
    dimensions: 3,
    defaultValue,
  });
}

export function sampleNifControllerTime(
  controller,
  timeSeconds,
  {
    defaultStart = 0,
    defaultEnd = 1,
  } = {},
) {
  const rawFlags = Number(controller?.flags);
  const flags = Number.isFinite(rawFlags)
    ? rawFlags >>> 0
    : NIF_CONTROLLER_FLAG_ACTIVE;
  const rawStart = Number(controller?.startTime);
  const rawEnd = Number(controller?.endTime);
  const start = Number.isFinite(rawStart)
    ? rawStart
    : finiteNumber(defaultStart);
  let end = Number.isFinite(rawEnd) ? rawEnd : finiteNumber(defaultEnd);
  if (!(end > start)) {
    end = Math.max(start + 1e-6, finiteNumber(defaultStart) + 1);
  }
  const duration = end - start;
  const active = (flags & NIF_CONTROLLER_FLAG_ACTIVE) !== 0;
  const playBackwards = (
    flags & NIF_CONTROLLER_FLAG_PLAY_BACKWARDS
  ) !== 0;
  const cycleType = flags & NIF_CONTROLLER_CYCLE_MASK;
  const frequency = finiteNumber(controller?.frequency, 1);
  const phase = finiteNumber(controller?.phase, 0);
  const inputTime = finiteNumber(timeSeconds, 0);
  const scaledTime = active ? inputTime * frequency + phase : start;
  let localTime;
  if (cycleType === NIF_CONTROLLER_CYCLE_REVERSE) {
    const cycleSpan = duration * 2;
    const cycleTime = positiveModulo(scaledTime - start, cycleSpan);
    localTime = start + (
      cycleTime <= duration ? cycleTime : cycleSpan - cycleTime
    );
  } else if (cycleType === NIF_CONTROLLER_CYCLE_CLAMP) {
    localTime = clamp(scaledTime, start, end);
  } else {
    localTime = start + positiveModulo(scaledTime - start, duration);
  }
  if (active && playBackwards) {
    localTime = start + end - localTime;
  }
  return {
    flags,
    active,
    playBackwards,
    cycleType,
    startTime: start,
    endTime: end,
    duration,
    localTime,
    time: localTime,
    normalizedTime: clamp((localTime - start) / duration, 0, 1),
  };
}

function dataTimeRange(data, fallbackStart = 0, fallbackEnd = 1) {
  const keys = Array.isArray(data?.keys)
    ? data.keys
    : Array.isArray(data?.values)
      ? data.values
      : [];
  if (keys.length === 0) {
    return { start: fallbackStart, end: fallbackEnd };
  }
  const first = Array.isArray(keys[0]) ? keys[0][0] : keys[0]?.time;
  const last = Array.isArray(keys[keys.length - 1])
    ? keys[keys.length - 1][0]
    : keys[keys.length - 1]?.time;
  const start = finiteNumber(first, fallbackStart);
  const end = finiteNumber(last, fallbackEnd);
  return {
    start,
    end: end > start ? end : start + 1e-6,
  };
}

export function evaluateNifPathController(record, timeSeconds) {
  const pathKeys = Array.isArray(record?.pathData?.keys)
    ? record.pathData.keys
    : [];
  const firstPathTime = pathKeys.length > 0
    ? finiteNumber(pathKeys[0]?.time)
    : 0;
  const lastPathTime = pathKeys.length > 1
    ? finiteNumber(pathKeys[pathKeys.length - 1]?.time)
    : firstPathTime + 1;
  const percentRange = dataTimeRange(record?.percentData, 0, 1);
  const controllerTime = sampleNifControllerTime(record, timeSeconds, {
    defaultStart: percentRange.start,
    defaultEnd: percentRange.end,
  });
  const percent = sampleNifScalarKeyframes(
    record?.percentData,
    controllerTime.localTime,
    0,
  );
  const pathTime = firstPathTime
    + clamp(percent, 0, 1) * (lastPathTime - firstPathTime);
  const baseTranslation = Array.isArray(record?.baseTranslation)
    ? record.baseTranslation.map((value) => finiteNumber(value))
    : [0, 0, 0];
  const positionNif = sampleNifVectorKeyframes(
    record?.pathData,
    pathTime,
    baseTranslation,
  );
  const deltaNif = [
    positionNif[0] - baseTranslation[0],
    positionNif[1] - baseTranslation[1],
    positionNif[2] - baseTranslation[2],
  ];
  const linear = Array.isArray(record?.modelLinear) && record.modelLinear.length >= 9
    ? record.modelLinear
    : [1, 0, 0, 0, 0, 1, 0, -1, 0];
  const deltaModel = [
    linear[0] * deltaNif[0] + linear[1] * deltaNif[1] + linear[2] * deltaNif[2],
    linear[3] * deltaNif[0] + linear[4] * deltaNif[1] + linear[5] * deltaNif[2],
    linear[6] * deltaNif[0] + linear[7] * deltaNif[1] + linear[8] * deltaNif[2],
  ];
  return {
    controllerTime,
    percent,
    pathTime,
    positionNif,
    baseTranslationNif: baseTranslation,
    deltaNif,
    deltaModel,
  };
}

export function evaluateNifUvController(record, timeSeconds) {
  const groups = Array.isArray(record?.keyGroups)
    ? record.keyGroups
    : [];
  const nonEmptyGroups = groups.filter((group) => (
    (Array.isArray(group?.keys) && group.keys.length > 0)
    || (Array.isArray(group?.values) && group.values.length > 0)
  ));
  let firstTime = Number.POSITIVE_INFINITY;
  let lastTime = Number.NEGATIVE_INFINITY;
  for (const group of nonEmptyGroups) {
    const range = dataTimeRange(group, 0, 1);
    firstTime = Math.min(firstTime, range.start);
    lastTime = Math.max(lastTime, range.end);
  }
  const defaultStart = Number.isFinite(firstTime) ? firstTime : 0;
  const defaultEnd = Number.isFinite(lastTime) && lastTime > defaultStart
    ? lastTime
    : defaultStart + 1;
  const controllerTime = sampleNifControllerTime(record, timeSeconds, {
    defaultStart,
    defaultEnd,
  });
  const defaults = [0, 0, 1, 1];
  const values = defaults.map((defaultValue, index) => {
    const group = groups.find((entry) => Number(entry?.index) === index)
      ?? groups[index]
      ?? null;
    if (!group) return defaultValue;
    const normalized = Array.isArray(group.keys)
      ? group
      : {
        interpolation: group.interpolation,
        keys: (group.values ?? []).map((raw) => ({
          time: finiteNumber(raw?.[0]),
          value: finiteNumber(raw?.[1]),
          forward: finiteNumber(raw?.[2]),
          backward: finiteNumber(raw?.[3]),
        })),
      };
    return sampleNifScalarKeyframes(
      normalized,
      controllerTime.localTime,
      defaultValue,
    );
  });
  return {
    controllerTime,
    uOffset: values[0],
    vOffset: values[1],
    uScale: values[2],
    vScale: values[3],
    offset: [values[0], values[1]],
    scale: [values[2], values[3]],
    uvTransform: [values[2], values[3], values[0], values[1]],
  };
}

export function evaluateNifAlphaController(record, timeSeconds) {
  const range = dataTimeRange(record?.data, 0, 1);
  const controllerTime = sampleNifControllerTime(record, timeSeconds, {
    defaultStart: range.start,
    defaultEnd: range.end,
  });
  const fallback = clamp(finiteNumber(record?.baseAlpha, 1), 0, 1);
  const alpha = sampleNifScalarKeyframes(
    record?.data,
    controllerTime.localTime,
    fallback,
  );
  const opacity = clamp(finiteNumber(alpha, fallback), 0, 1);
  return {
    controllerTime,
    alpha,
    opacity,
  };
}

function multiplyMat4ColumnMajor(left, right) {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let index = 0; index < 4; index += 1) {
        sum += left[index * 4 + row] * right[column * 4 + index];
      }
      result[column * 4 + row] = sum;
    }
  }
  return result;
}

function transformPointMat4(matrix, point) {
  const x = finiteNumber(point?.[0]);
  const y = finiteNumber(point?.[1]);
  const z = finiteNumber(point?.[2]);
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

function invertUpper3x3ColumnMajor(matrix) {
  const a = finiteNumber(matrix[0]);
  const b = finiteNumber(matrix[4]);
  const c = finiteNumber(matrix[8]);
  const d = finiteNumber(matrix[1]);
  const e = finiteNumber(matrix[5]);
  const f = finiteNumber(matrix[9]);
  const g = finiteNumber(matrix[2]);
  const h = finiteNumber(matrix[6]);
  const i = finiteNumber(matrix[10]);
  const determinant = a * (e * i - f * h)
    - b * (d * i - f * g)
    + c * (d * h - e * g);
  if (Math.abs(determinant) < 1e-12) {
    return null;
  }
  const inverse = 1 / determinant;
  return [
    (e * i - f * h) * inverse,
    (c * h - b * i) * inverse,
    (b * f - c * e) * inverse,
    (f * g - d * i) * inverse,
    (a * i - c * g) * inverse,
    (c * d - a * f) * inverse,
    (d * h - e * g) * inverse,
    (b * g - a * h) * inverse,
    (a * e - b * d) * inverse,
  ];
}

function transformDirectionByRowMatrix(matrix, direction) {
  return [
    matrix[0] * direction[0]
      + matrix[1] * direction[1]
      + matrix[2] * direction[2],
    matrix[3] * direction[0]
      + matrix[4] * direction[1]
      + matrix[5] * direction[2],
    matrix[6] * direction[0]
      + matrix[7] * direction[1]
      + matrix[8] * direction[2],
  ];
}

function normalizeBasisPair(right, up) {
  const normalizedRight = normalizeVector3(right, [1, 0, 0]);
  let normalizedUp = normalizeVector3(up, [0, 1, 0]);
  const projection = (
    normalizedRight[0] * normalizedUp[0]
    + normalizedRight[1] * normalizedUp[1]
    + normalizedRight[2] * normalizedUp[2]
  );
  normalizedUp = normalizeVector3([
    normalizedUp[0] - normalizedRight[0] * projection,
    normalizedUp[1] - normalizedRight[1] * projection,
    normalizedUp[2] - normalizedRight[2] * projection,
  ], [0, 1, 0]);
  return { right: normalizedRight, up: normalizedUp };
}

function localCameraFacingBasis(baseModel, anchorWorld, cameraEye, mode) {
  const eye = [
    finiteNumber(cameraEye?.[0]),
    finiteNumber(cameraEye?.[1]),
    finiteNumber(cameraEye?.[2]),
  ];
  const inverse = invertUpper3x3ColumnMajor(baseModel);
  if (!inverse) return null;
  const forward = normalizeVector3(subtract3(eye, anchorWorld), [0, 0, 1]);
  let worldRight;
  let worldUp;
  if (mode === 1) {
    const horizontal = normalizeVector3([forward[0], 0, forward[2]], [0, 0, 1]);
    worldRight = normalizeVector3(cross3([0, 1, 0], horizontal), [1, 0, 0]);
    worldUp = [0, 1, 0];
  } else {
    worldRight = normalizeVector3(cross3([0, 1, 0], forward), [1, 0, 0]);
    if (Math.hypot(worldRight[0], worldRight[1], worldRight[2]) < 1e-6) {
      worldRight = cross3([0, 0, 1], forward);
    }
    worldUp = normalizeVector3(cross3(forward, worldRight), [0, 1, 0]);
  }
  const localRight = transformDirectionByRowMatrix(inverse, worldRight);
  const localUp = transformDirectionByRowMatrix(inverse, worldUp);
  return normalizeBasisPair(localRight, localUp);
}

function normalizedOriginalBasis(basis) {
  const right = normalizeBasisPair(
    basis?.u ?? [1, 0, 0],
    basis?.v ?? [0, 1, 0],
  );
  const normal = normalizeVector3(
    cross3(right.right, right.up),
    [0, 0, 1],
  );
  return { ...right, normal };
}

export function buildBillboardModelMatrix(
  baseModel,
  anchorLocal,
  cameraEye,
  {
    anchorBase = anchorLocal,
    basis = null,
    mode = 0,
  } = {},
) {
  const base = baseModel instanceof Float32Array
    ? baseModel
    : Float32Array.from(baseModel ?? []);
  if (base.length !== 16) {
    return null;
  }
  const anchor = [
    finiteNumber(anchorLocal?.[0]),
    finiteNumber(anchorLocal?.[1]),
    finiteNumber(anchorLocal?.[2]),
  ];
  const baseAnchor = [
    finiteNumber(anchorBase?.[0], anchor[0]),
    finiteNumber(anchorBase?.[1], anchor[1]),
    finiteNumber(anchorBase?.[2], anchor[2]),
  ];
  const anchorWorld = transformPointMat4(base, anchor);
  const desired = localCameraFacingBasis(base, anchorWorld, cameraEye, mode);
  if (!desired) return null;
  const desiredNormal = normalizeVector3(
    cross3(desired.right, desired.up),
    [0, 0, 1],
  );
  const original = normalizedOriginalBasis(basis);
  const rotation = new Float32Array(9);
  for (let row = 0; row < 3; row += 1) {
    const desiredValues = [desired.right, desired.up, desiredNormal];
    const originalValues = [original.right, original.up, original.normal];
    for (let column = 0; column < 3; column += 1) {
      rotation[row * 3 + column] =
        desiredValues[0][row] * originalValues[0][column]
        + desiredValues[1][row] * originalValues[1][column]
        + desiredValues[2][row] * originalValues[2][column];
    }
  }
  const localMatrix = new Float32Array(16);
  for (let column = 0; column < 3; column += 1) {
    for (let row = 0; row < 3; row += 1) {
      localMatrix[column * 4 + row] = rotation[row * 3 + column];
    }
  }
  const rotatedAnchor = new Float32Array([
    rotation[0] * baseAnchor[0] + rotation[1] * baseAnchor[1]
      + rotation[2] * baseAnchor[2],
    rotation[3] * baseAnchor[0] + rotation[4] * baseAnchor[1]
      + rotation[5] * baseAnchor[2],
    rotation[6] * baseAnchor[0] + rotation[7] * baseAnchor[1]
      + rotation[8] * baseAnchor[2],
  ]);
  localMatrix[12] = anchor[0] - rotatedAnchor[0];
  localMatrix[13] = anchor[1] - rotatedAnchor[1];
  localMatrix[14] = anchor[2] - rotatedAnchor[2];
  localMatrix[15] = 1;
  return multiplyMat4ColumnMajor(base, localMatrix);
}

function applyPathDeltaToModel(baseModel, delta) {
  const matrix = baseModel instanceof Float32Array
    ? new Float32Array(baseModel)
    : Float32Array.from(baseModel ?? []);
  if (matrix.length !== 16) return matrix;
  matrix[12] += (
    matrix[0] * delta[0] + matrix[4] * delta[1] + matrix[8] * delta[2]
  );
  matrix[13] += (
    matrix[1] * delta[0] + matrix[5] * delta[1] + matrix[9] * delta[2]
  );
  matrix[14] += (
    matrix[2] * delta[0] + matrix[6] * delta[1] + matrix[10] * delta[2]
  );
  return matrix;
}

export function applyNifUvTransform(uv, transform) {
  const scaleU = finiteNumber(transform?.[0], 1);
  const scaleV = finiteNumber(transform?.[1], 1);
  const offsetU = finiteNumber(transform?.[2], 0);
  const offsetV = finiteNumber(transform?.[3], 0);
  const u = finiteNumber(uv?.[0]);
  const v = finiteNumber(uv?.[1]);
  return [
    (u - 0.5) * scaleU + 0.5 - offsetU,
    (v - 0.5) * scaleV + 0.5 - offsetV,
  ];
}

export function createNifRuntimeAnimationIndex(runtimeAnimation) {
  if (
    !runtimeAnimation
    || typeof runtimeAnimation !== 'object'
    || runtimeAnimation.format !== NIF_RUNTIME_ANIMATION_FORMAT
  ) {
    return null;
  }
  const pathControllers = new Map(
    (runtimeAnimation.pathControllers ?? []).map((entry) => [entry.id, entry]),
  );
  const uvControllers = new Map(
    (runtimeAnimation.uvControllers ?? []).map((entry) => [entry.id, entry]),
  );
  const alphaControllers = new Map(
    (runtimeAnimation.alphaControllers ?? []).map((entry) => [entry.id, entry]),
  );
  const billboards = new Map(
    (runtimeAnimation.billboards ?? []).map((entry) => [entry.id, entry]),
  );
  if (
    pathControllers.size === 0
    && uvControllers.size === 0
    && alphaControllers.size === 0
    && billboards.size === 0
  ) {
    return null;
  }
  return {
    format: runtimeAnimation.format,
    pathControllers,
    uvControllers,
    alphaControllers,
    billboards,
  };
}

export function evaluateNifPrimitiveRuntime(
  animationIndex,
  primitiveRuntime,
  timeSeconds,
  baseModelMatrix,
  cameraEye,
) {
  const uvTransform = [...NIF_UV_IDENTITY_TRANSFORM];
  const result = {
    modelMatrix: baseModelMatrix,
    uvTransform,
    opacity: null,
    isBillboard: false,
    pathResults: [],
    uvResult: null,
    alphaResult: null,
  };
  if (!animationIndex || !primitiveRuntime || !baseModelMatrix) {
    return result;
  }
  const pathDelta = [0, 0, 0];
  let hasPath = false;
  for (const pathId of primitiveRuntime.pathIds ?? []) {
    const record = animationIndex.pathControllers.get(pathId);
    if (!record) continue;
    const pathResult = evaluateNifPathController(record, timeSeconds);
    result.pathResults.push(pathResult);
    pathDelta[0] += pathResult.deltaModel[0];
    pathDelta[1] += pathResult.deltaModel[1];
    pathDelta[2] += pathResult.deltaModel[2];
    hasPath = true;
  }
  const billboardRecord = Number.isInteger(primitiveRuntime.billboardId)
    ? animationIndex.billboards.get(primitiveRuntime.billboardId) ?? null
    : null;
  if (
    billboardRecord
    && cameraEye
    && Number.isFinite(Number(cameraEye[0]))
    && Number.isFinite(Number(cameraEye[1]))
    && Number.isFinite(Number(cameraEye[2]))
  ) {
    const baseAnchor = [
      finiteNumber(billboardRecord.anchor?.[0]),
      finiteNumber(billboardRecord.anchor?.[1]),
      finiteNumber(billboardRecord.anchor?.[2]),
    ];
    const anchor = [
      finiteNumber(billboardRecord.anchor?.[0]) + pathDelta[0],
      finiteNumber(billboardRecord.anchor?.[1]) + pathDelta[1],
      finiteNumber(billboardRecord.anchor?.[2]) + pathDelta[2],
    ];
    const billboardModel = buildBillboardModelMatrix(
      baseModelMatrix,
      anchor,
      cameraEye,
      {
        anchorBase: baseAnchor,
        basis: billboardRecord.basis,
        mode: finiteNumber(billboardRecord.mode, 0),
      },
    );
    if (billboardModel) {
      result.modelMatrix = billboardModel;
      result.isBillboard = true;
    }
  } else if (hasPath) {
    result.modelMatrix = applyPathDeltaToModel(baseModelMatrix, pathDelta);
  }
  if (Number.isInteger(primitiveRuntime.uvId)) {
    const record = animationIndex.uvControllers.get(primitiveRuntime.uvId);
    if (record) {
      result.uvResult = evaluateNifUvController(record, timeSeconds);
      result.uvTransform = [...result.uvResult.uvTransform];
    }
  }
  if (Number.isInteger(primitiveRuntime.alphaId)) {
    const record = animationIndex.alphaControllers.get(
      primitiveRuntime.alphaId,
    );
    if (record) {
      result.alphaResult = evaluateNifAlphaController(record, timeSeconds);
      result.opacity = result.alphaResult.opacity;
    }
  }
  return result;
}
