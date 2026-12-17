import assert from 'node:assert/strict';
import test from 'node:test';

import { config } from '../src/config.js';
import { GameHub } from '../src/realtime.js';
import { createApplication } from '../src/server.js';

function createWorld() {
  return {
    id: 'scheduler-test',
    width: 2_000,
    height: 2_000,
    spawn: { x: 500, y: 500 },
    obstacles: [],
    props: [],
    terrain: null,
  };
}

function createMovementHub(delayMs = 0, overrides = {}) {
  const world = createWorld();
  let wallNow = 1_000 + delayMs;
  let monotonicNow = 1_000;
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      worlds: new Map([[world.id, world]]),
      now: () => wallNow,
      monotonicNow: () => monotonicNow,
      logger: { error() {} },
      config: {
        ...config,
        tickRate: 20,
        snapshotRate: 10,
        tickMaxCatchUpMs: 500,
        moveSpeed: 100,
        mobAiEnabled: false,
        ...overrides,
      },
    },
  );
  return {
    hub,
    world,
    runtime: hub.runtimes.get(world.id),
    advance(ms) {
      wallNow += ms;
      monotonicNow += ms;
    },
    wallNow: () => wallNow,
    monotonicNow: () => monotonicNow,
    setMonotonic(value) {
      monotonicNow = value;
    },
    setWall(value) {
      wallNow = value;
    },
  };
}

function createEntity(id = 1) {
  return {
    id,
    name: '调度测试角色',
    color: '#65d6c4',
    x: 500,
    y: 500,
    hp: 200,
    maxHp: 200,
    dirX: 1,
    dirY: 0,
    dead: false,
    respawnAt: null,
    level: 1,
  };
}

function createConnection(runtime, entity, messages = [], savedStates = []) {
  return {
    id: `connection:${entity.id}`,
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
  };
}

test('200-500ms 调度延迟按固定 50ms 子步精确补齐位移与 tick', () => {
  for (const delayMs of [200, 350, 500]) {
    const harness = createMovementHub(delayMs);
    const entity = createEntity();
    harness.runtime.entities.set(entity.id, entity);
    harness.hub.lastTickAt = harness.monotonicNow();

    harness.advance(delayMs);
    harness.hub.tick();

    assert.equal(entity.x, 500 + delayMs * 0.01, `${delayMs}ms 位移应精确`);
    assert.equal(harness.runtime.tick, delayMs / 50);
    const diagnostics = harness.hub.schedulerDiagnostics();
    assert.equal(diagnostics.fixedStepMs, 50);
    assert.equal(diagnostics.lastSteps, delayMs / 50);
    assert.equal(diagnostics.lastDroppedMs, 0);
  }
});

test('不足一个子步的真实时间会保留到下一次调度而不丢位移', () => {
  const harness = createMovementHub();
  const entity = createEntity();
  harness.runtime.entities.set(entity.id, entity);
  harness.hub.lastTickAt = harness.monotonicNow();

  harness.advance(30);
  harness.hub.tick();
  assert.equal(entity.x, 500);
  assert.equal(harness.runtime.tick, 0);

  harness.advance(20);
  harness.hub.tick();
  assert.equal(entity.x, 500.5);
  assert.equal(harness.runtime.tick, 1);
  assert.equal(harness.hub.schedulerDiagnostics().lastDroppedMs, 0);
});

test('长停顿最多补 500ms 并重同步，随后不会额外跳步', () => {
  const harness = createMovementHub();
  const entity = createEntity();
  harness.runtime.entities.set(entity.id, entity);
  harness.hub.lastTickAt = harness.monotonicNow();

  harness.advance(2_000);
  harness.hub.tick();

  assert.equal(entity.x, 505);
  assert.equal(harness.runtime.tick, 10);
  let diagnostics = harness.hub.schedulerDiagnostics();
  assert.equal(diagnostics.lastSimulatedMs, 500);
  assert.equal(diagnostics.lastDroppedMs, 1_500);
  assert.equal(diagnostics.droppedSteps, 30);
  assert.equal(diagnostics.resyncs, 1);

  harness.hub.tick();
  assert.equal(entity.x, 505);
  assert.equal(harness.runtime.tick, 10);

  harness.advance(50);
  harness.hub.tick();
  assert.equal(entity.x, 505.5);
  assert.equal(harness.runtime.tick, 11);
  diagnostics = harness.hub.schedulerDiagnostics();
  assert.equal(diagnostics.lastDroppedMs, 0);
});

test('快照由墙钟到期触发，不以 runtime.tick 取模并合并错过的窗口', () => {
  const harness = createMovementHub(0, { snapshotRate: 4 });
  const entity = createEntity();
  harness.runtime.entities.set(entity.id, entity);
  harness.hub.ensureMobRuntime = () => ({ queryNear: () => [] });
  const messages = [];
  harness.hub.connections.add(createConnection(harness.runtime, entity, messages));
  harness.hub.lastTickAt = harness.monotonicNow();

  harness.advance(300);
  harness.hub.tick();
  assert.equal(harness.runtime.tick, 6);
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 1);
  assert.equal(harness.runtime.nextSnapshotAt, 1_500);
  assert.equal(harness.hub.schedulerDiagnostics().snapshots, 1);

  harness.advance(600);
  harness.hub.tick();
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 2);
  assert.equal(harness.runtime.nextSnapshotAt, 2_000);
  assert.equal(harness.hub.schedulerDiagnostics().coalescedSnapshots, 1);

  harness.advance(50);
  harness.hub.tick();
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 2);
  harness.advance(50);
  harness.hub.tick();
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 3);
});

test('持久化按墙钟到期触发并合并错过的窗口', () => {
  const saved = [];
  const harness = createMovementHub(0, {
    persistIntervalMs: 250,
    snapshotRate: 2,
  });
  harness.hub.db = {
    saveCharacterRuntime(characterId, state) {
      saved.push({ characterId, ...state });
    },
  };
  const entity = createEntity();
  harness.runtime.entities.set(entity.id, entity);
  harness.hub.ensureMobRuntime = () => ({ queryNear: () => [] });
  harness.hub.connections.add(createConnection(harness.runtime, entity));
  harness.hub.lastTickAt = harness.monotonicNow();

  harness.advance(300);
  harness.hub.tick();
  assert.equal(saved.length, 1);
  assert.equal(harness.runtime.nextPersistAt, 1_500);
  assert.equal(harness.hub.schedulerDiagnostics().persists, 1);

  harness.advance(600);
  harness.hub.tick();
  assert.equal(saved.length, 2);
  assert.equal(harness.runtime.nextPersistAt, 2_000);
  assert.equal(harness.hub.schedulerDiagnostics().persists, 2);
  assert.equal(harness.hub.schedulerDiagnostics().coalescedPersists, 1);
});

test('墙钟回拨后重建快照与持久化调度而不冻结维护', () => {
  const saved = [];
  const harness = createMovementHub(0, {
    persistIntervalMs: 250,
    snapshotRate: 4,
  });
  harness.hub.db = {
    saveCharacterRuntime(characterId, state) {
      saved.push({ characterId, ...state });
    },
  };
  const entity = createEntity();
  harness.runtime.entities.set(entity.id, entity);
  harness.hub.ensureMobRuntime = () => ({ queryNear: () => [] });
  const messages = [];
  harness.hub.connections.add(createConnection(harness.runtime, entity, messages));
  harness.hub.lastTickAt = harness.monotonicNow();

  harness.advance(300);
  harness.hub.tick();
  assert.equal(saved.length, 1);
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 1);

  harness.setWall(500);
  harness.advance(50);
  harness.hub.tick();
  assert.equal(harness.hub.schedulerDiagnostics().wallClockResyncs, 1);
  assert.equal(harness.runtime.nextSnapshotAt, 800);
  assert.equal(harness.runtime.nextPersistAt, 800);

  harness.advance(250);
  harness.hub.tick();
  assert.equal(saved.length, 2);
  assert.equal(messages.filter((message) => message.type === 'world.snapshot').length, 2);
});

test('不完整配置仍按规范化 tickRate 启动并使用协议速率字段', () => {
  const world = createWorld();
  let wallNow = 1_000;
  let monotonicNow = 1_000;
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      worlds: new Map([[world.id, world]]),
      now: () => wallNow,
      monotonicNow: () => monotonicNow,
      logger: { error() {} },
      config: {
        ...config,
        tickRate: undefined,
        snapshotRate: undefined,
        tickMaxCatchUpMs: 500,
        mobAiEnabled: false,
      },
    },
  );
  const runtime = hub.runtimes.get(world.id);
  const entity = createEntity();
  runtime.entities.set(entity.id, entity);
  hub.ensureMobRuntime = () => ({ queryNear: () => [] });
  const messages = [];
  hub.connections.add(createConnection(runtime, entity, messages));
  const originalSetInterval = globalThis.setInterval;
  let capturedIntervalMs = null;
  globalThis.setInterval = (callback, intervalMs) => {
    capturedIntervalMs = intervalMs;
    return { unref() {} };
  };
  try {
    hub.start();
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
  assert.equal(capturedIntervalMs, 50);
  wallNow += 100;
  monotonicNow += 100;
  hub.lastTickAt = 1_000;
  hub.tick();
  const snapshot = messages.find((message) => message.type === 'world.snapshot');
  assert.ok(snapshot);
  assert.equal(snapshot.payload.tickRate, 20);
  assert.equal(snapshot.payload.snapshotRate, 10);
});

test('空世界不会在 tick 时预初始化 Mob，只有存在玩家世界会物化', () => {
  const firstWorld = createWorld();
  const secondWorld = {
    ...createWorld(),
    id: 'scheduler-idle-world',
  };
  let wallNow = 1_000;
  let monotonicNow = 1_000;
  const hub = new GameHub(
    { saveCharacterPosition() {} },
    {
      worlds: new Map([
        [firstWorld.id, firstWorld],
        [secondWorld.id, secondWorld],
      ]),
      now: () => wallNow,
      monotonicNow: () => monotonicNow,
      logger: { error() {} },
      config: {
        ...config,
        tickRate: 20,
        snapshotRate: 10,
        tickMaxCatchUpMs: 500,
        mobAiEnabled: true,
      },
    },
  );
  hub.lastTickAt = monotonicNow;
  wallNow += 50;
  monotonicNow += 50;
  hub.tick();
  assert.equal(hub.runtimes.get(firstWorld.id).mobRuntime, null);
  assert.equal(hub.runtimes.get(secondWorld.id).mobRuntime, null);

  const activeRuntime = hub.runtimes.get(firstWorld.id);
  const entity = createEntity();
  activeRuntime.entities.set(entity.id, entity);
  hub.connections.add(createConnection(activeRuntime, entity));
  wallNow += 50;
  monotonicNow += 50;
  hub.tick();
  assert.ok(activeRuntime.mobRuntime);
  assert.equal(hub.runtimes.get(secondWorld.id).mobRuntime, null);
});

test('健康检查输出调度器诊断信息', async () => {
  let currentNow = 5_000;
  let monotonicNow = 5_000;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    monotonicNow: () => monotonicNow,
    tickMaxCatchUpMs: 420,
    persistIntervalMs: 2_500,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
    assert.equal(response.status, 200);
    const health = await response.json();
    assert.equal(health.scheduler.fixedStepMs, 50);
    assert.equal(health.scheduler.maxCatchUpMs, 420);
    assert.equal(health.scheduler.snapshotIntervalMs, 100);
    assert.equal(health.scheduler.persistIntervalMs, 2_500);
    assert.equal(health.scheduler.runs >= 0, true);
  } finally {
    await app.close();
  }
});
