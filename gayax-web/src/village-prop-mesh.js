import {
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import {
  collectSceneLods,
  parseNif,
  transformPoint,
} from './nif-format.js';

export const VILLAGE_PROP_PACKAGE_FORMAT = 'gayax-village-prop-mesh-v1';
export const VILLAGE_PROP_ASSET_ORIGIN = 'client-tobjects-original';
export const VILLAGE_PROP_PLACEMENT_SOURCE = 'web-replica-temporary';
export const VILLAGE_PROP_JOIN_STATUS = 'TOBJECTS_JOIN_UNRESOLVED';
export const VILLAGE_PROP_TEXTURE_URL_BASE = '/api/village-prop-assets/textures';

const PROP_GROUP = 'village-prop';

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
    return [0, 1, 0];
  }
  return converted.map((value) => value / length);
}

function computeBounds(positions) {
  if (positions.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] };
  }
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
  if (valid.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] };
  }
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
  const uvSet = geometry.uvSets?.[uvSetIndex] ?? geometry.uvSets?.[0] ?? null;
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
    if (uvSet) {
      const offset = vertex * 2;
      if (!Number.isFinite(uvSet[offset]) || !Number.isFinite(uvSet[offset + 1])) {
        invalidVertices.add(vertex);
      }
    }
  }

  const keptTriangles = [];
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
      continue;
    }
    keptTriangles.push(a, b, c);
  }
  if (keptTriangles.length === 0) return null;

  const used = new Uint8Array(vertexCount);
  for (const index of keptTriangles) used[index] = 1;
  const sourceToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (!used[vertex] || invalidVertices.has(vertex)) continue;
    sourceToOutput[vertex] = outputVertexCount;
    outputVertexCount += 1;
  }
  if (outputVertexCount > 65535) {
    throw new RangeError(`陈设网格顶点数超过 Uint16 索引上限：${outputVertexCount}`);
  }

  const positions = new Float32Array(outputVertexCount * 3);
  const normals = new Float32Array(outputVertexCount * 3);
  const uvs = new Float32Array(outputVertexCount * 2);
  const indices = new Uint16Array(keptTriangles.length);
  const normalMatrix = inverseTranspose3(worldMatrix);
  for (let sourceVertex = 0; sourceVertex < vertexCount; sourceVertex += 1) {
    const outputVertex = sourceToOutput[sourceVertex];
    if (outputVertex < 0) continue;
    const sourceOffset3 = sourceVertex * 3;
    const outputOffset3 = outputVertex * 3;
    const point = transformPoint(worldMatrix, [
      geometry.positions[sourceOffset3],
      geometry.positions[sourceOffset3 + 1],
      geometry.positions[sourceOffset3 + 2],
    ]);
    positions[outputOffset3] = point[0];
    positions[outputOffset3 + 1] = point[2];
    positions[outputOffset3 + 2] = -point[1];
    const normal = geometry.hasNormals
      ? transformNormal(
        normalMatrix,
        geometry.normals[sourceOffset3],
        geometry.normals[sourceOffset3 + 1],
        geometry.normals[sourceOffset3 + 2],
      )
      : [0, 1, 0];
    normals.set(normal, outputOffset3);
    if (uvSet) {
      const sourceOffset2 = sourceVertex * 2;
      const outputOffset2 = outputVertex * 2;
      uvs[outputOffset2] = uvSet[sourceOffset2];
      uvs[outputOffset2 + 1] = uvSet[sourceOffset2 + 1];
    }
  }
  for (let index = 0; index < keptTriangles.length; index += 1) {
    indices[index] = sourceToOutput[keptTriangles[index]];
  }
  return {
    positions,
    normals,
    uvs,
    indices,
    vertexCount: outputVertexCount,
    triangleCount: indices.length / 3,
  };
}

function normalizeAlpha(shape) {
  const decoded = shape.alpha?.decoded ?? {};
  return {
    flags: shape.alpha?.flags ?? 0,
    threshold: shape.alpha?.threshold ?? 0,
    thresholdNormalized: (shape.alpha?.threshold ?? 0) / 255,
    test: Boolean(decoded.test),
    blend: Boolean(decoded.blend),
    sourceBlend: decoded.sourceBlend ?? 0,
    destinationBlend: decoded.destinationBlend ?? 0,
  };
}

function resolveShapeTextureFile(shape) {
  const base = shape.textureInfo?.base?.file ?? null;
  if (base?.pngFileName) return base;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function translatePositions(positions, offset) {
  for (let index = 0; index < positions.length; index += 3) {
    positions[index] += offset[0];
    positions[index + 1] += offset[1];
    positions[index + 2] += offset[2];
  }
}

function roundedBounds(bounds) {
  const round = (value) => Math.round(value * 1000) / 1000;
  return {
    min: bounds.min.map(round),
    max: bounds.max.map(round),
    size: bounds.size.map(round),
  };
}

export function buildVillagePropMeshPackage({
  assetId,
  displayName,
  archetype,
  nationStyle,
  entryName,
  sourcePackage,
  sourceMetadata = null,
  recommendedScale = 1,
  footprintRadius = null,
  buffer,
  resolveTexture,
}) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(assetId ?? ''))) {
    throw new TypeError(`陈设资产 ID 无效：${assetId}`);
  }
  if (typeof resolveTexture !== 'function') {
    throw new TypeError('陈设网格构建需要纹理解析回调');
  }
  const parsed = parseNif(buffer);
  const sceneLods = collectSceneLods(parsed);
  const sourceShapes = [];
  const materials = [];
  const primitives = [];
  const textureDescriptors = new Map();
  let skippedUntexturedShapes = 0;
  let skippedEmptyShapes = 0;

  for (const lod of sceneLods) {
    for (const shape of lod.shapes) {
      const textureFile = resolveShapeTextureFile(shape);
      if (!textureFile) {
        skippedUntexturedShapes += 1;
        continue;
      }
      const texture = resolveTexture(textureFile.pngFileName, {
        shapeBlockIndex: shape.blockIndex,
        requestedTexture: textureFile.normalizedFileName,
      });
      if (!texture?.fileName) {
        const error = new Error(
          `陈设 ${assetId} 的贴图 ${textureFile.pngFileName} 未能从客户端 PNG 包解析`,
        );
        error.code = 'VILLAGE_PROP_TEXTURE_MISSING';
        throw error;
      }
      const built = buildGeometry(
        shape.geometry,
        shape.worldMatrix,
        shape.textureInfo?.base?.uvSet ?? 0,
      );
      if (!built) {
        skippedEmptyShapes += 1;
        continue;
      }
      if (!textureDescriptors.has(texture.fileName)) {
        textureDescriptors.set(texture.fileName, texture);
      }
      const primitiveId = `lod${lod.index}-p${String(primitives.length).padStart(3, '0')}`;
      const materialId = `mat-${String(materials.length).padStart(3, '0')}`;
      const alpha = normalizeAlpha(shape);
      const material = {
        id: materialId,
        name: shape.name || primitiveId,
        textureId: texture.id,
        diffuse: shape.material?.diffuse ?? [1, 1, 1],
        ambient: shape.material?.ambient ?? [0, 0, 0],
        specular: shape.material?.specular ?? [0, 0, 0],
        emissive: shape.material?.emissive ?? [0, 0, 0],
        glossiness: shape.material?.glossiness ?? 0,
        opacity: shape.material?.alpha ?? 1,
        doubleSided: true,
        clampMode: shape.textureInfo?.base?.clampMode ?? 3,
        filterMode: shape.textureInfo?.base?.filterMode ?? 2,
        uvSet: shape.textureInfo?.base?.uvSet ?? 0,
        sourceTexture: textureFile.normalizedFileName,
      };
      materials.push(material);
      primitives.push({
        id: primitiveId,
        group: PROP_GROUP,
        name: shape.name || primitiveId,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name || null,
        materialId,
        material,
        textureId: texture.id,
        texture,
        alpha,
        doubleSided: true,
        uvSet: material.uvSet,
        uvFlipY: false,
        clampMode: material.clampMode,
        filterMode: material.filterMode,
        sourceSkinned: Boolean(shape.skinned),
        sourceVertexCount: shape.geometry.vertexCount,
        sourceTriangleCount: shape.geometry.triangleCount,
        vertexCount: built.vertexCount,
        triangleCount: built.triangleCount,
        built,
      });
      sourceShapes.push({
        shapeBlockIndex: shape.blockIndex,
        name: shape.name || null,
        sourceVertices: shape.geometry.vertexCount,
        sourceTriangles: shape.geometry.triangleCount,
        outputVertices: built.vertexCount,
        outputTriangles: built.triangleCount,
        textureFile: texture.fileName,
      });
    }
  }

  if (primitives.length === 0) {
    const error = new Error(`陈设 NIF ${assetId} 没有带客户端贴图的可渲染三角形`);
    error.code = 'VILLAGE_PROP_MESH_EMPTY';
    throw error;
  }

  const sourceBounds = mergeBounds(
    primitives.map((primitive) => computeBounds(primitive.built.positions)),
  );
  const normalizationTranslation = [
    -(sourceBounds.min[0] + sourceBounds.max[0]) * 0.5,
    -sourceBounds.min[1],
    -(sourceBounds.min[2] + sourceBounds.max[2]) * 0.5,
  ];
  const normalizedBounds = [];
  for (const primitive of primitives) {
    translatePositions(primitive.built.positions, normalizationTranslation);
    const primitiveBounds = computeBounds(primitive.built.positions);
    normalizedBounds.push(primitiveBounds);
    primitive.bounds = roundedBounds(primitiveBounds);
    primitive.vertexCount = primitive.built.vertexCount;
    primitive.triangleCount = primitive.built.triangleCount;
    primitive.buffers = encodePrimitiveBuffers(primitive.built);
    delete primitive.built;
  }
  const bounds = roundedBounds(mergeBounds(normalizedBounds));
  const textures = Array.from(textureDescriptors.values());

  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    packageFormat: VILLAGE_PROP_PACKAGE_FORMAT,
    id: assetId,
    assetId,
    characterId: assetId,
    category: 'village-prop',
    archetype,
    nationStyle,
    displayName,
    recommendedScale,
    footprintRadius,
    variant: archetype,
    defaultVariant: archetype,
    defaultPreset: 'default',
    presets: [{
      id: 'default',
      lod: 0,
      visibleGroups: [PROP_GROUP],
      hiddenGroups: [],
    }],
    placementStatus: {
      source: VILLAGE_PROP_PLACEMENT_SOURCE,
      objectSpawnJoinStatus: VILLAGE_PROP_JOIN_STATUS,
      assetOrigin: VILLAGE_PROP_ASSET_ORIGIN,
    },
    source: {
      ...(sourceMetadata && typeof sourceMetadata === 'object' ? sourceMetadata : {}),
      entryName,
      sourcePackage,
      blockCount: parsed.blockCount,
      sourceShapes: sceneLods.flatMap((lod) => lod.shapes).length,
      texturedShapes: primitives.length,
      skippedUntexturedShapes,
      skippedEmptyShapes,
      workspaceJoinStatus: VILLAGE_PROP_JOIN_STATUS,
      workspaceJoinBoundary:
        '源文件名与贴图仅按客户端 TObjects 包内容解析；未恢复 ObjectSpawn、TOB 类型或原版场景布置。',
    },
    coordinateSystem: {
      source: 'nif-z-up-right-handed',
      target: 'webgl-y-up-right-handed',
      transform: '(x, y, z) -> (x, z, -y)',
      determinant: 1,
      normalization: {
        policy: 'center-xz-bottom-y-at-origin',
        translation: normalizationTranslation.map(
          (value) => Math.round(value * 1000) / 1000,
        ),
      },
    },
    bounds,
    sourceBounds: roundedBounds(sourceBounds),
    lods: [{
      index: 0,
      near: null,
      far: null,
      sourceNodeIndex: sceneLods[0]?.sourceNodeIndex ?? 0,
      sourceNodeName: sceneLods[0]?.sourceNodeName ?? '',
      sourceShapeCount: sceneLods[0]?.shapes?.length ?? 0,
      primitiveCount: primitives.length,
      skippedUntexturedShapes,
      skippedEmptyShapes,
      bounds,
      primitives,
    }],
    materials,
    textures,
    sourceShapes,
    summary: {
      sourceBlocks: parsed.blockCount,
      sourceShapes: sceneLods.reduce((total, lod) => total + lod.shapes.length, 0),
      outputShapes: primitives.length,
      skippedUntexturedShapes,
      skippedEmptyShapes,
      textureCount: textures.length,
      recommendedScale,
      footprintRadius,
      vertexCount: primitives.reduce(
        (total, primitive) => total + primitive.vertexCount,
        0,
      ),
      triangleCount: primitives.reduce(
        (total, primitive) => total + primitive.triangleCount,
        0,
      ),
    },
    limitations: [
      '仅使用 NIF 基础槽位中存在的客户端 PNG 贴图；无贴图子网格已明确跳过，不生成替代贴图。',
      '模型绕 XZ 居中并将最低点归零到原点，方便临时落位；该归一化不是原版 ObjectSpawn 变换证据。',
      'TObjects 归档尚未证明 filename、TOB type/id、ObjectSpawn.objectId 或 NIF 材质到原场景的对应关系。',
    ],
  };
}
