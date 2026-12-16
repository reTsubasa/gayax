import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';

test('外观资源 API 按白名单提供清单、真实装备 NIF 与 PNG', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(
      `${baseUrl}/api/appearance-assets/manifest`,
    );
    assert.equal(manifestResponse.status, 200);
    assert.match(
      manifestResponse.headers.get('content-type'),
      /application\/json/,
    );
    const manifest = await manifestResponse.json();
    assert.equal(manifest.status, 'ready');
    assert.ok(manifest.summary.itemNifs >= 14);
    assert.ok(manifest.summary.textures >= 26);
    assert.deepEqual(manifest.summary.missingReferences.lookcodeItemModels, []);
    assert.deepEqual(manifest.summary.missingReferences.lookcodeTextures, []);
    assert.deepEqual(
      manifest.summary.missingReferences.defaultEquipmentItemModels,
      [],
    );
    assert.deepEqual(
      manifest.summary.missingReferences.defaultEquipmentTextures,
      [],
    );
    assert.deepEqual(manifest.summary.missingReferences.allItemsItemModels, []);
    assert.deepEqual(manifest.summary.missingReferences.allItemsTextures, [121, 126]);
    assert.ok(manifest.referenceSets.lookcode);
    assert.ok(manifest.referenceSets.defaultEquipment);
    assert.ok(Array.isArray(manifest.nifs));
    assert.ok(Array.isArray(manifest.textures));
    assert.equal(manifest.protocol.wordSlots, 32);
    assert.equal(manifest.protocol.clientSlots, 22);
    assert.equal(manifest.protocol.primitivePresetCount, 26);
    assert.equal(manifest.protocol.baseLookcodePresets.recordCount, 73);
    assert.equal(manifest.protocol.baseLookcodePresets.blockCount, 19);
    assert.equal(manifest.protocol.baseLookcodePresets.runtimeApplied, false);
    assert.equal(
      manifest.protocol.webIntegration.unresolved[0].code,
      'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
    );

    const textureResponse = await fetch(
      `${baseUrl}/api/appearance-assets/textures/0004.png`,
    );
    assert.equal(textureResponse.status, 200);
    assert.equal(textureResponse.headers.get('content-type'), 'image/png');
    const textureBytes = Buffer.from(await textureResponse.arrayBuffer());
    assert.deepEqual(
      [...textureBytes.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );
    assert.ok(textureBytes.length > 1_000);

    const textureHead = await fetch(
      `${baseUrl}/api/appearance-assets/textures/0004.png`,
      { method: 'HEAD' },
    );
    assert.equal(textureHead.status, 200);
    assert.equal(
      Number(textureHead.headers.get('content-length')),
      textureBytes.length,
    );

    const nifResponse = await fetch(
      `${baseUrl}/api/appearance-assets/nifs/0116.nif`,
    );
    assert.equal(nifResponse.status, 200);
    assert.equal(
      nifResponse.headers.get('content-type'),
      'application/octet-stream',
    );
    const nifBytes = Buffer.from(await nifResponse.arrayBuffer());
    assert.ok(nifBytes.length > 1_000);
    assert.equal(nifBytes.subarray(0, 22).toString('ascii'), 'NetImmerse File Format');

    const missing = await fetch(
      `${baseUrl}/api/appearance-assets/textures/0000.png`,
    );
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'APPEARANCE_TEXTURE_NOT_FOUND');

    const traversal = await fetch(
      `${baseUrl}/api/appearance-assets/textures/..%2F..%2Fgayax-content.png`,
    );
    assert.equal(traversal.status, 404);
  } finally {
    await app.close();
  }
});
