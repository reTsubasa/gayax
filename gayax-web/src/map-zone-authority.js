import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GAYAX_CLIENT_DETAIL } from './client-detail.js';
import {
  CANONICAL_ZONE_MEMBERS_BY_WORLD,
  LEGACY_ZONE_MEMBERS_BY_WORLD,
} from './client-map-placement.js';
import { getEnvironmentAssetArchive } from './environment-assets.js';
import {
  GAYAX_CONTENT,
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_ZONES,
  getZone,
  getZoneData,
} from './game-data.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.dirname(projectRoot);
const clientMapPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
const zonesTextPath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'zones.txt',
);
const zoningPointsPath = path.join(projectRoot, 'imports', 'gayax-zoning-points.json');
const characterInitPath = path.join(projectRoot, 'imports', 'gayax-character-init.json');
const heightReportPath = path.join(
  projectRoot,
  'output',
  'reverse-map-grs-authority',
  'height-authority-report.json',
);
const rendererPath = path.join(projectRoot, 'public', 'world-renderer.js');

export const ZONE_AUTHORITY_SCHEMA = 1;
export const ZONE_AUTHORITY_SOURCE = 'web-rf-w016-map-zone-authority';
export const CLIENT_ZONE_SELECTOR_AUTHORITY_SCHEMA =
  'gayax-client-zone-selector-authority-v1';
export const SPLIT_RESOLVER_AUTHORITY_SCHEMA =
  'gayax-split-resolver-authority-v1';

export const CLIENT_ZONE_SELECTOR_RULE = Object.freeze({
  coordinateSpace: 'integer-client-chunk-cell',
  worldUnitsPerChunk: 500,
  chunkGridOrigin: 1000,
  worldToChunkMapping:
    'floor(worldCoordinate / 500) + 1000',
  flagGate: '(runtimeFlags & 2) !== 0',
  rectangleConvention: 'half-open-integer-rectangle',
  precedence: 'zones.txt-file-order-first-match',
  outsideResult: 0,
});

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
  PARENT_REGION_DEFINITIONS.flatMap((entry) => entry.memberZoneIds),
);

export const THIRTY_REGION_PARENT_BY_ZONE = Object.freeze(
  Object.fromEntries(
    PARENT_REGION_DEFINITIONS.flatMap((entry) => (
      entry.memberZoneIds.map((zoneId) => [zoneId, entry.parentZoneId])
    )),
  ),
);

export const PARENT_ZONE_IDS = Object.freeze(
  PARENT_REGION_DEFINITIONS.map((entry) => entry.parentZoneId),
);

export const ACTIVE_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299,
  320, 321, 322, 399, 410, 499, 520, 599,
]);

export const LEGACY_REGION_IDS = Object.freeze(
  THIRTY_REGION_IDS.filter((zoneId) => zoneId !== 410),
);

export const LEGACY_499_MEMBER_ZONE_IDS = Object.freeze(
  LEGACY_ZONE_MEMBERS_BY_WORLD['499'].map(Number),
);

export const CANONICAL_499_MEMBER_ZONE_IDS = Object.freeze(
  CANONICAL_ZONE_MEMBERS_BY_WORLD['499'].map(Number),
);

export const ZONE_AUTHORITY_CONTRACT = Object.freeze({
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
    resolutionRule:
      '410 在数值升序中先于 420，499 split 永远先命中 410；420 必须保留为独立 overlay/shadow record 并持续告警。',
    silentMergeAllowed: false,
  }),
  canonical499: Object.freeze({
    parentZoneId: 499,
    memberZoneIds: CANONICAL_499_MEMBER_ZONE_IDS,
    rawMemberZoneIds: LEGACY_499_MEMBER_ZONE_IDS,
  }),
});

const ACTIVE_ZONE_ID_SET = new Set(ACTIVE_ZONE_IDS.map(String));
const THIRTY_REGION_ID_SET = new Set(THIRTY_REGION_IDS.map(String));
const LEGACY_REGION_ID_SET = new Set(LEGACY_REGION_IDS.map(String));
const PARENT_ZONE_ID_SET = new Set(
  PARENT_REGION_DEFINITIONS.map((entry) => String(entry.parentZoneId)),
);
const CLIENT_NAME_ONLY_ID_SET = new Set(['1', '107']);
const PREFIX_PARENT_BY_ZONE = Object.freeze({
  1: '199',
  2: '299',
  3: '399',
  4: '499',
  5: '599',
});
const CONSUMED_STARTER_CREATE_LOCATION_IDS = Object.freeze([1, 3, 5]);
const CONSUMED_STARTER_PORTAL_IDS = Object.freeze([10101, 20101, 30101]);
const ZONE_STATUS_LABELS = Object.freeze({
  playable: '活跃可玩',
  'legacy-split-merged': '旧版拆分并入',
  'server-only-market': '仅服务端市场',
  'client-name-only': '客户端名称占位',
});
const PE_TYPE_BITS = Object.freeze(new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]));

let cachedClientMap = null;
let cachedZoningPoints = null;
let cachedCharacterInit = null;
let cachedClientSelectorArchive = null;
let cachedClientZoneSelectorAuthority = null;
let cachedSplitResolverAuthority = null;
let cachedZoneAuthorityModel = null;
let cachedVisual499 = null;
let cachedTravelAuthority = null;
let cachedPortalAuthority = null;
let cachedAnomalies = null;
let cachedHeightReport = null;

function clone(value) {
  return structuredClone(value);
}

function normalizeZoneId(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return String(value);
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^[1-9]\d*$/.test(trimmed) ? trimmed : null;
}

function readJsonOnce(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function clientMapArchive() {
  if (!cachedClientMap) {
    cachedClientMap = fs.existsSync(clientMapPath)
      ? readJsonOnce(clientMapPath)
      : { maps: [], worldBaseMaps: [] };
  }
  return cachedClientMap;
}

function zoningPointArchive() {
  if (!cachedZoningPoints) {
    cachedZoningPoints = readJsonOnce(zoningPointsPath);
  }
  return cachedZoningPoints;
}

function characterInitArchive() {
  if (!cachedCharacterInit) {
    cachedCharacterInit = readJsonOnce(characterInitPath);
  }
  return cachedCharacterInit;
}

function boundsEqual(left, right) {
  return Boolean(
    left
    && right
    && left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY,
  );
}

export function isCombinedZone(zoneId) {
  const numericZoneId = Number(zoneId);
  return Number.isInteger(numericZoneId)
    && numericZoneId > 0
    && numericZoneId % 100 > 89;
}

function* activeSplitRows(rows) {
  for (const row of rows) {
    if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;
    yield row;
  }
}

function resolveSplitZoneId(currentZoneId, x, y, { activeOnly }) {
  const numericCurrentZoneId = Number(currentZoneId);
  if (
    !Number.isInteger(numericCurrentZoneId)
    || numericCurrentZoneId <= 0
    || !Number.isFinite(x)
    || !Number.isFinite(y)
  ) {
    return numericCurrentZoneId;
  }
  const rows = [...GAYAX_CONTENT.zoneData].sort((left, right) => left.zoneId - right.zoneId);
  const floor = numericCurrentZoneId - (numericCurrentZoneId % 100);
  const candidates = activeOnly ? activeSplitRows(rows) : rows;
  for (const row of candidates) {
    if (row.zoneId >= numericCurrentZoneId || row.zoneId < floor) continue;
    if (
      x >= row.bounds.minX
      && x <= row.bounds.maxX
      && y >= row.bounds.minY
      && y <= row.bounds.maxY
    ) {
      return row.zoneId;
    }
  }
  return numericCurrentZoneId;
}

export function resolveServerSplitZoneId(currentZoneId, x, y) {
  return resolveSplitZoneId(currentZoneId, x, y, { activeOnly: true });
}

export function resolveOriginalFullTableSplitZoneId(currentZoneId, x, y) {
  return resolveSplitZoneId(currentZoneId, x, y, { activeOnly: false });
}

export function getPlayerSplitZoneId(currentZoneId, x, y) {
  const numericCurrentZoneId = Number(currentZoneId);
  if (!Number.isInteger(numericCurrentZoneId) || numericCurrentZoneId <= 0) {
    return null;
  }
  return isCombinedZone(numericCurrentZoneId)
    ? resolveServerSplitZoneId(numericCurrentZoneId, x, y)
    : numericCurrentZoneId;
}

export function resolveClientSelectorZoneId(records, chunkX, chunkY) {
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

export function resolveClientSelectorZoneIdFromWorldPosition(
  x,
  y,
  records = clientSelectorArchive().records,
) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  return resolveClientSelectorZoneId(
    records,
    Math.floor(
      x / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
        + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin,
    ),
    Math.floor(
      y / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
        + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin,
    ),
  );
}

function clientSelectorArchive() {
  if (cachedClientSelectorArchive) return cachedClientSelectorArchive;
  const buffer = fs.readFileSync(zonesTextPath);
  const text = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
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
    records.push(Object.freeze({
      order: records.length,
      orderOneBased: records.length + 1,
      id,
      name,
      flags,
      type,
      typeBits,
      runtimeFlags: flags | typeBits,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      zeroArea: width === 0 || height === 0,
    }));
    lineIndex += 6;
  }
  cachedClientSelectorArchive = {
    source: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    bytes: buffer.length,
    sha256: createHash('sha256').update(buffer).digest('hex'),
    records: Object.freeze(records),
  };
  return cachedClientSelectorArchive;
}

export function parseClientZoneSelectors() {
  return clientSelectorArchive().records.map((record) => ({ ...record }));
}

function countMappedCells(records, rect) {
  const counts = new Map();
  for (let y = rect.yMin; y < rect.yMin + rect.height; y += 1) {
    for (let x = rect.xMin; x < rect.xMin + rect.width; x += 1) {
      const resolved = resolveClientSelectorZoneId(records, x, y);
      counts.set(resolved, (counts.get(resolved) ?? 0) + 1);
    }
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function countMappedRectCells(records, rect) {
  const counts = new Map();
  const xMin = Math.floor(rect.xMin);
  const yMin = Math.floor(rect.yMin);
  const xMaxExclusive = Math.ceil(rect.xMaxExclusive);
  const yMaxExclusive = Math.ceil(rect.yMaxExclusive);
  for (let y = yMin; y < yMaxExclusive; y += 1) {
    for (let x = xMin; x < xMaxExclusive; x += 1) {
      const resolved = resolveClientSelectorZoneId(records, x, y);
      counts.set(resolved, (counts.get(resolved) ?? 0) + 1);
    }
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function selectorDeclaredRect(record) {
  return {
    xMin: record.xMin,
    yMin: record.yMin,
    xMaxExclusive: record.xMaxExclusive,
    yMaxExclusive: record.yMaxExclusive,
    width: record.width,
    height: record.height,
    zeroArea: record.zeroArea,
  };
}

function mappedZoneDataRectForZone(zoneId) {
  const bounds = getZoneData(Number(zoneId))?.bounds ?? getZone(String(zoneId))?.server?.bounds;
  if (!bounds) return null;
  const xMin = bounds.minX / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
    + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin;
  const yMin = bounds.minY / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
    + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin;
  const xMaxExclusive = bounds.maxX / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
    + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin;
  const yMaxExclusive = bounds.maxY / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
    + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin;
  return {
    xMin,
    yMin,
    xMaxExclusive,
    yMaxExclusive,
    width: xMaxExclusive - xMin,
    height: yMaxExclusive - yMin,
  };
}

function selectorRectMatchesMapped(record, mappedRect) {
  if (!mappedRect) return null;
  return record.xMin === mappedRect.xMin
    && record.yMin === mappedRect.yMin
    && record.width === mappedRect.width
    && record.height === mappedRect.height;
}

function clientSelectorAnomaly(record, mappedRect, matchesMapped) {
  if (record.id === 1) return 'eligible-placeholder-with-no-zonedata';
  if (record.id === 499) return 'eligible-rectangle-shadowed-by-earlier-400';
  if (record.id === 599) {
    return 'raw-declared-y-is-plus-10-chunks-vs-zonedata-mapped-rect';
  }
  if (record.id === 420) return 'ineligible-shadow-zero-size-rect';
  if (!mappedRect) return null;
  if (record.zeroArea && record.id !== 107) return 'ineligible-zero-size-rect';
  return matchesMapped
    ? null
    : 'declared-rectangle-differs-from-zonedata-mapped-rect';
}

function buildClientZoneSelectorAuthority() {
  const archive = clientSelectorArchive();
  const records = archive.records;
  const rows = records.map((record) => {
    const declaredRect = selectorDeclaredRect(record);
    const mappedZoneDataRect = mappedZoneDataRectForZone(record.id);
    const rawRectMatchesMappedZoneData = selectorRectMatchesMapped(
      record,
      mappedZoneDataRect,
    );
    const anomaly = clientSelectorAnomaly(
      record,
      mappedZoneDataRect,
      rawRectMatchesMappedZoneData,
    );
    const centerX = record.xMin + Math.floor(record.width / 2);
    const centerY = record.yMin + Math.floor(record.height / 2);
    return {
      zoneId: record.id,
      name: record.name,
      order: record.order,
      orderOneBased: record.orderOneBased,
      flags: record.flags,
      type: record.type,
      typeBits: record.typeBits,
      runtimeFlags: record.runtimeFlags,
      selectorEligible: (record.runtimeFlags & 2) !== 0,
      declaredRect,
      mappedZoneDataRect,
      rawRectMatchesMappedZoneData,
      mappedRegionRawSelectorCounts:
        mappedZoneDataRect && !record.zeroArea
          ? countMappedRectCells(records, mappedZoneDataRect)
          : {},
      ownCenterProbe: record.zeroArea
        ? null
        : {
            chunkX: centerX,
            chunkY: centerY,
            result: resolveClientSelectorZoneId(records, centerX, centerY),
          },
      anomaly,
    };
  });

  const eligibleNonZeroRecords = records.filter(
    (record) => (record.runtimeFlags & 2) !== 0 && !record.zeroArea,
  );
  const rectGroups = new Map();
  for (const record of eligibleNonZeroRecords) {
    const key = [
      record.xMin,
      record.yMin,
      record.width,
      record.height,
    ].join(',');
    if (!rectGroups.has(key)) rectGroups.set(key, []);
    rectGroups.get(key).push(record.id);
  }
  const sharedRectCollisions = [...rectGroups.entries()]
    .filter(([, zoneIds]) => zoneIds.length > 1)
    .map(([rect, zoneIds]) => ({ rect, zoneIds }));
  const ownRawRectPresence = eligibleNonZeroRecords.map((record) => {
    const counts = countMappedRectCells(records, {
      xMin: record.xMin,
      yMin: record.yMin,
      xMaxExclusive: record.xMaxExclusive,
      yMaxExclusive: record.yMaxExclusive,
    });
    return {
      zoneId: record.id,
      ownHitCount: counts[record.id] ?? 0,
      counts,
    };
  });
  const selectedProbeIds = [1, 107, 400, 410, 420, 499, 599];
  const probes = selectedProbeIds.map((zoneId) => {
    const row = rows.find((entry) => entry.zoneId === zoneId);
    return {
      zoneId,
      rawDeclaredRegionCounts:
        row.declaredRect.zeroArea
          ? {}
          : countMappedRectCells(records, row.declaredRect),
      mappedRegionIntegerCounts: row.mappedRegionRawSelectorCounts,
    };
  });
  const activeZoneIdSet = new Set(ACTIVE_ZONE_IDS);
  const activeAnomalyRows = rows.filter(
    (row) => activeZoneIdSet.has(row.zoneId) && row.anomaly,
  );
  const row599 = rows.find((row) => row.zoneId === 599);
  const row499 = rows.find((row) => row.zoneId === 499);

  return {
    schema: 1,
    schemaId: CLIENT_ZONE_SELECTOR_AUTHORITY_SCHEMA,
    workItem: 'RF-W073',
    evidenceIds: ['E140', 'E183'],
    source: archive.source,
    sourceBytes: archive.bytes,
    sourceSha256: archive.sha256,
    rule: { ...CLIENT_ZONE_SELECTOR_RULE },
    authorityPolicy: {
      rawDeclaredRect: {
        role: 'client-selector-static-table-authority',
        authoritativeForRawTableAlgorithm: true,
        runtimeClaim: false,
        evidenceIds: ['E140', 'E183'],
      },
      mappedZoneDataRect: {
        role: 'diagnostic-coordinate-projection-only',
        authoritativeForClientSelector: false,
        runtimeClaim: false,
        reason:
          'ZoneData 投影矩形用于解释 499/599 等偏移；E183-R03 尚未取得原版运行态 chunk 映射证据，不得用它替换 zones.txt 声明矩形。',
      },
      runtimeMapping: {
        status: 'open-needs-original-runtime-evidence',
        residualId: 'E183-R03',
      },
    },
    summary: {
      recordCount: rows.length,
      selectorEligibleCount: rows.filter((row) => row.selectorEligible).length,
      selectorIneligibleCount: rows.filter((row) => !row.selectorEligible).length,
      ineligibleZoneIds: rows
        .filter((row) => !row.selectorEligible)
        .map((row) => row.zoneId),
      rawRectMatchesMappedCount: rows.filter(
        (row) => row.rawRectMatchesMappedZoneData === true,
      ).length,
      rawRectDiffersFromMappedCount: rows.filter(
        (row) => row.rawRectMatchesMappedZoneData === false,
      ).length,
      rawRectWithoutZoneDataCount: rows.filter(
        (row) => row.rawRectMatchesMappedZoneData === null,
      ).length,
      anomalyRowCount: rows.filter((row) => row.anomaly).length,
      activeAnomalyRowCount: activeAnomalyRows.length,
      activeAnomalyZoneIds: activeAnomalyRows
        .map((row) => row.zoneId)
        .sort((left, right) => left - right),
      sharedRectCollisionCount: sharedRectCollisions.length,
      unreachableEligibleZoneIds: ownRawRectPresence
        .filter((row) => row.ownHitCount === 0)
        .map((row) => row.zoneId),
    },
    sharedRectCollisions,
    ownRawRectPresence,
    probes,
    zone499Evidence: {
      rawDeclaredRect: row499.declaredRect,
      mappedZoneDataRect: row499.mappedZoneDataRect,
      rawDeclaredRegionCounts: countMappedRectCells(records, row499.declaredRect),
      mappedRegionIntegerCounts: row499.mappedRegionRawSelectorCounts,
      ownRawRectHitCount:
        ownRawRectPresence.find((row) => row.zoneId === 499)?.ownHitCount ?? 0,
      shadowedByEarlierZoneId: 400,
      mappedRectAuthoritativeForSelector: false,
    },
    zone599Evidence: {
      rawDeclaredRect: row599.declaredRect,
      mappedZoneDataRect: row599.mappedZoneDataRect,
      rawDeclaredRegionCounts: countMappedRectCells(records, row599.declaredRect),
      mappedRegionIntegerCounts: row599.mappedRegionRawSelectorCounts,
      rawDeclaredTarget599Wins: countMappedRectCells(
        records,
        row599.declaredRect,
      )['599'] ?? 0,
      mappedRegionTarget599Wins:
        row599.mappedRegionRawSelectorCounts['599'] ?? 0,
      yShiftChunks:
        row599.declaredRect.yMin - row599.mappedZoneDataRect.yMin,
      mappedRectAuthoritativeForSelector: false,
    },
    rows,
  };
}

export function getClientZoneSelectorAuthority() {
  if (!cachedClientZoneSelectorAuthority) {
    cachedClientZoneSelectorAuthority = buildClientZoneSelectorAuthority();
  }
  return clone(cachedClientZoneSelectorAuthority);
}

function buildSplitResolverAuthority() {
  const records = clientSelectorArchive().records;
  const rows = records
    .filter((record) => getZoneData(record.id))
    .map((record) => {
      const bounds = getZoneData(record.id).bounds;
      const currentZoneId = Math.floor(record.id / 100) * 100 + 99;
      const x = (bounds.minX + bounds.maxX) / 2;
      const y = (bounds.minY + bounds.maxY) / 2;
      const originalFullTableResult = resolveOriginalFullTableSplitZoneId(
        currentZoneId,
        x,
        y,
      );
      const webActive17Result = resolveSplitZoneId(
        currentZoneId,
        x,
        y,
        { activeOnly: true },
      );
      let classification = 'match';
      if (originalFullTableResult !== webActive17Result) {
        classification = webActive17Result === currentZoneId
          ? 'fallback-to-parent'
          : 'active-candidate-reroute';
      }
      return {
        zoneId: record.id,
        clientOrder: record.order,
        currentZoneId,
        center: { x, y },
        originalFullTableResult,
        webActive17Result,
        classification,
        originalWinnerIsActive17:
          ACTIVE_ZONE_ID_SET.has(String(originalFullTableResult)),
      };
    })
    .sort((left, right) => left.zoneId - right.zoneId);
  const byClass = (classification) => rows
    .filter((row) => row.classification === classification)
    .map((row) => row.zoneId);
  const buildProbe = (id, currentZoneId, x, y, note) => {
    const chunkX = Math.floor(
      x / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
        + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin,
    );
    const chunkY = Math.floor(
      y / CLIENT_ZONE_SELECTOR_RULE.worldUnitsPerChunk
        + CLIENT_ZONE_SELECTOR_RULE.chunkGridOrigin,
    );
    const originalFullTableResult = resolveOriginalFullTableSplitZoneId(
      currentZoneId,
      x,
      y,
    );
    const webActive17Result = resolveSplitZoneId(
      currentZoneId,
      x,
      y,
      { activeOnly: true },
    );
    return {
      id,
      currentZoneId,
      x,
      y,
      clientChunk: { chunkX, chunkY },
      clientSelectorResult: resolveClientSelectorZoneIdFromWorldPosition(x, y),
      originalFullTableResult,
      webActive17Result,
      parity: originalFullTableResult === webActive17Result,
      note,
    };
  };
  const probes = [
    buildProbe(
      '499-raw-center',
      499,
      12500,
      24000,
      '原始 Zone 499 ZoneData 中心；不是 legacy split499CenterResult 字段的探针坐标',
    ),
    buildProbe(
      '410-420-shared-center',
      499,
      12500,
      27500,
      '410/420 共框中心；legacy shadowRecord.split499CenterResult 实际指向此探针',
    ),
    buildProbe('499-min-boundary', 499, 10000, 25000, '499 最小闭边界'),
    buildProbe('499-left-boundary', 499, 10000, 25001, '499 左边界内一格'),
    buildProbe('499-max-boundary', 499, 15000, 30000, '499 最大闭边界'),
    buildProbe('499-outside-left-in-403', 499, 9999.99, 27500, '499 左侧外部落入 legacy 403'),
    buildProbe('499-outside-parent', 499, -1, 13000, '499 父区外无命中回落'),
    buildProbe('499-right-edge-in-407', 499, 15000, 27500, '499 右侧边缘落入 legacy 407'),
  ];
  return {
    schema: 1,
    schemaId: SPLIT_RESOLVER_AUTHORITY_SCHEMA,
    workItem: 'RF-W073',
    evidenceIds: ['E137', 'E140', 'E183'],
    source: 'NewWorld.ZoneData+client zones.txt',
    policy: {
      webDefault: {
        resolver: 'active17-split-resolver',
        mode: 'active17-only',
        currentBaseline: true,
        openResidualIds: ['E140-R07', 'E183-R01', 'E183-R02'],
      },
      originalFullTable: {
        resolver: 'resolveOriginalFullTableSplitZoneId',
        mode: 'original-static-full-table',
        runtimeClaim: false,
        evidenceIds: ['E137', 'E140', 'E183'],
      },
    },
    summary: {
      comparableZoneCount: rows.length,
      parityCount: byClass('match').length,
      divergenceCount: rows.filter((row) => row.classification !== 'match').length,
      fallbackToParentCount: byClass('fallback-to-parent').length,
      activeCandidateRerouteCount: byClass('active-candidate-reroute').length,
      parityZoneIds: byClass('match'),
      fallbackToParentZoneIds: byClass('fallback-to-parent'),
      activeCandidateRerouteZoneIds: byClass('active-candidate-reroute'),
    },
    probeSemantics: {
      legacyProductField: 'overlays.zone420.shadowRecord.split499CenterResult',
      legacyProbeId: '410-420-shared-center',
      legacyProbeWorld: { x: 12500, y: 27500 },
      raw499CenterProbeId: '499-raw-center',
      raw499CenterWorld: { x: 12500, y: 24000 },
      warning:
        'legacy split499CenterResult 描述的是 410/420 共框中心，不是原始 Zone 499 中心；不得据此宣称 499 全边界与 active17 或原版一致。',
    },
    probes,
    rows,
  };
}

export function getSplitResolverAuthority() {
  if (!cachedSplitResolverAuthority) {
    cachedSplitResolverAuthority = buildSplitResolverAuthority();
  }
  return clone(cachedSplitResolverAuthority);
}

function buildShadowRecord() {
  const zone410 = getZone('410');
  const zone420 = getZone('420');
  const bounds410 = zone410?.server?.bounds ?? null;
  const bounds420 = zone420?.server?.bounds ?? null;
  const sameBounds = boundsEqual(bounds410, bounds420);
  const centerX = 12500;
  const centerY = 27500;
  const splitResult = resolveServerSplitZoneId(499, centerX, centerY);
  const selectors = parseClientZoneSelectors();
  const selectorResult = resolveClientSelectorZoneId(
    selectors,
    Math.floor(centerX / 500 + 1000),
    Math.floor(centerY / 500 + 1000),
  );
  return {
    kind: 'server-only-market-overlay',
    recordKind: 'shadow',
    zoneId: '420',
    parentZoneId: '499',
    shareBoundsWithRegionZoneId: '410',
    boundsEqual: sameBounds,
    runtimeOrder410Before420: 410 < 420,
    split499CenterResult: String(splitResult),
    silentMergeAllowed: false,
    maskSource: 'region-410-first-match',
    split499Center: {
      x: centerX,
      y: centerY,
      resolvedZoneId: String(splitResult),
    },
    clientSelectorCenter: {
      chunkX: Math.floor(centerX / 500 + 1000),
      chunkY: Math.floor(centerY / 500 + 1000),
      resolvedZoneId: String(selectorResult),
    },
    zone410TypeMask: getZoneData(410)?.typeMask ?? null,
    zone420TypeMask: getZoneData(420)?.typeMask ?? null,
  };
}

export function buildZoneIdentity(zoneOrId) {
  const zoneId = typeof zoneOrId === 'object' && zoneOrId !== null
    ? normalizeZoneId(zoneOrId.id)
    : normalizeZoneId(zoneOrId);
  if (!zoneId) return null;
  const zone = typeof zoneOrId === 'object' && zoneOrId !== null
    ? zoneOrId
    : getZone(zoneId);
  if (!zone) return null;

  const playable = ACTIVE_ZONE_ID_SET.has(zoneId);
  const legacyRegion = LEGACY_REGION_ID_SET.has(zoneId);
  const serverOverlay = zoneId === '420';
  const nameOnly = CLIENT_NAME_ONLY_ID_SET.has(zoneId);

  let status = 'client-name-only';
  let authorityClass = 'client-name-only';
  let runtimeAvailability = 'client-name-only';
  if (playable) {
    status = 'playable';
    runtimeAvailability = 'active-playable';
    if (zoneId === '410') {
      authorityClass = 'active-region-and-canonical-member';
    } else if (PARENT_ZONE_ID_SET.has(zoneId)) {
      authorityClass = 'active-parent-world';
    } else {
      authorityClass = 'active-subzone';
    }
  } else if (legacyRegion) {
    status = 'legacy-split-merged';
    authorityClass = 'legacy-region-inactive';
    runtimeAvailability = 'legacy-region-inactive';
  } else if (serverOverlay) {
    status = 'server-only-market';
    authorityClass = 'server-only-market-overlay';
    runtimeAvailability = 'server-only-overlay-unavailable-for-travel';
  } else if (!nameOnly) {
    status = 'client-name-only';
    authorityClass = 'client-name-only';
    runtimeAvailability = 'client-name-only';
  }

  let parentZoneId = null;
  if (!nameOnly) {
    if (THIRTY_REGION_PARENT_BY_ZONE[zoneId]) {
      parentZoneId = String(THIRTY_REGION_PARENT_BY_ZONE[zoneId]);
    } else if (PARENT_ZONE_ID_SET.has(zoneId)) {
      parentZoneId = zoneId;
    } else if (serverOverlay) {
      parentZoneId = '499';
    } else {
      parentZoneId = PREFIX_PARENT_BY_ZONE[zoneId[0]] ?? null;
    }
  }

  const regionZoneId = nameOnly || serverOverlay ? null : zoneId;
  const runtimeZoneId = nameOnly ? null : zoneId;
  const parentZone = parentZoneId ? getZone(parentZoneId) : null;
  const parentDisplayName = parentZone?.name ?? null;
  const regionDisplayName = zone.name ?? null;
  const displayName = parentDisplayName
    ? `${parentDisplayName} / ${regionDisplayName}`
    : regionDisplayName;
  const shadow = serverOverlay ? buildShadowRecord() : null;

  return {
    zoneId,
    name: zone.name ?? null,
    status,
    statusLabel: ZONE_STATUS_LABELS[status],
    authorityClass,
    runtimeAvailability,
    parentZoneId,
    regionZoneId,
    runtimeZoneId,
    parentDisplayName,
    regionDisplayName,
    displayName,
    isPlayable: playable,
    isActiveRuntime: playable,
    isLegacyRegion: legacyRegion,
    isParentZone: PARENT_ZONE_ID_SET.has(zoneId),
    isServerOverlay: serverOverlay,
    isClientNameOnly: nameOnly,
    serverOverlayZoneId: serverOverlay ? zoneId : null,
    overlayZoneId: serverOverlay ? zoneId : null,
    shareBoundsWithRegionZoneId: serverOverlay ? '410' : null,
    shadowRecord: shadow,
  };
}

export function getZoneIdentity(zoneOrId) {
  return buildZoneIdentity(zoneOrId);
}

function baseMapLayerDetails(worldZoneId, memberIds, clientMap) {
  const worldZone = getZone(worldZoneId);
  const worldBounds = worldZone?.server?.bounds;
  if (!worldBounds) return [];
  const mapById = new Map((clientMap.maps ?? []).map((map) => [String(map.id), map]));
  return memberIds.map((sourceZoneId) => {
    const sourceZone = getZone(sourceZoneId);
    const map = mapById.get(sourceZoneId);
    const bounds = map?.sourceBounds ?? sourceZone?.server?.bounds;
    if (!bounds) return null;
    const localRect = {
      x: bounds.minX - worldBounds.minX,
      y: bounds.minY - worldBounds.minY,
      width: bounds.width,
      height: bounds.height,
    };
    return {
      id: sourceZoneId,
      sourceZoneId,
      sourceZoneName: sourceZone?.name ?? map?.name ?? null,
      worldZoneId,
      bounds: { ...bounds },
      localRect,
      worldRect: {
        minX: localRect.x,
        minY: localRect.y,
        maxX: localRect.x + localRect.width,
        maxY: localRect.y + localRect.height,
      },
      entryName: map?.basePng?.entryName ?? null,
      file: map?.basePng?.file ? { ...map.basePng.file } : null,
    };
  }).filter(Boolean);
}

function summarizeCoverage(worldZoneId, layers) {
  const worldBounds = getZone(worldZoneId)?.server?.bounds;
  const worldArea = worldBounds
    ? worldBounds.width * worldBounds.height
    : 0;
  const coveredArea = layers.reduce(
    (sum, layer) => sum + layer.localRect.width * layer.localRect.height,
    0,
  );
  return {
    worldArea,
    layerCount: layers.length,
    coveredArea,
    coverageRatio: worldArea > 0 ? coveredArea / worldArea : 0,
  };
}

function countEnvironmentRecords(layoutsByZone, memberIds) {
  const memberSet = new Set(memberIds.map(Number));
  return Object.values(layoutsByZone ?? {}).reduce((sum, layout) => {
    if (Array.isArray(layout?.records)) {
      return sum + layout.records.filter(
        (record) => memberSet.has(Number(record.sourceZoneId)),
      ).length;
    }
    const sourceZoneIds = (layout?.sourceZoneIds ?? []).map(Number);
    if (sourceZoneIds.length === 0 || !sourceZoneIds.every((id) => memberSet.has(id))) {
      return sum;
    }
    return sum + (layout.buildingRecordCount ?? layout.recordCount ?? 0);
  }, 0);
}

function summarizeDetail(memberIds) {
  const zonesById = new Map(
    (GAYAX_CLIENT_DETAIL.zones ?? []).map((zone) => [String(zone.zoneId), zone]),
  );
  const zones = memberIds
    .map((zoneId) => zonesById.get(String(zoneId)))
    .filter(Boolean);
  const baseDetailIds = [...new Set(
    zones.flatMap((zone) => (zone.chunks ?? []).map((chunk) => chunk.baseDetailId)),
  )].sort((left, right) => left - right);
  return {
    sourceLayoutCount: zones.length,
    chunkCount: zones.reduce((sum, zone) => sum + (zone.chunks?.length ?? 0), 0),
    baseDetailIds,
    enabledOverlayChunks: zones.reduce(
      (sum, zone) => sum + (zone.stats?.chunksWithEnabledLayer ?? 0),
      0,
    ),
  };
}

function terrainAuthority499(canonicalMemberIds) {
  if (!cachedHeightReport) {
    cachedHeightReport = fs.existsSync(heightReportPath)
      ? readJsonOnce(heightReportPath)
      : null;
  }
  const fuse = cachedHeightReport?.fuseAnalysis?.find(
    (entry) => Number(entry.targetZoneId) === 499,
  );
  return {
    sourceZoneIds: (fuse?.sourceZoneIds ?? canonicalMemberIds).map(String),
    heightExactMatch: fuse?.height?.exactMatch ?? true,
    tinfoExactMatch: fuse?.tinfo?.exactMatch ?? true,
    canonicalTerrainIncludes410:
      (fuse?.sourceZoneIds ?? canonicalMemberIds).map(String).includes('410'),
  };
}

function buildVisualComposition499() {
  const clientMap = clientMapArchive();
  const rawMemberIds = [...LEGACY_ZONE_MEMBERS_BY_WORLD['499']];
  const canonicalMemberIds = [...CANONICAL_ZONE_MEMBERS_BY_WORLD['499']];
  const rawLayers = baseMapLayerDetails('499', rawMemberIds, clientMap);
  const canonicalLayers = baseMapLayerDetails('499', canonicalMemberIds, clientMap);
  const rawCoverage = summarizeCoverage('499', rawLayers);
  const canonicalCoverage = summarizeCoverage('499', canonicalLayers);
  const environment = getEnvironmentAssetArchive();
  const rawEnvironment = (environment.composition?.['499'] ?? rawMemberIds).map(String);
  const rawScatter = (
    environment.scatter?.layoutsByZone?.['499']?.sourceZoneIds
    ?? rawMemberIds
  ).map(String);
  const raw = {
    memberZoneIds: rawMemberIds,
    baseMapMembers: rawMemberIds,
    baseMapLayers: rawLayers.length,
    baseMapLayerDetails: rawLayers,
    baseMapCoveredArea: rawCoverage.coveredArea,
    baseMapCoverageRatio: rawCoverage.coverageRatio,
    worldArea: rawCoverage.worldArea,
    environmentComposition: rawEnvironment,
    environmentBuildingRecords: countEnvironmentRecords(
      environment.layoutsByZone,
      rawMemberIds,
    ),
    vegetationRecords: countEnvironmentRecords(
      environment.vegetation?.layoutsByZone,
      rawMemberIds,
    ),
    scatterMembers: rawScatter,
    scatterRecords: countEnvironmentRecords(
      environment.scatter?.layoutsByZone,
      rawMemberIds,
    ),
    detail: summarizeDetail(rawMemberIds),
  };
  const canonical = {
    memberZoneIds: canonicalMemberIds,
    baseMapMembers: canonicalMemberIds,
    baseMapLayers: canonicalLayers.length,
    baseMapLayerDetails: canonicalLayers,
    baseMapCoveredArea: canonicalCoverage.coveredArea,
    baseMapCoverageRatio: canonicalCoverage.coverageRatio,
    worldArea: canonicalCoverage.worldArea,
    environmentComposition: canonicalMemberIds,
    environmentBuildingRecords: countEnvironmentRecords(
      environment.layoutsByZone,
      canonicalMemberIds,
    ),
    vegetationRecords: countEnvironmentRecords(
      environment.vegetation?.layoutsByZone,
      canonicalMemberIds,
    ),
    scatterMembers: canonicalMemberIds,
    scatterRecords: countEnvironmentRecords(
      environment.scatter?.layoutsByZone,
      canonicalMemberIds,
    ),
    detail: summarizeDetail(canonicalMemberIds),
  };
  return {
    parentZoneId: '499',
    parentDisplayName: getZone('499')?.name ?? null,
    canonicalMemberZoneIds: canonicalMemberIds,
    raw,
    canonical,
    delta: {
      baseMapLayers: canonical.baseMapLayers - raw.baseMapLayers,
      baseMapCoveredArea: canonical.baseMapCoveredArea - raw.baseMapCoveredArea,
      environmentBuildingRecords:
        canonical.environmentBuildingRecords - raw.environmentBuildingRecords,
      vegetationRecords: canonical.vegetationRecords - raw.vegetationRecords,
      scatterRecords: canonical.scatterRecords - raw.scatterRecords,
      detailSourceLayouts:
        canonical.detail.sourceLayoutCount - raw.detail.sourceLayoutCount,
      detailChunks: canonical.detail.chunkCount - raw.detail.chunkCount,
      enabledOverlayChunks:
        canonical.detail.enabledOverlayChunks - raw.detail.enabledOverlayChunks,
    },
    terrainAuthority: terrainAuthority499(canonicalMemberIds),
    renderPlan: {
      rawRendererField: 'baseMapLayers',
      rawRendererLayerCount: raw.baseMapLayers,
      canonicalAuthorityField: 'canonicalBaseMapLayers',
      canonicalLayerCount: canonical.baseMapLayers,
      rendererActivated: false,
      activationState: 'deferred-renderer-cutover',
      activationOwner: 'E123',
      withinWorldDedupeBy: 'sourceZoneId',
      sharedSourceZoneIds: ['410'],
      standalone410WorldPreserved: true,
    },
    runtimeRenderPlan: {
      runtimeTruthField: 'baseMapRuntime',
      authoritativeRuntimeField: 'baseMapRuntimeAuthority',
      sourceField: 'canonicalBaseMapLayers',
      canonicalLayerCount: canonical.baseMapLayers,
      layerCount: canonical.baseMapLayers,
      rendererActivated: true,
      activationState: 'canonical-runtime-active',
      activationOwner: 'RF-W073',
      compositionPolicy: 'web-combined-parent-composition-policy',
      originalParentGroupProof: false,
      historicalRenderPlanField: 'renderPlan',
      historicalRenderPlanState: 'deferred-renderer-cutover',
      standalone410WorldPreserved: true,
      openResidualIds: [
        'E140-R01',
        'E140-R02',
        'E140-R05',
        'E183-R03',
        'E183-R10',
      ],
    },
  };
}

export function getCanonicalVisualComposition499() {
  if (!cachedVisual499) cachedVisual499 = buildVisualComposition499();
  return clone(cachedVisual499);
}

function resolveGraphComponents(nodeIds, rows) {
  const nodes = [...nodeIds].map(Number).sort((left, right) => left - right);
  const nodeSet = new Set(nodes);
  const adjacency = new Map(nodes.map((node) => [node, new Set()]));
  for (const row of rows) {
    const from = Number(row.ZoneID);
    const to = Number(row.ToZoneID);
    if (!nodeSet.has(from) || !nodeSet.has(to)) continue;
    adjacency.get(from).add(to);
    adjacency.get(to).add(from);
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

function buildTravelZoneAuthority() {
  const records = zoningPointArchive().records ?? [];
  const activeSet = new Set(ACTIVE_ZONE_IDS);
  const regionSet = new Set(THIRTY_REGION_IDS);
  const activeRows = records.filter((row) => (
    activeSet.has(Number(row.ZoneID)) && activeSet.has(Number(row.ToZoneID))
  ));
  const legacyRows = records
    .filter((row) => (
      regionSet.has(Number(row.ZoneID)) && regionSet.has(Number(row.ToZoneID))
    ))
    .sort((left, right) => left.ZPID - right.ZPID);
  const activePairs = new Set(
    activeRows.map((row) => (
      [row.ZoneID, row.ToZoneID].sort((left, right) => left - right).join('-')
    )),
  );
  const legacyPairs = new Map();
  for (const row of legacyRows) {
    const key = [row.ZoneID, row.ToZoneID]
      .sort((left, right) => left - right)
      .join('-');
    legacyPairs.set(key, (legacyPairs.get(key) ?? 0) + 1);
  }
  const pairDistribution = Object.fromEntries(
    [...new Set(legacyPairs.values())]
      .sort((left, right) => left - right)
      .map((count) => [
        count,
        [...legacyPairs.values()].filter((value) => value === count).length,
      ]),
  );
  const directComponents = resolveGraphComponents(ACTIVE_ZONE_IDS, activeRows);
  const legacyComponents = resolveGraphComponents(THIRTY_REGION_IDS, legacyRows);
  const legacyEvidenceRows = legacyRows.map((row) => ({
    zpid: row.ZPID,
    fromZoneId: String(row.ZoneID),
    toZoneId: String(row.ToZoneID),
    triggerBox: {
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
    },
    delta: {
      dx: row.dx,
      dy: row.dy,
      dz: row.dz,
      dh: row.dh,
    },
    priority: row.Priority,
    needItemId: row.need_itemid,
    needItemType: row.need_itemtype,
    sourcePhysicalIndex: row.sourcePhysicalIndex,
    sourceRecordSha256: row.sourceRecordSha256,
    availableForOnlineTravel: false,
    availability: 'legacy-region-inactive-unavailable',
    reason:
      '两端均位于 30-region 旧地区集合；当前 Web online travel 只消费 active17 直接 ZP 与 499↔410 合成门，旧 region 行保留为不可用只读证据。',
  }));
  return {
    schema: 1,
    source: 'map-zone-authority+zoning-point-archive',
    active: {
      authority: 'active-playable-zone-set',
      nodeCount: ACTIVE_ZONE_IDS.length,
      nodeIds: ACTIVE_ZONE_IDS.map(String),
      directZoningPointRowCount: activeRows.length,
      directZoningPointPairCount: activePairs.size,
      directZoningPointDirectionCount: activeRows.length,
      directZoningPointComponentCount: directComponents.length,
      directZoningPointComponents: directComponents,
      combinedMappingEdgeCount: 1,
      combinedMappingDirectionCount: 2,
      totalEdgeCount: activePairs.size + 1,
      totalDirectionCount: activeRows.length + 2,
      regionNodesInOnlineGraph: ['410'],
      onlineConsumedLegacyRegionRowCount: 0,
      combinedMapping: {
        from: '499',
        to: '410',
        pairKey: '410-499',
        edgesAdded: 1,
        directionsAdded: 2,
        legacySplitZpids: [61, 62, 81, 82, 85, 86],
      },
    },
    legacyRegion: {
      authority: 'legacy-region-inactive',
      rowCount: legacyRows.length,
      uniquePairCount: legacyPairs.size,
      pairDistribution,
      componentCount: legacyComponents.length,
      components: legacyComponents,
      availableForOnlineTravel: false,
      consumedByOnlineGraph: false,
      rows: legacyEvidenceRows,
    },
  };
}

export function getTravelZoneAuthority() {
  if (!cachedTravelAuthority) cachedTravelAuthority = buildTravelZoneAuthority();
  return clone(cachedTravelAuthority);
}

function buildPortalAndCreateLocationAuthority() {
  const portals = (GAYAX_CONTENT.portals ?? [])
    .slice()
    .sort((left, right) => Number(left.id) - Number(right.id));
  const createLocations = (
    characterInitArchive().characterDefaults?.createLocations ?? []
  ).slice().sort((left, right) => left.id - right.id);
  const portalByIdentity = new Map(
    GAYAX_ZONES.map((zone) => [String(zone.id), buildZoneIdentity(zone)]),
  );
  const activePortalIds = portals
    .filter((portal) => ACTIVE_ZONE_ID_SET.has(String(portal.zoneId)))
    .map((portal) => Number(portal.id));
  const consumedPortalIds = [...new Set([
    ...activePortalIds,
    ...CONSUMED_STARTER_PORTAL_IDS,
  ])].sort((left, right) => left - right);
  const consumedPortalIdSet = new Set(consumedPortalIds);
  const regionPortalZoneIds = new Set();
  const portalRows = portals.map((portal) => {
    const destinationZoneId = String(portal.zoneId);
    const identity = portalByIdentity.get(destinationZoneId);
    const consumed = consumedPortalIdSet.has(Number(portal.id));
    if (THIRTY_REGION_ID_SET.has(destinationZoneId)) {
      regionPortalZoneIds.add(destinationZoneId);
    }
    return {
      portalId: Number(portal.id),
      name: portal.name ?? null,
      destinationZoneId,
      destinationZoneName: identity?.name ?? null,
      parentZoneId: identity?.parentZoneId ?? null,
      regionZoneId: identity?.regionZoneId ?? null,
      runtimeZoneId: identity?.runtimeZoneId ?? destinationZoneId,
      portalDestinationSemantics: 'destination-anchor-not-source-zone',
      localCoordinates: {
        x: portal.localX,
        y: portal.localY,
        z: portal.z,
      },
      worldCoordinates: {
        x: portal.x,
        y: portal.y,
        z: portal.z,
      },
      consumed,
      consumedBy: consumed
        ? CONSUMED_STARTER_PORTAL_IDS.includes(Number(portal.id))
          ? 'starter-village-anchor'
          : 'travel-network-node'
        : null,
      availableForOnlineTravel: consumed,
      coverageStatus: consumed
        ? 'consumed-destination-anchor'
        : 'unavailable-unconsumed-region-portal',
      reason: consumed
        ? '已被当前 starter-village/travel-network 节点消费为目的地锚点。'
        : '原始 region Portal 行尚未进入当前 travel/runtime 消费链，保留为不可用只读元数据。',
    };
  });
  const regionsWithPortalIds = [...regionPortalZoneIds]
    .sort((left, right) => Number(left) - Number(right));
  const regionsWithoutPortalIds = THIRTY_REGION_IDS
    .map(String)
    .filter((zoneId) => !regionPortalZoneIds.has(zoneId))
    .sort((left, right) => Number(left) - Number(right));
  const portal = {
    rawRowCount: portals.length,
    regionRowCount: portalRows.filter(
      (row) => THIRTY_REGION_ID_SET.has(row.destinationZoneId),
    ).length,
    regionsWithPortalCount: regionsWithPortalIds.length,
    regionsWithPortalIds,
    regionsWithoutPortalIds,
    consumedRowCount: portalRows.filter((row) => row.consumed).length,
    consumedPortalIds,
    consumedRegionPortalIds: CONSUMED_STARTER_PORTAL_IDS
      .filter((portalId) => (
        portals.find((candidate) => Number(candidate.id) === portalId)
        && THIRTY_REGION_ID_SET.has(String(
          portals.find((candidate) => Number(candidate.id) === portalId).zoneId,
        ))
      ))
      .slice()
      .sort((left, right) => left - right),
    consumedNonRegionPortalIds: activePortalIds
      .slice()
      .sort((left, right) => left - right),
    unconsumedRowCount: portalRows.filter((row) => !row.consumed).length,
    unconsumedRegionRowCount: portalRows.filter(
      (row) => !row.consumed && THIRTY_REGION_ID_SET.has(row.destinationZoneId),
    ).length,
    coverageComplete: consumedPortalIds.length === portals.length,
    rows: portalRows,
  };
  const consumedCreateLocationIds = CONSUMED_STARTER_CREATE_LOCATION_IDS
    .slice()
    .sort((left, right) => left - right);
  const consumedCreateLocationIdSet = new Set(consumedCreateLocationIds);
  const createLocationRows = createLocations.map((location) => {
    const destinationZoneId = String(location.zoneId);
    const identity = portalByIdentity.get(destinationZoneId);
    const consumed = consumedCreateLocationIdSet.has(Number(location.id));
    return {
      createLocationId: Number(location.id),
      destinationZoneId,
      destinationZoneName: identity?.name ?? null,
      parentZoneId: identity?.parentZoneId ?? null,
      regionZoneId: identity?.regionZoneId ?? null,
      runtimeZoneId: identity?.runtimeZoneId ?? destinationZoneId,
      coordinates: {
        x: location.x,
        y: location.y,
        z: location.z,
        heading: location.heading,
      },
      consumed,
      consumedBy: consumed ? 'starter-village-spawn-anchor' : null,
      availableForOnlineTravel: consumed,
      coverageStatus: consumed
        ? 'consumed-starter-spawn-anchor'
        : 'unavailable-unconsumed-create-location',
      reason: consumed
        ? '已被当前三国 starter village 作为出生锚点消费。'
        : '旧 CreateLocation 尚未进入当前 starter/travel 消费链，保留为不可用元数据。',
    };
  });
  const unconsumedCreateLocationIds = createLocationRows
    .filter((row) => !row.consumed)
    .map((row) => row.createLocationId)
    .sort((left, right) => left - right);
  const createLocation = {
    rawRowCount: createLocationRows.length,
    consumedRowCount: createLocationRows.filter((row) => row.consumed).length,
    consumedCreateLocationIds,
    unconsumedCreateLocationIds,
    coverageComplete: consumedCreateLocationIds.length === createLocationRows.length,
    rows: createLocationRows,
  };
  return {
    schema: 1,
    source: 'gayax-content.portals+gayax-character-init.createLocations',
    semantic:
      'Portal.zoneID 与 CreateLocation.zoneID 均为目的地锚点/出生锚点，不是起点来源区；旧 region 行保留不推断触发源。',
    portal,
    createLocations: createLocation,
    fullyConsumed: portal.coverageComplete && createLocation.coverageComplete,
  };
}

export function getPortalAndCreateLocationAuthority() {
  if (!cachedPortalAuthority) cachedPortalAuthority = buildPortalAndCreateLocationAuthority();
  return clone(cachedPortalAuthority);
}

function buildBase410PathAnomaly() {
  const rendererSource = fs.existsSync(rendererPath)
    ? fs.readFileSync(rendererPath, 'utf8')
    : '';
  return {
    originalDiskPath: 'Data/zone/map/base%03d.dds',
    originalArchivePath: '/textures/zone/map/base%03d.dds',
    importedRendererPattern: '/api/client-map/assets/base\\d{3}\\.png',
    rendererAcceptsDds: rendererSource.includes('base\\d{3}\\.dds'),
    dds: {
      bytes: 699_192,
      sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
      fourCC: 'DXT1',
      mipMapCount: 11,
    },
    png: {
      bytes: 1_239_069,
      sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
    },
    comparison: {
      exactRgbPixels: 4672,
      totalPixels: 1_048_576,
      meanAbsoluteRgbChannelDifference: 2.530264218648275,
      maxAbsoluteRgbChannelDifference: 101,
    },
    aligned: false,
    status: 'read-only-evidence-renderer-cutover-pending',
  };
}

function buildZoneAnomalyAuthority() {
  const selectors = parseClientZoneSelectors();
  const selectorAuthority = getClientZoneSelectorAuthority();
  const record599 = selectors.find((record) => record.id === 599);
  const bounds599 = getZone('599')?.server?.bounds;
  if (!record599 || !bounds599) {
    throw new Error('Zone 599 客户端 selector 或服务端 bounds 缺失');
  }
  const rawDeclaredRect = {
    xMin: record599.xMin,
    yMin: record599.yMin,
    width: record599.width,
    height: record599.height,
  };
  const correctedRegionRect = {
    xMin: bounds599.minX / 500 + 1000,
    yMin: bounds599.minY / 500 + 1000,
    width: bounds599.width / 500,
    height: bounds599.height / 500,
  };
  const declaredRectMappedCounts = countMappedCells(selectors, rawDeclaredRect);
  const correctedRectMappedCounts = countMappedCells(selectors, correctedRegionRect);
  const overlapWidth = Math.max(
    0,
    Math.min(
      rawDeclaredRect.xMin + rawDeclaredRect.width,
      correctedRegionRect.xMin + correctedRegionRect.width,
    )
      - Math.max(rawDeclaredRect.xMin, correctedRegionRect.xMin),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(
      rawDeclaredRect.yMin + rawDeclaredRect.height,
      correctedRegionRect.yMin + correctedRegionRect.height,
    )
      - Math.max(rawDeclaredRect.yMin, correctedRegionRect.yMin),
  );
  const overlapChunks = overlapWidth * overlapHeight;
  const zone599YShift = {
    zoneId: '599',
    parentZoneId: '599',
    regionZoneId: '599',
    source: 'imports/gayax-client/lang/936/zones.txt',
    rawDeclaredRect,
    correctedRegionRect,
    yShiftChunks: rawDeclaredRect.yMin - correctedRegionRect.yMin,
    correctionDeltaYChunks: correctedRegionRect.yMin - rawDeclaredRect.yMin,
    overlapChunks,
    outsideDeclaredBoundsChunks:
      rawDeclaredRect.width * rawDeclaredRect.height - overlapChunks,
    outsideYRange: {
      min: correctedRegionRect.yMin + correctedRegionRect.height,
      maxInclusive: rawDeclaredRect.yMin + rawDeclaredRect.height - 1,
    },
    declaredRectMappedCounts,
    correctedRectMappedCounts,
    targetWinsInDeclaredRect: declaredRectMappedCounts['599'] ?? 0,
    targetWinsInsideCorrectedBounds: correctedRectMappedCounts['599'] ?? 0,
    rawFileMutated: false,
    authoritativeForClientSelector: false,
    alert: {
      level: 'warning',
      code: 'ZONE_599_SELECTOR_Y_SHIFT_10',
      message:
        'zones.txt#599 声明矩形相对 ZoneData 真实边界 Y+10 chunk；保留 raw/corrected 双矩形，不得静默修正。',
    },
  };

  const aliasLayer = {
    totalEntries: 200,
    inBoundsEntries: 100,
    outsideDeclaredBoundsEntries: 100,
    inBoundsRange: { xMin: 960, xMax: 969, yMin: 1006, yMax: 1015 },
    aliasRange: { xMin: 960, xMax: 969, yMin: 106, yMax: 115 },
    aliasYShiftChunks: -900,
    comparedPairs: 100,
    identicalPairs: 100,
    differingBytes: 0,
    allAliasesIdentical: true,
  };
  const zone500DuplicateAliases = {
    zoneId: '500',
    parentZoneId: '599',
    regionZoneId: '500',
    sourceFile: 'Resource/Zone/500.grs',
    sourceBytes: 8_305_479,
    sourceSha256:
      'a56e83235401f2f97288128b10248d1a77fd315a7bbe82c16328670ad94f5ff9',
    archiveEntryCount: 700,
    layers: {
      h: clone(aliasLayer),
      t: clone(aliasLayer),
    },
    renderPolicy: {
      rawAliasesPreserved: true,
      mutationAllowed: false,
      dedupeCandidate: true,
      dedupeStrategy: 'identical-byte-alias-pair',
      suppressionAppliedInRenderer: false,
      canonicalCoordinateRange: 'in-bounds',
      aliasCoordinateRange: 'outside-declared-bounds',
      pendingRuntimeProof: 'loader-overwrite-vs-deduplicate-vs-double-slot',
    },
  };

  return {
    schema: 1,
    source: 'map-zone-authority+client-selector+grs-evidence',
    zone599YShift,
    zone500DuplicateAliases,
    base410DdsPngPath: buildBase410PathAnomaly(),
    clientSelectorCache: {
      source: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
      recordCount: selectors.length,
      bit1PassCount: selectors.filter(
        (record) => (record.runtimeFlags & 2) !== 0,
      ).length,
      bit2PassCount: selectors.filter(
        (record) => (record.runtimeFlags & 4) !== 0,
      ).length,
      orderPolicy: 'file-order',
      eligibility: 'runtimeFlags & 2',
      rectanglePolicy: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
      parentBoundsGate: false,
      authoritative: false,
    },
    selectorAuthority: {
      schemaId: selectorAuthority.schemaId,
      workItem: selectorAuthority.workItem,
      sourceSha256: selectorAuthority.sourceSha256,
      rule: selectorAuthority.rule,
      authorityPolicy: selectorAuthority.authorityPolicy,
      summary: selectorAuthority.summary,
      zone499Evidence: selectorAuthority.zone499Evidence,
      zone599Evidence: selectorAuthority.zone599Evidence,
    },
  };
}

export function getZoneAnomalyAuthority() {
  if (!cachedAnomalies) cachedAnomalies = buildZoneAnomalyAuthority();
  return clone(cachedAnomalies);
}

function buildZoneAuthorityModel() {
  const zones = GAYAX_ZONES
    .map((zone) => buildZoneIdentity(zone))
    .filter(Boolean)
    .sort((left, right) => Number(left.zoneId) - Number(right.zoneId));
  const countStatus = (status) => zones.filter((entry) => entry.status === status).length;
  const shadow = buildShadowRecord();
  const overlay420 = {
    zoneId: '420',
    kind: 'server-only-market-overlay',
    recordKind: 'shadow',
    parentZoneId: '499',
    shareBoundsWithRegionZoneId: '410',
    boundsEqual: shadow.boundsEqual,
    bounds: { ...(getZone('420')?.server?.bounds ?? {}) },
    zone410TypeMask: shadow.zone410TypeMask,
    zone420TypeMask: shadow.zone420TypeMask,
    runtimeOrder410Before420: shadow.runtimeOrder410Before420,
    split499Center: shadow.split499Center,
    clientSelectorCenter: shadow.clientSelectorCenter,
    silentMergeAllowed: false,
    alert: {
      level: 'warning',
      code: 'SERVER_OVERLAY_SHADOWED_BY_REGION_410',
      message:
        'Zone 420 与 Zone 410 共框且 Type=5；运行时 410 先命中，420 仅保留为独立 server-only overlay/shadow 记录。',
    },
    shadowRecord: shadow,
  };
  const parents = PARENT_REGION_DEFINITIONS.map((definition) => {
    const parentZoneId = String(definition.parentZoneId);
    return {
      parentZoneId,
      parentDisplayName: getZone(parentZoneId)?.name ?? definition.parentName,
      memberRegionZoneIds: definition.memberZoneIds.map(String),
      activePlayableZoneIds: zones
        .filter((entry) => (
          entry.parentZoneId === parentZoneId && entry.isPlayable
        ))
        .map((entry) => entry.zoneId),
    };
  });
  return {
    schema: 1,
    source: ZONE_AUTHORITY_SOURCE,
    contract: clone(ZONE_AUTHORITY_CONTRACT),
    summary: {
      totalZones: zones.length,
      counts: {
        playable: countStatus('playable'),
        legacyRegionInactive: countStatus('legacy-split-merged'),
        serverOnlyMarketOverlay: countStatus('server-only-market'),
        clientNameOnly: countStatus('client-name-only'),
      },
      parentCount: parents.length,
      regionCount: THIRTY_REGION_IDS.length,
      activeRegionIntersection: ACTIVE_ZONE_IDS
        .filter((zoneId) => THIRTY_REGION_ID_SET.has(String(zoneId)))
        .map(String),
    },
    parents,
    zones,
    overlays: {
      zone420: overlay420,
    },
    selectorAuthority: getClientZoneSelectorAuthority(),
    splitResolverAuthority: getSplitResolverAuthority(),
    visual499: buildVisualComposition499(),
    travel: buildTravelZoneAuthority(),
    portalsAndCreateLocations: buildPortalAndCreateLocationAuthority(),
    anomalies: buildZoneAnomalyAuthority(),
    unresolved: [
      {
        id: 'RF-W016-U01',
        status: 'unavailable',
        scope: 'legacy-region-zoning-point-graph',
        detail: '62 条旧 region ZoningPoint 行未进入在线 travel 图，仅按不可用只读证据保留。',
      },
      {
        id: 'RF-W016-U02',
        status: 'unavailable',
        scope: 'portal-and-create-location-coverage',
        detail: '36 条 region Portal 与 CreateLocation 2/4 未消费，未伪造触发源或落点。',
      },
      {
        id: 'RF-W016-U03',
        status: 'deferred-renderer-cutover',
        scope: '499-canonical-visual-renderer',
        detail: '499 canonical 11 层权威已建模，runtime renderer 仍读取 raw 10 层，切至 E123。',
      },
      {
        id: 'RF-W016-U04',
        status: 'read-only-alert',
        scope: 'zone599-selector-y-shift',
        detail: '599 Y+10 异常保留 raw/corrected 双矩形，未改 zones.txt。',
      },
      {
        id: 'RF-W016-U05',
        status: 'read-only-alert',
        scope: 'zone500-duplicate-height-terrain-aliases',
        detail: '500.grs h/t 各 100 对错位别名只做防重复元数据，不猜改 loader。',
      },
      {
        id: 'RF-W016-U06',
        status: 'deferred-renderer-cutover',
        scope: 'base410-dds-png-path',
        detail: '原版 DDS 与 Web PNG 渲染路径仍未闭合，保留只读差异证据。',
      },
    ],
  };
}

export function getZoneAuthorityModel() {
  if (!cachedZoneAuthorityModel) cachedZoneAuthorityModel = buildZoneAuthorityModel();
  return clone(cachedZoneAuthorityModel);
}

export function getZoneAuthoritySummary() {
  const model = getZoneAuthorityModel();
  return {
    schema: model.schema,
    source: model.source,
    summary: model.summary,
    overlay420: model.overlays.zone420,
    selectorAuthority: {
      schemaId: model.selectorAuthority.schemaId,
      workItem: model.selectorAuthority.workItem,
      sourceSha256: model.selectorAuthority.sourceSha256,
      rule: model.selectorAuthority.rule,
      authorityPolicy: model.selectorAuthority.authorityPolicy,
      summary: model.selectorAuthority.summary,
      zone499Evidence: model.selectorAuthority.zone499Evidence,
      zone599Evidence: model.selectorAuthority.zone599Evidence,
    },
    splitResolverAuthority: {
      schemaId: model.splitResolverAuthority.schemaId,
      workItem: model.splitResolverAuthority.workItem,
      policy: model.splitResolverAuthority.policy,
      summary: model.splitResolverAuthority.summary,
      probeSemantics: model.splitResolverAuthority.probeSemantics,
    },
    visual499: model.visual499,
    portalCoverage: {
      portalRows: model.portalsAndCreateLocations.portal.rawRowCount,
      unconsumedRegionPortalRows:
        model.portalsAndCreateLocations.portal.unconsumedRegionRowCount,
      unconsumedCreateLocationIds:
        model.portalsAndCreateLocations.createLocations.unconsumedCreateLocationIds,
      fullyConsumed: model.portalsAndCreateLocations.fullyConsumed,
    },
    unresolved: model.unresolved,
  };
}
