#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W043_ANNOUNCEMENT_TEMPLATE,
  RF_W043_ASSERTION_NAMES,
  RF_W043_BIT0_ZONE_IDS,
  RF_W043_CONTRACT_SCHEMA,
  RF_W043_DIRECT_NAME_WHITELIST,
  RF_W043_GENERATED_AT,
  RF_W043_ISSUE,
  RF_W043_ISSUE_NUMBER,
  RF_W043_LOCATION_SOURCE,
  RF_W043_MESSAGE_ID,
  RF_W043_RESIDUAL_REGISTER_SCHEMA,
  RF_W043_RESIDUAL_SPECS,
  RF_W043_ROUND,
  RF_W043_SCOPE,
  RF_W043_WORK_ITEM,
  RF_W043_ZONE_SOURCE,
  assertRfW043ContractInvariants,
  assertRfW043ResidualRegisterInvariants,
  createZoneAnnouncementState,
  resolveClassicLocation,
  resolveZoneRefresh,
} from '../public/rf-w043-zone-announcement-contract.js';
import {
  inspectRfW043BrowserWiring,
} from '../public/rf-w043-zone-announcement-browser-contract.js';
import { config } from '../src/config.js';
import { GameHub } from '../src/realtime.js';
import {
  createZoneAnnouncementAuthority,
  getZoneAnnouncementAuthority,
} from '../src/zone-announcement-authority.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W043_VERIFIER_SCHEMA =
  'gayax-rf-w043-zone-announcement-verifier-v1';
export const RF_W043_MANIFEST_SCHEMA =
  'gayax-rf-w043-zone-announcement-manifest-v1';
export const RF_W043_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W043_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W043_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w043-zone-announcement';
export const RF_W043_SOURCE_INPUT_PATHS = Object.freeze([
  'gayax-web/imports/gayax-client/lang/936/location.txt',
  'gayax-web/imports/gayax-client/lang/936/zones.txt',
  'gayax-web/public/game-app.js',
  'gayax-web/public/rf-w043-zone-announcement-browser-contract.js',
  'gayax-web/public/rf-w043-zone-announcement-contract.js',
  'gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs',
  'gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
  'gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
  'gayax-web/src/realtime.js',
  'gayax-web/src/zone-announcement-authority.js',
  'gayax-web/test/rf-w043-zone-announcement-browser.test.js',
  'gayax-web/test/rf-w043-zone-announcement.test.js',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W043_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w043-zone-announcement',
);

const CONTRACT_FILE = 'contract.json';
const MANIFEST_FILE = 'manifest.json';
const REPORT_FILE = 'report.md';
const RESIDUAL_FILE = 'residual-register.json';
const PE_TYPE_BITS = new Map([
  [0, 0],
  [1, 2],
  [2, 6],
  [3, 4],
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonicalize(value[key])]),
  );
}

function prettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function artifactIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function sourceIdentity(relativePath, buffer) {
  return {
    path: normalizeRelative(relativePath),
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function expectedArtifactSet() {
  return [...RF_W043_VERIFIER_ARTIFACT_NAMES].sort();
}

function expectedContentSet() {
  return [...RF_W043_CONTENT_ARTIFACT_NAMES].sort();
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function assertSame(mismatches, code, actual, expected, details = {}) {
  if (!isDeepStrictEqual(actual, expected)) {
    mismatches.push(mismatch(code, {
      actual,
      expected,
      ...details,
    }));
  }
}

export function inspectRfW043SourceInputs(overrides = new Map()) {
  const lookup = overrides instanceof Map ? overrides : new Map();
  return new Map(RF_W043_SOURCE_INPUT_PATHS.map((relativePath) => {
    const normalized = normalizeRelative(relativePath);
    const override = lookup.get(normalized) ?? lookup.get(relativePath);
    const buffer = override === undefined
      ? fs.readFileSync(path.join(repoRoot, relativePath))
      : Buffer.isBuffer(override)
        ? Buffer.from(override)
        : Buffer.from(String(override), 'utf8');
    return [normalized, buffer];
  }));
}

function parseLocationArchive(buffer) {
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
      throw new Error(`location.txt parse failure at line ${lineIndex + 1}`);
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

function parseZoneArchive(buffer) {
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
      throw new Error(`zones.txt line ${lineIndex + 1} is not #ZoneID`);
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
      throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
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

function localFromClassicWorld(worldX, worldY, bounds) {
  return {
    x: worldX / 20 - bounds.minX,
    y: worldY / 20 - bounds.minY,
  };
}

function syntheticAuthority({
  locations,
  zones,
  currentZoneId,
  bounds = { minX: 0, minY: 0, width: 10000, height: 10000 },
}) {
  const orderedLocations = locations.map((record, order) => ({
    order,
    id: record.id ?? order + 1,
    cnName: record.cnName,
    enName: record.enName ?? record.cnName,
    x: record.x,
    y: record.y,
    third: record.third ?? 0,
    radius: record.radius,
    ...(record.cnRef ? { cnRef: record.cnRef } : {}),
    ...(record.enRef ? { enRef: record.enRef } : {}),
  }));
  const orderedZones = zones.map((zone, order) => ({
    order,
    id: zone.id,
    name: zone.name,
    type: zone.type ?? 2,
    runtimeFlags: zone.runtimeFlags,
    xMin: zone.xMin,
    yMin: zone.yMin,
    width: zone.width,
    height: zone.height,
    xMaxExclusive: zone.xMin + zone.width,
    yMaxExclusive: zone.yMin + zone.height,
    ...(zone.nameRef ? { nameRef: zone.nameRef } : {}),
  }));
  const current = orderedZones.find((zone) => zone.id === currentZoneId);
  return createZoneAnnouncementAuthority({
    locationRecords: orderedLocations,
    zones: orderedZones,
    currentZoneId,
    currentZoneBounds: current ? bounds : null,
    source: {
      locationSha256: 'synthetic-location',
      zonesSha256: 'synthetic-zones',
      locationBytes: 0,
      zonesBytes: 0,
      acp: 936,
    },
  });
}

function rounded(value, digits = 6) {
  return Number(Number(value).toFixed(digits));
}

function evaluateAssertions({
  locationBuffer,
  zonesBuffer,
  locationRecords,
  zones,
  gameAppBuffer,
  w042ContractBuffer,
  w042TestBuffer,
}) {
  const context = {};
  const definitions = [
    [RF_W043_ASSERTION_NAMES[0], () => {
      assert.equal(locationBuffer.length, RF_W043_LOCATION_SOURCE.bytes);
      assert.equal(sha256(locationBuffer), RF_W043_LOCATION_SOURCE.sha256);
      assert.equal(zonesBuffer.length, RF_W043_ZONE_SOURCE.bytes);
      assert.equal(sha256(zonesBuffer), RF_W043_ZONE_SOURCE.sha256);
      context.sourceBytes = {
        location: locationBuffer.length,
        zones: zonesBuffer.length,
      };
      return `${locationBuffer.length}/${zonesBuffer.length} bytes pinned`;
    }],
    [RF_W043_ASSERTION_NAMES[1], () => {
      assert.equal(locationRecords.length, 47);
      assert.equal(new Set(locationRecords.map((record) => record.id)).size, 47);
      assert.deepEqual(
        [...new Set(locationRecords.map((record) => record.radius))]
          .sort((left, right) => left - right),
        [0, 200],
      );
      const authority = getZoneAnnouncementAuthority(199);
      assert.equal(authority.locationRecords.length, 47);
      assert.deepEqual(
        authority.locationRecords.map((record) => ({
          order: record.order,
          id: record.id,
          cnName: record.cnName,
          enName: record.enName,
          x: record.x,
          y: record.y,
          third: record.third,
          radius: record.radius,
        })),
        locationRecords.map((record) => ({
          order: record.order,
          id: record.id,
          cnName: record.cnName,
          enName: record.enName,
          x: record.x,
          y: record.y,
          third: record.third,
          radius: record.radius,
        })),
      );
      context.locationCount = locationRecords.length;
      context.locationUniqueIds = 47;
      context.locationRadiusValues = [0, 200];
      return '47 records / 47 unique IDs / radius [0,200]';
    }],
    [RF_W043_ASSERTION_NAMES[2], () => {
      assert.equal(zones.length, 49);
      assert.equal(new Set(zones.map((zone) => zone.id)).size, 49);
      const authority = getZoneAnnouncementAuthority(199);
      assert.equal(authority.zones.length, 49);
      assert.deepEqual(
        authority.zones.map((zone) => ({
          order: zone.order,
          id: zone.id,
          name: zone.name,
          type: zone.type,
          runtimeFlags: zone.runtimeFlags,
          xMin: zone.xMin,
          yMin: zone.yMin,
          width: zone.width,
          height: zone.height,
          xMaxExclusive: zone.xMaxExclusive,
          yMaxExclusive: zone.yMaxExclusive,
        })),
        zones.map((zone) => ({
          order: zone.order,
          id: zone.id,
          name: zone.name,
          type: zone.type,
          runtimeFlags: zone.runtimeFlags,
          xMin: zone.xMin,
          yMin: zone.yMin,
          width: zone.width,
          height: zone.height,
          xMaxExclusive: zone.xMaxExclusive,
          yMaxExclusive: zone.yMaxExclusive,
        })),
      );
      const zone199 = zones.find((zone) => zone.id === 199);
      const zone321 = zones.find((zone) => zone.id === 321);
      const zone599 = zones.find((zone) => zone.id === 599);
      assert.equal(zone199?.runtimeFlags, 6);
      assert.equal(zone321?.runtimeFlags, 5);
      assert.equal(zone599?.runtimeFlags, 6);
      context.zoneCount = zones.length;
      context.zoneUniqueIds = 49;
      return '49 records / 49 unique IDs / flags 199=6,321=5,599=6';
    }],
    [RF_W043_ASSERTION_NAMES[3], () => {
      const bit0 = zones
        .filter((zone) => (zone.runtimeFlags & 1) !== 0)
        .map((zone) => zone.id);
      assert.deepEqual(bit0, [...RF_W043_BIT0_ZONE_IDS]);
      assert.deepEqual(
        RF_W043_BIT0_ZONE_IDS.filter((zoneId) => (
          RF_W043_DIRECT_NAME_WHITELIST.includes(zoneId)
        )),
        [...RF_W043_DIRECT_NAME_WHITELIST],
      );
      assert.deepEqual(
        RF_W043_BIT0_ZONE_IDS.filter((zoneId) => (
          !RF_W043_DIRECT_NAME_WHITELIST.includes(zoneId)
        )),
        [107, 131, 420, 520],
      );
      context.bit0ZoneIds = bit0;
      context.directNameWhitelist = [...RF_W043_DIRECT_NAME_WHITELIST];
      return 'bit0=11, direct whitelist=7, unlisted=107/131/420/520';
    }],
    [RF_W043_ASSERTION_NAMES[4], () => {
      const authority = getZoneAnnouncementAuthority(321);
      const zone321 = authority.zones.find((zone) => zone.id === 321);
      assert.equal(zone321?.name, '水牢');
      assert.equal(zone321?.type, 3);
      assert.equal(zone321?.runtimeFlags, 5);
      assert.deepEqual(authority.currentZone?.serverBounds, {
        minX: 35000,
        minY: 19000,
        maxX: 40000,
        maxY: 24000,
        width: 5000,
        height: 5000,
      });
      const first = resolveZoneRefresh(
        createZoneAnnouncementState(),
        authority,
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      const second = resolveZoneRefresh(
        first.state,
        authority,
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      assert.equal(first.branch, 'zone-direct-name');
      assert.equal(first.name, '水牢');
      assert.equal(first.changed, true);
      assert.equal(first.shouldAnnounce, false);
      assert.equal(first.text, null);
      assert.equal(second.changed, false);
      assert.equal(second.shouldAnnounce, false);
      assert.equal(first.state.cachedName, '水牢');
      context.zone321 = {
        id: 321,
        name: '水牢',
        type: 3,
        runtimeFlags: 5,
        serverBounds: authority.currentZone.serverBounds,
        branch: first.branch,
        suppressesAnnouncement: true,
        repeatedChanged: second.changed,
      };
      return 'Zone 321 type=3 runtimeFlags=5 direct-name only';
    }],
    [RF_W043_ASSERTION_NAMES[5], () => {
      const expected = [
        { zoneId: '199', name: '图本萨', x: 1038, y: 13035.6015625, id: 1101 },
        { zoneId: '299', name: '维奥瓦', x: 18611.5, y: 8133.400390625, id: 1201 },
        { zoneId: '399', name: '兰蒂', x: 3830, y: 1375, id: 1301 },
      ];
      context.starterSpawns = expected.map((entry) => {
        const authority = getZoneAnnouncementAuthority(entry.zoneId);
        const result = resolveZoneRefresh(
          createZoneAnnouncementState(),
          authority,
          { zoneId: entry.zoneId, x: entry.x, y: entry.y, acp: 936 },
        );
        assert.equal(result.branch, 'location-resolver');
        assert.equal(result.name, entry.name);
        assert.equal(result.text, `进入${entry.name}地区。`);
        assert.equal(result.shouldAnnounce, true);
        assert.equal(result.changed, true);
        assert.equal(result.nearestRecordId, entry.id);
        assert.equal(result.flag, true);
        assert.ok(result.nearestDistance < result.nearestRadius);
        return {
          zoneId: entry.zoneId,
          local: { x: entry.x, y: entry.y },
          name: result.name,
          recordId: result.nearestRecordId,
          nearestDistance: rounded(result.nearestDistance),
          nearestRadius: result.nearestRadius,
          announcement: result.text,
        };
      });
      return '199 图本萨 / 299 维奥瓦 / 399 兰蒂';
    }],
    [RF_W043_ASSERTION_NAMES[6], () => {
      const bounds = { minX: -100000, minY: 0, width: 200000, height: 10000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [{
          id: 100,
          name: 'Fallback',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [
          { id: 1, cnName: '第一地点', enName: 'First Place', x: 0, y: 0, radius: 200 },
          { id: 2, cnName: '第二地点', enName: 'Second Place', x: 200, y: 0, radius: 200 },
        ],
      });
      const point = localFromClassicWorld(10000, 0, bounds);
      const result = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: point.x, y: point.y, acp: 936 },
      );
      assert.equal(result.nearestRecordId, 1);
      assert.equal(result.name, '第一地点');
      assert.equal(result.nearestDistance, 10000);
      context.tie = {
        world: { x: 10000, y: 0 },
        nearestRecordId: result.nearestRecordId,
        nearestDistance: result.nearestDistance,
        name: result.name,
      };
      context.tieAuthority = authority;
      context.tiePoint = point;
      return 'equidistant midpoint keeps first record at distance 10000';
    }],
    [RF_W043_ASSERTION_NAMES[7], () => {
      const english = resolveClassicLocation(
        createZoneAnnouncementState(),
        context.tieAuthority,
        { x: context.tiePoint.x, y: context.tiePoint.y, acp: 1252 },
      );
      assert.equal(english.name, 'First Place');
      assert.equal(english.nearestRecordId, 1);
      context.locale = {
        acp1252: english.name,
        acp936: context.tie.name,
        selection: 'acp===1252 uses enName; all other ACP uses cnName',
      };
      return 'ACP 1252 -> First Place; ACP 936 -> 第一地点';
    }],
    [RF_W043_ASSERTION_NAMES[8], () => {
      const bounds = { minX: -100000, minY: 0, width: 200000, height: 10000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [{
          id: 100,
          name: 'Boundary Zone',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [{
          id: 7,
          cnName: '界内地点',
          x: 0,
          y: 0,
          radius: 200,
        }],
      });
      const insidePoint = localFromClassicWorld(-19999, 0, bounds);
      const boundaryPoint = localFromClassicWorld(-20000, 0, bounds);
      const inside = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: insidePoint.x, y: insidePoint.y },
      );
      const boundary = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: boundaryPoint.x, y: boundaryPoint.y },
      );
      assert.equal(inside.nearestDistance, 19999);
      assert.equal(inside.insideRadius, true);
      assert.equal(inside.flag, true);
      assert.equal(boundary.nearestDistance, 20000);
      assert.equal(boundary.insideRadius, false);
      assert.equal(boundary.flag, false);
      assert.equal(boundary.name, 'Boundary Zone');
      assert.equal(boundary.fallback.used, true);
      context.strictRadius = {
        rule: 'nearestDistance < radius * 100',
        inside: { distance: 19999, insideRadius: true, flag: true },
        boundary: {
          distance: 20000,
          insideRadius: false,
          flag: false,
          fallbackUsed: true,
        },
      };
      return '19999 inside; 20000 exact boundary outside';
    }],
    [RF_W043_ASSERTION_NAMES[9], () => {
      const bounds = { minX: -10000, minY: 30000, width: 10000, height: 20000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 998,
        zones: [{
          id: 998,
          name: 'Fallback A',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 1,
          height: 1,
        }],
        locations: [
          { id: 1101, cnName: '图本萨', enName: 'trupenza', x: -1830, y: 8620, radius: 200 },
          { id: 1102, cnName: '哈尔克', enName: 'hark', x: -1180, y: 8830, radius: 200 },
        ],
      });
      let state = createZoneAnnouncementState();
      const inputs = [
        { point: [-183000, 862000], name: '图本萨', changed: true, flag: true, event: 'radius-name-change' },
        { point: [-183000, 862000], name: '图本萨', changed: false, flag: true, event: 'radius-cached' },
        { point: [-163000, 862000], name: 'Fallback A', changed: true, flag: false, event: 'zone-fallback-name-change' },
        { point: [-163000, 862000], name: 'Fallback A', changed: false, flag: false, event: 'zone-fallback-cached' },
        { point: [-183000, 862000], name: '图本萨', changed: true, flag: true, event: 'radius-name-change' },
      ];
      const steps = inputs.map((entry) => {
        const local = localFromClassicWorld(entry.point[0], entry.point[1], bounds);
        const result = resolveClassicLocation(
          state,
          authority,
          { x: local.x, y: local.y, acp: 936 },
        );
        state = result.state;
        assert.equal(result.name, entry.name);
        assert.equal(result.changed, entry.changed);
        assert.equal(result.flag, entry.flag);
        assert.equal(result.event, entry.event);
        return {
          name: result.name,
          changed: result.changed,
          flag: result.flag,
          event: result.event,
        };
      });
      context.sequence = steps;
      return steps.map((step) => step.event).join(' -> ');
    }],
    [RF_W043_ASSERTION_NAMES[10], () => {
      const bounds = { minX: -10000, minY: 30000, width: 10000, height: 20000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 998,
        zones: [{
          id: 998,
          name: '图本萨',
          nameRef: 'loc:0:cn',
          runtimeFlags: 0,
          xMin: 0,
          yMin: 0,
          width: 10,
          height: 10,
        }],
        locations: [{
          id: 1101,
          cnName: '图本萨',
          enName: 'trupenza',
          x: -1830,
          y: 8620,
          radius: 200,
        }],
      });
      const center = localFromClassicWorld(-183000, 862000, bounds);
      const boundary = localFromClassicWorld(-163000, 862000, bounds);
      const first = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        { x: center.x, y: center.y, acp: 936 },
      );
      const second = resolveClassicLocation(
        first.state,
        authority,
        { x: boundary.x, y: boundary.y, acp: 936 },
      );
      const third = resolveClassicLocation(
        second.state,
        authority,
        { x: center.x, y: center.y, acp: 936 },
      );
      assert.equal(first.changed, true);
      assert.equal(first.flag, true);
      assert.equal(second.changed, false);
      assert.equal(second.flag, false);
      assert.equal(second.event, 'zone-fallback-cached');
      assert.equal(third.changed, false);
      assert.equal(third.flag, false);
      assert.equal(third.source, 'radius-same-pointer-flag-clear-zone-cached');
      context.samePointer = {
        enter: { changed: first.changed, flag: first.flag },
        exit: { changed: second.changed, flag: second.flag, event: second.event },
        reenter: {
          changed: third.changed,
          flag: third.flag,
          source: third.source,
        },
      };
      return 'shared nameRef retains cache identity; flag remains cleared';
    }],
    [RF_W043_ASSERTION_NAMES[11], () => {
      const bounds = { minX: -100000, minY: -100000, width: 200000, height: 200000 };
      const zones = [
        { id: 300, name: 'No Bit One', runtimeFlags: 4, xMin: 1000, yMin: 1000, width: 20, height: 20 },
        { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
        { id: 200, name: 'Beta Zone', runtimeFlags: 2, xMin: 1010, yMin: 1000, width: 10, height: 10 },
        { id: 400, name: 'Beta Zone', runtimeFlags: 2, xMin: 1000, yMin: 1010, width: 10, height: 10 },
        { id: 500, name: 'Gamma Zone', runtimeFlags: 2, xMin: 999, yMin: 1000, width: 1, height: 10 },
      ];
      const resolvePoint = (zoneId, worldX, worldY, zoneList = zones) => {
        const authority = syntheticAuthority({
          bounds,
          currentZoneId: zoneId,
          zones: zoneList,
          locations: [{ id: 1, cnName: 'Far Place', x: 9000, y: 9000, radius: 0 }],
        });
        const local = localFromClassicWorld(worldX, worldY, bounds);
        return resolveClassicLocation(
          createZoneAnnouncementState(),
          authority,
          { x: local.x, y: local.y },
        );
      };
      const lower = resolvePoint(100, 0, 0);
      const xUpper = resolvePoint(100, 100000, 0);
      const yUpper = resolvePoint(100, 0, 100000);
      const negative = resolvePoint(500, -1, 0, [zones[4], zones[1], zones[2], zones[3]]);
      const noMatch = resolvePoint(100, 100000, 100000);
      const currentNoBitOne = resolvePoint(300, 0, 0);
      const bitOneRequired = resolveClassicLocation(
        createZoneAnnouncementState(),
        syntheticAuthority({
          bounds,
          currentZoneId: 100,
          zones: [
            { id: 300, name: 'No Bit One', runtimeFlags: 4, xMin: 1000, yMin: 1000, width: 20, height: 20 },
            { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
          ],
          locations: [{ id: 1, cnName: 'Far Place', x: 9000, y: 9000, radius: 0 }],
        }),
        localFromClassicWorld(0, 0, bounds),
      );
      assert.equal(lower.name, 'Alpha Zone');
      assert.equal(lower.fallback.matchedRecordIndex, 1);
      assert.equal(xUpper.name, 'Beta Zone');
      assert.equal(xUpper.fallback.zoneX, 1010);
      assert.equal(yUpper.name, 'Beta Zone');
      assert.equal(yUpper.fallback.zoneY, 1010);
      assert.equal(negative.name, 'Gamma Zone');
      assert.equal(negative.fallback.zoneX, 999);
      assert.equal(noMatch.fallback.matchedRecordIndex, null);
      assert.equal(noMatch.name, 'Alpha Zone');
      assert.equal(currentNoBitOne.fallback.scanned, false);
      assert.equal(currentNoBitOne.name, 'No Bit One');
      assert.equal(bitOneRequired.fallback.matchedRecordIndex, 1);
      assert.equal(bitOneRequired.fallback.matchedZoneId, 100);
      assert.equal(bitOneRequired.name, 'Alpha Zone');
      context.zoneFallback = {
        rectangleRule: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
        order: 'zones.txt file order',
        bit1Gate: 'runtimeFlags & 2',
        lower: lower.fallback,
        xUpper: xUpper.fallback,
        yUpper: yUpper.fallback,
        negative: negative.fallback,
        noMatch: noMatch.fallback,
        currentNoBitOne: currentNoBitOne.fallback,
      };
      return 'lower/xUpper/yUpper/negative/no-match/bit1/current-no-bit1';
    }],
    [RF_W043_ASSERTION_NAMES[12], () => {
      const bounds = { minX: -100000, minY: -100000, width: 200000, height: 200000 };
      const authority = syntheticAuthority({
        bounds,
        currentZoneId: 100,
        zones: [
          { id: 0, name: 'Zero Row', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 5, height: 5 },
          { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
        ],
        locations: [{ id: 1, cnName: 'Far', x: 9000, y: 9000, radius: 0 }],
      });
      const result = resolveClassicLocation(
        createZoneAnnouncementState(),
        authority,
        localFromClassicWorld(0, 0, bounds),
      );
      assert.equal(result.fallback.matchedRecordIndex, 0);
      assert.equal(result.fallback.matchedZoneId, 0);
      assert.equal(Object.hasOwn(result.fallback, 'name'), false);
      assert.equal(result.name, 'Alpha Zone');
      context.zoneIdZero = {
        matchedRecordIndex: result.fallback.matchedRecordIndex,
        matchedZoneId: result.fallback.matchedZoneId,
        resolvedName: result.name,
        currentNameReused: true,
      };
      return 'zoneId=0 first hit reuses current zone name';
    }],
    [RF_W043_ASSERTION_NAMES[13], () => {
      const zone199 = getZoneAnnouncementAuthority(199).zones.find((zone) => zone.id === 199);
      const zone321 = getZoneAnnouncementAuthority(321).zones.find((zone) => zone.id === 321);
      assert.equal(zone199?.runtimeFlags & 1, 0);
      assert.equal(zone321?.runtimeFlags & 1, 1);
      const resolver = resolveZoneRefresh(
        createZoneAnnouncementState(),
        getZoneAnnouncementAuthority(199),
        { zoneId: '199', x: 1038, y: 13035.6015625, acp: 936 },
      );
      const direct = resolveZoneRefresh(
        createZoneAnnouncementState(),
        getZoneAnnouncementAuthority(321),
        { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
      );
      assert.equal(resolver.branch, 'location-resolver');
      assert.equal(resolver.shouldAnnounce, true);
      assert.equal(direct.branch, 'zone-direct-name');
      assert.equal(direct.shouldAnnounce, false);
      context.bit0Routing = {
        zone199RuntimeFlags: zone199.runtimeFlags,
        zone321RuntimeFlags: zone321.runtimeFlags,
        zone199Branch: resolver.branch,
        zone321Branch: direct.branch,
        announcementTemplate: RF_W043_ANNOUNCEMENT_TEMPLATE,
        messageId: RF_W043_MESSAGE_ID,
      };
      return 'bit0=0 resolver announces; bit0=1 whitelist refreshes name only';
    }],
    [RF_W043_ASSERTION_NAMES[14], () => {
      const initial = createZoneAnnouncementState({
        cachedName: '既有名称',
        cachedRef: 'existing-ref',
        radiusFlag: false,
      });
      const result = resolveZoneRefresh(
        initial,
        getZoneAnnouncementAuthority(107),
        { zoneId: '107', x: 100, y: 100, acp: 936 },
      );
      assert.equal(result.branch, 'zone-direct-name-unlisted');
      assert.equal(result.directNameRefresh, false);
      assert.equal(result.changed, false);
      assert.equal(result.shouldAnnounce, false);
      assert.equal(result.text, null);
      assert.equal(result.name, '既有名称');
      assert.deepEqual(result.state, initial);
      context.unlistedBit0 = {
        zoneId: 107,
        branch: result.branch,
        name: result.name,
        changed: result.changed,
      };
      return 'Zone 107 returns without resolver or name update';
    }],
    [RF_W043_ASSERTION_NAMES[15], () => {
      const world = WORLDS.get('199');
      const hub = new GameHub({
        saveCharacterRuntime() {},
        saveCharacterPosition() {},
      }, {
        worlds: new Map([[world.id, world]]),
        now: () => 1_000_000,
        monotonicNow: () => 0,
        logger: { error() {} },
        config: {
          ...config,
          tickRate: 20,
          snapshotRate: 10,
          mobAiEnabled: false,
        },
      });
      const runtime = hub.runtimes.get(world.id);
      const entity = {
        id: 101,
        name: 'RFW043',
        color: '#65d6c4',
        x: 1038,
        y: 13035.6015625,
        hp: 200,
        maxHp: 200,
        mp: 100,
        maxMp: 100,
        sp: 100,
        maxSp: 100,
        moveSpeed: 100,
        dirX: 0,
        dirY: 0,
        dead: false,
        respawnAt: null,
        level: 1,
      };
      runtime.entities.set(entity.id, entity);
      const connection = {
        id: 'rf-w043-verifier-connection',
        ws: { readyState: 1, send() {} },
        state: 'active',
        runtime,
        entity,
        character: { id: entity.id },
        outSeq: 0,
        lastClientSeq: 0,
        lastInputSeq: 0,
        lastJumpSeq: 0,
        dirX: 0,
        dirY: 0,
      };
      hub.visibleMobs = () => [];
      hub.questSummaries = () => [];
      hub.playerPayload = () => ({});
      const session = hub.sessionPayload(connection, runtime);
      const authority = session.zoneAnnouncementAuthority;
      assert.equal(authority.schema, 'gayax-rf-w043-zone-announcement-authority-v1');
      assert.equal(authority.locationRecords.length, 47);
      assert.equal(authority.zones.length, 49);
      assert.equal(authority.currentZone.id, 199);
      assert.deepEqual(
        JSON.parse(JSON.stringify(authority)),
        authority,
      );
      const resolved = resolveZoneRefresh(
        createZoneAnnouncementState(),
        authority,
        { zoneId: '199', x: entity.x, y: entity.y },
      );
      assert.equal(resolved.name, '图本萨');
      assert.equal(resolved.shouldAnnounce, true);
      context.sessionAuthority = {
        schema: authority.schema,
        locationRecords: authority.locationRecords.length,
        zones: authority.zones.length,
        currentZoneId: authority.currentZone.id,
        serializable: true,
        starterResolution: resolved.name,
      };
      return 'sessionPayload carries serializable 47/49 authority for Zone 199';
    }],
    [RF_W043_ASSERTION_NAMES[16], () => {
      const gameApp = gameAppBuffer.toString('utf8');
      const w042Contract = w042ContractBuffer.toString('utf8');
      const w042Test = w042TestBuffer.toString('utf8');
      const wiring = inspectRfW043BrowserWiring(gameApp);
      assert.equal(wiring.wired, true, JSON.stringify(wiring.checks));
      assert.deepEqual(wiring.forbiddenMarkersFound, []);
      assert.equal(w042Contract.includes('进入水牢地区。'), true);
      assert.equal(w042Test.includes('进入水牢地区。'), true);
      context.browserBoundary = {
        w042HistoricalWitnessFrozen: true,
        w043WiredInGameApp: true,
        gameApp: sourceIdentity(
          'gayax-web/public/game-app.js',
          gameAppBuffer,
        ),
        wiringChecks: wiring.checks,
        w042HistoricalCrossZoneAnnouncement: '进入水牢地区。',
        browserEvidence:
          'gayax-web/output/rf-w043-zone-announcement-browser/report.json',
      };
      return 'game-app.js consumes W043 authority and telemetry; W042 historical witness remains frozen';
    }],
    [RF_W043_ASSERTION_NAMES[17], () => {
      assert.deepEqual(
        [...RF_W043_VERIFIER_ARTIFACT_NAMES].sort(),
        expectedArtifactSet(),
      );
      assert.deepEqual(
        [...RF_W043_CONTENT_ARTIFACT_NAMES].sort(),
        expectedContentSet(),
      );
      assert.equal(
        RF_W043_CONTENT_ARTIFACT_NAMES.includes(MANIFEST_FILE),
        false,
      );
      assert.equal(new Set(RF_W043_VERIFIER_ARTIFACT_NAMES).size, 4);
      context.exactSet = {
        files: expectedArtifactSet(),
        contentFiles: expectedContentSet(),
        manifestSelfExcluded: true,
      };
      return '4-file exact-set with 3 content files; manifest self-excluded';
    }],
  ];

  const assertions = definitions.map(([name, run]) => {
    try {
      const detail = run();
      return { name, passed: true, detail };
    } catch (error) {
      return {
        name,
        passed: false,
        detail: error?.message ?? String(error),
      };
    }
  });
  const failures = assertions.filter((entry) => !entry.passed);
  if (failures.length > 0) {
    throw new Error(
      `RF-W043 assertion failure: ${JSON.stringify(failures)}`,
    );
  }
  return { assertions, context };
}

function buildContract({
  sourceInputs,
  assertions,
  context,
}) {
  const byPath = new Map(sourceInputs.map((entry) => [entry.path, entry]));
  return {
    schema: RF_W043_CONTRACT_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    scope: [...RF_W043_SCOPE],
    status: 'server-authority-state-machine-and-browser-wiring-verified',
    originalParityClaim: false,
    browserRuntimeClaimedHere: false,
    browserWiringApplied: true,
    evidenceIds: ['E123', 'E126', 'E127', 'E129'],
    classicContract: {
      locationFile: 'location.txt',
      zoneFile: 'zones.txt',
      nearestDistance: 'hypot(record.x*100-worldX, record.y*100-worldY)',
      tieBreaker: 'strictly smaller replaces; equal keeps earlier',
      radiusRule: 'nearestDistance < radius*100',
      zoneCoordinateRule: 'floor((worldCoordinate+10000000)*0.0001)',
      zoneRectangleRule: 'half-open [xMin,xMaxExclusive) x [yMin,yMaxExclusive)',
      bit0ZoneIds: [...RF_W043_BIT0_ZONE_IDS],
      directNameWhitelist: [...RF_W043_DIRECT_NAME_WHITELIST],
      announcement: {
        messageId: RF_W043_MESSAGE_ID,
        template: RF_W043_ANNOUNCEMENT_TEMPLATE,
        receiver: '0x1a',
      },
      modernCoordinateMapping: {
        clientWorldX: '(localX+serverBounds.minX)*20',
        clientWorldY: '(localY+serverBounds.minY)*20',
      },
    },
    sources: {
      location: byPath.get('gayax-web/imports/gayax-client/lang/936/location.txt'),
      zones: byPath.get('gayax-web/imports/gayax-client/lang/936/zones.txt'),
      sourceInputs: sourceInputs.map((entry) => ({ ...entry })),
    },
    authoritySummary: {
      schema: 'gayax-rf-w043-zone-announcement-authority-v1',
      acp: 936,
      locationRecordCount: context.locationCount,
      locationUniqueIdCount: context.locationUniqueIds,
      radiusValues: context.locationRadiusValues,
      zoneRecordCount: context.zoneCount,
      zoneUniqueIdCount: context.zoneUniqueIds,
      bit0ZoneIds: context.bit0ZoneIds,
      directNameWhitelist: context.directNameWhitelist,
    },
    zone321: context.zone321,
    starterSpawns: context.starterSpawns,
    stateMachineFixtures: {
      tie: context.tie,
      locale: context.locale,
      strictRadius: context.strictRadius,
      sequence: context.sequence,
      samePointer: context.samePointer,
      zoneFallback: context.zoneFallback,
      zoneIdZero: context.zoneIdZero,
      bit0Routing: context.bit0Routing,
      unlistedBit0: context.unlistedBit0,
    },
    sessionAuthority: context.sessionAuthority,
    browserBoundary: context.browserBoundary,
    exactSet: context.exactSet,
    assertions,
  };
}

function buildResidualRegister() {
  return {
    schema: RF_W043_RESIDUAL_REGISTER_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    originalParityClaim: false,
    browserWiringApplied: true,
    residuals: RF_W043_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      closedByEvidence: entry.status === 'closed'
        ? [
            'gayax-web/public/game-app.js',
            'gayax-web/output/rf-w043-zone-announcement-browser/report.json',
          ]
        : [],
      remainsOpen: entry.status === 'open',
    })),
  };
}

export function renderRfW043Report(contract, residualRegister) {
  const lines = [
    '# RF-W043 地区播报与 location 触发权威',
    '',
    `- Work item：\`${contract.workItem}\`；Issue：\`${contract.issue}\`；Round：\`${contract.round}\`；生成时间：\`${contract.generatedAt}\`。`,
    '- 本轮落地服务端 authority、公开纯状态机、会话载荷、`game-app.js` 最小接线与确定性验证；W042 历史见证保持冻结。',
    '- 原版证据边界：E123/E126 为静态二进制合同；浏览器接线由 W043 浏览器验收独立见证，实时客户端像素或音频仍未观测。',
    '',
    '## 原版定位',
    '',
    '- E123 `0x0047bca1..0x0047bdcf` 先读取 `zones.txt` bit0：bit0=0 进入 `0x00587b70` 地区解析器，名称变化时做标题动画并发送消息 `0x1a`；bit0=1 只对七 ID 白名单做直接名称刷新。',
    '- E126 `0x00587b70`：`hypot(record.x*100-worldX, record.y*100-worldY)` 取最近点，等距严格保留前项；半径判定严格 `< radius*100`；离开半径先清 flag，再执行 zone 回退且不恢复 flag。',
    '- E126 zone 回退：世界坐标按 `floor((coord+10000000)*0.0001)` 转网格；当前区与候选均须 `runtimeFlags & 2`；按 `zones.txt` 文件序扫描半开矩形；`zoneId=0` 复用当前区名。',
    `- E123 消息：messageId \`${contract.classicContract.announcement.messageId}\`，模板 \`${contract.classicContract.announcement.template}\`。Zone 321 为 \`type=${contract.zone321.type}\`、\`runtimeFlags=${contract.zone321.runtimeFlags}\`，命中直接名称刷新且抑制 \`0x1a\`。`,
    '',
    '## 实现范围',
    '',
    '- `src/zone-announcement-authority.js`：只读解析 GBK `location.txt`（47 条）与 `zones.txt`（49 条），校验冻结 bytes/SHA-256，构造当前 Zone 服务端边界与纯 JSON authority。',
    '- `public/rf-w043-zone-announcement-contract.js`：实现现代本地坐标到原版 client world 的 `(local+min)*20` 映射、严格最近点/半径、五步 flag 序列、同指针边界、zone 回退、bit0 与七 ID 白名单分流。',
    '- `src/realtime.js`：在 `sessionPayload()` 下发 `zoneAnnouncementAuthority`；不修改 W042 的 `zone-map-ux.js` 与历史见证。',
    '- `public/game-app.js`：消费 session/travel `zoneAnnouncementAuthority`，调用 W043 状态机并按 branch/changed/suppressed/name 输出可回读遥测，离场时对称清理；Zone 321 保留 HUD、主地图、generation 与到达 toast。',
    '- 现代坐标映射：`clientWorldX=(localX+serverBounds.minX)*20`，`clientWorldY=(localY+serverBounds.minY)*20`。',
    '',
    '## 验收矩阵',
    '',
    '| Zone | 出生本地坐标 | 原版记录 | 最近点命中 | 距离 | 半径 | 播报 |',
    '| --- | --- | ---: | --- | ---: | ---: | --- |',
    ...contract.starterSpawns.map((entry) => (
      `| ${entry.zoneId} | (${entry.local.x}, ${entry.local.y}) | ${entry.recordId} | ${entry.name} | ${entry.nearestDistance} | ${entry.nearestRadius} | ${entry.announcement} |`
    )),
    '',
    '- 严格边界：距离 `19999` 命中半径 `200*100=20000`；距离 `20000` 不命中并进入回退。',
    '- 五步序列：`半径入内改名 → 同点缓存 → 离开回退改名 → 同点回退缓存 → 重新入半径改名`，flag 仅在进入新名称半径时置真。',
    '- Zone 321：`branch=zone-direct-name`、`changed=true`、`shouldAnnounce=false`、`text=null`；重复刷新 `changed=false`。',
    '- 会话载荷：`/199` session 下发 47/49 records、当前 Zone bounds 与可 JSON round-trip 的 authority。',
    '',
    '## 验证结论',
    '',
    `- 断言：\`${contract.assertions.length}/${contract.assertions.length}\`；全部由 verifier 独立解析原表与纯状态机复算。`,
    `- 固定输入：\`location.txt\` ${contract.sources.location.bytes} B / \`${contract.sources.location.sha256}\`；\`zones.txt\` ${contract.sources.zones.bytes} B / \`${contract.sources.zones.sha256}\`。`,
    `- bit0 集合：\`${contract.authoritySummary.bit0ZoneIds.join(',')}\`；直接刷新白名单：\`${contract.authoritySummary.directNameWhitelist.join(',')}\`。`,
    `- 浏览器接线边界：\`game-app.js\` SHA-256 \`${contract.browserBoundary.gameApp.sha256}\`，已消费 W043 authority 并输出四项遥测；W042 历史见证仍保持冻结，动态证据见 \`${contract.browserBoundary.browserEvidence}\`。`,
    '',
    '## 具名残余',
    '',
    '| ID | 区域 | 状态 | 边界 | 说明 |',
    '| --- | --- | --- | --- | --- |',
    ...residualRegister.residuals.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | \`${entry.boundary}\` | ${entry.summary} |`
    )),
    '',
    '## 回滚',
    '',
    '- 解除接线：移除 `realtime.js` 中的 `getZoneAnnouncementAuthority` import 与 `sessionPayload()` 的 `zoneAnnouncementAuthority` 字段，并撤回 `game-app.js` 的 W043 状态机消费、遥测写入与清理。',
    '- 完全回滚：删除本轮两个新增源码、verifier/QA、测试、输出目录与本报告；不改动 W042、W041、共享索引、版本文件、数据库或 Git。',
    '',
    '## 复验',
    '',
    '```powershell',
    'node --check gayax-web/public/rf-w043-zone-announcement-contract.js',
    'node --check gayax-web/src/zone-announcement-authority.js',
    'node --check gayax-web/scripts/verify-rf-w043-zone-announcement.mjs',
    'node --check gayax-web/scripts/qa-rf-w043-zone-announcement.mjs',
    'node --test --test-reporter=spec gayax-web/test/rf-w043-zone-announcement.test.js',
    'node --test --test-reporter=spec gayax-web/test/rf-w043-zone-announcement-browser.test.js',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement.mjs --write',
    'node gayax-web/scripts/verify-rf-w043-zone-announcement.mjs --verify',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement.mjs --verify',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs --write',
    'node gayax-web/scripts/qa-rf-w043-zone-announcement-browser.mjs --verify',
    '```',
    '',
  ];
  return lines.join('\n');
}

export function createRfW043Bundle({ sourceOverrides = new Map() } = {}) {
  const sourceBuffers = inspectRfW043SourceInputs(sourceOverrides);
  const sourceInputs = [...sourceBuffers.entries()]
    .map(([relativePath, buffer]) => (
      sourceIdentity(relativePath, buffer)
    ))
    .sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    ));
  const locationBuffer = sourceBuffers.get(
    'gayax-web/imports/gayax-client/lang/936/location.txt',
  );
  const zonesBuffer = sourceBuffers.get(
    'gayax-web/imports/gayax-client/lang/936/zones.txt',
  );
  const locationRecords = parseLocationArchive(locationBuffer);
  const zones = parseZoneArchive(zonesBuffer);
  const gameAppBuffer = fs.readFileSync(
    path.join(webRoot, 'public', 'game-app.js'),
  );
  const w042ContractBuffer = fs.readFileSync(
    path.join(webRoot, 'public', 'rf-w042-zone-map-hud-contract.js'),
  );
  const w042TestBuffer = fs.readFileSync(
    path.join(webRoot, 'test', 'rf-w042-zone-map-hud.test.js'),
  );
  const { assertions, context } = evaluateAssertions({
    locationBuffer,
    zonesBuffer,
    locationRecords,
    zones,
    gameAppBuffer,
    w042ContractBuffer,
    w042TestBuffer,
  });
  const contract = buildContract({
    sourceInputs,
    assertions,
    context,
  });
  assertRfW043ContractInvariants(contract);
  const residualRegister = buildResidualRegister();
  assertRfW043ResidualRegisterInvariants(residualRegister);
  const report = renderRfW043Report(contract, residualRegister);
  const files = new Map();
  files.set(CONTRACT_FILE, Buffer.from(prettyJson(contract), 'utf8'));
  files.set(REPORT_FILE, Buffer.from(report, 'utf8'));
  files.set(
    RESIDUAL_FILE,
    Buffer.from(prettyJson(residualRegister), 'utf8'),
  );
  const artifactFiles = [...files.entries()]
    .map(([name, buffer]) => artifactIdentity(name, buffer))
    .sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    ));
  const passed = assertions.filter((entry) => entry.passed).length;
  const manifest = {
    schema: RF_W043_MANIFEST_SCHEMA,
    workItem: RF_W043_WORK_ITEM,
    issue: RF_W043_ISSUE,
    issueNumber: RF_W043_ISSUE_NUMBER,
    round: RF_W043_ROUND,
    generatedAt: RF_W043_GENERATED_AT,
    exactFileSet: expectedArtifactSet(),
    contentFiles: expectedContentSet(),
    selfExcluded: true,
    assertions: assertions.map((entry) => ({ ...entry })),
    sourceInputs,
    files: artifactFiles,
    summary: {
      assertionsPassed: passed,
      assertionsTotal: RF_W043_ASSERTION_NAMES.length,
      sourceInputCount: sourceInputs.length,
      locationBytes: locationBuffer.length,
      locationSha256: RF_W043_LOCATION_SOURCE.sha256,
      zonesBytes: zonesBuffer.length,
      zonesSha256: RF_W043_ZONE_SOURCE.sha256,
      locationRecordCount: 47,
      zoneRecordCount: 49,
      bit0ZoneCount: RF_W043_BIT0_ZONE_IDS.length,
      directNameWhitelistCount: RF_W043_DIRECT_NAME_WHITELIST.length,
      starterSpawnCount: contract.starterSpawns.length,
      residualCount: residualRegister.residuals.length,
      browserWiringApplied: true,
    },
  };
  const manifestBuffer = Buffer.from(prettyJson(manifest), 'utf8');
  files.set(MANIFEST_FILE, manifestBuffer);
  const orderedFiles = new Map(
    expectedArtifactSet().map((name) => [name, files.get(name)]),
  );
  return {
    contract,
    residualRegister,
    manifest,
    files: orderedFiles,
    sourceBuffers,
    sourceInputs,
  };
}

export function verifyRfW043BundleIntegrity(bundle) {
  const mismatches = [];
  try {
    assertRfW043ContractInvariants(bundle.contract);
  } catch (error) {
    mismatches.push(mismatch('contract-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  try {
    assertRfW043ResidualRegisterInvariants(bundle.residualRegister);
  } catch (error) {
    mismatches.push(mismatch('residual-invariant-failed', {
      message: error?.message ?? String(error),
    }));
  }
  const actualNames = [...bundle.files.keys()].sort();
  assertSame(
    mismatches,
    'bundle-exact-file-set-mismatch',
    actualNames,
    expectedArtifactSet(),
  );
  const manifest = bundle.manifest;
  if (manifest?.schema !== RF_W043_MANIFEST_SCHEMA) {
    mismatches.push(mismatch('manifest-schema-mismatch', {
      actual: manifest?.schema ?? null,
      expected: RF_W043_MANIFEST_SCHEMA,
    }));
  }
  assertSame(
    mismatches,
    'manifest-exact-set-mismatch',
    manifest?.exactFileSet,
    expectedArtifactSet(),
  );
  assertSame(
    mismatches,
    'manifest-content-set-mismatch',
    manifest?.contentFiles,
    expectedContentSet(),
  );
  assertSame(
    mismatches,
    'manifest-self-exclusion-mismatch',
    manifest?.files?.some((entry) => entry.path === MANIFEST_FILE),
    false,
  );
  for (const record of manifest?.files ?? []) {
    const content = bundle.files.get(record.path);
    if (!content) {
      mismatches.push(mismatch('manifest-listed-file-missing', {
        path: record.path,
      }));
      continue;
    }
    assertSame(
      mismatches,
      'manifest-listed-file-bytes-mismatch',
      content.length,
      record.bytes,
      { path: record.path },
    );
    assertSame(
      mismatches,
      'manifest-listed-file-sha256-mismatch',
      sha256(content),
      record.sha256,
      { path: record.path },
    );
    assertSame(
      mismatches,
      'manifest-listed-file-lines-mismatch',
      countLines(content),
      record.lines,
      { path: record.path },
    );
  }
  const manifestBuffer = bundle.files.get(MANIFEST_FILE);
  if (!manifestBuffer) {
    mismatches.push(mismatch('artifact-file-missing', {
      name: MANIFEST_FILE,
    }));
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
  };
}

export function inspectRfW043OutputDirectory(
  directory = RF_W043_OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        buffers: new Map(),
        mismatches: [],
      };
    }
    return {
      exists: false,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch(
        error?.code === 'ENOENT'
          ? 'output-directory-missing'
          : 'output-directory-unreadable',
        {
          path: normalizeRelative(directory),
          error: error?.code ?? null,
        },
      )],
    };
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-directory-is-symlink-or-junction', {
        path: normalizeRelative(directory),
      })],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      entries: [],
      buffers: new Map(),
      mismatches: [mismatch('output-path-is-not-directory', {
        path: normalizeRelative(directory),
      })],
    };
  }
  const entries = fs.readdirSync(directory).sort();
  const mismatches = [];
  assertSame(
    mismatches,
    'exact-file-set-mismatch',
    entries,
    expectedArtifactSet(),
  );
  const buffers = new Map();
  for (const name of entries) {
    const entryPath = path.join(directory, name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      mismatches.push(mismatch('non-regular-entry', {
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      }));
      continue;
    }
    buffers.set(name, fs.readFileSync(entryPath));
  }
  return {
    exists: true,
    entries,
    buffers,
    mismatches,
  };
}

export function verifyRfW043OutputDirectory(
  directory = RF_W043_OUTPUT_DIRECTORY,
  { bundle = createRfW043Bundle() } = {},
) {
  const inspected = inspectRfW043OutputDirectory(directory);
  const integrity = verifyRfW043BundleIntegrity(bundle);
  const mismatches = [
    ...inspected.mismatches,
    ...integrity.mismatches,
  ];
  if (inspected.exists) {
    for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
      const actual = inspected.buffers.get(name);
      const expected = bundle.files.get(name);
      if (!actual) {
        mismatches.push(mismatch('artifact-file-missing', { name }));
        continue;
      }
      if (!expected) {
        mismatches.push(mismatch('bundle-file-missing', { name }));
        continue;
      }
      if (!actual.equals(expected)) {
        mismatches.push(mismatch('artifact-byte-mismatch', {
          name,
          actualBytes: actual.length,
          expectedBytes: expected.length,
          actualSha256: sha256(actual),
          expectedSha256: sha256(expected),
        }));
      }
    }
  }
  let diskManifest = null;
  const manifestBuffer = inspected.buffers.get(MANIFEST_FILE);
  if (manifestBuffer) {
    try {
      diskManifest = JSON.parse(manifestBuffer.toString('utf8'));
      assertSame(
        mismatches,
        'manifest-schema-mismatch',
        diskManifest.schema,
        RF_W043_MANIFEST_SCHEMA,
      );
      assertSame(
        mismatches,
        'manifest-exact-set-mismatch',
        diskManifest.exactFileSet,
        expectedArtifactSet(),
      );
      assertSame(
        mismatches,
        'manifest-self-exclusion-mismatch',
        diskManifest.files?.some((entry) => entry.path === MANIFEST_FILE),
        false,
      );
      for (const record of diskManifest.files ?? []) {
        const content = inspected.buffers.get(record.path);
        if (!content) {
          mismatches.push(mismatch('manifest-listed-file-missing', {
            path: record.path,
          }));
          continue;
        }
        assertSame(
          mismatches,
          'manifest-listed-file-bytes-mismatch',
          content.length,
          record.bytes,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-sha256-mismatch',
          sha256(content),
          record.sha256,
          { path: record.path },
        );
        assertSame(
          mismatches,
          'manifest-listed-file-lines-mismatch',
          countLines(content),
          record.lines,
          { path: record.path },
        );
      }
    } catch (error) {
      mismatches.push(mismatch('manifest-invalid-json', {
        message: error?.message ?? String(error),
      }));
    }
  }
  return {
    status: mismatches.length === 0 ? 'verified' : 'failed',
    mismatches,
    inspected,
    bundle,
    manifest: diskManifest,
  };
}

export function writeRfW043Artifacts(
  directory = RF_W043_OUTPUT_DIRECTORY,
  { bundle = createRfW043Bundle() } = {},
) {
  const before = inspectRfW043OutputDirectory(directory, {
    allowMissing: true,
  });
  const blocking = before.mismatches.filter(
    (entry) => entry.code !== 'exact-file-set-mismatch',
  );
  if (blocking.length > 0) throw new Error(JSON.stringify(blocking));
  const unexpected = before.entries.filter(
    (entry) => !RF_W043_VERIFIER_ARTIFACT_NAMES.includes(entry),
  );
  if (unexpected.length > 0) {
    throw new Error(`输出目录包含未知条目：${unexpected.join(', ')}`);
  }
  if (!before.exists) fs.mkdirSync(directory, { recursive: true });
  for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
    const buffer = bundle.files.get(name);
    if (!buffer) throw new Error(`bundle missing ${name}`);
    fs.writeFileSync(path.join(directory, name), buffer);
  }
  const readback = verifyRfW043OutputDirectory(directory, { bundle });
  if (readback.status !== 'verified') {
    throw new Error(JSON.stringify(readback.mismatches));
  }
  return readback;
}

export function parseRfW043VerifierArgs(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/verify-rf-w043-zone-announcement.mjs [--verify|--help]',
    '',
    '  --verify  只读复算 RF-W043 原表/状态机/会话合同，并校验 4 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify；缺失、额外、目录/普通文件、链接或篡改均 fail-closed。',
    '',
  ].join('\n');
}

export function runRfW043VerifierCli(
  argv = process.argv.slice(2),
  directory = RF_W043_OUTPUT_DIRECTORY,
  { bundle: injectedBundle = null } = {},
) {
  let options;
  try {
    options = parseRfW043VerifierArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  try {
    const bundle = injectedBundle ?? createRfW043Bundle();
    const second = injectedBundle
      ? createRfW043Bundle({
          sourceOverrides: new Map(bundle.sourceBuffers),
        })
      : createRfW043Bundle();
    const mismatches = [];
    for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
      if (!bundle.files.get(name)?.equals(second.files.get(name))) {
        mismatches.push(mismatch('deterministic-double-build-mismatch', {
          name,
        }));
      }
    }
    const readback = verifyRfW043OutputDirectory(directory, { bundle });
    mismatches.push(...readback.mismatches);
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: [
          '[verify-rf-w043-zone-announcement] verify-failed',
          `mismatches=${mismatches.length}`,
          `codes=${[...new Set(mismatches.map((entry) => entry.code))].join(',')}`,
          JSON.stringify(mismatches),
          '',
        ].join('\n'),
      };
    }
    const manifestBuffer = readback.inspected.buffers.get(MANIFEST_FILE);
    const summary = bundle.manifest.summary;
    return {
      exitCode: 0,
      stdout: [
        '[verify-rf-w043-zone-announcement] readback-match',
        `exactFiles=${RF_W043_VERIFIER_ARTIFACT_NAMES.length}`,
        'mismatches=0',
        `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
        `locations=${summary.locationRecordCount},zones=${summary.zoneRecordCount},bit0=${summary.bit0ZoneCount},whitelist=${summary.directNameWhitelistCount}`,
        `residuals=${summary.residualCount}`,
        `location.sha256=${summary.locationSha256}`,
        `zones.sha256=${summary.zonesSha256}`,
        `manifest.sha256=${sha256(manifestBuffer)}`,
        '',
      ].join('\n'),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[verify-rf-w043-zone-announcement] verify-error',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW043VerifierCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
