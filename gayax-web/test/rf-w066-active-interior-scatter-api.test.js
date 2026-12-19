import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
  ACTIVE_INTERIOR_SCATTER_STATUS,
  ActiveInteriorScatterAssetIntegrityError,
} from '../src/active-interior-scatter-assets.js';
import { createApplication } from '../src/server.js';

function createStubStore({ textureFilePath }) {
  const manifest = {
    schema: ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
    status: ACTIVE_INTERIOR_SCATTER_STATUS,
    staticOnly: true,
    runtimeClaim: false,
    hostZones: {
      199: { recordCount: 41 },
      299: { recordCount: 13 },
      399: { recordCount: 10 },
    },
    runtimeBoundaries: {
      openCount: 7,
      closedCount: 0,
    },
  };
  const manifestBody = Buffer.from(JSON.stringify(manifest));
  const layouts = new Map([
    ['199', {
      hostZoneId: 199,
      records: Array.from({ length: 41 }, (_, index) => ({ index })),
      attributionPolicy: { runtimePlacementApplied: false },
    }],
    ['299', {
      hostZoneId: 299,
      records: Array.from({ length: 13 }, (_, index) => ({ index })),
      attributionPolicy: { runtimePlacementApplied: false },
    }],
    ['399', {
      hostZoneId: 399,
      records: Array.from({ length: 10 }, (_, index) => ({ index })),
      attributionPolicy: { runtimePlacementApplied: false },
    }],
  ]);
  const textureBytes = fs.statSync(textureFilePath).size;
  const meshes = new Map([
    ['special-el-dg-obj01', {
      activeInteriorScatter: { targetModelId: 69 },
    }],
  ]);
  const textures = new Map([
    ['ge_head_00.png', {
      contentType: 'image/png',
      bytes: textureBytes,
      filePath: textureFilePath,
    }],
  ]);

  return {
    getManifestResponse() {
      return { body: manifestBody, bytes: manifestBody.length };
    },
    getHostZoneLayout(hostZoneId) {
      return layouts.get(String(hostZoneId)) ?? null;
    },
    getMeshPackage(assetId) {
      return meshes.get(String(assetId)) ?? null;
    },
    getTexture(fileName) {
      return textures.get(String(fileName)) ?? null;
    },
  };
}

function createFailingStore() {
  const fail = () => {
    throw new ActiveInteriorScatterAssetIntegrityError(
      'archive-tampered',
      'simulated archive integrity failure',
    );
  };
  return {
    getManifestResponse: fail,
    getHostZoneLayout: fail,
    getMeshPackage: fail,
    getTexture: fail,
  };
}

async function startApplication(options = {}) {
  const app = createApplication({
    dbPath: ':memory:',
    ...options,
  });
  const address = await app.listen(0, '127.0.0.1');
  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}`,
  };
}

test('RF-W066 静态散布资产 API 提供 manifest、三区布局、模型与贴图', async (t) => {
  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w066-api-'),
  );
  t.after(() => {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  });
  const textureFilePath = path.join(temporaryRoot, 'ge_head_00.png');
  const textureBuffer = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    Buffer.from('rf-w066-stub-texture'),
  ]);
  fs.writeFileSync(textureFilePath, textureBuffer);

  const store = createStubStore({ textureFilePath });
  const { app, baseUrl } = await startApplication({
    activeInteriorScatterAssetStore: store,
  });
  t.after(async () => {
    await app.close();
  });

  const manifestResponse = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/manifest`,
  );
  assert.equal(manifestResponse.status, 200);
  const manifestBuffer = Buffer.from(await manifestResponse.arrayBuffer());
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  assert.equal(manifest.schema, ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA);
  assert.equal(manifest.status, ACTIVE_INTERIOR_SCATTER_STATUS);
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.deepEqual(
    Object.entries(manifest.hostZones).map(([hostZoneId, zone]) => [
      hostZoneId,
      zone.recordCount,
    ]),
    [['199', 41], ['299', 13], ['399', 10]],
  );
  assert.equal(manifest.runtimeBoundaries.openCount, 7);
  assert.equal(manifest.runtimeBoundaries.closedCount, 0);

  const manifestHead = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/manifest`,
    { method: 'HEAD' },
  );
  assert.equal(manifestHead.status, 200);
  assert.equal(
    Number(manifestHead.headers.get('content-length')),
    manifestBuffer.length,
  );
  assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

  for (const [hostZoneId, expectedCount] of [
    ['199', 41],
    ['299', 13],
    ['399', 10],
  ]) {
    const response = await fetch(
      `${baseUrl}/api/active-interior-scatter-assets/layouts/${hostZoneId}.json`,
    );
    assert.equal(response.status, 200);
    const layout = await response.json();
    assert.equal(layout.hostZoneId, Number(hostZoneId));
    assert.equal(layout.records.length, expectedCount);
    assert.equal(layout.attributionPolicy.runtimePlacementApplied, false);
  }
  const missingLayout = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/layouts/120.json`,
  );
  assert.equal(missingLayout.status, 404);
  assert.equal(
    (await missingLayout.json()).error.code,
    'ACTIVE_INTERIOR_SCATTER_LAYOUT_NOT_FOUND',
  );

  const meshResponse = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/meshes/special-el-dg-obj01.json`,
  );
  assert.equal(meshResponse.status, 200);
  assert.equal(
    (await meshResponse.json()).activeInteriorScatter.targetModelId,
    69,
  );
  const missingMesh = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/meshes/not-a-model.json`,
  );
  assert.equal(missingMesh.status, 404);
  assert.equal(
    (await missingMesh.json()).error.code,
    'ACTIVE_INTERIOR_SCATTER_MESH_NOT_FOUND',
  );

  const textureResponse = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/textures/ge_head_00.png`,
  );
  assert.equal(textureResponse.status, 200);
  assert.equal(textureResponse.headers.get('content-type'), 'image/png');
  assert.deepEqual(
    Buffer.from(await textureResponse.arrayBuffer()),
    textureBuffer,
  );
  const textureHead = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/textures/ge_head_00.png`,
    { method: 'HEAD' },
  );
  assert.equal(textureHead.status, 200);
  assert.equal(
    Number(textureHead.headers.get('content-length')),
    textureBuffer.length,
  );
  assert.equal((await textureHead.arrayBuffer()).byteLength, 0);
  const missingTexture = await fetch(
    `${baseUrl}/api/active-interior-scatter-assets/textures/missing.png`,
  );
  assert.equal(missingTexture.status, 404);
  assert.equal(
    (await missingTexture.json()).error.code,
    'ACTIVE_INTERIOR_SCATTER_TEXTURE_NOT_FOUND',
  );
});

test('RF-W066 静态散布归档损坏时四类路由均 503 fail-closed', async (t) => {
  const { app, baseUrl } = await startApplication({
    activeInteriorScatterAssetStore: createFailingStore(),
  });
  t.after(async () => {
    await app.close();
  });

  const routes = [
    '/api/active-interior-scatter-assets/manifest',
    '/api/active-interior-scatter-assets/layouts/199.json',
    '/api/active-interior-scatter-assets/meshes/special-el-dg-obj01.json',
    '/api/active-interior-scatter-assets/textures/ge_head_00.png',
  ];
  for (const route of routes) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.equal(response.status, 503, route);
    assert.equal(
      (await response.json()).error.code,
      'ACTIVE_INTERIOR_SCATTER_ASSET_INTEGRITY_FAILED',
      route,
    );
  }
});
