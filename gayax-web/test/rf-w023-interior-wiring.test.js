import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_CANONICAL_SCENE_IDS,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
  ETC_ZONE_TEXTURE_NAME_PATTERN,
  getEtcZoneSceneIdentity,
  isEtcZoneActiveInteriorId,
  isEtcZoneAliasSceneId,
  isEtcZoneCanonicalSceneId,
  isEtcZoneServerOnlyShadowId,
  resolveEtcZoneSceneAssetId,
} from '../public/etc-zone-identity.js';
import {
  buildCharacterModelRenderData,
  etcZoneSceneModelUrl,
  etcZoneSceneTextureUrl,
  resolveInteriorSceneLogicalZoneId,
  resolveInteriorSceneModelId,
} from '../public/world-renderer.js';
import {
  ETC_ZONE_ASSET_IDS,
  ETC_ZONE_ASSET_PATHS,
  etcZoneAssetSummary,
  getEtcZoneNif,
  getEtcZoneRaw,
  getEtcZoneScene,
  getEtcZoneTexture,
} from '../src/etc-zone-assets.js';
import { createApplication } from '../src/server.js';
import { WORLDS, publicWorld, worldSummary } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-etc-zones.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-etc-zones.manifest.json',
);
const modelsRoot = path.join(
  projectRoot,
  'imports',
  'gayax-etc-zones',
  'models',
);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

test('RF-W023 canonical 身份白名单、别名规则与 420 排除保持确定', () => {
  assert.deepEqual(ETC_ZONE_CANONICAL_SCENE_IDS, [
    '120', '121', '131', '220', '221', '222', '320', '321', '520',
  ]);
  assert.deepEqual(ETC_ZONE_ACTIVE_INTERIOR_IDS, [
    '120', '121', '122', '131', '220', '221', '222', '320', '321', '322', '520',
  ]);
  assert.deepEqual(ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID, {
    122: '222',
    322: '222',
  });
  assert.deepEqual(ETC_ZONE_SERVER_ONLY_SHADOW_IDS, ['420']);
  assert.deepEqual(ETC_ZONE_RAW_NAMES, [
    'v121.raw',
    'v131.raw',
    'v220.raw',
    'v221.raw',
    'v222.raw',
    'v320.raw',
    'v321.raw',
    'v520.raw',
  ]);
  assert.deepEqual(ETC_ZONE_AUXILIARY_NIF_NAMES, ['v220.nif', 'v520.nif']);

  for (const id of ETC_ZONE_CANONICAL_SCENE_IDS) {
    assert.equal(isEtcZoneCanonicalSceneId(id), true);
    assert.equal(isEtcZoneActiveInteriorId(id), true);
    assert.equal(resolveEtcZoneSceneAssetId(id), id);
    assert.equal(getEtcZoneSceneIdentity(id).isAlias, false);
  }
  for (const [logicalId, assetId] of [['122', '222'], ['322', '222']]) {
    assert.equal(isEtcZoneCanonicalSceneId(logicalId), false);
    assert.equal(isEtcZoneActiveInteriorId(logicalId), true);
    assert.equal(isEtcZoneAliasSceneId(logicalId), true);
    assert.equal(resolveEtcZoneSceneAssetId(`z${logicalId}.NIF`), assetId);
    assert.deepEqual({ ...getEtcZoneSceneIdentity(logicalId) }, {
      logicalZoneId: logicalId,
      assetZoneId: assetId,
      isAlias: true,
      aliasRule:
        'client-zone-loader: (zoneId % 100) === 0x16 -> /z222.NIF + /z222.tob + v222.raw',
      sourceEntryName: '/z222.NIF',
    });
  }
  assert.equal(isEtcZoneServerOnlyShadowId('420'), true);
  assert.equal(isEtcZoneActiveInteriorId('420'), false);
  assert.equal(resolveEtcZoneSceneAssetId('420'), null);
  assert.equal(getEtcZoneSceneIdentity('420'), null);
  assert.equal(resolveEtcZoneSceneAssetId('999'), null);

  assert.equal(ETC_ZONE_TEXTURE_NAME_PATTERN.test('z121_38.png'), true);
  assert.equal(ETC_ZONE_TEXTURE_NAME_PATTERN.test('z122_00.png'), false);
  assert.equal(ETC_ZONE_TEXTURE_NAME_PATTERN.test('z420_00.png'), false);
});

test('RF-W023 正式归档仅生成 9 主场景、8 RAW、2 辅助 NIF 且旧四模型字节不变', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  assert.deepEqual(
    metadata.models.map((entry) => entry.id),
    ETC_ZONE_CANONICAL_SCENE_IDS.map((id) => `z${id}`),
  );
  assert.deepEqual(
    fs.readdirSync(modelsRoot).sort(),
    ETC_ZONE_CANONICAL_SCENE_IDS.map((id) => `z${id}.json`).sort(),
  );
  for (const forbiddenId of ['122', '322', '420']) {
    assert.equal(fs.existsSync(path.join(modelsRoot, `z${forbiddenId}.json`)), false);
    assert.equal(getEtcZoneScene(forbiddenId), null);
    assert.equal(getEtcZoneNif(forbiddenId), null);
    assert.equal(
      fs.existsSync(path.join(
        projectRoot,
        'imports',
        'gayax-etc-zones',
        'source',
        'nif',
        `z${forbiddenId}.nif`,
      )),
      false,
    );
  }
  assert.deepEqual(
    metadata.sourceAssets.raw.map((entry) => entry.fileName),
    ETC_ZONE_RAW_NAMES,
  );
  assert.deepEqual(
    metadata.auxiliaryNifs.map((entry) => entry.fileName),
    ETC_ZONE_AUXILIARY_NIF_NAMES,
  );
  assert.deepEqual(manifest.counts, {
    packages: 3,
    sourceEntries: 199,
    zoneNifs: 9,
    auxiliaryNifs: 2,
    archivedNifs: 11,
    archivedRaws: 8,
    referencedSourceTextures: 180,
    originalPngEntries: 173,
    ddsFallbackEntries: 7,
    runtimeTextures: 180,
    ddsDerivedTextures: 7,
    missingOriginalPngs: 7,
    unresolvedTextureRefs: 0,
    zones: 9,
    primitives: 12000,
    vertices: 1048758,
    triangles: 727206,
    sourceShapes: 37787,
    skippedShapes: 25787,
    uvControllers: 415,
  });
  assert.equal(metadata.textures.length, 180);
  assert.equal(
    metadata.textures.every((texture) => (
      ETC_ZONE_TEXTURE_NAME_PATTERN.test(texture.fileName)
    )),
    true,
  );
  assert.equal(getEtcZoneRaw('v120.raw'), null);
  assert.equal(getEtcZoneRaw('v420.raw'), null);
  assert.equal(getEtcZoneRaw('v121s.raw'), null);
  assert.equal(getEtcZoneTexture('z122_00.png'), null);
  assert.equal(getEtcZoneTexture('z420_00.png'), null);
  assert.equal(getEtcZoneRaw('v221.raw').bytes, 3281922);
  assert.equal(getEtcZoneRaw('v321.raw').bytes, 3281922);

  const expectedOldHashes = {
    120: '25a36ec5a279691afeb8020df4e642926bc51f04f983e9b06a5934845589d0e2',
    220: '60184a68541a186bec6ec25d459c28db551bdc93db153f39a9b2015d27dc6654',
    320: '8a61545e639446f61ebeaea1f3615d6d3ccda910a823d12b74aabae744979f2d',
    520: '7f905ac0b57294eb0a18ef0844a6787c8e29862b424b1d95882ee74354289f87',
  };
  for (const [zoneId, expectedHash] of Object.entries(expectedOldHashes)) {
    assert.equal(
      sha256(fs.readFileSync(path.join(modelsRoot, `z${zoneId}.json`))),
      expectedHash,
    );
    assert.equal(
      metadata.models.find((entry) => entry.zoneId === zoneId).sha256,
      expectedHash,
    );
  }
  assert.deepEqual(ETC_ZONE_ASSET_IDS, ETC_ZONE_CANONICAL_SCENE_IDS);
  assert.equal(ETC_ZONE_ASSET_PATHS.metadata, metadataPath);
});

test('RF-W023 11 个活动内部世界全部接线，别名共享 z222 且 420 不进入 WORLDS', () => {
  const scenes = [...WORLDS.values()]
    .filter((world) => world.interiorScene)
    .map((world) => world.id)
    .sort();
  assert.deepEqual(scenes, [...ETC_ZONE_ACTIVE_INTERIOR_IDS].sort());
  assert.deepEqual(
    [...WORLDS.values()]
      .filter((world) => !world.interiorScene)
      .map((world) => world.id)
      .sort(),
    ['199', '299', '399', '410', '499', '599'],
  );
  assert.equal(WORLDS.has('420'), false);

  for (const zoneId of ETC_ZONE_ACTIVE_INTERIOR_IDS) {
    const world = WORLDS.get(zoneId);
    const payload = publicWorld(world);
    const summary = worldSummary(world);
    const identity = getEtcZoneSceneIdentity(zoneId);
    assert.ok(payload.interiorScene);
    assert.equal(payload.interiorScene.logicalZoneId, zoneId);
    assert.equal(payload.interiorScene.assetZoneId, identity.assetZoneId);
    assert.equal(payload.interiorScene.modelId, `z${identity.assetZoneId}`);
    assert.equal(
      payload.interiorScene.modelUrl,
      `/api/etc-zone-assets/zones/z${identity.assetZoneId}.json`,
    );
    assert.equal(summary.interiorScene.logicalZoneId, zoneId);
    assert.equal(summary.interiorScene.assetZoneId, identity.assetZoneId);
    assert.equal(summary.interiorScene.modelId, `z${identity.assetZoneId}`);
    assert.equal(payload.interiorScene.textureFiles.every(
      (fileName) => ETC_ZONE_TEXTURE_NAME_PATTERN.test(fileName),
    ), true);
  }

  for (const aliasZoneId of ['122', '322']) {
    const aliasScene = WORLDS.get(aliasZoneId).interiorScene;
    const sharedScene = WORLDS.get('222').interiorScene;
    assert.equal(aliasScene.id, `z${aliasZoneId}`);
    assert.equal(aliasScene.modelId, 'z222');
    assert.equal(aliasScene.sourceEntryName, '/z222.NIF');
    assert.equal(aliasScene.aliasIdentity.isAlias, true);
    assert.equal(aliasScene.aliasProvenance.logicalZoneId, aliasZoneId);
    assert.equal(aliasScene.aliasProvenance.assetZoneId, '222');
    assert.deepEqual(aliasScene.transform.matrix, sharedScene.transform.matrix);
    assert.deepEqual(aliasScene.mappedBounds, sharedScene.mappedBounds);
    assert.equal(aliasScene.evidence.tobAlignment.status, 'no-known-layout-samples');
  }
});

test('RF-W023 API 与渲染 URL 只暴露 canonical 资产，别名与 420 返回 404', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifest = await (await fetch(
      `${baseUrl}/api/etc-zone-assets/manifest`,
    )).json();
    assert.deepEqual(manifest.identity.canonicalSceneIds, [
      '120', '121', '131', '220', '221', '222', '320', '321', '520',
    ]);
    assert.deepEqual(manifest.identity.activeInteriorIds, [
      '120', '121', '122', '131', '220', '221', '222', '320', '321', '322', '520',
    ]);
    assert.deepEqual(manifest.identity.aliasSceneIds, { 122: '222', 322: '222' });
    assert.deepEqual(manifest.identity.serverOnlyShadowIds, ['420']);
    assert.equal(manifest.zones.length, 9);
    assert.equal(manifest.textures.length, 180);
    assert.equal(
      etcZoneAssetSummary().identity.activeInteriorIds.length,
      11,
    );

    for (const zoneId of ETC_ZONE_CANONICAL_SCENE_IDS) {
      const response = await fetch(
        `${baseUrl}/api/etc-zone-assets/zones/z${zoneId}.json`,
        { method: 'HEAD' },
      );
      assert.equal(response.status, 200, zoneId);
    }
    for (const forbidden of ['122', '322', '420']) {
      for (const suffix of [
        `/zones/z${forbidden}.json`,
        `/nifs/z${forbidden}.nif`,
      ]) {
        const response = await fetch(
          `${baseUrl}/api/etc-zone-assets${suffix}`,
          { method: 'HEAD' },
        );
        assert.equal(response.status, 404, suffix);
      }
    }
    for (const forbidden of [
      '/api/etc-zone-assets/textures/z122_00.png',
      '/api/etc-zone-assets/textures/z322_00.png',
      '/api/etc-zone-assets/textures/z420_00.png',
      '/api/etc-zone-assets/raw/v120.raw',
      '/api/etc-zone-assets/raw/v420.raw',
      '/api/etc-zone-assets/raw/v121s.raw',
    ]) {
      const response = await fetch(`${baseUrl}${forbidden}`);
      assert.equal(response.status, 404, forbidden);
    }
  } finally {
    await app.close();
  }

  assert.equal(
    etcZoneSceneModelUrl('122'),
    '/api/etc-zone-assets/zones/z222.json',
  );
  assert.equal(
    etcZoneSceneTextureUrl('z131_00.png'),
    '/api/etc-zone-assets/textures/z131_00.png',
  );
  assert.throws(() => etcZoneSceneModelUrl('420'), /无效/);
  assert.equal(resolveInteriorSceneModelId({ zoneId: '322' }), '222');
  assert.equal(resolveInteriorSceneLogicalZoneId({ zoneId: '322' }), '322');
});

test('RF-W023 超过 65535 顶点的材质组按 Uint16 上限确定性拆批', () => {
  const vertexCount = 40000;
  const geometry = {
    positions: new Float32Array(vertexCount * 3),
    normals: new Float32Array(vertexCount * 3),
    uvs: new Float32Array(vertexCount * 2),
    indices: Uint16Array.from([0, 1, 2]),
  };
  const texture = {
    id: 'ztest_00',
    kind: 'etc-zone',
    fileName: 'ztest_00.png',
    width: 16,
    height: 16,
  };
  const buildPrimitive = (id) => ({
    id,
    group: 'ztest_00',
    name: id,
    textureId: texture.id,
    texture,
    material: { doubleSided: false, clampMode: 3, filterMode: 2 },
    alpha: { blend: false },
    geometry,
  });
  const renderData = buildCharacterModelRenderData({
    id: 'ztest',
    category: 'etc-zone',
    presets: [],
    lods: [{
      index: 0,
      primitives: [buildPrimitive('p0'), buildPrimitive('p1')],
    }],
    textures: [texture],
  }, { includeAllPrimitives: true });

  assert.equal(renderData.primitiveCount, 2);
  assert.equal(renderData.vertexCount, vertexCount * 2);
  assert.equal(renderData.triangleCount, 2);
  assert.equal(renderData.batches.length, 2);
  assert.deepEqual(
    renderData.batches.map((batch) => ({
      vertices: batch.vertexCount,
      primitives: batch.primitiveCount,
      indices: batch.indexCount,
    })),
    [
      { vertices: vertexCount, primitives: 1, indices: 3 },
      { vertices: vertexCount, primitives: 1, indices: 3 },
    ],
  );
  assert.equal(
    renderData.batches.every((batch) => batch.vertexCount <= 65535),
    true,
  );
});
