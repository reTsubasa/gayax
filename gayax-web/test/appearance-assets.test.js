import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  appearanceAssetSummary,
  getAppearanceAssetManifest,
  getAppearanceAssetNif,
  getAppearanceAssetNifTexture,
  getAppearanceAssetTexture,
} from '../src/appearance-assets.js';
import { APPEARANCE_NIF_PARSE_OPTIONS } from '../src/appearance-mesh.js';
import { parsePngHeader } from '../src/client-map-format.js';
import { collectSceneLods, parseNif } from '../src/nif-format.js';
import {
  importAppearanceAssets,
  LOOKCODE_REFERENCE_SET,
} from '../scripts/import-gayax-appearance-assets.js';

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
const metadataPath = path.join(
  projectRoot,
  'imports',
  'gayax-appearance-assets.json',
);
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-appearance-assets.manifest.json',
);
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function uniqueSortedNumbers(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

test('外观资源清单覆盖全部 Item 引用并保留 E40/默认装备集合边界', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  const metadataBytes = fs.readFileSync(metadataPath);

  assert.equal(metadata.schema, 1);
  assert.equal(metadata.source, 'client-grs-appearance-resources');
  assert.equal('generatedAt' in metadata, false);
  assert.equal(manifest.output, 'imports/gayax-appearance-assets.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(
    metadataBytes.toString('utf8'),
    `${JSON.stringify(metadata, null, 2)}\n`,
  );

  assert.deepEqual(LOOKCODE_REFERENCE_SET.itemModels, [
    108, 114, 119, 130, 131, 138, 164, 174, 185, 188, 240,
  ]);
  assert.deepEqual(LOOKCODE_REFERENCE_SET.textures, [
    4, 5, 7, 8, 13, 14, 16, 20, 22, 25, 29, 36, 37, 39, 42,
    43, 44, 45, 47, 49, 53, 54, 55, 92, 94,
  ]);
  assert.deepEqual(metadata.referenceSets.lookcode, {
    itemModels: [...LOOKCODE_REFERENCE_SET.itemModels],
    textures: [...LOOKCODE_REFERENCE_SET.textures],
  });
  assert.deepEqual(metadata.referenceSets.defaultEquipment.itemModels, [
    108, 116, 247, 249,
  ]);
  assert.deepEqual(metadata.referenceSets.defaultEquipment.textures, [
    4, 5, 7, 8, 13, 14, 16, 20, 22, 25, 29, 36, 105,
  ]);
  assert.equal(
    metadata.referenceSets.defaultEquipment.catalogItemIds.length,
    43,
  );

  const content = readJson(contentPath);
  const expectedItemModels = uniqueSortedNumbers(
    content.itemDefinitions
      .map((item) => Number(item.look?.model ?? 0))
      .filter((model) => model >= 100),
  );
  const expectedPrimitiveModels = uniqueSortedNumbers(
    content.itemDefinitions
      .map((item) => Number(item.look?.model ?? 0))
      .filter((model) => model > 0 && model < 100),
  );
  const expectedTextures = uniqueSortedNumbers(
    content.itemDefinitions
      .map((item) => Number(item.look?.texture ?? 0))
      .filter((texture) => texture > 0),
  );
  const allItems = metadata.referenceSets.allItems;
  assert.equal(content.itemDefinitions.length, 11_761);
  assert.equal(allItems.itemDefinitionCount, 11_761);
  assert.equal(allItems.missingLookCount, 0);
  assert.equal(allItems.zeroLookCount, 3_391);
  assert.deepEqual(allItems.itemModels, expectedItemModels);
  assert.deepEqual(allItems.primitiveModels, expectedPrimitiveModels);
  assert.deepEqual(allItems.textures, expectedTextures);
  assert.equal(allItems.itemModels.length, 248);
  assert.equal(allItems.primitiveModels.length, 16);
  assert.equal(allItems.textures.length, 114);
  assert.deepEqual(allItems.ddsDerivedTextures, [136, 137, 138, 139]);
  assert.deepEqual(allItems.missingItemModels, []);
  assert.deepEqual(allItems.missingTextures, [121, 126]);

  assert.deepEqual(metadata.summary, {
    sourcePackages: 5,
    inputs: 374,
    itemNifs: 248,
    textures: 112,
    nifTextures: 14,
    parsedItemNifs: 248,
    unsupportedItemNifs: 0,
    unsupportedItemNifIds: [],
    ddsDerivedTextures: 4,
    ddsDerivedTextureIds: [136, 137, 138, 139],
    lookcodeItemModels: 11,
    lookcodeTextures: 25,
    defaultEquipmentItemModels: 4,
    defaultEquipmentTextures: 13,
    allItemsItemModels: 248,
    allItemsTextures: 114,
    allItemsPrimitiveModels: 16,
    unavailableItemTextures: 2,
    additionalDefaultEquipmentItemModels: [116, 247, 249],
    additionalDefaultEquipmentTextures: [105],
    totalNifBytes: 2_488_775,
    totalTextureBytes: 10_262_521,
    totalNifBlocks: 2_568,
    totalShapes: 356,
    totalVertices: 46_069,
    totalTriangles: 51_522,
    missingReferences: {
      lookcodeItemModels: [],
      lookcodeTextures: [],
      defaultEquipmentItemModels: [],
      defaultEquipmentTextures: [],
      allItemsItemModels: [],
      allItemsTextures: [121, 126],
    },
  });
  assert.deepEqual(manifest.counts, {
    packages: 5,
    inputs: 374,
    itemNifs: 248,
    textures: 112,
    nifTextures: 14,
    parsedItemNifs: 248,
    unsupportedItemNifs: 0,
    ddsDerivedTextures: 4,
    lookcodeItemModels: 11,
    lookcodeTextures: 25,
    defaultEquipmentItemModels: 4,
    defaultEquipmentTextures: 13,
    allItemsItemModels: 248,
    allItemsTextures: 114,
  });

  for (const [sourcePath, expectedHash] of Object.entries({
    'Resource/item.grs': 'e3a10f43de5156b28f2842d254bb1f3689ffd96eab926f32d439179c5ebb177d',
    'Resource/textures_png.grs': 'b8e8f4d8850283bd231fa52c7e4a5c9282e2c1f391eb4ecc05d6a8d2c23ddbad',
    'Resource/textures_dds.grs': '44ddf13af50c5abe00f77e09dd741ab241a222708f56951afa4895b93dafd6ef',
    'Resource/item_png.grs': '0667eb1ff85b12d36db6818cb33abf7f3bbc240b90f6e379e7f2c0c73b1fff4e',
    'Resource/item_dds.grs': '4aacdf30f9ec8da333d50f374d2405caf8ac1bf817e879a95337a2934fe14625',
  })) {
    const source = metadata.packages.find(
      (entry) => entry.path === sourcePath,
    );
    const bytes = fs.readFileSync(path.join(clientDir, sourcePath));
    assert.equal(source.bytes, bytes.length);
    assert.equal(source.sha256, expectedHash);
    assert.equal(sha256(bytes), expectedHash);
  }
  assert.deepEqual(
    metadata.packages.map((entry) => [entry.key, entry.kind, entry.entryCount]),
    [
      ['item', 'nif', 325],
      ['textures', 'png', 169],
      ['textureDds', 'dds', 173],
      ['itemPng', 'nif-png', 49],
      ['itemDds', 'nif-dds', 49],
    ],
  );

  for (const source of metadata.referenceSources) {
    const bytes = fs.readFileSync(path.join(projectRoot, source.path));
    assert.equal(source.bytes, bytes.length);
    assert.equal(source.sha256, sha256(bytes));
  }

  assert.equal(metadata.nifs.length, 248);
  assert.equal(metadata.textures.length, 112);
  assert.equal(metadata.nifTextures.length, 14);
  assert.equal(manifest.nifTextures.length, 14);
  assert.equal(
    fs.readdirSync(path.join(projectRoot, 'imports', 'gayax-appearance-assets', 'nif')).length,
    248,
  );
  assert.equal(
    fs.readdirSync(path.join(projectRoot, 'imports', 'gayax-appearance-assets', 'textures')).length,
    112,
  );
  assert.equal(
    fs.readdirSync(
      path.join(
        projectRoot,
        'imports',
        'gayax-appearance-assets',
        'nif-textures',
      ),
    ).length,
    14,
  );
  assert.deepEqual(
    metadata.nifs.map((entry) => entry.id),
    expectedItemModels,
  );
  assert.deepEqual(
    metadata.textures.map((entry) => entry.id),
    expectedTextures.filter((id) => !allItems.missingTextures.includes(id)),
  );

  const nifById = new Map(metadata.nifs.map((entry) => [entry.id, entry]));
  assert.deepEqual(nifById.get(108).referenceSets, [
    'lookcode',
    'defaultEquipment',
    'allItems',
  ]);
  assert.deepEqual(nifById.get(114).referenceSets, ['lookcode', 'allItems']);
  assert.deepEqual(nifById.get(116).referenceSets, [
    'defaultEquipment',
    'allItems',
  ]);
  assert.equal(nifById.get(247).entryName, '/0247.NIF');
  assert.equal(nifById.get(249).entryName, '/0249.NIF');
  assert.equal(nifById.get(135).parseStatus, 'parsed');
  assert.equal(nifById.get(135).parseError, null);
  assert.equal(nifById.get(135).summary.shapeCount, 15);
  assert.equal(nifById.get(135).summary.vertexCount, 168);
  assert.equal(nifById.get(135).summary.triangleCount, 188);
  assert.deepEqual(
    metadata.nifTextures.map((entry) => entry.id),
    [
      '0130_00',
      '0132_00',
      '0135_00',
      '0135_01',
      '0138_01',
      '0145_00',
      '0146_00',
      '0189_00',
      '0289_00',
      '0294_00',
      '0305_00',
      '0305_01',
      '0307_00',
      '0307_01',
    ],
  );
  for (let index = 0; index < metadata.nifTextures.length; index += 1) {
    const entry = metadata.nifTextures[index];
    const listed = manifest.nifTextures[index];
    const bytes = fs.readFileSync(path.join(projectRoot, entry.output));
    assert.equal(entry.fileName, `${entry.id}.png`);
    assert.equal(entry.url, `/api/appearance-assets/nif-textures/${entry.id}.png`);
    assert.equal(entry.sourcePackage, 'Resource/item_png.grs');
    assert.equal(entry.sourceKind, 'png');
    assert.equal(entry.derivedFromDds, false);
    assert.equal(entry.entryName, `/${entry.id}.png`);
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha256(bytes), entry.sha256);
    assert.deepEqual(parsePngHeader(bytes, entry.entryName), entry.header);
    assert.equal(listed.id, entry.id);
    assert.equal(listed.bytes, entry.bytes);
    assert.equal(listed.sha256, entry.sha256);
    assert.equal(listed.width, entry.header.width);
    assert.equal(listed.height, entry.header.height);
  }
  for (const entry of metadata.nifs) {
    assert.match(entry.entryName, /^\/\d{4}\.NIF$/);
    assert.equal(entry.selectionRule, 'data/item/%04d.nif');
  }

  const textureById = new Map(
    metadata.textures.map((entry) => [entry.id, entry]),
  );
  assert.deepEqual(textureById.get(4).referenceSets, [
    'lookcode',
    'defaultEquipment',
    'allItems',
  ]);
  assert.deepEqual(textureById.get(37).referenceSets, ['lookcode', 'allItems']);
  assert.deepEqual(textureById.get(105).referenceSets, [
    'defaultEquipment',
    'allItems',
  ]);
  assert.equal(textureById.has(121), false);
  assert.equal(textureById.has(126), false);
  assert.deepEqual(textureById.get(136).referenceSets, ['allItems']);
  assert.equal(textureById.get(136).derivedFromDds, true);

  assert.equal(manifest.inputs.length, 374);
  assert.equal(new Set(manifest.inputs.map((input) => input.output)).size, 374);
  for (const input of manifest.inputs) {
    const bytes = fs.readFileSync(path.join(projectRoot, input.output));
    assert.equal(bytes.length, input.decodedBytes);
    assert.equal(sha256(bytes), input.sha256);
  }
});

test('全部可解析外观 NIF 统计一致，PNG 与 DDS 派生 PNG 头及哈希有效', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  let blocks = 0;
  let shapes = 0;
  let vertices = 0;
  let triangles = 0;
  let billboardShapes = 0;
  const unsupported = [];
  for (const entry of metadata.nifs) {
    const bytes = fs.readFileSync(path.join(projectRoot, entry.output));
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha256(bytes), entry.sha256);
    if (entry.summary === null) {
      assert.equal(entry.parseStatus, 'unsupported');
      assert.ok(entry.parseError);
      assert.throws(
        () => parseNif(bytes, APPEARANCE_NIF_PARSE_OPTIONS),
        (error) => error.message === entry.parseError,
      );
      unsupported.push(entry.id);
      continue;
    }
    assert.equal(entry.parseStatus, 'parsed');
    assert.equal(entry.parseError, null);
    const parsed = parseNif(bytes, APPEARANCE_NIF_PARSE_OPTIONS);
    const lods = collectSceneLods(parsed);
    const sceneShapes = lods.flatMap((lod) => lod.shapes);
    assert.equal(parsed.blockCount, entry.summary.blockCount);
    assert.equal(lods.length, entry.summary.lodCount);
    assert.equal(sceneShapes.length, entry.summary.shapeCount);
    for (const shape of sceneShapes) {
      assert.ok(Array.isArray(shape.ancestorBlockTypes));
      assert.ok(
        shape.ancestorBlockTypes.every(
          (type) => typeof type === 'string' && type.length > 0,
        ),
      );
      assert.equal(
        shape.underBillboard,
        shape.ancestorBlockTypes.includes('NiBillboardNode'),
      );
      if (shape.underBillboard) billboardShapes += 1;
    }
    const entryVertices = sceneShapes.reduce(
      (sum, shape) => sum + shape.geometry.vertexCount,
      0,
    );
    const entryTriangles = sceneShapes.reduce(
      (sum, shape) => sum + shape.geometry.triangleCount,
      0,
    );
    assert.equal(entryVertices, entry.summary.vertexCount);
    assert.equal(entryTriangles, entry.summary.triangleCount);
    blocks += parsed.blockCount;
    shapes += sceneShapes.length;
    vertices += entryVertices;
    triangles += entryTriangles;
  }
  assert.deepEqual(unsupported, []);
  assert.deepEqual({ blocks, shapes, vertices, triangles, billboardShapes }, {
    blocks: 2_568,
    shapes: 356,
    vertices: 46_069,
    triangles: 51_522,
    billboardShapes: 41,
  });
  for (const entry of metadata.nifs.filter(
    (candidate) => candidate.referenceSets.includes('lookcode')
      || candidate.referenceSets.includes('defaultEquipment'),
  )) {
    assert.equal(entry.parseStatus, 'parsed', `关键 NIF ${entry.id}`);
  }

  const expectedHeaders = {
    4: [128, 256, 6],
    5: [128, 256, 6],
    7: [128, 256, 6],
    8: [128, 256, 6],
    13: [128, 256, 6],
    14: [128, 256, 6],
    16: [128, 256, 6],
    20: [128, 256, 6],
    22: [128, 256, 6],
    25: [128, 256, 6],
    29: [128, 256, 6],
    36: [256, 256, 2],
    37: [256, 256, 2],
    39: [128, 256, 6],
    42: [128, 256, 2],
    43: [256, 256, 2],
    44: [128, 256, 2],
    45: [128, 256, 6],
    47: [128, 256, 6],
    49: [256, 256, 2],
    53: [128, 256, 2],
    54: [128, 256, 2],
    55: [256, 256, 2],
    92: [256, 256, 3],
    94: [128, 128, 2],
    105: [256, 256, 2],
  };
  for (const entry of metadata.textures) {
    const bytes = fs.readFileSync(path.join(projectRoot, entry.output));
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha256(bytes), entry.sha256);
    assert.deepEqual(
      bytes.subarray(0, 8),
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    const header = parsePngHeader(bytes, entry.entryName);
    assert.deepEqual(entry.header, header);
    assert.equal(header.bitDepth, 8);
    assert.equal(header.compression, 0);
    assert.equal(header.filter, 0);
    assert.ok(header.interlace === 0 || header.interlace === 1);
    if (expectedHeaders[entry.id]) {
      assert.deepEqual(expectedHeaders[entry.id], [
        header.width,
        header.height,
        header.colorType,
      ]);
    }
    if (entry.derivedFromDds) {
      assert.equal(entry.sourceKind, 'dds-to-png');
      assert.equal(entry.sourcePackage, 'Resource/textures_dds.grs');
      assert.match(entry.entryName, /^\/\d{4}\.dds$/);
      assert.equal(entry.sourceDdsHeader.fourCC, 'DXT5');
      assert.equal(entry.sourceDdsHeader.width, header.width);
      assert.equal(entry.sourceDdsHeader.height, header.height);
      assert.equal(entry.sourceDdsBytes, 174_928);
      assert.equal(entry.sourceDdsSha256.length, 64);
      const input = manifest.inputs.find(
        (candidate) => candidate.id === entry.id && candidate.kind === 'dds-to-png',
      );
      assert.ok(input);
      assert.equal(input.sourceDecodedBytes, entry.sourceDdsBytes);
      assert.equal(input.sourceDecodedSha256, entry.sourceDdsSha256);
    } else {
      assert.equal(entry.sourceKind, 'png');
      assert.equal(entry.sourcePackage, 'Resource/textures_png.grs');
      assert.match(entry.entryName, /^\/\d{4}\.png$/i);
    }
  }
  assert.deepEqual(
    metadata.textures.filter((entry) => entry.derivedFromDds)
      .map((entry) => entry.id),
    [136, 137, 138, 139],
  );
  assert.deepEqual(
    metadata.textures.map((entry) => entry.id),
    metadata.referenceSets.allItems.textures.filter(
      (id) => !metadata.referenceSets.allItems.missingTextures.includes(id),
    ),
  );
});

test('只读资源查询支持规范 ID，显式暴露 DDS 派生并完整解析外观 NIF', () => {
  const metadata = readJson(metadataPath);
  assert.deepEqual(getAppearanceAssetManifest(), metadata);
  const summary = appearanceAssetSummary();
  assert.equal(summary.status, 'ready');
  assert.equal(summary.summary.itemNifs, 248);
  assert.equal(summary.summary.textures, 112);
  assert.equal(summary.summary.ddsDerivedTextures, 4);
  assert.equal(summary.summary.unavailableItemTextures, 2);
  assert.equal(summary.nifs.length, 248);
  assert.equal(summary.textures.length, 112);
  assert.equal(summary.nifTextures.length, 14);
  assert.equal(
    summary.nifs.filter((entry) => entry.parseStatus === 'unsupported').length,
    0,
  );
  assert.equal(summary.protocol.rulesSource, 'gayax-client+zoned-e40');
  assert.equal(summary.protocol.wordSlots, 32);
  assert.equal(summary.protocol.clientSlots, 22);
  assert.deepEqual(summary.protocol.reservedSlotIndices, [
    22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
  ]);
  assert.equal(summary.protocol.primitivePresetCount, 26);
  assert.equal(summary.protocol.visualSlots.length, 22);
  assert.equal(summary.protocol.activeWeaponGroups.length, 3);
  assert.deepEqual(
    summary.protocol.colorTables.map((table) => [table.name, table.count]),
    [
      ['hairBeard33', 33],
      ['body65', 65],
      ['slot21_17', 17],
    ],
  );
  assert.equal(summary.protocol.webIntegration.status, 'partial');
  assert.deepEqual(summary.protocol.baseLookcodePresets, {
    recordCount: 73,
    blockCount: 19,
    classRecordCount: 36,
    raceRecordCount: 37,
    combinationRule: 'race-gender-base-then-class-overlay',
    compositionConfidence: 'B-inferred',
    runtimeApplied: false,
    notAppliedReason: 'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
  });
  assert.equal(
    summary.protocol.webIntegration.basePresetSource,
    'web-replica-temporary',
  );
  assert.equal(summary.protocol.webIntegration.connected.length, 5);
  assert.deepEqual(
    summary.protocol.webIntegration.unresolved.map((entry) => entry.code),
    [
      'ITEM_KEY_ATTACHMENT_NOT_RENDERED',
      'DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED',
      'TOBJECTS_JOIN_UNRESOLVED',
      'BASE_LOOKCODE_PRESETS_NOT_MERGED',
      'NPC_APPEARANCE_NOT_CONNECTED',
      'CONDITIONAL_LOOKCODE_SLOTS_UNRESOLVED',
    ],
  );

  for (const input of [108, '108', '0108', '0108.nif', '0108.NIF']) {
    const nif = getAppearanceAssetNif(input);
    assert.equal(nif.id, 108);
    assert.equal(nif.fileName, '0108.nif');
    assert.equal(nif.contentType, 'application/octet-stream');
    assert.equal(fs.readFileSync(nif.filePath).length, nif.bytes);
  }
  const recovered = getAppearanceAssetNif('0135');
  assert.equal(recovered.id, 135);
  assert.equal(recovered.parseStatus, 'parsed');
  assert.equal(recovered.parseError, null);
  assert.equal(recovered.summary.shapeCount, 15);
  assert.equal(recovered.summary.vertexCount, 168);
  assert.equal(recovered.summary.triangleCount, 188);
  const recoveredParsed = parseNif(
    fs.readFileSync(recovered.filePath),
    APPEARANCE_NIF_PARSE_OPTIONS,
  );
  const recoveredShapes = collectSceneLods(recoveredParsed)
    .flatMap((lod) => lod.shapes);
  const billboardDescendants = recoveredShapes.filter(
    (shape) => shape.underBillboard,
  );
  assert.equal(recoveredShapes.length, 15);
  assert.equal(billboardDescendants.length, 14);
  assert.ok(billboardDescendants.every((shape) => (
    shape.ancestorBlockTypes.at(-1) === 'NiBillboardNode'
  )));
  assert.equal(
    recoveredShapes.filter((shape) => !shape.underBillboard).length,
    1,
  );

  for (const input of [4, '4', '0004', '0004.png', '0004.PNG']) {
    const texture = getAppearanceAssetTexture(input);
    assert.equal(texture.id, 4);
    assert.equal(texture.fileName, '0004.png');
    assert.equal(texture.contentType, 'image/png');
    assert.equal(texture.header.width, 128);
    assert.equal(fs.readFileSync(texture.filePath).length, texture.bytes);
  }
  const derived = getAppearanceAssetTexture('0136.png');
  assert.equal(derived.id, 136);
  assert.equal(derived.derivedFromDds, true);
  assert.equal(derived.sourceKind, 'dds-to-png');
  assert.equal(derived.header.height, 512);
  const listed = summary.textures.find((entry) => entry.id === 136);
  assert.equal(listed.derivedFromDds, true);
  assert.equal(getAppearanceAssetTexture(121), null);
  assert.equal(getAppearanceAssetTexture(126), null);

  for (const input of ['0135_00', '0135_00.png', '0135_00.PNG']) {
    const nativeTexture = getAppearanceAssetNifTexture(input);
    assert.equal(nativeTexture.id, '0135_00');
    assert.equal(nativeTexture.fileName, '0135_00.png');
    assert.equal(nativeTexture.contentType, 'image/png');
    assert.equal(nativeTexture.header.width, 64);
    assert.equal(nativeTexture.header.height, 128);
    assert.equal(
      fs.readFileSync(nativeTexture.filePath).length,
      nativeTexture.bytes,
    );
  }
  const listedNative = summary.nifTextures.find(
    (entry) => entry.id === '0307_01',
  );
  assert.equal(listedNative.fileName, '0307_01.png');
  assert.equal(listedNative.width, 64);
  assert.equal(listedNative.height, 64);
  assert.equal(listedNative.sourceKind, 'png');
  for (const input of [
    null,
    undefined,
    '',
    '0135',
    '0135_00.jpg',
    '0135_00.png%00',
    '../0135_00.png',
    '/0135_00.png',
  ]) {
    assert.equal(
      getAppearanceAssetNifTexture(input),
      null,
      String(input),
    );
  }

  for (const input of [
    null,
    undefined,
    '',
    0,
    -1,
    1.5,
    10_000,
    '9999',
    '../package.json',
    '..%2Fpackage.json',
    '0108.png',
    '0108.nif%00',
    '/0108.nif',
    'C:\\0108.nif',
  ]) {
    assert.equal(getAppearanceAssetNif(input), null, String(input));
  }
  for (const input of [
    null,
    undefined,
    '',
    0,
    -1,
    1.5,
    10_000,
    '9999',
    '../package.json',
    '..%2Fpackage.json',
    '0004.nif',
    '0004.png%00',
    '/0004.png',
    'C:\\0004.png',
  ]) {
    assert.equal(getAppearanceAssetTexture(input), null, String(input));
  }
});

test('重复运行导入器输出完全确定且文件内容不变', () => {
  const metadataBefore = fs.readFileSync(metadataPath);
  const manifestBefore = fs.readFileSync(manifestPath);
  const outputProjectRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-appearance-import-'),
  );
  try {
    const { metadata, manifest } = importAppearanceAssets({
      outputProjectRoot,
    });
    const outputMetadataPath = path.join(
      outputProjectRoot,
      'imports',
      'gayax-appearance-assets.json',
    );
    const outputManifestPath = path.join(
      outputProjectRoot,
      'imports',
      'gayax-appearance-assets.manifest.json',
    );
    const metadataAfter = fs.readFileSync(outputMetadataPath);
    const manifestAfter = fs.readFileSync(outputManifestPath);
    assert.deepEqual(metadataAfter, metadataBefore);
    assert.deepEqual(manifestAfter, manifestBefore);

    const watchedFiles = [
      ['nif', '0249.nif'],
      ['nif', '0135.nif'],
      ['textures', '0105.png'],
      ['textures', '0136.png'],
      ['nif-textures', '0135_00.png'],
      ['nif-textures', '0307_01.png'],
    ].map(([directory, name]) => {
      const filePath = path.join(
        outputProjectRoot,
        'imports',
        'gayax-appearance-assets',
        directory,
        name,
      );
      return { filePath, before: fs.readFileSync(filePath) };
    });
    importAppearanceAssets({ outputProjectRoot });
    for (const file of watchedFiles) {
      assert.deepEqual(fs.readFileSync(file.filePath), file.before);
    }
    assert.equal(metadata.summary.missingReferences.allItemsTextures.length, 2);
    assert.equal(metadata.summary.unsupportedItemNifs, 0);
    assert.equal(manifest.counts.inputs, 374);
    assert.equal(manifest.counts.nifTextures, 14);
  } finally {
    const resolvedTempRoot = path.resolve(outputProjectRoot);
    const resolvedSystemTemp = path.resolve(os.tmpdir());
    if (resolvedTempRoot.startsWith(`${resolvedSystemTemp}${path.sep}`)) {
      fs.rmSync(resolvedTempRoot, { recursive: true, force: true });
    }
  }
});
