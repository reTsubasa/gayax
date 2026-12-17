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

function assertFiniteNumber(value, label) {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} 不是有限数值`);
  }
  return value;
}

function normalizeQuaternion(quaternion) {
  const w = quaternion[0];
  const x = quaternion[1];
  const y = quaternion[2];
  const z = quaternion[3];
  const length = Math.hypot(w, x, y, z);
  if (!(length > 1e-12)) return [1, 0, 0, 0];
  return [w / length, x / length, y / length, z / length];
}

export function slerpQuaternion(left, right, amount) {
  const first = normalizeQuaternion(left);
  let second = normalizeQuaternion(right);
  const clamped = Math.max(0, Math.min(1, amount));
  if (clamped === 0) return first;
  if (clamped === 1) return second;

  let dot = first[0] * second[0]
    + first[1] * second[1]
    + first[2] * second[2]
    + first[3] * second[3];
  if (dot < 0) {
    dot = -dot;
    second = [-second[0], -second[1], -second[2], -second[3]];
  }
  if (dot > 0.9995) {
    return normalizeQuaternion([
      first[0] + (second[0] - first[0]) * clamped,
      first[1] + (second[1] - first[1]) * clamped,
      first[2] + (second[2] - first[2]) * clamped,
      first[3] + (second[3] - first[3]) * clamped,
    ]);
  }
  const theta = Math.acos(Math.max(-1, Math.min(1, dot)));
  const sinTheta = Math.sin(theta);
  const leftWeight = Math.sin((1 - clamped) * theta) / sinTheta;
  const rightWeight = Math.sin(clamped * theta) / sinTheta;
  return normalizeQuaternion([
    first[0] * leftWeight + second[0] * rightWeight,
    first[1] * leftWeight + second[1] * rightWeight,
    first[2] * leftWeight + second[2] * rightWeight,
    first[3] * leftWeight + second[3] * rightWeight,
  ]);
}

export function quaternionToRotationMatrix(quaternion) {
  const [w, x, y, z] = normalizeQuaternion(quaternion);
  return new Float32Array([
    1 - 2 * (y * y + z * z),
    2 * (x * y - w * z),
    2 * (x * z + w * y),
    2 * (x * y + w * z),
    1 - 2 * (x * x + z * z),
    2 * (y * z - w * x),
    2 * (x * z - w * y),
    2 * (y * z + w * x),
    1 - 2 * (x * x + y * y),
  ]);
}

function multiplyMatrix3(left, right) {
  const result = new Float32Array(9);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      result[row * 3 + column] =
        left[row * 3] * right[column]
        + left[row * 3 + 1] * right[3 + column]
        + left[row * 3 + 2] * right[6 + column];
    }
  }
  return result;
}

export function eulerXyzToRotationMatrix(x, y, z, order = 0) {
  if (order !== 0) {
    throw new RangeError(`不支持的 NIF Euler 顺序：${order}`);
  }
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  const rotationX = new Float32Array([
    1, 0, 0,
    0, cx, -sx,
    0, sx, cx,
  ]);
  const rotationY = new Float32Array([
    cy, 0, sy,
    0, 1, 0,
    -sy, 0, cy,
  ]);
  const rotationZ = new Float32Array([
    cz, -sz, 0,
    sz, cz, 0,
    0, 0, 1,
  ]);
  return multiplyMatrix3(
    multiplyMatrix3(rotationZ, rotationY),
    rotationX,
  );
}

export function composeNifLocalMatrix(translation, rotation, scale) {
  const rotationScale = assertFiniteNumber(scale, 'local scale');
  const rotationValues = rotation.length === 9
    ? rotation
    : quaternionToRotationMatrix(rotation);
  const matrix = new Float32Array([
    rotationValues[0] * rotationScale,
    rotationValues[1] * rotationScale,
    rotationValues[2] * rotationScale,
    translation[0],
    rotationValues[3] * rotationScale,
    rotationValues[4] * rotationScale,
    rotationValues[5] * rotationScale,
    translation[1],
    rotationValues[6] * rotationScale,
    rotationValues[7] * rotationScale,
    rotationValues[8] * rotationScale,
    translation[2],
    0, 0, 0, 1,
  ]);
  for (let index = 0; index < matrix.length; index += 1) {
    assertFiniteNumber(matrix[index], `local matrix[${index}]`);
  }
  return matrix;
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

function keyWindow(decoded, time) {
  const { keyCount, rowLength, values } = decoded;
  if (keyCount === 0) return null;
  const upper = lowerBoundKey(values, rowLength, keyCount, time);
  if (upper <= 0) {
    return { lower: 0, upper: 0, amount: 0 };
  }
  if (upper >= keyCount) {
    return { lower: keyCount - 1, upper: keyCount - 1, amount: 0 };
  }
  const lower = upper - 1;
  const start = values[lower * rowLength];
  const end = values[upper * rowLength];
  const amount = end > start
    ? Math.max(0, Math.min(1, (time - start) / (end - start)))
    : 0;
  return { lower, upper, amount };
}

function sampleLinearVector(decoded, time, dimensions) {
  const window = keyWindow(decoded, time);
  if (!window) return null;
  const { values, rowLength } = decoded;
  const lowerBase = window.lower * rowLength + 1;
  const upperBase = window.upper * rowLength + 1;
  const output = new Float32Array(dimensions);
  for (let index = 0; index < dimensions; index += 1) {
    const start = values[lowerBase + index];
    const end = values[upperBase + index];
    output[index] = start + (end - start) * window.amount;
  }
  return output;
}

function sampleQuaternionVector(decoded, time) {
  const window = keyWindow(decoded, time);
  if (!window) return null;
  const { values, rowLength } = decoded;
  const lowerBase = window.lower * rowLength + 1;
  const upperBase = window.upper * rowLength + 1;
  const left = [
    values[lowerBase],
    values[lowerBase + 1],
    values[lowerBase + 2],
    values[lowerBase + 3],
  ];
  const right = [
    values[upperBase],
    values[upperBase + 1],
    values[upperBase + 2],
    values[upperBase + 3],
  ];
  return slerpQuaternion(left, right, window.amount);
}

export function sampleKeyGroup(group, timeSeconds, label = 'keyGroup') {
  const decoded = decodeKeyGroup(group, label);
  return sampleLinearVector(
    decoded,
    assertFiniteNumber(timeSeconds, 'timeSeconds'),
    group.dimensions,
  );
}

export function sampleRotationTrack(rotation, timeSeconds) {
  assertFiniteNumber(timeSeconds, 'timeSeconds');
  if (rotation.kind === 'euler') {
    const x = sampleKeyGroup(rotation.x, timeSeconds, 'rotation.x')?.[0] ?? 0;
    const y = sampleKeyGroup(rotation.y, timeSeconds, 'rotation.y')?.[0] ?? 0;
    const z = sampleKeyGroup(rotation.z, timeSeconds, 'rotation.z')?.[0] ?? 0;
    const matrix = eulerXyzToRotationMatrix(x, y, z, rotation.order);
    for (let index = 0; index < matrix.length; index += 1) {
      assertFiniteNumber(matrix[index], `euler matrix[${index}]`);
    }
    return matrix;
  }
  if (rotation.kind !== 'quaternion') {
    throw new TypeError(`不支持的旋转轨道类型：${rotation.kind}`);
  }
  const decoded = decodeKeyGroup(rotation, 'rotation');
  const quaternion = sampleQuaternionVector(decoded, timeSeconds);
  return quaternionToRotationMatrix(quaternion ?? [1, 0, 0, 0]);
}

export function sampleTranslationTrack(translation, timeSeconds) {
  return sampleKeyGroup(translation, timeSeconds, 'translation');
}

export function sampleScaleTrack(scale, timeSeconds) {
  return sampleKeyGroup(scale, timeSeconds, 'scale')?.[0] ?? 1;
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

function buildLocalOverrideMatrix(track, timeSeconds) {
  const rotation = track.rotation
    ? sampleRotationTrack(track.rotation, timeSeconds)
    : null;
  const translation = track.translation
    ? sampleTranslationTrack(track.translation, timeSeconds)
    : null;
  const scale = track.scale
    ? sampleScaleTrack(track.scale, timeSeconds)
    : null;
  return {
    rotation,
    translation,
    scale,
  };
}

function normalizedActionTime(timeSeconds, duration, loop) {
  const requestedTime = assertFiniteNumber(timeSeconds, 'timeSeconds');
  if (!(duration > 0)) return { sampledTime: 0, phase: 0 };
  if (loop) {
    const sampledTime = ((requestedTime % duration) + duration) % duration;
    return { sampledTime, phase: sampledTime / duration };
  }
  const sampledTime = Math.max(0, Math.min(duration, requestedTime));
  return { sampledTime, phase: sampledTime / duration };
}

export function buildSkeletalPose(
  prepared,
  actionName,
  timeSeconds,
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
  if (!action) {
    return {
      requestedActionName,
      actionName: null,
      fallbackAction: null,
      fallbackReason: requestedActionName ? 'ACTION_NOT_FOUND' : 'BIND_POSE',
      loop: false,
      duration: 0,
      requestedTime: assertFiniteNumber(timeSeconds, 'timeSeconds'),
      sampledTime: 0,
      phase: 0,
      worldMatrices: new Float32Array(lod.restWorld),
      diagnostics: {
        matchedTracks: 0,
        unmatchedTracks: 0,
        duplicateTargetTracks: 0,
        interpolationApproximation: true,
      },
    };
  }

  const loop = options.loop === undefined ? action.loop : Boolean(options.loop);
  const { sampledTime, phase } = normalizedActionTime(
    timeSeconds,
    action.duration,
    loop,
  );
  const trackResolution = resolvedTracksFor(prepared, lod, action);
  const worldMatrices = new Float32Array(lod.nodes.length * 16);
  for (const nodeIndex of lod.topologicalOrder) {
    const node = lod.nodes[nodeIndex];
    const track = trackResolution.trackByNodeIndex.get(nodeIndex);
    let localMatrix = lod.restLocals[nodeIndex];
    if (track) {
      const override = buildLocalOverrideMatrix(track, sampledTime);
      const bindRotation = node.rotation;
      const bindTranslation = node.translation;
      localMatrix = composeNifLocalMatrix(
        override.translation ?? bindTranslation,
        override.rotation ?? bindRotation,
        override.scale ?? node.scale,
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
  return {
    requestedActionName,
    actionName: resolved,
    fallbackAction,
    fallbackReason: fallbackAction ? 'ACTION_NOT_FOUND' : null,
    loop,
    duration: action.duration,
    requestedTime: assertFiniteNumber(timeSeconds, 'timeSeconds'),
    sampledTime,
    phase,
    worldMatrices,
    diagnostics: {
      matchedTracks: trackResolution.matchedTracks,
      unmatchedTracks: trackResolution.unmatchedTracks,
      duplicateTargetTracks: trackResolution.duplicateTargetTracks,
      interpolationApproximation: true,
    },
  };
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

