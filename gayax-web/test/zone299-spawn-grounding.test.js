import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ZONE_299_CHILD_SPECS,
  ZONE_299_DOOR_OBJECT_SPAWN_IDS,
  ZONE_299_E205_EXPECTED_DOORS,
  ZONE_299_HEIGHT_COLUMNS,
  ZONE_299_SPAWN_GROUNDING_SCHEMA,
  ZONE_299_SPAWN_SOURCE_PINS,
  ZONE_299_TILE_WORLD_SIZE,
  ZONE_299_TINFO_LAST_ROW,
  ZONE_299_TINFO_ROWS,
  applyRelocateSpawnOnTinfo,
  classifyTinfoByte,
  createZone299SpawnGrounding,
  createZone299SpawnGroundingFromBuffers,
  isBlockingSpawnFlags,
  loadZone299SpawnGroundingBuffers,
  parentLocalToWorld,
  scaleClientSpawnPosition,
} from '../src/zone299-spawn-grounding.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(TEST_DIR, '..');
const authority = createZone299SpawnGrounding();

function readPinned(filePath) {
  return fs.readFileSync(path.join(PROJECT_ROOT, filePath));
}

function findWaterPoint() {
  const tinfo = readPinned(ZONE_299_SPAWN_SOURCE_PINS.tinfo.relativePath);
  for (let offset = 0; offset < tinfo.length; offset += 1) {
    if ((tinfo[offset] & 7) !== 5) continue;
    const tileX = offset % ZONE_299_HEIGHT_COLUMNS;
    const rawRow = Math.floor(offset / ZONE_299_HEIGHT_COLUMNS);
    const tileY = ZONE_299_TINFO_LAST_ROW - rawRow;
    const world = parentLocalToWorld(
      (tileX + 0.5) * ZONE_299_TILE_WORLD_SIZE,
      (tileY + 0.5) * ZONE_299_TILE_WORLD_SIZE,
    );
    const sample = authority.sampleParentTerrain(world.x, world.y);
    if (sample.tinfo.isWater && sample.childZoneId !== null) {
      return { world, sample };
    }
  }
  throw new Error('tinfo299.raw contains no water tile');
}

test('Zone 299 authority freezes sources, census and E205 fixture audit', () => {
  const summary = authority.getSummary();
  assert.equal(summary.schema, ZONE_299_SPAWN_GROUNDING_SCHEMA);
  assert.equal(summary.zoneId, 299);
  assert.deepEqual(summary.sourceZoneIds, [200, 201, 202, 203, 204]);
  assert.deepEqual(summary.fixtureGroupIds, [
    2991921,
    2993594,
    2990000,
    2993318,
    2993357,
    2993358,
  ]);
  assert.deepEqual(
    summary.doorObjectSpawnIds,
    ZONE_299_DOOR_OBJECT_SPAWN_IDS,
  );
  assert.equal(summary.runtimeClaim, false);
  assert.equal(summary.originalParityClaimed, false);

  const audit = authority.verifyFixtures();
  assert.ok(audit.total >= 14);
  assert.equal(audit.failed, 0);
  assert.equal(audit.passed, audit.total);
  assert.ok(audit.assertions.every((entry) => entry.pass));
});

test('radius-zero NPC preserves stored Z while retaining terrain diagnostics', () => {
  const resolved = authority.resolveNpcSpawnById(2993594);
  assert.equal(resolved.branch, 'radius-zero-preserve-table-z');
  assert.equal(resolved.resolved, true);
  assert.equal(resolved.z, -126.375);
  assert.deepEqual(resolved.position, {
    x: 2138.2900390625,
    y: 7284.41015625,
    z: -126.375,
  });
  assert.equal(resolved.centerDiagnostic.childZoneId, 204);
  assert.ok(Math.abs(resolved.centerDiagnostic.terrainZ - (-253.9)) < 1e-9);
  assert.equal(resolved.centerDiagnostic.tinfo.byte, 16);
  assert.equal(resolved.centerDiagnostic.tinfo.offset, 1872145);
  assert.equal(resolved.terrainSampled, false);
  assert.equal(resolved.waterTested, false);
});

test('radius-positive samples stay pending without final XY and expose center diagnostics only', () => {
  const first = authority.resolveNpcSpawnById(2991921);
  assert.equal(first.branch, 'radius-positive-pending-final-xy');
  assert.equal(first.resolved, false);
  assert.equal(first.z, null);
  assert.equal(first.position, null);
  assert.equal(first.finalXY, null);
  assert.ok(
    Math.abs(first.centerDiagnostic.terrainZ - 311.7260632000004) < 1e-6,
  );
  assert.equal(first.centerDiagnostic.tinfo.byte, 255);
  assert.equal(first.centerDiagnostic.tinfo.offset, 2108839);
  assert.equal(first.centerDiagnostic.tinfo.isForbidden, true);
  assert.equal(first.centerDiagnostic.tinfo.isWater, false);

  const second = authority.resolveNpcSpawnById(2990000);
  assert.equal(second.branch, 'radius-positive-pending-final-xy');
  assert.equal(second.resolved, false);
  assert.equal(second.z, null);
  assert.ok(
    Math.abs(second.centerDiagnostic.terrainZ - 158.48853908437505) < 1e-6,
  );
  assert.equal(second.centerDiagnostic.tinfo.byte, 0);
  assert.equal(second.centerDiagnostic.tinfo.offset, 2268383);
});

test('radius-positive land, water, no-heightmap and explicit rounding branches are fail-closed', () => {
  const landGroup = authority.getFixtureGroup(2990000);
  const land = authority.resolveNpcSpawn(landGroup, {
    finalXY: [landGroup.x, landGroup.y],
  });
  assert.equal(land.branch, 'radius-positive-land-sample-terrain-z');
  assert.equal(land.terrainSampled, true);
  assert.equal(land.waterTested, true);
  assert.ok(Math.abs(land.z - 158.48853908437505) < 1e-6);
  assert.equal(land.position.x, landGroup.x);
  assert.equal(land.position.y, landGroup.y);

  const { world, sample } = findWaterPoint();
  assert.equal(sample.tinfo.isWater, true);
  const waterGroup = {
    id: 2999001,
    x: world.x,
    y: world.y,
    z: 123.5,
    radius: 10,
    type: 'SPAWN_NPC',
  };
  const water = authority.resolveNpcSpawn(waterGroup, {
    finalXY: [world.x, world.y],
  });
  assert.equal(water.branch, 'radius-positive-water-preserve-table-z');
  assert.equal(water.z, 123.5);
  assert.equal(water.terrainSampled, false);
  assert.equal(water.waterTested, true);
  assert.equal(water.tinfo.isWater, true);

  const noHeightmap = authority.resolveNpcSpawn(waterGroup, {
    finalXY: [world.x, world.y],
    hasHeightmap: false,
  });
  assert.equal(
    noHeightmap.branch,
    'radius-positive-no-heightmap-preserve-table-z',
  );
  assert.equal(noHeightmap.z, 123.5);
  assert.equal(noHeightmap.terrainSampled, false);
  assert.equal(noHeightmap.waterTested, false);

  const fractionalGroup = { ...waterGroup, radius: 10.5 };
  assert.throws(
    () => authority.resolveNpcSpawn(fractionalGroup),
    (error) => error?.code === 'ZONE299_SPAWN_RADIUS_ROUNDING_OPEN',
  );
  const roundedZero = authority.resolveNpcSpawn(fractionalGroup, {
    roundedRadius: 0,
  });
  assert.equal(roundedZero.branch, 'radius-zero-preserve-table-z');
  assert.equal(roundedZero.z, 123.5);
  const roundedPositive = authority.resolveNpcSpawn(fractionalGroup, {
    roundedRadius: 11,
    finalXY: [landGroup.x, landGroup.y],
  });
  assert.equal(roundedPositive.roundedRadius, 11);
  assert.equal(roundedPositive.branch, 'radius-positive-land-sample-terrain-z');
});

test('all five child rectangles resolve terrain and tinfo coordinates', () => {
  for (const spec of ZONE_299_CHILD_SPECS) {
    const world = parentLocalToWorld(
      spec.localRect.x + spec.localRect.width / 2,
      spec.localRect.y + spec.localRect.height / 2,
    );
    const sample = authority.sampleParentTerrain(world.x, world.y);
    assert.equal(sample.childZoneId, spec.zoneId);
    assert.ok(Number.isFinite(sample.terrainZ));
    assert.equal(sample.tinfo.isWater, (sample.tinfo.byte & 7) === 5);
  }
});

test('three ObjectSpawn doors preserve Z=0 and remain runtime-open', () => {
  for (const objectSpawnId of ZONE_299_DOOR_OBJECT_SPAWN_IDS) {
    const expected = ZONE_299_E205_EXPECTED_DOORS[objectSpawnId];
    const resolved = authority.resolveObjectSpawnById(objectSpawnId);
    assert.equal(resolved.kind, 'door-object-spawn');
    assert.equal(resolved.objectSpawnId, objectSpawnId);
    assert.equal(resolved.spawnGroupId, expected.spawnGroupId);
    assert.equal(resolved.objectId, expected.objectId);
    assert.equal(resolved.branch, 'object-path-preserve-table-z');
    assert.equal(resolved.position.z, 0);
    assert.equal(resolved.radiusTested, false);
    assert.equal(resolved.heightmapTested, false);
    assert.equal(resolved.waterTested, false);
    assert.equal(resolved.terrainSampled, false);
    assert.equal(resolved.doorRuntime.rawGroupTypeCode, 2);
    assert.equal(resolved.doorRuntime.rawGroupTypeLabel, 'SPAWN_NPC');
    assert.equal(resolved.doorRuntime.eventId, 0);
    assert.equal(resolved.doorRuntime.eventRuntimeStatus, 'open');
    assert.equal(resolved.doorRuntime.collisionRuntimeStatus, 'open');
    assert.equal(resolved.doorRuntime.visibilityRuntimeStatus, 'open');
    assert.equal(resolved.doorRuntime.webApplyAllowed, false);
    assert.ok(Object.isFrozen(resolved));
    assert.ok(Object.isFrozen(resolved.position));
  }

  const npcDoorGroup = authority.resolveNpcSpawnById(2993318);
  assert.equal(npcDoorGroup.kind, 'npc-spawn');
  assert.equal(npcDoorGroup.branch, 'radius-positive-pending-final-xy');
  assert.equal(npcDoorGroup.z, null);
});

test('water, forbid and runtime blocker predicates remain distinct', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map(isBlockingSpawnFlags),
    [false, false, true, true, true, true, false],
  );
  assert.equal(isBlockingSpawnFlags(0xffff), false);
  assert.equal(classifyTinfoByte(255).isForbidden, true);
  assert.equal(classifyTinfoByte(255).isWater, false);
  assert.equal(classifyTinfoByte(0x85).isForbidden, true);
  assert.equal(classifyTinfoByte(0x85).isWater, true);
  assert.equal(classifyTinfoByte(0).isForbidden, false);
  assert.equal(classifyTinfoByte(0).isWater, false);

  const unchanged = { x: 10, y: 20, z: 30 };
  const blocked = applyRelocateSpawnOnTinfo({
    hasTinfo: true,
    spawnFlags: 4,
    blockerCount: 255,
    position: unchanged,
  });
  assert.equal(blocked.increment, 1);
  assert.equal(blocked.blockerCountAfter, 0);
  assert.equal(blocked.xyzMutation, false);
  assert.deepEqual(blocked.position, unchanged);
  assert.equal(applyRelocateSpawnOnTinfo({
    hasTinfo: false,
    spawnFlags: 2,
    blockerCount: 7,
  }).increment, 0);
  assert.equal(applyRelocateSpawnOnTinfo({
    hasTinfo: true,
    spawnFlags: 6,
    blockerCount: 7,
  }).increment, 0);
});

test('client presentation multiplies world XYZ by 20 without spawn-time grounding', () => {
  const result = scaleClientSpawnPosition({ x: 1.25, y: -2, z: 3 });
  assert.deepEqual(result.position, { x: 25, y: -40, z: 60 });
  assert.equal(result.scale, 20);
  assert.equal(result.terrainSnapApplied, false);
  assert.equal(result.stateToRendererCopy, 'xyz-unchanged');
  assert.equal(result.wireRoundingStatus, 'open-live-double-to-float-capture');
  assert.ok(Object.isFrozen(result.position));
});

test('fixture snapshot separates pending NPCs, center diagnostics and resolved doors', () => {
  const snapshot = authority.getE205FixtureSnapshot();
  assert.equal(snapshot.groups.length, 6);
  assert.equal(snapshot.objectSpawns.length, 3);
  assert.equal(snapshot.originalParityClaimed, false);
  assert.deepEqual(
    snapshot.groups.map((entry) => entry.groupId),
    [2991921, 2993594, 2990000, 2993318, 2993357, 2993358],
  );
  assert.equal(snapshot.groups[1].npcInitialPath.z, -126.375);
  assert.equal(
    snapshot.groups[0].npcInitialPath.branch,
    'radius-positive-pending-final-xy',
  );
  assert.equal(snapshot.objectSpawns.every((entry) => entry.position.z === 0), true);
  assert.equal(
    snapshot.groups.filter((entry) => entry.isDoorBackedGroup).length,
    3,
  );
});

test('missing, truncated, malformed and tampered sources fail closed', () => {
  const buffers = loadZone299SpawnGroundingBuffers();
  assert.equal(buffers.sceneManifestBuffer.length, 15421331);
  assert.equal(buffers.heightBuffer.length, 7872514);
  assert.equal(buffers.tinfoBuffer.length, 3932160);

  const tamperedHeight = Buffer.from(buffers.heightBuffer);
  tamperedHeight[tamperedHeight.length - 1] ^= 0xff;
  assert.throws(
    () => createZone299SpawnGroundingFromBuffers({
      sceneManifestBuffer: buffers.sceneManifestBuffer,
      heightBuffer: tamperedHeight,
      tinfoBuffer: buffers.tinfoBuffer,
    }),
    (error) => error?.code === 'ZONE299_SPAWN_SOURCE_HASH_MISMATCH',
  );
  assert.throws(
    () => createZone299SpawnGroundingFromBuffers({
      sceneManifestBuffer: buffers.sceneManifestBuffer,
      heightBuffer: buffers.heightBuffer,
      tinfoBuffer: buffers.tinfoBuffer.subarray(0, 100),
    }),
    (error) => error?.code === 'ZONE299_SPAWN_SOURCE_HASH_MISMATCH',
  );
  assert.throws(
    () => createZone299SpawnGroundingFromBuffers({}),
    (error) => error?.code === 'ZONE299_SPAWN_SOURCE_INVALID',
  );
  assert.throws(
    () => createZone299SpawnGrounding({
      sceneManifestPath: path.join(PROJECT_ROOT, 'imports', 'missing.json'),
    }),
    (error) => error?.code === 'ZONE299_SPAWN_SOURCE_MISSING',
  );
  assert.throws(
    () => authority.resolveNpcSpawnById(1),
    (error) => error?.code === 'ZONE299_SPAWN_FIXTURE_NOT_FOUND',
  );
  assert.throws(
    () => authority.resolveObjectSpawnById(1),
    (error) => error?.code === 'ZONE299_SPAWN_FIXTURE_NOT_FOUND',
  );
  assert.equal(ZONE_299_TINFO_ROWS, 1536);
});
