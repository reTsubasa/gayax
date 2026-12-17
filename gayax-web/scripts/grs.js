import fs from 'node:fs';
import path from 'node:path';

const MAGIC = 'GAYAX GAME RESOURCE STORAGE v0.1';
const HEADER_BYTES = 0x22;
const KEY_SIZE = 0x10000;
const KEY_WORDS = KEY_SIZE / 4;
const DEFAULT_SEED = 0x6fd9418;

export class GrsError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GrsError';
  }
}

function need(buffer, offset, length, label) {
  if (offset < 0 || offset + length > buffer.length) {
    throw new GrsError(`GRS 文件在 ${label} 处被截断`);
  }
}

function readUInt32(buffer, offset, label) {
  need(buffer, offset, 4, label);
  return buffer.readUInt32LE(offset);
}

function readCString(buffer, offset, length, label) {
  need(buffer, offset, length, label);
  return buffer.subarray(offset, offset + length).toString('latin1');
}

export function createKeyStream(seed = DEFAULT_SEED) {
  const key = Buffer.alloc(KEY_SIZE);
  let state = seed >>> 0;

  for (let index = 0; index < KEY_WORDS; index += 1) {
    const high = Math.floor(state / 127773);
    const low = state % 127773;
    let next = low * 16807 - high * 2836;
    if (next < 1) {
      next += 0x7fffffff;
    }
    state = next >>> 0;
    key.writeUInt32LE(state, index * 4);
  }

  return key;
}

export function xoredWithKeyStream(data, keyStream, start = 0) {
  const result = Buffer.allocUnsafe(data.length);
  for (let index = 0; index < data.length; index += 1) {
    result[index] = data[index] ^ keyStream[(start + index) % keyStream.length];
  }
  return result;
}

export function readGrsIndex(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('buffer 必须是 Buffer');
  }
  need(buffer, 0, HEADER_BYTES, '文件头');

  const magic = buffer.subarray(0, MAGIC.length).toString('latin1');
  if (magic !== MAGIC) {
    throw new GrsError(`不是 GRS v0.1 文件：${magic}`);
  }

  const version = buffer.readUInt32LE(0x22);
  const dataLength = buffer.readUInt32LE(0x26);
  const rootNameLength = readUInt32(buffer, 0x2a, '根目录名称长度');
  let offset = 0x2e;
  const root = readCString(buffer, offset, rootNameLength, '根目录名称');
  offset += rootNameLength;

  const rootHashLength = readUInt32(buffer, offset, '根目录哈希长度');
  offset += 4;
  need(buffer, offset, rootHashLength, '根目录哈希');
  const rootHash = buffer.subarray(offset, offset + rootHashLength);
  offset += rootHashLength;

  const directoryOffset = offset;
  const entryCount = readUInt32(buffer, offset, '条目数量');
  offset += 4;
  const entries = [];

  for (let index = 0; index < entryCount; index += 1) {
    const nameLength = readUInt32(buffer, offset, `条目 ${index} 的名称长度`);
    offset += 4;
    const name = readCString(buffer, offset, nameLength, `条目 ${index} 的名称`);
    offset += nameLength;

    need(buffer, offset, 8, `条目 ${index} 的时间与大小`);
    const timestamp = buffer.readUInt32LE(offset);
    const storedSize = buffer.readUInt32LE(offset + 4);
    offset += 8;

    need(buffer, offset, 16, `条目 ${index} 的哈希`);
    const hash = Buffer.from(buffer.subarray(offset, offset + 16));
    offset += 16;

    entries.push({
      name,
      timestamp,
      storedSize,
      size: storedSize ^ nameLength,
      hash,
      offset: 0,
    });
  }

  const dataOffset = offset;
  let cursor = dataOffset;
  for (const entry of entries) {
    entry.offset = cursor;
    cursor += entry.size;
  }

  const declaredDataEnd = dataOffset + dataLength;
  if (declaredDataEnd !== buffer.length) {
    throw new GrsError(
      `数据区长度不匹配：声明到 ${declaredDataEnd}，实际文件长度 ${buffer.length}`,
    );
  }
  if (cursor !== buffer.length) {
    throw new GrsError(
      `条目累计大小不匹配：累计到 ${cursor}，实际文件长度 ${buffer.length}`,
    );
  }

  return {
    version,
    magic,
    dataLength,
    root,
    rootHash,
    directoryOffset,
    dataOffset,
    entries,
  };
}

export function decodeGrsEntry(buffer, index, entry, keyStream = createKeyStream()) {
  if (entry.size === 0) {
    return Buffer.alloc(0);
  }
  need(buffer, entry.offset, entry.size, `条目 ${entry.name}`);
  return xoredWithKeyStream(
    buffer.subarray(entry.offset, entry.offset + entry.size),
    keyStream,
  );
}

export function decodeGrsResource(buffer, index, entry, keyStream = createKeyStream()) {
  return xoredWithKeyStream(decodeGrsEntry(buffer, index, entry, keyStream), keyStream);
}

export function readGrsFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  const index = readGrsIndex(buffer);
  return { buffer, index };
}

function safeEntryPath(root, entryName) {
  const relative = entryName.replace(/^\/+/, '');
  const target = path.resolve(root, relative);
  const rootWithSeparator = path.resolve(root) + path.sep;
  if (target !== path.resolve(root) && !target.startsWith(rootWithSeparator)) {
    throw new GrsError(`不安全的条目路径：${entryName}`);
  }
  return target;
}

export function extractGrs(filePath, outputDir, options = {}) {
  const { buffer, index } = readGrsFile(filePath);
  const keyStream = options.keyStream || createKeyStream(options.seed);
  const filter = options.filter ? new RegExp(options.filter, 'i') : null;
  const written = [];
  const outputRoot = path.resolve(outputDir);
  fs.mkdirSync(outputRoot, { recursive: true });

  for (const entry of index.entries) {
    if (filter && !filter.test(entry.name)) {
      continue;
    }
    const target = safeEntryPath(outputRoot, entry.name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const data = options.resourceDecode
      ? decodeGrsResource(buffer, index, entry, keyStream)
      : decodeGrsEntry(buffer, index, entry, keyStream);
    fs.writeFileSync(target, data);
    written.push({
      name: entry.name,
      path: target,
      size: data.length,
      timestamp: entry.timestamp,
    });
  }

  return { index, written };
}

