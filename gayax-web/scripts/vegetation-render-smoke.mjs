import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import { WebSocket } from 'ws';

import { getEnvironmentAssetArchive } from '../src/environment-assets.js';
import { createApplication } from '../src/server.js';
import { WORLDS } from '../src/worlds.js';
import {
  ENVIRONMENT_DRAW_DISTANCE,
  SCATTER_DRAW_DISTANCE,
  SCATTER_MAX_INSTANCES,
  SCATTER_PRELOAD_DISTANCE,
  VEGETATION_GRASS_DRAW_DISTANCE,
  VEGETATION_PRELOAD_DISTANCE,
  VEGETATION_TREE_DRAW_DISTANCE,
  WORLD_CLIENT_UNIT_SCALE,
  selectEnvironmentPreloadEntries,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportJsonPath = path.join(
  outputDir,
  'vegetation-render-report.json',
);
const reportMarkdownPath = path.join(
  outputDir,
  'vegetation-render-report.md',
);
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sceneWaitTimeoutMs =
  Number(process.env.GAYAX_SMOKE_WAIT_MS) || 90000;
const archiveAssets = new Map(
  getEnvironmentAssetArchive().assets.map((asset) => [asset.id, asset]),
);

const ZONES = [
  {
    id: 'gerania-图本萨',
    name: '图本萨',
    countryName: '北海之国',
    starterVillageId: 'gerania-图本萨',
    worldId: '199',
    screenshot: 'vegetation-zone199.png',
  },
  {
    id: 'esfargo-维奥瓦',
    name: '维奥瓦',
    countryName: '辽野之国',
    starterVillageId: 'esfargo-维奥瓦',
    worldId: '299',
    screenshot: 'vegetation-zone299.png',
  },
  {
    id: 'elrunie-兰蒂',
    name: '兰蒂',
    countryName: '日出之国',
    starterVillageId: 'elrunie-兰蒂',
    worldId: '399',
    screenshot: 'vegetation-zone399.png',
  },
  {
    id: 'border-red',
    name: '国界',
    countryName: '国界',
    starterVillageId: 'gerania-图本萨',
    worldId: '499',
    screenshot: 'vegetation-zone499.png',
  },
];

for (const zone of ZONES) {
  zone.countryName = WORLDS.get(zone.worldId).name;
}

function effectiveSceneDistance(record, focus) {
  return Math.max(
    0,
    Math.hypot(record.x - focus.x, record.y - focus.y)
      - Math.max(0, Number(record.footprintRadiusWorld) || 0),
  );
}

function expectedVegetation(zone) {
  const world = WORLDS.get(zone.worldId);
  assert.ok(world, `Zone ${zone.worldId} 必须存在`);
  const records = world.vegetationScene?.records ?? [];
  assert.ok(records.length > 0, `Zone ${zone.worldId} 必须有真实植被记录`);
  const nearRecords = records.filter((record) => (
    effectiveSceneDistance(record, world.spawn)
      <= VEGETATION_PRELOAD_DISTANCE
  ));
  const nearTreeInstances = records.filter((record) => (
    record.kind === 'tree'
    && Math.hypot(
      record.x - world.spawn.x,
      record.y - world.spawn.y,
    )
      <= VEGETATION_TREE_DRAW_DISTANCE
  )).length;
  const nearGrassInstances = records.filter((record) => (
    record.kind === 'grass'
    && Math.hypot(
      record.x - world.spawn.x,
      record.y - world.spawn.y,
    )
      <= VEGETATION_GRASS_DRAW_DISTANCE
  )).length;
  const nearEntries = selectEnvironmentPreloadEntries(records, {
    focus: { x: world.spawn.x, y: world.spawn.y },
    distance: VEGETATION_PRELOAD_DISTANCE,
    limit: Number.MAX_SAFE_INTEGER,
  });
  const assetIds = nearEntries.map((entry) => entry.assetId).sort();
  return {
    recordCount: records.length,
    unresolvedCount: world.vegetationScene.unresolvedRecords.length,
    treeCount: world.vegetationScene.summary.treeInstanceCount,
    grassCount: world.vegetationScene.summary.grassInstanceCount,
    nearInstanceCount: nearRecords.length,
    nearDrawableInstanceCount: nearTreeInstances + nearGrassInstances,
    nearTreeInstances,
    nearGrassInstances,
    assetIds,
    materialColorAssets: assetIds.filter((assetId) => (
      (archiveAssets.get(assetId)?.summary?.materialColoredShapes ?? 0) > 0
    )),
    texturedAssets: assetIds.filter((assetId) => (
      (archiveAssets.get(assetId)?.summary?.textureCount ?? 0) > 0
    )),
  };
}

function expectedEnvironment(zone) {
  const world = WORLDS.get(zone.worldId);
  const records = world?.environmentScene?.records ?? [];
  const nearRecords = records.filter((record) => (
    Math.hypot(
      record.x - world.spawn.x,
      record.y - world.spawn.y,
    )
      <= ENVIRONMENT_DRAW_DISTANCE
  ));
  return {
    recordCount: records.length,
    nearInstanceCount: nearRecords.length,
    portalCount: world.portals.length,
    exactPortalCount: world.portals.filter((portal) => portal.exactAnchor).length,
    visiblePortalCount: world.portals.filter(
      (portal) => portal.visible !== false && portal.visibleInWorld !== false,
    ).length,
    nearAssetIds: [...new Set(
      nearRecords.map((record) => record.assetId),
    )].sort(),
  };
}

function expectedScatter(zone) {
  const world = WORLDS.get(zone.worldId);
  const scene = world?.scatterScene;
  assert.ok(scene, `Zone ${zone.worldId} 必须有真实散布布局`);
  const records = scene.records ?? [];
  const failedAssetIds = new Set(scene.failedAssetIds ?? []);
  const failedInstanceCount = records.filter((record) => (
    failedAssetIds.has(record.assetId)
  )).length;
  const nearRecords = records.filter((record) => {
    return effectiveSceneDistance(record, world.spawn)
      <= SCATTER_DRAW_DISTANCE;
  });
  const preloadEntries = selectEnvironmentPreloadEntries(
    records.filter((record) => !failedAssetIds.has(record.assetId)),
    {
      focus: { x: world.spawn.x, y: world.spawn.y },
      distance: SCATTER_PRELOAD_DISTANCE,
      limit: Number.MAX_SAFE_INTEGER,
    },
  );
  const preloadAssetIds = preloadEntries.map(({ assetId }) => assetId).sort();
  return {
    recordCount: records.length,
    failedAssetIds: [...failedAssetIds].sort(),
    failedInstanceCount,
    drawableInstanceCount: records.length - failedInstanceCount,
    nearInstanceCount: nearRecords.length,
    nearDrawableInstanceCount: nearRecords.filter((record) => (
      !failedAssetIds.has(record.assetId)
    )).length,
    nearObjectInstanceCount: nearRecords.filter((record) => (
      record.kind === 'scatter-object'
      && !failedAssetIds.has(record.assetId)
    )).length,
    nearSpecialInstanceCount: nearRecords.filter((record) => (
      record.kind === 'scatter-special'
      && !failedAssetIds.has(record.assetId)
    )).length,
    preloadAssetIds,
    materialColorAssets: preloadAssetIds.filter((assetId) => (
      (archiveAssets.get(assetId)?.summary?.materialColoredShapes ?? 0) > 0
    )),
    texturedAssets: preloadAssetIds.filter((assetId) => (
      (archiveAssets.get(assetId)?.summary?.textureCount ?? 0) > 0
    )),
  };
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    environmentAssetResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.url().includes('/api/environment-assets/')) {
      diagnostics.environmentAssetResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });
  return diagnostics;
}

async function api(endpoint, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `${method} ${endpoint}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createIdentity(zone, suffix) {
  const registration = await api('/api/register', {
    method: 'POST',
    body: {
      username: `veg${runId}${suffix}`,
      displayName: `植被验收${suffix}`,
      password: 'Vegetation-2026!',
    },
  });
  const created = await api('/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `林木旅人${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: zone.starterVillageId,
    },
  });
  return {
    token: registration.token,
    character: created.character,
  };
}

async function travelCharacter(identity, destinationWorldId) {
  const issued = await api('/api/tickets', {
    method: 'POST',
    token: identity.token,
    body: { characterId: identity.character.id },
  });
  const socket = new WebSocket(`ws://127.0.0.1:${address.port}/ws`);
  let sequence = 0;
  let readyResolve;
  let readyReject;
  let arrivedResolve;
  let arrivedReject;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  const arrived = new Promise((resolve, reject) => {
    arrivedResolve = resolve;
    arrivedReject = reject;
  });
  const timer = setTimeout(() => {
    const error = new Error(`传送到 Zone ${destinationWorldId} 超时`);
    readyReject(error);
    arrivedReject(error);
  }, 10000);
  const send = (type, payload) => {
    sequence += 1;
    socket.send(JSON.stringify({
      v: 1,
      type,
      seq: sequence,
      payload,
    }));
  };
  socket.on('message', (data) => {
    const message = JSON.parse(data.toString('utf8'));
    if (message.type === 'session.ready') {
      readyResolve(message);
      send('world.travel', { worldId: destinationWorldId });
    } else if (
      message.type === 'travel.arrived'
      && message.payload?.world?.id === destinationWorldId
    ) {
      arrivedResolve(message);
    } else if (message.type === 'error') {
      const error = new Error(
        `${message.payload?.code ?? 'UNKNOWN'}: ${message.payload?.message ?? ''}`,
      );
      readyReject(error);
      arrivedReject(error);
    }
  });
  socket.on('error', (error) => {
    readyReject(error);
    arrivedReject(error);
  });
  await new Promise((resolve, reject) => {
    socket.once('open', () => {
      send('session.redeem', { ticket: issued.ticket });
      resolve();
    });
    socket.once('error', reject);
  });
  await ready;
  const arrival = await arrived;
  clearTimeout(timer);
  const closed = new Promise((resolve) => socket.once('close', resolve));
  socket.close(1000, 'travel_verified');
  await closed;
  return arrival;
}

async function enterCharacter(page, identity, zone) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 20000,
  });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 15000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 20000,
  });
  await page.locator('#gameLoading').waitFor({
    state: 'hidden',
    timeout: 90000,
  });
  await page.waitForFunction((countryName) => (
    document.querySelector('#hudWorldName')?.textContent?.trim()
      === countryName
  ), zone.countryName, { timeout: 30000 });
}

async function readState(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    return {
      worldName:
        document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords:
        document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      vegetation: assets.vegetation ?? null,
      environment: assets.environment ?? null,
      environmentModels: assets.environmentModels ?? {},
      scatter: assets.scatter ?? null,
      scatterModels: assets.scatterModels ?? {},
      portals: assets.portals ?? null,
      characterRender: assets.render ?? null,
      camera: assets.camera ?? null,
    };
  });
}

async function waitForSceneAssets(page, zone, expected) {
  try {
    await page.waitForFunction(({
      countryName,
      recordCount,
      assetIds,
      hasNearVegetation,
      hasNearEnvironment,
      scatterRecordCount,
      scatterFailedInstanceCount,
      scatterFailedAssetIds,
      scatterPreloadAssetIds,
    }) => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    if (
      document.querySelector('#hudWorldName')?.textContent?.trim()
      !== countryName
    ) {
      return false;
    }
    const vegetation = assets.vegetation;
    const environment = assets.environment;
    const scatter = assets.scatter;
    const models = assets.environmentModels ?? {};
    const scatterModels = assets.scatterModels ?? {};
    const scatterClosure = Boolean(
      scatter
      && scatter.total === scatterRecordCount
      && scatter.real > 0
      && scatter.loading === 0
      && Object.keys(scatter.errors ?? {}).length === 0
      && scatter.candidateCount === scatter.real + scatter.cappedByBudget
      && scatter.real + scatter.skipped + scatter.culled === scatter.total
      && scatter.expectedFailedInstances === scatterFailedInstanceCount
      && scatter.expectedFailedAssetIds?.length === scatterFailedAssetIds.length
      && scatterFailedAssetIds.every((assetId) => (
        scatter.expectedFailedAssetIds.includes(assetId)
      ))
      && scatter.placementStatus?.collisionApplied === false
      && scatter.placementStatus?.elevationAuthoritative === false
      && scatter.placementStatus?.rotationAuthoritative === false
    );
    const scatterModelsReady = scatterPreloadAssetIds.every((assetId) => (
      scatterModels[assetId]?.status === 'ready'
      && scatterModels[assetId]?.hasGpu === true
      && scatterModels[assetId]?.error === null
      && scatterModels[assetId]?.triangles > 0
      && (
        scatterModels[assetId]?.textures > 0
        || scatterModels[assetId]?.materialColorPrimitives > 0
      )
    ));
    const ready = (
      vegetation?.total === recordCount
      && (!hasNearVegetation || vegetation?.real > 0)
      && vegetation?.loading === 0
      && Object.keys(vegetation?.errors ?? {}).length === 0
      && (!hasNearEnvironment || environment?.real > 0)
      && environment?.loading === 0
      && Object.keys(environment?.errors ?? {}).length === 0
      && assetIds.every((assetId) => (
        models[assetId]?.status === 'ready'
        && models[assetId]?.hasGpu === true
        && models[assetId]?.error === null
        && models[assetId]?.triangles > 0
        && (
          models[assetId]?.textures > 0
          || models[assetId]?.materialColorPrimitives > 0
        )
      ))
      && assets.portals?.total === 0
      && assets.portals?.real === 0
      && assets.portals?.fallback === 0
      && assets.portals?.placements?.length === 0
      && assets.portals?.cameraIntersections === 0
      && assets.portals?.maxWorldHeight === 0
      && assets.portals?.maxScreenFraction === 0
      && assets.render?.fallback === 0
      && scatterClosure
      && scatterModelsReady
    );
    if (!ready) {
      window.__gayaxSceneStability = null;
      return false;
    }
    const signature = JSON.stringify([
      vegetation.real,
      vegetation.candidateCount,
      vegetation.skipped,
      vegetation.culled,
      vegetation.byAsset,
      vegetation.skipReasons,
      environment.real,
      environment.candidateCount,
      environment.culled,
      scatter.real,
      scatter.candidateCount,
      scatter.skipped,
      scatter.culled,
      scatter.onDemandRequested,
      scatter.byAsset,
      scatter.skipReasons,
    ]);
    const now = performance.now();
    const tracker = window.__gayaxSceneStability;
    if (!tracker || tracker.signature !== signature) {
      window.__gayaxSceneStability = { signature, since: now };
      return false;
    }
    return now - tracker.since >= 1600;
    }, {
      countryName: zone.countryName,
      recordCount: expected.recordCount,
      assetIds: expected.assetIds,
      hasNearVegetation: expected.nearDrawableInstanceCount > 0,
      hasNearEnvironment: expected.environment.nearInstanceCount > 0,
      scatterRecordCount: expected.scatter.recordCount,
      scatterFailedInstanceCount: expected.scatter.failedInstanceCount,
      scatterFailedAssetIds: expected.scatter.failedAssetIds,
      scatterPreloadAssetIds: expected.scatter.preloadAssetIds,
    }, { timeout: sceneWaitTimeoutMs });
  } catch (error) {
    const state = await readState(page);
    const scatterModelStates = Object.fromEntries(
      expected.scatter.preloadAssetIds.map((assetId) => [
        assetId,
        {
          status: state.scatterModels[assetId]?.status ?? null,
          error: state.scatterModels[assetId]?.error ?? null,
          textures: state.scatterModels[assetId]?.textures ?? null,
          triangles: state.scatterModels[assetId]?.triangles ?? null,
          hasGpu: state.scatterModels[assetId]?.hasGpu ?? null,
        },
      ]),
    );
    throw new Error(
      `Zone ${zone.worldId} 场景等待超时：${error.message}；`
      + JSON.stringify({
        scatter: state.scatter,
        scatterModelStates,
        environment: state.environment,
        vegetation: state.vegetation,
        portals: state.portals,
        characterRender: state.characterRender,
      }),
    );
  }
}

function validateState(state, zone, expected) {
  assert.equal(state.worldName, zone.countryName);
  assert.equal(state.vegetation.total, expected.recordCount);
  if (expected.nearDrawableInstanceCount > 0) {
    assert.ok(
      state.vegetation.real > 0,
      `${zone.worldId} 有近场植被候选时，应实际绘制植被`,
    );
  }
  assert.equal(
    state.vegetation.real,
    state.vegetation.candidateCount,
    `${zone.worldId} 可见植被预算不应饥饿`,
  );
  assert.ok(
    state.vegetation.real <= state.vegetation.candidateCount,
    `${zone.worldId} 实例预算统计应闭合`,
  );
  assert.equal(state.vegetation.loading, 0);
  assert.deepEqual(state.vegetation.errors, {});
  if (expected.environment.nearInstanceCount > 0) {
    assert.ok(
      state.environment.real > 0,
      `${zone.worldId} 有近场环境建筑候选时，应实际绘制建筑`,
    );
  }
  assert.equal(state.environment.loading, 0);
  assert.deepEqual(state.environment.errors, {});
  assert.equal(state.scatter.total, expected.scatter.recordCount);
  assert.ok(
    state.scatter.real > 0,
    `${zone.worldId} 应实际绘制散布物`,
  );
  assert.equal(
    state.scatter.candidateCount,
    state.scatter.real + state.scatter.cappedByBudget,
    `${zone.worldId} 散布物候选预算统计应闭合`,
  );
  assert.equal(
    state.scatter.real + state.scatter.skipped + state.scatter.culled,
    state.scatter.total,
    `${zone.worldId} 散布物总实例应完全闭合`,
  );
  assert.equal(
    state.scatter.cappedByBudget,
    0,
    `${zone.worldId} 散布物预算不应饥饿近场候选`,
  );
  assert.ok(
    state.scatter.real <= SCATTER_MAX_INSTANCES,
    `${zone.worldId} 散布物实例数不得超过预算`,
  );
  assert.equal(state.scatter.loading, 0);
  assert.deepEqual(state.scatter.errors, {});
  assert.equal(
    state.scatter.expectedFailedInstances,
    expected.scatter.failedInstanceCount,
  );
  assert.deepEqual(
    state.scatter.expectedFailedAssetIds,
    expected.scatter.failedAssetIds,
  );
  assert.equal(
    state.scatter.skipReasons['expected-model-failure'],
    expected.scatter.failedInstanceCount,
  );
  assert.equal(state.scatter.placementStatus.collisionApplied, false);
  assert.equal(state.scatter.placementStatus.elevationAuthoritative, false);
  assert.equal(state.scatter.placementStatus.rotationAuthoritative, false);
  assert.equal(state.scatter.rotationBranchStatus, 'unresolved');
  assert.equal(state.scatter.flagsPreserved, true);
  validatePortalPlacements(state, zone, expected);
  assert.equal(state.characterRender.fallback, 0);
  for (const assetId of expected.assetIds) {
    const model = state.environmentModels[assetId];
    assert.equal(model.status, 'ready', `${assetId} 应为 ready`);
    assert.equal(model.hasGpu, true, `${assetId} 应有 GPU 资源`);
    assert.equal(model.error, null);
    assert.ok(model.triangles > 0, `${assetId} 应包含三角面`);
    assert.ok(
      model.textures > 0 || model.materialColorPrimitives > 0,
      `${assetId} 应包含真实纹理或原始材质色几何`,
    );
  }
  for (const assetId of expected.scatter.preloadAssetIds) {
    const model = state.scatterModels[assetId];
    assert.ok(model, `${zone.worldId} 应加载散布物模型 ${assetId}`);
    assert.equal(model.status, 'ready', `${assetId} 应为 ready`);
    assert.equal(model.hasGpu, true, `${assetId} 应有 GPU 资源`);
    assert.equal(model.error, null);
    assert.ok(model.triangles > 0, `${assetId} 应包含三角面`);
    assert.ok(
      model.textures > 0 || model.materialColorPrimitives > 0,
      `${assetId} 应包含真实纹理或原始材质色几何`,
    );
  }
  if (expected.nearTreeInstances > 0) {
    assert.ok(
      (state.vegetation.byKind.tree ?? 0) > 0,
      `${zone.worldId} 有近场树候选时应绘制真实树`,
    );
  }
  if (expected.nearGrassInstances > 0) {
    assert.ok(
      (state.vegetation.byKind.grass ?? 0) > 0,
      `${zone.worldId} 有近场草候选时应绘制真实草`,
    );
  }
  if (expected.scatter.nearObjectInstanceCount > 0) {
    assert.ok(
      (state.scatter.byKind['scatter-object'] ?? 0) > 0,
      `${zone.worldId} 应绘制 TOB type3 散布物件`,
    );
  }
  if (expected.scatter.nearSpecialInstanceCount > 0) {
    assert.ok(
      (state.scatter.byKind['scatter-special'] ?? 0) > 0,
      `${zone.worldId} 应绘制 TOB type4 特殊散布物`,
    );
  }
  assert.equal(
    expected.materialColorAssets.length,
    0,
    `${zone.worldId} 植被源 NIF 不应包含可见材质色资产`,
  );
  assert.equal(
    state.vegetation.materialColorInstances,
    0,
    `${zone.worldId} 不应把 APP_CULLED 隐藏代理绘制成材质色植被`,
  );
  assert.equal(
    expected.assetIds.every((assetId) => (
      state.environmentModels[assetId].materialColorPrimitives === 0
    )),
    true,
    `${zone.worldId} 近场植被模型不应包含可见材质色 primitive`,
  );
  const expectedVegetationDrawCalls = Object.entries(
    state.vegetation.byAsset,
  ).reduce((total, [assetId, instanceCount]) => (
    total + instanceCount * state.environmentModels[assetId].batches
  ), 0);
  assert.equal(
    state.vegetation.drawCalls,
    expectedVegetationDrawCalls,
    `${zone.worldId} 每实例每个 batch 只应发起一次植被绘制`,
  );
  const expectedEnvironmentDrawCalls = Object.entries(
    state.environment.byAsset,
  ).reduce((total, [assetId, instanceCount]) => (
    total + instanceCount * state.environmentModels[assetId].batches
  ), 0);
  assert.equal(
    state.environment.drawCalls,
    expectedEnvironmentDrawCalls,
    `${zone.worldId} 每实例每个 batch 只应发起一次环境建筑绘制`,
  );
  const expectedScatterDrawCalls = Object.entries(
    state.scatter.byAsset,
  ).reduce((total, [assetId, instanceCount]) => (
    total + instanceCount * state.scatterModels[assetId].batches
  ), 0);
  assert.equal(
    state.scatter.drawCalls,
    expectedScatterDrawCalls,
    `${zone.worldId} 每实例每个 batch 只应发起一次散布物绘制`,
  );
  const legacyDrawCalls = legacyStaticPrimitiveDrawCalls(state);
  assert.ok(
    state.environment.drawCalls + state.vegetation.drawCalls
      + state.scatter.drawCalls
      < legacyDrawCalls,
    `${zone.worldId} 静态整批绘制应低于旧逐子网格基线`,
  );
}

function validatePortalPlacements(state, zone, expected) {
  const portals = state.portals;
  assert.equal(expected.environment.visiblePortalCount, 0);
  assert.ok(expected.environment.portalCount > 0);
  assert.equal(portals.total, 0, `${zone.worldId} 不应在出生点绘制临时实体门`);
  assert.equal(portals.real, 0);
  assert.equal(portals.fallback, 0);
  assert.equal(portals.placements.length, 0);
  assert.deepEqual(portals.byModel, {});
  assert.equal(portals.cameraIntersections, 0);
  assert.equal(portals.maxWorldHeight, 0);
  assert.equal(portals.maxScreenFraction, 0);
}

function legacyStaticPrimitiveDrawCalls(state) {
  let total = 0;
  for (const renderState of [
    state.environment,
    state.vegetation,
    state.scatter,
  ]) {
    for (const [assetId, instanceCount] of Object.entries(
      renderState.byAsset,
    )) {
      const model = renderState === state.scatter
        ? state.scatterModels[assetId]
        : state.environmentModels[assetId];
      total += instanceCount * model.primitives;
    }
  }
  return total;
}

function validateNetwork(diagnostics, expected) {
  const meshResponses = diagnostics.environmentAssetResponses.filter(
    (entry) => entry.url.includes('/meshes/'),
  );
  const textureResponses = diagnostics.environmentAssetResponses.filter(
    (entry) => entry.url.includes('/textures/'),
  );
  assert.ok(meshResponses.length >= expected.assetIds.length);
  assert.ok(textureResponses.length > 0);
  assert.equal(
    diagnostics.environmentAssetResponses.every(
      (entry) => entry.status === 200,
    ),
    true,
  );
  for (const assetId of expected.assetIds) {
    const requests = meshResponses.filter(
      (entry) => entry.url.endsWith(`/meshes/${assetId}.json`),
    );
    assert.equal(
      requests.length,
      1,
      `${assetId} 应按模型缓存只请求一次`,
    );
  }
  for (const assetId of expected.scatter.preloadAssetIds) {
    const requests = meshResponses.filter(
      (entry) => entry.url.endsWith(`/meshes/${assetId}.json`),
    );
    assert.equal(
      requests.length,
      1,
      `散布物 ${assetId} 应按模型缓存只请求一次`,
    );
  }
  for (const assetId of expected.scatter.failedAssetIds) {
    const requests = meshResponses.filter(
      (entry) => entry.url.endsWith(`/meshes/${assetId}.json`),
    );
    assert.equal(
      requests.length,
      0,
      `已知无网格散布物 ${assetId} 不应触发无效网格请求`,
    );
  }
  assert.equal(
    diagnostics.environmentAssetResponses.some((entry) => (
      /material-color|__untextured__|procedural-material/i.test(entry.url)
    )),
    false,
    '真实材质色不得推导出伪贴图网络请求',
  );
}

async function probeFrames(page) {
  return page.evaluate(() => new Promise((resolve) => {
    const prototype = WebGL2RenderingContext.prototype;
    const originalDrawElements = prototype.drawElements;
    let drawCalls = 0;
    prototype.drawElements = function countedDrawElements(...args) {
      drawCalls += 1;
      return originalDrawElements.apply(this, args);
    };
    requestAnimationFrame(() => {
      const samples = [];
      const drawCallSamples = [];
      drawCalls = 0;
      let last = performance.now();
      const startedAt = last;
      const sample = (now) => {
        samples.push(now - last);
        drawCallSamples.push(drawCalls);
        drawCalls = 0;
        last = now;
        if (now - startedAt < 1200) {
          requestAnimationFrame(sample);
          return;
        }
        prototype.drawElements = originalDrawElements;
        const sorted = [...samples].sort((left, right) => left - right);
        resolve({
          frameCount: samples.length,
          averageMs: samples.reduce((sum, value) => sum + value, 0)
            / Math.max(1, samples.length),
          p95Ms: sorted[Math.min(
            sorted.length - 1,
            Math.floor(sorted.length * 0.95),
          )] ?? null,
          drawCallsPerFrame: drawCallSamples,
          drawCallsMedian: [...drawCallSamples].sort(
            (left, right) => left - right,
          )[Math.floor(drawCallSamples.length / 2)] ?? null,
        });
      };
      requestAnimationFrame(sample);
    });
  }));
}

async function exerciseContextRestore(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const canvas = document.querySelector('#gameCanvas');
    const gl = canvas?.getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!gl || !extension) {
      resolve({ supported: false, restored: false });
      return;
    }
    let lostAt = 0;
    const timer = setTimeout(() => {
      reject(new Error('WebGL 上下文恢复超时'));
    }, 15000);
    canvas.addEventListener('webglcontextlost', () => {
      lostAt = performance.now();
      setTimeout(() => extension.restoreContext(), 250);
    }, { once: true });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(timer);
      requestAnimationFrame(() => {
        resolve({
          supported: true,
          restored: gl.isContextLost() === false,
          restoreLatencyMs: performance.now() - lostAt,
        });
      });
    }, { once: true });
    extension.loseContext();
  }));
}

async function runZone(browser, zone, index) {
  const expected = {
    ...expectedVegetation(zone),
    scatter: expectedScatter(zone),
    environment: expectedEnvironment(zone),
  };
  const identity = await createIdentity(zone, `${index + 1}`);
  if (identity.character.worldId !== zone.worldId) {
    await travelCharacter(identity, zone.worldId);
    identity.character.worldId = zone.worldId;
  }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, identity.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  await enterCharacter(page, identity, zone);
  await waitForSceneAssets(page, zone, expected);
  await page.waitForTimeout(1200);
  const state = await readState(page);
  validateState(state, zone, expected);
  validateNetwork(diagnostics, expected);
  const frameProbe = await probeFrames(page);
  const screenshotPath = path.join(outputDir, zone.screenshot);
  await page.screenshot({ path: screenshotPath });
  let contextRestore = null;
  if (zone.worldId === '499') {
    contextRestore = await exerciseContextRestore(page);
    await page.waitForTimeout(900);
    await waitForSceneAssets(page, zone, expected);
    const restoredState = await readState(page);
    validateState(restoredState, zone, expected);
    contextRestore.restoredState = restoredState;
  }
  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.requestFailures.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  await context.close();
  return {
    screenshotPath,
    result: {
      worldId: zone.worldId,
      villageName: zone.name,
      countryName: zone.countryName,
      expected,
      state,
      frameProbe,
      diagnostics,
      screenshot: zone.screenshot,
      contextRestore,
    },
  };
}

async function runMobile(browser, zone) {
  const expected = {
    ...expectedVegetation(zone),
    scatter: expectedScatter(zone),
    environment: expectedEnvironment(zone),
  };
  const identity = await createIdentity(zone, 'm');
  if (identity.character.worldId !== zone.worldId) {
    await travelCharacter(identity, zone.worldId);
    identity.character.worldId = zone.worldId;
  }
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, identity.token);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  await enterCharacter(page, identity, zone);
  await waitForSceneAssets(page, zone, expected);
  await page.waitForTimeout(900);
  const state = await readState(page);
  validateState(state, zone, expected);
  const screenshotPath = path.join(
    outputDir,
    'vegetation-mobile-zone199.png',
  );
  await page.screenshot({ path: screenshotPath });
  assert.equal(diagnostics.consoleErrors.length, 0);
  assert.equal(diagnostics.pageErrors.length, 0);
  assert.equal(diagnostics.requestFailures.length, 0);
  assert.equal(diagnostics.failedResponses.length, 0);
  await context.close();
  return {
    screenshotPath,
    result: {
      worldId: zone.worldId,
      expected,
      state,
      diagnostics,
      screenshot: 'vegetation-mobile-zone199.png',
    },
  };
}

function buildMarkdown(report) {
  const lines = [
    '# 真实植被与散布物 Chromium 验收',
    '',
    `- 状态：${report.status}`,
    `- 开始：${report.startedAt}`,
    `- 结束：${report.finishedAt}`,
    `- 路径边界：\`UseRealTree=false\` 经典 type 0/1/7；SPT/SpeedTree 未实现`,
    '',
    '## 分区结果',
    '',
    ...report.villages.map((entry) => (
      `- Zone ${entry.worldId}：${entry.state.vegetation.real}/${entry.expected.recordCount} 实例，`
      + `树 ${entry.state.vegetation.byKind.tree ?? 0}、草 ${entry.state.vegetation.byKind.grass ?? 0}，`
      + `可见植被材质色实例 ${entry.state.vegetation.materialColorInstances}（隐藏代理未计入），`
      + `散布物 ${entry.state.scatter.real}/${entry.state.scatter.total} 实例`
      + `（对象 ${entry.state.scatter.byKind['scatter-object'] ?? 0}、`
      + `特殊 ${entry.state.scatter.byKind['scatter-special'] ?? 0}、`
      + `预期失败 ${entry.state.scatter.expectedFailedInstances}），`
      + `draw calls ${entry.state.vegetation.drawCalls + entry.state.scatter.drawCalls}，`
      + `建筑+植被+散布物 ${entry.state.environment.drawCalls + entry.state.vegetation.drawCalls + entry.state.scatter.drawCalls}`
      + `（旧基线 ${legacyStaticPrimitiveDrawCalls(entry.state)}），`
      + `整帧 GL drawElements 中位 ${entry.frameProbe.drawCallsMedian}，`
      + `平均帧时 ${entry.frameProbe.averageMs.toFixed(1)} ms`
    )),
    '',
    '## 断言',
    '',
    ...Object.entries(report.assertions).map(([key, value]) => (
      `- ${value ? 'PASS' : 'FAIL'} \`${key}\``
    )),
    '',
    '## 产物',
    '',
    ...report.villages.map((entry) => `- \`${entry.screenshot}\``),
    '- `vegetation-mobile-zone199.png`',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

const serverErrors = [];
const app = createApplication({
  dbPath: ':memory:',
  host: '127.0.0.1',
  port: 0,
  logger: {
    error(...args) {
      serverErrors.push(args.map((value) => (
        value instanceof Error ? value.stack || value.message : String(value)
      )).join(' '));
    },
    warn() {},
    info() {},
    log() {},
  },
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;
const runId = Date.now().toString().slice(-8);
fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  baseUrl,
  environment: {
    browser: chromePath,
    node: process.version,
    swiftshader: true,
  },
  villages: [],
  mobile: null,
  assertions: {},
  serverErrors,
  artifacts: {},
};

let browser = null;
try {
  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const runs = [];
  for (const [index, zone] of ZONES.entries()) {
    const run = await runZone(browser, zone, index);
    runs.push(run);
    report.villages.push(run.result);
  }
  const mobile = await runMobile(browser, ZONES[0]);
  report.mobile = mobile.result;
  const borderRun = runs.find((run) => run.result.worldId === '499');
  report.assertions = {
    threeTargetZonesRenderRealVegetation: report.villages.every((entry) => (
      (entry.expected.nearDrawableInstanceCount === 0
        || entry.state.vegetation.real > 0)
      && entry.state.vegetation.loading === 0
      && Object.keys(entry.state.vegetation.errors).length === 0
    )),
    starterZonesAndBorderRenderRealScatter: report.villages.every((entry) => (
      entry.state.scatter.real > 0
      && entry.state.scatter.loading === 0
      && entry.state.scatter.cappedByBudget === 0
      && entry.state.scatter.candidateCount
        === entry.state.scatter.real + entry.state.scatter.cappedByBudget
      && Object.keys(entry.state.scatter.errors).length === 0
      && entry.state.scatter.real
        + entry.state.scatter.skipped
        + entry.state.scatter.culled
        === entry.state.scatter.total
    )),
    scatterExpectedFailuresFilteredWithoutInvalidRequests: report.villages.every(
      (entry) => (
        entry.state.scatter.expectedFailedInstances
          === entry.expected.scatter.failedInstanceCount
        && entry.expected.scatter.failedAssetIds.every((assetId) => (
          !entry.diagnostics.environmentAssetResponses.some((response) => (
            response.url.endsWith(`/meshes/${assetId}.json`)
          ))
        ))
      ),
    ),
    scatterModelsUseRealGpuTexturesAndBatches: report.villages.every(
      (entry) => (
        entry.expected.scatter.preloadAssetIds.every((assetId) => (
          entry.state.scatterModels[assetId]?.status === 'ready'
          && entry.state.scatterModels[assetId]?.hasGpu === true
          && entry.state.scatterModels[assetId]?.triangles > 0
          && (
            entry.state.scatterModels[assetId]?.textures > 0
            || entry.state.scatterModels[assetId]?.materialColorPrimitives > 0
          )
        ))
        && Object.entries(entry.state.scatter.byAsset).every(([
          assetId,
          instanceCount,
        ]) => (
          instanceCount * entry.state.scatterModels[assetId].batches
            > 0
        ))
      ),
    ),
    scatterDiagnosticsNeverClaimUnresolvedAuthority: report.villages.every(
      (entry) => (
        entry.state.scatter.placementStatus.collisionApplied === false
        && entry.state.scatter.placementStatus.elevationAuthoritative === false
        && entry.state.scatter.placementStatus.rotationAuthoritative === false
        && entry.state.scatter.rotationBranchStatus === 'unresolved'
        && entry.state.scatter.flagsPreserved === true
      ),
    ),
    nearModelsReadyWithGpuAndRealGeometry: report.villages.every((entry) => (
      entry.expected.assetIds.every((assetId) => (
        entry.state.environmentModels[assetId]?.status === 'ready'
        && entry.state.environmentModels[assetId]?.hasGpu === true
        && entry.state.environmentModels[assetId]?.triangles > 0
        && (
          entry.state.environmentModels[assetId]?.textures > 0
          || entry.state.environmentModels[assetId]
            ?.materialColorPrimitives > 0
        )
      ))
    )),
    treesAndGrassActuallyDrawn: (
      report.villages.every((entry) => (
        (
          entry.expected.nearTreeInstances === 0
          || (entry.state.vegetation.byKind.tree ?? 0) > 0
        )
        && (
          entry.expected.nearGrassInstances === 0
          || (entry.state.vegetation.byKind.grass ?? 0) > 0
        )
      ))
    ),
    hiddenCollisionProxiesNotDrawnAsMaterialColors: report.villages.every(
      (entry) => (
        entry.expected.materialColorAssets.length === 0
        && entry.state.vegetation.materialColorInstances === 0
        && entry.expected.assetIds.every((assetId) => (
          entry.state.environmentModels[assetId].materialColorPrimitives === 0
        ))
      ),
    ),
    staticSceneBatchesCollapsePrimitiveDrawCalls: report.villages.every(
      (entry) => {
        const legacyDrawCalls = legacyStaticPrimitiveDrawCalls(entry.state);
        const batchedDrawCalls = entry.state.environment.drawCalls
          + entry.state.vegetation.drawCalls
          + entry.state.scatter.drawCalls;
        return batchedDrawCalls < legacyDrawCalls
          && entry.frameProbe.drawCallsMedian >= batchedDrawCalls;
      },
    ),
    modelCacheAvoidsPerInstanceMeshRequests: report.villages.every(
      (entry) => entry.diagnostics.environmentAssetResponses
        .filter((response) => response.url.includes('/meshes/'))
        .every((response) => response.status === 200)
        && entry.expected.assetIds.every((assetId) => (
          entry.diagnostics.environmentAssetResponses.filter(
            (response) => response.url.endsWith(`/meshes/${assetId}.json`),
          ).length === 1
        ))
        && entry.expected.scatter.preloadAssetIds.every((assetId) => (
          entry.diagnostics.environmentAssetResponses.filter(
            (response) => response.url.endsWith(`/meshes/${assetId}.json`),
          ).length === 1
        )),
    ),
    materialOnlyGeometryMakesNoPngRequests: report.villages.every(
      (entry) => entry.diagnostics.environmentAssetResponses.every(
        (response) => !/material-color|__untextured__|procedural-material/i
          .test(response.url),
      ),
    ),
    zone499BudgetNeverStarvesNearCandidates: (
      borderRun.result.state.vegetation.cappedByBudget === 0
      && borderRun.result.state.vegetation.real
        === borderRun.result.state.vegetation.candidateCount
      && borderRun.result.state.scatter.cappedByBudget === 0
      && borderRun.result.state.scatter.real
        === borderRun.result.state.scatter.candidateCount
    ),
    contextLossRebuildsMaterialColorAndTexturedModels: (
      borderRun.result.contextRestore?.restored === true
      && Object.keys(
        borderRun.result.contextRestore?.restoredState.vegetation.errors ?? {},
      ).length === 0
      && borderRun.result.contextRestore?.restoredState.scatter.real > 0
      && Object.keys(
        borderRun.result.contextRestore?.restoredState.scatter.errors ?? {},
      ).length === 0
      && borderRun.result.contextRestore?.restoredState.scatterModels[
        borderRun.result.expected.scatter.preloadAssetIds[0]
      ]?.hasGpu === true
    ),
    buildingsZonesAndCharactersRemainReal: report.villages.every(
      (entry) => (
        (
          entry.expected.environment.nearInstanceCount === 0
          || entry.state.environment.real > 0
        )
        && Object.keys(entry.state.environment.errors).length === 0
        && entry.state.scatter.real > 0
        && Object.keys(entry.state.scatter.errors).length === 0
        && entry.expected.environment.portalCount > 0
        && entry.state.portals.total === 0
        && entry.state.portals.real === 0
        && entry.state.portals.fallback === 0
        && entry.state.characterRender.fallback === 0
      ),
    ),
    temporaryPortalModelsRemainRemoved: report.villages.every(
      (entry) => (
        entry.expected.environment.visiblePortalCount === 0
        && entry.state.portals.placements.length === 0
        && Object.keys(entry.state.portals.byModel).length === 0
      ),
    ),
    hiddenPortalModelsDoNotAffectCamera: (
      report.villages.every((entry) => (
        entry.state.portals.cameraIntersections === 0
        && entry.state.portals.maxScreenFraction === 0
      ))
      && mobile.result.state.portals.cameraIntersections === 0
      && mobile.result.state.portals.maxScreenFraction === 0
    ),
    mobileViewportRendersVegetationCleanly: (
      (
        mobile.result.expected.nearDrawableInstanceCount === 0
        || mobile.result.state.vegetation.real > 0
      )
      && (
        mobile.result.expected.environment.nearInstanceCount === 0
        || mobile.result.state.environment.real > 0
      )
      && mobile.result.state.scatter.real > 0
      && mobile.result.diagnostics.consoleErrors.length === 0
      && mobile.result.diagnostics.pageErrors.length === 0
      && mobile.result.diagnostics.failedResponses.length === 0
    ),
    desktopAndMobileNetworkClean: (
      report.villages.every((entry) => (
        entry.diagnostics.consoleErrors.length === 0
        && entry.diagnostics.pageErrors.length === 0
        && entry.diagnostics.requestFailures.length === 0
        && entry.diagnostics.failedResponses.length === 0
      ))
      && mobile.result.diagnostics.consoleErrors.length === 0
      && mobile.result.diagnostics.pageErrors.length === 0
      && mobile.result.diagnostics.requestFailures.length === 0
      && mobile.result.diagnostics.failedResponses.length === 0
    ),
    serverLoggerClean: serverErrors.length === 0,
  };
  assert.equal(Object.values(report.assertions).every(Boolean), true);
  report.artifacts = {
    zone199: runs[0].screenshotPath,
    zone299: runs[1].screenshotPath,
    zone399: runs[2].screenshotPath,
    zone499: runs[3].screenshotPath,
    mobile: mobile.screenshotPath,
  };
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.error = error?.stack || error?.message || String(error);
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  await app.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(
    reportJsonPath,
    `${JSON.stringify(report, null, 2)}\n`,
  );
  fs.writeFileSync(reportMarkdownPath, buildMarkdown(report));
}

console.log(JSON.stringify({
  report: reportJsonPath,
  markdown: reportMarkdownPath,
  status: report.status,
  assertions: report.assertions,
  villages: report.villages.map((entry) => ({
    worldId: entry.worldId,
    vegetation: entry.state.vegetation,
    nearModels: entry.expected.assetIds,
    frameProbe: entry.frameProbe,
    screenshot: entry.screenshot,
  })),
}, null, 2));
