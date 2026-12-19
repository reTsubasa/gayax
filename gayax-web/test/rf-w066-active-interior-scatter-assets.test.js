import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import { MODERN_ZONE_COMPOSITIONS } from '../src/environment-layout.js';
import {
  RF_W065_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W065_EXISTING_ASSET_PINS,
  RF_W065_MISSING_MODEL_IDS,
  jsonBuffer,
  sha256,
} from '../src/rf-w065-active-interior-scatter.js';
import { RF_W065_EXPECTED_OUTPUT_FILES } from '../src/rf-w065-active-interior-scatter-qa.js';
import {
  ACTIVE_INTERIOR_SCATTER_API_PREFIX,
  ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
  ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS,
  ACTIVE_INTERIOR_SCATTER_STATUS,
  ACTIVE_INTERIOR_SCATTER_ZONE_SCHEMA,
  ActiveInteriorScatterAssetIntegrityError,
  createActiveInteriorScatterAssetStore,
  inspectActiveInteriorScatterAssetArchive,
} from '../src/active-interior-scatter-assets.js';
import {
  writeRfW065ActiveInteriorScatter,
} from '../scripts/import-rf-w065-active-interior-scatter.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

let temporaryRoot;
let baselineOutputRoot;

function temporaryPath(...segments) {
  return path.join(temporaryRoot, ...segments);
}

function copyBaseline(name) {
  const target = temporaryPath(name);
  fs.cpSync(baselineOutputRoot, target, { recursive: true });
  return target;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function rewriteLayout(outputRoot, mutate) {
  const layoutPath = path.join(outputRoot, 'layout.json');
  const layout = readJson(layoutPath);
  mutate(layout);
  const layoutBuffer = jsonBuffer(layout);
  fs.writeFileSync(layoutPath, layoutBuffer);

  const manifestPath = path.join(outputRoot, 'manifest.json');
  const manifest = readJson(manifestPath);
  manifest.layout.bytes = layoutBuffer.length;
  manifest.layout.sha256 = sha256(layoutBuffer);
  const layoutRow = manifest.files.find((row) => row.path === 'layout.json');
  layoutRow.bytes = layoutBuffer.length;
  layoutRow.sha256 = sha256(layoutBuffer);
  fs.writeFileSync(manifestPath, jsonBuffer(manifest));
}

function rewriteManifest(outputRoot, mutate) {
  const manifestPath = path.join(outputRoot, 'manifest.json');
  const manifest = readJson(manifestPath);
  mutate(manifest);
  fs.writeFileSync(manifestPath, jsonBuffer(manifest));
}

function assertIntegrityCode(fn, expectedCode) {
  assert.throws(
    fn,
    (error) => (
      error instanceof ActiveInteriorScatterAssetIntegrityError
      && error.code === expectedCode
    ),
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-rf-w066-'));
  baselineOutputRoot = temporaryPath('baseline-export');
  writeRfW065ActiveInteriorScatter({
    repoRoot,
    outputRoot: baselineOutputRoot,
  });
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-rf-w066-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('RF-W066 资产库校验四区 64 行、15 模型、26 贴图与 29 材质槽', () => {
  const store = createActiveInteriorScatterAssetStore({
    repoRoot,
    webRoot,
    outputRoot: baselineOutputRoot,
  });
  const archive = store.getArchive();
  assert.equal(archive.schema, ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA);
  assert.equal(archive.status, ACTIVE_INTERIOR_SCATTER_STATUS);
  assert.equal(archive.staticOnly, true);
  assert.equal(archive.runtimeClaim, false);
  assert.equal(Object.isFrozen(archive), true);

  assert.equal(archive.records.length, 64);
  assert.equal(archive.models.length, 15);
  assert.equal(archive.textures.length, 26);
  assert.equal(archive.textureBindings.length, 29);
  assert.equal(archive.summary.serializedBaseTextureSlots, 21);
  assert.equal(archive.summary.serializedDarkTextureSlots, 8);
  assert.equal(archive.summary.targetUniqueDdsReferences, 26);
  assert.equal(archive.summary.targetType4Rows, 64);
  assert.equal(archive.summary.generatedLandingPoints, 0);
  assert.deepEqual(
    archive.summary.visibleShapes,
    archive.summary.sourceShapes - archive.summary.staticCulledShapes,
  );
  assert.equal(archive.summary.visibleShapes, 21);
  assert.equal(archive.summary.staticCulledShapes, 339);

  assert.deepEqual(
    archive.textureBindings.filter((row) => row.slot === 'dark').map((row) => row.uvSet),
    Array(8).fill(1),
  );
  assert.deepEqual(
    archive.textureBindings
      .filter((row) => row.slot === 'dark')
      .map((row) => row.targetModelStatus),
    [
      'existing-modern-model-reused-readonly',
      'existing-modern-model-reused-readonly',
      'existing-modern-model-reused-readonly',
      'created-by-rf-w065',
      'created-by-rf-w065',
      'created-by-rf-w065',
      'created-by-rf-w065',
      'created-by-rf-w065',
    ],
  );
  assert.equal(
    new Set(archive.textureBindings.map((row) => row.ddsReference)).size,
    26,
  );
  assert.equal(
    new Set(archive.textureBindings.map((row) => row.pngFileName)).size,
    26,
  );

  assert.equal(archive.models.filter((row) => row.createdByW065).length, 6);
  assert.deepEqual(
    archive.models
      .filter((row) => row.createdByW065)
      .map((row) => row.targetModelId)
      .sort((left, right) => left - right),
    [...RF_W065_MISSING_MODEL_IDS],
  );
  assert.equal(archive.textures.filter((row) => row.createdByW065).length, 14);
  assert.equal(archive.textures.filter((row) => !row.createdByW065).length, 12);

  for (const record of archive.records) {
    assert.equal(record.classification, 'active-interior');
    assert.equal(record.modernZoneId, null);
    assert.equal(record.modernLocal, null);
    assert.equal(record.modernScatterMember, false);
    assert.equal(record.placementStatus.landingPointGenerated, false);
    assert.equal(record.placementStatus.runtimePlacementStatus, 'open');
  }
  const outlier = archive.sourceBoundsOutliers[0];
  assert.equal(outlier.instanceId, 'active-interior:z321:0');
  assert.equal(
    outlier.rawHex,
    '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44',
  );
  assert.equal(outlier.raw.clientWorldX, -5066319872);
  assert.equal(outlier.raw.clientWorldY, 4480509952);
  assert.equal(outlier.raw.elevation, -2032.0999755859375);
  assert.equal(outlier.placementStatus.clipped, false);
  assert.equal(outlier.placementStatus.hidden, false);
  assert.equal(outlier.placementStatus.landingPointGenerated, false);

  assert.equal(archive.runtimeBoundaries.openCount, 7);
  assert.equal(archive.runtimeBoundaries.closedCount, 0);
  assert.equal(archive.boundaries.assetConsumptionOnly, true);
  assert.equal(archive.boundaries.runtimePlacementApplied, false);
  assert.equal(archive.boundaries.finalRenderingProven, false);
  assert.equal(archive.boundaries.residualClosedCount, 0);
});

test('RF-W066 按 host Zone 提供 41/13/10 行精确归属且不生成运行态坐标', () => {
  const store = createActiveInteriorScatterAssetStore({
    repoRoot,
    webRoot,
    outputRoot: baselineOutputRoot,
  });
  const archive = store.getArchive();
  const expected = new Map([
    ['199', { count: 41, sourceZoneIds: [120, 121], modelCount: 6 }],
    ['299', { count: 13, sourceZoneIds: [221], modelCount: 4 }],
    ['399', { count: 10, sourceZoneIds: [321], modelCount: 5 }],
  ]);
  assert.deepEqual(
    [...ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS],
    ['199', '299', '399'],
  );
  const allInstanceIds = [];
  for (const hostZoneId of ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS) {
    const layout = store.getHostZoneLayout(hostZoneId);
    const expectation = expected.get(hostZoneId);
    assert.equal(layout.schema, ACTIVE_INTERIOR_SCATTER_ZONE_SCHEMA);
    assert.equal(layout.hostZoneId, Number(hostZoneId));
    assert.deepEqual(layout.sourceZoneIds, expectation.sourceZoneIds);
    assert.equal(layout.summary.recordCount, expectation.count);
    assert.equal(layout.summary.modelCount, expectation.modelCount);
    assert.equal(layout.summary.sourceBoundsOutlierCount, hostZoneId === '399' ? 1 : 0);
    assert.equal(layout.staticOnly, true);
    assert.equal(layout.runtimeClaim, false);
    assert.equal(layout.attributionPolicy.hostZoneIdUsedForAttributionOnly, true);
    assert.equal(layout.attributionPolicy.runtimePlacementApplied, false);
    assert.equal(layout.attributionPolicy.generatedLandingPoints, 0);
    assert.equal(layout.placementStatus.originalRuntimePlacementProven, false);
    assert.equal(layout.placementStatus.finalRenderingProven, false);
    assert.equal(Object.isFrozen(layout), true);
    for (const record of layout.records) {
      assert.equal(record.hostZoneId, Number(hostZoneId));
      assert.equal(record.modernLocal, null);
      assert.equal(record.modernScatterMember, false);
      assert.equal(record.placementStatus.empiricalOffsetApplied, false);
      allInstanceIds.push(record.instanceId);
    }
    if (hostZoneId === '399') {
      assert.equal(layout.sourceBoundsOutliers.length, 1);
      assert.equal(
        layout.sourceBoundsOutliers[0].instanceId,
        'active-interior:z321:0',
      );
      assert.equal(
        layout.sourceBoundsOutliers[0].raw.clientWorldX,
        -5066319872,
      );
    }
  }
  assert.equal(allInstanceIds.length, 64);
  assert.equal(new Set(allInstanceIds).size, 64);
  assert.deepEqual(
    [...allInstanceIds].sort(),
    archive.records.map((record) => record.instanceId).sort(),
  );
  assert.equal(store.getHostZoneLayout('199')?.sourceZoneIds.includes(120), true);
  assert.equal(store.getHostZoneLayout('299')?.sourceZoneIds.includes(121), false);
  assert.equal(store.getHostZoneLayout('499'), null);
  assert.equal(store.getHostZoneLayout('../199'), null);
  assert.equal(store.getHostZoneLayout(''), null);
  assert.equal(store.getHostZoneLayout(null), null);

  const page299 = store.getHostZoneLayout(299);
  assert.equal(page299.hostZoneId, 299);
  assert.equal(page299.sourceZoneIds[0], 221);

  const activeSources = new Set(
    Object.values(MODERN_ZONE_COMPOSITIONS).flat(),
  );
  for (const sourceZoneId of RF_W065_ACTIVE_INTERIOR_ZONE_IDS) {
    assert.equal(activeSources.has(sourceZoneId), false);
  }
});

test('RF-W066 逻辑引用解析统一资产 URL 并返回已校验 mesh/PNG', () => {
  const store = createActiveInteriorScatterAssetStore({
    repoRoot,
    webRoot,
    outputRoot: baselineOutputRoot,
  });
  const archive = store.getArchive();
  for (const model of archive.models) {
    const expectedUrl =
      `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/meshes/${model.assetId}.json`;
    assert.equal(
      store.resolveAssetUrl(model.logicalPath),
      expectedUrl,
    );
    const mesh = store.getMeshPackage(model.assetId);
    assert.ok(mesh);
    assert.equal(mesh.id, model.assetId);
    assert.equal(mesh.assetId, model.assetId);
    assert.equal(mesh.category, 'environment');
    assert.equal(mesh.packageFormat, 'gayax-environment-mesh-v1');
    assert.equal(Object.isFrozen(mesh), true);
    if (model.createdByW065) {
      assert.equal(mesh.activeInteriorScatter.workItem, 'RF-W065');
      assert.equal(mesh.activeInteriorScatter.independentPlayable, true);
      assert.equal(mesh.activeInteriorScatter.modernScatterMember, false);
      assert.equal(mesh.activeInteriorScatter.runtimeClaim, false);
    } else {
      assert.equal(mesh.activeInteriorScatter, undefined);
    }
  }
  assert.equal(store.getMeshPackage('SPECIAL-EL-DG-OBJ01').assetId, 'special-el-dg-obj01');
  assert.equal(store.getMeshPackage('special-does-not-exist'), null);
  assert.equal(store.getMeshPackage('../special-ge-head'), null);
  assert.equal(store.getMeshPackage(''), null);
  assert.equal(store.getMeshPackage(null), null);

  for (const texture of archive.textures) {
    const expectedUrl =
      `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/textures/${texture.fileName}`;
    assert.equal(
      store.resolveAssetUrl(texture.logicalPath),
      expectedUrl,
    );
    const asset = store.getTexture(texture.fileName);
    assert.ok(asset);
    const expectedPath = texture.assetScope === 'active-interior'
      ? path.join(
        baselineOutputRoot,
        ...texture.logicalPath
          .slice('imports/gayax-active-interior-scatter/'.length)
          .split('/'),
      )
      : path.join(
        webRoot,
        ...texture.logicalPath.split('/'),
      );
    assert.equal(asset.filePath, expectedPath);
    assert.equal(asset.bytes, texture.bytes);
    assert.equal(asset.contentType, 'image/png');
    const buffer = fs.readFileSync(asset.filePath);
    assert.equal(buffer.length, texture.bytes);
    assert.equal(sha256(buffer), texture.sha256);
    const header = parsePngHeader(buffer);
    assert.equal(header.width, texture.width);
    assert.equal(header.height, texture.height);
  }
  assert.equal(store.getTexture('GE_AROCK_1_01.PNG').fileName, 'ge_arock_1_01.png');
  assert.equal(
    store.getTexture('ge_arock_1_01.png').createdByW065,
    true,
  );
  assert.equal(
    store.getTexture('ge_head_00.png').createdByW065,
    false,
  );
  assert.equal(store.getTexture('missing.png'), null);
  assert.equal(store.getTexture('../ge_head_00.png'), null);
  assert.equal(store.getTexture(''), null);
  assert.equal(store.getTexture(null), null);

  assert.equal(
    store.resolveAssetUrl(
      'imports/gayax-active-interior-scatter/meshes/special-el-dg-obj01.json',
    ),
    '/api/active-interior-scatter-assets/meshes/special-el-dg-obj01.json',
  );
  assert.equal(
    store.resolveAssetUrl(
      'imports/gayax-environment-assets/meshes/special-ge-head.json',
    ),
    '/api/active-interior-scatter-assets/meshes/special-ge-head.json',
  );
  assert.equal(
    store.resolveAssetUrl(
      'imports/gayax-active-interior-scatter/textures/el_dg_obj01_01.png',
    ),
    '/api/active-interior-scatter-assets/textures/el_dg_obj01_01.png',
  );
  assert.equal(
    store.resolveAssetUrl(
      'imports/gayax-environment-assets/textures/ge_head_00.png',
    ),
    '/api/active-interior-scatter-assets/textures/ge_head_00.png',
  );
  assert.equal(store.resolveAssetUrl('imports/../secret'), null);
  assert.equal(store.resolveAssetUrl('special-el-dg-obj01'), null);
  assert.equal(store.resolveAssetUrl(''), null);
  assert.equal(store.resolveAssetUrl(null), null);

  const response = store.getManifestResponse();
  assert.equal(response.bytes, response.body.length);
  const manifest = JSON.parse(response.body.toString('utf8'));
  assert.equal(manifest.schema, ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA);
  assert.equal(manifest.status, ACTIVE_INTERIOR_SCATTER_STATUS);
  assert.equal(manifest.models.length, 15);
  assert.equal(manifest.textures.length, 26);
  assert.equal(manifest.textureBindings.length, 29);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.staticOnly, true);
});

test('RF-W066 缺失、增件、篡改、跨区、outlier 与运行态宣称均 fail-closed', () => {
  const missingRoot = temporaryPath('missing-root');
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: missingRoot,
    }).getArchive(),
    'output-directory-missing',
  );

  const missingFile = copyBaseline('missing-file');
  fs.rmSync(
    path.join(missingFile, 'textures', 'ge_bearskin02_00.png'),
  );
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: missingFile,
    }).getArchive(),
    'readback-incomplete',
  );

  const extraFile = copyBaseline('extra-file');
  fs.writeFileSync(path.join(extraFile, 'unexpected.txt'), 'extra');
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: extraFile,
    }).getArchive(),
    'output-shape-violation',
  );

  const tamperedFile = copyBaseline('tampered-file');
  const tamperedTexturePath = path.join(
    tamperedFile,
    'textures',
    'ge_bearskin02_00.png',
  );
  const tamperedBytes = fs.readFileSync(tamperedTexturePath);
  tamperedBytes[Math.min(40, tamperedBytes.length - 1)] ^= 0x01;
  fs.writeFileSync(tamperedTexturePath, tamperedBytes);
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: tamperedFile,
    }).getArchive(),
    'output-content-mismatch',
  );

  const wrongHost = copyBaseline('wrong-host');
  rewriteLayout(wrongHost, (layout) => {
    const record = layout.records.find(
      (candidate) => candidate.sourceZoneId === 120,
    );
    record.hostZoneId = 299;
    record.ownership.hostZoneId = 299;
    record.ownership.parentZoneId = 299;
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: wrongHost,
    }).getArchive(),
    'host-zone-attribution-mismatch',
  );

  const zoneCensusDrift = copyBaseline('zone-census-drift');
  rewriteLayout(zoneCensusDrift, (layout) => {
    layout.zoneCensus.find(
      (zone) => zone.sourceZoneId === 120,
    ).rawRecordCount += 1;
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: zoneCensusDrift,
    }).getArchive(),
    'zone-census-contract-mismatch',
  );

  const rewrittenOutlier = copyBaseline('rewritten-outlier');
  rewriteLayout(rewrittenOutlier, (layout) => {
    const record = layout.records.find(
      (candidate) => candidate.sourceBoundsOutlier,
    );
    const rawBuffer = Buffer.from(record.rawHex, 'hex');
    record.raw.clientWorldX = 0;
    rawBuffer.writeFloatLE(0, 8);
    record.rawHex = rawBuffer.toString('hex');
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: rewrittenOutlier,
    }).getArchive(),
    'outlier-preservation-mismatch',
  );

  const modernMix = copyBaseline('modern-mix');
  rewriteLayout(modernMix, (layout) => {
    layout.records[0].modernLocal = { x: 1, y: 2 };
    layout.records[0].modernScatterMember = true;
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: modernMix,
    }).getArchive(),
    'modern-scatter-folding-forbidden',
  );

  const runtimeClaim = copyBaseline('runtime-claim');
  rewriteManifest(runtimeClaim, (manifest) => {
    manifest.runtimeBoundaries.runtimeClaim = true;
    manifest.runtimeBoundaries.finalRenderingProven = true;
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: runtimeClaim,
    }).getArchive(),
    'runtime-closure-claim-forbidden',
  );

  const darkSlotMismatch = copyBaseline('dark-slot-mismatch');
  rewriteManifest(darkSlotMismatch, (manifest) => {
    const dark = manifest.textureBindings.find((row) => row.slot === 'dark');
    dark.uvSet = 0;
  });
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot,
      webRoot,
      outputRoot: darkSlotMismatch,
    }).getArchive(),
    'texture-slot-contract-mismatch',
  );

  const fakeRepoRoot = temporaryPath('fake-repo');
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const destination = path.join(fakeRepoRoot, ...pin.path.split('/'));
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, ...pin.path.split('/')), destination);
  }
  const pinnedMeshPath = path.join(
    fakeRepoRoot,
    'gayax-web',
    'imports',
    'gayax-environment-assets',
    'meshes',
    'special-ge-head.json',
  );
  const pinnedBytes = fs.readFileSync(pinnedMeshPath);
  pinnedBytes[0] ^= 0x01;
  fs.writeFileSync(pinnedMeshPath, pinnedBytes);
  assertIntegrityCode(
    () => createActiveInteriorScatterAssetStore({
      repoRoot: fakeRepoRoot,
      webRoot,
      outputRoot: baselineOutputRoot,
    }).getArchive(),
    'existing-asset-pin-mismatch',
  );

  const postLoadTamper = copyBaseline('post-load-tamper');
  const postLoadStore = createActiveInteriorScatterAssetStore({
    repoRoot,
    webRoot,
    outputRoot: postLoadTamper,
  });
  assert.equal(postLoadStore.getArchive().textures.length, 26);
  const postLoadTexturePath = path.join(
    postLoadTamper,
    'textures',
    'ge_arock_1_01.png',
  );
  const postLoadBytes = fs.readFileSync(postLoadTexturePath);
  postLoadBytes[25] ^= 0x01;
  fs.writeFileSync(postLoadTexturePath, postLoadBytes);
  assertIntegrityCode(
    () => postLoadStore.getTexture('ge_arock_1_01.png'),
    'texture-runtime-pin-mismatch',
  );
});

test('RF-W066 默认导出与隔离归档摘要一致且不依赖预存 ignored 目录', () => {
  const summary = inspectActiveInteriorScatterAssetArchive({
    repoRoot,
    webRoot,
    outputRoot: baselineOutputRoot,
  });
  assert.equal(summary.schema, ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA);
  assert.equal(summary.staticOnly, true);
  assert.equal(summary.runtimeClaim, false);
  assert.deepEqual(summary.hostZoneIds, ['199', '299', '399']);
  assert.equal(summary.recordCount, 64);
  assert.equal(summary.modelCount, 15);
  assert.equal(summary.textureFileCount, 26);
  assert.equal(summary.textureBindingCount, 29);
  assert.equal(summary.uniqueDdsReferenceCount, 26);
  assert.equal(summary.generatedLandingPoints, 0);
  assert.equal(summary.runtimeOpenResidualCount, 7);
  assert.equal(summary.runtimeClosedResidualCount, 0);
  assert.equal(summary.manifestBytes > 0, true);
  assert.equal(
    fs.readdirSync(baselineOutputRoot).filter((name) => !name.startsWith('.')).length,
    4,
  );
  assert.equal(
    RF_W065_EXPECTED_OUTPUT_FILES.length,
    22,
  );
});

test('RF-W066 独立导出布局可从 webRoot 解析既有资产 pin', () => {
  const standaloneRepoRoot = temporaryPath('standalone-deployment');
  const standaloneWebRoot = path.join(
    standaloneRepoRoot,
    'gayax-web-v0.5.9-c531e05',
  );
  const standaloneOutputRoot = path.join(
    standaloneWebRoot,
    'imports',
    'gayax-active-interior-scatter',
  );
  fs.cpSync(baselineOutputRoot, standaloneOutputRoot, { recursive: true });
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const relativePath = pin.path.replace(/^gayax-web\//u, '');
    const destination = path.join(
      standaloneWebRoot,
      ...relativePath.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
      destination,
    );
  }

  const store = createActiveInteriorScatterAssetStore({
    repoRoot: standaloneRepoRoot,
    webRoot: standaloneWebRoot,
    outputRoot: standaloneOutputRoot,
  });
  const archive = store.getArchive();
  assert.equal(archive.records.length, 64);
  assert.equal(archive.models.length, 15);
  assert.equal(archive.textures.length, 26);
});
