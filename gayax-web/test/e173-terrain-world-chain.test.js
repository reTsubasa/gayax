import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BUILDING_EXPECTED,
  CONSTANT_ANCHORS,
  FUNCTION_ANCHORS,
  GRS_EXPECTED,
  IDENTITY_CALL_ANCHORS,
  INSTRUCTION_ANCHORS,
  INPUT_SPECS,
  READONLY_BOUNDARY,
  RETRACTIONS,
  ROUND,
  SCHEMA_VERSION,
  TARGET_CELL_EXPECTED,
  TARGET_RECORD,
  WINDOW_SPEC,
  EvidenceIntegrityError,
  assertPinnedInput,
  parseTobRecord,
  verifyE173TerrainWorldChain,
} from '../scripts/verify-e173-terrain-world-chain.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e173-terrain-world-chain.mjs',
);
const reportPath = path.join(
  repoRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-20-153-RR-06-RR-07-RR-02-E173-400GRS到499地形世界链静态复核.md',
);

let cachedReport;

function report() {
  cachedReport ??= verifyE173TerrainWorldChain();
  return cachedReport;
}

function fixtureById(id) {
  const found = report().fixtures.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

function functionById(id) {
  const found = report().binary.functions.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

function inputById(id) {
  const found = report().inputs.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

test('E173 身份、只读边界、输入与 255/255 checks、14/14 fixtures 固定', () => {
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
      date: '2026-12-20',
      index: 153,
      evidenceId: 'E173',
      routeKey: 'R153E173',
      primaryRoutes: ['RR-06', 'RR-07', 'RR-02'],
      status: 'static-cross-check-closed-runtime-open',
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
  assert.equal(current.verification.checkCount, 255);
  assert.equal(current.verification.passed, 255);
  assert.equal(current.verification.failed, 0);
  assert.equal(current.verification.fixtureCount, 14);
  assert.equal(current.verification.fixturePassed, 14);
  assert.ok(current.checks.every((entry) => entry.pass === true));
  assert.ok(current.fixtures.every((entry) => entry.pass === true));
  assert.equal(current.scope.ownership, 'independent-static-corroboration-does-not-overwrite-E172');
  assert.equal(INPUT_SPECS.length, 10);
  assert.equal(current.inputs.length, 10);
  assert.equal(inputById('clientBinary').observedSha256, INPUT_SPECS[0].sha256);
  assert.equal(inputById('zone400Grs').observedSha256, GRS_EXPECTED.sha256);
  assert.equal(inputById('height499').observedBytes, 18_034_434);
  assert.equal(inputById('z400MapTob').observedBytes, 6_528);
});

test('PE32、函数 span、常量、154B 窗口与修正后的 0x580bac 调用锚点', () => {
  const current = report();
  assert.equal(current.binary.bytes, 4_337_664);
  assert.equal(
    current.binary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(current.binary.pe.peOffset, '0x148');
  assert.equal(current.binary.pe.machine, '0x014c');
  assert.equal(current.binary.pe.optionalMagic, '0x010b');
  assert.equal(current.binary.pe.imageBase, '0x00400000');
  assert.equal(current.binary.pe.sizeOfImage, '0x004d2000');
  assert.equal(current.binary.pe.sections.length, 5);
  assert.equal(FUNCTION_ANCHORS.length, 11);
  assert.equal(CONSTANT_ANCHORS.length, 4);
  assert.equal(INSTRUCTION_ANCHORS.length, 34);
  assert.equal(IDENTITY_CALL_ANCHORS.length, 7);
  assert.equal(RETRACTIONS.length, 5);
  assert.equal(current.binary.functions.length, FUNCTION_ANCHORS.length);
  for (const anchor of FUNCTION_ANCHORS) {
    assert.equal(functionById(anchor.id).sha256, anchor.sha256);
    assert.equal(functionById(anchor.id).spanBytes, anchor.spanBytes);
  }
  assert.equal(
    functionById('FUN_0057fd30').sha256,
    'c10aa79dac2a28596fd0bc7293a786631d4d96de30943eebb89226e07ea97303',
  );
  assert.equal(functionById('FUN_0057fd30').va, '0x0057fd30');
  assert.equal(functionById('FUN_0057fd30').endExclusiveVa, '0x00580c8d');
  assert.equal(functionById('FUN_0057fd30').spanBytes, 3_933);
  assert.equal(
    functionById('FUN_005bae30').sha256,
    'b89111e12b7a596faa6ab8230aac4084c4252113a17aea8c13a7f26e185e81ca',
  );
  assert.equal(
    functionById('FUN_0057f820').sha256,
    'ca0c79485525bff2f5d32aa507aef189c492125363bbd6faacf1c75f94f41b2d',
  );
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'tileClientUnits').float32,
    156.25,
  );
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'heightBiasAndChunkSize').float32,
    10_000,
  );
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'textureInvGrid').float32,
    Math.fround(1 / 640),
  );
  assert.equal(
    current.binary.constants.find((entry) => entry.id === 'heightMeanInvCount').float32,
    Math.fround(1 / 4225),
  );
  assert.equal(WINDOW_SPEC.startVa, 0x00580b17);
  assert.equal(WINDOW_SPEC.endInclusiveVa, 0x00580bb0);
  assert.equal(WINDOW_SPEC.endExclusiveVa, 0x00580bb1);
  assert.equal(WINDOW_SPEC.spanBytes, 154);
  assert.equal(WINDOW_SPEC.callTargetVa, 0x005b7790);
  assert.equal(
    current.binary.window.sha256,
    '3be4753ff0d4e88b096a209adc78a29405a96c54a3e38ac5989c9cda38e55649',
  );
  assert.equal(current.binary.window.observedCallTargetVa, '0x005b7790');
  assert.equal(current.binary.window.endExclusiveVa, '0x00580bb1');
  assert.equal(current.binary.window.instructions.length, 34);
  assert.equal(
    current.binary.window.instructions.find((entry) => entry.va === '0x00580baa').bytesHex,
    '8bce',
  );
  assert.equal(
    current.binary.window.instructions.find((entry) => entry.va === '0x00580bac').bytesHex,
    'e8df6b0300',
  );
  assert.equal(current.binary.strings.ground, 'ground');
  assert.equal(
    current.binary.strings.lgTexturePath,
    '/textures/zone/map/lg%03d.dds',
  );
  assert.equal(
    current.binary.strings.lgDataPath,
    'Data/zone/map/lg%03d.dds',
  );
  assert.equal(current.binary.identityConstructionChain.calls.length, 7);
  assert.equal(
    current.binary.identityConstructionChain.staticScope,
    'constructor identity/unit-scale and finalize-window writes only; runtime rewrites open',
  );
});

test('400.grs 元数据、拼合字段、目标 chunk 与 seam fail-closed', () => {
  const current = report();
  assert.equal(current.grs400.bytes, 8_481_489);
  assert.equal(current.grs400.sha256, GRS_EXPECTED.sha256);
  assert.deepEqual(current.grs400.index, {
    directoryOffset: 75,
    dataLength: 8_456_090,
    dataOffset: 25_399,
    entryCount: 590,
    root: '/zone/400',
    rootHashHex: 'f1249ebba122098edc09a7a69667bec3',
    version: 0,
  });
  assert.deepEqual(current.grs400.kindCounts, {
    f: 5,
    g: 100,
    grass: 85,
    h: 100,
    lay: 100,
    t: 100,
    w: 100,
  });
  assert.deepEqual(current.grs400.composed.bounds, {
    height: 10,
    maxX: 1029,
    maxY: 1049,
    minX: 1020,
    minY: 1040,
    width: 10,
  });
  assert.deepEqual(current.grs400.composed.tiles, { height: 640, width: 640 });
  assert.deepEqual(current.grs400.composed.vertices, {
    height: 641,
    seamOverlaps: 11_619,
    width: 641,
  });
  assert.deepEqual(current.grs400.composed.fieldHashes, {
    heightRaw:
      'fa451bbcc2867a78653721771af736af31d8de071c8363030a1e67fdb2f6de41',
    layerRaw:
      '56a43ef88ddfcd0f56f7dd973312c0e73d62f59655c01d7b4e59aaa3be8b3fb6',
    tRaw:
      '7326e40b3628e64c2e67cda2436989a0d507ee8fc7066acbf1d3fab98fd071e2',
    wRaw:
      '138854bb6ba29cfd20b15d275ba6c0be01a7dd933b18d8b12a38f99e2cb22f79',
  });
  assert.deepEqual(current.grs400.targetChunks['/h10231042.raw'], {
    bytes: 8_450,
    sha256:
      '91aa21ff54d1c0575e93214d88120401bed5f8c58a6de7cad1e30156b4dcfe94',
  });
  assert.deepEqual(current.grs400.targetChunks['/w10231042.raw'], {
    bytes: 8_450,
    sha256:
      'b066d3cc3960735243e576c22de7a636b126c669b9998cc731007d4351e80a16',
  });
  assert.deepEqual(current.grs400.targetChunks['/t10231042.raw'], {
    bytes: 4_096,
    sha256:
      'ad7facb2586fc6e966c004d7d1d16b024f5805ff7cb47c7a85dabd8b48892ca7',
  });
  assert.deepEqual(current.grs400.targetChunks['/lay10231042.raw'], {
    bytes: 64,
    sha256:
      'f5a5fd42d16a20302798ef6ed309979b43003d2320d9f0e8ea9831a92759fb4b',
  });
  assert.deepEqual(current.grs400.fChunkNames, GRS_EXPECTED.fChunkNames);
  assert.equal(fixtureById('01-grs-seam-compose').pass, true);
  assert.equal(fixtureById('02-grs-seam-conflict-fail-closed').pass, true);
  assert.match(
    current.grs400.seamConflictFixture.error,
    /接缝不一致/,
  );
});

test('世界链、四角、错误轴序反例与 fused-499 的 109 点边界差异', () => {
  const current = report();
  assert.equal(current.worldChain.targetRecord.rawHex, TARGET_RECORD.rawHex);
  assert.equal(current.worldChain.targetRecord.recordIndex, 16);
  assert.equal(current.worldChain.targetRecord.recordOffset, 512);
  assert.deepEqual(current.worldChain.coordinateMapping.clientWorld, [
    239_113,
    421_260,
  ]);
  assert.deepEqual(current.worldChain.coordinateMapping.serverWorld, [
    11_955.65,
    21_063,
  ]);
  assert.deepEqual(current.worldChain.coordinateMapping.zone499Local, [
    11_955.65,
    8_063,
  ]);
  assert.deepEqual(current.worldChain.coordinateMapping.clientChunk, [1023, 1042]);
  assert.deepEqual(current.worldChain.coordinateMapping.composedCell, [250, 136]);
  assert.deepEqual(current.worldChain.coordinateMapping.serverCell, [1530, 1032]);
  assert.deepEqual(current.worldChain.coordinateMapping.patchTile, [23, 16]);
  assert.deepEqual(current.worldChain.coordinateMapping.patchCell, [58, 8]);
  assert.deepEqual(current.worldChain.coordinateMapping.worldGridMosaicOffset, [
    1280,
    896,
  ]);
  assert.deepEqual(current.worldChain.cellSample.corners, [
    10_708,
    10_728,
    10_720,
    10_744,
  ]);
  assert.deepEqual(current.worldChain.cellSample.clientChunkCorners, [
    10_708,
    10_728,
    10_720,
    10_744,
  ]);
  assert.deepEqual(current.worldChain.cellSample.serverCorners, [
    10_708,
    10_728,
    10_720,
    10_744,
  ]);
  assert.ok(
    Math.abs(current.worldChain.cellSample.clientRawHeight - 10_715.3147392) < 1e-8,
  );
  assert.ok(
    Math.abs(current.worldChain.cellSample.clientElevation - 715.3147392) < 1e-8,
  );
  assert.ok(
    Math.abs(current.worldChain.cellSample.worldElevation - 35.76573696) < 1e-10,
  );
  assert.equal(current.worldChain.cellSample.webHeight, 35.76573696000005);
  assert.equal(fixtureById('03-target-cell-three-sources').pass, true);
  assert.deepEqual(
    current.worldChain.negativeFixtures.rowMajorSwappedLocalCorners,
    [10_000, 10_000, 10_000, 10_000],
  );
  assert.deepEqual(
    current.worldChain.negativeFixtures.swappedComposedAxesCorners,
    [13_312, 13_300, 13_372, 13_362],
  );
  assert.notDeepEqual(
    current.worldChain.negativeFixtures.swappedComposedAxesCorners,
    TARGET_CELL_EXPECTED.corners,
  );
  assert.equal(fixtureById('04-coordinate-row-major-negative').pass, true);
  assert.equal(fixtureById('05-coordinate-axis-swap-negative').pass, true);

  assert.deepEqual(current.worldChain.fusedComparison, {
    diffMaxAbs: 200,
    diffMaxX: 632,
    diffMinAbs: 2,
    diffMinX: 514,
    diffRows: [640],
    diffSignedSum: -1_598,
    diffSumAbs: 7_542,
    different: 109,
    exact: 410_772,
    rowsExactThrough: 639,
    total: 410_881,
  });
  assert.equal(fixtureById('09-fused-boundary-109-classified').pass, true);
  assert.equal(current.worldChain.auxiliary.targetFChunkPresent, false);
  assert.deepEqual(current.worldChain.auxiliary.targetWCorners, [0, 0, 0, 0]);
  assert.equal(current.worldChain.auxiliary.globalW.samples, 410_881);
  assert.equal(current.worldChain.auxiliary.globalW.nonZero, 6_592);
  assert.equal(fixtureById('14-auxiliary-wf-raw').pass, true);
});

test('Zone499 patch (23,16) 与 server/client 4225/4225 全等，反序负例可区分', () => {
  const patch = report().worldChain.patch;
  assert.equal(patch.bytes, 12_578);
  assert.equal(patch.sha256, TARGET_CELL_EXPECTED.patchSha256);
  assert.deepEqual(patch.tile, [23, 16]);
  assert.deepEqual(patch.corners, [10_708, 10_728, 10_720, 10_744]);
  assert.equal(patch.targetFlag, 0);
  assert.equal(patch.sampleElevation, 35.76573695999987);
  assert.deepEqual(patch.serverParity, {
    exact: 4_225,
    maximumAbsoluteDifference: 0,
    total: 4_225,
  });
  assert.deepEqual(patch.clientChunkParity, {
    exact: 4_225,
    maximumAbsoluteDifference: 0,
    total: 4_225,
  });
  assert.deepEqual(patch.rowReversal, {
    exact: 83,
    maximumAbsoluteDifference: 674,
    total: 4_225,
  });
  assert.deepEqual(patch.columnReversal, {
    exact: 111,
    maximumAbsoluteDifference: 1_208,
    total: 4_225,
  });
  assert.equal(fixtureById('06-499-patch-4225-parity').pass, true);
  assert.equal(fixtureById('07-499-patch-row-reversal-negative').pass, true);
  assert.equal(fixtureById('08-499-patch-column-reversal-negative').pass, true);
  assert.equal(
    report().checks.find((entry) => entry.id === 'web.patch.outside-returns-null').pass,
    true,
  );
});

test('499:z400:16 建筑源高程 matrix/gap 与负例固定，不改写 E172 归属', () => {
  const current = report();
  const building = current.buildingChain;
  assert.equal(building.archive.layoutRecordCount, 163);
  assert.equal(building.archive.recordInstanceId, '499:z400:16');
  assert.equal(building.mesh.assetId, 'building-ge-tru-ston04');
  assert.equal(building.mesh.recommendedScale, 0.05);
  assert.equal(building.mesh.primitiveCount, 1);
  assert.equal(building.mesh.vertexCount, 46);
  assert.equal(building.mesh.triangleCount, 40);
  assert.deepEqual(building.matrixTranslation, [
    11_955.650390625,
    27.02229881286621,
    8_063,
  ]);
  assert.equal(building.placement.scale, 0.0735);
  assert.equal(building.placement.sourceScale, 1.47);
  assert.equal(building.placement.terrainAnchored, false);
  assert.equal(building.placement.elevationAuthoritative, true);
  assert.equal(building.geometryTerrainGap.worldYMin, 27.022315503021826);
  assert.equal(building.geometryTerrainGap.worldYMax, 159.68548309249036);
  assert.equal(building.geometryTerrainGap.terrainGapMin, -12.50667381548596);
  assert.equal(building.geometryTerrainGap.terrainGapMax, 129.11908851230245);
  assert.ok(
    Math.abs(
      building.sourceToTerrain.sourceElevationWorld
        - BUILDING_EXPECTED.sourceElevationWorld,
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      building.sourceToTerrain.terrainMinusSource
        - BUILDING_EXPECTED.terrainMinusSourceElevation,
    ) < 1e-12,
  );
  assert.equal(building.negatives.unitScale.effectiveScale, 0.05);
  assert.equal(
    building.negatives.unitScale.worldYMax,
    117.26936436663664,
  );
  assert.equal(
    building.negatives.terrainElevationReplacement.translationY,
    35.7657356262207,
  );
  assert.equal(
    building.rawPrecisionDifference.maxAbs,
    3.725290298461914e-9,
  );
  assert.equal(building.ownership, 'independent-corroboration-E172-owns-source-grounding');
  assert.equal(fixtureById('10-tob-raw-archive-parity').pass, true);
  assert.equal(fixtureById('11-building-source-elevation-matrix').pass, true);
  assert.equal(fixtureById('12-building-scale-negative').pass, true);
  assert.equal(fixtureById('13-building-terrain-elevation-negative').pass, true);
});

test('输入变异、短缓冲、越界 TOB 与未知输入均 fail-closed', () => {
  const clientBinaryPath = path.join(
    repoRoot,
    ...INPUT_SPECS.find((entry) => entry.id === 'clientBinary').logicalPath.split('/'),
  );
  const grsPath = path.join(
    repoRoot,
    ...INPUT_SPECS.find((entry) => entry.id === 'zone400Grs').logicalPath.split('/'),
  );
  const mutatedBinary = Buffer.from(fs.readFileSync(clientBinaryPath));
  mutatedBinary[0] ^= 0x01;
  assert.throws(
    () => assertPinnedInput('clientBinary', mutatedBinary),
    (error) => (
      error instanceof EvidenceIntegrityError
      && error.code === 'EVIDENCE_INPUT_MISMATCH'
      && error.details.expectedSha256 === INPUT_SPECS[0].sha256
    ),
  );
  const mutatedGrs = Buffer.from(fs.readFileSync(grsPath));
  mutatedGrs[mutatedGrs.length - 1] ^= 0x01;
  assert.throws(
    () => assertPinnedInput('zone400Grs', mutatedGrs),
    (error) => (
      error instanceof EvidenceIntegrityError
      && error.details.expectedSha256 === GRS_EXPECTED.sha256
    ),
  );
  assert.throws(
    () => assertPinnedInput('clientBinary', Buffer.alloc(0)),
    (error) => error.code === 'EVIDENCE_INPUT_MISMATCH',
  );
  assert.throws(
    () => assertPinnedInput('notAnInput', Buffer.alloc(1)),
    (error) => error.code === 'EVIDENCE_INPUT_MISMATCH',
  );
  assert.throws(
    () => parseTobRecord(Buffer.alloc(32), 1),
    RangeError,
  );
});

test('E173 CLI 输出稳定 JSON 并以 255/255 通过', () => {
  const execution = spawnSync(process.execPath, [scriptPath], {
    cwd: webRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  assert.equal(execution.status, 0, execution.stderr);
  const parsed = JSON.parse(execution.stdout);
  assert.equal(parsed.verification.status, 'PASS');
  assert.equal(parsed.verification.passed, 255);
  assert.equal(parsed.verification.failed, 0);
  assert.equal(parsed.readonlyBoundary.staticOnly, true);
  assert.equal(parsed.readonlyBoundary.runtimeClaim, false);
});

test('E173 Obsidian 报告存在并冻结关键结论/边界', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const markdown = fs.readFileSync(reportPath, 'utf8');
  for (const required of [
    'E173',
    'R153E173',
    'staticOnly=true',
    'runtimeClaim=false',
    '0x580bac',
    '0x005b7790',
    '0x580b17..0x580bb0',
    '410,772/410,881',
    '109',
    '514..632',
    '4225/4225',
    '499:z400:16',
    '-12.5066738',
    '129.1190885',
    'E172',
    '255/255',
    '14/14',
  ]) {
    assert.ok(markdown.includes(required), required);
  }
});
