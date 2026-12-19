import assert from 'node:assert/strict';
import test from 'node:test';

import { config } from '../src/config.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  initializeJumpState,
  resolveBaseOnlySupportState,
} from '../src/jump-physics.js';
import { GameHub } from '../src/realtime.js';
import { getTerrainHeight, isTerrainForbidden } from '../src/terrain.js';
import { getTravelNeighbors } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';
import { resolveZpidArrival } from '../src/zpid-arrival.js';

const FIXTURES = Object.freeze([
  Object.freeze({
    zpid: 89,
    from: '199',
    to: '122',
    target: Object.freeze({ x: 3888.1, y: 4379.7 }),
    sourceZ: 50,
    terrainZ: -422.15,
    collisionFloorZ: -422.145,
    allTinfoAllowed: true,
  }),
  Object.freeze({
    zpid: 51,
    from: '299',
    to: '222',
    target: Object.freeze({ x: 3893, y: 4380 }),
    sourceZ: 25,
    terrainZ: -422.15,
    collisionFloorZ: -422.145,
    allTinfoAllowed: true,
  }),
  Object.freeze({
    zpid: 91,
    from: '399',
    to: '322',
    target: Object.freeze({ x: 3893.25, y: 4397.5 }),
    sourceZ: 40,
    terrainZ: -422.15,
    collisionFloorZ: -422.145,
    allTinfoAllowed: true,
  }),
  Object.freeze({
    zpid: 103,
    from: '121',
    to: '131',
    target: Object.freeze({ x: 3330, y: 1360 }),
    sourceZ: -146.85,
    terrainZ: -146.9,
    collisionFloorZ: -146.81,
    allTinfoAllowed: false,
  }),
  Object.freeze({
    zpid: 45,
    from: '399',
    to: '321',
    target: Object.freeze({ x: 4611.5, y: 1819 }),
    sourceZ: 234.8,
    terrainZ: 240.05,
    collisionFloorZ: 240.1,
    allTinfoAllowed: false,
  }),
]);

function assertNear(actual, expected, tolerance = 1e-6, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || 'value'} expected ${expected}, got ${actual}`,
  );
}

function directionFor(from, to) {
  const neighbor = getTravelNeighbors(from).find((entry) => entry.id === to);
  assert.ok(neighbor, `missing travel neighbor ${from}->${to}`);
  return neighbor.direction;
}

function sourcePositionForTarget({
  sourceWorld,
  targetWorld,
  direction,
  target,
}) {
  const sourceBounds = sourceWorld.original.server.bounds;
  const targetBounds = targetWorld.original.server.bounds;
  const delta = direction.delta;
  return {
    x: targetBounds.minX + target.x - delta.dx - sourceBounds.minX,
    y: targetBounds.minY + target.y - delta.dy - sourceBounds.minY,
  };
}

function arrivalWorldPosition(targetWorld, arrival) {
  const bounds = targetWorld.original.server.bounds;
  return {
    x: bounds.minX + arrival.x,
    y: bounds.minY + arrival.y,
    z: arrival.z,
  };
}

function shiftedTriggerBox(direction) {
  const box = direction.triggerBox;
  const delta = direction.delta;
  return {
    min: {
      x: box.min.x + delta.dx,
      y: box.min.y + delta.dy,
      z: box.min.z + delta.dz,
    },
    max: {
      x: box.max.x + delta.dx,
      y: box.max.y + delta.dy,
      z: box.max.z + delta.dz,
    },
  };
}

function sampleTinfoBox(targetWorld, direction) {
  const arrivalWorldBox = shiftedTriggerBox(direction);
  const targetBounds = targetWorld.original.server.bounds;
  let allowed = 0;
  let forbidden = 0;
  for (let xIndex = 0; xIndex <= 20; xIndex += 1) {
    for (let yIndex = 0; yIndex <= 20; yIndex += 1) {
      const worldX = arrivalWorldBox.min.x
        + ((arrivalWorldBox.max.x - arrivalWorldBox.min.x) * xIndex) / 20;
      const worldY = arrivalWorldBox.min.y
        + ((arrivalWorldBox.max.y - arrivalWorldBox.min.y) * yIndex) / 20;
      const localX = worldX - targetBounds.minX;
      const localY = worldY - targetBounds.minY;
      if (isTerrainForbidden(targetWorld.terrain, localX, localY)) {
        forbidden += 1;
      } else {
        allowed += 1;
      }
    }
  }
  return {
    allowed,
    forbidden,
    total: allowed + forbidden,
  };
}

function createHub(sourceWorld, destinationWorld, teleported) {
  const hub = new GameHub(
    {
      getInventory() {
        return [];
      },
      saveCharacterRuntime() {},
      teleportCharacter(id, target) {
        teleported.push({ id, ...target });
        return {
          id,
          worldId: target.worldId,
          x: target.x,
          y: target.y,
        };
      },
    },
    {
      worlds: new Map([
        [sourceWorld.id, sourceWorld],
        [destinationWorld.id, destinationWorld],
      ]),
      now: () => 1_800_900_000_000,
      monotonicNow: () => 0,
      logger: { error() {} },
      config: {
        ...config,
        tickRate: 20,
        snapshotRate: 10,
        mobAiEnabled: false,
      },
    },
  );
  hub.persistConnection = () => true;
  hub.refreshConnectionCombat = () => {};
  hub.ensureMobRuntime = () => ({
    clearAggroForPlayer() {},
  });
  hub.sessionPayload = () => ({ world: destinationWorld.id });
  hub.broadcastSnapshot = () => {};
  return hub;
}

function createConnection(hub, sourceWorld, entity, messages) {
  const runtime = hub.runtimes.get(sourceWorld.id);
  runtime.entities.set(entity.id, entity);
  return {
    id: 'e169-zpid-connection',
    ws: {
      readyState: 1,
      send(data) {
        messages.push(JSON.parse(data));
      },
    },
    state: 'active',
    runtime,
    entity,
    character: {
      id: entity.id,
      worldId: sourceWorld.id,
      x: entity.x,
      y: entity.y,
    },
    outSeq: 0,
    lastClientSeq: 0,
    lastInputSeq: 0,
    lastJumpSeq: 0,
    dirX: 0,
    dirY: 0,
    inputWindowStartedAt: 0,
    inputWindowCount: 0,
    jumpInputWindowStartedAt: 0,
    jumpInputWindowCount: 0,
    lastTravelAt: null,
    lastChatAt: null,
    translocate: null,
    lastCombatActionAt: 0,
    combatActionWindowStartedAt: 0,
    combatActionWindowCount: 0,
    npcActionWindowStartedAt: 0,
    npcActionWindowCount: 0,
    pendingTimer: null,
  };
}

test('E169 五条 ZPID 到达框、tinfo 覆盖与碰撞地板夹具', () => {
  for (const fixture of FIXTURES) {
    const sourceWorld = WORLDS.get(fixture.from);
    const targetWorld = WORLDS.get(fixture.to);
    const direction = directionFor(fixture.from, fixture.to);
    assert.equal(direction.zpid, fixture.zpid);
    const source = sourcePositionForTarget({
      sourceWorld,
      targetWorld,
      direction,
      target: fixture.target,
    });
    const sourceWorldPosition = {
      x: sourceWorld.original.server.bounds.minX + source.x,
      y: sourceWorld.original.server.bounds.minY + source.y,
    };
    assert.ok(
      sourceWorldPosition.x >= direction.triggerBox.min.x
      && sourceWorldPosition.x <= direction.triggerBox.max.x,
      `ZPID ${fixture.zpid} source x outside trigger box`,
    );
    assert.ok(
      sourceWorldPosition.y >= direction.triggerBox.min.y
      && sourceWorldPosition.y <= direction.triggerBox.max.y,
      `ZPID ${fixture.zpid} source y outside trigger box`,
    );
    assert.ok(
      fixture.sourceZ >= direction.triggerBox.min.z
      && fixture.sourceZ <= direction.triggerBox.max.z,
      `ZPID ${fixture.zpid} source z outside trigger box`,
    );

    const arrival = resolveZpidArrival({
      sourceWorld,
      destinationWorld: targetWorld,
      direction,
      sourcePosition: { ...source, z: fixture.sourceZ },
    });
    assert.equal(arrival.usedOriginFallback, false);
    assert.equal(arrival.reason, null);
    assert.equal(arrival.tinfoForbidden, false);
    assertNear(arrival.x, fixture.target.x, 1e-6, `ZPID ${fixture.zpid} x`);
    assertNear(arrival.y, fixture.target.y, 1e-6, `ZPID ${fixture.zpid} y`);
    assertNear(
      arrival.z,
      fixture.sourceZ + direction.delta.dz,
      1e-6,
      `ZPID ${fixture.zpid} z`,
    );

    const arrivalWorld = arrivalWorldPosition(targetWorld, arrival);
    const arrivalBox = shiftedTriggerBox(direction);
    assert.ok(arrivalWorld.x >= arrivalBox.min.x - 1e-5);
    assert.ok(arrivalWorld.x <= arrivalBox.max.x + 1e-5);
    assert.ok(arrivalWorld.y >= arrivalBox.min.y - 1e-5);
    assert.ok(arrivalWorld.y <= arrivalBox.max.y + 1e-5);
    assert.ok(arrivalWorld.z >= arrivalBox.min.z - 1e-5);
    assert.ok(arrivalWorld.z <= arrivalBox.max.z + 1e-5);
    assert.equal(
      isTerrainForbidden(targetWorld.terrain, arrival.x, arrival.y),
      false,
    );

    const terrainZ = getTerrainHeight(targetWorld.terrain, arrival.x, arrival.y);
    assertNear(
      terrainZ,
      fixture.terrainZ,
      0.02,
      `ZPID ${fixture.zpid} terrain`,
    );
    assert.ok(
      Math.abs(fixture.collisionFloorZ - terrainZ) <= 0.1,
      `ZPID ${fixture.zpid} floor/terrain reconciliation drifted`,
    );
    if (fixture.zpid === 45) {
      assert.ok(
        Math.abs(fixture.collisionFloorZ - 340.1) > 99,
        'Zone 321 floor fixture must remain on the lower 240.1 plane',
      );
    }

    const sample = sampleTinfoBox(targetWorld, direction);
    assert.equal(sample.total, 441);
    if (fixture.allTinfoAllowed) {
      assert.equal(sample.allowed, 441);
      assert.equal(sample.forbidden, 0);
    } else {
      assert.ok(sample.allowed > 0);
      assert.ok(sample.forbidden > 0);
    }
  }
});

test('E169 tinfo 禁止时整体回退 origin XYZ，并保留 131 与 321 已量化边界', () => {
  const zone131Source = WORLDS.get('121');
  const zone131Target = WORLDS.get('131');
  const zone131Direction = directionFor('121', '131');
  const resolve131 = (targetX, targetY, sourceZ = -146.85) => {
    const source = sourcePositionForTarget({
      sourceWorld: zone131Source,
      targetWorld: zone131Target,
      direction: zone131Direction,
      target: { x: targetX, y: targetY },
    });
    return resolveZpidArrival({
      sourceWorld: zone131Source,
      destinationWorld: zone131Target,
      direction: zone131Direction,
      sourcePosition: { ...source, z: sourceZ },
    });
  };

  const forbidden131 = resolve131(3310, 1360);
  assert.equal(forbidden131.usedOriginFallback, true);
  assert.equal(forbidden131.reason, 'tinfo-forbidden');
  assert.equal(forbidden131.tinfoForbidden, true);
  assert.equal(forbidden131.x, 3328);
  assert.equal(forbidden131.y, 1352);
  assert.equal(forbidden131.z, -140);
  assertNear(forbidden131.candidate.x, 3310);
  assertNear(forbidden131.candidate.y, 1360);
  assertNear(forbidden131.z - -146.81, 6.81);

  const leftForbidden = resolve131(3316.4, 1360);
  const leftAllowed = resolve131(3316.42, 1360);
  assert.equal(leftForbidden.usedOriginFallback, true);
  assert.equal(leftForbidden.x, 3328);
  assert.equal(leftAllowed.usedOriginFallback, false);
  assertNear(leftAllowed.x, 3316.42);

  const rightAllowed = resolve131(3339.84, 1360);
  const rightForbidden = resolve131(3339.86, 1360);
  assert.equal(rightAllowed.usedOriginFallback, false);
  assertNear(rightAllowed.x, 3339.84);
  assert.equal(rightForbidden.usedOriginFallback, true);
  assert.equal(rightForbidden.x, 3328);

  const zone321Source = WORLDS.get('399');
  const zone321Target = WORLDS.get('321');
  const zone321Direction = directionFor('399', '321');
  const resolve321 = (targetX, targetY, sourceZ = 234.8) => {
    const source = sourcePositionForTarget({
      sourceWorld: zone321Source,
      targetWorld: zone321Target,
      direction: zone321Direction,
      target: { x: targetX, y: targetY },
    });
    return resolveZpidArrival({
      sourceWorld: zone321Source,
      destinationWorld: zone321Target,
      direction: zone321Direction,
      sourcePosition: { ...source, z: sourceZ },
    });
  };

  const allowed321 = resolve321(4611.5, 1819);
  assert.equal(allowed321.usedOriginFallback, false);
  assert.equal(allowed321.x, 4611.5);
  assert.equal(allowed321.y, 1819);
  assert.ok(allowed321.z < 300);
  const lowerSupport = resolveBaseOnlySupportState(
    zone321Target,
    allowed321.x,
    allowed321.y,
    allowed321.z,
    JUMP_PHYSICS_DEFAULTS,
  );
  assert.equal(lowerSupport.returnCode, 2);
  assert.ok(Math.abs(lowerSupport.ground - 240.1) <= 0.05);
  assert.ok(Math.abs(lowerSupport.ground - 340.1) > 99);

  const leftForbidden321 = resolve321(4589.84, 1819);
  const leftAllowed321 = resolve321(4589.86, 1819);
  assert.equal(leftForbidden321.usedOriginFallback, true);
  assert.deepEqual(
    {
      x: leftForbidden321.x,
      y: leftForbidden321.y,
      z: leftForbidden321.z,
    },
    {
      x: 4611.5,
      y: 1814.301,
      z: 340.461,
    },
  );
  assert.equal(leftAllowed321.usedOriginFallback, false);
  assertNear(leftAllowed321.x, 4589.86);

  const rightAllowed321 = resolve321(4628.9, 1819);
  const rightForbidden321 = resolve321(4628.92, 1819);
  assert.equal(rightAllowed321.usedOriginFallback, false);
  assertNear(rightAllowed321.x, 4628.9);
  assert.equal(rightForbidden321.usedOriginFallback, true);
  assert.equal(rightForbidden321.x, 4611.5);
});

test('E169 五条代表 ZPID 强制 tinfo 禁止时均整体回退 origin XYZ', () => {
  for (const fixture of FIXTURES) {
    const sourceWorld = WORLDS.get(fixture.from);
    const targetWorld = WORLDS.get(fixture.to);
    const direction = directionFor(fixture.from, fixture.to);
    const source = sourcePositionForTarget({
      sourceWorld,
      targetWorld,
      direction,
      target: fixture.target,
    });
    const arrival = resolveZpidArrival({
      sourceWorld,
      destinationWorld: targetWorld,
      direction,
      sourcePosition: { ...source, z: fixture.sourceZ },
      isForbidden: () => true,
    });
    const origin = targetWorld.original.server.origin;
    const bounds = targetWorld.original.server.bounds;
    const expectedOrigin = {
      x: Number.isFinite(Number(origin.localX))
        ? Number(origin.localX)
        : origin.x - bounds.minX,
      y: Number.isFinite(Number(origin.localY))
        ? Number(origin.localY)
        : origin.y - bounds.minY,
      z: origin.z,
    };
    assert.equal(arrival.usedOriginFallback, true, `ZPID ${fixture.zpid}`);
    assert.equal(arrival.reason, 'tinfo-forbidden');
    assert.deepEqual(
      { x: arrival.x, y: arrival.y, z: arrival.z },
      expectedOrigin,
      `ZPID ${fixture.zpid} origin`,
    );
  }
});

test('E169 handleTravel 消费 ZPID 落点：131 禁止区整体回退且 321 落在下层', () => {
  const teleported131 = [];
  const source131 = WORLDS.get('121');
  const target131 = WORLDS.get('131');
  const hub131 = createHub(source131, target131, teleported131);
  const entity131 = {
    id: 701,
    name: 'ZPID131',
    color: '#ffffff',
    x: 3310,
    y: 3860,
    z: -146.85,
    hp: 100,
    maxHp: 100,
    mp: 0,
    maxMp: 0,
    sp: 0,
    maxSp: 0,
    moveSpeed: 100,
    dirX: 0,
    dirY: 0,
    dead: false,
    level: 1,
    jumpSeq: 0,
  };
  initializeJumpState(entity131, source131, hub131.jumpPhysics);
  entity131.z = -146.85;
  const messages131 = [];
  const connection131 = createConnection(
    hub131,
    source131,
    entity131,
    messages131,
  );
  const gate131 = source131.portals.find(
    (portal) => portal.destinationZoneId === '131',
  );
  hub131.handleTravel(
    connection131,
    { worldId: '131' },
    {
      gate: gate131,
      automatic: true,
      hitPoint: { x: 3310, y: 3860 },
    },
  );
  assert.deepEqual(teleported131, [
    { id: 701, worldId: '131', x: 3328, y: 1352 },
  ]);
  assert.equal(connection131.runtime.world.id, '131');
  assert.equal(entity131.x, 3328);
  assert.equal(entity131.y, 1352);
  assert.equal(entity131.z, -140);
  assert.equal(entity131.grounded, false);
  assert.ok(
    Math.abs(entity131.terrainSupport.ground - -146.9) <= 0.05,
  );
  assert.equal(
    messages131.filter((message) => message.type === 'error').length,
    0,
  );

  const teleported321 = [];
  const source321 = WORLDS.get('399');
  const target321 = WORLDS.get('321');
  const hub321 = createHub(source321, target321, teleported321);
  const entity321 = {
    id: 702,
    name: 'ZPID321',
    color: '#ffffff',
    x: 14611.5,
    y: 819,
    z: 234.8,
    hp: 100,
    maxHp: 100,
    mp: 0,
    maxMp: 0,
    sp: 0,
    maxSp: 0,
    moveSpeed: 100,
    dirX: 0,
    dirY: 0,
    dead: false,
    level: 1,
    jumpSeq: 0,
  };
  initializeJumpState(entity321, source321, hub321.jumpPhysics);
  entity321.z = 234.8;
  const messages321 = [];
  const connection321 = createConnection(
    hub321,
    source321,
    entity321,
    messages321,
  );
  const gate321 = source321.portals.find(
    (portal) => portal.destinationZoneId === '321',
  );
  hub321.handleTravel(
    connection321,
    { worldId: '321' },
    {
      gate: gate321,
      automatic: true,
      hitPoint: { x: 14611.5, y: 819 },
    },
  );
  assert.deepEqual(teleported321, [
    { id: 702, worldId: '321', x: 4611.5, y: 1819 },
  ]);
  assert.equal(connection321.runtime.world.id, '321');
  assert.equal(entity321.x, 4611.5);
  assert.equal(entity321.y, 1819);
  assert.ok(entity321.z >= 240 && entity321.z <= 240.1);
  assert.ok(Math.abs(entity321.z - 340.1) > 99);
  assert.equal(
    messages321.filter((message) => message.type === 'error').length,
    0,
  );

  const teleported321Origin = [];
  const hub321Origin = createHub(source321, target321, teleported321Origin);
  const originSource = sourcePositionForTarget({
    sourceWorld: source321,
    targetWorld: target321,
    direction: directionFor('399', '321'),
    target: { x: 4589.84, y: 1819 },
  });
  const entity321Origin = {
    ...entity321,
    id: 703,
    x: originSource.x,
    y: originSource.y,
    z: 234.8,
    grounded: true,
    vz: 0,
    terrainSupport: null,
  };
  initializeJumpState(entity321Origin, source321, hub321Origin.jumpPhysics);
  entity321Origin.z = 234.8;
  const messages321Origin = [];
  const connection321Origin = createConnection(
    hub321Origin,
    source321,
    entity321Origin,
    messages321Origin,
  );
  hub321Origin.handleTravel(
    connection321Origin,
    { worldId: '321' },
    {
      gate: gate321,
      automatic: true,
      hitPoint: {
        x: entity321Origin.x,
        y: entity321Origin.y,
      },
    },
  );
  assert.deepEqual(teleported321Origin, [
    {
      id: 703,
      worldId: '321',
      x: 4611.5,
      y: 1814.301,
    },
  ]);
  assert.equal(entity321Origin.x, 4611.5);
  assert.equal(entity321Origin.y, 1814.301);
  assert.equal(entity321Origin.z, 340.461);
  assert.equal(entity321Origin.grounded, false);
  assert.ok(
    Math.abs(entity321Origin.terrainSupport.ground - 240.05) <= 0.05,
  );
  assert.equal(
    messages321Origin.filter((message) => message.type === 'error').length,
    0,
  );
});
