#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import { APPEARANCE_NIF_PARSE_OPTIONS } from '../src/appearance-mesh.js';
import {
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import { convertDdsToPng } from './import-gayax-character-assets.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');
const characterInitPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-init.json',
);

export const LOOKCODE_REFERENCE_SET = Object.freeze({
  itemModels: Object.freeze([108, 114, 119, 130, 131, 138, 164, 174, 185, 188, 240]),
  textures: Object.freeze([
    4, 5, 7, 8, 13, 14, 16, 20, 22, 25, 29, 36, 37, 39, 42,
    43, 44, 45, 47, 49, 53, 54, 55, 92, 94,
  ]),
});

const PACKAGE_SPECS = Object.freeze([
  {
    key: 'item',
    relativePath: 'Resource/item.grs',
    kind: 'nif',
  },
  {
    key: 'textures',
    relativePath: 'Resource/textures_png.grs',
    kind: 'png',
  },
  {
    key: 'textureDds',
    relativePath: 'Resource/textures_dds.grs',
    kind: 'dds',
  },
  {
    key: 'itemPng',
    relativePath: 'Resource/item_png.grs',
    kind: 'nif-png',
  },
  {
    key: 'itemDds',
    relativePath: 'Resource/item_dds.grs',
    kind: 'nif-dds',
  },
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath, basePath = projectRoot) {
  return path.relative(basePath, filePath).replaceAll('\\', '/');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir };
}

function uniqueSortedNumbers(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

function paddedId(id) {
  return String(id).padStart(4, '0');
}

function sourceRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function readDefaultEquipmentReferenceSet() {
  const contentBytes = fs.readFileSync(contentPath);
  const initBytes = fs.readFileSync(characterInitPath);
  const content = JSON.parse(contentBytes.toString('utf8'));
  const init = JSON.parse(initBytes.toString('utf8'));
  const definitions = new Map(
    (content.itemDefinitions ?? []).map((item) => [Number(item.id), item]),
  );
  const catalog = init.characterDefaults?.items?.catalog ?? {};
  const catalogIds = Object.keys(catalog).map(Number).sort((left, right) => left - right);
  const itemModels = [];
  const textures = [];
  const missingItemIds = [];
  for (const itemId of catalogIds) {
    const definition = definitions.get(itemId);
    if (!definition) {
      missingItemIds.push(itemId);
      continue;
    }
    const model = Number(definition.look?.model ?? 0);
    const texture = Number(definition.look?.texture ?? 0);
    if (model >= 100) itemModels.push(model);
    if (texture > 0) textures.push(texture);
  }
  return {
    referenceSet: {
      catalogItemIds: catalogIds,
      itemModels: uniqueSortedNumbers(itemModels),
      textures: uniqueSortedNumbers(textures),
    },
    missingItemIds,
    referenceSources: [
      sourceRecord('imports/gayax-content.json', contentBytes),
      sourceRecord('imports/gayax-character-init.json', initBytes),
    ],
  };
}

function readAllItemsReferenceSet() {
  const contentBytes = fs.readFileSync(contentPath);
  const content = JSON.parse(contentBytes.toString('utf8'));
  const definitions = content.itemDefinitions ?? [];
  const itemModels = [];
  const primitiveModels = [];
  const textures = [];
  let missingLookCount = 0;
  let zeroLookCount = 0;
  for (const definition of definitions) {
    const look = definition.look;
    if (!look || typeof look !== 'object') {
      missingLookCount += 1;
      continue;
    }
    const model = Number(look.model ?? 0);
    const texture = Number(look.texture ?? 0);
    if (!Number.isInteger(model) || model < 0) {
      throw new Error(`Item ${definition.id} 的 look.model 无效：${look.model}`);
    }
    if (!Number.isInteger(texture) || texture < 0 || texture > 255) {
      throw new Error(`Item ${definition.id} 的 look.texture 无效：${look.texture}`);
    }
    if (model === 0 && texture === 0) {
      zeroLookCount += 1;
    }
    if (model >= 100) itemModels.push(model);
    else if (model > 0) primitiveModels.push(model);
    if (texture > 0) textures.push(texture);
  }
  return {
    referenceSet: {
      itemDefinitionCount: definitions.length,
      zeroLookCount,
      missingLookCount,
      primitiveModels: uniqueSortedNumbers(primitiveModels),
      itemModels: uniqueSortedNumbers(itemModels),
      textures: uniqueSortedNumbers(textures),
    },
    referenceSources: [
      sourceRecord('imports/gayax-content.json', contentBytes),
    ],
  };
}

function packageSummary(spec, buffer, index) {
  return {
    kind: spec.kind,
    key: spec.key,
    path: spec.relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
  };
}

function inputRecord({
  packagePath,
  entry,
  outputPath,
  decoded,
  kind,
  id,
  relativeBase = projectRoot,
}) {
  return {
    kind,
    id,
    package: packagePath,
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeProjectPath(outputPath, relativeBase),
  };
}

function resolveCanonicalNifEntry(index, id) {
  const canonicalName = `/${paddedId(id)}.NIF`;
  const entry = index.entries.find((candidate) => candidate.name === canonicalName);
  if (!entry) {
    return { entry: null, duplicateEntriesIgnored: [] };
  }
  const digitPattern = new RegExp(`^/0*${id}\\.NIF$`, 'i');
  return {
    entry,
    duplicateEntriesIgnored: index.entries
      .filter((candidate) => candidate !== entry && digitPattern.test(candidate.name))
      .map((candidate) => ({
        name: candidate.name,
        size: candidate.size,
      })),
  };
}

function resolveTextureEntry(index, id) {
  const digitPattern = new RegExp(`^/${paddedId(id)}\\.png$`, 'i');
  const matches = index.entries.filter((entry) => digitPattern.test(entry.name));
  if (matches.length > 1) {
    throw new Error(`纹理 ID ${id} 存在多个不区分大小写的 /NNNN.png 条目`);
  }
  return matches[0] ?? null;
}

function resolveTextureDdsEntry(index, id) {
  const digitPattern = new RegExp(`^/${paddedId(id)}\\.dds$`, 'i');
  const matches = index.entries.filter((entry) => digitPattern.test(entry.name));
  if (matches.length > 1) {
    throw new Error(`DDS 纹理 ID ${id} 存在多个不区分大小写的 /NNNN.dds 条目`);
  }
  return matches[0] ?? null;
}

function resolveNifTextureEntry(index, stem, extension) {
  const targetName = `/${stem}.${extension}`.toLowerCase();
  const matches = index.entries.filter(
    (entry) => entry.name.toLowerCase() === targetName,
  );
  if (matches.length > 1) {
    throw new Error(`NIF 原生纹理 ${stem}.${extension} 存在多个条目`);
  }
  return matches[0] ?? null;
}

function cleanKnownOutputs(directory, pattern) {
  if (!fs.existsSync(directory)) return;
  for (const name of fs.readdirSync(directory)) {
    if (pattern.test(name)) {
      fs.rmSync(path.join(directory, name));
    }
  }
}

function summarizeNif(parsed) {
  const lods = collectSceneLods(parsed);
  const shapes = lods.flatMap((lod) => lod.shapes);
  return {
    version: parsed.format.version,
    blockCount: parsed.blockCount,
    lodCount: lods.length,
    shapeCount: shapes.length,
    vertexCount: shapes.reduce(
      (sum, shape) => sum + shape.geometry.vertexCount,
      0,
    ),
    triangleCount: shapes.reduce(
      (sum, shape) => sum + shape.geometry.triangleCount,
      0,
    ),
    embeddedTextureReferenceCount: shapes.filter(
      (shape) => shape.textureInfo.base?.file?.fileName,
    ).length,
    typeCounts: parsed.typeCounts,
  };
}

export function importAppearanceAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputProjectRoot = path.resolve(
    options.outputProjectRoot || projectRoot,
  );
  const outputArchiveRoot = path.join(
    outputProjectRoot,
    'imports',
    'gayax-appearance-assets',
  );
  const outputNifRoot = path.join(outputArchiveRoot, 'nif');
  const outputTextureRoot = path.join(outputArchiveRoot, 'textures');
  const outputNifTextureRoot = path.join(outputArchiveRoot, 'nif-textures');
  const outputMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-appearance-assets.json',
  );
  const outputManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-appearance-assets.manifest.json',
  );
  const keyStream = createKeyStream();
  const defaultEquipment = readDefaultEquipmentReferenceSet();
  const allItems = readAllItemsReferenceSet();
  if (defaultEquipment.missingItemIds.length > 0) {
    throw new Error(
      `默认装备目录缺少 Item 定义：${defaultEquipment.missingItemIds.join(', ')}`,
    );
  }
  const lookcode = {
    itemModels: [...LOOKCODE_REFERENCE_SET.itemModels],
    textures: [...LOOKCODE_REFERENCE_SET.textures],
  };
  const defaultEquipmentSet = defaultEquipment.referenceSet;
  const allItemsSet = allItems.referenceSet;
  const allModelIds = uniqueSortedNumbers([
    ...lookcode.itemModels,
    ...defaultEquipmentSet.itemModels,
    ...allItemsSet.itemModels,
  ]);
  const allTextureIds = uniqueSortedNumbers([
    ...lookcode.textures,
    ...defaultEquipmentSet.textures,
    ...allItemsSet.textures,
  ]);

  const packageBuffers = {};
  const sources = [];
  for (const spec of PACKAGE_SPECS) {
    const packagePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(packagePath);
    packageBuffers[spec.key] = { spec, buffer, index };
    sources.push(packageSummary(spec, buffer, index));
  }
  const {
    item: itemPackage,
    textures: texturePackage,
    textureDds: textureDdsPackage,
    itemPng: itemPngPackage,
    itemDds: itemDdsPackage,
  } = packageBuffers;
  cleanKnownOutputs(outputNifRoot, /^\d{4}\.nif$/);
  cleanKnownOutputs(outputTextureRoot, /^\d{4}\.png$/);
  cleanKnownOutputs(outputNifTextureRoot, /^\d{4}_\d{2}\.png$/);
  fs.mkdirSync(outputNifRoot, { recursive: true });
  fs.mkdirSync(outputTextureRoot, { recursive: true });
  fs.mkdirSync(outputNifTextureRoot, { recursive: true });

  const inputs = [];
  const nifs = [];
  const textures = [];
  const nifTextures = [];
  const nativeTextureStems = new Set();
  const missingReferences = {
    lookcodeItemModels: [],
    lookcodeTextures: [],
    defaultEquipmentItemModels: [],
    defaultEquipmentTextures: [],
    allItemsItemModels: [],
    allItemsTextures: [],
  };
  const derivedDdsTextureIds = [];
  const unparsedNifIds = [];

  for (const id of allModelIds) {
    const resolved = resolveCanonicalNifEntry(itemPackage.index, id);
    if (!resolved.entry) {
      if (lookcode.itemModels.includes(id)) missingReferences.lookcodeItemModels.push(id);
      if (defaultEquipmentSet.itemModels.includes(id)) {
        missingReferences.defaultEquipmentItemModels.push(id);
      }
      if (allItemsSet.itemModels.includes(id)) {
        missingReferences.allItemsItemModels.push(id);
      }
      continue;
    }
    const decoded = decodeGrsResource(
      itemPackage.buffer,
      itemPackage.index,
      resolved.entry,
      keyStream,
    );
    let parsed = null;
    let parseError = null;
    try {
      parsed = parseNif(decoded, APPEARANCE_NIF_PARSE_OPTIONS);
      for (const shape of collectSceneLods(parsed).flatMap((lod) => lod.shapes)) {
        const stem = shape.textureInfo.base?.file?.textureId;
        if (/^\d{4}_\d{2}$/.test(stem)) nativeTextureStems.add(stem);
      }
    } catch (error) {
      parseError = error.message;
      unparsedNifIds.push(id);
    }
    const fileName = `${paddedId(id)}.nif`;
    const outputPath = path.join(outputNifRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    const referenceSets = [
      ...(lookcode.itemModels.includes(id) ? ['lookcode'] : []),
      ...(defaultEquipmentSet.itemModels.includes(id) ? ['defaultEquipment'] : []),
      ...(allItemsSet.itemModels.includes(id) ? ['allItems'] : []),
    ];
    nifs.push({
      id,
      fileName,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: itemPackage.spec.relativePath,
      entryName: resolved.entry.name,
      sourceOffset: resolved.entry.offset,
      sourceStoredSize: resolved.entry.storedSize,
      selectionRule: 'data/item/%04d.nif',
      duplicateEntriesIgnored: resolved.duplicateEntriesIgnored,
      referenceSets,
      parseStatus: parsed ? 'parsed' : 'unsupported',
      parseError,
      summary: parsed ? summarizeNif(parsed) : null,
    });
    inputs.push(inputRecord({
      packagePath: itemPackage.spec.relativePath,
      entry: resolved.entry,
      outputPath,
      decoded,
      kind: 'nif',
      id,
      relativeBase: outputProjectRoot,
    }));
  }

  for (const id of allTextureIds) {
    const pngEntry = resolveTextureEntry(texturePackage.index, id);
    const ddsEntry = pngEntry ? null : resolveTextureDdsEntry(
      textureDdsPackage.index,
      id,
    );
    if (!pngEntry && !ddsEntry) {
      if (lookcode.textures.includes(id)) missingReferences.lookcodeTextures.push(id);
      if (defaultEquipmentSet.textures.includes(id)) {
        missingReferences.defaultEquipmentTextures.push(id);
      }
      if (allItemsSet.textures.includes(id)) {
        missingReferences.allItemsTextures.push(id);
      }
      continue;
    }
    const sourcePackage = pngEntry ? texturePackage : textureDdsPackage;
    const entry = pngEntry ?? ddsEntry;
    const sourceDecoded = decodeGrsResource(
      sourcePackage.buffer,
      sourcePackage.index,
      entry,
      keyStream,
    );
    let decoded = sourceDecoded;
    let derivedFromDds = false;
    let sourceDdsHeader = null;
    if (!pngEntry) {
      const converted = convertDdsToPng(sourceDecoded, entry.name);
      decoded = converted.png;
      derivedFromDds = true;
      sourceDdsHeader = converted.header;
      derivedDdsTextureIds.push(id);
    }
    const header = parsePngHeader(decoded, entry.name);
    const fileName = `${paddedId(id)}.png`;
    const outputPath = path.join(outputTextureRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    const referenceSets = [
      ...(lookcode.textures.includes(id) ? ['lookcode'] : []),
      ...(defaultEquipmentSet.textures.includes(id) ? ['defaultEquipment'] : []),
      ...(allItemsSet.textures.includes(id) ? ['allItems'] : []),
    ];
    textures.push({
      id,
      fileName,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: sourcePackage.spec.relativePath,
      entryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      sourceKind: derivedFromDds ? 'dds-to-png' : 'png',
      derivedFromDds,
      ...(derivedFromDds
        ? {
          sourceDdsBytes: sourceDecoded.length,
          sourceDdsSha256: sha256(sourceDecoded),
          sourceDdsHeader,
        }
        : {}),
      referenceSets,
      header,
    });
    const input = inputRecord({
      packagePath: sourcePackage.spec.relativePath,
      entry,
      outputPath,
      decoded,
      kind: derivedFromDds ? 'dds-to-png' : 'png',
      id,
      relativeBase: outputProjectRoot,
    });
    if (derivedFromDds) {
      input.sourceDecodedBytes = sourceDecoded.length;
      input.sourceDecodedSha256 = sha256(sourceDecoded);
    }
    inputs.push(input);
  }

  for (const stem of [...nativeTextureStems].sort()) {
    const pngEntry = resolveNifTextureEntry(itemPngPackage.index, stem, 'png');
    const ddsEntry = pngEntry
      ? null
      : resolveNifTextureEntry(itemDdsPackage.index, stem, 'dds');
    if (!pngEntry && !ddsEntry) {
      throw new Error(`NIF 原生纹理缺失：${stem}.png/.dds`);
    }
    const sourcePackage = pngEntry ? itemPngPackage : itemDdsPackage;
    const entry = pngEntry ?? ddsEntry;
    const sourceDecoded = decodeGrsResource(
      sourcePackage.buffer,
      sourcePackage.index,
      entry,
      keyStream,
    );
    let decoded = sourceDecoded;
    let derivedFromDds = false;
    let sourceDdsHeader = null;
    if (!pngEntry) {
      const converted = convertDdsToPng(sourceDecoded, entry.name);
      decoded = converted.png;
      derivedFromDds = true;
      sourceDdsHeader = converted.header;
    }
    const header = parsePngHeader(decoded, entry.name);
    const fileName = `${stem}.png`;
    const outputPath = path.join(outputNifTextureRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    nifTextures.push({
      id: stem,
      fileName,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      url: `/api/appearance-assets/nif-textures/${fileName}`,
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: sourcePackage.spec.relativePath,
      entryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      sourceKind: derivedFromDds ? 'dds-to-png' : 'png',
      derivedFromDds,
      ...(derivedFromDds
        ? {
          sourceDdsBytes: sourceDecoded.length,
          sourceDdsSha256: sha256(sourceDecoded),
          sourceDdsHeader,
        }
        : {}),
      header,
    });
    const input = inputRecord({
      packagePath: sourcePackage.spec.relativePath,
      entry,
      outputPath,
      decoded,
      kind: derivedFromDds ? 'nif-dds-to-png' : 'nif-png',
      id: stem,
      relativeBase: outputProjectRoot,
    });
    if (derivedFromDds) {
      input.sourceDecodedBytes = sourceDecoded.length;
      input.sourceDecodedSha256 = sha256(sourceDecoded);
    }
    inputs.push(input);
  }

  nifs.sort((left, right) => left.id - right.id);
  textures.sort((left, right) => left.id - right.id);
  nifTextures.sort((left, right) => left.id.localeCompare(right.id));
  derivedDdsTextureIds.sort((left, right) => left - right);
  unparsedNifIds.sort((left, right) => left - right);
  inputs.sort((left, right) => (
    left.package.localeCompare(right.package)
    || left.kind.localeCompare(right.kind)
    || String(left.id).localeCompare(String(right.id))
  ));

  const criticalMissingReferences = {
    lookcodeItemModels: missingReferences.lookcodeItemModels,
    lookcodeTextures: missingReferences.lookcodeTextures,
    defaultEquipmentItemModels: missingReferences.defaultEquipmentItemModels,
    defaultEquipmentTextures: missingReferences.defaultEquipmentTextures,
  };
  if (Object.values(criticalMissingReferences)
    .some((entries) => entries.length > 0)) {
    throw new Error(`外观引用闭包存在缺失：${JSON.stringify(missingReferences)}`);
  }
  const unparsedCriticalNifs = nifs
    .filter((entry) => (
      entry.parseStatus !== 'parsed'
      && entry.referenceSets.some((set) => set === 'lookcode' || set === 'defaultEquipment')
    ))
    .map((entry) => entry.id);
  if (unparsedCriticalNifs.length > 0) {
    throw new Error(`E40/默认装备 NIF 无法解析：${unparsedCriticalNifs.join(', ')}`);
  }
  const parsedNifs = nifs.filter((entry) => entry.summary);
  const allItemsReferenceSet = {
    ...allItemsSet,
    ddsDerivedTextures: derivedDdsTextureIds,
    missingItemModels: missingReferences.allItemsItemModels,
    missingTextures: missingReferences.allItemsTextures,
  };

  const summary = {
    sourcePackages: sources.length,
    inputs: inputs.length,
    itemNifs: nifs.length,
    textures: textures.length,
    nifTextures: nifTextures.length,
    parsedItemNifs: parsedNifs.length,
    unsupportedItemNifs: unparsedNifIds.length,
    unsupportedItemNifIds: unparsedNifIds,
    ddsDerivedTextures: derivedDdsTextureIds.length,
    ddsDerivedTextureIds: derivedDdsTextureIds,
    lookcodeItemModels: lookcode.itemModels.length,
    lookcodeTextures: lookcode.textures.length,
    defaultEquipmentItemModels: defaultEquipmentSet.itemModels.length,
    defaultEquipmentTextures: defaultEquipmentSet.textures.length,
    allItemsItemModels: allItemsSet.itemModels.length,
    allItemsTextures: allItemsSet.textures.length,
    allItemsPrimitiveModels: allItemsSet.primitiveModels.length,
    unavailableItemTextures: missingReferences.allItemsTextures.length,
    additionalDefaultEquipmentItemModels: defaultEquipmentSet.itemModels
      .filter((id) => !lookcode.itemModels.includes(id)),
    additionalDefaultEquipmentTextures: defaultEquipmentSet.textures
      .filter((id) => !lookcode.textures.includes(id)),
    totalNifBytes: nifs.reduce((sum, entry) => sum + entry.bytes, 0),
    totalTextureBytes: textures.reduce((sum, entry) => sum + entry.bytes, 0),
    totalNifBlocks: parsedNifs.reduce(
      (sum, entry) => sum + entry.summary.blockCount,
      0,
    ),
    totalShapes: parsedNifs.reduce(
      (sum, entry) => sum + entry.summary.shapeCount,
      0,
    ),
    totalVertices: parsedNifs.reduce(
      (sum, entry) => sum + entry.summary.vertexCount,
      0,
    ),
    totalTriangles: parsedNifs.reduce(
      (sum, entry) => sum + entry.summary.triangleCount,
      0,
    ),
    missingReferences,
  };

  const metadata = {
    schema: 1,
    source: 'client-grs-appearance-resources',
    evidence: {
      protocol: 'docs/analysis/EQUIPMENT-APPEARANCE-PROTOCOL.md',
      canonicalItemPath: 'data/item/%04d.nif',
      canonicalTexturePath: 'textures/character/%04d.png',
      nifSelection:
        '仅导出四位数规范条目 /NNNN.NIF；同号三位别名保留在 duplicateEntriesIgnored，不冒充规范路径',
      textureNifBoundary:
        '这些物品 NIF 的像素源由 lookcode 纹理 ID 选择；NIF 内部 base texture 引用并非唯一外观来源',
      allItemsClosure:
        'allItems 汇总全部 11,761 条 Item 的非零 look.model>=100 与 look.texture；PNG 缺失时回退 textures_dds.grs 的 DXT5 /NNNN.dds 派生 PNG，仍缺失的 ID 原样列出',
      nifParserBoundary:
        'unsupported NIF 保留原始解码字节与错误信息，不伪造解析摘要；E40 与默认装备引用必须可解析',
      scopeBoundary:
        '覆盖 E40 lookcode、角色建角默认装备与全部 Item 外观引用；Resource/TObjects/objects.grs 独立装备链未纳入',
    },
    referenceSources: defaultEquipment.referenceSources,
    referenceSets: {
      lookcode,
      defaultEquipment: defaultEquipmentSet,
      allItems: allItemsReferenceSet,
    },
    packages: sources,
    summary,
    nifs,
    textures,
    nifTextures,
  };
  const metadataBuffer = writeJson(outputMetadataPath, metadata);
  const manifest = {
    output: relativeProjectPath(outputMetadataPath, outputProjectRoot),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    sources,
    referenceSources: defaultEquipment.referenceSources,
    referenceSets: metadata.referenceSets,
    counts: {
      packages: sources.length,
      inputs: inputs.length,
      itemNifs: nifs.length,
      textures: textures.length,
      nifTextures: nifTextures.length,
      parsedItemNifs: parsedNifs.length,
      unsupportedItemNifs: unparsedNifIds.length,
      ddsDerivedTextures: derivedDdsTextureIds.length,
      lookcodeItemModels: lookcode.itemModels.length,
      lookcodeTextures: lookcode.textures.length,
      defaultEquipmentItemModels: defaultEquipmentSet.itemModels.length,
      defaultEquipmentTextures: defaultEquipmentSet.textures.length,
      allItemsItemModels: allItemsSet.itemModels.length,
      allItemsTextures: allItemsSet.textures.length,
    },
    nifs: nifs.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sourcePackage: entry.sourcePackage,
      entryName: entry.entryName,
      parseStatus: entry.parseStatus,
      referenceSets: entry.referenceSets,
    })),
    textures: textures.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      width: entry.header.width,
      height: entry.header.height,
      sourcePackage: entry.sourcePackage,
      entryName: entry.entryName,
      sourceKind: entry.sourceKind,
      derivedFromDds: entry.derivedFromDds,
      referenceSets: entry.referenceSets,
    })),
    nifTextures: nifTextures.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      width: entry.header.width,
      height: entry.header.height,
      sourcePackage: entry.sourcePackage,
      entryName: entry.entryName,
      sourceKind: entry.sourceKind,
      derivedFromDds: entry.derivedFromDds,
    })),
    inputs,
  };
  writeJson(outputManifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importAppearanceAssets(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.itemNifs} 个物品外观 NIF（${summary.parsedItemNifs} 可解析 / `
      + `${summary.unsupportedItemNifs} 原样保留）、${summary.textures} 张 PNG；`
      + `lookcode 集 ${summary.lookcodeItemModels} NIF / ${summary.lookcodeTextures} PNG，`
      + `默认装备额外 ${summary.additionalDefaultEquipmentItemModels.length} NIF / `
      + `${summary.additionalDefaultEquipmentTextures.length} PNG，`
      + `全部 Item 集 ${summary.allItemsItemModels} NIF / ${summary.allItemsTextures} 引用`,
  );
  console.log(
    `几何汇总：${summary.totalNifBlocks} 块、${summary.totalShapes} 形状、`
      + `${summary.totalVertices} 顶点、${summary.totalTriangles} 三角形；`
      + `DDS 派生 ${summary.ddsDerivedTextures} 张，原包仍缺 ${summary.unavailableItemTextures} 个纹理 ID`
      + `（${summary.missingReferences.allItemsTextures.join(', ') || '无'}）`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
