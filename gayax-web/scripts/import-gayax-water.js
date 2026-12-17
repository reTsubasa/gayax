#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  NIF_OBSERVED_BLOCK_TYPES,
  NIF_SUPPORTED_MAGIC,
  NIF_SUPPORTED_VERSION,
  collectSceneLods,
  parseNif,
  textureIdFromSourceFile,
  transformPoint,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  WATER_ASSET_SCHEMA,
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
} from '../src/water-assets.js';
import {
  buildWaterNifPlacement,
  buildWaterPlacementContext,
  buildWaterPlacementPlan,
} from '../src/water-placement.js';

export {
  WATER_ASSET_SCHEMA,
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
};

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

export const WATER_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_BLOCK_TYPES,
  'NiTriStrips',
  'NiTriStripsData',
]);
export const WATER_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

const NIF_BLEND_FUNCTION_NAMES = Object.freeze([
  'ONE',
  'ZERO',
  'SRC_COLOR',
  'ONE_MINUS_SRC_COLOR',
  'DST_COLOR',
  'ONE_MINUS_DST_COLOR',
  'SRC_ALPHA',
  'ONE_MINUS_SRC_ALPHA',
  'DST_ALPHA',
  'ONE_MINUS_DST_ALPHA',
  'SRC_ALPHA_SATURATE',
]);

const PACKAGE_SPECS = Object.freeze([
  Object.freeze({
    key: 'nif',
    relativePath: 'Resource/Zone/water.grs',
    kind: 'nif',
    rootName: '/zone/water',
  }),
  Object.freeze({
    key: 'png',
    relativePath: 'Resource/Zone/water_png.grs',
    kind: 'png',
    rootName: '/textures/zone/water',
  }),
  Object.freeze({
    key: 'dds',
    relativePath: 'Resource/Zone/water_dds.grs',
    kind: 'dds',
    rootName: '/textures/zone/water',
  }),
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeOutputPath(filePath, outputRoot) {
  return path.relative(outputRoot, filePath).replaceAll('\\', '/');
}

function writeBuffer(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  return {
    buffer: writeBuffer(filePath, buffer),
    sha256: sha256(buffer),
  };
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  let outputRoot = projectRoot;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--output' && argv[index + 1]) {
      outputRoot = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir, outputRoot };
}

function packageSummary(spec, buffer, index) {
  return {
    key: spec.key,
    path: spec.relativePath,
    kind: spec.kind,
    rootName: index.root,
    expectedRootName: spec.rootName,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
    entries: index.entries
      .map((entry) => ({
        name: entry.name,
        timestamp: entry.timestamp,
        storedSize: entry.storedSize,
        size: entry.size,
        offset: entry.offset,
        hashHex: entry.hash.toString('hex'),
      }))
      .sort((left, right) => (
        left.name.toLowerCase().localeCompare(right.name.toLowerCase())
      )),
  };
}

function indexEntryMap(index) {
  const result = new Map();
  for (const entry of index.entries) {
    result.set(entry.name.replaceAll('\\', '/').toLowerCase(), entry);
  }
  return result;
}

function inputRecord({
  packagePath,
  entry,
  outputPath,
  decoded,
  outputRoot,
  assetType,
}) {
  return {
    assetType,
    package: packagePath,
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    size: entry.size,
    timestamp: entry.timestamp,
    hashHex: entry.hash.toString('hex'),
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeOutputPath(outputPath, outputRoot),
  };
}

class KeyframeBlockReader {
  constructor(buffer, start, end, blockIndex) {
    this.buffer = buffer;
    this.offset = start;
    this.end = end;
    this.blockIndex = blockIndex;
  }

  need(length, label) {
    if (
      !Number.isInteger(length)
      || length < 0
      || this.offset + length > this.end
    ) {
      throw new Error(
        `水面 NiKeyframeData #${this.blockIndex} 在 ${label} 处越界`,
      );
    }
  }

  u32(label) {
    this.need(4, label);
    const value = this.buffer.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  f32(label) {
    this.need(4, label);
    const value = this.buffer.readFloatLE(this.offset);
    this.offset += 4;
    if (!Number.isFinite(value)) {
      throw new Error(
        `水面 NiKeyframeData #${this.blockIndex} ${label} 不是有限浮点数`,
      );
    }
    return value;
  }

  string(label) {
    const length = this.u32(`${label}.length`);
    if (length > 128) {
      throw new Error(`水面 NiKeyframeData #${this.blockIndex} ${label} 异常`);
    }
    this.need(length, label);
    const value = this.buffer.toString('latin1', this.offset, this.offset + length);
    this.offset += length;
    return value;
  }

  vec3(label) {
    return [
      this.f32(`${label}[0]`),
      this.f32(`${label}[1]`),
      this.f32(`${label}[2]`),
    ];
  }

  quat(label) {
    return [
      this.f32(`${label}[0]`),
      this.f32(`${label}[1]`),
      this.f32(`${label}[2]`),
      this.f32(`${label}[3]`),
    ];
  }
}

function readScalarKeyGroup(reader, label) {
  const keyCount = reader.u32(`${label}.keyCount`);
  if (keyCount > 1_000_000) {
    throw new Error(`水面 NiKeyframeData ${label} 关键帧数量异常：${keyCount}`);
  }
  let interpolation = null;
  if (keyCount > 0) {
    interpolation = reader.u32(`${label}.interpolation`);
    if (![0, 1, 2, 3, 5].includes(interpolation)) {
      throw new Error(
        `水面 NiKeyframeData ${label} 插值类型无效：${interpolation}`,
      );
    }
  }
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`${label}[${index}].time`),
      value: reader.f32(`${label}[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.f32(`${label}[${index}].forward`);
      key.backward = reader.f32(`${label}[${index}].backward`);
    } else if (interpolation === 3) {
      key.tensionBiasContinuity = [
        reader.f32(`${label}[${index}].tension`),
        reader.f32(`${label}[${index}].bias`),
        reader.f32(`${label}[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return { keyCount, interpolation, keys };
}

function readVectorKeyGroup(reader, label) {
  const keyCount = reader.u32(`${label}.keyCount`);
  if (keyCount > 1_000_000) {
    throw new Error(`水面 NiKeyframeData ${label} 关键帧数量异常：${keyCount}`);
  }
  let interpolation = null;
  if (keyCount > 0) {
    interpolation = reader.u32(`${label}.interpolation`);
    if (![0, 1, 2, 3, 5].includes(interpolation)) {
      throw new Error(
        `水面 NiKeyframeData ${label} 插值类型无效：${interpolation}`,
      );
    }
  }
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`${label}[${index}].time`),
      value: reader.vec3(`${label}[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.vec3(`${label}[${index}].forward`);
      key.backward = reader.vec3(`${label}[${index}].backward`);
    } else if (interpolation === 3) {
      key.tensionBiasContinuity = [
        reader.f32(`${label}[${index}].tension`),
        reader.f32(`${label}[${index}].bias`),
        reader.f32(`${label}[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return { keyCount, interpolation, keys };
}

function uniqueStateCount(states) {
  return new Set(states.map((state) => JSON.stringify(state))).size;
}

function firstLastTime(groups) {
  const times = groups.flatMap((group) => group.keys.map((key) => key.time));
  if (times.length === 0) return { firstTime: null, lastTime: null };
  return {
    firstTime: Math.min(...times),
    lastTime: Math.max(...times),
  };
}

function analyzeKeyframeDataBlock(buffer, block) {
  const reader = new KeyframeBlockReader(
    buffer,
    block.offset,
    block.endOffset,
    block.index,
  );
  const type = reader.string('blockType');
  if (type !== 'NiKeyframeData') {
    throw new Error(
      `水面块 #${block.index} 预期 NiKeyframeData，实际 ${type}`,
    );
  }
  const numRotationKeys = reader.u32('numRotationKeys');
  let rotationType = null;
  let rotationOrder = null;
  let rotationKeys = [];
  const rotationGroups = [];
  if (numRotationKeys > 0) {
    rotationType = reader.u32('rotationType');
    if (rotationType === 4) {
      rotationOrder = reader.f32('rotation.order');
      const x = readScalarKeyGroup(reader, 'rotations.x');
      const y = readScalarKeyGroup(reader, 'rotations.y');
      const z = readScalarKeyGroup(reader, 'rotations.z');
      rotationGroups.push(x, y, z);
      const keyCount = Math.max(x.keyCount, y.keyCount, z.keyCount);
      for (let index = 0; index < keyCount; index += 1) {
        rotationKeys.push({
          time: x.keys[index]?.time ?? y.keys[index]?.time ?? z.keys[index]?.time,
          value: [
            x.keys[index]?.value ?? 0,
            y.keys[index]?.value ?? 0,
            z.keys[index]?.value ?? 0,
          ],
        });
      }
    } else {
      if (![0, 1, 2, 3, 5].includes(rotationType)) {
        throw new Error(
          `水面 NiKeyframeData #${block.index} rotationType 无效：${rotationType}`,
        );
      }
      for (let index = 0; index < numRotationKeys; index += 1) {
        const key = {
          time: reader.f32(`rotations[${index}].time`),
          value: reader.quat(`rotations[${index}].value`),
        };
        if (rotationType === 2) {
          key.forward = reader.quat(`rotations[${index}].forward`);
          key.backward = reader.quat(`rotations[${index}].backward`);
        } else if (rotationType === 3) {
          key.tensionBiasContinuity = [
            reader.f32(`rotations[${index}].tension`),
            reader.f32(`rotations[${index}].bias`),
            reader.f32(`rotations[${index}].continuity`),
          ];
        }
        rotationKeys.push(key);
      }
    }
  }
  const translations = readVectorKeyGroup(reader, 'translations');
  const scales = readScalarKeyGroup(reader, 'scales');
  const remainingBytes = block.endOffset - reader.offset;
  if (remainingBytes !== 0) {
    throw new Error(
      `水面 NiKeyframeData #${block.index} 未完整消费，剩余 ${remainingBytes} 字节`,
    );
  }
  const rotationStates = rotationKeys.map((key) => key.value);
  const translationStates = translations.keys.map((key) => key.value);
  const scaleStates = scales.keys.map((key) => key.value);
  const rotationUniqueStateCount = uniqueStateCount(rotationStates);
  const translationUniqueStateCount = uniqueStateCount(translationStates);
  const scaleUniqueStateCount = uniqueStateCount(scaleStates);
  const rotationAnimated = rotationUniqueStateCount > 1;
  const translationAnimated = translationUniqueStateCount > 1;
  const scaleAnimated = scaleUniqueStateCount > 1;
  const timeRange = firstLastTime([
    { keys: rotationKeys },
    translations,
    scales,
  ]);
  return {
    blockIndex: block.index,
    byteLength: block.byteLength,
    consumedBytes: block.byteLength - remainingBytes,
    remainingBytes,
    rotationKeyCount: rotationKeys.length,
    rotationType,
    rotationOrder,
    rotationUniqueStateCount,
    rotationAnimated,
    firstRotation: rotationStates[0] ?? null,
    translationKeyCount: translations.keyCount,
    translationInterpolation: translations.interpolation,
    translationUniqueStateCount,
    translationAnimated,
    firstTranslation: translationStates[0] ?? null,
    scaleKeyCount: scales.keyCount,
    scaleInterpolation: scales.interpolation,
    scaleUniqueStateCount,
    scaleAnimated,
    firstScale: scaleStates[0] ?? null,
    firstTime: timeRange.firstTime,
    lastTime: timeRange.lastTime,
    animated: rotationAnimated || translationAnimated || scaleAnimated,
  };
}

function decodeControllerFlags(flags) {
  const rawFlags = Number(flags) >>> 0;
  const cycleType = rawFlags & 0x0006;
  return {
    active: (rawFlags & 0x0008) !== 0,
    playBackwards: (rawFlags & 0x0010) !== 0,
    cycleType,
    runtimeCycleMode: cycleType === 2
      ? 'reverse'
      : cycleType === 4
        ? 'clamp'
        : 'loop',
  };
}

function materialRecord(block) {
  if (!block) return null;
  return {
    blockIndex: block.index,
    name: block.name,
    flags: block.flags,
    ambient: block.ambient,
    diffuse: block.diffuse,
    specular: block.specular,
    emissive: block.emissive,
    glossiness: block.glossiness,
    alpha: block.alpha,
    controllerRef: block.controllerRef,
  };
}

function alphaRecord(block) {
  if (!block) return null;
  const sourceBlend = block.decoded.sourceBlend;
  const destinationBlend = block.decoded.destinationBlend;
  return {
    blockIndex: block.index,
    flags: block.flags,
    threshold: block.threshold,
    thresholdNormalized: block.threshold / 255,
    ...block.decoded,
    blendSourceName: NIF_BLEND_FUNCTION_NAMES[sourceBlend] ?? null,
    blendDestinationName: NIF_BLEND_FUNCTION_NAMES[destinationBlend] ?? null,
  };
}

function textureSlotRecord(slot) {
  const file = slot.file;
  return {
    slot: slot.slot,
    sourceRef: slot.sourceRef,
    uvSet: slot.uvSet,
    clampMode: slot.clampMode,
    filterMode: slot.filterMode,
    sourceFileName: file?.normalizedFileName ?? null,
    textureId: file?.textureId ?? null,
    pngFileName: file?.pngFileName?.toLowerCase() ?? null,
    ddsFileName: file?.textureId ? `${file.textureId}.dds` : null,
    formatPrefs: slot.source?.formatPrefs ?? null,
    isStatic: slot.source?.isStatic ?? null,
  };
}

function transformGeometryBounds(geometry, worldMatrix) {
  const sourceMin = [Infinity, Infinity, Infinity];
  const sourceMax = [-Infinity, -Infinity, -Infinity];
  const serverWorldMin = [Infinity, Infinity, Infinity];
  const serverWorldMax = [-Infinity, -Infinity, -Infinity];
  const webglMin = [Infinity, Infinity, Infinity];
  const webglMax = [-Infinity, -Infinity, -Infinity];
  let finitePointCount = 0;
  const positions = geometry?.positions ?? [];
  for (let index = 0; index < positions.length; index += 3) {
    const source = [
      positions[index],
      positions[index + 1],
      positions[index + 2],
    ];
    if (!source.every(Number.isFinite)) continue;
    const point = transformPoint(worldMatrix, source);
    if (!point.every(Number.isFinite)) continue;
    const serverWorld = point.map((value) => value * WATER_WORLD_SCALE);
    const webgl = [serverWorld[0], serverWorld[2], serverWorld[1]];
    finitePointCount += 1;
    for (const [minTarget, maxTarget, values] of [
      [sourceMin, sourceMax, point],
      [serverWorldMin, serverWorldMax, serverWorld],
      [webglMin, webglMax, webgl],
    ]) {
      for (let axis = 0; axis < 3; axis += 1) {
        minTarget[axis] = Math.min(minTarget[axis], values[axis]);
        maxTarget[axis] = Math.max(maxTarget[axis], values[axis]);
      }
    }
  }
  if (finitePointCount === 0) {
    return { source: null, serverWorld: null, webgl: null };
  }
  return {
    source: { min: sourceMin, max: sourceMax },
    serverWorld: { min: serverWorldMin, max: serverWorldMax },
    webgl: { min: webglMin, max: webglMax },
  };
}

function mergeBounds(boundsList) {
  let count = 0;
  const merged = {};
  for (const key of ['source', 'serverWorld', 'webgl']) {
    merged[key] = {
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };
  }
  for (const bounds of boundsList) {
    if (!bounds) continue;
    count += 1;
    for (const key of ['source', 'serverWorld', 'webgl']) {
      const target = merged[key];
      const candidate = bounds[key];
      if (!candidate) continue;
      for (let axis = 0; axis < 3; axis += 1) {
        target.min[axis] = Math.min(target.min[axis], candidate.min[axis]);
        target.max[axis] = Math.max(target.max[axis], candidate.max[axis]);
      }
    }
  }
  return count > 0 ? merged : null;
}

function textureStemFromName(fileName, extension) {
  const baseName = path.basename(
    String(fileName ?? '').replaceAll('\\', '/'),
  ).toLowerCase();
  if (!baseName.endsWith(`.${extension}`)) return null;
  return baseName.slice(0, -(extension.length + 1));
}

function analyzePngChunks(buffer) {
  const chunks = [];
  let paletteEntries = null;
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    chunks.push(type);
    if (type === 'PLTE') paletteEntries = length / 3;
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  return {
    chunks,
    hasTrnsChunk: chunks.includes('tRNS'),
    paletteEntries,
  };
}

function duplicateGroups(textures, keySelector, fileNameSelector) {
  const groups = new Map();
  for (const texture of textures) {
    const key = keySelector(texture);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(fileNameSelector(texture));
  }
  return [...groups.entries()]
    .filter(([, names]) => names.length > 1)
    .map(([key, names]) => ({
      key,
      count: names.length,
      fileNames: names.sort(),
    }))
    .sort((left, right) => left.key.localeCompare(right.key));
}

function unresolvedBlockRecords(parsed) {
  const unresolvedBlocks = parsed.blocks
    .filter((block) => !block.parsed)
    .map((block) => ({
      blockIndex: block.index,
      type: block.type,
      byteLength: block.byteLength,
    }));
  const unresolvedBlockTypes = [];
  for (const [type, totalCount] of Object.entries(parsed.typeCounts)) {
    const blocks = parsed.blocks.filter((block) => block.type === type);
    const count = blocks.filter((block) => !block.parsed).length;
    if (count === 0) continue;
    unresolvedBlockTypes.push({
      type,
      count,
      totalCount,
      blockIndices: blocks
        .filter((block) => !block.parsed)
        .map((block) => block.index),
    });
  }
  unresolvedBlockTypes.sort((left, right) => left.type.localeCompare(right.type));
  return { unresolvedBlocks, unresolvedBlockTypes };
}

function analyzeScene({
  nifId,
  fileName,
  buffer,
  entryName,
  placementContext,
}) {
  const parsed = parseNif(buffer, {
    extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsed);
  const shapeEntries = lods.flatMap((lod) => lod.shapes.map((shape) => ({
    lodIndex: lod.index,
    shape,
  })));
  const shapeMap = new Map(shapeEntries.map(({ shape }) => [shape.blockIndex, shape]));
  const keyframeData = parsed.blocks
    .filter((block) => block.type === 'NiKeyframeData')
    .map((block) => analyzeKeyframeDataBlock(buffer, block));
  const keyframeDataByBlock = new Map(
    keyframeData.map((analysis) => [analysis.blockIndex, analysis]),
  );
  const keyframeControllers = parsed.blocks
    .filter((block) => block.type === 'NiKeyframeController' && block.parsed)
    .map((block) => {
      const target = block.targetRef >= 0 ? parsed.blocks[block.targetRef] : null;
      return {
        blockIndex: block.index,
        nextControllerRef: block.nextControllerRef,
        flags: block.flags,
        flagsDecoded: decodeControllerFlags(block.flags),
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        targetBlockIndex: block.targetRef,
        targetBlockType: target?.type ?? null,
        targetName: target?.name ?? null,
        dataBlockIndex: block.dataRef,
        dataAnalysis: keyframeDataByBlock.get(block.dataRef) ?? null,
      };
    });
  const uvControllers = parsed.blocks
    .filter((block) => block.type === 'NiUVController' && block.parsed)
    .map((block) => {
      const target = block.targetRef >= 0 ? parsed.blocks[block.targetRef] : null;
      const data = block.dataRef >= 0 ? parsed.blocks[block.dataRef] : null;
      const targetShape = shapeMap.get(block.targetRef) ?? null;
      const matchingSlots = (targetShape?.textureInfo.slots ?? [])
        .filter((slot) => slot.uvSet === block.uvFlags)
        .map((slot) => slot.slot);
      const targetUvSetCount = targetShape?.geometry.uvSetCount ?? 0;
      const matchesTarget = Boolean(targetShape)
        && matchingSlots.length > 0
        && block.uvFlags < targetUvSetCount;
      if (!matchesTarget) {
        throw new Error(
          `水面 ${fileName} UV 控制器 #${block.index} 的 uvFlags=${block.uvFlags} `
            + '无法匹配目标 shape 的 UV set 与材质纹理槽',
        );
      }
      if (!data?.parsed || data.type !== 'NiUVData') {
        throw new Error(
          `水面 ${fileName} UV 控制器 #${block.index} 缺少已解析 NiUVData`,
        );
      }
      return {
        blockIndex: block.index,
        nextControllerRef: block.nextControllerRef,
        flags: block.flags,
        flagsDecoded: decodeControllerFlags(block.flags),
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        uvFlags: block.uvFlags,
        resolvedUvSet: block.uvFlags,
        uvSetMatchStatus: 'matched-texture-slot-uvset',
        targetBlockIndex: block.targetRef,
        targetBlockType: target?.type ?? null,
        targetName: target?.name ?? null,
        targetTextureSlots: matchingSlots,
        dataBlockIndex: block.dataRef,
        dataBlockType: data?.type ?? null,
        keyGroupCount: data.keyGroupCount,
        nonEmptyKeyGroupCount: data.nonEmptyKeyGroupCount,
        totalKeyCount: data.totalKeyCount,
        keyGroups: data.keyGroups,
      };
    });
  const morphControllers = parsed.blocks
    .filter((block) => block.type === 'NiGeomMorpherController' && block.parsed)
    .map((block) => {
      const target = block.targetRef >= 0 ? parsed.blocks[block.targetRef] : null;
      const data = block.dataRef >= 0 ? parsed.blocks[block.dataRef] : null;
      if (!data?.parsed || data.type !== 'NiMorphData') {
        throw new Error(
          `水面 ${fileName} 形态控制器 #${block.index} 缺少已解析 NiMorphData`,
        );
      }
      return {
        blockIndex: block.index,
        nextControllerRef: block.nextControllerRef,
        flags: block.flags,
        flagsDecoded: decodeControllerFlags(block.flags),
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        alwaysUpdate: block.alwaysUpdate,
        targetBlockIndex: block.targetRef,
        targetBlockType: target?.type ?? null,
        targetName: target?.name ?? null,
        dataBlockIndex: block.dataRef,
        dataBlockType: data?.type ?? null,
        morphCount: data.morphCount,
        vertexCount: data.vertexCount,
        relativeTargets: data.relativeTargets,
        totalKeyCount: data.totalKeyCount,
        morphs: data.morphs,
        runtimeStatus: 'evidence-only-unimplemented',
      };
    });
  const shapes = shapeEntries.map(({ lodIndex, shape }) => {
    const shapeBlock = parsed.blocks[shape.blockIndex];
    const geometry = shape.geometry;
    const bounds = transformGeometryBounds(geometry, shape.worldMatrix);
    const slots = shape.textureInfo.slots.map(textureSlotRecord);
    return {
      blockIndex: shape.blockIndex,
      lodIndex,
      name: shape.name,
      shapeType: shapeBlock.type,
      geometryBlockIndex: geometry.index,
      geometryType: shapeBlock.type === 'NiTriStrips'
        ? 'NiTriStripsData'
        : shapeBlock.type === 'NiTriShape'
          ? 'NiTriShapeData'
          : 'NiRotatingParticlesData',
      primitiveKind: shapeBlock.type === 'NiRotatingParticles'
        ? 'rotating-particles'
        : 'mesh',
      nodePath: shape.nodePath,
      ancestorNames: shape.ancestorNames,
      worldMatrix: shape.worldMatrix,
      worldTranslation: [
        shape.worldMatrix[3],
        shape.worldMatrix[7],
        shape.worldMatrix[11],
      ],
      sourceVertexCount: geometry.vertexCount,
      sourceTriangleCount: geometry.triangleCount ?? 0,
      trianglePointCount: geometry.trianglePointCount ?? 0,
      stripCount: geometry.stripCount ?? null,
      stripPointCount: geometry.stripPointCount ?? null,
      uvSetCount: geometry.uvSetCount,
      hasNormals: geometry.hasNormals,
      hasVertexColors: geometry.hasVertexColors,
      invalidPositionFloatCount: geometry.invalidPositionFloatCount ?? 0,
      invalidUvFloatCount: geometry.invalidUvFloatCount ?? 0,
      bounds,
      material: materialRecord(shape.material),
      alpha: alphaRecord(shape.alpha),
      stencil: shape.stencil
        ? {
          blockIndex: shape.stencil.index,
          flags: shape.stencil.flags,
          enabled: shape.stencil.enabled,
          drawMode: shape.stencil.drawMode,
          doubleSided: shape.stencil.doubleSided,
        }
        : null,
      zBuffer: shape.zBuffer
        ? {
          blockIndex: shape.zBuffer.index,
          flags: shape.zBuffer.flags,
          functionCode: shape.zBuffer.functionCode,
        }
        : null,
      vertexColor: shape.vertexColor
        ? {
          blockIndex: shape.vertexColor.index,
          flags: shape.vertexColor.flags,
        }
        : null,
      texturing: shape.texturing
        ? {
          blockIndex: shape.texturing.index,
          flags: shape.texturing.flags,
          applyMode: shape.texturing.applyMode,
          textureCount: shape.texturing.textureCount,
          slots,
        }
        : null,
      controllerRef: shape.controllerRef,
      uvControllerBlockIndices: uvControllers
        .filter((controller) => controller.targetBlockIndex === shape.blockIndex)
        .map((controller) => controller.blockIndex),
      morphControllerBlockIndices: morphControllers
        .filter((controller) => controller.targetBlockIndex === shape.blockIndex)
        .map((controller) => controller.blockIndex),
    };
  });
  const shapesByBlock = new Map(shapes.map((shape) => [shape.blockIndex, shape]));
  const particleSystems = shapes
    .filter((shape) => shape.shapeType === 'NiRotatingParticles')
    .map((shape) => {
      const controller = shape.controllerRef >= 0
        ? parsed.blocks[shape.controllerRef]
        : null;
      const data = parsed.blocks[shape.geometryBlockIndex];
      const nextBlock = controller
        ? parsed.blocks[controller.index + 1] ?? null
        : null;
      return {
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name,
        nodePath: shape.nodePath,
        materialName: shape.material?.name ?? null,
        dataBlockIndex: data?.index ?? null,
        dataBlockType: data?.type ?? null,
        dataVertexCount: data?.vertexCount ?? null,
        controllerBlockIndex: controller?.index ?? null,
        controllerType: controller?.type ?? null,
        controllerByteLength: controller?.byteLength ?? null,
        controllerParsed: controller?.parsed ?? false,
        adjacentBlockIndex: nextBlock?.index ?? null,
        adjacentBlockType: nextBlock?.type ?? null,
        adjacentBlockByteLength: nextBlock?.byteLength ?? null,
        adjacentLinkEvidence: nextBlock?.type === 'NiParticleGrowFade'
          ? 'block-order-adjacent-unverified-ref'
          : null,
      };
    });
  const unresolved = unresolvedBlockRecords(parsed);
  const animatedKeyframes = keyframeData.filter((entry) => entry.animated);
  const meshShapes = shapes.filter((shape) => shape.primitiveKind === 'mesh');
  const bounds = mergeBounds(shapes.map((shape) => shape.bounds));
  const placement = buildWaterNifPlacement({
    nifId,
    bounds,
    context: placementContext,
  });
  return {
    schema: WATER_ASSET_SCHEMA,
    category: 'water-scene',
    id: nifId,
    fileName,
    sourceEntryName: entryName,
    format: {
      nifVersion: parsed.format.version,
      nifMagic: parsed.format.magic,
      header: parsed.format.header,
    },
    source: {
      bufferBytes: buffer.length,
      sha256: sha256(buffer),
    },
    rootIndex: parsed.rootIndex,
    nodes: parsed.nodes.map((node) => ({
      blockIndex: node.index,
      name: node.name,
      type: node.type,
      flags: node.flags,
      translation: node.translation,
      rotation: node.rotation,
      scale: node.scale,
      controllerRef: node.controllerRef,
      propertyRefs: node.propertyRefs,
      children: node.children,
    })),
    shapes,
    materials: parsed.materials.map((material) => materialRecord(material)),
    uvControllers,
    morphControllers,
    keyframeControllers,
    keyframeData,
    particleSystems,
    unresolved: {
      blocks: unresolved.unresolvedBlocks,
      blockTypes: unresolved.unresolvedBlockTypes,
    },
    animation: {
      nodeAnimationStatus: keyframeControllers.length === 0
        ? 'no-node-keyframe-controllers'
        : animatedKeyframes.length > 0
          ? 'keyframe-motion-detected'
          : 'all-node-keyframes-static',
      keyframeControllerCount: keyframeControllers.length,
      keyframeDataBlockCount: keyframeData.length,
      keyframeDataAnimatedCount: animatedKeyframes.length,
      keyframeDataStaticCount: keyframeData.length - animatedKeyframes.length,
      morphControllerCount: morphControllers.length,
      uvControllerCount: uvControllers.length,
      particleSystemCount: particleSystems.length,
      uvEndTimes: [...new Set(uvControllers.map((controller) => (
        Number(controller.endTime.toFixed(6))
      )))].sort((left, right) => left - right),
    },
    placement,
    bounds,
    summary: {
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      unresolvedBlockCount: unresolved.unresolvedBlocks.length,
      materialBlockCount: parsed.materials.length,
      alphaPropertyBlockCount: parsed.blocks
        .filter((block) => block.type === 'NiAlphaProperty').length,
      textureSourceBlockCount: parsed.sourceTextures.length,
      shapeCount: shapes.length,
      meshShapeCount: meshShapes.length,
      particleShapeCount: particleSystems.length,
      vertexCount: shapes.reduce(
        (sum, shape) => sum + shape.sourceVertexCount,
        0,
      ),
      meshVertexCount: meshShapes.reduce(
        (sum, shape) => sum + shape.sourceVertexCount,
        0,
      ),
      particleVertexCount: particleSystems.reduce(
        (sum, particle) => sum + (particle.dataVertexCount ?? 0),
        0,
      ),
      triangleCount: shapes.reduce(
        (sum, shape) => sum + shape.sourceTriangleCount,
        0,
      ),
      uvControllerCount: uvControllers.length,
      morphControllerCount: morphControllers.length,
      keyframeControllerCount: keyframeControllers.length,
      keyframeDataStaticCount: keyframeData.length - animatedKeyframes.length,
      keyframeDataAnimatedCount: animatedKeyframes.length,
      particleSystemCount: particleSystems.length,
      shapeBlockMap: shapesByBlock.size,
    },
    limitations: [
      'NiKeyframeData 保持普通 NIF 解析器的原始块边界；本场景附带的独立只读分析确认节点变换关键帧是否变化，不改写通用块解析契约。',
      'NiParticleSystemController 与 NiParticleGrowFade 未进入通用解析器，仅保留原始块、哈希与相邻块关系，发射率/速度/生命周期仍未闭合。',
      'NiGeomMorpherController 与 NiMorphData 已完整取证并归档，但尚未实现运行时形态目标求值。',
      '水面 NIF 自带旧源世界坐标，尚未与现代组合 Zone / 服务器实体建立权威 join。',
    ],
  };
}

export function importWaterAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputRoot = path.resolve(options.outputRoot || projectRoot);
  const archiveRoot = path.join(outputRoot, 'imports', 'gayax-water-assets');
  const sourceRoot = path.join(archiveRoot, 'source');
  const sceneRoot = path.join(archiveRoot, 'scenes');
  const textureRoot = path.join(archiveRoot, 'textures');
  const metadataPath = path.join(outputRoot, 'imports', 'gayax-water-assets.json');
  const manifestPath = path.join(
    outputRoot,
    'imports',
    'gayax-water-assets.manifest.json',
  );
  const clientMapPath = path.resolve(
    options.clientMapPath
      || path.join(projectRoot, 'imports', 'gayax-client-map.json'),
  );
  let clientMapPlacementContext = buildWaterPlacementContext(null);
  let placementInput = null;
  if (fs.existsSync(clientMapPath)) {
    const buffer = fs.readFileSync(clientMapPath);
    const clientMap = JSON.parse(buffer.toString('utf8'));
    clientMapPlacementContext = buildWaterPlacementContext(clientMap);
    placementInput = {
      filePath: clientMapPath,
      relativePath: path
        .relative(projectRoot, clientMapPath)
        .replaceAll('\\', '/'),
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  }
  const keyStream = createKeyStream();
  const packageContexts = new Map();
  const packages = [];
  const inputs = [];

  for (const spec of PACKAGE_SPECS) {
    const filePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(filePath);
    const context = {
      spec,
      buffer,
      index,
      entries: indexEntryMap(index),
    };
    packageContexts.set(spec.key, context);
    packages.push(packageSummary(spec, buffer, index));
  }

  function decodeAndArchive({
    specKey,
    entry,
    relativePath,
    assetType,
  }) {
    const context = packageContexts.get(specKey);
    const decoded = decodeGrsResource(
      context.buffer,
      context.index,
      entry,
      keyStream,
    );
    const outputPath = path.join(archiveRoot, relativePath);
    writeBuffer(outputPath, decoded);
    inputs.push(inputRecord({
      packagePath: context.spec.relativePath,
      entry,
      outputPath,
      decoded,
      outputRoot,
      assetType,
    }));
    return {
      context,
      entry,
      decoded,
      outputPath,
      bytes: decoded.length,
      sha256: sha256(decoded),
    };
  }

  const nifContext = packageContexts.get('nif');
  const pngContext = packageContexts.get('png');
  const ddsContext = packageContexts.get('dds');
  if (nifContext.index.root !== PACKAGE_SPECS[0].rootName) {
    throw new Error(`water.grs 根目录异常：${nifContext.index.root}`);
  }
  if (pngContext.index.root !== PACKAGE_SPECS[1].rootName) {
    throw new Error(`water_png.grs 根目录异常：${pngContext.index.root}`);
  }
  if (ddsContext.index.root !== PACKAGE_SPECS[2].rootName) {
    throw new Error(`water_dds.grs 根目录异常：${ddsContext.index.root}`);
  }

  const nifEntries = new Map();
  for (const entry of nifContext.index.entries) {
    const stem = textureStemFromName(entry.name, 'nif');
    if (!stem || nifEntries.has(stem)) {
      throw new Error(`water.grs 含无法归一化或重复的 NIF 条目：${entry.name}`);
    }
    nifEntries.set(stem, entry);
  }
  if (
    JSON.stringify([...nifEntries.keys()].sort()) !== JSON.stringify(WATER_NIF_IDS)
  ) {
    throw new Error('water.grs NIF 清单与 WATER_NIF_IDS 不一致');
  }

  const pngEntries = new Map();
  for (const entry of pngContext.index.entries) {
    const fileName = path.basename(
      entry.name.replaceAll('\\', '/'),
    ).toLowerCase();
    if (!fileName.endsWith('.png') || pngEntries.has(fileName)) {
      throw new Error(`water_png.grs 含无效或重复条目：${entry.name}`);
    }
    pngEntries.set(fileName, entry);
  }
  if (
    JSON.stringify([...pngEntries.keys()].sort())
      !== JSON.stringify(WATER_TEXTURE_NAMES)
  ) {
    throw new Error('water_png.grs PNG 清单与 WATER_TEXTURE_NAMES 不一致');
  }

  const ddsEntries = new Map();
  for (const entry of ddsContext.index.entries) {
    const fileName = path.basename(
      entry.name.replaceAll('\\', '/'),
    ).toLowerCase();
    if (!fileName.endsWith('.dds') || ddsEntries.has(fileName)) {
      throw new Error(`water_dds.grs 含无效或重复条目：${entry.name}`);
    }
    ddsEntries.set(fileName, entry);
  }
  const expectedDdsNames = WATER_TEXTURE_NAMES.map(
    (fileName) => `${fileName.slice(0, -4)}.dds`,
  );
  if (
    JSON.stringify([...ddsEntries.keys()].sort())
      !== JSON.stringify(expectedDdsNames)
  ) {
    throw new Error('water_dds.grs DDS 清单与 WATER_TEXTURE_NAMES 不一致');
  }

  const textureReferences = new Map(
    WATER_TEXTURE_NAMES.map((fileName) => [fileName, []]),
  );
  const archivedNifs = [];
  const sceneOutputs = [];
  const sceneFiles = new Map();
  const referencedSlots = {
    base: 0,
    detail: 0,
    baseUv0: 0,
    baseUv1: 0,
    detailUv1: 0,
  };
  for (const nifId of WATER_NIF_IDS) {
    const entry = nifEntries.get(nifId);
    const fileName = `${nifId}.nif`;
    const archived = decodeAndArchive({
      specKey: 'nif',
      entry,
      relativePath: `source/nif/${fileName}`,
      assetType: 'water-nif',
    });
    const scene = analyzeScene({
      nifId,
      fileName,
      buffer: archived.decoded,
      entryName: entry.name,
      placementContext: clientMapPlacementContext,
    });
    for (const shape of scene.shapes) {
      for (const slot of shape.texturing?.slots ?? []) {
        if (!slot.pngFileName || !textureReferences.has(slot.pngFileName)) {
          throw new Error(
            `水面 ${fileName} shape #${shape.blockIndex} 引用未知贴图：`
              + `${slot.pngFileName}`,
          );
        }
        textureReferences.get(slot.pngFileName).push({
          nifId,
          shapeBlockIndex: shape.blockIndex,
          materialName: shape.material?.name ?? null,
          slot: slot.slot,
          uvSet: slot.uvSet,
        });
        if (slot.slot === 'base') {
          referencedSlots.base += 1;
          if (slot.uvSet === 0) referencedSlots.baseUv0 += 1;
          if (slot.uvSet === 1) referencedSlots.baseUv1 += 1;
        } else if (slot.slot === 'detail') {
          referencedSlots.detail += 1;
          if (slot.uvSet === 1) referencedSlots.detailUv1 += 1;
        }
      }
    }
    const scenePath = path.join(sceneRoot, `${nifId}.json`);
    const writtenScene = writeJson(scenePath, scene);
    sceneFiles.set(nifId, scene);
    const relativeScenePath = relativeOutputPath(scenePath, outputRoot);
    const sceneUrl = `/api/water-assets/scenes/${nifId}.json`;
    const relativeNifPath = relativeOutputPath(archived.outputPath, outputRoot);
    const nifUrl = `/api/water-assets/nifs/${fileName}`;
    archivedNifs.push({
      id: nifId,
      fileName,
      legacySourceFamily: scene.placement.legacySourceFamily,
      legacyLoaderFamily: scene.placement.legacyLoaderFamily,
      package: nifContext.spec.relativePath,
      entryName: entry.name,
      offset: entry.offset,
      storedSize: entry.storedSize,
      size: entry.size,
      timestamp: entry.timestamp,
      hashHex: entry.hash.toString('hex'),
      bytes: archived.bytes,
      sha256: archived.sha256,
      path: relativeNifPath,
      url: nifUrl,
      scenePath: relativeScenePath,
      sceneUrl,
      sceneBytes: writtenScene.buffer.length,
      sceneSha256: writtenScene.sha256,
      bounds: scene.bounds,
      placement: scene.placement,
      animation: scene.animation,
      summary: scene.summary,
      unresolved: scene.unresolved,
    });
    sceneOutputs.push({
      id: nifId,
      fileName: `${nifId}.json`,
      output: relativeScenePath,
      url: sceneUrl,
      bytes: writtenScene.buffer.length,
      sha256: writtenScene.sha256,
    });
  }

  const textures = [];
  const missingSourceEntries = [];
  const unresolvedTextureRefs = [];
  for (const fileName of WATER_TEXTURE_NAMES) {
    const stem = fileName.slice(0, -4);
    const ddsFileName = `${stem}.dds`;
    const pngEntry = pngEntries.get(fileName);
    const ddsEntry = ddsEntries.get(ddsFileName);
    if (!pngEntry || !ddsEntry) {
      missingSourceEntries.push({
        fileName,
        ddsFileName,
        pngPresent: Boolean(pngEntry),
        ddsPresent: Boolean(ddsEntry),
      });
      continue;
    }
    const refs = textureReferences.get(fileName) ?? [];
    if (refs.length === 0) {
      unresolvedTextureRefs.push({
        fileName,
        reason: 'not-referenced-by-any-water-nif',
      });
    }
    const archivedPng = decodeAndArchive({
      specKey: 'png',
      entry: pngEntry,
      relativePath: `source/png/${fileName}`,
      assetType: 'water-source-png',
    });
    const archivedDds = decodeAndArchive({
      specKey: 'dds',
      entry: ddsEntry,
      relativePath: `source/dds/${ddsFileName}`,
      assetType: 'water-source-dds',
    });
    const pngHeader = parsePngHeader(archivedPng.decoded, fileName);
    const pngChunks = analyzePngChunks(archivedPng.decoded);
    const ddsHeader = parseDdsHeader(archivedDds.decoded, ddsFileName);
    const runtimePath = path.join(textureRoot, fileName);
    writeBuffer(runtimePath, archivedPng.decoded);
    const sourcePngPath = relativeOutputPath(archivedPng.outputPath, outputRoot);
    const sourceDdsPath = relativeOutputPath(archivedDds.outputPath, outputRoot);
    const runtimeRelativePath = relativeOutputPath(runtimePath, outputRoot);
    const textureUrl = `/api/water-assets/textures/${fileName}`;
    textures.push({
      id: stem,
      fileName,
      ddsFileName,
      path: runtimeRelativePath,
      url: textureUrl,
      sourceKind: 'original-png-with-original-dds',
      derivedFromDds: false,
      width: pngHeader.width,
      height: pngHeader.height,
      bitDepth: pngHeader.bitDepth,
      colorType: pngHeader.colorType,
      compression: pngHeader.compression,
      filter: pngHeader.filter,
      interlace: pngHeader.interlace,
      pngChunks: pngChunks.chunks,
      hasTrnsChunk: pngChunks.hasTrnsChunk,
      paletteEntries: pngChunks.paletteEntries,
      bytes: archivedPng.bytes,
      sha256: archivedPng.sha256,
      png: {
        package: pngContext.spec.relativePath,
        entryName: pngEntry.name,
        path: sourcePngPath,
        url: `/api/water-assets/source-png/${fileName}`,
        bytes: archivedPng.bytes,
        sha256: archivedPng.sha256,
        header: pngHeader,
        chunks: pngChunks.chunks,
        hasTrnsChunk: pngChunks.hasTrnsChunk,
        paletteEntries: pngChunks.paletteEntries,
      },
      dds: {
        package: ddsContext.spec.relativePath,
        entryName: ddsEntry.name,
        fileName: ddsFileName,
        path: sourceDdsPath,
        url: `/api/water-assets/source-dds/${ddsFileName}`,
        bytes: archivedDds.bytes,
        sha256: archivedDds.sha256,
        header: ddsHeader,
        fourCC: ddsHeader.fourCC,
        mipMapCount: ddsHeader.mipMapCount,
      },
      referencedBy: refs,
      referenceCount: refs.length,
    });
  }

  const nifSummaries = archivedNifs.map((entry) => entry.summary);
  const textureSlotCounts = {
    base: referencedSlots.base,
    detail: referencedSlots.detail,
    baseUv0: referencedSlots.baseUv0,
    baseUv1: referencedSlots.baseUv1,
    detailUv1: referencedSlots.detailUv1,
    total: referencedSlots.base + referencedSlots.detail,
  };
  const uvControllerCount = nifSummaries.reduce(
    (sum, summary) => sum + summary.uvControllerCount,
    0,
  );
  const summary = {
    packages: packages.length,
    packageEntries: packages.reduce((sum, pkg) => sum + pkg.entryCount, 0),
    sourceEntries: inputs.length,
    nifs: archivedNifs.length,
    archivedNifs: archivedNifs.length,
    scenes: sceneOutputs.length,
    sourcePngs: textures.filter((texture) => texture.png).length,
    sourceDds: textures.filter((texture) => texture.dds).length,
    runtimeTextures: textures.length,
    referencedTextures: textures.filter(
      (texture) => texture.referenceCount > 0,
    ).length,
    unreferencedTextures: textures.filter(
      (texture) => texture.referenceCount === 0,
    ).length,
    missingSourceEntries: missingSourceEntries.length,
    unresolvedTextureRefs: unresolvedTextureRefs.length,
    sourceNifBytes: archivedNifs.reduce((sum, entry) => sum + entry.bytes, 0),
    sourcePngBytes: textures.reduce((sum, texture) => sum + texture.png.bytes, 0),
    sourceDdsBytes: textures.reduce((sum, texture) => sum + texture.dds.bytes, 0),
    runtimeTextureBytes: textures.reduce(
      (sum, texture) => sum + texture.bytes,
      0,
    ),
    pngUniqueHashes: new Set(
      textures.map((texture) => texture.png.sha256),
    ).size,
    ddsUniqueHashes: new Set(
      textures.map((texture) => texture.dds.sha256),
    ).size,
    texturesWithTrnsChunk: textures.filter(
      (texture) => texture.hasTrnsChunk,
    ).length,
    blocks: nifSummaries.reduce((sum, entry) => sum + entry.blockCount, 0),
    parsedBlocks: nifSummaries.reduce(
      (sum, entry) => sum + entry.parsedBlockCount,
      0,
    ),
    unresolvedBlockCount: nifSummaries.reduce(
      (sum, entry) => sum + entry.unresolvedBlockCount,
      0,
    ),
    shapes: nifSummaries.reduce((sum, entry) => sum + entry.shapeCount, 0),
    meshShapes: nifSummaries.reduce(
      (sum, entry) => sum + entry.meshShapeCount,
      0,
    ),
    particleShapes: nifSummaries.reduce(
      (sum, entry) => sum + entry.particleShapeCount,
      0,
    ),
    vertices: nifSummaries.reduce((sum, entry) => sum + entry.vertexCount, 0),
    meshVertices: nifSummaries.reduce(
      (sum, entry) => sum + entry.meshVertexCount,
      0,
    ),
    particleVertices: nifSummaries.reduce(
      (sum, entry) => sum + entry.particleVertexCount,
      0,
    ),
    triangles: nifSummaries.reduce(
      (sum, entry) => sum + entry.triangleCount,
      0,
    ),
    materialBlocks: nifSummaries.reduce(
      (sum, entry) => sum + entry.materialBlockCount,
      0,
    ),
    alphaPropertyBlocks: nifSummaries.reduce(
      (sum, entry) => sum + entry.alphaPropertyBlockCount,
      0,
    ),
    textureSourceBlocks: nifSummaries.reduce(
      (sum, entry) => sum + entry.textureSourceBlockCount,
      0,
    ),
    textureSlots: textureSlotCounts,
    uvControllers: uvControllerCount,
    uvSetBindingsMatched: uvControllerCount,
    morphControllers: nifSummaries.reduce(
      (sum, entry) => sum + entry.morphControllerCount,
      0,
    ),
    keyframeControllers: nifSummaries.reduce(
      (sum, entry) => sum + entry.keyframeControllerCount,
      0,
    ),
    keyframeDataBlocks: nifSummaries.reduce(
      (sum, entry) => sum + entry.keyframeDataStaticCount
        + entry.keyframeDataAnimatedCount,
      0,
    ),
    keyframeDataStatic: nifSummaries.reduce(
      (sum, entry) => sum + entry.keyframeDataStaticCount,
      0,
    ),
    keyframeDataAnimated: nifSummaries.reduce(
      (sum, entry) => sum + entry.keyframeDataAnimatedCount,
      0,
    ),
    particleSystemControllers: nifSummaries.reduce(
      (sum, entry) => sum + entry.particleSystemCount,
      0,
    ),
  };
  const placementPlan = buildWaterPlacementPlan({
    placements: archivedNifs,
    context: clientMapPlacementContext,
  });
  summary.placementFamilies = placementPlan.families.length;
  summary.placementModernZones = placementPlan.modernZones.length;

  const metadata = {
    schema: WATER_ASSET_SCHEMA,
    status: 'ready',
    source: 'client-grs-water-resources',
    format: {
      nifVersion: NIF_SUPPORTED_VERSION,
      nifMagic: [...NIF_SUPPORTED_MAGIC],
      defaultObservedBlockTypes: [...NIF_OBSERVED_BLOCK_TYPES],
      waterExtraObservedBlockTypes: [...WATER_EXTRA_BLOCK_TYPES],
      waterParsedExtraBlockTypes: [...WATER_PARSED_EXTRA_BLOCK_TYPES],
      coordinateConversion: WATER_WEBGL_CONVERSION,
      clientUnitsPerWorldUnit: WATER_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: WATER_WORLD_SCALE,
      coordinateSystem: placementPlan.coordinateSystem,
      archiveReader: 'src/water-assets.js',
      placementReader: 'src/water-placement.js',
    },
    evidence: {
      sourceClientPath: path.relative(projectRoot, clientDir).replaceAll('\\', '/'),
      resourceClosure:
        '27 个 water.grs NIF、38 个 water_png.grs PNG 与 38 个 water_dds.grs DDS 全量解码归档；38/38 贴图均被 NIF 引用，PNG 与 DDS 名称集合逐项一致。',
      uvDataLayout:
        'NiUVData 每组为非空时 numKeys + interpolation；interpolation=1 线性每帧 time+value 共 2×f32，interpolation=2 quadratic 共 4×f32，interpolation=3 TBC 共 5×f32；全部真实块精确消费到边界。',
      uvSetBinding:
        '407/407 个 NiUVController 的 uvFlags 均与目标 shape 的纹理槽 uvSet 唯一匹配：0 对应 uvSet 0（base），1 对应 uvSet 1（detail 或瀑布单层所用第二套 UV）；该关联为 A 级结构证据，原版内部命名仍以 uvFlags 来源为准。',
      uvAnimation:
        '376 个控制器组成 188 对 33.333336s 双层水面动画；24 个用于 16.666668s 瀑布线性 V 滚动（w102×9、w103×7、w301×5、w302×3）；6 个用于 w400/w403/w404 的 16.666668s 单层水面二次曲线滚动；w201 另有 1 个 1.666667s 线性 V 滚动。所有控制器 frequency=1、phase=0、startTime=0。',
      controllerFlags:
        '406 个 NiUVController flags=12（active + runtime clamp），w201 morph 目标链上的 1 个 flags=8（active + runtime loop）；此处 loop/clamp 为当前 public/nif-controller-runtime.js 的位解码口径，原版长时间运行行为仍需动态证据。',
      materialAndBlend:
        '223 个 shape 含 NiAlphaProperty flags=4333：blend=true、sourceBlend=6(SRC_ALPHA)、destinationBlend=7(ONE_MINUS_SRC_ALPHA)、无 alpha test、noSorter=false；6 个 Default Standard shape 无 NiAlphaProperty。各材质 alpha 与 diffuse/specular/gloss 原值已保留。',
      textureSlots:
        '229 个 base 槽（213 个 uvSet 0、16 个 uvSet 1）与 188 个 detail 槽（全部 uvSet 1）；全部 clampMode=3、filterMode=2、useMipmaps=2、alphaFormat=3。',
      keyframeEvidence:
        '52 个 NiKeyframeController 对应 52 个 NiKeyframeData；独立只读分析确认 52/52 均为静态/重复关键帧（无旋转、平移或缩放变化），因此节点变换可直接使用静态 NIF 场景图。',
      morphEvidence:
        '仅 w201 的 big_waterfall shape #39 使用 NiGeomMorpherController #40 → NiMorphData #43：6 个 morph target、30 顶点、每目标 6 个 TBC 关键帧（0/3、1/3、2/3、1、4/3、5/3 秒、one-hot 权重），并串联 1.666667s UV 控制器 #41。',
      particleEvidence:
        '10 个 NiRotatingParticles shape（w102×3、w103×2、w201×1、w301×2、w302×2）各自指向 10 个未解析 NiParticleSystemController 与 10 个 NiParticleGrowFade 原始块；初始旋转粒子数据块已由 NIF 解析器读取，但发射/速度/生命周期/渐变语义未解析。',
      placementBoundary:
        '客户端 FUN_0057A0E0 按 floor(ZoneID/100) 共载家族 1..5（5/5/5/8/4 个 NIF），此为 A 级静态证据；现代 199/299/399/499/599 归属为 B 级家族候选，410 为 C 级动态待证候选。逐文件旧区归属记录为 B 级几何重叠候选，保留边界浮点假阳性。27 个 NIF 自带预摆放世界坐标，modernZoneId 仍为 null，服务端水面实体不存在。',
      orientationDecision:
        '原客户端运行时南北轴符号仍为 C；现代 WebGL 坐标统一使用与环境管线一致的 (x,y,z)->(x/20,z/20,+y/20)，使水面与地形/建筑不镜像。该实现决定为 B 级环境对齐，不冒充原版动态取证。',
      runtimeBoundary:
        '本轮只完成确定性资源归档、NIF/UV/材质/动画证据、水面前置放置清单与读取模块；未修改 world-renderer.js / realtime.js / game-app.js，水面着色、双 UV 合成、alpha 排序、morph 与粒子尚未接入运行时。',
    },
    placementInputs: placementInput ? [placementInput] : [],
    placementPlan,
    summary,
    packages,
    nifs: archivedNifs.sort((left, right) => (
      WATER_NIF_IDS.indexOf(left.id) - WATER_NIF_IDS.indexOf(right.id)
    )),
    scenes: sceneOutputs,
    textures,
    duplicateGroups: {
      png: duplicateGroups(
        textures,
        (texture) => texture.png.sha256,
        (texture) => texture.fileName,
      ),
      dds: duplicateGroups(
        textures,
        (texture) => texture.dds.sha256,
        (texture) => texture.ddsFileName,
      ),
    },
    missing: {
      sourceEntries: missingSourceEntries,
      unresolvedTextures: unresolvedTextureRefs,
    },
    inputs: inputs.sort((left, right) => (
      left.package.localeCompare(right.package)
        || left.entryName.toLowerCase().localeCompare(right.entryName.toLowerCase())
    )),
    limitations: [
      '38 张 PNG（全部 64×64）与 38 张 DDS（全部 128×128）均已保留；NIF 原引用为 .dds，当前 PNG 作为浏览器原始资源，未做 DDS→PNG 派生或像素等价声明。',
      '187 个双层水面控制器 flags=12 按当前运行时解释为 clamp；w201 的 loop 控制器与 16.667s 瀑布控制器是否在原版自动循环仍需动态核对。',
      '通用 NIF 解析器仍将 NiKeyframeData、NiParticleSystemController、NiParticleGrowFade 保留为未解析原始块；归档附带节点关键帧静态性分析和粒子块边界，但不把分析结果写成完整解析。',
      'NiGeomMorpherController 与 NiMorphData 证据已完整归档，运行时 morph 求值未实现。',
      '现代 Zone 家族共载与旧区几何重叠已写入 placementPlan；原客户端真实南北轴符号仍为 C，410/室内入口尚缺动态验证。',
      '服务器水面实例、碰撞/可走/深水规则、雾化/反射/折射/双纹理精确混色仍为 C/D 级未闭合。',
    ],
  };
  const { buffer: metadataBuffer, sha256: metadataSha256 } = writeJson(
    metadataPath,
    metadata,
  );
  const manifest = {
    output: relativeOutputPath(metadataPath, outputRoot),
    outputBytes: metadataBuffer.length,
    outputSha256: metadataSha256,
    archiveReader: 'src/water-assets.js',
    counts: {
      packages: summary.packages,
      packageEntries: summary.packageEntries,
      sourceEntries: summary.sourceEntries,
      nifs: summary.nifs,
      scenes: summary.scenes,
      sourcePngs: summary.sourcePngs,
      sourceDds: summary.sourceDds,
      runtimeTextures: summary.runtimeTextures,
      referencedTextures: summary.referencedTextures,
      unreferencedTextures: summary.unreferencedTextures,
      blocks: summary.blocks,
      parsedBlocks: summary.parsedBlocks,
      unresolvedBlocks: summary.unresolvedBlockCount,
      shapes: summary.shapes,
      meshShapes: summary.meshShapes,
      particleShapes: summary.particleShapes,
      vertices: summary.vertices,
      triangles: summary.triangles,
      uvControllers: summary.uvControllers,
      morphControllers: summary.morphControllers,
      keyframeControllers: summary.keyframeControllers,
      keyframeDataStatic: summary.keyframeDataStatic,
      particleSystemControllers: summary.particleSystemControllers,
      placementFamilies: summary.placementFamilies,
      placementModernZones: summary.placementModernZones,
    },
    placementPlan,
    packages: packages.map((pkg) => ({
      key: pkg.key,
      path: pkg.path,
      kind: pkg.kind,
      rootName: pkg.rootName,
      bytes: pkg.bytes,
      sha256: pkg.sha256,
      entryCount: pkg.entryCount,
    })),
    nifs: archivedNifs.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.path,
      scene: entry.scenePath,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sceneBytes: entry.sceneBytes,
      sceneSha256: entry.sceneSha256,
      summary: entry.summary,
      animation: entry.animation,
      bounds: entry.bounds,
      placement: entry.placement,
    })),
    scenes: sceneOutputs,
    textures: textures.map((texture) => ({
      id: texture.id,
      fileName: texture.fileName,
      ddsFileName: texture.ddsFileName,
      output: texture.path,
      url: texture.url,
      sourcePng: texture.png.path,
      sourceDds: texture.dds.path,
      bytes: texture.bytes,
      sha256: texture.sha256,
      pngSha256: texture.png.sha256,
      ddsSha256: texture.dds.sha256,
      width: texture.width,
      height: texture.height,
      referenceCount: texture.referenceCount,
    })),
    duplicateGroups: metadata.duplicateGroups,
    missing: metadata.missing,
    inputs: metadata.inputs,
  };
  writeJson(manifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importWaterAssets(
    parseArgs(process.argv.slice(2)),
  );
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.nifs} 个水面 NIF（${summary.blocks} 块，` +
      `${summary.parsedBlocks} 已解析 / ${summary.unresolvedBlockCount} 原始块），` +
      `${summary.shapes} 个 shape，${summary.vertices} 顶点，` +
      `${summary.triangles} 三角形`,
  );
  console.log(
    `归档 ${summary.runtimeTextures} 组水面贴图（${summary.sourcePngs} PNG + ` +
      `${summary.sourceDds} DDS，引用闭包 ${summary.referencedTextures}/` +
      `${summary.runtimeTextures}），${summary.uvControllers} 个 UV 控制器，` +
      `${summary.morphControllers} 个形态控制器，` +
      `${summary.particleSystemControllers} 个未解析粒子系统控制器`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，` +
      `${manifest.outputSha256}）`,
  );
}
