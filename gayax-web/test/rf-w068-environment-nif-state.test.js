import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import {
  ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  analyzeEnvironmentRawNifStatePackage,
  extractEnvironmentRawNifState,
  mergeEnvironmentRawNifStateSummaries,
  summarizeEnvironmentRawNifStates,
  validateEnvironmentRawNifState,
} from '../public/environment-nif-state.js';
import {
  ENVIRONMENT_MESH_PACKAGE_FORMAT,
  buildEnvironmentMeshPackage,
} from '../src/environment-mesh.js';
import {
  buildCharacterModelRenderData,
} from '../public/world-renderer.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const environmentMeshSourcePath = path.join(
  repoRoot,
  'gayax-web',
  'src',
  'environment-mesh.js',
);
const rendererSourcePath = path.join(
  repoRoot,
  'gayax-web',
  'public',
  'world-renderer.js',
);
const campGrsPath = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'TObjects',
  'building.grs',
);

function stencilRaw(overrides = {}) {
  return {
    blockIndex: 40,
    flags: 0,
    enabled: false,
    testFunction: 4,
    reference: 0,
    mask: 0xffffffff,
    failAction: 0,
    zFailAction: 0,
    passAction: 3,
    drawMode: 3,
    ...overrides,
  };
}

function zBufferRaw(overrides = {}) {
  return {
    blockIndex: 1,
    flags: 3,
    function: 3,
    ...overrides,
  };
}

function rawNifState(shapeBlockIndex, overrides = {}) {
  return {
    schema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    shapeBlockIndex,
    stencil: null,
    zBuffer: zBufferRaw(),
    ...overrides,
  };
}

function assertErrorCode(action, code) {
  assert.throws(action, (error) => {
    assert.equal(error?.code, code);
    return true;
  });
}

function primitiveFixture(rawState, index = 0) {
  const positions = new Float32Array([
    index,
    0,
    0,
    index + 8,
    0,
    0,
    index,
    8,
    0,
  ]);
  const normals = new Float32Array([
    0,
    0,
    1,
    0,
    0,
    1,
    0,
    0,
    1,
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1]);
  const indices = new Uint16Array([0, 1, 2]);
  const doubleSided = rawState?.stencil
    ? rawState.stencil.drawMode === 3
    : null;
  return {
    id: `fixture-p${index}`,
    group: 'environment',
    name: `fixture-p${index}`,
    shapeBlockIndex: rawState?.shapeBlockIndex ?? 100 + index,
    materialId: 'fixture-material',
    textureId: 'fixture-texture',
    texture: {
      id: 'fixture-texture',
      kind: 'environment',
      fileName: 'fixture-texture.png',
      url: '/fixture-texture.png',
      width: 1,
      height: 1,
    },
    materialOnly: false,
    material: {
      diffuse: [1, 1, 1],
      opacity: 1,
      doubleSided,
      clampMode: 3,
      filterMode: 2,
    },
    alpha: {
      flags: 0,
      threshold: 0,
      thresholdNormalized: 0,
      test: false,
      blend: false,
    },
    doubleSided,
    clampMode: 3,
    filterMode: 2,
    uvSet: 0,
    vertexCount: 3,
    triangleCount: 1,
    buffers: encodePrimitiveBuffers({
      positions,
      normals,
      uvs,
      indices,
    }),
    ...(rawState ? { rawNifState: rawState } : {}),
  };
}

function packageFixture({
  id = 'rf-w068-fixture',
  rawStates = null,
  includeSchema = rawStates !== null,
  includeSummary = rawStates !== null,
  schemaVersion = ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  summaryOverride = null,
} = {}) {
  const primitives = rawStates === null
    ? [primitiveFixture(null)]
    : rawStates.map((state, index) => primitiveFixture(state, index));
  const summary = rawStates === null
    ? null
    : summarizeEnvironmentRawNifStates(rawStates);
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    id,
    assetId: id,
    characterId: id,
    category: 'environment',
    recommendedScale: 0.05,
    defaultPreset: 'default',
    presets: [{
      id: 'default',
      lod: 0,
      visibleGroups: ['environment'],
      hiddenGroups: [],
    }],
    lods: [{
      index: 0,
      near: null,
      far: null,
      primitives,
    }],
    materials: [primitives[0].material],
    textures: [primitives[0].texture],
    ...(includeSchema ? { rawNifStateSchema: schemaVersion } : {}),
    ...(includeSummary
      ? { rawNifStateSummary: summaryOverride ?? summary }
      : {}),
  };
}

test('RF-W068 raw NIF 提取只保留原字段，缺失 stencil 不填默认值', () => {
  const explicit = extractEnvironmentRawNifState({
    blockIndex: 35,
    index: 35,
    stencil: {
      index: 40,
      flags: 0,
      enabled: false,
      testFunction: 4,
      reference: 0,
      mask: 0xffffffff,
      failAction: 0,
      zFailAction: 0,
      passAction: 3,
      drawMode: 3,
      doubleSided: true,
      name: 'stencil',
    },
    zBuffer: {
      index: 1,
      flags: 3,
      function: 3,
      decoded: {
        test: true,
        write: true,
        inlineFunction: 0,
      },
      name: 'zbuffer',
    },
  });
  assert.deepEqual(explicit, {
    schema: 1,
    shapeBlockIndex: 35,
    stencil: stencilRaw(),
    zBuffer: zBufferRaw(),
  });
  assert.equal(Object.hasOwn(explicit.stencil, 'doubleSided'), false);
  assert.equal(Object.hasOwn(explicit.zBuffer, 'decoded'), false);

  const missingStencil = extractEnvironmentRawNifState({
    blockIndex: 7,
    stencil: null,
    zBuffer: {
      index: 1,
      flags: 1,
      function: 3,
    },
  });
  assert.equal(missingStencil.stencil, null);
  assert.deepEqual(missingStencil.zBuffer, zBufferRaw({ flags: 1 }));

  const missingBuffers = extractEnvironmentRawNifState({
    blockIndex: 9,
    stencil: null,
    zBuffer: null,
  });
  assert.equal(missingBuffers.stencil, null);
  assert.equal(missingBuffers.zBuffer, null);

  assertErrorCode(
    () => validateEnvironmentRawNifState({
      ...explicit,
      stencil: {
        ...explicit.stencil,
        extraRawField: 1,
      },
    }),
    'ENVIRONMENT_RAW_NIF_STATE_KEYS_INVALID',
  );
  assertErrorCode(
    () => validateEnvironmentRawNifState({
      ...explicit,
      stencil: {
        ...explicit.stencil,
        enabled: 'false',
      },
    }),
    'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
  );
  assertErrorCode(
    () => validateEnvironmentRawNifState({
      ...explicit,
      zBuffer: {
        ...explicit.zBuffer,
        flags: -1,
      },
    }),
    'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
  );
  assertErrorCode(
    () => validateEnvironmentRawNifState(
      explicit,
      { expectedShapeBlockIndex: 36 },
    ),
    'ENVIRONMENT_RAW_NIF_STATE_SHAPE_MISMATCH',
  );
});

test('RF-W068 raw 汇总与合并保持精确覆盖和分布', () => {
  const left = summarizeEnvironmentRawNifStates([
    rawNifState(10, { stencil: stencilRaw() }),
    rawNifState(11, { zBuffer: zBufferRaw({ flags: 1 }) }),
  ]);
  assert.deepEqual(left, {
    schemaVersion: 1,
    primitiveCount: 2,
    explicitStencilPrimitives: 1,
    missingStencilPrimitives: 1,
    zBufferPrimitives: 2,
    missingZBufferPrimitives: 0,
    stencilFlags: { 0: 1 },
    stencilEnabled: { false: 1 },
    stencilDrawModes: { 3: 1 },
    stencilStates: { 'enabled=false|drawMode=3|flags=0': 1 },
    zBufferFlags: { 1: 1, 3: 1 },
    zBufferFunctions: { 3: 2 },
  });
  const right = summarizeEnvironmentRawNifStates([
    rawNifState(20, {
      stencil: stencilRaw({
        blockIndex: 41,
        flags: 2,
        enabled: true,
        drawMode: 1,
      }),
      zBuffer: null,
    }),
  ]);
  assert.deepEqual(mergeEnvironmentRawNifStateSummaries([left, right]), {
    schemaVersion: 1,
    primitiveCount: 3,
    explicitStencilPrimitives: 2,
    missingStencilPrimitives: 1,
    zBufferPrimitives: 2,
    missingZBufferPrimitives: 1,
    stencilFlags: { 0: 1, 2: 1 },
    stencilEnabled: { false: 1, true: 1 },
    stencilDrawModes: { 1: 1, 3: 1 },
    stencilStates: {
      'enabled=false|drawMode=3|flags=0': 1,
      'enabled=true|drawMode=1|flags=2': 1,
    },
    zBufferFlags: { 1: 1, 3: 1 },
    zBufferFunctions: { 3: 2 },
  });
  assertErrorCode(
    () => summarizeEnvironmentRawNifStates([
      rawNifState(10, { schema: 2 }),
    ]),
    'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_UNSUPPORTED',
  );
  assertErrorCode(
    () => mergeEnvironmentRawNifStateSummaries([
      {
        ...left,
        missingStencilPrimitives: 0,
      },
    ]),
    'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
  );
});

test(
  'RF-W068 真实 camp01 NIF 导出 11 显式 stencil / 24 ZBuffer 并保持缺失为 null',
  { skip: !fs.existsSync(campGrsPath) },
  () => {
    const { buffer, index } = readGrsFile(campGrsPath);
    const entry = index.entries.find((candidate) => (
      candidate.name.replaceAll('\\', '/').split('/').pop().toLowerCase()
      === 'el_camp01.nif'
    ));
    assert.ok(entry);
    const nifBuffer = decodeGrsResource(
      buffer,
      index,
      entry,
      createKeyStream(),
    );
    const mesh = buildEnvironmentMeshPackage({
      assetId: 'rf-w068-camp01',
      displayName: 'el_camp01.nif',
      kind: 'building',
      entryName: 'el_camp01.nif',
      sourcePackage: 'building',
      buffer: nifBuffer,
      resolveTexture: (fileName) => ({
        kind: 'environment',
        id: fileName.replace(/\.png$/i, ''),
        fileName,
        sourceFileName: fileName,
        sourceNifFileName: fileName,
        aliasApplied: false,
        aliasStatus: 'identity',
        url: `/fixture/${fileName}`,
        width: 1,
        height: 1,
      }),
    });
    assert.equal(mesh.rawNifStateSchema, 1);
    assert.equal(
      mesh.doubleSidedFieldPolicy,
      'legacy-compat-projection-only-never-defaulted',
    );
    assert.deepEqual(mesh.rawNifStateSummary, {
      schemaVersion: 1,
      primitiveCount: 24,
      explicitStencilPrimitives: 11,
      missingStencilPrimitives: 13,
      zBufferPrimitives: 24,
      missingZBufferPrimitives: 0,
      stencilFlags: { 0: 11 },
      stencilEnabled: { false: 11 },
      stencilDrawModes: { 3: 11 },
      stencilStates: { 'enabled=false|drawMode=3|flags=0': 11 },
      zBufferFlags: { 3: 24 },
      zBufferFunctions: { 3: 24 },
    });
    const primitives = mesh.lods[0].primitives;
    const explicit = primitives.find((primitive) => (
      primitive.rawNifState.stencil
    ));
    const missing = primitives.find((primitive) => (
      primitive.rawNifState.stencil === null
    ));
    assert.ok(explicit);
    assert.ok(missing);
    assert.equal(explicit.doubleSided, true);
    assert.equal(
      explicit.doubleSidedEvidence,
      'legacy-projection:explicit-ni-stencil-drawMode=3',
    );
    assert.equal(missing.doubleSided, null);
    assert.equal(
      missing.doubleSidedEvidence,
      'unobserved:missing-ni-stencil',
    );
    assert.deepEqual(explicit.rawNifState.stencil, stencilRaw());
    assert.deepEqual(explicit.rawNifState.zBuffer, zBufferRaw());
    assert.equal(missing.rawNifState.zBuffer.flags, 3);
    assert.equal(missing.rawNifState.zBuffer.function, 3);

    const renderData = buildCharacterModelRenderData(
      mesh,
      { includeAllPrimitives: true },
    );
    assert.equal(
      renderData.rawNifState.status,
      'raw-validated-runtime-deferred',
    );
    assert.equal(
      renderData.rawNifState.runtimeConsumption.gpuVisibleStateApplied,
      false,
    );
    assert.equal(
      renderData.rawNifState.batchAudit.batchesWithExplicitStencil > 0,
      true,
    );
    assert.equal(
      renderData.rawNifState.batchAudit.batchesWithZBuffer,
      renderData.batches.length,
    );
    const subPrimitives = renderData.batches.flatMap(
      (batch) => batch.subPrimitives,
    );
    assert.ok(subPrimitives.length > 0);
    assert.ok(subPrimitives.every((subPrimitive) => (
      Number.isInteger(subPrimitive.componentIndex)
      && typeof subPrimitive.componentId === 'string'
      && subPrimitive.rawNifState?.shapeBlockIndex
        === subPrimitive.shapeBlockIndex
    )));
  },
);

test('RF-W068 消费者读取并校验 raw 状态，但保持当前 GPU 可见行为不变', () => {
  const rawStates = [
    rawNifState(10, { stencil: stencilRaw() }),
    rawNifState(11, { zBuffer: zBufferRaw({ flags: 1 }) }),
  ];
  const packageWithRaw = packageFixture({ rawStates });
  const renderData = buildCharacterModelRenderData(
    packageWithRaw,
    { includeAllPrimitives: true },
  );
  assert.equal(renderData.batches.length, 1);
  assert.equal(renderData.rawNifStateSchema, 1);
  assert.equal(
    renderData.rawNifState.status,
    'raw-validated-runtime-deferred',
  );
  assert.deepEqual(
    renderData.rawNifState.rawNifStateSummary,
    summarizeEnvironmentRawNifStates(rawStates),
  );
  assert.deepEqual(
    renderData.rawNifState.runtimeConsumption.rawFieldsRead,
    ['stencil', 'zBuffer'],
  );
  assert.equal(
    renderData.rawNifState.runtimeConsumption.gpuVisibleStateApplied,
    false,
  );
  assert.equal(
    renderData.rawNifState.runtimeConsumption.cullMode.selector,
    'unresolved-E182-R01',
  );
  assert.equal(
    renderData.rawNifState.runtimeConsumption.cullMode.resolvedTableValue,
    null,
  );
  assert.equal(
    renderData.rawNifState.runtimeConsumption.cullMode.appliedToGpu,
    false,
  );
  assert.deepEqual(
    renderData.rawNifState.runtimeConsumption.currentGpuPathUnchanged,
    {
      cullFace: 'DISABLED',
      depthFunction: 'LEQUAL',
      depthMaskPolicy: 'opaque-true-blended-false',
    },
  );
  assert.equal(
    renderData.rawNifState.batchAudit.mixedRawStateBatchCount,
    1,
  );
  assert.deepEqual(
    renderData.batches[0].subPrimitives.map(
      (sub) => sub.rawNifState.shapeBlockIndex,
    ),
    [10, 11],
  );

  const legacy = packageFixture({ rawStates: null });
  const legacyRenderData = buildCharacterModelRenderData(
    legacy,
    { includeAllPrimitives: true },
  );
  assert.equal(legacyRenderData.rawNifStateSchema, null);
  assert.equal(legacyRenderData.rawNifState.status, 'legacy-unobserved');
  assert.equal(legacyRenderData.rawNifState.rawNifStateSummary, null);
  assert.equal(
    legacyRenderData.rawNifState.batchAudit.batchesWithExplicitStencil,
    null,
  );
  assert.equal(
    legacyRenderData.rawNifState.batchAudit.mixedRawStateBatchCount,
    null,
  );
  assert.equal(
    legacyRenderData.rawNifState.runtimeConsumption.gpuVisibleStateApplied,
    false,
  );
  const legacySameGeometry = structuredClone(packageWithRaw);
  delete legacySameGeometry.rawNifStateSchema;
  delete legacySameGeometry.rawNifStateSummary;
  for (const primitive of legacySameGeometry.lods[0].primitives) {
    delete primitive.rawNifState;
  }
  const legacySameRenderData = buildCharacterModelRenderData(
    legacySameGeometry,
    { includeAllPrimitives: true },
  );
  assert.deepEqual(
    renderData.batches[0].indices,
    legacySameRenderData.batches[0].indices,
  );
  assert.deepEqual(
    renderData.batches[0].interleaved,
    legacySameRenderData.batches[0].interleaved,
  );
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(
      legacy,
      { allowLegacy: false },
    ),
    'ENVIRONMENT_RAW_NIF_STATE_REQUIRED',
  );
});

test('RF-W068 raw 状态缺件、错版、漂移与非法字段均 fail-closed', () => {
  const states = [
    rawNifState(10, { stencil: stencilRaw() }),
    rawNifState(11, { zBuffer: zBufferRaw({ flags: 1 }) }),
  ];
  const valid = packageFixture({ rawStates: states });

  const missingSchema = structuredClone(valid);
  delete missingSchema.rawNifStateSchema;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(missingSchema),
    'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_MISSING',
  );

  const unsupportedSchema = structuredClone(valid);
  unsupportedSchema.rawNifStateSchema = 2;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(unsupportedSchema),
    'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_UNSUPPORTED',
  );

  const missingSummary = structuredClone(valid);
  delete missingSummary.rawNifStateSummary;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(missingSummary),
    'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISSING',
  );

  const driftSummary = structuredClone(valid);
  driftSummary.rawNifStateSummary.explicitStencilPrimitives += 1;
  driftSummary.rawNifStateSummary.missingStencilPrimitives -= 1;
  driftSummary.rawNifStateSummary.stencilFlags = { 0: 2 };
  driftSummary.rawNifStateSummary.stencilEnabled = { false: 2 };
  driftSummary.rawNifStateSummary.stencilDrawModes = { 3: 2 };
  driftSummary.rawNifStateSummary.stencilStates = {
    'enabled=false|drawMode=3|flags=0': 2,
  };
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(driftSummary),
    'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
  );

  const missingState = structuredClone(valid);
  delete missingState.lods[0].primitives[0].rawNifState;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(missingState),
    'ENVIRONMENT_RAW_NIF_STATE_MISSING',
  );

  const wrongShape = structuredClone(valid);
  wrongShape.lods[0].primitives[0].rawNifState.shapeBlockIndex = 99;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(wrongShape),
    'ENVIRONMENT_RAW_NIF_STATE_SHAPE_MISMATCH',
  );

  const extraField = structuredClone(valid);
  extraField.lods[0].primitives[0].rawNifState.stencil.extra = 1;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(extraField),
    'ENVIRONMENT_RAW_NIF_STATE_KEYS_INVALID',
  );

  const badValue = structuredClone(valid);
  badValue.lods[0].primitives[0].rawNifState.zBuffer.flags = 0x10000;
  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(badValue),
    'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
  );

  assertErrorCode(
    () => analyzeEnvironmentRawNifStatePackage(valid, {
      batches: [{ subPrimitives: [{ shapeBlockIndex: 10 }] }],
    }),
    'ENVIRONMENT_RAW_NIF_STATE_BATCH_LINK_MISSING',
  );
});

test('RF-W068 源码不再以硬编码 doubleSided=true 替代 raw 状态', () => {
  const environmentSource = fs.readFileSync(
    environmentMeshSourcePath,
    'utf8',
  );
  const rendererSource = fs.readFileSync(rendererSourcePath, 'utf8');
  assert.doesNotMatch(environmentSource, /\bdoubleSided:\s*true\b/u);
  assert.match(environmentSource, /rawNifStateSchema/u);
  assert.match(environmentSource, /extractEnvironmentRawNifState/u);
  assert.match(environmentSource, /summarizeEnvironmentRawNifPrimitives/u);
  assert.match(rendererSource, /analyzeEnvironmentRawNifStatePackage/u);
  assert.match(rendererSource, /rawNifState:\s*primitive\.rawNifState/u);
});
