import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeFloat32ArrayBase64,
  decodeUint16ArrayBase64,
} from '../public/character-mesh-format.js';
import {
  ANIMATION_FORMAT,
  ANIMATION_SCHEMA,
  resolveEntryActionCandidates,
  sequenceActionMatches,
} from '../scripts/import-gayax-character-animations.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-animations.manifest.json',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-character-assets.json');
const assetManifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets.manifest.json',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('动画归档清单、元数据与 95 个紧凑动画束哈希一致', () => {
  const manifestBytes = fs.readFileSync(manifestPath);
  const manifest = readJson(manifestPath);
  const metadataBytes = fs.readFileSync(metadataPath);
  const metadata = readJson(metadataPath);
  const assetManifest = readJson(assetManifestPath);

  assert.equal(manifest.summary.schema, ANIMATION_SCHEMA);
  assert.equal(manifest.summary.format, ANIMATION_FORMAT);
  assert.equal(manifest.summary.source.entries, 2176);
  assert.equal(manifest.summary.source.sequences, 2176);
  assert.equal(manifest.summary.source.tracks, 90056);
  assert.equal(manifest.summary.source.blocks, 174688);
  assert.equal(manifest.summary.source.rawDecodedBytes, 75333460);
  assert.equal(manifest.summary.quaternionOrder, 'wxyz');
  assert.equal(manifest.summary.output.bundles, 95);
  assert.equal(manifest.summary.output.modelVariants, 106);
  assert.equal(manifest.summary.output.skinnedModels, 106);
  assert.equal(manifest.summary.output.skinnedPrimitives, 1191);
  assert.equal(manifest.summary.output.unskinnedPrimitives, 22);
  assert.equal(manifest.summary.output.skinnedVertices, 253918);
  assert.equal(manifest.summary.output.truncatedVertices, 135);
  assert.equal(manifest.summary.output.missingWeightVertices, 0);
  assert.equal(manifest.summary.output.maximumInfluences, 8);
  assert.deepEqual(manifest.summary.output.actions, {
    idle: 94,
    move: 90,
    walk: 89,
    jump: 15,
    jump_idle: 16,
    attack: 90,
    cast: 43,
    hit: 90,
    death: 94,
  });
  assert.equal(manifest.bundles.length, 95);
  assert.equal(manifest.entries.length, 2176);

  assert.equal(assetManifest.outputBytes, metadataBytes.length);
  assert.equal(assetManifest.outputSha256, sha256(metadataBytes));
  assert.equal(assetManifest.animationManifest.path, manifest.manifest ?? 'imports/gayax-character-animations.manifest.json');
  assert.equal(assetManifest.animationManifest.bytes, manifestBytes.length);
  assert.equal(assetManifest.animationManifest.sha256, sha256(manifestBytes));
  assert.equal(assetManifest.counts.animationPackages, 95);
  assert.equal(assetManifest.counts.animationEntries, 2176);
  assert.equal(assetManifest.counts.animationBundles, 95);
  assert.equal(assetManifest.counts.animationBytes, manifest.summary.output.bytes);
  assert.equal(metadata.animations.output.bundles, 95);
  assert.equal(metadata.animations.output.skinnedVertices, 253918);
  assert.equal(metadata.summary.animationBundles, 95);
  assert.equal(metadata.summary.animationActions, 621);
  assert.match(metadata.evidence.staticPoseBoundary, /WebGL2/);
  assert.match(metadata.evidence.skinningAndAnimation.poseApplication, /bindMatrix/i);

  let fileBytes = 0;
  for (const summary of manifest.bundles) {
    const filePath = path.join(projectRoot, summary.path);
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.length, summary.bytes, summary.characterId);
    assert.equal(sha256(bytes), summary.sha256, summary.characterId);
    assert.equal(bytes.toString('utf8').includes('\n  '), false);
    fileBytes += bytes.length;
  }
  assert.equal(fileBytes, manifest.summary.output.bytes);
});

test('p0023 回退 p0016 且玩家、怪物代表性动作和轨道兼容性正确', () => {
  const p0023 = readJson(path.join(
    projectRoot,
    'imports',
    'gayax-character-assets',
    'animations',
    'p0023.json',
  ));
  assert.equal(p0023.characterId, 'p0023');
  assert.equal(p0023.quaternionOrder, 'wxyz');
  assert.deepEqual(Object.keys(p0023.actions), [
    'idle',
    'move',
    'walk',
    'jump',
    'jump_idle',
    'attack',
    'cast',
    'hit',
    'death',
  ]);
  for (const action of Object.values(p0023.actions)) {
    assert.equal(action.source.packageId, 'p0016');
    assert.match(action.source.fallback, /^p0016/);
  }
  assert.equal(p0023.evidence.compatibility.idle.unmatchedTracks, 0);
  assert.equal(p0023.evidence.compatibility.death.unmatchedTracks, 0);

  const m1001 = readJson(path.join(
    projectRoot,
    'imports',
    'gayax-character-assets',
    'animations',
    'm1001.json',
  ));
  assert.equal(m1001.actions.idle.source.entry.toLowerCase(), '/ap001.kf');
  assert.equal(m1001.actions.move.source.entry.toLowerCase(), '/ap017.kf');
  assert.equal(m1001.actions.walk.source.entry.toLowerCase(), '/ap009.kf');
  assert.equal(m1001.actions.attack.source.entry.toLowerCase(), '/ap021.kf');
  assert.equal(m1001.actions.hit.source.entry.toLowerCase(), '/ap089.kf');
  assert.equal(m1001.actions.death.source.entry.toLowerCase(), '/ap103.kf');
  assert.equal('cast' in m1001.actions, false);
  assert.equal(m1001.evidence.compatibility.idle.matchedRatio, 1);

  const m1101 = readJson(path.join(
    projectRoot,
    'imports',
    'gayax-character-assets',
    'animations',
    'm1101.json',
  ));
  assert.deepEqual(Object.keys(m1101.actions), []);
  assert.deepEqual(m1101.sourcePackages, []);
  assert.equal(m1101.evidence.compatibility && Object.keys(m1101.evidence.compatibility).length, 0);
});

test('jump / jump_idle 按序号与序列名推断映射且明确标记 B-inferred', () => {
  assert.deepEqual(sequenceActionMatches('mob', 'jump'), ['jump']);
  assert.deepEqual(sequenceActionMatches('mob', 'jump_idle'), ['jump_idle']);
  assert.deepEqual(sequenceActionMatches('mob', 'jumpidle'), ['jump_idle']);
  assert.deepEqual(sequenceActionMatches('player', 'Float'), ['jump_idle']);
  assert.deepEqual(
    resolveEntryActionCandidates('/ap018.KF', 'mob', 'jump'),
    [{ key: 'jump', priority: 0, mappingBasis: 'entry-priority+sequence-name' }],
  );
  assert.deepEqual(
    resolveEntryActionCandidates('/ap119.kf', 'mob', 'jumpidle'),
    [{
      key: 'jump_idle',
      priority: Number.MAX_SAFE_INTEGER,
      mappingBasis: 'sequence-name',
    }],
  );

  for (const characterId of ['m1016', 'm1032']) {
    const bundle = readJson(path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'animations',
      `${characterId}.json`,
    ));
    assert.equal(bundle.actions.jump.source.entry.toLowerCase(), '/ap018.kf');
    assert.equal(bundle.actions.jump_idle.source.entry.toLowerCase(), '/ap019.kf');
    assert.equal(bundle.actions.jump.loop, false);
    assert.equal(bundle.actions.jump_idle.loop, true);
    assert.equal(bundle.actions.jump.source.mapping.evidenceClass, 'B-inferred');
    assert.equal(bundle.actions.jump_idle.source.mapping.evidenceClass, 'B-inferred');
    assert.equal(bundle.evidence.actionSelection.jump.grade, 'B-inferred');
    assert.equal(bundle.evidence.actionSelection.jump_idle.grade, 'B-inferred');
  }
});

test('全量蒙皮/刚性绑定缓冲尺寸对齐、权重归一且骨骼索引不越界', () => {
  const manifest = readJson(manifestPath);
  let skinnedPrimitives = 0;
  let rigidPrimitives = 0;
  let skinnedVertices = 0;
  let truncatedVertices = 0;
  let maximumInfluences = 0;
  for (const summary of manifest.bundles) {
    const bundle = readJson(path.join(projectRoot, summary.path));
    assert.equal(bundle.schema, ANIMATION_SCHEMA);
    assert.equal(bundle.format, ANIMATION_FORMAT);
    assert.equal(bundle.characterId, summary.characterId);
    assert.equal('generatedAt' in bundle, false);
    for (const model of Object.values(bundle.models)) {
      for (const lod of model.lods) {
        const boneCount = lod.bones.length;
        assert.ok(boneCount >= 1);
        for (const [shapeKey, primitive] of Object.entries(lod.primitives)) {
          const boneIndices = decodeUint16ArrayBase64(primitive.boneIndices);
          const boneWeights = decodeFloat32ArrayBase64(primitive.boneWeights);
          const bindMatrices = decodeFloat32ArrayBase64(primitive.bindMatrices);
          assert.equal(boneIndices.length, primitive.vertexCount * 4, `${model.assetId}/${shapeKey}`);
          assert.equal(boneWeights.length, primitive.vertexCount * 4, `${model.assetId}/${shapeKey}`);
          assert.equal(bindMatrices.length, primitive.bindMatrixCount * 16);
          assert.equal(primitive.bindMatrixCount, boneCount);
          assert.equal(primitive.bindMatrixOrder, 'row-major');
          for (let vertex = 0; vertex < primitive.vertexCount; vertex += 1) {
            let weightSum = 0;
            let influenceCount = 0;
            for (let slot = 0; slot < 4; slot += 1) {
              const offset = vertex * 4 + slot;
              if (boneWeights[offset] > 0) {
                influenceCount += 1;
                assert.ok(
                  boneIndices[offset] < boneCount,
                  `${model.assetId}/${shapeKey} 骨骼索引越界`,
                );
              }
              weightSum += boneWeights[offset];
            }
            assert.ok(
              Math.abs(weightSum - 1) <= 1e-5,
              `${model.assetId}/${shapeKey} 顶点 ${vertex} 权重和 ${weightSum}`,
            );
            maximumInfluences = Math.max(maximumInfluences, influenceCount);
          }
          for (let index = 0; index < bindMatrices.length; index += 1) {
            assert.equal(Number.isFinite(bindMatrices[index]), true);
          }
          if (primitive.binding === 'ni-skin-data') {
            skinnedPrimitives += 1;
            skinnedVertices += primitive.vertexCount;
            truncatedVertices += primitive.truncatedVertices;
          } else if (primitive.binding === 'rigid-parent-node') {
            rigidPrimitives += 1;
          } else {
            assert.fail(`${model.assetId}/${shapeKey} 绑定类型未知`);
          }
        }
      }
    }
  }
  assert.equal(skinnedPrimitives, 1191);
  assert.equal(rigidPrimitives, 22);
  assert.equal(skinnedVertices, 253918);
  assert.equal(truncatedVertices, 135);
  assert.equal(maximumInfluences, 4);
});
