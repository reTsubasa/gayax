export const NIF_VERSION_PREFIX = 'NetImmerse File Format, Version ';
export const NIF_SUPPORTED_VERSION = '4.2.1.0';
export const NIF_SUPPORTED_MAGIC = Object.freeze([0x00, 0x01, 0x02, 0x04]);
export const NIF_NULL_REF = -1;

export const NIF_OBSERVED_BLOCK_TYPES = Object.freeze([
  'NiAlphaProperty',
  'NiBillboardNode',
  'NiFlipController',
  'NiKeyframeController',
  'NiKeyframeData',
  'NiLODNode',
  'NiMaterialProperty',
  'NiNode',
  'NiParticleGrowFade',
  'NiParticleSystemController',
  'NiPixelData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
  'NiSkinData',
  'NiSkinInstance',
  'NiSkinPartition',
  'NiSourceTexture',
  'NiStencilProperty',
  'NiStringExtraData',
  'NiTexturingProperty',
  'NiTriShape',
  'NiTriShapeData',
  'NiVertexColorProperty',
  'NiZBufferProperty',
]);

export const NIF_MAGIC_BLOCK_TYPES = Object.freeze([
  'NiAlphaController',
  'NiAlphaProperty',
  'NiAutoNormalParticles',
  'NiAutoNormalParticlesData',
  'NiBillboardNode',
  'NiFlipController',
  'NiFloatData',
  'NiGeomMorpherController',
  'NiGravity',
  'NiKeyframeController',
  'NiKeyframeData',
  'NiMaterialColorController',
  'NiMaterialProperty',
  'NiMorphData',
  'NiNode',
  'NiPalette',
  'NiParticleGrowFade',
  'NiParticleMeshes',
  'NiParticleMeshesData',
  'NiParticleMeshModifier',
  'NiParticleRotation',
  'NiParticleSystemController',
  'NiPathController',
  'NiPixelData',
  'NiPointLight',
  'NiPosData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
  'NiSkinData',
  'NiSkinInstance',
  'NiSourceTexture',
  'NiStencilProperty',
  'NiStringExtraData',
  'NiTextureEffect',
  'NiTexturingProperty',
  'NiTriShape',
  'NiTriShapeData',
  'NiUVController',
  'NiUVData',
  'NiVertexColorProperty',
  'NiVisController',
  'NiVisData',
  'NiZBufferProperty',
]);

export const NIF_MAGIC_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiAlphaController',
  'NiAutoNormalParticles',
  'NiAutoNormalParticlesData',
  'NiFloatData',
  'NiGeomMorpherController',
  'NiGravity',
  'NiMaterialColorController',
  'NiMorphData',
  'NiPalette',
  'NiParticleMeshes',
  'NiParticleMeshesData',
  'NiParticleMeshModifier',
  'NiParticleRotation',
  'NiPathController',
  'NiPointLight',
  'NiPosData',
  'NiTextureEffect',
  'NiUVController',
  'NiUVData',
  'NiVisController',
  'NiVisData',
]);

export const NIF_MAGIC_PARSED_BLOCK_TYPES = Object.freeze([
  'NiAlphaController',
  'NiFlipController',
  'NiFloatData',
  'NiGeomMorpherController',
  'NiKeyframeController',
  'NiMaterialColorController',
  'NiMorphData',
  'NiPathController',
  'NiPosData',
  'NiUVController',
  'NiUVData',
  'NiVisController',
  'NiVisData',
]);

const OBSERVED_BLOCK_TYPE_SET = new Set(NIF_OBSERVED_BLOCK_TYPES);
const NODE_TYPES = new Set(['NiNode', 'NiLODNode', 'NiBillboardNode']);
const AV_OBJECT_TYPES = new Set([
  'NiAutoNormalParticles',
  'NiNode',
  'NiLODNode',
  'NiBillboardNode',
  'NiDirectionalLight',
  'NiParticleMeshes',
  'NiPointLight',
  'NiTriShape',
  'NiTriStrips',
  'NiRotatingParticles',
  'NiTextureEffect',
]);
const SHAPE_TYPES = new Set(['NiTriShape', 'NiTriStrips']);
const GEOMETRY_TYPES = new Set(['NiTriShapeData', 'NiTriStripsData']);

function isShapeBlock(block) {
  return SHAPE_TYPES.has(block.type)
    || (
      block.type === 'NiRotatingParticles'
      && block.parsed === true
      && Number.isInteger(block.dataRef)
    );
}

function geometryTypeForShape(block) {
  if (block.type === 'NiRotatingParticles') return 'NiRotatingParticlesData';
  return block.type === 'NiTriShape' ? 'NiTriShapeData' : 'NiTriStripsData';
}

const PROPERTY_TYPES = new Set([
  'NiAlphaProperty',
  'NiMaterialProperty',
  'NiShadeProperty',
  'NiStencilProperty',
  'NiTexturingProperty',
  'NiVertexColorProperty',
  'NiZBufferProperty',
]);

const TEXTURE_SLOT_COUNT_WITH_BUMP = 5;
const MAX_BOUNDING_VOLUME_DEPTH = 8;

export class NifError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NifError';
  }
}

function assertBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('NIF 输入必须是 Buffer');
  }
}

function ensureRange(buffer, offset, length, label) {
  if (
    !Number.isInteger(offset)
    || !Number.isInteger(length)
    || offset < 0
    || length < 0
    || offset + length > buffer.length
  ) {
    throw new NifError(`${label} 越界：offset=${offset}, length=${length}`);
  }
}

class NifBlockReader {
  constructor(buffer, start, end, blockIndex, blockType) {
    this.buffer = buffer;
    this.offset = start;
    this.end = end;
    this.blockIndex = blockIndex;
    this.blockType = blockType;
  }

  need(length, label) {
    if (!Number.isInteger(length) || length < 0) {
      throw new NifError(`块 #${this.blockIndex} ${this.blockType} ${label} 长度无效`);
    }
    if (this.offset + length > this.end) {
      throw new NifError(
        `块 #${this.blockIndex} ${this.blockType} 在 ${label} 处越过块边界`,
      );
    }
  }

  u8(label = 'uint8') {
    this.need(1, label);
    return this.buffer.readUInt8(this.offset++);
  }

  bool(label = 'bool') {
    const value = this.u8(label);
    if (value !== 0 && value !== 1) {
      throw new NifError(
        `块 #${this.blockIndex} ${this.blockType} ${label} 不是布尔值：${value}`,
      );
    }
    return value === 1;
  }

  u16(label = 'uint16') {
    this.need(2, label);
    const value = this.buffer.readUInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  i16(label = 'int16') {
    this.need(2, label);
    const value = this.buffer.readInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  u32(label = 'uint32') {
    this.need(4, label);
    const value = this.buffer.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  i32(label = 'int32') {
    this.need(4, label);
    const value = this.buffer.readInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  f32(label = 'float32') {
    this.need(4, label);
    const value = this.buffer.readFloatLE(this.offset);
    this.offset += 4;
    return value;
  }

  string(label = 'string') {
    const length = this.u32(`${label} 长度`);
    this.need(length, label);
    const value = this.buffer.toString('latin1', this.offset, this.offset + length);
    this.offset += length;
    return value;
  }

  vec2(label = 'vec2') {
    return [this.f32(`${label}.x`), this.f32(`${label}.y`)];
  }

  vec3(label = 'vec3') {
    return [
      this.f32(`${label}.x`),
      this.f32(`${label}.y`),
      this.f32(`${label}.z`),
    ];
  }

  color3(label = 'color3') {
    return this.vec3(label);
  }

  color4(label = 'color4') {
    return [
      this.f32(`${label}.r`),
      this.f32(`${label}.g`),
      this.f32(`${label}.b`),
      this.f32(`${label}.a`),
    ];
  }

  matrix33(label = 'matrix33') {
    return Array.from({ length: 9 }, (_, index) => this.f32(`${label}[${index}]`));
  }

  refs(count, label = 'refs') {
    const values = [];
    for (let index = 0; index < count; index += 1) {
      values.push(this.i32(`${label}[${index}]`));
    }
    return values;
  }

  expectEnd() {
    if (this.offset !== this.end) {
      throw new NifError(
        `块 #${this.blockIndex} ${this.blockType} 解析结束于 ${this.offset}，`
          + `块边界为 ${this.end}（差 ${this.end - this.offset} 字节）`,
      );
    }
  }
}

function assertFiniteArray(values, label) {
  for (let index = 0; index < values.length; index += 1) {
    if (!Number.isFinite(values[index])) {
      throw new NifError(`${label}[${index}] 不是有限浮点数`);
    }
  }
}

function parseBoundsVolume(reader, depth = 0, label = 'boundingVolume') {
  if (depth > MAX_BOUNDING_VOLUME_DEPTH) {
    throw new NifError(`块 #${reader.blockIndex} ${label} 递归层级过深`);
  }
  const collisionType = reader.u32(`${label}.collisionType`);
  if (collisionType === 0) {
    return {
      type: 'sphere',
      center: reader.vec3(`${label}.sphere.center`),
      radius: reader.f32(`${label}.sphere.radius`),
    };
  }
  if (collisionType === 1) {
    return {
      type: 'box',
      center: reader.vec3(`${label}.box.center`),
      axis: [
        reader.vec3(`${label}.box.axis[0]`),
        reader.vec3(`${label}.box.axis[1]`),
        reader.vec3(`${label}.box.axis[2]`),
      ],
      extent: reader.vec3(`${label}.box.extent`),
    };
  }
  if (collisionType === 2) {
    return {
      type: 'capsule',
      center: reader.vec3(`${label}.capsule.center`),
      origin: reader.vec3(`${label}.capsule.origin`),
      extent: reader.f32(`${label}.capsule.extent`),
      radius: reader.f32(`${label}.capsule.radius`),
    };
  }
  if (collisionType === 4) {
    const count = reader.u32(`${label}.union.count`);
    const volumes = Array.from(
      { length: count },
      (_, index) => parseBoundsVolume(reader, depth + 1, `${label}.union[${index}]`),
    );
    return { type: 'union', volumes };
  }
  if (collisionType === 5) {
    return {
      type: 'halfSpace',
      plane: [
        reader.vec3(`${label}.halfSpace.normal`),
        reader.f32(`${label}.halfSpace.constant`),
      ],
      center: reader.vec3(`${label}.halfSpace.center`),
    };
  }
  throw new NifError(
    `块 #${reader.blockIndex} ${reader.blockType} 含未知 bounding volume 类型 ${collisionType}`,
  );
}

function parseObjectNet(reader) {
  return {
    name: reader.string('name'),
    extraDataRef: reader.i32('extraDataRef'),
    controllerRef: reader.i32('controllerRef'),
  };
}

function parseAvObjectBase(reader) {
  const objectNet = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const translation = reader.vec3('translation');
  const rotation = reader.matrix33('rotation');
  const scale = reader.f32('scale');
  const velocity = reader.vec3('velocity');
  const propertyCount = reader.u32('propertyCount');
  assertPropertyCount(propertyCount, reader);
  const propertyRefs = reader.refs(propertyCount, 'properties');
  const hasBoundingVolume = reader.bool('hasBoundingVolume');
  const boundingVolume = hasBoundingVolume
    ? parseBoundsVolume(reader, 0, 'boundingVolume')
    : null;
  assertFiniteArray(translation, `块 #${reader.blockIndex} translation`);
  assertFiniteArray(rotation, `块 #${reader.blockIndex} rotation`);
  if (!Number.isFinite(scale)) {
    throw new NifError(`块 #${reader.blockIndex} scale 不是有限浮点数`);
  }
  assertFiniteArray(velocity, `块 #${reader.blockIndex} velocity`);
  return {
    ...objectNet,
    flags,
    translation,
    rotation,
    scale,
    velocity,
    propertyRefs,
    hasBoundingVolume,
    boundingVolume,
  };
}

function assertPropertyCount(count, reader) {
  if (count > 1024) {
    throw new NifError(`块 #${reader.blockIndex} 属性数量异常：${count}`);
  }
}

function parseNode(reader, blockType) {
  const base = parseAvObjectBase(reader);
  const childCount = reader.u32('childCount');
  if (childCount > 65536) {
    throw new NifError(`块 #${reader.blockIndex} 子节点数量异常：${childCount}`);
  }
  const children = reader.refs(childCount, 'children');
  const effectCount = reader.u32('effectCount');
  if (effectCount > 65536) {
    throw new NifError(`块 #${reader.blockIndex} effect 数量异常：${effectCount}`);
  }
  const effects = reader.refs(effectCount, 'effects');
  if (blockType !== 'NiLODNode') {
    return {
      ...base,
      children,
      effects,
    };
  }

  const switchIndex = reader.u32('lod.switchIndex');
  const lodCenter = reader.vec3('lod.center');
  const lodLevelCount = reader.u32('lod.levelCount');
  if (lodLevelCount > 1024) {
    throw new NifError(`块 #${reader.blockIndex} LOD 档位数量异常：${lodLevelCount}`);
  }
  const lodLevels = Array.from({ length: lodLevelCount }, (_, index) => {
    const near = reader.f32(`lod.levels[${index}].near`);
    const far = reader.f32(`lod.levels[${index}].far`);
    if (!Number.isFinite(near) || !Number.isFinite(far) || far < near) {
      throw new NifError(`块 #${reader.blockIndex} LOD 范围无效：${near}..${far}`);
    }
    return { near, far };
  });
  assertFiniteArray(lodCenter, `块 #${reader.blockIndex} lod.center`);
  return {
    ...base,
    children,
    effects,
    lod: {
      switchIndex,
      center: lodCenter,
      levels: lodLevels,
    },
  };
}

function parseTriShape(reader) {
  const base = parseAvObjectBase(reader);
  const dataRef = reader.i32('dataRef');
  const skinInstanceRef = reader.i32('skinInstanceRef');
  return {
    ...base,
    dataRef,
    skinInstanceRef,
  };
}

function parseTexDesc(reader, label) {
  return {
    sourceRef: reader.i32(`${label}.sourceRef`),
    clampMode: reader.u32(`${label}.clampMode`),
    filterMode: reader.u32(`${label}.filterMode`),
    uvSet: reader.u32(`${label}.uvSet`),
    ps2L: reader.i16(`${label}.ps2L`),
    ps2K: reader.i16(`${label}.ps2K`),
  };
}

function readOptionalTexDesc(reader, slot, options = {}) {
  const present = reader.bool(`${slot}.present`);
  if (!present) {
    return null;
  }
  const descriptor = parseTexDesc(reader, slot);
  if (options.bumpExtras) {
    descriptor.bumpLumaScale = reader.f32(`${slot}.lumaScale`);
    descriptor.bumpLumaOffset = reader.f32(`${slot}.lumaOffset`);
    descriptor.bumpMatrix = [
      reader.f32(`${slot}.matrix.m11`),
      reader.f32(`${slot}.matrix.m21`),
      reader.f32(`${slot}.matrix.m12`),
      reader.f32(`${slot}.matrix.m22`),
    ];
  }
  return { slot, ...descriptor };
}

function parseMaterialProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const ambient = reader.color3('ambient');
  const diffuse = reader.color3('diffuse');
  const specular = reader.color3('specular');
  const emissive = reader.color3('emissive');
  const glossiness = reader.f32('glossiness');
  const alpha = reader.f32('alpha');
  [
    ['ambient', ambient],
    ['diffuse', diffuse],
    ['specular', specular],
    ['emissive', emissive],
  ].forEach(([field, values]) => assertFiniteArray(
    values,
    `块 #${reader.blockIndex} material.${field}`,
  ));
  if (!Number.isFinite(glossiness) || !Number.isFinite(alpha)) {
    throw new NifError(`块 #${reader.blockIndex} material 含非有限浮点数`);
  }
  return {
    ...base,
    flags,
    ambient,
    diffuse,
    specular,
    emissive,
    glossiness,
    alpha,
  };
}

function parseShadeProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  return {
    ...base,
    flags,
    decoded: {
      smooth: (flags & 0x0001) !== 0,
    },
  };
}

function parseDirectionalLight(reader) {
  const base = parseAvObjectBase(reader);
  const dimmer = reader.f32('dimmer');
  const ambient = reader.color3('ambient');
  const diffuse = reader.color3('diffuse');
  const specular = reader.color3('specular');
  assertFiniteArray(ambient, `块 #${reader.blockIndex} light.ambient`);
  assertFiniteArray(diffuse, `块 #${reader.blockIndex} light.diffuse`);
  assertFiniteArray(specular, `块 #${reader.blockIndex} light.specular`);
  if (!Number.isFinite(dimmer) || dimmer < 0) {
    throw new NifError(`块 #${reader.blockIndex} light.dimmer 无效：${dimmer}`);
  }
  return {
    ...base,
    dimmer,
    ambient,
    diffuse,
    specular,
  };
}

function parsePalette(reader) {
  const hasAlpha = reader.u8('hasAlpha');
  const entryCount = reader.u32('entryCount');
  if (entryCount !== 16 && entryCount !== 256) {
    throw new NifError(
      `块 #${reader.blockIndex} NiPalette 条目数无效：${entryCount}`,
    );
  }
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    entries.push([
      reader.u8(`entries[${index}].r`),
      reader.u8(`entries[${index}].g`),
      reader.u8(`entries[${index}].b`),
      reader.u8(`entries[${index}].a`),
    ]);
  }
  return {
    hasAlpha,
    entryCount,
    entries,
  };
}

function parseTexturingProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const applyMode = reader.u32('applyMode');
  const textureCount = reader.u32('textureCount');
  const slots = [];
  slots.push(readOptionalTexDesc(reader, 'base'));
  slots.push(readOptionalTexDesc(reader, 'dark'));
  slots.push(readOptionalTexDesc(reader, 'detail'));
  slots.push(readOptionalTexDesc(reader, 'gloss'));
  slots.push(readOptionalTexDesc(reader, 'glow'));
  if (textureCount > TEXTURE_SLOT_COUNT_WITH_BUMP) {
    slots.push(readOptionalTexDesc(reader, 'bump', { bumpExtras: true }));
  }
  for (let decalIndex = 0; decalIndex < 4; decalIndex += 1) {
    if (textureCount > 6 + decalIndex) {
      slots.push(readOptionalTexDesc(reader, `decal${decalIndex}`));
    }
  }
  return {
    ...base,
    flags,
    applyMode,
    textureCount,
    slots: slots.filter(Boolean),
  };
}

function parseSourceTexture(reader) {
  const base = parseObjectNet(reader);
  const useExternal = reader.bool('useExternal');
  let useInternal = null;
  let pixelDataRef = NIF_NULL_REF;
  if (!useExternal) {
    useInternal = reader.bool('useInternal');
  }
  const sourceFileName = useExternal ? reader.string('fileName') : null;
  if (!useExternal && useInternal) {
    pixelDataRef = reader.i32('pixelDataRef');
  }
  const formatPrefs = {
    pixelLayout: reader.u32('formatPrefs.pixelLayout'),
    useMipmaps: reader.u32('formatPrefs.useMipmaps'),
    alphaFormat: reader.u32('formatPrefs.alphaFormat'),
  };
  const isStatic = reader.bool('isStatic');
  return {
    ...base,
    useExternal,
    useInternal,
    sourceFileName,
    pixelDataRef,
    formatPrefs,
    isStatic,
  };
}

function parseAlphaProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const threshold = reader.u8('threshold');
  return {
    ...base,
    flags,
    threshold,
    decoded: {
      blend: (flags & 0x0001) !== 0,
      sourceBlend: (flags >> 1) & 0x000f,
      destinationBlend: (flags >> 5) & 0x000f,
      test: (flags & 0x0200) !== 0,
      testFunction: (flags >> 10) & 0x0007,
      noSorter: (flags & 0x2000) !== 0,
    },
  };
}

function parseStencilProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const enabled = reader.bool('stencilEnabled');
  const testFunction = reader.u32('testFunction');
  const reference = reader.u32('reference');
  const mask = reader.u32('mask');
  const failAction = reader.u32('failAction');
  const zFailAction = reader.u32('zFailAction');
  const passAction = reader.u32('passAction');
  const drawMode = reader.u32('drawMode');
  return {
    ...base,
    flags,
    enabled,
    testFunction,
    reference,
    mask,
    failAction,
    zFailAction,
    passAction,
    drawMode,
    doubleSided: drawMode === 3,
  };
}

function parseZBufferProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const functionCode = reader.u32('function');
  return {
    ...base,
    flags,
    function: functionCode,
    decoded: {
      test: (flags & 0x0001) !== 0,
      write: (flags & 0x0002) !== 0,
      inlineFunction: (flags >> 2) & 0x0007,
    },
  };
}

function parseVertexColorProperty(reader) {
  const base = parseObjectNet(reader);
  const flags = reader.u16('flags');
  const vertexMode = reader.u32('vertexMode');
  const lightingMode = reader.u32('lightingMode');
  return {
    ...base,
    flags,
    vertexMode,
    lightingMode,
  };
}

function parseStringExtraData(reader) {
  const nextExtraDataRef = reader.i32('nextExtraDataRef');
  const declaredBytes = reader.u32('numBytes');
  const payloadStart = reader.offset;
  const value = reader.string('stringData');
  const consumed = reader.offset - payloadStart;
  if (consumed !== declaredBytes) {
    throw new NifError(
      `块 #${reader.blockIndex} NiStringExtraData 声明 ${declaredBytes} 字节，`
        + `字符串实际占 ${consumed} 字节`,
    );
  }
  return {
    nextExtraDataRef,
    stringData: value,
  };
}

function parseTriGeometryHead(reader) {
  const vertexCount = reader.u16('vertexCount');
  const hasVertices = reader.bool('hasVertices');
  const positions = new Float32Array(vertexCount * 3);
  let invalidPositionFloatCount = 0;
  const invalidPositionVertexIndices = [];
  if (hasVertices) {
    reader.need(vertexCount * 12, 'vertices');
    for (let index = 0; index < vertexCount * 3; index += 1) {
      positions[index] = reader.f32(`vertices[${index}]`);
      if (!Number.isFinite(positions[index])) {
        invalidPositionFloatCount += 1;
      }
    }
    for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex += 1) {
      const offset = vertexIndex * 3;
      if (
        !Number.isFinite(positions[offset])
        || !Number.isFinite(positions[offset + 1])
        || !Number.isFinite(positions[offset + 2])
      ) {
        invalidPositionVertexIndices.push(vertexIndex);
      }
    }
  }

  const hasNormals = reader.bool('hasNormals');
  const normals = new Float32Array(hasNormals ? vertexCount * 3 : 0);
  let invalidNormalFloatCount = 0;
  if (hasNormals) {
    reader.need(vertexCount * 12, 'normals');
    for (let index = 0; index < vertexCount * 3; index += 1) {
      normals[index] = reader.f32(`normals[${index}]`);
      if (!Number.isFinite(normals[index])) {
        invalidNormalFloatCount += 1;
      }
    }
  }

  const boundingSphereCenter = reader.vec3('boundingSphere.center');
  const boundingSphereRadius = reader.f32('boundingSphere.radius');
  const boundingSphereValid = (
    boundingSphereCenter.every(Number.isFinite)
    && Number.isFinite(boundingSphereRadius)
    && boundingSphereRadius >= 0
  );
  const boundingSphere = {
    valid: boundingSphereValid,
    center: boundingSphereCenter.map((value) => (Number.isFinite(value) ? value : null)),
    radius: Number.isFinite(boundingSphereRadius) ? boundingSphereRadius : null,
  };

  const hasVertexColors = reader.bool('hasVertexColors');
  let vertexColors = null;
  let invalidVertexColorFloatCount = 0;
  if (hasVertexColors) {
    const colors = new Float32Array(vertexCount * 4);
    for (let index = 0; index < vertexCount * 4; index += 1) {
      colors[index] = reader.f32(`vertexColors[${index}]`);
      if (!Number.isFinite(colors[index])) {
        invalidVertexColorFloatCount += 1;
      }
    }
    vertexColors = colors;
  }

  const dataFlags = reader.u16('dataFlags');
  const uvSetCount = dataFlags & 0x003f;
  const uvSets = [];
  let invalidUvFloatCount = 0;
  for (let uvSetIndex = 0; uvSetIndex < uvSetCount; uvSetIndex += 1) {
    const uvs = new Float32Array(vertexCount * 2);
    for (let index = 0; index < vertexCount * 2; index += 1) {
      uvs[index] = reader.f32(`uvSets[${uvSetIndex}][${index}]`);
      if (!Number.isFinite(uvs[index])) {
        invalidUvFloatCount += 1;
      }
    }
    uvSets.push(uvs);
  }

  return {
    vertexCount,
    hasVertices,
    positions,
    invalidPositionFloatCount,
    invalidPositionVertexIndices,
    hasNormals,
    normals,
    invalidNormalFloatCount,
    boundingSphere,
    hasVertexColors,
    vertexColors,
    invalidVertexColorFloatCount,
    dataFlags,
    uvSetCount,
    uvSets,
    invalidUvFloatCount,
  };
}

function parseTriShapeData(reader) {
  const geometry = parseTriGeometryHead(reader);
  const { vertexCount } = geometry;
  const triangleCount = reader.u16('triangleCount');
  const trianglePointCount = reader.u32('trianglePointCount');
  if (trianglePointCount !== triangleCount * 3) {
    throw new NifError(
      `块 #${reader.blockIndex} trianglePointCount=${trianglePointCount}，`
        + `应为 ${triangleCount * 3}`,
    );
  }
  const indices = new Uint16Array(trianglePointCount);
  for (let index = 0; index < trianglePointCount; index += 1) {
    indices[index] = reader.u16(`triangles[${index}]`);
    if (indices[index] >= vertexCount) {
      throw new NifError(
        `块 #${reader.blockIndex} 三角索引越界：${indices[index]} >= ${vertexCount}`,
      );
    }
  }

  const matchGroupCount = reader.u16('matchGroupCount');
  const matchGroups = [];
  let matchGroupIndexIssueCount = 0;
  let matchGroupMaximumIndex = -1;
  for (let groupIndex = 0; groupIndex < matchGroupCount; groupIndex += 1) {
    const memberCount = reader.u16(`matchGroups[${groupIndex}].count`);
    const indicesForGroup = [];
    for (let memberIndex = 0; memberIndex < memberCount; memberIndex += 1) {
      const vertexIndex = reader.u16(
        `matchGroups[${groupIndex}][${memberIndex}]`,
      );
      indicesForGroup.push(vertexIndex);
      matchGroupMaximumIndex = Math.max(matchGroupMaximumIndex, vertexIndex);
      if (vertexIndex >= vertexCount) {
        matchGroupIndexIssueCount += 1;
      }
    }
    matchGroups.push(indicesForGroup);
  }

  return {
    ...geometry,
    triangleCount,
    trianglePointCount,
    indices,
    matchGroupCount,
    matchGroups,
    matchGroupIndexIssueCount,
    matchGroupMaximumIndex,
  };
}

function parseRotatingParticlesData(reader) {
  const geometry = parseTriGeometryHead(reader);
  const { vertexCount } = geometry;
  const particleRadius = reader.f32('particleRadius');
  if (!Number.isFinite(particleRadius) || particleRadius < 0) {
    throw new NifError(
      `块 #${reader.blockIndex} NiRotatingParticlesData particleRadius 无效：${particleRadius}`,
    );
  }
  const activeParticleCount = reader.u16('activeParticleCount');
  if (activeParticleCount > vertexCount) {
    throw new NifError(
      `块 #${reader.blockIndex} activeParticleCount=${activeParticleCount}，`
        + `超过粒子槽位 ${vertexCount}`,
    );
  }
  const hasParticleSizes = reader.bool('hasParticleSizes');
  const sizes = new Float32Array(hasParticleSizes ? vertexCount : 0);
  if (hasParticleSizes) {
    for (let index = 0; index < vertexCount; index += 1) {
      sizes[index] = reader.f32(`particleSizes[${index}]`);
    }
    assertFiniteArray(sizes, `块 #${reader.blockIndex} particleSizes`);
  }
  const hasParticleRotations = reader.bool('hasParticleRotations');
  const rotations = new Float32Array(hasParticleRotations ? vertexCount * 4 : 0);
  if (hasParticleRotations) {
    for (let index = 0; index < vertexCount * 4; index += 1) {
      rotations[index] = reader.f32(`particleRotations[${index}]`);
    }
    assertFiniteArray(rotations, `块 #${reader.blockIndex} particleRotations`);
  }
  return {
    ...geometry,
    triangleCount: 0,
    trianglePointCount: 0,
    indices: new Uint16Array(0),
    matchGroupCount: 0,
    matchGroups: [],
    matchGroupIndexIssueCount: 0,
    matchGroupMaximumIndex: -1,
    particleSystem: {
      kind: 'rotating-particles',
      particleRadius,
      activeParticleCount,
      hasParticleSizes,
      sizes,
      hasParticleRotations,
      rotations,
    },
  };
}

function parseTriStripsData(reader) {
  const geometry = parseTriGeometryHead(reader);
  const { vertexCount } = geometry;
  const triangleCount = reader.u16('triangleCount');
  const stripCount = reader.u16('stripCount');
  const stripLengths = [];
  let stripPointCount = 0;
  let expectedTriangleCount = 0;
  for (let stripIndex = 0; stripIndex < stripCount; stripIndex += 1) {
    const stripLength = reader.u16(`stripLengths[${stripIndex}]`);
    stripLengths.push(stripLength);
    stripPointCount += stripLength;
    expectedTriangleCount += Math.max(0, stripLength - 2);
  }
  if (expectedTriangleCount !== triangleCount) {
    throw new NifError(
      `块 #${reader.blockIndex} NiTriStripsData 三角形数 ${triangleCount} `,
      + `与条带展开数 ${expectedTriangleCount} 不一致`,
    );
  }
  reader.need(stripPointCount * 2, 'stripIndices');
  const stripIndices = new Uint16Array(stripPointCount);
  for (let index = 0; index < stripPointCount; index += 1) {
    const vertexIndex = reader.u16(`stripIndices[${index}]`);
    if (vertexIndex >= vertexCount) {
      throw new NifError(
        `块 #${reader.blockIndex} 条带索引越界：${vertexIndex} >= ${vertexCount}`,
      );
    }
    stripIndices[index] = vertexIndex;
  }
  const trianglePointCount = triangleCount * 3;
  const indices = new Uint16Array(trianglePointCount);
  let outputOffset = 0;
  let stripOffset = 0;
  for (const stripLength of stripLengths) {
    for (let index = 0; index + 2 < stripLength; index += 1) {
      const a = stripIndices[stripOffset + index];
      const b = stripIndices[stripOffset + index + 1];
      const c = stripIndices[stripOffset + index + 2];
      if ((index & 1) === 0) {
        indices[outputOffset] = a;
        indices[outputOffset + 1] = b;
        indices[outputOffset + 2] = c;
      } else {
        indices[outputOffset] = a;
        indices[outputOffset + 1] = c;
        indices[outputOffset + 2] = b;
      }
      outputOffset += 3;
    }
    stripOffset += stripLength;
  }
  return {
    ...geometry,
    triangleCount,
    trianglePointCount,
    indices,
    stripCount,
    stripLengths,
    stripPointCount,
  };
}

function parseUvController(reader) {
  const nextControllerRef = reader.i32('nextControllerRef');
  const flags = reader.u16('flags');
  const frequency = reader.f32('frequency');
  const phase = reader.f32('phase');
  const startTime = reader.f32('startTime');
  const endTime = reader.f32('endTime');
  const targetRef = reader.i32('targetRef');
  const uvFlags = reader.u16('uvFlags');
  const dataRef = reader.i32('dataRef');
  if (
    !Number.isFinite(frequency)
    || !Number.isFinite(phase)
    || !Number.isFinite(startTime)
    || !Number.isFinite(endTime)
  ) {
    throw new NifError(`块 #${reader.blockIndex} NiUVController 含非有限浮点数`);
  }
  return {
    nextControllerRef,
    flags,
    frequency,
    phase,
    startTime,
    endTime,
    targetRef,
    uvFlags,
    dataRef,
  };
}

function parseTimeControllerHeader(reader) {
  const nextControllerRef = reader.i32('nextControllerRef');
  const flags = reader.u16('flags');
  const frequency = reader.f32('frequency');
  const phase = reader.f32('phase');
  const startTime = reader.f32('startTime');
  const endTime = reader.f32('endTime');
  const targetRef = reader.i32('targetRef');
  if (
    !Number.isFinite(frequency)
    || !Number.isFinite(phase)
    || !Number.isFinite(startTime)
    || !Number.isFinite(endTime)
  ) {
    throw new NifError(
      `块 #${reader.blockIndex} ${reader.blockType} 含非有限控制时间`,
    );
  }
  return {
    nextControllerRef,
    flags,
    frequency,
    phase,
    startTime,
    endTime,
    targetRef,
  };
}

function parseDataController(reader) {
  const header = parseTimeControllerHeader(reader);
  const dataRef = reader.i32('dataRef');
  return { ...header, dataRef };
}

function parseGeomMorpherController(reader) {
  const header = parseTimeControllerHeader(reader);
  const dataRef = reader.i32('dataRef');
  const alwaysUpdate = reader.bool('alwaysUpdate');
  return { ...header, dataRef, alwaysUpdate };
}

function parseFlipController(reader) {
  const header = parseTimeControllerHeader(reader);
  const textureSlot = reader.u32('textureSlot');
  const unknownInt = reader.u32('unknownInt');
  const delta = reader.f32('delta');
  const sourceCount = reader.u32('sourceCount');
  if (sourceCount > 4096) {
    throw new NifError(
      `块 #${reader.blockIndex} FlipController 纹理帧数量异常：${sourceCount}`,
    );
  }
  const textureRefs = reader.refs(sourceCount, 'textureRefs');
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new NifError(
      `块 #${reader.blockIndex} FlipController delta 无效：${delta}`,
    );
  }
  return {
    ...header,
    textureSlot,
    unknownInt,
    delta,
    sourceCount,
    textureRefs,
  };
}

function parsePathController(reader) {
  const header = parseTimeControllerHeader(reader);
  const bankDirection = reader.i32('bankDirection');
  const maxBankAngle = reader.f32('maxBankAngle');
  const smoothing = reader.f32('smoothing');
  const followAxis = reader.i16('followAxis');
  const pathDataRef = reader.i32('pathDataRef');
  const percentDataRef = reader.i32('percentDataRef');
  if (!Number.isFinite(maxBankAngle) || !Number.isFinite(smoothing)) {
    throw new NifError(
      `块 #${reader.blockIndex} PathController 含非有限浮点数`,
    );
  }
  return {
    ...header,
    bankDirection,
    maxBankAngle,
    smoothing,
    followAxis,
    pathDataRef,
    percentDataRef,
  };
}

function parseFloatData(reader) {
  const keyCount = reader.u32('keyCount');
  if (keyCount > 1_000_000) {
    throw new NifError(`块 #${reader.blockIndex} 浮点关键帧数量异常：${keyCount}`);
  }
  const interpolation = reader.u32('interpolation');
  if (keyCount === 0) {
    return {
      keyCount: 0,
      interpolation,
      interpolationKind: 'empty',
      keys: [],
    };
  }
  if (![0, 1, 2, 3, 5].includes(interpolation)) {
    throw new NifError(
      `块 #${reader.blockIndex} 浮点关键帧插值类型无效：${interpolation}`,
    );
  }
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`keys[${index}].time`),
      value: reader.f32(`keys[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.f32(`keys[${index}].forward`);
      key.backward = reader.f32(`keys[${index}].backward`);
    } else if (interpolation === 3) {
      key.tensionBiasContinuity = [
        reader.f32(`keys[${index}].tension`),
        reader.f32(`keys[${index}].bias`),
        reader.f32(`keys[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return {
    keyCount,
    interpolation,
    interpolationKind: interpolation === 2 ? 'quadratic' : `type-${interpolation}`,
    keys,
  };
}

function parsePosData(reader) {
  const keyCount = reader.u32('keyCount');
  if (keyCount > 1_000_000) {
    throw new NifError(`块 #${reader.blockIndex} 位置关键帧数量异常：${keyCount}`);
  }
  const interpolation = reader.u32('interpolation');
  if (keyCount === 0) {
    return {
      keyCount: 0,
      interpolation,
      interpolationKind: 'empty',
      keys: [],
    };
  }
  if (![0, 1, 2, 3, 5].includes(interpolation)) {
    throw new NifError(
      `块 #${reader.blockIndex} 位置关键帧插值类型无效：${interpolation}`,
    );
  }
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`keys[${index}].time`),
      value: reader.vec3(`keys[${index}].value`),
    };
    if (interpolation === 2) {
      key.forward = reader.vec3(`keys[${index}].forward`);
      key.backward = reader.vec3(`keys[${index}].backward`);
    } else if (interpolation === 3) {
      key.tensionBiasContinuity = [
        reader.f32(`keys[${index}].tension`),
        reader.f32(`keys[${index}].bias`),
        reader.f32(`keys[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return {
    keyCount,
    interpolation,
    interpolationKind: interpolation === 2 ? 'quadratic' : `type-${interpolation}`,
    keys,
  };
}

function parseVisData(reader) {
  const keyCount = reader.u32('keyCount');
  if (keyCount > 4096) {
    throw new NifError(`块 #${reader.blockIndex} 可见性关键帧数量异常：${keyCount}`);
  }
  const keys = Array.from({ length: keyCount }, (_, index) => ({
    time: reader.f32(`keys[${index}].time`),
    visible: reader.bool(`keys[${index}].visible`),
  }));
  return { keyCount, keys };
}

function parseMorphData(reader) {
  const morphCount = reader.u32('morphCount');
  const vertexCount = reader.u32('vertexCount');
  const relativeTargets = reader.bool('relativeTargets');
  if (morphCount > 4096 || vertexCount > 100_000) {
    throw new NifError(
      `块 #${reader.blockIndex} 变形数据规模异常：${morphCount}/${vertexCount}`,
    );
  }
  const morphs = [];
  for (let morphIndex = 0; morphIndex < morphCount; morphIndex += 1) {
    const keyCount = reader.u32(`morphs[${morphIndex}].keyCount`);
    const interpolation = reader.u32(`morphs[${morphIndex}].interpolation`);
    if (keyCount > 4096) {
      throw new NifError(
        `块 #${reader.blockIndex} 变形关键帧数量异常：${keyCount}`,
      );
    }
    if (keyCount > 0 && ![0, 1, 2, 3, 5].includes(interpolation)) {
      throw new NifError(
        `块 #${reader.blockIndex} 变形插值类型无效：${interpolation}`,
      );
    }
    const keys = [];
    for (let keyIndex = 0; keyIndex < keyCount; keyIndex += 1) {
      const key = {
        time: reader.f32(`morphs[${morphIndex}].keys[${keyIndex}].time`),
        value: reader.f32(`morphs[${morphIndex}].keys[${keyIndex}].value`),
      };
      if (interpolation === 2) {
        key.forward = reader.f32(
          `morphs[${morphIndex}].keys[${keyIndex}].forward`,
        );
        key.backward = reader.f32(
          `morphs[${morphIndex}].keys[${keyIndex}].backward`,
        );
      } else if (interpolation === 3) {
        key.tensionBiasContinuity = [
          reader.f32(`morphs[${morphIndex}].keys[${keyIndex}].tension`),
          reader.f32(`morphs[${morphIndex}].keys[${keyIndex}].bias`),
          reader.f32(`morphs[${morphIndex}].keys[${keyIndex}].continuity`),
        ];
      }
      keys.push(key);
    }
    const vertices = Array.from({ length: vertexCount }, (_, vertexIndex) => (
      reader.vec3(`morphs[${morphIndex}].vertices[${vertexIndex}]`)
    ));
    morphs.push({
      keyCount,
      interpolation,
      keys,
      vertexCount,
      vertices,
    });
  }
  return {
    morphCount,
    vertexCount,
    relativeTargets,
    totalKeyCount: morphs.reduce((sum, morph) => sum + morph.keyCount, 0),
    morphs,
  };
}

function parseUvData(reader) {
  const keyGroups = [];
  let totalKeyCount = 0;
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const numKeys = reader.u32(`keyGroups[${groupIndex}].numKeys`);
    if (numKeys > 4096) {
      throw new NifError(
        `块 #${reader.blockIndex} UV 关键帧数量异常：${numKeys}`,
      );
    }
    if (numKeys === 0) {
      keyGroups.push({
        index: groupIndex,
        numKeys: 0,
        interpolation: null,
        values: [],
      });
      continue;
    }
    const interpolation = reader.u32(`keyGroups[${groupIndex}].interpolation`);
    if (![0, 1, 2, 3, 5].includes(interpolation)) {
      throw new NifError(
        `块 #${reader.blockIndex} UV 关键帧插值类型无效：${interpolation}`,
      );
    }
    const values = Array.from({ length: numKeys }, (_, keyIndex) => {
      const label = `keyGroups[${groupIndex}].keys[${keyIndex}]`;
      const key = [
        reader.f32(`${label}[0]`),
        reader.f32(`${label}[1]`),
      ];
      if (interpolation === 2) {
        key.push(
          reader.f32(`${label}[2]`),
          reader.f32(`${label}[3]`),
        );
      } else if (interpolation === 3) {
        key.push(
          reader.f32(`${label}[2]`),
          reader.f32(`${label}[3]`),
          reader.f32(`${label}[4]`),
        );
      }
      assertFiniteArray(
        key,
        `块 #${reader.blockIndex} keyGroups[${groupIndex}].keys[${keyIndex}]`,
      );
      return key;
    });
    totalKeyCount += numKeys;
    keyGroups.push({
      index: groupIndex,
      numKeys,
      interpolation,
      interpolationKind: interpolation === 1
        ? 'linear'
        : interpolation === 2
          ? 'quadratic'
          : interpolation === 3
            ? 'tbc'
            : `type-${interpolation}`,
      values,
    });
  }
  return {
    keyGroupCount: keyGroups.length,
    nonEmptyKeyGroupCount: keyGroups.filter((group) => group.numKeys > 0).length,
    totalKeyCount,
    keyGroups,
  };
}

function parseSkinInstance(reader) {
  const dataRef = reader.i32('dataRef');
  const skeletonRootRef = reader.i32('skeletonRootRef');
  const boneCount = reader.u32('boneCount');
  if (boneCount > 4096) {
    throw new NifError(`块 #${reader.blockIndex} 骨骼数量异常：${boneCount}`);
  }
  const boneRefs = reader.refs(boneCount, 'bones');
  return {
    dataRef,
    skeletonRootRef,
    boneRefs,
  };
}

function parseSkinData(reader) {
  const rotation = reader.matrix33('skinTransform.rotation');
  const translation = reader.vec3('skinTransform.translation');
  const scale = reader.f32('skinTransform.scale');
  const boneCount = reader.u32('boneCount');
  if (boneCount > 4096) {
    throw new NifError(`块 #${reader.blockIndex} 骨骼数据数量异常：${boneCount}`);
  }
  const partitionRef = reader.i32('partitionRef');
  const hasVertexWeights = reader.bool('hasVertexWeights');
  assertFiniteArray(rotation, `块 #${reader.blockIndex} skinTransform.rotation`);
  assertFiniteArray(translation, `块 #${reader.blockIndex} skinTransform.translation`);
  if (!Number.isFinite(scale)) {
    throw new NifError(`块 #${reader.blockIndex} skinTransform.scale 无效`);
  }
  const bones = [];
  for (let boneIndex = 0; boneIndex < boneCount; boneIndex += 1) {
    const boneRotation = reader.matrix33(`bones[${boneIndex}].rotation`);
    const boneTranslation = reader.vec3(`bones[${boneIndex}].translation`);
    const boneScale = reader.f32(`bones[${boneIndex}].scale`);
    const boundCenter = reader.vec3(`bones[${boneIndex}].bound.center`);
    const boundRadius = reader.f32(`bones[${boneIndex}].bound.radius`);
    const vertexCount = reader.u16(`bones[${boneIndex}].vertexCount`);
    let weightCount = 0;
    let minimumWeight = Number.POSITIVE_INFINITY;
    let maximumWeight = Number.NEGATIVE_INFINITY;
    const weights = [];
    if (hasVertexWeights) {
      weightCount = vertexCount;
      for (let weightIndex = 0; weightIndex < vertexCount; weightIndex += 1) {
        const vertexIndex = reader.u16(`bones[${boneIndex}].weights[${weightIndex}].index`);
        const weight = reader.f32(`bones[${boneIndex}].weights[${weightIndex}].weight`);
        if (vertexIndex > 65535) {
          throw new NifError(`块 #${reader.blockIndex} 蒙皮顶点索引无效`);
        }
        if (!Number.isFinite(weight) || weight < 0 || weight > 1.001) {
          throw new NifError(`块 #${reader.blockIndex} 蒙皮权重无效：${weight}`);
        }
        minimumWeight = Math.min(minimumWeight, weight);
        maximumWeight = Math.max(maximumWeight, weight);
        weights.push({ vertexIndex, weight });
      }
    }
    assertFiniteArray(boneRotation, `块 #${reader.blockIndex} bones[${boneIndex}].rotation`);
    assertFiniteArray(boneTranslation, `块 #${reader.blockIndex} bones[${boneIndex}].translation`);
    assertFiniteArray(boundCenter, `块 #${reader.blockIndex} bones[${boneIndex}].bound.center`);
    if (
      !Number.isFinite(boneScale)
      || !Number.isFinite(boundRadius)
      || boundRadius < 0
    ) {
      throw new NifError(`块 #${reader.blockIndex} bones[${boneIndex}] 变换或包围球无效`);
    }
    bones.push({
      rotation: boneRotation,
      translation: boneTranslation,
      scale: boneScale,
      bound: { center: boundCenter, radius: boundRadius },
      vertexCount,
      weightCount,
      weights,
      minimumWeight: weightCount ? minimumWeight : null,
      maximumWeight: weightCount ? maximumWeight : null,
    });
  }
  return {
    transform: { rotation, translation, scale },
    partitionRef,
    hasVertexWeights,
    bones,
  };
}

const BLOCK_PARSERS = new Map([
  ['NiNode', (reader) => parseNode(reader, 'NiNode')],
  ['NiBillboardNode', (reader) => parseNode(reader, 'NiBillboardNode')],
  ['NiLODNode', (reader) => parseNode(reader, 'NiLODNode')],
  ['NiTriShape', parseTriShape],
  ['NiTriStrips', parseTriShape],
  ['NiTriShapeData', parseTriShapeData],
  ['NiTriStripsData', parseTriStripsData],
  ['NiMaterialProperty', parseMaterialProperty],
  ['NiTexturingProperty', parseTexturingProperty],
  ['NiSourceTexture', parseSourceTexture],
  ['NiAlphaProperty', parseAlphaProperty],
  ['NiStencilProperty', parseStencilProperty],
  ['NiZBufferProperty', parseZBufferProperty],
  ['NiVertexColorProperty', parseVertexColorProperty],
  ['NiStringExtraData', parseStringExtraData],
  ['NiSkinInstance', parseSkinInstance],
  ['NiSkinData', parseSkinData],
]);

const EXTRA_BLOCK_PARSERS = new Map([
  ['NiAlphaController', parseDataController],
  ['NiDirectionalLight', parseDirectionalLight],
  ['NiFlipController', parseFlipController],
  ['NiFloatData', parseFloatData],
  ['NiGeomMorpherController', parseGeomMorpherController],
  ['NiKeyframeController', parseDataController],
  ['NiMaterialColorController', parseDataController],
  ['NiMorphData', parseMorphData],
  ['NiPalette', parsePalette],
  ['NiPathController', parsePathController],
  ['NiPosData', parsePosData],
  ['NiShadeProperty', parseShadeProperty],
  ['NiUVController', parseUvController],
  ['NiUVData', parseUvData],
  ['NiVisController', parseDataController],
  ['NiVisData', parseVisData],
  ['NiRotatingParticles', parseTriShape],
  ['NiRotatingParticlesData', parseRotatingParticlesData],
]);

function parseHeader(buffer) {
  assertBuffer(buffer);
  const lineEnd = buffer.indexOf(0x0a, 0);
  if (lineEnd < 0 || lineEnd > 80) {
    throw new NifError('NIF 文件头缺少版本换行符');
  }
  const headerLine = buffer.toString('latin1', 0, lineEnd);
  if (!headerLine.startsWith(NIF_VERSION_PREFIX)) {
    throw new NifError(`NIF 文件头前缀无效：${headerLine.slice(0, 48)}`);
  }
  const version = headerLine.slice(NIF_VERSION_PREFIX.length);
  if (version !== NIF_SUPPORTED_VERSION) {
    throw new NifError(`不支持的 NIF 版本：${version}（仅支持 ${NIF_SUPPORTED_VERSION}）`);
  }
  const countOffset = lineEnd + 1 + NIF_SUPPORTED_MAGIC.length;
  ensureRange(buffer, lineEnd + 1, NIF_SUPPORTED_MAGIC.length + 4, 'NIF 版本魔数与块数');
  for (let index = 0; index < NIF_SUPPORTED_MAGIC.length; index += 1) {
    if (buffer[lineEnd + 1 + index] !== NIF_SUPPORTED_MAGIC[index]) {
      throw new NifError('NIF 版本魔数不匹配 00 01 02 04');
    }
  }
  const declaredBlockCount = buffer.readUInt32LE(countOffset);
  if (declaredBlockCount < 1 || declaredBlockCount > 1_000_000) {
    throw new NifError(`NIF 块数量无效：${declaredBlockCount}`);
  }
  return {
    version,
    versionHex: '0x04020100',
    headerLine,
    magic: [...NIF_SUPPORTED_MAGIC],
    declaredBlockCount,
    dataOffset: countOffset + 4,
  };
}

function scanBlockTable(
  buffer,
  dataOffset,
  declaredBlockCount,
  observedBlockTypes = OBSERVED_BLOCK_TYPE_SET,
) {
  const hits = new Map();
  let searchFrom = dataOffset;
  while (searchFrom < buffer.length - 1) {
    const niIndex = buffer.indexOf('Ni', searchFrom);
    if (niIndex < 0) {
      break;
    }
    searchFrom = niIndex + 2;
    const blockOffset = niIndex - 4;
    if (blockOffset < dataOffset) {
      continue;
    }
    const typeLength = buffer.readUInt32LE(blockOffset);
    if (typeLength < 4 || typeLength > 64 || niIndex + typeLength > buffer.length) {
      continue;
    }
    const type = buffer.toString('latin1', niIndex, niIndex + typeLength);
    if (observedBlockTypes.has(type)) {
      hits.set(blockOffset, type);
    }
  }

  const ordered = [...hits.entries()].sort(([left], [right]) => left - right);
  if (ordered.length !== declaredBlockCount) {
    throw new NifError(
      `NIF 块表数量不匹配：声明 ${declaredBlockCount}，扫描到 ${ordered.length}`,
    );
  }
  if (ordered[0][0] !== dataOffset) {
    throw new NifError(
      `首个 NIF 块偏移 ${ordered[0][0]} 不等于数据区起点 ${dataOffset}`,
    );
  }

  return ordered.map(([offset, type], index) => {
    const endOffset = ordered[index + 1]?.[0] ?? buffer.length;
    return {
      index,
      type,
      offset,
      endOffset,
      byteLength: endOffset - offset,
    };
  });
}

function detectFooter(buffer, dataOffset, declaredBlockCount) {
  const maxRootCount = Math.min(64, Math.floor((buffer.length - dataOffset) / 4) - 1);
  for (let rootCount = 1; rootCount <= maxRootCount; rootCount += 1) {
    const footerLength = 4 + rootCount * 4;
    const footerOffset = buffer.length - footerLength;
    if (footerOffset < dataOffset) {
      continue;
    }
    if (buffer.readUInt32LE(footerOffset) !== rootCount) {
      continue;
    }
    const roots = [];
    let valid = true;
    for (let index = 0; index < rootCount; index += 1) {
      const rootRef = buffer.readInt32LE(footerOffset + 4 + index * 4);
      if (rootRef < 0 || rootRef >= declaredBlockCount) {
        valid = false;
        break;
      }
      roots.push(rootRef);
    }
    if (valid) {
      return {
        offset: footerOffset,
        byteLength: footerLength,
        rootCount,
        roots,
      };
    }
  }
  return null;
}

function parseBlocks(buffer, header, rawBlocks, parsedExtraBlockTypes) {
  return rawBlocks.map((rawBlock) => {
    const parser = BLOCK_PARSERS.get(rawBlock.type)
      ?? (parsedExtraBlockTypes.has(rawBlock.type)
        ? EXTRA_BLOCK_PARSERS.get(rawBlock.type)
        : null);
    if (!parser) {
      return { ...rawBlock, parsed: false };
    }
    const reader = new NifBlockReader(
      buffer,
      rawBlock.offset,
      rawBlock.endOffset,
      rawBlock.index,
      rawBlock.type,
    );
    const declaredType = reader.string('blockType');
    if (declaredType !== rawBlock.type) {
      throw new NifError(
        `块 #${rawBlock.index} 类型声明不一致：${declaredType} != ${rawBlock.type}`,
      );
    }
    const fields = parser(reader);
    reader.expectEnd();
    return {
      ...rawBlock,
      parsed: true,
      ...fields,
    };
  });
}

function assertBlockRef(blocks, ref, label, allowedTypes = null) {
  if (!Number.isInteger(ref) || ref < 0 || ref >= blocks.length) {
    throw new NifError(`${label} 引用越界：${ref}`);
  }
  const target = blocks[ref];
  if (allowedTypes && !allowedTypes.has(target.type)) {
    throw new NifError(`${label} 引用 #${ref} 类型为 ${target.type}，类型不匹配`);
  }
  return target;
}

function validateReferences(blocks) {
  for (const block of blocks) {
    if (NODE_TYPES.has(block.type)) {
      for (let index = 0; index < block.children.length; index += 1) {
        if (block.children[index] === NIF_NULL_REF) {
          continue;
        }
        assertBlockRef(blocks, block.children[index], `块 #${block.index} child[${index}]`, AV_OBJECT_TYPES);
      }
      for (let index = 0; index < block.propertyRefs.length; index += 1) {
        if (block.propertyRefs[index] === NIF_NULL_REF) {
          continue;
        }
        assertBlockRef(
          blocks,
          block.propertyRefs[index],
          `块 #${block.index} property[${index}]`,
          PROPERTY_TYPES,
        );
      }
    } else if (isShapeBlock(block)) {
      assertBlockRef(
        blocks,
        block.dataRef,
        `块 #${block.index} dataRef`,
        new Set([geometryTypeForShape(block)]),
      );
      if (block.skinInstanceRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.skinInstanceRef,
          `块 #${block.index} skinInstanceRef`,
          new Set(['NiSkinInstance']),
        );
      }
      for (let index = 0; index < block.propertyRefs.length; index += 1) {
        if (block.propertyRefs[index] === NIF_NULL_REF) {
          continue;
        }
        assertBlockRef(
          blocks,
          block.propertyRefs[index],
          `块 #${block.index} property[${index}]`,
          PROPERTY_TYPES,
        );
      }
    } else if (block.type === 'NiUVController' && block.parsed) {
      if (block.targetRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.targetRef,
          `块 #${block.index} targetRef`,
          AV_OBJECT_TYPES,
        );
      }
      if (block.dataRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.dataRef,
          `块 #${block.index} dataRef`,
          new Set(['NiUVData']),
        );
      }
    } else if (
      [
        'NiAlphaController',
        'NiVisController',
        'NiMaterialColorController',
        'NiKeyframeController',
        'NiGeomMorpherController',
      ].includes(block.type)
      && block.parsed
    ) {
      if (block.targetRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.targetRef,
          `块 #${block.index} targetRef`,
        );
      }
      if (block.dataRef !== NIF_NULL_REF) {
        const expectedDataTypes = {
          NiAlphaController: new Set(['NiFloatData']),
          NiGeomMorpherController: new Set(['NiMorphData']),
          NiKeyframeController: new Set(['NiKeyframeData']),
          NiMaterialColorController: new Set(['NiPosData']),
          NiVisController: new Set(['NiVisData']),
        };
        assertBlockRef(
          blocks,
          block.dataRef,
          `块 #${block.index} dataRef`,
          expectedDataTypes[block.type],
        );
      }
    } else if (block.type === 'NiFlipController' && block.parsed) {
      if (block.targetRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.targetRef,
          `块 #${block.index} targetRef`,
        );
      }
      for (let index = 0; index < block.textureRefs.length; index += 1) {
        const ref = block.textureRefs[index];
        if (ref === NIF_NULL_REF) continue;
        assertBlockRef(
          blocks,
          ref,
          `块 #${block.index} textureRefs[${index}]`,
          new Set(['NiSourceTexture']),
        );
      }
    } else if (block.type === 'NiPathController' && block.parsed) {
      if (block.targetRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.targetRef,
          `块 #${block.index} targetRef`,
        );
      }
      if (block.pathDataRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.pathDataRef,
          `块 #${block.index} pathDataRef`,
          new Set(['NiPosData']),
        );
      }
      if (block.percentDataRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.percentDataRef,
          `块 #${block.index} percentDataRef`,
          new Set(['NiFloatData']),
        );
      }
    } else if (block.type === 'NiTexturingProperty') {
      for (const slot of block.slots) {
        if (slot.sourceRef === NIF_NULL_REF) {
          continue;
        }
        assertBlockRef(
          blocks,
          slot.sourceRef,
          `块 #${block.index} ${slot.slot}.sourceRef`,
          new Set(['NiSourceTexture']),
        );
      }
    } else if (block.type === 'NiSkinInstance') {
      assertBlockRef(
        blocks,
        block.dataRef,
        `块 #${block.index} dataRef`,
        new Set(['NiSkinData']),
      );
    } else if (block.type === 'NiSkinData') {
      if (block.partitionRef !== NIF_NULL_REF) {
        assertBlockRef(
          blocks,
          block.partitionRef,
          `块 #${block.index} partitionRef`,
          new Set(['NiSkinPartition']),
        );
      }
    }
  }
}

function multiply4(left, right) {
  const result = new Array(16).fill(0);
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      let sum = 0;
      for (let index = 0; index < 4; index += 1) {
        sum += left[row * 4 + index] * right[index * 4 + column];
      }
      result[row * 4 + column] = sum;
    }
  }
  return result;
}

export function nifTransformToMatrix4(transform) {
  const rotation = transform.rotation;
  const scale = transform.scale;
  const translation = transform.translation;
  return [
    rotation[0] * scale, rotation[1] * scale, rotation[2] * scale, translation[0],
    rotation[3] * scale, rotation[4] * scale, rotation[5] * scale, translation[1],
    rotation[6] * scale, rotation[7] * scale, rotation[8] * scale, translation[2],
    0, 0, 0, 1,
  ];
}

export function identityMatrix4() {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
}

export function composeMatrix4(parent, child) {
  return multiply4(parent, child);
}

export function transformPoint(matrix, point) {
  const [x, y, z] = point;
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3],
    matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7],
    matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11],
  ];
}

export function transformDirection(matrix, direction) {
  const [x, y, z] = direction;
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z,
    matrix[4] * x + matrix[5] * y + matrix[6] * z,
    matrix[8] * x + matrix[9] * y + matrix[10] * z,
  ];
}

export function computeGeometryBounds(positions) {
  if (positions.length === 0) {
    return null;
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
  return { min, max };
}

export function mergeGeometryBounds(boundsList) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let count = 0;
  for (const bounds of boundsList) {
    if (!bounds) continue;
    count += 1;
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], bounds.min[axis]);
      max[axis] = Math.max(max[axis], bounds.max[axis]);
    }
  }
  if (count === 0) {
    return null;
  }
  return { min, max };
}

export function summarizeGeometry(geometry) {
  const summary = {
    vertexCount: geometry.vertexCount,
    hasVertices: geometry.hasVertices,
    invalidPositionFloatCount: geometry.invalidPositionFloatCount ?? 0,
    invalidPositionVertexCount: geometry.invalidPositionVertexIndices?.length ?? 0,
    hasNormals: geometry.hasNormals,
    invalidNormalFloatCount: geometry.invalidNormalFloatCount ?? 0,
    hasVertexColors: geometry.hasVertexColors,
    triangleCount: geometry.triangleCount,
    trianglePointCount: geometry.trianglePointCount,
    uvSetCount: geometry.uvSetCount,
    invalidUvFloatCount: geometry.invalidUvFloatCount ?? 0,
    matchGroupCount: geometry.matchGroupCount,
    matchGroupIndexIssueCount: geometry.matchGroupIndexIssueCount ?? 0,
    boundingSphere: geometry.boundingSphere,
  };
  if (Number.isInteger(geometry.stripCount)) {
    summary.stripCount = geometry.stripCount;
    summary.stripPointCount = geometry.stripPointCount;
  }
  return summary;
}

export function parseNif(buffer, {
  extraBlockTypes = [],
  parsedExtraBlockTypes = [],
} = {}) {
  if (!Array.isArray(extraBlockTypes)) {
    throw new TypeError('parseNif extraBlockTypes 必须是字符串数组');
  }
  if (!Array.isArray(parsedExtraBlockTypes)) {
    throw new TypeError('parseNif parsedExtraBlockTypes 必须是字符串数组');
  }
  for (const type of [...extraBlockTypes, ...parsedExtraBlockTypes]) {
    if (typeof type !== 'string' || !/^[A-Za-z0-9_]+$/.test(type)) {
      throw new TypeError(`parseNif 扩展块类型含无效类型：${type}`);
    }
  }
  const observedBlockTypes = extraBlockTypes.length === 0
    && parsedExtraBlockTypes.length === 0
    ? OBSERVED_BLOCK_TYPE_SET
    : new Set([
      ...OBSERVED_BLOCK_TYPE_SET,
      ...extraBlockTypes,
      ...parsedExtraBlockTypes,
    ]);
  const parsedExtraTypeSet = new Set(parsedExtraBlockTypes);
  const header = parseHeader(buffer);
  const rawBlocks = scanBlockTable(
    buffer,
    header.dataOffset,
    header.declaredBlockCount,
    observedBlockTypes,
  );
  const footer = detectFooter(
    buffer,
    header.dataOffset,
    header.declaredBlockCount,
  );
  if (footer) {
    const lastBlock = rawBlocks.at(-1);
    lastBlock.endOffset = footer.offset;
    lastBlock.byteLength = lastBlock.endOffset - lastBlock.offset;
  }
  const blocks = parseBlocks(buffer, header, rawBlocks, parsedExtraTypeSet);
  validateReferences(blocks);

  if (!NODE_TYPES.has(blocks[0].type)) {
    throw new NifError(`NIF 根块 #0 类型为 ${blocks[0].type}，不是场景节点`);
  }
  if (!blocks[0].parsed) {
    throw new NifError('NIF 根块未完成解析');
  }

  const typeCounts = {};
  for (const block of blocks) {
    typeCounts[block.type] = (typeCounts[block.type] ?? 0) + 1;
  }
  const shapes = blocks.filter(isShapeBlock);
  const nodes = blocks.filter((block) => NODE_TYPES.has(block.type));
  const geometries = blocks.filter((block) => (
    GEOMETRY_TYPES.has(block.type)
    || (block.type === 'NiRotatingParticlesData' && block.parsed === true)
  ));
  const materials = blocks.filter((block) => block.type === 'NiMaterialProperty');
  const texturingProperties = blocks.filter(
    (block) => block.type === 'NiTexturingProperty',
  );
  const sourceTextures = blocks.filter((block) => block.type === 'NiSourceTexture');

  return {
    format: {
      header: header.headerLine,
      version: header.version,
      versionHex: header.versionHex,
      magic: header.magic,
      blockCount: blocks.length,
    },
    blockCount: blocks.length,
    blocks,
    nodes,
    shapes,
    geometries,
    materials,
    texturingProperties,
    sourceTextures,
    typeCounts,
    rootIndex: 0,
    footer,
    limitations: [
      '静态绑定姿态提取；未应用骨骼世界变换或蒙皮权重动画。',
      'NIF 4.2.1 的 rotation 按实测客户端数据采用行主序向量乘法；不适用于其他 NIF 版本。',
    ],
  };
}

export function textureIdFromSourceFile(fileName) {
  const normalized = String(fileName || '').replaceAll('\\', '/');
  const baseName = normalized.split('/').pop() || '';
  const withoutExtension = baseName.replace(/\.[^.]+$/, '');
  const sourcePngFileName = `${withoutExtension}.png`.toLowerCase();
  const isAlreadySafe = (
    /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(withoutExtension)
    && !withoutExtension.includes('..')
  );
  const safeStem = isAlreadySafe
    ? withoutExtension
    : (
      withoutExtension
        .replace(/\(([^()]*)\)/g, '-$1')
        .replace(/[^A-Za-z0-9_.-]+/g, '-')
        .replace(/\.{2,}/g, '.')
        .replace(/-{2,}/g, '-')
        .replace(/^[^A-Za-z0-9]+/, '')
        .replace(/[-.]+$/, '')
      || 'texture'
    );
  const pngFileName = `${safeStem}.png`;
  return {
    normalizedFileName: normalized,
    baseName,
    sourcePngFileName,
    sourceTextureId: withoutExtension,
    textureId: safeStem,
    pngFileName,
    safePngFileName: pngFileName,
    aliasApplied: pngFileName.toLowerCase() !== sourcePngFileName,
    aliasStatus: pngFileName.toLowerCase() === sourcePngFileName
      ? 'identity'
      : 'sanitized-alias',
  };
}

function findProperty(blocks, propertyRefs, type) {
  for (const ref of propertyRefs) {
    if (ref === NIF_NULL_REF) continue;
    const property = blocks[ref];
    if (property?.type === type) {
      return property;
    }
  }
  return null;
}

function resolveTextureInfo(blocks, texturingProperty) {
  if (!texturingProperty) {
    return { slots: [], base: null };
  }
  const slots = texturingProperty.slots.map((slot) => {
    const source = slot.sourceRef === NIF_NULL_REF
      ? null
      : blocks[slot.sourceRef];
    if (!source || source.type !== 'NiSourceTexture') {
      return { ...slot, source: null, file: null };
    }
    const file = source.sourceFileName
      ? textureIdFromSourceFile(source.sourceFileName)
      : {
        normalizedFileName: null,
        baseName: null,
        textureId: null,
        pngFileName: null,
        embeddedPixelDataRef: source.pixelDataRef,
      };
    return {
      ...slot,
      source,
      file,
    };
  });
  const base = slots.find((slot) => slot.slot === 'base') ?? null;
  return { slots, base };
}

function collectExtraDataStrings(blocks, extraDataRef) {
  const strings = [];
  const visited = new Set();
  let currentRef = Number.isInteger(extraDataRef)
    ? extraDataRef
    : NIF_NULL_REF;
  while (currentRef !== NIF_NULL_REF) {
    if (
      currentRef < 0
      || currentRef >= blocks.length
      || visited.has(currentRef)
    ) {
      break;
    }
    visited.add(currentRef);
    const block = blocks[currentRef];
    if (!block) break;
    if (
      block.type === 'NiStringExtraData'
      && typeof block.stringData === 'string'
    ) {
      strings.push(block.stringData);
    }
    currentRef = Number.isInteger(block.nextExtraDataRef)
      ? block.nextExtraDataRef
      : NIF_NULL_REF;
  }
  return strings;
}

export function collectSceneLods(parsed) {
  if (!parsed?.blocks?.length) {
    throw new TypeError('collectSceneLods 需要 parseNif 的返回值');
  }
  const { blocks } = parsed;
  const root = blocks[parsed.rootIndex ?? 0];
  const identity = identityMatrix4();
  const lods = [];

  const collectShapes = (
    nodeRef,
    parentMatrix,
    shapeList,
    visited,
    inheritedPropertyRefs = [],
    ancestorNames = [],
    ancestorBlockTypes = [],
    ancestorNodes = [],
    billboardNode = null,
  ) => {
    if (nodeRef === NIF_NULL_REF) return;
    if (visited.has(nodeRef)) {
      throw new NifError(`场景图存在环或重复引用：#${nodeRef}`);
    }
    const block = blocks[nodeRef];
    if (!block || !AV_OBJECT_TYPES.has(block.type)) {
      throw new NifError(`场景图子节点 #${nodeRef} 不是 AVObject`);
    }
    if (!isShapeBlock(block) && !Array.isArray(block.children)) {
      return;
    }
    const localMatrix = nifTransformToMatrix4(block);
    const worldMatrix = composeMatrix4(parentMatrix, localMatrix);
    const nodeName = block.name || block.type;
    const nodePath = [...ancestorNames, nodeName];
    const nodePathTypes = [...ancestorBlockTypes, block.type];
    const extraDataStrings = collectExtraDataStrings(
      blocks,
      block.extraDataRef,
    );
    const effectivePropertyRefs = [
      ...(block.propertyRefs ?? []),
      ...inheritedPropertyRefs,
    ];
    const nodeEntry = {
      blockIndex: block.index,
      name: nodeName,
      type: block.type,
      flags: block.flags,
      extraDataRef: block.extraDataRef ?? NIF_NULL_REF,
      extraDataStrings,
      controllerRef: block.controllerRef,
      properties: effectivePropertyRefs,
      localMatrix,
      worldMatrix,
      parentWorldMatrix: parentMatrix,
      translation: block.translation,
    };
    const billboardEntry = block.type === 'NiBillboardNode'
      ? {
        blockIndex: block.index,
        name: nodeName,
        flags: block.flags,
        mode: (block.flags >> 5) & 0x03,
        localMatrix,
        worldMatrix,
        parentWorldMatrix: parentMatrix,
        translation: block.translation,
      }
      : billboardNode;
    if (isShapeBlock(block)) {
      shapeList.push({
        blockIndex: block.index,
        worldMatrix,
        localMatrix,
        parentWorldMatrix: parentMatrix,
        effectivePropertyRefs,
        inheritedPropertyRefs,
        nodePath,
        ancestorNames,
        ancestorBlockTypes,
        ancestorNodes,
        underBillboard: ancestorBlockTypes.includes('NiBillboardNode'),
        billboard: billboardEntry,
        controllerRef: block.controllerRef,
        materialControllerRef: null,
      });
      return;
    }
    const nextVisited = new Set(visited);
    nextVisited.add(nodeRef);
    for (const childRef of block.children) {
      collectShapes(
        childRef,
        worldMatrix,
        shapeList,
        nextVisited,
        effectivePropertyRefs,
        nodePath,
        nodePathTypes,
        [...ancestorNodes, nodeEntry],
        billboardEntry,
      );
    }
  };

  if (root.type === 'NiLODNode') {
    const levelIndices = root.children.map((_, index) => index);
    for (const levelIndex of levelIndices) {
      const childRef = root.children[levelIndex];
      const childBlock = blocks[childRef];
      const levelRange = root.lod.levels[levelIndex] ?? null;
      const rootMatrix = composeMatrix4(
        identity,
        nifTransformToMatrix4(root),
      );
      const shapeList = [];
      collectShapes(
        childRef,
        rootMatrix,
        shapeList,
        new Set([root.index]),
        root.propertyRefs ?? [],
        [root.name || root.type],
        [root.type],
        [{
          blockIndex: root.index,
          name: root.name || root.type,
          type: root.type,
          flags: root.flags,
          extraDataRef: root.extraDataRef ?? NIF_NULL_REF,
          extraDataStrings: collectExtraDataStrings(
            blocks,
            root.extraDataRef,
          ),
          controllerRef: root.controllerRef,
          properties: root.propertyRefs ?? [],
          localMatrix: nifTransformToMatrix4(root),
          worldMatrix: rootMatrix,
          parentWorldMatrix: identity,
          translation: root.translation,
        }],
        root.type === 'NiBillboardNode'
          ? {
            blockIndex: root.index,
            name: root.name || root.type,
            flags: root.flags,
            mode: (root.flags >> 5) & 0x03,
            localMatrix: nifTransformToMatrix4(root),
            worldMatrix: rootMatrix,
            parentWorldMatrix: identity,
            translation: root.translation,
          }
          : null,
      );
      lods.push({
        index: levelIndex,
        near: levelRange?.near ?? null,
        far: levelRange?.far ?? null,
        sourceNodeIndex: childRef,
        sourceNodeName: childBlock?.name ?? '',
        shapes: shapeList,
      });
    }
  } else {
    const shapeList = [];
    collectShapes(root.index, identity, shapeList, new Set());
    lods.push({
      index: 0,
      near: null,
      far: null,
      sourceNodeIndex: root.index,
      sourceNodeName: root.name ?? '',
      shapes: shapeList,
    });
  }

  return lods.map((lod) => ({
    ...lod,
    shapes: lod.shapes.map((shapeEntry) => {
      const shape = blocks[shapeEntry.blockIndex];
      const geometry = blocks[shape.dataRef];
      const effectivePropertyRefs = shapeEntry.effectivePropertyRefs
        ?? shape.propertyRefs;
      const material = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiMaterialProperty',
      );
      const texturing = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiTexturingProperty',
      );
      const alpha = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiAlphaProperty',
      );
      const stencil = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiStencilProperty',
      );
      const zBuffer = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiZBufferProperty',
      );
      const vertexColor = findProperty(
        blocks,
        effectivePropertyRefs,
        'NiVertexColorProperty',
      );
      const textureInfo = resolveTextureInfo(blocks, texturing);
      return {
        blockIndex: shape.index,
        name: shape.name,
        flags: shape.flags,
        extraDataRef: shape.extraDataRef ?? NIF_NULL_REF,
        extraDataStrings: collectExtraDataStrings(
          blocks,
          shape.extraDataRef,
        ),
        nodePath: shapeEntry.nodePath ?? [],
        ancestorNames: shapeEntry.ancestorNames ?? [],
        ancestorBlockTypes: shapeEntry.ancestorBlockTypes ?? [],
        ancestorNodes: shapeEntry.ancestorNodes ?? [],
        underBillboard: Boolean(shapeEntry.underBillboard),
        billboard: shapeEntry.billboard ?? null,
        controllerRef: shapeEntry.controllerRef ?? shape.controllerRef,
        materialControllerRef: material?.controllerRef ?? NIF_NULL_REF,
        worldMatrix: shapeEntry.worldMatrix,
        propertyRefs: shape.propertyRefs,
        effectivePropertyRefs,
        inheritedPropertyRefs: shapeEntry.inheritedPropertyRefs ?? [],
        geometry,
        material,
        texturing,
        textureInfo,
        alpha,
        stencil,
        zBuffer,
        vertexColor,
        skinned: shape.skinInstanceRef !== NIF_NULL_REF,
        skinInstanceRef: shape.skinInstanceRef,
      };
    }),
  }));
}
