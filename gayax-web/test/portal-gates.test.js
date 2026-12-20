import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { createApplication } from '../src/server.js';
import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
} from '../src/game-data.js';
import {
  getTravelNeighbors,
  getTravelNode,
} from '../src/travel-network.js';
import { getTerrainTinfo } from '../src/terrain.js';
import {
  TERRAIN_FORBIDDEN_MASK,
  terrainTileIndex,
} from '../src/terrain-format.js';
import {
  COMBINED_ZONE_TRANSITION_POSITION_SOURCE,
  PORTAL_GATE_MODEL_SELECTION_SOURCE,
  PORTAL_GATE_INTERACTION_RADIUS,
  PORTAL_GATE_PORTAL1_ANIMATION_STATUS,
  PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY,
  PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE,
  PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS,
  PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS,
  PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
  PORTAL_GATE_VISUAL_SOURCE,
  ZONING_TRANSITION_POSITION_SOURCE,
  WORLDS,
  canOccupy,
  findNearbyWorldPortal,
  findWorldTransitionAt,
  findWorldTransitionCrossed,
  getWorldPortal,
  publicWorld,
} from '../src/worlds.js';
import {
  resolvePortal1DirectGateBinding,
} from '../public/rf-w064-portal1-direct-gate-contract.js';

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
    this.opened
      .then(() => this.send('session.redeem', { ticket }))
      .catch(() => {});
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

function activeConnection(app, characterId) {
  return [...app.hub.connections].find(
    (connection) => connection.state === 'active'
      && connection.entity?.id === characterId,
  );
}

function directedGateKey(fromZoneId, toZoneId) {
  return `${fromZoneId}->${toZoneId}`;
}

function triggerBoxesFor(portal) {
  return Array.isArray(portal.triggerBoxes)
    ? portal.triggerBoxes
    : portal.triggerBox
      ? [portal.triggerBox]
      : [];
}

function boxCenter(box) {
  return {
    x: (box.min.x + box.max.x) / 2,
    y: (box.min.y + box.max.y) / 2,
  };
}

function assertBoxClose(actual, expected, tolerance = 1e-6) {
  for (const edge of ['min', 'max']) {
    for (const axis of ['x', 'y']) {
      assert.ok(
        Math.abs(actual[edge][axis] - expected[edge][axis]) <= tolerance,
        `${edge}.${axis}: ${actual[edge][axis]} != ${expected[edge][axis]}`,
      );
    }
  }
}

function findOpenPointInTrigger(world, portal, radius = 18) {
  for (const box of triggerBoxesFor(portal)) {
    for (let xStep = 0; xStep <= 12; xStep += 1) {
      for (let yStep = 0; yStep <= 12; yStep += 1) {
        const x = box.min.x + ((box.max.x - box.min.x) * xStep) / 12;
        const y = box.min.y + ((box.max.y - box.min.y) * yStep) / 12;
        if (canOccupy(world, x, y, radius)) {
          return { x, y };
        }
      }
    }
  }
  return null;
}

function findCombinedBoundaryApproach(world, portal, radius = 18) {
  if (!portal.combinedZoneBoundaryExit) return null;
  for (const box of triggerBoxesFor(portal)) {
    const approaches = [];
    if (box.min.x === 0 && box.max.x < world.width) {
      approaches.push({
        fixedX: box.max.x + 5,
        min: box.min.y,
        max: box.max.y,
        dx: -1,
        dy: 0,
      });
    }
    if (box.max.x === world.width && box.min.x > 0) {
      approaches.push({
        fixedX: box.min.x - 5,
        min: box.min.y,
        max: box.max.y,
        dx: 1,
        dy: 0,
      });
    }
    if (box.min.y === 0 && box.max.y < world.height) {
      approaches.push({
        fixedY: box.max.y + 5,
        min: box.min.x,
        max: box.max.x,
        dx: 0,
        dy: -1,
      });
    }
    if (box.max.y === world.height && box.min.y > 0) {
      approaches.push({
        fixedY: box.min.y - 5,
        min: box.min.x,
        max: box.max.x,
        dx: 0,
        dy: 1,
      });
    }
    for (const approach of approaches) {
      for (let step = 1; step <= 95; step += 1) {
        const parallel = approach.min
          + ((approach.max - approach.min) * step) / 96;
        const x = approach.fixedX ?? parallel;
        const y = approach.fixedY ?? parallel;
        if (!canOccupy(world, x, y, radius)) continue;
        const crossed = findWorldTransitionCrossed(
          world,
          x,
          y,
          x + approach.dx * 5,
          y + approach.dy * 5,
        );
        if (crossed?.portal.destinationZoneId === portal.destinationZoneId) {
          return { x, y, dx: approach.dx, dy: approach.dy };
        }
      }
    }
  }
  return null;
}

function findOpenMovementIntoTrigger(world, portal) {
  const boundaryApproach = findCombinedBoundaryApproach(world, portal);
  if (boundaryApproach) return boundaryApproach;
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const box of triggerBoxesFor(portal)) {
    for (let xStep = 1; xStep <= 15; xStep += 1) {
      for (let yStep = 1; yStep <= 15; yStep += 1) {
        const x = box.min.x + ((box.max.x - box.min.x) * xStep) / 16;
        const y = box.min.y + ((box.max.y - box.min.y) * yStep) / 16;
        if (!canOccupy(world, x, y, 18)) continue;
        for (const [dx, dy] of directions) {
          if (canOccupy(world, x + dx * 5, y + dy * 5, 18)) {
            return { x, y, dx, dy };
          }
        }
      }
    }
  }
  return null;
}

function grantTravelTickets(app, characterId) {
  app.database.addInventoryItems(
    characterId,
    [
      { itemKey: '2031', quantity: 1 },
      { itemKey: '2030', quantity: 1 },
    ],
    {
      2031: { stackable: true, maxStack: 999 },
      2030: { stackable: true, maxStack: 999 },
    },
    app.hub.config.inventorySlots,
  );
}

function collectDirectedGates() {
  const directedGates = [];
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    for (const gate of world.portals) {
      directedGates.push({
        fromZoneId: zoneId,
        toZoneId: gate.destinationZoneId,
        edgeKey: directedGateKey(zoneId, gate.destinationZoneId),
        gate,
      });
    }
  }
  return directedGates;
}

function isOpenTerrainTile(terrain, tinfo, x, y) {
  const fileRow = terrain.height - 1 - y;
  return (tinfo[fileRow * terrain.width + x] & TERRAIN_FORBIDDEN_MASK) === 0;
}

function assertSpawnCanReachAllGates(world) {
  assert.ok(canOccupy(world, world.spawn.x, world.spawn.y, 26));
  for (const gate of world.portals) {
    assert.equal(gate.visible, false, `${world.id} ${gate.id} 不应生成 3D 门模型`);
    const boxes = triggerBoxesFor(gate);
    assert.ok(boxes.length > 0, `Zone ${world.id} 的 ${gate.id} 必须有触发矩形`);
    for (const box of boxes) {
      assert.ok(box.min.x >= 0 && box.max.x <= world.width);
      assert.ok(box.min.y >= 0 && box.max.y <= world.height);
      assert.ok(box.min.x <= box.max.x && box.min.y <= box.max.y);
    }
    assert.ok(
      findOpenPointInTrigger(world, gate),
      `Zone ${world.id} 的 ${gate.id} 至少应包含一个可通行落点`,
    );
  }
  if (!world.terrain) {
    return;
  }

  const terrain = world.terrain;
  const tinfo = getTerrainTinfo(terrain);
  const start = terrainTileIndex(terrain, world.spawn.x, world.spawn.y);
  assert.ok(start, `Zone ${world.id} 出生点应落在真实地形内`);
  assert.ok(
    isOpenTerrainTile(terrain, tinfo, start.x, start.y),
    `Zone ${world.id} 出生点所在地形格应可通行`,
  );

  const targetTiles = new Map();
  const targetIds = new Set();
  for (const gate of world.portals) {
    for (const box of triggerBoxesFor(gate)) {
      for (let xStep = 0; xStep <= 16; xStep += 1) {
        for (let yStep = 0; yStep <= 16; yStep += 1) {
          const x = box.min.x + ((box.max.x - box.min.x) * xStep) / 16;
          const y = box.min.y + ((box.max.y - box.min.y) * yStep) / 16;
          const tile = terrainTileIndex(terrain, x, y);
          if (!tile || !isOpenTerrainTile(terrain, tinfo, tile.x, tile.y)) {
            continue;
          }
          targetIds.add(gate.id);
          const ids = targetTiles.get(tile.offset) ?? new Set();
          ids.add(gate.id);
          targetTiles.set(tile.offset, ids);
        }
      }
    }
  }

  const visited = new Uint8Array(terrain.width * terrain.height);
  const queue = new Int32Array(terrain.width * terrain.height);
  let head = 0;
  let tail = 0;
  visited[start.offset] = 1;
  queue[tail] = start.offset;
  tail += 1;
  const reachedTargets = new Set();
  const markTargets = (offset) => {
    for (const id of targetTiles.get(offset) ?? []) {
      reachedTargets.add(id);
    }
  };
  markTargets(start.offset);

  while (head < tail && reachedTargets.size < targetIds.size) {
    const current = queue[head];
    head += 1;
    const x = current % terrain.width;
    const y = (current - x) / terrain.width;
    const neighbors = [];
    if (x > 0) neighbors.push(current - 1);
    if (x + 1 < terrain.width) neighbors.push(current + 1);
    if (y > 0) neighbors.push(current - terrain.width);
    if (y + 1 < terrain.height) neighbors.push(current + terrain.width);
    for (const next of neighbors) {
      if (visited[next]) continue;
      const nextX = next % terrain.width;
      const nextY = (next - nextX) / terrain.width;
      if (!isOpenTerrainTile(terrain, tinfo, nextX, nextY)) continue;
      visited[next] = 1;
      queue[tail] = next;
      tail += 1;
      markTargets(next);
      if (reachedTargets.size === targetIds.size) break;
    }
  }

  assert.equal(
    reachedTargets.size,
    targetIds.size,
    `Zone ${world.id} 存在与出生点不连通的传送门`,
  );
}

function buildDirectedGateCircuit(startZoneId) {
  const adjacency = new Map();
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const destinations = WORLDS.get(zoneId).portals
      .map((gate) => gate.destinationZoneId)
      .sort((left, right) => Number(left) - Number(right));
    adjacency.set(zoneId, destinations);
  }
  const stack = [startZoneId];
  const circuit = [];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const destinations = adjacency.get(current);
    if (!destinations?.length) {
      circuit.push(stack.pop());
      continue;
    }
    stack.push(destinations.pop());
  }
  return circuit.reverse();
}

test('17 个可玩 Zone 使用原版触发区域衔接并移除出生点临时实体门', () => {
  let realAnchorCount = 0;
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    const node = getTravelNode(zoneId);
    const neighbors = getTravelNeighbors(zoneId);
    const serialized = publicWorld(world);
    assert.equal(world.portals.length, neighbors.length);
    assert.equal(serialized.portals.length, neighbors.length);
    assert.equal(serialized.portalCount, neighbors.length);
    assert.deepEqual(
      world.portals.map((portal) => portal.destinationZoneId),
      neighbors.map((neighbor) => neighbor.id),
    );
    const zone = getZone(zoneId);
    for (const [index, portal] of world.portals.entries()) {
      const neighbor = neighbors[index];
      assert.equal(portal.id, `gate-zone-${neighbor.id}`);
      assert.equal(portal.zoneId, zoneId);
      assert.equal(portal.destinationName, neighbor.name);
      assert.equal(portal.routeKind, neighbor.edge.kind);
      assert.equal(portal.routeSource, neighbor.edge.source);
      assert.equal(portal.routeDirectionId, neighbor.direction.id);
      assert.equal(portal.routeZpid, neighbor.direction.zpid ?? null);
      assert.equal(
        portal.routeCombinedZoneMapping,
        Boolean(neighbor.edge.combinedZoneMapping),
      );
      assert.deepEqual(portal.routeTicket, neighbor.direction.ticket);
      assert.equal(
        portal.routeTicketRequired,
        Boolean(neighbor.direction.ticket.required),
      );
      assert.deepEqual(portal.routeRuntimePolicy, neighbor.edge.runtimePolicy);
      assert.equal(portal.interactionRadius, PORTAL_GATE_INTERACTION_RADIUS);
      assert.equal(portal.visible, false);
      assert.equal(portal.visibleInWorld, false);
      assert.equal(portal.portalAnchorUsedForTransition, false);
      assert.equal(
        portal.transitionMode,
        neighbor.edge.combinedZoneMapping
          ? 'combined-zone-membership'
          : 'zoning-point-trigger',
      );
      assert.equal(
        portal.positionSource,
        neighbor.edge.combinedZoneMapping
          ? COMBINED_ZONE_TRANSITION_POSITION_SOURCE
          : ZONING_TRANSITION_POSITION_SOURCE,
      );
      assert.equal(
        portal.triggerBoxSource,
        neighbor.edge.combinedZoneMapping
          ? COMBINED_ZONE_TRANSITION_POSITION_SOURCE
          : ZONING_TRANSITION_POSITION_SOURCE,
      );
      const boxes = triggerBoxesFor(portal);
      assert.ok(boxes.length >= 1);
      for (const box of boxes) {
        assert.ok(box.min.x >= 0 && box.max.x <= zone.server.bounds.width);
        assert.ok(box.min.y >= 0 && box.max.y <= zone.server.bounds.height);
        assert.ok(box.min.x <= box.max.x && box.min.y <= box.max.y);
      }
      const center = boxCenter(boxes[0]);
      assert.ok(Math.abs(portal.x - center.x) < 1e-3);
      assert.ok(Math.abs(portal.y - center.y) < 1e-3);
      if (neighbor.edge.combinedZoneMapping) {
        assert.equal(portal.triggerBoxOriginalLocal, null);
        assert.equal(portal.triggerBoxAdjusted, false);
        assert.equal(portal.triggerBoxClampDelta, null);
      } else {
        const rawBox = neighbor.direction.triggerBox;
        const bounds = node.bounds;
        const expectedOriginalLocal = {
          min: {
            x: rawBox.min.x - bounds.minX,
            y: rawBox.min.y - bounds.minY,
          },
          max: {
            x: rawBox.max.x - bounds.minX,
            y: rawBox.max.y - bounds.minY,
          },
        };
        assertBoxClose(
          portal.triggerBoxOriginalLocal,
          expectedOriginalLocal,
        );
        const outside = (
          expectedOriginalLocal.min.x < 0
          || expectedOriginalLocal.min.y < 0
          || expectedOriginalLocal.max.x > bounds.width
          || expectedOriginalLocal.max.y > bounds.height
        );
        assert.equal(portal.triggerBoxAdjusted, outside);
        assert.ok(portal.triggerBoxClampDelta);
        for (const edge of ['min', 'max']) {
          for (const axis of ['x', 'y']) {
            assert.ok(portal.triggerBoxClampDelta[edge][axis] >= -1e-9);
          }
        }
      }
      assert.equal(portal.visualSource, PORTAL_GATE_VISUAL_SOURCE);
      assert.equal(portal.visualSource, 'client-noconvert-static-model');
      const directPortal1Binding = resolvePortal1DirectGateBinding(portal);
      const usesPortal1 = Boolean(directPortal1Binding);
      assert.equal(
        portal.proceduralFallbackVisualSource,
        usesPortal1 ? null : PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
      );
      assert.equal(
        portal.modelAssetId,
        usesPortal1
          ? 'portal_1'
          : portal.exactAnchor
            ? 'es_portal'
            : 'ge_portal',
      );
      assert.equal(
        portal.modelPath,
        `/api/portal-assets/meshes/${portal.modelAssetId}.json`,
      );
      assert.equal(
        portal.modelSelectionSource,
        usesPortal1
          ? PORTAL_GATE_PORTAL1_MODEL_SELECTION_SOURCE
          : PORTAL_GATE_MODEL_SELECTION_SOURCE,
      );
      assert.equal(
        portal.modelSelectionPolicy,
        usesPortal1
          ? PORTAL_GATE_PORTAL1_MODEL_SELECTION_POLICY
          : portal.exactAnchor
            ? 'exact-portal-anchor'
            : 'web-derived-gate',
      );
      assert.equal(portal.modelVisualSource, 'client-noconvert-static-model');
      assert.equal(
        portal.animationStatus,
        usesPortal1
          ? PORTAL_GATE_PORTAL1_ANIMATION_STATUS
          : 'static-only',
      );
      assert.equal(
        portal.originalJoinStatus,
        usesPortal1
          ? PORTAL_GATE_PORTAL1_ORIGINAL_JOIN_STATUS
          : 'not-evidenced',
      );
      if (usesPortal1) {
        assert.equal(
          portal.runtimeVisibilityStatus,
          PORTAL_GATE_PORTAL1_RUNTIME_VISIBILITY_STATUS,
        );
        assert.equal(portal.fallbackModelId, null);
        assert.equal(portal.visible, false);
        assert.equal(portal.visibleInWorld, false);
      }
      if (portal.exactAnchor) {
        realAnchorCount += 1;
        assert.equal(portal.anchorPortalId, node.portalId);
        assert.deepEqual(portal.anchorPortalCoordinates, node.portalCoordinates);
      } else {
        assert.equal(portal.anchorPortalId, null);
      }
    }
    assert.equal(
      serialized.portalAnchorCount,
      world.portals.filter((portal) => portal.exactAnchor).length,
    );
  }
  assert.equal(realAnchorCount, 6);
  const allGates = collectDirectedGates();
  const portal1Gates = allGates.filter(
    ({ gate }) => gate.modelAssetId === 'portal_1',
  );
  assert.deepEqual(
    portal1Gates.map(({ gate }) => [
      gate.zoneId,
      gate.destinationZoneId,
      gate.routeZpid,
    ]),
    [
      ['199', '299', 43],
      ['299', '199', 44],
      ['299', '399', 49],
      ['399', '299', 50],
    ],
  );
  assert.equal(portal1Gates.length, 4);
  assert.equal(allGates.filter(({ gate }) => gate.modelAssetId === 'es_portal').length, 6);
  assert.equal(allGates.filter(({ gate }) => gate.modelAssetId === 'ge_portal').length, 26);
  assert.equal(allGates.filter(({ gate }) => gate.visible).length, 0);
  assert.equal(allGates.filter(({ gate }) => gate.visibleInWorld).length, 0);
  assert.equal(getWorldPortal(WORLDS.get('199'), 'gate-zone-120').exactAnchor, true);
  const nation299Gate = getWorldPortal(WORLDS.get('199'), 'gate-zone-299');
  assert.equal(nation299Gate.exactAnchor, false);
  assert.equal(nation299Gate.routeZpid, 43);
  assert.equal(nation299Gate.routeTicketRequired, false);
  assert.equal(nation299Gate.triggerBox.min.x, 9645.5);
  assert.equal(nation299Gate.triggerBox.max.x, 9692.5);
  const island599Gate = getWorldPortal(WORLDS.get('199'), 'gate-zone-599');
  assert.equal(island599Gate.routeZpid, 112);
  assert.equal(island599Gate.routeTicketRequired, false);
  assert.equal(island599Gate.routeTicket.needItemId, 0);
  assert.equal(island599Gate.routeTicket.waiver.sourceNeedItemId, 2031);
  const returnFromIsland = getWorldPortal(WORLDS.get('599'), 'gate-zone-199');
  assert.equal(returnFromIsland.routeTicketRequired, true);
  assert.equal(returnFromIsland.routeTicket.needItemId, 2030);
  assert.equal(
    findWorldTransitionAt(WORLDS.get('199'), 9650, 8035)?.destinationZoneId,
    '299',
  );
  assert.equal(
    findWorldTransitionCrossed(WORLDS.get('199'), 9600, 8035, 9660, 8035)
      ?.portal.destinationZoneId,
    '299',
  );
  const clipped120Trigger = getWorldPortal(WORLDS.get('120'), 'gate-zone-199');
  assert.equal(clipped120Trigger.triggerBox.min.y, 0);
  assert.equal(clipped120Trigger.triggerBox.max.y, 104);
  assert.deepEqual(clipped120Trigger.triggerBoxOriginalLocal, {
    min: { x: 511.750098, y: -261.000437 },
    max: { x: 579.9, y: 103.999563 },
  });
  assert.equal(clipped120Trigger.triggerBoxAdjusted, true);
  assert.deepEqual(clipped120Trigger.triggerBoxClampDelta, {
    min: { x: 0, y: 261.000437 },
    max: { x: 0, y: 0 },
  });
  const return199Trigger = getWorldPortal(WORLDS.get('199'), 'gate-zone-120');
  assert.equal(return199Trigger.triggerBoxAdjusted, false);
  assert.deepEqual(return199Trigger.triggerBoxClampDelta, {
    min: { x: 0, y: 0 },
    max: { x: 0, y: 0 },
  });
  for (const zoneId of ['199', '299', '399']) {
    const world = WORLDS.get(zoneId);
    assert.equal(
      findNearbyWorldPortal(world, world.spawn.x, world.spawn.y),
      null,
      `Zone ${zoneId} 出生点附近不应再堆叠临时传送门`,
    );
    assert.equal(
      findWorldTransitionAt(world, world.spawn.x, world.spawn.y),
      null,
    );
  }
});

test('17 图 36 个原版衔接区域覆盖全部有向边且保留可达区域', () => {
  const directedGates = collectDirectedGates();
  assert.equal(directedGates.length, 36);
  assert.equal(new Set(directedGates.map(({ edgeKey }) => edgeKey)).size, 36);
  assert.equal(
    directedGates.filter(({ gate }) => gate.exactAnchor).length,
    6,
  );
  assert.equal(
    directedGates.filter(({ gate }) => gate.visible).length,
    0,
  );
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    assertSpawnCanReachAllGates(WORLDS.get(zoneId));
  }
});

test('真实 WebSocket 走入 ZoningPoint 触发区后自动换图并应用原版 delta', async () => {
  let currentNow = 1_800_550_000_000;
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
  let socket;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'zoning_trigger_walker',
        displayName: '边界触发测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '越境旅人',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: created.data.character.id },
    });
    assert.equal(ticket.status, 201);
    socket = new SocketClient(websocketUrl, ticket.data.ticket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, '199');
    const connection = activeConnection(app, created.data.character.id);
    const gate = connection.runtime.world.portals.find(
      (portal) => portal.destinationZoneId === '299',
    );
    assert.equal(gate.visible, false);
    const entry = findOpenMovementIntoTrigger(connection.runtime.world, gate);
    assert.ok(entry, 'Zone 199→299 触发区应存在可走入位置');
    connection.entity.x = entry.x;
    connection.entity.y = entry.y;
    socket.discard('travel.arrived');
    socket.send('input.move', {
      seq: 1,
      dx: entry.dx,
      dy: entry.dy,
    });
    const arrived = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '299',
      5_000,
    );
    assert.equal(arrived.payload.world.id, '299');
    const sourceNode = getTravelNode('199');
    const targetNode = getTravelNode('299');
    const direction = getTravelNeighbors('199').find(
      (neighbor) => neighbor.id === '299',
    ).direction;
    assert.equal(direction.id, '199->299');
    assert.equal(direction.zpid, 43);
    const expectedX = (
      sourceNode.bounds.minX
      + entry.x
      + direction.delta.dx
      - targetNode.bounds.minX
    );
    const expectedY = (
      sourceNode.bounds.minY
      + entry.y
      + direction.delta.dy
      - targetNode.bounds.minY
    );
    assert.ok(
      Math.hypot(connection.entity.x - expectedX, connection.entity.y - expectedY)
        <= 120,
      '自动换图落点应由触发位置加原版 delta 得到并仅做碰撞安全校正',
    );
    assert.equal(
      findWorldTransitionAt(
        connection.runtime.world,
        connection.entity.x,
        connection.entity.y,
      ),
      null,
      '到达点不应落入目标地图的另一个触发区',
    );
    assert.equal(
      socket.queue.filter((message) => message.type === 'error').length,
      0,
    );
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});

test('组合区 499 与 410 通过成员矩形自动进入并在边界离开', async () => {
  assert.equal(
    findWorldTransitionAt(WORLDS.get('499'), 12500, 14500)?.destinationZoneId,
    '410',
  );
  assert.equal(findWorldTransitionAt(WORLDS.get('499'), 5000, 5000), null);
  assert.equal(
    findWorldTransitionAt(WORLDS.get('410'), 10, 2500)?.destinationZoneId,
    '499',
  );
  assert.equal(findWorldTransitionAt(WORLDS.get('410'), 2500, 2500), null);

  let currentNow = 1_800_575_000_000;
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
  let socket;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'combined_zone_walker',
        displayName: '组合区测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '自由城旅人',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: created.data.character.id },
    });
    assert.equal(ticket.status, 201);
    socket = new SocketClient(websocketUrl, ticket.data.ticket);
    await socket.ready;
    socket.discard('travel.arrived');
    socket.send('world.travel', { worldId: '499' });
    await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '499',
      5_000,
    );
    const connection = activeConnection(app, created.data.character.id);

    currentNow += 2_000;
    const enterGate = WORLDS.get('499').portals.find(
      (portal) => portal.destinationZoneId === '410',
    );
    const enter = findOpenMovementIntoTrigger(connection.runtime.world, enterGate);
    assert.ok(enter);
    connection.entity.x = enter.x;
    connection.entity.y = enter.y;
    socket.discard('travel.arrived');
    socket.send('input.move', { seq: 1, dx: enter.dx, dy: enter.dy });
    const entered = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '410',
      5_000,
    );
    assert.equal(entered.payload.world.id, '410');

    currentNow += 2_000;
    const exitGate = WORLDS.get('410').portals.find(
      (portal) => portal.destinationZoneId === '499',
    );
    const exit = findOpenMovementIntoTrigger(connection.runtime.world, exitGate);
    assert.ok(exit);
    connection.entity.x = exit.x;
    connection.entity.y = exit.y;
    socket.discard('travel.arrived');
    socket.send('input.move', { seq: 2, dx: exit.dx, dy: exit.dy });
    const left = await socket.waitFor(
      'travel.arrived',
      (message) => message.payload?.world?.id === '499',
      5_000,
    );
    assert.equal(left.payload.world.id, '499');
    assert.equal(
      findWorldTransitionAt(
        WORLDS.get('499'),
        connection.entity.x,
        connection.entity.y,
      ),
      null,
      '从 410 离开后应落在 499 的 410 成员矩形之外',
    );
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});

test('兼容门协议沿 36 个有向门遍历全部 17 图并返回起始地图', async () => {
  let currentNow = 1_800_600_000_000;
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
  let socket;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'portal_gate_full_walker',
        displayName: '全图传送测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '全图门旅人',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: character.id },
    });
    assert.equal(ticket.status, 201);
    socket = new SocketClient(websocketUrl, ticket.data.ticket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, '199');
    grantTravelTickets(app, character.id);

    const connection = activeConnection(app, character.id);
    const route = buildDirectedGateCircuit('199');
    assert.equal(route.length, 37);
    assert.equal(route[0], '199');
    assert.equal(route.at(-1), '199');

    const visitedZones = new Set([ready.payload.world.id]);
    const traversedEdges = new Set();
    let anchorCount = 0;
    let temporaryCount = 0;
    let currentZoneId = '199';

    for (let index = 0; index < route.length - 1; index += 1) {
      const destinationZoneId = route[index + 1];
      assert.equal(connection.runtime.world.id, currentZoneId);
      const gate = connection.runtime.world.portals.find(
        (candidate) => candidate.destinationZoneId === destinationZoneId,
      );
      assert.ok(
        gate,
        `Zone ${currentZoneId} 应存在前往 Zone ${destinationZoneId} 的实体门`,
      );
      connection.entity.x = gate.x;
      connection.entity.y = gate.y;
      connection.entity.dirX = 0;
      connection.entity.dirY = 0;
      currentNow += 1600;
      socket.discard('travel.arrived');
      socket.send('world.gateTravel', { gateId: gate.id });
      const arrived = await socket.waitFor(
        'travel.arrived',
        (message) => message.payload?.world?.id === destinationZoneId,
        5_000,
      );
      assert.equal(arrived.payload.world.id, destinationZoneId);
      assert.equal(arrived.payload.travel.node.id, destinationZoneId);
      assert.equal(connection.runtime.world.id, destinationZoneId);
      const edgeKey = directedGateKey(currentZoneId, destinationZoneId);
      assert.equal(traversedEdges.has(edgeKey), false);
      traversedEdges.add(edgeKey);
      if (gate.exactAnchor) {
        anchorCount += 1;
      } else {
        temporaryCount += 1;
      }
      visitedZones.add(destinationZoneId);
      currentZoneId = destinationZoneId;
    }

    const expectedEdges = collectDirectedGates()
      .map(({ edgeKey }) => edgeKey)
      .sort();
    assert.equal(currentZoneId, '199');
    assert.equal(traversedEdges.size, 36);
    assert.deepEqual([...traversedEdges].sort(), expectedEdges);
    assert.equal(visitedZones.size, GAYAX_PLAYABLE_ZONE_IDS.length);
    assert.deepEqual(
      [...visitedZones].sort((left, right) => Number(left) - Number(right)),
      [...GAYAX_PLAYABLE_ZONE_IDS].sort((left, right) => Number(left) - Number(right)),
    );
    assert.equal(anchorCount, 6);
    assert.equal(temporaryCount, 30);
    assert.equal(
      socket.queue.filter((message) => message.type === 'error').length,
      0,
    );
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});

test('实体门协议只允许当前地图相邻门，服务端强制距离、忽略伪造目标且无计时冷却', async () => {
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
  let socket;
  try {
    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'portal_gate_tester',
        displayName: '传送门测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const created = await request(baseUrl, '/api/characters', {
      method: 'POST',
      token,
      body: {
        name: '图本萨门卫',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    const ticket = await request(baseUrl, '/api/tickets', {
      method: 'POST',
      token,
      body: { characterId: character.id },
    });
    assert.equal(ticket.status, 201);
    socket = new SocketClient(websocketUrl, ticket.data.ticket);
    const ready = await socket.ready;
    assert.equal(ready.payload.world.id, '199');
    assert.equal(ready.payload.world.portals.length, 6);
    assert.equal(ready.payload.world.portals[0].id, 'gate-zone-120');

    socket.send('world.gateTravel', { gateId: 'gate-zone-121' });
    const tooFar = await socket.waitFor('error');
    assert.equal(tooFar.payload.code, 'TRAVEL_GATE_TOO_FAR');

    socket.send('world.gateTravel', { gateId: 'gate-zone-410' });
    const missing = await socket.waitFor('error');
    assert.equal(missing.payload.code, 'TRAVEL_GATE_NOT_FOUND');

    const connection = activeConnection(app, character.id);
    const firstGate = getWorldPortal(connection.runtime.world, 'gate-zone-120');
    connection.entity.x = firstGate.x;
    connection.entity.y = firstGate.y;
    socket.discard('travel.arrived');
    socket.send('world.gateTravel', {
      gateId: 'gate-zone-120',
      worldId: '299',
    });
    const arrived = await socket.waitFor('travel.arrived');
    assert.equal(arrived.payload.world.id, '120');
    assert.equal(arrived.payload.travel.node.id, '120');

    assert.equal(connection.runtime.world.id, '120');
    const gate = getWorldPortal(connection.runtime.world, 'gate-zone-199');
    connection.entity.x = gate.x;
    connection.entity.y = gate.y;
    socket.discard('travel.arrived');
    socket.discard('error');
    currentNow += 100;
    socket.send('world.gateTravel', { gateId: 'gate-zone-199' });
    const returned = await socket.waitFor('travel.arrived');
    assert.equal(returned.payload.world.id, '199');
    assert.equal(returned.payload.travel.node.id, '199');
    assert.equal(
      socket.queue.some((message) => message.payload?.code === 'TRAVEL_COOLDOWN'),
      false,
    );
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});
