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
import { parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  NIF_SUPPORTED_MAGIC,
  NIF_SUPPORTED_VERSION,
  collectSceneLods,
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
const packageSpecs = [
  {
    key: 'nif',
    relativePath: 'Resource/TObjects/noconvert.grs',
    kind: 'nif',
    sourceDir: 'nif',
  },
  {
    key: 'png',
    relativePath: 'Resource/TObjects/noconvert_png.grs',
    kind: 'png',
    sourceDir: 'png',
  },
  {
    key: 'dds',
    relativePath: 'Resource/TObjects/noconvert_dds.grs',
    kind: 'dds',
    sourceDir: 'dds',
  },
];
const modelSpecs = [
  {
    id: 'es_portal',
    label: '原版 es_portal 精灵传送门',
    sourceEntryName: '/es_portal.NIF',
    noconvertIndex: 1,
    extraBlockTypes: [],
    selectionPolicy: 'exact-portal-anchor',
    runtimePlacement: {
      scale: 0.067,
      yawRadians: 0,
      placementSource: 'web-replica-temporary',
    },
  },
  {
    id: 'ge_portal',
    label: '原版 ge_portal 通用传送门',
    sourceEntryName: '/ge_portal.NIF',
    noconvertIndex: 2,
    extraBlockTypes: ['NiUVController', 'NiUVData'],
    selectionPolicy: 'web-derived-gate',
    runtimePlacement: {
      scale: 0.05,
      yawRadians: Math.PI / 2,
      placementSource: 'web-replica-temporary',
    },
  },
];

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

function inputRecord(packagePath, entry, outputPath, decoded, outputRoot) {
  return {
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

function transformPoint(matrix, x, y, z) {
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3],
    matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7],
    matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11],
  ];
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
  const worldX = normalMatrix[0] * x + normalMatrix[1] * y + normalMatrix[2] * z;
  const worldY = normalMatrix[3] * x + normalMatrix[4] * y + normalMatrix[5] * z;
  const worldZ = normalMatrix[6] * x + normalMatrix[7] * y + normalMatrix[8] * z;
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

  const compact = invalidVertices.size > 0 || droppedTriangles > 0;
  const sourceVertexToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  if (compact) {
    const used = new Uint8Array(vertexCount);
    for (const index of keptTriangles) used[index] = 1;
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      if (used[vertex] && !invalidVertices.has(vertex)) {
        sourceVertexToOutput[vertex] = outputVertexCount;
        outputVertexCount += 1;
      }
    }
  } else {
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      sourceVertexToOutput[vertex] = vertex;
    }
    outputVertexCount = vertexCount;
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
      geometry.positions[sourceOffset3],
      geometry.positions[sourceOffset3 + 1],
      geometry.positions[sourceOffset3 + 2],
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

function summarizeSkippedShapes(skippedShapes) {
  const summary = {};
  for (const skipped of skippedShapes) {
    summary[skipped.reason] = (summary[skipped.reason] ?? 0) + 1;
  }
  return summary;
}

function texturePayload(texture) {
  return {
    id: texture.id,
    kind: 'portal',
    fileName: texture.fileName,
    path: texture.path,
    url: texture.url,
    width: texture.width,
    height: texture.height,
    bitDepth: texture.bitDepth,
    colorType: texture.colorType,
    bytes: texture.bytes,
    sha256: texture.sha256,
    sourcePackage: texture.sourcePackage,
    entryName: texture.entryName,
    sourcePath: texture.sourcePath,
    ddsCounterpart: texture.ddsCounterpart,
  };
}

function convertPortalModel({
  spec,
  buffer,
  source,
  textureMap,
  ddsMap,
}) {
  const parsed = parseNif(buffer, {
    extraBlockTypes: spec.extraBlockTypes,
  });
  const sceneLods = collectSceneLods(parsed);
  const referencedTextures = new Map();
  const materials = [];
  const materialIdByKey = new Map();
  const unresolvedBlockTypes = Object.entries(parsed.typeCounts)
    .filter(([type]) => !parsed.blocks.some((block) => block.type === type && block.parsed))
    .map(([type, count]) => ({ type, count }));
  let sourceShapes = 0;
  let sourceTexturedShapes = 0;
  let rawVertices = 0;
  let rawTriangles = 0;
  let invalidPositionFloats = 0;
  let invalidNormalFloats = 0;
  let invalidUvFloats = 0;
  let totalDroppedVertices = 0;
  let totalDroppedTriangles = 0;

  const lods = sceneLods.map((lod) => {
    const primitives = [];
    const skippedShapes = [];
    for (const shape of lod.shapes) {
      sourceShapes += 1;
      const geometry = shape.geometry;
      rawVertices += geometry.vertexCount;
      rawTriangles += geometry.triangleCount;
      invalidPositionFloats += geometry.invalidPositionFloatCount ?? 0;
      invalidNormalFloats += geometry.invalidNormalFloatCount ?? 0;
      invalidUvFloats += geometry.invalidUvFloatCount ?? 0;
      const baseSlot = shape.textureInfo.base;
      if (!baseSlot || !baseSlot.source) {
        skippedShapes.push({ shape: shape.name, reason: 'no-base-texture' });
        continue;
      }
      if (!baseSlot.file?.pngFileName) {
        skippedShapes.push({ shape: shape.name, reason: 'embedded-base-texture' });
        continue;
      }
      sourceTexturedShapes += 1;
      const textureKey = baseSlot.file.pngFileName.toLowerCase();
      const texture = textureMap.get(textureKey);
      if (!texture) {
        skippedShapes.push({
          shape: shape.name,
          reason: 'texture-not-found',
          texture: textureKey,
        });
        continue;
      }
      referencedTextures.set(texture.id, texture);
      const built = buildGeometry(geometry, shape.worldMatrix, baseSlot.uvSet ?? 0);
      if (!built.positions) {
        skippedShapes.push({
          shape: shape.name,
          reason: built.skippedReason,
          droppedTriangles: built.droppedTriangles,
          droppedVertices: built.droppedVertices,
        });
        totalDroppedTriangles += built.droppedTriangles;
        totalDroppedVertices += built.droppedVertices;
        continue;
      }
      totalDroppedTriangles += built.droppedTriangles;
      totalDroppedVertices += built.droppedVertices;
      const bounds = computeBounds(built.positions);
      const alpha = normalizeAlpha(shape);
      const stencilDrawMode = shape.stencil?.drawMode ?? null;
      const primitiveId = `lod${lod.index}-p${String(primitives.length).padStart(3, '0')}`;
      const buffers = encodePrimitiveBuffers(built);
      const normalizedMaterial = normalizeMaterial(shape);
      const materialWithoutId = {
        name: shape.name || primitiveId,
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
        uvSet: baseSlot.uvSet ?? 0,
      };
      const materialKey = JSON.stringify(materialWithoutId);
      let material = materials.find(
        (candidate) => candidate.id === materialIdByKey.get(materialKey),
      );
      if (!material) {
        material = {
          id: `mat-${String(materials.length).padStart(3, '0')}`,
          ...materialWithoutId,
        };
        materials.push(material);
        materialIdByKey.set(materialKey, material.id);
      }
      primitives.push({
        id: primitiveId,
        group: texture.id,
        sourceGroup: shape.name || 'default',
        name: shape.name || primitiveId,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name,
        materialId: material.id,
        textureId: texture.id,
        material,
        texture: texturePayload(texture),
        alpha,
        stencilDrawMode,
        doubleSided: stencilDrawMode === 3,
        uvSet: baseSlot.uvSet ?? 0,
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
        buffers,
      });
    }
    return {
      index: lod.index,
      near: lod.near ?? 0,
      far: lod.far ?? 0,
      sourceNodeIndex: lod.sourceNodeIndex,
      sourceNodeName: lod.sourceNodeName,
      sourceShapeCount: lod.shapes.length,
      primitiveCount: primitives.length,
      skippedShapeCount: skippedShapes.length,
      skippedShapes: summarizeSkippedShapes(skippedShapes),
      vertexCount: primitives.reduce((sum, primitive) => sum + primitive.vertexCount, 0),
      triangleCount: primitives.reduce((sum, primitive) => sum + primitive.triangleCount, 0),
      bounds: mergeBounds(primitives.map((primitive) => primitive.bounds)),
      primitives,
    };
  });

  const primaryLod = lods.find((lod) => lod.primitives.length > 0) ?? lods[0] ?? null;
  const limitations = [
    '静态网格已统一转换到 Y-up：源 NIF (x,y,z) -> WebGL (x,z,-y)。',
    '仅转换含外部 base 纹理的视觉 shape；碰撞与无纹理辅助 shape 已记录为跳过。',
    `控制器块 ${unresolvedBlockTypes.map((entry) => entry.type).join('/')} 仅归档，`
      + '未烘焙形变、变换或 UV 动画。',
    'noconvert.txt 将 es_portal/ge_portal 标为 ani；当前 Web 动画状态仍为 unresolved/static-only。',
    'Portal 表没有 NIF 模型关联字段；模型匹配、缩放、旋转与接地均为 web-replica-temporary。',
  ];
  const conversion = {
    sourceShapes,
    sourceTexturedShapes,
    rawVertices,
    rawTriangles,
    invalidPositionFloats,
    invalidNormalFloats,
    invalidUvFloats,
    droppedVertices: totalDroppedVertices,
    droppedTriangles: totalDroppedTriangles,
    skippedShapes: lods.reduce((sum, lod) => sum + lod.skippedShapeCount, 0),
  };
  const visibleGroups = [...referencedTextures.keys()].sort();
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    meshSource: 'client-noconvert-static-model',
    id: spec.id,
    assetId: spec.id,
    characterId: spec.id,
    category: 'portal',
    variant: 'static',
    defaultVariant: 'static',
    defaultPreset: 'static',
    presets: [
      {
        id: 'static',
        label: spec.label,
        modelId: spec.id,
        outfitId: 'portal',
        visibleGroups,
        hiddenGroups: [],
        lod: primaryLod?.index ?? 0,
      },
    ],
    selectionPolicy: spec.selectionPolicy,
    placementSource: 'web-replica-temporary',
    originalJoinStatus: 'not-evidenced',
    dynamicAnimationStatus: 'unresolved',
    animationStatus: 'static-only',
    runtimePlacement: spec.runtimePlacement,
    source: {
      ...source,
      noconvertIndex: spec.noconvertIndex,
      extraParsedBlockTypes: [...spec.extraBlockTypes],
      unresolvedBlockTypes,
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      typeCounts: parsed.typeCounts,
    },
    coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
    bounds: primaryLod?.bounds ?? null,
    lods,
    materials,
    textures: [...referencedTextures.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((texture) => ({
        ...texturePayload(texture),
        ddsCounterpart: ddsMap.get(`${texture.id}.dds`)?.entryName ?? null,
      })),
    summary: {
      lodCount: lods.length,
      primitiveCount: lods.reduce((sum, lod) => sum + lod.primitives.length, 0),
      vertexCount: lods.reduce((sum, lod) => sum + lod.vertexCount, 0),
      triangleCount: lods.reduce((sum, lod) => sum + lod.triangleCount, 0),
      textureCount: referencedTextures.size,
      sourceShapeCount: sourceShapes,
      skippedShapeCount: lods.reduce((sum, lod) => sum + lod.skippedShapeCount, 0),
      boundsSize: primaryLod?.bounds?.size ?? null,
    },
    conversion,
    limitations,
  };
}

export function importPortalAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputRoot = path.resolve(options.outputRoot || projectRoot);
  const archiveRoot = path.join(outputRoot, 'imports', 'gayax-portal-assets');
  const sourceRoot = path.join(archiveRoot, 'source');
  const textureRoot = path.join(archiveRoot, 'textures');
  const modelRoot = path.join(archiveRoot, 'models');
  const metadataPath = path.join(outputRoot, 'imports', 'gayax-portal-assets.json');
  const manifestPath = path.join(
    outputRoot,
    'imports',
    'gayax-portal-assets.manifest.json',
  );
  const keyStream = createKeyStream();
  const packages = [];
  const inputs = [];
  const sourceAssets = {
    nif: [],
    png: [],
    dds: [],
    text: [],
  };
  const nifEntries = new Map();
  const pngEntries = new Map();
  const ddsMap = new Map();
  const textureMap = new Map();
  const usedTextures = new Map();

  for (const spec of packageSpecs) {
    const packagePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(packagePath);
    packages.push(packageSummary(spec, buffer, index));
    const entries = [...index.entries].sort((left, right) => (
      left.name.toLowerCase().localeCompare(right.name.toLowerCase())
    ));
    for (const entry of entries) {
      const decoded = decodeGrsResource(buffer, index, entry, keyStream);
      const fileName = path.basename(entry.name).toLowerCase();
      if (spec.kind === 'nif' && fileName.endsWith('.nif')) {
        const outputPath = path.join(sourceRoot, spec.sourceDir, fileName);
        writeBuffer(outputPath, decoded);
        const record = {
          package: spec.relativePath,
          entryName: entry.name,
          fileName,
          bytes: decoded.length,
          sha256: sha256(decoded),
          path: relativeOutputPath(outputPath, outputRoot),
          offset: entry.offset,
          storedSize: entry.storedSize,
          size: entry.size,
        };
        sourceAssets.nif.push(record);
        nifEntries.set(entry.name.toLowerCase(), record);
        inputs.push(inputRecord(
          spec.relativePath,
          entry,
          outputPath,
          decoded,
          outputRoot,
        ));
      } else if (spec.kind === 'png') {
        const header = parsePngHeader(decoded, entry.name);
        const sourcePath = path.join(sourceRoot, spec.sourceDir, fileName);
        writeBuffer(sourcePath, decoded);
        const id = fileName.replace(/\.png$/i, '');
        const texture = {
          id,
          fileName,
          path: relativeOutputPath(path.join(textureRoot, fileName), outputRoot),
          sourcePath: relativeOutputPath(sourcePath, outputRoot),
          url: `/api/portal-assets/textures/${fileName}`,
          width: header.width,
          height: header.height,
          bitDepth: header.bitDepth,
          colorType: header.colorType,
          header,
          bytes: decoded.length,
          sha256: sha256(decoded),
          sourcePackage: spec.relativePath,
          entryName: entry.name,
          ddsCounterpart: null,
        };
        sourceAssets.png.push({
          id,
          package: spec.relativePath,
          entryName: entry.name,
          fileName,
          bytes: decoded.length,
          sha256: texture.sha256,
          path: texture.sourcePath,
          width: header.width,
          height: header.height,
          bitDepth: header.bitDepth,
          colorType: header.colorType,
          offset: entry.offset,
          storedSize: entry.storedSize,
          size: entry.size,
        });
        textureMap.set(fileName, texture);
        pngEntries.set(entry.name.toLowerCase(), texture);
        inputs.push(inputRecord(
          spec.relativePath,
          entry,
          sourcePath,
          decoded,
          outputRoot,
        ));
      } else if (spec.kind === 'dds') {
        const outputPath = path.join(sourceRoot, spec.sourceDir, fileName);
        writeBuffer(outputPath, decoded);
        const record = {
          package: spec.relativePath,
          entryName: entry.name,
          fileName,
          bytes: decoded.length,
          sha256: sha256(decoded),
          path: relativeOutputPath(outputPath, outputRoot),
          offset: entry.offset,
          storedSize: entry.storedSize,
          size: entry.size,
        };
        sourceAssets.dds.push(record);
        ddsMap.set(fileName, record);
        inputs.push(inputRecord(
          spec.relativePath,
          entry,
          outputPath,
          decoded,
          outputRoot,
        ));
      }
      if (spec.kind === 'nif' && fileName === 'noconvert.txt') {
        const text = decoded.toString('utf8');
        const outputPath = path.join(sourceRoot, fileName);
        writeBuffer(outputPath, decoded);
        const lines = text.split(/\r?\n/).filter(Boolean).map((line) => {
          const match = /^(\d+)\s+(\S+)\s+(\S+)$/.exec(line.trim());
          return match
            ? { index: Number(match[1]), file: match[2], flag: match[3], raw: line }
            : { index: null, file: null, flag: null, raw: line };
        });
        sourceAssets.text.push({
          package: spec.relativePath,
          entryName: entry.name,
          fileName,
          bytes: decoded.length,
          sha256: sha256(decoded),
          path: relativeOutputPath(outputPath, outputRoot),
          text,
          lines,
          offset: entry.offset,
          storedSize: entry.storedSize,
          size: entry.size,
        });
        inputs.push(inputRecord(
          spec.relativePath,
          entry,
          outputPath,
          decoded,
          outputRoot,
        ));
      }
    }
  }

  const modelOutputs = [];
  const modelMetadata = [];
  for (const spec of modelSpecs) {
    const nif = nifEntries.get(spec.sourceEntryName.toLowerCase());
    if (!nif) {
      throw new Error(`noconvert.grs 缺少传送门 NIF：${spec.sourceEntryName}`);
    }
    const nestedPath = path.resolve(outputRoot, nif.path);
    const buffer = fs.readFileSync(nestedPath);
    if (sha256(buffer) !== nif.sha256) {
      throw new Error(`传送门 NIF 归档摘要不符：${spec.sourceEntryName}`);
    }
    const source = {
      package: nif.package,
      entryName: nif.entryName,
      offset: nif.offset,
      storedSize: nif.storedSize,
      bytes: nif.bytes,
      sha256: nif.sha256,
      nifPath: nif.path,
      noconvertTxtIndex: spec.noconvertIndex,
    };
    const modelPackage = convertPortalModel({
      spec,
      buffer,
      source,
      textureMap,
      ddsMap,
    });
    for (const texture of modelPackage.textures) {
      const sourceTexture = textureMap.get(texture.fileName);
      if (!sourceTexture) continue;
      const outputPath = path.join(textureRoot, sourceTexture.fileName);
      writeBuffer(outputPath, fs.readFileSync(
        path.resolve(outputRoot, sourceTexture.sourcePath),
      ));
      usedTextures.set(sourceTexture.fileName, {
        ...texturePayload(sourceTexture),
        ddsCounterpart: ddsMap.get(`${sourceTexture.id}.dds`)?.entryName ?? null,
      });
    }
    const modelPath = path.join(modelRoot, `${spec.id}.json`);
    const written = writeJson(modelPath, modelPackage);
    const output = relativeOutputPath(modelPath, outputRoot);
    const url = `/api/portal-assets/meshes/${spec.id}.json`;
    modelOutputs.push({
      id: spec.id,
      output,
      url,
      bytes: written.buffer.length,
      sha256: written.sha256,
      vertexCount: modelPackage.summary.vertexCount,
      triangleCount: modelPackage.summary.triangleCount,
      textureFiles: modelPackage.textures.map((texture) => texture.fileName),
    });
    modelMetadata.push({
      id: spec.id,
      label: spec.label,
      output,
      url,
      bytes: written.buffer.length,
      sha256: written.sha256,
      sourceEntryName: spec.sourceEntryName,
      nifSha256: nif.sha256,
      nifBytes: nif.bytes,
      meshSource: 'client-noconvert-static-model',
      selectionPolicy: spec.selectionPolicy,
      placementSource: 'web-replica-temporary',
      originalJoinStatus: 'not-evidenced',
      animationStatus: 'static-only',
      dynamicAnimationStatus: 'unresolved',
      runtimePlacement: spec.runtimePlacement,
      bounds: modelPackage.bounds,
      summary: modelPackage.summary,
      conversion: modelPackage.conversion,
      unresolvedBlockTypes: modelPackage.source.unresolvedBlockTypes,
      textureFiles: modelPackage.textures.map((texture) => texture.fileName),
    });
  }

  const textures = [...usedTextures.values()]
    .sort((left, right) => left.fileName.localeCompare(right.fileName));
  const summary = {
    packages: packages.length,
    sourceEntries: inputs.length,
    sourceNifs: sourceAssets.nif.length,
    sourcePngs: sourceAssets.png.length,
    sourceDds: sourceAssets.dds.length,
    sourceTexts: sourceAssets.text.length,
    parsedModelNifs: modelMetadata.length,
    models: modelMetadata.length,
    modelsWithPrimitives: modelMetadata
      .filter((model) => model.summary.primitiveCount > 0).length,
    primitives: modelMetadata.reduce(
      (sum, model) => sum + model.summary.primitiveCount,
      0,
    ),
    vertexCount: modelMetadata.reduce(
      (sum, model) => sum + model.summary.vertexCount,
      0,
    ),
    triangleCount: modelMetadata.reduce(
      (sum, model) => sum + model.summary.triangleCount,
      0,
    ),
    textures: textures.length,
    sourceShapes: modelMetadata.reduce(
      (sum, model) => sum + model.conversion.sourceShapes,
      0,
    ),
    sourceVertices: modelMetadata.reduce(
      (sum, model) => sum + model.conversion.rawVertices,
      0,
    ),
    sourceTriangles: modelMetadata.reduce(
      (sum, model) => sum + model.conversion.rawTriangles,
      0,
    ),
    skippedShapes: modelMetadata.reduce(
      (sum, model) => sum + model.conversion.skippedShapes,
      0,
    ),
  };
  const metadata = {
    schema: 1,
    source: 'client-grs-portal-resources',
    format: {
      nifVersion: NIF_SUPPORTED_VERSION,
      nifMagic: [...NIF_SUPPORTED_MAGIC],
      defaultObservedBlockTypes: [...NIF_OBSERVED_BLOCK_TYPES],
      portalExtraBlockTypes: modelSpecs.map((spec) => ({
        modelId: spec.id,
        types: [...spec.extraBlockTypes],
      })),
      modelPackageSchema: CHARACTER_MESH_PACKAGE_SCHEMA,
      modelPackageFormat: CHARACTER_MESH_PACKAGE_FORMAT,
      coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
      browserContract: 'public/character-mesh-format.js',
    },
    evidence: {
      sourceClientPath: path.relative(projectRoot, clientDir).replaceAll('\\', '/'),
      selection: {
        exactPortalAnchor: 'es_portal',
        webDerivedGate: 'ge_portal',
        source: 'web-replica-temporary',
        boundary:
          '原 MySQL Portal 表没有 NIF/模型字段；该选择只用于 Web 的 3D 门视觉匹配，不代表原版精确模型 join。',
      },
      modelFormat:
        '沿用 gayax-static-mesh-v1 多 primitive/多纹理静态网格包；WebGL 场景以角色模型渲染器复用绘制。',
      dynamicBoundary:
        'noconvert.txt 的 ani 标记与原 NIF 控制器已归档；NiKeyframeController/NiKeyframeData 与 NiUVController/NiUVData 尚未转成浏览器动画。',
      pngDdsPolicy:
        'noconvert_png.grs 与 noconvert_dds.grs 各 10 个条目一一对应；渲染直接使用原版 PNG，DDS 仅原样归档。',
    },
    summary,
    packages,
    models: modelMetadata,
    textures,
    dds: sourceAssets.dds,
    sourceAssets,
    inputs: inputs.sort((left, right) => (
      left.package.localeCompare(right.package)
      || left.entryName.toLowerCase().localeCompare(right.entryName.toLowerCase())
    )),
    limitations: [
      '只转换 noconvert.grs 中 es_portal/ge_portal 两个静态视觉门；el_portal、portal_1、ge_fire02 原样归档但尚未转换成可渲染模型。',
      '原版 ani 动态形变/UV 动画与粒子系统尚未还原；Web 门当前为静态模型。',
      '模型与 17 图 36 个实体门的对应、缩放、旋转和地形接地为 web-replica-temporary。',
      'es_portal/ge_portal 的无纹理碰撞 shape 已排除出渲染包，原 NIF 仍完整归档。',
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
    counts: {
      packages: summary.packages,
      sourceEntries: summary.sourceEntries,
      sourceNifs: summary.sourceNifs,
      sourcePngs: summary.sourcePngs,
      sourceDds: summary.sourceDds,
      models: summary.models,
      textures: summary.textures,
      primitives: summary.primitives,
      vertices: summary.vertexCount,
      triangles: summary.triangleCount,
    },
    packages: packages.map((entry) => ({
      kind: entry.kind,
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
      entryCount: entry.entryCount,
    })),
    models: modelOutputs,
    textures: textures.map((texture) => ({
      id: texture.id,
      fileName: texture.fileName,
      output: texture.path,
      url: texture.url,
      bytes: texture.bytes,
      sha256: texture.sha256,
      width: texture.width,
      height: texture.height,
    })),
    inputs: metadata.inputs,
  };
  writeJson(manifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importPortalAssets(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.parsedModelNifs} 个传送门 NIF（${summary.models} 个静态模型包），`
      + `${summary.textures} 张原版 PNG，${summary.primitives} 个 primitive，`
      + `${summary.vertexCount} 顶点，${summary.triangleCount} 三角形`,
  );
  console.log(`原版归档 ${summary.sourceNifs} NIF / ${summary.sourcePngs} PNG / ${summary.sourceDds} DDS`);
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
