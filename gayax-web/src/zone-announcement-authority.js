import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RF_W043_AUTHORITY_SCHEMA,
  RF_W043_LOCATION_SOURCE,
  RF_W043_ZONE_SOURCE,
} from '../public/rf-w043-zone-announcement-contract.js';
import { getZone, getZoneData } from './game-data.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const locationPath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'location.txt',
);
const zonesPath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'zones.txt',
);

const PE_TYPE_BITS = new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]);

let parsedArchive = null;
const authorityByZoneId = new Map();

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function clone(value) {
  return structuredClone(value);
}

function parseLocationRecords(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer);
  const lines = decoded.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    const line = lines[lineIndex];
    if (line.startsWith('#')) {
      lineIndex += 1;
      continue;
    }
    if (line.startsWith('$')) break;
    if (line === '' && lineIndex >= lines.length - 1) break;
    const cnName = line;
    const enName = lines[lineIndex + 1] ?? '';
    const columns = lines[lineIndex + 2]
      ?.trim()
      .split(/\s+/)
      .map(Number) ?? [];
    if (
      columns.length !== 5
      || columns.some((value) => !Number.isInteger(value))
    ) {
      throw new Error(`location.txt 记录解析失败：第 ${lineIndex + 1} 行`);
    }
    const [x, y, third, radius, id] = columns;
    const order = records.length;
    records.push({
      order,
      id,
      cnName,
      enName,
      x,
      y,
      third,
      radius,
      cnRef: `loc:${order}:cn`,
      enRef: `loc:${order}:en`,
    });
    lineIndex += 3;
  }
  return records;
}

function parseZoneRecords(buffer) {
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
    const [xMin, yMin] = (lines[lineIndex + 4] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const [width, height] = (lines[lineIndex + 5] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`zones.txt 记录解析失败：${idLine}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0)
      | (flagLine[2] === '1' ? 8 : 0);
    const runtimeFlags = flags | PE_TYPE_BITS.get(type);
    records.push({
      order: records.length,
      id,
      name,
      type,
      runtimeFlags,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      nameRef: `zone:${id}`,
    });
    lineIndex += 6;
  }
  return records;
}

function loadParsedArchive() {
  if (parsedArchive) return parsedArchive;
  const locationBytes = fs.readFileSync(locationPath);
  const zonesBytes = fs.readFileSync(zonesPath);
  const locationRecords = parseLocationRecords(locationBytes);
  const zones = parseZoneRecords(zonesBytes);
  if (
    locationBytes.length !== RF_W043_LOCATION_SOURCE.bytes
    || sha256(locationBytes) !== RF_W043_LOCATION_SOURCE.sha256
    || locationRecords.length !== RF_W043_LOCATION_SOURCE.recordCount
  ) {
    throw new Error('location.txt 与 RF-W043 冻结来源不一致');
  }
  if (
    zonesBytes.length !== RF_W043_ZONE_SOURCE.bytes
    || sha256(zonesBytes) !== RF_W043_ZONE_SOURCE.sha256
    || zones.length !== RF_W043_ZONE_SOURCE.recordCount
  ) {
    throw new Error('zones.txt 与 RF-W043 冻结来源不一致');
  }
  parsedArchive = {
    locationRecords,
    zones,
    source: {
      locationPath: RF_W043_LOCATION_SOURCE.logicalPath,
      zonesPath: RF_W043_ZONE_SOURCE.logicalPath,
      locationBytes: locationBytes.length,
      zonesBytes: zonesBytes.length,
      locationSha256: RF_W043_LOCATION_SOURCE.sha256,
      zonesSha256: RF_W043_ZONE_SOURCE.sha256,
      acp: 936,
    },
  };
  return parsedArchive;
}

function normalizeOrderedLocationRecords(input) {
  const records = Array.isArray(input) ? input : [];
  return records.map((record, index) => {
    const order = Number.isInteger(record.order) ? record.order : index;
    const normalized = {
      order,
      id: Number(record.id),
      cnName: record.cnName ?? record.cn ?? '',
      enName: record.enName ?? record.en ?? '',
      x: Number(record.x),
      y: Number(record.y),
      third: Number(record.third ?? 0),
      radius: Number(record.radius),
    };
    if (typeof record.cnRef === 'string') normalized.cnRef = record.cnRef;
    if (typeof record.enRef === 'string') normalized.enRef = record.enRef;
    return normalized;
  });
}

function normalizeOrderedZones(input) {
  const zones = Array.isArray(input) ? input : [];
  return zones.map((zone, index) => {
    const xMin = Number(zone.xMin);
    const yMin = Number(zone.yMin);
    const width = Number(zone.width);
    const height = Number(zone.height);
    const normalized = {
      order: Number.isInteger(zone.order) ? zone.order : index,
      id: Number(zone.id),
      name: zone.name ?? '',
      type: Number(zone.type ?? 0),
      runtimeFlags: Number(zone.runtimeFlags ?? 0),
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: Number.isFinite(Number(zone.xMaxExclusive))
        ? Number(zone.xMaxExclusive)
        : xMin + width,
      yMaxExclusive: Number.isFinite(Number(zone.yMaxExclusive))
        ? Number(zone.yMaxExclusive)
        : yMin + height,
    };
    if (typeof zone.nameRef === 'string') normalized.nameRef = zone.nameRef;
    return normalized;
  });
}

export function normalizeZoneAnnouncementBounds(bounds) {
  if (!bounds || typeof bounds !== 'object') return null;
  const minX = Number(bounds.minX);
  const minY = Number(bounds.minY);
  const declaredWidth = Number(bounds.width);
  const declaredHeight = Number(bounds.height);
  const declaredMaxX = Number(bounds.maxX);
  const declaredMaxY = Number(bounds.maxY);
  const width = Number.isFinite(declaredWidth)
    ? declaredWidth
    : Number.isFinite(declaredMaxX)
      ? declaredMaxX - minX
      : Number.NaN;
  const height = Number.isFinite(declaredHeight)
    ? declaredHeight
    : Number.isFinite(declaredMaxY)
      ? declaredMaxY - minY
      : Number.NaN;
  if (
    !Number.isFinite(minX)
    || !Number.isFinite(minY)
    || !Number.isFinite(width)
    || !Number.isFinite(height)
  ) {
    return null;
  }
  return {
    minX,
    minY,
    maxX: Number.isFinite(declaredMaxX) ? declaredMaxX : minX + width,
    maxY: Number.isFinite(declaredMaxY) ? declaredMaxY : minY + height,
    width,
    height,
  };
}

export function createZoneAnnouncementAuthority(input = {}) {
  const locationRecords = normalizeOrderedLocationRecords(
    input.locationRecords,
  );
  const zones = normalizeOrderedZones(input.zones);
  const numericCurrentId = Number(input.currentZoneId);
  const currentZoneId = Number.isFinite(numericCurrentId)
    ? numericCurrentId
    : null;
  const currentRecord = zones.find(
    (zone) => Number(zone.id) === currentZoneId,
  ) ?? null;
  const currentMeta = input.currentZone && typeof input.currentZone === 'object'
    ? input.currentZone
    : null;
  const serverBounds = normalizeZoneAnnouncementBounds(
    input.currentZoneBounds ?? currentMeta?.serverBounds,
  );
  const currentZone = currentZoneId === null
    ? null
    : {
        id: currentZoneId,
        name: currentRecord?.name ?? currentMeta?.name ?? null,
        runtimeFlags: currentRecord?.runtimeFlags
          ?? currentMeta?.runtimeFlags
          ?? null,
        serverBounds,
      };
  const source = input.source ?? {};
  return {
    schema: RF_W043_AUTHORITY_SCHEMA,
    source: {
      locationPath:
        source.locationPath ?? RF_W043_LOCATION_SOURCE.logicalPath,
      zonesPath: source.zonesPath ?? RF_W043_ZONE_SOURCE.logicalPath,
      locationBytes: Number(source.locationBytes ?? 0),
      zonesBytes: Number(source.zonesBytes ?? 0),
      locationSha256: String(source.locationSha256 ?? ''),
      zonesSha256: String(source.zonesSha256 ?? ''),
      acp: Number(source.acp ?? 936),
    },
    locationRecords,
    zones,
    currentZoneId,
    currentZone,
  };
}

function currentZoneServerBounds(zoneId) {
  const zone = getZone(zoneId);
  const zoneData = getZoneData(zoneId);
  return zone?.server?.bounds ?? zoneData?.bounds ?? null;
}

export function getZoneAnnouncementAuthority(zoneId) {
  const numericZoneId = Number(zoneId);
  if (!Number.isFinite(numericZoneId)) {
    throw new TypeError(`无效的 Zone ID：${zoneId}`);
  }
  if (!authorityByZoneId.has(numericZoneId)) {
    const archive = loadParsedArchive();
    authorityByZoneId.set(
      numericZoneId,
      createZoneAnnouncementAuthority({
        locationRecords: archive.locationRecords,
        zones: archive.zones,
        currentZoneId: numericZoneId,
        currentZoneBounds: currentZoneServerBounds(numericZoneId),
        currentZone: getZone(numericZoneId) ?? getZoneData(numericZoneId),
        source: archive.source,
      }),
    );
  }
  return clone(authorityByZoneId.get(numericZoneId));
}
