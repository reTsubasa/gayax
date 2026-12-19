#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readGrsFile } from './grs.js';
import { readLegacyTable } from './legacy-mysql.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = path.relative(projectRoot, scriptPath).replaceAll('\\', '/');
const webRoot = path.join(projectRoot, 'gayax-web');
const importsRoot = path.join(webRoot, 'imports');
const clientRoot = path.resolve(
  process.env.GAYAX_CLIENT_DIR
    || path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端'),
);
const clientZoneRoot = path.join(clientRoot, 'Resource', 'Zone');
const mysqlRoot = path.join(importsRoot, 'gayax-server', 'mysql', 'NewWorld');
const frozenServerRoot = path.join(importsRoot, 'gayax-server', 'zoned');
const rawServerRoot = path.resolve(
  process.env.GAYAX_E121_RAW_ZONED_ROOT
    || path.join(os.tmpdir(), 'gayax-re', 'server', 'home', 'game', 'newworld', 'zoned'),
);
const outputDirectoryRelative = 'gayax-web/output/reverse-e121-zone-content-matrix';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-06-E121-49Zone地区内容与旧区分片场景资产完整性矩阵.md';
const reportPath = path.join(projectRoot, reportRelativePath);
const writeMode = process.argv.includes('--write');

const GENERATED_FOR_DATE = '2026-12-18';
const EVIDENCE_ID = 'E121';
const ROUTE_KEY = 'RR-06-U02';
const SCHEMA_ID = 'gayax-e121-zone-content-matrix-v1';
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'matrix.json',
  'coverage.json',
  'evidence.json',
  'assertions.json',
  'residuals.json',
  'manifest.json',
]);
const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const WORLD_ORIGIN_CHUNK = 1000;
const SERVER_CHUNK_WORLD_UNITS = 500;
const NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0], [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2], [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3], [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
].map((entry) => Object.freeze(entry)));
const TERRAIN_KIND_ORDER = Object.freeze(['h', 't', 'w', 'f', 'lay', 'g', 'grass']);
const TERRAIN_EXPECTED_BYTES = Object.freeze({
  h: 65 * 65 * 2,
  w: 65 * 65 * 2,
  f: 65 * 65 * 2,
  t: 64 * 64,
  lay: 64,
  g: 128 * 128 * 3,
  grass: 128 * 128,
});
const TOB_SCENE_ALIAS = Object.freeze({ 122: 222, 322: 222 });
const PARENT_CLUSTERS = Object.freeze([
  Object.freeze({ id: 199, sourceRegionIds: [100, 101, 102, 103, 104], activeInteriorIds: [120, 121, 122, 131], activeOverlayIds: [] }),
  Object.freeze({ id: 299, sourceRegionIds: [200, 201, 202, 203, 204], activeInteriorIds: [220, 221, 222], activeOverlayIds: [] }),
  Object.freeze({ id: 399, sourceRegionIds: [300, 301, 302, 303, 304], activeInteriorIds: [320, 321, 322], activeOverlayIds: [] }),
  Object.freeze({ id: 499, sourceRegionIds: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409], activeInteriorIds: [], activeOverlayIds: [410] }),
  Object.freeze({ id: 599, sourceRegionIds: [500, 501, 502, 503], activeInteriorIds: [520], activeOverlayIds: [] }),
]);
const PLACEHOLDER_IDS = Object.freeze([1, 107]);

const assertions = [];
const inputRegistry = [];
const inputRegistryByPath = new Map();

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function lineCount(text) {
  return text.split('\n').length - 1;
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  assertions.push({ id, passed, detail });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(id, actual, expected) {
  assert(id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}

function assertDeepEqual(id, actual, expected) {
  assertEqual(id, stableJson(actual), stableJson(expected));
}

function registerInput(meta, role) {
  if (inputRegistryByPath.has(meta.logicalPath)) return meta;
  const row = { role, ...meta };
  inputRegistry.push(row);
  inputRegistryByPath.set(meta.logicalPath, row);
  return meta;
}

function pathMeta(absolutePath, logicalPath, role) {
  assert(`input.exists.${logicalPath}`, fs.existsSync(absolutePath), logicalPath);
  const bytes = fs.readFileSync(absolutePath);
  const meta = {
    logicalPath,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
  registerInput(meta, role);
  return { meta, bytes };
}

function loadJsonFile(relativePath, role, project) {
  const absolutePath = path.join(projectRoot, relativePath);
  const { meta, bytes } = pathMeta(absolutePath, relativePath.replaceAll('\\', '/'), role);
  const parsed = JSON.parse(bytes.toString('utf8'));
  return { meta, value: project ? project(parsed) : parsed };
}

function loadGrsPackage(fileName, role) {
  const absolutePath = path.join(clientZoneRoot, fileName);
  const logicalPath = path
    .relative(projectRoot, absolutePath)
    .replaceAll('\\', '/');
  const { meta } = pathMeta(absolutePath, logicalPath, role);
  const { buffer, index } = readGrsFile(absolutePath);
  assertEqual(`grs.bytes.${fileName}`, buffer.length, meta.bytes);
  assertEqual(`grs.sha256.${fileName}`, sha256(buffer), meta.sha256);
  return {
    meta,
    version: index.version,
    root: index.root,
    dataLength: index.dataLength,
    entries: index.entries.map((entry) => ({
      name: entry.name,
      size: entry.size,
      storedSize: entry.storedSize,
    })),
  };
}

function compactEntry(entry) {
  return { name: entry.name, size: entry.size };
}

function parseZonesText(rawBuffer) {
  const text = new TextDecoder('gbk').decode(rawBuffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let cursor = 0;
  while (cursor < lines.length) {
    if (!lines[cursor].trim()) {
      cursor += 1;
      continue;
    }
    const header = lines[cursor];
    assert(`zones.header.${cursor}`, /^#\d+$/.test(header), header);
    const id = Number(header.slice(1));
    const name = (lines[cursor + 1] ?? '').trim();
    const flagLine = (lines[cursor + 2] ?? '').trim();
    const typeLine = (lines[cursor + 3] ?? '').trim();
    const origin = (lines[cursor + 4] ?? '').trim().split(/\s+/).map(Number);
    const size = (lines[cursor + 5] ?? '').trim().split(/\s+/).map(Number);
    const flags = flagLine.split(/\s+/).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    assert(`zones.type.${id}`, PE_TYPE_BITS.has(type), typeLine);
    const runtimeFlags =
      (flags[0] === 1 ? 1 : 0)
      + PE_TYPE_BITS.get(type)
      + (flags[2] === 1 ? 8 : 0);
    records.push({
      order: records.length,
      id,
      name,
      flagLine,
      flags,
      typeLine,
      type,
      runtimeFlags,
      xMin: origin[0],
      yMin: origin[1],
      width: size[0],
      height: size[1],
      xMaxExclusive: origin[0] + size[0],
      yMaxExclusive: origin[1] + size[1],
      selectableByLegacyResolver: (runtimeFlags & 2) !== 0,
    });
    cursor += 6;
  }
  return records;
}

function boundsRectFromServer(bounds, requireAligned = true, assertId = 'bounds.chunk-align') {
  const xMinFloat = bounds.minX / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const yMinFloat = bounds.minY / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const widthFloat = bounds.width / SERVER_CHUNK_WORLD_UNITS;
  const heightFloat = bounds.height / SERVER_CHUNK_WORLD_UNITS;
  if (requireAligned) {
    assert(
      assertId,
      [xMinFloat, yMinFloat, widthFloat, heightFloat].every(Number.isInteger),
      JSON.stringify(bounds),
    );
  }
  return {
    xMin: xMinFloat,
    yMin: yMinFloat,
    width: widthFloat,
    height: heightFloat,
    xMaxExclusive: xMinFloat + widthFloat,
    yMaxExclusive: yMinFloat + heightFloat,
  };
}

function rectContains(rect, x, y) {
  return x >= rect.xMin && x < rect.xMaxExclusive && y >= rect.yMin && y < rect.yMaxExclusive;
}

function declaredRectEqualsBoundsRect(declared, boundsRect) {
  return declared.xMin === boundsRect.xMin
    && declared.yMin === boundsRect.yMin
    && declared.width === boundsRect.width
    && declared.height === boundsRect.height;
}

function boundsContain(outer, inner) {
  return inner.minX >= outer.minX
    && inner.minY >= outer.minY
    && inner.maxX <= outer.maxX
    && inner.maxY <= outer.maxY;
}

function boundsOverlap(left, right) {
  const width = Math.max(0, Math.min(left.maxX, right.maxX) - Math.max(left.minX, right.minX));
  const height = Math.max(0, Math.min(left.maxY, right.maxY) - Math.max(left.minY, right.minY));
  return width * height;
}

function boundsArea(bounds) {
  return bounds.width * bounds.height;
}

function boundsEqual(left, right) {
  return Boolean(left && right)
    && left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY;
}

function compactBounds(bounds) {
  if (!bounds) return null;
  return {
    minX: bounds.minX,
    minY: bounds.minY,
    maxX: bounds.maxX,
    maxY: bounds.maxY,
    width: bounds.width,
    height: bounds.height,
  };
}

function compactRect(rect) {
  return {
    xMin: rect.xMin,
    yMin: rect.yMin,
    width: rect.width,
    height: rect.height,
    xMaxExclusive: rect.xMaxExclusive,
    yMaxExclusive: rect.yMaxExclusive,
  };
}

function coordSetBounds(coords) {
  if (!coords.length) return null;
  const xs = coords.map((coord) => coord[0]);
  const ys = coords.map((coord) => coord[1]);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

function coordList(coords) {
  return coords.map(([x, y]) => [x, y]);
}

function sortedObject(map) {
  return Object.fromEntries(
    [...map.entries()].sort(([left], [right]) => numericSort(left, right)),
  );
}

function parseIndoor(rawBuffer) {
  const text = new TextDecoder('gbk').decode(rawBuffer).replace(/^\uFEFF/, '');
  const records = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const values = line.split(/\s+/).map(Number);
    assert(`indoor.row-width.${records.length}`, values.length === 6 && values.every(Number.isFinite), line);
    records.push({
      zoneId: String(values[0]),
      bounds: {
        minX: values[1],
        minY: values[2],
        maxX: values[3],
        maxY: values[4],
      },
      gridSize: values[5],
    });
  }
  return records;
}

function parseIdNameTable(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const tab = line.indexOf('\t');
    if (tab <= 0) continue;
    const id = Number(line.slice(0, tab));
    const name = line.slice(tab + 1).trim();
    if (Number.isFinite(id) && name) rows.push({ id, name });
  }
  return rows;
}

function loadLegacyTable(tableName) {
  const relativeRoot = 'gayax-web/imports/gayax-server/mysql/NewWorld';
  const frmRelative = `${relativeRoot}/${tableName}.frm`;
  const mydRelative = `${relativeRoot}/${tableName}.MYD`;
  const frm = pathMeta(path.join(mysqlRoot, `${tableName}.frm`), frmRelative, `mysql-${tableName}-schema`);
  const myd = pathMeta(path.join(mysqlRoot, `${tableName}.MYD`), mydRelative, `mysql-${tableName}-rows`);
  const table = readLegacyTable(
    path.join(mysqlRoot, `${tableName}.frm`),
    path.join(mysqlRoot, `${tableName}.MYD`),
  );
  return {
    table,
    files: [frm.meta, myd.meta],
  };
}

function resolveLegacyZone(records, chunkX, chunkY) {
  for (const record of records) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (
      chunkX >= record.xMin
      && chunkX < record.xMaxExclusive
      && chunkY >= record.yMin
      && chunkY < record.yMaxExclusive
    ) {
      return record.id;
    }
  }
  return 0;
}

function inspectTerrainPackage(zoneId, bounds, declaredRecord, packageInfo) {
  const chunkPattern = /^\/([a-z]+)(\d{4})(\d{4})\.raw$/i;
  const expectedRect = boundsRectFromServer(bounds, true, `terrain.${zoneId}.bounds-chunk-align`);
  const expectedKeys = new Set();
  for (let y = expectedRect.yMin; y < expectedRect.yMaxExclusive; y += 1) {
    for (let x = expectedRect.xMin; x < expectedRect.xMaxExclusive; x += 1) {
      expectedKeys.add(`${x}:${y}`);
    }
  }
  const coordsByKind = new Map();
  const sizesByKind = new Map();
  const unmatchedEntries = [];
  for (const entry of packageInfo.entries) {
    const match = chunkPattern.exec(entry.name);
    if (!match) {
      unmatchedEntries.push(entry.name);
      continue;
    }
    const kind = match[1].toLowerCase();
    if (!coordsByKind.has(kind)) coordsByKind.set(kind, []);
    if (!sizesByKind.has(kind)) sizesByKind.set(kind, new Set());
    coordsByKind.get(kind).push([Number(match[2]), Number(match[3])]);
    sizesByKind.get(kind).add(entry.size);
  }
  const kindSummary = {};
  const anomalies = [];
  const coordSets = {};
  const kinds = [...new Set([...TERRAIN_KIND_ORDER, ...coordsByKind.keys()])];
  for (const kind of kinds) {
    const coords = coordsByKind.get(kind) ?? [];
    if (coords.length === 0) {
      if (['h', 't', 'lay', 'w', 'g', 'grass'].includes(kind)) {
        kindSummary[kind] = {
          present: false,
          entryCount: 0,
          inBoundsCount: 0,
          outOfBoundsCount: 0,
          missingExpectedCount: expectedKeys.size,
          expectedBytes: TERRAIN_EXPECTED_BYTES[kind] ?? null,
          sizes: [],
          sizesMatchExpected: null,
          extraChunks: [],
          missingChunks: [],
        };
      }
      continue;
    }
    const keySet = new Set(coords.map(([x, y]) => `${x}:${y}`));
    coordSets[kind] = keySet;
    const inBoundsCoords = coords.filter(([x, y]) => rectContains(expectedRect, x, y));
    const extraCoords = coords.filter(([x, y]) => !rectContains(expectedRect, x, y));
    const missingCoords = [...expectedKeys]
      .filter((key) => !keySet.has(key))
      .map((key) => key.split(':').map(Number));
    const sizes = [...sizesByKind.get(kind)].sort(numericSort);
    const expectedBytes = TERRAIN_EXPECTED_BYTES[kind] ?? null;
    const sizesMatchExpected = expectedBytes === null
      ? null
      : sizes.length === 1 && sizes[0] === expectedBytes;
    kindSummary[kind] = {
      present: true,
      entryCount: coords.length,
      inBoundsCount: inBoundsCoords.length,
      outOfBoundsCount: extraCoords.length,
      extraCount: extraCoords.length,
      extraBounds: coordSetBounds(extraCoords),
      extraChunks: coordList(extraCoords.slice(0, 120)),
      missingExpectedCount: missingCoords.length,
      missingBounds: coordSetBounds(missingCoords),
      missingChunks: coordList(missingCoords.slice(0, 120)),
      expectedBytes,
      sizes,
      sizesMatchExpected,
      sparseAllowed: kind === 'f',
    };
    if (sizesMatchExpected === false) {
      anomalies.push({
        kind,
        code: 'unexpected-entry-size',
        count: sizes.length,
        sizes,
        expectedBytes,
      });
    }
    if (extraCoords.length > 0) {
      anomalies.push({
        kind,
        code: 'chunks-outside-zone-bounds',
        count: extraCoords.length,
        bounds: coordSetBounds(extraCoords),
      });
    }
    if (missingCoords.length > 0 && ['h', 't', 'lay'].includes(kind)) {
      anomalies.push({
        kind,
        code: 'missing-mandatory-chunks',
        count: missingCoords.length,
        bounds: coordSetBounds(missingCoords),
      });
    }
  }
  const presentKinds = Object.keys(kindSummary).filter((kind) => kindSummary[kind].present).sort();
  const absentKinds = Object.keys(kindSummary)
    .filter((kind) => !kindSummary[kind].present)
    .sort();
  return {
    package: {
      file: packageInfo.meta.logicalPath,
      bytes: packageInfo.meta.bytes,
      sha256: packageInfo.meta.sha256,
      entryCount: packageInfo.entries.length,
      version: packageInfo.version,
      root: packageInfo.root,
      unmatchedEntries,
    },
    expectedChunkGrid: compactRect(expectedRect),
    declaredChunkGrid: {
      xMin: declaredRecord.xMin,
      yMin: declaredRecord.yMin,
      width: declaredRecord.width,
      height: declaredRecord.height,
      xMaxExclusive: declaredRecord.xMaxExclusive,
      yMaxExclusive: declaredRecord.yMaxExclusive,
    },
    declaredGridMatchesBounds: declaredRectEqualsBoundsRect(declaredRecord, expectedRect),
    presentKinds,
    absentKinds,
    kinds: kindSummary,
    anomalies,
    coordSets,
  };
}

const zonesRaw = pathMeta(
  path.join(importsRoot, 'gayax-client', 'lang', '936', 'zones.txt'),
  'gayax-web/imports/gayax-client/lang/936/zones.txt',
  'canonical-client-zone-list',
);
const zonesRecords = parseZonesText(zonesRaw.bytes);
assertEqual('zones.raw.sha256', zonesRaw.meta.sha256, '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec');
assertEqual('zones.raw.bytes', zonesRaw.meta.bytes, 2090);
assertEqual('zones.count', zonesRecords.length, 49);
assertEqual('zones.unique-count', new Set(zonesRecords.map((zone) => zone.id)).size, 49);
const zonesRecordById = new Map(zonesRecords.map((record) => [record.id, record]));

const indoorRaw = pathMeta(
  path.join(importsRoot, 'gayax-client', 'lang', '936', 'indoor.txt'),
  'gayax-web/imports/gayax-client/lang/936/indoor.txt',
  'canonical-client-indoor-boxes',
);
const indoorRecords = parseIndoor(indoorRaw.bytes);
const indoorByZone = new Map(indoorRecords.map((record) => [record.zoneId, record]));
assertEqual('indoor.count', indoorRecords.length, 10);

const zoneListRaw = pathMeta(
  path.join(importsRoot, 'gayax-server', 'zone_list', 'test'),
  'gayax-web/imports/gayax-server/zone_list/test',
  'canonical-legacy-active-zone-list',
);
const zoneListMatch = zoneListRaw.bytes.toString('utf8').match(/ZONES="([^"]*)"/);
assert('zone_list.parse', Boolean(zoneListMatch), 'ZONES="..."');
const activeIdListFromRaw = zoneListMatch[1].trim().split(/\s+/).map(Number).filter((id) => id !== 0);

const contentLoad = loadJsonFile('gayax-web/imports/gayax-content.json', 'canonical-content-archive', (value) => {
  const spawnGroupsByZone = new Map();
  for (const group of value.spawnGroups ?? []) {
    const id = String(group.zoneId);
    spawnGroupsByZone.set(id, (spawnGroupsByZone.get(id) ?? 0) + 1);
  }
  const objectSpawnsByZone = new Map();
  const spawnGroupZoneById = new Map(
    (value.spawnGroups ?? []).map((group) => [group.id, String(group.zoneId)]),
  );
  for (const row of value.objectSpawns ?? []) {
    const zoneId = spawnGroupZoneById.get(row.spawnGroupId) ?? null;
    if (zoneId !== null) objectSpawnsByZone.set(zoneId, (objectSpawnsByZone.get(zoneId) ?? 0) + 1);
  }
  return {
    zones: value.zones,
    playableZoneIds: value.playableZoneIds.map(String),
    spawnGroupsByZone: sortedObject(spawnGroupsByZone),
    spawnGroupCount: value.spawnGroups.length,
    objectSpawnCount: value.objectSpawns.length,
    objectSpawnsByZone: sortedObject(objectSpawnsByZone),
  };
});
const contentZones = contentLoad.value.zones;
const activeIds = contentLoad.value.playableZoneIds.map(Number).sort(numericSort);
const activeSet = new Set(activeIds);
assertEqual('active.raw-vs-archive', JSON.stringify([...activeSet].sort(numericSort)), JSON.stringify(activeIdListFromRaw.sort(numericSort)));
assertEqual('active.count', activeIds.length, 17);
assertEqual('content.spawn-group-count', contentLoad.value.spawnGroupCount, 16629);
assertEqual('content.object-spawn-count', contentLoad.value.objectSpawnCount, 2378);

const mapLoad = loadJsonFile('gayax-web/imports/gayax-client-map.json', 'canonical-client-map-archive');
const detailLoad = loadJsonFile(
  'gayax-web/imports/gayax-client-detail.json',
  'canonical-client-detail-archive',
  (value) => ({
    summary: value.summary,
    zones: value.zones.map((zone) => {
      let baseDetailMissing = 0;
      let detailReferenceMissing = 0;
      const baseDetailIds = new Set();
      for (const chunk of zone.chunks ?? []) {
        if (chunk.baseDetailId) baseDetailIds.add(chunk.baseDetailId);
        if (chunk.baseDetailId && !chunk.baseDetailFile) baseDetailMissing += 1;
        for (const layer of chunk.layers ?? []) {
          if (layer.detailId && layer.detailAvailable === false) detailReferenceMissing += 1;
        }
      }
      return {
        zoneId: zone.zoneId,
        name: zone.name,
        info: zone.info,
        chunkGrid: zone.chunkGrid,
        layerArchive: zone.layerArchive,
        stats: zone.stats,
        chunkCount: zone.chunks.length,
        baseDetailIds: [...baseDetailIds].sort(numericSort),
        baseDetailMissing,
        detailReferenceMissing,
      };
    }),
  }),
);
const terrainLoad = loadJsonFile('gayax-web/imports/gayax-client-terrain.json', 'canonical-client-terrain-archive');
const etcLoad = loadJsonFile(
  'gayax-web/imports/gayax-etc-zones.json',
  'canonical-etc-scene-archive',
  (value) => ({
    summary: value.summary,
    zones: value.zones.map((zone) => ({
      id: zone.id,
      zoneId: zone.zoneId,
      sourceEntryName: zone.sourceEntryName,
      nifPath: zone.nifPath,
      bytes: zone.bytes,
      sha256: zone.sha256,
    })),
    modelIds: value.models.map((model) => model.id),
    sourceAssets: value.sourceAssets,
  }),
);
const environmentLoad = loadJsonFile(
  'gayax-web/imports/gayax-environment.json',
  'canonical-environment-archive',
  (value) => ({
    summary: value.summary,
    composition: value.composition,
    layoutsByZone: Object.fromEntries(
      Object.entries(value.layoutsByZone).map(([id, layout]) => [
        id,
        {
          zoneId: layout.zoneId,
          label: layout.label,
          bounds: layout.bounds,
          sourceZoneIds: layout.sourceZoneIds,
          sourceZones: layout.sourceZones,
          rawRecordCount: layout.rawRecordCount,
          rawTypeCounts: layout.rawTypeCounts,
          buildingRecordCount: layout.buildingRecordCount,
          directBuildingCount: layout.directBuildingCount,
          groupInstanceCount: layout.groupInstanceCount,
          componentCount: layout.componentCount,
          recordCount: layout.records.length,
        },
      ]),
    ),
    rawLayoutsBySourceZone: Object.fromEntries(
      Object.entries(value.rawLayoutsBySourceZone).map(([id, layout]) => [
        id,
        {
          sourceZoneId: layout.sourceZoneId,
          sourceFile: layout.sourceFile,
          bytes: layout.bytes,
          sha256: layout.sha256,
          bounds: layout.bounds,
          recordCount: layout.recordCount,
          typeCounts: layout.typeCounts,
        },
      ]),
    ),
    outOfBoundsRecords: value.outOfBoundsRecords.map((record) => ({
      modernZoneId: record.modernZoneId,
      sourceZoneId: record.sourceZoneId,
      sourceFile: record.sourceFile,
      recordIndex: record.recordIndex,
      kind: record.kind,
      type: record.type,
    })),
  }),
);
const waterLoad = loadJsonFile(
  'gayax-web/imports/gayax-water-assets.json',
  'canonical-water-asset-archive',
  (value) => ({
    summary: value.summary,
    nifIds: value.nifs.map((nif) => nif.id),
    placementPlan: {
      families: value.placementPlan.families,
      modernZones: value.placementPlan.modernZones,
      missingModernZoneIds: value.placementPlan.missingModernZoneIds,
      boundaryFalsePositives: value.placementPlan.boundaryFalsePositives,
    },
  }),
);
const zoningLoad = loadJsonFile('gayax-web/imports/gayax-zoning-points.json', 'canonical-zoning-point-archive');
const objectsLoad = loadJsonFile('gayax-web/imports/gayax-objects.json', 'canonical-object-layout-archive', (value) => ({
  summary: value.summary,
  objectIds: value.objects.map((object) => object.ObjectId),
  objectSpawnCount: value.objectSpawns.length,
  spawnGroupCount: value.spawnGroups.length,
}));
const objectIdSet = new Set(objectsLoad.value.objectIds);

const stringMobBytes = pathMeta(
  path.join(importsRoot, 'gayax-server', 'lang', '936', 'string_mob.txt'),
  'gayax-web/imports/gayax-server/lang/936/string_mob.txt',
  'canonical-mob-name-table',
).bytes;
const mobNameById = new Map(
  parseIdNameTable(new TextDecoder('gbk').decode(stringMobBytes)).map((row) => [row.id, row.name]),
);

const zoneDataLoad = loadLegacyTable('ZoneData');
const zoningTableLoad = loadLegacyTable('ZoningPoint');
const spawnGroupLoad = loadLegacyTable('SpawnGroup');
const npcSpawnLoad = loadLegacyTable('NPCSpawn');
const objectSpawnLoad = loadLegacyTable('ObjectSpawn');
const zoneDataTable = zoneDataLoad.table;
const zoningTable = zoningTableLoad.table;
const spawnGroupTable = spawnGroupLoad.table;
const npcSpawnTable = npcSpawnLoad.table;
const objectSpawnTable = objectSpawnLoad.table;
assertEqual('mysql.zonedata.rows', zoneDataTable.rows.length, 55);
assertEqual('mysql.zonedata.width', zoneDataTable.recordLength, 341);
assertEqual('mysql.zoningpoint.rows', zoningTable.rows.length, 110);
assertEqual('mysql.spawngroup.rows', spawnGroupTable.rows.length, 32069);
assertEqual('mysql.npcspawn.rows', npcSpawnTable.rows.length, 107559);
assertEqual('mysql.objectspawn.rows', objectSpawnTable.rows.length, 2378);

const globalGrs = {
  info: loadGrsPackage('info.grs', 'canonical-info-tob-package'),
  mapPng: loadGrsPackage('map_png.grs', 'canonical-map-png-package'),
  mapDds: loadGrsPackage('map_dds.grs', 'canonical-map-dds-package'),
  detailInfo: loadGrsPackage('detailinfo_dds.grs', 'canonical-detail-info-package'),
  detailMap: loadGrsPackage('detailmap_dds.grs', 'canonical-detail-map-package'),
  etc: loadGrsPackage('etc.grs', 'canonical-etc-scene-package'),
  water: loadGrsPackage('water.grs', 'canonical-water-scene-package'),
};

assertEqual('grs.info.entry-count', globalGrs.info.entries.length, 39);
assertEqual('grs.map_png.entry-count', globalGrs.mapPng.entries.length, 30);
assertEqual('grs.map_dds.entry-count', globalGrs.mapDds.entries.length, 125);
assertEqual('grs.detailinfo.entry-count', globalGrs.detailInfo.entries.length, 30);
assertEqual('grs.detailmap.entry-count', globalGrs.detailMap.entries.length, 268);
assertEqual('grs.etc.entry-count', globalGrs.etc.entries.length, 66);
assertEqual('grs.water.entry-count', globalGrs.water.entries.length, 27);

const contentZoneById = new Map(contentZones.map((zone) => [String(zone.id), zone]));
const zoneDataById = new Map(zoneDataTable.rows.map((row) => [row.ZoneID, row]));
const activeParents = new Set(PARENT_CLUSTERS.map((cluster) => cluster.id));
const placeholderSet = new Set(PLACEHOLDER_IDS);
const splitIds = zonesRecords
  .map((record) => record.id)
  .filter((id) => !activeSet.has(id) && id !== 420 && !placeholderSet.has(id))
  .sort(numericSort);
const splitSet = new Set(splitIds);
const sourceAssetIds = [...splitIds, 410].sort(numericSort);
const sourceAssetSet = new Set(sourceAssetIds);
const activeInteriorIds = activeIds.filter((id) => !activeParents.has(id) && id !== 410);
assertEqual('classification.active', activeIds.length, 17);
assertEqual('classification.split', splitIds.length, 29);
assertEqual('classification.source-assets', sourceAssetIds.length, 30);
assertEqual('classification.placeholders', placeholderSet.size, 2);
assertEqual(
  'classification.sum',
  17 + 29 + 1 + 2,
  49,
);

const hierarchyByZoneId = new Map();
for (const cluster of PARENT_CLUSTERS) {
  hierarchyByZoneId.set(cluster.id, cluster);
  for (const id of cluster.sourceRegionIds) hierarchyByZoneId.set(id, cluster);
  for (const id of cluster.activeInteriorIds) hierarchyByZoneId.set(id, cluster);
  for (const id of cluster.activeOverlayIds) hierarchyByZoneId.set(id, cluster);
  if (cluster.id === 499) hierarchyByZoneId.set(420, cluster);
}
assertEqual('ownership.hierarchy-map-size', hierarchyByZoneId.size, 47);

const clusterPrefixParent = { 1: 199, 2: 299, 3: 399, 4: 499, 5: 599 };
function webArchiveActiveZoneId(zoneId) {
  if (activeSet.has(zoneId)) return zoneId;
  if (zoneId === 420) return 410;
  if (placeholderSet.has(zoneId)) return null;
  return clusterPrefixParent[Math.floor(zoneId / 100)] ?? null;
}

const boundsById = new Map();
for (const zone of contentZones) {
  if (zone.server?.bounds) boundsById.set(Number(zone.id), compactBounds(zone.server.bounds));
}
const rawZoneDataById = new Map(zoneDataTable.rows.map((row) => [row.ZoneID, row]));

const zoneGrSById = new Map();
const terrainById = new Map();
for (const id of sourceAssetIds) {
  const packageInfo = loadGrsPackage(`${id}.grs`, `canonical-source-terrain-${id}`);
  zoneGrSById.set(id, packageInfo);
  const bounds = boundsById.get(id);
  assert(`terrain.bounds.${id}`, Boolean(bounds), `Zone ${id} bounds`);
  terrainById.set(id, inspectTerrainPackage(id, bounds, zonesRecordById.get(id), packageInfo));
}
assertEqual('terrain.package-count', terrainById.size, 30);

const grsInfoEntries = new Set(globalGrs.info.entries.map((entry) => entry.name.toLowerCase()));
const mapPngEntries = new Map(globalGrs.mapPng.entries.map((entry) => [entry.name.toLowerCase(), entry]));
const mapDdsEntries = globalGrs.mapDds.entries;
const etcEntries = new Map(globalGrs.etc.entries.map((entry) => [entry.name.toLowerCase(), entry]));
const waterEntries = new Map(globalGrs.water.entries.map((entry) => [entry.name.toLowerCase(), entry]));
const mapDdsCountsByZone = {};
for (const entry of mapDdsEntries) {
  let match;
  if ((match = /^\/base(\d{3})\.dds$/i.exec(entry.name))) {
    const id = match[1];
    mapDdsCountsByZone[id] ??= { base: 0, decals: 0, lighting: 0 };
    mapDdsCountsByZone[id].base += 1;
  } else if ((match = /^\/decal(\d{3})_([1-4])\.dds$/i.exec(entry.name))) {
    const id = match[1];
    mapDdsCountsByZone[id] ??= { base: 0, decals: 0, lighting: 0 };
    mapDdsCountsByZone[id].decals += 1;
  } else if ((match = /^\/lg(\d{3})\.dds$/i.exec(entry.name))) {
    const id = match[1];
    mapDdsCountsByZone[id] ??= { base: 0, decals: 0, lighting: 0 };
    mapDdsCountsByZone[id].lighting += 1;
  }
}
const etcMainNifByZone = new Map();
for (const entry of globalGrs.etc.entries) {
  const match = /^\/z(\d+)\.nif$/i.exec(entry.name);
  if (match) etcMainNifByZone.set(Number(match[1]), entry);
}
assertEqual('grs.etc.main-nif-count', etcMainNifByZone.size, 10);
const waterNifByZone = new Map();
for (const entry of globalGrs.water.entries) {
  const match = /^\/w(\d+)\.nif$/i.exec(entry.name);
  if (match) waterNifByZone.set(Number(match[1]), entry);
}
assertEqual('grs.water.nif-count', waterNifByZone.size, 27);

const detailZoneById = new Map(detailLoad.value.zones.map((zone) => [zone.zoneId, zone]));
const terrainArchiveById = new Map(terrainLoad.value.zones.map((zone) => [String(zone.id), zone]));
const mapZoneById = new Map(mapLoad.value.maps.map((zone) => [zone.id, zone]));
const tobZoneById = new Map(mapLoad.value.tobZones.map((zone) => [zone.zoneId, zone]));
const worldBaseMapById = new Map(mapLoad.value.worldBaseMaps.map((zone) => [zone.worldZoneId, zone]));
const worldBaseMapBySourceId = new Map();
for (const world of mapLoad.value.worldBaseMaps) {
  for (const layer of world.layers) worldBaseMapBySourceId.set(layer.sourceZoneId, world);
}
const wiredSceneIds = new Set(etcLoad.value.zones.map((zone) => zone.zoneId));
const wiredModelIds = new Set(etcLoad.value.modelIds);
const waterFamilyByNifId = new Map();
for (const family of waterLoad.value.placementPlan.families) {
  for (const nifId of family.nifIds) waterFamilyByNifId.set(nifId, family.loaderFamily);
}
const waterModernWorldByFamily = new Map();
for (const world of waterLoad.value.placementPlan.modernZones) {
  waterModernWorldByFamily.set(world.loaderFamily, world.modernZoneId);
}

function inspectServerTerrainRoot(rootPath, logicalRoot, label) {
  const result = {
    label,
    rootExists: fs.existsSync(rootPath),
    height: new Map(),
    tinfo: new Map(),
    ignoredHohoCount: 0,
  };
  if (!result.rootExists) return result;
  const names = fs.readdirSync(rootPath).sort();
  result.ignoredHohoCount = names.filter((name) => /^hoho(?:_|$)/.test(name)).length;
  for (const name of names) {
    const match = /^(height|tinfo)(\d+)\.raw$/.exec(name);
    if (!match) continue;
    const kind = match[1];
    const id = Number(match[2]);
    const absolutePath = path.join(rootPath, name);
    const bytes = fs.readFileSync(absolutePath);
    const entry = {
      logicalPath: `${logicalRoot}/${name}`,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
    if (kind === 'tinfo') {
      let bit7Count = 0;
      let zeroCount = 0;
      for (const value of bytes) {
        if ((value & 0x80) !== 0) bit7Count += 1;
        if (value === 0) zeroCount += 1;
      }
      entry.bit7Count = bit7Count;
      entry.zeroCount = zeroCount;
    }
    result[kind].set(id, entry);
  }
  return result;
}

const rawServerInventory = inspectServerTerrainRoot(
  rawServerRoot,
  '%TEMP%/gayax-re/server/home/game/newworld/zoned',
  'extracted-server-raw',
);
const frozenServerInventory = inspectServerTerrainRoot(
  frozenServerRoot,
  'gayax-web/imports/gayax-server/zoned',
  'frozen-server-import',
);
assertEqual('server.raw.height-count', rawServerInventory.height.size, 53);
assertEqual('server.raw.tinfo-count', rawServerInventory.tinfo.size, 51);
assertEqual('server.frozen.height-count', frozenServerInventory.height.size, 13);
assertEqual('server.frozen.tinfo-count', frozenServerInventory.tinfo.size, 13);

function expectedServerTerrainSizes(zoneId) {
  const row = rawZoneDataById.get(zoneId);
  if (!row) return null;
  const xRes = Math.round(((row.x_max - row.x_min) / 1.5625) / 5);
  const yRes = Math.round(((row.y_max - row.y_min) / 1.5625) / 5);
  return {
    xRes,
    yRes,
    heightBytes: (xRes + 1) * (yRes + 1) * 2,
    tinfoBytes: xRes * yRes,
  };
}

for (const inventory of [rawServerInventory, frozenServerInventory]) {
  for (const [id, entry] of inventory.height) {
    const expected = expectedServerTerrainSizes(id);
    if (expected) assertEqual(`server.${inventory.label}.height.${id}.bytes`, entry.bytes, expected.heightBytes);
  }
  for (const [id, entry] of inventory.tinfo) {
    const expected = expectedServerTerrainSizes(id);
    if (expected) assertEqual(`server.${inventory.label}.tinfo.${id}.bytes`, entry.bytes, expected.tinfoBytes);
  }
}

const spawnTypeLabels = spawnGroupTable.columns.find((column) => column.name === 'type').intervalLabels;
const spawnGroupById = new Map(spawnGroupTable.rows.map((row) => [row.SpawnGroupID, row]));
const npcGroupById = new Map();
const npcByZone = new Map();
const orphanNpcLinks = [];
const uniqueMobIds = new Set();
for (const row of npcSpawnTable.rows) {
  const group = spawnGroupById.get(row.SpawnGroupID);
  if (!group) {
    orphanNpcLinks.push({
      npcSpawnId: row.NPCSpawnID,
      spawnGroupId: row.SpawnGroupID,
      mobId: row.MobID,
    });
    continue;
  }
  const zoneId = String(group.ZoneID);
  if (!npcByZone.has(zoneId)) npcByZone.set(zoneId, []);
  npcByZone.get(zoneId).push(row);
  uniqueMobIds.add(row.MobID);
}
const spawnGroupsByZone = new Map();
for (const row of spawnGroupTable.rows) {
  const id = String(row.ZoneID);
  if (!spawnGroupsByZone.has(id)) spawnGroupsByZone.set(id, []);
  spawnGroupsByZone.get(id).push(row);
}
const objectSpawnsFullyMatchedByZone = new Map();
const unresolvedObjectSpawnRows = [];
for (const row of objectSpawnTable.rows) {
  const objectExists = objectIdSet.has(row.ObjectId);
  const group = spawnGroupById.get(row.SpawnGroupId);
  if (!objectExists || !group) {
    unresolvedObjectSpawnRows.push({
      ...row,
      objectExists,
      spawnGroupExists: Boolean(group),
    });
    continue;
  }
  const id = String(group.ZoneID);
  objectSpawnsFullyMatchedByZone.set(id, (objectSpawnsFullyMatchedByZone.get(id) ?? 0) + 1);
}
assertEqual('npc.orphans', orphanNpcLinks.length, 2);
assertEqual('npc.unique-mobs', uniqueMobIds.size, 2986);
const missingMobNameIds = [...uniqueMobIds].filter((id) => !mobNameById.has(id)).sort(numericSort);
assertEqual('npc.missing-name-count', missingMobNameIds.length, 197);
assertEqual('objectspawn.unresolved', unresolvedObjectSpawnRows.length, 2);

function gameplayForZone(zoneId) {
  const numericId = Number(zoneId);
  const groups = spawnGroupsByZone.get(zoneId) ?? [];
  const npcRows = npcByZone.get(zoneId) ?? [];
  const typeCounts = {};
  let outOfBounds = 0;
  for (const group of groups) {
    const label = spawnTypeLabels[group.type - 1] ?? String(group.type);
    typeCounts[label] = (typeCounts[label] ?? 0) + 1;
    const bounds = boundsById.get(numericId);
    if (bounds && (
      group.x < bounds.minX
      || group.x >= bounds.maxX
      || group.y < bounds.minY
      || group.y >= bounds.maxY
    )) outOfBounds += 1;
  }
  const uniqueZoneMobIds = [...new Set(npcRows.map((row) => row.MobID))].sort(numericSort);
  const missingNameIds = uniqueZoneMobIds.filter((id) => !mobNameById.has(id));
  const hierarchy = hierarchyByZoneId.get(numericId);
  let parentSpawnRowsInsideOwnBounds = null;
  if (splitSet.has(numericId) && hierarchy) {
    const bounds = boundsById.get(numericId);
    const parentGroups = spawnGroupsByZone.get(String(hierarchy.id)) ?? [];
    parentSpawnRowsInsideOwnBounds = parentGroups.filter((group) => (
      group.x >= bounds.minX
      && group.x < bounds.maxX
      && group.y >= bounds.minY
      && group.y < bounds.maxY
    )).length;
  }
  return {
    rawSpawnGroupCount: groups.length,
    rawSpawnTypeCounts: typeCounts,
    rawSpawnGroupsWithinBounds: groups.length - outOfBounds,
    rawSpawnGroupsOutOfBounds: outOfBounds,
    npcLinkCount: npcRows.length,
    uniqueMobCount: uniqueZoneMobIds.length,
    missingMobNameCount: missingNameIds.length,
    missingMobNameIds: missingNameIds,
    objectSpawnsFullyMatched: objectSpawnsFullyMatchedByZone.get(zoneId) ?? 0,
    parentSpawnRowsInsideOwnBounds,
    webContentSpawnGroupCount: contentLoad.value.spawnGroupsByZone[zoneId] ?? 0,
    rawSpawnsImportedIntoWebContent: activeSet.has(numericId),
  };
}

const spawnGroupsOutOfBounds = [];
for (const group of spawnGroupTable.rows) {
  const bounds = boundsById.get(group.ZoneID);
  if (!bounds) continue;
  if (
    group.x < bounds.minX
    || group.x >= bounds.maxX
    || group.y < bounds.minY
    || group.y >= bounds.maxY
  ) {
    spawnGroupsOutOfBounds.push({
      spawnGroupId: group.SpawnGroupID,
      zoneId: group.ZoneID,
      x: round(group.x, 4),
      y: round(group.y, 4),
      type: spawnTypeLabels[group.type - 1] ?? group.type,
    });
  }
}
assertEqual('spawngroup.out-of-bounds', spawnGroupsOutOfBounds.length, 10);

const rawActiveSpawnGroupCount = spawnGroupTable.rows.filter((row) => activeSet.has(row.ZoneID)).length;
const rawNonActiveSpawnGroupCount = spawnGroupTable.rows.length - rawActiveSpawnGroupCount;
assertEqual('spawngroup.active-count', rawActiveSpawnGroupCount, 16629);
assertEqual('spawngroup.non-active-count', rawNonActiveSpawnGroupCount, 15440);

const zoningActiveSet = new Set(activeIds);
const zoningRecords = zoningLoad.value.records;
const transferScopeCounts = {
  'active-active': 0,
  'split-split': 0,
  'split-active': 0,
  'active-split': 0,
  'placeholder-or-external': 0,
};
function classifyTransfer(row) {
  const from = row.ZoneID;
  const to = row.ToZoneID;
  if (zoningActiveSet.has(from) && zoningActiveSet.has(to)) return 'active-active';
  if (splitSet.has(from) && splitSet.has(to)) return 'split-split';
  if (splitSet.has(from) && zoningActiveSet.has(to)) return 'split-active';
  if (zoningActiveSet.has(from) && splitSet.has(to)) return 'active-split';
  return 'placeholder-or-external';
}
function pairKey(left, right) {
  return [left, right].map(Number).sort(numericSort).join('-');
}
const rawActivePairSet = new Set();
const transferRowsCompact = [];
for (const row of zoningRecords) {
  const scope = classifyTransfer(row);
  transferScopeCounts[scope] += 1;
  const from = String(row.ZoneID);
  const to = String(row.ToZoneID);
  const webFrom = webArchiveActiveZoneId(row.ZoneID);
  const webTo = webArchiveActiveZoneId(row.ToZoneID);
  if (scope === 'active-active') rawActivePairSet.add(pairKey(from, to));
  let representation;
  if (scope === 'active-active') {
    representation = 'direct-active-zoning-point-retained';
  } else if (webFrom === 499 && webTo === 410 || webFrom === 410 && webTo === 499) {
    representation = 'collapsed-to-web-synthetic-499-410-membership-edge';
  } else if (scope === 'placeholder-or-external') {
    representation = 'outside-current-active-world-scope';
  } else if (webFrom !== null && webFrom === webTo) {
    representation = 'collapsed-to-parent-self-loop-not-representable';
  } else {
    representation = 'collapsed-onto-parent-edge-lossy';
  }
  transferRowsCompact.push({
    zpid: row.ZPID,
    from,
    to,
    scope,
    fromHierarchyId: hierarchyByZoneId.get(row.ZoneID)?.id == null
      ? null
      : String(hierarchyByZoneId.get(row.ZoneID).id),
    toHierarchyId: hierarchyByZoneId.get(row.ToZoneID)?.id == null
      ? null
      : String(hierarchyByZoneId.get(row.ToZoneID).id),
    webFrom,
    webTo,
    crossHierarchy: Boolean(
      hierarchyByZoneId.get(row.ZoneID)
      && hierarchyByZoneId.get(row.ToZoneID)
      && hierarchyByZoneId.get(row.ZoneID).id !== hierarchyByZoneId.get(row.ToZoneID).id,
    ),
    triggerBox: {
      minX: round(row.x_min, 4),
      minY: round(row.y_min, 4),
      minZ: round(row.z_min, 4),
      maxX: round(row.x_max, 4),
      maxY: round(row.y_max, 4),
      maxZ: round(row.z_max, 4),
    },
    delta: {
      dx: round(row.dx, 4),
      dy: round(row.dy, 4),
      dz: round(row.dz, 4),
      dh: round(row.dh, 4),
    },
    ticket: {
      required: row.need_itemid !== 0,
      itemId: row.need_itemid,
      itemType: row.need_itemtype,
      itemTypeLabel: row.needItemTypeLabel ?? null,
    },
    representation,
  });
}
assertDeepEqual('transfer.scope-counts', transferScopeCounts, {
  'active-active': 34,
  'split-split': 56,
  'split-active': 3,
  'active-split': 3,
  'placeholder-or-external': 14,
});
assertEqual('transfer.active-undirected-pairs', rawActivePairSet.size, 17);
const crossHierarchySplitEdges = transferRowsCompact.filter((row) => (
  row.crossHierarchy
  && ['split-split', 'split-active', 'active-split'].includes(row.scope)
));
assertDeepEqual(
  'transfer.cross-hierarchy-split-zpids',
  crossHierarchySplitEdges.map((row) => row.zpid).sort(numericSort),
  [77, 78],
);
assertDeepEqual(
  'transfer.410-regional-boundary-zpids',
  transferRowsCompact
    .filter((row) => ['split-active', 'active-split'].includes(row.scope))
    .map((row) => row.zpid)
    .sort(numericSort),
  [61, 62, 81, 82, 85, 86],
);
const zp111 = transferRowsCompact.find((row) => row.zpid === 111);
const zp112 = transferRowsCompact.find((row) => row.zpid === 112);
assertEqual('transfer.zp111.ticket', zp111.ticket.itemId, 2030);
assertEqual('transfer.zp112.ticket', zp112.ticket.itemId, 2031);
assertEqual('transfer.zp111.ticket-type', zp111.ticket.itemType, 2);
assertEqual('transfer.zp112.ticket-type', zp112.ticket.itemType, 2);

const syntheticWebDirections = transferRowsCompact.filter(
  (row) => row.representation === 'collapsed-to-web-synthetic-499-410-membership-edge',
);
assertEqual('transfer.synthetic-collapse-zpids', syntheticWebDirections.length, 6);

const aabbGroupsMap = new Map();
const boundsIds = [...boundsById.keys()].sort(numericSort);
for (const leftId of boundsIds) {
  const groupKey = JSON.stringify(boundsById.get(leftId));
  if (!aabbGroupsMap.has(groupKey)) aabbGroupsMap.set(groupKey, []);
  aabbGroupsMap.get(groupKey).push(String(leftId));
}
const sameAabbGroups = [...aabbGroupsMap.values()]
  .filter((group) => group.length > 1)
  .map((group) => group.sort(numericSort))
  .sort((left, right) => numericSort(left[0], right[0]));
const sameAabbByZoneId = new Map();
for (const group of sameAabbGroups) {
  for (const id of group) sameAabbByZoneId.set(Number(id), group);
}
assertEqual('aabb.equal-groups', sameAabbGroups.length, 5);

function ownershipForZone(zoneId) {
  const numericId = Number(zoneId);
  const active = activeSet.has(numericId);
  const split = splitSet.has(numericId);
  const sourceRegion = sourceAssetSet.has(numericId);
  const placeholder = placeholderSet.has(numericId);
  const market = numericId === 420;
  const hierarchy = hierarchyByZoneId.get(numericId) ?? null;
  const bounds = boundsById.get(numericId) ?? null;
  const hierarchyBounds = hierarchy ? boundsById.get(hierarchy.id) : null;
  const contains = bounds && hierarchyBounds ? boundsContain(hierarchyBounds, bounds) : null;
  const overlapPct = bounds && hierarchyBounds
    ? round(boundsOverlap(bounds, hierarchyBounds) / boundsArea(bounds), 6)
    : null;
  let ownershipLevel = 'placeholder-unassigned';
  if (activeParents.has(numericId)) ownershipLevel = 'active-parent';
  else if (active && numericId === 410) ownershipLevel = 'source-region-active-overlap';
  else if (active && !activeParents.has(numericId)) ownershipLevel = 'active-interior';
  else if (split) ownershipLevel = 'source-region-split';
  else if (market) ownershipLevel = 'market-overlay';
  return {
    ownershipLevel,
    roles: {
      activeWorld: active,
      activeParent: activeParents.has(numericId),
      activeInterior: active && !activeParents.has(numericId) && numericId !== 410,
      sourceRegionAssetBundle: sourceRegion,
      sourceRegionSplit: split,
      standaloneActiveOverlap: numericId === 410,
      marketOverlay: market,
      placeholder: placeholder,
    },
    regionHierarchyId: hierarchy ? String(hierarchy.id) : null,
    webHostWorldId: webArchiveActiveZoneId(numericId),
    webArchiveMapping:
      active ? 'playable-self'
        : market ? 'server-only-market-maps-to-410'
          : placeholder ? 'client-name-only'
            : 'legacy-split-merged-to-prefix-parent',
    boundsWithinRegionHierarchy: contains,
    boundsOverlapRatioWithRegionHierarchy: overlapPct,
    sameAabbZoneIds: sameAabbByZoneId.get(numericId) ?? [],
    sameAabbIdentityAmbiguity: (sameAabbByZoneId.get(numericId)?.length ?? 1) > 1,
  };
}

const allTerrainAnomalies = [];
for (const [id, terrain] of terrainById) {
  for (const anomaly of terrain.anomalies) {
    allTerrainAnomalies.push({ zoneId: String(id), ...anomaly });
  }
}
const terrainExtraZoneIds = [...terrainById.entries()]
  .filter(([, terrain]) => terrain.anomalies.some((anomaly) => anomaly.code === 'chunks-outside-zone-bounds'))
  .map(([id]) => id)
  .sort(numericSort);
assertDeepEqual('terrain.extra-zone-ids', terrainExtraZoneIds, [200, 405, 406, 407, 500]);
for (const [id, kind, count] of [
  [200, 'h', 100], [200, 't', 100],
  [405, 'h', 20], [405, 't', 20], [405, 'g', 20],
  [406, 'h', 20], [406, 't', 20], [406, 'g', 20],
  [407, 'h', 100], [407, 't', 100],
  [500, 'h', 100], [500, 't', 100],
]) {
  assertEqual(`terrain.extra.${id}.${kind}`, terrainById.get(id).kinds[kind].extraCount, count);
}
assertEqual(
  'terrain.extra.total',
  allTerrainAnomalies
    .filter((entry) => entry.code === 'chunks-outside-zone-bounds')
    .reduce((sum, entry) => sum + entry.count, 0),
  720,
);
assertEqual(
  'terrain.grass.missing-packages',
  [...terrainById.values()]
    .filter((terrain) => terrain.kinds.grass?.present && terrain.kinds.grass.missingExpectedCount > 0)
    .length,
  14,
);
assertEqual('terrain.304.g.missing', terrainById.get(304).kinds.g.missingExpectedCount, 1);
assertEqual('terrain.100.grass.absent', terrainById.get(100).kinds.grass.present, false);
assertEqual('terrain.405.w.absent', terrainById.get(405).kinds.w.present, false);
assertEqual('terrain.410.w.absent', terrainById.get(410).kinds.w.present, false);

const zone400 = boundsById.get(400);
const zone100 = boundsById.get(100);
const zone500 = boundsById.get(500);
assertEqual('terrain.500.extra-y-offset', terrainById.get(500).kinds.h.extraBounds.minY, 106);
assertEqual('terrain.407.extra-y-offset', terrainById.get(407).kinds.h.extraBounds.minY, 104);
assertEqual('terrain.200.extra-x-offset', terrainById.get(200).kinds.h.extraBounds.minX, 1012);
assert('bounds.400', Boolean(zone400) && Boolean(zone100) && Boolean(zone500), 'source bounds');

const worldBaseMapSummaries = mapLoad.value.worldBaseMaps.map((world) => ({
  worldZoneId: world.worldZoneId,
  worldZoneName: world.worldZoneName,
  kind: world.kind,
  policy: world.policy,
  mappingBasis: world.mappingBasis,
  worldBounds: world.worldBounds,
  expectedMemberZoneIds: world.expectedMemberZoneIds,
  layerCount: world.layers.length,
  layers: world.layers.map((layer) => ({
    sourceZoneId: layer.sourceZoneId,
    entryName: layer.entryName,
    file: layer.file,
    bounds: layer.bounds,
    localRect: layer.localRect,
    worldRect: layer.worldRect,
    placementStatus: layer.placementStatus,
  })),
  coverage: world.coverage,
}));

function terrainUnionForScope(zoneIds, parentBounds, scopeLabel) {
  const parentRect = boundsRectFromServer(parentBounds, true, `terrain-union.${scopeLabel}.bounds-chunk-align`);
  const expectedKeys = new Set();
  for (let y = parentRect.yMin; y < parentRect.yMaxExclusive; y += 1) {
    for (let x = parentRect.xMin; x < parentRect.xMaxExclusive; x += 1) {
      expectedKeys.add(`${x}:${y}`);
    }
  }
  const byKind = {};
  const kinds = new Set();
  for (const id of zoneIds) {
    const terrain = terrainById.get(id);
    if (!terrain) continue;
    for (const kind of Object.keys(terrain.coordSets)) kinds.add(kind);
  }
  for (const kind of [...kinds].sort()) {
    const union = new Set();
    let totalEntries = 0;
    let entriesInParentBounds = 0;
    for (const id of zoneIds) {
      const coords = terrainById.get(id)?.coordSets?.[kind];
      if (!coords) continue;
      totalEntries += coords.size;
      for (const key of coords) {
        const [x, y] = key.split(':').map(Number);
        if (rectContains(parentRect, x, y)) {
          entriesInParentBounds += 1;
          union.add(key);
        }
      }
    }
    const missing = [...expectedKeys].filter((key) => !union.has(key));
    byKind[kind] = {
      sourcePackageEntryCount: totalEntries,
      memberEntriesWithinParentBounds: entriesInParentBounds,
      uniqueChunksWithinParentBounds: union.size,
      missingParentChunks: missing.length,
      coverageRatio: round(union.size / expectedKeys.size, 6),
      duplicatedMemberEntriesWithinParentBounds: entriesInParentBounds - union.size,
      memberEntriesOutsideParentBounds: totalEntries - entriesInParentBounds,
    };
  }
  return {
    memberZoneIds: zoneIds,
    parentChunkRect: compactRect(parentRect),
    expectedParentChunks: expectedKeys.size,
    byKind,
  };
}

function simulateRegionResolver(parentId, sourceZoneIds, knownClusterIds) {
  const parentBounds = boundsById.get(parentId);
  const rect = boundsRectFromServer(parentBounds, true, `resolver.${parentId}.bounds-chunk-align`);
  const mappedCounts = {};
  let mapped = 0;
  let uncovered = 0;
  let targetWins = 0;
  let neighborRecovered = 0;
  let allNeighborEmpty = 0;
  let foreignHits = 0;
  const foreignHitZp = {};
  const knownSet = new Set(knownClusterIds);
  for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
    for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
      const resolved = resolveLegacyZone(zonesRecords, x, y);
      if (resolved === parentId) targetWins += 1;
      if (resolved !== 0) {
        mapped += 1;
        mappedCounts[resolved] = (mappedCounts[resolved] ?? 0) + 1;
        continue;
      }
      uncovered += 1;
      let neighborResolved = 0;
      for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const candidate = resolveLegacyZone(zonesRecords, x + dx, y + dy);
        if (candidate !== 0) {
          neighborResolved = candidate;
          break;
        }
      }
      if (neighborResolved === 0) {
        allNeighborEmpty += 1;
      } else {
        neighborRecovered += 1;
        if (!knownSet.has(neighborResolved)) {
          foreignHits += 1;
          foreignHitZp[neighborResolved] = (foreignHitZp[neighborResolved] ?? 0) + 1;
        }
      }
    }
  }
  const declared = zonesRecordById.get(parentId);
  return {
    totalChunks: rect.width * rect.height,
    boundsRect: compactRect(rect),
    declaredRecord: {
      xMin: declared.xMin,
      yMin: declared.yMin,
      width: declared.width,
      height: declared.height,
      runtimeFlags: declared.runtimeFlags,
      selectableByLegacyResolver: declared.selectableByLegacyResolver,
    },
    declaredRectMatchesBoundsRect: declaredRectEqualsBoundsRect(declared, rect),
    mappedChunks: mapped,
    unmappedChunks: uncovered,
    coverageRatio: round(mapped / (mapped + uncovered), 6),
    mappedCounts: sortedObject(new Map(Object.entries(mappedCounts).map(([key, value]) => [Number(key), value]))),
    targetRecordWinsInsideBounds: targetWins,
    neighbor37RecoveredGaps: neighborRecovered,
    neighbor37AllEmptyGaps: allNeighborEmpty,
    neighbor37ForeignZoneHits: foreignHits,
    neighbor37ForeignHitByZone: foreignHitZp,
  };
}

const regionCoverage = [];
let totalResolvedExpectedChunks = 0;
let totalResolvedUncovered = 0;
let totalNeighborRecovered = 0;
let totalNeighborEmpty = 0;
let totalForeignNeighborHits = 0;
for (const cluster of PARENT_CLUSTERS) {
  const parentBounds = boundsById.get(cluster.id);
  const world = worldBaseMapById.get(String(cluster.id));
  const worldMemberIds = world.expectedMemberZoneIds.map(Number);
  const bundleSourceIds = cluster.sourceRegionIds;
  const fullKnownIds = [...cluster.sourceRegionIds, ...cluster.activeOverlayIds];
  const resolver = simulateRegionResolver(cluster.id, cluster.sourceRegionIds, fullKnownIds);
  const parentGroups = spawnGroupsByZone.get(String(cluster.id)) ?? [];
  const sourceHitCounts = {};
  let parentRowsOutsideAllSources = 0;
  for (const row of parentGroups) {
    let hit = null;
    for (const sourceId of cluster.sourceRegionIds) {
      const b = boundsById.get(sourceId);
      if (row.x >= b.minX && row.x < b.maxX && row.y >= b.minY && row.y < b.maxY) {
        hit = sourceId;
        break;
      }
    }
    if (hit === null) parentRowsOutsideAllSources += 1;
    else sourceHitCounts[hit] = (sourceHitCounts[hit] ?? 0) + 1;
  }
  const omittedSourceIds = cluster.sourceRegionIds.filter((id) => (sourceHitCounts[id] ?? 0) === 0);
  const hierarchy = {
    hierarchyId: String(cluster.id),
    parentWorldId: String(cluster.id),
    parentWorldName: contentZoneById.get(String(cluster.id))?.name ?? null,
    sourceRegionIds: cluster.sourceRegionIds,
    activeInteriorIds: cluster.activeInteriorIds,
    activeOverlayIds: cluster.activeOverlayIds,
    worldBaseMap: {
      worldZoneId: world.worldZoneId,
      expectedMemberZoneIds: worldMemberIds,
      layerCount: world.layers.length,
      coverage: world.coverage,
    },
    environmentComposition: environmentLoad.value.layoutsByZone[String(cluster.id)],
    rawTerrainUnion: {
      worldBaseMapMembers: terrainUnionForScope(worldMemberIds, parentBounds, `${cluster.id}.worldBaseMapMembers`),
      fullHistoricBundleMembers: terrainUnionForScope(fullKnownIds, parentBounds, `${cluster.id}.fullHistoricBundleMembers`),
    },
    legacyResolver: resolver,
    spawnReconciliation: {
      parentSpawnGroupCount: parentGroups.length,
      parentRowsResolvedBySourceBounds: sourceHitCounts,
      parentRowsOutsideAllSourceBounds: parentRowsOutsideAllSources,
      omittedSourceRegionIds: omittedSourceIds,
      sourceRegionOwnGroupCounts: Object.fromEntries(
        cluster.sourceRegionIds.map((id) => [String(id), spawnGroupsByZone.get(String(id))?.length ?? 0]),
      ),
    },
    transfer: {
      rawActiveDirectedRows: transferRowsCompact.filter((row) => (
        row.scope === 'active-active'
        && (row.fromHierarchyId === String(cluster.id) || row.toHierarchyId === String(cluster.id))
      )).length,
      regionalRowsTouchingHierarchy: transferRowsCompact.filter((row) => (
        ['split-split', 'split-active', 'active-split'].includes(row.scope)
        && (row.fromHierarchyId === String(cluster.id) || row.toHierarchyId === String(cluster.id))
      )).length,
      collapsedRows: syntheticWebDirections.filter((row) => (
        row.fromHierarchyId === String(cluster.id) || row.toHierarchyId === String(cluster.id)
      )).length,
    },
  };
  hierarchy.gaps = [];
  if (omittedSourceIds.length > 0) {
    hierarchy.gaps.push({
      code: 'parent-spawns-missing-source-region',
      sourceRegionIds: omittedSourceIds,
      description: '现代父区的 SpawnGroup 空间归属没有覆盖这些旧来源地区。',
    });
  }
  for (const [scope, union] of Object.entries(hierarchy.rawTerrainUnion)) {
    const h = union.byKind.h;
    if (h && h.missingParentChunks > 0) {
      hierarchy.gaps.push({
        code: 'raw-terrain-chunk-gap',
        scope,
        missingChunks: h.missingParentChunks,
        coverageRatio: h.coverageRatio,
      });
    }
  }
  if (resolver.unmappedChunks > 0) {
    hierarchy.gaps.push({
      code: 'legacy-first-hit-chunk-gap',
      chunks: resolver.unmappedChunks,
      neighbor37Recovered: resolver.neighbor37RecoveredGaps,
      neighbor37AllEmpty: resolver.neighbor37AllEmptyGaps,
    });
  }
  regionCoverage.push(hierarchy);
  totalResolvedExpectedChunks += resolver.totalChunks;
  totalResolvedUncovered += resolver.unmappedChunks;
  totalNeighborRecovered += resolver.neighbor37RecoveredGaps;
  totalNeighborEmpty += resolver.neighbor37AllEmptyGaps;
  totalForeignNeighborHits += resolver.neighbor37ForeignZoneHits;
}
assertEqual('resolver.expected-chunks', totalResolvedExpectedChunks, 5160);
assertEqual('resolver.uncovered-chunks', totalResolvedUncovered, 2160);
assertEqual('resolver.neighbor37-recovered', totalNeighborRecovered, 1054);
assertEqual('resolver.neighbor37-empty', totalNeighborEmpty, 1106);
assertEqual('resolver.neighbor37-foreign', totalForeignNeighborHits, 31);
assertEqual('resolver.199.spawn-100-hit', regionCoverage[0].spawnReconciliation.parentRowsResolvedBySourceBounds[100] ?? 0, 0);
assertDeepEqual('resolver.199.omitted-sources', regionCoverage[0].spawnReconciliation.omittedSourceRegionIds, [100]);
assertEqual('resolver.299.foreign-hits', regionCoverage[1].legacyResolver.neighbor37ForeignZoneHits, 31);
assertEqual('resolver.transfer.active-touching-hierarchy-sum', regionCoverage.reduce(
  (sum, entry) => sum + entry.transfer.rawActiveDirectedRows,
  0,
), 46);
assertEqual('resolver.transfer.regional-touching-hierarchy-sum', regionCoverage.reduce(
  (sum, entry) => sum + entry.transfer.regionalRowsTouchingHierarchy,
  0,
), 64);
assertEqual('resolver.transfer.collapsed-touching-hierarchy-sum', regionCoverage.reduce(
  (sum, entry) => sum + entry.transfer.collapsedRows,
  0,
), 6);

const regionCoverageById = new Map(regionCoverage.map((entry) => [entry.hierarchyId, entry]));

const rows = zonesRecords.map((record) => {
  const zoneId = String(record.id);
  const numericId = record.id;
  const contentZone = contentZoneById.get(zoneId);
  const bounds = boundsById.get(numericId) ?? null;
  const zoneDataRow = rawZoneDataById.get(numericId) ?? null;
  const expectedChunkRect = bounds ? compactRect(boundsRectFromServer(bounds, false)) : null;
  const ownership = ownershipForZone(numericId);
  const terrain = terrainById.get(numericId) ?? null;
  const mapZone = mapZoneById.get(zoneId) ?? null;
  const worldBaseMap = worldBaseMapBySourceId.get(zoneId) ?? null;
  const worldLayer = worldBaseMap?.layers.find((layer) => layer.sourceZoneId === zoneId) ?? null;
  const detail = detailZoneById.get(zoneId) ?? null;
  const terrainArchive = terrainArchiveById.get(zoneId) ?? null;
  const directTobEntry = globalGrs.info.entries.find((entry) => entry.name.toLowerCase() === `/z${zoneId}.tob`);
  const aliasZoneId = TOB_SCENE_ALIAS[numericId] ?? null;
  const effectiveTobZoneId = aliasZoneId ?? numericId;
  const effectiveTob = tobZoneById.get(String(effectiveTobZoneId)) ?? null;
  const effectiveTobEntry = globalGrs.info.entries.find(
    (entry) => entry.name.toLowerCase() === `/z${effectiveTobZoneId}.tob`,
  );
  const directSceneNif = etcMainNifByZone.get(numericId) ?? null;
  const effectiveSceneZoneId = aliasZoneId ?? numericId;
  const effectiveSceneNif = etcMainNifByZone.get(effectiveSceneZoneId) ?? null;
  const directWaterNif = waterNifByZone.get(numericId) ?? null;
  const family = hierarchyByZoneId.get(numericId)?.id
    ? Math.floor(hierarchyByZoneId.get(numericId).id / 100)
    : (numericId >= 400 && numericId <= 423 ? 4 : Math.floor(numericId / 100));
  const waterFamilyRecord = waterLoad.value.placementPlan.families.find(
    (entry) => entry.loaderFamily === family,
  ) ?? null;
  const rawLayout = environmentLoad.value.rawLayoutsBySourceZone[zoneId] ?? null;
  const effectiveRawLayoutZoneId = aliasZoneId ?? numericId;
  const effectiveRawLayout = environmentLoad.value.rawLayoutsBySourceZone[String(effectiveRawLayoutZoneId)] ?? null;
  const hierarchyId = ownership.regionHierarchyId;
  const aggregateLayout = hierarchyId ? environmentLoad.value.layoutsByZone[hierarchyId] ?? null : null;
  const indoor = indoorByZone.get(zoneId) ?? null;
  const expectedServer = expectedServerTerrainSizes(numericId);
  const rawHeight = rawServerInventory.height.get(numericId) ?? null;
  const rawTinfo = rawServerInventory.tinfo.get(numericId) ?? null;
  const frozenHeight = frozenServerInventory.height.get(numericId) ?? null;
  const frozenTinfo = frozenServerInventory.tinfo.get(numericId) ?? null;
  const gameplay = gameplayForZone(zoneId);
  const inbound = transferRowsCompact.filter((row) => row.to === zoneId);
  const outbound = transferRowsCompact.filter((row) => row.from === zoneId);
  const regionalRows = transferRowsCompact.filter((row) => (
    (row.from === zoneId || row.to === zoneId)
    && ['split-split', 'split-active', 'active-split'].includes(row.scope)
  ));
  const retainedRows = transferRowsCompact.filter((row) => (
    (row.from === zoneId || row.to === zoneId) && row.scope === 'active-active'
  ));
  const syntheticRows = transferRowsCompact.filter((row) => (
    (row.from === zoneId || row.to === zoneId)
    && row.representation === 'collapsed-to-web-synthetic-499-410-membership-edge'
  ));
  const sourceBundleProfile =
    sourceAssetSet.has(numericId)
      ? numericId === 410 ? 'source-region-active-overlap' : 'source-region-split'
      : activeParents.has(numericId) ? 'active-parent'
        : placeholderSet.has(numericId) ? 'placeholder-unassigned'
          : numericId === 420 ? 'market-overlay'
            : 'active-interior';
  const directRawLayoutPresent = Boolean(rawLayout);
  const effectiveRawLayoutPresent = Boolean(effectiveRawLayout);
  const rawSpawnCount = gameplay.rawSpawnGroupCount;
  const losses = [];
  if (splitSet.has(numericId)) {
    losses.push('source-region-not-directly-enterable-in-web');
    if (rawSpawnCount > 0) losses.push('source-region-spawn-groups-excluded-from-web-content');
    if (regionalRows.length > 0) losses.push('regional-teleport-triggers-removed-from-active-direct-graph');
  }
  if (numericId === 410) {
    if (regionalRows.length > 0) losses.push('six-regional-boundary-directions-collapsed-to-synthetic-499-410');
  }
  if (ownership.sameAabbIdentityAmbiguity) losses.push('same-aabb-identity-collision');
  if (ownership.boundsWithinRegionHierarchy === false) losses.push('logical-region-hierarchy-exceeds-bounds');
  if (terrain?.anomalies.length) losses.push('terrain-chunk-set-anomalies');
  if (effectiveSceneNif && !wiredSceneIds.has(String(effectiveSceneZoneId))) {
    losses.push('raw-scene-nif-present-but-not-wired-in-web');
  }
  if (rawLayout && !['199', '299', '399', '410', '499', '599'].includes(zoneId)) {
    losses.push('raw-interior-environment-layout-not-exposed-by-modern-zone-gate');
  }
  if (expectedServer && (!frozenHeight || !frozenTinfo)) {
    losses.push('server-terrain-missing-in-frozen-import');
  }
  const coreSourceAssetsComplete = sourceAssetSet.has(numericId)
    ? Boolean(
      mapZone?.basePng
      && mapZone?.baseDds
      && detail
      && directTobEntry
      && terrain?.kinds?.h?.present
      && terrain?.kinds?.t?.present
      && terrain?.kinds?.lay?.present,
    )
    : null;
  const row = {
    zoneId,
    numericZoneId: numericId,
    order: record.order,
    name: record.name,
    clientList: {
      flags: record.flags,
      type: record.type,
      runtimeFlags: record.runtimeFlags,
      runtimeFlagsHex: `0x${record.runtimeFlags.toString(16)}`,
      runtimeBits: {
        flagA: (record.runtimeFlags & 1) !== 0,
        bit1: (record.runtimeFlags & 2) !== 0,
        bit2: (record.runtimeFlags & 4) !== 0,
        flagB: (record.runtimeFlags & 8) !== 0,
      },
      declaredChunkRect: {
        xMin: record.xMin,
        yMin: record.yMin,
        width: record.width,
        height: record.height,
        xMaxExclusive: record.xMaxExclusive,
        yMaxExclusive: record.yMaxExclusive,
      },
      selectableByLegacyResolver: record.selectableByLegacyResolver,
    },
    classification: {
      active: activeSet.has(numericId),
      split: splitSet.has(numericId),
      market: numericId === 420,
      placeholder: placeholderSet.has(numericId),
      sourceAssetRegion: sourceAssetSet.has(numericId),
      sourceBundleProfile,
    },
    ownership,
    zoneData: zoneDataRow ? {
      present: true,
      mode: zoneDataRow.Mode,
      typeMask: zoneDataRow.Type,
      bounds,
      origin: {
        x: round(zoneDataRow.x_org, 4),
        y: round(zoneDataRow.y_org, 4),
        z: round(zoneDataRow.z_org, 4),
      },
      expectedChunkRect,
      declaredRectMatchesBoundsRect: declaredRectEqualsBoundsRect(record, boundsRectFromServer(bounds, false)),
      yOffsetDeclaredMinusBoundsChunks: record.yMin - expectedChunkRect.yMin,
    } : {
      present: false,
      mode: null,
      typeMask: null,
      bounds: null,
      origin: null,
      expectedChunkRect: null,
      declaredRectMatchesBoundsRect: null,
      yOffsetDeclaredMinusBoundsChunks: null,
    },
    assets: {
      map: {
        basePng: mapZone ? { entryName: mapZone.basePng.entryName, ...mapZone.basePng.file, header: mapZone.basePng.header } : null,
        baseDds: mapZone ? { entryName: mapZone.baseDds.entryName, ...mapZone.baseDds.file, header: mapZone.baseDds.header } : null,
        mapDdsLayers: mapDdsCountsByZone[zoneId] ?? null,
        worldBaseMapId: worldBaseMap?.worldZoneId ?? null,
        worldLayer: worldLayer ? {
          localRect: worldLayer.localRect,
          worldRect: worldLayer.worldRect,
          entryName: worldLayer.entryName,
          file: worldLayer.file,
        } : null,
      },
      detail: detail ? {
        present: true,
        info: detail.info,
        chunkGrid: detail.chunkGrid,
        layerArchive: detail.layerArchive,
        stats: detail.stats,
        chunkCount: detail.chunkCount,
        baseDetailIds: detail.baseDetailIds,
        baseDetailMissing: detail.baseDetailMissing,
        detailReferenceMissing: detail.detailReferenceMissing,
      } : {
        present: false,
      },
      terrain: terrain ? {
        ...terrain,
        coordSets: undefined,
        importedArchive: terrainArchive ? {
          present: true,
          id: String(terrainArchive.id),
          chunkGrid: terrainArchive.chunkGrid,
          heightStats: terrainArchive.heightStats,
          tStats: terrainArchive.tStats,
          layerStats: terrainArchive.layerStats,
          auxiliarySurface: terrainArchive.auxiliarySurface,
          worldAlignmentStatus: terrainArchive.worldAlignment?.status ?? null,
        } : { present: false },
      } : {
        present: false,
        importedArchive: terrainArchive ? {
          present: true,
          id: String(terrainArchive.id),
        } : { present: false },
      },
      tob: {
        directEntryPresent: Boolean(directTobEntry),
        directEntry: directTobEntry ? compactEntry(directTobEntry) : null,
        aliasZoneId,
        aliasRule: aliasZoneId ? 'FUN_0057A0E0 %100==0x16 -> Zone 222' : null,
        effectiveZoneId: effectiveTob ? String(effectiveTobZoneId) : null,
        effectiveEntry: effectiveTobEntry ? compactEntry(effectiveTobEntry) : null,
        effectiveMetadata: effectiveTob ? {
          entryName: effectiveTob.entryName,
          bytes: effectiveTob.bytes,
          sha256: effectiveTob.sha256,
          recordCount: effectiveTob.recordCount,
          typeCounts: effectiveTob.typeCounts,
        } : null,
      },
      scene: {
        directNif: directSceneNif ? compactEntry(directSceneNif) : null,
        effectiveZoneId: effectiveSceneNif ? String(effectiveSceneZoneId) : null,
        effectiveNif: effectiveSceneNif ? compactEntry(effectiveSceneNif) : null,
        aliasZoneId,
        webWired: effectiveSceneNif ? wiredSceneIds.has(String(effectiveSceneZoneId)) : false,
        webModelPresent: effectiveSceneNif ? wiredModelIds.has(`z${effectiveSceneZoneId}`) : false,
      },
      water: {
        directNif: directWaterNif ? compactEntry(directWaterNif) : null,
        directNifLowCase: directWaterNif?.name ?? null,
        family: waterFamilyRecord ? waterFamilyRecord.loaderFamily : null,
        hierarchyFamily: family,
        familyNifIds: waterFamilyRecord ? waterFamilyRecord.nifIds : [],
        modernPlacementZoneId: waterFamilyRecord
          ? waterModernWorldByFamily.get(waterFamilyRecord.loaderFamily) ?? null
          : null,
        webArchiveNifPresent: waterLoad.value.nifIds.includes(`w${zoneId}`),
      },
      environment: {
        rawLayoutPresent: directRawLayoutPresent,
        rawLayout: directRawLayoutPresent ? {
          sourceFile: rawLayout.sourceFile,
          bytes: rawLayout.bytes,
          sha256: rawLayout.sha256,
          recordCount: rawLayout.recordCount,
          typeCounts: rawLayout.typeCounts,
        } : null,
        aliasRawLayoutZoneId: !directRawLayoutPresent && aliasZoneId ? aliasZoneId : null,
        effectiveRawLayoutPresent,
        effectiveRawLayout: !directRawLayoutPresent && effectiveRawLayout ? {
          sourceZoneId: effectiveRawLayout.sourceZoneId,
          sourceFile: effectiveRawLayout.sourceFile,
          bytes: effectiveRawLayout.bytes,
          sha256: effectiveRawLayout.sha256,
          recordCount: effectiveRawLayout.recordCount,
          typeCounts: effectiveRawLayout.typeCounts,
        } : null,
        parentAggregateLayoutZoneId: aggregateLayout ? aggregateLayout.zoneId : null,
        parentAggregateLayoutSourceZoneIds: aggregateLayout ? aggregateLayout.sourceZoneIds : [],
        parentAggregateContainsSourceRegion: aggregateLayout
          ? aggregateLayout.sourceZoneIds.includes(numericId)
          : false,
        webExposedModernEnvGate: ['199', '299', '399', '410', '499', '599'].includes(zoneId),
      },
      indoor: indoor ?? null,
      serverTerrain: expectedServer ? {
        expectedCells: { xRes: expectedServer.xRes, yRes: expectedServer.yRes },
        expectedHeightBytes: expectedServer.heightBytes,
        expectedTinfoBytes: expectedServer.tinfoBytes,
        rawTemp: {
          height: rawHeight,
          tinfo: rawTinfo,
          heightMatchesExpected: rawHeight ? rawHeight.bytes === expectedServer.heightBytes : null,
          tinfoMatchesExpected: rawTinfo ? rawTinfo.bytes === expectedServer.tinfoBytes : null,
        },
        frozenImport: {
          height: frozenHeight,
          tinfo: frozenTinfo,
          heightMatchesExpected: frozenHeight ? frozenHeight.bytes === expectedServer.heightBytes : null,
          tinfoMatchesExpected: frozenTinfo ? frozenTinfo.bytes === expectedServer.tinfoBytes : null,
        },
      } : null,
    },
    gameplay,
    transfer: {
      rawInboundCount: inbound.length,
      rawOutboundCount: outbound.length,
      rawActiveDirectedCount: retainedRows.length,
      rawRegionalDirectedCount: regionalRows.length,
      rawPlaceholderOrExternalCount: transferRowsCompact.filter((row) => (
        (row.from === zoneId || row.to === zoneId) && row.scope === 'placeholder-or-external'
      )).length,
      webDirectRetainedActiveDirections: retainedRows.map((row) => ({
        zpid: row.zpid,
        from: row.from,
        to: row.to,
        ticket: row.ticket,
      })),
      webSyntheticMembershipDirections: syntheticRows.map((row) => ({
        zpid: row.zpid,
        from: row.from,
        to: row.to,
        collapsedTo: '499<->410',
        representation: row.representation,
      })),
      webSyntheticGate: ['410', '499'].includes(zoneId) ? {
        pair: '499<->410',
        directions: 2,
        directZoningPoint: false,
        webDerived: false,
        basis: 'combined-zone-membership',
        membershipBox: boundsById.get(410),
      } : null,
      regionalRows: regionalRows.map((row) => ({
        zpid: row.zpid,
        from: row.from,
        to: row.to,
        scope: row.scope,
        crossHierarchy: row.crossHierarchy,
        webFrom: row.webFrom,
        webTo: row.webTo,
        triggerBox: row.triggerBox,
        delta: row.delta,
        ticket: row.ticket,
        representation: row.representation,
      })),
    },
    completeness: {
      profile: sourceBundleProfile,
      coreSourceAssetsComplete,
      webEnterable: activeSet.has(numericId),
      webArchiveActiveZoneId: webArchiveActiveZoneId(numericId),
      rawSourceIdentityRetained: Boolean(mapZone || rawLayout || effectiveRawLayout),
      sourceMapRenderedInParent: Boolean(worldBaseMap && worldLayer),
      sourceSpawnsExcludedFromWeb: splitSet.has(numericId) && rawSpawnCount > 0,
      missingExpectedAssets: [],
      knownLosses: [...new Set(losses)].sort(),
    },
  };
  return row;
});

const matrixById = new Map(rows.map((row) => [row.zoneId, row]));

assertEqual('matrix.rows', rows.length, 49);
assertEqual('matrix.core-source-complete', rows.filter((row) => row.completeness.coreSourceAssetsComplete === true).length, 30);
assertEqual('matrix.web-enterable', rows.filter((row) => row.completeness.webEnterable).length, 17);
assertEqual('matrix.source-map-layers', rows.filter((row) => row.completeness.sourceMapRenderedInParent).length, 30);
assertEqual('matrix.raw-spawn-excluded-sources', rows.filter((row) => row.completeness.sourceSpawnsExcludedFromWeb).length, 29);
assertEqual('matrix.raw-spawn-excluded-group-sum', rows
  .filter((row) => row.completeness.sourceSpawnsExcludedFromWeb)
  .reduce((sum, row) => sum + row.gameplay.rawSpawnGroupCount, 0), 15440);
assertEqual('matrix.same-aabb-zones', rows.filter((row) => row.ownership.sameAabbIdentityAmbiguity).length, 12);
assertDeepEqual('matrix.logical-hierarchy-bounds-mismatch', rows
  .filter((row) => row.ownership.boundsWithinRegionHierarchy === false)
  .map((row) => Number(row.zoneId))
  .sort(numericSort), [122, 321, 322, 520]);

const zone420 = matrixById.get('420');
const zone410 = matrixById.get('410');
const zone599 = matrixById.get('599');
assertEqual('zone420.runtime-flags', zone420.clientList.runtimeFlags, 5);
assertEqual('zone410.runtime-flags', zone410.clientList.runtimeFlags, 6);
assertEqual('zone420.active', zone420.classification.active, false);
assertEqual('zone420.transfer-rows', zone420.transfer.rawInboundCount + zone420.transfer.rawOutboundCount, 0);
assert('zone420.order-after-410', zone420.order > zone410.order, `${zone420.order} > ${zone410.order}`);
assertEqual('zone420.same-aabb410', zone420.ownership.sameAabbIdentityAmbiguity, true);
assertDeepEqual('zone420.same-aabb-set', zone420.ownership.sameAabbZoneIds, ['410', '420']);
assertEqual('zone599.y-offset', zone599.zoneData.yOffsetDeclaredMinusBoundsChunks, 10);
assertEqual('zone599.declared-equals-bounds', zone599.zoneData.declaredRectMatchesBoundsRect, false);
assertEqual('zone599.raw-resolver-neighbor-empty', regionCoverageById.get('599').legacyResolver.neighbor37AllEmptyGaps, 0);
assertEqual('zone599.tinfo-bit7', zone599.assets.serverTerrain.frozenImport.tinfo.bit7Count, 483456);

const sourceSceneMismatches = rows
  .filter((row) => row.assets.scene.directNif?.name && !row.assets.scene.webWired)
  .map((row) => Number(row.zoneId));
assert('scene.raw-present-more-than-web-wired', sourceSceneMismatches.length > 0, JSON.stringify(sourceSceneMismatches));

const parent499 = regionCoverageById.get('499');
assertEqual('resolver.499.mapped', parent499.legacyResolver.mappedChunks, 1100);
assertEqual('resolver.499.unmapped', parent499.legacyResolver.unmappedChunks, 1100);
assertEqual('resolver.499.world-members-raw-h-unique', parent499.rawTerrainUnion.worldBaseMapMembers.byKind.h.uniqueChunksWithinParentBounds, 1020);
assertEqual('resolver.499.full-bundle-raw-h-unique', parent499.rawTerrainUnion.fullHistoricBundleMembers.byKind.h.uniqueChunksWithinParentBounds, 1120);
assertEqual('resolver.199.gaps', regionCoverageById.get('199').legacyResolver.unmappedChunks, 300);
assertEqual('resolver.299.gaps', regionCoverageById.get('299').legacyResolver.unmappedChunks, 460);
assertEqual('resolver.399.gaps', regionCoverageById.get('399').legacyResolver.unmappedChunks, 300);

const webSourceFiles = [
  'gayax-web/src/reference.js',
  'gayax-web/src/client-map.js',
  'gayax-web/src/environment-assets.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/etc-zone-assets.js',
  'gayax-web/scripts/gayax-mysql-normalizer.js',
  'gayax-web/scripts/import-gayax-client-terrain.js',
];
function sourceReference(relativePath, pattern, label) {
  const absolutePath = path.join(projectRoot, relativePath);
  const bytes = fs.readFileSync(absolutePath);
  const lines = bytes.toString('utf8').split(/\r?\n/);
  const index = lines.findIndex((line) => pattern.test(line));
  assert(`source-ref.${label}`, index >= 0, `${relativePath} :: ${pattern}`);
  return {
    label,
    path: relativePath,
    line: index + 1,
    text: lines[index].trim(),
    fileBytes: bytes.length,
    fileSha256: sha256(bytes),
  };
}
const webSourceReferences = [
  sourceReference('gayax-web/src/reference.js', /const LEGACY_ZONE_PARENT_BY_PREFIX/, 'legacy-prefix-parent-map'),
  sourceReference('gayax-web/src/reference.js', /else if \(zoneId === '420'\)/, 'market-420-maps-to-410'),
  sourceReference('gayax-web/src/reference.js', /status = 'legacy-split-merged'/, 'split-marked-merged'),
  sourceReference('gayax-web/src/client-map.js', /worldZoneId: worldPlacement\?\.worldZoneId/, 'source-layer-retained-world-placement'),
  sourceReference('gayax-web/src/environment-assets.js', /export const ENVIRONMENT_ZONE_IDS/, 'modern-env-six-zone-gate'),
  sourceReference('gayax-web/src/environment-assets.js', /sourceZoneId: record\.sourceZoneId/, 'environment-record-source-id-retained'),
  sourceReference('gayax-web/src/travel-network.js', /buildCombinedZoneMappingEdge/, 'combined-499-410-web-edge'),
  sourceReference('gayax-web/src/travel-network.js', /zoningPointArchive\.graph\?\.undirectedEdges\?\.length !== 17/, 'travel-active-graph-17-edges'),
  sourceReference('gayax-web/src/etc-zone-assets.js', /export const ETC_ZONE_ASSET_IDS/, 'etc-wired-four-scenes'),
  sourceReference('gayax-web/scripts/gayax-mysql-normalizer.js', /filter\(\(row\) => playableZoneSet\.has\(row\.ZoneID\)\)/, 'web-spawn-filter-playable-only'),
  sourceReference('gayax-web/scripts/import-gayax-client-terrain.js', /DEFAULT_ZONE_IDS = \['100', '410'\]/, 'terrain-import-only-two-zones'),
];

const residualItems = [
  {
    id: 'E121-R01',
    grade: 'C',
    title: '客户端旧区 GRS 的额外 chunk 与草地缺块生成原因未闭合',
    facts: {
      extraPackages: terrainExtraZoneIds,
      extraPatterns: [
        { zoneId: 200, kinds: ['h', 't'], countEach: 100, bounds: { minX: 1012, maxX: 1021, minY: 1012, maxY: 1021 } },
        { zoneId: 405, kinds: ['h', 't', 'g'], countEach: 20, bounds: { minX: 1010, maxX: 1011, minY: 1026, maxY: 1035 } },
        { zoneId: 406, kinds: ['h', 't', 'g'], countEach: 20, bounds: { minX: 1020, maxX: 1021, minY: 1026, maxY: 1035 } },
        { zoneId: 407, kinds: ['h', 't'], countEach: 100, bounds: { minX: 1030, maxX: 1039, minY: 104, maxY: 113 } },
        { zoneId: 500, kinds: ['h', 't'], countEach: 100, bounds: { minX: 960, maxX: 969, minY: 106, maxY: 115 } },
      ],
      grassZoneCountWithMissing: [...terrainById.entries()]
        .filter(([, terrain]) => terrain.kinds.grass?.present && terrain.kinds.grass.missingExpectedCount > 0)
        .length,
    },
    whyOpen: '这些额外 chunk 的真实生成器、是否可被旧客户端引用以及是否应参与现代组合区拼接，需要编辑器/生成脚本或运行态抓取确认。',
    doNotClaim: '不能仅按旧区矩形丢弃额外 GRS 字节，也不能将它们无条件视为有效区域。',
  },
  {
    id: 'E121-R02',
    grade: 'C',
    title: '现代父区在 zones.txt 中的矩形与真实 ZoneData 不完全对应',
    facts: {
      duplicates: [199, 299, 399, 499],
      duplicateFirstChild: { 199: 100, 299: 200, 399: 300, 499: 400 },
      zone599YOffsetChunks: 10,
      targetParentWinsInsideBounds: regionCoverage.map((entry) => ({
        zoneId: Number(entry.hierarchyId),
        wins: entry.legacyResolver.targetRecordWinsInsideBounds,
      })),
    },
    whyOpen: '记录来源或生成器为何写入重复/偏移矩形未知；原版运行时如何为未命中 chunk 提供上层回退仍需运行态证据。',
    doNotClaim: '不能把 zones.txt 自记录当作父区实际 chunk 覆盖，也不能宣称未命中 chunk 最终必为空场景。',
  },
  {
    id: 'E121-R03',
    grade: 'C',
    title: '410 与 420 同 AABB 的市场身份解析需运行态判别',
    facts: {
      bounds: zone410.zoneData.bounds,
      zone410: { rangeFlags: zone410.clientList.runtimeFlags, active: true, transferRows: zone410.transfer.rawOutboundCount + zone410.transfer.rawInboundCount },
      zone420: { rangeFlags: zone420.clientList.runtimeFlags, active: false, transferRows: 0 },
      order: { 410: zone410.order, 420: zone420.order },
    },
    whyOpen: '410 的 bit1 可被旧区顺序选择器选中，420 的 bit1=false 且无端点；420 在 reference.js 中又显式映射到 410。原服务如何进入 Free Market 并选择资源仍需动态进入市场验证。',
    doNotClaim: '不能声称 420 会抢占 410；只能记录同 AABB、顺序与位字段造成的身份歧义候选。',
  },
  {
    id: 'E121-R04',
    grade: 'B',
    title: '410 与 400/403/407 的 6 条原始地区边界被 Web 合并为合成 499↔410 门',
    facts: {
      zpids: [61, 62, 81, 82, 85, 86],
      rawDirections: syntheticWebDirections.map((row) => `${row.from}->${row.to}`),
      webReplacement: '499<->410 combined-zone-membership',
    },
    whyOpen: 'Web 用整个 Zone 410 bounds 作为成员盒，丢弃了 6 个原始触发 AABB、delta 与触发方向差异；恢复需要产品实现与门点验证。',
    doNotClaim: '合成门只近似成员关系，不是 6 条原始 ZoningPoint 的等价恢复。',
  },
  {
    id: 'E121-R05',
    grade: 'B',
    title: '56 条 split↔split 与 6 条 active↔split 地区传送不进入 Web active 直达图',
    facts: {
      splitSplitDirections: 56,
      activeSplitDirections: 6,
      crossHierarchySplitPair: '408<->300 (ZPID 77/78)',
      internalSelfCollapseDirections: 54,
      crossParentCollapseDirections: 2,
    },
    whyOpen: '这些记录有完整旧区触发盒与 delta，但 split 节点不在 17 个 Web 可玩节点中；除 6 条被 499↔410 合成门粗略吸收外，其余没有地区级表现。',
    doNotClaim: '不能把 34 条 active-active 直达边说成覆盖全部 110 条 ZoningPoint。',
  },
  {
    id: 'E121-R06',
    grade: 'B',
    title: 'Web 保留来源标识，但扁平化地区可进入身份、刷点消费与传送',
    facts: {
      mapsWithSourceZoneId: mapLoad.value.maps.length,
      environmentRawLayouts: Object.keys(environmentLoad.value.rawLayoutsBySourceZone).length,
      nonActiveSpawnGroupsExcludedFromContent: 15440,
      nonActiveNpcLinksExcludedFromContent: 51008,
      parent199SourceRegionsWithZeroSpatialRows: [100],
      activeInteriorsOutsideLogicalBounds: [122, 321, 322, 520],
    },
    whyOpen: '地图归档与父区环境记录仍携带 sourceZoneId/sourceZoneIds，不能说“所有地区身份完全丢失”；但玩家进入、刷点、独立传送和多数地区内容消费已折叠到父世界。',
    doNotClaim: '不能把旧区分片视作 Web 独立可玩 Zone，也不能忽略 122/321/322/520 的逻辑归属与几何边界不一致。',
  },
  {
    id: 'E121-R07',
    grade: 'C',
    title: '客户端与服务器地形覆盖口径不一致且冻结服务端地形不完整',
    facts: {
      clientSourceTerrainPackages: 30,
      clientTerrainArchiveIds: terrainLoad.value.zones.map((zone) => String(zone.id)),
      rawServerHeightCount: rawServerInventory.height.size,
      rawServerTinfoCount: rawServerInventory.tinfo.size,
      frozenServerActiveIds: [...new Set([...frozenServerInventory.height.keys(), ...frozenServerInventory.tinfo.keys()])].sort(numericSort),
      activeMissingRawHeight: activeIds.filter((id) => !rawServerInventory.height.has(id)),
      activeMissingRawTinfo: activeIds.filter((id) => !rawServerInventory.tinfo.has(id)),
    },
    whyOpen: '客户端旧区分片 chunk、服务端融合 raw 与 Web 已导入 terrain 是三种不同产物；120/220/320/520 的冻结服务端高度/碰撞未齐，不能单靠客户端 GRS 推断服务端权威地形。',
    doNotClaim: '不能把原始 GRS 存在等同于 Web 地形或服务端权威地形已闭合。',
  },
  {
    id: 'E121-R08',
    grade: 'B',
    title: 'etc 场景 NIF 10 个 raw 场景中 Web 只接线 4 个',
    facts: {
      rawMainSceneNifs: [...etcMainNifByZone.keys()].sort(numericSort),
      webWiredSceneIds: [...wiredSceneIds].sort(numericSort),
      webWiredModelIds: [...wiredModelIds].sort(),
      aliasScenes: TOB_SCENE_ALIAS,
    },
    whyOpen: '121/131/221/222/321/420 的 raw NIF 存在但不在 etc-zone-assets 四场景接线集；122/322 共享 z222 的资源身份仍需按各自实际活跃世界分别验收。',
    doNotClaim: '不能由 etc.grs 存在或 E98 四场景接线推断全部 10 个场景可运行。',
  },
  {
    id: 'E121-R09',
    grade: 'A',
    title: '刷点/名称/对象原始表存在确定性脏数据',
    facts: {
      npcOrphanLinks: orphanNpcLinks,
      missingMobNames: missingMobNameIds.length,
      missingMobNamesInZone100: matrixById.get('100').gameplay.missingMobNameCount,
      unresolvedObjectSpawns: unresolvedObjectSpawnRows,
      spawnGroupsOutOfBounds: spawnGroupsOutOfBounds,
    },
    whyOpen: '静态表可定位缺陷，但原服务是否忽略、重映射或兜底尚未验证。',
    doNotClaim: '不能把这些行静默修复、删除或计入理想完整世界。',
  },
  {
    id: 'E121-R10',
    grade: 'B',
    title: '票券传送在 Web 中仅保留元数据而未强制消费',
    facts: {
      zp111: zp111.ticket,
      zp112: zp112.ticket,
      webPolicy: 'web-replica-temporary-allow-without-enforcing-or-consuming',
    },
    whyOpen: '199↔599 的 item 2030/2031 条件已被静态恢复，但 Web 运行时策略为临时放行。',
    doNotClaim: '不能表述为票券玩法已恢复。',
  },
  {
    id: 'E121-R11',
    grade: 'C',
    title: '本轮为只读静态矩阵，未做联网、运行态、客户端启动或动态资产验收',
    facts: {
      evidenceId: EVIDENCE_ID,
      route: ROUTE_KEY,
      generatedForDate: GENERATED_FOR_DATE,
    },
    whyOpen: '场景最终可见性、市场进入、传送实际触发、碰撞与网络同步均需后续运行态验证。',
    doNotClaim: '不能把静态 A/B 级资产事实扩展为最终玩法或渲染验收。',
  },
];

assertEqual('residual.items', residualItems.length, 11);
const assertionsBeforeSerialize = [...assertions];
const assertionIdCounts = assertionsBeforeSerialize.reduce((counts, entry) => {
  counts[entry.id] = (counts[entry.id] ?? 0) + 1;
  return counts;
}, {});
const assertionUniqueIds = new Set(assertionsBeforeSerialize.map((entry) => entry.id)).size;
const duplicateAssertionIds = Object.entries(assertionIdCounts)
  .filter(([, count]) => count > 1)
  .map(([id, count]) => ({ id, count }));
const assertionSummary = {
  total: assertionsBeforeSerialize.length,
  passed: assertionsBeforeSerialize.filter((entry) => entry.passed).length,
  failed: assertionsBeforeSerialize.filter((entry) => !entry.passed).length,
  uniqueIds: assertionUniqueIds,
};
if (assertionSummary.failed !== 0 || assertionSummary.uniqueIds !== assertionSummary.total) {
  throw new Error(`assertion summary invalid: ${stableJson({ ...assertionSummary, duplicateAssertionIds })}`);
}

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e121-zone-content-matrix-v1.schema.json',
  title: 'Gayax E121 49-Zone content and legacy-source asset integrity matrix',
  type: 'object',
  required: ['schema', 'schemaVersion', 'generatedForDate', 'rowCount', 'rows'],
  properties: {
    schema: { const: SCHEMA_ID },
    schemaVersion: { const: 1 },
    generatedForDate: { const: GENERATED_FOR_DATE },
    rowCount: { const: 49 },
    rows: {
      type: 'array',
      minItems: 49,
      maxItems: 49,
      items: { $ref: '#/$defs/zoneRow' },
    },
  },
  $defs: {
    zoneRow: {
      type: 'object',
      additionalProperties: false,
      required: ['zoneId', 'numericZoneId', 'name', 'classification', 'ownership', 'assets', 'gameplay', 'transfer', 'completeness'],
      properties: {
        zoneId: { type: 'string', pattern: '^[0-9]+$' },
        numericZoneId: { type: 'integer', minimum: 1 },
        name: { type: 'string' },
        order: { type: 'integer', minimum: 0, maximum: 48 },
        clientList: { type: 'object' },
        classification: {
          type: 'object',
          required: ['active', 'split', 'market', 'placeholder', 'sourceAssetRegion', 'sourceBundleProfile'],
        },
        ownership: {
          type: 'object',
          required: ['ownershipLevel', 'roles', 'regionHierarchyId', 'webHostWorldId', 'sameAabbZoneIds'],
        },
        zoneData: { type: 'object' },
        assets: {
          type: 'object',
          required: ['map', 'detail', 'terrain', 'tob', 'scene', 'water', 'environment', 'serverTerrain'],
        },
        gameplay: { type: 'object' },
        transfer: { type: 'object' },
        completeness: {
          type: 'object',
          required: ['profile', 'webEnterable', 'webArchiveActiveZoneId', 'knownLosses'],
        },
      },
    },
  },
};

const contract = {
  schema: `${SCHEMA_ID}-contract`,
  schemaVersion: 1,
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  purpose: '逐 Zone 记录 49 条客户端条目、30 个旧区来源资产包、5 个现代父区组合覆盖、资产/刷点/场景/传送归属及 Web 扁平化缺口。',
  canonicalCounts: {
    zonesTxtRows: 49,
    activeZones: 17,
    splitSourceRegions: 29,
    serverOnlyMarketZones: 1,
    placeholderZones: 2,
    sourceRegionAssetBundles: 30,
    modernRegionHierarchies: 5,
    webWorldBaseMaps: 6,
    etcRawMainSceneNifs: 10,
    etcWebWiredScenes: 4,
    waterRawNifs: 27,
    zoningPointRows: 110,
  },
  identityModel: {
    sourceRegionId: '旧区底图/地形/详情/TOB 原始归档与本地传送的唯一来源编号；29 个 split + 410 = 30。',
    regionHierarchyId: '按 travel-network NODE_ROLE_SPECS/EDGE_LAYOUT_SPECS 与编号家族建立的逻辑大区簇：199/299/399/499/599。不是几何包含的替代品。',
    webHostWorldId: 'reference.js 当前世界归档入口：active 为自身，split 为前缀父区，420 显式为 410，1/107 为 null。',
    ownershipLevel: [
      'active-parent',
      'active-interior',
      'source-region-split',
      'source-region-active-overlap',
      'market-overlay',
      'placeholder-unassigned',
    ],
    nonEquivalenceRule: 'regionHierarchyId、sourceRegionId、webHostWorldId 与几何 bounds 关系必须同时保留；122/321/322/520 已证明逻辑归属不完全被 bounds 包含。',
  },
  terrainRules: {
    chunkWorldUnits: SERVER_CHUNK_WORLD_UNITS,
    originChunk: WORLD_ORIGIN_CHUNK,
    formula: 'chunk = serverWorld / 500 + 1000; clientWorld = serverLocal * 20; clientChunkSize = 10000',
    expectedSizeRules: {
      xRes: 'round((bounds.width / 1.5625) / 5)',
      yRes: 'round((bounds.height / 1.5625) / 5)',
      heightBytes: '(xRes + 1) * (yRes + 1) * 2',
      tinfoBytes: 'xRes * yRes',
    },
    neighborOffsets: NEIGHBOR_OFFSETS,
    legacyResolver: '按 zones.txt 文件顺序，首个 runtimeFlags bit1 为真且 chunk 位于声明矩形的记录胜出。',
  },
  transferRules: {
    rawArchive: 'NewWorld.ZoningPoint 110 条活跃物理行。',
    activeScope: '仅两端皆在当前 17 个 active Zone 的记录直接进入 Web 直达图（34 条有向 / 17 条无向）。',
    webSyntheticEdge: 'Web 明示构造 499↔410 combined-zone-membership 门，不是原始 ZoningPoint 行。',
    regionScope: '涉及 split 地区的 62 条有向记录必须保留来源身份、触发盒、delta 与票券语义。',
  },
  webFlatteningContract: {
    retained: [
      'gayax-client-map.json.worldBaseMaps layer.sourceZoneId/sourceBounds',
      'gayax-environment.json layouts sourceZoneIds 与逐记录 sourceZoneId',
      '30 个旧区底图/详情/地形/TOB 原始归档',
      '17 个 active 节点的 34 条原始 direct ZoningPoint 有向边',
    ],
    flattenedOrDropped: [
      'split 源区在 reference.js 标为 legacy-split-merged，不可独立进入',
      'Web content.spawnGroups 仅收 17 active Zone，15,440 条 split SpawnGroup 与 51,008 条 NPC link 未进入内容运行时',
      '56 split-split + 6 active-split 原始传送不进入 active 直达图；其中 6 条 410 边界仅被合成为 499↔410',
      'environment.js 只暴露 6 个现代环境门，11 个 active interior 缺少 modern env gate',
      'client-terrain.json 仅导入 100/410，不能表示全部 30 个来源资产与父区覆盖',
      'etc-zone-assets 仅接线 4 个场景，10 个 raw 主场景中 6 个未接线',
    ],
  },
  evidenceGrades: {
    A: '原始字节/表/GRS/ZoneData 直接计数、哈希与确定性解析。',
    B: '基于 A 的归档映射、37 邻域推演、Web 扁平化对照；不冒充原版运行态。',
    C: '运行时目标、故障注入、市场/额外 chunk 生成原因与最终可见性未闭合项。',
  },
  readbackContract: {
    deterministic: true,
    byteExact: true,
    manifestSelfExcluded: 'manifest.json',
    expectedTopLevelFiles: OUTPUT_NAMES,
    noSymlinks: true,
    noUnexpectedTopLevelEntries: true,
  },
  readonlyBoundary: {
    staticOnly: true,
    runtimeClaim: false,
    network: false,
    serviceStartStop: false,
    databaseSession: false,
    originalAssetsModified: false,
    productRuntimeModified: false,
    sharedIndexesModified: false,
    csvModified: false,
    roadmapModified: false,
    scorecardModified: false,
    gitMutated: false,
  },
};

const coverage = {
  schema: `${SCHEMA_ID}-coverage`,
  schemaVersion: 1,
  evidenceId: EVIDENCE_ID,
  generatedForDate: GENERATED_FOR_DATE,
  summary: {
    classifications: {
      active: rows.filter((row) => row.classification.active).length,
      split: rows.filter((row) => row.classification.split).length,
      market: rows.filter((row) => row.classification.market).length,
      placeholder: rows.filter((row) => row.classification.placeholder).length,
    },
    ownershipLevels: rows.reduce((counts, row) => {
      counts[row.ownership.ownershipLevel] = (counts[row.ownership.ownershipLevel] ?? 0) + 1;
      return counts;
    }, {}),
    coreSourceAssetBundlesComplete: rows.filter((row) => row.completeness.coreSourceAssetsComplete === true).length,
    sourceMapLayersRendered: rows.filter((row) => row.completeness.sourceMapRenderedInParent).length,
    terrain: {
      packages: terrainById.size,
      extraChunkPackages: terrainExtraZoneIds.length,
      packagesWithAnyAnomaly: new Set(allTerrainAnomalies.map((entry) => entry.zoneId)).size,
      grassPackagesWithMissing: [...terrainById.entries()]
        .filter(([, terrain]) => terrain.kinds.grass?.present && terrain.kinds.grass.missingExpectedCount > 0)
        .length,
      totalExtraChunkEntries: allTerrainAnomalies
        .filter((entry) => entry.code === 'chunks-outside-zone-bounds')
        .reduce((sum, entry) => sum + entry.count, 0),
    },
    resolver: {
      expectedChunks: totalResolvedExpectedChunks,
      uncoveredChunks: totalResolvedUncovered,
      neighbor37Recovered: totalNeighborRecovered,
      neighbor37AllEmpty: totalNeighborEmpty,
      neighbor37ForeignHits: totalForeignNeighborHits,
    },
    gameplay: {
      spawnGroups: spawnGroupTable.rows.length,
      activeSpawnGroups: rawActiveSpawnGroupCount,
      nonActiveSpawnGroupsExcludedFromWebContent: rawNonActiveSpawnGroupCount,
      npcSpawnRows: npcSpawnTable.rows.length,
      npcOrphanRows: orphanNpcLinks.length,
      uniqueMobs: uniqueMobIds.size,
      missingMobNames: missingMobNameIds.length,
      objectSpawnRows: objectSpawnTable.rows.length,
      objectSpawnFullyMatched: objectSpawnTable.rows.length - unresolvedObjectSpawnRows.length,
      objectSpawnUnresolved: unresolvedObjectSpawnRows.length,
      spawnGroupsOutOfBounds: spawnGroupsOutOfBounds.length,
    },
    transfer: {
      rawRows: transferRowsCompact.length,
      scopes: transferScopeCounts,
      directActiveDirectionsInWeb: 34,
      webSyntheticDirections: 2,
      regionalDirectionsDroppedFromDirectGraph: 62,
      regionalDirectionsCollapsedToSynthetic499410: 6,
      crossHierarchyRegionalDirections: 2,
      ticketRequiredDirections: transferRowsCompact.filter((row) => row.ticket.required).length,
    },
    rawServerTerrain: {
      rawHeightFiles: rawServerInventory.height.size,
      rawTinfoFiles: rawServerInventory.tinfo.size,
      frozenHeightFiles: frozenServerInventory.height.size,
      frozenTinfoFiles: frozenServerInventory.tinfo.size,
      ignoredHohoLogs: {
        raw: rawServerInventory.ignoredHohoCount,
        frozen: frozenServerInventory.ignoredHohoCount,
      },
    },
  },
  regionHierarchies: regionCoverage,
  worldBaseMaps: worldBaseMapSummaries,
  sameAabbGroups,
  standalone410: {
    worldBaseMap: worldBaseMapSummaries.find((world) => world.worldZoneId === '410'),
    worldBaseMapId: '410',
    worldBaseMapKind: 'standalone-base-map',
    presentIn499WorldBaseMapLayers: false,
    aabbInside499WorldBounds: true,
    zoneId: '410',
    active: true,
    sourceRegionAssetBundle: true,
    regionHierarchyId: '499',
    geometricOverlap: {
      within499: true,
      sameAabb420: true,
      sameAabbGroup: ['410', '420'],
    },
    water: {
      directNifPresent: false,
      hierarchyFamily: 4,
      note: '410 不在 water.grs 的 27 个 NIF 中，也不在现代 water placement 的 5 个 family 宿主区内。',
    },
    note: '410 拥有独立世界底图 410，同时其 AABB 位于 499 世界几何范围内并属于 499 逻辑父区；它不是 499 底图 mosaic 的成员层。',
  },
  market420: {
    zoneId: '420',
    active: false,
    bounds: zone420.zoneData.bounds,
    sameAabbAs410: true,
    runtimeFlags: zone420.clientList.runtimeFlags,
    bit1Selectable: zone420.clientList.runtimeBits.bit1,
    zoningPointRows: 0,
    rawSceneNif: zone420.assets.scene.directNif,
    indoor: zone420.assets.indoor,
    webArchiveActiveZoneId: zone420.ownership.webHostWorldId,
    webSceneWired: false,
    terrainRawPresent: false,
    note: '同 AABB 与顺序/位字段表明 420 是身份歧义候选，不表示 420 会抢占 410。',
  },
  activeInteriorIdentityChecks: rows
    .filter((row) => row.classification.active && !activeParents.has(row.numericZoneId) && row.numericZoneId !== 410)
    .map((row) => ({
      zoneId: row.zoneId,
      logicalHierarchyId: row.ownership.regionHierarchyId,
      boundsWithinLogicalHierarchy: row.ownership.boundsWithinRegionHierarchy,
      overlapRatio: row.ownership.boundsOverlapRatioWithRegionHierarchy,
      sameAabbZoneIds: row.ownership.sameAabbZoneIds,
      sceneNif: row.assets.scene.effectiveNif,
      webSceneWired: row.assets.scene.webWired,
      rawLayoutPresent: row.assets.environment.rawLayoutPresent,
      rawLayoutAliasZoneId: row.assets.environment.aliasRawLayoutZoneId,
      indoorPresent: Boolean(row.assets.indoor),
    })),
};

function textManifest(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function inventoryEvidence(inventory) {
  return {
    label: inventory.label,
    rootExists: inventory.rootExists,
    ignoredHohoCount: inventory.ignoredHohoCount,
    height: [...inventory.height.entries()]
      .sort(([left], [right]) => left - right)
      .map(([id, entry]) => ({ zoneId: String(id), ...entry })),
    tinfo: [...inventory.tinfo.entries()]
      .sort(([left], [right]) => left - right)
      .map(([id, entry]) => ({ zoneId: String(id), ...entry })),
  };
}

function markdownCell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replace(/\r?\n/g, '<br>');
}

function markdownCodeList(values) {
  return values.length > 0 ? values.map((value) => `\`${value}\``).join(', ') : '—';
}

const matrixDocument = {
  schema: SCHEMA_ID,
  schemaVersion: 1,
  artifact: 'gayax-e121-zone-content-matrix',
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  rowCount: rows.length,
  summary: coverage.summary,
  rows,
};

const assertionsDocument = {
  schema: `${SCHEMA_ID}-assertions`,
  schemaVersion: 1,
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  summary: assertionSummary,
  assertions: assertionsBeforeSerialize,
};

const residualGradeCounts = residualItems.reduce((counts, item) => {
  counts[item.grade] = (counts[item.grade] ?? 0) + 1;
  return counts;
}, {});
const residualsDocument = {
  schema: `${SCHEMA_ID}-residuals`,
  schemaVersion: 1,
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  summary: {
    total: residualItems.length,
    open: residualItems.length,
    byGrade: residualGradeCounts,
  },
  items: residualItems,
};

const schemaText = stableJson(schema);
const contractText = stableJson(contract);
const matrixText = stableJson(matrixDocument);
const coverageText = stableJson(coverage);
const assertionsText = stableJson(assertionsDocument);
const residualsText = stableJson(residualsDocument);

const schemaManifest = textManifest(`${outputDirectoryRelative}/schema.json`, schemaText);
const contractManifest = textManifest(`${outputDirectoryRelative}/contract.json`, contractText);
const matrixManifest = textManifest(`${outputDirectoryRelative}/matrix.json`, matrixText);
const coverageManifest = textManifest(`${outputDirectoryRelative}/coverage.json`, coverageText);
const assertionsManifest = textManifest(`${outputDirectoryRelative}/assertions.json`, assertionsText);
const residualsManifest = textManifest(`${outputDirectoryRelative}/residuals.json`, residualsText);

const sourceAssetBundleRows = rows.filter((row) => row.classification.sourceAssetRegion);
const evidence = {
  schema: `${SCHEMA_ID}-evidence`,
  schemaVersion: 1,
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  purpose: '保存 E121 49 Zone / 30 旧区来源资产 / 5 现代父区矩阵的全部输入哈希、原始计数、静态推演、Web 接线证据与断言摘要。',
  inputCount: inputRegistry.length,
  inputs: inputRegistry
    .map((entry) => ({
      role: entry.role,
      logicalPath: entry.logicalPath,
      bytes: entry.bytes,
      sha256: entry.sha256,
    }))
    .sort((left, right) => left.logicalPath.localeCompare(right.logicalPath)),
  rawServerTerrain: {
    raw: inventoryEvidence(rawServerInventory),
    frozen: inventoryEvidence(frozenServerInventory),
  },
  sourceAssetBundles: {
    total: sourceAssetBundleRows.length,
    coreCompleteCount: sourceAssetBundleRows.filter((row) => row.completeness.coreSourceAssetsComplete).length,
    zoneIds: sourceAssetBundleRows.map((row) => row.zoneId),
    rows: sourceAssetBundleRows.map((row) => ({
      zoneId: row.zoneId,
      profile: row.classification.sourceBundleProfile,
      coreSourceAssetsComplete: row.completeness.coreSourceAssetsComplete,
      mapBasePngPresent: Boolean(row.assets.map.basePng),
      mapBaseDdsPresent: Boolean(row.assets.map.baseDds),
      detailPresent: row.assets.detail.present,
      tobDirectEntryPresent: row.assets.tob.directEntryPresent,
      terrainPresentKinds: row.assets.terrain.presentKinds ?? [],
      sourceMapRenderedInParent: row.completeness.sourceMapRenderedInParent,
      sceneDirectNif: row.assets.scene.directNif?.name ?? null,
      sceneEffectiveNif: row.assets.scene.effectiveNif?.name ?? null,
      waterDirectNif: row.assets.water.directNif?.name ?? null,
    })),
  },
  webEvidence: {
    sourceReferences: webSourceReferences,
    etc: {
      rawMainSceneNifs: [...etcMainNifByZone.entries()]
        .sort(([left], [right]) => left - right)
        .map(([zoneId, entry]) => ({ zoneId: String(zoneId), name: entry.name, size: entry.size })),
      archiveZoneIds: etcLoad.value.zones.map((zone) => zone.zoneId),
      wiredSceneIds: [...wiredSceneIds].sort(numericSort),
      wiredModelIds: [...wiredModelIds].sort(),
    },
    water: {
      rawNifIds: [...waterNifByZone.keys()].sort(numericSort).map(String),
      placementFamilies: waterLoad.value.placementPlan.families,
      modernZones: waterLoad.value.placementPlan.modernZones,
      missingModernZoneIds: waterLoad.value.placementPlan.missingModernZoneIds,
    },
    environment: {
      rawLayoutSourceZoneIds: Object.keys(environmentLoad.value.rawLayoutsBySourceZone).sort(numericSort),
      modernLayoutZoneIds: Object.keys(environmentLoad.value.layoutsByZone).sort(numericSort),
      modernEnvGateIds: ['199', '299', '399', '410', '499', '599'],
    },
    terrain: {
      importedArchiveZoneIds: terrainLoad.value.zones.map((zone) => String(zone.id)).sort(numericSort),
    },
    content: {
      archiveZoneCount: contentLoad.value.zones.length,
      playableZoneIds: [...activeSet].sort(numericSort),
      spawnGroupCount: contentLoad.value.spawnGroupCount,
      objectSpawnCount: contentLoad.value.objectSpawnCount,
      spawnGroupsByZone: contentLoad.value.spawnGroupsByZone,
      objectSpawnsByZone: contentLoad.value.objectSpawnsByZone,
    },
  },
  findings: [
    {
      id: 'E121-F01',
      grade: 'A',
      statement: 'zones.txt 共 49 条：17 active、29 split 来源区、1 个仅服务端市场 420、2 个占位 1/107。',
      values: {
        classification: coverage.summary.classifications,
        activeIds,
        splitIds,
        placeholderIds: PLACEHOLDER_IDS,
      },
    },
    {
      id: 'E121-F02',
      grade: 'A',
      statement: '30 个来源资产包（29 split + 410）核心包完整，30/30 均有父世界底图 mosaic 层。',
      values: {
        sourceAssetIds,
        coreSourceAssetBundlesComplete: coverage.summary.coreSourceAssetBundlesComplete,
        sourceMapLayersRendered: coverage.summary.sourceMapLayersRendered,
        sameAabbGroups,
      },
    },
    {
      id: 'E121-F03',
      grade: 'A',
      statement: '30 个 GRS 地形包逐 chunk/kind 扫描发现额外 chunk 包、304 g 缺块与 100/405/410 的特定层缺失。',
      values: coverage.summary.terrain,
      terrainAnomalies: allTerrainAnomalies,
    },
    {
      id: 'E121-F04',
      grade: 'B',
      statement: '5 个现代父区按 zones.txt 首命中仅覆盖 3000/5160 个边界内 chunk；37 邻域可恢复 1054 个，仍有 1106 个全空缺口。',
      values: {
        resolver: coverage.summary.resolver,
        perHierarchy: regionCoverage.map((entry) => ({
          hierarchyId: entry.hierarchyId,
          mappedChunks: entry.legacyResolver.mappedChunks,
          unmappedChunks: entry.legacyResolver.unmappedChunks,
          neighbor37RecoveredGaps: entry.legacyResolver.neighbor37RecoveredGaps,
          neighbor37AllEmptyGaps: entry.legacyResolver.neighbor37AllEmptyGaps,
          neighbor37ForeignZoneHits: entry.legacyResolver.neighbor37ForeignZoneHits,
        })),
      },
    },
    {
      id: 'E121-F05',
      grade: 'A',
      statement: '原始刷点/名称/对象表共 32,069 个 SpawnGroup、107,559 条 NPCSpawn、2,378 条 ObjectSpawn，并定位 2/197/2/10 类脏数据。',
      values: coverage.summary.gameplay,
    },
    {
      id: 'E121-F06',
      grade: 'A',
      statement: '110 条 ZoningPoint 拆分为 34 active-active、56 split-split、3 split-active、3 active-split、14 占位/外部；仅 34 条 active-active 直达 Web。',
      values: coverage.summary.transfer,
    },
    {
      id: 'E121-F07',
      grade: 'B',
      statement: 'Web 地图与环境归档仍保留来源 Zone ID，但进入、刷点、传送、地形导入与场景接线消费被折叠到父世界。',
      values: {
        mapsWithSourceZoneId: mapLoad.value.maps.length,
        environmentRawLayouts: Object.keys(environmentLoad.value.rawLayoutsBySourceZone).length,
        sourceSpawnsExcludedFromWeb: rawNonActiveSpawnGroupCount,
        npcLinksExcludedFromWeb: rawNonActiveSpawnGroupCount > 0 ? 51008 : 0,
        etcRawSceneNifs: etcMainNifByZone.size,
        etcWebWiredScenes: wiredSceneIds.size,
      },
    },
    {
      id: 'E121-F08',
      grade: 'A',
      statement: 'etc.grs 有 10 个主场景 NIF，Web 只接线 4 个；water.grs 有 27 个 NIF，410/405/408 无直接水场景。',
      values: {
        rawMainSceneNifZoneIds: [...etcMainNifByZone.keys()].sort(numericSort),
        webWiredSceneIds: [...wiredSceneIds].sort(numericSort),
        sourceSceneMismatches,
        rawWaterNifZoneIds: [...waterNifByZone.keys()].sort(numericSort),
      },
    },
    {
      id: 'E121-F09',
      grade: 'B',
      statement: '410 是独立世界底图并拥有 499 逻辑归属；420 与 410 同 AABB 但 flags/顺序/端点不同；599 声明矩形相对 ZoneData Y 偏移 +10 chunks。',
      values: {
        standalone410: coverage.standalone410,
        market420: coverage.market420,
        zone599: {
          yOffsetDeclaredMinusBoundsChunks: zone599.zoneData.yOffsetDeclaredMinusBoundsChunks,
          declaredRectMatchesBoundsRect: zone599.zoneData.declaredRectMatchesBoundsRect,
        },
      },
    },
    {
      id: 'E121-F10',
      grade: 'B',
      statement: '地区级进入、地区级传送、split SpawnGroup、旧区地形/场景消费均被现代父区扁平化；来源 ID 仅部分保留在 map/environment 归档中。',
      values: {
        knownLossCounts: rows.reduce((counts, row) => {
          for (const loss of row.completeness.knownLosses) {
            counts[loss] = (counts[loss] ?? 0) + 1;
          }
          return counts;
        }, {}),
        activeInteriorsOutsideLogicalBounds: [122, 321, 322, 520],
      },
    },
  ],
  artifactManifestsExcludingEvidenceAndManifest: {
    schema: schemaManifest,
    contract: contractManifest,
    matrix: matrixManifest,
    coverage: coverageManifest,
    assertions: assertionsManifest,
    residuals: residualsManifest,
  },
  assertionSummary,
};
const evidenceText = stableJson(evidence);
const evidenceManifest = textManifest(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptManifest = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptBuffer.toString('utf8')),
  sha256: sha256(scriptBuffer),
};

const preManifestManifests = {
  'schema.json': schemaManifest,
  'contract.json': contractManifest,
  'matrix.json': matrixManifest,
  'coverage.json': coverageManifest,
  'evidence.json': evidenceManifest,
  'assertions.json': assertionsManifest,
  'residuals.json': residualsManifest,
};
const manifest = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  artifact: 'gayax-e121-zone-content-matrix-manifest',
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  generatedBy: scriptRelativePath,
  script: scriptManifest,
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  report: {
    path: reportRelativePath,
    readbackRequired: true,
    manifestHashIncluded: true,
    reportSelfHashIncluded: false,
  },
  artifacts: preManifestManifests,
  counts: {
    zones: rows.length,
    activeZones: activeIds.length,
    splitSourceRegions: splitIds.length,
    sourceAssetBundles: sourceAssetBundleRows.length,
    modernRegionHierarchies: regionCoverage.length,
    zoningPointRows: transferRowsCompact.length,
    assertions: assertionSummary.total,
    residuals: residualItems.length,
  },
  readbackContract: {
    deterministic: true,
    byteExact: true,
    checkedJsonFiles: OUTPUT_NAMES.length,
    checkedReportFiles: 1,
    manifestIncludesSelf: false,
    manifestIncludesReportHash: false,
    reportIncludesManifestHash: true,
    unexpectedTopLevelEntriesForbidden: true,
    symlinksForbidden: true,
  },
  readonlyBoundary: contract.readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'schema.json': schemaText,
  'contract.json': contractText,
  'matrix.json': matrixText,
  'coverage.json': coverageText,
  'evidence.json': evidenceText,
  'assertions.json': assertionsText,
  'residuals.json': residualsText,
  'manifest.json': manifestText,
};
const outputNames = Object.keys(outputTexts);
if (outputNames.join(',') !== OUTPUT_NAMES.join(',')) {
  throw new Error(`unexpected output name set: ${outputNames.join(',')}`);
}
const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, { buffer, bytes: buffer.length, sha256: sha256(buffer) }];
  }),
);

function renderReport() {
  const lines = [];
  const append = (...items) => lines.push(...items);
  const artifactRows = outputNames.map((fileName) => (
    `| \`${outputDirectoryRelative}/${fileName}\` | ${serializedOutputs[fileName].bytes.toLocaleString('en-US')} | \`${serializedOutputs[fileName].sha256}\` |`
  ));
  const webReferenceRows = webSourceReferences.map((reference) => (
    `| ${markdownCell(reference.label)} | \`${markdownCell(reference.path)}:${reference.line}\` | ${markdownCell(reference.text)} |`
  ));
  const hierarchyRows = regionCoverage.map((entry) => {
    const worldUnion = entry.rawTerrainUnion.worldBaseMapMembers.byKind.h;
    const fullUnion = entry.rawTerrainUnion.fullHistoricBundleMembers.byKind.h;
    return `| ${entry.hierarchyId} | ${markdownCodeList(entry.sourceRegionIds.map(String))} | ${entry.worldBaseMap.coverage.layerCount}/${entry.worldBaseMap.expectedMemberZoneIds.length} · ${entry.worldBaseMap.coverage.coverageRatio} | ${worldUnion.uniqueChunksWithinParentBounds}/${worldUnion.missingParentChunks + worldUnion.uniqueChunksWithinParentBounds} | ${fullUnion.uniqueChunksWithinParentBounds}/${fullUnion.missingParentChunks + fullUnion.uniqueChunksWithinParentBounds} | ${entry.legacyResolver.mappedChunks}/${entry.legacyResolver.totalChunks} | ${entry.legacyResolver.neighbor37RecoveredGaps}/${entry.legacyResolver.neighbor37AllEmptyGaps}/${entry.legacyResolver.neighbor37ForeignZoneHits} | ${entry.spawnReconciliation.parentSpawnGroupCount} · omitted ${markdownCodeList(entry.spawnReconciliation.omittedSourceRegionIds.map(String))} | ${entry.transfer.rawActiveDirectedRows}/${entry.transfer.regionalRowsTouchingHierarchy}/${entry.transfer.collapsedRows} |`;
  });
  const activeRows = rows
    .filter((row) => row.classification.active)
    .map((row) => `| ${row.zoneId} | ${markdownCell(row.name)} | ${row.ownership.regionHierarchyId} | ${row.ownership.boundsWithinRegionHierarchy === null ? '—' : row.ownership.boundsWithinRegionHierarchy} | ${row.assets.scene.effectiveNif?.name ?? '—'} | ${row.assets.scene.webWired ? '接线' : '未接线'} | ${row.gameplay.rawSpawnGroupCount} | ${row.assets.environment.rawLayoutPresent ? '有' : '无'} | ${markdownCodeList(row.completeness.knownLosses)} |`);
  const residualSections = residualItems.flatMap((item) => [
    `### ${item.id}（${item.grade} 级）${item.title}`,
    '',
    '```json',
    JSON.stringify(item.facts, null, 2),
    '```',
    '',
    `- 未闭合原因：${item.whyOpen}`,
    `- 不可宣称：${item.doNotClaim}`,
    '',
  ]);
  const matrixRows = rows.map((row) => {
    const scene = row.assets.scene.effectiveNif?.name ?? '—';
    const mapLayer = row.assets.map.worldBaseMapId
      ? `${row.assets.map.worldBaseMapId}${row.assets.map.worldLayer ? '' : ' (无层)'}`
      : '—';
    return `| ${row.zoneId} | ${markdownCell(row.name)} | ${row.classification.sourceBundleProfile} | ${row.ownership.ownershipLevel} | ${row.ownership.regionHierarchyId ?? '—'} | ${row.ownership.webHostWorldId ?? '—'} | ${mapLayer} | ${(row.assets.terrain.presentKinds ?? []).join('/') || '—'} | ${scene}${row.assets.scene.webWired ? ' ✓' : ''} | ${row.gameplay.rawSpawnGroupCount} | ${row.gameplay.npcLinkCount} | ${row.transfer.rawInboundCount}/${row.transfer.rawOutboundCount} | ${row.completeness.coreSourceAssetsComplete === null ? '—' : (row.completeness.coreSourceAssetsComplete ? '完整' : '缺口')} | ${markdownCodeList(row.completeness.knownLosses)} |`;
  });

  append(
    '# RR-06-U02 / E121：49 Zone 地区内容与旧区分片场景资产完整性矩阵',
    '',
    `- 证据编号：\`${EVIDENCE_ID}\`；路线：\`${ROUTE_KEY}\`；生成日期：\`${GENERATED_FOR_DATE}\``,
    `- 范围：只读静态解析 \`zones.txt\` 49 条、30 个旧区来源资产包、5 个现代父区、MySQL 原始表、客户端 GRS 与 Web 归档/接线代码。`,
    `- 结论等级：A（原始字节/表/GRS 计数）+ B（归档映射、37 邻域推演、Web 扁平化对照）；C 级未闭合项单列于 C 节。`,
    `- 断言：\`${assertionSummary.passed}/${assertionSummary.total}\` 全通过，唯一 ID \`${assertionSummary.uniqueIds}\`。`,
    '',
    '## 结论摘要',
    '',
    `- **49 Zone 分层**：17 active + 29 split 来源区 + 420 仅服务端市场 + 1/107 占位。`,
    `- **30 个来源资产包**（29 split + 410）：核心底图/详情/TOB/地形 \`${coverage.summary.coreSourceAssetBundlesComplete}/30\` 完整，父世界底图 mosaic 渲染 \`${coverage.summary.sourceMapLayersRendered}/30\`。`,
    `- **身份保留但玩法扁平化**：\`gayax-client-map.json\` 与 \`gayax-environment.json\` 仍保留 \`sourceZoneId/sourceZoneIds\`；但地区级进入、地区传送、split 刷点、旧区地形导入与多数场景接线均被折叠到 199/299/399/499/599 父世界。`,
    `- **地形/覆盖**：30 个 GRS 包中 5 个含界外额外 chunk（200/405/406/407/500），304 缺 1 个 \`g\`；37 邻域后父区仍有 1106 个全空 chunk。`,
    `- **刷点与传送**：原始 32,069 个 SpawnGroup 中 15,440 个非 active 未进入 Web 内容；110 条 ZoningPoint 中仅 34 条 active-active 进入直达图，6 条 410 边界被合成为单一 499↔410 门。`,
    '- **未宣称**：本报告不把静态 A/B 事实扩展为运行态可见性、市场身份、传送触发、碰撞或网络同步验收。',
    '',
    '## A. 原始证据矩阵',
    '',
    '### A1. 输入与基础计数',
    '',
    `- 注册输入文件：\`${inputRegistry.length}\`（含 49 Zone 清单、30 来源 GRS、7 全局/分类 GRS、MySQL 表与已归档 JSON）。`,
    `- \`zones.txt\`：\`${zonesRaw.meta.bytes}\` B / \`${zonesRaw.meta.sha256}\`，49 条。`,
    `- \`ZoneData\`：\`${zoneDataTable.rows.length}\` 行 / \`${zoneDataTable.recordLength}\` B；49 条中有 47 条存在，1/107 不存在。`,
    `- \`ZoningPoint\`：\`${zoningTable.rows.length}\` 行；\`${JSON.stringify(transferScopeCounts)}\`。`,
    `- \`SpawnGroup\`：\`${spawnGroupTable.rows.length}\` 行（active \`${rawActiveSpawnGroupCount}\` / 非 active \`${rawNonActiveSpawnGroupCount}\`）。`,
    `- \`NPCSpawn\`：\`${npcSpawnTable.rows.length}\` 行，孤儿链接 \`${orphanNpcLinks.length}\`，唯一 Mob \`${uniqueMobIds.size}\`，缺名 \`${missingMobNameIds.length}\`。`,
    `- \`ObjectSpawn\`：\`${objectSpawnTable.rows.length}\` 行，完整 join \`${objectSpawnTable.rows.length - unresolvedObjectSpawnRows.length}\`，未闭合 \`${unresolvedObjectSpawnRows.length}\`。`,
    '',
    '### A2. GRS、地形与静态服务端地形',
    '',
    '- 全局/分类包：`info.grs` 39 项、`map_png.grs` 30 项、`map_dds.grs` 125 项、`detailinfo_dds.grs` 30 项、`detailmap_dds.grs` 268 项、`etc.grs` 66 项（10 主场景 NIF）、`water.grs` 27 项（27 NIF）。',
    `- 来源地形包：\`${terrainById.size}\`；额外 chunk 包：\`${markdownCodeList(terrainExtraZoneIds.map(String))}\`；结构化异常包总数：\`${coverage.summary.terrain.packagesWithAnyAnomaly}\`（界外 chunk；304 的 \`g\` 缺块另列）；界外额外 chunk 条目：\`${coverage.summary.terrain.totalExtraChunkEntries}\`；草地缺块包：\`${coverage.summary.terrain.grassPackagesWithMissing}\`。`,
    '- 已知特殊层：`100` 无 `grass`；`405`、`410` 无 `w`；`304` 的 `g` 缺 1。',
    `- 服务端 raw 地形：height \`${rawServerInventory.height.size}\` / tinfo \`${rawServerInventory.tinfo.size}\`，忽略 \`hoho*\` 日志 \`${rawServerInventory.ignoredHohoCount}\`。`,
    `- 冻结服务端导入：height \`${frozenServerInventory.height.size}\` / tinfo \`${frozenServerInventory.tinfo.size}\`；其余 active 子区仍需补齐权威地形。`,
    '',
    '### A3. 父区边界解析与 37 邻域推演',
    '',
    `- 5 个父区边界合计 \`${totalResolvedExpectedChunks}\` chunks；\`zones.txt\` 首命中 \`${totalResolvedExpectedChunks - totalResolvedUncovered}\`，未覆盖 \`${totalResolvedUncovered}\`。`,
    `- 37 邻域可恢复 \`${totalNeighborRecovered}\`，仍全空 \`${totalNeighborEmpty}\`，外来命中 \`${totalForeignNeighborHits}\`（全部发生在 299 邻域）。`,
    '- 原始表计数只证明写入内容与声明；未命中 chunk 的原版运行时回退未被伪装为已恢复。',
    '',
    '### A4. Spawn/NPC/Object 与传送表',
    '',
    `- \`1/107/410/420\` 的 SpawnGroup 数为 0；10 条 SpawnGroup 落在声明 bounds 外。`,
    `- 两条对象未闭合记录：\`520002\`（对象存在、SpawnGroup \`5200809\` 缺）与 \`9900000\`（对象与 SpawnGroup \`990000\` 均缺）。`,
    '- 传送 scope：34 active-active、56 split-split、3 split-active、3 active-split、14 placeholder/external；420 无端点。',
    '- 6 条 410 地区边界 ZPID：`61,62,81,82,85,86`；跨父区 split 边 ZPID `77,78`（`408↔300`）。',
    '- 票券：ZPID 112 `199→599` item 2031，ZPID 111 `599→199` item 2030，`need_itemtype=2`；Web 仅保留元数据并临时放行。',
    '',
    '### A5. AABB、场景、水与特殊 Zone',
    '',
    `- 同 AABB 实际为 **${sameAabbGroups.length} 组 / ${rows.filter((row) => row.ownership.sameAabbIdentityAmbiguity).length} 区**：${sameAabbGroups.map((group) => `\`${group.join('/')}\``).join('、')}。`,
    `- \`etc.grs\` 主场景 NIF 10 个：\`120,121,131,220,221,222,320,321,420,520\`；Web 仅接线 \`120,220,320,520\` 四场景；直接未接线 6 个：\`${sourceSceneMismatches.join(',')}\`；\`122/322\` 经 alias 共用未接线的 \`z222.NIF\`。`,
    '- `water.grs` 有 27 个 NIF；`410/405/408` 无直接水 NIF。',
    '- `599`：`zones.txt` 声明矩形相对 `ZoneData` Y 偏移 `+10 chunks`，自身矩形命中 0；冻结 tinfo bit7 计数 483456。',
    '- `410`：独立世界底图 410、flags 6、active、零 SpawnGroup；AABB 位于 499 几何范围且逻辑归属 499，但不是 499 底图 mosaic 成员层。',
    '- `420`：与 410 同 AABB，flags 5（bit1=false）、位于 410 之后、零 ZoningPoint、原始场景 `z420.NIF` 未接线；仅是身份歧义候选，不推定抢占 410。',
    '',
    '## B. 现代父区归属与 Web 扁平化',
    '',
    '**核心口径**：来源 Zone ID 仍部分保留在 `gayax-client-map.json` 的 `layer.sourceZoneId` 与 `gayax-environment.json` 的 `sourceZoneIds`/逐记录 `sourceZoneId` 中；但地区级进入、地区传送、刷点、地形和多数场景消费已按父区扁平化，不能据此宣称 29 个旧区可独立游玩。',
    '',
    '### B1. 5 个父区组合覆盖',
    '',
    '| 父区 | 来源区（5/4 或 10） | 底图层次数/成员 · 覆盖率 | raw h world | raw h full | resolver 命中/总 | 邻域恢复/全空/外来 | 父区 SpawnGroup · 遗漏来源 | active/regional/synthetic 传送 |',
    '|---|---|---:|---:|---:|---:|---:|---|---:|',
    ...hierarchyRows,
    '',
    '- 传送列按“触及该父区的有向行”计数；跨父区边在两端各计一次，因此 5 行 active 合计 `46 = 34 + 12`、regional 合计 `64 = 62 + 2`。',
    '- `199` 的父区 SpawnGroup 空间归属完全不覆盖来源区 `100`；`101..104` 有覆盖。',
    '- `199/299/399/499/599` 的 `zones.txt` 父记录与 `ZoneData` AABB 并非完整几何真包含关系；逻辑 hierarchy 与几何 bounds 必须分开保存。',
    '',
    '### B2. 17 个 active 节点',
    '',
    '| Zone | 名称 | 逻辑父区 | bounds 在父区 | 场景 NIF | Web 接线 | 原始 SpawnGroup | raw env layout | 已知损失 |',
    '|---:|---|---|---:|---|---|---:|---|---|',
    ...activeRows,
    '',
    '### B3. Web 代码/归档证据点',
    '',
    '| 证据 | 位置 | 行内容 |',
    '|---|---|---|',
    ...webReferenceRows,
    '',
    '- **保留**：30 个地图来源层、环境原始 layout/父区 aggregate、30 个来源资产存档、17 active 节点的 34 条直达方向和票券元数据。',
    '- **扁平/丢弃**：`reference.js` 将 split 标为 `legacy-split-merged`；Web content 仅收 17 active Zone；56 split-split 与 6 active-split 不进入直达图（6 条 410 边仅粗略折成 499↔410）；`environment-assets.js` 仅 6 个现代环境门；`client-terrain.json` 仅导入 100/410；`etc-zone-assets.js` 仅 4 个场景。',
    '- **边界不一致**：`122/321/322/520` 逻辑归属父区，但自身 bounds 不完整落在父区 bounds 内；不能以几何包含替代逻辑归属。',
    '',
    '## C. 残余与未闭合组织',
    '',
    `共 \`${residualItems.length}\` 项，按等级分布：\`${JSON.stringify(residualGradeCounts)}\`。`,
    '',
    ...residualSections,
    '## 附：49 Zone 逐行矩阵',
    '',
    '| Zone | 名称 | 来源 profile | 归属层级 | 逻辑父区 | Web 宿主 | 底图/父层 | 地形 kinds | 场景 NIF | SpawnGroup | NPC links | 传送入/出 | 核心来源资产 | 已知损失 |',
    '|---:|---|---|---|---|---|---|---|---|---:|---:|---:|---|---|',
    ...matrixRows,
    '',
    '## 产物清单与复跑验证',
    '',
    `- 脚本：\`${scriptManifest.path}\`，\`${scriptManifest.bytes}\` B，\`${scriptManifest.lines}\` 行，SHA-256 \`${scriptManifest.sha256}\`。`,
    `- 断言：\`${assertionSummary.passed}/${assertionSummary.total}\` 通过，唯一 ID \`${assertionSummary.uniqueIds}\`，失败 \`${assertionSummary.failed}\`。`,
    '- 复跑契约：`--write` 落盘 8 个 JSON 与本报告；随后再次 `--write` 检查字节一致；无参运行仅做逐字节回读；拒绝目录内多余项与符号链接。',
    '',
    '| 产物 | bytes | SHA-256 |',
    '|---|---:|---|',
    ...artifactRows,
    '',
    `报告自身不把自身哈希写入正文；\`manifest.json\` 记录上述 7 个 JSON 与脚本哈希，报告包含 \`manifest.json\` 哈希，避免循环依赖。`,
    '',
    '## 只读边界',
    '',
    '- 未联网、未启动/停止服务、未连接数据库会话、未启动客户端或 Playwright、未修改原始资产、产品运行时、共享索引、CSV、路线图、记分卡或 Git。',
    '- 本轮为静态矩阵与证据归档；C 级项必须由编辑器/生成器、运行态抓包、碰撞/渲染/传送验收继续闭合。',
    '',
  );
  return `${lines.join('\n')}\n`;
}

const reportText = renderReport();
const reportBuffer = Buffer.from(reportText, 'utf8');
const reportManifest = textManifest(reportRelativePath, reportText);

function assertNoTargetSymlink(targetPath) {
  if (!fs.existsSync(targetPath)) return;
  const stat = fs.lstatSync(targetPath);
  if (stat.isSymbolicLink()) {
    throw new Error(`symlink target forbidden: ${targetPath}`);
  }
}

if (writeMode) {
  assertNoTargetSymlink(outputDirectory);
  assertNoTargetSymlink(reportPath);
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  for (const fileName of outputNames) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName].buffer);
  }
  fs.writeFileSync(reportPath, reportBuffer);
}

const readbackMismatches = [];
const unexpectedEntries = [];
const symlinkEntries = [];

if (!fs.existsSync(outputDirectory)) {
  throw new Error(`output directory missing: ${outputDirectory}`);
}
const outputDirectoryStat = fs.lstatSync(outputDirectory);
if (outputDirectoryStat.isSymbolicLink() || !outputDirectoryStat.isDirectory()) {
  throw new Error(`output directory must be a real directory: ${outputDirectory}`);
}
const actualEntries = fs.readdirSync(outputDirectory, { withFileTypes: true })
  .map((entry) => entry.name)
  .sort();
for (const name of actualEntries) {
  if (!outputNames.includes(name)) {
    unexpectedEntries.push(name);
  }
}
for (const fileName of outputNames) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const stat = fs.lstatSync(targetPath);
  if (stat.isSymbolicLink()) {
    symlinkEntries.push({ fileName, kind: 'symlink' });
    continue;
  }
  if (!stat.isFile()) {
    symlinkEntries.push({ fileName, kind: 'non-file' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

let reportReadbackMatched = false;
if (!fs.existsSync(reportPath)) {
  readbackMismatches.push({ fileName: reportRelativePath, reason: 'missing' });
} else {
  const reportStat = fs.lstatSync(reportPath);
  if (reportStat.isSymbolicLink() || !reportStat.isFile()) {
    symlinkEntries.push({ fileName: reportRelativePath, kind: reportStat.isSymbolicLink() ? 'symlink' : 'non-file' });
  } else {
    const onDisk = fs.readFileSync(reportPath);
    if (onDisk.equals(reportBuffer)) {
      reportReadbackMatched = true;
    } else {
      readbackMismatches.push({
        fileName: reportRelativePath,
        reason: onDisk.length !== reportBuffer.length ? 'length-mismatch' : 'byte-mismatch',
        diskBytes: onDisk.length,
        expectedBytes: reportBuffer.length,
        diskSha256: sha256(onDisk),
        expectedSha256: sha256(reportBuffer),
      });
    }
  }
}

if (assertionSummary.failed !== 0 || assertionSummary.uniqueIds !== assertionSummary.total) {
  throw new Error(`assertion summary invalid: ${stableJson(assertionSummary)}`);
}
if (readbackMismatches.length !== 0) {
  throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
}
if (unexpectedEntries.length !== 0) {
  throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);
}
if (symlinkEntries.length !== 0) {
  throw new Error(`symlink or non-file entries forbidden: ${stableJson(symlinkEntries)}`);
}

process.stdout.write(`${JSON.stringify({
  mode: writeMode ? 'write' : 'readback',
  evidenceId: EVIDENCE_ID,
  route: ROUTE_KEY,
  generatedForDate: GENERATED_FOR_DATE,
  assertions: assertionSummary,
  readback: {
    jsonFilesChecked: outputNames.length,
    jsonFilesMatched: outputNames.length,
    reportChecked: 1,
    reportMatched: reportReadbackMatched ? 1 : 0,
    unexpectedEntries,
    symlinkEntries,
  },
  outputs: {
    script: scriptManifest,
    report: reportManifest,
    ...Object.fromEntries(
      outputNames.map((fileName) => [
        fileName,
        {
          path: `${outputDirectoryRelative}/${fileName}`,
          bytes: serializedOutputs[fileName].bytes,
          sha256: serializedOutputs[fileName].sha256,
        },
      ]),
    ),
  },
  counts: coverage.summary,
}, null, 2)}\n`);
