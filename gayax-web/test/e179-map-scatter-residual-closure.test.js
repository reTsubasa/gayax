import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_BINARY_PIN,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E179Error,
  INPUT_PINS,
  JSON_OUTPUT_NAMES,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  TARGET_MODEL_PINS,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  inspectOutputDirectory,
  lineCount,
  parsePe32,
  parseSpecialsText,
  parseTobBuffer,
  rawLineCount,
  rejectUnsafeOutputShape,
  resolveTobTransformScale,
  verifyArtifactInvariants,
  verifyClientBinary,
  verifyExpectedOutputs,
  verifyPinnedFiles,
} from '../scripts/verify-e179-map-scatter-residual-closure.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e179-map-scatter-residual-closure.mjs',
);
const reportPath = path.join(repoRoot, REPORT_RELATIVE_PATH);

const expectedOutputNames = [...OUTPUT_NAMES];
const nonManifestNames = expectedOutputNames.filter(
  (name) => name !== 'manifest.json',
);

let temporaryRoot;
let baselineDirectory;
let secondDirectory;
let firstWrite;
let secondWrite;
let verifyResult;
let noArgsResult;
let baselineHashes;
let artifacts;
let builtArtifacts;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E179_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 32 * 1024 * 1024,
  });
}

function hashDirectory(directory) {
  return Object.fromEntries(
    expectedOutputNames.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(directory, name))),
    ]),
  );
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
}

function copyBaseline(label) {
  const target = path.join(temporaryRoot, label);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function parseStdout(result) {
  return JSON.parse(result.stdout);
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function assertInvariantFailure(mutator, expectedId) {
  const documents = structuredClone(builtArtifacts.contentDocuments);
  const inputs = {
    evidence: documents['evidence.json'],
    instanceMatrix: documents['instance-matrix.json'],
    scatterResourceContract: documents['scatter-resource-contract.json'],
    joinSpecialsContract: documents['join-specials-contract.json'],
    implementationContract: documents['implementation-contract.json'],
  };
  mutator(inputs);
  assert.throws(
    () => verifyArtifactInvariants(inputs),
    (error) => {
      assert.ok(error instanceof E179Error);
      assert.equal(error.code, 'artifact-invariant-failed');
      assert.match(error.message, new RegExp(`"id":"${expectedId}"`, 'u'));
      return true;
    },
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e179-test-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  secondDirectory = path.join(temporaryRoot, 'second');
  firstWrite = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstWrite.status,
    0,
    `first write failed\nstdout=${firstWrite.stdout}\nstderr=${firstWrite.stderr}`,
  );
  assert.equal(firstWrite.stderr, '');
  secondWrite = runVerifier(['--write'], secondDirectory);
  assert.equal(
    secondWrite.status,
    0,
    `second write failed\nstdout=${secondWrite.stdout}\nstderr=${secondWrite.stderr}`,
  );
  assert.equal(secondWrite.stderr, '');
  verifyResult = runVerifier(['--verify'], baselineDirectory);
  assert.equal(
    verifyResult.status,
    0,
    `verify failed\nstdout=${verifyResult.stdout}\nstderr=${verifyResult.stderr}`,
  );
  assert.equal(verifyResult.stderr, '');
  noArgsResult = runVerifier([], baselineDirectory);
  assert.equal(
    noArgsResult.status,
    0,
    `no-args readback failed\nstdout=${noArgsResult.stdout}\nstderr=${noArgsResult.stderr}`,
  );
  assert.equal(noArgsResult.stderr, '');
  baselineHashes = hashDirectory(baselineDirectory);
  artifacts = Object.fromEntries(
    JSON_OUTPUT_NAMES.map((name) => [name, readJson(name)]),
  );
  builtArtifacts = buildArtifacts();
});

after(() => {
  if (!temporaryRoot || !fs.existsSync(temporaryRoot)) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedParent = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedParent
    || !path.basename(resolvedRoot).startsWith('gayax-e179-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
});

test('双次 --write 字节一致且输出为自排除 manifest 的六文件 exact-set', () => {
  assert.equal(firstWrite.stdout, secondWrite.stdout);
  assert.deepEqual(baselineHashes, hashDirectory(secondDirectory));
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...expectedOutputNames].sort(),
  );

  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.evidenceId, 'E179');
  assert.deepEqual(manifest.parentEvidenceIds, ['E142', 'E135', 'E88', 'E177']);
  assert.equal(manifest.round, 163);
  assert.equal(manifest.issue, 174);
  assert.equal(manifest.generatedAt, '2026-12-20T00:00:00.000Z');
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(manifest.contentFiles, [...CONTENT_OUTPUT_NAMES]);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...nonManifestNames].sort(),
  );
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  assert.equal(manifest.report.path, REPORT_RELATIVE_PATH);
  assert.equal(manifest.report.outputSetMember, false);

  const manifestText = fs.readFileSync(
    path.join(baselineDirectory, 'manifest.json'),
    'utf8',
  );
  assert.equal(manifestText.includes(baselineHashes['manifest.json']), false);

  for (const name of nonManifestNames) {
    const content = fs.readFileSync(path.join(baselineDirectory, name));
    const manifestEntry = manifest.files[name];
    assert.equal(manifestEntry.kind, 'content-json');
    assert.equal(manifestEntry.bytes, content.length);
    assert.equal(manifestEntry.sha256, baselineHashes[name]);
    assert.equal(manifestEntry.lines, lineCount(content.toString('utf8')));
    assert.equal(artifacts[name].schema, OUTPUT_SCHEMAS[name]);
    assert.equal(artifacts[name].schemaVersion, 1);
    assert.equal(artifacts[name].evidenceId, ROUND.evidenceId);
    assert.deepEqual(artifacts[name].parentEvidenceIds, [...ROUND.parentEvidenceIds]);
    assert.equal(artifacts[name].round, ROUND.round);
    assert.equal(artifacts[name].issue, ROUND.issue);
    assert.equal(artifacts[name].date, ROUND.date);
    assert.equal(artifacts[name].routeKey, ROUND.routeKey);
    assert.equal(artifacts[name].status, ROUND.status);
    assert.equal(artifacts[name].generatedAt, '2026-12-20T00:00:00.000Z');
    assert.equal(
      content.toString('utf8').includes(baselineHashes['manifest.json']),
      false,
    );
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name)).equals(
        builtArtifacts.expectedBuffers[name],
      ),
      true,
    );
  }
});

test('--verify 与无参回读均为 95/95 断言、6/6 exact readback', () => {
  const writeReport = parseStdout(firstWrite);
  const verifyReport = parseStdout(verifyResult);
  const noArgsReport = parseStdout(noArgsResult);
  assert.equal(writeReport.mode, 'write');
  assert.equal(verifyReport.mode, 'readback');
  assert.equal(noArgsReport.mode, 'readback');
  assert.equal(verifyResult.stdout, noArgsResult.stdout);
  assert.deepEqual(verifyReport.assertions, {
    total: 95,
    passed: 95,
    failed: 0,
    uniqueIds: 95,
  });
  assert.deepEqual(verifyReport.totals, {
    combinedMatrixRows: 72,
    targetModels: 15,
    presentExportModels: 9,
    missingExportModels: 6,
    presentExportRows: 50,
    missingExportRows: 14,
    failedJoinRows: 2,
    missingJoinEdges: 3,
    residualCount: 7,
    runtimeOpenCount: 7,
    runtimeClosedCount: 0,
    implementationRequirements: 8,
  });
  for (const report of [writeReport, verifyReport, noArgsReport]) {
    assert.equal(report.evidenceId, 'E179');
    assert.deepEqual(report.parentEvidenceIds, ['E142', 'E135', 'E88', 'E177']);
    assert.equal(report.round, 163);
    assert.equal(report.issue, 174);
    assert.equal(report.readback.checked, 6);
    assert.equal(report.readback.matched, 6);
    assert.equal(report.readback.manifestSelfExcluded, true);
    assert.equal(report.manifest.sha256, baselineHashes['manifest.json']);
    assert.equal(report.report.path, REPORT_RELATIVE_PATH);
    assert.equal(report.report.outputSetMember, false);
    assert.deepEqual(
      Object.keys(report.files).sort(),
      [...expectedOutputNames].sort(),
    );
    for (const name of expectedOutputNames) {
      assert.equal(report.files[name].sha256, baselineHashes[name]);
      assert.equal(
        report.files[name].path,
        `${OUTPUT_LOGICAL_ROOT}/${name}`,
      );
    }
  }
  assert.equal(
    verifyReport.readback.entries.every(
      (entry) => entry.matched && entry.bytes > 0,
    ),
    true,
  );

  const shape = inspectOutputDirectory(baselineDirectory);
  assert.equal(shape.exists, true);
  assert.equal(shape.directoryError, null);
  assert.deepEqual(shape.entries, [...expectedOutputNames].sort());
  assert.deepEqual(shape.unexpectedEntries, []);
  assert.deepEqual(shape.expectedNonRegularEntries, []);
  assert.deepEqual(shape.missingExpectedEntries, []);
  assert.deepEqual(
    verifyExpectedOutputs(
      baselineDirectory,
      builtArtifacts.expectedTexts,
      builtArtifacts.expectedBuffers,
    ),
    {
      checked: 6,
      matched: 6,
      entries: expectedOutputNames.map((name) => ({
        name,
        bytes: fs.statSync(path.join(baselineDirectory, name)).size,
        sha256: baselineHashes[name],
        matched: true,
      })),
    },
  );
});

test('固定身份、58 项输入 pin、PE32 与只读边界均可独立复验', () => {
  assert.equal(ROUND.evidenceId, 'E179');
  assert.equal(ROUND.round, 163);
  assert.equal(ROUND.issue, 174);
  assert.deepEqual(ROUND.routeIds, ['RR-07-U06', 'RR-07-U03', 'RR-06-U06']);
  assert.equal(DEFAULT_OUTPUT_DIRECTORY.endsWith(
    path.join('gayax-web', 'output', 'reverse-e179-map-scatter-residual-closure'),
  ), true);
  assert.equal(INPUT_PINS.length, 58);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 58);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 58);
  assert.equal(INPUT_PINS.every((pin) => pin.bytes > 0 && pin.sha256.length === 64), true);
  assert.equal(verifyPinnedFiles(INPUT_PINS).every((pin) => pin.matched), true);
  assert.throws(
    () => verifyPinnedFiles([{ ...INPUT_PINS[0], bytes: INPUT_PINS[0].bytes + 1 }]),
    (error) => error instanceof E179Error && error.code === 'input-pin-mismatch',
  );

  const client = verifyClientBinary();
  assert.equal(client.bytes, CLIENT_BINARY_PIN.bytes);
  assert.equal(client.sha256, CLIENT_BINARY_PIN.sha256);
  const parsed = parsePe32(client.buffer);
  assert.equal(parsed.machine, 0x14c);
  assert.equal(parsed.sectionCount, 5);
  assert.deepEqual(
    parsed.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  assert.deepEqual(
    resolveTobTransformScale(0),
    1,
  );
  assert.equal(resolveTobTransformScale(-0.325), 0.325);
  assert.equal(resolveTobTransformScale(Number.NaN), 1);
  assert.equal(resolveTobTransformScale(Number.POSITIVE_INFINITY), 1);

  for (const [key, value] of Object.entries(READONLY_BOUNDARY)) {
    const expectedTrue = ['verifierStaticOnly', 'originalArchivesReadOnly'].includes(key);
    assert.equal(value, expectedTrue, key);
  }
  const rawTob = fs.readFileSync(
    path.join(repoRoot, 'gayax-web/imports/gayax-client/map/tob/z100.tob'),
  );
  const records = parseTobBuffer(rawTob);
  assert.equal(records.length, 20);
  assert.deepEqual(
    records.slice(7, 15).map((record) => [record.recordIndex, record.type, record.id]),
    [
      [7, 4, 107],
      [8, 4, 106],
      [9, 4, 105],
      [10, 4, 104],
      [11, 4, 103],
      [12, 4, 102],
      [13, 4, 101],
      [14, 4, 100],
    ],
  );
});

test('72 行矩阵冻结 8 条现代空槽、64 条 active-interior 与 z321 极值', () => {
  const matrix = artifacts['instance-matrix.json'];
  assert.equal(matrix.rows.length, 72);
  assert.deepEqual(
    matrix.rows.map((row) => row.rowIndex),
    Array.from({ length: 72 }, (_, index) => index),
  );
  const modern = matrix.rows.filter((row) => row.group === 'modern-unresolved');
  const nonModern = matrix.rows.filter((row) => row.group === 'non-modern-source');
  assert.equal(modern.length, 8);
  assert.equal(nonModern.length, 64);
  assert.deepEqual(
    modern.map((row) => [row.recordIndex, row.id, row.raw.boundExtent]),
    [
      [7, 107, -1],
      [8, 106, -1],
      [9, 105, -1],
      [10, 104, -1],
      [11, 103, -1],
      [12, 102, -1],
      [13, 101, -1],
      [14, 100, 22410.8046875],
    ],
  );
  assert.equal(modern.every((row) =>
    row.modernZoneId === 199
    && row.sourceZoneId === 100
    && row.flags === 0
    && row.raw.transformA === 0
    && row.raw.transformB === 1
    && row.raw.elevation === 0
    && Number.isFinite(row.modernLocal.x)
    && Number.isFinite(row.modernLocal.y)
    && row.modernLocal.inModernBounds === true), true);
  assert.deepEqual(matrix.modernScatterContext.mappedZ100Type4Controls, [
    { recordIndex: 3, id: 50, assetId: 'special-ge-flag' },
    { recordIndex: 5, id: 50, assetId: 'special-ge-flag' },
    { recordIndex: 6, id: 15, assetId: 'special-ge-mountain01' },
    { recordIndex: 19, id: 99, assetId: 'special-fes-castle' },
  ]);
  assert.deepEqual(matrix.modernScatterContext.totals, {
    rawRecordCount: 6136,
    mappedRecordCount: 6126,
    unresolvedRecordCount: 8,
    outOfBoundsRecordCount: 2,
    rawType4Count: 1083,
    mappedType4Count: 1075,
    unresolvedType4Count: 8,
    outOfBoundsType4Count: 0,
  });
  assert.equal(nonModern.every((row) =>
    row.type === 4
    && row.modernScatterMember === false
    && row.modernZoneId === null
    && row.modernLocal === null), true);
  assert.deepEqual(
    matrix.zoneCensus.map((zone) => [
      zone.sourceZoneId,
      zone.hostZoneId,
      zone.originalRuntimeResolverId,
      zone.currentWebResolverId,
      zone.recordCount,
    ]),
    [
      [120, 199, 100, 120, 17],
      [121, 199, 101, 121, 24],
      [221, 299, 203, 221, 13],
      [321, 399, 303, 321, 10],
    ],
  );
  assert.deepEqual(
    Object.fromEntries(
      matrix.zoneCensus.map((zone) => [zone.sourceZoneId, zone.flags]),
    ),
    {
      120: { 0: 17 },
      121: { 0: 1, 32770: 13, 32771: 10 },
      221: { 0: 12, 32769: 1 },
      321: { 0: 8, 2: 2 },
    },
  );
  assert.equal(
    matrix.zoneCensus.every((zone) =>
      zone.classification === 'active-interior'
      && zone.independentPlayable === true
      && zone.divergenceKind === 'active-only-selects-active-candidate'),
    true,
  );

  const outlier = matrix.rows.find((row) => row.sourceBoundsOutlier);
  assert.equal(outlier.sourceZoneId, 321);
  assert.equal(outlier.recordIndex, 0);
  assert.equal(outlier.id, 69);
  assert.deepEqual(outlier.raw, {
    clientWorldX: -5066319872,
    clientWorldY: 4480509952,
    elevation: -2032.0999755859375,
    transformA: 0,
    transformB: 0.32499998807907104,
    boundExtent: 1145.676513671875,
  });
  assert.equal(outlier.rawHex, '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44');
  assert.equal(outlier.inSourceBounds, false);
  assert.equal(outlier.modernLocal, null);
  assert.equal(outlier.placementPolicy, 'raw-preserved-no-generated-landing-point');
  assert.deepEqual(
    matrix.targetCensus.map((target) => [
      target.id,
      target.webExportPresent,
      target.recordCount,
    ]),
    TARGET_MODEL_PINS.map((target) => [
      target.id,
      target.webExportPresent,
      target.recordCount,
    ]),
  );
});

test('specials 原版归档完整，9/6 模型与 50/14 记录缺口语义分离', () => {
  const scatter = artifacts['scatter-resource-contract.json'];
  assert.equal(scatter.specialsTable.physicalLineCount, 101);
  assert.equal(scatter.specialsTable.dataRowCount, 100);
  assert.equal(scatter.specialsTable.endsWithNewline, false);
  assert.equal(scatter.specialsTable.lineEnding, 'CRLF');
  assert.deepEqual(scatter.specialsTable.terminator, { line: 101, text: '#' });
  assert.deepEqual(scatter.specialsTable.animationFlagCounts, {
    ani: 8,
    noani: 92,
  });
  assert.equal(scatter.specialsTable.exactLangTokenCount, 22);
  assert.deepEqual(scatter.specialsTable.nonMatchingFourthTokenRows, [
    { id: 49, token: 'lnag' },
  ]);
  assert.equal(scatter.specialsTable.missingFourthTokenCount, 77);
  assert.equal(scatter.specialsTable.targetMissingFourthTokenCount, 15);
  assert.equal(scatter.specialsTable.exactCaseMatchCount, 94);
  assert.equal(scatter.specialsTable.caseInsensitiveMatchCount, 100);
  assert.deepEqual(scatter.specialsTable.caseOnlyMismatchIds, [
    0,
    1,
    2,
    3,
    50,
    85,
  ]);
  assert.equal(scatter.tableCapacity.capacity, 150);
  assert.equal(scatter.tableCapacity.loadedFileRows, 100);
  assert.equal(scatter.tableCapacity.emptySlots, 50);
  assert.deepEqual(scatter.tableCapacity.unresolvedModernIds, [
    100,
    101,
    102,
    103,
    104,
    105,
    106,
    107,
  ]);
  assert.equal(scatter.tableCapacity.simpleArrayOutOfBounds, false);
  assert.equal(scatter.archiveSummary.specialsEntryCount, 191);
  assert.equal(scatter.archiveSummary.specialsNifCount, 190);
  assert.equal(scatter.archiveSummary.ddsEntryCount, 618);
  assert.equal(scatter.archiveSummary.pngEntryCount, 626);
  assert.equal(scatter.archiveSummary.targetNifCount, 15);
  assert.equal(scatter.archiveSummary.targetUniqueDdsReferences, 26);
  assert.equal(scatter.archiveSummary.exportedAssetIds.missing.length, 6);
  assert.deepEqual(scatter.archiveSummary.exportedAssetIds.missing, [
    'special-ge-bearskin02',
    'special-el-dg-obj01',
    'special-el-dg-obj02',
    'special-el-dg-obj04',
    'special-el-dg-obj05',
    'special-el-dg-obj06',
  ]);
  assert.equal(
    scatter.targets.every((target) =>
      target.originalResourceStatus === 'original-specials-archive-present'
      && target.allDdsReferencesPresentInOriginalDdsGrs === true
      && target.allPngCounterpartsPresentInOriginalPngGrs === true),
    true,
  );
  assert.equal(scatter.exportAggregate.exportedMeshCount, 9);
  assert.equal(scatter.exportAggregate.exportedTextureCount, 12);
  assert.equal(scatter.exportAggregate.sourceShapes, 354);
  assert.equal(scatter.exportAggregate.outputShapes, 15);
  assert.equal(scatter.exportAggregate.skippedVisibilityShapes, 339);
  assert.equal(scatter.exportAggregate.skippedUntexturedShapes, 0);
  assert.equal(scatter.exportAggregate.vertexCount, 1963);
  assert.equal(scatter.exportAggregate.triangleCount, 1736);
  assert.equal(scatter.exportAggregate.runtimeVisibilityProven, false);
  assert.deepEqual(scatter.exportAggregate.skippedVisibilityReasons, {
    niAvObjectAppCulled: 339,
    collisionBranchName: 0,
  });
  assert.deepEqual(
    scatter.exportAggregate.arockPartialMaterialBoundary.missingCulledShapeDdsReferences,
    ['ge_arock_1_01.dds', 'ge_arock_2_01.dds', 'ge_arock_3_01.dds'],
  );
  assert.equal(artifacts['evidence.json'].census.webExportPresentRows, 50);
  assert.equal(artifacts['evidence.json'].census.webExportMissingRows, 14);

  const text = fs.readFileSync(
    path.join(
      repoRoot,
      'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    ),
    'utf8',
  );
  const parsed = parseSpecialsText(text);
  assert.equal(parsed.physicalLineCount, 101);
  assert.equal(parsed.dataRowCount, 100);
  assert.equal(parsed.missingFourthTokenIds.length, 77);
  assert.deepEqual(parsed.nonMatchingFourthTokens, [{ id: 49, token: 'lnag' }]);
});

test('failed join 精确为 2 行 3 边，二进制与实现边界保持 fail-closed', () => {
  const join = artifacts['join-specials-contract.json'];
  assert.equal(join.frozenE177Tsv.bytes, 21597);
  assert.equal(join.frozenE177Tsv.lines, 408);
  assert.equal(join.frozenE177Tsv.lines, rawLineCount(
    fs.readFileSync(
      path.join(
        repoRoot,
        'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
      ),
      'utf8',
    ),
  ));
  assert.equal(join.objectJoinCensus.uniqueFailedRows, 2);
  assert.equal(join.objectJoinCensus.missingEdgeCount, 3);
  assert.deepEqual(
    join.objectJoinCensus.missingEdges,
    [
      {
        from: { kind: 'ObjectSpawn', id: 520002 },
        to: { kind: 'SpawnGroup', id: 5200809 },
        status: 'missing',
      },
      {
        from: { kind: 'ObjectSpawn', id: 9900000 },
        to: { kind: 'Object', id: 101 },
        status: 'missing',
      },
      {
        from: { kind: 'ObjectSpawn', id: 9900000 },
        to: { kind: 'SpawnGroup', id: 990000 },
        status: 'missing',
      },
    ],
  );
  assert.equal(join.noStaticType4ObjectSpawnJoin.established, false);
  assert.equal(join.serverSpawnChain.wireOpcode, '0x01b1');
  assert.equal(join.lifecycleBoundary.runtimeClaim, false);

  const impl = artifacts['implementation-contract.json'];
  const binary = impl.binaryAndDecompContract;
  assert.equal(binary.peImage.bytes, 4337664);
  assert.equal(binary.codeSpans.length, 9);
  assert.equal(binary.rawAnchors.length, 4);
  assert.equal(binary.callAnchors.length, 10);
  assert.equal(binary.decompAnchors.length, 11);
  assert.equal(
    binary.rawAnchors.find((anchor) => anchor.id === 'path-archive-specials-format').address,
    '0x00808e68',
  );
  assert.deepEqual(binary.directTerrainSamplerCalls, {
    loaderA: [],
    loaderB: [],
    grassFamilyMetadata: ['0x0057cdf3', '0x0057cec2'],
  });
  assert.equal(binary.parserBoundary.missingFourthTokenResult, 'C-residual-stack-not-determined');
  assert.equal(binary.parserBoundary.explicitBlankResetSitesForFourthTokenBuffer, 0);
  assert.equal(binary.rawCoordinateConsumerBoundary.dividesByTwenty, false);
  assert.equal(impl.e142CrossCheck.codeSpanMatches.length, 8);
  assert.equal(impl.e142CrossCheck.callAnchorMatches.length, 10);
  assert.equal(impl.currentWebTransformContract.coordinates.clientUnitsPerWorldUnit, 20);
  assert.equal(impl.currentWebTransformContract.semanticBoundary.originalLoaderTransformClosed, false);
  assert.equal(impl.currentWebTransformContract.semanticBoundary.otherFlagBitsVerified, false);
  assert.equal(impl.residuals.length, 7);
  assert.equal(impl.residuals.every((row) => row.status === 'open'), true);
  assert.equal(impl.implementationRequirements.length, 8);
});

test('95 项不变量对计数、本地坐标、归档、join 与运行态漂移 fail-closed', () => {
  const documents = structuredClone(builtArtifacts.contentDocuments);
  assert.deepEqual(
    verifyArtifactInvariants({
      evidence: documents['evidence.json'],
      instanceMatrix: documents['instance-matrix.json'],
      scatterResourceContract: documents['scatter-resource-contract.json'],
      joinSpecialsContract: documents['join-specials-contract.json'],
      implementationContract: documents['implementation-contract.json'],
    }).assertions,
    {
      total: 95,
      passed: 95,
      failed: 0,
      uniqueIds: 95,
    },
  );
  assertInvariantFailure(
    ({ evidence }) => {
      evidence.census.webExportPresentRows = 51;
    },
    'E179-A006-evidence-census',
  );
  assertInvariantFailure(
    ({ instanceMatrix }) => {
      instanceMatrix.rows[0].modernLocal = null;
    },
    'E179-A014-modern-local-coordinate-presence',
  );
  assertInvariantFailure(
    ({ instanceMatrix }) => {
      instanceMatrix.rows.find((row) => row.sourceBoundsOutlier).modernLocal = { x: 0, y: 0 };
    },
    'E179-A018-non-modern-no-modern-local',
  );
  assertInvariantFailure(
    ({ instanceMatrix }) => {
      instanceMatrix.rows.find((row) => row.sourceBoundsOutlier).raw.clientWorldX += 1;
    },
    'E179-A026-z321-outlier-verbatim',
  );
  assertInvariantFailure(
    ({ instanceMatrix }) => {
      instanceMatrix.zoneCensus[0].hostZoneId = 198;
    },
    'E179-A032-e135-ownership-all-zones',
  );
  assertInvariantFailure(
    ({ instanceMatrix }) => {
      instanceMatrix.summary.flagsDistribution['0'] = 39;
    },
    'E179-A040-flags-distribution-total',
  );
  assertInvariantFailure(
    ({ scatterResourceContract }) => {
      scatterResourceContract.tableCapacity.simpleArrayOutOfBounds = true;
    },
    'E179-A050-table-empty-slot-not-oob',
  );
  assertInvariantFailure(
    ({ scatterResourceContract }) => {
      scatterResourceContract.archiveSummary.exportedAssetIds.missing.pop();
    },
    'E179-A056-missing-web-asset-ids',
  );
  assertInvariantFailure(
    ({ scatterResourceContract }) => {
      scatterResourceContract.exportAggregate.runtimeVisibilityProven = true;
    },
    'E179-A058-visibility-boundary',
  );
  assertInvariantFailure(
    ({ joinSpecialsContract }) => {
      joinSpecialsContract.objectJoinCensus.objectRows = 1205;
    },
    'E179-A065-object-join-census',
  );
  assertInvariantFailure(
    ({ joinSpecialsContract }) => {
      joinSpecialsContract.objectJoinCensus.missingEdges.pop();
    },
    'E179-A069-missing-edges-exact',
  );
  assertInvariantFailure(
    ({ joinSpecialsContract }) => {
      joinSpecialsContract.noStaticType4ObjectSpawnJoin.established = true;
    },
    'E179-A073-no-static-object-to-type4-join',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.binaryAndDecompContract.rawAnchors
        .find((anchor) => anchor.id === 'path-archive-specials-format').address =
        '0x00808e50';
    },
    'E179-A078-raw-anchor-pins',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.currentWebTransformContract.semanticBoundary
        .originalLoaderTransformClosed = true;
    },
    'E179-A087-divisor-twenty-boundary',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.residuals[0].status = 'closed';
    },
    'E179-A090-seven-residuals-open',
  );
});

test('输入/输出凭据样式扫描拒绝私钥、Bearer 与数据库连接串', () => {
  assert.doesNotThrow(() => assertNoSecretPatterns('clean readonly evidence\n', 'clean'));
  const privateKeyHeader = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
  const bearerToken = ['Bearer', 'synthetic-token-value-123456'].join(' ');
  const databaseUri = ['mysql://demo:', 'synthetic-value@', 'localhost/db'].join('');
  for (const text of [privateKeyHeader, bearerToken, databaseUri]) {
    assert.throws(
      () => assertNoSecretPatterns(text, 'synthetic-secret-scan'),
      (error) => error instanceof E179Error && error.code === 'secret-pattern-detected',
    );
  }
  for (const name of expectedOutputNames) {
    assert.doesNotThrow(() => {
      assertNoSecretPatterns(
        fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
        `output/${name}`,
      );
    });
  }
});

test('输出目录门禁拒绝缺件、额外、目录、junction、非稳定格式与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  const missingDirectoryResult = runVerifier(['--verify'], missingDirectory);
  assert.equal(missingDirectoryResult.status, 1);
  assert.match(missingDirectoryResult.stderr, /E179Error: readback-incomplete/u);

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'not a directory');
  const fileRootResult = runVerifier(['--verify'], fileRoot);
  assert.equal(fileRootResult.status, 1);
  assert.match(fileRootResult.stderr, /E179Error: output-directory-is-not-a-directory/u);

  const missing = copyBaseline('missing-entry');
  fs.rmSync(path.join(missing, 'manifest.json'));
  const missingResult = runVerifier(['--verify'], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E179Error: readback-incomplete/u);
  assert.match(missingResult.stderr, /manifest\.json/u);

  const extra = copyBaseline('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  const extraResult = runVerifier(['--verify'], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /E179Error: output-shape-violation/u);
  assert.match(extraResult.stderr, /extra\.txt/u);

  const directoryEntry = copyBaseline('directory-entry');
  const replacedFile = path.join(directoryEntry, 'instance-matrix.json');
  fs.rmSync(replacedFile);
  fs.mkdirSync(replacedFile);
  const directoryResult = runVerifier(['--verify'], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /E179Error: output-shape-violation/u);
  assert.match(directoryResult.stderr, /instance-matrix\.json/u);

  const linkedLeaf = copyBaseline('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'evidence.json');
  fs.rmSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const linkedLeafResult = runVerifier(['--verify'], linkedLeaf);
    assert.equal(linkedLeafResult.status, 1);
    assert.match(linkedLeafResult.stderr, /E179Error: output-shape-violation/u);
    assert.match(linkedLeafResult.stderr, /evidence\.json/u);
  } finally {
    removeLink(leafPath);
  }

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedRootResult = runVerifier(['--verify'], linkedRoot);
    assert.equal(linkedRootResult.status, 1);
    assert.match(
      linkedRootResult.stderr,
      /E179Error: output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const tamperedJson = copyBaseline('tampered-json');
  fs.appendFileSync(path.join(tamperedJson, 'join-specials-contract.json'), ' ');
  const tamperedJsonResult = runVerifier(['--verify'], tamperedJson);
  assert.equal(tamperedJsonResult.status, 1);
  assert.match(tamperedJsonResult.stderr, /E179Error: output-content-mismatch/u);

  const nonStable = copyBaseline('non-stable-json');
  const stableName = 'evidence.json';
  const parsed = JSON.parse(
    fs.readFileSync(path.join(nonStable, stableName), 'utf8'),
  );
  fs.writeFileSync(
    path.join(nonStable, stableName),
    `${JSON.stringify(parsed, null, 4)}\n`,
    'utf8',
  );
  const nonStableResult = runVerifier(['--verify'], nonStable);
  assert.equal(nonStableResult.status, 1);
  assert.match(nonStableResult.stderr, /E179Error: output-content-mismatch/u);

  const malformed = copyBaseline('malformed-json');
  fs.writeFileSync(path.join(malformed, 'manifest.json'), '{not-json', 'utf8');
  const malformedResult = runVerifier(['--verify'], malformed);
  assert.equal(malformedResult.status, 1);
  assert.match(malformedResult.stderr, /E179Error: output-content-mismatch/u);

  const writeExtra = path.join(temporaryRoot, 'write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'keep-me.txt'), 'unchanged\n');
  const writeExtraResult = runVerifier(['--write'], writeExtra);
  assert.equal(writeExtraResult.status, 1);
  assert.match(writeExtraResult.stderr, /E179Error: output-shape-violation/u);
  assert.deepEqual(fs.readdirSync(writeExtra), ['keep-me.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-directory');
  createDirectoryLink(baselineDirectory, unsafeDirectory);
  try {
    assert.throws(
      () => rejectUnsafeOutputShape(inspectOutputDirectory(unsafeDirectory)),
      (error) => (
        error instanceof E179Error
        && error.code === 'output-directory-is-symlink-or-junction'
      ),
    );
  } finally {
    removeLink(unsafeDirectory);
  }
});

test('CLI 参数严格限定为无参、--verify 与 --write', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  for (const args of [['--help'], ['--write', '--verify'], ['--verify', 'extra']]) {
    assert.throws(
      () => assertSupportedArguments(args),
      (error) => error instanceof E179Error && error.code === 'unsupported-arguments',
    );
    const result = runVerifier(args, baselineDirectory);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /E179Error: unsupported-arguments/u);
  }
});

test('Obsidian 报告记录只读事实、开放残余与最终指纹', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.doesNotThrow(() => assertNoSecretPatterns(report, 'report'));
  assert.equal(report.includes('AppData'), false);
  assert.match(report, /E179/u);
  assert.match(report, /Issue：`#174`/u);
  assert.match(report, /轮次：`163`/u);
  assert.match(report, /父证据：`E142`、`E135`、`E88`、`E177`/u);
  assert.match(report, /RR-07-U06 \/ RR-07-U03 \/ RR-06-U06/u);
  assert.match(report, /95\/95/u);
  assert.match(report, /checked=6 \/ matched=6/u);
  assert.match(report, /runtimeOpenCount=7/u);
  assert.match(report, /runtimeClosedCount=0/u);
  assert.match(report, /只读|readonly/u);
  assert.match(report, /8.*64.*72|72.*8.*64/u);
  assert.match(report, /50.*14/u);
  assert.match(report, /191.*618.*626/u);
  assert.match(report, /339/u);
  assert.match(report, /0x00808e68/u);
  assert.match(report, /520002/u);
  assert.match(report, /9900000/u);
  assert.match(report, /E179-R07/u);
  assert.match(report, /E179-I08/u);
  assert.match(report, /--write/u);
  assert.match(report, /--verify/u);
  for (const name of expectedOutputNames) {
    assert.match(report, new RegExp(name.replaceAll('.', '\\.'), 'u'));
    assert.match(report, new RegExp(baselineHashes[name], 'u'));
  }
  const verifierBuffer = fs.readFileSync(scriptPath);
  const testBuffer = fs.readFileSync(testPath);
  const verifierHash = sha256(verifierBuffer);
  const testHash = sha256(testBuffer);
  const digitsOnly = report.replaceAll(',', '');
  assert.match(digitsOnly, new RegExp(`\\b${verifierBuffer.length}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${testBuffer.length}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${lineCount(verifierBuffer.toString('utf8'))}\\b`, 'u'));
  assert.match(digitsOnly, new RegExp(`\\b${lineCount(testBuffer.toString('utf8'))}\\b`, 'u'));
  assert.match(report, new RegExp(verifierHash, 'u'));
  assert.match(report, new RegExp(testHash, 'u'));
});
