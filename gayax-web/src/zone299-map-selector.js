import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(MODULE_DIR, '..');

export const ZONE_299_MAP_SELECTOR_SCHEMA =
  'gayax.zone299.map-selector.v1';
export const ZONE_299_MAP_SELECTOR_MODE = 'candidate-selection-only';
export const ZONE_299_PARENT_ZONE_ID = 299;
export const ZONE_299_SOURCE_ZONE_IDS = Object.freeze([
  200,
  201,
  202,
  203,
  204,
]);
export const ZONE_299_CHUNK_WORLD_UNITS = 500;
export const ZONE_299_ZONES_TEXT_RELATIVE_PATH =
  'imports/gayax-client/lang/936/zones.txt';
export const ZONE_299_ZONES_TEXT_SHA256 =
  '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec';
export const ZONE_299_NEIGHBOR_TABLE_SHA256 =
  'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235';
export const ZONE_299_NEIGHBOR_TABLE_VIRTUAL_ADDRESS = '0x00808198';

export const ZONE_299_PARENT_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});

export const ZONE_299_NEIGHBOR_OFFSETS = Object.freeze([
  Object.freeze([0, 0]),
  Object.freeze([0, 1]),
  Object.freeze([1, 0]),
  Object.freeze([0, -1]),
  Object.freeze([-1, 0]),
  Object.freeze([1, 1]),
  Object.freeze([1, -1]),
  Object.freeze([-1, 1]),
  Object.freeze([-1, -1]),
  Object.freeze([2, 0]),
  Object.freeze([0, 2]),
  Object.freeze([0, -2]),
  Object.freeze([-2, 0]),
  Object.freeze([2, 1]),
  Object.freeze([2, -1]),
  Object.freeze([1, 2]),
  Object.freeze([-1, 2]),
  Object.freeze([1, -2]),
  Object.freeze([-1, -2]),
  Object.freeze([-2, 1]),
  Object.freeze([-2, -1]),
  Object.freeze([3, 0]),
  Object.freeze([-3, 0]),
  Object.freeze([0, 3]),
  Object.freeze([0, -3]),
  Object.freeze([1, 3]),
  Object.freeze([-1, 3]),
  Object.freeze([1, -3]),
  Object.freeze([-1, -3]),
  Object.freeze([3, 1]),
  Object.freeze([-3, 1]),
  Object.freeze([3, -1]),
  Object.freeze([-3, -1]),
  Object.freeze([2, 2]),
  Object.freeze([2, -2]),
  Object.freeze([-2, 2]),
  Object.freeze([-2, -2]),
]);

export const ZONE_299_SELECTOR_CENSUS_EXPECTATION = Object.freeze({
  chunksScanned: 960,
  direct: 500,
  directByZone: Object.freeze({
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  }),
  unmapped: 460,
  neighborRecovered: 279,
  neighborRecoveredKnownMembers: 248,
  neighborEmpty: 181,
  neighborByZone: Object.freeze({
    200: 71,
    201: 26,
    202: 35,
    203: 35,
    204: 81,
    405: 31,
  }),
  foreignHits: 31,
  firstForeignHit: Object.freeze({
    chunkX: 1011,
    chunkY: 1023,
    offsetIndex: 25,
    dx: 1,
    dy: 3,
    targetChunkX: 1012,
    targetChunkY: 1026,
    resolvedZoneId: 405,
  }),
});

const TYPE_BITS = new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]);

const EXPECTED_SELECTOR_RECORDS = Object.freeze([
  Object.freeze({
    id: 201,
    ordinal: 12,
    xMin: 1022,
    yMin: 1016,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    id: 202,
    ordinal: 13,
    xMin: 1022,
    yMin: 1006,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    id: 203,
    ordinal: 14,
    xMin: 1012,
    yMin: 1002,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    id: 204,
    ordinal: 15,
    xMin: 1002,
    yMin: 1006,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    id: 200,
    ordinal: 16,
    xMin: 992,
    yMin: 1011,
    gridWidth: 10,
    gridHeight: 10,
  }),
  Object.freeze({
    id: 299,
    ordinal: 20,
    xMin: 992,
    yMin: 1011,
    gridWidth: 10,
    gridHeight: 10,
  }),
]);

function selectorError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function invalidSource(message, details = {}) {
  throw selectorError(
    'ZONE299_SELECTOR_SOURCE_INVALID',
    `Zone 299 selector 源数据无效：${message}`,
    details,
  );
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function resolveZone299ZonesTextPath(configured = null) {
  const selected = configured ?? path.join(
    PROJECT_ROOT,
    ...ZONE_299_ZONES_TEXT_RELATIVE_PATH.split('/'),
  );
  if (typeof selected !== 'string' || selected.trim() === '') {
    throw selectorError(
      'ZONE299_SELECTOR_SOURCE_PATH_INVALID',
      'Zone 299 selector 的 zones.txt 路径为空',
    );
  }
  return path.resolve(selected);
}

function requireInteger(value, label, details = {}) {
  if (!Number.isInteger(value)) {
    invalidSource(`${label} 必须是整数`, details);
  }
}

function parseCoordinateLine(line, label, details) {
  const parts = line.trim().split(/\s+/u).map(Number);
  if (parts.length !== 2 || !parts.every(Number.isInteger)) {
    invalidSource(`${label} 必须是两个整数`, details);
  }
  return parts;
}

export function parseZonesText(input) {
  const text = Buffer.isBuffer(input) || input instanceof Uint8Array
    ? Buffer.from(input).toString('latin1')
    : String(input);
  const lines = text.split(/\r?\n/u);
  const records = [];
  const seenIds = new Set();
  for (let index = 0; index < lines.length - 5; index += 1) {
    const match = /^#(\d+)$/u.exec(lines[index].trim());
    if (!match) continue;
    const id = Number(match[1]);
    if (seenIds.has(id)) {
      invalidSource(`重复的 Zone ID ${id}`, {
        line: index + 1,
        zoneId: id,
      });
    }
    const flags = parseCoordinateLine(
      lines[index + 2],
      `Zone ${id} flags`,
      { line: index + 3, zoneId: id },
    );
    if (!flags.every((value) => value === 0 || value === 1)) {
      invalidSource(`Zone ${id} flags 必须为 0/1`, {
        line: index + 3,
        zoneId: id,
      });
    }
    const kind = Number(lines[index + 3].trim());
    if (!TYPE_BITS.has(kind)) {
      invalidSource(`Zone ${id} kind 不受支持`, {
        line: index + 4,
        zoneId: id,
        kind,
      });
    }
    const [xMin, yMin] = parseCoordinateLine(
      lines[index + 4],
      `Zone ${id} 坐标`,
      { line: index + 5, zoneId: id },
    );
    const [gridWidth, gridHeight] = parseCoordinateLine(
      lines[index + 5],
      `Zone ${id} 网格`,
      { line: index + 6, zoneId: id },
    );
    requireInteger(gridWidth, `Zone ${id} gridWidth`, { zoneId: id });
    requireInteger(gridHeight, `Zone ${id} gridHeight`, { zoneId: id });
    if (gridWidth < 0 || gridHeight < 0) {
      invalidSource(`Zone ${id} 网格尺寸不能为负`, { zoneId: id });
    }
    const runtimeFlags = flags[0] | TYPE_BITS.get(kind) | (flags[1] ? 8 : 0);
    records.push(Object.freeze({
      ordinal: records.length,
      id,
      nameLatin1: lines[index + 1],
      flags: Object.freeze(flags),
      kind,
      runtimeFlags,
      selectorEligible: (runtimeFlags & 2) !== 0,
      xMin,
      yMin,
      gridWidth,
      gridHeight,
      xMaxExclusive: xMin + gridWidth,
      yMaxExclusive: yMin + gridHeight,
    }));
    seenIds.add(id);
    index += 5;
  }
  if (records.length === 0) {
    invalidSource('没有解析到任何 Zone 记录');
  }
  const bit1Pass = records.filter(
    (record) => (record.runtimeFlags & 2) !== 0,
  ).length;
  const bit2Pass = records.filter(
    (record) => (record.runtimeFlags & 4) !== 0,
  ).length;
  return Object.freeze({
    records: Object.freeze(records),
    summary: Object.freeze({
      records: records.length,
      uniqueZoneIds: seenIds.size,
      bit1Pass,
      bit2Pass,
    }),
  });
}

export function validateZone299ZonesSource(buffer) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const digest = sha256(bytes);
  if (digest !== ZONE_299_ZONES_TEXT_SHA256) {
    throw selectorError(
      'ZONE299_SELECTOR_SOURCE_HASH_MISMATCH',
      'Zone 299 zones.txt 与 E200 冻结源哈希不一致',
      {
        expected: ZONE_299_ZONES_TEXT_SHA256,
        actual: digest,
      },
    );
  }
  const parsed = parseZonesText(bytes);
  if (
    parsed.summary.records !== 49
    || parsed.summary.uniqueZoneIds !== 49
    || parsed.summary.bit1Pass !== 36
    || parsed.summary.bit2Pass !== 46
  ) {
    throw selectorError(
      'ZONE299_SELECTOR_SOURCE_CENSUS_MISMATCH',
      'Zone 299 zones.txt 记录或运行标志计数与 E200 不一致',
      { expected: { records: 49, bit1Pass: 36, bit2Pass: 46 }, actual: parsed.summary },
    );
  }
  for (const expected of EXPECTED_SELECTOR_RECORDS) {
    const actual = parsed.records[expected.ordinal];
    const matches = actual
      && actual.id === expected.id
      && actual.xMin === expected.xMin
      && actual.yMin === expected.yMin
      && actual.gridWidth === expected.gridWidth
      && actual.gridHeight === expected.gridHeight
      && actual.kind === 2
      && actual.selectorEligible;
    if (!matches) {
      throw selectorError(
        'ZONE299_SELECTOR_GRID_MISMATCH',
        `Zone ${expected.id} 在 zones.txt 的顺序或网格与 E200 不一致`,
        { expected, actual: actual ?? null },
      );
    }
  }
  return Object.freeze({
    ...parsed,
    sha256: digest,
  });
}

function neighborOffsetsBytes(offsets) {
  const bytes = Buffer.alloc(offsets.length * 8);
  offsets.forEach(([dx, dy], index) => {
    bytes.writeInt32LE(dx, index * 8);
    bytes.writeInt32LE(dy, index * 8 + 4);
  });
  return bytes;
}

export function zone299NeighborOffsetsSha256(
  offsets = ZONE_299_NEIGHBOR_OFFSETS,
) {
  return sha256(neighborOffsetsBytes(offsets));
}

function normalizeNeighborOffsets(offsets) {
  if (!Array.isArray(offsets) || offsets.length === 0) {
    invalidSource('37 邻域 offset 表必须是非空数组');
  }
  const normalized = offsets.map((entry, index) => {
    if (
      !Array.isArray(entry)
      || entry.length !== 2
      || !entry.every(Number.isInteger)
    ) {
      invalidSource(`邻域 offset ${index} 必须是两个整数`);
    }
    return Object.freeze([entry[0], entry[1]]);
  });
  if (new Set(normalized.map((entry) => entry.join(','))).size
    !== normalized.length) {
    invalidSource('37 邻域 offset 表包含重复项');
  }
  return Object.freeze(normalized);
}

function normalizeBounds(bounds) {
  const minX = Number(bounds?.minX);
  const minY = Number(bounds?.minY);
  const width = Number(bounds?.width);
  const height = Number(bounds?.height);
  if (
    ![minX, minY, width, height].every(Number.isFinite)
    || width <= 0
    || height <= 0
  ) {
    invalidSource('父区边界必须是有限正尺寸矩形');
  }
  if (
    minX % ZONE_299_CHUNK_WORLD_UNITS !== 0
    || minY % ZONE_299_CHUNK_WORLD_UNITS !== 0
    || width % ZONE_299_CHUNK_WORLD_UNITS !== 0
    || height % ZONE_299_CHUNK_WORLD_UNITS !== 0
  ) {
    invalidSource('父区边界无法对齐 500 单位 selector 网格');
  }
  return Object.freeze({
    minX,
    minY,
    maxX: minX + width,
    maxY: minY + height,
    width,
    height,
  });
}

function parentChunkRect(bounds) {
  return Object.freeze({
    xMin: bounds.minX / ZONE_299_CHUNK_WORLD_UNITS + 1000,
    yMin: bounds.minY / ZONE_299_CHUNK_WORLD_UNITS + 1000,
    width: bounds.width / ZONE_299_CHUNK_WORLD_UNITS,
    height: bounds.height / ZONE_299_CHUNK_WORLD_UNITS,
    xMaxExclusive:
      (bounds.minX + bounds.width) / ZONE_299_CHUNK_WORLD_UNITS + 1000,
    yMaxExclusive:
      (bounds.minY + bounds.height) / ZONE_299_CHUNK_WORLD_UNITS + 1000,
  });
}

function memberGridRects(records, knownMemberZones) {
  return Object.freeze(knownMemberZones.map((zoneId) => {
    const record = records.find((entry) => entry.id === zoneId);
    if (!record) {
      invalidSource(`缺少已证明成员区 Zone ${zoneId}`);
    }
    return Object.freeze({
      zoneId,
      ordinal: record.ordinal,
      chunkRect: Object.freeze({
        xMin: record.xMin,
        yMin: record.yMin,
        width: record.gridWidth,
        height: record.gridHeight,
        xMaxExclusive: record.xMaxExclusive,
        yMaxExclusive: record.yMaxExclusive,
      }),
      worldRect: Object.freeze({
        minX:
          (record.xMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
        minY:
          (record.yMin - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
        maxX:
          (record.xMaxExclusive - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
        maxY:
          (record.yMaxExclusive - 1000) * ZONE_299_CHUNK_WORLD_UNITS,
        width: record.gridWidth * ZONE_299_CHUNK_WORLD_UNITS,
        height: record.gridHeight * ZONE_299_CHUNK_WORLD_UNITS,
      }),
    });
  }));
}

function normalizeKnownMemberZones(knownMemberZones) {
  if (!Array.isArray(knownMemberZones)) {
    invalidSource('knownMemberZones 必须是数组');
  }
  const normalized = knownMemberZones.map((zoneId) => {
    if (!Number.isInteger(zoneId)) {
      invalidSource('knownMemberZones 只允许整数 Zone ID');
    }
    return zoneId;
  });
  if (new Set(normalized).size !== normalized.length) {
    invalidSource('knownMemberZones 包含重复 Zone ID');
  }
  return Object.freeze(normalized);
}

function normalizeRecords(records) {
  if (!Array.isArray(records) || records.length === 0) {
    invalidSource('selector records 必须是非空数组');
  }
  const ids = new Set();
  return Object.freeze(records.map((record, index) => {
    const ordinal = Number.isInteger(record?.ordinal)
      ? record.ordinal
      : index;
    const id = Number(record?.id);
    const xMin = Number(record?.xMin);
    const yMin = Number(record?.yMin);
    const gridWidth = Number(record?.gridWidth);
    const gridHeight = Number(record?.gridHeight);
    if (
      !Number.isInteger(id)
      || !Number.isInteger(xMin)
      || !Number.isInteger(yMin)
      || !Number.isInteger(gridWidth)
      || !Number.isInteger(gridHeight)
      || gridWidth < 0
      || gridHeight < 0
    ) {
      invalidSource(`selector record ${index} 字段无效`);
    }
    if (ids.has(id)) {
      invalidSource(`selector records 包含重复 Zone ID ${id}`);
    }
    ids.add(id);
    const runtimeFlags = Number.isInteger(record?.runtimeFlags)
      ? record.runtimeFlags
      : 0;
    return Object.freeze({
      ordinal,
      id,
      flags: Object.freeze([...(record.flags ?? [])]),
      kind: Number(record.kind ?? 0),
      runtimeFlags,
      selectorEligible: record.selectorEligible === undefined
        ? (runtimeFlags & 2) !== 0
        : Boolean(record.selectorEligible),
      xMin,
      yMin,
      gridWidth,
      gridHeight,
      xMaxExclusive: xMin + gridWidth,
      yMaxExclusive: yMin + gridHeight,
    });
  }));
}

function requireChunkCoordinates(chunkX, chunkY) {
  if (!Number.isInteger(chunkX) || !Number.isInteger(chunkY)) {
    throw selectorError(
      'ZONE299_SELECTOR_COORDINATE_INVALID',
      'selector 坐标必须是整数 chunk',
      { chunkX, chunkY },
    );
  }
}

export function resolveSelectorZone(records, chunkX, chunkY) {
  requireChunkCoordinates(chunkX, chunkY);
  for (const record of records) {
    if (!record.selectorEligible) continue;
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

function candidateFromContext(context, chunkX, chunkY) {
  requireChunkCoordinates(chunkX, chunkY);
  const directZoneId = resolveSelectorZone(
    context.records,
    chunkX,
    chunkY,
  );
  if (directZoneId !== 0) {
    return Object.freeze({
      chunkX,
      chunkY,
      resolution: 'direct',
      directZoneId,
      candidateZoneId: directZoneId,
      isKnownMember: context.knownMemberZones.includes(directZoneId),
      isForeign: !context.knownMemberZones.includes(directZoneId),
      offsetIndex: null,
      targetChunkX: chunkX,
      targetChunkY: chunkY,
      occupancyClaim: false,
    });
  }
  for (
    let offsetIndex = 0;
    offsetIndex < context.neighborOffsets.length;
    offsetIndex += 1
  ) {
    const [dx, dy] = context.neighborOffsets[offsetIndex];
    const targetChunkX = chunkX + dx;
    const targetChunkY = chunkY + dy;
    const candidateZoneId = resolveSelectorZone(
      context.records,
      targetChunkX,
      targetChunkY,
    );
    if (candidateZoneId === 0) continue;
    return Object.freeze({
      chunkX,
      chunkY,
      resolution: 'neighbor',
      directZoneId: 0,
      candidateZoneId,
      isKnownMember: context.knownMemberZones.includes(candidateZoneId),
      isForeign: !context.knownMemberZones.includes(candidateZoneId),
      offsetIndex,
      targetChunkX,
      targetChunkY,
      occupancyClaim: false,
    });
  }
  return Object.freeze({
    chunkX,
    chunkY,
    resolution: 'empty',
    directZoneId: 0,
    candidateZoneId: 0,
    isKnownMember: false,
    isForeign: false,
    offsetIndex: null,
    targetChunkX: null,
    targetChunkY: null,
    occupancyClaim: false,
  });
}

function incrementCount(counts, key) {
  if (key === 0) return;
  counts[key] = (counts[key] ?? 0) + 1;
}

function sortedCounts(counts) {
  return Object.freeze(Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      Number(left) - Number(right)
    )),
  ));
}

function selectorCensus(context) {
  const { rect } = context;
  const directCounts = {};
  const neighborCounts = {};
  const foreignHitCounts = {};
  let mapped = 0;
  let unmapped = 0;
  let neighborRecovered = 0;
  let neighborEmpty = 0;
  let foreignHits = 0;
  let firstForeignHit = null;
  for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
    for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
      const candidate = candidateFromContext(context, x, y);
      if (candidate.resolution === 'direct') {
        mapped += 1;
        incrementCount(directCounts, candidate.candidateZoneId);
        continue;
      }
      unmapped += 1;
      if (candidate.resolution === 'empty') {
        neighborEmpty += 1;
        continue;
      }
      neighborRecovered += 1;
      incrementCount(neighborCounts, candidate.candidateZoneId);
      if (candidate.isForeign) {
        foreignHits += 1;
        incrementCount(foreignHitCounts, candidate.candidateZoneId);
        if (firstForeignHit === null) {
          const [dx, dy] =
            context.neighborOffsets[candidate.offsetIndex];
          firstForeignHit = Object.freeze({
            chunkX: x,
            chunkY: y,
            offsetIndex: candidate.offsetIndex,
            dx,
            dy,
            targetChunkX: candidate.targetChunkX,
            targetChunkY: candidate.targetChunkY,
            resolvedZoneId: candidate.candidateZoneId,
          });
        }
      }
    }
  }
  return Object.freeze({
    rect,
    chunksScanned: rect.width * rect.height,
    mapped,
    unmapped,
    directCounts: sortedCounts(directCounts),
    neighborRecovered,
    neighborRecoveredKnownMembers: neighborRecovered - foreignHits,
    neighborEmpty,
    foreignHits,
    neighborCounts: sortedCounts(neighborCounts),
    foreignHitCounts: sortedCounts(foreignHitCounts),
    firstForeignHit,
    occupancyClaim: false,
    interpretation:
      'Candidate selector coordinates only; 64-slot occupancy, pending queue '
      + 'retention and runtime loading remain separate and unproven.',
  });
}

export function createZone299MapSelectorFromData({
  records,
  neighborOffsets = ZONE_299_NEIGHBOR_OFFSETS,
  parentBounds = ZONE_299_PARENT_BOUNDS,
  knownMemberZones = ZONE_299_SOURCE_ZONE_IDS,
  source = null,
}) {
  const normalizedRecords = normalizeRecords(records);
  const normalizedOffsets = normalizeNeighborOffsets(neighborOffsets);
  const normalizedBounds = normalizeBounds(parentBounds);
  const normalizedKnownMemberZones =
    normalizeKnownMemberZones(knownMemberZones);
  const rect = parentChunkRect(normalizedBounds);
  const context = Object.freeze({
    records: normalizedRecords,
    neighborOffsets: normalizedOffsets,
    parentBounds: normalizedBounds,
    knownMemberZones: normalizedKnownMemberZones,
    rect,
  });
  const memberRects = memberGridRects(
    normalizedRecords,
    normalizedKnownMemberZones,
  );
  const summary = Object.freeze({
    schema: ZONE_299_MAP_SELECTOR_SCHEMA,
    mode: ZONE_299_MAP_SELECTOR_MODE,
    occupancyClaim: false,
    slotOccupancyImplemented: false,
    slotCountContractSeparate: 64,
    parentZoneId: ZONE_299_PARENT_ZONE_ID,
    knownMemberZones: normalizedKnownMemberZones,
    chunkWorldUnits: ZONE_299_CHUNK_WORLD_UNITS,
    parentBounds: normalizedBounds,
    parentChunkRect: rect,
    selectorRecordCount: normalizedRecords.length,
    knownMemberCount: memberRects.length,
    neighborOffsetCount: normalizedOffsets.length,
    neighborTableSha256: zone299NeighborOffsetsSha256(normalizedOffsets),
    neighborTableVirtualAddress: ZONE_299_NEIGHBOR_TABLE_VIRTUAL_ADDRESS,
    source,
  });
  let cachedCensus = null;
  const selector = {
    getContractSummary() {
      return summary;
    },
    resolveChunk(chunkX, chunkY) {
      return candidateFromContext(context, chunkX, chunkY);
    },
    getMemberGridRects() {
      return memberRects;
    },
    buildCandidateMap() {
      const entries = [];
      for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
        for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
          entries.push(candidateFromContext(context, x, y));
        }
      }
      return Object.freeze(entries);
    },
    getCensus() {
      cachedCensus ??= selectorCensus(context);
      return cachedCensus;
    },
  };
  return Object.freeze(selector);
}

export function createZone299MapSelector(options = {}) {
  if (
    options?.zonesText !== undefined
    && options?.zonesTextPath !== undefined
  ) {
    throw selectorError(
      'ZONE299_SELECTOR_SOURCE_AMBIGUOUS',
      'zonesText 与 zonesTextPath 只能提供一个',
    );
  }
  const zonesTextPath = options?.zonesText !== undefined
    ? null
    : resolveZone299ZonesTextPath(options?.zonesTextPath ?? null);
  let buffer;
  if (zonesTextPath) {
    try {
      buffer = fs.readFileSync(zonesTextPath);
    } catch (error) {
      throw selectorError(
        'ZONE299_SELECTOR_SOURCE_MISSING',
        `无法读取 Zone 299 zones.txt：${zonesTextPath}`,
        { path: zonesTextPath, cause: error?.message ?? String(error) },
      );
    }
  } else {
    buffer = Buffer.isBuffer(options.zonesText)
      ? options.zonesText
      : Buffer.from(options.zonesText);
  }
  const source = validateZone299ZonesSource(buffer);
  return createZone299MapSelectorFromData({
    records: source.records,
    source: Object.freeze({
      kind: 'zones.txt',
      relativePath: ZONE_299_ZONES_TEXT_RELATIVE_PATH,
      sha256: source.sha256,
      summary: source.summary,
    }),
  });
}

export function assertZone299SelectorCensus(census) {
  const expected = ZONE_299_SELECTOR_CENSUS_EXPECTATION;
  const mismatches = [];
  const compare = (label, actual, wanted) => {
    if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
      mismatches.push({ label, actual, expected: wanted });
    }
  };
  compare('chunksScanned', census?.chunksScanned, expected.chunksScanned);
  compare('mapped', census?.mapped, expected.direct);
  compare('directCounts', census?.directCounts, expected.directByZone);
  compare('unmapped', census?.unmapped, expected.unmapped);
  compare(
    'neighborRecovered',
    census?.neighborRecovered,
    expected.neighborRecovered,
  );
  compare(
    'neighborRecoveredKnownMembers',
    census?.neighborRecoveredKnownMembers,
    expected.neighborRecoveredKnownMembers,
  );
  compare('neighborEmpty', census?.neighborEmpty, expected.neighborEmpty);
  compare('foreignHits', census?.foreignHits, expected.foreignHits);
  compare('neighborCounts', census?.neighborCounts, expected.neighborByZone);
  compare(
    'firstForeignHit',
    census?.firstForeignHit,
    expected.firstForeignHit,
  );
  return Object.freeze({
    passed: mismatches.length === 0,
    mismatches: Object.freeze(mismatches),
  });
}
