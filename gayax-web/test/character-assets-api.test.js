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

test('角色资源清单与默认模型接口返回真实原版包', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(`${baseUrl}/api/character-assets/manifest`);
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(manifestResponse.headers.get('cache-control'), 'public, max-age=300');
    const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    assert.equal(manifest.source, 'client-grs-character-resources');
    assert.equal(manifest.summary.models, 106);
    assert.equal(manifest.summary.characters, 95);
    assert.equal(manifest.summary.playerCharacters, 11);
    assert.equal(manifest.summary.mobCharacters, 84);
    assert.equal(manifest.summary.primitives, 1213);
    assert.equal(manifest.summary.convertedTriangles, 273947);
    assert.equal(manifest.summary.textureFiles, 158);
    assert.deepEqual(manifest.summary.missingBaseTextures, []);
    assert.match(manifest.evidence.staticPoseBoundary, /绑定姿态/);
    assert.equal(manifest.models.length, 106);
    assert.equal(manifest.textures.length, 158);
    assert.deepEqual(manifest.faces.summary, {
      models: 11,
      textures: 39,
      pngEntries: 38,
      derivedFromDds: 1,
      ddsFallbackTextures: [
        {
          id: '0546',
          reason: 'png-entry-fully-transparent',
          transparentPng: '/0546.png',
          sourceDds: '/0546.dds',
          output: 'imports/gayax-character-assets/faces/0546.png',
        },
      ],
    });
    assert.equal(manifest.faces.models.length, 11);
    assert.equal(manifest.faces.textures.length, 39);

    const manifestHead = await fetch(`${baseUrl}/api/character-assets/manifest`, {
      method: 'HEAD',
    });
    assert.equal(manifestHead.status, 200);
    assert.equal(Number(manifestHead.headers.get('content-length')), manifestBytes.length);
    assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

    const playerDefaultResponse = await fetch(
      `${baseUrl}/api/character-assets/models/p0001.json`,
    );
    assert.equal(playerDefaultResponse.status, 200);
    assert.equal(
      playerDefaultResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(playerDefaultResponse.headers.get('cache-control'), 'public, max-age=3600');
    const playerDefaultBytes = Buffer.from(await playerDefaultResponse.arrayBuffer());
    const playerDefault = JSON.parse(playerDefaultBytes.toString('utf8'));
    assert.equal(playerDefault.schema, 1);
    assert.equal(playerDefault.format, 'gayax-static-mesh-v1');
    assert.equal(playerDefault.id, 'p0001');
    assert.equal(playerDefault.assetId, 'p0001-hq');
    assert.equal(playerDefault.variant, 'hq');
    assert.equal(playerDefault.defaultPreset, 'hq');
    assert.deepEqual(playerDefault.presets[0].visibleGroups, [
      'Hair01',
      'Ears',
      'Robebody',
      'Longskirt',
      'Boots',
      'Head',
      'Gloves01',
      'Mantle',
    ]);
    assert.equal(playerDefault.lods.length, 2);
    assert.ok(playerDefault.lods[0].primitives.length > playerDefault.presets[0].visibleGroups.length);
    assert.equal(playerDefault.textures[0].url, '/api/character-assets/textures/p0001_00.png');

    const playerHqResponse = await fetch(
      `${baseUrl}/api/character-assets/models/p0001-hq.json`,
    );
    assert.equal(playerHqResponse.status, 200);
    const playerHqBytes = Buffer.from(await playerHqResponse.arrayBuffer());
    assert.deepEqual(playerHqBytes, playerDefaultBytes);

    const mobResponse = await fetch(`${baseUrl}/api/character-assets/models/m1001.json`);
    assert.equal(mobResponse.status, 200);
    const mob = await mobResponse.json();
    assert.equal(mob.schema, 1);
    assert.equal(mob.format, 'gayax-static-mesh-v1');
    assert.equal(mob.id, 'm1001');
    assert.equal(mob.assetId, 'm1001');
    assert.equal(mob.category, 'mob');
    assert.equal(mob.lods[0].primitives.length, 1);
    assert.equal(mob.materials[0].textureId, 'm1001_00');
    assert.equal(mob.textures[0].fileName, 'm1001_00.png');

    const emptyMobResponse = await fetch(`${baseUrl}/api/character-assets/models/m1100.json`);
    assert.equal(emptyMobResponse.status, 200);
    const emptyMob = await emptyMobResponse.json();
    assert.equal(emptyMob.summary.primitiveCount, 0);
    assert.ok(emptyMob.limitations.length > 0);

    const animationResponse = await fetch(
      `${baseUrl}/api/character-assets/animations/p0001.json`,
    );
    assert.equal(animationResponse.status, 200);
    assert.equal(
      animationResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      animationResponse.headers.get('cache-control'),
      'public, max-age=3600',
    );
    const animationBytes = Buffer.from(await animationResponse.arrayBuffer());
    const animation = JSON.parse(animationBytes.toString('utf8'));
    assert.equal(animation.characterId, 'p0001');
    assert.equal(animation.quaternionOrder, 'wxyz');
    assert.deepEqual(Object.keys(animation.actions), [
      'idle',
      'move',
      'walk',
      'jump',
      'jump_idle',
      'attack',
      'cast',
      'hit',
      'death',
    ]);
    const animationHead = await fetch(
      `${baseUrl}/api/character-assets/animations/p0001.json`,
      { method: 'HEAD' },
    );
    assert.equal(animationHead.status, 200);
    assert.equal(
      Number(animationHead.headers.get('content-length')),
      animationBytes.length,
    );
    assert.equal((await animationHead.arrayBuffer()).byteLength, 0);
  } finally {
    await app.close();
  }
});

test('角色资源 PNG 接口返回原版纹理与 DDS 派生贴图', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const textureName of ['p0001_00.png', 'm1001_00.png', 'm1099_02.png']) {
      const response = await fetch(
        `${baseUrl}/api/character-assets/textures/${textureName}`,
      );
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), 'image/png');
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), bytes.length);
      assert.deepEqual(
        [...bytes.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );

      const head = await fetch(
        `${baseUrl}/api/character-assets/textures/${textureName}`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(head.headers.get('content-type'), 'image/png');
      assert.equal(Number(head.headers.get('content-length')), bytes.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }
    for (const faceName of ['0256.png', '0546.png']) {
      const response = await fetch(
        `${baseUrl}/api/character-assets/faces/${faceName}`,
      );
      assert.equal(response.status, 200, faceName);
      assert.equal(response.headers.get('content-type'), 'image/png');
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), bytes.length);
      assert.deepEqual(
        [...bytes.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );
      if (faceName === '0546.png') {
        assert.equal(bytes.length, 17258);
      }

      const head = await fetch(
        `${baseUrl}/api/character-assets/faces/${faceName}`,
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

test('角色资源接口拒绝不存在资源与路径穿越请求', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const route of [
      '/api/character-assets/models/p9999.json',
      '/api/character-assets/models/m9999.json',
      '/api/character-assets/models/p0001-zz.json',
      '/api/character-assets/textures/p9999_00.png',
      '/api/character-assets/textures/p0001_00.webp',
      '/api/character-assets/faces/9999.png',
      '/api/character-assets/faces/0256.webp',
      '/api/character-assets/animations/p9999.json',
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 404, route);
      const payload = await response.json();
      assert.equal(payload.error.code === 'NOT_FOUND' || payload.error.code.endsWith('_NOT_FOUND'), true);
      if (route.startsWith('/api/character-assets/animations/')) {
        assert.equal(payload.error.code, 'CHARACTER_ANIMATION_NOT_FOUND');
      }
      if (/^\/api\/character-assets\/faces\/\d{4}\.png$/.test(route)) {
        assert.equal(payload.error.code, 'CHARACTER_FACE_TEXTURE_NOT_FOUND');
      }
    }

    for (const rawPath of [
      '/api/character-assets/models/../package.json',
      '/api/character-assets/models/..%2F..%2Fpackage.json',
      '/api/character-assets/models/%2e%2e%2fpackage.json',
      '/api/character-assets/textures/..%2F..%2Fgayax-character-assets.json',
      '/api/character-assets/textures/%2e%2e%5cpackage.json',
      '/api/character-assets/faces/..%2F..%2Fgayax-character-assets.json',
      '/api/character-assets/faces/%2e%2e%5cpackage.json',
      '/api/character-assets/faces/0256.png%00',
      '/api/character-assets/models/p0001.json%00',
      '/api/character-assets/animations/../package.json',
      '/api/character-assets/animations/..%2F..%2Fpackage.json',
      '/api/character-assets/animations/%2e%2e%5cpackage.json',
      '/api/character-assets/animations/p0001.json%00',
    ]) {
      const response = await rawRequest(baseUrl, rawPath);
      assert.equal(response.status, 404, rawPath);
    }

    const malformedPath = await rawRequest(
      baseUrl,
      '/api/character-assets/models/%E0%A4%A.json',
    );
    assert.equal(malformedPath.status, 404);
  } finally {
    await app.close();
  }
});
