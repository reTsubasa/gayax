import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-tobjects.json');
const manifestPath = path.join(projectRoot, 'imports', 'gayax-tobjects.manifest.json');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-tobjects');

export const TOBJECTS_ARCHIVE_SCHEMA = 1;
export const TOBJECTS_ARCHIVE_SOURCE = 'client-grs-tobjects-resources';
export const TOBJECTS_JOIN_STATUS = Object.freeze({
  status: 'TOBJECTS_JOIN_UNRESOLVED',
  objectSpawnToArchiveEntry: false,
  tobTypeIdToArchiveGroup: false,
  nifMaterialToTexture: false,
});

let cachedMetadata = null;
let cachedManifest = null;

function readJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} 尚未导入：${path.relative(projectRoot, filePath)}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function getTobjectsArchiveMetadata() {
  if (!cachedMetadata) {
    cachedMetadata = readJson(metadataPath, 'TObjects 归档清单');
  }
  return cachedMetadata;
}

export function getTobjectsArchiveManifest() {
  if (!cachedManifest) {
    cachedManifest = readJson(manifestPath, 'TObjects 归档 manifest');
  }
  return cachedManifest;
}

export function getTobjectsArchiveSummary() {
  const metadata = getTobjectsArchiveMetadata();
  return {
    schema: metadata.schema,
    source: metadata.source,
    joinStatus: metadata.joinStatus,
    summary: metadata.summary,
    archiveRoot: path.relative(projectRoot, archiveRoot).replaceAll('\\', '/'),
  };
}

export function listTobjectsTextArtifacts() {
  return getTobjectsArchiveMetadata().textArtifacts.map((entry) => ({ ...entry }));
}

export function getTobjectsTextArtifact(key) {
  const normalized = String(key ?? '');
  const entry = getTobjectsArchiveMetadata().textArtifacts.find(
    (candidate) => candidate.key === normalized,
  );
  if (!entry) return null;
  const filePath = path.resolve(projectRoot, entry.path);
  const rootWithSeparator = `${archiveRoot}${path.sep}`;
  if (!filePath.startsWith(rootWithSeparator)) {
    throw new Error(`TObjects 文本路径越界：${entry.path}`);
  }
  return {
    ...entry,
    text: fs.readFileSync(filePath, 'utf8'),
  };
}

export const TOBJECTS_ARCHIVE_PATHS = Object.freeze({
  metadata: metadataPath,
  manifest: manifestPath,
  archiveRoot,
});
