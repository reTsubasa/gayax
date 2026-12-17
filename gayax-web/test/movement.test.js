import assert from 'node:assert/strict';
import test from 'node:test';

import { config } from '../src/config.js';
import { GameHub } from '../src/realtime.js';
import {
  MAX_EFFECTIVE_MOVE_SPEED,
  NPC_RUN_SPEED_BY_HP_PERCENT,
  PC_RUN_SPEED_BY_HP_PERCENT,
  PLAYER_MOVE_SPEED_SOURCE,
  WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
  hpSpeedModifier,
  hpPercentForRunSpeed,
  moveSpeedToWorldUnitsPerSecond,
  resolveMobMoveSpeed,
  resolveMoveSpeedProfile,
  resolvePlayerMoveSpeed,
  runSpeedTableValue,
  weightSpeedPenalty,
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

test('PC 移速使用原版 HP 加性修正并支持部署基准覆盖', () => {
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
    27,
  );
  assert.equal(config.moveSpeed, 100);
  assert.notEqual(config.moveSpeed, 220);
});

test('原版速度公式黄金向量覆盖加性修正、重量、夹取与 NPC 类型', () => {
  assert.equal(WORLD_UNITS_PER_SPEED_POINT_PER_SECOND, 0.1);
  assert.equal(MAX_EFFECTIVE_MOVE_SPEED, 255);
  assert.equal(hpSpeedModifier({ hp: 200, maxHp: 200 }), 0);
  assert.equal(hpSpeedModifier({ hp: 20, maxHp: 200 }), -50);
  assert.equal(hpSpeedModifier({ hp: 1, maxHp: 100, npc: true }), -70);
  assert.equal(weightSpeedPenalty({ itemsWeight: 99, strength: 100 }), 0);
  assert.equal(weightSpeedPenalty({ itemsWeight: 100, strength: 100 }), 0);
  assert.equal(weightSpeedPenalty({ itemsWeight: 200, strength: 100 }), -100);
  assert.equal(moveSpeedToWorldUnitsPerSecond(100), 10);
  assert.equal(moveSpeedToWorldUnitsPerSecond(-50), 0);
  assert.equal(moveSpeedToWorldUnitsPerSecond(300), 25.5);

  const full = resolveMoveSpeedProfile({
    hp: 200,
    maxHp: 200,
    itemsWeight: 0,
    strength: 100,
  });
  assert.equal(full.rawModSpeed, 100);
  assert.equal(full.effectiveMoveSpeed, 100);
  assert.equal(full.worldUnitsPerSecond, 10);

  const additive = resolveMoveSpeedProfile({
    hp: 20,
    maxHp: 200,
    speedMod: 20,
  });
  assert.equal(additive.hpSpeedModifier, -50);
  assert.equal(additive.rawModSpeed, 70);
  assert.equal(additive.effectiveMoveSpeed, 70);
  assert.equal(additive.worldUnitsPerSecond, 7);

  const overloaded = resolveMoveSpeedProfile({
    hp: 200,
    maxHp: 200,
    itemsWeight: 200,
    strength: 100,
  });
  assert.equal(overloaded.weightSpeedModifier, -100);
  assert.equal(overloaded.rawModSpeed, 0);
  assert.equal(overloaded.effectiveMoveSpeed, 0);

  const negative = resolveMoveSpeedProfile({
    hp: 200,
    maxHp: 200,
    speedMod: -120,
  });
  assert.equal(negative.rawModSpeed, -20);
  assert.equal(negative.effectiveMoveSpeed, 0);

  const overspeed = resolveMoveSpeedProfile({
    hp: 200,
    maxHp: 200,
    speedMod: 250,
  });
  assert.equal(overspeed.rawModSpeed, 350);
  assert.equal(overspeed.effectiveMoveSpeed, 255);
  assert.equal(overspeed.worldUnitsPerSecond, 25.5);

  const npcWounded = resolveMobMoveSpeed({
    runSpeed: 100,
    hp: 10,
    maxHp: 100,
    positionType: 'randomwalk',
  });
  assert.equal(npcWounded.hpSpeedModifier, -70);
  assert.equal(npcWounded.rawModSpeed, 30);
  assert.equal(npcWounded.worldUnitsPerSecond, 3);

  const fixed = resolveMobMoveSpeed({
    runSpeed: 127,
    positionType: 'fixed',
  });
  assert.equal(fixed.rawModSpeed, -9873);
  assert.equal(fixed.effectiveMoveSpeed, 0);
  assert.equal(fixed.worldUnitsPerSecond, 0);

  const statue = resolveMobMoveSpeed({
    runSpeed: -10000,
    positionType: 'statue',
  });
  assert.equal(statue.rawModSpeed, -20000);
  assert.equal(statue.effectiveMoveSpeed, 0);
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

  assert.ok(Math.abs(runForOneSecond(200).x - 510) < 1e-6);
  assert.ok(Math.abs(runForOneSecond(60).x - 508.4) < 1e-6);
  assert.ok(Math.abs(runForOneSecond(20).x - 505) < 1e-6);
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
  for (let tick = 0; tick < 30; tick += 1) {
    monotonicTime += 50;
    hub.tick();
  }
  assert.equal(entity.x < 503, true);
  assert.ok(entity.y > 510);
  assert.equal(entity.moveBlockedX, true);
  assert.equal(entity.moveBlockedY, false);

  entity.dirX = 0;
  entity.dirY = 0;
  monotonicTime += 50;
  hub.tick();
  assert.equal(entity.moveBlockedX, false);
  assert.equal(entity.moveBlockedY, false);
});
