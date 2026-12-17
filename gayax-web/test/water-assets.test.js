import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { evaluateNifUvController } from '../public/nif-controller-runtime.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  parseNif,
} from '../src/nif-format.js';
import {
  WATER_ASSET_PATHS,
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
  getWaterAssetManifest,
  getWaterNif,
  getWaterPlacementPlan,
  getWaterScene,
  getWaterSourceDds,
  getWaterSourcePng,
  getWaterTexture,
  getWaterZonePlacement,
  waterAssetSummary,
} from '../src/water-assets.js';
import {
  WATER_ASSET_SCHEMA,
  WATER_EXTRA_BLOCK_TYPES,
  WATER_PARSED_EXTRA_BLOCK_TYPES,
  importWaterAssets,
} from '../scripts/import-gayax-water.js';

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
  'gayax-water-assets.json',
);
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-water-assets.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-water-assets');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function near(actual, expected, epsilon = 1e-4, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function countBy(items, selector) {
  const counts = {};
  for (const item of items) {
    const key = String(selector(item));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function walkRelativeFiles(root) {
  const files = [];
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(absolute);
      } else if (entry.isFile()) {
        files.push(path.relative(root, absolute).replaceAll('\\', '/'));
      }
    }
  }
  visit(root);
  return files.sort();
}

function loadScenes(metadata) {
  const byId = new Map();
  for (const entry of metadata.nifs) {
    byId.set(entry.id, readJson(path.join(projectRoot, entry.scenePath)));
  }
  return byId;
}

test('水面三包身份、27 个 NIF、资源闭包与清单统计一致', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  assert.equal(WATER_ASSET_SCHEMA, 2);
  assert.equal(metadata.schema, WATER_ASSET_SCHEMA);
  assert.equal(metadata.status, 'ready');
  assert.equal(metadata.source, 'client-grs-water-resources');
  assert.equal(manifest.output, 'imports/gayax-water-assets.json');
  assert.equal(manifest.archiveReader, 'src/water-assets.js');
  assert.equal(manifest.outputBytes, fs.statSync(metadataPath).size);
  assert.equal(manifest.outputSha256, sha256(fs.readFileSync(metadataPath)));

  assert.deepEqual(
    metadata.packages.map((pkg) => ({
      path: pkg.path,
      rootName: pkg.rootName,
      bytes: pkg.bytes,
      entryCount: pkg.entryCount,
      sha256: pkg.sha256,
    })),
    [
      {
        path: 'Resource/Zone/water.grs',
        rootName: '/zone/water',
        bytes: 7199268,
        entryCount: 27,
        sha256: '974c48e96d30ef51f86f9cc0d9c27946c4128f6cf8990597c2685c321aa3c910',
      },
      {
        path: 'Resource/Zone/water_png.grs',
        rootName: '/textures/zone/water',
        bytes: 266894,
        entryCount: 38,
        sha256: 'd68b4fcad1a4b2c230c3acc045f9b7a89aa0f9d618a52f8fbf1cca121c8e4093',
      },
      {
        path: 'Resource/Zone/water_dds.grs',
        rootName: '/textures/zone/water',
        bytes: 821146,
        entryCount: 38,
        sha256: '59948b4f59e5aed0ddeb25a8370171c0fc1463b12e4432e0e9a0574a517d0e23',
      },
    ],
  );

  assert.deepEqual(metadata.nifs.map((entry) => entry.id), WATER_NIF_IDS);
  assert.deepEqual(
    metadata.textures.map((entry) => entry.fileName),
    WATER_TEXTURE_NAMES,
  );
  assert.deepEqual(
    manifest.nifs.map((entry) => entry.id),
    WATER_NIF_IDS,
  );
  assert.deepEqual(
    manifest.textures.map((entry) => entry.fileName),
    WATER_TEXTURE_NAMES,
  );
  assert.equal(metadata.summary.packages, 3);
  assert.equal(metadata.summary.packageEntries, 103);
  assert.equal(metadata.summary.sourceEntries, 103);
  assert.equal(metadata.summary.nifs, 27);
  assert.equal(metadata.summary.scenes, 27);
  assert.equal(metadata.summary.sourcePngs, 38);
  assert.equal(metadata.summary.sourceDds, 38);
  assert.equal(metadata.summary.runtimeTextures, 38);
  assert.equal(metadata.summary.referencedTextures, 38);
  assert.equal(metadata.summary.unreferencedTextures, 0);
  assert.equal(metadata.summary.missingSourceEntries, 0);
  assert.equal(metadata.summary.unresolvedTextureRefs, 0);
  assert.equal(metadata.summary.placementFamilies, 5);
  assert.equal(metadata.summary.placementModernZones, 6);
  assert.deepEqual(metadata.missing, {
    sourceEntries: [],
    unresolvedTextures: [],
  });
  assert.equal(metadata.inputs.length, 103);
  assert.equal(walkRelativeFiles(archiveRoot).length, 168);
});

test('27 个水面 NIF 可重解析，UV 关键帧布局与真实采样符合当前运行时', () => {
  const metadata = readJson(metadataPath);
  const scenes = loadScenes(metadata);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiTriStrips'), false);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiTriStripsData'), false);

  let blocks = 0;
  let parsedBlocks = 0;
  const unresolvedTypes = {};
  for (const entry of metadata.nifs) {
    const buffer = fs.readFileSync(
      path.join(archiveRoot, 'source', 'nif', `${entry.id}.nif`),
    );
    assert.equal(sha256(buffer), entry.sha256, entry.id);
    const parsed = parseNif(buffer, {
      extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
    });
    assert.equal(parsed.blockCount, entry.summary.blockCount, entry.id);
    blocks += parsed.blockCount;
    for (const block of parsed.blocks) {
      if (block.parsed) {
        parsedBlocks += 1;
      } else {
        unresolvedTypes[block.type] = (unresolvedTypes[block.type] ?? 0) + 1;
      }
    }
  }
  assert.equal(blocks, 2161);
  assert.equal(parsedBlocks, 2089);
  assert.deepEqual(unresolvedTypes, {
    NiKeyframeData: 52,
    NiParticleSystemController: 10,
    NiParticleGrowFade: 10,
  });
  assert.equal(metadata.summary.unresolvedBlockCount, 72);

  const uvControllers = [...scenes.values()].flatMap(
    (scene) => scene.uvControllers,
  );
  assert.equal(uvControllers.length, 407);
  assert.equal(metadata.summary.uvSetBindingsMatched, 407);
  for (const controller of uvControllers) {
    assert.equal(controller.frequency, 1);
    assert.equal(controller.phase, 0);
    assert.equal(controller.startTime, 0);
    assert.equal(controller.uvSetMatchStatus, 'matched-texture-slot-uvset');
    for (const group of controller.keyGroups.filter(
      (candidate) => candidate.numKeys > 0,
    )) {
      const expectedWidth = group.interpolation === 2 ? 4 : 2;
      assert.equal(group.interpolationKind, group.interpolation === 2
        ? 'quadratic'
        : 'linear');
      assert.ok(group.values.every((key) => key.length === expectedWidth));
    }
  }

  const longControllers = uvControllers.filter(
    (controller) => Math.abs(controller.endTime - 33.333336) < 1e-4,
  );
  assert.equal(longControllers.length, 376);
  assert.equal(
    longControllers.filter((controller) => controller.uvFlags === 1).length,
    188,
  );
  assert.equal(
    longControllers.filter((controller) => controller.uvFlags === 0).length,
    188,
  );
  assert.ok(
    longControllers.every(
      (controller) => controller.flags === 12
        && controller.keyGroups[1].interpolation === 2,
    ),
  );

  const waterfallControllers = [...scenes.entries()].flatMap(([id, scene]) => (
    scene.uvControllers
      .filter((controller) => Math.abs(controller.endTime - 16.666668) < 1e-4)
      .map((controller) => ({ id, controller }))
  ));
  assert.equal(waterfallControllers.length, 30);
  assert.equal(
    waterfallControllers.filter(
      ({ controller }) => controller.keyGroups[1].interpolation === 1,
    ).length,
    24,
  );
  assert.equal(
    waterfallControllers.filter(
      ({ controller }) => controller.keyGroups[1].interpolation === 2,
    ).length,
    6,
  );
  assert.deepEqual(
    countBy(
      waterfallControllers.filter(
        ({ controller }) => controller.keyGroups[1].interpolation === 1,
      ),
      ({ id }) => id,
    ),
    { w102: 9, w103: 7, w301: 5, w302: 3 },
  );
  assert.deepEqual(
    countBy(
      waterfallControllers.filter(
        ({ controller }) => controller.keyGroups[1].interpolation === 2,
      ),
      ({ id }) => id,
    ),
    { w400: 1, w403: 4, w404: 1 },
  );

  const w100Controllers = scenes.get('w100').uvControllers;
  const detailController = w100Controllers.find((entry) => entry.blockIndex === 8);
  const baseController = w100Controllers.find((entry) => entry.blockIndex === 9);
  assert.ok(detailController);
  assert.ok(baseController);
  const half = detailController.endTime / 2;
  assert.deepEqual(
    evaluateNifUvController(detailController, 0).offset,
    [0.5, 0],
  );
  near(
    evaluateNifUvController(detailController, half).offset[1],
    -0.5,
    1e-5,
    'detail vOffset at half period',
  );
  assert.deepEqual(
    evaluateNifUvController(detailController, detailController.endTime).offset,
    [0.5, -1],
  );
  assert.deepEqual(
    evaluateNifUvController(baseController, 0).offset,
    [0, 0],
  );
  near(
    evaluateNifUvController(baseController, half).offset[1],
    1,
    1e-5,
    'base vOffset at half period',
  );
  assert.deepEqual(
    evaluateNifUvController(baseController, baseController.endTime).offset,
    [0, 2],
  );

  const waterfallController = scenes.get('w102').uvControllers.find(
    (entry) => entry.blockIndex === 198,
  );
  assert.equal(waterfallController.uvFlags, 1);
  assert.equal(waterfallController.keyGroups[1].interpolationKind, 'linear');
  near(
    evaluateNifUvController(
      waterfallController,
      waterfallController.endTime / 2,
    ).offset[1],
    2,
    1e-5,
    'waterfall vOffset at half period',
  );

  const morphUv = scenes.get('w201').uvControllers.find(
    (entry) => entry.blockIndex === 41,
  );
  assert.equal(morphUv.flags, 8);
  assert.equal(morphUv.flagsDecoded.runtimeCycleMode, 'loop');
  near(
    evaluateNifUvController(morphUv, morphUv.endTime / 2).offset[1],
    1,
    1e-5,
    'w201 morph uv at half period',
  );
  near(
    evaluateNifUvController(
      morphUv,
      morphUv.endTime + morphUv.endTime / 2,
    ).offset[1],
    1,
    1e-5,
    'w201 morph uv wraps',
  );
});

test('贴图闭包、材质混合与纹理槽原值均由 27 个场景完整保留', () => {
  const metadata = readJson(metadataPath);
  const scenes = loadScenes(metadata);
  const shapes = [...scenes.values()].flatMap((scene) => scene.shapes);
  const materials = [...scenes.values()].flatMap((scene) => scene.materials);
  const textures = metadata.textures;

  assert.equal(shapes.length, 229);
  assert.equal(
    shapes.filter((shape) => shape.primitiveKind === 'mesh').length,
    219,
  );
  assert.equal(
    shapes.filter((shape) => shape.primitiveKind === 'rotating-particles')
      .length,
    10,
  );
  assert.equal(
    shapes.reduce((sum, shape) => sum + shape.sourceVertexCount, 0),
    108963,
  );
  assert.equal(
    shapes.reduce((sum, shape) => sum + shape.sourceTriangleCount, 0),
    90726,
  );
  assert.equal(metadata.summary.meshVertices, 50866);
  assert.equal(metadata.summary.particleVertices, 58097);
  assert.equal(materials.length, 42);
  assert.equal(metadata.summary.alphaPropertyBlocks, 30);
  assert.equal(metadata.summary.textureSourceBlocks, 63);

  const blendedShapes = shapes.filter((shape) => shape.alpha?.flags === 4333);
  assert.equal(blendedShapes.length, 223);
  assert.equal(shapes.filter((shape) => shape.alpha === null).length, 6);
  assert.ok(blendedShapes.every((shape) => (
    shape.alpha.blend === true
      && shape.alpha.sourceBlend === 6
      && shape.alpha.destinationBlend === 7
      && shape.alpha.blendSourceName === 'SRC_ALPHA'
      && shape.alpha.blendDestinationName === 'ONE_MINUS_SRC_ALPHA'
      && shape.alpha.test === false
      && shape.alpha.noSorter === false
  )));
  assert.equal(
    shapes.filter((shape) => shape.material?.name === 'Default Standard')
      .length,
    6,
  );

  for (const [name, expectedAlpha] of [
    ['avartron_water', 0.4],
    ['avartron_water02', 0.8],
    ['big_waterfall', 0.9],
    ['small_waterfall', 0.9],
    ['Material #3744', 0.5],
  ]) {
    const material = materials.find((entry) => entry.name === name);
    assert.ok(material, name);
    near(material.alpha, expectedAlpha, 1e-5, `${name} alpha`);
  }

  const slots = shapes.flatMap((shape) => shape.texturing?.slots ?? []);
  assert.equal(slots.length, 417);
  assert.deepEqual(metadata.summary.textureSlots, {
    base: 229,
    detail: 188,
    baseUv0: 213,
    baseUv1: 16,
    detailUv1: 188,
    total: 417,
  });
  assert.ok(slots.every((slot) => (
    slot.clampMode === 3
      && slot.filterMode === 2
      && slot.formatPrefs
      && slot.formatPrefs.useMipmaps === 2
      && slot.formatPrefs.alphaFormat === 3
  )));

  assert.equal(textures.length, 38);
  assert.ok(textures.every((texture) => (
    texture.width === 64
      && texture.height === 64
      && texture.dds.header.width === 128
      && texture.dds.header.height === 128
      && texture.referenceCount > 0
      && texture.derivedFromDds === false
      && texture.sourceKind === 'original-png-with-original-dds'
  )));
  assert.equal(textures.reduce(
    (sum, texture) => sum + texture.referencedBy.length,
    0,
  ), 417);
  assert.deepEqual(
    countBy(textures, (texture) => texture.colorType),
    { 2: 10, 3: 23, 6: 5 },
  );
  assert.equal(
    textures.filter((texture) => texture.hasTrnsChunk).length,
    5,
  );
  assert.deepEqual(
    countBy(textures, (texture) => texture.dds.fourCC),
    { DXT3: 24, DXT5: 14 },
  );
  assert.deepEqual(
    countBy(textures, (texture) => texture.dds.mipMapCount),
    { 0: 3, 8: 35 },
  );
  assert.equal(metadata.summary.pngUniqueHashes, 9);
  assert.equal(metadata.summary.ddsUniqueHashes, 10);

  const w100 = textures.find((texture) => texture.fileName === 'w100_00.png');
  assert.ok(w100);
  assert.equal(w100.bytes, 5732);
  assert.equal(
    w100.sha256,
    'f777a7e9f97f58e3956658a61f9ae692af1fed429417c244d12a8d8db9795846',
  );
  assert.equal(w100.dds.bytes, 22000);
  assert.equal(
    w100.dds.sha256,
    '6a3c695b3e2d1c327a299591bf9b7d196d962209abf98180ea6a547f55488cdc',
  );
  assert.ok(
    metadata.duplicateGroups.png.every(
      (group) => group.fileNames.every((name) => name.endsWith('.png')),
    ),
  );
  assert.ok(
    metadata.duplicateGroups.dds.every(
      (group) => group.fileNames.every((name) => name.endsWith('.dds')),
    ),
  );
});

test('节点关键帧、瀑布 morph、粒子块边界与摆放证据明确区分已闭合和未闭合项', () => {
  const metadata = readJson(metadataPath);
  const scenes = loadScenes(metadata);
  const keyframeControllers = [...scenes.values()].flatMap(
    (scene) => scene.keyframeControllers,
  );
  const keyframeData = [...scenes.values()].flatMap(
    (scene) => scene.keyframeData,
  );
  assert.equal(keyframeControllers.length, 52);
  assert.equal(keyframeData.length, 52);
  assert.equal(metadata.summary.keyframeDataStatic, 52);
  assert.equal(metadata.summary.keyframeDataAnimated, 0);
  assert.ok(keyframeData.every((data) => (
    data.remainingBytes === 0
      && data.consumedBytes === data.byteLength
      && data.rotationAnimated === false
      && data.translationAnimated === false
      && data.scaleAnimated === false
      && data.animated === false
  )));

  const morphScene = scenes.get('w201');
  assert.equal(morphScene.morphControllers.length, 1);
  const morph = morphScene.morphControllers[0];
  assert.equal(morph.blockIndex, 40);
  assert.equal(morph.targetBlockIndex, 39);
  assert.equal(morph.targetBlockType, 'NiTriShape');
  assert.equal(morph.dataBlockIndex, 43);
  assert.equal(morph.dataBlockType, 'NiMorphData');
  assert.equal(morph.nextControllerRef, 41);
  assert.equal(morph.morphCount, 6);
  assert.equal(morph.vertexCount, 30);
  assert.equal(morph.totalKeyCount, 36);
  assert.equal(morph.runtimeStatus, 'evidence-only-unimplemented');
  const morphTarget = morphScene.shapes.find((shape) => shape.blockIndex === 39);
  assert.equal(morphTarget.material.name, 'big_waterfall');
  assert.equal(morphTarget.geometryBlockIndex, 48);
  for (let timeIndex = 0; timeIndex < 6; timeIndex += 1) {
    for (let morphIndex = 0; morphIndex < 6; morphIndex += 1) {
      const target = morph.morphs[morphIndex];
      assert.equal(target.interpolation, 3);
      assert.equal(target.keyCount, 6);
      assert.equal(target.vertexCount, 30);
      near(
        target.keys[timeIndex].time,
        timeIndex / 3,
        1e-5,
        `morph ${morphIndex} time ${timeIndex}`,
      );
      assert.equal(target.keys[timeIndex].tensionBiasContinuity.length, 3);
      near(
        target.keys[timeIndex].value,
        morphIndex === timeIndex ? 1 : 0,
        1e-6,
        `morph ${morphIndex} weight ${timeIndex}`,
      );
    }
  }

  const particles = [...scenes.entries()].flatMap(([id, scene]) => (
    scene.particleSystems.map((particle) => ({ id, ...particle }))
  ));
  assert.equal(particles.length, 10);
  assert.deepEqual(
    countBy(particles, (particle) => particle.id),
    { w102: 3, w103: 2, w201: 1, w301: 2, w302: 2 },
  );
  assert.equal(
    particles.reduce((sum, particle) => sum + particle.dataVertexCount, 0),
    58097,
  );
  assert.ok(particles.every((particle) => (
    particle.dataBlockType === 'NiRotatingParticlesData'
      && Number.isInteger(particle.dataBlockIndex)
      && particle.controllerType === 'NiParticleSystemController'
      && particle.controllerParsed === false
      && particle.adjacentBlockType === 'NiParticleGrowFade'
      && particle.adjacentLinkEvidence
        === 'block-order-adjacent-unverified-ref'
  )));

  for (const entry of metadata.nifs) {
    assert.equal(entry.placement.legacySourceFamily, entry.id.slice(1, 2));
    assert.equal(
      entry.placement.legacyLoaderFamily,
      Number(entry.id.slice(1, 2)),
    );
    assert.equal(entry.placement.modernZoneId, null);
    assert.equal(entry.placement.placementStatus, 'source-world-space-unverified');
    assert.equal(
      entry.placement.runtimePlacementStatus,
      'environment-aligned-candidate',
    );
    assert.equal(entry.placement.sourceCoordinates, 'nif-world-space-preplaced');
  }
  for (const scene of scenes.values()) {
    assert.equal(scene.placement.modernZoneId, null);
    assert.equal(scene.placement.webglConversion, WATER_WEBGL_CONVERSION);
  }
});

test('水面家族加载、现代 Zone 候选、旧区重叠与坐标轴清单闭合', () => {
  const metadata = readJson(metadataPath);
  const plan = metadata.placementPlan;
  assert.deepEqual(
    Object.values(WATER_LOADER_FAMILIES).map((ids) => ids.length),
    [5, 5, 5, 8, 4],
  );
  assert.equal(WATER_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(WATER_WORLD_SCALE, 0.05);
  assert.equal(
    WATER_WEBGL_CONVERSION,
    'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
  );
  assert.equal(metadata.format.coordinateConversion, WATER_WEBGL_CONVERSION);
  assert.equal(metadata.format.clientUnitsPerWorldUnit, 20);
  assert.equal(metadata.format.worldScale, 0.05);
  assert.equal(plan.schema, 1);
  assert.equal(plan.status, 'ready');
  assert.equal(plan.families.length, 5);
  assert.equal(plan.families.flatMap((family) => family.nifIds).length, 27);
  assert.equal(plan.evidence.loaderFamily.grade, 'A');
  assert.equal(plan.evidence.legacyZoneJoin.grade, 'B');
  assert.equal(plan.evidence.modernZoneJoin.grade, 'B');
  assert.equal(plan.evidence.serverEntityJoin.grade, 'D');
  assert.equal(plan.evidence.originalRuntimeOrientation.grade, 'C');
  assert.equal(plan.evidence.modernRuntimeOrientation.grade, 'B');
  assert.equal(
    plan.coordinateSystem.modernAlignmentBasis,
    'B-inferred-from-environment-pipeline-(x,y,z)->(x,z,+y)',
  );
  assert.deepEqual(plan.runtimeIntegration, {
    rendererWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
  });

  assert.deepEqual(
    plan.modernZones.map((zone) => ({
      modernZoneId: zone.modernZoneId,
      loaderFamily: zone.loaderFamily,
      evidenceGrade: zone.evidenceGrade,
      requiresDynamicVerification: zone.requiresDynamicVerification,
      nifCount: zone.nifIds.length,
    })),
    [
      {
        modernZoneId: 199,
        loaderFamily: 1,
        evidenceGrade: 'B',
        requiresDynamicVerification: false,
        nifCount: 5,
      },
      {
        modernZoneId: 299,
        loaderFamily: 2,
        evidenceGrade: 'B',
        requiresDynamicVerification: false,
        nifCount: 5,
      },
      {
        modernZoneId: 399,
        loaderFamily: 3,
        evidenceGrade: 'B',
        requiresDynamicVerification: false,
        nifCount: 5,
      },
      {
        modernZoneId: 410,
        loaderFamily: 4,
        evidenceGrade: 'C',
        requiresDynamicVerification: true,
        nifCount: 8,
      },
      {
        modernZoneId: 499,
        loaderFamily: 4,
        evidenceGrade: 'B',
        requiresDynamicVerification: false,
        nifCount: 8,
      },
      {
        modernZoneId: 599,
        loaderFamily: 5,
        evidenceGrade: 'B',
        requiresDynamicVerification: false,
        nifCount: 4,
      },
    ],
  );

  const w100 = metadata.nifs.find((entry) => entry.id === 'w100');
  assert.deepEqual(w100.placement.clientPaths, {
    packed: '/zone/water/w100.nif',
    loose: 'Data/zone/w100.nif',
  });
  assert.deepEqual(w100.bounds.source.min, [-69000, 900000, -430.702392578125]);
  for (const [actual, expected] of [
    [w100.bounds.serverWorld.min[0], -3450],
    [w100.bounds.serverWorld.min[1], 45000],
    [w100.bounds.serverWorld.min[2], -21.53511962890625],
    [w100.bounds.webgl.min[0], -3450],
    [w100.bounds.webgl.min[1], -21.53511962890625],
    [w100.bounds.webgl.min[2], 45000],
  ]) {
    near(actual, expected, 1e-9, 'w100 coordinate conversion');
  }
  assert.deepEqual(w100.placement.modernZoneCandidates[0].localBounds, {
    minX: 6550,
    maxX: 7350.000781,
    minZ: 15000,
    maxZ: 16400,
    minY: -21.53512,
    maxY: -18.073254,
  });

  const candidateIds = (nifId, field = 'legacyZoneCandidates') => metadata.nifs
    .find((entry) => entry.id === nifId)
    .placement[field]
    .map((candidate) => candidate.legacyZoneId);
  assert.deepEqual(candidateIds('w102'), ['102', '101', '103']);
  assert.deepEqual(candidateIds('w103'), ['103', '104']);
  assert.deepEqual(candidateIds('w104'), ['104']);
  assert.deepEqual(candidateIds('w104', 'legacyBoundaryFalsePositives'), ['401']);
  const w102 = metadata.nifs.find((entry) => entry.id === 'w102');
  near(
    w102.placement.legacyZoneCandidates[0].bboxContainment,
    0.7461,
    1e-4,
    'w102 legacy containment',
  );
  assert.equal(
    w102.placement.modernZoneCandidates[0].status,
    'within-modern-zone',
  );

  for (const [nifId, containment] of [
    ['w202', 0.875],
    ['w203', 0.807692],
  ]) {
    const candidate = metadata.nifs
      .find((entry) => entry.id === nifId)
      .placement.modernZoneCandidates[0];
    assert.equal(candidate.modernZoneId, 299);
    assert.equal(candidate.status, 'partial-outside-modern-zone');
    near(candidate.bboxContainment, containment, 1e-6, `${nifId} modern`);
    assert.ok(candidate.localBounds.minZ < 0);
  }
  assert.equal(
    metadata.nifs.find((entry) => entry.id === 'w104')
      .placement.modernZoneCandidates[0].boundaryToleranceApplied,
    true,
  );
  const w403Zone410 = metadata.nifs
    .find((entry) => entry.id === 'w403')
    .placement.modernZoneCandidates
    .find((candidate) => candidate.modernZoneId === 410);
  assert.equal(w403Zone410.status, 'outside-modern-zone');
  assert.equal(w403Zone410.boundaryContactOnly, true);
  assert.ok(
    plan.boundaryFalsePositives.some(
      (entry) => entry.nifId === 'w409'
        && entry.legacyZoneId === '301'
        && entry.overlapArea < 1,
    ),
  );
  assert.ok(
    plan.boundaryFalsePositives.some(
      (entry) => entry.nifId === 'w403'
        && entry.legacyZoneId === '410'
        && entry.overlapWidth < 0.01,
    ),
  );
});

test('白名单读取模块只开放已归档资源并拒绝非法标识与路径', () => {
  const manifest = getWaterAssetManifest();
  assert.equal(manifest.schema, WATER_ASSET_SCHEMA);
  assert.equal(manifest.status, 'ready');
  const summary = waterAssetSummary();
  assert.equal(summary.summary.nifs, 27);
  assert.equal(summary.nifs.length, 27);
  assert.equal(summary.textures.length, 38);
  assert.deepEqual(summary.placementPlan, getWaterPlacementPlan());
  assert.equal(summary.evidence.materialAndBlend.includes('flags=4333'), true);
  assert.equal(WATER_ASSET_PATHS.archiveRoot, archiveRoot);
  assert.deepEqual(
    getWaterZonePlacement('199').nifIds,
    ['w100', 'w101', 'w102', 'w103', 'w104'],
  );
  assert.equal(getWaterZonePlacement('199').assets.length, 5);
  assert.equal(
    getWaterZonePlacement('199').assets[0].sceneUrl,
    '/api/water-assets/scenes/w100.json',
  );
  assert.equal(
    getWaterZonePlacement('199').assets[0].runtimePlacementStatus,
    'environment-aligned-candidate',
  );
  assert.equal(getWaterZonePlacement(410).requiresDynamicVerification, true);
  assert.deepEqual(
    getWaterZonePlacement(599).nifIds,
    ['w500', 'w501', 'w502', 'w503'],
  );
  for (const invalid of [null, undefined, '', '199x', '999', '../199']) {
    assert.equal(getWaterZonePlacement(invalid), null);
  }

  for (const id of WATER_NIF_IDS) {
    const scene = getWaterScene(id.toUpperCase());
    assert.ok(scene, id);
    assert.equal(scene.id, id);
    assert.equal(scene.fileName, `${id}.json`);
    assert.equal(scene.contentType, 'application/json; charset=utf-8');
    assert.equal(scene.filePath.startsWith(`${archiveRoot}${path.sep}`), true);
    assert.equal(scene.bytes, fs.statSync(scene.filePath).size);
    assert.equal(readJson(scene.filePath).id, id);

    const nif = getWaterNif(`${id}.NIF`);
    assert.ok(nif, id);
    assert.equal(nif.id, id);
    assert.equal(nif.fileName, `${id}.nif`);
    assert.equal(nif.contentType, 'application/octet-stream');
    assert.equal(nif.filePath.startsWith(`${archiveRoot}${path.sep}`), true);
    assert.equal(nif.bytes, fs.statSync(nif.filePath).size);
  }

  for (const textureName of WATER_TEXTURE_NAMES) {
    const ddsName = `${textureName.slice(0, -4)}.dds`;
    const texture = getWaterTexture(textureName);
    assert.ok(texture, textureName);
    assert.equal(texture.fileName, textureName);
    assert.equal(texture.contentType, 'image/png');
    assert.deepEqual(
      [...fs.readFileSync(texture.filePath).subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );

    const sourcePng = getWaterSourcePng(textureName);
    assert.ok(sourcePng, textureName);
    assert.equal(sourcePng.bytes, texture.bytes);
    assert.equal(sourcePng.sha256, texture.sha256);

    const sourceDds = getWaterSourceDds(ddsName);
    assert.ok(sourceDds, ddsName);
    assert.equal(sourceDds.fileName, ddsName);
    assert.equal(sourceDds.contentType, 'application/octet-stream');
    assert.equal(
      fs.readFileSync(sourceDds.filePath).subarray(0, 4).toString('ascii'),
      'DDS ',
    );
  }

  for (const invalid of [
    null,
    undefined,
    '',
    '../w100',
    'w100/../w100',
    'w999',
    'w100.nif.bak',
    'w100.json',
  ]) {
    assert.equal(getWaterScene(invalid), null);
    assert.equal(getWaterNif(invalid), null);
  }
  assert.equal(getWaterTexture('w100_00.dds'), null);
  assert.equal(getWaterTexture('../w100_00.png'), null);
  assert.equal(getWaterTexture('w100_00.PNG.bak'), null);
  assert.equal(getWaterSourcePng('w100_00.dds'), null);
  assert.equal(getWaterSourceDds('w100_00.png'), null);
  assert.equal(getWaterSourceDds('../w100_00.dds'), null);
});

test('确定性导入在临时目录重跑后与正式归档逐字节一致', (t) => {
  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-water-assets-'),
  );
  t.after(() => {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  });
  const first = importWaterAssets({ clientDir, outputRoot: temporaryRoot });
  assert.equal(first.metadata.schema, WATER_ASSET_SCHEMA);
  assert.equal(first.metadata.summary.nifs, 27);
  assert.equal(first.metadata.summary.sourceEntries, 103);

  const officialFiles = [
    'gayax-water-assets.json',
    'gayax-water-assets.manifest.json',
    ...walkRelativeFiles(archiveRoot).map(
      (relative) => `gayax-water-assets/${relative}`,
    ),
  ].sort();
  const temporaryImports = path.join(temporaryRoot, 'imports');
  const temporaryFiles = walkRelativeFiles(temporaryImports);
  assert.deepEqual(temporaryFiles, officialFiles);
  assert.equal(temporaryFiles.length, 170);
  for (const relative of officialFiles) {
    const official = fs.readFileSync(path.join(projectRoot, 'imports', relative));
    const temporary = fs.readFileSync(path.join(temporaryImports, relative));
    assert.equal(sha256(temporary), sha256(official), relative);
    assert.equal(Buffer.compare(temporary, official), 0, relative);
  }
});
