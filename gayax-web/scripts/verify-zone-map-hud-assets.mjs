#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32 } from 'node:zlib';

import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIRECTORY = path.dirname(SCRIPT_PATH);
export const DEFAULT_WEB_ROOT = path.resolve(SCRIPT_DIRECTORY, '..');
const REPOSITORY_ROOT = path.resolve(DEFAULT_WEB_ROOT, '..');
const SOURCE_ARCHIVE_PATH = path.join(
  REPOSITORY_ROOT,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Lang',
  '936',
  'uidata.grs',
);

export const SOURCE_ARCHIVE_IDENTITY = Object.freeze({
  logicalPath:
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs',
  bytes: 15_916_169,
  sha256: 'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
  entryCount: 108,
  root: '/uidata',
  rootHashHex: 'c0df0bdaabe36d2d327788d13db5fbb6',
});

export const MAP_HUD_ASSET_SPECS = Object.freeze([
  Object.freeze({
    fileName: 'map-el.png',
    entryName: '/map-el.png',
    archiveOffset: 2_495_706,
    storedSize: 1_911_401,
    decodedSize: 1_911_394,
    sha256: 'ba960adada6a0042f78da7413936ea32e357e879edb0fe7d941de45990a10e33',
    width: 1251,
    height: 751,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
  }),
  Object.freeze({
    fileName: 'map-ep.png',
    entryName: '/map-ep.png',
    archiveOffset: 4_407_100,
    storedSize: 756_542,
    decodedSize: 756_533,
    sha256: '11188471c8cc90015e953445aaed2ca3a91c07ebdd256e344368d36b771fecf9',
    width: 750,
    height: 750,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
  }),
  Object.freeze({
    fileName: 'map-es.png',
    entryName: '/map-es.png',
    archiveOffset: 5_163_633,
    storedSize: 2_129_792,
    decodedSize: 2_129_803,
    sha256: 'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
    width: 1250,
    height: 850,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
  }),
  Object.freeze({
    fileName: 'map-fr.png',
    entryName: '/map-fr.png',
    archiveOffset: 7_293_436,
    storedSize: 3_833_740,
    decodedSize: 3_833_735,
    sha256: 'de8a2154ac017862a652592d6b349b08918cc345f8cecb74696f6be99c55a215',
    width: 1500,
    height: 1350,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
  }),
  Object.freeze({
    fileName: 'map-ge.png',
    entryName: '/map-ge.png',
    archiveOffset: 11_127_171,
    storedSize: 1_640_201,
    decodedSize: 1_640_194,
    sha256: '6af85f4a985e33e5fa4837a93ed3ba8926858645ee22624c52b9250b2ba8818c',
    width: 750,
    height: 1126,
    bitDepth: 8,
    colorType: 6,
    interlace: 0,
  }),
]);

const REQUIRED_FILE_NAMES = Object.freeze(
  MAP_HUD_ASSET_SPECS.map((spec) => spec.fileName),
);
const REQUIRED_FILE_NAME_SET = new Set(REQUIRED_FILE_NAMES);
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export class ZoneMapHudAssetError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'ZoneMapHudAssetError';
    this.code = code;
    this.details = details;
  }
}

function fail(code, message, details = {}) {
  throw new ZoneMapHudAssetError(code, message, details);
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function requireRegularFile(filePath, label) {
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      fail(
        'MAP_HUD_ASSET_MISSING',
        `${label} 缺失：${filePath}`,
        { label, filePath },
      );
    }
    fail(
      'MAP_HUD_ASSET_UNREADABLE',
      `${label} 无法读取：${error?.message ?? error}`,
      { label, filePath },
    );
  }
  if (!stat.isFile() || stat.isSymbolicLink()) {
    fail(
      'MAP_HUD_ASSET_NOT_REGULAR',
      `${label} 必须是普通文件：${filePath}`,
      { label, filePath },
    );
  }
  return stat;
}

function parsePng(buffer, label) {
  if (buffer.length < PNG_SIGNATURE.length
    || !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    fail(
      'MAP_HUD_PNG_SIGNATURE_INVALID',
      `${label} 缺少 PNG 签名`,
      { label },
    );
  }
  let offset = PNG_SIGNATURE.length;
  let header = null;
  let sawEnd = false;
  const chunkTypes = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const typeStart = offset + 4;
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcStart = dataEnd;
    const crcEnd = crcStart + 4;
    if (crcEnd > buffer.length) {
      fail(
        'MAP_HUD_PNG_TRUNCATED',
        `${label} 的 PNG chunk 越界`,
        { label, offset, length },
      );
    }
    const type = buffer.toString('ascii', typeStart, dataStart);
    const storedCrc = buffer.readUInt32BE(crcStart);
    const computedCrc = crc32(buffer.subarray(typeStart, crcStart)) >>> 0;
    if (storedCrc !== computedCrc) {
      fail(
        'MAP_HUD_PNG_CRC_INVALID',
        `${label} 的 PNG chunk CRC 不匹配`,
        {
          label,
          offset,
          type,
          storedCrc: `0x${storedCrc.toString(16).padStart(8, '0')}`,
          computedCrc: `0x${computedCrc.toString(16).padStart(8, '0')}`,
        },
      );
    }
    chunkTypes.push(type);
    if (type === 'IHDR') {
      if (header || length !== 13) {
        fail(
          'MAP_HUD_PNG_IHDR_INVALID',
          `${label} 的 IHDR 重复或长度错误`,
          { label, length },
        );
      }
      header = {
        width: buffer.readUInt32BE(dataStart),
        height: buffer.readUInt32BE(dataStart + 4),
        bitDepth: buffer[dataStart + 8],
        colorType: buffer[dataStart + 9],
        compressionMethod: buffer[dataStart + 10],
        filterMethod: buffer[dataStart + 11],
        interlace: buffer[dataStart + 12],
      };
    }
    offset = crcEnd;
    if (type === 'IEND') {
      sawEnd = true;
      break;
    }
  }
  if (!header) {
    fail('MAP_HUD_PNG_IHDR_MISSING', `${label} 缺少 IHDR`, { label });
  }
  if (!sawEnd) {
    fail('MAP_HUD_PNG_IEND_MISSING', `${label} 缺少 IEND`, { label });
  }
  if (offset !== buffer.length) {
    fail(
      'MAP_HUD_PNG_TRAILING_BYTES',
      `${label} 在 IEND 后存在尾随字节`,
      { label, offset, bytes: buffer.length },
    );
  }
  return { ...header, chunkTypes };
}

function readSourceArchive() {
  const stat = requireRegularFile(SOURCE_ARCHIVE_PATH, '原版 uidata.grs');
  const buffer = fs.readFileSync(SOURCE_ARCHIVE_PATH);
  const archiveSha256 = sha256(buffer);
  if (
    buffer.length !== SOURCE_ARCHIVE_IDENTITY.bytes
    || archiveSha256 !== SOURCE_ARCHIVE_IDENTITY.sha256
  ) {
    fail(
      'MAP_HUD_SOURCE_ARCHIVE_IDENTITY_MISMATCH',
      '原版 uidata.grs 身份与 E126 冻结基线不一致',
      {
        bytes: buffer.length,
        sha256: archiveSha256,
        expectedBytes: SOURCE_ARCHIVE_IDENTITY.bytes,
        expectedSha256: SOURCE_ARCHIVE_IDENTITY.sha256,
      },
    );
  }
  const index = readGrsIndex(buffer);
  const actualFileNames = index.entries
    .filter((entry) => /^\/map-(?:el|ep|es|fr|ge)\.png$/i.test(entry.name))
    .map((entry) => entry.name.slice(1))
    .sort();
  const expectedFileNames = [...REQUIRED_FILE_NAMES].sort();
  if (
    index.magic !== 'GAYAX GAME RESOURCE STORAGE v0.1'
    || index.version !== 0
    || index.root !== SOURCE_ARCHIVE_IDENTITY.root
    || index.rootHash.toString('hex') !== SOURCE_ARCHIVE_IDENTITY.rootHashHex
    || index.entries.length !== SOURCE_ARCHIVE_IDENTITY.entryCount
    || JSON.stringify(actualFileNames) !== JSON.stringify(expectedFileNames)
  ) {
    fail(
      'MAP_HUD_SOURCE_INDEX_MISMATCH',
      '原版 uidata.grs 索引与五张地图冻结集合不一致',
      {
        entryCount: index.entries.length,
        actualFileNames,
        expectedFileNames,
      },
    );
  }
  return {
    buffer,
    index,
    metadata: {
      logicalPath: SOURCE_ARCHIVE_IDENTITY.logicalPath,
      bytes: stat.size,
      sha256: archiveSha256,
      entryCount: index.entries.length,
      root: index.root,
      rootHashHex: index.rootHash.toString('hex'),
    },
  };
}

function inspectPublicMapSet(publicDirectory) {
  let stat;
  try {
    stat = fs.lstatSync(publicDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      fail(
        'MAP_HUD_PUBLIC_DIRECTORY_MISSING',
        `发布 web root 缺少 public 目录：${publicDirectory}`,
        { publicDirectory },
      );
    }
    fail(
      'MAP_HUD_PUBLIC_DIRECTORY_UNREADABLE',
      `public 目录无法读取：${error?.message ?? error}`,
      { publicDirectory },
    );
  }
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    fail(
      'MAP_HUD_PUBLIC_DIRECTORY_NOT_DIRECTORY',
      `public 必须是普通目录：${publicDirectory}`,
      { publicDirectory },
    );
  }
  const entries = fs.readdirSync(publicDirectory, { withFileTypes: true })
    .filter((entry) => /^map-.*\.png$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const unexpected = entries.filter((name) => !REQUIRED_FILE_NAME_SET.has(name));
  const missing = REQUIRED_FILE_NAMES.filter((name) => !entries.includes(name));
  if (unexpected.length > 0) {
    fail(
      'MAP_HUD_ASSET_UNEXPECTED',
      `public 中存在未由原版 uidata.grs 冻结的 map-*.png：${unexpected.join(', ')}`,
      { unexpected, entries, required: REQUIRED_FILE_NAMES },
    );
  }
  if (missing.length > 0) {
    fail(
      'MAP_HUD_ASSET_MISSING',
      `public 缺少地图资源：${missing.join(', ')}`,
      { missing, entries, required: REQUIRED_FILE_NAMES },
    );
  }
  return entries;
}

export function verifyZoneMapHudAssets({
  webRoot = DEFAULT_WEB_ROOT,
  publicDirectory = null,
} = {}) {
  const resolvedWebRoot = path.resolve(webRoot);
  const resolvedPublicDirectory = path.resolve(
    publicDirectory ?? path.join(resolvedWebRoot, 'public'),
  );
  const source = readSourceArchive();
  const keyStream = createKeyStream();
  const sourceByName = new Map(
    source.index.entries.map((entry) => [entry.name, entry]),
  );
  const publicFileNames = inspectPublicMapSet(resolvedPublicDirectory);
  const assets = [];

  for (const spec of MAP_HUD_ASSET_SPECS) {
    const sourceEntry = sourceByName.get(spec.entryName);
    if (!sourceEntry) {
      fail(
        'MAP_HUD_SOURCE_ENTRY_MISSING',
        `原版 uidata.grs 缺少条目 ${spec.entryName}`,
        { entryName: spec.entryName },
      );
    }
    if (
      sourceEntry.offset !== spec.archiveOffset
      || sourceEntry.storedSize !== spec.storedSize
      || sourceEntry.size !== spec.decodedSize
    ) {
      fail(
        'MAP_HUD_SOURCE_ENTRY_IDENTITY_MISMATCH',
        `原版条目身份漂移：${spec.entryName}`,
        {
          entryName: spec.entryName,
          actual: {
            offset: sourceEntry.offset,
            storedSize: sourceEntry.storedSize,
            size: sourceEntry.size,
          },
          expected: {
            offset: spec.archiveOffset,
            storedSize: spec.storedSize,
            size: spec.decodedSize,
          },
        },
      );
    }
    const decoded = decodeGrsResource(
      source.buffer,
      source.index,
      sourceEntry,
      keyStream,
    );
    const decodedSha256 = sha256(decoded);
    if (
      decoded.length !== spec.decodedSize
      || decodedSha256 !== spec.sha256
    ) {
      fail(
        'MAP_HUD_SOURCE_DECODED_MISMATCH',
        `原版地图解码结果与冻结身份不一致：${spec.fileName}`,
        {
          fileName: spec.fileName,
          bytes: decoded.length,
          sha256: decodedSha256,
          expectedBytes: spec.decodedSize,
          expectedSha256: spec.sha256,
        },
      );
    }
    const png = parsePng(decoded, `原版 ${spec.fileName}`);
    if (
      png.width !== spec.width
      || png.height !== spec.height
      || png.bitDepth !== spec.bitDepth
      || png.colorType !== spec.colorType
      || png.compressionMethod !== 0
      || png.filterMethod !== 0
      || png.interlace !== spec.interlace
    ) {
      fail(
        'MAP_HUD_SOURCE_PNG_SHAPE_MISMATCH',
        `原版地图 PNG 形状不一致：${spec.fileName}`,
        { fileName: spec.fileName, actual: png, spec },
      );
    }
    const publicPath = path.join(resolvedPublicDirectory, spec.fileName);
    requireRegularFile(publicPath, `发布资源 ${spec.fileName}`);
    const published = fs.readFileSync(publicPath);
    const publishedSha256 = sha256(published);
    if (!published.equals(decoded) || publishedSha256 !== spec.sha256) {
      fail(
        'MAP_HUD_ASSET_BYTES_MISMATCH',
        `发布资源与原版 uidata.grs 字节不一致：${spec.fileName}`,
        {
          fileName: spec.fileName,
          bytes: published.length,
          sha256: publishedSha256,
          expectedBytes: decoded.length,
          expectedSha256: decodedSha256,
        },
      );
    }
    assets.push({
      fileName: spec.fileName,
      entryName: spec.entryName,
      archiveOffset: spec.archiveOffset,
      storedSize: spec.storedSize,
      decodedSize: spec.decodedSize,
      sha256: decodedSha256,
      png: {
        width: png.width,
        height: png.height,
        bitDepth: png.bitDepth,
        colorType: png.colorType,
        interlace: png.interlace,
        chunks: png.chunkTypes,
      },
      publishedPath: publicPath,
      matchesOriginalBytes: true,
    });
  }

  return {
    schemaVersion: 1,
    status: 'PASS',
    webRoot: resolvedWebRoot,
    publicDirectory: resolvedPublicDirectory,
    sourceArchive: source.metadata,
    assetCount: assets.length,
    publicMapFileNames: publicFileNames,
    assets,
    checks: {
      sourceArchiveIdentityExact: true,
      sourceIndexExact: true,
      sourceEntriesExact: true,
      publicSetExact: true,
      publicFilesRegular: true,
      publishedBytesMatchOriginal: true,
      pngStructureAndCrcExact: true,
    },
  };
}

export function parseArguments(argv) {
  let webRoot = DEFAULT_WEB_ROOT;
  let help = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      help = true;
      continue;
    }
    if (argument === '--web-root') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        fail(
          'MAP_HUD_ARGUMENT_MISSING',
          '--web-root 需要一个目录参数',
        );
      }
      webRoot = path.resolve(value);
      index += 1;
      continue;
    }
    fail(
      'MAP_HUD_ARGUMENT_UNKNOWN',
      `不支持的参数：${argument}`,
      { argument },
    );
  }
  return { webRoot, help };
}

function printHelp() {
  process.stdout.write([
    'Usage: node scripts/verify-zone-map-hud-assets.mjs [--web-root <dir>]',
    '',
    'Verifies the five classic HUD maps in <web-root>/public against the',
    'canonical uidata.grs bytes, PNG dimensions, and frozen identities.',
    '',
  ].join('\n'));
}

function isDirectInvocation() {
  if (!process.argv[1]) return false;
  const entryHref = pathToFileURL(path.resolve(process.argv[1])).href;
  return entryHref.toLowerCase() === import.meta.url.toLowerCase();
}

if (isDirectInvocation()) {
  try {
    const options = parseArguments(process.argv.slice(2));
    if (options.help) {
      printHelp();
    } else {
      const result = verifyZoneMapHudAssets(options);
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    }
  } catch (error) {
    const failure = {
      schemaVersion: 1,
      status: 'FAIL',
      code: error?.code ?? 'MAP_HUD_VERIFY_FAILED',
      message: error?.message ?? String(error),
      details: error?.details ?? {},
    };
    process.stderr.write(`${JSON.stringify(failure, null, 2)}\n`);
    process.exitCode = 1;
  }
}
