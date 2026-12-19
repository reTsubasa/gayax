import assert from 'node:assert/strict';
import test from 'node:test';

import { WebSocket } from 'ws';

import {
  ITEM_CARD_CONTEXTS,
  buildItemCardModel,
} from '../public/item-card.js';
import { getItem } from '../src/game-data.js';
import { buildInventoryUsePlan } from '../src/item-use.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';

class SocketClient {
  constructor(url, ticket) {
    this.ws = new WebSocket(url);
    this.seq = 0;
    this.queue = [];
    this.waiters = [];
    this.closed = false;
    this.ws.on('message', (data) => {
      this.onMessage(JSON.parse(data.toString('utf8')));
    });
    this.ws.on('close', () => {
      this.closed = true;
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ready = this.waitFor('session.ready', null, 5_000);
    this.ready.catch(() => {});
    this.opened
      .then(() => this.send('session.redeem', { ticket }))
      .catch(() => {});
  }

  send(type, payload = {}) {
    this.seq += 1;
    this.ws.send(JSON.stringify({
      v: 1,
      type,
      seq: this.seq,
      payload,
    }));
  }

  onMessage(message) {
    for (let index = 0; index < this.waiters.length; index += 1) {
      const waiter = this.waiters[index];
      if (
        waiter.type === message.type
        && (!waiter.predicate || waiter.predicate(message))
      ) {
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
      (message) => (
        message.type === type
        && (!predicate || predicate(message))
      ),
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

async function request(baseUrl, route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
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

function activeConnection(app, characterId) {
  return Array.from(app.hub.connections).find(
    (connection) => (
      connection.state === 'active'
      && connection.entity?.id === characterId
    ),
  );
}

async function createHarness(label) {
  let currentNow = 1_802_000_000_000;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => 0.5,
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const sockets = [];
  let socket;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: `item_use_${label}`,
        displayName: label,
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const token = registration.data.token;
    const starterVillage = getStarterVillages().find(
      (village) => village.zoneId === '299',
    );
    assert.ok(starterVillage);
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: `S${label}`,
        color: '#65d6c4',
        raceId: 2,
        classId: 2,
        genderId: 1,
        statAllocation: { STR: 0, DEX: 0, VIT: 0, MET: 30, CHA: 0 },
        starterVillageId: starterVillage.id,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    const issued = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: character.id },
    });
    assert.equal(issued.status, 201, JSON.stringify(issued.data));
    socket = new SocketClient(
      `ws://127.0.0.1:${address.port}/ws`,
      issued.data.ticket,
    );
    sockets.push(socket);
    await socket.ready;
    const connection = activeConnection(app, character.id);
    assert.ok(connection);
    return {
      app,
      character,
      connection,
      socket,
      getNow: () => currentNow,
      advanceNow(milliseconds) {
        currentNow += milliseconds;
        return currentNow;
      },
      async close() {
        for (const current of sockets.reverse()) {
          await current.close();
        }
        await app.close();
      },
    };
  } catch (error) {
    for (const current of sockets.reverse()) {
      await current.close();
    }
    await app.close();
    throw error;
  }
}

function addInventory(harness, entries) {
  const beforeIds = new Set(
    harness.app.database
      .getInventory(harness.character.id)
      .map((row) => row.id),
  );
  const rows = harness.app.database.addInventoryItems(
    harness.character.id,
    entries.map(([itemKey, quantity = 1]) => ({ itemKey, quantity })),
    Object.fromEntries(
      entries.map(([itemKey, quantity = 1]) => [
        itemKey,
        { stackable: quantity > 1, maxStack: quantity > 1 ? 99 : 1 },
      ]),
    ),
    harness.app.hub.config.inventorySlots,
  );
  const addedRows = rows
    .filter((row) => !beforeIds.has(row.id))
    .sort((left, right) => left.slot - right.slot);
  assert.equal(addedRows.length, entries.length);
  return addedRows.map((row) => row.id);
}

function inventoryRow(harness, inventoryItemId) {
  return harness.app.database
    .getInventory(harness.character.id)
    .find((row) => row.id === inventoryItemId);
}

async function startUse(harness, inventoryItemId, expectedQuantity = 1) {
  harness.socket.discard('inventory.use.started');
  harness.socket.discard('item.cast.completed');
  harness.socket.discard('travel.arrived');
  harness.socket.discard('inventory.updated');
  harness.socket.discard('error');
  harness.socket.send('inventory.use', {
    inventoryItemId,
    expectedQuantity,
  });
  return harness.socket.waitFor(
    'inventory.use.started',
    (message) => message.payload.inventoryItemId === inventoryItemId,
  );
}

async function completeUse(harness, started) {
  const dueAt = started.payload.dueAt;
  harness.advanceNow(Math.max(0, dueAt - harness.getNow()));
  const processed = harness.app.hub.processPendingSkillCasts({
    runtime: harness.connection.runtime,
    now: dueAt,
  });
  assert.equal(processed, 1);
  const [arrived, completed, updated] = await Promise.all([
    harness.socket.waitFor('travel.arrived'),
    harness.socket.waitFor(
      'item.cast.completed',
      (message) => message.payload.inventoryItemId === started.payload.inventoryItemId,
    ),
    harness.socket.waitFor('inventory.updated'),
  ]);
  return { arrived, completed, updated };
}

async function expectError(harness, action, expectedCode) {
  harness.socket.discard('error');
  action();
  const error = await harness.socket.waitFor('error');
  assert.equal(error.payload.code, expectedCode);
  return error;
}

test('原版传送卷轴数据解析为固定 Portal 落点且拒绝票券或技能书误用', () => {
  for (const [
    itemId,
    artId,
    portalId,
    worldX,
    worldY,
    localX,
    localY,
  ] of [
    [1692, 10364, 4, 1560, 7060, 5560, 6060],
    [2012, 40017, 20401, 4592, 4818, 8592, 3818],
  ]) {
    const plan = buildInventoryUsePlan({ itemId, item: getItem(itemId) });
    assert.equal(plan.ok, true, JSON.stringify(plan));
    assert.equal(plan.artId, artId);
    assert.equal(plan.portalId, portalId);
    assert.equal(plan.targetWorldId, '299');
    assert.deepEqual(
      {
        x: plan.portalWorldCoordinates.x,
        y: plan.portalWorldCoordinates.y,
      },
      { x: worldX, y: worldY },
    );
    assert.deepEqual(
      { x: plan.arrival.x, y: plan.arrival.y },
      { x: localX, y: localY },
    );
    assert.equal(
      plan.coordinateProjection.source,
      'legacy-world-to-modern-playable-local',
    );
  }
  for (const itemId of [2030, 2031, 1527]) {
    const plan = buildInventoryUsePlan({ itemId, item: getItem(itemId) });
    assert.equal(plan.ok, false);
    assert.equal(plan.code, 'ITEM_NOT_USABLE');
  }
});

test('1692 背包施放在完成时消耗卷轴并免票传送到昆那传送点', async () => {
  const harness = await createHarness('1692');
  try {
    const [scrollId] = addInventory(harness, [[1692], [2030], [2031]]);
    const row = inventoryRow(harness, scrollId);
    const started = await startUse(harness, scrollId, 1);
    assert.equal(started.payload.artId, 10364);
    assert.equal(started.payload.castingTimeMs, 9_000);

    const { arrived, completed, updated } = await completeUse(harness, started);
    assert.equal(arrived.payload.world.id, '299');
    assert.equal(arrived.payload.self.x, 5560);
    assert.equal(arrived.payload.self.y, 6060);
    assert.equal(completed.payload.portalId, 4);
    assert.equal(completed.payload.targetWorldId, '299');
    assert.equal(completed.payload.consumed, true);
    assert.equal(updated.payload.items.some((item) => item.id === row.id), false);
    const inventory = harness.app.database.getInventory(harness.character.id);
    assert.deepEqual(
      inventory
        .filter((item) => [2030, 2031].includes(Number(item.item_key)))
        .map((item) => [Number(item.item_key), item.quantity]),
      [[2030, 1], [2031, 1]],
    );
  } finally {
    await harness.close();
  }
});

test('2012 卷轴按 6 秒施法和 2 秒冷却生效且不扣除 2030/2031', async () => {
  const harness = await createHarness('2012');
  try {
    const rows = addInventory(harness, [[2012], [2012], [2030], [2031]]);
    const [firstScrollId, secondScrollId] = rows;
    const started = await startUse(harness, firstScrollId, 1);
    assert.equal(started.payload.artId, 40017);
    assert.equal(started.payload.castingTimeMs, 6_000);

    const completedAt = started.payload.dueAt;
    const { arrived, completed, updated } = await completeUse(harness, started);
    assert.equal(arrived.payload.world.id, '299');
    assert.equal(completed.payload.portalId, 20401);
    assert.equal(completed.payload.completedAt, completedAt);
    assert.equal(updated.payload.items.some((item) => item.id === firstScrollId), false);
    assert.equal(
      harness.connection.entity.skillCooldowns['40017'],
      completedAt + 2_000,
    );

    harness.advanceNow(500);
    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: secondScrollId,
        expectedQuantity: 1,
      }),
      'ON_COOLDOWN',
    );
    assert.ok(inventoryRow(harness, secondScrollId));
    assert.equal(harness.connection.pendingCast, null);

    harness.advanceNow(1_500);
    const secondStarted = await startUse(harness, secondScrollId, 1);
    assert.equal(secondStarted.payload.artId, 40017);
    await completeUse(harness, secondStarted);
    assert.deepEqual(
      harness.app.database
        .getInventory(harness.character.id)
        .filter((item) => [2030, 2031].includes(Number(item.item_key)))
        .map((item) => [Number(item.item_key), item.quantity]),
      [[2030, 1], [2031, 1]],
    );
    assert.deepEqual(
      {
        x: arrived.payload.self.x,
        y: arrived.payload.self.y,
      },
      { x: 8592, y: 3818 },
    );
  } finally {
    await harness.close();
  }
});

test('非法数量、已装备物品、票券与技能书及重复请求均不产生消耗', async () => {
  const harness = await createHarness('reject');
  try {
    const [ticketId, artbookId, scrollId, duplicateScrollId] = addInventory(
      harness,
      [[2030], [1527], [1692], [1692]],
    );
    harness.app.database.db
      .prepare('UPDATE inventory_items SET equipped_slot = ? WHERE id = ?')
      .run('armor_head', scrollId);

    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: duplicateScrollId,
        expectedQuantity: 2,
      }),
      'ITEM_CHANGED',
    );
    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: scrollId,
        expectedQuantity: 1,
      }),
      'ITEM_EQUIPPED',
    );
    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: ticketId,
        expectedQuantity: 1,
      }),
      'ITEM_NOT_USABLE',
    );
    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: artbookId,
        expectedQuantity: 1,
      }),
      'ITEM_NOT_USABLE',
    );
    assert.equal(harness.connection.pendingCast, null);

    const started = await startUse(harness, duplicateScrollId, 1);
    await expectError(
      harness,
      () => harness.socket.send('inventory.use', {
        inventoryItemId: duplicateScrollId,
        expectedQuantity: 1,
      }),
      'CAST_IN_PROGRESS',
    );
    const beforeCompletion = harness.app.database.getInventory(harness.character.id);
    assert.equal(beforeCompletion.find((row) => row.id === duplicateScrollId).quantity, 1);
    await completeUse(harness, started);

    const remaining = harness.app.database.getInventory(harness.character.id);
    assert.equal(remaining.some((row) => row.id === ticketId), true);
    assert.equal(remaining.some((row) => row.id === artbookId), true);
    assert.equal(remaining.some((row) => row.id === scrollId), true);
    assert.equal(remaining.some((row) => row.id === duplicateScrollId), false);
  } finally {
    await harness.close();
  }
});

test('施法完成后目标世界交接失败仍消耗卷轴且不退款', async () => {
  const harness = await createHarness('norefund');
  try {
    const [scrollId] = addInventory(harness, [[2012]]);
    const started = await startUse(harness, scrollId, 1);
    harness.app.hub.runtimes.delete('299');
    harness.advanceNow(started.payload.dueAt - harness.getNow());
    harness.socket.discard('travel.arrived');
    harness.socket.discard('inventory.updated');
    harness.socket.discard('error');

    const processed = harness.app.hub.processPendingSkillCasts({
      runtime: harness.connection.runtime,
      now: started.payload.dueAt,
    });
    assert.equal(processed, 1);
    const [error, updated] = await Promise.all([
      harness.socket.waitFor('error'),
      harness.socket.waitFor('inventory.updated'),
    ]);
    assert.equal(error.payload.code, 'WORLD_UNAVAILABLE');
    assert.equal(
      updated.payload.items.some((item) => item.id === scrollId),
      false,
    );
    assert.equal(
      harness.app.database
        .getInventory(harness.character.id)
        .some((item) => item.id === scrollId),
      false,
    );
    assert.equal(
      harness.connection.entity.skillCooldowns['40017'],
      started.payload.dueAt + 2_000,
    );
    assert.equal(harness.connection.pendingCast, null);
  } finally {
    await harness.close();
  }
});

test('卷轴施法完成前角色失效会清理施法且不消耗或传送', async () => {
  const harness = await createHarness('invalid');
  try {
    const [scrollId] = addInventory(harness, [[2012]]);
    const started = await startUse(harness, scrollId, 1);
    harness.advanceNow(started.payload.dueAt - harness.getNow());
    harness.connection.entity.dead = true;
    harness.connection.entity.hp = 0;
    harness.socket.discard('item.cast.completed');
    harness.socket.discard('travel.arrived');
    harness.socket.discard('inventory.updated');

    const completed = harness.app.hub.completePendingSkillCast(
      harness.connection,
      started.payload.dueAt,
    );
    assert.equal(completed, false);
    assert.equal(harness.connection.pendingCast, null);
    assert.equal(
      harness.app.database
        .getInventory(harness.character.id)
        .some((item) => item.id === scrollId),
      true,
    );
    assert.equal(harness.connection.runtime.world.id, '299');
  } finally {
    await harness.close();
  }
});

test('统一物品 Card 为可施放卷轴提供使用动作并在忙碌时锁定', () => {
  const scroll = getItem(1692);
  const entry = {
    id: 41,
    itemId: 1692,
    itemKey: 1692,
    quantity: 1,
    item: scroll,
  };
  const model = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry,
    item: scroll,
  });
  assert.deepEqual(
    model.actions.map(({ kind, label, disabled }) => ({ kind, label, disabled })),
    [
      { kind: 'use', label: '使用', disabled: false },
      { kind: 'discard', label: '丢弃 1 件', disabled: false },
    ],
  );

  const locked = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry,
    item: scroll,
    actionsLocked: true,
  });
  assert.equal(locked.actions.every((action) => action.disabled), true);

  const ticket = getItem(2030);
  const ticketModel = buildItemCardModel({
    context: ITEM_CARD_CONTEXTS.INVENTORY,
    entry: { ...entry, id: 42, itemId: 2030, itemKey: 2030, item: ticket },
    item: ticket,
  });
  assert.equal(ticketModel.actions.some((action) => action.kind === 'use'), false);
  assert.equal(ticketModel.actions.some((action) => action.kind === 'discard'), true);
});
