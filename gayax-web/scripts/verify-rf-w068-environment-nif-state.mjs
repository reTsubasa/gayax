#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import {
  ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  analyzeEnvironmentRawNifStatePackage,
  summarizeEnvironmentRawNifStates,
} from '../public/environment-nif-state.js';
import {
  ENVIRONMENT_MESH_PACKAGE_FORMAT,
} from '../src/environment-mesh.js';
import {
  buildCharacterModelRenderData,
} from '../public/world-renderer.js';
import {
  importEnvironment,
} from './import-gayax-environment.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const defaultRepoRoot = path.resolve(scriptDirectory, '..', '..');
const defaultClientRoot = path.join(
  defaultRepoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

export const RF_W068_VERIFIER_SCHEMA =
  'gayax.rf-w068.environment-nif-state-verifier.v1';
export const RF_W068_WORK_ITEM = 'RF-W068';
export const RF_W068_ISSUE = 188;
export const RF_W068_ROUND = 173;
export const RF_W068_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w068-environment-nif-state.mjs';
export const RF_W068_EXPECTED = Object.freeze({
  groupAssetCount: 40,
  groupPrimitiveCount: 2718,
  explicitStencilPrimitives: 58,
  missingStencilPrimitives: 2660,
  zBufferPrimitives: 2718,
  missingZBufferPrimitives: 0,
  stencilStateKey: 'enabled=false|drawMode=3|flags=0',
  stencilStateCount: 58,
  zBufferFlags: Object.freeze({ 1: 25, 3: 2693 }),
  zBufferFunctions: Object.freeze({ 3: 2718 }),
  allAssetCount: 626,
  allPrimitiveCount: 11270,
});

function helpText() {
  return [
    'RF-W068 environment NIF raw-state verifier',
    '',
    `Usage: node ${RF_W068_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
    '  --verify              Verify contract and full corpus (default)',
    '  --quick               Skip isolated full-corpus import',
    '  --client-root <path>  Client resource root for full corpus import',
    '  --corpus-root <path>  Existing imported output root to inspect',
    '  --repo-root <path>    Repository root override',
    '  --json                Emit deterministic JSON report',
    '  --help, -h            Show help without reading inputs',
    '',
  ].join('\n');
}

function valueAfter(argv, index, flag, cwd) {
  const value = argv[index + 1];
  if (
    value === undefined
    || String(value).trim() === ''
    || String(value).startsWith('--')
  ) {
    throw new TypeError(`${flag} requires a path`);
  }
  return path.resolve(cwd, value);
}

export function parseRfW068VerifyArgs(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  const options = {
    repoRoot: defaultRepoRoot,
    clientRoot: null,
    corpusRoot: null,
    verify: true,
    quick: false,
    json: false,
    help: false,
  };
  if (argv.length === 0) return options;
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) {
    options.help = true;
    return options;
  }
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = String(argv[index]);
    if (argument === '--verify') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.verify = true;
    } else if (argument === '--quick') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.quick = true;
    } else if (argument === '--json') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.json = true;
    } else if (argument === '--repo-root') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.repoRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--client-root') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.clientRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--corpus-root') {
      if (seen.has(argument)) throw new TypeError(`duplicate argument: ${argument}`);
      seen.add(argument);
      options.corpusRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else {
      throw new TypeError(`unsupported argument: ${argument}`);
    }
  }
  return options;
}

function assertCheck(checks, id, condition, detail) {
  const passed = Boolean(condition);
  checks.push({
    id,
    status: passed ? 'PASS' : 'FAIL',
    ...(passed ? {} : { detail: String(detail ?? 'assertion failed') }),
  });
  if (!passed) {
    const error = new Error(`${id}: ${detail ?? 'assertion failed'}`);
    error.code = 'RF_W068_VERIFICATION_FAILED';
    error.failedCheck = id;
    error.checks = checks;
    throw error;
  }
}

function fixturePrimitive(rawState) {
  const positions = new Float32Array([
    0, 0, 0,
    10, 0, 0,
    0, 10, 0,
  ]);
  const normals = new Float32Array([
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1]);
  const indices = new Uint16Array([0, 1, 2]);
  return {
    id: 'rf-w068-p0',
    group: 'environment',
    name: 'rf-w068-p0',
    shapeBlockIndex: 15,
    materialId: 'material-0',
    textureId: 'fixture',
    texture: {
      id: 'fixture',
      kind: 'environment',
      fileName: 'fixture.png',
      url: '/fixture.png',
      width: 1,
      height: 1,
    },
    materialOnly: false,
    material: {
      diffuse: [1, 1, 1],
      opacity: 1,
      doubleSided: rawState?.stencil ? true : null,
      clampMode: 3,
      filterMode: 2,
    },
    alpha: {
      flags: 0,
      threshold: 0,
      thresholdNormalized: 0,
      test: false,
      blend: false,
    },
    doubleSided: rawState?.stencil ? true : null,
    clampMode: 3,
    filterMode: 2,
    uvSet: 0,
    vertexCount: 3,
    triangleCount: 1,
    buffers: encodePrimitiveBuffers({
      positions,
      normals,
      uvs,
      indices,
    }),
    ...(rawState ? { rawNifState: rawState } : {}),
  };
}

function fixturePackage(rawState) {
  const primitive = fixturePrimitive(rawState);
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    id: 'rf-w068-fixture',
    assetId: 'rf-w068-fixture',
    characterId: 'rf-w068-fixture',
    category: 'environment',
    recommendedScale: 0.05,
    defaultPreset: 'default',
    presets: [{
      id: 'default',
      lod: 0,
      visibleGroups: ['environment'],
      hiddenGroups: [],
    }],
    lods: [{
      index: 0,
      near: null,
      far: null,
      primitives: [primitive],
    }],
    materials: [primitive.material],
    textures: [primitive.texture],
    ...(rawState
      ? {
        rawNifStateSchema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
        rawNifStateSummary: summarizeEnvironmentRawNifStates([rawState]),
      }
      : {}),
  };
}

function cleanTemporaryRoot(root, prefix) {
  const resolvedRoot = path.resolve(root);
  const temporaryRoot = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== temporaryRoot
    || !path.basename(resolvedRoot).startsWith(prefix)
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
}

function verifySourceBoundary(checks, repoRoot) {
  const environmentPath = path.join(
    repoRoot,
    'gayax-web',
    'src',
    'environment-mesh.js',
  );
  const rendererPath = path.join(
    repoRoot,
    'gayax-web',
    'public',
    'world-renderer.js',
  );
  const rawStatePath = path.join(
    repoRoot,
    'gayax-web',
    'public',
    'environment-nif-state.js',
  );
  const environmentSource = fs.readFileSync(environmentPath, 'utf8');
  const rendererSource = fs.readFileSync(rendererPath, 'utf8');
  const rawStateSource = fs.readFileSync(rawStatePath, 'utf8');

  assertCheck(
    checks,
    'source-raw-state-wired',
    environmentSource.includes('extractEnvironmentRawNifState')
      && environmentSource.includes('summarizeEnvironmentRawNifPrimitives')
      && environmentSource.includes('rawNifStateSchema')
      && rendererSource.includes('analyzeEnvironmentRawNifStatePackage')
      && rendererSource.includes('rawNifState: primitive.rawNifState ?? null')
      && rendererSource.includes('record.rawNifState = renderData.rawNifState'),
    'raw NIF exporter or renderer consumer wiring is missing',
  );
  assertCheck(
    checks,
    'source-no-hardcoded-double-sided-true',
    !/\bdoubleSided:\s*true\b/u.test(environmentSource),
    'environment-mesh still hardcodes doubleSided=true',
  );
  assertCheck(
    checks,
    'source-gpu-path-unchanged',
    /\bgl\.disable\(gl\.CULL_FACE\)/u.test(rendererSource)
      && !/\bgl\.enable\(gl\.CULL_FACE\)/u.test(rendererSource)
      && !/\bgl\.enable\(gl\.STENCIL_TEST\)/u.test(rendererSource)
      && !/\bgl\.(?:stencilFunc|stencilOp|stencilMask)\b/u.test(rendererSource)
      && !/\bgl\./u.test(rawStateSource),
    'raw NIF consumer unexpectedly changed WebGL state',
  );
}

function verifyPureConsumer(checks) {
  const stencil = {
    blockIndex: 40,
    flags: 0,
    enabled: false,
    testFunction: 4,
    reference: 0,
    mask: 0xffffffff,
    failAction: 0,
    zFailAction: 0,
    passAction: 3,
    drawMode: 3,
  };
  const zBuffer = {
    blockIndex: 1,
    flags: 3,
    function: 3,
  };
  const rawState = {
    schema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    shapeBlockIndex: 15,
    stencil,
    zBuffer,
  };
  const renderData = buildCharacterModelRenderData(
    fixturePackage(rawState),
    { includeAllPrimitives: true },
  );
  assertCheck(
    checks,
    'shared-schema-version-1',
    ENVIRONMENT_NIF_RAW_STATE_SCHEMA === 1
      && renderData.rawNifStateSchema === 1,
    `${ENVIRONMENT_NIF_RAW_STATE_SCHEMA}/${renderData.rawNifStateSchema}`,
  );
  assertCheck(
    checks,
    'consumer-valid-fixture',
    renderData.rawNifState?.status === 'raw-validated-runtime-deferred'
      && renderData.rawNifState.rawNifStateSummary.explicitStencilPrimitives
        === 1
      && renderData.rawNifState.rawNifStateSummary.missingStencilPrimitives
        === 0
      && renderData.rawNifState.rawNifStateSummary.zBufferPrimitives === 1
      && renderData.rawNifState.batchAudit.batchesWithExplicitStencil === 1
      && renderData.batches[0].subPrimitives[0].rawNifState === rawState,
    JSON.stringify(renderData.rawNifState),
  );
  assertCheck(
    checks,
    'consumer-runtime-gpu-deferred',
    renderData.rawNifState.runtimeConsumption.gpuVisibleStateApplied === false
      && renderData.rawNifState.runtimeConsumption.cullMode.selector
        === 'unresolved-E182-R01'
      && renderData.rawNifState.runtimeConsumption.cullMode.resolvedTableValue
        === null
      && renderData.rawNifState.runtimeConsumption.currentGpuPathUnchanged
        .cullFace === 'DISABLED'
      && renderData.rawNifState.runtimeConsumption.currentGpuPathUnchanged
        .depthFunction === 'LEQUAL',
    JSON.stringify(renderData.rawNifState.runtimeConsumption),
  );

  const legacyRenderData = buildCharacterModelRenderData(
    fixturePackage(null),
    { includeAllPrimitives: true },
  );
  assertCheck(
    checks,
    'consumer-legacy-unobserved',
    legacyRenderData.rawNifStateSchema === null
      && legacyRenderData.rawNifState.status === 'legacy-unobserved'
      && legacyRenderData.rawNifState.rawNifStateSummary === null
      && legacyRenderData.rawNifState.batchAudit.mixedRawStateBatchCount
        === null,
    JSON.stringify(legacyRenderData.rawNifState),
  );

  const invalid = fixturePackage(rawState);
  invalid.rawNifStateSummary.missingStencilPrimitives = 1;
  let invalidCode = null;
  try {
    analyzeEnvironmentRawNifStatePackage(invalid);
  } catch (error) {
    invalidCode = error?.code ?? null;
  }
  assertCheck(
    checks,
    'consumer-invalid-fail-closed',
    invalidCode === 'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
    invalidCode,
  );
}

function verifyCorpus(checks, { corpusRoot, clientRoot }) {
  let outputRoot = corpusRoot;
  let temporaryRoot = null;
  if (!outputRoot) {
    temporaryRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'gayax-rf-w068-verify-'),
    );
    outputRoot = temporaryRoot;
    importEnvironment({
      clientDir: clientRoot ?? defaultClientRoot,
      outputProjectRoot: outputRoot,
    });
  }
  try {
    const archivePath = path.join(
      outputRoot,
      'imports',
      'gayax-environment.json',
    );
    const manifestPath = path.join(
      outputRoot,
      'imports',
      'gayax-environment.manifest.json',
    );
    const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const census = archive.rawNifStateCensus;
    const group = census?.groupAssets ?? {};
    const all = census?.allAssets ?? {};
    assertCheck(
      checks,
      'corpus-archive-manifest-consistent',
      archive.rawNifStateSchema === 1
        && manifest.rawNifStateSchema === 1
        && JSON.stringify(archive.summary)
          === JSON.stringify(manifest.summary)
        && JSON.stringify(archive.rawNifStateCensus)
          === JSON.stringify(manifest.rawNifStateCensus)
        && archive.status === 'ready'
        && manifest.status === 'ready',
      `${archive.rawNifStateSchema}/${manifest.rawNifStateSchema}`,
    );
    assertCheck(
      checks,
      'corpus-group-asset-count-40',
      group.assetCount === RF_W068_EXPECTED.groupAssetCount
        && archive.assets.filter((asset) => asset.role === 'group').length
          === RF_W068_EXPECTED.groupAssetCount,
      group.assetCount,
    );
    assertCheck(
      checks,
      'corpus-group-primitives-2718',
      group.primitiveCount === RF_W068_EXPECTED.groupPrimitiveCount
        && all.assetCount === RF_W068_EXPECTED.allAssetCount
        && all.primitiveCount === RF_W068_EXPECTED.allPrimitiveCount,
      `${group.primitiveCount}/${all.primitiveCount}/${all.assetCount}`,
    );
    assertCheck(
      checks,
      'corpus-explicit-and-missing-stencil',
      group.explicitStencilPrimitives
        === RF_W068_EXPECTED.explicitStencilPrimitives
        && group.missingStencilPrimitives
          === RF_W068_EXPECTED.missingStencilPrimitives,
      `${group.explicitStencilPrimitives}/${group.missingStencilPrimitives}`,
    );
    assertCheck(
      checks,
      'corpus-stencil-state-all-disabled-draw3-flags0',
      group.stencilFlags?.['0'] === 58
        && group.stencilEnabled?.false === 58
        && group.stencilDrawModes?.['3'] === 58
        && group.stencilStates?.[RF_W068_EXPECTED.stencilStateKey]
          === RF_W068_EXPECTED.stencilStateCount
        && Object.keys(group.stencilStates ?? {}).length === 1,
      JSON.stringify(group.stencilStates),
    );
    assertCheck(
      checks,
      'corpus-zbuffer-coverage-2718',
      group.zBufferPrimitives === RF_W068_EXPECTED.zBufferPrimitives
        && group.missingZBufferPrimitives
          === RF_W068_EXPECTED.missingZBufferPrimitives,
      `${group.zBufferPrimitives}/${group.missingZBufferPrimitives}`,
    );
    assertCheck(
      checks,
      'corpus-zbuffer-flags-25-2693',
      JSON.stringify(group.zBufferFlags)
        === JSON.stringify(RF_W068_EXPECTED.zBufferFlags),
      JSON.stringify(group.zBufferFlags),
    );
    assertCheck(
      checks,
      'corpus-zbuffer-functions-3-2718',
      JSON.stringify(group.zBufferFunctions)
        === JSON.stringify(RF_W068_EXPECTED.zBufferFunctions),
      JSON.stringify(group.zBufferFunctions),
    );

    let versionedCount = 0;
    let validatedCount = 0;
    let mixedRawStateBatchCount = 0;
    let batchCount = 0;
    for (const asset of archive.assets) {
      const meshPath = path.join(outputRoot, ...asset.meshPath.split('/'));
      const mesh = JSON.parse(fs.readFileSync(meshPath, 'utf8'));
      if (
        mesh.rawNifStateSchema === 1
        && mesh.rawNifStateSummary?.schemaVersion === 1
      ) {
        versionedCount += 1;
      }
      const renderData = buildCharacterModelRenderData(
        mesh,
        { includeAllPrimitives: true },
      );
      if (
        renderData.rawNifState?.status
          === 'raw-validated-runtime-deferred'
      ) {
        validatedCount += 1;
      }
      mixedRawStateBatchCount +=
        renderData.rawNifState?.batchAudit?.mixedRawStateBatchCount ?? 0;
      batchCount += renderData.batches.length;
    }
    assertCheck(
      checks,
      'corpus-all-packages-versioned',
      versionedCount === archive.assets.length
        && archive.assets.length === RF_W068_EXPECTED.allAssetCount,
      `${versionedCount}/${archive.assets.length}`,
    );
    assertCheck(
      checks,
      'corpus-all-consumers-validated',
      validatedCount === archive.assets.length,
      `${validatedCount}/${archive.assets.length}`,
    );
    return {
      outputRoot,
      assetCount: archive.assets.length,
      groupAssetCount: group.assetCount,
      groupPrimitiveCount: group.primitiveCount,
      allPrimitiveCount: all.primitiveCount,
      explicitStencilPrimitives: group.explicitStencilPrimitives,
      missingStencilPrimitives: group.missingStencilPrimitives,
      zBufferPrimitives: group.zBufferPrimitives,
      zBufferFlags: group.zBufferFlags,
      zBufferFunctions: group.zBufferFunctions,
      versionedCount,
      validatedCount,
      batchCount,
      mixedRawStateBatchCount,
    };
  } finally {
    if (temporaryRoot) {
      cleanTemporaryRoot(temporaryRoot, 'gayax-rf-w068-verify-');
    }
  }
}

export function verifyRfW068(options = {}) {
  const repoRoot = path.resolve(options.repoRoot ?? defaultRepoRoot);
  const checks = [];
  verifySourceBoundary(checks, repoRoot);
  verifyPureConsumer(checks);
  let corpus = null;
  if (!options.quick) {
    corpus = verifyCorpus(checks, {
      corpusRoot: options.corpusRoot
        ? path.resolve(options.corpusRoot)
        : null,
      clientRoot: options.clientRoot
        ? path.resolve(options.clientRoot)
        : null,
    });
  }
  return {
    schema: RF_W068_VERIFIER_SCHEMA,
    workItem: RF_W068_WORK_ITEM,
    issue: RF_W068_ISSUE,
    round: RF_W068_ROUND,
    status: 'PASS-raw-state-preserved-runtime-open',
    assertions: {
      total: checks.length,
      passed: checks.filter((check) => check.status === 'PASS').length,
      failed: 0,
      uniqueIds: new Set(checks.map((check) => check.id)).size,
    },
    checks,
    expected: RF_W068_EXPECTED,
    corpus,
    runtimeClaim: false,
    gpuVisibleStateApplied: false,
  };
}

function printResult(result) {
  const lines = [
    '[rf-w068] verified',
    `status=${result.status}`,
    `assertions=${result.assertions.passed}/${result.assertions.total}`,
    'gpuVisibleStateApplied=false',
    'runtimeClaim=false',
  ];
  if (result.corpus) {
    lines.push(
      `assets=${result.corpus.assetCount}`,
      `groupAssets=${result.corpus.groupAssetCount}`,
      `groupPrimitives=${result.corpus.groupPrimitiveCount}`,
      `explicitStencil=${result.corpus.explicitStencilPrimitives}`,
      `missingStencil=${result.corpus.missingStencilPrimitives}`,
      `zBuffer=${result.corpus.zBufferPrimitives}`,
      'zBufferFlags=1:25,3:2693',
      'zBufferFunctions=3:2718',
      `validatedConsumers=${result.corpus.validatedCount}/${result.corpus.assetCount}`,
      `mixedRawStateBatches=${result.corpus.mixedRawStateBatchCount}`,
    );
  } else {
    lines.push('corpus=skipped');
  }
  console.log(lines.join('\n'));
}

function main() {
  try {
    const options = parseRfW068VerifyArgs();
    if (options.help) {
      console.log(helpText());
      return;
    }
    const result = verifyRfW068(options);
    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      printResult(result);
    }
  } catch (error) {
    const failedCheck = error?.failedCheck ? ` check=${error.failedCheck}` : '';
    console.error(
      `[rf-w068] FAIL${failedCheck}: ${error?.message ?? String(error)}`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  main();
}
