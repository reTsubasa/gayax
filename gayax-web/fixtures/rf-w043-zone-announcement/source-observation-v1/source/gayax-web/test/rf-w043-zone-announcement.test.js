import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W043_ASSERTION_NAMES,
  RF_W043_BIT0_ZONE_IDS,
  RF_W043_DIRECT_NAME_WHITELIST,
  RF_W043_LOCATION_SOURCE,
  RF_W043_ZONE_SOURCE,
  createZoneAnnouncementState,
  resolveClassicLocation,
  resolveZoneRefresh,
} from '../public/rf-w043-zone-announcement-contract.js';
import {
  createZoneAnnouncementAuthority,
  getZoneAnnouncementAuthority,
} from '../src/zone-announcement-authority.js';
import { config } from '../src/config.js';
import { GameHub } from '../src/realtime.js';
import { WORLDS } from '../src/worlds.js';
import {
  RF_W043_VERIFIER_ARTIFACT_NAMES,
  createRfW043Bundle,
  verifyRfW043OutputDirectory,
  writeRfW043Artifacts,
} from '../scripts/verify-rf-w043-zone-announcement.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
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
  const locationPath = path.join(
    root,
    'imports',
    'gayax-client',
    'lang',
    '936',
    'location.txt',
  );
  const zonesPath = path.join(
    root,
    'imports',
    'gayax-client',
    'lang',
    '936',
    'zones.txt',
  );
  const locationBytes = fs.readFileSync(locationPath);
  const zonesBytes = fs.readFileSync(zonesPath);

  assert.equal(locationBytes.length, RF_W043_LOCATION_SOURCE.bytes);
  assert.equal(sha256(locationBytes), RF_W043_LOCATION_SOURCE.sha256);
  assert.equal(zonesBytes.length, RF_W043_ZONE_SOURCE.bytes);
  assert.equal(sha256(zonesBytes), RF_W043_ZONE_SOURCE.sha256);

  const authority = getZoneAnnouncementAuthority('199');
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
    const authority = getZoneAnnouncementAuthority(expected.zoneId);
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

test('RF-W043 sessionPayload 随当前世界下发 authority 且保持可序列化', () => {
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
    y: 13035.6,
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
    id: 'rf-w043-connection',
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
  assert.equal(session.zoneAnnouncementAuthority.schema, 'gayax-rf-w043-zone-announcement-authority-v1');
  assert.equal(session.zoneAnnouncementAuthority.locationRecords.length, 47);
  assert.equal(session.zoneAnnouncementAuthority.zones.length, 49);
  assert.equal(session.zoneAnnouncementAuthority.currentZone.id, 199);
  assert.deepEqual(
    JSON.parse(JSON.stringify(session.zoneAnnouncementAuthority)),
    session.zoneAnnouncementAuthority,
  );
  const result = resolveZoneRefresh(
    createZoneAnnouncementState(),
    session.zoneAnnouncementAuthority,
    { zoneId: '199', x: entity.x, y: entity.y },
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
