import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { getAppearanceAssetMeshPackage } from '../src/appearance-assets.js';
import {
  NIF_CONTROLLER_CYCLE_CLAMP,
  NIF_CONTROLLER_CYCLE_REVERSE,
  NIF_CONTROLLER_FLAG_ACTIVE,
  NIF_CONTROLLER_FLAG_PLAY_BACKWARDS,
  NIF_RUNTIME_ANIMATION_FORMAT,
  NIF_UV_IDENTITY_TRANSFORM,
  applyNifUvTransform,
  buildBillboardModelMatrix,
  createNifRuntimeAnimationIndex,
  evaluateNifAlphaController,
  evaluateNifPathController,
  evaluateNifPrimitiveRuntime,
  evaluateNifUvController,
  sampleNifControllerTime,
  sampleNifScalarKeyframes,
  sampleNifVectorKeyframes,
} from '../public/nif-controller-runtime.js';
import {
  buildCharacterModelRenderData,
  canBatchStaticSceneEntry,
  entryHasBlendedPass,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const ACTIVE_CLAMP = NIF_CONTROLLER_FLAG_ACTIVE
  | NIF_CONTROLLER_CYCLE_CLAMP;
const ACTIVE_CLAMP_BACKWARDS = ACTIVE_CLAMP
  | NIF_CONTROLLER_FLAG_PLAY_BACKWARDS;

function near(actual, expected, epsilon = 1e-4, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${message || 'value'} expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

function assertVectorNear(actual, expected, epsilon = 1e-4, message = '') {
  assert.equal(actual.length, expected.length, message);
  for (let index = 0; index < expected.length; index += 1) {
    near(actual[index], expected[index], epsilon, `${message}[${index}]`);
  }
}

function transformPoint(matrix, point) {
  return [
    matrix[0] * point[0]
      + matrix[4] * point[1]
      + matrix[8] * point[2]
      + matrix[12],
    matrix[1] * point[0]
      + matrix[5] * point[1]
      + matrix[9] * point[2]
      + matrix[13],
    matrix[2] * point[0]
      + matrix[6] * point[1]
      + matrix[10] * point[2]
      + matrix[14],
  ];
}

function transformDirection(matrix, direction) {
  return [
    matrix[0] * direction[0]
      + matrix[4] * direction[1]
      + matrix[8] * direction[2],
    matrix[1] * direction[0]
      + matrix[5] * direction[1]
      + matrix[9] * direction[2],
    matrix[2] * direction[0]
      + matrix[6] * direction[1]
      + matrix[10] * direction[2],
  ];
}

function normalize(values) {
  const length = Math.hypot(...values);
  return values.map((value) => value / length);
}

function dot(left, right) {
  return left[0] * right[0]
    + left[1] * right[1]
    + left[2] * right[2];
}

function cross(left, right) {
  return [
    left[1] * right[2] - left[2] * right[1],
    left[2] * right[0] - left[0] * right[2],
    left[0] * right[1] - left[1] * right[0],
  ];
}

function translationMatrix(x, y, z) {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    x, y, z, 1,
  ]);
}

function pathControllerRecord({
  endValue = [10, 23, 34],
  flags = ACTIVE_CLAMP,
  endTime = 1,
} = {}) {
  return {
    id: 0,
    flags,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime,
    baseTranslation: [10, 20, 30],
    modelLinear: [
      1, 0, 0,
      0, 0, 1,
      0, -1, 0,
    ],
    pathData: {
      interpolation: 1,
      keys: [
        { time: 0, value: [10, 20, 30] },
        { time: 1, value: endValue },
      ],
    },
    percentData: {
      interpolation: 1,
      keys: [
        { time: 0, value: 0 },
        { time: 1, value: 1 },
      ],
    },
  };
}

function uvControllerRecord() {
  return {
    id: 1,
    flags: ACTIVE_CLAMP,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 1,
    keyGroups: [
      {
        index: 0,
        interpolation: 1,
        values: [
          [0, 0, 0, 0],
          [1, 0.25, 1, 0],
        ],
      },
      {
        index: 1,
        interpolation: 1,
        values: [
          [0, 0, 0, 0],
          [1, -0.5, 1, 0],
        ],
      },
      {
        index: 2,
        interpolation: null,
        values: [],
      },
      {
        index: 3,
        interpolation: null,
        values: [],
      },
    ],
  };
}

function alphaControllerRecord() {
  return {
    id: 2,
    flags: ACTIVE_CLAMP,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 2,
    baseAlpha: 1,
    data: {
      interpolation: 1,
      keys: [
        { time: 0, value: 1 },
        { time: 2, value: 0 },
      ],
    },
  };
}

test('关键帧与控制器时间支持前向、反向、循环、钳制与相位频率', () => {
  const backwards = sampleNifControllerTime({
    flags: ACTIVE_CLAMP_BACKWARDS,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 2,
  }, 0.5);
  assert.equal(backwards.active, true);
  assert.equal(backwards.playBackwards, true);
  assert.equal(backwards.cycleType, NIF_CONTROLLER_CYCLE_CLAMP);
  near(backwards.localTime, 1.5);
  near(backwards.normalizedTime, 0.75);

  const clampedBackwards = sampleNifControllerTime({
    flags: ACTIVE_CLAMP_BACKWARDS,
    startTime: 0,
    endTime: 2,
  }, 2.5);
  near(clampedBackwards.localTime, 0);

  const reverse = sampleNifControllerTime({
    flags: NIF_CONTROLLER_FLAG_ACTIVE
      | NIF_CONTROLLER_CYCLE_REVERSE,
    startTime: 0,
    endTime: 2,
  }, 2.5);
  near(reverse.localTime, 1.5);

  const inactive = sampleNifControllerTime({
    flags: NIF_CONTROLLER_FLAG_PLAY_BACKWARDS,
    startTime: 0,
    endTime: 2,
  }, 0.5);
  assert.equal(inactive.active, false);
  near(inactive.localTime, 0);

  const phased = sampleNifControllerTime({
    flags: ACTIVE_CLAMP,
    frequency: 2,
    phase: 0.5,
    startTime: 0,
    endTime: 2,
  }, 0.5);
  near(phased.localTime, 1.5);

  const linearScalar = {
    interpolation: 1,
    keys: [
      { time: 0, value: 2 },
      { time: 2, value: 6 },
    ],
  };
  near(sampleNifScalarKeyframes(linearScalar, -1), 2);
  near(sampleNifScalarKeyframes(linearScalar, 1), 4);
  near(sampleNifScalarKeyframes(linearScalar, 3), 6);

  const quadratic = {
    interpolation: 2,
    keys: [
      { time: 0, value: 0, forward: 0, backward: 1 },
      { time: 1, value: 1, forward: 0, backward: 0 },
    ],
  };
  near(sampleNifScalarKeyframes(quadratic, 0), 0);
  near(sampleNifScalarKeyframes(quadratic, 0.5), 0.5);
  near(sampleNifScalarKeyframes(quadratic, 1), 1);

  assertVectorNear(sampleNifVectorKeyframes({
    interpolation: 1,
    keys: [
      { time: 0, value: [0, 2, 4] },
      { time: 2, value: [2, 4, 8] },
    ],
  }, 1), [1, 3, 6]);
});

test('路径控制器按百分比采样并转换到模型坐标，支持钳制与倒放', () => {
  const controller = pathControllerRecord();
  const start = evaluateNifPathController(controller, 0);
  assertVectorNear(start.deltaNif, [0, 0, 0]);
  assertVectorNear(start.deltaModel, [0, 0, 0]);

  const middle = evaluateNifPathController(controller, 0.5);
  assertVectorNear(middle.positionNif, [10, 21.5, 32]);
  assertVectorNear(middle.deltaNif, [0, 1.5, 2]);
  assertVectorNear(middle.deltaModel, [0, 2, -1.5]);

  const clamped = evaluateNifPathController(controller, 4);
  assertVectorNear(clamped.deltaNif, [0, 3, 4]);
  assertVectorNear(clamped.deltaModel, [0, 4, -3]);

  const backwards = evaluateNifPathController({
    ...controller,
    flags: ACTIVE_CLAMP_BACKWARDS,
  }, 0.25);
  near(backwards.percent, 0.75);
  assertVectorNear(backwards.deltaNif, [0, 2.25, 3]);
  assertVectorNear(backwards.deltaModel, [0, 3, -2.25]);

  const mesh = getAppearanceAssetMeshPackage(135, { textureId: 49 });
  const index = createNifRuntimeAnimationIndex(mesh.runtimeAnimation);
  const record = index.pathControllers.get(11);
  assert.ok(record);
  assert.equal(record.flags, ACTIVE_CLAMP_BACKWARDS);
  assertVectorNear(
    evaluateNifPathController(record, 0).deltaModel,
    [0, 0, 0],
    1e-3,
  );
  const peak = evaluateNifPathController(record, 0.5).deltaModel;
  near(peak[0], 32.03359, 0.05);
  near(peak[1], 0, 0.05);
  near(peak[2], 0, 0.05);
  assertVectorNear(
    evaluateNifPathController(record, 1.25).deltaModel,
    [0, 0, 0],
    1e-3,
  );
});

test('UV 与 Alpha 控制器按关键帧求值且空 UV 组保持单位缩放', () => {
  const uvRecord = uvControllerRecord();
  const start = evaluateNifUvController(uvRecord, 0);
  assertVectorNear(start.uvTransform, NIF_UV_IDENTITY_TRANSFORM);
  const middle = evaluateNifUvController(uvRecord, 0.5);
  assertVectorNear(middle.offset, [0.125, -0.25]);
  assertVectorNear(middle.scale, [1, 1]);
  assertVectorNear(middle.uvTransform, [1, 1, 0.125, -0.25]);
  const clamped = evaluateNifUvController(uvRecord, 3);
  assertVectorNear(clamped.uvTransform, [1, 1, 0.25, -0.5]);
  assertVectorNear(
    applyNifUvTransform([0.25, 0.75], [2, 3, 0.1, 0.2]),
    [-0.1, 1.05],
  );

  const alphaRecord = alphaControllerRecord();
  near(evaluateNifAlphaController(alphaRecord, 0).opacity, 1);
  near(evaluateNifAlphaController(alphaRecord, 1).opacity, 0.5);
  near(evaluateNifAlphaController(alphaRecord, 2).opacity, 0);
  near(evaluateNifAlphaController(alphaRecord, 5).opacity, 0);

  const mesh305 = getAppearanceAssetMeshPackage(305, { textureId: 106 });
  const index305 = createNifRuntimeAnimationIndex(
    mesh305.runtimeAnimation,
  );
  const uv305 = index305.uvControllers.get(14);
  assertVectorNear(evaluateNifUvController(uv305, 0).uvTransform, [1, 1, 0, 0]);
  const uvMid = evaluateNifUvController(uv305, 3.3333335 * 0.5).uvTransform;
  near(uvMid[2], -0.5, 0.01);
  near(uvMid[3], 0.5, 0.01);
  assertVectorNear(
    evaluateNifUvController(uv305, 5).uvTransform,
    [1, 1, -1, 1],
    1e-3,
  );
  const alpha41 = index305.alphaControllers.get(41);
  near(evaluateNifAlphaController(alpha41, 0).opacity, 0.1, 1e-3);
  near(evaluateNifAlphaController(alpha41, 1.6666667).opacity, 1, 1e-3);
  near(evaluateNifAlphaController(alpha41, 5).opacity, 0.1, 1e-3);

  const mesh189 = getAppearanceAssetMeshPackage(189, { textureId: 55 });
  const index189 = createNifRuntimeAnimationIndex(
    mesh189.runtimeAnimation,
  );
  near(
    evaluateNifAlphaController(index189.alphaControllers.get(18), 0).opacity,
    0.3,
    1e-3,
  );
  near(
    evaluateNifAlphaController(index189.alphaControllers.get(18), 1.6666667)
      .opacity,
    0,
    1e-3,
  );
  near(
    evaluateNifAlphaController(index189.alphaControllers.get(26), 0).opacity,
    1,
    1e-3,
  );
  near(
    evaluateNifAlphaController(index189.alphaControllers.get(26), 0.8333333)
      .opacity,
    0.2,
    1e-3,
  );
});

test('Billboard 面向相机、保持原始局部轴向与非零锚点不漂移', () => {
  const base = translationMatrix(100, 200, 300);
  const anchor = [10, 20, 30];
  const anchorWorld = [110, 220, 330];
  const basis = { u: [1, 0, 0], v: [0, 1, 0] };

  const facingMatrix = buildBillboardModelMatrix(
    base,
    anchor,
    [110, 220, 430],
    { anchorBase: anchor, basis, mode: 0 },
  );
  assertVectorNear(
    transformPoint(facingMatrix, anchor),
    anchorWorld,
    1e-4,
    'anchor',
  );
  assertVectorNear(
    transformPoint(facingMatrix, [11, 20, 30]),
    [111, 220, 330],
    1e-4,
    'anchor+x',
  );
  assertVectorNear(
    transformPoint(facingMatrix, [10, 22, 30]),
    [110, 222, 330],
    1e-4,
    'anchor+y',
  );

  const camera = [210, 270, 410];
  const diagonalMatrix = buildBillboardModelMatrix(
    base,
    anchor,
    camera,
    { anchorBase: anchor, basis, mode: 0 },
  );
  const right = normalize([
    diagonalMatrix[0],
    diagonalMatrix[1],
    diagonalMatrix[2],
  ]);
  const up = normalize([
    diagonalMatrix[4],
    diagonalMatrix[5],
    diagonalMatrix[6],
  ]);
  const normal = normalize([
    diagonalMatrix[8],
    diagonalMatrix[9],
    diagonalMatrix[10],
  ]);
  near(dot(right, up), 0, 1e-5, 'right/up orthogonal');
  near(dot(right, normal), 0, 1e-5, 'right/normal orthogonal');
  near(dot(up, normal), 0, 1e-5, 'up/normal orthogonal');
  const toCamera = normalize([
    camera[0] - anchorWorld[0],
    camera[1] - anchorWorld[1],
    camera[2] - anchorWorld[2],
  ]);
  near(dot(normal, toCamera), 1, 1e-5, 'normal faces camera');
  assertVectorNear(transformPoint(diagonalMatrix, anchor), anchorWorld);

  const cylindrical = buildBillboardModelMatrix(
    base,
    anchor,
    [210, 320, 430],
    { anchorBase: anchor, basis, mode: 1 },
  );
  assertVectorNear(
    normalize([cylindrical[4], cylindrical[5], cylindrical[6]]),
    [0, 1, 0],
    1e-5,
    'mode1 up',
  );
  assertVectorNear(transformPoint(cylindrical, anchor), anchorWorld);

  const originalBasis = { u: [0, 0, 1], v: [0, 1, 0] };
  const oriented = buildBillboardModelMatrix(
    base,
    anchor,
    [110, 220, 430],
    { anchorBase: anchor, basis: originalBasis, mode: 0 },
  );
  assertVectorNear(
    normalize(transformDirection(oriented, originalBasis.u)),
    [1, 0, 0],
    1e-5,
    'original u maps to camera right',
  );
  assertVectorNear(
    normalize(transformDirection(oriented, originalBasis.v)),
    [0, 1, 0],
    1e-5,
    'original v maps to camera up',
  );
  assertVectorNear(
    normalize(transformDirection(
      oriented,
      cross(originalBasis.u, originalBasis.v),
    )),
    [0, 0, 1],
    1e-5,
    'original normal maps to camera direction',
  );

  const delta = [5, -2, 1];
  const movedAnchor = anchor.map((value, index) => value + delta[index]);
  const movedCamera = [
    anchorWorld[0] + delta[0],
    anchorWorld[1] + delta[1],
    anchorWorld[2] + delta[2] + 100,
  ];
  const movedMatrix = buildBillboardModelMatrix(
    base,
    movedAnchor,
    movedCamera,
    { anchorBase: anchor, basis, mode: 0 },
  );
  const expectedMovedWorld = anchorWorld.map(
    (value, index) => value + delta[index],
  );
  assertVectorNear(
    transformPoint(movedMatrix, anchor),
    expectedMovedWorld,
    1e-4,
    'moved anchor',
  );
  assertVectorNear(
    transformPoint(movedMatrix, [anchor[0] + 1, anchor[1], anchor[2]]),
    [expectedMovedWorld[0] + 1, expectedMovedWorld[1], expectedMovedWorld[2]],
    1e-4,
    'vertex around moved anchor',
  );
});

test('组合运行时同时应用路径、Billboard、UV 与 Alpha 且不修改基础矩阵', () => {
  const animation = {
    format: NIF_RUNTIME_ANIMATION_FORMAT,
    pathControllers: [
      pathControllerRecord({ endValue: [15, 20, 30] }),
    ],
    uvControllers: [uvControllerRecord()],
    alphaControllers: [alphaControllerRecord()],
    billboards: [{
      id: 3,
      anchor: [10, 20, 30],
      mode: 0,
      basis: { u: [1, 0, 0], v: [0, 1, 0] },
    }],
  };
  const index = createNifRuntimeAnimationIndex(animation);
  assert.ok(index);
  const base = translationMatrix(100, 200, 300);
  const originalBase = new Float32Array(base);
  const camera = [115, 220, 430];
  const result = evaluateNifPrimitiveRuntime(
    index,
    { pathIds: [0], uvId: 1, alphaId: 2, billboardId: 3 },
    0.5,
    base,
    camera,
  );
  assert.equal(result.isBillboard, true);
  assert.deepEqual(Array.from(base), Array.from(originalBase));
  assertVectorNear(
    transformPoint(result.modelMatrix, [10, 20, 30]),
    [112.5, 220, 330],
    1e-3,
    'combined moved anchor',
  );
  assertVectorNear(result.uvTransform, [1, 1, 0.125, -0.25]);
  near(result.opacity, 0.75);

  const pathOnly = evaluateNifPrimitiveRuntime(
    index,
    { pathIds: [0], uvId: null, alphaId: null, billboardId: null },
    0.5,
    base,
    camera,
  );
  assert.equal(pathOnly.isBillboard, false);
  assertVectorNear(pathOnly.modelMatrix.slice(12, 15), [102.5, 200, 300]);
  assert.equal(pathOnly.opacity, null);
  assertVectorNear(pathOnly.uvTransform, NIF_UV_IDENTITY_TRANSFORM);
});

test('真实恢复装备包保留控制器、原生贴图与 additive 混合元数据', () => {
  const cases = [
    {
      modelId: 135,
      textureId: 49,
      vertices: 168,
      triangles: 188,
      billboardShapes: 14,
      billboardSubs: 14,
      pathSubs: 10,
      uvSubs: 0,
      alphaSubs: 0,
      nativeTextures: ['0135_00', '0135_01'],
    },
    {
      modelId: 189,
      textureId: 55,
      vertices: 238,
      triangles: 360,
      billboardShapes: 0,
      billboardSubs: 0,
      pathSubs: 0,
      uvSubs: 0,
      alphaSubs: 2,
      nativeTextures: ['0189_00'],
    },
    {
      modelId: 294,
      textureId: 107,
      vertices: 203,
      triangles: 206,
      billboardShapes: 12,
      billboardSubs: 12,
      pathSubs: 12,
      uvSubs: 0,
      alphaSubs: 0,
      nativeTextures: ['0294_00'],
    },
    {
      modelId: 305,
      textureId: 106,
      vertices: 392,
      triangles: 620,
      billboardShapes: 4,
      billboardSubs: 4,
      pathSubs: 0,
      uvSubs: 4,
      alphaSubs: 4,
      nativeTextures: ['0305_00', '0305_01'],
    },
    {
      modelId: 307,
      textureId: 106,
      vertices: 360,
      triangles: 592,
      billboardShapes: 4,
      billboardSubs: 4,
      pathSubs: 0,
      uvSubs: 8,
      alphaSubs: 4,
      nativeTextures: ['0307_00', '0307_01'],
    },
  ];

  for (const expected of cases) {
    const mesh = getAppearanceAssetMeshPackage(expected.modelId, {
      textureId: expected.textureId,
    });
    assert.ok(mesh);
    assert.equal(mesh.lods[0].skippedBillboardShapeCount, 0);
    assert.equal(mesh.summary.skippedBillboardShapes, 0);
    assert.equal(
      mesh.summary.runtimeBillboardShapes,
      expected.billboardShapes,
    );
    assert.equal(mesh.summary.vertexCount, expected.vertices);
    assert.equal(mesh.summary.triangleCount, expected.triangles);
    assert.equal(mesh.runtimeAnimation.format, NIF_RUNTIME_ANIMATION_FORMAT);
    assert.deepEqual(
      mesh.textures
        .filter((texture) => texture.kind === 'appearance-nif-texture')
        .map((texture) => texture.id),
      expected.nativeTextures,
    );
    for (const nativeId of expected.nativeTextures) {
      const descriptor = mesh.textures.find(
        (texture) => texture.id === nativeId,
      );
      assert.equal(
        descriptor.url,
        `/api/appearance-assets/nif-textures/${nativeId}.png`,
      );
    }

    const primitives = mesh.lods[0].primitives;
    assert.equal(
      primitives.filter((primitive) => primitive.runtime.billboardId !== null)
        .length,
      expected.billboardSubs,
    );
    assert.equal(
      primitives.filter((primitive) => primitive.runtime.pathIds.length > 0)
        .length,
      expected.pathSubs,
    );
    assert.equal(
      primitives.filter((primitive) => primitive.runtime.uvId !== null).length,
      expected.uvSubs,
    );
    assert.equal(
      primitives.filter((primitive) => primitive.runtime.alphaId !== null)
        .length,
      expected.alphaSubs,
    );

    const renderData = buildCharacterModelRenderData(mesh, {
      includeAllPrimitives: true,
    });
    assert.deepEqual(
      renderData.runtimeAnimation,
      mesh.runtimeAnimation,
    );
    assert.equal(renderData.vertexCount, expected.vertices);
    assert.equal(renderData.triangleCount, expected.triangles);
    const subs = renderData.batches.flatMap(
      (batch) => batch.subPrimitives,
    );
    assert.equal(subs.length, primitives.length);
    assert.equal(
      subs.filter((sub) => Number.isInteger(sub.runtime?.billboardId)).length,
      expected.billboardSubs,
    );
    assert.ok(renderData.batches.some((batch) => (
      batch.alphaBlend
      && batch.blendSource === 'SRC_ALPHA'
      && batch.blendDestination === 'ONE'
    )));
    assert.equal(
      entryHasBlendedPass({ gpu: { batches: renderData.batches } }),
      true,
    );
    assert.equal(
      canBatchStaticSceneEntry({
        staticBatchDraw: true,
        runtimeAnimationIndex: createNifRuntimeAnimationIndex(
          renderData.runtimeAnimation,
        ),
        visibleGroups: null,
        appearanceTextures: null,
        appearanceColors: null,
        paletteTexture: null,
      }),
      false,
    );
  }
});

test('非原生 Alpha 混合使用标准透明混合，控制器 Alpha 强制进入透明阶段', () => {
  const fallbackMesh = structuredClone(
    getAppearanceAssetMeshPackage(116, { textureId: 105 }),
  );
  fallbackMesh.lods[0].primitives[0].material.opacity = 0.5;
  fallbackMesh.lods[0].primitives[0].alpha.blend = false;
  fallbackMesh.lods[0].primitives[0].alpha.sourceBlend = 0;
  fallbackMesh.lods[0].primitives[0].alpha.destinationBlend = 0;
  const fallbackRender = buildCharacterModelRenderData(fallbackMesh, {
    includeAllPrimitives: true,
  });
  assert.equal(fallbackRender.batches.length, 1);
  assert.equal(fallbackRender.batches[0].alphaBlend, true);
  assert.equal(fallbackRender.batches[0].blendSource, 'SRC_ALPHA');
  assert.equal(
    fallbackRender.batches[0].blendDestination,
    'ONE_MINUS_SRC_ALPHA',
  );
  near(fallbackRender.batches[0].materialOpacity, 0.5);

  const alphaMesh = structuredClone(
    getAppearanceAssetMeshPackage(189, { textureId: 55 }),
  );
  const alphaPrimitive = alphaMesh.lods[0].primitives.find(
    (primitive) => primitive.runtime.alphaId === 18,
  );
  alphaPrimitive.material.opacity = 1;
  alphaPrimitive.alpha.blend = false;
  alphaPrimitive.alpha.sourceBlend = 1;
  alphaPrimitive.alpha.destinationBlend = 1;
  const alphaRender = buildCharacterModelRenderData(alphaMesh, {
    includeAllPrimitives: true,
  });
  const alphaSub = alphaRender.batches
    .flatMap((batch) => batch.subPrimitives.map((sub) => ({ batch, sub })))
    .find((entry) => entry.sub.runtime?.alphaId === 18);
  assert.ok(alphaSub);
  assert.equal(alphaSub.batch.alphaBlend, true);
  assert.equal(alphaSub.batch.blendSource, 'SRC_ALPHA');
  assert.equal(alphaSub.batch.blendDestination, 'ONE_MINUS_SRC_ALPHA');
  assert.equal(
    entryHasBlendedPass({ gpu: { batches: alphaRender.batches } }),
    true,
  );
});

test('世界渲染器热路径接入运行时求值、原生贴图与混合状态', () => {
  const rendererScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(
    rendererScript,
    /runtimeAnimationIndex: equipmentRecord\.runtimeAnimationIndex/,
  );
  assert.match(
    rendererScript,
    /evaluateNifPrimitiveRuntime\([\s\S]*?timestamp \* 0\.001/,
  );
  assert.match(
    rendererScript,
    /applyBlendMode\([\s\S]*?sub\.blendSource \?\? batch\.blendSource/,
  );
  assert.match(
    rendererScript,
    /texture\.kind === 'appearance-nif-texture'[\s\S]*?nif-textures/,
  );
  assert.match(
    rendererScript,
    /drawCharacterModelPass\([\s\S]*?characterEntries,[\s\S]*?timestamp,/,
  );
});
