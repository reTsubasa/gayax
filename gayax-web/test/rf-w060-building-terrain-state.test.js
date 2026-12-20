import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  RF_W060_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W060_EVIDENCE_BOUNDARY,
  RF_W060_FROZEN_INPUTS,
  RF_W060_RAW_PARITY_REPRESENTATIVE_IDS,
  RF_W060_SCHEMA,
  RF_W060_SCREEN_CUT_STEP_COUNT,
  RF_W060_SCREEN_GRID_SIZE,
  RF_W060_SELECTED_DETAIL_LIMIT,
  RF_W060_SELECTED_SCREENING_IDS,
  RF_W060_WORK_ITEM,
  RF_W060_ZONE_IDS,
  evaluateRfW060BuildingTerrainStateQA,
  loadLiveRfW060Inputs,
  validateRfW060Report,
} from '../src/rf-w060-building-terrain-state-qa.js';
import {
  RF_W060_DEFAULT_OUTPUT_PATH,
  parseRfW060Args,
  runRfW060QaCli,
} from '../scripts/qa-rf-w060-building-terrain-state.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'qa-rf-w060-building-terrain-state.mjs',
);
const LIVE_GENERATED_AT = '2026-12-20T00:00:00.000Z';

let temporaryRoot;
let liveBundle;
let liveReport;

function temporaryPath(name) {
  return path.join(temporaryRoot, name);
}

before(async () => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-rf-w060-'));
  liveBundle = await loadLiveRfW060Inputs({
    repoRoot,
    generatedAt: LIVE_GENERATED_AT,
  });
  liveReport = evaluateRfW060BuildingTerrainStateQA(liveBundle);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-rf-w060-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('RF-W060 frozen input metadata matches the declared source contract', () => {
  assert.equal(liveBundle.inputMetadata.files.length, 7);
  assert.equal(liveBundle.inputMetadata.allFrozenHashesMatched, true);
  for (const [index,key] of [
    'clientBinary',
    'buildingGrs',
    'group0Grs',
    'objectsGrs',
    'specialsGrs',
    'environmentJson',
    'terrainJson',
  ].entries()) {
    const expected = RF_W060_FROZEN_INPUTS[key];
    const actual = liveBundle.inputMetadata.files[index];
    assert.equal(actual.key, key);
    assert.equal(actual.path, expected.relativePath);
    assert.equal(actual.actualBytes, expected.bytes);
    assert.equal(actual.actualSha256, expected.sha256);
    assert.equal(actual.bytesMatched, true);
    assert.equal(actual.sha256Matched, true);
  }
  assert.deepEqual(
    liveBundle.inputMetadata.terrainHeightFiles.map((entry) => entry.zoneId),
    [...RF_W060_ZONE_IDS],
  );
  assert.equal(liveBundle.rawCandidateCount, 883);
});

test('RF-W060 live report validates and preserves every fail-closed gate', () => {
  assert.deepEqual(validateRfW060Report(liveReport), {
    valid: true,
    failures: [],
  });
  assert.equal(liveReport.schema, RF_W060_SCHEMA);
  assert.equal(liveReport.workItem, RF_W060_WORK_ITEM);
  assert.equal(liveReport.generatedAt, LIVE_GENERATED_AT);
  assert.equal(liveReport.status, 'FAIL');
  assert.equal(liveReport.evidenceGrade, 'C');
  assert.deepEqual(liveReport.failureCodes, [
    'default-property-descriptor-chain-unresolved',
    'default-state-semantics-unproven',
    'environment-state-consumer-loss',
    'grounding-mismatch-candidates',
    'nif-state-export-fields-missing',
    'original-nif-state-semantics-not-established',
    'runtime-adjudication-required',
    'terrain-decomposition-residual-beyond-3m',
    'terrain-decomposition-unexplained',
  ]);
  for (const key of [
    'staticOnly',
    'runtimeClaim',
    'originalParityClaimed',
    'productChangesApplied',
    'productMutationAllowed',
  ]) {
    assert.equal(
      liveReport.evidenceBoundary[key],
      RF_W060_EVIDENCE_BOUNDARY[key],
    );
  }
  assert.equal(liveReport.evidenceBoundary.staticOnly, true);
  assert.equal(liveReport.evidenceBoundary.runtimeClaim, false);
  assert.equal(liveReport.evidenceBoundary.originalParityClaimed, false);
  assert.equal(liveReport.evidenceBoundary.productChangesApplied, false);
  assert.equal(liveReport.evidenceBoundary.productMutationAllowed, false);
  assert.equal(liveReport.authorization.productMutationAllowed, false);
  assert.equal(liveReport.authorization.readOnly, true);
  assert.equal(liveReport.authorization.gitWritePerformed, false);
  assert.deepEqual(
    Object.fromEntries(Object.entries(liveReport.checks).map(([
      checkId,
      check,
    ]) => [checkId, check.status])),
    {
      inputIntegrity: 'PASS',
      binaryFunctionIntegrity: 'PASS',
      binaryDefaultStateSemantics: 'FAIL',
      buildingGroundingRecomputation: 'PASS',
      groundingCandidates: 'FAIL',
      rawClientWebParity: 'PASS',
      nifStateCensus: 'PASS',
      stateExportConsumerBoundary: 'FAIL',
      terrainDecomposition: 'FAIL',
      terrainFootprintScreening: 'PASS',
      runtimeAdjudication: 'FAIL',
    },
  );

  assert.equal(liveReport.summary.zonesEvaluated, 6);
  assert.equal(liveReport.summary.rawCandidateCount, 883);
  assert.deepEqual(liveReport.summary.candidateClassCounts, {
    'environment-group': 279,
    bridge: 52,
    building: 552,
  });
  assert.deepEqual(liveReport.summary.candidateZoneCounts, {
    199: 220,
    299: 280,
    399: 150,
    410: 4,
    499: 153,
    599: 76,
  });
});

test('RF-W060 raw client parity and NIF state census match frozen values', () => {
  const raw = liveReport.rawClientWebParity;
  assert.deepEqual(raw.rawMappingVerification, {
    groupAssetsPrepared: 40,
    rawGroupTableRowsVerified: 302,
    rawGroupInstancesMapped: 302,
    rawNifModelsResolved: 149,
    storedModelLookups: 813,
    rawNifHashesVerified: 813,
    parsedNifModels: 149,
    nonIdentityNifRoots: 0,
    synthesizedParticleShapes: 13,
    exportedGroupPrimitives: 2718,
    exportedGroupMaterials: 2718,
    exportedGroupVertices: 289728,
    exportedVisibleShapesMatchLookupCensus: true,
  });
  assert.equal(raw.parity.groupInstances, 302);
  assert.equal(raw.parity.components, 4186);
  assert.equal(raw.parity.primitives, 10194);
  assert.equal(raw.parity.vertices, 981988);
  assert.equal(raw.parity.exactMaxAbsError, 0.000798561276);
  assert.equal(raw.parity.preFloat32WebTwoStageMaxAbsClientUnits, 1.16e-10);
  assert.equal(raw.parity.wrongRotationOrder.maxAbsError, 560.642860674);
  assert.equal(
    raw.parity.missingParentScaleOnChildTranslation.maxAbsError,
    451.825497209,
  );
  assert.deepEqual(
    raw.representativeInstances.map((entry) => entry.instanceId),
    [...RF_W060_RAW_PARITY_REPRESENTATIVE_IDS],
  );

  const census = liveReport.nifStateCensus;
  assert.equal(census.modelLevel.referencedModelNifCount, 149);
  assert.equal(census.modelLevel.totalShapes, 6707);
  assert.equal(census.modelLevel.appCulledShapes, 5667);
  assert.equal(census.modelLevel.visibleShapes, 1040);
  assert.equal(census.modelLevel.visibleExplicitStencil, 21);
  assert.equal(census.modelLevel.visibleWithZBuffer, 1040);
  assert.deepEqual(census.modelLevel.stencilStates, {
    'enabled=false|drawMode=3|flags=0': 21,
  });
  assert.deepEqual(census.modelLevel.zBufferFlags, { 1: 10, 3: 1030 });
  assert.deepEqual(census.modelLevel.zBufferFunctions, { 3: 1040 });

  assert.equal(census.lookupLevel.componentModelLookupCount, 813);
  assert.equal(census.lookupLevel.totalShapes, 12743);
  assert.equal(census.lookupLevel.appCulledShapes, 10025);
  assert.equal(census.lookupLevel.visibleShapes, 2718);
  assert.equal(census.lookupLevel.visibleExplicitStencil, 58);
  assert.equal(census.lookupLevel.visibleMissingStencil, 2660);
  assert.equal(census.lookupLevel.visibleWithZBuffer, 2718);
  assert.equal(census.lookupLevel.rotatingParticleShapes, 28);
  assert.deepEqual(census.lookupLevel.stencilStates, {
    'enabled=false|drawMode=3|flags=0': 58,
  });
  assert.deepEqual(census.lookupLevel.zBufferFlags, { 1: 25, 3: 2693 });
  assert.deepEqual(census.lookupLevel.zBufferFunctions, { 3: 2718 });
  for (const value of Object.values(census.consistency)) {
    assert.equal(value, true);
  }

  const boundary = liveReport.exportConsumerBoundary;
  assert.equal(boundary.export.exportedPrimitiveCount, 2718);
  assert.equal(boundary.export.exportedVertexCount, 289728);
  assert.equal(boundary.export.allPrimitivesDoubleSided, true);
  assert.equal(boundary.export.allMaterialsDoubleSided, true);
  assert.equal(boundary.export.primitivesWithStencilField, 0);
  assert.equal(boundary.export.primitivesWithZBufferField, 0);
  assert.deepEqual(boundary.export.hardcodedDoubleSidedLineNumbers, [755, 777]);
  assert.equal(boundary.consumer.environmentPathDisablesCullFace, true);
  assert.equal(boundary.consumer.terrainPathDisablesCullFace, true);
  assert.equal(
    boundary.consumer.environmentPathStencilOrDepthPropertyReference,
    false,
  );
  assert.equal(boundary.consumer.waterSeparateZBufferContractPresent, true);
});

test('RF-W060 binary contract preserves proven reads and unresolved defaults', () => {
  const contract = liveReport.binaryStateContract;
  assert.deepEqual(
    contract.functions.map((entry) => [
      entry.name,
      entry.bytes,
      entry.hashMatched,
    ]),
    [
      ['FUN_00610620', 432, true],
      ['FUN_00608900', 940, true],
      ['FUN_00611010', 358, true],
    ],
  );
  assert.deepEqual(
    contract.directCalls['0x00610620'].map(
      (entry) => entry.siteVirtualAddress,
    ),
    [
      '0x00606da8',
      '0x00607bf7',
      '0x0060833e',
      '0x006089db',
      '0x00608d9a',
    ],
  );
  assert.deepEqual(contract.directCalls['0x00611010'], [
    {
      siteVirtualAddress: '0x006107a1',
      targetVirtualAddress: '0x00611010',
      bytes: 'e86a080000',
    },
  ]);
  assert.deepEqual(contract.directCalls['0x00611440'], [
    {
      siteVirtualAddress: '0x00611240',
      targetVirtualAddress: '0x00611440',
      bytes: 'e8fb010000',
    },
  ]);
  assert.deepEqual(
    contract.observedWrites.map((entry) => [
      entry.address,
      entry.actualBytes,
      entry.bytesMatched,
    ]),
    [
      ['0x00610423', 'c785c801000008000000', true],
      ['0x00611d7b', '89aec8010000', true],
    ],
  );
  assert.equal(contract.callSiteListsMatch, true);
  assert.equal(contract.defaultDescriptorChain.status, 'unresolved');
  assert.deepEqual(contract.defaultDescriptorChain.notProven, [
    'default drawMode=0',
    'default cull mode raw value 2',
    'default depth test enabled/disabled',
    'default depth write enabled/disabled',
    'default depth function code',
  ]);
  assert.equal(contract.gates.defaultDescriptorChainResolved, false);
  assert.equal(contract.gates.runtimeSemanticsClaimed, false);
});

test('RF-W060 terrain decomposition and footprint screening are exact and bounded', () => {
  const decomposition = liveReport.terrainDecomposition;
  assert.deepEqual(decomposition.verification, {
    candidates: 883,
    processed: 883,
    unmatchedReportGap: [],
    unmatchedReportSupportCount: [],
  });
  assert.deepEqual(decomposition.summary.counts, {
    anchorBelow3: 556,
    wholeGeometryBelow3: 362,
    worstVertexBelow3: 359,
    terrainRiseAtWorstVertexOver3: 228,
    anyTermExceeds3: 811,
    noTermExceeds3: 72,
    wholeGeometryOnlyWithoutWorstVertexBelow3: 3,
    residualBeyond3: 219,
  });
  assert.deepEqual(decomposition.summary.supportGap, {
    count: 883,
    min: -669.812,
    p05: -127.263,
    p25: -32.752,
    median: -12.039,
    p75: -5.313,
    p95: -1.928,
    max: 159.732,
    mean: -31.162,
  });
  assert.deepEqual(
    Object.fromEntries(Object.entries(decomposition.byClass).map(([
      assetClass,
      summary,
    ]) => [assetClass, [summary.count, summary.counts]])),
    {
      'environment-group': [279, {
        anchorBelow3: 152,
        wholeGeometryBelow3: 195,
        worstVertexBelow3: 195,
        terrainRiseAtWorstVertexOver3: 44,
        anyTermExceeds3: 263,
        noTermExceeds3: 16,
        wholeGeometryOnlyWithoutWorstVertexBelow3: 0,
        residualBeyond3: 41,
      }],
      building: [552, {
        anchorBelow3: 394,
        wholeGeometryBelow3: 116,
        worstVertexBelow3: 113,
        terrainRiseAtWorstVertexOver3: 142,
        anyTermExceeds3: 496,
        noTermExceeds3: 56,
        wholeGeometryOnlyWithoutWorstVertexBelow3: 3,
        residualBeyond3: 138,
      }],
      bridge: [52, {
        anchorBelow3: 10,
        wholeGeometryBelow3: 51,
        worstVertexBelow3: 51,
        terrainRiseAtWorstVertexOver3: 42,
        anyTermExceeds3: 52,
        noTermExceeds3: 0,
        wholeGeometryOnlyWithoutWorstVertexBelow3: 0,
        residualBeyond3: 40,
      }],
    },
  );
  assert.deepEqual(
    Object.fromEntries(Object.entries(decomposition.byZone).map(([
      zoneId,
      summary,
    ]) => [
      zoneId,
      [summary.count, summary.counts.anyTermExceeds3],
    ])),
    {
      199: [220, 196],
      299: [280, 251],
      399: [150, 146],
      410: [4, 0],
      499: [153, 144],
      599: [76, 74],
    },
  );
  assert.equal(decomposition.candidates.length, 883);
  assert.equal(decomposition.topSupportGap.length, 20);
  assert.equal(decomposition.topResidual.length, 20);
  assert.equal(decomposition.unexplainedExamples.length, 20);
  assert.equal(decomposition.topSupportGap[0].instanceId, '399:z301:574');
  assert.equal(decomposition.topSupportGap[0].supportGapMin, -669.812173);
  assert.equal(
    decomposition.topResidual[1].instanceId,
    '499:z400:141',
  );
  assert.equal(
    decomposition.selectedDetails.limit,
    RF_W060_SELECTED_DETAIL_LIMIT,
  );
  assert.equal(
    decomposition.selectedDetails.selectedCount,
    decomposition.selectedDetails.items.length,
  );
  assert.ok(
    decomposition.selectedDetails.items.length <=
      RF_W060_SELECTED_DETAIL_LIMIT,
  );
  for (const item of decomposition.selectedDetails.items) {
    assert.ok(item.componentDetail.components.length <= 8);
    for (const component of item.componentDetail.components) {
      assert.ok(component.primitiveRows.length <= 3);
    }
  }

  const screening = liveReport.terrainFootprintScreening;
  assert.equal(screening.evidenceGrade, 'C');
  assert.equal(screening.staticOnly, true);
  assert.equal(screening.runtimeClaim, false);
  assert.deepEqual(
    screening.selectedInstanceIds,
    [...RF_W060_SELECTED_SCREENING_IDS],
  );
  assert.equal(screening.rows.length, 12);
  for (const row of screening.rows) {
    assert.equal(row.grid.size, RF_W060_SCREEN_GRID_SIZE);
    assert.equal(row.grid.sampleCount, 81);
    assert.equal(row.grid.missingSampleCount, 0);
    assert.equal(row.cuts.stepCount, RF_W060_SCREEN_CUT_STEP_COUNT);
    assert.equal(row.cuts.xCutAtMidZ.length, 17);
    assert.equal(row.cuts.zCutAtMidX.length, 17);
    assert.equal(row.screenFlags.staticOnly, true);
    assert.equal(row.screenFlags.runtimeClaim, false);
  }
});

test('RF-W060 validator rejects report, input, census and boundary tampering', () => {
  assert.deepEqual(validateRfW060Report(null), {
    valid: false,
    failures: ['report-not-object'],
  });

  const statusTamper = structuredClone(liveReport);
  statusTamper.status = 'PASS';
  const statusResult = validateRfW060Report(statusTamper);
  assert.equal(statusResult.valid, false);
  assert.ok(statusResult.failures.includes('status-failure-codes-mismatch'));

  const boundaryTamper = structuredClone(liveReport);
  boundaryTamper.evidenceBoundary.runtimeClaim = true;
  boundaryTamper.evidenceBoundary.productMutationAllowed = true;
  const boundaryResult = validateRfW060Report(boundaryTamper);
  assert.equal(boundaryResult.valid, false);
  assert.ok(boundaryResult.failures.includes('evidence-boundary-runtime-claim'));
  assert.ok(
    boundaryResult.failures.includes('evidence-boundary-product-mutation'),
  );

  const candidateTamper = structuredClone(liveReport);
  candidateTamper.terrainDecomposition.candidates.pop();
  const candidateResult = validateRfW060Report(candidateTamper);
  assert.equal(candidateResult.valid, false);
  assert.ok(
    candidateResult.failures.includes(
      'decomposition-candidate-count-mismatch',
    ),
  );

  const censusTamper = structuredClone(liveReport);
  censusTamper.nifStateCensus.lookupLevel.visibleShapes = 2717;
  const censusResult = validateRfW060Report(censusTamper);
  assert.equal(censusResult.valid, false);
  assert.ok(
    censusResult.failures.includes('lookup-nif-state-mismatch:visibleShapes'),
  );

  const binaryTamper = structuredClone(liveReport);
  binaryTamper.binaryStateContract.defaultDescriptorChain.status = 'resolved';
  const binaryResult = validateRfW060Report(binaryTamper);
  assert.equal(binaryResult.valid, false);
  assert.ok(
    binaryResult.failures.includes('binary-default-descriptor-chain-mismatch'),
  );

  const inputTamper = structuredClone(liveReport);
  inputTamper.inputs.files[0].actualSha256 = '0'.repeat(64);
  const inputResult = validateRfW060Report(inputTamper);
  assert.equal(inputResult.valid, false);
  assert.ok(
    inputResult.failures.includes(
      'input-frozen-metadata-mismatch:clientBinary',
    ),
  );

  const screenTamper = structuredClone(liveReport);
  screenTamper.terrainFootprintScreening.rows[0].grid.sampleCount = 80;
  const screenResult = validateRfW060Report(screenTamper);
  assert.equal(screenResult.valid, false);
  assert.ok(
    screenResult.failures.includes(
      'terrain-screen-invariant:299:z201:69',
    ),
  );
});

test('RF-W060 CLI parser mirrors W057 behavior and input overrides', () => {
  const isolatedRepo = temporaryPath('repo');
  const isolatedCwd = temporaryPath('cwd');
  const defaults = parseRfW060Args([], {
    repoRoot: isolatedRepo,
    cwd: isolatedCwd,
  });
  assert.equal(defaults.write, true);
  assert.equal(defaults.json, false);
  assert.equal(defaults.help, false);
  assert.equal(defaults.generatedAt, null);
  assert.equal(
    defaults.outputPath,
    path.join(
      isolatedRepo,
      ...RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
  );
  for (const key of Object.keys(RF_W060_DEFAULT_INPUT_PATHS_RELATIVE)) {
    assert.equal(
      defaults.inputPaths[key],
      path.join(
        isolatedRepo,
        ...RF_W060_DEFAULT_INPUT_PATHS_RELATIVE[key].split('/'),
      ),
    );
  }

  const parsed = parseRfW060Args([
    '--json',
    '--no-write',
    '--output',
    'reports/out.json',
    '--generated-at',
    '2026-12-20T00:00:00Z',
    '--client-bin',
    'inputs/gayax.bin',
    '--building-grs',
    'inputs/building.grs',
    '--group0-grs',
    'inputs/group0.grs',
    '--objects-grs',
    'inputs/objects.grs',
    '--specials-grs',
    'inputs/specials.grs',
    '--environment',
    'inputs/environment.json',
    '--terrain',
    'inputs/terrain.json',
  ], {
    repoRoot: isolatedRepo,
    cwd: isolatedCwd,
  });
  assert.equal(parsed.write, false);
  assert.equal(parsed.json, true);
  assert.equal(parsed.generatedAt, LIVE_GENERATED_AT);
  assert.equal(parsed.outputPath, path.join(isolatedCwd, 'reports', 'out.json'));
  assert.deepEqual(parsed.inputPaths, {
    clientBinary: path.join(isolatedCwd, 'inputs', 'gayax.bin'),
    buildingGrs: path.join(isolatedCwd, 'inputs', 'building.grs'),
    group0Grs: path.join(isolatedCwd, 'inputs', 'group0.grs'),
    objectsGrs: path.join(isolatedCwd, 'inputs', 'objects.grs'),
    specialsGrs: path.join(isolatedCwd, 'inputs', 'specials.grs'),
    environmentJson: path.join(isolatedCwd, 'inputs', 'environment.json'),
    terrainJson: path.join(isolatedCwd, 'inputs', 'terrain.json'),
  });
  assert.equal(
    parseRfW060Args(['--help'], {
      repoRoot: isolatedRepo,
      cwd: isolatedCwd,
    }).help,
    true,
  );
  assert.throws(
    () => parseRfW060Args(['--write', '--no-write']),
    /cannot be combined/,
  );
  assert.throws(
    () => parseRfW060Args(['--json', '--json']),
    /duplicate argument/,
  );
  assert.throws(
    () => parseRfW060Args(['--unknown']),
    /unknown argument/,
  );
  assert.throws(
    () => parseRfW060Args(['--output']),
    /requires a non-empty value/,
  );
  assert.throws(
    () => parseRfW060Args(['--generated-at', 'not-a-date']),
    /valid ISO date-time/,
  );
  assert.throws(
    () => parseRfW060Args(['--help', '--json']),
    /cannot be combined/,
  );
});

test('RF-W060 CLI help, deterministic writes and exit codes follow report status', async () => {
  assert.equal(
    RF_W060_DEFAULT_OUTPUT_PATH,
    path.join(
      repoRoot,
      ...RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH.split('/'),
    ),
  );
  const help = await runRfW060QaCli(['--help'], {
    loadInputs: () => {
      throw new Error('help must not load inputs');
    },
  });
  assert.equal(help.exitCode, 0);
  assert.match(
    help.stdout,
    /Usage: node gayax-web\/scripts\/qa-rf-w060-building-terrain-state/,
  );
  assert.equal(help.report, null);
  assert.equal(help.written, false);

  let capturedLoadOptions = null;
  const outputPath = temporaryPath('rf-w060-report.json');
  const written = await runRfW060QaCli([
    '--write',
    '--output',
    outputPath,
    '--generated-at',
    LIVE_GENERATED_AT,
  ], {
    parseArgs: (argv) => parseRfW060Args(argv, {
      repoRoot,
      cwd: repoRoot,
    }),
    loadInputs: async (options) => {
      capturedLoadOptions = options;
      return liveBundle;
    },
    evaluate: () => liveReport,
    validate: validateRfW060Report,
  });
  assert.equal(written.exitCode, 1);
  assert.equal(written.written, true);
  assert.equal(written.outputPath, outputPath);
  assert.equal(written.sha256.length, 64);
  assert.equal(capturedLoadOptions.generatedAt, LIVE_GENERATED_AT);
  assert.equal(capturedLoadOptions.repoRoot, repoRoot);
  assert.equal(
    capturedLoadOptions.webRoot,
    path.join(repoRoot, 'gayax-web'),
  );
  assert.match(written.stdout, /status=FAIL/);
  assert.match(written.stdout, /defaultDescriptorChain=unresolved/);
  assert.match(written.stdout, /written=true/);
  assert.deepEqual(fs.readdirSync(path.dirname(outputPath)), [
    path.basename(outputPath),
  ]);

  const firstBytes = fs.readFileSync(outputPath);
  const secondPath = temporaryPath('rf-w060-report-second.json');
  const second = await runRfW060QaCli([
    '--write',
    '--output',
    secondPath,
    '--generated-at',
    LIVE_GENERATED_AT,
  ], {
    parseArgs: (argv) => parseRfW060Args(argv, {
      repoRoot,
      cwd: repoRoot,
    }),
    loadInputs: async () => liveBundle,
    evaluate: () => liveReport,
    validate: validateRfW060Report,
  });
  assert.equal(firstBytes.equals(fs.readFileSync(secondPath)), true);
  assert.equal(written.sha256, second.sha256);
  assert.equal(
    JSON.parse(firstBytes.toString('utf8')).generatedAt,
    LIVE_GENERATED_AT,
  );
  assert.deepEqual(
    validateRfW060Report(JSON.parse(firstBytes.toString('utf8'))),
    { valid: true, failures: [] },
  );

  const pass = await runRfW060QaCli([
    '--json',
    '--no-write',
    '--output',
    temporaryPath('must-not-exist.json'),
  ], {
    parseArgs: (argv) => parseRfW060Args(argv, {
      repoRoot,
      cwd: repoRoot,
    }),
    loadInputs: async () => liveBundle,
    evaluate: () => ({
      status: 'PASS',
      failureCodes: [],
    }),
    validate: () => ({ valid: true, failures: [] }),
  });
  assert.equal(pass.exitCode, 0);
  assert.equal(pass.written, false);
  assert.deepEqual(JSON.parse(pass.stdout), {
    status: 'PASS',
    failureCodes: [],
  });
});

test('RF-W060 CLI and loader fail closed before writing on tampered input', async () => {
  const missing = temporaryPath('missing-client.bin');
  await assert.rejects(
    () => loadLiveRfW060Inputs({
      repoRoot,
      paths: { clientBinary: missing },
    }),
    (error) => (
      error?.code === 'RF_W060_INPUT_ERROR'
      && error.message.includes('frozen input not found')
    ),
  );

  const sameSizeTampered = temporaryPath('tampered-client.bin');
  const tamperedBuffer = Buffer.alloc(
    RF_W060_FROZEN_INPUTS.clientBinary.bytes,
    0,
  );
  fs.writeFileSync(
    sameSizeTampered,
    tamperedBuffer,
  );
  const tamperedSha256 = createHash('sha256')
    .update(tamperedBuffer)
    .digest('hex');
  await assert.rejects(
    () => loadLiveRfW060Inputs({
      repoRoot,
      paths: { clientBinary: sameSizeTampered },
    }),
    (error) => (
      error?.code === 'RF_W060_INPUT_ERROR'
      && error.message.includes('sha256 mismatch')
      && error.details?.expectedSha256 ===
        RF_W060_FROZEN_INPUTS.clientBinary.sha256
      && error.details?.actualSha256 === tamperedSha256
    ),
  );

  const sentinelPath = temporaryPath('preserve-on-input-error.json');
  const sentinel = '{"sentinel":"unchanged"}\n';
  fs.writeFileSync(sentinelPath, sentinel, 'utf8');
  const child = spawnSync(
    process.execPath,
    [
      scriptPath,
      '--write',
      '--output',
      sentinelPath,
      '--client-bin',
      sameSizeTampered,
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
    },
  );
  assert.equal(child.status, 2);
  assert.equal(child.stdout, '');
  assert.match(child.stderr, /RF_W060_INPUT_ERROR/);
  assert.match(child.stderr, /sha256 mismatch: clientBinary/);
  assert.equal(fs.readFileSync(sentinelPath, 'utf8'), sentinel);
});

test('RF-W060 CLI preserves an existing report when output validation fails', async () => {
  const sentinelPath = temporaryPath('preserve-on-validation-error.json');
  const sentinel = '{"sentinel":"unchanged"}\n';
  fs.writeFileSync(sentinelPath, sentinel, 'utf8');
  await assert.rejects(
    () => runRfW060QaCli(['--write', '--output', sentinelPath], {
      parseArgs: (argv) => parseRfW060Args(argv, {
        repoRoot,
        cwd: repoRoot,
      }),
      loadInputs: async () => liveBundle,
      evaluate: () => ({ invalid: true }),
      validate: () => ({
        valid: false,
        failures: ['tampered-report'],
      }),
    }),
    /report invariant failure: tampered-report/,
  );
  assert.equal(fs.readFileSync(sentinelPath, 'utf8'), sentinel);
});
