import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildWaterRuntimeDiagnostics,
  buildWaterRuntimeRenderData,
  createWaterRuntimeEntryGpu,
  deleteWaterRuntimeEntryGpu,
  drawWaterRuntimeGpu,
  loadWaterRuntimeZoneAssets,
  resolveWaterRuntimeZonePlan,
} from '../public/world-renderer.js';
import { parseNif } from '../src/nif-format.js';
import { createApplication } from '../src/server.js';
import { WORLDS, publicWorld } from '../src/worlds.js';
import {
  WATER_EXTRA_BLOCK_TYPES,
  WATER_PARSED_EXTRA_BLOCK_TYPES,
} from '../scripts/import-gayax-water.js';
import {
  parseRfW037BrowserArgs,
  verifyRfW037BrowserArtifacts,
} from '../scripts/qa-rf-w037-water-runtime-material-placement-browser.mjs';
import {
  parseRfW037VerifierArgs,
  verifyRfW037ArtifactDirectory,
} from '../scripts/verify-rf-w037-water-runtime-material-placement.mjs';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const waterRoot = path.join(projectRoot, 'imports', 'gayax-water-assets');
const allTextureNames = new Set(
  fs.readdirSync(path.join(waterRoot, 'textures'))
    .filter((fileName) => /^w\d{3}_\d{2}\.png$/u.test(fileName)),
);

function readScene(nifId) {
  return JSON.parse(
    fs.readFileSync(path.join(waterRoot, 'scenes', `${nifId}.json`), 'utf8'),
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

function zoneIdForNif(nifId) {
  return `${nifId[1]}99`;
}

function createFakeGl() {
  let nextId = 0;
  let blendEnabled = false;
  let depthMask = true;
  let depthFunc = null;
  let boundVao = null;
  const calls = {
    draws: [],
    stateDraws: [],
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
    LESS: 0x0201,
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
    bindTexture() {},
    pixelStorei() {},
    texImage2D() {},
    texParameteri() {},
    generateMipmap() {},
    createVertexArray() {
      nextId += 1;
      return { kind: 'vao', id: nextId };
    },
    bindVertexArray(vao) {
      boundVao = vao;
    },
    createBuffer() {
      nextId += 1;
      return { kind: 'buffer', id: nextId };
    },
    bindBuffer() {},
    bufferData() {},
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
    uniform3fv() {},
    uniform1f() {},
    activeTexture() {},
    enable(capability) {
      calls.enabled.push(capability);
      if (capability === gl.BLEND) blendEnabled = true;
    },
    disable(capability) {
      calls.disabled.push(capability);
      if (capability === gl.BLEND) blendEnabled = false;
    },
    depthFunc(value) {
      depthFunc = value;
    },
    blendFunc(source, destination) {
      calls.blendFunctions.push([source, destination]);
    },
    depthMask(value) {
      depthMask = Boolean(value);
      calls.depthMasks.push(depthMask);
    },
    drawElements(mode, count, type, offset) {
      const record = {
        mode,
        count,
        type,
        offset,
        vaoId: boundVao?.id ?? null,
        blendEnabled,
        depthMask,
        depthFunc,
      };
      calls.draws.push(record);
      calls.stateDraws.push({
        blendEnabled,
        depthMask,
        depthFunc,
      });
    },
  };
  return { gl, calls };
}

async function withLoopbackApplication(run) {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {}, warn() {}, info() {}, log() {} },
    mobAiEnabled: false,
  });
  try {
    const address = await app.listen(0, '127.0.0.1');
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await app.close().catch(() => {});
  }
}

function createLoadedEntries(loaded) {
  return loaded.entries.map((entry) => ({
    ...entry,
    gpu: null,
    gpuReady: false,
    gpuShapeCount: 0,
    textureUploadCount: 0,
    drawCalls: 0,
  }));
}

function uploadAndDraw(entries, gl) {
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
  return { resources, drawStats };
}

test('RF-W037 raw ZBuffer and mesh census closes 219 renderable meshes and records explicit material policy', () => {
  const stats = {
    scenes: 0,
    sourceShapes: 0,
    renderedShapes: 0,
    skippedParticles: 0,
    opaqueShapes: 0,
    alphaBlendedShapes: 0,
    rawDepthWriteShapes: 0,
    rawDepthReadOnlyShapes: 0,
    depthWriteShapes: 0,
    strips: 0,
  };
  const expectedOpaque = new Set([
    'w400#7',
    'w403#7',
    'w403#16',
    'w403#22',
    'w403#28',
    'w404#20',
  ]);
  for (const fileName of fs.readdirSync(path.join(waterRoot, 'scenes'))
    .filter((entry) => /^w\d{3}\.json$/u.test(entry))
    .sort()) {
    const scene = readScene(fileName.replace('.json', ''));
    const zoneId = zoneIdForNif(scene.id);
    const renderData = buildWaterRuntimeRenderData({
      scene,
      nifBuffer: readNif(scene.id),
      zoneBounds: worldFor(zoneId).waterPlacement.bounds,
      textureWhitelist: allTextureNames,
    });
    stats.scenes += 1;
    stats.sourceShapes += scene.shapes.length;
    stats.renderedShapes += renderData.shapes.length;
    stats.skippedParticles += renderData.skippedShapes.filter(
      (shape) => shape.reason === 'particle-evaluation-deferred',
    ).length;
    for (const shape of renderData.shapes) {
      assert.equal(shape.zBuffer.functionCode, 3);
      assert.equal(shape.zBuffer.functionName, 'LEQUAL');
      assert.equal(shape.zBuffer.test, true);
      assert.equal(shape.materialState.alphaTest, false);
      assert.equal(shape.materialState.depthTest, true);
      assert.equal(shape.materialState.depthFunctionCode, 3);
      assert.equal(shape.materialState.depthFunctionName, 'LEQUAL');
      if (shape.materialState.kind === 'opaque') {
        stats.opaqueShapes += 1;
        assert.equal(
          expectedOpaque.delete(`${scene.id}#${shape.blockIndex}`),
          true,
          `Unexpected opaque shape ${scene.id}#${shape.blockIndex}`,
        );
        assert.equal(shape.alpha.blend, false);
        assert.equal(shape.alpha.test, false);
        assert.equal(shape.material.opacity, 1);
        assert.equal(shape.materialState.blend, false);
        assert.equal(shape.materialState.depthWrite, true);
        assert.equal(shape.materialState.rawDepthWrite, true);
        assert.equal(shape.materialState.depthWritePolicy, 'opaque-raw-zbuffer');
        assert.equal(shape.zBuffer.write, true);
      } else {
        stats.alphaBlendedShapes += 1;
        assert.equal(shape.materialState.kind, 'alpha-blended');
        assert.equal(shape.materialState.blend, true);
        assert.equal(shape.alpha.blend, true);
        assert.equal(shape.alpha.test, false);
        assert.equal(shape.alpha.sourceBlendName, 'SRC_ALPHA');
        assert.equal(shape.alpha.destinationBlendName, 'ONE_MINUS_SRC_ALPHA');
        assert.equal(shape.materialState.depthWrite, false);
        assert.equal(
          shape.materialState.depthWritePolicy,
          'w031-transparent-compat',
        );
      }
      if (shape.materialState.rawDepthWrite) stats.rawDepthWriteShapes += 1;
      else stats.rawDepthReadOnlyShapes += 1;
      if (shape.materialState.depthWrite) stats.depthWriteShapes += 1;
      if (shape.geometryType === 'NiTriStripsData') stats.strips += 1;
    }
  }
  assert.deepEqual([...expectedOpaque], []);
  assert.deepEqual(stats, {
    scenes: 27,
    sourceShapes: 229,
    renderedShapes: 219,
    skippedParticles: 10,
    opaqueShapes: 6,
    alphaBlendedShapes: 213,
    rawDepthWriteShapes: 203,
    rawDepthReadOnlyShapes: 16,
    depthWriteShapes: 6,
    strips: 6,
  });
});

test('RF-W037 Zone499 enables the six opaque shapes and draws mixed opaque/transparent state', async () => {
  await withLoopbackApplication(async (baseUrl) => {
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('499'),
      fetchImpl: (url, options) => fetch(`${baseUrl}${url}`, options),
    });
    assert.equal(loaded.status, 'ready');
    assert.equal(loaded.stats.sceneCount, 8);
    assert.equal(loaded.stats.renderedShapeCount, 13);
    assert.equal(loaded.stats.skippedShapeCount, 0);
    assert.equal(loaded.stats.vertexCount, 2537);
    assert.equal(loaded.stats.triangleCount, 3852);
    assert.equal(loaded.stats.textureCount, 9);
    assert.equal(loaded.stats.opaqueShapeCount, 6);
    assert.equal(loaded.stats.alphaBlendedShapeCount, 7);
    assert.equal(loaded.stats.depthWriteShapeCount, 6);
    const opaqueKeys = loaded.entries.flatMap((entry) => (
      entry.renderData.shapes
        .filter((shape) => shape.materialState.kind === 'opaque')
        .map((shape) => `${entry.nifId}#${shape.blockIndex}`)
    ));
    assert.deepEqual(opaqueKeys, [
      'w400#7',
      'w403#7',
      'w403#16',
      'w403#22',
      'w403#28',
      'w404#20',
    ]);
    assert.ok(loaded.residuals.includes('depth-function-enum-label-inferred'));
    assert.ok(
      loaded.residuals.includes('transparent-depth-write-policy-deferred'),
    );

    const entries = createLoadedEntries(loaded);
    const { gl, calls } = createFakeGl();
    const { drawStats } = uploadAndDraw(entries, gl);
    assert.equal(drawStats.drawCalls, 13);
    assert.equal(drawStats.drawnShapeCount, 13);
    assert.equal(drawStats.materialCount, 13);
    assert.equal(drawStats.opaqueShapeCount, 6);
    assert.equal(drawStats.alphaBlendedShapeCount, 7);
    assert.equal(drawStats.depthWriteShapeCount, 6);
    assert.equal(drawStats.triangles, 3852);
    assert.equal(drawStats.vertices, 2537);
    assert.equal(calls.draws.length, 13);
    assert.equal(
      calls.stateDraws.filter(
        (state) => state.blendEnabled === false && state.depthMask === true,
      ).length,
      6,
    );
    assert.equal(
      calls.stateDraws.filter(
        (state) => state.blendEnabled === true && state.depthMask === false,
      ).length,
      7,
    );
    assert.equal(
      calls.stateDraws.every((state) => state.depthFunc === gl.LEQUAL),
      true,
    );

    const diagnostics = buildWaterRuntimeDiagnostics({
      worldId: '499',
      plan: loaded.plan,
      status: loaded.status,
      manifestFetched: loaded.manifestFetched,
      zoneFetched: loaded.zoneFetched,
      manifestSummary: loaded.manifest.summary,
      entries,
      drawStats,
      residuals: loaded.residuals,
      errors: [],
    });
    assert.deepEqual(diagnostics.materialStateCounts, {
      opaque: 6,
      alphaBlended: 7,
    });
    assert.deepEqual(diagnostics.depthStateCounts, {
      writeEnabled: 6,
      writeDisabled: 7,
      rawWriteRequested: 13,
      tested: 13,
    });
    assert.equal(diagnostics.placementDiagnostics.geometryClipped, false);

    for (const entry of entries) deleteWaterRuntimeEntryGpu(gl, entry.gpu);
  });
});

test('RF-W037 Zone599 decodes all six NiTriStripsData shapes with canonical odd/even winding', async () => {
  await withLoopbackApplication(async (baseUrl) => {
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('599'),
      fetchImpl: (url, options) => fetch(`${baseUrl}${url}`, options),
    });
    assert.equal(loaded.status, 'ready');
    assert.equal(loaded.stats.sceneCount, 4);
    assert.equal(loaded.stats.renderedShapeCount, 6);
    assert.equal(loaded.stats.skippedShapeCount, 0);
    assert.equal(loaded.stats.vertexCount, 5220);
    assert.equal(loaded.stats.triangleCount, 14065);
    assert.equal(loaded.stats.textureCount, 4);
    assert.equal(loaded.stats.tristripsShapeCount, 6);
    assert.equal(loaded.stats.opaqueShapeCount, 0);
    assert.equal(loaded.stats.alphaBlendedShapeCount, 6);
    assert.ok(loaded.residuals.includes('detail-and-dark-texture-stages-deferred'));

    for (const entry of loaded.entries) {
      const parsed = parseNif(readNif(entry.nifId), {
        extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
        parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
      });
      const scene = readScene(entry.nifId);
      assert.equal(
        entry.renderData.shapes.every(
          (shape) => shape.geometryType === 'NiTriStripsData',
        ),
        true,
      );
      for (const shape of entry.renderData.shapes) {
        const sceneShape = scene.shapes.find(
          (candidate) => candidate.blockIndex === shape.blockIndex,
        );
        const parsedGeometry = parsed.blocks[sceneShape.geometryBlockIndex];
        assert.equal(shape.vertexCount, sceneShape.sourceVertexCount);
        assert.equal(shape.triangleCount, sceneShape.sourceTriangleCount);
        assert.equal(shape.stripCount, sceneShape.stripCount);
        assert.equal(shape.stripPointCount, sceneShape.stripPointCount);
        assert.deepEqual(
          Array.from(shape.indices),
          Array.from(parsedGeometry.indices),
        );
      }
    }

    const entries = createLoadedEntries(loaded);
    const { gl, calls } = createFakeGl();
    const { drawStats } = uploadAndDraw(entries, gl);
    assert.equal(drawStats.drawCalls, 6);
    assert.equal(drawStats.triangles, 14065);
    assert.equal(drawStats.vertices, 5220);
    assert.equal(drawStats.opaqueShapeCount, 0);
    assert.equal(drawStats.alphaBlendedShapeCount, 6);
    assert.equal(drawStats.depthWriteShapeCount, 0);
    assert.equal(
      calls.stateDraws.every(
        (state) => state.blendEnabled === true && state.depthMask === false,
      ),
      true,
    );
    for (const entry of entries) deleteWaterRuntimeEntryGpu(gl, entry.gpu);
  });
});

test('RF-W037 invalid opaque and ZBuffer contracts fail closed', () => {
  const world = worldFor('499');
  const invalidOpacityScene = readScene('w400');
  invalidOpacityScene.shapes.find(
    (shape) => shape.blockIndex === 7,
  ).material.alpha = 0.5;
  const invalidOpacity = buildWaterRuntimeRenderData({
    scene: invalidOpacityScene,
    nifBuffer: readNif('w400'),
    zoneBounds: world.waterPlacement.bounds,
    textureWhitelist: allTextureNames,
  });
  assert.equal(invalidOpacity.shapes.length, 0);
  assert.equal(invalidOpacity.skippedShapes.length, 1);
  assert.equal(
    invalidOpacity.skippedShapes[0].reason,
    'opaque-material-contract-unverified',
  );

  const invalidFlagsScene = readScene('w400');
  invalidFlagsScene.shapes.find(
    (shape) => shape.blockIndex === 7,
  ).zBuffer.flags = 1;
  const invalidFlags = buildWaterRuntimeRenderData({
    scene: invalidFlagsScene,
    nifBuffer: readNif('w400'),
    zoneBounds: world.waterPlacement.bounds,
    textureWhitelist: allTextureNames,
  });
  assert.equal(invalidFlags.shapes.length, 0);
  assert.equal(invalidFlags.skippedShapes[0].reason, 'zbuffer-contract-unverified');

  const bytes = Buffer.from(readNif('w400'));
  const typeAt = bytes.indexOf(Buffer.from('NiZBufferProperty', 'ascii'));
  assert.ok(typeAt > 0);
  const bodyOffset = typeAt + 'NiZBufferProperty'.length;
  const nameLength = bytes.readUInt32LE(bodyOffset);
  const flagsOffset = bodyOffset + 4 + nameLength + 8;
  const functionOffset = flagsOffset + 2;
  assert.equal(bytes.readUInt16LE(flagsOffset), 3);
  assert.equal(bytes.readUInt32LE(functionOffset), 3);
  bytes.writeUInt32LE(4, functionOffset);
  assert.throws(
    () => buildWaterRuntimeRenderData({
      scene: readScene('w400'),
      nifBuffer: bytes,
      zoneBounds: world.waterPlacement.bounds,
      textureWhitelist: allTextureNames,
    }),
    (error) => error.code === 'WATER_NIF_ZBUFFER_FUNCTION_UNSUPPORTED',
  );
});

test('RF-W037 placement diagnostics are deterministic and never fetch or clip blocked entries', async () => {
  const plan299 = resolveWaterRuntimeZonePlan(worldFor('299'));
  assert.equal(plan299.eligibleEntries.length, 3);
  assert.equal(plan299.blockedEntries.length, 2);
  assert.equal(plan299.placementDiagnostics.geometryClipped, false);
  assert.equal(plan299.placementDiagnostics.blockedEntryCount, 2);
  for (const nifId of ['w202', 'w203']) {
    const entry = plan299.entries.find((candidate) => candidate.nifId === nifId);
    assert.equal(entry.eligible, false);
    assert.equal(entry.blockReason, 'placement-partial-outside-modern-zone');
    assert.equal(entry.placementMetrics.outsideArea, 5_000_000);
    assert.equal(entry.placementMetrics.geometryClipped, false);
    assert.equal(entry.placementMetrics.requestEligible, false);
  }
  for (const nifId of ['w200', 'w201', 'w204']) {
    const entry = plan299.entries.find((candidate) => candidate.nifId === nifId);
    assert.equal(entry.eligible, true);
    assert.equal(entry.placementMetrics.geometryClipped, false);
    assert.equal(entry.placementMetrics.requestEligible, true);
  }

  const plan410 = resolveWaterRuntimeZonePlan(worldFor('410'));
  assert.equal(plan410.eligibleEntries.length, 0);
  assert.equal(plan410.blockedEntries.length, 8);
  assert.equal(plan410.placementDiagnostics.blockedEntryCount, 8);
  assert.equal(plan410.placementDiagnostics.geometryClipped, false);
  assert.deepEqual(
    plan410.placementDiagnostics.blockReasons,
    ['placement-requires-dynamic-verification'],
  );

  let blockedFetchCount = 0;
  const blockedLoaded = await loadWaterRuntimeZoneAssets({
    world: worldFor('410'),
    fetchImpl: async () => {
      blockedFetchCount += 1;
      throw new Error('blocked placement must not fetch');
    },
  });
  assert.equal(blockedFetchCount, 0);
  assert.equal(blockedLoaded.status, 'blocked-placement');
  assert.equal(blockedLoaded.manifestFetched, false);
  assert.equal(blockedLoaded.zoneFetched, false);
  const blockedDiagnostics = buildWaterRuntimeDiagnostics({
    worldId: '410',
    plan: blockedLoaded.plan,
    status: blockedLoaded.status,
    manifestFetched: blockedLoaded.manifestFetched,
    zoneFetched: blockedLoaded.zoneFetched,
    entries: blockedLoaded.entries,
    drawStats: null,
    residuals: blockedLoaded.residuals,
    errors: [],
  });
  assert.equal(blockedDiagnostics.status, 'blocked-placement');
  assert.equal(blockedDiagnostics.placementDiagnostics.blockedEntryCount, 8);
  assert.equal(blockedDiagnostics.placementDiagnostics.geometryClipped, false);

  await withLoopbackApplication(async (baseUrl) => {
    const requested = [];
    const loaded = await loadWaterRuntimeZoneAssets({
      world: worldFor('299'),
      fetchImpl: (url, options) => {
        requested.push(String(url));
        return fetch(`${baseUrl}${url}`, options);
      },
    });
    assert.equal(loaded.status, 'ready');
    assert.equal(
      requested.some((url) => /\/w20[23]\.(?:json|nif)$/u.test(url)),
      false,
    );
    assert.equal(
      requested.some((url) => /\/w20[23]_/u.test(url)),
      false,
    );
    assert.equal(loaded.stats.renderedShapeCount, 27);
    assert.equal(loaded.stats.skippedShapeCount, 1);
    assert.equal(loaded.stats.vertexCount, 5964);
    assert.equal(loaded.stats.triangleCount, 9878);
    assert.equal(loaded.stats.textureCount, 4);
    assert.equal(
      loaded.residuals.filter((reason) => reason === 'particle-evaluation-deferred')
        .length,
      1,
    );
  });

  const plan499 = resolveWaterRuntimeZonePlan(worldFor('499'));
  assert.equal(
    plan499.entries.find((entry) => entry.nifId === 'w409')
      .placementMetrics.boundaryToleranceApplied,
    true,
  );
  const plan599 = resolveWaterRuntimeZonePlan(worldFor('599'));
  for (const nifId of ['w501', 'w503']) {
    assert.equal(
      plan599.entries.find((entry) => entry.nifId === nifId)
        .placementMetrics.boundaryToleranceApplied,
      true,
    );
  }
});

test('RF-W037 preserves Zone199 and Zone399 W031 draw counts and transparent depth state', async () => {
  const expected = [
    {
      zoneId: '199',
      sceneCount: 5,
      rendered: 93,
      skipped: 5,
      vertices: 16988,
      triangles: 28499,
      textures: 7,
      nifIds: ['w100', 'w101', 'w102', 'w103', 'w104'],
    },
    {
      zoneId: '399',
      sceneCount: 5,
      rendered: 27,
      skipped: 4,
      vertices: 4814,
      triangles: 7439,
      textures: 7,
      nifIds: ['w300', 'w301', 'w302', 'w303', 'w304'],
    },
  ];
  for (const fixture of expected) {
    await withLoopbackApplication(async (baseUrl) => {
      const loaded = await loadWaterRuntimeZoneAssets({
        world: worldFor(fixture.zoneId),
        fetchImpl: (url, options) => fetch(`${baseUrl}${url}`, options),
      });
      assert.equal(loaded.status, 'ready');
      assert.equal(loaded.stats.sceneCount, fixture.sceneCount);
      assert.equal(loaded.stats.renderedShapeCount, fixture.rendered);
      assert.equal(loaded.stats.skippedShapeCount, fixture.skipped);
      assert.equal(loaded.stats.vertexCount, fixture.vertices);
      assert.equal(loaded.stats.triangleCount, fixture.triangles);
      assert.equal(loaded.stats.textureCount, fixture.textures);
      assert.equal(loaded.stats.opaqueShapeCount, 0);
      assert.equal(loaded.stats.alphaBlendedShapeCount, fixture.rendered);
      assert.equal(loaded.stats.depthWriteShapeCount, 0);
      const entries = createLoadedEntries(loaded);
      const { gl, calls } = createFakeGl();
      const { drawStats } = uploadAndDraw(entries, gl);
      assert.deepEqual(drawStats.drawnNifIds, fixture.nifIds);
      assert.equal(drawStats.drawCalls, fixture.rendered);
      assert.equal(drawStats.opaqueShapeCount, 0);
      assert.equal(drawStats.depthWriteShapeCount, 0);
      assert.deepEqual(calls.depthMasks, [false, true]);
      assert.equal(
        calls.stateDraws.every(
          (state) => state.blendEnabled === true
            && state.depthMask === false
            && state.depthFunc === gl.LEQUAL,
        ),
        true,
      );
      for (const entry of entries) deleteWaterRuntimeEntryGpu(gl, entry.gpu);
    });
  }
});

const placementArtifactDirectory = path.join(
  projectRoot,
  'output',
  'rf-w037-water-runtime-material-placement',
);

function runReadbackScript(scriptName, args = []) {
  const result = spawnSync(
    process.execPath,
    [path.join(projectRoot, 'scripts', scriptName), ...args],
    {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 120_000,
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stderr, '');
  return result.stdout;
}

function withArtifactCopy(mutate, verify) {
  const tempRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'rf-w037-exact-set-'),
  );
  const outputDirectory = path.join(tempRoot, 'output');
  try {
    fs.cpSync(placementArtifactDirectory, outputDirectory, {
      recursive: true,
    });
    mutate?.(tempRoot, outputDirectory);
    return verify(tempRoot, outputDirectory);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

function assertBothVerifiersReject(
  label,
  mutate,
  assertCodes,
) {
  withArtifactCopy(mutate, (tempRoot, outputDirectory) => {
    const qaMismatches = verifyRfW037BrowserArtifacts(outputDirectory);
    const independentMismatches = verifyRfW037ArtifactDirectory(
      outputDirectory,
      { repositoryAudit: false },
    );
    assert.ok(
      qaMismatches.length > 0,
      `${label} QA verifier 未拒绝：${JSON.stringify({ tempRoot })}`,
    );
    assert.ok(
      independentMismatches.length > 0,
      `${label} 独立 verifier 未拒绝：${JSON.stringify({ tempRoot })}`,
    );
    assertCodes(
      qaMismatches.map((entry) => entry.code),
      independentMismatches.map((entry) => entry.code),
    );
  });
}

test('RF-W037 clean 9-file exact set passes default and explicit readback', () => {
  assert.deepEqual(parseRfW037BrowserArgs([]), {
    write: false,
    verify: false,
    regression: false,
    help: false,
  });
  assert.deepEqual(parseRfW037BrowserArgs(['--verify']), {
    write: false,
    verify: true,
    regression: false,
    help: false,
  });
  assert.deepEqual(parseRfW037BrowserArgs(['--w031-regression']), {
    write: false,
    verify: false,
    regression: true,
    help: false,
  });
  assert.deepEqual(parseRfW037VerifierArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW037VerifierArgs(['--verify']), { mode: 'verify' });
  assert.throws(
    () => parseRfW037BrowserArgs(['--write', '--verify']),
    /不能同时使用/u,
  );
  assert.throws(
    () => parseRfW037BrowserArgs(['--w031-regression', '--verify']),
    /不能与/u,
  );

  assert.deepEqual(verifyRfW037BrowserArtifacts(), []);
  assert.deepEqual(verifyRfW037ArtifactDirectory(), []);
  const qaDefault = runReadbackScript(
    'qa-rf-w037-water-runtime-material-placement-browser.mjs',
  );
  assert.match(qaDefault, /readback-match/u);
  assert.match(qaDefault, /assertions=13\/13/u);
  const independentDefault = runReadbackScript(
    'verify-rf-w037-water-runtime-material-placement.mjs',
  );
  assert.match(independentDefault, /readback-match/u);
  assert.match(independentDefault, /exactFiles=9/u);
  assert.match(independentDefault, /mismatches=0/u);
});

test('RF-W037 exact-set verifiers reject missing, extra, tampered, directory, failure, and junction cases', () => {
  withArtifactCopy(undefined, (_tempRoot, outputDirectory) => {
    assert.deepEqual(verifyRfW037BrowserArtifacts(outputDirectory), []);
    assert.deepEqual(
      verifyRfW037ArtifactDirectory(outputDirectory, {
        repositoryAudit: false,
      }),
      [],
    );
  });

  assertBothVerifiersReject(
    'missing report.md',
    (_tempRoot, outputDirectory) => {
      fs.rmSync(path.join(outputDirectory, 'report.md'));
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('exact-file-set-mismatch'));
      assert.ok(qaCodes.includes('file-missing'));
      assert.ok(independentCodes.includes('exact-file-set-mismatch'));
      assert.ok(independentCodes.includes('file-missing'));
    },
  );

  assertBothVerifiersReject(
    'extra file',
    (_tempRoot, outputDirectory) => {
      fs.writeFileSync(path.join(outputDirectory, 'extra.txt'), 'unexpected\n');
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('exact-file-set-mismatch'));
      assert.ok(independentCodes.includes('exact-file-set-mismatch'));
    },
  );

  assertBothVerifiersReject(
    'tampered report and PNG',
    (_tempRoot, outputDirectory) => {
      fs.appendFileSync(path.join(outputDirectory, 'report.json'), '\n');
      fs.appendFileSync(
        path.join(outputDirectory, 'zone499-opaque-water-on.png'),
        Buffer.from([0]),
      );
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('file-sha256-mismatch'));
      assert.ok(independentCodes.includes('file-sha256-mismatch'));
      assert.ok(independentCodes.includes('screenshot-sha256-mismatch'));
    },
  );

  assertBothVerifiersReject(
    'expected file replaced by directory',
    (_tempRoot, outputDirectory) => {
      const reportPath = path.join(outputDirectory, 'report.md');
      fs.rmSync(reportPath);
      fs.mkdirSync(reportPath);
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('non-regular-entry'));
      assert.ok(qaCodes.includes('report-markdown-unreadable'));
      assert.ok(independentCodes.includes('non-regular-entry'));
    },
  );

  assertBothVerifiersReject(
    'extra directory',
    (_tempRoot, outputDirectory) => {
      fs.mkdirSync(path.join(outputDirectory, 'unexpected-directory'));
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('exact-file-set-mismatch'));
      assert.ok(independentCodes.includes('exact-file-set-mismatch'));
    },
  );

  assertBothVerifiersReject(
    'sibling failure artifact',
    (tempRoot) => {
      fs.writeFileSync(
        path.join(tempRoot, 'rf-w037-browser-failure.json'),
        '{"status":"fail-closed"}\n',
      );
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('failure-artifact-present'));
      assert.ok(independentCodes.includes('failure-artifact-present'));
    },
  );

  withArtifactCopy(undefined, (tempRoot) => {
    const target = path.join(tempRoot, 'junction-target');
    const junction = path.join(tempRoot, 'output-junction');
    try {
      fs.cpSync(placementArtifactDirectory, target, { recursive: true });
      fs.symlinkSync(path.resolve(target), junction, 'junction');
      assert.ok(
        verifyRfW037BrowserArtifacts(junction)
          .some((entry) => entry.code === 'output-directory-is-symlink-or-junction'),
      );
      assert.ok(
        verifyRfW037ArtifactDirectory(junction, { repositoryAudit: false })
          .some((entry) => entry.code === 'output-directory-is-symlink-or-junction'),
      );
    } finally {
      fs.rmSync(junction, { recursive: true, force: true });
    }
  });

  assertBothVerifiersReject(
    'output path is regular file',
    (_tempRoot, outputDirectory) => {
      fs.rmSync(outputDirectory, { recursive: true, force: true });
      fs.writeFileSync(outputDirectory, 'not-a-directory\n');
    },
    (qaCodes, independentCodes) => {
      assert.ok(qaCodes.includes('output-path-is-not-directory'));
      assert.ok(independentCodes.includes('output-path-is-not-directory'));
    },
  );
});
