import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_PLACEMENT_EVIDENCE,
  WATER_PLACEMENT_SCHEMA,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
} from './water-placement.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-water-assets.json');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-water-assets');
const sceneRoot = path.join(archiveRoot, 'scenes');
const nifRoot = path.join(archiveRoot, 'source', 'nif');
const textureRoot = path.join(archiveRoot, 'textures');
const sourcePngRoot = path.join(archiveRoot, 'source', 'png');
const sourceDdsRoot = path.join(archiveRoot, 'source', 'dds');

export const WATER_ASSET_SCHEMA = 2;
export {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_PLACEMENT_EVIDENCE,
  WATER_PLACEMENT_SCHEMA,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
};
export const WATER_TEXTURE_NAMES = Object.freeze([
  'w100_00.png',
  'w101_00.png',
  'w102_00.png',
  'w102_01.png',
  'w102_02.png',
  'w103_00.png',
  'w103_01.png',
  'w103_02.png',
  'w104_00.png',
  'w200_00.png',
  'w201_00.png',
  'w201_01.png',
  'w201_02.png',
  'w202_00.png',
  'w203_00.png',
  'w204_00.png',
  'w300_00.png',
  'w301_00.png',
  'w301_01.png',
  'w301_02.png',
  'w302_00.png',
  'w302_01.png',
  'w302_02.png',
  'w303_00.png',
  'w304_00.png',
  'w400_00.png',
  'w401_00.png',
  'w402_00.png',
  'w403_00.png',
  'w404_00.png',
  'w404_01.png',
  'w406_00.png',
  'w407_00.png',
  'w409_00.png',
  'w500_00.png',
  'w501_00.png',
  'w502_00.png',
  'w503_00.png',
]);

const NIF_ID_SET = new Set(WATER_NIF_IDS);
const PNG_NAME_SET = new Set(WATER_TEXTURE_NAMES);
const DDS_NAME_SET = new Set(
  WATER_TEXTURE_NAMES.map((fileName) => `${fileName.slice(0, -4)}.dds`),
);

function emptyMetadata(status = 'unavailable') {
  return {
    schema: WATER_ASSET_SCHEMA,
    status,
    source: 'client-grs-water-resources',
    evidence: {},
    summary: {
      packages: 0,
      packageEntries: 0,
      sourceEntries: 0,
      nifs: 0,
      archivedNifs: 0,
      scenes: 0,
      sourcePngs: 0,
      sourceDds: 0,
      runtimeTextures: 0,
      referencedTextures: 0,
      unreferencedTextures: 0,
      blocks: 0,
      parsedBlocks: 0,
      unresolvedBlockCount: 0,
      shapes: 0,
      meshShapes: 0,
      particleShapes: 0,
      vertices: 0,
      meshVertices: 0,
      particleVertices: 0,
      triangles: 0,
      uvControllers: 0,
      morphControllers: 0,
      keyframeControllers: 0,
      particleSystemControllers: 0,
      placementFamilies: 0,
      placementModernZones: 0,
    },
    packages: [],
    nifs: [],
    scenes: [],
    textures: [],
    placementPlan: null,
    placementInputs: [],
    duplicateGroups: { png: [], dds: [] },
    missing: { sourceEntries: [], unresolvedTextures: [] },
    inputs: [],
    limitations: [],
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

function existingArchiveFile(relativePath, expectedRoot, expectedBytes) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    return null;
  }
  const resolvedRoot = path.resolve(expectedRoot);
  const resolved = path.resolve(projectRoot, relativePath);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  if (Number.isInteger(expectedBytes) && stat.size !== expectedBytes) {
    return null;
  }
  return { filePath: resolved, bytes: stat.size };
}

function normalizeNifId(value) {
  const raw = String(value ?? '').trim().toLowerCase();
  const match = /^(w\d{3})(?:\.nif)?$/.exec(raw);
  if (!match || !NIF_ID_SET.has(match[1])) return null;
  return match[1];
}

function normalizePngName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return PNG_NAME_SET.has(name) ? name : null;
}

function normalizeDdsName(value) {
  const name = String(value ?? '').trim().toLowerCase();
  return DDS_NAME_SET.has(name) ? name : null;
}

export function getWaterAssetManifest() {
  return readMetadata();
}

export function getWaterScene(nifId) {
  const id = normalizeNifId(nifId);
  if (!id) return null;
  const metadata = readMetadata();
  const entry = (metadata.nifs ?? []).find((candidate) => candidate.id === id);
  if (!entry) return null;
  const file = existingArchiveFile(
    entry.scenePath,
    sceneRoot,
    entry.sceneBytes,
  );
  if (!file) return null;
  return {
    ...entry,
    ...file,
    id,
    fileName: `${id}.json`,
    output: entry.scenePath,
    sha256: entry.sceneSha256,
    contentType: 'application/json; charset=utf-8',
  };
}

export function getWaterNif(nifId) {
  const id = normalizeNifId(nifId);
  if (!id) return null;
  const metadata = readMetadata();
  const entry = (metadata.nifs ?? []).find((candidate) => candidate.id === id);
  if (!entry) return null;
  const file = existingArchiveFile(entry.path, nifRoot, entry.bytes);
  if (!file) return null;
  return {
    ...entry,
    ...file,
    id,
    fileName: entry.fileName,
    contentType: 'application/octet-stream',
  };
}

export function getWaterTexture(fileName) {
  const name = normalizePngName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const texture = (metadata.textures ?? []).find(
    (candidate) => candidate.fileName === name,
  );
  if (!texture) return null;
  const file = existingArchiveFile(texture.path, textureRoot, texture.bytes);
  if (!file) return null;
  return {
    ...texture,
    ...file,
    fileName: name,
    contentType: 'image/png',
  };
}

export function getWaterSourcePng(fileName) {
  const name = normalizePngName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const texture = (metadata.textures ?? []).find(
    (candidate) => candidate.fileName === name,
  );
  if (!texture?.png) return null;
  const file = existingArchiveFile(
    texture.png.path,
    sourcePngRoot,
    texture.png.bytes,
  );
  if (!file) return null;
  return {
    ...texture.png,
    ...file,
    fileName: name,
    textureId: texture.id,
    contentType: 'image/png',
  };
}

export function getWaterSourceDds(fileName) {
  const name = normalizeDdsName(fileName);
  if (!name) return null;
  const metadata = readMetadata();
  const texture = (metadata.textures ?? []).find(
    (candidate) => candidate.ddsFileName === name,
  );
  if (!texture?.dds) return null;
  const file = existingArchiveFile(
    texture.dds.path,
    sourceDdsRoot,
    texture.dds.bytes,
  );
  if (!file) return null;
  return {
    ...texture.dds,
    ...file,
    fileName: name,
    textureId: texture.id,
    contentType: 'application/octet-stream',
  };
}

export function waterAssetSummary() {
  const metadata = readMetadata();
  return {
    schema: metadata.schema ?? WATER_ASSET_SCHEMA,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? 'client-grs-water-resources',
    evidence: metadata.evidence ?? {},
    summary: metadata.summary ?? emptyMetadata().summary,
    packages: metadata.packages ?? [],
    nifs: (metadata.nifs ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      scene: entry.scenePath,
      sceneUrl: entry.sceneUrl,
      bytes: entry.bytes,
      sha256: entry.sha256,
      summary: entry.summary,
      animation: entry.animation,
      placement: entry.placement,
      bounds: entry.bounds,
    })),
    textures: metadata.textures ?? [],
    placementPlan: metadata.placementPlan ?? null,
    duplicateGroups: metadata.duplicateGroups ?? { png: [], dds: [] },
    missing: metadata.missing ?? emptyMetadata().missing,
    limitations: metadata.limitations ?? [],
  };
}

export function getWaterPlacementPlan() {
  return readMetadata().placementPlan ?? null;
}

export function getWaterZonePlacement(modernZoneId) {
  const normalized = String(modernZoneId ?? '').trim();
  if (!/^\d+$/.test(normalized)) return null;
  const plan = getWaterPlacementPlan();
  return (plan?.modernZones ?? []).find(
    (entry) => String(entry.modernZoneId) === normalized,
  ) ?? null;
}

export const WATER_ASSET_PATHS = Object.freeze({
  metadata: metadataPath,
  archiveRoot,
  sceneRoot,
  nifRoot,
  textureRoot,
  sourcePngRoot,
  sourceDdsRoot,
});
