import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import { buildCharacterModelRenderData } from '../public/world-renderer.js';
import { parsePngHeader } from '../src/client-map-format.js';
import {
  ETC_ZONE_ASSET_IDS,
  getEtcZoneAssetManifest,
  getEtcZoneAuxiliaryNif,
  getEtcZoneNif,
  getEtcZoneRaw,
  getEtcZoneScene,
  getEtcZoneTexture,
  etcZoneAssetSummary,
} from '../src/etc-zone-assets.js';
import {
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import {
  ETC_ZONE_EXTRA_BLOCK_TYPES,
  ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
  analyzeEtcRawHeight,
  importEtcZoneAssets,
} from '../scripts/import-gayax-etc-zones.js';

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
const metadataPath = path.join(projectRoot, 'imports', 'gayax-etc-zones.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-etc-zones.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-etc-zones');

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

test('NIF 解析器支持真实 TriStrips、TriStripsData 与 UV 控制器块', () => {
  const v220 = fs.readFileSync(
    path.join(archiveRoot, 'source', 'nif', 'v220.nif'),
  );
  assert.throws(() => parseNif(v220), /块表数量不匹配/);
  const parsed = parseNif(v220, {
    extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
  });
  assert.equal(parsed.blockCount, 16);
  assert.equal(parsed.typeCounts.NiTriStrips, 4);
  assert.equal(parsed.typeCounts.NiTriStripsData, 4);
  assert.equal(parsed.shapes.length, 4);
  assert.equal(parsed.geometries.length, 4);
  const lods = collectSceneLods(parsed);
  assert.equal(lods.length, 1);
  assert.equal(lods[0].shapes.length, 4);
  const first = lods[0].shapes[0];
  assert.equal(first.texturing, null);
  assert.equal(first.material.name, 'dummy');
  const geometry = first.geometry;
  assert.equal(geometry.vertexCount, 1681);
  assert.equal(geometry.triangleCount, 4638);
  assert.equal(geometry.trianglePointCount, 13914);
  assert.equal(geometry.stripCount, 1);
  assert.deepEqual(geometry.stripLengths, [4640]);
  assert.equal(geometry.indices.length, 13914);
  assert.deepEqual(Array.from(geometry.indices.slice(0, 9)), [
    0, 1, 2,
    1, 2, 2,
    2, 2, 3,
  ]);
  assertNear(geometry.positions[0], -30000.00195, 0.01, 'position[0]');
  assertNear(geometry.positions[1], 32000.00195, 0.01, 'position[1]');
  assert.deepEqual(Array.from(geometry.normals.slice(0, 3)), [0, 0, 1]);
  assert.deepEqual(
    first.worldMatrix.slice(3, 4).concat(
      first.worldMatrix.slice(7, 8),
      first.worldMatrix.slice(11, 12),
    ).map((value) => Math.round(value)),
    [-30000, 160000, -9243],
  );

  const z120 = fs.readFileSync(
    path.join(archiveRoot, 'source', 'nif', 'z120.nif'),
  );
  const parsedZ120 = parseNif(z120, {
    extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
  });
  const controller = parsedZ120.blocks[398];
  assert.equal(controller.type, 'NiUVController');
  assert.equal(controller.parsed, true);
  assert.equal(controller.targetRef, 397);
  assert.equal(controller.dataRef, 401);
  assert.equal(controller.flags, 12);
  assertNear(controller.frequency, 1, 1e-6, 'uv frequency');
  assertNear(controller.endTime, 16.6666679, 1e-5, 'uv endTime');
  const uvData = parsedZ120.blocks[401];
  assert.equal(uvData.type, 'NiUVData');
  assert.equal(uvData.keyGroupCount, 4);
  assert.equal(uvData.nonEmptyKeyGroupCount, 1);
  assert.equal(uvData.totalKeyCount, 2);
  assert.deepEqual(uvData.keyGroups[1].values.map(
    (values) => values.map((value) => (Object.is(value, -0) ? 0 : value)),
  ), [
    [0, 0, 0, -0.5],
    [16.666667938232422, -0.5, -0.5000000596046448, 0],
  ]);
  const z220 = parseNif(
    fs.readFileSync(path.join(archiveRoot, 'source', 'nif', 'z220.nif')),
    {
      extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
    },
  );
  assert.equal(z220.typeCounts.NiTriStripsData, 2323);
  assert.equal(z220.geometries.filter((entry) => entry.hasVertexColors).length, 117);
  assert.deepEqual(
    Object.fromEntries(
      [0, 1, 2].map((uvCount) => [
        uvCount,
        z220.geometries.filter((entry) => entry.uvSetCount === uvCount).length,
      ]),
    ),
    { 0: 1873, 1: 420, 2: 30 },
  );
  assert.ok(collectSceneLods(z220)[0].shapes.every(
    (shape) => shape.textureInfo.base === null || shape.textureInfo.base.file,
  ));
});

test('真实 etc 归档保留哈希、缺失边界、DDS 回退与 raw 非权威标记', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  assert.equal(metadata.status, 'ready');
  assert.equal(metadata.source, 'client-grs-etc-zone-resources');
  assert.deepEqual(metadata.summary, {
    packages: 3,
    packageEntries: 515,
    sourceEntries: 94,
    zoneNifs: 4,
    auxiliaryNifs: 2,
    archivedNifs: 6,
    archivedRaws: 3,
    referencedSourceTextures: 85,
    originalPngEntries: 78,
    ddsFallbackEntries: 7,
    runtimeTextures: 85,
    ddsDerivedTextures: 7,
    missingOriginalPngs: 7,
    unresolvedTextureRefs: 0,
    zones: 4,
    zonesWithPrimitives: 4,
    primitives: 999,
    vertexCount: 190792,
    triangleCount: 269208,
    textures: 85,
    sourceShapes: 5492,
    sourceVertices: 266587,
    sourceTriangles: 364757,
    skippedShapes: 4493,
    uvControllers: 19,
  });
  assert.deepEqual(
    metadata.packages.map(({ path: packagePath, bytes, sha256: hash }) => ({
      path: packagePath,
      bytes,
      sha256: hash,
    })),
    [
      {
        path: 'Resource/Zone/etc.grs',
        bytes: 93685772,
        sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
      },
      {
        path: 'Resource/Zone/etc_png.grs',
        bytes: 7032078,
        sha256: 'de6b943f6e2c86badc251f33adb883ecddec4228d68866d69301ba29f107639a',
      },
      {
        path: 'Resource/Zone/etc_dds.grs',
        bytes: 11148360,
        sha256: 'b0a93b6e7e17597b2df485c6eb412d141da67e832ecfe8ec99a1345087536578',
      },
    ],
  );

  const nifHashes = Object.fromEntries(
    metadata.sourceAssets.nif.map((entry) => [entry.entryName, entry.sha256]),
  );
  assert.equal(
    nifHashes['/z120.NIF'],
    '8f40615974af6357c6ab3c229f904ac0078992d987c10a7b1cfefe828381fe3e',
  );
  assert.equal(
    nifHashes['/z220.NIF'],
    'c0357a575cf5e1b789083fb1694bac8a99021d6ee75ac2790e0e1bd4f7201187',
  );
  assert.equal(
    nifHashes['/z320.NIF'],
    '8510e79d9e624d287ed1605607a00b048dd8aced080811b083a5855fccc3a1f0',
  );
  assert.equal(
    nifHashes['/z520.NIF'],
    '9fc97de30c734e55292e58da82904956e187d5cbbc2890b44d711557323a7ce3',
  );
  assert.equal(
    nifHashes['/v220.NIF'],
    'c792fca1dbe686cb0778b0aecd9ae5a6585422054b3698b05f7490213129b807',
  );
  assert.equal(
    nifHashes['/v520.NIF'],
    '46537c14578fa5c8d72c720da66be7fb8ef8b3e1675258ac13a025bcda91db66',
  );
  const rawHashes = Object.fromEntries(
    metadata.sourceAssets.raw.map((entry) => [entry.entryName, entry.sha256]),
  );
  assert.equal(
    rawHashes['/v220.raw'],
    '3aed8cd22bef7213aebeabcb1abcb08123270f5939af0a39f1bb4664454d372b',
  );
  assert.equal(
    rawHashes['/v320.raw'],
    '9370c4aa730e112de03ecca0e499155dcf49be5d635874f36dc8c991ed91e1bd',
  );
  assert.equal(
    rawHashes['/v520.raw'],
    'e05ee7a5dab298fdbf02502e27c62ac0bf70a580e17a95f4c53a172daa980dff',
  );
  assert.deepEqual(metadata.missing.sourceEntries, [
    {
      entryName: '/v120.raw',
      reason: 'not-present-in-etc.grs',
      role: 'zone-raw',
      zoneId: '120',
    },
  ]);
  assert.deepEqual(
    metadata.missing.originalPngEntries.map((entry) => [
      entry.fileName,
      entry.resolvedBy,
    ]),
    [
      ['z520_04.png', '/z520_04.dds'],
      ['z520_05.png', '/z520_05.dds'],
      ['z520_06.png', '/z520_06.dds'],
      ['z520_07.png', '/z520_07.dds'],
      ['z520_08.png', '/z520_08.dds'],
      ['z520_09.png', '/z520_09.dds'],
      ['z520_10.png', '/z520_10.dds'],
    ],
  );
  assert.deepEqual(metadata.missing.unresolvedTextures, []);
  for (const raw of metadata.sourceAssets.raw) {
    assert.equal(raw.heightProbe.width, 641);
    assert.equal(raw.heightProbe.height, 641);
    assert.equal(raw.heightProbe.coordinateAlignment, 'unverified');
    assert.equal(raw.heightProbe.authoritativeCollision, false);
    const bytes = fs.readFileSync(path.join(projectRoot, raw.path));
    assert.equal(bytes.length, raw.bytes);
    assert.equal(sha256(bytes), raw.sha256);
  }
  const derived = metadata.textures.filter((texture) => texture.derivedFromDds);
  assert.equal(derived.length, 7);
  for (const texture of derived) {
    assert.equal(texture.sourceKind, 'dds-to-png');
    assert.equal(texture.zoneIds.includes('520'), true);
    const png = fs.readFileSync(path.join(projectRoot, texture.path));
    const dds = fs.readFileSync(path.join(projectRoot, texture.sourcePath));
    assert.equal(sha256(png), texture.sha256);
    assert.equal(sha256(dds), texture.sourceDdsSha256);
    assert.deepEqual(parsePngHeader(png, texture.fileName), {
      width: texture.width,
      height: texture.height,
      bitDepth: texture.bitDepth,
      colorType: texture.colorType,
      compression: 0,
      filter: 0,
      interlace: 0,
    });
  }
  for (const source of metadata.sourceAssets.textures.filter(
    (entry) => entry.sourceKind === 'png',
  )) {
    const bytes = fs.readFileSync(path.join(projectRoot, source.path));
    assert.equal(bytes.length, source.bytes);
    assert.equal(sha256(bytes), source.sha256);
  }
  assert.equal(manifest.output, 'imports/gayax-etc-zones.json');
  assert.equal(manifest.outputSha256, sha256(fs.readFileSync(metadataPath)));
  assert.equal(manifest.outputBytes, fs.statSync(metadataPath).size);
  assert.equal(manifest.counts.primitives, 999);
  assert.equal(manifest.counts.vertices, 190792);
  assert.equal(manifest.counts.triangles, 269208);
  assert.equal(metadata.zones.find((zone) => zone.id === 'z520').rawStatus,
    'archived-in-unverified-coordinate-space');
  assert.equal(metadata.zones.find((zone) => zone.id === 'z120').rawStatus,
    'source-entry-missing');
});

test('四个室内场景 JSON 可由现有 WebGL 网格契约解码并正确引用贴图', () => {
  const metadata = readJson(metadataPath);
  const expected = [
    ['z120', 62, 21012, 20127, 13, 15, 'NiTriShape', 4],
    ['z220', 559, 94629, 182625, 51, 53, 'NiTriStrips', 10],
    ['z320', 231, 58877, 54976, 5, 6, 'NiTriShape', 4],
    ['z520', 147, 16274, 11480, 9, 11, 'NiTriShape', 1],
  ];
  for (const [
    id,
    primitiveCount,
    vertexCount,
    triangleCount,
    usedTextures,
    sourceTextures,
    shapeType,
    uvControllerCount,
  ] of expected) {
    const zone = metadata.zones.find((entry) => entry.id === id);
    const modelPath = path.join(projectRoot, zone.output);
    const bytes = fs.readFileSync(modelPath);
    assert.equal(bytes.length, zone.bytes);
    assert.equal(sha256(bytes), zone.sha256);
    const modelPackage = readJson(modelPath);
    assert.equal(modelPackage.schema, 1);
    assert.equal(modelPackage.format, 'gayax-static-mesh-v1');
    assert.equal(modelPackage.zoneSceneSchema, 1);
    assert.equal(modelPackage.category, 'etc-zone');
    assert.equal(modelPackage.zoneId, id.slice(1));
    assert.equal(modelPackage.animationStatus, 'static-only');
    assert.equal(modelPackage.dynamicAnimationStatus, 'unresolved');
    assert.equal(modelPackage.source.uvControllers.length, uvControllerCount);
    assert.equal(modelPackage.source.sourceTextureFiles.length, sourceTextures);
    const decoded = decodeCharacterModelPackage(modelPackage);
    assert.equal(decoded.lods.length, 1);
    assert.equal(decoded.lods[0].primitives.length, primitiveCount);
    let vertices = 0;
    let triangles = 0;
    const sceneTextureIds = new Set(decoded.textures.map((texture) => texture.id));
    for (const primitive of decoded.lods[0].primitives) {
      const validated = validatePrimitiveGeometry(primitive, primitive.geometry);
      vertices += validated.vertexCount;
      triangles += validated.triangleCount;
      assert.equal(primitive.shapeType, shapeType);
      assert.equal(primitive.geometryType,
        shapeType === 'NiTriStrips' ? 'tri-strips' : 'triangles');
      assert.equal(sceneTextureIds.has(primitive.textureId), true);
      assert.ok(primitive.texture.width > 0 && primitive.texture.height > 0);
      assert.equal(fs.existsSync(path.join(projectRoot, primitive.texture.path)), true);
      assert.equal(primitive.uvSet, 0);
      assert.equal(primitive.uvFlipY, false);
      const { positions, normals, uvs } = primitive.geometry;
      for (let index = 0; index < positions.length; index += 3) {
        assertNear(
          Math.hypot(normals[index], normals[index + 1], normals[index + 2]),
          1,
          1e-5,
          `${id} normal ${index / 3}`,
        );
      }
      assert.equal(uvs.length, (positions.length / 3) * 2);
    }
    assert.equal(vertices, vertexCount);
    assert.equal(triangles, triangleCount);
    assert.equal(modelPackage.summary.primitiveCount, primitiveCount);
    assert.equal(modelPackage.summary.vertexCount, vertexCount);
    assert.equal(modelPackage.summary.triangleCount, triangleCount);
    assert.equal(modelPackage.summary.usedTextureCount, usedTextures);
    const renderData = buildCharacterModelRenderData(modelPackage, {
      includeAllPrimitives: true,
    });
    assert.equal(renderData.primitiveCount, primitiveCount);
    assert.equal(renderData.vertexCount, vertexCount);
    assert.equal(renderData.triangleCount, triangleCount);
    assert.equal(renderData.textures.length, usedTextures);
    assert.ok(renderData.batches.every((batch) => batch.vertexCount <= 65535));
  }
  assert.equal(analyzeEtcRawHeight(
    fs.readFileSync(path.join(archiveRoot, 'source', 'raw', 'v220.raw')),
    'test',
  ).nonZeroSamples, 65596);
});

test('etc 室内场景导入可确定性重跑且临时输出与正式归档字节一致', () => {
  const firstRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-etc-a-'));
  const secondRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-etc-b-'));
  try {
    const first = importEtcZoneAssets({ clientDir, outputRoot: firstRoot });
    const second = importEtcZoneAssets({ clientDir, outputRoot: secondRoot });
    assert.deepEqual(first.metadata, second.metadata);
    assert.deepEqual(first.manifest, second.manifest);
    const formalMetadata = readJson(metadataPath);
    const formalManifest = readJson(manifestPath);
    assert.deepEqual(first.metadata, formalMetadata);
    assert.deepEqual(first.manifest, formalManifest);
    const relativeFiles = [
      'imports/gayax-etc-zones.json',
      'imports/gayax-etc-zones.manifest.json',
      'imports/gayax-etc-zones/models/z120.json',
      'imports/gayax-etc-zones/models/z220.json',
      'imports/gayax-etc-zones/models/z320.json',
      'imports/gayax-etc-zones/models/z520.json',
      'imports/gayax-etc-zones/source/nif/z120.nif',
      'imports/gayax-etc-zones/source/nif/v220.nif',
      'imports/gayax-etc-zones/source/raw/v220.raw',
      'imports/gayax-etc-zones/source/png/z120_00.png',
      'imports/gayax-etc-zones/source/dds/z520_04.dds',
      'imports/gayax-etc-zones/textures/z120_00.png',
      'imports/gayax-etc-zones/textures/z520_04.png',
    ];
    for (const relativePath of relativeFiles) {
      const firstBytes = fs.readFileSync(path.join(firstRoot, relativePath));
      const secondBytes = fs.readFileSync(path.join(secondRoot, relativePath));
      const formalBytes = fs.readFileSync(path.join(projectRoot, relativePath));
      assert.deepEqual(firstBytes, secondBytes, relativePath);
      assert.deepEqual(firstBytes, formalBytes, `formal ${relativePath}`);
    }
  } finally {
    fs.rmSync(firstRoot, { recursive: true, force: true });
    fs.rmSync(secondRoot, { recursive: true, force: true });
  }
});

test('室内场景读取模块只返回白名单中的场景、NIF、RAW 与贴图', () => {
  const manifest = getEtcZoneAssetManifest();
  assert.equal(manifest.source, 'client-grs-etc-zone-resources');
  assert.deepEqual(ETC_ZONE_ASSET_IDS, ['120', '220', '320', '520']);
  const summary = etcZoneAssetSummary();
  assert.equal(summary.status, 'ready');
  assert.equal(summary.summary.zones, 4);
  assert.equal(summary.summary.primitives, 999);
  assert.equal(summary.missing.originalPngEntries.length, 7);

  for (const id of ['120', 'z220', 'Z320.NIF', '520']) {
    const scene = getEtcZoneScene(id);
    assert.ok(scene);
    assert.equal(scene.contentType, 'application/json; charset=utf-8');
    assert.ok(scene.bytes > 1_000_000);
    const nif = getEtcZoneNif(id);
    assert.ok(nif);
    assert.equal(nif.contentType, 'application/octet-stream');
    assert.ok(nif.bytes > 1_000_000);
  }
  assert.equal(getEtcZoneAuxiliaryNif('v220.nif').bytes, 200018);
  assert.equal(getEtcZoneAuxiliaryNif('/v520.NIF').bytes, 125826);
  for (const fileName of ['v220.raw', 'v320.raw', 'v520.raw']) {
    const raw = getEtcZoneRaw(fileName);
    assert.ok(raw);
    assert.equal(raw.bytes, 821762);
    assert.equal(raw.contentType, 'application/octet-stream');
  }
  assert.equal(getEtcZoneRaw('v120.raw'), null);
  for (const fileName of [
    'z120_00.png',
    'z220_52.png',
    'z320_05.png',
    'z520_04.png',
    'Z520_10.PNG',
  ]) {
    const texture = getEtcZoneTexture(fileName);
    assert.ok(texture);
    assert.equal(texture.contentType, 'image/png');
    assert.ok(texture.bytes > 1_000);
  }
  const derived = getEtcZoneTexture('z520_04.png');
  assert.equal(derived.derivedFromDds, true);
  assert.equal(derived.sourceKind, 'dds-to-png');
  assert.equal(derived.width, 256);
  assert.equal(derived.height, 256);

  for (const invalid of [
    '../models/z220.json',
    '420',
    'z120.json',
    null,
  ]) {
    assert.equal(getEtcZoneScene(invalid), null);
    assert.equal(getEtcZoneNif(invalid), null);
  }
  for (const invalid of [
    '../textures/z120_00.png',
    '/z120_00.png',
    'z120_00.dds',
    'z520_99.png',
    'z420_00.png',
    null,
  ]) {
    assert.equal(getEtcZoneTexture(invalid), null);
  }
  for (const invalid of [
    '../raw/v220.raw',
    'v120.raw',
    'z220.raw',
    null,
  ]) {
    assert.equal(getEtcZoneRaw(invalid), null);
  }
  for (const invalid of ['z120.nif', 'v320.nif', '../v220.nif', null]) {
    assert.equal(getEtcZoneAuxiliaryNif(invalid), null);
  }
});
