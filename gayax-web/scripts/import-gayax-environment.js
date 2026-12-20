#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import { buildEnvironmentLayout } from '../src/environment-layout.js';
import { buildVegetationLayout } from '../src/vegetation-layout.js';
import {
  ENVIRONMENT_MESH_CATEGORY,
  ENVIRONMENT_MESH_PACKAGE_FORMAT,
  ENVIRONMENT_TEXTURE_URL_BASE,
  ENVIRONMENT_WORLD_SCALE,
  buildEnvironmentMeshPackage,
} from '../src/environment-mesh.js';
import {
  ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  mergeEnvironmentRawNifStateSummaries,
} from '../public/environment-nif-state.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import { textureIdFromSourceFile } from '../src/nif-format.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

export const ENVIRONMENT_ARCHIVE_SCHEMA = 1;
export const ENVIRONMENT_SOURCE = 'client-tob-gob-tobjects-original-layout';

const PACKAGE_SPECS = Object.freeze({
  building: Object.freeze({
    key: 'building',
    relativePath: 'Resource/TObjects/building.grs',
    layer: 'geometry',
  }),
  objects: Object.freeze({
    key: 'objects',
    relativePath: 'Resource/TObjects/objects.grs',
    layer: 'geometry',
  }),
  specials: Object.freeze({
    key: 'specials',
    relativePath: 'Resource/TObjects/specials.grs',
    layer: 'geometry',
  }),
  buildingPng: Object.freeze({
    key: 'buildingPng',
    relativePath: 'Resource/TObjects/building_png.grs',
    layer: 'png',
  }),
  objectsPng: Object.freeze({
    key: 'objectsPng',
    relativePath: 'Resource/TObjects/objects_png.grs',
    layer: 'png',
  }),
  specialsPng: Object.freeze({
    key: 'specialsPng',
    relativePath: 'Resource/TObjects/specials_png.grs',
    layer: 'png',
  }),
  trees: Object.freeze({
    key: 'trees',
    relativePath: 'Resource/TObjects/trees.grs',
    layer: 'geometry',
  }),
  treesPng: Object.freeze({
    key: 'treesPng',
    relativePath: 'Resource/TObjects/trees_png.grs',
    layer: 'png',
  }),
  grass: Object.freeze({
    key: 'grass',
    relativePath: 'Resource/TObjects/grass.grs',
    layer: 'geometry',
  }),
  grassPng: Object.freeze({
    key: 'grassPng',
    relativePath: 'Resource/TObjects/grass_png.grs',
    layer: 'png',
  }),
});

const PNG_PACKAGE_KEYS = Object.freeze([
  'buildingPng',
  'objectsPng',
  'specialsPng',
  'treesPng',
  'grassPng',
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function jsonBuffer(value) {
  return Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
}

function writeBufferIfChanged(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath)) {
    const existing = fs.readFileSync(filePath);
    if (existing.equals(buffer)) return;
  }
  fs.writeFileSync(filePath, buffer);
}

function pruneGeneratedDirectory(directory, expectedNames) {
  if (!fs.existsSync(directory)) return;
  const resolvedDirectory = path.resolve(directory);
  for (const name of fs.readdirSync(resolvedDirectory)) {
    const candidate = path.resolve(resolvedDirectory, name);
    if (path.dirname(candidate) !== resolvedDirectory) continue;
    if (!fs.statSync(candidate).isFile()) continue;
    if (expectedNames.has(name)) continue;
    fs.unlinkSync(candidate);
  }
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  let outputProjectRoot = projectRoot;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--output-root' && argv[index + 1]) {
      outputProjectRoot = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir, outputProjectRoot };
}

function entryMap(index) {
  const result = new Map();
  for (const entry of index.entries) {
    const name = entry.name.replaceAll('\\', '/').split('/').pop().toLowerCase();
    if (!result.has(name)) result.set(name, entry);
  }
  return result;
}

function loadPackage(clientDir, spec) {
  const filePath = path.join(clientDir, spec.relativePath);
  const buffer = fs.readFileSync(filePath);
  const { index } = readGrsFile(filePath);
  return {
    spec,
    buffer,
    index,
    entries: entryMap(index),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function decodeEntry(pkg, normalizedName, resourceKeyStream) {
  const entry = pkg.entries.get(normalizedName);
  if (!entry) {
    const error = new Error(`${pkg.spec.key} 包缺少条目 ${normalizedName}`);
    error.code = 'ENVIRONMENT_SOURCE_ENTRY_MISSING';
    throw error;
  }
  const decoded = decodeGrsResource(
    pkg.buffer,
    pkg.index,
    entry,
    resourceKeyStream,
  );
  return {
    entry,
    decoded,
    sha256: sha256(decoded),
  };
}

function sourcePackageDescriptor(pkg) {
  return {
    key: pkg.spec.key,
    path: pkg.spec.relativePath,
    layer: pkg.spec.layer,
    bytes: pkg.bytes,
    sha256: pkg.sha256,
    entryCount: pkg.index.entries.length,
  };
}

function textureSummary(texture) {
  return {
    fileName: texture.fileName,
    sourceFileName: texture.sourceFileName,
    sourceNifFileName: texture.sourceNifFileName,
    aliasApplied: texture.aliasApplied,
    aliasStatus: texture.aliasStatus,
    url: texture.url,
    width: texture.width,
    height: texture.height,
    bytes: texture.bytes,
    sha256: texture.sha256,
  };
}

export function claimEnvironmentTextureOutputAlias(
  registry,
  outputFileName,
  sourceIdentity,
) {
  if (!(registry instanceof Map)) {
    throw new TypeError('环境贴图别名登记表必须是 Map');
  }
  const normalizedOutput = String(outputFileName ?? '').trim().toLowerCase();
  if (
    !/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalizedOutput)
    || normalizedOutput.includes('..')
  ) {
    throw new RangeError(`环境贴图输出文件名无效：${outputFileName}`);
  }
  const normalizedIdentity = String(sourceIdentity ?? '').trim().toLowerCase();
  if (!normalizedIdentity) {
    throw new TypeError('环境贴图来源标识不能为空');
  }
  const existing = registry.get(normalizedOutput);
  if (existing && existing !== normalizedIdentity) {
    const error = new Error(
      `环境贴图安全别名冲突：${normalizedOutput} 同时来自 `
        + `${existing} 与 ${normalizedIdentity}`,
    );
    error.code = 'ENVIRONMENT_TEXTURE_ALIAS_COLLISION';
    throw error;
  }
  registry.set(normalizedOutput, normalizedIdentity);
  return normalizedOutput;
}

export function importEnvironment({
  clientDir = defaultClient,
  outputProjectRoot = projectRoot,
} = {}) {
  const resourceKeyStream = createKeyStream();
  const layout = buildEnvironmentLayout();
  const vegetationLayout = buildVegetationLayout();
  const packageCache = new Map();
  const getPackage = (key) => {
    if (!packageCache.has(key)) {
      packageCache.set(key, loadPackage(clientDir, PACKAGE_SPECS[key]));
    }
    return packageCache.get(key);
  };
  const packages = Object.fromEntries(
    Object.keys(PACKAGE_SPECS).map((key) => [key, getPackage(key)]),
  );
  const nifCache = new Map();
  const decodeModelNif = (model) => {
    if (!model) {
      throw new Error('环境组件缺少已解析的模型引用');
    }
    const cacheKey = `${model.packageKey}:${model.normalizedEntryName}`;
    if (nifCache.has(cacheKey)) return nifCache.get(cacheKey);
    const pkg = packages[model.packageKey];
    if (!pkg) {
      throw new Error(`未知几何包 ${model.packageKey}`);
    }
    const decoded = decodeEntry(
      pkg,
      model.normalizedEntryName,
      resourceKeyStream,
    );
    const record = {
      pkg,
      ...decoded,
    };
    nifCache.set(cacheKey, record);
    return record;
  };

  const textureCache = new Map();
  const textureOutputAliases = new Map();
  const decodedTextureSourceCache = new Map();
  const pendingTextureBuffers = new Map();
  const decodeTextureSource = (packageKey, normalized) => {
    const cacheKey = `${packageKey}:${normalized}`;
    if (decodedTextureSourceCache.has(cacheKey)) {
      return decodedTextureSourceCache.get(cacheKey);
    }
    const pkg = packages[packageKey];
    const { entry, decoded, sha256: digest } = decodeEntry(
      pkg,
      normalized,
      resourceKeyStream,
    );
    const source = {
      packageKey,
      pkg,
      entry,
      decoded,
      sha256: digest,
    };
    decodedTextureSourceCache.set(cacheKey, source);
    return source;
  };
  const materializeTexture = (preferredPackageKey, fileName, options = {}) => {
    const identity = textureIdFromSourceFile(fileName);
    const normalized = identity.sourcePngFileName;
    const requestedOutput = String(
      options.outputFileName ?? identity.pngFileName,
    ).trim().toLowerCase();
    if (
      !/^[a-z0-9][a-z0-9_.-]*\.png$/.test(requestedOutput)
      || requestedOutput.includes('..')
    ) {
      throw new RangeError(`环境贴图输出文件名无效：${options.outputFileName ?? fileName}`);
    }
    const cacheKey = `${preferredPackageKey}:${normalized}:${requestedOutput}`;
    if (textureCache.has(cacheKey)) {
      return textureCache.get(cacheKey);
    }
    const candidateKeys = PNG_PACKAGE_KEYS.filter((packageKey) => (
      packages[packageKey].entries.has(normalized)
    ));
    if (candidateKeys.length === 0) {
      const error = new Error(`环境 PNG 包均缺少贴图 ${normalized}`);
      error.code = 'ENVIRONMENT_TEXTURE_MISSING';
      throw error;
    }
    const sources = candidateKeys.map((packageKey) => (
      decodeTextureSource(packageKey, normalized)
    ));
    const selected = sources.find(
      (source) => source.packageKey === preferredPackageKey,
    ) ?? sources[0];
    const allBytesEqual = sources.every(
      (source) => source.sha256 === sources[0].sha256,
    );
    const collisionOwner = sources[0];
    const outputFileName =
      sources.length === 1
      || allBytesEqual
      || selected.packageKey === collisionOwner.packageKey
        ? requestedOutput
        : `${selected.packageKey.toLowerCase()}__${requestedOutput}`;
    claimEnvironmentTextureOutputAlias(
      textureOutputAliases,
      outputFileName,
      normalized,
    );
    const header = parsePngHeader(selected.decoded);
    const relativeOutput =
      `imports/gayax-environment-assets/textures/${outputFileName}`;
    const aliasStatus = outputFileName === normalized
      ? 'identity'
      : outputFileName === requestedOutput
        ? 'sanitized-alias'
        : 'package-collision-alias';
    const descriptor = {
      kind: 'environment',
      id: outputFileName.replace(/\.png$/i, ''),
      fileName: outputFileName,
      sourceFileName: normalized,
      sourceNifFileName:
        options.sourceNifFileName ?? identity.normalizedFileName,
      aliasApplied: aliasStatus !== 'identity',
      aliasStatus,
      url: `${ENVIRONMENT_TEXTURE_URL_BASE}/${outputFileName}`,
      width: header.width,
      height: header.height,
      bytes: selected.decoded.length,
      sha256: selected.sha256,
      path: relativeOutput,
      sourcePackage: selected.pkg.spec.key,
      sourcePath: selected.pkg.spec.relativePath,
      sourceEntryName: selected.entry.name,
      sourceIndexHashHex: selected.entry.hash.toString('hex'),
    };
    textureCache.set(cacheKey, descriptor);
    pendingTextureBuffers.set(descriptor.path, selected.decoded);
    return descriptor;
  };

  const assets = [];
  const meshFailures = [];
  const usedTextures = new Map();

  const writeMeshAsset = ({
    mesh,
    role,
    sourceMetadata,
    manifestMetadata,
  }) => {
    const relativeMeshPath =
      `imports/gayax-environment-assets/meshes/${mesh.assetId}.json`;
    const meshBuffer = jsonBuffer(mesh);
    writeBufferIfChanged(
      path.join(outputProjectRoot, relativeMeshPath),
      meshBuffer,
    );
    for (const texture of mesh.textures) {
      usedTextures.set(texture.fileName, texture);
    }
    assets.push({
      id: mesh.assetId,
      role,
      kind: mesh.archetype,
      displayName: mesh.displayName,
      meshPath: relativeMeshPath,
      meshUrl: `/api/environment-assets/meshes/${mesh.assetId}.json`,
      meshBytes: meshBuffer.length,
      meshSha256: sha256(meshBuffer),
      recommendedScale: mesh.recommendedScale,
      footprintRadius: mesh.footprintRadius,
      bounds: mesh.bounds,
      textures: mesh.textures.map(textureSummary),
      summary: mesh.summary,
      source: {
        ...sourceMetadata,
        ...(manifestMetadata ?? {}),
      },
    });
  };

  const directBuildingModelAssetIds = new Set();
  for (const zoneLayout of Object.values(layout.layoutsByZone ?? {})) {
    for (const record of zoneLayout.records ?? []) {
      if (record.kind === 'building' && record.assetId) {
        directBuildingModelAssetIds.add(record.assetId);
      }
    }
  }
  for (const record of layout.outOfBoundsRecords ?? []) {
    if (record.kind === 'building' && record.assetId) {
      directBuildingModelAssetIds.add(record.assetId);
    }
  }

  const modelEntries = [
    ...layout.models.map((model) => ({
      model,
      role: model.usage?.includes('building') ? 'model' : 'scatter',
    })),
    ...vegetationLayout.models.map((model) => ({
      model,
      role: 'vegetation',
    })),
  ];
  for (const { model, role } of modelEntries) {
    try {
      const source = decodeModelNif(model);
      const normalizationPolicy = role === 'model'
        && directBuildingModelAssetIds.has(model.assetId)
        ? 'preserve-origin'
        : 'preserve-xz-bottom-y';
      const mesh = buildEnvironmentMeshPackage({
        assetId: model.assetId,
        displayName: model.entryName,
        kind: model.kind,
        entryName: source.entry.name,
        sourcePackage: model.packageKey,
        normalizationPolicy,
        sourceMetadata: {
          assetOrigin: 'client-tob-gob-tobjects-original',
          layoutBindingStatus:
            model.usage?.includes('building') && model.usage?.includes('scatter')
              ? 'bound-modern-tob-gob-and-type3-type4-scatter'
              : model.usage?.includes('scatter')
                ? 'bound-modern-tob-type3-type4-scatter'
                : 'bound-modern-tob-or-gob-component',
          modelType: model.type,
          tableKey: model.tableKey,
          modelIds: model.modelIds,
          modelUsage: model.usage ?? [],
          normalizedEntryName: model.normalizedEntryName,
          packageKey: model.packageKey,
          packagePath: source.pkg.spec.relativePath,
          packageBytes: source.pkg.bytes,
          packageSha256: source.pkg.sha256,
          entryName: source.entry.name,
          entryBytes: source.decoded.length,
          entrySha256: source.sha256,
          entryIndexHashHex: source.entry.hash.toString('hex'),
          texturePackageKey: model.texturePackageKey,
        },
        buffer: source.decoded,
        includeUntexturedMaterials: true,
        resolveTexture: (fileName, context) => (
          materializeTexture(
            model.texturePackageKey,
            context?.sourcePngFileName ?? fileName,
            {
              outputFileName: fileName,
              sourceNifFileName: context?.requestedTexture,
            },
          )
        ),
      });
      writeMeshAsset({
        mesh,
        role,
        sourceMetadata: mesh.source,
        manifestMetadata: {
          modelType: model.type,
          tableKey: model.tableKey,
          modelIds: model.modelIds,
          modelUsage: model.usage ?? [],
          entryName: model.entryName,
          packageKey: model.packageKey,
          entrySha256: source.sha256,
        },
      });
    } catch (error) {
      meshFailures.push({
        role,
        assetId: model.assetId,
        modelType: model.type,
        modelIds: model.modelIds,
        entryName: model.entryName,
        packageKey: model.packageKey,
        code: error?.code ?? 'ENVIRONMENT_MODEL_FAILED',
        message: error instanceof Error ? error.message : String(error),
        failedComponents: error?.failedComponents ?? undefined,
      });
    }
  }

  for (const group of layout.groups) {
    try {
      const componentMetadata = [];
      const components = group.components.map((component) => {
        let buffer = Buffer.alloc(0);
        let entryName = component.model?.entryName ?? null;
        let loadError = null;
        if (component.model) {
          try {
            const source = decodeModelNif(component.model);
            buffer = source.decoded;
            entryName = source.entry.name;
          } catch (error) {
            loadError = error instanceof Error ? error.message : String(error);
          }
        }
        componentMetadata.push({
          componentIndex: component.componentIndex,
          type: component.type,
          id: component.id,
          flags: component.flags,
          modelAssetId: component.model?.assetId ?? null,
          entryName,
          loadError,
        });
        return {
          componentId: `${component.type}:${component.id}:${component.componentIndex}`,
          type: component.type,
          sourceId: component.id,
          flags: component.flags,
          sourcePackage: component.model?.packageKey ?? null,
          texturePackageKey: component.model?.texturePackageKey ?? null,
          entryName,
          buffer,
          matrix: component.localMatrix,
          raw: component.raw,
        };
      });
      const nonzeroFlags = componentMetadata.filter(
        (component) => component.flags !== 0,
      ).length;
      const mesh = buildEnvironmentMeshPackage({
        assetId: group.assetId,
        displayName: group.fileName,
        kind: 'building-group',
        entryName: group.entryName,
        sourcePackage: group.groupTableKey,
        normalizationPolicy: 'preserve-origin',
        sourceMetadata: {
          assetOrigin: 'client-tob-gob-tobjects-original',
          layoutBindingStatus: 'bound-modern-tob-group-instance',
          groupTableKey: group.groupTableKey,
          tableRowIds: group.tableRowIds,
          gobFileName: group.fileName,
          gobPath: group.path,
          gobBytes: group.bytes,
          gobSha256: group.sha256,
          componentRecordCount: group.componentCount,
          nonzeroFlagComponentCount: nonzeroFlags,
          gobFlags: group.flags,
          transformConvention:
            'flat-sibling-components-own-transform-yaw-times-axis-rotation',
          gobFlagsSemantics:
            'decoded-low-byte-quarter-turns-bit15-axis-switch-other-bits-unverified',
          componentLoadAudit: componentMetadata,
        },
        components,
        includeUntexturedMaterials: true,
        resolveTexture: (fileName, context) => {
          const preferred = context?.component?.texturePackageKey
            ?? 'buildingPng';
          return materializeTexture(
            preferred,
            context?.sourcePngFileName ?? fileName,
            {
              outputFileName: fileName,
              sourceNifFileName: context?.requestedTexture,
            },
          );
        },
      });
      writeMeshAsset({
        mesh,
        role: 'group',
        sourceMetadata: mesh.source,
        manifestMetadata: {
          groupTableKey: group.groupTableKey,
          tableRowIds: group.tableRowIds,
          gobFileName: group.fileName,
          gobSha256: group.sha256,
          componentRecordCount: group.componentCount,
          nonzeroFlagComponentCount: nonzeroFlags,
        },
      });
    } catch (error) {
      meshFailures.push({
        role: 'group',
        assetId: group.assetId,
        groupTableKey: group.groupTableKey,
        tableRowIds: group.tableRowIds,
        gobFileName: group.fileName,
        code: error?.code ?? 'ENVIRONMENT_GROUP_FAILED',
        message: error instanceof Error ? error.message : String(error),
        failedComponents: error?.failedComponents ?? undefined,
      });
    }
  }

  const textures = [...usedTextures.values()].sort(
    (left, right) => left.fileName.localeCompare(right.fileName),
  );
  for (const texture of textures) {
    const buffer = pendingTextureBuffers.get(texture.path);
    if (!buffer) {
      throw new Error(`环境贴图 ${texture.fileName} 缺少待写入字节`);
    }
    writeBufferIfChanged(
      path.join(outputProjectRoot, texture.path),
      buffer,
    );
  }
  const generatedRoot = path.join(
    outputProjectRoot,
    'imports',
    'gayax-environment-assets',
  );
  pruneGeneratedDirectory(
    path.join(generatedRoot, 'meshes'),
    new Set(assets.map((asset) => path.basename(asset.meshPath))),
  );
  pruneGeneratedDirectory(
    path.join(generatedRoot, 'textures'),
    new Set(textures.map((texture) => texture.fileName)),
  );

  const assetSummaries = assets;
  const scatterInstanceCountsByAsset = new Map();
  const scatterReferenceCountsByType = new Map();
  let scatterMappedInstances = 0;
  for (const zone of Object.values(layout.scatter.layoutsByZone)) {
    for (const record of zone.records) {
      scatterMappedInstances += 1;
      scatterInstanceCountsByAsset.set(
        record.assetId,
        (scatterInstanceCountsByAsset.get(record.assetId) ?? 0) + 1,
      );
      const typeCounts = scatterReferenceCountsByType.get(record.assetId)
        ?? {};
      typeCounts[String(record.type)] = (typeCounts[String(record.type)] ?? 0) + 1;
      scatterReferenceCountsByType.set(record.assetId, typeCounts);
    }
  }
  const meshFailureAssetIds = new Set(
    meshFailures.map((failure) => failure.assetId),
  );
  const scatterFailureAssets = meshFailures
    .filter((failure) => scatterInstanceCountsByAsset.has(failure.assetId))
    .map((failure) => ({
      assetId: failure.assetId,
      role: failure.role,
      modelType: failure.modelType ?? null,
      code: failure.code,
      message: failure.message,
      scatterInstanceCount:
        scatterInstanceCountsByAsset.get(failure.assetId) ?? 0,
      scatterReferenceCountByType:
        scatterReferenceCountsByType.get(failure.assetId) ?? {},
    }))
    .sort((left, right) => left.assetId.localeCompare(right.assetId));
  const scatterFailedInstances = [...scatterInstanceCountsByAsset.entries()]
    .reduce(
      (total, [assetId, count]) => (
        meshFailureAssetIds.has(assetId) ? total + count : total
      ),
      0,
    );
  const scatterAssetEntries = assetSummaries.filter(
    (asset) => asset.source.modelUsage?.includes('scatter'),
  );
  const groupAssetSummaries = assetSummaries.filter(
    (asset) => asset.role === 'group',
  );
  const rawNifStateCensus = {
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    groupAssets: {
      assetCount: groupAssetSummaries.length,
      ...mergeEnvironmentRawNifStateSummaries(
        groupAssetSummaries.map((asset) => asset.summary.rawNifState),
      ),
    },
    allAssets: {
      assetCount: assetSummaries.length,
      ...mergeEnvironmentRawNifStateSummaries(
        assetSummaries.map((asset) => asset.summary.rawNifState),
      ),
    },
  };
  const scatterOnlyAssetEntries = assetSummaries.filter(
    (asset) => asset.role === 'scatter',
  );
  const scatterSharedAssetEntries = assetSummaries.filter(
    (asset) => asset.role === 'model' && asset.source.modelUsage?.includes('scatter'),
  );
  const failedScatterAssets = meshFailures.filter(
    (failure) => failure.role === 'scatter',
  ).length;
  const summary = {
    ...layout.summary,
    assets: assetSummaries.length,
    modelAssets: assetSummaries.filter((asset) => asset.role === 'model').length,
    scatterOnlyAssets: scatterOnlyAssetEntries.length,
    scatterSharedAssets: scatterSharedAssetEntries.length,
    scatterAssets: scatterAssetEntries.length,
    groupAssets: assetSummaries.filter((asset) => asset.role === 'group').length,
    vegetationAssets: assetSummaries.filter(
      (asset) => asset.role === 'vegetation',
    ).length,
    buildingAssets: assetSummaries.filter(
      (asset) => asset.role === 'model' || asset.role === 'group',
    ).length,
    failedModelAssets: meshFailures.filter(
      (failure) => failure.role === 'model',
    ).length,
    failedGroupAssets: meshFailures.filter(
      (failure) => failure.role === 'group',
    ).length,
    failedVegetationAssets: meshFailures.filter(
      (failure) => failure.role === 'vegetation',
    ).length,
    failedScatterAssets,
    failedMeshAssets: meshFailures.length,
    scatterFailedModelAssets: scatterFailureAssets.length,
    scatterFailedInstances,
    scatterDrawableInstances: scatterMappedInstances - scatterFailedInstances,
    textures: textures.length,
    outputShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.outputShapes,
      0,
    ),
    sourceShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.sourceShapes,
      0,
    ),
    skippedVisibilityShapes: assetSummaries.reduce(
      (total, asset) => total + (asset.summary.skippedVisibilityShapes ?? 0),
      0,
    ),
    appCulledVisibilityShapes: assetSummaries.reduce(
      (total, asset) => (
        total
        + (asset.summary.skippedVisibilityReasons?.['ni-av-object-app-culled'] ?? 0)
      ),
      0,
    ),
    collisionBranchVisibilityShapes: assetSummaries.reduce(
      (total, asset) => (
        total
        + (asset.summary.skippedVisibilityReasons?.['collision-branch-name'] ?? 0)
      ),
      0,
    ),
    skippedUntexturedShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.skippedUntexturedShapes,
      0,
    ),
    materialColoredShapes: assetSummaries.reduce(
      (total, asset) => total + (asset.summary.materialColoredShapes ?? 0),
      0,
    ),
    rawNifState: rawNifStateCensus,
    skippedEmptyShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.skippedEmptyShapes,
      0,
    ),
    failedMeshComponents: assetSummaries.reduce(
      (total, asset) => total + asset.summary.failedComponents,
      0,
    ),
    vertices: assetSummaries.reduce(
      (total, asset) => total + asset.summary.vertexCount,
      0,
    ),
    triangles: assetSummaries.reduce(
      (total, asset) => total + asset.summary.triangleCount,
      0,
    ),
    meshBytes: assetSummaries.reduce(
      (total, asset) => total + asset.meshBytes,
      0,
    ),
  };

  const packageEntries = Object.values(packages)
    .map(sourcePackageDescriptor)
    .sort((left, right) => left.key.localeCompare(right.key));

  const archive = {
    schema: ENVIRONMENT_ARCHIVE_SCHEMA,
    status: 'ready',
    source: ENVIRONMENT_SOURCE,
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    rawNifStateSchema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    rawNifStateCensus,
    category: ENVIRONMENT_MESH_CATEGORY,
    evidence: {
      layoutSource:
        '按 imports/gayax-client/map/tob 的 39 份固定 32B TOB、导入案卷 group0–3 的 48 份固定 28B GOB 组合，恢复现代六区的建筑/组合、type 3/4 独立散布物与经典植被布局；type6 按 noconvert.txt 分类为 portal/fire 诊断，type10 按 FUN_0057d7b0 解码为颜色/效果实体。',
      composition:
        '旧拆分区按 100–104→199、200–204→299、300–304→399、410→410、400–409→499、500–503→599 合并；旧区 bounds 仅用于来源核对，绝对客户端坐标统一按 20:1 转服务端世界。',
      meshSource:
        '直接解码 building.grs / objects.grs / specials.grs / trees.grs / grass.grs 中被建筑、GOB、type 3/4 散布物或植被引用的真实 NIF，并按 GOB 兄弟组件变换合成组合网格。',
      textureSource:
        '读取 NIF 贴图槽引用的真实 PNG，并按组件所属包优先解析；缺失时在建筑、物件、特殊、树与草 PNG 包中回退。含括号的源名生成确定性安全输出别名，并在网格与贴图清单保留 sourceFileName、sourceNifFileName 与 aliasStatus。',
      modelBoundary:
        '归档覆盖 TOB type 2 建筑、type 100–103 GOB 组合、type 3/4 独立散布物与 UseRealTree=false 的经典 type 0/1/7 植被；type6 与 type10 均不生成网格：type6 仅归档 noconvert portal/fire 映射，type10 归类为客户端颜色/效果实体且 renderable=false，SpeedTree/SPT 仍未生成放置资产。',
      transformBoundary:
        'GOB 每条 28B 记录均为 group 容器下的兄弟组件，独立应用自身位移/旋转/缩放，外层 TOB 实例施加整体位置与朝向；FUN_00582ed0 已闭合 TOB 建筑、GOB 组件与 type3/4 散布实例的旋转分支：flags=0 时仅用偏航矩阵 [[cos, sin], [-sin, cos]]，非零时角度=(flags&0xff)*π/2，bit15 清零采用 FUN_005bae90 的 X 轴旋转，bit15 置位采用 FUN_005baed0 的 Y 轴旋转，并由 FUN_005bb1f0 按 M_yaw×M_axis 合成；TOB 实例有效缩放按 transformB===0 ? 1 : ABS(transformB) 计算，原始 flags 与 transformB 均保留。其余 flags 位与碰撞、阴影、动画语义仍未验证。户外 NIF 经保 Y-up 的反射映射 (x,y,z)->(x,z,+y)，同步变换法线并反绕序补偿。',
      elevationBoundary:
        'TOB elevation 原始值及 /20 换算值均归档；普通 TOB type2 建筑与 GOB 组合按原客户端安装公式直接使用 elevation/20 作为权威平移，不做加载期地形采样；type4 坡度分支例外仍待闭合。',
      normalizationPolicy:
        '直接渲染的 TOB type2 建筑与 GOB 组合使用 preserve-origin 保留 NIF 源 pivot；散布与植被继续将最低点归零到 Y=0，并在运行时显式锚定地形。',
      rawNifState:
        '每个输出 primitive 在 rawNifState 中保留 component-local NIF 块号下的 NiStencilProperty 与 NiZBufferProperty 原字段；group 资产中的 58 个显式 stencil 与 2718 个 ZBuffer 可按 primitive 回读，缺失 stencil 保持 null 不补默认 descriptor。当前 GPU cull/depth/stencil 行为未改变，E182-R01–R04、R07、R08 继续 open。',
      untexturedShapesPolicy:
        '渲染阶段按 NiAVObject 位 0x0001 m_bAppCulled 与 collision/collsion/_col 分支名称过滤可见性，并以 NiMaterialProperty 材质色渲染；位 0 不再被称为碰撞代理，碰撞候选提取在 scene-collision 中单独按 m_ePropagate/nocollision 语义判定。',
      collisionCandidatePolicy:
        'E76/E77 A 级语义：NiAVObject +0x14 位 0 为 m_bAppCulled，位 1–3 为 m_ePropagate；NiStringExtraData 含 nocollision 时映射为 propagate=4，FUN_004a4cd0 仅按传播模式跳过而不按位 0 跳过。普通 TOB 记录进入空间树的候选链已闭合，但 XZ 凸包仍仅作候选诊断，不接入权威移动阻挡。',
      failedNifPolicy:
        '解析失败或无可见可渲染三角形的 NIF 不伪造模型；失败与组合内失败组件均落在 failures 中。',
      scatterBoundary:
        '散布物独立归档于 scatter.layoutsByZone，仅消费 type 3 objects 与 type 4 specials；越界与模型越表记录不进入可渲染场景列表。flags=0 与非零分支的 yaw×低位字节/bit15 轴旋转均按 FUN_00582ed0 闭合，rotationAuthoritative=true；collisionApplied=false 且 elevationAuthoritative=false。',
      type6Boundary:
        'type6 共 10 条，全部经 FUN_00583420 → FUN_005834d0 → FUN_00584670 解析到 noconvert.txt 中的 portal 模型；只输出诊断元数据，不生成可见门，也不改接既有不可见触发区。',
      type10Boundary:
        'type10 共 636 条；FUN_0056f0f0/FUN_0056f530 对该类型跳过模型表查找并直接调用 FUN_0057d7b0。三组 uint8×3 按 0.01 缩放，四个 f32 原值保留；归档为颜色/效果实体而非缺失网格。',
    },
    placementStatus: {
      source: 'client-tob-gob-tobjects-original-layout',
      assetOrigin: 'client-tob-gob-tobjects-original',
      originalLayoutRecovered: true,
      collisionApplied: false,
      terrainAnchoringRecommended: false,
      elevationAuthoritative: true,
      rotationAuthoritative: true,
    },
    coordinateSystem: {
      ...layout.coordinateSystem,
      source: 'nif-z-up-right-handed',
      target: 'webgl-y-up-right-handed',
      transform: '(x, y, z) -> (x, z, +y)',
      determinant: -1,
      winding: 'reversed-to-compensate-reflection',
      recommendedScale: ENVIRONMENT_WORLD_SCALE,
    },
    composition: layout.composition,
    summary,
    packages: packageEntries,
    inputs: {
      content: layout.inputs.content,
      modelTables: layout.inputs.modelTables,
      noconvertTable: layout.inputs.noconvertTable,
      groupTables: layout.inputs.groupTables,
      vegetation: vegetationLayout.inputs,
      tobFiles: layout.inputs.tobFiles,
      gobFiles: layout.inputs.gobFiles,
    },
    layoutsByZone: layout.layoutsByZone,
    outOfBoundsRecords: layout.outOfBoundsRecords,
    scatter: layout.scatter,
    type6Noconvert: layout.type6Noconvert,
    type10ColorEffects: layout.type10ColorEffects,
    models: layout.models,
    groups: layout.groups,
    vegetation: {
      schema: vegetationLayout.schema,
      status: vegetationLayout.status,
      source: vegetationLayout.source,
      useRealTree: vegetationLayout.useRealTree,
      coordinateSystem: vegetationLayout.coordinateSystem,
      summary: vegetationLayout.summary,
      inputs: vegetationLayout.inputs,
      models: vegetationLayout.models,
      referencedModelAssetIds: vegetationLayout.referencedModelAssetIds,
      layoutsByZone: vegetationLayout.layoutsByZone,
      summariesByZone: vegetationLayout.summariesByZone,
      unresolvedReferences: vegetationLayout.unresolvedReferences,
      boundaries: vegetationLayout.boundaries,
    },
    assets: assetSummaries,
    textures,
    failures: {
      unresolvedReferences: layout.unresolvedReferences,
      scatterUnresolvedReferences: layout.scatter.unresolvedReferences,
      vegetationUnresolvedReferences:
        vegetationLayout.unresolvedReferences,
      gobFailures: layout.gobFailures,
      meshFailures,
      scatterMeshFailures: scatterFailureAssets,
    },
    limitations: [
      '原始 TOB/GOB 坐标、变换字段与 flags 均保留；type 3/4 已进入独立 scatter 布局；type6 归档为 noconvert portal/fire 诊断；type10 归档为客户端颜色/效果实体，二者均不进入网格渲染布局。',
      '植被仅实现默认 UseRealTree=false 的经典树/草路径；type7 经反汇编证实的 ftol 查表转换，SPT/SpeedTree 路径与 268 个 DDS 贴图映射仍未实现。',
      'Zone 199 的 4 条 type0 id=41..44 越出 trees.txt，保留为 unresolved，不擅自映射到未列表的 tree_ch01.NIF。',
      '9 条建筑/组合记录位于现代区边界之外，保留在 outOfBoundsRecords 中但不进入 layoutsByZone 渲染列表。',
      `散布物另有 ${layout.scatter.outOfBoundsRecords.length} 条 type3 越界记录与 ${layout.scatter.unresolvedReferences.length} 条 type4 模型越表记录（id=${layout.scatter.summary.unresolvedModelIds.join(',')}），均不进入 scatter.layoutsByZone。`,
      `散布物引用的 ${layout.scatter.summary.referencedUniqueModelCount} 个模型中 ${scatterFailureAssets.length} 个 NIF 失败，影响 ${scatterFailedInstances} 条界内实例；失败模型不以占位模型替代，仍保留在布局中供诊断。`,
      '环境 NIF 解析已按原始布局补全 NiDirectionalLight、NiShadeProperty、NiPalette、NiGeomMorpherController 与 NiMorphData，并保持声明块数和块边界严格校验；ge_fire02.NIF 的可见三角形按真实 NiMaterialProperty 材质色恢复。',
      '环境 primitive 现在逐项保留 raw NIF stencil/ZBuffer；缺失 stencil 不补默认 descriptor，raw 状态当前只用于审计和消费者诊断，不改变 GPU cull/depth/stencil 可见行为，也不构成原版运行态或像素 parity。',
      'NIF 中 42,000+ 个子网格因 NiAVObject 位 0x0001（m_bAppCulled）或 collision/collsion/_col 渲染分支启发式不作为可见建筑几何渲染；这些计数只描述渲染可见性，不参与碰撞门控。',
      '静态碰撞诊断按 E76/E77 提取 m_ePropagate 非 4（含 nocollision→4）的 NIF 三角网格并接入空间候选索引；XZ 凸包投影仍是 C 级诊断模型，尚未接入权威移动碰撞、原版三角网扫掠或垂直平台层。普通 TOB type2 建筑与 GOB 组合使用源 pivot 与权威 elevation，type4 散布仍保留例外边界；GOB 与 TOB 散布物 flags 的低位字节与 bit15 旋转矩阵已按原版函数接入，其余标志位的碰撞/阴影/动画语义仍未解析。',
    ],
    rawLayoutsBySourceZone: layout.rawLayoutsBySourceZone,
  };

  const archiveBuffer = jsonBuffer(archive);
  const archiveTarget = path.join(
    outputProjectRoot,
    'imports',
    'gayax-environment.json',
  );
  writeBufferIfChanged(archiveTarget, archiveBuffer);
  const archiveSha256 = sha256(archiveBuffer);

  const manifest = {
    schema: ENVIRONMENT_ARCHIVE_SCHEMA,
    status: 'ready',
    source: ENVIRONMENT_SOURCE,
    packageFormat: ENVIRONMENT_MESH_PACKAGE_FORMAT,
    rawNifStateSchema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    rawNifStateCensus,
    placementStatus: archive.placementStatus,
    output: 'imports/gayax-environment.json',
    outputBytes: archiveBuffer.length,
    outputSha256: archiveSha256,
    manifest: 'imports/gayax-environment.manifest.json',
    summary,
    packages: packageEntries,
    scatter: {
      schema: layout.scatter.schema,
      status: layout.scatter.status,
      source: layout.scatter.source,
      placementStatus: layout.scatter.placementStatus,
      summary: layout.scatter.summary,
      referencedModelAssetIds: layout.scatter.referencedModelAssetIds,
      boundaries: layout.scatter.boundaries,
    },
    type6Noconvert: {
      schema: layout.type6Noconvert.schema,
      status: layout.type6Noconvert.status,
      classification: layout.type6Noconvert.classification,
      renderable: layout.type6Noconvert.renderable,
      visibleGateGenerated: layout.type6Noconvert.visibleGateGenerated,
      preserveExistingInvisibleTriggerZones:
        layout.type6Noconvert.preserveExistingInvisibleTriggerZones,
      recordCount: layout.type6Noconvert.recordCount,
      modernSourceRecordCount:
        layout.type6Noconvert.modernSourceRecordCount,
      nonModernSourceRecordCount:
        layout.type6Noconvert.nonModernSourceRecordCount,
      bySourceZone: layout.type6Noconvert.bySourceZone,
      byKind: layout.type6Noconvert.byKind,
      byModelName: layout.type6Noconvert.byModelName,
      modelTable: layout.type6Noconvert.modelTable,
      clientDispatch: layout.type6Noconvert.clientDispatch,
      boundaries: layout.type6Noconvert.boundaries,
    },
    type10ColorEffects: {
      schema: layout.type10ColorEffects.schema,
      status: layout.type10ColorEffects.status,
      classification: layout.type10ColorEffects.classification,
      renderable: layout.type10ColorEffects.renderable,
      modelBound: layout.type10ColorEffects.modelBound,
      meshGap: layout.type10ColorEffects.meshGap,
      recordCount: layout.type10ColorEffects.recordCount,
      modernSourceRecordCount:
        layout.type10ColorEffects.modernSourceRecordCount,
      nonModernSourceRecordCount:
        layout.type10ColorEffects.nonModernSourceRecordCount,
      bySourceZone: layout.type10ColorEffects.bySourceZone,
      fieldSchema: layout.type10ColorEffects.fieldSchema,
      clientDispatch: layout.type10ColorEffects.clientDispatch,
      boundaries: layout.type10ColorEffects.boundaries,
    },
    sourceInputs: {
      content: layout.inputs.content,
      modelTables: layout.inputs.modelTables,
      noconvertTable: layout.inputs.noconvertTable,
      groupTables: layout.inputs.groupTables,
      vegetation: vegetationLayout.inputs,
      tobFileCount: layout.inputs.tobFiles.length,
      gobFileCount: layout.inputs.gobFiles.length,
    },
    failures: {
      unresolvedReferences: layout.unresolvedReferences.length,
      scatterUnresolvedReferences:
        layout.scatter.unresolvedReferences.length,
      scatterOutOfBoundsRecords:
        layout.scatter.outOfBoundsRecords.length,
      vegetationUnresolvedReferences:
        vegetationLayout.unresolvedReferences.length,
      gobFailures: layout.gobFailures.length,
      meshFailures: meshFailures.length,
      scatterFailedModelAssets: scatterFailureAssets.length,
      scatterFailedInstances,
    },
  };
  const manifestBuffer = jsonBuffer(manifest);
  const manifestTarget = path.join(
    outputProjectRoot,
    'imports',
    'gayax-environment.manifest.json',
  );
  writeBufferIfChanged(manifestTarget, manifestBuffer);

  return {
    archive,
    manifest,
    archiveBytes: archiveBuffer,
    manifestBytes: manifestBuffer,
    archiveSha256,
    manifestSha256: sha256(manifestBuffer),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = importEnvironment(parseArgs(process.argv.slice(2)));
  const { summary, output } = result.manifest;
  console.log(
    `已导入环境布局 ${summary.modernZones} 区 / ${summary.modernBuildingRecordsInBounds} 条建筑实例、`
      + `模型 ${summary.modelAssets} 个 + 散布新增模型 ${summary.scatterOnlyAssets} 个 + `
      + `GOB 组合 ${summary.groupAssets} 个 + 植被 ${summary.vegetationAssets} 个、`
      + `贴图 ${summary.textures} 张；输出 ${summary.outputShapes} 子网格 / `
      + `${summary.vertices} 顶点 / ${summary.triangles} 三角形，渲染隐藏子网格 `
      + `${summary.skippedVisibilityShapes} 个、可见无贴图子网格 `
      + `${summary.skippedUntexturedShapes} 个，保留材质色子网格 `
      + `${summary.materialColoredShapes} 个。`,
  );
  console.log(
    `建筑越界 ${summary.modernBuildingRecordsOutOfBounds} 条；散布可映射 `
      + `${summary.scatterMappedRecords} 条（越界 ${summary.scatterOutOfBoundsRecords} / `
      + `未决 ${summary.scatterUnresolvedReferences}，可绘制 ${summary.scatterDrawableInstances}）、`
      + `失败模型 ${summary.failedMeshAssets} 个；type10 颜色/效果实体 `
      + `${summary.type10ColorEffectRecords} 条；type6 noconvert 诊断 `
      + `${summary.type6NoconvertRecords} 条；group raw NIF 状态 `
      + `${summary.rawNifState.groupAssets.explicitStencilPrimitives} 显式 stencil / `
      + `${summary.rawNifState.groupAssets.zBufferPrimitives} ZBuffer primitive；`
      + `归档 ${output}（${result.archiveBytes.length} 字节，${result.archiveSha256}）。`,
  );
}
