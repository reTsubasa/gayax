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
  PORTAL_GATE_MODEL_SELECTION_SOURCE,
  PORTAL_GATE_INTERACTION_RADIUS,
  PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
  PORTAL_GATE_VISUAL_SOURCE,
  WORLDS,
  canOccupy,
  findNearbyWorldPortal,
  getWorldPortal,
  publicWorld,
} from '../src/worlds.js';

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
    assert.ok(gate.x >= 0 && gate.x <= world.width);
    assert.ok(gate.y >= 0 && gate.y <= world.height);
    assert.ok(
      canOccupy(world, gate.x, gate.y, 26),
      `Zone ${world.id} 的 ${gate.id} 必须支持角色接近`,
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
  for (const gate of world.portals) {
    const tile = terrainTileIndex(terrain, gate.x, gate.y);
    assert.ok(tile, `Zone ${world.id} 的 ${gate.id} 应落在地形内`);
    assert.ok(
      isOpenTerrainTile(terrain, tinfo, tile.x, tile.y),
      `Zone ${world.id} 的 ${gate.id} 所在地形格应可通行`,
    );
    targetTiles.set(tile.offset, gate.id);
  }

  const visited = new Uint8Array(terrain.width * terrain.height);
  const queue = new Int32Array(terrain.width * terrain.height);
  let head = 0;
  let tail = 0;
  visited[start.offset] = 1;
  queue[tail] = start.offset;
  tail += 1;
  const reachedTargets = new Set();
  if (targetTiles.has(start.offset)) {
    reachedTargets.add(start.offset);
  }

  while (head < tail && reachedTargets.size < targetTiles.size) {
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
      if (targetTiles.has(next)) {
        reachedTargets.add(next);
      }
      if (reachedTargets.size === targetTiles.size) break;
    }
  }

  assert.equal(
    reachedTargets.size,
    targetTiles.size,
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

test('17 个可玩 Zone 的实体门与相邻路线一一对应并保留真实 Portal 锚点证据', () => {
  let realAnchorCount = 0;
  let derivedGateCount = 0;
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
      assert.equal(portal.visualSource, PORTAL_GATE_VISUAL_SOURCE);
      assert.equal(portal.visualSource, 'client-noconvert-static-model');
      assert.equal(
        portal.proceduralFallbackVisualSource,
        PORTAL_GATE_PROCEDURAL_FALLBACK_VISUAL_SOURCE,
      );
      assert.equal(portal.modelAssetId, portal.exactAnchor ? 'es_portal' : 'ge_portal');
      assert.equal(
        portal.modelPath,
        `/api/portal-assets/meshes/${portal.modelAssetId}.json`,
      );
      assert.equal(portal.modelSelectionSource, PORTAL_GATE_MODEL_SELECTION_SOURCE);
      assert.equal(
        portal.modelSelectionPolicy,
        portal.exactAnchor ? 'exact-portal-anchor' : 'web-derived-gate',
      );
      assert.equal(portal.modelVisualSource, 'client-noconvert-static-model');
      assert.equal(portal.animationStatus, 'static-only');
      assert.equal(portal.originalJoinStatus, 'not-evidenced');
      assert.ok(portal.x >= 0 && portal.x <= zone.server.bounds.width);
      assert.ok(portal.y >= 0 && portal.y <= zone.server.bounds.height);
      assert.ok(canOccupy(world, portal.x, portal.y, 10));
      if (portal.exactAnchor) {
        realAnchorCount += 1;
        assert.equal(portal.anchorPortalId, node.portalId);
        assert.equal(portal.positionSource, node.portalSource);
        assert.deepEqual(portal.anchorPortalCoordinates, node.portalCoordinates);
      } else {
        derivedGateCount += 1;
        assert.equal(portal.anchorPortalId, null);
        assert.equal(portal.positionSource, 'web-replica-temporary');
      }
    }
    assert.equal(
      serialized.portalAnchorCount,
      world.portals.filter((portal) => portal.exactAnchor).length,
    );
  }
  assert.equal(realAnchorCount, 6);
  assert.ok(derivedGateCount > 0);
  const allGates = collectDirectedGates();
  assert.equal(allGates.filter(({ gate }) => gate.modelAssetId === 'es_portal').length, 6);
  assert.equal(allGates.filter(({ gate }) => gate.modelAssetId === 'ge_portal').length, 30);
  assert.equal(getWorldPortal(WORLDS.get('199'), 'gate-zone-120').exactAnchor, true);
  const nation299Gate = getWorldPortal(WORLDS.get('199'), 'gate-zone-299');
  assert.equal(nation299Gate.exactAnchor, false);
  assert.equal(nation299Gate.routeZpid, 43);
  assert.equal(nation299Gate.routeTicketRequired, false);
  const island599Gate = getWorldPortal(WORLDS.get('199'), 'gate-zone-599');
  assert.equal(island599Gate.routeZpid, 112);
  assert.equal(island599Gate.routeTicketRequired, true);
  assert.equal(island599Gate.routeTicket.needItemId, 2031);
  assert.equal(
    findNearbyWorldPortal(WORLDS.get('199'), 1038, 13035.6).destinationZoneId,
    '120',
  );
  for (const [zoneId, destinationZoneId] of [
    ['199', '120'],
    ['299', '220'],
    ['399', '320'],
  ]) {
    const world = WORLDS.get(zoneId);
    const node = getTravelNode(zoneId);
    const firstAnchorGate = world.portals.find(
      (portal) => portal.exactAnchor,
    );
    const spawnDistance = Math.hypot(
      world.spawn.x - firstAnchorGate.x,
      world.spawn.y - firstAnchorGate.y,
    );
    assert.equal(node.starterVillage, true);
    assert.equal(firstAnchorGate.exactAnchor, true);
    assert.equal(firstAnchorGate.destinationZoneId, destinationZoneId);
    assert.equal(
      firstAnchorGate.interactionRadius,
      PORTAL_GATE_INTERACTION_RADIUS,
    );
    assert.ok(
      spawnDistance <= PORTAL_GATE_INTERACTION_RADIUS,
      `Zone ${zoneId} 出生于首个原版锚点门 ${spawnDistance} 格，超过 135 格交互半径`,
    );
    assert.equal(
      findNearbyWorldPortal(world, world.spawn.x, world.spawn.y)?.id,
      firstAnchorGate.id,
    );
  }
  const testGate = getWorldPortal(WORLDS.get('199'), 'gate-zone-121');
  assert.equal(
    findNearbyWorldPortal(
      WORLDS.get('199'),
      testGate.x + PORTAL_GATE_INTERACTION_RADIUS + 1,
      testGate.y,
    ),
    null,
  );
});

test('17 图 36 个实体门覆盖全部有向边并均可从出生点到达', () => {
  const directedGates = collectDirectedGates();
  assert.equal(directedGates.length, 36);
  assert.equal(new Set(directedGates.map(({ edgeKey }) => edgeKey)).size, 36);
  assert.equal(
    directedGates.filter(({ gate }) => gate.exactAnchor).length,
    6,
  );
  assert.equal(
    directedGates.filter(({ gate }) => !gate.exactAnchor).length,
    30,
  );
  for (const zoneId of GAYAX_PLAYABLE_ZONE_IDS) {
    assertSpawnCanReachAllGates(WORLDS.get(zoneId));
  }
});

test('真实 WebSocket 沿 36 个有向门遍历全部 17 图并返回起始地图', async () => {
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

test('实体门协议只允许当前地图相邻门，服务端强制距离、冷却并忽略伪造目标', async () => {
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

    socket.discard('travel.arrived');
    socket.send('world.gateTravel', {
      gateId: 'gate-zone-120',
      worldId: '299',
    });
    const arrived = await socket.waitFor('travel.arrived');
    assert.equal(arrived.payload.world.id, '120');
    assert.equal(arrived.payload.travel.node.id, '120');

    const connection = activeConnection(app, character.id);
    assert.equal(connection.runtime.world.id, '120');
    const gate = getWorldPortal(connection.runtime.world, 'gate-zone-199');
    connection.entity.x = gate.x;
    connection.entity.y = gate.y;
    socket.discard('travel.arrived');
    socket.discard('error');
    currentNow += 100;
    socket.send('world.gateTravel', { gateId: 'gate-zone-199' });
    const cooldown = await socket.waitFor('error');
    assert.equal(cooldown.payload.code, 'TRAVEL_COOLDOWN');

    currentNow += 1600;
    socket.discard('travel.arrived');
    socket.send('world.gateTravel', { gateId: 'gate-zone-199' });
    const returned = await socket.waitFor('travel.arrived');
    assert.equal(returned.payload.world.id, '199');
    assert.equal(returned.payload.travel.node.id, '199');
  } finally {
    await socket?.close();
    await delay(20);
    await app.close();
  }
});
