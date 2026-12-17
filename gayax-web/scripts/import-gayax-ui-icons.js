#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import {
  UI_ICON_ATLAS_SIZE,
  UI_ICON_CELL_PIXELS,
  UI_ICON_COLUMNS,
  UI_ICON_GROUPS,
  UI_ICON_NO_ICON_CODES,
  UI_ICON_ROWS,
  UI_ICON_SCHEMA,
  UI_ICON_SHEET_SPECS,
} from '../public/ui-icons.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultClientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const sourcePackage = 'Resource/Lang/936/uidata.grs';
const metadataRelativePath = 'imports/gayax-ui-icons.json';
const atlasArchiveRelativeRoot = 'imports/gayax-ui-icons/atlases';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeOutputPath(filePath, outputRoot) {
  return path.relative(outputRoot, filePath).replaceAll('\\', '/');
}

function writeBuffer(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath)) {
    const existing = fs.readFileSync(filePath);
    if (existing.equals(buffer)) return { changed: false, buffer };
  }
  fs.writeFileSync(filePath, buffer);
  return { changed: true, buffer };
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  return {
    ...writeBuffer(filePath, buffer),
    sha256: sha256(buffer),
  };
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClientDir;
  let outputRoot = projectRoot;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--output' && argv[index + 1]) {
      outputRoot = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir, outputRoot };
}

function sourceEntryLookup(index) {
  const entries = new Map();
  for (const entry of index.entries) {
    const key = entry.name.replace(/^\/+/, '').toLowerCase();
    const candidates = entries.get(key) ?? [];
    candidates.push(entry);
    entries.set(key, candidates);
  }
  return entries;
}

function sourceEntryFor(lookup, spec) {
  const candidates = lookup.get(spec.fileName.toLowerCase()) ?? [];
  if (candidates.length !== 1) {
    throw new Error(
      candidates.length === 0
        ? `uidata.grs 缺少图标图集：${spec.sourceEntryName}`
        : `uidata.grs 中图标图集名称重复：${spec.sourceEntryName}`,
    );
  }
  return candidates[0];
}

function validateAtlasPng(decoded, fileName) {
  const header = parsePngHeader(decoded, fileName);
  if (
    header.width !== UI_ICON_ATLAS_SIZE
    || header.height !== UI_ICON_ATLAS_SIZE
  ) {
    throw new Error(
      `图标图集 ${fileName} 尺寸不符：${header.width}×${header.height}，`
        + `期望 ${UI_ICON_ATLAS_SIZE}×${UI_ICON_ATLAS_SIZE}`,
    );
  }
  return header;
}

export function importGayaxUiIcons({
  clientDir = defaultClientDir,
  outputRoot = projectRoot,
} = {}) {
  const resolvedOutputRoot = path.resolve(outputRoot);
  const grsPath = path.resolve(clientDir, sourcePackage);
  if (!fs.existsSync(grsPath)) {
    throw new Error(`未找到原版 uidata.grs：${grsPath}`);
  }

  const grsBuffer = fs.readFileSync(grsPath);
  const { buffer, index } = readGrsFile(grsPath);
  const keyStream = createKeyStream();
  const entriesByLowerName = sourceEntryLookup(index);
  const atlasArchiveRoot = path.join(
    resolvedOutputRoot,
    atlasArchiveRelativeRoot,
  );
  fs.mkdirSync(atlasArchiveRoot, { recursive: true });

  const atlases = [];
  for (const spec of UI_ICON_SHEET_SPECS) {
    const entry = sourceEntryFor(entriesByLowerName, spec);
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    const header = validateAtlasPng(decoded, spec.fileName);
    const outputPath = path.join(atlasArchiveRoot, spec.fileName);
    const written = writeBuffer(outputPath, decoded);
    atlases.push({
      fileName: spec.fileName,
      group: spec.group,
      groupKey: spec.groupKey,
      groupLabel: spec.groupLabel,
      sheet: spec.sheet,
      width: header.width,
      height: header.height,
      columns: UI_ICON_COLUMNS,
      rows: UI_ICON_ROWS,
      cellPixels: UI_ICON_CELL_PIXELS,
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage,
      sourceEntryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      sourceDecodedBytes: entry.size,
      output: relativeOutputPath(outputPath, resolvedOutputRoot),
      url: `/api/ui-icons/atlases/${encodeURIComponent(spec.fileName)}`,
      changed: written.changed,
    });
  }

  const summary = {
    groups: UI_ICON_GROUPS.length,
    atlases: atlases.length,
    cells: atlases.length * UI_ICON_COLUMNS * UI_ICON_ROWS,
    bytes: atlases.reduce((sum, atlas) => sum + atlas.bytes, 0),
  };
  const metadata = {
    schema: UI_ICON_SCHEMA,
    status: 'ready',
    source: 'client-grs-ui-icon-atlases',
    generatedBy: 'scripts/import-gayax-ui-icons.js',
    encoding: {
      format: '0x00GGSSRC',
      fieldLayout: {
        group: 'bits 16-23',
        sheet: 'bits 8-15',
        row: 'bits 4-7',
        column: 'bits 0-3',
      },
      groupCodes: Object.fromEntries(
        UI_ICON_GROUPS.map((group) => [String(group.group), group.key]),
      ),
      noIconCodes: UI_ICON_NO_ICON_CODES.map(
        (code) => `0x${code.toString(16)}`,
      ),
      atlasSize: UI_ICON_ATLAS_SIZE,
      cellPixels: UI_ICON_CELL_PIXELS,
      columns: UI_ICON_COLUMNS,
      rows: UI_ICON_ROWS,
      evidence:
        'Item.icon 与 Skill.iconId 均按 0x00GGSSRC 编码；GG=1 item、2 armor、3 wepon、4 spell；0x10000 为无图标占位，不映射到 row0 col0。',
    },
    sourceArchive: {
      path: sourcePackage,
      bytes: grsBuffer.length,
      sha256: sha256(grsBuffer),
      version: index.version,
      root: index.root,
      entryCount: index.entries.length,
    },
    summary,
    groups: UI_ICON_GROUPS.map((group) => ({
      group: group.group,
      key: group.key,
      label: group.label,
      sheets: Object.entries(group.sheets).map(([sheet, fileName]) => ({
        sheet: Number(sheet),
        fileName,
      })),
    })),
    atlases: atlases.map(({ changed: _changed, ...atlas }) => atlas),
  };

  const metadataPath = path.join(resolvedOutputRoot, metadataRelativePath);
  const metadataWritten = writeJson(metadataPath, metadata);
  return {
    metadata,
    manifest: {
      output: relativeOutputPath(metadataPath, resolvedOutputRoot),
      outputBytes: metadataWritten.buffer.length,
      outputSha256: metadataWritten.sha256,
      changed: metadataWritten.changed,
      counts: summary,
      sourceArchive: metadata.sourceArchive,
      atlases: atlases.map(({ changed: _changed, ...atlas }) => atlas),
    },
  };
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { metadata, manifest } = importGayaxUiIcons(
    parseArgs(process.argv.slice(2)),
  );
  console.log(
    `已导入 ${metadata.summary.atlases} 张原版 UI 图标图集，`
      + `${metadata.summary.cells} 个 ${metadata.encoding.cellPixels}px 单元，`
      + `${metadata.summary.bytes} 字节`,
  );
  console.log(
    `来源 ${metadata.sourceArchive.path}，SHA-256 ${metadata.sourceArchive.sha256}`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，`
      + `${manifest.outputSha256}）`,
  );
}
