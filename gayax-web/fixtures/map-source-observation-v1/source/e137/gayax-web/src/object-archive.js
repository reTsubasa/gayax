import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-objects.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-objects.manifest.json');

export const OBJECT_ARCHIVE_SCHEMA = 1;
export const OBJECT_OBJECT_SPAWN_BOUNDARY =
  'ObjectSpawn 是服务端资源点，不是客户端 .tob 静态建筑布局。';

let cachedArchive = null;

function emptyArchive() {
  return {
    schema: OBJECT_ARCHIVE_SCHEMA,
    source: 'unavailable',
    summary: {},
    enums: { objectCategory: [], spawnGroupType: [] },
    inputs: {},
    missingObjectSpawns: [],
    missingSpawnGroups: [],
    objects: [],
    objectSpawns: [],
    spawnGroups: [],
  };
}

export function getObjectArchive() {
  if (cachedArchive) return cachedArchive;
  if (!fs.existsSync(archivePath)) {
    cachedArchive = emptyArchive();
    return cachedArchive;
  }
  cachedArchive = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  return cachedArchive;
}

export function getObjectArchiveSummary() {
  const archive = getObjectArchive();
  return {
    schema: archive.schema,
    source: archive.source,
    evidence: archive.evidence ?? {},
    summary: archive.summary,
    enums: archive.enums,
    missingObjectSpawns: archive.missingObjectSpawns,
    missingSpawnGroups: archive.missingSpawnGroups,
    boundary: OBJECT_OBJECT_SPAWN_BOUNDARY,
  };
}

export function getObjectArchiveManifest() {
  if (!fs.existsSync(manifestPath)) return null;
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

export const OBJECT_ARCHIVE_PATHS = Object.freeze({
  archive: archivePath,
  manifest: manifestPath,
});
