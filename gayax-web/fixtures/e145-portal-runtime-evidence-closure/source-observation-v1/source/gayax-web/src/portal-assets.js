import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.resolve(projectRoot, 'imports', 'gayax-portal-assets.json');
const archiveRoot = path.resolve(projectRoot, 'imports', 'gayax-portal-assets');
const modelRoot = path.resolve(archiveRoot, 'models');
const textureRoot = path.resolve(archiveRoot, 'textures');

export const PORTAL_ASSET_MODEL_IDS = Object.freeze(['es_portal', 'ge_portal']);
export const PORTAL_ASSET_TEXTURE_NAMES = Object.freeze([
  'es_portal_00.png',
  'es_portal_01.png',
  'ge_portal_00.png',
  'ge_portal_01.png',
]);

const MODEL_ID_SET = new Set(PORTAL_ASSET_MODEL_IDS);
const TEXTURE_NAME_SET = new Set(PORTAL_ASSET_TEXTURE_NAMES);

function existingFile(filePath, root) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  if (!filePath.startsWith(`${path.resolve(root)}${path.sep}`)) return null;
  return { filePath, bytes: stat.size };
}

function normalizeModelId(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return MODEL_ID_SET.has(id) ? id : null;
}

function normalizeTextureName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return TEXTURE_NAME_SET.has(name) ? name : null;
}

function readMetadata() {
  if (!fs.existsSync(metadataPath)) {
    return {
      schema: 1,
      status: 'unavailable',
      source: 'client-grs-portal-resources',
      summary: {
        models: 0,
        textures: 0,
        primitives: 0,
        vertexCount: 0,
        triangleCount: 0,
      },
      models: [],
      textures: [],
    };
  }
  try {
    return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  } catch {
    return {
      schema: 1,
      status: 'invalid-manifest',
      source: 'client-grs-portal-resources',
      summary: {
        models: 0,
        textures: 0,
        primitives: 0,
        vertexCount: 0,
        triangleCount: 0,
      },
      models: [],
      textures: [],
    };
  }
}

export function getPortalAssetManifest() {
  return readMetadata();
}

export function getPortalAssetModel(modelId) {
  const id = normalizeModelId(modelId);
  if (!id) return null;
  const model = existingFile(path.resolve(modelRoot, `${id}.json`), modelRoot);
  if (!model) return null;
  return {
    ...model,
    id,
    contentType: 'application/json; charset=utf-8',
  };
}

export function getPortalAssetTexture(fileName) {
  const name = normalizeTextureName(fileName);
  if (!name) return null;
  const texture = existingFile(path.resolve(textureRoot, name), textureRoot);
  if (!texture) return null;
  return {
    ...texture,
    fileName: name,
    contentType: 'image/png',
  };
}

export function portalAssetSummary() {
  const metadata = readMetadata();
  return {
    schema: 1,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? 'client-grs-portal-resources',
    summary: metadata.summary ?? {
      models: Array.isArray(metadata.models) ? metadata.models.length : 0,
      textures: Array.isArray(metadata.textures) ? metadata.textures.length : 0,
      primitives: 0,
      vertexCount: 0,
      triangleCount: 0,
    },
    models: metadata.models ?? [],
    textures: metadata.textures ?? [],
  };
}
