#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { evaluateGroundingRegressionQA } from '../src/rf-w052-grounding-regression-qa.js';
import {
  RF_W071_GENERATED_AT,
  RF_W071_MANIFEST_SCHEMA,
  RF_W071_OUTPUT_RELATIVE_PATH,
  RF_W071_PRODUCT_CHANGES_APPLIED,
  RF_W071_WORK_ITEM,
  buildRfW071Manifest,
  buildRfW071Report,
  renderRfW071Markdown,
  sha256,
  validateRfW071Report,
} from '../src/rf-w071-active-zone-map-alignment-qa.js';
import { verifyE172BuildingSourceElevationStaticMatrixClosure } from './verify-e172-building-source-elevation-static-matrix-closure.mjs';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const defaultRepoRoot = path.resolve(webRoot, '..');
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const ARTIFACT_NAMES = Object.freeze([
  MANIFEST_JSON,
  REPORT_JSON,
  REPORT_MARKDOWN,
]);

export const RF_W071_QA_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w071-active-zone-map-alignment.mjs';
export const RF_W071_DEFAULT_OUTPUT_DIRECTORY = path.join(
  defaultRepoRoot,
  ...RF_W071_OUTPUT_RELATIVE_PATH.split('/'),
);
export const RF_W071_INPUT_SPECS = Object.freeze({
  w049Contract: Object.freeze({
    path:
      'gayax-web/output/rf-w049-active-zone-grounding/grounding-contract.json',
    bytes: 238166,
    sha256:
      'bb373b63dfef1e7e02773926c7e8c91c80e3a75deeab7f7e27829da39cda8d20',
  }),
  w049Residual: Object.freeze({
    path:
      'gayax-web/output/rf-w049-active-zone-grounding/residual-register.json',
    bytes: 10686,
    sha256:
      '6cfe8171023e0a988ef048c853ea69f9a76c39a2f0c9921b625c8393b480f224',
  }),
  w041: Object.freeze({
    path:
      'gayax-web/output/rf-w041-map-evidence-alignment/alignment-contract.json',
    bytes: 174950,
    sha256:
      '11841774e78dfdbc0cc57f899c712a03c13df1515cca68d79efeab021530ffd6',
  }),
  w050Gate: Object.freeze({
    path:
      'gayax-web/output/rf-w050-active-zone-map-runtime/runtime-gate.json',
    bytes: 180662,
    sha256:
      'ba0fd4aac1c0e77bcc09c77018f2e213f02a0d5eb7e4beef3bada66104556b04',
  }),
  w050Actionable: Object.freeze({
    path:
      'gayax-web/output/rf-w050-active-zone-map-runtime/actionable-diagnostics.json',
    bytes: 34413,
    sha256:
      'c6ca62ae6696f10dd18e79815b6a2343e20060adce5868bb303b5747dd5e7b65',
  }),
  w028: Object.freeze({
    path:
      'gayax-web/output/rf-w028-17-zone-fixed-cameras/report.json',
    bytes: 367589,
    sha256:
      '91737da4607c30670ec2a469f1e738bd387159bd245d9060350b2d05d7b689a3',
  }),
  w032: Object.freeze({
    path:
      'gayax-web/output/rf-w032-map-seam-diagnostics/report.json',
    bytes: 216405,
    sha256:
      '7a5dfd185b3fc8178f61be89ec9f18587272e51b07619646633eadc285084b99',
  }),
  w029: Object.freeze({
    path:
      'gayax-web/output/rf-w029-grounding-browser-probe/report.json',
    bytes: 83477,
    sha256:
      '834a1f8ffe32a04a80f96efbd01a79745a3edeb4e2a1beb16ae187ff86ff66c8',
  }),
  sceneGrounding: Object.freeze({
    path: 'gayax-web/output/scene-grounding-qa.json',
    bytes: 3176029,
    sha256:
      '28417abbb146ab1b53ad5e7ca5c33ba85e7f784b586091bc875099425960c49c',
  }),
  e144: Object.freeze({
    path:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/active-interior-coverage-matrix.json',
    bytes: 93753,
    sha256:
      '81c859cf4d526f69f49aed8010884badf29323eb54dc17db1010888f8936d30d',
  }),
  w057: Object.freeze({
    path:
      'gayax-web/output/rf-w057-all-zone-building-grounding/report.json',
    bytes: 5633569,
    sha256:
      '56dacfe7f43b57c6ae5037513676ac9737fa94308da2903f800384fff263bf25',
  }),
  w060: Object.freeze({
    path:
      'gayax-web/output/rf-w060-building-terrain-state/report.json',
    bytes: 2106631,
    sha256:
      '12d62dd8e08d6e14b832d7d8b2718f2b63224312f2551aa6036b5038745d692f',
  }),
  w063: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w063-building-terrain-visual-qa/report.json',
    bytes: 83519,
    sha256:
      'dadc686deb0968669615649cb28b2b8f1b4989d5f228851e8aeb7f924a4b2fb8',
  }),
  e142: Object.freeze({
    path:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
    bytes: 17968,
    sha256:
      '0934b4fcee435407996d142633b1f31b774d85677c8d8701d81c27dae7a6f82d',
  }),
  e148Contract: Object.freeze({
    path:
      'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/original-transform-elevation-contract.json',
    bytes: 101389,
    sha256:
      '3ae67cd62afd18e7037e7386071024e396209659e4d7de79dbbc405c2ecfa1e5',
  }),
  e148Bridge: Object.freeze({
    path:
      'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/bridge-semantics-matrix.json',
    bytes: 226189,
    sha256:
      '243af62728cd1a58d781c25026e8c00d84d8bbdfb59bf3adf9cfc0f80662f825',
  }),
  e162: Object.freeze({
    path:
      'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/grounding-reconciliation-matrix.json',
    bytes: 31139920,
    sha256:
      '6aa916e1196a1188c927c9c496d0ee102336f336632d8af121b7baa1646f0220',
  }),
  e163Route: Object.freeze({
    path:
      'gayax-web/output/e163-reverse-map-scene/e163-zone-route-portal-boundary.json',
    bytes: 68671,
    sha256:
      '983caf374deef51cd4d66f7483b2465cd1322dedbe792c865402505641f541c6',
  }),
  e163Matrix: Object.freeze({
    path:
      'gayax-web/output/e163-reverse-map-scene/e163-bridge-interior-water-matrix.json',
    bytes: 238928,
    sha256:
      'b1840396045a12f188335cb441e81a0b9f1f742fbff6d4c5dbebc1df6c84e84e',
  }),
  e183Master: Object.freeze({
    path:
      'gayax-web/output/reverse-e183-zone49-complete-contract/zone49-master-matrix.json',
    bytes: 215085,
    sha256:
      '4c3803005cb24189b34c06e03f33ff94469ae6f341f34c61600bb9c27cc4415b',
  }),
  e183Composition: Object.freeze({
    path:
      'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
    bytes: 82951,
    sha256:
      '06349a0dbf03504b5135aebe07a56396ebae97b9cc1216d1d2b1ac81c26c8dd0',
  }),
  e183Teleport: Object.freeze({
    path:
      'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    bytes: 148975,
    sha256:
      '534f259c8d72e96c10f54718c6ee8cf1815c18bb51a9973d5bb365bbb1220fa3',
  }),
  e172Verifier: Object.freeze({
    path:
      'gayax-web/scripts/verify-e172-building-source-elevation-static-matrix-closure.mjs',
    kind: 'source',
    bytes: 93564,
    sha256:
      '32639111ee8b80c0b8225bba5d5aefdd98c4410004bf414b515d7316e8fd3212',
  }),
  w052Evaluator: Object.freeze({
    path:
      'gayax-web/src/rf-w052-grounding-regression-qa.js',
    kind: 'source',
    bytes: 22043,
    sha256:
      '13937d00db4f1a49f0ef579eb620f76453406f4c5af9c5fdccafe30e1587715a',
  }),
});

function inputError(message, details = {}) {
  const error = new Error(message);
  error.code = 'RF_W071_INPUT_ERROR';
  error.details = details;
  return error;
}

function errorDetail(error) {
  const code = error?.code ? ` ${error.code}` : '';
  const details = error?.details ? ` ${JSON.stringify(error.details)}` : '';
  return `${error?.message ?? String(error)}${code}${details}`;
}

function displayPath(filePath, repoRoot = defaultRepoRoot) {
  const relative = path.relative(path.resolve(repoRoot), path.resolve(filePath));
  return (relative.startsWith('..') ? path.resolve(filePath) : relative)
    .replaceAll('\\', '/');
}

function readPinnedInput(filePath, label, spec) {
  const resolved = path.resolve(filePath);
  let stat;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw inputError(`${label} not found: ${resolved}`, {
        path: resolved,
      });
    }
    throw inputError(`${label} cannot be inspected: ${error?.message ?? error}`, {
      path: resolved,
    });
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw inputError(`${label} is not a regular file: ${resolved}`, {
      path: resolved,
    });
  }
  let buffer;
  try {
    buffer = fs.readFileSync(resolved);
  } catch (error) {
    throw inputError(`${label} cannot be read: ${error?.message ?? error}`, {
      path: resolved,
    });
  }
  const actualSha256 = sha256(buffer);
  if (buffer.length !== spec.bytes) {
    throw inputError(`${label} bytes mismatch`, {
      path: resolved,
      expectedBytes: spec.bytes,
      actualBytes: buffer.length,
      expectedSha256: spec.sha256,
      actualSha256,
    });
  }
  if (actualSha256 !== spec.sha256) {
    throw inputError(`${label} sha256 mismatch`, {
      path: resolved,
      expectedSha256: spec.sha256,
      actualSha256,
    });
  }
  let value;
  if (spec.kind === 'source') {
    try {
      value = new TextDecoder('utf-8', { fatal: true })
        .decode(buffer);
    } catch (error) {
      throw inputError(
        `${label} is not valid UTF-8 source: ${error?.message ?? error}`,
        { path: resolved },
      );
    }
  } else {
    try {
      value = JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      throw inputError(`${label} is not valid JSON: ${error?.message ?? error}`, {
        path: resolved,
      });
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw inputError(`${label} JSON root must be an object`, {
        path: resolved,
      });
    }
  }
  return {
    value,
    bytes: buffer.length,
    sha256: actualSha256,
  };
}

export function loadLiveRfW071Inputs({
  repoRoot = defaultRepoRoot,
  paths = {},
  specs = RF_W071_INPUT_SPECS,
} = {}) {
  const resolvedRepoRoot = path.resolve(repoRoot);
  const inputKeys = Object.keys(specs);
  if (inputKeys.length === 0) {
    return { inputs: {}, sourcePins: [], reads: {} };
  }
  const resolvedPaths = Object.fromEntries(inputKeys.map((key) => [
    key,
    path.resolve(
      resolvedRepoRoot,
      paths[key] ?? specs[key].path,
    ),
  ]));
  const reads = Object.fromEntries(inputKeys.map((key) => [
    key,
    readPinnedInput(
      resolvedPaths[key],
      `input.${key}`,
      specs[key],
    ),
  ]));
  const sourcePins = inputKeys.map((key) => ({
    key,
    path: displayPath(resolvedPaths[key], resolvedRepoRoot),
    bytes: reads[key].bytes,
    sha256: reads[key].sha256,
  }));
  const inputs = Object.fromEntries(inputKeys.map((key) => [
    key,
    reads[key].value,
  ]));
  return { inputs, sourcePins, reads };
}

export function verifyRfW071InputPins({
  repoRoot = defaultRepoRoot,
  paths = {},
} = {}) {
  return loadLiveRfW071Inputs({ repoRoot, paths }).sourcePins;
}

function assertFrozenInputShapes(inputs) {
  const {
    w049Contract,
    w041,
    w050Gate,
    w028,
    w032,
    w029,
    w057,
    w060,
    w063,
    e144,
    e142,
    e148Contract,
    e162,
    e163Route,
    e183Master,
    e183Composition,
    e183Teleport,
  } = inputs;
  const checks = [
    [
      w049Contract.schema
        === 'gayax-rf-w049-active-zone-grounding-contract-v1'
        && w049Contract.activeZones?.length === 17,
      'W049 contract schema or active zone count mismatch',
    ],
    [
      w041.schema
        === 'gayax-rf-w041-map-evidence-alignment-contract-v1'
        && w041.activeSet?.activeZoneCount === 17,
      'W041 contract schema or active zone count mismatch',
    ],
    [
      w050Gate.schema
        === 'gayax-rf-w050-active-zone-map-runtime-gate-v1'
        && w050Gate.zones?.length === 17,
      'W050 gate schema or zone count mismatch',
    ],
    [
      w028.schema === 'gayax-rf-w028-17-zone-fixed-cameras-v1'
        && w028.zones?.length === 17,
      'W028 schema or zone count mismatch',
    ],
    [
      w032.schema === 'gayax-rf-w032-map-seam-diagnostics-v1'
        && w032.zones?.length === 17,
      'W032 schema or zone count mismatch',
    ],
    [
      w029.schema === 'gayax-rf-w029-grounding-browser-probe-v1'
        && w029.probes?.length === 7,
      'W029 schema or probe count mismatch',
    ],
    [
      w057.schema
        === 'gayax-rf-w057-all-zone-building-grounding-qa-v1'
        && w057.status === 'FAIL'
        && w057.evidenceGrade === 'C'
        && w057.zones?.length === 17,
      'W057 baseline must be FAIL/C with 17 zones',
    ],
    [
      w060.schema
        === 'gayax-rf-w060-building-terrain-state-qa-v1'
        && w060.status === 'FAIL'
        && w060.evidenceGrade === 'C',
      'W060 baseline must be FAIL/C',
    ],
    [
      w063.schema
        === 'gayax-rf-w063-building-terrain-visual-qa-v1'
        && w063.status === 'FAIL'
        && w063.probes?.length === 5,
      'W063 baseline must be FAIL with 5 probes',
    ],
    [
      e144.schema === 'gayax.e144.active-interior-coverage-matrix.v1'
        && e144.coverage?.activeInteriorCount === 11,
      'E144 coverage mismatch',
    ],
    [
      e142.schema === 'gayax.e142.zone-attribution-matrix.v1'
        && e142.coverage?.activeZoneCount === 17,
      'E142 coverage mismatch',
    ],
    [
      e148Contract.schema
        === 'gayax.e148.original-transform-elevation-contract.v1',
      'E148 contract schema mismatch',
    ],
    [
      e162.schema === 'gayax.e162.grounding-reconciliation-matrix.v1'
        && e162.summary?.mappingRows === 12873
        && e162.summary?.candidateCount === 4558,
      'E162 reconciliation counts mismatch',
    ],
    [
      e163Route.schema
        === 'gayax-e163-zone-route-portal-boundary-v1'
        && e163Route.zoningPoints?.rawRecordCount === 110,
      'E163 route boundary mismatch',
    ],
    [
      e183Master.schema === 'gayax.e183.zone49-master-matrix.v1'
        && e183Master.matrixRowCount === 49
        && e183Master.activeZoneIds?.length === 17,
      'E183 master matrix mismatch',
    ],
    [
      e183Composition.schema
        === 'gayax.e183.large-zone-composition.v1',
      'E183 composition schema mismatch',
    ],
    [
      e183Teleport.schema
        === 'gayax.e183.teleport-interaction-layer-graph.v1'
        && e183Teleport.gates?.gateCount === 36
        && e183Teleport.portal?.rawRowCount === 42,
      'E183 teleport graph mismatch',
    ],
  ];
  for (const [pass, message] of checks) {
    if (!pass) throw inputError(message);
  }
}

function evaluateW052(inputs) {
  let result;
  try {
    result = evaluateGroundingRegressionQA({
      w028Report: inputs.w028,
      w029Report: inputs.w029,
      sceneGroundingReport: inputs.sceneGrounding,
      e144Matrix: inputs.e144,
      e162Matrix: inputs.e162,
      w049Contract: inputs.w049Contract,
    });
  } catch (error) {
    throw inputError(`RF-W052 evaluation failed: ${error?.message ?? error}`);
  }
  if (
    result.schema !== 'gayax-rf-w052-grounding-regression-qa-v1'
    || result.status !== 'FAIL'
    || result.summary?.passed !== 1
    || result.summary?.failed !== 2
    || result.checks?.interiorGrounding?.passedCount !== 6
    || result.checks?.interiorGrounding?.failedCount !== 5
    || result.checks?.cameraBridgeAabb?.collisionCount !== 1
    || result.checks?.activeZoneCoverage?.status !== 'PASS'
  ) {
    throw inputError('RF-W052 recomputation drifted from frozen baseline', {
      status: result.status,
      summary: result.summary,
      cameraCollisionCount:
        result.checks?.cameraBridgeAabb?.collisionCount ?? null,
    });
  }
  return result;
}

function evaluateE172(repoRoot = defaultRepoRoot) {
  let result;
  try {
    result = verifyE172BuildingSourceElevationStaticMatrixClosure();
  } catch (error) {
    throw inputError(`E172 recomputation failed: ${error?.message ?? error}`);
  }
  if (
    result.status !== 'PASS'
    || result.verification?.total !== 1761
    || result.verification?.passed !== 1761
    || result.verification?.failed !== 0
    || result.staticMatrixClosure?.productionAlignmentMismatches !== 0
    || result.sourceElevation?.allTwentySeven?.count !== 27
    || result.terrainWorldChain?.fusedHeight499Comparison?.different !== 109
  ) {
    throw inputError('E172 recomputation drifted from frozen baseline', {
      status: result.status,
      verification: result.verification
        ? {
          total: result.verification.total,
          passed: result.verification.passed,
          failed: result.verification.failed,
        }
        : null,
    });
  }
  for (const pin of result.inputs ?? []) {
    const actualPath = path.join(
      path.resolve(repoRoot),
      ...String(pin.logicalPath).split('/'),
    );
    let actual;
    try {
      actual = fs.readFileSync(actualPath);
    } catch (error) {
      throw inputError(
        `E172 pinned input missing: ${pin.logicalPath}`,
        { detail: error?.message ?? String(error) },
      );
    }
    if (
      actual.length !== pin.bytes
      || sha256(actual) !== pin.sha256
    ) {
      throw inputError(
        `E172 pinned input drifted: ${pin.logicalPath}`,
        {
          expectedBytes: pin.bytes,
          actualBytes: actual.length,
          expectedSha256: pin.sha256,
          actualSha256: sha256(actual),
        },
      );
    }
  }
  return result;
}

export async function buildLiveRfW071Report({
  repoRoot = defaultRepoRoot,
  generatedAt = RF_W071_GENERATED_AT,
  paths = {},
} = {}) {
  const loaded = loadLiveRfW071Inputs({ repoRoot, paths });
  assertFrozenInputShapes(loaded.inputs);
  const w052 = evaluateW052(loaded.inputs);
  const e172 = evaluateE172(repoRoot);
  const report = buildRfW071Report({
    generatedAt,
    sourcePins: loaded.sourcePins,
    inputs: loaded.inputs,
    derived: { w052, e172 },
  });
  const validation = validateRfW071Report(report);
  if (!validation.valid) {
    const error = new Error(
      `RF-W071 report invariant failure: ${validation.failures.join(',')}`,
    );
    error.code = 'RF_W071_REPORT_INVALID';
    error.details = { failures: validation.failures };
    throw error;
  }
  return report;
}

function assertRegularTargetOrMissing(filePath) {
  let stat = null;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (stat?.isSymbolicLink()) {
    throw new Error(`refusing to write symbolic link artifact: ${filePath}`);
  }
  if (stat && !stat.isFile()) {
    throw new Error(`artifact target is not a regular file: ${filePath}`);
  }
}

function assertOutputDirectoryWritable(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  let stat = null;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (stat?.isSymbolicLink()) {
    throw new Error(
      `refusing to write symbolic link output directory: ${resolved}`,
    );
  }
  if (stat && !stat.isDirectory()) {
    throw new Error(`output path is not a directory: ${resolved}`);
  }
  if (stat) {
    const unexpected = fs.readdirSync(resolved)
      .filter((name) => !ARTIFACT_NAMES.includes(name))
      .sort();
    if (unexpected.length > 0) {
      throw new Error(
        `output directory contains unexpected entries: ${unexpected.join(',')}`,
      );
    }
  }
  fs.mkdirSync(resolved, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    assertRegularTargetOrMissing(path.join(resolved, name));
  }
  return resolved;
}

function writeBufferAtomic(filePath, buffer) {
  assertRegularTargetOrMissing(filePath);
  const directory = path.dirname(filePath);
  const temporaryPath = path.join(
    directory,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`,
  );
  try {
    fs.writeFileSync(temporaryPath, buffer);
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.rmSync(temporaryPath, { force: true });
    }
    throw error;
  }
}

export function writeRfW071Artifacts({
  outputDirectory,
  report,
  repoRoot = defaultRepoRoot,
}) {
  const validation = validateRfW071Report(report);
  if (!validation.valid) {
    throw new Error(
      `report invariant failure before write: ${validation.failures.join(',')}`,
    );
  }
  const resolved = assertOutputDirectoryWritable(outputDirectory);
  const reportBuffer = Buffer.from(
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );
  const markdownBuffer = Buffer.from(
    renderRfW071Markdown(report),
    'utf8',
  );
  const files = {
    [REPORT_JSON]: reportBuffer,
    [REPORT_MARKDOWN]: markdownBuffer,
  };
  const manifest = buildRfW071Manifest({
    files,
    generatedAt: report.generatedAt,
  });
  const manifestBuffer = Buffer.from(
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  writeBufferAtomic(path.join(resolved, REPORT_JSON), reportBuffer);
  writeBufferAtomic(path.join(resolved, REPORT_MARKDOWN), markdownBuffer);
  writeBufferAtomic(path.join(resolved, MANIFEST_JSON), manifestBuffer);
  const mismatches = verifyArtifactDirectory(resolved, {
    repoRoot,
    verifySourcePins: true,
  });
  if (mismatches.length > 0) {
    const error = new Error(
      `artifact readback failed: ${mismatches.map((entry) => entry.code).join(',')}`,
    );
    error.code = 'RF_W071_ARTIFACT_READBACK_ERROR';
    error.details = mismatches;
    throw error;
  }
  return {
    outputDirectory: resolved,
    files: manifest.files,
    reportSha256: sha256(reportBuffer),
    markdownSha256: sha256(markdownBuffer),
    manifestSha256: sha256(manifestBuffer),
    mismatches,
  };
}

function manifestFailure(mismatches, code, extra = {}) {
  mismatches.push({ code, ...extra });
}

function verifyPinnedSourceList(report, repoRoot, mismatches) {
  const pins = Array.isArray(report.sourcePins) ? report.sourcePins : [];
  const pinsByKey = new Map(
    pins.map((pin) => [String(pin?.key), pin]),
  );
  const expectedKeys = Object.keys(RF_W071_INPUT_SPECS);
  if (
    pinsByKey.size !== expectedKeys.length
    || expectedKeys.some((key) => !pinsByKey.has(key))
  ) {
    manifestFailure(mismatches, 'source-pin-key-set-mismatch', {
      expected: expectedKeys,
      actual: [...pinsByKey.keys()].sort(),
    });
  }
  for (const key of expectedKeys) {
    const expected = RF_W071_INPUT_SPECS[key];
    const pin = pinsByKey.get(key);
    if (!pin) continue;
    if (
      pin.path !== expected.path
      || pin.bytes !== expected.bytes
      || pin.sha256 !== expected.sha256
    ) {
      manifestFailure(mismatches, 'source-pin-metadata-mismatch', {
        key,
        expected,
        actual: pin,
      });
    }
    const resolved = path.join(
      path.resolve(repoRoot),
      ...expected.path.split('/'),
    );
    let buffer;
    try {
      buffer = fs.readFileSync(resolved);
    } catch (error) {
      manifestFailure(mismatches, 'source-pin-missing', {
        key,
        path: expected.path,
        detail: error?.message ?? String(error),
      });
      continue;
    }
    if (buffer.length !== expected.bytes) {
      manifestFailure(mismatches, 'source-pin-bytes-mismatch', {
        key,
        path: expected.path,
        expected: expected.bytes,
        actual: buffer.length,
      });
    }
    const actualSha256 = sha256(buffer);
    if (actualSha256 !== expected.sha256) {
      manifestFailure(mismatches, 'source-pin-sha256-mismatch', {
        key,
        path: expected.path,
        expected: expected.sha256,
        actual: actualSha256,
      });
    }
  }
}

export function verifyArtifactDirectory(
  outputDirectory,
  {
    repoRoot = defaultRepoRoot,
    verifySourcePins = true,
  } = {},
) {
  const resolvedDirectory = path.resolve(outputDirectory);
  const mismatches = [];
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(resolvedDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [{ code: 'output-missing', path: resolvedDirectory }];
    }
    return [{
      code: 'output-inaccessible',
      path: resolvedDirectory,
      detail: error?.message ?? String(error),
    }];
  }
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
    return [{ code: 'output-not-directory', path: resolvedDirectory }];
  }
  const manifestPath = path.join(resolvedDirectory, MANIFEST_JSON);
  let manifestStat = null;
  try {
    manifestStat = fs.lstatSync(manifestPath);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) {
    return [{ code: 'manifest-missing', path: manifestPath }];
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    return [{
      code: 'manifest-invalid',
      path: manifestPath,
      detail: error?.message ?? String(error),
    }];
  }
  if (
    !manifest
    || typeof manifest !== 'object'
    || Array.isArray(manifest)
    || manifest.schema !== RF_W071_MANIFEST_SCHEMA
    || manifest.schemaVersion !== 1
    || manifest.workItem !== RF_W071_WORK_ITEM
    || !Array.isArray(manifest.files)
  ) {
    manifestFailure(mismatches, 'manifest-header-invalid', {
      path: manifestPath,
    });
  }
  const directoryEntries = fs.readdirSync(resolvedDirectory, {
    withFileTypes: true,
  }).map((entry) => ({
    name: entry.name,
    regular: entry.isFile() && !entry.isSymbolicLink(),
  }));
  const actualNames = directoryEntries.map((entry) => entry.name).sort();
  const expectedNames = [...ARTIFACT_NAMES].sort();
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
    manifestFailure(mismatches, 'artifact-set-mismatch', {
      expected: expectedNames,
      actual: actualNames,
    });
  }
  for (const entry of directoryEntries) {
    if (!entry.regular) {
      manifestFailure(mismatches, 'artifact-not-regular-file', {
        path: path.join(resolvedDirectory, entry.name),
      });
    }
  }
  const reportedFiles = (
    manifest
    && typeof manifest === 'object'
    && !Array.isArray(manifest)
    && Array.isArray(manifest.files)
  )
    ? manifest.files
    : [];
  const expectedManifestNames = [REPORT_JSON, REPORT_MARKDOWN];
  if (
    JSON.stringify(reportedFiles.map((entry) => entry?.name))
    !== JSON.stringify(expectedManifestNames)
  ) {
    manifestFailure(mismatches, 'manifest-file-set-mismatch', {
      expected: expectedManifestNames,
      actual: reportedFiles.map((entry) => entry?.name),
    });
  }
  const artifactBuffers = new Map();
  for (const entry of reportedFiles) {
    const name = String(entry?.name ?? '');
    if (!expectedManifestNames.includes(name)) {
      manifestFailure(mismatches, 'manifest-unexpected-file', { name });
      continue;
    }
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(resolvedDirectory, name));
    } catch (error) {
      manifestFailure(mismatches, 'artifact-missing', {
        name,
        detail: error?.message ?? String(error),
      });
      continue;
    }
    artifactBuffers.set(name, buffer);
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== entry?.bytes) {
      manifestFailure(mismatches, 'artifact-bytes-mismatch', {
        name,
        expected: entry?.bytes,
        actual: actualBytes,
      });
    }
    if (actualSha256 !== entry?.sha256) {
      manifestFailure(mismatches, 'artifact-sha256-mismatch', {
        name,
        expected: entry?.sha256,
        actual: actualSha256,
      });
    }
  }
  let report = null;
  const reportBuffer = artifactBuffers.get(REPORT_JSON);
  if (reportBuffer) {
    try {
      report = JSON.parse(reportBuffer.toString('utf8'));
    } catch (error) {
      manifestFailure(mismatches, 'report-json-invalid', {
        detail: error?.message ?? String(error),
      });
    }
  }
  if (report) {
    if (report.generatedAt !== manifest?.generatedAt) {
      manifestFailure(mismatches, 'generated-at-mismatch', {
        report: report.generatedAt,
        manifest: manifest?.generatedAt ?? null,
      });
    }
    const validation = validateRfW071Report(report);
    for (const failure of validation.failures) {
      manifestFailure(mismatches, `report-invariant:${failure}`);
    }
    const markdownBuffer = artifactBuffers.get(REPORT_MARKDOWN);
    if (markdownBuffer) {
      let expectedMarkdown = null;
      try {
        expectedMarkdown = Buffer.from(
          renderRfW071Markdown(report),
          'utf8',
        );
      } catch (error) {
        manifestFailure(mismatches, 'markdown-render-failed', {
          detail: error?.message ?? String(error),
        });
      }
      if (
        expectedMarkdown
        && !markdownBuffer.equals(expectedMarkdown)
      ) {
        manifestFailure(mismatches, 'markdown-content-mismatch', {
          name: REPORT_MARKDOWN,
          expectedSha256: sha256(expectedMarkdown),
          actualSha256: sha256(markdownBuffer),
        });
      }
    }
    const expectedManifest = buildRfW071Manifest({
      files: Object.fromEntries(
        expectedManifestNames.map((name) => [
          name,
          artifactBuffers.get(name) ?? Buffer.alloc(0),
        ]),
      ),
      generatedAt: report.generatedAt,
    });
    if (JSON.stringify(expectedManifest) !== JSON.stringify(manifest)) {
      manifestFailure(mismatches, 'manifest-content-mismatch');
    }
    if (verifySourcePins) {
      verifyPinnedSourceList(report, repoRoot, mismatches);
    }
  }
  return mismatches;
}

export function parseArgs(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  if (!Array.isArray(argv)) {
    throw new TypeError('argv must be an array');
  }
  const resolvedCwd = path.resolve(cwd);
  let mode = null;
  let outputDirectory = RF_W071_DEFAULT_OUTPUT_DIRECTORY;
  let generatedAt = RF_W071_GENERATED_AT;
  let jsonOutput = false;
  let help = false;
  const seen = new Set();
  let index = 0;
  while (index < argv.length) {
    const argument = String(argv[index]);
    if (argument === '--help' || argument === '-h') {
      if (seen.has('help')) throw new Error('duplicate argument: --help');
      seen.add('help');
      help = true;
      index += 1;
      continue;
    }
    if (argument === '--write' || argument === '--verify') {
      if (seen.has('mode')) {
        throw new Error('duplicate mode argument');
      }
      seen.add('mode');
      mode = argument === '--write' ? 'write' : 'verify';
      index += 1;
      continue;
    }
    if (argument === '--json') {
      if (seen.has('--json')) throw new Error('duplicate argument: --json');
      seen.add('--json');
      jsonOutput = true;
      index += 1;
      continue;
    }
    if (argument === '--output') {
      if (seen.has('--output')) throw new Error('duplicate argument: --output');
      seen.add('--output');
      const value = argv[index + 1];
      if (
        value === undefined
        || String(value).trim() === ''
        || String(value).startsWith('--')
      ) {
        throw new Error('--output requires a non-empty path');
      }
      outputDirectory = path.resolve(resolvedCwd, String(value));
      index += 2;
      continue;
    }
    if (argument === '--generated-at') {
      if (seen.has('--generated-at')) {
        throw new Error('duplicate argument: --generated-at');
      }
      seen.add('--generated-at');
      const value = argv[index + 1];
      const parsed = Date.parse(value);
      if (!value || !Number.isFinite(parsed)) {
        throw new Error('--generated-at requires an ISO timestamp');
      }
      generatedAt = new Date(parsed).toISOString();
      index += 2;
      continue;
    }
    throw new Error(`unknown argument: ${argument}`);
  }
  if (help && argv.length > 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (help) {
    return {
      mode: 'help',
      outputDirectory,
      generatedAt,
      jsonOutput,
    };
  }
  const resolvedMode = mode ?? 'verify';
  if (seen.has('--generated-at') && resolvedMode !== 'write') {
    throw new Error('--generated-at is only valid with --write');
  }
  return {
    mode: resolvedMode,
    outputDirectory,
    generatedAt,
    jsonOutput,
  };
}

export function helpText() {
  return [
    `RF-W071 17 Active Zone map alignment, grounding and seam QA (${RF_W071_WORK_ITEM})`,
    '',
    'Usage:',
    `  node ${RF_W071_QA_SCRIPT_RELATIVE_PATH} --write [options]`,
    `  node ${RF_W071_QA_SCRIPT_RELATIVE_PATH} --verify [options]`,
    `  node ${RF_W071_QA_SCRIPT_RELATIVE_PATH}`,
    '',
    'Options:',
    '  --write                 Recompute and write report.json/report.md/manifest.json',
    '  --verify                Read back artifacts, hashes, invariants and source pins',
    '  --json                  Emit machine-readable CLI result',
    '  --output <path>         Override output directory',
    '  --generated-at <ISO>    Deterministic report timestamp (write only)',
    '  --help, -h              Show help',
    '',
    'Exit codes: write FAIL/C=1, verify match=0, verify mismatch=1, input error=2.',
    '',
  ].join('\n');
}

function cliSummaryPayload({
  mode,
  result,
}) {
  const report = result.report;
  return {
    workItem: RF_W071_WORK_ITEM,
    mode,
    exitCode: result.exitCode,
    status: report?.status ?? null,
    evidenceGrade: report?.evidenceGrade ?? null,
    outputDirectory: result.outputDirectory ?? null,
    written: result.written === true,
    mismatches: result.mismatches ?? [],
    summary: report?.summary
      ? {
        activeZonesEvaluated: report.summary.activeZonesEvaluated,
        zonesFailed: report.summary.zonesFailed,
        zonesBlocked: report.summary.zonesBlocked,
        groundingCandidateCount:
          report.summary.groundingCandidateCount,
        overlapCandidateCount: report.summary.overlapCandidateCount,
        legacySeams: report.summary.seams.legacySeams,
        canonical499Seams:
          report.summary.seams.canonical499Seams,
        repairQueueTotal: report.summary.repairQueue.total,
        productChangesApplied: report.productChangesApplied,
      }
      : null,
    artifacts: result.artifacts
      ? {
        reportSha256: result.artifacts.reportSha256,
        markdownSha256: result.artifacts.markdownSha256,
        manifestSha256: result.artifacts.manifestSha256,
      }
      : null,
  };
}

function formatWriteSummary(report, artifacts) {
  return [
    '[rf-w071] written',
    `output=${displayPath(artifacts.outputDirectory)}`,
    `status=${report.status}`,
    `evidenceGrade=${report.evidenceGrade}`,
    `activeZones=${report.summary.activeZonesEvaluated}/${report.summary.activeZonesExpected}`,
    `zonesFailed=${report.summary.zonesFailed}`,
    `zonesBlocked=${report.summary.zonesBlocked}`,
    `groundingCandidates=${report.summary.groundingCandidateCount}`,
    `overlapCandidates=${report.summary.overlapCandidateCount}`,
    `legacySeams=${report.summary.seams.legacySeams}`,
    `canonical499Seams=${report.summary.seams.canonical499Seams}`,
    `repairQueue=${report.summary.repairQueue.total}`,
    `productChangesApplied=${report.productChangesApplied}`,
    `report.sha256=${artifacts.reportSha256}`,
    `markdown.sha256=${artifacts.markdownSha256}`,
    `manifest.sha256=${artifacts.manifestSha256}`,
    `mismatches=${artifacts.mismatches.length}`,
    '',
  ].join('\n');
}

function formatVerifySummary(report, mismatches) {
  const lines = ['[rf-w071] readback'];
  if (report) {
    lines.push(
      `status=${report.status}`,
      `evidenceGrade=${report.evidenceGrade}`,
      `activeZones=${report.summary.activeZonesEvaluated}/${report.summary.activeZonesExpected}`,
      `zonesFailed=${report.summary.zonesFailed}`,
      `zonesBlocked=${report.summary.zonesBlocked}`,
      `groundingCandidates=${report.summary.groundingCandidateCount}`,
      `overlapCandidates=${report.summary.overlapCandidateCount}`,
      `repairQueue=${report.summary.repairQueue.total}`,
      `productChangesApplied=${report.productChangesApplied}`,
    );
  }
  lines.push(`mismatches=${mismatches.length}`, '');
  return lines.join('\n');
}

export async function runRfW071QaCli(
  argv = process.argv.slice(2),
  {
    parse = parseArgs,
    buildReport = buildLiveRfW071Report,
    writeArtifacts = writeRfW071Artifacts,
    verifyArtifacts = verifyArtifactDirectory,
    checkInputPins = verifyRfW071InputPins,
    repoRoot = defaultRepoRoot,
  } = {},
) {
  const options = parse(argv);
  if (options.mode === 'help') {
    return {
      exitCode: 0,
      stdout: helpText(),
      stderr: '',
      report: null,
      written: false,
      mismatches: [],
    };
  }
  if (options.mode === 'write') {
    const report = await buildReport({
      repoRoot,
      generatedAt: options.generatedAt,
    });
    const artifacts = writeArtifacts({
      outputDirectory: options.outputDirectory,
      report,
      repoRoot,
    });
    const exitCode = report.status === 'PASS' ? 0 : 1;
    const base = {
      exitCode,
      report,
      written: true,
      outputDirectory: artifacts.outputDirectory,
      artifacts,
      mismatches: artifacts.mismatches,
    };
    const stdout = options.jsonOutput
      ? `${JSON.stringify(cliSummaryPayload({
        mode: 'write',
        result: base,
      }))}\n`
      : formatWriteSummary(report, artifacts);
    return {
      ...base,
      stdout,
      stderr: '',
    };
  }
  checkInputPins({ repoRoot });
  const mismatches = verifyArtifacts(options.outputDirectory, {
    repoRoot,
    verifySourcePins: true,
  });
  let report = null;
  try {
    report = JSON.parse(
      fs.readFileSync(
        path.join(options.outputDirectory, REPORT_JSON),
        'utf8',
      ),
    );
  } catch {
    report = null;
  }
  const base = {
    exitCode: mismatches.length === 0 ? 0 : 1,
    report,
    written: false,
    outputDirectory: path.resolve(options.outputDirectory),
    mismatches,
  };
  const stdout = options.jsonOutput
    ? `${JSON.stringify(cliSummaryPayload({
      mode: 'verify',
      result: base,
    }))}\n`
    : formatVerifySummary(report, mismatches);
  return {
    ...base,
    stdout,
    stderr: '',
  };
}

export async function main(
  argv = process.argv.slice(2),
  {
    run = runRfW071QaCli,
    writeStdout = (text) => process.stdout.write(text),
    writeStderr = (text) => process.stderr.write(text),
  } = {},
) {
  try {
    const result = await run(argv);
    if (result.stdout) writeStdout(result.stdout);
    if (result.stderr) writeStderr(result.stderr);
    return result.exitCode;
  } catch (error) {
    writeStderr(`[rf-w071] ERROR: ${errorDetail(error)}\n`);
    return 2;
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = await main();
}

export {
  defaultRepoRoot,
  readPinnedInput,
};
