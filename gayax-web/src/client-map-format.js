export const CLIENT_TOB_RECORD_BYTES = 32;
export const CLIENT_TOB_ENV_MAGIC = '#ENV';
export const CLIENT_TOB_ENV_MATRIX_BYTES = 0x140;
export const CLIENT_TOB_KNOWN_OBJECT_TYPES = Object.freeze([0, 1, 2, 3, 4, 6, 7]);

const KNOWN_TYPES = new Set(CLIENT_TOB_KNOWN_OBJECT_TYPES);
const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');

export function parsePngHeader(buffer, label = 'PNG') {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 33
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.toString('ascii', 12, 16) !== 'IHDR'
  ) {
    throw new Error(`${label} 不是有效 PNG 资源`);
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bitDepth: buffer[24],
    colorType: buffer[25],
    compression: buffer[26],
    filter: buffer[27],
    interlace: buffer[28],
  };
}

export function parseDdsHeader(buffer, label = 'DDS') {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 128
    || buffer.toString('ascii', 0, 4) !== 'DDS '
  ) {
    throw new Error(`${label} 不是有效 DDS 资源`);
  }
  const headerSize = buffer.readUInt32LE(4);
  const pixelFormatSize = buffer.readUInt32LE(76);
  if (headerSize !== 124 || pixelFormatSize !== 32) {
    throw new Error(
      `${label} DDS 头部尺寸不符：${headerSize}/${pixelFormatSize}`,
    );
  }
  return {
    width: buffer.readUInt32LE(16),
    height: buffer.readUInt32LE(12),
    pitchOrLinearSize: buffer.readUInt32LE(20),
    depth: buffer.readUInt32LE(24),
    mipMapCount: buffer.readUInt32LE(28),
    flags: buffer.readUInt32LE(8),
    pixelFormatFlags: buffer.readUInt32LE(80),
    fourCC: buffer.toString('ascii', 84, 88),
    rgbBitCount: buffer.readUInt32LE(88),
    caps: buffer.readUInt32LE(108),
    caps2: buffer.readUInt32LE(112),
  };
}

function parseKnownObjectFields(buffer) {
  return {
    clientWorldX: buffer.readFloatLE(8),
    clientWorldY: buffer.readFloatLE(12),
    elevation: buffer.readFloatLE(16),
    transformA: buffer.readFloatLE(20),
    transformB: buffer.readFloatLE(24),
    boundExtent: buffer.readFloatLE(28),
  };
}

export function parseClientTob(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('TOB 输入必须是 Buffer');
  }
  if (
    buffer.length >= 4
    && buffer.subarray(0, 4).toString('ascii') === CLIENT_TOB_ENV_MAGIC
  ) {
    if (buffer.length < 4 + CLIENT_TOB_ENV_MATRIX_BYTES) {
      throw new Error('TOB #ENV 环境矩阵被截断');
    }
    const matrix = buffer.subarray(4, 4 + CLIENT_TOB_ENV_MATRIX_BYTES);
    return {
      kind: 'environment',
      recordBytes: null,
      magic: CLIENT_TOB_ENV_MAGIC,
      matrixBytes: matrix.length,
      environmentMatrixHex: matrix.toString('hex'),
      trailingBytes: buffer.length - 4 - CLIENT_TOB_ENV_MATRIX_BYTES,
      records: [],
    };
  }
  if (buffer.length % CLIENT_TOB_RECORD_BYTES !== 0) {
    throw new Error(
      `TOB 长度 ${buffer.length} 不能被 ${CLIENT_TOB_RECORD_BYTES} 字节记录整除`,
    );
  }

  const records = [];
  for (let offset = 0; offset < buffer.length; offset += CLIENT_TOB_RECORD_BYTES) {
    const raw = buffer.subarray(offset, offset + CLIENT_TOB_RECORD_BYTES);
    const type = raw.readUInt32LE(0);
    const id = raw.readUInt16LE(4);
    const flags = raw.readUInt16LE(6);
    const knownLayout = KNOWN_TYPES.has(type);
    records.push({
      index: records.length,
      offset,
      type,
      id,
      flags,
      flagsLowByte: flags & 0xff,
      flagsHighBitSet: (flags & 0x8000) !== 0,
      layout: knownLayout ? 'types-0-7-confirmed' : 'unresolved-type-layout',
      fields: knownLayout ? parseKnownObjectFields(raw) : null,
      rawHex: raw.toString('hex'),
    });
  }
  return {
    kind: 'records',
    recordBytes: CLIENT_TOB_RECORD_BYTES,
    records,
  };
}

export function summarizeTobTypeCounts(records) {
  const counts = new Map();
  for (const record of records) {
    counts.set(record.type, (counts.get(record.type) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left - right),
  );
}
