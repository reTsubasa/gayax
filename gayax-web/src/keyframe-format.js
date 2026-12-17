export const KEYFRAME_VERSION_PREFIX = 'NetImmerse File Format, Version ';
export const KEYFRAME_SUPPORTED_VERSIONS = Object.freeze({
  '4.2.1.0': Object.freeze([0x00, 0x01, 0x02, 0x04]),
  '4.1.0.12': Object.freeze([0x0c, 0x00, 0x01, 0x04]),
});
export const KEYFRAME_NULL_REF = -1;

const BLOCK_TYPES = new Set([
  'NiSequence',
  'NiTextKeyExtraData',
  'NiKeyframeController',
  'NiKeyframeData',
]);

export class KeyframeError extends Error {
  constructor(message) {
    super(message);
    this.name = 'KeyframeError';
  }
}

function assertBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('KF 输入必须是 Buffer');
  }
}

class KeyframeReader {
  constructor(buffer, offset, label = 'header') {
    this.buffer = buffer;
    this.offset = offset;
    this.label = label;
  }

  need(length, field = 'data') {
    if (!Number.isInteger(length) || length < 0) {
      throw new KeyframeError(`${this.label} ${field} 长度无效：${length}`);
    }
    if (this.offset + length > this.buffer.length) {
      throw new KeyframeError(
        `${this.label} ${field} 越过文件末尾：offset=${this.offset}, length=${length}, bytes=${this.buffer.length}`,
      );
    }
  }

  u8(field = 'uint8') {
    this.need(1, field);
    return this.buffer.readUInt8(this.offset++);
  }

  u16(field = 'uint16') {
    this.need(2, field);
    const value = this.buffer.readUInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  u32(field = 'uint32') {
    this.need(4, field);
    const value = this.buffer.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  i32(field = 'int32') {
    this.need(4, field);
    const value = this.buffer.readInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  f32(field = 'float32') {
    this.need(4, field);
    const value = this.buffer.readFloatLE(this.offset);
    this.offset += 4;
    if (!Number.isFinite(value)) {
      throw new KeyframeError(`${this.label} ${field} 不是有限浮点数`);
    }
    return value;
  }

  string(field = 'string') {
    const length = this.u32(`${field}.length`);
    if (length > 1_000_000) {
      throw new KeyframeError(`${this.label} ${field} 长度异常：${length}`);
    }
    this.need(length, field);
    const value = this.buffer.toString('latin1', this.offset, this.offset + length);
    this.offset += length;
    return value;
  }

  vec3(field = 'vec3') {
    return [
      this.f32(`${field}.x`),
      this.f32(`${field}.y`),
      this.f32(`${field}.z`),
    ];
  }

  quat(field = 'quat') {
    return [
      this.f32(`${field}.w`),
      this.f32(`${field}.x`),
      this.f32(`${field}.y`),
      this.f32(`${field}.z`),
    ];
  }
}

function readKeyGroup(reader, field, readValue) {
  const keyCount = reader.u32(`${field}.keyCount`);
  if (keyCount > 1_000_000) {
    throw new KeyframeError(`${reader.label} ${field} 关键帧数量异常：${keyCount}`);
  }
  let interpolation = null;
  if (keyCount > 0) {
    interpolation = reader.u32(`${field}.interpolation`);
    if (![0, 1, 2, 3, 5].includes(interpolation)) {
      throw new KeyframeError(
        `${reader.label} ${field} 不支持的插值类型：${interpolation}`,
      );
    }
  }
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const key = {
      time: reader.f32(`${field}[${index}].time`),
      value: readValue(index),
    };
    if (interpolation === 2) {
      key.forward = readValue(index, 'forward');
      key.backward = readValue(index, 'backward');
    } else if (interpolation === 3) {
      key.tensionBiasContinuity = [
        reader.f32(`${field}[${index}].tension`),
        reader.f32(`${field}[${index}].bias`),
        reader.f32(`${field}[${index}].continuity`),
      ];
    }
    keys.push(key);
  }
  return {
    keyCount,
    interpolation,
    keys,
  };
}

function parseSequence(reader) {
  const name = reader.string('sequence.name');
  const accumRootName = reader.string('sequence.accumRootName');
  const textKeysRef = reader.i32('sequence.textKeysRef');
  const controlledBlockCount = reader.u32('sequence.controlledBlockCount');
  if (controlledBlockCount > 100_000) {
    throw new KeyframeError(
      `${reader.label} controlledBlockCount 异常：${controlledBlockCount}`,
    );
  }
  const controlledBlocks = [];
  for (let index = 0; index < controlledBlockCount; index += 1) {
    controlledBlocks.push({
      targetName: reader.string(
        `sequence.controlledBlocks[${index}].targetName`,
      ),
      controllerRef: reader.i32(
        `sequence.controlledBlocks[${index}].controllerRef`,
      ),
    });
  }
  return {
    name,
    accumRootName,
    textKeysRef,
    controlledBlockCount,
    controlledBlocks,
  };
}

function parseTextKeyExtraData(reader) {
  const nextExtraDataRef = reader.i32('textKeys.nextExtraDataRef');
  const numBytes = reader.u32('textKeys.numBytes');
  const numTextKeys = reader.u32('textKeys.numTextKeys');
  if (numTextKeys > 1_000_000) {
    throw new KeyframeError(
      `${reader.label} numTextKeys 异常：${numTextKeys}`,
    );
  }
  const start = reader.offset;
  const keys = [];
  for (let index = 0; index < numTextKeys; index += 1) {
    keys.push({
      time: reader.f32(`textKeys[${index}].time`),
      text: reader.string(`textKeys[${index}].text`),
    });
  }
  const consumedBytes = reader.offset - start;
  if (numBytes !== 0 && numBytes !== consumedBytes) {
    throw new KeyframeError(
      `${reader.label} numBytes=${numBytes} 与实际关键事件 ${consumedBytes} 字节不一致`,
    );
  }
  return {
    nextExtraDataRef,
    numBytes,
    consumedBytes,
    numTextKeys,
    keys,
  };
}

function parseKeyframeController(reader) {
  return {
    nextControllerRef: reader.i32('controller.nextControllerRef'),
    flags: reader.u16('controller.flags'),
    frequency: reader.f32('controller.frequency'),
    phase: reader.f32('controller.phase'),
    startTime: reader.f32('controller.startTime'),
    stopTime: reader.f32('controller.stopTime'),
    targetRef: reader.i32('controller.targetRef'),
    dataRef: reader.i32('controller.dataRef'),
  };
}

function parseKeyframeData(reader) {
  const numRotationKeys = reader.u32('keyframeData.numRotationKeys');
  if (numRotationKeys > 1_000_000) {
    throw new KeyframeError(
      `${reader.label} numRotationKeys 异常：${numRotationKeys}`,
    );
  }
  let rotationType = null;
  let rotations;
  if (numRotationKeys === 0) {
    rotations = {
      keyCount: 0,
      interpolation: null,
      tensionBiasContinuity: null,
      forwardBackward: null,
      keys: [],
    };
  } else {
    rotationType = reader.u32('keyframeData.rotationType');
    if (rotationType === 4) {
      const order = reader.f32('keyframeData.euler.order');
      rotations = {
        keyCount: numRotationKeys,
        rotationType,
        order,
        x: readKeyGroup(
          reader,
          'rotations.x',
          (index, suffix = 'value') => reader.f32(`rotations.x[${index}].${suffix}`),
        ),
        y: readKeyGroup(
          reader,
          'rotations.y',
          (index, suffix = 'value') => reader.f32(`rotations.y[${index}].${suffix}`),
        ),
        z: readKeyGroup(
          reader,
          'rotations.z',
          (index, suffix = 'value') => reader.f32(`rotations.z[${index}].${suffix}`),
        ),
        keys: [],
      };
    } else {
      const keys = [];
      for (let index = 0; index < numRotationKeys; index += 1) {
        const time = reader.f32(`rotations[${index}].time`);
        const value = reader.quat(`rotations[${index}].value`);
        let keyTensionBiasContinuity = null;
        if (rotationType === 3) {
          keyTensionBiasContinuity = [
            reader.f32(`rotations[${index}].tension`),
            reader.f32(`rotations[${index}].bias`),
            reader.f32(`rotations[${index}].continuity`),
          ];
        }
        keys.push({
          time,
          value,
          tensionBiasContinuity: keyTensionBiasContinuity,
        });
      }
      rotations = {
        keyCount: numRotationKeys,
        rotationType,
        interpolation: null,
        tensionBiasContinuity: null,
        keys,
      };
    }
  }
  const translations = readKeyGroup(
    reader,
    'translations',
    (index, suffix = 'value') => (
      reader.vec3(`translations[${index}].${suffix}`)
    ),
  );
  const scales = readKeyGroup(
    reader,
    'scales',
    (index, suffix = 'value') => reader.f32(`scales[${index}].${suffix}`),
  );
  return {
    numRotationKeys,
    rotationType,
    rotations,
    translations,
    scales,
  };
}

const BLOCK_PARSERS = new Map([
  ['NiSequence', parseSequence],
  ['NiTextKeyExtraData', parseTextKeyExtraData],
  ['NiKeyframeController', parseKeyframeController],
  ['NiKeyframeData', parseKeyframeData],
]);

function parseHeader(buffer) {
  assertBuffer(buffer);
  const lineEnd = buffer.indexOf(0x0a, 0);
  if (lineEnd < 0 || lineEnd > 100) {
    throw new KeyframeError('KF 文件头缺少版本换行符');
  }
  const headerLine = buffer.toString('latin1', 0, lineEnd);
  if (!headerLine.startsWith(KEYFRAME_VERSION_PREFIX)) {
    throw new KeyframeError(`KF 文件头前缀无效：${headerLine.slice(0, 64)}`);
  }
  const version = headerLine.slice(KEYFRAME_VERSION_PREFIX.length);
  const magic = KEYFRAME_SUPPORTED_VERSIONS[version];
  if (!magic) {
    throw new KeyframeError(
      `不支持的 KF 版本：${version}（仅支持 ${Object.keys(KEYFRAME_SUPPORTED_VERSIONS).join(' / ')}）`,
    );
  }
  if (lineEnd + 9 > buffer.length) {
    throw new KeyframeError('KF 版本魔数或块数量被截断');
  }
  for (let index = 0; index < 4; index += 1) {
    if (buffer[lineEnd + 1 + index] !== magic[index]) {
      throw new KeyframeError(
        `KF ${version} 版本魔数不匹配：期望 ${Buffer.from(magic).toString('hex')}`,
      );
    }
  }
  const declaredBlockCount = buffer.readUInt32LE(lineEnd + 5);
  if (declaredBlockCount < 1 || declaredBlockCount > 1_000_000) {
    throw new KeyframeError(`KF 块数量无效：${declaredBlockCount}`);
  }
  return {
    version,
    versionMagic: [...magic],
    headerLine,
    declaredBlockCount,
    dataOffset: lineEnd + 9,
  };
}

function parseFooter(buffer, offset, blockCount) {
  const remaining = buffer.length - offset;
  if (remaining < 4) {
    throw new KeyframeError(`KF 缺少 footer（剩余 ${remaining} 字节）`);
  }
  const rootCount = buffer.readUInt32LE(offset);
  if (
    rootCount < 1
    || rootCount > 100_000
    || remaining !== 4 + rootCount * 4
  ) {
    throw new KeyframeError(
      `KF footer 无效：rootCount=${rootCount}, remaining=${remaining}`,
    );
  }
  const rootRefs = [];
  for (let index = 0; index < rootCount; index += 1) {
    const rootRef = buffer.readInt32LE(offset + 4 + index * 4);
    if (rootRef < 0 || rootRef >= blockCount) {
      throw new KeyframeError(`KF footer rootRef #${index} 越界：${rootRef}`);
    }
    rootRefs.push(rootRef);
  }
  return {
    offset,
    bytes: remaining,
    rootCount,
    rootRefs,
  };
}

function resolveSequence(blocks, sequence) {
  let textKeys = null;
  if (sequence.textKeysRef !== KEYFRAME_NULL_REF) {
    const block = blocks[sequence.textKeysRef];
    if (!block || block.type !== 'NiTextKeyExtraData') {
      throw new KeyframeError(
        `NiSequence ${sequence.name} textKeysRef=${sequence.textKeysRef} 类型无效`,
      );
    }
    textKeys = block;
  }
  const tracks = sequence.controlledBlocks.map((entry, index) => {
    let controller = null;
    let data = null;
    if (entry.controllerRef !== KEYFRAME_NULL_REF) {
      controller = blocks[entry.controllerRef];
      if (!controller || controller.type !== 'NiKeyframeController') {
        throw new KeyframeError(
          `NiSequence ${sequence.name} 轨道 #${index} controllerRef=${entry.controllerRef} 类型无效`,
        );
      }
      if (controller.dataRef !== KEYFRAME_NULL_REF) {
        data = blocks[controller.dataRef];
        if (!data || data.type !== 'NiKeyframeData') {
          throw new KeyframeError(
            `NiSequence ${sequence.name} 轨道 #${index} dataRef=${controller.dataRef} 类型无效`,
          );
        }
      }
    }
    return {
      targetName: entry.targetName,
      controllerRef: entry.controllerRef,
      dataRef: controller?.dataRef ?? KEYFRAME_NULL_REF,
      controller,
      data,
    };
  });
  const duration = Math.max(
    0,
    ...tracks.map((track) => track.controller?.stopTime ?? 0),
    ...(textKeys?.keys ?? []).map((key) => key.time),
  );
  return {
    name: sequence.name,
    accumRootName: sequence.accumRootName,
    duration,
    textKeys: textKeys?.keys ?? [],
    trackCount: tracks.length,
    tracks,
    blockIndex: sequence.index,
  };
}

export function parseKeyframe(buffer) {
  const header = parseHeader(buffer);
  const reader = new KeyframeReader(buffer, header.dataOffset);
  const blocks = [];
  for (let blockIndex = 0; blockIndex < header.declaredBlockCount; blockIndex += 1) {
    const blockReader = new KeyframeReader(
      buffer,
      reader.offset,
      `块 #${blockIndex}`,
    );
    const type = blockReader.string('type');
    if (!BLOCK_TYPES.has(type)) {
      throw new KeyframeError(
        `块 #${blockIndex} 类型 ${JSON.stringify(type)} 不是受支持的 KF 块类型（offset=${reader.offset}, bytes=${buffer.subarray(reader.offset, reader.offset + 24).toString('hex')}）`,
      );
    }
    const fields = BLOCK_PARSERS.get(type)(blockReader);
    blocks.push({
      index: blockIndex,
      type,
      offset: blockReader.offset,
      startOffset: reader.offset,
      endOffset: blockReader.offset,
      ...fields,
    });
    reader.offset = blockReader.offset;
  }
  const footer = parseFooter(buffer, reader.offset, blocks.length);

  for (const block of blocks) {
    if (block.type === 'NiSequence') {
      if (block.textKeysRef !== KEYFRAME_NULL_REF) {
        if (block.textKeysRef < 0 || block.textKeysRef >= blocks.length) {
          throw new KeyframeError(
            `NiSequence ${block.name} textKeysRef 越界：${block.textKeysRef}`,
          );
        }
      }
      for (const entry of block.controlledBlocks) {
        if (entry.controllerRef === KEYFRAME_NULL_REF) continue;
        if (entry.controllerRef < 0 || entry.controllerRef >= blocks.length) {
          throw new KeyframeError(
            `NiSequence ${block.name} controllerRef 越界：${entry.controllerRef}`,
          );
        }
      }
    } else if (block.type === 'NiKeyframeController') {
      if (block.dataRef === KEYFRAME_NULL_REF) continue;
      if (block.dataRef < 0 || block.dataRef >= blocks.length) {
        throw new KeyframeError(
          `NiKeyframeController dataRef 越界：${block.dataRef}`,
        );
      }
    }
  }

  const typeCounts = {};
  for (const block of blocks) {
    typeCounts[block.type] = (typeCounts[block.type] ?? 0) + 1;
  }
  const sequences = blocks
    .filter((block) => block.type === 'NiSequence')
    .map((sequence) => resolveSequence(blocks, sequence));
  return {
    format: {
      header: header.headerLine,
      version: header.version,
      versionMagic: header.versionMagic,
      blockCount: blocks.length,
      quaternionComponentOrder: 'wxyz',
    },
    blockCount: blocks.length,
    blocks,
    sequences,
    typeCounts,
    footer,
    parsedBytes: buffer.length,
  };
}
