#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

import { clientMapSummary } from '../src/client-map.js';
import { clientDetailWorldLayout } from '../src/client-detail.js';
import { getEnvironmentAssetArchive } from '../src/environment-assets.js';
import { MODERN_ZONE_COMPOSITIONS } from '../src/environment-layout.js';
import {
  getCanonicalVisualComposition499,
  getPlayerSplitZoneId,
  getZoneAuthorityModel,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { WORLDS } from '../src/worlds.js';
import {
  CLIENT_BASE_MAP_ASSET_PATTERN,
  CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  resolveClientBaseMapLayers,
  resolveClientBaseMapRuntimeSelection,
} from '../public/world-renderer.js';
import { resolveZoneMapSource } from '../public/zone-map-ux.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 102,
  evidenceId: 'E140',
  issue: 104,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E140 499/410 authority composition and 407 seam static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const scriptRelativePath =
  'gayax-web/scripts/verify-e140-authority-composition-seam-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e140-499-410-authority-composition-seam-closure';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e140-499-410-authority-composition-seam-closure',
);
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-102-RR-06-RR-07-RR-02-E140-499-410权威组合与407接缝裁定静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'asset-source-matrix.json',
  'authority-composition-matrix.json',
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'seam-decision-matrix.json',
]);

const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  networkUsed: false,
  sshUsed: false,
  browserUsed: false,
  guiUsed: false,
  vmUsed: false,
  serviceStarted: false,
  clientExecuted: false,
  gitWritePerformed: false,
  networkAndRuntimeExecutionExcluded: true,
  note:
    'This verifier reads frozen files, current working-tree source, and deterministic in-process functions only.',
});

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const canonicalJson = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
};
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 6) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return normalizeNumber(Math.round(Number(value) * factor) / factor);
};
const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
const lineCount = (text) => {
  if (!text.length) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
};
const increment = (map, key, amount = 1) => {
  map.set(key, (map.get(key) ?? 0) + amount);
};
const sortedCountObject = (counts) => Object.fromEntries(
  [...counts.entries()].sort(([left], [right]) => Number(left) - Number(right)),
);
const relativeLogicalPath = (absolutePath) => (
  path.relative(repoRoot, absolutePath).replaceAll('\\', '/')
);
const identityForBuffer = (buffer) => ({
  bytes: buffer.length,
  sha256: sha256(buffer),
});
const identityForText = (text) => {
  const buffer = Buffer.from(text, 'utf8');
  return {
    buffer,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
};
const manifestEntry = (relativePath, text) => {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
};

const assertions = [];
const assertionIds = new Set();
function check(assertionId, condition, detail = '') {
  if (assertionIds.has(assertionId)) {
    throw new Error(`duplicate assertion id: ${assertionId}`);
  }
  assertionIds.add(assertionId);
  const passed = Boolean(condition);
  assertions.push({ id: assertionId, pass: passed, detail: String(detail) });
  if (!passed) throw new Error(`${assertionId}: ${detail}`);
}
function assertEqual(assertionId, actual, expected, detail = null) {
  const passed = Object.is(actual, expected);
  check(
    assertionId,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertJsonEqual(assertionId, actual, expected, detail = null) {
  const actualText = canonicalJson(actual);
  const expectedText = canonicalJson(expected);
  check(
    assertionId,
    actualText === expectedText,
    detail ?? `${actualText} == ${expectedText}`,
  );
}
function assertApprox(assertionId, actual, expected, tolerance = 1e-6, detail = null) {
  const passed = (
    Number.isFinite(Number(actual))
    && Number.isFinite(Number(expected))
    && Math.abs(Number(actual) - Number(expected)) <= tolerance
  );
  check(
    assertionId,
    passed,
    detail ?? `${actual} ~= ${expected} (tol ${tolerance})`,
  );
}

const INPUT_SPECS = Object.freeze({
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(clientRoot, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoneDataFrm: {
    role: 'server-zonedata-mysql-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.frm',
    ),
    bytes: 9_409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    role: 'server-zonedata-mysql-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.MYD',
    ),
    bytes: 18_755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  zonesText: {
    role: 'extracted-client-gbk-zones-selector-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'lang',
      '936',
      'zones.txt',
    ),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  lang936Grs: {
    role: 'client-language-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936.grs',
    filePath: path.join(clientRoot, 'Resource', 'Lang', '936.grs'),
    bytes: 54_464,
    sha256: '3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a',
  },
  infoGrs: {
    role: 'client-zone-tob-info-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'info.grs'),
    bytes: 464_083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
  },
  mapPngGrs: {
    role: 'client-map-png-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'map_png.grs'),
    bytes: 51_799_414,
    sha256: 'c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1',
  },
  mapDdsGrs: {
    role: 'client-map-dds-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'map_dds.grs'),
    bytes: 140_533_142,
    sha256: '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2',
  },
  detailInfoDdsGrs: {
    role: 'client-detail-info-grs-package',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailinfo_dds.grs',
    filePath: path.join(
      clientRoot,
      'Resource',
      'Zone',
      'detailinfo_dds.grs',
    ),
    bytes: 64_166,
    sha256: 'b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647',
  },
  detailMapDdsGrs: {
    role: 'client-detail-map-dds-grs-package',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailmap_dds.grs',
    filePath: path.join(
      clientRoot,
      'Resource',
      'Zone',
      'detailmap_dds.grs',
    ),
    bytes: 46_884_014,
    sha256: '204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d',
  },
  zone410Grs: {
    role: 'client-zone-410-chunk-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/410.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', '410.grs'),
    bytes: 7_786_989,
    sha256: '0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523',
  },
  detailGrs: {
    role: 'client-detail-highlight-env-grs-package',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detail.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'detail.grs'),
    bytes: 185_075,
    sha256: '46e242657160949230427b4d218d814ff73bc7ad7f145704ff63904fd256db9e',
  },
  clientMapArchive: {
    role: 'workspace-client-map-archive',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-map.json'),
    bytes: 251_819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  },
  clientDetailArchive: {
    role: 'workspace-client-detail-archive',
    logicalPath: 'gayax-web/imports/gayax-client-detail.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-detail.json'),
    bytes: 7_385_445,
    sha256: 'b2cdc4558f4676a09e653cd6b239ec3ee9ea7dc34ecba4f433b6b20ffbaf3933',
  },
  environmentArchive: {
    role: 'workspace-environment-scene-archive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-environment.json'),
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  contentArchive: {
    role: 'workspace-content-zone-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  base410Dds: {
    role: 'workspace-base-410-dds',
    logicalPath: 'gayax-web/imports/gayax-client/map/base410.dds',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'base410.dds',
    ),
    bytes: 699_192,
    sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
  },
  base410Png: {
    role: 'workspace-base-410-png',
    logicalPath: 'gayax-web/imports/gayax-client/map/base410.png',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'base410.png',
    ),
    bytes: 1_239_069,
    sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  },
});

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/client-map.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/environment-assets.js',
  'gayax-web/src/environment-layout.js',
  'gayax-web/src/client-detail.js',
  'gayax-web/src/worlds.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/public/zone-map-ux.js',
  'gayax-web/scripts/map-seam-qa.mjs',
]);
const sourceTexts = new Map();
const sourceSnapshots = [];
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const absolutePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  sourceTexts.set(relativePath, text);
  sourceSnapshots.push({
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  });
}

function sourceAnchor(assertionId, relativePath, needle) {
  const text = sourceTexts.get(relativePath);
  check(`source.file.${assertionId}`, Boolean(text), relativePath);
  const index = text.indexOf(needle);
  check(
    `source.found.${assertionId}`,
    index >= 0,
    `${relativePath} :: ${needle}`,
  );
  const prefix = text.slice(0, index);
  const line = prefix.split('\n').length;
  const column = index - prefix.lastIndexOf('\n');
  const lineText = text.split('\n')[line - 1].trim();
  return {
    id: assertionId,
    path: relativePath,
    line,
    column,
    charOffset: index,
    lineText,
    fileSha256: sha256(Buffer.from(text, 'utf8')),
  };
}

const inputBuffers = new Map();
const inputArtifacts = [];
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  check(`input.${key}.exists`, fs.existsSync(spec.filePath), spec.logicalPath);
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers.set(key, buffer);
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
  inputArtifacts.push({
    key,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  });
}

function readJsonInput(key) {
  return JSON.parse(inputBuffers.get(key).toString('utf8'));
}

const clientMapArchive = readJsonInput('clientMapArchive');
const clientDetailArchive = readJsonInput('clientDetailArchive');
const contentArchive = readJsonInput('contentArchive');

const clientMapArchiveDocument = Object.freeze({
  schema: clientMapArchive.schema ?? null,
  maps: clientMapArchive.maps?.length ?? 0,
  worlds: clientMapArchive.worldBaseMaps?.length ?? 0,
  tobZones: clientMapArchive.tobZones?.length ?? 0,
});
assertJsonEqual(
  'archive.clientMap.counts',
  clientMapArchiveDocument,
  {
    schema: clientMapArchiveDocument.schema,
    maps: 30,
    worlds: 6,
    tobZones: 39,
  },
);
assertEqual(
  'archive.clientDetail.zoneCount',
  clientDetailArchive.zones?.length ?? 0,
  30,
);
assertEqual(
  'archive.content.zoneDataCount',
  contentArchive.zoneData?.length ?? 0,
  55,
);

const GRS_MAGIC = 'GAYAX GAME RESOURCE STORAGE v0.1';
const GRS_HEADER_BYTES = 0x22;
const GRS_SEED = 0x06fd9418;
const GRS_KEY_SIZE = 0x10000;

function parseGrs(buffer, label) {
  check(`${label}.header.length`, buffer.length >= GRS_HEADER_BYTES, label);
  assertEqual(
    `${label}.magic`,
    buffer.subarray(0, GRS_MAGIC.length).toString('latin1'),
    GRS_MAGIC,
  );
  const version = buffer.readUInt32LE(0x22);
  const dataLength = buffer.readUInt32LE(0x26);
  let cursor = 0x2a;
  const rootLength = buffer.readUInt32LE(cursor);
  cursor += 4;
  check(`${label}.rootLength`, rootLength > 0 && cursor + rootLength <= buffer.length);
  const root = buffer.subarray(cursor, cursor + rootLength).toString('latin1');
  cursor += rootLength;
  const rootHashLength = buffer.readUInt32LE(cursor);
  cursor += 4;
  check(
    `${label}.rootHashLength`,
    rootHashLength > 0 && cursor + rootHashLength <= buffer.length,
  );
  const rootHash = Buffer.from(buffer.subarray(cursor, cursor + rootHashLength));
  cursor += rootHashLength;
  const directoryOffset = cursor;
  const entryCount = buffer.readUInt32LE(cursor);
  cursor += 4;
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    const nameLength = buffer.readUInt32LE(cursor);
    cursor += 4;
    check(
      `${label}.entry.${index}.nameLength`,
      nameLength > 0 && cursor + nameLength <= buffer.length,
    );
    const name = buffer.subarray(cursor, cursor + nameLength).toString('latin1');
    cursor += nameLength;
    const timestamp = buffer.readUInt32LE(cursor);
    const storedSize = buffer.readUInt32LE(cursor + 4);
    cursor += 8;
    const hash = Buffer.from(buffer.subarray(cursor, cursor + 16));
    cursor += 16;
    entries.push({
      name,
      timestamp,
      storedSize,
      size: storedSize ^ nameLength,
      hash,
      offset: 0,
    });
  }
  let dataCursor = cursor;
  for (const entry of entries) {
    entry.offset = dataCursor;
    dataCursor += entry.size;
  }
  assertEqual(
    `${label}.declaredLength`,
    cursor + dataLength,
    buffer.length,
  );
  assertEqual(`${label}.entryBytes`, dataCursor, buffer.length);
  return {
    version,
    dataLength,
    root,
    rootHash,
    directoryOffset,
    dataOffset: cursor,
    entries,
  };
}

function buildGrsKeyStream() {
  const key = Buffer.alloc(GRS_KEY_SIZE);
  let state = GRS_SEED >>> 0;
  for (let index = 0; index < GRS_KEY_SIZE / 4; index += 1) {
    const high = Math.floor(state / 127773);
    const low = state % 127773;
    let next = low * 16807 - high * 2836;
    if (next < 1) next += 0x7fffffff;
    state = next >>> 0;
    key.writeUInt32LE(state, index * 4);
  }
  return key;
}
const grsKeyStream = buildGrsKeyStream();

function xorGrs(bytes) {
  const output = Buffer.allocUnsafe(bytes.length);
  for (let index = 0; index < bytes.length; index += 1) {
    output[index] = bytes[index] ^ grsKeyStream[index % GRS_KEY_SIZE];
  }
  return output;
}

function decodeGrsEntryBytes(packageBuffer, pkg, entry) {
  return xorGrs(packageBuffer.subarray(entry.offset, entry.offset + entry.size));
}

function decodeGrsResourceBytes(packageBuffer, pkg, entry) {
  return xorGrs(decodeGrsEntryBytes(packageBuffer, pkg, entry));
}

function grsEntry(pkg, name) {
  const entry = pkg.entries.find((candidate) => (
    candidate.name.toLowerCase() === name.toLowerCase()
  ));
  check(`grs.entry.${name}`, Boolean(entry), name);
  return entry;
}

const GRS_EXPECTATIONS = Object.freeze({
  lang936Grs: {
    version: 0,
    root: '/lang/936',
    rootHash: 'e55e95c1083baa778ef009838e76cefe',
    entries: 8,
  },
  infoGrs: { root: '/zone/info', entries: 39 },
  mapPngGrs: { root: '/textures/zone/map', entries: 30 },
  mapDdsGrs: { root: '/textures/zone/map', entries: 125 },
  detailInfoDdsGrs: { root: '/zone/detailinfo', entries: 30 },
  detailMapDdsGrs: { root: '/textures/zone/detailmap', entries: 268 },
  zone410Grs: { root: '/zone/410', entries: 497 },
  detailGrs: { root: '/zone/detail', entries: 3 },
});
const grsPackages = new Map();
const grsPackageRows = [];
for (const [key, expectation] of Object.entries(GRS_EXPECTATIONS)) {
  const buffer = inputBuffers.get(key);
  const parsed = parseGrs(buffer, `grs.${key}`);
  grsPackages.set(key, { buffer, parsed });
  if (expectation.version !== undefined) {
    assertEqual(`grs.${key}.version`, parsed.version, expectation.version);
  }
  assertEqual(`grs.${key}.root`, parsed.root, expectation.root);
  assertEqual(`grs.${key}.entryCount`, parsed.entries.length, expectation.entries);
  if (expectation.rootHash) {
    assertEqual(
      `grs.${key}.rootHash`,
      parsed.rootHash.toString('hex'),
      expectation.rootHash,
    );
  }
  grsPackageRows.push({
    key,
    inputPath: INPUT_SPECS[key].logicalPath,
    version: parsed.version,
    root: parsed.root,
    rootHash: parsed.rootHash.toString('hex'),
    entryCount: parsed.entries.length,
    dataLength: parsed.dataLength,
    directoryOffset: parsed.directoryOffset,
    dataOffset: parsed.dataOffset,
  });
}

function readUnsignedWidth(buffer, offset, width) {
  if (width === 1) return buffer.readUInt8(offset);
  if (width === 2) return buffer.readUInt16LE(offset);
  if (width === 4) return buffer.readUInt32LE(offset);
  let value = 0;
  for (let index = 0; index < width; index += 1) {
    value += buffer[offset + index] * 2 ** (8 * index);
  }
  return value;
}

function readSignedWidth(buffer, offset, width) {
  if (width === 1) return buffer.readInt8(offset);
  if (width === 2) return buffer.readInt16LE(offset);
  if (width === 4) return buffer.readInt32LE(offset);
  const unsigned = readUnsignedWidth(buffer, offset, width);
  const limit = 2 ** (width * 8 - 1);
  return unsigned >= limit ? unsigned - limit * 2 : unsigned;
}

function parseLegacyFrmIndependent(buffer, mydBuffer, label = 'zoneData') {
  assertEqual(`${label}.frmHeader`, buffer[0], 0xfe);
  assertEqual(`${label}.frmHeader2`, buffer[1], 0x01);
  const frmVersion = buffer[2];
  const ioSize = buffer.readUInt16LE(6);
  const temporaryKeyLength = buffer.readUInt16LE(14);
  const recordLength = buffer.readUInt16LE(16);
  const keyInfoLength = buffer.readUInt16LE(28);
  const mysqlVersionId = buffer.readUInt32LE(51);
  const recordOffset = ioSize + temporaryKeyLength + recordLength;
  const formInfoOffset = (
    Math.floor((recordOffset + keyInfoLength) / ioSize) + 1
  ) * ioSize;
  const columnCount = buffer.readUInt16LE(formInfoOffset + 258);
  const fieldsPerScreen = buffer[formInfoOffset + 291];
  let cursor = formInfoOffset + 291 + 1 + 46;
  const names = [];
  for (let index = 0; index < columnCount; index += 1) {
    if (index > 0 && index % fieldsPerScreen === 0) {
      cursor += 8;
      while (buffer[cursor] === 0x20) cursor += 1;
      cursor += 3;
    }
    const nameLength = buffer[cursor];
    cursor += 1;
    check(`${label}.column.${index}.nameLength`, nameLength >= 2);
    names.push(buffer.toString('latin1', cursor, cursor + nameLength - 1));
    cursor += nameLength - 1;
    if (index < columnCount - 1) cursor += 3;
  }
  cursor += 1;
  const columns = [];
  for (const name of names) {
    const meta = buffer.subarray(cursor, cursor + 17);
    cursor += 17;
    const typeCode = meta[13];
    const type = new Map([
      [1, 'tinyint'],
      [2, 'smallint'],
      [3, 'int'],
      [4, 'float'],
      [5, 'double'],
      [8, 'bigint'],
      [9, 'mediumint'],
      [247, 'enum'],
      [248, 'set'],
      [253, 'varchar'],
      [254, 'char'],
    ]).get(typeCode);
    check(`${label}.column.${name}.type`, Boolean(type), `type=${typeCode}`);
    columns.push({
      name,
      type,
      typeCode,
      recordPosition: meta[5] + (meta[6] << 8) + ((meta[4] & 0x7f) << 16),
    });
  }
  columns.forEach((column, index) => {
    const nextPosition = index + 1 < columns.length
      ? columns[index + 1].recordPosition
      : recordLength + 1;
    column.dataOffset = column.recordPosition - 1;
    column.width = nextPosition - column.recordPosition;
    check(`${label}.column.${column.name}.width`, column.width > 0);
  });
  assertEqual(
    `${label}.mydMultiple`,
    mydBuffer.length % recordLength,
    0,
  );
  const physicalRowCount = mydBuffer.length / recordLength;
  const rows = [];
  for (let rowIndex = 0; rowIndex < physicalRowCount; rowIndex += 1) {
    const record = mydBuffer.subarray(
      rowIndex * recordLength,
      (rowIndex + 1) * recordLength,
    );
    if (record[0] !== 0xff) continue;
    const row = { physicalIndex: rowIndex };
    for (const column of columns) {
      const offset = column.dataOffset;
      let value;
      if (['tinyint', 'smallint', 'mediumint', 'int', 'bigint'].includes(column.type)) {
        value = readSignedWidth(record, offset, column.width);
      } else if (column.type === 'float') {
        value = record.readFloatLE(offset);
      } else if (column.type === 'double') {
        value = record.readDoubleLE(offset);
      } else if (column.type === 'enum') {
        value = record[offset];
      } else if (column.type === 'set') {
        value = readUnsignedWidth(record, offset, column.width);
      } else {
        const field = record.subarray(offset, offset + column.width);
        const terminator = field.indexOf(0);
        const content = terminator >= 0 ? field.subarray(0, terminator) : field;
        value = new TextDecoder('euc-kr').decode(content).trimEnd();
      }
      row[column.name] = value;
    }
    rows.push(row);
  }
  return {
    frmVersion,
    mysqlVersionId,
    recordLength,
    physicalRowCount,
    activeRowCount: rows.length,
    columns,
    rows,
  };
}

const zoneData = parseLegacyFrmIndependent(
  inputBuffers.get('zoneDataFrm'),
  inputBuffers.get('zoneDataMyd'),
);
assertEqual('frm.version', zoneData.frmVersion, 9);
assertEqual('frm.mysqlVersion', zoneData.mysqlVersionId, 50015);
assertEqual('frm.recordLength', zoneData.recordLength, 341);
assertEqual('frm.physicalRows', zoneData.physicalRowCount, 55);
assertEqual('frm.activeRows', zoneData.activeRowCount, 55);
assertEqual('frm.columnCount', zoneData.columns.length, 23);
const zoneDataById = new Map(zoneData.rows.map((row) => [row.ZoneID, row]));
for (const zoneId of [407, 410, 420, 499]) {
  check(`frm.zone.${zoneId}.exists`, zoneDataById.has(zoneId), String(zoneId));
}
function boundsOf(row) {
  return {
    minX: row.x_min,
    minY: row.y_min,
    maxX: row.x_max,
    maxY: row.y_max,
    width: row.x_max - row.x_min,
    height: row.y_max - row.y_min,
  };
}
function localRectOf(row, parentRow) {
  return {
    x: row.x_min - parentRow.x_min,
    y: row.y_min - parentRow.y_min,
    width: row.x_max - row.x_min,
    height: row.y_max - row.y_min,
  };
}
const zoneDataKeyRows = Object.fromEntries(
  [407, 410, 420, 499].map((zoneId) => {
    const row = zoneDataById.get(zoneId);
    return [zoneId, {
      ZoneID: row.ZoneID,
      Type: row.Type,
      bounds: boundsOf(row),
      localRect: zoneId === 499 ? null : localRectOf(row, zoneDataById.get(499)),
    }];
  }),
);
assertJsonEqual('frm.zone499.bounds', zoneDataKeyRows[499].bounds, {
  minX: 0,
  minY: 13000,
  maxX: 25000,
  maxY: 35000,
  width: 25000,
  height: 22000,
});
assertEqual('frm.zone499.type', zoneDataKeyRows[499].Type, 0);
assertJsonEqual('frm.zone410.bounds', zoneDataKeyRows[410].bounds, {
  minX: 10000,
  minY: 25000,
  maxX: 15000,
  maxY: 30000,
  width: 5000,
  height: 5000,
});
assertEqual('frm.zone410.type', zoneDataKeyRows[410].Type, 0);
assertJsonEqual('frm.zone420.bounds', zoneDataKeyRows[420].bounds, {
  minX: 10000,
  minY: 25000,
  maxX: 15000,
  maxY: 30000,
  width: 5000,
  height: 5000,
});
assertEqual('frm.zone420.type', zoneDataKeyRows[420].Type, 5);
assertJsonEqual('frm.zone407.localRect', zoneDataKeyRows[407].localRect, {
  x: 15000,
  y: 9500,
  width: 5000,
  height: 5000,
});
assertJsonEqual('frm.zone410.localRect', zoneDataKeyRows[410].localRect, {
  x: 10000,
  y: 12000,
  width: 5000,
  height: 5000,
});

function parseSelectorZones(bytes) {
  const text = new TextDecoder('gbk').decode(bytes).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let cursor = 0;
  while (cursor < lines.length) {
    if (!lines[cursor].trim()) {
      cursor += 1;
      continue;
    }
    assertEqual(
      `selector.header.${cursor}`,
      /^#\d+$/.test(lines[cursor]),
      true,
    );
    const id = Number(lines[cursor].slice(1));
    const name = (lines[cursor + 1] ?? '').trim();
    const flagLine = (lines[cursor + 2] ?? '').trim();
    const typeLine = (lines[cursor + 3] ?? '').trim();
    const [xMin, yMin] = (lines[cursor + 4] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const [width, height] = (lines[cursor + 5] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    const typeBits = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
    check(
      `selector.row.${records.length}`,
      Number.isInteger(id)
        && [xMin, yMin, width, height].every(Number.isInteger)
        && typeBits.has(type),
      lines[cursor],
    );
    const runtimeFlags =
      (flagLine[0] === '1' ? 1 : 0)
      | typeBits.get(type)
      | (flagLine[2] === '1' ? 8 : 0);
    records.push({
      order: records.length,
      id,
      name,
      flagLine,
      typeLine,
      type,
      runtimeFlags,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      selectorEligible: (runtimeFlags & 2) !== 0,
    });
    cursor += 6;
  }
  return records;
}

function resolveRawSelector(records, chunkX, chunkY) {
  for (const record of records) {
    if (!record.selectorEligible) continue;
    if (
      chunkX >= record.xMin
      && chunkX < record.xMaxExclusive
      && chunkY >= record.yMin
      && chunkY < record.yMaxExclusive
    ) {
      return record.id;
    }
  }
  return 0;
}

const langPackage = grsPackages.get('lang936Grs');
const zonesEntry = grsEntry(langPackage.parsed, '/zones.txt');
const decodedZonesBytes = decodeGrsEntryBytes(
  langPackage.buffer,
  langPackage.parsed,
  zonesEntry,
);
assertEqual('selector.zonesGrs.bytes', decodedZonesBytes.length, 2_090);
assertEqual(
  'selector.zonesGrs.sha256',
  sha256(decodedZonesBytes),
  INPUT_SPECS.zonesText.sha256,
);
assertEqual(
  'selector.zonesGrs.matchesExtracted',
  decodedZonesBytes.equals(inputBuffers.get('zonesText')),
  true,
);
const selectorRecords = parseSelectorZones(decodedZonesBytes);
const selectorById = new Map(selectorRecords.map((record) => [record.id, record]));
assertEqual('selector.records.count', selectorRecords.length, 49);
assertEqual('selector.records.uniqueIds', selectorById.size, 49);
assertEqual(
  'selector.records.bit1Pass',
  selectorRecords.filter((record) => (record.runtimeFlags & 2) !== 0).length,
  36,
);
assertEqual(
  'selector.records.bit2Pass',
  selectorRecords.filter((record) => (record.runtimeFlags & 4) !== 0).length,
  46,
);
const selectorKeyIds = [400, 407, 410, 420, 499];
const selectorKeyRows = Object.fromEntries(
  selectorKeyIds.map((zoneId) => {
    const record = selectorById.get(zoneId);
    return [zoneId, {
      order: record.order,
      runtimeFlags: record.runtimeFlags,
      rect: {
        xMin: record.xMin,
        yMin: record.yMin,
        width: record.width,
        height: record.height,
      },
      selectorEligible: record.selectorEligible,
    }];
  }),
);
assertJsonEqual('selector.zone499.rect', selectorKeyRows[499].rect, {
  xMin: 1020,
  yMin: 1040,
  width: 10,
  height: 10,
});
assertJsonEqual('selector.zone400.rect', selectorKeyRows[400].rect, {
  xMin: 1020,
  yMin: 1040,
  width: 10,
  height: 10,
});
assertEqual('selector.zone410.order', selectorKeyRows[410].order, 40);
assertJsonEqual('selector.zone410.rect', selectorKeyRows[410].rect, {
  xMin: 1020,
  yMin: 1050,
  width: 10,
  height: 10,
});
assertEqual('selector.zone410.runtimeFlags', selectorKeyRows[410].runtimeFlags, 14);
assertEqual('selector.zone410.wins', selectorKeyRows[410].runtimeFlags & 2 ? 100 : 0, 100);
assertEqual('selector.zone407.order', selectorKeyRows[407].order, 37);
assertJsonEqual('selector.zone407.rect', selectorKeyRows[407].rect, {
  xMin: 1030,
  yMin: 1045,
  width: 10,
  height: 10,
});
assertEqual('selector.zone420.order', selectorKeyRows[420].order, 41);
assertJsonEqual('selector.zone420.rect', selectorKeyRows[420].rect, {
  xMin: 1000,
  yMin: 1000,
  width: 0,
  height: 0,
});
assertEqual('selector.zone420.runtimeFlags', selectorKeyRows[420].runtimeFlags, 5);
assertEqual('selector.zone420.eligible', selectorKeyRows[420].selectorEligible, false);

let selector499SelfRectWins = 0;
let selector400ShadowWins = 0;
for (let y = 1040; y < 1050; y += 1) {
  for (let x = 1020; x < 1030; x += 1) {
    const resolved = resolveRawSelector(selectorRecords, x, y);
    if (resolved === 499) selector499SelfRectWins += 1;
    if (resolved === 400) selector400ShadowWins += 1;
  }
}
assertEqual('selector.zone499.shadowedWins', selector499SelfRectWins, 0);
assertEqual('selector.zone400.shadowWins', selector400ShadowWins, 100);

const world499Row = zoneDataById.get(499);
const world499Bounds = boundsOf(world499Row);
const fullTableCounts = new Map();
const fullTableRows = [];
let currentSplitMapped = 0;
for (let chunkY = 1026; chunkY < 1070; chunkY += 1) {
  for (let chunkX = 1000; chunkX < 1050; chunkX += 1) {
    const rawResolved = resolveRawSelector(selectorRecords, chunkX, chunkY);
    const fullResolved = rawResolved === 0 ? 499 : rawResolved;
    increment(fullTableCounts, fullResolved);
    const centerX = (chunkX - 1000) * 500 + 250;
    const centerY = (chunkY - 1000) * 500 + 250;
    const webResolved = resolveServerSplitZoneId('499', centerX, centerY);
    if (webResolved !== 499) currentSplitMapped += 1;
    fullTableRows.push({
      chunkX,
      chunkY,
      rawSelectorZoneId: rawResolved,
      fullTableResolvedZoneId: fullResolved,
      webActiveOnlyResolvedZoneId: webResolved,
    });
  }
}
assertEqual('split.fullTable.scanCells', fullTableRows.length, 2_200);
assertJsonEqual('split.fullTable.counts', sortedCountObject(fullTableCounts), {
  400: 100,
  401: 100,
  402: 100,
  403: 100,
  404: 100,
  405: 100,
  406: 100,
  407: 100,
  408: 100,
  409: 100,
  410: 100,
  499: 1_100,
});
assertEqual('split.fullTable.zone420Wins', fullTableCounts.get(420) ?? 0, 0);
assertEqual('split.fullTable.zone499Wins', fullTableCounts.get(499), 1_100);
const webActiveOnlyCounts = new Map();
for (const row of fullTableRows) {
  increment(webActiveOnlyCounts, row.webActiveOnlyResolvedZoneId);
}
assertJsonEqual('split.webActiveOnly.counts', sortedCountObject(webActiveOnlyCounts), {
  410: 100,
  499: 2_100,
});
assertEqual('split.webActiveOnly.non499Count', currentSplitMapped, 100);
const splitDifferenceRows = fullTableRows.filter((row) => (
  row.fullTableResolvedZoneId !== row.webActiveOnlyResolvedZoneId
));
const splitDifferenceZoneIds = [...new Set(
  splitDifferenceRows.map((row) => row.fullTableResolvedZoneId),
)].sort((left, right) => left - right);
assertJsonEqual(
  'split.policyDifference.onlySubzones',
  splitDifferenceZoneIds,
  [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
);
const splitDifferenceCount = splitDifferenceRows.length;
assertEqual('split.policyDifference.cellCount', splitDifferenceCount, 1_000);
assertEqual('split.server.default499', resolveServerSplitZoneId('499'), 499);
assertEqual('split.server.center499', resolveServerSplitZoneId('499', 10250, 26250), 410);
assertEqual('split.player.center499', getPlayerSplitZoneId('499', 10250, 26250), 410);
assertEqual('split.server.410MinInclusive', resolveServerSplitZoneId('499', 10000, 25000), 410);
assertEqual('split.server.410MaxInclusive', resolveServerSplitZoneId('499', 15000, 30000), 410);
assertEqual('split.server.outside', resolveServerSplitZoneId('499', 1000, 20000), 499);

const PE_NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0],
  [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2],
  [1, -2], [-1, -2], [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3],
  [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
]);

function parsePe32(buffer) {
  assertEqual('pe.mz', buffer.subarray(0, 2).toString('ascii'), 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual('pe.offset', peOffset, 0x148);
  assertEqual('pe.signature', buffer.subarray(peOffset, peOffset + 4).toString('ascii'), 'PE\0\0');
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const imageBase = buffer.readUInt32LE(peOffset + 24 + 28);
  const sectionTable = peOffset + 24 + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const base = sectionTable + index * 40;
    const rawName = buffer.subarray(base, base + 8).toString('ascii');
    sections.push({
      name: rawName.replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(base + 8),
      virtualAddress: buffer.readUInt32LE(base + 12),
      rawSize: buffer.readUInt32LE(base + 16),
      rawPointer: buffer.readUInt32LE(base + 20),
    });
  }
  function locateRawOffset(rawOffset, size, label) {
    check(
      `pe.${label}.bounds`,
      rawOffset >= 0 && rawOffset + size <= buffer.length,
      `${hex(rawOffset)}+${size}`,
    );
    const section = sections.find((candidate) => (
      rawOffset >= candidate.rawPointer
      && rawOffset < candidate.rawPointer + candidate.rawSize
    ));
    check(`pe.${label}.section`, Boolean(section), hex(rawOffset));
    const rva = rawOffset - section.rawPointer + section.virtualAddress;
    return {
      rawOffset,
      virtualAddress: imageBase + rva,
      imageBase,
      section: section.name,
      rva,
    };
  }
  function locateVirtualAddress(virtualAddress, size, label) {
    const rva = virtualAddress - imageBase;
    const section = sections.find((candidate) => (
      rva >= candidate.virtualAddress
      && rva < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize)
    ));
    check(`pe.${label}.mappedSection`, Boolean(section), hex(virtualAddress));
    const rawOffset = section.rawPointer + rva - section.virtualAddress;
    return {
      rawOffset,
      virtualAddress,
      imageBase,
      section: section.name,
      rva,
      bytes: buffer.subarray(rawOffset, rawOffset + size),
    };
  }
  function findAllAscii(text) {
    const needle = Buffer.from(text, 'ascii');
    const offsets = [];
    let from = 0;
    for (;;) {
      const index = buffer.indexOf(needle, from);
      if (index < 0) break;
      offsets.push(index);
      from = index + 1;
    }
    return offsets;
  }
  return {
    peOffset,
    sectionCount,
    optionalHeaderSize,
    imageBase,
    sections,
    locateRawOffset,
    locateVirtualAddress,
    findAllAscii,
  };
}

const pe32 = parsePe32(inputBuffers.get('clientBinary'));
assertEqual('pe.sectionCount', pe32.sectionCount, 5);
assertEqual('pe.imageBase', pe32.imageBase, 0x0040_0000);
assertEqual(
  'pe.rdata.va',
  pe32.sections.find((section) => section.name === '.rdata').virtualAddress,
  0x26e000,
);
assertEqual(
  'pe.rdata.raw',
  pe32.sections.find((section) => section.name === '.rdata').rawPointer,
  0x26e000,
);
const peNeighborMapping = pe32.locateVirtualAddress(
  0x0080_8198,
  296,
  'neighborTable',
);
assertEqual('pe.neighborTable.rawOffset', peNeighborMapping.rawOffset, 0x408198);
assertEqual(
  'pe.neighborTable.sha256',
  sha256(peNeighborMapping.bytes),
  'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
);
const peNeighborOffsets = Array.from({ length: 37 }, (_, index) => [
  peNeighborMapping.bytes.readInt32LE(index * 8),
  peNeighborMapping.bytes.readInt32LE(index * 8 + 4),
]);
assertJsonEqual('pe.neighborTable.offsets', peNeighborOffsets, PE_NEIGHBOR_OFFSETS);
const PE_STRING_SPECS = Object.freeze({
  diskMapPng: { text: 'Data/zone/map/base%03d.png', rawOffset: 0x408c8c },
  archiveMapPng: { text: '/textures/zone/map/base%03d.png', rawOffset: 0x408ca8 },
  diskMapDds: { text: 'Data/zone/map/base%03d.dds', rawOffset: 0x408cc8 },
  archiveMapDds: { text: '/textures/zone/map/base%03d.dds', rawOffset: 0x408ce4 },
  zonesText: { text: '/lang/%03d/zones.txt', rawOffset: 0x408f68 },
  mapPngPackage: { text: 'map_png.grs', rawOffset: 0x3fd9f4 },
  mapDdsPackagePrimary: { text: 'map_dds.grs', rawOffset: 0x3fda10 },
  mapDdsPackageSecondary: { text: 'map_dds.grs', rawOffset: 0x3fda56 },
});
const peStringRows = [];
for (const [key, spec] of Object.entries(PE_STRING_SPECS)) {
  const allOffsets = pe32.findAllAscii(spec.text);
  check(
    `pe.string.${key}.offsetPresent`,
    allOffsets.includes(spec.rawOffset),
    `${spec.text} @ ${hex(spec.rawOffset)}`,
  );
  const mapping = pe32.locateRawOffset(
    spec.rawOffset,
    Buffer.byteLength(spec.text),
    `string.${key}`,
  );
  peStringRows.push({
    key,
    text: spec.text,
    rawOffset: hex(spec.rawOffset),
    virtualAddress: hex(mapping.virtualAddress),
    section: mapping.section,
    occurrences: allOffsets,
  });
}

function parsePngHeaderOnly(buffer, label) {
  assertEqual(
    `${label}.signature`,
    buffer.subarray(0, 8).toString('hex'),
    '89504e470d0a1a0a',
  );
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bitDepth: buffer[24],
    colorType: buffer[25],
    compression: buffer[26],
    filter: buffer[27],
    interlace: buffer[28],
  };
}

function parseDdsHeaderOnly(buffer, label) {
  assertEqual(`${label}.signature`, buffer.toString('ascii', 0, 4), 'DDS ');
  const headerSize = buffer.readUInt32LE(4);
  const height = buffer.readUInt32LE(12);
  const width = buffer.readUInt32LE(16);
  const mipMapCount = buffer.readUInt32LE(28);
  const pixelFormatSize = buffer.readUInt32LE(76);
  const pixelFormatFlags = buffer.readUInt32LE(80);
  const fourCC = buffer.toString('ascii', 84, 88);
  assertEqual(`${label}.size`, headerSize, 124);
  assertEqual(`${label}.pixelFormatSize`, pixelFormatSize, 32);
  check(`${label}.compressed`, (pixelFormatFlags & 0x4) !== 0, hex(pixelFormatFlags));
  assertEqual(`${label}.fourCC`, fourCC, 'DXT1');
  const blockBytes = 8;
  let expectedBytes = 128;
  for (let level = 0; level < mipMapCount; level += 1) {
    const levelWidth = Math.max(1, width >> level);
    const levelHeight = Math.max(1, height >> level);
    expectedBytes += Math.ceil(levelWidth / 4) * Math.ceil(levelHeight / 4) * blockBytes;
  }
  assertEqual(`${label}.bytes`, buffer.length, expectedBytes);
  return {
    width,
    height,
    mipMapCount,
    fourCC,
    pixelFormatFlags,
    bytes: buffer.length,
  };
}

const mapArchiveById = new Map(
  (clientMapArchive.maps ?? []).map((map) => [String(map.id), map]),
);
const mapAssetBuffers = new Map();
const mapAssetRows = [];
for (let zoneId = 400; zoneId <= 410; zoneId += 1) {
  const id = String(zoneId);
  const archiveMap = mapArchiveById.get(id);
  check(`asset.map.${id}.archive`, Boolean(archiveMap), id);
  const pngEntry = grsEntry(grsPackages.get('mapPngGrs').parsed, `/base${id}.png`);
  const ddsEntry = grsEntry(grsPackages.get('mapDdsGrs').parsed, `/base${id}.dds`);
  const pngFromGrs = decodeGrsResourceBytes(
    grsPackages.get('mapPngGrs').buffer,
    grsPackages.get('mapPngGrs').parsed,
    pngEntry,
  );
  const ddsFromGrs = decodeGrsResourceBytes(
    grsPackages.get('mapDdsGrs').buffer,
    grsPackages.get('mapDdsGrs').parsed,
    ddsEntry,
  );
  const pngPath = path.join(projectRoot, archiveMap.basePng.file.path);
  const ddsPath = path.join(projectRoot, archiveMap.baseDds.file.path);
  const pngExtracted = fs.readFileSync(pngPath);
  const ddsExtracted = fs.readFileSync(ddsPath);
  assertEqual(`asset.map.${id}.pngGrsMatchesExtracted`, pngFromGrs.equals(pngExtracted), true);
  assertEqual(`asset.map.${id}.ddsGrsMatchesExtracted`, ddsFromGrs.equals(ddsExtracted), true);
  assertEqual(`asset.map.${id}.pngSha`, sha256(pngExtracted), archiveMap.basePng.file.sha256);
  assertEqual(`asset.map.${id}.ddsSha`, sha256(ddsExtracted), archiveMap.baseDds.file.sha256);
  const pngHeader = parsePngHeaderOnly(pngExtracted, `asset.map.${id}.png`);
  const ddsHeader = parseDdsHeaderOnly(ddsExtracted, `asset.map.${id}.dds`);
  assertJsonEqual(
    `asset.map.${id}.dimensions`,
    { png: [pngHeader.width, pngHeader.height], dds: [ddsHeader.width, ddsHeader.height] },
    { png: [1024, 1024], dds: [1024, 1024] },
  );
  assertEqual(`asset.map.${id}.pngColorType`, pngHeader.colorType, 2);
  assertEqual(`asset.map.${id}.ddsMips`, ddsHeader.mipMapCount, 11);
  mapAssetBuffers.set(id, { png: pngFromGrs, dds: ddsFromGrs, pngHeader, ddsHeader });
  mapAssetRows.push({
    zoneId: id,
    pngEntry: pngEntry.name,
    pngBytes: pngFromGrs.length,
    pngSha256: sha256(pngFromGrs),
    pngHeader,
    ddsEntry: ddsEntry.name,
    ddsBytes: ddsFromGrs.length,
    ddsSha256: sha256(ddsFromGrs),
    ddsHeader,
    grsMatchesExtracted: true,
  });
}

const detailInfoPackage = grsPackages.get('detailInfoDdsGrs');
const selectedDetailZoneIds = Array.from({ length: 11 }, (_, index) => 400 + index);
const detailInfoRows = [];
let detailInfoSelectedRowsTotal = 0;
for (const zoneId of selectedDetailZoneIds) {
  const entry = grsEntry(detailInfoPackage.parsed, `/${zoneId}.txt`);
  const decoded = decodeGrsResourceBytes(
    detailInfoPackage.buffer,
    detailInfoPackage.parsed,
    entry,
  );
  assertEqual(`detail.info.${zoneId}.bytes`, decoded.length, 2_100);
  const text = decoded.toString('ascii');
  const rows = text.match(/^\d{3} \d{3} \d{3} \d{3} \d{3}\r\n/gm) ?? [];
  assertEqual(`detail.info.${zoneId}.rowCount`, rows.length, 100);
  const parsedRows = rows.map((row) => row.trim().split(/\s+/).map(Number));
  assertEqual(
    `detail.info.${zoneId}.base157`,
    parsedRows.every((row) => row[0] === 157),
    true,
  );
  assertEqual(
    `detail.info.${zoneId}.layersZero`,
    parsedRows.every((row) => row.slice(1).every((value) => value === 0)),
    true,
  );
  detailInfoSelectedRowsTotal += parsedRows.length;
  detailInfoRows.push({
    zoneId,
    entryName: entry.name,
    bytes: decoded.length,
    sha256: sha256(decoded),
    rowCount: parsedRows.length,
    baseDetailIds: [...new Set(parsedRows.map((row) => row[0]))],
    layerIds: [1, 2, 3, 4].map((channel) => ({
      channel,
      uniqueValues: [...new Set(parsedRows.map((row) => row[channel]))],
    })),
  });
}
assertEqual('detail.info.selectedRowsTotal', detailInfoSelectedRowsTotal, 1_100);
const detail157Entry = grsEntry(
  grsPackages.get('detailMapDdsGrs').parsed,
  '/157.dds',
);
const detail157Bytes = decodeGrsResourceBytes(
  grsPackages.get('detailMapDdsGrs').buffer,
  grsPackages.get('detailMapDdsGrs').parsed,
  detail157Entry,
);
assertEqual('detail.texture157.bytes', detail157Bytes.length, 174_904);
const detail157Header = parseDdsHeaderOnly(detail157Bytes, 'dds.detail157');
assertJsonEqual(
  'detail.texture157.header',
  {
    width: detail157Header.width,
    height: detail157Header.height,
    mipMapCount: detail157Header.mipMapCount,
    fourCC: detail157Header.fourCC,
  },
  { width: 512, height: 512, mipMapCount: 10, fourCC: 'DXT1' },
);

const TOB_RECORD_BYTES = 32;
function parseTobBufferIndependent(buffer, label) {
  assertEqual(`${label}.multiple`, buffer.length % TOB_RECORD_BYTES, 0);
  const records = [];
  for (let offset = 0; offset < buffer.length; offset += TOB_RECORD_BYTES) {
    records.push({
      recordIndex: offset / TOB_RECORD_BYTES,
      type: buffer.readUInt32LE(offset),
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
    });
  }
  return records;
}
function countTobTypes(records) {
  const counts = new Map();
  for (const record of records) increment(counts, record.type);
  return sortedCountObject(counts);
}

const infoPackage = grsPackages.get('infoGrs');
const rawTobRows = [];
const tobAggregate = {
  environment: 0,
  vegetation: 0,
  scatter: 0,
  diagnosticType10: 0,
  allRecords: 0,
  typeCounts: new Map(),
};
const environmentArchive = getEnvironmentAssetArchive();
for (const zoneId of selectedDetailZoneIds) {
  const entry = grsEntry(infoPackage.parsed, `/z${zoneId}.tob`);
  const fromGrs = decodeGrsResourceBytes(infoPackage.buffer, infoPackage.parsed, entry);
  const archivePath = mapArchiveById.get(String(zoneId)).tob.file.path;
  const extracted = fs.readFileSync(path.join(projectRoot, archivePath));
  assertEqual(`tob.${zoneId}.grsMatchesExtracted`, fromGrs.equals(extracted), true);
  assertEqual(
    `tob.${zoneId}.shaMatchesArchive`,
    sha256(fromGrs),
    mapArchiveById.get(String(zoneId)).tob.file.sha256,
  );
  const records = parseTobBufferIndependent(fromGrs, `tob.${zoneId}.buffer`);
  const typeCounts = countTobTypes(records);
  const env = (typeCounts['2'] ?? 0) + (typeCounts['100'] ?? 0);
  const vegetation = typeCounts['0'] ?? 0;
  const scatter = (typeCounts['3'] ?? 0) + (typeCounts['4'] ?? 0);
  const diagnosticType10 = typeCounts['10'] ?? 0;
  const archiveLayout = environmentArchive.rawLayoutsBySourceZone?.[String(zoneId)];
  check(`tob.${zoneId}.archiveLayout`, Boolean(archiveLayout), String(zoneId));
  assertEqual(`tob.${zoneId}.archiveRecordCount`, archiveLayout.recordCount, records.length);
  assertJsonEqual(`tob.${zoneId}.archiveTypeCounts`, archiveLayout.typeCounts, typeCounts);
  assertEqual(`tob.${zoneId}.archiveSha`, archiveLayout.sha256, sha256(fromGrs));
  for (const [type, count] of Object.entries(typeCounts)) {
    increment(tobAggregate.typeCounts, Number(type), count);
  }
  tobAggregate.environment += env;
  tobAggregate.vegetation += vegetation;
  tobAggregate.scatter += scatter;
  tobAggregate.diagnosticType10 += diagnosticType10;
  tobAggregate.allRecords += records.length;
  rawTobRows.push({
    zoneId,
    entryName: entry.name,
    bytes: fromGrs.length,
    sha256: sha256(fromGrs),
    recordCount: records.length,
    typeCounts,
    sceneCounts: {
      environment: env,
      vegetation,
      scatter,
      diagnosticType10,
    },
  });
}
const tobRows400To409 = rawTobRows.filter((row) => row.zoneId < 410);
const tobRow410 = rawTobRows.find((row) => row.zoneId === 410);
function sumSceneCounts(rows, key) {
  return rows.reduce((total, row) => total + row.sceneCounts[key], 0);
}
assertJsonEqual(
  'tob.400to409.sceneCounts',
  {
    environment: sumSceneCounts(tobRows400To409, 'environment'),
    vegetation: sumSceneCounts(tobRows400To409, 'vegetation'),
    scatter: sumSceneCounts(tobRows400To409, 'scatter'),
    diagnosticType10: sumSceneCounts(tobRows400To409, 'diagnosticType10'),
  },
  {
    environment: 163,
    vegetation: 1_812,
    scatter: 499,
    diagnosticType10: 45,
  },
);
assertJsonEqual(
  'tob.410.sceneCounts',
  tobRow410.sceneCounts,
  {
    environment: 8,
    vegetation: 9,
    scatter: 13,
    diagnosticType10: 0,
  },
);
assertJsonEqual(
  'tob.aggregate.sceneCounts',
  {
    environment: tobAggregate.environment,
    vegetation: tobAggregate.vegetation,
    scatter: tobAggregate.scatter,
    diagnosticType10: tobAggregate.diagnosticType10,
    allRecords: tobAggregate.allRecords,
  },
  {
    environment: 171,
    vegetation: 1_821,
    scatter: 512,
    diagnosticType10: 45,
    allRecords: 2_549,
  },
);
assertJsonEqual('tob.aggregate.typeCounts', sortedCountObject(tobAggregate.typeCounts), {
  0: 1_821,
  2: 73,
  3: 422,
  4: 90,
  10: 45,
  100: 98,
});

const zone410Package = grsPackages.get('zone410Grs');
const zone410PrefixCounts = new Map();
const zone410LayEntries = [];
const zone410TEntries = [];
for (const entry of zone410Package.parsed.entries) {
  const prefix = entry.name.match(/^\/(grass|lay|h|t|g)/u)?.[1] ?? 'other';
  increment(zone410PrefixCounts, prefix);
  if (prefix === 'lay') {
    zone410LayEntries.push(entry);
  } else if (prefix === 't') {
    zone410TEntries.push(entry);
  }
}
assertJsonEqual('tob.410grs.entryPrefixes', sortedCountObject(zone410PrefixCounts), {
  g: 100,
  grass: 97,
  h: 100,
  lay: 100,
  t: 100,
});
let zone410LayBytes = 0;
let zone410LayNonZeroBytes = 0;
for (const entry of zone410LayEntries) {
  const decoded = decodeGrsResourceBytes(zone410Package.buffer, zone410Package.parsed, entry);
  zone410LayBytes += decoded.length;
  for (const byte of decoded) {
    if (byte !== 0) zone410LayNonZeroBytes += 1;
  }
}
assertEqual('tob.410grs.layEntries', zone410LayEntries.length, 100);
assertEqual('tob.410grs.layBytes', zone410LayBytes, 6_400);
assertEqual('tob.410grs.layNonZeroBytes', zone410LayNonZeroBytes, 0);
let zone410TPayloadBytes = 0;
let zone410TAllZeroRecords = 0;
let zone410TAllFFRecords = 0;
let zone410TOtherRecords = 0;
for (
  let zone410TIndex = 0;
  zone410TIndex < zone410TEntries.length;
  zone410TIndex += 1
) {
  const entry = zone410TEntries[zone410TIndex];
  const decoded = decodeGrsResourceBytes(zone410Package.buffer, zone410Package.parsed, entry);
  zone410TPayloadBytes += decoded.length;
  assertEqual(
    `tob.410grs.tEntry.${zone410TIndex}.multiple`,
    decoded.length % TOB_RECORD_BYTES,
    0,
  );
  for (let offset = 0; offset < decoded.length; offset += TOB_RECORD_BYTES) {
    const record = decoded.subarray(offset, offset + TOB_RECORD_BYTES);
    if (record.every((byte) => byte === 0)) {
      zone410TAllZeroRecords += 1;
    } else if (record.every((byte) => byte === 0xff)) {
      zone410TAllFFRecords += 1;
    } else {
      zone410TOtherRecords += 1;
    }
  }
}
assertEqual('zone410Grs.tEntries', zone410TEntries.length, 100);
assertEqual('zone410Grs.tPayloadBytes', zone410TPayloadBytes, 409_600);
assertEqual('zone410Grs.tRecordCount', zone410TPayloadBytes / TOB_RECORD_BYTES, 12_800);
assertEqual('zone410Grs.tAllZeroRecords', zone410TAllZeroRecords, 512);
assertEqual('zone410Grs.tAllFFRecords', zone410TAllFFRecords, 12_288);
assertEqual('zone410Grs.tOtherRecords', zone410TOtherRecords, 0);

function sharedSeamBoundary(left, right, tolerance = 0.5) {
  if (
    Math.abs(left.maxX - right.minX) <= tolerance
    || Math.abs(right.maxX - left.minX) <= tolerance
  ) {
    const x = Math.abs(left.maxX - right.minX) <= tolerance ? left.maxX : right.maxX;
    const from = Math.max(left.minY, right.minY);
    const to = Math.min(left.maxY, right.maxY);
    if (to - from > tolerance) return { axis: 'x', coordinate: x, segment: [from, to] };
  }
  if (
    Math.abs(left.maxY - right.minY) <= tolerance
    || Math.abs(right.maxY - left.minY) <= tolerance
  ) {
    const y = Math.abs(left.maxY - right.minY) <= tolerance ? left.maxY : right.maxY;
    const from = Math.max(left.minX, right.minX);
    const to = Math.min(left.maxX, right.maxX);
    if (to - from > tolerance) return { axis: 'y', coordinate: y, segment: [from, to] };
  }
  return null;
}

function sharedSeamSampleRows(from, to, count = 128) {
  const first = Math.ceil(from);
  const last = Math.floor(to);
  const stride = Math.max(1, Math.floor((last - first + 1) / count));
  const values = [];
  for (let value = first; value <= last; value += stride) values.push(value);
  return values;
}

function rgbDifference(left, leftIndex, right, rightIndex) {
  const leftOffset = leftIndex * 4;
  const rightOffset = rightIndex * 4;
  return (
    Math.abs(left.data[leftOffset] - right.data[rightOffset])
    + Math.abs(left.data[leftOffset + 1] - right.data[rightOffset + 1])
    + Math.abs(left.data[leftOffset + 2] - right.data[rightOffset + 2])
  ) / 3;
}

function inspectSeam(worldZoneId, leftLayer, rightLayer, boundary) {
  const leftId = String(leftLayer.sourceZoneId);
  const rightId = String(rightLayer.sourceZoneId);
  const left = leftLayer.decoded;
  const right = rightLayer.decoded;
  const leftRect = leftLayer.worldRect;
  const rightRect = rightLayer.worldRect;
  const seamValues = [];
  const leftBaseline = [];
  const rightBaseline = [];
  if (boundary.axis === 'x') {
    for (const worldY of sharedSeamSampleRows(
      boundary.segment[0],
      boundary.segment[1],
    )) {
      const leftY = Math.max(
        0,
        Math.min(
          left.height - 1,
          Math.round(
            ((worldY - leftRect.minY) / (leftRect.maxY - leftRect.minY))
              * (left.height - 1),
          ),
        ),
      );
      const rightY = Math.max(
        0,
        Math.min(
          right.height - 1,
          Math.round(
            ((worldY - rightRect.minY) / (rightRect.maxY - rightRect.minY))
              * (right.height - 1),
          ),
        ),
      );
      seamValues.push(rgbDifference(
        left,
        leftY * left.width + left.width - 1,
        right,
        rightY * right.width,
      ));
      leftBaseline.push(rgbDifference(
        left,
        leftY * left.width + left.width - 8,
        left,
        leftY * left.width + left.width - 1,
      ));
      rightBaseline.push(rgbDifference(
        right,
        rightY * right.width,
        right,
        rightY * right.width + 7,
      ));
    }
  } else {
    for (const worldX of sharedSeamSampleRows(
      boundary.segment[0],
      boundary.segment[1],
    )) {
      const leftX = Math.max(
        0,
        Math.min(
          left.width - 1,
          Math.round(
            ((worldX - leftRect.minX) / (leftRect.maxX - leftRect.minX))
              * (left.width - 1),
          ),
        ),
      );
      const rightX = Math.max(
        0,
        Math.min(
          right.width - 1,
          Math.round(
            ((worldX - rightRect.minX) / (rightRect.maxX - rightRect.minX))
              * (right.width - 1),
          ),
        ),
      );
      seamValues.push(rgbDifference(
        left,
        (left.height - 1) * left.width + leftX,
        right,
        rightX,
      ));
      leftBaseline.push(rgbDifference(
        left,
        (left.height - 8) * left.width + leftX,
        left,
        (left.height - 1) * left.width + leftX,
      ));
      rightBaseline.push(rgbDifference(
        right,
        rightX,
        right,
        7 * right.width + rightX,
      ));
    }
  }
  const seamMean = seamValues.reduce((sum, value) => sum + value, 0) / seamValues.length;
  const baselines = [...leftBaseline, ...rightBaseline];
  const baselineMean = baselines.reduce((sum, value) => sum + value, 0) / baselines.length;
  const mismatchRatio = seamMean / Math.max(1, baselineMean);
  return {
    worldZoneId: String(worldZoneId),
    layers: [leftId, rightId],
    axis: boundary.axis,
    coordinate: boundary.coordinate,
    segment: boundary.segment,
    samples: seamValues.length,
    rawSeamMeanAbsRgb: round(seamMean, 2),
    rawSeamMaxAbsRgb: round(Math.max(...seamValues), 2),
    nearbyEdgeGradientMeanAbsRgb: round(baselineMean, 2),
    mismatchRatio: round(mismatchRatio, 2),
    highContrast: mismatchRatio >= 2,
  };
}

function collectSeams(world) {
  const seams = [];
  for (let left = 0; left < world.layers.length; left += 1) {
    for (let right = left + 1; right < world.layers.length; right += 1) {
      const boundary = sharedSeamBoundary(
        world.layers[left].worldRect,
        world.layers[right].worldRect,
      );
      if (!boundary) continue;
      seams.push(inspectSeam(
        world.worldZoneId,
        world.layers[left],
        world.layers[right],
        boundary,
      ));
    }
  }
  return seams;
}

function summarizeSeams(seams) {
  const ratios = seams.map((seam) => seam.mismatchRatio).sort((left, right) => left - right);
  return {
    seams: seams.length,
    worlds: new Set(seams.map((seam) => seam.worldZoneId)).size,
    highContrast: seams.filter((seam) => seam.highContrast).length,
    maximum: ratios.at(-1) ?? 0,
    median: ratios[Math.floor(ratios.length / 2)] ?? 0,
  };
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffff_ffff;
  for (const byte of buffer) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffff_ffff) >>> 0;
}

function paethPredictor(left, above, aboveLeft) {
  const estimate = left + above - aboveLeft;
  const leftDistance = Math.abs(estimate - left);
  const aboveDistance = Math.abs(estimate - above);
  const aboveLeftDistance = Math.abs(estimate - aboveLeft);
  if (leftDistance <= aboveDistance && leftDistance <= aboveLeftDistance) return left;
  if (aboveDistance <= aboveLeftDistance) return above;
  return aboveLeft;
}

function decodePngIndependent(buffer, label = 'png') {
  assertEqual(
    `${label}.signature`,
    buffer.subarray(0, 8).toString('hex'),
    '89504e470d0a1a0a',
  );
  let cursor = 8;
  let ihdr = null;
  let trns = null;
  const idatChunks = [];
  let ended = false;
  let chunkIndex = 0;
  while (cursor + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(cursor);
    const type = buffer.toString('ascii', cursor + 4, cursor + 8);
    const dataStart = cursor + 8;
    const dataEnd = dataStart + length;
    check(
      `${label}.chunk.${chunkIndex}.${type}.bounds`,
      dataEnd + 4 <= buffer.length,
      type,
    );
    const typeAndData = buffer.subarray(cursor + 4, dataEnd);
    const expectedCrc = buffer.readUInt32BE(dataEnd);
    assertEqual(
      `${label}.chunk.${chunkIndex}.${type}.crc`,
      crc32(typeAndData),
      expectedCrc,
    );
    const data = buffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'tRNS') {
      trns = Buffer.from(data);
    } else if (type === 'IEND') {
      ended = true;
    }
    cursor = dataEnd + 4;
    chunkIndex += 1;
    if (ended) break;
  }
  check(`${label}.ihdr`, Boolean(ihdr), label);
  check(`${label}.iend`, ended, label);
  assertEqual(`${label}.bitDepth`, ihdr.bitDepth, 8);
  assertEqual(`${label}.compression`, ihdr.compression, 0);
  assertEqual(`${label}.filter`, ihdr.filter, 0);
  assertEqual(`${label}.interlace`, ihdr.interlace, 0);
  const channelsByColorType = new Map([[0, 1], [2, 3], [3, 1], [4, 2], [6, 4]]);
  const channels = channelsByColorType.get(ihdr.colorType);
  check(`${label}.colorType`, Boolean(channels), String(ihdr.colorType));
  const stride = ihdr.width * channels;
  const inflated = inflateSync(Buffer.concat(idatChunks));
  assertEqual(`${label}.inflatedBytes`, inflated.length, ihdr.height * (stride + 1));
  const raw = Buffer.alloc(ihdr.height * stride);
  for (let y = 0; y < ihdr.height; y += 1) {
    const sourceRow = y * (stride + 1);
    const targetRow = y * stride;
    const filterType = inflated[sourceRow];
    for (let x = 0; x < stride; x += 1) {
      const value = inflated[sourceRow + 1 + x];
      const left = x >= channels ? raw[targetRow + x - channels] : 0;
      const above = y > 0 ? raw[targetRow - stride + x] : 0;
      const aboveLeft = y > 0 && x >= channels ? raw[targetRow - stride + x - channels] : 0;
      let prediction = 0;
      if (filterType === 0) prediction = 0;
      else if (filterType === 1) prediction = left;
      else if (filterType === 2) prediction = above;
      else if (filterType === 3) prediction = Math.floor((left + above) / 2);
      else if (filterType === 4) prediction = paethPredictor(left, above, aboveLeft);
      else throw new Error(`${label}: unsupported PNG filter ${filterType}`);
      raw[targetRow + x] = (value + prediction) & 0xff;
    }
  }
  const data = new Uint8Array(ihdr.width * ihdr.height * 4);
  let palette = null;
  if (ihdr.colorType === 3) {
    let rest = cursor;
    while (rest + 12 <= buffer.length) {
      const length = buffer.readUInt32BE(rest);
      const type = buffer.toString('ascii', rest + 4, rest + 8);
      if (type === 'PLTE') {
        palette = buffer.subarray(rest + 8, rest + 8 + length);
        break;
      }
      rest += length + 12;
    }
    check(`${label}.palette`, Boolean(palette), label);
  }
  for (let pixel = 0; pixel < ihdr.width * ihdr.height; pixel += 1) {
    const source = pixel * channels;
    const target = pixel * 4;
    if (ihdr.colorType === 0) {
      const value = raw[source];
      data[target] = value;
      data[target + 1] = value;
      data[target + 2] = value;
      data[target + 3] = trns && trns.length >= 2 && value === trns.readUInt16BE(0) ? 0 : 255;
    } else if (ihdr.colorType === 2) {
      data[target] = raw[source];
      data[target + 1] = raw[source + 1];
      data[target + 2] = raw[source + 2];
      data[target + 3] = (
        trns
        && trns.length >= 6
        && raw[source] === trns.readUInt16BE(0)
        && raw[source + 1] === trns.readUInt16BE(2)
        && raw[source + 2] === trns.readUInt16BE(4)
      ) ? 0 : 255;
    } else if (ihdr.colorType === 3) {
      const index = raw[source];
      check(`${label}.paletteIndex`, index * 3 + 2 < palette.length, String(index));
      data[target] = palette[index * 3];
      data[target + 1] = palette[index * 3 + 1];
      data[target + 2] = palette[index * 3 + 2];
      data[target + 3] = trns && index < trns.length ? trns[index] : 255;
    } else if (ihdr.colorType === 4) {
      const value = raw[source];
      data[target] = value;
      data[target + 1] = value;
      data[target + 2] = value;
      data[target + 3] = raw[source + 1];
    } else {
      data[target] = raw[source];
      data[target + 1] = raw[source + 1];
      data[target + 2] = raw[source + 2];
      data[target + 3] = raw[source + 3];
    }
  }
  return {
    width: ihdr.width,
    height: ihdr.height,
    bitDepth: ihdr.bitDepth,
    colorType: ihdr.colorType,
    channels,
    hasAlphaMetadata: ihdr.colorType === 4 || ihdr.colorType === 6 || trns !== null,
    data,
  };
}

function expandRgb565(value) {
  return [
    Math.round((((value >> 11) & 0x1f) * 255) / 31),
    Math.round((((value >> 5) & 0x3f) * 255) / 63),
    Math.round(((value & 0x1f) * 255) / 31),
  ];
}

function buildDxt1Palette(color0, color1) {
  const palette = [expandRgb565(color0), expandRgb565(color1), null, null];
  if (color0 > color1) {
    palette[2] = palette[0].map((value, channel) => Math.round(
      (2 * value + palette[1][channel]) / 3,
    ));
    palette[3] = palette[0].map((value, channel) => Math.round(
      (value + 2 * palette[1][channel]) / 3,
    ));
  } else {
    palette[2] = palette[0].map((value, channel) => Math.round(
      (value + palette[1][channel]) / 2,
    ));
    palette[3] = [0, 0, 0, 0];
  }
  return palette;
}

function decodeDxt1Independent(buffer, label = 'dds') {
  const header = parseDdsHeaderOnly(buffer, label);
  const blocksWide = Math.ceil(header.width / 4);
  const blocksHigh = Math.ceil(header.height / 4);
  const output = new Uint8Array(header.width * header.height * 4);
  let cursor = 128;
  for (let blockY = 0; blockY < blocksHigh; blockY += 1) {
    for (let blockX = 0; blockX < blocksWide; blockX += 1) {
      const color0 = buffer.readUInt16LE(cursor);
      const color1 = buffer.readUInt16LE(cursor + 2);
      const indices = buffer.readUInt32LE(cursor + 4);
      const palette = buildDxt1Palette(color0, color1);
      for (let pixel = 0; pixel < 16; pixel += 1) {
        const x = blockX * 4 + (pixel % 4);
        const y = blockY * 4 + Math.floor(pixel / 4);
        if (x >= header.width || y >= header.height) continue;
        const color = palette[(indices >>> (pixel * 2)) & 3];
        const target = (y * header.width + x) * 4;
        output[target] = color[0];
        output[target + 1] = color[1];
        output[target + 2] = color[2];
        output[target + 3] = color[3] ?? 255;
      }
      cursor += 8;
    }
  }
  assertEqual(`${label}.decodedPayloadEnd`, cursor, buffer.length - (buffer.length - (128 + blocksWide * blocksHigh * 8)));
  return {
    ...header,
    data: output,
  };
}

const legacyWorldsFromArchive = (clientMapArchive.worldBaseMaps ?? []).map((world) => ({
  worldZoneId: String(world.worldZoneId),
  layers: world.layers.map((layer) => ({
    sourceZoneId: String(layer.sourceZoneId),
    worldRect: { ...layer.worldRect },
  })),
}));
assertEqual('archive.worldBaseMaps.count', legacyWorldsFromArchive.length, 6);

const fallbackMapAssetBuffers = new Map();
function mapAssetBytesForZone(zoneId) {
  const id = String(zoneId);
  if (mapAssetBuffers.has(id)) return mapAssetBuffers.get(id);
  if (fallbackMapAssetBuffers.has(id)) return fallbackMapAssetBuffers.get(id);
  const record = mapArchiveById.get(id);
  check(`asset.map.${id}.exists`, Boolean(record), id);
  const png = fs.readFileSync(path.join(projectRoot, record.basePng.file.path));
  const dds = fs.readFileSync(path.join(projectRoot, record.baseDds.file.path));
  const assets = { png, dds };
  fallbackMapAssetBuffers.set(id, assets);
  return assets;
}

const legacyPngSeams = [];
const canonicalPngSeams = [];
const legacyDdsSeams = [];
const canonicalDdsSeams = [];
let base410PngDecoded = null;
let base410DdsDecoded = null;

for (const world of legacyWorldsFromArchive) {
  const decodedLayersPng = world.layers.map((layer) => {
    const assets = mapAssetBytesForZone(layer.sourceZoneId);
    const decoded = decodePngIndependent(
      assets.png,
      `seam.png.world${world.worldZoneId}.layer${layer.sourceZoneId}`,
    );
    if (world.worldZoneId === '499' && layer.sourceZoneId === '410') {
      base410PngDecoded = decoded;
    }
    return { ...layer, decoded };
  });
  const decodedLayersDds = world.layers.map((layer) => {
    const assets = mapAssetBytesForZone(layer.sourceZoneId);
    const decoded = decodeDxt1Independent(
      assets.dds,
      `seam.dds.world${world.worldZoneId}.layer${layer.sourceZoneId}`,
    );
    return { ...layer, decoded };
  });
  const legacyPngWorld = { ...world, layers: decodedLayersPng };
  const legacyDdsWorld = { ...world, layers: decodedLayersDds };
  const worldPngSeams = collectSeams(legacyPngWorld);
  const worldDdsSeams = collectSeams(legacyDdsWorld);
  legacyPngSeams.push(...worldPngSeams);
  legacyDdsSeams.push(...worldDdsSeams);
  if (world.worldZoneId === '499') {
    const extraAssets = mapAssetBytesForZone('410');
    const extraPng = decodePngIndependent(extraAssets.png, 'seam.png.world499.layer410');
    const extraDds = decodeDxt1Independent(extraAssets.dds, 'seam.dds.world499.layer410');
    base410PngDecoded = extraPng;
    base410DdsDecoded = extraDds;
    const canonicalPngWorld = {
      ...legacyPngWorld,
      layers: [
        ...decodedLayersPng,
        {
          sourceZoneId: '410',
          worldRect: {
            minX: 10000,
            minY: 12000,
            maxX: 15000,
            maxY: 17000,
          },
          decoded: extraPng,
        },
      ],
    };
    const canonicalDdsWorld = {
      ...legacyDdsWorld,
      layers: [
        ...decodedLayersDds,
        {
          sourceZoneId: '410',
          worldRect: {
            minX: 10000,
            minY: 12000,
            maxX: 15000,
            maxY: 17000,
          },
          decoded: extraDds,
        },
      ],
    };
    canonicalPngSeams.push(...collectSeams(canonicalPngWorld));
    canonicalDdsSeams.push(...collectSeams(canonicalDdsWorld));
  } else {
    canonicalPngSeams.push(...worldPngSeams);
    canonicalDdsSeams.push(...worldDdsSeams);
  }
}

assertEqual('seam.legacyPng.count', legacyPngSeams.length, 29);
assertEqual('seam.legacyDds.count', legacyDdsSeams.length, 29);
assertEqual('seam.canonicalPng.count', canonicalPngSeams.length, 32);
assertEqual('seam.canonicalDds.count', canonicalDdsSeams.length, 32);
const legacyPngSummary = summarizeSeams(legacyPngSeams);
const canonicalPngSummary = summarizeSeams(canonicalPngSeams);
const legacyDdsSummary = summarizeSeams(legacyDdsSeams);
const canonicalDdsSummary = summarizeSeams(canonicalDdsSeams);
assertJsonEqual('seam.legacy.png.summary', legacyPngSummary, {
  seams: 29,
  worlds: 5,
  highContrast: 11,
  maximum: 21.95,
  median: 1.39,
});
assertJsonEqual('seam.canonical499.png.summary', canonicalPngSummary, {
  seams: 32,
  worlds: 5,
  highContrast: 12,
  maximum: 21.95,
  median: 1.39,
});
assertJsonEqual('seam.legacy.dds.summary', legacyDdsSummary, {
  seams: 29,
  worlds: 5,
  highContrast: 12,
  maximum: 23.62,
  median: 1.54,
});
assertJsonEqual('seam.canonical499.dds.summary', canonicalDdsSummary, {
  seams: 32,
  worlds: 5,
  highContrast: 13,
  maximum: 23.62,
  median: 1.54,
});

function seamKey(seam) {
  return `${seam.worldZoneId}:${seam.layers.join('/')}:${seam.axis}:${seam.coordinate}`;
}
const legacyPngKeys = new Set(legacyPngSeams.map(seamKey));
const legacyDdsKeys = new Set(legacyDdsSeams.map(seamKey));
const addedPngSeams = canonicalPngSeams.filter((seam) => !legacyPngKeys.has(seamKey(seam)));
const addedDdsSeams = canonicalDdsSeams.filter((seam) => !legacyDdsKeys.has(seamKey(seam)));
const addedPngProjection = addedPngSeams.map((seam) => ({
  layers: seam.layers,
  axis: seam.axis,
  coordinate: seam.coordinate,
  segment: seam.segment,
  samples: seam.samples,
  rawSeamMeanAbsRgb: seam.rawSeamMeanAbsRgb,
  rawSeamMaxAbsRgb: seam.rawSeamMaxAbsRgb,
  nearbyEdgeGradientMeanAbsRgb: seam.nearbyEdgeGradientMeanAbsRgb,
  mismatchRatio: seam.mismatchRatio,
}));
const addedDdsProjection = addedDdsSeams.map((seam) => ({
  layers: seam.layers,
  axis: seam.axis,
  coordinate: seam.coordinate,
  segment: seam.segment,
  samples: seam.samples,
  rawSeamMeanAbsRgb: seam.rawSeamMeanAbsRgb,
  rawSeamMaxAbsRgb: seam.rawSeamMaxAbsRgb,
  nearbyEdgeGradientMeanAbsRgb: seam.nearbyEdgeGradientMeanAbsRgb,
  mismatchRatio: seam.mismatchRatio,
}));
assertJsonEqual('seam.canonical499.png.added', addedPngProjection, [
  {
    layers: ['400', '410'],
    axis: 'y',
    coordinate: 12000,
    segment: [10000, 15000],
    samples: 129,
    rawSeamMeanAbsRgb: 3.6,
    rawSeamMaxAbsRgb: 15.33,
    nearbyEdgeGradientMeanAbsRgb: 7.58,
    mismatchRatio: 0.48,
  },
  {
    layers: ['403', '410'],
    axis: 'x',
    coordinate: 10000,
    segment: [12000, 15000],
    samples: 131,
    rawSeamMeanAbsRgb: 5.06,
    rawSeamMaxAbsRgb: 20.67,
    nearbyEdgeGradientMeanAbsRgb: 8.01,
    mismatchRatio: 0.63,
  },
  {
    layers: ['407', '410'],
    axis: 'x',
    coordinate: 15000,
    segment: [12000, 14500],
    samples: 132,
    rawSeamMeanAbsRgb: 18.01,
    rawSeamMaxAbsRgb: 57.67,
    nearbyEdgeGradientMeanAbsRgb: 7.65,
    mismatchRatio: 2.35,
  },
]);
assertJsonEqual('seam.canonical499.dds.added', addedDdsProjection, [
  {
    layers: ['400', '410'],
    axis: 'y',
    coordinate: 12000,
    segment: [10000, 15000],
    samples: 129,
    rawSeamMeanAbsRgb: 4.05,
    rawSeamMaxAbsRgb: 16.67,
    nearbyEdgeGradientMeanAbsRgb: 6.65,
    mismatchRatio: 0.61,
  },
  {
    layers: ['403', '410'],
    axis: 'x',
    coordinate: 10000,
    segment: [12000, 15000],
    samples: 131,
    rawSeamMeanAbsRgb: 4.81,
    rawSeamMaxAbsRgb: 17.33,
    nearbyEdgeGradientMeanAbsRgb: 7.55,
    mismatchRatio: 0.64,
  },
  {
    layers: ['407', '410'],
    axis: 'x',
    coordinate: 15000,
    segment: [12000, 14500],
    samples: 132,
    rawSeamMeanAbsRgb: 17.55,
    rawSeamMaxAbsRgb: 60,
    nearbyEdgeGradientMeanAbsRgb: 7.11,
    mismatchRatio: 2.47,
  },
]);
assertEqual('seam.canonical499.png.highContrastAdded', addedPngSeams.filter((seam) => seam.highContrast).length, 1);
assertEqual('seam.canonical499.dds.highContrastAdded', addedDdsSeams.filter((seam) => seam.highContrast).length, 1);
assertEqual(
  'seam.canonical499.png.407Ratio',
  addedPngSeams.find((seam) => seam.layers.join('/') === '407/410').mismatchRatio,
  2.35,
);
assertEqual(
  'seam.canonical499.dds.407Ratio',
  addedDdsSeams.find((seam) => seam.layers.join('/') === '407/410').mismatchRatio,
  2.47,
);

check('base410.pngDecoded.exists', Boolean(base410PngDecoded), 'base410 png decoded');
check('base410.ddsDecoded.exists', Boolean(base410DdsDecoded), 'base410 dds decoded');
assertJsonEqual(
  'base410.png.decodedMetadata',
  {
    width: base410PngDecoded.width,
    height: base410PngDecoded.height,
    colorType: base410PngDecoded.colorType,
    hasAlphaMetadata: base410PngDecoded.hasAlphaMetadata,
  },
  { width: 1024, height: 1024, colorType: 2, hasAlphaMetadata: false },
);
const totalBase410Pixels = 1024 * 1024;
let exactRgbPixels = 0;
let rgbAbsoluteDifferenceSum = 0;
let maxRgbChannelDifference = 0;
let alphaAbsoluteDifferenceSum = 0;
let maxAlphaDifference = 0;
for (let pixel = 0; pixel < totalBase410Pixels; pixel += 1) {
  let rgbEqual = true;
  for (let channel = 0; channel < 3; channel += 1) {
    const offset = pixel * 4 + channel;
    const difference = Math.abs(
      base410DdsDecoded.data[offset] - base410PngDecoded.data[offset],
    );
    if (difference !== 0) rgbEqual = false;
    rgbAbsoluteDifferenceSum += difference;
    maxRgbChannelDifference = Math.max(maxRgbChannelDifference, difference);
  }
  if (rgbEqual) exactRgbPixels += 1;
  const alphaDifference = Math.abs(
    base410DdsDecoded.data[pixel * 4 + 3] - base410PngDecoded.data[pixel * 4 + 3],
  );
  alphaAbsoluteDifferenceSum += alphaDifference;
  maxAlphaDifference = Math.max(maxAlphaDifference, alphaDifference);
}
const exactRgbRatio = exactRgbPixels / totalBase410Pixels;
const meanAbsoluteRgbDifference = rgbAbsoluteDifferenceSum / (totalBase410Pixels * 3);
assertEqual('base410.exactRgbPixels', exactRgbPixels, 4_672);
assertEqual('base410.exactRgbRatio', exactRgbRatio, 0.00445556640625);
assertEqual('base410.exactRgbPercent', exactRgbRatio * 100, 0.445556640625);
assertApprox('base410.meanAbsoluteRgbDifference', meanAbsoluteRgbDifference, 2.530264218648275, 1e-12);
assertEqual('base410.maxRgbChannelDifference', maxRgbChannelDifference, 101);
assertEqual('base410.alphaAbsoluteDifferenceSum', alphaAbsoluteDifferenceSum, 0);
assertEqual('base410.maxAlphaDifference', maxAlphaDifference, 0);
assertEqual(
  'base410.mapPngGrsMatchesExtracted',
  mapAssetBuffers.get('410').png.equals(inputBuffers.get('base410Png')),
  true,
);
assertEqual(
  'base410.mapDdsGrsMatchesExtracted',
  mapAssetBuffers.get('410').dds.equals(inputBuffers.get('base410Dds')),
  true,
);

const map499 = clientMapSummary('499');
const map410 = clientMapSummary('410');
const map420 = clientMapSummary('420');
const world499 = WORLDS.get('499');
const world410 = WORLDS.get('410');
check('web.clientMap.499', Boolean(map499), '499');
check('web.clientMap.410', Boolean(map410), '410');
assertEqual('web.clientMap.420', map420, null);
assertJsonEqual(
  'web.clientMap.499.rawLayers',
  map499.baseMapLayers.map((layer) => layer.sourceZoneId),
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409'],
);
assertJsonEqual(
  'web.clientMap.499.canonicalLayers',
  map499.canonicalBaseMapLayers.map((layer) => layer.sourceZoneId),
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
);
assertJsonEqual(
  'web.clientMap.499.runtime',
  {
    sourceField: map499.baseMapRuntime.sourceField,
    composition: map499.baseMapRuntime.composition,
    activationState: map499.baseMapRuntime.activationState,
    rendererActivated: map499.baseMapRuntime.rendererActivated,
    layers: map499.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    coverage: map499.baseMapRuntime.coverage,
  },
  {
    sourceField: 'canonicalBaseMapLayers',
    composition: 'canonical',
    activationState: 'canonical-runtime-active',
    rendererActivated: true,
    layers: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    coverage: {
      layerCount: 11,
      coveredArea: 275_000_000,
      worldArea: 550_000_000,
      coverageRatio: 0.5,
      outsideWorldRecords: 0,
      uncoveredPresentation: 'transparent-base-layer-with-terrain-fallback',
    },
  },
);
assertJsonEqual(
  'web.clientMap.499.staleAuthority',
  {
    rendererActivated: map499.baseMapRenderAuthority.rendererActivated,
    activationState: map499.baseMapRenderAuthority.activationState,
    activationOwner: map499.baseMapRenderAuthority.activationOwner,
    rawRendererLayerCount: map499.baseMapRenderAuthority.rawRendererLayerCount,
    canonicalLayerCount: map499.baseMapRenderAuthority.canonicalLayerCount,
  },
  {
    rendererActivated: false,
    activationState: 'deferred-renderer-cutover',
    activationOwner: 'E123',
    rawRendererLayerCount: 10,
    canonicalLayerCount: 11,
  },
);
assertJsonEqual(
  'web.clientMap.410.runtime',
  {
    status: map410.status,
    layers: map410.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    sourceField: map410.baseMapRuntime.sourceField,
    composition: map410.baseMapRuntime.composition,
    activationState: map410.baseMapRuntime.activationState,
    rendererActivated: map410.baseMapRuntime.rendererActivated,
    coverageRatio: map410.baseMapRuntime.coverage.coverageRatio,
    baseDdsUrl: map410.baseDds.assetUrl,
  },
  {
    status: 'raw-base-map',
    layers: ['410'],
    sourceField: 'baseMapLayers',
    composition: 'standalone',
    activationState: 'playable-standalone',
    rendererActivated: true,
    coverageRatio: 1,
    baseDdsUrl: '/api/client-map/assets/base410.dds',
  },
);
assertEqual(
  'base410.rendererAcceptsPng',
  CLIENT_BASE_MAP_ASSET_PATTERN.test('/api/client-map/assets/base410.png'),
  true,
);
assertEqual(
  'base410.rendererAcceptsDds',
  CLIENT_BASE_MAP_ASSET_PATTERN.test('/api/client-map/assets/base410.dds'),
  false,
);
assertEqual('base410.apiExposesDds', map410.baseDds.assetUrl.endsWith('base410.dds'), true);

const runtimeLayers499 = resolveClientBaseMapLayers(world499);
const runtimeSelection499 = resolveClientBaseMapRuntimeSelection(world499);
assertJsonEqual(
  'web.renderer.499.layers',
  runtimeLayers499.map((layer) => ({
    sourceZoneId: layer.sourceZoneId,
    assetUrl: layer.assetUrl,
  })),
  Array.from({ length: 11 }, (_, index) => {
    const id = String(400 + index);
    return {
      sourceZoneId: id,
      assetUrl: `/api/client-map/assets/base${id}.png`,
    };
  }),
);
assertJsonEqual(
  'web.renderer.499.selection',
  {
    sourceField: runtimeSelection499.sourceField,
    composition: runtimeSelection499.composition,
    activationState: runtimeSelection499.activationState,
    rendererActivated: runtimeSelection499.rendererActivated,
  },
  {
    sourceField: 'canonicalBaseMapLayers',
    composition: 'canonical',
    activationState: 'canonical-runtime-active',
    rendererActivated: true,
  },
);
const zoneMapSource499 = resolveZoneMapSource(map499, world499);
const zoneMapSource410 = resolveZoneMapSource(map410, world410);
assertJsonEqual(
  'web.zoneMapSource.499',
  {
    layerIds: zoneMapSource499.layers.map((layer) => layer.sourceZoneId),
    coverageRatio: zoneMapSource499.coverageRatio,
    coveragePercent: zoneMapSource499.coveragePercent,
    label: zoneMapSource499.label,
    runtime: zoneMapSource499.runtime,
  },
  {
    layerIds: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    coverageRatio: 0.5,
    coveragePercent: 50,
    label: '区域地图 · 已绘制 50%',
    runtime: {
      schema: 1,
      sourceField: 'canonicalBaseMapLayers',
      composition: 'canonical',
      activationState: 'canonical-runtime-active',
      rendererActivated: true,
    },
  },
);
assertJsonEqual(
  'web.zoneMapSource.410',
  {
    layerIds: zoneMapSource410.layers.map((layer) => layer.sourceZoneId),
    coverageRatio: zoneMapSource410.coverageRatio,
    label: zoneMapSource410.label,
  },
  {
    layerIds: ['410'],
    coverageRatio: 1,
    label: '完整区域地图',
  },
);

const canonicalComposition = getCanonicalVisualComposition499();
assertJsonEqual(
  'canonical.499.baseMap',
  {
    raw: canonicalComposition.raw.baseMapLayers,
    canonical: canonicalComposition.canonical.baseMapLayers,
    delta: canonicalComposition.delta.baseMapLayers,
    members: canonicalComposition.canonicalMemberZoneIds,
  },
  {
    raw: 10,
    canonical: 11,
    delta: 1,
    members: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  },
);
assertJsonEqual(
  'canonical.499.sceneCounts',
  {
    environment: canonicalComposition.canonical.environmentBuildingRecords,
    vegetation: canonicalComposition.canonical.vegetationRecords,
    scatter: canonicalComposition.canonical.scatterRecords,
    environmentMembers: canonicalComposition.canonical.environmentComposition,
    scatterMembers: canonicalComposition.canonical.scatterMembers,
  },
  {
    environment: 171,
    vegetation: 1_821,
    scatter: 512,
    environmentMembers: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    scatterMembers: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  },
);
assertJsonEqual(
  'canonical.499.renderPlanStale',
  canonicalComposition.renderPlan,
  {
    rawRendererField: 'baseMapLayers',
    rawRendererLayerCount: 10,
    canonicalAuthorityField: 'canonicalBaseMapLayers',
    canonicalLayerCount: 11,
    rendererActivated: false,
    activationState: 'deferred-renderer-cutover',
    activationOwner: 'E123',
    withinWorldDedupeBy: 'sourceZoneId',
    sharedSourceZoneIds: ['410'],
    standalone410WorldPreserved: true,
  },
);
assertJsonEqual(
  'canonical.499.terrainAuthority',
  canonicalComposition.terrainAuthority,
  {
    sourceZoneIds: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    heightExactMatch: true,
    tinfoExactMatch: true,
    canonicalTerrainIncludes410: true,
  },
);
assertJsonEqual('environment.modernCompositions.499', [...MODERN_ZONE_COMPOSITIONS[499]], [
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409,
]);
assertJsonEqual('environment.modernCompositions.410', [...MODERN_ZONE_COMPOSITIONS[410]], [410]);
assertEqual('web.world.410.preserved', WORLDS.has('410'), true);

function sceneObserved(world) {
  return {
    zoneId: world.environmentScene.zoneId,
    sources: world.environmentScene.sourceZoneIds,
    environment: world.environmentScene.summary.instanceCount,
    building: world.environmentScene.summary.buildingInstanceCount,
    group: world.environmentScene.summary.groupInstanceCount,
    vegetation: world.vegetationScene.summary.instanceCount,
    vegetationSources: world.vegetationScene.sourceZoneIds,
    scatter: world.scatterScene.summary.instanceCount,
    object: world.scatterScene.summary.objectInstanceCount,
    special: world.scatterScene.summary.specialInstanceCount,
    scatterSources: world.scatterScene.sourceZoneIds,
  };
}
const scenes499 = sceneObserved(world499);
const scenes410 = sceneObserved(world410);
assertJsonEqual(
  'web.world.499.scenes',
  {
    sources: scenes499.sources,
    environment: scenes499.environment,
    building: scenes499.building,
    group: scenes499.group,
    vegetation: scenes499.vegetation,
    scatter: scenes499.scatter,
    object: scenes499.object,
    special: scenes499.special,
  },
  {
    sources: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
    environment: 163,
    building: 73,
    group: 90,
    vegetation: 1_812,
    scatter: 499,
    object: 416,
    special: 83,
  },
);
assertJsonEqual(
  'web.world.410.scenes',
  {
    sources: scenes410.sources,
    environment: scenes410.environment,
    building: scenes410.building,
    group: scenes410.group,
    vegetation: scenes410.vegetation,
    scatter: scenes410.scatter,
    object: scenes410.object,
    special: scenes410.special,
  },
  {
    sources: [410],
    environment: 8,
    building: 0,
    group: 8,
    vegetation: 9,
    scatter: 13,
    object: 6,
    special: 7,
  },
);
assertEqual('web.world.499.combinedWith410.environment', scenes499.environment + scenes410.environment, 171);
assertEqual('web.world.499.combinedWith410.vegetation', scenes499.vegetation + scenes410.vegetation, 1_821);
assertEqual('web.world.499.combinedWith410.scatter', scenes499.scatter + scenes410.scatter, 512);
assertEqual(
  'web.world.499.combinedWith410.matchesCanonical',
  scenes499.environment + scenes410.environment
    === canonicalComposition.canonical.environmentBuildingRecords
    && scenes499.vegetation + scenes410.vegetation
      === canonicalComposition.canonical.vegetationRecords
    && scenes499.scatter + scenes410.scatter
      === canonicalComposition.canonical.scatterRecords,
  true,
);

const detail499 = clientDetailWorldLayout(map499.baseMapRuntime.layers);
const detail410 = clientDetailWorldLayout(map410.baseMapRuntime.layers);
assertJsonEqual(
  'web.detail.499',
  {
    layerIds: detail499.layers.map((layer) => layer.sourceZoneId),
    rows: detail499.layers.reduce((total, layer) => total + layer.infoRows.length, 0),
    masks: detail499.layers.reduce((total, layer) => total + layer.layerMasks.length, 0),
    detailTextureIds: detail499.detailTextureIds,
    decalKeys: detail499.decalKeys,
    lightingZoneIds: detail499.lightingZoneIds,
    enabledChunkCount: detail499.stats.enabledChunkCount,
  },
  {
    layerIds: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    rows: 1_100,
    masks: 1_100,
    detailTextureIds: [157],
    decalKeys: [],
    lightingZoneIds: [],
    enabledChunkCount: 0,
  },
);
assertJsonEqual(
  'web.detail.410',
  {
    layerIds: detail410.layers.map((layer) => layer.sourceZoneId),
    rows: detail410.layers.reduce((total, layer) => total + layer.infoRows.length, 0),
    masks: detail410.layers.reduce((total, layer) => total + layer.layerMasks.length, 0),
    detailTextureIds: detail410.detailTextureIds,
    enabledChunkCount: detail410.stats.enabledChunkCount,
  },
  {
    layerIds: ['410'],
    rows: 100,
    masks: 100,
    detailTextureIds: [157],
    enabledChunkCount: 0,
  },
);
const zoneAuthorityModel = getZoneAuthorityModel();
const unresolvedById = new Map(
  zoneAuthorityModel.unresolved.map((entry) => [entry.id, entry]),
);
assertEqual(
  'web.authority.U03.status',
  unresolvedById.get('RF-W016-U03')?.status,
  'deferred-renderer-cutover',
);
assertEqual(
  'web.authority.U06.status',
  unresolvedById.get('RF-W016-U06')?.status,
  'deferred-renderer-cutover',
);
assertEqual(
  'web.authority.U03.mentionsRaw10',
  unresolvedById.get('RF-W016-U03')?.detail.includes('raw 10 层'),
  true,
);
assertEqual(
  'web.authority.U06.mentionsDdsPng',
  unresolvedById.get('RF-W016-U06')?.scope,
  'base410-dds-png-path',
);

const seamQaSource = sourceTexts.get('gayax-web/scripts/map-seam-qa.mjs');
assertEqual(
  'qa.readsLegacyWorldBaseMaps',
  seamQaSource.includes('(archive.worldBaseMaps ?? []).map(normalizeWorld)'),
  true,
);
assertEqual(
  'qa.lacksCanonicalCompositionField',
  seamQaSource.includes('canonicalBaseMapLayers'),
  false,
);
assertEqual(
  'qa.lacks410Injection',
  /sourceZoneId:\s*['"]410['"]/u.test(seamQaSource),
  false,
);
assertEqual(
  'qa.legacySeamCountMatchesArchiveScan',
  legacyPngSeams.length,
  29,
);
assertEqual(
  'qa.canonicalSeamGapCount',
  addedPngSeams.length,
  3,
);

const sourceAnchors = Object.freeze({
  authorityActiveFilter: sourceAnchor(
    'authority.activeFilter',
    'gayax-web/src/map-zone-authority.js',
    'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  ),
  authorityServerSplit: sourceAnchor(
    'authority.serverSplit',
    'gayax-web/src/map-zone-authority.js',
    'export function resolveServerSplitZoneId(currentZoneId, x, y) {',
  ),
  authorityCanonicalComposition: sourceAnchor(
    'authority.canonicalComposition',
    'gayax-web/src/map-zone-authority.js',
    'export function getCanonicalVisualComposition499() {',
  ),
  authorityStaleRenderPlan: sourceAnchor(
    'authority.staleRenderPlan',
    'gayax-web/src/map-zone-authority.js',
    "activationState: 'deferred-renderer-cutover',",
  ),
  authorityUnresolvedU03: sourceAnchor(
    'authority.unresolvedU03',
    'gayax-web/src/map-zone-authority.js',
    "id: 'RF-W016-U03',",
  ),
  authorityUnresolvedU06: sourceAnchor(
    'authority.unresolvedU06',
    'gayax-web/src/map-zone-authority.js',
    "id: 'RF-W016-U06',",
  ),
  clientMapCanonicalRuntime: sourceAnchor(
    'clientMap.canonicalRuntime',
    'gayax-web/src/client-map.js',
    "sourceField: canonicalRuntime",
  ),
  clientMapStaleAuthority: sourceAnchor(
    'clientMap.staleAuthority',
    'gayax-web/src/client-map.js',
    'rendererActivated: false,',
  ),
  clientMapDdsUrl: sourceAnchor(
    'clientMap.ddsUrl',
    'gayax-web/src/client-map.js',
    'assetUrl: `/api/client-map/assets/base${map.id}.dds`,',
  ),
  environmentModernCompositions: sourceAnchor(
    'environment.modernCompositions',
    'gayax-web/src/environment-layout.js',
    'export const MODERN_ZONE_COMPOSITIONS = Object.freeze({',
  ),
  environmentSceneLayouts: sourceAnchor(
    'environment.sceneLayouts',
    'gayax-web/src/environment-assets.js',
    'export function getEnvironmentSceneLayout(zoneId) {',
  ),
  rendererRuntimeSelection: sourceAnchor(
    'renderer.runtimeSelection',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapRuntimeSelection(world) {',
  ),
  rendererBaseMapLayers: sourceAnchor(
    'renderer.baseMapLayers',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapLayers(world) {',
  ),
  rendererAssetPattern: sourceAnchor(
    'renderer.assetPattern',
    'gayax-web/public/world-renderer.js',
    'export const CLIENT_BASE_MAP_ASSET_PATTERN =',
  ),
  rendererAtlasMax: sourceAnchor(
    'renderer.atlasMax',
    'gayax-web/public/world-renderer.js',
    'export const CLIENT_BASE_MAP_ATLAS_MAX_LAYERS = 12;',
  ),
  rendererBlendWidth: sourceAnchor(
    'renderer.blendWidth',
    'gayax-web/public/world-renderer.js',
    'export const CLIENT_MAP_LAYER_BLEND_WIDTH = 220;',
  ),
  zoneMapRuntimeSource: sourceAnchor(
    'zoneMap.runtimeSource',
    'gayax-web/public/zone-map-ux.js',
    'function resolveBaseMapRuntimeSource(clientMap) {',
  ),
  zoneMapSourceResolver: sourceAnchor(
    'zoneMap.sourceResolver',
    'gayax-web/public/zone-map-ux.js',
    'export function resolveZoneMapSource(clientMap, world = {}) {',
  ),
  seamQaArchiveOnly: sourceAnchor(
    'seamQa.archiveOnly',
    'gayax-web/scripts/map-seam-qa.mjs',
    '(archive.worldBaseMaps ?? []).map(normalizeWorld)',
  ),
});
assertEqual('web.renderer.atlasMax', CLIENT_BASE_MAP_ATLAS_MAX_LAYERS, 12);
assertEqual('web.renderer.blendWidth', CLIENT_MAP_LAYER_BLEND_WIDTH, 220);
assertEqual(
  'web.renderer.assetPatternSource',
  CLIENT_BASE_MAP_ASSET_PATTERN.source,
  '^\\/api\\/client-map\\/assets\\/base\\d{3}\\.png$',
);

const residualCatalog = Object.freeze([
  Object.freeze({
    id: 'E140-R01',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'original-499-composition-and-parent-grouping-proof',
    staticFact:
      'Raw PE/map-package wiring, ZoneData, zones.txt, map archives, and detail archives prove standalone 410 data and expose a Web combined-parent 499 policy, but no original binary proof establishes that an original 499 instance composed 410 base map, detail, or scene records.',
    closureRequirement:
      'Recover direct original 499 composite assignment/parent-grouping control flow or observed original runtime layout before promoting B-inferred Web composition policy to original behavior.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R02',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: '407-410-web-composite-high-contrast-seam',
    staticFact:
      'The Web-only 499 composition adds 400/410, 403/410, and 407/410 seams. 407/410 persists at mismatchRatio 2.35 in PNG and 2.47 in DXT1 DDS; it is not an observed original single-world seam.',
    closureRequirement:
      'Capture controlled browser/GPU seam pixels under the real blend path and decide whether to retain, mask, or otherwise handle the Web-composite 407/410 boundary without editing source assets in this round.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R03',
    status: 'open',
    owner: 'unassigned',
    level: 'B-observed-web/C-runtime',
    area: 'authority-composition-metadata-split',
    staticFact:
      '499 runtime consumes canonical 11-layer base map and detail, while clientMapSummary.baseMapRenderAuthority, getCanonicalVisualComposition499().renderPlan, and RF-W016-U03 still describe the historical 10-layer deferred state; MODERN_ZONE_COMPOSITIONS also keeps 410 separate.',
    closureRequirement:
      'Decide an owner and migration contract for stale W016 metadata; if normalized later, preserve historical provenance and re-run authority/runtime consistency checks.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R04',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'base410-dds-png-divergence-and-renderer-cutover',
    staticFact:
      'base410 DXT1 DDS and PNG are both 1024x1024 but share only 4,672/1,048,576 exact RGB pixels (0.445556640625%); mean absolute RGB difference is 2.530264218648275 and max is 101, while alpha matches. The API exposes DDS but the renderer accepts only PNG.',
    closureRequirement:
      'Resolve which encoded asset is canonical or regenerate a justified browser input, then validate deterministic DDS-or-PNG upload and rendered pixels in a controlled GPU/browser fixture.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R05',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'environment-vegetation-scatter-410-parent-grouping',
    staticFact:
      'Raw GRS/TOB recomputation yields 163/1,812/499 records for 400..409 and 8/9/13 for standalone 410, matching their 171/1,821/512 sum only when the Web canonical composition metadata adds 410; actual WORLDS scenes remain separate.',
    closureRequirement:
      'Find original parent-grouping evidence for 410 environment, vegetation, and scatter under 499 or explicitly codify them as Web-only composition metadata with acceptance fixtures.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R06',
    status: 'open',
    owner: 'unassigned',
    level: 'B-observed-web/C-runtime',
    area: 'seam-qa-canonical410-and-runtime-evidence-gap',
    staticFact:
      'map-seam-qa.mjs maps archive.worldBaseMaps and reports only the 29 legacy seams; it neither reads canonicalBaseMapLayers nor includes the three Web-composite 410 seams, and its weighting checks are not rendered pixel evidence.',
    closureRequirement:
      'Extend static QA identity only when product/source edits are authorized, and add controlled browser/GPU seam capture with runtime weighting and blend-width evidence.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-R07',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'active-only-split-versus-full-table-selector-policy',
    staticFact:
      'A 2,200-cell scan shows the raw full-table selector plus fallback assigns 400..410 100 centers each and 499 1,100, while current Web resolveServerSplitZoneId filters to active17 and assigns 410 100 and 499 2,100 (a 1,000-cell policy difference).',
    closureRequirement:
      'Obtain original live split-policy proof or an explicit product decision, then add runtime boundary fixtures covering overlap, inactive subzone, and inclusive-bound semantics.',
    runtimeClaim: false,
  }),
]);
assertEqual('residual.count', residualCatalog.length, 7);
assertEqual('residual.idsUnique', new Set(residualCatalog.map((entry) => entry.id)).size, 7);
for (const residual of residualCatalog) {
  assertEqual(`residual.${residual.id}.status`, residual.status, 'open');
  assertEqual(`residual.${residual.id}.owner`, residual.owner, 'unassigned');
  assertEqual(`residual.${residual.id}.runtimeClaim`, residual.runtimeClaim, false);
}

const decisions = Object.freeze([
  Object.freeze({
    id: 'E140-D01',
    area: 'retain-runtime-composition',
    decision:
      'Keep the current 499 base-map and detail runtime selection at canonical 11 layers 400..410 and keep standalone 410 runtime available.',
    evidenceLevel: 'B-inferred-runtime-policy-plus-B-observed-web',
    residualIds: ['E140-R01', 'E140-R03', 'E140-R05'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D02',
    area: 'composition-classification',
    decision:
      'Classify the 11-layer 499 composed base map and detail view as a Web combined-parent composition policy (B-inferred), not as selector, PE, or original parent-grouping proof.',
    evidenceLevel: 'A/B-static',
    residualIds: ['E140-R01', 'E140-R03', 'E140-R05'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D03',
    area: 'retain-410',
    decision:
      'Retain base410 in the 499 composed base map: removing it drops covered area by 25,000,000 (275,000,000 to 250,000,000) and coverage from 0.5 to 0.45454545454545453, reopening a known visual hole.',
    evidenceLevel: 'A/B-static',
    residualIds: ['E140-R01', 'E140-R02', 'E140-R04'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D04',
    area: '407-seam-adjudication',
    decision:
      'Treat 407/410 as a Web-composite-only high-contrast seam that persists across PNG and DDS, not as an original single-world seam; do not edit assets merely to hide it before browser/GPU acceptance.',
    evidenceLevel: 'A/B-static/C-open',
    residualIds: ['E140-R02', 'E140-R06'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D05',
    area: 'stale-metadata-preservation',
    decision:
      'Preserve W016 metadata and RF-W016-U03/U06 unchanged in this read-only closure and label the deferred renderer text as historical/non-runtime-truth.',
    evidenceLevel: 'B-observed-web',
    residualIds: ['E140-R03', 'E140-R04'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D06',
    area: 'scene-parent-grouping',
    decision:
      'Keep raw archive and WORLDS environment/vegetation/scatter scenes separate for 499 and 410; treat only the canonical metadata aggregate 171/1,821/512 as an unverified Web composition policy.',
    evidenceLevel: 'A/B-static-plus-B-observed-web',
    residualIds: ['E140-R01', 'E140-R05'],
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E140-D07',
    area: 'split-policy-baseline',
    decision:
      'Record the current active17-only resolveServerSplitZoneId behavior as the observed Web baseline, while leaving full-table selector compatibility as an explicit product decision rather than silently equating the two policies.',
    evidenceLevel: 'A/B-static-plus-B-observed-web',
    residualIds: ['E140-R07'],
    runtimeClaim: false,
  }),
]);

const implementationRequirements = Object.freeze([
  Object.freeze({
    id: 'E140-I01',
    area: 'independent-raw-source-recompute',
    requirement:
      'Decode frozen PE32, GRS, MySQL FRM/MYD, GBK zones, PNG, DXT1 DDS, detailinfo, detail DDS, and 32-byte TOB input independently, then pin byte/hash identities and counts.',
    residualIds: ['E140-R01', 'E140-R04'],
  }),
  Object.freeze({
    id: 'E140-I02',
    area: 'authority-composition-and-scene-reconciliation',
    requirement:
      'Reconcile raw ZoneData/TOB/detail facts with current client-map, renderer, zone-map UX, canonical composition, MODERN_ZONE_COMPOSITIONS, WORLDS scenes, and historical W016 metadata.',
    residualIds: ['E140-R01', 'E140-R03', 'E140-R05', 'E140-R07'],
  }),
  Object.freeze({
    id: 'E140-I03',
    area: 'base410-and-seam-decision',
    requirement:
      'Recompute base410 DDS/PNG pixel divergence and legacy/canonical499 PNG and DDS seam summaries without product edits, preserving 410 and classifying 407/410.',
    residualIds: ['E140-R02', 'E140-R04', 'E140-R06'],
  }),
  Object.freeze({
    id: 'E140-I04',
    area: 'split-policy-dual-ledger',
    requirement:
      'Keep raw full-table selector scan and active17 Web split scan as separate ledgers with explicit counts and inclusive-boundary probes.',
    residualIds: ['E140-R07'],
  }),
  Object.freeze({
    id: 'E140-I05',
    area: 'exact-set-determinism-and-runtime-boundary',
    requirement:
      'Emit exactly six deterministic JSON artifacts with manifest self-exclusion, manifest-hash non-occurrence in non-manifest outputs, byte-exact readback, tamper rejection, and staticOnly/runtimeClaim declarations.',
    residualIds: ['E140-R02', 'E140-R03', 'E140-R04', 'E140-R06'],
  }),
]);

const findings = Object.freeze([
  Object.freeze({
    id: 'E140-F01',
    area: 'canonical-499-composition-policy',
    result:
      'The 499 Web runtime selects canonical 400..410 layers while stale authorization and MODERN_ZONE_COMPOSITIONS metadata still describe or retain 400..409 separately; raw selector and PE pages do not prove original 499 composition.',
    residualIds: ['E140-R01', 'E140-R03'],
  }),
  Object.freeze({
    id: 'E140-F02',
    area: 'base410-raster-divergence',
    result:
      'GRS-decoded base410 PNG and DXT1 DDS are byte-exact against extracted inputs and both 1024x1024, but pixels diverge strongly; API exposes DDS while renderer accepts only PNG.',
    residualIds: ['E140-R04'],
  }),
  Object.freeze({
    id: 'E140-F03',
    area: '407-410-seam',
    result:
      'Canonical 499 adds three seams. 400/410 and 403/410 remain below ratio 1, while 407/410 is high contrast in both PNG (2.35) and DDS (2.47), proving it is not only PNG conversion noise.',
    residualIds: ['E140-R02'],
  }),
  Object.freeze({
    id: 'E140-F04',
    area: 'raw-scene-separation',
    result:
      'Direct TOB parsing yields 163/1,812/499 for 400..409 and 8/9/13 for 410; sums match canonical metadata 171/1,821/512, while raw layouts and WORLDS scenes keep 410 separate.',
    residualIds: ['E140-R01', 'E140-R05'],
  }),
  Object.freeze({
    id: 'E140-F05',
    area: 'split-policy-divergence',
    result:
      'Full-table selector simulation over 499 centers resolves 400..410 at 100 each and 499 at 1,100; active17 Web splitting resolves 410 at 100 and 499 at 2,100, a 1,000-cell policy difference.',
    residualIds: ['E140-R07'],
  }),
  Object.freeze({
    id: 'E140-F06',
    area: 'seam-qa-coverage',
    result:
      'map-seam-qa still inspects archive.worldBaseMaps only, so it covers the 29 legacy seams but omits all three Web-composite 410 seams and cannot supply rendered runtime evidence.',
    residualIds: ['E140-R06'],
  }),
]);

const authorityCompositionMatrixDocument = {
  schema: 'gayax.e140.authority-composition-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  source:
    'independent-frm-myd-selector-pe-grs-recompute-plus-observed-current-web-modules',
  sourceAnchors: {
    authorityActiveFilter: sourceAnchors.authorityActiveFilter,
    authorityServerSplit: sourceAnchors.authorityServerSplit,
    authorityCanonicalComposition: sourceAnchors.authorityCanonicalComposition,
    authorityStaleRenderPlan: sourceAnchors.authorityStaleRenderPlan,
    clientMapCanonicalRuntime: sourceAnchors.clientMapCanonicalRuntime,
    clientMapStaleAuthority: sourceAnchors.clientMapStaleAuthority,
    rendererRuntimeSelection: sourceAnchors.rendererRuntimeSelection,
    rendererBaseMapLayers: sourceAnchors.rendererBaseMapLayers,
    rendererAssetPattern: sourceAnchors.rendererAssetPattern,
    rendererAtlasMax: sourceAnchors.rendererAtlasMax,
    rendererBlendWidth: sourceAnchors.rendererBlendWidth,
    zoneMapRuntimeSource: sourceAnchors.zoneMapRuntimeSource,
    zoneMapSourceResolver: sourceAnchors.zoneMapSourceResolver,
    environmentModernCompositions: sourceAnchors.environmentModernCompositions,
    environmentSceneLayouts: sourceAnchors.environmentSceneLayouts,
  },
  rawZoneData: {
    frmVersion: zoneData.frmVersion,
    mysqlVersionId: zoneData.mysqlVersionId,
    recordLength: zoneData.recordLength,
    columnCount: zoneData.columns.length,
    physicalRowCount: zoneData.physicalRowCount,
    activeRowCount: zoneData.activeRowCount,
    keyRows: zoneDataKeyRows,
  },
  rawSelector: {
    grsBytes: decodedZonesBytes.length,
    grsSha256: sha256(decodedZonesBytes),
    byteIdenticalToExtracted: true,
    recordCount: selectorRecords.length,
    bit1PassCount: selectorRecords.filter((record) => (record.runtimeFlags & 2) !== 0).length,
    bit2PassCount: selectorRecords.filter((record) => (record.runtimeFlags & 4) !== 0).length,
    keyRecords: selectorKeyRows,
    zone499SelfRectWins: selector499SelfRectWins,
    zone400ShadowWins: selector400ShadowWins,
    fullTableSplit: {
      cells: fullTableRows.length,
      counts: sortedCountObject(fullTableCounts),
      fallbackPolicy: 'raw-selector-0-falls-back-to-current-parent-499',
      evidenceLevel: 'A/B-static-inferred',
    },
    activeOnlyWebSplit: {
      cells: fullTableRows.length,
      counts: sortedCountObject(webActiveOnlyCounts),
      mappedNon499Cells: currentSplitMapped,
      policyDifferenceCells: splitDifferenceCount,
      defaultResult: resolveServerSplitZoneId('499'),
      centerResult: resolveServerSplitZoneId('499', 10250, 26250),
      playerCenterResult: getPlayerSplitZoneId('499', 10250, 26250),
      minBoundInclusive: resolveServerSplitZoneId('499', 10000, 25000),
      maxBoundInclusive: resolveServerSplitZoneId('499', 15000, 30000),
      outsideResult: resolveServerSplitZoneId('499', 1000, 20000),
    },
  },
  pe32: {
    peOffset: hex(pe32.peOffset),
    sectionCount: pe32.sectionCount,
    imageBase: hex(pe32.imageBase),
    sections: pe32.sections.map((section) => ({
      name: section.name,
      virtualAddress: hex(section.virtualAddress),
      virtualSize: section.virtualSize,
      rawPointer: hex(section.rawPointer),
      rawSize: section.rawSize,
    })),
    neighborTable: {
      virtualAddress: hex(peNeighborMapping.virtualAddress),
      rawOffset: hex(peNeighborMapping.rawOffset),
      section: peNeighborMapping.section,
      bytes: 296,
      sha256: sha256(peNeighborMapping.bytes),
      offsetCount: peNeighborOffsets.length,
      offsets: peNeighborOffsets,
    },
    strings: peStringRows,
  },
  currentWeb: {
    sourceSnapshot: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
    clientMap499: {
      rawLayerIds: map499.baseMapLayers.map((layer) => layer.sourceZoneId),
      canonicalLayerIds: map499.canonicalBaseMapLayers.map((layer) => layer.sourceZoneId),
      runtime: map499.baseMapRuntime,
      staleAuthority: map499.baseMapRenderAuthority,
    },
    clientMap410: {
      status: map410.status,
      runtime: map410.baseMapRuntime,
      baseDdsUrl: map410.baseDds.assetUrl,
      basePngUrl: map410.basePng.assetUrl,
    },
    clientMap420: map420,
    renderer499: {
      selection: runtimeSelection499,
      layers: runtimeLayers499,
      maxAtlasLayers: CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
      blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
      assetPattern: CLIENT_BASE_MAP_ASSET_PATTERN.source,
    },
    zoneMapSource499: {
      status: zoneMapSource499.status,
      layerIds: zoneMapSource499.layers.map((layer) => layer.sourceZoneId),
      coverageRatio: zoneMapSource499.coverageRatio,
      coveragePercent: zoneMapSource499.coveragePercent,
      label: zoneMapSource499.label,
      mappingBasis: zoneMapSource499.mappingBasis,
      hasTerrainFallback: zoneMapSource499.hasTerrainFallback,
      runtime: zoneMapSource499.runtime,
    },
    zoneMapSource410: {
      status: zoneMapSource410.status,
      layerIds: zoneMapSource410.layers.map((layer) => layer.sourceZoneId),
      coverageRatio: zoneMapSource410.coverageRatio,
      label: zoneMapSource410.label,
      runtime: zoneMapSource410.runtime,
    },
    canonicalVisualComposition499: canonicalComposition,
    modernZoneCompositions: {
      499: [...MODERN_ZONE_COMPOSITIONS[499]],
      410: [...MODERN_ZONE_COMPOSITIONS[410]],
    },
    worldsPreserved: WORLDS.has('410'),
    detail499: {
      layerIds: detail499.layers.map((layer) => layer.sourceZoneId),
      layerCount: detail499.stats.layerCount,
      enabledChunkCount: detail499.stats.enabledChunkCount,
      detailTextureIds: detail499.detailTextureIds,
      decalKeys: detail499.decalKeys,
      lightingZoneIds: detail499.lightingZoneIds,
    },
    detail410: {
      layerIds: detail410.layers.map((layer) => layer.sourceZoneId),
      layerCount: detail410.stats.layerCount,
      enabledChunkCount: detail410.stats.enabledChunkCount,
      detailTextureIds: detail410.detailTextureIds,
    },
    unresolved: zoneAuthorityModel.unresolved,
  },
  decisions,
  residuals: residualCatalog.filter((residual) => (
    ['E140-R01', 'E140-R03', 'E140-R05', 'E140-R07'].includes(residual.id)
  )),
};

const seamDecisionMatrixDocument = {
  schema: 'gayax.e140.seam-decision-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  source:
    'independent-grs-png-dxt1-pixel-decode-and-seam-recompute-plus-source-anchor',
  sourceAnchors: {
    rendererAssetPattern: sourceAnchors.rendererAssetPattern,
    rendererAtlasMax: sourceAnchors.rendererAtlasMax,
    rendererBlendWidth: sourceAnchors.rendererBlendWidth,
    clientMapDdsUrl: sourceAnchors.clientMapDdsUrl,
    seamQaArchiveOnly: sourceAnchors.seamQaArchiveOnly,
  },
  base410: {
    dimensions: { width: 1024, height: 1024 },
    dds: {
      bytes: mapAssetRows.find((row) => row.zoneId === '410').ddsBytes,
      sha256: mapAssetRows.find((row) => row.zoneId === '410').ddsSha256,
      fourCC: mapAssetRows.find((row) => row.zoneId === '410').ddsHeader.fourCC,
      mipMapCount: mapAssetRows.find((row) => row.zoneId === '410').ddsHeader.mipMapCount,
    },
    png: {
      bytes: mapAssetRows.find((row) => row.zoneId === '410').pngBytes,
      sha256: mapAssetRows.find((row) => row.zoneId === '410').pngSha256,
      colorType: base410PngDecoded.colorType,
      bitDepth: base410PngDecoded.bitDepth,
      hasAlphaMetadata: base410PngDecoded.hasAlphaMetadata,
    },
    comparison: {
      exactRgbPixels,
      totalPixels: totalBase410Pixels,
      exactRgbRatio,
      exactRgbPercent: exactRgbRatio * 100,
      meanAbsoluteRgbDifference,
      maxRgbChannelDifference,
      alphaAbsoluteDifferenceSum,
      maxAlphaDifference,
    },
    runtimeAlignment: {
      rendererAcceptsPng: true,
      rendererAcceptsDds: false,
      apiExposesDds: true,
      aligned: false,
    },
  },
  seamRuns: {
    png: {
      legacySummary: legacyPngSummary,
      canonical499Summary: canonicalPngSummary,
      added: addedPngSeams,
    },
    dds: {
      legacySummary: legacyDdsSummary,
      canonical499Summary: canonicalDdsSummary,
      added: addedDdsSeams,
    },
  },
  coverageHoleDecision: {
    without410CoveredArea: 250_000_000,
    with410CoveredArea: 275_000_000,
    deltaArea: 25_000_000,
    worldArea: 550_000_000,
    without410Ratio: 250_000_000 / 550_000_000,
    with410Ratio: 0.5,
    retain410: true,
    pixelAssetsEdited: false,
  },
  seamQa: {
    sourceReadsWorldBaseMaps: true,
    sourceReadsCanonicalBaseMapLayers: false,
    legacySeamsCovered: 29,
    canonicalSeamsMissing: 3,
    missingSeams: addedPngSeams.map((seam) => ({
      layers: seam.layers,
      axis: seam.axis,
      coordinate: seam.coordinate,
    })),
    renderedRuntimeWeightEvidence: false,
  },
  decisions,
  residuals: residualCatalog.filter((residual) => (
    ['E140-R02', 'E140-R04', 'E140-R06'].includes(residual.id)
  )),
};

const assetSourceMatrixDocument = {
  schema: 'gayax.e140.asset-source-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  source:
    'independent-pe-grs-mysql-tob-png-dxt1-decoding-and-runtime-archive-reconciliation',
  inputs: inputArtifacts,
  workspaceSources: sourceSnapshots,
  grsPackages: grsPackageRows,
  pe32: {
    peOffset: hex(pe32.peOffset),
    sectionCount: pe32.sectionCount,
    imageBase: hex(pe32.imageBase),
    sections: pe32.sections,
    neighborTable: {
      virtualAddress: hex(peNeighborMapping.virtualAddress),
      rawOffset: hex(peNeighborMapping.rawOffset),
      section: peNeighborMapping.section,
      bytes: 296,
      sha256: sha256(peNeighborMapping.bytes),
      offsets: peNeighborOffsets,
    },
    strings: peStringRows,
  },
  mapAssets: {
    range: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
    rows: mapAssetRows,
    allGrsEntriesMatchExtracted: true,
    pngGrsEntryCount: grsPackages.get('mapPngGrs').parsed.entries.length,
    ddsGrsEntryCount: grsPackages.get('mapDdsGrs').parsed.entries.length,
  },
  detailAssets: {
    detailInfoGrsEntries: grsPackages.get('detailInfoDdsGrs').parsed.entries.length,
    selectedRows: detailInfoRows,
    selectedZoneCount: detailInfoRows.length,
    selectedRowTotal: detailInfoSelectedRowsTotal,
    allSelectedBaseDetailIdsAre157: true,
    allSelectedLayerIdsAreZero: true,
    detailMapGrsEntries: grsPackages.get('detailMapDdsGrs').parsed.entries.length,
    texture157: {
      entryName: detail157Entry.name,
      bytes: detail157Bytes.length,
      sha256: sha256(detail157Bytes),
      header: detail157Header,
    },
  },
  environmentAssets: {
    rawTobRows,
    aggregate: {
      environment: tobAggregate.environment,
      vegetation: tobAggregate.vegetation,
      scatter: tobAggregate.scatter,
      diagnosticType10: tobAggregate.diagnosticType10,
      allRecords: tobAggregate.allRecords,
      typeCounts: sortedCountObject(tobAggregate.typeCounts),
    },
    zone410Grs: {
      root: grsPackages.get('zone410Grs').parsed.root,
      entryCount: grsPackages.get('zone410Grs').parsed.entries.length,
      prefixCounts: sortedCountObject(zone410PrefixCounts),
      layEntries: zone410LayEntries.length,
      layBytes: zone410LayBytes,
      layNonZeroBytes: zone410LayNonZeroBytes,
      tEntries: zone410TEntries.length,
      tPayloadBytes: zone410TPayloadBytes,
      tRecordCount: zone410TPayloadBytes / TOB_RECORD_BYTES,
      tAllZeroRecords: zone410TAllZeroRecords,
      tAllFFRecords: zone410TAllFFRecords,
      tOtherRecords: zone410TOtherRecords,
    },
    observedWebScenes: {
      499: scenes499,
      410: scenes410,
      combined: {
        environment: scenes499.environment + scenes410.environment,
        vegetation: scenes499.vegetation + scenes410.vegetation,
        scatter: scenes499.scatter + scenes410.scatter,
      },
    },
    canonicalMetadataCounts: {
      environment: canonicalComposition.canonical.environmentBuildingRecords,
      vegetation: canonicalComposition.canonical.vegetationRecords,
      scatter: canonicalComposition.canonical.scatterRecords,
    },
  },
  residuals: residualCatalog.filter((residual) => (
    ['E140-R01', 'E140-R04', 'E140-R05'].includes(residual.id)
  )),
};

for (const document of [
  authorityCompositionMatrixDocument,
  seamDecisionMatrixDocument,
  assetSourceMatrixDocument,
]) {
  assertEqual(`document.${document.schema}.staticOnly`, document.staticOnly, true);
  assertEqual(`document.${document.schema}.runtimeClaim`, document.runtimeClaim, false);
  assertEqual(`document.${document.schema}.evidenceId`, document.evidenceId, 'E140');
  assertEqual(`document.${document.schema}.round`, document.round, 102);
  assertEqual(`document.${document.schema}.issue`, document.issue, 104);
  assertEqual(`document.${document.schema}.date`, document.date, '2026-12-19');
  assertEqual(`document.${document.schema}.status`, document.status, ROUND.status);
}

const closureSummaryCounts = Object.freeze({
  inputs: inputArtifacts.length,
  workspaceSources: sourceSnapshots.length,
  grsPackages: grsPackageRows.length,
  zoneDataPhysicalRows: zoneData.physicalRowCount,
  selectorRecords: selectorRecords.length,
  fullTableSplitCells: fullTableRows.length,
  splitPolicyDifferenceCells: splitDifferenceCount,
  peNeighborOffsets: peNeighborOffsets.length,
  mapAssetsReconciled: mapAssetRows.length,
  detailInfoRowsSelected: detailInfoSelectedRowsTotal,
  rawTobZones: rawTobRows.length,
  rawTobRecords: tobAggregate.allRecords,
  rawEnvironment: tobAggregate.environment,
  rawVegetation: tobAggregate.vegetation,
  rawScatter: tobAggregate.scatter,
  runtime499BaseMapLayers: runtimeLayers499.length,
  canonical499Environment: canonicalComposition.canonical.environmentBuildingRecords,
  canonical499Vegetation: canonicalComposition.canonical.vegetationRecords,
  canonical499Scatter: canonicalComposition.canonical.scatterRecords,
  legacyPngSeams: legacyPngSummary.seams,
  canonicalPngSeams: canonicalPngSummary.seams,
  legacyDdsSeams: legacyDdsSummary.seams,
  canonicalDdsSeams: canonicalDdsSummary.seams,
  base410ExactRgbPixels: exactRgbPixels,
  residuals: residualCatalog.length,
});

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const evidenceAssertions = assertions.map((entry) => ({ ...entry }));
assertEqual('assertions.beforeEvidence.failed', beforeEvidenceAssertions.failed, 0);
assertEqual(
  'assertions.beforeEvidence.unique',
  beforeEvidenceAssertions.uniqueIds,
  beforeEvidenceAssertions.total,
);

const implementationContractDocument = {
  schema: 'gayax.e140.authority-composition-seam-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  title: ROUND.title,
  staticBoundary: {
    rawReconciliationClosed: true,
    compositionAdjudicationClosed: true,
    runtimePixelAndBrowserAcceptanceClosed: false,
    originalParentGroupingClosed: false,
    runtimeClaim: false,
    browserOrGpuExecuted: false,
    owner: 'unassigned',
  },
  decisions,
  implementationRequirements,
  closureMatrix: implementationRequirements.map((requirement) => ({
    id: requirement.id,
    area: requirement.area,
    staticClosed: true,
    runtimeClosed: false,
    ledgerStatusEffect: 'none',
    residualIds: requirement.residualIds,
    runtimeClaim: false,
  })),
  findings,
  residuals: residualCatalog,
  openResidualCount: residualCatalog.length,
  summary: closureSummaryCounts,
  assertionsBeforeEvidence: beforeEvidenceAssertions,
  readonlyBoundary: READONLY_BOUNDARY,
};
assertEqual(
  'contract.openResidualCount',
  implementationContractDocument.openResidualCount,
  7,
);
assertJsonEqual(
  'contract.residualIds',
  implementationContractDocument.residuals.map((entry) => entry.id),
  [
    'E140-R01',
    'E140-R02',
    'E140-R03',
    'E140-R04',
    'E140-R05',
    'E140-R06',
    'E140-R07',
  ],
);
assertJsonEqual(
  'contract.implementationIds',
  implementationContractDocument.closureMatrix.map((entry) => entry.id),
  ['E140-I01', 'E140-I02', 'E140-I03', 'E140-I04', 'E140-I05'],
);
assertEqual(
  'contract.staticOnly',
  implementationContractDocument.staticOnly,
  true,
);
assertEqual(
  'contract.runtimeClaim',
  implementationContractDocument.runtimeClaim,
  false,
);

const evidenceDocument = {
  schema: 'gayax.e140.authority-composition-seam-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  title: ROUND.title,
  evidenceGrades: {
    A:
      'Frozen client/archive bytes, SHA-256 identities, direct PE/GRS/MySQL/TOB/PNG/DXT1 decoding, and deterministic recomputation.',
    'A/B-static':
      'Seam ratios, split-policy comparison, asset reconciliation, and composition classification derived from raw inputs and source structure.',
    'B-observed-web':
      'Current working-tree module observations for clientMapSummary, renderer, zone-map UX, canonical composition, MODERN_ZONE_COMPOSITIONS, WORLDS scenes, and map-seam-qa; claimedGloballyFrozen=false.',
    'C-open':
      'Original 499 grouping/full-table runtime policy, browser/GPU seam pixels, DDS/PNG cutover, and scene runtime composition remain unobserved.',
  },
  commonProvenance: {
    generatedBy: scriptRelativePath,
    canonicalInputKeys: Object.keys(INPUT_SPECS),
    workspaceSnapshotPaths: SOURCE_SNAPSHOT_PATHS,
    reportPath: reportRelativePath,
    outputDirectory: outputDirectoryRelative,
    generationOrder: [
      'verify frozen input sizes and SHA-256 values',
      'decode PE32, GRS, FRM/MYD, zones.txt, PNG, DXT1 DDS, detailinfo, and TOB directly',
      'observe current Web runtime functions and source anchors without executing browser or client',
      'emit exact-set JSON documents and verify byte-exact readback',
    ],
    issuePolicy:
      'Issue #104 is metadata only; no GitHub, network, or Git write operation is performed.',
  },
  inputs: inputArtifacts,
  workspaceSources: sourceSnapshots,
  sourceAnchors,
  recomputed: {
    zoneData: authorityCompositionMatrixDocument.rawZoneData,
    selectorAndSplit: authorityCompositionMatrixDocument.rawSelector,
    pe32: authorityCompositionMatrixDocument.pe32,
    grsPackages: grsPackageRows,
    mapAssets: {
      rows: mapAssetRows,
      allGrsEntriesMatchExtracted: true,
    },
    detailAssets: assetSourceMatrixDocument.detailAssets,
    environmentAssets: assetSourceMatrixDocument.environmentAssets,
    currentWebAuthority: authorityCompositionMatrixDocument.currentWeb,
    base410AndSeams: seamDecisionMatrixDocument,
  },
  findings,
  decisions,
  implementationRequirements,
  residuals: residualCatalog,
  readonlyBoundary: READONLY_BOUNDARY,
  assertions: evidenceAssertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts: closureSummaryCounts,
  },
};

const assetSourceMatrixText = stableJson(assetSourceMatrixDocument);
const authorityCompositionMatrixText = stableJson(authorityCompositionMatrixDocument);
const seamDecisionMatrixText = stableJson(seamDecisionMatrixDocument);
const implementationContractText = stableJson(implementationContractDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['asset-source-matrix.json', assetSourceMatrixText],
  ['authority-composition-matrix.json', authorityCompositionMatrixText],
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['seam-decision-matrix.json', seamDecisionMatrixText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptText = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e140.authority-composition-seam-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  title: ROUND.title,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  report: {
    path: reportRelativePath,
    producedOutsideVerifier: true,
    excludedFromRuntimeClaims: true,
  },
  inputs: inputArtifacts,
  workspaceSources: sourceSnapshots,
  outputs: {
    assetSourceMatrix: manifestEntry(
      `${outputDirectoryRelative}/asset-source-matrix.json`,
      assetSourceMatrixText,
    ),
    authorityCompositionMatrix: manifestEntry(
      `${outputDirectoryRelative}/authority-composition-matrix.json`,
      authorityCompositionMatrixText,
    ),
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
    implementationContract: manifestEntry(
      `${outputDirectoryRelative}/implementation-contract.json`,
      implementationContractText,
    ),
    seamDecisionMatrix: manifestEntry(
      `${outputDirectoryRelative}/seam-decision-matrix.json`,
      seamDecisionMatrixText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    manifestHashExcludedFromNonManifestOutputs: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
for (const [fileName, text] of computedTexts) {
  check(
    `outputs.manifestHashAbsent.${fileName}`,
    !text.includes(manifestHash),
    manifestHash,
  );
}
computedTexts.set('manifest.json', manifestText);

const computedNames = [...computedTexts.keys()].sort();
assertJsonEqual('outputs.exactSetNames', computedNames, OUTPUT_NAMES);
const onDiskRoundTripDocuments = Object.fromEntries(
  [...computedTexts.entries()].map(([fileName, text]) => [
    fileName,
    JSON.parse(text),
  ]),
);
for (const fileName of OUTPUT_NAMES) {
  const document = onDiskRoundTripDocuments[fileName];
  assertEqual(`outputs.json.${fileName}.staticOnly`, document.staticOnly, true);
  assertEqual(`outputs.json.${fileName}.runtimeClaim`, document.runtimeClaim, false);
  assertEqual(`outputs.json.${fileName}.evidenceId`, document.evidenceId, 'E140');
  assertEqual(`outputs.json.${fileName}.round`, document.round, 102);
  assertEqual(`outputs.json.${fileName}.issue`, document.issue, 104);
  assertEqual(`outputs.json.${fileName}.date`, document.date, '2026-12-19');
  assertEqual(`outputs.json.${fileName}.status`, document.status, ROUND.status);
}

function inspectOutputDirectory() {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = directoryEntries
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const initialOutputShape = inspectOutputDirectory();
if (
  initialOutputShape.directoryError !== null
  || initialOutputShape.unexpectedEntries.length !== 0
  || initialOutputShape.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(initialOutputShape, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!initialOutputShape.exists) {
  throw new Error(
    `output directory does not exist for readback: ${outputDirectory}`,
  );
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason: onDisk.length === expected.length ? 'byte-mismatch' : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation = (
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
);
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  manifest: {
    bytes: identityForText(manifestText).bytes,
    lines: lineCount(manifestText),
    sha256: manifestHash,
  },
  files: outputIdentity,
  counts: closureSummaryCounts,
};

process.stdout.write(`${stableJson(result)}`);
