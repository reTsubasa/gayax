import assert from 'node:assert/strict';
import test from 'node:test';

import { WebSocket } from 'ws';

import { createZoneMobRuntime, ZoneMobRuntime } from '../src/mob-runtime.js';
import { GameHub } from '../src/realtime.js';
import { WORLDS, moveWithCollision } from '../src/worlds.js';

const START_MS = 100_000;

function createTestWorld() {
  return {
    id: 'test-ai',
    name: 'Mob AI 测试场',
    width: 1000,
    height: 1000,
    spawn: { x: 500, y: 500 },
    starterVillage: { spawn: { x: 500, y: 500 } },
    obstacles: [],
    props: [],
    terrain: null,
    theme: {},
  };
}

function spawnGroup({
  localX = 300,
  localY = 250,
  mobId = 10565,
  territoryRadius = 140,
  respawnSeconds = 20,
} = {}) {
  return {
    id: 1,
    zoneId: 999,
    eventId: 0,
    localX,
    localY,
    z: 5,
    radius: 0,
    respawnSeconds,
    type: 'SPAWN_NPC',
    patrolPathId: 0,
    heading: 0,
    linkMobFlag: 0,
    linkMobRadius: 0,
    territoryRadius,
    mobs: [{
      npcSpawnId: 1,
      mobId,
      weight: 100,
      heading: 0,
      roles: {},
    }],
  };
}

function createHarness({
  initialHp = 100,
  maxHp = null,
  playerX = 340,
  playerY = 250,
} = {}) {
  const resolvedMaxHp = maxHp ?? Math.max(100, initialHp);
  const world = createTestWorld();
  const mobRuntime = new ZoneMobRuntime({
    spawnGroups: [spawnGroup()],
    initialSpawning: true,
    random: () => 0.5,
    now: () => START_MS,
  });
  const savedStates = [];
  const messages = [];
  let wallNow = START_MS;
  let monotonicNow = START_MS;
  const hub = new GameHub(
    {
      saveCharacterRuntime(_characterId, state) {
        savedStates.push({ ...state });
      },
      getInventory() {
        return [];
      },
    },
    {
      worlds: new Map([[world.id, world]]),
      now: () => wallNow,
      monotonicNow: () => monotonicNow,
      random: () => 0.5,
      mobRandom: () => 0.5,
      logger: { error() {} },
    },
  );
  const runtime = hub.runtimes.get(world.id);
  runtime.mobRuntime = mobRuntime;
  hub.combatStatsFor = () => ({
    attackMin: 3,
    attackMax: 6,
    range: 55,
    attackRange: 55,
    attackDelayMs: 800,
    armor: 0,
    maxHp: resolvedMaxHp,
    maxMp: 20,
    maxSp: 10,
  });
  const entity = {
    id: 101,
    name: '测试角色',
    color: '#65d6c4',
    x: playerX,
    y: playerY,
    level: 1,
    raceId: 1,
    classId: 1,
    genderId: 1,
    hp: initialHp,
    maxHp: resolvedMaxHp,
    mp: 20,
    maxMp: 20,
    sp: 10,
    maxSp: 10,
    xp: 0,
    gold: 0,
    skillPoints: 0,
    learnedSkills: [],
    lastAttackAt: null,
    skillCooldowns: {},
    dirX: 0,
    dirY: 0,
    dead: false,
    diedAt: null,
    respawnAt: null,
    protectedUntil: null,
  };
  const connection = {
    id: 'connection:ai-test',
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
      raceId: 1,
      classId: 1,
      genderId: 1,
      level: 1,
      hp: initialHp,
      maxHp: resolvedMaxHp,
      mp: 20,
      maxMp: 20,
      sp: 10,
      maxSp: 10,
      xp: 0,
      gold: 0,
      skillPoints: 0,
      learnedSkills: [],
    },
    inventory: [],
    combatStats: {
      attackMin: 3,
      attackMax: 6,
      range: 55,
      attackRange: 55,
      attackDelayMs: 800,
      armor: 0,
      maxHp: resolvedMaxHp,
      maxMp: 20,
      maxSp: 10,
    },
    outSeq: 0,
    dirX: 0,
    dirY: 0,
  };
  runtime.entities.set(entity.id, entity);
  hub.connections.add(connection);
  hub.lastTickAt = monotonicNow;

  function tick(ms) {
    wallNow += ms;
    monotonicNow += ms;
    hub.tick();
  }
  function setPosition(x, y) {
    entity.x = x;
    entity.y = y;
  }
  return {
    world,
    hub,
    runtime,
    mobRuntime,
    mob: mobRuntime.entities[0],
    entity,
    connection,
    messages,
    savedStates,
    tick,
    setPosition,
    now: () => wallNow,
  };
}

test('Lv.1 Mob 按实表主动索敌与反击，玩家死亡后锁操作并自动满血复活', () => {
  const harness = createHarness({ initialHp: 200, maxHp: 200 });
  const {
    mob,
    entity,
    connection,
    messages,
    savedStates,
    hub,
    runtime,
    mobRuntime,
    tick,
    now,
  } = harness;
  assert.equal(mob.mobId, 10565);
  assert.equal(mob.selectedLevel, 1);
  assert.equal(mob.aggroRange, 50);
  assert.equal(mob.runSpeed, 80);
  assert.deepEqual([mob.attackMin, mob.attackMax, mob.armor], [94, 105, 5]);

  tick(50);
  assert.equal(mob.aggroTargetId, entity.id);
  assert.equal(mob.aiState, 'chase');
  assert.ok(mob.x > 300, 'Lv.1 Mob 应主动向玩家方向追击');
  assert.equal(
    messages.some((message) => (
      message.type === 'combat.event'
      && message.payload.attackerId === mob.id
    )),
    false,
    'Mob 未进入攻击距离前不应提前攻击',
  );

  const hit = mobRuntime.damageEntity(mob.id, 10, now(), entity.id);
  assert.equal(hit.ok, true);
  assert.equal(hit.hpBefore, 100);
  assert.equal(hit.hpAfter, 90);
  assert.equal(mob.aggroTargetId, entity.id);
  assert.equal(mob.aiState, 'chase');
  assert.ok(mob.hates.some((node) => node.targetId === entity.id));
  tick(50);
  assert.equal(mob.aggroTargetId, entity.id);
  assert.equal(mob.aiState, 'chase');
  assert.ok(mob.x > 300, 'Mob 应先向玩家方向追击');
  assert.equal(
    messages.some((message) => (
      message.type === 'combat.event'
      && message.payload.attackerId === mob.id
    )),
    false,
    'Mob 未进入攻击距离前不应提前攻击',
  );
  let firstAttack = null;
  for (let step = 0; step < 120 && !firstAttack; step += 1) {
    tick(50);
    firstAttack = messages.find((message) => (
      message.type === 'combat.event'
      && message.payload.attackerId === mob.id
    ));
  }
  assert.ok(firstAttack, '应收到 Mob 作为攻击者的 combat.event');
  assert.equal(firstAttack.payload.targetId, entity.id);
  assert.equal(firstAttack.payload.hit, true);
  assert.ok(firstAttack.payload.damage >= 94);
  assert.ok(firstAttack.payload.damage <= 105);
  assert.equal(
    firstAttack.payload.targetHp,
    entity.maxHp - firstAttack.payload.damage,
  );
  assert.ok(entity.hp > 0, '首次受击后应存活以保留后续追击与次击链路');
  assert.equal(entity.hp, firstAttack.payload.targetHp);
  assert.equal(mob.aiState, 'attack');
  assert.equal(mob.aggroTargetId, entity.id);
  assert.equal(connection.character.hp, entity.hp);

  tick(1800);
  const deathEvent = messages.find((message) => (
    message.type === 'player.died'
    && message.payload.player.id === entity.id
  ));
  assert.ok(deathEvent, '应收到 player.died');
  assert.equal(entity.dead, true);
  assert.equal(entity.hp, 0);
  assert.equal(deathEvent.payload.player.dead, true);
  assert.equal(
    deathEvent.payload.respawnAt,
    deathEvent.payload.at + deathEvent.payload.respawnDelayMs,
  );
  assert.equal(deathEvent.payload.cause.attackerId, mob.id);
  assert.equal(savedStates.at(-1).hp, 0);
  assert.equal(mob.aggroTargetId, null);

  const beforeMoveError = messages.length;
  hub.handleMoveInput(connection, { seq: 1, dx: 1, dy: 0 });
  assert.equal(messages[beforeMoveError].type, 'error');
  assert.equal(messages[beforeMoveError].payload.code, 'PLAYER_DEAD');
  assert.equal(entity.dirX, 0);
  const beforeTravelError = messages.length;
  hub.handleTravel(connection, { worldId: '499' });
  assert.equal(messages[beforeTravelError].payload.code, 'PLAYER_DEAD');
  assert.equal(runtime.entities.has(entity.id), true);

  tick(1000);
  assert.equal(entity.dead, true);
  tick(2000);
  assert.equal(entity.dead, false);
  const respawnEvent = messages.find((message) => (
    message.type === 'player.respawned'
    && message.payload.reason === 'auto'
  ));
  assert.ok(respawnEvent, '倒计时结束应自动复活');
  assert.equal(entity.hp, 200);
  assert.equal(entity.mp, 20);
  assert.equal(entity.sp, 10);
  assert.equal(entity.x, 500);
  assert.equal(entity.y, 500);
  assert.equal(respawnEvent.payload.hp, 200);
  assert.ok(entity.protectedUntil > harness.now());
  assert.equal(savedStates.at(-1).hp, 200);
  assert.equal(savedStates.at(-1).x, 500);
  assert.equal(savedStates.at(-1).y, 500);

  tick(50);
  assert.equal(mob.aggroTargetId, null);
});

test('Mob 进入追击后，目标进入新手村安全区会脱战回巢并恢复生命', () => {
  const harness = createHarness({ playerX: 345, playerY: 250 });
  const { mob, mobRuntime, entity, tick, setPosition, now } = harness;
  tick(50);
  assert.equal(mob.aggroTargetId, entity.id);
  assert.equal(mob.aiState, 'chase');

  mob.attackRange = 28;
  mob.hp = 40;
  mobRuntime.damageEntity(mob.id, 1, now(), entity.id);
  assert.equal(mob.hp, 39);
  tick(50);
  assert.equal(mob.aiState, 'chase');
  assert.equal(mob.aggroTargetId, harness.entity.id);
  assert.ok(mob.x > 300, 'Mob 应向玩家方向移动');
  assert.ok(mob.dirX > 0);
  assert.equal(mob.hp, 39);

  setPosition(500, 500);
  mob.x = 340;
  tick(50);
  assert.equal(mob.aiState, 'evade');
  assert.equal(mob.aggroTargetId, null);
  let returned = false;
  for (let index = 0; index < 300; index += 1) {
    tick(50);
    if (mob.aiState !== 'evade' && mob.hp === mob.maxHp) {
      returned = true;
      break;
    }
  }
  assert.equal(returned, true);
  assert.ok(['idle', 'wander'].includes(mob.aiState));
  assert.equal(mob.hp, mob.maxHp);
  assert.equal(mob.dirX, 0);
  assert.equal(mob.dirY, 0);
  assert.ok(
    Math.hypot(mob.x - mob.homeX, mob.y - mob.homeY) <= 8,
    '脱战后应回到刷点附近',
  );
});

test('真实 PatrolNode 刷点按原版路径优先巡逻，guarding 带路径也会移动', () => {
  const world = WORLDS.get('199');
  const runtime = createZoneMobRuntime('199');
  const guard = runtime.entities.find((entity) => entity.spawnGroupId === 1992628);
  const patroller = runtime.entities.find((entity) => entity.spawnGroupId === 1992867);
  assert.ok(guard);
  assert.ok(patroller);
  assert.equal(guard.positionType, 'guarding');
  assert.equal(guard.patrolNodes.length, 15);
  assert.equal(patroller.patrolNodes.length, 4);
  const firstNode = patroller.patrolNodes[0];
  assert.ok(Math.abs(firstNode.x - 6032.21) < 0.02);
  assert.ok(Math.abs(firstNode.y - 1472.6) < 0.02);

  const startingDistance = Math.hypot(
    patroller.x - firstNode.x,
    patroller.y - firstNode.y,
  );
  const observer = {
    id: 'observer',
    x: patroller.x + 500,
    y: patroller.y,
    hp: 100,
    dead: false,
  };
  const actions = runtime.stepAi({
    now: 1000,
    dt: 0.25,
    world,
    players: [observer],
    candidateRadius: 1000,
    canTarget: () => false,
    move: (entity, dx, dy) => {
      const next = moveWithCollision(
        world,
        entity.x,
        entity.y,
        dx,
        dy,
        18,
      );
      runtime.moveEntity(entity.id, next.x, next.y);
      return next;
    },
  });
  assert.deepEqual(actions, []);
  assert.equal(patroller.aiState, 'patrol');
  const movedDistance = Math.hypot(
    patroller.x - firstNode.x,
    patroller.y - firstNode.y,
  );
  assert.ok(movedDistance < startingDistance, '应沿真实路径首节点移动');
});
