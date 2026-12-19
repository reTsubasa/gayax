import assert from 'node:assert/strict';
import test from 'node:test';

import { WebSocket } from 'ws';

import { getItem } from '../src/game-data.js';
import {
  E170_RESET_SKILL_CONTRACT,
  buildInventoryUsePlan,
  canUseInventoryItem,
} from '../src/item-use.js';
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
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: `e170_reset_${label}`,
        displayName: label,
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const token = registration.data.token;
    const starterVillage = getStarterVillages().find(
      (village) => village.zoneId === '299',
    );
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: `R${label}`,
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
    assert.equal(issued.status, 201);
    const socket = new SocketClient(
      `ws://127.0.0.1:${address.port}/ws`,
      issued.data.ticket,
    );
    sockets.push(socket);
    await socket.ready;
    const connection = activeConnection(app, character.id);
    const learnedSkills = [
      { skillId: 1, level: 5 },
      { skillId: 2, level: 3 },
    ];
    app.database.db
      .prepare(
        `UPDATE characters
         SET level = 100, xp = 123456, gold = 1000000,
             skill_points = 37, skill_xp = 4321,
             learned_skills_json = ?
         WHERE id = ?`,
      )
      .run(JSON.stringify(learnedSkills), character.id);
    return {
      app,
      token,
      baseUrl,
      address,
      character,
      connection,
      socket,
      sockets,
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
  return rows
    .filter((row) => !beforeIds.has(row.id))
    .sort((left, right) => left.slot - right.slot)
    .map((row) => row.id);
}

test('E170 effect109 1984/50261 计划闭合，未证明的烟花仍 fail-closed', () => {
  for (const { itemId, artId } of E170_RESET_SKILL_CONTRACT) {
    const item = getItem(itemId);
    const plan = buildInventoryUsePlan({ itemId, item });
    assert.equal(plan.ok, true, JSON.stringify(plan));
    assert.equal(plan.kind, 'reset-skill-scroll');
    assert.equal(plan.effectKind, 'reset-skill');
    assert.equal(plan.artId, artId);
    assert.equal(plan.charge, 1);
    assert.equal(plan.castingTimeMs, 3_000);
    assert.equal(plan.cooldownMs, 0);
    assert.equal(plan.mpCost, 0);
    assert.equal(plan.spCost, 0);
    assert.deepEqual(plan.zoneType, {
      database: 1,
      runtime: 0,
      key: 'none',
    });
    assert.equal(plan.effect.effect1, 109);
    assert.equal(plan.effect.target, 'self-player');
    assert.equal(plan.effect.skillEntryCount, 80);
    assert.deepEqual(plan.effect.learnedSkillsAfter, []);
    assert.equal(plan.effect.skillPoints, 'preserved');
    assert.equal(plan.effect.goldCost, 0);
    assert.equal(plan.evidence.functionName, 'do_direct_effect_resetskill');
    assert.equal(canUseInventoryItem(item), true);
  }
  const item = getItem(1984);
  const wrongCharge = buildInventoryUsePlan({
    itemId: 1984,
    item: {
      ...item,
      proc: { ...item.proc, maxCharge: 2 },
    },
  });
  assert.equal(wrongCharge.ok, false);
  assert.equal(wrongCharge.code, 'ITEM_CAST_CONTRACT_MISMATCH');
  const wrongArt = buildInventoryUsePlan({
    itemId: 1984,
    item: {
      ...item,
      proc: { ...item.proc, id: 10102 },
    },
  });
  assert.equal(wrongArt.ok, false);
  assert.equal(wrongArt.code, 'ITEM_CAST_CONTRACT_MISMATCH');
  const firework = buildInventoryUsePlan({ itemId: 1761, item: getItem(1761) });
  assert.equal(firework.ok, false);
  assert.equal(firework.code, 'ITEM_CAST_EFFECT_UNRESOLVED');
  for (const itemId of [41049, 41051, 41053, 1983]) {
    const nonScrollCategory = getItem(itemId);
    assert.notEqual(nonScrollCategory.category, 'scroll');
    assert.equal(nonScrollCategory.proc.category, 'inventory');
    const plan = buildInventoryUsePlan({ itemId, item: nonScrollCategory });
    assert.equal(plan.ok, false);
    assert.equal(plan.code, 'ITEM_CAST_EFFECT_UNRESOLVED');
  }
});

test('1984 完成时消费卷轴、重置技能并保留基础成长与重连状态', async () => {
  const harness = await createHarness('1984');
  try {
    harness.app.database.db.prepare(
      `UPDATE characters
       SET learned_skills_json = ?, skill_points = 37, level = 100,
           xp = 123456, gold = 1000000, skill_xp = 4321
       WHERE id = ?`,
    ).run(
      JSON.stringify([
        { skillId: 1, level: 5 },
        { skillId: 2, level: 3 },
      ]),
      harness.character.id,
    );
    const refreshed = harness.app.database.getCharacter(harness.character.id);
    harness.app.hub.refreshConnectionCombat(harness.connection, refreshed);
    const before = {
      level: harness.connection.entity.level,
      exp: harness.connection.entity.xp,
      hp: harness.connection.entity.hp,
      mp: harness.connection.entity.mp,
      sp: harness.connection.entity.sp,
      gold: harness.connection.entity.gold,
      skillPoints: harness.connection.entity.skillPoints,
      skillXp: harness.connection.entity.skillXp,
    };
    assert.equal(harness.connection.entity.learnedSkills.length, 2);

    const [scrollId] = addInventory(harness, [[1984]]);
    harness.socket.discard('inventory.use.started');
    harness.socket.discard('skill.reset');
    harness.socket.discard('item.cast.completed');
    harness.socket.discard('inventory.updated');
    harness.socket.send('inventory.use', {
      inventoryItemId: scrollId,
      expectedQuantity: 1,
    });
    const started = await harness.socket.waitFor(
      'inventory.use.started',
      (message) => message.payload.inventoryItemId === scrollId,
    );
    assert.equal(started.payload.effectKind, 'reset-skill-scroll');
    assert.equal(started.payload.castingTimeMs, 3_000);

    const dueAt = started.payload.dueAt;
    harness.advanceNow(Math.max(0, dueAt - harness.getNow()));
    const processed = harness.app.hub.processPendingSkillCasts({
      runtime: harness.connection.runtime,
      now: dueAt,
    });
    assert.equal(processed, 1);
    const [reset, completed, updated] = await Promise.all([
      harness.socket.waitFor('skill.reset'),
      harness.socket.waitFor(
        'item.cast.completed',
        (message) => message.payload.inventoryItemId === scrollId,
      ),
      harness.socket.waitFor('inventory.updated'),
    ]);
    assert.deepEqual(reset.payload.learnedSkills, []);
    assert.equal(reset.payload.skillPoints, 37);
    assert.ok(reset.payload.spellbook);
    assert.deepEqual(reset.payload.preserved, {
      level: before.level,
      exp: before.exp,
      hp: before.hp,
      mp: before.mp,
      sp: before.sp,
      gold: before.gold,
    });
    assert.equal(completed.payload.effectKind, 'reset-skill-scroll');
    assert.equal(completed.payload.effectId, 109);
    assert.equal(completed.payload.consumed, true);
    assert.deepEqual(completed.payload.learnedSkillsAfter, []);
    assert.equal(
      updated.payload.items.some((item) => item.id === scrollId),
      false,
    );
    assert.equal(harness.connection.pendingCast, null);
    assert.deepEqual(harness.connection.entity.learnedSkills, []);
    assert.equal(harness.connection.entity.skillPoints, 37);
    assert.equal(harness.connection.entity.level, before.level);
    assert.equal(harness.connection.entity.xp, before.exp);
    assert.equal(harness.connection.entity.gold, before.gold);
    assert.equal(harness.connection.entity.skillXp, before.skillXp);

    const saved = harness.app.database.getCharacter(harness.character.id);
    assert.deepEqual(saved.learnedSkills, []);
    assert.equal(saved.skillPoints, 37);
    assert.equal(saved.level, before.level);
    assert.equal(saved.xp, before.exp);
    assert.equal(saved.gold, before.gold);
    assert.equal(saved.skillXp, before.skillXp);
    assert.equal(
      harness.app.database
        .getInventory(harness.character.id)
        .some((item) => item.id === scrollId),
      false,
    );
    assert.ok(saved.initialState?.spellbook);
    assert.deepEqual(saved.initialState.spellbook, reset.payload.spellbook);

    await harness.socket.close();
    await new Promise((resolve) => setTimeout(resolve, 25));
    const issued = await request(harness.baseUrl, '/api/tickets', {
      method: 'POST',
      token: harness.token,
      body: { characterId: harness.character.id },
    });
    assert.equal(issued.status, 201);
    const reconnect = new SocketClient(
      `ws://127.0.0.1:${harness.address.port}/ws`,
      issued.data.ticket,
    );
    harness.sockets.push(reconnect);
    const ready = await reconnect.ready;
    assert.deepEqual(ready.payload.player.learnedSkills, []);
    assert.equal(ready.payload.player.skillPoints, 37);
    assert.equal(ready.payload.player.level, before.level);
    assert.equal(ready.payload.player.xp, before.exp);
    assert.equal(ready.payload.player.gold, before.gold);
  } finally {
    await harness.close();
  }
});

test('1984 消耗后重置技能保存失败不回滚物品', async () => {
  const harness = await createHarness('norefund');
  try {
    const [scrollId] = addInventory(harness, [[1984]]);
    harness.app.database.saveCharacterSpellbook = () => {
      throw new Error('simulated spellbook save failure');
    };
    harness.socket.discard('inventory.use.started');
    harness.socket.discard('inventory.updated');
    harness.socket.discard('error');
    harness.socket.send('inventory.use', {
      inventoryItemId: scrollId,
      expectedQuantity: 1,
    });
    const started = await harness.socket.waitFor(
      'inventory.use.started',
      (message) => message.payload.inventoryItemId === scrollId,
    );
    const dueAt = started.payload.dueAt;
    harness.advanceNow(Math.max(0, dueAt - harness.getNow()));
    assert.equal(
      harness.app.hub.processPendingSkillCasts({
        runtime: harness.connection.runtime,
        now: dueAt,
      }),
      1,
    );
    const [error, updated] = await Promise.all([
      harness.socket.waitFor('error'),
      harness.socket.waitFor('inventory.updated'),
    ]);
    assert.equal(error.payload.code, 'ITEM_CAST_FAILED');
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
    assert.equal(harness.connection.pendingCast, null);
  } finally {
    await harness.close();
  }
});
