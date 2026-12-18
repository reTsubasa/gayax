import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { buildCombatArtPlan } from '../src/combat-art.js';
import { config } from '../src/config.js';
import { GameDatabase } from '../src/db.js';
import { getMob, getSkill } from '../src/game-data.js';
import {
  isMobHostile,
  prepareSkillCast,
  resolveE99DirectionCheck,
} from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { canOccupy } from '../src/worlds.js';

const TEST_SKILL_ID = 59;
const TEST_ART_ID = 5841;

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
  assert.ok(connection);
  const runtime = connection.runtime;
  const mobRuntime = app.hub.ensureMobRuntime(runtime);
  const target = mobRuntime.getEntity(targetId);
  assert.ok(target, `目标 ${targetId} 应存在`);
  const placement = findPlacementNear(runtime.world, target);
  connection.entity.x = placement.x;
  connection.entity.y = placement.y;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  connection.entity.heading = resolveE99DirectionCheck({
    attacker: { x: placement.x, y: placement.y, heading: 0 },
    target: { x: target.x, y: target.y },
    heading: 0,
    myDir: 1,
  }).rawDirection;
  app.database.saveCharacterPosition(characterId, placement.x, placement.y);
  return mobRuntime;
}

function nearestHostileTarget(app, characterId, maxDistance = 650) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection);
  const target = app.hub
    .ensureMobRuntime(connection.runtime)
    .queryNear(connection.entity.x, connection.entity.y, maxDistance)
    .find((mob) => (
      Number(mob.hp ?? 1) > 0
      && isMobHostile(connection.character, mob.mobId)
    ));
  assert.ok(target, '附近应存在可攻击的敌对 Mob');
  return target;
}

function collectLearnedArtIds(character) {
  const slots = character?.initialState?.spellbook?.slots ?? [];
  return slots.flatMap((slot) => (
    Array.isArray(slot?.spellIds) ? slot.spellIds : []
  ));
}

function runtimeState(character, overrides = {}) {
  const {
    skillCooldowns,
    ...rest
  } = overrides;
  return {
    worldId: character.worldId,
    x: character.x,
    y: character.y,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: character.mp,
    maxMp: character.maxMp,
    sp: character.sp,
    maxSp: character.maxSp,
    level: character.level,
    xp: character.xp,
    skillXp: character.skillXp,
    skillXpPortion: character.skillXpPortion,
    gold: character.gold,
    skillPoints: character.skillPoints,
    learnedSkills: character.learnedSkills,
    ...(skillCooldowns === undefined ? {} : { skillCooldowns }),
    ...rest,
  };
}

async function createHarness(label, { connect = true } = {}) {
  let currentNow = 1_801_000_000_000;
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
  const characterName = `W022${label.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}`;
  let token;
  let character;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: `w022_${label}`,
        displayName: `W022 ${label}`,
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    token = registration.data.token;
    const village = getStarterVillages()[0];
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: characterName,
        color: '#65d6c4',
        raceId: 1,
        classId: 2,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: village.id,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    character = created.data.character;
  } catch (error) {
    await app.close();
    throw error;
  }

  async function connectSocket({ learnSkill = true } = {}) {
    const issued = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: character.id },
    });
    assert.equal(issued.status, 201, JSON.stringify(issued.data));
    const socket = new SocketClient(websocketUrl, issued.data.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    if (learnSkill) {
      socket.discard('skill.learned');
      socket.discard('player.updated');
      socket.send('skill.learn', { skillId: TEST_SKILL_ID });
      const learned = await socket.waitFor(
        'skill.learned',
        (message) => message.payload.skill.id === TEST_SKILL_ID,
      );
      assert.equal(learned.payload.skill.id, TEST_SKILL_ID);
      socket.discard('player.updated');
      socket.discard('world.snapshot');
      socket.discard('error');
    }
    return { socket, ready };
  }

  const harness = {
    app,
    baseUrl,
    websocketUrl,
    token,
    character,
    sockets,
    getNow: () => currentNow,
    advanceNow(milliseconds) {
      currentNow += milliseconds;
      return currentNow;
    },
    connectSocket,
    async close() {
      for (const socket of sockets.reverse()) {
        await socket.close();
      }
      await app.close();
    },
  };
  if (connect) {
    const opened = await connectSocket();
    harness.socket = opened.socket;
    harness.ready = opened.ready;
    harness.connection = activeConnection(app, character.id);
    assert.ok(harness.connection);
  }
  return harness;
}

function buildPreparedSkillCast(harness, target, overrides = {}) {
  const { connection, app, getNow } = harness;
  const targetSnapshot = {
    ...target,
    attackable: true,
    hostile: true,
  };
  const prepared = prepareSkillCast({
    character: connection.character,
    attacker: {
      ...connection.entity,
      ...connection.combatStats,
      skillCooldowns: { ...connection.entity.skillCooldowns },
    },
    target: targetSnapshot,
    skill: getSkill(TEST_SKILL_ID),
    learnedSkills: connection.entity.learnedSkills,
    now: getNow(),
    artId: TEST_ART_ID,
  });
  assert.equal(
    prepared.ok,
    true,
    JSON.stringify({
      code: prepared.code,
      message: prepared.message,
      artId: prepared.artId,
    }),
  );
  assert.equal(prepared.artId, TEST_ART_ID);
  return {
    ...prepared,
    ...overrides,
  };
}

function startPendingSkillCast(
  harness,
  target,
  {
    castingTimeMs = 1_000,
    preparedOverrides = {},
    startedAt = harness.getNow(),
  } = {},
) {
  const { app, connection } = harness;
  const prepared = buildPreparedSkillCast(harness, target, {
    castingTimeMs,
    ...preparedOverrides,
  });
  const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
  const targetContext = {
    mobRuntime,
    target,
    mob: getMob(target.mobId),
  };
  const learnedArtIds = collectLearnedArtIds(connection.character);
  const artRequest = {
    skillId: TEST_SKILL_ID,
    classId: connection.character.classId,
    skillLevel: prepared.skillLevel,
    artId: TEST_ART_ID,
    learnedArtIds,
  };
  const artPlan = buildCombatArtPlan(artRequest, {
    distance: prepared.distance,
    effectKind: 'damage',
  });
  const pending = app.hub.createPendingSkillCast(connection, {
    prepared,
    skill: getSkill(TEST_SKILL_ID),
    skillId: TEST_SKILL_ID,
    targetContext,
    artRequest,
    artPlan: artPlan?.ok === true ? artPlan : null,
    startedAt,
  });
  assert.ok(pending, '应创建待施法状态');
  return {
    pending,
    prepared,
    targetContext,
    artRequest,
    artPlan,
  };
}

async function waitForCondition(predicate, timeoutMs = 1_500) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) {
      throw new Error('等待条件超时');
    }
    await delay(10);
  }
}

test('W022 旧库迁移、冷却过滤与运行态写回可往返', () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'gayax-w022-db-'));
  const dbPath = path.join(directory, 'legacy.sqlite');
  let database = null;
  try {
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        display_name TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        disabled INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        world_id TEXT NOT NULL,
        name TEXT NOT NULL COLLATE NOCASE,
        color TEXT NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        xp INTEGER NOT NULL DEFAULT 0,
        hp INTEGER NOT NULL DEFAULT 100,
        max_hp INTEGER NOT NULL DEFAULT 100,
        gold INTEGER NOT NULL DEFAULT 0,
        version INTEGER NOT NULL DEFAULT 1,
        saved_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE(world_id, name)
      );
      INSERT INTO users
        (id, username, display_name, password_salt, password_hash, created_at)
        VALUES (1, 'legacy_w022', 'Legacy W022', 'salt', 'hash', 1);
      INSERT INTO characters
        (id, user_id, world_id, name, color, x, y, level, xp, hp, max_hp,
         gold, saved_at, created_at)
        VALUES (1, 1, '199', '旧角色W022', '#fff', 10, 20, 1, 3, 100, 100,
                0, 1, 1);
    `);
    legacy.close();

    database = new GameDatabase(dbPath);
    const columns = database.db
      .prepare('PRAGMA table_info(characters)')
      .all()
      .map((row) => row.name);
    assert.ok(columns.includes('skill_cooldowns_json'));
    const migrated = database.getCharacter(1);
    assert.deepEqual(migrated.skillCooldowns, {});

    const now = 1_801_000_000_000;
    database.saveCharacterRuntime(1, runtimeState(migrated, {
      mp: 60,
      maxMp: 80,
      sp: 45,
      maxSp: 70,
      skillCooldowns: {
        5841: now + 5_000,
        5850: 0,
        5842: -1,
        abc: now + 5_000,
        '0': now + 5_000,
        '6040': { invalid: true },
      },
    }));
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {
      5841: now + 5_000,
    });

    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 44,
      }),
    );
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {
      5841: now + 5_000,
    });

    database.updateCharacterRuntimeInTransaction(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 43,
        skillCooldowns: {
          6034: now + 7_000,
          '2.5': now + 7_000,
        },
      }),
      now + 1,
    );
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {
      6034: now + 7_000,
    });

    database.applyCombatReward(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 42,
        skillCooldowns: { 6040: now + 8_000 },
      }),
      [],
      {},
      24,
    );
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {
      6040: now + 8_000,
    });

    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), {
        skillCooldowns: {},
      }),
    );
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {});

    database.db
      .prepare('UPDATE characters SET skill_cooldowns_json = ? WHERE id = 1')
      .run('{broken');
    assert.deepEqual(database.getCharacter(1).skillCooldowns, {});

    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 41,
        skillCooldowns: { 5841: now + 9_000 },
      }),
    );
    database.close();
    database = new GameDatabase(dbPath);
    const reopened = database.getCharacter(1);
    assert.equal(reopened.sp, 41);
    assert.deepEqual(reopened.skillCooldowns, { 5841: now + 9_000 });
  } finally {
    database?.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('W022 重连时仅保留合法未过期冷却并随运行态写回', async () => {
  const harness = await createHarness('cooldown_reconnect', { connect: false });
  try {
    const now = harness.getNow();
    const futureReadyAt = now + 10_000;
    const stored = harness.app.database.getCharacter(harness.character.id);
    harness.app.database.saveCharacterRuntime(
      harness.character.id,
      runtimeState(stored, {
        skillCooldowns: {
          5841: futureReadyAt,
          5842: now - 1,
          5850: 0,
          '0': futureReadyAt,
          '-1': futureReadyAt,
          abc: futureReadyAt,
          '1e3': futureReadyAt,
          6034: 'invalid',
        },
      }),
    );
    assert.deepEqual(
      harness.app.database.getCharacter(harness.character.id).skillCooldowns,
      {
        5841: futureReadyAt,
        5842: now - 1,
      },
    );

    const first = await harness.connectSocket({ learnSkill: false });
    let connection = activeConnection(harness.app, harness.character.id);
    assert.deepEqual(first.ready.payload.player.skillCooldowns, {
      5841: futureReadyAt,
    });
    assert.deepEqual(connection.entity.skillCooldowns, {
      5841: futureReadyAt,
    });
    await first.socket.close();
    await waitForCondition(
      () => !activeConnection(harness.app, harness.character.id),
    );
    assert.deepEqual(
      harness.app.database.getCharacter(harness.character.id).skillCooldowns,
      { 5841: futureReadyAt },
    );

    const second = await harness.connectSocket({ learnSkill: false });
    assert.deepEqual(second.ready.payload.player.skillCooldowns, {
      5841: futureReadyAt,
    });
    await second.socket.close();
    await waitForCondition(
      () => !activeConnection(harness.app, harness.character.id),
    );

    harness.advanceNow(10_001);
    const third = await harness.connectSocket({ learnSkill: false });
    connection = activeConnection(harness.app, harness.character.id);
    assert.deepEqual(third.ready.payload.player.skillCooldowns, {});
    assert.deepEqual(connection.entity.skillCooldowns, {});
  } finally {
    await harness.close();
  }
});

test('W022 显式 Art 走 pending→cast_body→cleanup，施法中互斥且完成才扣 MP/SP', async () => {
  const harness = await createHarness('cast_lifecycle');
  try {
    const { app, socket, connection } = harness;
    const target = nearestHostileTarget(app, harness.character.id);
    placeConnectionNear(app, harness.character.id, target.id);
    const targetHpBefore = target.hp;
    const startedAt = harness.getNow();
    const mpBefore = connection.entity.mp;
    const spBefore = connection.entity.sp;
    assert.ok(mpBefore >= 11);
    assert.ok(spBefore > 0);

    const started = startPendingSkillCast(harness, target, {
      castingTimeMs: 1_000,
      preparedOverrides: { mpCost: 11 },
      startedAt,
    });
    const { pending } = started;
    assert.equal(pending.phase, 'pending');
    assert.equal(connection.castPhase, 'pending');
    assert.equal(connection.entity.pendingCastId, pending.id);
    assert.equal(pending.artId, TEST_ART_ID);
    assert.equal(connection.entity.mp, mpBefore);
    assert.equal(connection.entity.sp, spBefore);
    assert.deepEqual(connection.entity.skillCooldowns, {});
    assert.deepEqual(
      app.database.getCharacter(harness.character.id).skillCooldowns,
      {},
    );

    for (const [type, payload] of [
      [
        'combat.skill',
        {
          targetId: target.id,
          skillId: TEST_SKILL_ID,
          artId: TEST_ART_ID,
        },
      ],
      ['combat.attack', { targetId: target.id }],
      ['world.travel', { worldId: '199' }],
    ]) {
      socket.discard('error');
      socket.send(type, payload);
      const error = await socket.waitFor(
        'error',
        (message) => message.payload.code === 'CAST_IN_PROGRESS',
      );
      assert.equal(error.payload.code, 'CAST_IN_PROGRESS');
    }
    assert.equal(connection.entity.mp, mpBefore);
    assert.equal(connection.entity.sp, spBefore);
    assert.equal(app.hub.completePendingSkillCast(connection, startedAt + 999), false);
    assert.equal(connection.pendingCast, pending);

    let observedDispatchPhase = null;
    let observedPendingPhase = null;
    const dispatch = app.hub.dispatchPendingSkillCast.bind(app.hub);
    app.hub.dispatchPendingSkillCast = (...args) => {
      observedDispatchPhase = connection.castPhase;
      observedPendingPhase = pending.phase;
      return dispatch(...args);
    };

    const completedAt = harness.advanceNow(1_000);
    socket.discard('combat.event');
    const processed = app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: completedAt,
    });
    assert.equal(processed, 1);
    const event = await socket.waitFor(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.skillId === TEST_SKILL_ID
        && message.payload.at === completedAt
      ),
    );

    assert.equal(observedDispatchPhase, 'cast_body');
    assert.equal(observedPendingPhase, 'cast_body');
    assert.equal(event.payload.artId, TEST_ART_ID);
    assert.equal(event.payload.mpBefore, mpBefore);
    assert.equal(event.payload.mpCost, 11);
    assert.equal(event.payload.mpAfter, mpBefore - 11);
    assert.equal(event.payload.spBefore, spBefore);
    assert.equal(event.payload.spCost, preparedSpCost(started.prepared));
    assert.equal(
      event.payload.spAfter,
      spBefore - event.payload.spCost,
    );
    assert.equal(event.payload.spDebited, true);
    assert.equal(event.payload.cooldownKey, TEST_ART_ID);
    assert.equal(event.payload.nextReadyAt, completedAt + 20_000);
    assert.deepEqual(event.payload.lifecycle, {
      pendingAt: startedAt,
      castBodyAt: completedAt,
      castingTimeMs: 1_000,
      cleanupAfterDispatch: true,
    });
    assert.equal(event.payload.artPlan.selectionSource, 'explicit');
    assert.ok(target.hp < targetHpBefore);
    assert.equal(connection.entity.mp, event.payload.mpAfter);
    assert.equal(connection.entity.sp, event.payload.spAfter);
    assert.equal(connection.entity.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
    assert.equal(connection.entity.skillCooldowns[TEST_SKILL_ID], undefined);
    assert.equal(connection.pendingCast, null);
    assert.equal(connection.castPhase, null);
    assert.equal(connection.entity.pendingCastId, undefined);
    assert.equal(pending.phase, 'cleanup');
    assert.equal(connection.lastCastCleanup.reason, 'completed');
    assert.equal(connection.lastCastCleanup.resourcesCommitted, true);
    const persisted = app.database.getCharacter(harness.character.id);
    assert.equal(persisted.mp, event.payload.mpAfter);
    assert.equal(persisted.sp, event.payload.spAfter);
    assert.equal(persisted.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
    assert.equal(persisted.skillCooldowns[TEST_SKILL_ID], undefined);
    assert.equal(app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: completedAt + 1,
    }), 0);
    assert.equal(connection.entity.sp, event.payload.spAfter);
  } finally {
    await harness.close();
  }
});

function preparedSpCost(prepared) {
  assert.ok(prepared.spCost > 0);
  return prepared.spCost;
}

test('W022 cast_body 资源不足时不部分扣 MP/SP、不设冷却并清理待施法', async () => {
  const harness = await createHarness('cast_body_cost_fail');
  try {
    const { app, socket, connection } = harness;
    const target = nearestHostileTarget(app, harness.character.id);
    placeConnectionNear(app, harness.character.id, target.id);
    const mpBefore = connection.entity.mp;
    const spBefore = connection.entity.sp;
    startPendingSkillCast(harness, target, {
      castingTimeMs: 500,
      preparedOverrides: {
        mpCost: 11,
        spCost: spBefore + 1,
      },
    });
    socket.discard('error');
    socket.discard('combat.event');
    const completedAt = harness.advanceNow(500);
    assert.equal(app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: completedAt,
    }), 1);
    const error = await socket.waitFor(
      'error',
      (message) => message.payload.code === 'INSUFFICIENT_SP',
    );
    assert.equal(error.payload.code, 'INSUFFICIENT_SP');
    assert.equal(connection.entity.mp, mpBefore);
    assert.equal(connection.entity.sp, spBefore);
    assert.deepEqual(connection.entity.skillCooldowns, {});
    assert.equal(connection.lastCastCleanup.reason, 'INSUFFICIENT_SP');
    assert.equal(connection.lastCastCleanup.resourcesCommitted, false);
    assert.equal(
      socket.queue.some((message) => message.type === 'combat.event'),
      false,
    );
    const persisted = app.database.getCharacter(harness.character.id);
    assert.equal(persisted.mp, mpBefore);
    assert.equal(persisted.sp, spBefore);
    assert.deepEqual(persisted.skillCooldowns, {});
  } finally {
    await harness.close();
  }
});

test('W022 派发失败不退款、仍进入 ArtID 冷却并清理未决状态', async () => {
  const harness = await createHarness('dispatch_fail');
  try {
    const { app, socket, connection } = harness;
    const target = nearestHostileTarget(app, harness.character.id);
    placeConnectionNear(app, harness.character.id, target.id);
    const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
    const mpBefore = connection.entity.mp;
    const spBefore = connection.entity.sp;
    const { pending, prepared } = startPendingSkillCast(harness, target, {
      castingTimeMs: 500,
      preparedOverrides: { mpCost: 11 },
    });
    assert.equal(pending.resourcesCommitted, false);
    assert.equal(mobRuntime.killEntity(target.id, harness.getNow()), true);
    socket.discard('error');
    socket.discard('combat.event');

    const completedAt = harness.advanceNow(500);
    assert.equal(app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: completedAt,
    }), 1);
    const error = await socket.waitFor(
      'error',
      (message) => message.payload.code === 'MOB_NOT_FOUND',
    );
    const event = await socket.waitFor(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === completedAt
      ),
    );
    assert.equal(error.payload.code, 'MOB_NOT_FOUND');
    assert.equal(event.payload.stage, 'dispatch');
    assert.equal(event.payload.code, 'MOB_NOT_FOUND');
    assert.equal(event.payload.hit, false);
    assert.equal(event.payload.missed, true);
    assert.equal(event.payload.damage, 0);
    assert.equal(event.payload.mpBefore, mpBefore);
    assert.equal(event.payload.mpAfter, mpBefore - 11);
    assert.equal(event.payload.spBefore, spBefore);
    assert.equal(event.payload.spAfter, spBefore - prepared.spCost);
    assert.equal(event.payload.spDebited, true);
    assert.equal(event.payload.cooldownKey, TEST_ART_ID);
    assert.equal(event.payload.nextReadyAt, completedAt + 20_000);
    assert.equal(connection.entity.mp, event.payload.mpAfter);
    assert.equal(connection.entity.sp, event.payload.spAfter);
    assert.equal(connection.entity.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
    assert.equal(connection.entity.skillCooldowns[TEST_SKILL_ID], undefined);
    assert.equal(connection.pendingCast, null);
    assert.equal(connection.lastCastCleanup.reason, 'dispatch_failed');
    assert.equal(connection.lastCastCleanup.resourcesCommitted, true);
    const persisted = app.database.getCharacter(harness.character.id);
    assert.equal(persisted.mp, event.payload.mpAfter);
    assert.equal(persisted.sp, event.payload.spAfter);
    assert.equal(persisted.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
  } finally {
    await harness.close();
  }
});

test('W022 未命中与零伤害不调用 damageEntity，但完成资源结算与 ArtID 冷却', async (t) => {
  await t.test('未命中', async () => {
    const harness = await createHarness('skill_miss');
    try {
      const { app, socket, connection } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      mobRuntime.getEntity(target.id).addMissTerm = 1_000;
      const targetHpBefore = mobRuntime.getEntity(target.id).hp;
      const mpBefore = connection.entity.mp;
      const spBefore = connection.entity.sp;
      let damageEntityCalls = 0;
      const originalDamageEntity = mobRuntime.damageEntity.bind(mobRuntime);
      mobRuntime.damageEntity = (...args) => {
        damageEntityCalls += 1;
        return originalDamageEntity(...args);
      };
      const now = harness.getNow();
      socket.discard('combat.event');
      socket.discard('error');
      socket.send('combat.skill', {
        targetId: target.id,
        skillId: TEST_SKILL_ID,
        artId: TEST_ART_ID,
      });
      const event = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.skillId === TEST_SKILL_ID
          && message.payload.at === now
        ),
      );
      assert.equal(event.payload.stage, 'miss');
      assert.equal(event.payload.code, 'ATTACK_MISSED');
      assert.equal(event.payload.hit, false);
      assert.equal(event.payload.missed, true);
      assert.equal(event.payload.zeroDamage, true);
      assert.equal(event.payload.damage, 0);
      assert.equal(event.payload.spDebited, true);
      assert.equal(event.payload.spAfter, spBefore - event.payload.spCost);
      assert.equal(event.payload.cooldownKey, TEST_ART_ID);
      assert.equal(damageEntityCalls, 0);
      assert.equal(mobRuntime.getEntity(target.id).hp, targetHpBefore);
      assert.equal(connection.entity.mp, mpBefore);
      assert.equal(connection.entity.sp, event.payload.spAfter);
      assert.equal(connection.entity.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
      assert.equal(
        app.database.getCharacter(harness.character.id).sp,
        event.payload.spAfter,
      );
      assert.equal(
        socket.queue.some((message) => message.type === 'error'),
        false,
      );
    } finally {
      await harness.close();
    }
  });

  await t.test('伤害降至零', async () => {
    const harness = await createHarness('skill_zero_damage');
    try {
      const { app, connection } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      placeConnectionNear(app, harness.character.id, target.id);
      const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
      const targetHpBefore = mobRuntime.getEntity(target.id).hp;
      const mpBefore = connection.entity.mp;
      const spBefore = connection.entity.sp;
      let damageEntityCalls = 0;
      const originalDamageEntity = mobRuntime.damageEntity.bind(mobRuntime);
      mobRuntime.damageEntity = (...args) => {
        damageEntityCalls += 1;
        return originalDamageEntity(...args);
      };
      const basePrepared = buildPreparedSkillCast(harness, target);
      const zeroDamageTarget = {
        ...basePrepared.target,
        armor: 1_000_000_000,
        currentAC: 1_000_000_000,
        curAC: 1_000_000_000,
        ac: 1_000_000_000,
      };
      const { pending } = startPendingSkillCast(harness, target, {
        castingTimeMs: 400,
        preparedOverrides: {
          target: zeroDamageTarget,
        },
      });
      harness.socket.discard('combat.event');
      harness.socket.discard('error');
      const completedAt = harness.advanceNow(400);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const event = await harness.socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(event.payload.stage, 'damage');
      assert.equal(event.payload.code, 'E84_DAMAGE_REDUCED_TO_ZERO');
      assert.equal(event.payload.hit, false);
      assert.equal(event.payload.zeroDamage, true);
      assert.equal(event.payload.damage, 0);
      assert.equal(event.payload.spDebited, true);
      assert.equal(event.payload.spAfter, spBefore - event.payload.spCost);
      assert.equal(event.payload.cooldownKey, TEST_ART_ID);
      assert.equal(damageEntityCalls, 0);
      assert.equal(mobRuntime.getEntity(target.id).hp, targetHpBefore);
      assert.equal(connection.entity.mp, mpBefore);
      assert.equal(connection.entity.sp, event.payload.spAfter);
      assert.equal(pending.phase, 'cleanup');
      assert.equal(connection.lastCastCleanup.reason, 'completed');
      assert.equal(connection.lastCastCleanup.resourcesCommitted, true);
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.sp, event.payload.spAfter);
      assert.equal(persisted.skillCooldowns[TEST_ART_ID], event.payload.nextReadyAt);
      assert.equal(
        harness.socket.queue.some((message) => message.type === 'error'),
        false,
      );
    } finally {
      await harness.close();
    }
  });
});

test('W022 死亡与断线中断待施法时零扣费、无冷却并清理', async (t) => {
  await t.test('死亡', async () => {
    const harness = await createHarness('cast_death');
    try {
      const { app, connection } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      placeConnectionNear(app, harness.character.id, target.id);
      const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
      const mpBefore = connection.entity.mp;
      const spBefore = connection.entity.sp;
      const { pending } = startPendingSkillCast(harness, target, {
        castingTimeMs: 1_000,
      });
      const mob = mobRuntime.getEntity(target.id);
      assert.ok(mob);
      app.hub.handlePlayerDeath(
        connection,
        mob,
        { damage: 1 },
        harness.getNow(),
      );
      assert.equal(connection.pendingCast, null);
      assert.equal(connection.castPhase, null);
      assert.equal(connection.entity.pendingCastId, undefined);
      assert.equal(pending.phase, 'cleanup');
      assert.equal(connection.lastCastCleanup.reason, 'death');
      assert.equal(connection.lastCastCleanup.resourcesCommitted, false);
      assert.equal(connection.entity.mp, mpBefore);
      assert.equal(connection.entity.sp, spBefore);
      assert.deepEqual(connection.entity.skillCooldowns, {});
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.mp, mpBefore);
      assert.equal(persisted.sp, spBefore);
      assert.deepEqual(persisted.skillCooldowns, {});
    } finally {
      await harness.close();
    }
  });

  await t.test('断线', async () => {
    const harness = await createHarness('cast_disconnect');
    try {
      const { app, socket, connection } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      placeConnectionNear(app, harness.character.id, target.id);
      const mpBefore = connection.entity.mp;
      const spBefore = connection.entity.sp;
      const { pending } = startPendingSkillCast(harness, target, {
        castingTimeMs: 1_000,
      });
      await socket.close();
      await waitForCondition(() => connection.pendingCast === null);
      assert.equal(connection.castPhase, null);
      assert.equal(connection.entity.pendingCastId, undefined);
      assert.equal(pending.phase, 'cleanup');
      assert.equal(connection.lastCastCleanup.reason, 'disconnect');
      assert.equal(connection.lastCastCleanup.resourcesCommitted, false);
      assert.equal(connection.entity.mp, mpBefore);
      assert.equal(connection.entity.sp, spBefore);
      assert.deepEqual(connection.entity.skillCooldowns, {});
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.mp, mpBefore);
      assert.equal(persisted.sp, spBefore);
      assert.deepEqual(persisted.skillCooldowns, {});
    } finally {
      await harness.close();
    }
  });
});
