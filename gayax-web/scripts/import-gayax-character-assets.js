#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

import {
  CHARACTER_MESH_COORDINATE_SYSTEM,
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  encodePrimitiveBuffers,
} from '../public/character-mesh-format.js';
import {
  CHARACTER_FACE_BASE_TEXTURE_ID,
  CHARACTER_FACE_MAPPING_FORMULA,
  CHARACTER_FACE_MATERIAL_SHAPE_NAME,
  CHARACTER_FACE_MODEL_DEFINITIONS,
  CHARACTER_FACE_RUNTIME_SOURCE,
  CHARACTER_FACE_TEXTURE_BASE_PATH,
  CHARACTER_FACE_TEXTURE_STRIDE,
  characterFaceTextureFileName,
} from '../public/character-face-format.js';
import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import {
  NIF_OBSERVED_BLOCK_TYPES,
  NIF_SUPPORTED_MAGIC,
  NIF_SUPPORTED_VERSION,
  collectSceneLods,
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
const metadataPath = path.join(projectRoot, 'imports', 'gayax-character-assets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets.manifest.json',
);
const archiveRoot = path.join(
  projectRoot,
  'imports',
  'gayax-character-assets',
);
const sourceRoot = path.join(archiveRoot, 'source');
const textureRoot = path.join(archiveRoot, 'textures');
const modelRoot = path.join(archiveRoot, 'models');
const faceRoot = path.join(archiveRoot, 'faces');
const faceSourcePngRoot = path.join(sourceRoot, 'faces', 'png');
const faceSourceDdsRoot = path.join(sourceRoot, 'faces', 'dds');
const PACKAGE_SPECS = [
  {
    key: 'playerPng',
    relativePath: 'Resource/Character/player_png.grs',
    kind: 'png',
    sourceDir: 'png',
  },
  {
    key: 'mobPng',
    relativePath: 'Resource/Character/mob_png.grs',
    kind: 'png',
    sourceDir: 'png',
  },
  {
    key: 'playerDds',
    relativePath: 'Resource/Character/player_dds.grs',
    kind: 'dds',
    sourceDir: 'dds',
  },
  {
    key: 'mobDds',
    relativePath: 'Resource/Character/mob_dds.grs',
    kind: 'dds',
    sourceDir: 'dds',
  },
  {
    key: 'playerMq',
    relativePath: 'Resource/Character/player_mq.grs',
    kind: 'nif',
    category: 'player',
    variant: 'mq',
    sourceDir: 'nif/player_mq',
  },
  {
    key: 'playerHq',
    relativePath: 'Resource/Character/player_hq.grs',
    kind: 'nif',
    category: 'player',
    variant: 'hq',
    sourceDir: 'nif/player_hq',
  },
  {
    key: 'mob',
    relativePath: 'Resource/Character/mob.grs',
    kind: 'nif',
    category: 'mob',
    variant: 'standard',
    sourceDir: 'nif/mob',
  },
];
const FACE_PACKAGE_SPECS = [
  {
    key: 'texturesPng',
    relativePath: 'Resource/textures_png.grs',
    kind: 'png',
  },
  {
    key: 'texturesDds',
    relativePath: 'Resource/textures_dds.grs',
    kind: 'dds',
  },
];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PLAYER_ADVENTURER_GROUPS = Object.freeze([
  'Hair01',
  'Ears',
  'Robebody',
  'Longskirt',
  'Boots',
  'Head',
  'Gloves01',
  'Mantle',
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function writeJson(filePath, value) {
  const buffer = Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return buffer;
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir };
}

function numericIdSort(left, right) {
  const leftMatch = /^([a-z]+)(\d+)/i.exec(left);
  const rightMatch = /^([a-z]+)(\d+)/i.exec(right);
  if (leftMatch && rightMatch) {
    const prefixOrder = leftMatch[1].localeCompare(rightMatch[1]);
    if (prefixOrder !== 0) return prefixOrder;
    return Number(leftMatch[2]) - Number(rightMatch[2]);
  }
  return left.localeCompare(right);
}

function packageSummary(spec, buffer, index) {
  return {
    path: spec.relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
    entries: index.entries.map((entry) => ({
      name: entry.name,
      storedSize: entry.storedSize,
      size: entry.size,
      offset: entry.offset,
    })),
  };
}

function inputRecord(packagePath, entry, outputPath, decoded) {
  return {
    package: packagePath,
    entryName: entry.name,
    offset: entry.offset,
    storedSize: entry.storedSize,
    size: entry.size,
    decodedBytes: decoded.length,
    sha256: sha256(decoded),
    output: relativeProjectPath(outputPath),
  };
}

let crcTable = null;

function getCrcTable() {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    }
    crcTable[index] = value >>> 0;
  }
  return crcTable;
}

function crc32(bytes) {
  const table = getCrcTable();
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = table[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

export function encodePngRgba(width, height, rgba) {
  if (rgba.length !== width * height * 4) {
    throw new Error(`RGBA 长度 ${rgba.length} 不等于 ${width}×${height}×4`);
  }
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let row = 0; row < height; row += 1) {
    const targetOffset = row * (stride + 1);
    raw[targetOffset] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + row * stride, stride).copy(
      raw,
      targetOffset + 1,
    );
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function expandRgb565(value, target, offset) {
  const red = (value >> 11) & 0x1f;
  const green = (value >> 5) & 0x3f;
  const blue = value & 0x1f;
  target[offset] = Math.round((red * 255) / 31);
  target[offset + 1] = Math.round((green * 255) / 63);
  target[offset + 2] = Math.round((blue * 255) / 31);
}

function decodeBcColorPalette(color0, color1, fourColor) {
  const palette = new Uint8Array(12);
  expandRgb565(color0, palette, 0);
  expandRgb565(color1, palette, 3);
  if (fourColor || color0 > color1) {
    for (let channel = 0; channel < 3; channel += 1) {
      palette[6 + channel] = Math.round(
        (2 * palette[channel] + palette[3 + channel]) / 3,
      );
      palette[9 + channel] = Math.round(
        (palette[channel] + 2 * palette[3 + channel]) / 3,
      );
    }
  } else {
    for (let channel = 0; channel < 3; channel += 1) {
      palette[6 + channel] = Math.round(
        (palette[channel] + palette[3 + channel]) / 2,
      );
      palette[9 + channel] = 0;
    }
  }
  return palette;
}

function decodeDxt5Rgba(buffer, header) {
  const { width, height } = header;
  const blocksWide = Math.ceil(width / 4);
  const blocksHigh = Math.ceil(height / 4);
  const requiredBytes = 128 + blocksWide * blocksHigh * 16;
  if (buffer.length < requiredBytes) {
    throw new Error(`DXT5 数据被截断：需要 ${requiredBytes}，实际 ${buffer.length}`);
  }
  const pixels = new Uint8Array(width * height * 4);
  let blockOffset = 128;
  for (let blockY = 0; blockY < blocksHigh; blockY += 1) {
    for (let blockX = 0; blockX < blocksWide; blockX += 1) {
      const alpha0 = buffer[blockOffset];
      const alpha1 = buffer[blockOffset + 1];
      const alphaPalette = new Uint8Array(8);
      alphaPalette[0] = alpha0;
      alphaPalette[1] = alpha1;
      if (alpha0 > alpha1) {
        for (let index = 1; index <= 6; index += 1) {
          alphaPalette[index + 1] = Math.round(
            ((7 - index) * alpha0 + index * alpha1) / 7,
          );
        }
      } else {
        for (let index = 1; index <= 4; index += 1) {
          alphaPalette[index + 1] = Math.round(
            ((5 - index) * alpha0 + index * alpha1) / 5,
          );
        }
        alphaPalette[6] = 0;
        alphaPalette[7] = 255;
      }
      const color0 = buffer.readUInt16LE(blockOffset + 8);
      const color1 = buffer.readUInt16LE(blockOffset + 10);
      const colorPalette = decodeBcColorPalette(color0, color1, true);
      const colorBits = buffer.readUInt32LE(blockOffset + 12);
      for (let pixelIndex = 0; pixelIndex < 16; pixelIndex += 1) {
        const pixelX = blockX * 4 + (pixelIndex % 4);
        const pixelY = blockY * 4 + Math.floor(pixelIndex / 4);
        if (pixelX >= width || pixelY >= height) continue;
        const alphaBitOffset = pixelIndex * 3;
        const alphaByteOffset = blockOffset + 2 + Math.floor(alphaBitOffset / 8);
        const alphaBits = (
          buffer[alphaByteOffset]
          | (buffer[alphaByteOffset + 1] << 8)
          | (buffer[alphaByteOffset + 2] << 16)
        ) >>> (alphaBitOffset % 8);
        const alphaIndex = alphaBits & 7;
        const colorIndex = (colorBits >>> (pixelIndex * 2)) & 3;
        const target = (pixelY * width + pixelX) * 4;
        pixels[target] = colorPalette[colorIndex * 3];
        pixels[target + 1] = colorPalette[colorIndex * 3 + 1];
        pixels[target + 2] = colorPalette[colorIndex * 3 + 2];
        pixels[target + 3] = alphaPalette[alphaIndex];
      }
      blockOffset += 16;
    }
  }
  return pixels;
}

export function convertDdsToPng(buffer, label = 'DDS') {
  const header = parseDdsHeader(buffer, label);
  if (header.fourCC !== 'DXT5') {
    throw new Error(`${label} FourCC ${header.fourCC} 暂不支持转换为 PNG`);
  }
  if (header.depth > 1) {
    throw new Error(`${label} 是体积纹理，暂不支持转换为 PNG`);
  }
  const pixels = decodeDxt5Rgba(buffer, header);
  return {
    header,
    png: encodePngRgba(header.width, header.height, pixels),
  };
}

export function pngHasVisiblePixels(buffer, label = 'PNG') {
  const header = parsePngHeader(buffer, label);
  if (header.colorType !== 4 && header.colorType !== 6) {
    return true;
  }
  if (header.bitDepth !== 8 || header.interlace !== 0) {
    return true;
  }
  const idatChunks = [];
  let offset = PNG_SIGNATURE.length;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') {
      idatChunks.push(buffer.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  if (idatChunks.length === 0) {
    throw new Error(`${label} 缺少 IDAT 数据`);
  }
  const inflated = inflateSync(Buffer.concat(idatChunks));
  const bytesPerPixel = header.colorType === 6 ? 4 : 2;
  const stride = header.width * bytesPerPixel;
  if (inflated.length < (stride + 1) * header.height) {
    throw new Error(`${label} 的 Alpha 扫描数据不完整`);
  }
  let previous = Buffer.alloc(stride);
  for (let row = 0; row < header.height; row += 1) {
    const sourceOffset = row * (stride + 1);
    const filter = inflated[sourceOffset];
    const source = inflated.subarray(sourceOffset + 1, sourceOffset + 1 + stride);
    const current = Buffer.alloc(stride);
    for (let column = 0; column < stride; column += 1) {
      const left = column >= bytesPerPixel ? current[column - bytesPerPixel] : 0;
      const above = previous[column];
      const upperLeft = column >= bytesPerPixel
        ? previous[column - bytesPerPixel]
        : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = above;
      else if (filter === 3) predictor = Math.floor((left + above) / 2);
      else if (filter === 4) {
        const estimate = left + above - upperLeft;
        const distanceLeft = Math.abs(estimate - left);
        const distanceAbove = Math.abs(estimate - above);
        const distanceUpperLeft = Math.abs(estimate - upperLeft);
        predictor = distanceLeft <= distanceAbove && distanceLeft <= distanceUpperLeft
          ? left
          : distanceAbove <= distanceUpperLeft
            ? above
            : upperLeft;
      } else if (filter !== 0) {
        throw new Error(`${label} 含不支持的 PNG 行过滤类型 ${filter}`);
      }
      current[column] = (source[column] + predictor) & 0xff;
    }
    for (let column = 0; column < header.width; column += 1) {
      if (current[column * bytesPerPixel + bytesPerPixel - 1] > 0) {
        return true;
      }
    }
    previous = current;
  }
  return false;
}

function faceTexturePayload(face) {
  return {
    id: face.id,
    textureId: face.textureId,
    model: face.model,
    characterId: face.characterId,
    faceIndex: face.faceIndex,
    faceBase: face.faceBase,
    fileName: face.fileName,
    path: face.path,
    url: face.url,
    width: face.width,
    height: face.height,
    bitDepth: face.bitDepth,
    colorType: face.colorType,
    bytes: face.bytes,
    sha256: face.sha256,
    sourcePackage: face.sourcePackage,
    entryName: face.entryName,
    derivedFromDds: face.derivedFromDds,
    ...(face.sourceDdsSha256
      ? {
          sourceDdsSha256: face.sourceDdsSha256,
          fallbackReason: face.fallbackReason,
          transparentPngEntryName: face.transparentPngEntryName,
          transparentPngSha256: face.transparentPngSha256,
        }
      : {}),
  };
}

function importCharacterFaceAssets({ clientDir, keyStream }) {
  const targetTextureIds = new Set(
    Object.values(CHARACTER_FACE_MODEL_DEFINITIONS).flatMap((definition) => (
      definition.faces.map((faceIndex) => definition.faceBase + faceIndex)
    )),
  );
  const packages = {};
  const faceInputs = [];
  const pngEntries = new Map();
  const ddsEntries = new Map();

  for (const spec of FACE_PACKAGE_SPECS) {
    const packagePath = path.join(clientDir, spec.relativePath);
    if (!fs.existsSync(packagePath)) {
      throw new Error(`缺少角色脸部贴图包：${packagePath}`);
    }
    const { buffer, index } = readGrsFile(packagePath);
    packages[spec.key] = {
      path: spec.relativePath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      entryCount: index.entries.length,
    };
    const extension = spec.kind;
    for (const entry of index.entries) {
      const fileName = path.basename(entry.name).toLowerCase();
      const match = new RegExp(`^(\\d{4})\\.${extension}$`).exec(fileName);
      if (!match || !targetTextureIds.has(Number(match[1]))) continue;
      if (pngEntries.has(fileName) || ddsEntries.has(fileName)) {
        throw new Error(`重复脸部贴图条目：${entry.name}`);
      }
      const decoded = decodeGrsResource(buffer, index, entry, keyStream);
      const record = { spec, entry, decoded };
      if (spec.kind === 'png') pngEntries.set(fileName, record);
      else ddsEntries.set(fileName, record);
    }
  }

  const textures = [];
  const modelMappings = [];
  const modelEntries = Object.entries(CHARACTER_FACE_MODEL_DEFINITIONS)
    .map(([model, definition]) => [Number(model), definition])
    .sort(([left], [right]) => left - right);
  for (const [model, definition] of modelEntries) {
    const expectedBase = CHARACTER_FACE_BASE_TEXTURE_ID
      + (model - 1) * CHARACTER_FACE_TEXTURE_STRIDE;
    if (definition.faceBase !== expectedBase) {
      throw new Error(
        `模型 ${model} 的脸部基址 ${definition.faceBase} 不符合公式 ${expectedBase}`,
      );
    }
    const mappedTextures = [];
    for (const faceIndex of definition.faces) {
      const textureId = definition.faceBase + faceIndex;
      const id = String(textureId).padStart(4, '0');
      const fileName = characterFaceTextureFileName(textureId);
      const pngRecord = pngEntries.get(fileName);
      if (!pngRecord) {
        throw new Error(`缺少脸部 PNG：${fileName}`);
      }
      const rawPngPath = path.join(faceSourcePngRoot, fileName);
      fs.mkdirSync(path.dirname(rawPngPath), { recursive: true });
      fs.writeFileSync(rawPngPath, pngRecord.decoded);
      faceInputs.push(inputRecord(
        pngRecord.spec.relativePath,
        pngRecord.entry,
        rawPngPath,
        pngRecord.decoded,
      ));

      const pngVisible = pngHasVisiblePixels(pngRecord.decoded, pngRecord.entry.name);
      let outputBuffer = pngRecord.decoded;
      let sourcePath = rawPngPath;
      let sourcePackage = pngRecord.spec.relativePath;
      let entryName = pngRecord.entry.name;
      let derivedFromDds = false;
      let sourceDdsSha256 = null;
      let fallbackReason = null;
      let transparentPngEntryName = null;
      let transparentPngSha256 = null;
      if (!pngVisible) {
        const ddsFileName = `${id}.dds`;
        const ddsRecord = ddsEntries.get(ddsFileName);
        if (!ddsRecord) {
          throw new Error(
            `脸部 PNG ${fileName} 全透明，且缺少回退 DDS：${ddsFileName}`,
          );
        }
        const rawDdsPath = path.join(faceSourceDdsRoot, ddsFileName);
        fs.mkdirSync(path.dirname(rawDdsPath), { recursive: true });
        fs.writeFileSync(rawDdsPath, ddsRecord.decoded);
        faceInputs.push(inputRecord(
          ddsRecord.spec.relativePath,
          ddsRecord.entry,
          rawDdsPath,
          ddsRecord.decoded,
        ));
        const converted = convertDdsToPng(ddsRecord.decoded, ddsRecord.entry.name);
        if (!pngHasVisiblePixels(converted.png, `${ddsRecord.entry.name} 派生 PNG`)) {
          throw new Error(`脸部 DDS 回退仍为全透明：${ddsRecord.entry.name}`);
        }
        outputBuffer = converted.png;
        sourcePath = rawDdsPath;
        sourcePackage = ddsRecord.spec.relativePath;
        entryName = ddsRecord.entry.name;
        derivedFromDds = true;
        sourceDdsSha256 = sha256(ddsRecord.decoded);
        fallbackReason = 'png-entry-fully-transparent';
        transparentPngEntryName = pngRecord.entry.name;
        transparentPngSha256 = sha256(pngRecord.decoded);
      }

      const outputPath = path.join(faceRoot, fileName);
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, outputBuffer);
      const header = parsePngHeader(outputBuffer, `${fileName} 输出`);
      const face = {
        id,
        textureId,
        model,
        characterId: definition.characterId,
        faceIndex,
        faceBase: definition.faceBase,
        fileName,
        path: relativeProjectPath(outputPath),
        url: `${CHARACTER_FACE_TEXTURE_BASE_PATH}/${fileName}`,
        width: header.width,
        height: header.height,
        bitDepth: header.bitDepth,
        colorType: header.colorType,
        bytes: outputBuffer.length,
        sha256: sha256(outputBuffer),
        sourcePath: relativeProjectPath(sourcePath),
        sourcePackage,
        entryName,
        derivedFromDds,
        header,
        ...(derivedFromDds
          ? {
              sourceDdsSha256,
              fallbackReason,
              transparentPngEntryName,
              transparentPngSha256,
            }
          : {}),
      };
      textures.push(face);
      mappedTextures.push({
        face: faceIndex,
        textureId,
        id,
        fileName,
        url: face.url,
        derivedFromDds,
      });
    }
    modelMappings.push({
      model,
      characterId: definition.characterId,
      faceBase: definition.faceBase,
      faceIndices: [...definition.faces],
      textures: mappedTextures,
    });
  }

  textures.sort((left, right) => left.textureId - right.textureId);
  const facePayloads = textures.map(faceTexturePayload);
  const fallbackTextures = textures
    .filter((texture) => texture.derivedFromDds)
    .map((texture) => ({
      id: texture.id,
      reason: texture.fallbackReason,
      transparentPng: texture.transparentPngEntryName,
      sourceDds: texture.entryName,
      output: texture.path,
    }));
  const mapping = {
    source: CHARACTER_FACE_RUNTIME_SOURCE,
    formula: CHARACTER_FACE_MAPPING_FORMULA,
    baseTextureId: CHARACTER_FACE_BASE_TEXTURE_ID,
    stride: CHARACTER_FACE_TEXTURE_STRIDE,
    materialShapeName: CHARACTER_FACE_MATERIAL_SHAPE_NAME,
    runtimeReplacement:
      '原客户端运行时用全局脸部图替换模型头部材质的 base 纹理；源头部柱面 UV 保持不变。',
  };
  const metadata = {
    schema: 1,
    source: 'client-textures-face-assets',
    mapping,
    summary: {
      models: modelMappings.length,
      textures: facePayloads.length,
      pngEntries: facePayloads.length - fallbackTextures.length,
      derivedFromDds: fallbackTextures.length,
      ddsFallbackTextures: fallbackTextures,
    },
    packages,
    models: modelMappings,
    textures: facePayloads,
  };
  return {
    metadata,
    manifest: {
      ...metadata,
      textures: facePayloads.map((face) => ({
        ...face,
        sourcePath: textures.find((entry) => entry.id === face.id).sourcePath,
      })),
      inputs: faceInputs.sort((left, right) => (
        left.package.localeCompare(right.package)
        || left.entryName.toLowerCase().localeCompare(right.entryName.toLowerCase())
      )),
    },
  };
}

function transformPoint(matrix, x, y, z) {
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3],
    matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7],
    matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11],
  ];
}

function inverseTranspose3(matrix) {
  const a = matrix[0];
  const b = matrix[1];
  const c = matrix[2];
  const d = matrix[4];
  const e = matrix[5];
  const f = matrix[6];
  const g = matrix[8];
  const h = matrix[9];
  const i = matrix[10];
  const c00 = e * i - f * h;
  const c01 = -(d * i - f * g);
  const c02 = d * h - e * g;
  const c10 = -(b * i - c * h);
  const c11 = a * i - c * g;
  const c12 = -(a * h - b * g);
  const c20 = b * f - c * e;
  const c21 = -(a * f - c * d);
  const c22 = a * e - b * d;
  const determinant = a * c00 + b * c01 + c * c02;
  if (Math.abs(determinant) < 1e-12) {
    return [a, b, c, d, e, f, g, h, i];
  }
  const inverse = 1 / determinant;
  return [
    c00 * inverse, c01 * inverse, c02 * inverse,
    c10 * inverse, c11 * inverse, c12 * inverse,
    c20 * inverse, c21 * inverse, c22 * inverse,
  ];
}

function transformNormal(normalMatrix, x, y, z) {
  const worldX =
    normalMatrix[0] * x + normalMatrix[1] * y + normalMatrix[2] * z;
  const worldY =
    normalMatrix[3] * x + normalMatrix[4] * y + normalMatrix[5] * z;
  const worldZ =
    normalMatrix[6] * x + normalMatrix[7] * y + normalMatrix[8] * z;
  const converted = [worldX, worldZ, -worldY];
  const length = Math.hypot(converted[0], converted[1], converted[2]);
  if (!Number.isFinite(length) || length < 1e-8) {
    return { normal: [0, 1, 0], replaced: true };
  }
  return {
    normal: converted.map((value) => value / length),
    replaced: false,
  };
}

function computeBounds(positions) {
  if (positions.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis];
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  };
}

function mergeBounds(boundsList) {
  const valid = boundsList.filter(Boolean);
  if (valid.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const bounds of valid) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], bounds.min[axis]);
      max[axis] = Math.max(max[axis], bounds.max[axis]);
    }
  }
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  };
}

function resolvePresetGroups(category, lods) {
  const sourceGroups = [];
  const seenGroups = new Set();
  for (const lod of lods) {
    for (const primitive of lod.primitives) {
      const group = primitive.group;
      if (group && !seenGroups.has(group)) {
        seenGroups.add(group);
        sourceGroups.push(group);
      }
    }
  }
  if (category !== 'player') {
    return {
      visibleGroups: sourceGroups,
      hiddenGroups: [],
    };
  }
  const visibleGroups = PLAYER_ADVENTURER_GROUPS.filter(
    (group) => seenGroups.has(group),
  );
  const visibleSet = new Set(visibleGroups);
  return {
    visibleGroups,
    hiddenGroups: sourceGroups.filter((group) => !visibleSet.has(group)),
  };
}

function buildGeometry(geometry, worldMatrix, uvSetIndex) {
  const vertexCount = geometry.vertexCount;
  const invalidVertices = new Set(geometry.invalidPositionVertexIndices ?? []);
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !Number.isFinite(geometry.normals[offset])
        || !Number.isFinite(geometry.normals[offset + 1])
        || !Number.isFinite(geometry.normals[offset + 2])
      ) {
        invalidVertices.add(vertex);
      }
    }
    const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0];
    if (uvSet) {
      const offset = vertex * 2;
      if (!Number.isFinite(uvSet[offset]) || !Number.isFinite(uvSet[offset + 1])) {
        invalidVertices.add(vertex);
      }
    }
  }

  const sourceTriangleCount = geometry.triangleCount;
  const keptTriangles = [];
  let droppedTriangles = 0;
  for (let triangle = 0; triangle < sourceTriangleCount; triangle += 1) {
    const indexOffset = triangle * 3;
    const a = geometry.indices[indexOffset];
    const b = geometry.indices[indexOffset + 1];
    const c = geometry.indices[indexOffset + 2];
    if (
      invalidVertices.has(a)
      || invalidVertices.has(b)
      || invalidVertices.has(c)
    ) {
      droppedTriangles += 1;
      continue;
    }
    keptTriangles.push(a, b, c);
  }
  if (keptTriangles.length === 0) {
    return {
      skippedReason: 'no-valid-triangles',
      droppedTriangles,
      droppedVertices: invalidVertices.size,
    };
  }

  const compact = invalidVertices.size > 0 || droppedTriangles > 0;
  const sourceVertexToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  if (compact) {
    const used = new Uint8Array(vertexCount);
    for (const index of keptTriangles) used[index] = 1;
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      if (used[vertex] && !invalidVertices.has(vertex)) {
        sourceVertexToOutput[vertex] = outputVertexCount;
        outputVertexCount += 1;
      }
    }
  } else {
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      sourceVertexToOutput[vertex] = vertex;
    }
    outputVertexCount = vertexCount;
  }

  const positions = new Float32Array(outputVertexCount * 3);
  const normals = new Float32Array(outputVertexCount * 3);
  const uvs = new Float32Array(outputVertexCount * 2);
  const indices = new Uint16Array(keptTriangles.length);
  const normalMatrix = inverseTranspose3(worldMatrix);
  const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0] ?? null;
  let zeroNormalsReplaced = 0;
  let missingNormalsGenerated = 0;

  for (let sourceVertex = 0; sourceVertex < vertexCount; sourceVertex += 1) {
    const outputVertex = sourceVertexToOutput[sourceVertex];
    if (outputVertex < 0) continue;
    const sourceOffset3 = sourceVertex * 3;
    const outputOffset3 = outputVertex * 3;
    const point = transformPoint(
      worldMatrix,
      geometry.positions[sourceOffset3],
      geometry.positions[sourceOffset3 + 1],
      geometry.positions[sourceOffset3 + 2],
    );
    positions[outputOffset3] = point[0];
    positions[outputOffset3 + 1] = point[2];
    positions[outputOffset3 + 2] = -point[1];
    if (geometry.hasNormals) {
      const result = transformNormal(
        normalMatrix,
        geometry.normals[sourceOffset3],
        geometry.normals[sourceOffset3 + 1],
        geometry.normals[sourceOffset3 + 2],
      );
      normals.set(result.normal, outputOffset3);
      if (result.replaced) zeroNormalsReplaced += 1;
    } else {
      normals[outputOffset3] = 0;
      normals[outputOffset3 + 1] = 1;
      normals[outputOffset3 + 2] = 0;
      missingNormalsGenerated += 1;
    }
    const outputOffset2 = outputVertex * 2;
    if (uvSet) {
      const sourceOffset2 = sourceVertex * 2;
      uvs[outputOffset2] = uvSet[sourceOffset2];
      uvs[outputOffset2 + 1] = uvSet[sourceOffset2 + 1];
    }
  }
  for (let index = 0; index < keptTriangles.length; index += 1) {
    indices[index] = sourceVertexToOutput[keptTriangles[index]];
  }

  return {
    positions,
    normals,
    uvs,
    indices,
    outputVertexCount,
    droppedTriangles,
    droppedVertices: vertexCount - outputVertexCount,
    zeroNormalsReplaced,
    missingNormalsGenerated,
  };
}

function normalizeMaterial(shape) {
  if (!shape.material) return null;
  return {
    sourceMaterialName: shape.material.name ?? null,
    flags: shape.material.flags,
    ambient: shape.material.ambient,
    diffuse: shape.material.diffuse,
    specular: shape.material.specular,
    emissive: shape.material.emissive,
    glossiness: shape.material.glossiness,
    alpha: shape.material.alpha,
    applyMode: shape.texturing?.applyMode ?? null,
    textureFlags: shape.texturing?.flags ?? null,
  };
}

function normalizeAlpha(shape) {
  if (!shape.alpha) {
    return {
      flags: 0,
      threshold: 0,
      thresholdNormalized: 0,
      blend: false,
      sourceBlend: 0,
      destinationBlend: 0,
      test: false,
      testFunction: 0,
      noSorter: false,
    };
  }
  return {
    flags: shape.alpha.flags,
    threshold: shape.alpha.threshold,
    thresholdNormalized: shape.alpha.threshold / 255,
    ...shape.alpha.decoded,
  };
}

function summarizeSkippedShapes(skippedShapes) {
  const summary = {};
  for (const skipped of skippedShapes) {
    summary[skipped.reason] = (summary[skipped.reason] ?? 0) + 1;
  }
  return summary;
}

function texturePayload(texture) {
  return {
    id: texture.id,
    fileName: texture.fileName,
    path: texture.path,
    url: `/api/character-assets/textures/${texture.fileName}`,
    width: texture.width,
    height: texture.height,
    bitDepth: texture.bitDepth,
    colorType: texture.colorType,
    bytes: texture.bytes,
    sha256: texture.sha256,
    sourcePackage: texture.sourcePackage,
    entryName: texture.entryName,
    derivedFromDds: texture.derivedFromDds,
  };
}

function convertParsedModel({
  parsed,
  assetId,
  characterId,
  category,
  variant,
  defaultVariant,
  source,
  textureMap,
}) {
  const sceneLods = collectSceneLods(parsed);
  const referencedTextures = new Map();
  const materials = [];
  const materialIdByKey = new Map();
  let sourceShapes = 0;
  let sourceTexturedShapes = 0;
  let rawVertices = 0;
  let rawTriangles = 0;
  let invalidPositionFloats = 0;
  let invalidNormalFloats = 0;
  let invalidUvFloats = 0;
  let matchGroupIndexIssues = 0;
  let invalidBoundingSpheres = 0;
  let totalDroppedVertices = 0;
  let totalDroppedTriangles = 0;
  let zeroNormalsReplaced = 0;

  const lods = sceneLods.map((lod) => {
    const primitives = [];
    const skippedShapes = [];
    for (const shape of lod.shapes) {
      sourceShapes += 1;
      const geometry = shape.geometry;
      rawVertices += geometry.vertexCount;
      rawTriangles += geometry.triangleCount;
      invalidPositionFloats += geometry.invalidPositionFloatCount ?? 0;
      invalidNormalFloats += geometry.invalidNormalFloatCount ?? 0;
      invalidUvFloats += geometry.invalidUvFloatCount ?? 0;
      matchGroupIndexIssues += geometry.matchGroupIndexIssueCount ?? 0;
      if (!geometry.boundingSphere?.valid) invalidBoundingSpheres += 1;
      const baseSlot = shape.textureInfo.base;
      if (!baseSlot || !baseSlot.source) {
        skippedShapes.push({ shape: shape.name, reason: 'no-base-texture' });
        continue;
      }
      if (!baseSlot.file?.pngFileName) {
        skippedShapes.push({ shape: shape.name, reason: 'embedded-base-texture' });
        continue;
      }
      sourceTexturedShapes += 1;
      const textureKey = baseSlot.file.pngFileName.toLowerCase();
      const texture = textureMap.get(textureKey);
      if (!texture) {
        skippedShapes.push({ shape: shape.name, reason: 'texture-not-found' });
        continue;
      }
      referencedTextures.set(texture.id, texture);
      const built = buildGeometry(geometry, shape.worldMatrix, baseSlot.uvSet ?? 0);
      if (!built.positions) {
        skippedShapes.push({
          shape: shape.name,
          reason: built.skippedReason,
          droppedTriangles: built.droppedTriangles,
          droppedVertices: built.droppedVertices,
        });
        totalDroppedTriangles += built.droppedTriangles;
        totalDroppedVertices += built.droppedVertices;
        continue;
      }
      totalDroppedTriangles += built.droppedTriangles;
      totalDroppedVertices += built.droppedVertices;
      zeroNormalsReplaced += built.zeroNormalsReplaced;
      const bounds = computeBounds(built.positions);
      const alpha = normalizeAlpha(shape);
      const stencilDrawMode = shape.stencil?.drawMode ?? null;
      const primitiveId = `lod${lod.index}-p${String(primitives.length).padStart(3, '0')}`;
      const buffers = encodePrimitiveBuffers(built);
      const normalizedMaterial = normalizeMaterial(shape);
      const materialWithoutId = {
        name: shape.name || primitiveId,
        sourceMaterialName: normalizedMaterial?.sourceMaterialName ?? null,
        textureId: texture.id,
        flags: normalizedMaterial?.flags ?? 0,
        ambient: normalizedMaterial?.ambient ?? [0, 0, 0],
        diffuse: normalizedMaterial?.diffuse ?? [1, 1, 1],
        specular: normalizedMaterial?.specular ?? [0, 0, 0],
        emissive: normalizedMaterial?.emissive ?? [0, 0, 0],
        glossiness: normalizedMaterial?.glossiness ?? 0,
        opacity: normalizedMaterial?.alpha ?? 1,
        applyMode: normalizedMaterial?.applyMode ?? null,
        textureFlags: normalizedMaterial?.textureFlags ?? null,
        doubleSided: stencilDrawMode === 3,
        stencilDrawMode,
        clampMode: baseSlot.clampMode,
        filterMode: baseSlot.filterMode,
        uvSet: baseSlot.uvSet ?? 0,
      };
      const materialKey = JSON.stringify(materialWithoutId);
      let material = materials.find(
        (candidate) => candidate.id === materialIdByKey.get(materialKey),
      );
      if (!material) {
        material = {
          id: `mat-${String(materials.length).padStart(3, '0')}`,
          ...materialWithoutId,
        };
        materials.push(material);
        materialIdByKey.set(materialKey, material.id);
      }
      primitives.push({
        id: primitiveId,
        group: shape.name || 'default',
        name: shape.name || primitiveId,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name,
        sourceMaterialName: normalizedMaterial?.sourceMaterialName ?? null,
        materialId: material.id,
        textureId: texture.id,
        material,
        texture: texturePayload(texture),
        alpha,
        stencilDrawMode,
        doubleSided: stencilDrawMode === 3,
        uvSet: baseSlot.uvSet ?? 0,
        uvFlipY: false,
        clampMode: baseSlot.clampMode,
        filterMode: baseSlot.filterMode,
        textureSlots: shape.textureInfo.slots.map((slot) => ({
          slot: slot.slot,
          textureId: slot.file?.textureId ?? null,
          pngFileName: slot.file?.pngFileName ?? null,
          uvSet: slot.uvSet,
          clampMode: slot.clampMode,
          filterMode: slot.filterMode,
        })),
        sourceSkinned: shape.skinned,
        sourceVertexCount: geometry.vertexCount,
        sourceTriangleCount: geometry.triangleCount,
        vertexCount: built.outputVertexCount,
        triangleCount: built.indices.length / 3,
        droppedVertexCount: built.droppedVertices,
        droppedTriangleCount: built.droppedTriangles,
        normalsReplaced: built.zeroNormalsReplaced + built.missingNormalsGenerated,
        bounds,
        bufferLayout: {
          positions: { type: 'Float32Array', itemSize: 3, count: built.positions.length },
          normals: { type: 'Float32Array', itemSize: 3, count: built.normals.length },
          uvs: { type: 'Float32Array', itemSize: 2, count: built.uvs.length },
          indices: { type: 'Uint16Array', itemSize: 1, count: built.indices.length },
          byteOrder: 'little-endian',
          encoding: 'base64',
        },
        buffers,
      });
    }
    return {
      index: lod.index,
      near: lod.near,
      far: lod.far,
      sourceNodeIndex: lod.sourceNodeIndex,
      sourceNodeName: lod.sourceNodeName,
      sourceShapeCount: lod.shapes.length,
      primitiveCount: primitives.length,
      skippedShapeCount: skippedShapes.length,
      skippedShapes: summarizeSkippedShapes(skippedShapes),
      vertexCount: primitives.reduce((sum, primitive) => sum + primitive.vertexCount, 0),
      triangleCount: primitives.reduce((sum, primitive) => sum + primitive.triangleCount, 0),
      bounds: mergeBounds(primitives.map((primitive) => primitive.bounds)),
      primitives,
    };
  });

  const primaryLod = lods.find((lod) => lod.primitives.length > 0) ?? lods[0] ?? null;
  const limitations = [
    '静态绑定姿态网格；未应用蒙皮权重、骨骼层级动画或 KF 动画。',
    '仅将 base 纹理槽作为直接可渲染材质；其他槽位记录在 textureSlots。',
  ];
  const conversion = {
    sourceShapes,
    sourceTexturedShapes,
    rawVertices,
    rawTriangles,
    invalidPositionFloats,
    invalidNormalFloats,
    invalidUvFloats,
    matchGroupIndexIssues,
    invalidBoundingSpheres,
    droppedVertices: totalDroppedVertices,
    droppedTriangles: totalDroppedTriangles,
    zeroNormalsReplaced,
  };
  if (totalDroppedTriangles > 0 || totalDroppedVertices > 0) {
    limitations.push(
      `源几何含非有限哨兵值；已剔除 ${totalDroppedVertices} 个无效顶点和`
        + ` ${totalDroppedTriangles} 个引用它们的三角形。`,
    );
  }
  if (matchGroupIndexIssues > 0 || invalidBoundingSpheres > 0) {
    limitations.push(
      '源 NIF 存在越界法线匹配组索引或 NaN 包围球；不影响三角形与 UV，'
        + '相关异常已保留在 conversion/证据字段中。',
    );
  }
  if (lods.every((lod) => lod.primitives.length === 0)) {
    limitations.push('该 NIF 没有可解析的外部 base 纹理网格，模型包保留空 LOD 结构。');
  }
  const presetLabel = variant === 'hq'
    ? 'High'
    : (variant === 'mq' ? 'Medium' : 'Default');
  const presetGroups = resolvePresetGroups(category, lods);
  return {
    schema: CHARACTER_MESH_PACKAGE_SCHEMA,
    format: CHARACTER_MESH_PACKAGE_FORMAT,
    id: characterId,
    assetId,
    characterId,
    category,
    variant,
    defaultVariant,
    defaultPreset: variant,
    presets: [
      {
        id: variant,
        label: presetLabel,
        modelId: characterId,
        outfitId: category === 'player' ? 'adventurer' : 'default',
        visibleGroups: presetGroups.visibleGroups,
        hiddenGroups: presetGroups.hiddenGroups,
        lod: primaryLod?.index ?? 0,
      },
    ],
    source,
    coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
    bounds: primaryLod?.bounds ?? null,
    lods,
    materials,
    textures: [...referencedTextures.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map(texturePayload),
    summary: {
      lodCount: lods.length,
      primitiveCount: lods.reduce((sum, lod) => sum + lod.primitives.length, 0),
      vertexCount: lods.reduce((sum, lod) => sum + lod.vertexCount, 0),
      triangleCount: lods.reduce((sum, lod) => sum + lod.triangleCount, 0),
      textureCount: referencedTextures.size,
      sourceShapeCount: sourceShapes,
      skippedShapeCount: lods.reduce((sum, lod) => sum + lod.skippedShapeCount, 0),
      boundsHeight: primaryLod?.bounds?.size?.[1] ?? null,
    },
    conversion,
    limitations,
  };
}

export function importCharacterAssets(options = {}) {
  const clientDir = path.resolve(options.clientDir || defaultClient);
  const keyStream = createKeyStream();
  const packages = {};
  const packageBuffers = {};
  const inputs = [];
  const textureMap = new Map();
  const ddsMap = new Map();
  const textures = [];
  const ddsAssets = [];
  const parsedNifs = [];

  for (const spec of PACKAGE_SPECS) {
    const packagePath = path.join(clientDir, spec.relativePath);
    const { buffer, index } = readGrsFile(packagePath);
    packages[spec.key] = packageSummary(spec, buffer, index);
    packageBuffers[spec.key] = { spec, buffer, index };
    const entries = [...index.entries].sort((left, right) => (
      left.name.toLowerCase().localeCompare(right.name.toLowerCase())
    ));
    for (const entry of entries) {
      const decoded = decodeGrsResource(buffer, index, entry, keyStream);
      if (spec.kind === 'png') {
        const fileName = path.basename(entry.name).toLowerCase();
        const header = parsePngHeader(decoded, entry.name);
        const sourceOutputPath = path.join(sourceRoot, spec.sourceDir, fileName);
        const textureOutputPath = path.join(textureRoot, fileName);
        fs.mkdirSync(path.dirname(sourceOutputPath), { recursive: true });
        fs.mkdirSync(path.dirname(textureOutputPath), { recursive: true });
        fs.writeFileSync(sourceOutputPath, decoded);
        fs.writeFileSync(textureOutputPath, decoded);
        const id = fileName.replace(/\.png$/i, '');
        const texture = {
          id,
          fileName,
          path: relativeProjectPath(textureOutputPath),
          sourcePath: relativeProjectPath(sourceOutputPath),
          width: header.width,
          height: header.height,
          bitDepth: header.bitDepth,
          colorType: header.colorType,
          bytes: decoded.length,
          sha256: sha256(decoded),
          sourcePackage: spec.relativePath,
          entryName: entry.name,
          derivedFromDds: false,
          header,
        };
        if (textureMap.has(fileName)) {
          throw new Error(`重复 PNG 纹理条目：${fileName}`);
        }
        textureMap.set(fileName, texture);
        textures.push(texture);
        inputs.push(inputRecord(spec.relativePath, entry, sourceOutputPath, decoded));
      } else if (spec.kind === 'dds') {
        const fileName = path.basename(entry.name).toLowerCase();
        const header = parseDdsHeader(decoded, entry.name);
        const outputPath = path.join(sourceRoot, spec.sourceDir, fileName);
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.writeFileSync(outputPath, decoded);
        const dds = {
          id: fileName.replace(/\.dds$/i, ''),
          fileName,
          path: relativeProjectPath(outputPath),
          width: header.width,
          height: header.height,
          fourCC: header.fourCC,
          mipMapCount: header.mipMapCount,
          bytes: decoded.length,
          sha256: sha256(decoded),
          sourcePackage: spec.relativePath,
          entryName: entry.name,
        };
        if (ddsMap.has(fileName)) {
          throw new Error(`重复 DDS 纹理条目：${fileName}`);
        }
        ddsMap.set(fileName, dds);
        ddsAssets.push(dds);
        inputs.push(inputRecord(spec.relativePath, entry, outputPath, decoded));
      } else {
        const baseName = path.basename(entry.name).toLowerCase();
        const characterId = baseName.replace(/\.nif$/i, '');
        const outputPath = path.join(sourceRoot, spec.sourceDir, baseName);
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.writeFileSync(outputPath, decoded);
        const parsed = parseNif(decoded);
        const record = {
          entry,
          decoded,
          outputPath,
          parsed,
          spec,
          characterId,
          modelId: spec.category === 'player'
            ? `${characterId}-${spec.variant}`
            : characterId,
        };
        parsedNifs.push(record);
        inputs.push(inputRecord(spec.relativePath, entry, outputPath, decoded));
      }
    }
  }

  for (const record of parsedNifs) {
    for (const lod of collectSceneLods(record.parsed)) {
      for (const shape of lod.shapes) {
        const pngFileName = shape.textureInfo.base?.file?.pngFileName;
        if (!pngFileName || textureMap.has(pngFileName.toLowerCase())) continue;
        const ddsFileName = pngFileName.toLowerCase().replace(/\.png$/i, '.dds');
        const dds = ddsMap.get(ddsFileName);
        if (!dds) continue;
        const ddsPath = path.join(projectRoot, dds.path);
        const rawDds = fs.readFileSync(ddsPath);
        const converted = convertDdsToPng(rawDds, dds.entryName);
        const pngHeader = parsePngHeader(converted.png, `${dds.entryName} 派生 PNG`);
        const outputPath = path.join(textureRoot, pngFileName.toLowerCase());
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.writeFileSync(outputPath, converted.png);
        const texture = {
          id: pngFileName.toLowerCase().replace(/\.png$/i, ''),
          fileName: pngFileName.toLowerCase(),
          path: relativeProjectPath(outputPath),
          width: pngHeader.width,
          height: pngHeader.height,
          bitDepth: pngHeader.bitDepth,
          colorType: pngHeader.colorType,
          bytes: converted.png.length,
          sha256: sha256(converted.png),
          sourcePackage: dds.sourcePackage,
          entryName: dds.entryName,
          sourcePath: dds.path,
          derivedFromDds: true,
          sourceDdsSha256: dds.sha256,
          header: pngHeader,
        };
        textureMap.set(texture.fileName, texture);
        textures.push(texture);
      }
    }
  }

  const faceAssets = importCharacterFaceAssets({ clientDir, keyStream });
  textures.sort((left, right) => left.fileName.localeCompare(right.fileName));
  ddsAssets.sort((left, right) => left.fileName.localeCompare(right.fileName));
  parsedNifs.sort((left, right) => {
    const categoryOrder = { player: 0, mob: 1 };
    const categoryDiff = (categoryOrder[left.spec.category] ?? 2)
      - (categoryOrder[right.spec.category] ?? 2);
    if (categoryDiff !== 0) return categoryDiff;
    const idDiff = numericIdSort(left.characterId, right.characterId);
    if (idDiff !== 0) return idDiff;
    const variantOrder = { hq: 0, mq: 1, standard: 0 };
    return (variantOrder[left.spec.variant] ?? 2)
      - (variantOrder[right.spec.variant] ?? 2);
  });

  const models = [];
  const modelOutputs = [];
  for (const record of parsedNifs) {
    const nifOutputPath = relativeProjectPath(record.outputPath);
    const source = {
      package: record.spec.relativePath,
      entryName: record.entry.name,
      offset: record.entry.offset,
      storedSize: record.entry.storedSize,
      bytes: record.decoded.length,
      sha256: sha256(record.decoded),
      nifPath: nifOutputPath,
      nifBlockCount: record.parsed.blockCount,
      nifTypeCounts: record.parsed.typeCounts,
    };
    const isPlayer = record.spec.category === 'player';
    const defaultVariant = isPlayer ? record.spec.variant === 'hq' : true;
    const model = convertParsedModel({
      parsed: record.parsed,
      assetId: record.modelId,
      characterId: record.characterId,
      category: record.spec.category,
      variant: record.spec.variant,
      defaultVariant,
      source,
      textureMap,
    });
    const modelPath = path.join(
      modelRoot,
      `${record.modelId}.json`,
    );
    const modelBuffer = writeJson(modelPath, model);
    const modelSummary = {
      id: model.id,
      assetId: record.modelId,
      characterId: model.characterId,
      category: model.category,
      variant: model.variant,
      defaultVariant: model.defaultVariant,
      path: relativeProjectPath(modelPath),
      bytes: modelBuffer.length,
      sha256: sha256(modelBuffer),
      source: {
        package: source.package,
        entryName: source.entryName,
        nifPath: source.nifPath,
        bytes: source.bytes,
        sha256: source.sha256,
      },
      summary: model.summary,
      conversion: model.conversion,
      lods: model.lods.map((lod) => ({
        index: lod.index,
        near: lod.near,
        far: lod.far,
        primitiveCount: lod.primitiveCount,
        skippedShapeCount: lod.skippedShapeCount,
        skippedShapes: lod.skippedShapes,
        vertexCount: lod.vertexCount,
        triangleCount: lod.triangleCount,
        bounds: lod.bounds,
      })),
      textures: model.textures.map((texture) => texture.id),
      presets: model.presets,
      limitations: model.limitations,
    };
    models.push(modelSummary);
    modelOutputs.push({
      id: record.modelId,
      modelId: model.id,
      path: relativeProjectPath(modelPath),
      bytes: modelBuffer.length,
      sha256: sha256(modelBuffer),
    });
  }

  const characterIds = [...new Set(models.map((model) => model.characterId))]
    .sort((left, right) => {
      const leftCategory = models.find((model) => model.characterId === left).category;
      const rightCategory = models.find((model) => model.characterId === right).category;
      const categoryOrder = { player: 0, mob: 1 };
      const categoryDiff = (categoryOrder[leftCategory] ?? 2)
        - (categoryOrder[rightCategory] ?? 2);
      return categoryDiff !== 0 ? categoryDiff : numericIdSort(left, right);
    });
  const characters = characterIds.map((characterId) => {
    const variants = models.filter((model) => model.characterId === characterId);
    const category = variants[0].category;
    const defaultModel = category === 'player'
      ? variants.find((model) => model.variant === 'hq') ?? variants[0]
      : variants[0];
    return {
      id: characterId,
      category,
      defaultModelId: defaultModel.assetId,
      variants: variants.map((model) => model.assetId),
    };
  });

  const allSourceShapes = models.reduce((sum, model) => sum + model.conversion.sourceShapes, 0);
  const allRawVertices = models.reduce((sum, model) => sum + model.conversion.rawVertices, 0);
  const allRawTriangles = models.reduce((sum, model) => sum + model.conversion.rawTriangles, 0);
  const modelsWithPrimitives = models.filter((model) => model.summary.primitiveCount > 0).length;
  const missingBaseTextures = [];
  for (const record of parsedNifs) {
    for (const lod of collectSceneLods(record.parsed)) {
      for (const shape of lod.shapes) {
        const pngFileName = shape.textureInfo.base?.file?.pngFileName;
        if (pngFileName && !textureMap.has(pngFileName.toLowerCase())) {
          missingBaseTextures.push({
            modelId: record.modelId,
            shape: shape.name,
            fileName: pngFileName,
          });
        }
      }
    }
  }
  const derivedTextureCount = textures.filter((texture) => texture.derivedFromDds).length;
  const playerModels = models.filter((model) => model.category === 'player');
  const prototypePlayerModel =
    playerModels.find((model) => model.assetId === 'p0001-hq')
    ?? playerModels[0]
    ?? null;
  const prototypeHiddenGroups = new Set(
    prototypePlayerModel?.presets?.[0]?.hiddenGroups ?? [],
  );
  const playerPresetEvidence = playerModels.map((model) => {
    const preset = model.presets[0];
    const visibleSet = new Set(preset.visibleGroups);
    return {
      assetId: model.assetId,
      visibleGroups: preset.visibleGroups,
      hiddenGroupCount: preset.hiddenGroups.length,
      missingRequestedGroups: PLAYER_ADVENTURER_GROUPS.filter(
        (group) => !visibleSet.has(group),
      ),
      extraGroups: preset.hiddenGroups.filter(
        (group) => !prototypeHiddenGroups.has(group),
      ),
    };
  });
  const summary = {
    models: models.length,
    characters: characters.length,
    playerCharacters: characters.filter((character) => character.category === 'player').length,
    mobCharacters: characters.filter((character) => character.category === 'mob').length,
    playerModelVariants: models.filter((model) => model.category === 'player').length,
    mobModels: models.filter((model) => model.category === 'mob').length,
    modelsWithPrimitives,
    emptyModels: models
      .filter((model) => model.summary.primitiveCount === 0)
      .map((model) => model.assetId),
    nifEntries: parsedNifs.length,
    lodCount: models.reduce((sum, model) => sum + model.summary.lodCount, 0),
    primitives: models.reduce((sum, model) => sum + model.summary.primitiveCount, 0),
    convertedVertices: models.reduce((sum, model) => sum + model.summary.vertexCount, 0),
    convertedTriangles: models.reduce((sum, model) => sum + model.summary.triangleCount, 0),
    sourceShapes: allSourceShapes,
    sourceVertices: allRawVertices,
    sourceTriangles: allRawTriangles,
    pngEntries: textures.length - derivedTextureCount,
    derivedPngFromDds: derivedTextureCount,
    ddsEntries: ddsAssets.length,
    textureFiles: textures.length,
    missingBaseTextures,
    droppedVertices: models.reduce((sum, model) => sum + model.conversion.droppedVertices, 0),
    droppedTriangles: models.reduce((sum, model) => sum + model.conversion.droppedTriangles, 0),
  };

  const metadata = {
    schema: 1,
    source: 'client-grs-character-resources',
    format: {
      nifVersion: NIF_SUPPORTED_VERSION,
      nifMagic: [...NIF_SUPPORTED_MAGIC],
      nifObservedBlockTypes: [...NIF_OBSERVED_BLOCK_TYPES],
      meshPackageSchema: CHARACTER_MESH_PACKAGE_SCHEMA,
      meshPackageFormat: CHARACTER_MESH_PACKAGE_FORMAT,
      coordinateSystem: CHARACTER_MESH_COORDINATE_SYSTEM,
      browserContract: 'public/character-mesh-format.js',
    },
    evidence: {
      sourceClientPath: path.relative(projectRoot, clientDir).replaceAll('\\', '/'),
      nifLayout: {
        blockHeader: 'uint32 typeLength + latin1 typeName',
        references: 'int32, -1 null',
        matchGroups:
          '保留全部源组；p0001/p0007/p0019 等源文件存在索引越过 vertexCount 的记录，按证据记录而不修改',
        boundingSphere:
          'm1001 等怪物 LOD1 保留 NaN 哨兵；转换器以实际顶点计算包围盒',
        footer: 'uint32 rootCount + int32 roots[]，按文件尾部结构定位',
        embeddedPixels:
          'm1099 含 11 个 NiPixelData 与 NiFlipController；原始 NIF 完整归档，静态包使用外部 base 纹理',
      },
      ddsFallback: {
        purpose: '为 mob_png.grs 缺失但 mob_dds.grs 存在的 base 纹理生成 PNG',
        fourCC: 'DXT5',
        textures: textures
          .filter((texture) => texture.derivedFromDds)
          .map((texture) => ({
            id: texture.id,
            sourceDds: texture.entryName,
            png: texture.path,
          })),
      },
      faceReplacement: {
        source: CHARACTER_FACE_RUNTIME_SOURCE,
        formula: CHARACTER_FACE_MAPPING_FORMULA,
        materialShapeName: CHARACTER_FACE_MATERIAL_SHAPE_NAME,
        resourcePackages: [
          'Resource/textures_png.grs',
          'Resource/textures_dds.grs',
        ],
        runtimePolicy:
          '仅替换模型 Head primitive 的 base 贴图；Ears、身体与头发继续使用模型自身 atlas，源柱面 UV 不修改。',
        ddsFallbackTextures: faceAssets.metadata.summary.ddsFallbackTextures,
      },
      staticPoseBoundary:
        '模型为绑定姿态；NiSkinInstance/NiSkinData/NiSkinPartition 与 KF 动画仅归档/记录，未烘焙骨骼动画',
      playerAdventurerPreset: {
        outfitId: 'adventurer',
        requestedGroups: [...PLAYER_ADVENTURER_GROUPS],
        selectionPolicy:
          '默认只显示模型实际存在的白名单组；隐藏其余互斥部件，全部 primitive 保留在 LOD 中',
        modelsMissingRequestedGroups: playerPresetEvidence.filter(
          (entry) => entry.missingRequestedGroups.length > 0,
        ),
        modelsWithExtraGroups: playerPresetEvidence.filter(
          (entry) => entry.extraGroups.length > 0,
        ),
      },
    },
    summary,
    packages,
    animations: {
      imported: false,
      format: 'Gayax legacy KF packages (pXXXX.grs)',
      note: 'KF 动画包尚未导入；当前模型包为静态绑定姿态。',
    },
    characters,
    models,
    faces: faceAssets.metadata,
    textures: textures.map((texture) => ({
      ...texturePayload(texture),
      sourcePath: texture.sourcePath,
      sourceOffset: inputs.find(
        (input) => (
          input.entryName === texture.entryName
          && input.output === texture.sourcePath
        ),
      )?.offset ?? null,
      sourceStoredSize: inputs.find(
        (input) => (
          input.entryName === texture.entryName
          && input.output === texture.sourcePath
        ),
      )?.storedSize ?? null,
    })),
    dds: ddsAssets.map((asset) => ({
      ...asset,
      sourceOffset: inputs.find(
        (input) => input.entryName === asset.entryName && input.output === asset.path,
      )?.offset ?? null,
      sourceStoredSize: inputs.find(
        (input) => input.entryName === asset.entryName && input.output === asset.path,
      )?.storedSize ?? null,
    })),
    limitations: [
      '静态网格已统一转换到 Y-up：源 NIF (x,y,z) -> WebGL (x,z,-y)。',
      'UV 保持源数据不翻转；材质参数、alpha test 与双面标记已输出。',
      '蒙皮权重、骨骼层级动画与 KF 动画尚未应用到浏览器模型。',
      'm1100 源 NIF 无纹理/材质网格，已保留空模型包。',
      'm1099 内嵌 NiPixelData 与多纹理帧仅保留原始 NIF；静态包使用外部 base 纹理。',
    ],
  };
  const metadataBuffer = writeJson(metadataPath, metadata);
  const manifest = {
    output: relativeProjectPath(metadataPath),
    outputBytes: metadataBuffer.length,
    outputSha256: sha256(metadataBuffer),
    browserContract: 'public/character-mesh-format.js',
    counts: {
      packages: 7,
      inputs: inputs.length,
      models: models.length,
      characters: characters.length,
      nifEntries: parsedNifs.length,
      pngEntries: summary.pngEntries,
      derivedPngFromDds: derivedTextureCount,
      ddsEntries: ddsAssets.length,
      textures: textures.length,
    },
    sources: PACKAGE_SPECS.map((spec) => ({
      kind: spec.kind,
      key: spec.key,
      path: spec.relativePath,
      bytes: packageBuffers[spec.key].buffer.length,
      sha256: sha256(packageBuffers[spec.key].buffer),
      entryCount: packageBuffers[spec.key].index.entries.length,
    })),
    derived: textures
      .filter((texture) => texture.derivedFromDds)
      .map((texture) => ({
        kind: 'dds-to-png',
        source: texture.entryName,
        output: texture.path,
        bytes: texture.bytes,
        sha256: texture.sha256,
        width: texture.width,
        height: texture.height,
      })),
    models: modelOutputs,
    faces: faceAssets.manifest,
    inputs: inputs.sort((left, right) => (
      left.package.localeCompare(right.package)
      || left.entryName.toLowerCase().localeCompare(right.entryName.toLowerCase())
    )),
  };
  writeJson(manifestPath, manifest);
  return { metadata, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { metadata, manifest } = importCharacterAssets(parseArgs(process.argv.slice(2)));
  const { summary } = metadata;
  console.log(
    `已导入 ${summary.nifEntries} 个 NIF（${summary.characters} 个角色/怪物，`
      + `${summary.models} 个模型包），${summary.pngEntries} 个原始 PNG + `
      + `${summary.derivedPngFromDds} 个 DDS 派生 PNG，${summary.ddsEntries} 个 DDS`,
  );
  console.log(
    `可渲染模型 ${summary.modelsWithPrimitives}/${summary.models}，`
      + `${summary.primitives} 个 primitive，${summary.convertedVertices} 顶点，`
      + `${summary.convertedTriangles} 三角形`,
  );
  if (summary.missingBaseTextures.length > 0) {
    console.log(`仍缺失 ${summary.missingBaseTextures.length} 个基础纹理引用`);
  }
  console.log(
    `已导入 ${metadata.faces.summary.textures} 张专用脸部贴图`
      + `（${metadata.faces.summary.models} 个模型映射，`
      + `${metadata.faces.summary.derivedFromDds} 张 DDS 回退）`,
  );
  console.log(
    `清单已写入 ${manifest.output}（${manifest.outputBytes} 字节，${manifest.outputSha256}）`,
  );
}
