#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_COORDINATE_SYSTEM,
  encodeFloat32ArrayBase64,
  encodeUint16ArrayBase64,
} from '../public/character-mesh-format.js';
import {
  KEYFRAME_SUPPORTED_VERSIONS,
  parseKeyframe,
} from '../src/keyframe-format.js';
import {
  collectSceneLods,
  composeMatrix4,
  identityMatrix4,
  nifTransformToMatrix4,
  parseNif,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-character-assets.json');
const assetManifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets.manifest.json',
);
const animationRoot = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets',
  'animations',
);
const animationManifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-animations.manifest.json',
);
const ANIMATION_SCHEMA = 1;
const ANIMATION_FORMAT = 'gayax-kf-skeletal-animation-v1';
const ANIMATION_LIBRARY_FORMAT = 'gayax-kf-skeletal-animation-v1';
const MAX_VERTEX_INFLUENCES = 4;
const ACTION_KEYS = [
  'idle',
  'move',
  'walk',
  'jump',
  'jump_idle',
  'attack',
  'cast',
  'hit',
  'death',
];
const LOOP_ACTIONS = new Set(['idle', 'move', 'walk', 'jump_idle']);
const INFERRED_SEQUENCE_ACTION_KEYS = new Set(['jump', 'jump_idle']);
const PLAYER_FALLBACK_BY_CHARACTER = Object.freeze({
  p0023: 'p0016',
});
const PREFER_PLAYER_FALLBACK = new Set(['p0023']);
const DEFAULT_PLAYER_FALLBACK = 'p0000';
const NODE_TYPES = new Set(['NiNode', 'NiLODNode', 'NiBillboardNode']);
const IDENTITY_ROTATION = Object.freeze([1, 0, 0, 0, 1, 0, 0, 0, 1]);
const IDENTITY_MATRIX = Object.freeze(identityMatrix4());
const ENTRY_ACTION_PRIORITIES = Object.freeze({
  idle: Object.freeze({ 1: 0 }),
  move: Object.freeze({ 17: 0, 9: 1 }),
  walk: Object.freeze({ 9: 0 }),
  jump: Object.freeze({ 18: 0 }),
  jump_idle: Object.freeze({ 19: 0 }),
  attack: Object.freeze({ 21: 0 }),
  cast: Object.freeze({ 113: 0, 114: 1 }),
  hit: Object.freeze({ 89: 0 }),
  death: Object.freeze({ 103: 0 }),
});

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir };
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function numericIdSort(left, right) {
  return left.localeCompare(right, undefined, { numeric: true });
}

function compactKeyGroup(group, dimensions) {
  const interpolation = group.interpolation ?? 1;
  const values = [];
  let rowLength = 1 + dimensions;
  for (const key of group.keys) {
    const keyValues = Array.isArray(key.value) ? key.value : [key.value];
    values.push(key.time, ...keyValues);
    if (key.forward !== undefined) {
      const forward = Array.isArray(key.forward) ? key.forward : [key.forward];
      const backward = Array.isArray(key.backward) ? key.backward : [key.backward];
      values.push(...forward, ...backward);
      rowLength = 1 + dimensions * 3;
    } else if (key.tensionBiasContinuity) {
      values.push(...key.tensionBiasContinuity);
      rowLength = 1 + dimensions + 3;
    }
  }
  return {
    interpolation,
    dimensions,
    keyCount: group.keys.length,
    rowLength,
    values: encodeFloat32ArrayBase64(values),
  };
}

function compactRotation(rotations) {
  if (rotations.rotationType === 4) {
    return {
      kind: 'euler',
      order: rotations.order,
      x: compactKeyGroup(rotations.x, 1),
      y: compactKeyGroup(rotations.y, 1),
      z: compactKeyGroup(rotations.z, 1),
    };
  }
  const values = [];
  let rowLength = 5;
  for (const key of rotations.keys) {
    values.push(key.time, ...key.value);
    if (key.tensionBiasContinuity) {
      values.push(...key.tensionBiasContinuity);
      rowLength = 8;
    }
  }
  return {
    kind: 'quaternion',
    rotationType: rotations.rotationType,
    keyCount: rotations.keys.length,
    rowLength,
    values: encodeFloat32ArrayBase64(values),
  };
}

function compactTrack(track) {
  const data = track.data;
  const compact = {};
  if (data?.rotations?.keyCount > 0) {
    compact.rotation = compactRotation(data.rotations);
  }
  if (data?.translations?.keyCount > 0) {
    compact.translation = compactKeyGroup(data.translations, 3);
  }
  if (data?.scales?.keyCount > 0) {
    compact.scale = compactKeyGroup(data.scales, 1);
  }
  return {
    target: track.targetName,
    ...(Object.keys(compact).length > 0 ? compact : {}),
  };
}

function compactSequence(sequence) {
  return sequence.tracks.map(compactTrack);
}

function invertMatrix4(matrix) {
  const augmented = [];
  for (let row = 0; row < 4; row += 1) {
    augmented.push([
      matrix[row * 4],
      matrix[row * 4 + 1],
      matrix[row * 4 + 2],
      matrix[row * 4 + 3],
      row === 0 ? 1 : 0,
      row === 1 ? 1 : 0,
      row === 2 ? 1 : 0,
      row === 3 ? 1 : 0,
    ]);
  }
  for (let column = 0; column < 4; column += 1) {
    let pivotRow = column;
    for (let row = column + 1; row < 4; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivotRow][column])) {
        pivotRow = row;
      }
    }
    const pivot = augmented[pivotRow][column];
    if (Math.abs(pivot) < 1e-12) {
      throw new Error(`矩阵不可逆，列 ${column} 主元接近 0`);
    }
    if (pivotRow !== column) {
      [augmented[pivotRow], augmented[column]] = [
        augmented[column],
        augmented[pivotRow],
      ];
    }
    const divisor = augmented[column][column];
    for (let index = 0; index < 8; index += 1) {
      augmented[column][index] /= divisor;
    }
    for (let row = 0; row < 4; row += 1) {
      if (row === column) continue;
      const factor = augmented[row][column];
      if (factor === 0) continue;
      for (let index = 0; index < 8; index += 1) {
        augmented[row][index] -= factor * augmented[column][index];
      }
    }
  }
  return augmented.flatMap((row) => row.slice(4));
}

function skeletonRestWorldMatrices(skeleton) {
  const restWorld = [];
  for (const node of skeleton.nodes) {
    const local = nifTransformToMatrix4(node);
    restWorld.push(
      node.parent >= 0
        ? composeMatrix4(restWorld[node.parent], local)
        : local,
    );
  }
  return restWorld;
}

function parentNodeBlockMap(blocks) {
  const parents = new Map();
  for (const block of blocks) {
    if (!Array.isArray(block.children)) continue;
    for (const childRef of block.children) {
      if (childRef >= 0) parents.set(childRef, block.index);
    }
  }
  return parents;
}

function findRigidAncestorNode(skeleton, parentNodeRefs, shapeBlockIndex) {
  let nodeBlockIndex = parentNodeRefs.get(shapeBlockIndex);
  while (nodeBlockIndex !== undefined) {
    const nodeIndex = skeleton.blockToNodeIndex.get(nodeBlockIndex);
    if (nodeIndex !== undefined) return nodeIndex;
    nodeBlockIndex = parentNodeRefs.get(nodeBlockIndex);
  }
  return 0;
}

function sequenceActionMatches(category, sequenceName) {
  const normalized = sequenceName.trim().toLowerCase();
  const result = [];
  const append = (key) => {
    if (!result.includes(key)) result.push(key);
  };
  if (normalized === 'jump') {
    append('jump');
  }
  if (
    normalized === 'jump_idle'
    || normalized === 'jumpidle'
    || (category === 'player' && normalized === 'float')
  ) {
    append('jump_idle');
  }
  if (category === 'player') {
    if (
      normalized === 'stand_idle_1'
      || normalized === 'stand_idle_2'
      || normalized === 'stand_idle'
      || normalized === 'stand_idle_1l'
    ) {
      append('idle');
    }
    if (normalized === 'run_f' || normalized === 'run') {
      append('move');
    }
    if (normalized === 'walk_fa' || normalized === 'walk') {
      append('walk');
    }
    if (
      normalized === 'swing_a_1'
      || normalized === 'swing_a_2'
      || normalized === 'swing_a'
      || normalized === 'swing_udb'
    ) {
      append('attack');
    }
    if (
      normalized === 'cast_se_1'
      || normalized === 'cast_sa'
      || normalized === 'cast_sb'
      || normalized === 'cast_sc'
      || normalized === 'han_cast_1'
      || normalized === 'cast_1'
      || normalized === 'cast_2'
    ) {
      append('cast');
    }
    if (normalized === 'hit_a' || normalized === 'hit') {
      append('hit');
    }
    if (
      normalized === 'to_die'
      || normalized === 'die_2'
      || normalized === 'die_3'
    ) {
      append('death');
    }
    return result;
  }
  if (/^(wait|stand_idle[_ ]?[12]?|standidle[_ ]?[12]?|idle|mob_idle)$/.test(normalized)) {
    append('idle');
  }
  if (/^(run(?:_f)?|walk(?:_fa)?|walt)$/.test(normalized)) {
    append('move');
  }
  if (
    /^(attack|attack_?1|attack3|swing_(?:a|udb|ubd)|atack|ataack)$/.test(normalized)
  ) {
    append('attack');
  }
  if (/^(cast_(?:se|sc|sa)|cast_?[12])$/.test(normalized)) {
    append('cast');
  } else if (/^cast_r$/.test(normalized)) {
    append('cast');
  }
  if (/^(hit|hit_a)$/.test(normalized)) {
    append('hit');
  }
  if (/^(death|deatht|to_die|die|dei)$/.test(normalized)) {
    append('death');
  }
  return result;
}

function entryActionPriorities(entryName) {
  const match = /^\/?ap(\d{3})\.kf$/i.exec(entryName);
  if (!match) return [];
  const code = Number(match[1]);
  const result = [];
  for (const key of ACTION_KEYS) {
    const priority = ENTRY_ACTION_PRIORITIES[key][code];
    if (priority !== undefined) result.push({ key, priority });
  }
  return result;
}

function resolveEntryActionCandidates(entryName, category, sequenceName) {
  const candidates = new Map();
  for (const entry of entryActionPriorities(entryName)) {
    candidates.set(entry.key, {
      ...entry,
      mappingBasis: 'entry-priority',
    });
  }
  for (const key of sequenceActionMatches(category, sequenceName)) {
    if (!ACTION_KEYS.includes(key)) continue;
    const existing = candidates.get(key);
    if (existing) {
      if (!existing.mappingBasis.includes('sequence-name')) {
        existing.mappingBasis = `${existing.mappingBasis}+sequence-name`;
      }
      continue;
    }
    if (!INFERRED_SEQUENCE_ACTION_KEYS.has(key)) continue;
    candidates.set(key, {
      key,
      priority: Number.MAX_SAFE_INTEGER,
      mappingBasis: 'sequence-name',
    });
  }
  return [...candidates.values()];
}

function categoryForPackage(packageId) {
  return packageId.startsWith('m') ? 'mob' : 'player';
}

function loadAnimationPackages(clientDir) {
  const characterRoot = path.join(clientDir, 'Resource', 'Character');
  const packageFiles = fs.readdirSync(characterRoot)
    .filter((fileName) => /^[pm]\d{4}\.grs$/i.test(fileName))
    .sort(numericIdSort);
  const packages = new Map();
  const inventory = [];
  const versionCounts = {};
  const rotationTypeCounts = {};
  const interpolationCounts = {};
  let entryCount = 0;
  let sequenceCount = 0;
  let trackCount = 0;
  let blockCount = 0;
  let rawDecodedBytes = 0;

  for (const fileName of packageFiles) {
    const packageId = fileName.replace(/\.grs$/i, '').toLowerCase();
    const category = categoryForPackage(packageId);
    const sourcePath = path.join(characterRoot, fileName);
    const relativePath = `Resource/Character/${fileName}`;
    const buffer = fs.readFileSync(sourcePath);
    const { index } = readGrsFile(sourcePath);
    const keyStream = createKeyStream();
    const candidates = Object.fromEntries(ACTION_KEYS.map((key) => [key, []]));
    const entries = [];

    for (const entry of index.entries) {
      const decoded = decodeGrsResource(buffer, index, entry, keyStream);
      const parsed = parseKeyframe(decoded);
      if (parsed.sequences.length !== 1) {
        throw new Error(
          `${fileName} ${entry.name} 期望 1 个 NiSequence，实际 ${parsed.sequences.length}`,
        );
      }
      const sequence = parsed.sequences[0];
      const actionPriorities = resolveEntryActionCandidates(
        entry.name,
        category,
        sequence.name,
      );
      const actionKeys = actionPriorities.map((entry) => entry.key);
      const compactTracks = actionKeys.length > 0 ? compactSequence(sequence) : null;
      const item = {
        name: entry.name,
        offset: entry.offset,
        storedSize: entry.storedSize,
        size: entry.size,
        decodedBytes: decoded.length,
        sha256: sha256(decoded),
        version: parsed.format.version,
        blockCount: parsed.blockCount,
        sequenceName: sequence.name,
        duration: Number(sequence.duration.toFixed(6)),
        trackCount: sequence.trackCount,
        actionKeys,
      };
      entries.push(item);
      inventory.push({
        package: relativePath,
        entry: entry.name,
        offset: entry.offset,
        storedSize: entry.storedSize,
        size: entry.size,
        decodedBytes: decoded.length,
        sha256: item.sha256,
        version: item.version,
        blockCount: item.blockCount,
        sequence: sequence.name,
        duration: item.duration,
        trackCount: item.trackCount,
        actionKeys,
      });
      for (const key of actionKeys) {
        const priority = actionPriorities
          .find((entry) => entry.key === key)?.priority
          ?? Number.MAX_SAFE_INTEGER;
        candidates[key].push({
          key,
          priority,
          sourcePackage: packageId,
          sourcePath: relativePath,
          entryName: entry.name,
          sequenceName: sequence.name,
          version: parsed.format.version,
          duration: sequence.duration,
          sourceTrackCount: sequence.trackCount,
          entrySha256: item.sha256,
          loop: LOOP_ACTIONS.has(key),
          mappingBasis: actionPriorities
            .find((entry) => entry.key === key)?.mappingBasis ?? null,
          tracks: compactTracks,
        });
      }
      entryCount += 1;
      sequenceCount += parsed.sequences.length;
      trackCount += sequence.trackCount;
      blockCount += parsed.blockCount;
      rawDecodedBytes += decoded.length;
      versionCounts[parsed.format.version] = (
        (versionCounts[parsed.format.version] ?? 0) + 1
      );
      for (const block of parsed.blocks) {
        if (block.type === 'NiKeyframeData') {
          const rotationKey = String(block.rotationType);
          rotationTypeCounts[rotationKey] = (
            (rotationTypeCounts[rotationKey] ?? 0) + 1
          );
          for (const group of [block.translations, block.scales]) {
            const interpolationKey = String(group.interpolation);
            interpolationCounts[interpolationKey] = (
              (interpolationCounts[interpolationKey] ?? 0) + 1
            );
          }
        }
      }
    }

    packages.set(packageId, {
      id: packageId,
      category,
      path: relativePath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      entryCount: index.entries.length,
      entries,
      candidates,
    });
  }

  return {
    packages,
    inventory,
    summary: {
      packages: packages.size,
      entries: entryCount,
      sequences: sequenceCount,
      tracks: trackCount,
      blocks: blockCount,
      rawDecodedBytes,
      versions: versionCounts,
      rotationTypes: rotationTypeCounts,
      interpolationTypes: interpolationCounts,
    },
  };
}

function chooseActions(characterId, category, packages) {
  const ownPackage = packages.get(characterId) ?? null;
  const fallbackId = category === 'player'
    ? PLAYER_FALLBACK_BY_CHARACTER[characterId] ?? DEFAULT_PLAYER_FALLBACK
    : null;
  const fallbackPackage = category === 'player'
    ? packages.get(fallbackId) ?? null
    : null;
  const bestCandidate = (pkg, key) => [...(pkg?.candidates?.[key] ?? [])]
    .sort((left, right) => (
      (left.priority ?? Number.MAX_SAFE_INTEGER)
        - (right.priority ?? Number.MAX_SAFE_INTEGER)
    ))[0] ?? null;
  const actions = {};
  const evidence = {};
  for (const key of ACTION_KEYS) {
    const own = PREFER_PLAYER_FALLBACK.has(characterId)
      ? null
      : bestCandidate(ownPackage, key);
    const fallback = bestCandidate(fallbackPackage, key);
    const selected = own ?? fallback;
    if (!selected) {
      evidence[key] = { missing: true };
      continue;
    }
    const inferredJump = INFERRED_SEQUENCE_ACTION_KEYS.has(key);
    const mapping = inferredJump
      ? {
        evidenceClass: 'B-inferred',
        basis: selected.mappingBasis ?? 'entry-priority',
        note:
          '原版 ap018/ap019 跳跃动作按序号与序列名推断接入，尚未完成客户端状态机与常量表 A 级证据闭合。',
      }
      : null;
    actions[key] = {
      key,
      loop: LOOP_ACTIONS.has(key),
      duration: selected.duration,
      source: {
        package: selected.sourcePath,
        packageId: selected.sourcePackage,
        entry: selected.entryName,
        sequenceName: selected.sequenceName,
        version: selected.version,
        duration: selected.duration,
        entrySha256: selected.entrySha256,
        fallback: own ? null : `${fallbackId}-shared-player-skeleton`,
        ...(mapping ? { mapping } : {}),
      },
      sourceTrackCount: selected.sourceTrackCount,
      tracks: selected.tracks,
    };
    evidence[key] = {
      sourcePackage: selected.sourcePackage,
      entry: selected.entryName,
      sequenceName: selected.sequenceName,
      duration: selected.duration,
      trackCount: selected.sourceTrackCount,
      fallback: !own,
      ...(mapping ? {
        grade: mapping.evidenceClass,
        mappingBasis: mapping.basis,
        note: mapping.note,
      } : {}),
    };
  }
  return { actions, evidence };
}

function transformPayload(block) {
  return {
    translation: [...block.translation],
    rotation: [...block.rotation],
    scale: block.scale,
  };
}

function buildLodSkeleton(parsed, lod) {
  const { blocks } = parsed;
  const rootBlock = blocks[parsed.rootIndex ?? 0];
  const isLodNode = rootBlock.type === 'NiLODNode';
  const identity = {
    translation: [0, 0, 0],
    rotation: [...IDENTITY_ROTATION],
    scale: 1,
  };
  const nodes = [{
    name: `__lod_root_${lod.index}`,
    parent: -1,
    blockIndex: isLodNode ? rootBlock.index : null,
    ...(isLodNode ? transformPayload(rootBlock) : identity),
  }];
  const blockToNodeIndex = new Map();

  const visit = (blockIndex, parentIndex) => {
    const block = blocks[blockIndex];
    if (!block || !NODE_TYPES.has(block.type)) return;
    const nodeIndex = nodes.length;
    nodes.push({
      name: block.name ?? '',
      parent: parentIndex,
      blockIndex,
      ...transformPayload(block),
    });
    blockToNodeIndex.set(blockIndex, nodeIndex);
    for (const childRef of block.children ?? []) {
      if (childRef < 0) continue;
      visit(childRef, nodeIndex);
    }
  };
  visit(lod.sourceNodeIndex, 0);
  return { nodes, blockToNodeIndex };
}

function buildVertexRemap(geometry, uvSetIndex) {
  const invalidVertices = new Set(geometry.invalidPositionVertexIndices ?? []);
  const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0];
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !Number.isFinite(geometry.normals[offset])
        || !Number.isFinite(geometry.normals[offset + 1])
        || !Number.isFinite(geometry.normals[offset + 2])
      ) {
        invalidVertices.add(vertex);
      }
    }
    if (uvSet) {
      const offset = vertex * 2;
      if (!Number.isFinite(uvSet[offset]) || !Number.isFinite(uvSet[offset + 1])) {
        invalidVertices.add(vertex);
      }
    }
  }

  const usedVertices = new Uint8Array(geometry.vertexCount);
  let droppedTriangles = 0;
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const offset = triangle * 3;
    const a = geometry.indices[offset];
    const b = geometry.indices[offset + 1];
    const c = geometry.indices[offset + 2];
    if (
      invalidVertices.has(a)
      || invalidVertices.has(b)
      || invalidVertices.has(c)
    ) {
      droppedTriangles += 1;
      continue;
    }
    usedVertices[a] = 1;
    usedVertices[b] = 1;
    usedVertices[c] = 1;
  }

  const compact = invalidVertices.size > 0 || droppedTriangles > 0;
  const sourceToOutput = new Int32Array(geometry.vertexCount).fill(-1);
  const sourceByOutput = [];
  if (compact) {
    for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
      if (usedVertices[vertex] && !invalidVertices.has(vertex)) {
        sourceToOutput[vertex] = sourceByOutput.length;
        sourceByOutput.push(vertex);
      }
    }
  } else {
    for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
      sourceToOutput[vertex] = vertex;
      sourceByOutput.push(vertex);
    }
  }
  return {
    sourceToOutput,
    sourceByOutput,
    droppedVertices: invalidVertices.size,
    droppedTriangles,
  };
}

function buildSkinBuffers({
  parsed,
  lod,
  skeleton,
  modelJson,
  modelLod,
  bones,
  boneRefToIndex,
  rigidBoneIndexByShape,
  restWorld,
  stats,
}) {
  const { blocks } = parsed;
  const primitives = modelLod?.primitives ?? [];
  const skinPrimitives = {};
  const shapeWorldByBlock = new Map(
    lod.shapes.map((entry) => [entry.blockIndex, entry.worldMatrix]),
  );
  for (const primitive of primitives) {
    const shapeBlockIndex = primitive.shapeBlockIndex;
    const shape = blocks[shapeBlockIndex];
    if (!shape) {
      throw new Error(`模型 ${modelJson.assetId} LOD ${lod.index} 缺少 shape #${shapeBlockIndex}`);
    }
    const geometry = blocks[shape.dataRef];
    if (shape.skinInstanceRef < 0) {
      const boneIndex = rigidBoneIndexByShape.get(shapeBlockIndex);
      if (boneIndex === undefined) {
        throw new Error(
          `模型 ${modelJson.assetId} 刚性 primitive ${shapeBlockIndex} 缺少骨骼绑定`,
        );
      }
      const remap = buildVertexRemap(geometry, primitive.uvSet ?? 0);
      if (remap.sourceByOutput.length !== primitive.vertexCount) {
        throw new Error(
          `模型 ${modelJson.assetId} LOD ${lod.index} 刚性 primitive ${primitive.id} 顶点映射不一致：`
            + `${remap.sourceByOutput.length} != ${primitive.vertexCount}`,
        );
      }
      const vertexCount = remap.sourceByOutput.length;
      const boneIndices = new Uint16Array(vertexCount * 4);
      const boneWeights = new Float32Array(vertexCount * 4);
      for (let outputVertex = 0; outputVertex < vertexCount; outputVertex += 1) {
        boneIndices[outputVertex * 4] = boneIndex;
        boneWeights[outputVertex * 4] = 1;
      }
      const bindMatrices = new Float32Array(bones.length * 16);
      for (let bone = 0; bone < bones.length; bone += 1) {
        bindMatrices.set(IDENTITY_MATRIX, bone * 16);
      }
      const rigidNodeIndex = bones[boneIndex].nodeIndex;
      bindMatrices.set(
        invertMatrix4(restWorld[rigidNodeIndex]),
        boneIndex * 16,
      );
      skinPrimitives[String(shapeBlockIndex)] = {
        binding: 'rigid-parent-node',
        vertexCount,
        sourceVertexCount: geometry.vertexCount,
        outputVertexCount: vertexCount,
        droppedVertices: remap.droppedVertices,
        droppedTriangles: remap.droppedTriangles,
        influenceCount: { 1: vertexCount },
        truncatedVertices: 0,
        missingWeightVertices: 0,
        boneIndices: encodeUint16ArrayBase64(boneIndices),
        boneWeights: encodeFloat32ArrayBase64(boneWeights),
        bindMatrices: encodeFloat32ArrayBase64(bindMatrices),
        bindMatrixCount: bones.length,
        bindMatrixOrder: 'row-major',
      };
      stats.unskinnedPrimitives += 1;
      continue;
    }
    const skinInstance = blocks[shape.skinInstanceRef];
    const skinData = blocks[skinInstance.dataRef];
    const remap = buildVertexRemap(geometry, primitive.uvSet ?? 0);
    if (remap.sourceByOutput.length !== primitive.vertexCount) {
      throw new Error(
        `模型 ${modelJson.assetId} LOD ${lod.index} primitive ${primitive.id} 顶点映射不一致：`
          + `${remap.sourceByOutput.length} != ${primitive.vertexCount}`,
      );
    }
    const weightsBySourceVertex = new Map();
    for (let boneSlot = 0; boneSlot < skinInstance.boneRefs.length; boneSlot += 1) {
      const boneRef = skinInstance.boneRefs[boneSlot];
      const boneIndex = boneRefToIndex.get(boneRef);
      if (!boneIndex) {
        throw new Error(
          `模型 ${modelJson.assetId} 蒙皮骨骼引用 #${boneRef} 未映射到 GPU 骨骼槽`,
        );
      }
      const sourceBone = skinData.bones[boneSlot];
      if (!sourceBone) {
        throw new Error(
          `模型 ${modelJson.assetId} skinData 骨骼槽 ${boneSlot} 缺失`,
        );
      }
      for (const entry of sourceBone.weights ?? []) {
        if (entry.vertexIndex >= geometry.vertexCount) {
          throw new Error(
            `模型 ${modelJson.assetId} 权重索引越界：${entry.vertexIndex} >= ${geometry.vertexCount}`,
          );
        }
        if (!weightsBySourceVertex.has(entry.vertexIndex)) {
          weightsBySourceVertex.set(entry.vertexIndex, []);
        }
        weightsBySourceVertex.get(entry.vertexIndex).push({
          boneIndex,
          weight: entry.weight,
        });
      }
    }

    const vertexCount = remap.sourceByOutput.length;
    const boneIndices = new Uint16Array(vertexCount * 4);
    const boneWeights = new Float32Array(vertexCount * 4);
    let truncatedVertices = 0;
    let missingWeightVertices = 0;
    let maximumInfluences = 0;
    for (let outputVertex = 0; outputVertex < vertexCount; outputVertex += 1) {
      const sourceVertex = remap.sourceByOutput[outputVertex];
      const influences = (weightsBySourceVertex.get(sourceVertex) ?? [])
        .filter((entry) => entry.weight > 0)
        .sort((left, right) => right.weight - left.weight);
      maximumInfluences = Math.max(maximumInfluences, influences.length);
      const selected = influences.slice(0, MAX_VERTEX_INFLUENCES);
      if (influences.length > MAX_VERTEX_INFLUENCES) truncatedVertices += 1;
      const total = selected.reduce((sum, entry) => sum + entry.weight, 0);
      if (!(total > 0)) {
        missingWeightVertices += 1;
        boneIndices[outputVertex * 4] = 0;
        boneWeights[outputVertex * 4] = 1;
        continue;
      }
      for (let index = 0; index < selected.length; index += 1) {
        const target = outputVertex * 4 + index;
        boneIndices[target] = selected[index].boneIndex;
        boneWeights[target] = selected[index].weight / total;
      }
    }
    const bindMatrices = new Float32Array(bones.length * 16);
    for (let bone = 0; bone < bones.length; bone += 1) {
      bindMatrices.set(IDENTITY_MATRIX, bone * 16);
    }
    const inverseShapeWorld = invertMatrix4(
      shapeWorldByBlock.get(shapeBlockIndex),
    );
    for (let boneSlot = 0; boneSlot < skinInstance.boneRefs.length; boneSlot += 1) {
      const boneIndex = boneRefToIndex.get(skinInstance.boneRefs[boneSlot]);
      const sourceBone = skinData.bones[boneSlot];
      const bindTransform = {
        rotation: sourceBone.rotation,
        translation: sourceBone.translation,
        scale: sourceBone.scale,
      };
      const bindMatrix = composeMatrix4(
        nifTransformToMatrix4(bindTransform),
        inverseShapeWorld,
      );
      bindMatrices.set(bindMatrix, boneIndex * 16);
    }
    skinPrimitives[String(shapeBlockIndex)] = {
      binding: 'ni-skin-data',
      vertexCount,
      sourceVertexCount: geometry.vertexCount,
      outputVertexCount: vertexCount,
      droppedVertices: remap.droppedVertices,
      droppedTriangles: remap.droppedTriangles,
      influenceCount: selectedInfluenceSummary(weightsBySourceVertex),
      truncatedVertices,
      missingWeightVertices,
      boneIndices: encodeUint16ArrayBase64(boneIndices),
      boneWeights: encodeFloat32ArrayBase64(boneWeights),
      bindMatrices: encodeFloat32ArrayBase64(bindMatrices),
      bindMatrixCount: bones.length,
      bindMatrixOrder: 'row-major',
    };
    stats.skinnedPrimitives += 1;
    stats.skinnedVertices += vertexCount;
    stats.truncatedVertices += truncatedVertices;
    stats.missingWeightVertices += missingWeightVertices;
    stats.maximumInfluences = Math.max(stats.maximumInfluences, maximumInfluences);
  }
  return skinPrimitives;
}

function selectedInfluenceSummary(weightsBySourceVertex) {
  const counts = {};
  for (const influences of weightsBySourceVertex.values()) {
    const count = influences.filter((entry) => entry.weight > 0).length;
    counts[String(count)] = (counts[String(count)] ?? 0) + 1;
  }
  return counts;
}

function buildModelVariantsForCharacter({
  character,
  metadata,
  packages,
  stats,
}) {
  const models = {};
  for (const modelSummary of metadata.models.filter(
    (entry) => entry.characterId === character.id,
  )) {
    const modelPath = path.join(projectRoot, modelSummary.path);
    const nifPath = path.join(projectRoot, modelSummary.source.nifPath);
    const modelJson = readJson(modelPath);
    const parsed = parseNif(fs.readFileSync(nifPath));
    const sceneLods = collectSceneLods(parsed);
    const parentNodeRefs = parentNodeBlockMap(parsed.blocks);
    const lods = [];

    for (const lod of sceneLods) {
      const modelLod = modelJson.lods.find((entry) => entry.index === lod.index)
        ?? modelJson.lods[lod.index]
        ?? null;
      if (!modelLod) {
        throw new Error(`模型 ${modelSummary.assetId} 缺少 LOD ${lod.index}`);
      }
      const skeleton = buildLodSkeleton(parsed, lod);
      const restWorld = skeletonRestWorldMatrices(skeleton);
      const bones = [{
        name: '__identity__',
        nodeIndex: -1,
      }];
      const boneRefToIndex = new Map();
      const rigidBoneIndexByShape = new Map();
      const rigidNodeToBone = new Map();
      for (const primitive of modelLod.primitives) {
        const shape = parsed.blocks[primitive.shapeBlockIndex];
        if (!shape || shape.skinInstanceRef < 0) continue;
        const skinInstance = parsed.blocks[shape.skinInstanceRef];
        for (const boneRef of skinInstance.boneRefs) {
          if (boneRefToIndex.has(boneRef)) continue;
          const nodeIndex = skeleton.blockToNodeIndex.get(boneRef);
          if (nodeIndex === undefined) {
            throw new Error(
              `模型 ${modelSummary.assetId} LOD ${lod.index} 骨骼 #${boneRef} 不在场景层级中`,
            );
          }
          const boneIndex = bones.length;
          boneRefToIndex.set(boneRef, boneIndex);
          bones.push({
            name: parsed.blocks[boneRef].name ?? '',
            nodeIndex,
            blockIndex: boneRef,
          });
        }
      }
      for (const primitive of modelLod.primitives) {
        const shape = parsed.blocks[primitive.shapeBlockIndex];
        if (!shape || shape.skinInstanceRef >= 0) continue;
        const nodeIndex = findRigidAncestorNode(
          skeleton,
          parentNodeRefs,
          primitive.shapeBlockIndex,
        );
        let boneIndex = rigidNodeToBone.get(nodeIndex);
        if (boneIndex === undefined) {
          boneIndex = bones.length;
          const node = skeleton.nodes[nodeIndex];
          bones.push({
            name: node.name ?? '',
            nodeIndex,
            blockIndex: node.blockIndex ?? null,
          });
          rigidNodeToBone.set(nodeIndex, boneIndex);
        }
        rigidBoneIndexByShape.set(primitive.shapeBlockIndex, boneIndex);
      }
      const skinPrimitives = buildSkinBuffers({
        parsed,
        lod,
        skeleton,
        modelJson,
        modelLod,
        bones,
        boneRefToIndex,
        rigidBoneIndexByShape,
        restWorld,
        stats,
      });
      if (skinPrimitives) {
        stats.skinnedModels.add(modelSummary.assetId);
      }
      lods.push({
        index: lod.index,
        near: lod.near,
        far: lod.far,
        sourceNodeIndex: lod.sourceNodeIndex,
        nodes: skeleton.nodes,
        bones,
        primitives: skinPrimitives,
      });
      stats.lods += 1;
    }
    models[modelSummary.assetId] = {
      assetId: modelSummary.assetId,
      variant: modelSummary.variant,
      sourceNif: modelSummary.source.nifPath,
      sourceNifSha256: modelSummary.source.sha256,
      lods,
    };
    stats.modelVariants += 1;
  }
  return models;
}

function actionCompatibility(actions, models) {
  const firstModel = Object.values(models)[0];
  if (!firstModel?.lods?.[0]) return {};
  const nodes = firstModel.lods[0].nodes;
  const nameCounts = new Map();
  for (const node of nodes) {
    if (node.name.startsWith('__')) continue;
    nameCounts.set(node.name, (nameCounts.get(node.name) ?? 0) + 1);
  }
  const result = {};
  for (const [key, action] of Object.entries(actions)) {
    const uniqueMatched = action.tracks.filter(
      (track) => nameCounts.get(track.target) === 1,
    );
    const uniqueTargets = new Set(uniqueMatched.map((track) => track.target));
    result[key] = {
      sourceTrackCount: action.sourceTrackCount,
      storedTrackCount: action.tracks.length,
      matchedTracks: uniqueTargets.size,
      unmatchedTracks: action.tracks.length - uniqueTargets.size,
      matchedRatio: Number(
        (uniqueTargets.size / Math.max(1, action.tracks.length)).toFixed(4),
      ),
    };
  }
  return result;
}

function main() {
  const { clientDir } = parseArgs(process.argv.slice(2));
  const metadata = readJson(metadataPath);
  const assetManifest = readJson(assetManifestPath);
  const library = loadAnimationPackages(clientDir);
  const stats = {
    bundles: 0,
    characters: 0,
    modelVariants: 0,
    lods: 0,
    skinnedModels: new Set(),
    skinnedPrimitives: 0,
    unskinnedPrimitives: 0,
    skinnedVertices: 0,
    truncatedVertices: 0,
    missingWeightVertices: 0,
    maximumInfluences: 0,
    actions: {},
    missingActions: {},
  };
  const bundles = [];

  for (const character of metadata.characters) {
    const actionSelection = chooseActions(
      character.id,
      character.category,
      library.packages,
    );
    const models = buildModelVariantsForCharacter({
      character,
      metadata,
      packages: library.packages,
      stats,
    });
    const compatibility = actionCompatibility(actionSelection.actions, models);
    const sourcePackages = new Set(
      Object.values(actionSelection.evidence)
        .filter((entry) => !entry.missing)
        .map((entry) => entry.sourcePackage),
    );
    const bundle = {
      schema: ANIMATION_SCHEMA,
      format: ANIMATION_FORMAT,
      characterId: character.id,
      category: character.category,
      sourcePackages: [...sourcePackages].sort(),
      coordinateSystem: {
        ...CHARACTER_MESH_COORDINATE_SYSTEM,
        animationSpace: 'nif-local-bind-to-world-delta',
      },
      quaternionOrder: 'wxyz',
      maxVertexInfluences: MAX_VERTEX_INFLUENCES,
      actions: actionSelection.actions,
      models,
      evidence: {
        actionSelection: actionSelection.evidence,
        compatibility,
        skinning:
          'NiSkinInstance 骨骼引用 + NiSkinData 顶点索引/权重，经与模型导入器一致的无效顶点/三角形压缩重映射，最多保留 4 个最高权重并归一化。',
        poseApplication:
          '源网格顶点为模型空间绑定姿态；每个 primitive 导出 NiSkinData 绑定矩阵 boneData * inverse(shapeWorld)（刚性挂件绑定最近父节点），Web 端计算 C * BoneWorld_anim * bindMatrix * C^-1。',
      },
    };
    const filePath = path.join(animationRoot, `${character.id}.json`);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const buffer = Buffer.from(`${JSON.stringify(bundle)}\n`);
    fs.writeFileSync(filePath, buffer);
    const actionKeys = Object.keys(bundle.actions);
    bundles.push({
      characterId: character.id,
      category: character.category,
      path: relativeProjectPath(filePath),
      bytes: buffer.length,
      sha256: sha256(buffer),
      models: Object.keys(models),
      actions: actionKeys,
      sourcePackages: bundle.sourcePackages,
      missingActions: ACTION_KEYS.filter((key) => !actionKeys.includes(key)),
      compatibility,
    });
    for (const key of ACTION_KEYS) {
      if (bundle.actions[key]) {
        stats.actions[key] = (stats.actions[key] ?? 0) + 1;
      } else {
        stats.missingActions[key] = (stats.missingActions[key] ?? 0) + 1;
      }
    }
    stats.bundles += 1;
    stats.characters += 1;
  }

  const bundleTotalBytes = bundles.reduce((sum, bundle) => sum + bundle.bytes, 0);
  const animationSummary = {
    imported: true,
    schema: ANIMATION_SCHEMA,
    format: ANIMATION_LIBRARY_FORMAT,
    bundleRoot: relativeProjectPath(animationRoot),
    manifest: relativeProjectPath(animationManifestPath),
    quaternionOrder: 'wxyz',
    maxVertexInfluences: MAX_VERTEX_INFLUENCES,
    source: {
      packages: library.summary.packages,
      entries: library.summary.entries,
      sequences: library.summary.sequences,
      tracks: library.summary.tracks,
      blocks: library.summary.blocks,
      rawDecodedBytes: library.summary.rawDecodedBytes,
      versions: library.summary.versions,
      rotationTypes: library.summary.rotationTypes,
      interpolationTypes: library.summary.interpolationTypes,
    },
    output: {
      bundles: bundles.length,
      bytes: bundleTotalBytes,
      modelVariants: stats.modelVariants,
      lods: stats.lods,
      skinnedModels: stats.skinnedModels.size,
      skinnedPrimitives: stats.skinnedPrimitives,
      unskinnedPrimitives: stats.unskinnedPrimitives,
      skinnedVertices: stats.skinnedVertices,
      truncatedVertices: stats.truncatedVertices,
      missingWeightVertices: stats.missingWeightVertices,
      maximumInfluences: stats.maximumInfluences,
      actions: stats.actions,
      missingActions: stats.missingActions,
    },
    limitations: [
      '动画只导入核心动作（待机、移动、普通攻击、施法、受击、死亡），其余 2,176 个 KF 的原动作名、时长、轨道数与哈希已完整登记在清单。',
      '四元数按实测 WXYZ 读取；TBC/二次关键帧保留原始切线数据，Web 运行时以关键姿态间的线性/球面插值近似播放。',
      '每个顶点保留最高 4 个权重并归一化；m1100 等无外部纹理模型仍不能渲染，因此不参与可见蒙皮验证。',
      '动作来源是原客户端 KF；怪物动作缺失时保持绑定姿态，不用原创动作冒充原版动作。',
    ],
  };

  metadata.animations = animationSummary;
  metadata.summary = {
    ...metadata.summary,
    animationPackages: library.summary.packages,
    animationEntries: library.summary.entries,
    animationSequences: library.summary.sequences,
    animationTracks: library.summary.tracks,
    animationBundles: bundles.length,
    animationActions: Object.values(stats.actions).reduce((sum, count) => sum + count, 0),
    skinnedModels: stats.skinnedModels.size,
    skinnedVerticesPerAllLods: stats.skinnedVertices,
  };
  metadata.evidence = {
    ...metadata.evidence,
    staticPoseBoundary:
      '模型包仍以绑定姿态网格作为稳定输入，NiSkinInstance/NiSkinData 权重与 KF 骨骼动画由独立动画束在 WebGL2 运行时应用',
    skinningAndAnimation: {
      kfVersions: KEYFRAME_SUPPORTED_VERSIONS,
      parsedEntries: library.summary.entries,
      parsedSequences: library.summary.sequences,
      parsedTracks: library.summary.tracks,
      parsedFailures: 0,
      quaternionOrder: 'wxyz',
      rotationTypes: library.summary.rotationTypes,
      interpolationTypes: library.summary.interpolationTypes,
      poseApplication:
        '源网格顶点为模型空间绑定姿态；每个 primitive 导出 NiSkinData 绑定矩阵 boneData * inverse(shapeWorld)（刚性挂件绑定最近父节点），Web 端计算 C * BoneWorld_anim * bindMatrix * C^-1。',
      animationBoundary: animationSummary.limitations,
    },
  };
  metadata.limitations = [
    '源模型网格包仍为绑定姿态；浏览器通过独立动画束应用 NiSkinInstance/NiSkinData 蒙皮与核心 KF 动画。',
    '每个顶点最多保留 4 个权重并归一化；m1100 源 NIF 无纹理/材质网格，仍是显式空模型包。',
    '当前只播放 7 类核心动作；装备驱动换装、武器/披风附加网格与 NPC 外观覆盖仍未完成。',
    'm1099 内嵌 NiPixelData 与多纹理帧仅保留原始 NIF；核心动画使用外部 base 贴图和骨骼 KF。',
  ];
  const metadataBuffer = writeJson(metadataPath, metadata);

  const outputManifest = {
    schema: 1,
    format: 'gayax-kf-skeletal-animation-import-manifest-v1',
    outputMetadata: relativeProjectPath(metadataPath),
    outputMetadataBytes: metadataBuffer.length,
    outputMetadataSha256: sha256(metadataBuffer),
    sourceRoot: relativeProjectPath(clientDir),
    summary: animationSummary,
    packages: [...library.packages.values()].map((entry) => ({
      id: entry.id,
      category: entry.category,
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
      entryCount: entry.entryCount,
    })),
    entries: library.inventory,
    bundles,
  };
  const animationManifestBuffer = writeJson(animationManifestPath, outputManifest);

  assetManifest.counts = {
    ...assetManifest.counts,
    animationPackages: library.summary.packages,
    animationEntries: library.summary.entries,
    animationBundles: bundles.length,
    animationBytes: bundleTotalBytes,
  };
  assetManifest.animationManifest = {
    path: relativeProjectPath(animationManifestPath),
    bytes: animationManifestBuffer.length,
    sha256: sha256(animationManifestBuffer),
  };
  assetManifest.outputBytes = metadataBuffer.length;
  assetManifest.outputSha256 = sha256(metadataBuffer);
  writeJson(assetManifestPath, assetManifest);

  process.stdout.write(`${JSON.stringify({
    summary: {
      ...library.summary,
      bundles: bundles.length,
      bundleBytes: bundleTotalBytes,
      skinnedModels: stats.skinnedModels.size,
      skinnedPrimitives: stats.skinnedPrimitives,
      skinnedVertices: stats.skinnedVertices,
      truncatedVertices: stats.truncatedVertices,
      missingWeightVertices: stats.missingWeightVertices,
      maximumInfluences: stats.maximumInfluences,
      actions: stats.actions,
      missingActions: stats.missingActions,
    },
    output: {
      metadata: relativeProjectPath(metadataPath),
      manifest: relativeProjectPath(animationManifestPath),
      manifestSha256: sha256(animationManifestBuffer),
    },
  }, null, 2)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

export {
  ANIMATION_FORMAT,
  ANIMATION_LIBRARY_FORMAT,
  ANIMATION_SCHEMA,
  MAX_VERTEX_INFLUENCES,
  buildLodSkeleton,
  buildVertexRemap,
  compactKeyGroup,
  compactRotation,
  compactSequence,
  loadAnimationPackages,
  resolveEntryActionCandidates,
  sequenceActionMatches,
};
