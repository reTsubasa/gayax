#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readLegacyTableBuffers } from './legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECTOR_BYTES = 512;
const EXT3_MAGIC_OFFSET = 56;
const EXT3_MAGIC = 0xef53;
const PATROL_TABLE_PATH = '/lib/mysql/NewWorld/PatrolNode';

export const DEFAULT_VMDK_DIR = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌服务端',
  'Gayax辉煌服务端',
  'Red Hat Linux',
  'Red Hat Linux',
);
export const DEFAULT_OUTPUT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-patrol-nodes.json',
);
export const DEFAULT_CONTENT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-content.json',
);

export const PATROL_NODE_SOURCE_FILES = Object.freeze({
  frm: Object.freeze({
    path: `${PATROL_TABLE_PATH}.frm`,
    bytes: 8798,
    sha256: '2536d040237be5cb03e828d5f96c72044fcb5cf072efa35b0604915592913bb2',
  }),
  myd: Object.freeze({
    path: `${PATROL_TABLE_PATH}.MYD`,
    bytes: 49383,
    sha256: 'f64be71ca9c6595ca7d514e242f23a1af4d4a56ff59738f83568fcc71e899a69',
  }),
  myi: Object.freeze({
    path: `${PATROL_TABLE_PATH}.MYI`,
    bytes: 30720,
    sha256: 'c386aeea8499b29b66f93e390d06f47388e7b9ff5eede820a4ebc6ffff8e8139',
  }),
});

const EXPECTED_COLUMNS = [
  ['ZoneID', 'smallint'],
  ['PatrolPathID', 'int'],
  ['Serial', 'smallint'],
  ['WaitTime', 'smallint'],
  ['X', 'float'],
  ['Y', 'float'],
  ['Z', 'float'],
  ['SayStringID', 'int'],
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readExact(fd, buffer, offset, length, position) {
  let total = 0;
  while (total < length) {
    const read = fs.readSync(fd, buffer, offset + total, length - total, position + total);
    if (read === 0) {
      throw new Error(`文件提前结束: ${position + total}+${length - total}`);
    }
    total += read;
  }
}

function toSafeNumber(value, label) {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`${label} 超出安全整数范围: ${value}`);
  }
  return Number(value);
}

function parseVmdkDescriptor(directory) {
  const descriptorNames = fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => (
      name.toLowerCase().endsWith('.vmdk')
      && !/-s\d+\.vmdk$/i.test(name)
    ))
    .sort();
  if (descriptorNames.length !== 1) {
    throw new Error(
      `VMDK 目录应包含一个描述文件，实际找到 ${descriptorNames.length} 个: ${directory}`,
    );
  }
  const descriptorName = descriptorNames[0];
  const descriptorPath = path.join(directory, descriptorName);
  const lines = fs.readFileSync(descriptorPath, 'utf8').split(/\r?\n/);
  const extents = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const match = /^RW\s+(\d+)\s+SPARSE\s+"([^"]+)"/i.exec(line);
    if (match) {
      extents.push({
        sectors: Number(match[1]),
        fileName: match[2],
      });
    }
  }
  if (extents.length === 0) {
    throw new Error(`VMDK 描述文件未声明 SPARSE extent: ${descriptorPath}`);
  }
  return { descriptorName, extents };
}

class SparseExtent {
  constructor(filePath, descriptorSectors) {
    this.filePath = filePath;
    this.fd = fs.openSync(filePath, 'r');
    this.grainCache = new Map();
    this.grainTableCache = new Map();
    try {
      const header = Buffer.alloc(SECTOR_BYTES);
      readExact(this.fd, header, 0, SECTOR_BYTES, 0);
      if (header.toString('ascii', 0, 4) !== 'KDMV') {
        throw new Error(`不是稀疏 VMDK extent: ${filePath}`);
      }
      this.headerSha256 = sha256(header);
      this.physicalBytes = fs.statSync(filePath).size;
      this.descriptorSectors = descriptorSectors;
      this.capacity = toSafeNumber(header.readBigUInt64LE(12), 'extent capacity');
      this.grainSectors = toSafeNumber(header.readBigUInt64LE(20), 'grain sectors');
      this.numGtesPerGrainTable = header.readUInt32LE(44);
      this.grainDirectoryOffset =
        toSafeNumber(header.readBigUInt64LE(56), 'grain directory offset')
        * SECTOR_BYTES;
      if (this.capacity !== descriptorSectors) {
        throw new Error(
          `VMDK extent 扇区数不一致: ${filePath} 为 ${this.capacity}，描述文件为 ${descriptorSectors}`,
        );
      }
      if (
        this.grainSectors < 1
        || this.numGtesPerGrainTable < 1
      ) {
        throw new Error(`VMDK extent 几何信息非法: ${filePath}`);
      }
      this.grainBytes = this.grainSectors * SECTOR_BYTES;
      this.grainsPerGroup = this.grainSectors * this.numGtesPerGrainTable;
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
    if (this.grainTableCache.has(group)) {
      return this.grainTableCache.get(group);
    }
    const entry = this.readAt(this.grainDirectoryOffset + group * 4, 4);
    const tableSector = entry.readUInt32LE(0);
    let table = null;
    if (tableSector !== 0 && tableSector !== 1) {
      const raw = this.readAt(
        tableSector * SECTOR_BYTES,
        this.numGtesPerGrainTable * 4,
      );
      table = new Uint32Array(raw.buffer, raw.byteOffset, this.numGtesPerGrainTable).slice();
    }
    this.grainTableCache.set(group, table);
    return table;
  }

  grain(grainIndex) {
    if (this.grainCache.has(grainIndex)) {
      return this.grainCache.get(grainIndex);
    }
    const group = Math.floor(grainIndex / this.numGtesPerGrainTable);
    const withinGroup = grainIndex % this.numGtesPerGrainTable;
    const table = this.grainTable(group);
    let data = null;
    if (table) {
      const gte = table[withinGroup];
      if (gte !== 0 && gte !== 1) {
        const grainSector = gte & ~1;
        data = this.readAt(grainSector * SECTOR_BYTES, this.grainBytes);
      }
    }
    if (this.grainCache.size >= 1024) {
      this.grainCache.clear();
    }
    this.grainCache.set(grainIndex, data);
    return data;
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(`VMDK extent 越界读取: ${offset}+${size}/${this.bytes}`);
    }
    const output = Buffer.alloc(size);
    let position = offset;
    let written = 0;
    while (written < size) {
      const grainIndex = Math.floor(position / this.grainBytes);
      const withinGrain = position % this.grainBytes;
      const take = Math.min(size - written, this.grainBytes - withinGrain);
      const grain = this.grain(grainIndex);
      if (grain) {
        grain.copy(output, written, withinGrain, withinGrain + take);
      }
      position += take;
      written += take;
    }
    return output;
  }
}

class VmdkDisk {
  constructor(directory) {
    const descriptor = parseVmdkDescriptor(directory);
    this.descriptorName = descriptor.descriptorName;
    this.extents = descriptor.extents.map((extent) => (
      new SparseExtent(path.join(directory, extent.fileName), extent.sectors)
    ));
    this.extentBytes = descriptor.extents[0].sectors * SECTOR_BYTES;
    this.bytes = this.extents.reduce((total, extent) => total + extent.bytes, 0);
  }

  close() {
    for (const extent of this.extents) {
      extent.close();
    }
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(`VMDK 越界读取: ${offset}+${size}/${this.bytes}`);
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
    const type = mbr[offset + 4];
    return {
      index: index + 1,
      type,
      startLba: mbr.readUInt32LE(offset + 8),
      sectors: mbr.readUInt32LE(offset + 12),
    };
  }).filter((partition) => partition.type !== 0 && partition.sectors > 0);
}

class Ext3FileSystem {
  constructor(disk, partition) {
    this.disk = disk;
    this.partitionBase = partition.startLba * SECTOR_BYTES;
    this.blockCache = new Map();
    this.directoryCache = new Map();
    const superblock = disk.read(this.partitionBase + 1024, 1024);
    if (superblock.readUInt16LE(EXT3_MAGIC_OFFSET) !== EXT3_MAGIC) {
      throw new Error(`分区 ${partition.index} 不是 ext2/ext3 文件系统`);
    }
    this.inodesCount = superblock.readUInt32LE(0);
    this.blocksCount = superblock.readUInt32LE(4);
    this.firstDataBlock = superblock.readUInt32LE(20);
    this.logBlockSize = superblock.readUInt32LE(24);
    this.blockSize = 1024 << this.logBlockSize;
    this.inodesPerGroup = superblock.readUInt32LE(40);
    const revision = superblock.readUInt32LE(76);
    this.revision = revision;
    this.inodeSize = revision >= 1 ? superblock.readUInt16LE(88) : 128;
    this.groupDescriptorTableOffset = (
      this.partitionBase
      + (this.firstDataBlock + 1) * this.blockSize
    );
  }

  readBlock(block) {
    if (block === 0) {
      return Buffer.alloc(this.blockSize);
    }
    if (this.blockCache.has(block)) {
      return this.blockCache.get(block);
    }
    const data = this.disk.read(
      this.partitionBase + block * this.blockSize,
      this.blockSize,
    );
    if (this.blockCache.size >= 256) {
      this.blockCache.clear();
    }
    this.blockCache.set(block, data);
    return data;
  }

  readInode(inodeNumber) {
    if (inodeNumber < 1 || inodeNumber > this.inodesCount) {
      throw new RangeError(`ext3 inode 越界: ${inodeNumber}`);
    }
    const group = Math.floor((inodeNumber - 1) / this.inodesPerGroup);
    const index = (inodeNumber - 1) % this.inodesPerGroup;
    const groupDescriptor = this.disk.read(
      this.groupDescriptorTableOffset + group * 32,
      32,
    );
    const inodeTableBlock = groupDescriptor.readUInt32LE(8);
    const raw = this.disk.read(
      this.partitionBase
        + inodeTableBlock * this.blockSize
        + index * this.inodeSize,
      this.inodeSize,
    );
    const mode = raw.readUInt16LE(0);
    let size = raw.readUInt32LE(4);
    if (this.inodeSize >= 112) {
      size += raw.readUInt32LE(108) * 2 ** 32;
    }
    return {
      mode,
      size,
      pointers: Array.from({ length: 15 }, (_, position) => (
        raw.readUInt32LE(40 + position * 4)
      )),
    };
  }

  *indirectBlocks(block, level) {
    if (block === 0) {
      return;
    }
    const raw = this.readBlock(block);
    const count = this.blockSize / 4;
    for (let index = 0; index < count; index += 1) {
      const child = raw.readUInt32LE(index * 4);
      if (child === 0) {
        yield 0;
      } else if (level === 1) {
        yield child;
      } else {
        yield* this.indirectBlocks(child, level - 1);
      }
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

  listDirectory(inodeNumber) {
    if (this.directoryCache.has(inodeNumber)) {
      return this.directoryCache.get(inodeNumber);
    }
    const data = this.readInodeData(inodeNumber);
    const entries = new Map();
    let position = 0;
    while (position + 8 <= data.length) {
      const childInode = data.readUInt32LE(position);
      const recordLength = data.readUInt16LE(position + 4);
      const nameLength = data[position + 6];
      const fileType = data[position + 7];
      if (recordLength < 8 || position + recordLength > data.length) {
        throw new Error(`ext3 目录记录损坏: inode ${inodeNumber}`);
      }
      if (childInode !== 0) {
        const name = data.toString(
          'utf8',
          position + 8,
          position + 8 + nameLength,
        );
        if (name !== '.' && name !== '..') {
          entries.set(name, { inode: childInode, fileType });
        }
      }
      position += recordLength;
    }
    this.directoryCache.set(inodeNumber, entries);
    return entries;
  }

  resolve(filePath) {
    let inode = 2;
    for (const component of filePath.split('/').filter(Boolean)) {
      const entry = this.listDirectory(inode).get(component);
      if (!entry) {
        throw new Error(`ext3 路径不存在: ${filePath} 缺少 ${component}`);
      }
      inode = entry.inode;
    }
    return inode;
  }

  readFile(filePath) {
    return this.readInodeData(this.resolve(filePath));
  }
}

export function extractVmdkFiles(vmdkDir, fileSpecs) {
  if (!Array.isArray(fileSpecs) || fileSpecs.length === 0) {
    throw new Error('至少需要一个 VMDK 提取文件定义');
  }
  const disk = new VmdkDisk(vmdkDir);
  try {
    const partitions = readPartitions(disk);
    let selected = null;
    for (const partition of partitions) {
      if (partition.type !== 0x83) continue;
      let fileSystem;
      try {
        fileSystem = new Ext3FileSystem(disk, partition);
        fileSystem.resolve(fileSpecs[0].path);
      } catch {
        continue;
      }
      selected = { partition, fileSystem };
      break;
    }
    if (!selected) {
      throw new Error(`VMDK 中未找到 ext3 分区或 ${fileSpecs[0].path}`);
    }
    const files = {};
    for (const spec of fileSpecs) {
      const inode = selected.fileSystem.resolve(spec.path);
      const inodeInfo = selected.fileSystem.readInode(inode);
      files[spec.key] = {
        ...spec,
        buffer: selected.fileSystem.readFile(spec.path),
        inode,
        inodeSize: inodeInfo.size,
        blockPointers: inodeInfo.pointers,
      };
    }
    const descriptorPath = path.join(vmdkDir, disk.descriptorName);
    const descriptorBuffer = fs.readFileSync(descriptorPath);
    return {
      files,
      source: {
        descriptor: disk.descriptorName,
        descriptorFile: {
          name: disk.descriptorName,
          bytes: descriptorBuffer.length,
          sha256: sha256(descriptorBuffer),
        },
        partitions: partitions.map((partition) => ({
          index: partition.index,
          type: partition.type,
          startLba: partition.startLba,
          sectors: partition.sectors,
        })),
        partition: {
          index: selected.partition.index,
          startLba: selected.partition.startLba,
          sectors: selected.partition.sectors,
        },
        filesystem: {
          type: 'ext2/ext3',
          blockSize: selected.fileSystem.blockSize,
          inodeSize: selected.fileSystem.inodeSize,
          inodesCount: selected.fileSystem.inodesCount,
          blocksCount: selected.fileSystem.blocksCount,
        },
        extents: disk.extents.map((extent) => ({
          fileName: path.basename(extent.filePath),
          descriptorSectors: extent.descriptorSectors,
          capacitySectors: extent.capacity,
          physicalBytes: extent.physicalBytes,
          logicalBytes: extent.bytes,
          grainSectors: extent.grainSectors,
          gtesPerGrainTable: extent.numGtesPerGrainTable,
          headerSha256: extent.headerSha256,
        })),
      },
    };
  } finally {
    disk.close();
  }
}

function readPatrolNodeFiles(vmdkDir) {
  const fileSpecs = Object.entries(PATROL_NODE_SOURCE_FILES).map(([key, spec]) => ({
    key,
    ...spec,
  }));
  return extractVmdkFiles(vmdkDir, fileSpecs);
}

export function verifyPatrolNodeSourceFiles(files) {
  const verified = {};
  for (const key of ['frm', 'myd', 'myi']) {
    const expected = PATROL_NODE_SOURCE_FILES[key];
    const buffer = files?.[key]?.buffer;
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`缺少 PatrolNode.${key} 源文件缓冲区`);
    }
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== expected.bytes || actualSha256 !== expected.sha256) {
      throw new Error(
        `PatrolNode ${key} 校验失败: bytes=${actualBytes}/${expected.bytes}, `
        + `sha256=${actualSha256}/${expected.sha256}`,
      );
    }
    verified[key] = {
      path: expected.path,
      bytes: actualBytes,
      sha256: actualSha256,
    };
  }
  return verified;
}

function roundCoordinate(value) {
  const rounded = Number(value.toFixed(3));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function readSpawnReferences(contentPath) {
  const contentBuffer = fs.readFileSync(contentPath);
  const content = JSON.parse(contentBuffer.toString('utf8'));
  if (!Array.isArray(content.spawnGroups)) {
    throw new Error(`内容快照缺少 spawnGroups: ${contentPath}`);
  }
  const references = content.spawnGroups.filter((spawn) => (
    Number.isInteger(spawn.patrolPathId) && spawn.patrolPathId !== 0
  ));
  return {
    sourcePath: relativeProjectPath(contentPath),
    sourceSha256: sha256(contentBuffer),
    references,
  };
}

export function buildPatrolNodeArchive({
  vmdkDir = DEFAULT_VMDK_DIR,
  contentPath = DEFAULT_CONTENT_PATH,
} = {}) {
  const extracted = readPatrolNodeFiles(vmdkDir);
  const verifiedFiles = verifyPatrolNodeSourceFiles(extracted.files);
  const table = readLegacyTableBuffers(
    extracted.files.frm.buffer,
    extracted.files.myd.buffer,
  );
  if (table.recordLength !== 27) {
    throw new Error(`PatrolNode 记录宽度应为 27，实际为 ${table.recordLength}`);
  }
  const columns = table.columns.map((column) => [column.name, column.type]);
  if (JSON.stringify(columns) !== JSON.stringify(EXPECTED_COLUMNS)) {
    throw new Error(`PatrolNode 列结构不符: ${JSON.stringify(columns)}`);
  }
  if (table.physicalRowCount !== 1829 || table.rows.length !== 1829) {
    throw new Error(
      `PatrolNode 行数不符: physical=${table.physicalRowCount}, active=${table.rows.length}`,
    );
  }

  const { sourcePath, sourceSha256, references } = readSpawnReferences(contentPath);
  const referenceCounts = new Map();
  for (const reference of references) {
    const key = `${reference.zoneId}:${reference.patrolPathId}`;
    referenceCounts.set(key, (referenceCounts.get(key) ?? 0) + 1);
  }

  const grouped = new Map();
  for (const row of table.rows) {
    if (
      !Number.isInteger(row.ZoneID)
      || !Number.isInteger(row.PatrolPathID)
      || !Number.isInteger(row.Serial)
    ) {
      throw new Error(`PatrolNode 行缺少整数键: ${JSON.stringify(row)}`);
    }
    const key = `${row.ZoneID}:${row.PatrolPathID}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        zoneId: row.ZoneID,
        patrolPathId: row.PatrolPathID,
        nodes: [],
      });
    }
    grouped.get(key).nodes.push({
      serial: row.Serial,
      waitTime: row.WaitTime,
      x: roundCoordinate(row.X),
      y: roundCoordinate(row.Y),
      z: roundCoordinate(row.Z),
      sayStringId: row.SayStringID,
    });
  }

  const sortedPaths = [...grouped.values()]
    .sort((left, right) => (
      left.zoneId - right.zoneId || left.patrolPathId - right.patrolPathId
    ))
    .map((entry) => {
      const nodes = entry.nodes.sort((left, right) => left.serial - right.serial);
      const serials = new Set(nodes.map((node) => node.serial));
      if (serials.size !== nodes.length) {
        throw new Error(
          `PatrolNode 路径存在重复 Serial: ${entry.zoneId}/${entry.patrolPathId}`,
        );
      }
      const key = `${entry.zoneId}:${entry.patrolPathId}`;
      return {
        zoneId: entry.zoneId,
        patrolPathId: entry.patrolPathId,
        spawnGroupReferenceCount: referenceCounts.get(key) ?? 0,
        nodeCount: nodes.length,
        nodes,
      };
    });

  const pathKeys = new Set(sortedPaths.map((entry) => (
    `${entry.zoneId}:${entry.patrolPathId}`
  )));
  const unmatchedPathKeys = [...referenceCounts.keys()]
    .filter((key) => !pathKeys.has(key))
    .sort();
  if (unmatchedPathKeys.length > 0) {
    throw new Error(`SpawnGroup 巡逻引用未命中 PatrolNode: ${unmatchedPathKeys.join(', ')}`);
  }
  const uniquePathKeys = [...referenceCounts.keys()].sort();
  const matchedSpawnGroups = references.filter((reference) => (
    pathKeys.has(`${reference.zoneId}:${reference.patrolPathId}`)
  )).length;
  const unusedPaths = sortedPaths.filter((entry) => (
    entry.spawnGroupReferenceCount === 0
  )).length;

  const zoneMap = new Map();
  for (const entry of sortedPaths) {
    if (!zoneMap.has(entry.zoneId)) {
      zoneMap.set(entry.zoneId, {
        zoneId: entry.zoneId,
        pathCount: 0,
        nodeCount: 0,
      });
    }
    const zone = zoneMap.get(entry.zoneId);
    zone.pathCount += 1;
    zone.nodeCount += entry.nodeCount;
  }

  return {
    schemaVersion: 1,
    source: {
      database: 'Gayax辉煌服务端 MySQL 5.0.15 NewWorld MyISAM',
      table: 'PatrolNode',
      transport: 'Red Hat Linux sparse VMDK ext3',
      descriptor: extracted.source.descriptor,
      partition: extracted.source.partition,
      files: verifiedFiles,
    },
    counts: {
      rows: sortedPaths.reduce((total, entry) => total + entry.nodeCount, 0),
      paths: sortedPaths.length,
      zones: zoneMap.size,
    },
    references: {
      source: sourcePath,
      sourceSha256,
      spawnGroupReferences: references.length,
      uniquePathKeys: uniquePathKeys.length,
      matchedSpawnGroups,
      matchedPathKeys: uniquePathKeys.length - unmatchedPathKeys.length,
      unmatchedPathKeys,
      unusedPaths,
    },
    zones: [...zoneMap.values()].sort((left, right) => left.zoneId - right.zoneId),
    paths: sortedPaths,
  };
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--vmdk-dir' && argv[index + 1]) {
      options.vmdkDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--content' && argv[index + 1]) {
      options.contentPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--output' && argv[index + 1]) {
      options.outputPath = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const archive = buildPatrolNodeArchive({
    vmdkDir: options.vmdkDir ?? DEFAULT_VMDK_DIR,
    contentPath: options.contentPath ?? DEFAULT_CONTENT_PATH,
  });
  const outputPath = options.outputPath ?? DEFAULT_OUTPUT_PATH;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(archive, null, 2)}\n`);
  console.log(
    `已归档 PatrolNode: ${archive.counts.rows} 行, `
    + `${archive.counts.paths} 条路径, ${archive.counts.zones} 个 Zone, `
    + `${archive.references.matchedSpawnGroups}/${archive.references.spawnGroupReferences} 个刷点引用命中`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
