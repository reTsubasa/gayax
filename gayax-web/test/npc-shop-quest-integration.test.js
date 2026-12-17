import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import { getMob } from '../src/game-data.js';
import { isMobHostile } from '../src/gameplay-engine.js';
import { getStarterVillages } from '../src/travel-network.js';
import { createApplication } from '../src/server.js';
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
    await delay(20);
  }
  throw new Error('Condition was not met before timeout');
}

function activeConnection(app, characterId) {
  return Array.from(app.hub.connections).find(
    (connection) => connection.state === 'active'
      && connection.entity?.id === characterId,
  );
}

function findPlacementNear(world, target, radius = 28) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const angle = (attempt / 24) * Math.PI * 2;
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

function placeConnectionNear(app, characterId, targetId) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection, '角色连接应处于在线状态');
  const target = app.hub.ensureMobRuntime(connection.runtime).getEntity(targetId);
  assert.ok(target, `目标 ${targetId} 应仍然存活`);
  const placement = findPlacementNear(connection.runtime.world, target);
  connection.entity.x = placement.x;
  connection.entity.y = placement.y;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  app.database.saveCharacterPosition(characterId, placement.x, placement.y);
  return target;
}

function findRoleNpc(app, characterId, predicate = () => true) {
  const connection = activeConnection(app, characterId);
  return Array.from(
    app.hub.ensureMobRuntime(connection.runtime).activeById.values(),
  ).find((entity) => entity.hasNpcRoles && predicate(entity.roles));
}

function findHostileTarget(app, characterId, excludedIds = new Set()) {
  const connection = activeConnection(app, characterId);
  return Array.from(
    app.hub.ensureMobRuntime(connection.runtime).activeById.values(),
  ).find((entity) => (
    !excludedIds.has(entity.id)
    && !entity.hasNpcRoles
    && isMobHostile(connection.character, entity.mobId)
  ));
}

async function closeSockets(sockets) {
  for (const socket of sockets.reverse()) {
    await socket?.close();
  }
  sockets.length = 0;
}

test('真实 Quester/Merchant NPC 交互、商店原子买卖与状态同步', async () => {
  let currentNow = 1_800_500_000_000;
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
    const registration = await register(baseUrl, 'npc_shop_tester');
    const token = registration.token;
    const character = await createKnight(baseUrl, token, '伊昆的顾客');
    app.database.awardProgress(character.id, {
      xp: 0,
      gold: 500,
      xpForNextLevel: () => 999_999,
    });

    const ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.quests[0].status, 'not_started');

    const npc = findRoleNpc(
      app,
      character.id,
      (roles) => roles.merchantId === 21 && roles.questerId === 1,
    );
    assert.ok(npc, 'Zone 199 应存在同时承担商人与任务职责的原版 NPC');
    placeConnectionNear(app, character.id, npc.id);

    socket.discard('npc.dialog');
    socket.send('npc.interact', { targetId: npc.id });
    const dialog = await socket.waitFor('npc.dialog');
    assert.equal(dialog.payload.npcName, npc.name);
    assert.equal(dialog.payload.roles.merchantId, 21);
    assert.equal(dialog.payload.roles.questerId, 1);
    assert.ok(dialog.payload.originalSay.some((line) => (
      line.text === '便宜点卖给你，来看看吧。' || line.text === '今天打折！'
    )));
    assert.equal(dialog.payload.shop.offers.length, 24);
    assert.ok(dialog.payload.shop.inventory.some((entry) => entry.sellable));
    assert.equal(dialog.payload.quests[0].status, 'not_started');

    currentNow += 50;
    socket.discard('shop.updated');
    socket.send('shop.buy', {
      targetId: npc.id,
      merchantId: 21,
      itemId: 1247,
      quantity: 2,
    });
    const bought = await socket.waitFor('shop.updated');
    assert.equal(bought.payload.reason, 'buy');
    assert.equal(bought.payload.goldDelta, -140);
    assert.equal(bought.payload.goldTotal, 360);
    assert.equal(bought.payload.player.gold, 360);
    assert.equal(
      bought.payload.items.filter((entry) => entry.itemId === 1247).length,
      2,
    );
    assert.equal(
      bought.payload.shop.inventory.filter((entry) => entry.itemId === 1247).length,
      2,
    );
    assert.equal(app.database.getCharacter(character.id).gold, 360);
    assert.equal(
      activeConnection(app, character.id).entity.gold,
      360,
    );

    socket.discard('error');
    socket.send('shop.buy', {
      targetId: npc.id,
      merchantId: 21,
      itemId: 1247,
      quantity: 11,
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'INVALID_ITEM_QUANTITY');

    socket.discard('error');
    socket.send('shop.buy', {
      targetId: npc.id,
      merchantId: 147,
      itemId: 1247,
      quantity: 1,
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'MERCHANT_MISMATCH');

    socket.discard('error');
    socket.send('shop.buy', {
      targetId: npc.id,
      merchantId: 21,
      itemId: 1036,
      quantity: 1,
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'OFFER_NOT_FOUND');

    const sellRow = bought.payload.shop.inventory.find(
      (entry) => entry.itemId === 1247 && entry.sellable,
    );
    currentNow += 50;
    socket.discard('shop.updated');
    socket.send('shop.sell', {
      targetId: npc.id,
      merchantId: 21,
      inventoryItemId: sellRow.id,
      quantity: 1,
    });
    const sold = await socket.waitFor('shop.updated');
    assert.equal(sold.payload.reason, 'sell');
    assert.equal(sold.payload.goldDelta, 17);
    assert.equal(sold.payload.goldTotal, 377);
    assert.equal(sold.payload.sold.unitPrice, 17);
    assert.equal(
      sold.payload.items.filter((entry) => entry.itemId === 1247).length,
      1,
    );
    assert.equal(app.database.getCharacter(character.id).gold, 377);

    socket.discard('error');
    socket.send('shop.sell', {
      targetId: npc.id,
      inventoryItemId: 999_999_999,
      quantity: 1,
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'ITEM_NOT_FOUND');

    const connection = activeConnection(app, character.id);
    connection.entity.x += 900;
    connection.entity.y += 900;
    socket.discard('error');
    socket.send('npc.interact', { targetId: npc.id });
    assert.equal((await socket.waitFor('error')).payload.code, 'OUT_OF_RANGE');

    await socket.close();
    sockets.splice(sockets.indexOf(socket), 1);
    await waitUntil(() => activeConnection(app, character.id) === undefined);

    const retryTicket = await issueTicket(baseUrl, token, character.id);
    const reconnected = new SocketClient(websocketUrl, retryTicket.ticket);
    sockets.push(reconnected);
    const restored = await reconnected.ready;
    assert.equal(restored.payload.player.gold, 377);
    const inventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(
      inventory.data.items.filter((entry) => entry.itemId === 1247).length,
      1,
    );
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('临时任务接取、真实击杀推进、交付奖励与重连持久化', async () => {
  let currentNow = 1_800_600_000_000;
  let randomValue = 0.5;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => randomValue,
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await register(baseUrl, 'npc_quest_tester');
    const token = registration.token;
    const character = await createKnight(baseUrl, token, '边陲试炼者');
    const ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.quests[0].id, 'sandbox-frontier-trial');
    assert.equal(ready.payload.quests[0].status, 'not_started');
    assert.equal(ready.payload.player.level, 1);
    assert.equal(ready.payload.player.xp, 0);
    assert.ok(ready.payload.player.skillPoints >= 1);
    const initialSkillPoints = ready.payload.player.skillPoints;
    randomValue = 0.1;

    const quester = findRoleNpc(
      app,
      character.id,
      (roles) => roles.questerId === 1,
    );
    assert.ok(quester);
    placeConnectionNear(app, character.id, quester.id);

    currentNow += 50;
    socket.discard('quest.updated');
    socket.send('quest.accept', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    const accepted = await socket.waitFor('quest.updated');
    assert.equal(accepted.payload.reason, 'accept');
    assert.equal(accepted.payload.quests[0].status, 'active');
    assert.deepEqual(accepted.payload.quests[0].progress, { kills: 0 });

    socket.discard('error');
    socket.send('quest.accept', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'QUEST_ALREADY_ACCEPTED');

    socket.discard('error');
    socket.send('quest.turnIn', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'QUEST_NOT_READY');

    const defeatedIds = new Set();
    for (let killIndex = 1; killIndex <= 3; killIndex += 1) {
      const hostile = findHostileTarget(app, character.id, defeatedIds);
      assert.ok(hostile, `应存在第 ${killIndex} 个可击杀的真实敌对 Mob`);
      defeatedIds.add(hostile.id);
      placeConnectionNear(app, character.id, hostile.id);
      let defeated = false;
      for (let attempt = 0; attempt < 48 && !defeated; attempt += 1) {
        currentNow += 1_000;
        socket.discard('error');
        socket.send('combat.attack', { targetId: hostile.id });
        const event = await socket.waitFor(
          'combat.event',
          (message) => message.payload.kind === 'basic'
            && message.payload.targetId === hostile.id
            && message.payload.at === currentNow,
        );
        defeated = event.payload.defeated;
      }
      assert.equal(defeated, true, `第 ${killIndex} 个敌对 Mob 应被击杀`);
      const reward = await socket.waitFor(
        'combat.reward',
        (message) => message.payload.mobId === hostile.mobId
          && message.payload.at === currentNow,
      );
      assert.equal(reward.payload.xp, killIndex < 3 ? 7 : 9);
      assert.equal(reward.payload.skillXp, killIndex < 3 ? 5 : 7);
      assert.equal(reward.payload.totalXp, killIndex < 3 ? 12 : 16);
      assert.equal(reward.payload.skillXpTotal, killIndex === 1 ? 5 : killIndex === 2 ? 10 : 17);
      assert.equal(reward.payload.xpRequired, killIndex === 1 ? 12 : 20);
      assert.equal(
        reward.payload.xpPercent,
        killIndex === 1 ? 58.33 : killIndex === 2 ? 10 : 55,
      );
      assert.equal(
        reward.payload.skillXpPercent,
        killIndex === 1 ? 23.81 : killIndex === 2 ? 47.62 : 80.95,
      );
      assert.equal(reward.payload.level, killIndex < 2 ? 1 : 2);
      assert.equal(
        reward.payload.xpTotal,
        killIndex === 1 ? 7 : killIndex === 2 ? 2 : 11,
      );
      assert.equal(reward.payload.leveledUp, killIndex === 2);
      assert.equal(reward.payload.levelUps.length, killIndex === 2 ? 1 : 0);
      if (killIndex === 2) {
        assert.deepEqual(
          {
            from: reward.payload.levelUps[0].from,
            to: reward.payload.levelUps[0].to,
            xpRequired: reward.payload.levelUps[0].xpRequired,
            xpSpent: reward.payload.levelUps[0].xpSpent,
            xpRemainder: reward.payload.levelUps[0].xpRemainder,
          },
          {
            from: 1,
            to: 2,
            xpRequired: 12,
            xpSpent: 12,
            xpRemainder: 2,
          },
        );
      }
      assert.equal(reward.payload.skillPointsAwarded, 0);
      assert.equal(reward.payload.skillPoints, initialSkillPoints);
      const progress = await socket.waitFor(
        'quest.updated',
        (message) => message.payload.changedQuestId === 'sandbox-frontier-trial'
          && message.payload.at === currentNow,
      );
      assert.deepEqual(progress.payload.quests[0].progress, { kills: killIndex });
      assert.equal(
        progress.payload.quests[0].status,
        killIndex === 3 ? 'ready' : 'active',
      );
    }

    placeConnectionNear(app, character.id, quester.id);
    const beforeTurnIn = app.database.getCharacter(character.id);
    currentNow += 50;
    socket.discard('quest.updated');
    socket.send('quest.turnIn', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    const turnedIn = await socket.waitFor('quest.updated');
    assert.equal(turnedIn.payload.reason, 'turnIn');
    assert.equal(turnedIn.payload.quests[0].status, 'rewarded');
    assert.deepEqual(turnedIn.payload.reward, { gold: 120, xp: 80 });
    assert.deepEqual(turnedIn.payload.rewardXpSplit, {
      totalXp: 80,
      xp: 47,
      levelXp: 47,
      skillXp: 33,
      skillExpPortion: 40,
    });
    assert.equal(turnedIn.payload.goldTotal, beforeTurnIn.gold + 120);
    assert.equal(turnedIn.payload.player.gold, beforeTurnIn.gold + 120);
    assert.equal(beforeTurnIn.level, 2);
    assert.equal(beforeTurnIn.xp, 11);
    assert.equal(turnedIn.payload.level, 4);
    assert.equal(turnedIn.payload.xpTotal, 13);
    assert.equal(turnedIn.payload.xpRequired, 44);
    assert.equal(turnedIn.payload.xpPercent, 29.55);
    assert.equal(turnedIn.payload.skillXpGained, 33);
    assert.equal(turnedIn.payload.skillXpTotal, 50);
    assert.equal(turnedIn.payload.skillLevel, 2);
    assert.equal(turnedIn.payload.skillXpInLevel, 29);
    assert.equal(turnedIn.payload.skillXpRequired, 31);
    assert.equal(turnedIn.payload.skillXpPercent, 93.55);
    assert.equal(turnedIn.payload.leveledUp, true);
    assert.deepEqual(
      turnedIn.payload.levelUps.map((levelUp) => ({
        from: levelUp.from,
        to: levelUp.to,
        xpRequired: levelUp.xpRequired,
        xpSpent: levelUp.xpSpent,
        xpRemainder: levelUp.xpRemainder,
      })),
      [
        {
          from: 2,
          to: 3,
          xpRequired: 20,
          xpSpent: 20,
          xpRemainder: 38,
        },
        {
          from: 3,
          to: 4,
          xpRequired: 25,
          xpSpent: 25,
          xpRemainder: 13,
        },
      ],
    );
    assert.equal(turnedIn.payload.skillPointsAwarded, 0);
    assert.equal(turnedIn.payload.skillPoints, initialSkillPoints);
    assert.equal(turnedIn.payload.player.skillPoints, initialSkillPoints);
    assert.equal(turnedIn.payload.player.xp, 13);
    assert.equal(turnedIn.payload.player.skillXp, 50);

    const afterTurnIn = app.database.getCharacter(character.id);
    assert.equal(afterTurnIn.gold, beforeTurnIn.gold + 120);
    assert.equal(afterTurnIn.skillPoints, initialSkillPoints);
    assert.equal(afterTurnIn.level, 4);
    assert.equal(afterTurnIn.xp, 13);
    assert.equal(afterTurnIn.skillXp, 50);

    socket.discard('error');
    socket.send('quest.turnIn', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'QUEST_ALREADY_REWARDED');

    await socket.close();
    sockets.splice(sockets.indexOf(socket), 1);
    await waitUntil(() => activeConnection(app, character.id) === undefined);

    const retryTicket = await issueTicket(baseUrl, token, character.id);
    const reconnected = new SocketClient(websocketUrl, retryTicket.ticket);
    sockets.push(reconnected);
    const restored = await reconnected.ready;
    assert.equal(restored.payload.quests[0].status, 'rewarded');
    assert.equal(restored.payload.player.gold, beforeTurnIn.gold + 120);
    assert.equal(restored.payload.player.level, 4);
    assert.equal(restored.payload.player.xp, 13);
    assert.equal(restored.payload.player.skillXp, 50);
    assert.equal(restored.payload.player.skillPoints, initialSkillPoints);
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('角色职责与目标类型校验拦截伪造交易，背满重试不重复推进任务', async () => {
  let currentNow = 1_800_700_000_000;
  let randomValue = 0.5;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => randomValue,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await register(baseUrl, 'npc_edge_tester');
    const token = registration.token;
    const character = await createKnight(baseUrl, token, '负重试炼者');
    const existingRows = app.database.getInventory(character.id);
    const missingSlots = config.inventorySlots - existingRows.length;
    if (missingSlots > 0) {
      app.database.addInventoryItems(
        character.id,
        Array.from({ length: missingSlots }, () => ({
          itemKey: '1001',
          quantity: 1,
        })),
        { 1001: { stackable: false, maxStack: 1 } },
        config.inventorySlots,
      );
    }
    assert.equal(app.database.getInventory(character.id).length, config.inventorySlots);

    const ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    await socket.ready;
    randomValue = 0.99;

    const quester = findRoleNpc(
      app,
      character.id,
      (roles) => roles.questerId === 2,
    );
    assert.ok(quester);
    placeConnectionNear(app, character.id, quester.id);
    currentNow += 50;
    socket.discard('quest.updated');
    socket.send('quest.accept', {
      targetId: quester.id,
      questId: 'sandbox-frontier-trial',
    });
    const accepted = await socket.waitFor('quest.updated');
    assert.equal(accepted.payload.quests[0].status, 'active');

    socket.discard('error');
    socket.send('shop.buy', {
      targetId: quester.id,
      itemId: 1247,
      quantity: 1,
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'TARGET_NOT_MERCHANT');

    const merchant = findRoleNpc(
      app,
      character.id,
      (roles) => roles.merchantId === 21 && !roles.questerId,
    );
    assert.ok(merchant);
    placeConnectionNear(app, character.id, merchant.id);
    socket.discard('error');
    socket.send('quest.accept', {
      targetId: merchant.id,
      questId: 'sandbox-frontier-trial',
    });
    assert.equal((await socket.waitFor('error')).payload.code, 'TARGET_NOT_QUESTER');

    const hostile = findHostileTarget(app, character.id);
    assert.ok(hostile);
    placeConnectionNear(app, character.id, hostile.id);
    socket.discard('error');
    socket.send('npc.interact', { targetId: hostile.id });
    assert.equal((await socket.waitFor('error')).payload.code, 'TARGET_NOT_NPC');

    const connection = activeConnection(app, character.id);
    const fullInventoryBefore = app.database.getInventory(character.id);
    assert.equal(fullInventoryBefore.length, config.inventorySlots);
    app.hub.grantKillRewards(
      connection,
      hostile,
      getMob(hostile.mobId),
      currentNow + 100,
    );
    const progressed = await socket.waitFor(
      'quest.updated',
      (message) => message.payload.reason === 'progress',
    );
    assert.deepEqual(progressed.payload.quests[0].progress, { kills: 1 });
    const quest = app.database.getCharacterQuests(character.id)
      .find((entry) => entry.questId === 'sandbox-frontier-trial');
    assert.equal(quest.status, 'active');
    assert.deepEqual(quest.progress, { kills: 1 });
    assert.equal(app.database.getInventory(character.id).length, config.inventorySlots);

    socket.discard('quest.updated');
    socket.send('quest.list');
    const synced = await socket.waitFor(
      'quest.updated',
      (message) => message.payload.reason === 'sync',
    );
    assert.equal(synced.payload.reason, 'sync');
    assert.deepEqual(synced.payload.quests[0].progress, { kills: 1 });
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});
