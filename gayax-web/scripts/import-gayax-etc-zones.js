#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_COORDINATE_SYSTEM,
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  NIF_SUPPORTED_MAGIC,
  NIF_SUPPORTED_VERSION,
  collectSceneLods,
  parseNif,
  textureIdFromSourceFile,
  transformPoint,
} from '../src/nif-format.js';
import { convertDdsToPng } from './import-gayax-character-assets.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_ALIAS_SOURCE_RULE,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_CANONICAL_SCENE_IDS,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
} from '../public/etc-zone-identity.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

export const ETC_ZONE_ZONE_IDS = ETC_ZONE_CANONICAL_SCENE_IDS;
export const ETC_ZONE_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiTriStrips',
  'NiTriStripsData',
  'NiUVController',
  'NiUVData',
  'NiGravity',
]);
export const ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiUVController',
  'NiUVData',
]);

const packageSpecs = [
  {
    key: 'nif',
    relativePath: 'Resource/Zone/etc.grs',
    kind: 'nif',
    sourceDir: 'nif',
  },
  {
    key: 'png',
    relativePath: 'Resource/Zone/etc_png.grs',
    kind: 'png',
    sourceDir: 'png',
  },
  {
    key: 'dds',
    relativePath: 'Resource/Zone/etc_dds.grs',
    kind: 'dds',
    sourceDir: 'dds',
  },
];
const zoneSpecs = ETC_ZONE_CANONICAL_SCENE_IDS.map((id) => ({
  id,
  label: `${id} 区室内场景`,
  nifEntryName: `/z${id}.NIF`,
  rawEntryName: `/v${id}.raw`,
}));
const auxiliaryNifSpecs = ETC_ZONE_AUXILIARY_NIF_NAMES.map((fileName) => ({
  fileName,
  entryName: `/${fileName.replace(/\.nif$/i, '.NIF')}`,
}));
const RAW_SAMPLE_GRID_SIZES = Object.freeze([641, 1281]);
const RAW_SAMPLE_GRID_SIZE_SET = new Set(RAW_SAMPLE_GRID_SIZES);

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
    kind: spec.kind,
    path: spec.relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
    entries: index.entries.map((entry) => ({
      name: entry.name,
      storedSize: entry.storedSize,
      size: entry.size,
      timestamp: entry.timestamp,
      offset: entry.offset,
      hashHex: entry.hash.toString('hex'),
    })),
  };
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
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeOutputPath(outputPath, outputRoot),
  };
}

function indexEntryMap(index) {
  const result = new Map();
  for (const entry of index.entries) {
    result.set(entry.name.toLowerCase(), entry);
  }
  return result;
}

function inverseTranspose3(matrix) {
  const a = matrix[0];
  const b = matrix[1];
  const c = matrix[2];
  const d = matrix[4];
  const e = matrix[5];
  const f = matrix[6];
  const g = matrix[8];
  const h = matrix[9];
  const i = matrix[10];
  const c00 = e * i - f * h;
  const c01 = -(d * i - f * g);
  const c02 = d * h - e * g;
  const c10 = -(b * i - c * h);
  const c11 = a * i - c * g;
  const c12 = -(a * h - b * g);
  const c20 = b * f - c * e;
  const c21 = -(a * f - c * d);
  const c22 = a * e - b * d;
  const determinant = a * c00 + b * c01 + c * c02;
  if (Math.abs(determinant) < 1e-12) {
    return [a, b, c, d, e, f, g, h, i];
  }
  const inverse = 1 / determinant;
  return [
    c00 * inverse, c01 * inverse, c02 * inverse,
    c10 * inverse, c11 * inverse, c12 * inverse,
    c20 * inverse, c21 * inverse, c22 * inverse,
  ];
}

function transformNormal(normalMatrix, x, y, z) {
  const worldX =
    normalMatrix[0] * x + normalMatrix[1] * y + normalMatrix[2] * z;
  const worldY =
    normalMatrix[3] * x + normalMatrix[4] * y + normalMatrix[5] * z;
  const worldZ =
    normalMatrix[6] * x + normalMatrix[7] * y + normalMatrix[8] * z;
  const converted = [worldX, worldZ, -worldY];
  const length = Math.hypot(converted[0], converted[1], converted[2]);
  if (!Number.isFinite(length) || length < 1e-8) {
    return { normal: [0, 1, 0], replaced: true };
  }
  return {
    normal: converted.map((value) => value / length),
    replaced: false,
  };
}

function computeBounds(positions) {
  if (positions.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis];
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  };
}

function mergeBounds(boundsList) {
  const valid = boundsList.filter(Boolean);
  if (valid.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const bounds of valid) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], bounds.min[axis]);
      max[axis] = Math.max(max[axis], bounds.max[axis]);
    }
  }
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  };
}

function buildGeometry(geometry, worldMatrix, uvSetIndex) {
  const vertexCount = geometry.vertexCount;
  const invalidVertices = new Set(geometry.invalidPositionVertexIndices ?? []);
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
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
    const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0];
    if (uvSet) {
      const offset = vertex * 2;
      if (!Number.isFinite(uvSet[offset]) || !Number.isFinite(uvSet[offset + 1])) {
        invalidVertices.add(vertex);
      }
    }
  }

  const keptTriangles = [];
  let droppedTriangles = 0;
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const indexOffset = triangle * 3;
    const a = geometry.indices[indexOffset];
    const b = geometry.indices[indexOffset + 1];
    const c = geometry.indices[indexOffset + 2];
    if (invalidVertices.has(a) || invalidVertices.has(b) || invalidVertices.has(c)) {
      droppedTriangles += 1;
      continue;
    }
    keptTriangles.push(a, b, c);
  }
  if (keptTriangles.length === 0) {
    return {
      skippedReason: 'no-valid-triangles',
      droppedTriangles,
      droppedVertices: invalidVertices.size,
    };
  }

  const used = new Uint8Array(vertexCount);
  for (const index of keptTriangles) used[index] = 1;
  const sourceVertexToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (used[vertex] && !invalidVertices.has(vertex)) {
      sourceVertexToOutput[vertex] = outputVertexCount;
      outputVertexCount += 1;
    }
  }

  const positions = new Float32Array(outputVertexCount * 3);
  const normals = new Float32Array(outputVertexCount * 3);
  const uvs = new Float32Array(outputVertexCount * 2);
  const indices = new Uint16Array(keptTriangles.length);
  const normalMatrix = inverseTranspose3(worldMatrix);
  const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0] ?? null;
  let zeroNormalsReplaced = 0;
  let missingNormalsGenerated = 0;

  for (let sourceVertex = 0; sourceVertex < vertexCount; sourceVertex += 1) {
    const outputVertex = sourceVertexToOutput[sourceVertex];
    if (outputVertex < 0) continue;
    const sourceOffset3 = sourceVertex * 3;
    const outputOffset3 = outputVertex * 3;
    const point = transformPoint(
      worldMatrix,
      [
        geometry.positions[sourceOffset3],
        geometry.positions[sourceOffset3 + 1],
        geometry.positions[sourceOffset3 + 2],
      ],
    );
    positions[outputOffset3] = point[0];
    positions[outputOffset3 + 1] = point[2];
    positions[outputOffset3 + 2] = -point[1];
    if (geometry.hasNormals) {
      const result = transformNormal(
        normalMatrix,
        geometry.normals[sourceOffset3],
        geometry.normals[sourceOffset3 + 1],
        geometry.normals[sourceOffset3 + 2],
      );
      normals.set(result.normal, outputOffset3);
      if (result.replaced) zeroNormalsReplaced += 1;
    } else {
      normals[outputOffset3] = 0;
      normals[outputOffset3 + 1] = 1;
      normals[outputOffset3 + 2] = 0;
      missingNormalsGenerated += 1;
    }
    const outputOffset2 = outputVertex * 2;
    if (uvSet) {
      const sourceOffset2 = sourceVertex * 2;
      uvs[outputOffset2] = uvSet[sourceOffset2];
      uvs[outputOffset2 + 1] = uvSet[sourceOffset2 + 1];
    }
  }
  for (let index = 0; index < keptTriangles.length; index += 1) {
    indices[index] = sourceVertexToOutput[keptTriangles[index]];
  }

  return {
    positions,
    normals,
    uvs,
    indices,
    outputVertexCount,
    droppedTriangles,
    droppedVertices: vertexCount - outputVertexCount,
    zeroNormalsReplaced,
    missingNormalsGenerated,
  };
}

function normalizeMaterial(shape) {
  if (!shape.material) return null;
  return {
    flags: shape.material.flags,
    ambient: shape.material.ambient,
    diffuse: shape.material.diffuse,
    specular: shape.material.specular,
    emissive: shape.material.emissive,
    glossiness: shape.material.glossiness,
    alpha: shape.material.alpha,
    applyMode: shape.texturing?.applyMode ?? null,
    textureFlags: shape.texturing?.flags ?? null,
  };
}

function normalizeAlpha(shape) {
  if (!shape.alpha) {
    return {
      flags: 0,
      threshold: 0,
      thresholdNormalized: 0,
      blend: false,
      sourceBlend: 0,
      destinationBlend: 0,
      test: false,
      testFunction: 0,
      noSorter: false,
    };
  }
  return {
    flags: shape.alpha.flags,
    threshold: shape.alpha.threshold,
    thresholdNormalized: shape.alpha.threshold / 255,
    ...shape.alpha.decoded,
  };
}

function texturePayload(texture) {
  return {
    id: texture.id,
    kind: 'etc-zone',
    fileName: texture.fileName,
    path: texture.path,
    url: texture.url,
    width: texture.width,
    height: texture.height,
    bitDepth: texture.bitDepth,
    colorType: texture.colorType,
    bytes: texture.bytes,
    sha256: texture.sha256,
    sourceKind: texture.sourceKind,
    derivedFromDds: texture.derivedFromDds,
    sourcePackage: texture.sourcePackage,
    entryName: texture.entryName,
    sourcePath: texture.sourcePath,
    ddsCounterpart: texture.ddsCounterpart,
  };
}

function analyzeRawHeight(buffer, label) {
  const sampleCount = Buffer.isBuffer(buffer) ? buffer.length / 2 : NaN;
  const gridSize = Math.sqrt(sampleCount);
  if (
    !Buffer.isBuffer(buffer)
    || !Number.isInteger(sampleCount)
    || !Number.isInteger(gridSize)
    || !RAW_SAMPLE_GRID_SIZE_SET.has(gridSize)
  ) {
    throw new Error(
      `${label} 长度 ${buffer?.length}，不是已验证的 ${RAW_SAMPLE_GRID_SIZES.join('/')} 方形 uint16le 网格`,
    );
  }
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let nonZero = 0;
  const unique = new Set();
  for (let index = 0; index < sampleCount; index += 1) {
    const value = buffer.readUInt16LE(index * 2);
    min = Math.min(min, value);
    max = Math.max(max, value);
    sum += value;
    if (value !== 0) nonZero += 1;
    unique.add(value);
  }
  return {
    width: gridSize,
    height: gridSize,
    sampleFormat: 'uint16le',
    sampleCount,
    nonZeroSamples: nonZero,
    uniqueValueCount: unique.size,
    minRawValue: min,
    maxRawValue: max,
    meanRawValue: sum / sampleCount,
    coordinateAlignment: 'unverified',
    authoritativeCollision: false,
  };
}

function uvControllerRecords(parsed) {
  return parsed.blocks
    .filter((block) => block.type === 'NiUVController' && block.parsed)
    .map((block) => {
      const target = block.targetRef >= 0 ? parsed.blocks[block.targetRef] : null;
      const data = block.dataRef >= 0 ? parsed.blocks[block.dataRef] : null;
      return {
        blockIndex: block.index,
        nextControllerRef: block.nextControllerRef,
        targetBlockIndex: block.targetRef,
        targetBlockType: target?.type ?? null,
        targetName: target?.name ?? null,
        dataBlockIndex: block.dataRef,
        dataBlockType: data?.type ?? null,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        uvFlags: block.uvFlags,
        keyGroupCount: data?.keyGroupCount ?? null,
        nonEmptyKeyGroupCount: data?.nonEmptyKeyGroupCount ?? null,
        totalKeyCount: data?.totalKeyCount ?? null,
      };
    })
    .sort((left, right) => left.blockIndex - right.blockIndex);
}

function unresolvedBlockTypes(parsed) {
  const result = [];
  for (const [type, count] of Object.entries(parsed.typeCounts)) {
    const unparsedCount = parsed.blocks.filter(
      (block) => block.type === type && !block.parsed,
    ).length;
    if (unparsedCount > 0) {
      result.push({ type, count: unparsedCount, totalCount: count });
    }
  }
  return result.sort((left, right) => left.type.localeCompare(right.type));
}

function convertZoneScene({
  spec,
  parsed,
  source,
  textureMap,
}) {
  const sceneLods = collectSceneLods(parsed);
  const sourceTextureFiles = [...new Set(
    parsed.sourceTextures
      .filter((texture) => texture.parsed && texture.sourceFileName)
      .map((texture) => textureIdFromSourceFile(texture.sourceFileName).pngFileName.toLowerCase()),
  )].sort();
  const materials = [];
  const materialIdByKey = new Map();
  const usedTextures = new Set();
  const skippedShapeRecords = [];
  let sourceShapes = 0;
  let sourceTexturedShapes = 0;
  let sourceResolvedShapes = 0;
  let rawVertices = 0;
  let rawTriangles = 0;
  let invalidPositionFloats = 0;
  let invalidNormalFloats = 0;
  let invalidUvFloats = 0;
  let totalDroppedVertices = 0;
  let totalDroppedTriangles = 0;
  let sourceTriShapeCount = 0;
  let sourceTriStripsCount = 0;

  const lods = sceneLods.map((lod) => {
    const primitives = [];
    for (const shape of lod.shapes) {
      sourceShapes += 1;
      const geometry = shape.geometry;
      if (parsed.blocks[shape.blockIndex].type === 'NiTriStrips') {
        sourceTriStripsCount += 1;
      } else {
        sourceTriShapeCount += 1;
      }
      rawVertices += geometry.vertexCount;
      rawTriangles += geometry.triangleCount;
      invalidPositionFloats += geometry.invalidPositionFloatCount ?? 0;
      invalidNormalFloats += geometry.invalidNormalFloatCount ?? 0;
      invalidUvFloats += geometry.invalidUvFloatCount ?? 0;
      const baseSlot = shape.textureInfo.base;
      if (!baseSlot || !baseSlot.source) {
        skippedShapeRecords.push({
          shapeBlockIndex: shape.blockIndex,
          shapeName: shape.name,
          reason: 'no-base-texture',
        });
        continue;
      }
      if (!baseSlot.file?.pngFileName) {
        skippedShapeRecords.push({
          shapeBlockIndex: shape.blockIndex,
          shapeName: shape.name,
          reason: 'embedded-base-texture',
        });
        continue;
      }
      sourceTexturedShapes += 1;
      const textureKey = baseSlot.file.pngFileName.toLowerCase();
      const texture = textureMap.get(textureKey);
      if (!texture) {
        skippedShapeRecords.push({
          shapeBlockIndex: shape.blockIndex,
          shapeName: shape.name,
          reason: 'texture-not-found',
          texture: textureKey,
        });
        continue;
      }
      const uvSetIndex = baseSlot.uvSet ?? 0;
      const built = buildGeometry(geometry, shape.worldMatrix, uvSetIndex);
      if (!built.positions) {
        skippedShapeRecords.push({
          shapeBlockIndex: shape.blockIndex,
          shapeName: shape.name,
          reason: built.skippedReason,
        });
        totalDroppedVertices += built.droppedVertices;
        totalDroppedTriangles += built.droppedTriangles;
        continue;
      }
      sourceResolvedShapes += 1;
      usedTextures.add(texture.id);
      totalDroppedVertices += built.droppedVertices;
      totalDroppedTriangles += built.droppedTriangles;
      const bounds = computeBounds(built.positions);
      const alpha = normalizeAlpha(shape);
      const stencilDrawMode = shape.stencil?.drawMode ?? null;
      const primitiveId = `lod${lod.index}-p${String(primitives.length).padStart(4, '0')}`;
      const normalizedMaterial = normalizeMaterial(shape);
      const materialWithoutId = {
        textureId: texture.id,
        flags: normalizedMaterial?.flags ?? 0,
        ambient: normalizedMaterial?.ambient ?? [0, 0, 0],
        diffuse: normalizedMaterial?.diffuse ?? [1, 1, 1],
        specular: normalizedMaterial?.specular ?? [0, 0, 0],
        emissive: normalizedMaterial?.emissive ?? [0, 0, 0],
        glossiness: normalizedMaterial?.glossiness ?? 0,
        opacity: normalizedMaterial?.alpha ?? 1,
        applyMode: normalizedMaterial?.applyMode ?? null,
        textureFlags: normalizedMaterial?.textureFlags ?? null,
        doubleSided: stencilDrawMode === 3,
        stencilDrawMode,
        clampMode: baseSlot.clampMode,
        filterMode: baseSlot.filterMode,
        uvSet: uvSetIndex,
      };
      const materialKey = JSON.stringify(materialWithoutId);
      let material = materials.find(
        (candidate) => candidate.id === materialIdByKey.get(materialKey),
      );
      if (!material) {
        material = {
          id: `mat-${String(materials.length).padStart(3, '0')}`,
          name: shape.material?.name || texture.id,
          ...materialWithoutId,
        };
        materials.push(material);
        materialIdByKey.set(materialKey, material.id);
      }
      primitives.push({
        id: primitiveId,
        group: texture.id,
        sourceGroup: shape.material?.name || texture.id,
        name: shape.name || primitiveId,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name,
        shapeType: parsed.blocks[shape.blockIndex].type,
        geometryBlockIndex: geometry.index,
        geometryType: geometry.stripCount === undefined ? 'triangles' : 'tri-strips',
        materialId: material.id,
        textureId: texture.id,
        material,
        texture: texturePayload(texture),
        alpha,
        stencilDrawMode,
        doubleSided: stencilDrawMode === 3,
        uvSet: uvSetIndex,
        uvFlipY: false,
        clampMode: baseSlot.clampMode,
        filterMode: baseSlot.filterMode,
        sourceSkinned: shape.skinned,
        sourceVertexCount: geometry.vertexCount,
        sourceTriangleCount: geometry.triangleCount,
        vertexCount: built.outputVertexCount,
        triangleCount: built.indices.length / 3,
        droppedVertexCount: built.droppedVertices,
        droppedTriangleCount: built.droppedTriangles,
        normalsReplaced: built.zeroNormalsReplaced + built.missingNormalsGenerated,
        bounds,
        bufferLayout: {
          positions: { type: 'Float32Array', itemSize: 3, count: built.positions.length },
          normals: { type: 'Float32Array', itemSize: 3, count: built.normals.length },
          uvs: { type: 'Float32Array', itemSize: 2, count: built.uvs.length },
          indices: { type: 'Uint16Array', itemSize: 1, count: built.indices.length },
          byteOrder: 'little-endian',
          encoding: 'base64',
        },
        buffers: encodePrimitiveBuffers(built),
      });
    }
    const skippedByReason = {};
    for (const skipped of skippedShapeRecords) {
      skippedByReason[skipped.reason] = (skippedByReason[skipped.reason] ?? 0) + 1;
    }
    return {
      index: lod.index,
      near: lod.near ?? 0,
      far: lod.far ?? 0,
      sourceNodeIndex: lod.sourceNodeIndex,
      sourceNodeName: lod.sourceNodeName,
      sourceShapeCount: lod.shapes.length,
      primitiveCount: primitives.length,
      skippedShapeCount: skippedShapeRecords.length,
      skippedShapes: skippedByReason,
      vertexCount: primitives.reduce((sum, primitive) => sum + primitive.vertexCount, 0),
      triangleCount: primitives.reduce(
        (sum, primitive) => sum + primitive.triangleCount,
        0,
      ),
      bounds: mergeBounds(primitives.map((primitive) => primitive.bounds)),
      primitives,
    };
  });

  const primaryLod = lods.find((lod) => lod.primitives.length > 0) ?? lods[0] ?? null;
  const usedTextureIds = [...usedTextures].sort();
  const sceneTextures = sourceTextureFiles
    .map((fileName) => textureMap.get(fileName))
    .filter(Boolean)
    .map(texturePayload);
  const unresolved = unresolvedBlockTypes(parsed);
  const conversion = {
    sourceShapes,
    sourceTriShapeCount,
    sourceTriStripsCount,
    sourceTexturedShapes,
    sourceResolvedShapes,
    rawVertices,
    rawTriangles,
    invalidPositionFloats,
    invalidNormalFloats,
    invalidUvFloats,
    droppedVertices: totalDroppedVertices,
    droppedTriangles: totalDroppedTriangles,
    skippedShapes: skippedShapeRecords.length,
    skippedShapeReasons: skippedShapeRecords.reduce((summary, skipped) => {
      summary[skipped.reason] = (summary[skipped.reason] ?? 0) + 1;
      return summary;
    }, {}),
  };
  const missingSceneTextures = sourceTextureFiles.filter(
    (fileName) => !textureMap.has(fileName),
  );
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    zoneSceneSchema: 1,
    meshSource: 'client-etc-zone-static-model',
    id: `z${spec.id}`,
    assetId: `z${spec.id}`,
    zoneId: spec.id,
    label: spec.label,
    category: 'etc-zone',
    variant: 'static',
    defaultVariant: 'static',
    defaultPreset: 'static',
    presets: [
      {
        id: 'static',
        label: spec.label,
        modelId: `z${spec.id}`,
        visibleGroups: usedTextureIds,
        hiddenGroups: [],
        lod: primaryLod?.index ?? 0,
      },
    ],
    placementSource: 'unverified-no-server-zone-join',
    originalJoinStatus: 'not-evidenced',
    dynamicAnimationStatus: 'unresolved',
    animationStatus: 'static-only',
    runtimePlacement: {
      scale: 1,
      yawRadians: 0,
      placementSource: 'source-space-unverified',
    },
    source: {
      ...source,
      extraObservedBlockTypes: [...ETC_ZONE_EXTRA_BLOCK_TYPES],
      parsedExtraBlockTypes: [...ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES],
      unresolvedBlockTypes: unresolved,
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      typeCounts: parsed.typeCounts,
      sourceTextureFiles,
      usedTextureFiles: usedTextureIds.map((id) => `${id}.png`),
      uvControllers: uvControllerRecords(parsed),
    },
    coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
    bounds: primaryLod?.bounds ?? null,
    lods,
    materials,
    textures: sceneTextures,
    summary: {
      lodCount: lods.length,
      primitiveCount: lods.reduce((sum, lod) => sum + lod.primitives.length, 0),
      vertexCount: lods.reduce((sum, lod) => sum + lod.vertexCount, 0),
      triangleCount: lods.reduce((sum, lod) => sum + lod.triangleCount, 0),
      referencedSourceTextureCount: sourceTextureFiles.length,
      usedTextureCount: usedTextureIds.length,
      sourceShapeCount: sourceShapes,
      skippedShapeCount: skippedShapeRecords.length,
      boundsSize: primaryLod?.bounds?.size ?? null,
    },
    conversion,
    missingTextures: missingSceneTextures,
    limitations: [
      '静态网格已统一转换到 Y-up：源 NIF (x,y,z) -> WebGL (x,z,-y)。',
      '渲染网格仅包含有效 base 纹理的 shape；其余 dummy/无 UV 辅助碰撞 shape 以 no-base-texture 记录跳过。',
      unresolved.length > 0
        ? `未解析块 ${unresolved.map((entry) => entry.type).join('/')} 仅原样归档，未烘焙为运行时动画。`
        : '控制器块已解析并归档，但未烘焙为运行时动画。',
      'NiUVController / NiUVData 仅归档真实关键帧结构，当前场景为静态 UV，动态语义仍未验证。',
      '场景与服务器 zone/TOB 实体尚未建立原版 join；坐标空间和可通行/碰撞边界保持 unverified。',
    ],
  };
}

export function analyzeEtcRawHeight(buffer, label = 'RAW') {
  return analyzeRawHeight(buffer, label);
}

export function importEtcZoneAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputRoot = path.resolve(options.outputRoot || projectRoot);
  const archiveRoot = path.join(outputRoot, 'imports', 'gayax-etc-zones');
  const sourceRoot = path.join(archiveRoot, 'source');
  const textureRoot = path.join(archiveRoot, 'textures');
  const modelRoot = path.join(archiveRoot, 'models');
  const metadataPath = path.join(outputRoot, 'imports', 'gayax-etc-zones.json');
  const manifestPath = path.join(
    outputRoot,
    'imports',
    'gayax-etc-zones.manifest.json',
  );
  const keyStream = createKeyStream();
  const packages = [];
  const packageContext = new Map();
  const inputs = [];
  let sourceEntriesProcessed = 0;

  for (const spec of packageSpecs) {
    const packagePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(packagePath);
    packages.push(packageSummary(spec, buffer, index));
    packageContext.set(spec.key, {
      spec,
      buffer,
      index,
      entriesByLowerName: indexEntryMap(index),
    });
  }

  function decodeEntry(specKey, entry) {
    const context = packageContext.get(specKey);
    return decodeGrsResource(context.buffer, context.index, entry, keyStream);
  }

  function archiveEntry({ specKey, entry, relativePath, assetType }) {
    const context = packageContext.get(specKey);
    const decoded = decodeEntry(specKey, entry);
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
    sourceEntriesProcessed += 1;
    return { decoded, outputPath };
  }

  const nifContext = packageContext.get('nif');
  const archivedNifs = [];
  const parsedZones = new Map();
  const missingSourceEntries = [];

  for (const spec of zoneSpecs) {
    const entry = nifContext.entriesByLowerName.get(spec.nifEntryName.toLowerCase());
    if (!entry) {
      throw new Error(`etc.grs 缺少必需场景 NIF：${spec.nifEntryName}`);
    }
    const { decoded, outputPath } = archiveEntry({
      specKey: 'nif',
      entry,
      relativePath: `source/nif/${path.basename(spec.nifEntryName).toLowerCase()}`,
      assetType: 'zone-nif',
    });
    const parsed = parseNif(decoded, {
      extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
    });
    const record = {
      role: 'zone',
      zoneId: spec.id,
      entryName: spec.nifEntryName,
      fileName: path.basename(entry.name).toLowerCase(),
      package: nifContext.spec.relativePath,
      offset: entry.offset,
      storedSize: entry.storedSize,
      size: entry.size,
      bytes: decoded.length,
      sha256: sha256(decoded),
      path: relativeOutputPath(outputPath, outputRoot),
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      typeCounts: parsed.typeCounts,
      unresolvedBlockTypes: unresolvedBlockTypes(parsed),
    };
    archivedNifs.push(record);
    parsedZones.set(spec.id, {
      spec,
      buffer: decoded,
      parsed,
      source: record,
    });
  }

  const auxiliaryNifs = [];
  for (const spec of auxiliaryNifSpecs) {
    const entry = nifContext.entriesByLowerName.get(spec.entryName.toLowerCase());
    if (!entry) {
      missingSourceEntries.push({
        entryName: spec.entryName,
        reason: 'not-present-in-etc.grs',
        role: 'auxiliary-nif',
      });
      continue;
    }
    const { decoded, outputPath } = archiveEntry({
      specKey: 'nif',
      entry,
      relativePath: `source/nif/${spec.fileName}`,
      assetType: 'auxiliary-nif',
    });
    const parsed = parseNif(decoded, {
      extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
    });
    const record = {
      role: 'auxiliary',
      entryName: spec.entryName,
      fileName: spec.fileName,
      package: nifContext.spec.relativePath,
      offset: entry.offset,
      storedSize: entry.storedSize,
      size: entry.size,
      bytes: decoded.length,
      sha256: sha256(decoded),
      path: relativeOutputPath(outputPath, outputRoot),
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      shapeCount: parsed.shapes.length,
      geometryCount: parsed.geometries.length,
      typeCounts: parsed.typeCounts,
      unresolvedBlockTypes: unresolvedBlockTypes(parsed),
    };
    archivedNifs.push(record);
    auxiliaryNifs.push(record);
  }

  const rawContext = packageContext.get('nif');
  const archivedRaws = [];
  for (const spec of zoneSpecs) {
    const entry = rawContext.entriesByLowerName.get(spec.rawEntryName.toLowerCase());
    if (!entry) {
      missingSourceEntries.push({
        entryName: spec.rawEntryName,
        reason: 'not-present-in-etc.grs',
        role: 'zone-raw',
        zoneId: spec.id,
      });
      continue;
    }
    const { decoded, outputPath } = archiveEntry({
      specKey: 'nif',
      entry,
      relativePath: `source/raw/${path.basename(spec.rawEntryName).toLowerCase()}`,
      assetType: 'zone-raw',
    });
    archivedRaws.push({
      zoneId: spec.id,
      entryName: spec.rawEntryName,
      fileName: path.basename(spec.rawEntryName).toLowerCase(),
      package: rawContext.spec.relativePath,
      offset: entry.offset,
      storedSize: entry.storedSize,
      size: entry.size,
      bytes: decoded.length,
      sha256: sha256(decoded),
      path: relativeOutputPath(outputPath, outputRoot),
      heightProbe: analyzeRawHeight(decoded, spec.rawEntryName),
    });
  }

  const referencedTextureMap = new Map();
  for (const { spec, parsed } of parsedZones.values()) {
    for (const sourceTexture of parsed.sourceTextures) {
      if (!sourceTexture.parsed || !sourceTexture.sourceFileName) continue;
      const file = textureIdFromSourceFile(sourceTexture.sourceFileName);
      const fileName = file.pngFileName.toLowerCase();
      const current = referencedTextureMap.get(fileName) ?? {
        fileName,
        id: file.textureId.toLowerCase(),
        sourceFileName: file.normalizedFileName,
        zoneIds: new Set(),
        sourceBlockIndices: [],
      };
      current.zoneIds.add(spec.id);
      current.sourceBlockIndices.push(sourceTexture.index);
      referencedTextureMap.set(fileName, current);
    }
  }

  const pngContext = packageContext.get('png');
  const ddsContext = packageContext.get('dds');
  const archivedSourceTextures = [];
  const textures = [];
  const usedTextureMap = new Map();
  const missingOriginalPngEntries = [];
  const unresolvedTextureRefs = [];

  for (const file of [...referencedTextureMap.values()].sort(
    (left, right) => left.fileName.localeCompare(right.fileName),
  )) {
    const pngEntryName = `/${file.fileName}`;
    const pngEntry = pngContext.entriesByLowerName.get(pngEntryName.toLowerCase());
    const ddsEntryName = `/${file.id}.dds`;
    const ddsEntry = ddsContext.entriesByLowerName.get(ddsEntryName.toLowerCase());
    const zoneIds = [...file.zoneIds].sort();

    if (pngEntry) {
      const archived = archiveEntry({
        specKey: 'png',
        entry: pngEntry,
        relativePath: `source/png/${file.fileName}`,
        assetType: 'zone-png',
      });
      const header = parsePngHeader(archived.decoded, pngEntry.name);
      const runtimePath = path.join(textureRoot, file.fileName);
      writeBuffer(runtimePath, archived.decoded);
      const sourceRecord = {
        ...file,
        zoneIds,
        sourceKind: 'png',
        package: pngContext.spec.relativePath,
        entryName: pngEntry.name,
        offset: pngEntry.offset,
        storedSize: pngEntry.storedSize,
        size: pngEntry.size,
        bytes: archived.decoded.length,
        sha256: sha256(archived.decoded),
        path: relativeOutputPath(archived.outputPath, outputRoot),
        width: header.width,
        height: header.height,
        bitDepth: header.bitDepth,
        colorType: header.colorType,
      };
      archivedSourceTextures.push(sourceRecord);
      const texture = {
        id: file.id,
        fileName: file.fileName,
        path: relativeOutputPath(runtimePath, outputRoot),
        url: `/api/etc-zone-assets/textures/${file.fileName}`,
        sourceKind: 'png',
        derivedFromDds: false,
        sourcePackage: pngContext.spec.relativePath,
        entryName: pngEntry.name,
        sourcePath: sourceRecord.path,
        ddsCounterpart: ddsEntry?.name ?? null,
        width: header.width,
        height: header.height,
        bitDepth: header.bitDepth,
        colorType: header.colorType,
        bytes: archived.decoded.length,
        sha256: sha256(archived.decoded),
        zoneIds,
      };
      textures.push(texture);
      usedTextureMap.set(file.fileName, texture);
      continue;
    }

    missingOriginalPngEntries.push({
      fileName: file.fileName,
      entryName: pngEntryName,
      zoneIds,
      reason: 'not-present-in-etc_png.grs',
      resolvedBy: ddsEntry ? ddsEntryName : null,
    });
    if (!ddsEntry) {
      unresolvedTextureRefs.push({
        fileName: file.fileName,
        entryName: pngEntryName,
        zoneIds,
        reason: 'not-present-in-etc_png.grs-or-etc_dds.grs',
      });
      continue;
    }

    const archived = archiveEntry({
      specKey: 'dds',
      entry: ddsEntry,
      relativePath: `source/dds/${file.id}.dds`,
      assetType: 'zone-dds-fallback',
    });
    const ddsHeader = parseDdsHeader(archived.decoded, ddsEntry.name);
    const converted = convertDdsToPng(archived.decoded, ddsEntry.name);
    const header = parsePngHeader(converted.png, `${ddsEntry.name} 派生 PNG`);
    const runtimePath = path.join(textureRoot, file.fileName);
    writeBuffer(runtimePath, converted.png);
    const sourceRecord = {
      ...file,
      zoneIds,
      sourceKind: 'dds',
      package: ddsContext.spec.relativePath,
      entryName: ddsEntry.name,
      offset: ddsEntry.offset,
      storedSize: ddsEntry.storedSize,
      size: ddsEntry.size,
      bytes: archived.decoded.length,
      sha256: sha256(archived.decoded),
      path: relativeOutputPath(archived.outputPath, outputRoot),
      width: ddsHeader.width,
      height: ddsHeader.height,
      fourCC: ddsHeader.fourCC,
      mipMapCount: ddsHeader.mipMapCount,
    };
    archivedSourceTextures.push(sourceRecord);
    const texture = {
      id: file.id,
      fileName: file.fileName,
      path: relativeOutputPath(runtimePath, outputRoot),
      url: `/api/etc-zone-assets/textures/${file.fileName}`,
      sourceKind: 'dds-to-png',
      derivedFromDds: true,
      sourcePackage: ddsContext.spec.relativePath,
      entryName: ddsEntry.name,
      sourcePath: sourceRecord.path,
      ddsCounterpart: ddsEntry.name,
      width: header.width,
      height: header.height,
      bitDepth: header.bitDepth,
      colorType: header.colorType,
      bytes: converted.png.length,
      sha256: sha256(converted.png),
      sourceDdsSha256: sourceRecord.sha256,
      sourceDdsHeader: ddsHeader,
      zoneIds,
    };
    textures.push(texture);
    usedTextureMap.set(file.fileName, texture);
  }

  const zoneOutputs = [];
  const zoneMetadata = [];
  for (const zoneId of ETC_ZONE_ZONE_IDS) {
    const zone = parsedZones.get(zoneId);
    const modelPackage = convertZoneScene({
      spec: zone.spec,
      parsed: zone.parsed,
      source: zone.source,
      textureMap: usedTextureMap,
    });
    const modelPath = path.join(modelRoot, `z${zoneId}.json`);
    const written = writeJson(modelPath, modelPackage);
    const output = relativeOutputPath(modelPath, outputRoot);
    const url = `/api/etc-zone-assets/zones/z${zoneId}.json`;
    const raw = archivedRaws.find((entry) => entry.zoneId === zoneId) ?? null;
    zoneOutputs.push({
      id: `z${zoneId}`,
      zoneId,
      output,
      url,
      bytes: written.buffer.length,
      sha256: written.sha256,
      vertexCount: modelPackage.summary.vertexCount,
      triangleCount: modelPackage.summary.triangleCount,
      textureFiles: modelPackage.textures.map((texture) => texture.fileName),
      usedTextureFiles: modelPackage.source.usedTextureFiles,
    });
    zoneMetadata.push({
      id: `z${zoneId}`,
      zoneId,
      label: zone.spec.label,
      output,
      url,
      bytes: written.buffer.length,
      sha256: written.sha256,
      sourceEntryName: zone.spec.nifEntryName,
      nifPath: zone.source.path,
      nifSha256: zone.source.sha256,
      nifBytes: zone.source.bytes,
      rawEntryName: raw?.entryName ?? zone.spec.rawEntryName,
      raw: raw
        ? {
          fileName: raw.fileName,
          path: raw.path,
          bytes: raw.bytes,
          sha256: raw.sha256,
          heightProbe: raw.heightProbe,
        }
        : null,
      rawStatus: raw
        ? 'archived-in-unverified-coordinate-space'
        : 'source-entry-missing',
      meshSource: 'client-etc-zone-static-model',
      placementSource: 'unverified-no-server-zone-join',
      originalJoinStatus: 'not-evidenced',
      animationStatus: 'static-only',
      dynamicAnimationStatus: 'unresolved',
      bounds: modelPackage.bounds,
      summary: modelPackage.summary,
      conversion: modelPackage.conversion,
      unresolvedBlockTypes: modelPackage.source.unresolvedBlockTypes,
      textureFiles: modelPackage.textures.map((texture) => texture.fileName),
      usedTextureFiles: modelPackage.source.usedTextureFiles,
      missingTextures: modelPackage.missingTextures,
      uvControllers: modelPackage.source.uvControllers,
      missingOriginalPngTextures: modelPackage.textures
        .filter((texture) => texture.derivedFromDds)
        .map((texture) => texture.fileName),
    });
  }

  const summary = {
    packages: packages.length,
    packageEntries: packages.reduce((sum, entry) => sum + entry.entryCount, 0),
    sourceEntries: sourceEntriesProcessed,
    zoneNifs: ETC_ZONE_ZONE_IDS.length,
    auxiliaryNifs: auxiliaryNifs.length,
    archivedNifs: archivedNifs.length,
    archivedRaws: archivedRaws.length,
    referencedSourceTextures: textures.length,
    originalPngEntries: archivedSourceTextures.filter(
      (entry) => entry.sourceKind === 'png',
    ).length,
    ddsFallbackEntries: archivedSourceTextures.filter(
      (entry) => entry.sourceKind === 'dds',
    ).length,
    runtimeTextures: textures.length,
    ddsDerivedTextures: textures.filter((texture) => texture.derivedFromDds).length,
    missingOriginalPngs: missingOriginalPngEntries.length,
    unresolvedTextureRefs: unresolvedTextureRefs.length,
    zones: zoneMetadata.length,
    zonesWithPrimitives: zoneMetadata.filter(
      (zone) => zone.summary.primitiveCount > 0,
    ).length,
    primitives: zoneMetadata.reduce(
      (sum, zone) => sum + zone.summary.primitiveCount,
      0,
    ),
    vertexCount: zoneMetadata.reduce(
      (sum, zone) => sum + zone.summary.vertexCount,
      0,
    ),
    triangleCount: zoneMetadata.reduce(
      (sum, zone) => sum + zone.summary.triangleCount,
      0,
    ),
    textures: textures.length,
    sourceShapes: zoneMetadata.reduce(
      (sum, zone) => sum + zone.conversion.sourceShapes,
      0,
    ),
    sourceVertices: zoneMetadata.reduce(
      (sum, zone) => sum + zone.conversion.rawVertices,
      0,
    ),
    sourceTriangles: zoneMetadata.reduce(
      (sum, zone) => sum + zone.conversion.rawTriangles,
      0,
    ),
    skippedShapes: zoneMetadata.reduce(
      (sum, zone) => sum + zone.conversion.skippedShapes,
      0,
    ),
    uvControllers: zoneMetadata.reduce(
      (sum, zone) => sum + zone.uvControllers.length,
      0,
    ),
  };

  const metadata = {
    schema: 1,
    status: 'ready',
    source: 'client-grs-etc-zone-resources',
    format: {
      nifVersion: NIF_SUPPORTED_VERSION,
      nifMagic: [...NIF_SUPPORTED_MAGIC],
      defaultObservedBlockTypes: [...NIF_OBSERVED_BLOCK_TYPES],
      etcZoneExtraObservedBlockTypes: [...ETC_ZONE_EXTRA_BLOCK_TYPES],
      etcZoneParsedExtraBlockTypes: [...ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES],
      modelPackageSchema: CHARACTER_MESH_PACKAGE_SCHEMA,
      modelPackageFormat: CHARACTER_MESH_PACKAGE_FORMAT,
      sceneSchema: 1,
      coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
      browserContract: 'public/character-mesh-format.js',
      archiveReader: 'src/etc-zone-assets.js',
    },
    evidence: {
      sourceClientPath: path.relative(projectRoot, clientDir).replaceAll('\\', '/'),
      zoneIdentity: {
        canonicalSceneIds: [...ETC_ZONE_CANONICAL_SCENE_IDS],
        activeInteriorIds: [...ETC_ZONE_ACTIVE_INTERIOR_IDS],
        aliasSceneIds: { ...ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID },
        aliasSourceRule: ETC_ZONE_ALIAS_SOURCE_RULE,
        excludedServerOnlyShadowIds: [...ETC_ZONE_SERVER_ONLY_SHADOW_IDS],
        rawEntryNames: [...ETC_ZONE_RAW_NAMES],
        auxiliaryNifNames: [...ETC_ZONE_AUXILIARY_NIF_NAMES],
      },
      blockLayout: {
        niTriStrips: '与 NiTriShape 同布局；引用 NiTriStripsData。',
        niTriStripsData:
          'vertex/color/UV 头 + dataFlags 低 6 位 UV 集数 + triangleCount/stripCount/stripLengths/stripIndices；按偶/奇交换展开三角形条带。',
        niUvController:
          'i32 nextControllerRef + u16 flags + 4×f32 timing + i32 targetRef + u16 uvFlags + i32 dataRef。',
        niUvData:
          '4 组 key group：u32 numKeys；非空时 u32 interpolation 后每组关键帧为 4×f32 原始值。',
      },
      rawHeightBoundary:
        'v*.raw 为 641×641 个小端 uint16 样本；与服务器 height/tinfo 的坐标对齐尚未证实，authoritativeCollision=false，不用于碰撞或正式地形替换。',
      missingSourceBoundary:
        '缺失项逐条列于 missing；原 etc_png.grs 缺少的 z520 PNG 若 etc_dds.grs 有同 ID DXT5，则派生 PNG 并保留原 DDS 哈希，不声称原 PNG 存在。',
      animationBoundary:
        'NiUVController/NiUVData 仅作为证据归档；未应用 UV 动画，z222/z520 的粒子/关键帧块保持 unresolved。',
      joinBoundary:
        '当前只完成客户端 etc.grs 室内场景资源归档，尚未映射到服务器 zone/传送点/实体坐标。',
    },
    summary,
    packages,
    zones: zoneMetadata,
    models: zoneOutputs,
    textures,
    auxiliaryNifs,
    sourceAssets: {
      nif: archivedNifs,
      raw: archivedRaws,
      textures: archivedSourceTextures,
    },
    missing: {
      sourceEntries: missingSourceEntries.sort(
        (left, right) => left.entryName.localeCompare(right.entryName),
      ),
      originalPngEntries: missingOriginalPngEntries,
      unresolvedTextures: unresolvedTextureRefs,
    },
    inputs: inputs.sort((left, right) => (
      left.package.localeCompare(right.package)
      || left.entryName.toLowerCase().localeCompare(right.entryName.toLowerCase())
    )),
    limitations: [
      '九个 canonical 主场景均已产出真实 NIF 静态 WebGL 场景包；122/322 仅按原版 loader 规则复用 z222，420 不进入场景资产；无 base 纹理的 dummy 辅助 shape 不进入渲染包，原始 NIF 完整归档。',
      'z520 缺失的 7 张原版 PNG 已由真实 DDS 派生；所有派生关系与源缺失项均显式保留。',
      'NiUVController/NiUVData 与 z222/z520 动态控制器尚未烘焙为浏览器动画。',
      'v*.raw 与服务器地形、zone 坐标及可通行碰撞的映射尚未证实。',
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
    browserContract: 'public/character-mesh-format.js',
    archiveReader: 'src/etc-zone-assets.js',
    counts: {
      packages: summary.packages,
      sourceEntries: summary.sourceEntries,
      zoneNifs: summary.zoneNifs,
      auxiliaryNifs: summary.auxiliaryNifs,
      archivedNifs: summary.archivedNifs,
      archivedRaws: summary.archivedRaws,
      referencedSourceTextures: summary.referencedSourceTextures,
      originalPngEntries: summary.originalPngEntries,
      ddsFallbackEntries: summary.ddsFallbackEntries,
      runtimeTextures: summary.runtimeTextures,
      ddsDerivedTextures: summary.ddsDerivedTextures,
      missingOriginalPngs: summary.missingOriginalPngs,
      unresolvedTextureRefs: summary.unresolvedTextureRefs,
      zones: summary.zones,
      primitives: summary.primitives,
      vertices: summary.vertexCount,
      triangles: summary.triangleCount,
      sourceShapes: summary.sourceShapes,
      skippedShapes: summary.skippedShapes,
      uvControllers: summary.uvControllers,
    },
    packages: packages.map((entry) => ({
      kind: entry.kind,
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
      entryCount: entry.entryCount,
    })),
    zones: zoneOutputs,
    textures: textures.map((texture) => ({
      id: texture.id,
      fileName: texture.fileName,
      output: texture.path,
      url: texture.url,
      sourceKind: texture.sourceKind,
      derivedFromDds: texture.derivedFromDds,
      bytes: texture.bytes,
      sha256: texture.sha256,
      width: texture.width,
      height: texture.height,
    })),
    missing: metadata.missing,
    inputs: metadata.inputs,
  };
  writeJson(manifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importEtcZoneAssets(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.zones} 张 etc 室内场景（${summary.zoneNifs} 个 zone NIF / `
      + `${summary.auxiliaryNifs} 个辅助 NIF），${summary.primitives} 个 primitive，`
      + `${summary.vertexCount} 顶点，${summary.triangleCount} 三角形`,
  );
  console.log(
    `归档 ${summary.runtimeTextures} 张贴图（${summary.originalPngEntries} 原 PNG + `
      + `${summary.ddsDerivedTextures} DDS 派生）；原 PNG 缺失 `
      + `${summary.missingOriginalPngs} 张，未解析贴图 ${summary.unresolvedTextureRefs} 张`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
