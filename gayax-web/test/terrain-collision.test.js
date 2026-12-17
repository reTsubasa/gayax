import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TERRAIN_COLLISION_ENCODING,
  TERRAIN_COLLISION_SOURCE,
  encodeTerrainForbiddenRle,
  isTerrainCollisionForbidden,
  isTerrainCollisionSnapshotUsable,
} from '../public/terrain-collision.js';
import {
  canOccupyPrediction,
  createPredictionState,
  reconcilePrediction,
  stepPrediction,
} from '../public/predicted-movement.js';
import {
  getTerrain,
  isTerrainForbidden,
  terrainCollisionSnapshot,
} from '../src/terrain.js';
import {
  terrainTileIndex,
} from '../src/terrain-format.js';
import {
  WORLDS,
  canOccupy,
  moveWithCollision,
} from '../src/worlds.js';

function pointInTile(terrain, x, y) {
  return {
    x: ((x + 0.25) * terrain.mapWidth) / terrain.width,
    y: ((y + 0.25) * terrain.mapHeight) / terrain.height,
  };
}

test('共享格子索引保持最近偶数舍入与服务端越界语义', () => {
  const terrain = {
    width: 4,
    height: 4,
    mapWidth: 160,
    mapHeight: 160,
  };
  assert.equal(terrainTileIndex(terrain, 20, 20).x, 0);
  assert.equal(terrainTileIndex(terrain, 60, 60).x, 2);
  assert.equal(terrainTileIndex(terrain, 100, 100).x, 2);
  assert.equal(terrainTileIndex(terrain, 140, 140), null);
  assert.equal(terrainTileIndex(terrain, -0.01, 0), null);
  assert.equal(terrainTileIndex(terrain, 160.01, 0), null);
  assert.equal(terrainTileIndex(null, 0, 0), null);
});

test('G3 禁止格 RLE 跨行编码、二分查询和坏快照降级正确', () => {
  const terrain = {
    width: 4,
    height: 2,
    mapWidth: 40,
    mapHeight: 20,
  };
  const forbidden = new Set(['2,0', '3,0', '0,1']);
  const snapshot = encodeTerrainForbiddenRle(
    terrain,
    (x, y) => forbidden.has(`${x},${y}`),
  );
  assert.equal(snapshot.encoding, TERRAIN_COLLISION_ENCODING);
  assert.equal(snapshot.source, TERRAIN_COLLISION_SOURCE);
  assert.equal(snapshot.initialForbidden, false);
  assert.equal(snapshot.forbiddenCount, 3);
  assert.deepEqual(snapshot.runs, [2, 3, 3]);
  assert.equal(isTerrainCollisionSnapshotUsable(snapshot), true);
  for (let y = 0; y < terrain.height; y += 1) {
    for (let x = 0; x < terrain.width; x += 1) {
      const point = {
        x: (x + 0.25) * 10,
        y: (y + 0.25) * 10,
      };
      assert.equal(
        isTerrainCollisionForbidden(snapshot, point.x, point.y),
        forbidden.has(`${x},${y}`),
        `${x},${y}`,
      );
    }
  }
  assert.equal(isTerrainCollisionForbidden(snapshot, -1, 0), true);
  assert.equal(isTerrainCollisionForbidden(snapshot, 41, 0), true);

  const invalid = { ...snapshot, runs: [2, 3] };
  assert.equal(isTerrainCollisionSnapshotUsable(invalid), false);
  assert.equal(isTerrainCollisionForbidden(invalid, 15, 5), false);
  assert.equal(isTerrainCollisionSnapshotUsable(null), false);
  assert.equal(terrainCollisionSnapshot(null), null);
  assert.throws(
    () => encodeTerrainForbiddenRle(null, () => false),
    /无效地形/,
  );
  assert.throws(
    () => encodeTerrainForbiddenRle(terrain, null),
    /isForbidden/,
  );
});

test('真实 410/199/499 快照与服务端 tinfo 0x80 逐点一致且缓存确定', () => {
  const zone410 = getTerrain('410');
  const snapshot410 = terrainCollisionSnapshot(zone410);
  assert.equal(snapshot410, terrainCollisionSnapshot(zone410));
  assert.equal(Object.isFrozen(snapshot410), true);
  assert.equal(Object.isFrozen(snapshot410.runs), true);
  assert.equal(snapshot410.forbiddenCount, zone410.forbiddenCount);
  assert.equal(isTerrainCollisionSnapshotUsable(snapshot410), true);

  let forbidden410 = 0;
  for (let y = 0; y < zone410.height; y += 1) {
    for (let x = 0; x < zone410.width; x += 1) {
      const point = pointInTile(zone410, x, y);
      const expected = isTerrainForbidden(zone410, point.x, point.y);
      if (expected) forbidden410 += 1;
      assert.equal(
        isTerrainCollisionForbidden(snapshot410, point.x, point.y),
        expected,
        `410:${x},${y}`,
      );
    }
  }
  assert.equal(forbidden410, zone410.forbiddenCount);

  for (const zoneId of ['199', '499']) {
    const terrain = getTerrain(zoneId);
    const snapshot = terrainCollisionSnapshot(terrain);
    assert.equal(snapshot.forbiddenCount, terrain.forbiddenCount);
    let seed = Number(zoneId) * 0x9e3779b1;
    for (let sample = 0; sample < 5_000; sample += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const x = (seed / 0x1_0000_0000) * terrain.mapWidth;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const y = (seed / 0x1_0000_0000) * terrain.mapHeight;
      assert.equal(
        isTerrainCollisionForbidden(snapshot, x, y),
        isTerrainForbidden(terrain, x, y),
        `${zoneId}:${x},${y}`,
      );
    }
  }
  const snapshot499 = terrainCollisionSnapshot(getTerrain('499'));
  assert.equal(snapshot499.width, 3200);
  assert.equal(snapshot499.height, 2816);
  assert.equal(snapshot499.runs.length, 16_453);
  assert.ok(JSON.stringify(snapshot499).length < 80_000);
});

test('客户端预测与权威地形边界、障碍及分轴阻挡逐点一致', () => {
  const world = WORLDS.get('199');
  const terrainCollision = terrainCollisionSnapshot(world.terrain);
  const clientWorld = { ...world, terrainCollision };
  let seed = 0x199c0de;
  for (let sample = 0; sample < 3_000; sample += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = (seed / 0x1_0000_0000) * world.width;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const y = (seed / 0x1_0000_0000) * world.height;
    assert.equal(
      canOccupyPrediction(clientWorld, x, y, 18),
      canOccupy(world, x, y, 18),
      `${x},${y}`,
    );
  }

  let pair = null;
  for (let y = 80; y < world.terrain.height - 80 && !pair; y += 1) {
    for (let x = 80; x < world.terrain.width - 81; x += 1) {
      const left = pointInTile(world.terrain, x, y);
      const right = pointInTile(world.terrain, x + 1, y);
      if (
        !isTerrainForbidden(world.terrain, left.x, left.y)
        && isTerrainForbidden(world.terrain, right.x, right.y)
        && canOccupy(world, left.x, left.y, 18)
      ) {
        pair = { left, right };
        break;
      }
    }
  }
  assert.ok(pair);
  assert.equal(canOccupyPrediction(clientWorld, pair.left.x, pair.left.y, 18), true);
  assert.equal(canOccupyPrediction(clientWorld, pair.right.x, pair.right.y, 18), false);

  const step = world.terrain.mapWidth / world.terrain.width;
  const dx = step * 0.75;
  const serverMove = moveWithCollision(
    world,
    pair.left.x,
    pair.left.y,
    dx,
    0,
    18,
  );
  const prediction = createPredictionState({ ...pair.left, at: 0 });
  stepPrediction(prediction, {
    timestamp: (dx / 100) * 1_000,
    dirX: 1,
    dirY: 0,
    speed: 100,
    world: clientWorld,
    radius: 18,
  });
  assert.equal(serverMove.x, pair.left.x);
  assert.equal(prediction.x, pair.left.x);
  assert.equal(prediction.y, pair.left.y);
});

test('禁止格前斜向移动只阻挡命中轴并保留另一轴滑动', () => {
  const terrain = {
    width: 5,
    height: 5,
    mapWidth: 100,
    mapHeight: 100,
  };
  const terrainCollision = encodeTerrainForbiddenRle(
    terrain,
    (x, y) => x === 2 && y === 1,
  );
  const world = {
    width: 100,
    height: 100,
    obstacles: [],
    terrain,
    terrainCollision,
  };
  const state = createPredictionState({ x: 25, y: 25, at: 0 });
  stepPrediction(state, {
    timestamp: 250,
    dirX: 1,
    dirY: 1,
    speed: 100 * Math.SQRT2,
    world,
    radius: 0,
  });
  assert.equal(state.x, 25);
  assert.ok(Math.abs(state.y - 50) < 1e-9);
  assert.equal(canOccupyPrediction(world, 50, 25, 0), false);
  assert.equal(canOccupyPrediction(world, 25, 50, 0), true);
});

test('高延迟权威快照重放不穿越禁止格且停步后收敛', () => {
  const terrain = {
    width: 20,
    height: 5,
    mapWidth: 2_000,
    mapHeight: 500,
  };
  const terrainCollision = encodeTerrainForbiddenRle(
    terrain,
    (x) => x >= 10,
  );
  const clientWorld = {
    width: 2_000,
    height: 500,
    obstacles: [],
    terrain,
    terrainCollision,
  };
  const start = { x: 840, y: 250 };
  const authoritativeCanOccupy = (x, y) => (
    x >= 18
    && y >= 18
    && x <= clientWorld.width - 18
    && y <= clientWorld.height - 18
    && !isTerrainCollisionForbidden(terrainCollision, x, y)
  );
  const server = { ...start };
  const prediction = createPredictionState({ ...start, at: 0 });
  const snapshots = [];
  let latestAuthoritative = { ...start };
  let inputActive = true;
  for (let elapsed = 0; elapsed <= 3_600; elapsed += 16) {
    if (elapsed % 50 === 0) {
      if (inputActive) {
        const candidate = server.x + 5;
        if (authoritativeCanOccupy(candidate, server.y)) {
          server.x = candidate;
        }
      }
      snapshots.push({
        deliverAt: elapsed + 250,
        x: server.x,
        y: server.y,
      });
    }
    while (snapshots.length > 0 && snapshots[0].deliverAt <= elapsed) {
      latestAuthoritative = snapshots.shift();
    }
    if (elapsed === 1_200) inputActive = false;
    stepPrediction(prediction, {
      timestamp: elapsed,
      dirX: inputActive ? 1 : 0,
      dirY: 0,
      speed: 100,
      world: clientWorld,
      radius: 18,
    });
    reconcilePrediction(prediction, {
      x: latestAuthoritative.x,
      y: latestAuthoritative.y,
      active: inputActive,
    });
    assert.equal(
      canOccupyPrediction(clientWorld, prediction.x, prediction.y, 18),
      true,
      `预测进入不可通行位置：${prediction.x},${prediction.y}`,
    );
  }
  assert.ok(server.x - start.x >= 20);
  assert.ok(Math.hypot(prediction.x - server.x, prediction.y - server.y) < 2);
  assert.equal(
    isTerrainCollisionForbidden(terrainCollision, prediction.x, prediction.y),
    false,
  );
});
