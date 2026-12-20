import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  RF_W079_D4_TRANSFORMS,
  RF_W079_GRID,
  RF_W079_MANIFEST_SCHEMA,
  RF_W079_OUTPUT_NAMES,
  RF_W079_SCHEMA,
  RF_W079_STATUS,
  RF_W079_STATUS_REASON,
  analyzeRawTerrainAudit,
  compareGrids,
  compareValuePairs,
  createRawTerrainAuditManifest,
  decodeRawGrid,
  detectDenseNonZeroBlock,
  d4SourceIndex,
  renderRawTerrainAuditReport,
  sha256,
  stableJson,
  summarizeGrid,
  swapUint16ByteOrder,
  transformGrid,
  validateRawTerrainAudit,
  validateRawTerrainAuditManifest,
} from '../src/rf-w079-raw-terrain-coordinate-audit.js';
import {
  generateRfW079Bundle,
  parseAutorunZone7,
  parseIndoorText,
  parseRfW079Args,
  verifyRfW079Bundle,
  writeRfW079Bundle,
} from '../scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs';

const defaults = parseRfW079Args([]);
const referenceBundle = generateRfW079Bundle(defaults);

function removeSafeTestDirectory(directory) {
  const resolved = path.resolve(directory);
  const tempRoot = path.resolve(os.tmpdir());
  const relative = path.relative(tempRoot, resolved);
  assert.equal(relative.startsWith('..'), false);
  assert.equal(path.isAbsolute(relative), false);
  fs.rmSync(resolved, { recursive: true, force: true });
}

test('RF-W079 CLI parser accepts isolated modes and rejects ambiguous combinations', () => {
  assert.equal(defaults.write, false);
  assert.equal(defaults.verify, false);
  assert.equal(defaults.json, false);
  assert.equal(defaults.clientRawDirectory.endsWith(path.join('source', 'raw')), true);
  assert.equal(defaults.serverZoned.endsWith(path.join('newworld', 'zoned')), true);

  const explicit = parseRfW079Args([
    '--write',
    '--client-raw-dir',
    'fixture/raw',
    '--server-zoned',
    'fixture/server',
    '--decompile-root',
    'fixture/decompile',
    '--output-dir',
    'fixture/out',
  ]);
  assert.equal(explicit.write, true);
  assert.equal(explicit.clientRawDirectory, path.resolve('fixture/raw'));
  assert.equal(explicit.serverZoned, path.resolve('fixture/server'));
  assert.equal(explicit.decompileRoot, path.resolve('fixture/decompile'));
  assert.equal(explicit.outputDirectory, path.resolve('fixture/out'));

  assert.equal(parseRfW079Args(['--verify', '--json']).verify, true);
  assert.equal(parseRfW079Args(['--help']).help, true);
  assert.throws(() => parseRfW079Args(['--write', '--verify']), /不能同时使用/u);
  assert.throws(() => parseRfW079Args(['--unknown']), /未知参数/u);
  assert.throws(
    () => parseRfW079Args(['--server-zoned', 'a', '--server-zoned', 'b']),
    /重复参数/u,
  );
  assert.throws(() => parseRfW079Args(['--help', '--json']), /不能与其他参数/u);
});

test('RF-W079 raw decoding, endian swap, grid stats and dense block detection are exact', () => {
  const leBuffer = Buffer.from([0x34, 0x12, 0x00, 0x00, 0, 0, 0, 0]);
  const leValues = decodeRawGrid(leBuffer, { grid: 2, byteOrder: 'le' });
  assert.deepEqual([...leValues], [0x1234, 0, 0, 0]);
  const beValues = decodeRawGrid(leBuffer, { grid: 2, byteOrder: 'be' });
  assert.deepEqual([...beValues], [0x3412, 0, 0, 0]);
  assert.deepEqual([...swapUint16ByteOrder(leValues, 2)], [0x3412, 0, 0, 0]);
  assert.throws(
    () => decodeRawGrid(Buffer.alloc(2), { grid: 2 }),
    /字节数不符/u,
  );

  const grid = new Uint16Array(5 * 5);
  for (let y = 1; y <= 3; y += 1) {
    for (let x = 1; x <= 3; x += 1) {
      grid[y * 5 + x] = 10 + x + y;
    }
  }
  grid[1 * 5] = 99;
  const stats = summarizeGrid(grid, 5);
  assert.equal(stats.cells, 25);
  assert.equal(stats.zeroCells, 15);
  assert.equal(stats.nonZeroCells, 10);
  assert.equal(stats.distinctValues, 7);
  assert.deepEqual(stats.nonZeroBoundingBox, {
    minX: 0,
    minY: 1,
    maxX: 3,
    maxY: 3,
    width: 4,
    height: 3,
  });
  assert.deepEqual(detectDenseNonZeroBlock(grid, 5), {
    xStart: 1,
    xEnd: 3,
    yStart: 1,
    yEnd: 3,
    width: 3,
    height: 3,
    blockNonZero: 9,
    outsideNonZero: 1,
  });
});

test('RF-W079 D4 group contains eight unique permutations and round-trips inverse transforms', () => {
  assert.equal(RF_W079_D4_TRANSFORMS.length, 8);
  assert.equal(new Set(RF_W079_D4_TRANSFORMS).size, 8);
  const seenPermutations = new Set();
  for (const transform of RF_W079_D4_TRANSFORMS) {
    const permutation = [];
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        permutation.push(d4SourceIndex(transform, x, y, 4));
      }
    }
    assert.equal(new Set(permutation).size, 16);
    seenPermutations.add(permutation.join(','));
  }
  assert.equal(seenPermutations.size, 8);

  const source = new Uint16Array([1, 2, 3, 4]);
  const flipX = transformGrid(source, 'flip-x', 2);
  assert.deepEqual([...flipX], [2, 1, 4, 3]);
  assert.deepEqual([...transformGrid(flipX, 'flip-x', 2)], [...source]);
  const rotate180 = transformGrid(source, 'rotate-180', 2);
  assert.deepEqual([...rotate180], [4, 3, 2, 1]);
  assert.deepEqual([...transformGrid(rotate180, 'rotate-180', 2)], [...source]);
  const transpose = transformGrid(source, 'transpose', 2);
  assert.deepEqual([...transpose], [1, 3, 2, 4]);
  assert.deepEqual([...transformGrid(transpose, 'transpose', 2)], [...source]);
});

test('RF-W079 pair comparison, affine diagnostics and constant-plane behavior are deterministic', () => {
  const valuesA = new Uint16Array([10, 20, 30, 0]);
  const valuesB = new Uint16Array([9, 21, 30, 0]);
  const compared = compareValuePairs(valuesA, valuesB, [
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  assert.equal(compared.count, 3);
  assert.equal(compared.exact, 1);
  assert.equal(compared.within2, 3);
  assert.equal(compared.maxAbsolute, 1);
  assert.equal(compared.topDeltaValues[0].delta, -1);
  assert.ok(Math.abs(compared.correlation - 0.9966) < 0.001);

  const constantServer = new Uint16Array(16).fill(100);
  const variedClient = new Uint16Array(16).fill(50);
  variedClient[0] = 70;
  const constantComparison = compareGrids(variedClient, constantServer, {
    grid: 4,
  });
  assert.equal(constantComparison.correlation, null);
  assert.equal(constantComparison.affine.slope, null);
  assert.equal(constantComparison.exact, 0);
});

test('RF-W079 frozen inputs and real audit close the static coordinate-semantics verdict', () => {
  const audit = referenceBundle.audit;
  assert.equal(audit.schema, RF_W079_SCHEMA);
  assert.equal(audit.status, RF_W079_STATUS);
  assert.equal(audit.statusReason, RF_W079_STATUS_REASON);
  assert.equal(audit.staticOnly, true);
  assert.equal(audit.runtimeClaim, false);
  assert.equal(audit.productChangesApplied, false);
  assert.equal(audit.terrainAvailable, false);
  assert.equal(audit.promotionAllowed, false);
  assert.equal(audit.uniqueTransformProven, false);
  assert.equal(validateRawTerrainAudit(audit), true);

  assert.equal(audit.byteFacts.clientRaw220.nonZeroCells, 65_596);
  assert.equal(audit.byteFacts.clientRaw220.distinctValues, 859);
  assert.equal(audit.byteFacts.serverHeight220.nonZeroCells, 65_536);
  assert.equal(audit.byteFacts.clientRaw320.nonZeroCells, 18_582);
  assert.equal(audit.byteFacts.clientRaw320.distinctValues, 110);
  assert.equal(audit.byteFacts.serverHeight320.distinctValues, 1);
  assert.equal(audit.byteFacts.serverHeight320.topValues[0].value, 14_906);

  assert.equal(audit.maskGeometry.client220Core.width, 256);
  assert.equal(audit.maskGeometry.client220Core.height, 256);
  assert.equal(audit.maskGeometry.client220Core.outsideNonZero, 60);
  assert.equal(audit.maskGeometry.translation.deltaX, 384);
  assert.equal(audit.maskGeometry.translation.deltaY, 384);
  assert.equal(audit.maskGeometry.translation.coreMaskJaccard, 1);
  assert.equal(audit.maskGeometry.rotate180PlusOne.coreMaskJaccard, 1);
  assert.equal(audit.maskGeometry.translation.values.exact, 5);
  assert.equal(audit.maskGeometry.translation.values.within2, 11);
  assert.equal(audit.maskGeometry.rotate180PlusOne.values.exact, 1);
  assert.equal(audit.maskGeometry.rotate180PlusOne.values.within2, 7);
  assert.ok(audit.maskGeometry.translation.values.correlation > 0.72);
  assert.ok(audit.maskGeometry.rotate180PlusOne.values.correlation < -0.46);

  assert.equal(audit.d4Matrices.zone220.length, 8);
  assert.equal(audit.d4Matrices.zone320.length, 8);
  assert.ok(Math.max(...audit.d4Matrices.zone220.map((row) => row.exact)) <= 2);
  assert.ok(Math.max(...audit.d4Matrices.zone220.map((row) => row.within2)) <= 8);
  assert.ok(audit.d4Matrices.zone320.every(
    (row) => row.exact === 0 && row.within2 === 0,
  ));

  assert.equal(
    audit.heightCandidateScan.clientRaw220.highestCorrelation.fileName,
    'height200.raw',
  );
  assert.equal(
    audit.heightCandidateScan.clientRaw220.topRows[1].fileName,
    'height205.raw',
  );
  assert.equal(
    audit.provenanceDiagnostics.zone220
      .height200Height205IdenticalOnRaw220Support.exactRatio,
    1,
  );
  assert.equal(
    audit.heightCandidateScan.clientRaw320.highestCorrelation.fileName,
    'height300.raw',
  );
  assert.equal(
    audit.provenanceDiagnostics.zone320.height300Offset257.exact,
    16_790,
  );
  assert.equal(audit.provenanceDiagnostics.zone320.height300Offset257.total, 18_582);

  const le220 = audit.endiannessChecks.find(
    (row) => row.label === 'v220→height200 direct: LE-client / LE-server',
  );
  const swapped220 = audit.endiannessChecks.find(
    (row) => row.label === 'v220→height200 direct: swapped-client / LE-server',
  );
  assert.ok(le220.correlation > 0.999);
  assert.ok(swapped220.correlation < 0);
  assert.ok(swapped220.meanAbsolute > le220.meanAbsolute * 100);

  assert.equal(
    audit.samplerContract.indexExpression,
    'floor(clientX) * grid + floor(clientY)',
  );
  assert.match(audit.samplerContract.indexOrder, /^x-major/u);
  assert.equal(
    audit.provenanceDiagnostics.zoneIdentityContext.sameAabbPairs
      .zone200And220.same,
    true,
  );
  assert.equal(
    audit.provenanceDiagnostics.zoneIdentityContext.sameAabbPairs
      .zone300And320.same,
    true,
  );
  assert.equal(
    audit.provenanceDiagnostics.zoneIdentityContext.zone7.autorun.zoneId,
    7,
  );
  assert.equal(
    audit.provenanceDiagnostics.frozenBaseline.w074.zones.every(
      (row) => row.status === 'BLOCKED' && row.terrainAvailable === false,
    ),
    true,
  );
});

test('RF-W079 report, manifest and validation reject invariant or digest tampering', () => {
  const audit = referenceBundle.audit;
  const report = referenceBundle.reportText;
  assert.equal(report, renderRawTerrainAuditReport(audit));
  assert.match(report, /# RF-W079/u);
  assert.match(report, /x-major/u);
  assert.match(report, /90\.36%/u);
  assert.match(report, /BLOCKED/u);

  assert.equal(referenceBundle.manifest.schema, RF_W079_MANIFEST_SCHEMA);
  assert.equal(referenceBundle.manifest.files.length, 2);
  assert.deepEqual(
    referenceBundle.manifest.files.map((entry) => entry.name),
    ['audit.json', 'report.md'],
  );
  assert.equal(
    referenceBundle.manifest.files[0].sha256,
    sha256(Buffer.from(stableJson(audit), 'utf8')),
  );
  assert.equal(
    validateRawTerrainAuditManifest(referenceBundle.manifest, {
      'audit.json': referenceBundle.files['audit.json'],
      'report.md': referenceBundle.files['report.md'],
    }),
    true,
  );

  const promoted = structuredClone(audit);
  promoted.terrainAvailable = true;
  assert.throws(() => validateRawTerrainAudit(promoted), /fail-closed/u);

  const promotedTransform = structuredClone(audit);
  promotedTransform.uniqueTransformProven = true;
  assert.throws(() => validateRawTerrainAudit(promotedTransform), /fail-closed/u);

  const malformedD4 = structuredClone(audit);
  malformedD4.d4Matrices.zone320[0].exact = 1;
  assert.throws(() => validateRawTerrainAudit(malformedD4), /唯一匹配/u);

  const tamperedManifest = structuredClone(referenceBundle.manifest);
  tamperedManifest.files[0].sha256 = '0'.repeat(64);
  assert.throws(
    () => validateRawTerrainAuditManifest(tamperedManifest, {
      'audit.json': referenceBundle.files['audit.json'],
      'report.md': referenceBundle.files['report.md'],
    }),
    /指纹不匹配/u,
  );
});

test('RF-W079 indoor and autorun parsers close original metadata anchors', () => {
  const indoor = parseIndoorText(
    Buffer.from(
      '220 -4000 5500 1000 10500 641\n320 25000 25000 30000 30000 641\n',
      'latin1',
    ),
  );
  assert.equal(indoor.length, 2);
  assert.equal(indoor[0].zoneId, '220');
  assert.equal(indoor[1].gridSize, 641);
  assert.throws(() => parseIndoorText(Buffer.from('220 1 2 3\n')), /格式无效/u);

  const autorun = parseAutorunZone7(
    Buffer.from(
      'PORT="-p 46007"\nFLAGS="-z 7"\n./zoned7 $FLAGS $PORT -l syslog.46007 2>&1\n',
      'utf8',
    ),
  );
  assert.equal(autorun.zoneId, 7);
  assert.equal(autorun.flagsLine, 'FLAGS="-z 7"');
  assert.throws(() => parseAutorunZone7(Buffer.from('FLAGS="-z 8"')), /缺少/u);
});

test('RF-W079 write/readback/verify is exact-set, deterministic and tamper-evident', () => {
  const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-w079-'));
  const options = { ...defaults, outputDirectory };
  try {
    const written = writeRfW079Bundle(options);
    assert.equal(written.mode, 'write');
    assert.deepEqual(
      fs.readdirSync(outputDirectory).sort(),
      [...RF_W079_OUTPUT_NAMES].sort(),
    );
    for (const name of RF_W079_OUTPUT_NAMES) {
      assert.deepEqual(
        fs.readFileSync(path.join(outputDirectory, name)),
        referenceBundle.files[name],
      );
    }

    const verified = verifyRfW079Bundle(options);
    assert.equal(verified.mode, 'verify');
    assert.equal(verified.audit.status, RF_W079_STATUS);
    assert.equal(verified.manifest.files.length, 2);

    fs.appendFileSync(path.join(outputDirectory, 'audit.json'), '\n');
    assert.throws(() => verifyRfW079Bundle(options), /不一致/u);

    fs.copyFileSync(
      path.join(outputDirectory, 'audit.json'),
      path.join(outputDirectory, 'audit.bad.json'),
    );
    fs.writeFileSync(
      path.join(outputDirectory, 'audit.json'),
      referenceBundle.files['audit.json'],
    );
    assert.throws(() => verifyRfW079Bundle(options), /exact-set/u);
  } finally {
    removeSafeTestDirectory(outputDirectory);
  }
});

test('RF-W079 audit fails closed before writing when a pinned input is missing', () => {
  const missingPath = path.join(
    os.tmpdir(),
    `rf-w079-missing-${process.pid}-${Date.now()}.json`,
  );
  assert.equal(fs.existsSync(missingPath), false);
  assert.throws(
    () => generateRfW079Bundle({ ...defaults, e122File: missingPath }),
    /缺失/u,
  );
});

test('RF-W079 pure analyzer rejects mismatched dense blocks and malformed grids', () => {
  assert.throws(
    () => summarizeGrid(new Uint16Array(10), RF_W079_GRID),
    /641×641/u,
  );
  assert.throws(
    () => compareGrids(
      new Uint16Array(RF_W079_GRID * RF_W079_GRID),
      new Uint16Array(RF_W079_GRID * RF_W079_GRID),
      { transform: 'unknown' },
    ),
    /未知 D4/u,
  );
  assert.equal(analyzeRawTerrainAudit instanceof Function, true);
  assert.equal(createRawTerrainAuditManifest instanceof Function, true);
});
