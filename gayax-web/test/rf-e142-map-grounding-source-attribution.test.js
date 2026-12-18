import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e142-map-grounding-source-attribution.mjs',
);
const expectedOutputNames = [
  'acceptance-contract.json',
  'binary-source-geometry-contract.json',
  'environment-candidate-matrix.json',
  'evidence.json',
  'manifest.json',
  'zone-attribution-matrix.json',
];
const expectedMetadata = {
  evidenceId: 'E142',
  round: 104,
  date: '2026-12-19',
  issue: 107,
  routeKey: 'RR-06+RR-07+RR-02',
  status: 'static-attribution-complete-runtime-open',
  staticOnly: true,
  runtimeClaim: false,
};

let temporaryRoot;
let baselineDirectory;
let firstResult;
let firstHashes;
let artifacts;

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E142_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
  });
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
}

function hashDirectory(directory) {
  return Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    sha256(fs.readFileSync(path.join(directory, name))),
  ]));
}

function copyBaseline(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, { recursive: true });
  return target;
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e142-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  firstResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstResult.status,
    0,
    `baseline write failed\nstdout=${firstResult.stdout}\nstderr=${firstResult.stderr}`,
  );
  assert.equal(firstResult.stderr, '');
  firstHashes = hashDirectory(baselineDirectory);
  artifacts = {
    acceptance: readJson('acceptance-contract.json'),
    binary: readJson('binary-source-geometry-contract.json'),
    environment: readJson('environment-candidate-matrix.json'),
    evidence: readJson('evidence.json'),
    manifest: readJson('manifest.json'),
    zone: readJson('zone-attribution-matrix.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E142 six JSON artifacts share fixed metadata and exact static boundaries', () => {
  for (const fileName of expectedOutputNames) {
    const document = readJson(fileName);
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.equal(document[key], expected, `${fileName}: ${key}`);
    }
    assert.equal(typeof document.schema, 'string');
    assert.equal(document.schemaVersion, 1);
  }
  assert.equal(artifacts.acceptance.assertionSummary.failed, 0);
  assert.equal(
    artifacts.acceptance.assertionSummary.total,
    artifacts.acceptance.assertions.length,
  );
  assert.equal(
    artifacts.acceptance.assertionSummary.uniqueIds,
    artifacts.acceptance.assertions.length,
  );
  assert.deepEqual(
    artifacts.evidence.summary.preSerializationAssertionSummary,
    artifacts.acceptance.assertionSummary,
  );
  assert.deepEqual(
    artifacts.manifest.assertionCounts.beforeSerialization,
    artifacts.acceptance.assertionSummary,
  );
  assert.equal(artifacts.evidence.rawTobAggregate.fileCount, 39);
  assert.equal(artifacts.evidence.rawTobAggregate.recordCount, 14_455);
  assert.equal(artifacts.evidence.rawTobAggregate.bytes, 462_560);
  assert.equal(
    artifacts.evidence.rawTobAggregate.aggregateSha256,
    'b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa',
  );
  assert.equal(artifacts.evidence.rawTobAggregate.archiveRecordMismatchCount, 0);
  assert.equal(Object.keys(artifacts.evidence.inputs).length, 17);
  assert.equal(Object.keys(artifacts.evidence.screenshots).length, 7);
  assert.equal(Object.keys(artifacts.evidence.workspaceSources).length, 11);
  assert.equal(artifacts.evidence.sourceAnchors.length, 23);
  assert.equal(
    artifacts.evidence.sourceAnchors.every((anchor) => anchor.passed === true),
    true,
  );
});

test('E142 active17 matrix enumerates all zones and keeps eleven interiors null', () => {
  const expectedActive = [
    '120', '121', '122', '131', '199',
    '220', '221', '222', '299', '320',
    '321', '322', '399', '410', '499',
    '520', '599',
  ];
  const expectedUnaudited = [
    '120', '121', '122', '131',
    '220', '221', '222',
    '320', '321', '322',
    '520',
  ];
  const expectedAudited = ['199', '299', '399', '410', '499', '599'];
  const { zone } = artifacts;
  assert.deepEqual(zone.coverage.activeZoneIds, expectedActive);
  assert.deepEqual(zone.coverage.auditedMappedZoneIds, expectedAudited);
  assert.deepEqual(
    zone.coverage.explicitlyUnauditedActiveInteriorIds,
    expectedUnaudited,
  );
  assert.equal(zone.coverage.activeZoneCount, 17);
  assert.equal(zone.coverage.auditedMappedZoneCount, 6);
  assert.equal(zone.coverage.explicitlyUnauditedActiveInteriorCount, 11);
  assert.equal(zone.coverage.unauditedCountsRepresentZero, false);
  assert.equal(zone.zones.length, 17);

  const auditedRows = zone.zones.filter((row) => row.mappedBaselineZone);
  const unauditedRows = zone.zones.filter(
    (row) => row.auditStatus === 'explicitly-unaudited-active-interior',
  );
  assert.deepEqual(auditedRows.map((row) => row.zoneId), expectedAudited);
  assert.deepEqual(unauditedRows.map((row) => row.zoneId), expectedUnaudited);
  assert.equal(
    unauditedRows.every(
      (row) => row.counts === null && row.w029Probes === null,
    ),
    true,
  );
  assert.deepEqual(
    auditedRows.map((row) => [
      row.zoneId,
      row.counts.checked,
      row.counts.bridgeRelated,
      row.counts.floating,
      row.counts.terrainPenetration,
      row.counts.unevenSupport,
      row.counts.groundingMismatch,
      row.counts.boundsOverlap,
      row.counts.rawExceptionsOutsideMapped,
      row.w029Probes.count,
    ]),
    [
      ['199', 4_475, 17, 21, 955, 663, 1_017, 143, 12, 4],
      ['299', 3_758, 15, 16, 806, 564, 920, 214, 4, 2],
      ['399', 1_612, 9, 14, 645, 526, 759, 68, 7, 0],
      ['410', 30, 0, 4, 0, 4, 8, 6, 0, 0],
      ['499', 2_474, 8, 12, 1_405, 1_381, 1_632, 88, 0, 0],
      ['599', 524, 3, 13, 175, 97, 222, 90, 0, 1],
    ],
  );
  assert.equal(
    auditedRows.reduce((total, row) => total + row.counts.checked, 0),
    12_873,
  );
  assert.equal(
    auditedRows.every((row) => row.w029Probes.confirmedVisibleDefects === 0),
    true,
  );
});

test('E142 environment, overlap, NPC, patrol and raw candidate populations are exact', () => {
  const { environment } = artifacts;
  assert.deepEqual(environment.scope.environmentTriggerCounts, {
    floating: 80,
    terrainPenetration: 3_986,
    unevenSupport: 3_235,
    groundingMismatch: 4_558,
    boundsOverlap: 609,
    bridgeRelated: 52,
  });
  assert.deepEqual(environment.environmentMismatch.classifications, {
    'web-transform-drift': 3_675,
    'source-geometry-design': 883,
    unknown: 0,
  });
  assert.deepEqual(
    environment.environmentMismatch.policyCounts,
    {
      'terrain-anchored-origin': 3_675,
      'source-elevation-authoritative': 883,
    },
  );
  assert.deepEqual(
    environment.environmentMismatch.anchoredSourceTypeCounts,
    { 0: 1_444, 3: 278, 4: 118, 7: 1_835 },
  );
  assert.deepEqual(
    environment.environmentMismatch.sourceElevationAssetClassCounts,
    { bridge: 52, building: 552, 'environment-group': 279 },
  );

  const deltas = environment.environmentMismatch.terrainDelta;
  assert.deepEqual(
    {
      count: deltas.mappedScatterVegetationPopulation.count,
      within: deltas.mappedScatterVegetationPopulation.withinTolerance0_0005,
      above0_01: deltas.mappedScatterVegetationPopulation.above0_01,
      above1: deltas.mappedScatterVegetationPopulation.above1,
      above3: deltas.mappedScatterVegetationPopulation.above3,
      above10: deltas.mappedScatterVegetationPopulation.above10,
      max: deltas.mappedScatterVegetationPopulation.maxAbsoluteDelta,
      maxId: deltas.mappedScatterVegetationPopulation.maxInstanceId,
    },
    {
      count: 11_775,
      within: 547,
      above0_01: 10_879,
      above1: 9_216,
      above3: 6_734,
      above10: 3_233,
      max: 313.9696,
      maxId: '199:s:z102:383',
    },
  );
  assert.deepEqual(
    {
      ...deltas.mismatchAnchoredSubset.thresholdCounts,
      max: deltas.mismatchAnchoredSubset.maxAbsoluteDelta,
    },
    {
      withinTolerance0_0005: 56,
      above0_01: 3_377,
      above1: 3_170,
      above3: 2_629,
      above10: 1_240,
      max: 247.767,
    },
  );
  assert.deepEqual(
    {
      ...deltas.mismatchSourceElevationSubset.thresholdCounts,
      max: deltas.mismatchSourceElevationSubset.maxAbsoluteDelta,
    },
    {
      withinTolerance0_0005: 9,
      above0_01: 873,
      above1: 821,
      above3: 727,
      above10: 433,
      max: 638.4876,
    },
  );

  assert.equal(environment.boundsOverlap.total, 609);
  assert.equal(environment.boundsOverlap.confirmedVisibleDefects, 0);
  assert.deepEqual(environment.boundsOverlap.byPairClass, {
    'bridge|bridge': 3,
    'bridge|building': 9,
    'bridge|environment-group': 7,
    'building|building': 330,
    'building|environment-group': 24,
    'environment-group|environment-group': 236,
  });
  assert.deepEqual(
    {
      groups: environment.npcOver10.groups,
      compared: environment.npcOver10.compared,
      activeCompared: environment.npcOver10.activeCompared,
      exact: environment.npcOver10.exact,
      within1: environment.npcOver10.within1,
      between1And10: environment.npcOver10.between1And10,
      over10: environment.npcOver10.over10,
      policyCounts: environment.npcOver10.policyCounts,
    },
    {
      groups: 15_075,
      compared: 15_075,
      activeCompared: 13_870,
      exact: 2_504,
      within1: 13_358,
      between1And10: 661,
      over10: 1_056,
      policyCounts: {
        'no-mob-or-non-npc': 1,
        'radius-zero-table-z': 804,
        'sampled-land-terrain-z': 159,
        'sampled-water-table-z': 92,
      },
    },
  );
  assert.equal(environment.patrolOver10.pathCount, 126);
  assert.equal(environment.patrolOver10.nodeCount, 1_310);
  assert.equal(environment.patrolOver10.over10, 4);
  assert.deepEqual(
    environment.patrolOver10.outlierPaths[0].staticOutlierSerials,
    [2, 3, 4, 5],
  );
  assert.equal(
    environment.patrolOver10.outlierPaths[0].spawnGroup.tableZ,
    265.247,
  );
  assert.equal(
    environment.patrolOver10.outlierPaths[0].spawnGroup.radius,
    0,
  );
  assert.deepEqual(environment.rawExceptions.counts, {
    environmentOutOfBounds: 9,
    scatterOutOfBounds: 2,
    scatterUnresolved: 8,
    vegetationUnresolved: 4,
  });
  assert.equal(environment.rawExceptions.total, 23);
  assert.equal(environment.rawExceptions.mappedRecordIntersectionCount, 0);
});

test('E142 binary contract retracts E131 label and pins raw coordinate versus grass-family paths', () => {
  const { binary } = artifacts;
  assert.deepEqual(
    {
      peOffset: binary.peImage.peOffset,
      machine: binary.peImage.machine,
      sectionCount: binary.peImage.sectionCount,
      optionalHeaderSize: binary.peImage.optionalHeaderSize,
      optionalMagic: binary.peImage.optionalMagic,
      imageBase: binary.peImage.imageBase,
    },
    {
      peOffset: '0x00000148',
      machine: '0x014c',
      sectionCount: 5,
      optionalHeaderSize: 224,
      optionalMagic: '0x010b',
      imageBase: '0x00400000',
    },
  );
  assert.equal(binary.codeSpans.length, 16);
  assert.equal(binary.rawAnchors.length, 10);
  assert.equal(binary.callAnchors.length, 17);
  assert.equal(binary.tableBootstrap.tables.length, 6);

  const correction = binary.correction;
  assert.equal(correction.id, 'E88-COR-04');
  assert.equal(correction.priorClaim.span.bytes, 822);
  assert.equal(
    correction.priorClaim.span.sha256,
    '33dced4578c43fe3439015095a7748fcac961717e93f4c493d7e076b1dfbf911',
  );
  assert.equal(correction.priorClaim.span.roleRetracted, true);
  assert.equal(correction.correctedClaim.functionSpan.bytes, 832);
  assert.equal(
    correction.correctedClaim.functionSpan.sha256,
    '1ee133e0a93b04c4f59a3b591a3b9223ab1e8a654e76b05166a011e0ac61bb2a',
  );
  assert.equal(
    correction.correctedClaim.familyWrite.sha256,
    '7a09cb27cbe24c2cb302c564570e68565d343790d7cacc519f3f69d9c80f740e',
  );
  assert.equal(
    correction.correctedClaim.familyWriteCallWindow.sha256,
    'df355ce03b94c5b17398747071b6a8fe8724a4c4f399cba0fa42d9ace400328d',
  );
  assert.equal(
    correction.correctedClaim.familyReadA.sha256,
    '3ddda04f07864b02901060c216db7dcacac6065191ff63170405ad11e4072431',
  );
  assert.equal(
    correction.correctedClaim.familyReadB.sha256,
    '366c7c73a1a8935f3bfe76af3e467d1345d5b5585319e3a5a0d42b52d843719a',
  );
  assert.deepEqual(
    correction.correctedClaim.reachability.directCallSites,
    {
      'FUN_0057ac10->FUN_0057bd70': ['0x0057adf3'],
      'FUN_0057bd70->FUN_0057bbe0': ['0x0057c19d', '0x0057c314'],
      'FUN_0057bbe0->FUN_0057cc70': ['0x0057bd54'],
      'FUN_0057cc70->FUN_00424720': ['0x0057cdb8', '0x0057ce87'],
      'FUN_0057cc70->FUN_00581850': ['0x0057cdf3', '0x0057cec2'],
      'FUN_00582f90->FUN_00581850': [],
      'FUN_00583220->FUN_00581850': [],
    },
  );
  assert.equal(
    correction.correctedClaim.grassDetailPath.text,
    'Data/zone/%03d/grass%04d%04d.raw',
  );

  const { loaderA, loaderB, type7Path, conclusion } =
    binary.rawTobLoaderCoordinateFlow;
  assert.deepEqual(loaderA.destinationFields, ['+0x50', '+0x54', '+0x58']);
  assert.deepEqual(loaderB.destinationFields, ['+0x50', '+0x54', '+0x58']);
  assert.equal(loaderA.rawXyzCopy.id, 'rawLoaderAXyzCopy');
  assert.equal(loaderB.rawXyzCopy.id, 'rawLoaderBXyzCopy');
  assert.deepEqual(loaderA.directTerrainSamplerCalls, []);
  assert.deepEqual(loaderB.directTerrainSamplerCalls, []);
  assert.deepEqual(type7Path.directTerrainSamplerCalls, []);
  assert.equal(type7Path.targetCall.target, '0x005749f0');
  assert.equal(conclusion.rawSourceCoordinatesDirectlyCopied, true);
  assert.equal(conclusion.ordinaryLoaderCallsTerrainSampler, false);
  assert.equal(conclusion.grassFamilyMetadataCallsTerrainSampler, true);

  const fixture = binary.currentWebTransformPolicy.deterministicFixture;
  assert.deepEqual(fixture.sourceElevation.placement, {
    scale: 0.05,
    groundOffset: 0,
    collisionApplied: false,
    terrainAnchored: false,
    elevationAuthoritative: true,
    rotationAuthoritative: true,
  });
  assert.equal(fixture.sourceElevation.matrix[13], 12);
  assert.deepEqual(fixture.anchoredTerrain.placement, {
    scale: 0.05,
    groundOffset: 2,
    collisionApplied: false,
    terrainAnchored: true,
    elevationAuthoritative: false,
    rotationAuthoritative: true,
  });
  assert.equal(fixture.anchoredTerrain.matrix[13], 50.099998);
});

test('E142 W029 links remain fixed-frame screening with zero visible defect proof', () => {
  const { environment, evidence } = artifacts;
  const screening = environment.w029FixedFrameScreening;
  assert.equal(screening.probes.length, 7);
  assert.equal(screening.links['zone199-spawn-building-overlap'].targetPresent, true);
  assert.equal(screening.links['zone199-bridge-ge-bridge05'].targetPresent, true);
  assert.equal(screening.links['zone199-npc-land-1991328'].targetPresent, true);
  assert.equal(screening.links['zone199-npc-radius-zero-1991158'].targetPresent, true);
  assert.equal(screening.links['zone299-spawn-building-fence'].targetPresent, true);
  assert.equal(screening.links['zone299-bridge-titanbridge02'].targetPresent, true);
  assert.equal(screening.links['zone599-patrol-5990310'].targetPresent, true);
  assert.equal(
    screening.probes.every(
      (probe) => probe.classification.confirmedVisibleDefect === false,
    ),
    true,
  );
  assert.equal(
    screening.probes.every(
      (probe) => (
        probe.screenshot.width === 1_440
        && probe.screenshot.height === 900
        && probe.screenshot.bytes > 0
      ),
    ),
    true,
  );
  assert.equal(screening.scope.naturalTraversalClaimed, false);
  assert.equal(screening.scope.productSourceModified, false);
  assert.equal(evidence.w029Evidence.summary.confirmedVisibleDefects, 0);
  assert.equal(evidence.w029Evidence.summary.heightPivotChangesAuthorized, 0);
  assert.equal(evidence.w029Evidence.probes.length, 7);
});

test('E142 manifest self-exclusion, assertion ledger and six-file exact set are coherent', () => {
  const { acceptance, evidence, manifest } = artifacts;
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.readbackContract.checkedFileCount, 6);
  assert.equal(manifest.readbackContract.manifestIncludesSelf, false);
  assert.equal(manifest.readbackContract.outputsExcludeManifestHash, true);
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    expectedOutputNames.filter((name) => name !== 'manifest.json'),
  );
  assert.deepEqual(
    manifest.assertionCounts.beforeSerialization,
    acceptance.assertionSummary,
  );
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    acceptance.assertionSummary,
  );

  const manifestHash = sha256(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json')),
  );
  for (const name of expectedOutputNames) {
    const raw = fs.readFileSync(path.join(baselineDirectory, name), 'utf8');
    assert.equal(raw.endsWith('\n'), true);
    assert.equal(/[ \t]+$/mu.test(raw), false);
    assert.doesNotThrow(() => JSON.parse(raw));
    if (name !== 'manifest.json') {
      assert.equal(raw.includes(manifestHash), false);
    }
  }
  assert.deepEqual(
    evidence.residuals.map((residual) => residual.id),
    [
      'E142-R01',
      'E142-R02',
      'E142-R03',
      'E142-R04',
      'E142-R05',
      'E142-R06',
      'E142-R07',
      'E142-R08',
    ],
  );
  assert.equal(
    evidence.residuals.every((residual) => residual.status === 'open'),
    true,
  );
});

test('E142 consecutive writes are deterministic and no-arg mode is byte-exact readback-only', () => {
  const secondResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    secondResult.status,
    0,
    `second write failed\nstdout=${secondResult.stdout}\nstderr=${secondResult.stderr}`,
  );
  assert.equal(secondResult.stderr, '');
  assert.equal(secondResult.stdout, firstResult.stdout);
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);

  const readbackResult = runVerifier([], baselineDirectory);
  assert.equal(
    readbackResult.status,
    0,
    `readback failed\nstdout=${readbackResult.stdout}\nstderr=${readbackResult.stderr}`,
  );
  assert.equal(readbackResult.stderr, '');
  const readback = JSON.parse(readbackResult.stdout);
  assert.equal(readback.mode, 'readback');
  assert.equal(readback.assertions.failed, 0);
  assert.equal(readback.assertions.uniqueIds, readback.assertions.total);
  assert.equal(readback.readback.checked, 6);
  assert.equal(readback.readback.matched, 6);
  assert.deepEqual(readback.readback.mismatches, []);
  assert.deepEqual(
    readback.files,
    Object.fromEntries(expectedOutputNames.map((name) => {
      const raw = fs.readFileSync(path.join(baselineDirectory, name));
      const text = raw.toString('utf8');
      return [
        name,
        {
          bytes: raw.length,
          lines: text.endsWith('\n')
            ? text.split('\n').length - 1
            : text.split('\n').length,
          sha256: sha256(raw),
        },
      ];
    })),
  );
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);
});

test('E142 exact-set readback rejects missing, extra, tampered, directory and junction entries', () => {
  const missing = copyBaseline('missing');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  const missingResult = runVerifier([], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /"reason": "missing"/u);

  const extra = copyBaseline('extra');
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  const extraResult = runVerifier([], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /pre-write output shape violation/u);

  const tampered = copyBaseline('tampered');
  const contractPath = path.join(tampered, 'acceptance-contract.json');
  const contractText = fs.readFileSync(contractPath, 'utf8');
  fs.writeFileSync(
    contractPath,
    contractText.replace('"schema"', '"Schema"'),
    'utf8',
  );
  const tamperedResult = runVerifier([], tampered);
  assert.equal(tamperedResult.status, 1);
  assert.match(tamperedResult.stderr, /"reason": "byte-mismatch"/u);

  const directoryEntry = copyBaseline('directory-entry');
  fs.unlinkSync(path.join(directoryEntry, 'zone-attribution-matrix.json'));
  fs.mkdirSync(path.join(directoryEntry, 'zone-attribution-matrix.json'));
  const directoryResult = runVerifier([], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /pre-write output shape violation/u);

  const linkedOutput = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    baselineDirectory,
    linkedOutput,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedResult = runVerifier([], linkedOutput);
    assert.equal(linkedResult.status, 1);
    assert.match(
      linkedResult.stderr,
      /output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedOutput);
  }
});
