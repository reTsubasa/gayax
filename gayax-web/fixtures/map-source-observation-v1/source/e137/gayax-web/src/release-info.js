import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function loadReleaseInfo({
  rootDir = DEFAULT_ROOT,
  packagePath = path.join(rootDir, 'package.json'),
  releaseMapPath = path.join(rootDir, 'release-map.json'),
} = {}) {
  const packageJson = readJson(packagePath);
  const releaseMap = readJson(releaseMapPath);
  const releases = Array.isArray(releaseMap.releases)
    ? releaseMap.releases
    : [];
  const currentRelease = releases.find(
    (release) => release?.version === packageJson.version,
  ) ?? null;
  return Object.freeze({
    name: packageJson.name,
    version: packageJson.version,
    schemaVersion: releaseMap.schemaVersion,
    versioning: releaseMap.versioning,
    currentRelease,
    releases,
  });
}

let cachedReleaseInfo = null;

export function getReleaseInfo() {
  if (!cachedReleaseInfo) {
    cachedReleaseInfo = loadReleaseInfo();
  }
  return cachedReleaseInfo;
}
