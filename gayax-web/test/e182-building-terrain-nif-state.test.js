import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E182Error,
  EXPECTED_W060_FAILURE_CODES,
  GENERATED_AT,
  HISTORICAL_SOURCE_SNAPSHOT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  analyzeBinary,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  hex32,
  inspectOutputDirectory,
  lineCount,
  parsePe32,
  rejectUnsafeOutputShape,
  roundTo,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyClientBinary,
  verifyExpectedOutputs,
  verifyPinnedFiles,
} from '../scripts/verify-e182-building-terrain-nif-state.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e182-building-terrain-nif-state.mjs',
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

function runCli(argumentsList, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E182_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, new RegExp(code));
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
    entry.startsWith('.gayax-e182-stage-')
    || entry.startsWith(`${baseName}.gayax-e182-backup-`)
  ));
}

function assertClose(actual, expected, tolerance, label) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} != ${expected} (tolerance ${tolerance})`,
  );
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e182-test-'),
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
    || !path.basename(resolvedRoot).startsWith('gayax-e182-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E182 serialization, path constants and frozen metadata stay deterministic', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(hex32(0x00611440), '0x00611440');
  assert.equal(roundTo(-0.0000000001), 0);
  assert.equal(roundTo(Number.NaN), Number.NaN);
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(
    stableJson({ b: 1, a: 2 }),
    '{\n  "a": 2,\n  "b": 1\n}\n',
  );

  assert.equal(ROUND.evidenceId, 'E182');
  assert.equal(ROUND.round, 168);
  assert.equal(ROUND.issue, 178);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.status, 'static-contract-closed-runtime-and-w060-residuals-open');
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'binary-state-contract.json',
    'nif-state-export-contract.json',
    'terrain-residual-matrix.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.equal(
    Object.keys(OUTPUT_SCHEMAS).length,
    OUTPUT_NAMES.length,
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e182-building-terrain-nif-state',
    ),
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e182-building-terrain-nif-state',
  );
  assert.equal(READONLY_BOUNDARY.staticOnly, undefined);
  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);

  assert.equal(INPUT_PINS.length, 7);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 7);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 7);
  const pinned = verifyPinnedFiles();
  assert.equal(pinned.length, 7);
  assert.ok(pinned.every((row) => row.matched === true));
});

test('E182 binary identity, receiver ownership, tables and descriptors match the frozen trace', () => {
  const clientBinary = verifyClientBinary(repoRoot);
  assert.equal(clientBinary.pe.machine, 0x014c);
  assert.equal(clientBinary.pe.sectionCount, 5);
  assert.equal(clientBinary.pe.optionalMagic, 0x010b);
  assert.equal(clientBinary.pe.imageBase, 0x00400000);
  assert.equal(clientBinary.pe.entryPointVa, 0x00595bd0);
  assert.equal(clientBinary.pe.sizeOfImage, 0x004d2000);
  assert.deepEqual(
    clientBinary.pe.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );

  const binaryPin = INPUT_PINS.find((pin) => pin.id === 'client-binary');
  const binaryBuffer = fs.readFileSync(
    path.join(repoRoot, ...binaryPin.path.split('/')),
  );
  assert.deepEqual(parsePe32(binaryBuffer), clientBinary.pe);
  const analysis = analyzeBinary(binaryBuffer);
  assert.equal(analysis.functions.length, 18);
  assert.ok(analysis.functions.every((row) => row.matched === true));
  assert.equal(
    analysis.functions.find((row) => row.name === 'FUN_00611440').sha256,
    'af6510fa72ff6daea7d855ce03209c882baa62c1246645eba1b1a40cc3456520',
  );

  assert.equal(analysis.receiverOwnership.resolved, true);
  assert.equal(analysis.receiverOwnership.conflictResolved, true);
  assert.equal(analysis.receiverOwnership.stateCache.factory, 'FUN_00610580');
  assert.equal(analysis.receiverOwnership.stateCache.allocationBytes, 0x121c);
  assert.equal(analysis.receiverOwnership.stateCache.rendererField, '+0x568');
  assert.equal(analysis.receiverOwnership.helper.factory, 'FUN_00611390');
  assert.equal(analysis.receiverOwnership.helper.allocationBytes, 0xb38);
  assert.equal(analysis.receiverOwnership.helper.rendererField, '+0x57c');
  assert.equal(
    analysis.receiverOwnership.bigRuntimeObject.allocationBytes,
    0x5c68,
  );
  assert.equal(
    analysis.receiverOwnership.bigRuntimeObject.helperBackReference,
    '+0x5c60',
  );
  assert.equal(
    analysis.receiverOwnership.bigRuntimeObject.rendererBackReference,
    '+0x5c58',
  );
  assert.deepEqual(
    analysis.receiverOwnership.conflictingWriters.map((row) => [
      row.function,
      row.receiver,
      row.receiverSlot,
      row.offset,
      row.value,
    ]),
    [
      ['FUN_006101a0', 'stateCache', 'renderer+0x568', '+0x1c8', 8],
      ['FUN_00611440', 'helper', 'renderer+0x57c', '+0x1c8', 1],
    ],
  );
  assert.equal(analysis.directCalls.length, 5);
  assert.ok(analysis.directCalls.every((row) => row.matched === true));

  const tables = Object.fromEntries(
    analysis.stateCacheInit.tables.map((table) => [table.id, table.values]),
  );
  assert.deepEqual(tables, {
    stateIndexTable: [2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11],
    tableAt114: [8, 2, 3, 4, 5, 6, 7, 1],
    stencilTableA: [1, 2, 3, 4, 5, 6, 7, 8],
    stencilTableB: [1, 2, 3, 4, 5, 6],
    cullTableC: [2, 3, 2, 3, 3, 2, 1, 1],
    zFunctionTable: [8, 2, 3, 4, 5, 6, 7, 1],
  });
  assert.equal(analysis.stateCacheInit.selector.value, 0);
  assert.equal(analysis.stateCacheInit.genericDescriptor.vtable, '0x66e890');
  assert.equal(analysis.stateCacheInit.genericDescriptor.flags, 0x00ec);
  assert.equal(analysis.stateCacheInit.genericDescriptor.byte18, 0);
  assert.equal(
    analysis.stateCacheInit.genericDescriptor.byte18Source,
    'BL=EBX=0',
  );

  const descriptors = analysis.helperDescriptors.rows;
  assert.deepEqual(
    descriptors.map((row) => row.offset),
    [
      '+0x1fc', '+0x200', '+0x204', '+0x208', '+0x20c',
      '+0x210', '+0x214', '+0x218', '+0x21c', '+0x220',
    ],
  );
  assert.deepEqual(
    descriptors.map((row) => row.flags),
    [0x0001, 0x00ed, 0x0043, 0x00ec, 0x1243, 0x00ec, 0x00ed, 0x00ec, 0x0001, 0x00ec],
  );
  assert.deepEqual(
    descriptors.map((row) => row.byte18),
    [0, 0, 0, 0, 0x80, 0, 0, 0, 0, 0],
  );
  assert.equal(analysis.helperDescriptors.correction.instruction, '66 81 60 14 1f fe');
  assert.equal(
    analysis.helperDescriptors.correction.decodedOperation,
    'and word ptr [eax+0x14], 0xfe1f',
  );
  for (const offset of ['+0x1fc', '+0x21c']) {
    const descriptor = descriptors.find((row) => row.offset === offset);
    assert.equal(descriptor.postOperations.at(-2).afterFlagsHex, '0x00e1');
    assert.equal(descriptor.postOperations.at(-1).afterFlagsHex, '0x0001');
  }
  const descriptor20c = descriptors.find((row) => row.offset === '+0x20c');
  assert.equal(descriptor20c.postOperations.at(-1).afterFlagsHex, '0x1243');
  assert.equal(descriptor20c.postOperations.at(-1).afterByte18, 0x80);
  assert.equal(analysis.consumerChain.helperReadAnchors.length, 25);
  assert.ok(
    analysis.consumerChain.helperReadAnchors.every((row) => row.matched === true),
  );

  const defaults = Object.fromEntries(
    analysis.defaultStateContract.resolvedDefaults.map((row) => [row.field, row]),
  );
  assert.equal(defaults.drawMode.value, 0);
  assert.equal(defaults.cullMode.rawValue, 2);
  assert.equal(defaults.zWriteEnable.rawValue, 0);
  assert.equal(defaults.zFunc.rawValue, 8);
  assert.deepEqual(defaults.zEnable.rawAllowedValues, [1, 2]);
  assert.equal(defaults.zEnable.nonzero, true);
  assert.equal(defaults.zEnable.exactRuntimeBranchValueProven, false);
  assert.equal(
    analysis.defaultStateContract.specialDescriptorBoundary.byte18Hex,
    '0x80',
  );
  assert.equal(
    analysis.defaultStateContract.specialDescriptorBoundary
      .downstreamConsumptionProven,
    false,
  );
});

test('E182 artifact contracts preserve exact counts, failure mapping and invariants', () => {
  assert.deepEqual(baselineArtifacts.invariants.assertions, {
    total: 64,
    passed: 64,
    failed: 0,
    uniqueIds: 64,
  });
  assert.equal(baselineArtifacts.invariants.results.length, 64);
  assert.ok(baselineArtifacts.invariants.results.every((row) => row.pass));

  const { evidence, binaryStateContract, nifStateExportContract } = {
    evidence: baselineArtifacts.contentDocuments['evidence.json'],
    binaryStateContract:
      baselineArtifacts.contentDocuments['binary-state-contract.json'],
    nifStateExportContract:
      baselineArtifacts.contentDocuments['nif-state-export-contract.json'],
  };
  assert.equal(evidence.schema, OUTPUT_SCHEMAS['evidence.json']);
  assert.equal(evidence.evidenceGrade, 'C');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.baselineW060.status, 'FAIL');
  assert.deepEqual(
    evidence.baselineW060.failureCodes,
    EXPECTED_W060_FAILURE_CODES,
  );
  assert.deepEqual(evidence.failureResolutionSummary, {
    closed: 2,
    open: 3,
    partial: 4,
    total: 9,
    allW060FailureCodesStillPresentInBaseline: true,
  });
  assert.equal(evidence.totals.binaryFunctions, 18);
  assert.equal(evidence.totals.helperDescriptors, 10);
  assert.equal(evidence.totals.terrainResidualBeyond3, 219);
  assert.equal(evidence.totals.terrainNoTermExceeds3, 72);
  assert.equal(evidence.totals.explicitVisibleStencilShapes, 58);
  assert.equal(evidence.totals.visibleShapesMissingStencil, 2660);

  const implementationContract =
    baselineArtifacts.contentDocuments['implementation-contract.json'];
  assert.equal(implementationContract.schema, OUTPUT_SCHEMAS['implementation-contract.json']);
  assert.deepEqual(
    implementationContract.failureResolutionSummary,
    evidence.failureResolutionSummary,
  );
  assert.equal(implementationContract.failureResolution.length, 9);
  assert.deepEqual(
    implementationContract.failureResolution
      .filter((row) => row.status === 'closed')
      .map((row) => row.code),
    [
      'default-property-descriptor-chain-unresolved',
      'terrain-decomposition-unexplained',
    ],
  );
  assert.deepEqual(
    implementationContract.residuals.map((row) => row.id),
    ['E182-R01', 'E182-R02', 'E182-R03', 'E182-R04', 'E182-R05', 'E182-R06', 'E182-R07', 'E182-R08'],
  );
  assert.deepEqual(
    implementationContract.implementationRequirements.map((row) => row.id),
    ['E182-I01', 'E182-I02', 'E182-I03', 'E182-I04', 'E182-I05', 'E182-I06', 'E182-I07', 'E182-I08'],
  );
  assert.equal(implementationContract.runtimeClaim, false);
  assert.equal(implementationContract.w060Baseline.status, 'FAIL');
  assert.equal(implementationContract.w060Baseline.upgradedToPass, false);

  assert.equal(binaryStateContract.schema, OUTPUT_SCHEMAS['binary-state-contract.json']);
  assert.equal(binaryStateContract.runtimeClaim, false);
  assert.equal(nifStateExportContract.schema, OUTPUT_SCHEMAS['nif-state-export-contract.json']);
  assert.equal(nifStateExportContract.runtimeClaim, false);

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.equal(manifest.hashAlgorithm, 'sha256');
  assert.equal(manifest.fileCount, 6);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  assert.equal(manifest.report.outputSetMember, false);
});

test('E182 NIF census, export loss and source boundaries remain frozen', () => {
  const nif = baselineArtifacts.contentDocuments['nif-state-export-contract.json'];
  const lookup = nif.rawStateCensus.lookupLevel;
  assert.equal(lookup.componentModelLookupCount, 813);
  assert.equal(lookup.totalShapes, 12743);
  assert.equal(lookup.appCulledShapes, 10025);
  assert.equal(lookup.visibleShapes, 2718);
  assert.equal(lookup.visibleExplicitStencil, 58);
  assert.equal(lookup.visibleMissingStencil, 2660);
  assert.equal(lookup.visibleWithZBuffer, 2718);
  assert.deepEqual(lookup.stencilStates, {
    'enabled=false|drawMode=3|flags=0': 58,
  });
  assert.deepEqual(lookup.zBufferFlags, { 1: 25, 3: 2693 });
  assert.deepEqual(lookup.zBufferFunctions, { 3: 2718 });

  assert.equal(nif.rawStateCensus.modelLevel.referencedModelNifCount, 149);
  assert.equal(nif.rawStateCensus.modelLevel.totalShapes, 6707);
  assert.equal(nif.rawStateCensus.modelLevel.visibleShapes, 1040);
  assert.equal(nif.rawStateCensus.modelLevel.visibleExplicitStencil, 21);

  assert.equal(nif.exportAggregate.groupAssetCount, 40);
  assert.equal(nif.exportAggregate.exportedPrimitiveCount, 2718);
  assert.equal(nif.exportAggregate.exportedMaterialCount, 2718);
  assert.equal(nif.exportAggregate.exportedVertexCount, 289728);
  assert.equal(nif.exportAggregate.allPrimitivesDoubleSided, true);
  assert.equal(nif.exportAggregate.allMaterialsDoubleSided, true);
  assert.deepEqual(nif.exportAggregate.missingFieldCoverage, {
    cullMode: 2718,
    drawMode: 2718,
    stencil: 2718,
    zBuffer: 2718,
  });
  assert.equal(nif.verdict.exportFieldsMissing, true);
  assert.equal(nif.verdict.environmentConsumerLossPresent, true);
  assert.equal(nif.verdict.currentExporterParityProven, false);
  assert.equal(nif.verdict.runtimeMaterialPixelParityProven, false);

  const environmentSource = nif.sourceContract.environmentMesh;
  assert.deepEqual(environmentSource.doubleSidedTrueLines, [755, 777]);
  assert.deepEqual(environmentSource.stateTokenLineNumbers, []);
  assert.equal(environmentSource.currentExporterPreservesRawState, false);

  const rendererSource = nif.sourceContract.worldRenderer;
  assert.deepEqual(rendererSource.ranges.drawTerrain, {
    startLine: 15498,
    endLine: 15673,
  });
  assert.deepEqual(rendererSource.ranges.drawSceneModelOpaque, {
    startLine: 16288,
    endLine: 16301,
  });
  assert.deepEqual(rendererSource.cullDisableCalls, [
    { functionName: 'drawTerrain', line: 15508 },
    { functionName: 'drawSceneModelOpaque', line: 16294 },
    { functionName: 'drawSceneModelBlended', line: 16310 },
    { functionName: 'drawSceneModelBlended', line: 16314 },
  ]);
  assert.deepEqual(rendererSource.environmentCalls, {
    opaque: [16334],
    blended: [16341],
  });
  assert.equal(rendererSource.environmentPathStencilOrDepthPropertyReference, false);
  assert.equal(rendererSource.waterSeparateZBufferContract.present, true);
  assert.equal(rendererSource.waterSeparateZBufferContract.shapeZBbufferMetadataLine, 1267);
  assert.equal(rendererSource.waterSeparateZBufferContract.rawDepthWriteLine, 1388);
});

test('E182 883-candidate terrain matrix reproduces 219 residual and 72 no-term rows', () => {
  const terrain =
    baselineArtifacts.contentDocuments['terrain-residual-matrix.json'];
  assert.equal(terrain.staticOnly, true);
  assert.equal(terrain.runtimeClaim, false);
  assert.equal(terrain.baseline.rawCandidateCount, 883);
  assert.deepEqual(terrain.baseline.classCounts, {
    bridge: 52,
    building: 552,
    'environment-group': 279,
  });
  assert.deepEqual(terrain.baseline.zoneCounts, {
    199: 220,
    299: 280,
    399: 150,
    410: 4,
    499: 153,
    599: 76,
  });
  assert.deepEqual(terrain.baseline.decompositionCounts, {
    anchorBelow3: 556,
    anyTermExceeds3: 811,
    noTermExceeds3: 72,
    residualBeyond3: 219,
    terrainRiseAtWorstVertexOver3: 228,
    wholeGeometryBelow3: 362,
    wholeGeometryOnlyWithoutWorstVertexBelow3: 3,
    worstVertexBelow3: 359,
  });
  assert.equal(terrain.baseline.identityWithinTolerance, true);
  assert.ok(terrain.baseline.maximumReportedIdentityError <= 0.000002);

  const residual = terrain.residualBeyond3;
  assert.equal(residual.count, 219);
  assert.equal(residual.rows.length, 219);
  assert.equal(new Set(residual.rows.map((row) => row.instanceId)).size, 219);
  assert.ok(residual.rows.every((row) => row.residualVsAnchorPlusMin < -3));
  assert.ok(residual.rows.every((row) => row.terrainRise > 3));
  assert.equal(residual.allTerrainRiseOver3, true);
  assert.deepEqual(residual.zoneCounts, {
    199: 30,
    299: 83,
    399: 47,
    499: 52,
    599: 7,
  });
  assert.deepEqual(residual.classCounts, {
    bridge: 40,
    building: 138,
    'environment-group': 41,
  });
  assert.deepEqual(residual.driverCounts, {
    'terrain-rise+geometry-excursion': 4,
    'terrain-rise-only': 215,
  });
  assert.deepEqual(residual.residualStats, {
    count: 219,
    max: -3.009276,
    mean: -33.737765511,
    min: -415.467116,
  });
  assert.deepEqual(residual.geometryExcursionBands, {
    above3: 4,
    belowMinus3: 0,
    withinMinus3To3: 215,
  });
  assert.equal(residual.top10.length, 10);
  assert.equal(residual.top10[0].instanceId, '399:z301:574');
  assert.equal(residual.top10[0].residualVsAnchorPlusMin, -415.467116);
  assert.equal(residual.top10[9].instanceId, '299:z201:69');
  assert.equal(residual.top10[9].residualVsAnchorPlusMin, -166.644102);

  const noTerm = terrain.noTermExceeds3;
  assert.equal(noTerm.count, 72);
  assert.equal(noTerm.rows.length, 72);
  assert.equal(new Set(noTerm.rows.map((row) => row.instanceId)).size, 72);
  assert.equal(noTerm.allResidualWithinMinus3, true);
  assert.ok(noTerm.rows.every((row) => row.residualVsAnchorPlusMin >= -3));
  assert.ok(
    noTerm.rows.every(
      (row) => Object.values(row.termsExceed3).every((value) => value === false),
    ),
  );
  assert.deepEqual(noTerm.zoneCounts, {
    199: 24,
    299: 29,
    399: 4,
    410: 4,
    499: 9,
    599: 2,
  });
  assert.deepEqual(noTerm.classCounts, {
    building: 56,
    'environment-group': 16,
  });
  assert.deepEqual(noTerm.triggerCounts, {
    'support-floating': 23,
    'terrain-penetration': 45,
    'uneven-support': 4,
  });
  assert.deepEqual(noTerm.residualStats, {
    count: 72,
    max: 1.251709,
    mean: -0.479267042,
    min: -2.612175,
  });

  for (const row of [...residual.rows, ...noTerm.rows]) {
    const expectedGeometry = row.worstGeometryOffset - row.wholeMinOffsetFromElevation;
    const expectedTerrainRise = -row.worstTerrainDelta;
    const expectedTermResidual = expectedGeometry - expectedTerrainRise;
    const expectedSupportResidual =
      row.supportGapMin - (row.anchorGap + row.wholeMinOffsetFromElevation);
    assertClose(row.geometryExcursion, expectedGeometry, 0.000003, 'geometryExcursion');
    assertClose(row.terrainRise, expectedTerrainRise, 0.000003, 'terrainRise');
    assertClose(
      row.termDerivedResidual,
      expectedTermResidual,
      0.000003,
      'termDerivedResidual',
    );
    assertClose(
      row.supportDerivedResidual,
      expectedSupportResidual,
      0.000003,
      'supportDerivedResidual',
    );
    assert.ok(Math.abs(row.maxIdentityError) <= 0.000002);
    assert.ok(Math.abs(row.supportIdentityError) <= 0.000002);
    assert.ok(Math.abs(row.termIdentityError) <= 0.000002);
  }

  const crossover = terrain.terrainRiseOver3OutsideResidualBeyond3;
  assert.equal(crossover.count, 9);
  assert.equal(crossover.rows.length, 9);
  assert.ok(crossover.rows.every((row) => row.terrainRise > 3));
  assert.ok(crossover.rows.every((row) => row.residualVsAnchorPlusMin >= -3));
  const residualIds = new Set(residual.rows.map((row) => row.instanceId));
  assert.ok(crossover.rows.every((row) => !residualIds.has(row.instanceId)));

  const wholeOnly = terrain.wholeGeometryOnlyWithoutWorstVertexBelow3;
  assert.equal(wholeOnly.count, 3);
  assert.deepEqual(
    wholeOnly.rows.map((row) => row.instanceId),
    ['299:z201:615', '399:z301:338', '399:z301:398'],
  );
  assert.ok(
    wholeOnly.rows.every(
      (row) => row.wholeMinOffsetFromElevation < -3
        && row.termsExceed3.worstVertexBelowOrigin === false,
    ),
  );
  assert.deepEqual(terrain.adjudicationBoundary, {
    productMutationAuthorized: false,
    residualBeyond3StillPresentInW060: true,
    runtimeTerrainOrCollisionObserved: false,
    staticDecompositionOnly: true,
  });
});

test('E182 CLI writes atomically, is byte-stable and supports strict readback modes', () => {
  assert.equal(baselineRun.stdout.length > 0, true);
  const firstRun = JSON.parse(baselineRun.stdout);
  assert.equal(firstRun.mode, 'write');
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.equal(firstRun.readback.checked, 6);
  assert.equal(firstRun.readback.matched, 6);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondRun = runCli(['--write'], baselineDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.deepEqual(
    outputIdentities(baselineDirectory),
    baselineHashes,
  );
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );

  const buffers = outputBuffers(baselineDirectory);
  for (const name of OUTPUT_NAMES) {
    assert.ok(buffers[name].equals(baselineArtifacts.expectedBuffers[name]));
  }
  const manifest = JSON.parse(buffers['manifest.json'].toString('utf8'));
  assert.deepEqual(Object.keys(manifest.files).sort(), [...CONTENT_OUTPUT_NAMES].sort());
  assert.equal(manifest.manifestSelfHashIncluded, false);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(manifest.files[name].sha256, baselineHashes[name].sha256);
    assert.equal(manifest.files[name].bytes, baselineHashes[name].bytes);
    assert.equal(manifest.files[name].lines, baselineHashes[name].lines);
  }
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = buffers[name].toString('utf8');
    assert.equal(stableJson(JSON.parse(text)) === text, true);
  }

  const verifyRun = runCli(['--verify'], baselineDirectory);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const verifyPayload = JSON.parse(verifyRun.stdout);
  const noArgRun = runCli([], baselineDirectory);
  assert.equal(noArgRun.status, 0, noArgRun.stderr);
  const noArgPayload = JSON.parse(noArgRun.stdout);
  assert.equal(verifyPayload.mode, 'readback');
  assert.equal(noArgPayload.mode, 'readback');
  const comparable = (payload) => ({
    assertions: payload.assertions,
    files: payload.files,
    manifest: payload.manifest,
    readback: payload.readback,
    totals: payload.totals,
  });
  assert.deepEqual(comparable(verifyPayload), comparable(noArgPayload));
  assert.deepEqual(verifyPayload.files, Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      {
        ...baselineHashes[name],
        path: `${OUTPUT_LOGICAL_ROOT}/${name}`,
      },
    ]),
  ));

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(
    () => assertSupportedArguments(['--audit']),
    (error) => error instanceof E182Error && error.code === 'unsupported-arguments',
  );
  assert.throws(
    () => assertSupportedArguments(['--verify', '--write']),
    (error) => error instanceof E182Error && error.code === 'unsupported-arguments',
  );
  const invalidArgumentRun = runCli(['--audit'], baselineDirectory);
  assertCliFailure(invalidArgumentRun, 'unsupported-arguments');
  assert.equal(invalidArgumentRun.stdout, '');
});

test('E182 output validation fails closed on tamper, missing, extra and non-regular files', () => {
  const expectedTexts = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      baselineArtifacts.expectedBuffers[name].toString('utf8'),
    ]),
  );

  const tamperedDirectory = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tamperedDirectory, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => error instanceof E182Error && error.code === 'output-content-mismatch',
  );
  const tamperedVerifyRun = runCli(['--verify'], tamperedDirectory);
  assertCliFailure(tamperedVerifyRun, 'output-content-mismatch');

  const extraDirectory = copyOutput('extra-output');
  fs.writeFileSync(path.join(extraDirectory, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extraDirectory);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => error instanceof E182Error && error.code === 'output-shape-violation',
  );
  assert.throws(
    () => verifyExpectedOutputs(
      extraDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => error instanceof E182Error && error.code === 'unexpected-output-entries',
  );
  const originalExtraBytes = fs.readFileSync(
    path.join(extraDirectory, 'evidence.json'),
  );
  const refusedWrite = runCli(['--write'], extraDirectory);
  assertCliFailure(refusedWrite, 'output-shape-violation');
  assert.match(refusedWrite.stderr, /sentinel\.txt/u);
  assert.deepEqual(
    fs.readFileSync(path.join(extraDirectory, 'evidence.json')),
    originalExtraBytes,
  );
  assert.deepEqual(workspaceSiblingNoise(extraDirectory), []);

  const missingDirectory = copyOutput('missing-output');
  fs.rmSync(path.join(missingDirectory, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missingDirectory);
  assert.deepEqual(missingShape.missingExpectedEntries, [
    'implementation-contract.json',
  ]);
  assert.throws(
    () => verifyExpectedOutputs(
      missingDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => error instanceof E182Error && error.code === 'missing-output-entries',
  );

  const nonRegularDirectory = copyOutput('non-regular-output');
  const evidencePath = path.join(nonRegularDirectory, 'evidence.json');
  fs.rmSync(evidencePath);
  fs.mkdirSync(evidencePath);
  const nonRegularShape = inspectOutputDirectory(nonRegularDirectory);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntries, ['evidence.json']);
  assert.throws(
    () => verifyExpectedOutputs(
      nonRegularDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => error instanceof E182Error && error.code === 'non-regular-output-entries',
  );

  const filePath = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(filePath, 'plain file\n');
  const fileShape = inspectOutputDirectory(filePath);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => error instanceof E182Error && error.code === 'output-directory-is-not-a-directory',
  );

  const absentDirectory = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absentDirectory);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  const absentVerifyRun = runCli(['--verify'], absentDirectory);
  assertCliFailure(absentVerifyRun, 'readback-incomplete');
});

test('E182 input pins, mutated invariants and secret gates reject drift', () => {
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
    ['environment-mesh', 'world-renderer'],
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
  assert.equal(snapshotIndex.supersededCurrentFilesAtW068.length, 3);
  const currentEnvironmentMeshSha = sha256(
    fs.readFileSync(path.join(repoRoot, 'gayax-web', 'src', 'environment-mesh.js')),
  );
  const currentWorldRendererSha = sha256(
    fs.readFileSync(path.join(repoRoot, 'gayax-web', 'public', 'world-renderer.js')),
  );
  assert.notEqual(
    currentEnvironmentMeshSha,
    historicalPins.find((pin) => pin.id === 'environment-mesh').sha256,
  );
  assert.notEqual(
    currentWorldRendererSha,
    historicalPins.find((pin) => pin.id === 'world-renderer').sha256,
  );
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  for (const pin of INPUT_PINS) {
    const relativePath = pin.snapshotPath ?? pin.path;
    const destination = path.join(
      pinnedCopyRoot,
      ...relativePath.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, ...relativePath.split('/')), destination);
  }
  const copiedPins = verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot);
  assert.ok(copiedPins.every((row) => row.matched === true));

  const environmentMeshPin = INPUT_PINS.find(
    (pin) => pin.id === 'environment-mesh',
  );
  const mutatedSourcePath = path.join(
    pinnedCopyRoot,
    ...environmentMeshPin.snapshotPath.split('/'),
  );
  const mutatedSource = fs.readFileSync(mutatedSourcePath);
  mutatedSource[0] ^= 0x01;
  fs.writeFileSync(mutatedSourcePath, mutatedSource);
  assert.throws(
    () => verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot),
    (error) => error instanceof E182Error && error.code === 'input-pin-mismatch',
  );
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => error instanceof E182Error && error.code === 'input-pin-mismatch',
  );

  const missingPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(missingPinRoot);
  assert.throws(
    () => verifyPinnedFiles(INPUT_PINS, missingPinRoot),
    (error) => error instanceof E182Error && error.code === 'input-missing',
  );
  const missingSnapshotRoot = path.join(temporaryRoot, 'missing-snapshot-root');
  for (const pin of INPUT_PINS) {
    const relativePath = pin.snapshotPath ?? pin.path;
    const destination = path.join(
      missingSnapshotRoot,
      ...relativePath.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, ...relativePath.split('/')), destination);
  }
  fs.unlinkSync(path.join(
    missingSnapshotRoot,
    ...environmentMeshPin.snapshotPath.split('/'),
  ));
  assert.throws(
    () => verifyPinnedFiles(INPUT_PINS, missingSnapshotRoot),
    (error) => error instanceof E182Error && error.code === 'input-missing',
  );

  const mutatedEvidence = structuredClone(
    baselineArtifacts.contentDocuments['evidence.json'],
  );
  mutatedEvidence.baselineW060.status = 'PASS';
  const mutatedBinary = structuredClone(
    baselineArtifacts.contentDocuments['binary-state-contract.json'],
  );
  mutatedBinary.helperDescriptors.rows[0].flags = 0x00e1;
  const mutatedNif = structuredClone(
    baselineArtifacts.contentDocuments['nif-state-export-contract.json'],
  );
  const mutatedTerrain = structuredClone(
    baselineArtifacts.contentDocuments['terrain-residual-matrix.json'],
  );
  const mutatedImplementation = structuredClone(
    baselineArtifacts.contentDocuments['implementation-contract.json'],
  );
  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      binaryStateContract: mutatedBinary,
      nifStateExportContract: mutatedNif,
      terrainResidualMatrix: mutatedTerrain,
      implementationContract: mutatedImplementation,
    }),
    (error) => error instanceof E182Error
      && error.code === 'artifact-invariant-failed'
      && error.message.includes('E182-A004-w060-baseline-fail')
      && error.message.includes('E182-A021-helper-descriptor-flags'),
  );

  assert.throws(
    () => assertNoSecretPatterns(
      'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
      'synthetic-test',
    ),
    (error) => error instanceof E182Error && error.code === 'secret-pattern-detected',
  );
  assert.doesNotThrow(
    () => assertNoSecretPatterns('static evidence only', 'synthetic-safe'),
  );
});

test('E182 report, source fingerprints and six output artifacts close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 4000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /E182/u);
  assert.match(reportText, /round:\s*168/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /W060[^\n]*FAIL|FAIL[^\n]*W060/u);
  assert.match(reportText, /closed[^\n]*2[^\n]*partial[^\n]*4[^\n]*open[^\n]*3|closed=2[^\n]*partial=4[^\n]*open=3/iu);
  assert.match(reportText, /\+0x1c8/u);
  assert.match(reportText, /FUN_006101a0/u);
  assert.match(reportText, /FUN_00611440/u);
  assert.match(reportText, /0x1243/u);
  assert.match(reportText, /byte18=0x80/u);
  assert.match(reportText, /0xFE1F|0xfe1f/u);
  assert.match(reportText, /58/u);
  assert.match(reportText, /2660/u);
  assert.match(reportText, /2718/u);
  assert.match(reportText, /219/u);
  assert.match(reportText, /72/u);
  assert.match(reportText, /883/u);
  for (let index = 1; index <= 8; index += 1) {
    assert.ok(reportText.includes(`E182-R0${index}`));
    assert.ok(reportText.includes(`E182-I0${index}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e182-report'));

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
    [verifierPath, 'gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs'],
    [testPath, 'gayax-web/test/e182-building-terrain-nif-state.test.js'],
  ]) {
    const identity = fileIdentity(filePath);
    assert.ok(reportText.includes(relativePath));
    assert.ok(reportText.includes(identity.sha256));
    assert.ok(reportText.includes(String(identity.bytes)));
    assert.ok(reportText.includes(String(identity.lines)));
  }
});
