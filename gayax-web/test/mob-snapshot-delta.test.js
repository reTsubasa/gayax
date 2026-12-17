import assert from 'node:assert/strict';
import test from 'node:test';

import { WebSocket } from 'ws';

import { GameHub } from '../src/realtime.js';
import { WORLDS } from '../src/worlds.js';

function createConnection(runtime, entity) {
  const messages = [];
  return {
    messages,
    connection: {
      id: 'connection:snapshot-delta',
      ws: {
        readyState: WebSocket.OPEN,
        send(data) {
          messages.push(JSON.parse(data));
        },
      },
      state: 'active',
      runtime,
      entity,
      character: {
        id: entity.id,
        name: entity.name,
        color: entity.color,
        level: entity.level,
        raceId: 1,
        classId: 1,
        genderId: 1,
        hp: entity.hp,
        maxHp: entity.maxHp,
        mp: 0,
        maxMp: 0,
        sp: 0,
        maxSp: 0,
        xp: 0,
        gold: 0,
        skillPoints: 0,
        learnedSkills: [],
        initialState: { stats: {} },
      },
      combatStats: {},
      inventory: [],
      outSeq: 0,
    },
  };
}

test('world.snapshot 仅重复发送 Mob 动态字段，新出现或变化字段仍完整同步', () => {
  const world = WORLDS.get('120');
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      worlds: new Map([[world.id, world]]),
      random: () => 0.5,
    },
  );
  const runtime = hub.runtimes.get(world.id);
  const mobRuntime = hub.ensureMobRuntime(runtime);
  const entity = {
    id: 'player:snapshot-delta',
    name: '快照验收',
    color: '#65d6c4',
    x: 585,
    y: 1890,
    level: 1,
    hp: 100,
    maxHp: 100,
    dirX: 0,
    dirY: 0,
  };
  const { connection, messages } = createConnection(runtime, entity);
  runtime.entities.set(entity.id, entity);
  hub.connections.add(connection);

  const ready = hub.sessionPayload(connection, runtime);
  assert.equal(ready.mobs.length, 77);
  assert.ok(ready.mobs[0].appearance);
  assert.ok(ready.mobs[0].sourceTableX !== undefined);
  const readyBytes = Buffer.byteLength(JSON.stringify(ready));

  hub.broadcastSnapshot(runtime);
  const firstPayload = messages.at(-1).payload;
  const firstBytes = Buffer.byteLength(JSON.stringify(firstPayload));
  assert.equal(firstPayload.mobs.length, 77);
  assert.equal(firstPayload.mobs[0].id, ready.mobs[0].id);
  assert.equal(firstPayload.mobs[0].x, ready.mobs[0].x);
  assert.equal(firstPayload.mobs[0].y, ready.mobs[0].y);
  assert.equal(Object.hasOwn(firstPayload.mobs[0], 'appearance'), false);
  assert.equal(Object.hasOwn(firstPayload.mobs[0], 'roles'), false);
  assert.equal(Object.hasOwn(firstPayload.mobs[0], 'sourceTableX'), false);

  assert.ok(
    firstBytes < readyBytes * 0.25,
    `完整会话 ${readyBytes} B，增量首帧 ${firstBytes} B`,
  );

  const moved = mobRuntime.entities[0];
  moved.x += 12.5;
  moved.y -= 4.25;
  moved.hp -= 17;
  moved.dirX = 0.75;
  moved.dirY = -0.25;
  moved.aiState = 'alert';
  hub.broadcastSnapshot(runtime);
  const changedDelta = messages.at(-1).payload.mobs.find(
    (mob) => mob.id === moved.id,
  );
  assert.ok(changedDelta);
  assert.equal(changedDelta.x, Math.round(moved.x * 1000) / 1000);
  assert.equal(changedDelta.y, Math.round(moved.y * 1000) / 1000);
  assert.equal(changedDelta.hp, moved.hp);
  assert.equal(changedDelta.dirX, 0.75);
  assert.equal(changedDelta.dirY, -0.25);
  assert.equal(changedDelta.aiState, 'alert');
  assert.equal(Object.hasOwn(changedDelta, 'appearance'), false);

  mobRuntime.killEntity(moved.id, hub.now());
  hub.broadcastSnapshot(runtime);
  assert.equal(messages.at(-1).payload.mobs.length, 76);
  assert.equal(
    messages.at(-1).payload.mobs.some((mob) => mob.id === moved.id),
    false,
  );

  mobRuntime.tick(hub.now() + 10_000_000);
  const respawned = mobRuntime.entities.find((mob) => mob.id === moved.id);
  assert.ok(respawned);
  hub.broadcastSnapshot(runtime);
  const respawnDelta = messages.at(-1).payload.mobs.find(
    (mob) => mob.id === moved.id,
  );
  assert.ok(respawnDelta);
  assert.ok(respawnDelta.appearance);
  assert.ok(respawnDelta.sourceTableX !== undefined);
});
