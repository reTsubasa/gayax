#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import {
  VILLAGE_PROP_ASSET_SPECS,
  VILLAGE_PROP_SOURCE_PACKAGES,
} from '../src/village-prop-catalog.js';
import {
  VILLAGE_PROP_ASSET_ORIGIN,
  VILLAGE_PROP_JOIN_STATUS,
  VILLAGE_PROP_PACKAGE_FORMAT,
  VILLAGE_PROP_PLACEMENT_SOURCE,
  buildVillagePropMeshPackage,
} from '../src/village-prop-mesh.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

const PACKAGE_SPECS = VILLAGE_PROP_SOURCE_PACKAGES;
const ASSET_SPECS = VILLAGE_PROP_ASSET_SPECS;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath, basePath = projectRoot) {
  return path.relative(basePath, filePath).replaceAll('\\', '/');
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

function loadPackage(clientDir, key) {
  const spec = PACKAGE_SPECS[key];
  if (!spec) throw new Error(`未知 TObjects GRS 包：${key}`);
  const filePath = path.join(clientDir, spec.relativePath);
  const buffer = fs.readFileSync(filePath);
  const { index } = readGrsFile(filePath);
  return {
    spec,
    buffer,
    index,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function findEntry(index, entryName) {
  const lower = String(entryName).toLowerCase();
  return index.entries.find((entry) => entry.name.toLowerCase() === lower)
    ?? index.entries.find(
      (entry) => entry.name.split('/').pop().toLowerCase() === lower.split('/').pop(),
    )
    ?? null;
}

function decodePackageEntry(pkg, entryName) {
  const entry = findEntry(pkg.index, entryName);
  if (!entry) {
    const error = new Error(`${pkg.spec.key} 包缺少条目 ${entryName}`);
    error.code = 'VILLAGE_PROP_SOURCE_ENTRY_MISSING';
    throw error;
  }
  const decoded = decodeGrsResource(
    pkg.buffer,
    pkg.index,
    entry,
    createKeyStream(),
  );
  return { entry, decoded, sha256: sha256(decoded) };
}

export function importVillageProps({
  clientDir = defaultClient,
  outputProjectRoot = projectRoot,
} = {}) {
  const packageCache = new Map();
  const textureCache = new Map();

  const getPackage = (key) => {
    if (!packageCache.has(key)) {
      packageCache.set(key, loadPackage(clientDir, key));
    }
    return packageCache.get(key);
  };

  const materializeTexture = (texturePackageKey, fileName) => {
    const normalizedFileName = String(fileName).trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalizedFileName)) {
      throw new RangeError(`陈设贴图文件名无效：${fileName}`);
    }
    const cacheKey = `${texturePackageKey}:${normalizedFileName}`;
    if (textureCache.has(cacheKey)) {
      return textureCache.get(cacheKey);
    }
    const pkg = getPackage(texturePackageKey);
    const { entry, decoded, sha256: digest } = decodePackageEntry(
      pkg,
      `/${normalizedFileName}`,
    );
    const header = parsePngHeader(decoded);
    const relativePath =
      `imports/gayax-village-props/textures/${normalizedFileName}`;
    const targetPath = path.join(outputProjectRoot, relativePath);
    writeBufferIfChanged(targetPath, decoded);
    const descriptor = {
      kind: 'village-prop',
      id: normalizedFileName.replace(/\.png$/i, ''),
      fileName: normalizedFileName,
      url: `/api/village-prop-assets/textures/${normalizedFileName}`,
      width: header.width,
      height: header.height,
      bytes: decoded.length,
      sha256: digest,
      path: relativePath,
      sourcePackage: texturePackageKey,
      sourcePath: pkg.spec.relativePath,
      sourceEntryName: entry.name,
      sourceIndexHashHex: entry.hash.toString('hex'),
    };
    textureCache.set(cacheKey, descriptor);
    return descriptor;
  };

  const packages = new Map();
  for (const key of new Set(
    ASSET_SPECS.flatMap((spec) => [spec.packageKey, spec.texturePackageKey]),
  )) {
    packages.set(key, getPackage(key));
  }

  const assetEntries = [];
  const usedTextures = new Map();
  for (const spec of ASSET_SPECS) {
    const geometryPackage = getPackage(spec.packageKey);
    const { entry, decoded, sha256: sourceSha256 } = decodePackageEntry(
      geometryPackage,
      spec.entryName,
    );
    const mesh = buildVillagePropMeshPackage({
      assetId: spec.assetId,
      displayName: spec.displayName,
      archetype: spec.archetype,
      nationStyle: spec.nationStyle,
      recommendedScale: spec.recommendedScale,
      footprintRadius: spec.footprintRadius,
      entryName: entry.name,
      sourcePackage: geometryPackage.spec.key,
      sourceMetadata: {
        path: geometryPackage.spec.relativePath,
        packageKey: geometryPackage.spec.key,
        packageSha256: geometryPackage.sha256,
        packageBytes: geometryPackage.bytes,
        entryName: entry.name,
        entryBytes: decoded.length,
        entrySha256: sourceSha256,
        entryIndexHashHex: entry.hash.toString('hex'),
        assetOrigin: VILLAGE_PROP_ASSET_ORIGIN,
        placementSource: VILLAGE_PROP_PLACEMENT_SOURCE,
        objectSpawnJoinStatus: VILLAGE_PROP_JOIN_STATUS,
      },
      buffer: decoded,
      resolveTexture: (fileName) => (
        materializeTexture(spec.texturePackageKey, fileName)
      ),
    });
    for (const texture of mesh.textures) {
      usedTextures.set(texture.fileName, texture);
    }
    const relativeMeshPath =
      `imports/gayax-village-props/meshes/${spec.assetId}.json`;
    const meshBuffer = jsonBuffer(mesh);
    writeBufferIfChanged(
      path.join(outputProjectRoot, relativeMeshPath),
      meshBuffer,
    );
    const textureSummaries = mesh.textures.map((texture) => ({
      fileName: texture.fileName,
      url: texture.url,
      width: texture.width,
      height: texture.height,
      bytes: texture.bytes,
      sha256: texture.sha256,
    }));
    assetEntries.push({
      id: mesh.assetId,
      displayName: mesh.displayName,
      archetype: mesh.archetype,
      nationStyle: mesh.nationStyle,
      recommendedScale: mesh.recommendedScale,
      footprintRadius: mesh.footprintRadius,
      meshPath: relativeMeshPath,
      meshUrl: `/api/village-prop-assets/meshes/${mesh.assetId}.json`,
      meshBytes: meshBuffer.length,
      meshSha256: sha256(meshBuffer),
      bounds: mesh.bounds,
      textures: textureSummaries,
      summary: mesh.summary,
      source: mesh.source,
    });
  }

  const textureEntries = Array.from(usedTextures.values(), (texture) => ({
    fileName: texture.fileName,
    url: texture.url,
    width: texture.width,
    height: texture.height,
    bytes: texture.bytes,
    sha256: texture.sha256,
    path: texture.path,
    sourcePackage: texture.sourcePackage,
    sourcePath: texture.sourcePath,
    sourceEntryName: texture.sourceEntryName,
    sourceIndexHashHex: texture.sourceIndexHashHex,
  })).sort((left, right) => left.fileName.localeCompare(right.fileName));

  const packageEntries = Array.from(packages.values(), (pkg) => ({
    key: pkg.spec.key,
    path: pkg.spec.relativePath,
    layer: pkg.spec.layer,
    bytes: pkg.bytes,
    sha256: pkg.sha256,
    entryCount: pkg.index.entries.length,
  })).sort((left, right) => left.key.localeCompare(right.key));

  const summary = {
    assets: assetEntries.length,
    sourcePackages: packageEntries.length,
    textures: textureEntries.length,
    sourceShapes: assetEntries.reduce(
      (total, asset) => total + asset.summary.sourceShapes,
      0,
    ),
    outputShapes: assetEntries.reduce(
      (total, asset) => total + asset.summary.outputShapes,
      0,
    ),
    skippedUntexturedShapes: assetEntries.reduce(
      (total, asset) => total + asset.summary.skippedUntexturedShapes,
      0,
    ),
    vertices: assetEntries.reduce(
      (total, asset) => total + asset.summary.vertexCount,
      0,
    ),
    triangles: assetEntries.reduce(
      (total, asset) => total + asset.summary.triangleCount,
      0,
    ),
  };

  const manifest = {
    schema: 1,
    status: 'ready',
    source: 'client-grs-tobjects-resources',
    packageFormat: VILLAGE_PROP_PACKAGE_FORMAT,
    placementStatus: {
      source: VILLAGE_PROP_PLACEMENT_SOURCE,
      objectSpawnJoinStatus: VILLAGE_PROP_JOIN_STATUS,
      assetOrigin: VILLAGE_PROP_ASSET_ORIGIN,
      originalLayoutRecovered: false,
      collisionApplied: false,
    },
    evidence: {
      meshSource: '直接解析 Resource/TObjects 下 objects.grs / building.grs 的真实 NIF 几何。',
      textureSource:
        '只读取 NIF 基础贴图槽引用的同名 PNG，并按文件名从 objects_png.grs / building_png.grs 解包。',
      placementBoundary:
        '当前仅提供可选陈设资产与 web-replica-temporary 布置；ObjectSpawn -> TObjects -> 原版场景布局尚未恢复。',
      joinStatus: VILLAGE_PROP_JOIN_STATUS,
      untexturedShapesPolicy:
        '无基础槽贴图的子网格不生成替代贴图，明确跳过并记录数量。',
      normalizationPolicy:
        '每个模型在 WebGL 坐标下绕 XZ 居中、最低点归零，便于临时落位；不代表原版变换。',
    },
    summary,
    packages: packageEntries,
    assets: assetEntries,
    textures: textureEntries,
  };
  const manifestBuffer = jsonBuffer(manifest);
  const manifestTarget = path.join(
    outputProjectRoot,
    'imports',
    'gayax-village-props.manifest.json',
  );
  writeBufferIfChanged(manifestTarget, manifestBuffer);
  return {
    manifest,
    manifestBytes: manifestBuffer,
    manifestSha256: sha256(manifestBuffer),
    output: relativeProjectPath(manifestTarget, outputProjectRoot),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = importVillageProps(parseArgs(process.argv.slice(2)));
  const { manifest } = result;
  console.log(
    `已导入三村陈设资产 ${manifest.summary.assets} 项、纹理 ${manifest.summary.textures} 张；`
      + `输出 ${manifest.summary.outputShapes} 子网格 / ${manifest.summary.vertices} 顶点`
      + ` / ${manifest.summary.triangles} 三角形，跳过无贴图子网格 ${manifest.summary.skippedUntexturedShapes} 个。`,
  );
  console.log(
    `布局边界：${manifest.placementStatus.source} / ${manifest.placementStatus.objectSpawnJoinStatus}；`
      + `清单 ${result.output}（${result.manifestBytes.length} 字节，${result.manifestSha256}）`,
  );
}
