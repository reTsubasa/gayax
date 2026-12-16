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

export const APPEARANCE_MESH_PACKAGE_FORMAT =
  'gayax-equipment-mesh-package-v1';

export const APPEARANCE_NIF_CONTROLLER_BLOCK_TYPES = Object.freeze([
  'NiAlphaController',
  'NiFloatData',
  'NiPathController',
  'NiPosData',
  'NiUVController',
  'NiUVData',
]);

export const APPEARANCE_NIF_PARSE_OPTIONS = Object.freeze({
  extraBlockTypes: APPEARANCE_NIF_CONTROLLER_BLOCK_TYPES,
  parsedExtraBlockTypes: APPEARANCE_NIF_CONTROLLER_BLOCK_TYPES,
});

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
  if (keptTriangles.length === 0) {
    return null;
  }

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
    throw new RangeError(`装备网格顶点数超过 Uint16 索引上限：${outputVertexCount}`);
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
  const inherited = shape.alpha?.decoded ?? {};
  return {
    flags: shape.alpha?.flags ?? 0,
    threshold: shape.alpha?.threshold ?? 0,
    thresholdNormalized: (shape.alpha?.threshold ?? 0) / 255,
    test: Boolean(inherited.test),
    blend: Boolean(inherited.blend),
    sourceBlend: inherited.sourceBlend ?? 0,
    destinationBlend: inherited.destinationBlend ?? 0,
  };
}

function normalizeTextureId(value) {
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 255) {
    throw new RangeError('装备外观纹理编号必须是 1..255 的整数');
  }
  return numeric;
}

export function buildAppearanceMeshPackage({
  modelId,
  buffer,
  textureId,
  source = null,
}) {
  const numericModelId = Number(modelId);
  if (
    !Number.isInteger(numericModelId)
    || numericModelId < 100
    || numericModelId > 9999
  ) {
    throw new RangeError('装备模型编号必须是 100..9999 的整数');
  }
  const normalizedTextureId = normalizeTextureId(textureId);
  const fileName = `${String(normalizedTextureId).padStart(4, '0')}.png`;
  const texture = {
    kind: 'appearance',
    id: normalizedTextureId,
    fileName,
    url: `/api/appearance-assets/textures/${fileName}`,
    width: null,
    height: null,
  };
  const parsed = parseNif(buffer, APPEARANCE_NIF_PARSE_OPTIONS);
  const sceneLods = collectSceneLods(parsed);
  const primitives = [];
  const sourceShapes = [];
  const materials = [];
  let skippedShapeCount = 0;
  let skippedBillboardShapeCount = 0;
  const skippedBillboardShapes = [];
  for (const lod of sceneLods) {
    for (const shape of lod.shapes) {
      if (
        shape.underBillboard
        || shape.ancestorBlockTypes?.includes('NiBillboardNode')
      ) {
        skippedShapeCount += 1;
        skippedBillboardShapeCount += 1;
        skippedBillboardShapes.push({
          shapeBlockIndex: shape.blockIndex,
          name: shape.name || null,
          nodePath: shape.nodePath ?? [],
          reason: 'ni-billboard-node',
        });
        continue;
      }
      const built = buildGeometry(
        shape.geometry,
        shape.worldMatrix,
        shape.textureInfo.base?.uvSet ?? 0,
      );
      if (!built) {
        skippedShapeCount += 1;
        continue;
      }
      const alpha = normalizeAlpha(shape);
      const primitiveId = `lod${lod.index}-p${String(primitives.length).padStart(3, '0')}`;
      const bounds = computeBounds(built.positions);
      const material = {
        id: `mat-${String(materials.length).padStart(3, '0')}`,
        name: shape.name || primitiveId,
        textureId: normalizedTextureId,
        diffuse: shape.material?.diffuse ?? [1, 1, 1],
        ambient: shape.material?.ambient ?? [0, 0, 0],
        specular: shape.material?.specular ?? [0, 0, 0],
        emissive: shape.material?.emissive ?? [0, 0, 0],
        glossiness: shape.material?.glossiness ?? 0,
        opacity: shape.material?.alpha ?? 1,
        doubleSided: true,
        clampMode: shape.textureInfo.base?.clampMode ?? 3,
        filterMode: shape.textureInfo.base?.filterMode ?? 2,
        uvSet: shape.textureInfo.base?.uvSet ?? 0,
      };
      materials.push(material);
      primitives.push({
        id: primitiveId,
        group: 'equipment',
        name: shape.name || primitiveId,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name || null,
        materialId: material.id,
        textureId: normalizedTextureId,
        material,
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
        bounds,
        buffers: encodePrimitiveBuffers(built),
      });
      sourceShapes.push({
        shapeBlockIndex: shape.blockIndex,
        name: shape.name || null,
        sourceVertices: shape.geometry.vertexCount,
        sourceTriangles: shape.geometry.triangleCount,
        outputVertices: built.vertexCount,
        outputTriangles: built.triangleCount,
        bounds,
      });
    }
  }
  if (primitives.length === 0) {
    const error = new Error(`装备 NIF ${modelId} 没有可渲染三角形`);
    error.code = 'APPEARANCE_MESH_EMPTY';
    throw error;
  }
  const bounds = mergeBounds(primitives.map((primitive) => primitive.bounds));
  const id = `e${String(numericModelId).padStart(4, '0')}`;
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    packageFormat: APPEARANCE_MESH_PACKAGE_FORMAT,
    id,
    assetId: id,
    characterId: id,
    category: 'equipment',
    variant: 'attachment',
    defaultVariant: 'attachment',
    defaultPreset: 'attachment',
    presets: [{
      id: 'attachment',
      lod: 0,
      visibleGroups: ['equipment'],
      hiddenGroups: [],
    }],
    source: {
      ...(source && typeof source === 'object' ? source : {}),
      modelId: numericModelId,
      textureId: normalizedTextureId,
      rulesSource: 'web-replica-temporary',
    },
    coordinateSystem: {
      source: 'nif-z-up-right-handed',
      target: 'webgl-y-up-right-handed',
      transform: '(x, y, z) -> (x, z, -y)',
      determinant: 1,
    },
    bounds,
    lods: [{
      index: 0,
      near: null,
      far: null,
      sourceNodeIndex: sceneLods[0]?.sourceNodeIndex ?? 0,
      sourceNodeName: sceneLods[0]?.sourceNodeName ?? '',
      sourceShapeCount: sceneLods[0]?.shapes?.length ?? 0,
      primitiveCount: primitives.length,
      skippedShapeCount,
      skippedBillboardShapeCount,
      skippedBillboardShapes,
      bounds,
      primitives,
    }],
    materials,
    textures: [texture],
    summary: {
      sourceBlocks: parsed.blockCount,
      sourceShapes: sourceShapes.reduce(
        (total, shape) => total + 1,
        0,
      ),
      outputShapes: primitives.length,
      skippedShapes: skippedShapeCount,
      skippedBillboardShapes: skippedBillboardShapeCount,
      vertexCount: primitives.reduce(
        (total, primitive) => total + primitive.vertexCount,
        0,
      ),
      triangleCount: primitives.reduce(
        (total, primitive) => total + primitive.triangleCount,
        0,
      ),
    },
    sourceShapes,
    limitations: [
      '仅包含 NIF 静态局部网格；挂点由角色骨架 Dummy 节点运行时提供。',
      '物品 NIF 不包含独立基础纹理，纹理由 Item look.texture 选择器提供。',
      'NiBillboardNode 下的特效平面暂未实现动态 billboard 渲染，运行时装备包会跳过这些平面而不投射为静态贴图。',
      '挂点偏移与轴向为 web-replica-temporary / B-推断，尚未逐手视觉校准。',
    ],
  };
}
