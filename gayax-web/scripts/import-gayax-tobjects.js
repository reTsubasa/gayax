#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import {
  TOBJECTS_ARCHIVE_SCHEMA,
  TOBJECTS_ARCHIVE_SOURCE,
  TOBJECTS_JOIN_STATUS,
} from '../src/tobjects-archive.js';
import {
  readGrsFile,
} from './grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

const PACKAGE_SPECS = Object.freeze([
  ['noconvert', 'noconvert', 'geometry', 'portal-and-fire-models'],
  ['noconvertPng', 'noconvert_png', 'png', 'portal-and-fire-textures'],
  ['noconvertDds', 'noconvert_dds', 'dds', 'portal-and-fire-texture-source'],
  ['objects', 'objects', 'geometry', 'loose-object-models'],
  ['objectsPng', 'objects_png', 'png', 'loose-object-textures'],
  ['objectsDds', 'objects_dds', 'dds', 'loose-object-texture-source'],
  ['building', 'building', 'geometry', 'building-and-bridge-models'],
  ['buildingPng', 'building_png', 'png', 'building-textures'],
  ['buildingDds', 'building_dds', 'dds', 'building-texture-source'],
  ['trees', 'trees', 'geometry', 'static-tree-models'],
  ['treesPng', 'trees_png', 'png', 'static-tree-textures'],
  ['treesDds', 'trees_dds', 'dds', 'static-tree-texture-source'],
  ['specials', 'specials', 'geometry', 'landmark-and-special-models'],
  ['specialsPng', 'specials_png', 'png', 'special-textures'],
  ['specialsDds', 'specials_dds', 'dds', 'special-texture-source'],
  ['grass', 'grass', 'geometry', 'grass-and-low-vegetation-models'],
  ['grassPng', 'grass_png', 'png', 'grass-textures'],
  ['grassDds', 'grass_dds', 'dds', 'grass-texture-source'],
  ['group0', 'group0', 'group', 'building-gob-group-catalog'],
  ['group1', 'group1', 'group', 'building-gob-group-catalog'],
  ['group2', 'group2', 'group', 'building-gob-group-catalog'],
  ['group3', 'group3', 'group', 'building-gob-group-catalog'],
  ['realtree', 'realtree', 'geometry', 'speedtree-spt-models'],
  ['realtreePng', 'realtree_png', 'png', 'speedtree-texture-placeholder-package'],
  ['realtreeDds', 'realtree_dds', 'dds', 'speedtree-texture-source'],
  ['texturegrass', 'texturegrass', 'group', 'grass-atlas-config'],
  ['texturegrassPng', 'texturegrass_png', 'png', 'grass-atlas-textures'],
  ['texturegrassDds', 'texturegrass_dds', 'dds', 'grass-atlas-texture-mirror'],
].map(([key, baseName, layer, role]) => Object.freeze({
  key,
  baseName,
  relativePath: `Resource/TObjects/${baseName}.grs`,
  layer,
  role,
})));

const TEXT_PARSERS = Object.freeze({
  'noconvert:/noconvert.txt': 'model-group',
  'objects:/objects.txt': 'model-group',
  'building:/building.txt': 'model-group',
  'trees:/trees.txt': 'model-group',
  'trees:/table.txt': 'numeric-table',
  'specials:/specials.txt': 'model-group',
  'grass:/grass.txt': 'model-group',
  'group0:/group0.txt': 'gob-group',
  'group1:/group1.txt': 'gob-group',
  'group2:/group2.txt': 'gob-group',
  'group3:/group3.txt': 'gob-group',
  'realtree:/speedtree.txt': 'spt-group',
  'texturegrass:/texture.txt': 'atlas-config',
  'texturegrass:/texturegrass.txt': 'sentinel-only',
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function storedResourceSlice(buffer, entry) {
  return buffer.subarray(entry.offset, entry.offset + entry.size);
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

function extensionOf(entryName) {
  const match = /\.([^.]+)$/.exec(entryName);
  return match ? match[1].toLowerCase() : 'none';
}

function inspectNif(data) {
  const header = data.subarray(0, 96).toString('latin1');
  const signature = header.match(/^(NetImmerse File Format|Gamebryo File Format)/)?.[1] ?? null;
  const version = header.match(/Version\s+([0-9.]+)/)?.[1] ?? null;
  return {
    format: 'nif',
    validSignature: signature !== null,
    signature,
    version,
  };
}

function inspectPng(data) {
  try {
    return {
      format: 'png',
      validSignature: true,
      header: parsePngHeader(data),
    };
  } catch (error) {
    return {
      format: 'png',
      validSignature: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function inspectDds(data) {
  try {
    return {
      format: 'dds',
      validSignature: true,
      header: parseDdsHeader(data),
    };
  } catch (error) {
    return {
      format: 'dds',
      validSignature: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function inspectEntryData(extension, data) {
  if (extension === 'nif') return inspectNif(data);
  if (extension === 'png') return inspectPng(data);
  if (extension === 'dds') return inspectDds(data);
  if (extension === 'txt') {
    return {
      format: 'txt',
      encoding: 'utf8',
      textBytes: data.length,
    };
  }
  if (extension === 'gob') {
    return {
      format: 'gob',
      semanticsStatus: 'unresolved',
    };
  }
  if (extension === 'spt') {
    return {
      format: 'spt',
      semanticsStatus: 'unresolved',
    };
  }
  return {
    format: extension,
    semanticsStatus: 'unresolved',
  };
}

function decodeText(data) {
  return data.toString('utf8').replace(/^\uFEFF/, '');
}

function normalizeReferenceName(value, fallbackExtension = null) {
  let name = String(value).trim().replaceAll('\\', '/').split('/').pop();
  if (!name) return '';
  if (fallbackExtension && !name.includes('.')) {
    name = `${name}.${fallbackExtension}`;
  }
  return name.toLowerCase();
}

function parseDelimitedLines(text, id, name, fallbackExtension) {
  const records = [];
  const warnings = [];
  const idOnlyRecords = [];
  const lines = text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line) || line.startsWith('--')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) {
      if (/^\d+$/.test(line)) {
        idOnlyRecords.push({
          line: index + 1,
          id: Number(line),
          rawLine,
        });
      }
      warnings.push({
        line: index + 1,
        code: 'UNPARSED_LINE',
        rawLine,
      });
      continue;
    }
    const trailingTokens = (match[3] || '').trim().split(/\s+/).filter(Boolean);
    const animationFlag = trailingTokens.find((token) => /^(?:no)?ani$/i.test(token)) ?? null;
    const referenceName = normalizeReferenceName(match[2], fallbackExtension);
    records.push({
      line: index + 1,
      id: Number(match[1]),
      name: match[2],
      trailingTokens,
      animationFlag,
      referenceName,
      archiveMatches: [],
    });
  }
  const idCounts = new Map();
  const nameCounts = new Map();
  for (const record of records) {
    idCounts.set(record.id, (idCounts.get(record.id) ?? 0) + 1);
    nameCounts.set(record.name.toLowerCase(), (nameCounts.get(record.name.toLowerCase()) ?? 0) + 1);
  }
  return {
    kind: 'delimited-model-groups',
    recordCount: records.length,
    records,
    idOnlyRecords,
    warnings,
    duplicateIds: [...idCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([value, count]) => ({ id: value, count }))
      .sort((left, right) => left.id - right.id),
    duplicateNames: [...nameCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([value, count]) => ({ name: value, count }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    sourceIdentity: { packageKey: id, entryName: name },
  };
}

function parseNumericTable(text) {
  const rows = [];
  const warnings = [];
  const lines = text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line) || line.startsWith('--')) continue;
    const tokens = line.split(/\s+/);
    const values = tokens.map(Number);
    if (values.some((value) => !Number.isFinite(value))) {
      warnings.push({ line: index + 1, code: 'NON_NUMERIC_LINE', rawLine });
      continue;
    }
    rows.push({
      line: index + 1,
      id: values[0],
      columnCount: values.length,
      values,
    });
  }
  const columnCounts = {};
  for (const row of rows) {
    columnCounts[row.columnCount] = (columnCounts[row.columnCount] ?? 0) + 1;
  }
  return {
    kind: 'numeric-table',
    recordCount: rows.length,
    fieldMeaningStatus: 'unresolved',
    columnCounts,
    records: rows,
    warnings,
  };
}

function parseAtlasConfig(text) {
  const profiles = [];
  const warnings = [];
  let active = null;
  const lines = text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line) || line.startsWith('--')) continue;
    const header = /^(\S+)\s+(\d+)\s+(\d+)\s+(\d+)$/.exec(line);
    if (header && !/^\d/.test(line)) {
      active = {
        sheetName: header[1],
        width: Number(header[2]),
        height: Number(header[3]),
        declaredRegionCount: Number(header[4]),
        regions: [],
      };
      profiles.push(active);
      continue;
    }
    const regionMatch = /^([+-]?\d+(?:\.\d+)?)(?:\s+([+-]?\d+(?:\.\d+)?)){5}$/.exec(line);
    if (regionMatch && active) {
      const values = line.split(/\s+/).map(Number);
      active.regions.push({
        line: index + 1,
        x0: values[0],
        y0: values[1],
        x1: values[2],
        y1: values[3],
        fieldA: values[4],
        fieldB: values[5],
      });
      continue;
    }
    warnings.push({ line: index + 1, code: 'UNPARSED_LINE', rawLine });
  }
  for (const profile of profiles) {
    profile.regionCount = profile.regions.length;
    profile.declaredCountMatches = profile.regionCount === profile.declaredRegionCount;
  }
  return {
    kind: 'atlas-config',
    profileCount: profiles.length,
    regionCount: profiles.reduce((sum, profile) => sum + profile.regionCount, 0),
    profiles,
    warnings,
  };
}

function parseTextTable(packageKey, entryName, text) {
  const key = `${packageKey}:${entryName.toLowerCase()}`;
  const parser = TEXT_PARSERS[key] ?? 'plain-text';
  if (parser === 'numeric-table') return parseNumericTable(text);
  if (parser === 'atlas-config') return parseAtlasConfig(text);
  if (parser === 'sentinel-only') {
    const nonSentinel = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^#+$/.test(line));
    return {
      kind: 'sentinel-only',
      recordCount: nonSentinel.length,
      records: [],
      warnings: nonSentinel.map((line) => ({
        line: null,
        code: 'UNEXPECTED_TEXT',
        rawLine: line,
      })),
    };
  }
  if (parser === 'model-group' || parser === 'gob-group' || parser === 'spt-group') {
    const fallbackExtension = parser === 'gob-group'
      ? 'gob'
      : parser === 'spt-group'
        ? 'spt'
        : 'nif';
    return {
      ...parseDelimitedLines(text, packageKey, entryName, fallbackExtension),
      kind: parser,
    };
  }
  return {
    kind: 'plain-text',
    recordCount: 0,
    records: [],
    warnings: [],
  };
}

function attachReferences(parsed, referenceIndex) {
  if (!Array.isArray(parsed.records)) return parsed;
  const records = parsed.records.map((record) => {
    if (!record.referenceName) return record;
    return {
      ...record,
      archiveMatches: referenceIndex.get(record.referenceName) ?? [],
    };
  });
  return { ...parsed, records };
}

function safeArtifactName(entryName) {
  const normalized = entryName.replace(/^\/+/, '');
  const segments = normalized.split('/').filter(Boolean).map(
    (segment) => segment.replace(/[^A-Za-z0-9._-]/g, '_'),
  );
  if (segments.length === 0 || segments.some((segment) => segment === '..' || segment === '.')) {
    throw new Error(`不安全的 TObjects 条目名：${entryName}`);
  }
  return segments.join('/');
}

function sortedObjectFromEntries(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => left.localeCompare(right)),
  );
}

export function importTobjectsArchive(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputProjectRoot = path.resolve(options.outputProjectRoot || projectRoot);
  const metadataPath = path.join(outputProjectRoot, 'imports', 'gayax-tobjects.json');
  const manifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-tobjects.manifest.json',
  );
  const archiveRoot = path.join(outputProjectRoot, 'imports', 'gayax-tobjects');
  const packages = [];
  const allEntries = [];
  const textArtifacts = [];
  const gobArtifacts = [];
  const referenceIndex = new Map();

  for (const spec of PACKAGE_SPECS) {
    const sourcePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(sourcePath);
    const extensionCounts = {};
    const entries = [];
    let decodedBytes = 0;
    for (const entry of index.entries) {
      const extension = extensionOf(entry.name);
      const decoded = storedResourceSlice(buffer, entry);
      decodedBytes += decoded.length;
      extensionCounts[extension] = (extensionCounts[extension] ?? 0) + 1;
      const entryRecord = {
        index: entries.length,
        name: entry.name,
        extension,
        offset: entry.offset,
        storedSize: entry.storedSize,
        bytes: decoded.length,
        indexHashHex: entry.hash.toString('hex'),
        sha256: sha256(decoded),
        timestamp: entry.timestamp,
        inspection: inspectEntryData(extension, decoded),
      };
      entries.push(entryRecord);
      const indexed = {
        packageKey: spec.key,
        entryName: entry.name,
        bytes: decoded.length,
        sha256: entryRecord.sha256,
      };
      allEntries.push(indexed);
      if (extension === 'nif' || extension === 'gob' || extension === 'spt') {
        const key = normalizeReferenceName(entry.name);
        const list = referenceIndex.get(key) ?? [];
        list.push(indexed);
        referenceIndex.set(key, list);
      }
      if (extension === 'txt') {
        const artifactKey = `${spec.key}:${entry.name}`;
        const relativeArtifact = `imports/gayax-tobjects/text/${spec.key}/${safeArtifactName(entry.name)}`;
        const artifactPath = path.join(outputProjectRoot, relativeArtifact);
        fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
        fs.writeFileSync(artifactPath, decoded);
        const text = decodeText(decoded);
        textArtifacts.push({
          key: artifactKey,
          packageKey: spec.key,
          entryName: entry.name,
          path: relativeArtifact,
          bytes: decoded.length,
          sha256: entryRecord.sha256,
          lineCount: text.split(/\r\n|\r|\n/).length,
          parsed: parseTextTable(spec.key, entry.name, text),
        });
      } else if (extension === 'gob') {
        const relativeArtifact = `imports/gayax-tobjects/gob/${spec.key}/${safeArtifactName(entry.name)}`;
        const artifactPath = path.join(outputProjectRoot, relativeArtifact);
        fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
        fs.writeFileSync(artifactPath, decoded);
        gobArtifacts.push({
          packageKey: spec.key,
          entryName: entry.name,
          path: relativeArtifact,
          bytes: decoded.length,
          sha256: entryRecord.sha256,
          semanticsStatus: 'unresolved',
        });
      }
    }
    packages.push({
      key: spec.key,
      path: spec.relativePath,
      layer: spec.layer,
      role: spec.role,
      bytes: buffer.length,
      sha256: sha256(buffer),
      version: index.version,
      root: index.root,
      entryCount: entries.length,
      decodedBytes,
      extensionCounts: sortedObjectFromEntries(Object.entries(extensionCounts)),
      entries,
    });
  }

  const textArtifactsWithReferences = textArtifacts.map((artifact) => ({
    ...artifact,
    parsed: attachReferences(artifact.parsed, referenceIndex),
  }));

  const extensionTotals = {};
  for (const entry of allEntries) {
    const extension = extensionOf(entry.entryName);
    extensionTotals[extension] = (extensionTotals[extension] ?? 0) + 1;
  }
  const failedInspections = [];
  for (const pkg of packages) {
    for (const entry of pkg.entries) {
      if (
        entry.inspection.validSignature === false
        || entry.inspection.error
      ) {
        failedInspections.push({
          packageKey: pkg.key,
          entryName: entry.name,
          error: entry.inspection.error ?? 'invalid-signature',
        });
      }
    }
  }
  const parsedGroupTables = textArtifactsWithReferences.filter(
    (artifact) => artifact.parsed.kind === 'model-group',
  );
  const parsedGobTables = textArtifactsWithReferences.filter(
    (artifact) => artifact.parsed.kind === 'gob-group',
  );
  const parsedSptTables = textArtifactsWithReferences.filter(
    (artifact) => artifact.parsed.kind === 'spt-group',
  );
  const parsedNumericTables = textArtifactsWithReferences.filter(
    (artifact) => artifact.parsed.kind === 'numeric-table',
  );
  const parsedAtlasTables = textArtifactsWithReferences.filter(
    (artifact) => artifact.parsed.kind === 'atlas-config',
  );
  const allParsedGroupRecords = [
    ...parsedGroupTables.flatMap((artifact) => artifact.parsed.records),
    ...parsedGobTables.flatMap((artifact) => artifact.parsed.records),
    ...parsedSptTables.flatMap((artifact) => artifact.parsed.records),
  ];
  const matchedArchiveEntries = new Set();
  for (const record of allParsedGroupRecords) {
    for (const match of record.archiveMatches ?? []) {
      matchedArchiveEntries.add(`${match.packageKey}:${match.entryName}`);
    }
  }
  const matchedGroupRecords = allParsedGroupRecords.filter(
    (record) => Array.isArray(record.archiveMatches) && record.archiveMatches.length > 0,
  ).length;

  const summary = {
    packages: packages.length,
    entries: allEntries.length,
    decodedBytes: packages.reduce((sum, pkg) => sum + pkg.decodedBytes, 0),
    extensionCounts: sortedObjectFromEntries(Object.entries(extensionTotals)),
    textArtifacts: textArtifactsWithReferences.length,
    gobArtifacts: gobArtifacts.length,
    modelGroupTables: parsedGroupTables.length,
    modelGroupRecords: parsedGroupTables.reduce(
      (sum, artifact) => sum + artifact.parsed.recordCount,
      0,
    ),
    gobGroupTables: parsedGobTables.length,
    gobGroupRecords: parsedGobTables.reduce(
      (sum, artifact) => sum + artifact.parsed.recordCount,
      0,
    ),
    sptGroupTables: parsedSptTables.length,
    sptGroupRecords: parsedSptTables.reduce(
      (sum, artifact) => sum + artifact.parsed.recordCount,
      0,
    ),
    numericTables: parsedNumericTables.length,
    numericRows: parsedNumericTables.reduce(
      (sum, artifact) => sum + artifact.parsed.recordCount,
      0,
    ),
    atlasConfigs: parsedAtlasTables.length,
    atlasProfiles: parsedAtlasTables.reduce(
      (sum, artifact) => sum + artifact.parsed.profileCount,
      0,
    ),
    atlasRegions: parsedAtlasTables.reduce(
      (sum, artifact) => sum + artifact.parsed.regionCount,
      0,
    ),
    groupRecordsMatchedToArchiveByName: matchedGroupRecords,
    failedFormatInspections: failedInspections.length,
    materializedEntries: textArtifactsWithReferences.length + gobArtifacts.length,
    matchedArchiveEntries: matchedArchiveEntries.size,
  };

  const metadata = {
    schema: TOBJECTS_ARCHIVE_SCHEMA,
    source: TOBJECTS_ARCHIVE_SOURCE,
    evidence: {
      grsPath: 'Resource/TObjects/*.grs',
      decodeRule:
        'URL 索引定位资源字节；现有 decodeGrsResource 对同一固定密钥流异或两次，与资源切片逐字节等价，测试另用 decodeGrsResource 独立复算样本哈希。',
      archivePolicy:
        '只落盘全部 .txt 组表与 .gob 文件；NIF/PNG/DDS/SPT 保留双层哈希、格式头与源位置，不复制大型二进制。',
      basenameMatchingBoundary:
        'archiveMatches 仅证明同一 TObjects 归档内的文件名匹配；不证明 .tob type/id、ObjectSpawn.objectId 或 NIF 材质贴图引用已完成。',
    },
    joinStatus: { ...TOBJECTS_JOIN_STATUS },
    summary,
    packages,
    textArtifacts: textArtifactsWithReferences,
    gobArtifacts,
    failedInspections,
  };
  const metadataBuffer = writeJson(metadataPath, metadata);
  const manifest = {
    output: relativeProjectPath(metadataPath, outputProjectRoot),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    packages: packages.map((pkg) => ({
      key: pkg.key,
      path: pkg.path,
      bytes: pkg.bytes,
      sha256: pkg.sha256,
      entryCount: pkg.entryCount,
      decodedBytes: pkg.decodedBytes,
      extensionCounts: pkg.extensionCounts,
    })),
    counts: summary,
    joinStatus: { ...TOBJECTS_JOIN_STATUS },
  };
  writeJson(manifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importTobjectsArchive(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已归档 TObjects ${summary.packages} 个 GRS 包、${summary.entries} 个条目；`
      + `NIF ${summary.extensionCounts.nif ?? 0} / PNG ${summary.extensionCounts.png ?? 0}`
      + ` / DDS ${summary.extensionCounts.dds ?? 0} / TXT ${summary.extensionCounts.txt ?? 0}`
      + ` / GOB ${summary.extensionCounts.gob ?? 0} / SPT ${summary.extensionCounts.spt ?? 0}`,
  );
  console.log(
    `组表：模型 ${summary.modelGroupTables} 个/${summary.modelGroupRecords} 行、`
      + `GOB ${summary.gobGroupTables} 个/${summary.gobGroupRecords} 行、`
      + `树木数值表 ${summary.numericRows} 行、草地图集 ${summary.atlasProfiles} 个配置/${summary.atlasRegions} 区域；`
      + `格式异常 ${summary.failedFormatInspections}，joinStatus=${metadata.joinStatus.status}`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
