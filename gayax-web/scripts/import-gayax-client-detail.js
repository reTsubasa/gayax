#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import {
  CLIENT_DETAIL_CANDIDATE_COMPOSITE,
  CLIENT_DETAIL_CHUNK_TILES,
  CLIENT_DETAIL_DDS_HEADER_BYTES,
  CLIENT_DETAIL_HEIGHT_BIAS,
  CLIENT_DETAIL_INFO_BYTES,
  CLIENT_DETAIL_INFO_FIELDS,
  CLIENT_DETAIL_INFO_GRID_SIZE,
  CLIENT_DETAIL_INFO_ROWS,
  CLIENT_DETAIL_LAYER_COUNT,
  CLIENT_DETAIL_LAYER_RAW_BYTES,
  CLIENT_DETAIL_MACRO_GRID_SIZE,
  CLIENT_DETAIL_MATERIAL_SLOTS,
  CLIENT_DETAIL_TEXTURE_BYTES,
  CLIENT_DETAIL_TEXTURE_HEIGHT,
  CLIENT_DETAIL_TEXTURE_MIPS,
  CLIENT_DETAIL_TEXTURE_WIDTH,
  CLIENT_DETAIL_TILE_WORLD_SIZE,
  CLIENT_DETAIL_UV0_SCALE,
  CLIENT_DETAIL_UV1_TILE_SCALE,
  CLIENT_DETAIL_WRAPPER_PRESETS,
  CLIENT_DETAIL_ZONE_TILES,
  decodeClientDetailLayerMasks,
  decodeClientDds,
  decodeClientDdsLevel,
  describeClientDetailRow,
  inspectClientDds,
  parseClientDetailInfo,
  parseClientDetailLayerMask,
} from '../src/client-detail-format.js';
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
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-detail.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-client-detail.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-client', 'detail');
const CLIENT_BINARY_SHA256 = '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a';
const REPRESENTATIVE_DETAIL_IDS = [157, 318, 401, 500];
const DECAL_PROOF_ZONE_ID = '101';

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const crcTable = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const payload = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(payload));
  return Buffer.concat([length, payload, checksum]);
}

function encodePngRgba(width, height, rgba) {
  if (rgba.length !== width * height * 4) {
    throw new Error(`RGBA 长度 ${rgba.length} 不等于 ${width}×${height}×4`);
  }
  const stride = width * 4;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const destination = y * (stride + 1);
    scanlines[destination] = 0;
    Buffer.from(
      rgba.buffer,
      rgba.byteOffset + y * stride,
      stride,
    ).copy(scanlines, destination + 1);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    pngSignature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', zlib.deflateSync(scanlines, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir };
}

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function assertExact(value, expected, label) {
  if (value !== expected) {
    throw new Error(`${label} 不符：${value}，应为 ${expected}`);
  }
}

function ensureDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true });
}

function writeFile(filePath, data, inputs, inputRecord) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, data);
  if (inputs && inputRecord) {
    inputs.push({
      ...inputRecord,
      sha256: sha256(data),
      output: relativeProjectPath(filePath),
    });
  }
}

function packageSource(kind, relativePath, pkg) {
  return {
    kind,
    path: relativePath.replaceAll('\\', '/'),
    bytes: pkg.buffer.length,
    sha256: sha256(pkg.buffer),
    entryCount: pkg.index.entries.length,
  };
}

function popcount64(mask) {
  let value = mask;
  let count = 0;
  while (value > 0n) {
    count += Number(value & 1n);
    value >>= 1n;
  }
  return count;
}

function countThreeColorBlocks(dds, header) {
  const level = header.levels[0];
  let count = 0;
  const blockCount = level.blocksWide * level.blocksHigh;
  for (let block = 0; block < blockCount; block += 1) {
    const offset = level.offset + block * 8;
    if (dds.readUInt16LE(offset) <= dds.readUInt16LE(offset + 2)) {
      count += 1;
    }
  }
  return count;
}

function rgbaStats(rgba) {
  let transparent = 0;
  let opaque = 0;
  let alphaMin = 255;
  let alphaMax = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumA = 0;
  const pixelCount = rgba.length / 4;
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const alpha = rgba[offset + 3];
    if (alpha === 0) transparent += 1;
    if (alpha === 255) opaque += 1;
    if (alpha < alphaMin) alphaMin = alpha;
    if (alpha > alphaMax) alphaMax = alpha;
    sumR += rgba[offset];
    sumG += rgba[offset + 1];
    sumB += rgba[offset + 2];
    sumA += alpha;
  }
  return {
    pixels: pixelCount,
    transparentPixels: transparent,
    opaquePixels: opaque,
    partialAlphaPixels: pixelCount - transparent - opaque,
    alphaMin,
    alphaMax,
    meanRgba: [
      Math.round(sumR / pixelCount),
      Math.round(sumG / pixelCount),
      Math.round(sumB / pixelCount),
      Math.round(sumA / pixelCount),
    ],
  };
}

function writePngPreview(filePath, width, height, rgba) {
  const png = encodePngRgba(width, height, rgba);
  writeFile(filePath, png);
  return {
    path: relativeProjectPath(filePath),
    bytes: png.length,
    sha256: sha256(png),
    width,
    height,
    encoding: 'png',
    colorType: 'rgba8',
  };
}

function decodeDdsByEntry(pkg, entry, keyStream) {
  const raw = decodeGrsResource(pkg.buffer, pkg.index, entry, keyStream);
  return { raw, header: inspectClientDds(raw, entry.name) };
}

function buildInputRecord(packageRelative, entry, raw) {
  return {
    package: packageRelative.replaceAll('\\', '/'),
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    size: entry.size,
    decodedBytes: raw.length,
  };
}

function validateDetailDds(header, label) {
  assertExact(header.width, CLIENT_DETAIL_TEXTURE_WIDTH, `${label} 宽度`);
  assertExact(header.height, CLIENT_DETAIL_TEXTURE_HEIGHT, `${label} 高度`);
  assertExact(header.mipMapCount, CLIENT_DETAIL_TEXTURE_MIPS, `${label} mip 数`);
  assertExact(header.fourCC, 'DXT1', `${label} FourCC`);
  assertExact(header.bytes, CLIENT_DETAIL_TEXTURE_BYTES, `${label} 字节数`);
}

function validateDecalDds(header, label) {
  assertExact(header.width, 1024, `${label} 宽度`);
  assertExact(header.height, 1024, `${label} 高度`);
  assertExact(header.mipMapCount, 11, `${label} mip 数`);
  assertExact(header.fourCC, 'DXT5', `${label} FourCC`);
  assertExact(header.bytes, 1398256, `${label} 字节数`);
}

function validateLightingDds(header, label) {
  assertExact(header.width, 1024, `${label} 宽度`);
  assertExact(header.height, 1024, `${label} 高度`);
  assertExact(header.mipMapCount, 11, `${label} mip 数`);
  assertExact(header.fourCC, 'DXT1', `${label} FourCC`);
  assertExact(header.bytes, 699192, `${label} 字节数`);
}

function digits(zoneId, width = 3) {
  return String(zoneId).padStart(width, '0');
}

export function importClientDetail(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const keyStream = createKeyStream();
  ensureDirectory(archiveRoot);
  const infoDir = path.join(archiveRoot, 'info');
  const detailDir = path.join(archiveRoot, 'detailmap');
  const decalDir = path.join(archiveRoot, 'decal');
  const lightingDir = path.join(archiveRoot, 'lg');
  const layerDir = path.join(archiveRoot, 'layers');
  const previewDir = path.join(archiveRoot, 'previews');
  for (const directory of [infoDir, detailDir, decalDir, lightingDir, layerDir, previewDir]) {
    ensureDirectory(directory);
  }

  const clientBinaryPath = path.join(clientDir, 'gayax.bin');
  const clientBinary = fs.readFileSync(clientBinaryPath);
  assertExact(sha256(clientBinary), CLIENT_BINARY_SHA256, 'gayax.bin SHA-256');

  const inputs = [];
  const sources = [];
  const infoRelative = 'Resource/Zone/detailinfo_dds.grs';
  const detailRelative = 'Resource/Zone/detailmap_dds.grs';
  const mapDdsRelative = 'Resource/Zone/map_dds.grs';
  const infoPkg = readGrsFile(path.join(clientDir, infoRelative));
  const detailPkg = readGrsFile(path.join(clientDir, detailRelative));
  const mapDdsPkg = readGrsFile(path.join(clientDir, mapDdsRelative));
  sources.push(
    packageSource('detail-info-package', infoRelative, infoPkg),
    packageSource('detail-texture-package', detailRelative, detailPkg),
    packageSource('map-dds-package', mapDdsRelative, mapDdsPkg),
  );

  const infoEntries = infoPkg.index.entries
    .map((entry) => {
      const match = /^\/(\d+)\.txt$/i.exec(entry.name);
      return match ? { zoneId: digits(match[1]), entry } : null;
    })
    .filter(Boolean)
    .sort((left, right) => numericSort(left.zoneId, right.zoneId));
  if (infoEntries.length !== 30) {
    throw new Error(`detailinfo 条目数不符：${infoEntries.length}，应为 30`);
  }

  const infoByZone = new Map();
  for (const { zoneId, entry } of infoEntries) {
    const raw = decodeGrsResource(infoPkg.buffer, infoPkg.index, entry, keyStream);
    const parsed = parseClientDetailInfo(raw, entry.name);
    const outputPath = path.join(infoDir, `${zoneId}.txt`);
    writeFile(
      outputPath,
      raw,
      inputs,
      buildInputRecord(infoRelative, entry, raw),
    );
    infoByZone.set(zoneId, {
      zoneId,
      entryName: entry.name,
      raw,
      parsed,
      outputPath,
      sha256: sha256(raw),
    });
    if (raw.length !== CLIENT_DETAIL_INFO_BYTES) {
      throw new Error(`Zone ${zoneId} detailinfo 字节数不符`);
    }
  }

  const detailEntries = detailPkg.index.entries
    .map((entry) => {
      const match = /^\/(\d+)\.dds$/i.exec(entry.name);
      return match ? { id: Number(match[1]), entry } : null;
    })
    .filter(Boolean)
    .sort((left, right) => left.id - right.id);
  assertExact(detailEntries.length, 268, 'detailmap DDS 条目数');

  const detailIds = new Set();
  const detailFiles = new Map();
  const detailThreeColorBlocks = new Map();
  const representativeDds = new Map();
  for (const { id, entry } of detailEntries) {
    const { raw, header } = decodeDdsByEntry(detailPkg, entry, keyStream);
    validateDetailDds(header, entry.name);
    detailIds.add(id);
    const outputPath = path.join(detailDir, `${id}.dds`);
    writeFile(
      outputPath,
      raw,
      inputs,
      buildInputRecord(detailRelative, entry, raw),
    );
    detailFiles.set(id, {
      id,
      entryName: entry.name,
      path: relativeProjectPath(outputPath),
      bytes: raw.length,
      sha256: sha256(raw),
    });
    detailThreeColorBlocks.set(id, countThreeColorBlocks(raw, header));
    if (REPRESENTATIVE_DETAIL_IDS.includes(id)) {
      representativeDds.set(id, raw);
    }
  }

  const decalEntries = mapDdsPkg.index.entries
    .map((entry) => {
      const match = /^\/decal(\d{3})_([1-4])\.dds$/i.exec(entry.name);
      return match
        ? {
            zoneId: match[1],
            channel: Number(match[2]),
            baseName: `decal${match[1]}_${match[2]}`,
            entry,
          }
        : null;
    })
    .filter(Boolean)
    .sort((left, right) => (
      numericSort(left.zoneId, right.zoneId) || left.channel - right.channel
    ));
  assertExact(decalEntries.length, 76, 'map_dds decal 条目数');

  const decalFiles = new Map();
  const decalDdsByBaseName = new Map();
  for (const { zoneId, channel, baseName, entry } of decalEntries) {
    const { raw, header } = decodeDdsByEntry(mapDdsPkg, entry, keyStream);
    validateDecalDds(header, entry.name);
    const outputPath = path.join(decalDir, `${baseName}.dds`);
    writeFile(
      outputPath,
      raw,
      inputs,
      buildInputRecord(mapDdsRelative, entry, raw),
    );
    decalFiles.set(baseName, {
      zoneId,
      channel,
      entryName: entry.name,
      path: relativeProjectPath(outputPath),
      bytes: raw.length,
      sha256: sha256(raw),
    });
    if (zoneId === DECAL_PROOF_ZONE_ID) {
      decalDdsByBaseName.set(`${zoneId}_${channel}`, raw);
    }
  }

  const lightingEntries = mapDdsPkg.index.entries
    .map((entry) => {
      const match = /^\/lg(\d{3})\.dds$/i.exec(entry.name);
      return match
        ? { zoneId: match[1], baseName: `lg${match[1]}`, entry }
        : null;
    })
    .filter(Boolean)
    .sort((left, right) => numericSort(left.zoneId, right.zoneId));
  assertExact(lightingEntries.length, 19, 'map_dds lg 条目数');

  const lightingFiles = new Map();
  for (const { zoneId, baseName, entry } of lightingEntries) {
    const { raw, header } = decodeDdsByEntry(mapDdsPkg, entry, keyStream);
    validateLightingDds(header, entry.name);
    const outputPath = path.join(lightingDir, `${baseName}.dds`);
    writeFile(
      outputPath,
      raw,
      inputs,
      buildInputRecord(mapDdsRelative, entry, raw),
    );
    lightingFiles.set(zoneId, {
      zoneId,
      entryName: entry.name,
      path: relativeProjectPath(outputPath),
      bytes: raw.length,
      sha256: sha256(raw),
    });
  }

  const numericZoneFiles = fs.readdirSync(path.join(clientDir, 'Resource', 'Zone'))
    .map((name) => /^(\d+)\.grs$/i.exec(name))
    .filter(Boolean)
    .map((match) => ({ zoneId: digits(match[1]), fileName: match[0] }))
    .sort((left, right) => numericSort(left.zoneId, right.zoneId));
  assertExact(numericZoneFiles.length, 30, '数字 Zone GRS 数量');

  const zones = [];
  const usedDetailIds = new Set();
  const baseDetailIds = new Set();
  const usedDecalNames = new Set();
  const layerNonZeroCounts = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0);
  let baseDetailNonZeroCount = 0;
  let activeMaskBitCounts = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0);
  let enabledLayerBitCounts = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0);
  let chunksWithLayerMask = 0;
  let chunksWithEnabledLayer = 0;
  let chunksWithMissingDecalAndMask = 0;

  for (const { zoneId, fileName } of numericZoneFiles) {
    const infoMeta = infoByZone.get(zoneId);
    if (!infoMeta) {
      throw new Error(`Zone ${zoneId} 缺少 detailinfo`);
    }
    const packageRelative = `Resource/Zone/${fileName}`;
    const zonePkg = readGrsFile(path.join(clientDir, packageRelative));
    sources.push(packageSource('zone-lay-package', packageRelative, zonePkg));
    const layEntries = zonePkg.index.entries
      .map((entry) => {
        const match = /^\/lay(\d{4})(\d{4})\.raw$/i.exec(entry.name);
        return match
          ? { chunkX: Number(match[1]), chunkY: Number(match[2]), entry }
          : null;
      })
      .filter(Boolean);
    assertExact(layEntries.length, 100, `Zone ${zoneId} lay 区块数`);

    const xs = [...new Set(layEntries.map((entry) => entry.chunkX))].sort(numericSort);
    const ys = [...new Set(layEntries.map((entry) => entry.chunkY))].sort(numericSort);
    assertExact(xs.length, CLIENT_DETAIL_INFO_GRID_SIZE, `Zone ${zoneId} lay 列数`);
    assertExact(ys.length, CLIENT_DETAIL_INFO_GRID_SIZE, `Zone ${zoneId} lay 行数`);
    const grid = {
      minX: xs[0],
      maxX: xs.at(-1),
      minY: ys[0],
      maxY: ys.at(-1),
      width: xs.at(-1) - xs[0] + 1,
      height: ys.at(-1) - ys[0] + 1,
    };
    assertExact(grid.width, 10, `Zone ${zoneId} lay 宽度`);
    assertExact(grid.height, 10, `Zone ${zoneId} lay 高度`);

    const rows = layEntries.map(({ chunkX, chunkY, entry }) => {
      const localChunkX = chunkX - grid.minX;
      const localChunkY = chunkY - grid.minY;
      if (localChunkX < 0 || localChunkX > 9 || localChunkY < 0 || localChunkY > 9) {
        throw new Error(`Zone ${zoneId} lay 坐标越界：${chunkX},${chunkY}`);
      }
      const raw = decodeGrsResource(zonePkg.buffer, zonePkg.index, entry, keyStream);
      if (raw.length !== CLIENT_DETAIL_LAYER_RAW_BYTES) {
        throw new Error(`${entry.name} 长度不符：${raw.length}`);
      }
      return {
        rowIndex: localChunkX + localChunkY * CLIENT_DETAIL_INFO_GRID_SIZE,
        localChunkX,
        localChunkY,
        chunkX,
        chunkY,
        entry,
        raw,
      };
    });
    rows.sort((left, right) => left.rowIndex - right.rowIndex);
    for (let rowIndex = 0; rowIndex < CLIENT_DETAIL_INFO_ROWS; rowIndex += 1) {
      if (rows[rowIndex].rowIndex !== rowIndex) {
        throw new Error(`Zone ${zoneId} lay 行序不完整：${rowIndex}`);
      }
    }

    const rawLayerBuffer = Buffer.concat(rows.map((row) => row.raw));
    const layerOutputPath = path.join(layerDir, `z${zoneId}.raw`);
    writeFile(layerOutputPath, rawLayerBuffer);

    const zoneChunks = [];
    const zoneActiveMaskBitCounts = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0);
    const zoneEnabledLayerBitCounts = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0);
    let zoneChunksWithMask = 0;
    let zoneChunksWithEnabledLayer = 0;
    const zoneDecalNames = new Set();
    const zoneDetailIds = new Set();
    for (const row of rows) {
      const infoRow = infoMeta.parsed.rows[row.rowIndex];
      const described = describeClientDetailRow(infoRow, zoneId);
      const layerMasks = decodeClientDetailLayerMasks(row.raw, row.entry.name);
      const activeMacroCells = layerMasks.map((mask) => (
        popcount64(parseClientDetailLayerMask(mask))
      ));
      const layers = described.layers.map((layer, channelIndex) => {
        const decalBaseName = `decal${zoneId}_${layer.channel}`;
        const decalAvailable = decalFiles.has(decalBaseName);
        if (decalAvailable) zoneDecalNames.add(decalBaseName);
        if (layer.detailId !== 0) zoneDetailIds.add(layer.detailId);
        const detailAvailable = layer.detailId === 0
          ? null
          : detailIds.has(layer.detailId);
        if (detailAvailable === false) {
          throw new Error(`detail 纹理缺失：${layer.detailId}`);
        }
        return {
          ...layer,
          detailName: layer.detailName,
          decalName: layer.decalName,
          detailFile: layer.detailFile
            ? `imports/gayax-client/detail/${layer.detailFile}`
            : null,
          decalFile: decalAvailable
            ? `imports/gayax-client/detail/decal/${decalBaseName}.dds`
            : null,
          detailAvailable,
          decalAvailable,
        };
      });
      const enabledMaskCounts = layers.map((layer, channelIndex) => (
        layer.enabledByDetailId ? activeMacroCells[channelIndex] : 0
      ));
      const anyMask = activeMacroCells.some((count) => count > 0);
      const anyEnabled = enabledMaskCounts.some((count) => count > 0);
      if (anyMask) zoneChunksWithMask += 1;
      if (anyEnabled) zoneChunksWithEnabledLayer += 1;
      if (!layers.every((layer) => layer.decalAvailable) && anyMask) {
        chunksWithMissingDecalAndMask += 1;
      }
      for (let channelIndex = 0; channelIndex < CLIENT_DETAIL_LAYER_COUNT; channelIndex += 1) {
        zoneActiveMaskBitCounts[channelIndex] += activeMacroCells[channelIndex];
        zoneEnabledLayerBitCounts[channelIndex] += enabledMaskCounts[channelIndex];
      }
      zoneChunks.push({
        rowIndex: row.rowIndex,
        localChunkX: row.localChunkX,
        localChunkY: row.localChunkY,
        chunkX: row.chunkX,
        chunkY: row.chunkY,
        baseDetailId: described.baseDetailId,
        baseDetailName: described.baseDetailName,
        baseDetailFile: described.baseDetailFile
          ? `imports/gayax-client/detail/${described.baseDetailFile}`
          : null,
        layers,
        layerMasks,
        activeMacroCells,
        enabledMacroCells: enabledMaskCounts,
        rawLayerEntry: row.entry.name,
        rawLayerOffset: row.rowIndex * CLIENT_DETAIL_LAYER_RAW_BYTES,
      });
    }

    const layInputs = rows.map((row) => ({
      package: packageRelative,
      entryName: row.entry.name,
      offset: row.entry.offset,
      storedSize: row.entry.storedSize,
      size: row.entry.size,
      decodedBytes: row.raw.length,
      sha256: sha256(row.raw),
      output: relativeProjectPath(layerOutputPath),
      archiveOffset: row.rowIndex * CLIENT_DETAIL_LAYER_RAW_BYTES,
    }));
    inputs.push(...layInputs);

    const zone = {
      zoneId,
      name: null,
      info: {
        entryName: infoMeta.entryName,
        path: relativeProjectPath(infoMeta.outputPath),
        bytes: infoMeta.raw.length,
        sha256: infoMeta.sha256,
      },
      chunkGrid: grid,
      layerArchive: {
        path: relativeProjectPath(layerOutputPath),
        bytes: rawLayerBuffer.length,
        sha256: sha256(rawLayerBuffer),
        rowOrder: 'rowIndex ascending (localChunkY slow, localChunkX fast)',
        chunkBytes: CLIENT_DETAIL_LAYER_RAW_BYTES,
      },
      stats: {
        rows: 100,
        activeMaskBitsByChannel: zoneActiveMaskBitCounts,
        enabledMacroCellsByChannel: zoneEnabledLayerBitCounts,
        chunksWithLayerMask: zoneChunksWithMask,
        chunksWithEnabledLayer: zoneChunksWithEnabledLayer,
        detailIdsUsed: [...zoneDetailIds].sort(numericSort),
        decalsUsed: [...zoneDecalNames].sort(),
      },
      chunks: zoneChunks,
    };
    zones.push(zone);

    for (const row of infoMeta.parsed.rows) {
      if (row.baseDetailId !== 0) {
        baseDetailNonZeroCount += 1;
        baseDetailIds.add(row.baseDetailId);
        usedDetailIds.add(row.baseDetailId);
      }
      row.layerDetailIds.forEach((detailId, index) => {
        if (detailId !== 0) {
          layerNonZeroCounts[index] += 1;
          usedDetailIds.add(detailId);
        }
      });
    }
    for (let channelIndex = 0; channelIndex < CLIENT_DETAIL_LAYER_COUNT; channelIndex += 1) {
      activeMaskBitCounts[channelIndex] += zoneActiveMaskBitCounts[channelIndex];
      enabledLayerBitCounts[channelIndex] += zoneEnabledLayerBitCounts[channelIndex];
    }
    chunksWithLayerMask += zoneChunksWithMask;
    chunksWithEnabledLayer += zoneChunksWithEnabledLayer;
    for (const decalName of zoneDecalNames) usedDecalNames.add(decalName);
  }

  const missingDetailIds = [...usedDetailIds].filter((id) => !detailIds.has(id));
  if (missingDetailIds.length > 0) {
    throw new Error(`detailinfo 引用了缺失的 detail 纹理：${missingDetailIds.join(',')}`);
  }
  const unusedDetailIds = [...detailIds]
    .filter((id) => !usedDetailIds.has(id))
    .sort(numericSort);

  const previews = {
    notes: [
      'Preview PNGs are decoded directly from raw DDS DXT1/DXT5 payloads.',
      'DXT1 3-color blocks decode index 3 as transparent; alpha is preserved in RGBA previews.',
      'No candidate terrain composite is emitted until fixed-function combine operations are visually validated.',
    ],
    detailTextures: [],
    decalProof: null,
    baseProof: null,
  };

  for (const id of REPRESENTATIVE_DETAIL_IDS) {
    const raw = representativeDds.get(id);
    if (!raw) throw new Error(`缺少代表 detail 纹理 ${id}`);
    const decoded = decodeClientDds(raw, `${id}.dds`);
    const statistics = rgbaStats(decoded.rgba);
    const file = writePngPreview(
      path.join(previewDir, 'detail', `${id}.png`),
      decoded.width,
      decoded.height,
      decoded.rgba,
    );
    previews.detailTextures.push({
      id,
      source: `imports/gayax-client/detail/detailmap/${id}.dds`,
      width: decoded.width,
      height: decoded.height,
      fourCC: decoded.fourCC,
      threeColorBlocksLevel0: detailThreeColorBlocks.get(id),
      rgba: statistics,
      png: file,
    });
  }

  const base101Entry = mapDdsPkg.index.entries.find(
    (entry) => entry.name.toLowerCase() === '/base101.dds',
  );
  if (!base101Entry) throw new Error('map_dds.grs 缺少 /base101.dds');
  const base101 = decodeDdsByEntry(mapDdsPkg, base101Entry, keyStream);
  validateLightingDds(base101.header, base101Entry.name);
  const base101Decoded = decodeClientDdsLevel(base101.raw, 0, base101Entry.name);
  const base101Png = writePngPreview(
    path.join(previewDir, 'base', 'base101.dds.png'),
    base101Decoded.width,
    base101Decoded.height,
    base101Decoded.rgba,
  );
  previews.baseProof = {
    zoneId: DECAL_PROOF_ZONE_ID,
    sourcePackage: mapDdsRelative,
    sourceEntry: base101Entry.name,
    fourCC: base101.header.fourCC,
    width: base101Decoded.width,
    height: base101Decoded.height,
    rgba: rgbaStats(base101Decoded.rgba),
    png: base101Png,
  };

  const decalProofChannels = [];
  for (let channel = 1; channel <= 4; channel += 1) {
    const raw = decalDdsByBaseName.get(`${DECAL_PROOF_ZONE_ID}_${channel}`);
    if (!raw) throw new Error(`缺少 decal101_${channel}`);
    const decoded = decodeClientDds(raw, `decal101_${channel}.dds`);
    const statistics = rgbaStats(decoded.rgba);
    const alphaRgba = new Uint8Array(decoded.rgba.length);
    for (let offset = 0; offset < decoded.rgba.length; offset += 4) {
      alphaRgba[offset] = decoded.rgba[offset + 3];
      alphaRgba[offset + 1] = decoded.rgba[offset + 3];
      alphaRgba[offset + 2] = decoded.rgba[offset + 3];
      alphaRgba[offset + 3] = 255;
    }
    const alphaPng = writePngPreview(
      path.join(previewDir, 'decal', `decal101_${channel}.alpha.png`),
      decoded.width,
      decoded.height,
      alphaRgba,
    );
    const record = {
      channel,
      source: `imports/gayax-client/detail/decal/decal101_${channel}.dds`,
      width: decoded.width,
      height: decoded.height,
      fourCC: decoded.fourCC,
      rgba: statistics,
      alphaPng,
    };
    if (channel === 1) {
      const rgbRgba = new Uint8Array(decoded.rgba);
      for (let offset = 3; offset < rgbRgba.length; offset += 4) {
        rgbRgba[offset] = 255;
      }
      record.rgbPng = writePngPreview(
        path.join(previewDir, 'decal', 'decal101_1.rgb.png'),
        decoded.width,
        decoded.height,
        rgbRgba,
      );
      record.rgbaPng = writePngPreview(
        path.join(previewDir, 'decal', 'decal101_1.rgba.png'),
        decoded.width,
        decoded.height,
        decoded.rgba,
      );
    }
    decalProofChannels.push(record);
  }
  previews.decalProof = {
    zoneId: DECAL_PROOF_ZONE_ID,
    channels: decalProofChannels,
  };

  const threeColorIds = [...detailThreeColorBlocks.entries()]
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ id, blocks: count }));
  const summary = {
    zones: zones.length,
    infoEntries: infoEntries.length,
    infoRows: zones.length * CLIENT_DETAIL_INFO_ROWS,
    infoFields: zones.length * CLIENT_DETAIL_INFO_ROWS * CLIENT_DETAIL_INFO_FIELDS,
    detailTextures: detailEntries.length,
    referencedDetailTextures: usedDetailIds.size,
    unreferencedDetailTextures: unusedDetailIds.length,
    baseDetailUsedIds: [...baseDetailIds].sort(numericSort),
    baseDetailNonZeroFields: baseDetailNonZeroCount,
    layerDetailNonZeroFields: layerNonZeroCounts,
    activeMaskBitsByChannel: activeMaskBitCounts,
    enabledMacroCellsByChannel: enabledLayerBitCounts,
    chunksWithLayerMask,
    chunksWithEnabledLayer,
    chunksWithMissingDecalAndMask,
    detailTexturesWithThreeColorBlocks: threeColorIds,
    decalTextures: decalEntries.length,
    lightingTextures: lightingEntries.length,
    layerArchiveChunks: zones.length * CLIENT_DETAIL_INFO_ROWS,
  };

  const metadata = {
    schema: 1,
    source: 'gayax-client-grs-resource-layer',
    format: {
      detailInfo: {
        bytesPerZone: CLIENT_DETAIL_INFO_BYTES,
        rowsPerZone: CLIENT_DETAIL_INFO_ROWS,
        fieldsPerRow: CLIENT_DETAIL_INFO_FIELDS,
        fieldOrder: [
          'baseDetailId',
          'layerDetailIds[0]',
          'layerDetailIds[1]',
          'layerDetailIds[2]',
          'layerDetailIds[3]',
        ],
        rowBytes: 21,
        rowTextPattern: 'NNN NNN NNN NNN NNN\\r\\n',
        grid: {
          width: CLIENT_DETAIL_INFO_GRID_SIZE,
          height: CLIENT_DETAIL_INFO_GRID_SIZE,
          xFast: true,
          rowFormula: 'rowIndex = localChunkX + localChunkY * 10',
        },
      },
      detailDds: {
        width: CLIENT_DETAIL_TEXTURE_WIDTH,
        height: CLIENT_DETAIL_TEXTURE_HEIGHT,
        mipMaps: CLIENT_DETAIL_TEXTURE_MIPS,
        fourCC: 'DXT1',
        bytes: CLIENT_DETAIL_TEXTURE_BYTES,
        headerBytes: CLIENT_DETAIL_DDS_HEADER_BYTES,
        archivePattern: 'imports/gayax-client/detail/detailmap/{id}.dds',
      },
      decalDds: {
        width: 1024,
        height: 1024,
        mipMaps: 11,
        fourCC: 'DXT5',
        bytes: 1398256,
        archivePattern: 'imports/gayax-client/detail/decal/decal{zone}_{channel}.dds',
      },
      baseDds: {
        width: 1024,
        height: 1024,
        mipMaps: 11,
        fourCC: 'DXT1',
        bytes: 699192,
      },
      lightingDds: {
        width: 1024,
        height: 1024,
        mipMaps: 11,
        fourCC: 'DXT1',
        bytes: 699192,
        semantics:
          'FUN_0057f820 loads map_lg_%03d.dds at detail quality 5; slot 0 '
          + 'replaces the base map with clamp/linear sampling and slot 2 skips '
          + 'base detail while the four decal/detail layer pairs remain',
      },
      layerMask: {
        rawBytesPerChunk: CLIENT_DETAIL_LAYER_RAW_BYTES,
        macroGrid: [CLIENT_DETAIL_MACRO_GRID_SIZE, CLIENT_DETAIL_MACRO_GRID_SIZE],
        channels: CLIENT_DETAIL_LAYER_COUNT,
        lowNibbleOnly: true,
        macroIndexFormula: '(localTileY >> 3) + (localTileX >> 3) * 8',
        rawByteFormula: 'raw[(localTileY >> 3) + (localTileX >> 3) * 8]',
        storedMasks:
          '4 arrays of 16-hex-digit 64-bit masks per chunk; bit m is macro index m',
        channelMapping:
          'detailinfo layerDetailIds[0..3] map to layer channelIndex 0..3 and channels 1..4',
        activeCondition:
          'layerDetailIds[channelIndex] !== 0 AND ((layerMasks[channelIndex] >> macroIndex) & 1) === 1',
        rawArchive:
          'imports/gayax-client/detail/layers/z{zone}.raw; 100 chunks x 64 bytes in rowIndex order',
      },
      uv: {
        worldTileSize: CLIENT_DETAIL_TILE_WORLD_SIZE,
        chunkTiles: CLIENT_DETAIL_CHUNK_TILES,
        zoneTiles: CLIENT_DETAIL_ZONE_TILES,
        heightBias: CLIENT_DETAIL_HEIGHT_BIAS,
        heightFormula: 'z = rawHeight - 10000',
        uv0Formula:
          '[(localChunkX * 64 + localTileX) * (1/640), '
          + '(localChunkY * 64 + localTileY) * (1/640)]',
        uv1Formula: '[localTileX * 8 * (1/64), localTileY * 8 * (1/64)]',
        uv0Scale: CLIENT_DETAIL_UV0_SCALE,
        uv1TileScale: CLIENT_DETAIL_UV1_TILE_SCALE,
        consumer: {
          uv0: ['base map', 'decal'],
          uv1: ['base detail', 'layer detail'],
        },
      },
      materials: {
        wrappers: CLIENT_DETAIL_WRAPPER_PRESETS,
        slots: CLIENT_DETAIL_MATERIAL_SLOTS,
        stageOrder:
          'slot 0 uses lg when present at detail quality 5, otherwise base map; '
          + 'base detail slot 2 is skipped when lg is active; enabled layer pairs '
          + 'compact into slots 6/7, 8/9, 10/11, 12/13 in channel 1..4 order',
        candidateComposite: CLIENT_DETAIL_CANDIDATE_COMPOSITE,
      },
    },
    evidence: {
      clientBinarySha256: CLIENT_BINARY_SHA256,
      packages: sources.slice(0, 3),
      functions: [
        'FUN_00586570',
        'FUN_00586790',
        'FUN_0057fbd0',
        'FUN_0057fd30',
        'FUN_0057f820',
        'FUN_0057f290',
        'FUN_0057ee20',
        'FUN_0057f6c0',
        'FUN_0057e7f0',
        'FUN_0057ead0',
        'FUN_0057eba0',
        'FUN_0057ec70',
        'FUN_0057ed50',
        'FUN_0056e420',
      ],
      confirmed: [
        'strict detailinfo format and row order',
        'base detail + four optional layer detail ids',
        'layer mask macro index formula and low-nibble channel bits',
        'DDS dimensions, mip counts and DXT1/DXT5 formats',
        'dual UV formulas and wrapper presets',
        'material slot order and compacted enabled layer stage order',
        'detail quality 5 lg slot 0 replacement, clamped linear sampling and base-detail skip',
        'decal per zone/channel and detail per detail id pairing',
      ],
      inferred: [
        'fixed-function combine/alpha formula is a runtime candidate pending visual validation',
      ],
    },
    summary,
    inventory: {
      detailTextures: [...detailFiles.values()].sort((left, right) => left.id - right.id),
      decalTextures: [...decalFiles.values()].sort((left, right) => (
        numericSort(left.zoneId, right.zoneId) || left.channel - right.channel
      )),
      lightingTextures: [...lightingFiles.values()].sort(
        (left, right) => numericSort(left.zoneId, right.zoneId),
      ),
      trace: {
        usedDetailIds: [...usedDetailIds].sort(numericSort),
        unreferencedDetailIds: unusedDetailIds,
        usedDecalNames: [...usedDecalNames].sort(),
        detailTexturesWithThreeColorBlocks: threeColorIds,
      },
    },
    previews,
    zones,
  };
  const metadataBuffer = Buffer.from(`${JSON.stringify(metadata, null, 2)}\n`);
  fs.writeFileSync(metadataPath, metadataBuffer);

  const manifest = {
    output: relativeProjectPath(metadataPath),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    counts: {
      zones: summary.zones,
      infoEntries: summary.infoEntries,
      infoRows: summary.infoRows,
      detailTextures: summary.detailTextures,
      referencedDetailTextures: summary.referencedDetailTextures,
      unreferencedDetailTextures: summary.unreferencedDetailTextures,
      decalTextures: summary.decalTextures,
      lightingTextures: summary.lightingTextures,
      layerChunks: summary.layerArchiveChunks,
      chunksWithLayerMask: summary.chunksWithLayerMask,
      chunksWithEnabledLayer: summary.chunksWithEnabledLayer,
      representativeDetailPreviews: previews.detailTextures.length,
      decalProofChannels: previews.decalProof.channels.length,
      inputs: inputs.length,
      sources: sources.length,
    },
    sources,
    inputs,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importClientDetail(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.zones} 个 Zone detailinfo（${summary.infoRows} 行）、`
      + `${summary.detailTextures} 张 detail DDS（引用 ${summary.referencedDetailTextures} 张）、`
      + `${summary.decalTextures} 张 decal DDS 与 ${summary.layerArchiveChunks} 个 lay 区块`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，`
      + `${manifest.outputSha256}）`,
  );
}
