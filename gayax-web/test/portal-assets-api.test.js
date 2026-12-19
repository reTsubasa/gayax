import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';

import { createApplication } from '../src/server.js';

function rawRequest(baseUrl, rawPath, method = 'GET') {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: rawPath,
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

test('传送门资源清单与模型接口返回原版 noconvert 静态模型', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(`${baseUrl}/api/portal-assets/manifest`);
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(manifestResponse.headers.get('cache-control'), 'public, max-age=300');
    const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    assert.equal(manifest.source, 'client-grs-portal-resources');
    assert.equal(manifest.summary.models, 3);
    assert.equal(manifest.summary.textures, 5);
    assert.equal(manifest.summary.primitives, 4);
    assert.equal(manifest.summary.vertexCount, 991);
    assert.equal(manifest.summary.triangleCount, 1210);
    assert.equal(manifest.evidence.selection.source, 'web-replica-temporary');
    assert.equal(manifest.models.length, 3);
    assert.equal(manifest.textures.length, 5);

    const manifestHead = await fetch(`${baseUrl}/api/portal-assets/manifest`, {
      method: 'HEAD',
    });
    assert.equal(manifestHead.status, 200);
    assert.equal(Number(manifestHead.headers.get('content-length')), manifestBytes.length);
    assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

    for (const [id, expected] of [
      ['es_portal', { vertices: 494, triangles: 428, textures: 2, blend: 'es_portal_00.png' }],
      ['ge_portal', { vertices: 497, triangles: 782, textures: 2, blend: 'ge_portal_00.png' }],
    ]) {
      const response = await fetch(
        `${baseUrl}/api/portal-assets/meshes/${id}.json`,
      );
      assert.equal(response.status, 200, id);
      assert.equal(
        response.headers.get('content-type'),
        'application/json; charset=utf-8',
      );
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), bytes.length);
      const model = JSON.parse(bytes.toString('utf8'));
      assert.equal(model.schema, 1);
      assert.equal(model.format, 'gayax-static-mesh-v1');
      assert.equal(model.id, id);
      assert.equal(model.assetId, id);
      assert.equal(model.category, 'portal');
      assert.equal(model.meshSource, 'client-noconvert-static-model');
      assert.equal(model.placementSource, 'web-replica-temporary');
      assert.equal(model.originalJoinStatus, 'not-evidenced');
      assert.equal(model.dynamicAnimationStatus, 'unresolved');
      assert.equal(model.animationStatus, 'static-only');
      assert.equal(model.summary.vertexCount, expected.vertices);
      assert.equal(model.summary.triangleCount, expected.triangles);
      assert.equal(model.textures.length, expected.textures);
      assert.ok(model.textures.some((texture) => texture.fileName === expected.blend));
      assert.equal(
        model.textures.every((texture) => (
          texture.url.startsWith('/api/portal-assets/textures/')
        )),
        true,
      );

      const head = await fetch(
        `${baseUrl}/api/portal-assets/meshes/${id}.json`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(Number(head.headers.get('content-length')), bytes.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }

    const portal1Response = await fetch(
      `${baseUrl}/api/portal-assets/meshes/portal_1.json`,
    );
    assert.equal(portal1Response.status, 200);
    assert.equal(
      portal1Response.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      portal1Response.headers.get('cache-control'),
      'public, max-age=3600',
    );
    const portal1Bytes = Buffer.from(await portal1Response.arrayBuffer());
    assert.equal(
      Number(portal1Response.headers.get('content-length')),
      portal1Bytes.length,
    );
    const portal1 = JSON.parse(portal1Bytes.toString('utf8'));
    assert.equal(portal1.id, 'portal_1');
    assert.equal(portal1.metadataOnly, true);
    assert.equal(portal1.runtimeStatus, 'blocked-metadata-only');
    assert.equal(portal1.summary.primitiveCount, 0);
    assert.equal(portal1.summary.triangleCount, 0);
    assert.equal(portal1.summary.vertexCount, 0);
    assert.deepEqual(
      portal1.directGateBindings.map((binding) => binding.gateCode),
      ['G09', 'G15', 'G19', 'G24'],
    );

    const portal1Head = await fetch(
      `${baseUrl}/api/portal-assets/meshes/portal_1.json`,
      { method: 'HEAD' },
    );
    assert.equal(portal1Head.status, 200);
    assert.equal(
      Number(portal1Head.headers.get('content-length')),
      portal1Bytes.length,
    );
    assert.equal((await portal1Head.arrayBuffer()).byteLength, 0);
  } finally {
    await app.close();
  }
});

test('传送门纹理接口返回五张原版 PNG 并支持 HEAD', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const textureName of [
      'es_portal_00.png',
      'es_portal_01.png',
      'ge_portal_00.png',
      'ge_portal_01.png',
      'portal_1_00.png',
    ]) {
      const response = await fetch(
        `${baseUrl}/api/portal-assets/textures/${textureName}`,
      );
      assert.equal(response.status, 200, textureName);
      assert.equal(response.headers.get('content-type'), 'image/png');
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), bytes.length);
      assert.deepEqual(
        [...bytes.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );

      const head = await fetch(
        `${baseUrl}/api/portal-assets/textures/${textureName}`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(head.headers.get('content-type'), 'image/png');
      assert.equal(Number(head.headers.get('content-length')), bytes.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }
  } finally {
    await app.close();
  }
});

test('传送门资源接口拒绝未知资源、非白名单后缀与路径穿越', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const route of [
      '/api/portal-assets/meshes/el_portal.json',
      '/api/portal-assets/meshes/es_portal.json.bak',
      '/api/portal-assets/meshes/portal_1.json.bak',
      '/api/portal-assets/textures/el_portal_00.png',
      '/api/portal-assets/textures/ge_fire02_00.png',
      '/api/portal-assets/textures/es_portal_02.png',
      '/api/portal-assets/textures/portal_1_01.png',
      '/api/portal-assets/textures/es_portal_00.dds',
      '/api/portal-assets/textures/portal_1_00.dds',
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 404, route);
      const payload = await response.json();
      assert.equal(payload.error.code === 'NOT_FOUND', true, route);
    }

    for (const rawPath of [
      '/api/portal-assets/meshes/../package.json',
      '/api/portal-assets/meshes/..%2F..%2Fpackage.json',
      '/api/portal-assets/meshes/%2e%2e%2fpackage.json',
      '/api/portal-assets/meshes/es_portal.json%00',
      '/api/portal-assets/textures/..%2F..%2Fgayax-portal-assets.json',
      '/api/portal-assets/textures/%2e%2e%5cpackage.json',
      '/api/portal-assets/textures/es_portal_00.png%00',
      '/api/portal-assets/manifest/../package.json',
    ]) {
      const response = await rawRequest(baseUrl, rawPath);
      assert.equal(response.status, 404, rawPath);
      assert.ok(response.body.length > 0, rawPath);
    }
  } finally {
    await app.close();
  }
});
