import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadCombatArtCatalog } from './combat-art.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const soundRoot = path.join(
  projectRoot,
  'imports',
  'gayax-combat-art',
  'source',
  'sound',
);
const validSoundName = /^[A-Za-z0-9_]+\.wav$/;

function emptySummary(status = 'unavailable') {
  return {
    schema: 1,
    status,
    source: 'server-art-table-and-client-theme-art-resources',
    counts: {
      artRows: 0,
      activeArtRows: 0,
      referencedVisualIds: 0,
      resolvedVisualIds: 0,
      referencedSoundIds: 0,
      resolvedSoundIds: 0,
      wavFiles: 0,
    },
    resolvedSounds: [],
    missing: {
      visualAssets: [],
      soundAssets: [],
    },
    defaultMappings: null,
    timing: null,
    evidence: null,
    limitations: [],
  };
}

export function getCombatArtMetadata() {
  try {
    return loadCombatArtCatalog();
  } catch {
    return null;
  }
}

export function combatArtSummary() {
  const metadata = getCombatArtMetadata();
  if (!metadata) return emptySummary();
  const resolvedSounds = (metadata.sounds ?? [])
    .filter((entry) => entry.status === 'resolved')
    .map((entry) => ({
      soundId: entry.soundId,
      fileName: entry.fileName,
      url: entry.url,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sourceEntryName: entry.sourceEntryName,
    }));
  return {
    schema: metadata.schema ?? 1,
    status: metadata.status ?? 'ready',
    source: metadata.source,
    counts: metadata.counts ?? emptySummary().counts,
    timing: metadata.timing ?? null,
    defaultMappings: metadata.defaultMappings ?? null,
    evidence: metadata.evidence ?? null,
    limitations: metadata.limitations ?? [],
    missing: metadata.missing ?? {
      visualAssets: [],
      soundAssets: [],
    },
    resolvedSounds,
  };
}

export function getCombatArtSound(fileName) {
  const safeName = typeof fileName === 'string' ? fileName.trim() : '';
  if (!validSoundName.test(safeName)) return null;
  const metadata = getCombatArtMetadata();
  if (!metadata) return null;
  const entry = (metadata.sounds ?? []).find(
    (candidate) => (
      candidate.status === 'resolved'
      && candidate.fileName === safeName
    ),
  );
  if (!entry?.output) return null;
  const filePath = path.resolve(projectRoot, entry.output);
  const rootPrefix = `${path.resolve(soundRoot)}${path.sep}`;
  if (!filePath.startsWith(rootPrefix) || path.basename(filePath) !== entry.fileName) {
    return null;
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile() || stat.size !== entry.bytes) return null;
  return {
    filePath,
    bytes: stat.size,
    fileName: entry.fileName,
    soundId: entry.soundId,
    sha256: entry.sha256,
    contentType: 'audio/wav',
  };
}
