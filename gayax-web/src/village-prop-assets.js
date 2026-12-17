import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-village-props');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-village-props.manifest.json',
);

export const VILLAGE_PROP_ASSET_SCHEMA = 1;
export const VILLAGE_PROP_ASSET_MANIFEST_PATH = manifestPath;
export const VILLAGE_PROP_ASSET_ROOT = archiveRoot;

let cachedManifest = null;
const meshCache = new Map();

function readManifest() {
  if (cachedManifest) return cachedManifest;
  if (!fs.existsSync(manifestPath)) {
    cachedManifest = {
      schema: VILLAGE_PROP_ASSET_SCHEMA,
      status: 'unavailable',
      placementStatus: {
        source: 'web-replica-temporary',
        objectSpawnJoinStatus: 'TOBJECTS_JOIN_UNRESOLVED',
        assetOrigin: 'client-tobjects-original',
        originalLayoutRecovered: false,
        collisionApplied: false,
      },
      summary: {
        assets: 0,
        textures: 0,
        vertices: 0,
        triangles: 0,
      },
      assets: [],
      textures: [],
    };
    return cachedManifest;
  }
  cachedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  return cachedManifest;
}

function safeArchivePath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    return null;
  }
  const resolvedRoot = path.resolve(archiveRoot);
  const resolved = path.resolve(projectRoot, relativePath);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return null;
  }
  return resolved;
}

export function getVillagePropAssetManifest() {
  return readManifest();
}

export function villagePropAssetSummary() {
  const manifest = readManifest();
  return {
    schema: manifest.schema,
    status: manifest.status,
    source: manifest.source ?? null,
    packageFormat: manifest.packageFormat ?? null,
    placementStatus: manifest.placementStatus,
    evidence: manifest.evidence ?? {},
    summary: manifest.summary,
    assets: (manifest.assets ?? []).map((asset) => ({
      id: asset.id,
      displayName: asset.displayName,
      archetype: asset.archetype,
      nationStyle: asset.nationStyle,
      meshUrl: asset.meshUrl,
      meshBytes: asset.meshBytes,
      meshSha256: asset.meshSha256,
      bounds: asset.bounds,
      textures: (asset.textures ?? []).map((texture) => ({ ...texture })),
      summary: asset.summary,
      source: asset.source,
    })),
    textures: (manifest.textures ?? []).map((texture) => ({ ...texture })),
  };
}

export function getVillagePropMeshPackage(assetId) {
  const normalized = String(assetId ?? '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    return null;
  }
  if (meshCache.has(normalized)) {
    return meshCache.get(normalized);
  }
  const manifest = readManifest();
  const entry = (manifest.assets ?? []).find(
    (candidate) => candidate.id === normalized,
  );
  if (!entry) return null;
  const filePath = safeArchivePath(entry.meshPath);
  if (!filePath) return null;
  const stat = fs.statSync(filePath);
  if (Number.isInteger(entry.meshBytes) && stat.size !== entry.meshBytes) {
    return null;
  }
  const mesh = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (
    mesh.assetId !== normalized
    || mesh.id !== normalized
    || mesh.category !== 'village-prop'
  ) {
    return null;
  }
  meshCache.set(normalized, mesh);
  return mesh;
}

export function getVillagePropTexture(fileName) {
  const normalized = String(fileName ?? '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.-]*\.png$/.test(normalized) || normalized.includes('..')) {
    return null;
  }
  const manifest = readManifest();
  const entry = (manifest.textures ?? []).find(
    (candidate) => candidate.fileName === normalized,
  );
  if (!entry) return null;
  const filePath = safeArchivePath(entry.path);
  if (!filePath) return null;
  const bytes = fs.statSync(filePath).size;
  if (Number.isInteger(entry.bytes) && bytes !== entry.bytes) {
    return null;
  }
  return {
    ...entry,
    filePath,
    bytes,
    contentType: 'image/png',
  };
}

export const VILLAGE_PROP_ASSET_PATHS = Object.freeze({
  manifest: manifestPath,
  archiveRoot,
});
