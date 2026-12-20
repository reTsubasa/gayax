import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
} from '../public/character-mesh-format.js';
import {
  buildCharacterModelRenderData,
  resolvePortalPlacement,
  resolvePortalWorldBounds,
  WORLD_CLIENT_UNIT_SCALE,
} from '../public/world-renderer.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  parseNif,
} from '../src/nif-format.js';
import {
  getPortalAssetManifest,
  getPortalAssetModel,
  getPortalAssetTexture,
  portalAssetSummary,
} from '../src/portal-assets.js';
import {
  importPortalAssets,
} from '../scripts/import-gayax-portal-assets.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-portal-assets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-portal-assets.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-portal-assets');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function assertNear(actual, expected, epsilon = 1e-4, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function assertGeometry(primitive, expectedVertexCount, expectedTriangleCount) {
  const { positions, normals, uvs, indices } = primitive.geometry;
  assert.equal(positions.length, expectedVertexCount * 3);
  assert.equal(normals.length, expectedVertexCount * 3);
  assert.equal(uvs.length, expectedVertexCount * 2);
  assert.equal(indices.length, expectedTriangleCount * 3);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(normals.every(Number.isFinite));
  assert.ok(uvs.every(Number.isFinite));
  assert.ok(indices.every((index) => index < expectedVertexCount));
  for (let index = 0; index < positions.length; index += 3) {
    const length = Math.hypot(
      normals[index],
      normals[index + 1],
      normals[index + 2],
    );
    assertNear(length, 1, 1e-5, `normal ${index / 3}`);
  }
}

test('NIF 解析器按需观察传送门控制器块，不污染全局默认块类型', () => {
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiGeomMorpherController'), false);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiMorphData'), false);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiUVController'), false);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiUVData'), false);

  const esBuffer = fs.readFileSync(
    path.join(archiveRoot, 'source', 'nif', 'es_portal.nif'),
  );
  const geBuffer = fs.readFileSync(
    path.join(archiveRoot, 'source', 'nif', 'ge_portal.nif'),
  );
  const esDefaultParsed = parseNif(esBuffer);
  assert.equal(esDefaultParsed.blockCount, 37);
  assert.throws(() => parseNif(geBuffer), /块表数量不匹配/);
  assert.throws(
    () => parseNif(geBuffer, {
      extraBlockTypes: ['NiGeomMorpherController', 'NiMorphData'],
    }),
    /块表数量不匹配/,
  );
  const geParsed = parseNif(geBuffer, {
    extraBlockTypes: ['NiUVController', 'NiUVData'],
  });
  assert.equal(geParsed.blockCount, 128);
  assert.equal(geParsed.typeCounts.NiUVController, 1);
  assert.equal(geParsed.typeCounts.NiUVData, 1);
  assert.throws(() => parseNif(esBuffer, { extraBlockTypes: 'NiMorphData' }), /数组/);
  assert.throws(() => parseNif(esBuffer, { extraBlockTypes: ['../NiNode'] }), /无效类型/);
});

test('原版传送门资源归档保留三包摘要、真实几何、纹理与证据边界', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  assert.equal(metadata.source, 'client-grs-portal-resources');
  assert.equal(manifest.output, 'imports/gayax-portal-assets.json');
  assert.deepEqual(metadata.summary, {
    packages: 3,
    sourceEntries: 26,
    sourceNifs: 5,
    sourcePngs: 10,
    sourceDds: 10,
    sourceTexts: 1,
    parsedModelNifs: 3,
    models: 3,
    modelsWithPrimitives: 2,
    primitives: 4,
    vertexCount: 991,
    triangleCount: 1210,
    textures: 5,
    sourceShapes: 44,
    sourceVertices: 9301,
    sourceTriangles: 1448,
    skippedShapes: 40,
  });
  assert.deepEqual(
    metadata.packages.map((entry) => ({
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
    })),
    [
      {
        path: 'Resource/TObjects/noconvert.grs',
        bytes: 874798,
        sha256: 'a45bd8ad9fa6f14350eebb9e091b3386b448e6ef70ec87997d3b8531f5efa1d5',
      },
      {
        path: 'Resource/TObjects/noconvert_png.grs',
        bytes: 83393,
        sha256: 'b900651666f1a47a2affb192999017a64939ed0e52c7bd2a6ccedf2d68c6dc81',
      },
      {
        path: 'Resource/TObjects/noconvert_dds.grs',
        bytes: 156330,
        sha256: '8c3eb086a6e77bbb1211880bc26b31b968eddab47ed72e269ab50d74624f6238',
      },
    ],
  );
  assert.equal(metadata.sourceAssets.text[0].text.trimEnd().endsWith('#'), true);
  assert.deepEqual(
    metadata.sourceAssets.text[0].lines
      .filter((line) => line.index !== null)
      .map((line) => [line.index, line.file, line.flag]),
    [
      [0, 'el_portal.NIF', 'ani'],
      [1, 'es_portal.NIF', 'ani'],
      [2, 'ge_portal.NIF', 'ani'],
      [3, 'portal_1.NIF', 'ani'],
      [4, 'ge_fire02.NIF', 'ani'],
    ],
  );
  assert.equal(metadata.evidence.selection.exactPortalAnchor, 'es_portal');
  assert.equal(metadata.evidence.selection.webDerivedGate, 'ge_portal');
  assert.equal(metadata.evidence.selection.source, 'web-replica-temporary');
  assert.match(metadata.evidence.selection.boundary, /Portal 表没有 NIF/);
  assert.match(metadata.evidence.dynamicBoundary, /尚未转成浏览器动画/);
  assert.equal(metadata.evidence.pngDdsPolicy.includes('一一对应'), true);

  const esMetadata = metadata.models.find((entry) => entry.id === 'es_portal');
  const geMetadata = metadata.models.find((entry) => entry.id === 'ge_portal');
  const portal1Metadata = metadata.models.find(
    (entry) => entry.id === 'portal_1',
  );
  assert.ok(esMetadata);
  assert.ok(geMetadata);
  assert.ok(portal1Metadata);
  assert.equal(esMetadata.meshSource, 'client-noconvert-static-model');
  assert.equal(esMetadata.placementSource, 'web-replica-temporary');
  assert.equal(esMetadata.originalJoinStatus, 'not-evidenced');
  assert.equal(esMetadata.animationStatus, 'static-only');
  assert.equal(esMetadata.dynamicAnimationStatus, 'unresolved');
  assert.deepEqual(
    esMetadata.unresolvedBlockTypes.map((entry) => entry.type).sort(),
    ['NiKeyframeController', 'NiKeyframeData'],
  );
  assert.deepEqual(
    geMetadata.unresolvedBlockTypes.map((entry) => entry.type).sort(),
    ['NiUVController', 'NiUVData'],
  );
  assert.equal(esMetadata.runtimePlacement.scale, 0.067);
  assert.equal(esMetadata.runtimePlacement.yawRadians, 0);
  assert.equal(geMetadata.runtimePlacement.scale, 0.05);
  assertNear(geMetadata.runtimePlacement.yawRadians, Math.PI / 2);
  assert.equal(portal1Metadata.metadataOnly, true);
  assert.equal(portal1Metadata.packageKind, 'portal1-metadata-only');
  assert.equal(portal1Metadata.runtimeStatus, 'blocked-metadata-only');
  assert.equal(portal1Metadata.runtimeEligibility, 'blocked');
  assert.equal(portal1Metadata.runtimeExecutionClaim, false);
  assert.equal(portal1Metadata.animationStatus, 'metadata-only-runtime-blocked');
  assert.equal(portal1Metadata.originalJoinStatus, 'e165-static-direct-binding-evidenced');
  assert.equal(portal1Metadata.runtimePlacement, null);
  assert.equal(portal1Metadata.bounds, null);
  assert.deepEqual(
    portal1Metadata.directGateBindings.map((binding) => [
      binding.gateCode,
      binding.zoneId,
      binding.destinationZoneId,
      binding.routeZpid,
      binding.tobKey,
      binding.runtimeStatus,
    ]),
    [
      ['G09', 199, 299, 43, 'z103:411', 'blocked'],
      ['G15', 299, 199, 44, 'z203:28', 'blocked'],
      ['G19', 299, 399, 49, 'z203:453', 'blocked'],
      ['G24', 399, 299, 50, 'z303:75', 'blocked'],
    ],
  );

  const esPackage = readJson(
    path.join(archiveRoot, 'models', 'es_portal.json'),
  );
  const gePackage = readJson(
    path.join(archiveRoot, 'models', 'ge_portal.json'),
  );
  const portal1Package = readJson(
    path.join(archiveRoot, 'models', 'portal_1.json'),
  );
  assert.equal(esPackage.format, 'gayax-static-mesh-v1');
  assert.equal(gePackage.format, 'gayax-static-mesh-v1');
  assert.equal(esPackage.category, 'portal');
  assert.equal(gePackage.category, 'portal');
  assert.equal(esPackage.dynamicAnimationStatus, 'unresolved');
  assert.equal(gePackage.dynamicAnimationStatus, 'unresolved');
  assert.equal(portal1Package.metadataOnly, true);
  assert.equal(portal1Package.packageKind, 'portal1-metadata-only');
  assert.equal(portal1Package.runtimeStatus, 'blocked-metadata-only');
  assert.equal(portal1Package.runtimeReady, false);
  assert.equal(portal1Package.renderingEnabled, false);
  assert.equal(portal1Package.particlePlaybackEnabled, false);
  assert.deepEqual(portal1Package.staticRenderable, {
    status: 'metadata-only-runtime-blocked',
    primitiveCount: 0,
    triangleCount: 0,
    vertexCount: 0,
  });
  assert.equal(portal1Package.source.collisionCandidate.blockIndex, 8);
  assert.equal(portal1Package.source.collisionCandidate.vertexCount, 4);
  assert.equal(portal1Package.source.collisionCandidate.triangleCount, 2);
  assert.equal(portal1Package.source.collisionCandidate.renderable, false);
  assert.equal(
    portal1Package.source.collisionCandidate.role,
    'collision-candidate-diagnostic-only',
  );
  assert.equal(portal1Package.particleSystem.slotCount, 8060);
  assert.equal(portal1Package.particleSystem.activeParticleCount, 1279);
  assert.equal(portal1Package.particleSystem.runtimeStatus, 'open');
  assert.equal(portal1Package.controller.blockIndex, 17);
  assert.equal(portal1Package.controller.payloadBytes, 322554);
  assert.equal(portal1Package.controller.runtimeStatus, 'open');
  assert.equal(portal1Package.growFade.blockIndex, 18);
  assert.equal(portal1Package.growFade.targetRef, 17);
  assert.equal(portal1Package.growFade.runtimeStatus, 'open');
  assert.equal(
    Object.values(portal1Package.runtimeBoundaries).includes(false),
    true,
  );
  assert.equal(
    Object.entries(portal1Package.runtimeBoundaries)
      .filter(([key]) => key !== 'runtimeExecutionClaim')
      .every(([, value]) => value === 'open-runtime-unobserved'),
    true,
  );
  assert.deepEqual(portal1Package.claims, {
    visible: false,
    animated: false,
    collisionClosed: false,
    eventClosed: false,
    landingClosed: false,
    reconnectClosed: false,
  });

  const esDecoded = decodeCharacterModelPackage(esPackage);
  const geDecoded = decodeCharacterModelPackage(gePackage);
  const portal1Decoded = decodeCharacterModelPackage(portal1Package);
  assert.equal(portal1Decoded.lods.length, 1);
  assert.equal(portal1Decoded.lods[0].primitives.length, 0);
  assert.equal(portal1Decoded.materials.length, 0);
  assert.equal(portal1Decoded.textures.length, 1);
  assert.equal(portal1Decoded.textures[0].fileName, 'portal_1_00.png');
  assert.equal(esDecoded.lods[0].primitives.length, 2);
  assert.equal(geDecoded.lods[0].primitives.length, 2);
  const esVertices = esDecoded.lods[0].primitives
    .reduce((sum, primitive) => sum + primitive.geometry.positions.length / 3, 0);
  const geVertices = geDecoded.lods[0].primitives
    .reduce((sum, primitive) => sum + primitive.geometry.positions.length / 3, 0);
  const esTriangles = esDecoded.lods[0].primitives
    .reduce((sum, primitive) => sum + primitive.geometry.indices.length / 3, 0);
  const geTriangles = geDecoded.lods[0].primitives
    .reduce((sum, primitive) => sum + primitive.geometry.indices.length / 3, 0);
  assert.equal(esVertices, 494);
  assert.equal(esTriangles, 428);
  assert.equal(geVertices, 497);
  assert.equal(geTriangles, 782);
  for (const primitive of esDecoded.lods[0].primitives) {
    const expectedVertices = primitive.textureId === 'es_portal_00' ? 56 : 438;
    const expectedTriangles = primitive.textureId === 'es_portal_00' ? 52 : 376;
    assertGeometry(primitive, expectedVertices, expectedTriangles);
  }
  for (const primitive of geDecoded.lods[0].primitives) {
    const expectedVertices = primitive.textureId === 'ge_portal_00' ? 28 : 469;
    const expectedTriangles = primitive.textureId === 'ge_portal_00' ? 26 : 756;
    assertGeometry(primitive, expectedVertices, expectedTriangles);
  }
  const esRenderData = buildCharacterModelRenderData(esDecoded, {
    includeAllPrimitives: true,
  });
  const geRenderData = buildCharacterModelRenderData(geDecoded, {
    includeAllPrimitives: true,
  });
  assert.equal(esRenderData.vertexCount, 494);
  assert.equal(esRenderData.triangleCount, 428);
  assert.equal(esRenderData.textures.length, 2);
  assert.equal(esRenderData.batches.length, 2);
  assert.equal(esRenderData.runtimePlacement.scale, 0.067);
  assert.equal(geRenderData.vertexCount, 497);
  assert.equal(geRenderData.triangleCount, 782);
  assert.equal(geRenderData.textures.length, 2);
  assert.equal(geRenderData.batches.length, 2);
  const esBlended = esRenderData.batches.find((batch) => batch.alphaBlend);
  const esOpaque = esRenderData.batches.find((batch) => !batch.alphaBlend);
  assert.equal(esBlended.texture.fileName, 'es_portal_00.png');
  assert.equal(esBlended.texture.kind, 'portal');
  assert.equal(esBlended.alphaCutoff, 0);
  assert.equal(esOpaque.texture.fileName, 'es_portal_01.png');
  const geBlended = geRenderData.batches.find((batch) => batch.alphaBlend);
  const geOpaque = geRenderData.batches.find((batch) => !batch.alphaBlend);
  assert.equal(geBlended.texture.fileName, 'ge_portal_00.png');
  assert.equal(geBlended.doubleSided, true);
  assert.equal(geOpaque.texture.fileName, 'ge_portal_01.png');

  assertNear(esMetadata.bounds.size[0], 2401.83118, 0.001);
  assertNear(esMetadata.bounds.size[1], 2381.35876, 0.001);
  assertNear(esMetadata.bounds.size[2], 205.71427, 0.001);
  assertNear(geMetadata.bounds.size[0], 1268.14856, 0.001);
  assertNear(geMetadata.bounds.size[1], 3566.70618, 0.001);
  assertNear(geMetadata.bounds.size[2], 4906.69434, 0.001);

  assert.equal(WORLD_CLIENT_UNIT_SCALE, 0.05);
  const esPlacement = resolvePortalPlacement(
    { exactAnchor: true },
    esMetadata.bounds,
    esMetadata.runtimePlacement,
  );
  assert.equal(esPlacement.sourceScale, 0.067);
  assert.equal(esPlacement.clientUnitScale, WORLD_CLIENT_UNIT_SCALE);
  assertNear(esPlacement.scale, 0.00335, 1e-9);
  const esWorldBounds = resolvePortalWorldBounds(
    { x: 0, y: 0 },
    0,
    esMetadata.bounds,
    esPlacement,
  );
  assertNear(esWorldBounds.size[1], 7.977536, 0.01);
  assertNear(esWorldBounds.max[1] - esWorldBounds.min[1], 7.977536, 0.01);
  assertNear(esWorldBounds.min[1], 0, 1e-6);

  const gePlacement = resolvePortalPlacement(
    { exactAnchor: false },
    geMetadata.bounds,
    geMetadata.runtimePlacement,
  );
  assert.equal(gePlacement.sourceScale, 0.05);
  assert.equal(gePlacement.clientUnitScale, WORLD_CLIENT_UNIT_SCALE);
  assertNear(gePlacement.scale, 0.0025, 1e-9);
  const geWorldBounds = resolvePortalWorldBounds(
    { x: 0, y: 0 },
    0,
    geMetadata.bounds,
    gePlacement,
  );
  assertNear(geWorldBounds.size[1], 8.916765, 0.01);
  assertNear(geWorldBounds.max[1] - geWorldBounds.min[1], 8.916765, 0.01);
  assertNear(geWorldBounds.min[1], 0, 1e-6);

  assert.equal(metadata.textures.length, 5);
  assert.deepEqual(
    metadata.textures.map((texture) => [
      texture.fileName,
      texture.width,
      texture.height,
    ]),
    [
      ['es_portal_00.png', 128, 128],
      ['es_portal_01.png', 64, 64],
      ['ge_portal_00.png', 64, 64],
      ['ge_portal_01.png', 64, 64],
      ['portal_1_00.png', 64, 64],
    ],
  );
  for (const texture of metadata.textures) {
    const archiveTexture = fs.readFileSync(
      path.join(projectRoot, texture.path),
    );
    assert.equal(archiveTexture.length, texture.bytes);
    assert.equal(sha256(archiveTexture), texture.sha256);
    assert.deepEqual(
      [...archiveTexture.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );
    assert.ok(texture.ddsCounterpart.endsWith('.dds'));
  }
  for (const source of [
    ...metadata.sourceAssets.nif,
    ...metadata.sourceAssets.png,
    ...metadata.sourceAssets.dds,
  ]) {
    const bytes = fs.readFileSync(path.join(projectRoot, source.path));
    assert.equal(bytes.length, source.bytes);
    assert.equal(sha256(bytes), source.sha256);
  }
  assert.equal(manifest.counts.models, 3);
  assert.equal(manifest.counts.textures, 5);
  assert.equal(manifest.counts.primitives, 4);
  assert.equal(manifest.counts.vertices, 991);
  assert.equal(manifest.counts.triangles, 1210);
});

test('传送门导入器在临时输出目录中可确定性重跑并生成字节一致归档', () => {
  const firstRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-portal-a-'));
  const secondRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-portal-b-'));
  try {
    const first = importPortalAssets({ clientDir, outputRoot: firstRoot });
    const second = importPortalAssets({ clientDir, outputRoot: secondRoot });
    assert.deepEqual(first.metadata, second.metadata);
    assert.deepEqual(first.manifest, second.manifest);
    const relativeFiles = [
      'imports/gayax-portal-assets.json',
      'imports/gayax-portal-assets.manifest.json',
      'imports/gayax-portal-assets/models/es_portal.json',
      'imports/gayax-portal-assets/models/ge_portal.json',
      'imports/gayax-portal-assets/models/portal_1.json',
      'imports/gayax-portal-assets/textures/es_portal_00.png',
      'imports/gayax-portal-assets/textures/es_portal_01.png',
      'imports/gayax-portal-assets/textures/ge_portal_00.png',
      'imports/gayax-portal-assets/textures/ge_portal_01.png',
      'imports/gayax-portal-assets/textures/portal_1_00.png',
      'imports/gayax-portal-assets/source/nif/es_portal.nif',
      'imports/gayax-portal-assets/source/nif/ge_portal.nif',
      'imports/gayax-portal-assets/source/nif/portal_1.nif',
    ];
    for (const relativePath of relativeFiles) {
      const left = fs.readFileSync(path.join(firstRoot, relativePath));
      const right = fs.readFileSync(path.join(secondRoot, relativePath));
      assert.deepEqual(left, right, relativePath);
      const formal = fs.readFileSync(path.join(projectRoot, relativePath));
      assert.deepEqual(left, formal, `formal archive ${relativePath}`);
    }
    assert.equal(
      firstRoot === secondRoot,
      false,
    );
  } finally {
    fs.rmSync(firstRoot, { recursive: true, force: true });
    fs.rmSync(secondRoot, { recursive: true, force: true });
  }
});

test('传送门资源服务仅读取白名单模型与纹理', () => {
  const manifest = getPortalAssetManifest();
  assert.equal(manifest.source, 'client-grs-portal-resources');
  assert.deepEqual(manifest.models.map((model) => model.id), [
    'es_portal',
    'ge_portal',
    'portal_1',
  ]);
  assert.equal(portalAssetSummary().status, 'ready');
  assert.equal(portalAssetSummary().summary.models, 3);

  for (const id of ['es_portal', 'ge_portal', 'portal_1', 'ES_PORTAL']) {
    const model = getPortalAssetModel(id);
    assert.ok(model);
    assert.equal(model.contentType, 'application/json; charset=utf-8');
    assert.ok(model.bytes > 10_000);
  }
  for (const fileName of [
    'es_portal_00.png',
    'es_portal_01.png',
    'ge_portal_00.png',
    'ge_portal_01.png',
    'portal_1_00.png',
  ]) {
    const texture = getPortalAssetTexture(fileName);
    assert.ok(texture);
    assert.equal(texture.contentType, 'image/png');
    assert.ok(texture.bytes > 1_000);
  }
  for (const invalid of [
    '../models/es_portal.json',
    'el_portal',
    'es_portal.json',
    null,
  ]) {
    assert.equal(getPortalAssetModel(invalid), null);
  }
  for (const invalid of [
    '../textures/es_portal_00.png',
    'el_portal_00.png',
    'ge_fire02_00.png',
    'es_portal_02.png',
    null,
  ]) {
    assert.equal(getPortalAssetTexture(invalid), null);
  }
});
