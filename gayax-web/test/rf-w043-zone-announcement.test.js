import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W043_HISTORICAL_BROWSER_WITNESS_PINS,
  RF_W043_HISTORICAL_SOURCE_PINS,
  RF_W043_MANIFEST_SCHEMA,
  RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
  RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
  RF_W043_SOURCE_FIXTURE_DIRECTORY,
  RF_W043_SOURCE_FIXTURE_EXPECTED_FILES,
  RF_W043_SOURCE_FIXTURE_IDENTIFIER,
  RF_W043_SOURCE_FIXTURE_INDEX_PATH,
  RF_W043_SOURCE_FIXTURE_INDEX_PIN,
  RF_W043_SOURCE_FIXTURE_SCHEMA,
  RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
  RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
  RF_W043_VERIFIER_ARTIFACT_NAMES,
  createRfW043Bundle,
  getRfW043HistoricalAuthority,
  getRfW043HistoricalFixture,
  getRfW043HistoricalModules,
  inspectRfW043BrowserWriteGuard,
  inspectRfW043SourceDrift,
  inspectRfW043Supersession,
  loadRfW043HistoricalFixture,
  parseRfW043VerifierArgs,
  runRfW043VerifierCli,
  verifyRfW043HistoricalBrowserWitness,
  verifyRfW043OutputDirectory,
  writeRfW043Artifacts,
} from '../scripts/verify-rf-w043-zone-announcement.mjs';
import {
  RF_W043_QA_SCHEMA,
  parseRfW043QaArgs,
  runRfW043LiveAudit,
  runRfW043QaCli,
} from '../scripts/qa-rf-w043-zone-announcement.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');
const sourceFixturePath = path.resolve(
  repoRoot,
  RF_W043_SOURCE_FIXTURE_DIRECTORY,
);
const historicalFixture = getRfW043HistoricalFixture();
const historicalModules = getRfW043HistoricalModules();
const {
  RF_W043_ASSERTION_NAMES,
  RF_W043_BIT0_ZONE_IDS,
  RF_W043_DIRECT_NAME_WHITELIST,
  RF_W043_LOCATION_SOURCE,
  RF_W043_ZONE_SOURCE,
  createZoneAnnouncementAuthority,
  createZoneAnnouncementState,
  resolveClassicLocation,
  resolveZoneRefresh,
} = historicalModules.contract;
const temporaryRoots = [];

after(() => {
  for (const temporaryRoot of temporaryRoots) {
    const resolvedRoot = path.resolve(temporaryRoot);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w043-test-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory(prefix = 'cli') {
  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w043-test-${prefix}-`),
  );
  temporaryRoots.push(temporaryRoot);
  return temporaryRoot;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function copyHistoricalFixture(prefix = 'fixture-copy') {
  const destination = path.join(
    makeTempDirectory(prefix),
    'fixture',
  );
  fs.cpSync(sourceFixturePath, destination, { recursive: true });
  return destination;
}

function makeCurrentSourceTree(prefix = 'current') {
  const currentRoot = makeTempDirectory(prefix);
  fs.cpSync(
    path.join(sourceFixturePath, 'source'),
    currentRoot,
    { recursive: true },
  );
  return currentRoot;
}

function hashPathTree(root) {
  const entries = [];
  const walk = (directory, relativeDirectory) => {
    for (const entry of fs.readdirSync(directory, {
      withFileTypes: true,
    }).sort((left, right) => left.name.localeCompare(right.name))) {
      const absolutePath = path.join(directory, entry.name);
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${entry.name}`
        : entry.name;
      const stat = fs.lstatSync(absolutePath);
      if (stat.isSymbolicLink()) {
        entries.push({
          path: relativePath,
          kind: 'symlink',
          target: fs.readlinkSync(absolutePath),
        });
      } else if (stat.isDirectory()) {
        entries.push({ path: relativePath, kind: 'directory' });
        walk(absolutePath, relativePath);
      } else {
        const buffer = fs.readFileSync(absolutePath);
        entries.push({
          path: relativePath,
          kind: 'file',
          bytes: buffer.length,
          sha256: sha256(buffer),
        });
      }
    }
  };
  walk(root, '');
  return entries;
}

function artifactFingerprint(bundle) {
  return Object.fromEntries(
    RF_W043_VERIFIER_ARTIFACT_NAMES.map((name) => [
      name,
      sha256(bundle.files.get(name)),
    ]),
  );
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

test('RF-W043 真实 location/zones 来源、计数、bit0 与七 ID 白名单闭合', () => {
  const locationBytes = historicalFixture.sourceBuffersByLogicalPath.get(
    'gayax-web/imports/gayax-client/lang/936/location.txt',
  );
  const zonesBytes = historicalFixture.sourceBuffersByLogicalPath.get(
    'gayax-web/imports/gayax-client/lang/936/zones.txt',
  );

  assert.equal(locationBytes.length, RF_W043_LOCATION_SOURCE.bytes);
  assert.equal(sha256(locationBytes), RF_W043_LOCATION_SOURCE.sha256);
  assert.equal(zonesBytes.length, RF_W043_ZONE_SOURCE.bytes);
  assert.equal(sha256(zonesBytes), RF_W043_ZONE_SOURCE.sha256);

  const authority = getRfW043HistoricalAuthority('199');
  assert.equal(authority.source.locationSha256, RF_W043_LOCATION_SOURCE.sha256);
  assert.equal(authority.source.zonesSha256, RF_W043_ZONE_SOURCE.sha256);
  assert.equal(authority.source.acp, 936);
  assert.equal(authority.locationRecords.length, 47);
  assert.equal(new Set(authority.locationRecords.map((r) => r.id)).size, 47);
  assert.deepEqual(
    [...new Set(authority.locationRecords.map((r) => r.radius))].sort((a, b) => a - b),
    [0, 200],
  );
  assert.equal(authority.zones.length, 49);
  assert.deepEqual(
    authority.zones.filter((zone) => (zone.runtimeFlags & 1) !== 0)
      .map((zone) => zone.id),
    RF_W043_BIT0_ZONE_IDS,
  );
  assert.deepEqual(
    RF_W043_BIT0_ZONE_IDS.filter((zoneId) => (
      RF_W043_DIRECT_NAME_WHITELIST.includes(zoneId)
    )),
    RF_W043_DIRECT_NAME_WHITELIST,
  );
  const zone321 = authority.zones.find((zone) => zone.id === 321);
  assert.equal(zone321.name, '水牢');
  assert.equal(zone321.type, 3);
  assert.equal(zone321.runtimeFlags, 5);
  assert.equal(zone321.runtimeFlags & 1, 1);
  assert.equal(zone321.runtimeFlags & 2, 0);
  assert.deepEqual(authority.currentZone.serverBounds, {
    minX: -10000,
    minY: 30000,
    maxX: 0,
    maxY: 50000,
    width: 10000,
    height: 20000,
  });
});

test('RF-W043 三村出生点按现代本地坐标映射命中 location 半径', () => {
  const expectations = [
    { zoneId: '199', name: '图本萨', x: 1038, y: 13035.6015625, id: 1101 },
    { zoneId: '299', name: '维奥瓦', x: 18611.5, y: 8133.400390625, id: 1201 },
    { zoneId: '399', name: '兰蒂', x: 3830, y: 1375, id: 1301 },
  ];
  for (const expected of expectations) {
    const authority = getRfW043HistoricalAuthority(expected.zoneId);
    const result = resolveZoneRefresh(
      createZoneAnnouncementState(),
      authority,
      {
        zoneId: expected.zoneId,
        x: expected.x,
        y: expected.y,
        acp: 936,
      },
    );
    assert.equal(result.branch, 'location-resolver');
    assert.equal(result.name, expected.name);
    assert.equal(result.text, `进入${expected.name}地区。`);
    assert.equal(result.shouldAnnounce, true);
    assert.equal(result.changed, true);
    assert.equal(result.nearestRecordId, expected.id);
    assert.equal(result.flag, true);
    assert.ok(result.nearestDistance < result.nearestRadius);
  }
});

test('RF-W043 最近点严格半径、等距保前与 ACP 名称选择', () => {
  const bounds = { minX: -100000, minY: 0, width: 200000, height: 10000 };
  const tieAuthority = syntheticAuthority({
    bounds,
    currentZoneId: 100,
    zones: [{ id: 100, name: 'Fallback', runtimeFlags: 0, xMin: 0, yMin: 0, width: 1, height: 1 }],
    locations: [
      { id: 1, cnName: '第一地点', enName: 'First Place', x: 0, y: 0, radius: 200 },
      { id: 2, cnName: '第二地点', enName: 'Second Place', x: 200, y: 0, radius: 200 },
    ],
  });
  const midpoint = localFromClassicWorld(10000, 0, bounds);
  const tie = resolveClassicLocation(
    createZoneAnnouncementState(),
    tieAuthority,
    { x: midpoint.x, y: midpoint.y, acp: 936 },
  );
  assert.equal(tie.nearestRecordId, 1);
  assert.equal(tie.name, '第一地点');
  assert.equal(tie.nearestDistance, 10000);

  const english = resolveClassicLocation(
    createZoneAnnouncementState(),
    tieAuthority,
    { x: midpoint.x, y: midpoint.y, acp: 1252 },
  );
  assert.equal(english.name, 'First Place');

  const strictAuthority = syntheticAuthority({
    bounds,
    currentZoneId: 100,
    zones: [{ id: 100, name: 'Boundary Zone', runtimeFlags: 0, xMin: 0, yMin: 0, width: 1, height: 1 }],
    locations: [
      { id: 7, cnName: '界内地点', x: 0, y: 0, radius: 200 },
    ],
  });
  const insidePoint = localFromClassicWorld(-19999, 0, bounds);
  const inside = resolveClassicLocation(
    createZoneAnnouncementState(),
    strictAuthority,
    { x: insidePoint.x, y: insidePoint.y },
  );
  assert.equal(inside.name, '界内地点');
  assert.equal(inside.nearestDistance, 19999);
  assert.equal(inside.insideRadius, true);
  assert.equal(inside.flag, true);

  const boundaryPoint = localFromClassicWorld(-20000, 0, bounds);
  const boundary = resolveClassicLocation(
    createZoneAnnouncementState(),
    strictAuthority,
    { x: boundaryPoint.x, y: boundaryPoint.y },
  );
  assert.equal(boundary.nearestDistance, 20000);
  assert.equal(boundary.insideRadius, false);
  assert.equal(boundary.name, 'Boundary Zone');
  assert.equal(boundary.flag, false);
  assert.equal(boundary.fallback.used, true);
});

test('RF-W043 五步真实序列保持半径 flag、离开回退与重新进入语义', () => {
  const bounds = { minX: -10000, minY: 30000, width: 10000, height: 20000 };
  const authority = syntheticAuthority({
    bounds,
    currentZoneId: 998,
    zones: [{ id: 998, name: 'Fallback A', runtimeFlags: 0, xMin: 0, yMin: 0, width: 1, height: 1 }],
    locations: [
      { id: 1101, cnName: '图本萨', enName: 'trupenza', x: -1830, y: 8620, radius: 200 },
      { id: 1102, cnName: '哈尔克', enName: 'hark', x: -1180, y: 8830, radius: 200 },
    ],
  });
  let state = createZoneAnnouncementState();
  const steps = [
    {
      point: [-183000, 862000],
      name: '图本萨',
      changed: true,
      flag: true,
      event: 'radius-name-change',
    },
    {
      point: [-183000, 862000],
      name: '图本萨',
      changed: false,
      flag: true,
      event: 'radius-cached',
    },
    {
      point: [-163000, 862000],
      name: 'Fallback A',
      changed: true,
      flag: false,
      event: 'zone-fallback-name-change',
    },
    {
      point: [-163000, 862000],
      name: 'Fallback A',
      changed: false,
      flag: false,
      event: 'zone-fallback-cached',
    },
    {
      point: [-183000, 862000],
      name: '图本萨',
      changed: true,
      flag: true,
      event: 'radius-name-change',
    },
  ];
  for (const step of steps) {
    const point = localFromClassicWorld(step.point[0], step.point[1], bounds);
    const result = resolveClassicLocation(state, authority, {
      x: point.x,
      y: point.y,
      acp: 936,
    });
    state = result.state;
    assert.equal(result.name, step.name);
    assert.equal(result.changed, step.changed);
    assert.equal(result.flag, step.flag);
    assert.equal(result.event, step.event);
  }
});

test('RF-W043 zone 回退半开矩形、bit1 门、id=0 与无命中规则', () => {
  const baseBounds = { minX: -100000, minY: -100000, width: 200000, height: 200000 };
  const zones = [
    { id: 300, name: 'No Bit One', runtimeFlags: 4, xMin: 1000, yMin: 1000, width: 20, height: 20 },
    { id: 100, name: 'Alpha Zone', runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10 },
    { id: 200, name: 'Beta Zone', runtimeFlags: 2, xMin: 1010, yMin: 1000, width: 10, height: 10 },
    { id: 400, name: 'Beta Zone', runtimeFlags: 2, xMin: 1000, yMin: 1010, width: 10, height: 10 },
    { id: 0, name: 'Zero Row', runtimeFlags: 2, xMin: 0, yMin: 0, width: 1, height: 1 },
  ];
  const authorityFor = (id) => syntheticAuthority({
    bounds: baseBounds,
    currentZoneId: id,
    zones,
    locations: [{ id: 1, cnName: 'Far Place', x: 9000, y: 9000, radius: 0 }],
  });
  const resolvePoint = (zoneId, worldX, worldY) => {
    const bounds = baseBounds;
    const local = localFromClassicWorld(worldX, worldY, bounds);
    return resolveClassicLocation(
      createZoneAnnouncementState(),
      authorityFor(zoneId),
      { x: local.x, y: local.y },
    );
  };

  const lowerBound = resolvePoint(100, 0, 0);
  assert.equal(lowerBound.name, 'Alpha Zone');
  assert.equal(lowerBound.fallback.zoneX, 1000);
  assert.equal(lowerBound.fallback.zoneY, 1000);
  assert.equal(lowerBound.fallback.matchedZoneId, 100);

  const upperBound = resolvePoint(100, 100000, 0);
  assert.equal(upperBound.name, 'Beta Zone');
  assert.equal(upperBound.fallback.zoneX, 1010);
  assert.equal(upperBound.fallback.matchedZoneId, 200);

  const negative = resolvePoint(100, -1, -1);
  assert.equal(negative.fallback.zoneX, 999);
  assert.equal(negative.fallback.zoneY, 999);
  assert.equal(negative.name, 'Alpha Zone');

  const yUpper = resolvePoint(100, 0, 100000);
  assert.equal(yUpper.fallback.zoneY, 1010);
  assert.equal(yUpper.name, 'Beta Zone');

  const bitOneRequired = resolvePoint(100, 100000, 100000);
  assert.equal(bitOneRequired.fallback.matchedRecordIndex, null);
  assert.equal(bitOneRequired.name, 'Alpha Zone');

  const currentNoBitOne = resolvePoint(300, 0, 0);
  assert.equal(currentNoBitOne.fallback.scanned, false);
  assert.equal(currentNoBitOne.name, 'No Bit One');

  const idZero = resolveClassicLocation(
    createZoneAnnouncementState(),
    createZoneAnnouncementAuthority({
      locationRecords: [{ order: 0, id: 1, cnName: 'Far', enName: 'Far', x: 9000, y: 9000, third: 0, radius: 0 }],
      zones: [
        { order: 0, id: 0, name: 'Zero Row', type: 2, runtimeFlags: 2, xMin: 0, yMin: 0, width: 1, height: 1, xMaxExclusive: 1, yMaxExclusive: 1 },
        { order: 1, id: 100, name: 'Alpha Zone', type: 2, runtimeFlags: 2, xMin: 1000, yMin: 1000, width: 10, height: 10, xMaxExclusive: 1010, yMaxExclusive: 1010 },
      ],
      currentZoneId: 100,
      currentZoneBounds: baseBounds,
      source: { locationSha256: 'synthetic', zonesSha256: 'synthetic', locationBytes: 0, zonesBytes: 0, acp: 936 },
    }),
    localFromClassicWorld(-10_000_000, -10_000_000, baseBounds),
  );
  assert.equal(idZero.fallback.matchedZoneId, 0);
  assert.equal(idZero.name, 'Alpha Zone');
});

test('RF-W043 bit0=1 七白名单直接刷新且 321 抑制 0x1a 播报', () => {
  const bounds = { minX: 0, minY: 0, width: 5000, height: 5000 };
  const zone321Authority = syntheticAuthority({
    bounds,
    currentZoneId: 321,
    zones: [
      { id: 321, name: '水牢', runtimeFlags: 5, xMin: 1000, yMin: 1000, width: 0, height: 0 },
      { id: 107, name: '黑暗悬崖', runtimeFlags: 1, xMin: 1000, yMin: 1000, width: 0, height: 0 },
    ],
    locations: [{ id: 1, cnName: '不该命中', x: 1, y: 1, radius: 200 }],
  });
  const waterDome = resolveZoneRefresh(
    createZoneAnnouncementState(),
    zone321Authority,
    { zoneId: '321', x: 4611.5, y: 1814.301, acp: 936 },
  );
  assert.equal(waterDome.branch, 'zone-direct-name');
  assert.equal(waterDome.name, '水牢');
  assert.equal(waterDome.directNameRefresh, true);
  assert.equal(waterDome.changed, true);
  assert.equal(waterDome.shouldAnnounce, false);
  assert.equal(waterDome.text, null);
  assert.equal(waterDome.state.cachedName, '水牢');
  assert.equal(waterDome.state.radiusFlag, false);

  const darkCliff = resolveZoneRefresh(
    createZoneAnnouncementState(),
    syntheticAuthority({
      bounds,
      currentZoneId: 107,
      zones: [{ id: 107, name: '黑暗悬崖', runtimeFlags: 1, xMin: 1000, yMin: 1000, width: 0, height: 0 }],
      locations: [{ id: 1, cnName: '不该命中', x: 1, y: 1, radius: 200 }],
    }),
    { zoneId: '107', x: 100, y: 100, acp: 936 },
  );
  assert.equal(darkCliff.branch, 'zone-direct-name-unlisted');
  assert.equal(darkCliff.directNameRefresh, false);
  assert.equal(darkCliff.shouldAnnounce, false);
  assert.equal(darkCliff.text, null);
  assert.equal(darkCliff.state.cachedName, null);
});

test('RF-W043 同指针离开后回退与再次入半径保持原版 flag 清除语义', () => {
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
  const centerResult = resolveClassicLocation(
    createZoneAnnouncementState(),
    authority,
    { x: center.x, y: center.y, acp: 936 },
  );
  assert.equal(centerResult.changed, true);
  assert.equal(centerResult.flag, true);

  const boundaryResult = resolveClassicLocation(
    centerResult.state,
    authority,
    { x: boundary.x, y: boundary.y, acp: 936 },
  );
  assert.equal(boundaryResult.changed, false);
  assert.equal(boundaryResult.flag, false);
  assert.equal(boundaryResult.event, 'zone-fallback-cached');

  const reentry = resolveClassicLocation(
    boundaryResult.state,
    authority,
    { x: center.x, y: center.y, acp: 936 },
  );
  assert.equal(reentry.changed, false);
  assert.equal(reentry.flag, false);
  assert.equal(reentry.source, 'radius-same-pointer-flag-clear-zone-cached');
  assert.equal(reentry.event, 'radius-flag-clear-zone-cached');
});

test('RF-W043 历史 session authority 与冻结 realtime 接线保持可序列化', () => {
  const realtimeSource = historicalFixture.sourceBuffersByLogicalPath
    .get('gayax-web/src/realtime.js')
    .toString('utf8');
  const authoritySource = historicalFixture.sourceBuffersByLogicalPath
    .get('gayax-web/src/zone-announcement-authority.js')
    .toString('utf8');
  assert.match(
    realtimeSource,
    /zoneAnnouncementAuthority:\s*getZoneAnnouncementAuthority\(runtime\.world\.id\)/,
  );
  assert.match(
    realtimeSource,
    /from '\.\/zone-announcement-authority\.js';/,
  );
  assert.match(
    authoritySource,
    /export function getZoneAnnouncementAuthority\(zoneId\)/,
  );
  const authority = getRfW043HistoricalAuthority('199');
  assert.equal(
    authority.schema,
    'gayax-rf-w043-zone-announcement-authority-v1',
  );
  assert.equal(authority.locationRecords.length, 47);
  assert.equal(authority.zones.length, 49);
  assert.equal(authority.currentZone.id, 199);
  assert.deepEqual(
    JSON.parse(JSON.stringify(authority)),
    authority,
  );
  const result = resolveZoneRefresh(
    createZoneAnnouncementState(),
    authority,
    { zoneId: '199', x: 1038, y: 13035.6 },
  );
  assert.equal(result.name, '图本萨');
  assert.equal(result.shouldAnnounce, true);
});

test('RF-W043 verifier 18 项断言、4 文件 exact-set 与篡改 fail-closed', () => {
  const first = createRfW043Bundle();
  const second = createRfW043Bundle();
  assert.equal(
    first.manifest.summary.assertionsPassed,
    RF_W043_ASSERTION_NAMES.length,
  );
  assert.equal(first.manifest.summary.assertionsTotal, 18);
  for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
    assert.ok(first.files.get(name).equals(second.files.get(name)));
  }
  assert.deepEqual(
    first.manifest.exactFileSet,
    [...RF_W043_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  assert.equal(
    first.manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );

  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w043-test-'),
  );
  try {
    const outputDirectory = path.join(temporaryRoot, 'out');
    const written = writeRfW043Artifacts(outputDirectory, { bundle: first });
    assert.equal(written.status, 'verified');
    const verified = verifyRfW043OutputDirectory(outputDirectory, {
      bundle: first,
    });
    assert.equal(verified.status, 'verified');
    assert.equal(verified.mismatches.length, 0);

    fs.writeFileSync(
      path.join(outputDirectory, 'report.md'),
      Buffer.concat([
        fs.readFileSync(path.join(outputDirectory, 'report.md')),
        Buffer.from('tampered\n'),
      ]),
    );
    const tampered = verifyRfW043OutputDirectory(outputDirectory, {
      bundle: first,
    });
    assert.equal(tampered.status, 'failed');
    assert.ok(tampered.mismatches.some((entry) => (
      entry.code === 'artifact-byte-mismatch'
      && entry.name === 'report.md'
    )));

    fs.writeFileSync(path.join(outputDirectory, 'extra.txt'), 'extra\n');
    const extra = verifyRfW043OutputDirectory(outputDirectory, {
      bundle: first,
    });
    assert.equal(extra.status, 'failed');
    assert.ok(extra.mismatches.some((entry) => (
      entry.code === 'exact-file-set-mismatch'
    )));
  } finally {
    const resolvedRoot = path.resolve(temporaryRoot);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w043-test-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

test('RF-W043B 不可变 20 文件 fixture：index、12 源与 7 浏览器见证 pins', () => {
  const fixture = loadRfW043HistoricalFixture();
  assert.equal(fixture.schema, RF_W043_SOURCE_FIXTURE_SCHEMA);
  assert.equal(
    fixture.fixtureIdentifier,
    RF_W043_SOURCE_FIXTURE_IDENTIFIER,
  );
  assert.deepEqual(
    fixture.exactFileSet,
    [...RF_W043_SOURCE_FIXTURE_EXPECTED_FILES],
  );
  assert.equal(fixture.exactFileSet.length, 20);
  assert.equal(
    fixture.exactFileSet.filter((entry) => entry.startsWith('source/'))
      .length,
    12,
  );
  assert.equal(
    fixture.exactFileSet.filter(
      (entry) => entry.startsWith('browser-witness/'),
    ).length,
    7,
  );
  assert.deepEqual(
    {
      bytes: fixture.indexIdentity.bytes,
      lines: fixture.indexIdentity.lines,
      sha256: fixture.indexIdentity.sha256,
    },
    RF_W043_SOURCE_FIXTURE_INDEX_PIN,
  );
  assert.deepEqual(RF_W043_SOURCE_FIXTURE_INDEX_PIN, {
    bytes: 17_275,
    lines: 513,
    sha256:
      '1ebe3f369734891020cee1a53e4bd551f3c61d503f2ad9a3a4146eb3f78525a1',
  });
  assert.equal(
    fixture.indexIdentity.path,
    'snapshot-index.json',
  );
  assert.equal(
    fixture.index.schema,
    RF_W043_SOURCE_FIXTURE_SCHEMA,
  );
  assert.deepEqual(
    fixture.index,
    JSON.parse(
      fs.readFileSync(
        path.resolve(repoRoot, RF_W043_SOURCE_FIXTURE_INDEX_PATH),
        'utf8',
      ),
    ),
  );
  assert.equal(fixture.sourceRows.length, 12);
  assert.equal(
    fixture.sourceRows.reduce(
      (total, entry) => total + entry.bytes,
      0,
    ),
    RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES,
  );
  assert.equal(RF_W043_SOURCE_FIXTURE_TOTAL_SOURCE_BYTES, 590_325);
  assert.equal(
    fixture.index.aggregateSourceManifestSha256,
    RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
  );
  assert.equal(
    RF_W043_SOURCE_FIXTURE_AGGREGATE_SOURCE_MANIFEST_SHA256,
    '0f1d4f46d286792a6be1947a96f16a612e012c307ab9b2d687c89480ae22466f',
  );
  assert.equal(fixture.browserWitnesses.length, 7);
  assert.equal(
    fixture.browserWitnesses.reduce(
      (total, entry) => total + entry.bytes,
      0,
    ),
    RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
  );
  assert.equal(
    RF_W043_SOURCE_FIXTURE_TOTAL_BROWSER_WITNESS_BYTES,
    4_387_496,
  );
  assert.equal(
    fixture.index.aggregateBrowserWitnessManifestSha256,
    RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
  );
  assert.equal(
    RF_W043_SOURCE_FIXTURE_AGGREGATE_BROWSER_WITNESS_MANIFEST_SHA256,
    '06951a3423553cc842786f9deda32f2e00532120a8cb5f1142d4871d53780e23',
  );
  assert.deepEqual(fixture.index.sources, fixture.sourceRows);
  assert.deepEqual(
    fixture.index.browserWitnesses,
    fixture.browserWitnesses,
  );
  assert.equal(
    fixture.index.historicalFacts.fixedTimestamp
      ?? fixture.index.fixedTimestamp,
    '2026-12-19T00:00:00.000Z',
  );
  assert.equal(
    fixture.index.selfExcludedFromFiles,
    'snapshot-index.json',
  );
  assert.equal(
    fixture.index.exactFileSet.includes('snapshot-index.json'),
    true,
  );
  assert.equal(
    fixture.index.sources.some(
      (entry) => entry.fixturePath === 'snapshot-index.json',
    ),
    false,
  );
  assert.equal(
    fixture.sourceRows.reduce(
      (total, entry) => total + entry.anchors.length,
      0,
    ),
    39,
  );

  for (const pin of RF_W043_HISTORICAL_SOURCE_PINS) {
    const row = fixture.sourceRows.find(
      (entry) => entry.key === pin.key,
    );
    assert.ok(row, pin.key);
    assert.equal(row.logicalPath, pin.logicalPath);
    assert.equal(row.fixturePath, pin.fixturePath);
    assert.equal(row.bytes, pin.bytes);
    assert.equal(row.lines, pin.lines);
    assert.equal(row.sha256, pin.sha256);
    const buffer = fixture.sourceBuffersByLogicalPath.get(
      pin.logicalPath,
    );
    assert.ok(buffer);
    assert.equal(buffer.length, pin.bytes);
    assert.equal(sha256(buffer), pin.sha256);
    assert.equal(
      row.anchors.every(
        (entry) => entry.occurrences >= 1 && entry.firstLine >= 1,
      ),
      true,
    );
  }

  for (const pin of RF_W043_HISTORICAL_BROWSER_WITNESS_PINS) {
    const row = fixture.browserWitnesses.find(
      (entry) => entry.key === pin.key,
    );
    assert.ok(row, pin.key);
    assert.equal(row.logicalOutputPath, pin.logicalOutputPath);
    assert.equal(row.fixturePath, pin.fixturePath);
    assert.equal(row.bytes, pin.bytes);
    assert.equal(row.lines, pin.lines);
    assert.equal(row.sha256, pin.sha256);
    const buffer = fixture.browserWitnessBuffersByKey.get(pin.key);
    assert.ok(buffer);
    assert.equal(buffer.length, pin.bytes);
    assert.equal(sha256(buffer), pin.sha256);
  }

  assert.equal(fixture.browserWitness.status, 'verified');
  assert.equal(fixture.browserWitness.assertionsPassed, 10);
  assert.equal(fixture.browserWitness.assertionsTotal, 10);
  assert.equal(fixture.browserWitness.screenshotCount, 4);
  assert.equal(fixture.browserWitness.diagnosticsClean, true);
  assert.equal(fixture.browserWitness.websocketMessageCount, 5);
  assert.deepEqual(
    fixture.browserWitness.starterZoneIds,
    ['199', '299', '399'],
  );
  assert.equal(
    fixture.browserWitness.scenarioFacts.zone399Travel.toast,
    '已传送至 日出之国',
  );
  assert.deepEqual(
    fixture.browserWitness.scenarioFacts.zone321Travel,
    {
      fromZoneId: '399',
      toZoneId: '321',
      placeName: '水牢',
      branch: 'zone-direct-name',
      changed: true,
      suppressed: true,
      announcement: null,
      toast: '已传送至 水牢',
    },
  );
  assert.deepEqual(fixture.browserWitness.residualIds, [
    'RF-W043-R01/R02',
    'RF-W043-R03',
    'location-movement-live-boundary',
  ]);

  const historical = verifyRfW043HistoricalBrowserWitness();
  assert.equal(historical.status, 'verified');
  assert.deepEqual(historical.mismatches, []);
  assert.equal(historical.witness.manifest.summary.assertionsPassed, 10);
  assert.equal(
    historical.witness.report.steps.scenarios.zone321Travel
      .expected.suppressed,
    true,
  );
  assert.equal(
    historical.sourceObservation
      .currentWorkingTreeUsedForHistoricalReadback,
    false,
  );
  assert.equal(
    historical.sourceObservation
      .currentWorkingTreeParticipatesInHistoricalExitCode,
    false,
  );

  const cleanBundle = createRfW043Bundle();
  assert.equal(cleanBundle.manifest.summary.assertionsPassed, 18);
  assert.equal(cleanBundle.manifest.summary.assertionsTotal, 18);
  assert.equal(
    cleanBundle.sourceBuffers
      .get('gayax-web/public/game-app.js')
      .equals(
        fixture.sourceBuffersByLogicalPath.get(
          'gayax-web/public/game-app.js',
        ),
      ),
    true,
  );
});

test('RF-W043B fixture 缺失、额外、篡改与链接均 fail-closed', async () => {
  const rejectFixture = (fixtureRoot, pattern) => {
    assert.throws(
      () => loadRfW043HistoricalFixture({
        sourceFixtureRoot: fixtureRoot,
      }),
      pattern,
    );
  };

  const missing = copyHistoricalFixture('fixture-missing');
  fs.rmSync(
    path.join(
      missing,
      'source',
      'gayax-web',
      'public',
      'rf-w043-zone-announcement-contract.js',
    ),
  );
  rejectFixture(
    missing,
    /source-fixture-exact-file-set-mismatch/,
  );

  const extraFile = copyHistoricalFixture('fixture-extra-file');
  fs.writeFileSync(path.join(extraFile, 'extra.txt'), 'extra\n');
  rejectFixture(extraFile, /source-fixture-extra-file/);

  const extraDirectory = copyHistoricalFixture(
    'fixture-extra-directory',
  );
  fs.mkdirSync(path.join(extraDirectory, 'extra-directory'));
  rejectFixture(
    extraDirectory,
    /source-fixture-extra-directory/,
  );

  const tamperedSource = copyHistoricalFixture(
    'fixture-tampered-source',
  );
  fs.appendFileSync(
    path.join(
      tamperedSource,
      'source',
      'gayax-web',
      'public',
      'game-app.js',
    ),
    '\n// forged W043 historical source\n',
  );
  rejectFixture(
    tamperedSource,
    /source-fixture-source-identity-mismatch/,
  );

  const tamperedWitness = copyHistoricalFixture(
    'fixture-tampered-witness',
  );
  fs.appendFileSync(
    path.join(
      tamperedWitness,
      'browser-witness',
      'rf-w043-zone-321-suppressed.png',
    ),
    Buffer.from([0x00]),
  );
  rejectFixture(
    tamperedWitness,
    /source-fixture-browser-witness-identity-mismatch/,
  );

  const tamperedIndex = copyHistoricalFixture(
    'fixture-tampered-index',
  );
  fs.appendFileSync(
    path.join(tamperedIndex, 'snapshot-index.json'),
    '\n',
  );
  rejectFixture(
    tamperedIndex,
    /source-fixture-index-identity-mismatch/,
  );

  const fileReplacedByDirectory = copyHistoricalFixture(
    'fixture-file-as-directory',
  );
  const replacedFilePath = path.join(
    fileReplacedByDirectory,
    'source',
    'gayax-web',
    'public',
    'game-app.js',
  );
  fs.rmSync(replacedFilePath);
  fs.mkdirSync(replacedFilePath);
  rejectFixture(
    fileReplacedByDirectory,
    /source-fixture-extra-directory/,
  );

  const directoryReplacedByFile = copyHistoricalFixture(
    'fixture-directory-as-file',
  );
  const replacedDirectoryPath = path.join(
    directoryReplacedByFile,
    'source',
    'gayax-web',
    'public',
  );
  fs.rmSync(replacedDirectoryPath, { recursive: true });
  fs.writeFileSync(replacedDirectoryPath, 'not a directory\n');
  rejectFixture(
    directoryReplacedByFile,
    /source-fixture-extra-file/,
  );

  const rootAsFile = path.join(
    makeTempDirectory('fixture-root-file'),
    'fixture',
  );
  fs.writeFileSync(rootAsFile, 'not a directory\n');
  rejectFixture(rootAsFile, /source-fixture-root-not-directory/);

  const rootJunctionParent = makeTempDirectory('fixture-root-junction');
  const rootJunction = path.join(rootJunctionParent, 'fixture-link');
  try {
    fs.symlinkSync(sourceFixturePath, rootJunction, 'junction');
    rejectFixture(
      rootJunction,
      /source-fixture-root-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const nestedJunction = copyHistoricalFixture(
    'fixture-nested-junction',
  );
  const nestedTarget = path.join(
    path.dirname(nestedJunction),
    'relocated-public',
  );
  const nestedSource = path.join(
    nestedJunction,
    'source',
    'gayax-web',
    'public',
  );
  fs.renameSync(nestedSource, nestedTarget);
  try {
    fs.symlinkSync(nestedTarget, nestedSource, 'junction');
    rejectFixture(
      nestedJunction,
      /source-fixture-entry-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const leafSymlink = copyHistoricalFixture('fixture-leaf-symlink');
  const leafTarget = path.join(
    path.dirname(leafSymlink),
    'external-game-app.js',
  );
  const leafSource = path.join(
    leafSymlink,
    'source',
    'gayax-web',
    'public',
    'game-app.js',
  );
  fs.renameSync(leafSource, leafTarget);
  try {
    fs.symlinkSync(leafTarget, leafSource, 'file');
    rejectFixture(
      leafSymlink,
      /source-fixture-entry-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const cliRoot = makeTempDirectory('fixture-tampered-cli');
  const outDirectory = path.join(cliRoot, 'out');
  const verifier = runRfW043VerifierCli(
    ['--verify'],
    outDirectory,
    { sourceFixtureRoot: tamperedSource },
  );
  assert.equal(verifier.exitCode, 1);
  assert.match(
    verifier.stderr,
    /source-fixture-source-identity-mismatch/,
  );
  const qa = runRfW043QaCli(
    ['--json'],
    outDirectory,
    { sourceFixtureRoot: tamperedSource },
  );
  assert.equal(qa.exitCode, 1);
  assert.match(
    qa.stderr,
    /source-fixture-source-identity-mismatch/,
  );
  assert.equal(fs.existsSync(outDirectory), false);
});

test('RF-W043B 默认历史回读与当前 12 源漂移严格分层', () => {
  const fixtureBefore = hashPathTree(sourceFixturePath);
  const baselineBundle = createRfW043Bundle();
  const baselineFingerprint = artifactFingerprint(baselineBundle);

  const cleanCurrent = makeCurrentSourceTree('current-clean');
  const cleanDrift = inspectRfW043SourceDrift({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: cleanCurrent,
  });
  assert.equal(cleanDrift.status, 'no-drift');
  assert.equal(cleanDrift.driftDetected, false);
  assert.equal(cleanDrift.byteDrift.unchangedSourceCount, 12);
  assert.equal(cleanDrift.byteDrift.driftedSourceCount, 0);
  assert.equal(cleanDrift.byteDrift.missingSourceCount, 0);
  assert.equal(cleanDrift.anchorDrift.checkedCount, 39);
  assert.equal(cleanDrift.anchorDrift.driftCount, 0);
  assert.equal(cleanDrift.historicalReadback.status, 'verified');
  assert.equal(cleanDrift.historicalReadback.assertions, 18);
  assert.equal(
    cleanDrift.historicalReadback.currentWorkingTreeRead,
    false,
  );
  assert.equal(cleanDrift.historicalReadback.fixtureOnly, true);
  assert.equal(
    cleanDrift.historicalReadback.browserWitnessStatus,
    'verified',
  );
  assert.equal(
    cleanDrift.readonlyBoundary.currentProductModulesImported,
    false,
  );
  assert.equal(
    cleanDrift.readonlyBoundary
      .currentSourcesParticipateInHistoricalExitCode,
    false,
  );

  const driftedCurrent = makeCurrentSourceTree('current-drifted');
  fs.appendFileSync(
    path.join(
      driftedCurrent,
      'gayax-web',
      'public',
      'game-app.js',
    ),
    '\n// append-only W043 current drift\n',
  );
  const zonesPath = path.join(
    driftedCurrent,
    'gayax-web',
    'imports',
    'gayax-client',
    'lang',
    '936',
    'zones.txt',
  );
  fs.writeFileSync(
    zonesPath,
    Buffer.concat([
      Buffer.from('# prepended current drift\n', 'utf8'),
      fs.readFileSync(zonesPath),
    ]),
  );
  fs.rmSync(
    path.join(
      driftedCurrent,
      'gayax-web',
      'scripts',
      'qa-rf-w043-zone-announcement.mjs',
    ),
  );
  const contractPath = path.join(
    driftedCurrent,
    'gayax-web',
    'public',
    'rf-w043-zone-announcement-contract.js',
  );
  fs.rmSync(contractPath);
  fs.mkdirSync(contractPath);
  const drift = inspectRfW043SourceDrift({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: driftedCurrent,
  });
  assert.equal(drift.status, 'drift-detected');
  assert.equal(drift.driftDetected, true);
  assert.equal(drift.byteDrift.unchangedSourceCount, 8);
  assert.equal(drift.byteDrift.driftedSourceCount, 3);
  assert.equal(drift.byteDrift.missingSourceCount, 1);
  assert.equal(drift.anchorDrift.checkedCount, 39);
  assert.equal(drift.anchorDrift.exactCount, 28);
  assert.equal(drift.anchorDrift.driftCount, 11);
  const sourceByKey = new Map(
    drift.byteDrift.entries.map((entry) => [entry.key, entry]),
  );
  assert.equal(sourceByKey.get('gameApp').status, 'drifted');
  assert.equal(sourceByKey.get('gameApp').anchors.driftCount, 0);
  assert.equal(sourceByKey.get('zonesArchive').status, 'drifted');
  assert.equal(sourceByKey.get('zonesArchive').anchors.driftCount, 5);
  assert.equal(sourceByKey.get('qa').status, 'missing');
  assert.equal(sourceByKey.get('qa').actual, null);
  assert.equal(sourceByKey.get('contract').status, 'drifted');
  assert.equal(sourceByKey.get('contract').reason, 'non-regular');
  assert.equal(sourceByKey.get('contract').boundary, 'non-regular');
  for (const key of [
    'locationArchive',
    'browserContract',
    'browserQa',
    'verifier',
    'realtime',
    'authority',
    'browserTest',
    'unitTest',
  ]) {
    assert.equal(sourceByKey.get(key).status, 'unchanged');
  }
  assert.equal(drift.historicalReadback.status, 'verified');
  assert.equal(drift.historicalReadback.assertions, 18);
  assert.equal(drift.historicalReadback.browserWitnessStatus, 'verified');
  assert.deepEqual(
    artifactFingerprint(createRfW043Bundle()),
    baselineFingerprint,
  );

  const cliRoot = makeTempDirectory('drift-cli');
  const outputDirectory = path.join(cliRoot, 'out');
  const written = runRfW043QaCli(
    ['--write'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: driftedCurrent,
    },
  );
  assert.equal(written.exitCode, 0, written.stderr);
  assert.match(written.stdout, /historical-audit-pass/);
  assert.match(written.stdout, /mode=historical-fixture-only/);
  assert.match(written.stdout, /assertions=18\/18/);
  const outputBefore = hashPathTree(outputDirectory);
  const currentBefore = hashPathTree(driftedCurrent);

  const verifierDrift = runRfW043VerifierCli(
    ['--source-drift'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: driftedCurrent,
    },
  );
  assert.equal(verifierDrift.exitCode, 0, verifierDrift.stderr);
  assert.match(verifierDrift.stdout, /status=drift-detected/);
  assert.match(verifierDrift.stdout, /driftDetected=true/);
  assert.match(verifierDrift.stdout, /historicalReadback=verified/);
  assert.match(verifierDrift.stdout, /assertions=18\/18/);
  assert.match(verifierDrift.stdout, /browserWitness=verified/);
  assert.match(
    verifierDrift.stdout,
    /sources=12,unchanged:8,drifted:3,missing:1/,
  );
  assert.match(
    verifierDrift.stdout,
    /anchors=39,exact:28,drifted:11/,
  );
  assert.match(
    verifierDrift.stdout,
    /source\.qa\[gayax-web\/scripts\/qa-rf-w043-zone-announcement\.mjs\]=missing,reason:missing/,
  );
  assert.match(
    verifierDrift.stdout,
    /source\.contract\[gayax-web\/public\/rf-w043-zone-announcement-contract\.js\]=drifted,reason:non-regular/,
  );
  assert.match(
    verifierDrift.stdout,
    /currentSourcesParticipateInHistoricalExitCode=false/,
  );
  const qaDrift = runRfW043QaCli(
    ['--source-drift'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: driftedCurrent,
    },
  );
  assert.equal(qaDrift.exitCode, 0, qaDrift.stderr);
  assert.equal(qaDrift.stdout, verifierDrift.stdout);

  const defaultVerify = runRfW043VerifierCli(
    [],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: path.join(cliRoot, 'not-read'),
    },
  );
  assert.equal(defaultVerify.exitCode, 0, defaultVerify.stderr);
  assert.match(defaultVerify.stdout, /readback-match/);
  assert.match(defaultVerify.stdout, /mismatches=0/);
  assert.match(defaultVerify.stdout, /fixture\.files=20/);
  assert.match(defaultVerify.stdout, /sourceDrift=isolated/);
  assert.match(defaultVerify.stdout, /browserWitness=verified/);
  const qaVerify = runRfW043QaCli(
    ['--verify'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: path.join(cliRoot, 'not-read'),
    },
  );
  assert.equal(qaVerify.exitCode, 0, qaVerify.stderr);
  assert.match(qaVerify.stdout, /readback-match/);
  const audit = runRfW043QaCli(
    ['--json'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: driftedCurrent,
    },
  );
  assert.equal(audit.exitCode, 0, audit.stderr);
  const auditJson = JSON.parse(audit.stdout);
  assert.equal(auditJson.schema, RF_W043_QA_SCHEMA);
  assert.equal(auditJson.historicalFixtureOnly, true);
  assert.equal(auditJson.summary.assertionsPassed, 18);
  assert.equal(auditJson.summary.historicalFixtureFileCount, 20);
  assert.equal(auditJson.summary.historicalSourceFileCount, 12);
  assert.equal(
    auditJson.summary.historicalBrowserWitnessFileCount,
    7,
  );
  assert.equal(auditJson.summary.browserAssertionsPassed, 10);
  assert.equal(auditJson.summary.browserDiagnosticsClean, true);

  const cleanCliDrift = runRfW043VerifierCli(
    ['--source-drift'],
    outputDirectory,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: cleanCurrent,
    },
  );
  assert.equal(cleanCliDrift.exitCode, 0, cleanCliDrift.stderr);
  assert.match(cleanCliDrift.stdout, /status=no-drift/);
  assert.match(cleanCliDrift.stdout, /driftDetected=false/);
  assert.match(
    cleanCliDrift.stdout,
    /sources=12,unchanged:12,drifted:0,missing:0/,
  );

  assert.deepEqual(hashPathTree(outputDirectory), outputBefore);
  assert.deepEqual(hashPathTree(sourceFixturePath), fixtureBefore);
  assert.deepEqual(hashPathTree(driftedCurrent), currentBefore);

  const rootJunctionParent = makeTempDirectory(
    'current-root-junction',
  );
  const rootJunction = path.join(rootJunctionParent, 'current-link');
  try {
    fs.symlinkSync(cleanCurrent, rootJunction, 'junction');
    assert.throws(
      () => inspectRfW043SourceDrift({
        sourceFixtureRoot: sourceFixturePath,
        currentSourceRoot: rootJunction,
      }),
      /current-source-root-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const nestedJunctionCurrent = makeCurrentSourceTree(
    'current-nested-junction',
  );
  const nestedTarget = path.join(
    nestedJunctionCurrent,
    'relocated-current-public',
  );
  const nestedSource = path.join(
    nestedJunctionCurrent,
    'gayax-web',
    'public',
  );
  fs.renameSync(nestedSource, nestedTarget);
  try {
    fs.symlinkSync(nestedTarget, nestedSource, 'junction');
    assert.throws(
      () => inspectRfW043SourceDrift({
        sourceFixtureRoot: sourceFixturePath,
        currentSourceRoot: nestedJunctionCurrent,
      }),
      /current-source-nested-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  const leafLinkCurrent = makeCurrentSourceTree(
    'current-leaf-link',
  );
  const leafTarget = path.join(
    leafLinkCurrent,
    'external-current-game-app.js',
  );
  const leafSource = path.join(
    leafLinkCurrent,
    'gayax-web',
    'public',
    'game-app.js',
  );
  fs.renameSync(leafSource, leafTarget);
  try {
    fs.symlinkSync(leafTarget, leafSource, 'file');
    assert.throws(
      () => inspectRfW043SourceDrift({
        sourceFixtureRoot: sourceFixturePath,
        currentSourceRoot: leafLinkCurrent,
      }),
      /current-source-leaf-is-symlink-or-junction/,
    );
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error?.code)) {
      throw error;
    }
  }

  assert.deepEqual(
    parseRfW043VerifierArgs(['--source-drift']),
    { mode: 'source-drift' },
  );
  assert.deepEqual(
    parseRfW043QaArgs(['--source-drift']),
    { mode: 'source-drift' },
  );
  assert.match(
    runRfW043VerifierCli(['--help'], outputDirectory).stdout,
    /--source-drift/,
  );
  assert.match(
    runRfW043QaCli(['--help'], outputDirectory).stdout,
    /--source-drift/,
  );
});
