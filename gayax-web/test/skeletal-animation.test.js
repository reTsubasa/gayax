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
  compileAnimationBundle,
  computePrimitivePalette,
  computeSkinnedBounds,
  convertNifRowMatrixToWebglMatrix,
  eulerXyzToRotationMatrix,
  mergeSkinnedBounds,
  prepareSkeletalAnimation,
  quaternionToRotationMatrix,
  sampleKeyGroup,
  sampleRotationTrack,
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

