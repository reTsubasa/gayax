#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import {
  TERRAIN_FORBIDDEN_MASK,
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
  TERRAIN_TILE_WORLD_SIZE,
  decodeTerrainHeights,
  expectedTerrainByteLengths,
} from '../src/terrain-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');
const zonedDir = path.join(projectRoot, 'imports', 'gayax-server', 'zoned');
const outputPath = path.join(projectRoot, 'imports', 'gayax-terrain.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-terrain.manifest.json');
const PREVIEW_MAX_SIDE = 256;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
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
  const typeBuffer = Buffer.from(type, 'ascii');
  const payload = Buffer.concat([typeBuffer, data]);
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
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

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
  return from.map((channel, index) => Math.round(
    channel + (to[index] - channel) * Math.max(0, Math.min(1, amount)),
  ));
}

function elevationColor(normalized) {
  const low = [36, 79, 73];
  const middle = [122, 135, 91];
  const high = [210, 193, 148];
  return normalized < 0.5
    ? blendColor(low, middle, normalized * 2)
    : blendColor(middle, high, (normalized - 0.5) * 2);
}

function createPreview(tinfo, heights, terrain, heightStats) {
  const longerSide = Math.max(terrain.width, terrain.height);
  const scale = Math.min(1, PREVIEW_MAX_SIDE / longerSide);
  const previewWidth = Math.max(1, Math.round(terrain.width * scale));
  const previewHeight = Math.max(1, Math.round(terrain.height * scale));
  const rawWidth = terrain.width + 1;
  const rgb = Buffer.alloc(previewWidth * previewHeight * 3);

  for (let previewY = 0; previewY < previewHeight; previewY += 1) {
    const tileY = Math.min(
      terrain.height - 1,
      Math.floor((previewY * terrain.height) / previewHeight),
    );
    for (let previewX = 0; previewX < previewWidth; previewX += 1) {
      const tileX = Math.min(
        terrain.width - 1,
        Math.floor((previewX * terrain.width) / previewWidth),
      );
      const tileOffset = (terrain.height - 1 - tileY) * terrain.width + tileX;
      const rawHeight = heights[tileY * rawWidth + tileX];
      const normalized = heightStats.maxRaw === heightStats.minRaw
        ? 0.5
        : (rawHeight - heightStats.minRaw) / (heightStats.maxRaw - heightStats.minRaw);
      let color = elevationColor(normalized);
      if ((tinfo[tileOffset] & TERRAIN_FORBIDDEN_MASK) !== 0) {
        color = blendColor(color, [104, 35, 49], 0.68);
      }
      const destination = (previewY * previewWidth + previewX) * 3;
      rgb[destination] = color[0];
      rgb[destination + 1] = color[1];
      rgb[destination + 2] = color[2];
    }
  }

  const png = encodePng(previewWidth, previewHeight, rgb);
  return {
    width: previewWidth,
    height: previewHeight,
    encoding: 'png',
    derivedFrom: ['height', 'tinfo'],
    dataUrl: `data:image/png;base64,${png.toString('base64')}`,
  };
}

export function importTerrain() {
  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
  const zoneDataById = new Map(content.zoneData.map((zone) => [String(zone.zoneId), zone]));
  const inputs = [];
  const zones = [];

  for (const zoneId of content.playableZoneIds) {
    const heightPath = path.join(zonedDir, `height${zoneId}.raw`);
    const tinfoPath = path.join(zonedDir, `tinfo${zoneId}.raw`);
    if (!fs.existsSync(heightPath) || !fs.existsSync(tinfoPath)) {
      continue;
    }
    const zone = zoneDataById.get(String(zoneId));
    if (!zone?.bounds) {
      throw new Error(`Zone ${zoneId} 缺少 ZoneData 边界，无法核验真实地形尺寸`);
    }
    const expected = expectedTerrainByteLengths(zone.bounds.width, zone.bounds.height);
    const terrain = {
      id: String(zoneId),
      mapWidth: zone.bounds.width,
      mapHeight: zone.bounds.height,
      width: expected.tiles.width,
      height: expected.tiles.height,
    };
    const heightBuffer = fs.readFileSync(heightPath);
    const tinfo = fs.readFileSync(tinfoPath);
    if (heightBuffer.length !== expected.heightBytes) {
      throw new Error(
        `Zone ${terrain.id} height${terrain.id}.raw 长度 ${heightBuffer.length}，`
          + `按 ZoneData ${terrain.mapWidth}x${terrain.mapHeight} 应为 ${expected.heightBytes}`,
      );
    }
    if (tinfo.length !== expected.tinfoBytes) {
      throw new Error(
        `Zone ${terrain.id} tinfo${terrain.id}.raw 长度 ${tinfo.length}，`
          + `按 ZoneData ${terrain.mapWidth}x${terrain.mapHeight} 应为 ${expected.tinfoBytes}`,
      );
    }

    const heights = decodeTerrainHeights(heightBuffer, terrain);
    let minRaw = 0xffff;
    let maxRaw = 0;
    for (const value of heights) {
      if (value < minRaw) minRaw = value;
      if (value > maxRaw) maxRaw = value;
    }
    let forbiddenCount = 0;
    for (const value of tinfo) {
      if ((value & TERRAIN_FORBIDDEN_MASK) !== 0) forbiddenCount += 1;
    }
    const heightStats = {
      samples: heights.length,
      minRaw,
      maxRaw,
      minZ: (minRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
      maxZ: (maxRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
      base: TERRAIN_HEIGHT_BASE,
      scale: TERRAIN_HEIGHT_SCALE,
      interpolation: 'bilinear',
    };

    zones.push({
      ...terrain,
      source: 'server-zoned',
      tileWorldSize: TERRAIN_TILE_WORLD_SIZE,
      forbiddenCount,
      forbiddenRatio: Number((forbiddenCount / tinfo.length).toFixed(6)),
      heightStats,
      preview: createPreview(tinfo, heights, terrain, heightStats),
      heightFile: relativeProjectPath(heightPath),
      tinfoFile: relativeProjectPath(tinfoPath),
      heightSha256: sha256(heightBuffer),
      tinfoSha256: sha256(tinfo),
    });
    inputs.push({
      zoneId: terrain.id,
      height: {
        path: relativeProjectPath(heightPath),
        bytes: heightBuffer.length,
        sha256: sha256(heightBuffer),
      },
      tinfo: {
        path: relativeProjectPath(tinfoPath),
        bytes: tinfo.length,
        sha256: sha256(tinfo),
      },
    });
  }

  const metadata = {
    schema: 1,
    format: {
      height: 'uint16le',
      heightDimensions: 'tilesWidth+1 x tilesHeight+1',
      heightFileRowOrder: 'descending-y',
      runtimeRowOrder: 'ascending-y',
      tinfo: 'uint8',
      forbiddenMask: TERRAIN_FORBIDDEN_MASK,
      tileWorldSize: TERRAIN_TILE_WORLD_SIZE,
    },
    evidence: {
      binary: 'zoned',
      sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
      functions: [
        'read_zone_heightmap',
        'read_zone_tinfo',
        'get_zPos_on_map_position',
        'is_forbid',
        'is_forbid_position',
        'get_tinfo_position',
      ],
    },
    zones,
  };
  const metadataBuffer = Buffer.from(`${JSON.stringify(metadata, null, 2)}\n`);
  fs.writeFileSync(outputPath, metadataBuffer);

  const manifest = {
    output: relativeProjectPath(outputPath),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    counts: {
      playableZonesWithTerrain: zones.length,
      forbiddenTiles: zones.reduce((sum, zone) => sum + zone.forbiddenCount, 0),
      heightSamples: zones.reduce((sum, zone) => sum + zone.heightStats.samples, 0),
    },
    inputs,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { manifest } = importTerrain();
  console.log(
    `已导入 ${manifest.counts.playableZonesWithTerrain} 个区域、`
      + `${manifest.counts.forbiddenTiles} 个禁止格、`
      + `${manifest.counts.heightSamples} 个高度采样；`
      + `${manifest.output} ${manifest.outputBytes} 字节`,
  );
}
