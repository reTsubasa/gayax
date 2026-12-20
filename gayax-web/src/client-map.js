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

export const BASE_MAP_TEXTURE_AUTHORITY_SCHEMA =
  'gayax-base-map-texture-authority-v1';
export const BASE_MAP_RUNTIME_AUTHORITY_SCHEMA =
  'gayax-base-map-runtime-authority-v1';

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
  const pngAssetUrl = `/api/client-map/assets/base${layer.sourceZoneId}.png`;
  const ddsAssetUrl = `/api/client-map/assets/base${layer.sourceZoneId}.dds`;
  return {
    ...layer,
    assetUrl: pngAssetUrl,
    pngAssetUrl,
    ddsAssetUrl,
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

function buildBaseMapRuntimeAuthority(zoneId, runtime, historicalAuthority) {
  const compositionPolicy = runtime.composition === 'canonical'
    ? 'web-combined-parent-composition-policy'
    : runtime.composition === 'standalone'
      ? 'standalone-runtime-composition-policy'
      : runtime.composition === 'legacy'
        ? 'legacy-runtime-composition-policy'
        : 'no-base-map-policy';
  const is499 = zoneId === '499';
  return {
    schema: BASE_MAP_RUNTIME_AUTHORITY_SCHEMA,
    workItem: 'RF-W073',
    authoritativeForRuntime: true,
    runtimeTruthField: 'baseMapRuntime',
    legacyHistoricalField: 'baseMapRenderAuthority',
    zoneId: runtime.identity?.runtimeZoneId ?? zoneId,
    parentZoneId: runtime.identity?.parentZoneId ?? null,
    regionZoneId: runtime.identity?.regionZoneId ?? null,
    sourceField: runtime.sourceField,
    composition: runtime.composition,
    activationState: runtime.activationState,
    rendererActivated: runtime.rendererActivated,
    layerCount: runtime.layers.length,
    layerSourceZoneIds: runtime.layers.map((layer) => layer.sourceZoneId),
    coverage: runtime.coverage ? { ...runtime.coverage } : null,
    compositionPolicy,
    originalParentGroupProof: runtime.composition === 'canonical' ? false : null,
    historicalProvenance: historicalAuthority
      ? {
          field: 'baseMapRenderAuthority',
          rawRendererLayerCount:
            historicalAuthority.rawRendererLayerCount ?? null,
          canonicalLayerCount:
            historicalAuthority.canonicalLayerCount ?? null,
          rendererActivated:
            historicalAuthority.rendererActivated ?? null,
          activationState:
            historicalAuthority.activationState ?? null,
          historicalOnly: true,
        }
      : null,
    metadataMigration: is499
      ? {
          workItem: 'RF-W073',
          residualId: 'E140-R03',
          legacyResidualId: 'RF-W016-U03',
          status: 'runtime-authority-aligned',
          historicalFieldsPreserved: true,
          originalParentGroupProofStillOpen: true,
        }
      : null,
    openResidualIds: is499
      ? [
          'E140-R01',
          'E140-R02',
          'E140-R05',
          'E183-R03',
          'E183-R10',
        ]
      : [],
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

function originalBaseMapTextureEvidence() {
  return {
    configPath: 'gayax.ini',
    configSha256:
      '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    config: {
      fileName: 'gayax.ini',
      bytes: 4371,
      sha256:
        '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
      defaults: {
        textureQuality: 0,
        mipMapping: true,
        textureCompression: true,
        useResource: true,
        terrainLayer: 5,
      },
    },
    clientBinary: {
      path: 'gayax.bin',
      bytes: 4337664,
      sha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
    gate: {
      symbol: 'DAT_00806a19',
      expression: 'TextureCompression && DAT_00818938',
      configTextureCompression: {
        address: '0x568409',
        fieldOffset: '0x60',
      },
      dxt1Capability: {
        fourCC: 'DXT1',
        fourCCOpcode: '0x31545844',
        detectionAddress: '0x4185ba',
        storeAddress: '0x4185d2',
        field: 'DAT_00818938',
      },
      gateWriteAddresses: ['0x568422', '0x56842a'],
      selectorFunction: 'FUN_0057fd30',
      selectorReadAddresses: [
        '0x57fdc5',
        '0x58023f',
        '0x5809d5',
        '0x580bb7',
      ],
      ddsLoader: 'FUN_0057ead0',
      pngLoader: 'FUN_0057e7f0',
      trueBranch: 'dds',
      falseBranch: 'png',
      ddsFailureFallback: 'none',
    },
    useResource: {
      configField: 'UseResource',
      configOffset: '0x2c',
      readAddress: '0x5056af',
      writeAddress: '0x5056dd',
      symbol: 'DAT_007fd80c',
      controlsCodecSelection: false,
      falseSource: 'Data/zone/map',
      trueSource: '/textures/zone/map',
      independentOfTextureCompression: true,
    },
  };
}

function buildBaseMapTextureAuthority(zoneId, runtime) {
  const compositionPolicy = zoneId === '499'
    ? 'web-combined-parent-composition-policy'
    : runtime.composition === 'standalone'
      ? 'standalone-runtime-composition-policy'
      : runtime.composition === 'legacy'
        ? 'legacy-runtime-composition-policy'
        : 'no-base-map-policy';
  const combined499 = zoneId === '499';
  return {
    schema: BASE_MAP_TEXTURE_AUTHORITY_SCHEMA,
    workItem: 'RF-W033',
    policy: 'original-device-gated-codec',
    original: originalBaseMapTextureEvidence(),
    webRuntime: {
      textureCompressionEnabled: true,
      codecOrder: ['dds', 'png'],
      ddsGate: [
        'textureCompressionEnabled',
        's3tcSupported',
        'compressedTextureArraySupported',
      ],
      capabilityFallbackToPng: true,
      ddsFailureFallback: 'none',
      useResource: true,
      useResourceControlsCodec: false,
      assetTransfer: 'local-http-archive',
      mipMapping: {
        configEnabled: true,
        ddsUsesFileMipChain: true,
        pngUsesGenerateMipmap: true,
      },
    },
    composition: {
      worldZoneId: runtime.identity?.runtimeZoneId ?? zoneId,
      runtimeComposition: runtime.composition,
      runtimeActivationState: runtime.activationState,
      policy: compositionPolicy,
      originalParentGroupProof: false,
      note: combined499
        ? '499 canonical 11 层是当前 Web combined-parent 组合政策；不是原版父组关系证明。'
        : '该 Zone 按当前运行态组合政策加载；不据此宣称原版父组关系证明。',
    },
    zones: runtime.layers.map((layer) => {
      const map = GAYAX_CLIENT_MAP.maps.find(
        (candidate) => candidate.id === layer.sourceZoneId,
      );
      const png = map?.basePng;
      const dds = map?.baseDds;
      return {
        sourceZoneId: layer.sourceZoneId,
        assetUrl: layer.assetUrl,
        pngAssetUrl: layer.pngAssetUrl,
        ddsAssetUrl: layer.ddsAssetUrl,
        png: png?.file
          ? {
              bytes: png.file.bytes,
              sha256: png.file.sha256,
              width: png.header?.width ?? null,
              height: png.header?.height ?? null,
            }
          : null,
        dds: dds?.file
          ? {
              bytes: dds.file.bytes,
              sha256: dds.file.sha256,
              width: dds.header?.width ?? null,
              height: dds.header?.height ?? null,
              mipMapCount: dds.header?.mipMapCount ?? null,
              fourCC: dds.header?.fourCC ?? null,
            }
          : null,
      };
    }),
    historicalFields: {
      preserveBaseMapRenderAuthority: true,
      preservedBaseMapRenderAuthorityField: 'baseMapRenderAuthority',
      runtimeTruthField: 'baseMapRuntime',
      authoritativeRuntimeField: 'baseMapRuntimeAuthority',
      migrationWorkItem: 'RF-W073',
      preservedLegacyFields: [
        'baseMapRenderAuthority',
        'canonicalBaseMapLayers',
        'baseMapLayers',
      ],
      w016References: ['RF-W016-U03', 'RF-W016-U06'],
      note:
        'baseMapRenderAuthority 与 W016 字段保留为历史记录，不作为当前运行态选择真值；'
        + '当前运行态由 baseMapRuntime 与 baseMapRuntimeAuthority 驱动。',
    },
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
    const baseMapRuntime = buildBaseMapRuntime({
      zoneId: id,
      rawLayers: layers,
      rawCoverage: coverage,
      rawMappingBasis:
        worldBaseMap?.mappingBasis
        ?? map.presentation?.pixelMappingStatus
        ?? null,
      canonical,
      authority,
    });
    const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
      id,
      baseMapRuntime,
      canonical?.baseMapRenderAuthority ?? null,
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
      baseMapRuntime,
      baseMapRuntimeAuthority,
      baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
      authority,
    };
  }

  if (worldBaseMap) {
    const layers = worldBaseMap.layers.map(publicBaseMapLayer);
    const canonical = canonicalCompositionForZone(
      id,
      worldBaseMap.worldZoneId,
    );
    const baseMapRuntime = buildBaseMapRuntime({
      zoneId: id,
      rawLayers: layers,
      rawCoverage: worldBaseMap.coverage,
      rawMappingBasis: worldBaseMap.mappingBasis ?? null,
      canonical,
      authority,
    });
    const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
      id,
      baseMapRuntime,
      canonical?.baseMapRenderAuthority ?? null,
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
      baseMapRuntime,
      baseMapRuntimeAuthority,
      baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
      authority,
    };
  }

  const tobZone = GAYAX_CLIENT_MAP.tobZones.find((zone) => zone.zoneId === id);
  if (!tobZone) return null;
  const baseMapRuntime = buildBaseMapRuntime({
    zoneId: id,
    rawLayers: [],
    rawCoverage: null,
    rawMappingBasis: null,
    canonical: null,
    authority,
  });
  const baseMapRuntimeAuthority = buildBaseMapRuntimeAuthority(
    id,
    baseMapRuntime,
    null,
  );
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
    baseMapRuntime,
    baseMapRuntimeAuthority,
    baseMapTextureAuthority: buildBaseMapTextureAuthority(id, baseMapRuntime),
    authority,
  };
}

export function getBaseMapTextureAuthority(zoneId) {
  return clientMapSummary(zoneId)?.baseMapTextureAuthority ?? null;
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
