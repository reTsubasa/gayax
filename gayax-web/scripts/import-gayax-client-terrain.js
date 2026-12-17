#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import {
  CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
  CLIENT_TERRAIN_GRASS_BYTES,
  CLIENT_TERRAIN_GRASS_CODE_COUNT,
  CLIENT_TERRAIN_GRASS_GRID_SIZE,
  CLIENT_TERRAIN_HEIGHT_BYTES,
  CLIENT_TERRAIN_LAYER_BYTES,
  CLIENT_TERRAIN_LAYER_CHANNELS,
  CLIENT_TERRAIN_LAYER_VALUES,
  CLIENT_TERRAIN_SURFACE_BIAS,
  CLIENT_TERRAIN_T_BYTES,
  CLIENT_TERRAIN_TILES_PER_CHUNK,
  CLIENT_TERRAIN_TILE_WORLD_SIZE,
  composeClientTerrain,
  composeClientGrass,
  decodeClientHeightChunk,
  describeClientTByte,
  expandClientLayerChunk,
  parseClientGrassAtlasConfig,
  parseClientTerrainChunkName,
} from '../src/client-terrain-format.js';
import { alignClientTerrainWithServer } from '../src/client-world-alignment.js';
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
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-terrain.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-client-terrain.manifest.json');
const PREVIEW_MAX_SIDE = 320;
const CLIENT_BINARY_SHA256 = '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a';
const DEFAULT_ZONE_IDS = ['100', '410'];
const ALIGNED_PLAYABLE_ZONE_IDS = new Set(['410']);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  const zoneIds = [];
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--zone' && argv[index + 1]) {
      zoneIds.push(
        ...argv[index + 1]
          .split(',')
          .filter(Boolean)
          .map((value) => String(Number(value))),
      );
      index += 1;
    }
  }
  if (zoneIds.length === 0) zoneIds.push(...DEFAULT_ZONE_IDS);
  if (zoneIds.some((zoneId) => !/^\d+$/.test(zoneId))) {
    throw new Error('Zone 编号必须是数字');
  }
  if (new Set(zoneIds).size !== zoneIds.length) {
    throw new Error('Zone 编号不能重复');
  }
  return { clientDir, zoneIds };
}

const crcTable = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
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

function encodePng(width, height, rgb) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;

  const stride = width * 3;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const destination = y * (stride + 1);
    scanlines[destination] = 0;
    rgb.copy(scanlines, destination + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', zlib.deflateSync(scanlines, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendColor(from, to, amount) {
  const ratio = Math.max(0, Math.min(1, amount));
  return from.map(
    (channel, index) => Math.round(channel + (to[index] - channel) * ratio),
  );
}

function elevationColor(normalized) {
  const low = [35, 78, 74];
  const middle = [126, 138, 91];
  const high = [222, 203, 158];
  return normalized < 0.5
    ? blendColor(low, middle, normalized * 2)
    : blendColor(middle, high, (normalized - 0.5) * 2);
}

function createHeightPreview(raw, rawWidth, rawHeight, minRaw, maxRaw) {
  const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(rawWidth, rawHeight));
  const width = Math.max(1, Math.round(rawWidth * scale));
  const height = Math.max(1, Math.round(rawHeight * scale));
  const rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(rawHeight - 1, Math.floor((y * rawHeight) / height));
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(rawWidth - 1, Math.floor((x * rawWidth) / width));
      const value = raw.readUInt16LE((sourceY * rawWidth + sourceX) * 2);
      const normalized = maxRaw === minRaw ? 0.5 : (value - minRaw) / (maxRaw - minRaw);
      const color = elevationColor(normalized);
      const target = (y * width + x) * 3;
      rgb[target] = color[0];
      rgb[target + 1] = color[1];
      rgb[target + 2] = color[2];
    }
  }
  const png = encodePng(width, height, rgb);
  return {
    width,
    height,
    encoding: 'png',
    derivedFrom: ['h'],
    dataUrl: `data:image/png;base64,${png.toString('base64')}`,
  };
}

function vertexStats(raw) {
  let minRaw = 0xffff;
  let maxRaw = 0;
  let nonBaseCount = 0;
  for (let offset = 0; offset < raw.length; offset += 2) {
    const value = raw.readUInt16LE(offset);
    if (value < minRaw) minRaw = value;
    if (value > maxRaw) maxRaw = value;
    if (value !== 10000) nonBaseCount += 1;
  }
  return {
    samples: raw.length / 2,
    minRaw,
    maxRaw,
    nonBaseCount,
  };
}

function byteStats(raw) {
  const values = new Set(raw);
  let min = 255;
  let max = 0;
  for (const value of raw) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return {
    bytes: raw.length,
    min,
    max,
    uniqueValues: values.size,
  };
}

function tFieldStats(raw) {
  const stats = byteStats(raw);
  const bit7Count = raw.reduce((count, value) => count + ((value & 0x80) !== 0 ? 1 : 0), 0);
  const bit6Count = raw.reduce((count, value) => count + ((value & 0x40) !== 0 ? 1 : 0), 0);
  const upper3Counts = Array(8).fill(0);
  const lower3Counts = Array(8).fill(0);
  for (const value of raw) {
    const described = describeClientTByte(value);
    upper3Counts[described.upper3] += 1;
    lower3Counts[described.lower3] += 1;
  }
  return {
    ...stats,
    bit7Count,
    bit6Count,
    upper3Counts,
    lower3Counts,
  };
}

function layerFieldStats(raw) {
  const stats = byteStats(raw);
  const lowNibbleCounts = Array(16).fill(0);
  const highNibbleIgnoredCounts = Array(16).fill(0);
  let activeChannelValues = 0;
  for (const value of raw) {
    const lowNibble = value & 0x0f;
    lowNibbleCounts[lowNibble] += 1;
    highNibbleIgnoredCounts[value >> 4] += 1;
    for (let channel = 0; channel < CLIENT_TERRAIN_LAYER_CHANNELS; channel += 1) {
      activeChannelValues += (lowNibble & (1 << channel)) !== 0 ? 1 : 0;
    }
  }
  return {
    ...stats,
    macroCellsPerChunk: CLIENT_TERRAIN_LAYER_BYTES,
    channelsPerCell: CLIENT_TERRAIN_LAYER_CHANNELS,
    valuesPerChunk: CLIENT_TERRAIN_LAYER_VALUES,
    activeChannelValues,
    lowNibbleCounts,
    highNibbleIgnoredCounts,
    highNibbleIgnoredCount: raw.reduce(
      (count, value) => count + (value >> 4 !== 0 ? 1 : 0),
      0,
    ),
  };
}

function surfaceHeightStats(stats) {
  return {
    ...stats,
    bias: CLIENT_TERRAIN_SURFACE_BIAS,
    minHeight: stats.minRaw - CLIENT_TERRAIN_SURFACE_BIAS,
    maxHeight: stats.maxRaw - CLIENT_TERRAIN_SURFACE_BIAS,
  };
}

function grassStats(records) {
  const codeCounts = Array(CLIENT_TERRAIN_GRASS_CODE_COUNT).fill(0);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const record of records) {
    codeCounts[record.code] += 1;
    if (record.x < minX) minX = record.x;
    if (record.x > maxX) maxX = record.x;
    if (record.y < minY) minY = record.y;
    if (record.y > maxY) maxY = record.y;
  }
  return {
    records: records.length,
    codeCounts,
    bounds: records.length === 0 ? null : { minX, maxX, minY, maxY },
  };
}

function fBlockStats(chunks) {
  let samples = 0;
  let zeroSamples = 0;
  let nonZeroSamples = 0;
  let minNonZeroRaw = 0xffff;
  let maxNonZeroRaw = 0;
  for (const chunk of chunks) {
    const values = decodeClientHeightChunk(chunk.data);
    samples += values.length;
    for (const value of values) {
      if (value === 0) {
        zeroSamples += 1;
      } else {
        nonZeroSamples += 1;
        if (value < minNonZeroRaw) minNonZeroRaw = value;
        if (value > maxNonZeroRaw) maxNonZeroRaw = value;
      }
    }
  }
  return {
    blocks: chunks.length,
    samples,
    zeroSamples,
    nonZeroSamples,
    minNonZeroRaw: nonZeroSamples === 0 ? null : minNonZeroRaw,
    maxNonZeroRaw: nonZeroSamples === 0 ? null : maxNonZeroRaw,
  };
}

function createTPreview(raw, width, height) {
  const previewWidth = Math.min(PREVIEW_MAX_SIDE, width);
  const previewHeight = Math.min(PREVIEW_MAX_SIDE, height);
  const rgb = Buffer.alloc(previewWidth * previewHeight * 3);
  for (let y = 0; y < previewHeight; y += 1) {
    const sourceY = Math.min(height - 1, Math.floor((y * height) / previewHeight));
    for (let x = 0; x < previewWidth; x += 1) {
      const sourceX = Math.min(width - 1, Math.floor((x * width) / previewWidth));
      const value = raw[sourceY * width + sourceX];
      const described = describeClientTByte(value);
      const color = described.bit7
        ? [234, 108, 96]
        : described.bit6
          ? [91, 174, 214]
          : [28, 48, 60];
      const target = (y * previewWidth + x) * 3;
      rgb[target] = color[0];
      rgb[target + 1] = color[1];
      rgb[target + 2] = color[2];
    }
  }
  const png = encodePng(previewWidth, previewHeight, rgb);
  return {
    width: previewWidth,
    height: previewHeight,
    encoding: 'png',
    derivedFrom: ['t'],
    colorMeaning: {
      red: 'bit7',
      blue: 'bit6',
      dark: 'bit7 and bit6 both zero',
    },
    dataUrl: `data:image/png;base64,${png.toString('base64')}`,
  };
}

function createLayerPreview(raw, bounds) {
  const macroWidth = bounds.width * 8;
  const macroHeight = bounds.height * 8;
  const cellSize = Math.max(1, Math.floor(PREVIEW_MAX_SIDE / Math.max(macroWidth, macroHeight)));
  const width = macroWidth * cellSize;
  const height = macroHeight * cellSize;
  const rgb = Buffer.alloc(width * height * 3, 14);
  const palette = [
    [226, 132, 88],
    [94, 188, 171],
    [111, 151, 220],
    [215, 190, 105],
  ];
  for (let chunkY = 0; chunkY < bounds.height; chunkY += 1) {
    for (let chunkX = 0; chunkX < bounds.width; chunkX += 1) {
      const chunk = raw.subarray(
        (chunkY * bounds.width + chunkX) * CLIENT_TERRAIN_LAYER_BYTES,
        (chunkY * bounds.width + chunkX + 1) * CLIENT_TERRAIN_LAYER_BYTES,
      );
      const expanded = expandClientLayerChunk(chunk);
      for (let macro = 0; macro < CLIENT_TERRAIN_LAYER_BYTES; macro += 1) {
        const localMacroX = macro % 8;
        const localMacroY = Math.floor(macro / 8);
        const pixelX = (chunkX * 8 + localMacroX) * cellSize;
        const pixelY = (chunkY * 8 + localMacroY) * cellSize;
        const half = Math.max(1, Math.floor(cellSize / 2));
        for (let channel = 0; channel < CLIENT_TERRAIN_LAYER_CHANNELS; channel += 1) {
          if (expanded[macro * CLIENT_TERRAIN_LAYER_CHANNELS + channel] === 0) continue;
          const color = palette[channel];
          const startX = pixelX + (channel % 2) * half;
          const startY = pixelY + Math.floor(channel / 2) * half;
          for (let drawY = startY; drawY < Math.min(height, startY + half); drawY += 1) {
            for (let drawX = startX; drawX < Math.min(width, startX + half); drawX += 1) {
              const target = (drawY * width + drawX) * 3;
              rgb[target] = color[0];
              rgb[target + 1] = color[1];
              rgb[target + 2] = color[2];
            }
          }
        }
      }
    }
  }
  const png = encodePng(width, height, rgb);
  return {
    width,
    height,
    encoding: 'png',
    derivedFrom: ['lay low nibble'],
    colorMeaning: {
      orange: 'channel 0',
      teal: 'channel 1',
      blue: 'channel 2',
      gold: 'channel 3',
      dark: 'false',
    },
    dataUrl: `data:image/png;base64,${png.toString('base64')}`,
  };
}

function createGrassPreview(records) {
  const side = PREVIEW_MAX_SIDE;
  const rgb = Buffer.alloc(side * side * 3, 12);
  if (records.length === 0) {
    return {
      width: side,
      height: side,
      encoding: 'png',
      derivedFrom: ['grass'],
      dataUrl: `data:image/png;base64,${encodePng(side, side, rgb).toString('base64')}`,
    };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const record of records) {
    if (record.x < minX) minX = record.x;
    if (record.x > maxX) maxX = record.x;
    if (record.y < minY) minY = record.y;
    if (record.y > maxY) maxY = record.y;
  }
  const span = Math.max(1, maxX - minX, maxY - minY);
  for (const record of records) {
    const x = Math.min(side - 1, Math.max(0, Math.round(((record.x - minX) / span) * (side - 1))));
    const y = Math.min(side - 1, Math.max(0, Math.round(((record.y - minY) / span) * (side - 1))));
    for (let drawY = Math.max(0, y - 1); drawY <= Math.min(side - 1, y + 1); drawY += 1) {
      for (let drawX = Math.max(0, x - 1); drawX <= Math.min(side - 1, x + 1); drawX += 1) {
        const target = (drawY * side + drawX) * 3;
        rgb[target] = 151;
        rgb[target + 1] = 214;
        rgb[target + 2] = 133;
      }
    }
  }
  return {
    width: side,
    height: side,
    encoding: 'png',
    derivedFrom: ['grass'],
    dataUrl: `data:image/png;base64,${encodePng(side, side, rgb).toString('base64')}`,
  };
}

function createFPresencePreview(chunks, bounds) {
  const present = new Set(chunks.map((chunk) => `${chunk.x}:${chunk.y}`));
  const cell = Math.max(8, Math.floor(PREVIEW_MAX_SIDE / Math.max(bounds.width, bounds.height)));
  const width = bounds.width * cell;
  const height = bounds.height * cell;
  const rgb = Buffer.alloc(width * height * 3, 20);
  for (let y = 0; y < bounds.height; y += 1) {
    for (let x = 0; x < bounds.width; x += 1) {
      const color = present.has(`${bounds.minX + x}:${bounds.minY + y}`)
        ? [122, 160, 219]
        : [24, 42, 54];
      for (let drawY = y * cell + 1; drawY < (y + 1) * cell - 1; drawY += 1) {
        for (let drawX = x * cell + 1; drawX < (x + 1) * cell - 1; drawX += 1) {
          const target = (drawY * width + drawX) * 3;
          rgb[target] = color[0];
          rgb[target + 1] = color[1];
          rgb[target + 2] = color[2];
        }
      }
    }
  }
  return {
    width,
    height,
    encoding: 'png',
    derivedFrom: ['f presence'],
    dataUrl: `data:image/png;base64,${encodePng(width, height, rgb).toString('base64')}`,
  };
}

function readPngDimensions(buffer, label) {
  const signature = Buffer.from('89504e470d0a1a0a', 'hex');
  if (
    buffer.length < 24
    || !buffer.subarray(0, 8).equals(signature)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    throw new Error(`${label} 不是有效 PNG 资源`);
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function importGrassAtlas(clientDir) {
  const configRelative = 'Resource/TObjects/texturegrass.grs';
  const configGrs = readGrsFile(path.join(clientDir, configRelative));
  const keyStream = createKeyStream();
  const configEntry = configGrs.index.entries.find(
    (entry) => entry.name.toLowerCase() === '/texture.txt',
  );
  if (!configEntry) throw new Error('texturegrass.grs 缺少 /texture.txt');
  const configRaw = decodeGrsResource(
    configGrs.buffer,
    configGrs.index,
    configEntry,
    keyStream,
  );
  const parsed = parseClientGrassAtlasConfig(configRaw);

  const assetRelative = 'Resource/TObjects/texturegrass_png.grs';
  const assetGrs = readGrsFile(path.join(clientDir, assetRelative));
  const outputDir = path.join(projectRoot, 'imports', 'gayax-client', 'grass-atlas');
  fs.mkdirSync(outputDir, { recursive: true });
  const configPath = path.join(outputDir, 'texture.txt');
  fs.writeFileSync(configPath, configRaw);
  const profiles = [];
  const inputs = [{
    name: configEntry.name,
    kind: 'grass-atlas-config',
    offset: configEntry.offset,
    storedSize: configEntry.storedSize,
    size: configEntry.size,
    sha256: sha256(configRaw),
  }];
  for (const profile of parsed.profiles) {
    const assetEntry = assetGrs.index.entries.find(
      (entry) => entry.name.toLowerCase() === `/${profile.sheetName.toLowerCase()}`,
    );
    if (!assetEntry) {
      throw new Error(`texturegrass_png.grs 缺少图集 ${profile.sheetName}`);
    }
    const png = decodeGrsResource(
      assetGrs.buffer,
      assetGrs.index,
      assetEntry,
      keyStream,
    );
    const dimensions = readPngDimensions(png, profile.sheetName);
    if (dimensions.width !== profile.width || dimensions.height !== profile.height) {
      throw new Error(
        `${profile.sheetName} 尺寸不符：${dimensions.width}×${dimensions.height}，`
          + `配置为 ${profile.width}×${profile.height}`,
      );
    }
    const assetPath = path.join(outputDir, `${profile.key}.png`);
    fs.writeFileSync(assetPath, png);
    profiles.push({
      ...profile,
      asset: {
        key: profile.key,
        sourceEntry: assetEntry.name,
        path: relativeProjectPath(assetPath),
        bytes: png.length,
        sha256: sha256(png),
      },
    });
    inputs.push({
      name: assetEntry.name,
      kind: 'grass-atlas-png',
      offset: assetEntry.offset,
      storedSize: assetEntry.storedSize,
      size: assetEntry.size,
      sha256: sha256(png),
    });
  }
  return {
    atlas: {
      sourceConfigPackage: configRelative,
      sourceConfigPackageBytes: configGrs.buffer.length,
      sourceConfigPackageSha256: sha256(configGrs.buffer),
      sourceAssetsPackage: assetRelative,
      sourceAssetsPackageBytes: assetGrs.buffer.length,
      sourceAssetsPackageSha256: sha256(assetGrs.buffer),
      codeSelection: 'zero-based region index passed from grass byte code to the active atlas profile',
      codeResolution: 'negative codes clamp to 0; codes at or above region count clamp to the last region',
      config: {
        entryName: configEntry.name,
        path: relativeProjectPath(configPath),
        bytes: configRaw.length,
        sha256: sha256(configRaw),
      },
      profiles,
    },
    inputs,
  };
}

function decodeZoneEntries(clientDir, zoneId, kinds) {
  const sourceRelative = `Resource/Zone/${zoneId}.grs`;
  const sourcePath = path.join(clientDir, sourceRelative);
  const { buffer, index } = readGrsFile(sourcePath);
  const keyStream = createKeyStream();
  const chunks = [];
  const inputEntries = [];
  const wanted = new Set(kinds);
  for (const entry of index.entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed || !wanted.has(parsed.kind)) continue;
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    chunks.push({ ...parsed, data: decoded });
    inputEntries.push({
      ...parsed,
      name: entry.name,
      offset: entry.offset,
      storedSize: entry.storedSize,
      size: entry.size,
      sha256: sha256(decoded),
    });
  }
  return {
    sourcePath,
    sourceRelative,
    buffer,
    index,
    chunks,
    inputEntries,
  };
}

function chunkBounds(chunks) {
  if (chunks.length === 0) throw new Error('客户端样例缺少区块');
  const xs = [...new Set(chunks.map((chunk) => chunk.x))].sort((left, right) => left - right);
  const ys = [...new Set(chunks.map((chunk) => chunk.y))].sort((left, right) => left - right);
  return {
    minX: xs[0],
    maxX: xs.at(-1),
    minY: ys[0],
    maxY: ys.at(-1),
    width: xs.at(-1) - xs[0] + 1,
    height: ys.at(-1) - ys[0] + 1,
  };
}

function writeBlockSet(outputDir, fileStem, chunks, blockBytes) {
  fs.mkdirSync(outputDir, { recursive: true });
  const sorted = [...chunks].sort((left, right) => left.y - right.y || left.x - right.x);
  const raw = Buffer.concat(sorted.map((chunk) => chunk.data));
  const blocks = [];
  for (let index = 0; index < sorted.length; index += 1) {
    blocks.push({
      x: sorted[index].x,
      y: sorted[index].y,
      offset: index * blockBytes,
      bytes: sorted[index].data.length,
      sha256: sha256(sorted[index].data),
    });
  }
  const rawPath = path.join(outputDir, `${fileStem}.blocks.raw`);
  const indexPath = path.join(outputDir, `${fileStem}.blocks.json`);
  fs.writeFileSync(rawPath, raw);
  const indexBuffer = Buffer.from(`${JSON.stringify({ blockBytes, blocks }, null, 2)}\n`);
  fs.writeFileSync(indexPath, indexBuffer);
  return {
    rawPath,
    raw,
    indexPath,
    indexBuffer,
    blocks,
  };
}

function importSupplementarySamples(clientDir, suppliedAtlasImport = null) {
  const grassZone = decodeZoneEntries(clientDir, '101', ['grass']);
  const grassRecords = composeClientGrass(grassZone.chunks);
  const atlasImport = suppliedAtlasImport || importGrassAtlas(clientDir);
  const grassOutputDir = path.join(
    projectRoot,
    'imports',
    'gayax-client',
    'terrain',
    'z101',
  );
  const grassBlocks = writeBlockSet(
    grassOutputDir,
    'grass',
    grassZone.chunks,
    CLIENT_TERRAIN_GRASS_BYTES,
  );
  const grass = {
    id: '101-grass',
    zoneId: '101',
    kind: 'grass',
    source: 'client-zone-grs',
    sourcePackage: grassZone.sourceRelative,
    sourcePackageBytes: grassZone.buffer.length,
    sourcePackageSha256: sha256(grassZone.buffer),
    gridSize: CLIENT_TERRAIN_GRASS_GRID_SIZE,
    cellWorldSize: 10000 / CLIENT_TERRAIN_GRASS_GRID_SIZE,
    chunkWorldSize: CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
    condition: 'byte >= 0x80 and (byte & 0x3f) < 20',
    coordinateFormula: {
      x: '(chunkX - 1000) * 10000 + column * 78.125',
      y: '(chunkY - 1000) * 10000 + row * 78.125',
    },
    chunkGrid: chunkBounds(grassZone.chunks),
    stats: grassStats(grassRecords),
    preview: createGrassPreview(grassRecords),
    atlas: atlasImport.atlas,
    profileSelection: 'unresolved; atlas profiles may be inspected without asserting the active client profile',
    files: {
      blocks: {
        path: relativeProjectPath(grassBlocks.rawPath),
        bytes: grassBlocks.raw.length,
        sha256: sha256(grassBlocks.raw),
      },
      index: {
        path: relativeProjectPath(grassBlocks.indexPath),
        bytes: grassBlocks.indexBuffer.length,
        sha256: sha256(grassBlocks.indexBuffer),
      },
    },
  };

  const fZone = decodeZoneEntries(clientDir, '403', ['f']);
  const fBounds = chunkBounds(fZone.chunks);
  const fOutputDir = path.join(projectRoot, 'imports', 'gayax-client', 'terrain', 'z403');
  const fBlocks = writeBlockSet(fOutputDir, 'f', fZone.chunks, CLIENT_TERRAIN_HEIGHT_BYTES);
  const fStats = fBlockStats(fZone.chunks);
  const f = {
    id: '403-f',
    zoneId: '403',
    kind: 'f',
    source: 'client-zone-grs',
    sourcePackage: fZone.sourceRelative,
    sourcePackageBytes: fZone.buffer.length,
    sourcePackageSha256: sha256(fZone.buffer),
    blockVertices: 65,
    chunkGrid: fBounds,
    presentBlocks: fZone.chunks.length,
    totalBlocks: fBounds.width * fBounds.height,
    stats: {
      ...fStats,
      bias: CLIENT_TERRAIN_SURFACE_BIAS,
      minNonZeroHeight:
        fStats.minNonZeroRaw === null
          ? null
          : fStats.minNonZeroRaw - CLIENT_TERRAIN_SURFACE_BIAS,
      maxNonZeroHeight:
        fStats.maxNonZeroRaw === null
          ? null
          : fStats.maxNonZeroRaw - CLIENT_TERRAIN_SURFACE_BIAS,
    },
    selection: 'sample f only in present blocks; fall back to w when f is absent or returns -10000',
    preview: createFPresencePreview(fZone.chunks, fBounds),
    files: {
      blocks: {
        path: relativeProjectPath(fBlocks.rawPath),
        bytes: fBlocks.raw.length,
        sha256: sha256(fBlocks.raw),
      },
      index: {
        path: relativeProjectPath(fBlocks.indexPath),
        bytes: fBlocks.indexBuffer.length,
        sha256: sha256(fBlocks.indexBuffer),
      },
    },
  };
  return {
    samples: { grass, f },
    inputs: [
      ...grassZone.inputEntries,
      ...fZone.inputEntries,
      ...atlasImport.inputs,
    ],
  };
}

function buildWorldAlignment(zoneId, composed) {
  if (!ALIGNED_PLAYABLE_ZONE_IDS.has(zoneId)) return null;
  const terrainDatabase = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-terrain.json'), 'utf8'),
  );
  const content = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-content.json'), 'utf8'),
  );
  const terrain = terrainDatabase.zones.find((candidate) => String(candidate.id) === zoneId);
  if (!terrain) {
    throw new Error(`Zone ${zoneId} 缺少用于对齐的服务端地形`);
  }
  const serverHeightRaw = fs.readFileSync(path.join(projectRoot, terrain.heightFile));
  const serverTinfoRaw = fs.readFileSync(path.join(projectRoot, terrain.tinfoFile));
  const aligned = alignClientTerrainWithServer({
    chunkGrid: composed.bounds,
    clientHeightRaw: composed.heightRaw,
    clientTRaw: composed.tRaw,
    serverHeightRaw,
    serverTinfoRaw,
    terrain,
  });
  const { mapping } = aligned;
  const { clientWorldOrigin, serverVertexWorldSize } = mapping;
  const origin = content.zones?.find((candidate) => String(candidate.id) === zoneId);
  return {
    status: 'aligned',
    evidenceLevel: 'A-confirmed',
    playableZoneId: zoneId,
    worldName: origin?.name || null,
    server: {
      terrainId: String(terrain.id),
      source: terrain.source,
      mapWidth: terrain.mapWidth,
      mapHeight: terrain.mapHeight,
      tiles: { width: terrain.width, height: terrain.height },
      vertices: { width: terrain.width + 1, height: terrain.height + 1 },
      files: {
        height: terrain.heightFile,
        tinfo: terrain.tinfoFile,
      },
      sha256: {
        height: terrain.heightSha256,
        tinfo: terrain.tinfoSha256,
      },
    },
    coordinateMapping: {
      scale: mapping.scale,
      clientWorldOrigin,
      clientVertexWorldSize: mapping.clientVertexWorldSize,
      serverVertexWorldSize,
      clientToServerLocalFormula: {
        x: `(clientWorldX - ${clientWorldOrigin.x}) / ${mapping.scale}`,
        y: `(clientWorldY - ${clientWorldOrigin.y}) / ${mapping.scale}`,
      },
      serverLocalToClientWorldFormula: {
        x: `${clientWorldOrigin.x} + serverLocalX * ${mapping.scale}`,
        y: `${clientWorldOrigin.y} + serverLocalY * ${mapping.scale}`,
      },
      clientVertexToServerLocalFormula: {
        x: `vertexX * ${serverVertexWorldSize.x}`,
        y: `vertexY * ${serverVertexWorldSize.y}`,
      },
    },
    heightComparison: aligned.height,
    tMaskComparison: aligned.tMask,
    collisionPolicy: {
      authoritative: 'server-tinfo',
      clientBit7AppliedToCollision: false,
      reason: 'client bit7 covers every server-forbidden cell in this zone but marks additional cells',
    },
  };
}

function createZoneGrass(zoneId, chunks, outputDir) {
  const grassChunks = chunks.filter((chunk) => chunk.kind === 'grass');
  if (grassChunks.length === 0) return null;
  const records = composeClientGrass(grassChunks);
  const grid = chunkBounds(grassChunks);
  const blocks = writeBlockSet(
    outputDir,
    'grass',
    grassChunks,
    CLIENT_TERRAIN_GRASS_BYTES,
  );
  return {
    id: `${zoneId}-grass`,
    zoneId,
    kind: 'grass',
    gridSize: CLIENT_TERRAIN_GRASS_GRID_SIZE,
    cellWorldSize: 10000 / CLIENT_TERRAIN_GRASS_GRID_SIZE,
    chunkWorldSize: CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
    condition: 'byte >= 0x80 and (byte & 0x3f) < 20',
    coordinateFormula: {
      x: '(chunkX - 1000) * 10000 + column * 78.125',
      y: '(chunkY - 1000) * 10000 + row * 78.125',
    },
    chunkGrid: grid,
    presentBlocks: grassChunks.length,
    totalBlocks: grid.width * grid.height,
    stats: grassStats(records),
    preview: createGrassPreview(records),
    profileSelection: 'unresolved; atlas profiles may be inspected without asserting the active client profile',
    files: {
      blocks: {
        path: relativeProjectPath(blocks.rawPath),
        bytes: blocks.raw.length,
        sha256: sha256(blocks.raw),
      },
      index: {
        path: relativeProjectPath(blocks.indexPath),
        bytes: blocks.indexBuffer.length,
        sha256: sha256(blocks.indexBuffer),
      },
    },
  };
}

export function buildClientTerrainZone(clientDir, rawZoneId) {
  const zoneId = String(Number(rawZoneId));
  if (!/^\d+$/.test(zoneId) || zoneId.length === 0) {
    throw new Error('Zone 编号必须是数字');
  }
  const requestedKinds = ['h', 'w', 't', 'lay'];
  if (zoneId === '410') requestedKinds.push('grass');
  const {
    sourceRelative,
    buffer,
    chunks,
    inputEntries,
  } = decodeZoneEntries(clientDir, zoneId, requestedKinds);
  const terrainChunks = chunks.filter((chunk) => chunk.kind !== 'grass');
  const composed = composeClientTerrain(terrainChunks);
  const outputDir = path.join(
    projectRoot,
    'imports',
    'gayax-client',
    'terrain',
    `z${zoneId}`,
  );
  fs.mkdirSync(outputDir, { recursive: true });
  const outputFiles = [
    ['height', { name: 'h.raw', buffer: composed.heightRaw }],
    ['w', composed.wRaw ? { name: 'w.raw', buffer: composed.wRaw } : null],
    ['t', { name: 't.raw', buffer: composed.tRaw }],
    ['layer', { name: 'lay.raw', buffer: composed.layerRaw }],
  ].filter(([, output]) => output !== null);
  const files = {};
  for (const [key, output] of outputFiles) {
    const filePath = path.join(outputDir, output.name);
    fs.writeFileSync(filePath, output.buffer);
    files[key] = {
      path: relativeProjectPath(filePath),
      bytes: output.buffer.length,
      sha256: sha256(output.buffer),
    };
  }

  const heightStats = vertexStats(composed.heightRaw);
  const wStats = composed.wRaw
    ? surfaceHeightStats(vertexStats(composed.wRaw))
    : null;
  const tStats = tFieldStats(composed.tRaw);
  const layerStats = layerFieldStats(composed.layerRaw);
  const grass = createZoneGrass(zoneId, chunks, outputDir);
  const worldAlignment = buildWorldAlignment(zoneId, composed);
  const zone = {
    id: zoneId,
    source: 'client-zone-grs',
    sourcePackage: sourceRelative.replaceAll('\\', '/'),
    sourcePackageBytes: buffer.length,
    sourcePackageSha256: sha256(buffer),
    chunkGrid: composed.bounds,
    chunkTiles: CLIENT_TERRAIN_TILES_PER_CHUNK,
    tiles: composed.tiles,
    vertices: composed.vertices,
    tileWorldSize: CLIENT_TERRAIN_TILE_WORLD_SIZE,
    chunkWorldSize: CLIENT_TERRAIN_CHUNK_WORLD_SIZE,
    rowOrder: 'ascending-y',
    axisOrder: 'x-fast',
    heightStats,
    wStats,
    tStats,
    layerStats,
    derivedPreviews: {
      t: createTPreview(composed.tRaw, composed.tiles.width, composed.tiles.height),
      layer: createLayerPreview(composed.layerRaw, composed.bounds),
    },
    auxiliarySurface: {
      queryBias: CLIENT_TERRAIN_SURFACE_BIAS,
      wSampling: 'bilinear-local-vertex-grid',
      fWhenPresent: 'sample-f',
      fFallbackCondition: 'f is absent or its query returns -10000; fall back to w',
    },
    preview: createHeightPreview(
      composed.heightRaw,
      composed.vertices.width,
      composed.vertices.height,
      heightStats.minRaw,
      heightStats.maxRaw,
    ),
    files,
    ...(grass ? { grass } : {}),
    ...(worldAlignment ? { worldAlignment } : {}),
  };
  return {
    zone,
    sourceChunks: chunks,
    terrainChunks,
    inputEntries,
    grass,
  };
}

function createAlignedGrassSample(built, atlas) {
  if (!built.grass) return null;
  return {
    ...built.grass,
    source: built.zone.source,
    sourcePackage: built.zone.sourcePackage,
    sourcePackageBytes: built.zone.sourcePackageBytes,
    sourcePackageSha256: built.zone.sourcePackageSha256,
    atlas,
  };
}

export function importClientTerrain(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const requestedZoneIds = options.zoneIds
    || (options.zoneId ? [String(Number(options.zoneId))] : DEFAULT_ZONE_IDS);
  const zoneIds = requestedZoneIds.map((zoneId) => String(Number(zoneId)));
  if (zoneIds.some((zoneId) => !/^\d+$/.test(zoneId))) {
    throw new Error('Zone 编号必须是数字');
  }
  if (new Set(zoneIds).size !== zoneIds.length) {
    throw new Error('Zone 编号不能重复');
  }
  const atlasImport = options.importSamples === false
    ? null
    : importGrassAtlas(clientDir);
  const supplementary = options.importSamples === false
    ? { samples: {}, inputs: [] }
    : importSupplementarySamples(clientDir, atlasImport);
  const builtZones = zoneIds.map((zoneId) => buildClientTerrainZone(clientDir, zoneId));
  if (atlasImport) {
    for (const built of builtZones) {
      const sample = createAlignedGrassSample(built, atlasImport.atlas);
      if (sample) supplementary.samples[`grass${built.zone.id}`] = sample;
    }
  }
  const zones = builtZones.map((built) => built.zone);
  const inputEntries = builtZones.flatMap((built) => built.inputEntries);
  const heightSamples = zones.reduce((sum, zone) => sum + zone.heightStats.samples, 0);
  const tCells = zones.reduce((sum, zone) => sum + zone.tStats.bytes, 0);
  const heightSeamOverlaps = zones.reduce(
    (sum, zone) => sum + zone.vertices.seamOverlaps,
    0,
  );
  const zoneGrassBlocks = zones.reduce(
    (sum, zone) => sum + (zone.grass?.presentBlocks || 0),
    0,
  );
  const zoneGrassRecords = zones.reduce(
    (sum, zone) => sum + (zone.grass?.stats.records || 0),
    0,
  );

  const metadata = {
    schema: 1,
    format: {
      height: 'uint16le',
      heightDimensions: 'per zone: vertices.width x vertices.height',
      w: 'optional uint16le; zones without w emit no w.raw',
      wDimensions: 'same as height when w is present',
      t: 'uint8',
      tDimensions: 'per zone: tiles.width x tiles.height',
      tEvidenceMasks: {
        bit7: 'query/movement result treated as blocked or hit',
        bit6: 'position moved to z=-1000 with hidden/disabled state',
        upper3: '(value >> 3) & 7',
        lower3: 'value & 7; value 5 reaches handler with ID 0x35',
      },
      layer: 'uint8',
      layerChunkBytes: CLIENT_TERRAIN_LAYER_BYTES,
      layerLayout: '64 macro cells x 4 boolean channels from the low nibble',
      auxiliarySurfaces: {
        blockBytes: CLIENT_TERRAIN_HEIGHT_BYTES,
        query: 'bilinear raw uint16 height minus 10000',
        selection: [
          'sample f only when the chunk f-presence flag is set',
          'fall back to w when f is absent or returns -10000',
        ],
      },
      grassAtlas: 'sheet width height regionCount, then six integers per zero-based grass code, terminated by --END--',
      expectedInputBytes: {
        h: CLIENT_TERRAIN_HEIGHT_BYTES,
        w: CLIENT_TERRAIN_HEIGHT_BYTES,
        t: CLIENT_TERRAIN_T_BYTES,
        lay: CLIENT_TERRAIN_LAYER_BYTES,
      },
    },
    evidence: {
      clientBinarySha256: CLIENT_BINARY_SHA256,
      functions: [
        'FUN_0057b520',
        'FUN_0057b9a0',
        'FUN_0057bd70',
        'FUN_0057bbe0',
        'FUN_00424298',
        'FUN_00424e40',
        'FUN_0057fbd0',
        'FUN_0057fd30',
        'FUN_00581680',
        'FUN_00581480',
        'FUN_004a41f0',
        'FUN_004a46b0',
        'FUN_00584a30',
        'FUN_00584b30',
        'FUN_005918b0',
        'FUN_005919b0',
      ],
    },
    zones,
    samples: supplementary.samples,
  };
  const metadataBuffer = Buffer.from(`${JSON.stringify(metadata, null, 2)}\n`);
  fs.writeFileSync(metadataPath, metadataBuffer);

  const manifest = {
    output: relativeProjectPath(metadataPath),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    counts: {
      zones: zones.length,
      chunks: inputEntries.length,
      terrainChunks: builtZones.reduce((sum, built) => sum + built.terrainChunks.length, 0),
      heightSamples,
      tCells,
      heightSeamOverlaps,
      supplementaryInputs: supplementary.inputs.length,
      grassRecords: supplementary.samples.grass?.stats.records || 0,
      grassAtlasProfiles: supplementary.samples.grass?.atlas.profiles.length || 0,
      zoneGrassBlocks,
      zoneGrassRecords,
      fBlocks: supplementary.samples.f?.presentBlocks || 0,
    },
    inputs: inputEntries,
    sampleInputs: supplementary.inputs,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const { metadata, manifest } = importClientTerrain(args);
  for (const zone of metadata.zones) {
    console.log(
      `已导入客户端 Zone ${zone.id}：${zone.chunkGrid.width * zone.chunkGrid.height} 个地形区块，`
        + `${zone.vertices.width}x${zone.vertices.height} 高度顶点，`
        + `${zone.tiles.width}x${zone.tiles.height} t 字节格`
        + `${zone.wStats ? '' : '，无 w 层'}`
        + `${zone.grass ? `，${zone.grass.presentBlocks} 个 grass 区块` : ''}`
        + `${zone.worldAlignment ? '，已对齐可玩世界' : ''}`,
    );
  }
  console.log(`共 ${manifest.counts.zones} 个 Zone，${manifest.counts.chunks} 个输入区块`);
}
