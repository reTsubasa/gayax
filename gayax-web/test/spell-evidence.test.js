import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ART_DAT_SLOT_BYTES,
  parseArtDat,
  parseSpellSoundTable,
} from '../src/spell-evidence-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';
import { importSpellEvidence } from '../scripts/import-gayax-spell-evidence.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const artDatPath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'dats',
  'art.dat',
);
const soundsGrsPath = path.join(clientDir, 'Resource', 'sounds.grs');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-spell-evidence.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-spell-evidence.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-spell-evidence');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readDecodedSpellSound() {
  const { buffer, index } = readGrsFile(soundsGrsPath);
  const entry = index.entries.find(
    (candidate) => candidate.name.replace(/^\/+/, '').toLowerCase() === 'spellsound.txt',
  );
  assert.ok(entry, 'sounds.grs 应包含 /spellsound.txt');
  return decodeGrsResource(buffer, index, entry, createKeyStream());
}

test('art.dat 解析固定槽布局、已验字段与未知区原始指纹', () => {
  const buffer = fs.readFileSync(artDatPath);
  const parsed = parseArtDat(buffer);
  assert.equal(buffer.length, 11_416_272);
  assert.equal(sha256(buffer), '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a');
  assert.equal(ART_DAT_SLOT_BYTES, 2928);
  assert.equal(parsed.source.bytes, 11_416_272);
  assert.equal(parsed.source.sha256, sha256(buffer));
  assert.deepEqual(
    {
      slotBytes: parsed.layout.slotBytes,
      headerBytes: parsed.layout.headerBytes,
      totalSlotCount: parsed.layout.totalSlotCount,
      declaredRecordCount: parsed.layout.declaredRecordCount,
      trailingEmptySlotCount: parsed.layout.trailingEmptySlotCount,
    },
    {
      slotBytes: 2928,
      headerBytes: 4,
      totalSlotCount: 3899,
      declaredRecordCount: 3889,
      trailingEmptySlotCount: 10,
    },
  );
  assert.deepEqual(
    parsed.layout.fields.verifiedRecordFields.map((field) => ({
      key: field.key,
      offset: field.offset,
      bytes: field.bytes,
      type: field.type,
    })),
    [
      { key: 'artId', offset: 0x008, bytes: 4, type: 'uint32-le' },
      { key: 'name', offset: 0x010, bytes: 256, type: 'cstring-gbk' },
      { key: 'description1', offset: 0x240, bytes: 255, type: 'cstring-gbk' },
      { key: 'description2', offset: 0x440, bytes: 255, type: 'cstring-gbk' },
      { key: 'description3', offset: 0x640, bytes: 255, type: 'cstring-gbk' },
      { key: 'description4', offset: 0xa78, bytes: 248, type: 'cstring-gbk' },
    ],
  );
  assert.equal(parsed.records.length, 3889);
  assert.deepEqual(
    {
      slotIndex: parsed.records[0].slotIndex,
      sourceOffset: parsed.records[0].sourceOffset,
      artId: parsed.records[0].artId,
      name: parsed.records[0].name,
      descriptions: parsed.records[0].descriptions,
      headerOverlap: parsed.records[0].headerOverlap,
      rawSlotSha256: parsed.records[0].rawSlotSha256,
      unknownFields: parsed.records[0].unknownFields,
    },
    {
      slotIndex: 0,
      sourceOffset: 0,
      artId: 0,
      name: 'str(id=0)',
      descriptions: ['str(id=0)', 'str(id=0)', 'str(id=0)', '火属性伤害'],
      headerOverlap: true,
      rawSlotSha256: '9effac842de2d92ef6b68e2a45ff335c3e42b32f9f8accbfacf9b8bdc86ee18b',
      unknownFields: {
        bytes: 1651,
        sha256: '89113bbbb12641348ece26f24f20ad0a6a9e33124c01077df5bb0278d679c9a2',
      },
    },
  );
  assert.deepEqual(
    {
      artId: parsed.records[1].artId,
      name: parsed.records[1].name,
      descriptions: parsed.records[1].descriptions,
      rawSlotSha256: parsed.records[1].rawSlotSha256,
      unknownFields: parsed.records[1].unknownFields,
    },
    {
      artId: 11,
      name: '火箭',
      descriptions: [
        '身体在燃烧。',
        '$TNAME的身体在燃烧。',
        '0',
        '个体攻击魔法。攻击力高，射程较长。火属性。',
      ],
      rawSlotSha256: '29f65239da655647a72443c37b56cc55785072ded1b2deb95b5fa294c4f48f67',
      unknownFields: {
        bytes: 1655,
        sha256: 'bbca6883db75474f35b782bf7646ce349358604a3171993bb117607f7c3f7853',
      },
    },
  );
  assert.deepEqual(
    {
      artId: parsed.records.at(-1).artId,
      name: parsed.records.at(-1).name,
      descriptions: parsed.records.at(-1).descriptions,
      sourceOffset: parsed.records.at(-1).sourceOffset,
    },
    {
      artId: 70034,
      name: '利伯特城传送书',
      descriptions: ['周围风景变化。', '$TNAME的身体随风消失。', '', ''],
      sourceOffset: 11_384_064,
    },
  );
  assert.deepEqual(parsed.summary, {
    declaredRecords: 3889,
    nonPlaceholderRecords: 3888,
    placeholderRecords: 1,
    uniqueNonPlaceholderArtIds: 3888,
    firstNonPlaceholderArtId: 11,
    lastNonPlaceholderArtId: 70034,
    nonPlaceholderArtIdsStrictlyIncreasing: true,
  });
  assert.equal(parsed.unknownFields.algorithm, 'sha256');
  assert.equal(parsed.unknownFields.bytes, 6_436_291);
  assert.equal(
    parsed.unknownFields.sha256,
    '636d5a6c212cc23afb7faeb1f3566660edbbe2a4e20efc798883611d036d2028',
  );
  assert.deepEqual(parsed.unknownFields.regularSlotRanges, [
    { start: 0, end: 8, bytes: 8 },
    { start: 12, end: 16, bytes: 4 },
    { start: 272, end: 576, bytes: 304 },
    { start: 831, end: 1088, bytes: 257 },
    { start: 1343, end: 1600, bytes: 257 },
    { start: 1855, end: 2680, bytes: 825 },
  ]);
  assert.deepEqual(parsed.unknownFields.slotZeroRanges, [
    { start: 4, end: 8, bytes: 4 },
    { start: 12, end: 16, bytes: 4 },
    { start: 272, end: 576, bytes: 304 },
    { start: 831, end: 1088, bytes: 257 },
    { start: 1343, end: 1600, bytes: 257 },
    { start: 1855, end: 2680, bytes: 825 },
  ]);
  assert.deepEqual(parsed.unknownFields.trailingEmptySlots, {
    bytes: 29_280,
    allZero: true,
    sha256: '663bbdda6e7e5091ac736e5ab02fefeff26b4f5821f041986f2189ceb90b416f',
  });
});

test('art.dat 未知区指纹对原始字节变化敏感且拒绝破坏槽边界', () => {
  const originalBuffer = fs.readFileSync(artDatPath);
  const modifiedBuffer = Buffer.from(originalBuffer);
  modifiedBuffer[ART_DAT_SLOT_BYTES + 0x110] ^= 0x01;
  const original = parseArtDat(originalBuffer);
  const modified = parseArtDat(modifiedBuffer);
  assert.equal(modified.records[1].artId, original.records[1].artId);
  assert.equal(modified.records[1].name, original.records[1].name);
  assert.deepEqual(modified.records[1].descriptions, original.records[1].descriptions);
  assert.notEqual(modified.records[1].rawSlotSha256, original.records[1].rawSlotSha256);
  assert.notEqual(
    modified.records[1].unknownFields.sha256,
    original.records[1].unknownFields.sha256,
  );
  assert.notEqual(modified.unknownFields.sha256, original.unknownFields.sha256);

  assert.throws(
    () => parseArtDat(Buffer.alloc(100)),
    /不是固定槽长 2928 的整数倍/,
  );
  assert.throws(
    () => parseArtDat(Buffer.alloc(ART_DAT_SLOT_BYTES)),
    /声明记录数 0/,
  );

  const unterminatedName = Buffer.alloc(ART_DAT_SLOT_BYTES);
  unterminatedName.writeUInt32LE(1, 0);
  unterminatedName.writeUInt32LE(11, 0x008);
  unterminatedName.fill(0x41, 0x010, 0x110);
  assert.throws(
    () => parseArtDat(unterminatedName),
    /字段 name 在 256 B 内缺少 NUL 终止符/,
  );

  const nonzeroTrailingSlot = Buffer.alloc(ART_DAT_SLOT_BYTES * 2);
  nonzeroTrailingSlot.writeUInt32LE(1, 0);
  nonzeroTrailingSlot.writeUInt32LE(11, 0x008);
  nonzeroTrailingSlot[ART_DAT_SLOT_BYTES] = 1;
  assert.throws(
    () => parseArtDat(nonzeroTrailingSlot),
    /尾部槽包含非零字节/,
  );
});

test('spellsound.txt 无损解析 109 条映射、4 个空编号与分段统计', () => {
  const buffer = readDecodedSpellSound();
  assert.equal(buffer.length, 2248);
  assert.equal(sha256(buffer), 'c75bfea0a077d2c2677a6ca6fbce800c1a71e9e49c6fb3d4a58fe50605a987b3');
  const parsed = parseSpellSoundTable(buffer);
  assert.equal(parsed.source.bytes, 2248);
  assert.equal(parsed.source.sha256, sha256(buffer));
  assert.deepEqual(parsed.source.lineEndings, { crlf: 116, lf: 0, cr: 0 });
  assert.deepEqual(parsed.markers, {
    beginSourceId: 1,
    endSourceId: 1,
    eof: 1,
  });
  assert.equal(parsed.mappings.length, 109);
  assert.deepEqual(parsed.mappings[0], {
    effectSourceId: 401,
    fileName: 'common_cast1.wav',
  });
  assert.deepEqual(parsed.mappings[95], {
    effectSourceId: 496,
    fileName: 'ni_2161.wav',
  });
  assert.deepEqual(parsed.mappings.at(-1), {
    effectSourceId: 616,
    fileName: 'cra_fail.wav',
  });
  assert.deepEqual(parsed.emptySourceIds, [606, 607, 608, 609]);
  assert.deepEqual(parsed.summary, {
    mappingCount: 109,
    emptySourceIdCount: 4,
    firstEffectSourceId: 401,
    lastEffectSourceId: 616,
    effectSourceIdsStrictlyIncreasing: true,
    sourceIdRanges: [
      { start: 401, end: 496, count: 96 },
      { start: 600, end: 605, count: 6 },
      { start: 610, end: 616, count: 7 },
    ],
    emptySourceIdRanges: [
      { start: 606, end: 609, count: 4 },
    ],
  });
  assert.equal(
    parsed.mappings.some((mapping) => mapping.fileName.includes('..')),
    false,
  );
  assert.equal(
    new Set(parsed.mappings.map((mapping) => mapping.effectSourceId)).size,
    parsed.mappings.length,
  );
});

test('spellsound.txt 拒绝重复编号、路径穿越与不完整区块', () => {
  assert.throws(
    () => parseSpellSoundTable(
      '#BeginSourceID\r\n#401 a.wav\r\n#401 b.wav\r\n#EndSourceID\r\n#EOF\r\n',
    ),
    /编号重复：401/,
  );
  assert.throws(
    () => parseSpellSoundTable(
      '#BeginSourceID\r\n#401 ../a.wav\r\n#EndSourceID\r\n#EOF\r\n',
    ),
    /WAV 文件名无效/,
  );
  assert.throws(
    () => parseSpellSoundTable(
      '#BeginSourceID\r\n#401 a.wav\r\n#EndSourceID\r\n',
    ),
    /缺少完整的 SourceID 区块或 EOF 标记/,
  );
  assert.throws(
    () => parseSpellSoundTable(
      '#BeginSourceID\r\n#401 a.wav\r\n#EndSourceID\r\nunknown\r\n#EOF\r\n',
    ),
    /不在 SourceID 区块内/,
  );
});

test('归档产物字段完整且明确保留未证明映射边界', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  const metadataBytes = fs.readFileSync(metadataPath);
  const manifestBytes = fs.readFileSync(manifestPath);
  assert.equal(metadata.source, 'client-art-dat-and-spellsound-table');
  assert.equal(metadata.status, 'ready');
  assert.equal(manifest.status, 'ready');
  assert.equal(manifest.output, 'imports/gayax-spell-evidence.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(
    metadata.artDat.source.sha256,
    '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a',
  );
  assert.equal(
    metadata.spellSound.source.sha256,
    'c75bfea0a077d2c2677a6ca6fbce800c1a71e9e49c6fb3d4a58fe50605a987b3',
  );
  assert.equal(
    metadata.inputs.soundsGrs.sha256,
    '5b531c5b744c5f19bf6ff29ae38ce7f34f64109b56b458d20b78cabe6f484399',
  );
  assert.equal(metadata.inputs.soundsGrs.entryName, '/spellsound.txt');
  assert.equal(metadata.artDat.records.length, 3889);
  assert.equal(metadata.artDat.records[1].name, '火箭');
  assert.equal(metadata.spellSound.mappings.length, 109);
  assert.deepEqual(metadata.spellSound.emptySourceIds, [606, 607, 608, 609]);
  assert.equal(metadata.spellSound.mappings[0].fileName, 'common_cast1.wav');

  assert.equal(metadata.evidence.artDat.skillIdToArtId, 'not-evidenced');
  assert.equal(metadata.evidence.artDat.skillIdToMagicId, 'not-evidenced');
  assert.equal(metadata.evidence.artDat.artIdToMagicId, 'not-evidenced');
  assert.equal(metadata.evidence.artDat.artFieldToMagicResource, 'not-evidenced');
  assert.equal(metadata.evidence.spellSound.skillIdToEffectSourceId, 'not-evidenced');
  assert.equal(metadata.evidence.spellSound.playbackTiming, 'not-evidenced');
  assert.deepEqual(metadata.evidence.mappingBoundary, {
    skillIdToArtId: 'not-evidenced',
    skillIdToMagicId: 'not-evidenced',
    artIdToMagicId: 'not-evidenced',
    artFieldToMagicResource: 'not-evidenced',
    skillIdToEffectSourceId: 'not-evidenced',
    effectSourceIdToWav: 'spellsound.txt-only',
  });
  assert.equal(
    manifest.evidence.mappingBoundary.artIdToMagicId,
    'not-evidenced',
  );
  assert.deepEqual(manifest.counts, {
    artDatSlotBytes: 2928,
    artDatDeclaredRecords: 3889,
    artDatNonPlaceholderRecords: 3888,
    artDatTrailingEmptySlots: 10,
    spellSoundMappings: 109,
    spellSoundEmptySourceIds: 4,
    spellSoundSourceIdRanges: [
      { start: 401, end: 496, count: 96 },
      { start: 600, end: 605, count: 6 },
      { start: 610, end: 616, count: 7 },
    ],
    spellSoundEmptySourceIdRanges: [
      { start: 606, end: 609, count: 4 },
    ],
  });

  assert.deepEqual(
    fs.readFileSync(path.join(archiveRoot, 'source', 'art.dat')),
    fs.readFileSync(artDatPath),
  );
  assert.deepEqual(
    fs.readFileSync(path.join(archiveRoot, 'source', 'spellsound.txt')),
    readDecodedSpellSound(),
  );
  assert.equal(manifestBytes.length > 0, true);
});

test('spell evidence 导入器在临时输出目录可逐字节确定性重跑', () => {
  const outputProjectRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-spell-evidence-'),
  );
  const tempMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-spell-evidence.json',
  );
  const tempManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-spell-evidence.manifest.json',
  );
  try {
    const first = importSpellEvidence({
      clientDir,
      artDatPath,
      soundsGrsPath,
      outputProjectRoot,
    });
    const firstMetadataBytes = fs.readFileSync(tempMetadataPath);
    const firstManifestBytes = fs.readFileSync(tempManifestPath);
    const second = importSpellEvidence({
      clientDir,
      artDatPath,
      soundsGrsPath,
      outputProjectRoot,
    });
    assert.deepEqual(second.manifest, first.manifest);
    assert.deepEqual(fs.readFileSync(tempMetadataPath), firstMetadataBytes);
    assert.deepEqual(fs.readFileSync(tempManifestPath), firstManifestBytes);
    assert.deepEqual(firstMetadataBytes, fs.readFileSync(metadataPath));
    assert.deepEqual(firstManifestBytes, fs.readFileSync(manifestPath));
    assert.deepEqual(
      fs.readFileSync(
        path.join(outputProjectRoot, 'imports', 'gayax-spell-evidence', 'source', 'art.dat'),
      ),
      fs.readFileSync(artDatPath),
    );
    assert.deepEqual(
      fs.readFileSync(
        path.join(
          outputProjectRoot,
          'imports',
          'gayax-spell-evidence',
          'source',
          'spellsound.txt',
        ),
      ),
      readDecodedSpellSound(),
    );
    assert.equal(first.metadata.artDat.records.length, 3889);
    assert.equal(second.metadata.spellSound.mappings.length, 109);
  } finally {
    fs.rmSync(outputProjectRoot, { recursive: true, force: true });
  }
});
