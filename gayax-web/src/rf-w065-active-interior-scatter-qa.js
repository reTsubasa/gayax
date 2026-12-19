import fs from 'node:fs';
import path from 'node:path';

import { parsePngHeader } from './client-map-format.js';
import {
  MODERN_ZONE_COMPOSITIONS,
} from './environment-layout.js';
import {
  RF_W065_ACTIVE_INTERIOR_ZONE_IDS,
  RF_W065_E181_RESIDUALS,
  RF_W065_EXISTING_ASSET_PINS,
  RF_W065_EXISTING_MODEL_IDS,
  RF_W065_EXPECTED_AROCK_DARK_TEXTURES,
  RF_W065_IMPORT_ROOT_LOGICAL,
  RF_W065_LAYOUT_SCHEMA,
  RF_W065_MANIFEST_SCHEMA,
  RF_W065_MISSING_MODEL_IDS,
  RF_W065_QA_SCHEMA,
  RF_W065_TARGET_MODELS,
  RF_W065_WORK_ITEM,
  RfW065Error,
  deepEqualJson,
  jsonBuffer,
  sha256,
  validateActiveInteriorMeshPackage,
  validateActiveInteriorScatterLayout,
  validateActiveInteriorScatterManifest,
} from './rf-w065-active-interior-scatter.js';

export const RF_W065_QA_STATUS = 'PASS-static-only';
export const RF_W065_QA_CHECK_IDS = Object.freeze([
  'output-shape',
  'layout-census',
  'independent-ownership',
  'outlier-verbatim',
  'existing-models-readonly',
  'missing-models-complete',
  'new-mesh-geometry',
  'static-culling',
  'texture-ledger',
  'secondary-uv',
  'arock-dark-slots',
  'modern-composition-isolation',
  'readonly-source-pins',
  'runtime-boundaries',
]);

export const RF_W065_REQUIRED_MODERN_COMPOSITIONS = Object.freeze({
  199: Object.freeze([100, 101, 102, 103, 104]),
  299: Object.freeze([200, 201, 202, 203, 204]),
  399: Object.freeze([300, 301, 302, 303, 304]),
  410: Object.freeze([410]),
  499: Object.freeze([400, 401, 402, 403, 404, 405, 406, 407, 408, 409]),
  599: Object.freeze([500, 501, 502, 503]),
});

export const RF_W065_READONLY_SOURCE_PINS = Object.freeze([
  Object.freeze({
    path: 'gayax-web/src/environment-layout.js',
    bytes: 82187,
    sha256: '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
  }),
  Object.freeze({
    path: 'gayax-web/src/environment-mesh.js',
    bytes: 36679,
    sha256: '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
  }),
  Object.freeze({
    path: 'gayax-web/src/nif-format.js',
    bytes: 72067,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
  }),
  Object.freeze({
    path: 'gayax-web/scripts/import-gayax-environment.js',
    bytes: 41217,
    sha256: '661d78a5be56779e5ddbc05fd49b90d13826b6b7ca6c9a8e73a6d86fd2659dfa',
  }),
  Object.freeze({
    path: 'gayax-web/scripts/grs.js',
    bytes: 5958,
    sha256: '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
  }),
]);

export const RF_W065_EXPECTED_MESH_PATHS = Object.freeze(
  RF_W065_MISSING_MODEL_IDS.map((id) => {
    const target = RF_W065_TARGET_MODELS.find((entry) => entry.id === id);
    return `meshes/${target.assetId}.json`;
  }),
);

export const RF_W065_EXPECTED_TEXTURE_PATHS = Object.freeze([
  'el_dg_obj01_00.png',
  'el_dg_obj01_01.png',
  'el_dg_obj02_00.png',
  'el_dg_obj02_01.png',
  'el_dg_obj04_00.png',
  'el_dg_obj04_01.png',
  'el_dg_obj05_00.png',
  'el_dg_obj05_01.png',
  'el_dg_obj06_00.png',
  'el_dg_obj06_01.png',
  'ge_arock_1_01.png',
  'ge_arock_2_01.png',
  'ge_arock_3_01.png',
  'ge_bearskin02_00.png',
].map((fileName) => `textures/${fileName}`));

export const RF_W065_EXPECTED_CONTENT_FILES = Object.freeze([
  'layout.json',
  ...RF_W065_EXPECTED_MESH_PATHS,
  ...RF_W065_EXPECTED_TEXTURE_PATHS,
].sort());

export const RF_W065_EXPECTED_OUTPUT_FILES = Object.freeze([
  ...RF_W065_EXPECTED_CONTENT_FILES,
  'manifest.json',
].sort());

export const RF_W065_EXPECTED_DIRECTORIES = Object.freeze([
  'meshes',
  'textures',
]);

export class RfW065VerifyError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'RfW065VerifyError';
    this.code = code;
  }
}

function requireVerify(condition, code, message) {
  if (!condition) throw new RfW065VerifyError(code, message);
}

function sourceRootOf(webRoot) {
  return path.resolve(webRoot, '..');
}

export function assertRfW065ReadonlySourcePins(webRoot) {
  const repoRoot = sourceRootOf(webRoot);
  const rows = [];
  for (const pin of RF_W065_READONLY_SOURCE_PINS) {
    const absolutePath = path.join(repoRoot, ...pin.path.split('/'));
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch {
      throw new RfW065VerifyError(
        'readonly-source-missing',
        pin.path,
      );
    }
    requireVerify(
      buffer.length === pin.bytes && sha256(buffer) === pin.sha256,
      'readonly-source-pin-mismatch',
      `${pin.path}: ${buffer.length}/${sha256(buffer)}`,
    );
    rows.push({
      path: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      matched: true,
    });
  }
  return rows;
}

export function assertRfW065ModernCompositionIsolation() {
  const actual = Object.fromEntries(
    Object.entries(MODERN_ZONE_COMPOSITIONS).map(([key, values]) => [
      key,
      [...values],
    ]),
  );
  const expected = Object.fromEntries(
    Object.entries(RF_W065_REQUIRED_MODERN_COMPOSITIONS).map(([key, values]) => [
      key,
      [...values],
    ]),
  );
  requireVerify(
    deepEqualJson(actual, expected),
    'modern-composition-mismatch',
    JSON.stringify(actual),
  );
  const activeZones = new Set(Object.values(actual).flat());
  requireVerify(
    RF_W065_ACTIVE_INTERIOR_ZONE_IDS.every((zoneId) => !activeZones.has(zoneId)),
    'active-interior-folded-into-modern-composition',
    JSON.stringify(RF_W065_ACTIVE_INTERIOR_ZONE_IDS),
  );
  return {
    modernZoneCompositions: expected,
    activeInteriorZones: [...RF_W065_ACTIVE_INTERIOR_ZONE_IDS],
    overlap: [],
  };
}

function assertRegularDirectory(directory, label) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    throw new RfW065VerifyError(
      'output-directory-missing',
      `${label}: ${error?.code ?? String(error)}`,
    );
  }
  requireVerify(!stat.isSymbolicLink(), 'output-symlink-forbidden', label);
  requireVerify(stat.isDirectory(), 'output-directory-required', label);
}

function inspectDirectoryTree(rootDirectory, allowedFiles, allowedDirectories) {
  assertRegularDirectory(rootDirectory, rootDirectory);
  const allowedFileSet = new Set(allowedFiles);
  const allowedDirectorySet = new Set(allowedDirectories);
  const actualFiles = [];
  const actualDirectories = [];
  const walk = (directory, relativePrefix) => {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
      const absolutePath = path.join(directory, entry.name);
      const relativePath = relativePrefix
        ? `${relativePrefix}/${entry.name}`
        : entry.name;
      const stat = fs.lstatSync(absolutePath);
      requireVerify(
        !stat.isSymbolicLink(),
        'output-symlink-forbidden',
        relativePath,
      );
      if (stat.isDirectory()) {
        requireVerify(
          allowedDirectorySet.has(relativePath),
          'output-shape-violation',
          `unexpected-directory:${relativePath}`,
        );
        actualDirectories.push(relativePath);
        walk(absolutePath, relativePath);
      } else if (stat.isFile()) {
        requireVerify(
          allowedFileSet.has(relativePath),
          'output-shape-violation',
          `unexpected-file:${relativePath}`,
        );
        actualFiles.push(relativePath);
      } else {
        throw new RfW065VerifyError(
          'output-shape-violation',
          `non-regular-entry:${relativePath}`,
        );
      }
    }
  };
  walk(rootDirectory, '');
  actualFiles.sort();
  actualDirectories.sort();
  const missingFiles = allowedFiles.filter(
    (relativePath) => !actualFiles.includes(relativePath),
  );
  const missingDirectories = allowedDirectories.filter(
    (relativePath) => !actualDirectories.includes(relativePath),
  );
  requireVerify(
    missingFiles.length === 0
      && missingDirectories.length === 0
      && deepEqualJson(actualFiles, allowedFiles),
    'readback-incomplete',
    JSON.stringify({ missingFiles, missingDirectories, actualFiles }),
  );
}

export function inspectRfW065OutputDirectory(outputRoot) {
  const resolvedOutputRoot = path.resolve(outputRoot);
  inspectDirectoryTree(
    resolvedOutputRoot,
    RF_W065_EXPECTED_OUTPUT_FILES,
    RF_W065_EXPECTED_DIRECTORIES,
  );
  const entries = new Map();
  for (const relativePath of RF_W065_EXPECTED_OUTPUT_FILES) {
    const buffer = fs.readFileSync(
      path.join(resolvedOutputRoot, ...relativePath.split('/')),
    );
    entries.set(relativePath, buffer);
    if (relativePath.endsWith('.json')) {
      let parsed;
      try {
        parsed = JSON.parse(buffer.toString('utf8'));
      } catch (error) {
        throw new RfW065VerifyError(
          'output-json-invalid',
          `${relativePath}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      requireVerify(
        buffer.equals(jsonBuffer(parsed)),
        'output-json-not-stable',
        relativePath,
      );
    }
  }
  return {
    root: resolvedOutputRoot,
    entries,
    relativePaths: [...RF_W065_EXPECTED_OUTPUT_FILES],
    totalBytes: [...entries.values()].reduce(
      (total, buffer) => total + buffer.length,
      0,
    ),
  };
}

function parseJsonEntry(entries, relativePath) {
  return JSON.parse(entries.get(relativePath).toString('utf8'));
}

function validateManifestFileLedger(entries, manifest) {
  requireVerify(
    manifest.layout?.path === 'layout.json'
      && manifest.layout.bytes === entries.get('layout.json').length
      && manifest.layout.sha256 === sha256(entries.get('layout.json')),
    'manifest-layout-ledger-mismatch',
    JSON.stringify(manifest.layout),
  );
  const expectedContent = [...RF_W065_EXPECTED_CONTENT_FILES];
  requireVerify(
    Array.isArray(manifest.files)
      && manifest.files.length === expectedContent.length
      && manifest.fileCount === RF_W065_EXPECTED_OUTPUT_FILES.length
      && manifest.selfExcluded === true
      && manifest.manifestSelfHashIncluded === false,
    'manifest-file-census-mismatch',
    JSON.stringify({
      rows: manifest.files?.length,
      fileCount: manifest.fileCount,
    }),
  );
  const seen = new Set();
  for (const row of manifest.files) {
    requireVerify(
      typeof row.path === 'string'
        && (row.kind === 'layout'
          || row.kind === 'mesh'
          || row.kind === 'texture')
        && !seen.has(row.path)
        && expectedContent.includes(row.path),
      'manifest-file-row-invalid',
      JSON.stringify(row),
    );
    seen.add(row.path);
    const buffer = entries.get(row.path);
    requireVerify(
      buffer !== undefined
        && buffer.length === row.bytes
        && sha256(buffer) === row.sha256,
      'output-content-mismatch',
      row.path,
    );
  }
  requireVerify(
    deepEqualJson([...seen].sort(), expectedContent),
    'manifest-file-set-mismatch',
    JSON.stringify([...seen].sort()),
  );
}

function assertExistingPinsReadback(repoRoot) {
  const rows = [];
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const absolutePath = path.join(repoRoot, ...pin.path.split('/'));
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch {
      throw new RfW065VerifyError(
        'existing-asset-missing',
        pin.path,
      );
    }
    requireVerify(
      buffer.length === pin.bytes && sha256(buffer) === pin.sha256,
      'existing-asset-pin-mismatch',
      `${pin.path}: ${buffer.length}/${sha256(buffer)}`,
    );
    rows.push({
      path: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      readonly: true,
    });
  }
  return rows;
}

function validateTextureFiles(entries, manifest, outputRoot) {
  const newTextureNames = RF_W065_EXPECTED_TEXTURE_PATHS.map(
    (relativePath) => relativePath.slice('textures/'.length),
  );
  requireVerify(
    manifest.textureFiles.length === newTextureNames.length
      && deepEqualJson(
        manifest.textureFiles.map((row) => row.fileName).sort(),
        [...newTextureNames].sort(),
      ),
    'texture-file-census-mismatch',
    JSON.stringify(manifest.textureFiles.map((row) => row.fileName)),
  );
  const rows = [];
  for (const row of manifest.textureFiles) {
    const relativePath = `textures/${row.fileName}`;
    const buffer = entries.get(relativePath);
    requireVerify(
      buffer !== undefined
        && row.path === `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`
        && row.bytes === buffer.length
        && row.sha256 === sha256(buffer),
      'new-texture-ledger-mismatch',
      row.fileName,
    );
    let header;
    try {
      header = parsePngHeader(buffer);
    } catch {
      throw new RfW065VerifyError(
        'new-texture-png-invalid',
        row.fileName,
      );
    }
    requireVerify(
      header.width === row.width
        && header.height === row.height
        && row.sourceDdsDecodedBytes > 0
        && /^[0-9a-f]{64}$/u.test(row.sourceDdsDecodedSha256),
      'new-texture-header-mismatch',
      row.fileName,
    );
    rows.push({
      fileName: row.fileName,
      path: relativePath,
      width: row.width,
      height: row.height,
      bytes: row.bytes,
      sha256: row.sha256,
      ddsSha256: row.sourceDdsDecodedSha256,
    });
  }
  requireVerify(
    fs.realpathSync(outputRoot).length > 0,
    'output-realpath-invalid',
    outputRoot,
  );
  return rows;
}

function validateTextureBindings({
  manifest,
  repoRoot,
  entries,
  meshesByPath,
}) {
  const bindings = manifest.textureBindings;
  requireVerify(
    Array.isArray(bindings) && bindings.length === 29,
    'texture-binding-census-mismatch',
    String(bindings?.length),
  );
  const base = bindings.filter((row) => row.slot === 'base');
  const dark = bindings.filter((row) => row.slot === 'dark');
  const createdBase = base.filter(
    (row) => row.targetModelStatus === 'created-by-rf-w065',
  );
  requireVerify(
    base.length === 21
      && dark.length === 8
      && base.filter((row) => row.uvSet === 0).length === 20
      && base.filter((row) => row.uvSet === 1).length === 1
      && base.find((row) => row.uvSet === 1)?.slotId === '33:7:base'
      && createdBase.length === 6
      && createdBase.every((row) => row.uvSet === 0)
      && dark.every((row) => row.uvSet === 1)
      && new Set(bindings.map((row) => row.ddsReference)).size === 26
      && new Set(bindings.map((row) => row.pngFileName)).size === 26,
    'texture-slot-contract-mismatch',
    JSON.stringify({
      base: base.length,
      dark: dark.length,
      dds: new Set(bindings.map((row) => row.ddsReference)).size,
      png: new Set(bindings.map((row) => row.pngFileName)).size,
    }),
  );
  const created = bindings.filter(
    (row) => row.bindingStatus === 'w065-static-texture-slot-export-created',
  );
  const reused = bindings.filter(
    (row) => row.bindingStatus
      === 'existing-modern-texture-export-reused-readonly',
  );
  requireVerify(
    created.length === 14 && reused.length === 15,
    'texture-binding-status-census-mismatch',
    JSON.stringify({ created: created.length, reused: reused.length }),
  );
  for (const row of bindings) {
    const meshPin = RF_W065_EXISTING_ASSET_PINS.find(
      (pin) => pin.path === `gayax-web/${row.meshPath}`,
    );
    const pngPin = RF_W065_EXISTING_ASSET_PINS.find(
      (pin) => pin.path === `gayax-web/${row.pngPath}`,
    );
    if (row.targetModelStatus === 'existing-modern-model-reused-readonly') {
      requireVerify(
        Boolean(meshPin)
          && row.meshSha256 === meshPin.sha256
          && (row.slot === 'dark'
            || (Boolean(pngPin)
              && row.pngBytes === pngPin.bytes
              && row.pngSha256 === pngPin.sha256)),
        'existing-binding-pin-mismatch',
        row.slotId,
      );
    } else {
      const expectedMeshPath =
        `${RF_W065_IMPORT_ROOT_LOGICAL}/meshes/${row.assetId}.json`;
      const mesh = meshesByPath.get(row.meshPath);
      requireVerify(
        row.targetModelStatus === 'created-by-rf-w065'
          && row.meshPath === expectedMeshPath
          && Boolean(mesh)
          && row.meshSha256 === sha256(entries.get(`meshes/${row.assetId}.json`)),
        'created-mesh-binding-mismatch',
        row.slotId,
      );
    }
    if (row.bindingStatus === 'w065-static-texture-slot-export-created') {
      const relativePath = row.pngPath.slice(
        `${RF_W065_IMPORT_ROOT_LOGICAL}/`.length,
      );
      const buffer = entries.get(relativePath);
      requireVerify(
        buffer !== undefined
          && row.pngBytes === buffer.length
          && row.pngSha256 === sha256(buffer),
        'created-texture-binding-mismatch',
        row.slotId,
      );
    }
    requireVerify(
      Array.isArray(row.sourceZoneIds)
        && row.sourceZoneIds.length > 0
        && row.sourceZoneIds.every((zoneId) => (
          RF_W065_ACTIVE_INTERIOR_ZONE_IDS.includes(zoneId)
        ))
        && row.runtimeBlendClaimed === false,
      'binding-ownership-or-runtime-claim-mismatch',
      row.slotId,
    );
  }
  const arock = dark.filter(
    (row) => row.targetModelStatus === 'existing-modern-model-reused-readonly',
  );
  requireVerify(
    deepEqualJson(
      arock.map((row) => row.pngFileName).sort(),
      [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES],
    )
      && dark.filter((row) => row.targetModelStatus === 'created-by-rf-w065')
        .length === 5,
    'arock-dark-slot-contract-mismatch',
    JSON.stringify(arock.map((row) => row.pngFileName)),
  );
  return {
    total: bindings.length,
    baseSlots: base.length,
    darkSlots: dark.length,
    uniqueDdsReferences: new Set(bindings.map((row) => row.ddsReference)).size,
    uniquePngFiles: new Set(bindings.map((row) => row.pngFileName)).size,
    createdSlots: created.length,
    reusedReadonlySlots: reused.length,
    newModelDarkSlots: 5,
    existingModelDarkSlots: 3,
    arockDarkSlots: 3,
    arockDarkPngFiles: arock.map((row) => row.pngFileName).sort(),
  };
}

function validateLayoutDeep(layout) {
  validateActiveInteriorScatterLayout(layout);
  const expectedZoneCounts = {
    120: 17,
    121: 24,
    221: 13,
    321: 10,
  };
  for (const [zoneId, expected] of Object.entries(expectedZoneCounts)) {
    const rows = layout.records.filter(
      (record) => record.sourceZoneId === Number(zoneId),
    );
    requireVerify(
      rows.length === expected
        && rows.every((record) => record.type === 4),
      'layout-zone-record-census-mismatch',
      `${zoneId}: ${rows.length}`,
    );
  }
  const missingRows = layout.records.filter((record) => (
    RF_W065_MISSING_MODEL_IDS.includes(record.id)
  ));
  requireVerify(
    missingRows.length === 14
      && missingRows.every((record) => record.webAssetIdBeforeW065 === null)
      && layout.records.filter((record) => !missingRows.includes(record))
        .length === 50,
    'layout-backfill-census-mismatch',
    JSON.stringify({
      missing: missingRows.length,
      reused: layout.records.length - missingRows.length,
    }),
  );
  return {
    records: layout.records.length,
    zones: layout.zoneCensus.length,
    targets: layout.targets.length,
    existingModelsReused: RF_W065_EXISTING_MODEL_IDS.length,
    missingModelsCreated: RF_W065_MISSING_MODEL_IDS.length,
    rowsBackfilled: missingRows.length,
    outlier:
      layout.sourceBoundsOutliers[0]?.raw
        ? { ...layout.sourceBoundsOutliers[0].raw }
        : null,
  };
}

function meshSummaryFromOutputs(meshes) {
  let sourceShapes = 0;
  let outputShapes = 0;
  let skippedVisibilityShapes = 0;
  let vertices = 0;
  let triangles = 0;
  let baseSlots = 0;
  let darkSlots = 0;
  let secondaryUvSets = 0;
  for (const mesh of meshes) {
    sourceShapes += mesh.summary.sourceShapes;
    outputShapes += mesh.summary.outputShapes;
    skippedVisibilityShapes += mesh.summary.skippedVisibilityShapes;
    vertices += mesh.summary.vertexCount;
    triangles += mesh.summary.triangleCount;
    baseSlots += mesh.summary.baseTextureCount;
    darkSlots += mesh.summary.darkTextureCount;
    secondaryUvSets += mesh.summary.secondaryUvSetCount;
  }
  return {
    meshes: meshes.length,
    sourceShapes,
    outputShapes,
    skippedVisibilityShapes,
    vertices,
    triangles,
    baseSlots,
    darkSlots,
    secondaryUvSets,
  };
}

function validateOutputMeshes(entries, manifest, layout) {
  const meshes = [];
  for (const relativePath of RF_W065_EXPECTED_MESH_PATHS) {
    const mesh = parseJsonEntry(entries, relativePath);
    validateActiveInteriorMeshPackage(mesh);
    const target = RF_W065_TARGET_MODELS.find(
      (entry) => entry.assetId === mesh.assetId,
    );
    const layoutTarget = layout.targets.find(
      (entry) => entry.id === target.id,
    );
    requireVerify(
      Boolean(target)
        && target.webExportPresentBeforeW065 === false
        && mesh.id === target.assetId
        && mesh.summary.vertexCount === target.outputVertexCount
        && mesh.summary.triangleCount === target.outputTriangleCount
        && deepEqualJson(
          mesh.activeInteriorScatter.sourceZoneIds,
          layoutTarget.sourceZoneIds,
        ),
      'created-mesh-layout-join-mismatch',
      mesh.id,
    );
    meshes.push(mesh);
  }
  const aggregate = meshSummaryFromOutputs(meshes);
  requireVerify(
    deepEqualJson(aggregate, {
      meshes: 6,
      sourceShapes: 6,
      outputShapes: 6,
      skippedVisibilityShapes: 0,
      vertices: 709,
      triangles: 947,
      baseSlots: 6,
      darkSlots: 5,
      secondaryUvSets: 5,
    }),
    'created-mesh-aggregate-mismatch',
    JSON.stringify(aggregate),
  );
  requireVerify(
    manifest.createdMeshFiles.length === 6
      && manifest.createdMeshFiles.every((entry) => (
        entry.status === 'created-by-rf-w065'
        && entry.sourceShapes === 1
        && entry.visibleShapes === 1
        && entry.staticCulledShapes === 0
        && entry.meshSha256
          === sha256(entries.get(`meshes/${entry.assetId}.json`))
      )),
    'created-mesh-manifest-mismatch',
    JSON.stringify(manifest.createdMeshFiles),
  );
  return meshes;
}

function buildChecks({
  inspected,
  layout,
  manifest,
  layoutSummary,
  meshAggregate,
  textureSummary,
  readonlySourceRows,
  readonlyExistingRows,
  modernComposition,
}) {
  const culling = manifest.staticCulling;
  const flagsDistribution = { 132: 16, 133: 339, 148: 4, 180: 1 };
  const rawPropagate2 = culling.targets
    .flatMap((target) => target.shapes)
    .filter((shape) => shape.rawPropagate === 2).length;
  const effectivePropagate4 = culling.targets
    .flatMap((target) => target.shapes)
    .filter((shape) => shape.effectivePropagate === 4).length;
  return [
    {
      id: 'output-shape',
      passed:
        inspected.entries.size === 22
        && inspected.entries.has('manifest.json')
        && layoutSummary.records === 64,
      evidence: {
        files: inspected.entries.size,
        totalBytes: inspected.totalBytes,
      },
    },
    {
      id: 'layout-census',
      passed:
        layoutSummary.zones === 4
        && layoutSummary.records === 64
        && layoutSummary.targets === 15,
      evidence: layoutSummary,
    },
    {
      id: 'independent-ownership',
      passed:
        layout.independence?.rowsFoldedIntoModernScatter === 0
        && layout.independence?.modernLocalCoordinatesComputed === 0
        && layout.independence?.generatedLandingPoints === 0
        && layout.records.every((record) => (
          record.modernZoneId === null
          && record.modernScatterMember === false
          && record.modernLocal === null
          && record.placementStatus.landingPointGenerated === false
        )),
      evidence: {
        modernScatterMemberCount: layout.summary.modernScatterMemberCount,
        modernLocalComputedCount: layout.summary.modernLocalComputedCount,
        generatedLandingPointCount:
          layout.summary.generatedLandingPointCount,
      },
    },
    {
      id: 'outlier-verbatim',
      passed:
        layoutSummary.outlier?.clientWorldY === 4480509952
        && layoutSummary.outlier?.clientWorldX === -5066319872
        && layoutSummary.outlier?.elevation === -2032.0999755859375
        && layoutSummary.outlier?.transformA === 0
        && layoutSummary.outlier?.transformB === 0.32499998807907104
        && layoutSummary.outlier?.boundExtent === 1145.676513671875
        && manifest.outlierHandling?.preservedInLayout === true
        && manifest.outlierHandling?.clipped === false
        && manifest.outlierHandling?.relocated === false
        && manifest.outlierHandling?.hidden === false,
      evidence: layoutSummary.outlier,
    },
    {
      id: 'existing-models-readonly',
      passed:
        manifest.models.filter(
          (row) => row.status === 'existing-model-reused-readonly',
        ).length === 9
        && readonlyExistingRows.length === RF_W065_EXISTING_ASSET_PINS.length,
      evidence: {
        models: 9,
        pinnedExistingAssets: readonlyExistingRows.length,
        readonlySourcePins: readonlySourceRows.length,
      },
    },
    {
      id: 'missing-models-complete',
      passed:
        layoutSummary.missingModelsCreated === 6
        && layoutSummary.rowsBackfilled === 14
        && layout.targets.every(
          (target) => target.webExportStatusAfterW065 === 'present',
        ),
      evidence: {
        models: layoutSummary.missingModelsCreated,
        rows: layoutSummary.rowsBackfilled,
      },
    },
    {
      id: 'new-mesh-geometry',
      passed: deepEqualJson(meshAggregate, {
        meshes: 6,
        sourceShapes: 6,
        outputShapes: 6,
        skippedVisibilityShapes: 0,
        vertices: 709,
        triangles: 947,
        baseSlots: 6,
        darkSlots: 5,
        secondaryUvSets: 5,
      }),
      evidence: meshAggregate,
    },
    {
      id: 'static-culling',
      passed:
        culling.sourceShapes === 360
        && culling.visibleShapes === 21
        && culling.staticCulledShapes === 339
        && deepEqualJson(culling.flagsDistribution, flagsDistribution)
        && rawPropagate2 === 360
        && effectivePropagate4 === 14
        && manifest.staticVisibilityPolicy?.originalNiAVObjectFlagsRetained
          === true,
      evidence: {
        sourceShapes: culling.sourceShapes,
        visibleShapes: culling.visibleShapes,
        staticCulledShapes: culling.staticCulledShapes,
        flagsDistribution: culling.flagsDistribution,
        rawPropagate2,
        effectivePropagate4,
      },
    },
    {
      id: 'texture-ledger',
      passed:
        textureSummary.total === 29
        && textureSummary.baseSlots === 21
        && textureSummary.darkSlots === 8
        && textureSummary.uniqueDdsReferences === 26
        && textureSummary.uniquePngFiles === 26
        && manifest.textureFiles.length === 14
        && manifest.summary.existingTextureFiles === 12
        && manifest.summary.newTextureFiles === 14,
      evidence: {
        ...textureSummary,
        newPngFiles: manifest.textureFiles.length,
        existingPngFiles: manifest.summary.existingTextureFiles,
      },
    },
    {
      id: 'secondary-uv',
      passed:
        meshAggregate.secondaryUvSets === 5
        && textureSummary.darkSlots === 8,
      evidence: {
        serializedSecondaryUvSets: meshAggregate.secondaryUvSets,
        serializedDarkSlots: textureSummary.darkSlots,
      },
    },
    {
      id: 'arock-dark-slots',
      passed:
        textureSummary.arockDarkPngFiles.length === 3
        && deepEqualJson(
          textureSummary.arockDarkPngFiles,
          [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES].sort(),
        ),
      evidence: {
        pngFiles: textureSummary.arockDarkPngFiles,
      },
    },
    {
      id: 'modern-composition-isolation',
      passed:
        modernComposition.overlap.length === 0
        && manifest.independence?.modernCompositionModified === false
        && manifest.independence?.activeZonesInModernComposition === false,
      evidence: modernComposition,
    },
    {
      id: 'readonly-source-pins',
      passed: readonlySourceRows.every((row) => row.matched === true),
      evidence: readonlySourceRows,
    },
    {
      id: 'runtime-boundaries',
      passed:
        manifest.runtimeBoundaries?.runtimeClaim === false
        && manifest.runtimeBoundaries?.openCount === 7
        && manifest.runtimeBoundaries?.closedCount === 0
        && manifest.runtimeBoundaries?.residuals?.length === 7
        && manifest.runtimeBoundaries.residuals
          .every((row) => row.status === 'open')
        && manifest.outlierHandling?.preservedInRuntimeCoordinates === false,
      evidence: {
        residualIds: manifest.runtimeBoundaries.residuals.map((row) => row.id),
        openCount: manifest.runtimeBoundaries.openCount,
        closedCount: manifest.runtimeBoundaries.closedCount,
      },
    },
  ];
}

export function validateRfW065QaReport(report) {
  const failures = [];
  if (!report || typeof report !== 'object') {
    return { valid: false, failures: ['report-not-object'] };
  }
  if (
    report.schema !== RF_W065_QA_SCHEMA
    || report.workItem !== RF_W065_WORK_ITEM
    || report.evidenceId !== 'E181'
    || report.issue !== 184
  ) {
    failures.push('qa-identity-mismatch');
  }
  if (
    report.status !== RF_W065_QA_STATUS
    || report.staticOnly !== true
    || report.runtimeClaim !== false
    || report.productChangesApplied !== false
    || report.runtimeBoundaries?.runtimeClaim !== false
  ) {
    failures.push('qa-runtime-or-product-claim-invalid');
  }
  if (
    !Array.isArray(report.checks)
    || report.checks.length !== RF_W065_QA_CHECK_IDS.length
    || !deepEqualJson(
      report.checks.map((row) => row.id),
      [...RF_W065_QA_CHECK_IDS],
    )
    || report.checks.some((row) => row.passed !== true)
  ) {
    failures.push('qa-check-set-invalid');
  }
  if (
    report.summary?.outputFiles !== 22
    || report.summary?.activeInteriorZones !== 4
    || report.summary?.targetType4Rows !== 64
    || report.summary?.targetModels !== 15
    || report.summary?.newModels !== 6
    || report.summary?.newRows !== 14
    || report.summary?.newVertices !== 709
    || report.summary?.newTriangles !== 947
    || report.summary?.sourceShapes !== 360
    || report.summary?.visibleShapes !== 21
    || report.summary?.staticCulledShapes !== 339
    || report.summary?.serializedTextureSlots !== 29
    || report.summary?.uniqueDdsReferences !== 26
    || report.summary?.newTextureFiles !== 14
    || report.summary?.existingTextureFiles !== 12
    || report.summary?.secondaryUvSets !== 5
    || report.summary?.arockDarkSlots !== 3
  ) {
    failures.push('qa-summary-mismatch');
  }
  const runtime = report.runtimeBoundaries;
  if (
    runtime?.openCount !== RF_W065_E181_RESIDUALS.length
    || runtime?.closedCount !== 0
    || runtime?.residuals?.length !== RF_W065_E181_RESIDUALS.length
    || !deepEqualJson(
      runtime?.residuals?.map((row) => [row.id, row.status]),
      RF_W065_E181_RESIDUALS.map((row) => [row.id, 'open']),
    )
    || runtime?.finalRenderingProven !== false
    || runtime?.materialDrawStateParityProven !== false
    || runtime?.alphaAdditiveRuntimeProven !== false
    || runtime?.perFrameBit0LifecycleProven !== false
    || runtime?.collisionRuntimeProven !== false
  ) {
    failures.push('qa-runtime-closure-forbidden');
  }
  if (
    report.outlierHandling?.preservedInLayout !== true
    || report.outlierHandling?.clipped !== false
    || report.outlierHandling?.relocated !== false
    || report.outlierHandling?.hidden !== false
    || report.outlierHandling?.generatedLandingPoint !== false
  ) {
    failures.push('qa-outlier-policy-mismatch');
  }
  return {
    valid: failures.length === 0,
    failures,
  };
}

export function buildRfW065QaReport({
  inspected,
  layout,
  manifest,
  meshes,
  textureBindings,
  readonlySourceRows,
  readonlyExistingRows,
  modernComposition,
  canonicalRebuildMatched = null,
}) {
  validateActiveInteriorScatterLayout(layout);
  validateActiveInteriorScatterManifest(manifest);
  const layoutSummary = validateLayoutDeep(layout);
  const meshAggregate = meshSummaryFromOutputs(meshes);
  const textureSummary = {
    ...textureBindings,
    textureFiles: manifest.textureFiles.map((row) => row.fileName).sort(),
    existingFiles: manifest.summary.existingTextureFiles,
    newFiles: manifest.textureFiles.length,
  };
  const checks = buildChecks({
    inspected,
    layout,
    manifest,
    layoutSummary,
    meshAggregate,
    textureSummary,
    readonlySourceRows,
    readonlyExistingRows,
    modernComposition,
  });
  if (canonicalRebuildMatched !== null) {
    requireVerify(
      canonicalRebuildMatched === true,
      'canonical-export-mismatch',
      String(canonicalRebuildMatched),
    );
  }
  const report = {
    schema: RF_W065_QA_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W065_WORK_ITEM,
    evidenceId: 'E181',
    issue: 184,
    status: RF_W065_QA_STATUS,
    staticOnly: true,
    runtimeClaim: false,
    productChangesApplied: false,
    output: {
      logicalRoot: 'gayax-web/imports/gayax-active-interior-scatter',
      fileCount: inspected.entries.size,
      contentFileCount: manifest.files.length,
      totalBytes: inspected.totalBytes,
      canonicalRebuildMatched,
    },
    summary: {
      outputFiles: inspected.entries.size,
      activeInteriorZones: layout.zoneCensus.length,
      targetType4Rows: layout.records.length,
      targetModels: layout.targets.length,
      existingModelsReused: RF_W065_EXISTING_MODEL_IDS.length,
      existingRowsReused:
        layout.records.length - layout.summary.missingBeforeW065RowCount,
      newModels: RF_W065_MISSING_MODEL_IDS.length,
      newRows: layout.summary.missingBeforeW065RowCount,
      newVertices: meshAggregate.vertices,
      newTriangles: meshAggregate.triangles,
      sourceShapes: manifest.staticCulling.sourceShapes,
      visibleShapes: manifest.staticCulling.visibleShapes,
      staticCulledShapes: manifest.staticCulling.staticCulledShapes,
      serializedTextureSlots: textureBindings.total,
      baseTextureSlots: textureBindings.baseSlots,
      darkTextureSlots: textureBindings.darkSlots,
      uniqueDdsReferences: textureBindings.uniqueDdsReferences,
      newTextureFiles: manifest.textureFiles.length,
      existingTextureFiles: manifest.summary.existingTextureFiles,
      secondaryUvSets: meshAggregate.secondaryUvSets,
      arockDarkSlots: textureBindings.arockDarkSlots,
    },
    layout: layoutSummary,
    meshes: meshAggregate,
    textures: textureSummary,
    readonlyBoundary: {
      modifiedProductPaths: [],
      readonlySourcePins: readonlySourceRows,
      pinnedExistingAssets: readonlyExistingRows,
      modernZoneCompositions: modernComposition.modernZoneCompositions,
      activeInteriorZonesInModernComposition: false,
    },
    outlierHandling: { ...manifest.outlierHandling },
    runtimeBoundaries: {
      runtimeClaim: false,
      originalRuntimePlacementProven: false,
      splitResolverClosureProven: false,
      finalRenderingProven: false,
      materialDrawStateParityProven: false,
      alphaAdditiveRuntimeProven: false,
      controllerPlaybackProven: false,
      languageStackSemanticsProven: false,
      perFrameBit0LifecycleProven: false,
      collisionRuntimeProven: false,
      openCount: RF_W065_E181_RESIDUALS.length,
      closedCount: 0,
      residuals: RF_W065_E181_RESIDUALS.map((row) => ({ ...row })),
    },
    checks,
  };
  const validation = validateRfW065QaReport(report);
  requireVerify(
    validation.valid,
    'qa-report-invariant-failed',
    JSON.stringify({
      failures: validation.failures,
      checkIds: checks.map((row) => row.id),
      failedChecks: checks.filter((row) => row.passed !== true),
      summary: report.summary,
    }),
  );
  return report;
}

export function verifyRfW065OutputDirectory({
  repoRoot,
  outputRoot,
  canonicalExport = null,
}) {
  const resolvedRepoRoot = path.resolve(repoRoot);
  const inspected = inspectRfW065OutputDirectory(outputRoot);
  const layout = parseJsonEntry(inspected.entries, 'layout.json');
  const manifest = parseJsonEntry(inspected.entries, 'manifest.json');
  requireVerify(
    layout.schema === RF_W065_LAYOUT_SCHEMA
      && manifest.schema === RF_W065_MANIFEST_SCHEMA,
    'schema-mismatch',
    `${layout.schema}/${manifest.schema}`,
  );
  validateActiveInteriorScatterLayout(layout);
  validateActiveInteriorScatterManifest(manifest);
  validateManifestFileLedger(inspected.entries, manifest);
  const meshes = validateOutputMeshes(inspected.entries, manifest, layout);
  const meshesByPath = new Map(
    meshes.map((mesh) => [
      `${RF_W065_IMPORT_ROOT_LOGICAL}/meshes/${mesh.assetId}.json`,
      mesh,
    ]),
  );
  validateTextureFiles(inspected.entries, manifest, inspected.root);
  const textureBindings = validateTextureBindings({
    manifest,
    repoRoot: resolvedRepoRoot,
    entries: inspected.entries,
    meshesByPath,
  });
  const readonlySourceRows = assertRfW065ReadonlySourcePins(
    path.join(resolvedRepoRoot, 'gayax-web'),
  );
  const readonlyExistingRows = assertExistingPinsReadback(resolvedRepoRoot);
  const modernComposition = assertRfW065ModernCompositionIsolation();
  let canonicalRebuildMatched = null;
  if (canonicalExport !== null) {
    requireVerify(
      canonicalExport?.files instanceof Map
        && canonicalExport.files.size === RF_W065_EXPECTED_OUTPUT_FILES.length,
      'canonical-export-shape-mismatch',
      String(canonicalExport?.files?.size),
    );
    const expectedPaths = RF_W065_EXPECTED_OUTPUT_FILES.map(
      (relativePath) => `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`,
    ).sort();
    const canonicalPaths = [...canonicalExport.files.keys()].sort();
    requireVerify(
      deepEqualJson(canonicalPaths, expectedPaths),
      'canonical-export-file-set-mismatch',
      JSON.stringify(canonicalPaths),
    );
    for (const relativePath of RF_W065_EXPECTED_OUTPUT_FILES) {
      const expectedBuffer = canonicalExport.files.get(
        `${RF_W065_IMPORT_ROOT_LOGICAL}/${relativePath}`,
      );
      requireVerify(
        expectedBuffer.equals(inspected.entries.get(relativePath)),
        'canonical-export-mismatch',
        relativePath,
      );
    }
    canonicalRebuildMatched = true;
  }
  const report = buildRfW065QaReport({
    inspected,
    layout,
    manifest,
    meshes,
    textureBindings,
    readonlySourceRows,
    readonlyExistingRows,
    modernComposition,
    canonicalRebuildMatched,
  });
  return {
    report,
    layout,
    manifest,
    meshes,
    inspected,
  };
}

export default {
  RF_W065_QA_STATUS,
  RF_W065_QA_CHECK_IDS,
  RF_W065_REQUIRED_MODERN_COMPOSITIONS,
  RF_W065_READONLY_SOURCE_PINS,
  RF_W065_EXPECTED_CONTENT_FILES,
  RF_W065_EXPECTED_OUTPUT_FILES,
  assertRfW065ReadonlySourcePins,
  assertRfW065ModernCompositionIsolation,
  inspectRfW065OutputDirectory,
  validateRfW065QaReport,
  buildRfW065QaReport,
  verifyRfW065OutputDirectory,
};
