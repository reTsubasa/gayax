export const CLIENT_DETAIL_MAX_SOURCE_LAYERS = 12;
export const CLIENT_DETAIL_INFO_TEXTURE_SIZE = 10;
export const CLIENT_DETAIL_MASK_TEXTURE_SIZE = 80;
export const CLIENT_DETAIL_CHANNELS = 4;
export const CLIENT_DETAIL_ZONE_TILES = 640;
export const CLIENT_DETAIL_CHUNK_TILES = 64;
export const CLIENT_DETAIL_DECAL_LAYER_COUNT = 48;
export const CLIENT_DETAIL_DETAIL_PREFIX =
  '/api/client-detail/assets/detail/';
export const CLIENT_DETAIL_DECAL_PREFIX =
  '/api/client-detail/assets/decal/';
export const CLIENT_DETAIL_LIGHTING_PREFIX =
  '/api/client-detail/assets/lg/';

function finiteRect(rawRect) {
  if (!rawRect || typeof rawRect !== 'object') return null;
  const minX = Number(rawRect.minX);
  const minY = Number(rawRect.minY);
  const maxX = Number(rawRect.maxX);
  const maxY = Number(rawRect.maxY);
  if (
    ![minX, minY, maxX, maxY].every(Number.isFinite)
    || maxX <= minX
    || maxY <= minY
  ) {
    return null;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function detailAssetUrl(id) {
  return `${CLIENT_DETAIL_DETAIL_PREFIX}${Number(id)}.dds`;
}

export function decalAssetUrl(key) {
  return `${CLIENT_DETAIL_DECAL_PREFIX}${key}.dds`;
}

export function lightingAssetUrl(zoneId) {
  return `${CLIENT_DETAIL_LIGHTING_PREFIX}lg${zoneId}.dds`;
}

export function resolveClientDetailRuntimeLayers(world) {
  const source = Array.isArray(world?.clientDetail?.layers)
    ? world.clientDetail.layers
    : [];
  const layers = [];
  for (const raw of source) {
    if (layers.length >= CLIENT_DETAIL_MAX_SOURCE_LAYERS) break;
    const sourceZoneId = String(raw?.sourceZoneId ?? '').trim();
    const rect = finiteRect(raw?.rect ?? raw?.worldRect);
    if (!/^\d{3}$/.test(sourceZoneId) || !rect) continue;
    const infoRows = Array.isArray(raw?.infoRows) ? raw.infoRows : [];
    const layerMasks = Array.isArray(raw?.layerMasks) ? raw.layerMasks : [];
    if (infoRows.length !== 100 || layerMasks.length !== 100) continue;
    layers.push({
      layerIndex: layers.length,
      sourceZoneId,
      rect,
      archiveReady: raw.archiveReady === true,
      infoRows,
      layerMasks,
    });
  }
  return layers;
}

export function buildClientDetailRectData(layers) {
  const rects = new Float32Array(CLIENT_DETAIL_MAX_SOURCE_LAYERS * 4);
  const list = Array.isArray(layers)
    ? layers.slice(0, CLIENT_DETAIL_MAX_SOURCE_LAYERS)
    : [];
  list.forEach((layer, index) => {
    rects[index * 4] = layer.rect.minX;
    rects[index * 4 + 1] = layer.rect.minY;
    rects[index * 4 + 2] = layer.rect.maxX;
    rects[index * 4 + 3] = layer.rect.maxY;
  });
  return rects;
}

export function mapClientDetailTextureLayers(
  detailIds,
  decalKeys,
  lightingZoneIds,
) {
  const detailLayerIndexById = new Map();
  for (const rawId of Array.isArray(detailIds) ? detailIds : []) {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0 || detailLayerIndexById.has(id)) continue;
    detailLayerIndexById.set(id, detailLayerIndexById.size);
  }
  const decalLayerIndexByKey = new Map();
  for (const rawKey of Array.isArray(decalKeys) ? decalKeys : []) {
    const key = String(rawKey ?? '');
    if (
      !/^\d{3}_[1-4]$/.test(key)
      || decalLayerIndexByKey.has(key)
    ) {
      continue;
    }
    decalLayerIndexByKey.set(key, decalLayerIndexByKey.size);
  }
  const lightingLayerIndexByZoneId = new Map();
  for (const rawZoneId of Array.isArray(lightingZoneIds) ? lightingZoneIds : []) {
    const zoneId = String(rawZoneId ?? '');
    if (!/^\d{3}$/.test(zoneId) || lightingLayerIndexByZoneId.has(zoneId)) {
      continue;
    }
    lightingLayerIndexByZoneId.set(zoneId, lightingLayerIndexByZoneId.size);
  }
  return {
    detailLayerIndexById,
    decalLayerIndexByKey,
    lightingLayerIndexByZoneId,
    detailAssets: [...detailLayerIndexById].map(([id, layerIndex]) => ({
      id,
      layerIndex,
      url: detailAssetUrl(id),
    })),
    decalAssets: [...decalLayerIndexByKey].map(([key, layerIndex]) => {
      const [zoneId, channel] = key.split('_');
      return {
        key,
        zoneId,
        channel: Number(channel),
        layerIndex,
        url: decalAssetUrl(key),
      };
    }),
    lightingAssets: [...lightingLayerIndexByZoneId].map(
      ([zoneId, layerIndex]) => ({
        zoneId,
        layerIndex,
        url: lightingAssetUrl(zoneId),
      }),
    ),
  };
}

function macroMaskValue(maskText, macroIndex) {
  const text = String(maskText ?? '');
  if (!/^[0-9a-f]{1,16}$/i.test(text)) return false;
  return ((BigInt(`0x${text}`) >> BigInt(macroIndex)) & 1n) === 1n;
}

export function buildClientDetailDataTextures(layers, textureLayers) {
  const sourceLayers = Array.isArray(layers)
    ? layers.slice(0, CLIENT_DETAIL_MAX_SOURCE_LAYERS)
    : [];
  const layerCount = sourceLayers.length;
  const info0 = new Uint16Array(
    CLIENT_DETAIL_INFO_TEXTURE_SIZE
    * CLIENT_DETAIL_INFO_TEXTURE_SIZE
    * layerCount
    * 4,
  );
  const info3 = new Uint16Array(
    CLIENT_DETAIL_INFO_TEXTURE_SIZE
    * CLIENT_DETAIL_INFO_TEXTURE_SIZE
    * layerCount,
  );
  const masks = new Uint8Array(
    CLIENT_DETAIL_MASK_TEXTURE_SIZE
    * CLIENT_DETAIL_MASK_TEXTURE_SIZE
    * layerCount
    * 4,
  );
  const decalLayerIndices = new Int32Array(
    CLIENT_DETAIL_DECAL_LAYER_COUNT,
  ).fill(-1);
  const lightingLayerIndices = new Int32Array(
    CLIENT_DETAIL_MAX_SOURCE_LAYERS,
  ).fill(-1);
  const detailMap = textureLayers?.detailLayerIndexById;
  const decalMap = textureLayers?.decalLayerIndexByKey;
  const lightingMap = textureLayers?.lightingLayerIndexByZoneId;

  for (let sourceLayer = 0; sourceLayer < layerCount; sourceLayer += 1) {
    const layer = sourceLayers[sourceLayer];
    const mappedLighting = lightingMap instanceof Map
      ? lightingMap.get(String(layer.sourceZoneId ?? ''))
      : undefined;
    if (Number.isInteger(mappedLighting)) {
      lightingLayerIndices[sourceLayer] = mappedLighting;
    }
    for (let channelIndex = 0; channelIndex < 4; channelIndex += 1) {
      const key = `${layer.sourceZoneId}_${channelIndex + 1}`;
      const mapped = decalMap instanceof Map ? decalMap.get(key) : undefined;
      if (Number.isInteger(mapped)) {
        decalLayerIndices[sourceLayer * 4 + channelIndex] = mapped;
      }
    }
    for (let rowIndex = 0; rowIndex < 100; rowIndex += 1) {
      const chunkX = rowIndex % 10;
      const chunkY = Math.floor(rowIndex / 10);
      const info = Array.isArray(layer.infoRows?.[rowIndex])
        ? layer.infoRows[rowIndex]
        : [];
      const rawDetailIds = [0, 1, 2, 3, 4].map((index) => Number(info[index]));
      const mappedDetailIds = rawDetailIds.map((id) => {
        if (!Number.isInteger(id) || id <= 0) return 0;
        const mapped = detailMap instanceof Map ? detailMap.get(id) : undefined;
        return Number.isInteger(mapped) ? mapped + 1 : 0;
      });
      const texel = chunkY * CLIENT_DETAIL_INFO_TEXTURE_SIZE + chunkX;
      const infoOffset = (sourceLayer * 100 + texel) * 4;
      info0[infoOffset] = mappedDetailIds[0];
      info0[infoOffset + 1] = mappedDetailIds[1];
      info0[infoOffset + 2] = mappedDetailIds[2];
      info0[infoOffset + 3] = mappedDetailIds[3];
      info3[sourceLayer * 100 + texel] = mappedDetailIds[4];

      const rowMasks = Array.isArray(layer.layerMasks?.[rowIndex])
        ? layer.layerMasks[rowIndex]
        : [];
      for (let localMacroY = 0; localMacroY < 8; localMacroY += 1) {
        for (let localMacroX = 0; localMacroX < 8; localMacroX += 1) {
          const localMacroIndex = localMacroY + localMacroX * 8;
          const macroX = chunkX * 8 + localMacroX;
          const macroY = chunkY * 8 + localMacroY;
          const maskOffset = (
            (sourceLayer * CLIENT_DETAIL_MASK_TEXTURE_SIZE + macroY)
            * CLIENT_DETAIL_MASK_TEXTURE_SIZE
            + macroX
          ) * 4;
          for (let channelIndex = 0; channelIndex < 4; channelIndex += 1) {
            masks[maskOffset + channelIndex] = (
              mappedDetailIds[channelIndex + 1] > 0
              && macroMaskValue(rowMasks[channelIndex], localMacroIndex)
            ) ? 1 : 0;
          }
        }
      }
    }
  }

  return {
    info0,
    info3,
    masks,
    decalLayerIndices,
    lightingLayerIndices,
    layerCount,
    textureWidth: CLIENT_DETAIL_INFO_TEXTURE_SIZE,
    textureHeight: CLIENT_DETAIL_INFO_TEXTURE_SIZE,
    maskTextureWidth: CLIENT_DETAIL_MASK_TEXTURE_SIZE,
    maskTextureHeight: CLIENT_DETAIL_MASK_TEXTURE_SIZE,
  };
}

export function sampleClientDetailWorld(layers, worldX, worldY) {
  const x = Number(worldX);
  const y = Number(worldY);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const list = Array.isArray(layers) ? layers : [];
  for (let sourceLayer = 0; sourceLayer < list.length; sourceLayer += 1) {
    const layer = list[sourceLayer];
    const rect = layer?.rect;
    if (
      !rect
      || x < rect.minX
      || x > rect.maxX
      || y < rect.minY
      || y > rect.maxY
    ) {
      continue;
    }
    const uvX = (x - rect.minX) / rect.width;
    const uvY = (y - rect.minY) / rect.height;
    const zoneTileX = Math.min(
      CLIENT_DETAIL_ZONE_TILES - 1e-6,
      Math.max(0, uvX * CLIENT_DETAIL_ZONE_TILES),
    );
    const zoneTileY = Math.min(
      CLIENT_DETAIL_ZONE_TILES - 1e-6,
      Math.max(0, uvY * CLIENT_DETAIL_ZONE_TILES),
    );
    const tileX = Math.floor(zoneTileX);
    const tileY = Math.floor(zoneTileY);
    const chunkX = Math.floor(tileX / CLIENT_DETAIL_CHUNK_TILES);
    const chunkY = Math.floor(tileY / CLIENT_DETAIL_CHUNK_TILES);
    const localTileX = tileX - chunkX * CLIENT_DETAIL_CHUNK_TILES;
    const localTileY = tileY - chunkY * CLIENT_DETAIL_CHUNK_TILES;
    return {
      sourceLayer,
      sourceZoneId: String(layer.sourceZoneId ?? ''),
      uv0: [uvX, uvY],
      zoneTileX,
      zoneTileY,
      chunkX,
      chunkY,
      rowIndex: chunkX + chunkY * 10,
      localTileX,
      localTileY,
      localTileFractionX: zoneTileX - tileX,
      localTileFractionY: zoneTileY - tileY,
      macroX: chunkX * 8 + (localTileX >> 3),
      macroY: chunkY * 8 + (localTileY >> 3),
      uv1: [
        (localTileX + zoneTileX - tileX) / 8,
        (localTileY + zoneTileY - tileY) / 8,
      ],
    };
  }
  return null;
}

export function inspectClientDetailDds(buffer) {
  if (!(buffer instanceof ArrayBuffer) && !ArrayBuffer.isView(buffer)) {
    throw new TypeError('DDS 内容必须是 ArrayBuffer 或 TypedArray');
  }
  const bytes = buffer instanceof ArrayBuffer
    ? new Uint8Array(buffer)
    : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (bytes.byteLength < 128) {
    throw new Error('DDS 文件头被截断');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic !== 'DDS ') throw new Error('DDS 魔数无效');
  const headerBytes = view.getUint32(4, true);
  const height = view.getUint32(12, true);
  const width = view.getUint32(16, true);
  const mipMapCount = Math.max(1, view.getUint32(28, true));
  const pixelFormatBytes = view.getUint32(76, true);
  const pixelFlags = view.getUint32(80, true);
  const fourCC = String.fromCharCode(...bytes.subarray(84, 88));
  if (
    headerBytes !== 124
    || pixelFormatBytes !== 32
    || (pixelFlags & 0x4) === 0
    || !['DXT1', 'DXT5'].includes(fourCC)
    || width < 1
    || height < 1
  ) {
    throw new Error('DDS 头部格式不受支持');
  }
  const blockBytes = fourCC === 'DXT1' ? 8 : 16;
  const levels = [];
  let offset = 128;
  for (let level = 0; level < mipMapCount; level += 1) {
    const levelWidth = Math.max(1, width >> level);
    const levelHeight = Math.max(1, height >> level);
    const bytesAtLevel = Math.ceil(levelWidth / 4)
      * Math.ceil(levelHeight / 4)
      * blockBytes;
    levels.push({
      level,
      width: levelWidth,
      height: levelHeight,
      offset,
      bytes: bytesAtLevel,
    });
    offset += bytesAtLevel;
  }
  if (offset !== bytes.byteLength) {
    throw new Error(`DDS 数据长度不符：${bytes.byteLength}，应为 ${offset}`);
  }
  return {
    bytes,
    width,
    height,
    mipMapCount,
    fourCC,
    blockBytes,
    levels,
  };
}

export function buildCompressedTextureArrayPayload(assetBuffers) {
  const inputs = Array.isArray(assetBuffers) ? assetBuffers : [];
  if (inputs.length === 0) {
    throw new Error('压缩纹理数组至少需要一个 DDS 图层');
  }
  const inspected = inputs.map((entry) => inspectClientDetailDds(entry));
  const first = inspected[0];
  for (const item of inspected) {
    if (
      item.width !== first.width
      || item.height !== first.height
      || item.mipMapCount !== first.mipMapCount
      || item.fourCC !== first.fourCC
    ) {
      throw new Error('压缩纹理数组各图层的尺寸、mip 或 DDS 格式不一致');
    }
  }
  const levels = first.levels.map((descriptor, level) => {
    const layerBytes = descriptor.bytes;
    const data = new Uint8Array(layerBytes * inspected.length);
    inspected.forEach((item, layerIndex) => {
      const source = item.levels[level];
      data.set(
        item.bytes.subarray(source.offset, source.offset + source.bytes),
        layerIndex * layerBytes,
      );
    });
    return {
      ...descriptor,
      data,
    };
  });
  return {
    width: first.width,
    height: first.height,
    mipMapCount: first.mipMapCount,
    fourCC: first.fourCC,
    layerCount: inspected.length,
    levels,
  };
}
