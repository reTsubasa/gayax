import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACTIVE_ZONE_IDS,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E183Error,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PARENT_ZONE_IDS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  RESIDUAL_SPECS,
  ROUND,
  SOURCE_ANCHOR_SPECS,
  VERIFIER_SCRIPT_RELATIVE_PATH,
  VERIFIER_TEST_RELATIVE_PATH,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  inspectOutputDirectory,
  isCombinedZone,
  lineCount,
  parseCliArguments,
  parseClientZonesText,
  parseIndoorText,
  rejectUnsafeOutputShape,
  resolveClientSelectorZoneId,
  resolveServerPositionZoneId,
  resolveServerSplitZoneId,
  resolveWebActiveSplitZoneId,
  getPlayerSplitZoneId,
  roundTo,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedFiles,
  worldPointToClientChunk,
  writeArtifactsAtomically,
} from '../scripts/verify-e183-zone49-complete-contract.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  ...VERIFIER_SCRIPT_RELATIVE_PATH.split('/'),
);
const testPath = fileURLToPath(import.meta.url);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function bufferIdentity(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function fileIdentity(filePath) {
  return bufferIdentity(fs.readFileSync(filePath));
}

function outputIdentities(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
}

function outputBuffers(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

function runCli(args, outputDirectory, { explicitDirectory = false } = {}) {
  const cliArguments = explicitDirectory
    ? [...args, outputDirectory]
    : args;
  const environmentDirectory = explicitDirectory
    ? path.join(temporaryRoot, 'env-must-be-ignored')
    : outputDirectory;
  return spawnSync(process.execPath, [verifierPath, ...cliArguments], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E183_OUTPUT_DIR: environmentDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(
    result.stderr,
    new RegExp(`E183Error: ${code}`, 'u'),
  );
}

function copyOutput(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function workspaceSiblingNoise(directory) {
  const parent = path.dirname(directory);
  const baseName = path.basename(directory);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e183-stage-')
    || entry.startsWith(`${baseName}.gayax-e183-backup-`)
  ));
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    try {
      fs.rmdirSync(linkPath);
    } catch {
      fs.rmSync(linkPath, { recursive: false, force: true });
    }
  }
}

function parseStdout(result) {
  return JSON.parse(result.stdout);
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e183-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  baselineRun = runCli(['--write'], baselineDirectory);
  assert.equal(baselineRun.status, 0, baselineRun.stderr);
  baselineHashes = outputIdentities(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e183-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E183 serialization, parsing, resolver geometry and frozen metadata stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(roundTo(-0.0000000001), 0);
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E183');
  assert.equal(ROUND.round, 171);
  assert.equal(ROUND.issue, 181);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07']);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'zone49-master-matrix.json',
    'large-zone-composition.json',
    'teleport-interaction-layer-graph.json',
    'reachability-and-orientation-audit.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 6));
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, OUTPUT_NAMES.length);
  assert.equal(OUTPUT_LOGICAL_ROOT, 'gayax-web/output/reverse-e183-zone49-complete-contract');
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(repoRoot, 'gayax-web', 'output', 'reverse-e183-zone49-complete-contract'),
  );
  assert.equal(INPUT_PINS.length, 40);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 40);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 40);
  const pinned = verifyPinnedFiles();
  assert.equal(pinned.length, 40);
  assert.ok(pinned.every((row) => row.matched === true));

  const pinnedBuffers = Object.fromEntries(
    INPUT_PINS.map((pin) => [
      pin.id,
      fs.readFileSync(
        path.join(repoRoot, ...(pin.snapshotPath ?? pin.path).split('/')),
      ),
    ]),
  );
  const clientRecords = parseClientZonesText(
    pinnedBuffers['client-zones-text'],
  );
  assert.equal(clientRecords.length, 49);
  assert.equal(new Set(clientRecords.map((row) => row.id)).size, 49);
  assert.deepEqual(
    clientRecords
      .filter((row) => ACTIVE_ZONE_IDS.includes(row.id))
      .map((row) => row.id)
      .sort((left, right) => left - right),
    [...ACTIVE_ZONE_IDS],
  );
  assert.equal(clientRecords.find((row) => row.id === 499).selectorEligible, true);
  assert.equal(clientRecords.find((row) => row.id === 599).yMin, 1006);
  assert.equal(clientRecords.find((row) => row.id === 420).selectorEligible, false);
  assert.equal(clientRecords.find((row) => row.id === 107).zeroArea, true);

  const indoor = parseIndoorText(pinnedBuffers['client-indoor-text']);
  assert.equal(indoor.rowCount, 10);
  assert.deepEqual(indoor.zoneIds, [
    '121', '131', '122', '221', '220',
    '320', '222', '321', '322', '420',
  ]);

  assert.deepEqual(worldPointToClientChunk(0, 0), {
    chunkX: 1000,
    chunkY: 1000,
  });
  assert.equal(isCombinedZone(499), true);
  assert.equal(isCombinedZone(490), true);
  assert.equal(isCombinedZone(489), false);
  assert.equal(isCombinedZone(599), true);

  const splitRows = [
    {
      zoneId: 400,
      typeMask: 0,
      bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
    },
    {
      zoneId: 410,
      typeMask: 5,
      bounds: { minX: 50, minY: 50, maxX: 150, maxY: 150 },
    },
  ];
  assert.equal(resolveServerSplitZoneId(splitRows, 499, 10, 10), 400);
  assert.equal(resolveServerSplitZoneId(splitRows, 499, 100, 100), 400);
  assert.equal(resolveServerSplitZoneId(splitRows, 499, 150, 150), 410);
  assert.equal(resolveServerSplitZoneId(splitRows, 499, 151, 151), 499);
  assert.equal(
    resolveWebActiveSplitZoneId(splitRows, 499, 10, 10),
    499,
  );
  assert.equal(
    resolveWebActiveSplitZoneId(splitRows, 499, 100, 100),
    410,
  );
  assert.equal(getPlayerSplitZoneId(splitRows, 499, 10, 10), 400);
  assert.equal(getPlayerSplitZoneId(splitRows, 400, 10, 10), 400);
  assert.equal(resolveServerPositionZoneId(splitRows, 410, 20, 20), 410);
  assert.equal(resolveServerPositionZoneId(splitRows, 400, 101, 101), 410);
  assert.equal(resolveServerPositionZoneId(splitRows, 400, 20, 20), 400);

  const selectorRows = [
    {
      id: 400,
      runtimeFlags: 2,
      xMin: 0,
      yMin: 0,
      xMaxExclusive: 2,
      yMaxExclusive: 2,
    },
    {
      id: 401,
      runtimeFlags: 2,
      xMin: 0,
      yMin: 0,
      xMaxExclusive: 2,
      yMaxExclusive: 2,
    },
    {
      id: 402,
      runtimeFlags: 1,
      xMin: 2,
      yMin: 2,
      xMaxExclusive: 4,
      yMaxExclusive: 4,
    },
  ];
  assert.equal(resolveClientSelectorZoneId(selectorRows, 0, 0), 400);
  assert.equal(resolveClientSelectorZoneId(selectorRows, 1, 1), 400);
  assert.equal(resolveClientSelectorZoneId(selectorRows, 2, 0), 0);
  assert.equal(resolveClientSelectorZoneId(selectorRows, 2, 2), 0);

  assert.equal(Object.keys(SOURCE_ANCHOR_SPECS).length, 8);
  assert.equal(PARENT_ZONE_IDS.length, 5);
  assert.equal(RESIDUAL_SPECS.length, 10);
  assert.equal(SOURCE_ANCHOR_SPECS['source-map-zone-authority'].length, 8);
});

test('E183 recomputation closes 49 zones, graphs, resources, terrain and interaction layers', () => {
  const documents = baselineArtifacts.contentDocuments;
  const evidence = documents['evidence.json'];
  const master = documents['zone49-master-matrix.json'];
  const large = documents['large-zone-composition.json'];
  const teleport = documents['teleport-interaction-layer-graph.json'];
  const reachability = documents['reachability-and-orientation-audit.json'];
  const implementation = documents['implementation-contract.json'];

  assert.deepEqual(master.partition, {
    active: 17,
    clientNameOnlyPlaceholder: 2,
    legacySplit: 29,
    serverOnlyShadow: 1,
  });
  assert.deepEqual(master.activeRoles, {
    interiors: 11,
    parents: 5,
    standalone: 1,
  });
  assert.deepEqual(master.zoneDataCoverage, {
    coveredClientCount: 47,
    extraServerZoneIds: [3, 4, 5, 6, 7, 8, 99, 205],
    missingClientZoneIds: [1, 107],
    tableRowCount: 55,
  });
  const zone420 = master.rows.find((row) => row.numericId === 420);
  assert.equal(zone420.zoneData.present, true);
  assert.equal(zone420.zoneData.bounds.area, 25000000);
  assert.equal(zone420.resources.direct.mainNifPresent, true);
  assert.equal(zone420.resources.direct.rawPresent, true);
  assert.equal(zone420.spawnGroups.rawCount, 0);

  assert.equal(large.splitResolverComparison.comparedRowCount, 47);
  assert.equal(large.splitResolverComparison.parityRowCount, 4);
  assert.deepEqual(
    large.splitResolverComparison.parityZoneIds,
    [122, 322, 410, 420],
  );
  assert.equal(large.splitResolverComparison.divergentRowCount, 43);
  assert.equal(large.splitResolverComparison.parentFallbackRowCount, 25);
  assert.equal(large.splitResolverComparison.activeCandidateRowCount, 18);
  assert.equal(large.selectorFixtures.length, 7);
  assert.deepEqual(large.selectorAudit.ineligibleZoneIds, [
    107, 120, 121, 131, 122, 220, 221, 222,
    320, 321, 322, 420, 520,
  ]);
  assert.deepEqual(large.selectorAudit.zone599Correction.rawRegionCounts, {
    500: 100,
    501: 100,
    599: 200,
  });
  assert.deepEqual(large.selectorAudit.zone599Correction.correctedRegionCounts, {
    500: 100,
    501: 100,
    502: 100,
    503: 100,
  });
  assert.equal(large.mapComposition.legacyWorldCount, 6);
  assert.equal(large.mapComposition.legacyWorldBaseMapLayerCount, 30);
  assert.equal(large.mapComposition.canonical499.canonicalLayerCount, 11);
  assert.equal(large.mapComposition.canonical499.canonicalCoverageRatio, 0.5);
  assert.equal(large.seamAudit.seam407To410.png.mismatchRatio, 2.35);
  assert.equal(large.seamAudit.seam407To410.dds.mismatchRatio, 2.47);

  const rawGraph = reachability.graphReachability.rawGraph;
  assert.equal(rawGraph.nodeCount, 50);
  assert.equal(rawGraph.nodeZoneIds.includes(201), false);
  assert.equal(rawGraph.componentCount, 7);
  assert.deepEqual(rawGraph.components[0], [1, 2]);
  assert.equal(
    reachability.graphReachability.reachabilitySpotlights[201].count,
    0,
  );
  assert.equal(
    reachability.graphReachability.reachabilitySpotlights[201].rawGraphNode,
    false,
  );
  assert.equal(
    reachability.graphReachability.legacyClaimAudit.recomputedReachableCount,
    16,
  );
  assert.equal(
    reachability.graphReachability.legacyClaimAudit.claimAccepted,
    false,
  );
  assert.deepEqual(
    reachability.graphReachability.activeRawGraph.components,
    [
      [
        120, 121, 122, 131, 199, 220, 221, 222,
        299, 320, 321, 322, 399, 499, 520, 599,
      ],
      [410],
    ],
  );
  assert.equal(
    reachability.graphReachability.webActiveGraph.undirectedEdgeCount,
    18,
  );

  assert.equal(teleport.zoningPointTable.rawRowCount, 110);
  assert.equal(teleport.zoningPointTable.edgeClassCounts['active-to-active'], 34);
  assert.equal(teleport.zoningPointTable.edgeClassCounts['legacy-to-legacy'], 56);
  assert.equal(teleport.portal.rawRowCount, 42);
  assert.equal(teleport.portal.destinationZoneCount, 25);
  assert.equal(teleport.portal.unconsumedRowCount, 36);
  assert.deepEqual(teleport.portal.radiusZeroRows, [
    { area: 0, destinationZoneId: 100, portalId: 100 },
  ]);
  assert.equal(teleport.gates.gateCount, 36);
  assert.equal(teleport.gates.runtimeOpenComponentCount, 216);
  assert.equal(teleport.gates.renderedCount, 0);
  assert.equal(teleport.doorEvent.failedJoinRowCount, 2);
  assert.equal(teleport.doorEvent.missingJoinEdgeCount, 3);
  assert.equal(teleport.doorEvent.fullyMatchedObjectSpawnRows, 2376);
  assert.equal(teleport.doorEvent.eventRuntime.allSpawnGroupEventIdZero, true);
  assert.deepEqual(
    teleport.tickets.rows.map((row) => row.zpid).sort((a, b) => a - b),
    [111, 112],
  );

  assert.equal(reachability.resourceCatalog.infoArchive.entryCount, 39);
  assert.equal(reachability.resourceCatalog.etcArchive.entryCount, 66);
  assert.equal(reachability.heightAudit.serverNaturalClientRowFlipped.exactCount, 404694);
  assert.equal(reachability.heightAudit.serverNaturalClientNatural.exactCount, 223539);
  assert.equal(
    reachability.heightAudit.zone499SliceAgainstServer410Row640.offset1280ExactCount,
    641,
  );
  assert.equal(reachability.heightAudit.v420RawVsServer410Uint16.exactCount, 0);
  assert.equal(reachability.spawnSummary.totalRows, 32069);
  assert.equal(reachability.spawnSummary.activeTotal, 16629);
  assert.equal(reachability.spawnSummary.legacyTotal, 15440);

  assert.equal(implementation.residualCount, 10);
  assert.equal(implementation.runtimeOpenCount, 10);
  assert.equal(implementation.runtimeClosedCount, 0);
  assert.equal(implementation.allResidualsOpen, true);
  assert.deepEqual(
    implementation.residualIds,
    Array.from(
      { length: 10 },
      (_, index) => `E183-R${String(index + 1).padStart(2, '0')}`,
    ),
  );

  assert.equal(evidence.totals.clientZoneCount, 49);
  assert.equal(evidence.totals.inputPinCount, 40);
  assert.equal(evidence.totals.runtimeOpenResidualCount, 10);
  assert.equal(baselineArtifacts.invariants.assertions.total, 60);
  assert.equal(baselineArtifacts.invariants.assertions.passed, 60);
  assert.equal(baselineArtifacts.invariants.assertions.failed, 0);
  assert.equal(baselineArtifacts.invariants.assertions.uniqueIds, 60);
  const invariantIds = baselineArtifacts.invariants.results.map((row) => row.id);
  assert.equal(new Set(invariantIds).size, invariantIds.length);
  assert.ok(invariantIds.every((id) => /^E183-A\d{3}-[a-z0-9-]+$/u.test(id)));
  assert.deepEqual(baselineArtifacts.derived, {
    exactSetFiles: 7,
    gateRows: 36,
    largeZoneFamilies: 5,
    matrixRows: 49,
    openResiduals: 10,
    portalRows: 42,
    zoningPointRows: 110,
  });
});

test('E183 manifest self-excludes its hash and binds six content files plus input pins', () => {
  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.hashAlgorithm, 'sha256');
  assert.equal(manifest.fileCount, 7);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  for (const name of CONTENT_OUTPUT_NAMES) {
    const expected = bufferIdentity(baselineArtifacts.expectedBuffers[name]);
    assert.deepEqual(manifest.files[name], {
      kind: 'content-json',
      ...expected,
    });
    assert.deepEqual(manifest.files[name], {
      kind: 'content-json',
      ...baselineHashes[name],
    });
  }
  assert.equal(manifest.inputPinCount, 40);
  assert.equal(
    manifest.inputPinsSha256,
    sha256(stableJson(baselineArtifacts.inputPins)),
  );
  assert.equal(manifest.assertions.total, 60);
  assert.equal(manifest.assertions.uniqueIds, 60);
  assert.equal(manifest.assertionIds.length, 60);
  assert.deepEqual(
    manifest.assertions,
    baselineArtifacts.invariants.assertions,
  );

  const manifestText = baselineArtifacts.expectedTexts['manifest.json'];
  assert.equal(
    manifestText.includes(baselineHashes['manifest.json'].sha256),
    false,
  );
  assert.equal(manifestText.endsWith('\n'), true);
  assert.equal(manifestText.includes('\r'), false);
  for (const name of OUTPUT_NAMES) {
    const text = baselineArtifacts.expectedTexts[name];
    assert.equal(text.endsWith('\n'), true, name);
    assert.equal(text.includes('\r'), false, name);
    assert.doesNotThrow(() => assertNoSecretPatterns(text, name));
  }
  assert.deepEqual(
    verifyManifestDocument(
      manifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
    ),
    {
      assertionCount: 60,
      contentFileCount: 6,
      inputPinCount: 40,
      matched: true,
    },
  );
});

test('E183 two writes are byte-stable, exact-set and free of sibling noise', () => {
  const secondDirectory = path.join(temporaryRoot, 'second-write');
  const secondRun = runCli(['--write'], secondDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.equal(secondRun.stderr, '');
  const firstPayload = parseStdout(baselineRun);
  const secondPayload = parseStdout(secondRun);
  assert.equal(firstPayload.mode, 'write');
  assert.equal(secondPayload.mode, 'write');
  assert.equal(firstPayload.outputSource, 'environment');
  assert.equal(secondPayload.outputSource, 'environment');
  assert.deepEqual(firstPayload.files, secondPayload.files);
  assert.deepEqual(firstPayload.assertions, secondPayload.assertions);
  assert.deepEqual(outputIdentities(secondDirectory), baselineHashes);
  assert.deepEqual(outputBuffers(secondDirectory), outputBuffers(baselineDirectory));
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  assert.deepEqual(
    fs.readdirSync(secondDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  assert.deepEqual(workspaceSiblingNoise(secondDirectory), []);
  assert.equal(firstPayload.readback.checked, 7);
  assert.equal(firstPayload.readback.matched, 7);
  assert.equal(firstPayload.readback.manifestSelfExcluded, true);
  assert.equal(firstPayload.manifest.sha256, baselineHashes['manifest.json'].sha256);
  assert.equal(firstPayload.manifest.bytes, baselineHashes['manifest.json'].bytes);
  assert.equal(firstPayload.manifest.lines, baselineHashes['manifest.json'].lines);
});

test('E183 CLI supports no-arg verify, explicit arguments, environment directory and strict invalid flags', () => {
  const environmentDirectory = path.join(temporaryRoot, 'cli-env');
  assert.deepEqual(
    parseCliArguments([], { GAYAX_E183_OUTPUT_DIR: environmentDirectory }),
    {
      mode: '--verify',
      outputDirectory: path.resolve(environmentDirectory),
      outputSource: 'environment',
    },
  );
  assert.deepEqual(parseCliArguments([], {}), {
    mode: '--verify',
    outputDirectory: path.resolve(DEFAULT_OUTPUT_DIRECTORY),
    outputSource: 'default',
  });
  const explicitDirectory = path.join(temporaryRoot, 'cli-explicit');
  assert.deepEqual(
    parseCliArguments(
      ['--write', explicitDirectory],
      { GAYAX_E183_OUTPUT_DIR: environmentDirectory },
    ),
    {
      mode: '--write',
      outputDirectory: path.resolve(explicitDirectory),
      outputSource: 'argument',
    },
  );
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.equal(assertSupportedArguments(['--verify', 'some-dir']), '--verify');
  assert.equal(assertSupportedArguments(['--write', 'some-dir']), '--write');
  for (const invalidArguments of [
    ['--help'],
    ['--audit'],
    ['--verify', '--write'],
    ['--write', '--verify'],
    ['--verify', 'one', 'two'],
    ['--write', ''],
    ['--write', '-option'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalidArguments),
      (error) => (
        error instanceof E183Error
        && error.code === 'unsupported-arguments'
      ),
    );
  }

  const noArgRun = runCli([], baselineDirectory);
  assert.equal(noArgRun.status, 0, noArgRun.stderr);
  assert.equal(parseStdout(noArgRun).mode, 'readback');
  assert.equal(parseStdout(noArgRun).outputSource, 'environment');

  const envVerifyRun = runCli(['--verify'], baselineDirectory);
  assert.equal(envVerifyRun.status, 0, envVerifyRun.stderr);
  assert.equal(parseStdout(envVerifyRun).mode, 'readback');

  const explicitVerifyRun = runCli(
    ['--verify'],
    baselineDirectory,
    { explicitDirectory: true },
  );
  assert.equal(explicitVerifyRun.status, 0, explicitVerifyRun.stderr);
  assert.equal(parseStdout(explicitVerifyRun).mode, 'readback');
  assert.equal(parseStdout(explicitVerifyRun).outputSource, 'argument');

  const explicitWriteTarget = path.join(temporaryRoot, 'explicit-write');
  const explicitWriteRun = runCli(
    ['--write'],
    explicitWriteTarget,
    { explicitDirectory: true },
  );
  assert.equal(explicitWriteRun.status, 0, explicitWriteRun.stderr);
  assert.equal(parseStdout(explicitWriteRun).mode, 'write');
  assert.equal(parseStdout(explicitWriteRun).outputSource, 'argument');
  assert.deepEqual(outputIdentities(explicitWriteTarget), baselineHashes);
  assert.equal(fs.existsSync(path.join(temporaryRoot, 'env-must-be-ignored')), false);

  for (const invalidArguments of [
    ['--audit'],
    ['--verify', '--write'],
    ['--write', 'extra-one', 'extra-two'],
  ]) {
    const result = runCli(invalidArguments, baselineDirectory);
    assertCliFailure(result, 'unsupported-arguments');
  }
});

test('E183 output gates reject missing, extra, directory, file root, symlink and junction entries', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;
  const expectedBuffers = baselineArtifacts.expectedBuffers;

  const absentDirectory = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absentDirectory);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assert.throws(
    () => verifyExpectedOutputs(absentDirectory, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error
      && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], absentDirectory),
    'readback-incomplete',
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-file.txt');
  fs.writeFileSync(fileRoot, 'not a directory\n');
  const fileShape = inspectOutputDirectory(fileRoot);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E183Error
      && error.code === 'output-directory-is-not-a-directory'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], fileRoot),
    'output-directory-is-not-a-directory',
  );

  const missingEntry = copyOutput('missing-entry');
  fs.rmSync(path.join(missingEntry, 'manifest.json'));
  const missingShape = inspectOutputDirectory(missingEntry);
  assert.deepEqual(missingShape.missingExpectedEntries, ['manifest.json']);
  assert.throws(
    () => verifyExpectedOutputs(missingEntry, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error && error.code === 'missing-output-entries'
    ),
  );
  const missingResult = runCli(['--verify'], missingEntry);
  assertCliFailure(missingResult, 'readback-incomplete');
  assert.match(missingResult.stderr, /manifest\.json/u);

  const extraEntry = copyOutput('extra-entry');
  fs.writeFileSync(path.join(extraEntry, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extraEntry);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E183Error && error.code === 'output-shape-violation'
    ),
  );
  const originalEvidence = fs.readFileSync(path.join(extraEntry, 'evidence.json'));
  const extraWriteResult = runCli(['--write'], extraEntry);
  assertCliFailure(extraWriteResult, 'output-shape-violation');
  assert.match(extraWriteResult.stderr, /sentinel\.txt/u);
  assert.deepEqual(
    fs.readFileSync(path.join(extraEntry, 'evidence.json')),
    originalEvidence,
  );
  assert.deepEqual(workspaceSiblingNoise(extraEntry), []);

  const directoryEntry = copyOutput('directory-entry');
  const replacedEntry = path.join(directoryEntry, 'large-zone-composition.json');
  fs.rmSync(replacedEntry);
  fs.mkdirSync(replacedEntry);
  const directoryShape = inspectOutputDirectory(directoryEntry);
  assert.deepEqual(directoryShape.expectedNonRegularEntries, [
    'large-zone-composition.json',
  ]);
  assert.deepEqual(directoryShape.expectedNonRegularEntryDetails, [
    { kind: 'directory', name: 'large-zone-composition.json' },
  ]);
  assert.throws(
    () => rejectUnsafeOutputShape(directoryShape),
    (error) => (
      error instanceof E183Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(directoryEntry, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error
      && error.code === 'non-regular-output-entries'
    ),
  );
  const directoryResult = runCli(['--verify'], directoryEntry);
  assertCliFailure(directoryResult, 'output-shape-violation');
  assert.match(directoryResult.stderr, /large-zone-composition\.json/u);

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedRootShape = inspectOutputDirectory(linkedRoot);
    assert.equal(
      linkedRootShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => rejectUnsafeOutputShape(linkedRootShape),
      (error) => (
        error instanceof E183Error
        && error.code === 'output-directory-is-symlink-or-junction'
      ),
    );
    assertCliFailure(
      runCli(['--verify'], linkedRoot),
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(
      runCli(['--write'], linkedRoot),
      'output-directory-is-symlink-or-junction',
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = copyOutput('linked-leaf');
  const leafPath = path.join(linkedLeaf, 'evidence.json');
  const leafTarget = path.join(temporaryRoot, 'leaf-target');
  fs.rmSync(leafPath);
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    const linkedLeafShape = inspectOutputDirectory(linkedLeaf);
    assert.deepEqual(linkedLeafShape.expectedNonRegularEntryDetails, [
      { kind: 'symlink-or-junction', name: 'evidence.json' },
    ]);
    assert.throws(
      () => verifyExpectedOutputs(linkedLeaf, expectedTexts, expectedBuffers),
      (error) => (
        error instanceof E183Error
        && error.code === 'non-regular-output-entries'
      ),
    );
    const linkedLeafResult = runCli(['--verify'], linkedLeaf);
    assertCliFailure(linkedLeafResult, 'output-shape-violation');
    assert.match(linkedLeafResult.stderr, /evidence\.json/u);
    assertCliFailure(
      runCli(['--write'], linkedLeaf),
      'output-shape-violation',
    );
  } finally {
    removeLink(leafPath);
  }
});

test('E183 output gates reject non-stable JSON, malformed JSON and byte tamper', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;
  const expectedBuffers = baselineArtifacts.expectedBuffers;

  const nonStable = copyOutput('non-stable-json');
  const evidencePath = path.join(nonStable, 'evidence.json');
  const parsed = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
  fs.writeFileSync(evidencePath, `${JSON.stringify(parsed, null, 4)}\n`, 'utf8');
  assert.throws(
    () => verifyExpectedOutputs(nonStable, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error
      && error.code === 'output-content-mismatch'
    ),
  );

  const malformed = copyOutput('malformed-json');
  fs.writeFileSync(
    path.join(malformed, 'implementation-contract.json'),
    '{not-json',
    'utf8',
  );
  assert.throws(
    () => verifyExpectedOutputs(malformed, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error
      && error.code === 'output-content-mismatch'
    ),
  );

  const tampered = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tampered, 'manifest.json'), ' ');
  assert.throws(
    () => verifyExpectedOutputs(tampered, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E183Error
      && error.code === 'output-content-mismatch'
    ),
  );
  const tamperedResult = runCli(['--verify'], tampered);
  assertCliFailure(tamperedResult, 'output-content-mismatch');
  assert.match(tamperedResult.stderr, /manifest\.json/u);
});

test('E183 atomic writer restores the prior directory byte-for-byte on injected failures', () => {
  const target = path.join(temporaryRoot, 'atomic-target');
  const seedRun = runCli(['--write'], target);
  assert.equal(seedRun.status, 0, seedRun.stderr);
  const marker = Buffer.from('\n{"atomicRollbackSentinel":"preserve-exactly"}\n', 'utf8');
  fs.appendFileSync(
    path.join(target, 'implementation-contract.json'),
    marker,
  );
  const oldBuffers = outputBuffers(target);
  const oldHashes = outputIdentities(target);

  for (const failpoint of [
    'after-stage-ready',
    'after-backup',
    'after-switch',
    'after-verify',
  ]) {
    assert.throws(
      () => writeArtifactsAtomically(
        target,
        baselineArtifacts,
        { failpoint },
      ),
      (error) => (
        error instanceof E183Error
        && error.code === 'injected-write-failure'
        && error.message.includes(failpoint)
      ),
    );
    assert.deepEqual(outputBuffers(target), oldBuffers, failpoint);
    assert.deepEqual(outputIdentities(target), oldHashes, failpoint);
    assert.deepEqual(workspaceSiblingNoise(target), [], failpoint);
  }

  assert.throws(
    () => writeArtifactsAtomically(
      target,
      baselineArtifacts,
      {
        hooks: {
          'after-switch': () => {
            throw new Error('injected-hook-failure');
          },
        },
      },
    ),
    /injected-hook-failure/u,
  );
  assert.deepEqual(outputBuffers(target), oldBuffers);
  assert.deepEqual(workspaceSiblingNoise(target), []);

  assert.throws(
    () => writeArtifactsAtomically(
      target,
      baselineArtifacts,
      { failpoint: 'not-a-failpoint' },
    ),
    (error) => (
      error instanceof E183Error
      && error.code === 'unsupported-write-failpoint'
    ),
  );
  assert.deepEqual(outputBuffers(target), oldBuffers);

  writeArtifactsAtomically(target, baselineArtifacts);
  assert.deepEqual(outputIdentities(target), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(target), []);

  const absentTarget = path.join(temporaryRoot, 'atomic-absent');
  assert.throws(
    () => writeArtifactsAtomically(
      absentTarget,
      baselineArtifacts,
      { failpoint: 'after-switch' },
    ),
    (error) => (
      error instanceof E183Error
      && error.code === 'injected-write-failure'
    ),
  );
  assert.equal(fs.existsSync(absentTarget), false);
  assert.deepEqual(workspaceSiblingNoise(absentTarget), []);
});

test('E183 pin drift, invariant mutation and manifest mutation fail closed', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  const fixtureRoot = path.join(
    repoRoot,
    'gayax-web',
    'fixtures',
    'map-source-observation-v1',
  );
  fs.cpSync(
    fixtureRoot,
    path.join(
      pinnedCopyRoot,
      'gayax-web',
      'fixtures',
      'map-source-observation-v1',
    ),
    { recursive: true },
  );
  for (const pin of INPUT_PINS) {
    const source = path.join(
      repoRoot,
      ...(pin.snapshotPath ?? pin.path).split('/'),
    );
    for (const destinationRelative of new Set(
      [pin.path, pin.snapshotPath].filter(Boolean),
    )) {
      const destination = path.join(
        pinnedCopyRoot,
        ...destinationRelative.split('/'),
      );
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(source, destination);
    }
  }
  const copiedPins = verifyPinnedFiles(pinnedCopyRoot, INPUT_PINS);
  assert.equal(copiedPins.length, 40);
  assert.ok(copiedPins.every((row) => row.matched === true));

  const snapshotPin = INPUT_PINS.find(
    (pin) => pin.id === 'source-map-zone-authority',
  );
  const copiedSnapshotPath = path.join(
    pinnedCopyRoot,
    ...snapshotPin.snapshotPath.split('/'),
  );
  const originalSnapshotBuffer = fs.readFileSync(copiedSnapshotPath);
  const mutatedSnapshotBuffer = Buffer.from(originalSnapshotBuffer);
  mutatedSnapshotBuffer[0] ^= 0x01;
  fs.writeFileSync(copiedSnapshotPath, mutatedSnapshotBuffer);
  assert.throws(
    () => verifyPinnedFiles(pinnedCopyRoot, INPUT_PINS),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('historical-snapshot-source-mismatch')
    ),
  );
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('historical-snapshot-source-mismatch')
    ),
  );
  fs.writeFileSync(copiedSnapshotPath, originalSnapshotBuffer);

  const copiedIndexPath = path.join(
    pinnedCopyRoot,
    'gayax-web',
    'fixtures',
    'map-source-observation-v1',
    'snapshot-index.json',
  );
  const originalIndexBuffer = fs.readFileSync(copiedIndexPath);
  const mutatedIndexBuffer = Buffer.from(originalIndexBuffer);
  mutatedIndexBuffer[0] ^= 0x01;
  fs.writeFileSync(copiedIndexPath, mutatedIndexBuffer);
  assert.throws(
    () => verifyPinnedFiles(pinnedCopyRoot, INPUT_PINS),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('historical-snapshot-index-mismatch')
    ),
  );
  fs.writeFileSync(copiedIndexPath, originalIndexBuffer);

  const missingSnapshotRoot = path.join(temporaryRoot, 'missing-snapshot-copy');
  fs.cpSync(
    fixtureRoot,
    path.join(
      missingSnapshotRoot,
      'gayax-web',
      'fixtures',
      'map-source-observation-v1',
    ),
    { recursive: true },
  );
  for (const pin of INPUT_PINS) {
    const destination = path.join(missingSnapshotRoot, ...pin.path.split('/'));
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...(pin.snapshotPath ?? pin.path).split('/')),
      destination,
    );
  }
  fs.rmSync(
    path.join(missingSnapshotRoot, ...snapshotPin.snapshotPath.split('/')),
  );
  assert.throws(
    () => verifyPinnedFiles(missingSnapshotRoot, INPUT_PINS),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('historical-snapshot-file-set-mismatch')
      && error.message.includes(
        'source/e183/gayax-web/src/map-zone-authority.js',
      )
    ),
  );

  const mutationPin = INPUT_PINS.find(
    (pin) => pin.id === 'deployment-zone-list-test',
  );
  const mutatedPinPath = path.join(
    pinnedCopyRoot,
    ...mutationPin.path.split('/'),
  );
  const mutatedPinBuffer = fs.readFileSync(mutatedPinPath);
  mutatedPinBuffer[0] ^= 0x01;
  fs.writeFileSync(mutatedPinPath, mutatedPinBuffer);
  assert.throws(
    () => verifyPinnedFiles(pinnedCopyRoot, INPUT_PINS),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('deployment-zone-list-test')
    ),
  );
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E183Error && error.code === 'input-pin-mismatch'
    ),
  );
  const absentPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(absentPinRoot);
  assert.throws(
    () => verifyPinnedFiles(absentPinRoot, [INPUT_PINS[0]]),
    (error) => (
      error instanceof E183Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('client-zones-text')
      && error.message.includes('ENOENT')
    ),
  );

  const mutatedEvidence = structuredClone(
    baselineArtifacts.contentDocuments['evidence.json'],
  );
  const mutatedMaster = structuredClone(
    baselineArtifacts.contentDocuments['zone49-master-matrix.json'],
  );
  const mutatedLarge = structuredClone(
    baselineArtifacts.contentDocuments['large-zone-composition.json'],
  );
  const mutatedTeleport = structuredClone(
    baselineArtifacts.contentDocuments['teleport-interaction-layer-graph.json'],
  );
  const mutatedReachability = structuredClone(
    baselineArtifacts.contentDocuments['reachability-and-orientation-audit.json'],
  );
  const mutatedImplementation = structuredClone(
    baselineArtifacts.contentDocuments['implementation-contract.json'],
  );
  mutatedEvidence.totals.clientZoneCount = 48;
  mutatedEvidence.sourceAnchors[0].anchors[0].line = 0;
  mutatedMaster.partition.active = 16;
  mutatedLarge.families[0].withinParentSplitPartition.areas['199'] = 0;
  mutatedTeleport.portal.unconsumedRowCount = 35;
  mutatedReachability.graphReachability.reachabilitySpotlights[201].count = 1;
  mutatedReachability.graphReachability.legacyClaimAudit.claimAccepted = true;
  mutatedImplementation.residuals[0].status = 'closed';
  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      zone49MasterMatrix: mutatedMaster,
      largeZoneComposition: mutatedLarge,
      teleportInteractionLayerGraph: mutatedTeleport,
      reachabilityOrientationAudit: mutatedReachability,
      implementationContract: mutatedImplementation,
    }),
    (error) => {
      if (
        !(error instanceof E183Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return [
        'E183-A004-source-anchors',
        'E183-A010-zone49-partition',
        'E183-A018-family-area-partitions',
        'E183-A033-reachability-spotlights-and-legacy-claim',
        'E183-A036-portal-destination-anchors',
        'E183-A054-open-residual-contract',
        'E183-A056-cross-document-totals',
      ].every((id) => error.message.includes(id));
    },
  );

  const mutatedManifest = structuredClone(
    baselineArtifacts.manifestDocument,
  );
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total = 59;
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
    ),
    (error) => (
      error instanceof E183Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-file-evidence.json')
      && error.message.includes('manifest-assertions')
    ),
  );
});

test('E183 secret gate rejects credentials in synthetic and readback content', () => {
  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E183Error
        && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));

  const secretDirectory = copyOutput('secret-output');
  const secretEvidence = structuredClone(
    baselineArtifacts.contentDocuments['evidence.json'],
  );
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secretDirectory, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secretDirectory,
      {
        ...baselineArtifacts.expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...baselineArtifacts.expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => (
      error instanceof E183Error
      && error.code === 'secret-pattern-detected'
    ),
  );
});

test('E183 report, script, test and seven output artifacts close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 6000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E183/u);
  assert.match(reportText, /round:\s*171/u);
  assert.match(reportText, /issue:\s*181/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /60\s*项?断言|60 assertions|60\/60/u);
  assert.match(reportText, /49/u);
  assert.match(reportText, /110/u);
  assert.match(reportText, /42/u);
  assert.match(reportText, /36/u);
  assert.match(reportText, /2\.35/u);
  assert.match(reportText, /2\.47/u);
  assert.match(reportText, /404,694\/410,881/u);
  assert.match(reportText, /32,069/u);
  assert.match(reportText, /2 failed join rows.*3 missing join edges/u);
  for (let index = 1; index <= 10; index += 1) {
    assert.ok(reportText.includes(`E183-R${String(index).padStart(2, '0')}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e183-report'));

  for (const name of OUTPUT_NAMES) {
    assert.ok(reportText.includes(name), `report missing ${name}`);
    assert.ok(
      reportText.includes(baselineHashes[name].sha256),
      `report missing SHA-256 for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].bytes)),
      `report missing byte count for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].lines)),
      `report missing line count for ${name}`,
    );
  }
  for (const [filePath, relativePath] of [
    [verifierPath, VERIFIER_SCRIPT_RELATIVE_PATH],
    [testPath, VERIFIER_TEST_RELATIVE_PATH],
  ]) {
    const identity = fileIdentity(filePath);
    assert.ok(reportText.includes(relativePath));
    assert.ok(reportText.includes(identity.sha256));
    assert.ok(reportText.includes(String(identity.bytes)));
    assert.ok(reportText.includes(String(identity.lines)));
  }
  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(
    outputIdentities(DEFAULT_OUTPUT_DIRECTORY),
    baselineHashes,
  );
  assert.deepEqual(
    fs.readdirSync(DEFAULT_OUTPUT_DIRECTORY).sort(),
    [...OUTPUT_NAMES].sort(),
  );
});
