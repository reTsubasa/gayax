import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import test from 'node:test';

import { createApplication } from '../src/server.js';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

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

test('UI 图标清单接口返回原版 uidata 证据并支持 HEAD', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const response = await fetch(`${baseUrl}/api/ui-icons/manifest`);
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(response.headers.get('cache-control'), 'public, max-age=300');
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(Number(response.headers.get('content-length')), bytes.length);
    const manifest = JSON.parse(bytes.toString('utf8'));
    assert.equal(manifest.schema, 1);
    assert.equal(manifest.status, 'ready');
    assert.equal(manifest.source, 'client-grs-ui-icon-atlases');
    assert.equal(manifest.encoding.format, '0x00GGSSRC');
    assert.equal(manifest.encoding.noIconCodes.includes('0x10000'), true);
    assert.equal(manifest.summary.groups, 4);
    assert.equal(manifest.summary.atlases, 13);
    assert.equal(manifest.summary.cells, 1300);
    assert.equal(manifest.sourceArchive.bytes, 15916169);
    assert.equal(
      manifest.sourceArchive.sha256,
      'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
    );
    assert.equal(
      manifest.atlases.every((atlas) => (
        atlas.url === `/api/ui-icons/atlases/${atlas.fileName}`
      )),
      true,
    );

    const head = await fetch(`${baseUrl}/api/ui-icons/manifest`, {
      method: 'HEAD',
    });
    assert.equal(head.status, 200);
    assert.equal(Number(head.headers.get('content-length')), bytes.length);
    assert.equal((await head.arrayBuffer()).byteLength, 0);
  } finally {
    await app.close();
  }
});

test('UI 图标图集接口按白名单返回原始 PNG 且大小写不敏感', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(`${baseUrl}/api/ui-icons/manifest`);
    const manifest = await manifestResponse.json();
    for (const atlas of manifest.atlases) {
      const response = await fetch(`${baseUrl}${atlas.url}`);
      assert.equal(response.status, 200, atlas.fileName);
      assert.equal(response.headers.get('content-type'), 'image/png');
      assert.equal(
        response.headers.get('cache-control'),
        'public, max-age=3600',
      );
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), bytes.length);
      assert.equal(bytes.length, atlas.bytes, atlas.fileName);
      assert.equal(sha256(bytes), atlas.sha256, atlas.fileName);
      assert.deepEqual(
        [...bytes.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );
    }

    const alias = await fetch(
      `${baseUrl}/api/ui-icons/atlases/wepon02.png`,
    );
    assert.equal(alias.status, 200);
    const aliasBytes = Buffer.from(await alias.arrayBuffer());
    assert.equal(
      sha256(aliasBytes),
      manifest.atlases.find((entry) => entry.fileName === 'wepon02.PNG').sha256,
    );

    const head = await fetch(
      `${baseUrl}/api/ui-icons/atlases/wepon01.png`,
      { method: 'HEAD' },
    );
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('content-type'), 'image/png');
    assert.equal(
      Number(head.headers.get('content-length')),
      manifest.atlases.find((entry) => entry.fileName === 'wepon01.png').bytes,
    );
    assert.equal((await head.arrayBuffer()).byteLength, 0);
  } finally {
    await app.close();
  }
});

test('UI 图标接口拒绝未知图集、非白名单后缀与路径穿越', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const route of [
      '/api/ui-icons/atlases/spell05.png',
      '/api/ui-icons/atlases/armor04.png',
      '/api/ui-icons/atlases/wepon03.png',
      '/api/ui-icons/atlases/items02.png',
      '/api/ui-icons/atlases/spells01.png',
      '/api/ui-icons/atlases/item01.png.bak',
      '/api/ui-icons/atlases/item01.dds',
      '/api/ui-icons/atlases/not-an-atlas.png',
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 404, route);
      const payload = await response.json();
      assert.equal(
        payload.error.code === 'UI_ICON_ATLAS_NOT_FOUND'
          || payload.error.code === 'NOT_FOUND',
        true,
        route,
      );
    }

    for (const rawPath of [
      '/api/ui-icons/atlases/../package.json',
      '/api/ui-icons/atlases/..%2Fpackage.json',
      '/api/ui-icons/atlases/%2e%2e%2fpackage.json',
      '/api/ui-icons/atlases/..%5cpackage.json',
      '/api/ui-icons/atlases/item01.png%00',
      '/api/ui-icons/manifest/../package.json',
    ]) {
      const response = await rawRequest(baseUrl, rawPath);
      assert.equal(response.status, 404, rawPath);
      assert.ok(response.body.length > 0, rawPath);
    }
  } finally {
    await app.close();
  }
});
