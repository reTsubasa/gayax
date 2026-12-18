#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractVmdkFiles } from './import-gayax-patrol-nodes.js';
import { parseLegacyFrm } from './legacy-mysql.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..');
const REPO_ROOT = path.resolve(PROJECT_ROOT, '..');
const SCRIPT_RELATIVE_PATH = 'gayax-web/scripts/verify-e115-runtime-camera-door-quest.mjs';
const OUTPUT_DIRECTORY_RELATIVE = 'gayax-web/output/reverse-e115-runtime-camera-door-quest';
const OUTPUT_DIRECTORY = path.join(PROJECT_ROOT, 'output', 'reverse-e115-runtime-camera-door-quest');
const WRITE_MODE = process.argv.includes('--write');
const SECTOR_BYTES = 512;
const EXT3_MAGIC = 0xef53;

const ROUND = Object.freeze({
  date: '2026-12-18',
  round: 63,
  evidenceId: 'E115',
  issue: '#62',
  routes: Object.freeze({
    primary: Object.freeze(['RR-07', 'RR-14']),
    related: Object.freeze(['RR-07-U09', 'RR-07-U06', 'RR-07-U03', 'RR-14-U06']),
  }),
  title: '运行态残余相机 D3D 门 Event 与 QST 数据库重放',
  status: 'B-partial',
});

const SCHEMA_ID = 'gayax-e115-runtime-camera-door-quest-evidence-v1';
const OUTPUT_NAMES = Object.freeze([
  'database-truth.json',
  'evidence.json',
  'manifest.json',
  'replay-contract.json',
  'runtime-evidence.json',
  'source-identity.json',
]);
const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);

const SERVER_ROOT = process.env.GAYAX_E115_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E115_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const ZONED_DIRECTORY = path.join(SERVER_ROOT, 'game', 'newworld', 'zoned');
const QST_DIRECTORY = path.join(ZONED_DIRECTORY, 'qst_files');
const VMDK_DIRECTORY = process.env.GAYAX_E115_VMDK_DIR
  ? path.resolve(process.env.GAYAX_E115_VMDK_DIR)
  : path.join(
      REPO_ROOT,
      'Gayax辉煌服务端',
      'Gayax辉煌服务端',
      'Red Hat Linux',
      'Red Hat Linux',
    );
const CLIENT_PATH = process.env.GAYAX_E115_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E115_CLIENT_BIN)
  : path.join(REPO_ROOT, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');

const assertions = [];
const assertionIds = new Set();

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 1) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function assert(category, id, condition, detail) {
  const passed = Boolean(condition);
  if (assertionIds.has(id)) {
    throw new Error(`Duplicate assertion id: ${id}`);
  }
  assertionIds.add(id);
  assertions.push({ category, id, passed, detail });
  if (!passed) {
    throw new Error(`${id}: ${detail}`);
  }
}

function assertEqual(category, id, actual, expected) {
  assert(
    category,
    id,
    actual === expected,
    `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}

function assertDeepEqual(category, id, actual, expected) {
  assertEqual(category, id, canonicalJson(actual), canonicalJson(expected));
}

function assertContainsBytes(category, id, buffer, patternHex) {
  const haystack = buffer.toString('hex');
  const needle = patternHex.toLowerCase().replace(/\s+/gu, '');
  assert(category, id, haystack.includes(needle), `${needle} present in ${buffer.length} B slice`);
}

function artifactFromBuffer(logicalPath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function canonicalArtifact(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function toSafeNumber(value, label) {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`${label} exceeds Number.MAX_SAFE_INTEGER`);
  }
  return Number(value);
}

function readExact(fd, buffer, offset, length, position) {
  let total = 0;
  while (total < length) {
    const count = fs.readSync(fd, buffer, offset + total, length - total, position + total);
    if (count === 0) throw new Error(`Unexpected EOF at ${position + total}`);
    total += count;
  }
}

class RawSparseExtent {
  constructor(filePath, descriptorSectors) {
    this.filePath = filePath;
    this.fd = fs.openSync(filePath, 'r');
    this.grainCache = new Map();
    this.grainTableCache = new Map();
    try {
      const header = Buffer.alloc(SECTOR_BYTES);
      readExact(this.fd, header, 0, SECTOR_BYTES, 0);
      if (header.toString('ascii', 0, 4) !== 'KDMV') {
        throw new Error(`Invalid sparse VMDK extent: ${filePath}`);
      }
      this.physicalBytes = fs.statSync(filePath).size;
      this.capacity = toSafeNumber(header.readBigUInt64LE(12), 'capacity');
      this.grainSectors = toSafeNumber(header.readBigUInt64LE(20), 'grain sectors');
      this.gtesPerGrainTable = header.readUInt32LE(44);
      this.grainDirectoryOffset =
        toSafeNumber(header.readBigUInt64LE(56), 'grain directory offset') * SECTOR_BYTES;
      if (this.capacity !== descriptorSectors) {
        throw new Error(`VMDK capacity mismatch: ${filePath}`);
      }
      this.grainBytes = this.grainSectors * SECTOR_BYTES;
      this.bytes = this.capacity * SECTOR_BYTES;
    } catch (error) {
      fs.closeSync(this.fd);
      throw error;
    }
  }

  close() {
    if (this.fd !== null) {
      fs.closeSync(this.fd);
      this.fd = null;
    }
  }

  readAt(offset, size) {
    const buffer = Buffer.alloc(size);
    readExact(this.fd, buffer, 0, size, offset);
    return buffer;
  }

  grainTable(group) {
    if (this.grainTableCache.has(group)) return this.grainTableCache.get(group);
    const entry = this.readAt(this.grainDirectoryOffset + group * 4, 4);
    const tableSector = entry.readUInt32LE(0);
    let table = null;
    if (tableSector !== 0 && tableSector !== 1) {
      const raw = this.readAt(tableSector * SECTOR_BYTES, this.gtesPerGrainTable * 4);
      table = new Uint32Array(raw.buffer, raw.byteOffset, this.gtesPerGrainTable).slice();
    }
    this.grainTableCache.set(group, table);
    return table;
  }

  grain(grainIndex) {
    if (this.grainCache.has(grainIndex)) return this.grainCache.get(grainIndex);
    const group = Math.floor(grainIndex / this.gtesPerGrainTable);
    const withinGroup = grainIndex % this.gtesPerGrainTable;
    const table = this.grainTable(group);
    let data = null;
    if (table) {
      const entry = table[withinGroup];
      if (entry !== 0 && entry !== 1) {
        data = this.readAt((entry & ~1) * SECTOR_BYTES, this.grainBytes);
      }
    }
    if (this.grainCache.size >= 512) this.grainCache.clear();
    this.grainCache.set(grainIndex, data);
    return data;
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(`Sparse extent out of range: ${offset}+${size}/${this.bytes}`);
    }
    const output = Buffer.alloc(size);
    let position = offset;
    let written = 0;
    while (written < size) {
      const grainIndex = Math.floor(position / this.grainBytes);
      const withinGrain = position % this.grainBytes;
      const take = Math.min(size - written, this.grainBytes - withinGrain);
      const grain = this.grain(grainIndex);
      if (grain) grain.copy(output, written, withinGrain, withinGrain + take);
      position += take;
      written += take;
    }
    return output;
  }
}

class RawVmdkDisk {
  constructor(directory) {
    const descriptors = fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => name.toLowerCase().endsWith('.vmdk') && !/-s\d+\.vmdk$/iu.test(name))
      .sort();
    if (descriptors.length !== 1) {
      throw new Error(`Expected one VMDK descriptor, found ${descriptors.length}`);
    }
    this.descriptorName = descriptors[0];
    const lines = fs.readFileSync(path.join(directory, this.descriptorName), 'utf8').split(/\r?\n/u);
    this.extents = [];
    for (const rawLine of lines) {
      const match = /^RW\s+(\d+)\s+SPARSE\s+"([^"]+)"/iu.exec(rawLine.trim());
      if (match) {
        this.extents.push(
          new RawSparseExtent(path.join(directory, match[2]), Number(match[1])),
        );
      }
    }
    if (this.extents.length === 0) throw new Error('VMDK descriptor has no sparse extents');
    this.extentBytes = this.extents[0].bytes;
    this.bytes = this.extents.reduce((total, extent) => total + extent.bytes, 0);
  }

  close() {
    for (const extent of this.extents) extent.close();
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(`VMDK out of range: ${offset}+${size}/${this.bytes}`);
    }
    const chunks = [];
    let position = offset;
    let remaining = size;
    while (remaining > 0) {
      const extentIndex = Math.floor(position / this.extentBytes);
      const withinExtent = position % this.extentBytes;
      const take = Math.min(remaining, this.extentBytes - withinExtent);
      chunks.push(this.extents[extentIndex].read(withinExtent, take));
      position += take;
      remaining -= take;
    }
    return Buffer.concat(chunks, size);
  }
}

function readPartitions(disk) {
  const mbr = disk.read(0, SECTOR_BYTES);
  return Array.from({ length: 4 }, (_, index) => {
    const offset = 446 + index * 16;
    return {
      index: index + 1,
      type: mbr[offset + 4],
      startLba: mbr.readUInt32LE(offset + 8),
      sectors: mbr.readUInt32LE(offset + 12),
    };
  }).filter((partition) => partition.type !== 0 && partition.sectors > 0);
}

class RawExt3 {
  constructor(disk, partition) {
    this.disk = disk;
    this.partition = partition;
    this.base = partition.startLba * SECTOR_BYTES;
    this.blockCache = new Map();
    this.directoryCache = new Map();
    this.rawDirectoryCache = new Map();
    this.inodeCache = new Map();
    const superblock = disk.read(this.base + 1024, 1024);
    if (superblock.readUInt16LE(56) !== EXT3_MAGIC) {
      throw new Error(`Partition ${partition.index} is not ext2/ext3`);
    }
    this.inodesCount = superblock.readUInt32LE(0);
    this.blocksCount = superblock.readUInt32LE(4);
    this.firstDataBlock = superblock.readUInt32LE(20);
    this.blockSize = 1024 << superblock.readUInt32LE(24);
    this.inodesPerGroup = superblock.readUInt32LE(40);
    const revision = superblock.readUInt32LE(76);
    this.inodeSize = revision >= 1 ? superblock.readUInt16LE(88) : 128;
    this.groupTableOffset = this.base + (this.firstDataBlock + 1) * this.blockSize;
  }

  metadata() {
    return {
      partition: {
        index: this.partition.index,
        startLba: this.partition.startLba,
        sectors: this.partition.sectors,
      },
      filesystem: {
        type: 'ext2/ext3',
        blockSize: this.blockSize,
        inodeSize: this.inodeSize,
        inodesCount: this.inodesCount,
        blocksCount: this.blocksCount,
      },
    };
  }

  readBlock(block) {
    if (block === 0) return Buffer.alloc(this.blockSize);
    if (this.blockCache.has(block)) return this.blockCache.get(block);
    const data = this.disk.read(this.base + block * this.blockSize, this.blockSize);
    if (this.blockCache.size >= 256) this.blockCache.clear();
    this.blockCache.set(block, data);
    return data;
  }

  readInode(inodeNumber) {
    if (this.inodeCache.has(inodeNumber)) return this.inodeCache.get(inodeNumber);
    if (inodeNumber < 1 || inodeNumber > this.inodesCount) {
      throw new RangeError(`Inode out of range: ${inodeNumber}`);
    }
    const group = Math.floor((inodeNumber - 1) / this.inodesPerGroup);
    const index = (inodeNumber - 1) % this.inodesPerGroup;
    const descriptor = this.disk.read(this.groupTableOffset + group * 32, 32);
    const inodeTableBlock = descriptor.readUInt32LE(8);
    const raw = this.disk.read(
      this.base + inodeTableBlock * this.blockSize + index * this.inodeSize,
      this.inodeSize,
    );
    let size = raw.readUInt32LE(4);
    if (this.inodeSize >= 112) size += raw.readUInt32LE(108) * 2 ** 32;
    const inode = {
      inode: inodeNumber,
      size,
      pointers: Array.from({ length: 15 }, (_, position) => raw.readUInt32LE(40 + position * 4)),
    };
    this.inodeCache.set(inodeNumber, inode);
    return inode;
  }

  *indirectBlocks(block, level) {
    if (block === 0) return;
    const raw = this.readBlock(block);
    for (let index = 0; index < this.blockSize / 4; index += 1) {
      const child = raw.readUInt32LE(index * 4);
      if (child === 0) yield 0;
      else if (level === 1) yield child;
      else yield* this.indirectBlocks(child, level - 1);
    }
  }

  readInodeData(inodeNumber) {
    const inode = this.readInode(inodeNumber);
    const neededBlocks = Math.ceil(inode.size / this.blockSize);
    const blocks = [];
    for (const pointer of inode.pointers.slice(0, 12)) {
      if (blocks.length >= neededBlocks) break;
      blocks.push(pointer);
    }
    for (const [pointer, level] of [
      [inode.pointers[12], 1],
      [inode.pointers[13], 2],
      [inode.pointers[14], 3],
    ]) {
      if (blocks.length >= neededBlocks) break;
      if (pointer === 0) continue;
      for (const block of this.indirectBlocks(pointer, level)) {
        if (blocks.length >= neededBlocks) break;
        blocks.push(block);
      }
    }
    const output = Buffer.alloc(neededBlocks * this.blockSize);
    blocks.forEach((block, index) => {
      this.readBlock(block).copy(output, index * this.blockSize);
    });
    return output.subarray(0, inode.size);
  }

  listRawDirectory(inodeNumber) {
    if (this.rawDirectoryCache.has(inodeNumber)) {
      return this.rawDirectoryCache.get(inodeNumber);
    }
    const data = this.readInodeData(inodeNumber);
    const entries = [];
    let position = 0;
    while (position + 8 <= data.length) {
      const childInode = data.readUInt32LE(position);
      const recordLength = data.readUInt16LE(position + 4);
      const nameLength = data[position + 6];
      const fileType = data[position + 7];
      if (recordLength < 8 || position + recordLength > data.length) {
        throw new Error(`Corrupt ext3 directory record in inode ${inodeNumber}`);
      }
      if (childInode !== 0) {
        const name = data.toString('utf8', position + 8, position + 8 + nameLength);
        if (name !== '.' && name !== '..') entries.push({ name, inode: childInode, fileType });
      } else {
        const name = data.toString('utf8', position + 8, position + 8 + nameLength);
        if (name !== '' && name !== '.' && name !== '..') {
          entries.push({ name, inode: 0, fileType });
        }
      }
      position += recordLength;
    }
    this.rawDirectoryCache.set(inodeNumber, entries);
    return entries;
  }

  listDirectory(inodeNumber) {
    if (this.directoryCache.has(inodeNumber)) return this.directoryCache.get(inodeNumber);
    const entries = new Map();
    for (const entry of this.listRawDirectory(inodeNumber)) {
      if (entry.inode !== 0) entries.set(entry.name, entry);
    }
    this.directoryCache.set(inodeNumber, entries);
    return entries;
  }

  resolve(filePath) {
    let inode = 2;
    for (const component of filePath.split('/').filter(Boolean)) {
      const entry = this.listDirectory(inode).get(component);
      if (!entry) throw new Error(`ext3 path missing: ${filePath}/${component}`);
      inode = entry.inode;
    }
    return inode;
  }

  readFile(filePath) {
    return this.readInodeData(this.resolve(filePath));
  }
}

function directoryRows(fileSystem, directoryPath) {
  const directoryInode = fileSystem.resolve(directoryPath);
  return fileSystem.listRawDirectory(directoryInode)
    .map((entry) => {
      const size = entry.inode === 0 ? 0 : fileSystem.readInode(entry.inode).size;
      return { name: entry.name, inode: entry.inode, fileType: entry.fileType, size };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

function countOccurrences(buffer, needle) {
  const needleBuffer = Buffer.from(needle, 'latin1');
  let count = 0;
  let position = 0;
  while (position <= buffer.length - needleBuffer.length) {
    const found = buffer.indexOf(needleBuffer, position);
    if (found < 0) break;
    count += 1;
    position = found + needleBuffer.length;
  }
  return count;
}

function lineHits(buffer, needles) {
  const hits = [];
  let start = 0;
  let lineNumber = 1;
  while (start <= buffer.length) {
    const newline = buffer.indexOf(0x0a, start);
    const endExclusive = newline < 0 ? buffer.length : newline + 1;
    const textEnd = newline < 0 ? buffer.length : newline;
    const text = buffer.toString('latin1', start, textEnd);
    for (const needle of needles) {
      if (text.includes(needle)) {
        hits.push({
          line: lineNumber,
          lineByteStart: start,
          lineByteEndInclusive: endExclusive - 1,
          lineLength: endExclusive - start,
          offset: start + text.indexOf(needle),
          text,
          matchedToken: needle,
        });
      }
    }
    if (newline < 0) break;
    start = endExclusive;
    lineNumber += 1;
  }
  return hits;
}

function parseQst(text, fileName) {
  const blocks = [];
  let current = [];
  for (const rawLine of text.split(/\r?\n/u)) {
    if (rawLine.trim() === '#') {
      if (current.some((line) => !line.trim().startsWith('#'))) blocks.push(current);
      current = [];
    } else {
      current.push(rawLine);
    }
  }
  if (current.some((line) => !line.trim().startsWith('#'))) blocks.push(current);
  const parsedBlocks = blocks.map((lines) => {
    const fields = [];
    for (const line of lines) {
      const withoutComments = line.replace(/\s*#.*$/u, '');
      for (const match of withoutComments.matchAll(/\{([^{}=]+)=([^{}]*)\}/gu)) {
        fields.push({ key: match[1].trim(), value: match[2] });
      }
    }
    return fields;
  });
  const headerFields = parsedBlocks[0] ?? [];
  const header = Object.fromEntries(headerFields.map((field) => [field.key, field.value]));
  const steps = parsedBlocks.slice(1).map((fields, index) => {
    const map = Object.fromEntries(fields.map((field) => [field.key, field.value]));
    const inputTypeRaw = map.inputtype ?? null;
    return {
      ordinal: index + 1,
      questStep: map.queststep ?? null,
      quester: map.quester === undefined ? null : Number(map.quester),
      inputTypeRaw,
      inputTypeAlias: inputTypeRaw === 'item' ? 'giveitem' : inputTypeRaw,
      flags: {
        uselast: (map.queststep ?? '').includes('uselast'),
        cancel: (map.queststep ?? '').includes('cancel'),
        done: (map.queststep ?? '').includes('done'),
      },
      answer: map.answer ?? null,
      question: map.question ?? null,
      inputarg: map.inputarg ?? null,
      rewardKeys: Object.keys(map)
        .filter((key) => key.startsWith('reward'))
        .sort(),
    };
  });
  return {
    fileName,
    header: {
      questid: Number(header.questid),
      characteristics: header.characteristics ?? null,
      repeatable: header.characteristics === 'repeatable',
      providing: header.providing ?? null,
      execndcharlevel: header.execndcharlevel ?? null,
      execndrace: header.execndrace ?? null,
      execndclass: header.execndclass ?? null,
      rewardexp: header.rewardexp === undefined ? null : Number(header.rewardexp),
      rewardmoney: header.rewardmoney === undefined ? null : Number(header.rewardmoney),
      rewarditem: header.rewarditem === undefined ? null : Number(header.rewarditem),
      keys: Object.keys(header).sort(),
    },
    steps,
    inputTypeAliases: steps.map((step) => step.inputTypeAlias),
    flagCensus: {
      uselast: steps.filter((step) => step.flags.uselast).length,
      cancel: steps.filter((step) => step.flags.cancel).length,
      done: steps.filter((step) => step.flags.done).length,
    },
    rewardFieldCensus: {
      rewardadvnexp: steps.filter((step) => step.rewardKeys.includes('rewardadvnexp')).length,
      warexp: steps.filter((step) => step.rewardKeys.includes('warexp')).length,
      rewardart: steps.filter((step) => step.rewardKeys.includes('rewardart')).length,
    },
  };
}

const INPUT_SPECS = Object.freeze([
  {
    id: 'client_bin',
    role: 'client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    absolutePath: CLIENT_PATH,
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    id: 'vmdk_descriptor',
    role: 'vmdk-descriptor',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
    absolutePath: path.join(VMDK_DIRECTORY, 'Red Hat Linux.vmdk'),
    bytes: 1_887,
    sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  },
  {
    id: 'vmx',
    role: 'vmware-configuration',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmx',
    absolutePath: path.join(VMDK_DIRECTORY, 'Red Hat Linux.vmx'),
    bytes: 2_975,
    sha256: 'a156fd85755e3972f5c080af60c48f990ed63992cbd25666b63d4d5e61fb4b10',
  },
  {
    id: 'vmware_log',
    role: 'vmware-lifecycle-log',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/vmware.log',
    absolutePath: path.join(VMDK_DIRECTORY, 'vmware.log'),
    bytes: 209_798,
    sha256: '7f8151d9463460412f04e833f2909125c10da790bca068b1834c5232e03646bc',
  },
  {
    id: 'qst_100',
    role: 'snapshot-qst-source',
    logicalPath: 'server/home/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    absolutePath: path.join(QST_DIRECTORY, '100.providing_stone_head.qst'),
    bytes: 1_618,
    sha256: '1f04c2fb6ebfad419abfa33f3345c26af694e36b18354404b9499d77692c5bc7',
  },
  {
    id: 'qst_124',
    role: 'snapshot-qst-source',
    logicalPath: 'server/home/game/newworld/zoned/qst_files/124.ita_errand.qst',
    absolutePath: path.join(QST_DIRECTORY, '124.ita_errand.qst'),
    bytes: 2_150,
    sha256: '9c50862665e4df87c439d60f40568348f6656acc56b55b2ea9b385b4ae7e845a',
  },
  {
    id: 'qst_125',
    role: 'snapshot-qst-source',
    logicalPath: 'server/home/game/newworld/zoned/qst_files/125.mito_training.qst',
    absolutePath: path.join(QST_DIRECTORY, '125.mito_training.qst'),
    bytes: 1_887,
    sha256: '4933165c948efc2c4e89c98237fdfbcf582a9aec57d51d6f3e91230a80ccb874',
  },
  {
    id: 'qst_manual',
    role: 'qst-tool-manual',
    logicalPath: 'server/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
    absolutePath: path.join(QST_DIRECTORY, 'qsttool_manual.txt'),
    bytes: 7_521,
    sha256: 'd36f84d0738a8db940f165188d55b938840a2219018e45605c7d78978b15c3bb',
  },
  {
    id: 'chardev_sql',
    role: 'canonical-ddl',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'CharDev',
      'CharDev.sql',
    ),
    bytes: 73_761,
    sha256: '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  },
  {
    id: 'patrol_import_helper',
    role: 'shared-vmdk-extractor',
    logicalPath: 'gayax-web/scripts/import-gayax-patrol-nodes.js',
    absolutePath: path.join(PROJECT_ROOT, 'scripts', 'import-gayax-patrol-nodes.js'),
    bytes: 24_401,
    sha256: '5e8726dd1ca31fa06f566ad75014ec87e633f15701a811726cf04f176dbbdbe3',
  },
  {
    id: 'legacy_mysql_helper',
    role: 'shared-frm-parser',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    absolutePath: path.join(PROJECT_ROOT, 'scripts', 'legacy-mysql.js'),
    bytes: 8_474,
    sha256: '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  },
  {
    id: 'e112_verifier',
    role: 'frozen-upstream-verifier',
    logicalPath: 'gayax-web/scripts/verify-e112-camera-scene-d3d-door-linkmob.mjs',
    absolutePath: path.join(
      PROJECT_ROOT,
      'scripts',
      'verify-e112-camera-scene-d3d-door-linkmob.mjs',
    ),
    bytes: 162_357,
    sha256: 'a5caf9dc84a0b306f3a20d621b065cc34e3d184740c15a07ff1f93e38f71a48a',
  },
  {
    id: 'e112_evidence',
    role: 'frozen-upstream-evidence',
    logicalPath: 'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
    absolutePath: path.join(
      PROJECT_ROOT,
      'output',
      'reverse-e112-camera-door-linkmob',
      'evidence.json',
    ),
    bytes: 504_690,
    sha256: '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
  },
  {
    id: 'e112_manifest',
    role: 'frozen-upstream-manifest',
    logicalPath: 'gayax-web/output/reverse-e112-camera-door-linkmob/manifest.json',
    absolutePath: path.join(
      PROJECT_ROOT,
      'output',
      'reverse-e112-camera-door-linkmob',
      'manifest.json',
    ),
    bytes: 2_783,
    sha256: '2a30f6d77101b3d54a23b33e994651aa3ee143bd72e4fd2c1d21d40fefce94c9',
  },
  {
    id: 'e112_report',
    role: 'frozen-upstream-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-62-RR-07-U09-U06-U03-E112-相机NiSort场景D3D门请求LinkMob数据静态闭环.md',
    absolutePath: path.join(
      REPO_ROOT,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-62-RR-07-U09-U06-U03-E112-相机NiSort场景D3D门请求LinkMob数据静态闭环.md',
    ),
    bytes: 36_171,
    sha256: '5ecec9d862a664c8af0587c9d71b6637fc7bf7a85f5cb35825e698305b5e0652',
  },
  {
    id: 'e114_verifier',
    role: 'frozen-upstream-verifier',
    logicalPath: 'gayax-web/scripts/verify-quest-engine-contract.mjs',
    absolutePath: path.join(PROJECT_ROOT, 'scripts', 'verify-quest-engine-contract.mjs'),
    bytes: 253_489,
    sha256: 'ef770473cf7780a4340368179e23f5572d3c1e483f3efe95ca2662511b0f279b',
  },
  {
    id: 'e114_contract',
    role: 'frozen-upstream-evidence',
    logicalPath: 'gayax-web/output/reverse-e114-quest-engine/quest-engine-contract.json',
    absolutePath: path.join(
      PROJECT_ROOT,
      'output',
      'reverse-e114-quest-engine',
      'quest-engine-contract.json',
    ),
    bytes: 75_454,
    sha256: '0b4a6af5c813261cddec2fe006ee4f76662241cfd783051985b3bfbd4300d5b3',
  },
  {
    id: 'e114_report',
    role: 'frozen-upstream-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-62-RR-14-U06-E114-任务引擎静态闭环.md',
    absolutePath: path.join(
      REPO_ROOT,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-62-RR-14-U06-E114-任务引擎静态闭环.md',
    ),
    bytes: 31_004,
    sha256: '1be7ecfc5611c83cee621c286408c3efd3c720bfea7b3e23410bd189e095469f',
  },
  {
    id: 'e114_manifest',
    role: 'frozen-upstream-manifest',
    logicalPath: 'gayax-web/output/reverse-e114-quest-engine/manifest.json',
    absolutePath: path.join(
      PROJECT_ROOT,
      'output',
      'reverse-e114-quest-engine',
      'manifest.json',
    ),
    bytes: 405_622,
    sha256: '455b2a6180016ca9bfad9e2bc05fca7fe1c700e5c4fcd80db1e285d52892e0b2',
  },
]);

function loadInput(spec) {
  assert('input', `input_exists_${spec.id}`, fs.existsSync(spec.absolutePath), spec.logicalPath);
  const bytes = fs.readFileSync(spec.absolutePath);
  const digest = sha256(bytes);
  assertEqual('input', `input_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('input', `input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    meta: {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

const loadedInputs = Object.fromEntries(
  INPUT_SPECS.map((spec) => {
    const loaded = loadInput(spec);
    return [spec.id, loaded];
  }),
);

assert(
  'snapshot',
  'snapshot_zoned_exists',
  fs.existsSync(ZONED_DIRECTORY) && fs.statSync(ZONED_DIRECTORY).isDirectory(),
  'server/home/game/newworld/zoned',
);
assert(
  'snapshot',
  'snapshot_qst_directory_exists',
  fs.existsSync(QST_DIRECTORY) && fs.statSync(QST_DIRECTORY).isDirectory(),
  'server/home/game/newworld/zoned/qst_files',
);

const SNAPSHOT_WINDOW = Object.freeze({
  startUtc: '2026-12-15T05:58:26.000Z',
  endUtc: '2026-12-15T05:58:32.000Z',
  interpretation:
    'Pre-run extraction filesystem timestamps; these are snapshot artifacts and are not historical in-game event times.',
});
for (const relativePath of [
  '',
  'qst_files',
  'qst_files/100.providing_stone_head.qst',
  'syslog.zoned199.20180721',
  'syslog.zoned299.20180716',
  'gamed.log',
]) {
  const target = path.join(ZONED_DIRECTORY, relativePath);
  const mtime = fs.statSync(target).mtime.toISOString();
  assert(
    'snapshot',
    `snapshot_mtime_window_${relativePath.replace(/[^a-z0-9]+/giu, '_') || 'zoned'}`,
    mtime >= SNAPSHOT_WINDOW.startUtc && mtime <= SNAPSHOT_WINDOW.endUtc,
    `${relativePath || 'zoned'} mtime=${mtime}`,
  );
}

const NEW_WORLD_SOURCE_SPECS = Object.freeze([
  ['newquest_frm', '/lib/mysql/NewWorld/NewQuest.frm', 5_488_729, 10_260, '5e81505e9b545ffe7772f302bb5c67082b297ba43276b80748667be70acd873b'],
  ['newquest_myd', '/lib/mysql/NewWorld/NewQuest.MYD', 5_488_731, 0, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['newquest_myi', '/lib/mysql/NewWorld/NewQuest.MYI', 5_488_730, 1_024, '1cd8429ccf0184f4fea09c032ed59b5671bc3f7932db3b3ca4fe5d34c7eb05ca'],
  ['newqueststep_frm', '/lib/mysql/NewWorld/NewQuestStep.frm', 5_488_732, 9_669, '025ec8b07e1d62e209bb150b60bc608e967c892a1adc796966316d1cb5f86e4c'],
  ['newqueststep_myd', '/lib/mysql/NewWorld/NewQuestStep.MYD', 5_488_734, 0, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['newqueststep_myi', '/lib/mysql/NewWorld/NewQuestStep.MYI', 5_488_733, 1_024, '27f83ae84a07c982bc975b9224618828c7068cdc9af9206331685622da623966'],
  ['event_frm', '/lib/mysql/NewWorld/Event.frm', 5_488_669, 9_042, '169a030cd7aa42af3b973666f4c1981c929e7cc3945c5ae770f3cc7e096c712a'],
  ['event_myd', '/lib/mysql/NewWorld/Event.MYD', 5_488_671, 0, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['event_myi', '/lib/mysql/NewWorld/Event.MYI', 5_488_670, 1_024, '7675fd6dfdc4244ba947d78d40885a47c8e6f09af14e2c5b75f5c1f07f418165'],
].map(([key, sourcePath, inode, bytes, digest]) => ({ key, path: sourcePath, inode, bytes, sha256: digest })));

const CHARDEV_SOURCE_SPECS = Object.freeze([
  {
    key: 'icharquest_frm',
    path: '/lib/mysql/CharDev/ICharQuest.frm',
    inode: 1_835_054,
    bytes: 9_324,
    sha256: '1a9f6f148f3b35d75de0b0a478889265ffb1719b886366a2b7314b3ca878e585',
  },
  {
    key: 'icharquest_myd',
    path: '/lib/mysql/CharDev/ICharQuest.MYD',
    inode: 1_835_227,
    bytes: 628,
    sha256: '11144cfad8cb2e77b7998de2044dd077652d6dab5b10960cdf4e8fbbdf59bde3',
  },
  {
    key: 'icharquest_myi',
    path: '/lib/mysql/CharDev/ICharQuest.MYI',
    inode: 1_835_226,
    bytes: 2_048,
    sha256: 'dbfc321b384632357fb26551ade141d8529256a0dd9dd3f6372a5d347134eb80',
  },
]);

const QST_SOURCE_SPECS = Object.freeze([
  {
    key: 'qst_100',
    path: '/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    name: '100.providing_stone_head.qst',
    inode: 557_060,
    bytes: 1_618,
    sha256: '1f04c2fb6ebfad419abfa33f3345c26af694e36b18354404b9499d77692c5bc7',
  },
  {
    key: 'qst_124',
    path: '/game/newworld/zoned/qst_files/124.ita_errand.qst',
    name: '124.ita_errand.qst',
    inode: 557_059,
    bytes: 2_150,
    sha256: '9c50862665e4df87c439d60f40568348f6656acc56b55b2ea9b385b4ae7e845a',
  },
  {
    key: 'qst_125',
    path: '/game/newworld/zoned/qst_files/125.mito_training.qst',
    name: '125.mito_training.qst',
    inode: 557_058,
    bytes: 1_887,
    sha256: '4933165c948efc2c4e89c98237fdfbcf582a9aec57d51d6f3e91230a80ccb874',
  },
  {
    key: 'qst_manual',
    path: '/game/newworld/zoned/qst_files/qsttool_manual.txt',
    name: 'qsttool_manual.txt',
    inode: 557_061,
    bytes: 7_521,
    sha256: 'd36f84d0738a8db940f165188d55b938840a2219018e45605c7d78978b15c3bb',
  },
]);

const newWorldExtraction = extractVmdkFiles(VMDK_DIRECTORY, NEW_WORLD_SOURCE_SPECS);
const charDevExtraction = extractVmdkFiles(VMDK_DIRECTORY, CHARDEV_SOURCE_SPECS);
const qstExtraction = extractVmdkFiles(VMDK_DIRECTORY, QST_SOURCE_SPECS);

function verifyExtractionGroup(extraction, specs, expectedPartition, groupKey) {
  assertEqual(
    'vmdk',
    `${groupKey}_descriptor_bytes`,
    extraction.source.descriptorFile.bytes,
    1_887,
  );
  assertEqual(
    'vmdk',
    `${groupKey}_descriptor_sha256`,
    extraction.source.descriptorFile.sha256,
    loadedInputs.vmdk_descriptor.meta.sha256,
  );
  assertEqual(
    'vmdk',
    `${groupKey}_selected_partition`,
    extraction.source.partition.index,
    expectedPartition.index,
  );
  assertEqual(
    'vmdk',
    `${groupKey}_partition_start`,
    extraction.source.partition.startLba,
    expectedPartition.startLba,
  );
  assertEqual(
    'vmdk',
    `${groupKey}_partition_sectors`,
    extraction.source.partition.sectors,
    expectedPartition.sectors,
  );
  assertDeepEqual(
    'vmdk',
    `${groupKey}_filesystem`,
    extraction.source.filesystem,
    {
      type: 'ext2/ext3',
      blockSize: 4_096,
      inodeSize: 128,
      inodesCount: 10_256_384,
      blocksCount: 20_480_866,
    },
  );
  for (const spec of specs) {
    const file = extraction.files[spec.key];
    assertEqual('vmdk', `vmdk_inode_${spec.key}`, file.inode, spec.inode);
    assertEqual('vmdk', `vmdk_bytes_${spec.key}`, file.buffer.length, spec.bytes);
    assertEqual('vmdk', `vmdk_sha256_${spec.key}`, sha256(file.buffer), spec.sha256);
  }
  return {
    descriptor: extraction.source.descriptor,
    descriptorFile: extraction.source.descriptorFile,
    partition: extraction.source.partition,
    filesystem: extraction.source.filesystem,
    partitions: extraction.source.partitions,
    extents: extraction.source.extents,
  };
}

const newWorldLayout = verifyExtractionGroup(
  newWorldExtraction,
  NEW_WORLD_SOURCE_SPECS,
  { index: 3, startLba: 163_943_325, sectors: 163_846_935 },
  'newworld',
);
const charDevLayout = verifyExtractionGroup(
  charDevExtraction,
  CHARDEV_SOURCE_SPECS,
  { index: 3, startLba: 163_943_325, sectors: 163_846_935 },
  'chardev',
);
const qstLayout = verifyExtractionGroup(
  qstExtraction,
  QST_SOURCE_SPECS,
  { index: 2, startLba: 96_390, sectors: 163_846_935 },
  'qst',
);

assertDeepEqual(
  'vmdk',
  'partitions_exact',
  newWorldLayout.partitions,
  [
    { index: 1, type: 131, startLba: 63, sectors: 96_327 },
    { index: 2, type: 131, startLba: 96_390, sectors: 163_846_935 },
    { index: 3, type: 131, startLba: 163_943_325, sectors: 163_846_935 },
    { index: 4, type: 15, startLba: 327_790_260, sectors: 511_059_780 },
  ],
);
assertEqual('vmdk', 'sparse_extent_count', newWorldLayout.extents.length, 32);
assertEqual('vmdk', 'qst_extent_count_matches', qstLayout.extents.length, 32);
assertDeepEqual(
  'vmdk',
  'qst_partition_metadata_matches',
  { partition: qstLayout.partition, filesystem: qstLayout.filesystem },
  { partition: { index: 2, startLba: 96_390, sectors: 163_846_935 }, filesystem: newWorldLayout.filesystem },
);
assert(
  'vmdk',
  'extent_header_identity',
  newWorldLayout.extents.every(
    (extent) => (
      extent.descriptorSectors === 26_214_400
      && extent.capacitySectors === 26_214_400
      && extent.logicalBytes === 13_421_772_800
      && extent.grainSectors === 128
      && extent.gtesPerGrainTable === 512
      && extent.headerSha256 === '34a0526b0dda81139f4a67342b7a1dde6f619cdab5319247b06936bec129efb4'
    ),
  ),
  '32 extents with shared geometry/header hash',
);

const rawDisk = new RawVmdkDisk(VMDK_DIRECTORY);
let rawFileSystemByPartition;
let zonedRows;
let qstRawDirectory;
let newWorldRawDirectory;
let snapshotCorpusEntries;
let corpusRows;
let syslogCorpusRows;
let auxiliaryCorpusRows;
let corpusAggregateHash;
let corpusCounts;
let corpusHits;
let auxiliaryManifest;
try {
  const rawPartitions = readPartitions(rawDisk);
  const gamePartition = rawPartitions.find((partition) => partition.startLba === 96_390);
  const libPartition = rawPartitions.find((partition) => partition.startLba === 163_943_325);
  assert('vmdk', 'raw_game_partition_present', Boolean(gamePartition), 'startLba=96390');
  assert('vmdk', 'raw_lib_partition_present', Boolean(libPartition), 'startLba=163943325');
  const gameFs = new RawExt3(rawDisk, gamePartition);
  const libFs = new RawExt3(rawDisk, libPartition);
  rawFileSystemByPartition = { gameFs, libFs };
  zonedRows = directoryRows(gameFs, '/game/newworld/zoned');
  qstRawDirectory = directoryRows(gameFs, '/game/newworld/zoned/qst_files');
  newWorldRawDirectory = directoryRows(libFs, '/lib/mysql/NewWorld');

  const rawQstNames = qstRawDirectory.map((entry) => entry.name);
  assertDeepEqual(
    'vmdk',
    'raw_qst_directory_exact',
    rawQstNames,
    QST_SOURCE_SPECS.map((spec) => spec.name).sort((left, right) => left.localeCompare(right)),
  );
  for (const spec of QST_SOURCE_SPECS) {
    const entry = qstRawDirectory.find((candidate) => candidate.name === spec.name);
    const buffer = gameFs.readFile(spec.path);
    assertEqual('vmdk', `raw_qst_inode_${spec.key}`, entry.inode, spec.inode);
    assertEqual('vmdk', `raw_qst_bytes_${spec.key}`, buffer.length, spec.bytes);
    assertEqual('vmdk', `raw_qst_sha_${spec.key}`, sha256(buffer), spec.sha256);
  }

  const tableBaseNames = newWorldRawDirectory
    .filter((entry) => entry.name.endsWith('.frm'))
    .map((entry) => entry.name.slice(0, -4));
  const questLikeTables = tableBaseNames
    .filter((name) => name.startsWith('Quest') || name.toUpperCase() === 'QST')
    .sort();
  assertDeepEqual(
    'database',
    'new_world_quest_like_tables_exact',
    questLikeTables,
    ['Quest', 'QuestItem', 'QuestMsg', 'Quester'],
  );
  assertEqual('database', 'new_world_qst_table_absent', tableBaseNames.includes('QST'), false);
  assertEqual('database', 'new_world_newquest_table_present', tableBaseNames.includes('NewQuest'), true);
  assertEqual('database', 'new_world_newqueststep_table_present', tableBaseNames.includes('NewQuestStep'), true);
  assertEqual('database', 'new_world_event_table_present', tableBaseNames.includes('Event'), true);

  const inodeZeroZonedRows = zonedRows.filter((entry) => entry.inode === 0);
  const liveZonedRows = zonedRows.filter((entry) => entry.inode !== 0);
  const syslogRows = zonedRows.filter((entry) => entry.name.startsWith('syslog'));
  const liveSyslogRows = syslogRows.filter((entry) => entry.inode !== 0);
  const inodeZeroSyslogs = syslogRows.filter((entry) => entry.inode === 0);
  const newSyslogs = syslogRows.filter((entry) => entry.name.endsWith('.20261216'));
  const historicalSyslogs = syslogRows.filter(
    (entry) => !entry.name.endsWith('.20261216') && entry.inode !== 0,
  );
  const preExistingSyslogs = historicalSyslogs.filter((entry) => (
    fs.existsSync(path.join(ZONED_DIRECTORY, entry.name))
  ));
  const preExistingSet = new Set(preExistingSyslogs.map((entry) => entry.name));
  const rawHistoricalTotalBytes = historicalSyslogs.reduce((total, entry) => total + entry.size, 0);
  const rawExcludingNewBytes = syslogRows
    .filter((entry) => !entry.name.endsWith('.20261216'))
    .reduce((total, entry) => total + entry.size, 0);
  const rawNewSyslogData = newSyslogs.map((entry) => {
    const buffer = gameFs.readFile(`/game/newworld/zoned/${entry.name}`);
    return {
      name: entry.name,
      inode: entry.inode,
      bytes: buffer.length,
      sha256: sha256(buffer),
      buffer,
    };
  });
  const rawNewSyslogTotalBytes = rawNewSyslogData.reduce((total, entry) => total + entry.bytes, 0);
  const rawNewSyslogCounts = Object.fromEntries(
    ['Event', 'event', 'NewQuest', 'QuestStep', 'ICharQuest', 'DoUpChangeTarget'].map((token) => [
      token,
      rawNewSyslogData.reduce((total, entry) => total + countOccurrences(entry.buffer, token), 0),
    ]),
  );
  const rawNewSyslogHits = rawNewSyslogData.flatMap((entry) => (
    lineHits(entry.buffer, ['ICharQuest', 'DoUpChangeTarget']).map((hit) => ({
      fileName: entry.name,
      ...hit,
    }))
  ));

  const unchangedFiles = [];
  const changedFiles = [];
  for (const entry of preExistingSyslogs) {
    const rawBytes = gameFs.readFile(`/game/newworld/zoned/${entry.name}`);
    const snapshotBytes = fs.readFileSync(path.join(ZONED_DIRECTORY, entry.name));
    const record = {
      name: entry.name,
      inode: entry.inode,
      rawBytes: rawBytes.length,
      snapshotBytes: snapshotBytes.length,
      rawSha256: sha256(rawBytes),
      snapshotSha256: sha256(snapshotBytes),
    };
    if (rawBytes.equals(snapshotBytes)) unchangedFiles.push(record);
    else changedFiles.push(record);
  }
  changedFiles.sort((left, right) => left.name.localeCompare(right.name));
  const expectedChangedNames = [
    'syslog.zoned000.20180722',
    'syslog.zoned121.20180722',
  ];
  const namedChanged = Object.fromEntries(
    expectedChangedNames.map((name) => [name, changedFiles.find((entry) => entry.name === name)]),
  );
  const remainingChanged = changedFiles.filter((entry) => !expectedChangedNames.includes(entry.name));

  assert(
    'raw-drift',
    'raw_zoned_dentry_count',
    liveZonedRows.length === 547,
    `${liveZonedRows.length} live dentries == 547`,
  );
  assertEqual('raw-drift', 'raw_zoned_directory_slots', zonedRows.length, 569);
  assertEqual('raw-drift', 'raw_zoned_inode0_slots', inodeZeroZonedRows.length, 22);
  assertEqual('raw-drift', 'raw_syslog_dentry_count', syslogRows.length, 134);
  assertEqual('raw-drift', 'raw_syslog_live_dentry_count', liveSyslogRows.length, 133);
  assertEqual('raw-drift', 'raw_syslog_inode0_count', inodeZeroSyslogs.length, 1);
  assertDeepEqual(
    'raw-drift',
    'raw_syslog_inode0_name',
    inodeZeroSyslogs.map((entry) => entry.name),
    ['syslog.zoned131.20180418'],
  );
  assertEqual('raw-drift', 'raw_syslog_20261216_count', newSyslogs.length, 19);
  assertEqual('raw-drift', 'raw_syslog_non_new_count', syslogRows.length - newSyslogs.length, 115);
  assertEqual('raw-drift', 'raw_syslog_historical_total_bytes', rawHistoricalTotalBytes, 104_388_895);
  assertEqual('raw-drift', 'raw_syslog_excluding_new_bytes', rawExcludingNewBytes, 104_388_895);
  assertEqual('raw-drift', 'raw_new_syslog_total_bytes', rawNewSyslogTotalBytes, 8_262_661);
  assertEqual('raw-drift', 'raw_new_syslog_icharquest_hits', rawNewSyslogCounts.ICharQuest, 2);
  assertEqual('raw-drift', 'raw_new_syslog_douphits', rawNewSyslogCounts.DoUpChangeTarget, 0);
  assertEqual('raw-drift', 'raw_new_syslog_event_upper', rawNewSyslogCounts.Event, 0);
  assertEqual('raw-drift', 'raw_new_syslog_event_lower', rawNewSyslogCounts.event, 0);
  assertEqual('raw-drift', 'raw_new_syslog_newquest', rawNewSyslogCounts.NewQuest, 0);
  assertEqual('raw-drift', 'raw_new_syslog_queststep', rawNewSyslogCounts.QuestStep, 0);
  assertEqual('raw-drift', 'raw_new_syslog_hit_count', rawNewSyslogHits.length, 2);
  const newHitExpected = [
    { fileName: 'syslog.zoned299.20261216', line: 2115, token: 'CharID=6' },
    { fileName: 'syslog.zoned399.20261216', line: 1135, token: 'CharID=5' },
  ];
  assertDeepEqual(
    'raw-drift',
    'raw_new_syslog_hit_identity',
    rawNewSyslogHits
      .map((hit) => ({
        fileName: hit.fileName,
        line: hit.line,
        token: /CharID=\d+/u.exec(hit.text)?.[0],
      }))
      .sort((left, right) => left.fileName.localeCompare(right.fileName)),
    newHitExpected,
  );
  assertEqual('raw-drift', 'snapshot_comparable_count', preExistingSyslogs.length, 114);
  assertEqual('raw-drift', 'snapshot_unchanged_count', unchangedFiles.length, 97);
  assertEqual('raw-drift', 'snapshot_changed_count', changedFiles.length, 17);
  assertEqual('raw-drift', 'snapshot_missing_inode0_count', inodeZeroSyslogs.length, 1);
  assertEqual('raw-drift', 'snapshot_missing_new_count', newSyslogs.length, 19);
  assertEqual(
    'raw-drift',
    'raw_newset_absent_from_snapshot',
    rawNewSyslogData.every((entry) => !preExistingSet.has(entry.name)),
    true,
  );
  assertEqual('raw-drift', 'named_zero_growth_raw_bytes', namedChanged['syslog.zoned000.20180722'].rawBytes, 46_182);
  assertEqual('raw-drift', 'named_zero_growth_snapshot_bytes', namedChanged['syslog.zoned000.20180722'].snapshotBytes, 46_093);
  assertEqual('raw-drift', 'named_large_growth_raw_bytes', namedChanged['syslog.zoned121.20180722'].rawBytes, 47_270);
  assertEqual('raw-drift', 'named_large_growth_snapshot_bytes', namedChanged['syslog.zoned121.20180722'].snapshotBytes, 1_233);
  assertEqual('raw-drift', 'other_zero_growth_count', remainingChanged.length, 15);
  assert(
    'raw-drift',
    'other_zero_growth_shape',
    remainingChanged.every(
      (entry) => (
        entry.snapshotBytes === 0
        && entry.rawBytes >= 3_809
        && entry.rawBytes <= 148_961
      ),
    ),
    '15 files: snapshot 0 B -> raw 3,809..148,961 B',
  );

  snapshotCorpusEntries = fs.readdirSync(ZONED_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => (
      name.startsWith('syslog')
      || ['.gamed.9DRdqx', '.gamed.ztXT6N', 'gamed.log', 'gamed.out', 'zoned000.log'].includes(name)
    ))
    .sort((left, right) => left.localeCompare(right));
  corpusRows = snapshotCorpusEntries.map((name) => {
    const buffer = fs.readFileSync(path.join(ZONED_DIRECTORY, name));
    return { name, bytes: buffer.length, sha256: sha256(buffer), buffer };
  });
  syslogCorpusRows = corpusRows.filter((row) => row.name.startsWith('syslog'));
  auxiliaryCorpusRows = corpusRows.filter((row) => !row.name.startsWith('syslog'));
  corpusAggregateHash = sha256(
    JSON.stringify(
      corpusRows
        .slice()
        .sort((left, right) => left.name.localeCompare(right.name))
        .map(({ name, bytes, sha256: digest }) => ({ name, bytes, sha256: digest })),
    ),
  );
  corpusCounts = Object.fromEntries(
    ['Event', 'event', 'NewQuest', 'QuestStep', 'ICharQuest', 'DoUpChangeTarget'].map((token) => [
      token,
      corpusRows.reduce((total, row) => total + countOccurrences(row.buffer, token), 0),
    ]),
  );
  corpusHits = corpusRows.flatMap((row) => (
    lineHits(row.buffer, ['DoUpChangeTarget', 'ICharQuest']).map((hit) => ({
      fileName: row.name,
      fileBytes: row.bytes,
      fileSha256: row.sha256,
      ...hit,
    }))
  ));
  auxiliaryManifest = Object.fromEntries(
    auxiliaryCorpusRows.map((row) => [
      row.name,
      {
        bytes: row.bytes,
        sha256: row.sha256,
        evidenceClass:
          ['.gamed.ztXT6N', 'gamed.out'].includes(row.name)
            ? 'binary-or-mixed-artifact'
            : 'text-or-auxiliary-log',
      },
    ]),
  );
  assertEqual('corpus', 'snapshot_corpus_total_files', corpusRows.length, 119);
  assertEqual('corpus', 'snapshot_corpus_syslog_files', syslogCorpusRows.length, 114);
  assertEqual('corpus', 'snapshot_corpus_auxiliary_files', auxiliaryCorpusRows.length, 5);
  assertEqual(
    'corpus',
    'snapshot_corpus_syslog_bytes',
    syslogCorpusRows.reduce((total, row) => total + row.bytes, 0),
    103_435_037,
  );
  assertEqual(
    'corpus',
    'snapshot_corpus_total_bytes',
    corpusRows.reduce((total, row) => total + row.bytes, 0),
    103_795_556,
  );
  assertEqual(
    'corpus',
    'snapshot_corpus_aggregate_sha256',
    corpusAggregateHash,
    '217317d9d59f5272b0a07b4c04d59a46ede8af4a519f65ca290612a5312ab479',
  );
  assertDeepEqual(
    'corpus',
    'snapshot_corpus_auxiliary_sizes',
    Object.fromEntries(Object.entries(auxiliaryManifest).map(([name, meta]) => [name, meta.bytes])),
    {
      '.gamed.9DRdqx': 0,
      '.gamed.ztXT6N': 318_017,
      'gamed.log': 2_067,
      'gamed.out': 39_534,
      'zoned000.log': 901,
    },
  );
  assertDeepEqual(
    'corpus',
    'snapshot_corpus_token_counts',
    corpusCounts,
    {
      Event: 0,
      event: 0,
      NewQuest: 0,
      QuestStep: 0,
      ICharQuest: 2,
      DoUpChangeTarget: 1,
    },
  );
  assertEqual('corpus', 'snapshot_corpus_hit_count', corpusHits.length, 3);
  const corpusHitSummary = corpusHits
    .map((hit) => ({
      fileName: hit.fileName,
      line: hit.line,
      offset: hit.offset,
      lineByteStart: hit.lineByteStart,
      lineByteEndInclusive: hit.lineByteEndInclusive,
      text: hit.text,
    }))
    .sort((left, right) => {
      const nameOrder = left.fileName.localeCompare(right.fileName);
      return nameOrder === 0 ? left.line - right.line : nameOrder;
    });
  assertDeepEqual(
    'corpus',
    'snapshot_corpus_exact_hits',
    corpusHitSummary,
    [
      {
        fileName: 'syslog.zoned199.20180721',
        line: 8299,
        offset: 430_147,
        lineByteStart: 430_131,
        lineByteEndInclusive: 430_198,
        text: 'Jul 22 01:11:08 DoUpChangeTarget(): target spawn(id=2122) not found',
      },
      {
        fileName: 'syslog.zoned299.20180716',
        line: 2204,
        offset: 178_362,
        lineByteStart: 178_315,
        lineByteEndInclusive: 178_410,
        text: 'Jul 16 03:46:52 <SYSERR> CharID=3 not found on ICharQuest, insert new one and initialized to 0.',
      },
      {
        fileName: 'syslog.zoned299.20180716',
        line: 6248,
        offset: 463_400,
        lineByteStart: 463_353,
        lineByteEndInclusive: 463_448,
        text: 'Jul 16 20:21:22 <SYSERR> CharID=4 not found on ICharQuest, insert new one and initialized to 0.',
      },
    ],
  );
  assertEqual(
    'corpus',
    'snapshot_corpus_syslog199_file',
    syslogCorpusRows.find((row) => row.name === 'syslog.zoned199.20180721').sha256,
    '5bfa951764491303faa320fa70f908dd12dc1dd311ff64207d2d92c2dc956c57',
  );
  assertEqual(
    'corpus',
    'snapshot_corpus_syslog299_file',
    syslogCorpusRows.find((row) => row.name === 'syslog.zoned299.20180716').sha256,
    '11d92fd2d0baf88ed8f651c00e216c87a5fb224a8aedd4ed3948bd173b653f1f',
  );

  var rawEvidence = {
    dentryCensus: {
      liveDentries: liveZonedRows.length,
      rawDirectorySlotsIncludingInodeZero: zonedRows.length,
      deletedInodeZeroSlots: inodeZeroZonedRows.length,
      deletedInodeZeroNames: inodeZeroZonedRows.map((entry) => entry.name),
      syslog: syslogRows.length,
      syslogLiveDentries: liveSyslogRows.length,
      syslogInodeZero: inodeZeroSyslogs.length,
      syslogInodeZeroNames: inodeZeroSyslogs.map((entry) => entry.name),
      syslog20261216: newSyslogs.length,
      syslogNon20261216: syslogRows.length - newSyslogs.length,
      syslogHistoricalTotalBytes: rawHistoricalTotalBytes,
      syslogExcluding20261216Bytes: rawExcludingNewBytes,
    },
    snapshotComparison: {
      comparable: preExistingSyslogs.length,
      unchanged: unchangedFiles.length,
      changed: changedFiles.length,
      absentInodeZero: inodeZeroSyslogs.length,
      absentNew20261216: newSyslogs.length,
      changedFiles,
      namedChanged: Object.fromEntries(
        Object.entries(namedChanged).map(([name, entry]) => [
          name,
          {
            inode: entry.inode,
            rawBytes: entry.rawBytes,
            snapshotBytes: entry.snapshotBytes,
            rawSha256: entry.rawSha256,
            snapshotSha256: entry.snapshotSha256,
          },
        ]),
      ),
      otherZeroToNonzeroCount: remainingChanged.length,
      otherZeroToNonzeroRawBytesRange: {
        min: Math.min(...remainingChanged.map((entry) => entry.rawBytes)),
        max: Math.max(...remainingChanged.map((entry) => entry.rawBytes)),
      },
      interpretation:
        'The raw disk is a post-host-run state containing 2026 files and mutations; the pre-run extraction snapshot remains the evidence basis for the 2018 continuity corpus.',
    },
    new20261216: {
      fileCount: rawNewSyslogData.length,
      totalBytes: rawNewSyslogTotalBytes,
      tokenCounts: rawNewSyslogCounts,
      files: rawNewSyslogData.map(({ name, inode, bytes, sha256: digest }) => ({
        name,
        inode,
        bytes,
        sha256: digest,
      })),
      hits: rawNewSyslogHits,
    },
    qstDirectory: qstRawDirectory,
    questLikeTables,
  };
} finally {
  rawDisk.close();
}

function schemaSummary(extraction, prefix, expected) {
  const frm = extraction.files[`${prefix}_frm`];
  const myd = extraction.files[`${prefix}_myd`];
  const myi = extraction.files[`${prefix}_myi`];
  const definition = parseLegacyFrm(frm.buffer);
  assertEqual('database', `${prefix}_mysql_version`, definition.mysqlVersionId, expected.mysqlVersionId);
  assertEqual('database', `${prefix}_io_size`, definition.ioSize, expected.ioSize);
  assertEqual('database', `${prefix}_record_length`, definition.recordLength, expected.recordLength);
  assertEqual('database', `${prefix}_column_count`, definition.columns.length, expected.columnCount);
  assertEqual('database', `${prefix}_physical_rows`, myd.buffer.length / definition.recordLength, expected.rows);
  assertEqual('database', `${prefix}_myd_bytes`, myd.buffer.length, expected.mydBytes);
  const columnByName = Object.fromEntries(definition.columns.map((column) => [column.name, column]));
  for (const [name, offset] of Object.entries(expected.offsets ?? {})) {
    assertEqual('database', `${prefix}_offset_${name}`, columnByName[name]?.dataOffset, offset);
  }
  return {
    table: expected.table,
    files: {
      frm: {
        path: frm.path,
        inode: frm.inode,
        bytes: frm.buffer.length,
        sha256: sha256(frm.buffer),
      },
      myd: {
        path: myd.path,
        inode: myd.inode,
        bytes: myd.buffer.length,
        sha256: sha256(myd.buffer),
      },
      myi: {
        path: myi.path,
        inode: myi.inode,
        bytes: myi.buffer.length,
        sha256: sha256(myi.buffer),
      },
    },
    schema: {
      mysqlVersionId: definition.mysqlVersionId,
      ioSize: definition.ioSize,
      recordLength: definition.recordLength,
      columnCount: definition.columns.length,
      columns: definition.columns.map((column) => ({
        name: column.name,
        type: column.type,
        typeCode: column.typeCode,
        recordPosition: column.recordPosition,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
        declaredLength: column.declaredLength,
        storedLength: column.storedLength,
      })),
    },
    rows: {
      mydBytes: myd.buffer.length,
      physicalRowCount: myd.buffer.length / definition.recordLength,
      decodedRows: [],
    },
  };
}

const newQuestTruth = schemaSummary(newWorldExtraction, 'newquest', {
  table: 'NewQuest',
  mysqlVersionId: 50_015,
  ioSize: 4_096,
  recordLength: 213,
  columnCount: 30,
  mydBytes: 0,
  rows: 0,
  offsets: {
    QuestID: 1,
    Characteristics: 52,
    StartQuestStepID: 81,
  },
});
const newQuestStepTruth = schemaSummary(newWorldExtraction, 'newqueststep', {
  table: 'NewQuestStep',
  mysqlVersionId: 50_015,
  ioSize: 4_096,
  recordLength: 219,
  columnCount: 25,
  mydBytes: 0,
  rows: 0,
  offsets: {
    QuestStepID: 1,
    QuestID: 5,
    InputType: 13,
    NextStepID: 83,
  },
});
const eventTruth = schemaSummary(newWorldExtraction, 'event', {
  table: 'Event',
  mysqlVersionId: 50_015,
  ioSize: 4_096,
  recordLength: 39,
  columnCount: 11,
  mydBytes: 0,
  rows: 0,
  offsets: {
    EventID: 1,
    CauseType: 5,
    EffectType: 14,
    ZoneID: 29,
  },
});

assertEqual(
  'database',
  'newquest_deployed_vs_e114_loader',
  JSON.stringify({
    deployedRecordLength: newQuestTruth.schema.recordLength,
    e114LoaderRecordLength: 56,
    characteristicsDeployedOffset: 52,
    e114LoadedCharacteristics: false,
  }),
  JSON.stringify({
    deployedRecordLength: 213,
    e114LoaderRecordLength: 56,
    characteristicsDeployedOffset: 52,
    e114LoadedCharacteristics: false,
  }),
);
assertEqual(
  'database',
  'newqueststep_deployed_vs_e114_loader',
  JSON.stringify({
    deployedRecordLength: newQuestStepTruth.schema.recordLength,
    e114LoaderRecordLength: 92,
  }),
  JSON.stringify({ deployedRecordLength: 219, e114LoaderRecordLength: 92 }),
);

const iCharQuestFrm = charDevExtraction.files.icharquest_frm;
const iCharQuestMyd = charDevExtraction.files.icharquest_myd;
const iCharQuestMyi = charDevExtraction.files.icharquest_myi;
const iCharQuestDefinition = parseLegacyFrm(iCharQuestFrm.buffer);
assertEqual('database', 'icharquest_mysql_version', iCharQuestDefinition.mysqlVersionId, 50_015);
assertEqual('database', 'icharquest_io_size', iCharQuestDefinition.ioSize, 4_096);
assertEqual('database', 'icharquest_record_length', iCharQuestDefinition.recordLength, 314);
assertEqual('database', 'icharquest_column_count', iCharQuestDefinition.columns.length, 17);
assertEqual('database', 'icharquest_physical_row_count', iCharQuestMyd.buffer.length / 314, 2);
const iCharQuestOffsets = Object.fromEntries(
  iCharQuestDefinition.columns.map((column) => [column.name, column.dataOffset]),
);
assertEqual('database', 'icharquest_charid_offset', iCharQuestOffsets.CharID, 1);
assertEqual('database', 'icharquest_complete1_offset', iCharQuestOffsets.CompleteQuest1, 5);
assertEqual('database', 'icharquest_complete2_offset', iCharQuestOffsets.CompleteQuest2, 133);
assertEqual('database', 'icharquest_serverid_offset', iCharQuestOffsets.ServerID, 261);
assertEqual('database', 'icharquest_lastmodified_offset', iCharQuestOffsets.LastModified, 262);
for (let index = 1; index <= 12; index += 1) {
  const name = `QuestStepID${String(index).padStart(2, '0')}`;
  assertEqual('database', `icharquest_${name}_offset`, iCharQuestOffsets[name], 262 + index * 4);
}

function decodeICharQuestRows() {
  const physicalRowCount = iCharQuestMyd.buffer.length / iCharQuestDefinition.recordLength;
  const rows = [];
  for (let rowIndex = 0; rowIndex < physicalRowCount; rowIndex += 1) {
    const record = iCharQuestMyd.buffer.subarray(
      rowIndex * iCharQuestDefinition.recordLength,
      (rowIndex + 1) * iCharQuestDefinition.recordLength,
    );
    const bytesValue = (name) => {
      const column = iCharQuestDefinition.columns.find((candidate) => candidate.name === name);
      return record.subarray(column.dataOffset, column.dataOffset + column.recordWidth);
    };
    const intValue = (name) => {
      const column = iCharQuestDefinition.columns.find((candidate) => candidate.name === name);
      return record.readInt32LE(column.dataOffset);
    };
    const tinyValue = (name) => {
      const column = iCharQuestDefinition.columns.find((candidate) => candidate.name === name);
      return record.readUInt8(column.dataOffset);
    };
    const timestampColumn = iCharQuestDefinition.columns.find((column) => column.name === 'LastModified');
    const timestampRaw = record.readUInt32LE(timestampColumn.dataOffset);
    const questSteps = Array.from({ length: 12 }, (_, index) => (
      intValue(`QuestStepID${String(index + 1).padStart(2, '0')}`)
    ));
    rows.push({
      rowIndex,
      rawStatusByte: hex(record[0], 2),
      rawStatusByteDecimal: record[0],
      statusInterpretation:
        'Raw MYD status byte only. No deleted/active MySQL semantics are inferred from 0xff or 0xf9.',
      recordSha256: sha256(record),
      CharID: intValue('CharID'),
      CompleteQuest1: {
        bytes: 128,
        sha256: sha256(bytesValue('CompleteQuest1')),
        allSpace0x20: bytesValue('CompleteQuest1').every((byte) => byte === 0x20),
        allZero0x00: bytesValue('CompleteQuest1').every((byte) => byte === 0x00),
        distinctByteValues: [...new Set(bytesValue('CompleteQuest1'))],
      },
      CompleteQuest2: {
        bytes: 128,
        sha256: sha256(bytesValue('CompleteQuest2')),
        allSpace0x20: bytesValue('CompleteQuest2').every((byte) => byte === 0x20),
        allZero0x00: bytesValue('CompleteQuest2').every((byte) => byte === 0x00),
        distinctByteValues: [...new Set(bytesValue('CompleteQuest2'))],
      },
      ServerID: tinyValue('ServerID'),
      LastModified: {
        rawUint32LittleEndian: timestampRaw,
        rawHexLittleEndian: bytesValue('LastModified').toString('hex'),
        iso8601Utc: new Date(timestampRaw * 1000).toISOString(),
      },
      QuestStepID01To12: questSteps,
      allQuestStepSlotsZero: questSteps.every((value) => value === 0),
    });
  }
  return rows;
}

const iCharQuestRows = decodeICharQuestRows();
assertEqual('database', 'icharquest_decoded_row_count', iCharQuestRows.length, 2);
assertDeepEqual(
  'database',
  'icharquest_row_identity',
  iCharQuestRows.map((row) => ({
    rowIndex: row.rowIndex,
    status: row.rawStatusByte,
    charId: row.CharID,
    serverId: row.ServerID,
    timestamp: row.LastModified.rawUint32LittleEndian,
    iso: row.LastModified.iso8601Utc,
    slotsZero: row.allQuestStepSlotsZero,
    sha256: row.recordSha256,
  })),
  [
    {
      rowIndex: 0,
      status: '0xff',
      charId: 5,
      serverId: 31,
      timestamp: 1_797_399_869,
      iso: '2026-12-16T05:44:29.000Z',
      slotsZero: true,
      sha256: 'b22ed779d4cec8570ead2734bc8ef27548855343fd32ca5da21fe0b1cd4aab17',
    },
    {
      rowIndex: 1,
      status: '0xf9',
      charId: 6,
      serverId: 31,
      timestamp: 1_797_402_683,
      iso: '2026-12-16T06:31:23.000Z',
      slotsZero: true,
      sha256: '2c8bda0aa3acd44320f51c44bc34840aea78ac2a42f7217c66ca575b6c11916a',
    },
  ],
);
assertEqual('database', 'icharquest_row0_complete1_space', iCharQuestRows[0].CompleteQuest1.allSpace0x20, true);
assertEqual('database', 'icharquest_row0_complete2_space', iCharQuestRows[0].CompleteQuest2.allSpace0x20, true);
assertEqual('database', 'icharquest_row1_complete1_zero', iCharQuestRows[1].CompleteQuest1.allZero0x00, true);
assertEqual('database', 'icharquest_row1_complete2_zero', iCharQuestRows[1].CompleteQuest2.allZero0x00, true);

const charDevSqlText = loadedInputs.chardev_sql.bytes.toString('latin1');
const icharQuestDdlMatch = /CREATE TABLE ICharQuest \(([\s\S]*?)\)\s*TYPE=/iu.exec(charDevSqlText);
assert('database', 'canonical_icharquest_ddl_present', Boolean(icharQuestDdlMatch), 'CREATE TABLE ICharQuest');
const canonicalICharQuestColumns = icharQuestDdlMatch[1]
  .split(/\r?\n/u)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('PRIMARY KEY') && !line.startsWith('KEY '))
  .map((line) => /^([A-Za-z0-9_]+)/u.exec(line)[1]);
assertDeepEqual(
  'database',
  'canonical_icharquest_columns_exact',
  canonicalICharQuestColumns,
  [
    'CharID',
    'CompleteQuest1',
    'CompleteQuest2',
    'ActiveQuest1Id',
    'ActiveQuest1Step',
    'ActiveQuest2Id',
    'ActiveQuest2Step',
    'ServerID',
  ],
);
assertEqual(
  'database',
  'canonical_icharquest_has_no_queststep_columns',
  canonicalICharQuestColumns.some((name) => /^QuestStepID\d+$/u.test(name)),
  false,
);
assertEqual(
  'database',
  'canonical_icharquest_has_no_lastmodified',
  canonicalICharQuestColumns.includes('LastModified'),
  false,
);

const databaseTruth = {
  schema: `${SCHEMA_ID}-database-truth`,
  schemaVersion: 1,
  artifact: 'gayax-e115-database-truth-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.round,
  issue: ROUND.issue,
  sourceInterpretation:
    'Raw VMDK is the current post-host-run disk state. It is authoritative for the deployed FRM/MYD files present here, but it is not assumed to be pristine 2018 state.',
  vmdkSource: {
    descriptor: newWorldLayout.descriptorFile,
    selectedPartition: newWorldLayout.partition,
    filesystem: newWorldLayout.filesystem,
  },
  tables: {
    NewQuest: newQuestTruth,
    NewQuestStep: newQuestStepTruth,
    Event: eventTruth,
    ICharQuest: {
      table: 'ICharQuest',
      database: 'CharDev',
      files: {
        frm: {
          path: iCharQuestFrm.path,
          inode: iCharQuestFrm.inode,
          bytes: iCharQuestFrm.buffer.length,
          sha256: sha256(iCharQuestFrm.buffer),
        },
        myd: {
          path: iCharQuestMyd.path,
          inode: iCharQuestMyd.inode,
          bytes: iCharQuestMyd.buffer.length,
          sha256: sha256(iCharQuestMyd.buffer),
        },
        myi: {
          path: iCharQuestMyi.path,
          inode: iCharQuestMyi.inode,
          bytes: iCharQuestMyi.buffer.length,
          sha256: sha256(iCharQuestMyi.buffer),
        },
      },
      schema: {
        mysqlVersionId: iCharQuestDefinition.mysqlVersionId,
        ioSize: iCharQuestDefinition.ioSize,
        recordLength: iCharQuestDefinition.recordLength,
        columnCount: iCharQuestDefinition.columns.length,
        columns: iCharQuestDefinition.columns.map((column) => ({
          name: column.name,
          type: column.type,
          typeCode: column.typeCode,
          recordPosition: column.recordPosition,
          dataOffset: column.dataOffset,
          recordWidth: column.recordWidth,
          declaredLength: column.declaredLength,
          storedLength: column.storedLength,
        })),
      },
      rows: {
        mydBytes: iCharQuestMyd.buffer.length,
        physicalRowCount: 2,
        records: iCharQuestRows,
      },
      driftAgainstCanonicalSql: {
        sqlPath: loadedInputs.chardev_sql.meta.logicalPath,
        sqlSha256: loadedInputs.chardev_sql.meta.sha256,
        canonicalColumnCount: canonicalICharQuestColumns.length,
        canonicalColumns: canonicalICharQuestColumns,
        deployedColumnCount: iCharQuestDefinition.columns.length,
        deployedColumns: iCharQuestDefinition.columns.map((column) => column.name),
        hasQuestStepId12InSql: false,
        hasQuestStepId12InDeployedFrm: true,
        hasLastModifiedInSql: false,
        hasLastModifiedInDeployedFrm: true,
        verdict:
          'Deployed FRM confirms the 12 QuestStepID and LastModified columns; canonical CharDev.sql is stale. Live SQL execution remains unverified.',
      },
    },
  },
  questTableCensus: {
    qstTablePresentInNewWorld: false,
    questLikeTables: rawEvidence.questLikeTables,
    newQuestRows: 0,
    newQuestStepRows: 0,
    eventRows: 0,
  },
  readonlyBoundary: null,
};

const qstManualLower = loadedInputs.qst_manual.bytes.toString('latin1').toLowerCase();
const manualKeywords = Object.fromEntries(
  [
    'repeatable',
    'questid',
    'inputtype',
    'dclick',
    'qna',
    'giveitem',
    'givemoney',
    'gotoarea',
    'gotonpc',
    'getitem',
    'killnpc',
    'levelup',
    'rewarditem',
    'rewardexp',
    'rewardmoney',
    'rewardart',
    'uselast',
    'cancel',
    'done',
    'compilequest',
  ].map((keyword) => [keyword, qstManualLower.includes(keyword)]),
);
assertEqual('qst', 'manual_keyword_count', Object.values(manualKeywords).filter(Boolean).length, 20);

const qstParsed = {
  100: parseQst(loadedInputs.qst_100.bytes.toString('latin1'), '100.providing_stone_head.qst'),
  124: parseQst(loadedInputs.qst_124.bytes.toString('latin1'), '124.ita_errand.qst'),
  125: parseQst(loadedInputs.qst_125.bytes.toString('latin1'), '125.mito_training.qst'),
};
assertDeepEqual('qst', 'qst_100_steps', qstParsed[100].inputTypeAliases, ['qna', 'qna', 'qna', 'getitem', 'giveitem']);
assertDeepEqual('qst', 'qst_124_steps', qstParsed[124].inputTypeAliases, ['qna', 'qna', 'qna', 'qna', 'qna', 'money', 'giveitem', 'giveitem']);
assertDeepEqual('qst', 'qst_125_steps', qstParsed[125].inputTypeAliases, ['qna', 'qna', 'qna', 'killnpc', 'getitem', 'gotonpc', 'qna', 'levelup', 'giveitem']);
assertEqual('qst', 'qst_100_repeatable', qstParsed[100].header.repeatable, true);
assertEqual('qst', 'qst_124_repeatable', qstParsed[124].header.repeatable, true);
assertEqual('qst', 'qst_125_repeatable', qstParsed[125].header.repeatable, true);
const allQstSteps = Object.values(qstParsed).flatMap((quest) => quest.steps);
const inputClasses = [...new Set(allQstSteps.map((step) => step.inputTypeAlias))].sort();
assertDeepEqual(
  'qst',
  'qst_seven_input_classes',
  inputClasses,
  ['getitem', 'giveitem', 'gotonpc', 'killnpc', 'levelup', 'money', 'qna'],
);
assertEqual('qst', 'qst_uselast_present', allQstSteps.some((step) => step.flags.uselast), true);
assertEqual('qst', 'qst_cancel_present', allQstSteps.some((step) => step.flags.cancel), true);
assertEqual('qst', 'qst_done_present', allQstSteps.some((step) => step.flags.done), true);
assertEqual('qst', 'qst_uselast_count', allQstSteps.filter((step) => step.flags.uselast).length, 2);
assertEqual('qst', 'qst_cancel_count', allQstSteps.filter((step) => step.flags.cancel).length, 3);
assertEqual('qst', 'qst_done_count', allQstSteps.filter((step) => step.flags.done).length, 3);
assertEqual(
  'qst',
  'qst_unsupported_reward_fields_total',
  allQstSteps.reduce((total, step) => (
    total
    + step.rewardKeys.filter((key) => ['rewardadvnexp', 'warexp', 'rewardart'].includes(key)).length
  ), 0),
  0,
);
assertEqual('qst', 'qst_database_replay_rows_available', eventTruth.rows.physicalRowCount + newQuestTruth.rows.physicalRowCount + newQuestStepTruth.rows.physicalRowCount, 0);

const qstCensus = {
  directory: '/game/newworld/zoned/qst_files',
  fileCount: QST_SOURCE_SPECS.length,
  qstFileCount: 3,
  manualFileCount: 1,
  files: QST_SOURCE_SPECS.map((spec) => ({
    name: spec.name,
    path: path.posix.join('/game/newworld/zoned/qst_files', spec.name),
    snapshotLogicalPath: loadedInputs[spec.key].meta.logicalPath,
    inode: spec.inode,
    bytes: spec.bytes,
    sha256: spec.sha256,
    mtimeInterpretation: '2026-12-15 extraction artifact timestamp, not a source authorship date',
  })),
  rawVmdkDirectoryCount: qstRawDirectory.length,
  parsed: qstParsed,
  inputClasses,
  manualKeywords,
  databaseRows: {
    NewQuest: 0,
    NewQuestStep: 0,
    Event: 0,
    QSTTableExists: false,
  },
  replayMappingPossibleFromThisSnapshot: false,
};

const vmxText = loadedInputs.vmx.bytes.toString('utf8');
const vmxMap = Object.fromEntries(
  vmxText.split(/\r?\n/u)
    .map((line) => /^([^=]+?)\s*=\s*"([^"]*)"/u.exec(line))
    .filter(Boolean)
    .map((match) => [match[1].trim(), match[2]]),
);
assertEqual('runtime', 'vmx_guest_os', vmxMap.guestOS, 'redhat');
assertEqual('runtime', 'vmx_display_name', vmxMap.displayName, 'Red Hat Linux');
assertEqual('runtime', 'vmx_memory_mb', vmxMap.memsize, '1024');
assertEqual('runtime', 'vmx_virtual_hw', vmxMap['virtualHW.version'], '9');
assertEqual('runtime', 'vmx_network_type', vmxMap['ethernet0.connectionType'], 'nat');
assertEqual('runtime', 'vmx_disk', vmxMap['scsi0:0.fileName'], 'Red Hat Linux.vmdk');

const vmwareLogLines = loadedInputs.vmware_log.bytes.toString('utf8').split(/\r?\n/u);
const powerOnLine = { line: 187, text: vmwareLogLines[186] };
const powerWarningLine = { line: 190, text: vmwareLogLines[189] };
const poweredOnLine = { line: 1110, text: vmwareLogLines[1109] };
const suspendedLine = { line: 1476, text: vmwareLogLines[1475] };
assert('runtime', 'vmware_log_poweron_requested', powerOnLine.text.includes('Exec state change requested to state poweredOn'), powerOnLine.text);
assert('runtime', 'vmware_log_poweron_warning', powerWarningLine.text.includes('PowerOn'), powerWarningLine.text);
assert('runtime', 'vmware_log_powered_on_utc', poweredOnLine.text.includes('2026-12-17T15:15:02.670Z') && poweredOnLine.text.includes('Transitioned vmx/execState/val to poweredOn'), poweredOnLine.text);
assert('runtime', 'vmware_log_suspended_utc', suspendedLine.text.includes('2026-12-18T01:55:42.033Z') && suspendedLine.text.includes('Transitioned vmx/execState/val to suspended'), suspendedLine.text);

const runtimeProbe = {
  targetHost: 'test.gayax.com',
  targetIpv4: '192.168.150.128',
  probeDate: '2026-12-18',
  sshProbeAttempted: true,
  sshCommandSucceeded: false,
  recordedOutcomes: {
    sshAndIcmp: 'timeout in earlier recorded probes',
    sandboxedSsh: 'Permission denied in recorded retry',
    vmrunList: {
      runningVms: 0,
      raw: 'Total running VMs: 0',
    },
  },
  runtimeReplayBlocked: true,
  runtimeReplayExecuted: false,
  liveBehaviorInferred: false,
  staticOnly: true,
  note:
    'Probe outcomes are recorded run facts. The verifier performs no network, SSH, VM, service, database, or GUI action.',
};
assertEqual('runtime', 'ssh_probe_attempted_true', runtimeProbe.sshProbeAttempted, true);
assertEqual('runtime', 'ssh_command_succeeded_false', runtimeProbe.sshCommandSucceeded, false);
assertEqual('runtime', 'runtime_replay_blocked_true', runtimeProbe.runtimeReplayBlocked, true);
assertEqual('runtime', 'runtime_replay_not_executed', runtimeProbe.runtimeReplayExecuted, false);

const runtimeEvidence = {
  schema: `${SCHEMA_ID}-runtime-evidence`,
  schemaVersion: 1,
  artifact: 'gayax-e115-runtime-evidence-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.round,
  issue: ROUND.issue,
  runtimeBlocker: {
    status: 'blocked',
    sshProbeAttempted: runtimeProbe.sshProbeAttempted,
    sshCommandSucceeded: runtimeProbe.sshCommandSucceeded,
    runtimeReplayExecuted: runtimeProbe.runtimeReplayExecuted,
    runtimeReplayBlocked: runtimeProbe.runtimeReplayBlocked,
    liveBehaviorInferred: runtimeProbe.liveBehaviorInferred,
    probe: runtimeProbe,
    vmwareConfiguration: {
      guestOS: vmxMap.guestOS,
      displayName: vmxMap.displayName,
      memoryMb: Number(vmxMap.memsize),
      virtualHardwareVersion: vmxMap['virtualHW.version'],
      networkType: vmxMap['ethernet0.connectionType'],
      vmxSha256: loadedInputs.vmx.meta.sha256,
      vmwareLogSha256: loadedInputs.vmware_log.meta.sha256,
    },
    lifecycleLog: {
      powerOn: powerOnLine,
      powerOnWarning: powerWarningLine,
      poweredOn: poweredOnLine,
      suspended: suspendedLine,
      lastObservedExecutionState: 'suspended',
    },
    note:
      'SSH/VPC access was unavailable and the VM lifecycle log ends suspended; runtime replay was not attempted after the blocker was established.',
  },
  snapshotTimeline: {
    ...SNAPSHOT_WINDOW,
    rawDiskState:
      'Current raw VMDK includes 2026-12-16 log files and mutated 2018-name files; it is not a pristine 2018 snapshot.',
    evidenceBasis:
      'The 2026-12-15 pre-run extraction snapshot is used for the historical 2018 log continuity corpus.',
  },
  historicalContinuityCorpus: {
    root: 'server/home/game/newworld/zoned',
    totalFiles: corpusRows.length,
    syslogFiles: syslogCorpusRows.length,
    auxiliaryFiles: auxiliaryCorpusRows.length,
    syslogBytes: syslogCorpusRows.reduce((total, row) => total + row.bytes, 0),
    totalBytes: corpusRows.reduce((total, row) => total + row.bytes, 0),
    aggregateSha256: corpusAggregateHash,
    aggregateSha256Formula:
      'sha256(JSON.stringify(rows.sort((a,b)=>a.name.localeCompare(b.name)).map(({name,bytes,sha256})=>({name,bytes,sha256}))))',
    auxiliaryArtifacts: auxiliaryManifest,
    tokenCounts: corpusCounts,
    exactHits: corpusHits.map((hit) => ({
      fileName: hit.fileName,
      fileBytes: hit.fileBytes,
      fileSha256: hit.fileSha256,
      line: hit.line,
      offset: hit.offset,
      lineByteStart: hit.lineByteStart,
      lineByteEndInclusive: hit.lineByteEndInclusive,
      lineLength: hit.lineLength,
      text: hit.text,
    })),
    interpretation:
      'The corpus reaches the DoUpChangeTarget target-missing branch and records 2018 missing ICharQuest rows for CharID 3/4. It does not observe a live switch case, context, actor ingress, or map the 2026 CharID 5/6 rows onto 2018 runtime state.',
  },
  rawDiskDrift: rawEvidence,
  qstCensus,
};

const clientBytes = loadedInputs.client_bin.bytes;
const peOffset = clientBytes.readUInt32LE(0x3c);
const peImageBase = clientBytes.readUInt32LE(peOffset + 52);
const peSectionCount = clientBytes.readUInt16LE(peOffset + 6);
const peOptionalHeaderSize = clientBytes.readUInt16LE(peOffset + 20);
const peSections = Array.from({ length: peSectionCount }, (_, index) => {
  const offset = peOffset + 24 + peOptionalHeaderSize + index * 40;
  return {
    name: clientBytes.toString('ascii', offset, offset + 8).replace(/\0+$/u, ''),
    virtualSize: clientBytes.readUInt32LE(offset + 8),
    virtualAddress: clientBytes.readUInt32LE(offset + 12),
    rawSize: clientBytes.readUInt32LE(offset + 16),
    rawPointer: clientBytes.readUInt32LE(offset + 20),
  };
});
assertEqual('d3d', 'client_mz', clientBytes.toString('ascii', 0, 2), 'MZ');
assertEqual('d3d', 'client_pe_signature', clientBytes.toString('hex', peOffset, peOffset + 4), '50450000');
assertEqual('d3d', 'client_image_base', peImageBase, 0x0040_0000);
assertDeepEqual('d3d', 'client_sections_exact', peSections, [
  { name: '.text', virtualSize: 0x0026c962, virtualAddress: 0x00001000, rawSize: 0x0026d000, rawPointer: 0x00001000 },
  { name: '.rdata', virtualSize: 0x00180e82, virtualAddress: 0x0026e000, rawSize: 0x00181000, rawPointer: 0x0026e000 },
  { name: '.data', virtualSize: 0x000d4914, virtualAddress: 0x003ef000, rawSize: 0x00026000, rawPointer: 0x003ef000 },
  { name: '.data1', virtualSize: 0x00000920, virtualAddress: 0x004c4000, rawSize: 0x00001000, rawPointer: 0x00415000 },
  { name: '.rsrc', virtualSize: 0x0000cf78, virtualAddress: 0x004c5000, rawSize: 0x0000d000, rawPointer: 0x00416000 },
]);

function virtualAddressToFileOffset(address) {
  const rva = address - peImageBase;
  const section = peSections.find((candidate) => (
    rva >= candidate.virtualAddress
    && rva < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize, 1)
  ));
  if (!section) throw new Error(`No PE section for ${hex(address)}`);
  return section.rawPointer + (rva - section.virtualAddress);
}

function clientSlice(address, length) {
  const offset = virtualAddressToFileOffset(address);
  return clientBytes.subarray(offset, offset + length);
}

function verifyClientSpan(id, address, length, expectedSha256) {
  const buffer = clientSlice(address, length);
  assertEqual('d3d', `${id}_length`, buffer.length, length);
  assertEqual('d3d', `${id}_sha256`, sha256(buffer), expectedSha256);
  return buffer;
}

const function613f70 = verifyClientSpan(
  'fun_00613f70',
  0x0061_3f70,
  677,
  '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0',
);
const pushSites = [];
const virtualCallsC8 = [];
const directCalls = [];
for (let index = 0; index <= function613f70.length - 6; index += 1) {
  const address = 0x0061_3f70 + index;
  if (function613f70[index] === 0x68) {
    const ordinal = function613f70.readUInt32LE(index + 1);
    if ([0x89, 0x91, 0x93, 0x94].includes(ordinal)) {
      pushSites.push({
        ordinal: hex(ordinal, 2),
        site: hex(address),
        instructionHex: function613f70.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  if (
    function613f70[index] === 0xff
    && [0x90, 0x91, 0x92].includes(function613f70[index + 1])
    && function613f70.readUInt32LE(index + 2) === 0xc8
  ) {
    virtualCallsC8.push({
      site: hex(address),
      instructionHex: function613f70.subarray(index, index + 6).toString('hex'),
    });
  }
  if (function613f70[index] === 0xe8) {
    const relative = function613f70.readInt32LE(index + 1);
    directCalls.push({
      site: hex(address),
      target: hex(address + 5 + relative),
    });
  }
}
assertDeepEqual(
  'd3d',
  'fun_00613f70_push_sites',
  pushSites,
  [
    ['0x89', '0x613fb6'],
    ['0x94', '0x614014'],
    ['0x94', '0x614060'],
    ['0x93', '0x61408f'],
    ['0x91', '0x6140c2'],
    ['0x94', '0x6140f6'],
    ['0x93', '0x614122'],
    ['0x91', '0x614135'],
    ['0x94', '0x614156'],
    ['0x93', '0x614179'],
    ['0x91', '0x61419c'],
    ['0x89', '0x6141bc'],
    ['0x89', '0x614201'],
  ].map(([ordinal, site]) => ({
    ordinal,
    site,
    instructionHex: `68${ordinal.slice(2).padStart(8, '0').match(/../gu).reverse().join('')}`,
  })),
);
assertDeepEqual(
  'd3d',
  'fun_00613f70_virtual_calls_c8',
  virtualCallsC8.map((entry) => entry.site),
  [
    '0x613fbe',
    '0x61401c',
    '0x614068',
    '0x614097',
    '0x6140ca',
    '0x6140fe',
    '0x61412a',
    '0x61415e',
    '0x614181',
    '0x6141a4',
  ],
);
assertDeepEqual(
  'd3d',
  'fun_00613f70_direct_calls',
  directCalls,
  [
    { site: '0x614085', target: '0x6077d0' },
    { site: '0x6140b8', target: '0x6077d0' },
    { site: '0x6140ec', target: '0x6077d0' },
    { site: '0x614119', target: '0x6077d0' },
    { site: '0x61413a', target: '0x60f810' },
    { site: '0x6141c1', target: '0x60f810' },
    { site: '0x6141e2', target: '0x614360' },
    { site: '0x614206', target: '0x60f810' },
  ],
);
assertDeepEqual(
  'd3d',
  'fun_00613f70_ordinal_histogram',
  pushSites.reduce((counts, entry) => {
    counts[entry.ordinal] = (counts[entry.ordinal] ?? 0) + 1;
    return counts;
  }, {}),
  { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
);

const function6077d0 = verifyClientSpan(
  'fun_006077d0',
  0x0060_77d0,
  31,
  'bea1dc35041caf165ed805d8d04c35e936cdca7a783e8d98ff7649899a480d99',
);
const ret8Sites6077d0 = [];
for (let index = 0; index <= function6077d0.length - 3; index += 1) {
  if (
    function6077d0[index] === 0xc2
    && function6077d0[index + 1] === 0x08
    && function6077d0[index + 2] === 0x00
  ) {
    ret8Sites6077d0.push(hex(0x0060_77d0 + index));
  }
}
assertDeepEqual('d3d', 'fun_006077d0_ret8_sites', ret8Sites6077d0, ['0x6077e3', '0x6077ec']);
assertContainsBytes('d3d', 'fun_006077d0_compare_branch', function6077d0, '84c0740e');
assertContainsBytes('d3d', 'fun_006077d0_move_c8_first', function6077d0, '8941048911c20800');

const function60f810 = verifyClientSpan(
  'fun_0060f810',
  0x0060_f810,
  62,
  '68e3b2809a095be74d39d81d0fdd48c0014b11bffd729ee2b025241e2ef354be',
);
assertContainsBytes('d3d', 'fun_0060f810_shadow_slot', function60f810, '8bb4c1ec010000');
assertContainsBytes('d3d', 'fun_0060f810_swap_backup', function60f810, '89b4c1f0010000');
assertContainsBytes('d3d', 'fun_0060f810_swap_active', function60f810, '8994c1ec010000');
assertContainsBytes('d3d', 'fun_0060f810_forward_c8', function60f810, '8b490852508b3151ff96c8000000');

const function614360 = verifyClientSpan(
  'fun_00614360',
  0x0061_4360,
  800,
  '0dafcb389f6ce9a43b1f4058996a912a2a6ef42d65ca484aee73d5121494a83c',
);
const function614360Prefix = function614360.subarray(0, 160);
assertEqual(
  'd3d',
  'fun_00614360_prefix_160_sha256',
  sha256(function614360Prefix),
  'abf74ddcccc1e050abc393d7349fa6a7ca4c4b21b8a02fc1eb12c9c1c21f4d6a',
);
assertContainsBytes('d3d', 'fun_00614360_offset18', function614360, '8b4718');
assertContainsBytes('d3d', 'fun_00614360_offset1c', function614360, '8b471c');
assertContainsBytes('d3d', 'fun_00614360_offset30', function614360, '8b4730');
assertEqual(
  'd3d',
  'fun_00614360_site_6143b5',
  clientSlice(0x0061_43b5, 6).toString('hex'),
  '8b89d8000000',
);
assertEqual(
  'd3d',
  'fun_00614360_site_6143bf',
  clientSlice(0x0061_43bf, 6).toString('hex'),
  'ff92b8000000',
);

runtimeEvidence.d3dStaticRefinement = {
  input: {
    path: loadedInputs.client_bin.meta.logicalPath,
    bytes: loadedInputs.client_bin.meta.bytes,
    sha256: loadedInputs.client_bin.meta.sha256,
    pe32ImageBase: hex(peImageBase),
  },
  functions: {
    FUN_00613f70: {
      address: '0x613f70',
      bytes: 677,
      sha256: sha256(function613f70),
      pushSites,
      ordinalHistogram: { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
      virtualCallsC8,
      directCalls,
      interpretation:
        'Numeric ordinals are passed to ten +0xc8 virtual dispatches; their canonical D3D state semantics remain unproved.',
    },
    FUN_006077d0: {
      address: '0x6077d0',
      bytes: 31,
      sha256: sha256(function6077d0),
      rawHex: function6077d0.toString('hex'),
      ret8Sites: ret8Sites6077d0,
      interpretation:
        'Small slot/object swap helper with two RET 8 exits; exact registry/state semantics are not inferred from the bytes alone.',
    },
    FUN_0060f810: {
      address: '0x60f810',
      bytes: 62,
      sha256: sha256(function60f810),
      rawHex: function60f810.toString('hex'),
      shadowTracking: 'this+0x1ec + code*8',
      swapFields: ['this+0x1f0', 'this+0x1ec'],
      forwardedVcall: {
        site: '0x60f844',
        receiver: '[this+0x8]',
        slot: '+0xc8',
      },
      interpretation:
        'Tracks and swaps two slot values, then forwards a numeric code through renderer/state object vcall +0xc8.',
    },
    FUN_00614360: {
      address: '0x614360',
      bytes: 800,
      sha256: sha256(function614360),
      prefix160Sha256: sha256(function614360Prefix),
      anchors: [
        { address: '0x6143b5', bytesHex: '8b89d8000000' },
        { address: '0x6143bf', bytesHex: 'ff92b8000000' },
      ],
      fieldsObserved: ['+0x18', '+0x1c', '+0x30'],
      interpretation:
        'Contains renderer/list/resource activity and remains semantically unresolved; full behavior is not claimed.',
    },
  },
  disposition:
    'Static refinement only. It strengthens E112-R09/R10/R11 anchors but does not equate numeric ordinals with canonical D3D states or infer live GPU behavior.',
  unresolvedResidualIds: ['E112-R09', 'E112-R10', 'E112-R11'],
};

function residual(
  id,
  grade,
  sourceRound,
  area,
  disposition,
  currentEvidence,
  implementationRequirement,
  technicalPath,
  acceptance,
  openCondition,
) {
  return {
    id,
    grade,
    sourceRound,
    area,
    disposition,
    currentEvidence,
    implementationRequirement,
    technicalPath,
    acceptance,
    openCondition,
  };
}

const RESIDUALS = Object.freeze([
  residual(
    'E112-R01',
    'C',
    'E112',
    'camera-door-live-ingress',
    'open-static-refined',
    'Client producer to server DoUpChangeTarget, 12 B 0x8002 path and four caller sites are statically anchored; the pre-run log corpus also reaches DoUpChangeTarget target-missing once for spawn 2122. No live actor/input trace selects a producer or caller.',
    'Keep the static 0x8002/caller mapping, and add a read-only live ingress trace before claiming any caller or actor path is exercised.',
    'client actor/input -> four 0x8002 producer caller sites -> mux/zoned framing -> DoUpChangeTarget -> spawn lookup',
    'Capture one real door request with actor, caller site, frame bytes and server spawn lookup outcome, including the target-missing branch if reproducible.',
    'Runtime replay is blocked; no live ingress trace exists.',
  ),
  residual(
    'E112-R02',
    'C',
    'E112',
    'camera-door-switch-state',
    'open-static-refined',
    'Four callers and switch cases 0x1044/0x2037/0x209a remain exact statically. The 2018 DoUpChangeTarget log line does not identify a switch case, client state or transition.',
    'Preserve the four static site-to-case mappings and make each case condition explicit in an isolated instrumentation build.',
    'client state machine -> switch case 0x1044/0x2037/0x209a -> 0x8002 frame builder -> server door handler',
    'Record at least one transition into each reachable case and document any case proven unreachable.',
    'No live switch/case sampling is available.',
  ),
  residual(
    'E112-R03',
    'C',
    'E112',
    'camera-door-optional-context',
    'open-static-refined',
    'The frame layout marks +0x06 as conditional and the server path references [this+0x14]==0. Existing logs show only the spawn-missing branch and do not reveal +0x06 values or null-context tolerance.',
    'Treat +0x06 and null-context behavior as runtime-open, and test both initialized and uninitialized contexts before fixing wire compatibility.',
    'client frame+0x06 -> mux -> DoUpChangeTarget context [this+0x14] -> spawn resolver',
    'Capture valid non-empty and empty-context frames and verify exact server response/error behavior for each.',
    'No runtime frame capture exists.',
  ),
  residual(
    'E112-R04',
    'C',
    'E112',
    'camera-transparent-occlusion',
    'open',
    'Static traversal distinguishes opaque/transparent paths, but whether transparent leaves enter the occlusion set and the runtime writer/value of sorter+0x34 are not proven.',
    'Keep occlusion membership and sorter+0x34 unresolved until a runtime setter/consumer trace is collected.',
    'scene leaf collect -> occlusion set insertion -> NiSortAdjustNode sorter+0x34 -> downstream sorter consumer',
    'Trace a transparent leaf from collect through set membership and sorter handoff while logging sorter+0x34 writes/reads.',
    'No live client traversal or GPU frame capture exists.',
  ),
  residual(
    'E112-R05',
    'C',
    'E112',
    'camera-sorter-binding',
    'open',
    'sorter+0x04 is only anchored to construction/zero initialization; live camera assignment and object lifetime are not established.',
    'Implement the constructor/zero initialization baseline only, with camera assignment isolated behind the unresolved binding contract.',
    'camera construction -> sorter+0x04 binding -> per-frame camera use -> scene teardown',
    'Capture camera and sorter lifetimes showing every sorter+0x04 write/read and teardown order.',
    'No live binding/lifetime trace exists.',
  ),
  residual(
    'E112-R06',
    'C',
    'E112',
    'camera-nisort-mode-transition',
    'open',
    'Binding/serialization and static mode 1 clear / mode 2 swap+traverse behavior are anchored, but no direct BPlay store proves a live mode 1->2 transition.',
    'Retain both static modes and defer any assertion that BPlay performs 1->2 until runtime trace evidence exists.',
    'BPlay scene setup -> mode store -> mode 1 clear or mode 2 accumulator swap/traverse/restore',
    'Trace one normal scene frame showing mode value before/after BPlay and the corresponding accumulator calls.',
    'No runtime mode transition was observed.',
  ),
  residual(
    'E112-R07',
    'C',
    'E112',
    'camera-global-accumulator-binding',
    'open',
    'Renderer+0x08 and camera+0x1a0 paths are statically anchored, but global render-object/camera/accumulator pairings across frames remain unobserved.',
    'Model the anchored pointer paths while treating global identity/lifetime pairing as open.',
    'BPlaySceneRoot -> renderer+0x08 -> NiSortAdjustNode accumulator -> camera+0x1a0 -> restore',
    'Capture global pointer identities and verify renderer/camera/accumulator pairing before and after a frame.',
    'No runtime pointer capture exists.',
  ),
  residual(
    'E112-R08',
    'C',
    'E112',
    'camera-scene-timing',
    'open',
    'BPlay/CharacterSceneRoot/BPlaySceneRoot ownership edges are clear, but construction order, camera switching and frame timing are not established.',
    'Preserve ownership links without claiming exact live construction or frame ordering.',
    'BPlay construction -> scene roots -> camera selection -> traverse/render -> teardown',
    'Record construction, camera switch, frame traversal and teardown timestamps/order in a live client.',
    'No live scene lifecycle trace exists.',
  ),
  residual(
    'E112-R09',
    'C',
    'E112',
    'd3d-canonical-state-mapping',
    'open',
    'D3D symbol strings and renderer/dispatch boundaries exist; FUN_006077d0 and FUN_0060f810 refine swap/shadow bookkeeping, but no canonical ZEnable/ZWrite/ZFunc/Blend/AlphaTest setter mapping is closed.',
    'Keep generic numeric state dispatch separate from canonical D3D render-state mapping until each ordinal/setter edge is proven.',
    'FUN_00613f70 -> FUN_006077d0 / FUN_0060f810 / FUN_00614360 -> +0xc8 dispatch -> D3D8 state object/setter',
    'Produce a one-to-one table from ordinal/call site to canonical D3D setter and validate it against a live device trace.',
    'No static mapping or live D3D setter capture closes this boundary.',
  ),
  residual(
    'E112-R10',
    'C',
    'E112',
    'd3d-numeric-ordinals',
    'open-static-refined',
    'FUN_00613f70 has 13 immediate push sites across numeric ordinals 0x89/0x91/0x93/0x94 and 10 +0xc8 virtual calls; FUN_0060f810 also forwards +0xc8. Enum semantics and GPU effects remain unknown.',
    'Represent 0x89/0x91/0x93/0x94 strictly as numeric ordinals and require external enum/resource evidence before naming states.',
    'ordinal immediate -> +0xc8 wrapper dispatch -> D3D8 device state -> rendered output',
    'Map each ordinal to an authoritative enum/resource definition and confirm its visible GPU effect with before/after capture.',
    'Only numeric static evidence exists; no authoritative mapping or GPU capture exists.',
  ),
  residual(
    'E112-R11',
    'C',
    'E112',
    'd3d-device-runtime',
    'open-static-refined',
    'Renderer/D3D8 creation and FUN_00614360 renderer/resource activity are statically anchored, but device capabilities, format fallback and draw submission order require execution or capture.',
    'Keep device capability/fallback/draw-order behavior explicitly runtime-gated; do not infer GPU parity from static wrappers.',
    'renderer creation -> D3D8 device caps/format selection -> state calls -> queue drain/flush -> draw submission',
    'Capture device creation flags, capabilities, format fallback, queue/state order and draw calls from an isolated client.',
    'The VM/client cannot be run under the read-only blocked runtime conditions.',
  ),
  residual(
    'E112-R12',
    'C',
    'E112',
    'linkmob-indirect-calls',
    'open',
    'All four ELF direct/literal LinkMob references remain zero; this does not mathematically exclude runtime-computed indirect dispatch.',
    'State only the direct/literal census and leave indirect reachability open; instrument call stacks/pointers in a disposable runtime.',
    'runtime pointer/table writer -> indirect call site -> LinkMob helper -> spawn/object join path',
    'Capture a call stack or pointer-writer proof showing whether any runtime-computed indirect LinkMob invocation occurs.',
    'No runtime call stack or pointer trace exists.',
  ),
  residual(
    'E112-R13',
    'C',
    'E112',
    'event-database',
    'open-reconfirmed',
    'Current raw deployed Event.frm is 11 columns/39 B, Event.MYD is 0 B, and the 119-file pre-run continuity corpus has Event=0 and event=0. No live Event row or timeline exists in this snapshot.',
    'Keep Event execution empty for this dataset and require a separate valid Event corpus rather than synthetic zero-EventID rows.',
    'Event.MYD -> event loader -> spawn/event trigger -> zone timeline',
    'Provide an isolated valid Event row corpus, load it, and capture the resulting spawn/event timeline and timing.',
    'Alternate valid Event data and runtime execution remain unavailable.',
  ),
  residual(
    'E112-R14',
    'C',
    'E112',
    'type4-model-resolution',
    'open',
    'Zone 199/source 100 records 7..14, ids 107..100, remain unresolved model references in the frozen E112 scatter data.',
    'Emit these eight records as explicit unresolved diagnostics; do not silently drop or fabricate model links.',
    'source type4 record -> model resolver -> unresolved diagnostics list -> scene placement',
    'Supply the missing model resolution source, recompute the block and verify mapped+unresolved+out-of-bounds totals.',
    'Model provenance is still absent.',
  ),
  residual(
    'E112-R15',
    'C',
    'E112',
    'type4-nonmodern-scope',
    'open',
    'The 64 raw source zone 120/121/221/321 type4 records remain outside the six modern scatter layouts.',
    'Maintain an explicit non-modern exclusion/classification boundary until ownership rules are established.',
    'raw source records -> layout classifier -> six modern layouts or non-modern quarantine',
    'Define authoritative inclusion/exclusion rules and recompute all 64 records under them.',
    'No rule or consumer evidence establishes where these records belong.',
  ),
  residual(
    'E112-R16',
    'C',
    'E112',
    'join-specials-fallback',
    'open',
    'Two failed ObjectSpawn joins and specials fourth-token anomalies have exact static counts but no proved runtime fallback behavior.',
    'Expose failed joins and malformed fourth tokens as diagnostics and preserve raw values until runtime fallback is observed.',
    'ObjectSpawn/specials importer -> failed join or malformed token -> runtime UI/object fallback',
    'Reproduce the records in an isolated client and capture actual object/UI fallback behavior.',
    'No runtime fallback observation exists.',
  ),
  residual(
    'E112-R17',
    'D',
    'E112',
    'runtime-cross-process-capture',
    'blocked-open',
    'The recorded probe attempted SSH, received Permission denied in the sandboxed retry after timeout probes, recorded vmrun list Total running VMs: 0, and the local vmware.log ends suspended at 2026-12-18T01:55:42.033Z. No client/server, capture or database session ran.',
    'Establish a disposable replay environment and capture client/server/DB traces before claiming any E112 runtime residual closed.',
    'test VM/client -> mux/zoned -> MySQL/MyISAM -> capture/trace evidence',
    'Complete an isolated end-to-end replay with packet, actor/input, D3D and persistence traces and validated teardown.',
    'Runtime access is blocked and the VM is suspended.',
  ),
  residual(
    'E112-R18',
    'D',
    'E112',
    'web-pixel-parity',
    'blocked-open',
    'Web product does not consume the E112 camera/door contract, and bridge/interior transparency has no captured frame or pixel comparison.',
    'Wire the frozen contract only after runtime capture, then gate visual claims on frame/pixel regression.',
    'E112 static contract -> Web scene/door adapter -> replay frame capture -> pixel diff',
    'Capture matched original/Web frames and publish pixel/region diffs with pass thresholds.',
    'E112 contracts are not consumed and runtime/pixel capture is unavailable.',
  ),
  residual(
    'E114-R01',
    'B',
    'E114',
    'quest-table-loader-repeatable',
    'open-static-refined',
    'Deployed NewQuest.frm is 30 columns/213 B with Characteristics at +52 and StartQuestStepID at +81, while E114 closes a 17-field/56 B loader that does not load characteristics. NewQuest.MYD is empty so repeatable selection cannot be exercised.',
    'Preserve the deployed FRM evidence, explicitly model repeatable as unimplemented/open, and populate isolated rows before deciding compatibility behavior.',
    'deployed NewQuest row + Characteristics -> SQL/loader projection -> repeatable filter/list UI',
    'Load real repeatable/non-repeatable isolated NewQuest rows and verify filtering, listing and auto-registration behavior.',
    'No NewQuest rows or runtime loader trace exist.',
  ),
  residual(
    'E114-R02',
    'B/C',
    'E114',
    'quest-persistence-schema-drift',
    'partially-closed-live-open',
    'Current raw deployed ICharQuest.frm has 17 columns including LastModified and QuestStepID01..12, while canonical CharDev.sql has only 8 columns and no QuestStepID/LastModified columns. The deployed-schema subclaim is closed; actual SQL execution and migration history remain open.',
    'Treat deployed FRM as the current schema truth for static modeling and reconcile canonical DDL/migrations before running the read/save SQL.',
    'runtime read_player_quest/save_player_quest SQL -> live MySQL ICharQuest schema -> migration/DDL state',
    'Capture schema plus successful/failed read and save queries in an isolated database replica, including slot round-trip.',
    'No live MySQL session was executed; historical schema/migration ordering remains unknown.',
  ),
  residual(
    'E114-R03',
    'B',
    'E114',
    'quest-qna-zero-alias',
    'open',
    'Static engine evidence shows QNA answer value 0 aliases the step Question field; actual client parsing and producer steps with zero answer/question remain unobserved.',
    'Model the exact 0-alias behavior behind a compatibility flag until client/producer inputs are captured.',
    'client answer selection -> QNA input payload -> is_matched_stepinput answer=0 branch -> Question field',
    'Capture QNA requests with answer 0 and Question zero/nonzero, then document expected client/server acceptance.',
    'No live QNA payload corpus exists.',
  ),
  residual(
    'E114-R04',
    'B/C',
    'E114',
    'quest-running-slot-bounds',
    'open',
    'Static engine accepts running-slot index 12 and does not reject negative indexes, leading to writes at f350 or f31c; malformed packet consequences are unobserved.',
    'Do not copy unsafe bounds behavior without an explicit compatibility/security decision; test exact invalid packet effects in isolation.',
    'crafted protocol input -> running-slot index guard -> f31c/f320..f34c/f350 state -> save path',
    'Replay negative, 12 and valid boundary indexes against an isolated process and demonstrate deterministic safe or compatibility behavior.',
    'No malformed packet replay or memory-state capture exists.',
  ),
  residual(
    'E114-R05',
    'B',
    'E114',
    'quest-quester-check-scope',
    'open',
    'Static matcher checks questerId only for InputType values at most 4; types 5..9 branch before questerId comparison. Whether producers constrain the caller elsewhere is unknown.',
    'Document per-InputType quester checks and add caller-binding validation only after producer traces establish expectations.',
    'producer/NPC/caller context -> InputType 5..9 packet/handler -> is_matched_stepinput -> quest progression',
    'Capture producer contexts for all InputType 5..9 cases, including wrong quester/caller, and verify acceptance.',
    'No producer or live handler input was observed.',
  ),
  residual(
    'E114-R06',
    'B',
    'E114',
    'quest-getitem-pair-matcher',
    'open',
    'Static matcher validates only the first item ID and recomputes counts from inventory, allowing pair-order behavior and mismatch paths that have not been replayed.',
    'Replicate the exact pair/count rules in a table-driven model and gate any stricter validation on real client examples.',
    'client item pair input -> getitem first-ID precheck -> inventory count recomputation -> result 0/1/2',
    'Replay matching, swapped-pair, wrong-first-ID, insufficient-count and extra-item cases with live inventory fixtures.',
    'No real getitem step interaction was captured.',
  ),
  residual(
    'E114-R07',
    'B',
    'E114',
    'quest-target-radius-boundary',
    'open',
    'Static target check uses a strict less-than distance comparison; exact boundary and x87 non-integer rounding behavior remain unobserved.',
    'Encode the strict boundary rule while pinning rounding tests around exact and near-boundary coordinates.',
    'gotonpc target/radius -> squared-distance calculation (x87) -> strict comparison -> progress',
    'Replay distances at radius-epsilon, exact radius and radius+epsilon with captured CPU rounding mode/progress result.',
    'No boundary-coordinate execution exists.',
  ),
  residual(
    'E114-R08',
    'B/C',
    'E114',
    'quest-skipped-level-tail-pointer',
    'open',
    'Static skipped-level replay treats &f379 as a 32-bit pointer and depends on the following three bytes being zero; allocation-zero invariant and corrupted-tail consequences remain unverified.',
    'Assert/initialize the tail-zero invariant in an isolated model and test dirty-tail behavior before reproducing the pointer pattern.',
    'player allocation/level-up -> f379 tail bytes -> 32-bit pointer reconstruction -> skipped-level replay',
    'Verify tail bytes across fresh/updated allocations and capture behavior when the upper three bytes are nonzero.',
    'No live player memory or level-up path was observed.',
  ),
  residual(
    'E114-R09',
    'B',
    'E114',
    'quest-completed-bit-index-assert',
    'open',
    'Static is_quest_completed asserts on questId 0 or greater than 2048; callers capable of reaching invalid/instant IDs and runtime assertion handling are unknown.',
    'Validate quest IDs at API boundaries and test assertion/abort handling in a disposable build.',
    'caller questId -> is_quest_completed range guard -> assert or bitmap read byte=(id-1)>>3 bit=(id-1)&7',
    'Exercise questId 0, 1, 2048 and 2049-plus through every caller and record assertion/output behavior.',
    'No runtime caller or assertion handling was observed.',
  ),
  residual(
    'E114-R10',
    'B/C',
    'E114',
    'quest-reward-idempotence',
    'open',
    'Static invalid-next paths can retain the running slot while granting rewards; missing terminal NewQuest can grant without clearing/saving. Duplicate reward exposure has not been quantified live.',
    'Make slot consumption/save/reward atomicity explicit in replay fixtures and resolve the intended compatibility policy before production implementation.',
    'step completion -> missing/invalid next step -> reward dispatch -> slot clear + persistence',
    'Replay both malformed-data paths, repeat them, and demonstrate exact reward/slot/save outcomes with no unintended duplication.',
    'No malformed-data process replay or database round trip exists.',
  ),
  residual(
    'E114-R11',
    'B',
    'E114',
    'quest-lifecycle-command-gaps',
    'open',
    'Static QuestCmd omits save and kill/goal cleanup, CloseProvideQuest omits 0x197, and StopQuestStep is empty; client UI expectations and cross-handler effects remain unknown.',
    'Keep each lifecycle gap visible and require live UI/callback evidence before implementing parity behavior.',
    'QuestCmd/CloseProvideQuest/StopQuestStep -> handler state/callbacks -> UI packets and persistence',
    'Capture each command in a live session and verify client UI, packets, cleanup and save effects.',
    'No live command session exists.',
  ),
  residual(
    'E114-R12',
    'B',
    'E114',
    'quest-unused-output-reward-fields',
    'open',
    'Static OutputType/args, RewardAdvnExp/WarExp/Art and RewardItem2-only behavior have no demonstrated effect; QST samples contain none of rewardadvnexp/warexp/rewardart, but another compiler/consumer may use them.',
    'Preserve field parsing but do not assign game effects without a consumer trace or complete tool/compiler corpus.',
    'QST/DB fields -> NewQuestStep loader -> output/reward consumer -> player state',
    'Inspect the complete QST toolchain/consumer corpus and run field-injection fixtures showing whether each field changes state.',
    'Full toolchain/consumer evidence and runtime injection are unavailable.',
  ),
  residual(
    'E114-R13',
    'B',
    'E114',
    'quest-reward-rollback',
    'open',
    'Static reward order grants exp/money before item/lore/dry-run checks, does not roll them back on failure, and ignores actual result. Failure consequences are unobserved.',
    'Use isolated failure injection to determine whether atomic rollback or legacy partial-grant behavior is required.',
    'reply/exp/money grant -> item1 lore/dry-run/actual checks -> result handling and rollback',
    'Inject full inventory, lore denial and actual failure; record exp/money/item state and reply result before/after.',
    'No failure injection or live inventory state exists.',
  ),
  residual(
    'E114-R14',
    'B',
    'E114',
    'quest-producer-failure-ignored',
    'open',
    'Static kill/goal full-slot failures and type6 missing-NPC failures are ignored by upper callers; progression consequences under saturation/missing spawn are unobserved.',
    'Instrument producer failure returns and test upper-caller behavior at slot saturation and missing NPC before deciding parity.',
    'kill/goal/type6 producer -> full-slot or missing-spawn failure -> ignored return -> quest step progression',
    'Reproduce full kill/goal slots and missing type6 NPC; capture registration, step completion and UI state.',
    'No saturated-slot or missing-spawn runtime path was executed.',
  ),
  residual(
    'E114-R15',
    'B',
    'E114',
    'quest-running-slot-sparse-zero',
    'open',
    'Static clear_running_quest can leave holes, treats questId 0 as prefix wildcard, and check_quest_runningidx(0) matches an empty slot; persistence round-trip consequences are unverified.',
    'Cover zero-quest, sparse-slot and compaction cases explicitly against the deployed 12-slot schema.',
    'running slots f320..f34c -> clear/check index logic -> save_player_quest -> ICharQuest QuestStepID01..12 -> reload',
    'Round-trip sparse/zero/duplicate slot vectors through an isolated deployed-schema database and verify reload/clear behavior.',
    'No live persistence round trip exists.',
  ),
  residual(
    'E114-R16',
    'B',
    'E114',
    'quest-client-auto-register-ui',
    'open',
    'Static client routes 0x10a/0x10b to 0x19d/0x19e, but selector 132 reaches a no-op epilogue; actual auto-registration packets and UI state remain unobserved.',
    'Keep selector-132 behavior open and verify client dispatch/UI effects using captured packets and controlled state.',
    'server quest-list/auto-register packet -> client 0x10a/0x10b -> selector 132 / 0x19d/0x19e -> quest UI',
    'Capture an auto-registered quest session and verify packet opcodes, selector target, UI changes and no-op outcome.',
    'No live client UI or packet capture exists.',
  ),
  residual(
    'E114-R17',
    'B',
    'E114',
    'quest-client-builder-tail-bytes',
    'open',
    'Static client analysis finds seven builders with 11 uninitialized payload tail bytes total; actual transmitted bytes depend on runtime stack content.',
    'Safe implementations must explicitly initialize tails while legacy parity tests capture the original behavior.',
    'client stack state -> seven request builders -> copied dynamic payload -> mux wire bytes',
    'Capture each builder payload under varied stack prefill and document exact tail bytes and server tolerance.',
    'No runtime builder payload or wire capture exists.',
  ),
  residual(
    'E114-R18',
    'B/C',
    'E114',
    'quest-dynamic-length-overflow',
    'open',
    'Six static dynamic-length rules exceed copy capacity in the natural maximum, with DL-23 most severe; producer bounds and overload consequences are unverified.',
    'Implement bounded copies with explicit overflow policy and add maximum-length and over-capacity fixtures.',
    'variable-length text/list producer -> DL-21..26 length calculation -> fixed copy buffer -> response builder',
    'Exercise natural maxima and over-capacity inputs, proving truncation/error behavior without memory corruption.',
    'No maximum-length runtime test or authoritative producer bound exists.',
  ),
  residual(
    'E114-R19',
    'C',
    'E114',
    'quest-corpus-and-db-census',
    'local-census-closed-historical-open',
    'Local snapshot census closes exactly four files in qst_files: three QST sources plus qsttool_manual.txt; raw VMDK matches those four inodes and has no QST table. NewQuest, NewQuestStep and Event each have 0 physical rows. Full historical QST corpus and QST-to-DB replay remain open.',
    'Use this exact local census as the available corpus baseline and obtain any broader historical QST/DB corpus before generalization.',
    'local QST files/raw VMDK -> QST parser -> NewQuest/NewQuestStep rows -> runtime quest loader',
    'Produce an authoritative full-corpus inventory and a one-to-one load ledger for every QST/NewQuest/NewQuestStep row.',
    'Only the four local files are present; no DB quest rows or broader historical corpus is available for replay.',
  ),
  residual(
    'E114-R20',
    'C/D',
    'E114',
    'quest-web-integration',
    'blocked-open',
    'Web product still does not consume the E114 quest contract and remains on temporary sandbox-frontier-trial quest behavior.',
    'Do not replace temporary quest logic until runtime replay and full corpus gates pass.',
    'E114/E115 static contracts -> Web quest engine/data adapter -> replay acceptance',
    'Pass runtime persistence/reward/protocol tests and replace temporary quests with data-driven behavior under regression gates.',
    'Runtime replay is blocked and product integration has not started.',
  ),
  residual(
    'E114-R21',
    'C/D',
    'E114',
    'quest-runtime-replay',
    'blocked-open',
    'Recorded SSH probe failed and no client/server, packet capture, SSH, live database, concurrency or failure injection was executed; the local VM log ends suspended.',
    'Build a disposable replay environment to validate wire frames, deployed-schema persistence, concurrency and crash recovery.',
    'disposable client -> mux/zoned -> isolated MySQL -> fault/concurrency injection -> recovery validation',
    'Run the complete isolated replay matrix with deterministic artifacts for frames, SQL/schema, concurrency, rewards and recovery.',
    'Runtime access is blocked; no dynamic E114 evidence exists.',
  ),
]);

assertEqual('residuals', 'total_count', RESIDUALS.length, 39);
assertEqual(
  'residuals',
  'ids_exact',
  RESIDUALS.map((entry) => entry.id).join(','),
  [
    ...Array.from({ length: 18 }, (_, index) => `E112-R${String(index + 1).padStart(2, '0')}`),
    ...Array.from({ length: 21 }, (_, index) => `E114-R${String(index + 1).padStart(2, '0')}`),
  ].join(','),
);
assertEqual('residuals', 'unique_ids', new Set(RESIDUALS.map((entry) => entry.id)).size, 39);
assert(
  'residuals',
  'required_fields_populated',
  RESIDUALS.every((entry) => [
    'id',
    'grade',
    'sourceRound',
    'area',
    'disposition',
    'currentEvidence',
    'implementationRequirement',
    'technicalPath',
    'acceptance',
    'openCondition',
  ].every((field) => typeof entry[field] === 'string' && entry[field].trim().length > 0)),
  'all 39 rows have evidence, requirement, path, acceptance and open condition',
);
assertDeepEqual(
  'residuals',
  'refined_dispositions',
  RESIDUALS.filter((entry) => entry.disposition !== 'open').map((entry) => [entry.id, entry.disposition]),
  [
    ['E112-R01', 'open-static-refined'],
    ['E112-R02', 'open-static-refined'],
    ['E112-R03', 'open-static-refined'],
    ['E112-R10', 'open-static-refined'],
    ['E112-R11', 'open-static-refined'],
    ['E112-R13', 'open-reconfirmed'],
    ['E112-R17', 'blocked-open'],
    ['E112-R18', 'blocked-open'],
    ['E114-R01', 'open-static-refined'],
    ['E114-R02', 'partially-closed-live-open'],
    ['E114-R19', 'local-census-closed-historical-open'],
    ['E114-R20', 'blocked-open'],
    ['E114-R21', 'blocked-open'],
  ],
);

runtimeEvidence.residuals = RESIDUALS;

const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  recordedRuntimeSshProbeAttempted: true,
  recordedRuntimeSshProbeSucceeded: false,
  liveClientStarted: false,
  liveServerStarted: false,
  liveDatabaseConnected: false,
  vmStarted: false,
  vmServiceStarted: false,
  vmModified: false,
  networkCapture: false,
  failureInjectionExecuted: false,
  databaseModified: false,
  webModified: false,
  gitModified: false,
  githubModified: false,
  sharedIndexesModified: false,
  originalResourcesModified: false,
  rawVmdkModified: false,
  allowedOutputs: [
    SCRIPT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-18-63-RR-07-RR-14-E115-运行态残余相机D3D门Event与QST数据库重放.md',
    ...OUTPUT_NAMES.map((name) => `${OUTPUT_DIRECTORY_RELATIVE}/${name}`),
  ],
});
databaseTruth.readonlyBoundary = READONLY_BOUNDARY;
assertEqual('boundary', 'static_only_true', READONLY_BOUNDARY.staticOnly, true);
assertEqual('boundary', 'verifier_ssh_unused', READONLY_BOUNDARY.verifierSshUsed, false);
assertEqual('boundary', 'runtime_replay_not_executed_boundary', READONLY_BOUNDARY.failureInjectionExecuted, false);
assertEqual('boundary', 'database_not_modified', READONLY_BOUNDARY.databaseModified, false);
assertEqual('boundary', 'raw_vmdk_not_modified', READONLY_BOUNDARY.rawVmdkModified, false);

const sourceIdentity = {
  schema: `${SCHEMA_ID}-source-identity`,
  schemaVersion: 1,
  artifact: 'gayax-e115-source-identity-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.round,
  date: ROUND.date,
  routes: ROUND.routes,
  status: ROUND.status,
  sourceHierarchy: {
    logicalSnapshotRoot: 'server/home/game/newworld/zoned',
    snapshotRole:
      'Pre-run extraction used as the historical 2018 log continuity evidence basis; filesystem timestamps are 2026 extraction artifacts.',
    rawVmdkRole:
      'Current post-host-run disk state used for deployed FRM/MYD and raw directory/dentry drift evidence; not pristine 2018 state.',
    clientRole: 'Canonical PE32 client gayax.bin for D3D static function/byte anchors.',
    vmdkExtractorPartitionRule:
      'Each /game/... extraction selects partition 2 (startLba=96390); each /lib/... extraction selects partition 3 (startLba=163943325).',
  },
  snapshotTimeline: SNAPSHOT_WINDOW,
  inputArtifacts: Object.fromEntries(
    Object.values(loadedInputs).map((loaded) => [loaded.meta.id, loaded.meta]),
  ),
  vmdkLayout: {
    descriptor: newWorldLayout.descriptorFile,
    partitions: newWorldLayout.partitions,
    gamePartition: qstLayout.partition,
    libPartition: newWorldLayout.partition,
    filesystem: newWorldLayout.filesystem,
    extentCount: newWorldLayout.extents.length,
    extents: newWorldLayout.extents,
    rawDirectoryCensus: {
      zonedLiveDentries: 547,
      zonedRawDirectorySlots: 569,
      zonedDeletedInodeZeroSlots: 22,
      qstDirectoryFiles: qstRawDirectory.length,
      newWorldQuestLikeTables: rawEvidence.questLikeTables,
      qstTablePresent: false,
    },
  },
  sourcePurity: {
    snapshotIsPreRunExtraction: true,
    rawVmdkIsPristine2018State: false,
    rawVmdkContains20261216Files: true,
    rawVmdkContainsMutated20180722Files: true,
    comparisonMethod:
      'Byte-compare all 114 pre-existing valid syslog dentries in raw VMDK against the pre-run extraction snapshot; classify 19 raw .20261216 entries and one inode-0 entry separately.',
    result: {
      comparable: 114,
      unchanged: 97,
      changed: 17,
      inodeZeroAbsentFromSnapshot: 1,
      new20261216AbsentFromSnapshot: 19,
    },
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const replayContract = {
  schema: `${SCHEMA_ID}-replay-contract`,
  schemaVersion: 1,
  artifact: 'gayax-e115-replay-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.round,
  routes: ROUND.routes,
  status: 'blocked-not-executed',
  execution: {
    executed: false,
    runtimeReplayBlocked: true,
    runtimeReplayExecuted: false,
    liveBehaviorInferred: false,
    blockerSummary:
      'Recorded SSH/VPC access attempts failed, vmrun list reported zero running VMs, and vmware.log ends suspended.',
    recordedProbe: runtimeProbe,
  },
  nonExecutionStatement:
    'No client, server, VM, service, database, network capture, SSH command, GUI operation, or failure injection was performed by this verifier. Replay rows below are unexecuted acceptance gates.',
  observedStaticInputs: {
    qst: {
      availableFiles: qstCensus.fileCount,
      parsedSources: 3,
      manual: 1,
      inputClasses,
      parsed: qstParsed,
      manualKeywords,
    },
    database: {
      NewQuest: {
        deployedColumns: newQuestTruth.schema.columnCount,
        deployedRecordLength: newQuestTruth.schema.recordLength,
        CharacteristicsOffset: 52,
        StartQuestStepIDOffset: 81,
        physicalRows: 0,
      },
      NewQuestStep: {
        deployedColumns: newQuestStepTruth.schema.columnCount,
        deployedRecordLength: newQuestStepTruth.schema.recordLength,
        physicalRows: 0,
      },
      ICharQuest: {
        deployedColumns: iCharQuestDefinition.columns.length,
        deployedRecordLength: iCharQuestDefinition.recordLength,
        physicalRows: 2,
        rowIdentities: iCharQuestRows.map((row) => ({
          rowIndex: row.rowIndex,
          rawStatusByte: row.rawStatusByte,
          CharID: row.CharID,
          ServerID: row.ServerID,
          LastModifiedUtc: row.LastModified.iso8601Utc,
          allQuestStepSlotsZero: row.allQuestStepSlotsZero,
          recordSha256: row.recordSha256,
        })),
        canonicalSqlColumnCount: canonicalICharQuestColumns.length,
        canonicalSqlHasQuestStepIDColumns: false,
      },
      Event: {
        deployedColumns: eventTruth.schema.columnCount,
        deployedRecordLength: eventTruth.schema.recordLength,
        physicalRows: 0,
      },
    },
    historicalLogs: {
      corpusFiles: corpusRows.length,
      corpusBytes: corpusRows.reduce((total, row) => total + row.bytes, 0),
      aggregateSha256: corpusAggregateHash,
      tokenCounts: corpusCounts,
      exactHits: corpusHits.map((hit) => ({
        fileName: hit.fileName,
        line: hit.line,
        offset: hit.offset,
        lineByteStart: hit.lineByteStart,
        lineByteEndInclusive: hit.lineByteEndInclusive,
        text: hit.text,
      })),
      interpretation:
        'Historical reachability of DoUpChangeTarget target-missing and ICharQuest initialization is observed in logs, but this is not a live replay and does not bind the 2026 ICharQuest rows to 2018 state.',
    },
    d3d: {
      clientSha256: loadedInputs.client_bin.meta.sha256,
      FUN_00613f70_Sha256: sha256(function613f70),
      FUN_006077d0_Sha256: sha256(function6077d0),
      FUN_0060f810_Sha256: sha256(function60f810),
      FUN_00614360_Sha256: sha256(function614360),
      numericOrdinalHistogram: { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
      unresolved: ['E112-R09', 'E112-R10', 'E112-R11'],
    },
  },
  qstToDatabaseMapping: {
    canExecuteFromCurrentSnapshot: false,
    reason:
      'QST 100/124/125 are parseable and NewQuest.frm/NewQuestStep.frm are present, but both MYD files are 0 B and there is no QST table. A compiler/import mapping plus seeded rows is required before replay.',
    sources: [
      { questId: 100, fileName: '100.providing_stone_head.qst', stepCount: 5 },
      { questId: 124, fileName: '124.ita_errand.qst', stepCount: 8 },
      { questId: 125, fileName: '125.mito_training.qst', stepCount: 9 },
    ],
    targetTables: ['NewQuest', 'NewQuestStep'],
    rowsAvailable: 0,
    requiredJoinKeys: ['QuestID', 'QuestStepID', 'NextStepID'],
  },
  historicalDiagnosticsToReproduce: {
    door: {
      sourceLog: 'syslog.zoned199.20180721',
      line: 8299,
      offset: 430_147,
      evidence:
        'Jul 22 01:11:08 DoUpChangeTarget(): target spawn(id=2122) not found',
      targetResiduals: ['E112-R01', 'E112-R02', 'E112-R03'],
    },
    quest: {
      sourceLog: 'syslog.zoned299.20180716',
      lines: [
        {
          line: 2204,
          offset: 178_362,
          evidence:
            'Jul 16 03:46:52 <SYSERR> CharID=3 not found on ICharQuest, insert new one and initialized to 0.',
        },
        {
          line: 6248,
          offset: 463_400,
          evidence:
            'Jul 16 20:21:22 <SYSERR> CharID=4 not found on ICharQuest, insert new one and initialized to 0.',
        },
      ],
      targetResiduals: ['E114-R02', 'E114-R15', 'E114-R19', 'E114-R21'],
    },
  },
  prerequisites: [
    {
      id: 'E115-P01',
      gate: 'isolated-runtime-access',
      satisfied: false,
      requirement: 'Disposable VM/client/server/MySQL environment with approved read-write scope and teardown.',
    },
    {
      id: 'E115-P02',
      gate: 'valid-event-quest-corpus',
      satisfied: false,
      requirement: 'Valid Event and NewQuest/NewQuestStep data plus an authoritative QST compiler/import mapping.',
    },
    {
      id: 'E115-P03',
      gate: 'instrumented-client',
      satisfied: false,
      requirement: 'Read-only breakpoints/tracing for door ingress, D3D state calls, input/output and frame capture.',
    },
    {
      id: 'E115-P04',
      gate: 'isolated-database-replica',
      satisfied: false,
      requirement: 'Deployed-schema MySQL replica for read/save SQL, slot round trips and failure injection.',
    },
    {
      id: 'E115-P05',
      gate: 'static-baseline',
      satisfied: true,
      requirement: 'Deterministic E115 static verifier with immutable inputs, 39 residual dispositions and byte-exact readback.',
    },
  ],
  unexecutedReplayPlan: [
    {
      id: 'E115-STEP-01',
      phase: 'environment-gate',
      action: 'Restore a disposable frozen snapshot and record VM/client/server/DB versions and hashes.',
      expectedObservation: 'Environment identity matches frozen inputs and no production target is touched.',
      residualIds: ['E112-R17', 'E114-R21'],
      executed: false,
    },
    {
      id: 'E115-STEP-02',
      phase: 'corpus-and-schema',
      action: 'Load an authoritative QST/Event corpus into a disposable DB; capture deployed ICharQuest DDL and query outcomes.',
      expectedObservation: 'QST rows map deterministically to NewQuest/NewQuestStep; deployed schema and migration status are explicit.',
      residualIds: ['E112-R13', 'E114-R01', 'E114-R02', 'E114-R19'],
      executed: false,
    },
    {
      id: 'E115-STEP-03',
      phase: 'door-and-camera',
      action: 'Instrument actor input, switch cases, 0x8002 frames, DoUpChangeTarget context and scene/D3D numeric dispatch.',
      expectedObservation: 'Each reachable caller/context and ordinal-to-setter/GPU effect is captured with no live-state guessing.',
      residualIds: [
        'E112-R01',
        'E112-R02',
        'E112-R03',
        'E112-R04',
        'E112-R05',
        'E112-R06',
        'E112-R07',
        'E112-R08',
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ],
      executed: false,
    },
    {
      id: 'E115-STEP-04',
      phase: 'quest-replay',
      action: 'Run QST steps, QNA/getitem/producer boundaries, reward failures, malformed next/slot cases and persistence round trips.',
      expectedObservation: 'Wire bytes, slot/reward/save transitions and failure/rollback behavior are deterministic and reviewed.',
      residualIds: [
        'E114-R03',
        'E114-R04',
        'E114-R05',
        'E114-R06',
        'E114-R07',
        'E114-R08',
        'E114-R09',
        'E114-R10',
        'E114-R11',
        'E114-R12',
        'E114-R13',
        'E114-R14',
        'E114-R15',
        'E114-R16',
        'E114-R17',
        'E114-R18',
      ],
      executed: false,
    },
    {
      id: 'E115-STEP-05',
      phase: 'web-and-parity-gate',
      action: 'Only after dynamic contracts close, wire adapters and compare captured frames/state regressions.',
      expectedObservation: 'No product claim precedes runtime evidence; pixel/regression thresholds are met.',
      residualIds: ['E112-R18', 'E114-R20'],
      executed: false,
    },
  ],
  exitCriteria: [
    'Runtime probe succeeds in a disposable environment and execution provenance is recorded.',
    'Every residual row is either closed with a reproducible trace/artifact or explicitly retained with a revised blocker.',
    'QST/DB rows and Event rows used for replay are immutable, hashed and mapped without silent loss.',
    'D3D ordinals have authoritative setter mapping or remain explicitly numeric.',
    'Persistence, concurrency and failure cases are observed from the isolated database replica.',
  ],
  residuals: RESIDUALS,
  readonlyBoundary: READONLY_BOUNDARY,
};

const evidence = {
  schema: `${SCHEMA_ID}-evidence`,
  schemaVersion: 1,
  artifact: 'gayax-e115-evidence-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.round,
  date: ROUND.date,
  title: ROUND.title,
  routes: ROUND.routes,
  status: ROUND.status,
  staticOnly: true,
  runtimeReplayBlocked: true,
  runtimeReplayExecuted: false,
  liveBehaviorInferred: false,
  summary: {
    assertionsAreRecordedInManifest: true,
    residualCount: RESIDUALS.length,
    sourceInputCount: INPUT_SPECS.length,
    vmdkSparseExtents: 32,
    databaseFilesVerified: 12,
    databaseSchemas: {
      NewQuest: '30 cols / 213 B / 0 rows',
      NewQuestStep: '25 cols / 219 B / 0 rows',
      Event: '11 cols / 39 B / 0 rows',
      ICharQuest: '17 cols / 314 B / 2 physical rows',
    },
    qstFiles: 4,
    qstParsedSources: 3,
    historicalLogFiles: 119,
    historicalLogExactHits: 3,
    rawDiskChangedSyslogs: 17,
    rawDiskNew20261216Syslogs: 19,
    rawDiskInodeZeroSyslogs: 1,
    d3dFunctionAnchors: 4,
  },
  evidenceLayers: [
    {
      id: 'E115-L01',
      layer: 'source-and-snapshot-identity',
      grade: 'A',
      claim:
        'All frozen inputs, VMDK layout, deployed DB files and QST snapshots match exact hashes/inodes; snapshot and raw-disk timelines are separated.',
      artifact: 'source-identity.json',
    },
    {
      id: 'E115-L02',
      layer: 'deployed-database-truth',
      grade: 'A',
      claim:
        'Deployed NewQuest/NewQuestStep/Event/ICharQuest FRM/MYD truth is recomputed; NewQuest/NewQuestStep/Event are empty and ICharQuest has two 2026 rows with 12 zero slots.',
      artifact: 'database-truth.json',
    },
    {
      id: 'E115-L03',
      layer: 'qst-corpus',
      grade: 'A',
      claim:
        'Exactly four files exist in qst_files (3 QST + manual); parsed step types match E114 and expose seven input classes, with no DB rows available for replay.',
      artifact: 'replay-contract.json',
    },
    {
      id: 'E115-L04',
      layer: 'historical-log-continuity',
      grade: 'A/B',
      claim:
        'The 119-file pre-run continuity corpus has one DoUpChangeTarget target-missing hit and two ICharQuest missing-row hits, with zero Event/NewQuest/QuestStep token hits.',
      artifact: 'runtime-evidence.json',
    },
    {
      id: 'E115-L05',
      layer: 'raw-disk-drift',
      grade: 'A/B',
      claim:
        'Raw VMDK contains 134 syslog name slots including one inode-0 entry, 19 .20261216 files and 17 changed historical-named files vs snapshot; it is not pristine 2018 state.',
      artifact: 'runtime-evidence.json',
    },
    {
      id: 'E115-L06',
      layer: 'd3d-static-refinement',
      grade: 'A/B',
      claim:
        'FUN_00613f70 ordinal push/vcall and helper byte anchors are exact; canonical D3D state semantics and GPU behavior remain open.',
      artifact: 'runtime-evidence.json',
    },
    {
      id: 'E115-L07',
      layer: 'runtime-gate',
      grade: 'D',
      claim:
        'Recorded SSH probe did not succeed, zero VMs were running, the VM log ends suspended, and replay was not executed.',
      artifact: 'replay-contract.json',
    },
    {
      id: 'E115-L08',
      layer: 'residual-disposition',
      grade: 'mixed',
      claim:
        'All 39 E112/E114 residuals are retained with explicit evidence, implementation requirement, technical path, acceptance and open condition.',
      artifact: 'runtime-evidence.json',
    },
  ],
  runtimeGate: {
    sshProbeAttempted: true,
    sshCommandSucceeded: false,
    runtimeReplayBlocked: true,
    runtimeReplayExecuted: false,
    liveBehaviorInferred: false,
  },
  findings: [
    {
      id: 'E115-F01',
      claim: 'The deployed NewQuest schema is 30 cols/213 B with Characteristics at +52; E114 loader contract remains 17 fields/56 B.',
      anchors: ['NewQuest.frm', 'E114 contract'],
    },
    {
      id: 'E115-F02',
      claim: 'Deployed ICharQuest.frm has 17 cols including 12 QuestStepID columns; canonical CharDev.sql has 8 cols and omits them.',
      anchors: ['ICharQuest.frm', 'CharDev.sql'],
    },
    {
      id: 'E115-F03',
      claim: 'NewQuest, NewQuestStep and Event MYD files are all 0 B; ICharQuest contains two 2026 rows with all 12 consecutive slots zero.',
      anchors: ['raw VMDK SQL data'],
    },
    {
      id: 'E115-F04',
      claim: 'qst_files contains exactly the three E114 QST samples plus the tool manual; no QST table exists and no DB rows are available for QST mapping.',
      anchors: ['qst_files raw directory', 'NewWorld raw directory'],
    },
    {
      id: 'E115-F05',
      claim: 'The pre-run continuity corpus reaches DoUpChangeTarget target-missing once and ICharQuest missing-row initialization twice for 2018 CharID 3/4.',
      anchors: ['syslog.zoned199.20180721', 'syslog.zoned299.20180716'],
    },
    {
      id: 'E115-F06',
      claim: 'Raw VMDK has post-host-run drift: 19 .20261216 files, 17 changed historical-named syslogs and one inode-0 syslog absent from snapshot.',
      anchors: ['raw VMDK dentry byte comparison'],
    },
    {
      id: 'E115-F07',
      claim: 'FUN_00613f70 has 13 ordinal pushes and 10 +0xc8 virtual calls; helper spans are exact but canonical D3D mapping remains unproved.',
      anchors: ['gayax.bin 0x613f70', '0x6077d0', '0x60f810', '0x614360'],
    },
    {
      id: 'E115-F08',
      claim: 'Runtime replay is blocked: recorded SSH/ICMP probes failed, vmrun list showed zero running VMs and vmware.log ends suspended.',
      anchors: ['recorded probe', 'vmware.log:1476'],
    },
  ],
  residualSummary: {
    total: RESIDUALS.length,
    byDisposition: Object.fromEntries(
      [...new Set(RESIDUALS.map((entry) => entry.disposition))]
        .sort()
        .map((disposition) => [
          disposition,
          RESIDUALS.filter((entry) => entry.disposition === disposition).length,
        ]),
    ),
  },
  residuals: RESIDUALS,
  inputArtifacts: Object.fromEntries(
    Object.values(loadedInputs).map((loaded) => [loaded.meta.id, loaded.meta]),
  ),
  outputReferences: CONTENT_OUTPUT_NAMES.map((name) => `${OUTPUT_DIRECTORY_RELATIVE}/${name}`),
  readonlyBoundary: READONLY_BOUNDARY,
};

assertEqual('evidence', 'finding_count', evidence.findings.length, 8);
assertEqual('evidence', 'residual_count', evidence.residuals.length, 39);
assertEqual('evidence', 'evidence_layer_count', evidence.evidenceLayers.length, 8);
assertEqual(
  'evidence',
  'residual_disposition_total',
  Object.values(evidence.residualSummary.byDisposition).reduce((total, count) => total + count, 0),
  39,
);
assertDeepEqual(
  'evidence',
  'runtime_gate_flags',
  evidence.runtimeGate,
  {
    sshProbeAttempted: true,
    sshCommandSucceeded: false,
    runtimeReplayBlocked: true,
    runtimeReplayExecuted: false,
    liveBehaviorInferred: false,
  },
);

const serializedContent = {
  'database-truth.json': Buffer.from(stableJson(databaseTruth), 'utf8'),
  'evidence.json': Buffer.from(stableJson(evidence), 'utf8'),
  'replay-contract.json': Buffer.from(stableJson(replayContract), 'utf8'),
  'runtime-evidence.json': Buffer.from(stableJson(runtimeEvidence), 'utf8'),
  'source-identity.json': Buffer.from(stableJson(sourceIdentity), 'utf8'),
};

const scriptManifest = canonicalArtifact(
  SCRIPT_RELATIVE_PATH,
  fs.readFileSync(SCRIPT_PATH),
);
const contentArtifacts = Object.fromEntries(
  CONTENT_OUTPUT_NAMES.map((name) => [
    name,
    canonicalArtifact(`${OUTPUT_DIRECTORY_RELATIVE}/${name}`, serializedContent[name]),
  ]),
);

const preSummaryAssertionTotal = assertions.length;
const preSummaryUnique = new Set(assertions.map((entry) => entry.id)).size;
assertEqual('manifest', 'assertion_ids_unique_before_summary', preSummaryUnique, preSummaryAssertionTotal);
assertEqual('manifest', 'assertion_failures_zero', assertions.filter((entry) => !entry.passed).length, 0);
assertEqual('manifest', 'content_output_count', Object.keys(serializedContent).length, 5);
assertEqual('manifest', 'total_output_count', OUTPUT_NAMES.length, 6);

const assertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.passed).length,
  failed: assertions.filter((entry) => !entry.passed).length,
  uniqueIds: new Set(assertions.map((entry) => entry.id)).size,
  byCategory: Object.fromEntries(
    [...new Set(assertions.map((entry) => entry.category))]
      .sort()
      .map((category) => [
        category,
        assertions.filter((entry) => entry.category === category).length,
      ]),
  ),
};

const manifest = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  artifact: 'gayax-e115-runtime-camera-door-quest-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.round,
  date: ROUND.date,
  routes: ROUND.routes,
  status: ROUND.status,
  script: scriptManifest,
  files: CONTENT_OUTPUT_NAMES.map((name) => contentArtifacts[name]),
  expectedFiles: [...OUTPUT_NAMES].sort((left, right) => left.localeCompare(right)),
  selfExcluded: 'manifest.json',
  hashes: {
    script: {
      path: scriptManifest.path,
      sha256: scriptManifest.sha256,
    },
    content: Object.fromEntries(
      CONTENT_OUTPUT_NAMES.map((name) => [name, contentArtifacts[name].sha256]),
    ),
  },
  inputArtifacts: Object.fromEntries(
    Object.values(loadedInputs).map((loaded) => [loaded.meta.id, loaded.meta]),
  ),
  assertions: {
    summary: assertionSummary,
    items: assertions,
  },
  residualSummary: evidence.residualSummary,
  runtimeGate: evidence.runtimeGate,
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    expectedReadbackMatchCount: OUTPUT_NAMES.length,
    writeModeIdempotent: true,
    fixedDatesOnly: true,
    absolutePathsExcluded: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const serializedOutputs = {
  ...serializedContent,
  'manifest.json': Buffer.from(stableJson(manifest), 'utf8'),
};

if (WRITE_MODE) {
  fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(OUTPUT_DIRECTORY, fileName), serializedOutputs[fileName]);
  }
}

const readbackMismatches = [];
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(OUTPUT_DIRECTORY, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const diskBytes = fs.readFileSync(targetPath);
  const expectedBytes = serializedOutputs[fileName];
  if (!diskBytes.equals(expectedBytes)) {
    readbackMismatches.push({
      fileName,
      reason: diskBytes.length === expectedBytes.length ? 'byte-mismatch' : 'length-mismatch',
      diskBytes: diskBytes.length,
      expectedBytes: expectedBytes.length,
      diskSha256: sha256(diskBytes),
      expectedSha256: sha256(expectedBytes),
    });
  }
}

const unexpectedEntries = fs.existsSync(OUTPUT_DIRECTORY)
  ? fs.readdirSync(OUTPUT_DIRECTORY, { withFileTypes: true })
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];

const outputManifests = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => [
    fileName,
    canonicalArtifact(`${OUTPUT_DIRECTORY_RELATIVE}/${fileName}`, serializedOutputs[fileName]),
  ]),
);

const report = {
  mode: WRITE_MODE ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.round,
  routes: ROUND.routes,
  status: ROUND.status,
  runtimeGate: evidence.runtimeGate,
  findings: evidence.findings.length,
  residuals: RESIDUALS.length,
  assertions: assertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...outputManifests,
  },
};

process.stdout.write(`${stableJson(report)}`);
if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) {
  process.exitCode = 1;
}
