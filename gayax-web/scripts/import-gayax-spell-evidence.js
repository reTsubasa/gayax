#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ART_DAT_EVIDENCE_BOUNDARY,
  ART_DAT_SLOT_BYTES,
  SPELL_SOUND_EVIDENCE_BOUNDARY,
  parseArtDat,
  parseSpellSoundTable,
} from '../src/spell-evidence-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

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
  'gayax-client',
  'lang',
  '936',
  'dats',
  'art.dat',
);

const MAPPING_BOUNDARY = Object.freeze({
  skillIdToArtId: 'not-evidenced',
  skillIdToMagicId: 'not-evidenced',
  artIdToMagicId: 'not-evidenced',
  artFieldToMagicResource: 'not-evidenced',
  skillIdToEffectSourceId: 'not-evidenced',
  effectSourceIdToWav: 'spellsound.txt-only',
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function relativeProjectPath(filePath, basePath = projectRoot) {
  return path.relative(basePath, filePath).replaceAll('\\', '/');
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClientDir;
  let artDatPath = process.env.GAYAX_ART_DAT || defaultArtDatPath;
  let soundsGrsPath = process.env.GAYAX_SOUNDS_GRS || null;
  let outputProjectRoot = projectRoot;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (
      (argument === '--art' || argument === '--art-dat')
      && argv[index + 1]
    ) {
      artDatPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (
      (argument === '--sounds' || argument === '--sounds-grs')
      && argv[index + 1]
    ) {
      soundsGrsPath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (
      (argument === '--output-project-root' || argument === '--output')
      && argv[index + 1]
    ) {
      outputProjectRoot = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  clientDir = path.resolve(clientDir);
  artDatPath = path.resolve(artDatPath);
  soundsGrsPath = path.resolve(
    soundsGrsPath || path.join(clientDir, 'Resource', 'sounds.grs'),
  );
  outputProjectRoot = path.resolve(outputProjectRoot);
  return { clientDir, artDatPath, soundsGrsPath, outputProjectRoot };
}

function extractSpellSoundTable(soundsGrsPath) {
  const { buffer, index } = readGrsFile(soundsGrsPath);
  const entry = index.entries.find(
    (candidate) => candidate.name.replace(/^\/+/, '').toLowerCase() === 'spellsound.txt',
  );
  if (!entry) {
    throw new Error('sounds.grs 中找不到 /spellsound.txt');
  }
  const decoded = decodeGrsResource(
    buffer,
    index,
    entry,
    createKeyStream(),
  );
  return { buffer, entry, decoded };
}

function archiveRecord(filePath, outputProjectRoot) {
  const bytes = fs.readFileSync(filePath);
  return {
    output: relativeProjectPath(filePath, outputProjectRoot),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

export function importSpellEvidence(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClientDir);
  const artDatPath = path.resolve(options.artDatPath || defaultArtDatPath);
  const soundsGrsPath = path.resolve(
    options.soundsGrsPath || path.join(clientDir, 'Resource', 'sounds.grs'),
  );
  const outputProjectRoot = path.resolve(
    options.outputProjectRoot || projectRoot,
  );
  const outputMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-spell-evidence.json',
  );
  const outputManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-spell-evidence.manifest.json',
  );
  const archiveRoot = path.join(
    outputProjectRoot,
    'imports',
    'gayax-spell-evidence',
    'source',
  );
  const archivedArtDatPath = path.join(archiveRoot, 'art.dat');
  const archivedSpellSoundPath = path.join(archiveRoot, 'spellsound.txt');

  const artDatBuffer = fs.readFileSync(artDatPath);
  const { buffer: soundsBuffer, entry: soundsEntry, decoded: spellSoundBuffer } = (
    extractSpellSoundTable(soundsGrsPath)
  );
  const parsedArtDat = parseArtDat(artDatBuffer);
  const parsedSpellSound = parseSpellSoundTable(spellSoundBuffer);

  fs.mkdirSync(archiveRoot, { recursive: true });
  fs.writeFileSync(archivedArtDatPath, artDatBuffer);
  fs.writeFileSync(archivedSpellSoundPath, spellSoundBuffer);

  const inputs = {
    artDat: {
      source: relativeProjectPath(artDatPath, projectRoot),
      bytes: artDatBuffer.length,
      sha256: sha256(artDatBuffer),
    },
    soundsGrs: {
      source: relativeProjectPath(soundsGrsPath, clientDir),
      bytes: soundsBuffer.length,
      sha256: sha256(soundsBuffer),
      entryName: soundsEntry.name,
      entryOffset: soundsEntry.offset,
      entryStoredSize: soundsEntry.storedSize,
      entryDecodedBytes: spellSoundBuffer.length,
      entryDecodedSha256: sha256(spellSoundBuffer),
    },
  };
  const archive = {
    artDat: archiveRecord(archivedArtDatPath, outputProjectRoot),
    spellSound: archiveRecord(archivedSpellSoundPath, outputProjectRoot),
  };
  const evidence = {
    artDat: ART_DAT_EVIDENCE_BOUNDARY,
    spellSound: SPELL_SOUND_EVIDENCE_BOUNDARY,
    mappingBoundary: MAPPING_BOUNDARY,
  };

  const metadata = {
    schema: 1,
    source: 'client-art-dat-and-spellsound-table',
    status: 'ready',
    evidence,
    inputs,
    archive,
    artDat: parsedArtDat,
    spellSound: parsedSpellSound,
  };
  const metadataBuffer = writeJson(outputMetadataPath, metadata);

  const manifest = {
    schema: 1,
    status: 'ready',
    source: metadata.source,
    output: relativeProjectPath(outputMetadataPath, outputProjectRoot),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    evidence,
    inputs,
    archive,
    counts: {
      artDatSlotBytes: ART_DAT_SLOT_BYTES,
      artDatDeclaredRecords: parsedArtDat.summary.declaredRecords,
      artDatNonPlaceholderRecords: parsedArtDat.summary.nonPlaceholderRecords,
      artDatTrailingEmptySlots: parsedArtDat.layout.trailingEmptySlotCount,
      spellSoundMappings: parsedSpellSound.summary.mappingCount,
      spellSoundEmptySourceIds: parsedSpellSound.summary.emptySourceIdCount,
      spellSoundSourceIdRanges: parsedSpellSound.summary.sourceIdRanges,
      spellSoundEmptySourceIdRanges: parsedSpellSound.summary.emptySourceIdRanges,
    },
    artDatLayout: parsedArtDat.layout,
    artDatUnknownFields: parsedArtDat.unknownFields,
    artDatSummary: parsedArtDat.summary,
    soundMappings: parsedSpellSound.mappings,
    emptySoundSourceIds: parsedSpellSound.emptySourceIds,
  };
  writeJson(outputManifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importSpellEvidence(parseArgs(process.argv.slice(2)));
  const { summary: artSummary } = metadata.artDat;
  const { summary: soundSummary } = metadata.spellSound;
  console.log(
    `已归档 art.dat ${artSummary.declaredRecords} 条声明记录`
      + `（${artSummary.nonPlaceholderRecords} 条非占位、槽长 ${ART_DAT_SLOT_BYTES} B）；`
      + `spellsound.txt ${soundSummary.mappingCount} 条 WAV 映射、`
      + `${soundSummary.emptySourceIdCount} 个空编号`,
  );
  console.log(
    `写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
