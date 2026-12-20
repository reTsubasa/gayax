import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ALPHA_STATE_INDEX_TABLE,
  ALPHA_TEST_FUNCTION_TABLE,
  CONTENT_OUTPUT_NAMES,
  CULL_TABLE_C,
  DEFAULT_OUTPUT_DIRECTORY,
  E185Error,
  E185_DEPENDENCY_ORDER,
  E185_IMPLEMENTATION_REQUIREMENTS,
  E185_PROHIBITED_CLAIMS,
  E185_RESIDUALS,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  STENCIL_TABLE_A,
  STENCIL_TABLE_B,
  TIME_DISASM_MARKERS,
  UV_DISASM_MARKERS,
  Z_FUNCTION_TABLE,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  buildControllerContract,
  buildMaterialStateContract,
  buildSourceContract,
  canonicalize,
  inspectOutputDirectory,
  lineCount,
  loadParentEvidence,
  rejectUnsafeOutputShape,
  roundTo,
  sha256,
  stableJson,
  validateParentEvidence,
  verifyArtifactInvariants,
  verifyClientBinary,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedFiles,
} from '../scripts/verify-e185-material-controller-state.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e185-material-controller-state.mjs',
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
      GAYAX_E185_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E185Error: ${code}`, 'u'));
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
    entry.startsWith('.gayax-e185-stage-')
    || entry.startsWith(`${baseName}.gayax-e185-backup-`)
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

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e185-test-'),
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
    || !path.basename(resolvedRoot).startsWith('gayax-e185-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E185 serialization, frozen metadata, all pins and input immutability stay exact', () => {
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

  assert.equal(ROUND.evidenceId, 'E185');
  assert.equal(ROUND.round, 173);
  assert.equal(ROUND.issue, 185);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-06+RR-07');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07']);
  assert.equal(ROUND.status, 'static-contract-closed-runtime-residuals-open');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'material-state-contract.json',
    'alpha-runtime-contract.json',
    'controller-contract.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 6);
  assert.equal(OUTPUT_LOGICAL_ROOT, 'gayax-web/output/reverse-e185-material-controller-state');
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(repoRoot, 'gayax-web', 'output', 'reverse-e185-material-controller-state'),
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-173-RR-06-RR-07-E185-材质Alpha控制器与粒子静态合同纠偏.md',
  );

  assert.equal(INPUT_PINS.length, 32);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.id)).size, 32);
  assert.equal(new Set(INPUT_PINS.map((pin) => pin.path)).size, 32);
  const pinsBefore = verifyPinnedFiles();
  assert.equal(pinsBefore.length, 32);
  assert.ok(pinsBefore.every((row) => row.matched === true));
  assert.deepEqual(
    pinsBefore.map((row) => [row.id, row.path, row.bytes, row.lines, row.sha256]),
    INPUT_PINS.map((pin) => [
      pin.id,
      pin.path,
      pin.bytes,
      pin.lines,
      pin.sha256,
    ]),
  );

  const sourceContract = buildSourceContract({
    byId: Object.fromEntries(INPUT_PINS.map((pin) => {
      const buffer = fs.readFileSync(
        path.join(repoRoot, ...pin.path.split('/')),
      );
      return [pin.id, {
        pin,
        buffer,
        text: buffer.toString('utf8'),
        identity: pinsBefore.find((row) => row.id === pin.id),
      }];
    })),
  });
  assert.equal(sourceContract.environmentMesh.rawNifStatePreserved, true);
  assert.equal(sourceContract.environmentMesh.noSorterPreserved, false);
  assert.equal(sourceContract.environmentRawState.gpuVisibleStateApplied, false);
  assert.equal(sourceContract.worldRenderer.rawNifStateGpuApplicationPresent, false);
  assert.equal(sourceContract.nifControllerRuntime.uvControllerIndexImplemented, true);
  assert.equal(sourceContract.nifFormat.extraParsersAbsent.length, 3);
  assert.equal(sourceContract.portalOneParticle.candidateLayoutOnly, true);

  const immutableDirectory = path.join(temporaryRoot, 'immutable-check');
  const secondBuild = buildArtifacts({ rootDirectory: repoRoot });
  const immutableRun = runCli(['--write'], immutableDirectory);
  assert.equal(immutableRun.status, 0, immutableRun.stderr);
  assert.deepEqual(
    secondBuild.expectedBuffers['manifest.json'],
    baselineArtifacts.expectedBuffers['manifest.json'],
  );
  assert.deepEqual(verifyPinnedFiles(), pinsBefore);
});

test('E185 material census freezes seven NIFs, dark slots and non-stencil boundaries', () => {
  const material = baselineArtifacts.contentDocuments['material-state-contract.json'];
  assert.equal(material.archive.bytes, 25584414);
  assert.equal(material.archive.sha256, INPUT_PINS.find((pin) => pin.id === 'specials-grs').sha256);
  assert.equal(material.archive.entryCount, 191);
  assert.equal(material.archive.nifEntryCount, 190);
  assert.deepEqual(
    {
      targets: material.aggregate.targetCount,
      blocks: material.aggregate.blockCount,
      shapes: material.aggregate.shapeCount,
      vertices: material.aggregate.vertexCount,
      triangles: material.aggregate.triangleCount,
      uvSets: material.aggregate.uvSetCount,
    },
    {
      targets: 7,
      blocks: 96,
      shapes: 8,
      vertices: 833,
      triangles: 934,
      uvSets: 12,
    },
  );
  assert.equal(material.aggregate.shapesWithStencil, 0);
  assert.equal(material.aggregate.shapesWithAlpha, 3);
  assert.equal(material.aggregate.shapesWithVertexColors, 1);
  assert.deepEqual(material.aggregate.applyModes, { 0: 4, 2: 4 });
  assert.deepEqual(material.aggregate.vertexModes, { 0: 7, 2: 1 });
  assert.deepEqual(material.aggregate.lightingModes, { 1: 8 });
  assert.deepEqual(material.aggregate.zBufferFlags, { 1: 1, 3: 7 });
  assert.deepEqual(material.aggregate.zBufferFunctions, { 3: 8 });
  assert.deepEqual(material.aggregate.alphaFlags, { 4109: 1, 13036: 2 });
  assert.deepEqual(material.aggregate.darkSlotShapes, [
    { nifName: 'el_dg_obj01.NIF', shapeBlockIndex: 6, slots: ['base', 'dark'] },
    { nifName: 'el_dg_obj04.NIF', shapeBlockIndex: 4, slots: ['base', 'dark'] },
    { nifName: 'el_dg_obj05.NIF', shapeBlockIndex: 4, slots: ['base', 'dark'] },
    { nifName: 'el_dg_obj06.NIF', shapeBlockIndex: 4, slots: ['base', 'dark'] },
  ]);
  assert.equal(material.correctionFacts.noStencilTargetCount, 8);
  assert.equal(
    material.correctionFacts.missingStencilDoesNotAuthorizeDefaultDrawMode,
    true,
  );
  assert.equal(material.correctionFacts.darkSlotsAreRealVisibleShapeSlots, true);
  assert.equal(material.correctionFacts.darkSlotsUseUvSetOne, true);
  assert.equal(material.correctionFacts.particleMaterialAlpha, 0.4000000059604645);
  assert.deepEqual(material.correctionFacts.particleEmissive, [1, 1, 1]);
  assert.equal(material.correctionFacts.inlineFunctionBitsAreAllZero, true);
  assert.equal(material.correctionFacts.explicitZBufferFunctionFieldIsThree, true);
  assert.deepEqual(
    material.pairwiseTargetFacts.bearPair.equalPayloadBlockIndexes,
    [0, 1, 2, 5, 6, 8, 9],
  );
  assert.deepEqual(
    material.pairwiseTargetFacts.bearPair.equalRawBlockIndexes,
    [0, 1, 2, 5, 6, 8, 9],
  );
  assert.deepEqual(
    material.pairwiseTargetFacts.bearPair.differingBlockIndexes,
    [3, 4, 7, 10],
  );
  assert.equal(material.pairwiseTargetFacts.bearPair.targetPropertyPayloadIdentity.allEqual, true);
  assert.equal(material.boundary.staticNifFactsOnly, true);
  assert.equal(material.boundary.runtimeMaterialOrPixelResultObserved, false);
  assert.equal(material.boundary.noSorterConsumerClosed, false);
  assert.equal(material.boundary.explicitZBufferRuntimeObjectPathClosed, false);
  assert.equal(material.boundary.stencilAbsenceDefaultPathClosed, false);
  assert.equal(material.runtimeClaim, false);
  assert.equal(material.staticOnly, true);
});

test('E185 alpha and zBuffer raw-state formulas preserve noSorter and non-interchangeability', () => {
  const alpha = baselineArtifacts.contentDocuments['alpha-runtime-contract.json'];
  assert.equal(alpha.binary.bytes, 4337664);
  assert.equal(alpha.binary.pe.entryPointVa, '0x00595bd0');
  assert.equal(alpha.functions.length, 7);
  assert.equal(alpha.directCalls.length, 5);
  assert.equal(alpha.codeAnchors.length, 3);
  assert.deepEqual(alpha.tables.alphaStateIndexTable, ALPHA_STATE_INDEX_TABLE);
  assert.deepEqual(alpha.tables.alphaTestFunctionTable, ALPHA_TEST_FUNCTION_TABLE);
  assert.deepEqual(alpha.tables.stencilTableA, STENCIL_TABLE_A);
  assert.deepEqual(alpha.tables.stencilTableB, STENCIL_TABLE_B);
  assert.deepEqual(alpha.tables.cullTableC, CULL_TABLE_C);
  assert.deepEqual(alpha.tables.zFunctionTable, Z_FUNCTION_TABLE);
  assert.deepEqual(
    alpha.alphaStateContract.rawStateWrites.map((row) => row.rawState),
    [27, 19, 20, 15, 25, 24],
  );
  assert.equal(
    alpha.alphaStateContract.decode.noSorterMask,
    '0x2000',
  );
  assert.equal(
    alpha.alphaStateContract.noSorterObservation.producerFieldDecoded,
    true,
  );
  assert.equal(
    alpha.alphaStateContract.noSorterObservation.bitReadInPinnedDecompilation,
    false,
  );
  assert.equal(
    alpha.alphaStateContract.noSorterObservation.consumerTraced,
    false,
  );

  const bears = alpha.targetCases.filter((row) => row.alpha.flags === 13036);
  assert.equal(bears.length, 2);
  assert.ok(bears.every((row) => (
    row.alpha.test === true
      && row.alpha.blend === false
      && row.alpha.noSorter === true
      && row.alpha.sourceBlend === 6
      && row.alpha.destinationBlend === 7
      && row.alpha.rawTableProjection.alphaBlendEnable === 0
      && row.alpha.rawTableProjection.sourceBlendRawState === null
      && row.alpha.rawTableProjection.destinationBlendRawState === null
      && row.alpha.rawTableProjection.alphaTestEnable === 1
      && row.alpha.rawTableProjection.testFunctionRawState === 5
      && row.alpha.rawTableProjection.alphaReferenceRawState === 128
      && row.zBuffer.staticRaw14 === 1
      && row.zBuffer.staticRaw23 === 4
  )));

  const particle = alpha.targetCases.find((row) => (
    row.nifName === 'es_firecol.NIF' && row.shapeBlockIndex === 16
  ));
  assert.equal(particle.alpha.flags, 4109);
  assert.equal(particle.alpha.test, false);
  assert.equal(particle.alpha.blend, true);
  assert.equal(particle.alpha.sourceBlend, 6);
  assert.equal(particle.alpha.destinationBlend, 0);
  assert.equal(particle.alpha.noSorter, false);
  assert.equal(particle.alpha.rawTableProjection.alphaBlendEnable, 1);
  assert.equal(particle.alpha.rawTableProjection.sourceBlendRawState, 5);
  assert.equal(particle.alpha.rawTableProjection.destinationBlendRawState, 2);
  assert.equal(particle.alpha.rawTableProjection.alphaTestEnable, 0);
  assert.equal(particle.alpha.rawTableProjection.testFunctionRawState, null);
  assert.equal(particle.zBuffer.flags, 1);
  assert.equal(particle.zBuffer.staticRaw14, 0);
  assert.equal(particle.zBuffer.staticRaw23, 4);
  assert.equal(particle.material.alpha, 0.4000000059604645);
  assert.deepEqual(particle.material.emissive, [1, 1, 1]);

  assert.equal(alpha.alphaStateContract.nonInterchangeability.bearTestDoesNotEnableBlend, true);
  assert.equal(alpha.alphaStateContract.nonInterchangeability.particleBlendDoesNotEnableTest, true);
  assert.equal(alpha.alphaStateContract.nonInterchangeability.testOnlySubmitsReferenceAndFunction, true);
  assert.equal(alpha.alphaStateContract.nonInterchangeability.blendOnlySubmitsFactorsNotTestFields, true);
  assert.equal(alpha.fixedPropertyContract.explicitZBuffer.doNotUseInlineFunctionBitsAsFunctionIndex, true);
  assert.equal(alpha.fixedPropertyContract.explicitZBuffer.inlineBitsAreZeroOnAllTargets, true);
  assert.equal(alpha.fixedPropertyContract.explicitZBuffer.cases.defaultZBufferFlags3Function3.shapeCount, 7);
  assert.equal(alpha.fixedPropertyContract.explicitZBuffer.cases.superSprayFlags1Function3.shapeCount, 1);
  assert.equal(alpha.fixedPropertyContract.stencilAndCull.targetStencilPresentCount, 0);
  assert.equal(alpha.fixedPropertyContract.stencilAndCull.defaultObjectAndLiveCullSelectionClosed, false);
  assert.equal(alpha.fixedPropertyContract.lightingAndMaterialSubmission.lightingRawState, 137);
  assert.deepEqual(
    alpha.fixedPropertyContract.lightingAndMaterialSubmission.materialSourceRawStates,
    [145, 146, 147, 148],
  );
  assert.equal(
    alpha.fixedPropertyContract.lightingAndMaterialSubmission
      .perFieldFinalDeviceMaterialAndPixelBehaviorClosed,
    false,
  );
  assert.deepEqual(alpha.boundary.parentResidualsStillOpen, [
    'E160-R01',
    'E160-R02',
    'E160-R03',
    'E112-R09',
    'E112-R10',
    'E112-R11',
  ]);

  const evidence = baselineArtifacts.contentDocuments['evidence.json'];
  assert.deepEqual(
    evidence.sourceStateContract.worldRenderer.resolvePrimitiveAlphaDroppedFields,
    ['testFunction', 'noSorter'],
  );
  assert.deepEqual(
    evidence.sourceStateContract.environmentMesh.normalizeAlphaDroppedFields,
    ['testFunction', 'noSorter'],
  );
  assert.equal(evidence.sourceStateContract.environmentMesh.rawNifStatePreserved, true);
  assert.equal(evidence.sourceStateContract.environmentRawState.gpuVisibleStateApplied, false);
  assert.equal(evidence.sourceStateContract.worldRenderer.rawNifStateReadByDrawPasses.length, 0);
  assert.equal(evidence.sourceStateContract.worldRenderer.emissiveShaderConsumed, false);
});

test('E185 controllers freeze UV keys, empty keyframe, SuperSpray candidate layout and non-extrapolation', () => {
  const pinnedEntryMap = Object.fromEntries(INPUT_PINS.map((pin) => {
    const buffer = fs.readFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
    );
    return [pin.id, {
      pin,
      buffer,
      text: buffer.toString('utf8'),
      identity: verifyPinnedFiles([pin])[0],
    }];
  }));
  const pinned = {
    entries: Object.values(pinnedEntryMap),
    byId: pinnedEntryMap,
  };
  const material = buildMaterialStateContract({
    grsEntry: pinned.byId['specials-grs'],
  });
  const parents = loadParentEvidence(pinned);
  const controller = buildControllerContract({
    materialContract: material,
    parentEvidence: parents,
    pinned,
  });
  const binaryAnalysis = verifyClientBinary(repoRoot);
  const alpha = baselineArtifacts.contentDocuments['alpha-runtime-contract.json'];
  const parentCrossCheck = validateParentEvidence({
    pinned,
    parents,
    materialContract: material,
    alphaContract: alpha,
    controllerContract: controller,
  });
  assert.equal(parentCrossCheck.E181.targetCount, 7);
  assert.equal(parentCrossCheck.E182.genericDescriptorNotAutoAppliedToExplicitZBuffer, true);
  assert.equal(parentCrossCheck.E165.status, 'open');

  assert.equal(controller.uvControllers.count, 4);
  assert.equal(controller.uvControllers.allEndTime, 6.6666669845581055);
  assert.equal(controller.uvControllers.allInterpolation, 'quadratic');
  assert.equal(
    controller.uvControllers.sharedDataPayloadSha256,
    '5be7fa5eaa5ba2b7c4ebbe02ef89c574ae74ea81c58e49aeac0fc44c220d2ad6',
  );
  assert.ok(controller.uvControllers.rows.every((row) => (
    row.controller.endTime === 6.6666669845581055
      && row.controller.frequency === 1
      && row.controller.phase === 0
      && row.controller.startTime === 0
      && row.controller.uvFlags === 0
      && row.targetGeometryUvSetCount === 2
      && row.data.keyGroupCount === 4
      && row.data.nonEmptyKeyGroupCount === 1
      && row.data.totalKeyCount === 2
      && row.data.groups[1].interpolation === 2
      && JSON.stringify(row.data.groups[1].keys) === JSON.stringify([
        [0, 0, 0, 1.0000001192092896],
        [6.6666669845581055, 1, 1.0000001192092896, 0],
      ])
  )));
  assert.equal(controller.uvControllers.runtimeBoundary.exactQuadraticWrapPhaseAndWritebackClosed, false);
  assert.deepEqual(controller.uvControllers.runtimeBoundary.uvDisassembly.markers, UV_DISASM_MARKERS);
  assert.deepEqual(controller.uvControllers.runtimeBoundary.timeDisassembly.markers, TIME_DISASM_MARKERS);

  const keyframe = controller.keyframe.row;
  assert.equal(keyframe.ancestor.blockIndex, 3);
  assert.equal(keyframe.ancestor.name, 'Loft02');
  assert.equal(keyframe.ancestor.controllerRef, 4);
  assert.equal(keyframe.controller.dataRef, 5);
  assert.equal(keyframe.data.payloadHex, '000000000000000000000000');
  assert.equal(keyframe.data.rotationKeyCount, 0);
  assert.equal(keyframe.data.translationKeyCount, 0);
  assert.equal(keyframe.data.scaleKeyCount, 0);
  assert.equal(keyframe.data.nonEmptyKeyCount, 0);
  assert.equal(keyframe.data.borrowedExternalKeyframeData, false);
  assert.equal(controller.keyframe.parentContrast.e98Summary.rotationKeyCount, 4);
  assert.equal(controller.keyframe.parentContrast.e98RawKeyCountNotBorrowed, true);
  assert.equal(controller.keyframe.residualId, 'E185-R05');

  const particle = controller.particle.row;
  const system = particle.systemController;
  assert.equal(particle.shape.blockIndex, 16);
  assert.equal(particle.shape.name, 'SuperSpray');
  assert.equal(particle.shape.controllerRef, 17);
  assert.equal(system.header.endTime, 3.3333334922790527);
  assert.equal(system.stateHeader.slotCount, 55);
  assert.equal(system.stateHeader.activeCount, 9);
  assert.equal(system.records.finiteRecordCount, 26);
  assert.equal(system.records.nonFiniteRecordCount, 29);
  assert.equal(system.records.outOfRangeSlotIndexCount, 40);
  assert.equal(system.records.matchingSlotIndexCount, 11);
  assert.equal(system.records.uniqueSlotIndexCount, 24);
  assert.equal(system.semantics, 'candidate-layout-not-full-particle-simulator');
  assert.equal(system.candidateFields.length, 20);
  assert.equal(system.candidateFields.find((row) => row.offset === 26).f32, 300);
  assert.equal(system.candidateFields.find((row) => row.offset === 78).f32, 600);
  assert.equal(particle.growFade.grow, 0.03333333507180214);
  assert.equal(particle.growFade.fade, 0.6666666865348816);
  assert.equal(particle.parentCorrections.e98PortalSystemEndTime, 16.666667938232422);
  assert.equal(particle.parentCorrections.e98PortalGrow, 0.3333333432674408);
  assert.equal(particle.parentCorrections.portalValuesMustNotBeExtrapolatedToEsFirecol, true);
  assert.equal(particle.particleData.vertexCount, 55);
  assert.equal(particle.particleData.triangleCount, 0);
  assert.equal(particle.particleData.activeParticleCount, 9);
  assert.equal(particle.particleData.allQuaternionsExactIdentity, true);
  assert.equal(particle.particleData.allActiveSizesPositive, true);
  assert.equal(particle.synthesizedParticleExport.cardCount, 27);
  assert.equal(particle.synthesizedParticleExport.expectedWebVertexCount, 108);
  assert.equal(particle.synthesizedParticleExport.expectedWebTriangleCount, 54);
  assert.equal(particle.synthesizedParticleExport.expectedWebIndexCount, 162);
  assert.equal(
    particle.synthesizedParticleExport.parityStatus,
    'not-runtime-parity-static-synthesis-only',
  );
  assert.equal(particle.portalOneCandidateLayoutComparison.noSimulatorOrEmissionClaim, true);
  assert.equal(controller.implementationGap.environmentExporterControllerSerialization, 'none');
  assert.equal(controller.implementationGap.environmentRuntimeAnimationPresent, false);
  assert.equal(controller.boundary.e165R05StillOpen, true);
  assert.equal(controller.boundary.particleSimulatorImplementedByVerifier, false);
  assert.equal(binaryAnalysis.functions.length, 7);
});

test('E185 implementation contract, manifest self-exclusion and invariant mutations fail closed', () => {
  const implementation = baselineArtifacts.contentDocuments['implementation-contract.json'];
  assert.equal(E185_RESIDUALS.length, 7);
  assert.equal(E185_IMPLEMENTATION_REQUIREMENTS.length, 9);
  assert.equal(E185_PROHIBITED_CLAIMS.length, 13);
  assert.equal(E185_DEPENDENCY_ORDER.length, 7);
  assert.equal(implementation.residualSummary.total, 7);
  assert.equal(implementation.residualSummary.open, 7);
  assert.equal(implementation.residualSummary.closedThisRound, 0);
  assert.deepEqual(implementation.residualSummary.ids, [
    'E185-R01',
    'E185-R02',
    'E185-R03',
    'E185-R04',
    'E185-R05',
    'E185-R06',
    'E185-R07',
  ]);
  assert.ok(implementation.residuals.every((row) => row.status === 'open'));
  assert.equal(implementation.implementationRequirements[0].id, 'E185-I01');
  assert.equal(implementation.implementationRequirements[8].id, 'E185-I09');
  assert.equal(implementation.runtimeClaim, false);
  assert.equal(implementation.evidenceGrade, 'C');

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.fileCount, 6);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files['manifest.json'], undefined);
  assert.ok(CONTENT_OUTPUT_NAMES.every((name) => (
    manifest.files[name].bytes === baselineHashes[name].bytes
      && manifest.files[name].lines === baselineHashes[name].lines
      && manifest.files[name].sha256 === baselineHashes[name].sha256
  )));
  assert.deepEqual(manifest.assertions, baselineArtifacts.invariants.assertions);
  assert.deepEqual(manifest.totals, baselineArtifacts.totals);
  assert.equal(
    manifest.files['manifest.json'] === undefined,
    true,
  );

  const mutatedEvidence = cloneDocument('evidence.json');
  mutatedEvidence.readonlyBoundary.verifierNetworkUsed = true;
  mutatedEvidence.closureSummary.alphaProducerConsumersClosed = true;
  mutatedEvidence.correctionHighlights.noStencilShapes = 1;
  mutatedEvidence.sourceStateContract.environmentMesh.noSorterPreserved = true;
  mutatedEvidence.sourceStateContract.environmentRawState.gpuVisibleStateApplied = true;
  mutatedEvidence.sourceStateContract.worldRenderer.rawNifStateGpuApplicationPresent = true;
  mutatedEvidence.sourceStateContract.nifFormat.extraParsersAbsent = [];
  mutatedEvidence.sourceStateContract.portalOneParticle.candidateLayoutOnly = false;
  mutatedEvidence.parentCrossCheck.E165.status = 'closed';
  mutatedEvidence.totals.particleSlotCount = 54;

  const mutatedMaterial = cloneDocument('material-state-contract.json');
  mutatedMaterial.aggregate.darkSlotShapes.pop();
  mutatedMaterial.boundary.runtimeMaterialOrPixelResultObserved = true;

  const mutatedAlpha = cloneDocument('alpha-runtime-contract.json');
  mutatedAlpha.targetCases.find((row) => row.alpha.flags === 4109).alpha.noSorter = true;
  mutatedAlpha.fixedPropertyContract.explicitZBuffer.residualId = 'closed';
  mutatedAlpha.fixedPropertyContract.lightingAndMaterialSubmission
    .perFieldFinalDeviceMaterialAndPixelBehaviorClosed = true;

  const mutatedController = cloneDocument('controller-contract.json');
  mutatedController.keyframe.row.data.borrowedExternalKeyframeData = true;
  mutatedController.particle.row.systemController.records.nonFiniteRecordCount = 28;
  mutatedController.particle.row.systemController.candidateFields[0].f32 = 301;
  mutatedController.particle.row.synthesizedParticleExport.expectedWebVertexCount = 107;
  mutatedController.boundary.e165R05StillOpen = false;

  const mutatedImplementation = cloneDocument('implementation-contract.json');
  mutatedImplementation.residuals[0].status = 'closed';
  mutatedImplementation.prohibitedClaims = [];
  mutatedImplementation.materialContractSummary.shapesWithStencil = 1;

  assert.throws(
    () => verifyArtifactInvariants({
      evidence: mutatedEvidence,
      materialStateContract: mutatedMaterial,
      alphaRuntimeContract: mutatedAlpha,
      controllerContract: mutatedController,
      implementationContract: mutatedImplementation,
    }),
    (error) => {
      if (
        !(error instanceof E185Error)
        || error.code !== 'artifact-invariant-failed'
      ) {
        return false;
      }
      return [
        'E185-A002-readonly-boundary',
        'E185-A004-evidence-totals',
        'E185-A005-evidence-closure-summary',
        'E185-A012-material-dark-slots',
        'E185-A014-material-boundary',
        'E185-A022-alpha-particle-case',
        'E185-A025-alpha-z-object-boundary',
        'E185-A027-alpha-lighting-material-contract',
        'E185-A033-keyframe-empty-contract',
        'E185-A035-particle-record-census',
        'E185-A036-particle-candidate-fields',
        'E185-A039-particle-synthesis',
        'E185-A040-controller-gaps-and-boundaries',
        'E185-A041-source-identity-and-environment-mesh',
        'E185-A042-source-environment-raw-state',
        'E185-A043-source-world-renderer',
        'E185-A044-source-runtime-and-parser',
        'E185-A045-source-portal-candidate',
        'E185-A046-source-no-sorter-gap',
        'E185-A047-parent-cross-check',
        'E185-A048-implementation-identity-residuals',
        'E185-A049-implementation-requirements-and-claims',
        'E185-A050-implementation-summaries',
        'E185-A051-evidence-corrections-and-cross-totals',
      ].every((id) => error.message.includes(id));
    },
  );

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  mutatedManifest.assertions.total = 55;
  mutatedManifest.totals.inputPins = 31;
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
    ),
    (error) => (
      error instanceof E185Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-file-evidence.json')
        && error.message.includes('manifest-assertions')
        && error.message.includes('manifest-totals')
    ),
  );
  const selfHashManifest = structuredClone(manifest);
  selfHashManifest.selfExcluded = false;
  selfHashManifest.files['manifest.json'] = {
    kind: 'self',
    bytes: 1,
    lines: 1,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => verifyManifestDocument(
      selfHashManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
    ),
    (error) => (
      error instanceof E185Error
        && error.code === 'manifest-mismatch'
        && error.message.includes('manifest-output-set')
        && error.message.includes('manifest-self-exclusion')
    ),
  );
  assert.doesNotThrow(() => verifyManifestDocument(
    manifest,
    baselineArtifacts.contentDocuments,
    baselineArtifacts.invariants,
    baselineArtifacts.totals,
  ));
});

test('E185 CLI writes atomically, stays byte-stable and enforces strict readback modes', () => {
  assert.ok(baselineRun.stdout.length > 0);
  const firstRun = JSON.parse(baselineRun.stdout);
  assert.equal(firstRun.mode, 'write');
  assert.deepEqual(firstRun.assertions, baselineArtifacts.invariants.assertions);
  assert.equal(firstRun.assertions.total, 56);
  assert.equal(firstRun.assertions.passed, 56);
  assert.equal(firstRun.assertions.failed, 0);
  assert.equal(firstRun.readback.checked, 6);
  assert.equal(firstRun.readback.matched, 6);
  assert.equal(firstRun.readback.manifestSelfExcluded, true);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);

  const secondRun = runCli(['--write'], baselineDirectory);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.deepEqual(outputIdentities(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );

  const buffers = outputBuffers(baselineDirectory);
  for (const name of OUTPUT_NAMES) {
    assert.ok(buffers[name].equals(baselineArtifacts.expectedBuffers[name]));
    assert.equal(stableJson(JSON.parse(buffers[name].toString('utf8'))), buffers[name].toString('utf8'));
  }
  const manifest = JSON.parse(buffers['manifest.json'].toString('utf8'));
  assert.deepEqual(Object.keys(manifest.files).sort(), [...CONTENT_OUTPUT_NAMES].sort());
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.files['manifest.json'], undefined);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(manifest.files[name].sha256, baselineHashes[name].sha256);
    assert.equal(manifest.files[name].bytes, baselineHashes[name].bytes);
    assert.equal(manifest.files[name].lines, baselineHashes[name].lines);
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
  for (const invalid of [
    ['--audit'],
    ['--verify', '--write'],
    ['write'],
    ['--write', '.'],
  ]) {
    assert.throws(
      () => assertSupportedArguments(invalid),
      (error) => (
        error instanceof E185Error && error.code === 'unsupported-arguments'
      ),
    );
  }
  const invalidArgumentRun = runCli(['--audit'], baselineDirectory);
  assertCliFailure(invalidArgumentRun, 'unsupported-arguments');
});

test('E185 output gates reject tamper, missing, extra, non-regular, link and secret content', () => {
  const expectedTexts = baselineArtifacts.expectedTexts;

  const tamperedDirectory = copyOutput('tampered-output');
  fs.appendFileSync(path.join(tamperedDirectory, 'evidence.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E185Error && error.code === 'output-content-mismatch'
    ),
  );
  assertCliFailure(runCli(['--verify'], tamperedDirectory), 'output-content-mismatch');

  const extraDirectory = copyOutput('extra-output');
  fs.writeFileSync(path.join(extraDirectory, 'sentinel.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extraDirectory);
  assert.deepEqual(extraShape.unexpectedEntries, ['sentinel.txt']);
  assert.throws(
    () => rejectUnsafeOutputShape(extraShape),
    (error) => (
      error instanceof E185Error && error.code === 'output-shape-violation'
    ),
  );
  assert.throws(
    () => verifyExpectedOutputs(
      extraDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E185Error && error.code === 'unexpected-output-entries'
    ),
  );
  assertCliFailure(runCli(['--write'], extraDirectory), 'output-shape-violation');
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
    (error) => (
      error instanceof E185Error && error.code === 'missing-output-entries'
    ),
  );
  assertCliFailure(runCli(['--verify'], missingDirectory), 'readback-incomplete');

  const nonRegularDirectory = copyOutput('non-regular-output');
  const evidenceTarget = path.join(nonRegularDirectory, 'evidence.json');
  fs.rmSync(evidenceTarget);
  fs.mkdirSync(evidenceTarget);
  const nonRegularShape = inspectOutputDirectory(nonRegularDirectory);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntries, ['evidence.json']);
  assert.throws(
    () => verifyExpectedOutputs(
      nonRegularDirectory,
      expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    (error) => (
      error instanceof E185Error
        && error.code === 'non-regular-output-entries'
    ),
  );

  const filePath = path.join(temporaryRoot, 'not-a-directory.txt');
  fs.writeFileSync(filePath, 'plain file\n');
  const fileShape = inspectOutputDirectory(filePath);
  assert.equal(fileShape.directoryError, 'output-directory-is-not-a-directory');
  assert.throws(
    () => rejectUnsafeOutputShape(fileShape),
    (error) => (
      error instanceof E185Error
        && error.code === 'output-directory-is-not-a-directory'
    ),
  );

  const absentDirectory = path.join(temporaryRoot, 'absent-output');
  const absentShape = inspectOutputDirectory(absentDirectory);
  assert.equal(absentShape.exists, false);
  assert.deepEqual(absentShape.missingExpectedEntries, OUTPUT_NAMES);
  assertCliFailure(runCli(['--verify'], absentDirectory), 'readback-incomplete');

  const linkPath = path.join(temporaryRoot, 'linked-output');
  createDirectoryLink(baselineDirectory, linkPath);
  try {
    const linkShape = inspectOutputDirectory(linkPath);
    assert.equal(
      linkShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(runCli(['--verify'], linkPath), 'output-directory-is-symlink-or-junction');
  } finally {
    removeLink(linkPath);
  }

  const secretDirectory = copyOutput('secret-output');
  const secretEvidence = cloneDocument('evidence.json');
  secretEvidence.syntheticSecretNote =
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz';
  const secretText = stableJson(secretEvidence);
  const secretBuffer = Buffer.from(secretText, 'utf8');
  fs.writeFileSync(path.join(secretDirectory, 'evidence.json'), secretBuffer);
  assert.throws(
    () => verifyExpectedOutputs(
      secretDirectory,
      {
        ...expectedTexts,
        'evidence.json': secretText,
      },
      {
        ...baselineArtifacts.expectedBuffers,
        'evidence.json': secretBuffer,
      },
    ),
    (error) => (
      error instanceof E185Error && error.code === 'secret-pattern-detected'
    ),
  );
});

test('E185 pin drift, missing inputs and secret patterns fail closed', () => {
  const pinnedCopyRoot = path.join(temporaryRoot, 'pinned-copy');
  for (const pin of INPUT_PINS) {
    const destination = path.join(
      pinnedCopyRoot,
      ...pin.path.split('/'),
    );
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(
      path.join(repoRoot, ...pin.path.split('/')),
      destination,
    );
  }
  const copiedPins = verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot);
  assert.equal(copiedPins.length, 32);
  assert.ok(copiedPins.every((row) => row.matched === true));

  for (const pin of INPUT_PINS) {
    const pinPath = path.join(pinnedCopyRoot, ...pin.path.split('/'));
    const original = fs.readFileSync(pinPath);
    const mutated = Buffer.from(original);
    mutated[0] ^= 0x01;
    fs.writeFileSync(pinPath, mutated);
    assert.throws(
      () => verifyPinnedFiles([pin], pinnedCopyRoot),
      (error) => (
        error instanceof E185Error
          && error.code === 'input-pin-mismatch'
          && error.message.includes(pin.id)
      ),
      pin.id,
    );
    fs.writeFileSync(pinPath, original);
  }
  assert.ok(verifyPinnedFiles(INPUT_PINS, pinnedCopyRoot).every((row) => row.matched));

  const mutatedSourcePath = path.join(
    pinnedCopyRoot,
    'gayax-web',
    'public',
    'environment-nif-state.js',
  );
  const mutatedSource = fs.readFileSync(mutatedSourcePath);
  mutatedSource[0] ^= 0x01;
  fs.writeFileSync(mutatedSourcePath, mutatedSource);
  assert.throws(
    () => buildArtifacts({ rootDirectory: pinnedCopyRoot }),
    (error) => (
      error instanceof E185Error && error.code === 'input-pin-mismatch'
    ),
  );

  const emptyPinRoot = path.join(temporaryRoot, 'empty-pin-root');
  fs.mkdirSync(emptyPinRoot);
  assert.throws(
    () => verifyPinnedFiles([INPUT_PINS[0]], emptyPinRoot),
    (error) => (
      error instanceof E185Error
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
        error instanceof E185Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
});

test('E185 report, script, test and six output artifacts close as one evidence bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 10000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E185/u);
  assert.match(reportText, /round:\s*173/u);
  assert.match(reportText, /issue:\s*185/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /56\/56|56\s*项?断言|56 assertions/u);
  assert.match(reportText, /FUN_00610850/u);
  assert.match(reportText, /FUN_00610620/u);
  assert.match(reportText, /FUN_00611010/u);
  assert.match(reportText, /FUN_00613f70/u);
  assert.match(reportText, /noSorter/u);
  assert.match(reportText, /0x2000/u);
  assert.match(reportText, /0x0e/u);
  assert.match(reportText, /0x17/u);
  assert.match(reportText, /13036/u);
  assert.match(reportText, /4109/u);
  assert.match(reportText, /3\.3333334922790527/u);
  assert.match(reportText, /0\.03333333507180214/u);
  assert.match(reportText, /0\.6666666865348816/u);
  assert.match(reportText, /6\.6666669845581055/u);
  assert.match(reportText, /27/u);
  assert.match(reportText, /108/u);
  assert.match(reportText, /162/u);
  assert.match(reportText, /candidate-layout-not-full-particle-simulator/u);
  for (let index = 1; index <= 7; index += 1) {
    assert.ok(reportText.includes(`E185-R0${index}`));
  }
  for (let index = 1; index <= 9; index += 1) {
    assert.ok(reportText.includes(`E185-I0${index}`));
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e185-report'));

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
    [verifierPath, 'gayax-web/scripts/verify-e185-material-controller-state.mjs'],
    [testPath, 'gayax-web/test/e185-material-controller-state.test.js'],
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
