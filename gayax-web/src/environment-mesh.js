import {
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import {
  collectSceneLods,
  composeMatrix4,
  identityMatrix4,
  parseNif,
  transformPoint,
} from './nif-format.js';
import { createClientTransformMatrix } from './environment-layout.js';
import {
  ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  extractEnvironmentRawNifState,
  summarizeEnvironmentRawNifPrimitives,
} from '../public/environment-nif-state.js';

export const ENVIRONMENT_MESH_PACKAGE_FORMAT = 'gayax-environment-mesh-v1';
export const ENVIRONMENT_MESH_CATEGORY = 'environment';
export const ENVIRONMENT_MESH_GROUP = 'environment';
export const ENVIRONMENT_TEXTURE_URL_BASE = '/api/environment-assets/textures';
export const ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const ENVIRONMENT_WORLD_SCALE = 1 / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
export const NIF_AV_OBJECT_APP_CULLED_MASK = 0x0001;
export const NIF_AV_OBJECT_CULLED_FLAG = NIF_AV_OBJECT_APP_CULLED_MASK;
export const NIF_AV_OBJECT_PROPAGATE_SHIFT = 1;
export const NIF_AV_OBJECT_PROPAGATE_MASK = 0x000e;
export const NIF_PROPAGATE_NONE = 0;
export const NIF_PROPAGATE_USE_TRIANGLES = 1;
export const NIF_PROPAGATE_USE_OBBS = 2;
export const NIF_PROPAGATE_CONTINUE = 3;
export const NIF_PROPAGATE_SKIP_COLLISION = 4;
export const ENVIRONMENT_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiTriStrips',
  'NiTriStripsData',
  'NiUVController',
  'NiUVData',
  'NiGravity',
  'NiDirectionalLight',
  'NiShadeProperty',
  'NiPalette',
  'NiGeomMorpherController',
  'NiMorphData',
]);
export const ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiUVController',
  'NiUVData',
  'NiDirectionalLight',
  'NiShadeProperty',
  'NiPalette',
  'NiGeomMorpherController',
  'NiMorphData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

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
    c00 * inverse,
    c01 * inverse,
    c02 * inverse,
    c10 * inverse,
    c11 * inverse,
    c12 * inverse,
    c20 * inverse,
    c21 * inverse,
    c22 * inverse,
  ];
}

function transformNormal(normalMatrix, x, y, z) {
  const worldX =
    normalMatrix[0] * x + normalMatrix[1] * y + normalMatrix[2] * z;
  const worldY =
    normalMatrix[3] * x + normalMatrix[4] * y + normalMatrix[5] * z;
  const worldZ =
    normalMatrix[6] * x + normalMatrix[7] * y + normalMatrix[8] * z;
  const converted = [worldX, worldZ, worldY];
  const length = Math.hypot(converted[0], converted[1], converted[2]);
  if (!Number.isFinite(length) || length < 1e-8) {
    return [0, 1, 0];
  }
  return converted.map((value) => value / length);
}

function determinant3(matrix) {
  const a = matrix[0];
  const b = matrix[1];
  const c = matrix[2];
  const d = matrix[4];
  const e = matrix[5];
  const f = matrix[6];
  const g = matrix[8];
  const h = matrix[9];
  const i = matrix[10];
  return (
    a * (e * i - f * h)
    - b * (d * i - f * g)
    + c * (d * h - e * g)
  );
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

function rotateVectorByQuaternion(quaternion, vector) {
  const [x, y, z, w] = quaternion;
  const [vx, vy, vz] = vector;
  const xx = x * x;
  const yy = y * y;
  const zz = z * z;
  const xy = x * y;
  const xz = x * z;
  const yz = y * z;
  const wx = w * x;
  const wy = w * y;
  const wz = w * z;
  return [
    (1 - 2 * (yy + zz)) * vx + 2 * (xy - wz) * vy + 2 * (xz + wy) * vz,
    2 * (xy + wz) * vx + (1 - 2 * (xx + zz)) * vy + 2 * (yz - wx) * vz,
    2 * (xz - wy) * vx + 2 * (yz + wx) * vy + (1 - 2 * (xx + yy)) * vz,
  ];
}

function normalizeQuaternion(rotations, index) {
  if (!rotations || rotations.length < (index + 1) * 4) {
    return [0, 0, 0, 1];
  }
  const offset = index * 4;
  const w = rotations[offset];
  const x = rotations[offset + 1];
  const y = rotations[offset + 2];
  const z = rotations[offset + 3];
  const length = Math.hypot(x, y, z, w);
  if (!Number.isFinite(length) || length < 1e-8) {
    return [0, 0, 0, 1];
  }
  return [x / length, y / length, z / length, w / length];
}

export function synthesizeRotatingParticleGeometry(geometry) {
  const system = geometry?.particleSystem;
  if (system?.kind !== 'rotating-particles') return null;
  const activeParticleCount = Math.min(
    geometry.vertexCount,
    Math.max(0, system.activeParticleCount ?? 0),
  );
  if (
    activeParticleCount === 0
    || geometry.hasVertices !== true
    || geometry.positions.length < geometry.vertexCount * 3
  ) {
    return null;
  }
  const cardPlanes = [
    { u: [1, 0, 0], v: [0, 1, 0], normal: [0, 0, 1] },
    { u: [1, 0, 0], v: [0, 0, 1], normal: [0, -1, 0] },
    { u: [0, 1, 0], v: [0, 0, 1], normal: [1, 0, 0] },
  ];
  const cards = [];
  for (let particle = 0; particle < activeParticleCount; particle += 1) {
    const positionOffset = particle * 3;
    const center = [
      geometry.positions[positionOffset],
      geometry.positions[positionOffset + 1],
      geometry.positions[positionOffset + 2],
    ];
    if (!center.every(Number.isFinite)) continue;
    const size = system.hasParticleSizes && Number.isFinite(system.sizes[particle])
      ? system.sizes[particle]
      : 1;
    const halfExtent = system.particleRadius * size;
    if (!Number.isFinite(halfExtent) || halfExtent <= 0) continue;
    const quaternion = system.hasParticleRotations
      ? normalizeQuaternion(system.rotations, particle)
      : [0, 0, 0, 1];
    cards.push({ center, halfExtent, quaternion });
  }
  if (cards.length === 0) return null;

  const vertexCount = cards.length * cardPlanes.length * 4;
  if (vertexCount > 65_535) return null;
  const triangleCount = cards.length * cardPlanes.length * 2;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint16Array(triangleCount * 3);
  let vertexOffset = 0;
  let indexOffset = 0;
  for (const card of cards) {
    for (const plane of cardPlanes) {
      const u = rotateVectorByQuaternion(card.quaternion, plane.u);
      const v = rotateVectorByQuaternion(card.quaternion, plane.v);
      const normal = rotateVectorByQuaternion(card.quaternion, plane.normal);
      const corners = [
        [-1, -1, 0, 0],
        [1, -1, 1, 0],
        [-1, 1, 0, 1],
        [1, 1, 1, 1],
      ];
      const baseVertex = vertexOffset;
      for (const [uSign, vSign, uCoord, vCoord] of corners) {
        const sourceOffset3 = vertexOffset * 3;
        for (let axis = 0; axis < 3; axis += 1) {
          positions[sourceOffset3 + axis] =
            card.center[axis]
            + (u[axis] * uSign + v[axis] * vSign) * card.halfExtent;
          normals[sourceOffset3 + axis] = normal[axis];
        }
        const sourceOffset2 = vertexOffset * 2;
        uvs[sourceOffset2] = uCoord;
        uvs[sourceOffset2 + 1] = vCoord;
        vertexOffset += 1;
      }
      indices.set([
        baseVertex,
        baseVertex + 1,
        baseVertex + 2,
        baseVertex + 1,
        baseVertex + 3,
        baseVertex + 2,
      ], indexOffset);
      indexOffset += 6;
    }
  }
  return {
    vertexCount,
    hasVertices: true,
    positions,
    invalidPositionFloatCount: 0,
    invalidPositionVertexIndices: [],
    hasNormals: true,
    normals,
    invalidNormalFloatCount: 0,
    hasVertexColors: false,
    vertexColors: null,
    invalidVertexColorFloatCount: 0,
    dataFlags: 1,
    uvSetCount: 1,
    uvSets: [uvs],
    invalidUvFloatCount: 0,
    triangleCount,
    trianglePointCount: indices.length,
    indices,
  };
}

function describeParticleGeometry(geometry) {
  const system = geometry?.particleSystem;
  if (system?.kind !== 'rotating-particles') return null;
  return {
    synthesis: 'active-particle-three-plane-static-cards',
    kind: system.kind,
    sourceSlotCount: geometry.vertexCount,
    activeParticleCount: Math.min(
      geometry.vertexCount,
      Math.max(0, system.activeParticleCount ?? 0),
    ),
    particleRadius: system.particleRadius,
    hasParticleSizes: Boolean(system.hasParticleSizes),
    hasParticleRotations: Boolean(system.hasParticleRotations),
    cardsPerParticle: 3,
  };
}

function buildGeometry(geometry, worldMatrix, uvSetIndex) {
  if (geometry?.particleSystem?.kind === 'rotating-particles') {
    const synthesized = synthesizeRotatingParticleGeometry(geometry);
    if (!synthesized) return null;
    return buildGeometry(synthesized, worldMatrix, 0);
  }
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
    throw new RangeError(`环境网格顶点数超过 Uint16 索引上限：${outputVertexCount}`);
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
    positions[outputOffset3 + 2] = point[1];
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
  if (determinant3(worldMatrix) > 0) {
    for (let triangle = 0; triangle < indices.length; triangle += 3) {
      const swapped = indices[triangle + 1];
      indices[triangle + 1] = indices[triangle + 2];
      indices[triangle + 2] = swapped;
    }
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

function isCollisionBranchName(name) {
  const normalized = String(name ?? '').trim().toLowerCase();
  if (!normalized) return false;
  const tokens = normalized.split(/[_\s-]+/).filter(Boolean);
  if (tokens.some((token) => /^(?:ncol|ncollision|nocollsion|nocollision)\d*$/i.test(token))) {
    return false;
  }
  return tokens.some(
    (token) => (
      /^col\d*$/i.test(token)
      || /^coll(?:ision|sion|ison|siion|isoin)[a-z0-9]*$/i.test(token)
    ),
  );
}

function hasNocollisionExtraData(entry) {
  return (entry?.extraDataStrings ?? []).some(
    (value) => typeof value === 'string' && value.includes('nocollision'),
  );
}

export function describeEnvironmentShapeCollision(shape) {
  const flags = Number(shape?.flags ?? 0) & 0xffff;
  const appCulled = (flags & NIF_AV_OBJECT_APP_CULLED_MASK) !== 0;
  const m_ePropagate =
    (flags >> NIF_AV_OBJECT_PROPAGATE_SHIFT)
    & (NIF_AV_OBJECT_PROPAGATE_MASK >> NIF_AV_OBJECT_PROPAGATE_SHIFT);
  const nocollisionMarker = hasNocollisionExtraData(shape);
  const ancestors = Array.isArray(shape?.ancestorNodes)
    ? shape.ancestorNodes
    : [];
  const ancestorNocollision = ancestors.some(hasNocollisionExtraData);
  const ancestorPropagateSkip = ancestors.some((node) => (
    ((Number(node?.flags ?? 0) >> NIF_AV_OBJECT_PROPAGATE_SHIFT) & 7)
      === NIF_PROPAGATE_SKIP_COLLISION
  ));
  const effectivePropagate =
    nocollisionMarker || ancestorNocollision || ancestorPropagateSkip
      ? NIF_PROPAGATE_SKIP_COLLISION
      : m_ePropagate;
  const propagate4Skip =
    ancestorNocollision
    || ancestorPropagateSkip
    || nocollisionMarker
    || m_ePropagate === NIF_PROPAGATE_SKIP_COLLISION;
  return {
    flags,
    appCulled,
    m_bAppCulled: appCulled,
    m_ePropagate,
    effectivePropagate,
    nocollisionMarker: nocollisionMarker || ancestorNocollision,
    ancestorNocollision,
    ancestorPropagateSkip,
    propagate4Skip,
    collisionEligible: !propagate4Skip,
    skipReason: propagate4Skip
      ? (nocollisionMarker || ancestorNocollision)
        ? 'nif-propagate-4-nocollision'
        : 'nif-propagate-4'
      : null,
  };
}

export function classifyEnvironmentShapeVisibility(shape) {
  const details = describeEnvironmentShapeCollision(shape);
  if (details.appCulled) {
    return 'ni-av-object-app-culled';
  }
  if (
    (shape?.ancestorNames ?? []).some((name) => isCollisionBranchName(name))
  ) {
    return 'collision-branch-name';
  }
  return null;
}

export function classifyEnvironmentShapeCollision(shape) {
  return describeEnvironmentShapeCollision(shape).skipReason;
}

function resolveMaterialColor(material) {
  if (!material || typeof material !== 'object') return null;
  const source = Array.isArray(material.diffuse) && material.diffuse.length >= 3
    ? material.diffuse
    : Array.isArray(material.ambient) && material.ambient.length >= 3
      ? material.ambient
      : null;
  if (!source) return null;
  const color = source.slice(0, 3).map(Number);
  if (color.some((value) => !Number.isFinite(value))) return null;
  return color.map((value) => Math.max(0, Math.min(1, value)));
}

function translatePositions(positions, offset) {
  for (let index = 0; index < positions.length; index += 3) {
    positions[index] += offset[0];
    positions[index + 1] += offset[1];
    positions[index + 2] += offset[2];
  }
}

function roundedNumber(value, digits = 6) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function roundedBounds(bounds) {
  return {
    min: bounds.min.map((value) => roundedNumber(value, 3)),
    max: bounds.max.map((value) => roundedNumber(value, 3)),
    size: bounds.size.map((value) => roundedNumber(value, 3)),
  };
}

function componentTransformMatrix(component) {
  if (Array.isArray(component.matrix) && component.matrix.length === 16) {
    return component.matrix.map(Number);
  }
  return createClientTransformMatrix({
    x: Number(component.x ?? 0),
    y: Number(component.y ?? 0),
    z: Number(component.z ?? 0),
    yaw: Number(component.yaw ?? 0),
    scale: Number(component.scale ?? 1),
    flags: component.flags ?? component.raw?.flags ?? 0,
  });
}

export function buildEnvironmentMeshPackage({
  assetId,
  displayName,
  kind = 'environment-structure',
  entryName,
  sourcePackage = null,
  sourceMetadata = {},
  components = null,
  buffer = null,
  recommendedScale = ENVIRONMENT_WORLD_SCALE,
  footprintRadius = null,
  normalizationPolicy = 'preserve-xz-bottom-y',
  lodPolicy = 'first',
  includeUntexturedMaterials = true,
  resolveTexture,
}) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(assetId ?? ''))) {
    throw new TypeError(`环境资产 ID 无效：${assetId}`);
  }
  if (typeof resolveTexture !== 'function') {
    throw new TypeError('环境网格构建需要纹理解析回调');
  }
  const normalizedComponents = Array.isArray(components) && components.length > 0
    ? components
    : [{ buffer, entryName, sourcePackage, matrix: identityMatrix4() }];

  const primitives = [];
  const materials = [];
  const textureDescriptors = new Map();
  const sourceShapes = [];
  const componentResults = [];
  const failedComponents = [];
  let skippedVisibilityShapes = 0;
  const skippedVisibilityReasons = {
    'ni-av-object-app-culled': 0,
    'collision-branch-name': 0,
  };
  let skippedUntexturedShapes = 0;
  let skippedEmptyShapes = 0;
  let materialColoredShapes = 0;
  let sourceShapeCount = 0;
  let sourceBlockCount = 0;
  let firstSourceNodeIndex = 0;
  let firstSourceNodeName = '';
  let hasFirstSourceNode = false;

  for (let componentIndex = 0; componentIndex < normalizedComponents.length; componentIndex += 1) {
    const component = normalizedComponents[componentIndex];
    const componentLabel =
      component.componentId
      ?? component.entryName
      ?? `component-${componentIndex}`;
    const snapshot = {
      primitiveCount: primitives.length,
      materialCount: materials.length,
      sourceShapeCount: sourceShapes.length,
      textureDescriptors: new Map(textureDescriptors),
      skippedVisibilityShapes,
      skippedVisibilityReasons: { ...skippedVisibilityReasons },
      skippedUntexturedShapes,
      skippedEmptyShapes,
      materialColoredShapes,
      sourceShapeCountTotal: sourceShapeCount,
      sourceBlockCount,
      firstSourceNodeIndex,
      firstSourceNodeName,
      hasFirstSourceNode,
    };
    try {
      if (!Buffer.isBuffer(component.buffer)) {
        throw new TypeError(`组件 ${componentLabel} 缺少 NIF 二进制`);
      }
      const componentMatrix = componentTransformMatrix(component);
      const parsed = parseNif(component.buffer, {
        extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
        parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      });
      const sceneLods = collectSceneLods(parsed);
      if (!hasFirstSourceNode && sceneLods[0]) {
        hasFirstSourceNode = true;
        firstSourceNodeIndex = sceneLods[0].sourceNodeIndex ?? 0;
        firstSourceNodeName = sceneLods[0].sourceNodeName ?? '';
      }
      sourceBlockCount += parsed.blockCount;
      const selectedLods = lodPolicy === 'all' ? sceneLods : sceneLods.slice(0, 1);
      const beforePrimitiveCount = primitives.length;
      for (let lodIndex = 0; lodIndex < selectedLods.length; lodIndex += 1) {
        const lod = selectedLods[lodIndex];
        for (const shape of lod.shapes) {
          sourceShapeCount += 1;
          const visibilityReason = classifyEnvironmentShapeVisibility(shape);
          if (visibilityReason) {
            skippedVisibilityShapes += 1;
            skippedVisibilityReasons[visibilityReason] += 1;
            continue;
          }
          const textureFile = resolveShapeTextureFile(shape);
          const materialColor = !textureFile
            ? resolveMaterialColor(shape.material)
            : null;
          if (
            !textureFile
            && (!includeUntexturedMaterials || !materialColor)
          ) {
            skippedUntexturedShapes += 1;
            continue;
          }
          let texture = null;
          if (textureFile) {
            texture = resolveTexture(textureFile.pngFileName, {
              component,
              componentIndex,
              componentLabel,
              shapeBlockIndex: shape.blockIndex,
              requestedTexture: textureFile.normalizedFileName,
              sourcePngFileName: textureFile.sourcePngFileName,
              outputPngFileName: textureFile.pngFileName,
              aliasApplied: textureFile.aliasApplied,
              aliasStatus: textureFile.aliasStatus,
            });
            if (!texture?.fileName) {
              const error = new Error(
                `环境资产 ${assetId} 的组件 ${componentLabel} 缺少贴图 ${textureFile.pngFileName}`,
              );
              error.code = 'ENVIRONMENT_TEXTURE_MISSING';
              throw error;
            }
          }
          const combinedMatrix = composeMatrix4(
            componentMatrix,
            shape.worldMatrix,
          );
          const particleSnapshot = describeParticleGeometry(shape.geometry);
          const built = buildGeometry(
            shape.geometry,
            combinedMatrix,
            shape.textureInfo?.base?.uvSet ?? 0,
          );
          if (!built) {
            skippedEmptyShapes += 1;
            continue;
          }
          if (texture && !textureDescriptors.has(texture.fileName)) {
            textureDescriptors.set(texture.fileName, texture);
          }
          const primitiveId =
            `c${String(componentIndex).padStart(2, '0')}`
            + `-l${lodIndex}`
            + `-p${String(primitives.length).padStart(4, '0')}`;
          const materialId = `mat-${String(materials.length).padStart(4, '0')}`;
          const alpha = normalizeAlpha(shape);
          const opacity = Math.max(
            0,
            Math.min(1, Number(shape.material?.alpha ?? 1)),
          );
          if (!texture && opacity < 1) alpha.blend = true;
          const materialOnly = !texture;
          if (materialOnly) materialColoredShapes += 1;
          const rawNifState = extractEnvironmentRawNifState(shape);
          const explicitDoubleSided = rawNifState.stencil
            ? rawNifState.stencil.drawMode === 3
            : null;
          const doubleSidedEvidence = rawNifState.stencil
            ? `legacy-projection:explicit-ni-stencil-drawMode=${rawNifState.stencil.drawMode}`
            : 'unobserved:missing-ni-stencil';
          const material = {
            id: materialId,
            name: `${componentLabel}:${shape.name || primitiveId}`,
            textureId: texture?.id ?? null,
            materialOnly,
            diffuse: materialColor ?? shape.material?.diffuse ?? [1, 1, 1],
            ambient: shape.material?.ambient ?? [0, 0, 0],
            specular: shape.material?.specular ?? [0, 0, 0],
            emissive: shape.material?.emissive ?? [0, 0, 0],
            glossiness: shape.material?.glossiness ?? 0,
            opacity: Number.isFinite(opacity) ? opacity : 1,
            doubleSided: explicitDoubleSided,
            doubleSidedEvidence,
            clampMode: shape.textureInfo?.base?.clampMode ?? 3,
            filterMode: shape.textureInfo?.base?.filterMode ?? 2,
            uvSet: shape.textureInfo?.base?.uvSet ?? 0,
            sourceTexture: textureFile?.normalizedFileName ?? null,
          };
          materials.push(material);
          primitives.push({
            id: primitiveId,
            group: ENVIRONMENT_MESH_GROUP,
            name: shape.name || primitiveId,
            componentIndex,
            componentId: componentLabel,
            componentSourcePackage: component.sourcePackage ?? sourcePackage,
            shapeBlockIndex: shape.blockIndex,
            shapeName: shape.name || null,
            materialId,
            material,
            textureId: texture?.id ?? null,
            texture,
            materialOnly,
            alpha,
            doubleSided: explicitDoubleSided,
            doubleSidedEvidence,
            uvSet: material.uvSet,
            uvFlipY: false,
            clampMode: material.clampMode,
            filterMode: material.filterMode,
            rawNifState,
            sourceSkinned: Boolean(shape.skinned),
            sourceVertexCount: shape.geometry.vertexCount,
            sourceTriangleCount: shape.geometry.triangleCount,
            vertexCount: built.vertexCount,
            triangleCount: built.triangleCount,
            ...(particleSnapshot ? { particleSnapshot } : {}),
            built,
          });
          sourceShapes.push({
            componentIndex,
            componentId: componentLabel,
            shapeBlockIndex: shape.blockIndex,
            name: shape.name || null,
            sourceVertices: shape.geometry.vertexCount,
            sourceTriangles: shape.geometry.triangleCount,
            outputVertices: built.vertexCount,
            outputTriangles: built.triangleCount,
            textureFile: texture?.fileName ?? null,
            materialColor,
            samplingMode: materialOnly ? 'material-color' : 'texture',
            ...(particleSnapshot ? { particleSnapshot } : {}),
          });
        }
      }
      componentResults.push({
        componentIndex,
        componentId: componentLabel,
        sourcePackage: component.sourcePackage ?? sourcePackage ?? null,
        entryName: component.entryName ?? null,
        outputPrimitiveCount: primitives.length - beforePrimitiveCount,
        sourceShapes: selectedLods.reduce(
          (total, lod) => total + lod.shapes.length,
          0,
        ),
        sourceBlocks: parsed.blockCount,
      });
    } catch (error) {
      primitives.length = snapshot.primitiveCount;
      materials.length = snapshot.materialCount;
      sourceShapes.length = snapshot.sourceShapeCount;
      textureDescriptors.clear();
      for (const [fileName, texture] of snapshot.textureDescriptors) {
        textureDescriptors.set(fileName, texture);
      }
      skippedVisibilityShapes = snapshot.skippedVisibilityShapes;
      for (const reason of Object.keys(skippedVisibilityReasons)) {
        skippedVisibilityReasons[reason] =
          snapshot.skippedVisibilityReasons[reason];
      }
      skippedUntexturedShapes = snapshot.skippedUntexturedShapes;
      skippedEmptyShapes = snapshot.skippedEmptyShapes;
      materialColoredShapes = snapshot.materialColoredShapes;
      sourceShapeCount = snapshot.sourceShapeCountTotal;
      sourceBlockCount = snapshot.sourceBlockCount;
      firstSourceNodeIndex = snapshot.firstSourceNodeIndex;
      firstSourceNodeName = snapshot.firstSourceNodeName;
      hasFirstSourceNode = snapshot.hasFirstSourceNode;
      failedComponents.push({
        componentIndex,
        componentId: componentLabel,
        sourcePackage: component.sourcePackage ?? sourcePackage ?? null,
        entryName: component.entryName ?? entryName ?? null,
        error: error instanceof Error ? error.message : String(error),
        code: error?.code ?? null,
      });
    }
  }

  if (primitives.length === 0) {
    const error = new Error(
      `环境资产 ${assetId} 没有可渲染三角形`,
    );
    error.code = 'ENVIRONMENT_MESH_EMPTY';
    error.failedComponents = failedComponents;
    throw error;
  }

  const sourceBounds = mergeBounds(
    primitives.map((primitive) => computeBounds(primitive.built.positions)),
  );
  let normalizationTranslation;
  if (normalizationPolicy === 'center-xz-bottom-y') {
    normalizationTranslation = [
      -(sourceBounds.min[0] + sourceBounds.max[0]) * 0.5,
      -sourceBounds.min[1],
      -(sourceBounds.min[2] + sourceBounds.max[2]) * 0.5,
    ];
  } else if (normalizationPolicy === 'preserve-xz-bottom-y') {
    normalizationTranslation = [0, -sourceBounds.min[1], 0];
  } else if (normalizationPolicy === 'preserve-origin') {
    normalizationTranslation = [0, 0, 0];
  } else {
    throw new RangeError(`不支持的环境网格归一化策略：${normalizationPolicy}`);
  }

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
  const sourceFootprintRadius = Math.hypot(
    bounds.size[0] * 0.5,
    bounds.size[2] * 0.5,
  );
  const computedFootprintRadius = sourceFootprintRadius * recommendedScale;
  const hasExplicitFootprintRadius =
    footprintRadius !== null
    && footprintRadius !== undefined
    && footprintRadius !== ''
    && Number.isFinite(Number(footprintRadius));
  const resolvedFootprintRadius = hasExplicitFootprintRadius
    ? Number(footprintRadius)
    : computedFootprintRadius;
  const rawNifStateSummary =
    summarizeEnvironmentRawNifPrimitives(primitives);

  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    rawNifStateSchema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    rawNifStateSummary,
    doubleSidedFieldPolicy: 'legacy-compat-projection-only-never-defaulted',
    id: assetId,
    assetId,
    characterId: assetId,
    category: ENVIRONMENT_MESH_CATEGORY,
    displayName,
    archetype: kind,
    recommendedScale,
    footprintRadius: roundedNumber(resolvedFootprintRadius, 3),
    footprintRadiusWorld: roundedNumber(resolvedFootprintRadius, 3),
    footprintRadiusSource: roundedNumber(sourceFootprintRadius, 3),
    variant: kind,
    defaultVariant: kind,
    defaultPreset: 'default',
    presets: [{
      id: 'default',
      lod: 0,
      visibleGroups: [ENVIRONMENT_MESH_GROUP],
      hiddenGroups: [],
    }],
    placementStatus: {
      source: 'client-tob-gob-tobjects-layout',
      assetOrigin: 'client-tobjects-original',
      collisionApplied: false,
    },
    source: {
      ...(sourceMetadata && typeof sourceMetadata === 'object' ? sourceMetadata : {}),
      kind,
      entryName: entryName ?? normalizedComponents[0]?.entryName ?? null,
      sourcePackage: sourcePackage ?? normalizedComponents[0]?.sourcePackage ?? null,
      components: componentResults,
      failedComponents,
      blockCount: sourceBlockCount,
      sourceShapes: sourceShapeCount,
      texturedShapes: primitives.filter((primitive) => primitive.texture).length,
      materialColoredShapes,
      renderVisibilityPolicy:
        'NiAVObject bit0 m_bAppCulled and collision-branch render heuristic only',
      collisionCandidatePolicy:
        'NiAVObject bits1-3 m_ePropagate; nocollision NiStringExtraData maps to propagate=4 in scene-collision extraction',
      skippedVisibilityShapes,
      skippedVisibilityReasons: { ...skippedVisibilityReasons },
      skippedUntexturedShapes,
      skippedEmptyShapes,
      rawNifStateAuthority: 'component-local-nif-property-blocks',
      rawNifStateMissingStencilPolicy: 'preserve-null-no-default',
      rawNifStateGpuApplication:
        'deferred-open-E182-R01-R02-R03-R04-R07-R08',
    },
    coordinateSystem: {
      source: 'nif-z-up-right-handed',
      target: 'webgl-y-up-right-handed',
      transform: '(x, y, z) -> (x, z, y)',
      determinant: -1,
      winding: 'reversed-to-compensate-reflection',
      clientUnitsPerWorldUnit: ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: ENVIRONMENT_WORLD_SCALE,
      normalization: {
        policy: normalizationPolicy,
        translation: normalizationTranslation.map(
          (value) => roundedNumber(value, 3),
        ),
      },
    },
    bounds,
    sourceBounds: roundedBounds(sourceBounds),
    lods: [{
      index: 0,
      near: null,
      far: null,
      sourceNodeIndex: firstSourceNodeIndex,
      sourceNodeName: firstSourceNodeName,
      sourceShapeCount: sourceShapeCount,
      primitiveCount: primitives.length,
      skippedVisibilityShapes,
      skippedVisibilityReasons: { ...skippedVisibilityReasons },
      skippedUntexturedShapes,
      skippedEmptyShapes,
      bounds,
      primitives,
    }],
    materials,
    textures,
    sourceShapes,
    summary: {
      sourceComponents: normalizedComponents.length,
      renderedComponents: componentResults.filter(
        (entry) => entry.outputPrimitiveCount > 0,
      ).length,
      failedComponents: failedComponents.length,
      sourceBlocks: sourceBlockCount,
      sourceShapes: sourceShapeCount,
      outputShapes: primitives.length,
      texturedShapes: primitives.filter((primitive) => primitive.texture).length,
      materialColoredShapes,
      rawNifState: rawNifStateSummary,
      materialColorTriangles: primitives
        .filter((primitive) => primitive.materialOnly)
        .reduce((total, primitive) => total + primitive.triangleCount, 0),
      skippedVisibilityShapes,
      skippedVisibilityReasons: { ...skippedVisibilityReasons },
      skippedUntexturedShapes,
      skippedEmptyShapes,
      textureCount: textures.length,
      recommendedScale,
      footprintRadius: roundedNumber(resolvedFootprintRadius, 3),
      footprintRadiusSource: roundedNumber(sourceFootprintRadius, 3),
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
      includeUntexturedMaterials
        ? '带贴图子网格使用客户端 PNG；可见且不位于 collision 分支、具有 NiMaterialProperty 的真实几何使用材质色渲染，缺失材质或解析失败 NIF 均显式记入来源元数据。'
        : '仅使用 NIF 贴图槽引用的客户端 PNG；无贴图可见子网格与解析失败 NIF 均显式跳过并记入来源元数据。',
      'NiAVObject flags 位 0x0001 为 m_bAppCulled，仅用于渲染可见性过滤；位 1–3 为 m_ePropagate，碰撞候选提取单独按 propagate=4（含 NiStringExtraData 的 nocollision 标记）跳过，不再把位 0 当作碰撞门控。',
      '原始客户端世界单位按已确认的 20:1 映射换算为服务端世界单位，不采用临时陈设推荐缩放。',
      normalizationPolicy === 'preserve-origin'
        ? '直接渲染的 TOB type2 建筑与 GOB 组合保留 NIF/group 源 pivot，不居中也不将最低点归零；世界平移直接使用源 elevation。'
        : normalizationPolicy === 'preserve-xz-bottom-y'
          ? '散布物与植被保留源 XZ 原点，仅将最低点归零到 Y=0，运行时再显式锚定地形。'
          : '单体模型在 WebGL 坐标下绕 XZ 居中并将最低点归零。',
      'TOB flags 非零记录保留在布局归档中并标记变换近似/未决；原始服务端 ObjectSpawn 仍独立归档，不与静态建筑混同。',
      '每个 primitive 在 rawNifState 中保留 component-local NIF 块号下的 NiStencilProperty/NiZBufferProperty 原字段；缺失 stencil 保持 null，不补默认 descriptor。当前 GPU cull/depth/stencil 路径未应用 raw 状态，E182-R01–R04、R07、R08 继续 open。',
    ],
  };
}
