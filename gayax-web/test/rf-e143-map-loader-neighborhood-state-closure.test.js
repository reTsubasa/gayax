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
  'verify-e143-map-loader-neighborhood-state-closure.mjs',
);
const expectedOutputNames = [
  'binary-control-flow-matrix.json',
  'evidence.json',
  'implementation-contract.json',
  'loader-state-matrix.json',
  'manifest.json',
  'scenario-fallback-matrix.json',
];
const expectedMetadata = {
  evidenceId: 'E143',
  round: 105,
  date: '2026-12-19',
  issue: 108,
  routeKey: 'RR-06+RR-07',
  status: 'static-closure-complete-runtime-open',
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
      GAYAX_E143_OUTPUT_DIR: outputDirectory,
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
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e143-'));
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
    binary: readJson('binary-control-flow-matrix.json'),
    contract: readJson('implementation-contract.json'),
    evidence: readJson('evidence.json'),
    loader: readJson('loader-state-matrix.json'),
    manifest: readJson('manifest.json'),
    scenario: readJson('scenario-fallback-matrix.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E143 six JSON artifacts share fixed metadata and assertion ledger', () => {
  for (const fileName of expectedOutputNames) {
    const document = readJson(fileName);
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.deepEqual(document[key], expected, `${fileName}: ${key}`);
    }
    assert.equal(typeof document.schema, 'string');
    assert.equal(document.schemaVersion, 1);
  }
  const { contract, evidence, manifest } = artifacts;
  assert.equal(contract.assertionSummary.failed, 0);
  assert.equal(
    contract.assertionSummary.total,
    contract.assertions.length,
  );
  assert.equal(
    contract.assertionSummary.uniqueIds,
    contract.assertions.length,
  );
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    contract.assertionSummary,
  );
  assert.deepEqual(
    manifest.assertionCounts.beforeSerialization,
    contract.assertionSummary,
  );
  assert.equal(Object.keys(evidence.inputs).length, 10);
  assert.equal(Object.keys(evidence.workspaceSources).length, 9);
  assert.equal(evidence.sourceAnchors.length, 20);
  assert.equal(evidence.behavioralSourceChecks.length, 9);
  assert.equal(
    evidence.sourceAnchors.every((anchor) => anchor.passed === true),
    true,
  );
  assert.equal(
    evidence.behavioralSourceChecks.every((entry) => entry.present === true),
    true,
  );
  assert.equal(contract.residuals.length, 8);
});

test('E143 binary matrix closes client state flow, selector census and server tinfo', () => {
  const { binary } = artifacts;
  const client = binary.clientBinary;
  assert.equal(Object.keys(client.functions).length, 12);
  assert.equal(client.functions.FUN_00586160.bytes, 405);
  assert.equal(client.functions.FUN_0057b010.bytes, 727);
  assert.equal(client.functions.FUN_0057ac10.bytes, 1011);
  assert.equal(client.functions.FUN_0057a0e0.bytes, 2852);
  assert.equal(client.functions.FUN_0057b520.bytes, 1149);
  assert.equal(client.functions.FUN_0057b9a0.bytes, 483);
  assert.equal(client.functions.FUN_0057bd70.bytes, 1873);
  assert.equal(client.neighborTable.entryCount, 37);
  assert.equal(client.neighborTable.bytes, 296);
  assert.equal(
    client.neighborTable.sha256,
    'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
  );
  assert.equal(client.neighborTable.followingLiteral.value, 'Data/TObjects/trees/table.txt');
  assert.equal(client.strideAndCapacity.slotCount, 64);
  assert.equal(client.strideAndCapacity.strideBytes, 0x74b0);
  assert.equal(client.strideAndCapacity.calculatedTotalBytes, 0x1d2c00);
  assert.deepEqual(client.directCallSites.FUN_00586160, ['0x0057b1a4']);
  assert.deepEqual(
    client.directCallSites.FUN_0057b010,
    ['0x0057ad77', '0x0057ae1c'],
  );
  assert.equal(client.controlFlow.selector.function, 'FUN_00586160');
  assert.equal(client.controlFlow.b010.returnValue, 1);
  assert.equal(
    client.controlFlow.b010.pointerBinding.includes('does not directly set'),
    true,
  );
  assert.equal(client.controlFlow.dde0.function, 'FUN_0057dde0');
  assert.equal(client.controlFlow.e210.function, 'FUN_0057e210');
  assert.equal(client.controlFlow.ac10.timeGate.includes('0.05'), true);
  assert.equal(client.controlFlow.missingResources.b520.packageBranchNullHandleChecked, false);
  assert.equal(client.controlFlow.missingResources.bd70.filterPredicate, 'byte > 0x7f && (byte & 0x3f) < 0x14');

  const selector = binary.selectorAndNeighborhood;
  assert.equal(selector.selectorRecords.length, 49);
  assert.equal(selector.zone599.selectorRecord.order, 48);
  assert.equal(selector.zone599.selectorRecord.runtimeFlags, 6);
  assert.deepEqual(selector.zone599.boundsRect, {
    xMin: 960,
    yMin: 996,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1016,
  });
  assert.deepEqual(selector.zone599.directWinsDeclaredRect, {
    500: 100,
    501: 100,
    599: 200,
  });
  assert.deepEqual(selector.zone599.declaredOverlapDirectWins, {
    500: 100,
    501: 100,
  });
  assert.equal(selector.zone599.neighbor.queriesResolving599, 490);
  assert.equal(selector.zone599.neighbor.uniqueTargetsResolving599, 60);
  assert.equal(selector.zone599.neighbor.freshFirstHit599Count, 0);
  assert.deepEqual(selector.zone599.neighbor.firstHitCounts, {
    500: 100,
    501: 100,
    502: 100,
    503: 100,
  });
  assert.deepEqual(selector.zone599.neighbor.targetRows, [
    { y: 1016, xMin: 960, xMax: 979, count: 20 },
    { y: 1017, xMin: 960, xMax: 979, count: 20 },
    { y: 1018, xMin: 960, xMax: 979, count: 20 },
  ]);
  assert.deepEqual(selector.regionCensus.totals, {
    chunks: 5160,
    mapped: 3000,
    unmapped: 2160,
    neighborRecovered: 1054,
    neighborEmpty: 1106,
    foreignHits: 31,
  });
  assert.equal(selector.rawInventory.height.fileCount, 53);
  assert.equal(selector.rawInventory.height.bytes, 91_922_794);
  assert.deepEqual(selector.rawInventory.height.missingIds, [120, 520]);
  assert.equal(selector.rawInventory.tinfo.fileCount, 51);
  assert.equal(selector.rawInventory.tinfo.bytes, 45_056_000);
  assert.deepEqual(selector.rawInventory.tinfo.missingIds, [120, 220, 320, 520]);

  const server = binary.serverTinfoLifecycle;
  assert.equal(server.functions.free_tinfo.size, 99);
  assert.equal(server.functions.get_tinfo.size, 85);
  assert.equal(server.functions.get_tinfo_position.size, 174);
  assert.equal(
    server.hasTinfoWriteInstruction.immediateWriteSite,
    '0x080fade3',
  );
  assert.equal(
    server.hasTinfoWriteInstruction.instructionBytesHex,
    'c7052480160801000000',
  );
  assert.deepEqual(server.failureStages, [
    'fopen',
    'outer-calloc',
    'row-calloc',
    'fread-short',
  ]);
  assert.equal(server.exactVsHistoricalSymbolHashes.free_tinfo.exactBytes, 99);
  assert.equal(
    server.exactVsHistoricalSymbolHashes.free_tinfo.historicalPaddedSha256,
    'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09',
  );
  assert.equal(server.freeBehavior.clearsHasTinfo, false);
  assert.equal(server.freeBehavior.repeatedFreeHazardWhenHasTinfoNonzero, true);
  assert.equal(server.syntheticFixtures.initialRowFailure.hasTinfo, false);
  assert.equal(server.syntheticFixtures.freeAfterOuterCallocFailureHazard.nullPointerHazard, true);
});

test('E143 loader models preserve active, pending, timestamp and early-return semantics', () => {
  const { loader } = artifacts;
  assert.equal(loader.stateLayout.slotCount, 64);
  assert.equal(loader.stateLayout.neighborOffsetCount, 37);
  assert.equal(loader.stateLayout.totalBytes, 0x1d2c00);

  const selectors = Object.fromEntries(
    loader.selectorModel.scenarios.map((entry) => [entry.id, entry]),
  );
  assert.equal(selectors['first-empty-slot'].result.index, 1);
  assert.equal(selectors['full-farthest-skip-active'].result.index, 5);
  assert.equal(
    selectors['full-farthest-skip-active'].result.skippedActiveIndices.includes(7),
    true,
  );
  assert.equal(selectors['strict-farther-tie-keeps-slot0'].result.index, 0);
  assert.equal(
    selectors['x-zero-y-nonzero-direct-release'].result.disposition,
    'direct-release-main-object-when-x-zero',
  );
  assert.equal(
    selectors['x-zero-y-nonzero-direct-release'].result.selectedSlot.active,
    1,
  );
  assert.equal(
    selectors['x-zero-y-nonzero-direct-release'].result.selectedSlot.y,
    42,
  );
  assert.equal(
    selectors['x-nonzero-y-zero-dde0'].result.disposition,
    'call-FUN_0057dde0-when-x-nonzero',
  );
  assert.deepEqual(
    {
      x: selectors['x-nonzero-y-zero-dde0'].result.selectedSlot.x,
      y: selectors['x-nonzero-y-zero-dde0'].result.selectedSlot.y,
      active: selectors['x-nonzero-y-zero-dde0'].result.selectedSlot.active,
      pointer: selectors['x-nonzero-y-zero-dde0'].result.selectedSlot.pointer,
    },
    { x: 7, y: 0, active: 0, pointer: 0 },
  );

  const b010 = Object.fromEntries(
    loader.b010Model.scenarios.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    b010['allocate-new-target'].result.pointerAfter,
    0,
  );
  assert.equal(
    b010['allocate-new-target'].result.offsetIndex,
    0,
  );
  assert.equal(b010['allocate-new-target'].selectedSlot.x, 960);
  assert.equal(b010['allocate-new-target'].selectedSlot.y, 1013);
  assert.equal(
    b010['reuse-pointer-zero-coordinate-slot'].result.coordinateWritePerformed,
    false,
  );
  assert.equal(
    b010['reuse-pointer-zero-coordinate-slot'].result.pointerWritePerformed,
    false,
  );
  assert.equal(
    b010['bound-slot-blocks-resolver-and-continues'].result.offsetIndex,
    1,
  );
  assert.equal(
    b010['bound-slot-blocks-resolver-and-continues'].result.resolverCalls[0].called,
    false,
  );
  assert.deepEqual(
    b010['37-miss-rewrites-active-from-local40'].result.activeIndices,
    [2],
  );
  assert.equal(
    b010['37-miss-rewrites-active-from-local40'].final.ff7c,
    37,
  );
  assert.equal(
    b010['37-miss-rewrites-active-from-local40'].final.mode,
    2,
  );
  assert.equal(
    b010['mode2-pending-miss-preserves-ff7c-and-first-pass-active'].final.ff7c,
    11,
  );
  assert.equal(
    b010['mode2-pending-miss-preserves-ff7c-and-first-pass-active'].result
      .finalActiveRewritePerformed,
    false,
  );
  assert.equal(b010['zone599-offset23-probe'].result.offsetIndex, 23);
  assert.deepEqual(b010['zone599-offset23-probe'].result.target, [960, 1016]);
  assert.equal(b010['zone599-offset23-probe'].result.pointerAfter, 0);

  assert.equal(loader.dde0Model.result.movedNodeIds.join(','), 'p12,p13');
  assert.deepEqual(loader.dde0Model.result.preservedCoordinates, {
    x: 960,
    y: 1016,
  });
  assert.equal(loader.dde0Model.result.slotAfter.active, 0);
  assert.equal(loader.dde0Model.result.slotAfter.pointer, 0);
  assert.equal(loader.dde0Model.result.slotAfter.grassCount, 0);
  assert.equal(loader.e210Model.result.cleanedSlotCount, 64);
  assert.equal(loader.e210Model.result.coordinatesPreserved, true);
  assert.deepEqual(loader.e210Model.result.remainingPending, [
    { id: 'e210-p65', slotIndex: 65 },
  ]);

  const ac10 = Object.fromEntries(
    loader.ac10Model.scenarios.map((entry) => [entry.id, entry]),
  );
  assert.deepEqual(
    ac10['full-0-1-2-3-4-5-0-chain'].result.sequence.map((entry) => entry.state),
    [1, 2, 3, 4, 5, 0],
  );
  assert.deepEqual(
    ac10['full-0-1-2-3-4-5-0-chain'].result.sequence.map(
      (entry) => entry.resourceFunctions,
    ),
    [[], [], ['FUN_0057b520'], ['FUN_0057b9a0'], ['FUN_0057bd70'], []],
  );
  assert.equal(ac10['b010-failure-without-pending'].result.state, 7);
  assert.equal(ac10['b010-failure-with-pending'].result.state, 6);
  assert.equal(ac10['state6-time-gate-blocked'].result.timestampUpdated, false);
  assert.equal(ac10['state6-time-gate-blocked'].result.lastTimestamp, 8);
  assert.equal(
    ac10['state6-time-gate-pass-drains-final-pending'].result.pendingConsumed,
    true,
  );
  assert.equal(
    ac10['state6-time-gate-pass-drains-final-pending'].result.finalState,
    0,
  );
  assert.equal(
    ac10['state6-b010-hit-no-pending-consume'].result.pendingConsumed,
    false,
  );
  assert.deepEqual(
    ac10['state6-b010-hit-no-pending-consume'].result.pendingIds,
    ['state6-hit-pending-a', 'state6-hit-pending-b'],
  );
  assert.equal(ac10['state7-held'].result.returnValue, 1);
  assert.equal(
    ac10['slot-change-resets-state7-updates-zone'].result.stateResetOccurred,
    true,
  );
  assert.equal(
    ac10['slot-change-resets-state7-updates-zone'].result.ff5e00,
    599,
  );
  assert.equal(
    ac10['slot-change-resolver-zero-retains-zone'].result.ff5e00,
    456,
  );

  const a0e0 = Object.fromEntries(
    loader.a0e0Model.scenarios.map((entry) => [entry.id, entry]),
  );
  assert.deepEqual(
    a0e0['param2-zero-clears-and-normal-end'].result.ffa0,
    [
      { id: 'a0-ready-a', slotIndex: 3 },
      { id: 'a0-pending-a', slotIndex: 1 },
      { id: 'a0-pending-b', slotIndex: 2 },
    ],
  );
  assert.equal(a0e0['same-hundred-routable-retains-slots'].result.clearedSlots, false);
  assert.equal(a0e0['cross-hundred-clears-slots'].result.clearedSlots, true);
  assert.equal(a0e0['old-zone-unroutable-clears-slots'].result.clearedSlots, true);
  assert.equal(a0e0['nif-null-early-return'].result.returnValue, 0);
  assert.equal(a0e0['nif-null-early-return'].result.hookFUN00579fc0Called, false);
  assert.equal(a0e0['nif-null-early-return'].result.state, 0);
});

test('E143 missing-resource and Web fallback matrices stay explicit', () => {
  const { binary, scenario } = artifacts;
  const missing = scenario.missingResources;
  assert.equal(missing.b460.missing.readBytes, 0);
  assert.equal(missing.b460.missing.fileStateCleared, true);
  const b520 = Object.fromEntries(
    missing.b520.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    b520['field-missing'].plus74ae,
    0,
  );
  assert.equal(
    b520['field-missing'].trace.calledFD30,
    true,
  );
  assert.equal(
    b520['field-missing'].trace.mainObjectBindPerformed,
    true,
  );
  assert.equal(b520['field-missing'].finalState, 3);
  assert.equal(
    b520['package-null-handle-unchecked'].trace.packageNullHandleUnchecked,
    true,
  );
  const b9a0 = Object.fromEntries(
    missing.b9a0.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    b9a0['zone599-modulo99-skips-tinfo'].trace.tinfoReadAttempted,
    false,
  );
  assert.equal(
    b9a0['zone599-modulo99-skips-tinfo'].trace.returnValue,
    0,
  );
  assert.equal(
    b9a0['zone598-disk-tinfo-missing-retains-old-byte'].plus2112,
    77,
  );
  assert.equal(
    b9a0['zone598-package-null-handle-unchecked'].trace
      .packageNullHandleUnchecked,
    true,
  );
  const bd70 = Object.fromEntries(
    missing.bd70.scenarios.map((entry) => [entry.id, entry]),
  );
  assert.equal(
    bd70['grass-missing-preexisting-pointer-not-cleared'].plus32a4,
    'preexisting-pointer-32a4',
  );
  assert.equal(
    bd70['grass-missing-preexisting-pointer-not-cleared'].plus32a0,
    0,
  );
  assert.deepEqual(
    missing.bd70.filterPredicateCases
      .filter((entry) => entry.passes)
      .map((entry) => entry.hex),
    ['0x80', '0x93', '0xc0'],
  );

  const server = scenario.serverTinfoLifecycle;
  assert.equal(server.failureScenarios.length, 4);
  assert.equal(server.hazards.outerCallocReloadAfterFree.includes('NULL'), true);
  assert.equal(server.syntheticFixtures.rowCallocReloadAfterFree.tmAllocatedRows, 1);
  assert.equal(server.syntheticFixtures.shortReadReloadAfterFree.tmRow0Raw.length, 2);
  assert.equal(server.syntheticFixtures.loaded.tmRow0Raw.join(','), '5,6');
  assert.equal(server.syntheticFixtures.freed.tmFreed, true);

  const web = scenario.webRuntimeSnapshot;
  const maps = Object.fromEntries(
    web.mapRuntimeCases.map((entry) => [entry.zoneId, entry]),
  );
  assert.equal(maps['499'].runtime.composition, 'canonical');
  assert.equal(maps['499'].runtime.layerIds.length, 11);
  assert.equal(maps['499'].canonicalCoverage.coverageRatio, 0.5);
  assert.equal(maps['499'].historicalAuthority.rendererActivated, false);
  assert.equal(maps['499'].historicalAuthority.activationOwner, 'E123');
  assert.equal(
    maps['499'].textureAuthority.historicalFields.runtimeTruthField,
    'baseMapRuntime',
  );
  assert.equal(maps['410'].runtime.composition, 'standalone');
  assert.equal(maps['410'].runtime.layerIds.length, 1);
  assert.equal(maps['599'].runtime.composition, 'legacy');
  assert.deepEqual(maps['599'].runtime.layerIds, ['500', '501', '502', '503']);
  assert.deepEqual(
    web.selectorOnlyMapCases.map((entry) => entry.zoneId),
    ['120', '220', '320', '520'],
  );
  assert.equal(
    web.selectorOnlyMapCases.every((entry) => entry.status === 'tob-only'),
    true,
  );
  assert.equal(web.terrain.summary.zones, 13);
  assert.equal(web.terrain.heightBytes, 48_885_530);
  assert.equal(web.terrain.tinfoBytes, 24_412_160);
  assert.equal(web.terrain.zone599.tinfoMatchesRaw, true);
  assert.equal(web.terrain.cacheContract.invalidationExportCount, 0);
  assert.equal(web.environment.manifest.summary.failedMeshAssets, 0);
  assert.equal(web.environment.manifest.summary.scatterUnresolvedReferences, 8);
  assert.equal(web.environment.manifest.summary.scatterOutOfBoundsRecords, 2);
  assert.equal(web.environment.manifest.failures.vegetationUnresolvedReferences, 4);
  assert.deepEqual(web.terrain.missingIds, ['120', '220', '320', '520']);
  assert.equal(web.worlds.worldCount, 17);
  assert.equal(web.worlds.allSummaryCapacity64, true);
  assert.equal(web.worlds.isolation.includes('not the loader slot count'), true);
  assert.equal(web.separation.seamQaCode, 'SEAM_NEIGHBOR_COVERAGE_GAP');
  assert.equal(web.separation.loaderSlotCount, 64);

  const uploads = Object.fromEntries(
    web.renderer.uploadScenarios.map((entry) => [entry.id, entry.result]),
  );
  assert.equal(uploads['png-partial-10-of-11'].texImage3DAllocatedLayers, 11);
  assert.equal(uploads['png-partial-10-of-11'].texSubImage3DIndices.length, 10);
  assert.deepEqual(uploads['png-partial-10-of-11'].missingIndices, [9]);
  assert.equal(uploads['png-partial-10-of-11'].missingLayerAlpha, 0);
  assert.equal(uploads['png-partial-10-of-11'].baseMaskReducedLocally, true);
  assert.equal(uploads['png-all-failed-0-of-11'].textureReady, false);
  assert.equal(uploads['png-all-failed-0-of-11'].proceduralTerrainFallback, true);
  assert.deepEqual(uploads['layer-limit-13-to-12'], {
    requestedLayerCount: 13,
    effectiveLayerCount: 12,
    omittedLayerCount: 1,
    rule: 'first-12-layers-retained',
  });
  assert.equal(
    uploads['dds-partial-10-of-11'].errorCode,
    'CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE',
  );
  assert.equal(uploads['dds-partial-10-of-11'].fallbackToPng, false);
  assert.equal(
    uploads['dds-upload-error-11-of-11'].errorCode,
    'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
  );
  assert.equal(
    uploads['dds-capability-missing'].errorCode,
    'CLIENT_BASE_MAP_S3TC_UNSUPPORTED',
  );
  assert.equal(
    Object.values(uploads)
      .filter((entry) => entry.encoding === 'dds')
      .every((entry) => entry.fallbackToPng === false),
    true,
  );
});

test('E143 manifest self-exclusion, assertion reconciliation and six-file set are coherent', () => {
  const { contract, evidence, manifest } = artifacts;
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
    contract.assertionSummary,
  );
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    contract.assertionSummary,
  );
  assert.equal(manifest.script.sha256, sha256(fs.readFileSync(scriptPath)));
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
      'E143-R01', 'E143-R02', 'E143-R03', 'E143-R04',
      'E143-R05', 'E143-R06', 'E143-R07', 'E143-R08',
    ],
  );
  assert.equal(
    evidence.residuals.every((residual) => residual.status === 'open'),
    true,
  );
});

test('E143 consecutive writes are deterministic and no-arg mode is byte-exact readback-only', () => {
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

test('E143 exact-set readback rejects missing, extra, tampered, directory and junction entries', () => {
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
  const contractPath = path.join(tampered, 'implementation-contract.json');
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
  fs.unlinkSync(path.join(directoryEntry, 'loader-state-matrix.json'));
  fs.mkdirSync(path.join(directoryEntry, 'loader-state-matrix.json'));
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
