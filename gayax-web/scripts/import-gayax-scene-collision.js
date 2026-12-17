#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildSceneCollisionBundle,
  extractCollisionTemplateFromNif,
  mergeCollisionTemplates,
} from '../src/scene-collision.js';
import {
  collectSceneLods,
  identityMatrix4,
  parseNif,
} from '../src/nif-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from '../src/environment-mesh.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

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
const defaultArchivePath = path.join(
  projectRoot,
  'imports',
  'gayax-environment.json',
);
const defaultOutputPath = path.join(
  projectRoot,
  'imports',
  'gayax-scene-collision.json',
);

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function basenameLower(value) {
  return String(value ?? '').replaceAll('\\', '/').split('/').pop().toLowerCase();
}

function buildSourceDescriptors(archive) {
  const descriptors = new Map();
  for (const model of archive.models ?? []) {
    if (!model?.assetId) continue;
    descriptors.set(model.assetId, {
      assetId: model.assetId,
      kind: model.kind,
      sourceType: 'model',
      components: [{
        componentIndex: 0,
        componentLabel: model.entryName ?? model.fileName ?? model.assetId,
        matrix: identityMatrix4(),
        model,
      }],
    });
  }
  for (const model of archive.vegetation?.models ?? []) {
    if (!model?.assetId) continue;
    descriptors.set(model.assetId, {
      assetId: model.assetId,
      kind: `vegetation-${model.kind ?? 'unknown'}`,
      sourceType: 'vegetation-model',
      components: [{
        componentIndex: 0,
        componentLabel: model.entryName ?? model.fileName ?? model.assetId,
        matrix: identityMatrix4(),
        model,
      }],
    });
  }
  for (const group of archive.groups ?? []) {
    if (!group?.assetId) continue;
    descriptors.set(group.assetId, {
      assetId: group.assetId,
      kind: 'building-group',
      sourceType: 'gob-group',
      groupTableKey: group.groupTableKey,
      components: (group.components ?? []).map((component) => ({
        componentIndex: component.componentIndex,
        componentLabel:
          `${component.type}:${component.id}:${component.componentIndex}`,
        matrix: Array.isArray(component.localMatrix)
          && component.localMatrix.length === 16
          ? [...component.localMatrix]
          : identityMatrix4(),
        model: component.model ?? null,
      })),
    });
  }
  return descriptors;
}

function buildClientSourceLoader({ clientDir, archive }) {
  const packages = new Map(
    (archive.packages ?? []).map((descriptor) => [descriptor.key, descriptor]),
  );
  const packageCache = new Map();
  const parsedNifCache = new Map();
  const keyStream = createKeyStream();

  function loadPackage(packageKey) {
    if (packageCache.has(packageKey)) return packageCache.get(packageKey);
    const descriptor = packages.get(packageKey);
    if (!descriptor?.path) {
      throw new Error(`环境归档缺少几何包元数据：${packageKey}`);
    }
    const filePath = path.resolve(clientDir, descriptor.path);
    const { buffer, index } = readGrsFile(filePath);
    const entriesByName = new Map();
    for (const entry of index.entries) {
      const key = basenameLower(entry.name);
      if (!entriesByName.has(key)) entriesByName.set(key, entry);
    }
    const record = {
      descriptor,
      filePath,
      buffer,
      index,
      entriesByName,
    };
    packageCache.set(packageKey, record);
    return record;
  }

  function loadParsedModel(model) {
    const packageKey = model?.packageKey;
    const normalizedEntryName = model?.normalizedEntryName
      ?? basenameLower(model?.entryName);
    const cacheKey = `${packageKey}:${normalizedEntryName}`;
    if (parsedNifCache.has(cacheKey)) return parsedNifCache.get(cacheKey);
    const pkg = loadPackage(packageKey);
    const entry = pkg.entriesByName.get(normalizedEntryName);
    if (!entry) {
      throw new Error(
        `几何包 ${packageKey} 缺少碰撞源条目 ${normalizedEntryName}`,
      );
    }
    const decoded = decodeGrsResource(
      pkg.buffer,
      pkg.index,
      entry,
      keyStream,
    );
    const parsed = parseNif(decoded, {
      extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    });
    const record = {
      parsed,
      bytes: decoded.length,
      entryName: entry.name,
      packageKey,
      normalizedEntryName,
      lodCount: collectSceneLods(parsed).length,
    };
    parsedNifCache.set(cacheKey, record);
    return record;
  }

  return {
    loadParsedModel,
    packageCache,
    parsedNifCache,
  };
}

function loadAssetNormalization(asset, normalizationCache) {
  if (!asset) return [0, 0, 0];
  if (normalizationCache.has(asset.id)) {
    return normalizationCache.get(asset.id);
  }
  let translation = [0, 0, 0];
  if (asset.meshPath) {
    const meshPath = path.resolve(projectRoot, asset.meshPath);
    if (fs.existsSync(meshPath)) {
      const mesh = readJson(meshPath);
      const candidate = mesh?.coordinateSystem?.normalization?.translation;
      if (Array.isArray(candidate) && candidate.length >= 3) {
        translation = candidate.slice(0, 3).map((value) => finiteNumber(value, 0));
      }
    }
  }
  normalizationCache.set(asset.id, translation);
  return translation;
}

function collectReferencedAssetIds(archive, zoneIds) {
  const result = new Set();
  for (const zoneKey of zoneIds) {
    const layoutGroups = [
      archive.layoutsByZone?.[zoneKey],
      archive.scatter?.layoutsByZone?.[zoneKey],
      archive.vegetation?.layoutsByZone?.[zoneKey],
    ];
    for (const layout of layoutGroups) {
      for (const record of layout?.records ?? []) {
        const assetId = String(record?.assetId ?? '').trim().toLowerCase();
        if (assetId) result.add(assetId);
      }
    }
  }
  return result;
}

function buildAssetTemplate({
  assetId,
  descriptor,
  asset,
  loader,
  normalization,
}) {
  const componentTemplates = [];
  const failures = [];
  for (const component of descriptor?.components ?? []) {
    if (!component.model) {
      failures.push({
        componentIndex: component.componentIndex,
        componentLabel: component.componentLabel,
        code: 'SOURCE_MODEL_MISSING',
        message: 'GOB 组件没有已解析模型引用',
      });
      continue;
    }
    try {
      const parsedRecord = loader.loadParsedModel(component.model);
      const template = extractCollisionTemplateFromNif(null, {
        assetId,
        componentIndex: component.componentIndex,
        componentLabel: component.componentLabel,
        componentMatrix: component.matrix,
        normalizationTranslation: normalization,
        parsed: parsedRecord.parsed,
      });
      componentTemplates.push({
        ...template,
        source: {
          packageKey: parsedRecord.packageKey,
          normalizedEntryName: parsedRecord.normalizedEntryName,
          entryName: parsedRecord.entryName,
          bytes: parsedRecord.bytes,
          lodCount: parsedRecord.lodCount,
        },
      });
    } catch (error) {
      failures.push({
        componentIndex: component.componentIndex,
        componentLabel: component.componentLabel,
        code: error?.code ?? 'COLLISION_SOURCE_LOAD_FAILED',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const merged = mergeCollisionTemplates(assetId, componentTemplates);
  return {
    ...merged,
    kind: asset?.kind ?? descriptor?.kind ?? null,
    recommendedScale: finiteNumber(asset?.recommendedScale, 0.05),
    normalizationTranslation: normalization,
    sourceType: descriptor?.sourceType ?? null,
    groupTableKey: descriptor?.groupTableKey ?? null,
    failures,
  };
}

export function buildSceneCollisionBundleFromClient({
  clientDir = defaultClient,
  archivePath = defaultArchivePath,
  zoneIds = null,
} = {}) {
  const archive = readJson(archivePath);
  const requestedZoneIds = Array.isArray(zoneIds) && zoneIds.length > 0
    ? zoneIds.map((zoneId) => String(zoneId))
    : Object.keys(archive.layoutsByZone ?? {}).sort(
      (left, right) => Number(left) - Number(right),
    );
  const sourceDescriptors = buildSourceDescriptors(archive);
  const assetsById = new Map(
    (archive.assets ?? []).map((asset) => [asset.id, asset]),
  );
  const referencedAssetIds = collectReferencedAssetIds(
    archive,
    requestedZoneIds,
  );
  const loader = buildClientSourceLoader({ clientDir, archive });
  const normalizationCache = new Map();
  const templatesById = new Map();
  const extractionErrors = [];

  for (const assetId of [...referencedAssetIds].sort()) {
    const descriptor = sourceDescriptors.get(assetId);
    if (!descriptor) {
      extractionErrors.push({
        assetId,
        code: 'SOURCE_DESCRIPTOR_MISSING',
        message: '环境归档资产没有可追溯的 NIF/GOB 来源描述',
      });
      continue;
    }
    const asset = assetsById.get(assetId) ?? null;
    const normalization = loadAssetNormalization(asset, normalizationCache);
    try {
      templatesById.set(assetId, buildAssetTemplate({
        assetId,
        descriptor,
        asset,
        loader,
        normalization,
      }));
    } catch (error) {
      extractionErrors.push({
        assetId,
        code: error?.code ?? 'COLLISION_TEMPLATE_FAILED',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const mismatches = [];
  let comparedAssetCount = 0;
  let matchedAssetCount = 0;
  for (const [assetId, template] of templatesById) {
    const sourceShapeCount = assetsById.get(assetId)?.summary?.sourceShapes;
    if (!Number.isInteger(sourceShapeCount)) continue;
    comparedAssetCount += 1;
    if (sourceShapeCount === template.classifiedShapeCount) {
      matchedAssetCount += 1;
      continue;
    }
    mismatches.push({
      assetId,
      inventoryShapeCount: sourceShapeCount,
      extractedClassifiedShapeCount: template.classifiedShapeCount,
      usableShapeCount: template.usableShapeCount,
      skippedShapeCount: template.skippedShapeCount,
      difference: template.classifiedShapeCount - sourceShapeCount,
    });
  }
  const bundle = buildSceneCollisionBundle({
    archive,
    assetTemplates: templatesById,
    zoneIds: requestedZoneIds,
    inventoryAudit: {
      comparedAssetCount,
      matchedAssetCount,
      mismatchedAssetCount: mismatches.length,
      mismatches,
      extractionErrorCount: extractionErrors.length,
      extractionErrors,
    },
  });
  return {
    ...bundle,
    source: {
      archive: path.relative(projectRoot, archivePath).replaceAll('\\', '/'),
      clientDir,
      packagesLoaded: loader.packageCache.size,
      nifEntriesParsed: loader.parsedNifCache.size,
    },
  };
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  let archivePath = defaultArchivePath;
  let outputPath = defaultOutputPath;
  let summaryOnly = false;
  const zoneIds = [];

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--archive' && argv[index + 1]) {
      archivePath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--output' && argv[index + 1]) {
      outputPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--summary-only') {
      summaryOnly = true;
    } else if (argument === '--zone' && argv[index + 1]) {
      zoneIds.push(String(argv[index + 1]));
      index += 1;
    } else if (argument === '--zones' && argv[index + 1]) {
      zoneIds.push(
        ...String(argv[index + 1]).split(',').map((value) => value.trim()),
      );
      index += 1;
    }
  }
  return {
    clientDir,
    archivePath,
    outputPath,
    summaryOnly,
    zoneIds: zoneIds.filter(Boolean),
  };
}

function formatSummary(bundle) {
  const summary = bundle.summary;
  return [
    '场景碰撞候选提取完成',
    `zones=${summary.zones}`,
    `instances=${summary.instanceCount}/${summary.candidateInstanceCount}`,
    `assets=${summary.collisionAssetCount}`,
    `classifiedShapes=${summary.classifiedShapeCount}`,
    `usableShapes=${summary.usableShapeCount}`,
    `triangles=${summary.triangleCount}`,
    `inventoryMatched=${summary.inventoryMatchedAssetCount}`,
    `inventoryMismatched=${summary.inventoryMismatchedAssetCount}`,
    `extractionErrors=${bundle.inventoryAudit?.extractionErrorCount ?? 0}`,
    `status=${bundle.status}`,
    `authority=${bundle.candidateIndexPolicy?.authority ?? 'unknown'}`,
    `packagesLoaded=${bundle.source?.packagesLoaded ?? 0}`,
    `nifEntriesParsed=${bundle.source?.nifEntriesParsed ?? 0}`,
  ].join('\n');
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const bundle = buildSceneCollisionBundleFromClient({
    clientDir: options.clientDir,
    archivePath: options.archivePath,
    zoneIds: options.zoneIds,
  });
  if (!options.summaryOnly) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(
      options.outputPath,
      `${JSON.stringify(bundle, null, 2)}\n`,
    );
  }
  console.log(formatSummary(bundle));
  if (!options.summaryOnly) {
    console.log(
      `output=${path.relative(process.cwd(), options.outputPath).replaceAll('\\', '/')}`,
    );
  }
  if ((bundle.inventoryAudit?.mismatchedAssetCount ?? 0) > 0) {
    for (const mismatch of bundle.inventoryAudit.mismatches.slice(0, 20)) {
      console.log(
        `inventory-mismatch ${mismatch.assetId}: `
        + `${mismatch.inventoryShapeCount} != ${mismatch.extractedClassifiedShapeCount}`,
      );
    }
    process.exitCode = 2;
  }
  if ((bundle.inventoryAudit?.extractionErrorCount ?? 0) > 0) {
    for (const error of bundle.inventoryAudit.extractionErrors.slice(0, 20)) {
      console.log(
        `extraction-error ${error.assetId}: ${error.code} ${error.message}`,
      );
    }
    process.exitCode = 2;
  }
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
