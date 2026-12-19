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
  E181Error,
  HISTORICAL_SOURCE_SNAPSHOT,
  INPUT_PINS,
  JSON_OUTPUT_NAMES,
  MODERN_ZONE_COMPOSITIONS_EXPECTED,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  TARGET_MODEL_PINS,
  ZONE_EXPECTATIONS,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  inspectOutputDirectory,
  lineCount,
  parsePe32,
  parseSpecialsText,
  parseTobBuffer,
  rejectUnsafeOutputShape,
  resolveTobTransformScale,
  verifyArtifactInvariants,
  verifyClientBinary,
  verifyExpectedOutputs,
  verifyPinnedFiles,
} from '../scripts/verify-e181-map-scatter-export-gap.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e181-map-scatter-export-gap.mjs',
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
      GAYAX_E181_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 64 * 1024 * 1024,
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
    exportGapMatrix: documents['export-gap-matrix.json'],
    nifContract: documents['nif-visibility-material-contract.json'],
    parserContract: documents['tob-specials-parser-contract.json'],
    implementationContract: documents['implementation-contract.json'],
  };
  mutator(inputs);
  assert.throws(
    () => verifyArtifactInvariants(inputs),
    (error) => {
      assert.ok(error instanceof E181Error);
      assert.equal(error.code, 'artifact-invariant-failed');
      assert.match(error.message, new RegExp(`"id":"${expectedId}"`, 'u'));
      return true;
    },
  );
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e181-test-'));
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
    || !path.basename(resolvedRoot).startsWith('gayax-e181-test-')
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
  assert.equal(manifest.evidenceId, 'E181');
  assert.deepEqual(manifest.parentEvidenceIds, ['E179', 'E148', 'E145', 'E135']);
  assert.equal(manifest.round, 167);
  assert.equal(manifest.issue, 177);
  assert.equal(manifest.generatedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(manifest.status, ROUND.status);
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
    assert.deepEqual(
      artifacts[name].parentEvidenceIds,
      [...ROUND.parentEvidenceIds],
    );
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

test('--verify 与无参回读均为 100/100 断言、6/6 exact readback', () => {
  const writeReport = parseStdout(firstWrite);
  const verifyReport = parseStdout(verifyResult);
  const noArgsReport = parseStdout(noArgsResult);
  assert.equal(writeReport.mode, 'write');
  assert.equal(verifyReport.mode, 'readback');
  assert.equal(noArgsReport.mode, 'readback');
  assert.equal(verifyResult.stdout, noArgsResult.stdout);
  assert.deepEqual(verifyReport.assertions, {
    total: 100,
    passed: 100,
    failed: 0,
    uniqueIds: 100,
  });
  assert.deepEqual(verifyReport.totals, {
    combinedMatrixRows: 72,
    targetModels: 15,
    presentExportModels: 9,
    missingExportModels: 6,
    presentExportRows: 50,
    missingExportRows: 14,
    sourceShapes: 360,
    visibleShapes: 21,
    culledShapes: 339,
    targetDdsReferences: 26,
    exportedTextureFiles: 12,
    omittedTextureReferences: 14,
    residualCount: 7,
    runtimeOpenCount: 7,
    runtimeClosedCount: 0,
    implementationRequirements: 9,
  });
  for (const report of [writeReport, verifyReport, noArgsReport]) {
    assert.equal(report.evidenceId, 'E181');
    assert.deepEqual(report.parentEvidenceIds, ['E179', 'E148', 'E145', 'E135']);
    assert.equal(report.round, 167);
    assert.equal(report.issue, 177);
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
      assert.equal(report.files[name].path, `${OUTPUT_LOGICAL_ROOT}/${name}`);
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

test('固定身份、52 项输入 pin、PE32、PI 与只读边界均可独立复验', () => {
  assert.equal(ROUND.evidenceId, 'E181');
  assert.equal(ROUND.round, 167);
  assert.equal(ROUND.issue, 177);
  assert.deepEqual(ROUND.routeIds, [
    'RR-07-U06',
    'RR-07-U03',
    'RR-06-U06',
  ]);
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY.endsWith(
      path.join(
        'gayax-web',
        'output',
        'reverse-e181-map-scatter-export-gap',
      ),
    ),
    true,
  );
  assert.equal(INPUT_PINS.length, 52);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 52);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 52);
  assert.equal(
    INPUT_PINS.every((pin) => pin.bytes > 0 && pin.sha256.length === 64),
    true,
  );
  assert.deepEqual(HISTORICAL_SOURCE_SNAPSHOT, {
    fixtureIdentifier: 'e181-e182-source-observation-v1',
    fixtureRoot: 'gayax-web/fixtures/e181-e182-source-observation-v1',
    indexPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/snapshot-index.json',
    originCommit: '22787ee',
    snapshotScope: 'historical-frozen-for-E181-E182',
    supersededBy: 'RF-W068',
    currentSourceDriftDoesNotInvalidateHistory: true,
  });
  const historicalPins = INPUT_PINS.filter((pin) => pin.snapshotPath);
  assert.deepEqual(
    historicalPins.map((pin) => pin.id).sort(),
    [
      'environment-importer-source',
      'environment-layout-source',
      'environment-mesh-source',
      'nif-format-source',
    ],
  );
  assert.equal(
    historicalPins.every(
      (pin) => pin.originCommit === HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    ),
    true,
  );
  const snapshotIndex = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, ...HISTORICAL_SOURCE_SNAPSHOT.indexPath.split('/')),
      'utf8',
    ),
  );
  assert.equal(snapshotIndex.fixtureIdentifier, HISTORICAL_SOURCE_SNAPSHOT.fixtureIdentifier);
  assert.equal(snapshotIndex.originCommit, HISTORICAL_SOURCE_SNAPSHOT.originCommit);
  assert.equal(snapshotIndex.snapshotScope, HISTORICAL_SOURCE_SNAPSHOT.snapshotScope);
  assert.equal(snapshotIndex.supersededBy, HISTORICAL_SOURCE_SNAPSHOT.supersededBy);
  assert.equal(snapshotIndex.sourceFileCount, snapshotIndex.sources.length);
  for (const source of snapshotIndex.sources) {
    const buffer = fs.readFileSync(
      path.join(
        repoRoot,
        ...HISTORICAL_SOURCE_SNAPSHOT.fixtureRoot.split('/'),
        ...source.fixturePath.split('/'),
      ),
    );
    assert.equal(buffer.length, source.bytes, source.fixturePath);
    assert.equal(sha256(buffer), source.sha256, source.fixturePath);
  }
  const currentEnvironmentMesh = fs.readFileSync(
    path.join(repoRoot, 'gayax-web', 'src', 'environment-mesh.js'),
  );
  assert.notEqual(
    sha256(currentEnvironmentMesh),
    historicalPins.find((pin) => pin.id === 'environment-mesh-source').sha256,
  );
  assert.equal(verifyPinnedFiles(INPUT_PINS).every((pin) => pin.matched), true);
  assert.throws(
    () => verifyPinnedFiles([
      { ...INPUT_PINS[0], bytes: INPUT_PINS[0].bytes + 1 },
    ]),
    (error) => error instanceof E181Error && error.code === 'input-pin-mismatch',
  );
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-source-copy');
  for (const pin of INPUT_PINS) {
    const relativePath = pin.snapshotPath ?? pin.path;
    const destination = path.join(pinnedCopyRoot, ...relativePath.split('/'));
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...relativePath.split('/')),
      destination,
    );
  }
  for (const source of snapshotIndex.sources) {
    const destination = path.join(
      pinnedCopyRoot,
      ...HISTORICAL_SOURCE_SNAPSHOT.fixtureRoot.split('/'),
      ...source.fixturePath.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(
        repoRoot,
        ...HISTORICAL_SOURCE_SNAPSHOT.fixtureRoot.split('/'),
        ...source.fixturePath.split('/'),
      ),
      destination,
    );
  }
  assert.equal(
    verifyPinnedFiles(INPUT_PINS, { rootDirectory: pinnedCopyRoot })
      .every((pin) => pin.matched),
    true,
  );
  const historicalEnvironmentPin = historicalPins.find(
    (pin) => pin.id === 'environment-mesh-source',
  );
  const tamperedSnapshotPath = path.join(
    pinnedCopyRoot,
    ...historicalEnvironmentPin.snapshotPath.split('/'),
  );
  const tamperedSnapshot = fs.readFileSync(tamperedSnapshotPath);
  tamperedSnapshot[0] ^= 0x01;
  fs.writeFileSync(tamperedSnapshotPath, tamperedSnapshot);
  assert.throws(
    () => verifyPinnedFiles(INPUT_PINS, { rootDirectory: pinnedCopyRoot }),
    (error) => error instanceof E181Error && error.code === 'input-pin-mismatch',
  );
  assert.throws(
    () => verifyPinnedFiles([
      {
        ...historicalEnvironmentPin,
        snapshotPath:
          'gayax-web/fixtures/e181-e182-source-observation-v1/source/missing.js',
      },
    ], { rootDirectory: repoRoot }),
    (error) => error instanceof E181Error && error.code === 'input-pin-mismatch',
  );

  const client = verifyClientBinary();
  assert.equal(client.bytes, CLIENT_BINARY_PIN.bytes);
  assert.equal(client.sha256, CLIENT_BINARY_PIN.sha256);
  const parsed = parsePe32(client.buffer);
  assert.equal(parsed.machine, 0x14c);
  assert.equal(parsed.sectionCount, 5);
  assert.equal(parsed.optionalMagic, 0x10b);
  assert.deepEqual(
    parsed.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  assert.equal(resolveTobTransformScale(0), 1);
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
    records.slice(7, 15).map((record) => [
      record.recordIndex,
      record.type,
      record.id,
    ]),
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
  assert.equal(
    records.slice(7, 15).every((record) => (
      record.flags === 0
      && record.raw.transformA === 0
      && record.raw.transformB === 1
      && record.raw.elevation === 0
    )),
    true,
  );

  const parser = artifacts['tob-specials-parser-contract.json'];
  assert.equal(parser.piAndBsContract.decodedResultFloat32, 3.1415927410125732);
  assert.equal(parser.piAndBsContract.decodedResultFloat32Hex, '40490fdb');
  assert.equal(
    parser.piAndBsContract.initializer.bytesHex,
    'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390',
  );
  assert.equal(parser.piAndBsContract.bssTarget.va, '0x008c0d24');
  assert.equal(parser.piAndBsContract.bssTarget.fileBacked, false);
});

test('72 行矩阵定位 active-interior 导出根因并保留 E135 所有权与极值', () => {
  const matrix = artifacts['export-gap-matrix.json'];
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
  assert.equal(
    modern.every((row) => (
      row.modernZoneId === 199
      && row.sourceZoneId === 100
      && row.flags === 0
      && row.raw.transformA === 0
      && row.raw.transformB === 1
      && row.raw.elevation === 0
      && Number.isFinite(row.modernLocal.x)
      && Number.isFinite(row.modernLocal.y)
      && row.modernLocal.inModernBounds === true
    )),
    true,
  );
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
  assert.equal(
    nonModern.every((row) => (
      row.type === 4
      && row.modernScatterMember === false
      && row.modernZoneId === null
      && row.modernLocal === null
      && row.layoutTraversal.enteredBuildScatterLayout === false
      && row.layoutTraversal.resolvedModelReference === false
      && row.layoutTraversal.reason.includes('MODERN_ZONE_COMPOSITIONS')
    )),
    true,
  );
  assert.deepEqual(
    matrix.modernCompositionContract.recomputedObject,
    MODERN_ZONE_COMPOSITIONS_EXPECTED,
  );
  assert.deepEqual(
    matrix.modernCompositionContract.activeInteriorZonesAbsent,
    [120, 121, 221, 321],
  );
  assert.equal(
    matrix.rootCause.classification,
    'static-export-omission-not-decode-or-shape-culling-failure',
  );
  assert.equal(matrix.rootCause.chain.length, 5);
  assert.equal(matrix.rootCause.noModernLocalCoordinatesInventedForActiveRows, true);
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
    matrix.zoneCensus.every((zone) => (
      zone.classification === 'active-interior'
      && zone.independentPlayable === true
      && zone.inModernZoneComposition === false
    )),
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
  assert.equal(
    outlier.rawHex,
    '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44',
  );
  assert.equal(outlier.inSourceBounds, false);
  assert.equal(outlier.modernLocal, null);
  assert.equal(matrix.coordinateAndPlacementPolicy.generatedLandingPoints, 0);
  assert.equal(matrix.coordinateAndPlacementPolicy.nonModernRowsFoldIntoModernScatter, false);
  assert.deepEqual(matrix.exportGapSummary.missingModelIds, [21, 69, 70, 72, 73, 74]);
  assert.deepEqual(matrix.exportGapSummary.missingAssetIds, [
    'special-ge-bearskin02',
    'special-el-dg-obj01',
    'special-el-dg-obj02',
    'special-el-dg-obj04',
    'special-el-dg-obj05',
    'special-el-dg-obj06',
  ]);
  assert.equal(matrix.exportGapSummary.presentExportRows, 50);
  assert.equal(matrix.exportGapSummary.missingExportRows, 14);
  assert.deepEqual(matrix.targetCensus.map((target) => [
    target.id,
    target.webExportPresent,
    target.recordCount,
  ]), TARGET_MODEL_PINS.map((target) => [
    target.id,
    target.webExportPresent,
    target.recordCount,
  ]));
});

test('NIF 形状/材质/控制器契约冻结 360 shapes 与 26→12→14 纹理账本', () => {
  const nif = artifacts['nif-visibility-material-contract.json'];
  assert.equal(nif.archiveContract.specialsEntryCount, 191);
  assert.equal(nif.archiveContract.specialsNifCount, 190);
  assert.equal(nif.archiveContract.ddsGrs.entryCount, 618);
  assert.equal(nif.archiveContract.pngGrs.entryCount, 626);
  assert.equal(nif.archiveContract.targetNifCount, 15);
  assert.equal(nif.archiveContract.targetNifAllPresent, true);
  assert.equal(nif.targets.length, 15);
  assert.equal(
    nif.targets.every((target) => (
      target.sourceShapeCount === target.shapes.length
      && target.visibleShapeCount + target.culledShapeCount === target.sourceShapeCount
    )),
    true,
  );

  assert.deepEqual(nif.shapeAggregate.flagsDistribution, {
    132: 16,
    133: 339,
    148: 4,
    180: 1,
  });
  assert.deepEqual(nif.shapeAggregate.rawPropagateDistribution, { 2: 360 });
  assert.deepEqual(nif.shapeAggregate.effectivePropagateDistribution, {
    2: 346,
    4: 14,
  });
  assert.deepEqual(nif.shapeAggregate.visibilityDistribution, {
    'ni-av-object-app-culled': 339,
    visible: 21,
  });
  assert.equal(nif.shapeAggregate.collisionBranchSkippedCount, 0);
  assert.deepEqual(nif.shapeAggregate.textureCohortDistribution, {
    'culled-or-untextured': 339,
    'base-only': 13,
    'base-plus-dark': 8,
  });
  assert.deepEqual(nif.shapeAggregate.zBufferFlagsDistribution, { 1: 1, 3: 359 });
  assert.deepEqual(nif.shapeAggregate.zBufferWriteDistribution, {
    true: 359,
    false: 1,
  });
  assert.deepEqual(nif.shapeAggregate.vertexModeDistribution, { 0: 352, 2: 8 });
  assert.deepEqual(nif.shapeAggregate.lightingModeDistribution, { 1: 360 });
  assert.deepEqual(nif.shapeAggregate.applyModeDistribution, {
    0: 4,
    2: 17,
    null: 339,
  });
  assert.equal(nif.shapeAggregate.stencilPropertyCount, 0);
  assert.deepEqual(nif.shapeAggregate.sourceGeometry, {
    shapes: 360,
    vertices: 4251,
    triangles: 3466,
  });
  assert.deepEqual(nif.shapeAggregate.visibleGeometry, {
    shapes: 21,
    vertices: 2619,
    triangles: 2629,
  });
  assert.deepEqual(nif.shapeAggregate.culledGeometry, {
    shapes: 339,
    vertices: 1632,
    triangles: 837,
  });

  assert.equal(nif.alphaAndBlendContract.bearAlphaFlags, 13036);
  assert.equal(nif.alphaAndBlendContract.bearThreshold, 128);
  assert.equal(nif.alphaAndBlendContract.bearTest, true);
  assert.equal(nif.alphaAndBlendContract.bearBlend, false);
  assert.equal(nif.alphaAndBlendContract.bearSourceBlend, 6);
  assert.equal(nif.alphaAndBlendContract.bearDestinationBlend, 7);
  assert.equal(nif.alphaAndBlendContract.bearTestFunction, 4);
  assert.equal(nif.alphaAndBlendContract.bearNoSorter, true);
  assert.equal(nif.alphaAndBlendContract.particleAlphaFlags, 4109);
  assert.equal(nif.alphaAndBlendContract.particleThreshold, 128);
  assert.equal(nif.alphaAndBlendContract.particleTest, false);
  assert.equal(nif.alphaAndBlendContract.particleBlend, true);
  assert.equal(nif.alphaAndBlendContract.particleSourceBlend, 6);
  assert.equal(nif.alphaAndBlendContract.particleDestinationBlend, 0);
  assert.equal(nif.alphaAndBlendContract.particleTestFunction, 4);
  assert.equal(nif.alphaAndBlendContract.particleNoSorter, false);
  assert.equal(nif.alphaAndBlendContract.runtimeBlendResultProven, false);
  assert.equal(nif.controllerContract.totalOccurrenceCount, 6);
  assert.equal(nif.controllerContract.shapeUvControllerCount, 4);
  assert.equal(nif.controllerContract.shapeParticleControllerCount, 1);
  assert.equal(nif.controllerContract.ancestorKeyframeControllerCount, 1);
  assert.equal(nif.controllerContract.currentExporterSerialization, 'none');
  assert.equal(nif.controllerContract.runtimeAnimationPlaybackProven, false);
  assert.deepEqual(
    nif.controllerContract.shapeUvControllers.map((row) => [
      row.targetId,
      row.shapeBlockIndex,
      row.ref,
      row.dataRef,
      row.dataBlock.blockIndex,
    ]),
    [
      [69, 6, 7, 8, 8],
      [72, 4, 5, 6, 6],
      [73, 4, 5, 6, 6],
      [74, 4, 5, 6, 6],
    ],
  );
  assert.deepEqual(
    nif.controllerContract.shapeUvControllers[0].dataBlock.nonEmptyKeyGroups[0].values,
    [
      [0, 0, 0, 1.0000001192092896],
      [6.6666669845581055, 1, 1.0000001192092896, 0],
    ],
  );
  assert.equal(nif.controllerContract.shapeParticleControllers[0].targetId, 33);
  assert.equal(nif.controllerContract.shapeParticleControllers[0].shapeName, 'SuperSpray');
  assert.equal(nif.controllerContract.shapeParticleControllers[0].ref, 17);
  assert.equal(nif.controllerContract.shapeParticleControllers[0].rawOnly, true);
  assert.equal(nif.controllerContract.ancestorKeyframeControllers[0].targetId, 69);
  assert.equal(nif.controllerContract.ancestorKeyframeControllers[0].ref, 4);
  assert.equal(
    nif.controllerContract.ancestorKeyframeControllers[0].ancestor.name,
    'Loft02',
  );

  assert.deepEqual(nif.exportAggregate.existingWebExports, {
    modelCount: 9,
    sourceShapes: 354,
    outputShapes: 15,
    skippedVisibilityShapes: 339,
    skippedUntexturedShapes: 0,
    vertexCount: 1963,
    triangleCount: 1736,
    meshCount: 9,
    exporterTextureCount: 12,
  });
  assert.deepEqual(nif.exportAggregate.missingModelInMemoryBuilds, {
    modelCount: 6,
    sourceShapes: 6,
    outputShapes: 6,
    skippedVisibilityShapes: 0,
    skippedUntexturedShapes: 0,
    vertexCount: 709,
    triangleCount: 947,
    meshCount: 6,
    exporterTextureCount: 6,
  });
  assert.deepEqual(nif.exportAggregate.prospectiveAllTargets, {
    modelCount: 15,
    sourceShapes: 360,
    outputShapes: 21,
    skippedVisibilityShapes: 339,
    skippedUntexturedShapes: 0,
    vertexCount: 2672,
    triangleCount: 2683,
    meshCount: 15,
    exporterTextureCount: 18,
  });
  assert.deepEqual(
    nif.missingModelInMemoryBuilds.map((row) => [
      row.id,
      row.packageAudit.vertexCount,
      row.packageAudit.triangleCount,
      row.packageAudit.textures,
    ]),
    [
      [21, 18, 16, ['ge_bearskin02_00.png']],
      [69, 169, 272, ['el_dg_obj01_00.png']],
      [70, 184, 149, ['el_dg_obj02_00.png']],
      [72, 124, 190, ['el_dg_obj04_00.png']],
      [73, 107, 158, ['el_dg_obj05_00.png']],
      [74, 107, 162, ['el_dg_obj06_00.png']],
    ],
  );
  assert.equal(nif.exportAggregate.targetUniqueDdsReferences, 26);
  assert.equal(nif.exportAggregate.exportedTextureFiles, 12);
  assert.equal(nif.exportAggregate.omittedTextureReferences, 14);
  assert.equal(nif.exportAggregate.omittedFromSixMissingModels, 11);
  assert.equal(nif.exportAggregate.omittedDarkSlotsFromPresentModels, 3);
  assert.deepEqual(
    nif.textureLedger.omittedTextureLedger
      .filter((row) => row.classification === 'present-model-dark-slot')
      .map((row) => [
        row.targetId,
        row.ddsReference,
        row.visibility,
        row.slots,
      ]),
    [
      [24, 'ge_arock_1_01.dds', 'visible', ['dark']],
      [25, 'ge_arock_2_01.dds', 'visible', ['dark']],
      [26, 'ge_arock_3_01.dds', 'visible', ['dark']],
    ],
  );
  assert.match(nif.textureLedger.e179Correction.correctedWording, /not culled dummy-shape/u);
  assert.equal(
    [...nif.targetExports, ...nif.missingModelInMemoryBuilds].every((row) => (
      row.packageAudit.materialSerializationAudit.doubleSidedHardcodedTrue === true
      && row.packageAudit.materialSerializationAudit.forbiddenSerializedKeysFound.length === 0
      && row.packageAudit.materialSerializationAudit.selectedSlotPolicy ===
        'base-slot-if-present-else-first-png-slot'
    )),
    true,
  );
  assert.deepEqual(nif.runtimeMaterialBoundary, {
    originalClientMaterialRendererObserved: false,
    originalClientControllerRuntimeObserved: false,
    originalClientVisibilityRuntimeObserved: false,
    originalClientCollisionRuntimeObserved: false,
    staticShapeFactsOnly: true,
    currentExporterParityProven: false,
  });
});

test('TOB/specials 解析、PI/BSS 与静态 bit0 生命周期逐字节闭合', () => {
  const parser = artifacts['tob-specials-parser-contract.json'];
  assert.equal(parser.binarySummary.peImage.bytes, 4337664);
  assert.equal(
    parser.binarySummary.peImage.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(parser.binarySummary.codeSpanCount, 9);
  assert.equal(parser.binarySummary.rawAnchorCount, 15);
  assert.equal(parser.binarySummary.callAnchorCount, 9);
  assert.equal(parser.binarySummary.tableImmediateCheckCount, 2);
  assert.equal(parser.binarySummary.decompAnchorDocumentCount, 7);
  assert.equal(parser.binarySummary.currentWebAnchorCount, 14);
  assert.equal(parser.binarySummary.exporterAbsentPatternCount, 7);
  assert.equal(parser.tobRecordContract.totalRecordCount, 1004);
  assert.equal(parser.tobRecordContract.totalBytes, 32128);
  assert.deepEqual(
    parser.tobRecordContract.zones.map((row) => [
      row.zoneId,
      row.recordCount,
      row.type4Count,
    ]),
    [
      [100, 20, 12],
      [120, 436, 17],
      [121, 204, 24],
      [221, 127, 13],
      [321, 217, 10],
    ],
  );
  assert.deepEqual(
    parser.tobRecordContract.transformContract.criticalCalls.map((row) => [
      row.site,
      row.resolvedTarget,
    ]),
    [
      ['0x00582efa', '0x005baf50'],
      ['0x00582f35', '0x005baed0'],
      ['0x00582f45', '0x005bae90'],
      ['0x00582f55', '0x005baf10'],
      ['0x00582f68', '0x005bb1f0'],
      ['0x0056f2c5', '0x00582ed0'],
      ['0x0056f63b', '0x00582ed0'],
    ],
  );
  assert.equal(parser.tobRecordContract.transformContract.otherFlagBitsVerified, false);
  assert.equal(parser.tobRecordContract.transformContract.runtimeInstallTransformProven, false);
  assert.equal(parser.tobRecordContract.rawFloatPreservation.generatedLandingPoints, 0);

  assert.equal(parser.specialsTableContract.archiveTableCapacity, 150);
  assert.equal(parser.specialsTableContract.loadedFileRows, 100);
  assert.equal(parser.specialsTableContract.zeroInitializedEmptySlots, 50);
  assert.equal(parser.specialsTableContract.objectRelativeOffset, '0x00007de4');
  assert.equal(parser.specialsTableContract.entryStrideBytes, 12);
  assert.equal(parser.specialsTableContract.physicalLineCount, 101);
  assert.equal(parser.specialsTableContract.dataRowCount, 100);
  assert.equal(parser.specialsTableContract.endsWithNewline, false);
  assert.equal(parser.specialsTableContract.lineEnding, 'CRLF');
  assert.deepEqual(parser.specialsTableContract.commentLine, {
    line: 101,
    text: '#',
  });
  assert.deepEqual(parser.specialsTableContract.animationFlagCounts, {
    ani: 8,
    noani: 92,
  });
  assert.equal(parser.specialsTableContract.exactLangIds.length, 22);
  assert.deepEqual(parser.specialsTableContract.nonMatchingFourthTokens, [
    { id: 49, token: 'lnag' },
  ]);
  assert.equal(parser.specialsTableContract.missingFourthTokenCount, 77);
  assert.equal(parser.specialsTableContract.allTargetRowsMissingFourthToken, true);
  assert.equal(parser.specialsTableContract.exactCaseMatchCount, 94);
  assert.equal(parser.specialsTableContract.caseInsensitiveMatchCount, 100);
  assert.deepEqual(parser.specialsTableContract.caseOnlyMismatchIds, [
    0,
    1,
    2,
    3,
    50,
    85,
  ]);
  assert.equal(parser.specialsTableContract.importedBytes, 2706);
  assert.equal(
    parser.specialsTableContract.importedSha256,
    'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  );
  assert.equal(parser.specialsTableContract.importedBytesMatchDecodedArchive, true);
  assert.equal(
    parser.specialsTableContract.parserBoundary.missingFourthTokenResult,
    'C-residual-stack-not-determined',
  );
  assert.equal(
    parser.specialsTableContract.parserBoundary.explicitBlankResetSitesForFourthTokenBuffer,
    0,
  );
  assert.equal(parser.runtimeBoundary.originalLoaderRuntimeObserved, false);
  assert.equal(parser.runtimeBoundary.perFrameVisibilityTimingObserved, false);
  assert.equal(parser.runtimeBoundary.finalInstallTransformRuntimeProven, false);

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

test('实现契约绑定 E135/E145/E148/E179 并保留 7 条开放残余与 9 条要求', () => {
  const impl = artifacts['implementation-contract.json'];
  assert.equal(impl.parentCrossCheck.E135.activeInteriorZones.join(','), '120,121,221,321');
  assert.equal(impl.parentCrossCheck.E135.legacySplitControl, 100);
  assert.equal(impl.parentCrossCheck.E135.ownershipRulePreserved, true);
  assert.equal(impl.parentCrossCheck.E145.activeWorlds, 17);
  assert.equal(impl.parentCrossCheck.E145.gates, 36);
  assert.equal(impl.parentCrossCheck.E145.directStaticBindingGates, 4);
  assert.equal(impl.parentCrossCheck.E145.heuristicExactAnchorGates, 6);
  assert.equal(impl.parentCrossCheck.E145.unclosedDirectBindingGates, 32);
  assert.equal(impl.parentCrossCheck.E145.noEvidenceSubsetGates, 26);
  assert.equal(impl.parentCrossCheck.E148.clientRotationAndWebglParity, true);
  assert.equal(impl.parentCrossCheck.E148.productChangesAuthorized, false);
  assert.equal(impl.parentCrossCheck.E179.rowsChecked, 72);
  assert.equal(impl.parentCrossCheck.E179.residualsOpen, 7);
  assert.equal(impl.parentCrossCheck.E179.paths.length, 4);
  assert.equal(impl.currentWebExportGapContract.missingTargetIds.join(','), '21,69,70,72,73,74');
  assert.equal(impl.currentWebExportGapContract.missingRows, 14);
  assert.equal(impl.currentWebExportGapContract.inMemoryBuildProof.vertices, 709);
  assert.equal(impl.currentWebExportGapContract.inMemoryBuildProof.triangles, 947);
  assert.equal(impl.materialAndTextureGapContract.targetUniqueDdsReferences, 26);
  assert.equal(impl.materialAndTextureGapContract.exportedTextureCount, 12);
  assert.equal(impl.materialAndTextureGapContract.omittedTextureCount, 14);
  assert.equal(impl.materialAndTextureGapContract.omittedDarkSlotsFromPresentModels, 3);
  assert.equal(impl.materialAndTextureGapContract.controllerCounts.serializedByCurrentExporter, 0);
  assert.match(
    impl.materialAndTextureGapContract.correctedE179Boundary.corrected,
    /dark slots, not culled dummy-shape references/u,
  );
  assert.equal(impl.staticQuestionsClosedThisRound.length, 6);
  assert.equal(impl.dependencyOrder.length, 5);
  assert.equal(impl.prohibitedClaims.length, 8);
  assert.deepEqual(impl.residuals.map((row) => row.id), [
    'E181-R01',
    'E181-R02',
    'E181-R03',
    'E181-R04',
    'E181-R05',
    'E181-R06',
    'E181-R07',
  ]);
  assert.equal(impl.residuals.every((row) => row.status === 'open'), true);
  assert.deepEqual(impl.residualSummary, {
    total: 7,
    open: 7,
    closedThisRound: 0,
    ids: [
      'E181-R01',
      'E181-R02',
      'E181-R03',
      'E181-R04',
      'E181-R05',
      'E181-R06',
      'E181-R07',
    ],
  });
  assert.deepEqual(impl.implementationRequirements.map((row) => row.id), [
    'E181-I01',
    'E181-I02',
    'E181-I03',
    'E181-I04',
    'E181-I05',
    'E181-I06',
    'E181-I07',
    'E181-I08',
    'E181-I09',
  ]);
  assert.equal(
    impl.implementationRequirements.every((row) => (
      row.status === 'required-before-runtime-closure'
      && row.requirement.length > 40
      && row.acceptance.length > 40
    )),
    true,
  );
  assert.equal(impl.runtimeClaim, false);
});

test('100 项不变量对导出根因、NIF 材质、解析器与实现漂移 fail-closed', () => {
  const documents = structuredClone(builtArtifacts.contentDocuments);
  assert.deepEqual(
    verifyArtifactInvariants({
      evidence: documents['evidence.json'],
      exportGapMatrix: documents['export-gap-matrix.json'],
      nifContract: documents['nif-visibility-material-contract.json'],
      parserContract: documents['tob-specials-parser-contract.json'],
      implementationContract: documents['implementation-contract.json'],
    }).assertions,
    {
      total: 100,
      passed: 100,
      failed: 0,
      uniqueIds: 100,
    },
  );
  assertInvariantFailure(
    ({ evidence }) => {
      evidence.census.missingExportRows = 13;
    },
    'E181-A006-evidence-census',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.rootCause.classification = 'decode-failure';
    },
    'E181-A016-root-cause-chain',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.modernCompositionContract.activeInteriorZonesAbsent = [120];
    },
    'E181-A019-modern-composition-drift-and-active-absence',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.rows[0].modernLocal = null;
    },
    'E181-A024-modern-negative-extent-and-bounds',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.rows[1].rowIndex = 99;
    },
    'E181-A022-row-order-and-modern-first-eight',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.rows[8].modernLocal = { x: 0, y: 0 };
    },
    'E181-A029-non-modern-modern-local-null',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.rows.find((row) => row.sourceBoundsOutlier).raw.clientWorldX += 1;
    },
    'E181-A037-z321-outlier-verbatim',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.zoneCensus[0].hostZoneId = 198;
    },
    'E181-A030-zone-120-census',
  );
  assertInvariantFailure(
    ({ exportGapMatrix }) => {
      exportGapMatrix.targetCensus[0].assetId = 'wrong';
    },
    'E181-A035-target-census-join',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.shapeAggregate.flagsDistribution['132'] = 15;
    },
    'E181-A045-shape-flags',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.missingModelInMemoryBuilds[1].packageAudit.vertexCount = 170;
    },
    'E181-A064-missing-export-model-metrics',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.exportAggregate.omittedTextureReferences = 13;
    },
    'E181-A066-texture-reference-counts',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.textureLedger.omittedTextureLedger.find(
        (row) => row.ddsReference === 'ge_arock_1_01.dds',
      ).classification = 'missing-model-slot';
    },
    'E181-A068-omitted-texture-ledger',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.controllerContract.shapeParticleControllers[0].ref = 18;
    },
    'E181-A058-particle-controller-exact',
  );
  assertInvariantFailure(
    ({ nifContract }) => {
      nifContract.runtimeMaterialBoundary.currentExporterParityProven = true;
    },
    'E181-A074-runtime-material-boundary',
  );
  assertInvariantFailure(
    ({ parserContract }) => {
      parserContract.piAndBsContract.decodedResultFloat32Hex = '40490fdc';
    },
    'E181-A080-pi-bss-contract',
  );
  assertInvariantFailure(
    ({ parserContract }) => {
      parserContract.tobRecordContract.transformContract.flagsNonzero.otherFlagBits =
        'verified';
    },
    'E181-A084-transform-contract',
  );
  assertInvariantFailure(
    ({ parserContract }) => {
      parserContract.specialsTableContract.missingFourthTokenCount = 76;
    },
    'E181-A089-language-residual-contract',
  );
  assertInvariantFailure(
    ({ parserContract }) => {
      parserContract.runtimeBoundary.perFrameVisibilityTimingObserved = true;
    },
    'E181-A092-static-lifecycle-and-runtime-boundary',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.currentWebExportGapContract.missingRows = 13;
    },
    'E181-A097-current-web-export-gap-contract',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.materialAndTextureGapContract.currentExporterDrops.pop();
    },
    'E181-A098-material-gap-contract',
  );
  assertInvariantFailure(
    ({ implementationContract }) => {
      implementationContract.implementationRequirements[8].status = 'closed';
    },
    'E181-A100-residual-and-requirement-status',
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
      (error) => error instanceof E181Error && error.code === 'secret-pattern-detected',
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
  assert.match(missingDirectoryResult.stderr, /E181Error: readback-incomplete/u);

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'not a directory');
  const fileRootResult = runVerifier(['--verify'], fileRoot);
  assert.equal(fileRootResult.status, 1);
  assert.match(
    fileRootResult.stderr,
    /E181Error: output-directory-is-not-a-directory/u,
  );

  const missing = copyBaseline('missing-entry');
  fs.rmSync(path.join(missing, 'manifest.json'));
  const missingResult = runVerifier(['--verify'], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E181Error: readback-incomplete/u);
  assert.match(missingResult.stderr, /manifest\.json/u);

  const extra = copyBaseline('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  const extraResult = runVerifier(['--verify'], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /E181Error: output-shape-violation/u);
  assert.match(extraResult.stderr, /extra\.txt/u);

  const directoryEntry = copyBaseline('directory-entry');
  const replacedFile = path.join(directoryEntry, 'export-gap-matrix.json');
  fs.rmSync(replacedFile);
  fs.mkdirSync(replacedFile);
  const directoryResult = runVerifier(['--verify'], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /E181Error: output-shape-violation/u);
  assert.match(directoryResult.stderr, /export-gap-matrix\.json/u);

  const linkedLeaf = copyBaseline('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'evidence.json');
  fs.rmSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const linkedLeafResult = runVerifier(['--verify'], linkedLeaf);
    assert.equal(linkedLeafResult.status, 1);
    assert.match(linkedLeafResult.stderr, /E181Error: output-shape-violation/u);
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
      /E181Error: output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const tamperedJson = copyBaseline('tampered-json');
  fs.appendFileSync(path.join(tamperedJson, 'export-gap-matrix.json'), ' ');
  const tamperedJsonResult = runVerifier(['--verify'], tamperedJson);
  assert.equal(tamperedJsonResult.status, 1);
  assert.match(tamperedJsonResult.stderr, /E181Error: output-content-mismatch/u);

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
  assert.match(nonStableResult.stderr, /E181Error: output-content-mismatch/u);

  const malformed = copyBaseline('malformed-json');
  fs.writeFileSync(path.join(malformed, 'manifest.json'), '{not-json', 'utf8');
  const malformedResult = runVerifier(['--verify'], malformed);
  assert.equal(malformedResult.status, 1);
  assert.match(malformedResult.stderr, /E181Error: output-content-mismatch/u);

  const writeExtra = path.join(temporaryRoot, 'write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'keep-me.txt'), 'unchanged\n');
  const writeExtraResult = runVerifier(['--write'], writeExtra);
  assert.equal(writeExtraResult.status, 1);
  assert.match(writeExtraResult.stderr, /E181Error: output-shape-violation/u);
  assert.deepEqual(fs.readdirSync(writeExtra), ['keep-me.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-directory');
  createDirectoryLink(baselineDirectory, unsafeDirectory);
  try {
    assert.throws(
      () => rejectUnsafeOutputShape(inspectOutputDirectory(unsafeDirectory)),
      (error) => (
        error instanceof E181Error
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
  for (const args of [
    ['--help'],
    ['--write', '--verify'],
    ['--verify', 'extra'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(args),
      (error) => (
        error instanceof E181Error
        && error.code === 'unsupported-arguments'
      ),
    );
    const result = runVerifier(args, baselineDirectory);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /E181Error: unsupported-arguments/u);
  }
});

test('Obsidian 报告记录只读事实、开放残余与最终指纹', () => {
  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.doesNotThrow(() => assertNoSecretPatterns(report, 'report'));
  assert.equal(report.includes('AppData'), false);
  assert.match(report, /E181/u);
  assert.match(report, /Issue：`#177`/u);
  assert.match(report, /轮次：`167`/u);
  assert.match(report, /父证据：`E179`、`E148`、`E145`、`E135`/u);
  assert.match(report, /RR-07-U06 \/ RR-07-U03 \/ RR-06-U06/u);
  assert.match(report, /100\/100/u);
  assert.match(report, /checked=6 \/ matched=6/u);
  assert.match(report, /runtimeOpenCount=7/u);
  assert.match(report, /runtimeClosedCount=0/u);
  assert.match(report, /只读|readonly/u);
  assert.match(report, /8.*64.*72|72.*8.*64/u);
  assert.match(report, /9.*6.*50.*14/u);
  assert.match(report, /360.*339.*21/u);
  assert.match(report, /26.*12.*14/u);
  assert.match(report, /709.*947/u);
  assert.match(report, /ge_arock/u);
  assert.match(report, /not culled|不是 culled/u);
  assert.match(report, /0x008c0d24/u);
  assert.match(report, /40490fdb/u);
  assert.match(report, /3\.1415927410125732/u);
  assert.match(report, /150.*100.*77/u);
  assert.match(report, /0x00007de4/u);
  assert.match(report, /lnag/u);
  assert.match(report, /E181-R07/u);
  assert.match(report, /E181-I09/u);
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
  assert.match(
    digitsOnly,
    new RegExp(`\\b${lineCount(verifierBuffer.toString('utf8'))}\\b`, 'u'),
  );
  assert.match(
    digitsOnly,
    new RegExp(`\\b${lineCount(testBuffer.toString('utf8'))}\\b`, 'u'),
  );
  assert.match(report, new RegExp(verifierHash, 'u'));
  assert.match(report, new RegExp(testHash, 'u'));
});
