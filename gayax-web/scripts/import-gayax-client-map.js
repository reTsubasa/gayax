#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_TOB_ENV_MATRIX_BYTES,
  CLIENT_TOB_KNOWN_OBJECT_TYPES,
  CLIENT_TOB_RECORD_BYTES,
  parseClientTob,
  parseDdsHeader,
  parsePngHeader,
  summarizeTobTypeCounts,
} from '../src/client-map-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  CLIENT_BASE_MAP_IMAGE_ORIENTATION,
  CLIENT_BASE_MAP_PLACEMENT_BASIS,
  CLIENT_BASE_MAP_PLACEMENT_EVIDENCE,
  CLIENT_BASE_MAP_PLACEMENT_POLICY,
  buildClientWorldBaseMaps,
} from '../src/client-map-placement.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-client-map.manifest.json');
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');
const CLIENT_BINARY_SHA256 = '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a';
const IMPORTED_BASE_ZONE_IDS = null;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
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

function packageInfo(packagePath, buffer, index) {
  return {
    path: packagePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
    entries: index.entries.map((entry) => ({
      name: entry.name,
      size: entry.size,
      offset: entry.offset,
    })),
  };
}

function classifyMapDdsEntries(entries) {
  const baseZoneIds = new Set();
  const decalZoneIds = new Set();
  const lgZoneIds = new Set();
  const decalByZone = new Map();
  const otherEntries = [];
  for (const entry of entries) {
    const base = /^\/base(\d{3})\.dds$/i.exec(entry.name);
    if (base) {
      baseZoneIds.add(base[1]);
      continue;
    }
    const decal = /^\/decal(\d{3})_([1-4])\.dds$/i.exec(entry.name);
    if (decal) {
      decalZoneIds.add(decal[1]);
      decalByZone.set(decal[1], (decalByZone.get(decal[1]) ?? 0) + 1);
      continue;
    }
    const lg = /^\/lg(\d{3})\.dds$/i.exec(entry.name);
    if (lg) {
      lgZoneIds.add(lg[1]);
      continue;
    }
    otherEntries.push(entry.name);
  }
  return {
    baseZoneIds: [...baseZoneIds].sort(numericSort),
    decalZoneIds: [...decalZoneIds].sort(numericSort),
    lgZoneIds: [...lgZoneIds].sort(numericSort),
    decalCountsByZone: Object.fromEntries(
      [...decalByZone.entries()].sort(([left], [right]) => numericSort(left, right)),
    ),
    otherEntries,
    counts: {
      base: entries.filter((entry) => /^\/base\d{3}\.dds$/i.test(entry.name)).length,
      decal: entries.filter((entry) => /^\/decal\d{3}_[1-4]\.dds$/i.test(entry.name)).length,
      lg: entries.filter((entry) => /^\/lg\d{3}\.dds$/i.test(entry.name)).length,
    },
  };
}

function decodedInputRecord(packagePath, entry, outputPath, decoded) {
  return {
    package: packagePath,
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    size: entry.size,
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeProjectPath(outputPath),
  };
}

function findRequiredEntry(index, entryName, packagePath) {
  const entry = index.entries.find(
    (candidate) => candidate.name.toLowerCase() === entryName.toLowerCase(),
  );
  if (!entry) {
    throw new Error(`${packagePath} 缺少条目 ${entryName}`);
  }
  return entry;
}

export function importClientMaps(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const keyStream = createKeyStream();
  const outputRoot = path.join(projectRoot, 'imports', 'gayax-client', 'map');
  const tobOutputRoot = path.join(outputRoot, 'tob');
  fs.mkdirSync(tobOutputRoot, { recursive: true });

  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
  const playableZoneIds = (content.playableZoneIds || []).map(String).sort(numericSort);
  const playableZoneSet = new Set(playableZoneIds);
  const zoneNameById = new Map(
    (content.zones || []).map((zone) => [String(zone.id), zone.name]),
  );
  const zoneById = new Map(
    (content.zones || []).map((zone) => [String(zone.id), zone]),
  );

  const clientBinaryPath = path.join(clientDir, 'gayax.bin');
  let clientBinary = null;
  if (fs.existsSync(clientBinaryPath)) {
    const binary = fs.readFileSync(clientBinaryPath);
    clientBinary = {
      path: 'gayax.bin',
      bytes: binary.length,
      sha256: sha256(binary),
    };
    if (clientBinary.sha256 !== CLIENT_BINARY_SHA256) {
      throw new Error(
        `gayax.bin SHA-256 不匹配：${clientBinary.sha256}，应为 ${CLIENT_BINARY_SHA256}`,
      );
    }
  }

  const infoRelative = 'Resource/Zone/info.grs';
  const mapPngRelative = 'Resource/Zone/map_png.grs';
  const mapDdsRelative = 'Resource/Zone/map_dds.grs';
  const infoGrs = readGrsFile(path.join(clientDir, infoRelative));
  const mapPngGrs = readGrsFile(path.join(clientDir, mapPngRelative));
  const mapDdsGrs = readGrsFile(path.join(clientDir, mapDdsRelative));
  const inputs = [];

  const tobEntries = infoGrs.index.entries
    .map((entry) => {
      const match = /^\/z(\d{3})\.tob$/i.exec(entry.name);
      return match ? { zoneId: match[1], entry } : null;
    })
    .filter(Boolean)
    .sort((left, right) => numericSort(left.zoneId, right.zoneId));

  let environmentFileCount = 0;
  let totalTobBytes = 0;
  let totalTobRecords = 0;
  const allTobRecords = [];
  const tobZones = [];
  const zone410Records = [];
  for (const { zoneId, entry } of tobEntries) {
    const decoded = decodeGrsResource(
      infoGrs.buffer,
      infoGrs.index,
      entry,
      keyStream,
    );
    const parsed = parseClientTob(decoded);
    const outputPath = path.join(tobOutputRoot, `z${zoneId}.tob`);
    fs.writeFileSync(outputPath, decoded);
    const typeCounts = summarizeTobTypeCounts(parsed.records);
    totalTobBytes += decoded.length;
    totalTobRecords += parsed.records.length;
    allTobRecords.push(...parsed.records);
    if (parsed.kind === 'environment') {
      environmentFileCount += 1;
    }
    if (zoneId === '410') {
      zone410Records.push(...parsed.records);
    }
    const zoneMetadata = {
      zoneId,
      name: zoneNameById.get(zoneId) || null,
      playable: playableZoneSet.has(zoneId),
      entryName: entry.name,
      kind: parsed.kind,
      bytes: decoded.length,
      sha256: sha256(decoded),
      output: relativeProjectPath(outputPath),
      recordCount: parsed.records.length,
      typeCounts,
    };
    if (parsed.kind === 'environment') {
      zoneMetadata.matrixBytes = parsed.matrixBytes;
      zoneMetadata.trailingBytes = parsed.trailingBytes;
    }
    tobZones.push(zoneMetadata);
    inputs.push(decodedInputRecord(infoRelative, entry, outputPath, decoded));
  }

  const mapPngBaseZoneIds = mapPngGrs.index.entries
    .map((entry) => /^\/base(\d{3})\.png$/i.exec(entry.name)?.[1])
    .filter(Boolean)
    .sort(numericSort);
  const mapDdsInventory = classifyMapDdsEntries(mapDdsGrs.index.entries);
  const playableBaseMapZoneIds = mapPngBaseZoneIds.filter(
    (zoneId) => playableZoneSet.has(zoneId),
  );

  const maps = [];
  const importedBaseZoneIds = IMPORTED_BASE_ZONE_IDS || mapPngBaseZoneIds;
  for (const zoneId of importedBaseZoneIds) {
    if (!zoneById.has(zoneId)) {
      throw new Error(`底图导入目标 Zone ${zoneId} 不在客户端 Zone 清单`);
    }
    if (!zoneById.get(zoneId)?.server?.bounds) {
      throw new Error(`底图导入目标 Zone ${zoneId} 缺少服务端 ZoneData bounds`);
    }
    const pngEntry = findRequiredEntry(
      mapPngGrs.index,
      `/base${zoneId}.png`,
      mapPngRelative,
    );
    const png = decodeGrsResource(
      mapPngGrs.buffer,
      mapPngGrs.index,
      pngEntry,
      keyStream,
    );
    const pngHeader = parsePngHeader(png, pngEntry.name);
    const pngPath = path.join(outputRoot, `base${zoneId}.png`);
    fs.writeFileSync(pngPath, png);
    inputs.push(decodedInputRecord(mapPngRelative, pngEntry, pngPath, png));

    const ddsEntry = findRequiredEntry(
      mapDdsGrs.index,
      `/base${zoneId}.dds`,
      mapDdsRelative,
    );
    const dds = decodeGrsResource(
      mapDdsGrs.buffer,
      mapDdsGrs.index,
      ddsEntry,
      keyStream,
    );
    const ddsHeader = parseDdsHeader(dds, ddsEntry.name);
    const ddsPath = path.join(outputRoot, `base${zoneId}.dds`);
    fs.writeFileSync(ddsPath, dds);
    inputs.push(decodedInputRecord(mapDdsRelative, ddsEntry, ddsPath, dds));

    const tobMeta = tobZones.find((zone) => zone.zoneId === zoneId);
    const records = zoneId === '410' ? zone410Records : [];
    maps.push({
      id: zoneId,
      name: zoneNameById.get(zoneId) || null,
      sourceZoneId: zoneId,
      sourceBounds: zoneById.get(zoneId)?.server?.bounds ?? null,
      basePng: {
        entryName: pngEntry.name,
        file: {
          path: relativeProjectPath(pngPath),
          bytes: png.length,
          sha256: sha256(png),
        },
        header: pngHeader,
      },
      baseDds: {
        entryName: ddsEntry.name,
        file: {
          path: relativeProjectPath(ddsPath),
          bytes: dds.length,
          sha256: sha256(dds),
        },
        header: ddsHeader,
      },
      tob: tobMeta
        ? {
            entryName: tobMeta.entryName,
            file: {
              path: tobMeta.output,
              bytes: tobMeta.bytes,
              sha256: tobMeta.sha256,
            },
            recordCount: tobMeta.recordCount,
            typeCounts: tobMeta.typeCounts,
            records,
          }
        : null,
      ddsLayers: {
        decalAvailable: mapDdsInventory.decalZoneIds.includes(zoneId),
        lightingAvailable: mapDdsInventory.lgZoneIds.includes(zoneId),
        decalComposited: false,
        lightingComposited: false,
      },
      presentation: {
        mode: 'raw-original-base-png',
        baseMapDisplayed: true,
        decalComposited: false,
        lightingComposited: false,
        tobOverlayApplied: false,
        pixelMappingStatus: CLIENT_BASE_MAP_PLACEMENT_BASIS,
        pixelMapping: {
          policy: CLIENT_BASE_MAP_PLACEMENT_POLICY,
          basis: CLIENT_BASE_MAP_PLACEMENT_BASIS,
          evidence: CLIENT_BASE_MAP_PLACEMENT_EVIDENCE,
          sourceBounds: zoneById.get(zoneId)?.server?.bounds ?? null,
          orientation: CLIENT_BASE_MAP_IMAGE_ORIENTATION,
        },
        note:
          '展示并保留 map_png.grs 原始底图 PNG；按旧 Zone 的全局 bounds '
          + '以 Y-down（世界 +Y 向图像底部）映射到现代大区本地坐标。'
          + '该像素映射为 B-inferred；'
          + 'TOB 叠点与地形行序提供交叉支持，但尚未完成原版 UV/矩阵级互证；'
          + '未合成 decal/lg 或地形贴图。',
      },
    });
  }
  const worldBaseMaps = buildClientWorldBaseMaps(content.zones || [], maps);

  const playableTobZones = tobZones.filter((zone) => zone.playable);
  const playableMissingTobZoneIds = playableZoneIds.filter(
    (zoneId) => !playableTobZones.some((zone) => zone.zoneId === zoneId),
  );
  const unknownTypes = Object.keys(summarizeTobTypeCounts(allTobRecords))
    .map(Number)
    .filter((type) => !CLIENT_TOB_KNOWN_OBJECT_TYPES.includes(type))
    .sort(numericSort);
  const summary = {
    tobEntries: tobZones.length,
    tobDecodedBytes: totalTobBytes,
    tobRecords: totalTobRecords,
    tobTypeCounts: summarizeTobTypeCounts(allTobRecords),
    tobEnvironmentFiles: environmentFileCount,
    playableZoneCount: playableZoneIds.length,
    playableTobZoneCount: playableTobZones.length,
    playableTobRecords: playableTobZones.reduce(
      (sum, zone) => sum + zone.recordCount,
      0,
    ),
    playableMissingTobZoneIds,
    mapPngEntries: mapPngGrs.index.entries.length,
    mapPngBaseZoneCount: mapPngBaseZoneIds.length,
    mapDdsEntries: mapDdsGrs.index.entries.length,
    mapDdsBaseEntries: mapDdsInventory.counts.base,
    mapDdsDecalEntries: mapDdsInventory.counts.decal,
    mapDdsLgEntries: mapDdsInventory.counts.lg,
    playableBaseMapZoneIds,
    importedBaseMapZoneIds: maps.map((map) => map.id),
    worldBaseMapIds: worldBaseMaps.map((entry) => entry.worldZoneId),
    worldBaseMapLayerCount: worldBaseMaps.reduce(
      (sum, entry) => sum + entry.layers.length,
      0,
    ),
  };
  const metadata = {
    schema: 1,
    source: 'client-grs-resource-layer',
    format: {
      tobRecordBytes: CLIENT_TOB_RECORD_BYTES,
      tobKnownObjectTypes: CLIENT_TOB_KNOWN_OBJECT_TYPES,
      tobUnknownTypes: unknownTypes,
      tobEnvironmentMagic: '#ENV',
      tobEnvironmentMatrixBytes: CLIENT_TOB_ENV_MATRIX_BYTES,
    },
    evidence: {
      clientBinary,
      clientBinaryExpectedSha256: CLIENT_BINARY_SHA256,
      functions: {
        tobLoader: '0x56f980',
        tobRecordLoop: '0x570048-0x570102',
        transformApply: '0x582ed0',
        objectBounds: '0x56ee20',
        basePngPath: '0x57e82d',
        basePngDataPath: '0x57e882',
        baseDdsPath: '0x57eb01',
        lgDdsPath: '0x57f876',
      },
      strings: {
        infoPath: '/zone/info/z%03d.tob',
        dataPath: 'Data/zone/tob/z%03d.tob',
        envMagic: '#ENV',
        clientBasePng: '/textures/zone/map/base%03d.png',
        dataBasePng: 'Data/zone/map/base%03d.png',
      },
      recordLayout: {
        confirmedTypes: CLIENT_TOB_KNOWN_OBJECT_TYPES,
        fields: {
          type: 'u32 @0x00',
          id: 'u16 @0x04',
          flags: 'u16 @0x06',
          clientWorldX: 'f32 @0x08',
          clientWorldY: 'f32 @0x0c',
          elevation: 'f32 @0x10',
          transformA: 'f32 @0x14',
          transformB: 'f32 @0x18',
          boundExtent: 'f32 @0x1c',
        },
        unknownTypes,
        unknownTypePolicy:
          'preserve type, id, flags and rawHex; do not assign coordinate/transform semantics',
      },
    },
    summary,
    packages: {
      info: packageInfo(infoRelative, infoGrs.buffer, infoGrs.index),
      mapPng: packageInfo(mapPngRelative, mapPngGrs.buffer, mapPngGrs.index),
      mapDds: {
        ...packageInfo(mapDdsRelative, mapDdsGrs.buffer, mapDdsGrs.index),
        inventory: mapDdsInventory,
      },
    },
    tobZones,
    maps,
    worldBaseMaps,
  };
  const metadataBuffer = Buffer.from(`${JSON.stringify(metadata, null, 2)}\n`);
  fs.writeFileSync(metadataPath, metadataBuffer);

  const manifest = {
    output: relativeProjectPath(metadataPath),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    counts: {
      packages: 3,
      inputs: inputs.length,
      tobEntries: summary.tobEntries,
      tobRecords: summary.tobRecords,
      playableTobZones: summary.playableTobZoneCount,
      importedBaseMaps: summary.importedBaseMapZoneIds.length,
      worldBaseMaps: summary.worldBaseMapIds.length,
    },
    sources: [
      {
        kind: 'info-package',
        path: infoRelative,
        bytes: infoGrs.buffer.length,
        sha256: sha256(infoGrs.buffer),
        entryCount: infoGrs.index.entries.length,
      },
      {
        kind: 'map-png-package',
        path: mapPngRelative,
        bytes: mapPngGrs.buffer.length,
        sha256: sha256(mapPngGrs.buffer),
        entryCount: mapPngGrs.index.entries.length,
      },
      {
        kind: 'map-dds-package',
        path: mapDdsRelative,
        bytes: mapDdsGrs.buffer.length,
        sha256: sha256(mapDdsGrs.buffer),
        entryCount: mapDdsGrs.index.entries.length,
      },
    ],
    inputs,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importClientMaps(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.tobEntries} 个 .tob（${summary.tobRecords} 条记录，`
      + `${summary.tobDecodedBytes} 字节），可玩 Zone 覆盖 `
      + `${summary.playableTobZoneCount}/${summary.playableZoneCount}`,
  );
  for (const map of metadata.maps) {
    console.log(
      `已导入 Zone ${map.id} 真实底图：${map.basePng.header.width}×`
        + `${map.basePng.header.height} ${map.basePng.entryName}，`
        + `${map.tob?.recordCount ?? 0} 条 .tob 记录（bounds Y-down 映射，像素级未完全互证）`,
    );
  }
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，`
      + `${manifest.outputSha256}）`,
  );
}
