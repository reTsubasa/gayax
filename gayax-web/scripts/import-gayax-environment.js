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
    url: texture.url,
    width: texture.width,
    height: texture.height,
    bytes: texture.bytes,
    sha256: texture.sha256,
  };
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
  const materializeTexture = (preferredPackageKey, fileName) => {
    const normalized = String(fileName ?? '').trim().toLowerCase();
    if (
      !/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalized)
      || normalized.includes('..')
    ) {
      throw new RangeError(`环境贴图文件名无效：${fileName}`);
    }
    const cacheKey = `${preferredPackageKey}:${normalized}`;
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
        ? normalized
        : `${selected.packageKey.toLowerCase()}__${normalized}`;
    const header = parsePngHeader(selected.decoded);
    const relativeOutput =
      `imports/gayax-environment-assets/textures/${outputFileName}`;
    const descriptor = {
      kind: 'environment',
      id: outputFileName.replace(/\.png$/i, ''),
      fileName: outputFileName,
      sourceFileName: normalized,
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
      const mesh = buildEnvironmentMeshPackage({
        assetId: model.assetId,
        displayName: model.entryName,
        kind: model.kind,
        entryName: source.entry.name,
        sourcePackage: model.packageKey,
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
        resolveTexture: (fileName) => (
          materializeTexture(model.texturePackageKey, fileName)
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
          return materializeTexture(preferred, fileName);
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
    skippedCollisionShapes: assetSummaries.reduce(
      (total, asset) => total + (asset.summary.skippedCollisionShapes ?? 0),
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
    category: ENVIRONMENT_MESH_CATEGORY,
    evidence: {
      layoutSource:
        '按 imports/gayax-client/map/tob 的 39 份固定 32B TOB、导入案卷 group0–3 的 48 份固定 28B GOB 组合，恢复现代六区的建筑/组合、type 3/4 独立散布物与经典植被布局；type 10 仅保留完整原始字节。',
      composition:
        '旧拆分区按 100–104→199、200–204→299、300–304→399、410→410、400–409→499、500–503→599 合并；旧区 bounds 仅用于来源核对，绝对客户端坐标统一按 20:1 转服务端世界。',
      meshSource:
        '直接解码 building.grs / objects.grs / specials.grs / trees.grs / grass.grs 中被建筑、GOB、type 3/4 散布物或植被引用的真实 NIF，并按 GOB 兄弟组件变换合成组合网格。',
      textureSource:
        '读取 NIF 贴图槽引用的真实 PNG，并按组件所属包优先解析；缺失时在建筑、物件、特殊、树与草 PNG 包中回退。',
      modelBoundary:
        '归档覆盖 TOB type 2 建筑、type 100–103 GOB 组合、type 3/4 独立散布物与 UseRealTree=false 的经典 type 0/1/7 植被；type 6、type 10 与 SpeedTree/SPT 未生成放置资产，type 10 原始记录单独隔离且 renderable=false。',
      transformBoundary:
        'GOB 每条 28B 记录均为 group 容器下的兄弟组件，独立应用自身位移/旋转/缩放，外层 TOB 实例施加整体位置与朝向；FUN_00582ed0 已闭合旋转分支：flags=0 时仅用偏航矩阵 [[cos, sin], [-sin, cos]]，非零时角度=(flags&0xff)*π/2，bit15 清零采用 FUN_005bae90 的 X 轴旋转，bit15 置位采用 FUN_005baed0 的 Y 轴旋转，并由 FUN_005bb1f0 按 M_yaw×M_axis 合成；其余 flags 位与碰撞、阴影、动画语义仍未验证。户外 NIF 经保 Y-up 的反射映射 (x,y,z)->(x,z,+y)，同步变换法线并反绕序补偿。TOB 散布物记录仍原样保留 flags 并标记 rotationBranchStatus=unresolved，不声称其旋转分支已闭合。',
      elevationBoundary:
        'TOB elevation 原始值及 /20 换算值均归档；缺失原版落位证据时不作为权威高度，渲染应优先贴合真实地形。',
      normalizationPolicy:
        '单体保留 XZ 根原点并将最低点归零到 Y=0；GOB 组合保留 group 实例 XZ 原点与各兄弟组件相对布局后整体最低点归零。',
      untexturedShapesPolicy:
        'NiAVObject 位 0x0001 与 collision/collsion/_col 分支的碰撞/占位代理显式跳过；建筑、散布物与经典树/草中位于可见非碰撞分支且带 NiMaterialProperty 的真实几何统一以材质色渲染。',
      failedNifPolicy:
        '解析失败或无可见可渲染三角形的 NIF 不伪造模型；失败与组合内失败组件均落在 failures 中。',
      scatterBoundary:
        '散布物独立归档于 scatter.layoutsByZone，仅消费 type 3 objects 与 type 4 specials；越界、模型越表与 type 10 未决记录不进入可渲染场景列表。collisionApplied=false 且 elevationAuthoritative=false。',
    },
    placementStatus: {
      source: 'client-tob-gob-tobjects-original-layout',
      assetOrigin: 'client-tob-gob-tobjects-original',
      originalLayoutRecovered: true,
      collisionApplied: false,
      terrainAnchoringRecommended: true,
      elevationAuthoritative: false,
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
      groupTables: layout.inputs.groupTables,
      vegetation: vegetationLayout.inputs,
      tobFiles: layout.inputs.tobFiles,
      gobFiles: layout.inputs.gobFiles,
    },
    layoutsByZone: layout.layoutsByZone,
    outOfBoundsRecords: layout.outOfBoundsRecords,
    scatter: layout.scatter,
    unresolvedType10: layout.unresolvedType10,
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
      '原始 TOB/GOB 坐标、变换字段与 flags 均保留；type 3/4 已进入独立 scatter 布局，type 6 与 type 10 不进入渲染布局；type 10 的 636 条记录仅保留头字段与 32 字节 rawHex。',
      '植被仅实现默认 UseRealTree=false 的经典树/草路径；type7 经反汇编证实的 ftol 查表转换，SPT/SpeedTree 路径与 268 个 DDS 贴图映射仍未实现。',
      'Zone 199 的 4 条 type0 id=41..44 越出 trees.txt，保留为 unresolved，不擅自映射到未列表的 tree_ch01.NIF。',
      '9 条建筑/组合记录位于现代区边界之外，保留在 outOfBoundsRecords 中但不进入 layoutsByZone 渲染列表。',
      `散布物另有 ${layout.scatter.outOfBoundsRecords.length} 条 type3 越界记录与 ${layout.scatter.unresolvedReferences.length} 条 type4 模型越表记录（id=${layout.scatter.summary.unresolvedModelIds.join(',')}），均不进入 scatter.layoutsByZone。`,
      `散布物引用的 ${layout.scatter.summary.referencedUniqueModelCount} 个模型中 ${scatterFailureAssets.length} 个 NIF 失败，影响 ${scatterFailedInstances} 条界内实例；失败模型不以占位模型替代，仍保留在布局中供诊断。`,
      '建筑/组合路径中 ge_partizan02.NIF 因 NiDirectionalLight 引用未受当前解析器支持而失败；ge_fire02.NIF 的唯一可见三角形位于普通场景分支且带 NiMaterialProperty，现已按真实材质色恢复。',
      'NIF 中 42,000+ 个无贴图子网格属于带 0x0001 NiAVObject 标记或 collision/collsion/_col 分支的碰撞/占位代理，不作为可见建筑几何渲染；其计数与原因单独归档。',
      '原始场景无碰撞体归档；GOB flags 的低位字节与 bit15 旋转矩阵已按原版函数接入，其余标志位及 TOB 散布物 flags 的旋转分支语义仍未解析；本资产集合不启用碰撞或权威高度，渲染仍需由世界层执行地形锚定与可见性裁剪。',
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
    unresolvedType10: {
      schema: layout.unresolvedType10.schema,
      status: layout.unresolvedType10.status,
      renderable: layout.unresolvedType10.renderable,
      recordCount: layout.unresolvedType10.recordCount,
      modernSourceRecordCount:
        layout.unresolvedType10.modernSourceRecordCount,
      nonModernSourceRecordCount:
        layout.unresolvedType10.nonModernSourceRecordCount,
      bySourceZone: layout.unresolvedType10.bySourceZone,
    },
    sourceInputs: {
      content: layout.inputs.content,
      modelTables: layout.inputs.modelTables,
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
      type10UnresolvedRecords: layout.unresolvedType10.recordCount,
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
      + `${summary.vertices} 顶点 / ${summary.triangles} 三角形，跳过碰撞/占位子网格 `
      + `${summary.skippedCollisionShapes} 个、可见无贴图子网格 `
      + `${summary.skippedUntexturedShapes} 个，保留材质色子网格 `
      + `${summary.materialColoredShapes} 个。`,
  );
  console.log(
    `建筑越界 ${summary.modernBuildingRecordsOutOfBounds} 条；散布可映射 `
      + `${summary.scatterMappedRecords} 条（越界 ${summary.scatterOutOfBoundsRecords} / `
      + `未决 ${summary.scatterUnresolvedReferences}，可绘制 ${summary.scatterDrawableInstances}）、`
      + `失败模型 ${summary.failedMeshAssets} 个；type10 原始保护 `
      + `${summary.type10UnresolvedRecords} 条；`
      + `归档 ${output}（${result.archiveBytes.length} 字节，${result.archiveSha256}）。`,
  );
}
