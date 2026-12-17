import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import { isMobHostile } from '../src/gameplay-engine.js';
import { GameHub } from '../src/realtime.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { canOccupy } from '../src/worlds.js';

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

  waitFor(type, predicate = null, timeoutMs = 4_000) {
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
          if (index >= 0) {
            this.waiters.splice(index, 1);
          }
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
    if (this.closed || this.ws.readyState === WebSocket.CLOSED) {
      return;
    }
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
  const data = await response.json();
  return { status: response.status, data };
}

async function register(baseUrl, username) {
  const result = await request(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username,
      displayName: username,
      password: 'test-password-123',
    },
  });
  assert.equal(result.status, 201);
  return result.data;
}

async function createKnight(baseUrl, token, name) {
  const result = await request(baseUrl, '/api/characters', {
    method: 'POST',
    token,
    body: {
      name,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: getStarterVillages()[0].id,
    },
  });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  return result.data.character;
}

async function issueTicket(baseUrl, token, characterId) {
  const result = await request(baseUrl, '/api/tickets', {
    method: 'POST',
    token,
    body: { characterId },
  });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  return result.data;
}

async function waitUntil(check, timeoutMs = 3_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await check()) {
      return;
    }
    await delay(25);
  }
  throw new Error('Condition was not met before timeout');
}

function activeConnection(app, characterId) {
  return Array.from(app.hub.connections).find(
    (connection) => connection.state === 'active'
      && connection.entity?.id === characterId,
  );
}

function findPlacementNear(world, target, radius = 24) {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = (attempt / 18) * Math.PI * 2;
    for (const distance of [radius, radius + 12, radius + 24, radius + 40]) {
      const x = target.x + Math.cos(angle) * distance;
      const y = target.y + Math.sin(angle) * distance;
      if (canOccupy(world, x, y, config.characterRadius)) {
        return { x, y };
      }
    }
  }
  throw new Error(`无法为目标 ${target.id} 找到安全站位`);
}

async function closeSockets(sockets) {
  for (const socket of sockets.reverse()) {
    await socket?.close();
  }
  sockets.length = 0;
}

test('应用配置覆盖会完整传入 GameHub 而不是残留模块默认值', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    tickRate: 5,
    snapshotRate: 2,
    moveSpeed: 77,
    mobInterestRadius: 321,
    inventorySlots: 7,
    characterRadius: 11,
    pendingSocketTtlMs: 1_234,
    maxMessageBytes: 4_096,
  });
  try {
    assert.equal(app.hub.config.tickRate, 5);
    assert.equal(app.hub.config.snapshotRate, 2);
    assert.equal(app.hub.config.moveSpeed, 77);
    assert.equal(app.hub.config.mobInterestRadius, 321);
    assert.equal(app.hub.config.inventorySlots, 7);
    assert.equal(app.hub.config.characterRadius, 11);
    assert.equal(app.hub.config.pendingSocketTtlMs, 1_234);
    assert.equal(app.hub.config.maxMessageBytes, 4_096);
    assert.notEqual(app.hub.config.moveSpeed, config.moveSpeed);
  } finally {
    await app.close();
  }
});

test('注入时钟从 0 开始时首次攻击、聊天和传送不会被冷却哨兵误拒绝', async () => {
  let currentNow = 1_800_200_000_000;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => 0.5,
    tickRate: 5,
    snapshotRate: 2,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  try {
    app.hub.ensureMobRuntime(app.hub.runtimes.get('199'));
    currentNow = 0;
    const registration = await register(baseUrl, 'zero_clock_tester');
    const character = await createKnight(baseUrl, registration.token, '零点旅人');
    const ticket = await issueTicket(baseUrl, registration.token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.tickRate, 5);
    assert.equal(ready.payload.snapshotRate, 2);

    const connection = activeConnection(app, character.id);
    assert.ok(connection);
    const visibleHostile = ready.payload.mobs.find(
      (mob) => isMobHostile(connection.character, mob.mobId),
    );
    assert.ok(visibleHostile, '新手村可见实体中应存在敌对 Mob');
    const hostile = app.hub
      .ensureMobRuntime(connection.runtime)
      .getEntity(visibleHostile.id);
    assert.ok(hostile, '新手村附近应存在敌对 Mob');
    const placement = findPlacementNear(connection.runtime.world, hostile);
    connection.entity.x = placement.x;
    connection.entity.y = placement.y;

    socket.discard('combat.event');
    socket.discard('error');
    socket.send('combat.attack', { targetId: hostile.id });
    const attack = await socket.waitFor(
      'combat.event',
      (message) => message.payload.kind === 'basic'
        && message.payload.targetId === hostile.id
        && message.payload.at === 0,
    );
    assert.equal(attack.payload.hit, true);
    assert.ok(attack.payload.damage > 0);

    socket.discard('chat.event');
    socket.send('chat.send', { text: '零点启程' });
    const chat = await socket.waitFor('chat.event');
    assert.equal(chat.payload.at, 0);

    socket.discard('travel.arrived');
    socket.discard('error');
    socket.send('world.travel', { worldId: ' 120 ' });
    const arrived = await socket.waitFor('travel.arrived');
    assert.equal(arrived.payload.world.id, '120');
    assert.equal(activeConnection(app, character.id).runtime.world.id, '120');
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('HTTP 装备与卸下后无需客户端 player.refresh 也会推送最新战斗属性', async () => {
  let currentNow = 1_800_300_000_000;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => 0.5,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  try {
    const registration = await register(baseUrl, 'auto_refresh_tester');
    const character = await createKnight(baseUrl, registration.token, '自动刷新');
    const ticket = await issueTicket(baseUrl, registration.token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    const baselineArmor = ready.payload.player.combatStats.armor;

    const inventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token: registration.token },
    );
    const chest = inventory.data.items.find(
      (item) => item.equippedSlot === 'armor_chest',
    );
    assert.ok(chest);
    assert.ok(baselineArmor > 0);

    socket.discard('player.updated');
    const unequipped = await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token: registration.token,
      body: { characterId: character.id, equipSlot: 'armor_chest' },
    });
    assert.equal(unequipped.status, 200);
    const afterUnequip = await socket.waitFor(
      'player.updated',
      (message) => message.payload.player.combatStats.armor < baselineArmor,
    );
    assert.ok(afterUnequip.payload.player.combatStats.armor < baselineArmor);

    currentNow += 100;
    socket.discard('player.updated');
    const reequipped = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token: registration.token,
      body: {
        characterId: character.id,
        inventoryItemId: chest.id,
        equipSlot: 'armor_chest',
      },
    });
    assert.equal(reequipped.status, 200);
    const afterReequip = await socket.waitFor(
      'player.updated',
      (message) => message.payload.player.combatStats.armor === baselineArmor,
    );
    assert.equal(afterReequip.payload.player.combatStats.armor, baselineArmor);
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('角色在线导致票据兑换失败时不会消耗该票据', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  try {
    const registration = await register(baseUrl, 'ticket_retry_tester');
    const character = await createKnight(baseUrl, registration.token, '票据重试');
    const firstTicket = await issueTicket(baseUrl, registration.token, character.id);
    const secondTicket = await issueTicket(baseUrl, registration.token, character.id);

    const first = new SocketClient(websocketUrl, firstTicket.ticket);
    sockets.push(first);
    await first.ready;

    const rejected = new SocketClient(websocketUrl, secondTicket.ticket);
    sockets.push(rejected);
    const error = await rejected.waitFor('error');
    assert.equal(error.payload.code, 'CHARACTER_ONLINE');
    await waitUntil(() => rejected.closed);

    await first.close();
    sockets.splice(sockets.indexOf(first), 1);
    await waitUntil(() => activeConnection(app, character.id) === undefined);

    const retried = new SocketClient(websocketUrl, secondTicket.ticket);
    sockets.push(retried);
    const ready = await retried.ready;
    assert.equal(ready.payload.selfId, character.id);
    assert.equal(activeConnection(app, character.id)?.entity.id, character.id);
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('角色状态持久化异常被隔离并返回失败，不向调用回调抛出', () => {
  const logged = [];
  const hub = new GameHub(
    {
      saveCharacterRuntime() {
        throw new Error('disk full');
      },
    },
    {
      logger: {
        error(...args) {
          logged.push(args);
        },
      },
      now: () => 0,
    },
  );
  const connection = {
    entity: {
      id: 1,
      x: 10,
      y: 20,
      hp: 100,
      maxHp: 100,
      mp: 20,
      maxMp: 20,
      sp: 0,
      maxSp: 0,
      level: 1,
      xp: 0,
      gold: 0,
      skillPoints: 1,
      learnedSkills: [],
    },
    character: { id: 1 },
    runtime: { world: { id: '199' } },
  };
  assert.equal(hub.persistConnection(connection), false);
  assert.equal(logged.length, 1);
  assert.match(logged[0][0], /character persistence failed/);
});
