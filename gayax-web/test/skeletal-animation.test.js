import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  decodeFloat32ArrayBase64,
} from '../public/character-mesh-format.js';
import {
  SKELETAL_ANIMATION_FORMAT,
  buildBonePalette,
  buildSkeletalPose,
  buildSkeletalPoseInto,
  compileAnimationBundle,
  composeNifLocalMatrix,
  computePrimitivePalette,
  computeSkinnedBounds,
  convertNifRowMatrixToWebglMatrix,
  createSkeletalSamplingScratch,
  eulerXyzToRotationMatrix,
  mergeSkinnedBounds,
  multiplyMatrix4RowOffsets,
  prepareSkeletalAnimation,
  quaternionToRotationMatrix,
  sampleKeyGroup,
  sampleKeyGroupInto,
  sampleScaleTrack,
  sampleScaleTrackInto,
  sampleScaleTrackValue,
  sampleRotationTrack,
  sampleRotationTrackInto,
  sampleTranslationTrack,
  sampleTranslationTrackInto,
  slerpQuaternion,
  skinVertex,
} from '../public/skeletal-animation.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const animationRoot = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets',
  'animations',
);
const modelRoot = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets',
  'models',
);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadAnimation(characterId) {
  return readJson(path.join(animationRoot, `${characterId}.json`));
}

function loadModel(assetId) {
  return decodeCharacterModelPackage(
    readJson(path.join(modelRoot, `${assetId}.json`)),
  );
}

const referenceDecodedGroups = new WeakMap();

function referenceDecodeGroup(group) {
  const cached = referenceDecodedGroups.get(group);
  if (cached) return cached;
  const decoded = {
    values: decodeFloat32ArrayBase64(group.values),
    keyCount: group.keyCount,
    rowLength: group.rowLength,
  };
  referenceDecodedGroups.set(group, decoded);
  return decoded;
}

function referenceKeyWindow(decoded, time) {
  const { keyCount, rowLength, values } = decoded;
  if (keyCount === 0) return null;
  let low = 0;
  let high = keyCount;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (values[middle * rowLength] < time) low = middle + 1;
    else high = middle;
  }
  const upper = low;
  if (upper <= 0) return { lower: 0, upper: 0, amount: 0 };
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

function referenceSampleKeyGroup(group, timeSeconds) {
  const decoded = referenceDecodeGroup(group);
  const window = referenceKeyWindow(decoded, timeSeconds);
  if (!window) return null;
  const lowerBase = window.lower * decoded.rowLength + 1;
  const upperBase = window.upper * decoded.rowLength + 1;
  const output = new Float32Array(group.dimensions);
  for (let index = 0; index < group.dimensions; index += 1) {
    const start = decoded.values[lowerBase + index];
    const end = decoded.values[upperBase + index];
    output[index] = start + (end - start) * window.amount;
  }
  return output;
}

function referenceNormalizeQuaternion(quaternion) {
  const w = quaternion[0];
  const x = quaternion[1];
  const y = quaternion[2];
  const z = quaternion[3];
  const length = Math.hypot(w, x, y, z);
  if (!(length > 1e-12)) return [1, 0, 0, 0];
  return [w / length, x / length, y / length, z / length];
}

function referenceSlerpQuaternion(left, right, amount) {
  const first = referenceNormalizeQuaternion(left);
  let second = referenceNormalizeQuaternion(right);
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
    return referenceNormalizeQuaternion([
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
  return referenceNormalizeQuaternion([
    first[0] * leftWeight + second[0] * rightWeight,
    first[1] * leftWeight + second[1] * rightWeight,
    first[2] * leftWeight + second[2] * rightWeight,
    first[3] * leftWeight + second[3] * rightWeight,
  ]);
}

function referenceQuaternionToRotationMatrix(quaternion) {
  const [w, x, y, z] = referenceNormalizeQuaternion(quaternion);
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

function referenceMultiplyMatrix3(left, right) {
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

function referenceEulerToRotationMatrix(x, y, z, order = 0) {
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
  return referenceMultiplyMatrix3(
    referenceMultiplyMatrix3(rotationZ, rotationY),
    rotationX,
  );
}

function referenceSampleRotationTrack(rotation, timeSeconds) {
  if (rotation.kind === 'euler') {
    const x = referenceSampleKeyGroup(
      rotation.x,
      timeSeconds,
    )?.[0] ?? 0;
    const y = referenceSampleKeyGroup(
      rotation.y,
      timeSeconds,
    )?.[0] ?? 0;
    const z = referenceSampleKeyGroup(
      rotation.z,
      timeSeconds,
    )?.[0] ?? 0;
    return referenceEulerToRotationMatrix(x, y, z, rotation.order);
  }
  const decoded = referenceDecodeGroup(rotation);
  const window = referenceKeyWindow(decoded, timeSeconds);
  if (!window) return referenceQuaternionToRotationMatrix([1, 0, 0, 0]);
  const lowerBase = window.lower * decoded.rowLength + 1;
  const upperBase = window.upper * decoded.rowLength + 1;
  const left = [
    decoded.values[lowerBase],
    decoded.values[lowerBase + 1],
    decoded.values[lowerBase + 2],
    decoded.values[lowerBase + 3],
  ];
  const right = [
    decoded.values[upperBase],
    decoded.values[upperBase + 1],
    decoded.values[upperBase + 2],
    decoded.values[upperBase + 3],
  ];
  return referenceQuaternionToRotationMatrix(
    referenceSlerpQuaternion(left, right, window.amount),
  );
}

function referenceSampleTranslationTrack(translation, timeSeconds) {
  return referenceSampleKeyGroup(translation, timeSeconds);
}

function referenceSampleScaleTrack(scale, timeSeconds) {
  return referenceSampleKeyGroup(scale, timeSeconds)?.[0] ?? 1;
}

function referenceComposeNifLocalMatrix(translation, rotation, scale) {
  const rotationValues = rotation.length === 9
    ? rotation
    : referenceQuaternionToRotationMatrix(rotation);
  return new Float32Array([
    rotationValues[0] * scale,
    rotationValues[1] * scale,
    rotationValues[2] * scale,
    translation[0],
    rotationValues[3] * scale,
    rotationValues[4] * scale,
    rotationValues[5] * scale,
    translation[1],
    rotationValues[6] * scale,
    rotationValues[7] * scale,
    rotationValues[8] * scale,
    translation[2],
    0, 0, 0, 1,
  ]);
}

function referenceBuildSkeletalPose(
  prepared,
  actionName,
  timeSeconds,
  options = {},
) {
  const actions = prepared.actions;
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
      requestedTime: timeSeconds,
      sampledTime: 0,
      phase: 0,
      worldMatrices: new Float32Array(prepared.restWorld),
      diagnostics: {
        matchedTracks: 0,
        unmatchedTracks: 0,
        duplicateTargetTracks: 0,
        interpolationApproximation: true,
      },
    };
  }
  const loop = options.loop === undefined ? action.loop : Boolean(options.loop);
  let sampledTime = 0;
  let phase = 0;
  if (action.duration > 0) {
    sampledTime = loop
      ? ((timeSeconds % action.duration) + action.duration) % action.duration
      : Math.max(0, Math.min(action.duration, timeSeconds));
    phase = sampledTime / action.duration;
  }
  const trackByNodeIndex = new Map();
  let unmatchedTracks = 0;
  let duplicateTargetTracks = 0;
  for (const track of action.tracks ?? []) {
    const nodeIndex = prepared.nodeNameToIndex.get(track.target);
    if (nodeIndex === undefined) {
      unmatchedTracks += 1;
      if (prepared.duplicateNodeNames.includes(track.target)) {
        duplicateTargetTracks += 1;
      }
      continue;
    }
    trackByNodeIndex.set(nodeIndex, track);
  }
  const worldMatrices = new Float32Array(prepared.nodes.length * 16);
  for (const nodeIndex of prepared.topologicalOrder) {
    const node = prepared.nodes[nodeIndex];
    const track = trackByNodeIndex.get(nodeIndex);
    let localMatrix = prepared.restLocals[nodeIndex];
    if (track) {
      const rotation = track.rotation
        ? referenceSampleRotationTrack(track.rotation, sampledTime)
        : null;
      const translation = track.translation
        ? referenceSampleTranslationTrack(track.translation, sampledTime)
        : null;
      const scale = track.scale
        ? referenceSampleScaleTrack(track.scale, sampledTime)
        : null;
      localMatrix = referenceComposeNifLocalMatrix(
        translation ?? node.translation,
        rotation ?? node.rotation,
        scale ?? node.scale,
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
  return {
    requestedActionName,
    actionName: resolved,
    fallbackAction,
    fallbackReason: fallbackAction ? 'ACTION_NOT_FOUND' : null,
    loop,
    duration: action.duration,
    requestedTime: timeSeconds,
    sampledTime,
    phase,
    worldMatrices,
    diagnostics: {
      matchedTracks: trackByNodeIndex.size,
      unmatchedTracks,
      duplicateTargetTracks,
      interpolationApproximation: true,
    },
  };
}

function poseBoundsForLod0(prepared, model, actionName, timeSeconds, options = {}) {
  const pose = buildSkeletalPose(prepared, actionName, timeSeconds, options);
  const bounds = [];
  for (const primitive of model.lods[0].primitives) {
    const skin = prepared.primitives.get(primitive.shapeBlockIndex);
    assert.ok(skin, `缺少 primitive ${primitive.shapeBlockIndex}`);
    const palette = buildBonePalette(prepared, pose, skin);
    bounds.push(computeSkinnedBounds(
      primitive.geometry.positions,
      skin,
      palette,
    ));
  }
  return {
    pose,
    bounds: mergeSkinnedBounds(bounds),
  };
}

function assertNear(actual, expected, epsilon, label) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: 期望 ${expected}，实际 ${actual}`,
  );
}

function maxPointDisplacement(prepared, model, pose) {
  let maximum = 0;
  for (const primitive of model.lods[0].primitives) {
    const skin = prepared.primitives.get(primitive.shapeBlockIndex);
    const palette = buildBonePalette(prepared, pose, skin);
    const positions = primitive.geometry.positions;
    for (let vertex = 0; vertex < primitive.vertexCount; vertex += 1) {
      const skinned = skinVertex(positions, skin, palette, vertex);
      const offset = vertex * 3;
      maximum = Math.max(
        maximum,
        Math.hypot(
          skinned[0] - positions[offset],
          skinned[1] - positions[offset + 1],
          skinned[2] - positions[offset + 2],
        ),
      );
    }
  }
  return maximum;
}

test('四元数按 WXYZ 转换为标准行主序矩阵并正确转换到 WebGL Y-up', () => {
  const angle = Math.PI / 2;
  const rotation = quaternionToRotationMatrix([
    Math.cos(angle / 2),
    0,
    0,
    Math.sin(angle / 2),
  ]);
  assertNear(rotation[0], 0, 1e-6, 'm00');
  assertNear(rotation[1], -1, 1e-6, 'm01');
  assertNear(rotation[3], 1, 1e-6, 'm10');
  assertNear(rotation[4], 0, 1e-6, 'm11');
  assertNear(rotation[0] * 1 + rotation[1] * 0, 0, 1e-6, 'x->x');
  assertNear(rotation[3] * 1 + rotation[4] * 0, 1, 1e-6, 'x->y');

  const translation = new Float32Array([
    1, 0, 0, 10,
    0, 1, 0, 20,
    0, 0, 1, 30,
    0, 0, 0, 1,
  ]);
  const columnMajor = convertNifRowMatrixToWebglMatrix(translation, {
    columnMajor: true,
  });
  assert.deepEqual(
    [...columnMajor.slice(12, 15)],
    [10, 30, -20],
  );
  const rowMajor = convertNifRowMatrixToWebglMatrix(translation, {
    columnMajor: false,
  });
  assert.deepEqual([rowMajor[3], rowMajor[7], rowMajor[11]], [
    10,
    30,
    -20,
  ]);
});

test('全部示例动画束的紧凑关键帧长度与代表性采样一致', () => {
  for (const characterId of ['p0001', 'm1001', 'm1076']) {
    const bundle = loadAnimation(characterId);
    assert.equal(bundle.format, SKELETAL_ANIMATION_FORMAT);
    let groupCount = 0;
    for (const action of Object.values(bundle.actions)) {
      for (const track of action.tracks) {
        if (track.rotation?.kind === 'euler') {
          for (const axis of ['x', 'y', 'z']) {
            const group = track.rotation[axis];
            const values = decodeFloat32ArrayBase64(group.values);
            assert.equal(values.length, group.keyCount * group.rowLength);
            const sampled = sampleKeyGroup(group, action.duration * 0.37);
            assert.equal(sampled.length, 1);
            assert.ok(Number.isFinite(sampled[0]));
            groupCount += 1;
          }
        } else if (track.rotation) {
          const group = track.rotation;
          const values = decodeFloat32ArrayBase64(group.values);
          assert.equal(values.length, group.keyCount * group.rowLength);
          const matrix = sampleRotationTrack(group, action.duration * 0.37);
          assert.equal(matrix.length, 9);
          assert.ok([...matrix].every(Number.isFinite));
          groupCount += 1;
        }
        for (const group of [track.translation, track.scale]) {
          if (!group) continue;
          const values = decodeFloat32ArrayBase64(group.values);
          assert.equal(values.length, group.keyCount * group.rowLength);
          const sampled = sampleKeyGroup(group, action.duration * 0.37);
          assert.equal(sampled.length, group.dimensions);
          assert.ok([...sampled].every(Number.isFinite));
          groupCount += 1;
        }
      }
    }
    assert.ok(groupCount > 20, `${characterId} 关键帧组数量过少`);
  }
});

test('p0001 真实蒙皮在 rest 姿态贴合静态网格，idle 姿态收拢手臂，死亡末帧倒地', () => {
  const bundle = loadAnimation('p0001');
  const model = loadModel('p0001-hq');
  const prepared = prepareSkeletalAnimation(bundle, 'p0001-hq');
  const restPose = buildSkeletalPose(prepared, null, 0, {
    fallbackAction: null,
  });
  assert.equal(restPose.actionName, null);
  assert.ok(maxPointDisplacement(prepared, model, restPose) < 0.6);

  const idle = poseBoundsForLod0(prepared, model, 'idle', 0);
  assert.equal(idle.pose.actionName, 'idle');
  assert.equal(idle.pose.diagnostics.unmatchedTracks, 0);
  assert.ok(idle.bounds.min[0] > -44 && idle.bounds.min[0] < -41);
  assert.ok(idle.bounds.max[0] > 44 && idle.bounds.max[0] < 47);
  assert.ok(idle.bounds.min[1] > -2 && idle.bounds.min[1] < 0);
  assert.ok(idle.bounds.max[1] > 204 && idle.bounds.max[1] < 207);
  assert.ok(idle.bounds.min[2] > -44 && idle.bounds.min[2] < -40);
  assert.ok(idle.bounds.max[2] > 46 && idle.bounds.max[2] < 49);
  assert.ok(idle.bounds.size[0] < model.bounds.size[0] * 0.6);

  const deathDuration = bundle.actions.death.duration;
  const death = poseBoundsForLod0(
    prepared,
    model,
    'death',
    deathDuration,
  );
  assert.equal(death.pose.actionName, 'death');
  assert.equal(death.pose.sampledTime, deathDuration);
  assert.ok(death.bounds.max[1] < 60);
  assert.ok(death.bounds.size[2] > death.bounds.size[1] * 3);
});

test('m1001 绑定姿态与 rest 骨架差异由 NiSkinData 绑定矩阵正确消除', () => {
  const bundle = loadAnimation('m1001');
  const model = loadModel('m1001');
  const prepared = prepareSkeletalAnimation(bundle, 'm1001');
  const rest = poseBoundsForLod0(prepared, model, null, 0, {
    fallbackAction: null,
  });
  assert.ok(model.bounds.size[0] > 70);
  assert.ok(model.bounds.size[1] > 170);
  assert.ok(rest.bounds.size[0] > 54 && rest.bounds.size[0] < 57);
  assert.ok(rest.bounds.size[1] > 160 && rest.bounds.size[1] < 163);
  assert.ok(rest.bounds.size[2] > 59 && rest.bounds.size[2] < 61);

  const cast = buildSkeletalPose(prepared, 'cast', 0.25);
  assert.equal(cast.actionName, 'idle');
  assert.equal(cast.fallbackAction, 'idle');
  assert.equal(cast.fallbackReason, 'ACTION_NOT_FOUND');
});

test('m1076 Euler 轨道首帧与 NIF 局部旋转一致且所有动作矩阵有限', () => {
  const bundle = loadAnimation('m1076');
  const model = loadModel('m1076');
  const prepared = prepareSkeletalAnimation(bundle, 'm1076');
  const lod = bundle.models.m1076.lods[0];
  const eulerTracks = bundle.actions.idle.tracks.filter(
    (track) => track.rotation?.kind === 'euler',
  );
  assert.ok(eulerTracks.length >= 2);
  for (const track of eulerTracks) {
    const matrix = sampleRotationTrack(track.rotation, 0);
    const node = lod.nodes.find((entry) => entry.name === track.target);
    assert.ok(node);
    const maximumError = Math.max(
      ...Array.from(matrix, (value, index) => (
        Math.abs(value - node.rotation[index])
      )),
    );
    assert.ok(maximumError < 1e-5);
  }
  const sampled = eulerXyzToRotationMatrix(0.2, -0.4, 0.7, 0);
  assert.ok([...sampled].every(Number.isFinite));
  assert.equal(sampled.length, 9);

  for (const [actionName] of Object.entries(bundle.actions)) {
    for (const time of [0, 0.5, bundle.actions[actionName].duration]) {
      const result = poseBoundsForLod0(
        prepared,
        model,
        actionName,
        time,
      );
      assert.ok([...result.pose.worldMatrices].every(Number.isFinite));
      assert.ok(result.bounds.min.every(Number.isFinite));
      assert.ok(result.bounds.max.every(Number.isFinite));
      assert.equal(result.pose.diagnostics.unmatchedTracks, 0);
    }
  }
});

test('刚性挂件导出单骨骼绑定，显式查询调色板布局且全模型动作可采样', () => {
  const bundle = loadAnimation('m1006');
  const model = loadModel('m1006');
  const prepared = prepareSkeletalAnimation(bundle, 'm1006');
  const rigid = [...prepared.primitives.values()].filter(
    (primitive) => primitive.binding === 'rigid-parent-node',
  );
  assert.equal(rigid.length, 2);
  const pose = buildSkeletalPose(prepared, 'idle', 0.3);
  for (const primitive of rigid) {
    const palette = computePrimitivePalette(prepared, pose.worldMatrices, primitive);
    assert.equal(palette.length, primitive.bindMatrixCount * 16);
    assert.ok([...palette].every(Number.isFinite));
    const arrayPalette = computePrimitivePalette(
      prepared,
      Array.from(pose.worldMatrices),
      primitive,
    );
    assert.deepEqual(arrayPalette, palette);
  }
  const bounded = poseBoundsForLod0(prepared, model, 'idle', 0.3);
  assert.ok(bounded.bounds.min.every(Number.isFinite));
  assert.ok(bounded.bounds.max.every(Number.isFinite));

  for (const characterId of ['p0001', 'm1001', 'm1076']) {
    const raw = loadAnimation(characterId);
    const compiled = compileAnimationBundle(raw);
    assert.equal(compiled.diagnostics.actions, Object.keys(raw.actions).length);
    assert.ok(compiled.diagnostics.tracks > 0);
  }
});

test('原地关键帧与旋转采样相对旧分配式算法逐位一致', () => {
  const scratch = createSkeletalSamplingScratch();
  const quaternionPairs = [
    [
      [1, 0, 0, 0],
      [Math.cos(0.7), 0, 0, Math.sin(0.7)],
      0.37,
    ],
    [
      [0.6, -0.2, 0.3, 0.7],
      [-0.5, 0.1, -0.2, 0.8],
      0.5,
    ],
    [
      [0.2, 0.3, 0.4, 0.5],
      [0.2, 0.3, 0.4, 0.5],
      0.999,
    ],
    [
      [0, 0, 0, 0],
      [0.4, 0.5, -0.6, 0.2],
      1,
    ],
  ];
  for (const [left, right, amount] of quaternionPairs) {
    assert.deepStrictEqual(
      slerpQuaternion(left, right, amount),
      referenceSlerpQuaternion(left, right, amount),
    );
  }
  for (const [x, y, z] of [
    [0, 0, 0],
    [0.2, -0.4, 0.7],
    [-1.1, 0.8, 2.3],
  ]) {
    assert.deepStrictEqual(
      eulerXyzToRotationMatrix(x, y, z, 0),
      referenceEulerToRotationMatrix(x, y, z, 0),
    );
  }
  const emptyGroup = {
    keyCount: 0,
    rowLength: 2,
    dimensions: 1,
    values: '',
  };
  const untouched = new Float32Array([7, 8, 9]);
  assert.equal(
    sampleKeyGroupInto(emptyGroup, 0, untouched, 'empty', scratch),
    null,
  );
  assert.deepStrictEqual([...untouched], [7, 8, 9]);
  assert.equal(sampleKeyGroup(emptyGroup, 0), null);
  assert.equal(sampleTranslationTrack(emptyGroup, 0), null);
  assert.deepStrictEqual(
    sampleRotationTrack({ ...emptyGroup, kind: 'quaternion' }, 0),
    referenceQuaternionToRotationMatrix([1, 0, 0, 0]),
  );
  assert.deepStrictEqual(
    sampleRotationTrack({
      kind: 'euler',
      order: 0,
      x: emptyGroup,
      y: emptyGroup,
      z: emptyGroup,
    }, 0),
    referenceEulerToRotationMatrix(0, 0, 0, 0),
  );
  const emptyScaleTarget = new Float32Array([5]);
  assert.strictEqual(
    sampleScaleTrackInto(emptyGroup, 0, emptyScaleTarget, scratch),
    emptyScaleTarget,
  );
  assert.equal(emptyScaleTarget[0], 1);
  assert.equal(sampleScaleTrack(emptyGroup, 0), 1);

  const scaleBundle = loadAnimation('m1028');
  const scaleTracks = Object.values(scaleBundle.actions)
    .flatMap((action) => action.tracks)
    .filter((track) => track.scale);
  assert.ok(scaleTracks.length > 0);
  for (const track of scaleTracks) {
    for (const timeSeconds of [0, 0.125, 0.5, 1.4]) {
      const target = new Float32Array(1);
      assert.strictEqual(
        sampleScaleTrackInto(track.scale, timeSeconds, target, scratch),
        target,
      );
      const expected = referenceSampleScaleTrack(track.scale, timeSeconds);
      assert.equal(target[0], expected);
      assert.equal(
        sampleScaleTrackValue(track.scale, timeSeconds, scratch),
        expected,
      );
      assert.equal(sampleScaleTrack(track.scale, timeSeconds), expected);
    }
  }
  for (const characterId of ['p0001', 'm1076']) {
    const bundle = loadAnimation(characterId);
    for (const [actionName, action] of Object.entries(bundle.actions)) {
      const times = [
        0,
        action.duration * 0.37,
        action.duration * 1.2,
        -0.25,
      ];
      for (const track of action.tracks) {
        for (const timeSeconds of times) {
          if (track.rotation?.kind === 'euler') {
            for (const [axis, label] of [
              ['x', 'rotation.x'],
              ['y', 'rotation.y'],
              ['z', 'rotation.z'],
            ]) {
              const target = new Float32Array(1);
              const result = sampleKeyGroupInto(
                track.rotation[axis],
                timeSeconds,
                target,
                label,
                scratch,
              );
              const expected = referenceSampleKeyGroup(
                track.rotation[axis],
                timeSeconds,
              );
              if (expected === null) {
                assert.equal(result, null);
              } else {
                assert.strictEqual(result, target);
                assert.deepStrictEqual(target, expected);
              }
            }
          }
          if (track.rotation) {
            const actual = new Float32Array(9);
            assert.strictEqual(
              sampleRotationTrackInto(
                track.rotation,
                timeSeconds,
                actual,
                scratch,
              ),
              actual,
            );
            const expected = referenceSampleRotationTrack(
              track.rotation,
              timeSeconds,
            );
            assert.deepStrictEqual(actual, expected);
            assert.deepStrictEqual(
              sampleRotationTrack(track.rotation, timeSeconds),
              expected,
            );
          }
          if (track.translation) {
            const actual = new Float32Array(3);
            const result = sampleTranslationTrackInto(
              track.translation,
              timeSeconds,
              actual,
              scratch,
            );
            const expected = referenceSampleTranslationTrack(
              track.translation,
              timeSeconds,
            );
            if (expected === null) {
              assert.equal(result, null);
            } else {
              assert.strictEqual(result, actual);
              assert.deepStrictEqual(actual, expected);
            }
            assert.deepStrictEqual(
              sampleTranslationTrack(track.translation, timeSeconds),
              expected,
            );
          }
          if (track.scale) {
            const target = new Float32Array(1);
            assert.strictEqual(
              sampleScaleTrackInto(
                track.scale,
                timeSeconds,
                target,
                scratch,
              ),
              target,
            );
            const expected = referenceSampleScaleTrack(
              track.scale,
              timeSeconds,
            );
            assert.equal(target[0], expected);
            assert.equal(
              sampleScaleTrackValue(track.scale, timeSeconds, scratch),
              expected,
            );
            assert.equal(
              sampleScaleTrack(track.scale, timeSeconds),
              expected,
            );
          }
        }
      }
    }
  }
});

test('可复用采样 scratch 交错采样不串写并拒绝非法 scratch 与目标容量', () => {
  const scratchA = createSkeletalSamplingScratch();
  const scratchB = createSkeletalSamplingScratch();
  assert.notStrictEqual(scratchA, scratchB);
  const preparedA = prepareSkeletalAnimation(
    loadAnimation('p0001'),
    'p0001-hq',
  );
  const preparedB = prepareSkeletalAnimation(
    loadAnimation('m1076'),
    'm1076',
  );
  const trackA = preparedA.actions.idle.tracks.find((track) => (
    track.rotation && track.translation
  ));
  const trackB = preparedB.actions.idle.tracks.find((track) => (
    track.rotation?.kind === 'euler'
  ));
  assert.ok(trackA && trackB);
  const rotationA = new Float32Array(9);
  const translationA = new Float32Array(3);
  const rotationB = new Float32Array(9);
  sampleRotationTrackInto(trackA.rotation, 0.4, rotationA, scratchA);
  sampleTranslationTrackInto(
    trackA.translation,
    0.4,
    translationA,
    scratchA,
  );
  const expectedRotationA = [...rotationA];
  const expectedTranslationA = [...translationA];
  sampleRotationTrackInto(trackB.rotation, 0.8, rotationB, scratchB);
  sampleRotationTrackInto(trackA.rotation, 0.4, rotationA, scratchA);
  sampleTranslationTrackInto(
    trackA.translation,
    0.4,
    translationA,
    scratchA,
  );
  assert.deepStrictEqual([...rotationA], expectedRotationA);
  assert.deepStrictEqual([...translationA], expectedTranslationA);

  const oversized = new Float32Array(8);
  oversized.fill(99);
  assert.strictEqual(
    sampleKeyGroupInto(
      trackA.translation,
      0.4,
      oversized,
      'translation',
      scratchA,
    ),
    oversized,
  );
  assert.deepStrictEqual(
    [...oversized.slice(0, 3)],
    expectedTranslationA,
  );
  assert.deepStrictEqual([...oversized.slice(3)], [99, 99, 99, 99, 99]);

  assert.throws(
    () => sampleKeyGroupInto(
      trackA.translation,
      0.4,
      new Float32Array(3),
      'translation',
      {},
    ),
    /createSkeletalSamplingScratch/,
  );
  assert.throws(
    () => sampleKeyGroupInto(
      trackA.translation,
      0.4,
      new Float32Array(2),
      'translation',
      scratchA,
    ),
    /缓冲区容量不足/,
  );
  assert.throws(
    () => sampleRotationTrackInto(
      trackA.rotation,
      0.4,
      new Float32Array(8),
      scratchA,
    ),
    /至少需要 9 个 Float32/,
  );
});

test('骨骼姿态 Into 路径复用目标缓冲并与旧实现逐位一致', () => {
  const preparedCases = [
    {
      characterId: 'p0001',
      assetId: 'p0001-hq',
      poses: [
        [null, 0],
        ['idle', 0.33],
        ['move', 1.2],
        ['attack', 0.5],
        ['missing', 0.5],
        ['missing', 0.5, { fallbackAction: null }],
      ],
    },
    {
      characterId: 'm1001',
      assetId: 'm1001',
      poses: [
        [null, 0],
        ['idle', 0.33],
        ['death', 2.5],
        ['missing', 0.5],
        ['missing', 0.5, { fallbackAction: null }],
      ],
    },
  ];
  const firstTargets = preparedCases.map(({ characterId, assetId, poses }) => {
    const prepared = prepareSkeletalAnimation(
      loadAnimation(characterId),
      assetId,
    );
    const target = {
      worldMatrices: new Float32Array(prepared.nodes.length * 16),
      localMatrix: new Float32Array(16),
      pose: {},
      samplingScratch: createSkeletalSamplingScratch(),
    };
    const worldReference = target.worldMatrices;
    const localReference = target.localMatrix;
    for (const [actionName, timeSeconds, options = {}] of poses) {
      const expected = referenceBuildSkeletalPose(
        prepared,
        actionName,
        timeSeconds,
        options,
      );
      const actual = buildSkeletalPoseInto(
        prepared,
        actionName,
        timeSeconds,
        target,
        options,
      );
      assert.strictEqual(actual, target.pose);
      assert.strictEqual(actual.worldMatrices, worldReference);
      assert.strictEqual(target.worldMatrices, worldReference);
      assert.strictEqual(target.localMatrix, localReference);
      assert.deepStrictEqual(actual, expected);
    }
    return {
      target,
      worldReference,
      localReference,
      snapshot: [...target.worldMatrices],
    };
  });

  const m1076Bundle = loadAnimation('m1076');
  const m1076Prepared = prepareSkeletalAnimation(m1076Bundle, 'm1076');
  const m1076Target = {
    worldMatrices: new Float32Array(m1076Prepared.nodes.length * 16),
    localMatrix: new Float32Array(16),
    pose: {},
    samplingScratch: createSkeletalSamplingScratch(),
  };
  for (const [actionName, action] of Object.entries(m1076Bundle.actions)) {
    for (const timeSeconds of [
      0,
      action.duration * 0.37,
      action.duration * 1.2,
    ]) {
      const expected = referenceBuildSkeletalPose(
        m1076Prepared,
        actionName,
        timeSeconds,
      );
      const actual = buildSkeletalPoseInto(
        m1076Prepared,
        actionName,
        timeSeconds,
        m1076Target,
      );
      assert.strictEqual(actual.worldMatrices, m1076Target.worldMatrices);
      assert.deepStrictEqual(actual, expected);
    }
  }
  for (const {
    target,
    worldReference,
    localReference,
    snapshot,
  } of firstTargets) {
    assert.strictEqual(target.worldMatrices, worldReference);
    assert.strictEqual(target.localMatrix, localReference);
    assert.deepStrictEqual([...target.worldMatrices], snapshot);
  }
  assert.deepStrictEqual(
    composeNifLocalMatrix(
      [1, 2, 3],
      [0.5, 0.5, 0.5, 0.5],
      2,
    ),
    referenceComposeNifLocalMatrix(
      [1, 2, 3],
      [0.5, 0.5, 0.5, 0.5],
      2,
    ),
  );
});

test('骨骼姿态热路径源码仅使用原地采样与矩阵写入', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'skeletal-animation.js'),
    'utf8',
  );
  const poseStart = source.indexOf('export function buildSkeletalPoseInto(');
  const poseEnd = source.indexOf('export function buildSkeletalPose(', poseStart);
  assert.ok(poseStart >= 0 && poseEnd > poseStart);
  const poseSource = source.slice(poseStart, poseEnd);
  assert.match(poseSource, /sampleRotationTrackInto\(/);
  assert.match(poseSource, /sampleTranslationTrackInto\(/);
  assert.match(poseSource, /sampleScaleTrackValue\(/);
  assert.match(poseSource, /composeNifLocalMatrixInto\(/);
  assert.doesNotMatch(
    poseSource,
    /\b(?:sampleRotationTrack|sampleTranslationTrack|sampleScaleTrack|composeNifLocalMatrix)\s*\(/,
  );
  assert.doesNotMatch(poseSource, /buildLocalOverrideMatrix/);

  const rotationStart = source.indexOf('export function sampleRotationTrackInto(');
  const rotationEnd = source.indexOf(
    'export function sampleRotationTrack(',
    rotationStart,
  );
  const rotationSource = source.slice(rotationStart, rotationEnd);
  assert.doesNotMatch(rotationSource, /\bsampleKeyGroup\s*\(/);
  assert.match(rotationSource, /sampleKeyGroupInto\(/);
  assert.match(rotationSource, /eulerXyzToRotationMatrixInto\(/);
  assert.match(rotationSource, /quaternionToRotationMatrixInto\(/);
});

