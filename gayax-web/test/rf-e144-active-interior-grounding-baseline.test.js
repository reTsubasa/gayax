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
  'verify-e144-active-interior-grounding-baseline.mjs',
);
const e142ZoneMatrixPath = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e142-map-grounding-source-attribution',
  'zone-attribution-matrix.json',
);
const expectedOutputNames = [
  'acceptance-contract.json',
  'active-interior-coverage-matrix.json',
  'evidence.json',
  'grounding-candidate-matrix.json',
  'manifest.json',
  'source-transform-contract.json',
];
const expectedSchemas = {
  'acceptance-contract.json':
    'gayax.e144.active-interior-grounding-baseline-contract.v1',
  'active-interior-coverage-matrix.json':
    'gayax.e144.active-interior-coverage-matrix.v1',
  'evidence.json':
    'gayax.e144.active-interior-grounding-baseline-evidence.v1',
  'grounding-candidate-matrix.json':
    'gayax.e144.grounding-candidate-matrix.v1',
  'manifest.json':
    'gayax.e144.active-interior-grounding-baseline-manifest.v1',
  'source-transform-contract.json':
    'gayax.e144.source-transform-contract.v1',
};
const expectedMetadata = {
  evidenceId: 'E144',
  round: 111,
  date: '2026-12-19',
  issue: 111,
  routeKey: 'RR-06+RR-07+RR-02',
  status: 'static-baseline-complete-runtime-open',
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
      GAYAX_E144_OUTPUT_DIR: outputDirectory,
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

function ledgerHash(entries) {
  return sha256(Buffer.from(JSON.stringify(entries), 'utf8'));
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e144-'));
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
    coverage: readJson('active-interior-coverage-matrix.json'),
    evidence: readJson('evidence.json'),
    grounding: readJson('grounding-candidate-matrix.json'),
    manifest: readJson('manifest.json'),
    source: readJson('source-transform-contract.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E144 six JSON artifacts share fixed metadata, inputs and assertion ledger', () => {
  for (const fileName of expectedOutputNames) {
    const document = readJson(fileName);
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.equal(document[key], expected, `${fileName}: ${key}`);
    }
    assert.equal(document.schema, expectedSchemas[fileName]);
    assert.equal(document.schemaVersion, 1);
  }

  const { acceptance, evidence, manifest } = artifacts;
  assert.equal(acceptance.assertionSummary.failed, 0);
  assert.equal(acceptance.assertionSummary.passed, 49_759);
  assert.equal(acceptance.assertionSummary.total, 49_759);
  assert.equal(acceptance.assertionSummary.uniqueIds, 49_759);
  assert.equal(acceptance.assertions.length, 49_759);
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    acceptance.assertionSummary,
  );
  assert.deepEqual(manifest.assertionSummary, acceptance.assertionSummary);
  assert.deepEqual(
    manifest.assertionCounts.beforeSerialization,
    acceptance.assertionSummary,
  );
  assert.equal(
    ledgerHash(acceptance.assertions),
    ledgerHash(evidence.assertions),
  );
  assert.equal(
    ledgerHash(acceptance.assertions),
    ledgerHash(manifest.assertions),
  );

  assert.equal(Object.keys(evidence.inputs).length, 80);
  assert.equal(Object.keys(evidence.supplementalInputs).length, 2);
  assert.equal(Object.keys(evidence.workspaceSources).length, 14);
  assert.equal(evidence.sourceAnchors.length, 14);
  assert.equal(evidence.sourceAnchors.every((anchor) => (
    anchor.passed === true
  )), true);
  assert.equal(Object.keys(evidence.screenshots).length, 11);
  assert.deepEqual(evidence.inputSummary, {
    primaryInputCount: 80,
    supplementalInputCount: 2,
    primaryInputBytes: 227_346_965,
    supplementalInputBytes: 1_129_473,
    totalInputBytes: 228_476_438,
  });
  assert.deepEqual(
    evidence.sourceTransformEvidence.resources,
    artifacts.source.resources,
  );
});

test('E144 source-transform contract pins identity, resources, terrain and transforms', () => {
  const { source } = artifacts;
  const identity = source.identityAuthorityContract;
  assert.deepEqual(identity.canonicalSceneIds, [
    '120', '121', '131', '220', '221', '222', '320', '321', '520',
  ]);
  assert.deepEqual(identity.activeInteriorIds, [
    '120', '121', '122', '131', '220', '221', '222',
    '320', '321', '322', '520',
  ]);
  assert.deepEqual(identity.activeZoneIds, [
    '120', '121', '122', '131', '199', '220', '221', '222',
    '299', '320', '321', '322', '399', '410', '499', '520', '599',
  ]);
  assert.deepEqual(identity.aliases, { 122: '222', 322: '222' });
  assert.deepEqual(identity.serverOnlyShadowIds, ['420']);
  assert.equal(identity.authority.overlay420.shadowRecord.recordKind, 'shadow');

  assert.deepEqual(source.resources.canonicalTextureTotals, {
    referencedSourceTextures: 180,
    usedTextures: 172,
    runtimeTextures: 180,
    referencedSourceTextureFileCount: 180,
    usedTextureFileCount: 172,
  });
  assert.deepEqual(source.resources.activeRouteTotals, {
    routeCount: 11,
    canonicalSceneCount: 9,
    aliasRouteCount: 2,
    primitiveCount: 12_226,
    vertexCount: 1_075_832,
    triangleCount: 751_446,
    usedTextureCount: 184,
    referencedSourceTextureCount: 194,
    runtimeTextureCount: 194,
  });
  assert.equal(source.resources.canonicalResources.length, 9);
  assert.equal(
    source.resources.canonicalResources.reduce(
      (sum, row) => sum + row.primitiveCount,
      0,
    ),
    12_000,
  );
  assert.equal(source.resources.auxiliaryNifNames.length, 2);
  assert.equal(source.resources.rawNames.length, 8);
  assert.equal(source.resources.bridgeTokenInventory.tokenMatchCount, 0);

  assert.equal(source.indoorContract.rowCount, 10);
  assert.deepEqual(source.indoorContract.missingActiveInteriorIds, ['120', '520']);
  assert.equal(source.indoorContract.includesShadow420, true);
  assert.deepEqual(source.terrain.serverTerrainPresentIds, [
    '121', '122', '131', '221', '222', '321', '322',
  ]);
  assert.deepEqual(source.terrain.serverTerrainMissingIds, [
    '120', '220', '320', '520',
  ]);
  assert.deepEqual(source.terrain.clientTerrainRegisteredIds, ['100', '410']);
  assert.equal(source.terrain.perZone.every((row) => (
    row.clientTerrain === null && row.clientTerrainPresent === false
  )), true);

  const transform = source.transform;
  assert.equal(transform.scale, 0.05);
  assert.equal(transform.sourceToWorldRatio, 20);
  assert.deepEqual(transform.axisSigns, [1, 1, -1]);
  assert.equal(transform.reflectionAxis, 'z');
  assert.equal(transform.determinantSign, -1);
  assert.equal(transform.placementSource, 'web-replica-presentation-fit');
  assert.equal(transform.precision, 'B-inferred/presentation-only');
  assert.equal(transform.authoritativeCollision, false);
  assert.deepEqual(transform.translationFormula, {
    x: '-serverBounds.minX',
    y: '-serverOrigin.z',
    z: '-serverBounds.minY',
  });
  assert.deepEqual(transform.elevationFormula, {
    preOrigin: 'abs(elevation*0.05 - nearestSourceY*0.05)',
    renderedWorld:
      'abs(elevation*0.05 - (nearestSourceY*0.05 - serverOrigin.z))',
  });
  assert.equal(transform.perZone.length, 11);
  assert.deepEqual(
    transform.perZone.find((row) => row.zoneId === '120').boundsOverflow,
    { minX: 33.1875, maxX: 13.940039, minZ: 723.6395, maxZ: 0 },
  );
  assert.equal(
    transform.perZone
      .filter((row) => row.zoneId !== '120')
      .every((row) => Object.values(row.boundsOverflow).every(
        (value) => value === 0,
      )),
    true,
  );
  assert.deepEqual(source.historicalBoundaries.e131.summary.wiredSceneIds, [
    '120', '220', '320', '520',
  ]);
  assert.deepEqual(
    source.historicalBoundaries.e131.summary.activeMainScenePendingIds,
    ['121', '131', '221', '222', '321'],
  );
});

test('E144 grounding matrix pins TOB, footprint, type4 and bridge facts', () => {
  const { grounding } = artifacts;
  assert.deepEqual(grounding.tob.totals, {
    allRecordCount: 1_183,
    knownLayoutRecordCount: 904,
    validInBoundsRecordCount: 899,
    invalidCoordinateRecordCount: 5,
    unknownTypeRecordCount: 279,
    knownTypeIds: [0, 1, 2, 3, 4, 6, 7],
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
  });
  assert.deepEqual(
    grounding.tob.invalidRecords.map((row) => [
      row.zoneId, row.recordIndex, row.type, row.id,
    ]),
    [
      ['120', 0, 2, 26],
      ['121', 0, 3, 248],
      ['221', 0, 3, 204],
      ['320', 0, 3, 251],
      ['321', 0, 4, 69],
    ],
  );
  assert.equal(grounding.tob.perZone.length, 9);
  assert.equal(
    grounding.tob.perZone.find((row) => row.zoneId === '131')
      .finiteInBoundsRecordCount,
    0,
  );

  const footprint = grounding.footprintScreening;
  assert.equal(footprint.overlap.total, 2_760);
  assert.deepEqual(footprint.overlap.byZone, {
    120: 2_153,
    121: 121,
    131: 0,
    220: 228,
    221: 58,
    222: 0,
    320: 29,
    321: 160,
    520: 11,
  });
  assert.deepEqual(footprint.overlap.byPairClass, {
    '2|2': 56,
    '2|3': 677,
    '2|4': 33,
    '3|3': 1_811,
    '3|4': 172,
    '4|4': 11,
  });
  assert.equal(footprint.overflow.total, 10);
  assert.deepEqual(footprint.overflow.rows.map((row) => (
    `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
  )), [
    '120:8:3:111',
    '120:11:2:31',
    '120:278:3:83',
    '121:112:4:17',
    '121:113:3:171',
    '121:114:4:17',
    '121:115:3:171',
    '321:21:3:206',
    '321:89:3:206',
    '321:90:3:206',
  ]);
  assert.equal(footprint.overlap.confirmedVisibleDefects, 0);

  assert.equal(grounding.type4AndSpecials.nonModernType4RecordCount, 64);
  assert.equal(grounding.type4AndSpecials.exactE88Join, true);
  assert.deepEqual(grounding.type4AndSpecials.byZone, {
    120: 17,
    121: 24,
    221: 13,
    321: 10,
  });
  assert.equal(Object.keys(grounding.type4AndSpecials.bySpecial).length, 15);
  assert.equal(grounding.semanticBridgeProjection.value, null);
  assert.equal(grounding.semanticBridgeProjection.status, 'blocked');
  assert.equal(
    grounding.semanticBridgeProjection.blocker,
    'canonical-model-json-and-specials-table-contain-no-bridge-semantic-token',
  );
  assert.equal(grounding.semanticBridgeProjection.tokenMatchCount, 0);
});

test('E144 NPC, patrol and W023 evidence preserve null blockers and runtime-open boundaries', () => {
  const { grounding } = artifacts;
  assert.deepEqual(grounding.npcGrounding.totals, {
    groups: 1_554,
    groupsWithMobs: 1_536,
    mobRows: 5_879,
    radiusZeroGroups: 983,
    comparedGroups: 1_289,
    comparedGroupsWithMobs: 1_289,
    exact: 17,
    within1Inclusive: 1_258,
    within1Exclusive: 1_241,
    between1And10: 14,
    over10: 17,
    floatingCandidates: 20,
    embeddedCandidates: 1,
    missingTerrainGroups: 265,
    missingTerrainGroupsWithMobs: 247,
    outlierPolicyCounts: {
      'radius-zero-table-z': 16,
      'sampled-land-terrain-z': 1,
    },
  });
  assert.deepEqual(
    grounding.npcGrounding.terrainMissingRows.map((row) => [
      row.zoneId,
      row.observedPopulation.groups,
      row.observedPopulation.groupsWithMobs,
      row.comparison,
      row.blocker,
    ]),
    [
      ['120', 82, 77, null, 'server-terrain-missing'],
      ['220', 99, 94, null, 'server-terrain-missing'],
      ['320', 58, 53, null, 'server-terrain-missing'],
      ['520', 26, 23, null, 'server-terrain-missing'],
    ],
  );
  assert.equal(grounding.npcGrounding.outlierRows.length, 17);

  assert.deepEqual(grounding.patrolGrounding.totals, {
    pathCount: 59,
    nodeCount: 301,
    spawnGroupReferenceCount: 64,
    comparedNodes: 301,
    missingTerrainNodes: 0,
    exact: 1,
    over10: 1,
  });
  const outlier = grounding.patrolGrounding.outlierRows[0];
  assert.deepEqual(
    {
      zoneId: outlier.zoneId,
      patrolPathId: outlier.patrolPathId,
      serial: outlier.serial,
      localX: outlier.localX,
      localY: outlier.localY,
      tableZ: outlier.tableZ,
      terrainZ: outlier.terrainZ,
      terrainMinusTableZ: outlier.terrainMinusTableZ,
    },
    {
      zoneId: '221',
      patrolPathId: 2_210_000,
      serial: 8,
      localX: 2_064.76,
      localY: 4_175.47,
      tableZ: -263.8,
      terrainZ: -369.428523,
      terrainMinusTableZ: -105.628523,
    },
  );
  const path3210005 = grounding.patrolGrounding.path3210005;
  assert.deepEqual({
    zoneId: path3210005.zoneId,
    patrolPathId: path3210005.patrolPathId,
    nodeCount: path3210005.nodeCount,
    spawnGroupReferenceCount: path3210005.spawnGroupReferenceCount,
    nodes: path3210005.nodes.length,
  }, {
    zoneId: '321',
    patrolPathId: 3_210_005,
    nodeCount: 2,
    spawnGroupReferenceCount: 0,
    nodes: 2,
  });
  assert.deepEqual(grounding.patrolGrounding.unreferencedPaths, [{
    zoneId: '321',
    patrolPathId: 3_210_005,
    nodeCount: 2,
    spawnGroupReferenceCount: 0,
  }]);

  const w023 = grounding.w023FixedFrameEvidence;
  assert.equal(w023.status, 'passed');
  assert.equal(w023.assertionCount, 10);
  assert.equal(Object.values(w023.assertions).every(Boolean), true);
  assert.equal(w023.serverErrors.length, 0);
  assert.equal(w023.screenshotCount, 11);
  assert.equal(w023.allScreenshots1440x900, true);
  assert.equal(w023.confirmedVisibleDefects, 0);
  assert.equal(Object.keys(w023.screenshots).length, 11);
  assert.equal(Object.values(w023.screenshots).every((entry) => (
    entry.width === 1_440
    && entry.height === 900
    && entry.confirmedVisibleDefects === 0
  )), true);
  assert.deepEqual(w023.zones['131'].historicalSequence, {
    observation:
      'zone-131 diagnostic sequence preserves 40 preceding zone-121 asset requests before 35 zone-131 asset requests',
    precedingZoneId: '121',
    precedingRequestCount: 40,
    currentZoneId: '131',
    currentRequestCount: 35,
    preservedAsFrozenSequence: true,
    classifiedAsE144Defect: false,
    runtimeReuseInterpretation:
      'E144 does not infer cross-navigation browser cache/reuse semantics from this ordered diagnostic array',
  });
});

test('E144 merged 17-row coverage preserves E142 rows and adds 11 interior baselines', () => {
  const { coverage } = artifacts;
  assert.equal(coverage.zones.length, 17);
  assert.deepEqual(coverage.zones.map((row) => row.zoneId), [
    '120', '121', '122', '131', '199', '220', '221', '222',
    '299', '320', '321', '322', '399', '410', '499', '520', '599',
  ]);
  const mappedIds = ['199', '299', '399', '410', '499', '599'];
  const interiorIds = [
    '120', '121', '122', '131', '220', '221', '222',
    '320', '321', '322', '520',
  ];
  assert.deepEqual(
    coverage.zones
      .filter((row) => row.mappedBaselineZone === true)
      .map((row) => row.zoneId),
    mappedIds,
  );
  assert.deepEqual(
    coverage.zones
      .filter((row) => (
        row.auditStatus
          === 'audited-active-interior-static-baseline-runtime-open'
      ))
      .map((row) => row.zoneId),
    interiorIds,
  );
  assert.deepEqual(
    coverage.zones
      .filter((row) => interiorIds.includes(row.zoneId))
      .map((row) => [
        row.zoneId,
        row.counts.npc.observedPopulation.groups,
        row.counts.npc.comparison?.compared ?? null,
        row.counts.tob.layoutRecordCount,
        row.counts.tob.validRecordCount,
        row.counts.footprint.overlapCount,
        row.counts.footprint.overflowCount,
        row.counts.type4SpecialsReferenceCount,
      ]),
    [
      ['120', 82, null, 408, 407, 2_153, 3, 17],
      ['121', 188, 188, 137, 136, 121, 4, 24],
      ['122', 57, 57, 0, 0, 0, 0, 0],
      ['131', 249, 249, 0, 0, 0, 0, 0],
      ['220', 99, null, 98, 98, 228, 0, 0],
      ['221', 351, 351, 70, 69, 58, 0, 13],
      ['222', 57, 57, 0, 0, 0, 0, 0],
      ['320', 58, null, 27, 26, 29, 0, 0],
      ['321', 330, 330, 152, 151, 160, 3, 10],
      ['322', 57, 57, 0, 0, 0, 0, 0],
      ['520', 26, null, 12, 12, 11, 0, 0],
    ],
  );

  const e142ZoneMatrix = JSON.parse(
    fs.readFileSync(e142ZoneMatrixPath, 'utf8'),
  );
  for (const zoneId of mappedIds) {
    assert.deepEqual(
      coverage.zones.find((row) => row.zoneId === zoneId),
      e142ZoneMatrix.zones.find((row) => row.zoneId === zoneId),
    );
    assert.equal(
      coverage.rowProvenance[zoneId].copiedUnchangedFromE142,
      true,
    );
  }
  assert.deepEqual(coverage.e142BaselinePreservation.mismatchSplit, {
    'web-transform-drift': 3_675,
    'source-geometry-design': 883,
    unknown: 0,
    total: 4_558,
  });
  assert.deepEqual(coverage.aggregate.canonicalResourceTotals, {
    primitives: 12_000,
    vertices: 1_048_758,
    triangles: 727_206,
    referencedSourceTextures: 180,
    usedTextures: 172,
    runtimeTextures: 180,
  });
  assert.equal(coverage.aggregate.semanticBridgeProjection.value, null);
  assert.equal(coverage.aggregate.npc.missingTerrainGroups, 265);
  assert.equal(coverage.aggregate.w023.confirmedVisibleDefects, 0);
});

test('E144 manifest self-exclusion, outputs and residual identity remain coherent', () => {
  const { acceptance, evidence, manifest } = artifacts;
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
    evidence.residuals.map((residual) => residual.id),
    [
      'E144-R01', 'E144-R02', 'E144-R03', 'E144-R04',
      'E144-R05', 'E144-R06', 'E144-R07', 'E144-R08',
    ],
  );
  assert.equal(
    evidence.residuals.every((residual) => residual.status === 'open'),
    true,
  );
  assert.deepEqual(
    manifest.residualSummary.map((residual) => residual.id),
    evidence.residuals.map((residual) => residual.id),
  );
  assert.equal(manifest.readonlyBoundary.staticOnly, true);
  assert.equal(manifest.readonlyBoundary.runtimeClaim, false);
  assert.equal(acceptance.readonlyBoundary.e131E142E143OrW023Modified, false);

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
});

test('E144 consecutive writes are deterministic and no-arg mode is byte-exact readback-only', () => {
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
  assert.equal(readback.preSerializationAssertions.total, 49_759);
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

test('E144 exact-set readback rejects missing, extra, tampered, directory and junction entries', () => {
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
  fs.unlinkSync(path.join(directoryEntry, 'grounding-candidate-matrix.json'));
  fs.mkdirSync(path.join(directoryEntry, 'grounding-candidate-matrix.json'));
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
