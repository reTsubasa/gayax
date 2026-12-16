import assert from 'node:assert/strict';
import test from 'node:test';

import { config } from '../src/config.js';
import { GameHub } from '../src/realtime.js';
import {
  NPC_RUN_SPEED_BY_HP_PERCENT,
  PC_RUN_SPEED_BY_HP_PERCENT,
  PLAYER_MOVE_SPEED_SOURCE,
  hpPercentForRunSpeed,
  resolvePlayerMoveSpeed,
  runSpeedTableValue,
} from '../src/movement.js';

test('原版 HP 移速表归档保留 100 档 PC/NPC 数值与原文件身份', () => {
  assert.equal(PC_RUN_SPEED_BY_HP_PERCENT.length, 100);
  assert.equal(NPC_RUN_SPEED_BY_HP_PERCENT.length, 100);
  assert.equal(PLAYER_MOVE_SPEED_SOURCE.tableBytes, 1052);
  assert.equal(
    PLAYER_MOVE_SPEED_SOURCE.tableSha256,
    '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
  );
  assert.deepEqual(
    [
      PC_RUN_SPEED_BY_HP_PERCENT[0],
      PC_RUN_SPEED_BY_HP_PERCENT[10],
      PC_RUN_SPEED_BY_HP_PERCENT[20],
      PC_RUN_SPEED_BY_HP_PERCENT[30],
      PC_RUN_SPEED_BY_HP_PERCENT[99],
    ],
    [50, 70, 84, 100, 100],
  );
  assert.deepEqual(
    [
      NPC_RUN_SPEED_BY_HP_PERCENT[0],
      NPC_RUN_SPEED_BY_HP_PERCENT[10],
      NPC_RUN_SPEED_BY_HP_PERCENT[20],
      NPC_RUN_SPEED_BY_HP_PERCENT[30],
      NPC_RUN_SPEED_BY_HP_PERCENT[40],
    ],
    [30, 50, 70, 83, 100],
  );
});

test('HP 百分比按原版丢失血量四舍五入后反向求值', () => {
  assert.equal(hpPercentForRunSpeed(100, 100), 100);
  assert.equal(hpPercentForRunSpeed(50, 100), 50);
  assert.equal(hpPercentForRunSpeed(10, 100), 10);
  assert.equal(hpPercentForRunSpeed(1, 3), 33);
  assert.equal(hpPercentForRunSpeed(1, 200), 1);
  assert.equal(hpPercentForRunSpeed(0, 100), 1);
  assert.equal(hpPercentForRunSpeed(150, 100), 100);
  assert.equal(hpPercentForRunSpeed(10, 0), 100);
});

test('PC 移速复用原版 50/70/84/100 档并支持部署基准覆盖', () => {
  assert.equal(runSpeedTableValue({ hpPercent: 0 }), 50);
  assert.equal(runSpeedTableValue({ hpPercent: 10 }), 50);
  assert.equal(runSpeedTableValue({ hpPercent: 11 }), 70);
  assert.equal(runSpeedTableValue({ hpPercent: 20 }), 70);
  assert.equal(runSpeedTableValue({ hpPercent: 21 }), 84);
  assert.equal(runSpeedTableValue({ hpPercent: 30 }), 84);
  assert.equal(runSpeedTableValue({ hpPercent: 31 }), 100);
  assert.equal(runSpeedTableValue({ hpPercent: 100 }), 100);
  assert.equal(resolvePlayerMoveSpeed({ hp: 200, maxHp: 200 }), 100);
  assert.equal(resolvePlayerMoveSpeed({ hp: 100, maxHp: 200 }), 100);
  assert.equal(resolvePlayerMoveSpeed({ hp: 60, maxHp: 200 }), 84);
  assert.equal(resolvePlayerMoveSpeed({ hp: 40, maxHp: 200 }), 70);
  assert.equal(resolvePlayerMoveSpeed({ hp: 20, maxHp: 200 }), 50);
  assert.equal(
    resolvePlayerMoveSpeed({ hp: 200, maxHp: 200, baseSpeed: 77 }),
    77,
  );
  assert.equal(
    resolvePlayerMoveSpeed({ hp: 20, maxHp: 200, baseSpeed: 77 }),
    39,
  );
  assert.equal(config.moveSpeed, 100);
  assert.notEqual(config.moveSpeed, 220);
});

test('GameHub 每秒位移采用当前生命档位对应速度', () => {
  let monotonicTime = 0;
  const hub = new GameHub(
    {},
    {
      worlds: new Map(),
      now: () => 1_800_000_000_000 + monotonicTime,
      monotonicNow: () => monotonicTime,
      config: {
        ...config,
        tickRate: 20,
        snapshotRate: 2,
        moveSpeed: 100,
        mobAiEnabled: false,
      },
    },
  );
  const world = {
    id: 'movement-test',
    width: 2000,
    height: 2000,
    obstacles: [],
    terrain: null,
  };
  function runForOneSecond(hp) {
    const entity = {
      id: 1,
      x: 500,
      y: 500,
      hp,
      maxHp: 200,
      dirX: 1,
      dirY: 0,
      dead: false,
    };
    const runtime = {
      world,
      tick: 0,
      entities: new Map([[entity.id, entity]]),
      mobRuntime: null,
      lastMobRepopCheckAt: monotonicTime,
    };
    hub.runtimes.set(world.id, runtime);
    for (let tick = 0; tick < 20; tick += 1) {
      monotonicTime += 50;
      hub.tick();
    }
    hub.runtimes.delete(world.id);
    return entity;
  }

  assert.equal(Math.round(runForOneSecond(200).x), 600);
  assert.equal(Math.round(runForOneSecond(60).x), 584);
  assert.equal(Math.round(runForOneSecond(20).x), 550);
});

test('GameHub 碰撞轴在玩家快照中显式标记并沿另一轴滑动', () => {
  let monotonicTime = 0;
  const hub = new GameHub(
    {},
    {
      worlds: new Map(),
      now: () => 1_800_000_000_000 + monotonicTime,
      monotonicNow: () => monotonicTime,
      config: {
        ...config,
        tickRate: 20,
        snapshotRate: 2,
        moveSpeed: 100,
        characterRadius: 18,
        mobAiEnabled: false,
      },
    },
  );
  const world = {
    id: 'movement-blocked-test',
    width: 2000,
    height: 2000,
    obstacles: [{ x: 520, y: 400, w: 100, h: 200 }],
    terrain: null,
  };
  const entity = {
    id: 2,
    x: 500,
    y: 500,
    hp: 200,
    maxHp: 200,
    dirX: 1,
    dirY: 1,
    dead: false,
  };
  const runtime = {
    world,
    tick: 0,
    entities: new Map([[entity.id, entity]]),
    mobRuntime: null,
    lastMobRepopCheckAt: monotonicTime,
  };
  hub.runtimes.set(world.id, runtime);
  for (let tick = 0; tick < 10; tick += 1) {
    monotonicTime += 50;
    hub.tick();
  }
  assert.equal(entity.x, 500);
  assert.ok(entity.y > 520);
  assert.equal(entity.moveBlockedX, true);
  assert.equal(entity.moveBlockedY, false);

  entity.dirX = 0;
  entity.dirY = 0;
  monotonicTime += 50;
  hub.tick();
  assert.equal(entity.moveBlockedX, false);
  assert.equal(entity.moveBlockedY, false);
});
