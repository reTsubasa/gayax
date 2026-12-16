import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  TOBJECTS_ARCHIVE_PATHS,
  getTobjectsArchiveMetadata,
  getTobjectsArchiveManifest,
  getTobjectsArchiveSummary,
  getTobjectsTextArtifact,
  listTobjectsTextArtifacts,
} from '../src/tobjects-archive.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';
import { importTobjectsArchive } from '../scripts/import-gayax-tobjects.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function listFiles(root) {
  const files = [];
  const visit = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else {
        files.push(path.relative(root, fullPath).replaceAll('\\', '/'));
      }
    }
  };
  visit(root);
  return files.sort();
}

test('TObjects 归档完整记录 28 个包与 5029 个条目并严格保留 join 未决边界', () => {
  const metadata = getTobjectsArchiveMetadata();
  const manifest = getTobjectsArchiveManifest();
  const metadataBytes = fs.readFileSync(TOBJECTS_ARCHIVE_PATHS.metadata);

  assert.equal(metadata.schema, 1);
  assert.equal(metadata.source, 'client-grs-tobjects-resources');
  assert.equal('generatedAt' in metadata, false);
  assert.equal(manifest.output, 'imports/gayax-tobjects.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(metadataBytes.toString('utf8'), `${JSON.stringify(metadata, null, 2)}\n`);
  assert.deepEqual(metadata.joinStatus, {
    status: 'TOBJECTS_JOIN_UNRESOLVED',
    objectSpawnToArchiveEntry: false,
    tobTypeIdToArchiveGroup: false,
    nifMaterialToTexture: false,
  });
  assert.deepEqual(manifest.joinStatus, metadata.joinStatus);
  assert.deepEqual(getTobjectsArchiveSummary().joinStatus, metadata.joinStatus);

  assert.deepEqual(metadata.summary, {
    packages: 28,
    entries: 5029,
    decodedBytes: 313_818_668,
    extensionCounts: {
      dds: 2160,
      gob: 48,
      nif: 757,
      png: 1911,
      spt: 139,
      txt: 14,
    },
    textArtifacts: 14,
    gobArtifacts: 48,
    modelGroupTables: 6,
    modelGroupRecords: 659,
    gobGroupTables: 4,
    gobGroupRecords: 49,
    sptGroupTables: 1,
    sptGroupRecords: 139,
    numericTables: 1,
    numericRows: 139,
    atlasConfigs: 1,
    atlasProfiles: 4,
    atlasRegions: 79,
    groupRecordsMatchedToArchiveByName: 847,
    failedFormatInspections: 0,
    materializedEntries: 62,
    matchedArchiveEntries: 846,
  });
  assert.deepEqual(manifest.counts, metadata.summary);

  assert.equal(metadata.packages.length, 28);
  assert.deepEqual(
    metadata.packages.map((pkg) => pkg.key),
    [
      'noconvert', 'noconvertPng', 'noconvertDds',
      'objects', 'objectsPng', 'objectsDds',
      'building', 'buildingPng', 'buildingDds',
      'trees', 'treesPng', 'treesDds',
      'specials', 'specialsPng', 'specialsDds',
      'grass', 'grassPng', 'grassDds',
      'group0', 'group1', 'group2', 'group3',
      'realtree', 'realtreePng', 'realtreeDds',
      'texturegrass', 'texturegrassPng', 'texturegrassDds',
    ],
  );
  let sourceBytes = 0;
  let entryCount = 0;
  let decodedBytes = 0;
  const totals = {};
  for (const pkg of metadata.packages) {
    const source = fs.readFileSync(path.join(clientDir, pkg.path));
    assert.equal(pkg.bytes, source.length);
    assert.equal(pkg.sha256, sha256(source));
    assert.equal(pkg.entryCount, pkg.entries.length);
    assert.equal(
      pkg.decodedBytes,
      pkg.entries.reduce((sum, entry) => sum + entry.bytes, 0),
    );
    sourceBytes += Math.max(0, pkg.bytes - pkg.decodedBytes);
    entryCount += pkg.entryCount;
    decodedBytes += pkg.decodedBytes;
    for (const [extension, count] of Object.entries(pkg.extensionCounts)) {
      totals[extension] = (totals[extension] ?? 0) + count;
    }
  }
  assert.equal(entryCount, 5029);
  assert.equal(decodedBytes, 313_818_668);
  assert.ok(sourceBytes > 0);
  assert.deepEqual(
    Object.fromEntries(Object.entries(totals).sort(([left], [right]) => left.localeCompare(right))),
    metadata.summary.extensionCounts,
  );
  assert.equal(metadata.failedInspections.length, 0);

  const noconvert = metadata.packages.find((pkg) => pkg.key === 'noconvert');
  assert.equal(
    noconvert.sha256,
    sha256(fs.readFileSync(path.join(clientDir, 'Resource/TObjects/noconvert.grs'))),
  );
  const portalEntries = noconvert.entries.filter(
    (entry) => entry.extension === 'nif',
  );
  assert.deepEqual(
    portalEntries.map((entry) => entry.name).sort(),
    ['/el_portal.NIF', '/es_portal.NIF', '/ge_fire02.NIF', '/ge_portal.NIF', '/portal_1.NIF'],
  );
  for (const entry of portalEntries) {
    assert.equal(entry.inspection.validSignature, true);
    assert.equal(entry.inspection.signature, 'NetImmerse File Format');
    assert.equal(entry.inspection.version, '4.2.1.0');
  }
});

test('门户 NIF、PNG 与 DDS 的双层解码哈希可由原 GRS 独立复算', () => {
  const metadata = getTobjectsArchiveMetadata();
  const expectedSamples = [
    ['noconvert', '/ge_portal.NIF'],
    ['noconvertPng', '/ge_portal_00.png'],
    ['noconvertDds', '/ge_portal_00.dds'],
  ];
  for (const [packageKey, entryName] of expectedSamples) {
    const pkg = metadata.packages.find((candidate) => candidate.key === packageKey);
    const entry = pkg.entries.find((candidate) => candidate.name === entryName);
    assert.ok(entry, `${packageKey} 应包含 ${entryName}`);
    const { buffer, index } = readGrsFile(path.join(clientDir, pkg.path));
    const sourceEntry = index.entries.find((candidate) => candidate.name === entryName);
    const decoded = decodeGrsResource(buffer, index, sourceEntry, createKeyStream());
    assert.equal(entry.bytes, decoded.length);
    assert.equal(entry.sha256, sha256(decoded));
    assert.equal(entry.indexHashHex, sourceEntry.hash.toString('hex'));
    if (entry.extension === 'nif') {
      assert.equal(entry.inspection.format, 'nif');
      assert.equal(entry.inspection.version, '4.2.1.0');
    } else if (entry.extension === 'png') {
      assert.equal(entry.inspection.format, 'png');
      assert.ok(entry.inspection.header.width > 0);
      assert.ok(entry.inspection.header.height > 0);
    } else {
      assert.equal(entry.inspection.format, 'dds');
      assert.ok(entry.inspection.header.width > 0);
      assert.ok(entry.inspection.header.height > 0);
    }
  }
});

test('文本组表、数值表与草地图集按原样落盘并区分可匹配引用和未决语义', () => {
  const artifacts = listTobjectsTextArtifacts();
  assert.equal(artifacts.length, 14);
  assert.equal(getTobjectsTextArtifact('noconvert:/noconvert.txt').text.includes('ge_portal.NIF'), true);
  assert.equal(getTobjectsTextArtifact('missing:/entry.txt'), null);

  const byKey = new Map(artifacts.map((artifact) => [artifact.key, artifact]));
  assert.deepEqual(
    byKey.get('noconvert:/noconvert.txt').parsed.records.map((record) => record.name),
    ['el_portal.NIF', 'es_portal.NIF', 'ge_portal.NIF', 'portal_1.NIF', 'ge_fire02.NIF'],
  );
  assert.equal(byKey.get('objects:/objects.txt').parsed.recordCount, 347);
  assert.equal(byKey.get('trees:/trees.txt').parsed.recordCount, 41);
  assert.equal(byKey.get('specials:/specials.txt').parsed.recordCount, 100);
  assert.equal(byKey.get('grass:/grass.txt').parsed.recordCount, 45);
  assert.equal(byKey.get('building:/building.txt').parsed.recordCount, 121);
  assert.deepEqual(byKey.get('building:/building.txt').parsed.idOnlyRecords, [
    { line: 100, id: 99, rawLine: '99' },
  ]);
  assert.equal(byKey.get('building:/building.txt').parsed.warnings.length, 1);
  for (const artifact of artifacts.filter(
    (candidate) => candidate.parsed.kind === 'model-group'
      || candidate.parsed.kind === 'gob-group'
      || candidate.parsed.kind === 'spt-group',
  )) {
    for (const record of artifact.parsed.records) {
      assert.ok(record.archiveMatches.length >= 1, `${artifact.key} ${record.id} 应匹配归档文件`);
    }
  }
  assert.deepEqual(
    byKey.get('noconvert:/noconvert.txt').parsed.records.map((record) => record.archiveMatches.length),
    [1, 1, 1, 1, 2],
  );

  const gob = byKey.get('group0:/group0.txt');
  assert.equal(gob.parsed.recordCount, 49);
  assert.deepEqual(gob.parsed.duplicateNames, [
    { name: 'el_house03.gob', count: 2 },
    { name: 'el_well.gob', count: 2 },
  ]);
  assert.deepEqual(
    byKey.get('group1:/group1.txt').parsed.records,
    [],
  );

  const treeTable = byKey.get('trees:/table.txt').parsed;
  assert.equal(treeTable.kind, 'numeric-table');
  assert.equal(treeTable.recordCount, 139);
  assert.equal(treeTable.fieldMeaningStatus, 'unresolved');
  assert.ok(treeTable.records.every((record) => record.columnCount === 10));
  assert.deepEqual(treeTable.columnCounts, { 10: 139 });

  const speedTree = byKey.get('realtree:/SpeedTree.txt').parsed;
  assert.equal(speedTree.kind, 'spt-group');
  assert.equal(speedTree.recordCount, 139);
  assert.ok(speedTree.records.every((record) => record.referenceName.endsWith('.spt')));
  assert.ok(speedTree.records.every((record) => record.archiveMatches.length === 1));

  const atlas = byKey.get('texturegrass:/texture.txt').parsed;
  assert.equal(atlas.kind, 'atlas-config');
  assert.deepEqual(
    atlas.profiles.map((profile) => ({
      sheetName: profile.sheetName,
      width: profile.width,
      height: profile.height,
      regionCount: profile.regionCount,
      declaredCountMatches: profile.declaredCountMatches,
    })),
    [
      { sheetName: 'ge_grass.png', width: 256, height: 512, regionCount: 20, declaredCountMatches: true },
      { sheetName: 'es_grass.png', width: 256, height: 512, regionCount: 20, declaredCountMatches: true },
      { sheetName: 'el_grass.png', width: 256, height: 512, regionCount: 19, declaredCountMatches: true },
      { sheetName: 'pk_grass.png', width: 256, height: 512, regionCount: 20, declaredCountMatches: true },
    ],
  );
  assert.equal(atlas.warnings.length, 0);

  const metadata = getTobjectsArchiveMetadata();
  for (const artifact of [...metadata.textArtifacts, ...metadata.gobArtifacts]) {
    const filePath = path.join(projectRoot, artifact.path);
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.length, artifact.bytes);
    assert.equal(sha256(bytes), artifact.sha256);
  }
  assert.deepEqual(
    listFiles(TOBJECTS_ARCHIVE_PATHS.archiveRoot).filter(
      (file) => !file.startsWith('text/') && !file.startsWith('gob/'),
    ),
    [],
  );
  assert.equal(listFiles(TOBJECTS_ARCHIVE_PATHS.archiveRoot).length, 62);
});

test('临时根重复导入与正式清单逐字节一致且不重写正式归档', () => {
  const metadataPath = TOBJECTS_ARCHIVE_PATHS.metadata;
  const manifestPath = TOBJECTS_ARCHIVE_PATHS.manifest;
  const formalMetadata = fs.readFileSync(metadataPath);
  const formalManifest = fs.readFileSync(manifestPath);
  const before = {
    metadataMtime: fs.statSync(metadataPath).mtimeMs,
    manifestMtime: fs.statSync(manifestPath).mtimeMs,
  };
  const outputProjectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-tobjects-'));
  try {
    const { manifest } = importTobjectsArchive({ outputProjectRoot });
    const tempMetadata = fs.readFileSync(
      path.join(outputProjectRoot, 'imports', 'gayax-tobjects.json'),
    );
    const tempManifest = fs.readFileSync(
      path.join(outputProjectRoot, 'imports', 'gayax-tobjects.manifest.json'),
    );
    assert.equal(sha256(tempMetadata), sha256(formalMetadata));
    assert.equal(tempManifest.toString('utf8'), formalManifest.toString('utf8'));
    assert.equal(manifest.output, 'imports/gayax-tobjects.json');
    assert.equal(fs.existsSync(path.join(outputProjectRoot, 'imports/gayax-tobjects/text')), true);
    assert.equal(fs.existsSync(path.join(outputProjectRoot, 'imports/gayax-tobjects/gob')), true);
    assert.equal(fs.existsSync(path.join(outputProjectRoot, 'imports/gayax-tobjects/nif')), false);
    assert.equal(fs.statSync(metadataPath).mtimeMs, before.metadataMtime);
    assert.equal(fs.statSync(manifestPath).mtimeMs, before.manifestMtime);
    assert.equal(sha256(fs.readFileSync(metadataPath)), sha256(formalMetadata));
    assert.equal(sha256(fs.readFileSync(manifestPath)), sha256(formalManifest));
  } finally {
    fs.rmSync(outputProjectRoot, { recursive: true, force: true });
  }
});
