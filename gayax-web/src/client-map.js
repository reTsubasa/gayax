import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
const assetRoot = path.resolve(projectRoot, 'imports', 'gayax-client', 'map');

export const GAYAX_CLIENT_MAP = fs.existsSync(metadataPath)
  ? JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
  : {
      schema: 1,
      format: {},
      evidence: {},
      summary: {},
      packages: {},
      tobZones: [],
      maps: [],
    };

function publicMap(map) {
  const worldPlacement = (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).find(
    (entry) => entry.layers.some((layer) => layer.sourceZoneId === map.id),
  );
  const layer = worldPlacement?.layers.find(
    (candidate) => candidate.sourceZoneId === map.id,
  );
  return {
    ...map,
    worldZoneId: worldPlacement?.worldZoneId ?? map.id,
    worldPlacement: layer ?? null,
    basePng: {
      ...map.basePng,
      assetUrl: `/api/client-map/assets/base${map.id}.png`,
    },
    baseDds: {
      ...map.baseDds,
      assetUrl: `/api/client-map/assets/base${map.id}.dds`,
    },
  };
}

function publicBaseMapLayer(layer) {
  return {
    ...layer,
    assetUrl: `/api/client-map/assets/base${layer.sourceZoneId}.png`,
  };
}

function publicWorldBaseMap(entry) {
  return {
    ...entry,
    layers: entry.layers.map(publicBaseMapLayer),
  };
}

function knownLayoutRecordCount(typeCounts) {
  const knownTypes = new Set(GAYAX_CLIENT_MAP.format?.tobKnownObjectTypes || []);
  return Object.entries(typeCounts || {}).reduce(
    (sum, [type, count]) => sum + (knownTypes.has(Number(type)) ? count : 0),
    0,
  );
}

export function getClientMapOverview() {
  return {
    schema: GAYAX_CLIENT_MAP.schema,
    format: GAYAX_CLIENT_MAP.format,
    evidence: GAYAX_CLIENT_MAP.evidence,
    summary: GAYAX_CLIENT_MAP.summary,
    packages: {
      info: GAYAX_CLIENT_MAP.packages.info,
      mapPng: GAYAX_CLIENT_MAP.packages.mapPng,
      mapDds: GAYAX_CLIENT_MAP.packages.mapDds,
    },
    tobZones: GAYAX_CLIENT_MAP.tobZones.map((zone) => ({ ...zone })),
    maps: GAYAX_CLIENT_MAP.maps.map(publicMap),
    worldBaseMaps: (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).map(publicWorldBaseMap),
  };
}

export function clientMapSummary(zoneId) {
  const id = String(zoneId);
  const worldBaseMap = (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).find(
    (entry) => entry.worldZoneId === id,
  );
  const map = GAYAX_CLIENT_MAP.maps.find((candidate) => candidate.id === id);
  if (map) {
    const layer = worldBaseMap?.layers.find(
      (candidate) => candidate.sourceZoneId === id,
    );
    return {
      status: 'raw-base-map',
      worldZoneId: worldBaseMap?.worldZoneId ?? id,
      baseMapLayers: layer ? [publicBaseMapLayer(layer)] : [],
      baseMapCoverage: worldBaseMap?.coverage ?? null,
      baseMapPresentation: worldBaseMap
        ? {
            kind: worldBaseMap.kind,
            policy: worldBaseMap.policy,
            mappingBasis: worldBaseMap.mappingBasis,
            evidence: worldBaseMap.evidence,
          }
        : null,
      basePng: {
        entryName: map.basePng.entryName,
        file: map.basePng.file,
        header: map.basePng.header,
        assetUrl: `/api/client-map/assets/base${map.id}.png`,
      },
      baseDds: {
        entryName: map.baseDds.entryName,
        file: map.baseDds.file,
        header: map.baseDds.header,
        assetUrl: `/api/client-map/assets/base${map.id}.dds`,
      },
      tob: map.tob
        ? {
            entryName: map.tob.entryName,
            file: map.tob.file,
            recordCount: map.tob.recordCount,
            typeCounts: map.tob.typeCounts,
            knownLayoutRecordCount: knownLayoutRecordCount(map.tob.typeCounts),
            unresolvedLayoutRecordCount:
              map.tob.recordCount - knownLayoutRecordCount(map.tob.typeCounts),
            overlayApplied: false,
          }
        : null,
      ddsLayers: map.ddsLayers,
      presentation: map.presentation,
    };
  }

  if (worldBaseMap) {
    const layers = worldBaseMap.layers.map(publicBaseMapLayer);
    return {
      status: 'base-map-mosaic',
      worldZoneId: worldBaseMap.worldZoneId,
      baseMapLayers: layers,
      baseMapCoverage: worldBaseMap.coverage,
      baseMapPresentation: {
        kind: worldBaseMap.kind,
        policy: worldBaseMap.policy,
        mappingBasis: worldBaseMap.mappingBasis,
        evidence: worldBaseMap.evidence,
      },
      basePng: null,
      baseDds: null,
      tob: null,
      ddsLayers: null,
      presentation: {
        mode: 'original-base-map-mosaic',
        baseMapDisplayed: true,
        decalComposited: false,
        lightingComposited: false,
        tobOverlayApplied: false,
        pixelMappingStatus: worldBaseMap.mappingBasis,
        pixelMapping: {
          policy: worldBaseMap.policy,
          basis: worldBaseMap.mappingBasis,
          evidence: worldBaseMap.evidence,
        },
        note:
          '按旧子区全局 bounds 的 Y-down 坐标拼入现代大区；仅在原版底图覆盖区域绘制，'
          + '未覆盖区域保留地形回退，不伪造底图。',
      },
    };
  }

  const tobZone = GAYAX_CLIENT_MAP.tobZones.find((zone) => zone.zoneId === id);
  if (!tobZone) return null;
  return {
    status: 'tob-only',
    worldZoneId: null,
    baseMapLayers: [],
    baseMapCoverage: null,
    baseMapPresentation: null,
    basePng: null,
    baseDds: null,
    tob: {
      entryName: tobZone.entryName,
      file: {
        path: tobZone.output,
        bytes: tobZone.bytes,
        sha256: tobZone.sha256,
      },
      recordCount: tobZone.recordCount,
      typeCounts: tobZone.typeCounts,
      knownLayoutRecordCount: knownLayoutRecordCount(tobZone.typeCounts),
      unresolvedLayoutRecordCount:
        tobZone.recordCount - knownLayoutRecordCount(tobZone.typeCounts),
      overlayApplied: false,
    },
    ddsLayers: null,
    presentation: {
      mode: 'tob-only',
      baseMapDisplayed: false,
      tobOverlayApplied: false,
      pixelMappingStatus: 'not-applicable',
    },
  };
}

export function getClientMapAsset(assetName) {
  const match = /^base(\d{3})\.(png|dds)$/.exec(String(assetName ?? ''));
  if (!match) return null;
  const map = GAYAX_CLIENT_MAP.maps.find((candidate) => candidate.id === match[1]);
  if (!map) return null;
  const asset = match[2] === 'png' ? map.basePng : map.baseDds;
  const filePath = path.resolve(projectRoot, asset.file.path);
  if (!filePath.startsWith(`${assetRoot}${path.sep}`)) return null;
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  return {
    filePath,
    bytes: fs.statSync(filePath).size,
    contentType: match[2] === 'png' ? 'image/png' : 'image/vnd-ms.dds',
  };
}
