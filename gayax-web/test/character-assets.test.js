import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_COORDINATE_SYSTEM,
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  decodeBase64,
  decodeCharacterModelPackage,
  decodeFloat32ArrayBase64,
  decodePrimitiveGeometry,
  decodeUint16ArrayBase64,
  encodeBase64,
  encodeFloat32ArrayBase64,
  encodePrimitiveBuffers,
  encodeUint16ArrayBase64,
  transformNifDirectionToYUp,
  transformNifPointToYUp,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import { parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  NIF_SUPPORTED_MAGIC,
  NIF_SUPPORTED_VERSION,
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import {
  convertDdsToPng,
  encodePngRgba,
  pngHasVisiblePixels,
} from '../scripts/import-gayax-character-assets.js';
import { buildCharacterModelRenderData } from '../public/world-renderer.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-character-assets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-character-assets');
const rawNifRoot = path.join(archiveRoot, 'source', 'nif');
const PLAYER_ADVENTURER_GROUPS = Object.freeze([
  'Hair01',
  'Ears',
  'Robebody',
  'Longskirt',
  'Boots',
  'Head',
  'Gloves01',
  'Mantle',
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function assertNear(actual, expected, epsilon = 1e-5, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function analyzeTriangleNormals(model) {
  const stats = {
    triangles: 0,
    averagePositive: 0,
    averageStrong: 0,
    corners: 0,
    cornerPositive: 0,
    allCornersPositive: 0,
  };
  for (const primitive of model.lods[0].primitives) {
    const { positions, normals, indices } = primitive.geometry;
    for (let offset = 0; offset < indices.length; offset += 3) {
      const offsetA = indices[offset] * 3;
      const offsetB = indices[offset + 1] * 3;
      const offsetC = indices[offset + 2] * 3;
      const edge1 = [
        positions[offsetB] - positions[offsetA],
        positions[offsetB + 1] - positions[offsetA + 1],
        positions[offsetB + 2] - positions[offsetA + 2],
      ];
      const edge2 = [
        positions[offsetC] - positions[offsetA],
        positions[offsetC + 1] - positions[offsetA + 1],
        positions[offsetC + 2] - positions[offsetA + 2],
      ];
      const faceNormal = [
        edge1[1] * edge2[2] - edge1[2] * edge2[1],
        edge1[2] * edge2[0] - edge1[0] * edge2[2],
        edge1[0] * edge2[1] - edge1[1] * edge2[0],
      ];
      const faceLength = Math.hypot(...faceNormal);
      if (faceLength < 1e-10) continue;
      const unitFaceNormal = faceNormal.map((value) => value / faceLength);
      const cornerDots = [offsetA, offsetB, offsetC].map(
        (cornerOffset) => (
          unitFaceNormal[0] * normals[cornerOffset]
          + unitFaceNormal[1] * normals[cornerOffset + 1]
          + unitFaceNormal[2] * normals[cornerOffset + 2]
        ),
      );
      const averageDot = (
        cornerDots[0] + cornerDots[1] + cornerDots[2]
      ) / 3;
      stats.triangles += 1;
      stats.averagePositive += averageDot > 0 ? 1 : 0;
      stats.averageStrong += averageDot > 0.5 ? 1 : 0;
      stats.corners += 3;
      stats.cornerPositive += cornerDots.filter((dot) => dot > 0).length;
      stats.allCornersPositive += cornerDots.every((dot) => dot > 0) ? 1 : 0;
    }
  }
  return {
    triangles: stats.triangles,
    averagePositiveRatio: stats.averagePositive / stats.triangles,
    averageStrongRatio: stats.averageStrong / stats.triangles,
    cornerPositiveRatio: stats.cornerPositive / stats.corners,
    allCornersPositiveRatio: stats.allCornersPositive / stats.triangles,
  };
}

function writeSizedString(target, value) {
  const text = Buffer.from(value, 'latin1');
  const length = Buffer.alloc(4);
  length.writeUInt32LE(text.length, 0);
  target.push(length, text);
}

function createNiNodeWithChildRef(childRef) {
  const headerLine = Buffer.from(
    `NetImmerse File Format, Version ${NIF_SUPPORTED_VERSION}\n`,
    'latin1',
  );
  const headerParts = [headerLine, Buffer.from(NIF_SUPPORTED_MAGIC)];
  const blockCount = Buffer.alloc(4);
  blockCount.writeUInt32LE(1, 0);
  headerParts.push(blockCount);
  const blockParts = [];
  writeSizedString(blockParts, 'NiNode');
  writeSizedString(blockParts, '');
  const references = Buffer.alloc(8);
  references.writeInt32LE(-1, 0);
  references.writeInt32LE(-1, 4);
  blockParts.push(references);
  const flags = Buffer.alloc(2);
  flags.writeUInt16LE(0, 0);
  blockParts.push(flags);
  blockParts.push(Buffer.alloc(12));
  const rotation = Buffer.alloc(40);
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 1].forEach((value, index) => {
    rotation.writeFloatLE(value, index * 4);
  });
  blockParts.push(rotation, Buffer.alloc(12));
  const emptyLists = Buffer.alloc(13);
  emptyLists.writeUInt32LE(0, 0);
  emptyLists[4] = 0;
  emptyLists.writeUInt32LE(1, 5);
  emptyLists.writeInt32LE(childRef, 9);
  const effects = Buffer.alloc(4);
  blockParts.push(emptyLists, effects);
  return Buffer.concat([...headerParts, ...blockParts]);
}

test('浏览器网格契约可确定性编解码 base64 typed arrays 并转换 Y-up', () => {
  const originalBytes = new Uint8Array([0, 1, 2, 253, 254, 255]);
  assert.equal(encodeBase64(originalBytes), 'AAEC/f7/');
  assert.deepEqual(decodeBase64('AAEC/f7/'), originalBytes);
  assert.deepEqual(decodeBase64(''), new Uint8Array(0));
  assert.throws(() => decodeBase64('abc'), /4 的倍数/);
  assert.throws(() => decodeBase64('AA=A'), /填充符位置/);
  assert.throws(() => decodeBase64('****'), /无效字符/);

  const floats = new Float32Array([1.5, -2.25, 0, 123.5]);
  const encodedFloats = encodeFloat32ArrayBase64(floats);
  assert.deepEqual(decodeFloat32ArrayBase64(encodedFloats), floats);
  assert.equal(
    encodedFloats,
    Buffer.from(floats.buffer, floats.byteOffset, floats.byteLength).toString('base64'),
  );
  assert.throws(
    () => decodeFloat32ArrayBase64(encodeBase64(new Uint8Array(3))),
    /4 的倍数/,
  );

  const indices = new Uint16Array([0, 1, 2, 65535]);
  assert.deepEqual(decodeUint16ArrayBase64(encodeUint16ArrayBase64(indices)), indices);

  assert.deepEqual(transformNifPointToYUp([1, 2, 3]), [1, 3, -2]);
  assert.deepEqual(transformNifDirectionToYUp([4, 5, 6]), [4, 6, -5]);

  const primitive = {
    id: 'test',
    buffers: encodePrimitiveBuffers({
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
      indices: new Uint16Array([0, 1, 2]),
    }),
  };
  const geometry = decodePrimitiveGeometry(primitive);
  assert.deepEqual(
    validatePrimitiveGeometry(primitive, geometry),
    { vertexCount: 3, triangleCount: 1 },
  );
  const broken = {
    ...primitive,
    buffers: {
      ...primitive.buffers,
      indices: encodeUint16ArrayBase64(new Uint16Array([0, 1, 9])),
    },
  };
  assert.throws(
    () => validatePrimitiveGeometry(broken, decodePrimitiveGeometry(broken)),
    /越界/,
  );
  assert.throws(
    () => decodeCharacterModelPackage({
      schema: 9,
      format: CHARACTER_MESH_PACKAGE_FORMAT,
      lods: [],
    }),
    /不是受支持/,
  );
  assert.equal(CHARACTER_MESH_PACKAGE_SCHEMA, 1);
  assert.equal(CHARACTER_MESH_COORDINATE_SYSTEM.transform, '(x, y, z) -> (x, z, -y)');
});

test('NIF 4.2.1 解析器验证 p0001、m1001、m1099 并拒绝坏文件与坏引用', () => {
  const p0001Hq = parseNif(
    fs.readFileSync(path.join(rawNifRoot, 'player_hq', 'p0001.nif')),
  );
  assert.equal(p0001Hq.format.version, NIF_SUPPORTED_VERSION);
  assert.deepEqual(p0001Hq.format.magic, [...NIF_SUPPORTED_MAGIC]);
  assert.equal(p0001Hq.blockCount, 662);
  assert.deepEqual(p0001Hq.footer, {
    offset: p0001Hq.blocks.at(-1).endOffset,
    byteLength: 8,
    rootCount: 1,
    roots: [0],
  });
  assert.equal(p0001Hq.typeCounts.NiLODNode, 1);
  assert.equal(p0001Hq.typeCounts.NiTriShape, 134);
  assert.equal(p0001Hq.typeCounts.NiTriShapeData, 134);
  const p0001HqLods = collectSceneLods(p0001Hq);
  assert.equal(p0001HqLods.length, 2);
  assert.deepEqual(
    p0001HqLods.map((lod) => [lod.index, lod.near, lod.far]),
    [[0, 0, 1500], [1, 1500, 10000]],
  );
  for (const lod of p0001HqLods) {
    const textured = lod.shapes.filter((shape) => shape.textureInfo.base?.file?.pngFileName);
    assert.equal(lod.shapes.length, 67);
    assert.equal(textured.length, 23);
    assert.equal(textured.reduce((sum, shape) => sum + shape.geometry.vertexCount, 0), lod.index === 0 ? 4399 : 3147);
    assert.equal(textured.reduce((sum, shape) => sum + shape.geometry.triangleCount, 0), lod.index === 0 ? 5302 : 2183);
  }
  assert.equal(
    p0001HqLods[1].shapes.find((shape) => shape.name === 'Longskirt')
      .geometry.matchGroupIndexIssueCount,
    19,
  );

  const p0001Mq = parseNif(
    fs.readFileSync(path.join(rawNifRoot, 'player_mq', 'p0001.nif')),
  );
  const p0001MqLod0 = collectSceneLods(p0001Mq)[0];
  assert.equal(
    p0001MqLod0.shapes
      .filter((shape) => shape.textureInfo.base?.file?.pngFileName)
      .reduce((sum, shape) => sum + shape.geometry.vertexCount, 0),
    3662,
  );
  assert.equal(
    p0001MqLod0.shapes
      .filter((shape) => shape.textureInfo.base?.file?.pngFileName)
      .reduce((sum, shape) => sum + shape.geometry.triangleCount, 0),
    4244,
  );

  const m1001 = parseNif(
    fs.readFileSync(path.join(rawNifRoot, 'mob', 'm1001.nif')),
  );
  const m1001Lods = collectSceneLods(m1001);
  assert.equal(m1001.blockCount, 233);
  assert.equal(m1001Lods.length, 2);
  assert.equal(m1001Lods[0].shapes.filter((shape) => shape.textureInfo.base).length, 1);
  assert.equal(m1001Lods[0].shapes.find((shape) => shape.textureInfo.base).geometry.vertexCount, 306);
  assert.equal(m1001Lods[0].shapes.find((shape) => shape.textureInfo.base).geometry.triangleCount, 516);
  assert.equal(m1001Lods[1].shapes.find((shape) => shape.textureInfo.base).geometry.vertexCount, 277);
  assert.equal(m1001Lods[1].shapes.find((shape) => shape.textureInfo.base).geometry.triangleCount, 266);
  assert.equal(m1001Lods[1].shapes.find((shape) => shape.textureInfo.base).geometry.boundingSphere.valid, false);

  const m1099 = parseNif(
    fs.readFileSync(path.join(rawNifRoot, 'mob', 'm1099.nif')),
  );
  assert.equal(m1099.blockCount, 577);
  assert.equal(m1099.typeCounts.NiPixelData, 11);
  assert.equal(m1099.sourceTextures.length, 19);
  assert.equal(collectSceneLods(m1099).length, 1);
  assert.equal(
    collectSceneLods(m1099)[0].shapes.filter((shape) => shape.textureInfo.base?.file).length,
    5,
  );

  const badRef = createNiNodeWithChildRef(99);
  assert.throws(() => parseNif(badRef), /引用越界/);

  const p0001Bytes = fs.readFileSync(path.join(rawNifRoot, 'player_hq', 'p0001.nif'));
  const lineEnd = p0001Bytes.indexOf(0x0a);
  const badVersion = Buffer.from(p0001Bytes);
  badVersion.write('4.2.2.0', lineEnd - 7, 'latin1');
  assert.throws(() => parseNif(badVersion), /不支持的 NIF 版本/);
  const badMagic = Buffer.from(p0001Bytes);
  badMagic[lineEnd + 1] = 0xff;
  assert.throws(() => parseNif(badMagic), /魔数不匹配/);
  assert.throws(() => parseNif(p0001Bytes.subarray(0, 5000)), /NIF/);
  assert.throws(() => parseNif(Buffer.alloc(0)), /NIF/);
});

test('全量角色与怪物归档包含 106 NIF、158 PNG 与 163 DDS 且哈希一致', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);

  assert.equal(metadata.schema, 1);
  assert.equal(metadata.source, 'client-grs-character-resources');
  assert.equal(metadata.format.nifVersion, NIF_SUPPORTED_VERSION);
  assert.deepEqual(metadata.format.nifObservedBlockTypes, [...NIF_OBSERVED_BLOCK_TYPES]);
  assert.equal(metadata.format.meshPackageFormat, CHARACTER_MESH_PACKAGE_FORMAT);
  assert.deepEqual(metadata.evidence.ddsFallback.textures, [
    {
      id: 'm1099_02',
      sourceDds: '/m1099_02.dds',
      png: 'imports/gayax-character-assets/textures/m1099_02.png',
    },
    {
      id: 'm1101_00',
      sourceDds: '/m1101_00.dds',
      png: 'imports/gayax-character-assets/textures/m1101_00.png',
    },
  ]);
  assert.equal(metadata.evidence.playerAdventurerPreset.outfitId, 'adventurer');
  assert.deepEqual(
    metadata.evidence.playerAdventurerPreset.requestedGroups,
    PLAYER_ADVENTURER_GROUPS,
  );
  assert.deepEqual(
    metadata.evidence.playerAdventurerPreset.modelsMissingRequestedGroups
      .map((entry) => [entry.assetId, entry.missingRequestedGroups]),
    [
      ['p0010-hq', ['Ears']],
      ['p0010-mq', ['Ears']],
    ],
  );
  assert.deepEqual(
    metadata.evidence.playerAdventurerPreset.modelsWithExtraGroups
      .map((entry) => [entry.assetId, entry.extraGroups]),
    [
      ['p0019-hq', ['Beard01', 'Beard02', 'Beard03']],
      ['p0019-mq', ['Beard01', 'Beard02', 'Beard03']],
    ],
  );

  assert.deepEqual(metadata.summary, {
    models: 106,
    characters: 95,
    playerCharacters: 11,
    mobCharacters: 84,
    playerModelVariants: 22,
    mobModels: 84,
    modelsWithPrimitives: 105,
    emptyModels: ['m1100'],
    nifEntries: 106,
    lodCount: 202,
    primitives: 1213,
    convertedVertices: 255127,
    convertedTriangles: 273947,
    sourceShapes: 9252,
    sourceVertices: 563546,
    sourceTriangles: 432821,
    pngEntries: 156,
    derivedPngFromDds: 2,
    ddsEntries: 163,
    textureFiles: 158,
    missingBaseTextures: [],
    droppedVertices: 19,
    droppedTriangles: 34,
    animationPackages: 95,
    animationEntries: 2176,
    animationSequences: 2176,
    animationTracks: 90056,
    animationBundles: 95,
    animationActions: 590,
    skinnedModels: 106,
    skinnedVerticesPerAllLods: 253918,
  });
  assert.deepEqual(manifest.counts, {
    packages: 7,
    inputs: 425,
    models: 106,
    characters: 95,
    nifEntries: 106,
    pngEntries: 156,
    derivedPngFromDds: 2,
    ddsEntries: 163,
    textures: 158,
    animationPackages: 95,
    animationEntries: 2176,
    animationBundles: 95,
    animationBytes: 41464082,
  });
  assert.equal(metadata.characters[0].id, 'p0001');
  assert.equal(metadata.characters[0].defaultModelId, 'p0001-hq');
  assert.deepEqual(metadata.characters[0].variants, ['p0001-hq', 'p0001-mq']);
  assert.equal(metadata.characters.at(-1).id, 'm1101');
  assert.equal(metadata.models.length, 106);
  assert.equal(metadata.models[0].assetId, 'p0001-hq');
  assert.equal(metadata.models[0].id, 'p0001');

  assert.equal(fs.readdirSync(path.join(archiveRoot, 'models')).length, 106);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'textures')).length, 158);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'animations')).length, 95);
  assert.equal(fs.readdirSync(path.join(rawNifRoot, 'player_hq')).length, 11);
  assert.equal(fs.readdirSync(path.join(rawNifRoot, 'player_mq')).length, 11);
  assert.equal(fs.readdirSync(path.join(rawNifRoot, 'mob')).length, 84);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'source', 'png')).length, 156);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'source', 'dds')).length, 163);

  assert.equal(manifest.sources.length, 7);
  for (const source of manifest.sources) {
    const sourceBytes = fs.readFileSync(path.join(clientDir, source.path));
    assert.equal(sourceBytes.length, source.bytes);
    assert.equal(sha256(sourceBytes), source.sha256);
  }
  assert.equal(
    manifest.sources.find((source) => source.key === 'playerPng').sha256,
    '913f9401e8f013323a4749defcd5bf66c0247508d2ca0e48e1c43e52a7160804',
  );
  assert.equal(
    manifest.sources.find((source) => source.key === 'mob').sha256,
    '184eef0c6b24922b7e24050064bde3ad0b5a3c122dfe973dca33f1e293c46fe1',
  );

  assert.equal(manifest.inputs.length, 425);
  assert.equal(new Set(manifest.inputs.map((input) => input.output)).size, 425);
  for (const input of manifest.inputs) {
    const filePath = path.join(projectRoot, input.output);
    const data = fs.readFileSync(filePath);
    assert.equal(data.length, input.decodedBytes);
    assert.equal(sha256(data), input.sha256);
  }
  for (const model of manifest.models) {
    const data = fs.readFileSync(path.join(projectRoot, model.path));
    assert.equal(data.length, model.bytes);
    assert.equal(sha256(data), model.sha256);
  }

  assert.equal(metadata.textures.length, 158);
  for (const texture of metadata.textures) {
    const data = fs.readFileSync(path.join(projectRoot, texture.path));
    assert.equal(data.length, texture.bytes);
    assert.equal(sha256(data), texture.sha256);
    assert.equal(texture.url, `/api/character-assets/textures/${texture.fileName}`);
    const header = parsePngHeader(data, texture.fileName);
    assert.equal(header.width, texture.width);
    assert.equal(header.height, texture.height);
    assert.equal(header.bitDepth, texture.bitDepth);
    assert.equal(header.colorType, texture.colorType);
  }
  assert.deepEqual(
    metadata.textures.filter((texture) => texture.derivedFromDds).map((texture) => ({
      id: texture.id,
      width: texture.width,
      height: texture.height,
      bytes: texture.bytes,
      sha256: texture.sha256,
      sourcePath: texture.sourcePath,
    })),
    [
      {
        id: 'm1099_02',
        width: 64,
        height: 64,
        bytes: 4465,
        sha256: 'b0624fb98754267b133681cd7d4c090f98b81ef03b840a3ac4ca6dfde9d9e8ac',
        sourcePath: 'imports/gayax-character-assets/source/dds/m1099_02.dds',
      },
      {
        id: 'm1101_00',
        width: 256,
        height: 256,
        bytes: 67573,
        sha256: '08a9e11636d005c7f399c23f9a32d86883ce8e8b28cbf18f3c02012a44b35d0b',
        sourcePath: 'imports/gayax-character-assets/source/dds/m1101_00.dds',
      },
    ],
  );

  const metadataBytes = fs.readFileSync(metadataPath);
  assert.equal(manifest.output, 'imports/gayax-character-assets.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(
    metadataBytes.toString('utf8'),
    `${JSON.stringify(metadata, null, 2)}\n`,
  );
  assert.equal('generatedAt' in metadata, false);
});

test('全部 106 个模型包可解码、法线归一、索引有效且贴图映射完整', () => {
  const metadata = readJson(metadataPath);
  let lodCount = 0;
  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  for (const summary of metadata.models) {
    const model = readJson(path.join(projectRoot, summary.path));
    assert.equal(model.schema, CHARACTER_MESH_PACKAGE_SCHEMA);
    assert.equal(model.format, CHARACTER_MESH_PACKAGE_FORMAT);
    assert.equal(model.id, model.characterId);
    assert.equal(model.assetId, summary.assetId);
    assert.equal(model.variant, summary.variant);
    assert.equal(model.defaultVariant, summary.defaultVariant);
    assert.equal(model.defaultPreset, model.variant);
    assert.equal(model.presets.length, 1);
    const preset = model.presets[0];
    assert.equal(preset.id, model.variant);
    assert.equal(preset.modelId, model.id);
    assert.equal(
      preset.outfitId,
      model.category === 'player' ? 'adventurer' : 'default',
    );
    assert.ok(Array.isArray(preset.visibleGroups));
    assert.ok(Array.isArray(preset.hiddenGroups));
    assert.deepEqual(summary.presets, model.presets);
    if (model.category === 'player') {
      assert.match(model.id, /^p\d{4}$/);
      assert.ok(model.variant === 'hq' || model.variant === 'mq');
    } else {
      assert.match(model.id, /^m\d{4}$/);
      assert.equal(model.variant, 'standard');
    }
    const materialIds = new Set(model.materials.map((material) => material.id));
    const decoded = decodeCharacterModelPackage(model);
    const availableGroups = [];
    const availableGroupSet = new Set();
    lodCount += decoded.lods.length;
    for (const lod of decoded.lods) {
      for (const primitive of lod.primitives) {
        primitiveCount += 1;
        vertexCount += primitive.vertexCount;
        triangleCount += primitive.triangleCount;
        assert.equal(typeof primitive.group, 'string');
        assert.ok(primitive.group.length > 0);
        if (!availableGroupSet.has(primitive.group)) {
          availableGroupSet.add(primitive.group);
          availableGroups.push(primitive.group);
        }
        assert.equal(typeof primitive.name, 'string');
        assert.ok(materialIds.has(primitive.materialId));
        assert.equal(primitive.material.id, primitive.materialId);
        assert.equal(primitive.texture.id, primitive.textureId);
        assert.equal(
          primitive.texture.url,
          `/api/character-assets/textures/${primitive.texture.fileName}`,
        );
        assert.equal(Number.isInteger(primitive.alpha.threshold), true);
        assert.ok(primitive.alpha.threshold >= 0 && primitive.alpha.threshold <= 255);
        assertNear(
          primitive.alpha.thresholdNormalized,
          primitive.alpha.threshold / 255,
          1e-12,
        );
        assert.equal(typeof primitive.doubleSided, 'boolean');
        assert.equal(primitive.geometry.positions.length, primitive.vertexCount * 3);
        assert.equal(primitive.geometry.normals.length, primitive.vertexCount * 3);
        assert.equal(primitive.geometry.uvs.length, primitive.vertexCount * 2);
        assert.equal(primitive.geometry.indices.length, primitive.triangleCount * 3);
        for (let index = 0; index < primitive.geometry.normals.length; index += 3) {
          const length = Math.hypot(
            primitive.geometry.normals[index],
            primitive.geometry.normals[index + 1],
            primitive.geometry.normals[index + 2],
          );
          assertNear(length, 1, 1e-3, `${model.assetId}/${primitive.id} normal`);
        }
        const texturePath = path.join(projectRoot, primitive.texture.path);
        assert.equal(fs.existsSync(texturePath), true);
        assert.equal(
          fs.readFileSync(texturePath).subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          ),
          true,
        );
      }
    }
    assert.equal(new Set(preset.visibleGroups).size, preset.visibleGroups.length);
    assert.equal(new Set(preset.hiddenGroups).size, preset.hiddenGroups.length);
    assert.deepEqual(
      [...preset.visibleGroups, ...preset.hiddenGroups].sort(),
      [...availableGroups].sort(),
    );
    if (model.category === 'player') {
      const expectedVisibleGroups = PLAYER_ADVENTURER_GROUPS.filter(
        (group) => availableGroupSet.has(group),
      );
      assert.deepEqual(preset.visibleGroups, expectedVisibleGroups);
      assert.deepEqual(
        preset.hiddenGroups,
        availableGroups.filter((group) => !expectedVisibleGroups.includes(group)),
      );
    } else {
      assert.deepEqual(preset.visibleGroups, availableGroups);
      assert.deepEqual(preset.hiddenGroups, []);
    }
  }
  assert.equal(lodCount, 202);
  assert.equal(primitiveCount, 1213);
  assert.equal(vertexCount, 255127);
  assert.equal(triangleCount, 273947);
});

test('法线逆转置旋转与三角面绕序在玩家和怪物模型上保持一致', () => {
  const expectations = {
    'p0001-hq': 5302,
    'p0001-mq': 4244,
    m1001: 516,
    m1038: 878,
  };
  for (const [assetId, triangleCount] of Object.entries(expectations)) {
    const model = decodeCharacterModelPackage(
      readJson(path.join(archiveRoot, 'models', `${assetId}.json`)),
    );
    const stats = analyzeTriangleNormals(model);
    assert.equal(stats.triangles, triangleCount, `${assetId} triangle count`);
    assert.ok(
      stats.averagePositiveRatio > 0.95,
      `${assetId} 平均法线正向比例 ${stats.averagePositiveRatio}`,
    );
    assert.ok(
      stats.averageStrongRatio > 0.95,
      `${assetId} 强一致比例 ${stats.averageStrongRatio}`,
    );
    assert.ok(
      stats.cornerPositiveRatio > 0.95,
      `${assetId} 顶点法线正向比例 ${stats.cornerPositiveRatio}`,
    );
    assert.ok(
      stats.allCornersPositiveRatio > 0.95,
      `${assetId} 整三角形绕序一致比例 ${stats.allCornersPositiveRatio}`,
    );
  }
});

test('玩家默认 adventurer 预设只渲染选定部件且保留全部原始 primitive', () => {
  const metadata = readJson(metadataPath);
  const playerModels = metadata.models.filter(
    (model) => model.category === 'player',
  );
  assert.equal(playerModels.length, 22);

  for (const summary of playerModels) {
    const model = readJson(path.join(projectRoot, summary.path));
    const preset = model.presets[0];
    const lod = model.lods.find((entry) => entry.index === preset.lod)
      ?? model.lods[0];
    const visibleSet = new Set(preset.visibleGroups);
    const selected = lod.primitives.filter(
      (primitive) => visibleSet.has(primitive.group),
    );
    assert.equal(selected.length, preset.visibleGroups.length);
    assert.equal(
      selected.length < lod.primitives.length,
      true,
      `${model.assetId} 默认预设应隐藏互斥部件`,
    );

    const expectedVertices = selected.reduce(
      (total, primitive) => total + primitive.vertexCount,
      0,
    );
    const expectedTriangles = selected.reduce(
      (total, primitive) => total + primitive.triangleCount,
      0,
    );
    const rendered = buildCharacterModelRenderData(model);
    const selectedTextureIds = new Set(
      selected.map((primitive) => primitive.texture.fileName),
    );
    assert.equal(rendered.assetId, model.assetId);
    assert.equal(rendered.presetId, preset.id);
    assert.equal(rendered.primitiveCount, selected.length);
    assert.equal(rendered.vertexCount, expectedVertices);
    assert.equal(rendered.triangleCount, expectedTriangles);
    for (const batch of rendered.batches) {
      assert.equal(
        selectedTextureIds.has(batch.texture.fileName),
        true,
        `${model.assetId} 渲染了未选部件的纹理 ${batch.texture.fileName}`,
      );
    }
  }

  const p0001 = buildCharacterModelRenderData(
    readJson(path.join(archiveRoot, 'models', 'p0001-hq.json')),
  );
  assert.equal(p0001.primitiveCount, 8);
  assert.equal(p0001.vertexCount, 1590);
  assert.equal(p0001.triangleCount, 2014);
  assert.equal(p0001.batches.length, 4);
  assertNear(p0001.bounds.size[0], 179.6305389404297, 1e-3);
  assertNear(p0001.bounds.size[1], 203.79287727177143, 1e-3);
  assertNear(p0001.bounds.size[2], 60.854814529418945, 1e-3);

  const p0001Raw = readJson(path.join(archiveRoot, 'models', 'p0001-hq.json'));
  assert.equal(p0001Raw.lods[0].primitives.length, 23);
  const p0010 = readJson(path.join(archiveRoot, 'models', 'p0010-hq.json'));
  assert.deepEqual(p0010.presets[0].visibleGroups, [
    'Hair01', 'Robebody', 'Longskirt', 'Boots', 'Head', 'Gloves01', 'Mantle',
  ]);
  const p0019 = readJson(path.join(archiveRoot, 'models', 'p0019-hq.json'));
  assert.equal(p0019.lods[0].primitives.length, 26);
  assert.deepEqual(
    p0019.presets[0].hiddenGroups.filter((group) => group.startsWith('Beard')),
    ['Beard01', 'Beard02', 'Beard03'],
  );
});

test('p0001 HQ/MQ 与关键怪物模型输出精确几何、材质和异常修复证据', () => {
  const p0001Hq = readJson(
    path.join(archiveRoot, 'models', 'p0001-hq.json'),
  );
  assert.equal(p0001Hq.id, 'p0001');
  assert.equal(p0001Hq.assetId, 'p0001-hq');
  assert.equal(p0001Hq.variant, 'hq');
  assert.equal(p0001Hq.defaultVariant, true);
  assert.equal(p0001Hq.defaultPreset, 'hq');
  assert.equal(p0001Hq.presets[0].outfitId, 'adventurer');
  assert.deepEqual(p0001Hq.presets[0].visibleGroups, PLAYER_ADVENTURER_GROUPS);
  assert.equal(p0001Hq.presets[0].hiddenGroups.length, 15);
  assert.equal(p0001Hq.lods.length, 2);
  assert.equal(p0001Hq.lods[0].primitiveCount, 23);
  assert.equal(p0001Hq.lods[0].vertexCount, 4399);
  assert.equal(p0001Hq.lods[0].triangleCount, 5302);
  assert.equal(p0001Hq.lods[1].vertexCount, 3147);
  assert.equal(p0001Hq.lods[1].triangleCount, 2183);
  assert.deepEqual(
    p0001Hq.lods[0].primitives.map((primitive) => primitive.group),
    [
      'Hair01', 'Hair02', 'Hair03', 'Hair04', 'Hair05', 'Hair06',
      'Ears', 'Shortskirt', 'Legs', 'Feet', 'Robebody', 'Longskirt',
      'Body', 'Boots', 'Boots2', 'Boots3', 'Hood', 'Head', 'Hands',
      'Gloves01', 'Gloves02', 'Gloves03', 'Mantle',
    ],
  );
  assertNear(p0001Hq.bounds.min[0], -89.81527709960938);
  assertNear(p0001Hq.bounds.min[1], -0.12127441167831421);
  assertNear(p0001Hq.bounds.min[2], -31.707494735717773);
  assertNear(p0001Hq.bounds.max[0], 89.81526184082031);
  assertNear(p0001Hq.bounds.max[1], 203.6961669921875);
  assertNear(p0001Hq.bounds.max[2], 35.37729263305664);
  assertNear(p0001Hq.bounds.size[1], 203.8174414038658);
  assert.deepEqual(p0001Hq.textures.map((texture) => texture.id), [
    'p0001_00', 'p0001_01', 'p0001_02', 'p0001_03', 'p0001_04',
  ]);
  assert.deepEqual(
    p0001Hq.textures.map((texture) => [texture.width, texture.height]),
    [[256, 256], [256, 256], [256, 256], [256, 512], [64, 256]],
  );
  const hair = p0001Hq.lods[0].primitives[0];
  assert.equal(hair.material.diffuse[0], 0.7843137979507446);
  assert.equal(hair.material.glossiness, 10);
  assert.equal(hair.alpha.test, true);
  assert.equal(hair.alpha.blend, false);
  assert.equal(hair.alpha.threshold, 128);
  assertNear(hair.alpha.thresholdNormalized, 128 / 255, 1e-12);
  assert.equal(hair.doubleSided, true);
  assert.equal(hair.stencilDrawMode, 3);
  assert.equal(hair.sourceSkinned, true);
  assert.equal(hair.uvFlipY, false);

  const p0001Mq = readJson(
    path.join(archiveRoot, 'models', 'p0001-mq.json'),
  );
  assert.equal(p0001Mq.id, 'p0001');
  assert.equal(p0001Mq.assetId, 'p0001-mq');
  assert.equal(p0001Mq.variant, 'mq');
  assert.equal(p0001Mq.defaultVariant, false);
  assert.equal(p0001Mq.presets[0].outfitId, 'adventurer');
  assert.deepEqual(p0001Mq.presets[0].visibleGroups, PLAYER_ADVENTURER_GROUPS);
  assert.equal(p0001Mq.lods[0].vertexCount, 3662);
  assert.equal(p0001Mq.lods[0].triangleCount, 4244);
  assert.equal(p0001Mq.lods[1].vertexCount, 3147);

  const m1001 = readJson(path.join(archiveRoot, 'models', 'm1001.json'));
  assert.equal(m1001.id, 'm1001');
  assert.equal(m1001.lods[0].primitiveCount, 1);
  assert.equal(m1001.lods[0].vertexCount, 306);
  assert.equal(m1001.lods[0].triangleCount, 516);
  assert.equal(m1001.lods[1].vertexCount, 277);
  assert.equal(m1001.lods[1].triangleCount, 266);
  assert.equal(m1001.conversion.invalidBoundingSpheres, 1);
  assertNear(m1001.bounds.size[1], 171.2351371049881, 1e-6);
  assert.equal(m1001.lods[0].primitives[0].textureId, 'm1001_00');

  const m1038 = readJson(path.join(archiveRoot, 'models', 'm1038.json'));
  assert.equal(m1038.conversion.invalidPositionFloats, 57);
  assert.equal(m1038.conversion.droppedVertices, 19);
  assert.equal(m1038.conversion.droppedTriangles, 34);
  assert.deepEqual(
    m1038.lods.map((lod) => [lod.vertexCount, lod.triangleCount]),
    [[641, 878], [473, 408]],
  );
  assert.equal(
    m1038.limitations.some((message) => message.includes('19 个无效顶点')),
    true,
  );

  const m1099 = readJson(path.join(archiveRoot, 'models', 'm1099.json'));
  assert.equal(m1099.lods.length, 1);
  assert.equal(m1099.lods[0].primitiveCount, 5);
  assert.deepEqual(m1099.textures.map((texture) => texture.id), [
    'm1099_00', 'm1099_01', 'm1099_02',
  ]);
  assert.equal(m1099.textures.find((texture) => texture.id === 'm1099_02').derivedFromDds, true);

  const m1101 = readJson(path.join(archiveRoot, 'models', 'm1101.json'));
  assert.deepEqual(
    m1101.lods.map((lod) => [lod.vertexCount, lod.triangleCount]),
    [[1157, 1539], [821, 673]],
  );
  assert.equal(m1101.textures[0].id, 'm1101_00');
  assert.equal(m1101.textures[0].derivedFromDds, true);
  assert.equal(m1101.conversion.invalidBoundingSpheres, 1);

  const m1100 = readJson(path.join(archiveRoot, 'models', 'm1100.json'));
  assert.equal(m1100.lods.length, 2);
  assert.equal(m1100.lods[0].primitiveCount, 0);
  assert.equal(m1100.summary.primitiveCount, 0);
  assert.equal(
    m1100.limitations.some((message) => message.includes('空 LOD')),
    true,
  );
});

test('DDS DXT5 回退转换生成有效 PNG 并拒绝不支持或截断输入', () => {
  const rawDds = fs.readFileSync(
    path.join(archiveRoot, 'source', 'dds', 'm1101_00.dds'),
  );
  const converted = convertDdsToPng(rawDds, 'm1101_00.dds');
  assert.equal(converted.header.width, 256);
  assert.equal(converted.header.height, 256);
  assert.equal(converted.header.fourCC, 'DXT5');
  const output = fs.readFileSync(
    path.join(archiveRoot, 'textures', 'm1101_00.png'),
  );
  assert.deepEqual(converted.png, output);
  assert.equal(sha256(converted.png), '08a9e11636d005c7f399c23f9a32d86883ce8e8b28cbf18f3c02012a44b35d0b');
  assert.deepEqual(parsePngHeader(converted.png), {
    width: 256,
    height: 256,
    bitDepth: 8,
    colorType: 6,
    compression: 0,
    filter: 0,
    interlace: 0,
  });

  const tinyPng = encodePngRgba(
    2,
    1,
    new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128]),
  );
  assert.deepEqual(parsePngHeader(tinyPng), {
    width: 2,
    height: 1,
    bitDepth: 8,
    colorType: 6,
    compression: 0,
    filter: 0,
    interlace: 0,
  });

  const unsupported = Buffer.from(rawDds);
  unsupported.write('DXT1', 84, 'ascii');
  assert.throws(() => convertDdsToPng(unsupported), /暂不支持/);
  assert.throws(() => convertDdsToPng(rawDds.subarray(0, 200)), /DXT5 数据被截断/);
});

test('角色脸部 39 张贴图归档、0546 DDS 回退与 Head 槽位标记均可追溯', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  const expectedSummary = {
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
  };
  assert.deepEqual(metadata.faces.summary, expectedSummary);
  assert.deepEqual(manifest.faces.summary, expectedSummary);
  assert.equal(metadata.faces.mapping.formula, 'faceTextureId = 256 + (model - 1) * 16 + face');
  assert.equal(metadata.faces.mapping.materialShapeName, 'Head');
  assert.equal(metadata.evidence.faceReplacement.source, 'client-runtime-face-material-replacement');
  assert.deepEqual(metadata.evidence.faceReplacement.resourcePackages, [
    'Resource/textures_png.grs',
    'Resource/textures_dds.grs',
  ]);
  assert.equal(metadata.faces.models.length, 11);
  assert.equal(metadata.faces.textures.length, 39);
  assert.equal(manifest.faces.inputs.length, 40);

  for (const [packageKey, packageRecord] of Object.entries(metadata.faces.packages)) {
    const packagePath = path.join(clientDir, packageRecord.path);
    const packageBytes = fs.readFileSync(packagePath);
    assert.equal(packageBytes.length, packageRecord.bytes, packageKey);
    assert.equal(sha256(packageBytes), packageRecord.sha256, packageKey);
  }
  for (const input of manifest.faces.inputs) {
    const inputBytes = fs.readFileSync(path.join(projectRoot, input.output));
    assert.equal(inputBytes.length, input.decodedBytes, input.entryName);
    assert.equal(sha256(inputBytes), input.sha256, input.entryName);
  }

  const faceDirectory = path.join(archiveRoot, 'faces');
  assert.equal(fs.readdirSync(faceDirectory).length, 39);
  for (const face of metadata.faces.textures) {
    const data = fs.readFileSync(path.join(projectRoot, face.path));
    assert.equal(data.length, face.bytes, face.fileName);
    assert.equal(sha256(data), face.sha256, face.fileName);
    assert.equal(face.url, `/api/character-assets/faces/${face.fileName}`);
    assert.equal(face.width, 128);
    assert.equal(face.height, 128);
    const header = parsePngHeader(data, face.fileName);
    assert.equal(header.width, 128);
    assert.equal(header.height, 128);
    assert.equal(header.bitDepth, face.bitDepth);
    assert.equal(header.colorType, face.colorType);
  }

  const face546 = manifest.faces.textures.find((face) => face.id === '0546');
  assert.equal(face546.model, 19);
  assert.equal(face546.faceIndex, 2);
  assert.equal(face546.derivedFromDds, true);
  assert.equal(face546.bytes, 17258);
  assert.equal(
    face546.sha256,
    'd887dd05675dc779f0b5d6c193b647460653b5fc3da5fb76df8fb04cba73c6c2',
  );
  assert.equal(
    face546.sourcePath,
    'imports/gayax-character-assets/source/faces/dds/0546.dds',
  );
  const transparentPng546 = fs.readFileSync(
    path.join(
      archiveRoot,
      'source',
      'faces',
      'png',
      '0546.png',
    ),
  );
  const sourceDds546 = fs.readFileSync(
    path.join(projectRoot, face546.sourcePath),
  );
  const outputPng546 = fs.readFileSync(path.join(projectRoot, face546.path));
  assert.equal(pngHasVisiblePixels(transparentPng546), false);
  assert.equal(pngHasVisiblePixels(outputPng546), true);
  assert.equal(sha256(sourceDds546), face546.sourceDdsSha256);
  assert.equal(sha256(transparentPng546), face546.transparentPngSha256);

  for (const mapping of metadata.faces.models) {
    assert.equal(
      mapping.faceBase,
      256 + (mapping.model - 1) * 16,
      `model ${mapping.model}`,
    );
    assert.equal(mapping.textures.length, mapping.faceIndices.length);
    for (const variant of ['hq', 'mq']) {
      const model = readJson(
        path.join(archiveRoot, 'models', `${mapping.characterId}-${variant}.json`),
      );
      const heads = model.lods.flatMap((lod) => (
        lod.primitives.filter((primitive) => primitive.name === 'Head')
      ));
      assert.equal(heads.length, model.lods.length);
      for (const head of heads) {
        assert.equal(head.group, 'Head');
        assert.equal(head.shapeName, 'Head');
        assert.equal(
          head.sourceMaterialName,
          head.material.sourceMaterialName,
        );
        assert.equal(head.textureId, `${mapping.characterId}_03`);
      }
    }
  }

  const expectedSourceMaterialNames = [
    ['p0001-hq', 'Head', 'face'],
    ['p0001-mq', 'Ears', 'face'],
    ['p0008-mq', 'Head', 'face1'],
    ['p0016-hq', 'Head', 'framingoo #8'],
    ['p0019-hq', 'Head', '17 - Default'],
    ['p0023-mq', 'Head', 'long'],
  ];
  for (const [assetId, group, materialName] of expectedSourceMaterialNames) {
    const model = readJson(path.join(archiveRoot, 'models', `${assetId}.json`));
    assert.equal(
      model.lods[0].primitives.find((primitive) => primitive.name === group)
        .sourceMaterialName,
      materialName,
      `${assetId} ${group}`,
    );
  }

  for (const assetId of ['p0001-hq', 'p0016-hq', 'p0019-hq']) {
    const model = readJson(path.join(archiveRoot, 'models', `${assetId}.json`));
    const renderData = buildCharacterModelRenderData(
      decodeCharacterModelPackage(model),
      { includeAllPrimitives: true },
    );
    const subPrimitives = renderData.batches.flatMap((batch) => batch.subPrimitives);
    const headSubs = subPrimitives.filter((sub) => sub.group === 'Head');
    const earSubs = subPrimitives.filter((sub) => sub.group === 'Ears');
    assert.ok(headSubs.length > 0, assetId);
    assert.ok(headSubs.every((sub) => sub.isFaceMaterial === true));
    assert.ok(earSubs.every((sub) => sub.isFaceMaterial === false));
  }

  const p0001 = readJson(path.join(archiveRoot, 'models', 'p0001-hq.json'));
  const p0001RenderData = buildCharacterModelRenderData(
    decodeCharacterModelPackage(p0001),
    { includeAllPrimitives: true },
  );
  const p0001Head = p0001RenderData.batches
    .flatMap((batch) => batch.subPrimitives)
    .find((sub) => sub.group === 'Head');
  const p0001Ears = p0001RenderData.batches
    .flatMap((batch) => batch.subPrimitives)
    .find((sub) => sub.group === 'Ears');
  assert.equal(p0001Head.sourceMaterialName, 'face');
  assert.equal(p0001Head.isFaceMaterial, true);
  assert.equal(p0001Ears.sourceMaterialName, 'face');
  assert.equal(p0001Ears.isFaceMaterial, false);
});
