#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  COMBAT_ART_SPELLBOOK_EVIDENCE,
  ART_TIMING_TICK_MS,
  DEFAULT_CLASS_ART_MAPPINGS,
  DEFAULT_COMMON_ART_MAPPING,
  STAGE_DEFINITIONS,
  buildArtStages,
  buildDefaultArtMappings,
  normalizeArtTableRow,
} from '../src/combat-art.js';
import {
  parseArtDat,
  parseSpellSoundTable,
} from '../src/spell-evidence-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';
import {
  DEFAULT_VMDK_DIR,
  extractVmdkFiles,
} from './import-gayax-patrol-nodes.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const defaultArtDatPath = path.join(
  projectRoot,
  'imports',
  'gayax-spell-evidence',
  'source',
  'art.dat',
);
const defaultSpellSoundPath = path.join(
  projectRoot,
  'imports',
  'gayax-spell-evidence',
  'source',
  'spellsound.txt',
);
const defaultMagicMetadataPath = path.join(
  projectRoot,
  'imports',
  'gayax-magic-assets.json',
);
const defaultArchiveSourceDir = path.join(
  projectRoot,
  'imports',
  'gayax-combat-art',
  'source',
);
const SERVER_TABLE_PATH = '/lib/mysql/NewWorld/Art';

export const COMBAT_ART_SOURCE_EXPECTATIONS = Object.freeze({
  frm: Object.freeze({
    path: `${SERVER_TABLE_PATH}.frm`,
    bytes: 16831,
    sha256: '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  }),
  myd: Object.freeze({
    path: `${SERVER_TABLE_PATH}.MYD`,
    bytes: 2426736,
    sha256: 'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  }),
});

const VALID_WAV_NAME = /^[A-Za-z0-9_]+\.wav$/;
const ART_ACTIVE_STATES = Object.freeze([0xff, 0xfd]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativePath(filePath, basePath = projectRoot) {
  return path.relative(basePath, filePath).replaceAll('\\', '/');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function parseArgs(argv) {
  const options = { extract: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--extract') {
      options.extract = true;
    } else if (argument === '--output' && argv[index + 1]) {
      options.outputProjectRoot = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--vmdk' && argv[index + 1]) {
      options.vmdkDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--server-dir' && argv[index + 1]) {
      options.serverDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--client' && argv[index + 1]) {
      options.clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--art-dat' && argv[index + 1]) {
      options.artDatPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--spell-sound' && argv[index + 1]) {
      options.spellSoundPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--sounds' && argv[index + 1]) {
      options.soundsGrsPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--magic' && argv[index + 1]) {
      options.magicMetadataPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (argument === '--source-dir' && argv[index + 1]) {
      options.sourceDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return options;
}

function readExpectedTableFiles(options) {
  const specs = Object.entries(COMBAT_ART_SOURCE_EXPECTATIONS).map(
    ([key, spec]) => ({ key, ...spec }),
  );
  if (options.extract) {
    const extracted = extractVmdkFiles(
      options.vmdkDir || DEFAULT_VMDK_DIR,
      specs,
    );
    for (const spec of specs) {
      const file = extracted.files[spec.key];
      if (file.buffer.length !== spec.bytes || sha256(file.buffer) !== spec.sha256) {
        throw new Error(
          `VMDK 提取的 ${spec.path} 与已验证 Art 表不一致`,
        );
      }
    }
    return {
      frm: extracted.files.frm.buffer,
      myd: extracted.files.myd.buffer,
    };
  }

  const sourceDir = options.sourceDir
    || (
      options.serverDir
        ? path.join(options.serverDir, 'mysql', 'NewWorld')
        : defaultArchiveSourceDir
    );
  const frmPath = path.join(sourceDir, options.serverDir ? 'Art.frm' : 'Art.frm');
  const mydPath = path.join(sourceDir, options.serverDir ? 'Art.MYD' : 'Art.MYD');
  if (!fs.existsSync(frmPath) || !fs.existsSync(mydPath)) {
    throw new Error(
      '未找到归档 Art 表，请先运行 node scripts/import-gayax-combat-art.js --extract',
    );
  }
  const frm = fs.readFileSync(frmPath);
  const myd = fs.readFileSync(mydPath);
  if (
    frm.length !== COMBAT_ART_SOURCE_EXPECTATIONS.frm.bytes
    || sha256(frm) !== COMBAT_ART_SOURCE_EXPECTATIONS.frm.sha256
  ) {
    throw new Error('Art.frm 与已验证哈希不一致');
  }
  if (
    myd.length !== COMBAT_ART_SOURCE_EXPECTATIONS.myd.bytes
    || sha256(myd) !== COMBAT_ART_SOURCE_EXPECTATIONS.myd.sha256
  ) {
    throw new Error('Art.MYD 与已验证哈希不一致');
  }
  return { frm, myd };
}

function writeArchiveTableFile(targetPath, buffer) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  if (fs.existsSync(targetPath)) {
    const existing = fs.readFileSync(targetPath);
    if (existing.equals(buffer)) return;
  }
  fs.writeFileSync(targetPath, buffer);
}

function countRecordStates(buffer, recordLength) {
  const counts = {};
  for (
    let offset = 0;
    offset < buffer.length;
    offset += recordLength
  ) {
    const state = String(buffer[offset]);
    counts[state] = (counts[state] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts)
      .map(([state, count]) => [Number(state), count])
      .sort(([left], [right]) => left - right),
  );
}

function archiveColumns(columns) {
  return columns.map((column) => ({
    name: column.name,
    type: column.type,
    recordWidth: column.recordWidth,
    intervalLabels: Array.isArray(column.intervalLabels)
      ? column.intervalLabels
      : null,
  }));
}

function validateWave(buffer, fileName) {
  if (
    buffer.length < 12
    || buffer.toString('ascii', 0, 4) !== 'RIFF'
    || buffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error(`声音资源 ${fileName} 不是有效 RIFF/WAVE`);
  }
  const declaredBytes = buffer.readUInt32LE(4) + 8;
  if (declaredBytes !== buffer.length) {
    throw new Error(
      `声音资源 ${fileName} RIFF 长度不一致: ${declaredBytes}/${buffer.length}`,
    );
  }
}

function buildMagicIndexes(magicMetadata) {
  const nifById = new Map();
  for (const nif of magicMetadata.nifs ?? []) {
    const id = Number.parseInt(nif.id, 10);
    if (Number.isSafeInteger(id) && id > 0) {
      nifById.set(id, nif);
    }
  }
  const pngByStem = new Map();
  for (const texture of magicMetadata.textures ?? []) {
    if (!/^\d{4}$/.test(texture.stem)) continue;
    const stem = texture.stem;
    if (!pngByStem.has(stem)) pngByStem.set(stem, []);
    pngByStem.get(stem).push(texture);
  }
  for (const frames of pngByStem.values()) {
    frames.sort((left, right) => left.frameIndex - right.frameIndex);
  }
  return { nifById, pngByStem };
}

function nifDurationMs(nif) {
  let maximum = 0;
  for (const keyframe of nif?.controllers?.keyframe ?? []) {
    for (const field of ['endTime', 'startTime']) {
      const value = Number(keyframe?.[field]);
      if (Number.isFinite(value) && value > maximum) {
        maximum = value;
      }
    }
  }
  return maximum > 0 ? Math.round(maximum * 1000) : null;
}

function collectReferencedIds(rows) {
  const visualIds = new Set();
  const soundIds = new Set();
  for (const row of rows) {
    for (const stage of STAGE_DEFINITIONS) {
      if (stage.soundField) {
        const soundId = Number(row[stage.soundField]) || 0;
        if (soundId > 0) soundIds.add(soundId);
      }
      for (let slot = 1; slot <= 4; slot += 1) {
        const visualId = Number(row[`${stage.name}visual${slot}`]) || 0;
        if (visualId > 0) visualIds.add(visualId);
      }
    }
  }
  return {
    visualIds: [...visualIds].sort((left, right) => left - right),
    soundIds: [...soundIds].sort((left, right) => left - right),
  };
}

function buildVisualAssets(magicMetadata) {
  const indexes = buildMagicIndexes(magicMetadata);
  return (visualIds) => visualIds.map((visualId) => {
    const stem = String(visualId).padStart(4, '0');
    const nif = indexes.nifById.get(visualId) ?? null;
    const frames = indexes.pngByStem.get(stem) ?? [];
    const missingNif = !nif;
    const missingPng = frames.length === 0;
    const resolved = !missingNif && !missingPng;
    const missingReason = missingNif && missingPng
      ? 'nif-and-png-missing'
      : missingNif
        ? 'nif-missing'
        : missingPng
          ? 'png-frames-missing'
          : null;
    return {
      visualId,
      stem,
      status: resolved ? 'resolved' : 'missing',
      missingReason,
      evidence: 'visual-id-to-four-digit-magic-resource-stem',
      nif: nif
        ? {
            id: nif.id,
            fileName: nif.fileName,
            entryName: nif.entryName,
            output: nif.output,
            bytes: nif.bytes,
            sha256: nif.sha256,
            parseStatus: nif.parseStatus ?? 'unknown',
            durationMs: nifDurationMs(nif),
          }
        : null,
      pngFrames: frames.map((frame) => ({
        id: frame.id,
        fileName: frame.fileName,
        frameIndex: frame.frameIndex,
        output: frame.output,
        bytes: frame.bytes,
        sha256: frame.sha256,
        width: frame.header?.width ?? null,
        height: frame.header?.height ?? null,
        url: `/api/magic-assets/textures/${frame.fileName}`,
      })),
    };
  });
}

function buildSoundAssets({
  soundIds,
  spellSoundMappings,
  soundsBuffer,
  soundsIndex,
  keyStream,
  outputArchiveRoot,
  outputProjectRoot,
}) {
  const mappingById = new Map(
    spellSoundMappings.map((mapping) => [mapping.effectSourceId, mapping]),
  );
  const grsEntryByName = new Map(
    soundsIndex.entries.map((entry) => [
      entry.name.replace(/^\/+/, '').toLowerCase(),
      entry,
    ]),
  );
  const soundDirectory = path.join(outputArchiveRoot, 'sound');
  fs.mkdirSync(soundDirectory, { recursive: true });
  const sounds = soundIds.map((soundId) => {
    const mapping = mappingById.get(soundId) ?? null;
    if (!mapping) {
      return {
        soundId,
        status: 'missing',
        missingReason: 'spellsound-mapping-missing',
        fileName: null,
        mappingFileName: null,
        url: null,
        bytes: 0,
        sha256: null,
        output: null,
      };
    }
    if (!VALID_WAV_NAME.test(mapping.fileName)) {
      throw new Error(`sounds 映射文件名非法: ${mapping.fileName}`);
    }
    const entry = grsEntryByName.get(mapping.fileName.toLowerCase()) ?? null;
    if (!entry) {
      return {
        soundId,
        status: 'missing',
        missingReason: 'sound-file-missing',
        fileName: mapping.fileName,
        mappingFileName: mapping.fileName,
        url: null,
        bytes: 0,
        sha256: null,
        output: null,
      };
    }
    const decoded = decodeGrsResource(
      soundsBuffer,
      soundsIndex,
      entry,
      keyStream,
    );
    validateWave(decoded, mapping.fileName);
    const targetPath = path.join(soundDirectory, mapping.fileName);
    fs.writeFileSync(targetPath, decoded);
    return {
      soundId,
      status: 'resolved',
      missingReason: null,
      fileName: mapping.fileName,
      mappingFileName: mapping.fileName,
      url: `/api/combat-art/sounds/${mapping.fileName}`,
      sourceEntryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      bytes: decoded.length,
      sha256: sha256(decoded),
      output: relativePath(targetPath, outputProjectRoot),
    };
  });
  return sounds;
}

function countBy(items, getter) {
  const counts = {};
  for (const item of items) {
    const key = String(getter(item));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function buildEvidence() {
  return {
    confidence: 'A-table-and-runtime-evidence',
    verified: [
      'Art.frm 列结构、固定 624 B 行宽、3889 条物理记录及 0xfd/0xff 状态行完整读取。',
      '3888 个非零 ArtID 与客户端 art.dat 的 ArtID 一一匹配，名称与四段描述按 ArtID 关联。',
      '默认法术书与快捷栏、显式 ArtID 最低等级校验、新 Art 抄写、满级替换及入区重建规则均来自服务端函数。',
      'Art 的 60 个引用 sound ID 中 54 个经 spellsound.txt 映射并在 sounds.grs 中提取为有效 RIFF/WAVE。',
      'Art 的 153 个引用 visual ID 中 152 个具有同名四位 NIF 与 PNG 帧；visual 108 缺失。',
    ],
    timing: {
      unit: '100ms',
      sourceAddresses: [
        '0x080632b0',
        '0x080a16c8',
        '0x080a3004',
        '0x080a2dec',
        '0x080a2ef8',
        '0x08100a94',
        '0x08100d00',
      ],
      note: 'cast/bullet/recast 以 500ms 周期推进 5 tick；castingtime/downtime/recastingtime 原始值每 tick=100ms。',
    },
    selection: {
      address: '0x080a4854',
      note: 'DoUpStartCast 读取客户端 ArtID；find_art_table / is_usable_art / is_scribed_art 校验存在、职业、已抄写与最低技能等级，不检查最高技能等级。',
    },
    spellbook: COMBAT_ART_SPELLBOOK_EVIDENCE,
    stageTiming: 'web-replica-ordered-fallback',
    stageSlotSemantics: 'not-evidenced',
    visualStartEndSemantics: 'raw-table-values-not-png-frame-indices',
    visualIdMapping: 'four-digit-file-stem-verified-for-152-of-153-referenced-visual-ids',
    clientRenderBoundary:
      '当前浏览器运行时播放闭合的 PNG 帧与 WAV；NIF 几何与 NIF 控制器动画尚未在浏览器内重建。',
  };
}

export function importCombatArt(options = {}) {
  const outputProjectRoot = path.resolve(
    options.outputProjectRoot || projectRoot,
  );
  const clientDir = path.resolve(options.clientDir || defaultClientDir);
  const artDatPath = path.resolve(options.artDatPath || defaultArtDatPath);
  const spellSoundPath = path.resolve(
    options.spellSoundPath || defaultSpellSoundPath,
  );
  const soundsGrsPath = path.resolve(
    options.soundsGrsPath || path.join(clientDir, 'Resource', 'sounds.grs'),
  );
  const magicMetadataPath = path.resolve(
    options.magicMetadataPath || defaultMagicMetadataPath,
  );
  const outputArchiveRoot = path.join(
    outputProjectRoot,
    'imports',
    'gayax-combat-art',
  );
  const outputSourceRoot = path.join(outputArchiveRoot, 'source');
  const outputMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-combat-art.json',
  );
  const outputManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-combat-art.manifest.json',
  );

  const { frm, myd } = readExpectedTableFiles({
    ...options,
    outputProjectRoot,
  });
  const archivedFrmPath = path.join(outputSourceRoot, 'Art.frm');
  const archivedMydPath = path.join(outputSourceRoot, 'Art.MYD');
  writeArchiveTableFile(archivedFrmPath, frm);
  writeArchiveTableFile(archivedMydPath, myd);

  const artDatBuffer = fs.readFileSync(artDatPath);
  const spellSoundBuffer = fs.readFileSync(spellSoundPath);
  const magicMetadataBuffer = fs.readFileSync(magicMetadataPath);
  const soundsFile = readGrsFile(soundsGrsPath);

  const parsedArtDat = parseArtDat(artDatBuffer);
  const parsedSpellSound = parseSpellSoundTable(spellSoundBuffer);
  const magicMetadata = JSON.parse(magicMetadataBuffer.toString('utf8'));
  const table = readLegacyTableBuffers(frm, myd, {
    activeStates: ART_ACTIVE_STATES,
  });
  if (table.recordLength !== 624 || table.columns.length !== 162) {
    throw new Error(
      `Art 表结构变化: ${table.recordLength} B / ${table.columns.length} 列`,
    );
  }
  if (table.physicalRowCount !== 3889 || table.rows.length !== 3889) {
    throw new Error(
      `Art 行数变化: physical=${table.physicalRowCount}, active=${table.rows.length}`,
    );
  }
  const statusCounts = countRecordStates(myd, table.recordLength);
  if (statusCounts[255] !== 1734 || statusCounts[253] !== 2155) {
    throw new Error(`Art 状态分布变化: ${JSON.stringify(statusCounts)}`);
  }

  const artDatById = new Map(
    parsedArtDat.records.map((record) => [record.artId, record]),
  );
  const tableNonPlaceholderIds = table.rows
    .map((row) => Number(row.ArtID))
    .filter((artId) => artId > 0)
    .sort((left, right) => left - right);
  const clientNonPlaceholderIds = parsedArtDat.records
    .map((record) => record.artId)
    .filter((artId) => artId > 0)
    .sort((left, right) => left - right);
  if (
    tableNonPlaceholderIds.length !== clientNonPlaceholderIds.length
    || tableNonPlaceholderIds.some(
      (artId, index) => artId !== clientNonPlaceholderIds[index],
    )
  ) {
    throw new Error('Art 表与客户端 art.dat 的非零 ArtID 集合不一致');
  }

  const referenced = collectReferencedIds(table.rows);
  const visualAssets = buildVisualAssets(magicMetadata)(referenced.visualIds);
  const sounds = buildSoundAssets({
    soundIds: referenced.soundIds,
    spellSoundMappings: parsedSpellSound.mappings,
    soundsBuffer: soundsFile.buffer,
    soundsIndex: soundsFile.index,
    keyStream: createKeyStream(),
    outputArchiveRoot: outputSourceRoot,
    outputProjectRoot,
  });
  const visualAssetById = new Map(
    visualAssets.map((asset) => [asset.visualId, asset]),
  );
  const soundAssetById = new Map(
    sounds.map((asset) => [asset.soundId, asset]),
  );
  const archivedColumns = archiveColumns(table.columns);
  const defaultMappings = buildDefaultArtMappings(table.rows);

  const arts = table.rows.map((row) => {
    const artId = Number(row.ArtID);
    const placeholder = artId === 0;
    const rawStages = buildArtStages(row);
    const unresolved = [];
    const stages = rawStages.map((stage) => {
      const visuals = stage.visuals.map((visual) => {
        const asset = visualAssetById.get(visual.visualId);
        const resolved = asset?.status === 'resolved';
        if (!resolved) {
          unresolved.push({
            kind: 'visual-asset',
            stage: stage.name,
            slot: visual.slot,
            visualId: visual.visualId,
            reason: asset?.missingReason ?? 'visual-asset-missing',
          });
        }
        return {
          ...visual,
          status: resolved ? 'resolved' : 'missing',
          missingReason: resolved ? null : asset?.missingReason ?? 'visual-asset-missing',
        };
      });
      const soundAsset = stage.soundId > 0
        ? soundAssetById.get(stage.soundId)
        : null;
      if (stage.soundId > 0 && soundAsset?.status !== 'resolved') {
        unresolved.push({
          kind: 'sound-asset',
          stage: stage.name,
          soundId: stage.soundId,
          reason: soundAsset?.missingReason ?? 'sound-asset-missing',
        });
      }
      return {
        ...stage,
        soundStatus: stage.soundId > 0
          ? soundAsset?.status ?? 'missing'
          : null,
        soundFile: soundAsset?.status === 'resolved'
          ? soundAsset.fileName
          : null,
        visuals,
      };
    });
    const clientRecord = artDatById.get(artId) ?? null;
    if (!placeholder && !clientRecord) {
      throw new Error(`art.dat 缺少 ArtID ${artId}`);
    }
    return {
      artId,
      placeholder,
      row,
      normalized: normalizeArtTableRow(row, archivedColumns),
      client: clientRecord
        ? {
            slotIndex: clientRecord.slotIndex,
            sourceOffset: clientRecord.sourceOffset,
            name: clientRecord.name,
            descriptions: clientRecord.descriptions,
            rawSlotSha256: clientRecord.rawSlotSha256,
          }
        : null,
      stages,
      unresolved,
    };
  });

  const resolvedVisualIds = visualAssets
    .filter((asset) => asset.status === 'resolved')
    .map((asset) => asset.visualId);
  const missingVisualAssets = visualAssets
    .filter((asset) => asset.status !== 'resolved')
    .map((asset) => ({
      visualId: asset.visualId,
      status: asset.status,
      reason: asset.missingReason,
    }));
  const resolvedSoundIds = sounds
    .filter((asset) => asset.status === 'resolved')
    .map((asset) => asset.soundId);
  const missingSoundAssets = sounds
    .filter((asset) => asset.status !== 'resolved')
    .map((asset) => ({
      soundId: asset.soundId,
      status: asset.status,
      reason: asset.missingReason,
      mappingFileName: asset.mappingFileName,
    }));
  const artsWithUnresolvedVisuals = arts
    .filter((art) => art.unresolved.some((entry) => entry.kind === 'visual-asset'))
    .map((art) => art.artId)
    .sort((left, right) => left - right);
  const artsWithUnresolvedSounds = arts
    .filter((art) => art.unresolved.some((entry) => entry.kind === 'sound-asset'))
    .map((art) => art.artId)
    .sort((left, right) => left - right);
  const wavFiles = sounds.filter((asset) => asset.status === 'resolved');
  const wavBytes = wavFiles.reduce((total, asset) => total + asset.bytes, 0);
  const wavAggregate = createHash('sha256');
  for (const asset of wavFiles) {
    wavAggregate.update(`${asset.soundId}:${asset.fileName}:${asset.sha256}\n`);
  }

  const inputs = {
    table: {
      originalSource: `${SERVER_TABLE_PATH}.{frm,MYD}`,
      frm: {
        path: 'imports/gayax-combat-art/source/Art.frm',
        bytes: frm.length,
        sha256: sha256(frm),
      },
      myd: {
        path: 'imports/gayax-combat-art/source/Art.MYD',
        bytes: myd.length,
        sha256: sha256(myd),
      },
      recordLength: table.recordLength,
      columns: table.columns.length,
      physicalRows: table.physicalRowCount,
      activeRows: table.rows.length,
      activeStates: [...ART_ACTIVE_STATES],
      statusCounts,
    },
    artDat: {
      path: relativePath(artDatPath),
      bytes: artDatBuffer.length,
      sha256: sha256(artDatBuffer),
      declaredRecords: parsedArtDat.summary.declaredRecords,
      nonPlaceholderRecords: parsedArtDat.summary.nonPlaceholderRecords,
    },
    spellSound: {
      path: relativePath(spellSoundPath),
      bytes: spellSoundBuffer.length,
      sha256: sha256(spellSoundBuffer),
      mappings: parsedSpellSound.summary.mappingCount,
    },
    soundsGrs: {
      path: relativePath(soundsGrsPath, clientDir),
      bytes: soundsFile.buffer.length,
      sha256: sha256(soundsFile.buffer),
      entries: soundsFile.index.entries.length,
    },
    magicAssets: {
      path: relativePath(magicMetadataPath),
      bytes: magicMetadataBuffer.length,
      sha256: sha256(magicMetadataBuffer),
      nifs: magicMetadata.nifs?.length ?? 0,
      textures: magicMetadata.textures?.length ?? 0,
    },
  };
  const evidence = buildEvidence();
  const counts = {
    artRows: arts.length,
    placeholderRows: arts.filter((art) => art.placeholder).length,
    activeArtRows: arts.filter((art) => !art.placeholder).length,
    matchedClientArtRecords: arts.filter(
      (art) => !art.placeholder && art.client !== null,
    ).length,
    skillIds: new Set(
      arts.filter((art) => !art.placeholder).map((art) => art.normalized.skillId),
    ).size,
    scribeTypes: countBy(
      arts.filter((art) => !art.placeholder),
      (art) => art.normalized.scribeTypeId,
    ),
    styles: countBy(
      arts.filter((art) => !art.placeholder),
      (art) => art.normalized.styleId,
    ),
    stageVisualReferences: arts.reduce(
      (total, art) => total + art.stages.reduce(
        (sum, stage) => sum + stage.visuals.length,
        0,
      ),
      0,
    ),
    stageSoundReferences: arts.reduce(
      (total, art) => total + art.stages.filter(
        (stage) => stage.soundId > 0,
      ).length,
      0,
    ),
    referencedVisualIds: visualAssets.length,
    resolvedVisualIds: resolvedVisualIds.length,
    missingVisualIds: missingVisualAssets.length,
    referencedSoundIds: sounds.length,
    mappedSoundIds: sounds.filter((asset) => asset.mappingFileName).length,
    resolvedSoundIds: resolvedSoundIds.length,
    missingSoundIds: missingSoundAssets.length,
    wavFiles: wavFiles.length,
    wavBytes,
    startsWithUnresolvedVisuals: artsWithUnresolvedVisuals.length,
    startsWithUnresolvedSounds: artsWithUnresolvedSounds.length,
    defaultClassMappings: DEFAULT_CLASS_ART_MAPPINGS.length,
  };
  const metadata = {
    schema: 1,
    format: 'gayax-combat-art-catalog-v1',
    source: 'server-art-table-and-client-theme-art-resources',
    status: 'ready',
    evidence,
    timing: {
      unit: '100ms',
      tickMs: ART_TIMING_TICK_MS,
      bulletDistanceFactor: 200,
      stageTiming: 'web-replica-ordered-fallback',
      note: '原始 castingtime/recastingtime/mintime/maxtime/downtime 以 100ms tick 保存；start/end 保留原值，不作为 PNG 帧号。',
    },
    defaultMappings: {
      common: [DEFAULT_COMMON_ART_MAPPING],
      byClass: DEFAULT_CLASS_ART_MAPPINGS,
      ...defaultMappings,
    },
    inputs,
    counts,
    columns: archivedColumns,
    arts,
    visualAssets,
    sounds,
    missing: {
      visualAssets: missingVisualAssets,
      soundAssets: missingSoundAssets,
      startsWithUnresolvedVisuals: artsWithUnresolvedVisuals,
      startsWithUnresolvedSounds: artsWithUnresolvedSounds,
    },
    limitations: [
      '全部 3889 条物理 Art 记录（含 ArtID 0 占位行）均保留；0xfd 与 0xff 均按原表活跃记录处理。',
      'ArtID 0 是占位记录，不参与显式施法、默认映射或学习候选。',
      '默认 Art 映射来自 set_default_spellbook / set_default_shortcut 与已修正的职业顺序。',
      '显式 ArtID 必须存在、与 SkillID 匹配、职业兼容、已抄写并达到 minskillvalue；施法不检查 maxskillvalue。',
      '未提供 ArtID 时优先使用法术书中当前技能已抄写的 Art，其次使用默认映射或唯一的 scribe_type=2 候选。',
      'Art visual 108 在 magic.grs / magic_png.grs 中没有同名 NIF 与 PNG，涉及 Art 3151..3160，明确记为未闭合。',
      'sound ID 23/55/617/618/619/620 在 spellsound.txt 中无映射，明确记为未闭合。',
      '视觉阶段 slot 1..4 的业务语义尚未取证；本归档不推断它们是随机候选、方向还是同步图层。',
      'visualstart/visualend 数值已原样保存，但不解释为 PNG frameIndex。',
      '浏览器端以原版 PNG 帧与 WAV 作为当前渲染闭包；原版 NIF 网格与控制器的 3D 重建仍待后续工作。',
      'Web 分阶段延迟使用显式标注的 ordered fallback；服务端 100ms tick 与 bulletspeed 公式已单独保留为原版证据。',
    ],
  };
  const metadataBuffer = writeJson(outputMetadataPath, metadata);
  const archive = {
    frm: {
      output: 'imports/gayax-combat-art/source/Art.frm',
      bytes: frm.length,
      sha256: sha256(frm),
    },
    myd: {
      output: 'imports/gayax-combat-art/source/Art.MYD',
      bytes: myd.length,
      sha256: sha256(myd),
    },
    sounds: {
      directory: 'imports/gayax-combat-art/source/sound',
      files: wavFiles.length,
      bytes: wavBytes,
      aggregateSha256: wavAggregate.digest('hex'),
    },
  };
  const manifest = {
    schema: 1,
    status: 'ready',
    source: metadata.source,
    output: 'imports/gayax-combat-art.json',
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    evidence,
    defaultMappings: metadata.defaultMappings,
    inputs,
    archive,
    counts,
    missing: metadata.missing,
    limitations: metadata.limitations,
  };
  const manifestBuffer = writeJson(outputManifestPath, manifest);
  return { metadata, manifest, manifestBuffer };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { manifest } = importCombatArt(parseArgs(process.argv.slice(2)));
  console.log(
    `已归档 Art ${manifest.counts.artRows} 条`
      + `（${manifest.counts.activeArtRows} 条有效、${manifest.counts.placeholderRows} 条占位），`
      + `视觉 ${manifest.counts.resolvedVisualIds}/${manifest.counts.referencedVisualIds} 闭合，`
      + `声音 ${manifest.counts.resolvedSoundIds}/${manifest.counts.referencedSoundIds} 闭合`,
  );
  console.log(
    `写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
