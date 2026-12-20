import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E184_ACCEPTANCE_COMMANDS,
  E184_DEPENDENCY_ORDER,
  E184_IMPLEMENTATION_REQUIREMENTS,
  E184_PROHIBITED_CLAIMS,
  E184_RESIDUALS,
  E184Error,
  GENERATED_AT,
  INPUT_PINS,
  LIVE_VMDK_OBSERVATION,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SUPPLEMENTAL_WIRING_PINS,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  inspectOutputDirectory,
  lineCount,
  loadSupplementalWiringBufferSet,
  rejectUnsafeOutputShape,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e184-water-fixed-pipeline-and-controller-residuals.mjs',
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

function runCli(args, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E184_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E184Error: ${code}`, 'u'));
}

function parseStdout(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return JSON.parse(result.stdout);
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
    entry.startsWith('.gayax-e184-stage-')
    || entry.startsWith(`${baseName}.gayax-e184-backup-`)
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

function cloneDocument(name) {
  return structuredClone(baselineArtifacts.contentDocuments[name]);
}

function copyPinnedFixture(rootDirectory) {
  for (const pin of [...INPUT_PINS, ...SUPPLEMENTAL_WIRING_PINS]) {
    const destination = path.join(
      rootDirectory,
      ...pin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
      destination,
    );
  }
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e184-test-'),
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
    || !path.basename(resolvedRoot).startsWith('gayax-e184-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E184 serialization, metadata, 33 primary pins and 3 wiring pins stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E184');
  assert.deepEqual(ROUND.parentEvidenceIds, ['E183', 'E133', 'E98', 'E182']);
  assert.equal(ROUND.round, 172);
  assert.equal(ROUND.issue, 182);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-08+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-08', 'RR-07', 'RR-02']);
  assert.equal(
    ROUND.status,
    'static-pipeline-closed-current-web-render-recomputed-residuals-open',
  );
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierGuiUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierServerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierCompilerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierVmdkExtracted, false);
  assert.equal(READONLY_BOUNDARY.verifierTempCacheRead, false);
  assert.equal(READONLY_BOUNDARY.verifierVmwareTouched, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingArtifactsModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);
  assert.equal(LIVE_VMDK_OBSERVATION.readByVerifier, false);
  assert.equal(LIVE_VMDK_OBSERVATION.usedAsVerifierInput, false);
  assert.equal(LIVE_VMDK_OBSERVATION.vmwareUntouched, true);
  assert.equal(LIVE_VMDK_OBSERVATION.observedBytes, 0);

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'input-pins.json',
    'fixed-function-pipeline-contract.json',
    'water-nif-controller-contract.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.deepEqual(OUTPUT_SCHEMAS, {
    'evidence.json': 'gayax.e184.evidence.v1',
    'input-pins.json': 'gayax.e184.input-pins.v1',
    'fixed-function-pipeline-contract.json':
      'gayax.e184.fixed-function-pipeline-contract.v1',
    'water-nif-controller-contract.json':
      'gayax.e184.water-nif-controller-contract.v1',
    'implementation-contract.json':
      'gayax.e184.implementation-contract.v1',
    'manifest.json': 'gayax.e184.manifest.v1',
  });
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e184-water-fixed-pipeline-and-controller-residuals',
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e184-water-fixed-pipeline-and-controller-residuals',
    ),
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-172-RR-08-RR-07-RR-02-E184-水体固定函数管线与控制器残余取证.md',
  );

  assert.equal(INPUT_PINS.length, 33);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 33);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 33);
  assert.equal(SUPPLEMENTAL_WIRING_PINS.length, 3);
  assert.deepEqual(
    SUPPLEMENTAL_WIRING_PINS.map((pin) => pin.id),
    ['wiring-server-source', 'wiring-source', 'wiring-assets-source'],
  );
  assert.equal(
    new Set(SUPPLEMENTAL_WIRING_PINS.map((pin) => pin.path)).size,
    3,
  );
  const primaryPaths = new Set(INPUT_PINS.map((pin) => pin.path));
  assert.ok(
    SUPPLEMENTAL_WIRING_PINS.every((pin) => !primaryPaths.has(pin.path)),
  );

  const primaryPins = verifyPinnedFiles();
  const supplementalPins = loadSupplementalWiringBufferSet().entries
    .map((entry) => entry.identity);
  assert.equal(primaryPins.length, 33);
  assert.equal(supplementalPins.length, 3);
  assert.ok(primaryPins.every((pin) => pin.matched === true));
  assert.ok(supplementalPins.every((pin) => pin.matched === true));
  assert.deepEqual(
    primaryPins.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
    INPUT_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );
  assert.deepEqual(
    supplementalPins.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
    SUPPLEMENTAL_WIRING_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );

  const inputPins = baselineArtifacts.contentDocuments['input-pins.json'];
  assert.equal(inputPins.primaryPinCount, 33);
  assert.equal(inputPins.supplementalWiringPinCount, 3);
  assert.equal(inputPins.primaryPinsSha256, sha256(stableJson(primaryPins)));
  assert.equal(
    inputPins.supplementalWiringPinsSha256,
    sha256(stableJson(supplementalPins)),
  );
  assert.deepEqual(
    inputPins.primaryPins.map((pin) => pin.path),
    INPUT_PINS.map((pin) => pin.path),
  );

  const secondBuild = buildArtifacts({ rootDirectory: repoRoot });
  assert.deepEqual(
    secondBuild.expectedBuffers,
    baselineArtifacts.expectedBuffers,
  );
  assert.deepEqual(verifyPinnedFiles(), primaryPins);
  assert.deepEqual(
    loadSupplementalWiringBufferSet().entries.map((entry) => entry.identity),
    supplementalPins,
  );
});

test('E184 binary pipeline, GRS proofs and source wiring contracts stay exact', () => {
  const fixed = baselineArtifacts.contentDocuments[
    'fixed-function-pipeline-contract.json'
  ];
  assert.equal(fixed.clientBinary.id, 'client-binary');
  assert.equal(fixed.clientBinary.bytes, 4337664);
  assert.equal(fixed.pe.machine, 332);
  assert.equal(fixed.pe.optionalMagic, 267);
  assert.equal(fixed.pe.imageBaseHex, '0x00400000');
  assert.equal(fixed.pe.entryPointVaHex, '0x00595bd0');
  assert.equal(fixed.pe.sizeOfImageHex, '0x004d2000');
  assert.deepEqual(fixed.pe.sections.map((row) => row.name), [
    '.text',
    '.rdata',
    '.data',
    '.data1',
    '.rsrc',
  ]);
  assert.equal(fixed.functionSpans.length, 7);
  assert.ok(fixed.functionSpans.every((row) => row.matched === true));
  assert.deepEqual(
    fixed.functionSpans.map((row) => row.name),
    [
      'FUN_0060f4c0',
      'FUN_006101a0',
      'FUN_00610620',
      'FUN_00610850',
      'FUN_00611010',
      'FUN_00611440',
      'FUN_00612050',
    ],
  );
  assert.equal(fixed.directCalls.fun00610620.callCount, 15);
  assert.equal(fixed.directCalls.fun00610620.targetCount, 8);
  assert.deepEqual(
    fixed.directCalls.fun00610620.forbiddenTargetsPresent,
    { '0x006087d0': 0, '0x00610810': 0 },
  );
  assert.equal(fixed.directCalls.fun0060f4c0.callCount, 19);
  assert.equal(fixed.directCalls.fun0060f4c0.targetCount, 4);
  assert.equal(fixed.directCalls.targetEntryAnchors.length, 10);
  assert.ok(fixed.directCalls.targetEntryAnchors.every((row) => (
    row.mapped === true
      && row.section === '.text'
      && /^[0-9a-f]{64}$/u.test(row.first16Sha256)
  )));
  assert.deepEqual(fixed.stateCacheTables, {
    alphaTest114: [8, 2, 3, 4, 5, 6, 7, 1],
    blendE8: [2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11],
    cull194ThroughSelector1b4: [2, 3, 2, 3, 3, 2, 1, 1, 0],
    stencilFunc15c: [1, 2, 3, 4, 5, 6, 7, 8],
    stencilOps17c: [1, 2, 3, 4, 5, 6],
    zFunction1c8: [8, 2, 3, 4, 5, 6, 7, 1],
  });
  assert.equal(fixed.filterTable.globalAddressHex, '0x008c20d0');
  assert.equal(fixed.filterTable.rowCount, 9);
  assert.equal(fixed.filterTable.columnCount, 3);
  assert.deepEqual(fixed.filterTable.rows, [
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0],
    [3, 3, 3],
    [1, 1, 3],
    [1, 1, 0],
  ]);
  assert.equal(fixed.filterTable.bssTail.fileBacked, false);
  assert.deepEqual(fixed.filterTable.consumer.rawStates, [17, 16, 18]);
  assert.equal(fixed.filterVsCullBoundary.distinct, true);
  assert.equal(
    fixed.filterVsCullBoundary.e98Correction.zeroBssOnlyConclusionRejected,
    true,
  );
  assert.equal(
    fixed.filterVsCullBoundary.e98Correction.runtimeBacking,
    'initialized-by-FUN_00611440',
  );
  assert.equal(fixed.defaultTemplate.dwordCount, 32);
  assert.equal(fixed.defaultTemplate.matched, true);
  assert.equal(fixed.stageDefaults.stageCount, 8);
  assert.equal(fixed.stageDefaults.cacheStrideBytes, 256);
  assert.equal(fixed.stageDefaults.groups.length, 3);
  assert.ok(Object.values(fixed.stageDefaults.sourceChecks).every(Boolean));
  assert.equal(fixed.factoryRegistrations.count, 18);
  assert.equal(fixed.factoryRegistrations.allTargetsMatched, true);
  assert.equal(fixed.analysisScope.decompEvidencePinIds.length, 12);
  assert.equal(fixed.analysisScope.decompPinsConsumedByAnalyzer.length, 3);
  assert.equal(fixed.analysisScope.otherDecompPinsHashVerifiedOnly.length, 9);

  const water = baselineArtifacts.contentDocuments[
    'water-nif-controller-contract.json'
  ];
  const grs = water.grsArchives;
  assert.deepEqual(grs.totals, {
    decodedBytes: 8283008,
    entryCount: 103,
    md5MatchedCount: 103,
    md5MismatchCount: 0,
    packageCount: 3,
  });
  assert.deepEqual(
    grs.packages.map((row) => ({
      key: row.key,
      pinId: row.pinId,
      root: row.root,
      entryCount: row.entryCount,
      dataLength: row.dataLength,
      dataOffset: row.dataOffset,
      directoryOffset: row.directoryOffset,
      rootHashHex: row.rootHashHex,
    })),
    [
      {
        key: 'nif',
        pinId: 'water-grs',
        root: '/zone/water',
        entryCount: 27,
        dataLength: 7198188,
        dataOffset: 1080,
        directoryOffset: 77,
        rootHashHex: '1c437b8556d1363c0b075447b7cd7d86',
      },
      {
        key: 'png',
        pinId: 'water-png-grs',
        root: '/textures/zone/water',
        entryCount: 38,
        dataLength: 265284,
        dataOffset: 1610,
        directoryOffset: 86,
        rootHashHex: 'd610199a11a7ec7b99d276f4ee54b5c3',
      },
      {
        key: 'dds',
        pinId: 'water-dds-grs',
        root: '/textures/zone/water',
        entryCount: 38,
        dataLength: 819536,
        dataOffset: 1610,
        directoryOffset: 86,
        rootHashHex: '6e78ad9b4a9485ebfd33c99ca7c77797',
      },
    ],
  );
  assert.ok(grs.packages.every((row) => (
    row.entries.every((entry) => (
      entry.md5Matched === true
        && entry.md5 === entry.expectedMd5
        && entry.bytes > 0
        && entry.storedSize > 0
    ))
      && row.decodedMd5MatchedCount === row.entryCount
      && row.decodedMd5MismatchCount === 0
  )));
  assert.equal(grs.nameMatching.caseInsensitive, true);
  assert.equal(grs.nameMatching.nifNames.length, 27);
  assert.equal(grs.nameMatching.pngNames.length, 38);
  assert.equal(grs.nameMatching.ddsNames.length, 38);

  const imported = water.importedAssetVerification;
  assert.equal(imported.manifestAccessorMatchesPinnedMetadata, true);
  assert.equal(imported.nifCount, 27);
  assert.equal(imported.sceneCount, 27);
  assert.equal(imported.textureCount, 38);
  assert.equal(imported.nifAccessorMatchesDecodedGrs, true);
  assert.equal(imported.sceneAndNifHashesMatched, true);
  assert.equal(imported.textureAndSourceHashesMatched, true);
  assert.ok(imported.textures.every((row) => (
    row.runtimeAccessorMatched === true
      && row.sourcePngAccessorMatched === true
      && row.sourceDdsAccessorMatched === true
      && row.bytes > 0
      && row.ddsBytes > 0
      && /^[0-9a-f]{64}$/u.test(row.sha256)
      && /^[0-9a-f]{64}$/u.test(row.ddsSha256)
  )));

  const wiring = water.currentWebWiring;
  assert.equal(wiring.anchors.length, 30);
  assert.equal(wiring.sourceIdentities.length, 5);
  assert.deepEqual(
    wiring.sourceIdentities.map((row) => row.id),
    [
      'wiring-server-source',
      'wiring-source',
      'wiring-assets-source',
      'worlds-source',
      'world-renderer-source',
    ],
  );
  assert.ok(wiring.anchors.every((row) => (
    Number.isInteger(row.line)
      && row.line >= 1
      && Number.isInteger(row.endLine)
      && row.endLine >= row.line
      && /^[0-9a-f]{64}$/u.test(row.snippetSha256)
  )));
  assert.equal(wiring.staleMetadata.staleClaimsAreCurrentTruth, false);
  assert.equal(wiring.staleMetadata.anchors.length, 5);
  assert.equal(wiring.e133Correction.currentRouteAndPayloadWired, true);
  assert.equal(wiring.e133Correction.currentMaterialRendererWired, true);
  assert.equal(wiring.e133Correction.currentRealtimeGameplayWired, false);
  assert.equal(wiring.e133Correction.currentCollisionWired, false);
  assert.equal(wiring.e133Correction.currentSwimmingWired, false);
  assert.equal(wiring.e133Correction.currentServerWaterEntities, false);
  assert.equal(
    wiring.e133Correction.historicalSnapshotIsNotCurrentSourceTruth,
    true,
  );
});

test('E184 native NIF census and static controller facts remain exact', () => {
  const water = baselineArtifacts.contentDocuments[
    'water-nif-controller-contract.json'
  ];
  const census = water.nativeCensus;
  assert.deepEqual(census.aggregate, {
    blockCount: 2161,
    geometryBlockTypes: {
      NiRotatingParticlesData: 10,
      NiTriShapeData: 213,
      NiTriStripsData: 6,
    },
    meshShapeCount: 219,
    meshVertexCount: 50866,
    nifCount: 27,
    parsedBlockCount: 2089,
    particleShapeCount: 10,
    particleVertexCount: 58097,
    shapeCount: 229,
    triangleCount: 90726,
    unresolvedBlockCount: 72,
    unresolvedBlockTypes: {
      NiKeyframeData: 52,
      NiParticleGrowFade: 10,
      NiParticleSystemController: 10,
    },
    vertexCount: 108963,
  });
  assert.equal(census.perNif.length, 27);
  assert.deepEqual(
    census.perNif.map((row) => row.nifId),
    water.grsArchives.nameMatching.nifNames.map((name) => (
      name.replace(/\.nif$/u, '')
    )),
  );
  assert.equal(
    census.perNif.reduce((total, row) => total + row.blocks, 0),
    2161,
  );
  assert.equal(
    census.perNif.reduce((total, row) => total + row.shapeCount, 0),
    229,
  );

  const material = census.materialAndStateCensus;
  assert.equal(material.alphaPropertyBlocks, 30);
  assert.deepEqual(material.alphaPropertyFlags, { 4333: 30 });
  assert.equal(material.alphaShapes, 213);
  assert.equal(material.opaqueShapes, 6);
  assert.deepEqual(material.opaqueShapeIds, [
    'w400#7',
    'w403#7',
    'w403#16',
    'w403#22',
    'w403#28',
    'w404#20',
  ]);
  assert.deepEqual(material.opaqueMaterialNames, ['Default Standard']);
  assert.equal(material.zBufferBlocks, 31);
  assert.deepEqual(material.zBufferBlockFlags, { 1: 4, 3: 27 });
  assert.deepEqual(material.zBufferBlockFunctions, { 3: 31 });
  assert.equal(material.zBufferShapeCount, 229);
  assert.deepEqual(material.zBufferShapeFlags, { 1: 25, 3: 204 });
  assert.deepEqual(material.zBufferShapeFunctions, { 3: 229 });
  assert.equal(material.vertexColorBlocks, 32);
  assert.deepEqual(material.vertexColorBlockFlags, { 0: 32 });
  assert.deepEqual(material.vertexColorBlockModes, { 0: 27, 2: 5 });
  assert.deepEqual(material.vertexColorBlockLightingModes, { 1: 32 });
  assert.equal(material.vertexColorShapeCount, 229);
  assert.deepEqual(material.vertexColorShapeModes, { 0: 204, 2: 25 });
  assert.equal(material.texturingBlocks, 38);
  assert.deepEqual(material.texturingBlockFlags, { 0: 38 });
  assert.deepEqual(material.texturingBlockApplyModes, { 2: 38 });
  assert.equal(material.materialBlocks, 42);
  assert.equal(material.materialNameCount, 8);
  assert.equal(material.materialNameCounts.avartron_water, 23);
  assert.equal(material.materialNameCounts['Default Standard'], 3);
  assert.equal(material.shadeBlocks, 0);
  assert.equal(material.stencilBlocks, 0);
  assert.equal(material.uvModifierCount, 0);

  assert.equal(census.texturePipeline.sourceTextureBlocks, 63);
  assert.equal(census.texturePipeline.allStatic, true);
  assert.equal(census.texturePipeline.allExternal, true);
  assert.deepEqual(census.texturePipeline.formatPreferences, {
    '{"pixelLayout":5,"useMipmaps":2,"alphaFormat":3}': 63,
  });
  assert.equal(census.texturePipeline.baseSlotCount, 229);
  assert.equal(census.texturePipeline.detailSlotCount, 188);
  assert.deepEqual(census.texturePipeline.baseUvSets, { 0: 213, 1: 16 });
  assert.deepEqual(census.texturePipeline.detailUvSets, { 1: 188 });
  assert.equal(census.texturePipeline.detailShapeNifCount, 25);

  const controllers = census.controllerCensus;
  assert.equal(controllers.uvControllerCount, 407);
  assert.deepEqual(controllers.uvControllerFlagsAndSets, {
    'flags=12;uvFlags=0': 202,
    'flags=12;uvFlags=1': 204,
    'flags=8;uvFlags=0': 1,
  });
  assert.deepEqual(controllers.uvControllerUvFlags, { 0: 203, 1: 204 });
  assert.equal(controllers.uvControllerNifCount, 27);
  assert.equal(controllers.uvControllerShapeCount, 219);

  assert.deepEqual(controllers.keyframe, {
    animatedCount: 0,
    controllerCount: 52,
    correction:
      '52/52 static keyframe blocks: 10 exact-zero plus 42 repeated constant transforms; not all zero',
    dataBlockCount: 52,
    exactZeroCount: 10,
    payloadByteLengths: {
      12: 10,
      1632: 5,
      8032: 36,
      8196: 1,
    },
    repeatedConstantCount: 42,
    staticCount: 52,
    targetTypes: { NiNode: 52 },
  });

  assert.equal(controllers.morph.nifId, 'w201');
  assert.equal(controllers.morph.shapeBlockIndex, 39);
  assert.equal(controllers.morph.controllerBlockIndex, 40);
  assert.equal(controllers.morph.dataBlockIndex, 43);
  assert.equal(controllers.morph.morphCount, 6);
  assert.equal(controllers.morph.vertexCount, 30);
  assert.equal(controllers.morph.keyCountPerMorph, 6);
  assert.equal(controllers.morph.totalKeyCount, 36);
  assert.equal(controllers.morph.oneHotWeights, true);
  assert.equal(controllers.morph.tbcAllZero, true);
  assert.equal(controllers.morph.endTime, 1.6666667461395264);
  assert.equal(controllers.morph.runtimeEvaluationClosed, false);

  const particles = controllers.particles;
  assert.equal(particles.controllerCount, 10);
  assert.equal(particles.growFadeCount, 10);
  assert.equal(particles.particleDataCount, 10);
  assert.equal(particles.nifCount, 5);
  assert.equal(particles.shapeCount, 10);
  assert.equal(particles.vertexCount, 58097);
  assert.deepEqual(
    particles.rows.map((row) => [
      row.nifId,
      row.shapeBlockIndex,
      row.controllerBlockIndex,
      row.growFadeBlockIndex,
      row.dataBlockIndex,
      row.controllerPayloadBytes,
      row.controllerTailHex,
    ]),
    [
      ['w102', 274, 275, 276, 281, 224154, '14010000ffffffff01'],
      ['w102', 286, 287, 288, 289, 400154, '20010000ffffffff01'],
      ['w102', 294, 295, 296, 297, 320154, '28010000ffffffff01'],
      ['w103', 301, 302, 303, 308, 400154, '2f010000ffffffff01'],
      ['w103', 313, 314, 315, 316, 240114, '3b010000ffffffff01'],
      ['w201', 162, 163, 164, 169, 200154, 'a4000000ffffffff01'],
      ['w301', 113, 114, 115, 120, 160154, '73000000ffffffff01'],
      ['w301', 125, 126, 127, 128, 140154, '7f000000ffffffff01'],
      ['w302', 93, 94, 95, 100, 120114, '5f000000ffffffff01'],
      ['w302', 105, 106, 107, 108, 120114, '6b000000ffffffff01'],
    ],
  );
  assert.ok(particles.rows.every((row) => (
    row.controllerTypePrefixBytes === 30
      && row.controllerHeader.nextControllerRef === -1
      && row.controllerHeader.flags === 8
      && row.controllerHeader.frequency === 1
      && row.controllerHeader.phase === 0
      && row.controllerHeader.startTime === 0
      && row.controllerHeader.endTime === 16.666667938232422
      && row.controllerHeader.targetRef === row.shapeBlockIndex
      && row.controllerTail.growFadeRef === row.growFadeBlockIndex
      && row.controllerTail.sentinel === -1
      && row.controllerTail.terminalFlag === 1
      && row.growFadeBlockBytes === 38
      && row.growFadePayloadBytes === 16
      && row.growFade.nextControllerRef === -1
      && row.growFade.targetRef === row.controllerBlockIndex
      && row.growFade.grow === 1
      && row.growFade.fade === 0.3333333432674408
      && row.particleData.triangleCount === 0
  )));
  assert.equal(
    particles.rows.reduce((total, row) => total
      + row.particleData.vertexCount, 0),
    58097,
  );
});

test('E184 runtime recomputation and mock GL trace stay exact and non-runtime', () => {
  const water = baselineArtifacts.contentDocuments[
    'water-nif-controller-contract.json'
  ];
  const runtime = water.runtimeRecomputation;
  assert.deepEqual(runtime.totals, {
    alphaBlendedShapeCount: 213,
    baseUv0ShapeCount: 203,
    baseUv1ShapeCount: 16,
    deferredParticleShapeCount: 10,
    depthWriteShapeCount: 6,
    materialInstanceCount: 219,
    opaqueShapeCount: 6,
    rawDepthWriteShapeCount: 203,
    renderedShapeCount: 219,
    sceneCount: 27,
    skippedShapeCount: 10,
    sourceShapeCount: 229,
    textureCount: 33,
    triangleCount: 90726,
    tristripsShapeCount: 6,
    vertexCount: 50866,
  });
  assert.equal(runtime.rows.length, 27);
  assert.equal(
    runtime.rows.reduce((total, row) => total + row.renderedShapeCount, 0),
    219,
  );
  assert.equal(runtime.textureCoverage.canonicalPngCount, 38);
  assert.equal(runtime.textureCoverage.usedCount, 33);
  assert.equal(runtime.textureCoverage.omittedCount, 5);
  assert.equal(runtime.textureCoverage.omittedAreDetailOnly, true);
  assert.deepEqual(runtime.textureCoverage.omittedTextureFileNames, [
    'w102_02.png',
    'w103_02.png',
    'w201_02.png',
    'w301_02.png',
    'w302_02.png',
  ]);
  assert.deepEqual(runtime.depthWritePolicy, {
    actualDepthWriteShapeCount: 6,
    actualOpaqueWriteCount: 6,
    actualWritesOutsideRawRequestCount: 0,
    rawDepthWriteShapeCount: 203,
    rawWriteRequestsSuppressed: 197,
    transparentRawDepthWriteShapeCount: 197,
    transparentShapeCount: 213,
  });
  assert.equal(runtime.residualAccounting.uniqueCodeCount, 8);
  assert.deepEqual(runtime.residualAccounting.underlyingNifCounts, {
    depthEnum: 27,
    detail: 25,
    lightingFogReflectionRefraction: 27,
    morph: 1,
    particles: 5,
    transparentDepthWritePolicy: 25,
    transparentSorting: 27,
    uv: 27,
  });
  assert.deepEqual(runtime.residualAccounting.underlyingShapeCounts, {
    depthEnum: 219,
    detail: 188,
    lightingFogReflectionRefraction: 219,
    morph: 1,
    particles: 10,
    transparentDepthWritePolicy: 197,
    transparentSorting: 213,
    uv: 219,
  });
  assert.deepEqual(runtime.residualAccounting.perNifRendererResidualCounts, {
    'depth-function-enum-label-inferred': 27,
    'detail-and-dark-texture-stages-deferred': 25,
    'morph-runtime-deferred': 1,
    'original-lighting-fog-reflection-refraction-deferred': 27,
    'particle-evaluation-deferred': 5,
    'transparent-depth-write-policy-deferred': 25,
    'transparent-sorting-deferred': 27,
    'uv-controller-runtime-deferred': 27,
  });

  const mock = water.mockGpuTrace;
  assert.equal(mock.mockOnly, true);
  assert.equal(mock.realGpuExecuted, false);
  assert.equal(mock.realBrowserExecuted, false);
  assert.equal(mock.totalCalls, 1140);
  assert.equal(mock.operationCount, 14);
  assert.deepEqual(mock.operations, {
    activeTexture: 1,
    bindTexture: 220,
    bindVertexArray: 220,
    blendFunc: 7,
    depthFunc: 1,
    depthMask: 14,
    disable: 9,
    drawElements: 219,
    enable: 8,
    uniform1f: 219,
    uniform1i: 1,
    uniform3fv: 219,
    uniformMatrix4fv: 1,
    useProgram: 1,
  });
  assert.deepEqual(mock.cleanup, [
    { name: 'bindVertexArray', args: [null] },
    { name: 'bindTexture', args: [3553, null] },
    { name: 'depthMask', args: [true] },
    { name: 'disable', args: [3042] },
    { name: 'disable', args: [2884] },
  ]);
  assert.deepEqual(mock.cleanupRestored, {
    blendDisabled: true,
    cullDisabled: true,
    depthMaskTrue: true,
    textureNull: true,
    vertexArrayNull: true,
  });
  assert.deepEqual(mock.drawStats, {
    alphaBlendedShapeCount: 213,
    depthWriteShapeCount: 6,
    drawCalls: 219,
    drawnNifIds: runtime.rows.map((row) => row.nifId),
    drawnShapeCount: 219,
    materialCount: 219,
    opaqueShapeCount: 6,
    rawDepthWriteShapeCount: 203,
    triangles: 90726,
    vertices: 50866,
  });
  assert.equal(
    mock.shaderBoundary.fragmentMain.join('\n'),
    'vec4 texel = texture(uTexture, vUv);\noutColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
  );
  assert.equal(
    mock.shaderBoundary.lightingFogReflectionRefractionInWaterShader,
    false,
  );
  assert.equal(mock.shaderBoundary.sortingInWaterShader, false);
});

test('E184 implementation contract, manifest and invariant mutations fail closed', () => {
  const implementation = baselineArtifacts.contentDocuments[
    'implementation-contract.json'
  ];
  assert.equal(E184_RESIDUALS.length, 10);
  assert.equal(E184_IMPLEMENTATION_REQUIREMENTS.length, 10);
  assert.equal(E184_PROHIBITED_CLAIMS.length, 6);
  assert.equal(E184_DEPENDENCY_ORDER.length, 8);
  assert.equal(E184_ACCEPTANCE_COMMANDS.length, 6);
  assert.ok(E184_RESIDUALS.every((row) => row.status === 'open'));
  assert.equal(implementation.residualSummary.total, 10);
  assert.equal(implementation.residualSummary.open, 10);
  assert.equal(implementation.residualSummary.closed, 0);
  assert.equal(implementation.residualSummary.runtimeClosedCount, 0);
  assert.equal(implementation.residualSummary.acceptanceStatus, 'not-accepted');
  assert.ok(implementation.wiringState.currentMaterialWiringMateriallyPresent);
  assert.equal(implementation.wiringState.currentRealtimeGameplayWired, false);
  assert.equal(implementation.wiringState.currentCollisionWired, false);
  assert.equal(implementation.wiringState.currentSwimmingWired, false);
  assert.equal(implementation.wiringState.currentServerWaterEntities, false);
  assert.equal(implementation.wiringState.browserExecutionClaimed, false);
  assert.equal(implementation.wiringState.realGpuExecutionClaimed, false);
  assert.equal(implementation.runtimeClaim, false);
  assert.equal(implementation.evidenceGrade, 'C');

  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.evidenceGrade, 'C');
  assert.equal(evidence.totals.primaryInputPins, 33);
  assert.equal(evidence.totals.supplementalWiringPins, 3);
  assert.equal(evidence.totals.runtimeRenderedShapes, 219);
  assert.equal(evidence.totals.mockGlCalls, 1140);
  assert.equal(evidence.totals.openResiduals, 10);
  assert.equal(evidence.outputSet.reportOutsideOutputSet, true);

  const assertions = baselineArtifacts.invariants.assertions;
  assert.equal(assertions.total, baselineArtifacts.invariants.results.length);
  assert.equal(assertions.passed, assertions.total);
  assert.equal(assertions.failed, 0);
  assert.equal(assertions.uniqueIds, assertions.total);
  assert.equal(
    new Set(baselineArtifacts.invariants.results.map((row) => row.id)).size,
    assertions.total,
  );
  assert.ok(
    baselineArtifacts.invariants.results.every((row) => row.passed === true),
  );

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.inputPinCount, 33);
  assert.equal(manifest.wiringSourceCount, 3);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.equal(manifest.assertionIds.length, assertions.total);
  assert.ok(CONTENT_OUTPUT_NAMES.every((name) => (
    manifest.files[name].bytes === baselineHashes[name].bytes
      && manifest.files[name].lines === baselineHashes[name].lines
      && manifest.files[name].sha256 === baselineHashes[name].sha256
  )));
  assert.deepEqual(
    verifyManifestDocument(
      manifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.contentDocuments['input-pins.json'],
    ),
    {
      assertionCount: assertions.total,
      contentFileCount: 5,
      inputPinCount: 33,
      manifestSelfExcluded: true,
      matched: true,
      wiringSourceCount: 3,
    },
  );

  const mutatedEvidence = cloneDocument('evidence.json');
  mutatedEvidence.readonlyBoundary.verifierNetworkUsed = true;
  mutatedEvidence.liveVmdkObservation.readByVerifier = true;
  mutatedEvidence.inputSummary.primaryPinsSha256 = '0'.repeat(64);
  mutatedEvidence.totals.mockGlCalls = 1;
  mutatedEvidence.outputSet.files = ['evidence.json'];

  const mutatedPins = cloneDocument('input-pins.json');
  mutatedPins.primaryPins[0].matched = false;

  const mutatedFixed = cloneDocument('fixed-function-pipeline-contract.json');
  mutatedFixed.filterTable.rows[0][0] = 9;
  mutatedFixed.stageDefaults.groups.pop();

  const mutatedWater = cloneDocument('water-nif-controller-contract.json');
  mutatedWater.nativeCensus.aggregate.shapeCount = 230;
  mutatedWater.nativeCensus.materialAndStateCensus.alphaShapes = 223;
  mutatedWater.runtimeRecomputation.totals.renderedShapeCount = 218;
  mutatedWater.mockGpuTrace.totalCalls = 1139;
  mutatedWater.currentWebWiring.anchors.pop();

  const mutatedImplementation = cloneDocument('implementation-contract.json');
  mutatedImplementation.report.path = 'wrong-report-path.md';
  mutatedImplementation.residuals[0].status = 'closed';
  mutatedImplementation.implementationRequirements.pop();
  mutatedImplementation.prohibitedClaims = [];

  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      inputPinsDocument: mutatedPins,
      fixedFunctionContract: mutatedFixed,
      waterContract: mutatedWater,
      implementationContract: mutatedImplementation,
    }),
    (error) => {
      if (
        !(error instanceof E184Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return [
        'E184-A006',
        'E184-A007',
        'E184-A008',
        'E184-A012',
        'E184-A014',
        'E184-A021',
        'E184-A025',
        'E184-A033',
        'E184-A034',
        'E184-A044',
        'E184-A050',
        'E184-A054',
        'E184-A060',
        'E184-A062',
        'E184-A064',
        'E184-A068',
        'E184-A069',
      ].every((id) => error.message.includes(id));
    },
  );

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total -= 1;
  mutatedManifest.totals.mockGlCalls = 1;
  mutatedManifest.inputPinCount = 32;
  mutatedManifest.wiringSourceCount = 2;
  mutatedManifest.selfExcluded = false;
  mutatedManifest.files['manifest.json'] = {
    kind: 'self',
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.contentDocuments['input-pins.json'],
    ),
    (error) => (
      error instanceof E184Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-file-evidence.json')
        && error.message.includes('manifest-assertions')
        && error.message.includes('manifest-totals')
        && error.message.includes('manifest-input-pins')
        && error.message.includes('manifest-wiring-sources')
        && error.message.includes('manifest-exact-set')
        && error.message.includes('manifest-self-exclusion')
    ),
  );
});

test('E184 CLI writes atomically, stays byte-stable and enforces strict modes', () => {
  const firstRun = parseStdout(baselineRun);
  assert.equal(firstRun.mode, 'write');
  assert.equal(firstRun.outputSource, 'environment');
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.deepEqual(firstRun.assertionIds, baselineArtifacts.manifestDocument.assertionIds);
  assert.equal(firstRun.readback.checked, 6);
  assert.equal(firstRun.readback.matched, 6);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(firstRun.derived, baselineArtifacts.derived);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondDirectory = path.join(temporaryRoot, 'second-write');
  const secondRun = runCli(['--write'], secondDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.equal(secondRun.stderr, '');
  const secondPayload = parseStdout(secondRun);
  assert.equal(secondPayload.mode, 'write');
  assert.deepEqual(secondPayload.files, firstRun.files);
  assert.deepEqual(outputIdentities(secondDirectory), baselineHashes);
  assert.deepEqual(
    outputBuffers(secondDirectory),
    outputBuffers(baselineDirectory),
  );
  assert.deepEqual(workspaceSiblingNoise(secondDirectory), []);

  const rewriteRun = runCli(['--write'], baselineDirectory);
  assert.equal(rewriteRun.status, 0, rewriteRun.stderr);
  assert.deepEqual(outputIdentities(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  for (const name of OUTPUT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineDirectory, name));
    assert.ok(buffer.equals(baselineArtifacts.expectedBuffers[name]));
    const text = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(text)), text);
    assert.equal(text.endsWith('\n'), true);
    assert.equal(text.includes('\r'), false);
  }
  const manifest = JSON.parse(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json'), 'utf8'),
  );
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.equal(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json'), 'utf8')
      .includes(baselineHashes['manifest.json'].sha256),
    false,
  );

  const verifyRun = runCli(['--verify'], baselineDirectory);
  const verifyPayload = parseStdout(verifyRun);
  const noArgRun = runCli([], baselineDirectory);
  const noArgPayload = parseStdout(noArgRun);
  assert.equal(verifyPayload.mode, 'readback');
  assert.equal(noArgPayload.mode, 'readback');
  assert.equal(verifyPayload.outputSource, 'environment');
  assert.equal(noArgPayload.outputSource, 'environment');
  const comparable = (payload) => ({
    assertions: payload.assertions,
    assertionIds: payload.assertionIds,
    derived: payload.derived,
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
  for (const invalid of [
    ['--audit'],
    ['--help'],
    ['--verify', '--write'],
    ['--write', '--verify'],
    ['write'],
    ['--write', '.'],
    ['--verify', 'some-dir'],
    ['--write', 'extra-one', 'extra-two'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalid),
      (error) => (
        error instanceof E184Error
          && error.code === 'unsupported-arguments'
      ),
    );
  }
  assertCliFailure(
    runCli(['--audit'], baselineDirectory),
    'unsupported-arguments',
  );
  assertCliFailure(
    runCli(['--write', 'some-dir'], baselineDirectory),
    'unsupported-arguments',
  );
});

test('E184 output gates reject tamper, missing, extra, non-regular, link and secret content', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;
  const expectedBuffers = baselineArtifacts.expectedBuffers;

  const tampered = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tampered, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E184Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], tampered),
    'output-content-mismatch',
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
      error instanceof E184Error && error.code === 'output-content-mismatch'
    ),
  );

  const nonStable = copyOutput('non-stable-json');
  const evidencePath = path.join(nonStable, 'evidence.json');
  const parsedEvidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
  fs.writeFileSync(
    evidencePath,
    `${JSON.stringify(parsedEvidence, null, 4)}\n`,
    'utf8',
  );
  assert.throws(
    () => verifyExpectedOutputs(nonStable, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E184Error && error.code === 'output-content-mismatch'
    ),
  );

  const extra = copyOutput('extra-output');
  fs.writeFileSync(path.join(extra, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extra);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E184Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(extra, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E184Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--write'], extra),
    'output-shape-violation',
  );
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const missing = copyOutput('missing-output');
  fs.rmSync(path.join(missing, 'implementation-contract.json'));
  const missingShape = inspectOutputDirectory(missing);
  assert.deepEqual(missingShape.missingExpectedEntries, [
    'implementation-contract.json',
  ]);
  assert.throws(
    () => verifyExpectedOutputs(missing, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E184Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], missing),
    'readback-incomplete',
  );

  const nonRegular = copyOutput('non-regular-output');
  const evidenceTarget = path.join(nonRegular, 'evidence.json');
  fs.rmSync(evidenceTarget);
  fs.mkdirSync(evidenceTarget);
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntryDetails, [
    { kind: 'directory', name: 'evidence.json' },
  ]);
  assert.throws(
    () => verifyExpectedOutputs(nonRegular, expectedTexts, expectedBuffers),
    (error) => (
      error instanceof E184Error
        && error.code === 'non-regular-output-entries'
    ),
  );
  assertCliFailure(
    runCli(['--verify'], nonRegular),
    'output-shape-violation',
  );

  const fileRoot = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(fileRoot, 'plain file\n');
  const fileShape = inspectOutputDirectory(fileRoot);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E184Error
        && error.code === 'output-directory-is-not-a-directory'
    ),
  );

  const absent = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absent);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(
    runCli(['--verify'], absent),
    'readback-incomplete',
  );

  const linkedRoot = path.join(temporaryRoot, 'linked-root');
  createDirectoryLink(baselineDirectory, linkedRoot);
  try {
    const linkedShape = inspectOutputDirectory(linkedRoot);
    assert.equal(
      linkedShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => rejectUnsafeOutputShape(linkedShape),
      (error) => (
        error instanceof E184Error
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
    const leafShape = inspectOutputDirectory(linkedLeaf);
    assert.deepEqual(leafShape.expectedNonRegularEntryDetails, [
      { kind: 'symlink-or-junction', name: 'evidence.json' },
    ]);
    assert.throws(
      () => verifyExpectedOutputs(linkedLeaf, expectedTexts, expectedBuffers),
      (error) => (
        error instanceof E184Error
          && error.code === 'non-regular-output-entries'
      ),
    );
    assertCliFailure(
      runCli(['--write'], linkedLeaf),
      'output-shape-violation',
    );
  } finally {
    removeLink(leafPath);
  }

  const secret = copyOutput('secret-output');
  const secretEvidence = cloneDocument('evidence.json');
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secret, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secret,
      {
        ...expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => (
      error instanceof E184Error && error.code === 'secret-pattern-detected'
    ),
  );
});

test('E184 atomic writer restores prior bytes and removes stage/backup noise', () => {
  const target = path.join(temporaryRoot, 'atomic-target');
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  const marker = Buffer.from(
    '\n{"atomicRollbackSentinel":"preserve-exactly"}\n',
    'utf8',
  );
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
        error instanceof E184Error
        && error.code === 'injected-write-failure'
        && error.message.includes(failpoint)
      ),
      failpoint,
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
      error instanceof E184Error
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
      error instanceof E184Error
        && error.code === 'injected-write-failure'
    ),
  );
  assert.equal(fs.existsSync(absentTarget), false);
  assert.deepEqual(workspaceSiblingNoise(absentTarget), []);
});

test('E184 all 36 pins and both pin groups fail closed independently', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  copyPinnedFixture(pinnedCopyRoot);
  const copiedPrimary = verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot);
  const copiedSupplemental = verifyPinnedFiles(
    SUPPLEMENTAL_WIRING_PINS,
    pinnedCopyRoot,
  );
  assert.equal(copiedPrimary.length, 33);
  assert.equal(copiedSupplemental.length, 3);
  assert.ok(copiedPrimary.every((pin) => pin.matched === true));
  assert.ok(copiedSupplemental.every((pin) => pin.matched === true));

  for (const [pins, label] of [
    [INPUT_PINS, 'primary'],
    [SUPPLEMENTAL_WIRING_PINS, 'supplemental'],
  ]) {
    for (const pin of pins) {
      const pinPath = path.join(pinnedCopyRoot, ...pin.path.split('/'));
      const original = fs.readFileSync(pinPath);
      const mutated = Buffer.from(original);
      mutated[0] ^= 0x01;
      fs.writeFileSync(pinPath, mutated);
      assert.throws(
        () => verifyPinnedFiles([pin], pinnedCopyRoot),
        (error) => (
          error instanceof E184Error
            && error.code === 'input-pin-mismatch'
            && error.message.includes(pin.id)
        ),
        `${label}:${pin.id}`,
      );
      fs.writeFileSync(pinPath, original);
    }
  }
  assert.ok(
    verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot)
      .every((row) => row.matched === true),
  );
  assert.ok(
    verifyPinnedFiles(SUPPLEMENTAL_WIRING_PINS, pinnedCopyRoot)
      .every((row) => row.matched === true),
  );

  const primaryPin = INPUT_PINS.find((pin) => pin.id === 'water-assets-json');
  const primaryPath = path.join(
    pinnedCopyRoot,
    ...primaryPin.path.split('/'),
  );
  const primaryOriginal = fs.readFileSync(primaryPath);
  const primaryMutated = Buffer.from(primaryOriginal);
  primaryMutated[0] ^= 0x01;
  fs.writeFileSync(primaryPath, primaryMutated);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E184Error
        && error.code === 'input-pin-mismatch'
        && error.message.includes(primaryPin.id)
    ),
  );
  fs.writeFileSync(primaryPath, primaryOriginal);

  const supplementalPin = SUPPLEMENTAL_WIRING_PINS[0];
  const supplementalPath = path.join(
    pinnedCopyRoot,
    ...supplementalPin.path.split('/'),
  );
  const supplementalOriginal = fs.readFileSync(supplementalPath);
  const supplementalMutated = Buffer.from(supplementalOriginal);
  supplementalMutated[0] ^= 0x01;
  fs.writeFileSync(supplementalPath, supplementalMutated);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E184Error
        && error.code === 'input-pin-mismatch'
        && error.message.includes(supplementalPin.id)
    ),
  );
  fs.writeFileSync(supplementalPath, supplementalOriginal);
  assert.equal(buildArtifacts({ rootDirectory: pinnedCopyRoot })
    .manifestDocument.fileCount, 6);

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles([INPUT_PINS[0]], emptyPinRoot),
    (error) => (
      error instanceof E184Error
        && error.code === 'input-missing'
        && error.message.includes(INPUT_PINS[0].id)
        && error.message.includes('ENOENT')
    ),
  );

  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E184Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
});

test('E184 report, verifier, test and six outputs close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 12000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E184/u);
  assert.match(reportText, /round:\s*172/u);
  assert.match(reportText, /issue:\s*182/u);
  assert.match(reportText, /routeKey:\s*RR-08\+RR-07\+RR-02/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /outputSetMember=false/u);
  assert.match(
    reportText,
    new RegExp(`${baselineArtifacts.invariants.assertions.total}\\/${baselineArtifacts.invariants.assertions.total}`, 'u'),
  );
  for (const token of [
    'FUN_00610620',
    'FUN_0060f4c0',
    'FUN_00611440',
    'FUN_0060f9f0',
    '0x008c20d0',
    '103/103',
    '8,283,008',
    '2,161',
    '2,089',
    '72',
    '229',
    '219',
    '108,963',
    '90,726',
    '407',
    '52/52',
    '1,140',
    '33',
    'w400#7',
    'w201',
    '0.3333333432674408',
    '1.6666667461395264',
    '16.666667938232422',
  ]) {
    assert.ok(reportText.includes(token), `report missing ${token}`);
  }
  for (let index = 1; index <= 10; index += 1) {
    assert.ok(reportText.includes(`E184-R${String(index).padStart(2, '0')}`));
    assert.ok(reportText.includes(`E184-I${String(index).padStart(2, '0')}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e184-report'));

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
    [
      verifierPath,
      'gayax-web/scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs',
    ],
    [
      testPath,
      'gayax-web/test/e184-water-fixed-pipeline-and-controller-residuals.test.js',
    ],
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
