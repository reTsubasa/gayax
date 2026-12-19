import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_INPUT_SPEC,
  CONSTANT_ANCHORS,
  FUNCTION_ANCHORS,
  INSTRUCTION_ANCHORS,
  NISTENCIL_PROPERTY_LAYOUT,
  ORIGINAL_TRIANGLE_EPSILON,
  READONLY_BOUNDARY,
  RETRACTIONS,
  ROUND,
  SCHEMA_VERSION,
  TABLE_C_INITIAL_VALUES,
  buildCullModeTable,
  buildReflectionFixture,
  diagnoseOriginalTriangle,
  nextDownFloat32,
  raycastOriginalTriangles,
  resolveOriginalCullMode,
  verifyE171OriginalRaycastAndCullState,
} from '../scripts/verify-e171-original-raycast-and-cull-state.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e171-original-raycast-and-cull-state.mjs',
);
const reportPath = path.join(
  repoRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-19-151-RR-06-RR-07-RR-02-E171-单面三角求交与Cull状态链纠偏.md',
);

let cachedReport;

function report() {
  cachedReport ??= verifyE171OriginalRaycastAndCullState();
  return cachedReport;
}

function fixtureById(id) {
  const found = report().raycastContract.fixtures.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

function instructionById(id) {
  const found = report().binary.instructions.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

function functionById(id) {
  const found = report().binary.functions.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

test('E171 身份、只读边界、二进制与函数锚点固定', () => {
  assert.equal(SCHEMA_VERSION, 1);
  assert.deepEqual(
    {
      date: ROUND.date,
      index: ROUND.index,
      evidenceId: ROUND.evidenceId,
      routeKey: ROUND.routeKey,
      primaryRoutes: ROUND.primaryRoutes,
      status: ROUND.status,
    },
    {
      date: '2026-12-19',
      index: 151,
      evidenceId: 'E171',
      routeKey: 'R151E171',
      primaryRoutes: ['RR-06', 'RR-07', 'RR-02'],
      status: 'static-contract-closed-runtime-open',
    },
  );
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveCapture',
    'pixelVerified',
    'networkAccess',
    'sshAccess',
    'dbAccess',
    'vmOrGuiInvocation',
    'serviceStartStop',
    'injectionOrCapture',
    'originalCodeExecution',
    'productCodeModified',
    'sharedRoutesModified',
    'sharedScorecardModified',
    'originalAssetsModified',
    'gitMutated',
    'githubMutated',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }

  const current = report();
  assert.equal(current.verification.status, 'PASS');
  assert.equal(current.verification.failed, 0);
  assert.equal(current.verification.passed, current.verification.checkCount);
  assert.ok(current.verification.checkCount >= 85);
  assert.equal(current.verification.fixtureCount, 19);
  assert.equal(current.verification.fixturePassed, 19);
  assert.ok(current.checks.every((entry) => entry.pass === true));
  assert.equal(current.binary.bytes, CLIENT_INPUT_SPEC.bytes);
  assert.equal(current.binary.sha256, CLIENT_INPUT_SPEC.sha256);
  assert.equal(current.binary.pe.imageBase, '0x00400000');
  assert.equal(current.binary.pe.machine, '0x014c');
  assert.equal(current.binary.pe.optionalMagic, '0x010b');
  assert.equal(current.binary.pe.sizeOfImage, '0x004d2000');
  assert.equal(current.binary.pe.sections.length, 5);
  assert.equal(FUNCTION_ANCHORS.length, 17);
  assert.equal(CONSTANT_ANCHORS.length, 3);
  assert.equal(INSTRUCTION_ANCHORS.length, 31);

  assert.equal(
    functionById('FUN_004a5b00').sha256,
    '594e61db4001db34fe380f3151e682265389a399149ab159de113c09e78b7b95',
  );
  assert.equal(
    functionById('FUN_004015d0').sha256,
    '0627c8ed013463c162186fa23a5a9d192fb6a74c1a9cc3b7ba3474256c405bd5',
  );
  assert.equal(functionById('FUN_004015d0').spanBytes, 23);
  assert.equal(functionById('FUN_004015d0').fingerprintBytes, 20);
  assert.equal(functionById('FUN_004015d0').scope, 'prefix');
  assert.equal(functionById('FUN_005974a0').scope, 'prefix');
  assert.ok(current.binary.functions.every((entry) => entry.pass === true));
  assert.ok(current.binary.constants.every((entry) => entry.pass === true));
  assert.ok(current.binary.instructions.every((entry) => entry.pass === true));
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'triangleRayEpsilon')
      .observedValue,
    ORIGINAL_TRIANGLE_EPSILON,
  );
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'triangleRayEpsilon')
      .observedHex,
    'acc52737',
  );
  assert.equal(instructionById('cull.raw22Submit').bytesHex, '576a16568b16ff92c8000000');
  assert.equal(
    instructionById('stageState22.submit').bytesHex,
    '8b4c24248b4308516a168b105750ff92fc000000',
  );
});

test('19/19 单面夹具覆盖门限、NaN、严格 best、反射与非归一化局部方向', () => {
  const current = report();
  assert.equal(current.raycastContract.fixtures.length, 18);
  assert.equal(ORIGINAL_TRIANGLE_EPSILON, Math.fround(1e-5));
  assert.ok(nextDownFloat32(ORIGINAL_TRIANGLE_EPSILON) < ORIGINAL_TRIANGLE_EPSILON);
  assert.deepEqual(current.raycastContract.predicateOrder, [
    'det >= 1e-5f',
    'uNum >= 1e-5f',
    'uNum <= det',
    'vNum >= 1e-5f',
    'f32(uNum + vNum) <= det',
    'tNum >= 1e-5f',
    't = f32(tNum / det)',
    't < best',
  ]);

  const expected = [
    ['01-front-positive-winding', true, null],
    ['02-positive-winding-backface', false, 'det-threshold'],
    ['03-reversed-winding-front', false, 'det-threshold'],
    ['04-reversed-winding-reverse', true, null],
    ['05-zero-area', false, 'det-threshold'],
    ['06-collinear', false, 'det-threshold'],
    ['08-det-equals-epsilon', false, 'barycentric-sum'],
    ['09-det-next-down-epsilon', false, 'det-threshold'],
    ['10-u-num-equals-epsilon', true, null],
    ['11-u-num-next-down-epsilon', false, 'u-num-lower'],
    ['12-v-num-equals-epsilon', true, null],
    ['13-v-num-next-down-epsilon', false, 'v-num-lower'],
    ['14-barycentric-sum-equals-det', true, null],
    ['15-barycentric-sum-greater-than-det', false, 'barycentric-sum'],
    ['16-t-num-equals-epsilon', true, null],
    ['17-t-num-next-down-epsilon', false, 't-num-threshold'],
  ];
  for (const [id, hit, reason] of expected) {
    const fixture = fixtureById(id);
    assert.equal(fixture.hit, hit, id);
    if (reason) assert.equal(fixture.reason, reason, id);
  }
  assert.equal(fixtureById('01-front-positive-winding').doubleSidedMetadataIgnored, true);
  assert.equal(fixtureById('03-reversed-winding-front').doubleSidedMetadataIgnored, true);

  const nanFixture = fixtureById('07-nan-input');
  assert.equal(nanFixture.cases.length, 2);
  assert.ok(nanFixture.cases.every((entry) => (
    entry.result.hit === false && entry.result.reason === 'det-threshold'
  )));

  const strictFixture = fixtureById('18-strict-best');
  assert.deepEqual(
    strictFixture.cases.map((entry) => [
      entry.label,
      entry.result.hit,
      entry.result.reason,
    ]),
    [
      ['equal-best-rejected', false, 'strict-max-t'],
      ['greater-best-accepted', true, 'hit'],
    ],
  );
  const strictBest = raycastOriginalTriangles({
    origin: [0.5, 0.25, 3],
    direction: [0, 0, -1],
    triangles: [
      {
        v0: [0, 0, 0],
        v1: [1, 0, 0],
        v2: [0, 1, 0],
        metadata: { id: 'first' },
      },
      {
        v0: [0, 0, 0],
        v1: [1, 0, 0],
        v2: [0, 1, 0],
        metadata: { id: 'second' },
      },
    ],
    maxT: 4,
  });
  assert.equal(strictBest.hit.triangleIndex, 0);
  assert.equal(strictBest.hit.metadata.id, 'first');
  assert.equal(strictBest.hit.t, 3);

  const baseInput = {
    origin: [0.5, 0.25, 1],
    direction: [0, 0, -1],
    v0: [0, 0, 0],
    v1: [1, 0, 0],
    v2: [0, 1, 0],
    maxT: 4,
  };
  assert.deepEqual(
    diagnoseOriginalTriangle({ ...baseInput, doubleSided: true }),
    diagnoseOriginalTriangle({ ...baseInput, doubleSided: false }),
  );

  const reflection = buildReflectionFixture();
  assert.equal(reflection.determinant, -2);
  assert.equal(reflection.localHit.hit, true);
  assert.equal(reflection.localHit.t, 2);
  assert.equal(reflection.localHit.det, 0.5);
  assert.deepEqual(reflection.localDirection, [0, 0, -0.5]);
  assert.equal(reflection.localDirectionLength, 0.5);
  assert.equal(reflection.directWorld.hit, false);
  assert.ok(reflection.directWorld.det < 0);
  assert.deepEqual(current.raycastContract.reflectionFixture.localDirection, [0, 0, -0.5]);
  assert.equal(current.raycastContract.semantics.singleSided, true);
  assert.equal(current.raycastContract.semantics.readsDoubleSided, false);
  assert.equal(current.raycastContract.semantics.readsStencil, false);
  assert.equal(current.raycastContract.semantics.normalizesLocalDirection, false);
});

test('tableC、render-state 0x16、texture-stage state 22 与 NiStencilProperty 分离', () => {
  const current = report();
  assert.deepEqual(TABLE_C_INITIAL_VALUES, [2, 3, 2, 3, 3, 2, 1, 1]);
  assert.deepEqual(buildCullModeTable(), [
    { drawMode: 0, selector0: 2, selector1: 3 },
    { drawMode: 1, selector0: 2, selector1: 3 },
    { drawMode: 2, selector0: 3, selector1: 2 },
    { drawMode: 3, selector0: 1, selector1: 1 },
  ]);
  assert.equal(resolveOriginalCullMode(0, 0), 2);
  assert.equal(resolveOriginalCullMode(0, 1), 3);
  assert.equal(resolveOriginalCullMode(1, 0), 2);
  assert.equal(resolveOriginalCullMode(1, 1), 3);
  assert.equal(resolveOriginalCullMode(2, 0), 3);
  assert.equal(resolveOriginalCullMode(2, 1), 2);
  assert.equal(resolveOriginalCullMode(3, 0), 1);
  assert.equal(resolveOriginalCullMode(3, 1), 1);
  assert.throws(() => resolveOriginalCullMode(4, 0), RangeError);
  assert.throws(() => resolveOriginalCullMode(0, 2), RangeError);
  assert.equal(current.cullStateContract.tableC.indexFormula, 'selector + drawMode * 2');
  assert.equal(current.cullStateContract.tableC.renderStatePath.function, 'FUN_00611010');
  assert.equal(current.cullStateContract.tableC.renderStatePath.ordinal, '0x16');
  assert.equal(current.cullStateContract.tableC.renderStatePath.decimalOrdinal, 22);
  assert.equal(current.cullStateContract.tableC.renderStatePath.deviceVtableOffset, '0xc8');
  assert.equal(current.cullStateContract.tableC.d3d8EnumMappingEvidenceGrade, 'B');
  assert.deepEqual(current.cullStateContract.tableC.d3d8EnumMapping, {
    1: 'D3DCULL_NONE',
    2: 'D3DCULL_CW',
    3: 'D3DCULL_CCW',
  });

  assert.deepEqual(
    NISTENCIL_PROPERTY_LAYOUT.map((entry) => [
      entry.field,
      entry.offset,
      entry.width,
      entry.constructorDefault,
      entry.rawState,
    ]),
    [
      ['enabled', 0x18, 1, 0, 52],
      ['testFunction', 0x1c, 4, 4, 56],
      ['reference', 0x20, 4, 0, 57],
      ['mask', 0x24, 4, 0xffff_ffff, 58],
      ['failAction', 0x28, 4, 0, 53],
      ['zFailAction', 0x2c, 4, 0, 54],
      ['passAction', 0x30, 4, 3, 55],
      ['drawMode', 0x34, 4, 0, 22],
    ],
  );
  assert.equal(current.cullStateContract.niStencilProperty.constructor, 'FUN_005b2380');
  assert.equal(current.cullStateContract.niStencilProperty.load, 'FUN_005b23e0');
  assert.equal(current.cullStateContract.niStencilProperty.save, 'FUN_005b2490');
  assert.equal(current.cullStateContract.niStencilProperty.compare, 'FUN_005b2520');
  assert.equal(current.cullStateContract.niStencilProperty.registrationThunk, 'FUN_004015d0');

  assert.equal(current.cullStateContract.textureStageState22.function, 'FUN_00612050');
  assert.equal(current.cullStateContract.textureStageState22.setter, 'FUN_0060f850');
  assert.equal(current.cullStateContract.textureStageState22.ordinal, 22);
  assert.equal(current.cullStateContract.textureStageState22.defaultValue, 1);
  assert.equal(current.cullStateContract.textureStageState22.deviceVtableOffset, '0xfc');
  assert.equal(current.cullStateContract.textureStageState22.isRenderStateCullMode, false);
  assert.equal(current.cullStateContract.rawRenderStateHex22.ordinal, '0x22');
  assert.equal(current.cullStateContract.rawRenderStateHex22.decimalOrdinal, 34);

  assert.equal(current.cullStateContract.e98StencilAuxiliary.length, 2);
  assert.deepEqual(
    current.cullStateContract.e98StencilAuxiliary.map((entry) => [
      entry.entryName,
      entry.blockIndex,
      entry.enabled,
      entry.drawMode,
      entry.doubleSided,
    ]),
    [
      ['/z222.NIF', 25, false, 3, true],
      ['/z320.NIF', 3743, false, 3, true],
    ],
  );
  assert.equal(
    instructionById('cull.readDrawMode').bytesHex,
    '8b5334',
  );
  assert.equal(
    instructionById('cull.readTableC').bytesHex,
    '8bbc8e94010000',
  );
  assert.equal(
    instructionById('stageState22.defaultOne').bytesHex,
    'c74424240000803f',
  );
});

test('真实桥体 01/02 正向命中、反向负 det、W029 无误命中与延长距离', () => {
  const current = report();
  const bridgeOne = current.bridgeModel.directed.bridgeOne;
  const bridgeTwo = current.bridgeModel.directed.bridgeTwo;
  assert.equal(bridgeOne.assetSha256, '112bdaa090aae93c636c17029eb32127ded44e7a98982fa940265cf4099ca995');
  assert.equal(bridgeTwo.assetSha256, '8a925864e1720ff07009b64d8bcdc82ed2526a95d610ca73e07b605c929e5cb2');
  assert.equal(bridgeOne.primitiveCount, 24);
  assert.equal(bridgeOne.doubleSidedPrimitiveCount, 24);
  assert.equal(bridgeOne.triangleCount, 1266);
  assert.equal(bridgeTwo.primitiveCount, 37);
  assert.equal(bridgeTwo.doubleSidedPrimitiveCount, 37);
  assert.equal(bridgeTwo.triangleCount, 1100);
  assert.equal(bridgeOne.extendedDistance, 39);
  assert.equal(bridgeTwo.extendedDistance, 39);
  assert.equal(bridgeOne.extensionWorld, 5);
  assert.equal(bridgeTwo.extensionWorld, 5);
  assert.ok(Math.abs(bridgeOne.localDirectionLength - 1) > 1);
  assert.ok(Math.abs(bridgeTwo.localDirectionLength - 1) > 1);

  assert.deepEqual(
    {
      global: bridgeOne.hit.globalTriangleIndex,
      primitive: bridgeOne.hit.primitiveIndex,
      local: bridgeOne.hit.localTriangleIndex,
      det: bridgeOne.hit.det,
    },
    { global: 7, primitive: 1, local: 3, det: 6_097_310 },
  );
  assert.ok(Math.abs(bridgeOne.hit.t - 35.637004852) <= 2e-5);
  assert.deepEqual(
    {
      global: bridgeTwo.hit.globalTriangleIndex,
      primitive: bridgeTwo.hit.primitiveIndex,
      local: bridgeTwo.hit.localTriangleIndex,
      det: bridgeTwo.hit.det,
    },
    { global: 972, primitive: 31, local: 10, det: 645_976.5625 },
  );
  assert.ok(Math.abs(bridgeTwo.hit.t - 26.267656326) <= 2e-5);
  for (const bridge of [bridgeOne, bridgeTwo]) {
    assert.equal(bridge.reverseTriangleRejection.hit, false);
    assert.equal(bridge.reverseTriangleRejection.reason, 'det-threshold');
    assert.equal(bridge.reverseTriangleRejection.det, -bridge.hit.det);
  }

  assert.equal(current.bridgeModel.w029MainRay.bridgeOne.hit, null);
  assert.equal(current.bridgeModel.w029MainRay.bridgeTwo.hit, null);
  assert.equal(current.bridgeModel.extensionClientUnits, 100);
  assert.equal(current.bridgeModel.extensionWorldUnits, 5);
  assert.equal(current.bridgeModel.zoneId, 299);
});

test('旧 W054/E98 口径撤回、实现要求与 Obsidian 报告边界可回读', () => {
  const current = report();
  assert.equal(RETRACTIONS.length, 2);
  assert.equal(current.retractions[0].id, 'E171-X01');
  assert.match(current.retractions[0].withdrawnClaim, /无背面剔除/u);
  assert.match(current.retractions[0].correctedClaim, /严格单面/u);
  assert.ok(current.retractions[0].affectedReferences.some((entry) => entry.includes('CHANGELOG.md')));
  assert.equal(current.retractions[1].id, 'E171-X02');
  assert.match(current.retractions[1].withdrawnClaim, /rawState=22/u);
  assert.match(current.retractions[1].correctedClaim, /texture-stage state 22/u);
  assert.equal(current.corrections[0].id, 'E171-C01');
  assert.deepEqual(
    current.implementationRequirements.map((entry) => entry.id),
    ['E171-F01', 'E171-F02', 'E171-F03', 'E171-F04', 'E171-F05'],
  );
  assert.deepEqual(
    current.residuals.map((entry) => entry.id),
    ['E171-R01', 'E171-R02', 'E171-R03'],
  );
  assert.ok(current.residuals.every((entry) => entry.status === 'open'));

  assert.ok(fs.existsSync(reportPath), reportPath);
  const markdown = fs.readFileSync(reportPath, 'utf8');
  for (const marker of [
    'E171',
    'FUN_004a5b00',
    'det >= +1e-5f',
    't < best',
    'tableC',
    'NiStencilProperty',
    'texture-stage state 22',
    'RF-W054',
    'cullMode',
    'building-es-titanbridge01',
    'building-es-titanbridge02',
    'staticOnly=true',
    'runtimeClaim=false',
    `${current.verification.passed}/${current.verification.checkCount}`,
    '19/19',
  ]) {
    assert.ok(markdown.includes(marker), marker);
  }
});

test('E171 verifier CLI 独立运行且两次输出字节稳定', () => {
  const first = spawnSync(process.execPath, [scriptPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
    timeout: 30_000,
  });
  assert.equal(first.error, undefined);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stderr, '');
  assert.ok(first.stdout.endsWith('\n'));
  const parsed = JSON.parse(first.stdout);
  assert.equal(parsed.verification.status, 'PASS');
  assert.equal(parsed.verification.failed, 0);
  assert.equal(parsed.verification.fixtureCount, 19);
  assert.equal(parsed.verification.fixturePassed, 19);
  assert.equal(parsed.binary.sha256, CLIENT_INPUT_SPEC.sha256);
  assert.equal(parsed.bridgeModel.directed.bridgeOne.hit.det, 6_097_310);
  assert.equal(parsed.bridgeModel.directed.bridgeTwo.hit.globalTriangleIndex, 972);
  assert.equal(parsed.readonlyBoundary.staticOnly, true);
  assert.equal(parsed.readonlyBoundary.runtimeClaim, false);
  assert.deepEqual(parsed.verification, report().verification);

  const second = spawnSync(process.execPath, [scriptPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
    timeout: 30_000,
  });
  assert.equal(second.error, undefined);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stderr, '');
  assert.equal(second.stdout, first.stdout);
});
