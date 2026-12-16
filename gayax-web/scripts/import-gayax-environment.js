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
    ...layout.models.map((model) => ({ model, role: 'model' })),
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
          layoutBindingStatus: 'bound-modern-tob-or-gob-component',
          modelType: model.type,
          tableKey: model.tableKey,
          modelIds: model.modelIds,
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
        includeUntexturedMaterials: role === 'vegetation',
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
            'root-transform-multiplied-by-component-local-transform-inferred',
          gobFlagsSemantics: 'unresolved-preserved-with-raw-transform',
          componentLoadAudit: componentMetadata,
        },
        components,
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
  const summary = {
    ...layout.summary,
    assets: assetSummaries.length,
    modelAssets: assetSummaries.filter((asset) => asset.role === 'model').length,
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
    textures: textures.length,
    outputShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.outputShapes,
      0,
    ),
    sourceShapes: assetSummaries.reduce(
      (total, asset) => total + asset.summary.sourceShapes,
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
        '按 imports/gayax-client/map/tob 的 39 份固定 32B TOB 与导入案卷 group0–3 的 48 份固定 28B GOB 组合真实静态建筑与植被布局。',
      composition:
        '旧拆分区按 100–104→199、200–204→299、301–304→399、410→410、400–409→499、500–503→599 合并；旧区 bounds 仅用于来源核对，绝对客户端坐标统一按 20:1 转服务端世界。',
      meshSource:
        '直接解码 building.grs / objects.grs / specials.grs / trees.grs / grass.grs 中 TOB/GOB 引用的真实 NIF，并按根组件变换合成 GOB 组合网格。',
      textureSource:
        '读取 NIF 贴图槽引用的真实 PNG，并按组件所属包优先解析；缺失时在建筑、物件、特殊、树与草 PNG 包中回退。',
      modelBoundary:
        '渲染资产覆盖 TOB type 2 建筑、type 100–103 GOB 组合与 UseRealTree=false 的经典 type 0/1/7 植被；TOB type 3/4/6/10 与 SpeedTree/SPT 仍未生成放置资产。',
      transformBoundary:
        'GOB 根变换乘以组件局部位移/偏航/缩放为当前可验证的组合约定；非零 TOB/GOB flags 原样保留且不声称已解释其碰撞、阴影或动画语义。',
      elevationBoundary:
        'TOB elevation 原始值及 /20 换算值均归档；缺失原版落位证据时不作为权威高度，渲染应优先贴合真实地形。',
      normalizationPolicy:
        '单体保留 XZ 根原点并将最低点归零到 Y=0；GOB 组合保留根 XZ 与组件相对布局后整体最低点归零。',
      untexturedShapesPolicy:
        '建筑保持无贴图子网格显式跳过；经典树/草保留带 NiMaterialProperty 的无贴图几何，并以真实材质色渲染。',
      failedNifPolicy:
        '解析失败或无带贴图三角形的 NIF 不伪造模型；失败与组合内失败组件均落在 failures 中。',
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
      source: 'nif-z-up-right-handed',
      target: 'webgl-y-up-right-handed',
      transform: '(x, y, z) -> (x, z, -y)',
      determinant: 1,
      ...layout.coordinateSystem,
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
      vegetationUnresolvedReferences:
        vegetationLayout.unresolvedReferences,
      gobFailures: layout.gobFailures,
      meshFailures,
    },
    limitations: [
      '原始 TOB/GOB 坐标、变换字段与 flags 均保留；TOB type 3/4/6/10 仍不包含在本轮渲染资产内。',
      '植被仅实现默认 UseRealTree=false 的经典树/草路径；type7 经反汇编证实的 ftol 查表转换，SPT/SpeedTree 路径与 268 个 DDS 贴图映射仍未实现。',
      'Zone 199 的 4 条 type0 id=41..44 越出 trees.txt，保留为 unresolved，不擅自映射到未列表的 tree_ch01.NIF。',
      '9 条建筑/组合记录位于现代区边界之外，保留在 outOfBoundsRecords 中但不进入 layoutsByZone 渲染列表。',
      '1 个 NIF（ge_partizan02.NIF）因 NiDirectionalLight 引用未受当前解析器支持而失败，1 个 NIF（ge_fire02.NIF）仅含粒子/无基础贴图三角形而失败；均未以占位模型替代。',
      '原始场景无碰撞体归档，本资产集合不启用碰撞；渲染仍需由世界层执行地形锚定与可见性裁剪。',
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
      vegetationUnresolvedReferences:
        vegetationLayout.unresolvedReferences.length,
      gobFailures: layout.gobFailures.length,
      meshFailures: meshFailures.length,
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
    `已导入环境布局 ${summary.modernZones} 区 / ${summary.modernBuildingRecordsInBounds} 条实例、`
      + `模型 ${summary.modelAssets} 个 + GOB 组合 ${summary.groupAssets} 个 + `
      + `植被 ${summary.vegetationAssets} 个、`
      + `贴图 ${summary.textures} 张；输出 ${summary.outputShapes} 子网格 / `
      + `${summary.vertices} 顶点 / ${summary.triangles} 三角形，跳过无贴图子网格 `
      + `${summary.skippedUntexturedShapes} 个，保留材质色子网格 `
      + `${summary.materialColoredShapes} 个。`,
  );
  console.log(
    `越界布局 ${summary.modernBuildingRecordsOutOfBounds} 条；失败资产 `
      + `${summary.failedModelAssets + summary.failedGroupAssets} 个；`
      + `归档 ${output}（${result.archiveBytes.length} 字节，${result.archiveSha256}）。`,
  );
}
