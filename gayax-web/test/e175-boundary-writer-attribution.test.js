import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  BOUNDARY_EXPECTED,
  FUSE_EXPECTED,
  INPUT_SPECS,
  READONLY_BOUNDARY,
  ROUND,
  SCHEMA_VERSION,
  EvidenceIntegrityError,
  assertPinnedInput,
  verifyE175BoundaryWriterAttribution,
} from '../scripts/verify-e175-boundary-writer-attribution.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e175-boundary-writer-attribution.mjs',
);
const reportPath = path.join(
  repoRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-20-154-RR-06-RR-07-RR-02-E175-Zone499边界覆盖写者与410源分歧归属.md',
);

let cachedReport;

function report() {
  cachedReport ??= verifyE175BoundaryWriterAttribution();
  return cachedReport;
}

function fixtureById(id) {
  const found = report().fixtures.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

function checkById(id) {
  const found = report().checks.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

test('E175 身份、只读边界、I/O 与 41/41 checks、9/9 fixtures 固定', () => {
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
      index: 154,
      evidenceId: 'E175',
      routeKey: 'R154E175',
      primaryRoutes: ['RR-06', 'RR-07', 'RR-02'],
      status: 'static-boundary-attribution-closed-provenance-open',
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
  assert.equal(current.verification.checkCount, 41);
  assert.equal(current.verification.passed, 41);
  assert.equal(current.verification.failed, 0);
  assert.equal(current.verification.fixtureCount, 9);
  assert.equal(current.verification.fixturePassed, 9);
  assert.ok(current.checks.every((entry) => entry.pass === true));
  assert.ok(current.fixtures.every((entry) => entry.pass === true));
  assert.equal(INPUT_SPECS.length, 36);
  assert.equal(current.inputs.length, 36);
  assert.equal(
    current.inputs.find((entry) => entry.id === 'height410').observedSha256,
    '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1',
  );
  assert.equal(
    current.inputs.find((entry) => entry.id === 'zone410Grs').observedSha256,
    '0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523',
  );
  assert.equal(current.scope.ownership, 'independent-static-attribution-E173-remains-parent-chain');
  assert.equal(BOUNDARY_EXPECTED.targetHeightRawRow, 1280);
  assert.equal(BOUNDARY_EXPECTED.targetHeightDecodedRow, 1536);
});

test('归档 fuse 脚本只调用 fusespawn；fusezone 才直接调用 height/tinfo', () => {
  const current = report();
  const provenance = current.provenance;
  assert.equal(provenance.fuseScript.executable, './fusespawn');
  assert.deepEqual(provenance.fuseScript.zones, FUSE_EXPECTED.commandZones);
  assert.equal(provenance.fuseScript.targetZoneId, 499);
  assert.equal(provenance.fuseScript.redirect, true);
  assert.equal(provenance.fuse499Output.header, 'nr_zones=11, target_zoneid=499');
  assert.deepEqual(provenance.fuse499Output.zones, FUSE_EXPECTED.commandZones);
  assert.equal(provenance.fuse499Output.targetZoneMarkerCount, 0);
  assert.equal(provenance.fuse499Output.offsetMarkerCount, 0);
  assert.equal(provenance.fuse499Output.spawnGroupMarkerCount, 13_185);
  assert.equal(provenance.fuse499Output.npcSpawnMarkerCount, 48_105);
  assert.equal(provenance.fuse499Output.lineCount, 21_575);
  assert.deepEqual(
    provenance.fusezone.mainDirectCalls.map((entry) => entry.targetName),
    ['init_db', 'fuse_heightmap', 'fuse_tinfo'],
  );
  assert.deepEqual(
    provenance.fusespawn.mainDirectCalls.map((entry) => entry.targetName),
    ['init_db', 'fuse_rail', 'fuse_spawn'],
  );
  assert.deepEqual(provenance.fusespawn.mainCallsHeightmap, []);
  assert.deepEqual(provenance.fusespawn.mainCallsTinfo, []);
  assert.match(provenance.interpretation.residual, /fuse499\.out/);
  assert.equal(fixtureById('07-fusespawn-main-excludes-height-tinfo').pass, true);
});

test('ELF 符号、5.0/1.5625 常量与 fusezone 全文件零差异复算', () => {
  const current = report();
  const height = current.fuseContract.constants.height;
  const tinfo = current.fuseContract.constants.tinfo;
  assert.equal(height.fiveVa, '0x0805a8c8');
  assert.equal(height.fiveBytesHex, '0000000000001440');
  assert.equal(height.fiveValue, 5);
  assert.equal(height.tileInstructionVa, '0x0804afa2');
  assert.equal(height.tileInstructionHex, 'c785bcfaffff0000c83f');
  assert.equal(height.tileFloat, 1.5625);
  assert.equal(height.fiveReferenceCount, 8);
  assert.equal(tinfo.fiveVa, '0x0805a930');
  assert.equal(tinfo.fiveBytesHex, '0000000000001440');
  assert.equal(tinfo.fiveValue, 5);
  assert.equal(tinfo.tileInstructionVa, '0x0804b6f6');
  assert.equal(tinfo.tileInstructionHex, 'c785bcfaffff0000c83f');
  assert.equal(tinfo.tileFloat, 1.5625);
  assert.equal(tinfo.fiveReferenceCount, 8);
  assert.equal(current.fuseContract.reconstruction.height.bytes, 18_034_434);
  assert.equal(
    current.fuseContract.reconstruction.height.sha256,
    '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e',
  );
  assert.equal(current.fuseContract.reconstruction.height.zeroDiff, true);
  assert.equal(current.fuseContract.reconstruction.tinfo.bytes, 9_011_200);
  assert.equal(
    current.fuseContract.reconstruction.tinfo.sha256,
    'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887',
  );
  assert.equal(current.fuseContract.reconstruction.tinfo.zeroDiff, true);
  assert.equal(fixtureById('03-fusezone-height-byte-exact').pass, true);
  assert.equal(fixtureById('04-fusezone-tinfo-byte-exact').pass, true);
});

test('Zone499 row1280 中心段最后写者为 410；交换源顺序可暴露 109 点', () => {
  const writer = report().lastWriter;
  assert.equal(writer.heightRawRow, 1280);
  assert.equal(writer.heightDecodedRow, 1536);
  assert.equal(writer.internalBufferRow, 1536);
  assert.deepEqual(writer.heightCentralRangeInclusive, [1280, 1920]);
  assert.deepEqual(
    writer.heightWriters.map((entry) => ({
      zoneId: entry.zoneId,
      order: entry.order,
      sourceRow: entry.sourceRow,
      intersectionRange: entry.intersectionRange,
    })),
    [
      { zoneId: 400, order: 0, sourceRow: 0, intersectionRange: [1280, 1921] },
      { zoneId: 403, order: 3, sourceRow: 384, intersectionRange: [1280, 1281] },
      { zoneId: 407, order: 7, sourceRow: 320, intersectionRange: [1920, 1921] },
      { zoneId: 410, order: 10, sourceRow: 640, intersectionRange: [1280, 1921] },
    ],
  );
  assert.deepEqual(writer.heightDistinctLastWriters, [410]);
  assert.deepEqual(writer.sourceOrderSwapNegative, {
    different: 109,
    exact: 532,
    firstDiffX: 514,
    fullByteDifferent: 140,
    lastDiffX: 632,
  });
  assert.equal(fixtureById('01-source-order-swap-exposes-109').pass, true);
  assert.equal(checkById('writer.height-all-central-columns-last410').pass, true);
});

test('109 点差异统计、字节归属与四组差异集合完全一致', () => {
  const current = report();
  const compare = current.fusedZone400Comparison;
  assert.equal(compare.total, 410_881);
  assert.equal(compare.exact, 410_772);
  assert.equal(compare.different, 109);
  assert.equal(compare.rowsExactThrough, 639);
  assert.deepEqual(compare.diffRows, [640]);
  assert.equal(compare.diffMinX, 514);
  assert.equal(compare.diffMaxX, 632);
  assert.equal(compare.diffSumAbs, 7542);
  assert.equal(compare.diffSignedSum, -1598);
  assert.equal(compare.diffMinAbs, 2);
  assert.equal(compare.diffMaxAbs, 200);
  assert.deepEqual(compare.equalInsideSpan, [
    582, 583, 584, 585, 586, 587, 588, 589, 590, 591,
  ]);
  assert.equal(compare.diffColumns.length, 109);
  assert.equal(current.boundaryParity.targetHeightRawVs410Raw.exact, 641);
  assert.equal(current.boundaryParity.targetHeightRawVs410Raw.different, 0);
  assert.equal(current.boundaryParity.targetHeightRawVs400Raw.exact, 532);
  assert.equal(current.boundaryParity.targetHeightRawVs400Raw.different, 109);
  assert.equal(current.boundaryParity.source410Vs400.exact, 532);
  assert.equal(current.boundaryParity.source410Vs400.different, 109);
  assert.deepEqual(current.boundaryParity.rawByteOffsets, {
    height400: [1028, 1265],
    height410: [821_508, 821_745],
    height499: [8_198_148, 8_198_385],
  });
  assert.deepEqual(current.boundaryParity.rowCoordinates, {
    absoluteWorldXRange: [14_015.625, 14_937.5],
    absoluteWorldY: 25_000,
    clientXRange: [280_312.5, 298_750],
    clientY: 500_000,
    decodedRow: 1536,
    globalXRangeInclusive: [1794, 1912],
    gridY: 1536,
    rawRow: 1280,
    zone499LocalY: 12_000,
  });
  assert.equal(fixtureById('05-109-points-existing-source-disagreement').pass, true);
});

test('410.grs 与 400.grs 共享边严格一致；服务端 410 北边错开 109 点', () => {
  const grs = report().clientGrs;
  assert.equal(grs.zone410.root, '/zone/410');
  assert.equal(grs.zone410.rootHash, '8ed663c1c551209a9d459df21a0bb4c7');
  assert.equal(grs.zone410.entryCount, 497);
  assert.deepEqual(grs.zone410.counts, {
    g: 100,
    grass: 97,
    h: 100,
    lay: 100,
    t: 100,
  });
  assert.deepEqual(grs.zone410.bounds, {
    height: 10,
    maxX: 1029,
    maxY: 1059,
    minX: 1020,
    minY: 1050,
    width: 10,
  });
  assert.equal(grs.sharedEdgeParity.client400SouthVsClient410North.exact, 641);
  assert.equal(grs.sharedEdgeParity.client410NorthVsRaw400South.exact, 641);
  assert.equal(grs.sharedEdgeParity.client410SouthVsRaw410South.exact, 641);
  assert.equal(grs.northEdgeDisagreement.exact, 532);
  assert.equal(grs.northEdgeDisagreement.different, 109);
  assert.equal(grs.northEdgeDisagreement.leftGreater, 48);
  assert.equal(grs.northEdgeDisagreement.leftLess, 61);
  assert.equal(grs.northEdgeDisagreement.sumAbs, 7542);
  assert.equal(grs.northEdgeDisagreement.maxAbs, 200);
  assert.deepEqual(grs.fullClient410VsServer410, {
    different: 6187,
    exact: 404_694,
    maxAbs: 390,
    maxSigned: 390,
    meanAbs: 1.7979999075158015,
    minSigned: -134,
    serverGreater: 5722,
    serverLess: 465,
    sumAbs: 738_764,
    total: 410_881,
  });
  assert.equal(grs.wrongRowOrientationNegative.exact, 0);
  assert.equal(grs.wrongRowOrientationNegative.maxAbs, 8740);
  assert.equal(fixtureById('02-row-orientation-mistake-fails-closed').pass, true);
  assert.equal(fixtureById('06-client-grs-shared-edge-consistent').pass, true);
});

test('tinfo 640 格边界与 height 顶点覆盖规则分离且字节取值一致', () => {
  const tinfo = report().tinfoOwnership;
  assert.deepEqual(tinfo.rawRow1279.writers, [
    {
      intersectionRange: [1280, 1920],
      intersectsCentral: true,
      order: 10,
      sourceRow: 639,
      sourceXRange: [1280, 1920],
      zoneId: 410,
    },
  ]);
  assert.equal(tinfo.rawRow1279.internalBufferRow, 1536);
  assert.equal(tinfo.rawRow1279.decodedRow, 1536);
  assert.equal(tinfo.rawRow1279.sourceDecodedRow, 0);
  assert.equal(tinfo.rawRow1279.centralSource, 'tinfo410.raw row 639');
  assert.deepEqual(tinfo.rawRow1279.parity, {
    different: 0,
    equal: 640,
    length: 640,
  });
  assert.deepEqual(tinfo.rawRow1280.writers, [
    {
      intersectionRange: [1280, 1920],
      intersectsCentral: true,
      order: 0,
      sourceRow: 0,
      sourceXRange: [1280, 1920],
      zoneId: 400,
    },
  ]);
  assert.equal(tinfo.rawRow1280.internalBufferRow, 1535);
  assert.equal(tinfo.rawRow1280.decodedRow, 1535);
  assert.equal(tinfo.rawRow1280.sourceDecodedRow, 639);
  assert.equal(tinfo.rawRow1280.centralSource, 'tinfo400.raw row 0');
  assert.deepEqual(tinfo.rawRow1280.parity, {
    different: 0,
    equal: 640,
    length: 640,
  });
  assert.match(tinfo.interpretation, /640x640/);
  assert.equal(fixtureById('08-tinfo-disjoint-cell-row-boundary').pass, true);
});

test('边界 patch (28,24)/(29,24) 接缝 65/65 且与 height499 4225/4225', () => {
  const patch = report().patchSeams;
  assert.equal(patch.patch2316.sha256, BOUNDARY_EXPECTED.patch2316Sha256);
  assert.equal(patch.patch2824.sha256, BOUNDARY_EXPECTED.patch2824Sha256);
  assert.equal(patch.patch2924.sha256, BOUNDARY_EXPECTED.patch2924Sha256);
  assert.equal(patch.vertical28Matches65, 65);
  assert.equal(patch.vertical29Matches65, 65);
  assert.equal(patch.horizontal2829Matches65, 65);
  assert.equal(patch.patch2824Height499Parity, 4225);
  assert.equal(patch.patch2924Height499Parity, 4225);
  assert.equal(fixtureById('09-boundary-patch-seams-clean').pass, true);
});

test('输入篡改、缺失规格与覆盖输入均 fail-closed', () => {
  const height410Path = path.join(
    repoRoot,
    'gayax-web',
    'imports',
    'gayax-server',
    'zoned',
    'height410.raw',
  );
  const mutated = Buffer.from(fs.readFileSync(height410Path));
  mutated[0] ^= 0x01;
  assert.throws(
    () => assertPinnedInput('height410', mutated),
    (error) => (
      error instanceof EvidenceIntegrityError
      && error.code === 'EVIDENCE_INPUT_MISMATCH'
      && error.details.expectedSha256 === INPUT_SPECS.find(
        (entry) => entry.id === 'height410',
      ).sha256
    ),
  );
  assert.throws(
    () => verifyE175BoundaryWriterAttribution({
      inputBuffers: { height410: mutated },
    }),
    EvidenceIntegrityError,
  );
  assert.throws(
    () => assertPinnedInput('height410', Buffer.alloc(0)),
    EvidenceIntegrityError,
  );
  assert.throws(
    () => assertPinnedInput('notAnInput', Buffer.alloc(1)),
    (error) => (
      error instanceof EvidenceIntegrityError
      && error.code === 'EVIDENCE_INPUT_MISMATCH'
    ),
  );
});

test('E175 CLI 输出稳定 JSON 并以 41/41 通过', () => {
  const first = spawnSync(process.execPath, [scriptPath], {
    cwd: webRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  assert.equal(first.status, 0, first.stderr);
  const second = spawnSync(process.execPath, [scriptPath], {
    cwd: webRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  assert.equal(second.status, 0, second.stderr);
  assert.equal(first.stdout, second.stdout);
  const parsed = JSON.parse(first.stdout);
  assert.equal(parsed.verification.status, 'PASS');
  assert.equal(parsed.verification.passed, 41);
  assert.equal(parsed.verification.failed, 0);
  assert.equal(parsed.readonlyBoundary.staticOnly, true);
  assert.equal(parsed.readonlyBoundary.runtimeClaim, false);
});

test('E175 Obsidian 报告存在并冻结关键结论/边界/残余', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const markdown = fs.readFileSync(reportPath, 'utf8');
  for (const required of [
    'E175',
    'R154E175',
    'staticOnly=true',
    'runtimeClaim=false',
    '410,772/410,881',
    '109',
    '514..632',
    '582..591',
    '8,198,148',
    'fusespawn',
    'fusezone',
    '41/41',
    '9/9',
    'E175-R01',
    'E175-R02',
    'E175-R03',
  ]) {
    assert.ok(markdown.includes(required), required);
  }
});
