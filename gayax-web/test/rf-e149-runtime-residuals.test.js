import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  assertSupportedArguments,
  inspectOutputDirectory,
  runOfflineQuestPreview,
  stableJson,
  verifyExpectedOutputs,
} from '../scripts/verify-e149-runtime-residuals.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const testPath = path.join(
  testDirectory,
  'rf-e149-runtime-residuals.test.js',
);
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e149-runtime-residuals.mjs',
);
const reportPath = path.join(
  repoRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-19-121-RR-07-RR-14-RR-16-E149-E112-E114运行态残余相机D3D门EventQSTDB离线回放闭环.md',
);
const repoOutputDirectory = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e149-runtime-residuals',
);
const expectedOutputNames = [
  'camera-d3d-runtime-gates.json',
  'consumable-matrix.json',
  'door-event-runtime-gates.json',
  'evidence.json',
  'manifest.json',
  'offline-replay-matrix.json',
  'qst-compiler-db-contract.json',
  'source-identity.json',
];
const nonManifestNames = expectedOutputNames.filter(
  (name) => name !== 'manifest.json',
);
const expectedSchemas = {
  'camera-d3d-runtime-gates.json':
    'gayax.e149.camera-d3d-runtime-gates.v1',
  'consumable-matrix.json': 'gayax.e149.consumable-matrix.v1',
  'door-event-runtime-gates.json':
    'gayax.e149.door-event-runtime-gates.v1',
  'evidence.json': 'gayax.e149.evidence.v1',
  'manifest.json': 'gayax.e149.manifest.v1',
  'offline-replay-matrix.json': 'gayax.e149.offline-replay-matrix.v1',
  'qst-compiler-db-contract.json':
    'gayax.e149.qst-compiler-db-contract.v1',
  'source-identity.json': 'gayax.e149.source-identity.v1',
};
const expectedMetadata = {
  evidenceId: 'E149',
  round: 121,
  issue: 121,
  date: '2026-12-19',
  routeKey: 'RR-07+RR-14+RR-16',
  routeIds: ['RR-07', 'RR-14', 'RR-16'],
  status: 'static-evidence-closed-runtime-open',
  staticOnly: true,
  runtimeClaim: false,
};
const cameraResidualIds = [
  'E112-R04',
  'E112-R05',
  'E112-R06',
  'E112-R07',
  'E112-R08',
  'E112-R09',
  'E112-R10',
  'E112-R11',
];
const doorResidualIds = [
  'E112-R01',
  'E112-R02',
  'E112-R03',
  'E112-R12',
  'E112-R13',
  'E112-R14',
  'E112-R15',
  'E112-R16',
  'E112-R17',
  'E112-R18',
];

let temporaryRoot;
let baselineDirectory;
let secondDirectory;
let firstWrite;
let secondWrite;
let verifyResult;
let noArgsResult;
let baselineHashes;
let artifacts;

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E149_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
  });
}

function hashDirectory(directory) {
  return Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    sha256(fs.readFileSync(path.join(directory, name))),
  ]));
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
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

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: text.endsWith('\n')
      ? text.split('\n').length - 1
      : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

function makePreviewInput(overrides = {}) {
  return {
    quests: [
      {
        fileName: '900.fixture.qst',
        header: {
          questid: 900,
          providing: 'provider:1:0',
        },
        steps: [
          {
            ordinal: 1,
            questStep: '1:done',
            quester: 101,
            inputTypeRaw: 'dclick',
            inputTypeAlias: 'dclick',
            flags: { uselast: false, cancel: false, done: true },
            answer: null,
            question: null,
            inputarg: null,
            rewardKeys: [],
          },
        ],
      },
    ],
    mobCatalog: [101, 201],
    npcSpawnRows: [
      {
        NPCSpawnID: 1,
        SpawnGroupID: 10,
        MobID: 101,
        QuesterID: 1,
        QuestProviderID: 0,
      },
      {
        NPCSpawnID: 2,
        SpawnGroupID: 20,
        MobID: 201,
        QuesterID: 0,
        QuestProviderID: 1,
      },
    ],
    spawnGroupRows: [
      { SpawnGroupID: 10, ZoneID: 42, type: 2, EventID: 0 },
      { SpawnGroupID: 20, ZoneID: 42, type: 2, EventID: 0 },
    ],
    ...overrides,
  };
}

function blockerCodes(result) {
  return result.inputValidation.blockerCodes;
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e149-test-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  secondDirectory = path.join(temporaryRoot, 'second');
  firstWrite = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstWrite.status,
    0,
    `baseline write failed\nstdout=${firstWrite.stdout}\nstderr=${firstWrite.stderr}`,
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
  noArgsResult = runVerifier([], baselineDirectory);
  assert.equal(
    noArgsResult.status,
    0,
    `no-args readback failed\nstdout=${noArgsResult.stdout}\nstderr=${noArgsResult.stderr}`,
  );
  baselineHashes = hashDirectory(baselineDirectory);
  artifacts = Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    readJson(name),
  ]));
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E149 write/readback is deterministic across directories and CLI modes', () => {
  assert.equal(firstWrite.stdout, secondWrite.stdout);
  assert.deepEqual(hashDirectory(secondDirectory), baselineHashes);
  assert.equal(verifyResult.stdout, noArgsResult.stdout);
  assert.equal(verifyResult.stderr, '');
  assert.equal(noArgsResult.stderr, '');
  const writeSummary = JSON.parse(firstWrite.stdout);
  const verifySummary = JSON.parse(verifyResult.stdout);
  assert.equal(writeSummary.mode, 'write');
  assert.equal(verifySummary.mode, 'readback');
  assert.deepEqual(writeSummary.files, verifySummary.files);
  assert.deepEqual(writeSummary.manifest, verifySummary.manifest);
  assert.equal(verifySummary.readback.checked, 8);
  assert.equal(verifySummary.readback.matched, 8);
  assert.equal(
    verifySummary.readback.structuralChecks.every((entry) => entry.pass),
    true,
  );
  assert.equal(verifySummary.readback.structuralChecks.length, 25);
});

test('E149 eight artifacts share metadata, assertion ledger and manifest identities', () => {
  assert.deepEqual(
    fs.readdirSync(baselineDirectory).sort(),
    [...expectedOutputNames].sort(),
  );
  for (const name of expectedOutputNames) {
    const document = artifacts[name];
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.deepEqual(document[key], expected, `${name}: ${key}`);
    }
    assert.equal(document.schema, expectedSchemas[name]);
    assert.equal(document.schemaVersion, 1);
    assert.equal(document.generatedAt, '2026-12-19T00:00:00.000Z');
    const disk = fs.readFileSync(path.join(baselineDirectory, name), 'utf8');
    assert.equal(stableJson(JSON.parse(disk)), disk);
  }

  const evidence = artifacts['evidence.json'];
  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.expectedFiles.join(','), expectedOutputNames.join(','));
  assert.equal(manifest.fileCount, 8);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  assert.deepEqual(Object.keys(manifest.files).sort(), [...nonManifestNames].sort());
  for (const name of nonManifestNames) {
    const identity = fileIdentity(path.join(baselineDirectory, name));
    assert.deepEqual(
      manifest.files[name],
      {
        path: `gayax-web/output/reverse-e149-runtime-residuals/${name}`,
        ...identity,
      },
    );
  }
  const manifestIdentity = fileIdentity(
    path.join(baselineDirectory, 'manifest.json'),
  );
  const manifestHash = manifestIdentity.sha256;
  for (const name of nonManifestNames) {
    assert.equal(
      fs.readFileSync(path.join(baselineDirectory, name), 'utf8').includes(manifestHash),
      false,
      `${name} embeds manifest hash`,
    );
  }
  assert.deepEqual(
    manifest.script,
    {
      path: 'gayax-web/scripts/verify-e149-runtime-residuals.mjs',
      ...fileIdentity(scriptPath),
    },
  );
  const expectedSummary = {
    total: 1_260,
    passed: 1_260,
    failed: 0,
    failedIds: [],
    uniqueIds: 1_260,
  };
  assert.deepEqual(
    {
      total: manifest.assertionSummary.total,
      passed: manifest.assertionSummary.passed,
      failed: manifest.assertionSummary.failed,
      failedIds: manifest.assertionSummary.failedIds,
      uniqueIds: manifest.assertionSummary.uniqueIds,
    },
    expectedSummary,
  );
  assert.equal(manifest.assertions.length, 1_260);
  assert.equal(
    Object.values(manifest.assertionSummary.byCategory).reduce(
      (total, count) => total + count,
      0,
    ),
    1_260,
  );
  assert.deepEqual(evidence.summary.assertions, manifest.assertionSummary);
  assert.equal(ledgerHash(evidence.assertions), ledgerHash(manifest.assertions));
  assert.equal(evidence.assertions.every((entry) => entry.pass), true);
  assert.equal(manifest.residualSummary.runtimeClosed, 0);
  assert.equal(evidence.residualSummary.runtimeOpen, 39);
});

test('E149 source identity pins core inputs, scripts, raw disk and upstream anchors', () => {
  const source = artifacts['source-identity.json'];
  assert.equal(Object.keys(source.coreInputs).length, 12);
  assert.equal(source.frozenScripts.length, 8);
  assert.equal(source.upstreamOutputs.directoryCount, 7);
  assert.equal(source.upstreamOutputs.fileCount, 37);
  assert.equal(source.rawDisk.descriptor.bytes, 1_887);
  assert.equal(source.rawDisk.descriptor.extents, 32);
  assert.equal(source.rawDisk.partitions.length, 4);
  assert.equal(Object.keys(source.rawDisk.gameFiles).length, 5);
  assert.equal(Object.keys(source.rawDisk.databaseFiles).length, 18);
  assert.equal(source.originalBinaryIdentities.client.bytes, 4_337_664);
  assert.equal(source.originalBinaryIdentities.zoned.bytes, 3_380_823);
  assert.equal(source.runtimeProvenance.runtimeReplayBlocked, true);
  assert.equal(source.runtimeProvenance.vmwareLastState, 'suspended');

  const counts = artifacts['evidence.json'].summary.counts;
  assert.deepEqual(counts.e112CameraAnchors, { raw: 249, entry: 44 });
  assert.deepEqual(counts.e112DoorAnchors, { raw: 72, entry: 24 });
  assert.equal(counts.e114Functions, 48);
  assert.equal(counts.e114CallEdges, 95);
  assert.equal(counts.qstFiles, 4);
  assert.equal(counts.qstParsed, 3);
  assert.equal(counts.qstSteps, 22);
  assert.equal(counts.manualTags, 33);
  assert.equal(counts.iCharQuestRows, 2);
  assert.equal(counts.npcSpawnRows, 107_559);
  assert.equal(counts.spawnGroupRows, 32_069);
  assert.equal(counts.questerRows, 20);
  assert.equal(counts.providerRows, 1);
});

test('E149 camera, D3D and door gates stay runtime-open and numeric', () => {
  const camera = artifacts['camera-d3d-runtime-gates.json'];
  assert.equal(camera.evidenceGrade.overall, 'C');
  assert.equal(camera.runtimeGates.length, 8);
  assert.deepEqual(
    camera.runtimeGates.map((entry) => entry.id),
    cameraResidualIds,
  );
  assert.equal(
    camera.runtimeGates.every((entry) => (
      entry.runtimeOpen === true && entry.runtimeClosed === false
    )),
    true,
  );
  assert.equal(camera.d3dNumericState.raw97.namedEnumAlias, null);
  assert.equal(camera.d3dNumericState.raw97.shadowField, 'stateOwner+0x6a4');
  assert.equal(camera.d3dNumericState.raw97.writeSites.length, 4);
  assert.equal(camera.d3dNumericState.raw97.callSites.length, 4);
  assert.equal(camera.d3dNumericState.raw97.clientTextSites.length, 8);
  assert.equal(camera.d3dNumericState.lightingMaterialPushSites.length, 13);
  assert.equal(camera.d3dNumericState.lightingMaterialCalls.length, 10);
  assert.equal(
    camera.d3dNumericState.ordinals.every(
      (entry) => entry.namedEnumAlias === null,
    ),
    true,
  );

  const door = artifacts['door-event-runtime-gates.json'];
  assert.equal(door.evidenceGrade.overall, 'C');
  assert.equal(door.runtimeGates.length, 10);
  assert.deepEqual(
    door.runtimeGates.map((entry) => entry.id),
    doorResidualIds,
  );
  assert.equal(
    door.runtimeGates.every((entry) => (
      entry.runtimeOpen === true && entry.runtimeClosed === false
    )),
    true,
  );
  assert.equal(door.anchoredVerification.clientProducer.bytes, 113);
  assert.equal(door.anchoredVerification.clientProducer.directCallers.length, 4);
  assert.equal(door.anchoredVerification.clientProducer.u16TextHits, 23);
  assert.equal(door.anchoredVerification.clientProducer.u32TextHits, 0);
  assert.equal(door.anchoredVerification.eventDatabase.rows.physicalRowCount, 0);
  assert.equal(
    door.anchoredVerification.eventDatabase.spawnGroupNonZeroEventIds,
    0,
  );
  assert.deepEqual(
    door.anchoredVerification.attackableCategories,
    {
      1: ['0x80bae8b'],
      5: ['0x80bae95'],
      6: ['0x80bae9f'],
      10: ['0x80baea9'],
      12: ['0x80baeb3', '0x80baed7'],
    },
  );
});

test('E149 QST compiler and database contract preserves exact truths and blockers', () => {
  const qst = artifacts['qst-compiler-db-contract.json'];
  assert.equal(qst.qstSources.totalSteps, 22);
  assert.deepEqual(qst.qstSources.inputClasses, [
    'getitem',
    'giveitem',
    'gotonpc',
    'killnpc',
    'levelup',
    'money',
    'qna',
  ]);
  assert.equal(qst.qstSources.rawGiveItemAliasSteps, 2);
  assert.equal(qst.manualAndCompiler.tagCount, 33);
  assert.deepEqual(
    qst.manualAndCompiler.duplicateLaterUseTags,
    ['TAG_LATERUSE1', 'TAG_LATERUSE1', 'TAG_LATERUSE1'],
  );
  assert.equal(
    qst.manualAndCompiler.anchorEvidence.every((entry) => entry.present),
    true,
  );
  assert.deepEqual(
    qst.manualAndCompiler.blockers.map((entry) => entry.code),
    [
      'compilequest-c-missing',
      'qsttool-binary-missing',
      'qsttool-directory-binary-missing',
      'queststep-id-formula-missing',
      'newquest-myd-empty',
      'newqueststep-myd-empty',
      'runtime-replay-blocked',
    ],
  );
  assert.deepEqual(
    qst.manualAndCompiler.executionFlags,
    {
      compilerExecuted: false,
      qsttoolExecuted: false,
      realCompileExecuted: false,
      writePerformed: false,
      databaseMutation: false,
      dbRowsCreated: 0,
      runtimeReplayExecuted: false,
      liveBehaviorInferred: false,
    },
  );
  assert.equal(qst.databaseTruth.newQuest.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.newQuestStep.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.event.rows.physicalRowCount, 0);
  assert.equal(qst.databaseTruth.iCharQuest.schema.columnCount, 17);
  assert.equal(qst.databaseTruth.iCharQuest.schema.recordLength, 314);
  assert.equal(qst.databaseTruth.iCharQuest.physicalRows.length, 2);
  assert.equal(
    qst.databaseTruth.iCharQuest.physicalRows.every(
      (entry) => entry.allQuestStepSlotsZero,
    ),
    true,
  );
  assert.deepEqual(
    qst.databaseTruth.iCharQuest.schemaDrift,
    {
      deployedColumns: 17,
      canonicalColumns: 8,
      deployedHasQuestStepSlots: true,
      canonicalHasQuestStepSlots: false,
    },
  );
  assert.equal(qst.databaseTruth.npcSpawn.questerRows, 20);
  assert.equal(qst.databaseTruth.npcSpawn.providerRows, 1);
  assert.equal(qst.databaseTruth.npcSpawn.missingSpawnGroupJoins, 2);
  assert.equal(qst.databaseTruth.spawnGroup.eventIdNonZero, 0);
  assert.equal(qst.databaseTruth.mob.activeCatalogCount, 4_350);
  assert.equal(qst.e114StaticEngine.inputTypes.length, 9);
  assert.equal(qst.e114StaticEngine.outputTypes.length, 2);
  assert.equal(Object.keys(qst.e114StaticEngine.sqlStrings).length, 16);
  assert.equal(qst.runtimeGates.length, 21);
  assert.equal(
    qst.runtimeGates.every((entry) => (
      entry.runtimeOpen === true && entry.runtimeClosed === false
    )),
    true,
  );
});

test('E149 offline preview is deterministic, fail-closed and does not write rows', () => {
  const matrix = artifacts['offline-replay-matrix.json'];
  const preview = matrix.preview;
  assert.equal(preview.mode, 'preview');
  assert.equal(preview.failClosed, true);
  assert.equal(preview.realCompileAllowed, false);
  assert.deepEqual(preview.sourceCounts, {
    quests: 3,
    steps: 22,
    mobCatalogSize: 4_350,
    npcSpawnRows: 107_559,
    spawnGroupRows: 32_069,
    questerMappingRows: 20,
    questerUniqueMobIds: 10,
    providerRows: 1,
  });
  assert.equal(preview.inputValidation.ok, true);
  assert.equal(preview.inputValidation.blockerCount, 0);
  assert.equal(preview.questerMap.length, 10);
  assert.equal(preview.providerMap.length, 1);
  const steps = preview.quests.flatMap((quest) => quest.steps);
  assert.equal(steps.length, 22);
  assert.equal(steps.every((entry) => entry.questStepId === null), true);
  assert.equal(steps.every((entry) => entry.idProvenance === null), true);
  assert.equal(
    steps.every((entry) => entry.syntheticOrdinal === entry.ordinal),
    true,
  );
  assert.equal(
    steps.every((entry) => (
      entry.rowsToWrite.length === 0
      && entry.databaseMutation === false
      && entry.inputsConsumed === 0
      && entry.outputsEmitted === 0
    )),
    true,
  );
  assert.equal(
    steps.filter((entry) => (
      entry.inputTypeRaw === 'item'
      && entry.inputTypeAlias === 'giveitem'
    )).length,
    2,
  );
  assert.equal(preview.compileBlockers.length, 7);
  assert.equal(preview.flags.compilerExecuted, false);
  assert.equal(preview.flags.writePerformed, false);
  assert.equal(preview.flags.databaseMutation, false);
  assert.equal(preview.flags.dbRowsCreated, 0);
  assert.equal(matrix.failureRules.length, 9);
  assert.deepEqual(
    matrix.failureRules.map((entry) => entry.code).sort(),
    [
      'conflicting-provider-mapping',
      'conflicting-quester-mapping',
      'duplicate-quester-mapping-row',
      'missing-provider-mapping',
      'missing-quester-mapping',
      'missing-spawn-group-join',
      'unexpected-spawn-group-type',
      'unknown-mob-id',
      'unsupported-provider-selector',
    ],
  );
  assert.deepEqual(matrix.compilerAndDatabasePolicy, {
    failClosed: true,
    compilerExecuted: false,
    qsttoolExecuted: false,
    realCompileExecuted: false,
    writePerformed: false,
    databaseMutation: false,
    dbRowsCreated: 0,
    questStepIdPolicy: 'null',
  });
  assert.equal(matrix.runtimeReplay.execution.runtimeReplayBlocked, true);
  assert.equal(matrix.runtimeReplay.execution.runtimeReplayExecuted, false);
  assert.equal(matrix.runtimeReplay.execution.liveBehaviorInferred, false);
  assert.equal(matrix.historicalCorpus.totalFiles, 119);
  assert.equal(matrix.historicalCorpus.exactHits.length, 3);
  assert.equal(matrix.historicalCorpus.replayEvidence, false);
  assert.equal(
    matrix.historicalCorpus.aggregateSha256,
    '217317d9d59f5272b0a07b4c04d59a46ede8af4a519f65ca290612a5312ab479',
  );
});

test('E149 consumable matrix and evidence keep all 39 residuals open', () => {
  const matrix = artifacts['consumable-matrix.json'];
  assert.equal(matrix.rows.length, 10);
  assert.deepEqual(matrix.counts, {
    rows: 10,
    staticReady: 7,
    blockedRuntime: 3,
    residualRuntimeOpen: 39,
  });
  assert.equal(matrix.residualIds.length, 39);
  const coveredResiduals = [
    ...new Set(matrix.rows.flatMap((row) => row.residualIds)),
  ].sort();
  assert.equal(coveredResiduals.length, 39);
  assert.deepEqual(coveredResiduals, [...matrix.residualIds].sort());
  assert.equal(matrix.blockedCapabilities.length, 5);
  assert.equal(matrix.guardrails.length, 4);

  const evidence = artifacts['evidence.json'];
  assert.equal(evidence.findings.length, 8);
  assert.equal(evidence.residuals.length, 39);
  assert.equal(
    evidence.residuals.every((entry) => (
      entry.runtimeOpen === true && entry.runtimeClosed === false
    )),
    true,
  );
  assert.deepEqual(
    {
      total: evidence.residualSummary.total,
      runtimeOpen: evidence.residualSummary.runtimeOpen,
      runtimeClosed: evidence.residualSummary.runtimeClosed,
      e119RefinementCovered: evidence.residualSummary.e119RefinementCovered,
    },
    {
      total: 39,
      runtimeOpen: 39,
      runtimeClosed: 0,
      e119RefinementCovered: 18,
    },
  );
  assert.equal(Object.keys(evidence.artifactIndex).length, 8);
  assert.equal(evidence.artifactIndex['manifest.json'],
    'gayax-web/output/reverse-e149-runtime-residuals/manifest.json');
  assert.equal(evidence.runtimeBoundary.runtimeReplayBlocked, true);
  assert.equal(evidence.runtimeBoundary.historicalReplayEvidence, false);
  assert.equal(
    evidence.upstreamDependencySummary.e114.staticContractResiduals,
    18,
  );
  assert.equal(
    evidence.upstreamDependencySummary.e114.runtimeResidualCatalog,
    21,
  );
});

test('E149 offline preview pure oracle fails closed on every mapping defect', () => {
  const clean = runOfflineQuestPreview(makePreviewInput());
  assert.equal(clean.inputValidation.ok, true);
  assert.equal(clean.quests[0].steps[0].questStepId, null);
  assert.equal(clean.quests[0].steps[0].idProvenance, null);
  assert.equal(clean.quests[0].steps[0].syntheticOrdinal, 1);
  assert.equal(clean.compileBlockers.length, 7);
  assert.equal(clean.flags.compilerExecuted, false);
  assert.equal(clean.flags.qsttoolExecuted, false);
  assert.equal(clean.flags.realCompileExecuted, false);
  assert.equal(clean.flags.writePerformed, false);
  assert.equal(clean.flags.databaseMutation, false);
  assert.equal(clean.flags.dbRowsCreated, 0);
  assert.equal(clean.flags.runtimeReplayExecuted, false);
  assert.equal(clean.flags.liveBehaviorInferred, false);

  const unknownMob = runOfflineQuestPreview(makePreviewInput({
    mobCatalog: [201],
  }));
  assert.equal(unknownMob.inputValidation.ok, false);
  assert.ok(blockerCodes(unknownMob).includes('unknown-mob-id'));

  const missingQuester = runOfflineQuestPreview(makePreviewInput({
    npcSpawnRows: makePreviewInput().npcSpawnRows.filter(
      (row) => row.QuesterID === 0,
    ),
  }));
  assert.ok(blockerCodes(missingQuester).includes('missing-quester-mapping'));

  const conflictingInput = makePreviewInput();
  conflictingInput.npcSpawnRows.push({
    NPCSpawnID: 3,
    SpawnGroupID: 10,
    MobID: 101,
    QuesterID: 2,
    QuestProviderID: 0,
  });
  const conflicting = runOfflineQuestPreview(conflictingInput);
  assert.ok(blockerCodes(conflicting).includes('conflicting-quester-mapping'));

  const duplicateMappingInput = makePreviewInput();
  duplicateMappingInput.npcSpawnRows.push({
    ...duplicateMappingInput.npcSpawnRows[0],
  });
  const duplicateMapping = runOfflineQuestPreview(duplicateMappingInput);
  assert.ok(
    blockerCodes(duplicateMapping).includes('duplicate-quester-mapping-row'),
  );

  const missingJoinInput = makePreviewInput();
  missingJoinInput.npcSpawnRows[0].SpawnGroupID = 999;
  const missingJoin = runOfflineQuestPreview(missingJoinInput);
  assert.ok(blockerCodes(missingJoin).includes('missing-spawn-group-join'));

  const wrongTypeInput = makePreviewInput();
  wrongTypeInput.spawnGroupRows[0].type = 1;
  const wrongType = runOfflineQuestPreview(wrongTypeInput);
  assert.ok(blockerCodes(wrongType).includes('unexpected-spawn-group-type'));

  const missingProviderInput = makePreviewInput();
  missingProviderInput.quests[0].header.providing = 'provider:9:0';
  const missingProvider = runOfflineQuestPreview(missingProviderInput);
  assert.ok(blockerCodes(missingProvider).includes('missing-provider-mapping'));

  const conflictingProviderInput = makePreviewInput();
  conflictingProviderInput.npcSpawnRows.push({
    NPCSpawnID: 3,
    SpawnGroupID: 20,
    MobID: 101,
    QuesterID: 0,
    QuestProviderID: 1,
  });
  const conflictingProvider = runOfflineQuestPreview(
    conflictingProviderInput,
  );
  assert.ok(
    blockerCodes(conflictingProvider).includes('conflicting-provider-mapping'),
  );

  const missingProviderJoinInput = makePreviewInput();
  missingProviderJoinInput.npcSpawnRows[1].SpawnGroupID = 999;
  const missingProviderJoin = runOfflineQuestPreview(
    missingProviderJoinInput,
  );
  assert.equal(
    missingProviderJoin.inputValidation.blockers.some(
      (entry) => (
        entry.code === 'missing-spawn-group-join'
        && entry.source === 'provider'
      ),
    ),
    true,
  );

  const unsupportedInput = makePreviewInput();
  unsupportedInput.quests[0].header.providing = 'direct:1';
  const unsupported = runOfflineQuestPreview(unsupportedInput);
  assert.ok(blockerCodes(unsupported).includes('unsupported-provider-selector'));

  const providerUnknownInput = makePreviewInput();
  providerUnknownInput.npcSpawnRows[1].MobID = 999;
  const providerUnknown = runOfflineQuestPreview(providerUnknownInput);
  assert.ok(blockerCodes(providerUnknown).includes('unknown-mob-id'));
  assert.equal(
    providerUnknown.inputValidation.blockers.some(
      (entry) => entry.source === 'provider',
    ),
    true,
  );

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(() => assertSupportedArguments(['--help']), /unsupported/u);
  assert.throws(
    () => assertSupportedArguments(['--write', '--verify']),
    /unsupported/u,
  );
});

test('E149 readback rejects missing, extra, tampered, directory and junction entries', () => {
  const missing = copyBaseline('missing');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  const missingResult = runVerifier(['--verify'], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E149_READBACK_INCOMPLETE/u);

  const extra = copyBaseline('extra');
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  const extraResult = runVerifier(['--verify'], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /E149_OUTPUT_SHAPE_VIOLATION/u);

  const tampered = copyBaseline('tampered');
  const evidencePath = path.join(tampered, 'evidence.json');
  fs.writeFileSync(
    evidencePath,
    fs.readFileSync(evidencePath, 'utf8').replace('"schema"', '"Schema"'),
    'utf8',
  );
  const tamperedResult = runVerifier(['--verify'], tampered);
  assert.equal(tamperedResult.status, 1);
  assert.match(tamperedResult.stderr, /E149_READBACK_MISMATCH/u);

  const directoryEntry = copyBaseline('directory-entry');
  const replaced = path.join(directoryEntry, 'camera-d3d-runtime-gates.json');
  fs.unlinkSync(replaced);
  fs.mkdirSync(replaced);
  const directoryResult = runVerifier(['--verify'], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /E149_OUTPUT_SHAPE_VIOLATION/u);

  const linkedEntry = copyBaseline('linked-entry');
  const linkedVictim = path.join(linkedEntry, 'door-event-runtime-gates.json');
  fs.unlinkSync(linkedVictim);
  fs.symlinkSync(
    path.dirname(replaced),
    linkedVictim,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedEntryResult = runVerifier(['--verify'], linkedEntry);
    assert.equal(linkedEntryResult.status, 1);
    assert.match(linkedEntryResult.stderr, /E149_OUTPUT_SHAPE_VIOLATION/u);
  } finally {
    removeLink(linkedVictim);
  }

  const linkedOutput = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    baselineDirectory,
    linkedOutput,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedResult = runVerifier(['--verify'], linkedOutput);
    assert.equal(linkedResult.status, 1);
    assert.match(
      linkedResult.stderr,
      /output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedOutput);
  }

  const invalidArgument = runVerifier(['--bogus'], baselineDirectory);
  assert.equal(invalidArgument.status, 1);
  assert.match(invalidArgument.stderr, /unsupported arguments/u);
});

test('E149 direct output validation and Obsidian report remain synchronized', () => {
  const shape = inspectOutputDirectory(baselineDirectory);
  assert.equal(shape.exists, true);
  assert.equal(shape.directoryError, null);
  assert.deepEqual(shape.unexpectedEntries, []);
  assert.deepEqual(shape.expectedNonRegularEntries, []);
  assert.deepEqual(shape.missingExpectedEntries, []);
  const expectedTexts = Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    fs.readFileSync(path.join(baselineDirectory, name), 'utf8'),
  ]));
  assert.equal(
    verifyExpectedOutputs(baselineDirectory, expectedTexts).matched,
    8,
  );

  const repositoryVerify = runVerifier(['--verify'], repoOutputDirectory);
  assert.equal(
    repositoryVerify.status,
    0,
    `repository readback failed\nstdout=${repositoryVerify.stdout}\nstderr=${repositoryVerify.stderr}`,
  );
  assert.equal(repositoryVerify.stderr, '');
  assert.deepEqual(hashDirectory(repoOutputDirectory), baselineHashes);
  const repositoryShape = inspectOutputDirectory(repoOutputDirectory);
  assert.equal(repositoryShape.exists, true);
  assert.equal(repositoryShape.directoryError, null);
  assert.deepEqual(repositoryShape.unexpectedEntries, []);
  assert.deepEqual(repositoryShape.expectedNonRegularEntries, []);
  assert.deepEqual(repositoryShape.missingExpectedEntries, []);

  assert.equal(fs.existsSync(reportPath), true, reportPath);
  const report = fs.readFileSync(reportPath, 'utf8');
  const manifest = artifacts['manifest.json'];
  assert.equal(manifest.expectedFiles.length, 8);
  assert.equal(manifest.fileCount, 8);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    nonManifestNames.slice().sort(),
  );
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);

  const reportRows = new Map(
    [...report.matchAll(
      /^\| `([^`]+\.json)` \| ([\d,]+) \| `([0-9a-f]{64})` \|$/gmu,
    )].map((match) => [
      match[1],
      {
        bytes: Number(match[2].replaceAll(',', '')),
        sha256: match[3],
      },
    ]),
  );
  assert.equal(reportRows.size, expectedOutputNames.length);
  for (const name of expectedOutputNames) {
    const identity = fileIdentity(path.join(repoOutputDirectory, name));
    assert.deepEqual(reportRows.get(name), {
      bytes: identity.bytes,
      sha256: identity.sha256,
    }, `report row drift for ${name}`);
  }

  const assertions = manifest.assertionSummary;
  const scriptIdentity = fileIdentity(scriptPath);
  const testIdentity = fileIdentity(testPath);
  for (const required of [
    'E149',
    'RR-07',
    'RR-14',
    'RR-16',
    `${assertions.passed}/${assertions.total}`,
    manifest.script.sha256,
    scriptIdentity.sha256,
    testIdentity.sha256,
    fileIdentity(path.join(baselineDirectory, 'manifest.json')).sha256,
    '39',
    '22',
    '共 `10` 行',
    'E149-C10',
    'expectedFiles/fileCount=8',
    'self-excluded manifest.files=7',
    'raw 0x97',
    'Event.MYD',
    'QuestStepID',
    'runtime-replay-blocked',
  ]) {
    assert.equal(report.includes(required), true, `report missing ${required}`);
  }
});
