import {
  decodeFloat32ArrayBase64,
  decodeUint16ArrayBase64,
} from './character-mesh-format.js';

export const SKELETAL_ANIMATION_FORMAT = 'gayax-kf-skeletal-animation-v1';
export const SKELETAL_ANIMATION_SCHEMA = 1;
export const SKELETAL_QUATERNION_ORDER = 'wxyz';
export const MAX_SKIN_INFLUENCES = 4;

const IDENTITY_MATRIX = Object.freeze([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);
const NIF_TO_WEB_AXES = Object.freeze([0, 2, 1, 3]);
const NIF_TO_WEB_SIGNS = Object.freeze([1, 1, -1, 1]);
const compiledBundleCache = new WeakMap();
const decodedGroupCache = new WeakMap();
const preparedPrimitiveCache = new WeakMap();
const appliedTrackCache = new WeakMap();
const validSamplingScratches = new WeakSet();

export function createSkeletalSamplingScratch() {
  const scratch = {
    keyWindow: new Float64Array(3),
    scalar: new Float32Array(1),
    translation: new Float32Array(3),
    rotationMatrix: new Float32Array(9),
    localMatrix: new Float32Array(16),
    eulerMatrices: new Float32Array(27),
    eulerIntermediate: new Float32Array(9),
    normalizedFirst: new Float64Array(4),
    normalizedSecond: new Float64Array(4),
    quaternionLeft: new Float64Array(4),
    quaternionRight: new Float64Array(4),
    quaternionResult: new Float64Array(4),
  };
  validSamplingScratches.add(scratch);
  return scratch;
}

const DEFAULT_SAMPLING_SCRATCH = createSkeletalSamplingScratch();

function resolveSamplingScratch(scratch) {
  if (scratch === undefined || scratch === null) {
    return DEFAULT_SAMPLING_SCRATCH;
  }
  if (!validSamplingScratches.has(scratch)) {
    throw new TypeError(
      '采样 scratch 必须由 createSkeletalSamplingScratch 创建',
    );
  }
  return scratch;
}

function assertFiniteNumber(value, label) {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} 不是有限数值`);
  }
  return value;
}

function normalizeQuaternionInto(quaternion, target) {
  const w = quaternion[0];
  const x = quaternion[1];
  const y = quaternion[2];
  const z = quaternion[3];
  const length = Math.hypot(w, x, y, z);
  if (!(length > 1e-12)) {
    target[0] = 1;
    target[1] = 0;
    target[2] = 0;
    target[3] = 0;
    return target;
  }
  target[0] = w / length;
  target[1] = x / length;
  target[2] = y / length;
  target[3] = z / length;
  return target;
}

function copyQuaternion(source, target) {
  target[0] = source[0];
  target[1] = source[1];
  target[2] = source[2];
  target[3] = source[3];
}

export function slerpQuaternionInto(
  left,
  right,
  amount,
  target,
  scratch = null,
) {
  if (!(target instanceof Float64Array) || target.length < 4) {
    throw new TypeError('四元数采样目标至少需要 4 个 Float64 元素');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  const first = samplingScratch.normalizedFirst;
  const second = samplingScratch.normalizedSecond;
  normalizeQuaternionInto(left, first);
  normalizeQuaternionInto(right, second);
  const clamped = Math.max(0, Math.min(1, amount));
  if (clamped === 0) {
    copyQuaternion(first, target);
    return target;
  }
  if (clamped === 1) {
    copyQuaternion(second, target);
    return target;
  }

  let dot = first[0] * second[0]
    + first[1] * second[1]
    + first[2] * second[2]
    + first[3] * second[3];
  if (dot < 0) {
    dot = -dot;
    second[0] = -second[0];
    second[1] = -second[1];
    second[2] = -second[2];
    second[3] = -second[3];
  }
  if (dot > 0.9995) {
    target[0] = first[0] + (second[0] - first[0]) * clamped;
    target[1] = first[1] + (second[1] - first[1]) * clamped;
    target[2] = first[2] + (second[2] - first[2]) * clamped;
    target[3] = first[3] + (second[3] - first[3]) * clamped;
    normalizeQuaternionInto(target, target);
    return target;
  }
  const theta = Math.acos(Math.max(-1, Math.min(1, dot)));
  const sinTheta = Math.sin(theta);
  const leftWeight = Math.sin((1 - clamped) * theta) / sinTheta;
  const rightWeight = Math.sin(clamped * theta) / sinTheta;
  target[0] = first[0] * leftWeight + second[0] * rightWeight;
  target[1] = first[1] * leftWeight + second[1] * rightWeight;
  target[2] = first[2] * leftWeight + second[2] * rightWeight;
  target[3] = first[3] * leftWeight + second[3] * rightWeight;
  normalizeQuaternionInto(target, target);
  return target;
}

export function slerpQuaternion(left, right, amount) {
  const target = new Float64Array(4);
  slerpQuaternionInto(left, right, amount, target);
  return [target[0], target[1], target[2], target[3]];
}

export function quaternionToRotationMatrixInto(
  quaternion,
  target,
  scratch = null,
) {
  if (!(target instanceof Float32Array) || target.length < 9) {
    throw new TypeError('旋转矩阵目标至少需要 9 个 Float32 元素');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  normalizeQuaternionInto(quaternion, samplingScratch.normalizedFirst);
  const normalized = samplingScratch.normalizedFirst;
  const w = normalized[0];
  const x = normalized[1];
  const y = normalized[2];
  const z = normalized[3];
  target[0] = 1 - 2 * (y * y + z * z);
  target[1] = 2 * (x * y - w * z);
  target[2] = 2 * (x * z + w * y);
  target[3] = 2 * (x * y + w * z);
  target[4] = 1 - 2 * (x * x + z * z);
  target[5] = 2 * (y * z - w * x);
  target[6] = 2 * (x * z - w * y);
  target[7] = 2 * (y * z + w * x);
  target[8] = 1 - 2 * (x * x + y * y);
  return target;
}

export function quaternionToRotationMatrix(quaternion) {
  const target = new Float32Array(9);
  quaternionToRotationMatrixInto(quaternion, target);
  return target;
}

function multiplyMatrix3Into(
  left,
  leftOffset,
  right,
  rightOffset,
  target,
  targetOffset,
) {
  for (let row = 0; row < 3; row += 1) {
    const leftRow = leftOffset + row * 3;
    for (let column = 0; column < 3; column += 1) {
      target[targetOffset + row * 3 + column] =
        left[leftRow] * right[rightOffset + column]
        + left[leftRow + 1] * right[rightOffset + 3 + column]
        + left[leftRow + 2] * right[rightOffset + 6 + column];
    }
  }
  return target;
}

export function eulerXyzToRotationMatrixInto(
  x,
  y,
  z,
  order,
  target,
  scratch = null,
) {
  if (order !== 0) {
    throw new RangeError(`不支持的 NIF Euler 顺序：${order}`);
  }
  if (!(target instanceof Float32Array) || target.length < 9) {
    throw new TypeError('旋转矩阵目标至少需要 9 个 Float32 元素');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  const matrices = samplingScratch.eulerMatrices;
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  matrices[0] = 1;
  matrices[1] = 0;
  matrices[2] = 0;
  matrices[3] = 0;
  matrices[4] = cx;
  matrices[5] = -sx;
  matrices[6] = 0;
  matrices[7] = sx;
  matrices[8] = cx;
  matrices[9] = cy;
  matrices[10] = 0;
  matrices[11] = sy;
  matrices[12] = 0;
  matrices[13] = 1;
  matrices[14] = 0;
  matrices[15] = -sy;
  matrices[16] = 0;
  matrices[17] = cy;
  matrices[18] = cz;
  matrices[19] = -sz;
  matrices[20] = 0;
  matrices[21] = sz;
  matrices[22] = cz;
  matrices[23] = 0;
  matrices[24] = 0;
  matrices[25] = 0;
  matrices[26] = 1;
  multiplyMatrix3Into(
    matrices,
    18,
    matrices,
    9,
    samplingScratch.eulerIntermediate,
    0,
  );
  multiplyMatrix3Into(
    samplingScratch.eulerIntermediate,
    0,
    matrices,
    0,
    target,
    0,
  );
  return target;
}

export function eulerXyzToRotationMatrix(x, y, z, order = 0) {
  const target = new Float32Array(9);
  eulerXyzToRotationMatrixInto(x, y, z, order, target);
  return target;
}

export function composeNifLocalMatrixInto(
  target,
  translation,
  rotation,
  scale,
  scratch = null,
) {
  if (!(target instanceof Float32Array) || target.length < 16) {
    throw new TypeError('局部矩阵目标至少需要 16 个 Float32 元素');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  const rotationScale = assertFiniteNumber(scale, 'local scale');
  const rotationValues = rotation.length === 9
    ? rotation
    : quaternionToRotationMatrixInto(
      rotation,
      samplingScratch.rotationMatrix,
      samplingScratch,
    );
  target[0] = rotationValues[0] * rotationScale;
  target[1] = rotationValues[1] * rotationScale;
  target[2] = rotationValues[2] * rotationScale;
  target[3] = translation[0];
  target[4] = rotationValues[3] * rotationScale;
  target[5] = rotationValues[4] * rotationScale;
  target[6] = rotationValues[5] * rotationScale;
  target[7] = translation[1];
  target[8] = rotationValues[6] * rotationScale;
  target[9] = rotationValues[7] * rotationScale;
  target[10] = rotationValues[8] * rotationScale;
  target[11] = translation[2];
  target[12] = 0;
  target[13] = 0;
  target[14] = 0;
  target[15] = 1;
  for (let index = 0; index < 16; index += 1) {
    assertFiniteNumber(target[index], `local matrix[${index}]`);
  }
  return target;
}

export function composeNifLocalMatrix(translation, rotation, scale) {
  const target = new Float32Array(16);
  composeNifLocalMatrixInto(target, translation, rotation, scale);
  return target;
}

export function multiplyMatrix4RowOffsets(
  left,
  leftOffset,
  right,
  rightOffset,
  target,
  targetOffset = 0,
) {
  const left00 = left[leftOffset];
  const left01 = left[leftOffset + 1];
  const left02 = left[leftOffset + 2];
  const left03 = left[leftOffset + 3];
  const left10 = left[leftOffset + 4];
  const left11 = left[leftOffset + 5];
  const left12 = left[leftOffset + 6];
  const left13 = left[leftOffset + 7];
  const left20 = left[leftOffset + 8];
  const left21 = left[leftOffset + 9];
  const left22 = left[leftOffset + 10];
  const left23 = left[leftOffset + 11];
  const left30 = left[leftOffset + 12];
  const left31 = left[leftOffset + 13];
  const left32 = left[leftOffset + 14];
  const left33 = left[leftOffset + 15];
  const right00 = right[rightOffset];
  const right01 = right[rightOffset + 1];
  const right02 = right[rightOffset + 2];
  const right03 = right[rightOffset + 3];
  const right10 = right[rightOffset + 4];
  const right11 = right[rightOffset + 5];
  const right12 = right[rightOffset + 6];
  const right13 = right[rightOffset + 7];
  const right20 = right[rightOffset + 8];
  const right21 = right[rightOffset + 9];
  const right22 = right[rightOffset + 10];
  const right23 = right[rightOffset + 11];
  const right30 = right[rightOffset + 12];
  const right31 = right[rightOffset + 13];
  const right32 = right[rightOffset + 14];
  const right33 = right[rightOffset + 15];
  target[targetOffset] =
    left00 * right00 + left01 * right10 + left02 * right20 + left03 * right30;
  target[targetOffset + 1] =
    left00 * right01 + left01 * right11 + left02 * right21 + left03 * right31;
  target[targetOffset + 2] =
    left00 * right02 + left01 * right12 + left02 * right22 + left03 * right32;
  target[targetOffset + 3] =
    left00 * right03 + left01 * right13 + left02 * right23 + left03 * right33;
  target[targetOffset + 4] =
    left10 * right00 + left11 * right10 + left12 * right20 + left13 * right30;
  target[targetOffset + 5] =
    left10 * right01 + left11 * right11 + left12 * right21 + left13 * right31;
  target[targetOffset + 6] =
    left10 * right02 + left11 * right12 + left12 * right22 + left13 * right32;
  target[targetOffset + 7] =
    left10 * right03 + left11 * right13 + left12 * right23 + left13 * right33;
  target[targetOffset + 8] =
    left20 * right00 + left21 * right10 + left22 * right20 + left23 * right30;
  target[targetOffset + 9] =
    left20 * right01 + left21 * right11 + left22 * right21 + left23 * right31;
  target[targetOffset + 10] =
    left20 * right02 + left21 * right12 + left22 * right22 + left23 * right32;
  target[targetOffset + 11] =
    left20 * right03 + left21 * right13 + left22 * right23 + left23 * right33;
  target[targetOffset + 12] =
    left30 * right00 + left31 * right10 + left32 * right20 + left33 * right30;
  target[targetOffset + 13] =
    left30 * right01 + left31 * right11 + left32 * right21 + left33 * right31;
  target[targetOffset + 14] =
    left30 * right02 + left31 * right12 + left32 * right22 + left33 * right32;
  target[targetOffset + 15] =
    left30 * right03 + left31 * right13 + left32 * right23 + left33 * right33;
  return target;
}

export function multiplyMatrix4Row(left, right, target = new Float32Array(16)) {
  multiplyMatrix4RowOffsets(left, 0, right, 0, target, 0);
  return target;
}

export function convertNifRowMatrixToWebglMatrix(
  nifRowMatrix,
  {
    columnMajor = true,
    target = columnMajor ? new Float32Array(16) : new Float32Array(16),
    offset = 0,
  } = {},
) {
  for (let webRow = 0; webRow < 4; webRow += 1) {
    const nifRow = NIF_TO_WEB_AXES[webRow];
    const rowSign = NIF_TO_WEB_SIGNS[webRow];
    for (let webColumn = 0; webColumn < 4; webColumn += 1) {
      const nifColumn = NIF_TO_WEB_AXES[webColumn];
      const columnSign = NIF_TO_WEB_SIGNS[webColumn];
      const value = rowSign * columnSign
        * nifRowMatrix[nifRow * 4 + nifColumn];
      const targetIndex = columnMajor
        ? offset + webColumn * 4 + webRow
        : offset + webRow * 4 + webColumn;
      target[targetIndex] = value;
    }
  }
  return target;
}

function validateBundle(bundle) {
  if (
    !bundle
    || bundle.schema !== SKELETAL_ANIMATION_SCHEMA
    || bundle.format !== SKELETAL_ANIMATION_FORMAT
  ) {
    throw new TypeError('不是受支持的 Gayax 骨骼动画束');
  }
  if (bundle.quaternionOrder !== SKELETAL_QUATERNION_ORDER) {
    throw new TypeError(
      `动画束四元数顺序必须为 ${SKELETAL_QUATERNION_ORDER}，实际 ${bundle.quaternionOrder}`,
    );
  }
}

function validateCompactGroup(group, label) {
  if (!group || typeof group !== 'object') {
    throw new TypeError(`${label} 缺少关键帧组`);
  }
  assertFiniteNumber(group.keyCount, `${label}.keyCount`);
  assertFiniteNumber(group.rowLength, `${label}.rowLength`);
  if (!Number.isInteger(group.keyCount) || group.keyCount < 0) {
    throw new RangeError(`${label}.keyCount 无效`);
  }
  if (!Number.isInteger(group.rowLength) || group.rowLength < 2) {
    throw new RangeError(`${label}.rowLength 无效`);
  }
}

function decodeKeyGroup(group, label = 'keyGroup') {
  validateCompactGroup(group, label);
  const cached = decodedGroupCache.get(group);
  if (cached) return cached;
  const values = decodeFloat32ArrayBase64(group.values);
  const expectedLength = group.keyCount * group.rowLength;
  if (values.length !== expectedLength) {
    throw new RangeError(
      `${label} 浮点数量不匹配：${values.length} != ${expectedLength}`,
    );
  }
  const decoded = {
    group,
    values,
    keyCount: group.keyCount,
    rowLength: group.rowLength,
    interpolation: group.interpolation ?? 1,
  };
  decodedGroupCache.set(group, decoded);
  return decoded;
}

function lowerBoundKey(values, rowLength, keyCount, time) {
  let low = 0;
  let high = keyCount;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (values[middle * rowLength] < time) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

function writeKeyWindow(decoded, time, scratch) {
  const { keyCount, rowLength, values } = decoded;
  if (keyCount === 0) return false;
  const upper = lowerBoundKey(values, rowLength, keyCount, time);
  if (upper <= 0) {
    scratch[0] = 0;
    scratch[1] = 0;
    scratch[2] = 0;
    return true;
  }
  if (upper >= keyCount) {
    scratch[0] = keyCount - 1;
    scratch[1] = keyCount - 1;
    scratch[2] = 0;
    return true;
  }
  const lower = upper - 1;
  const start = values[lower * rowLength];
  const end = values[upper * rowLength];
  const amount = end > start
    ? Math.max(0, Math.min(1, (time - start) / (end - start)))
    : 0;
  scratch[0] = lower;
  scratch[1] = upper;
  scratch[2] = amount;
  return true;
}

function sampleLinearVectorInto(decoded, time, output, scratch) {
  const window = scratch.keyWindow;
  if (!writeKeyWindow(decoded, time, window)) return null;
  const { values, rowLength } = decoded;
  const lowerBase = window[0] * rowLength + 1;
  const upperBase = window[1] * rowLength + 1;
  const amount = window[2];
  for (let index = 0; index < output.length; index += 1) {
    const start = values[lowerBase + index];
    const end = values[upperBase + index];
    output[index] = start + (end - start) * amount;
  }
  return output;
}

function sampleQuaternionVectorInto(decoded, time, target, scratch) {
  const window = scratch.keyWindow;
  if (!writeKeyWindow(decoded, time, window)) return null;
  const { values, rowLength } = decoded;
  const lowerBase = window[0] * rowLength + 1;
  const upperBase = window[1] * rowLength + 1;
  const left = scratch.quaternionLeft;
  const right = scratch.quaternionRight;
  left[0] = values[lowerBase];
  left[1] = values[lowerBase + 1];
  left[2] = values[lowerBase + 2];
  left[3] = values[lowerBase + 3];
  right[0] = values[upperBase];
  right[1] = values[upperBase + 1];
  right[2] = values[upperBase + 2];
  right[3] = values[upperBase + 3];
  return slerpQuaternionInto(
    left,
    right,
    window[2],
    target,
    scratch,
  );
}

export function sampleKeyGroupInto(
  group,
  timeSeconds,
  target,
  label = 'keyGroup',
  scratch = null,
) {
  const decoded = decodeKeyGroup(group, label);
  const time = assertFiniteNumber(timeSeconds, 'timeSeconds');
  const dimensions = group.dimensions;
  if (
    !(target instanceof Float32Array)
    || !Number.isInteger(dimensions)
    || dimensions < 0
    || target.length < dimensions
  ) {
    throw new TypeError('关键帧采样目标 Float32 缓冲区容量不足');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  if (decoded.keyCount === 0) return null;
  const output = dimensions === target.length
    ? target
    : target.subarray(0, dimensions);
  const sampled = sampleLinearVectorInto(
    decoded,
    time,
    output,
    samplingScratch,
  );
  return sampled ? target : null;
}

export function sampleKeyGroup(group, timeSeconds, label = 'keyGroup') {
  const decoded = decodeKeyGroup(group, label);
  const time = assertFiniteNumber(timeSeconds, 'timeSeconds');
  if (decoded.keyCount === 0) return null;
  return sampleLinearVectorInto(
    decoded,
    time,
    new Float32Array(group.dimensions),
    DEFAULT_SAMPLING_SCRATCH,
  );
}

export function sampleRotationTrackInto(
  rotation,
  timeSeconds,
  target,
  scratch = null,
) {
  const time = assertFiniteNumber(timeSeconds, 'timeSeconds');
  if (!(target instanceof Float32Array) || target.length < 9) {
    throw new TypeError('旋转矩阵目标至少需要 9 个 Float32 元素');
  }
  const samplingScratch = resolveSamplingScratch(scratch);
  if (rotation.kind === 'euler') {
    const sampleAxis = (group, label) => (
      sampleKeyGroupInto(
        group,
        time,
        samplingScratch.scalar,
        label,
        samplingScratch,
      )?.[0] ?? 0
    );
    const x = sampleAxis(rotation.x, 'rotation.x');
    const y = sampleAxis(rotation.y, 'rotation.y');
    const z = sampleAxis(rotation.z, 'rotation.z');
    eulerXyzToRotationMatrixInto(
      x,
      y,
      z,
      rotation.order,
      target,
      samplingScratch,
    );
    for (let index = 0; index < 9; index += 1) {
      assertFiniteNumber(target[index], `euler matrix[${index}]`);
    }
    return target;
  }
  if (rotation.kind !== 'quaternion') {
    throw new TypeError(`不支持的旋转轨道类型：${rotation.kind}`);
  }
  const decoded = decodeKeyGroup(rotation, 'rotation');
  const quaternion = sampleQuaternionVectorInto(
    decoded,
    time,
    samplingScratch.quaternionResult,
    samplingScratch,
  );
  if (quaternion) {
    return quaternionToRotationMatrixInto(
      quaternion,
      target,
      samplingScratch,
    );
  }
  samplingScratch.quaternionResult[0] = 1;
  samplingScratch.quaternionResult[1] = 0;
  samplingScratch.quaternionResult[2] = 0;
  samplingScratch.quaternionResult[3] = 0;
  return quaternionToRotationMatrixInto(
    samplingScratch.quaternionResult,
    target,
    samplingScratch,
  );
}

export function sampleRotationTrack(rotation, timeSeconds) {
  const target = new Float32Array(9);
  sampleRotationTrackInto(rotation, timeSeconds, target);
  return target;
}

export function sampleTranslationTrackInto(
  translation,
  timeSeconds,
  target,
  scratch = null,
) {
  return sampleKeyGroupInto(
    translation,
    timeSeconds,
    target,
    'translation',
    scratch,
  );
}

export function sampleTranslationTrack(translation, timeSeconds) {
  const target = new Float32Array(translation.dimensions);
  return sampleTranslationTrackInto(translation, timeSeconds, target);
}

export function sampleScaleTrackInto(
  scale,
  timeSeconds,
  target,
  scratch = null,
) {
  const samplingScratch = resolveSamplingScratch(scratch);
  const output = target ?? samplingScratch.scalar;
  const sampled = sampleKeyGroupInto(
    scale,
    timeSeconds,
    output,
    'scale',
    samplingScratch,
  );
  if (sampled) return sampled;
  output[0] = 1;
  return output;
}

export function sampleScaleTrackValue(
  scale,
  timeSeconds,
  scratch = null,
) {
  const samplingScratch = resolveSamplingScratch(scratch);
  return sampleScaleTrackInto(
    scale,
    timeSeconds,
    samplingScratch.scalar,
    samplingScratch,
  )[0];
}

export function sampleScaleTrack(scale, timeSeconds) {
  return sampleScaleTrackValue(scale, timeSeconds);
}

function compileAction(actionName, action) {
  return {
    name: actionName,
    raw: action,
    duration: action.duration,
    loop: Boolean(action.loop),
    source: action.source,
    tracks: action.tracks,
  };
}

function compilePrimitive(primitive) {
  const cached = preparedPrimitiveCache.get(primitive);
  if (cached) return cached;
  const bindMatrices = decodeFloat32ArrayBase64(primitive.bindMatrices);
  const boneIndices = decodeUint16ArrayBase64(primitive.boneIndices);
  const boneWeights = decodeFloat32ArrayBase64(primitive.boneWeights);
  const expectedBindLength = primitive.bindMatrixCount * 16;
  if (bindMatrices.length !== expectedBindLength) {
    throw new RangeError(
      `bindMatrices 长度不匹配：${bindMatrices.length} != ${expectedBindLength}`,
    );
  }
  if (boneIndices.length !== primitive.vertexCount * MAX_SKIN_INFLUENCES) {
    throw new RangeError(
      `boneIndices 长度不匹配：${boneIndices.length}`,
    );
  }
  if (boneWeights.length !== primitive.vertexCount * MAX_SKIN_INFLUENCES) {
    throw new RangeError(
      `boneWeights 长度不匹配：${boneWeights.length}`,
    );
  }
  for (let vertex = 0; vertex < primitive.vertexCount; vertex += 1) {
    let sum = 0;
    for (let slot = 0; slot < MAX_SKIN_INFLUENCES; slot += 1) {
      const boneIndex = boneIndices[
        vertex * MAX_SKIN_INFLUENCES + slot
      ];
      const weight = boneWeights[
        vertex * MAX_SKIN_INFLUENCES + slot
      ];
      if (boneIndex >= primitive.bindMatrixCount) {
        throw new RangeError(
          `骨骼索引越界：${boneIndex} >= ${primitive.bindMatrixCount}`,
        );
      }
      assertFiniteNumber(weight, `boneWeights[${vertex * 4 + slot}]`);
      if (weight < 0) {
        throw new RangeError(`蒙皮权重为负：${weight}`);
      }
      sum += weight;
    }
    if (Math.abs(sum - 1) > 1e-4) {
      throw new RangeError(`顶点 ${vertex} 权重和未归一化：${sum}`);
    }
  }
  const compiled = {
    raw: primitive,
    shapeBlockIndex: primitive.shapeBlockIndex,
    vertexCount: primitive.vertexCount,
    bindMatrixCount: primitive.bindMatrixCount,
    bindMatrices,
    boneIndices,
    boneWeights,
    binding: primitive.binding,
  };
  preparedPrimitiveCache.set(primitive, compiled);
  return compiled;
}

function topologicalNodeOrder(nodes) {
  const order = [];
  const state = new Uint8Array(nodes.length);
  const visit = (index) => {
    if (state[index] === 2) return;
    if (state[index] === 1) {
      throw new Error(`骨架节点层级存在环：#${index}`);
    }
    state[index] = 1;
    const parent = nodes[index].parent;
    if (parent >= 0) visit(parent);
    state[index] = 2;
    order.push(index);
  };
  for (let index = 0; index < nodes.length; index += 1) visit(index);
  return order;
}

function compileLod(lod, boneCount) {
  const nodes = lod.nodes;
  const topologicalOrder = topologicalNodeOrder(nodes);
  const nodeNameCounts = new Map();
  for (const node of nodes) {
    if (!node.name || node.name.startsWith('__')) continue;
    nodeNameCounts.set(node.name, (nodeNameCounts.get(node.name) ?? 0) + 1);
  }
  const nodeNameToIndex = new Map();
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (nodeNameCounts.get(node.name) === 1) {
      nodeNameToIndex.set(node.name, index);
    }
  }
  const restLocals = nodes.map((node) => composeNifLocalMatrix(
    node.translation,
    node.rotation,
    node.scale,
  ));
  const restWorld = new Float32Array(nodes.length * 16);
  for (const index of topologicalOrder) {
    const node = nodes[index];
    if (node.parent < 0) {
      restWorld.set(restLocals[index], index * 16);
    } else {
      multiplyMatrix4Row(
        restWorld.subarray(node.parent * 16, node.parent * 16 + 16),
        restLocals[index],
        restWorld.subarray(index * 16, index * 16 + 16),
      );
    }
  }
  const primitives = new Map();
  const primitiveById = new Map();
  for (const [key, primitive] of Object.entries(lod.primitives ?? {})) {
    if (primitive.bindMatrixCount !== boneCount) {
      throw new RangeError(
        `LOD ${lod.index} primitive ${key} 骨骼数不匹配：`
          + `${primitive.bindMatrixCount} != ${boneCount}`,
      );
    }
    primitives.set(Number(key), primitive);
    primitiveById.set(String(key), primitive);
  }
  return {
    index: lod.index,
    raw: lod,
    nodes,
    bones: lod.bones,
    boneNodeIndices: lod.bones.map((bone) => bone.nodeIndex),
    topologicalOrder,
    nodeNameToIndex,
    duplicateNodeNames: [...nodeNameCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([name]) => name),
    restLocals,
    restWorld,
    primitives,
    primitiveById,
  };
}

function compileModel(bundle, assetId, model) {
  const lods = model.lods.map((lod) => compileLod(lod, lod.bones.length));
  return {
    characterId: bundle.characterId,
    assetId,
    raw: model,
    lods,
    lodsByIndex: new Map(lods.map((lod) => [lod.index, lod])),
  };
}

export function compileAnimationBundle(bundle) {
  const cached = compiledBundleCache.get(bundle);
  if (cached) return cached;
  validateBundle(bundle);
  const actions = {};
  for (const [name, action] of Object.entries(bundle.actions ?? {})) {
    actions[name] = compileAction(name, action);
  }
  const models = {};
  for (const [assetId, model] of Object.entries(bundle.models ?? {})) {
    models[assetId] = compileModel(bundle, assetId, model);
  }
  const diagnostics = summarizeBundle(bundle);
  const compiled = {
    schema: bundle.schema,
    format: bundle.format,
    characterId: bundle.characterId,
    category: bundle.category,
    quaternionOrder: bundle.quaternionOrder,
    coordinateSystem: bundle.coordinateSystem,
    raw: bundle,
    actions,
    models,
    diagnostics,
  };
  compiledBundleCache.set(bundle, compiled);
  return compiled;
}

function summarizeBundle(bundle) {
  let tracks = 0;
  let eulerTracks = 0;
  let tbcRotationTracks = 0;
  let quadraticGroups = 0;
  let tbcGroups = 0;
  let missingActions = 0;
  const rotationTypes = {};
  const interpolationTypes = {};
  for (const [name, action] of Object.entries(bundle.actions ?? {})) {
    if (!action?.tracks?.length) missingActions += 1;
    for (const track of action?.tracks ?? []) {
      tracks += 1;
      if (track.rotation?.kind === 'euler') {
        eulerTracks += 1;
      } else if (track.rotation) {
        rotationTypes[track.rotation.rotationType] = (
          (rotationTypes[track.rotation.rotationType] ?? 0) + 1
        );
        if (track.rotation.rotationType === 3) tbcRotationTracks += 1;
      }
      for (const group of [track.translation, track.scale]) {
        if (!group) continue;
        interpolationTypes[group.interpolation] = (
          (interpolationTypes[group.interpolation] ?? 0) + 1
        );
        if (group.interpolation === 2) quadraticGroups += 1;
        if (group.interpolation === 3) tbcGroups += 1;
      }
    }
  }
  return {
    actions: Object.keys(bundle.actions ?? {}).length,
    tracks,
    eulerTracks,
    tbcRotationTracks,
    quadraticGroups,
    tbcGroups,
    rotationTypes,
    interpolationTypes,
    emptyActions: missingActions,
    interpolationApproximation:
      'TBC/二次切线和 Euler 轨道按原始关键帧姿态线性或球面插值；原始切线仍保留在导入证据中。',
  };
}

export function prepareSkeletalAnimation(
  bundle,
  assetId,
  { lodIndex = 0 } = {},
) {
  const compiled = compileAnimationBundle(bundle);
  const model = compiled.models[assetId];
  if (!model) {
    throw new RangeError(
      `动画束 ${compiled.characterId} 不包含模型 ${assetId}`,
    );
  }
  const lod = model.lodsByIndex.get(lodIndex) ?? model.lods[0];
  if (!lod) throw new RangeError(`模型 ${assetId} 没有 LOD ${lodIndex}`);
  return {
    ...lod,
    characterId: compiled.characterId,
    assetId,
    compiled,
    model,
    lod,
    preparedLod: lod,
    lodIndex: lod.index,
    actions: compiled.actions,
    availableActions: Object.keys(compiled.actions),
    diagnostics: compiled.diagnostics,
  };
}

function resolvePreparedLod(prepared, options = {}) {
  if (Array.isArray(prepared?.lods)) {
    const lodIndex = options.lodIndex ?? prepared.lodIndex ?? 0;
    const lod = prepared.lods.find((entry) => entry.index === lodIndex)
      ?? prepared.lods[0];
    if (!lod) throw new RangeError('准备的骨骼模型没有 LOD');
    return lod;
  }
  if (prepared?.nodes && prepared?.bones) return prepared;
  throw new TypeError('需要 prepareSkeletalAnimation 的返回值或编译后的 LOD');
}

function resolvePreparedPrimitive(lod, primitiveReference) {
  if (primitiveReference == null) return null;
  if (typeof primitiveReference === 'number') {
    return lod.primitives.get(primitiveReference) ?? null;
  }
  if (typeof primitiveReference === 'string') {
    if (/^\d+$/.test(primitiveReference)) {
      return lod.primitiveById.get(primitiveReference)
        ?? lod.primitives.get(Number(primitiveReference))
        ?? null;
    }
    for (const primitive of lod.primitives.values()) {
      if (primitive.raw?.id === primitiveReference) return primitive;
    }
    return null;
  }
  if (typeof primitiveReference === 'object') {
    if (primitiveReference.bindMatrices) return primitiveReference;
    const blockIndex = primitiveReference.shapeBlockIndex;
    if (blockIndex !== undefined) {
      return lod.primitives.get(blockIndex) ?? null;
    }
  }
  return null;
}

function resolvedTracksFor(prepared, lod, action) {
  let modelCache = appliedTrackCache.get(action);
  if (!modelCache) {
    modelCache = new WeakMap();
    appliedTrackCache.set(action, modelCache);
  }
  const cached = modelCache.get(prepared);
  if (cached) return cached;
  const trackByNodeIndex = new Map();
  let unmatchedTracks = 0;
  let duplicateTargetTracks = 0;
  for (const track of action.tracks ?? []) {
    const nodeIndex = lod.nodeNameToIndex.get(track.target);
    if (nodeIndex === undefined) {
      unmatchedTracks += 1;
      if (lod.duplicateNodeNames.includes(track.target)) {
        duplicateTargetTracks += 1;
      }
      continue;
    }
    trackByNodeIndex.set(nodeIndex, track);
  }
  const resolved = {
    trackByNodeIndex,
    matchedTracks: trackByNodeIndex.size,
    unmatchedTracks,
    duplicateTargetTracks,
  };
  modelCache.set(prepared, resolved);
  return resolved;
}

export function buildSkeletalPoseInto(
  prepared,
  actionName,
  timeSeconds,
  target = null,
  options = {},
) {
  const lod = resolvePreparedLod(prepared, options);
  const actions = prepared.actions ?? prepared.compiled?.actions ?? null;
  if (!actions) {
    throw new TypeError('准备对象缺少 actions；请使用 prepareSkeletalAnimation 返回值');
  }
  const requestedActionName = actionName ?? null;
  let resolved = requestedActionName;
  let action = resolved ? actions[resolved] ?? null : null;
  let fallbackAction = null;
  if (!action && options.fallbackAction !== null) {
    const fallbackName = options.fallbackAction ?? 'idle';
    if (fallbackName && actions[fallbackName]) {
      resolved = fallbackName;
      action = actions[fallbackName];
      fallbackAction = fallbackName;
    }
  }
  const expectedWorldLength = lod.nodes.length * 16;
  const worldMatrices = (
    target?.worldMatrices instanceof Float32Array
    && target.worldMatrices.length === expectedWorldLength
  )
    ? target.worldMatrices
    : new Float32Array(expectedWorldLength);
  const pose = target?.pose && typeof target.pose === 'object'
    ? target.pose
    : {};
  const diagnostics = (
    pose.diagnostics && typeof pose.diagnostics === 'object'
  )
    ? pose.diagnostics
    : {};
  const localScratch = (
    target?.localMatrix instanceof Float32Array
    && target.localMatrix.length >= 16
  )
    ? target.localMatrix
    : DEFAULT_SAMPLING_SCRATCH.localMatrix;
  const samplingScratch = resolveSamplingScratch(
    options.scratch ?? target?.samplingScratch,
  );
  const requestedTime = assertFiniteNumber(timeSeconds, 'timeSeconds');
  pose.requestedActionName = requestedActionName;
  pose.requestedTime = requestedTime;
  pose.worldMatrices = worldMatrices;
  pose.diagnostics = diagnostics;
  diagnostics.interpolationApproximation = true;

  if (!action) {
    worldMatrices.set(lod.restWorld);
    pose.actionName = null;
    pose.fallbackAction = null;
    pose.fallbackReason = requestedActionName
      ? 'ACTION_NOT_FOUND'
      : 'BIND_POSE';
    pose.loop = false;
    pose.duration = 0;
    pose.sampledTime = 0;
    pose.phase = 0;
    diagnostics.matchedTracks = 0;
    diagnostics.unmatchedTracks = 0;
    diagnostics.duplicateTargetTracks = 0;
    return pose;
  }

  const loop = options.loop === undefined ? action.loop : Boolean(options.loop);
  const duration = action.duration;
  let sampledTime = 0;
  let phase = 0;
  if (duration > 0) {
    if (loop) {
      sampledTime = ((requestedTime % duration) + duration) % duration;
      phase = sampledTime / duration;
    } else {
      sampledTime = Math.max(0, Math.min(duration, requestedTime));
      phase = sampledTime / duration;
    }
  }
  const trackResolution = resolvedTracksFor(prepared, lod, action);
  for (const nodeIndex of lod.topologicalOrder) {
    const node = lod.nodes[nodeIndex];
    const track = trackResolution.trackByNodeIndex.get(nodeIndex);
    let localMatrix = lod.restLocals[nodeIndex];
    if (track) {
      let rotation = node.rotation;
      let translation = node.translation;
      let scale = node.scale;
      if (track.rotation) {
        sampleRotationTrackInto(
          track.rotation,
          sampledTime,
          samplingScratch.rotationMatrix,
          samplingScratch,
        );
        rotation = samplingScratch.rotationMatrix;
      }
      if (track.translation) {
        const sampledTranslation = sampleTranslationTrackInto(
          track.translation,
          sampledTime,
          samplingScratch.translation,
          samplingScratch,
        );
        if (sampledTranslation) translation = sampledTranslation;
      }
      if (track.scale) {
        scale = sampleScaleTrackValue(
          track.scale,
          sampledTime,
          samplingScratch,
        );
      }
      localMatrix = composeNifLocalMatrixInto(
        localScratch,
        translation,
        rotation,
        scale,
        samplingScratch,
      );
    }
    if (node.parent < 0) {
      worldMatrices.set(localMatrix, nodeIndex * 16);
    } else {
      multiplyMatrix4RowOffsets(
        worldMatrices,
        node.parent * 16,
        localMatrix,
        0,
        worldMatrices,
        nodeIndex * 16,
      );
    }
  }
  for (let index = 0; index < worldMatrices.length; index += 1) {
    assertFiniteNumber(worldMatrices[index], `worldMatrices[${index}]`);
  }
  pose.actionName = resolved;
  pose.fallbackAction = fallbackAction;
  pose.fallbackReason = fallbackAction ? 'ACTION_NOT_FOUND' : null;
  pose.loop = loop;
  pose.duration = duration;
  pose.sampledTime = sampledTime;
  pose.phase = phase;
  diagnostics.matchedTracks = trackResolution.matchedTracks;
  diagnostics.unmatchedTracks = trackResolution.unmatchedTracks;
  diagnostics.duplicateTargetTracks = trackResolution.duplicateTargetTracks;
  return pose;
}

export function buildSkeletalPose(
  prepared,
  actionName,
  timeSeconds,
  options = {},
) {
  return buildSkeletalPoseInto(
    prepared,
    actionName,
    timeSeconds,
    null,
    options,
  );
}

export function createPrimitivePalettePlan(
  prepared,
  primitiveReference,
  { lodIndex } = {},
) {
  const lod = resolvePreparedLod(prepared, { lodIndex });
  const primitive = resolvePreparedPrimitive(lod, primitiveReference);
  if (!primitive) {
    throw new RangeError('未找到指定的蒙皮 primitive');
  }
  const compiled = compilePrimitive(primitive);
  const boneNodeIndices = new Int32Array(compiled.bindMatrixCount);
  for (let boneIndex = 0; boneIndex < compiled.bindMatrixCount; boneIndex += 1) {
    boneNodeIndices[boneIndex] = lod.boneNodeIndices[boneIndex];
  }
  return {
    compiled,
    boneNodeIndices,
    expectedWorldMatrixCount: lod.nodes.length * 16,
  };
}

export function computePalettePlanInto(
  plan,
  worldMatrices,
  target,
  offset = 0,
  scratch = new Float32Array(16),
  columnMajor = true,
) {
  if (!plan?.compiled || !(plan.boneNodeIndices instanceof Int32Array)) {
    throw new TypeError('无效的蒙皮调色板计划');
  }
  if (!(worldMatrices instanceof Float32Array) && !Array.isArray(worldMatrices)) {
    throw new TypeError('worldMatrices 必须是 Float32Array 或普通数组');
  }
  if (worldMatrices.length !== plan.expectedWorldMatrixCount) {
    throw new RangeError(
      `worldMatrices 长度不匹配：${worldMatrices.length} != ${plan.expectedWorldMatrixCount}`,
    );
  }
  const paletteLength = plan.compiled.bindMatrixCount * 16;
  if (
    target == null
    || !Number.isInteger(offset)
    || offset < 0
    || offset + paletteLength > target.length
  ) {
    throw new RangeError('调色板目标缓冲区越界');
  }
  if (!(scratch instanceof Float32Array) || scratch.length < 16) {
    throw new TypeError('调色板临时矩阵至少需要 16 个浮点数');
  }
  for (
    let boneIndex = 0;
    boneIndex < plan.compiled.bindMatrixCount;
    boneIndex += 1
  ) {
    const nodeIndex = plan.boneNodeIndices[boneIndex];
    multiplyMatrix4RowOffsets(
      nodeIndex >= 0 ? worldMatrices : IDENTITY_MATRIX,
      nodeIndex >= 0 ? nodeIndex * 16 : 0,
      plan.compiled.bindMatrices,
      boneIndex * 16,
      scratch,
      0,
    );
    convertNifRowMatrixToWebglMatrix(scratch, {
      columnMajor,
      target,
      offset: offset + boneIndex * 16,
    });
  }
  return target;
}

export function computePrimitivePalette(
  prepared,
  worldMatrices,
  primitiveReference,
  options = {},
) {
  const plan = createPrimitivePalettePlan(prepared, primitiveReference, {
    lodIndex: options.lodIndex,
  });
  const palette = new Float32Array(plan.compiled.bindMatrixCount * 16);
  computePalettePlanInto(
    plan,
    worldMatrices,
    palette,
    0,
    undefined,
    options.columnMajor !== false,
  );
  return palette;
}

export function buildBonePalette(
  prepared,
  pose,
  primitiveReference,
  options = {},
) {
  return computePrimitivePalette(
    prepared,
    pose.worldMatrices,
    primitiveReference,
    options,
  );
}

export function getBonePaletteTextureLayout(
  prepared,
  primitiveReference,
  options = {},
) {
  const lod = resolvePreparedLod(prepared, options);
  const primitive = resolvePreparedPrimitive(lod, primitiveReference);
  if (!primitive) throw new RangeError('未找到指定的蒙皮 primitive');
  const compiled = compilePrimitive(primitive);
  return {
    boneCount: compiled.bindMatrixCount,
    columns: compiled.bindMatrixCount * 4,
    rows: 1,
    bytesPerRow: compiled.bindMatrixCount * 4 * 4 * 4,
    columnMajor: true,
  };
}

function transformPointColumnMajor(palette, matrixOffset, point) {
  const [x, y, z] = point;
  return [
    palette[matrixOffset] * x
      + palette[matrixOffset + 4] * y
      + palette[matrixOffset + 8] * z
      + palette[matrixOffset + 12],
    palette[matrixOffset + 1] * x
      + palette[matrixOffset + 5] * y
      + palette[matrixOffset + 9] * z
      + palette[matrixOffset + 13],
    palette[matrixOffset + 2] * x
      + palette[matrixOffset + 6] * y
      + palette[matrixOffset + 10] * z
      + palette[matrixOffset + 14],
  ];
}

function transformPointRowMajor(matrix, matrixOffset, point) {
  const [x, y, z] = point;
  return [
    matrix[matrixOffset] * x
      + matrix[matrixOffset + 1] * y
      + matrix[matrixOffset + 2] * z
      + matrix[matrixOffset + 3],
    matrix[matrixOffset + 4] * x
      + matrix[matrixOffset + 5] * y
      + matrix[matrixOffset + 6] * z
      + matrix[matrixOffset + 7],
    matrix[matrixOffset + 8] * x
      + matrix[matrixOffset + 9] * y
      + matrix[matrixOffset + 10] * z
      + matrix[matrixOffset + 11],
  ];
}

export function skinVertex(
  positions,
  primitive,
  palette,
  vertexIndex,
  { columnMajor = true } = {},
) {
  const compiled = compilePrimitive(primitive);
  if (!Number.isInteger(vertexIndex) || vertexIndex < 0 || vertexIndex >= compiled.vertexCount) {
    throw new RangeError(`顶点索引越界：${vertexIndex}`);
  }
  if (palette.length !== compiled.bindMatrixCount * 16) {
    throw new RangeError('调色板矩阵长度与骨骼数不匹配');
  }
  const base = vertexIndex * 3;
  const point = [
    positions[base],
    positions[base + 1],
    positions[base + 2],
  ];
  const result = [0, 0, 0];
  let weightSum = 0;
  for (let slot = 0; slot < MAX_SKIN_INFLUENCES; slot += 1) {
    const influenceIndex = vertexIndex * MAX_SKIN_INFLUENCES + slot;
    const weight = compiled.boneWeights[influenceIndex];
    if (!(weight > 0)) continue;
    const boneIndex = compiled.boneIndices[influenceIndex];
    const transformed = columnMajor
      ? transformPointColumnMajor(palette, boneIndex * 16, point)
      : transformPointRowMajor(palette, boneIndex * 16, point);
    result[0] += transformed[0] * weight;
    result[1] += transformed[1] * weight;
    result[2] += transformed[2] * weight;
    weightSum += weight;
  }
  if (!(weightSum > 0)) {
    throw new RangeError(`顶点 ${vertexIndex} 没有有效权重`);
  }
  return [
    result[0] / weightSum,
    result[1] / weightSum,
    result[2] / weightSum,
  ];
}

export function skinNormal(
  normals,
  primitive,
  palette,
  vertexIndex,
  { columnMajor = true } = {},
) {
  const compiled = compilePrimitive(primitive);
  if (!Number.isInteger(vertexIndex) || vertexIndex < 0 || vertexIndex >= compiled.vertexCount) {
    throw new RangeError(`顶点索引越界：${vertexIndex}`);
  }
  const resultPoint = [0, 0, 0];
  let weightSum = 0;
  for (let slot = 0; slot < MAX_SKIN_INFLUENCES; slot += 1) {
    const influenceIndex = vertexIndex * MAX_SKIN_INFLUENCES + slot;
    const weight = compiled.boneWeights[influenceIndex];
    if (!(weight > 0)) continue;
    const boneIndex = compiled.boneIndices[influenceIndex];
    const offset = boneIndex * 16;
    const base = vertexIndex * 3;
    const x = normals[base];
    const y = normals[base + 1];
    const z = normals[base + 2];
    let nx;
    let ny;
    let nz;
    if (columnMajor) {
      nx = palette[offset] * x + palette[offset + 4] * y + palette[offset + 8] * z;
      ny = palette[offset + 1] * x + palette[offset + 5] * y + palette[offset + 9] * z;
      nz = palette[offset + 2] * x + palette[offset + 6] * y + palette[offset + 10] * z;
    } else {
      nx = palette[offset] * x + palette[offset + 1] * y + palette[offset + 2] * z;
      ny = palette[offset + 4] * x + palette[offset + 5] * y + palette[offset + 6] * z;
      nz = palette[offset + 8] * x + palette[offset + 9] * y + palette[offset + 10] * z;
    }
    resultPoint[0] += nx * weight;
    resultPoint[1] += ny * weight;
    resultPoint[2] += nz * weight;
    weightSum += weight;
  }
  if (!(weightSum > 0)) return [0, 1, 0];
  const x = resultPoint[0] / weightSum;
  const y = resultPoint[1] / weightSum;
  const z = resultPoint[2] / weightSum;
  const length = Math.hypot(x, y, z);
  return length > 1e-12 ? [x / length, y / length, z / length] : [0, 1, 0];
}

export function computeSkinnedBounds(
  positions,
  primitive,
  palette,
  options = {},
) {
  const compiled = compilePrimitive(primitive);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let vertex = 0; vertex < compiled.vertexCount; vertex += 1) {
    const point = skinVertex(
      positions,
      primitive,
      palette,
      vertex,
      options,
    );
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  }
  return {
    min,
    max,
    size: [
      max[0] - min[0],
      max[1] - min[1],
      max[2] - min[2],
    ],
  };
}

export function mergeSkinnedBounds(boundsList) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let count = 0;
  for (const bounds of boundsList) {
    if (!bounds) continue;
    count += 1;
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], bounds.min[axis]);
      max[axis] = Math.max(max[axis], bounds.max[axis]);
    }
  }
  if (!count) return null;
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  };
}

