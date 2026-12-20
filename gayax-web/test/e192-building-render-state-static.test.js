import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ASSET_SPECS,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E192Error,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  inspectOutputDirectory,
  lineCount,
  rejectUnsafeOutputShape,
  sha256,
  stableJson,
  verifyExpectedOutputs,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e192-building-render-state-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e192-building-render-state-static.mjs',
);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function outputHashes(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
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
    entry.startsWith('.gayax-e192-stage-')
    || entry.startsWith(`${baseName}.gayax-e192-backup-`)
  ));
}

function runCli(argumentsList, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E192_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e192-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  writeArtifactsAtomically(baselineDirectory, baselineArtifacts);
  baselineHashes = outputHashes(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e192-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E192 serialization, frozen metadata and readonly boundary are deterministic', () => {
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
  assert.equal(
    stableJson({ b: 1, a: 2 }),
    '{\n  "a": 2,\n  "b": 1\n}\n',
  );
  assert.equal(ROUND.evidenceId, 'E192');
  assert.equal(ROUND.issue, 203);
  assert.equal(ROUND.round, 178);
  assert.equal(ROUND.status, 'static-parent-mount-and-raw-state-closed-runtime-open');
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(DEFAULT_OUTPUT_DIRECTORY.endsWith('reverse-e192-building-render-state-static'), true);
  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'probe-mount-state-matrix.json',
    'descriptor-boundary-contract.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.equal(OUTPUT_NAMES.length, 5);
  assert.equal(CONTENT_OUTPUT_NAMES.length, 4);
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 5);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);
  assert.equal(INPUT_PINS.length, 13);
  assert.equal(ASSET_SPECS.length, 5);
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /secret-pattern-detected/u,
  );
});

test('all pinned inputs and all 98 rendered shapes rebuild byte-exactly', () => {
  assert.equal(verifyPinnedFiles(repoRoot).length, 13);
  const evidence = baselineArtifacts.documents['evidence.json'];
  const matrix = baselineArtifacts.documents['probe-mount-state-matrix.json'];
  assert.equal(evidence.evidenceId, 'E192');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.evidenceGrade, 'C');
  assert.equal(evidence.evidenceGradeBreakdown.parentMountAndRawNifCensus, 'A-static');
  assert.equal(evidence.closureSummary.runtimeD3d8OrGpuParityClosed, false);
  assert.equal(evidence.closureSummary.productChangesAuthorized, false);
  assert.deepEqual(matrix.summary, {
    probes: 5,
    assets: 5,
    distinctNifEntries: 6,
    blocks: 1930,
    traversedShapes: 564,
    renderedShapes: 98,
    vertices: 6099,
    triangles: 4224,
    exactVertexMatchedShapes: 98,
    exactIndexMatchedShapes: 98,
    explicitStencilShapes: 0,
    missingStencilShapes: 98,
    zBufferFlags3Function3Shapes: 98,
    controllerBackedRenderedShapes: 0,
    billboardRenderedShapes: 0,
    maximumPositionAbsError: 0,
    indexMismatchCount: 0,
  });
  for (const asset of matrix.assets) {
    assert.equal(asset.geometryVerification.exactVertexMatch, true);
    assert.equal(asset.geometryVerification.exactIndexMatch, true);
    assert.equal(asset.geometryVerification.maximumPositionAbsError, 0);
    assert.equal(asset.geometryVerification.indexMismatchCount, 0);
    assert.equal(asset.shapes.length, asset.census.visibleRenderedShapeCount);
    for (const shape of asset.shapes) {
      assert.equal(shape.flags, 132);
      assert.equal(shape.rawNifState.stencil, null);
      assert.deepEqual(shape.rawNifState.zBuffer, {
        blockIndex: 1,
        flags: 3,
        function: 3,
      });
      assert.equal(shape.exactGeometryMatch.positions, true);
      assert.equal(shape.exactGeometryMatch.indices, true);
      assert.equal(shape.controllerRef, -1);
      assert.equal(shape.materialControllerRef, -1);
      assert.equal(shape.underBillboard, false);
    }
  }
});

test('five contact probes bind the corrected component, block, mount and descriptor state', () => {
  const matrix = baselineArtifacts.documents['probe-mount-state-matrix.json'];
  const probes = new Map(matrix.probes.map((probe) => [probe.probeId, probe]));
  assert.equal(probes.size, 5);
  assert.equal(matrix.corrections[0].id, 'E192-C01');
  assert.equal(matrix.rawStateBoundary.descriptorBoundaryStatus,
    'static-default-chain-closed-runtime-and-active-selection-open');

  const expected = [
    ['zone299-user-point-bridge02-456', 'c00-l0-p0001', '/es_bridge02.NIF', 18,
      [4277.27392578125, 1236.1384523280722, 113.48771715167823]],
    ['zone299-spawn-titanbridge02-48', 'c00-l0-p0010', '/es_titanbridge02.NIF', 517,
      [5714.41259765625, 1.3254269361495972, -2020.04345703125]],
    ['zone299-stone02-72-cliff', 'c00-l0-p0000', '/es_stone02.NIF', 5,
      [-0.000001738973423925927, -0.0000011592527471293579, 285.46894990533315]],
    ['zone399-well02-400-slope', 'c03-l0-p0041', '/el_curtain.NIF', 38,
      [-3481.989288330078, -112.18746729331633, 28.876223595578494]],
    ['zone599-ep01-130-red-sand', 'c02-l0-p0002', '/ep_epic09_05.NIF', 5,
      [-29.38785083514308, -470.2382808164455, -2542.4342008166104]],
  ];
  for (const [probeId, primitiveId, entryName, block, translation] of expected) {
    const probe = probes.get(probeId);
    assert.ok(probe);
    assert.equal(probe.contact.primitiveId, primitiveId);
    assert.equal(probe.contact.entryName, entryName);
    assert.equal(probe.contact.shapeBlockIndex, block);
    assert.deepEqual(probe.contact.combinedClientTranslation, translation);
    assert.equal(probe.contact.rawNifState.stencil, null);
    assert.deepEqual(probe.contact.rawNifState.zBuffer, {
      blockIndex: 1,
      flags: 3,
      function: 3,
    });
    assert.equal(probe.contact.exactGeometryMatch.positions, true);
    assert.equal(probe.contact.exactGeometryMatch.indices, true);
    assert.equal(probe.runtimeRawNifStateSchema, null);
    assert.equal(probe.runtimeConsumerStatus, 'legacy-unobserved');
    assert.equal(probe.webObserved.classification.originalParityClaimed, false);
    assert.equal(probe.webObserved.classification.productChangesAuthorized, false);
  }

  const well = probes.get('zone399-well02-400-slope');
  assert.equal(well.contact.componentIndex, 3);
  assert.equal(well.contact.componentId, '3:225:3');
  assert.equal(well.contact.entryName, '/el_curtain.NIF');
  assert.equal(well.contact.entryName === '/el_curtain01.NIF', false);
  assert.equal(well.contact.nodePath.at(-2), 'Rectangle06');
  assert.deepEqual(well.contact.combinedWebTranslation, [
    -3481.989288330078,
    28.876223595578494,
    -112.18746729331633,
  ]);

  const ep01 = probes.get('zone599-ep01-130-red-sand');
  assert.equal(ep01.contact.componentIndex, 2);
  assert.equal(ep01.contact.componentId, '3:282:2');
  assert.equal(ep01.contact.entryName, '/ep_epic09_05.NIF');
});

test('binary descriptor contract and current Web draw-state boundary stay explicit', () => {
  const descriptor = baselineArtifacts.documents['descriptor-boundary-contract.json'];
  assert.equal(descriptor.status, 'static-default-chain-crosschecked-runtime-open');
  assert.deepEqual(descriptor.binary.functions.map((entry) => entry.name), [
    'FUN_00608900',
    'FUN_00610620',
    'FUN_00610a60',
    'FUN_00611010',
    'FUN_00611e00',
  ]);
  assert.equal(descriptor.binary.functions[1].sha256,
    '298c925efc1df9a835fd409710c0e144865b903a04654cbe92247978f218a010');
  assert.equal(descriptor.binary.functions[2].sha256,
    'debae7dc3017331012465ed6d3d71a5dce7be0d5e20df4e5a5c37c9e85ef02ec');
  assert.equal(descriptor.binary.functions[3].sha256,
    '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0');
  assert.equal(descriptor.binary.functions[4].sha256,
    'e7344219da9d793d5bd79a30b1753fc358380daa95b189b0a60647b6a3a883a7');
  assert.deepEqual(descriptor.binary.rawStateTables.cullTableC.values, [
    2, 3, 2, 3, 3, 2, 1, 1,
  ]);
  assert.deepEqual(descriptor.binary.rawStateTables.zFunctionTable.values, [
    8, 2, 3, 4, 5, 6, 7, 1,
  ]);
  assert.equal(descriptor.binary.anchors.length, 10);
  assert.ok(descriptor.binary.anchors.some((anchor) => (
    anchor.id === 'submit.tablec-cull-index'
  )));
  assert.ok(descriptor.binary.anchors.some((anchor) => (
    anchor.id === 'helper.property-type-7'
  )));
  assert.deepEqual(descriptor.binary.genericDescriptor, {
    flags: 236,
    flagsHex: '0x00ec',
    byte18: 0,
    matchingSlots: [3, 5, 7, 9],
  });
  assert.deepEqual(descriptor.binary.specialDescriptor, {
    slot: 4,
    offset: '+0x20c',
    flags: 4675,
    flagsHex: '0x1243',
    byte18: 128,
  });
  assert.deepEqual(descriptor.binary.niStencilConstructorDefaults, {
    drawMode: 0,
    enabled: false,
    failAction: 0,
    mask: 4294967295,
    passAction: 3,
    reference: 0,
    testFunction: 4,
    zFailAction: 0,
  });
  assert.equal(descriptor.binary.derivedDefaultContract.cullModeRaw, 2);
  assert.equal(descriptor.binary.derivedDefaultContract.cullModeD3d8Alias, 'D3DCULL_CW');
  assert.equal(descriptor.binary.derivedDefaultContract.zFuncRaw, 8);
  assert.equal(descriptor.binary.derivedDefaultContract.zFuncD3d8Alias, 'D3DCMP_ALWAYS');
  assert.equal(descriptor.binary.derivedDefaultContract.zWriteRaw, 0);
  assert.equal(descriptor.binary.derivedDefaultContract.status,
    'conditional-on-default-descriptor-path-runtime-selection-open');
  assert.equal(descriptor.summary.runtimeClaimsClosed, 0);
  assert.equal(descriptor.summary.webCullNoneProbes, 5);
  assert.equal(descriptor.summary.webDepthTestTrueProbes, 5);
  assert.equal(descriptor.summary.webDepthMaskTrueProbes, 5);
  assert.equal(descriptor.summary.webDepthFuncLequalProbes, 5);
  assert.equal(descriptor.summary.webStencilFalseProbes, 5);
  const implementation = baselineArtifacts.documents['implementation-contract.json'];
  assert.equal(implementation.residualSummary.total, 6);
  assert.equal(implementation.residualSummary.open, 6);
  assert.equal(implementation.failureResolutionSummary.productMutationInThisRound, false);
  assert.ok(implementation.prohibitedClaims.includes(
    'E192 modifies product code, release version or issue state',
  ));
});

test('manifest, exact-set output and report remain non-circular and complete', () => {
  const manifest = baselineArtifacts.documents['manifest.json'];
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.deepEqual(
      {
        bytes: manifest.files[name].bytes,
        lines: manifest.files[name].lines,
        sha256: manifest.files[name].sha256,
      },
      baselineHashes[name],
    );
  }
  const readback = verifyExpectedOutputs(
    baselineDirectory,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(readback.checked, 5);
  assert.equal(readback.matched, 5);
  assert.equal(readback.entries.every((entry) => entry.matched), true);
  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E192/u);
  assert.match(report, /98\/98/u);
  assert.match(report, /运行态/u);
  assert.match(report, /el_curtain\.NIF/u);
});

test('output drift fails closed on extra, missing, tampered and non-regular entries', () => {
  const extra = copyOutput('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assert.throws(
    () => verifyExpectedOutputs(extra, baselineArtifacts.expectedTexts),
    /unexpected-output-entries/u,
  );

  const missing = copyOutput('missing');
  fs.rmSync(path.join(missing, 'evidence.json'));
  assert.throws(
    () => verifyExpectedOutputs(missing, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const tampered = copyOutput('tampered');
  fs.appendFileSync(path.join(tampered, 'manifest.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, baselineArtifacts.expectedTexts),
    /output-content-mismatch/u,
  );

  const nonRegular = copyOutput('non-regular');
  fs.rmSync(path.join(nonRegular, 'descriptor-boundary-contract.json'));
  fs.mkdirSync(path.join(nonRegular, 'descriptor-boundary-contract.json'));
  assert.throws(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(nonRegular)),
    /output-shape-violation/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assert.throws(
    () => verifyExpectedOutputs(absent, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const fileInsteadOfDirectory = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(fileInsteadOfDirectory, 'x');
  assert.equal(
    inspectOutputDirectory(fileInsteadOfDirectory).directoryError,
    'output-directory-is-not-a-directory',
  );

  const driftRoot = path.join(temporaryRoot, 'drift-root');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-missing/u,
  );
  const firstPinPath = path.join(
    driftRoot,
    ...INPUT_PINS[0].path.split('/'),
  );
  fs.mkdirSync(path.dirname(firstPinPath), { recursive: true });
  fs.writeFileSync(firstPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-pin-mismatch/u,
  );
});

test('atomic double write is byte-stable and leaves no stage or backup noise', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);
  assert.equal(new E192Error('x', 'y').name, 'E192Error');
  assert.throws(
    () => {
      throw new E192Error('code', 'message');
    },
    /code: message/u,
  );
});

test('CLI argument parser and readback modes enforce the safe boundary', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(() => assertSupportedArguments(['--write', '--verify']),
    /unsupported-arguments/u);
  assert.throws(() => assertSupportedArguments(['--foo']),
    /unsupported-arguments/u);

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const writeRun = runCli(['--write'], cliOutput);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.deepEqual(writeJson.readback.checked, 5);
  assert.deepEqual(writeJson.readback.matched, 5);
  assert.equal(writeJson.manifest.bytes, baselineHashes['manifest.json'].bytes);
  assert.equal(writeJson.manifest.sha256, baselineHashes['manifest.json'].sha256);

  const verifyRun = runCli([], cliOutput);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const verifyJson = JSON.parse(verifyRun.stdout);
  assert.equal(verifyJson.mode, 'readback');
  assert.equal(verifyJson.readback.checked, 5);
  assert.equal(verifyJson.readback.matched, 5);
  assert.equal(verifyJson.status, ROUND.status);
  assert.equal(verifyJson.report.path, REPORT_RELATIVE_PATH);

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /output-shape-violation/u);
});
