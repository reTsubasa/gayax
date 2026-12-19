import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  decodeCharacterModelPackage,
} from '../public/character-mesh-format.js';
import {
  parsePngHeader,
} from '../src/client-map-format.js';
import {
  MODERN_ZONE_COMPOSITIONS,
} from '../src/environment-layout.js';
import {
  RF_W065_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W065_E181_RESIDUALS,
  RF_W065_EXISTING_ASSET_PINS,
  RF_W065_EXPECTED_AROCK_DARK_TEXTURES,
  RF_W065_IMPORT_ROOT_LOGICAL,
  RF_W065_MISSING_MODEL_IDS,
  RF_W065_QA_SCHEMA,
  RF_W065_TARGET_MODELS,
  RF_W065_WORK_ITEM,
  RfW065Error,
  buildRfW065ActiveInteriorExport,
  sha256,
  validateActiveInteriorMeshPackage,
  validateActiveInteriorScatterLayout,
  validateActiveInteriorScatterManifest,
} from '../src/rf-w065-active-interior-scatter.js';
import {
  RF_W065_EXPECTED_CONTENT_FILES,
  RF_W065_EXPECTED_OUTPUT_FILES,
  RF_W065_EXPECTED_TEXTURE_PATHS,
  RF_W065_QA_CHECK_IDS,
  RF_W065_QA_STATUS,
  RF_W065_READONLY_SOURCE_PINS,
  RF_W065_REQUIRED_MODERN_COMPOSITIONS,
  RfW065VerifyError,
  assertRfW065ModernCompositionIsolation,
  assertRfW065ReadonlySourcePins,
  inspectRfW065OutputDirectory,
  validateRfW065QaReport,
  verifyRfW065OutputDirectory,
} from '../src/rf-w065-active-interior-scatter-qa.js';
import {
  parseRfW065ImportArgs,
  runRfW065Importer,
  writeRfW065ActiveInteriorScatter,
} from '../scripts/import-rf-w065-active-interior-scatter.js';
import {
  parseRfW065VerifyArgs,
  runRfW065Verifier,
} from '../scripts/verify-rf-w065-active-interior-scatter.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const webRoot = path.join(repoRoot, 'gayax-web');
const verifyScriptPath = path.join(
  webRoot,
  'scripts',
  'verify-rf-w065-active-interior-scatter.mjs',
);
const expectedFlagsDistribution = {
  132: 16,
  133: 339,
  148: 4,
  180: 1,
};

let temporaryRoot;
let baselineOutputRoot;
let writeResult;
let verified;
let layout;
let manifest;
let meshes;

function temporaryPath(name) {
  return path.join(temporaryRoot, name);
}

function copyBaseline(name) {
  const target = temporaryPath(name);
  fs.cpSync(baselineOutputRoot, target, { recursive: true });
  return target;
}

function outputBuffer(relativePath) {
  return fs.readFileSync(
    path.join(baselineOutputRoot, ...relativePath.split('/')),
  );
}

function outputJson(relativePath) {
  return JSON.parse(outputBuffer(relativePath).toString('utf8'));
}

function assertThrowsCode(fn, expectedClass, expectedCode) {
  assert.throws(
    fn,
    (error) => (
      error instanceof expectedClass
      && error.code === expectedCode
    ),
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w065-'),
  );
  baselineOutputRoot = temporaryPath('baseline-export');
  writeResult = writeRfW065ActiveInteriorScatter({
    repoRoot,
    outputRoot: baselineOutputRoot,
  });
  verified = verifyRfW065OutputDirectory({
    repoRoot,
    outputRoot: baselineOutputRoot,
    canonicalExport: writeResult.export,
  });
  layout = verified.layout;
  manifest = verified.manifest;
  meshes = verified.meshes;
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-rf-w065-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('RF-W065 四区 64 条 type4 归属、原始字节与 outlier 原样保留', () => {
  assert.equal(layout.schema, 'gayax.rf-w065.active-interior-scatter-layout.v1');
  assert.equal(layout.workItem, RF_W065_WORK_ITEM);
  assert.equal(layout.evidenceId, 'E181');
  assert.equal(layout.issue, 184);
  assert.equal(layout.staticOnly, true);
  assert.equal(layout.runtimeClaim, false);
  assert.equal(layout.summary.rawTobRecordCount, 984);
  assert.equal(layout.summary.targetType4RecordCount, 64);
  assert.equal(layout.summary.mappedRecordCount, 64);
  assert.equal(layout.summary.excludedRecordCount, 0);
  assert.equal(layout.summary.clippedRecordCount, 0);
  assert.equal(layout.summary.hiddenRecordCount, 0);
  assert.equal(layout.summary.modernScatterMemberCount, 0);
  assert.equal(layout.summary.modernLocalComputedCount, 0);
  assert.equal(layout.summary.generatedLandingPointCount, 0);
  assert.deepEqual(
    layout.zoneCensus.map((zone) => [
      zone.sourceZoneId,
      zone.hostZoneId,
      zone.originalRuntimeResolverId,
      zone.currentWebResolverId,
      zone.rawRecordCount,
      zone.targetType4RecordCount,
      zone.byId,
      zone.flags,
    ]),
    [
      [120, 199, 100, 120, 436, 17, { 20: 1, 21: 4, 22: 10, 23: 2 }, { 0: 17 }],
      [121, 199, 101, 121, 204, 24, { 17: 14, 18: 10 }, { 0: 1, 32770: 13, 32771: 10 }],
      [221, 299, 203, 221, 127, 13, { 24: 5, 25: 2, 26: 4, 33: 2 }, { 0: 12, 32769: 1 }],
      [321, 399, 303, 321, 217, 10, { 69: 2, 70: 1, 72: 1, 73: 1, 74: 5 }, { 0: 8, 2: 2 }],
    ],
  );
  assert.equal(new Set(layout.records.map((row) => row.instanceId)).size, 64);
  for (const record of layout.records) {
    assert.equal(record.classification, 'active-interior');
    assert.equal(record.ownership.independentPlayable, true);
    assert.equal(record.modernZoneId, null);
    assert.equal(record.modernScatterMember, false);
    assert.equal(record.modernLocal, null);
    assert.equal(record.placementStatus.landingPointGenerated, false);
    assert.equal(record.placementStatus.clipped, false);
    assert.equal(record.placementStatus.hidden, false);
    assert.equal(Buffer.from(record.rawHex, 'hex').length, 32);
    assert.equal(
      Object.entries(record).some(([key]) => (
        /landing/iu.test(key) && !(key === 'landingPointGenerated')
      )),
      false,
    );
  }
  const outlier = layout.records.find(
    (record) => record.instanceId === 'active-interior:z321:0',
  );
  assert.equal(outlier.id, 69);
  assert.equal(outlier.sourceBoundsOutlier, true);
  assert.equal(outlier.inSourceBounds, false);
  assert.deepEqual(outlier.raw, {
    clientWorldX: -5066319872,
    clientWorldY: 4480509952,
    elevation: -2032.0999755859375,
    transformA: 0,
    transformB: 0.32499998807907104,
    boundExtent: 1145.676513671875,
  });
  assert.equal(
    outlier.rawHex,
    '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44',
  );
  assert.deepEqual(layout.sourceBoundsOutliers, [{
    instanceId: outlier.instanceId,
    sourceZoneId: 321,
    recordIndex: 0,
    id: 69,
    raw: outlier.raw,
    rawHex: outlier.rawHex,
    inSourceBounds: false,
    preserved: true,
    clipped: false,
    relocated: false,
  }]);
});

test('RF-W065 复用 9 既有模型并生成 6 新模型 14 回填，几何为 709/947', () => {
  assert.equal(layout.summary.presentBeforeW065ModelCount, 9);
  assert.equal(layout.summary.missingBeforeW065ModelCount, 6);
  assert.equal(layout.summary.presentBeforeW065RowCount, 50);
  assert.equal(layout.summary.missingBeforeW065RowCount, 14);
  assert.equal(layout.summary.backfilledByW065ModelCount, 6);
  assert.equal(layout.summary.backfilledByW065RowCount, 14);
  assert.deepEqual(
    layout.records
      .filter((record) => record.webAssetIdBeforeW065 === null)
      .map((record) => record.id)
      .filter((id, index, list) => list.indexOf(id) === index)
      .sort((left, right) => left - right),
    RF_W065_MISSING_MODEL_IDS,
  );
  assert.equal(
    layout.targets.every((target) => (
      target.webExportStatusAfterW065 === 'present'
      && target.rowCount > 0
    )),
    true,
  );
  assert.equal(layout.targets.length, 15);
  assert.deepEqual(
    manifest.createdMeshFiles.map((entry) => [
      entry.targetModelId,
      entry.assetId,
      entry.vertices,
      entry.triangles,
      entry.textureSlots,
      entry.darkSlots,
      entry.secondaryUvSetCount,
    ]),
    [
      [21, 'special-ge-bearskin02', 18, 16, 1, 0, 0],
      [69, 'special-el-dg-obj01', 169, 272, 2, 1, 1],
      [70, 'special-el-dg-obj02', 184, 149, 2, 1, 1],
      [72, 'special-el-dg-obj04', 124, 190, 2, 1, 1],
      [73, 'special-el-dg-obj05', 107, 158, 2, 1, 1],
      [74, 'special-el-dg-obj06', 107, 162, 2, 1, 1],
    ],
  );
  assert.equal(manifest.summary.newMeshVertices, 709);
  assert.equal(manifest.summary.newMeshTriangles, 947);
  assert.equal(
    manifest.models.filter(
      (entry) => entry.status === 'created-by-rf-w065',
    ).length,
    6,
  );
  assert.equal(
    manifest.models.filter(
      (entry) => entry.status === 'existing-model-reused-readonly',
    ).length,
    9,
  );
  for (const mesh of meshes) {
    const decoded = decodeCharacterModelPackage(mesh);
    const primitive = decoded.lods[0].primitives[0];
    assert.equal(primitive.geometry.positions.length, mesh.summary.vertexCount * 3);
    assert.equal(primitive.geometry.indices.length, mesh.summary.triangleCount * 3);
    assert.equal(mesh.sourceShapes.length, 1);
    assert.equal(mesh.lods[0].primitives.length, 1);
    assert.equal(mesh.materials.length, 1);
    assert.equal(mesh.activeInteriorScatter.independentPlayable, true);
    assert.equal(mesh.activeInteriorScatter.modernScatterMember, false);
    assert.equal(mesh.activeInteriorScatter.modernLocal, null);
    assert.equal(mesh.activeInteriorScatter.generatedLandingPoints, 0);
    assert.equal(mesh.activeInteriorScatter.runtimeClaim, false);
  }
});

test('RF-W065 纹理账本闭合 26 DDS、29 槽、14 新纹理与 5 组 secondary UV', () => {
  const bindings = manifest.textureBindings;
  const base = bindings.filter((row) => row.slot === 'base');
  const dark = bindings.filter((row) => row.slot === 'dark');
  assert.equal(bindings.length, 29);
  assert.equal(base.length, 21);
  assert.equal(dark.length, 8);
  assert.equal(new Set(bindings.map((row) => row.ddsReference)).size, 26);
  assert.equal(new Set(bindings.map((row) => row.pngFileName)).size, 26);
  assert.equal(base.filter((row) => row.uvSet === 0).length, 20);
  assert.deepEqual(
    base.filter((row) => row.uvSet !== 0).map((row) => [
      row.slotId,
      row.uvSet,
      row.pngFileName,
    ]),
    [['33:7:base', 1, 'es_firecol_00.png']],
  );
  assert.equal(dark.every((row) => row.uvSet === 1), true);
  assert.equal(
    bindings.filter(
      (row) => row.bindingStatus === 'w065-static-texture-slot-export-created',
    ).length,
    14,
  );
  assert.equal(
    bindings.filter(
      (row) => row.bindingStatus
        === 'existing-modern-texture-export-reused-readonly',
    ).length,
    15,
  );
  const arock = dark.filter(
    (row) => row.targetModelStatus === 'existing-modern-model-reused-readonly',
  );
  assert.deepEqual(
    arock.map((row) => [
      row.targetModelId,
      row.shapeBlockIndex,
      row.pngFileName,
      row.uvSet,
    ]),
    [
      [24, 5, 'ge_arock_1_01.png', 1],
      [25, 5, 'ge_arock_2_01.png', 1],
      [26, 5, 'ge_arock_3_01.png', 1],
    ],
  );
  assert.deepEqual(
    manifest.arockDarkSlotBindings.map((row) => row.pngFileName),
    [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES],
  );
  assert.deepEqual(
    dark.filter(
      (row) => row.targetModelStatus === 'created-by-rf-w065',
    ).map((row) => [row.targetModelId, row.pngFileName, row.uvSet]),
    [
      [69, 'el_dg_obj01_01.png', 1],
      [70, 'el_dg_obj02_01.png', 1],
      [72, 'el_dg_obj04_01.png', 1],
      [73, 'el_dg_obj05_01.png', 1],
      [74, 'el_dg_obj06_01.png', 1],
    ],
  );
  assert.equal(manifest.textureFiles.length, 14);
  assert.deepEqual(
    manifest.textureFiles.map((row) => row.fileName).sort(),
    RF_W065_EXPECTED_TEXTURE_PATHS.map(
      (relativePath) => relativePath.slice('textures/'.length),
    ).sort(),
  );
  for (const row of manifest.textureFiles) {
    const buffer = outputBuffer(`textures/${row.fileName}`);
    const header = parsePngHeader(buffer);
    assert.equal(row.width, header.width);
    assert.equal(row.height, header.height);
    assert.equal(row.bytes, buffer.length);
    assert.equal(row.sha256, sha256(buffer));
    assert.match(row.sourceDdsDecodedSha256, /^[0-9a-f]{64}$/u);
    assert.ok(row.sourceDdsDecodedBytes > 0);
  }
  let secondaryCount = 0;
  for (const mesh of meshes) {
    for (const texture of mesh.textures) {
      assert.equal(Object.hasOwn(texture, 'slot'), false);
      assert.equal(Object.hasOwn(texture, 'uvSet'), false);
      assert.equal(Object.hasOwn(texture, 'clampMode'), false);
      assert.equal(Object.hasOwn(texture, 'filterMode'), false);
    }
    const primitive = mesh.lods[0].primitives[0];
    assert.equal(
      primitive.textureSlots[0].slot,
      'base',
    );
    assert.equal(
      primitive.texture?.fileName,
      primitive.textureSlots.find((slot) => slot.slot === 'base')?.fileName,
    );
    if (primitive.secondaryUvSet) {
      secondaryCount += 1;
      const uv = primitive.secondaryUvSet;
      assert.equal(uv.uvSetIndex, 1);
      assert.equal(uv.vertexCount, primitive.vertexCount);
      assert.equal(uv.byteLength, primitive.vertexCount * 8);
      assert.equal(uv.sourceVertexOrder, 'direct-prefix');
      assert.equal(uv.sourceVertexIndices, null);
      const decoded = Buffer.from(uv.data, 'base64');
      assert.equal(decoded.length, uv.byteLength);
      assert.equal(sha256(decoded), uv.sha256);
    }
  }
  assert.equal(secondaryCount, 5);
  assert.equal(manifest.summary.secondaryUvSetsSerialized, 5);
});

test('RF-W065 静态 culling 保留 360/21/339 与 7 条开放运行态残余', () => {
  const culling = manifest.staticCulling;
  assert.equal(culling.sourceShapes, 360);
  assert.equal(culling.visibleShapes, 21);
  assert.equal(culling.staticCulledShapes, 339);
  assert.deepEqual(culling.flagsDistribution, expectedFlagsDistribution);
  assert.equal(culling.targets.length, 15);
  for (const target of culling.targets) {
    assert.equal(
      target.sourceShapes,
      target.visibleShapes + target.staticCulledShapes,
    );
    assert.equal(target.culledShapeBlockIndices.length, target.staticCulledShapes);
    for (const shape of target.shapes) {
      assert.equal(shape.rawPropagate, 2);
      assert.equal(shape.m_bAppCulled, (shape.flags & 1) !== 0);
      assert.equal(
        shape.visibility,
        shape.visibilityResult ?? 'visible',
      );
    }
  }
  assert.equal(
    culling.targets
      .flatMap((target) => target.shapes)
      .filter((shape) => shape.effectivePropagate === 4)
      .length,
    14,
  );
  assert.equal(manifest.staticVisibilityPolicy.originalNiAVObjectFlagsRetained, true);
  assert.equal(manifest.staticVisibilityPolicy.extraShapesHiddenByW065, 0);
  assert.equal(manifest.staticVisibilityPolicy.extraShapesRemovedByW065, 0);
  assert.equal(manifest.runtimeBoundaries.residuals.length, 7);
  assert.equal(manifest.runtimeBoundaries.openCount, 7);
  assert.equal(manifest.runtimeBoundaries.closedCount, 0);
  assert.deepEqual(
    manifest.runtimeBoundaries.residuals.map((row) => [row.id, row.status]),
    RF_W065_E181_RESIDUALS.map((row) => [row.id, 'open']),
  );
  for (const key of [
    'runtimeClaim',
    'originalRuntimePlacementProven',
    'splitResolverClosureProven',
    'finalRenderingProven',
    'materialDrawStateParityProven',
    'alphaAdditiveRuntimeProven',
    'controllerPlaybackProven',
    'languageStackSemanticsProven',
    'perFrameBit0LifecycleProven',
    'collisionRuntimeProven',
  ]) {
    assert.equal(manifest.runtimeBoundaries[key], false, key);
  }
});

test('RF-W065 规范导出 22 文件、稳定 JSON、真实 PNG 与只读边界闭合', () => {
  assert.deepEqual(
    [...writeResult.export.files.keys()].sort(),
    RF_W065_EXPECTED_OUTPUT_FILES.map(
      (relativePath) => `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`,
    ).sort(),
  );
  assert.equal(writeResult.fileCount, 22);
  assert.equal(writeResult.export.files.size, 22);
  assert.equal(fs.readdirSync(baselineOutputRoot).sort().join(','), 'layout.json,manifest.json,meshes,textures');
  assert.equal(RF_W065_EXPECTED_CONTENT_FILES.length, 21);
  assert.equal(manifest.fileCount, 22);
  assert.equal(manifest.files.length, 21);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  for (const relativePath of RF_W065_EXPECTED_OUTPUT_FILES) {
    const baselineBuffer = outputBuffer(relativePath);
    const expectedBuffer = writeResult.export.files.get(
      `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`,
    );
    assert.equal(baselineBuffer.equals(expectedBuffer), true, relativePath);
  }
  assert.equal(verified.report.schema, RF_W065_QA_SCHEMA);
  assert.equal(verified.report.status, RF_W065_QA_STATUS);
  assert.equal(verified.report.staticOnly, true);
  assert.equal(verified.report.runtimeClaim, false);
  assert.equal(verified.report.productChangesApplied, false);
  assert.equal(verified.report.output.canonicalRebuildMatched, true);
  assert.deepEqual(
    verified.report.checks.map((row) => row.id),
    [...RF_W065_QA_CHECK_IDS],
  );
  assert.equal(verified.report.checks.every((row) => row.passed === true), true);
  assert.deepEqual(validateRfW065QaReport(verified.report), {
    valid: true,
    failures: [],
  });
  assert.deepEqual(
    assertRfW065ReadonlySourcePins(webRoot).map((row) => [
      row.path,
      row.bytes,
      row.sha256,
      row.matched,
    ]),
    RF_W065_READONLY_SOURCE_PINS.map((row) => [
      row.path,
      row.bytes,
      row.sha256,
      true,
    ]),
  );
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(MODERN_ZONE_COMPOSITIONS).map(([key, values]) => [
        key,
        [...values],
      ]),
    ),
    Object.fromEntries(
      Object.entries(RF_W065_REQUIRED_MODERN_COMPOSITIONS).map(([key, values]) => [
        key,
        [...values],
      ]),
    ),
  );
  assert.deepEqual(assertRfW065ModernCompositionIsolation().overlap, []);
  assert.equal(
    RF_W065_ACTIVE_INTERIOR_ZONE_IDS.every(
      (zoneId) => !Object.values(MODERN_ZONE_COMPOSITIONS)
        .flat().includes(zoneId),
    ),
    true,
  );
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const buffer = fs.readFileSync(path.join(repoRoot, ...pin.path.split('/')));
    assert.equal(buffer.length, pin.bytes, pin.path);
    assert.equal(sha256(buffer), pin.sha256, pin.path);
  }
});

test('RF-W065 layout 与 manifest 负例拒绝折叠、landing、outlier、漂移和缺口', () => {
  assert.deepEqual(validateActiveInteriorScatterLayout(structuredClone(layout)), {
    valid: true,
    recordCount: 64,
    outlierCount: 1,
    modernFoldedCount: 0,
    generatedLandingPoints: 0,
  });
  assert.deepEqual(
    validateActiveInteriorScatterManifest(structuredClone(manifest)),
    {
      valid: true,
      modelCount: 15,
      newMeshCount: 6,
      newTextureCount: 14,
      textureSlotCount: 29,
      residualOpenCount: 7,
    },
  );

  const modernLocal = structuredClone(layout);
  modernLocal.records[0].modernLocal = { x: 0, y: 0 };
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(modernLocal),
    RfW065Error,
    'modern-scatter-folding-forbidden',
  );

  const modernMember = structuredClone(layout);
  modernMember.records[0].modernScatterMember = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(modernMember),
    RfW065Error,
    'modern-scatter-folding-forbidden',
  );

  const landing = structuredClone(layout);
  landing.records[0].placementStatus.landingPointGenerated = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(landing),
    RfW065Error,
    'record-placement-policy-mismatch',
  );

  const extraLanding = structuredClone(layout);
  extraLanding.records[0].landingPoint = { x: 0, y: 0 };
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(extraLanding),
    RfW065Error,
    'landing-point-forbidden',
  );

  const outlierClipped = structuredClone(layout);
  outlierClipped.sourceBoundsOutliers[0].clipped = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(outlierClipped),
    RfW065Error,
    'outlier-preservation-mismatch',
  );

  const outlierRewritten = structuredClone(layout);
  const outlierRecord = outlierRewritten.records.find(
    (record) => record.instanceId === 'active-interior:z321:0',
  );
  outlierRecord.raw.clientWorldX = 0;
  const rewrittenHex = Buffer.from(outlierRecord.rawHex, 'hex');
  rewrittenHex.writeFloatLE(outlierRecord.raw.clientWorldX, 8);
  outlierRecord.rawHex = rewrittenHex.toString('hex');
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(outlierRewritten),
    RfW065Error,
    'outlier-preservation-mismatch',
  );

  const coordinateDrift = structuredClone(layout);
  coordinateDrift.records[1].raw.clientWorldY += 1;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(coordinateDrift),
    RfW065Error,
    'raw-record-mismatch',
  );

  const transformDrift = structuredClone(layout);
  transformDrift.records[1].derivedTransform.scale += 0.125;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(transformDrift),
    RfW065Error,
    'transform-mismatch',
  );

  const flagsDrift = structuredClone(layout);
  flagsDrift.records[1].flagsLowByte = (flagsDrift.records[1].flagsLowByte + 1) % 256;
  assertThrowsCode(
    () => validateActiveInteriorScatterLayout(flagsDrift),
    RfW065Error,
    'flags-rotation-mismatch',
  );

  const summaryDrift = structuredClone(manifest);
  summaryDrift.summary.serializedTextureSlots = 26;
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(summaryDrift),
    RfW065Error,
    'manifest-summary-mismatch',
  );

  const missingSlotField = structuredClone(manifest);
  delete missingSlotField.textureBindings.find(
    (row) => row.slotId === '69:6:dark',
  ).ddsReference;
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(missingSlotField),
    RfW065Error,
    'texture-slot-contract-mismatch',
  );

  const missingSlotRow = structuredClone(manifest);
  missingSlotRow.textureBindings.pop();
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(missingSlotRow),
    RfW065Error,
    'manifest-asset-census-mismatch',
  );

  const cullMarkerLost = structuredClone(manifest);
  cullMarkerLost.staticCulling.targets[0].culledShapeBlockIndices.pop();
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(cullMarkerLost),
    RfW065Error,
    'static-culling-marker-mismatch',
  );

  const outlierManifest = structuredClone(manifest);
  outlierManifest.outlierHandling.clipped = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(outlierManifest),
    RfW065Error,
    'outlier-preservation-mismatch',
  );

  const runtimeClosed = structuredClone(manifest);
  runtimeClosed.runtimeBoundaries.finalRenderingProven = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(runtimeClosed),
    RfW065Error,
    'runtime-closure-claim-forbidden',
  );

  const materialParity = structuredClone(manifest);
  materialParity.runtimeBoundaries.materialDrawStateParityProven = true;
  assertThrowsCode(
    () => validateActiveInteriorScatterManifest(materialParity),
    RfW065Error,
    'runtime-closure-claim-forbidden',
  );
});

test('RF-W065 mesh 负例拒绝缓冲损坏、cull 丢失、槽位缺失与运行态宣称', () => {
  const baseMesh = structuredClone(
    meshes.find((mesh) => mesh.assetId === 'special-ge-bearskin02'),
  );
  assert.equal(validateActiveInteriorMeshPackage(baseMesh).valid, true);

  const culling = structuredClone(baseMesh);
  culling.activeInteriorScatter.sourceShapeVisibility[0].m_bAppCulled = true;
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(culling),
    RfW065Error,
    'static-culling-marker-mismatch',
  );

  const corruptBuffer = structuredClone(baseMesh);
  corruptBuffer.lods[0].primitives[0].buffers.positions = '!!!!';
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(corruptBuffer),
    RfW065Error,
    'mesh-geometry-buffer-invalid',
  );

  const missingSlot = structuredClone(baseMesh);
  missingSlot.lods[0].primitives[0].textureSlots = [];
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(missingSlot),
    RfW065Error,
    'texture-slot-contract-mismatch',
  );

  const runtimeClaim = structuredClone(baseMesh);
  runtimeClaim.activeInteriorScatter.runtimeBoundaries[0].status = 'closed';
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(runtimeClaim),
    RfW065Error,
    'runtime-closure-claim-forbidden',
  );

  const darkMesh = structuredClone(
    meshes.find((mesh) => mesh.assetId === 'special-el-dg-obj01'),
  );
  const missingDark = structuredClone(darkMesh);
  missingDark.lods[0].primitives[0].textureSlots =
    missingDark.lods[0].primitives[0].textureSlots.filter(
      (slot) => slot.slot !== 'dark',
    );
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(missingDark),
    RfW065Error,
    'texture-slot-contract-mismatch',
  );

  const wrongSecondary = structuredClone(darkMesh);
  wrongSecondary.lods[0].primitives[0].secondaryUvSet.uvSetIndex = 0;
  assertThrowsCode(
    () => validateActiveInteriorMeshPackage(wrongSecondary),
    RfW065Error,
    'texture-slot-contract-mismatch',
  );
});

test('RF-W065 QA 负例拒绝 summary 漂移、检查失败、outlier 与运行态闭合', () => {
  const baseReport = structuredClone(verified.report);
  assert.deepEqual(validateRfW065QaReport(baseReport), {
    valid: true,
    failures: [],
  });

  const statusDrift = structuredClone(baseReport);
  statusDrift.status = 'PASS';
  assert.ok(
    validateRfW065QaReport(statusDrift).failures
      .includes('qa-runtime-or-product-claim-invalid'),
  );

  const productClaim = structuredClone(baseReport);
  productClaim.productChangesApplied = true;
  assert.ok(
    validateRfW065QaReport(productClaim).failures
      .includes('qa-runtime-or-product-claim-invalid'),
  );

  const checkFailed = structuredClone(baseReport);
  checkFailed.checks[0].passed = false;
  assert.ok(
    validateRfW065QaReport(checkFailed).failures
      .includes('qa-check-set-invalid'),
  );

  const summaryDrift = structuredClone(baseReport);
  summaryDrift.summary.staticCulledShapes = 338;
  assert.ok(
    validateRfW065QaReport(summaryDrift).failures
      .includes('qa-summary-mismatch'),
  );

  const outlierDrift = structuredClone(baseReport);
  outlierDrift.outlierHandling.clipped = true;
  assert.ok(
    validateRfW065QaReport(outlierDrift).failures
      .includes('qa-outlier-policy-mismatch'),
  );

  const runtimeClosed = structuredClone(baseReport);
  runtimeClosed.runtimeBoundaries.openCount = 6;
  runtimeClosed.runtimeBoundaries.closedCount = 1;
  runtimeClosed.runtimeBoundaries.residuals[0].status = 'closed';
  runtimeClosed.runtimeBoundaries.finalRenderingProven = true;
  runtimeClosed.runtimeBoundaries.materialDrawStateParityProven = true;
  assert.ok(
    validateRfW065QaReport(runtimeClosed).failures
      .includes('qa-runtime-closure-forbidden'),
  );
});

test('RF-W065 目录门禁拒绝缺件、额外、非稳定 JSON、哈希篡改、目录替换和伪规范导出', () => {
  const extra = copyBaseline('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assertThrowsCode(
    () => inspectRfW065OutputDirectory(extra),
    RfW065VerifyError,
    'output-shape-violation',
  );

  const missing = copyBaseline('missing-entry');
  fs.unlinkSync(path.join(missing, 'layout.json'));
  assertThrowsCode(
    () => inspectRfW065OutputDirectory(missing),
    RfW065VerifyError,
    'readback-incomplete',
  );

  const directoryEntry = copyBaseline('directory-entry');
  const replacedPath = path.join(
    directoryEntry,
    'meshes',
    'special-ge-bearskin02.json',
  );
  fs.unlinkSync(replacedPath);
  fs.mkdirSync(replacedPath);
  assertThrowsCode(
    () => inspectRfW065OutputDirectory(directoryEntry),
    RfW065VerifyError,
    'output-shape-violation',
  );

  const nonStable = copyBaseline('non-stable-json');
  const manifestPath = path.join(nonStable, 'manifest.json');
  const parsedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(parsedManifest, null, 4)}\n`,
  );
  assertThrowsCode(
    () => inspectRfW065OutputDirectory(nonStable),
    RfW065VerifyError,
    'output-json-not-stable',
  );

  const tamperedTexture = copyBaseline('tampered-texture');
  const texturePath = path.join(
    tamperedTexture,
    'textures',
    'ge_bearskin02_00.png',
  );
  const pngBytes = fs.readFileSync(texturePath);
  fs.writeFileSync(texturePath, Buffer.concat([pngBytes, Buffer.from([0])]));
  assertThrowsCode(
    () => verifyRfW065OutputDirectory({
      repoRoot,
      outputRoot: tamperedTexture,
      canonicalExport: writeResult.export,
    }),
    RfW065VerifyError,
    'output-content-mismatch',
  );

  const canonicalTamper = copyBaseline('canonical-tamper');
  const canonicalManifestPath = path.join(canonicalTamper, 'manifest.json');
  const canonicalManifest = JSON.parse(
    fs.readFileSync(canonicalManifestPath, 'utf8'),
  );
  canonicalManifest.platformNote = 'self-consistent but non-canonical';
  fs.writeFileSync(
    canonicalManifestPath,
    `${JSON.stringify(canonicalManifest, null, 2)}\n`,
  );
  assertThrowsCode(
    () => verifyRfW065OutputDirectory({
      repoRoot,
      outputRoot: canonicalTamper,
      canonicalExport: writeResult.export,
    }),
    RfW065VerifyError,
    'canonical-export-mismatch',
  );
});

test('RF-W065 导入器拒绝额外文件并保持确定性；验证 CLI 与参数严格', () => {
  const blocked = temporaryPath('blocked-output');
  fs.mkdirSync(blocked);
  fs.writeFileSync(path.join(blocked, 'keep.txt'), 'unchanged\n');
  assertThrowsCode(
    () => writeRfW065ActiveInteriorScatter({
      repoRoot,
      outputRoot: blocked,
    }),
    RfW065VerifyError,
    'output-shape-violation',
  );
  assert.equal(
    fs.readFileSync(path.join(blocked, 'keep.txt'), 'utf8'),
    'unchanged\n',
  );
  assert.equal(
    fs.readdirSync(temporaryRoot).some(
      (name) => name.startsWith('.gayax-active-interior-scatter.tmp-'),
    ),
    false,
  );

  const secondOutput = temporaryPath('deterministic-export');
  const second = writeRfW065ActiveInteriorScatter({
    repoRoot,
    outputRoot: secondOutput,
  });
  assert.equal(second.fileCount, 22);
  assert.equal(second.reportSha256, writeResult.reportSha256);
  for (const relativePath of RF_W065_EXPECTED_OUTPUT_FILES) {
    assert.equal(
      fs.readFileSync(
        path.join(secondOutput, ...relativePath.split('/')),
      ).equals(outputBuffer(relativePath)),
      true,
      relativePath,
    );
  }

  const importHelp = runRfW065Importer(['--help']);
  assert.equal(importHelp.exitCode, 0);
  assert.match(importHelp.stdout, /RF-W065 active-interior static scatter importer/u);
  assert.equal(importHelp.result, null);

  const verifyHelp = runRfW065Verifier(['--help']);
  assert.equal(verifyHelp.exitCode, 0);
  assert.match(verifyHelp.stdout, /RF-W065 active-interior static scatter verifier/u);

  const parsedImport = parseRfW065ImportArgs(
    [
      '--repo-root', 'repo',
      '--output-root', 'out/export',
      '--client-root', 'client',
      '--imports-root', 'imports',
    ],
    { cwd: temporaryRoot },
  );
  assert.equal(parsedImport.repoRoot, path.join(temporaryRoot, 'repo'));
  assert.equal(parsedImport.outputRoot, path.join(temporaryRoot, 'out', 'export'));
  assert.equal(parsedImport.clientRoot, path.join(temporaryRoot, 'client'));
  assert.equal(parsedImport.importsRoot, path.join(temporaryRoot, 'imports'));
  assert.throws(
    () => parseRfW065ImportArgs(['--unknown'], { cwd: temporaryRoot }),
    (error) => error instanceof RfW065Error && error.code === 'unsupported-arguments',
  );
  assert.throws(
    () => parseRfW065ImportArgs(['--output-root'], { cwd: temporaryRoot }),
    (error) => error instanceof RfW065Error && error.code === 'unsupported-argument-value',
  );
  assert.throws(
    () => parseRfW065ImportArgs(['--help', '--repo-root', 'x']),
    (error) => error instanceof RfW065Error && error.code === 'unsupported-arguments',
  );

  const parsedVerify = parseRfW065VerifyArgs(
    [
      '--verify',
      '--json',
      '--repo-root', 'repo',
      '--output-root', 'out/export',
    ],
    { cwd: temporaryRoot },
  );
  assert.equal(parsedVerify.verify, true);
  assert.equal(parsedVerify.json, true);
  assert.equal(parsedVerify.repoRoot, path.join(temporaryRoot, 'repo'));
  assert.equal(parsedVerify.outputRoot, path.join(temporaryRoot, 'out', 'export'));
  assert.throws(
    () => parseRfW065VerifyArgs(['--write']),
    (error) => error instanceof RfW065Error && error.code === 'unsupported-arguments',
  );

  const cli = runRfW065Verifier([
    '--verify',
    '--json',
    '--output-root',
    baselineOutputRoot,
  ], { cwd: repoRoot });
  assert.equal(cli.exitCode, 0);
  assert.equal(cli.stderr, '');
  const cliReport = JSON.parse(cli.stdout);
  assert.deepEqual(cliReport, verified.report);

  const tamperedRoot = copyBaseline('cli-tamper');
  fs.writeFileSync(path.join(tamperedRoot, 'extra.txt'), 'bad\n');
  const tamperedCli = runRfW065Verifier([
    '--verify',
    '--output-root',
    tamperedRoot,
  ], { cwd: repoRoot });
  assert.equal(tamperedCli.exitCode, 1);
  assert.match(tamperedCli.stderr, /RfW065VerifyError: output-shape-violation/u);

  const child = spawnSync(
    process.execPath,
    [verifyScriptPath, '--verify', '--output-root', baselineOutputRoot],
    { cwd: repoRoot, encoding: 'utf8' },
  );
  assert.equal(child.status, 0, child.stderr);
  assert.match(child.stdout, /\[rf-w065\] verified/u);
  assert.match(child.stdout, /canonicalRebuildMatched=true/u);
});
