#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import { MAGIC_VISUAL_MAPPINGS } from '../src/magic-visual-map.js';
import {
  collectSceneLods,
  computeGeometryBounds,
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  NIF_NULL_REF,
  parseNif,
  summarizeGeometry,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

export const MAGIC_PACKAGE_SPECS = Object.freeze([
  Object.freeze({
    key: 'nif',
    relativePath: 'Resource/magic.grs',
    kind: 'nif',
  }),
  Object.freeze({
    key: 'png',
    relativePath: 'Resource/magic_png.grs',
    kind: 'png',
  }),
  Object.freeze({
    key: 'dds',
    relativePath: 'Resource/magic_dds.grs',
    kind: 'dds',
  }),
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function relativeProjectPath(filePath, basePath = projectRoot) {
  return path.relative(basePath, filePath).replaceAll('\\', '/');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  let outputProjectRoot = projectRoot;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (
      (argv[index] === '--output' || argv[index] === '--output-project-root')
      && argv[index + 1]
    ) {
      outputProjectRoot = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir, outputProjectRoot };
}

function cleanKnownOutputs(directory, pattern) {
  if (!fs.existsSync(directory)) return;
  for (const name of fs.readdirSync(directory)) {
    if (pattern.test(name)) {
      fs.rmSync(path.join(directory, name));
    }
  }
}

function normalizeEntryPath(entryName, extension) {
  const match = new RegExp(
    `^/([A-Za-z0-9]+)(?:_(\\d{2}))?\\.${extension}$`,
    'i',
  ).exec(entryName);
  if (!match) {
    throw new Error(`魔法资源包含非规范路径：${entryName}`);
  }
  const stem = match[1].toLowerCase();
  const frameIndex = match[2] === undefined ? null : Number(match[2]);
  const fileName = match[2] === undefined
    ? `${stem}.${extension.toLowerCase()}`
    : `${stem}_${String(frameIndex).padStart(2, '0')}.${extension.toLowerCase()}`;
  return { stem, frameIndex, fileName };
}

function sourceRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function packageSummary(spec, buffer, index) {
  return {
    kind: spec.kind,
    key: spec.key,
    path: spec.relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    root: index.root,
    dataOffset: index.dataOffset,
    entryCount: index.entries.length,
  };
}

function inputRecord({
  packagePath,
  entry,
  outputPath,
  decoded,
  kind,
  id,
  outputProjectRoot,
}) {
  return {
    kind,
    id,
    package: packagePath,
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeProjectPath(outputPath, outputProjectRoot),
  };
}

function refInfo(blocks, ref) {
  if (ref === NIF_NULL_REF || !Number.isInteger(ref) || !blocks[ref]) {
    return null;
  }
  const block = blocks[ref];
  return {
    blockIndex: ref,
    type: block.type,
    name: block.name ?? null,
    sourceFileName: block.sourceFileName ?? null,
  };
}

function normalizeTextureFileName(fileName) {
  if (typeof fileName !== 'string' || fileName.trim() === '') return null;
  return fileName.replaceAll('\\', '/').split('/').pop().toLowerCase();
}

function summarizeTextureRefs(blocks, refs) {
  return refs.map((ref, index) => ({
    index,
    ref,
    ...(refInfo(blocks, ref) ?? {
      type: null,
      name: null,
      sourceFileName: null,
    }),
  }));
}

function summarizeControllers(parsed) {
  const { blocks } = parsed;
  const alpha = [];
  const visibility = [];
  const materialColor = [];
  const flips = [];
  const morphers = [];
  const paths = [];
  const uvControllers = [];
  const keyframeControllers = [];

  for (const block of blocks) {
    if (!block.parsed) continue;
    if (block.type === 'NiAlphaController') {
      const data = blocks[block.dataRef];
      alpha.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        keyCount: data?.keyCount ?? null,
        interpolation: data?.interpolation ?? null,
        keys: data?.keys ?? [],
      });
    } else if (block.type === 'NiVisController') {
      const data = blocks[block.dataRef];
      visibility.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        keyCount: data?.keyCount ?? null,
        keys: data?.keys ?? [],
      });
    } else if (block.type === 'NiMaterialColorController') {
      const data = blocks[block.dataRef];
      materialColor.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        keyCount: data?.keyCount ?? null,
        interpolation: data?.interpolation ?? null,
        keys: data?.keys ?? [],
      });
    } else if (block.type === 'NiFlipController') {
      flips.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        textureSlot: block.textureSlot,
        unknownInt: block.unknownInt,
        delta: block.delta,
        sourceCount: block.sourceCount,
        textureRefs: summarizeTextureRefs(blocks, block.textureRefs),
      });
    } else if (block.type === 'NiGeomMorpherController') {
      const data = blocks[block.dataRef];
      morphers.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        alwaysUpdate: block.alwaysUpdate,
        morphCount: data?.morphCount ?? null,
        vertexCount: data?.vertexCount ?? null,
        relativeTargets: data?.relativeTargets ?? null,
        totalKeyCount: data?.totalKeyCount ?? null,
        morphKeyCounts: data?.morphs.map((morph) => morph.keyCount) ?? [],
      });
    } else if (block.type === 'NiPathController') {
      const pathData = blocks[block.pathDataRef];
      const percentData = blocks[block.percentDataRef];
      paths.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        bankDirection: block.bankDirection,
        maxBankAngle: block.maxBankAngle,
        smoothing: block.smoothing,
        followAxis: block.followAxis,
        pathDataRef: block.pathDataRef,
        percentDataRef: block.percentDataRef,
        pathKeyCount: pathData?.keyCount ?? null,
        percentKeyCount: percentData?.keyCount ?? null,
      });
    } else if (block.type === 'NiUVController') {
      const data = blocks[block.dataRef];
      uvControllers.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        uvFlags: block.uvFlags,
        keyGroupCount: data?.keyGroupCount ?? null,
        nonEmptyKeyGroupCount: data?.nonEmptyKeyGroupCount ?? null,
        totalKeyCount: data?.totalKeyCount ?? null,
      });
    } else if (block.type === 'NiKeyframeController') {
      keyframeControllers.push({
        blockIndex: block.index,
        target: refInfo(blocks, block.targetRef),
        dataRef: block.dataRef,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
      });
    }
  }

  return {
    alpha,
    visibility,
    materialColor,
    flips,
    morphers,
    paths,
    uv: uvControllers,
    keyframe: keyframeControllers,
    counts: {
      alpha: alpha.length,
      visibility: visibility.length,
      materialColor: materialColor.length,
      flip: flips.length,
      geomMorpher: morphers.length,
      path: paths.length,
      uv: uvControllers.length,
      keyframe: keyframeControllers.length,
    },
  };
}

function summarizeShapes(parsed) {
  const lods = collectSceneLods(parsed);
  const shapes = [];
  for (const lod of lods) {
    for (const shape of lod.shapes) {
      const geometry = shape.geometry;
      const textureSlots = (shape.textureInfo?.slots ?? []).map((slot) => ({
        slot: slot.slot,
        sourceRef: slot.sourceRef,
        clampMode: slot.clampMode,
        filterMode: slot.filterMode,
        uvSet: slot.uvSet,
        sourceFileName: slot.source?.sourceFileName ?? null,
        normalizedFileName: normalizeTextureFileName(slot.source?.sourceFileName),
        embeddedPixelDataRef: slot.file?.embeddedPixelDataRef ?? null,
      }));
      shapes.push({
        lodIndex: lod.index,
        blockIndex: shape.blockIndex,
        name: shape.name ?? '',
        nodePath: shape.nodePath,
        geometry: summarizeGeometry(geometry),
        bounds: computeGeometryBounds(geometry.positions),
        textureSlots,
        baseTexture: textureSlots.find((slot) => slot.slot === 'base') ?? null,
        material: shape.material
          ? {
            blockIndex: shape.material.index,
            flags: shape.material.flags,
            ambient: shape.material.ambient,
            diffuse: shape.material.diffuse,
            specular: shape.material.specular,
            emissive: shape.material.emissive,
            glossiness: shape.material.glossiness,
            alpha: shape.material.alpha,
          }
          : null,
        alpha: shape.alpha
          ? {
            blockIndex: shape.alpha.index,
            flags: shape.alpha.flags,
            threshold: shape.alpha.threshold,
            decoded: shape.alpha.decoded,
          }
          : null,
        skinned: shape.skinned,
      });
    }
  }
  return { lods, shapes };
}

function summarizeSourceTextures(parsed) {
  return parsed.sourceTextures.map((texture) => ({
    blockIndex: texture.index,
    name: texture.name ?? '',
    useExternal: texture.useExternal,
    useInternal: texture.useInternal,
    sourceFileName: texture.sourceFileName ?? null,
    normalizedFileName: normalizeTextureFileName(texture.sourceFileName),
    pixelDataRef: texture.pixelDataRef,
    embedded: !texture.sourceFileName,
    formatPrefs: texture.formatPrefs,
    isStatic: texture.isStatic,
  }));
}

function buildTextureClosure({
  nifId,
  sourceTextures,
  flips,
  pngByStem,
  ddsByStem,
}) {
  const pngFrames = (pngByStem.get(nifId) ?? [])
    .map((entry) => entry.fileName)
    .sort(compareText);
  const ddsFrames = (ddsByStem.get(nifId) ?? [])
    .map((entry) => entry.fileName)
    .sort(compareText);
  const pngSet = new Set(pngFrames);
  const ddsSet = new Set(ddsFrames);
  const externalDdsFiles = [...new Set(
    sourceTextures
      .map((texture) => texture.normalizedFileName)
      .filter(Boolean),
  )].sort(compareText);
  const externalFrames = externalDdsFiles.map((ddsFileName) => {
    const pngFileName = ddsFileName.replace(/\.dds$/i, '.png');
    return {
      ddsFileName,
      pngFileName,
      pngAvailable: pngSet.has(pngFileName),
      ddsAvailable: ddsSet.has(ddsFileName),
    };
  });
  const embeddedSourceTextureCount = sourceTextures.filter(
    (texture) => texture.embedded,
  ).length;
  const missingPngFrames = externalFrames
    .filter((frame) => !frame.pngAvailable)
    .map((frame) => frame.pngFileName);
  const missingDdsFrames = externalFrames
    .filter((frame) => !frame.ddsAvailable)
    .map((frame) => frame.ddsFileName);
  const fullyMissingFrames = externalFrames
    .filter((frame) => !frame.pngAvailable && !frame.ddsAvailable)
    .map((frame) => frame.pngFileName);
  const mediaStatus = pngFrames.length > 0
    ? 'png-available'
    : ddsFrames.length > 0
      ? 'dds-fallback-only'
      : 'no-texture-assets';
  return {
    mediaStatus,
    pngFrames,
    ddsFrames,
    externalDdsFiles,
    externalFrames,
    embeddedSourceTextureCount,
    embeddedPixelDataCount: 0,
    flipControllerCount: flips.length,
    flipTextureRefCount: flips.reduce(
      (sum, controller) => sum + controller.sourceCount,
      0,
    ),
    flipUniqueTextureRefs: [
      ...new Set(
        flips.flatMap((controller) => controller.textureRefs
          .map((ref) => ref.sourceFileName)
          .filter(Boolean)),
      ),
    ].sort(compareText),
    missingPngFrames,
    missingDdsFrames,
    fullyMissingFrames,
  };
}

function compactNifForManifest(entry) {
  return {
    id: entry.id,
    fileName: entry.fileName,
    entryName: entry.entryName,
    output: entry.output,
    bytes: entry.bytes,
    sha256: entry.sha256,
    parseStatus: entry.parseStatus,
    summary: {
      blockCount: entry.summary.blockCount,
      parsedBlockCount: entry.summary.parsedBlockCount,
      unparsedBlockCount: entry.summary.unparsedBlockCount,
      shapeCount: entry.summary.shapeCount,
      vertexCount: entry.summary.vertexCount,
      triangleCount: entry.summary.triangleCount,
      sourceTextureCount: entry.summary.sourceTextureCount,
      mediaStatus: entry.textureClosure.mediaStatus,
      pngFrameCount: entry.textureClosure.pngFrames.length,
      ddsFrameCount: entry.textureClosure.ddsFrames.length,
    },
    controllerCounts: entry.controllers.counts,
    textureClosure: {
      mediaStatus: entry.textureClosure.mediaStatus,
      pngFrames: entry.textureClosure.pngFrames,
      ddsFrames: entry.textureClosure.ddsFrames,
      missingPngFrames: entry.textureClosure.missingPngFrames,
      missingDdsFrames: entry.textureClosure.missingDdsFrames,
      fullyMissingFrames: entry.textureClosure.fullyMissingFrames,
      embeddedSourceTextureCount: entry.textureClosure.embeddedSourceTextureCount,
    },
  };
}

export function importMagicAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const outputProjectRoot = path.resolve(
    options.outputProjectRoot || projectRoot,
  );
  const outputArchiveRoot = path.join(
    outputProjectRoot,
    'imports',
    'gayax-magic-assets',
  );
  const outputNifRoot = path.join(outputArchiveRoot, 'source', 'nif');
  const outputPngRoot = path.join(outputArchiveRoot, 'source', 'png');
  const outputDdsRoot = path.join(outputArchiveRoot, 'source', 'dds');
  const outputMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-magic-assets.json',
  );
  const outputManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-magic-assets.manifest.json',
  );
  const keyStream = createKeyStream();

  const packageBuffers = {};
  const sources = [];
  for (const spec of MAGIC_PACKAGE_SPECS) {
    const { buffer, index } = readGrsFile(path.join(clientDir, spec.relativePath));
    packageBuffers[spec.key] = { spec, buffer, index };
    sources.push(packageSummary(spec, buffer, index));
  }
  const nifPackage = packageBuffers.nif;
  const pngPackage = packageBuffers.png;
  const ddsPackage = packageBuffers.dds;

  cleanKnownOutputs(outputNifRoot, /^[a-z0-9]+\.nif$/);
  cleanKnownOutputs(outputPngRoot, /^[a-z0-9]+_\d{2}\.png$/);
  cleanKnownOutputs(outputDdsRoot, /^[a-z0-9]+_\d{2}\.dds$/);
  fs.mkdirSync(outputNifRoot, { recursive: true });
  fs.mkdirSync(outputPngRoot, { recursive: true });
  fs.mkdirSync(outputDdsRoot, { recursive: true });

  const inputs = [];
  const pngByStem = new Map();
  const ddsByStem = new Map();
  const textures = [];
  const ddsTextures = [];

  for (const entry of pngPackage.index.entries) {
    const { stem, frameIndex, fileName } = normalizeEntryPath(entry.name, 'png');
    const decoded = decodeGrsResource(
      pngPackage.buffer,
      pngPackage.index,
      entry,
      keyStream,
    );
    const header = parsePngHeader(decoded, entry.name);
    const outputPath = path.join(outputPngRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    const record = {
      id: `${stem}_${String(frameIndex).padStart(2, '0')}`,
      fileName,
      stem,
      frameIndex,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: pngPackage.spec.relativePath,
      entryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      header,
    };
    textures.push(record);
    if (!pngByStem.has(stem)) pngByStem.set(stem, []);
    pngByStem.get(stem).push(record);
    inputs.push(inputRecord({
      packagePath: pngPackage.spec.relativePath,
      entry,
      outputPath,
      decoded,
      kind: 'png',
      id: record.id,
      outputProjectRoot,
    }));
  }

  for (const entry of ddsPackage.index.entries) {
    const { stem, frameIndex, fileName } = normalizeEntryPath(entry.name, 'dds');
    const decoded = decodeGrsResource(
      ddsPackage.buffer,
      ddsPackage.index,
      entry,
      keyStream,
    );
    const header = parseDdsHeader(decoded, entry.name);
    const outputPath = path.join(outputDdsRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    const record = {
      id: `${stem}_${String(frameIndex).padStart(2, '0')}`,
      fileName,
      stem,
      frameIndex,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: ddsPackage.spec.relativePath,
      entryName: entry.name,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      header,
    };
    ddsTextures.push(record);
    if (!ddsByStem.has(stem)) ddsByStem.set(stem, []);
    ddsByStem.get(stem).push(record);
    inputs.push(inputRecord({
      packagePath: ddsPackage.spec.relativePath,
      entry,
      outputPath,
      decoded,
      kind: 'dds',
      id: record.id,
      outputProjectRoot,
    }));
  }

  const nifs = [];
  for (const entry of nifPackage.index.entries) {
    const { stem: id, fileName } = normalizeEntryPath(entry.name, 'nif');
    const decoded = decodeGrsResource(
      nifPackage.buffer,
      nifPackage.index,
      entry,
      keyStream,
    );
    let parsed;
    try {
      parsed = parseNif(decoded, {
        extraBlockTypes: NIF_MAGIC_BLOCK_TYPES,
        parsedExtraBlockTypes: NIF_MAGIC_PARSED_BLOCK_TYPES,
      });
    } catch (error) {
      throw new Error(`魔法 NIF ${entry.name} 解析失败：${error.message}`);
    }
    const outputPath = path.join(outputNifRoot, fileName);
    fs.writeFileSync(outputPath, decoded);
    const { lods, shapes } = summarizeShapes(parsed);
    const controllers = summarizeControllers(parsed);
    const sourceTextures = summarizeSourceTextures(parsed);
    const textureClosure = buildTextureClosure({
      nifId: id,
      sourceTextures,
      flips: controllers.flips,
      pngByStem,
      ddsByStem,
    });
    textureClosure.embeddedPixelDataCount = parsed.typeCounts.NiPixelData ?? 0;
    const parsedBlockCount = parsed.blocks.filter((block) => block.parsed).length;
    const unparsedTypeCounts = {};
    for (const block of parsed.blocks) {
      if (!block.parsed) {
        unparsedTypeCounts[block.type] = (unparsedTypeCounts[block.type] ?? 0) + 1;
      }
    }
    const summary = {
      blockCount: parsed.blockCount,
      parsedBlockCount,
      unparsedBlockCount: parsed.blockCount - parsedBlockCount,
      lodCount: lods.length,
      shapeCount: shapes.length,
      vertexCount: shapes.reduce(
        (sum, shape) => sum + shape.geometry.vertexCount,
        0,
      ),
      triangleCount: shapes.reduce(
        (sum, shape) => sum + shape.geometry.triangleCount,
        0,
      ),
      sourceTextureCount: sourceTextures.length,
      externalSourceTextureCount: sourceTextures.filter(
        (texture) => !texture.embedded,
      ).length,
      embeddedSourceTextureCount: sourceTextures.filter(
        (texture) => texture.embedded,
      ).length,
      typeCounts: parsed.typeCounts,
      unparsedTypeCounts,
    };
    nifs.push({
      id,
      fileName,
      entryName: entry.name,
      output: relativeProjectPath(outputPath, outputProjectRoot),
      bytes: decoded.length,
      sha256: sha256(decoded),
      sourcePackage: nifPackage.spec.relativePath,
      sourceOffset: entry.offset,
      sourceStoredSize: entry.storedSize,
      parseStatus: 'parsed',
      parseError: null,
      summary,
      shapes,
      sourceTextures,
      controllers,
      textureClosure,
    });
    inputs.push(inputRecord({
      packagePath: nifPackage.spec.relativePath,
      entry,
      outputPath,
      decoded,
      kind: 'nif',
      id,
      outputProjectRoot,
    }));
  }

  nifs.sort((left, right) => compareText(left.id, right.id));
  textures.sort((left, right) => compareText(left.fileName, right.fileName));
  ddsTextures.sort((left, right) => compareText(left.fileName, right.fileName));
  inputs.sort((left, right) => (
    compareText(left.package, right.package)
    || compareText(left.kind, right.kind)
    || compareText(left.entryName, right.entryName)
  ));

  const pngStems = new Set(textures.map((entry) => entry.stem));
  const ddsStems = new Set(ddsTextures.map((entry) => entry.stem));
  const missingPngReferences = nifs.flatMap((entry) => entry.textureClosure
    .missingPngFrames.map((fileName) => ({ nifId: entry.id, fileName })));
  const missingDdsReferences = nifs.flatMap((entry) => entry.textureClosure
    .missingDdsFrames.map((fileName) => ({ nifId: entry.id, fileName })));
  const controllerCounts = {};
  for (const entry of nifs) {
    for (const [key, value] of Object.entries(entry.controllers.counts)) {
      controllerCounts[key] = (controllerCounts[key] ?? 0) + value;
    }
  }
  const summary = {
    sourcePackages: sources.length,
    inputs: inputs.length,
    sourceEntries: sources.reduce((sum, entry) => sum + entry.entryCount, 0),
    sourceNifs: nifs.length,
    parsedNifs: nifs.filter((entry) => entry.parseStatus === 'parsed').length,
    unsupportedNifs: nifs.filter((entry) => entry.parseStatus !== 'parsed').length,
    sourcePngs: textures.length,
    sourceDds: ddsTextures.length,
    pngStems: pngStems.size,
    ddsStems: ddsStems.size,
    ddsOnlyStems: [...ddsStems].filter((stem) => !pngStems.has(stem)).sort(compareText),
    pngOnlyStems: [...pngStems].filter((stem) => !ddsStems.has(stem)).sort(compareText),
    nifsWithPng: nifs.filter(
      (entry) => entry.textureClosure.pngFrames.length > 0,
    ).length,
    nifsWithDds: nifs.filter(
      (entry) => entry.textureClosure.ddsFrames.length > 0,
    ).length,
    noMediaNifIds: nifs
      .filter((entry) => entry.textureClosure.mediaStatus === 'no-texture-assets')
      .map((entry) => entry.id),
    ddsFallbackOnlyNifIds: nifs
      .filter((entry) => entry.textureClosure.mediaStatus === 'dds-fallback-only')
      .map((entry) => entry.id),
    totalBlocks: nifs.reduce((sum, entry) => sum + entry.summary.blockCount, 0),
    parsedBlocks: nifs.reduce(
      (sum, entry) => sum + entry.summary.parsedBlockCount,
      0,
    ),
    unparsedBlocks: nifs.reduce(
      (sum, entry) => sum + entry.summary.unparsedBlockCount,
      0,
    ),
    totalShapes: nifs.reduce((sum, entry) => sum + entry.summary.shapeCount, 0),
    totalVertices: nifs.reduce(
      (sum, entry) => sum + entry.summary.vertexCount,
      0,
    ),
    totalTriangles: nifs.reduce(
      (sum, entry) => sum + entry.summary.triangleCount,
      0,
    ),
    externalSourceTextures: nifs.reduce(
      (sum, entry) => sum + entry.summary.externalSourceTextureCount,
      0,
    ),
    embeddedSourceTextures: nifs.reduce(
      (sum, entry) => sum + entry.summary.embeddedSourceTextureCount,
      0,
    ),
    embeddedPixelDataBlocks: nifs.reduce(
      (sum, entry) => sum + entry.textureClosure.embeddedPixelDataCount,
      0,
    ),
    missingPngExternalFrames: missingPngReferences.length,
    missingDdsExternalFrames: missingDdsReferences.length,
    missingExternalFrames: nifs.reduce(
      (sum, entry) => sum + entry.textureClosure.fullyMissingFrames.length,
      0,
    ),
    totalNifBytes: nifs.reduce((sum, entry) => sum + entry.bytes, 0),
    totalPngBytes: textures.reduce((sum, entry) => sum + entry.bytes, 0),
    totalDdsBytes: ddsTextures.reduce((sum, entry) => sum + entry.bytes, 0),
    controllers: controllerCounts,
  };

  const evidence = {
    packageDecode:
      '所有 magic.grs / magic_png.grs / magic_dds.grs 条目均使用 GRS v0.1 索引与 decodeGrsResource 第二层解码，原始条目 offset、size、sha256 记录于 inputs。',
    controllerLayout:
      'NiTimeController 公共头 26 字节（nextRef、flags u16、frequency/phase/startTime/endTime f32、targetRef），各控制器按 magic.grs 全量块边界实测解析；未解析粒子、重力、光源、PixelData 等块保留原始字节。',
    mappingEvidence: MAGIC_VISUAL_MAPPINGS.provenance,
    textureClosure:
      'NIF 内嵌外部纹理名仅指向 /textures/magic/<stem>_<NN>.dds；PNG 包同名帧作为运行时优先资源，PNG 缺失时列出 DDS 可归档帧，不对 DDS 做运行时转换或伪造 PNG。',
    runtimeBoundary:
      'R-045 第一阶段仅接入原版 PNG 候选帧与元数据查询；3D 粒子系统、morph 顶点的完整动画求值、embedded NiPixelData 解码、DDS 运行时加载和精确命中帧/音效尚未实现。',
    scopeBoundary:
      '仅覆盖 magic.grs / magic_png.grs / magic_dds.grs；SkillID→magic ID 映射未获客户端或服务端证据，视觉映射统一标记 B-inferred。',
  };

  const metadata = {
    schema: 1,
    source: 'client-grs-magic-resources',
    status: 'ready',
    evidence,
    visualMappings: MAGIC_VISUAL_MAPPINGS,
    packages: sources,
    summary,
    missingReferences: {
      png: missingPngReferences,
      dds: missingDdsReferences,
    },
    nifs,
    textures,
    ddsTextures,
  };
  const metadataBuffer = writeJson(outputMetadataPath, metadata);
  const manifest = {
    schema: 1,
    status: 'ready',
    source: metadata.source,
    output: relativeProjectPath(outputMetadataPath, outputProjectRoot),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    sources,
    evidence,
    visualMappings: MAGIC_VISUAL_MAPPINGS,
    counts: summary,
    missingReferences: metadata.missingReferences,
    nifs: nifs.map(compactNifForManifest),
    textures: textures.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      stem: entry.stem,
      frameIndex: entry.frameIndex,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      width: entry.header.width,
      height: entry.header.height,
      entryName: entry.entryName,
    })),
    ddsTextures: ddsTextures.map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      stem: entry.stem,
      frameIndex: entry.frameIndex,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      width: entry.header.width,
      height: entry.header.height,
      fourCC: entry.header.fourCC,
      entryName: entry.entryName,
    })),
    inputs,
  };
  writeJson(outputManifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importMagicAssets(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已归档 ${summary.sourceNifs} 个魔法 NIF（${summary.parsedNifs} 可解析）、`
      + `${summary.sourcePngs} 张 PNG、${summary.sourceDds} 张 DDS；`
      + `${summary.totalShapes} 个静态 shape、${summary.totalVertices} 顶点、`
      + `${summary.totalTriangles} 三角`,
  );
  console.log(
    `块解析：${summary.parsedBlocks}/${summary.totalBlocks} 完整解析，`
      + `${summary.unparsedBlocks} 个粒子/PixelData 等块保留原档；`
      + `外部纹理 ${summary.externalSourceTextures} 个，内嵌 NiSourceTexture `
      + `${summary.embeddedSourceTextures} 个，缺 PNG ${summary.missingPngExternalFrames} 帧`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，`
      + `${manifest.outputSha256}）`,
  );
}
