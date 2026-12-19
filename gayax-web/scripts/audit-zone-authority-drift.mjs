#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { LEGACY_ZONE_MEMBERS_BY_WORLD } from '../src/client-map-placement.js';
import { MODERN_ZONE_COMPOSITIONS } from '../src/environment-layout.js';
import { decodeClientDds } from '../src/client-detail-format.js';
import { parseClientTerrainChunkName } from '../src/client-terrain-format.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import { getTravelNetwork } from '../src/travel-network.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';

export const AUDIT_ID = 'RF-W015';
export const AUDIT_SCHEMA = 1;
export const CHUNK_WORLD_SIZE = 500;
export const CHUNK_GRID_ORIGIN = 1000;
export const CLIENT_POINT_TO_CHUNK_DIVISOR = 500;
export const REGION_AREA_PER_CHUNK = CHUNK_WORLD_SIZE * CHUNK_WORLD_SIZE;

export const PARENT_REGION_DEFINITIONS = Object.freeze([
  Object.freeze({
    parentZoneId: 199,
    parentName: '北海之国',
    memberZoneIds: Object.freeze([100, 101, 102, 103, 104]),
  }),
  Object.freeze({
    parentZoneId: 299,
    parentName: '辽野之国',
    memberZoneIds: Object.freeze([200, 201, 202, 203, 204]),
  }),
  Object.freeze({
    parentZoneId: 399,
    parentName: '日出之国',
    memberZoneIds: Object.freeze([300, 301, 302, 303, 304]),
  }),
  Object.freeze({
    parentZoneId: 499,
    parentName: '国界',
    memberZoneIds: Object.freeze([
      400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
    ]),
  }),
  Object.freeze({
    parentZoneId: 599,
    parentName: 'Island of Red Desert',
    memberZoneIds: Object.freeze([500, 501, 502, 503]),
  }),
]);

export const THIRTY_REGION_IDS = Object.freeze(
  PARENT_REGION_DEFINITIONS.flatMap((definition) => definition.memberZoneIds),
);

export const THIRTY_REGION_PARENT_BY_ZONE = Object.freeze(
  Object.fromEntries(
    PARENT_REGION_DEFINITIONS.flatMap((definition) => (
      definition.memberZoneIds.map((zoneId) => [zoneId, definition.parentZoneId])
    )),
  ),
);

export const TWO_LAYER_IDENTITY_CONTRACT = Object.freeze({
  model: 'parent-zone-plus-region-zone',
  parentZoneIdRole:
    '父区/世界身份：用于世界组合、base map、terrain、environment、碰撞、加载边界、UI 地图容器与地区层级。',
  regionZoneIdRole:
    '子区/运行时身份：用于服务端 split、ZoningPoint 端点、客户端 zone selector、传送/票券与详情日志；current 可回退 parent。',
  requiredFields: Object.freeze([
    'parentZoneId',
    'regionZoneId',
    'runtimeZoneId',
    'parentDisplayName',
    'regionDisplayName',
  ]),
  displayContract: Object.freeze({
    pattern: '${parentDisplayName} / ${regionDisplayName}',
    exampleParentZoneId: 199,
    exampleRegionZoneId: 101,
    exampleLabel: '北海之国 / 哈坎雪原',
    preserveBothIds: true,
    regionPageAggregation: 'parentZoneId',
    travelNodeAndTriggerIdentity: 'regionZoneId',
    currentZoneFallback: 'parentZoneId',
  }),
  serverOverlayContract: Object.freeze({
    zoneId: 420,
    kind: 'server-only-market-overlay',
    parentZoneId: 499,
    shareBoundsWithRegionZoneId: 410,
    resolutionRule: '410 在数值升序中先于 420，499 split 永远先命中 410；420 必须保留为独立 overlay/shadow record 并持续告警。',
    silentMergeAllowed: false,
  }),
});

const PE_TYPE_BITS = Object.freeze(new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]));

const DEFAULT_OPAQUE_PE_FLAGS = 0xffffffff;
const REGION_SET = new Set(THIRTY_REGION_IDS);

const INPUT_ROLES = Object.freeze({
  'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm': 'zone-data-schema',
  'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD': 'zone-data-physical-rows',
  'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.frm': 'portal-schema',
  'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.MYD': 'portal-physical-rows',
  'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm': 'zoning-point-schema',
  'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD': 'zoning-point-physical-rows',
  'gayax-web/imports/gayax-content.json': 'normalized-content-zones-and-portals',
  'gayax-web/imports/gayax-zoning-points.json': 'zoning-point-archive',
  'gayax-web/imports/gayax-character-init.json': 'create-location-archive',
  'gayax-web/imports/gayax-client-map.json': 'client-map-world-composition',
  'gayax-web/imports/gayax-environment.json': 'environment-composition-and-domains',
  'gayax-web/imports/gayax-client-detail.json': 'client-detail-source-layouts',
  'gayax-web/imports/gayax-client/lang/936/zones.txt': 'client-zone-selector-source',
  'gayax-web/output/reverse-map-grs-authority/zone-loading-report.json': 'server-and-client-zone-selector-report',
  'gayax-web/output/reverse-map-grs-authority/combined-zone-state-report.json': 'combined-zone-neighborhood-report',
  'gayax-web/output/reverse-map-grs-authority/height-authority-report.json': 'terrain-and-fuse-authority-report',
  'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json': 'e80-base-map-paths-and-zone599-report',
  'gayax-web/imports/gayax-client-terrain.json': 'web-imported-client-terrain',
  'gayax-web/imports/gayax-client/map/base410.dds': 'base-map-original-dds',
  'gayax-web/imports/gayax-client/map/base410.png': 'base-map-imported-png',
  'gayax-web/src/environment-layout.js': 'web-modern-zone-composition',
  'gayax-web/src/client-map-placement.js': 'web-legacy-world-membership',
  'gayax-web/src/travel-network.js': 'web-active-travel-projection',
  'gayax-web/src/reference.js': 'web-zone-archive-projection',
  'gayax-web/src/worlds.js': 'web-world-runtime',
  'gayax-web/src/client-map.js': 'web-client-map-api-projection',
  'gayax-web/public/world-renderer.js': 'web-base-map-consumer',
});

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function toPosix(value) {
  return String(value).replaceAll('\\', '/');
}

function valuesEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function sortedNumericKeys(object) {
  return Object.keys(object).map(Number).sort((left, right) => left - right);
}

function boundsArea(bounds) {
  return Math.max(0, bounds.maxX - bounds.minX) * Math.max(0, bounds.maxY - bounds.minY);
}

function boundsEqual(left, right) {
  return Boolean(
    left
    && right
    && left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY
  );
}

function boundsIncludePoint(bounds, x, y) {
  return (
    x >= bounds.minX
    && x <= bounds.maxX
    && y >= bounds.minY
    && y <= bounds.maxY
  );
}

function boundsIncludeBounds(outer, inner) {
  return (
    inner.minX >= outer.minX
    && inner.minY >= outer.minY
    && inner.maxX <= outer.maxX
    && inner.maxY <= outer.maxY
  );
}

function rectFromBounds(bounds) {
  const xMin = bounds.minX / CHUNK_WORLD_SIZE + CHUNK_GRID_ORIGIN;
  const yMin = bounds.minY / CHUNK_WORLD_SIZE + CHUNK_GRID_ORIGIN;
  const width = (bounds.maxX - bounds.minX) / CHUNK_WORLD_SIZE;
  const height = (bounds.maxY - bounds.minY) / CHUNK_WORLD_SIZE;
  if (![xMin, yMin, width, height].every(Number.isInteger)) {
    throw new Error(`Zone bounds 未按 ${CHUNK_WORLD_SIZE} 世界单位对齐`);
  }
  return {
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
  };
}

function serverWorldPointToClientChunk(x, y) {
  return {
    chunkX: Math.floor(x / CLIENT_POINT_TO_CHUNK_DIVISOR) + CHUNK_GRID_ORIGIN,
    chunkY: Math.floor(y / CLIENT_POINT_TO_CHUNK_DIVISOR) + CHUNK_GRID_ORIGIN,
  };
}

function chunkCenter(chunkX, chunkY) {
  return {
    x: (chunkX - CHUNK_GRID_ORIGIN) * CHUNK_WORLD_SIZE + CHUNK_WORLD_SIZE / 2,
    y: (chunkY - CHUNK_GRID_ORIGIN) * CHUNK_WORLD_SIZE + CHUNK_WORLD_SIZE / 2,
  };
}

function countValuesToObject(counts) {
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function objectHasMatchingKey(value, pattern, depth = 0, visited = new Set()) {
  if (!value || typeof value !== 'object' || depth > 5 || visited.has(value)) {
    return false;
  }
  visited.add(value);
  for (const [key, nested] of Object.entries(value)) {
    if (pattern.test(key)) return true;
    if (objectHasMatchingKey(nested, pattern, depth + 1, visited)) return true;
  }
  return false;
}

export function resolveServerSplitZoneId(rows, currentZoneId, x, y) {
  const floor = currentZoneId - (currentZoneId % 100);
  for (const row of rows) {
    if (row.zoneId >= currentZoneId) continue;
    if (row.zoneId < floor) continue;
    if (x >= row.bounds.minX && x <= row.bounds.maxX
      && y >= row.bounds.minY && y <= row.bounds.maxY) {
      return row.zoneId;
    }
  }
  return currentZoneId;
}

export function resolveServerPositionZoneId(rows, currentZoneId, x, y) {
  const current = rows.find((row) => row.zoneId === currentZoneId);
  if ((current?.type ?? 0) !== 0) return currentZoneId;
  const bucket = Math.trunc(currentZoneId / 100);
  for (const row of rows) {
    if (Math.trunc(row.zoneId / 100) !== bucket) continue;
    if (row.zoneId % 100 === 99) continue;
    if (x >= row.bounds.minX && x <= row.bounds.maxX
      && y >= row.bounds.minY && y <= row.bounds.maxY) {
      return row.zoneId;
    }
  }
  return currentZoneId;
}

export function resolveClientSelectorZoneId(records, chunkX, chunkY) {
  for (const record of records) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (chunkX >= record.xMin && chunkX < record.xMaxExclusive
      && chunkY >= record.yMin && chunkY < record.yMaxExclusive) {
      return record.id;
    }
  }
  return 0;
}

export function resolveRegionGraphComponents(nodeIds, rows) {
  const nodes = [...nodeIds].map(Number).sort((left, right) => left - right);
  const nodeSet = new Set(nodes);
  const adjacency = new Map(nodes.map((node) => [node, new Set()]));
  for (const row of rows) {
    if (!nodeSet.has(row.ZoneID) || !nodeSet.has(row.ToZoneID)) continue;
    adjacency.get(row.ZoneID).add(row.ToZoneID);
    adjacency.get(row.ToZoneID).add(row.ZoneID);
  }
  const visited = new Set();
  const components = [];
  for (const start of nodes) {
    if (visited.has(start)) continue;
    const queue = [start];
    const component = [];
    visited.add(start);
    while (queue.length > 0) {
      const current = queue.shift();
      component.push(current);
      for (const neighbor of adjacency.get(current)) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
    components.push(component.sort((left, right) => left - right));
  }
  return components;
}

export function parseClientZonesText(buffer) {
  const text = new TextDecoder('gbk').decode(buffer);
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    if (!idLine.startsWith('#')) {
      throw new Error(`zones.txt 第 ${lineIndex + 1} 行不是 #ZoneID`);
    }
    const id = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const [xMin, yMin] = (lines[lineIndex + 4] ?? '').trim().split(/\s+/).map(Number);
    const [width, height] = (lines[lineIndex + 5] ?? '').trim().split(/\s+/).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`zones.txt 记录解析失败：${idLine}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
    const typeBits = PE_TYPE_BITS.get(type);
    records.push({
      order: records.length,
      id,
      name,
      flagLine,
      typeLine,
      type,
      typeBits,
      flags,
      runtimeFlags: flags | typeBits,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      recordOffsetHex: `0x${(records.length * 44).toString(16).padStart(4, '0')}`,
    });
    lineIndex += 6;
  }
  return records;
}

function readInput(repoRoot, relativePath, inputs, { json = false } = {}) {
  const absolutePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  const record = {
    role: INPUT_ROLES[toPosix(relativePath)] ?? null,
    path: toPosix(relativePath),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  inputs.push(record);
  return json ? JSON.parse(buffer.toString('utf8')) : buffer;
}

function readMyTable(repoRoot, tableName, inputs) {
  const frmRelative = `gayax-web/imports/gayax-server/mysql/NewWorld/${tableName}.frm`;
  const mydRelative = `gayax-web/imports/gayax-server/mysql/NewWorld/${tableName}.MYD`;
  const frm = readInput(repoRoot, frmRelative, inputs);
  const myd = readInput(repoRoot, mydRelative, inputs);
  const definition = parseLegacyFrm(frm);
  const decoded = readLegacyTableBuffers(frm, myd);
  const physicalIndices = [];
  for (let index = 0; index < decoded.physicalRowCount; index += 1) {
    if (myd[index * definition.recordLength] === 0xff) {
      physicalIndices.push(index);
    }
  }
  return {
    tableName,
    definition,
    physicalRowCount: decoded.physicalRowCount,
    rows: decoded.rows.map((row, index) => ({
      row,
      physicalIndex: physicalIndices[index],
    })),
    inputs: {
      frm: frmRelative,
      myd: mydRelative,
      recordLength: definition.recordLength,
      columns: definition.columns.map((column) => column.name),
    },
  };
}

function normalizeZoneDataRow(entry) {
  const { row, physicalIndex } = entry;
  return {
    zoneId: row.ZoneID,
    gameId: row.GameID,
    nameId: row.Name,
    shortName: row.ShortName,
    expMod: row.exp_mod,
    modeRaw: row.Mode,
    type: row.Type,
    bounds: {
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
      width: row.x_max - row.x_min,
      height: row.y_max - row.y_min,
    },
    origin: {
      x: row.x_org,
      y: row.y_org,
      z: row.z_org,
    },
    nation: row.Nation,
    isBelong: row.is_belong,
    physicalIndex,
    physicalRowOneBased: physicalIndex + 1,
  };
}

function analyzeZoneData(repoRoot, inputs) {
  const table = readMyTable(repoRoot, 'ZoneData', inputs);
  const physical = table.rows.map(normalizeZoneDataRow);
  const runtime = [...physical]
    .sort((left, right) => left.zoneId - right.zoneId)
    .map((row, runtimeIndex) => ({
      ...row,
      runtimeIndex,
      runtimeRowOneBased: runtimeIndex + 1,
    }));
  const physicalIndexById = new Map(
    physical.map((row) => [row.zoneId, row.physicalIndex]),
  );
  const physicalByZone = new Map(physical.map((row) => [row.zoneId, row]));
  const runtimeByZone = new Map(runtime.map((row) => [row.zoneId, row]));
  const positions = {};
  for (const zoneId of [410, 420, 499, 599]) {
    positions[zoneId] = {
      physicalRowOneBased: physicalByZone.get(zoneId).physicalRowOneBased,
      runtimeRowOneBased: runtimeByZone.get(zoneId).runtimeRowOneBased,
    };
  }
  return {
    table: {
      physicalRowCount: table.physicalRowCount,
      activeRowCount: table.rows.length,
      recordLength: table.inputs.recordLength,
      columnCount: table.inputs.columns.length,
      columns: table.inputs.columns,
    },
    physicalOrder: physical.map((row) => row.zoneId),
    runtimeOrder: runtime.map((row) => row.zoneId),
    physicalRuntimeDiffer: !valuesEqual(
      physical.map((row) => row.zoneId),
      runtime.map((row) => row.zoneId),
    ),
    positions,
    rows: runtime.map((row) => ({
      zoneId: row.zoneId,
      type: row.type,
      modeRaw: row.modeRaw,
      bounds: row.bounds,
      physicalRow: row.physicalRowOneBased,
      runtimeRow: row.runtimeRowOneBased,
    })),
    physical,
    runtime,
    runtimeByZone,
  };
}

function analyzeParentSelectors(zoneData, clientRecords) {
  const matrices = [];
  for (const definition of PARENT_REGION_DEFINITIONS) {
    const parent = zoneData.runtimeByZone.get(definition.parentZoneId);
    const rect = rectFromBounds(parent.bounds);
    const splitCounts = new Map();
    const positionCounts = new Map();
    const clientCounts = new Map();
    const examples = new Map();
    let totalChunks = 0;
    for (let chunkY = rect.yMin; chunkY < rect.yMaxExclusive; chunkY += 1) {
      for (let chunkX = rect.xMin; chunkX < rect.xMaxExclusive; chunkX += 1) {
        const point = chunkCenter(chunkX, chunkY);
        const splitId = resolveServerSplitZoneId(
          zoneData.runtime,
          definition.parentZoneId,
          point.x,
          point.y,
        );
        const positionId = resolveServerPositionZoneId(
          zoneData.runtime,
          definition.parentZoneId,
          point.x,
          point.y,
        );
        const clientId = resolveClientSelectorZoneId(clientRecords, chunkX, chunkY);
        splitCounts.set(splitId, (splitCounts.get(splitId) ?? 0) + 1);
        positionCounts.set(positionId, (positionCounts.get(positionId) ?? 0) + 1);
        clientCounts.set(clientId, (clientCounts.get(clientId) ?? 0) + 1);
        if (!examples.has(splitId)) {
          examples.set(splitId, {
            chunkX,
            chunkY,
            x: point.x,
            y: point.y,
          });
        }
        totalChunks += 1;
      }
    }
    const splitObject = countValuesToObject(splitCounts);
    const positionObject = countValuesToObject(positionCounts);
    const clientObject = countValuesToObject(clientCounts);
    const splitCovered = totalChunks - (splitObject[definition.parentZoneId] ?? 0);
    const clientMapped = totalChunks - (clientObject['0'] ?? 0);
    matrices.push({
      parentZoneId: definition.parentZoneId,
      parentName: definition.parentName,
      parentBounds: parent.bounds,
      memberZoneIds: [...definition.memberZoneIds],
      boundsRect: rect,
      totalChunks,
      serverSplit: {
        counts: splitObject,
        coveredChildChunks: splitCovered,
        fallbackToParentChunks: splitObject[definition.parentZoneId] ?? 0,
        coveredArea: splitCovered * REGION_AREA_PER_CHUNK,
      },
      serverPosition: {
        counts: positionObject,
        coveredChildChunks: totalChunks - (positionObject[definition.parentZoneId] ?? 0),
        fallbackToParentChunks: positionObject[definition.parentZoneId] ?? 0,
        equalsSplit: valuesEqual(splitObject, positionObject),
      },
      clientSelector: {
        counts: clientObject,
        mappedChunks: clientMapped,
        unmappedChunks: clientObject['0'] ?? 0,
        mappedArea: clientMapped * REGION_AREA_PER_CHUNK,
      },
      splitExamples: Object.fromEntries(
        sortedNumericKeys(splitObject).map((key) => [key, examples.get(key)]),
      ),
    });
  }
  return matrices;
}

function analyzeClientSelectorShift(clientRecords, zoneData) {
  const record = clientRecords.find((candidate) => candidate.id === 599);
  const boundsRect = rectFromBounds(zoneData.runtimeByZone.get(599).bounds);
  const declaredCounts = new Map();
  for (let y = record.yMin; y < record.yMaxExclusive; y += 1) {
    for (let x = record.xMin; x < record.xMaxExclusive; x += 1) {
      const resolved = resolveClientSelectorZoneId(clientRecords, x, y);
      declaredCounts.set(resolved, (declaredCounts.get(resolved) ?? 0) + 1);
    }
  }
  const overlapWidth = Math.max(
    0,
    Math.min(record.xMaxExclusive, boundsRect.xMaxExclusive)
      - Math.max(record.xMin, boundsRect.xMin),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(record.yMaxExclusive, boundsRect.yMaxExclusive)
      - Math.max(record.yMin, boundsRect.yMin),
  );
  const declaredRect = {
    xMin: record.xMin,
    yMin: record.yMin,
    width: record.width,
    height: record.height,
  };
  const expectedRect = {
    xMin: boundsRect.xMin,
    yMin: boundsRect.yMin,
    width: boundsRect.width,
    height: boundsRect.height,
  };
  const expectedCounts = new Map();
  for (let y = expectedRect.yMin; y < expectedRect.yMin + expectedRect.height; y += 1) {
    for (let x = expectedRect.xMin; x < expectedRect.xMin + expectedRect.width; x += 1) {
      const resolved = resolveClientSelectorZoneId(clientRecords, x, y);
      expectedCounts.set(resolved, (expectedCounts.get(resolved) ?? 0) + 1);
    }
  }
  return {
    record,
    declaredRect,
    expectedRect,
    yShiftChunks: record.yMin - boundsRect.yMin,
    overlapChunks: overlapWidth * overlapHeight,
    outsideDeclaredBoundsChunks: record.width * record.height - overlapWidth * overlapHeight,
    outsideYRange: {
      min: boundsRect.yMaxExclusive,
      maxInclusive: record.yMaxExclusive - 1,
    },
    declaredRectMappedCounts: countValuesToObject(declaredCounts),
    expectedRectMappedCounts: countValuesToObject(expectedCounts),
    targetWinsInDeclaredRect: declaredCounts.get(599) ?? 0,
    targetWinsInsideTrueBounds: expectedCounts.get(599) ?? 0,
  };
}

function analyzeClientZones(repoRoot, inputs, zoneData) {
  const raw = readInput(
    repoRoot,
    'gayax-web/imports/gayax-client/lang/936/zones.txt',
    inputs,
  );
  const records = parseClientZonesText(raw);
  return {
    recordCount: records.length,
    bit1PassCount: records.filter((record) => (record.runtimeFlags & 2) !== 0).length,
    bit2PassCount: records.filter((record) => (record.runtimeFlags & 4) !== 0).length,
    selectorRules: {
      order: 'zones.txt file order',
      eligibility: 'runtimeFlags & 2',
      rectangle: 'half-open [xMin,xMaxExclusive) × [yMin,yMaxExclusive)',
      parentBoundsGate: false,
      flagsFormula: '(flagLine[0]===\"1\"?1:0)|(flagLine[2]===\"1\"?8:0)',
      typeBits: { 0: 0, 1: 2, 2: 6, 3: 4 },
      runtimeFlags: 'flags | typeBits',
    },
    records,
    yShift599: analyzeClientSelectorShift(records, zoneData),
  };
}

function buildPointProbe(zoneData, clientRecords, {
  id,
  currentZoneId,
  x,
  y,
}) {
  const splitZoneId = resolveServerSplitZoneId(
    zoneData.runtime,
    currentZoneId,
    x,
    y,
  );
  const positionZoneId = resolveServerPositionZoneId(
    zoneData.runtime,
    currentZoneId,
    x,
    y,
  );
  const chunk = serverWorldPointToClientChunk(x, y);
  const clientZoneId = resolveClientSelectorZoneId(
    clientRecords,
    chunk.chunkX,
    chunk.chunkY,
  );
  return {
    id,
    currentZoneId,
    worldPoint: { x, y },
    clientChunk: chunk,
    serverSplitZoneId: splitZoneId,
    serverPositionZoneId: positionZoneId,
    clientSelectorZoneId: clientZoneId,
  };
}

function analyzeServerRules(zoneData, matrices, clientZones) {
  const split = (current, x, y) => resolveServerSplitZoneId(
    zoneData.runtime,
    current,
    x,
    y,
  );
  const position = (current, x, y) => resolveServerPositionZoneId(
    zoneData.runtime,
    current,
    x,
    y,
  );
  const probes = [
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-499-center-maps-410',
      currentZoneId: 499,
      x: 12500,
      y: 27500,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-499-410-min-boundary-inclusive',
      currentZoneId: 499,
      x: 10000,
      y: 25000,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-499-410-max-boundary-inclusive',
      currentZoneId: 499,
      x: 15000,
      y: 30000,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-199-uncovered-band-maps-131',
      currentZoneId: 199,
      x: -9750,
      y: 47750,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-299-uncovered-band-maps-221',
      currentZoneId: 299,
      x: 6250,
      y: 6250,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zpid-106-110-center-maps-501',
      currentZoneId: 599,
      x: -12363.5,
      y: 3886.5,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-599-external-point-leaks-520',
      currentZoneId: 599,
      x: -9000,
      y: 4000,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-599-shifted-outside-bound-point',
      currentZoneId: 599,
      x: -19500,
      y: 8250,
    }),
    buildPointProbe(zoneData, clientZones.records, {
      id: 'zone-420-type-gate',
      currentZoneId: 420,
      x: 12500,
      y: 27500,
    }),
  ];
  const combinedExamples = {
    89: false,
    90: true,
    99: true,
    199: true,
    299: true,
    399: true,
    499: true,
    599: true,
    400: false,
    410: false,
    420: false,
  };
  const combinedChecks = Object.fromEntries(
    Object.entries(combinedExamples).map(([zoneId, expected]) => [
      zoneId,
      { expected, actual: Number(zoneId) % 100 > 0x59 },
    ]),
  );
  return {
    splitRules: {
      function: 'get_player_split_zoneid@0x080e6d84',
      runtimeOrder: 'read_zonedata_table@0x0805233c: select ... from ZoneData order by ZoneID',
      predicate: [
        'row.ZoneID < current',
        'current - current%100 <= row.ZoneID',
        'xMin <= x <= xMax',
        'yMin <= y <= yMax',
        'first runtime hit',
        'fallback current',
        'does not require point to lie inside current parent bounds',
      ],
      combinedZoneRule: 'is_combined_zone@0x080e6d34: zone_id % 100 > 0x59 (89)',
      positionRules: {
        function: 'get_zoneid_for_position@0x080e6eb0',
        typeGate: 'get_zone_type(current) == 0',
        predicate: [
          'same hundreds bucket',
          'row.ZoneID % 100 != 99',
          'inclusive bounds',
          'first runtime hit',
          'fallback current or global zoneid when type != 0',
        ],
      },
    },
    combinedZoneChecks: combinedChecks,
    equivalence: matrices.map((matrix) => ({
      parentZoneId: matrix.parentZoneId,
      splitEqualsPosition: matrix.serverPosition.equalsSplit,
      splitFallbackChunks: matrix.serverSplit.fallbackToParentChunks,
      clientMappedChunks: matrix.clientSelector.mappedChunks,
    })),
    probes,
    directCalls: {
      split419Center: split(420, 12500, 27500),
      position420Center: position(420, 12500, 27500),
      split599OutOfBoundsMarket: split(599, -9000, 4000),
      position599OutOfBoundsMarket: position(599, -9000, 4000),
    },
  };
}

function analyzeZoneInventory(content, zoneData, clientMap, rawPortals) {
  const activeZoneIds = new Set(content.playableZoneIds.map(Number));
  const clientZones = [...content.zones]
    .sort((left, right) => Number(left.id) - Number(right.id));
  const clientZoneIds = new Set(clientZones.map((zone) => Number(zone.id)));
  const serverZoneIds = new Set(zoneData.runtime.map((row) => row.zoneId));
  const portalCounts = new Map();
  for (const portal of rawPortals) {
    portalCounts.set(portal.zoneID, (portalCounts.get(portal.zoneID) ?? 0) + 1);
  }
  const baseMapIds = new Set(clientMap.maps.map((map) => Number(map.id)));
  const inventory = clientZones.map((zone) => {
    const zoneId = Number(zone.id);
    const regionParent = THIRTY_REGION_PARENT_BY_ZONE[zoneId] ?? null;
    let classification = 'client-name-only';
    if (activeZoneIds.has(zoneId)) {
      classification = 'active-playable';
    } else if (REGION_SET.has(zoneId)) {
      classification = 'legacy-region-inactive';
    } else if (zoneId === 420) {
      classification = 'server-only-market-overlay';
    }
    let parentZoneId = regionParent;
    if (PARENT_REGION_DEFINITIONS.some((entry) => entry.parentZoneId === zoneId)) {
      parentZoneId = zoneId;
    }
    if (zoneId === 420) parentZoneId = 499;
    const runtimeZoneId = activeZoneIds.has(zoneId) ? zoneId : null;
    const regionRole = (
      PARENT_REGION_DEFINITIONS.some((entry) => entry.parentZoneId === zoneId)
        ? 'parent-world'
        : REGION_SET.has(zoneId)
          ? 'region-child'
          : zoneId === 420
            ? 'server-overlay'
            : 'client-placeholder'
    );
    return {
      zoneId,
      name: zone.name,
      clientKind: zone.kind,
      classification,
      isActivePlayable: activeZoneIds.has(zoneId),
      isThirtyRegionMember: REGION_SET.has(zoneId),
      parentZoneId,
      runtimeZoneId,
      regionRole,
      serverZoneDataPresent: serverZoneIds.has(zoneId),
      serverType: zoneData.runtimeByZone.get(zoneId)?.type ?? null,
      serverBounds: zoneData.runtimeByZone.get(zoneId)?.bounds ?? null,
      portalRowCount: portalCounts.get(zoneId) ?? 0,
      baseMapPresent: baseMapIds.has(zoneId),
    };
  });
  const counts = {};
  for (const entry of inventory) {
    counts[entry.classification] = (counts[entry.classification] ?? 0) + 1;
  }
  const activeRegionIntersection = inventory
    .filter((entry) => entry.isActivePlayable && entry.isThirtyRegionMember)
    .map((entry) => entry.zoneId);
  const zoneDataWithoutClientMetadata = zoneData.runtime
    .map((row) => row.zoneId)
    .filter((zoneId) => !clientZoneIds.has(zoneId));
  const clientMetadataWithoutZoneData = inventory
    .map((entry) => entry.zoneId)
    .filter((zoneId) => !serverZoneIds.has(zoneId));
  return {
    total: inventory.length,
    counts: {
      activePlayable: counts['active-playable'] ?? 0,
      legacyRegionInactive: counts['legacy-region-inactive'] ?? 0,
      serverOnlyMarketOverlay: counts['server-only-market-overlay'] ?? 0,
      clientNameOnly: counts['client-name-only'] ?? 0,
    },
    activeRegionIntersection,
    zoneDataCount: zoneData.runtime.length,
    clientZoneCount: inventory.length,
    zoneDataClientIntersection: inventory.filter((entry) => entry.serverZoneDataPresent).length,
    zoneDataWithoutClientMetadata,
    clientMetadataWithoutZoneData,
    entries: inventory,
  };
}

function analyzeRegionHierarchy(zoneData, content, clientMap, environment) {
  const zoneById = new Map(content.zones.map((zone) => [Number(zone.id), zone]));
  const baseWorldById = new Map(
    clientMap.worldBaseMaps.map((world) => [Number(world.worldZoneId), world]),
  );
  const regions = PARENT_REGION_DEFINITIONS.map((definition) => {
    const parent = zoneData.runtimeByZone.get(definition.parentZoneId);
    const members = definition.memberZoneIds.map((zoneId) => {
      const row = zoneData.runtimeByZone.get(zoneId);
      return {
        zoneId,
        name: zoneById.get(zoneId)?.name ?? null,
        bounds: row?.bounds ?? null,
        area: row ? boundsArea(row.bounds) : null,
        withinParentBounds: row ? boundsIncludeBounds(parent.bounds, row.bounds) : false,
        baseMapPresent: clientMap.maps.some((map) => Number(map.id) === zoneId),
      };
    });
    const areaSum = members.reduce((sum, member) => sum + (member.area ?? 0), 0);
    const webWorld = baseWorldById.get(definition.parentZoneId);
    const envMembers = environment.composition?.[definition.parentZoneId] ?? [];
    return {
      parentZoneId: definition.parentZoneId,
      parentName: definition.parentName,
      parentBounds: parent.bounds,
      parentArea: boundsArea(parent.bounds),
      memberZoneIds: [...definition.memberZoneIds],
      memberCount: members.length,
      memberAreaSum: areaSum,
      coverageRatio: areaSum / boundsArea(parent.bounds),
      allMembersInsideParent: members.every((member) => member.withinParentBounds),
      members,
      webBaseMapLayerIds: webWorld
        ? webWorld.layers.map((layer) => Number(layer.sourceZoneId))
        : [],
      webEnvironmentComposition: [...envMembers],
    };
  });
  return {
    regionCount: THIRTY_REGION_IDS.length,
    parentCount: regions.length,
    regions,
  };
}

function analyzePortalsAndCreateLocations({
  rawPortals,
  content,
  characterInit,
  travelNetwork,
}) {
  const regionPortals = rawPortals.filter((portal) => REGION_SET.has(portal.zoneID));
  const zonesWithRegionPortals = [...new Set(regionPortals.map((portal) => portal.zoneID))]
    .sort((left, right) => left - right);
  const regionsWithoutPortals = THIRTY_REGION_IDS
    .filter((zoneId) => !zonesWithRegionPortals.includes(zoneId));
  const consumedPortalIds = travelNetwork.nodes
    .map((node) => node.portalId)
    .filter((portalId) => portalId !== null && portalId !== undefined)
    .sort((left, right) => left - right);
  const consumedSet = new Set(consumedPortalIds);
  const consumedRegionPortals = regionPortals
    .filter((portal) => consumedSet.has(portal.portalID));
  const createLocations = characterInit.characterDefaults?.createLocations ?? [];
  const consumedCreateLocationIds = travelNetwork.starterVillages
    .map((village) => village.createLocationId)
    .sort((left, right) => left - right);
  const consumedCreateSet = new Set(consumedCreateLocationIds);
  const contentPortalIds = content.portals.map((portal) => portal.id).sort((left, right) => left - right);
  const rawPortalIds = rawPortals.map((portal) => portal.portalID).sort((left, right) => left - right);
  return {
    rawPortalRowCount: rawPortals.length,
    contentPortalRowCount: content.portals.length,
    portalIdSetsEqual: valuesEqual(rawPortalIds, contentPortalIds),
    rawPortalIds,
    contentPortalIds,
    regionPortalRowCount: regionPortals.length,
    regionsWithPortalCount: zonesWithRegionPortals.length,
    regionsWithPortalIds: zonesWithRegionPortals,
    regionsWithoutPortalIds: regionsWithoutPortals,
    webConsumedPortalIds: consumedPortalIds,
    webConsumedPortalRowCount: consumedPortalIds.length,
    webConsumedRegionPortalIds: consumedRegionPortals
      .map((portal) => portal.portalID)
      .sort((left, right) => left - right),
    webUnusedRegionPortalRowCount: regionPortals.length - consumedRegionPortals.length,
    webConsumedNonRegionPortalIds: consumedPortalIds
      .filter((portalId) => !regionPortals.some((portal) => portal.portalID === portalId)),
    createLocations: createLocations.map((location) => ({
      ...location,
      parentZoneId: THIRTY_REGION_PARENT_BY_ZONE[location.zoneId] ?? null,
      webConsumed: consumedCreateSet.has(location.id),
    })),
    createLocationCount: createLocations.length,
    webConsumedCreateLocationIds: consumedCreateLocationIds,
    webUnusedCreateLocationIds: createLocations
      .map((location) => location.id)
      .filter((locationId) => !consumedCreateSet.has(locationId))
      .sort((left, right) => left - right),
  };
}

function summarizeZoningPointPairCounts(rows) {
  const pairCounts = new Map();
  for (const row of rows) {
    const key = [row.ZoneID, row.ToZoneID].sort((left, right) => left - right)
      .map((value) => String(value).padStart(3, '0'))
      .join('<->');
    pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
  }
  return {
    uniquePairCount: pairCounts.size,
    pairCounts: Object.fromEntries(
      [...pairCounts.entries()].sort(([left], [right]) => left.localeCompare(right)),
    ),
    rowsPerPairDistribution: Object.fromEntries(
      [...new Set(pairCounts.values())]
        .sort((left, right) => left - right)
        .map((count) => [
          count,
          [...pairCounts.values()].filter((value) => value === count).length,
        ]),
    ),
  };
}

function analyzeZoningPoints({
  repoRoot,
  inputs,
  zoningPointArchive,
  content,
  zoneData,
  travelNetwork,
}) {
  const rawMyd = readInput(
    repoRoot,
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    inputs,
  );
  readInput(
    repoRoot,
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    inputs,
  );
  const records = zoningPointArchive.records;
  const sourceIntegrityVerifiedRows = records.filter((row) => (
    sha256(rawMyd.subarray(row.sourceOffset, row.sourceOffset + 63))
      === row.sourceRecordSha256
  )).length;
  const activeZoneIds = new Set(content.playableZoneIds.map(Number));
  const selected = records.filter((row) => (
    REGION_SET.has(row.ZoneID) && REGION_SET.has(row.ToZoneID)
  ));
  const selectedPairSummary = summarizeZoningPointPairCounts(selected);
  const regionComponents = resolveRegionGraphComponents(THIRTY_REGION_IDS, selected);
  const directionalAudit = selected.map((row) => {
    const centerX = (row.x_min + row.x_max) / 2;
    const centerY = (row.y_min + row.y_max) / 2;
    const sourceBounds = zoneData.runtimeByZone.get(row.ZoneID)?.bounds;
    const targetBounds = zoneData.runtimeByZone.get(row.ToZoneID)?.bounds;
    const inSourceZone = boundsIncludePoint(sourceBounds, centerX, centerY);
    const inTargetZone = boundsIncludePoint(targetBounds, centerX, centerY);
    return {
      zpid: row.ZPID,
      fromZoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
      triggerBox: {
        xMin: row.x_min,
        yMin: row.y_min,
        xMax: row.x_max,
        yMax: row.y_max,
      },
      center: { x: centerX, y: centerY },
      priority: row.Priority,
      dx: row.dx,
      dy: row.dy,
      dz: row.dz,
      needItemId: row.need_itemid,
      inSourceZone,
      inTargetZone,
    };
  });
  const sourceCentered = directionalAudit.filter((entry) => (
    entry.inSourceZone && !entry.inTargetZone
  ));
  const neitherCentered = directionalAudit.filter((entry) => (
    !entry.inSourceZone && !entry.inTargetZone
  ));
  const crossParentRows = selected.filter((row) => (
    Math.floor(row.ZoneID / 100) !== Math.floor(row.ToZoneID / 100)
  ));
  const selectedZpids = new Set(selected.map((row) => row.ZPID));
  const remaining = records.filter((row) => !selectedZpids.has(row.ZPID));
  const activeDirectRows = remaining.filter((row) => (
    activeZoneIds.has(row.ZoneID) && activeZoneIds.has(row.ToZoneID)
  ));
  const inactiveZoneRows = remaining.filter((row) => (
    !activeZoneIds.has(row.ZoneID) && !activeZoneIds.has(row.ToZoneID)
  ));
  const networkDirectZpids = travelNetwork.edges
    .filter((edge) => !edge.combinedZoneMapping)
    .flatMap((edge) => edge.directions.map((direction) => direction.zpid))
    .filter((zpid) => Number.isInteger(zpid));
  const selectedRowsUsedAsTravelEdges = selected.filter((row) => (
    networkDirectZpids.includes(row.ZPID)
  ));
  const zpid106 = records.find((row) => row.ZPID === 106);
  const zpid110 = records.find((row) => row.ZPID === 110);
  const bounds410 = zoneData.runtimeByZone.get(410).bounds;
  const bounds420 = zoneData.runtimeByZone.get(420).bounds;
  return {
    rawRecordCount: records.length,
    rawPhysicalRowCount: zoningPointArchive.source.physicalRows,
    recordLength: zoningPointArchive.source.recordLength,
    fieldCount: zoningPointArchive.fields.length,
    fieldNames: zoningPointArchive.fields.map((field) => field.name),
    recordSha256VerifiedCount: sourceIntegrityVerifiedRows,
    allRecordHashesValid: sourceIntegrityVerifiedRows === records.length,
    selectedRegionRowCount: selected.length,
    uniqueRegionPairCount: selectedPairSummary.uniquePairCount,
    pairCounts: selectedPairSummary.pairCounts,
    rowsPerPairDistribution: selectedPairSummary.rowsPerPairDistribution,
    regionComponentCount: regionComponents.length,
    regionComponents,
    directionalAudit: {
      triggerCenterInTargetCount: directionalAudit.filter((entry) => entry.inTargetZone).length,
      triggerCenterInSourceOnlyCount: sourceCentered.length,
      sourceOnlyZpids: sourceCentered.map((entry) => entry.zpid),
      triggerCenterInNeitherZoneCount: neitherCentered.length,
      dxZeroCount: directionalAudit.filter((entry) => entry.dx === 0).length,
      dyZeroCount: directionalAudit.filter((entry) => entry.dy === 0).length,
      needItemZeroCount: directionalAudit.filter((entry) => entry.needItemId === 0).length,
      dzValues: [...new Set(directionalAudit.map((entry) => entry.dz))]
        .sort((left, right) => left - right),
      entries: directionalAudit,
    },
    crossParentRows: crossParentRows.map((row) => ({
      zpid: row.ZPID,
      fromZoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
    })),
    remainingRowCount: remaining.length,
    remainingActiveDirectRowCount: activeDirectRows.length,
    remainingActiveDirectPairCount: summarizeZoningPointPairCounts(activeDirectRows).uniquePairCount,
    remainingInactiveZoneRowCount: inactiveZoneRows.length,
    remainingInactiveZoneIds: [...new Set(
      inactiveZoneRows.flatMap((row) => [row.ZoneID, row.ToZoneID]),
    )].sort((left, right) => left - right),
    rowsTouching420: records
      .filter((row) => row.ZoneID === 420 || row.ToZoneID === 420)
      .length,
    overlapRisk: {
      zpid106: zpid106
        ? {
            fromZoneId: zpid106.ZoneID,
            toZoneId: zpid106.ToZoneID,
            triggerBox: {
              xMin: zpid106.x_min,
              yMin: zpid106.y_min,
              xMax: zpid106.x_max,
              yMax: zpid106.y_max,
            },
            priority: zpid106.Priority,
          }
        : null,
      zpid110: zpid110
        ? {
            fromZoneId: zpid110.ZoneID,
            toZoneId: zpid110.ToZoneID,
            triggerBox: {
              xMin: zpid110.x_min,
              yMin: zpid110.y_min,
              xMax: zpid110.x_max,
              yMax: zpid110.y_max,
            },
            priority: zpid110.Priority,
          }
        : null,
      exactTriggerBoxMatch: Boolean(
        zpid106 && zpid110
        && zpid106.x_min === zpid110.x_min
        && zpid106.y_min === zpid110.y_min
        && zpid106.x_max === zpid110.x_max
        && zpid106.y_max === zpid110.y_max
      ),
      recommendation: '保留两条原始行与 Priority 字段，持续暴露方向歧义；禁止静默翻转端点。',
    },
    webProjection: {
      nodes: travelNetwork.nodes.length,
      edges: travelNetwork.edges.length,
      directEdges: travelNetwork.edges.filter((edge) => !edge.combinedZoneMapping).length,
      combinedZoneEdges: travelNetwork.edges.filter((edge) => edge.combinedZoneMapping).length,
      totalDirections: travelNetwork.edges
        .reduce((sum, edge) => sum + edge.directions.length, 0),
      directDirectionCount: networkDirectZpids.length,
      webDerivedEdgeCount: travelNetwork.edges.filter((edge) => edge.webDerived).length,
      directZpidsMatchRawActiveRows: valuesEqual(
        [...networkDirectZpids].sort((left, right) => left - right),
        activeDirectRows.map((row) => row.ZPID).sort((left, right) => left - right),
      ),
      legacySplitZpids: travelNetwork.edges
        .find((edge) => edge.combinedZoneMapping)?.evidence?.legacySplitZpids ?? [],
      selectedRegionRowsUsedAsTravelEdges: selectedRowsUsedAsTravelEdges.length,
      regionGraphNodesRepresented: travelNetwork.nodes
        .filter((node) => REGION_SET.has(Number(node.id)))
        .map((node) => Number(node.id)),
    },
    zone410420Shadow: {
      boundsEqual: boundsEqual(bounds410, bounds420),
      bounds: bounds410,
      type410: zoneData.runtimeByZone.get(410).type,
      type420: zoneData.runtimeByZone.get(420).type,
      runtimeOrder410Before420:
        zoneData.runtimeByZone.get(410).runtimeIndex
        < zoneData.runtimeByZone.get(420).runtimeIndex,
      split499CenterResult: resolveServerSplitZoneId(
        zoneData.runtime,
        499,
        12500,
        27500,
      ),
    },
  };
}

function planVisualComposition499({
  canonicals,
  clientMap,
  environment,
  clientDetail,
  heightReport,
}) {
  const canonical499 = canonicals.find((entry) => entry.parentZoneId === 499);
  const currentBaseMembers = clientMap.worldBaseMaps
    .find((world) => Number(world.worldZoneId) === 499)
    .expectedMemberZoneIds
    .map(Number);
  const currentEnvMembers = environment.composition['499'].map(Number);
  const currentScatterMembers = environment.scatter.layoutsByZone['499'].sourceZoneIds
    .map(Number);
  const detailZonesById = new Map(
    clientDetail.zones.map((zone) => [Number(zone.zoneId), zone]),
  );
  const summarizeDetail = (members) => {
    const zones = members.map((zoneId) => detailZonesById.get(zoneId)).filter(Boolean);
    const baseDetailIds = [...new Set(
      zones.flatMap((zone) => zone.chunks.map((chunk) => chunk.baseDetailId)),
    )].sort((left, right) => left - right);
    return {
      sourceLayoutCount: zones.length,
      chunkCount: zones.reduce((sum, zone) => sum + zone.chunks.length, 0),
      baseDetailIds,
      enabledOverlayChunks: zones.reduce(
        (sum, zone) => sum + zone.stats.chunksWithEnabledLayer,
        0,
      ),
      enabledOverlayDetailIdCount: [...new Set(
        zones.flatMap((zone) => zone.stats.detailIdsUsed),
      )].length,
    };
  };
  const recordCountForMembers = (layoutsByZone, members) => {
    const memberSet = new Set(members.map(Number));
    return Object.values(layoutsByZone ?? {}).reduce((sum, layout) => {
      if (Array.isArray(layout?.records)) {
        return sum + layout.records.filter((record) => (
          memberSet.has(Number(record.sourceZoneId))
        )).length;
      }
      const sourceZoneIds = (layout?.sourceZoneIds ?? []).map(Number);
      if (sourceZoneIds.length === 0 || !sourceZoneIds.every((id) => memberSet.has(id))) {
        return sum;
      }
      return sum + (layout.buildingRecordCount ?? layout.recordCount ?? 0);
    }, 0);
  };
  const envRecords = (members) => recordCountForMembers(
    environment.layoutsByZone,
    members,
  );
  const vegetationRecords = (members) => recordCountForMembers(
    environment.vegetation.layoutsByZone,
    members,
  );
  const scatterRecords = (members) => recordCountForMembers(
    environment.scatter.layoutsByZone,
    members,
  );
  const baseLayerSummary = (members) => ({
    layerCount: members.length,
    coveredArea: members.reduce((sum, zoneId) => (
      sum + (clientMap.maps.find((map) => Number(map.id) === zoneId)
        ? boundsArea(clientMap.maps.find((map) => Number(map.id) === zoneId).sourceBounds)
        : 0)
    ), 0),
  });
  const currentDetailMembers = [...currentBaseMembers];
  const canonicalMembers = [...canonical499.memberZoneIds];
  const currentBase = baseLayerSummary(currentBaseMembers);
  const canonicalBase = baseLayerSummary(canonicalMembers);
  currentBase.coverageRatio = currentBase.coveredArea / canonical499.parentArea;
  canonicalBase.coverageRatio = canonicalBase.coveredArea / canonical499.parentArea;
  const fuse499 = heightReport.fuseAnalysis.find((entry) => entry.targetZoneId === 499);
  return {
    parentZoneId: 499,
    canonicalMemberZoneIds: canonicalMembers,
    current: {
      webModernCompositionIds: [...MODERN_ZONE_COMPOSITIONS[499]],
      webLegacyMembershipIds: [...LEGACY_ZONE_MEMBERS_BY_WORLD[499]],
      baseMapMembers: currentBaseMembers,
      baseMapLayers: currentBase.layerCount,
      baseMapCoveredArea: currentBase.coveredArea,
      baseMapCoverageRatio: currentBase.coverageRatio,
      environmentComposition: currentEnvMembers,
      environmentBuildingRecords: envRecords(currentEnvMembers),
      vegetationRecords: vegetationRecords(currentEnvMembers),
      scatterMembers: currentScatterMembers,
      scatterRecords: scatterRecords(currentScatterMembers),
      detail: summarizeDetail(currentDetailMembers),
    },
    with410: {
      memberZoneIds: canonicalMembers,
      baseMapMembers: canonicalMembers,
      baseMapLayers: canonicalBase.layerCount,
      baseMapCoveredArea: canonicalBase.coveredArea,
      baseMapCoverageRatio: canonicalBase.coverageRatio,
      environmentComposition: canonicalMembers,
      environmentBuildingRecords: envRecords(canonicalMembers),
      vegetationRecords: vegetationRecords(canonicalMembers),
      scatterMembers: canonicalMembers,
      scatterRecords: scatterRecords(canonicalMembers),
      detail: summarizeDetail(canonicalMembers),
    },
    delta: {
      baseMapLayers: canonicalBase.layerCount - currentBase.layerCount,
      baseMapCoveredArea: canonicalBase.coveredArea - currentBase.coveredArea,
      environmentBuildingRecords:
        envRecords(canonicalMembers) - envRecords(currentEnvMembers),
      vegetationRecords:
        vegetationRecords(canonicalMembers) - vegetationRecords(currentEnvMembers),
      scatterRecords:
        scatterRecords(canonicalMembers) - scatterRecords(currentScatterMembers),
      detailSourceLayouts: summarizeDetail(canonicalMembers).sourceLayoutCount
        - summarizeDetail(currentDetailMembers).sourceLayoutCount,
      enabledOverlayChunks:
        summarizeDetail(canonicalMembers).enabledOverlayChunks
        - summarizeDetail(currentDetailMembers).enabledOverlayChunks,
    },
    terrainAuthority: {
      sourceZoneIds: fuse499.sourceZoneIds,
      heightExactMatch: fuse499.height.exactMatch,
      tinfoExactMatch: fuse499.tinfo.exactMatch,
      canonicalTerrainIncludes410: fuse499.sourceZoneIds.includes(410),
    },
  };
}

function analyzeNeighborhoodAndHeight(heightReport, combinedReport, zone500Grs) {
  return {
    neighborhood37: {
      tableVirtualAddress: combinedReport.neighborTable.vaHex,
      tableBytes: combinedReport.neighborTable.bytes,
      tableSha256: combinedReport.neighborTable.sha256,
      exactExpectedOffsets: combinedReport.neighborTable.exactExpectedOffsets,
      endString: combinedReport.neighborTable.endString,
      allChecksPass: Object.values(combinedReport.checks).every(Boolean),
      summary: combinedReport.summary,
      zones: combinedReport.combinedZones.map((zone) => ({
        zoneId: zone.zoneId,
        name: zone.name,
        sourceZoneIds: zone.sourceZoneIds,
        totalChunks: zone.totalChunks,
        selfCoveredChunks: zone.selfCoveredChunks,
        uncoveredChunks: zone.uncoveredChunks,
        neighborhoodRecoveredGaps: zone.neighborhoodRecoveredGaps,
        allNeighborhoodEmptyGaps: zone.allNeighborhoodEmptyGaps,
        gapHitsForeignZone: zone.gapHitsForeignZone,
        firstForeignGapHit: zone.firstForeignGapHit,
      })),
      probes599: combinedReport.boundaryProbes.filter((probe) => probe.zoneId === 599),
    },
    heightAuthority: {
      checks: heightReport.checks,
      fuseTargets: heightReport.fuseAnalysis.map((entry) => ({
        targetZoneId: entry.targetZoneId,
        sourceZoneIds: entry.sourceZoneIds,
        heightExactMatch: entry.height.exactMatch,
        tinfoExactMatch: entry.tinfo.exactMatch,
        heightMismatchedBytes: entry.height.mismatchedBytes,
        tinfoMismatchedBytes: entry.tinfo.mismatchedBytes,
      })),
      zone500: {
        reportCoverage: heightReport.sourceZoneAnalysis
          .find((entry) => entry.zoneId === 500).client.coverage,
        serverEqualsClientHExactSamples: heightReport.sourceZoneAnalysis
          .find((entry) => entry.zoneId === 500).relations.serverEqualsClientH,
        expectedSamples: heightReport.sourceZoneAnalysis
          .find((entry) => entry.zoneId === 500).candidates.clientH.samples,
      },
      zone500Grs,
    },
  };
}

function analyzeZone500Grs(repoRoot, inputs, zoneData) {
  const relativePath = 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/500.grs';
  const filePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(filePath);
  inputs.push({
    role: 'zone-500-terrain-grs',
    path: relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  });
  const { buffer: grsBuffer, index } = readGrsFile(filePath);
  const keyStream = createKeyStream();
  const kinds = new Map();
  for (const entry of index.entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed) continue;
    if (!kinds.has(parsed.kind)) {
      kinds.set(parsed.kind, {
        entries: [],
        byCoordinate: new Map(),
      });
    }
    const kind = kinds.get(parsed.kind);
    const decoded = decodeGrsResource(grsBuffer, index, entry, keyStream);
    const item = {
      name: entry.name,
      size: entry.size,
      chunkX: parsed.x,
      chunkY: parsed.y,
      decoded,
    };
    kind.entries.push(item);
    kind.byCoordinate.set(`${parsed.x},${parsed.y}`, item);
  }
  const bounds500 = zoneData.runtimeByZone.get(500).bounds;
  const expectedRect = rectFromBounds(bounds500);
  const expected = {
    xMin: expectedRect.xMin,
    xMaxExclusive: expectedRect.xMaxExclusive,
    yMin: expectedRect.yMin,
    yMaxExclusive: expectedRect.yMaxExclusive,
  };
  const expectedEntryCount = (
    (expected.xMaxExclusive - expected.xMin)
    * (expected.yMaxExclusive - expected.yMin)
  );
  const layerSummary = {};
  for (const [kindName, collection] of [...kinds.entries()].sort(([left], [right]) => (
    left.localeCompare(right)
  ))) {
    const inBounds = collection.entries.filter((entry) => (
      entry.chunkX >= expected.xMin
      && entry.chunkX < expected.xMaxExclusive
      && entry.chunkY >= expected.yMin
      && entry.chunkY < expected.yMaxExclusive
    ));
    const outside = collection.entries.filter((entry) => !inBounds.includes(entry));
    layerSummary[kindName] = {
      totalEntries: collection.entries.length,
      inBoundsEntries: inBounds.length,
      outsideDeclaredBoundsEntries: outside.length,
      entryBytes: [...new Set(collection.entries.map((entry) => entry.size))],
      inBoundsRange: inBounds.length > 0
        ? {
            xMin: Math.min(...inBounds.map((entry) => entry.chunkX)),
            xMax: Math.max(...inBounds.map((entry) => entry.chunkX)),
            yMin: Math.min(...inBounds.map((entry) => entry.chunkY)),
            yMax: Math.max(...inBounds.map((entry) => entry.chunkY)),
          }
        : null,
      outsideRange: outside.length > 0
        ? {
            xMin: Math.min(...outside.map((entry) => entry.chunkX)),
            xMax: Math.max(...outside.map((entry) => entry.chunkX)),
            yMin: Math.min(...outside.map((entry) => entry.chunkY)),
            yMax: Math.max(...outside.map((entry) => entry.chunkY)),
          }
        : null,
    };
  }
  const duplicateAudit = {};
  for (const kindName of ['h', 't']) {
    const collection = kinds.get(kindName);
    const inBounds = collection.entries.filter((entry) => (
      entry.chunkX >= expected.xMin
      && entry.chunkX < expected.xMaxExclusive
      && entry.chunkY >= expected.yMin
      && entry.chunkY < expected.yMaxExclusive
    ));
    const outside = collection.entries.filter((entry) => !inBounds.includes(entry));
    const outsideSet = new Set(outside);
    const aliasYShiftChunks = outside.length > 0
      ? Math.min(...outside.map((entry) => entry.chunkY)) - expected.yMin
      : null;
    let comparedPairs = 0;
    let identicalPairs = 0;
    let differingBytes = 0;
    if (aliasYShiftChunks !== null) {
      for (const inBoundsEntry of inBounds) {
        const alias = collection.byCoordinate.get(
          `${inBoundsEntry.chunkX},${inBoundsEntry.chunkY + aliasYShiftChunks}`,
        );
        if (!alias || !outsideSet.has(alias)) continue;
        comparedPairs += 1;
        if (alias.decoded.equals(inBoundsEntry.decoded)) {
          identicalPairs += 1;
        } else {
          for (let indexByte = 0; indexByte < alias.decoded.length; indexByte += 1) {
            if (alias.decoded[indexByte] !== inBoundsEntry.decoded[indexByte]) {
              differingBytes += 1;
            }
          }
        }
      }
    }
    duplicateAudit[kindName] = {
      expectedPairs: expectedEntryCount,
      aliasYShiftChunks,
      comparedPairs,
      identicalPairs,
      differingBytes,
      allAliasesIdentical:
        inBounds.length === expectedEntryCount
        && outside.length === expectedEntryCount
        && comparedPairs === expectedEntryCount
        && identicalPairs === comparedPairs,
    };
  }
  return {
    path: relativePath,
    archiveEntryCount: index.entries.length,
    expectedInBoundsRect: expected,
    layerSummary,
    duplicateAudit,
  };
}

function analyzeMapEncoding(repoRoot, inputs) {
  const ddsRelative = 'gayax-web/imports/gayax-client/map/base410.dds';
  const pngRelative = 'gayax-web/imports/gayax-client/map/base410.png';
  const e80Relative =
    'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json';
  const ddsBuffer = readInput(repoRoot, ddsRelative, inputs);
  const pngBuffer = readInput(repoRoot, pngRelative, inputs);
  const e80Report = readInput(repoRoot, e80Relative, inputs, { json: true });
  const dds = decodeClientDds(ddsBuffer, ddsRelative);
  const png = decodePng(pngBuffer);
  if (dds.width !== png.width || dds.height !== png.height) {
    throw new Error('base410 DDS/PNG 尺寸不一致');
  }
  const totalPixels = dds.width * dds.height;
  let exactRgbPixels = 0;
  let rgbAbsoluteDifferenceSum = 0;
  let maxRgbChannelDifference = 0;
  let alphaAbsoluteDifferenceSum = 0;
  let maxAlphaDifference = 0;
  for (let pixel = 0; pixel < totalPixels; pixel += 1) {
    let rgbEqual = true;
    for (let channel = 0; channel < 3; channel += 1) {
      const offset = pixel * 4 + channel;
      const difference = Math.abs(dds.rgba[offset] - png.data[offset]);
      if (difference !== 0) rgbEqual = false;
      rgbAbsoluteDifferenceSum += difference;
      maxRgbChannelDifference = Math.max(maxRgbChannelDifference, difference);
    }
    if (rgbEqual) exactRgbPixels += 1;
    const alphaDifference = Math.abs(dds.rgba[pixel * 4 + 3] - png.data[pixel * 4 + 3]);
    alphaAbsoluteDifferenceSum += alphaDifference;
    maxAlphaDifference = Math.max(maxAlphaDifference, alphaDifference);
  }
  const rendererSource = readInput(
    repoRoot,
    'gayax-web/public/world-renderer.js',
    inputs,
  ).toString('utf8');
  const clientMapSource = readInput(
    repoRoot,
    'gayax-web/src/client-map.js',
    inputs,
  ).toString('utf8');
  const rendererAcceptsPng = rendererSource.includes('base\\d{3}\\.png');
  const rendererAcceptsDds = rendererSource.includes('base\\d{3}\\.dds');
  const apiExposesDds = clientMapSource.includes('base${map.id}.dds');
  const baseDiskTemplate = e80Report.pathTemplates?.find(
    (entry) => entry.label === 'baseDisk' && entry.found,
  );
  const basePackTemplate = e80Report.pathTemplates?.find(
    (entry) => entry.label === 'basePack' && entry.found,
  );
  if (!baseDiskTemplate || !basePackTemplate) {
    throw new Error('E80 报告缺少已证实的 base DDS 路径模板');
  }
  return {
    dimensions: { width: dds.width, height: dds.height },
    dds: {
      fourCC: dds.fourCC,
      mipMapCount: dds.mipMapCount,
      bytes: ddsBuffer.length,
      sha256: sha256(ddsBuffer),
    },
    png: {
      sourceChannels: png.channels,
      hasAlphaMetadata: png.hasAlphaMetadata,
      bytes: pngBuffer.length,
      sha256: sha256(pngBuffer),
    },
    comparison: {
      exactRgbPixels,
      totalPixels,
      exactRgbRatio: exactRgbPixels / totalPixels,
      exactRgbPercent: (exactRgbPixels / totalPixels) * 100,
      meanAbsoluteRgbChannelDifference: rgbAbsoluteDifferenceSum / (totalPixels * 3),
      maxAbsoluteRgbChannelDifference: maxRgbChannelDifference,
      alphaAbsoluteDifferenceSum,
      maxAlphaDifference,
    },
    runtimePath: {
      pathEvidenceReport: e80Relative,
      pathEvidenceComplete: Boolean(baseDiskTemplate.found && basePackTemplate.found),
      originalDiskPath: baseDiskTemplate.value,
      originalDiskFileOffsets: baseDiskTemplate.fileOffsetHexes,
      originalArchivePath: basePackTemplate.value,
      originalArchiveFileOffsets: basePackTemplate.fileOffsetHexes,
      importedRendererPattern: '/api/client-map/assets/base\\d{3}\\.png',
      rendererAcceptsPng,
      rendererAcceptsDds,
      apiExposesDds,
      aligned: rendererAcceptsPng && rendererAcceptsDds && apiExposesDds,
    },
  };
}

function auditReferenceFields(referenceSource) {
  const start = referenceSource.indexOf('      const activeZone =');
  const end = referenceSource.indexOf('      };\n    })', start);
  const block = start >= 0 && end > start ? referenceSource.slice(start, end) : '';
  const fields = [...block.matchAll(/^        ([A-Za-z_$][\w$]*)[,:]/gm)]
    .map((match) => match[1]);
  const branchStart = referenceSource.indexOf("else if (zoneId === '420')");
  const branchEnd = referenceSource.indexOf('} else if (zoneId !==', branchStart);
  const overlayBranch = branchStart >= 0 && branchEnd > branchStart
    ? referenceSource.slice(branchStart, branchEnd)
    : '';
  const overlayBranchUsesActiveZoneId410 = /activeZoneId\s*=\s*marketZone/.test(
    overlayBranch,
  );
  const overlayBranchLooksUpMarketZone410 =
    /const\s+marketZone\s*=\s*zoneById\.get\(\s*['"]410['"]\s*\)/.test(
      overlayBranch,
    );
  return {
    zoneArchiveFields: fields,
    twoLayerFields: ['parentZoneId', 'regionZoneId', 'runtimeZoneId']
      .filter((field) => fields.includes(field)),
    serverOverlayFields: ['serverOverlayZoneId', 'overlayZoneId', 'shadowRecord']
      .filter((field) => fields.includes(field)),
    overlayBranchUsesActiveZoneId410,
    overlayBranchLooksUpMarketZone410,
    zone420ResolvedActiveZoneId:
      overlayBranchUsesActiveZoneId410 && overlayBranchLooksUpMarketZone410
        ? 410
        : null,
    activeZoneNameDerivedFromActiveZone:
      /activeZoneName:\s*activeZone\?\.name\s*\?\?\s*null/.test(referenceSource),
  };
}

function buildWebModelAudit({
  repoRoot,
  inputs,
  content,
  zoneData,
  clientMap,
  environment,
  clientDetail,
  portalsAndCreateLocations,
  travelNetwork,
  zoningPoints,
  visual499,
  mapEncoding,
  clientZones,
  heightReport,
}) {
  const referenceSource = readInput(repoRoot, 'gayax-web/src/reference.js', inputs)
    .toString('utf8');
  const referenceAudit = auditReferenceFields(referenceSource);
  const zoneArchiveSource = `${referenceSource}\n${readInput(
    repoRoot,
    'gayax-web/src/worlds.js',
    inputs,
  ).toString('utf8')}`;
  const terrainArchive = JSON.parse(
    readInput(repoRoot, 'gayax-web/imports/gayax-client-terrain.json', inputs)
      .toString('utf8'),
  );
  const terrainZones = terrainArchive.zones ?? [];
  const zone410Name = content.zones.find((zone) => Number(zone.id) === 410)?.name ?? null;
  const zone420ActiveZoneNameResolved =
    referenceAudit.zone420ResolvedActiveZoneId === 410 ? zone410Name : null;
  const sameZoneIdSet = (left, right) => {
    const leftSet = new Set(left.map(Number));
    const rightSet = new Set(right.map(Number));
    return (
      leftSet.size === rightSet.size
      && [...leftSet].every((zoneId) => rightSet.has(zoneId))
    );
  };
  const canonical499Members = visual499.canonicalMemberZoneIds.map(Number);
  const current499Has410 = (
    canonical499Members.includes(410)
    && sameZoneIdSet(visual499.current.webModernCompositionIds, canonical499Members)
    && sameZoneIdSet(visual499.current.webLegacyMembershipIds, canonical499Members)
    && sameZoneIdSet(visual499.current.baseMapMembers, canonical499Members)
    && sameZoneIdSet(visual499.current.environmentComposition, canonical499Members)
    && sameZoneIdSet(visual499.current.scatterMembers, canonical499Members)
    && visual499.current.detail.sourceLayoutCount === canonical499Members.length
  );
  const zone599YShiftExplicit = (
    /599[\s\S]{0,240}(?:yShiftChunks|yShift|rawDeclaredRect|correctedRegionRect|1006|1016)/.test(
      zoneArchiveSource,
    )
    && zoneArchiveSource.includes('zones.txt')
  );
  const zone500TerrainEntry = terrainZones.find(
    (zone) => String(zone.id) === '500',
  ) ?? null;
  const zone500AnomalyKeyPresent = objectHasMatchingKey(
    zone500TerrainEntry,
    /anomal|duplicate|alias|yshift|rawdeclared|corrected/i,
  );
  const zone500TerrainExplicit = Boolean(
    zone500TerrainEntry && zone500AnomalyKeyPresent,
  );
  const rawPortalIdSet = new Set(
    portalsAndCreateLocations.rawPortalIds.map(Number),
  );
  const webConsumedPortalIdSet = new Set(
    travelNetwork.nodes
      .map((node) => Number(node.portalId))
      .filter(Number.isInteger),
  );
  const portalCoverageComplete = (
    rawPortalIdSet.size > 0
    && rawPortalIdSet.size === webConsumedPortalIdSet.size
    && [...rawPortalIdSet].every((portalId) => webConsumedPortalIdSet.has(portalId))
  );
  const allCreateLocationIdSet = new Set(
    portalsAndCreateLocations.createLocations.map((location) => Number(location.id)),
  );
  const consumedCreateLocationIdSet = new Set(
    travelNetwork.starterVillages
      .map((village) => Number(village.createLocationId))
      .filter(Number.isInteger),
  );
  const createLocationCoverageComplete = (
    allCreateLocationIdSet.size > 0
    && allCreateLocationIdSet.size === consumedCreateLocationIdSet.size
    && [...allCreateLocationIdSet].every((locationId) => (
      consumedCreateLocationIdSet.has(locationId)
    ))
  );
  const representedRegionNodes = new Set(
    travelNetwork.nodes
      .map((node) => Number(node.id))
      .filter((zoneId) => REGION_SET.has(zoneId)),
  );
  const regionGraphConsumed = (
    zoningPoints.selectedRegionRowCount > 0
    && zoningPoints.webProjection.selectedRegionRowsUsedAsTravelEdges
      === zoningPoints.selectedRegionRowCount
    && representedRegionNodes.size === THIRTY_REGION_IDS.length
    && THIRTY_REGION_IDS.every((zoneId) => representedRegionNodes.has(zoneId))
  );
  const requiredTwoLayerFields = ['parentZoneId', 'regionZoneId', 'runtimeZoneId'];
  const twoLayerAndOverlayModeled = (
    requiredTwoLayerFields.every((field) => referenceAudit.twoLayerFields.includes(field))
    && referenceAudit.serverOverlayFields.length > 0
    && !referenceAudit.overlayBranchUsesActiveZoneId410
  );
  const anomaliesModeled = zone599YShiftExplicit && zone500TerrainExplicit;
  const zone500HeightReport = heightReport.sourceZoneAnalysis
    .find((entry) => entry.zoneId === 500)?.client.coverage.h;
  return {
    travelNetwork: {
      nodes: travelNetwork.nodes.length,
      edges: travelNetwork.edges.length,
      directEdges: travelNetwork.edges.filter((edge) => !edge.combinedZoneMapping).length,
      combinedZoneEdges: travelNetwork.edges.filter((edge) => edge.combinedZoneMapping).length,
      totalDirections: travelNetwork.edges
        .reduce((sum, edge) => sum + edge.directions.length, 0),
      webDerivedEdges: travelNetwork.edges.filter((edge) => edge.webDerived).length,
      legacySplitZpids: travelNetwork.edges
        .find((edge) => edge.combinedZoneMapping)?.evidence?.legacySplitZpids ?? [],
      ticketRuntimePolicy: travelNetwork.ticketRuntimePolicy,
    },
    baseMapWorlds: clientMap.worldBaseMaps.map((world) => ({
      worldZoneId: Number(world.worldZoneId),
      expectedMemberZoneIds: world.expectedMemberZoneIds.map(Number),
      layerCount: world.layers.length,
      coveredArea: world.coverage.coveredArea,
    })),
    environmentComposition: environment.composition,
    referenceArchiveAudit: {
      ...referenceAudit,
      zone420UsesActiveZoneId410: referenceAudit.overlayBranchUsesActiveZoneId410,
      zone420ResolvedActiveZoneId: referenceAudit.zone420ResolvedActiveZoneId,
      zone420ActiveZoneName: zone420ActiveZoneNameResolved,
      zone420ActiveZoneNameMatches410:
        zone420ActiveZoneNameResolved !== null
        && zone420ActiveZoneNameResolved === zone410Name,
    },
    anomalyConsumption: {
      zone599YShiftExplicit,
      zone500TerrainExplicit,
      zone500TerrainImported: Boolean(zone500TerrainEntry),
      zone500AnomalyKeyPresent,
      importedClientTerrainZoneIds: terrainZones.map((zone) => zone.id),
    },
    checks: {
      regionGraphConsumed,
      visual499Includes410: current499Has410,
      portalAndCreateLocationFullyConsumed: (
        portalCoverageComplete && createLocationCoverageComplete
      ),
      twoLayerIdentityAnd420OverlayModeled: twoLayerAndOverlayModeled,
      anomalies599And500Modeled: anomaliesModeled,
      ddsPngPathAligned: mapEncoding.runtimePath.aligned,
    },
    drift: {
      regionGraphConsumed,
      visual499Includes410: current499Has410,
      portalAndCreateLocationFullyConsumed: (
        portalCoverageComplete && createLocationCoverageComplete
      ),
      twoLayerIdentityAnd420OverlayModeled: twoLayerAndOverlayModeled,
      anomalies599And500Modeled: anomaliesModeled,
      ddsPngPathAligned: mapEncoding.runtimePath.aligned,
      clientSelectorDiffersFromServer: clientZones.recordCount !== zoneData.runtime.length,
      rawPortalCoverageGap:
        portalsAndCreateLocations.webUnusedRegionPortalRowCount,
      rawCreateLocationCoverageGap:
        portalsAndCreateLocations.webUnusedCreateLocationIds.length,
      rawRegionGraphRows: zoningPoints.selectedRegionRowCount,
      rawRegionGraphComponents: zoningPoints.regionComponentCount,
    },
    expectedFailureFixtures: [
      {
        id: 'RF-W015-FX01',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: '30-region ZoningPoint graph is consumed by Web travel model',
        observed: {
          selectedRegionRowsUsedAsTravelEdges:
            zoningPoints.webProjection.selectedRegionRowsUsedAsTravelEdges,
          webNodes: travelNetwork.nodes.length,
        },
      },
      {
        id: 'RF-W015-FX02',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: '499 visual composition includes 410 and matches terrain authority',
        observed: {
          baseMapLayers: visual499.current.baseMapLayers,
          environmentBuildingRecords: visual499.current.environmentBuildingRecords,
          vegetationRecords: visual499.current.vegetationRecords,
          scatterRecords: visual499.current.scatterRecords,
          detailSourceLayoutCount: visual499.current.detail.sourceLayoutCount,
          terrainIncludes410: visual499.terrainAuthority.canonicalTerrainIncludes410,
        },
      },
      {
        id: 'RF-W015-FX03',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: 'all raw region Portal rows and CreateLocation records are consumed by Web',
        observed: {
          unusedRegionPortals:
            portalsAndCreateLocations.webUnusedRegionPortalRowCount,
          unusedCreateLocations:
            portalsAndCreateLocations.webUnusedCreateLocationIds,
        },
      },
      {
        id: 'RF-W015-FX04',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: 'explicit parent/runtime two-layer identity and 420 overlay contract are modeled',
        observed: {
          twoLayerFields: referenceAudit.twoLayerFields,
          serverOverlayFields: referenceAudit.serverOverlayFields,
          overlayUsesActiveZoneId410: referenceAudit.overlayBranchUsesActiveZoneId410,
        },
      },
      {
        id: 'RF-W015-FX05',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: '599 Y+10 shift and zone500 duplicate h/t anomalies are explicitly modeled',
        observed: {
          zone599YShiftExplicit,
          zone500TerrainExplicit,
          zone500HInBounds: zone500HeightReport?.presentChunks ?? null,
          zone500HOutsideBounds: zone500HeightReport?.outsideDeclaredBounds ?? null,
        },
      },
      {
        id: 'RF-W015-FX06',
        marker: '[RF-W015 EXPECTED FAILURE]',
        condition: 'client-original DDS path and Web renderer path are coherent',
        observed: mapEncoding.runtimePath,
      },
    ],
  };
}

function buildFindings(reportParts) {
  const zoneData = reportParts.serverAuthority.zoneData;
  const visual = reportParts.visualCompositionDrift;
  const zoningPoints = reportParts.zoningPoints;
  const portal = reportParts.portalsAndCreateLocations;
  const client = reportParts.clientProjection;
  const overlap = zoningPoints.overlapRisk;
  const grs500 = reportParts.terrainAndNeighborhood.heightAuthority.zone500Grs;
  const height500 = reportParts.terrainAndNeighborhood.heightAuthority.zone500;
  const encoding = reportParts.mapEncodingAndRuntimePath;
  const reference = reportParts.webModel.referenceArchiveAudit;
  const zpidCenterProbe = reportParts.serverAuthority.probes.find(
    (probe) => probe.id === 'zpid-106-110-center-maps-501',
  );
  const zpid106Box = overlap.zpid106.triggerBox;
  const zpidCenter = {
    x: (zpid106Box.xMin + zpid106Box.xMax) / 2,
    y: (zpid106Box.yMin + zpid106Box.yMax) / 2,
  };
  return [
    {
      id: 'RF-W015-01',
      grade: 'A',
      title: '服务端 split 使用数值升序，不是 MYD 物理行序',
      detail: `ZoneData ${zoneData.table.activeRowCount} 行按 ZoneID 升序进入运行时；420 物理第 ${zoneData.positions[420].physicalRowOneBased} 行、410 物理第 ${zoneData.positions[410].physicalRowOneBased} 行，运行时 410 第 ${zoneData.positions[410].runtimeRowOneBased} 行早于 420 第 ${zoneData.positions[420].runtimeRowOneBased} 行。410 与 420 bounds 完全相同=${zoningPoints.zone410420Shadow.boundsEqual}，499 split 中心结果=${zoningPoints.zone410420Shadow.split499CenterResult}。`,
    },
    {
      id: 'RF-W015-02',
      grade: 'A/B',
      title: '499 视觉组合漏 410，但服务端融合地形包含 410',
      detail: `terrain fuse 来源=${JSON.stringify(visual.terrainAuthority.sourceZoneIds)}；当前 base 成员=${JSON.stringify(visual.current.baseMapMembers)}，environment/scatter 成员=${JSON.stringify(visual.current.environmentComposition)}/${JSON.stringify(visual.current.scatterMembers)}。加入 410 后 base 层 ${visual.current.baseMapLayers}→${visual.with410.baseMapLayers}、建筑 ${visual.current.environmentBuildingRecords}→${visual.with410.environmentBuildingRecords}、植被 ${visual.current.vegetationRecords}→${visual.with410.vegetationRecords}、散布 ${visual.current.scatterRecords}→${visual.with410.scatterRecords}、detail source ${visual.current.detail.sourceLayoutCount}→${visual.with410.detail.sourceLayoutCount}。`,
    },
    {
      id: 'RF-W015-03',
      grade: 'A',
      title: '30-region ZoningPoint 子图没有进入 Web 运行图',
      detail: `${zoningPoints.rawRecordCount} 行中 ${zoningPoints.selectedRegionRowCount} 行两端均属 30 regions，形成 ${zoningPoints.uniqueRegionPairCount} 对/${zoningPoints.regionComponentCount} 组件；Web ${zoningPoints.webProjection.nodes} 节点图消费 ${zoningPoints.webProjection.directDirectionCount} 条 direct 方向加 ${zoningPoints.webProjection.combinedZoneEdges} 条组合边，selected region 行中 ${zoningPoints.webProjection.selectedRegionRowsUsedAsTravelEdges} 行成为 Web 旅行边。`,
    },
    {
      id: 'RF-W015-04',
      grade: 'A',
      title: 'Portal 与 CreateLocation 覆盖率不足',
      detail: `${portal.rawPortalRowCount} 条 Portal 中 ${portal.regionPortalRowCount} 条位于 30 regions（${portal.regionsWithPortalCount} 区有、${portal.regionsWithoutPortalIds.length} 区无）；Web 用 ${portal.webConsumedPortalRowCount} 个锚点 ID，其中 ${portal.webConsumedRegionPortalIds.length} 个属于 region，${portal.webUnusedRegionPortalRowCount} 条 region Portal 行未消费。${portal.createLocationCount} 个 CreateLocation Web 消费=${JSON.stringify(portal.webConsumedCreateLocationIds)}，未消费=${JSON.stringify(portal.webUnusedCreateLocationIds)}。`,
    },
    {
      id: 'RF-W015-05',
      grade: 'A',
      title: '客户端 zones.txt 选择器是第三份投影口径',
      detail: `客户端 ${client.recordCount} 行按文件序、runtimeFlags&2、半开矩形首命中；服务端按升序、闭区间、可选 Type 门控。599 的 Y 偏移 ${client.yShift599.yShiftChunks} chunk 使 ${client.yShift599.outsideDeclaredBoundsChunks} 个越界 chunk 命中 599。`,
    },
    {
      id: 'RF-W015-06',
      grade: 'A',
      title: 'ZPID 106/110 共框且 Priority 不同',
      detail: `两者 trigger box 完全相同=${overlap.exactTriggerBoxMatch}，中心 (${zpidCenter.x},${zpidCenter.y}) 的 split/position/client=${zpidCenterProbe?.serverSplitZoneId}/${zpidCenterProbe?.serverPositionZoneId}/${zpidCenterProbe?.clientSelectorZoneId}；106 是 ${overlap.zpid106.fromZoneId}→${overlap.zpid106.toZoneId} Priority=${overlap.zpid106.priority}，110 是 ${overlap.zpid110.fromZoneId}→${overlap.zpid110.toZoneId} Priority=${overlap.zpid110.priority}。必须保留原始行和方向告警，禁止静默翻转。`,
    },
    {
      id: 'RF-W015-07',
      grade: 'A',
      title: 'zone500.grs 的 h/t 各含一组完全重复的错位 Y-900 条目',
      detail: `h 与 t 各 ${grs500.layerSummary.h.totalEntries}/${grs500.layerSummary.t.totalEntries} 条：${grs500.layerSummary.h.inBoundsEntries} 条在真实 bounds（y${grs500.layerSummary.h.inBoundsRange.yMin}–${grs500.layerSummary.h.inBoundsRange.yMax}），另 ${grs500.layerSummary.h.outsideDeclaredBoundsEntries}/${grs500.layerSummary.t.outsideDeclaredBoundsEntries} 条位于 y${grs500.layerSummary.h.outsideRange.yMin}–${grs500.layerSummary.h.outsideRange.yMax}；两组逐字节相同=${grs500.duplicateAudit.h.allAliasesIdentical}/${grs500.duplicateAudit.t.allAliasesIdentical}。真实 h 与 server height 500 的 ${height500.serverEqualsClientHExactSamples}/${height500.expectedSamples} 个采样逐值一致。`,
    },
    {
      id: 'RF-W015-08',
      grade: 'A/B',
      title: '原版 DDS 底图路径与 Web PNG-only 消费链不一致',
      detail: `客户端二进制路径为 ${encoding.runtimePath.originalDiskPath} 与 ${encoding.runtimePath.originalArchivePath}；Web renderer PNG=${encoding.runtimePath.rendererAcceptsPng}、DDS=${encoding.runtimePath.rendererAcceptsDds}。base410 DDS/PNG 仅 ${encoding.comparison.exactRgbPercent.toFixed(7)}% RGB 像素完全相同，平均通道差 ${encoding.comparison.meanAbsoluteRgbChannelDifference.toFixed(7)}。`,
    },
    {
      id: 'RF-W015-09',
      grade: 'B',
      title: '双层地区身份未成为统一字段合同',
      detail: `当前 reference.zoneArchive 字段=${JSON.stringify(reference.zoneArchiveFields)}；双层字段=${JSON.stringify(reference.twoLayerFields)}，server overlay 字段=${JSON.stringify(reference.serverOverlayFields)}；420 通过 activeZoneId=${reference.zone420ResolvedActiveZoneId} 粗关联（activeZoneName=${reference.zone420ActiveZoneName}），未表达为独立 server overlay。`,
    },
  ];
}

function buildReportSummary(report) {
  return {
    auditId: AUDIT_ID,
    schemaVersion: AUDIT_SCHEMA,
    readOnly: true,
    zoneInventory: {
      clientZones: report.zoneInventory.total,
      activePlayable: report.zoneInventory.counts.activePlayable,
      legacyRegionInactive: report.zoneInventory.counts.legacyRegionInactive,
      serverOnlyMarketOverlay: report.zoneInventory.counts.serverOnlyMarketOverlay,
      clientNameOnly: report.zoneInventory.counts.clientNameOnly,
      thirtyRegionMembers: THIRTY_REGION_IDS.length,
      zoneDataRows: report.zoneInventory.zoneDataCount,
    },
    runtimeOrder: {
      physicalRows: report.serverAuthority.zoneData.table.physicalRowCount,
      runtimeRows: report.serverAuthority.zoneData.table.activeRowCount,
      zone410PhysicalRow: report.serverAuthority.zoneData.positions[410].physicalRowOneBased,
      zone420PhysicalRow: report.serverAuthority.zoneData.positions[420].physicalRowOneBased,
      zone410RuntimeRow: report.serverAuthority.zoneData.positions[410].runtimeRowOneBased,
      zone420RuntimeRow: report.serverAuthority.zoneData.positions[420].runtimeRowOneBased,
    },
    zoningPoints: {
      rawRows: report.zoningPoints.rawRecordCount,
      selectedRegionRows: report.zoningPoints.selectedRegionRowCount,
      uniquePairs: report.zoningPoints.uniqueRegionPairCount,
      components: report.zoningPoints.regionComponentCount,
      triggerCenterInTarget: report.zoningPoints.directionalAudit.triggerCenterInTargetCount,
      triggerCenterInSourceOnly: report.zoningPoints.directionalAudit.triggerCenterInSourceOnlyCount,
    },
    expectedFailureCount: report.webModel.expectedFailureFixtures.length,
    modeledDriftChecksPassed: Object.values(report.webModel.checks)
      .filter(Boolean).length,
    modeledDriftChecksFailed: Object.values(report.webModel.checks)
      .filter((passed) => !passed).length,
    twoLayerAnswer:
      'UI 与数据模型必须同时保留 parentZoneId（199/299/399/499/599）与 regionZoneId/runtimeZoneId（100–104、200–204、300–304、400–410、500–503）；显示为“父区 / 子区”，地区页按父区聚合，传送触发与运行时日志按子区。',
  };
}

function summarizeInputs(inputs) {
  const unique = new Map();
  for (const input of inputs) unique.set(input.path, input);
  return [...unique.values()].sort((left, right) => left.path.localeCompare(right.path));
}

export function buildAuditReport(options = {}) {
  const scriptPath = fileURLToPath(import.meta.url);
  const projectRoot = path.resolve(
    options.projectRoot ?? path.dirname(path.dirname(scriptPath)),
  );
  const repoRoot = path.resolve(
    options.repoRoot ?? path.dirname(projectRoot),
  );
  const inputs = [];
  const content = readInput(
    repoRoot,
    'gayax-web/imports/gayax-content.json',
    inputs,
    { json: true },
  );
  const zoningPointArchive = readInput(
    repoRoot,
    'gayax-web/imports/gayax-zoning-points.json',
    inputs,
    { json: true },
  );
  const characterInit = readInput(
    repoRoot,
    'gayax-web/imports/gayax-character-init.json',
    inputs,
    { json: true },
  );
  const clientMap = readInput(
    repoRoot,
    'gayax-web/imports/gayax-client-map.json',
    inputs,
    { json: true },
  );
  const environment = readInput(
    repoRoot,
    'gayax-web/imports/gayax-environment.json',
    inputs,
    { json: true },
  );
  const clientDetail = readInput(
    repoRoot,
    'gayax-web/imports/gayax-client-detail.json',
    inputs,
    { json: true },
  );
  const zoneLoadingReport = readInput(
    repoRoot,
    'gayax-web/output/reverse-map-grs-authority/zone-loading-report.json',
    inputs,
    { json: true },
  );
  const combinedReport = readInput(
    repoRoot,
    'gayax-web/output/reverse-map-grs-authority/combined-zone-state-report.json',
    inputs,
    { json: true },
  );
  const heightReport = readInput(
    repoRoot,
    'gayax-web/output/reverse-map-grs-authority/height-authority-report.json',
    inputs,
    { json: true },
  );
  readInput(repoRoot, 'gayax-web/src/environment-layout.js', inputs);
  readInput(repoRoot, 'gayax-web/src/client-map-placement.js', inputs);
  readInput(repoRoot, 'gayax-web/src/travel-network.js', inputs);
  const zoneData = analyzeZoneData(repoRoot, inputs);
  const portalTable = readMyTable(repoRoot, 'Portal', inputs);
  const rawPortals = portalTable.rows.map((entry) => entry.row);
  const clientZones = analyzeClientZones(repoRoot, inputs, zoneData);
  const parentSelectors = analyzeParentSelectors(zoneData, clientZones.records);
  const serverRules = analyzeServerRules(zoneData, parentSelectors, clientZones);
  const zoneInventory = analyzeZoneInventory(
    content,
    zoneData,
    clientMap,
    rawPortals,
  );
  const regionHierarchy = analyzeRegionHierarchy(
    zoneData,
    content,
    clientMap,
    environment,
  );
  const travelNetwork = getTravelNetwork();
  const portalsAndCreateLocations = analyzePortalsAndCreateLocations({
    rawPortals,
    content,
    characterInit,
    travelNetwork,
  });
  const zoningPoints = analyzeZoningPoints({
    repoRoot,
    inputs,
    zoningPointArchive,
    content,
    zoneData,
    travelNetwork,
  });
  const visual499 = planVisualComposition499({
    canonicals: regionHierarchy.regions,
    clientMap,
    environment,
    clientDetail,
    heightReport,
  });
  const zone500Grs = analyzeZone500Grs(repoRoot, inputs, zoneData);
  const terrainAndNeighborhood = analyzeNeighborhoodAndHeight(
    heightReport,
    combinedReport,
    zone500Grs,
  );
  const mapEncoding = analyzeMapEncoding(repoRoot, inputs);
  const report = {
    schemaVersion: AUDIT_SCHEMA,
    auditId: AUDIT_ID,
    title: 'RF-W015 Zone 双层地区身份、服务端 split 与 Web 组合权威漂移审计',
    status: 'read-only-evidence-and-expected-failure-fixtures',
    metadata: {
      date: '2026-12-18',
      timezone: 'Asia/Shanghai',
      baselineCommit: 'd7cd9cbb24c5b2407d151fe8c04c54264a37b3a8',
      auditedHead: '770f2bc4b493a6ee05581f1f30ce3a4fd852d645',
      productionMappingModified: false,
      scope: [
        '只读原始表、客户端 zones.txt、GRS、ZIP/JSON 归档、PNG/DDS 与 Web 消费端源码',
        '生产映射、共享文档/CSV/README/版本文件、W013/W014/W118/W119 文件均不修改',
      ],
    },
    twoLayerIdentity: TWO_LAYER_IDENTITY_CONTRACT,
    inputs: [],
    serverAuthority: {
      zoneData: {
        table: zoneData.table,
        physicalOrder: zoneData.physicalOrder,
        runtimeOrder: zoneData.runtimeOrder,
        physicalRuntimeDiffer: zoneData.physicalRuntimeDiffer,
        positions: zoneData.positions,
        rows: zoneData.rows,
      },
      rules: serverRules.splitRules,
      combinedZoneChecks: serverRules.combinedZoneChecks,
      parentMatrices: parentSelectors,
      selectorEquivalence: serverRules.equivalence,
      probes: serverRules.probes,
      directCalls: serverRules.directCalls,
    },
    clientProjection: {
      recordCount: clientZones.recordCount,
      bit1PassCount: clientZones.bit1PassCount,
      bit2PassCount: clientZones.bit2PassCount,
      selectorRules: clientZones.selectorRules,
      yShift599: clientZones.yShift599,
      archivedReportChecks: {
        recordCount: zoneLoadingReport.zones.count,
        bit1PassCount: zoneLoadingReport.zones.bit1PassCount,
        checks: zoneLoadingReport.checks,
      },
    },
    zoneInventory,
    regionHierarchy,
    portalsAndCreateLocations,
    zoningPoints,
    visualCompositionDrift: visual499,
    terrainAndNeighborhood,
    coarseBlend220GridHistorical: {
      verificationStatus: 'inherited-not-independently-recomputed',
      authoritative: false,
      source: 'prior task handoff snapshot; no reproducible 220-grid calculation artifact was located in the workspace during this run',
      values: [
        { parentZoneId: 199, inheritedMismatchCells: 8838 },
        { parentZoneId: 299, inheritedMismatchCells: 17037 },
        { parentZoneId: 399, inheritedMismatchCells: 14076 },
        { parentZoneId: 499, inheritedMismatchCells: 66937 },
        { parentZoneId: 599, inheritedMismatchCells: 0 },
      ],
      claimsNotReliedUpon: [
        '499 的 66937 中 36220 当前无 Web 覆盖，加入 410 后降为 0',
        '任何未提供完整 220-grid 定义、输入哈希与可重跑脚本的整数',
      ],
    },
    mapEncodingAndRuntimePath: mapEncoding,
    evidenceGrades: {
      A: [
        'ZoneData.frm/.MYD 55 行与运行时升序复算',
        'zones.txt 49 行 GBK 解析、runtimeFlags 与矩形首命中复算',
        'ZoningPoint 110 行原始字节哈希、62 行子图与方向复算',
        'Portal 42 行与 CreateLocation 5 行原始归档',
        'combined/height 既有确定性报告与 500.grs 实解重复块',
        'base410 DDS/PNG 现场解码与像素差',
      ],
      B: [
        '30 regions 按五个 parentZone 的层级与视觉聚合',
        '410 保留独立运行时连接同时纳入 499 世界视觉组合',
        '420 作为 499/410 体系的 server-only overlay 表达',
      ],
      C: [
        'zone500 h/t 错位重复条目的加载器最终选择与覆盖策略',
        '599 Y+10 对客户端现存状态机与落点的运行时后果',
        'ZPID106/110 同框的来源与运行态优先级冲突处理',
      ],
      D: [
        '本轮未进行浏览器运行态、存档迁移或生产映射修改验证',
      ],
    },
    residuals: [
      {
        id: 'RF-W015-R01',
        grade: 'C',
        text: '220-grid coarse-blend 历史数字（8838/17037/14076/66937/0）缺少本轮可重算定义与脚本，只作非权威残余记录。',
      },
      {
        id: 'RF-W015-R02',
        grade: 'C',
        text: 'zone500.grs h/t 各 100 条错位别名与真实块逐字节相同，但客户端加载器最终是覆盖、去重还是双份入槽尚未运行态取证。',
      },
      {
        id: 'RF-W015-R03',
        grade: 'C',
        text: 'zones.txt#599 声明矩形比 ZoneData 上移 10 chunk；不静默修正原文件，需在映射元数据中同时保留 rawDeclared 与 correctedRegionRect 并告警。',
      },
      {
        id: 'RF-W015-R04',
        grade: 'B/C',
        text: 'ZPID106 与 ZPID110 同框、ZPID105/110 触发中心落源区；方向语义未获运行态互证，保留原始 Priority 与双端端点。',
      },
      {
        id: 'RF-W015-R05',
        grade: 'B/C',
        text: '37 邻域只能补回 1054/2160 个未覆盖 chunk；299 有 31 个 gap 命中外来 405，最终加载/分配行为仍需运行态复核。',
      },
      {
        id: 'RF-W015-R06',
        grade: 'D',
        text: '本交付未改生产映射、未跑浏览器验收，只提供证据、漂移门禁与故意失败夹具。',
      },
    ],
    recommendations: [
      {
        id: 'RF-W015-A01',
        priority: 'P0',
        text: '统一地区身份为 parentZoneId + regionZoneId/runtimeZoneId 两字段；UI 显示“父区 / 子区”（如“北海之国 / 哈坎雪原”），地区页按父区聚合，传送节点与触发器按子区建模。',
      },
      {
        id: 'RF-W015-A02',
        priority: 'P0',
        text: '将 410 纳入 499 的视觉组合清单（base/environment/vegetation/scatter/detail 与 499 terrain 对齐），同时保留 410 独立运行时连接身份，不把 410→499 简化成覆盖整张 410 世界的触发盒。',
      },
      {
        id: 'RF-W015-A03',
        priority: 'P0',
        text: '将 420 建模为共享 410 bounds 的 server-only market overlay/shadow record，并挂到 499 父区；禁止静默合并到 410，持续输出 bounds-collision/masked-by-410 告警。',
      },
      {
        id: 'RF-W015-A04',
        priority: 'P1',
        text: '建立 30-region/62-row ZoningPoint 图注册表作为权威子区层；当前 17-active/36-direction Web 图作为运行时投影，保留 both-layer provenance。',
      },
      {
        id: 'RF-W015-A05',
        priority: 'P1',
        text: '以 zones.txt 独立 selector cache 投影实现子区映射，并同时披露 runtimeFlags、文件序、半开矩形与 599 Y+10 冲突，不用该缓存取代 parent/runtime 双层模型。',
      },
      {
        id: 'RF-W015-A06',
        priority: 'P1',
        text: '对 599 Y+10 与 zone500 h/t 重复块建立显式 anomaly metadata（raw/corrected/identicalAliases），禁止无记录修正。',
      },
      {
        id: 'RF-W015-A07',
        priority: 'P1',
        text: '补齐 36 条 region Portal 行与 CreateLocation 2/4 的消费策略；区分 Portal 目的地锚点语义与 ZoningPoint 触发器，不把 Portal.zoneID 当来源区。',
      },
      {
        id: 'RF-W015-A08',
        priority: 'P2',
        text: '统一 base map 路径：要么 renderer 直接消费 DDS，要么固定可复现的 DDS→PNG 规范化管线并记录 base410 实测像素误差，禁止默默假设 PNG 与原版 DDS 相等。',
      },
      {
        id: 'RF-W015-A09',
        priority: 'P2',
        text: '220-grid 指标在补全定义与可重跑脚本前不得写入回归门禁或对外结论。',
      },
    ],
  };
  report.webModel = buildWebModelAudit({
    repoRoot,
    inputs,
    content,
    zoneData,
    clientMap,
    environment,
    clientDetail,
    portalsAndCreateLocations,
    travelNetwork,
    zoningPoints,
    visual499,
    mapEncoding,
    clientZones,
    heightReport,
  });
  report.inputs = summarizeInputs(inputs);
  report.findings = buildFindings(report);
  report.summary = buildReportSummary(report);
  return report;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  if (Number.isInteger(value)) return value.toLocaleString('en-US');
  return Number(value.toFixed(6)).toString();
}

function formatPercent(value, digits = 4) {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(digits).replace(/0+$/, '').replace(/\.$/, '')}%`;
}

function code(value) {
  return `\`${value}\``;
}

function table(headers, rows) {
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');
}

export function renderMarkdown(report) {
  const lines = [];
  lines.push(`# ${report.auditId} Zone 双层地区身份、服务端 split 与 Web 组合权威漂移审计`);
  lines.push('');
  lines.push('> [!summary]');
  lines.push(`> ${report.summary.twoLayerAnswer}`);
  lines.push('>');
  lines.push('> 本报告为只读证据与故意失败门禁：不修改生产映射。当前 Web 若通过断言则说明漂移已被真实修复；未修复时 6 个 `[RF-W015 EXPECTED FAILURE]` 夹具应保持失败。');
  lines.push('');
  lines.push('## 0. 直接结论：UI 与数据模型必须保留两层地区身份');
  lines.push('');
  lines.push(table(
    ['字段', '取值层', '权威用途', '不得混用'],
    [
      [
        code('parentZoneId'),
        `${code('199')} / ${code('299')} / ${code('399')} / ${code('499')} / ${code('599')}`,
        '世界组合、base map、terrain、environment、碰撞、加载边界、UI 地图容器、地区层级',
        '不得用单个 region 代替父区聚合',
      ],
      [
        code('regionZoneId') + ' / ' + code('runtimeZoneId'),
        code('100–104') + ', ' + code('200–204') + ', ' + code('300–304') + ', ' + code('400–410') + ', ' + code('500–503'),
        '服务端 split、ZoningPoint 两端、客户端 selector、传送/票券、详情日志；允许 current 回退 parent',
        '不得把父区或旧世界投影写成 runtime 子区',
      ],
    ],
  ));
  lines.push('');
  lines.push(`- UI 标签合同：${code('${parentDisplayName} / ${regionDisplayName}')}，例如 ${code('北海之国 / 哈坎雪原')}，同时保留 ${code('parentZoneId=199')} 与 ${code('regionZoneId=101')}。`);
  lines.push(`- ${code('499')} 父区视觉组合必须纳入 ${code('410')}；${code('410')} 仍保留独立运行时连接身份。`);
  lines.push(`- ${code('420')} 与 ${code('410')} bounds 完全相同，数值升序下被 ${code('410')} 遮蔽；必须作为 ${code('server-only-market-overlay/shadow')} 保留并告警，禁止静默合并。`);
  lines.push(`- 客户端 ${code('zones.txt')} selector 是第三份投影/缓存口径，不能取代双层模型。`);
  lines.push('');
  lines.push('## 1. 元数据、只读边界与输入身份');
  lines.push('');
  lines.push(table(
    ['项目', '值'],
    [
      ['审计 ID', code(report.auditId)],
      ['日期/时区', `${report.metadata.date} / ${report.metadata.timezone}`],
      ['基线 / 审计 HEAD', `${code(report.metadata.baselineCommit)} / ${code(report.metadata.auditedHead)}`],
      ['生产映射修改', code(report.metadata.productionMappingModified)],
      ['允许产物', '四项 W015 文件：脚本、JSON、MD、故意失败测试'],
    ],
  ));
  lines.push('');
  lines.push(table(
    ['角色', '路径', '字节', 'SHA-256'],
    report.inputs.map((input) => [
      input.role ?? '—',
      code(input.path),
      formatNumber(input.bytes),
      code(input.sha256),
    ]),
  ));
  lines.push('');
  lines.push('## 2. 服务端 ZoneData 与 split 权威');
  lines.push('');
  lines.push(`- ${code('read_zonedata_table@0x0805233c')} 执行 ${code('select ... from ZoneData order by ZoneID limit %d')}；MYD 物理 55 行与运行时数值升序不同。`);
  lines.push(`- ${code('410')}：物理第 ${report.serverAuthority.zoneData.positions[410].physicalRowOneBased} 行，运行时第 ${report.serverAuthority.zoneData.positions[410].runtimeRowOneBased} 行；${code('420')}：物理第 ${report.serverAuthority.zoneData.positions[420].physicalRowOneBased} 行，运行时第 ${report.serverAuthority.zoneData.positions[420].runtimeRowOneBased} 行。`);
  lines.push(`- ${code('get_player_split_zoneid@0x080e6d84')} 不检查点是否位于 current 父区 bounds；${code('get_zoneid_for_position@0x080e6eb0')} 仅在 ${code('get_zone_type(current)==0')} 时扫描。`);
  lines.push(`- ${code('is_combined_zone@0x080e6d34')} 判断 ${code('zone_id % 100 > 0x59')}。`);
  lines.push('');
  lines.push(table(
    ['父区', '总 chunks', 'split 子区覆盖', 'split 回退父区', 'position 与 split 等价', '客户端 selector 命中', '客户端未命中'],
    report.serverAuthority.parentMatrices.map((matrix) => [
      `${code(matrix.parentZoneId)} ${matrix.parentName}`,
      formatNumber(matrix.totalChunks),
      formatNumber(matrix.serverSplit.coveredChildChunks),
      formatNumber(matrix.serverSplit.fallbackToParentChunks),
      matrix.serverPosition.equalsSplit ? '是' : '否',
      formatNumber(matrix.clientSelector.mappedChunks),
      formatNumber(matrix.clientSelector.unmappedChunks),
    ]),
  ));
  lines.push('');
  for (const matrix of report.serverAuthority.parentMatrices) {
    lines.push(`- ${code(matrix.parentZoneId)} split 分布：${code(JSON.stringify(matrix.serverSplit.counts))}；客户端分布：${code(JSON.stringify(matrix.clientSelector.counts))}。`);
  }
  lines.push(`- 关键探针：${report.serverAuthority.probes.map((probe) => (
    `${code(probe.id)} => split ${probe.serverSplitZoneId}, position ${probe.serverPositionZoneId}, client ${probe.clientSelectorZoneId}`
  )).join('；')}。`);
  lines.push('');
  lines.push('## 3. 客户端 zones.txt selector 分离口径');
  lines.push('');
  const shift = report.clientProjection.yShift599;
  lines.push(`- 规则：${code(report.clientProjection.selectorRules.order)}、${code(report.clientProjection.selectorRules.eligibility)}、${code(report.clientProjection.selectorRules.rectangle)}；不要求点在 current 父区 bounds 内。`);
  lines.push(`- ${code('zones.txt#599')} 声明矩形 ${code(`${shift.declaredRect.xMin},${shift.declaredRect.yMin} ${shift.declaredRect.width}×${shift.declaredRect.height}`)}，ZoneData/500 块应为 ${code(`${shift.expectedRect.xMin},${shift.expectedRect.yMin} ${shift.expectedRect.width}×${shift.expectedRect.height}`)}，Y 上移 ${code(shift.yShiftChunks)} chunk。`);
  lines.push(`- 声明矩形中 ${formatNumber(shift.overlapChunks)} chunks 与真实 bounds 重叠但输给旧 child；${formatNumber(shift.outsideDeclaredBoundsChunks)} chunks 位于 y ${shift.outsideYRange.min}–${shift.outsideYRange.maxInclusive} 越界并命中 ${code('599')}。声明矩形分布 ${code(JSON.stringify(shift.declaredRectMappedCounts))}。`);
  lines.push(`- 外部点泄漏：${code('(-9000,4000)')} 在真实 599 外，但服务端两选择器均返回 ${code('520')}，客户端 selector 返回 ${code('0')}。`);
  lines.push(`- 共位中心：ZPID106/110 的 ${code('(-12363.5,3886.5)')} 在服务端 split、position 与客户端 selector 均为 ${code('501')}，不是 ${code('520')} 或 ${code('599')}。`);
  lines.push('');
  lines.push('## 4. 49 Zone 清单与 30-region 层级');
  lines.push('');
  const inventory = report.zoneInventory;
  lines.push(`- 49 条客户端 Zone：${inventory.counts.activePlayable} active playable + ${inventory.counts.legacyRegionInactive} inactive legacy region + ${inventory.counts.serverOnlyMarketOverlay} server-only 420 + ${inventory.counts.clientNameOnly} placeholders (1/107)。`);
  lines.push(`- ${code('410')} 同时属于 active playable 与 30-region 集合，分类只计一次；active∩30 = ${code(JSON.stringify(inventory.activeRegionIntersection))}。`);
  lines.push(`- ZoneData ${inventory.zoneDataCount} 行；与 49 客户端记录交集 ${inventory.zoneDataClientIntersection}；仅服务端 ID ${code(JSON.stringify(inventory.zoneDataWithoutClientMetadata))}；仅客户端元数据 ${code(JSON.stringify(inventory.clientMetadataWithoutZoneData))}。`);
  lines.push('');
  lines.push(table(
    ['父区', '成员', '状态区面积/chunk', '子区面积', '覆盖率', '全部在父区 bounds', '当前 Web base 层'],
    report.regionHierarchy.regions.map((region) => [
      `${code(region.parentZoneId)} ${region.parentName}`,
      code(region.memberZoneIds.join(',')),
      `${formatNumber(region.parentArea)} (${formatNumber(region.parentArea / REGION_AREA_PER_CHUNK)})`,
      formatNumber(region.memberAreaSum),
      formatPercent(region.coverageRatio),
      region.allMembersInsideParent ? '是' : '否',
      code(region.webBaseMapLayerIds.join(',')),
    ]),
  ));
  lines.push('');
  lines.push(table(
    ['Zone', '名称', '分类', '父区', 'runtime', 'Portal 行', '有 base map'],
    inventory.entries.map((entry) => [
      code(entry.zoneId),
      entry.name,
      code(entry.classification),
      entry.parentZoneId === null ? '—' : code(entry.parentZoneId),
      entry.runtimeZoneId === null ? '—' : code(entry.runtimeZoneId),
      formatNumber(entry.portalRowCount),
      entry.baseMapPresent ? '是' : '否',
    ]),
  ));
  lines.push('');
  lines.push('## 5. Portal 与 CreateLocation 覆盖');
  lines.push('');
  const portal = report.portalsAndCreateLocations;
  lines.push(`- Portal 原始/WEB 归档 ${portal.rawPortalRowCount}/${portal.contentPortalRowCount}，ID 集一致=${code(portal.portalIdSetsEqual)}；30 regions 内 ${portal.regionPortalRowCount} 行覆盖 ${portal.regionsWithPortalCount} 区，无 Portal 区=${code(JSON.stringify(portal.regionsWithoutPortalIds))}。`);
  lines.push(`- Web 消费 ${portal.webConsumedPortalRowCount} 个 Portal ID：${code(JSON.stringify(portal.webConsumedPortalIds))}；其中 region 内 ${code(JSON.stringify(portal.webConsumedRegionPortalIds))}，未消费 region 行 ${portal.webUnusedRegionPortalRowCount} 个，非 region 消费=${code(JSON.stringify(portal.webConsumedNonRegionPortalIds))}。`);
  lines.push(`- CreateLocation ${portal.createLocationCount} 条：${code(portal.createLocations.map((location) => `${location.id}→${location.zoneId}`).join(', '))}；Web 消费 ${code(JSON.stringify(portal.webConsumedCreateLocationIds))}，未消费 ${code(JSON.stringify(portal.webUnusedCreateLocationIds))}。`);
  lines.push('');
  lines.push('## 6. 62 条 30-region ZoningPoint 行与方向审计');
  lines.push('');
  const zp = report.zoningPoints;
  lines.push(`- 原始 ${zp.rawRecordCount} 行 × ${zp.recordLength} B × ${zp.fieldCount} 字段；原始字节 SHA-256 复验 ${zp.recordSha256VerifiedCount}/${zp.rawRecordCount}。`);
  lines.push(`- 两端均在 30 regions 的 ${zp.selectedRegionRowCount} 行形成 ${zp.uniqueRegionPairCount} 个无向对、${zp.rowsPerPairDistribution['2']} 对双行与 ${zp.rowsPerPairDistribution['3']} 对三行；30 节点图含 ${zp.regionComponentCount} 个组件（含孤立 201/202/203）。`);
  lines.push(`- 组件：${zp.regionComponents.map((component) => code(`{${component.join(',')}}`)).join('、')}。`);
  lines.push(`- 触发中心：${zp.directionalAudit.triggerCenterInTargetCount}/${zp.selectedRegionRowCount} 在 ${code('ToZoneID')}；仅在源区的 ${zp.directionalAudit.triggerCenterInSourceOnlyCount} 行为 ${code(JSON.stringify(zp.directionalAudit.sourceOnlyZpids))}。全部 ${code('dx=0,dy=0,need_itemid=0')}；dz 值=${code(JSON.stringify(zp.directionalAudit.dzValues))}。`);
  lines.push(`- 跨百位父区仅 ${zp.crossParentRows.map((row) => `${row.zpid}:${row.fromZoneId}→${row.toZoneId}`).join('、')}；其余 48 行 = ${zp.remainingActiveDirectRowCount} 条 active↔active (${zp.remainingActiveDirectPairCount} 对) + ${zp.remainingInactiveZoneRowCount} 条 inactive zones 1–7；触碰 420 行=${zp.rowsTouching420}。`);
  lines.push(`- 方向/同框风险：ZPID106 (${zp.overlapRisk.zpid106.fromZoneId}→${zp.overlapRisk.zpid106.toZoneId}, P=${zp.overlapRisk.zpid106.priority}) 与 ZPID110 (${zp.overlapRisk.zpid110.fromZoneId}→${zp.overlapRisk.zpid110.toZoneId}, P=${zp.overlapRisk.zpid110.priority}) trigger box 完全相同=${code(zp.overlapRisk.exactTriggerBoxMatch)}。${zp.overlapRisk.recommendation}`);
  lines.push('');
  lines.push('## 7. Web travel 投影漂移与 499 视觉组合');
  lines.push('');
  const web = report.webModel;
  lines.push(`- Web 图：${web.travelNetwork.nodes} 节点、${web.travelNetwork.edges} 边、${web.travelNetwork.directEdges} direct + ${web.travelNetwork.combinedZoneEdges} combined、${web.travelNetwork.totalDirections} 方向、${web.travelNetwork.webDerivedEdges} Web 派生边。`);
  lines.push(`- Web direct ZPID 与原始 active↔active 行一致=${code(zp.webProjection.directZpidsMatchRawActiveRows)}；但 62 条 region 行中 ${zp.webProjection.selectedRegionRowsUsedAsTravelEdges} 条进入 Web 边，Web 仅表示 region 节点 ${code(JSON.stringify(zp.webProjection.regionGraphNodesRepresented))}。`);
  lines.push(`- 6 条旧 split ZPID ${code(JSON.stringify(zp.webProjection.legacySplitZpids))} 只作为 combined edge 证据保留，未建立 30-region 子图。`);
  lines.push(`- ${code('reference.zoneArchive')} 字段=${code(JSON.stringify(web.referenceArchiveAudit.zoneArchiveFields))}；双层字段=${code(JSON.stringify(web.referenceArchiveAudit.twoLayerFields))}，server overlay 字段=${code(JSON.stringify(web.referenceArchiveAudit.serverOverlayFields))}；420 branch activeZoneId=${code(web.referenceArchiveAudit.zone420ResolvedActiveZoneId)}、activeZoneName=${code(web.referenceArchiveAudit.zone420ActiveZoneName)}。`);
  lines.push('');
  const visual = report.visualCompositionDrift;
  lines.push(table(
    ['指标', '当前 Web (400–409)', '纳入 410 (400–410)', '差值'],
    [
      ['base layers', visual.current.baseMapLayers, visual.with410.baseMapLayers, visual.delta.baseMapLayers],
      ['base covered area', formatNumber(visual.current.baseMapCoveredArea), formatNumber(visual.with410.baseMapCoveredArea), formatNumber(visual.delta.baseMapCoveredArea)],
      ['base coverage', formatPercent(visual.current.baseMapCoverageRatio, 6), formatPercent(visual.with410.baseMapCoverageRatio, 6), formatPercent(visual.with410.baseMapCoverageRatio - visual.current.baseMapCoverageRatio, 6)],
      ['environment buildings', visual.current.environmentBuildingRecords, visual.with410.environmentBuildingRecords, visual.delta.environmentBuildingRecords],
      ['vegetation records', visual.current.vegetationRecords, visual.with410.vegetationRecords, visual.delta.vegetationRecords],
      ['scatter records', visual.current.scatterRecords, visual.with410.scatterRecords, visual.delta.scatterRecords],
      ['detail source layouts', visual.current.detail.sourceLayoutCount, visual.with410.detail.sourceLayoutCount, visual.delta.detailSourceLayouts],
      ['detail enabled overlay chunks', visual.current.detail.enabledOverlayChunks, visual.with410.detail.enabledOverlayChunks, visual.delta.enabledOverlayChunks],
    ],
  ));
  lines.push('');
  lines.push(`- 499 terrain fuse 来源=${code(JSON.stringify(visual.terrainAuthority.sourceZoneIds))}（含 ${code('410')}=${code(visual.terrainAuthority.canonicalTerrainIncludes410)}），height exact=${visual.terrainAuthority.heightExactMatch}、tinfo exact=${visual.terrainAuthority.tinfoExactMatch}。`);
  lines.push(`- detail 当前/补齐均仅有 base detail IDs ${code(JSON.stringify(visual.current.detail.baseDetailIds))}，无 enabled overlay detail（${visual.current.detail.enabledOverlayChunks} chunks）；当前冲突根因是 499 base/environment/scatter/legacy membership 清单均缺 ${code('410')}，而不是 410 素材不存在。`);
  lines.push('');
  lines.push('## 8. 37 邻域、599 Y+10 与 zone500 h/t 实解');
  lines.push('');
  const neighborhood = report.terrainAndNeighborhood.neighborhood37;
  lines.push(`- 37 邻域表 VA ${code(neighborhood.tableVirtualAddress)}，${neighborhood.tableBytes} B，SHA-256 ${code(neighborhood.tableSha256)}；偏移/结束串精确=${code(neighborhood.exactExpectedOffsets)}，报告全 checks=${code(neighborhood.allChecksPass)}。`);
  lines.push('');
  lines.push(table(
    ['父区', '总 chunk', '旧子区覆盖', '未覆盖', '37 邻域补回', '仍未决', '外来区命中'],
    neighborhood.zones.map((zone) => [
      code(zone.zoneId),
      formatNumber(zone.totalChunks),
      formatNumber(zone.selfCoveredChunks),
      formatNumber(zone.uncoveredChunks),
      formatNumber(zone.neighborhoodRecoveredGaps),
      formatNumber(zone.allNeighborhoodEmptyGaps),
      formatNumber(zone.gapHitsForeignZone),
    ]),
  ));
  lines.push('');
  lines.push(`- 299 的外来 gap 命中 ${neighborhood.zones.find((zone) => zone.zoneId === 299).gapHitsForeignZone} 次，首个为 ${code(JSON.stringify(neighborhood.zones.find((zone) => zone.zoneId === 299).firstForeignGapHit))}。`);
  const grs500 = report.terrainAndNeighborhood.heightAuthority.zone500Grs;
  const layerSummaryText = Object.entries(grs500.layerSummary).map(([kind, summary]) => (
    `${kind}:${summary.totalEntries}(${summary.inBoundsEntries} in / ${summary.outsideDeclaredBoundsEntries} out)`
  )).join('；');
  lines.push(`- ${code('500.grs')} 共 ${grs500.archiveEntryCount} 条目：${layerSummaryText}。`);
  const hOutside = grs500.layerSummary.h.outsideRange;
  const hInBounds = grs500.layerSummary.h.inBoundsRange;
  const aliasShift = Math.abs(grs500.duplicateAudit.h.aliasYShiftChunks);
  lines.push(`- h/t 错位组逐字节重复：h ${grs500.duplicateAudit.h.identicalPairs}/${grs500.duplicateAudit.h.comparedPairs}，t ${grs500.duplicateAudit.t.identicalPairs}/${grs500.duplicateAudit.t.comparedPairs}；错位坐标为 x${hOutside.xMin}–${hOutside.xMax}、y${hOutside.yMin}–${hOutside.yMax}，对应真实坐标 y+${aliasShift}=${code(`${hInBounds.yMin}–${hInBounds.yMax}`)}。`);
  const h500 = report.terrainAndNeighborhood.heightAuthority.zone500;
  lines.push(`- 既有 height 报告：client ${code('500.grs')} h coverage=${code(JSON.stringify(h500.reportCoverage.h))}，server height 与 clientH 精确 ${formatNumber(h500.serverEqualsClientHExactSamples)}/${formatNumber(h500.expectedSamples)}。`);
  lines.push('');
  lines.push('## 9. 220-grid coarse-blend 历史残余');
  lines.push('');
  lines.push(`- 状态：${code(report.coarseBlend220GridHistorical.verificationStatus)}；权威=${code(report.coarseBlend220GridHistorical.authoritative)}。`);
  lines.push(`- 本轮未找到可复算的 220-grid 定义与产物，故不将下列交接数字用作回归或结论：${code(report.coarseBlend220GridHistorical.values.map((entry) => `${entry.parentZoneId}=${entry.inheritedMismatchCells}`).join(', '))}。`);
  lines.push('');
  lines.push('## 10. base410 DDS/PNG 与运行时路径');
  lines.push('');
  const encoding = report.mapEncodingAndRuntimePath;
  lines.push(`- 原版客户端定位（${code(encoding.runtimePath.pathEvidenceReport)}）：${code(encoding.runtimePath.originalDiskPath)} / ${code(encoding.runtimePath.originalArchivePath)}；当前 Web renderer 模式 ${code(encoding.runtimePath.importedRendererPattern)}。`);
  lines.push(`- ${encoding.dimensions.width}×${encoding.dimensions.height}，DDS ${code(encoding.dds.fourCC)} ${encoding.dds.mipMapCount} mips；PNG 来源通道 ${encoding.png.sourceChannels}、alpha metadata=${code(encoding.png.hasAlphaMetadata)}。`);
  lines.push(`- 现场解码：RGB 完全相同 ${formatNumber(encoding.comparison.exactRgbPixels)}/${formatNumber(encoding.comparison.totalPixels)} (${encoding.comparison.exactRgbPercent.toFixed(9)}%)，平均绝对通道差 ${encoding.comparison.meanAbsoluteRgbChannelDifference.toFixed(12)}，最大差 ${encoding.comparison.maxAbsoluteRgbChannelDifference}，alpha 总差 ${encoding.comparison.alphaAbsoluteDifferenceSum}。`);
  lines.push(`- API 暴露 DDS=${code(encoding.runtimePath.apiExposesDds)}，renderer 接受 PNG=${code(encoding.runtimePath.rendererAcceptsPng)}、接受 DDS=${code(encoding.runtimePath.rendererAcceptsDds)}。`);
  lines.push('');
  lines.push('## 11. 证据等级、缺口与建议');
  lines.push('');
  for (const [grade, entries] of Object.entries(report.evidenceGrades)) {
    lines.push(`- **${grade}**：${entries.join('；')}。`);
  }
  lines.push('');
  for (const finding of report.findings) {
    lines.push(`- ${code(finding.id)} [${finding.grade}] **${finding.title}**：${finding.detail}`);
  }
  lines.push('');
  for (const residual of report.residuals) {
    lines.push(`- ${code(residual.id)} [${residual.grade}] ${residual.text}`);
  }
  lines.push('');
  for (const recommendation of report.recommendations) {
    lines.push(`- ${code(recommendation.id)} [${recommendation.priority}] ${recommendation.text}`);
  }
  lines.push('');
  lines.push('## 12. 故意失败夹具');
  lines.push('');
  lines.push(table(
    ['ID', '预期失败条件', '当前观测'],
    web.expectedFailureFixtures.map((fixture) => [
      code(fixture.id),
      fixture.condition,
      code(JSON.stringify(fixture.observed)),
    ]),
  ));
  lines.push('');
  lines.push('验证命令：');
  lines.push('');
  lines.push('```powershell');
  lines.push('node gayax-web/scripts/audit-zone-authority-drift.mjs --write');
  lines.push('node --test --test-reporter=spec gayax-web/test/rf-w015-zone-authority-drift.test.js');
  lines.push('```');
  lines.push('');
  lines.push('未修复漂移前，第二条命令应非零退出，且仅上述 6 个 `[RF-W015 EXPECTED FAILURE]` 夹具失败；其余证据断言应全部通过。');
  lines.push('');
  return lines.join('\n');
}

function parseArgs(argv) {
  const options = { write: false };
  for (const argument of argv) {
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`未知参数：${argument}`);
    }
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log('Usage: node scripts/audit-zone-authority-drift.mjs [--write]');
    return;
  }
  const report = buildAuditReport();
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (!options.write) {
    console.log(JSON.stringify({
      auditId: report.auditId,
      summary: report.summary,
      drift: report.webModel.drift,
      expectedFailureFixtures: report.webModel.expectedFailureFixtures.map((fixture) => fixture.id),
    }, null, 2));
    return;
  }
  const outputDir = path.join(
    path.dirname(path.dirname(fileURLToPath(import.meta.url))),
    'output',
    'forward-rf-w015-zone-drift',
  );
  fs.mkdirSync(outputDir, { recursive: true });
  const jsonPath = path.join(outputDir, 'zone-authority-drift.json');
  const markdownPath = path.join(outputDir, 'zone-authority-drift.md');
  fs.writeFileSync(jsonPath, json, 'utf8');
  fs.writeFileSync(markdownPath, `${renderMarkdown(report)}\n`, 'utf8');
  console.log(JSON.stringify({
    auditId: report.auditId,
    jsonPath: toPosix(path.relative(process.cwd(), jsonPath)),
    markdownPath: toPosix(path.relative(process.cwd(), markdownPath)),
    summary: report.summary,
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
