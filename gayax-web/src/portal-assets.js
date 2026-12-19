import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { parsePngHeader } from './client-map-format.js';
import {
  RF_W064_DIRECT_GATE_PINS,
  RF_W064_EXPECTED_GATE_MODEL_COUNTS,
  RF_W064_PORTAL1_ARTIFACT_PINS,
  RF_W064_PORTAL1_MODEL_ID,
  RF_W064_PORTAL1_MODEL_ROUTE,
  RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  RF_W064_PORTAL1_SOURCE_PINS,
  RF_W064_PORTAL1_TEXTURE_NAME,
  RF_W064_PORTAL1_TEXTURE_ROUTE,
  RF_W064_RUNTIME_BOUNDARIES,
  assertPortal1MetadataOnlyPackage,
} from '../public/rf-w064-portal1-direct-gate-contract.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const PORTAL_ASSET_MODEL_IDS = Object.freeze([
  'es_portal',
  'ge_portal',
  RF_W064_PORTAL1_MODEL_ID,
]);
export const PORTAL_ASSET_TEXTURE_NAMES = Object.freeze([
  'es_portal_00.png',
  'es_portal_01.png',
  'ge_portal_00.png',
  'ge_portal_01.png',
  RF_W064_PORTAL1_TEXTURE_NAME,
]);

const MODEL_ID_SET = new Set(PORTAL_ASSET_MODEL_IDS);
const TEXTURE_NAME_SET = new Set(PORTAL_ASSET_TEXTURE_NAMES);
const PORTAL_ASSET_TEXTURE_IDS = Object.freeze(
  PORTAL_ASSET_TEXTURE_NAMES.map((fileName) => fileName.replace(/\.png$/, '')),
);
const EXPECTED_MODEL_SOURCES = Object.freeze({
  es_portal: '/es_portal.NIF',
  ge_portal: '/ge_portal.NIF',
  portal_1: '/portal_1.NIF',
});
const SHA256_PATTERN = /^[a-f0-9]{64}$/;

export class PortalAssetIntegrityError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'PortalAssetIntegrityError';
    this.code = code;
    this.details = details;
  }
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function integrityError(code, message, details = null) {
  return new PortalAssetIntegrityError(code, message, details);
}

function resolvedArchivePaths(options = {}) {
  const root = path.resolve(options.projectRoot ?? projectRoot);
  const archiveRoot = path.resolve(
    options.archiveRoot
      ?? path.join(root, 'imports', 'gayax-portal-assets'),
  );
  return {
    root,
    archiveRoot,
    modelRoot: path.join(archiveRoot, 'models'),
    textureRoot: path.join(archiveRoot, 'textures'),
    sourceRoot: path.join(archiveRoot, 'source'),
    metadataPath: path.resolve(
      options.metadataPath
        ?? path.join(root, 'imports', 'gayax-portal-assets.json'),
    ),
    manifestPath: path.resolve(
      options.manifestPath
        ?? path.join(root, 'imports', 'gayax-portal-assets.manifest.json'),
    ),
  };
}

function pathInside(root, candidate) {
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(candidate);
  const prefix = resolvedRoot.endsWith(path.sep)
    ? resolvedRoot
    : `${resolvedRoot}${path.sep}`;
  const left = process.platform === 'win32'
    ? resolvedCandidate.toLowerCase()
    : resolvedCandidate;
  const right = process.platform === 'win32'
    ? prefix.toLowerCase()
    : prefix;
  return left.startsWith(right);
}

function requireFileInside(root, filePath, code, label) {
  const resolved = path.resolve(filePath);
  if (!pathInside(root, resolved)) {
    throw integrityError(
      code,
      `${label} 路径越出受控归档根：${filePath}`,
      { filePath: resolved, root: path.resolve(root) },
    );
  }
  let stat;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    throw integrityError(
      code,
      `${label} 缺失：${filePath}`,
      { errno: error?.code ?? null },
    );
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw integrityError(
      code,
      `${label} 必须是受控归档内的普通文件`,
      {
        filePath: resolved,
        symbolicLink: stat.isSymbolicLink(),
        regularFile: stat.isFile(),
      },
    );
  }
  return fs.readFileSync(resolved);
}

function parseJsonBuffer(buffer, code, label) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw integrityError(
      code,
      `${label} 不是合法 JSON：${error?.message ?? String(error)}`,
    );
  }
}

function assertIdentity(entry, buffer, label) {
  if (
    !Number.isInteger(entry?.bytes)
    || entry.bytes < 0
    || typeof entry?.sha256 !== 'string'
    || !SHA256_PATTERN.test(entry.sha256)
    || entry.bytes !== buffer.length
    || entry.sha256 !== sha256(buffer)
  ) {
    throw integrityError(
      'PORTAL_ASSET_HASH_OR_SIZE_MISMATCH',
      `${label} 字节数或 SHA-256 与归档声明不符`,
      {
        declaredBytes: entry?.bytes ?? null,
        actualBytes: buffer.length,
        declaredSha256: entry?.sha256 ?? null,
        actualSha256: sha256(buffer),
      },
    );
  }
}

function assertExactSet(entries, expected, code, label, key = 'id') {
  if (!Array.isArray(entries)) {
    throw integrityError(code, `${label} 必须是数组`);
  }
  const values = entries.map((entry) => entry?.[key]);
  if (new Set(values).size !== values.length) {
    throw integrityError(code, `${label} 含重复资产条目`, { values });
  }
  const expectedSet = [...expected].sort();
  const actualSet = [...values].sort();
  if (!isDeepStrictEqual(actualSet, expectedSet)) {
    throw integrityError(
      code,
      `${label} 白名单集合不符`,
      { actual: actualSet, expected: expectedSet },
    );
  }
}

function exactManifestEntry(entries, key, value, code, label) {
  const matches = (entries ?? []).filter((entry) => entry?.[key] === value);
  if (matches.length !== 1) {
    throw integrityError(
      code,
      `${label} 在 manifest 中必须且只能出现一次`,
      { value, matches: matches.length },
    );
  }
  return matches[0];
}

function assertPortal1MetadataEntry(entry, packageValue, manifestEntry) {
  const pins = RF_W064_PORTAL1_ARTIFACT_PINS;
  const violations = [];
  const check = (condition, field) => {
    if (!condition) violations.push(field);
  };
  check(entry?.id === RF_W064_PORTAL1_MODEL_ID, 'metadata.id');
  check(entry?.output === pins.model.relativePath, 'metadata.output');
  check(entry?.url === RF_W064_PORTAL1_MODEL_ROUTE, 'metadata.url');
  check(entry?.bytes === pins.model.bytes, 'metadata.bytes');
  check(entry?.sha256 === pins.model.sha256, 'metadata.sha256');
  check(manifestEntry?.bytes === pins.model.bytes, 'manifest.bytes');
  check(manifestEntry?.sha256 === pins.model.sha256, 'manifest.sha256');
  check(manifestEntry?.metadataOnly === true, 'manifest.metadataOnly');
  check(manifestEntry?.vertexCount === 0, 'manifest.vertexCount');
  check(manifestEntry?.triangleCount === 0, 'manifest.triangleCount');
  check(
    isDeepStrictEqual(manifestEntry?.textureFiles, [
      RF_W064_PORTAL1_TEXTURE_NAME,
    ]),
    'manifest.textureFiles',
  );
  check(entry?.metadataOnly === true, 'metadata.metadataOnly');
  check(
    entry?.packageKind === 'portal1-metadata-only',
    'metadata.packageKind',
  );
  check(
    entry?.runtimeStatus === 'blocked-metadata-only',
    'metadata.runtimeStatus',
  );
  check(entry?.runtimeEligibility === 'blocked', 'metadata.runtimeEligibility');
  check(entry?.runtimeExecutionClaim === false, 'metadata.runtimeExecutionClaim');
  check(
    entry?.runtimeBlockReason === RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
    'metadata.runtimeBlockReason',
  );
  check(
    entry?.nifBytes === RF_W064_PORTAL1_SOURCE_PINS.nif.bytes,
    'metadata.nifBytes',
  );
  check(
    entry?.nifSha256 === RF_W064_PORTAL1_SOURCE_PINS.nif.sha256,
    'metadata.nifSha256',
  );
  check(
    entry?.selectionPolicy === 'original-direct-tob-type6-active-zoningpoint',
    'metadata.selectionPolicy',
  );
  check(
    entry?.originalJoinStatus === 'e165-static-direct-binding-evidenced',
    'metadata.originalJoinStatus',
  );
  check(
    entry?.animationStatus === 'metadata-only-runtime-blocked',
    'metadata.animationStatus',
  );
  check(entry?.dynamicAnimationStatus === 'open', 'metadata.dynamicAnimationStatus');
  check(
    entry?.placementSource === 'web-replica-temporary',
    'metadata.placementSource',
  );
  check(entry?.runtimePlacement === null, 'metadata.runtimePlacement');
  check(entry?.bounds === null, 'metadata.bounds');
  check(entry?.summary?.primitiveCount === 0, 'metadata.summary.primitiveCount');
  check(entry?.summary?.triangleCount === 0, 'metadata.summary.triangleCount');
  check(entry?.summary?.vertexCount === 0, 'metadata.summary.vertexCount');
  check(
    isDeepStrictEqual(entry?.textureFiles, [RF_W064_PORTAL1_TEXTURE_NAME]),
    'metadata.textureFiles',
  );
  check(
    isDeepStrictEqual(entry?.directGateBindings, packageValue.directGateBindings),
    'metadata.directGateBindings',
  );
  check(
    isDeepStrictEqual(entry?.runtimeBoundaries, RF_W064_RUNTIME_BOUNDARIES),
    'metadata.runtimeBoundaries',
  );
  check(
    entry?.staticRenderable?.primitiveCount === 0
      && entry?.staticRenderable?.triangleCount === 0
      && entry?.staticRenderable?.vertexCount === 0
      && entry?.staticRenderable?.status === 'metadata-only-runtime-blocked',
    'metadata.staticRenderable',
  );
  check(
    entry?.particleSystem?.slotCount === 8_060
      && entry?.particleSystem?.activeParticleCount === 1_279
      && entry?.particleSystem?.runtimeStatus === 'open',
    'metadata.particleSystem',
  );
  if (violations.length > 0) {
    throw integrityError(
      'PORTAL1_MODEL_METADATA_MISMATCH',
      `portal_1 归档元数据边界不符：${violations.join(', ')}`,
      { violations },
    );
  }
}

function assertPortal1SourceEvidence(metadata, paths) {
  const pins = RF_W064_PORTAL1_SOURCE_PINS;
  const noconvert = metadata.sourceAssets?.text?.find(
    (entry) => entry?.fileName === 'noconvert.txt',
  );
  const line = noconvert?.lines?.find((entry) => entry?.index === pins.noconvert.index);
  if (
    !line
    || String(line.file).toLowerCase() !== pins.noconvert.fileName.toLowerCase()
    || String(line.flag).toLowerCase() !== pins.noconvert.flag.toLowerCase()
  ) {
    throw integrityError(
      'PORTAL1_NOCONVERT_PIN_MISMATCH',
      'noconvert.txt 必须保持 3 → portal_1.NIF ani',
    );
  }
  const nifPath = path.join(paths.root, ...pins.nif.relativePath.split('/'));
  const nifBuffer = requireFileInside(
    paths.archiveRoot,
    nifPath,
    'PORTAL1_SOURCE_NIF_MISSING',
    'portal_1 原版 NIF',
  );
  if (
    nifBuffer.length !== pins.nif.bytes
    || sha256(nifBuffer) !== pins.nif.sha256
  ) {
    throw integrityError(
      'PORTAL1_SOURCE_NIF_MISMATCH',
      'portal_1 原版 NIF 字节数或 SHA-256 不符',
      { bytes: nifBuffer.length, sha256: sha256(nifBuffer) },
    );
  }
  const pngPath = path.join(paths.root, ...pins.texture.relativePath.split('/'));
  const pngBuffer = requireFileInside(
    paths.archiveRoot,
    pngPath,
    'PORTAL1_SOURCE_PNG_MISSING',
    'portal_1 原版 PNG',
  );
  const header = parsePngHeader(pngBuffer, RF_W064_PORTAL1_TEXTURE_NAME);
  if (
    pngBuffer.length !== pins.texture.bytes
    || sha256(pngBuffer) !== pins.texture.sha256
    || header.width !== pins.texture.width
    || header.height !== pins.texture.height
    || header.bitDepth !== pins.texture.bitDepth
    || header.colorType !== pins.texture.colorType
  ) {
    throw integrityError(
      'PORTAL1_SOURCE_PNG_MISMATCH',
      'portal_1 原版 PNG 尺寸、色彩类型、字节数或 SHA-256 不符',
      {
        bytes: pngBuffer.length,
        sha256: sha256(pngBuffer),
        ...header,
      },
    );
  }
  const sourceNifEntry = metadata.sourceAssets?.nif?.find(
    (entry) => entry?.fileName === 'portal_1.nif',
  );
  if (
    sourceNifEntry?.bytes !== pins.nif.bytes
    || sourceNifEntry?.sha256 !== pins.nif.sha256
    || sourceNifEntry?.path !== pins.nif.relativePath
  ) {
    throw integrityError(
      'PORTAL1_SOURCE_NIF_PIN_MISMATCH',
      'portal_1 源 NIF 归档元数据不符',
    );
  }
  const sourcePngEntry = metadata.sourceAssets?.png?.find(
    (entry) => entry?.fileName === RF_W064_PORTAL1_TEXTURE_NAME,
  );
  if (
    sourcePngEntry?.bytes !== pins.texture.bytes
    || sourcePngEntry?.sha256 !== pins.texture.sha256
    || sourcePngEntry?.path !== pins.texture.relativePath
    || sourcePngEntry?.width !== pins.texture.width
    || sourcePngEntry?.height !== pins.texture.height
    || sourcePngEntry?.bitDepth !== pins.texture.bitDepth
    || sourcePngEntry?.colorType !== pins.texture.colorType
  ) {
    throw integrityError(
      'PORTAL1_SOURCE_PNG_PIN_MISMATCH',
      'portal_1 源 PNG 归档元数据不符',
    );
  }
}

function assertPortal1TextureEntry(entry, manifestEntry, actualBuffer, actualHeader) {
  const pins = RF_W064_PORTAL1_ARTIFACT_PINS.texture;
  const violations = [];
  const check = (condition, field) => {
    if (!condition) violations.push(field);
  };
  check(entry?.id === 'portal_1_00', 'metadata.id');
  check(entry?.fileName === RF_W064_PORTAL1_TEXTURE_NAME, 'metadata.fileName');
  check(entry?.path === pins.relativePath, 'metadata.path');
  check(entry?.url === RF_W064_PORTAL1_TEXTURE_ROUTE, 'metadata.url');
  check(entry?.bytes === pins.bytes, 'metadata.bytes');
  check(entry?.sha256 === pins.sha256, 'metadata.sha256');
  check(entry?.width === pins.width, 'metadata.width');
  check(entry?.height === pins.height, 'metadata.height');
  check(entry?.bitDepth === pins.bitDepth, 'metadata.bitDepth');
  check(entry?.colorType === pins.colorType, 'metadata.colorType');
  check(entry?.ddsCounterpart === '/portal_1_00.dds', 'metadata.ddsCounterpart');
  check(
    entry?.sourcePath === RF_W064_PORTAL1_SOURCE_PINS.texture.relativePath,
    'metadata.sourcePath',
  );
  check(manifestEntry?.output === pins.relativePath, 'manifest.output');
  check(manifestEntry?.url === RF_W064_PORTAL1_TEXTURE_ROUTE, 'manifest.url');
  check(manifestEntry?.bytes === pins.bytes, 'manifest.bytes');
  check(manifestEntry?.sha256 === pins.sha256, 'manifest.sha256');
  check(manifestEntry?.width === pins.width, 'manifest.width');
  check(manifestEntry?.height === pins.height, 'manifest.height');
  check(actualBuffer.length === pins.bytes, 'actual.bytes');
  check(sha256(actualBuffer) === pins.sha256, 'actual.sha256');
  check(actualHeader.width === pins.width, 'actual.width');
  check(actualHeader.height === pins.height, 'actual.height');
  check(actualHeader.bitDepth === pins.bitDepth, 'actual.bitDepth');
  check(actualHeader.colorType === pins.colorType, 'actual.colorType');
  if (violations.length > 0) {
    throw integrityError(
      'PORTAL1_TEXTURE_PIN_MISMATCH',
      `portal_1_00.png 归档 pin 不符：${violations.join(', ')}`,
      { violations },
    );
  }
}

function assertManifestCrossReferences(metadata, manifest) {
  if (
    manifest?.output !== 'imports/gayax-portal-assets.json'
    || manifest?.browserContract !== 'public/character-mesh-format.js'
    || !isDeepStrictEqual(manifest?.inputs, metadata.inputs)
  ) {
    throw integrityError(
      'PORTAL_ASSET_MANIFEST_MISMATCH',
      'manifest 输出路径、浏览器契约或 inputs 与 metadata 不一致',
    );
  }
  if (
    !Array.isArray(manifest.packages)
    || manifest.packages.length !== metadata.packages?.length
    || manifest.packages.some((entry, index) => (
      entry.kind !== metadata.packages[index]?.kind
      || entry.path !== metadata.packages[index]?.path
      || entry.bytes !== metadata.packages[index]?.bytes
      || entry.sha256 !== metadata.packages[index]?.sha256
      || entry.entryCount !== metadata.packages[index]?.entryCount
    ))
  ) {
    throw integrityError(
      'PORTAL_ASSET_MANIFEST_MISMATCH',
      'manifest packages 与 metadata 不一致',
    );
  }
  const expectedCounts = {
    packages: metadata.packages.length,
    sourceEntries: metadata.inputs.length,
    sourceNifs: metadata.sourceAssets.nif.length,
    sourcePngs: metadata.sourceAssets.png.length,
    sourceDds: metadata.sourceAssets.dds.length,
    models: metadata.models.length,
    textures: metadata.textures.length,
    primitives: metadata.summary.primitives,
    vertices: metadata.summary.vertexCount,
    triangles: metadata.summary.triangleCount,
  };
  for (const [key, expected] of Object.entries(expectedCounts)) {
    if (manifest.counts?.[key] !== expected) {
      throw integrityError(
        'PORTAL_ASSET_MANIFEST_MISMATCH',
        `manifest.counts.${key} 与 metadata 不一致`,
        { key, actual: manifest.counts?.[key], expected },
      );
    }
  }
}

export function inspectPortalAssetArchive(options = {}) {
  const paths = resolvedArchivePaths(options);
  const metadataBuffer = requireFileInside(
    path.dirname(paths.metadataPath),
    paths.metadataPath,
    'PORTAL_ASSET_METADATA_MISSING',
    'portal asset metadata',
  );
  const manifestBuffer = requireFileInside(
    path.dirname(paths.manifestPath),
    paths.manifestPath,
    'PORTAL_ASSET_MANIFEST_MISSING',
    'portal asset manifest',
  );
  const metadata = parseJsonBuffer(
    metadataBuffer,
    'PORTAL_ASSET_METADATA_INVALID',
    'portal asset metadata',
  );
  const manifest = parseJsonBuffer(
    manifestBuffer,
    'PORTAL_ASSET_MANIFEST_INVALID',
    'portal asset manifest',
  );
  if (
    metadata?.schema !== 1
    || metadata?.source !== 'client-grs-portal-resources'
  ) {
    throw integrityError(
      'PORTAL_ASSET_METADATA_INVALID',
      'portal asset metadata schema/source 不符',
    );
  }
  if (
    manifest?.outputBytes !== metadataBuffer.length
    || manifest?.outputSha256 !== sha256(metadataBuffer)
  ) {
    throw integrityError(
      'PORTAL_ASSET_MANIFEST_HASH_MISMATCH',
      'manifest 中 metadata 尺寸或 SHA-256 不符',
    );
  }
  assertManifestCrossReferences(metadata, manifest);
  assertExactSet(
    metadata.models,
    PORTAL_ASSET_MODEL_IDS,
    'PORTAL_ASSET_MODEL_SET_MISMATCH',
    'models',
  );
  assertExactSet(
    metadata.textures,
    PORTAL_ASSET_TEXTURE_IDS,
    'PORTAL_ASSET_TEXTURE_SET_MISMATCH',
    'textures',
  );
  assertExactSet(
    manifest.models,
    PORTAL_ASSET_MODEL_IDS,
    'PORTAL_ASSET_MODEL_SET_MISMATCH',
    'manifest models',
  );
  assertExactSet(
    manifest.textures,
    PORTAL_ASSET_TEXTURE_IDS,
    'PORTAL_ASSET_TEXTURE_SET_MISMATCH',
    'manifest textures',
  );
  const expectedSummary = {
    models: 3,
    modelsWithPrimitives: 2,
    primitives: 4,
    vertexCount: 991,
    triangleCount: 1210,
    textures: 5,
  };
  for (const [key, expected] of Object.entries(expectedSummary)) {
    if (metadata.summary?.[key] !== expected) {
      throw integrityError(
        'PORTAL_ASSET_SUMMARY_MISMATCH',
        `metadata.summary.${key} 不符`,
        { key, actual: metadata.summary?.[key], expected },
      );
    }
  }
  if (
    !isDeepStrictEqual(metadata.evidence?.selection?.directPortal1?.gateCodes, [
      'G09',
      'G15',
      'G19',
      'G24',
    ])
  ) {
    throw integrityError(
      'PORTAL_ASSET_DIRECT_GATE_SCOPE_MISMATCH',
      'metadata directPortal1 scope 必须恰好为 G09/G15/G19/G24',
    );
  }
  assertPortal1SourceEvidence(metadata, paths);

  const modelFiles = new Map();
  for (const modelId of PORTAL_ASSET_MODEL_IDS) {
    const entry = metadata.models.find((candidate) => candidate.id === modelId);
    const manifestEntry = exactManifestEntry(
      manifest.models,
      'id',
      modelId,
      'PORTAL_ASSET_MODEL_SET_MISMATCH',
      `model ${modelId}`,
    );
    const expectedRelative = `imports/gayax-portal-assets/models/${modelId}.json`;
    const expectedRoute = `/api/portal-assets/meshes/${modelId}.json`;
    const expectedAbsolute = path.join(paths.modelRoot, `${modelId}.json`);
    const declaredAbsolute = path.resolve(paths.root, entry.output ?? '');
    if (
      entry.output !== expectedRelative
      || entry.url !== expectedRoute
      || entry.id !== manifestEntry.id
      || entry.output !== manifestEntry.output
      || entry.url !== manifestEntry.url
      || entry.bytes !== manifestEntry.bytes
      || entry.sha256 !== manifestEntry.sha256
      || entry.vertexCount !== undefined
      || entry.summary?.vertexCount !== manifestEntry.vertexCount
      || entry.summary?.triangleCount !== manifestEntry.triangleCount
      || !isDeepStrictEqual(
        entry.textureFiles,
        manifestEntry.textureFiles,
      )
      || entry.sourceEntryName !== EXPECTED_MODEL_SOURCES[modelId]
      || declaredAbsolute !== expectedAbsolute
    ) {
      throw integrityError(
        'PORTAL_ASSET_MODEL_MANIFEST_MISMATCH',
        `model ${modelId} metadata 与 manifest 不一致`,
      );
    }
    const buffer = requireFileInside(
      paths.modelRoot,
      expectedAbsolute,
      'PORTAL_ASSET_MODEL_FILE_MISSING',
      `model ${modelId}`,
    );
    assertIdentity(entry, buffer, `model ${modelId}`);
    assertIdentity(manifestEntry, buffer, `manifest model ${modelId}`);
    const modelPackage = parseJsonBuffer(
      buffer,
      'PORTAL_ASSET_MODEL_INVALID',
      `model ${modelId}`,
    );
    if (
      modelPackage?.id !== modelId
      || modelPackage?.assetId !== modelId
      || modelPackage?.category !== 'portal'
      || modelPackage?.format !== 'gayax-static-mesh-v1'
    ) {
      throw integrityError(
        'PORTAL_ASSET_WRONG_MODEL',
        `model ${modelId} 包身份、分类或格式不符`,
      );
    }
    if (modelId === RF_W064_PORTAL1_MODEL_ID) {
      try {
        assertPortal1MetadataOnlyPackage(modelPackage);
      } catch (error) {
        throw integrityError(
          'PORTAL1_MODEL_PACKAGE_INVALID',
          error.message,
          error.violations ?? null,
        );
      }
      assertPortal1MetadataEntry(entry, modelPackage, manifestEntry);
      if (
        modelPackage.source?.nifPath
          !== RF_W064_PORTAL1_SOURCE_PINS.nif.relativePath
        || !isDeepStrictEqual(
          modelPackage.directGateBindings.map((binding) => ({
            gateCode: binding.gateCode,
            zoneId: binding.zoneId,
            destinationZoneId: binding.destinationZoneId,
            routeZpid: binding.routeZpid,
            tobKey: binding.tobKey,
          })),
          RF_W064_DIRECT_GATE_PINS.map((pin) => ({
            gateCode: pin.gateCode,
            zoneId: pin.zoneId,
            destinationZoneId: pin.destinationZoneId,
            routeZpid: pin.routeZpid,
            tobKey: pin.tobKey,
          })),
        )
      ) {
        throw integrityError(
          'PORTAL1_MODEL_PACKAGE_INVALID',
          'portal_1 源路径或 direct 绑定偏移',
        );
      }
    }
    modelFiles.set(modelId, {
      buffer,
      package: modelPackage,
      filePath: expectedAbsolute,
    });
  }

  const textureFiles = new Map();
  for (const textureName of PORTAL_ASSET_TEXTURE_NAMES) {
    const entry = metadata.textures.find(
      (candidate) => candidate.fileName === textureName,
    );
    const manifestEntry = exactManifestEntry(
      manifest.textures,
      'fileName',
      textureName,
      'PORTAL_ASSET_TEXTURE_SET_MISMATCH',
      `texture ${textureName}`,
    );
    const expectedRelative =
      `imports/gayax-portal-assets/textures/${textureName}`;
    const expectedRoute = `/api/portal-assets/textures/${textureName}`;
    const expectedAbsolute = path.join(paths.textureRoot, textureName);
    const declaredAbsolute = path.resolve(paths.root, entry.path ?? '');
    if (
      entry.path !== expectedRelative
      || entry.url !== expectedRoute
      || manifestEntry.output !== expectedRelative
      || manifestEntry.url !== expectedRoute
      || entry.bytes !== manifestEntry.bytes
      || entry.sha256 !== manifestEntry.sha256
      || entry.width !== manifestEntry.width
      || entry.height !== manifestEntry.height
      || declaredAbsolute !== expectedAbsolute
    ) {
      throw integrityError(
        'PORTAL_ASSET_TEXTURE_MANIFEST_MISMATCH',
        `texture ${textureName} metadata 与 manifest 不一致`,
      );
    }
    const buffer = requireFileInside(
      paths.textureRoot,
      expectedAbsolute,
      'PORTAL_ASSET_TEXTURE_FILE_MISSING',
      `texture ${textureName}`,
    );
    assertIdentity(entry, buffer, `texture ${textureName}`);
    assertIdentity(manifestEntry, buffer, `manifest texture ${textureName}`);
    const header = parsePngHeader(buffer, textureName);
    if (
      entry.width !== header.width
      || entry.height !== header.height
      || entry.bitDepth !== header.bitDepth
      || entry.colorType !== header.colorType
    ) {
      throw integrityError(
        'PORTAL_ASSET_TEXTURE_HEADER_MISMATCH',
        `texture ${textureName} PNG IHDR 不符`,
        { declared: entry, actual: header },
      );
    }
    if (textureName === RF_W064_PORTAL1_TEXTURE_NAME) {
      assertPortal1TextureEntry(entry, manifestEntry, buffer, header);
    }
    textureFiles.set(textureName, {
      buffer,
      header,
      filePath: expectedAbsolute,
    });
  }
  return {
    metadata,
    manifest,
    paths,
    modelFiles,
    textureFiles,
  };
}

function normalizeModelId(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return MODEL_ID_SET.has(id) ? id : null;
}

function normalizeTextureName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return TEXTURE_NAME_SET.has(name) ? name : null;
}

export function getPortalAssetManifest(options = {}) {
  return inspectPortalAssetArchive(options).metadata;
}

export function getPortalAssetModel(modelId, options = {}) {
  const id = normalizeModelId(modelId);
  if (!id) return null;
  const archive = inspectPortalAssetArchive(options);
  const model = archive.modelFiles.get(id);
  return {
    filePath: model.filePath,
    bytes: model.buffer.length,
    id,
    contentType: 'application/json; charset=utf-8',
  };
}

export function getPortalAssetTexture(fileName, options = {}) {
  const name = normalizeTextureName(fileName);
  if (!name) return null;
  const archive = inspectPortalAssetArchive(options);
  const texture = archive.textureFiles.get(name);
  return {
    filePath: texture.filePath,
    bytes: texture.buffer.length,
    fileName: name,
    contentType: 'image/png',
  };
}

export function portalAssetSummary(options = {}) {
  const metadata = inspectPortalAssetArchive(options).metadata;
  return {
    schema: 1,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? 'client-grs-portal-resources',
    summary: metadata.summary,
    models: metadata.models,
    textures: metadata.textures,
  };
}

export function rfW064Portal1RouteContract() {
  return {
    modelId: RF_W064_PORTAL1_MODEL_ID,
    modelRoute: RF_W064_PORTAL1_MODEL_ROUTE,
    textureRoute: RF_W064_PORTAL1_TEXTURE_ROUTE,
    modelIds: [...PORTAL_ASSET_MODEL_IDS],
    textureNames: [...PORTAL_ASSET_TEXTURE_NAMES],
    directGateBindings: RF_W064_DIRECT_GATE_PINS.map((entry) => ({
      ...entry,
    })),
    expectedGateModelCounts: { ...RF_W064_EXPECTED_GATE_MODEL_COUNTS },
    runtimeBoundaries: { ...RF_W064_RUNTIME_BOUNDARIES },
  };
}
