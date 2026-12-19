import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createApplication } from '../src/server.js';
import { getWaterAssetManifest } from '../src/water-assets.js';
import {
  WATER_RUNTIME_WIRING_BLOCKERS,
  WATER_RUNTIME_WIRING_RESIDUALS,
  WATER_RUNTIME_WIRING_STATUS,
  createWaterRuntimeWiring,
} from '../src/water-runtime-wiring.js';
import { auditWaterRuntimeVisibility } from '../src/water-qa.js';
import {
  WORLDS,
  publicWorld,
  worldSummary,
} from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(projectRoot, '..');
const MODERN_ZONE_IDS = [199, 299, 399, 410, 499, 599];
const EXPECTED_BLOCKERS = [
  'renderer-fetch-and-draw',
  'realtime-water-state',
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readSource(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath), 'utf8');
}

function rawRequest(port, requestPath, { method = 'GET' } = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: '127.0.0.1',
        port,
        path: requestPath,
        method,
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          resolve({
            status: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(chunks),
          });
        });
      },
    );
    request.on('error', reject);
    request.end();
  });
}

async function jsonRequest(baseUrl, route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, options);
  return {
    response,
    body: await response.json(),
  };
}

test('RF-W026 接线视图固定 27 NIF、38 PNG/DDS、五 family、六区、22/4 与 0/27 运行边界', () => {
  const wiring = createWaterRuntimeWiring();
  const { catalog } = wiring;
  assert.equal(catalog.status, 'ready');
  assert.equal(catalog.wiring.status, WATER_RUNTIME_WIRING_STATUS);
  assert.equal(catalog.runtime.status, WATER_RUNTIME_WIRING_STATUS);
  assert.equal(catalog.summary.nifs, 27);
  assert.equal(catalog.summary.sourcePngs, 38);
  assert.equal(catalog.summary.sourceDds, 38);
  assert.equal(catalog.summary.packages, 3);
  assert.equal(catalog.summary.packageEntries, 103);
  assert.deepEqual(
    catalog.families.map((entry) => [entry.family, entry.nifCount]),
    [[1, 5], [2, 5], [3, 5], [4, 8], [5, 4]],
  );
  assert.deepEqual(
    catalog.modernZones.map((zone) => zone.modernZoneId),
    MODERN_ZONE_IDS,
  );
  assert.equal(
    catalog.modernZones.reduce((sum, zone) => sum + zone.nifIds.length, 0),
    35,
  );
  assert.equal(
    new Set(catalog.modernZones.flatMap((zone) => zone.nifIds)).size,
    27,
  );
  assert.equal(catalog.census.authoritative.accepted, true);
  assert.equal(catalog.census.authoritative.nodes, 22);
  assert.equal(catalog.census.authoritative.paths, 4);
  assert.deepEqual(catalog.census.authoritative.zones, [199, 399]);
  assert.equal(catalog.census.rejected.legacyRawRow.accepted, false);
  assert.equal(catalog.census.rejected.legacyRawRow.nodes, 43);
  assert.equal(catalog.census.rejected.legacyRawRow.paths, 8);
  assert.equal(catalog.census.rejected.modernComposite.accepted, false);
  assert.equal(catalog.census.rejected.modernComposite.nodes, 36);
  assert.equal(catalog.census.rejected.modernComposite.paths, 7);

  assert.equal(catalog.runtime.httpExposed, true);
  assert.equal(catalog.runtime.httpExposedCount, 27);
  assert.equal(catalog.runtime.worldPayloadWired, true);
  assert.equal(catalog.runtime.worldPayloadCount, 27);
  assert.equal(catalog.runtime.rendererWired, false);
  assert.equal(catalog.runtime.rendererVisibleCount, 0);
  assert.equal(catalog.runtime.realtimeWaterWired, false);
  assert.equal(catalog.runtime.runtimeVisible, 0);
  assert.equal(catalog.runtime.runtimeVisibleCount, 0);
  assert.equal(catalog.runtime.runtimeBlockerCount, 27);
  assert.deepEqual(catalog.runtime.blockers, EXPECTED_BLOCKERS);
  assert.deepEqual(catalog.runtime.blockers, WATER_RUNTIME_WIRING_BLOCKERS);
  assert.deepEqual(catalog.runtime.contractChecks, {
    serverRouteWired: true,
    worldPayloadWired: true,
    rendererWired: false,
    realtimeWaterWired: false,
  });
  assert.deepEqual(catalog.runtime.runtimeIntegration, {
    rendererWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
  });
  assert.equal(catalog.assets.nifs.length, 27);
  assert.equal(catalog.assets.textures.length, 38);
  assert.equal(catalog.assets.nifs.every((entry) => (
    entry.runtimeVisible === false
    && JSON.stringify(entry.blockers) === JSON.stringify(EXPECTED_BLOCKERS)
  )), true);
  assert.equal(WATER_RUNTIME_WIRING_RESIDUALS.length, 6);
  assert.deepEqual(
    WATER_RUNTIME_WIRING_RESIDUALS.map((entry) => entry.id),
    [
      'RF-W026-R01',
      'RF-W026-R02',
      'RF-W026-R03',
      'RF-W026-R04',
      'RF-W026-R05',
      'RF-W026-R06',
    ],
  );
  assert.equal(
    WATER_RUNTIME_WIRING_RESIDUALS.every((entry) => entry.status === 'open'),
    true,
  );
  for (const [url, route, fileName] of [
    ['/api/water-assets/scenes/w100.json', 'scene', 'w100.json'],
    ['/api/water-assets/nifs/w100.nif', 'nif', 'w100.nif'],
    ['/api/water-assets/textures/w100_00.png', 'texture', 'w100_00.png'],
  ]) {
    const response = wiring.handleRequest({ method: 'GET', url });
    assert.equal(response.status, 200, url);
    assert.equal(response.route, route, url);
    assert.equal(response.asset.fileName, fileName, url);
    assert.equal(response.asset.runtimeVisible, false, url);
    assert.deepEqual(response.asset.blockers, EXPECTED_BLOCKERS, url);
  }

  const runtimeSources = {
    server: readSource('gayax-web/src/server.js'),
    worlds: readSource('gayax-web/src/worlds.js'),
    renderer: readSource('gayax-web/public/world-renderer.js'),
    gameApp: readSource('gayax-web/public/game-app.js'),
    realtime: readSource('gayax-web/src/realtime.js'),
  };
  const visibility = auditWaterRuntimeVisibility({
    metadata: getWaterAssetManifest(),
    runtimeSources,
    placementPlan: getWaterAssetManifest().placementPlan,
  });
  assert.deepEqual(visibility.contractChecks, {
    serverRoute: true,
    serverImport: true,
    worldPayload: true,
    worldImport: true,
    rendererApi: false,
    clientFetch: false,
    realtimeWater: false,
  });
  assert.equal(visibility.httpExposedCount, 27);
  assert.equal(visibility.worldPayloadCount, 27);
  assert.equal(visibility.rendererVisibleCount, 0);
  assert.equal(visibility.runtimeVisibleCount, 0);
  assert.equal(
    visibility.assetVisibility.filter((entry) => entry.runtimeVisible).length,
    0,
  );
  assert.equal(
    visibility.assetVisibility.filter((entry) => entry.blockers.length > 0)
      .length,
    27,
  );
  for (const entry of visibility.assetVisibility) {
    assert.equal(entry.httpExposed, true);
    assert.equal(entry.worldPayloadWired, true);
    assert.equal(entry.rendererWired, false);
    assert.equal(entry.runtimeVisible, false);
    assert.deepEqual(entry.blockers, EXPECTED_BLOCKERS);
  }
});

test('RF-W026 显式世界载荷覆盖 17 区，现代六区 35 refs / 27 unique 且全局 0/27', () => {
  const wiring = createWaterRuntimeWiring();
  assert.equal(WORLDS.size, 17);
  const modernWorlds = [];
  const nonModernWorlds = [];
  for (const world of WORLDS.values()) {
    if (MODERN_ZONE_IDS.includes(Number(world.id))) {
      modernWorlds.push(world);
    } else {
      nonModernWorlds.push(world);
    }
  }
  assert.equal(modernWorlds.length, 6);
  assert.equal(nonModernWorlds.length, 11);

  const observedNifs = [];
  for (const world of modernWorlds) {
    const payload = publicWorld(world);
    const summary = worldSummary(world);
    assert.equal(payload.waterPlacementCount, 1);
    assert.equal(payload.waterPlacement.status, 'wired-manifest-only');
    assert.equal(payload.waterPlacement.modernZoneId, Number(world.id));
    assert.equal(payload.waterPlacement.httpExposed, true);
    assert.equal(payload.waterPlacement.worldPayloadWired, true);
    assert.equal(payload.waterPlacement.runtimeVisible, false);
    assert.equal(payload.waterPlacement.runtimeVisibleCount, 0);
    assert.equal(payload.waterPlacement.rendererVisibleCount, 0);
    assert.deepEqual(payload.waterPlacement.blockers, EXPECTED_BLOCKERS);
    assert.equal(
      payload.waterPlacement.manifestUrl,
      '/api/water-assets/manifest',
    );
    assert.equal(
      payload.waterPlacement.zoneUrl,
      `/api/water-assets/zones/${world.id}`,
    );
    assert.equal(payload.waterScene.status, 'url-published-renderer-not-wired');
    assert.equal(payload.waterScene.rendererWired, false);
    assert.equal(payload.waterScene.runtimeVisible, false);
    assert.equal(payload.waterScene.runtimeVisibleCount, 0);
    assert.equal(payload.waterScene.sceneCount, payload.waterPlacement.nifCount);
    assert.equal(payload.waterScene.scenes.length, payload.waterScene.sceneCount);
    assert.equal(payload.waterSceneCount, payload.waterPlacement.nifCount);
    assert.equal(payload.waterRuntime.runtimeVisible, false);
    assert.equal(payload.waterRuntime.rendererWired, false);
    assert.equal(payload.waterRuntime.realtimeWaterWired, false);
    assert.equal(payload.waterRuntime.collisionWired, false);
    assert.equal(payload.waterRuntime.swimmingWired, false);
    assert.equal(payload.waterRuntime.serverWaterEntities, false);
    assert.deepEqual(payload.waterPlacement.census.authoritative, {
      accepted: true,
      authority: 'server-trunc-reverse-row',
      semantics:
        'server trunc(0.5 + ((coord - 3.90625 - zone_min) * ti_res) / zone_size) + reverse file row',
      nodes: 22,
      paths: 4,
      zones: [199, 399],
      pathDetails: [
        {
          zoneId: 199,
          patrolPathId: 1992586,
          waterNodeCount: 9,
          totalNodeCount: 15,
          waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
        },
        {
          zoneId: 199,
          patrolPathId: 1992628,
          waterNodeCount: 9,
          totalNodeCount: 15,
          waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
        },
        {
          zoneId: 399,
          patrolPathId: 3990826,
          waterNodeCount: 2,
          totalNodeCount: 14,
          waterSerials: [2, 12],
        },
        {
          zoneId: 399,
          patrolPathId: 3990827,
          waterNodeCount: 2,
          totalNodeCount: 14,
          waterSerials: [2, 12],
        },
      ],
      basis: 'E103 row reversal corrected by E116 and reconciled by E133',
    });
    assert.equal(summary.waterPlacement.status, payload.waterPlacement.status);
    assert.equal(summary.waterPlacement.nifCount, payload.waterPlacement.nifCount);
    assert.equal(summary.waterScene.sceneCount, payload.waterScene.sceneCount);
    assert.equal(summary.waterScene.rendererWired, false);
    assert.equal(summary.waterRuntime.runtimeVisible, false);
    assert.equal(summary.waterRuntime.runtimeBlockerCount, 27);
    assert.equal(Object.hasOwn(summary.waterScene, 'scenes'), false);
    for (const scene of payload.waterScene.scenes) {
      assert.equal(scene.runtimeVisible, false);
      assert.equal(scene.rendererWired, false);
      assert.deepEqual(scene.blockers, EXPECTED_BLOCKERS);
      assert.match(scene.sceneUrl, /^\/api\/water-assets\/scenes\/w\d{3}\.json$/);
      assert.match(scene.nifUrl, /^\/api\/water-assets\/nifs\/w\d{3}\.nif$/);
      observedNifs.push(scene.nifId);
    }
  }
  assert.equal(observedNifs.length, 35);
  assert.equal(new Set(observedNifs).size, 27);

  const zone299 = publicWorld(WORLDS.get('299'));
  assert.ok(
    zone299.waterPlacement.warnings.some(
      (warning) => warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION'
        && warning.nifIds.join(',') === 'w202,w203',
    ),
  );
  const zone410 = publicWorld(WORLDS.get('410'));
  assert.equal(zone410.waterPlacement.evidenceGrade, 'C');
  assert.equal(zone410.waterPlacement.requiresDynamicVerification, true);
  assert.ok(
    zone410.waterPlacement.warnings.some(
      (warning) => warning.code === 'ALL_ASSETS_OUTSIDE_MODERN_ZONE'
        && warning.nifIds.length === 8,
    ),
  );

  for (const world of nonModernWorlds) {
    const payload = publicWorld(world);
    const summary = worldSummary(world);
    assert.equal(payload.waterPlacementCount, 0);
    assert.equal(payload.waterPlacement.status, 'not-applicable');
    assert.equal(
      payload.waterPlacement.reason,
      'zone-not-in-modern-six-zone-water-catalog',
    );
    assert.equal(payload.waterPlacement.modernZoneId, null);
    assert.equal(payload.waterPlacement.nifCount, 0);
    assert.equal(payload.waterScene.status, 'not-applicable');
    assert.equal(payload.waterScene.sceneCount, 0);
    assert.equal(payload.waterScene.scenes.length, 0);
    assert.equal(payload.waterRuntime.runtimeVisible, false);
    assert.deepEqual(payload.waterRuntime.blockers, EXPECTED_BLOCKERS);
    assert.equal(summary.waterPlacement.status, 'not-applicable');
    assert.equal(summary.waterScene.sceneCount, 0);
    assert.equal(summary.waterRuntime.runtimeVisible, false);
  }

  assert.equal(wiring.catalog.runtime.runtimeVisible, 0);
  assert.equal(wiring.catalog.runtime.runtimeVisibleCount, 0);
  assert.equal(wiring.catalog.runtime.runtimeBlockerCount, 27);
});

test('真实 HTTP 提供五条白名单路由的 GET/HEAD、92 文件校验与穿越拒绝', async () => {
  const wiring = createWaterRuntimeWiring();
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
    waterRuntime: wiring,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(
      `${baseUrl}/api/water-assets/manifest?ignored=1`,
    );
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      manifestResponse.headers.get('cache-control'),
      'public, max-age=300',
    );
    assert.equal(
      manifestResponse.headers.get('x-content-type-options'),
      'nosniff',
    );
    const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    assert.equal(manifest.schema, 'gayax-rf-w025-water-runtime-assets-v1-manifest');
    assert.equal(manifest.wiring.status, WATER_RUNTIME_WIRING_STATUS);
    assert.equal(manifest.summary.nifs, 27);
    assert.equal(manifest.summary.sourcePngs, 38);
    assert.equal(manifest.summary.sourceDds, 38);
    assert.equal(manifest.summary.families, 5);
    assert.equal(manifest.summary.modernZones, 6);
    assert.equal(manifest.runtime.httpExposed, true);
    assert.equal(manifest.runtime.worldPayloadWired, true);
    assert.equal(manifest.runtime.rendererWired, false);
    assert.equal(manifest.runtime.realtimeWaterWired, false);
    assert.equal(manifest.runtime.runtimeVisible, 0);
    assert.equal(manifest.runtime.runtimeVisibleCount, 0);
    assert.equal(manifest.runtime.runtimeBlockerCount, 27);
    assert.deepEqual(manifest.runtime.blockers, EXPECTED_BLOCKERS);
    assert.equal(manifest.census.authoritative.nodes, 22);
    assert.equal(manifest.census.authoritative.paths, 4);
    assert.deepEqual(manifest.census.authoritative.zones, [199, 399]);
    assert.equal(manifest.residuals.length, 6);
    assert.equal(manifest.residuals.every((entry) => entry.status === 'open'), true);

    const manifestHead = await fetch(
      `${baseUrl}/api/water-assets/manifest`,
      { method: 'HEAD' },
    );
    assert.equal(manifestHead.status, 200);
    assert.equal(
      Number(manifestHead.headers.get('content-length')),
      manifestBytes.length,
    );
    assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

    for (const zone of wiring.catalog.modernZones) {
      const zoneResponse = await fetch(
        `${baseUrl}/api/water-assets/zones/${zone.modernZoneId}`,
      );
      assert.equal(zoneResponse.status, 200);
      assert.equal(
        zoneResponse.headers.get('content-type'),
        'application/json; charset=utf-8',
      );
      const zoneBytes = Buffer.from(await zoneResponse.arrayBuffer());
      const payload = JSON.parse(zoneBytes.toString('utf8'));
      assert.equal(payload.modernZoneId, zone.modernZoneId);
      assert.equal(payload.loaderFamily, zone.loaderFamily);
      assert.deepEqual(payload.nifIds, zone.nifIds);
      assert.equal(payload.runtime.httpExposed, true);
      assert.equal(payload.runtime.worldPayloadWired, true);
      assert.equal(payload.runtime.runtimeVisible, 0);
      assert.equal(payload.runtime.runtimeVisibleCount, 0);
      assert.equal(payload.runtimeVisibleCount, 0);
      assert.deepEqual(payload.runtime.blockers, EXPECTED_BLOCKERS);
      assert.deepEqual(payload.assets[0].blockers, EXPECTED_BLOCKERS);
      const zoneHead = await fetch(
        `${baseUrl}/api/water-assets/zones/${zone.modernZoneId}`,
        { method: 'HEAD' },
      );
      assert.equal(zoneHead.status, 200);
      assert.equal(Number(zoneHead.headers.get('content-length')), zoneBytes.length);
      assert.equal((await zoneHead.arrayBuffer()).byteLength, 0);
    }

    const files = [
      ...wiring.catalog.assets.nifs.flatMap((nif) => [
        {
          url: nif.sceneUrl,
          bytes: nif.sceneBytes,
          sha256: nif.sceneSha256,
          contentType: 'application/json; charset=utf-8',
        },
        {
          url: nif.nifUrl,
          bytes: nif.bytes,
          sha256: nif.sha256,
          contentType: 'application/octet-stream',
        },
      ]),
      ...wiring.catalog.assets.textures.map((texture) => ({
        url: texture.url,
        bytes: texture.bytes,
        sha256: texture.sha256,
        contentType: 'image/png',
      })),
    ];
    assert.equal(files.length, 92);
    for (const asset of files) {
      const response = await fetch(`${baseUrl}${asset.url}`);
      assert.equal(response.status, 200, asset.url);
      assert.equal(response.headers.get('content-type'), asset.contentType, asset.url);
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      assert.equal(Number(response.headers.get('content-length')), asset.bytes, asset.url);
      const body = Buffer.from(await response.arrayBuffer());
      assert.equal(body.length, asset.bytes, asset.url);
      assert.equal(sha256(body), asset.sha256, asset.url);

      const head = await fetch(`${baseUrl}${asset.url}`, { method: 'HEAD' });
      assert.equal(head.status, 200, asset.url);
      assert.equal(head.headers.get('content-type'), asset.contentType, asset.url);
      assert.equal(Number(head.headers.get('content-length')), asset.bytes, asset.url);
      assert.equal((await head.arrayBuffer()).byteLength, 0, asset.url);
    }

    const safeEncoded = await fetch(
      `${baseUrl}/api/water-assets/nifs/%77%31%30%30.nif`,
    );
    assert.equal(safeEncoded.status, 200);
    assert.equal(
      sha256(Buffer.from(await safeEncoded.arrayBuffer())),
      wiring.catalog.assets.nifs.find((nif) => nif.id === 'w100').sha256,
    );

    for (const [requestPath, status, code] of [
      ['/api/water-assets/nifs/../../package.json', 403, 'WATER_PATH_FORBIDDEN'],
      ['/api/water-assets/nifs/..%2fw100.nif', 403, 'WATER_PATH_FORBIDDEN'],
      ['/api/water-assets/scenes/%2e%2e%2fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
      ['/api/water-assets/textures/..%5cw100_00.png', 403, 'WATER_PATH_FORBIDDEN'],
      ['/api/water-assets/nifs/%252e%252e%252fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
      ['/api/water-assets/nifs/%ZZ', 400, 'WATER_PATH_INVALID'],
    ]) {
      const raw = await rawRequest(address.port, requestPath);
      assert.equal(raw.status, status, requestPath);
      assert.equal(
        JSON.parse(raw.body.toString('utf8')).error.code,
        code,
        requestPath,
      );
    }

    const unknown = await jsonRequest(baseUrl, '/api/water-assets/unknown');
    assert.equal(unknown.response.status, 404);
    assert.equal(unknown.body.error.code, 'WATER_ROUTE_NOT_FOUND');
    const unknownNif = await jsonRequest(
      baseUrl,
      '/api/water-assets/nifs/w105.nif',
    );
    assert.equal(unknownNif.response.status, 404);
    assert.equal(unknownNif.body.error.code, 'WATER_ASSET_NOT_FOUND');
    const unknownTexture = await jsonRequest(
      baseUrl,
      '/api/water-assets/textures/w100_00.dds',
    );
    assert.equal(unknownTexture.response.status, 404);
    assert.equal(unknownTexture.body.error.code, 'WATER_ASSET_NOT_FOUND');
    const postManifest = await jsonRequest(
      baseUrl,
      '/api/water-assets/manifest',
      { method: 'POST' },
    );
    assert.equal(postManifest.response.status, 405);
    assert.equal(postManifest.response.headers.get('allow'), 'GET, HEAD');
    assert.equal(postManifest.body.error.code, 'WATER_METHOD_NOT_ALLOWED');
    const optionsManifest = await jsonRequest(
      baseUrl,
      '/api/water-assets/manifest',
      { method: 'OPTIONS' },
    );
    assert.equal(optionsManifest.response.status, 405);
    assert.equal(optionsManifest.response.headers.get('allow'), 'GET, HEAD');
  } finally {
    await app.close();
  }
});

test('真实 /api/worlds 与角色舞台载荷显式携带水体字段且保持 0/27', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const unauthenticated = await fetch(`${baseUrl}/api/worlds`);
    assert.equal(unauthenticated.status, 401);

    const registration = await jsonRequest(baseUrl, '/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'water_http_rf_w026',
        displayName: '水体接线测试',
        password: 'water-http-password-96',
      }),
    });
    assert.equal(registration.response.status, 201);
    const token = registration.body.token;
    assert.ok(token);

    const worldsResponse = await jsonRequest(baseUrl, '/api/worlds', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(worldsResponse.response.status, 200);
    assert.equal(worldsResponse.body.worlds.length, 17);
    const modern = worldsResponse.body.worlds.filter(
      (world) => MODERN_ZONE_IDS.includes(Number(world.id)),
    );
    const nonModern = worldsResponse.body.worlds.filter(
      (world) => !MODERN_ZONE_IDS.includes(Number(world.id)),
    );
    assert.equal(modern.length, 6);
    assert.equal(nonModern.length, 11);
    const modernNifIds = [];
    for (const world of modern) {
      assert.equal(world.waterPlacement.status, 'wired-manifest-only');
      assert.equal(world.waterPlacement.modernZoneId, Number(world.id));
      assert.equal(world.waterPlacement.httpExposed, true);
      assert.equal(world.waterPlacement.worldPayloadWired, true);
      assert.equal(world.waterPlacement.runtimeVisible, false);
      assert.equal(world.waterPlacement.runtimeVisibleCount, 0);
      assert.equal(world.waterScene.rendererWired, false);
      assert.equal(world.waterScene.runtimeVisible, false);
      assert.equal(world.waterScene.sceneCount, world.waterPlacement.nifCount);
      assert.equal(world.waterRuntime.runtimeVisible, false);
      assert.equal(world.waterRuntime.rendererWired, false);
      assert.equal(world.waterRuntime.realtimeWaterWired, false);
      assert.deepEqual(world.waterRuntime.blockers, EXPECTED_BLOCKERS);
      assert.equal(world.waterRuntime.runtimeBlockerCount, 27);
      const zone = WORLDS.get(world.id);
      modernNifIds.push(...publicWorld(zone).waterPlacement.nifIds);
    }
    assert.equal(modernNifIds.length, 35);
    assert.equal(new Set(modernNifIds).size, 27);
    for (const world of nonModern) {
      assert.equal(world.waterPlacement.status, 'not-applicable');
      assert.equal(world.waterPlacement.nifCount, 0);
      assert.equal(world.waterScene.sceneCount, 0);
      assert.equal(world.waterScene.rendererWired, false);
      assert.equal(world.waterRuntime.runtimeVisible, false);
    }

    const created = await jsonRequest(baseUrl, '/api/characters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        starterVillageId: 'gerania-图本萨',
        name: '水体旅人',
        color: '#65d6c4',
      }),
    });
    assert.equal(created.response.status, 201);
    const characterId = created.body.character.id;
    const stage = await jsonRequest(
      baseUrl,
      `/api/characters/${characterId}/stage`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    assert.equal(stage.response.status, 200);
    assert.equal(stage.body.world.waterPlacement.status, 'wired-manifest-only');
    assert.equal(stage.body.world.waterPlacement.modernZoneId, 199);
    assert.equal(stage.body.world.waterPlacement.nifCount, 5);
    assert.equal(stage.body.world.waterScene.sceneCount, 5);
    assert.equal(stage.body.world.waterScene.scenes.length, 5);
    assert.equal(stage.body.world.waterRuntime.runtimeVisible, false);
    assert.equal(stage.body.world.waterRuntime.runtimeVisibleCount, 0);
    assert.deepEqual(stage.body.world.waterRuntime.blockers, EXPECTED_BLOCKERS);
  } finally {
    await app.close();
  }
});
