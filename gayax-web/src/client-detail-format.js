import {
  CLIENT_TERRAIN_LAYER_BYTES,
  CLIENT_TERRAIN_LAYER_CHANNELS,
  CLIENT_TERRAIN_TILE_WORLD_SIZE,
  expandClientLayerChunk,
} from './client-terrain-format.js';

export const CLIENT_DETAIL_INFO_GRID_SIZE = 10;
export const CLIENT_DETAIL_INFO_ROWS = 100;
export const CLIENT_DETAIL_INFO_FIELDS = 5;
export const CLIENT_DETAIL_INFO_ROW_BYTES = 21;
export const CLIENT_DETAIL_INFO_BYTES = 2100;
export const CLIENT_DETAIL_LAYER_COUNT = 4;
export const CLIENT_DETAIL_LAYER_RAW_BYTES = CLIENT_TERRAIN_LAYER_BYTES;
export const CLIENT_DETAIL_MACRO_GRID_SIZE = 8;
export const CLIENT_DETAIL_MACROS_PER_CHUNK = 64;
export const CLIENT_DETAIL_CHUNK_TILES = 64;
export const CLIENT_DETAIL_ZONE_TILES = 640;
export const CLIENT_DETAIL_TILE_WORLD_SIZE = CLIENT_TERRAIN_TILE_WORLD_SIZE;
export const CLIENT_DETAIL_HEIGHT_BIAS = 10000;
export const CLIENT_DETAIL_UV0_SCALE = 1 / CLIENT_DETAIL_ZONE_TILES;
export const CLIENT_DETAIL_UV1_TILE_SCALE = 1 / 8;
export const CLIENT_DETAIL_TEXTURE_WIDTH = 512;
export const CLIENT_DETAIL_TEXTURE_HEIGHT = 512;
export const CLIENT_DETAIL_TEXTURE_MIPS = 10;
export const CLIENT_DETAIL_TEXTURE_BYTES = 174904;
export const CLIENT_DETAIL_DDS_HEADER_BYTES = 128;

export const CLIENT_DETAIL_WRAPPER_PRESETS = Object.freeze({
  baseMap: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  lighting: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  baseDetail: Object.freeze({ uvSet: 1, clampMode: 3, filterMode: 5 }),
  decal: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  detail: Object.freeze({ uvSet: 1, clampMode: 3, filterMode: 5 }),
});

export const CLIENT_DETAIL_MATERIAL_SLOTS = Object.freeze({
  baseMap: 0,
  lightingMap: 0,
  baseDetail: 2,
  firstLayerStageSlot: 6,
  slotsPerEnabledLayer: 2,
  decalOffset: 0,
  detailOffset: 1,
});

export const CLIENT_DETAIL_CANDIDATE_COMPOSITE = Object.freeze({
  evidenceLevel: 'B-inferred-runtime-candidate',
  base:
    'color = baseMap(uv0) * baseDetail(uv1)',
  lighting:
    'at detail quality 5 with lg present: slot 0 uses lg(uv0) with clamped '
    + 'linear sampling and slot 2 base detail is skipped; four layer pairs remain',
  layer:
    'mask = decal(uv0).a; micro = detail(uv1); '
    + 'color = mix(color, color * micro, mask)',
  alternative:
    'color = mix(color, color * micro * decal(uv0).rgb, decal(uv0).a)',
  validation:
    'Stage order, wrappers and texture pairing are binary-confirmed; '
    + 'exact fixed-function ColorOp/AlphaOp composition is not yet binary-confirmed.',
});

const DETAIL_ROW_PATTERN = /^(\d{3}) (\d{3}) (\d{3}) (\d{3}) (\d{3})\r\n$/;

function requireBuffer(value, label) {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  throw new TypeError(`${label} 必须是 Buffer 或 Uint8Array`);
}

function requireIntegerInRange(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${label} 无效：${value}，应在 ${min}..${max}`);
  }
}

export function parseClientDetailInfo(buffer, label = 'detailinfo') {
  const bytes = requireBuffer(buffer, label);
  if (bytes.length !== CLIENT_DETAIL_INFO_BYTES) {
    throw new Error(
      `${label} 长度不符：${bytes.length}，应为 ${CLIENT_DETAIL_INFO_BYTES}`,
    );
  }
  const rows = [];
  for (let rowIndex = 0; rowIndex < CLIENT_DETAIL_INFO_ROWS; rowIndex += 1) {
    const start = rowIndex * CLIENT_DETAIL_INFO_ROW_BYTES;
    const line = bytes.toString('ascii', start, start + CLIENT_DETAIL_INFO_ROW_BYTES);
    const match = DETAIL_ROW_PATTERN.exec(line);
    if (!match) {
      throw new Error(`${label} 第 ${rowIndex} 行格式无效`);
    }
    const values = match.slice(1).map(Number);
    rows.push({
      rowIndex,
      x: rowIndex % CLIENT_DETAIL_INFO_GRID_SIZE,
      y: Math.floor(rowIndex / CLIENT_DETAIL_INFO_GRID_SIZE),
      baseDetailId: values[0],
      layerDetailIds: values.slice(1),
      values,
    });
  }
  return {
    bytes: bytes.length,
    rowCount: rows.length,
    grid: { width: CLIENT_DETAIL_INFO_GRID_SIZE, height: CLIENT_DETAIL_INFO_GRID_SIZE },
    rows,
  };
}

export function getClientDetailRow(info, localChunkX, localChunkY) {
  requireIntegerInRange(localChunkX, 0, 9, 'localChunkX');
  requireIntegerInRange(localChunkY, 0, 9, 'localChunkY');
  if (!info || !Array.isArray(info.rows) || info.rows.length !== 100) {
    throw new Error('detailinfo 对象无效');
  }
  const rowIndex = localChunkX + localChunkY * CLIENT_DETAIL_INFO_GRID_SIZE;
  return info.rows[rowIndex];
}

export function describeClientDetailRow(row, zoneId) {
  if (!row || !Array.isArray(row.layerDetailIds) || row.layerDetailIds.length !== 4) {
    throw new Error('detailinfo 行缺少 4 个 detail 层编号');
  }
  if (!/^\d+$/.test(String(zoneId))) {
    throw new Error(`Zone 编号无效：${zoneId}`);
  }
  const normalizedZoneId = String(zoneId);
  const layers = row.layerDetailIds.map((detailId, index) => {
    const channel = index + 1;
    return {
      channel,
      detailId,
      detailName: detailId === 0 ? null : `/${detailId}.dds`,
      decalName: `/decal${normalizedZoneId}_${channel}.dds`,
      detailFile: detailId === 0 ? null : `detailmap/${detailId}.dds`,
      decalFile: `decal/decal${normalizedZoneId}_${channel}.dds`,
      enabledByDetailId: detailId !== 0,
    };
  });
  return {
    rowIndex: row.rowIndex,
    localChunkX: row.x,
    localChunkY: row.y,
    baseDetailId: row.baseDetailId,
    baseDetailName: row.baseDetailId === 0 ? null : `/${row.baseDetailId}.dds`,
    baseDetailFile: row.baseDetailId === 0 ? null : `detailmap/${row.baseDetailId}.dds`,
    layers,
  };
}

export function decodeClientDetailLayerMasks(buffer, label = 'lay') {
  const bytes = requireBuffer(buffer, label);
  if (bytes.length !== CLIENT_DETAIL_LAYER_RAW_BYTES) {
    throw new Error(
      `${label} 长度不符：${bytes.length}，应为 ${CLIENT_DETAIL_LAYER_RAW_BYTES}`,
    );
  }
  expandClientLayerChunk(bytes);
  const masks = Array(CLIENT_DETAIL_LAYER_COUNT).fill(0n);
  for (let macroIndex = 0; macroIndex < CLIENT_DETAIL_MACROS_PER_CHUNK; macroIndex += 1) {
    const lowNibble = bytes[macroIndex] & 0x0f;
    for (let channelIndex = 0; channelIndex < CLIENT_TERRAIN_LAYER_CHANNELS; channelIndex += 1) {
      if ((lowNibble & (1 << channelIndex)) !== 0) {
        masks[channelIndex] |= 1n << BigInt(macroIndex);
      }
    }
  }
  return masks.map((mask) => mask.toString(16).padStart(16, '0'));
}

export function parseClientDetailLayerMask(mask, label = 'layerMask') {
  if (typeof mask === 'bigint') {
    if (mask < 0n || mask > 0xffffffffffffffffn) {
      throw new Error(`${label} 超出 64-bit 范围`);
    }
    return mask;
  }
  if (typeof mask !== 'string' || !/^[0-9a-f]{1,16}$/i.test(mask)) {
    throw new Error(`${label} 必须是 1..16 位十六进制字符串或 BigInt`);
  }
  return BigInt(`0x${mask}`);
}

export function clientDetailMacroIndex(localTileX, localTileY) {
  requireIntegerInRange(localTileX, 0, 63, 'localTileX');
  requireIntegerInRange(localTileY, 0, 63, 'localTileY');
  return (localTileY >> 3) + (localTileX >> 3) * CLIENT_DETAIL_MACRO_GRID_SIZE;
}

export function isClientDetailLayerMaskSet(
  layerMasks,
  localTileX,
  localTileY,
  channelIndex,
) {
  if (!Array.isArray(layerMasks) || layerMasks.length !== CLIENT_DETAIL_LAYER_COUNT) {
    throw new Error('layerMasks 必须包含 4 个 64-bit 通道掩码');
  }
  requireIntegerInRange(channelIndex, 0, 3, 'channelIndex');
  const macroIndex = clientDetailMacroIndex(localTileX, localTileY);
  const mask = parseClientDetailLayerMask(layerMasks[channelIndex]);
  return ((mask >> BigInt(macroIndex)) & 1n) === 1n;
}

export function resolveClientDetailTile({
  zoneId,
  row,
  layerMasks,
  localTileX,
  localTileY,
}) {
  const described = describeClientDetailRow(row, zoneId);
  const macroIndex = clientDetailMacroIndex(localTileX, localTileY);
  let activeLayerCount = 0;
  const layers = described.layers.map((layer, channelIndex) => {
    const maskActive = isClientDetailLayerMaskSet(
      layerMasks,
      localTileX,
      localTileY,
      channelIndex,
    );
    const active = layer.enabledByDetailId && maskActive;
    const stageOrder = active ? activeLayerCount : null;
    const decalStageSlot = active
      ? CLIENT_DETAIL_MATERIAL_SLOTS.firstLayerStageSlot
        + stageOrder * CLIENT_DETAIL_MATERIAL_SLOTS.slotsPerEnabledLayer
        + CLIENT_DETAIL_MATERIAL_SLOTS.decalOffset
      : null;
    const detailStageSlot = active
      ? CLIENT_DETAIL_MATERIAL_SLOTS.firstLayerStageSlot
        + stageOrder * CLIENT_DETAIL_MATERIAL_SLOTS.slotsPerEnabledLayer
        + CLIENT_DETAIL_MATERIAL_SLOTS.detailOffset
      : null;
    if (active) activeLayerCount += 1;
    return {
      ...layer,
      channelIndex,
      maskActive,
      active,
      stageOrder,
      decalStageSlot,
      detailStageSlot,
    };
  });
  return {
    zoneId: described.zoneId || String(zoneId),
    rowIndex: described.rowIndex,
    localChunkX: described.localChunkX,
    localChunkY: described.localChunkY,
    localTileX,
    localTileY,
    macroIndex,
    baseMap: {
      slot: CLIENT_DETAIL_MATERIAL_SLOTS.baseMap,
      ...CLIENT_DETAIL_WRAPPER_PRESETS.baseMap,
    },
    baseDetail: {
      slot: CLIENT_DETAIL_MATERIAL_SLOTS.baseDetail,
      id: described.baseDetailId,
      detailName: described.baseDetailName,
      detailFile: described.baseDetailFile,
      ...CLIENT_DETAIL_WRAPPER_PRESETS.baseDetail,
    },
    layers,
    activeLayerCount,
  };
}

export function computeClientDetailUv({
  localChunkX = 0,
  localChunkY = 0,
  localTileX,
  localTileY,
}) {
  requireIntegerInRange(localChunkX, 0, 9, 'localChunkX');
  requireIntegerInRange(localChunkY, 0, 9, 'localChunkY');
  requireIntegerInRange(localTileX, 0, CLIENT_DETAIL_CHUNK_TILES, 'localTileX');
  requireIntegerInRange(localTileY, 0, CLIENT_DETAIL_CHUNK_TILES, 'localTileY');
  const zoneTileX = localChunkX * CLIENT_DETAIL_CHUNK_TILES + localTileX;
  const zoneTileY = localChunkY * CLIENT_DETAIL_CHUNK_TILES + localTileY;
  return {
    zoneTileX,
    zoneTileY,
    uv0: [zoneTileX * CLIENT_DETAIL_UV0_SCALE, zoneTileY * CLIENT_DETAIL_UV0_SCALE],
    uv1: [
      localTileX * CLIENT_DETAIL_UV1_TILE_SCALE,
      localTileY * CLIENT_DETAIL_UV1_TILE_SCALE,
    ],
  };
}

export function computeClientDetailUvFromZoneTiles({
  zoneTileX,
  zoneTileY,
  localTileX,
  localTileY,
}) {
  requireIntegerInRange(zoneTileX, 0, CLIENT_DETAIL_ZONE_TILES, 'zoneTileX');
  requireIntegerInRange(zoneTileY, 0, CLIENT_DETAIL_ZONE_TILES, 'zoneTileY');
  requireIntegerInRange(localTileX, 0, CLIENT_DETAIL_CHUNK_TILES, 'localTileX');
  requireIntegerInRange(localTileY, 0, CLIENT_DETAIL_CHUNK_TILES, 'localTileY');
  return {
    zoneTileX,
    zoneTileY,
    uv0: [zoneTileX * CLIENT_DETAIL_UV0_SCALE, zoneTileY * CLIENT_DETAIL_UV0_SCALE],
    uv1: [
      localTileX * CLIENT_DETAIL_UV1_TILE_SCALE,
      localTileY * CLIENT_DETAIL_UV1_TILE_SCALE,
    ],
  };
}

function computeDdsLevels(width, height, mipMapCount, blockBytes) {
  const levels = [];
  let offset = CLIENT_DETAIL_DDS_HEADER_BYTES;
  for (let level = 0; level < mipMapCount; level += 1) {
    const levelWidth = Math.max(1, width >> level);
    const levelHeight = Math.max(1, height >> level);
    const blocksWide = Math.ceil(levelWidth / 4);
    const blocksHigh = Math.ceil(levelHeight / 4);
    const bytes = blocksWide * blocksHigh * blockBytes;
    levels.push({
      level,
      width: levelWidth,
      height: levelHeight,
      blocksWide,
      blocksHigh,
      offset,
      bytes,
    });
    offset += bytes;
  }
  return { levels, payloadBytes: offset - CLIENT_DETAIL_DDS_HEADER_BYTES, totalBytes: offset };
}

export function inspectClientDds(buffer, label = 'DDS') {
  const bytes = requireBuffer(buffer, label);
  if (bytes.length < CLIENT_DETAIL_DDS_HEADER_BYTES) {
    throw new Error(`${label} DDS 头部被截断`);
  }
  if (bytes.toString('ascii', 0, 4) !== 'DDS ') {
    throw new Error(`${label} 不是有效 DDS 资源`);
  }
  const headerSize = bytes.readUInt32LE(4);
  const pixelFormatSize = bytes.readUInt32LE(76);
  if (headerSize !== 124 || pixelFormatSize !== 32) {
    throw new Error(`${label} DDS 头部尺寸不符：${headerSize}/${pixelFormatSize}`);
  }
  const height = bytes.readUInt32LE(12);
  const width = bytes.readUInt32LE(16);
  const mipMapCount = bytes.readUInt32LE(28);
  const pixelFormatFlags = bytes.readUInt32LE(80);
  const fourCC = bytes.toString('ascii', 84, 88);
  if (width < 1 || height < 1 || mipMapCount < 1) {
    throw new Error(`${label} DDS 宽高或 mip 数无效：${width}x${height}/${mipMapCount}`);
  }
  if ((pixelFormatFlags & 0x4) === 0 || !['DXT1', 'DXT5'].includes(fourCC)) {
    throw new Error(`${label} 不支持的 DDS 像素格式：${fourCC}`);
  }
  const blockBytes = fourCC === 'DXT1' ? 8 : 16;
  const sizing = computeDdsLevels(width, height, mipMapCount, blockBytes);
  if (bytes.length !== sizing.totalBytes) {
    throw new Error(
      `${label} DDS 数据长度不符：${bytes.length}，应为 ${sizing.totalBytes}`
      + `（${width}x${height}，${mipMapCount} mips，${fourCC}）`,
    );
  }
  return {
    bytes: bytes.length,
    width,
    height,
    mipMapCount,
    fourCC,
    blockBytes,
    payloadBytes: sizing.payloadBytes,
    levels: sizing.levels,
  };
}

function expandRgb565(value) {
  return [
    Math.round((((value >> 11) & 0x1f) * 255) / 31),
    Math.round((((value >> 5) & 0x3f) * 255) / 63),
    Math.round(((value & 0x1f) * 255) / 31),
  ];
}

function buildColorPalette(color0, color1, forceFourColor) {
  const palette = [
    expandRgb565(color0),
    expandRgb565(color1),
    null,
    null,
  ];
  if (forceFourColor || color0 > color1) {
    palette[2] = palette[0].map((value, channel) => Math.round(
      (2 * value + palette[1][channel]) / 3,
    ));
    palette[3] = palette[0].map((value, channel) => Math.round(
      (value + 2 * palette[1][channel]) / 3,
    ));
  } else {
    palette[2] = palette[0].map((value, channel) => Math.round(
      (value + palette[1][channel]) / 2,
    ));
    palette[3] = [0, 0, 0, 0];
  }
  return palette;
}

function writeBlockPixels({
  output,
  width,
  height,
  blockX,
  blockY,
  indices,
  palette,
  alphaPalette,
}) {
  for (let pixel = 0; pixel < 16; pixel += 1) {
    const x = blockX * 4 + (pixel % 4);
    const y = blockY * 4 + Math.floor(pixel / 4);
    if (x >= width || y >= height) continue;
    const paletteIndex = (indices >>> (pixel * 2)) & 3;
    const color = palette[paletteIndex];
    const target = (y * width + x) * 4;
    output[target] = color[0];
    output[target + 1] = color[1];
    output[target + 2] = color[2];
    output[target + 3] = alphaPalette ? alphaPalette(paletteIndex, pixel) : color[3] ?? 255;
  }
}

export function decodeDxt1Level(data, width, height, offset = 0, label = 'DXT1') {
  const bytes = requireBuffer(data, label);
  requireIntegerInRange(width, 1, 65536, 'width');
  requireIntegerInRange(height, 1, 65536, 'height');
  requireIntegerInRange(offset, 0, bytes.length, 'offset');
  const blocksWide = Math.ceil(width / 4);
  const blocksHigh = Math.ceil(height / 4);
  const requiredBytes = blocksWide * blocksHigh * 8;
  if (bytes.length - offset < requiredBytes) {
    throw new Error(`${label} DXT1 数据被截断：需要 ${requiredBytes} 字节`);
  }
  const output = new Uint8Array(width * height * 4);
  let cursor = offset;
  for (let blockY = 0; blockY < blocksHigh; blockY += 1) {
    for (let blockX = 0; blockX < blocksWide; blockX += 1) {
      const color0 = bytes.readUInt16LE(cursor);
      const color1 = bytes.readUInt16LE(cursor + 2);
      const indices = bytes.readUInt32LE(cursor + 4);
      writeBlockPixels({
        output,
        width,
        height,
        blockX,
        blockY,
        indices,
        palette: buildColorPalette(color0, color1, false),
      });
      cursor += 8;
    }
  }
  return output;
}

export function decodeDxt5Level(data, width, height, offset = 0, label = 'DXT5') {
  const bytes = requireBuffer(data, label);
  requireIntegerInRange(width, 1, 65536, 'width');
  requireIntegerInRange(height, 1, 65536, 'height');
  requireIntegerInRange(offset, 0, bytes.length, 'offset');
  const blocksWide = Math.ceil(width / 4);
  const blocksHigh = Math.ceil(height / 4);
  const requiredBytes = blocksWide * blocksHigh * 16;
  if (bytes.length - offset < requiredBytes) {
    throw new Error(`${label} DXT5 数据被截断：需要 ${requiredBytes} 字节`);
  }
  const output = new Uint8Array(width * height * 4);
  let cursor = offset;
  for (let blockY = 0; blockY < blocksHigh; blockY += 1) {
    for (let blockX = 0; blockX < blocksWide; blockX += 1) {
      const alpha0 = bytes[cursor];
      const alpha1 = bytes[cursor + 1];
      const alphaPalette = new Uint8Array(8);
      alphaPalette[0] = alpha0;
      alphaPalette[1] = alpha1;
      if (alpha0 > alpha1) {
        for (let index = 1; index <= 6; index += 1) {
          alphaPalette[index + 1] = Math.round(
            ((7 - index) * alpha0 + index * alpha1) / 7,
          );
        }
      } else {
        for (let index = 1; index <= 4; index += 1) {
          alphaPalette[index + 1] = Math.round(
            ((5 - index) * alpha0 + index * alpha1) / 5,
          );
        }
        alphaPalette[6] = 0;
        alphaPalette[7] = 255;
      }
      const alphaBytes = bytes.subarray(cursor + 2, cursor + 8);
      const color0 = bytes.readUInt16LE(cursor + 8);
      const color1 = bytes.readUInt16LE(cursor + 10);
      const indices = bytes.readUInt32LE(cursor + 12);
      const palette = buildColorPalette(color0, color1, true);
      for (let pixel = 0; pixel < 16; pixel += 1) {
        const x = blockX * 4 + (pixel % 4);
        const y = blockY * 4 + Math.floor(pixel / 4);
        if (x >= width || y >= height) continue;
        const alphaBit = pixel * 3;
        const alphaByte = alphaBit >> 3;
        const alphaShift = alphaBit & 7;
        let alphaCode = alphaBytes[alphaByte] >> alphaShift;
        if (alphaByte + 1 < alphaBytes.length) {
          alphaCode |= alphaBytes[alphaByte + 1] << (8 - alphaShift);
        }
        if (alphaByte + 2 < alphaBytes.length) {
          alphaCode |= alphaBytes[alphaByte + 2] << (16 - alphaShift);
        }
        const colorIndex = (indices >>> (pixel * 2)) & 3;
        const color = palette[colorIndex];
        const target = (y * width + x) * 4;
        output[target] = color[0];
        output[target + 1] = color[1];
        output[target + 2] = color[2];
        output[target + 3] = alphaPalette[alphaCode & 7];
      }
      cursor += 16;
    }
  }
  return output;
}

export function decodeClientDdsLevel(buffer, level = 0, label = 'DDS') {
  const bytes = requireBuffer(buffer, label);
  const header = inspectClientDds(bytes, label);
  if (!Number.isInteger(level) || level < 0 || level >= header.mipMapCount) {
    throw new Error(`${label} mip 级别无效：${level}`);
  }
  const descriptor = header.levels[level];
  const rgba = header.fourCC === 'DXT1'
    ? decodeDxt1Level(bytes, descriptor.width, descriptor.height, descriptor.offset, label)
    : decodeDxt5Level(bytes, descriptor.width, descriptor.height, descriptor.offset, label);
  return {
    header,
    level,
    width: descriptor.width,
    height: descriptor.height,
    rgba,
  };
}

export function decodeClientDds(buffer, label = 'DDS') {
  const decoded = decodeClientDdsLevel(buffer, 0, label);
  return {
    ...decoded.header,
    level: decoded.level,
    rgba: decoded.rgba,
  };
}
