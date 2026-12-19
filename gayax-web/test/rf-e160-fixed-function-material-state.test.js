import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CHAIN_CALL_SPECS,
  CLIENT_INPUT_SPEC,
  CONTENT_OUTPUT_NAMES,
  DEPENDENCY_SPECS,
  DOCUMENT_SCHEMAS,
  E160_FINDINGS,
  E160_IMPLEMENTATION_REQUIREMENTS,
  E160_RESIDUALS,
  EVIDENCE_STATUS,
  EXPECTED_ENVIRONMENT_COUNTS,
  EXPECTED_RENDERER_DEFAULTS,
  FAILURE_FALLBACK_RULES,
  FIXED_TIMESTAMP,
  MATERIAL_FIELD_DEFINITIONS,
  MATERIAL_SLOTS,
  MATERIAL_WRAPPERS,
  OUTPUT_DIRECTORY_RELATIVE,
  OUTPUT_NAMES,
  RAW_FUNCTION_ANCHORS,
  RAW_INTERIOR_ANCHORS,
  READONLY_BOUNDARY,
  REPORT_MARKERS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SCRIPT_RELATIVE_PATH,
  STAGE_SETTER_CALL_VAS,
  TEST_RELATIVE_PATH,
  TERRAIN_MATERIAL_CALL_CONTEXTS,
  classifyMaterialFields,
  createE160Bundle,
  defaultReportPath,
  defaultTestPath,
  deriveStageDefaultCoverage,
  parseTextureStageDefaults,
  runCli,
  scanEnvironmentAssets,
  sha256,
  stableJson,
  terrainMaterialStageSlot,
  terrainStageLayout,
  verifyE160Evidence,
  verifyE160OutputArtifacts,
  writeE160Artifacts,
} from '../scripts/verify-e160-fixed-function-material-state.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e160-fixed-function-material-state.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'rf-e160-fixed-function-material-state.test.js',
);
const dependencyPath = (id) =>
  path.join(
    repoRoot,
    ...DEPENDENCY_SPECS.find((entry) => entry.id === id).logicalPath.split('/'),
  );
const clientPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/'));

function lineCount(text) {
  return text.split('\n').length - 1;
}

function directoryHashes(directory) {
  return Object.fromEntries(
    fs
      .readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function inputHashes() {
  return {
    client: sha256(fs.readFileSync(clientPath)),
    dependencies: Object.fromEntries(
      DEPENDENCY_SPECS.map((spec) => [
        spec.id,
        sha256(fs.readFileSync(dependencyPath(spec.id))),
      ]),
    ),
    script: sha256(fs.readFileSync(scriptPath)),
    test: sha256(fs.readFileSync(testPath)),
    report: sha256(fs.readFileSync(defaultReportPath)),
  };
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineBundle;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e160-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyE160Evidence();
  baselineBundle = createE160Bundle(baselineEvidence);
  baselineWritten = writeE160Artifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) fs.rmSync(temporaryRoot, { recursive: true, force: true });
});

test('E160 固定身份、边界、锚点与断言台账', () => {
  assert.equal(ROUND.date, '2026-12-19');
  assert.equal(ROUND.index, 137);
  assert.equal(ROUND.evidenceId, 'E160');
  assert.equal(ROUND.issue, 145);
  assert.equal(ROUND.routeKey, 'R137E160');
  assert.deepEqual(ROUND.primaryRoutes, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.status, 'B-partial');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(EVIDENCE_STATUS, 'static-and-model-verified');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e160-fixed-function-material-state',
  );
  assert.equal(
    SCRIPT_RELATIVE_PATH,
    'gayax-web/scripts/verify-e160-fixed-function-material-state.mjs',
  );
  assert.equal(
    TEST_RELATIVE_PATH,
    'gayax-web/test/rf-e160-fixed-function-material-state.test.js',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-06-RR-07-RR-02-E160-固定函数地面材质阶段与完整NIF状态静态闭环.md',
  );
  assert.deepEqual(OUTPUT_NAMES, [
    'stage-state-contract.json',
    'material-field-matrix.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.equal(DEPENDENCY_SPECS.length, 10);
  assert.equal(RAW_FUNCTION_ANCHORS.length, 12);
  assert.equal(RAW_INTERIOR_ANCHORS.length, 8);
  assert.equal(CHAIN_CALL_SPECS.length, 7);
  assert.equal(TERRAIN_MATERIAL_CALL_CONTEXTS.length, 8);
  assert.equal(STAGE_SETTER_CALL_VAS.length, 13);
  assert.equal(MATERIAL_FIELD_DEFINITIONS.length, 20);
  assert.equal(E160_RESIDUALS.length, 3);
  assert.equal(E160_FINDINGS.length, 6);
  assert.equal(E160_IMPLEMENTATION_REQUIREMENTS.length, 6);
  assert.equal(FAILURE_FALLBACK_RULES.length, 4);
  assert.equal(REPORT_MARKERS.length, 15);

  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveCapture',
    'networkAccess',
    'sshAccess',
    'dbAccess',
    'vmOrGuiInvocation',
    'serviceStartStop',
    'injectionOrCapture',
    'originalCodeExecution',
    'productCodeModified',
    'sharedRoutesModified',
    'sharedScorecardModified',
    'originalAssetsModified',
    'gitMutated',
    'githubMutated',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }

  const evidence = baselineEvidence.evidence;
  assert.equal(evidence.status, 'static-and-model-verified');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.issue, 145);
  assert.equal(evidence.verification.failedAssertions, 0);
  assert.equal(
    evidence.verification.assertionsCount,
    evidence.assertions.length,
  );
  assert.equal(
    evidence.verification.uniqueAssertionIds,
    evidence.assertions.length,
  );
  assert.equal(
    evidence.verification.staticAssertions
      + evidence.verification.modelAssertions,
    evidence.verification.assertionsCount,
  );
  assert.equal(evidence.verification.assertionsCount, 151);
  assert.equal(evidence.verification.staticAssertions, 143);
  assert.equal(evidence.verification.modelAssertions, 8);
  assert.ok(evidence.assertions.every((entry) => entry.pass === true));
  assert.equal(
    evidence.verification.areas['binary.anchor.raw'],
    RAW_FUNCTION_ANCHORS.length + RAW_INTERIOR_ANCHORS.length,
  );
  assert.ok(evidence.verification.areas['binary.source'] >= 30);
  assert.equal(evidence.verification.areas['material.fields'], 22);
  assert.equal(evidence.report.logicalPath, REPORT_RELATIVE_PATH);
  assert.equal(evidence.report.sha256, sha256(fs.readFileSync(defaultReportPath)));
  assert.deepEqual(
    evidence.residuals.map((entry) => entry.id),
    ['E160-R01', 'E160-R02', 'E160-R03'],
  );
});

test('阶段模型、默认覆盖与材质字段确定性复算', () => {
  assert.deepEqual(
    Array.from({ length: 8 }, (_, input) => terrainMaterialStageSlot(input)),
    [6, 7, 8, 9, 10, 11, 12, 13],
  );
  for (const invalid of [-1, 8, 1.5, '0', null, Number.NaN]) {
    assert.throws(() => terrainMaterialStageSlot(invalid), RangeError);
  }

  assert.deepEqual(
    terrainStageLayout({ lgActive: false }).map((entry) => [
      entry.slot,
      entry.role,
      entry.wrapper,
    ]),
    [
      [0, 'baseMap', 'baseMap'],
      [2, 'baseDetail', 'baseDetail'],
      [6, 'layer1.decal', 'decal'],
      [7, 'layer1.detail', 'detail'],
      [8, 'layer2.decal', 'decal'],
      [9, 'layer2.detail', 'detail'],
      [10, 'layer3.decal', 'decal'],
      [11, 'layer3.detail', 'detail'],
      [12, 'layer4.decal', 'decal'],
      [13, 'layer4.detail', 'detail'],
    ],
  );
  assert.deepEqual(
    terrainStageLayout({ lgActive: true }).map((entry) => [
      entry.slot,
      entry.role,
    ]),
    [
      [0, 'lighting'],
      [6, 'layer1.decal'],
      [7, 'layer1.detail'],
      [8, 'layer2.decal'],
      [9, 'layer2.detail'],
      [10, 'layer3.decal'],
      [11, 'layer3.detail'],
      [12, 'layer4.decal'],
      [13, 'layer4.detail'],
    ],
  );
  assert.deepEqual(
    terrainStageLayout({ enabledLayerCount: 2, baseDetailPresent: false }).map(
      (entry) => entry.slot,
    ),
    [0, 6, 7, 8, 9],
  );
  assert.throws(() => terrainStageLayout({ enabledLayerCount: 5 }), RangeError);

  const source612050 = fs.readFileSync(
    dependencyPath('e98_fun_612050_source'),
    'utf8',
  );
  assert.deepEqual(
    parseTextureStageDefaults(source612050),
    EXPECTED_RENDERER_DEFAULTS.textureStates,
  );
  const coverage = deriveStageDefaultCoverage(source612050);
  assert.deepEqual(coverage.textureStages, [2, 3, 4, 5, 6, 7]);
  assert.deepEqual(coverage.scalarStages, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(coverage.defaultedStages, [0, 1, 2, 3, 4, 5, 6, 7]);

  assert.deepEqual(MATERIAL_SLOTS, {
    baseMap: 0,
    lightingMap: 0,
    baseDetail: 2,
    firstLayerStageSlot: 6,
    slotsPerEnabledLayer: 2,
    decalOffset: 0,
    detailOffset: 1,
  });
  assert.deepEqual(MATERIAL_WRAPPERS.baseDetail, {
    uvSet: 1,
    clampMode: 3,
    filterMode: 5,
  });
  const synthetic = classifyMaterialFields({
    doubleSided: true,
    clampMode: 3,
    filterMode: 2,
    uvSet: 0,
    alpha: {
      flags: 1,
      test: false,
      blend: true,
      threshold: 0,
      sourceBlend: 2,
      destinationBlend: 5,
    },
    material: {
      diffuse: [1, 1, 1],
      ambient: [1, 1, 1],
      specular: [0, 0, 0],
      emissive: [0, 0, 0],
      glossiness: 10,
      opacity: 1,
    },
  });
  assert.equal(synthetic.specular, true);
  assert.equal(synthetic.applyMode, false);
  assert.equal(synthetic.zBuffer, false);
  assert.equal(synthetic.vertexColors, false);
  assert.equal(synthetic.stencilDrawMode, false);

  const scan = scanEnvironmentAssets({
    environmentPath: dependencyPath('environment'),
  });
  assert.equal(scan.counts.assets, EXPECTED_ENVIRONMENT_COUNTS.assets);
  assert.equal(scan.counts.components, EXPECTED_ENVIRONMENT_COUNTS.components);
  assert.equal(scan.counts.shapes, EXPECTED_ENVIRONMENT_COUNTS.shapes);
  assert.equal(scan.fieldCounts.specular, 11_270);
  assert.equal(scan.fieldCounts.emissive, 11_270);
  assert.equal(scan.fieldCounts.glossiness, 11_270);
  assert.equal(scan.fieldCounts.applyMode, 0);
  assert.equal(scan.fieldCounts.zBuffer, 0);
  assert.equal(scan.fieldCounts.vertexColors, 0);
  assert.equal(scan.fieldCounts.stencilDrawMode, 0);
  assert.equal(scan.meshShaMismatches.length, 0);
  assert.equal(scan.meshByteMismatches.length, 0);
});

test('五文件 exact set、schema、manifest 自排除与双写回读稳定', () => {
  assert.equal(baselineWritten.mode, 'write');
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  const parsed = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      JSON.parse(
        fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8'),
      ),
    ]),
  );
  for (const name of OUTPUT_NAMES) {
    const text = fs.readFileSync(
      path.join(baselineOutputDirectory, name),
      'utf8',
    );
    assert.equal(stableJson(parsed[name]), text, name);
  }

  assert.equal(parsed['stage-state-contract.json'].schema, DOCUMENT_SCHEMAS.stageStateContract);
  assert.equal(parsed['material-field-matrix.json'].schema, DOCUMENT_SCHEMAS.materialFieldMatrix);
  assert.equal(parsed['evidence.json'].schema, DOCUMENT_SCHEMAS.evidence);
  assert.equal(parsed['residuals.json'].schema, DOCUMENT_SCHEMAS.residuals);
  assert.equal(parsed['manifest.json'].schema, DOCUMENT_SCHEMAS.manifest);

  const stageContract = parsed['stage-state-contract.json'];
  assert.equal(stageContract.staticOnly, true);
  assert.equal(stageContract.runtimeClaim, false);
  assert.deepEqual(stageContract.rendererDefaults.appliedStages, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(
    stageContract.rendererDefaults.terrainSlotsNotCoveredByDefaults,
    [8, 9, 10, 11, 12, 13],
  );
  assert.equal(stageContract.terrainStageMapping.directCallCount, 8);
  assert.deepEqual(
    stageContract.terrainStageMapping.rows.map((entry) => entry.internalSlot),
    [6, 7, 8, 9, 10, 11, 12, 13],
  );

  const fieldMatrix = parsed['material-field-matrix.json'];
  assert.equal(fieldMatrix.staticOnly, true);
  assert.equal(fieldMatrix.runtimeClaim, false);
  assert.equal(fieldMatrix.dataset.assets, 626);
  assert.equal(fieldMatrix.dataset.components, 1_399);
  assert.equal(fieldMatrix.dataset.shapes, 11_270);
  assert.equal(fieldMatrix.recomputedCounts.alphaTestShapes, 2_072);
  assert.equal(fieldMatrix.recomputedCounts.alphaBlendShapes, 321);
  assert.equal(
    fieldMatrix.e136Reconciliation.exportedStencilFieldShapes,
    0,
  );

  const residuals = parsed['residuals.json'];
  assert.equal(residuals.counts.total, 3);
  assert.equal(residuals.counts.open, 3);
  assert.equal(residuals.counts.closed, 0);
  assert.ok(residuals.residuals.every((entry) => entry.runtimeClaim === false));

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'manifestHash'), false);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(
    manifest.contentFiles,
    [...CONTENT_OUTPUT_NAMES].sort((left, right) => left.localeCompare(right)),
  );
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal(manifest.outputs['manifest.json'], undefined);
  for (const name of CONTENT_OUTPUT_NAMES) {
    const pin = manifest.outputs[name];
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    assert.equal(pin.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(pin.bytes, buffer.length);
    assert.equal(pin.lines, lineCount(buffer.toString('utf8')));
    assert.equal(pin.sha256, sha256(buffer));
  }

  const reportBuffer = fs.readFileSync(defaultReportPath);
  assert.deepEqual(manifest.report, baselineEvidence.evidence.report);
  assert.equal(manifest.report.bytes, reportBuffer.length);
  assert.equal(manifest.report.sha256, sha256(reportBuffer));
  assert.equal(
    manifest.script.sha256,
    sha256(fs.readFileSync(scriptPath)),
  );
  assert.equal(manifest.test.sha256, sha256(fs.readFileSync(testPath)));
  assert.equal(manifest.inputs[0].sha256, CLIENT_INPUT_SPEC.sha256);
  assert.equal(manifest.dependencies.length, DEPENDENCY_SPECS.length);
  assert.equal(manifest.evidenceSummary.environmentAssets, 626);
  assert.equal(manifest.evidenceSummary.environmentComponents, 1_399);
  assert.equal(manifest.evidenceSummary.environmentShapes, 11_270);

  const manifestHash = sha256(
    fs.readFileSync(path.join(baselineOutputDirectory, 'manifest.json')),
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(
      fs
        .readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(manifestHash),
      false,
      name,
    );
  }

  const verified = verifyE160OutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.readbackPasses, 2);
  assert.equal(verified.readbackStable, true);
  assert.equal(
    verified.verification.assertions,
    baselineEvidence.evidence.verification.assertionsCount,
  );
  assert.equal(verified.verification.failedAssertions, 0);
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
  assert.equal(baselineBundle.files.size, 5);
});

test('输出与输入 fail-closed：缺失、额外、目录、junction、篡改与写入保护', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: missingDirectory }),
    /output directory is missing/u,
  );
  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );
  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'stage-state-contract.json'));
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: missing }),
    /missing output entries: stage-state-contract\.json/u,
  );
  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );
  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: residuals\.json/u,
  );
  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyE160OutputArtifacts({ outputDirectory: linkedRoot }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }
  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'material-field-matrix.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifyE160OutputArtifacts({ outputDirectory: linkedLeaf }),
      /non-regular output entries: material-field-matrix\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }
  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'evidence.json'), '\n');
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: tamperedContent }),
    /evidence\.json byte mismatch/u,
  );
  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyE160OutputArtifacts({ outputDirectory: tamperedManifest }),
    /manifest\.json byte mismatch/u,
  );
  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeE160Artifacts({ outputDirectory: writeExtra }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);

  const clientBuffer = fs.readFileSync(clientPath);
  const changedClient = Buffer.from(clientBuffer);
  changedClient[1000] ^= 1;
  const tamperedClient = path.join(temporaryRoot, 'client-tampered.bin');
  fs.writeFileSync(tamperedClient, changedClient);
  assert.throws(
    () => verifyE160Evidence({ clientPath: tamperedClient }),
    /client_binary sha256 mismatch/u,
  );
  const truncatedClient = path.join(temporaryRoot, 'client-truncated.bin');
  fs.writeFileSync(truncatedClient, clientBuffer.subarray(0, 100));
  assert.throws(
    () => verifyE160Evidence({ clientPath: truncatedClient }),
    /client_binary byte mismatch/u,
  );

  const fixedPipelineBuffer = fs.readFileSync(
    dependencyPath('e98_fixed_pipeline'),
  );
  const changedDependency = Buffer.from(fixedPipelineBuffer);
  changedDependency[20] ^= 1;
  const tamperedDependency = path.join(temporaryRoot, 'fixed-pipeline-tampered.json');
  fs.writeFileSync(tamperedDependency, changedDependency);
  assert.throws(
    () =>
      verifyE160Evidence({
        dependencyOverrides: { e98_fixed_pipeline: tamperedDependency },
      }),
    /e98_fixed_pipeline sha256 mismatch/u,
  );
  const directoryAsInput = path.join(temporaryRoot, 'client-dir');
  fs.mkdirSync(directoryAsInput);
  assert.throws(
    () => verifyE160Evidence({ clientPath: directoryAsInput }),
    /client_binary is not a regular file/u,
  );
  assert.throws(
    () =>
      verifyE160Evidence({
        reportPath: path.join(temporaryRoot, 'missing-report.md'),
      }),
    /E160 assertion failure/u,
  );
});

test('无参/--verify 只读回读与 CLI 参数边界', async () => {
  const beforeInputs = inputHashes();
  const beforeOutputs = directoryHashes(baselineOutputDirectory);
  const stdout = [];
  const stderr = [];
  const result = await runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: (text) => stdout.push(text),
    stderr: (text) => stderr.push(text),
  });
  assert.equal(result.mode, 'verify');
  assert.equal(result.exitCode, 0);
  assert.equal(result.noArg, true);
  assert.equal(result.staticOnly, true);
  assert.equal(result.runtimeClaim, false);
  assert.equal(result.exactFileCount, 5);
  assert.equal(result.verification.failedAssertions, 0);
  assert.equal(stderr.join(''), '');
  assert.equal(JSON.parse(stdout.join('')).evidenceId, 'E160');
  assert.deepEqual(inputHashes(), beforeInputs);
  assert.deepEqual(directoryHashes(baselineOutputDirectory), beforeOutputs);

  const helpOut = [];
  const helpErr = [];
  const help = await runCli(['--help'], {
    stdout: (text) => helpOut.push(text),
    stderr: (text) => helpErr.push(text),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.match(helpOut.join(''), /Usage: node/u);
  assert.equal(helpErr.join(''), '');

  const unknownOut = [];
  const unknownErr = [];
  const unknown = await runCli(['--unknown'], {
    stdout: (text) => unknownOut.push(text),
    stderr: (text) => unknownErr.push(text),
  });
  assert.equal(unknown.mode, 'error');
  assert.equal(unknown.exitCode, 1);
  assert.match(unknownErr.join(''), /unknown or positional argument/u);
  assert.equal(unknownOut.join(''), '');
  const conflictingErr = [];
  const conflicting = await runCli(['--verify', '--write'], {
    stdout: () => {},
    stderr: (text) => conflictingErr.push(text),
  });
  assert.equal(conflicting.mode, 'error');
  assert.equal(conflicting.exitCode, 1);
  assert.match(conflictingErr.join(''), /cannot be combined with --write/u);
});
