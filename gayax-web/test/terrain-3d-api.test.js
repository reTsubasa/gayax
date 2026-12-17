import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';
import {
  TERRAIN_PATCH_BYTES,
  decodeTerrainPatch,
} from '../public/terrain-patch-codec.js';
import {
  buildTerrainPatch,
} from '../src/terrain-patches.js';
import { getTerrain } from '../src/terrain.js';

async function jsonRequest(baseUrl, path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: response.status,
    data: await response.json(),
  };
}

test('认证地形切片 API 返回真实 G3TP 二进制并拒绝越界与缺失地形', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const unauthorized = await fetch(
      `${baseUrl}/api/worlds/410/terrain/patches/0/0`,
    );
    assert.equal(unauthorized.status, 401);

    const registration = await jsonRequest(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'terrain3d_tester',
        displayName: '三D地形测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;

    const patchResponse = await fetch(
      `${baseUrl}/api/worlds/410/terrain/patches/1/2`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    assert.equal(patchResponse.status, 200);
    assert.equal(patchResponse.headers.get('content-type'), 'application/octet-stream');
    assert.equal(patchResponse.headers.get('x-gayax-terrain-format'), 'g3tp-v1');
    assert.equal(
      Number(patchResponse.headers.get('x-gayax-patch-world-size-x')),
      500,
    );
    const bytes = new Uint8Array(await patchResponse.arrayBuffer());
    assert.equal(bytes.byteLength, TERRAIN_PATCH_BYTES);
    const decoded = decodeTerrainPatch(bytes);
    assert.equal(decoded.tileX, 1);
    assert.equal(decoded.tileY, 2);
    const expected = buildTerrainPatch(getTerrain('410'), 1, 2).buffer;
    assert.deepEqual(Buffer.from(bytes), expected);

    const headResponse = await fetch(
      `${baseUrl}/api/worlds/410/terrain/patches/1/2`,
      {
        method: 'HEAD',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    assert.equal(headResponse.status, 200);
    assert.equal(Number(headResponse.headers.get('content-length')), TERRAIN_PATCH_BYTES);
    assert.equal((await headResponse.arrayBuffer()).byteLength, 0);

    const outOfRange = await jsonRequest(
      baseUrl,
      '/api/worlds/410/terrain/patches/10/0',
      { token },
    );
    assert.equal(outOfRange.status, 404);
    assert.equal(outOfRange.data.error.code, 'TERRAIN_PATCH_OUT_OF_RANGE');
    assert.doesNotMatch(
      outOfRange.data.error.message,
      /服务器|地形切片/,
    );

    const missingTerrain = await jsonRequest(
      baseUrl,
      '/api/worlds/120/terrain/patches/0/0',
      { token },
    );
    assert.equal(missingTerrain.status, 404);
    assert.equal(missingTerrain.data.error.code, 'TERRAIN_MISSING');

    const unknownWorld = await jsonRequest(
      baseUrl,
      '/api/worlds/999/terrain/patches/0/0',
      { token },
    );
    assert.equal(unknownWorld.status, 404);
    assert.equal(unknownWorld.data.error.code, 'WORLD_NOT_FOUND');
    assert.doesNotMatch(
      unknownWorld.data.error.message,
      /服务器|地形切片/,
    );
  } finally {
    await app.close();
  }
});
