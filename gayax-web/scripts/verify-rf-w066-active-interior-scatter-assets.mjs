#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  ACTIVE_INTERIOR_SCATTER_API_PREFIX,
  ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA,
  ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS,
  ACTIVE_INTERIOR_SCATTER_STATUS,
  createActiveInteriorScatterAssetStore,
} from '../src/active-interior-scatter-assets.js';
import {
  RF_W065_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W065_WORK_ITEM,
  RfW065Error,
  sha256,
} from '../src/rf-w065-active-interior-scatter.js';
import {
  RF_W065_EXPECTED_OUTPUT_FILES,
  RfW065VerifyError,
  inspectRfW065OutputDirectory,
} from '../src/rf-w065-active-interior-scatter-qa.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const defaultRepoRoot = path.resolve(scriptDirectory, '..', '..');

export const RF_W066_VERIFIER_SCHEMA =
  'gayax.rf-w066.active-interior-scatter-assets-verifier.v1';
export const RF_W066_WORK_ITEM = 'RF-W066';
export const RF_W066_ISSUE = 186;
export const RF_W066_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-rf-w066-active-interior-scatter-assets.mjs';
export const RF_W066_ASSERTION_IDS = Object.freeze([
  'exact-output-set-22',
  'archive-schema-and-static-boundary',
  'host-zone-set-199-299-399',
  'record-count-64',
  'source-zone-set-120-121-221-321',
  'host-zone-record-partition-41-13-10',
  'model-count-15',
  'texture-file-count-26',
  'texture-slot-count-29',
  'base-and-dark-slot-semantics',
  'unique-dds-and-png-count-26',
  'outlier-raw-bytes-preserved',
  'modern-composition-isolation',
  'runtime-residuals-seven-open',
  'zone-query-matches-archive',
  'mesh-url-resolution-15',
  'texture-url-resolution-26',
  'mesh-package-readback-15',
  'texture-png-readback-26',
  'manifest-response-consistent',
  'invalid-query-fail-closed',
  'runtime-claim-false',
]);

function helpText() {
  return [
    'RF-W066 active-interior static scatter asset verifier',
    '',
    `Usage: node ${RF_W066_SCRIPT_RELATIVE_PATH} [options]`,
    '',
    'Options:',
    '  --verify               Verify default output (default)',
    '  --json                 Emit deterministic JSON report',
    '  --repo-root <path>     Repository root override',
    '  --output-root <path>   Active-interior export directory override',
    '  --help, -h             Show help without reading inputs',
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
    throw new RfW065Error('unsupported-argument-value', `${flag} requires a path`);
  }
  return path.resolve(cwd, value);
}

export function parseRfW066VerifyArgs(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  const options = {
    repoRoot: defaultRepoRoot,
    outputRoot: null,
    verify: true,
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
      if (seen.has(argument)) throw new RfW065Error('duplicate-argument', argument);
      seen.add(argument);
      options.verify = true;
    } else if (argument === '--json') {
      if (seen.has(argument)) throw new RfW065Error('duplicate-argument', argument);
      seen.add(argument);
      options.json = true;
    } else if (argument === '--repo-root') {
      if (seen.has(argument)) throw new RfW065Error('duplicate-argument', argument);
      seen.add(argument);
      options.repoRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else if (argument === '--output-root') {
      if (seen.has(argument)) throw new RfW065Error('duplicate-argument', argument);
      seen.add(argument);
      options.outputRoot = valueAfter(argv, index, argument, cwd);
      index += 1;
    } else {
      throw new RfW065Error('unsupported-arguments', argument);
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
    throw new RfW065Error(
      'rf-w066-verification-failed',
      `${id}: ${detail ?? 'assertion failed'}`,
    );
  }
}

function sameSet(left, right) {
  return left.length === right.length
    && [...left].sort().every((value, index) => value === [...right].sort()[index]);
}

export function verifyRfW066Options(options = {}) {
  const repoRoot = path.resolve(options.repoRoot ?? defaultRepoRoot);
  const webRoot = path.join(repoRoot, 'gayax-web');
  const outputRoot = path.resolve(
    options.outputRoot
      ?? path.join(webRoot, 'imports', 'gayax-active-interior-scatter'),
  );
  const inspected = inspectRfW065OutputDirectory(outputRoot);
  const store = createActiveInteriorScatterAssetStore({
    repoRoot,
    webRoot,
    outputRoot,
  });
  const archive = store.getArchive();
  const manifestSummary = store.getManifestSummary();
  const manifestResponse = store.getManifestResponse();
  const checks = [];

  assertCheck(
    checks,
    'exact-output-set-22',
    inspected.relativePaths.length === RF_W065_EXPECTED_OUTPUT_FILES.length
      && sameSet(inspected.relativePaths, [...RF_W065_EXPECTED_OUTPUT_FILES]),
    inspected.relativePaths,
  );
  assertCheck(
    checks,
    'archive-schema-and-static-boundary',
    archive.schema === ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA
      && archive.status === ACTIVE_INTERIOR_SCATTER_STATUS
      && archive.workItem === RF_W065_WORK_ITEM
      && archive.staticOnly === true
      && archive.runtimeClaim === false,
    `${archive.schema}/${archive.status}`,
  );
  assertCheck(
    checks,
    'host-zone-set-199-299-399',
    sameSet([...ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS], ['199', '299', '399']),
    ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS,
  );
  assertCheck(
    checks,
    'record-count-64',
    archive.records.length === 64,
    archive.records.length,
  );
  assertCheck(
    checks,
    'source-zone-set-120-121-221-321',
    sameSet(
      [...new Set(archive.records.map((record) => record.sourceZoneId))].map(String),
      RF_W065_ACTIVE_INTERIOR_ZONE_IDS.map(String),
    ),
    archive.records.map((record) => record.sourceZoneId),
  );

  const zoneResult = {};
  const expectedPartition = {
    199: { count: 41, sources: [120, 121], models: 6 },
    299: { count: 13, sources: [221], models: 4 },
    399: { count: 10, sources: [321], models: 5 },
  };
  const zoneInstanceIds = [];
  for (const hostZoneId of ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS) {
    const layout = store.getHostZoneLayout(hostZoneId);
    if (!layout) {
      throw new RfW065Error(
        'host-zone-layout-missing',
        hostZoneId,
      );
    }
    zoneResult[hostZoneId] = {
      sourceZoneIds: layout.sourceZoneIds,
      recordCount: layout.summary.recordCount,
      modelCount: layout.summary.modelCount,
      outlierCount: layout.summary.sourceBoundsOutlierCount,
    };
    zoneInstanceIds.push(...layout.records.map((record) => record.instanceId));
  }
  const partitionPassed = ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS.every(
    (hostZoneId) => {
      const layout = store.getHostZoneLayout(hostZoneId);
      const expected = expectedPartition[hostZoneId];
      return layout.summary.recordCount === expected.count
        && layout.summary.modelCount === expected.models
        && sameSet(layout.sourceZoneIds, expected.sources);
    },
  );
  assertCheck(
    checks,
    'host-zone-record-partition-41-13-10',
    partitionPassed,
    JSON.stringify(zoneResult),
  );
  assertCheck(
    checks,
    'model-count-15',
    archive.models.length === 15
      && new Set(archive.models.map((model) => model.assetId)).size === 15,
    archive.models.length,
  );
  assertCheck(
    checks,
    'texture-file-count-26',
    archive.textures.length === 26
      && new Set(archive.textures.map((texture) => texture.fileName)).size === 26,
    archive.textures.length,
  );
  assertCheck(
    checks,
    'texture-slot-count-29',
    archive.textureBindings.length === 29
      && new Set(archive.textureBindings.map((row) => row.slotId)).size === 29,
    archive.textureBindings.length,
  );
  const baseBindings = archive.textureBindings.filter((row) => row.slot === 'base');
  const darkBindings = archive.textureBindings.filter((row) => row.slot === 'dark');
  assertCheck(
    checks,
    'base-and-dark-slot-semantics',
    baseBindings.length === 21
      && baseBindings.filter((row) => row.uvSet === 0).length === 20
      && baseBindings.filter((row) => row.uvSet === 1).length === 1
      && darkBindings.length === 8
      && darkBindings.every((row) => row.uvSet === 1),
    JSON.stringify({
      base: baseBindings.length,
      dark: darkBindings.length,
      darkUvSets: darkBindings.map((row) => row.uvSet),
    }),
  );
  assertCheck(
    checks,
    'unique-dds-and-png-count-26',
    new Set(archive.textureBindings.map((row) => row.ddsReference)).size === 26
      && new Set(archive.textureBindings.map((row) => row.pngFileName)).size === 26
      && archive.textures.filter((row) => row.createdByW065).length === 14
      && archive.textures.filter((row) => !row.createdByW065).length === 12,
    JSON.stringify({
      dds: new Set(archive.textureBindings.map((row) => row.ddsReference)).size,
      png: new Set(archive.textureBindings.map((row) => row.pngFileName)).size,
      created: archive.textures.filter((row) => row.createdByW065).length,
    }),
  );
  const outlier = archive.sourceBoundsOutliers[0];
  assertCheck(
    checks,
    'outlier-raw-bytes-preserved',
    archive.sourceBoundsOutliers.length === 1
      && outlier.instanceId === 'active-interior:z321:0'
      && outlier.hostZoneId === 399
      && outlier.rawHex
        === '0400000045000000f4fc96cf9487854f3303fec4000000006666a63ea6358f44'
      && outlier.raw.clientWorldX === -5066319872
      && outlier.raw.clientWorldY === 4480509952
      && outlier.raw.elevation === -2032.0999755859375
      && outlier.placementStatus.clipped === false
      && outlier.placementStatus.hidden === false
      && outlier.placementStatus.landingPointGenerated === false,
    JSON.stringify(outlier),
  );
  const modernSources = new Set(
    archive.records.flatMap((record) => (
      record.modernZoneId === null ? [] : [record.modernZoneId]
    )),
  );
  assertCheck(
    checks,
    'modern-composition-isolation',
    modernSources.size === 0
      && archive.records.every(
        (record) => record.modernLocal === null
          && record.modernScatterMember === false
          && record.classification === 'active-interior',
      ),
    JSON.stringify({ modernSources: [...modernSources] }),
  );
  assertCheck(
    checks,
    'runtime-residuals-seven-open',
    archive.runtimeBoundaries.openCount === 7
      && archive.runtimeBoundaries.closedCount === 0
      && archive.runtimeBoundaries.residuals.length === 7
      && archive.runtimeBoundaries.residuals.every((row) => row.status === 'open')
      && archive.boundaries.runtimePlacementApplied === false
      && archive.boundaries.residualClosedCount === 0,
    JSON.stringify(archive.runtimeBoundaries),
  );
  assertCheck(
    checks,
    'zone-query-matches-archive',
    zoneInstanceIds.length === archive.records.length
      && new Set(zoneInstanceIds).size === archive.records.length
      && sameSet(
        zoneInstanceIds,
        archive.records.map((record) => record.instanceId),
      ),
    JSON.stringify({
      zoneInstanceCount: zoneInstanceIds.length,
      unique: new Set(zoneInstanceIds).size,
    }),
  );

  const meshUrlChecks = archive.models.every((model) => (
    store.resolveAssetUrl(model.logicalPath)
      === `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/meshes/${model.assetId}.json`
  ));
  assertCheck(
    checks,
    'mesh-url-resolution-15',
    meshUrlChecks,
    archive.models.map((model) => store.resolveAssetUrl(model.logicalPath)),
  );
  const textureUrlChecks = archive.textures.every((texture) => (
    store.resolveAssetUrl(texture.logicalPath)
      === `${ACTIVE_INTERIOR_SCATTER_API_PREFIX}/textures/${texture.fileName}`
  ));
  assertCheck(
    checks,
    'texture-url-resolution-26',
    textureUrlChecks,
    archive.textures.map((texture) => store.resolveAssetUrl(texture.logicalPath)),
  );
  const meshPackages = archive.models.map(
    (model) => store.getMeshPackage(model.assetId),
  );
  assertCheck(
    checks,
    'mesh-package-readback-15',
    meshPackages.every((mesh, index) => (
      mesh
      && mesh.id === archive.models[index].assetId
      && mesh.assetId === archive.models[index].assetId
      && mesh.category === 'environment'
      && mesh.packageFormat === 'gayax-environment-mesh-v1'
    )),
    meshPackages.map((mesh) => mesh?.assetId ?? null),
  );
  const textureAssets = archive.textures.map(
    (texture) => store.getTexture(texture.fileName),
  );
  assertCheck(
    checks,
    'texture-png-readback-26',
    textureAssets.every((asset, index) => (
      asset
      && asset.bytes === archive.textures[index].bytes
      && asset.sha256 === archive.textures[index].sha256
      && fs.existsSync(asset.filePath)
      && sha256(fs.readFileSync(asset.filePath)) === asset.sha256
    )),
    textureAssets.map((asset) => asset?.fileName ?? null),
  );
  const parsedManifest = JSON.parse(manifestResponse.body.toString('utf8'));
  assertCheck(
    checks,
    'manifest-response-consistent',
    manifestResponse.bytes === manifestResponse.body.length
      && parsedManifest.schema === ACTIVE_INTERIOR_SCATTER_ASSET_SCHEMA
      && parsedManifest.status === ACTIVE_INTERIOR_SCATTER_STATUS
      && parsedManifest.models.length === 15
      && parsedManifest.textures.length === 26
      && parsedManifest.textureBindings.length === 29
      && parsedManifest.staticOnly === true
      && parsedManifest.runtimeClaim === false
      && manifestSummary.models.length === 15,
    JSON.stringify({ bytes: manifestResponse.bytes }),
  );
  assertCheck(
    checks,
    'invalid-query-fail-closed',
    store.getHostZoneLayout('499') === null
      && store.getHostZoneLayout('../199') === null
      && store.getMeshPackage('../special-ge-head') === null
      && store.getTexture('../ge_head_00.png') === null
      && store.resolveAssetUrl('imports/../secret') === null,
    'invalid query returned a value',
  );
  assertCheck(
    checks,
    'runtime-claim-false',
    archive.runtimeClaim === false
      && archive.boundaries.assetConsumptionOnly === true
      && archive.boundaries.runtimePlacementApplied === false
      && archive.boundaries.runtimeVisibilityProven === false
      && archive.boundaries.collisionRuntimeProven === false
      && archive.boundaries.finalRenderingProven === false
      && archive.boundaries.materialDrawStateParityProven === false
      && archive.boundaries.controllerPlaybackProven === false,
    JSON.stringify(archive.boundaries),
  );

  const manifestBuffer = fs.readFileSync(path.join(outputRoot, 'manifest.json'));
  const layoutBuffer = fs.readFileSync(path.join(outputRoot, 'layout.json'));
  const report = {
    schema: RF_W066_VERIFIER_SCHEMA,
    workItem: RF_W066_WORK_ITEM,
    issue: RF_W066_ISSUE,
    status: 'PASS-static-assets-validated-runtime-open',
    source: {
      outputRoot,
      outputFileCount: inspected.relativePaths.length,
      totalBytes: inspected.totalBytes,
      manifestSha256: sha256(manifestBuffer),
      layoutSha256: sha256(layoutBuffer),
      manifestResponseSha256: sha256(manifestResponse.body),
    },
    summary: {
      recordCount: archive.records.length,
      hostZoneCount: ACTIVE_INTERIOR_SCATTER_HOST_ZONE_IDS.length,
      modelCount: archive.models.length,
      textureFileCount: archive.textures.length,
      textureBindingCount: archive.textureBindings.length,
      uniqueDdsReferenceCount: new Set(
        archive.textureBindings.map((row) => row.ddsReference),
      ).size,
      baseTextureSlotCount: baseBindings.length,
      darkTextureSlotCount: darkBindings.length,
      createdModelCount: archive.models.filter((row) => row.createdByW065).length,
      createdTextureCount: archive.textures.filter((row) => row.createdByW065).length,
      generatedLandingPoints: 0,
      runtimeOpenResiduals: archive.runtimeBoundaries.openCount,
      runtimeClosedResiduals: archive.runtimeBoundaries.closedCount,
    },
    hostZones: zoneResult,
    assertions: checks,
    assertionCount: checks.length,
    passedCount: checks.filter((row) => row.status === 'PASS').length,
    runtimeBoundaries: archive.runtimeBoundaries,
    boundaries: archive.boundaries,
  };
  return {
    report,
    reportBuffer: Buffer.from(`${JSON.stringify(report, null, 2)}\n`, 'utf8'),
  };
}

export function formatRfW066VerifySummary(result) {
  const { report } = result;
  return [
    '[rf-w066] verified',
    `status=${report.status}`,
    `outputFiles=${report.source.outputFileCount}`,
    `records=${report.summary.recordCount}`,
    `hostZones=${report.summary.hostZoneCount}`,
    `models=${report.summary.modelCount}`,
    `textures=${report.summary.textureFileCount}`,
    `textureSlots=${report.summary.textureBindingCount}`,
    `uniqueDds=${report.summary.uniqueDdsReferenceCount}`,
    `createdModels=${report.summary.createdModelCount}`,
    `createdTextures=${report.summary.createdTextureCount}`,
    `runtimeOpenResiduals=${report.summary.runtimeOpenResiduals}`,
    `runtimeClosedResiduals=${report.summary.runtimeClosedResiduals}`,
    `assertions=${report.passedCount}/${report.assertionCount}`,
    `manifestSha256=${report.source.manifestSha256}`,
    `layoutSha256=${report.source.layoutSha256}`,
    `manifestResponseSha256=${report.source.manifestResponseSha256}`,
    '',
  ].join('\n');
}

export function runRfW066Verifier(
  argv = process.argv.slice(2),
  { cwd = process.cwd() } = {},
) {
  try {
    const options = parseRfW066VerifyArgs(argv, { cwd });
    if (options.help) {
      return {
        exitCode: 0,
        stdout: helpText(),
        stderr: '',
        result: null,
      };
    }
    const result = verifyRfW066Options(options);
    return {
      exitCode: 0,
      stdout: options.json
        ? result.reportBuffer.toString('utf8')
        : formatRfW066VerifySummary(result),
      stderr: '',
      result,
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error?.stack || error?.message || String(error)}\n`,
      result: null,
    };
  }
}

export function main(argv = process.argv.slice(2)) {
  const result = runRfW066Verifier(argv);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  process.exitCode = main();
}

export {
  RfW065Error,
  RfW065VerifyError,
};
