import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  WATER_RUNTIME_SCHEMA,
  buildWaterRuntimeDiagnostics,
  buildWaterRuntimeRenderData,
  createWaterRuntimeEntryGpu,
  deleteWaterRuntimeEntryGpu,
  drawWaterRuntimeGpu,
  isWaterRuntimeAssetUrlAllowed,
  loadWaterRuntimeZoneAssets,
  resolveWaterRuntimeZonePlan,
} from '../public/world-renderer.js';
import { createApplication } from '../src/server.js';
import { WORLDS, publicWorld } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const waterRoot = path.join(projectRoot, 'imports', 'gayax-water-assets');
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function readScene(nifId) {
  return JSON.parse(
    fs.readFileSync(
      path.join(waterRoot, 'scenes', `${nifId}.json`),
      'utf8',
    ),
  );
}

function readNif(nifId) {
  return fs.readFileSync(
    path.join(waterRoot, 'source', 'nif', `${nifId}.nif`),
  );
}

function worldFor(zoneId) {
  return publicWorld(WORLDS.get(String(zoneId)));
}

test('RF-W031 raw w100/w300 geometry matches canonical local placement and material contract', () => {
  for (const fixture of [
    {
      nifId: 'w100',
      zoneId: '199',
      texture: 'w100_00.png',
      shapeCount: 2,
      vertexCount: 289,
      triangleCount: 454,
      min: [-3450 + 10000, -21.53511962890625, 45000 - 30000],
      max: [-2649.99921875 + 10000, -18.07325439453125, 46400 - 30000],
    },
    {
      nifId: 'w300',
      zoneId: '399',
      texture: 'w300_00.png',
      shapeCount: 2,
      vertexCount: 1538,
      triangleCount: 2664,
      min: [25400 - 25000, 234.8433349609375, 25000 - 20000],
      max: [30000 - 25000, 234.8433349609375, 29700 - 20000],
    },
  ]) {
    const world = worldFor(fixture.zoneId);
    const renderData = buildWaterRuntimeRenderData({
      scene: readScene(fixture.nifId),
      nifBuffer: readNif(fixture.nifId),
      zoneBounds: world.waterPlacement.bounds,
      textureWhitelist: new Set([fixture.texture]),
    });
    assert.equal(renderData.nifId, fixture.nifId);
    assert.equal(renderData.shapes.length, fixture.shapeCount);
    assert.equal(renderData.stats.vertexCount, fixture.vertexCount);
    assert.equal(renderData.stats.triangleCount, fixture.triangleCount);
    assert.equal(renderData.stats.materialInstanceCount, fixture.shapeCount);
    assert.deepEqual(renderData.stats.bounds.min, fixture.min);
    assert.deepEqual(renderData.stats.bounds.max, fixture.max);
    for (const shape of renderData.shapes) {
      assert.equal(shape.positions.length, shape.vertexCount * 3);
      assert.equal(shape.normals.length, shape.vertexCount * 3);
      assert.equal(shape.uvs.length, shape.vertexCount * 2);
      assert.equal(shape.indices.length, shape.triangleCount * 3);
      assert.equal(shape.alpha.blend, true);
      assert.equal(shape.alpha.sourceBlendName, 'SRC_ALPHA');
      assert.equal(shape.alpha.destinationBlendName, 'ONE_MINUS_SRC_ALPHA');
      assert.equal(shape.alpha.test, false);
      assert.ok(Math.abs(shape.material.opacity - 0.4) < 1e-6);
      assert.equal(shape.texture.fileName, fixture.texture);
      assert.equal(
        shape.texture.url,
        `/api/water-assets/textures/${fixture.texture}`,
      );
      assert.equal(shape.texture.wrapS, 'REPEAT');
      assert.equal(shape.texture.filter.min, 'LINEAR_MIPMAP_LINEAR');
      assert.equal(shape.texture.filter.mag, 'LINEAR');
      assert.equal(shape.positions.every(Number.isFinite), true);
      assert.equal(shape.normals.every(Number.isFinite), true);
      assert.equal(shape.uvs.every(Number.isFinite), true);
      assert.equal(
        shape.indices.every((index) => index < shape.vertexCount),
        true,
      );
    }
  }
});

test('RF-W031 validates five-route whitelists and holds unresolved placement assets', () => {
  const zone199 = resolveWaterRuntimeZonePlan(worldFor('199'));
  assert.equal(zone199.applicable, true);
  assert.equal(zone199.modernZoneId, 199);
  assert.equal(zone199.manifestUrl, '/api/water-assets/manifest');
  assert.equal(zone199.zoneUrl, '/api/water-assets/zones/199');
  assert.equal(zone199.entries.length, 5);
  assert.equal(zone199.eligibleEntries.length, 5);
  assert.deepEqual(
    zone199.eligibleEntries.map((entry) => entry.nifId),
    ['w100', 'w101', 'w102', 'w103', 'w104'],
  );

  const zone299 = resolveWaterRuntimeZonePlan(worldFor('299'));
  assert.equal(zone299.entries.length, 5);
  assert.equal(zone299.eligibleEntries.length, 3);
  assert.deepEqual(
    zone299.blockedEntries.map((entry) => entry.nifId).sort(),
    ['w202', 'w203'],
  );

  const zone410 = resolveWaterRuntimeZonePlan(worldFor('410'));
  assert.equal(zone410.eligibleEntries.length, 0);
  assert.equal(zone410.blockedEntries.length, 8);

  const zone499 = resolveWaterRuntimeZonePlan(worldFor('499'));
  assert.equal(zone499.applicable, true);
  assert.equal(zone499.eligibleEntries.length, 8);
  assert.equal(
    resolveWaterRuntimeZonePlan(worldFor('120')).applicable,
    false,
  );

  assert.equal(
    isWaterRuntimeAssetUrlAllowed(
      '/api/water-assets/nifs/w100.nif',
      'nif',
      'w100',
    ),
    true,
  );
  for (const invalid of [
    '/api/water-assets/nifs/w100.nif?x=1',
    '/api/water-assets/nifs/w100.nif#x',
    '/api/water-assets/nifs/w999.nif',
    '/api/water-assets/nifs/../w100.nif',
    'https://example.invalid/api/water-assets/nifs/w100.nif',
  ]) {
    assert.equal(
      isWaterRuntimeAssetUrlAllowed(invalid, 'nif', 'w100'),
      false,
      invalid,
    );
  }

  const tamperedWorld = structuredClone(worldFor('199'));
  tamperedWorld.waterScene.scenes[0].nifUrl =
    '/api/water-assets/nifs/w999.nif';
  assert.throws(
    () => resolveWaterRuntimeZonePlan(tamperedWorld),
    (error) => error.code === 'WATER_RUNTIME_URL_NOT_WHITELISTED',
  );
});

test('RF-W031 loopback loader consumes the five whitelist routes and verifies hashes', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const requests = [];
    const fetchImpl = async (url, options) => {
      requests.push(String(url));
      return fetch(`${baseUrl}${url}`, options);
    };
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('199'),
      fetchImpl,
    });
    assert.equal(WATER_RUNTIME_SCHEMA, 'gayax-rf-w031-water-runtime-renderer-v1');
    assert.equal(loaded.schema, WATER_RUNTIME_SCHEMA);
    assert.equal(loaded.status, 'ready');
    assert.equal(loaded.manifest.summary.nifs, 27);
    assert.equal(loaded.manifest.summary.sourcePngs, 38);
    assert.equal(loaded.entries.length, 5);
    assert.equal(loaded.entries.every((entry) => entry.status === 'ready'), true);
    assert.equal(loaded.stats.renderedShapeCount, 93);
    assert.equal(loaded.stats.skippedShapeCount, 5);
    assert.equal(loaded.stats.vertexCount, 16988);
    assert.equal(loaded.stats.triangleCount, 28499);
    assert.equal(loaded.stats.textureCount, 7);
    assert.equal(
      loaded.entries.every((entry) => (
        entry.sceneSha256
        && entry.nifSha256
        && entry.textures.every((texture) => (
          texture.sha256
          && Buffer.from(texture.bytes).subarray(0, 8).equals(PNG_SIGNATURE)
        ))
      )),
      true,
    );
    assert.ok(requests.some((url) => url === '/api/water-assets/manifest'));
    assert.ok(requests.some((url) => url === '/api/water-assets/zones/199'));
    assert.ok(requests.some((url) => /\/scenes\/w\d{3}\.json$/.test(url)));
    assert.ok(requests.some((url) => /\/nifs\/w\d{3}\.nif$/.test(url)));
    assert.ok(requests.some((url) => /\/textures\/w\d{3}_\d{2}\.png$/.test(url)));
    assert.equal(
      requests.every((url) => (
        isWaterRuntimeAssetUrlAllowed(url, 'manifest')
        || isWaterRuntimeAssetUrlAllowed(url, 'zone', 199)
        || /\/api\/water-assets\/scenes\/w\d{3}\.json$/.test(url)
        || /\/api\/water-assets\/nifs\/w\d{3}\.nif$/.test(url)
        || /\/api\/water-assets\/textures\/w\d{3}_\d{2}\.png$/.test(url)
      )),
      true,
    );
  } finally {
    await app.close().catch(() => {});
  }
});

function createFakeWaterGl() {
  let nextId = 0;
  const calls = {
    textureUploads: [],
    textureParameters: [],
    mipmaps: 0,
    pixelStore: [],
    bufferUploads: [],
    draws: [],
    diffuseUniforms: [],
    opacityUniforms: [],
    blendFunctions: [],
    depthMasks: [],
    enabled: [],
    disabled: [],
    deletedTextures: 0,
    deletedBuffers: 0,
    deletedVaos: 0,
  };
  const gl = {
    DEPTH_TEST: 0x0b71,
    LEQUAL: 0x0203,
    BLEND: 0x0be2,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    CULL_FACE: 0x0b44,
    TEXTURE_2D: 0x0de1,
    TEXTURE0: 0x84c0,
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    UNSIGNED_SHORT: 0x1403,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    REPEAT: 0x2901,
    LINEAR: 0x2601,
    LINEAR_MIPMAP_LINEAR: 0x2703,
    ARRAY_BUFFER: 0x8892,
    ELEMENT_ARRAY_BUFFER: 0x8893,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    TRIANGLES: 0x0004,
    createTexture() {
      nextId += 1;
      return { kind: 'texture', id: nextId };
    },
    bindTexture(_target, _texture) {},
    pixelStorei(name, value) {
      calls.pixelStore.push({ name, value });
    },
    texImage2D(...args) {
      calls.textureUploads.push({
        target: args[0],
        internalFormat: args[2],
        format: args[3],
        type: args[4],
        image: args[5],
      });
    },
    texParameteri(_target, name, value) {
      calls.textureParameters.push({ name, value });
    },
    generateMipmap() {
      calls.mipmaps += 1;
    },
    createVertexArray() {
      nextId += 1;
      return { kind: 'vao', id: nextId };
    },
    bindVertexArray() {},
    createBuffer() {
      nextId += 1;
      return { kind: 'buffer', id: nextId };
    },
    bindBuffer() {},
    bufferData(target, data, usage) {
      calls.bufferUploads.push({
        target,
        bytes: data.byteLength,
        length: data.length,
        usage,
      });
    },
    enableVertexAttribArray() {},
    vertexAttribPointer() {},
    deleteTexture() {
      calls.deletedTextures += 1;
    },
    deleteBuffer() {
      calls.deletedBuffers += 1;
    },
    deleteVertexArray() {
      calls.deletedVaos += 1;
    },
    useProgram() {},
    uniformMatrix4fv() {},
    uniform1i() {},
    uniform3fv(_location, value) {
      calls.diffuseUniforms.push([...value]);
    },
    uniform1f(_location, value) {
      calls.opacityUniforms.push(value);
    },
    activeTexture() {},
    enable(capability) {
      calls.enabled.push(capability);
    },
    disable(capability) {
      calls.disabled.push(capability);
    },
    depthFunc() {},
    blendFunc(source, destination) {
      calls.blendFunctions.push([source, destination]);
    },
    depthMask(value) {
      calls.depthMasks.push(value);
    },
    drawElements(mode, count, type, offset) {
      calls.draws.push({ mode, count, type, offset });
    },
  };
  return { gl, calls };
}

test('RF-W031 uploads all zone 199 textures and geometry, draws 93 materials, and publishes counts', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('199'),
      fetchImpl: (url, options) => fetch(`${baseUrl}${url}`, options),
    });
    const { gl, calls } = createFakeWaterGl();
    const entries = loaded.entries.map((entry) => ({
      ...entry,
      gpu: null,
      gpuReady: false,
      gpuShapeCount: 0,
      textureUploadCount: 0,
      drawCalls: 0,
    }));
    for (const entry of entries) {
      const imagesByKey = new Map(
        entry.textures.map((texture) => [
          texture.key,
          {
            width: texture.width,
            height: texture.height,
            fileName: texture.fileName,
          },
        ]),
      );
      entry.gpu = createWaterRuntimeEntryGpu(gl, entry, imagesByKey);
      entry.gpuReady = true;
      entry.gpuShapeCount = entry.gpu.shapeCount;
      entry.textureUploadCount = entry.gpu.textureCount;
    }
    assert.equal(entries.reduce((sum, entry) => sum + entry.gpu.shapeCount, 0), 93);
    assert.equal(entries.reduce((sum, entry) => sum + entry.gpu.textureCount, 0), 7);
    assert.equal(calls.textureUploads.length, 7);
    assert.equal(calls.mipmaps, 7);
    assert.equal(calls.bufferUploads.length, 93 * 3);
    assert.equal(
      calls.textureUploads.every((upload) => (
        upload.internalFormat === gl.RGBA
        && upload.format === gl.RGBA
        && upload.type === gl.UNSIGNED_BYTE
        && upload.image.width === 64
        && upload.image.height === 64
      )),
      true,
    );
    assert.equal(
      calls.pixelStore.filter((entry) => (
        entry.name === gl.UNPACK_FLIP_Y_WEBGL && entry.value === false
      )).length,
      7,
    );
    assert.equal(
      calls.pixelStore.filter((entry) => (
        entry.name === gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL
        && entry.value === false
      )).length,
      7,
    );
    assert.equal(
      calls.textureParameters.filter((entry) => (
        entry.name === gl.TEXTURE_WRAP_S && entry.value === gl.REPEAT
      )).length,
      7,
    );
    assert.equal(
      calls.textureParameters.filter((entry) => (
        entry.name === gl.TEXTURE_MIN_FILTER
        && entry.value === gl.LINEAR_MIPMAP_LINEAR
      )).length,
      7,
    );
    assert.equal(
      calls.textureParameters.filter((entry) => (
        entry.name === gl.TEXTURE_MAG_FILTER && entry.value === gl.LINEAR
      )).length,
      7,
    );

    const resources = {
      waterProgram: { id: 'water-program' },
      waterUniforms: {
        uViewProjection: { id: 'vp' },
        uTexture: { id: 'texture' },
        uDiffuse: { id: 'diffuse' },
        uOpacity: { id: 'opacity' },
      },
    };
    const drawStats = drawWaterRuntimeGpu(
      gl,
      resources,
      entries,
      new Float32Array(16),
    );
    assert.equal(drawStats.drawCalls, 93);
    assert.equal(drawStats.drawnShapeCount, 93);
    assert.equal(drawStats.materialCount, 93);
    assert.equal(drawStats.triangles, 28499);
    assert.equal(drawStats.vertices, 16988);
    assert.deepEqual(
      drawStats.drawnNifIds,
      ['w100', 'w101', 'w102', 'w103', 'w104'],
    );
    assert.equal(entries.reduce((sum, entry) => sum + entry.drawCalls, 0), 93);
    assert.equal(calls.draws.length, 93);
    assert.equal(calls.draws.every((call) => call.mode === gl.TRIANGLES), true);
    assert.equal(calls.draws.every((call) => call.type === gl.UNSIGNED_SHORT), true);
    assert.deepEqual(calls.blendFunctions.at(-1), [
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
    ]);
    assert.deepEqual(calls.depthMasks, [false, true]);
    assert.equal(calls.disabled.includes(gl.CULL_FACE), true);
    assert.equal(calls.diffuseUniforms.length, 93);
    assert.deepEqual(
      calls.diffuseUniforms,
      entries.flatMap((entry) => entry.renderData.shapes.map(
        (shape) => shape.material.diffuse,
      )),
    );
    assert.deepEqual(
      calls.opacityUniforms,
      entries.flatMap((entry) => entry.renderData.shapes.map(
        (shape) => shape.material.opacity,
      )),
    );

    const diagnostics = buildWaterRuntimeDiagnostics({
      worldId: '199',
      plan: loaded.plan,
      status: 'ready',
      manifestFetched: true,
      zoneFetched: true,
      manifestSummary: loaded.manifest.summary,
      entries,
      drawStats,
      residuals: loaded.residuals,
      errors: [],
    });
    assert.equal(diagnostics.textureUploadedCount, 7);
    assert.equal(diagnostics.gpuUploadedShapeCount, 93);
    assert.equal(diagnostics.materialInstanceCount, 93);
    assert.equal(diagnostics.drawCalls, 93);
    assert.equal(diagnostics.drawCalls, diagnostics.drawnShapeCount);
    assert.equal(diagnostics.triangles, 28499);
    assert.equal(diagnostics.vertices, 16988);
    assert.equal(diagnostics.drawnNifCount, 5);
    assert.equal(diagnostics.rendererWired, true);
    assert.equal(diagnostics.runtimeVisible, true);
    assert.equal(diagnostics.runtimeVisibleCount, 5);
    assert.equal(diagnostics.realtimeWaterWired, false);
    assert.equal(diagnostics.collisionWired, false);
    assert.equal(diagnostics.swimmingWired, false);
    assert.equal(diagnostics.serverWaterEntities, false);
    assert.deepEqual(diagnostics.blockers, ['realtime-water-state']);

    for (const entry of entries) deleteWaterRuntimeEntryGpu(gl, entry.gpu);
    assert.equal(calls.deletedTextures, 7);
    assert.equal(calls.deletedBuffers, 93 * 3);
    assert.equal(calls.deletedVaos, 93);
  } finally {
    await app.close().catch(() => {});
  }
});

test('RF-W031 uploads zone 399 canonical textures and geometry, draws 27 materials, and disposes GPU resources', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('399'),
      fetchImpl: (url, options) => fetch(`${baseUrl}${url}`, options),
    });
    assert.equal(loaded.status, 'ready');
    assert.deepEqual(
      loaded.entries.map((entry) => entry.nifId),
      ['w300', 'w301', 'w302', 'w303', 'w304'],
    );
    assert.equal(loaded.stats.renderedShapeCount, 27);
    assert.equal(loaded.stats.skippedShapeCount, 4);
    assert.equal(loaded.stats.vertexCount, 4814);
    assert.equal(loaded.stats.triangleCount, 7439);
    assert.equal(loaded.stats.textureCount, 7);

    const { gl, calls } = createFakeWaterGl();
    const entries = loaded.entries.map((entry) => ({
      ...entry,
      gpu: null,
      gpuReady: false,
      gpuShapeCount: 0,
      textureUploadCount: 0,
      drawCalls: 0,
    }));
    for (const entry of entries) {
      const imagesByKey = new Map(
        entry.textures.map((texture) => [
          texture.key,
          {
            width: texture.width,
            height: texture.height,
            fileName: texture.fileName,
          },
        ]),
      );
      entry.gpu = createWaterRuntimeEntryGpu(gl, entry, imagesByKey);
      entry.gpuReady = true;
      entry.gpuShapeCount = entry.gpu.shapeCount;
      entry.textureUploadCount = entry.gpu.textureCount;
    }
    assert.equal(entries.reduce((sum, entry) => sum + entry.gpu.shapeCount, 0), 27);
    assert.equal(entries.reduce((sum, entry) => sum + entry.gpu.textureCount, 0), 7);
    assert.equal(calls.textureUploads.length, 7);
    assert.equal(calls.mipmaps, 7);
    assert.equal(calls.bufferUploads.length, 27 * 3);

    const resources = {
      waterProgram: { id: 'water-program' },
      waterUniforms: {
        uViewProjection: { id: 'vp' },
        uTexture: { id: 'texture' },
        uDiffuse: { id: 'diffuse' },
        uOpacity: { id: 'opacity' },
      },
    };
    const drawStats = drawWaterRuntimeGpu(
      gl,
      resources,
      entries,
      new Float32Array(16),
    );
    assert.equal(drawStats.drawCalls, 27);
    assert.equal(drawStats.drawnShapeCount, 27);
    assert.equal(drawStats.materialCount, 27);
    assert.equal(drawStats.triangles, 7439);
    assert.equal(drawStats.vertices, 4814);
    assert.deepEqual(
      drawStats.drawnNifIds,
      ['w300', 'w301', 'w302', 'w303', 'w304'],
    );
    assert.equal(calls.draws.length, 27);
    assert.deepEqual(calls.blendFunctions.at(-1), [
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
    ]);
    assert.deepEqual(calls.depthMasks, [false, true]);
    assert.equal(calls.disabled.includes(gl.CULL_FACE), true);

    const diagnostics = buildWaterRuntimeDiagnostics({
      worldId: '399',
      plan: loaded.plan,
      status: 'ready',
      manifestFetched: true,
      zoneFetched: true,
      manifestSummary: loaded.manifest.summary,
      entries,
      drawStats,
      residuals: loaded.residuals,
      errors: [],
    });
    assert.equal(diagnostics.sceneCount, 5);
    assert.equal(diagnostics.decodedShapeCount, 27);
    assert.equal(diagnostics.skippedShapeCount, 4);
    assert.equal(diagnostics.gpuUploadedShapeCount, 27);
    assert.equal(diagnostics.textureUploadedCount, 7);
    assert.equal(diagnostics.materialInstanceCount, 27);
    assert.equal(diagnostics.drawCalls, 27);
    assert.equal(diagnostics.triangles, 7439);
    assert.equal(diagnostics.vertices, 4814);
    assert.equal(diagnostics.rendererWired, true);
    assert.equal(diagnostics.runtimeVisible, true);
    assert.equal(diagnostics.runtimeVisibleCount, 5);
    assert.equal(diagnostics.realtimeWaterWired, false);
    assert.equal(diagnostics.collisionWired, false);
    assert.equal(diagnostics.swimmingWired, false);
    assert.equal(diagnostics.serverWaterEntities, false);
    assert.deepEqual(diagnostics.blockers, ['realtime-water-state']);

    for (const entry of entries) deleteWaterRuntimeEntryGpu(gl, entry.gpu);
    assert.equal(calls.deletedTextures, 7);
    assert.equal(calls.deletedBuffers, 27 * 3);
    assert.equal(calls.deletedVaos, 27);
  } finally {
    await app.close().catch(() => {});
  }
});

test('RF-W031 missing texture, corrupted bytes and non-whitelisted texture fail closed', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const fetchImpl = async (url, options) => {
      const response = await fetch(`${baseUrl}${url}`, options);
      if (url === '/api/water-assets/nifs/w101.nif') {
        const bytes = new Uint8Array(await response.arrayBuffer());
        bytes[bytes.length - 1] ^= 0xff;
        return new Response(bytes, { status: response.status });
      }
      return response;
    };
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('199'),
      fetchImpl,
    });
    assert.equal(loaded.status, 'partial');
    const w101 = loaded.entries.find((entry) => entry.nifId === 'w101');
    assert.equal(w101.status, 'error');
    assert.equal(w101.error.code, 'WATER_RUNTIME_HASH_MISMATCH');
    assert.equal(w101.renderData, null);
  } finally {
    await app.close().catch(() => {});
  }

  const missingApp = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await missingApp.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('199'),
      fetchImpl: async (url, options) => {
        if (url === '/api/water-assets/textures/w102_00.png') {
          return new Response('missing', { status: 404 });
        }
        return fetch(`${baseUrl}${url}`, options);
      },
    });
    assert.equal(loaded.status, 'partial');
    const w102 = loaded.entries.find((entry) => entry.nifId === 'w102');
    assert.equal(w102.status, 'error');
    assert.equal(w102.error.code, 'WATER_TEXTURE_FETCH_FAILED');
    assert.equal(w102.error.status, 404);
    assert.equal(w102.renderData, null);
  } finally {
    await missingApp.close().catch(() => {});
  }

  const scene = readScene('w100');
  scene.shapes[0].texturing.slots[0].pngFileName = 'w999_99.png';
  assert.throws(
    () => buildWaterRuntimeRenderData({
      scene,
      nifBuffer: readNif('w100'),
      zoneBounds: worldFor('199').waterPlacement.bounds,
      textureWhitelist: new Set(['w100_00.png']),
    }),
    (error) => error.code === 'WATER_TEXTURE_NOT_WHITELISTED',
  );

  const nif = Buffer.from(readNif('w100'));
  assert.throws(
    () => buildWaterRuntimeRenderData({
      scene: readScene('w100'),
      nifBuffer: nif.subarray(0, 900),
      zoneBounds: worldFor('199').waterPlacement.bounds,
      textureWhitelist: new Set(['w100_00.png']),
    }),
    (error) => error.code === 'WATER_NIF_TRUNCATED',
  );
});

test('RF-W031 diagnostics distinguish renderer wiring from still-open water gameplay', () => {
  const diagnostics = buildWaterRuntimeDiagnostics({
    worldId: '199',
    plan: resolveWaterRuntimeZonePlan(worldFor('199')),
    status: 'ready',
    manifestFetched: true,
    zoneFetched: true,
    entries: [
      {
        nifId: 'w100',
        status: 'ready',
        gpuReady: true,
        gpuShapeCount: 2,
        textureUploadCount: 1,
        drawCalls: 2,
        renderData: {
          stats: {
            renderedShapeCount: 2,
            skippedShapeCount: 0,
            vertexCount: 289,
            triangleCount: 454,
            materialInstanceCount: 2,
          },
        },
      },
    ],
    drawStats: {
      drawCalls: 2,
      triangles: 454,
      vertices: 289,
      drawnNifIds: ['w100'],
      drawnShapeCount: 2,
      materialCount: 2,
    },
    residuals: ['particle-evaluation-deferred'],
    errors: [],
  });
  assert.equal(diagnostics.schema, WATER_RUNTIME_SCHEMA);
  assert.equal(diagnostics.status, 'ready');
  assert.equal(diagnostics.rendererWired, true);
  assert.equal(diagnostics.runtimeVisible, true);
  assert.equal(diagnostics.runtimeVisibleCount, 1);
  assert.equal(diagnostics.gpuUploadedShapeCount, 2);
  assert.equal(diagnostics.textureUploadedCount, 1);
  assert.equal(diagnostics.materialInstanceCount, 2);
  assert.equal(diagnostics.drawCalls, 2);
  assert.equal(diagnostics.realtimeWaterWired, false);
  assert.equal(diagnostics.collisionWired, false);
  assert.equal(diagnostics.swimmingWired, false);
  assert.equal(diagnostics.serverWaterEntities, false);
  assert.deepEqual(diagnostics.blockers, ['realtime-water-state']);
  assert.deepEqual(diagnostics.residuals, ['particle-evaluation-deferred']);
});
