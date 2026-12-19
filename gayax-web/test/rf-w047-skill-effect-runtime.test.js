import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WebSocket } from 'ws';

import { buildCombatArtPlan } from '../src/combat-art.js';
import { config } from '../src/config.js';
import { getMob, getSkill } from '../src/game-data.js';
import {
  isMobHostile,
  prepareSkillCast,
  resolveE99DirectionCheck,
} from '../src/gameplay-engine.js';
import {
  RF_W047_DIRECT_DEFAULT_EFFECT_IDS,
  RF_W047_DIRECT_HANDLERS,
  RF_W047_EFFECT_EVENT_TYPE,
  RF_W047_MODELED_DIRECT_EFFECT_IDS,
  RF_W047_SCHEMA,
  buildRfW047FailureResult,
  classifyRfW047DirectEffect,
  planRfW047Healdmg,
  planRfW047HpDrain,
  planRfW047ManaBurn,
  planRfW047PrimaryMelee,
  planRfW047StaminaBurn,
  resolveRfW047Effect,
  resolveW047BurnHate,
  resolveW047GeneralRandom,
  resolveW047ResistDiceRoll,
  resolveW047Resistance,
  resolveW047StandardHate,
} from '../src/rf-w047-skill-effect-runtime.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { canOccupy } from '../src/worlds.js';

const TEST_SKILL_ID = 59;
const TEST_ART_ID = 5841;
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const E153_EVIDENCE_PATH = path.join(
  webRoot,
  'output',
  'reverse-e153-skill-effect-resource-numeric-static',
  'evidence.json',
);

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
  assert.ok(target);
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
  assert.ok(target);
  return target;
}

function collectLearnedArtIds(character) {
  const slots = character?.initialState?.spellbook?.slots ?? [];
  return slots.flatMap((slot) => (
    Array.isArray(slot?.spellIds) ? slot.spellIds : []
  ));
}

let harnessCounter = 0;

async function createHarness(label) {
  harnessCounter += 1;
  let currentNow = 1_805_000_000_000 + harnessCounter * 100_000;
  const observedSkillEffects = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => 0.5,
    mobAiEnabled: false,
  });
  app.hub.skillEffectObserver = (event) => {
    observedSkillEffects.push(structuredClone(event));
  };
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  const safeLabel = label.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
  const username = `w47_${safeLabel}_${harnessCounter}`.slice(0, 24);
  const characterName = `W047${harnessCounter}`;
  let token;
  let character;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: `W047 ${label}`.slice(0, 24),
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
    const issued = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: character.id },
    });
    assert.equal(issued.status, 201, JSON.stringify(issued.data));
    const socket = new SocketClient(websocketUrl, issued.data.ticket);
    sockets.push(socket);
    await socket.ready;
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
    const connection = activeConnection(app, character.id);
    assert.ok(connection);
    return {
      app,
      baseUrl,
      websocketUrl,
      token,
      character,
      socket,
      connection,
      sockets,
      observedSkillEffects,
      getNow: () => currentNow,
      advanceNow(milliseconds) {
        currentNow += milliseconds;
        return currentNow;
      },
      async close() {
        for (const activeSocket of sockets.reverse()) {
          await activeSocket.close();
        }
        await app.close();
      },
    };
  } catch (error) {
    await app.close();
    throw error;
  }
}

function startPendingCast(
  harness,
  target,
  {
    castingTimeMs = 1_000,
    overrides = {},
    targetContext = 'auto',
    startedAt = harness.getNow(),
  } = {},
) {
  const { app, connection } = harness;
  const preparedBase = prepareSkillCast({
    character: connection.character,
    attacker: {
      ...connection.entity,
      ...connection.combatStats,
      skillCooldowns: { ...connection.entity.skillCooldowns },
    },
    target: {
      ...target,
      attackable: true,
      hostile: true,
    },
    skill: getSkill(TEST_SKILL_ID),
    learnedSkills: connection.entity.learnedSkills,
    now: harness.getNow(),
    artId: TEST_ART_ID,
  });
  assert.equal(preparedBase.ok, true, JSON.stringify(preparedBase));
  const prepared = {
    ...preparedBase,
    castingTimeMs,
    ...overrides,
  };
  const mobRuntime = app.hub.ensureMobRuntime(connection.runtime);
  const resolvedTargetContext = targetContext === 'auto'
    ? {
        mobRuntime,
        target,
        mob: getMob(target.mobId),
      }
    : targetContext;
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
    effectKind: prepared.kind === 'heal' ? 'heal' : 'damage',
  });
  const pending = app.hub.createPendingSkillCast(connection, {
    prepared,
    skill: getSkill(TEST_SKILL_ID),
    skillId: TEST_SKILL_ID,
    targetContext: resolvedTargetContext,
    artRequest,
    artPlan: artPlan?.ok === true ? artPlan : null,
    startedAt,
  });
  assert.ok(pending);
  return { pending, prepared };
}

test('W047 直伤分派表精确冻结 39/111，未建模与未知效果零副作用', () => {
  const evidence = JSON.parse(fs.readFileSync(E153_EVIDENCE_PATH, 'utf8'));
  const direct = evidence.staticEvidence.dispatch.direct;
  const handlers = Object.fromEntries(
    direct.rows
      .filter((row) => !row.isDefault)
      .map((row) => [row.effect, row.targetName]),
  );
  assert.deepEqual(RF_W047_DIRECT_HANDLERS, handlers);
  assert.deepEqual(
    [...RF_W047_DIRECT_DEFAULT_EFFECT_IDS].sort((left, right) => left - right),
    [...direct.defaultEffects].sort((left, right) => left - right),
  );
  assert.equal(Object.keys(RF_W047_DIRECT_HANDLERS).length, 39);
  assert.equal(RF_W047_DIRECT_DEFAULT_EFFECT_IDS.length, 111);
  assert.equal(direct.entries, 150);
  assert.deepEqual(
    [...RF_W047_MODELED_DIRECT_EFFECT_IDS],
    [1, 24, 25, 26, 31],
  );
  assert.equal(classifyRfW047DirectEffect(31).classification, 'modeled-e153-subset');
  assert.equal(classifyRfW047DirectEffect(2).classification, 'default-noop-c9c3');
  assert.equal(classifyRfW047DirectEffect(30).classification, 'unmodeled-handler');

  const noopInput = Object.freeze({ effectId: 2, atMs: 123 });
  const noop = resolveRfW047Effect(noopInput);
  assert.equal(noop.ok, true);
  assert.equal(noop.applied, false);
  assert.equal(noop.code, 'RF_W047_DIRECT_DEFAULT_NOOP');
  assert.deepEqual(noop.mutations, []);
  assert.equal(noop.event, null);
  assert.equal(noop.extra.handlerInvented, false);

  const unmodeled = resolveRfW047Effect({ effectId: 30 });
  assert.equal(unmodeled.ok, false);
  assert.equal(unmodeled.code, 'RF_W047_EFFECT_NOT_MODELED');
  assert.equal(unmodeled.effect.handler, 'do_direct_effect_noweaponmelee');
  assert.deepEqual(unmodeled.mutations, []);
  assert.equal(unmodeled.event, null);

  const unknown = resolveRfW047Effect({ effectId: 999 });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.code, 'RF_W047_EFFECT_UNKNOWN');
  assert.deepEqual(unknown.mutations, []);
  assert.equal(unknown.event, null);
});

test('W047 抗性、两次截断与通用数值黄金逐项复现 E153', () => {
  const evidence = JSON.parse(fs.readFileSync(E153_EVIDENCE_PATH, 'utf8'));
  for (const golden of evidence.modelEvidence.resistanceGoldens) {
    const failure = resolveW047Resistance({
      ...golden.inputs,
      roll: 100,
      casterRollGate: 94,
    });
    const success = resolveW047Resistance({
      ...golden.inputs,
      roll: 99,
      casterRollGate: 94,
    });
    assert.deepEqual(failure, golden.failure, golden.id);
    assert.deepEqual(success, golden.success, golden.id);
  }
  const gates = [
    [94, 99, true],
    [94, 100, false],
    [95, 100, true],
    [-5, 1, false],
  ];
  for (const [gate, roll, expected] of gates) {
    assert.equal(
      resolveW047Resistance({
        amount: 10,
        resistDice: 10,
        ddAbsValue: 10,
        resistMod: 0,
        casterSuccessBonus: 0,
        casterDamageBonusPct: 0,
        victimDamageMultiplier: 1,
        roll,
        casterRollGate: gate,
      }).success,
      expected,
    );
  }
  assert.equal(
    resolveW047GeneralRandom({
      interpolated: 500,
      stat: 40,
      resistDice: 35,
      victimMultiplier: 10,
    }),
    1390,
  );
  assert.equal(
    resolveW047GeneralRandom({
      interpolated: 500,
      stat: 40,
      resistDice: 35,
      victimMultiplier: 0.25,
    }),
    34,
  );
  assert.equal(resolveW047ResistDiceRoll({ amount: 40, resistDice: 20 }), 15);
  assert.equal(resolveW047StandardHate(100), 400);
  assert.equal(resolveW047StandardHate(25), 50);
  assert.equal(resolveW047BurnHate(400), 200);
  assert.equal(resolveW047BurnHate(50), 25);
});

test('W047 manaburn、staminaburn、hpdrain 保持资源钳制与未读标记', () => {
  const manaburnInput = {
    atMs: 100,
    casterLevel: 100,
    interpolated: -260,
    stat: 20,
    resistDice: 35,
    victimMultiplier: 1,
    mode: 1,
    target: { mp: 100, maxMp: 120, hp: 50, maxHp: 50, rawKind: 4 },
  };
  const manaburnSnapshot = structuredClone(manaburnInput);
  const manaburn = planRfW047ManaBurn(manaburnInput);
  assert.deepEqual(manaburnInput, manaburnSnapshot);
  assert.equal(manaburn.ok, true);
  assert.equal(manaburn.outcome.resourceAfter, 64);
  assert.equal(manaburn.outcome.requestedDelta, -36);
  assert.equal(manaburn.outcome.update.notified, false);
  assert.equal(manaburn.outcome.hate, 200);
  assert.equal(manaburn.outcome.hostileMemory, true);
  assert.deepEqual(manaburn.mutations, [{
    scope: 'target',
    field: 'mp',
    before: 100,
    after: 64,
  }]);

  const stamina = planRfW047StaminaBurn({
    atMs: 101,
    casterLevel: 25,
    interpolated: -500,
    stat: 4,
    resistDice: 96,
    victimMultiplier: 1,
    mode: 0,
    target: { sp: 30, maxSp: 100, hp: 50, maxHp: 50, rawKind: 2 },
  });
  assert.equal(stamina.ok, true);
  assert.equal(stamina.outcome.requestedDelta, -38);
  assert.equal(stamina.outcome.resourceAfter, 0);
  assert.equal(stamina.outcome.update.clampedLow, true);
  assert.equal(stamina.outcome.update.notified, true);
  assert.equal(stamina.outcome.hate, 25);
  assert.equal(stamina.outcome.hostileMemory, false);

  const drain = planRfW047HpDrain({
    atMs: 102,
    casterLevel: 100,
    skillBonus: 25,
    reference: 400,
    resistanceResult: -1,
    resistanceOutFlag: 1,
    targetDamage: 50,
    caster: { hp: 950, maxHp: 1_000 },
    target: { hp: 500, maxHp: 500 },
  });
  assert.equal(drain.ok, true);
  assert.equal(drain.outcome.leech, 99);
  assert.equal(drain.outcome.selfHeal, 1_000);
  assert.equal(drain.outcome.resistanceOutFlagRead, false);
  assert.equal(drain.outcome.outFlagUnread, true);
  assert.deepEqual(drain.mutations, [
    { scope: 'target', field: 'hp', before: 500, after: 450 },
    { scope: 'caster', field: 'hp', before: 950, after: 1_000 },
  ]);

  const stopped = planRfW047HpDrain({
    skillBonus: 25,
    reference: 400,
    resistanceResult: 0,
    targetDamage: 50,
    caster: { hp: 950, maxHp: 1_000 },
    target: { hp: 500, maxHp: 500 },
  });
  assert.equal(stopped.ok, true);
  assert.equal(stopped.applied, false);
  assert.equal(stopped.code, 'RF_W047_HP_DRAIN_GATE_STOPPED');
  assert.deepEqual(stopped.mutations, []);
  assert.equal(stopped.event.hit, false);
});

test('W047 healdmg 事件字、主手资源校验与失败结果保持 fail-closed', () => {
  const heal = planRfW047Healdmg({
    atMs: 200,
    resolvedHeal: 80,
    resistanceOutFlag: true,
    targetIsCaster: true,
    caster: { hp: 900, maxHp: 1_000 },
    target: { hp: 900, maxHp: 1_000 },
  });
  assert.equal(heal.ok, true);
  assert.equal(heal.outcome.eventWord, 0x10);
  assert.equal(heal.event.eventWord, 0x10);
  assert.equal(heal.event.casterHpAfter, 980);
  assert.equal(heal.outcome.amountFormulaClosed, false);
  const noFlag = planRfW047Healdmg({
    resolvedHeal: 80,
    resistanceOutFlag: false,
    target: { hp: 900, maxHp: 1_000 },
  });
  assert.equal(noFlag.outcome.eventWord, 0x07);
  const unresolved = planRfW047Healdmg({
    resistanceOutFlag: true,
    target: { hp: 900, maxHp: 1_000 },
  });
  assert.equal(unresolved.ok, false);
  assert.equal(unresolved.code, 'RF_W047_HEAL_AMOUNT_UNRESOLVED');
  assert.deepEqual(unresolved.mutations, []);
  assert.equal(unresolved.event, null);

  const primary = planRfW047PrimaryMelee({
    atMs: 201,
    hit: true,
    critical: true,
    appliedDamage: 50,
    targetHpBefore: 500,
    targetHpAfter: 450,
    targetMaxHp: 500,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 89,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  assert.equal(primary.ok, true);
  assert.equal(primary.event.mpBefore, 100);
  assert.equal(primary.event.mpAfter, 89);
  assert.equal(primary.event.spAfter, 43);
  assert.equal(primary.event.targetHpAfter, 450);
  assert.equal(primary.event.critical, true);
  assert.deepEqual(primary.mutations, []);

  const mismatch = planRfW047PrimaryMelee({
    hit: true,
    appliedDamage: 50,
    targetHpBefore: 500,
    targetHpAfter: 450,
    targetMaxHp: 500,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 88,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.code, 'RF_W047_CAST_RESOURCE_MISMATCH');
  assert.equal(mismatch.event, null);

  const failure = buildRfW047FailureResult({
    effectId: 30,
    code: 'MOB_NOT_FOUND',
    message: '目标怪物已不存在',
    atMs: 202,
    skillId: TEST_SKILL_ID,
    artId: TEST_ART_ID,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    casterAfter: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 89,
      maxMp: 100,
      sp: 43,
      maxSp: 50,
    },
    target: { hp: 0, maxHp: 50 },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 89,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  assert.equal(failure.ok, false);
  assert.equal(failure.event.eventType, RF_W047_EFFECT_EVENT_TYPE);
  assert.equal(failure.event.effect.handler, 'do_direct_effect_noweaponmelee');
  assert.equal(failure.event.code, 'MOB_NOT_FOUND');
  assert.equal(failure.event.evidence.parityClaim, false);
  assert.equal(failure.event.extra.handlerInvented, false);
});

test('W047 真实 GameHub 主手命中、未命中与派发失败均写入权威内部事件', async (t) => {
  await t.test('命中并持久化资源', async () => {
    const harness = await createHarness('primary_hit');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      const targetHpBefore = liveTarget.hp;
      const spBefore = connection.entity.sp;
      socket.discard('combat.event');
      socket.discard('error');
      startPendingCast(harness, liveTarget, { castingTimeMs: 500 });
      const completedAt = harness.advanceNow(500);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.sequence, 1);
      assert.equal(effectEvent.eventType, RF_W047_EFFECT_EVENT_TYPE);
      assert.equal(effectEvent.transport, 'internal-only');
      assert.equal(effectEvent.clientWireClaim, false);
      assert.equal(effectEvent.skillId, TEST_SKILL_ID);
      assert.equal(effectEvent.artId, TEST_ART_ID);
      assert.equal(effectEvent.effect.effectId, 31);
      assert.equal(effectEvent.effect.handler, 'do_direct_effect_primarymelee');
      assert.equal(effectEvent.effectKind, 'primarymelee');
      assert.equal(effectEvent.hit, true);
      assert.equal(effectEvent.damage, combatEvent.payload.damage);
      assert.equal(effectEvent.targetHpBefore, targetHpBefore);
      assert.equal(effectEvent.targetHpAfter, liveTarget.hp);
      assert.equal(effectEvent.castResources.mpBefore, combatEvent.payload.mpBefore);
      assert.equal(effectEvent.castResources.mpAfter, combatEvent.payload.mpAfter);
      assert.equal(effectEvent.castResources.spBefore, spBefore);
      assert.equal(effectEvent.castResources.spAfter, combatEvent.payload.spAfter);
      assert.equal(effectEvent.evidence.parityClaim, false);
      assert.equal(effectEvent.evidence.e153ResidualsOpen, 12);
      assert.deepEqual(effectEvent.mutations, []);
      assert.deepEqual(connection.lastSkillEffectResult, effectEvent);
      assert.equal(connection.skillEffectEvents.length, 1);
      assert.equal(connection.pendingCast, null);
      assert.equal(connection.castPhase, null);
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.sp, effectEvent.castResources.spAfter);
      assert.equal(
        persisted.skillCooldowns[TEST_ART_ID],
        combatEvent.payload.nextReadyAt,
      );
    } finally {
      await harness.close();
    }
  });

  await t.test('未命中零伤害仍记录完整失败语义', async () => {
    const harness = await createHarness('primary_miss');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      liveTarget.addMissTerm = 1_000;
      const targetHpBefore = liveTarget.hp;
      startPendingCast(harness, liveTarget, { castingTimeMs: 300 });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(combatEvent.payload.code, 'ATTACK_MISSED');
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.hit, false);
      assert.equal(effectEvent.damage, 0);
      assert.equal(effectEvent.stage, 'miss');
      assert.equal(effectEvent.code, 'ATTACK_MISSED');
      assert.equal(effectEvent.targetHpBefore, targetHpBefore);
      assert.equal(effectEvent.targetHpAfter, targetHpBefore);
      assert.equal(liveTarget.hp, targetHpBefore);
      assert.equal(connection.entity.skillCooldowns[TEST_ART_ID], combatEvent.payload.nextReadyAt);
    } finally {
      await harness.close();
    }
  });

  await t.test('目标消失后的派发失败记录内部失败事件且不退款', async () => {
    const harness = await createHarness('primary_dispatch_fail');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      const spBefore = connection.entity.sp;
      startPendingCast(harness, liveTarget, { castingTimeMs: 250 });
      assert.equal(mobRuntime.killEntity(target.id, harness.getNow()), true);
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(250);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      await socket.waitFor(
        'error',
        (message) => message.payload.code === 'MOB_NOT_FOUND',
      );
      assert.equal(observedSkillEffects.length, 1);
      const failureEvent = observedSkillEffects[0];
      assert.equal(failureEvent.code, 'MOB_NOT_FOUND');
      assert.equal(failureEvent.hit, false);
      assert.equal(failureEvent.damage, 0);
      assert.equal(failureEvent.effect.effectId, 31);
      assert.equal(failureEvent.effect.handler, 'do_direct_effect_primarymelee');
      assert.equal(failureEvent.castResources.mpAfter, connection.entity.mp);
      assert.equal(failureEvent.castResources.spAfter, spBefore - failureEvent.castResources.spCost);
      assert.equal(failureEvent.extra.failure, true);
      assert.equal(failureEvent.evidence.parityClaim, false);
      assert.equal(connection.lastCastCleanup.reason, 'dispatch_failed');
      assert.equal(connection.lastCastCleanup.resourcesCommitted, true);
    } finally {
      await harness.close();
    }
  });
});

test('W047 非主手闭合效果经权威 pending 链执行资源变更与持久化', async (t) => {
  await t.test('manaburn 更新目标 MP 并生成内部事件', async () => {
    const harness = await createHarness('manaburn');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      liveTarget.hp = 500;
      liveTarget.maxHp = 500;
      liveTarget.mp = 100;
      liveTarget.maxMp = 120;
      liveTarget.rawKind = 4;
      const targetHpBefore = liveTarget.hp;
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 300,
        overrides: {
          effect: {
            effectId: 24,
            effectKind: 'manaburn',
            handler: 'do_direct_effect_manaburn',
          },
          artRow: {
            effect1: 24,
          },
          effectRuntime: {
            inputs: {
              casterLevel: 100,
              interpolated: -260,
              stat: 20,
              resistDice: 35,
              victimMultiplier: 1,
              mode: 1,
            },
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(liveTarget.mp, 64);
      assert.equal(liveTarget.hp, targetHpBefore);
      assert.equal(combatEvent.payload.effectId, 24);
      assert.equal(combatEvent.payload.targetMpBefore, 100);
      assert.equal(combatEvent.payload.targetMpAfter, 64);
      assert.equal(combatEvent.payload.hate, 200);
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.effectKind, 'manaburn');
      assert.equal(effectEvent.resources.target.mp, 64);
      assert.equal(effectEvent.extra.notified, false);
      assert.equal(effectEvent.extra.hostileMemory, true);
      assert.equal(effectEvent.extra.hate, 200);
      assert.equal(effectEvent.castResources.spAfter, connection.entity.sp);
      assert.equal(effectEvent.evidence.parityClaim, false);
    } finally {
      await harness.close();
    }
  });

  await t.test('staminaburn 更新目标 SP 并保留 notify 语义', async () => {
    const harness = await createHarness('staminaburn');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      liveTarget.hp = 500;
      liveTarget.maxHp = 500;
      liveTarget.sp = 30;
      liveTarget.maxSp = 100;
      liveTarget.rawKind = 2;
      const targetHpBefore = liveTarget.hp;
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 300,
        overrides: {
          effect: {
            effectId: 25,
            effectKind: 'staminaburn',
            handler: 'do_direct_effect_staminaburn',
          },
          artRow: {
            effect1: 25,
          },
          effectRuntime: {
            inputs: {
              casterLevel: 25,
              interpolated: -500,
              stat: 4,
              resistDice: 96,
              victimMultiplier: 1,
              mode: 0,
            },
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(liveTarget.sp, 0);
      assert.equal(liveTarget.hp, targetHpBefore);
      assert.equal(combatEvent.payload.effectId, 25);
      assert.equal(combatEvent.payload.targetSpBefore, 30);
      assert.equal(combatEvent.payload.targetSpAfter, 0);
      assert.equal(combatEvent.payload.notified, true);
      assert.equal(combatEvent.payload.hate, 25);
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.effectKind, 'staminaburn');
      assert.equal(effectEvent.resources.target.sp, 0);
      assert.equal(effectEvent.extra.requestedDelta, -38);
      assert.equal(effectEvent.extra.clampedLow, true);
      assert.equal(effectEvent.extra.notified, true);
      assert.equal(effectEvent.extra.hate, 25);
      assert.equal(effectEvent.extra.hostileMemory, false);
    } finally {
      await harness.close();
    }
  });

  await t.test('hpdrain 回写目标 HP、自身 HP 与持久化', async () => {
    const harness = await createHarness('hpdrain');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      liveTarget.hp = 500;
      liveTarget.maxHp = 500;
      connection.entity.hp = 950;
      connection.entity.maxHp = 1_000;
      connection.character = {
        ...connection.character,
        hp: 950,
        maxHp: 1_000,
      };
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 300,
        overrides: {
          effect: {
            effectId: 26,
            effectKind: 'hpdrain',
            handler: 'do_direct_effect_hpdrain',
          },
          artRow: {
            effect1: 26,
          },
          effectRuntime: {
            inputs: {
              skillBonus: 25,
              reference: 400,
              resistanceResult: -1,
              resistanceOutFlag: 1,
              targetDamage: 50,
            },
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(liveTarget.hp, 450);
      assert.equal(connection.entity.hp, 1_000);
      assert.equal(combatEvent.payload.damage, 50);
      assert.equal(combatEvent.payload.heal, 50);
      assert.equal(combatEvent.payload.casterHpAfter, 1_000);
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.effectKind, 'hpdrain');
      assert.equal(effectEvent.outcome.leech, 99);
      assert.equal(effectEvent.outcome.resistanceOutFlagRead, false);
      assert.equal(effectEvent.outcome.outFlagUnread, true);
      assert.equal(effectEvent.targetHpAfter, 450);
      assert.equal(effectEvent.casterHpAfter, 1_000);
      assert.equal(effectEvent.extra.leech, 99);
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.hp, 1_000);
    } finally {
      await harness.close();
    }
  });

  await t.test('hpdrain resistance 非负时停止且零状态副作用', async () => {
    const harness = await createHarness('hpdrain_stop');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      liveTarget.hp = 500;
      liveTarget.maxHp = 500;
      connection.entity.hp = 950;
      connection.entity.maxHp = 1_000;
      connection.character = {
        ...connection.character,
        hp: 950,
        maxHp: 1_000,
      };
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 300,
        overrides: {
          effect: {
            effectId: 26,
            effectKind: 'hpdrain',
            handler: 'do_direct_effect_hpdrain',
          },
          artRow: {
            effect1: 26,
          },
          effectRuntime: {
            inputs: {
              skillBonus: 25,
              reference: 400,
              resistanceResult: 0,
              targetDamage: 50,
            },
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(liveTarget.hp, 500);
      assert.equal(connection.entity.hp, 950);
      assert.equal(combatEvent.payload.damage, 0);
      assert.equal(combatEvent.payload.heal, 0);
      assert.equal(combatEvent.payload.zeroDamage, true);
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.code, 'RF_W047_HP_DRAIN_GATE_STOPPED');
      assert.equal(effectEvent.stage, 'gate');
      assert.deepEqual(effectEvent.mutations, []);
      assert.equal(effectEvent.extra.continues, false);
    } finally {
      await harness.close();
    }
  });

  await t.test('healdmg 更新施法者 HP 并保留显式事件字', async () => {
    const harness = await createHarness('healdmg');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      connection.entity.hp = 900;
      connection.entity.maxHp = 1_000;
      connection.character = {
        ...connection.character,
        hp: 900,
        maxHp: 1_000,
      };
      const dummyTarget = {
        id: 'synthetic-heal-target',
        mobId: 1,
        name: 'synthetic',
        x: connection.entity.x,
        y: connection.entity.y,
        hp: 1,
        maxHp: 1,
      };
      startPendingCast(harness, dummyTarget, {
        castingTimeMs: 300,
        targetContext: null,
        overrides: {
          kind: 'heal',
          target: null,
          hpBefore: 0,
          effect: {
            effectId: 1,
            effectKind: 'healdmg',
            handler: 'do_direct_effect_healdmg',
          },
          artRow: {
            effect1: 1,
          },
          effectRuntime: {
            inputs: {
              resolvedHeal: 80,
              resistanceOutFlag: true,
              targetIsCaster: true,
            },
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(300);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(connection.entity.hp, 980);
      assert.equal(combatEvent.payload.heal, 80);
      assert.equal(combatEvent.payload.targetHp, 980);
      assert.equal(observedSkillEffects.length, 1);
      const effectEvent = observedSkillEffects[0];
      assert.equal(effectEvent.effectKind, 'healdmg');
      assert.equal(effectEvent.eventWord, 0x10);
      assert.equal(effectEvent.casterHpBefore, 900);
      assert.equal(effectEvent.casterHpAfter, 980);
      assert.equal(effectEvent.targetHpAfter, 980);
      assert.equal(effectEvent.outcome.amountFormulaClosed, false);
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.hp, 980);
    } finally {
      await harness.close();
    }
  });
});

test('W047 default no-op 与未建模效果在权威 pending 链上保持边界', async (t) => {
  await t.test('default no-op 不修改目标但完成资源、冷却与清理', async () => {
    const harness = await createHarness('default_noop');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      const targetHpBefore = liveTarget.hp;
      const spBefore = connection.entity.sp;
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 250,
        overrides: {
          effect: {
            effectId: 2,
            effectKind: 'unknown',
            handler: null,
          },
          artRow: {
            effect1: 2,
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(250);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      const combatEvent = await socket.waitFor(
        'combat.event',
        (message) => (
          message.payload.kind === 'skill'
          && message.payload.at === completedAt
        ),
      );
      assert.equal(liveTarget.hp, targetHpBefore);
      assert.equal(combatEvent.payload.effectId, 2);
      assert.equal(combatEvent.payload.stage, 'default-noop');
      assert.equal(combatEvent.payload.code, 'RF_W047_DIRECT_DEFAULT_NOOP');
      assert.equal(combatEvent.payload.zeroDamage, true);
      assert.equal(combatEvent.payload.spAfter, spBefore - combatEvent.payload.spCost);
      assert.equal(observedSkillEffects.length, 0);
      assert.equal(connection.pendingCast, null);
      assert.equal(connection.lastCastCleanup.reason, 'completed');
      const persisted = app.database.getCharacter(harness.character.id);
      assert.equal(persisted.sp, connection.entity.sp);
      assert.equal(
        persisted.skillCooldowns[TEST_ART_ID],
        combatEvent.payload.nextReadyAt,
      );
    } finally {
      await harness.close();
    }
  });

  await t.test('未建模 direct handler 派发失败、不退款且记录审计事件', async () => {
    const harness = await createHarness('unmodeled_effect');
    try {
      const { app, socket, connection, observedSkillEffects } = harness;
      const target = nearestHostileTarget(app, harness.character.id);
      const mobRuntime = placeConnectionNear(
        app,
        harness.character.id,
        target.id,
      );
      const liveTarget = mobRuntime.getEntity(target.id);
      const targetHpBefore = liveTarget.hp;
      const mpBefore = connection.entity.mp;
      const spBefore = connection.entity.sp;
      startPendingCast(harness, liveTarget, {
        castingTimeMs: 250,
        overrides: {
          effect: {
            effectId: 30,
            effectKind: 'noweaponmelee',
            handler: 'do_direct_effect_noweaponmelee',
          },
          artRow: {
            effect1: 30,
          },
        },
      });
      socket.discard('combat.event');
      socket.discard('error');
      const completedAt = harness.advanceNow(250);
      assert.equal(app.hub.processPendingSkillCasts({
        runtime: connection.runtime,
        now: completedAt,
      }), 1);
      await socket.waitFor(
        'error',
        (message) => message.payload.code === 'RF_W047_EFFECT_NOT_MODELED',
      );
      assert.equal(liveTarget.hp, targetHpBefore);
      assert.equal(observedSkillEffects.length, 1);
      const failureEvent = observedSkillEffects[0];
      assert.equal(failureEvent.effect.effectId, 30);
      assert.equal(failureEvent.effect.handler, 'do_direct_effect_noweaponmelee');
      assert.equal(failureEvent.code, 'RF_W047_EFFECT_NOT_MODELED');
      assert.equal(failureEvent.castResources.mpBefore, mpBefore);
      assert.equal(failureEvent.castResources.spBefore, spBefore);
      assert.equal(failureEvent.castResources.spAfter, connection.entity.sp);
      assert.equal(failureEvent.extra.handlerInvented, false);
      assert.equal(connection.entity.sp, spBefore - failureEvent.castResources.spCost);
      assert.equal(connection.lastCastCleanup.reason, 'dispatch_failed');
      assert.equal(connection.lastCastCleanup.resourcesCommitted, true);
      assert.equal(connection.pendingCast, null);
    } finally {
      await harness.close();
    }
  });
});

test('W047 内部事件观察者异常不破坏已提交运行态', async () => {
  const harness = await createHarness('observer_error');
  try {
    const { app, socket, connection } = harness;
    const target = nearestHostileTarget(app, harness.character.id);
    const mobRuntime = placeConnectionNear(
      app,
      harness.character.id,
      target.id,
    );
    const liveTarget = mobRuntime.getEntity(target.id);
    app.hub.skillEffectObserver = () => {
      throw new Error('observer boom');
    };
    startPendingCast(harness, liveTarget, { castingTimeMs: 200 });
    socket.discard('combat.event');
    socket.discard('error');
    const completedAt = harness.advanceNow(200);
    assert.equal(app.hub.processPendingSkillCasts({
      runtime: connection.runtime,
      now: completedAt,
    }), 1);
    const combatEvent = await socket.waitFor(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === completedAt
      ),
    );
    assert.equal(combatEvent.payload.kind, 'skill');
    assert.equal(connection.skillEffectEvents.length, 1);
    assert.equal(connection.lastSkillEffectResult.eventType, RF_W047_EFFECT_EVENT_TYPE);
    assert.equal(connection.lastSkillEffectResult.sequence, 1);
    assert.equal(connection.pendingCast, null);
  } finally {
    await harness.close();
  }
});

test('W047 正常导入未污染原版边界声明', async () => {
  const module = await import('../src/rf-w047-skill-effect-runtime.js');
  assert.equal(module.RF_W047_SCHEMA, RF_W047_SCHEMA);
  assert.equal(module.RF_W047_EVIDENCE_BOUNDARY.parityClaim, false);
  assert.equal(module.RF_W047_EVIDENCE_BOUNDARY.originalRuntimeObserved, false);
  assert.equal(module.RF_W047_EVIDENCE_BOUNDARY.e153ResidualIds.length, 12);
  assert.equal(module.RF_W047_EVIDENCE_BOUNDARY.e151ResidualIds.length, 10);
  assert.equal(module.RF_W047_EVIDENCE_BOUNDARY.w022ResidualIds.length, 6);
});
