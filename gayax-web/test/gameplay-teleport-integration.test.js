import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import { getItem } from '../src/game-data.js';
import { isMobHostile } from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';
import {
  TICKET_RUNTIME_POLICY,
  getStarterVillages,
  getTravelNetwork,
  getTravelNeighbors,
} from '../src/travel-network.js';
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

function knightBody(existing = {}) {
  return {
    name: existing.name ?? '图本萨骑士',
    color: '#65d6c4',
    raceId: 1,
    classId: 1,
    genderId: 1,
    statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
    ...existing,
  };
}

async function createKnight(baseUrl, token, body) {
  const result = await request(baseUrl, '/api/characters', {
    method: 'POST',
    token,
    body: knightBody(body),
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

function placeConnectionNear(app, characterId, targetId) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection, '角色连接应处于在线状态');
  const runtime = connection.runtime;
  const target = app.hub.ensureMobRuntime(runtime).getEntity(targetId);
  assert.ok(target, `目标 ${targetId} 应仍然存活`);
  const placement = findPlacementNear(runtime.world, target);
  connection.entity.x = placement.x;
  connection.entity.y = placement.y;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  app.database.saveCharacterPosition(characterId, placement.x, placement.y);
  return target;
}

function nearestHostileTarget(app, characterId, maxDistance = 650) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection, '角色连接应处于在线状态');
  const runtime = connection.runtime;
  const target = app.hub
    .ensureMobRuntime(runtime)
    .queryNear(connection.entity.x, connection.entity.y, maxDistance)
    .find((mob) => isMobHostile(connection.character, mob.mobId));
  assert.ok(target, '附近应存在可攻击的敌对 Mob');
  return target;
}

function buildCoverageTravelSteps(startZoneId) {
  const visited = new Set([startZoneId]);
  const steps = [];
  const visit = (zoneId) => {
    for (const neighbor of getTravelNeighbors(zoneId)) {
      if (visited.has(neighbor.id)) {
        continue;
      }
      visited.add(neighbor.id);
      steps.push({ from: zoneId, to: neighbor.id });
      visit(neighbor.id);
      steps.push({ from: neighbor.id, to: zoneId });
    }
  };
  visit(startZoneId);
  return { steps, visited };
}

function ticketRows(app, characterId, itemKey) {
  return app.database
    .getInventory(characterId)
    .filter((row) => row.item_key === String(itemKey));
}

function addTickets(app, characterId, entries) {
  return app.database.addInventoryItems(
    characterId,
    entries.map(([itemKey, quantity]) => ({ itemKey, quantity })),
    Object.fromEntries(
      entries.map(([itemKey]) => [
        itemKey,
        { stackable: true, maxStack: 999 },
      ]),
    ),
    app.hub.config.inventorySlots,
  );
}

async function closeSockets(sockets) {
  for (const socket of sockets.reverse()) {
    await socket?.close();
  }
  sockets.length = 0;
}

test('三国新手村建角、非法出生地与友好 NPC 攻击拒绝均端到端生效', async () => {
  let currentNow = 1_800_000_000_000;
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
    const registration = await register(baseUrl, 'starter_village_tester');
    const token = registration.token;

    const options = await request(baseUrl, '/api/character-options', { token });
    assert.equal(options.status, 200);
    assert.equal(options.data.starterVillages.length, 3);
    assert.deepEqual(
      options.data.starterVillages.map((village) => village.id),
      ['gerania-图本萨', 'esfargo-维奥瓦', 'elrunie-兰蒂'],
    );
    assert.equal(options.data.travel.stats.nodes, 17);
    assert.equal(options.data.gameplayRules.source, 'web-replica-temporary');

    const network = await request(baseUrl, '/api/travel-network', { token });
    assert.equal(network.status, 200);
    assert.equal(network.data.stats.edges, 18);
    assert.equal(network.data.stats.zoningPointEdges, 17);
    assert.equal(network.data.stats.combinedZoneMappingEdges, 1);
    assert.equal(network.data.stats.serverEvidenceEdges, 18);
    assert.equal(network.data.stats.webDerivedEdges, 0);
    assert.equal(network.data.stats.ticketRequiredEdges, 1);
    assert.equal(network.data.stats.ticketRequiredDirections, 2);

    const rules = await request(baseUrl, '/api/gameplay/rules', { token });
    assert.equal(rules.status, 200);
    assert.equal(rules.data.source, 'web-replica-temporary');
    assert.match(rules.data.rules.originalEvidence.experienceTable, /exp_guideline/);

    const invalid = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: knightBody({
        name: '错误出生',
        starterVillageId: 'not-a-village',
      }),
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.data.error.code, 'INVALID_STARTER_VILLAGE');

    const created = [];
    for (const [index, village] of getStarterVillages().entries()) {
      const character = await createKnight(baseUrl, token, {
        name: `三国旅人${index + 1}`,
        raceId: index + 1,
      });
      assert.equal(character.worldId, village.zoneId);
      assert.equal(character.x, village.spawn.x);
      assert.equal(character.y, village.spawn.y);
      created.push({ character, village });
    }

    for (const { character, village } of created) {
      const ticket = await issueTicket(baseUrl, token, character.id);
      assert.equal(ticket.world.id, village.zoneId);
      assert.equal(ticket.world.starterVillage.id, village.id);
      assert.equal(ticket.world.travelNode.id, village.zoneId);

      const socket = new SocketClient(websocketUrl, ticket.ticket);
      sockets.push(socket);
      const ready = await socket.ready;
      assert.equal(ready.payload.world.id, village.zoneId);
      assert.equal(ready.payload.world.starterVillage.name, village.name);
      assert.equal(ready.payload.travel.node.starterVillage, true);
      assert.equal(ready.payload.self.x, village.spawn.x);
      assert.equal(ready.payload.self.y, Math.round(village.spawn.y * 100) / 100);
      assert.ok(ready.payload.mobs.length > 0);

      const harmless = ready.payload.mobs.find(
        (mob) => !isMobHostile(character, mob.mobId),
      );
      assert.ok(harmless, '新手村应存在不可攻击的友好 NPC 或生物');
      socket.discard('error');
      socket.send('combat.attack', { targetId: harmless.id });
      const error = await socket.waitFor('error');
      assert.equal(error.payload.code, 'TARGET_NOT_HOSTILE');
      assert.match(error.payload.message, /不是可攻击/);

      await socket.close();
      sockets.splice(sockets.indexOf(socket), 1);
    }
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('真实敌对 Mob 普攻、掉落、升级、技能学习与未决施法门禁、装备校验及重连持久化形成闭环', async () => {
  let currentNow = 1_800_100_000_000;
  let randomValue = 0.5;
  let randomCalls = 0;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => {
      randomCalls += 1;
      return randomValue;
    },
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await register(baseUrl, 'gameplay_loop_tester');
    const token = registration.token;
    const village = getStarterVillages()[0];
    const character = await createKnight(baseUrl, token, {
      name: '试炼骑士',
      starterVillageId: village.id,
    });

    let ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, '199');
    assert.equal(ready.payload.player.learnedSkills.length, 2);
    assert.ok(ready.payload.player.combatStats.attackMin > 0);
    assert.ok(ready.payload.player.skillPoints >= 1);
    assert.equal(ready.payload.player.level, 1);
    assert.equal(ready.payload.player.xp, 0);
    const initialSkillPoints = ready.payload.player.skillPoints;

    const hostile = ready.payload.mobs.find((mob) => (
      isMobHostile(character, mob.mobId)
      && Math.hypot(
        mob.x - ready.payload.self.x,
        mob.y - ready.payload.self.y,
      ) > ready.payload.player.combatStats.range
    ));
    assert.ok(hostile, '出生点附近应存在超出攻击距离的敌对 Mob');

    socket.discard('error');
    socket.send('combat.attack', { targetId: hostile.id });
    const outOfRange = await socket.waitFor('error');
    assert.equal(outOfRange.payload.code, 'OUT_OF_RANGE');
    assert.match(outOfRange.payload.message, /攻击距离/);

    placeConnectionNear(app, character.id, hostile.id);
    const inventoryBeforeKill = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(inventoryBeforeKill.status, 200);
    const initialInventoryCount = inventoryBeforeKill.data.items.length;

    randomValue = 0.1;
    let targetDefeated = false;
    let rewardMessage = null;
    let lastCombatMessage = null;
    for (let attempt = 0; attempt < 12 && !targetDefeated; attempt += 1) {
      currentNow += 1_000;
      socket.discard('error');
      socket.send('combat.attack', { targetId: hostile.id });
      const event = await socket.waitFor(
        'combat.event',
        (message) => message.payload.kind === 'basic'
          && message.payload.targetId === hostile.id
          && message.payload.at === currentNow,
      );
      lastCombatMessage = event;
      if (event.payload.hit) {
        assert.ok(event.payload.damage > 0);
        assert.ok(event.payload.targetHp < event.payload.targetMaxHp);
      } else {
        assert.equal(event.payload.damage, 0);
        assert.equal(event.payload.defeated, false);
      }
      targetDefeated = event.payload.defeated;

      if (attempt === 0) {
        socket.discard('error');
        socket.send('combat.attack', { targetId: hostile.id });
        const cooldown = await socket.waitFor('error');
        assert.equal(cooldown.payload.code, 'ON_COOLDOWN');
      }
    }
    assert.equal(targetDefeated, true, '普攻应能击杀真实敌对 Mob');

    rewardMessage = await socket.waitFor(
      'combat.reward',
      (message) => message.payload.mobId === hostile.mobId
        && message.payload.at === currentNow,
    );
    assert.ok(lastCombatMessage.payload.targetHp <= 0);
    assert.equal(rewardMessage.payload.mobName, hostile.name);
    assert.equal(rewardMessage.payload.xp, 6);
    assert.equal(rewardMessage.payload.skillXp, 4);
    assert.equal(rewardMessage.payload.totalXp, 10);
    assert.equal(rewardMessage.payload.xpRequired, 12);
    assert.equal(rewardMessage.payload.xpPercent, 50);
    assert.equal(rewardMessage.payload.skillXpTotal, 4);
    assert.equal(rewardMessage.payload.skillLevel, 1);
    assert.equal(rewardMessage.payload.skillXpInLevel, 4);
    assert.equal(rewardMessage.payload.skillXpRequired, 21);
    assert.equal(rewardMessage.payload.skillXpPercent, 19.05);
    assert.ok(rewardMessage.payload.gold > 0);
    assert.equal(rewardMessage.payload.level, 1);
    assert.equal(rewardMessage.payload.xpTotal, 6);
    assert.equal(rewardMessage.payload.leveledUp, false);
    assert.equal(rewardMessage.payload.levelUps.length, 0);
    assert.equal(rewardMessage.payload.skillPointsAwarded, 0);
    assert.equal(rewardMessage.payload.skillPoints, initialSkillPoints);
    assert.ok(Array.isArray(rewardMessage.payload.drops));
    assert.ok(rewardMessage.payload.drops.length > 0);
    assert.equal(rewardMessage.payload.player.level, rewardMessage.payload.level);
    assert.equal(rewardMessage.payload.xpTotal, rewardMessage.payload.player.xp);
    assert.equal(
      rewardMessage.payload.xp,
      rewardMessage.payload.levelUps.reduce(
        (total, levelUp) => total + (levelUp.xpSpent ?? 0),
        rewardMessage.payload.xpTotal,
      ),
    );
    assert.equal(rewardMessage.payload.player.gold, rewardMessage.payload.goldTotal);

    const rewardUpdate = await socket.waitFor(
      'player.updated',
      (message) => message.payload.player.level === 1
        && message.payload.player.xp === 6
        && message.payload.player.skillPoints === initialSkillPoints
        && message.payload.player.learnedSkills.length >= 2,
    );
    assert.equal(rewardUpdate.payload.player.skillPoints, rewardMessage.payload.skillPoints);

    await socket.waitFor(
      'world.snapshot',
      (message) => !message.payload.mobs.some((mob) => mob.id === hostile.id),
    );

    const inventoryAfterKill = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(inventoryAfterKill.status, 200);
    assert.equal(
      inventoryAfterKill.data.items.length,
      initialInventoryCount + rewardMessage.payload.drops.length,
    );
    for (const drop of rewardMessage.payload.drops) {
      assert.ok(getItem(drop.itemId));
      assert.ok(
        inventoryAfterKill.data.items.some(
          (item) => Number(item.itemKey) === drop.itemId,
        ),
      );
    }

    const persistedAfterKill = app.database.getCharacter(character.id);
    assert.equal(persistedAfterKill.level, rewardMessage.payload.level);
    assert.equal(persistedAfterKill.xp, rewardMessage.payload.xpTotal);
    assert.equal(persistedAfterKill.gold, rewardMessage.payload.goldTotal);
    assert.equal(persistedAfterKill.skillPoints, rewardMessage.payload.skillPoints);
    assert.equal(persistedAfterKill.skillXp, 4);
    assert.equal(persistedAfterKill.skillXpPortion, 40);

    await socket.close();
    sockets.splice(sockets.indexOf(socket), 1);
    await waitUntil(() => (
      app.database.getCharacter(character.id).x !== character.x
      || app.database.getCharacter(character.id).y !== character.y
    ));

    ticket = await issueTicket(baseUrl, token, character.id);
    const reconnected = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(reconnected);
    const readyAfterKill = await reconnected.ready;
    assert.equal(readyAfterKill.payload.world.id, '199');
    assert.equal(readyAfterKill.payload.player.level, rewardMessage.payload.level);
    assert.equal(readyAfterKill.payload.player.xp, rewardMessage.payload.xpTotal);
    assert.equal(readyAfterKill.payload.player.gold, rewardMessage.payload.goldTotal);
    assert.equal(readyAfterKill.payload.player.skillPoints, rewardMessage.payload.skillPoints);
    assert.equal(readyAfterKill.payload.player.skillXp, 4);
    assert.equal(readyAfterKill.payload.player.skillLevel, 1);
    assert.equal(readyAfterKill.payload.world.id, persistedAfterKill.worldId);
    assert.ok(
      readyAfterKill.payload.player.learnableSkills.some(
        (skill) => skill.skillId === 39,
      ),
    );

    const pointsBeforeLearn = readyAfterKill.payload.player.skillPoints;
    reconnected.discard('skill.learned');
    reconnected.discard('player.updated');
    reconnected.send('skill.learn', { skillId: 39 });
    const learnedEvent = await reconnected.waitFor('skill.learned');
    assert.equal(learnedEvent.payload.skill.id, 39);
    assert.equal(learnedEvent.payload.skill.name, '双手攻击');
    assert.equal(learnedEvent.payload.skillPoints, pointsBeforeLearn - 1);
    assert.ok(
      learnedEvent.payload.learnedSkills.some((skill) => skill.skillId === 39),
    );
    const learnedUpdate = await reconnected.waitFor(
      'player.updated',
      (message) => message.payload.player.skillPoints === pointsBeforeLearn - 1,
    );
    assert.ok(
      learnedUpdate.payload.player.learnableSkills.every(
        (skill) => skill.skillId !== 39,
      ),
    );

    const persistedAfterLearn = app.database.getCharacter(character.id);
    assert.equal(persistedAfterLearn.skillPoints, pointsBeforeLearn - 1);
    assert.ok(
      persistedAfterLearn.learnedSkills.some((skill) => skill.skillId === 39),
    );

    reconnected.discard('error');
    reconnected.send('skill.learn', { skillId: 39 });
    const duplicateLearn = await reconnected.waitFor('error');
    assert.equal(duplicateLearn.payload.code, 'SKILL_ALREADY_LEARNED');

    reconnected.discard('error');
    reconnected.send('skill.learn', { skillId: 20 });
    const wrongClassLearn = await reconnected.waitFor('error');
    assert.equal(wrongClassLearn.payload.code, 'SKILL_NOT_AVAILABLE');

    randomValue = 0.5;
    const levelingTarget = nearestHostileTarget(app, character.id);
    placeConnectionNear(app, character.id, levelingTarget.id);
    let levelingTargetDefeated = false;
    for (let attempt = 0; attempt < 24 && !levelingTargetDefeated; attempt += 1) {
      currentNow += 1_000;
      reconnected.discard('combat.event');
      reconnected.send('combat.attack', { targetId: levelingTarget.id });
      const event = await reconnected.waitFor(
        'combat.event',
        (message) => message.payload.kind === 'basic'
          && message.payload.targetId === levelingTarget.id
          && message.payload.at === currentNow,
      );
      levelingTargetDefeated = event.payload.defeated;
    }
    assert.equal(levelingTargetDefeated, true, '第二次真实击杀应成功');
    const levelUpReward = await reconnected.waitFor(
      'combat.reward',
      (message) => message.payload.mobId === levelingTarget.mobId
        && message.payload.at === currentNow,
    );
    assert.equal(levelUpReward.payload.xp, 6);
    assert.equal(levelUpReward.payload.skillXp, 4);
    assert.equal(levelUpReward.payload.totalXp, 10);
    assert.equal(levelUpReward.payload.level, 2);
    assert.equal(levelUpReward.payload.xpTotal, 0);
    assert.equal(levelUpReward.payload.xpRequired, 20);
    assert.equal(levelUpReward.payload.xpPercent, 0);
    assert.equal(levelUpReward.payload.skillXpTotal, 8);
    assert.equal(levelUpReward.payload.skillXpInLevel, 8);
    assert.equal(levelUpReward.payload.skillXpRequired, 21);
    assert.equal(levelUpReward.payload.leveledUp, true);
    assert.equal(levelUpReward.payload.levelUps.length, 1);
    assert.deepEqual(
      {
        from: levelUpReward.payload.levelUps[0].from,
        to: levelUpReward.payload.levelUps[0].to,
        xpRequired: levelUpReward.payload.levelUps[0].xpRequired,
        xpSpent: levelUpReward.payload.levelUps[0].xpSpent,
        xpRemainder: levelUpReward.payload.levelUps[0].xpRemainder,
      },
      {
        from: 1,
        to: 2,
        xpRequired: 12,
        xpSpent: 12,
        xpRemainder: 0,
      },
    );
    assert.equal(levelUpReward.payload.skillPointsAwarded, 0);
    assert.equal(levelUpReward.payload.skillPoints, 0);
    assert.equal(levelUpReward.payload.drops.length, 0);
    assert.equal(levelUpReward.payload.skippedDrops.length, 0);
    const levelUpUpdate = await reconnected.waitFor(
      'player.updated',
      (message) => message.payload.player.level === 2
        && message.payload.player.xp === 0
        && message.payload.player.skillPoints === 0,
    );
    assert.equal(levelUpUpdate.payload.player.skillPoints, 0);
    const persistedAfterLevelUp = app.database.getCharacter(character.id);
    assert.equal(persistedAfterLevelUp.level, 2);
    assert.equal(persistedAfterLevelUp.xp, 0);
    assert.equal(persistedAfterLevelUp.skillXp, 8);
    assert.equal(persistedAfterLevelUp.skillPoints, 0);

    const nextTarget = nearestHostileTarget(app, character.id);
    const nextTargetEntity = placeConnectionNear(app, character.id, nextTarget.id);
    const beforeSkillConnection = activeConnection(app, character.id);
    const skillStateBefore = {
      mp: beforeSkillConnection.entity.mp,
      sp: beforeSkillConnection.entity.sp,
      cooldowns: structuredClone(beforeSkillConnection.entity.skillCooldowns),
      targetHp: nextTargetEntity.hp,
      randomCalls,
    };
    currentNow += 2_000;
    reconnected.discard('combat.event');
    reconnected.discard('error');
    reconnected.send('combat.skill', {
      targetId: nextTarget.id,
      skillId: 19,
    });
    const unresolvedBasicSkill = await reconnected.waitFor(
      'error',
      (message) => message.payload.code === 'SKILL_EFFECT_UNRESOLVED',
    );
    assert.equal(unresolvedBasicSkill.payload.code, 'SKILL_EFFECT_UNRESOLVED');
    assert.equal(
      reconnected.queue.some((message) => message.type === 'combat.event'),
      false,
    );

    reconnected.discard('error');
    reconnected.discard('combat.event');
    reconnected.send('combat.skill', {
      targetId: nextTarget.id,
      skillId: 39,
    });
    const unresolvedLearnedSkill = await reconnected.waitFor(
      'error',
      (message) => message.payload.code === 'SKILL_EFFECT_UNRESOLVED',
    );
    assert.equal(
      unresolvedLearnedSkill.payload.code,
      'SKILL_EFFECT_UNRESOLVED',
    );
    assert.equal(
      reconnected.queue.some((message) => message.type === 'combat.event'),
      false,
    );
    const afterSkillConnection = activeConnection(app, character.id);
    assert.equal(afterSkillConnection.entity.mp, skillStateBefore.mp);
    assert.equal(afterSkillConnection.entity.sp, skillStateBefore.sp);
    assert.deepEqual(
      afterSkillConnection.entity.skillCooldowns,
      skillStateBefore.cooldowns,
    );
    assert.equal(nextTargetEntity.hp, skillStateBefore.targetHp);
    assert.equal(randomCalls, skillStateBefore.randomCalls);

    reconnected.discard('player.updated');
    reconnected.send('player.refresh');
    const baselineUpdate = await reconnected.waitFor('player.updated');
    const baselineStats = baselineUpdate.payload.player.combatStats;
    const currentInventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    const chestItem = currentInventory.data.items.find(
      (item) => item.equippedSlot === 'armor_chest',
    );
    assert.ok(chestItem);

    const unequipped = await request(baseUrl, '/api/inventory/unequip', {
      method: 'POST',
      token,
      body: { characterId: character.id, equipSlot: 'armor_chest' },
    });
    assert.equal(unequipped.status, 200);
    reconnected.discard('player.updated');
    reconnected.send('player.refresh');
    const afterUnequip = await reconnected.waitFor(
      'player.updated',
      (message) => message.payload.player.combatStats.armor < baselineStats.armor,
    );
    assert.ok(
      afterUnequip.payload.player.combatStats.armor
        < baselineStats.armor,
    );

    const reequipped = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: chestItem.id,
        equipSlot: 'armor_chest',
      },
    });
    assert.equal(reequipped.status, 200);
    reconnected.discard('player.updated');
    reconnected.send('player.refresh');
    const afterReequip = await reconnected.waitFor(
      'player.updated',
      (message) => message.payload.player.combatStats.armor === baselineStats.armor,
    );
    assert.equal(afterReequip.payload.player.combatStats.armor, baselineStats.armor);

    const restrictedItems = app.database.addInventoryItems(
      character.id,
      [
        { itemKey: '1235', quantity: 1 },
        { itemKey: '10813', quantity: 1 },
        { itemKey: '20765', quantity: 1 },
      ],
      {
        1235: { stackable: false, maxStack: 1 },
        10813: { stackable: false, maxStack: 1 },
        20765: { stackable: false, maxStack: 1 },
      },
      config.inventorySlots,
    );
    const staffItem = restrictedItems.find((item) => item.item_key === '1235');
    const twoHandItem = restrictedItems.find((item) => item.item_key === '10813');
    const highLevelItem = restrictedItems.find((item) => item.item_key === '20765');
    assert.ok(staffItem && twoHandItem && highLevelItem);

    const wrongSlot = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: staffItem.id,
        equipSlot: 'armor_chest',
      },
    });
    assert.equal(wrongSlot.status, 400);
    assert.equal(wrongSlot.data.error.code, 'INVALID_EQUIP_SLOT');

    const wrongClass = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: staffItem.id,
        equipSlot: 'weapon_R',
      },
    });
    assert.equal(wrongClass.status, 409);
    assert.equal(wrongClass.data.error.code, 'CLASS_RESTRICTION');

    const tooHighLevel = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: highLevelItem.id,
        equipSlot: 'weapon_2hand',
      },
    });
    assert.equal(tooHighLevel.status, 409);
    assert.equal(tooHighLevel.data.error.code, 'LEVEL_REQUIREMENT');

    const twoHandConflict = await request(baseUrl, '/api/inventory/equip', {
      method: 'POST',
      token,
      body: {
        characterId: character.id,
        inventoryItemId: twoHandItem.id,
        equipSlot: 'weapon_2hand',
      },
    });
    assert.equal(twoHandConflict.status, 409);
    assert.equal(twoHandConflict.data.error.code, 'WEAPON_SLOT_CONFLICT');

    const secondTarget = app.hub
      .ensureMobRuntime(activeConnection(app, character.id).runtime)
      .queryNear(
        activeConnection(app, character.id).entity.x,
        activeConnection(app, character.id).entity.y,
        650,
      )
      .find(
        (mob) => mob.id !== nextTarget.id
          && isMobHostile(activeConnection(app, character.id).character, mob.mobId),
      );
    assert.ok(secondTarget, '应存在第二名可击杀的敌对 Mob');
    placeConnectionNear(app, character.id, secondTarget.id);
    const beforeSecondKill = app.database.getCharacter(character.id);
    const inventoryBeforeSecondKill = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    randomValue = 0.1;
    let secondTargetDefeated = false;
    for (let attempt = 0; attempt < 12 && !secondTargetDefeated; attempt += 1) {
      currentNow += 1_000;
      reconnected.discard('combat.event');
      reconnected.send('combat.attack', { targetId: secondTarget.id });
      const event = await reconnected.waitFor(
        'combat.event',
        (message) => message.payload.kind === 'basic'
          && message.payload.targetId === secondTarget.id
          && message.payload.at === currentNow,
      );
      secondTargetDefeated = event.payload.defeated;
    }
    assert.equal(secondTargetDefeated, true);
    const secondReward = await reconnected.waitFor(
      'combat.reward',
      (message) => message.payload.mobId === secondTarget.mobId
        && message.payload.at === currentNow,
    );
    assert.equal(
      secondReward.payload.goldTotal,
      beforeSecondKill.gold + secondReward.payload.gold,
    );
    assert.equal(secondReward.payload.xp, 8);
    assert.equal(secondReward.payload.level, 2);
    assert.equal(secondReward.payload.xpTotal, 8);
    assert.equal(secondReward.payload.leveledUp, false);
    assert.equal(secondReward.payload.levelUps.length, 0);
    assert.equal(secondReward.payload.skillPointsAwarded, 0);
    assert.equal(secondReward.payload.skillPoints, 0);
    assert.ok(
      secondReward.payload.skippedDrops.some(
        (drop) => drop.reason === 'INVENTORY_FULL',
      ),
      '背包接近满格时应跳过超额掉落实例而仍结算经验与金币',
    );
    assert.equal(
      secondReward.payload.player.gold,
      secondReward.payload.goldTotal,
    );
    const inventoryAfterSecondKill = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.ok(inventoryAfterSecondKill.data.items.length <= config.inventorySlots);
    assert.ok(
      inventoryAfterSecondKill.data.items.length
        >= inventoryBeforeSecondKill.data.items.length,
    );

    const persistedBeforeFinalReconnect = app.database.getCharacter(character.id);
    const inventoryBeforeFinalReconnect = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    await reconnected.close();
    sockets.splice(sockets.indexOf(reconnected), 1);
    await waitUntil(() => activeConnection(app, character.id) === undefined);

    ticket = await issueTicket(baseUrl, token, character.id);
    const finalSocket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(finalSocket);
    const finalReady = await finalSocket.ready;
    assert.equal(finalReady.payload.world.id, persistedBeforeFinalReconnect.worldId);
    assert.equal(finalReady.payload.player.level, persistedBeforeFinalReconnect.level);
    assert.equal(finalReady.payload.player.xp, persistedBeforeFinalReconnect.xp);
    assert.equal(finalReady.payload.player.gold, persistedBeforeFinalReconnect.gold);
    assert.equal(
      finalReady.payload.player.combatStats.armor,
      baselineStats.armor,
    );
    assert.ok(
      finalReady.payload.player.learnedSkills.some((skill) => skill.skillId === 39),
    );
    assert.ok(
      Math.abs(finalReady.payload.self.x - persistedBeforeFinalReconnect.x) <= 0.01,
    );
    assert.ok(
      Math.abs(finalReady.payload.self.y - persistedBeforeFinalReconnect.y) <= 0.01,
    );

    const finalInventory = await request(
      baseUrl,
      `/api/inventory?characterId=${character.id}`,
      { token },
    );
    assert.equal(finalInventory.status, 200);
    assert.deepEqual(
      finalInventory.data.items.map((item) => [item.id, item.equippedSlot]),
      inventoryBeforeFinalReconnect.data.items.map((item) => [item.id, item.equippedSlot]),
    );
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('跨图传送执行邻接、票券消费与在途锁校验，多跳无计时冷却并在重连后保留目标 Zone 与落点', async () => {
  let currentNow = 1_800_200_000_000;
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
    const registration = await register(baseUrl, 'travel_network_tester');
    const token = registration.token;
    const village = getStarterVillages()[1];
    const character = await createKnight(baseUrl, token, {
      name: '辽野旅人',
      raceId: 2,
    });

    let ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, '299');
    assert.equal(ready.payload.world.starterVillage.villageName, '维奥瓦');
    assert.equal(ready.payload.travel.node.id, '299');
    assert.deepEqual(
      ready.payload.travel.neighbors.map((node) => node.id),
      getTravelNeighbors('299').map((node) => node.id),
    );
    assert.equal(ready.payload.travel.node.arrival.x, village.spawn.x);
    assert.equal(ready.payload.travel.node.arrival.y, village.spawn.y);

    for (const [destination, code] of [
      ['9999', 'DESTINATION_ZONE_NOT_PLAYABLE'],
      ['299', 'ALREADY_THERE'],
      ['520', 'TRAVEL_NOT_ADJACENT'],
    ]) {
      socket.discard('error');
      socket.send('world.travel', { worldId: destination });
      const error = await socket.waitFor('error');
      assert.equal(error.payload.code, code);
    }

    const travelSequence = ['499', '199', '599', '199', '499', '299'];
    let previousArrival = { x: character.x, y: character.y };
    for (const [index, destination] of travelSequence.entries()) {
      if (index === 2) {
        const persistedBeforeMissingTicket = app.database.getCharacter(
          character.id,
        );
        const inventoryBeforeMissingTicket = app.database.getInventory(
          character.id,
        );
        assert.equal(persistedBeforeMissingTicket.worldId, '199');
        assert.equal(ticketRows(app, character.id, 2031).length, 0);
        socket.discard('error');
        socket.discard('travel.arrived');
        socket.send('world.travel', { worldId: '599' });
        const missingTicket = await socket.waitFor('error');
        assert.equal(missingTicket.payload.code, 'TRAVEL_TICKET_MISSING');
        const persistedAfterMissingTicket = app.database.getCharacter(
          character.id,
        );
        assert.equal(persistedAfterMissingTicket.worldId, '199');
        assert.ok(
          Math.abs(
            persistedAfterMissingTicket.x - persistedBeforeMissingTicket.x,
          ) <= 0.01,
        );
        assert.ok(
          Math.abs(
            persistedAfterMissingTicket.y - persistedBeforeMissingTicket.y,
          ) <= 0.01,
        );
        assert.deepEqual(
          app.database.getInventory(character.id),
          inventoryBeforeMissingTicket,
        );
        assert.equal(
          activeConnection(app, character.id).runtime.world.id,
          '199',
        );
        assert.equal(activeConnection(app, character.id).translocate, null);
        addTickets(app, character.id, [['2031', 2], ['2030', 1]]);
        assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 2);
        assert.equal(ticketRows(app, character.id, 2030)[0].quantity, 1);
      }

      let restoreTeleport = null;
      let nestedAttempted = false;
      if (index === 2) {
        const connection = activeConnection(app, character.id);
        assert.ok(connection);
        const originalTeleport = app.database.teleportCharacter;
        const boundTeleport = originalTeleport.bind(app.database);
        app.database.teleportCharacter = (...args) => {
          if (!nestedAttempted) {
            nestedAttempted = true;
            app.hub.handleTravel(connection, { worldId: '599' });
          }
          return boundTeleport(...args);
        };
        restoreTeleport = () => {
          app.database.teleportCharacter = originalTeleport;
        };
      }

      try {
        socket.discard('error');
        socket.discard('travel.arrived');
        socket.send('world.travel', { worldId: destination });
        const arrived = await socket.waitFor(
          'travel.arrived',
          (message) => message.payload.world.id === destination,
        );
        assert.equal(arrived.payload.selfId, character.id);
        assert.equal(arrived.payload.world.id, destination);
        assert.equal(arrived.payload.travel.node.id, destination);
        assert.deepEqual(
          arrived.payload.travel.neighbors.map((node) => node.id),
          getTravelNeighbors(destination).map((node) => node.id),
        );
        assert.equal(arrived.payload.player.level, ready.payload.player.level);
        assert.ok(Array.isArray(arrived.payload.mobs));
        if (destination === '599') {
          const islandNeighbor = arrived.payload.travel.neighbors.find(
            (neighbor) => neighbor.id === '199',
          );
          assert.equal(islandNeighbor.direction.ticket.required, true);
          assert.equal(islandNeighbor.direction.ticket.needItemId, 2030);
          assert.equal(
            islandNeighbor.direction.ticket.runtimePolicy,
            TICKET_RUNTIME_POLICY,
          );
        }
      } finally {
        restoreTeleport?.();
      }

      if (index === 2) {
        const inFlight = await socket.waitFor(
          'error',
          (message) => message.payload.code === 'TRAVEL_IN_FLIGHT',
        );
        assert.equal(inFlight.payload.code, 'TRAVEL_IN_FLIGHT');
        assert.equal(nestedAttempted, true);
        assert.equal(activeConnection(app, character.id).translocate, null);
        assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);
        assert.equal(ticketRows(app, character.id, 2030)[0].quantity, 1);
      } else if (index === 3) {
        assert.equal(ticketRows(app, character.id, 2030).length, 0);
        assert.equal(ticketRows(app, character.id, 2031)[0].quantity, 1);
      }

      const persisted = app.database.getCharacter(character.id);
      assert.equal(persisted.worldId, destination);
      const world = WORLDS.get(destination);
      assert.ok(canOccupy(world, persisted.x, persisted.y, config.characterRadius));
      assert.ok(persisted.x >= 0 && persisted.x <= world.width);
      assert.ok(persisted.y >= 0 && persisted.y <= world.height);
      const listed = await request(
        baseUrl,
        `/api/characters?worldId=${destination}`,
        { token },
      );
      assert.equal(listed.status, 200);
      assert.ok(listed.data.characters.some((item) => item.id === character.id));
      previousArrival = { x: persisted.x, y: persisted.y };
    }

    const dbAfterTravel = app.database.getCharacter(character.id);
    await socket.close();
    sockets.splice(sockets.indexOf(socket), 1);
    await waitUntil(() => activeConnection(app, character.id) === undefined);

    ticket = await issueTicket(baseUrl, token, character.id);
    const reconnected = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(reconnected);
    const readyAfterTravel = await reconnected.ready;
    assert.equal(readyAfterTravel.payload.world.id, '299');
    assert.equal(readyAfterTravel.payload.travel.node.villageName, '维奥瓦');
    assert.ok(
      Math.abs(readyAfterTravel.payload.self.x - previousArrival.x) <= 0.01,
    );
    assert.ok(
      Math.abs(readyAfterTravel.payload.self.y - previousArrival.y) <= 0.01,
    );
    assert.equal(readyAfterTravel.payload.player.hp, dbAfterTravel.hp);
    assert.equal(readyAfterTravel.payload.player.maxHp, dbAfterTravel.maxHp);
    assert.equal(readyAfterTravel.payload.player.mp, dbAfterTravel.mp);
    assert.equal(readyAfterTravel.payload.player.sp, dbAfterTravel.sp);
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});

test('从新手村沿相邻传送阵可逐站抵达全部 17 张地图，并在当前地图安全点复活', async () => {
  let currentNow = 1_800_400_000_000;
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
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];

  try {
    const registration = await register(baseUrl, 'travel_all_maps');
    const token = registration.token;
    const village = getStarterVillages()[0];
    const character = await createKnight(baseUrl, token, {
      name: '全图旅人',
      starterVillageId: village.id,
    });
    const ticket = await issueTicket(baseUrl, token, character.id);
    const socket = new SocketClient(websocketUrl, ticket.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, village.zoneId);
    assert.equal(ready.payload.travel.node.starterVillage, true);
    addTickets(app, character.id, [['2031', 1], ['2030', 1]]);

    const network = getTravelNetwork();
    const { steps, visited } = buildCoverageTravelSteps(village.zoneId);
    assert.equal(network.nodes.length, 17);
    assert.equal(steps.length, (network.nodes.length - 1) * 2);
    assert.deepEqual(
      [...visited].sort((left, right) => Number(left) - Number(right)),
      network.nodes
        .map((node) => node.id)
        .sort((left, right) => Number(left) - Number(right)),
    );

    let currentZoneId = village.zoneId;
    const arrivedZones = new Set([currentZoneId]);
    for (const step of steps) {
      assert.equal(step.from, currentZoneId);
      assert.ok(
        getTravelNeighbors(currentZoneId).some((neighbor) => neighbor.id === step.to),
        `Zone ${currentZoneId} 应直接邻接 Zone ${step.to}`,
      );
      socket.discard('travel.arrived');
      socket.send('world.travel', { worldId: step.to });
      const arrived = await socket.waitFor(
        'travel.arrived',
        (message) => message.payload.world.id === step.to,
      );
      currentZoneId = step.to;
      arrivedZones.add(currentZoneId);
      assert.equal(arrived.payload.selfId, character.id);
      assert.equal(arrived.payload.travel.node.id, currentZoneId);
      assert.equal(
        app.database.getCharacter(character.id).worldId,
        currentZoneId,
      );
      currentNow += 1_600;
    }
    assert.equal(arrivedZones.size, network.nodes.length);
    assert.equal(currentZoneId, village.zoneId);
    assert.equal(ticketRows(app, character.id, 2031).length, 0);
    assert.equal(ticketRows(app, character.id, 2030).length, 0);

    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '499' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload.world.id === '499',
    );
    currentNow += 1_600;

    const connection = activeConnection(app, character.id);
    assert.ok(connection);
    const world = WORLDS.get('499');
    let departure = { x: world.spawn.x, y: world.spawn.y };
    for (let attempt = 0; attempt <= 24; attempt += 1) {
      const candidate = {
        x: world.width * (1 / 3 + (attempt % 5) * 0.08),
        y: world.height * (1 / 3 + Math.floor(attempt / 5) * 0.08),
      };
      if (
        canOccupy(world, candidate.x, candidate.y, config.characterRadius)
        && Math.hypot(
          candidate.x - world.spawn.x,
          candidate.y - world.spawn.y,
        ) > 300
      ) {
        departure = candidate;
        break;
      }
    }
    connection.entity.x = departure.x;
    connection.entity.y = departure.y;
    connection.entity.dirX = 0;
    connection.entity.dirY = 0;
    app.database.saveCharacterPosition(character.id, departure.x, departure.y);

    app.hub.handlePlayerDeath(
      connection,
      { id: 999999, name: '国界守卫', mobId: 1 },
      { damage: 999 },
      currentNow,
    );
    const died = await socket.waitFor('player.died');
    assert.equal(died.payload.player.dead, true);
    assert.equal(died.payload.cause.attackerName, '国界守卫');

    socket.discard('player.respawned');
    const respawnPromise = socket.waitFor('player.respawned');
    app.hub.respawnConnection(connection, {
      reason: 'manual',
      now: currentNow,
    });
    const respawned = await respawnPromise;
    assert.equal(respawned.payload.worldId, '499');
    assert.equal(respawned.payload.reason, 'manual');
    assert.equal(respawned.payload.hp, respawned.payload.player.maxHp);
    assert.ok(
      canOccupy(world, respawned.payload.x, respawned.payload.y, config.characterRadius),
    );
    assert.ok(
      Math.hypot(
        respawned.payload.x - world.spawn.x,
        respawned.payload.y - world.spawn.y,
      ) <= 720,
      '死亡后应回到当前非新手村地图的安全出生点附近',
    );
    assert.ok(
      Math.hypot(
        respawned.payload.x - departure.x,
        respawned.payload.y - departure.y,
      ) > 100,
      '死亡后不应留在死亡发生位置',
    );
    const persisted = app.database.getCharacter(character.id);
    assert.equal(persisted.worldId, '499');
    assert.ok(Math.abs(persisted.x - respawned.payload.x) <= 0.01);
    assert.ok(Math.abs(persisted.y - respawned.payload.y) <= 0.01);
    assert.equal(persisted.hp, respawned.payload.player.maxHp);
  } finally {
    await closeSockets(sockets);
    await delay(20);
    await app.close();
  }
});
