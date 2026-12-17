import assert from 'node:assert/strict';
import test from 'node:test';

import { config } from '../src/config.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  JUMP_PHYSICS_RATING_SOURCE,
  JUMP_PHYSICS_SOURCE,
  JUMP_PHYSICS_UNITS,
  ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT,
  ORIGINAL_JUMP_GRAVITY,
  ORIGINAL_JUMP_INITIAL_SPEED_AT_100,
  WORLD_JUMP_GRAVITY,
  WORLD_JUMP_INITIAL_SPEED_AT_100,
  canStartJump,
  initializeJumpState,
  resetJumpState,
  resolveJumpPhysics,
  sampleGroundElevation,
  startJumpState,
  stepJumpState,
} from '../src/jump-physics.js';
import { GameHub } from '../src/realtime.js';
import { getTerrain, getTerrainHeight } from '../src/terrain.js';
import { WORLDS } from '../src/worlds.js';

function createWorld(id = 'jump-test', overrides = {}) {
  return {
    id,
    name: 'Jump Test',
    width: 2_000,
    height: 2_000,
    spawn: { x: 1_000, y: 1_000 },
    obstacles: [],
    props: [],
    portals: [],
    terrain: null,
    ...overrides,
  };
}

function createHub(worlds, overrides = {}, db = {}) {
  return new GameHub(db, {
    worlds: new Map(worlds.map((world) => [world.id, world])),
    now: () => 1_000_000,
    monotonicNow: () => 0,
    logger: { error() {} },
    config: {
      ...config,
      tickRate: 20,
      snapshotRate: 10,
      mobAiEnabled: false,
      ...overrides,
    },
  });
}

function createEntity(overrides = {}) {
  return {
    id: 101,
    name: '跳跃验收角色',
    color: '#65d6c4',
    x: 1_000,
    y: 1_000,
    hp: 200,
    maxHp: 200,
    mp: 100,
    maxMp: 100,
    sp: 100,
    maxSp: 100,
    moveSpeed: 100,
    dirX: 0,
    dirY: 0,
    dead: false,
    respawnAt: null,
    level: 1,
    ...overrides,
  };
}

function createConnection(runtime, entity, messages = []) {
  return {
    id: 'jump-connection',
    ws: {
      readyState: 1,
      send(data) {
        messages.push(JSON.parse(data));
      },
    },
    state: 'active',
    runtime,
    entity,
    character: { id: entity.id },
    outSeq: 0,
    lastClientSeq: 0,
    lastInputSeq: 0,
    lastJumpSeq: 0,
    dirX: 0,
    dirY: 0,
    inputWindowStartedAt: 0,
    inputWindowCount: 0,
    jumpInputWindowStartedAt: 0,
    jumpInputWindowCount: 0,
    lastTravelAt: null,
    lastChatAt: null,
    lastCombatActionAt: 0,
    combatActionWindowStartedAt: 0,
    combatActionWindowCount: 0,
    npcActionWindowStartedAt: 0,
    npcActionWindowCount: 0,
    pendingTimer: null,
  };
}

function errorCodes(messages) {
  return messages
    .filter((message) => message.type === 'error')
    .map((message) => message.payload.code);
}

test('跳跃规则标记原版 RR-W006D 来源并支持配置覆盖与地形回退', () => {
  assert.equal(JUMP_PHYSICS_SOURCE, 'original-client-rr-w006d');
  assert.deepEqual(resolveJumpPhysics({}), {
    source: JUMP_PHYSICS_SOURCE,
    units: JUMP_PHYSICS_UNITS,
    initialSpeed: JUMP_PHYSICS_DEFAULTS.initialSpeed,
    gravity: JUMP_PHYSICS_DEFAULTS.gravity,
    landingCooldownMs: JUMP_PHYSICS_DEFAULTS.landingCooldownMs,
    groundSnapDistance: JUMP_PHYSICS_DEFAULTS.groundSnapDistance,
    terrainFallback: 0,
  });
  assert.deepEqual(
    resolveJumpPhysics({
      jumpInitialSpeed: 6,
      jumpGravity: 20,
      jumpLandingCooldownMs: 0,
      jumpGroundSnapDistance: 0,
    }),
    {
      source: JUMP_PHYSICS_SOURCE,
      units: JUMP_PHYSICS_UNITS,
      initialSpeed: 6,
      gravity: 20,
      landingCooldownMs: 0,
      groundSnapDistance: 0,
      terrainFallback: 0,
    },
  );
  assert.equal(
    sampleGroundElevation({ terrain: null }, 10, 20, resolveJumpPhysics({})),
    0,
  );
  assert.equal(config.jumpInitialSpeed, 25);
  assert.equal(config.jumpGravity, 49);
  assert.equal(config.jumpGroundSnapDistance, 1.2);
  assert.equal(ORIGINAL_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(ORIGINAL_JUMP_INITIAL_SPEED_AT_100 / 20, WORLD_JUMP_INITIAL_SPEED_AT_100);
  assert.equal(ORIGINAL_JUMP_GRAVITY / 20, WORLD_JUMP_GRAVITY);
  assert.equal(WORLD_JUMP_INITIAL_SPEED_AT_100, 25);
  assert.equal(WORLD_JUMP_GRAVITY, 49);
  const resolved = resolveJumpPhysics({});
  const apexHeight = resolved.initialSpeed ** 2 / (2 * resolved.gravity);
  const airtimeSeconds = 2 * resolved.initialSpeed / resolved.gravity;
  assert.equal(resolved.units, 'world-units');
  assert.ok(Math.abs(apexHeight - 625 / 98) < 1e-8);
  assert.ok(Math.abs(airtimeSeconds - 50 / 49) < 1e-8);
});

test('固定步长解析积分在不同 tickRate 下得到一致顶点与落地时刻', () => {
  const world = createWorld('flat-jump', { terrain: null });
  const physics = resolveJumpPhysics({});
  const apexSeconds = physics.initialSpeed / physics.gravity;
  const airtimeSeconds = 2 * apexSeconds;

  for (const { dt, fixedStepMs } of [
    { dt: 0.05, fixedStepMs: 50 },
    { dt: 0.025, fixedStepMs: 25 },
    { dt: 0.01, fixedStepMs: 10 },
  ]) {
    const entity = { x: 100, y: 100 };
    initializeJumpState(entity, world, physics);
    startJumpState(entity, world, 1, physics);
    assert.equal(entity.grounded, false);
    assert.equal(entity.vz, 25);

    const stepsToApex = Math.ceil(apexSeconds / dt);
    for (let step = 0; step < stepsToApex; step += 1) {
      stepJumpState(entity, world, { dt, physics, fixedStepMs });
      const elapsed = (step + 1) * dt;
      const expectedZ = physics.initialSpeed * elapsed
        - 0.5 * physics.gravity * elapsed * elapsed;
      const expectedVz = physics.initialSpeed - physics.gravity * elapsed;
      assert.ok(
        Math.abs(entity.z - expectedZ) < 1e-8,
        `${fixedStepMs}ms 步长在 ${elapsed}s 应满足解析轨迹`,
      );
      assert.ok(Math.abs(entity.vz - expectedVz) < 1e-8);
    }
    assert.ok(
      entity.z >= 6.2 && entity.z <= 6.38,
      `${fixedStepMs}ms 步长应在约 6.38 峰值附近，实际 ${entity.z}`,
    );

    const stepsToLand = Math.ceil(airtimeSeconds / dt);
    let landed = false;
    for (let step = stepsToApex; step < stepsToLand; step += 1) {
      landed = stepJumpState(entity, world, {
        dt,
        physics,
        fixedStepMs,
      }).landed || landed;
    }
    assert.equal(landed, true);
    assert.equal(entity.grounded, true);
    assert.equal(entity.z, 0);
    assert.equal(entity.vz, 0);
    assert.equal(canStartJump(entity), false);
    assert.equal(
      entity.jumpCooldownTicks * fixedStepMs >= physics.landingCooldownMs,
      true,
    );
  }
});

test('跳跃使用服务端权威地形高度起跳与落地', () => {
  const terrain = getTerrain('199');
  const world = createWorld('terrain-jump', {
    terrain,
    width: terrain.mapWidth,
    height: terrain.mapHeight,
  });
  const physics = resolveJumpPhysics({});
  const entity = { x: 5_000, y: 10_000 };
  const expectedGround = getTerrainHeight(terrain, entity.x, entity.y);
  assert.ok(Number.isFinite(expectedGround));

  initializeJumpState(entity, world, physics);
  assert.equal(entity.z, expectedGround);
  startJumpState(entity, world, 3, physics);

  let highest = entity.z;
  let landed = false;
  for (let step = 0; step < 24; step += 1) {
    landed = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    }).landed || landed;
    highest = Math.max(highest, entity.z);
  }
  assert.equal(landed, true);
  assert.ok(highest > expectedGround + 6);
  assert.equal(entity.z, expectedGround);
  assert.equal(entity.vz, 0);
  assert.equal(entity.grounded, true);
  assert.equal(entity.jumpSeq, 3);
});

test('陡坡行走始终贴地，起跳跨越高落差后按 g=49 连续下落并落地', () => {
  const terrain = getTerrain('299');
  const world = createWorld('zone299-slope', {
    terrain,
    width: terrain.mapWidth,
    height: terrain.mapHeight,
  });
  const physics = resolveJumpPhysics({});
  const entity = { x: 18_967, y: 8_378 };
  initializeJumpState(entity, world, physics);
  assert.ok(entity.z > 391);
  assert.equal(entity.z, getTerrainHeight(terrain, entity.x, entity.y));

  for (const y of [8_377.5, 8_377, 8_376, 8_374, 8_372]) {
    entity.y = y;
    const step = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    });
    assert.equal(step.landed, false);
    assert.equal(entity.grounded, true);
    assert.equal(entity.vz, 0);
    assert.equal(entity.z, sampleGroundElevation(world, entity.x, entity.y, physics));
  }

  entity.x = 18_967;
  entity.y = 8_378;
  const jumpGround = sampleGroundElevation(world, entity.x, entity.y, physics);
  resetJumpState(entity, world, physics);
  startJumpState(entity, world, 3, physics);
  assert.equal(entity.grounded, false);
  assert.equal(entity.vz, 25);
  entity.y = 8_372;
  const landingGround = sampleGroundElevation(world, entity.x, entity.y, physics);
  assert.ok(jumpGround - landingGround > 40);

  let previousVz = entity.vz;
  let landedAt = null;
  for (let step = 1; step <= 60; step += 1) {
    const result = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    });
    if (!result.landed) {
      assert.equal(entity.grounded, false);
      assert.ok(
        Math.abs((previousVz - entity.vz) / 0.05 - physics.gravity) < 1e-6,
      );
      previousVz = entity.vz;
    } else {
      landedAt = step * 0.05;
      break;
    }
  }

  const expectedSeconds = (
    25
    + Math.sqrt(
      physics.initialSpeed ** 2
      - 2 * physics.gravity * (landingGround - jumpGround),
    )
  ) / physics.gravity;
  assert.ok(landedAt !== null);
  assert.ok(Math.abs(landedAt - expectedSeconds) <= 0.05 + 1e-6);
  assert.equal(entity.grounded, true);
  assert.equal(entity.vz, 0);
  assert.equal(entity.z, landingGround);
});

test('RR-W006F 空中落地严格使用 ground > predictedZ，不保留 +1e-6 容差', () => {
  const world = createWorld('jump-ground-boundary', { terrain: null });
  const physics = resolveJumpPhysics({});
  const riseAt50Ms =
    physics.initialSpeed * 0.05 - 0.5 * physics.gravity * 0.05 ** 2;
  const cases = [
    {
      name: '预测高度等于支撑面，原版仍保持空中',
      startZ: -riseAt50Ms,
      landed: false,
    },
    {
      name: '预测高度高于支撑面 5e-7，仍应保持空中',
      startZ: -riseAt50Ms + 5e-7,
      landed: false,
    },
    {
      name: '预测高度低于支撑面 5e-7，应立即落地',
      startZ: -riseAt50Ms - 5e-7,
      landed: true,
    },
  ];

  for (const { startZ, landed } of cases) {
    const entity = {
      x: 100,
      y: 100,
      z: startZ,
      vz: physics.initialSpeed,
      grounded: false,
      jumpCooldownTicks: 0,
    };
    const step = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    });
    assert.equal(step.landed, landed);
    assert.equal(entity.grounded, landed);
    if (landed) {
      assert.equal(entity.z, 0);
      assert.equal(entity.vz, 0);
    } else {
      assert.ok(Math.abs(entity.z - 5e-7) < 1e-12);
      assert.ok(
        Math.abs(entity.vz - (physics.initialSpeed - physics.gravity * 0.05))
          < 1e-12,
      );
    }
  }
});

test('起跳后同 tick 上坡只由 predictedZ 与当前权威地面比较决定落地', () => {
  const terrain = getTerrain('199');
  const world = createWorld('zone199-uphill-jump', {
    terrain,
    width: terrain.mapWidth,
    height: terrain.mapHeight,
  });
  const physics = resolveJumpPhysics({});
  const predictedRiseAt50Ms =
    physics.initialSpeed * 0.05 - 0.5 * physics.gravity * 0.05 ** 2;

  for (const { x, y, expectedLanded } of [
    { x: 9_624.5, y: 10, expectedLanded: false },
    { x: 9_625, y: 10, expectedLanded: true },
  ]) {
    const entity = { x, y };
    initializeJumpState(entity, world, physics);
    const startGround = entity.z;
    startJumpState(entity, world, 1, physics);
    entity.x = x + 0.5;
    const groundAtDestination = sampleGroundElevation(
      world,
      entity.x,
      entity.y,
      physics,
    );
    const groundRise = groundAtDestination - startGround;
    assert.equal(groundRise > predictedRiseAt50Ms, expectedLanded);

    const step = stepJumpState(entity, world, {
      dt: 0.05,
      physics,
      fixedStepMs: 50,
    });
    assert.equal(step.landed, expectedLanded);
    assert.equal(entity.grounded, expectedLanded);
    if (expectedLanded) {
      assert.equal(entity.z, groundAtDestination);
      assert.equal(entity.vz, 0);
    } else {
      assert.ok(
        Math.abs(entity.z - (startGround + predictedRiseAt50Ms)) < 1e-9,
      );
      assert.ok(
        Math.abs(entity.vz - (physics.initialSpeed - physics.gravity * 0.05))
          < 1e-9,
      );
    }
  }
});

test('input.jump 使用独立序号并返回可预测 ack 与空中/冷却拒绝', () => {
  const world = createWorld('jump-input');
  const hub = createHub([world]);
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity();
  initializeJumpState(entity, world, hub.jumpPhysics);
  runtime.entities.set(entity.id, entity);
  const messages = [];
  const connection = createConnection(runtime, entity, messages);
  hub.connections.add(connection);

  hub.handleMessage(connection, {
    v: 1,
    type: 'input.jump',
    seq: 1,
    payload: { seq: 1 },
  });
  assert.equal(connection.lastJumpSeq, 1);
  assert.equal(entity.jumpSeq, 1);
  assert.equal(entity.grounded, false);
  assert.equal(entity.vz, 25);
  const ack = messages.find((message) => (
    message.type === 'input.ack' && message.payload.inputType === 'jump'
  ));
  assert.deepEqual(ack.payload, {
    inputType: 'jump',
    jumpSeq: 1,
    accepted: true,
    tick: 0,
    z: 0,
    vz: 25,
    grounded: false,
  });

  hub.handleJumpInput(connection, { seq: 1 });
  hub.handleJumpInput(connection, { seq: 2 });
  assert.deepEqual(errorCodes(messages), [
    'STALE_JUMP_INPUT',
    'JUMP_NOT_GROUNDED',
  ]);
  assert.equal(connection.lastJumpSeq, 2);
  assert.equal(entity.jumpSeq, 1);
  assert.equal(entity.grounded, false);
  assert.equal(entity.vz, 25);

  const landingSteps = Math.ceil(
    (2 * entity.vz / hub.jumpPhysics.gravity) / 0.05,
  );
  for (let step = 0; step < landingSteps; step += 1) {
    hub.runSimulationStep(0.05, 1_000_000 + step * 50);
  }
  assert.equal(entity.grounded, true);
  assert.equal(entity.z, 0);
  assert.equal(entity.jumpCooldownTicks, 2);

  hub.handleJumpInput(connection, { seq: 3 });
  assert.equal(errorCodes(messages).at(-1), 'JUMP_COOLDOWN');
  assert.equal(connection.lastJumpSeq, 3);
  assert.equal(entity.jumpSeq, 1);
  assert.equal(entity.grounded, true);
  assert.equal(entity.vz, 0);

  hub.runSimulationStep(0.05, 1_000_850);
  hub.runSimulationStep(0.05, 1_000_900);
  assert.equal(entity.jumpCooldownTicks, 0);
  hub.handleJumpInput(connection, { seq: 3 });
  assert.equal(errorCodes(messages).at(-1), 'STALE_JUMP_INPUT');
  assert.equal(entity.grounded, true);
  hub.handleJumpInput(connection, { seq: 4 });
  assert.equal(connection.lastJumpSeq, 4);
  assert.equal(entity.jumpSeq, 4);
  assert.equal(entity.grounded, false);
});

test('无效序号、超频和死亡输入被拒绝且不改变跳跃状态', () => {
  const world = createWorld('jump-reject');
  const hub = createHub([world]);
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity();
  initializeJumpState(entity, world, hub.jumpPhysics);
  runtime.entities.set(entity.id, entity);

  const invalidMessages = [];
  const invalidConnection = createConnection(runtime, entity, invalidMessages);
  for (const seq of [0, -1, 1.5, '1', null]) {
    hub.handleJumpInput(invalidConnection, { seq });
  }
  assert.deepEqual(errorCodes(invalidMessages), [
    'STALE_JUMP_INPUT',
    'STALE_JUMP_INPUT',
    'STALE_JUMP_INPUT',
    'STALE_JUMP_INPUT',
    'STALE_JUMP_INPUT',
  ]);
  assert.equal(entity.jumpSeq, 0);
  assert.equal(entity.grounded, true);

  const rateMessages = [];
  const rateConnection = createConnection(runtime, entity, rateMessages);
  for (let seq = 1; seq <= 11; seq += 1) {
    hub.handleJumpInput(rateConnection, { seq });
  }
  assert.equal(errorCodes(rateMessages).at(-1), 'RATE_LIMITED');
  assert.equal(rateConnection.lastJumpSeq, 11);
  assert.equal(entity.jumpSeq, 1);
  hub.handleJumpInput(rateConnection, { seq: 11 });
  assert.equal(errorCodes(rateMessages).at(-1), 'STALE_JUMP_INPUT');

  const deadEntity = createEntity({
    id: 202,
    dead: true,
    hp: 0,
  });
  initializeJumpState(deadEntity, world, hub.jumpPhysics);
  runtime.entities.set(deadEntity.id, deadEntity);
  const deadMessages = [];
  const deadConnection = createConnection(runtime, deadEntity, deadMessages);
  hub.handleJumpInput(deadConnection, { seq: 1 });
  assert.deepEqual(errorCodes(deadMessages), ['PLAYER_DEAD']);
  assert.equal(deadConnection.lastJumpSeq, 1);
  assert.equal(deadEntity.jumpSeq, 0);
  assert.equal(deadEntity.grounded, true);
  hub.handleJumpInput(deadConnection, { seq: 1 });
  assert.deepEqual(errorCodes(deadMessages), [
    'PLAYER_DEAD',
    'STALE_JUMP_INPUT',
  ]);
});

test('session.ready 与 world.snapshot 暴露跳跃权威字段和原版规则', () => {
  const world = WORLDS.get('199');
  const hub = createHub([world], {}, {
    saveCharacterRuntime() {},
    saveCharacterPosition() {},
  });
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity({ x: 5_000, y: 10_000 });
  initializeJumpState(entity, world, hub.jumpPhysics);
  startJumpState(entity, world, 9, hub.jumpPhysics);
  runtime.entities.set(entity.id, entity);
  const messages = [];
  const connection = createConnection(runtime, entity, messages);
  connection.character = { id: entity.id };
  hub.connections.add(connection);
  hub.mobSnapshotDelta = () => [];
  hub.visibleMobs = () => [];
  hub.questSummaries = () => [];
  hub.playerPayload = () => ({});

  hub.broadcastSnapshot(runtime);
  const snapshot = messages.find((message) => (
    message.type === 'world.snapshot'
  ));
  assert.ok(snapshot);
  const player = snapshot.payload.players.find((entry) => entry.id === entity.id);
  assert.equal(player.z, Math.round(entity.z * 100) / 100);
  assert.equal(player.vz, 25);
  assert.equal(player.grounded, false);
  assert.equal(player.jumpSeq, 9);

  const session = hub.sessionPayload(connection, runtime);
  assert.equal(session.self.z, player.z);
  assert.equal(session.self.vz, 25);
  assert.equal(session.self.grounded, false);
  assert.equal(session.self.jumpSeq, 9);
  assert.deepEqual(session.movementRules.jump, {
    source: 'original-client-rr-w006d',
    units: 'world-units',
    initialSpeed: 25,
    gravity: 49,
    rating: 100,
    ratingSource: JUMP_PHYSICS_RATING_SOURCE,
    clientUnitsPerWorldUnit: 20,
    landingCooldownMs: 100,
    groundSnapDistance: 1.2,
    terrainFallback: 0,
    airControl: 'same-as-ground',
  });
});

test('会话规则与权威起跳按实体实际移速评级计算初速', () => {
  const world = WORLDS.get('199');
  const hub = createHub([world], {}, {
    saveCharacterRuntime() {},
    saveCharacterPosition() {},
  });
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity({ baseRunSpeed: 50 });
  hub.moveSpeedForEntity(entity);
  initializeJumpState(entity, world, hub.jumpPhysics);
  runtime.entities.set(entity.id, entity);
  const messages = [];
  const connection = createConnection(runtime, entity, messages);
  connection.character = { id: entity.id };
  hub.connections.add(connection);
  hub.mobSnapshotDelta = () => [];
  hub.visibleMobs = () => [];
  hub.questSummaries = () => [];
  hub.playerPayload = () => ({});

  const expectedClientSpeed = 500 * 0.5 ** 0.25;
  const expectedWorldSpeed = expectedClientSpeed / 20;
  const expectedRoundedWorldSpeed = Math.round(expectedWorldSpeed * 100) / 100;
  const session = hub.sessionPayload(connection, runtime);
  assert.equal(session.movementRules.jump.rating, 50);
  assert.equal(session.movementRules.jump.clientUnitsPerWorldUnit, 20);
  assert.equal(session.movementRules.jump.initialSpeed, expectedRoundedWorldSpeed);
  assert.equal(session.movementRules.jump.gravity, 49);

  hub.handleJumpInput(connection, { seq: 1 });
  assert.equal(entity.jumpRating, 50);
  assert.equal(entity.grounded, false);
  assert.ok(Math.abs(entity.vz - expectedWorldSpeed) < 1e-12);
  const ack = messages.find((message) => (
    message.type === 'input.ack' && message.payload.inputType === 'jump'
  ));
  assert.equal(ack.payload.vz, expectedRoundedWorldSpeed);
});

test('死亡、复活与重连会清除空中速度并从地面重新开始', () => {
  const world = createWorld('jump-lifecycle', {
    spawn: { x: 400, y: 500 },
  });
  const saved = [];
  const hub = createHub([world], {}, {
    saveCharacterRuntime(id, state) {
      saved.push({ id, state });
    },
  });
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity();
  initializeJumpState(entity, world, hub.jumpPhysics);
  startJumpState(entity, world, 7, hub.jumpPhysics);
  stepJumpState(entity, world, {
    dt: 0.1,
    physics: hub.jumpPhysics,
    fixedStepMs: 50,
  });
  runtime.entities.set(entity.id, entity);
  const messages = [];
  const connection = createConnection(runtime, entity, messages);
  connection.character = { id: entity.id, worldId: world.id };
  hub.connections.add(connection);
  hub.ensureMobRuntime = () => ({
    clearAggroForPlayer() {},
  });
  hub.playerPayload = () => ({});
  hub.refreshConnectionCombat = () => {};
  hub.emitPlayerUpdate = () => {};
  hub.broadcastSnapshot = () => {};

  hub.handlePlayerDeath(
    connection,
    { id: 'mob:test', name: '测试怪', mobId: 1 },
    { damage: 999 },
    2_000,
  );
  assert.equal(entity.dead, true);
  assert.equal(entity.grounded, true);
  assert.equal(entity.vz, 0);
  assert.equal(entity.z, 0);
  assert.equal(entity.jumpSeq, 7);

  startJumpState(entity, world, 8, hub.jumpPhysics);
  stepJumpState(entity, world, {
    dt: 0.1,
    physics: hub.jumpPhysics,
    fixedStepMs: 50,
  });
  assert.equal(entity.grounded, false);
  assert.ok(entity.z > 0);
  hub.respawnConnection(connection, { reason: 'manual', now: 3_000 });
  assert.equal(entity.dead, false);
  assert.equal(entity.grounded, true);
  assert.equal(entity.vz, 0);
  assert.equal(entity.z, 0);
  assert.equal(entity.jumpSeq, 8);
  assert.equal(saved.length, 2);
  for (const { state } of saved) {
    assert.equal('z' in state, false);
    assert.equal('vz' in state, false);
    assert.equal('grounded' in state, false);
    assert.equal('jumpSeq' in state, false);
  }

  const reconnected = createEntity({ x: 400, y: 500 });
  initializeJumpState(reconnected, world, hub.jumpPhysics);
  assert.equal(reconnected.z, 0);
  assert.equal(reconnected.vz, 0);
  assert.equal(reconnected.grounded, true);
  assert.equal(reconnected.jumpSeq, 0);
});

test('跨 Zone 传送会重置空中状态到目标区权威地面并保留连接确认序号', () => {
  const sourceWorld = WORLDS.get('199');
  const destinationWorld = WORLDS.get('299');
  const hub = createHub([sourceWorld, destinationWorld], {}, {
    saveCharacterRuntime() {},
    teleportCharacter(id, target) {
      return {
        id,
        worldId: target.worldId,
        x: target.x,
        y: target.y,
      };
    },
  });
  const sourceRuntime = hub.runtimes.get(sourceWorld.id);
  const destinationRuntime = hub.runtimes.get(destinationWorld.id);
  const entity = createEntity({ x: 5_000, y: 10_000 });
  initializeJumpState(entity, sourceWorld, hub.jumpPhysics);
  startJumpState(entity, sourceWorld, 12, hub.jumpPhysics);
  stepJumpState(entity, sourceWorld, {
    dt: 0.1,
    physics: hub.jumpPhysics,
    fixedStepMs: 50,
  });
  assert.equal(entity.grounded, false);
  assert.ok(entity.z > sampleGroundElevation(
    sourceWorld,
    entity.x,
    entity.y,
    hub.jumpPhysics,
  ));
  sourceRuntime.entities.set(entity.id, entity);
  const messages = [];
  const connection = createConnection(sourceRuntime, entity, messages);
  connection.character = { id: entity.id, worldId: sourceWorld.id };
  connection.lastJumpSeq = 12;
  hub.connections.add(connection);
  hub.refreshConnectionCombat = () => {};
  hub.ensureMobRuntime = () => ({
    clearAggroForPlayer() {},
  });
  hub.sessionPayload = () => ({ world: destinationWorld.id });
  hub.broadcastSnapshot = () => {};

  hub.handleTravel(connection, { worldId: destinationWorld.id });
  assert.equal(connection.runtime, destinationRuntime);
  assert.equal(sourceRuntime.entities.has(entity.id), false);
  assert.equal(destinationRuntime.entities.get(entity.id), entity);
  assert.equal(entity.grounded, true);
  assert.equal(entity.vz, 0);
  assert.equal(entity.jumpSeq, 12);
  assert.equal(connection.lastJumpSeq, 12);
  assert.equal(
    entity.z,
    sampleGroundElevation(
      destinationWorld,
      entity.x,
      entity.y,
      hub.jumpPhysics,
    ),
  );
});
