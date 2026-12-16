import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  buildCharacterModelRenderData,
  buildEnvironmentModelMatrix,
  resolveEnvironmentPlacement,
} from '../public/world-renderer.js';
import { prepareStageWorld } from '../public/character-stage.js';
import {
  environmentAssetSummary,
  getEnvironmentAssetArchive,
  getEnvironmentMeshPackage,
  getEnvironmentTexture,
  getVegetationSceneLayout,
  getVegetationZoneLayout,
} from '../src/environment-assets.js';
import { createApplication } from '../src/server.js';
import {
  VEGETATION_MODEL_TABLES,
  buildVegetationLayout,
  convertType7Record,
  parseTreeMappingTable,
} from '../src/vegetation-layout.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

test('type7 转换按 ftol 首匹配并在阈值未命中、零缩放或目标缺失时回退', () => {
  const mapping = parseTreeMappingTable(`
# id threshold-1 threshold-2 threshold-3 threshold-4 model scale-1 scale-2 scale-3 scale-4
3 100 200 300 400 17 0.5 1.25 2 3
4 100 100 500 600 18 0 0.75 1.5 2
`);
  assert.equal(mapping.rows.length, 2);
  assert.equal(mapping.rows[0].thresholds.length, 4);
  assert.equal(mapping.rows[0].scales.length, 4);
  const baseRecord = (id, transformB) => ({
    type: 7,
    id,
    raw: {
      clientWorldX: 100,
      clientWorldY: 200,
      elevation: 30,
      transformA: 0.25,
      transformB,
      boundExtent: 40,
    },
  });

  const truncated = convertType7Record(
    baseRecord(3, 200.9),
    mapping,
    { availableModelIds: new Set([17, 18]) },
  );
  assert.equal(truncated.type, 0);
  assert.equal(truncated.id, 17);
  assert.equal(truncated.raw.transformB, 1.25);
  assert.equal(truncated.raw.clientWorldX, 100);
  assert.equal(truncated.conversion.originalType, 7);
  assert.equal(truncated.conversion.originalTransformB, 200.9);
  assert.equal(truncated.conversion.truncatedTransformB, 200);
  assert.equal(truncated.conversion.matchIndex, 1);
  assert.equal(truncated.conversion.mapped, true);
  assert.equal(truncated.conversion.fallback, false);

  const negative = convertType7Record(
    baseRecord(4, -99.5),
    mapping,
    { availableModelIds: new Set([17, 18]) },
  );
  assert.equal(negative.conversion.truncatedTransformB, -99);
  assert.equal(negative.conversion.fallbackReason, 'threshold-mismatch');
  assert.equal(negative.id, 0);
  assert.equal(negative.raw.transformB, 1);

  const firstDuplicateMatch = convertType7Record(
    baseRecord(4, 100),
    mapping,
    { availableModelIds: new Set([17, 18]) },
  );
  assert.equal(firstDuplicateMatch.conversion.matchIndex, 0);
  assert.equal(firstDuplicateMatch.conversion.fallbackReason, 'zero-or-invalid-scale');
  assert.equal(firstDuplicateMatch.id, 0);
  assert.equal(firstDuplicateMatch.raw.transformB, 1);

  const missingTarget = convertType7Record(
    baseRecord(3, 400),
    mapping,
    { availableModelIds: new Set([18]) },
  );
  assert.equal(missingTarget.conversion.fallbackReason, 'missing-target-model');
  assert.equal(missingTarget.id, 0);

  const missingRow = convertType7Record(
    baseRecord(99, 100),
    mapping,
    { availableModelIds: new Set([17, 18]) },
  );
  assert.equal(missingRow.conversion.fallbackReason, 'missing-mapping-row');
  assert.equal(missingRow.conversion.mapped, false);
});

test('植被布局锁定六区真实树草计数、type7 映射回退与四条越表未决记录', () => {
  const layout = buildVegetationLayout();
  assert.equal(layout.useRealTree, false);
  assert.deepEqual(VEGETATION_MODEL_TABLES[0], {
    type: 0,
    kind: 'tree',
    tableKey: 'trees',
    tableFile: 'trees.txt',
    directory: 'trees',
    packageKey: 'trees',
    texturePackageKey: 'treesPng',
  });
  assert.deepEqual(layout.summary, {
    useRealTree: false,
    rawClassicTreeRecordsIncludingUnresolved: 5460,
    resolvedClassicTreeInstances: 5456,
    unresolvedClassicTreeRecords: 4,
    type0ResolvedClassicTrees: 1968,
    type0UnresolvedCount: 4,
    type7Matched: 3409,
    type7Fallback: 79,
    grassInstances: 193,
    renderedInstanceCount: 5649,
    archivedModelCount: 86,
    referencedUniqueModelCount: 38,
    archivedTreeModelCount: 41,
    archivedGrassModelCount: 45,
    unresolvedRecordCount: 4,
    nonModernRawVegetationRecordCount: 0,
  });
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(layout.summariesByZone).map(([zoneId, summary]) => [
        zoneId,
        {
          tree: summary.treeInstanceCount,
          grass: summary.grassInstanceCount,
          matched: summary.type7MatchedCount,
          fallback: summary.type7FallbackCount,
          unresolved: summary.unresolvedRecordCount,
        },
      ]),
    ),
    {
      199: { tree: 1593, grass: 14, matched: 1593, fallback: 0, unresolved: 4 },
      299: { tree: 1072, grass: 104, matched: 990, fallback: 63, unresolved: 0 },
      399: { tree: 842, grass: 75, matched: 826, fallback: 16, unresolved: 0 },
      410: { tree: 9, grass: 0, matched: 0, fallback: 0, unresolved: 0 },
      499: { tree: 1812, grass: 0, matched: 0, fallback: 0, unresolved: 0 },
      599: { tree: 128, grass: 0, matched: 0, fallback: 0, unresolved: 0 },
    },
  );
  assert.deepEqual(
    layout.unresolvedReferences.map((record) => [
      record.modernZoneId,
      record.sourceZoneId,
      record.recordIndex,
      record.type,
      record.id,
      record.reason,
    ]),
    [
      [199, 100, 15, 0, 42, 'model-id-outside-table'],
      [199, 100, 16, 0, 41, 'model-id-outside-table'],
      [199, 100, 17, 0, 43, 'model-id-outside-table'],
      [199, 100, 18, 0, 44, 'model-id-outside-table'],
    ],
  );
  assert.equal(layout.models.length, 86);
  assert.equal(layout.models.filter((model) => model.kind === 'tree').length, 41);
  assert.equal(layout.models.filter((model) => model.kind === 'grass').length, 45);
  assert.equal(
    layout.models.filter((model) => model.referenced).length,
    38,
  );
  assert.match(layout.boundaries.unlistedArchiveNif, /tree_ch01\.NIF/);
  assert.match(layout.boundaries.speedTreeUnsupported, /268 DDS/);

  const converted = layout.layoutsByZone['199'].records.find(
    (record) => record.sourceType === 7 && record.sourceId === 0,
  );
  assert.equal(converted.type, 0);
  assert.equal(converted.conversion.originalType, 7);
  assert.equal(converted.raw.transformB, converted.conversion.resolvedScale);
  assert.equal(converted.sourceRaw.transformB, converted.conversion.originalTransformB);

  const fallback = layout.layoutsByZone['299'].records.find(
    (record) => record.conversion?.fallback === true,
  );
  assert.equal(fallback.id, 0);
  assert.equal(fallback.assetId, 'tree-b11');
  assert.equal(fallback.raw.transformB, 1);

  const grass = layout.layoutsByZone['299'].records.find(
    (record) => record.kind === 'grass',
  );
  assert.equal(grass.sourceRaw.boundExtent < 0, true);
  assert.equal(grass.derivedTransform.footprintRadiusClient > 0, true);
  assert.equal(
    grass.derivedTransform.boundExtentSemantics,
    'negative-bound-unresolved-absolute-radius-for-culling',
  );
});

test('统一归档闭合 86 个植被模型、405 个材质色子网格与真实 alpha 统计', () => {
  const archive = getEnvironmentAssetArchive();
  const layout = buildVegetationLayout();
  const summary = environmentAssetSummary();
  assert.equal(archive.vegetation.summary.renderedInstanceCount, 5649);
  assert.equal(archive.vegetation.models.length, 86);
  assert.equal(archive.vegetation.unresolvedReferences.length, 4);
  assert.deepEqual(summary.vegetation, {
    schema: archive.vegetation.schema,
    status: archive.vegetation.status,
    source: archive.vegetation.source,
    useRealTree: false,
    coordinateSystem: archive.vegetation.coordinateSystem,
    summary: archive.vegetation.summary,
    models: archive.vegetation.models.map((model) => ({
      assetId: model.assetId,
      type: model.type,
      kind: model.kind,
      tableKey: model.tableKey,
      modelId: model.modelId,
      modelIds: [...model.modelIds],
      entryName: model.entryName,
      fileName: model.fileName,
      normalizedEntryName: model.normalizedEntryName,
      packageKey: model.packageKey,
      texturePackageKey: model.texturePackageKey,
      referenced: model.referenced,
      referenceCount: model.referenceCount,
    })),
    referencedModelAssetIds: archive.vegetation.referencedModelAssetIds,
    layoutsByZone: archive.vegetation.layoutsByZone,
    summariesByZone: archive.vegetation.summariesByZone,
    unresolvedReferences: archive.vegetation.unresolvedReferences,
    boundaries: archive.vegetation.boundaries,
  });
  assert.equal(getVegetationZoneLayout('499').records.length, 1812);
  assert.equal(getVegetationSceneLayout('299').summary.instanceCount, 1176);
  assert.equal(getVegetationZoneLayout('120'), null);
  assert.equal(getVegetationSceneLayout('../199'), null);

  const assets = archive.assets.filter((asset) => asset.role === 'vegetation');
  assert.equal(assets.length, 86);
  let alphaTest = 0;
  let alphaBlend = 0;
  let materialOnly = 0;
  let textured = 0;
  let materialTriangles = 0;
  for (const asset of assets) {
    assert.match(asset.meshUrl, /^\/api\/environment-assets\/meshes\/[a-z0-9-]+\.json$/);
    const mesh = getEnvironmentMeshPackage(asset.id);
    assert.ok(mesh);
    const decoded = decodeCharacterModelPackage(mesh);
    for (const primitive of decoded.lods[0].primitives) {
      validatePrimitiveGeometry(primitive, primitive.geometry);
      if (primitive.alpha.test) alphaTest += 1;
      if (primitive.alpha.blend) alphaBlend += 1;
      if (primitive.materialOnly) {
        materialOnly += 1;
        materialTriangles += primitive.triangleCount;
        assert.equal(primitive.texture, null);
        assert.equal(primitive.materialOnly, true);
        assert.equal(primitive.material.diffuse.length, 3);
      } else {
        textured += 1;
        assert.ok(getEnvironmentTexture(primitive.texture.fileName));
      }
    }
    assert.equal(mesh.bounds.min[1], 0);
  }
  assert.deepEqual(
    { alphaTest, alphaBlend, materialOnly, textured, materialTriangles },
    {
      alphaTest: 1562,
      alphaBlend: 38,
      materialOnly: 405,
      textured: 1755,
      materialTriangles: 19880,
    },
  );

  const ggot6 = getEnvironmentMeshPackage('grass-ggot-6');
  assert.equal(ggot6.summary.sourceShapes, 9);
  assert.equal(ggot6.summary.outputShapes, 9);
  assert.equal(ggot6.summary.materialColoredShapes, 7);
  assert.equal(ggot6.summary.textureCount, 1);
  assert.equal(ggot6.summary.materialColorTriangles, 814);
  const renderData = buildCharacterModelRenderData(
    decodeCharacterModelPackage(ggot6),
    { includeAllPrimitives: true },
  );
  assert.equal(renderData.primitiveCount, 9);
  assert.equal(renderData.materialOnlyPrimitiveCount, 7);
  assert.equal(renderData.materialOnlyBatchCount, 3);
  assert.equal(renderData.textures.length, 1);
  assert.deepEqual(
    renderData.batches
      .filter((batch) => batch.materialOnly)
      .map((batch) => batch.materialColor),
    [
      [0.10196079313755035, 0.6941176652908325, 0.5803921818733215],
      [0.1098039299249649, 0.1098039299249649, 0.6941176652908325],
      [0.5882353186607361, 0.5882353186607361, 0.5882353186607361],
    ],
  );
  assert.equal(
    renderData.batches
      .filter((batch) => batch.materialOnly)
      .every((batch) => batch.texture.kind === 'material-color'),
    true,
  );

  const treeB11 = getEnvironmentMeshPackage('tree-b11');
  assert.equal(treeB11.summary.materialColoredShapes, 4);
  assert.equal(treeB11.summary.materialColorTriangles, 50);
  assert.equal(treeB11.summary.outputShapes, 10);
  assert.equal(
    layout.referencedModelAssetIds.includes('tree-b11'),
    true,
  );
  assert.equal(fs.existsSync(path.join(
    projectRoot,
    'imports',
    'gayax-environment-assets',
    'meshes',
    'grass-ggot-6.json',
  )), true);
});

test('植被世界场景可复用真实模型、近场预载并被大厅舞台清空', () => {
  for (const zoneId of ['199', '299', '399', '410', '499', '599']) {
    const world = WORLDS.get(zoneId);
    assert.ok(world.vegetationScene);
    assert.equal(world.vegetationScene.zoneId, Number(zoneId));
    assert.equal(
      world.vegetationScene.records.length,
      world.vegetationScene.summary.instanceCount,
    );
    assert.ok(world.vegetationScene.records.length > 0);
    assert.equal(
      world.vegetationScene.records.every(
        (record) => record.x >= 0 && record.y >= 0,
      ),
      true,
    );
  }
  const zone499 = WORLDS.get('499').vegetationScene;
  assert.equal(zone499.summary.treeInstanceCount, 1812);
  assert.equal(zone499.summary.uniqueAssetCount, 24);
  const stageWorld = prepareStageWorld(WORLDS.get('499'));
  assert.equal(stageWorld.vegetationScene, null);
  assert.equal(stageWorld.vegetationSceneCount, 0);
  const place = resolveEnvironmentPlacement(zone499.records[0], {
    bounds: getEnvironmentMeshPackage(zone499.records[0].assetId).bounds,
    recommendedScale: 0.05,
  });
  assert.equal(place.collisionApplied, false);
  assert.equal(place.nonZeroFlagsPreserved, false);
  const { matrix } = buildEnvironmentModelMatrix(zone499.records[0], {
    elevation: 12,
    bounds: getEnvironmentMeshPackage(zone499.records[0].assetId).bounds,
    recommendedScale: 0.05,
  });
  assert.equal(matrix.length, 16);
});

test('植被布局 API 提供白名单布局并沿用统一网格与 PNG 接口', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const layoutResponse = await fetch(
      `${baseUrl}/api/environment-assets/vegetation-layouts/199.json`,
    );
    assert.equal(layoutResponse.status, 200);
    assert.equal(
      layoutResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    const layout = await layoutResponse.json();
    assert.equal(layout.zoneId, 199);
    assert.equal(layout.summary.treeInstanceCount, 1593);
    assert.equal(layout.summary.grassInstanceCount, 14);
    assert.equal(layout.unresolvedRecords.length, 4);
    assert.equal(layout.records.some((record) => record.sourceType === 7), true);

    const head = await fetch(
      `${baseUrl}/api/environment-assets/vegetation-layouts/199.json`,
      { method: 'HEAD' },
    );
    assert.equal(head.status, 200);
    assert.equal((await head.arrayBuffer()).byteLength, 0);

    const missing = await fetch(
      `${baseUrl}/api/environment-assets/vegetation-layouts/120.json`,
    );
    assert.equal(missing.status, 404);
    assert.equal(
      (await missing.json()).error.code,
      'VEGETATION_LAYOUT_NOT_FOUND',
    );

    const ggot6 = await fetch(
      `${baseUrl}/api/environment-assets/meshes/grass-ggot-6.json`,
    );
    assert.equal(ggot6.status, 200);
    const mesh = await ggot6.json();
    assert.equal(mesh.summary.materialColoredShapes, 7);
    assert.equal(mesh.lods[0].primitives.length, 9);

    const texture = await fetch(
      `${baseUrl}/api/environment-assets/textures/ggot_6_00.png`,
    );
    assert.equal(texture.status, 200);
    assert.equal(texture.headers.get('content-type'), 'image/png');
    const bytes = Buffer.from(await texture.arrayBuffer());
    assert.deepEqual(
      bytes.subarray(0, 8),
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  } finally {
    await app.close();
  }
});
