import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_CANONICAL_SCENE_IDS,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
  ETC_ZONE_TEXTURE_NAME_PATTERN,
  isEtcZoneCanonicalSceneId,
} from '../public/etc-zone-identity.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-etc-zones.json');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-etc-zones');

export const ETC_ZONE_ASSET_SCHEMA = 1;
export const ETC_ZONE_ASSET_IDS = ETC_ZONE_CANONICAL_SCENE_IDS;
export {
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
  ETC_ZONE_TEXTURE_NAME_PATTERN,
};

const ZONE_ID_SET = new Set(ETC_ZONE_ASSET_IDS);
const AUXILIARY_NIF_NAME_SET = new Set(ETC_ZONE_AUXILIARY_NIF_NAMES);
const RAW_NAME_SET = new Set(ETC_ZONE_RAW_NAMES);

function emptyMetadata(status = 'unavailable') {
  return {
    schema: ETC_ZONE_ASSET_SCHEMA,
    status,
    source: 'client-grs-etc-zone-resources',
    summary: {
      zones: 0,
      primitives: 0,
      vertexCount: 0,
      triangleCount: 0,
      textures: 0,
      runtimeTextures: 0,
      missingOriginalPngs: 0,
      unresolvedTextureRefs: 0,
    },
    zones: [],
    textures: [],
    sourceAssets: { nif: [], raw: [], textures: [] },
    missing: { sourceEntries: [], originalPngEntries: [], unresolvedTextures: [] },
  };
}

function readMetadata() {
  if (!fs.existsSync(metadataPath)) {
    return emptyMetadata('unavailable');
  }
  try {
    return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  } catch {
    return emptyMetadata('invalid-manifest');
  }
}

function existingArchiveFile(relativePath, expectedRoot = archiveRoot) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    return null;
  }
  const resolvedRoot = path.resolve(expectedRoot);
  const resolved = path.resolve(projectRoot, relativePath);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  return { filePath: resolved, bytes: stat.size };
}

function normalizeZoneId(value) {
  const raw = String(value ?? '').trim().toLowerCase();
  const match = /^(?:z)?(\d{3})(?:\.nif)?$/.exec(raw);
  if (!match || !isEtcZoneCanonicalSceneId(match[1])) return null;
  if (!ZONE_ID_SET.has(match[1])) return null;
  return match[1];
}

function normalizeTextureName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return ETC_ZONE_TEXTURE_NAME_PATTERN.test(name) ? name : null;
}

function normalizeRawName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return RAW_NAME_SET.has(name) ? name : null;
}

function normalizeAuxiliaryNifName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  if (AUXILIARY_NIF_NAME_SET.has(name)) return name;
  if (name === '/v220.nif' || name === 'v220') return 'v220.nif';
  if (name === '/v520.nif' || name === 'v520') return 'v520.nif';
  return null;
}

export function getEtcZoneAssetManifest() {
  return readMetadata();
}

export function getEtcZoneScene(zoneId) {
  const id = normalizeZoneId(zoneId);
  if (!id) return null;
  const metadata = readMetadata();
  const zone = (metadata.zones ?? []).find((entry) => entry.zoneId === id);
  if (!zone) return null;
  const scene = existingArchiveFile(zone.output);
  if (!scene || !Number.isInteger(zone.bytes) || scene.bytes !== zone.bytes) {
    return null;
  }
  return {
    ...scene,
    id: `z${id}`,
    zoneId: id,
    url: zone.url,
    contentType: 'application/json; charset=utf-8',
  };
}

export function getEtcZoneTexture(fileName) {
  const name = normalizeTextureName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const texture = (metadata.textures ?? []).find(
    (candidate) => candidate.fileName === name,
  );
  if (!texture) return null;
  const file = existingArchiveFile(texture.path);
  if (!file || !Number.isInteger(texture.bytes) || file.bytes !== texture.bytes) {
    return null;
  }
  return {
    ...texture,
    ...file,
    fileName: name,
    contentType: 'image/png',
  };
}

export function getEtcZoneRaw(fileName) {
  const name = normalizeRawName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const raw = (metadata.sourceAssets?.raw ?? []).find(
    (candidate) => candidate.fileName === name,
  );
  if (!raw) return null;
  const file = existingArchiveFile(raw.path);
  if (!file || !Number.isInteger(raw.bytes) || file.bytes !== raw.bytes) {
    return null;
  }
  return {
    ...raw,
    ...file,
    fileName: name,
    contentType: 'application/octet-stream',
  };
}

export function getEtcZoneNif(zoneId) {
  const id = normalizeZoneId(zoneId);
  if (!id) return null;
  const metadata = readMetadata();
  const nif = (metadata.sourceAssets?.nif ?? []).find(
    (candidate) => candidate.role === 'zone' && candidate.zoneId === id,
  );
  if (!nif) return null;
  const file = existingArchiveFile(nif.path);
  if (!file || !Number.isInteger(nif.bytes) || file.bytes !== nif.bytes) {
    return null;
  }
  return {
    ...nif,
    ...file,
    zoneId: id,
    contentType: 'application/octet-stream',
  };
}

export function getEtcZoneAuxiliaryNif(fileName) {
  const name = normalizeAuxiliaryNifName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const nif = (metadata.sourceAssets?.nif ?? []).find(
    (candidate) => candidate.role === 'auxiliary' && candidate.fileName === name,
  );
  if (!nif) return null;
  const file = existingArchiveFile(nif.path);
  if (!file || !Number.isInteger(nif.bytes) || file.bytes !== nif.bytes) {
    return null;
  }
  return {
    ...nif,
    ...file,
    fileName: name,
    contentType: 'application/octet-stream',
  };
}

export function etcZoneAssetSummary() {
  const metadata = readMetadata();
  return {
    schema: metadata.schema ?? ETC_ZONE_ASSET_SCHEMA,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? 'client-grs-etc-zone-resources',
    format: metadata.format ?? null,
    identity: {
      canonicalSceneIds: [...ETC_ZONE_ASSET_IDS],
      activeInteriorIds: [...ETC_ZONE_ACTIVE_INTERIOR_IDS],
      aliasSceneIds: { ...ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID },
      serverOnlyShadowIds: [...ETC_ZONE_SERVER_ONLY_SHADOW_IDS],
      rawNames: [...ETC_ZONE_RAW_NAMES],
      auxiliaryNifNames: [...ETC_ZONE_AUXILIARY_NIF_NAMES],
    },
    summary: metadata.summary ?? emptyMetadata().summary,
    zones: (metadata.zones ?? []).map((zone) => ({
      id: zone.id,
      zoneId: zone.zoneId,
      label: zone.label,
      output: zone.output,
      url: zone.url,
      bytes: zone.bytes,
      sha256: zone.sha256,
      summary: zone.summary,
      rawStatus: zone.rawStatus,
      missingOriginalPngTextures: zone.missingOriginalPngTextures,
      unresolvedBlockTypes: zone.unresolvedBlockTypes,
    })),
    textures: metadata.textures ?? [],
    missing: metadata.missing ?? emptyMetadata().missing,
  };
}

export const ETC_ZONE_ASSET_PATHS = Object.freeze({
  metadata: metadataPath,
  archiveRoot,
});
