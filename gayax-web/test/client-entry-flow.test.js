import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { WORLDS, canOccupy } from '../src/worlds.js';

class SocketClient {
  constructor(url, ticket) {
    this.ws = new WebSocket(url);
    this.seq = 0;
    this.queue = [];
    this.waiters = [];
    this.closed = false;
    this.ws.on('message', (data) => this.onMessage(JSON.parse(data.toString('utf8'))));
    this.ws.on('close', () => {
      this.closed = true;
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ready = this.waitFor('session.ready', null, 5_000);
    this.ready.catch(() => {});
    this.opened.then(() => this.send('session.redeem', { ticket })).catch(() => {});
  }

  send(type, payload = {}) {
    this.seq += 1;
    this.ws.send(JSON.stringify({ v: 1, type, seq: this.seq, payload }));
  }

  onMessage(message) {
    for (let index = 0; index < this.waiters.length; index += 1) {
      const waiter = this.waiters[index];
      if (waiter.type === message.type && (!waiter.predicate || waiter.predicate(message))) {
        this.waiters.splice(index, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(message);
        return;
      }
    }
    this.queue.push(message);
  }

  waitFor(type, predicate = null, timeoutMs = 5_000) {
    const queuedIndex = this.queue.findIndex(
      (message) => message.type === type && (!predicate || predicate(message)),
    );
    if (queuedIndex >= 0) {
      return Promise.resolve(this.queue.splice(queuedIndex, 1)[0]);
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        type,
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = this.waiters.indexOf(waiter);
          if (index >= 0) this.waiters.splice(index, 1);
          reject(new Error(`Timed out waiting for ${type}`));
        }, timeoutMs),
      };
      this.waiters.push(waiter);
    });
  }

  discard(type) {
    this.queue = this.queue.filter((message) => message.type !== type);
  }

  async close() {
    if (this.closed || this.ws.readyState === WebSocket.CLOSED) return;
    const closed = new Promise((resolve) => this.ws.once('close', resolve));
    this.ws.close(1000, 'test_finished');
    await closed;
  }
}

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: response.status,
    data: await response.json(),
  };
}

async function waitUntil(check, timeoutMs = 4_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await check()) return;
    await delay(20);
  }
  throw new Error('Condition was not met before timeout');
}

function safeDirection(world, x, y) {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return directions.find(([dx, dy]) => (
    canOccupy(world, x + dx * 64, y + dy * 64, config.characterRadius)
  )) ?? null;
}

test('新账号登录后可选三国新手村，角色跨图重连准确恢复最后位置', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'entry_flow_player',
        displayName: '客户端流程验收',
        password: 'Entry-Flow-2026!',
      },
    });
    assert.equal(registration.status, 201);
    const login = await request(baseUrl, '/api/login', {
      method: 'POST',
      body: {
        username: 'entry_flow_player',
        password: 'Entry-Flow-2026!',
      },
    });
    assert.equal(login.status, 200);
    let token = login.data.token;

    const options = await request(baseUrl, '/api/character-options', { token });
    assert.equal(options.status, 200);
    const expectedZoneByRace = {
      1: '199',
      2: '299',
      3: '399',
      4: '199',
      5: '299',
      6: '299',
      7: '199',
      8: '399',
    };
    for (const race of options.data.races) {
      assert.equal(race.starterVillage.zoneId, expectedZoneByRace[race.id]);
      assert.equal(race.starterVillageId, race.starterVillage.id);
    }

    const forgedWorld = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        worldId: '520',
        name: '越图者',
        color: '#7cb8ff',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      },
    });
    assert.equal(forgedWorld.status, 400);
    assert.equal(forgedWorld.data.error.code, 'WORLD_SELECTION_NOT_ALLOWED');

    const invalidVillage = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: '520-非法世界',
        name: '越界者',
        color: '#7cb8ff',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      },
    });
    assert.equal(invalidVillage.status, 400);
    assert.equal(invalidVillage.data.error.code, 'INVALID_STARTER_VILLAGE');

    const forgedSpawn = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        starterVillageId: getStarterVillages()[0].id,
        spawn: { x: 1, y: 2 },
        name: '伪坐标者',
        color: '#7cb8ff',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      },
    });
    assert.equal(forgedSpawn.status, 400);
    assert.equal(forgedSpawn.data.error.code, 'CLIENT_POSITION_NOT_ALLOWED');

    const villages = getStarterVillages();
    const created = [];
    for (const [index, name] of ['北境旅人', '辽野旅人', '日出旅人'].entries()) {
      const village = villages[index];
      const result = await request(baseUrl, '/api/characters', {
        method: 'POST',
        token,
        body: {
          starterVillageId: village.id,
          name,
          color: '#65d6c4',
          raceId: 1,
          classId: 1,
          genderId: 1,
          statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        },
      });
      assert.equal(result.status, 201, JSON.stringify(result.data));
      const { character } = result.data;
      assert.equal(character.worldId, village.zoneId);
      assert.equal(character.x, village.spawn.x);
      assert.equal(character.y, village.spawn.y);
      assert.equal(character.origin.realmId, index + 1);
      assert.equal(character.origin.raceRealmId, 1);
      assert.equal(character.origin.starterVillage.id, village.id);
      created.push(character);
    }

    const roster = await request(baseUrl, '/api/characters', { token });
    assert.equal(roster.status, 200);
    assert.deepEqual(
      roster.data.characters.map((character) => character.id).sort(),
      created.map((character) => character.id).sort(),
    );
    assert.deepEqual(
      roster.data.characters.map((character) => character.worldId).sort(),
      ['199', '299', '399'],
    );

    const traveler = created[1];
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: traveler.id },
    });
    assert.equal(ticket.status, 201);
    assert.equal(ticket.data.world.id, '299');
    const firstSocket = new SocketClient(websocketUrl, ticket.data.ticket);
    sockets.push(firstSocket);
    const ready = await firstSocket.ready;
    assert.equal(ready.payload.world.id, '299');
    assert.equal(ready.payload.self.x, traveler.x);
    assert.ok(Math.abs(ready.payload.self.y - traveler.y) <= 0.01);
    assert.equal(
      ready.payload.movementRules.terrainCollision.encoding,
      'terrain-forbidden-rle-v1',
    );
    assert.equal(
      ready.payload.movementRules.terrainCollision.width,
      WORLDS.get('299').terrain.width,
    );
    assert.equal(
      ready.payload.movementRules.terrainCollision.forbiddenCount,
      WORLDS.get('299').terrain.forbiddenCount,
    );

    const world299 = WORLDS.get('299');
    const direction = safeDirection(world299, traveler.x, traveler.y);
    assert.ok(direction, '辽野新手村出生点附近应有可通行方向');
    const [dx, dy] = direction;
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', { dx, dy, seq: 1 });
    await firstSocket.waitFor('input.ack');
    await waitUntil(() => {
      const connection = Array.from(app.hub.connections).find(
        (candidate) => candidate.state === 'active'
          && candidate.entity?.id === traveler.id,
      );
      return connection
        && Math.hypot(
          connection.entity.x - traveler.x,
          connection.entity.y - traveler.y,
        ) > 16;
    });
    firstSocket.discard('input.ack');
    firstSocket.send('input.move', { dx: 0, dy: 0, seq: 2 });
    await firstSocket.waitFor('input.ack');
    const movedConnection = Array.from(app.hub.connections).find(
      (candidate) => candidate.state === 'active'
        && candidate.entity?.id === traveler.id,
    );
    const movedPosition = {
      x: movedConnection.entity.x,
      y: movedConnection.entity.y,
    };
    assert.ok(Math.hypot(movedPosition.x - traveler.x, movedPosition.y - traveler.y) > 16);

    firstSocket.discard('travel.arrived');
    firstSocket.send('world.travel', { worldId: '399' });
    const arrived = await firstSocket.waitFor(
      'travel.arrived',
      (message) => message.payload.world.id === '399',
    );
    assert.equal(
      arrived.payload.movementRules.terrainCollision.width,
      WORLDS.get('399').terrain.width,
    );
    assert.equal(
      arrived.payload.movementRules.terrainCollision.forbiddenCount,
      WORLDS.get('399').terrain.forbiddenCount,
    );
    const lastPosition = {
      worldId: '399',
      x: arrived.payload.self.x,
      y: arrived.payload.self.y,
    };
    await firstSocket.close();
    sockets.splice(sockets.indexOf(firstSocket), 1);
    await waitUntil(() => !Array.from(app.hub.connections).some(
      (candidate) => candidate.state === 'active'
        && candidate.entity?.id === traveler.id,
    ));

    const relogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      body: {
        username: 'entry_flow_player',
        password: 'Entry-Flow-2026!',
      },
    });
    assert.equal(relogin.status, 200);
    token = relogin.data.token;
    const restoredRoster = await request(baseUrl, '/api/characters', { token });
    const restored = restoredRoster.data.characters.find(
      (character) => character.id === traveler.id,
    );
    assert.equal(restored.worldId, lastPosition.worldId);
    assert.ok(Math.abs(restored.x - lastPosition.x) <= 0.01);
    assert.ok(Math.abs(restored.y - lastPosition.y) <= 0.01);
    assert.equal(restored.origin.starterVillage.id, 'esfargo-维奥瓦');
    assert.equal(restored.origin.realmId, 2);
    assert.equal(restored.origin.raceRealmId, 1);

    const reconnectTicket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: traveler.id },
    });
    assert.equal(reconnectTicket.data.world.id, '399');
    const reconnectSocket = new SocketClient(websocketUrl, reconnectTicket.data.ticket);
    sockets.push(reconnectSocket);
    const restoredReady = await reconnectSocket.ready;
    assert.equal(restoredReady.payload.world.id, '399');
    assert.ok(Math.abs(restoredReady.payload.self.x - lastPosition.x) <= 0.01);
    assert.ok(Math.abs(restoredReady.payload.self.y - lastPosition.y) <= 0.01);
    assert.notEqual(restoredReady.payload.world.id, '299');
    assert.ok(Math.hypot(
      restoredReady.payload.self.x - movedPosition.x,
      restoredReady.payload.self.y - movedPosition.y,
    ) > 16);
  } finally {
    await Promise.all(sockets.map((socket) => socket.close()));
    await delay(25);
    await app.close();
  }
});
