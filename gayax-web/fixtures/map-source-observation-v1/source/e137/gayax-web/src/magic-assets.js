import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MAGIC_VISUAL_MAPPINGS } from './magic-visual-map.js';
import { analyzeMagicFrameFile } from './magic-frame-analysis.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-magic-assets.json');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-magic-assets');
const textureRoot = path.join(archiveRoot, 'source', 'png');
const validTextureName = /^[a-z0-9]+_\d{2}\.png$/;

let metadataCache = null;

function emptyMetadata(status = 'unavailable') {
  return {
    schema: 1,
    status,
    source: 'client-grs-magic-resources',
    evidence: {
      mappingEvidence: MAGIC_VISUAL_MAPPINGS.provenance,
    },
    visualMappings: MAGIC_VISUAL_MAPPINGS,
    packages: [],
    summary: {
      sourcePackages: 0,
      sourceNifs: 0,
      parsedNifs: 0,
      sourcePngs: 0,
      sourceDds: 0,
      sourceEntries: 0,
      inputs: 0,
    },
    nifs: [],
    textures: [],
    ddsTextures: [],
    missingReferences: { png: [], dds: [] },
  };
}

function readMetadata() {
  if (!fs.existsSync(metadataPath)) {
    return emptyMetadata();
  }
  let stat;
  try {
    stat = fs.statSync(metadataPath);
  } catch {
    return emptyMetadata();
  }
  const signature = `${stat.size}:${stat.mtimeMs}`;
  if (metadataCache?.signature === signature) {
    return metadataCache.value;
  }
  try {
    const value = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    metadataCache = { signature, value };
    return value;
  } catch {
    return emptyMetadata('invalid-manifest');
  }
}

function compactNif(entry) {
  return {
    id: entry.id,
    fileName: entry.fileName,
    entryName: entry.entryName,
    bytes: entry.bytes,
    sha256: entry.sha256,
    parseStatus: entry.parseStatus,
    summary: {
      blockCount: entry.summary?.blockCount ?? 0,
      parsedBlockCount: entry.summary?.parsedBlockCount ?? 0,
      unparsedBlockCount: entry.summary?.unparsedBlockCount ?? 0,
      shapeCount: entry.summary?.shapeCount ?? 0,
      vertexCount: entry.summary?.vertexCount ?? 0,
      triangleCount: entry.summary?.triangleCount ?? 0,
      sourceTextureCount: entry.summary?.sourceTextureCount ?? 0,
    },
    controllerCounts: entry.controllers?.counts ?? {},
    textureClosure: {
      mediaStatus: entry.textureClosure?.mediaStatus ?? 'unknown',
      pngFrames: entry.textureClosure?.pngFrames ?? [],
      ddsFrames: entry.textureClosure?.ddsFrames ?? [],
      missingPngFrames: entry.textureClosure?.missingPngFrames ?? [],
      missingDdsFrames: entry.textureClosure?.missingDdsFrames ?? [],
      fullyMissingFrames: entry.textureClosure?.fullyMissingFrames ?? [],
      embeddedSourceTextureCount:
        entry.textureClosure?.embeddedSourceTextureCount ?? 0,
      embeddedPixelDataCount:
        entry.textureClosure?.embeddedPixelDataCount ?? 0,
    },
  };
}

function candidateStems(mappings) {
  const stems = new Set();
  const presets = mappings?.presets;
  if (!presets || typeof presets !== 'object') return stems;
  for (const preset of Object.values(presets)) {
    const candidates = preset?.candidates;
    if (!candidates || typeof candidates !== 'object') continue;
    for (const candidate of Object.values(candidates)) {
      const stem = typeof candidate?.stem === 'string'
        ? candidate.stem.trim().toLowerCase()
        : '';
      if (/^[a-z0-9]+$/.test(stem)) stems.add(stem);
    }
  }
  return stems;
}

function analyzeCandidateFrames(metadata) {
  const stems = candidateStems(metadata.visualMappings ?? MAGIC_VISUAL_MAPPINGS);
  const analyses = {};
  for (const entry of metadata.textures ?? []) {
    if (!stems.has(entry.stem) || !validTextureName.test(entry.fileName)) {
      continue;
    }
    const analysis = analyzeMagicFrameFile(
      path.join(textureRoot, entry.fileName),
      {
        fileName: entry.fileName,
        stem: entry.stem,
        frameIndex: entry.frameIndex,
      },
    );
    if (analysis) analyses[entry.fileName] = analysis;
  }
  return analyses;
}

export function getMagicAssetManifest() {
  return readMetadata();
}

export function getMagicAssetTexture(fileName) {
  const safeName = typeof fileName === 'string'
    ? fileName.trim().toLowerCase()
    : '';
  if (!validTextureName.test(safeName)) return null;
  const metadata = readMetadata();
  const entry = (metadata.textures ?? []).find(
    (candidate) => candidate.fileName === safeName,
  );
  if (!entry) return null;
  const filePath = path.resolve(textureRoot, entry.fileName);
  const rootWithSeparator = `${path.resolve(textureRoot)}${path.sep}`;
  if (!filePath.startsWith(rootWithSeparator) || !fs.existsSync(filePath)) {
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
    stem: entry.stem,
    frameIndex: entry.frameIndex,
    width: entry.header?.width ?? null,
    height: entry.header?.height ?? null,
    sha256: entry.sha256,
    contentType: 'image/png',
  };
}

export function magicAssetSummary() {
  const metadata = readMetadata();
  const frameAnalysis = analyzeCandidateFrames(metadata);
  return {
    schema: 1,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? 'client-grs-magic-resources',
    evidence: metadata.evidence ?? {},
    visualMappings: metadata.visualMappings ?? MAGIC_VISUAL_MAPPINGS,
    packages: metadata.packages ?? [],
    summary: metadata.summary ?? emptyMetadata().summary,
    missingReferences: metadata.missingReferences ?? { png: [], dds: [] },
    frameAnalysis,
    nifs: (metadata.nifs ?? []).map(compactNif),
    textures: (metadata.textures ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      stem: entry.stem,
      frameIndex: entry.frameIndex,
      bytes: entry.bytes,
      sha256: entry.sha256,
      width: entry.header?.width ?? null,
      height: entry.header?.height ?? null,
      url: `/api/magic-assets/textures/${entry.fileName}`,
    })),
    ddsTextures: (metadata.ddsTextures ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      stem: entry.stem,
      frameIndex: entry.frameIndex,
      bytes: entry.bytes,
      width: entry.header?.width ?? null,
      height: entry.header?.height ?? null,
      fourCC: entry.header?.fourCC ?? null,
    })),
  };
}
