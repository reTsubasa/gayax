#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_VMDK_DIR,
  extractVmdkFiles,
} from './import-gayax-patrol-nodes.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const OBJECT_ARCHIVE_SCHEMA = 1;
export const OBJECT_ARCHIVE_SOURCE = 'legacy-mysql-vmdk-object-layout';
export const DEFAULT_OBJECT_OUTPUT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-objects.json',
);
export const DEFAULT_OBJECT_MANIFEST_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-objects.manifest.json',
);
export const DEFAULT_NAME_TABLE_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'lang',
  '936',
  'string_name.txt',
);

export const OBJECT_SOURCE_FILES = Object.freeze({
  objectFrm: Object.freeze({
    path: '/lib/mysql/NewWorld/Object.frm',
    bytes: 9034,
    sha256: '67c9434f05d1afeb78786d01c5d2e3d2f666abba6383cdd8252c68b38097ed19',
  }),
  objectMyd: Object.freeze({
    path: '/lib/mysql/NewWorld/Object.MYD',
    bytes: 43344,
    sha256: '8587db76b98aba2197f1fc3c9356034962e06e4f2f202035a32382bb1103e3b4',
  }),
  objectMyi: Object.freeze({
    path: '/lib/mysql/NewWorld/Object.MYI',
    bytes: 17408,
    sha256: '7d9fd997335782194a40a2e0b9bc52d8c68c9c1b506e462275b506a846b6cfa4',
  }),
  objectSpawnFrm: Object.freeze({
    path: '/lib/mysql/NewWorld/ObjectSpawn.frm',
  }),
  objectSpawnMyd: Object.freeze({
    path: '/lib/mysql/NewWorld/ObjectSpawn.MYD',
  }),
  spawnGroupFrm: Object.freeze({
    path: '/lib/mysql/NewWorld/SpawnGroup.frm',
  }),
  spawnGroupMyd: Object.freeze({
    path: '/lib/mysql/NewWorld/SpawnGroup.MYD',
  }),
});

const EXPECTED_OBJECT_COLUMNS = [
  ['ObjectId', 'int'],
  ['lookcode', 'int'],
  ['name', 'int'],
  ['model', 'int'],
  ['category', 'enum'],
  ['attribute', 'int'],
  ['height', 'smallint'],
  ['hp', 'int'],
  ['count', 'smallint'],
  ['level', 'tinyint'],
  ['need_artid', 'int'],
  ['RegenRate', 'tinyint'],
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function parseArgs(argv) {
  let vmdkDir = DEFAULT_VMDK_DIR;
  let outputPath = DEFAULT_OBJECT_OUTPUT_PATH;
  let manifestPath = DEFAULT_OBJECT_MANIFEST_PATH;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--vmdk' && argv[index + 1]) {
      vmdkDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--output' && argv[index + 1]) {
      outputPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argv[index] === '--manifest' && argv[index + 1]) {
      manifestPath = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { vmdkDir, outputPath, manifestPath };
}

function readStringNameTable(filePath = DEFAULT_NAME_TABLE_PATH) {
  if (!fs.existsSync(filePath)) return new Map();
  const text = new TextDecoder('gbk')
    .decode(fs.readFileSync(filePath))
    .replaceAll('\r\n', '\n');
  const names = new Map();
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const tab = line.indexOf('\t');
    if (tab <= 0) continue;
    const id = Number(line.slice(0, tab));
    const value = line.slice(tab + 1).trim();
    if (Number.isInteger(id) && value) names.set(id, value);
  }
  return names;
}

function enumLabel(table, columnName, value) {
  const column = table.columns.find((candidate) => candidate.name === columnName);
  return column?.intervalLabels?.[value - 1] ?? null;
}

function countBy(items, selector) {
  const counts = {};
  for (const item of items) {
    const key = String(selector(item));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)),
  );
}

function sourceInputDescriptor(file, expected = null) {
  const bytes = file.buffer.length;
  const digest = sha256(file.buffer);
  if (
    expected?.bytes !== undefined
    && (expected.bytes !== bytes || expected.sha256 !== digest)
  ) {
    throw new Error(
      `${file.path} 校验失败: bytes=${bytes}/${expected.bytes}, sha256=${digest}/${expected.sha256}`,
    );
  }
  return {
    path: file.path,
    bytes,
    sha256: digest,
    inode: file.inode,
  };
}

export function buildObjectArchive({
  vmdkDir = DEFAULT_VMDK_DIR,
  outputPath = DEFAULT_OBJECT_OUTPUT_PATH,
  manifestPath = DEFAULT_OBJECT_MANIFEST_PATH,
  nameTablePath = DEFAULT_NAME_TABLE_PATH,
  write = true,
} = {}) {
  const fileSpecs = Object.entries(OBJECT_SOURCE_FILES).map(([key, spec]) => ({
    key,
    ...spec,
  }));
  const extracted = extractVmdkFiles(vmdkDir, fileSpecs);
  const inputFiles = Object.fromEntries(
    Object.entries(OBJECT_SOURCE_FILES).map(([key, expected]) => {
      const file = extracted.files[key];
      return [key, sourceInputDescriptor(file, expected)];
    }),
  );

  const objectTable = readLegacyTableBuffers(
    extracted.files.objectFrm.buffer,
    extracted.files.objectMyd.buffer,
  );
  if (objectTable.recordLength !== 36) {
    throw new Error(`Object 记录宽度应为 36，实际为 ${objectTable.recordLength}`);
  }
  const objectColumns = objectTable.columns.map((column) => [
    column.name,
    column.type,
  ]);
  if (JSON.stringify(objectColumns) !== JSON.stringify(EXPECTED_OBJECT_COLUMNS)) {
    throw new Error(`Object 列结构不符: ${JSON.stringify(objectColumns)}`);
  }
  if (objectTable.physicalRowCount !== 1204 || objectTable.rows.length !== 1204) {
    throw new Error(
      `Object 行数不符: physical=${objectTable.physicalRowCount}, active=${objectTable.rows.length}`,
    );
  }

  const objectSpawnTable = readLegacyTableBuffers(
    extracted.files.objectSpawnFrm.buffer,
    extracted.files.objectSpawnMyd.buffer,
  );
  if (objectSpawnTable.physicalRowCount !== 2378 || objectSpawnTable.rows.length !== 2378) {
    throw new Error(
      `ObjectSpawn 行数不符: physical=${objectSpawnTable.physicalRowCount}, active=${objectSpawnTable.rows.length}`,
    );
  }
  const spawnGroupTable = readLegacyTableBuffers(
    extracted.files.spawnGroupFrm.buffer,
    extracted.files.spawnGroupMyd.buffer,
  );
  if (spawnGroupTable.physicalRowCount !== 32069 || spawnGroupTable.rows.length !== 32069) {
    throw new Error(
      `SpawnGroup 行数不符: physical=${spawnGroupTable.physicalRowCount}, active=${spawnGroupTable.rows.length}`,
    );
  }

  const names = readStringNameTable(nameTablePath);
  const objects = objectTable.rows
    .map((row) => ({
      ...row,
      nameText: names.get(row.name) ?? null,
      categoryLabel: enumLabel(objectTable, 'category', row.category),
    }))
    .sort((left, right) => left.ObjectId - right.ObjectId);
  const objectsById = new Map(objects.map((row) => [row.ObjectId, row]));

  const spawnGroups = spawnGroupTable.rows
    .map((row) => ({
      ...row,
      typeLabel: enumLabel(spawnGroupTable, 'type', row.type),
    }))
    .sort((left, right) => left.SpawnGroupID - right.SpawnGroupID);
  const spawnGroupsById = new Map(
    spawnGroups.map((row) => [row.SpawnGroupID, row]),
  );

  const objectSpawns = objectSpawnTable.rows
    .map((row) => {
      const object = objectsById.get(row.ObjectId) ?? null;
      const spawnGroup = spawnGroupsById.get(row.SpawnGroupId) ?? null;
      return {
        ...row,
        objectLookupStatus: object ? 'matched' : 'missing',
        object: object
          ? {
              lookcode: object.lookcode,
              name: object.name,
              nameText: object.nameText,
              model: object.model,
              category: object.category,
              categoryLabel: object.categoryLabel,
              attribute: object.attribute,
              height: object.height,
              hp: object.hp,
              count: object.count,
              level: object.level,
              need_artid: object.need_artid,
              RegenRate: object.RegenRate,
            }
          : null,
        spawnGroupLookupStatus: spawnGroup ? 'matched' : 'missing',
        spawnGroup: spawnGroup
          ? {
              ZoneID: spawnGroup.ZoneID,
              EventID: spawnGroup.EventID,
              x: spawnGroup.x,
              y: spawnGroup.y,
              z: spawnGroup.z,
              radius: spawnGroup.radius,
              respawnsec: spawnGroup.respawnsec,
              type: spawnGroup.type,
              typeLabel: spawnGroup.typeLabel,
              PatrolPathID: spawnGroup.PatrolPathID,
              heading: spawnGroup.heading,
              LinkMobFlag: spawnGroup.LinkMobFlag,
              LinkMobRadius: spawnGroup.LinkMobRadius,
              TerritoryRadius: spawnGroup.TerritoryRadius,
            }
          : null,
      };
    })
    .sort((left, right) => left.ObjectSpawnId - right.ObjectSpawnId);

  const missingObjectSpawns = objectSpawns.filter(
    (row) => row.objectLookupStatus === 'missing',
  );
  const missingSpawnGroups = objectSpawns.filter(
    (row) => row.spawnGroupLookupStatus === 'missing',
  );
  const matchedObjectSpawns = objectSpawns.filter(
    (row) => row.objectLookupStatus === 'matched',
  );
  const fullyMatchedObjectSpawns = objectSpawns.filter(
    (row) => (
      row.objectLookupStatus === 'matched'
      && row.spawnGroupLookupStatus === 'matched'
    ),
  );

  const archive = {
    schema: OBJECT_ARCHIVE_SCHEMA,
    source: OBJECT_ARCHIVE_SOURCE,
    evidence: {
      tables: '服务端 MySQL 5.0.15 NewWorld MyISAM 原始表，经稀疏 VMDK + ext3 只读提取。',
      objectColumns:
        'Object.frm 列元数据定义；category enum 标签由 FRM 原始 intervalLabels 解码。',
      joinBoundary:
        'ObjectSpawn.ObjectId → Object.ObjectId 与 ObjectSpawn.SpawnGroupId → '
        + 'SpawnGroup.SpawnGroupID 均为精确数值 join；不一致行显式保留，不补造。',
      environmentBoundary:
        'Object/ObjectSpawn 是服务端可交互资源点表，不等同于客户端 .tob type2/type100 静态布局。',
    },
    enums: {
      objectCategory: objectTable.columns
        .find((column) => column.name === 'category')
        ?.intervalLabels ?? [],
      spawnGroupType: spawnGroupTable.columns
        .find((column) => column.name === 'type')
        ?.intervalLabels ?? [],
    },
    inputs: {
      vmdk: extracted.source,
      files: inputFiles,
      nameTable: fs.existsSync(nameTablePath)
        ? {
            path: relativeProjectPath(nameTablePath),
            bytes: fs.statSync(nameTablePath).size,
            sha256: sha256(fs.readFileSync(nameTablePath)),
          }
        : null,
    },
    summary: {
      objectPhysicalRows: objectTable.physicalRowCount,
      objectRows: objects.length,
      uniqueObjectIds: new Set(objects.map((row) => row.ObjectId)).size,
      objectCategoryCounts: countBy(objects, (row) => row.categoryLabel),
      objectModelCounts: countBy(objects, (row) => row.model),
      objectSpawnPhysicalRows: objectSpawnTable.physicalRowCount,
      objectSpawnRows: objectSpawns.length,
      objectSpawnMatchedObjectRows: matchedObjectSpawns.length,
      objectSpawnMissingObjectRows: missingObjectSpawns.length,
      objectSpawnMatchedSpawnGroupRows:
        objectSpawns.length - missingSpawnGroups.length,
      objectSpawnMissingSpawnGroupRows: missingSpawnGroups.length,
      objectSpawnFullyMatchedRows: fullyMatchedObjectSpawns.length,
      spawnGroupPhysicalRows: spawnGroupTable.physicalRowCount,
      spawnGroupRows: spawnGroups.length,
      spawnGroupTypeCounts: countBy(spawnGroups, (row) => row.typeLabel),
      referencedSpawnGroupRows: new Set(
        objectSpawns.map((row) => row.SpawnGroupId),
      ).size,
    },
    missingObjectSpawns,
    missingSpawnGroups,
    objects,
    objectSpawns,
    spawnGroups,
  };

  const outputBuffer = Buffer.from(`${JSON.stringify(archive, null, 2)}\n`);
  const manifest = {
    schema: OBJECT_ARCHIVE_SCHEMA,
    source: OBJECT_ARCHIVE_SOURCE,
    output: relativeProjectPath(outputPath),
    outputBytes: outputBuffer.length,
    outputSha256: sha256(outputBuffer),
    summary: archive.summary,
    inputs: archive.inputs,
  };
  const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  if (write) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(outputPath, outputBuffer);
    fs.writeFileSync(manifestPath, manifestBuffer);
  }
  return { archive, manifest, outputBuffer, manifestBuffer };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = buildObjectArchive(parseArgs(process.argv.slice(2)));
  const { summary } = result.archive;
  console.log(
    `已归档 Object ${summary.objectRows} 行（${summary.uniqueObjectIds} 个唯一 ID），`
      + `ObjectSpawn ${summary.objectSpawnRows} 行，`
      + `Object join ${summary.objectSpawnMatchedObjectRows}/${summary.objectSpawnRows}，`
      + `SpawnGroup join ${summary.objectSpawnMatchedSpawnGroupRows}/${summary.objectSpawnRows}，`
      + `双侧均匹配 ${summary.objectSpawnFullyMatchedRows}/${summary.objectSpawnRows}。`,
  );
  console.log(
    `输出 ${result.manifest.output}（${result.manifest.outputBytes} B / `
      + `${result.manifest.outputSha256}）`,
  );
}
