import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_FACE_MODEL_DEFINITIONS,
  characterFaceTextureFileName,
} from '../public/character-face-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetRoot = path.resolve(projectRoot, 'imports', 'gayax-character-assets');
const modelRoot = path.resolve(assetRoot, 'models');
const textureRoot = path.resolve(assetRoot, 'textures');
const animationRoot = path.resolve(assetRoot, 'animations');
const faceRoot = path.resolve(assetRoot, 'faces');
const FACE_TEXTURE_FILES = new Set(
  Object.values(CHARACTER_FACE_MODEL_DEFINITIONS).flatMap((definition) => (
    definition.faces.map((faceIndex) => (
      characterFaceTextureFileName(definition.faceBase + faceIndex)
    ))
  )),
);
const metadataPaths = [
  path.resolve(projectRoot, 'imports', 'gayax-character-assets.json'),
  path.resolve(projectRoot, 'imports', 'gayax-character-assets.manifest.json'),
  path.resolve(assetRoot, 'manifest.json'),
];

function existingFile(filePath, root = null) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  if (root && !filePath.startsWith(`${root}${path.sep}`)) return null;
  return { filePath, bytes: stat.size };
}

function readMetadata() {
  for (const metadataPath of metadataPaths) {
    const entry = existingFile(metadataPath);
    if (!entry) continue;
    try {
      return JSON.parse(fs.readFileSync(entry.filePath, 'utf8'));
    } catch {
      return {
        schema: 1,
        status: 'invalid-manifest',
        sourcePath: entry.filePath,
        models: [],
        textures: [],
      };
    }
  }
  return {
    schema: 1,
    status: 'unavailable',
    models: [],
    textures: [],
  };
}

export function getCharacterAssetManifest() {
  return readMetadata();
}

export function getCharacterAssetModel(modelId) {
  const id = String(modelId ?? '').toLowerCase();
  if (!/^[pm]\d{4}(?:-(?:hq|mq))?$/.test(id)) return null;
  const candidates = id.includes('-')
    ? [`${id}.json`]
    : [`${id}.json`, `${id}-hq.json`, `${id}-mq.json`];
  let model = null;
  for (const fileName of candidates) {
    model = existingFile(path.resolve(modelRoot, fileName), modelRoot);
    if (model) break;
  }
  if (!model) return null;
  return {
    ...model,
    contentType: 'application/json; charset=utf-8',
  };
}

export function getCharacterAssetTexture(fileName) {
  const name = String(fileName ?? '').toLowerCase();
  if (!/^[pm]\d{4}_\d{2}\.png$/.test(name)) return null;
  const texture = existingFile(
    path.resolve(textureRoot, name),
    textureRoot,
  );
  if (!texture) return null;
  return {
    ...texture,
    contentType: 'image/png',
  };
}

export function getCharacterAssetFaceTexture(fileName) {
  const name = String(fileName ?? '').toLowerCase();
  if (!FACE_TEXTURE_FILES.has(name)) return null;
  const texture = existingFile(path.resolve(faceRoot, name), faceRoot);
  if (!texture) return null;
  return {
    ...texture,
    contentType: 'image/png',
  };
}

export function getCharacterAssetAnimation(characterId) {
  const id = String(characterId ?? '').toLowerCase();
  if (!/^[pm]\d{4}$/.test(id)) return null;
  const animation = existingFile(
    path.resolve(animationRoot, `${id}.json`),
    animationRoot,
  );
  if (!animation) return null;
  return {
    ...animation,
    contentType: 'application/json; charset=utf-8',
  };
}

export function characterAssetSummary() {
  const metadata = readMetadata();
  return {
    schema: 1,
    status: metadata.status ?? 'ready',
    models: metadata.models ?? [],
    textures: metadata.textures ?? [],
    faces: metadata.faces ?? null,
    counts: metadata.counts ?? {
      models: Array.isArray(metadata.models) ? metadata.models.length : 0,
      textures: Array.isArray(metadata.textures) ? metadata.textures.length : 0,
    },
  };
}
