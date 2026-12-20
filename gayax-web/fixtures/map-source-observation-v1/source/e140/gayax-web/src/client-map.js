import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildCanonicalClientWorldBaseMaps,
} from './client-map-placement.js';
import { GAYAX_ZONES } from './game-data.js';
import {
  buildZoneIdentity,
  getZoneAuthorityModel,
} from './map-zone-authority.js';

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

let cachedCanonicalWorldBaseMaps = null;

function canonicalWorldBaseMaps() {
  if (!cachedCanonicalWorldBaseMaps) {
    cachedCanonicalWorldBaseMaps = buildCanonicalClientWorldBaseMaps(
      GAYAX_ZONES,
      GAYAX_CLIENT_MAP.maps ?? [],
    );
  }
  return cachedCanonicalWorldBaseMaps;
}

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

function clonePublicBaseMapLayer(layer) {
  return {
    ...layer,
    bounds: layer?.bounds ? { ...layer.bounds } : layer?.bounds,
    localRect: layer?.localRect ? { ...layer.localRect } : layer?.localRect,
    worldRect: layer?.worldRect ? { ...layer.worldRect } : layer?.worldRect,
    file: layer?.file ? { ...layer.file } : layer?.file,
    tob: layer?.tob ? { ...layer.tob } : layer?.tob,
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
  const canonicalWorlds = canonicalWorldBaseMaps();
  const publicCanonicalWorlds = canonicalWorlds.map(publicWorldBaseMap);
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
    canonicalWorldBaseMaps: publicCanonicalWorlds,
    canonicalSummary: {
      worldCount: publicCanonicalWorlds.length,
      worldLayerCount: publicCanonicalWorlds.reduce(
        (sum, world) => sum + world.layers.length,
        0,
      ),
      uniqueSourceMapCount: new Set(
        publicCanonicalWorlds.flatMap((world) => (
          world.layers.map((layer) => layer.sourceZoneId)
        )),
      ).size,
      runtimeStandaloneWorldLayerCount: publicCanonicalWorlds
        .filter((world) => world.kind === 'standalone-base-map')
        .reduce((sum, world) => sum + world.layers.length, 0),
      canonical499LayerCount:
        publicCanonicalWorlds
          .find((world) => world.worldZoneId === '499')
          ?.layers.length ?? 0,
      duplicateWithinWorldCount: publicCanonicalWorlds.reduce(
        (sum, world) => (
          sum + (world.renderDedup?.duplicateLayerCount ?? 0)
        ),
        0,
      ),
    },
    authority: getZoneAuthorityModel(),
  };
}

function canonicalCompositionForZone(zoneId, rawWorldZoneId) {
  const canonicalWorlds = canonicalWorldBaseMaps();
  if (zoneId === '499') {
    const world = canonicalWorlds.find((entry) => entry.worldZoneId === '499');
    if (!world) return null;
    return {
      canonicalBaseMapLayers: world.layers.map(publicBaseMapLayer),
      canonicalBaseMapCoverage: { ...world.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: ['499', '410'],
        rawRendererLayerCount:
          (GAYAX_CLIENT_MAP.worldBaseMaps ?? [])
            .find((entry) => entry.worldZoneId === '499')
            ?.layers.length ?? 0,
        canonicalLayerCount: world.layers.length,
        rendererActivated: false,
        activationState: 'deferred-renderer-cutover',
        activationOwner: 'E123',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: ['410'],
        standalone410WorldPreserved: true,
      },
    };
  }
  if (zoneId === '410') {
    const world = canonicalWorlds.find((entry) => entry.worldZoneId === '410');
    if (!world) return null;
    return {
      canonicalBaseMapLayers: world.layers.map(publicBaseMapLayer),
      canonicalBaseMapCoverage: { ...world.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: ['410', '499'],
        rawRendererLayerCount: 1,
        canonicalLayerCount: world.layers.length,
        rendererActivated: true,
        activationState: 'playable-standalone',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: ['410'],
        standalone410WorldPreserved: true,
      },
    };
  }
  const parentWorld = rawWorldZoneId
    ? canonicalWorlds.find((entry) => entry.worldZoneId === rawWorldZoneId)
    : null;
  if (parentWorld) {
    const layer = parentWorld.layers.find(
      (candidate) => candidate.sourceZoneId === zoneId,
    );
    return {
      canonicalBaseMapLayers: layer ? [publicBaseMapLayer(layer)] : [],
      canonicalBaseMapCoverage: { ...parentWorld.coverage },
      baseMapRenderAuthority: {
        canonicalWorldZoneIds: [parentWorld.worldZoneId],
        rawRendererLayerCount: layer ? 1 : 0,
        canonicalLayerCount: layer ? 1 : 0,
        rendererActivated: true,
        activationState: 'legacy-compatible',
        withinWorldDedupeBy: 'sourceZoneId',
        sharedSourceZoneIds: [],
        standalone410WorldPreserved: true,
      },
    };
  }
  return null;
}

function compactZoneIdentity(authority) {
  if (!authority) return null;
  return {
    zoneId: authority.zoneId,
    parentZoneId: authority.parentZoneId,
    regionZoneId: authority.regionZoneId,
    runtimeZoneId: authority.runtimeZoneId,
    parentDisplayName: authority.parentDisplayName,
    regionDisplayName: authority.regionDisplayName,
    displayName: authority.displayName,
  };
}

function buildBaseMapRuntime({
  zoneId,
  rawLayers,
  rawCoverage,
  rawMappingBasis,
  canonical,
  authority,
}) {
  const canonicalRuntime = zoneId === '499'
    && Array.isArray(canonical?.canonicalBaseMapLayers);
  const selectedLayers = canonicalRuntime
    ? canonical.canonicalBaseMapLayers
    : rawLayers;
  const selectedCoverage = canonicalRuntime
    ? canonical.canonicalBaseMapCoverage
    : rawCoverage;
  const layers = selectedLayers.map(clonePublicBaseMapLayer);
  const composition = canonicalRuntime
    ? 'canonical'
    : zoneId === '410' && layers.length > 0
      ? 'standalone'
      : layers.length > 0
        ? 'legacy'
        : 'none';
  const activationState = composition === 'canonical'
    ? 'canonical-runtime-active'
    : composition === 'standalone'
      ? 'playable-standalone'
      : composition === 'legacy'
        ? 'legacy-compatible'
        : 'no-base-map';
  return {
    schema: 1,
    sourceField: canonicalRuntime
      ? 'canonicalBaseMapLayers'
      : 'baseMapLayers',
    composition,
    activationState,
    rendererActivated: layers.length > 0,
    mappingBasis:
      layers.find((layer) => layer?.mappingBasis)?.mappingBasis
      ?? rawMappingBasis
      ?? null,
    layers,
    coverage: selectedCoverage ? { ...selectedCoverage } : null,
    identity: compactZoneIdentity(authority),
  };
}

export function clientMapSummary(zoneId) {
  const id = String(zoneId);
  const authority = buildZoneIdentity(id);
  const worldBaseMap = (GAYAX_CLIENT_MAP.worldBaseMaps ?? []).find(
    (entry) => entry.worldZoneId === id,
  );
  const map = GAYAX_CLIENT_MAP.maps.find((candidate) => candidate.id === id);
  if (map) {
    const layer = worldBaseMap?.layers.find(
      (candidate) => candidate.sourceZoneId === id,
    );
    const layers = layer ? [publicBaseMapLayer(layer)] : [];
    const coverage = worldBaseMap?.coverage ?? null;
    const canonical = canonicalCompositionForZone(
      id,
      worldBaseMap?.worldZoneId ?? id,
    );
    return {
      status: 'raw-base-map',
      worldZoneId: worldBaseMap?.worldZoneId ?? id,
      baseMapLayers: layers,
      baseMapCoverage: coverage,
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
      ...(canonical ?? {}),
      baseMapRuntime: buildBaseMapRuntime({
        zoneId: id,
        rawLayers: layers,
        rawCoverage: coverage,
        rawMappingBasis:
          worldBaseMap?.mappingBasis
          ?? map.presentation?.pixelMappingStatus
          ?? null,
        canonical,
        authority,
      }),
      authority,
    };
  }

  if (worldBaseMap) {
    const layers = worldBaseMap.layers.map(publicBaseMapLayer);
    const canonical = canonicalCompositionForZone(
      id,
      worldBaseMap.worldZoneId,
    );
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
      ...(canonical ?? {}),
      baseMapRuntime: buildBaseMapRuntime({
        zoneId: id,
        rawLayers: layers,
        rawCoverage: worldBaseMap.coverage,
        rawMappingBasis: worldBaseMap.mappingBasis ?? null,
        canonical,
        authority,
      }),
      authority,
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
    canonicalBaseMapLayers: [],
    canonicalBaseMapCoverage: null,
    baseMapRenderAuthority: {
      canonicalWorldZoneIds: [],
      rawRendererLayerCount: 0,
      canonicalLayerCount: 0,
      rendererActivated: false,
      activationState: 'no-base-map',
      withinWorldDedupeBy: 'sourceZoneId',
      sharedSourceZoneIds: [],
      standalone410WorldPreserved: true,
    },
    baseMapRuntime: buildBaseMapRuntime({
      zoneId: id,
      rawLayers: [],
      rawCoverage: null,
      rawMappingBasis: null,
      canonical: null,
      authority,
    }),
    authority,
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
