import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const metadataPath = path.join(
  projectRoot,
  'imports',
  'gayax-client-detail.json',
);
const archiveRoot = path.resolve(
  projectRoot,
  'imports',
  'gayax-client',
  'detail',
);

export const GAYAX_CLIENT_DETAIL = fs.existsSync(metadataPath)
  ? JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
  : {
      schema: 1,
      format: {},
      evidence: {},
      summary: {},
      inventory: {
        detailTextures: [],
        decalTextures: [],
        lightingTextures: [],
      },
      zones: [],
    };

const zonesById = new Map(
  (GAYAX_CLIENT_DETAIL.zones ?? []).map((zone) => [
    String(zone.zoneId),
    zone,
  ]),
);
const detailTexturesById = new Map(
  (GAYAX_CLIENT_DETAIL.inventory?.detailTextures ?? []).map((texture) => [
    String(texture.id),
    texture,
  ]),
);
const decalTexturesByKey = new Map(
  (GAYAX_CLIENT_DETAIL.inventory?.decalTextures ?? []).map((texture) => [
    `${texture.zoneId}_${texture.channel}`,
    texture,
  ]),
);
const lightingTexturesByZoneId = new Map(
  (GAYAX_CLIENT_DETAIL.inventory?.lightingTextures ?? []).map((texture) => [
    String(texture.zoneId),
    texture,
  ]),
);

function normalizedRect(rawRect) {
  if (!rawRect || typeof rawRect !== 'object') return null;
  const rect = {
    minX: Number(rawRect.minX),
    minY: Number(rawRect.minY),
    maxX: Number(rawRect.maxX),
    maxY: Number(rawRect.maxY),
  };
  if (
    Object.values(rect).some((value) => !Number.isFinite(value))
    || rect.maxX <= rect.minX
    || rect.maxY <= rect.minY
  ) {
    return null;
  }
  return {
    ...rect,
    width: rect.maxX - rect.minX,
    height: rect.maxY - rect.minY,
  };
}

function hasAnyEnabledMask(layerMasks, layers) {
  return layers.some((layer, channelIndex) => {
    if (Number(layer.detailId) <= 0) return false;
    const mask = String(layerMasks?.[channelIndex] ?? '');
    return /^[0-9a-f]{1,16}$/i.test(mask) && BigInt(`0x${mask}`) !== 0n;
  });
}

function collectZoneRows(zone) {
  const chunks = Array.isArray(zone?.chunks)
    ? [...zone.chunks].sort((left, right) => left.rowIndex - right.rowIndex)
    : [];
  if (chunks.length !== 100) {
    throw new Error(`Zone ${zone?.zoneId ?? '?'} detail 区块数应为 100`);
  }
  const infoRows = [];
  const layerMasks = [];
  const detailIds = new Set();
  const decalChannels = new Set();
  let enabledChunkCount = 0;
  for (let rowIndex = 0; rowIndex < 100; rowIndex += 1) {
    const chunk = chunks[rowIndex];
    if (!chunk || chunk.rowIndex !== rowIndex || chunk.layers?.length !== 4) {
      throw new Error(
        `Zone ${zone.zoneId} detail 行 ${rowIndex} 缺少完整五字段数据`,
      );
    }
    const baseDetailId = Number(chunk.baseDetailId);
    const row = [baseDetailId];
    if (Number.isInteger(baseDetailId) && baseDetailId > 0) {
      detailIds.add(baseDetailId);
    }
    for (const layer of chunk.layers) {
      const detailId = Number(layer.detailId);
      if (!Number.isInteger(detailId) || detailId < 0) {
        throw new Error(
          `Zone ${zone.zoneId} detail 行 ${rowIndex} 的 detailId 无效`,
        );
      }
      row.push(detailId);
      if (detailId > 0) detailIds.add(detailId);
    }
    infoRows.push(row);
    layerMasks.push(
      Array.from(chunk.layerMasks ?? [], (mask) => String(mask)),
    );
    if (hasAnyEnabledMask(chunk.layerMasks, chunk.layers)) {
      enabledChunkCount += 1;
      for (let channelIndex = 0; channelIndex < 4; channelIndex += 1) {
        const key = `${zone.zoneId}_${channelIndex + 1}`;
        if (decalTexturesByKey.has(key)) decalChannels.add(key);
      }
    }
  }
  return {
    infoRows,
    layerMasks,
    detailIds: [...detailIds].sort((left, right) => left - right),
    decalKeys: [...decalChannels].sort(),
    enabledChunkCount,
  };
}

export function clientDetailWorldLayout(baseMapLayers) {
  const inputLayers = Array.isArray(baseMapLayers) ? baseMapLayers : [];
  const layers = [];
  const detailTextureIdSet = new Set();
  const decalKeySet = new Set();
  const lightingZoneIdSet = new Set();
  let enabledChunkCount = 0;
  for (const raw of inputLayers) {
    if (layers.length >= 12) break;
    const sourceZoneId = String(raw?.sourceZoneId ?? '').trim();
    const rect = normalizedRect(raw?.worldRect);
    if (!/^\d{3}$/.test(sourceZoneId) || !rect) continue;
    const zone = zonesById.get(sourceZoneId) ?? null;
    const collected = zone
      ? collectZoneRows(zone)
      : {
          infoRows: Array.from({ length: 100 }, () => [0, 0, 0, 0, 0]),
          layerMasks: Array.from({ length: 100 }, () => [
            '0000000000000000',
            '0000000000000000',
            '0000000000000000',
            '0000000000000000',
          ]),
          detailIds: [],
          decalKeys: [],
          enabledChunkCount: 0,
        };
    layers.push({
      layerIndex: layers.length,
      sourceZoneId,
      rect,
      archiveReady: Boolean(zone),
      infoRows: collected.infoRows,
      layerMasks: collected.layerMasks,
      enabledChunkCount: collected.enabledChunkCount,
      lightingAvailable: lightingTexturesByZoneId.has(sourceZoneId),
    });
    for (const id of collected.detailIds) detailTextureIdSet.add(id);
    for (const key of collected.decalKeys) decalKeySet.add(key);
    if (lightingTexturesByZoneId.has(sourceZoneId)) {
      lightingZoneIdSet.add(sourceZoneId);
    }
    enabledChunkCount += collected.enabledChunkCount;
  }
  const detailTextureIds = [...detailTextureIdSet]
    .sort((left, right) => left - right);
  const decalKeys = [...decalKeySet].sort();
  const lightingZoneIds = [...lightingZoneIdSet].sort();
  return {
    schema: 1,
    status: layers.length > 0 ? 'runtime-ready' : 'unavailable',
    evidenceLevel:
      GAYAX_CLIENT_DETAIL.format?.materials?.candidateComposite?.evidenceLevel
      ?? 'B-inferred-runtime-candidate',
    composite:
      GAYAX_CLIENT_DETAIL.format?.materials?.candidateComposite ?? null,
    uv: GAYAX_CLIENT_DETAIL.format?.uv ?? null,
    layers,
    detailTextureIds,
    decalKeys,
    lightingZoneIds,
    stats: {
      layerCount: layers.length,
      archivedLayerCount: layers.filter((layer) => layer.archiveReady).length,
      enabledChunkCount,
      detailTextureCount: detailTextureIds.length,
      decalTextureCount: decalKeys.length,
      lightingTextureCount: lightingZoneIds.length,
    },
    routes: {
      detail:
        '/api/client-detail/assets/detail/{id}.dds',
      decal:
        '/api/client-detail/assets/decal/{zone}_{channel}.dds',
      lighting:
        '/api/client-detail/assets/lg/lg{zone}.dds',
    },
  };
}

export function summarizeClientDetailLayout(layout) {
  if (!layout) return null;
  return {
    schema: layout.schema,
    status: layout.status,
    evidenceLevel: layout.evidenceLevel,
    stats: { ...layout.stats },
    lightingZoneIds: [...(layout.lightingZoneIds ?? [])],
    layers: layout.layers.map((layer) => ({
      layerIndex: layer.layerIndex,
      sourceZoneId: layer.sourceZoneId,
      rect: { ...layer.rect },
      archiveReady: layer.archiveReady,
      enabledChunkCount: layer.enabledChunkCount,
      lightingAvailable: layer.lightingAvailable === true,
    })),
    routes: { ...layout.routes },
  };
}

export function getClientDetailOverview() {
  return {
    schema: GAYAX_CLIENT_DETAIL.schema,
    format: GAYAX_CLIENT_DETAIL.format,
    evidence: GAYAX_CLIENT_DETAIL.evidence,
    summary: GAYAX_CLIENT_DETAIL.summary,
    inventory: {
      detailTextures: {
        count: GAYAX_CLIENT_DETAIL.inventory?.detailTextures?.length ?? 0,
        ids: (GAYAX_CLIENT_DETAIL.inventory?.detailTextures ?? []).map(
          (texture) => texture.id,
        ),
      },
      decalTextures: {
        count: GAYAX_CLIENT_DETAIL.inventory?.decalTextures?.length ?? 0,
        keys: (GAYAX_CLIENT_DETAIL.inventory?.decalTextures ?? []).map(
          (texture) => `${texture.zoneId}_${texture.channel}`,
        ),
      },
      lightingTextures: {
        count: GAYAX_CLIENT_DETAIL.inventory?.lightingTextures?.length ?? 0,
        zoneIds: (GAYAX_CLIENT_DETAIL.inventory?.lightingTextures ?? []).map(
          (texture) => String(texture.zoneId),
        ),
      },
    },
    zones: (GAYAX_CLIENT_DETAIL.zones ?? []).map((zone) => ({
      zoneId: zone.zoneId,
      name: zone.name,
      chunkCount: zone.chunks?.length ?? 0,
      stats: zone.stats ?? null,
    })),
  };
}

export function getClientDetailAsset(kind, id) {
  let record = null;
  if (kind === 'detail' && /^\d{1,3}$/.test(String(id ?? ''))) {
    record = detailTexturesById.get(String(Number(id))) ?? null;
  } else if (kind === 'decal') {
    const key = String(id ?? '').replace(/^decal/, '');
    if (/^\d{3}_[1-4]$/.test(key)) {
      record = decalTexturesByKey.get(key) ?? null;
    }
  } else if (kind === 'lg') {
    const zoneId = String(id ?? '').replace(/^lg/, '');
    if (/^\d{3}$/.test(zoneId)) {
      record = lightingTexturesByZoneId.get(zoneId) ?? null;
    }
  }
  if (!record) return null;
  const filePath = path.resolve(projectRoot, record.path);
  if (!filePath.startsWith(`${archiveRoot}${path.sep}`)) return null;
  let stats;
  try {
    stats = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stats.isFile()) return null;
  return {
    filePath,
    bytes: stats.size,
    contentType: 'image/vnd-ms.dds',
    id: record.id ?? record.zoneId ?? id,
    sha256: record.sha256 ?? null,
  };
}
