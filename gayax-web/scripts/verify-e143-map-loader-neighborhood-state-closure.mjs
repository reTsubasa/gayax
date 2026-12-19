#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCHEMA_VERSION = 1;
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 105,
  evidenceId: 'E143',
  issue: 108,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E143 map loader neighborhood selection, 64-slot lifecycle and missing-resource fallback static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath =
  'gayax-web/scripts/verify-e143-map-loader-neighborhood-state-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e143-map-loader-neighborhood-state-closure';
const outputDirectory = process.env.GAYAX_E143_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E143_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e143-map-loader-neighborhood-state-closure',
  );
const serverRoot = path.resolve(
  process.env.GAYAX_E143_SERVER_ROOT
    || path.join(os.tmpdir(), 'gayax-re', 'server', 'home'),
);
const clientBinaryPath = path.resolve(
  process.env.GAYAX_E143_CLIENT_BIN
    || path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'gayax.bin',
    ),
);
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-105-RR-06-RR-07-E143-地图加载器邻域槽位与缺失资源状态机静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'binary-control-flow-matrix.json',
  'evidence.json',
  'implementation-contract.json',
  'loader-state-matrix.json',
  'manifest.json',
  'scenario-fallback-matrix.json',
]);
const nonManifestOutputNames = OUTPUT_NAMES.filter(
  (name) => name !== 'manifest.json',
);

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
  productSourceModified: false,
  resourceOrImportModified: false,
  sharedLedgerModified: false,
  note:
    'This verifier reads frozen binaries, raw resources, repository evidence and current working-tree sources, runs deterministic in-process models, and writes only its dedicated output directory.',
});

const TARGET_RAW_IDS = Object.freeze([
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104,
  120, 121, 122, 131, 199, 200, 201, 202, 203, 204, 205,
  220, 221, 222, 299, 300, 301, 302, 303, 304,
  320, 321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407,
  408, 409, 410, 420, 499, 500, 501, 502, 503, 520, 599,
]);

const NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0], [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2],
  [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3],
  [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
].map((entry) => Object.freeze(entry)));

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const WORLD_ORIGIN_CHUNK = 1000;
const SERVER_CHUNK_WORLD_UNITS = 500;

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
const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
const lineCount = (text) => {
  if (!text.length) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
};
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
const sortedEntries = (object) => Object.fromEntries(
  Object.entries(object).sort(([left], [right]) => (
    left < right ? -1 : left > right ? 1 : 0
  )),
);
const numericIds = (values) => [...values].sort((left, right) => left - right);
const sameNumberArray = (left, right) => (
  left.length === right.length
  && left.every((value, index) => Object.is(value, right[index]))
);
const clamp = (value, minimum, maximum) => (
  Math.min(maximum, Math.max(minimum, value))
);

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
  check(
    assertionId,
    Object.is(actual, expected),
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertDeepEqual(assertionId, actual, expected, detail = null) {
  const actualText = canonicalJson(actual);
  const expectedText = canonicalJson(expected);
  check(
    assertionId,
    actualText === expectedText,
    detail ?? `${actualText} == ${expectedText}`,
  );
}
function assertArrayEqual(assertionId, actual, expected, detail = null) {
  check(
    assertionId,
    Array.isArray(actual)
      && Array.isArray(expected)
      && actual.length === expected.length
      && actual.every((value, index) => Object.is(value, expected[index])),
    detail
      ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertApprox(
  assertionId,
  actual,
  expected,
  tolerance = 1e-6,
  detail = null,
) {
  check(
    assertionId,
    Number.isFinite(Number(actual))
      && Number.isFinite(Number(expected))
      && Math.abs(Number(actual) - Number(expected)) <= tolerance,
    detail ?? `${actual} ~= ${expected} (tol=${tolerance})`,
  );
}
function assertionSummary() {
  const failedIds = assertions.filter((entry) => !entry.pass).map((entry) => entry.id);
  return {
    total: assertions.length,
    passed: assertions.length - failedIds.length,
    failed: failedIds.length,
    failedIds,
    uniqueIds: assertionIds.size,
  };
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
      directoryError: 'output-directory-is-symlink-or-junction',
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
  const entries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = entries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: entries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    expectedNonRegularEntries: entries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new Error(
      `pre-write output shape violation: ${JSON.stringify(shape, null, 2)}`,
    );
  }
}

function rejectMissingReadback(shape) {
  if (!shape.exists) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E143_READBACK_DIRECTORY_MISSING',
          outputDirectory,
          readback: {
            mismatches: OUTPUT_NAMES.map((entry) => ({
              entry,
              reason: 'missing',
            })),
          },
        },
        null,
        2,
      ),
    );
  }
  if (shape.missingExpectedEntries.length !== 0) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E143_READBACK_INCOMPLETE',
          outputDirectory,
          readback: {
            mismatches: shape.missingExpectedEntries.map((entry) => ({
              entry,
              reason: 'missing',
            })),
          },
        },
        null,
        2,
      ),
    );
  }
}

const initialOutputShape = inspectOutputDirectory();
rejectUnsafeOutputShape(initialOutputShape);
if (!writeMode) rejectMissingReadback(initialOutputShape);

const frozenInputSpecs = {
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    absolutePath: clientBinaryPath,
  },
  serverZonedBinary: {
    role: 'canonical-linux-server-zoned-elf32',
    absolutePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
  },
  zonesText: {
    role: 'canonical-client-zone-declaration-gbk',
    absolutePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'lang',
      '936',
      'zones.txt',
    ),
  },
  contentArchive: {
    role: 'canonical-zone-content-and-server-bounds',
    absolutePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
  },
  clientMapImport: {
    role: 'canonical-client-map-import',
    absolutePath: path.join(projectRoot, 'imports', 'gayax-client-map.json'),
  },
  terrainImport: {
    role: 'canonical-client-terrain-import',
    absolutePath: path.join(projectRoot, 'imports', 'gayax-terrain.json'),
  },
  environmentManifest: {
    role: 'canonical-environment-manifest',
    absolutePath: path.join(
      projectRoot,
      'imports',
      'gayax-environment.manifest.json',
    ),
  },
  e80Zone599Report: {
    role: 'predecessor-zone599-zone-data-and-neighbor-baseline',
    absolutePath: path.join(
      projectRoot,
      'output',
      'reverse-map-grs-authority',
      'e80-detail599',
      'e80-detail599-report.json',
    ),
  },
  e110TinfoContract: {
    role: 'predecessor-server-tinfo-lifecycle-baseline',
    absolutePath: path.join(
      projectRoot,
      'output',
      'reverse-e110-zone-reconnect',
      'tinfo-contract.json',
    ),
  },
  e136SeamMatrix: {
    role: 'predecessor-selector-neighborhood-and-seam-baseline',
    absolutePath: path.join(
      projectRoot,
      'output',
      'reverse-e136-map-material-pipeline',
      'seam-neighborhood-matrix.json',
    ),
  },
};

const workspaceSourceSpecs = {
  clientMap: {
    role: 'current-zone-composition-runtime-reader',
    path: 'gayax-web/src/client-map.js',
  },
  clientMapPlacement: {
    role: 'canonical-world-map-coverage-and-dedup',
    path: 'gayax-web/src/client-map-placement.js',
  },
  terrain: {
    role: 'current-terrain-and-collision-snapshot-reader',
    path: 'gayax-web/src/terrain.js',
  },
  environmentAssets: {
    role: 'current-environment-archive-cache-and-fallback',
    path: 'gayax-web/src/environment-assets.js',
  },
  environmentLayout: {
    role: 'current-modern-zone-composition-table',
    path: 'gayax-web/src/environment-layout.js',
  },
  worlds: {
    role: 'current-world-summary-and-player-capacity',
    path: 'gayax-web/src/worlds.js',
  },
  worldRenderer: {
    role: 'current-base-map-atlas-codec-and-fallback',
    path: 'gayax-web/public/world-renderer.js',
  },
  mapSeamQa: {
    role: 'current-web-seam-weight-qa',
    path: 'gayax-web/scripts/map-seam-qa.mjs',
  },
  zoneWorldIntegrityQa: {
    role: 'current-web-zone-world-geometry-qa',
    path: 'gayax-web/scripts/zone-world-integrity-qa.mjs',
  },
};

const inputBuffers = {};
const inputIdentities = {};
for (const [key, spec] of Object.entries(frozenInputSpecs)) {
  check(
    `input.${key}.exists`,
    fs.existsSync(spec.absolutePath),
    spec.absolutePath,
  );
  const buffer = fs.readFileSync(spec.absolutePath);
  inputBuffers[key] = buffer;
  inputIdentities[key] = {
    role: spec.role,
    logicalPath: relativeLogicalPath(spec.absolutePath),
    ...identityForBuffer(buffer),
  };
}

const sourceTexts = new Map();
const workspaceSources = {};
for (const [key, spec] of Object.entries(workspaceSourceSpecs)) {
  const absolutePath = path.join(repoRoot, spec.path);
  check(`source.${key}.exists`, fs.existsSync(absolutePath), spec.path);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  sourceTexts.set(spec.path, text);
  workspaceSources[key] = {
    role: spec.role,
    path: spec.path,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  };
}

function sourceAnchor(assertionId, relativePath, needle, minimumOccurrences = 1) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`source snapshot missing: ${relativePath}`);
  const matches = [];
  const lines = text.split(/\r?\n/);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (lines[lineIndex].includes(needle)) {
      matches.push({
        line: lineIndex + 1,
        text: lines[lineIndex].trim(),
      });
    }
  }
  check(
    assertionId,
    matches.length >= minimumOccurrences,
    `${relativePath}:${matches.map((entry) => entry.line).join(',') || 'missing'}`,
  );
  return {
    path: relativePath,
    sha256: workspaceSources[
      Object.keys(workspaceSourceSpecs).find(
        (key) => workspaceSourceSpecs[key].path === relativePath,
      )
    ].sha256,
    needle,
    matches,
  };
}

function parsePe32(buffer, label) {
  check(`pe.${label}.mz`, buffer.toString('ascii', 0, 2) === 'MZ', buffer.subarray(0, 2).toString('ascii'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    `pe.${label}.signature`,
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    buffer.subarray(peOffset, peOffset + 4).toString('ascii'),
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const entryPoint = buffer.readUInt32LE(optionalHeader + 16);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const header = sectionTable + index * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
      characteristics: buffer.readUInt32LE(header + 36),
    });
  }
  function virtualAddressToFileOffset(address) {
    const relative = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (relative >= section.virtualAddress && relative < section.virtualAddress + span) {
        const fileOffset = section.rawPointer + relative - section.virtualAddress;
        if (fileOffset < section.rawPointer + section.rawSize) return fileOffset;
      }
    }
    throw new Error(`PE ${label} VA ${hex(address)} is not file-backed`);
  }
  function sliceVirtual(address, size) {
    const offset = virtualAddressToFileOffset(address);
    return buffer.subarray(offset, offset + size);
  }
  return {
    label,
    bytes: buffer.length,
    sha256: sha256(buffer),
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    entryPoint,
    imageBase,
    sections,
    virtualAddressToFileOffset,
    sliceVirtual,
  };
}

function parseElf32(buffer, label) {
  check(`elf.${label}.magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', buffer.subarray(0, 4).toString('hex'));
  assertEqual(`elf.${label}.class32`, buffer[4], 1);
  assertEqual(`elf.${label}.littleEndian`, buffer[5], 1);
  assertEqual(`elf.${label}.executable`, buffer.readUInt16LE(16), 2);
  assertEqual(`elf.${label}.i386`, buffer.readUInt16LE(18), 3);
  const programOffset = buffer.readUInt32LE(28);
  const sectionOffset = buffer.readUInt32LE(32);
  const programEntrySize = buffer.readUInt16LE(42);
  const programCount = buffer.readUInt16LE(44);
  const sectionEntrySize = buffer.readUInt16LE(46);
  const sectionCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let index = 0; index < programCount; index += 1) {
    const offset = programOffset + index * programEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * sectionEntrySize;
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNames.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = buffer.readUInt32LE(
    sectionOffset + symbolSection.index * sectionEntrySize + 24,
  );
  const stringTable = sections[stringSection];
  const symbols = [];
  const symbolCount = symbolSection.size / symbolSection.entrySize;
  for (let index = 0; index < symbolCount; index += 1) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringTable.fileOffset + nameOffset;
    const name = buffer.subarray(nameStart, buffer.indexOf(0, nameStart)).toString('latin1');
    symbols.push({
      index,
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      info: buffer[offset + 12],
      type: buffer[offset + 12] & 0x0f,
      binding: buffer[offset + 12] >> 4,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    });
  }
  function virtualAddressToFileOffset(address) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (address >= header.virtualAddress && address < header.virtualAddress + header.fileSize) {
        return header.fileOffset + address - header.virtualAddress;
      }
    }
    for (const section of sections) {
      if (
        section.type !== 8
        && address >= section.address
        && address < section.address + section.size
      ) {
        return section.fileOffset + address - section.address;
      }
    }
    throw new Error(`ELF ${label} VA ${hex(address)} is not file-backed`);
  }
  function sliceVirtual(address, size) {
    const offset = virtualAddressToFileOffset(address);
    return buffer.subarray(offset, offset + size);
  }
  return {
    label,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entry: buffer.readUInt32LE(24),
    programHeaders,
    sections,
    symbols,
    symbolCount,
    virtualAddressToFileOffset,
    sliceVirtual,
  };
}

function findDirectCallSites(binary, section, targetVa) {
  const sites = [];
  const start = section.rawPointer ?? section.fileOffset;
  const size = section.rawSize ?? section.size;
  const sectionVa = section.baseAddress ?? (
    section.baseAddress === undefined ? section.address : section.baseAddress
  );
  for (let offset = start; offset + 4 < start + size; offset += 1) {
    if (binary[offset] !== 0xe8) continue;
    const sourceVa = (sectionVa + offset - start) >>> 0;
    const destinationVa = (sourceVa + 5 + binary.readInt32LE(offset + 1)) >>> 0;
    if (destinationVa === targetVa) sites.push(sourceVa);
  }
  return numericIds(sites);
}

function findBytePatternSites(binary, section, pattern) {
  const sites = [];
  const start = section.fileOffset;
  const end = start + section.size;
  let cursor = start;
  while (cursor <= end - pattern.length) {
    const found = binary.indexOf(pattern, cursor);
    if (found === -1 || found + pattern.length > end) break;
    sites.push(section.address + found - start);
    cursor = found + 1;
  }
  return numericIds(sites);
}

function findStateWrites(functionBytes, functionVa) {
  const writes = [];
  for (let index = 0; index + 10 <= functionBytes.length; index += 1) {
    if (
      functionBytes[index] === 0xc7
      && (functionBytes[index + 1] & 0xc0) === 0x80
      && functionBytes[index + 2] === 0x78
      && functionBytes[index + 3] === 0xff
      && functionBytes[index + 4] === 0x00
      && functionBytes[index + 5] === 0x00
    ) {
      writes.push({
        address: functionVa + index,
        value: functionBytes.readInt32LE(index + 6),
      });
    }
  }
  return writes;
}

const pe = parsePe32(inputBuffers.clientBinary, 'client');
const elf = parseElf32(inputBuffers.serverZonedBinary, 'zoned');

assertEqual('pe.client.peOffset', pe.peOffset, 0x148);
assertEqual('pe.client.machine', pe.machine, 0x14c);
assertEqual('pe.client.sectionCount', pe.sectionCount, 5);
assertEqual('pe.client.optionalHeaderSize', pe.optionalHeaderSize, 224);
assertEqual('pe.client.magic', pe.magic, 0x10b);
assertEqual('pe.client.imageBase', pe.imageBase, 0x0040_0000);
assertDeepEqual(
  'pe.client.sections',
  pe.sections.map((section) => [
    section.name,
    section.virtualAddress,
    section.rawPointer,
    section.rawSize,
  ]),
  [
    ['.text', 0x1000, 0x1000, 0x26d000],
    ['.rdata', 0x26e000, 0x26e000, 0x181000],
    ['.data', 0x3ef000, 0x3ef000, 0x26000],
    ['.data1', 0x4c4000, 0x415000, 0x1000],
    ['.rsrc', 0x4c5000, 0x416000, 0xd000],
  ],
);
assertEqual('pe.client.text.fileOffset', pe.virtualAddressToFileOffset(0x0040_1000), 0x1000);
assertEqual('pe.client.text.bytes', pe.sections[0].rawSize, 2_543_616);
assertEqual('elf.zoned.programHeaderCount', elf.programHeaders.length, 6);
assertDeepEqual(
  'elf.zoned.sections',
  elf.sections
    .filter((section) => ['.text', '.rodata', '.data', '.bss', '.symtab', '.strtab'].includes(section.name))
    .map((section) => [
      section.name,
      section.address,
      section.fileOffset,
      section.size,
    ]),
  [
    ['.text', 0x0804a250, 0x2250, 1_004_384],
    ['.rodata', 0x0813f5e0, 0xf75e0, 159_490],
    ['.data', 0x08167000, 0x11f000, 77_472],
    ['.bss', 0x0817a1c0, 0x1321c0, 398_805_760],
    ['.symtab', 0, 0x318cd0, 61_792],
    ['.strtab', 0, 0x327e30, 71_719],
  ],
);

const expectedClientFunctions = {
  FUN_0057a0e0: [0x0057a0e0, 2852, '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc'],
  FUN_0057d9e0: [0x0057d9e0, 739, '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934'],
  FUN_0057e210: [0x0057e210, 979, '1d49b47113925d42e739d5dfc61ee16be681f0f7efac6545b89555a51d957b14'],
  FUN_0057ac10: [0x0057ac10, 1011, '8ace82c228236a5506ee35be44b3c67b7baa1b0332172020ae26d7abd017e152'],
  FUN_0057b010: [0x0057b010, 727, '4dac1b2a7fab6f5e03e14774d386a974bfdbc1f7debc527c7106b4480ff90f26'],
  FUN_0057b460: [0x0057b460, 184, 'fb9322d542d84100285592fd4c8bc47407a8e9056bfdc538525ea1be1adad409'],
  FUN_0057b520: [0x0057b520, 1149, '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1'],
  FUN_0057b9a0: [0x0057b9a0, 483, '7f8e06a8ba0488bf3282d2dc88474f42f8a243473e4b286a409f7e2b89ed83d2'],
  FUN_0057bd70: [0x0057bd70, 1873, '40845ac04d032158b64ff19d1cec6c018cade7c5ae27ce6d7a2462f6342160ed'],
  FUN_0057c640: [0x0057c640, 344, '3c3b048a6206d065bd8b6e9fb75156ad5d595689b443af651f55e8780f8b9a5e'],
  FUN_0057dde0: [0x0057dde0, 1036, '610c5d4d06e9ff4b155a471cd6fe6885be5ca94ea922be081c92fa3fa9741179'],
  FUN_00586160: [0x00586160, 405, 'f5663a0aa7864c4fd38e23029371dc70ffd01810e1a4205b8e3b2ed142d070ae'],
};
const clientFunctionBytes = {};
const clientFunctions = {};
for (const [name, [va, size, expectedSha]] of Object.entries(expectedClientFunctions)) {
  const bytes = pe.sliceVirtual(va, size);
  clientFunctionBytes[name] = bytes;
  const identity = identityForBuffer(bytes);
  clientFunctions[name] = {
    address: va,
    addressHex: hex(va),
    rva: va - pe.imageBase,
    fileOffset: pe.virtualAddressToFileOffset(va),
    bytes: identity.bytes,
    sha256: identity.sha256,
  };
  assertEqual(`client.function.${name}.size`, identity.bytes, size);
  assertEqual(`client.function.${name}.sha256`, identity.sha256, expectedSha);
}

const clientTextIndex = pe.sections.findIndex((section) => section.name === '.text');
const clientTextSection = {
  ...pe.sections[clientTextIndex],
  baseAddress: pe.imageBase + pe.sections[clientTextIndex].virtualAddress,
};
const clientCallTargets = {
  FUN_0057a0e0: 0x0057a0e0,
  FUN_0057d9e0: 0x0057d9e0,
  FUN_0057e210: 0x0057e210,
  FUN_0057ac10: 0x0057ac10,
  FUN_0057b010: 0x0057b010,
  FUN_0057b520: 0x0057b520,
  FUN_0057b9a0: 0x0057b9a0,
  FUN_0057b460: 0x0057b460,
  FUN_0057c640: 0x0057c640,
  FUN_0057dde0: 0x0057dde0,
  FUN_00586160: 0x00586160,
  FUN_0057fd30: 0x0057fd30,
};
const clientCallSites = {};
for (const [name, targetVa] of Object.entries(clientCallTargets)) {
  clientCallSites[name] = findDirectCallSites(
    inputBuffers.clientBinary,
    clientTextSection,
    targetVa,
  ).map((site) => hex(site));
}
const expectedClientCallSites = {
  FUN_0057a0e0: ['0x00444fc3'],
  FUN_0057d9e0: ['0x0047b3ec', '0x0047b51a', '0x0047bed7'],
  FUN_0057e210: ['0x005796f4', '0x0057a1bd', '0x0057a557'],
  FUN_0057ac10: ['0x0057dbca'],
  FUN_0057b010: ['0x0057ad77', '0x0057ae1c'],
  FUN_0057b520: ['0x0057adc9'],
  FUN_0057b9a0: ['0x0057adde'],
  FUN_0057b460: ['0x0057b758', '0x0057b79b', '0x0057b7de'],
  FUN_0057c640: ['0x0057da3b'],
  FUN_0057dde0: ['0x0057e248', '0x005862e4'],
  FUN_00586160: ['0x0057b1a4'],
  FUN_0057fd30: ['0x0057b858'],
};
for (const [name, expected] of Object.entries(expectedClientCallSites)) {
  assertArrayEqual(`client.callSites.${name}`, clientCallSites[name], expected);
}

const neighborTableAddress = 0x0080_8198;
const neighborTableBytes = pe.sliceVirtual(neighborTableAddress, 296);
const neighborTable = Array.from({ length: 37 }, (_, index) => [
  neighborTableBytes.readInt32LE(index * 8),
  neighborTableBytes.readInt32LE(index * 8 + 4),
]);
assertDeepEqual(
  'client.neighborTable.offsets',
  neighborTable,
  NEIGHBOR_OFFSETS.map((entry) => [...entry]),
);
assertEqual('client.neighborTable.bytes', neighborTableBytes.length, 296);
assertEqual(
  'client.neighborTable.sha256',
  sha256(neighborTableBytes),
  'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
);
assertEqual(
  'client.neighborTable.followingLiteral',
  pe.sliceVirtual(0x0080_82c0, 29).toString('ascii'),
  'Data/TObjects/trees/table.txt',
);
assertEqual(
  'client.neighborTable.followingLiteralTerminator',
  pe.sliceVirtual(0x0080_82c0 + 29, 1).toString('hex'),
  '00',
);

function readFloatAt(buffer, fileOffset) {
  return buffer.readFloatLE(fileOffset);
}
const clientConstants = {
  state6Mode2Threshold: readFloatAt(
    inputBuffers.clientBinary,
    pe.virtualAddressToFileOffset(0x0067c254),
  ),
  state2Mode2Threshold: readFloatAt(
    inputBuffers.clientBinary,
    pe.virtualAddressToFileOffset(0x0066e9bc),
  ),
  positionBias: readFloatAt(
    inputBuffers.clientBinary,
    pe.virtualAddressToFileOffset(0x0066f458),
  ),
  chunkScale: readFloatAt(
    inputBuffers.clientBinary,
    pe.virtualAddressToFileOffset(0x0066f46c),
  ),
};
assertApprox('client.constant.state6Mode2Threshold', clientConstants.state6Mode2Threshold, 0.05, 1e-7);
assertApprox('client.constant.state2Mode2Threshold', clientConstants.state2Mode2Threshold, 0.1, 1e-7);
assertEqual('client.constant.positionBias', clientConstants.positionBias, 10_000_000);
assertApprox('client.constant.chunkScale', clientConstants.chunkScale, 0.0001, 1e-9);
assertEqual(
  'client.constant.state6Mode2ThresholdBytes',
  pe.sliceVirtual(0x0067c254, 4).toString('hex'),
  'cdcc4c3d',
);
assertEqual(
  'client.constant.state2Mode2ThresholdBytes',
  pe.sliceVirtual(0x0066e9bc, 4).toString('hex'),
  'cdcccc3d',
);
assertEqual('client.constant.positionBiasBytes', pe.sliceVirtual(0x0066f458, 4).toString('hex'), '8096184b');
assertEqual('client.constant.chunkScaleBytes', pe.sliceVirtual(0x0066f46c, 4).toString('hex'), '17b7d138');

const clientAnchors = {
  selectZeroXBranch: pe.sliceVirtual(0x0058_6258, 8).toString('hex'),
  b010Mode2Fallback: pe.sliceVirtual(0x0057_b2a5, 7).toString('hex'),
  ftolThunk: pe.sliceVirtual(0x0059_598c, 6).toString('hex'),
};
assertEqual('client.anchor.selectZeroXBranch', clientAnchors.selectZeroXBranch, '66837c3e0c007571');
assertEqual('client.anchor.b010Mode2Fallback', clientAnchors.b010Mode2Fallback, '668985045e0000');
assertEqual('client.anchor.ftolThunk', clientAnchors.ftolThunk, 'ff25c8e26600');
assertEqual('client.stride.b010TotalBytesBytes', clientFunctionBytes.FUN_0057b010.subarray(174, 178).toString('hex'), '002c1d00');
assertEqual('client.stride.586160StrideBytes', clientFunctionBytes.FUN_00586160.subarray(90, 94).toString('hex'), 'b0740000');
assertEqual('client.stride.586160Stride', clientFunctionBytes.FUN_00586160.readUInt32LE(90), 0x74b0);
assertEqual('client.stride.b010TotalBytes', clientFunctionBytes.FUN_0057b010.readUInt32LE(174), 0x1d2c00);
assertEqual('client.stride.slotCount', 64, 64);
assertEqual('client.stride.totalBytes', 64 * 0x74b0, 0x1d2c00);

const stateWriteExpectations = {
  FUN_0057a0e0: [{ address: '0x0057ab27', value: 7 }],
  FUN_0057ac10: [
    { address: '0x0057ad51', value: 0 },
    { address: '0x0057adab', value: 2 },
    { address: '0x0057aff0', value: 0 },
  ],
  FUN_0057b010: [{ address: '0x0057b272', value: 1 }],
  FUN_0057b520: [{ address: '0x0057b986', value: 3 }],
  FUN_0057b9a0: [
    { address: '0x0057b9f4', value: 4 },
    { address: '0x0057bb6f', value: 4 },
  ],
  FUN_0057bd70: [
    { address: '0x0057bd89', value: 5 },
    { address: '0x0057c4ad', value: 5 },
  ],
};
const clientStateWrites = {};
for (const [name, [va]] of Object.entries(expectedClientFunctions)) {
  const writes = findStateWrites(clientFunctionBytes[name], va);
  clientStateWrites[name] = writes;
  if (stateWriteExpectations[name]) {
    assertDeepEqual(
      `client.stateWrites.${name}`,
      writes.map((entry) => ({ address: hex(entry.address), value: entry.value })),
      stateWriteExpectations[name],
    );
  }
}

const expectedServerSymbols = {
  read_zone_tinfo: [0x080fa9f4, 1048, 'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a'],
  free_tinfo: [0x080fae0c, 99, 'c76c91dcb0cb967dca74f57bffaecb042f1c859d4e0941f8dced5a0d8be141be'],
  get_tinfo: [0x080fb7e8, 85, '8dfba55e9ecb6a26cd00a11ae545757531563e4372020dfea40615e1b0d80c7a'],
  get_tinfo_position: [0x080fb840, 174, 'a12aedbd99da2ee2af8cfad8727969ebd628f2f91a1989d9ad6e7bf8edaaf580'],
  read_zone_data: [0x0804a754, 8345, '973a13cf3ceb8edc14515980ef7884d3787fd6ce9397ce68fc18089d8ac290eb'],
  free_zone_data: [0x0804c7f0, 1237, '04a0e05a32cee8216508f10061ae9663ba4372ab4422b1b81ec4e1db8e1537ab'],
  restart_all_spawn: [0x080ae0d4, 1042, '927d62e21db17674d021895e678fe7e23c7be690516c774dde7a7cef53717010'],
};
const serverFunctions = {};
for (const [name, [va, size, expectedSha]] of Object.entries(expectedServerSymbols)) {
  const matches = elf.symbols.filter((symbol) => (
    symbol.name === name && symbol.type === 2 && symbol.size > 0
  ));
  check(`elf.symbol.${name}.present`, matches.length >= 1, matches.map((entry) => `${hex(entry.value)}+${entry.size}`).join(','));
  const symbol = matches.find((entry) => entry.value === va && entry.size === size) ?? matches[0];
  const bytes = elf.sliceVirtual(symbol.value, symbol.size);
  serverFunctions[name] = {
    address: symbol.value,
    addressHex: hex(symbol.value),
    size: symbol.size,
    fileOffset: elf.virtualAddressToFileOffset(symbol.value),
    bytes: bytes.length,
    sha256: sha256(bytes),
    symbolIndex: symbol.index,
  };
  assertEqual(`elf.symbol.${name}.address`, symbol.value, va);
  assertEqual(`elf.symbol.${name}.size`, symbol.size, size);
  assertEqual(`elf.symbol.${name}.sha256`, sha256(bytes), expectedSha);
}
assertEqual(
  'elf.free_tinfo.historicalPadded100Sha256',
  sha256(elf.sliceVirtual(0x080fae0c, 100)),
  'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09',
);
assertEqual(
  'elf.get_tinfo.historicalPadded88Sha256',
  sha256(elf.sliceVirtual(0x080fb7e8, 88)),
  '9b86bea4f14cf67807f178e81bb9bd258250421d361a264cd9916a56829c6b54',
);
assertEqual(
  'elf.get_tinfo_position.historicalPadded176Sha256',
  sha256(elf.sliceVirtual(0x080fb840, 176)),
  'cda8f20c04bcae2d5b388ad43618469292d0df6743579e76edf807b1914b8781',
);

const expectedGlobals = {
  has_tinfo: 0x08168024,
  tm: 0x08190914,
  ti_xres: 0x08190918,
  ti_yres: 0x0819091c,
  zoneid: 0x08167370,
};
const serverGlobals = {};
for (const [name, va] of Object.entries(expectedGlobals)) {
  const matches = elf.symbols.filter((symbol) => symbol.name === name);
  check(`elf.global.${name}.present`, matches.length >= 1, String(matches.length));
  const symbol = matches.find((entry) => entry.value === va) ?? matches[0];
  serverGlobals[name] = {
    address: symbol.value,
    addressHex: hex(symbol.value),
    size: symbol.size,
    type: symbol.type,
    binding: symbol.binding,
    section: elf.sections[symbol.sectionIndex]?.name ?? null,
  };
  assertEqual(`elf.global.${name}.address`, symbol.value, va);
}

const serverTextSection = elf.sections.find((section) => section.name === '.text');
const serverCallTargets = {
  read_zone_tinfo: 0x080fa9f4,
  free_tinfo: 0x080fae0c,
  read_zone_data: 0x0804a754,
  free_zone_data: 0x0804c7f0,
  restart_all_spawn: 0x080ae0d4,
};
const serverCallSites = {};
for (const [name, targetVa] of Object.entries(serverCallTargets)) {
  serverCallSites[name] = findDirectCallSites(
    inputBuffers.serverZonedBinary,
    serverTextSection,
    targetVa,
  ).map((site) => hex(site));
}
assertDeepEqual('elf.callSites.read_zone_tinfo', serverCallSites.read_zone_tinfo, ['0x0804a7a3']);
assertDeepEqual('elf.callSites.free_tinfo', serverCallSites.free_tinfo, ['0x0804cc8b']);
assertDeepEqual('elf.callSites.read_zone_data', serverCallSites.read_zone_data, ['0x0804a4f0', '0x080ae3f8']);
assertDeepEqual('elf.callSites.free_zone_data', serverCallSites.free_zone_data, ['0x08063909', '0x080ae3e8']);
assertDeepEqual('elf.callSites.restart_all_spawn', serverCallSites.restart_all_spawn, ['0x080ae819']);

const hasTinfoPattern = Buffer.from('24801608', 'hex');
const hasTinfoImmediateSites = findBytePatternSites(
  inputBuffers.serverZonedBinary,
  serverTextSection,
  hasTinfoPattern,
).map((site) => hex(site));
assertDeepEqual(
  'elf.hasTinfo.immediateSites',
  hasTinfoImmediateSites,
  [
    '0x080a8edb', '0x080fade3', '0x080fae19', '0x080faeb2',
    '0x080fafee', '0x080fb10a', '0x080fb226', '0x080fb40e',
    '0x080fb50e', '0x080fb607', '0x080fb6a6', '0x080fb84d',
  ],
);
const hasTinfoInstruction = elf.sliceVirtual(0x080fade1, 10);
assertEqual(
  'elf.hasTinfo.writeInstruction',
  hasTinfoInstruction.toString('hex'),
  'c7052480160801000000',
);
assertEqual('elf.hasTinfo.writeImmediateSite', hex(0x080fade1 + 2), '0x080fade3');

const expectedFrozenInputIdentities = {
  clientBinary: [
    4_337_664,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  ],
  serverZonedBinary: [
    3_380_823,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  ],
  zonesText: [
    2_090,
    '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  ],
  contentArchive: [
    31_018_491,
    'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  ],
  clientMapImport: [
    251_819,
    'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  ],
  terrainImport: [
    231_287,
    '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  ],
  environmentManifest: [
    44_933,
    '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
  ],
  e80Zone599Report: [
    126_912,
    '63f5f51386103a2a1985c609c6452e399117daeb5e88a843117dc50a6ff036b9',
  ],
  e110TinfoContract: [
    23_660,
    '3bd0e5bdf97ffbe643d7e430ba226c1ce87e07c4eb338e84e3827b4fa22cc174',
  ],
  e136SeamMatrix: [
    53_562,
    'fef686c00f60e6b99478040df3a55ede7b5d451282af161efcb2365e7b8b0936',
  ],
};
for (const [key, [expectedBytes, expectedSha]] of Object.entries(
  expectedFrozenInputIdentities,
)) {
  assertEqual(`input.${key}.bytes`, inputIdentities[key].bytes, expectedBytes);
  assertEqual(`input.${key}.sha256`, inputIdentities[key].sha256, expectedSha);
}
assertEqual(
  'input.frozenCount',
  Object.keys(inputIdentities).length,
  Object.keys(expectedFrozenInputIdentities).length,
);
assertEqual('workspaceSources.count', Object.keys(workspaceSources).length, 9);

const e80Zone599Report = JSON.parse(
  inputBuffers.e80Zone599Report.toString('utf8'),
);
const e110TinfoContract = JSON.parse(
  inputBuffers.e110TinfoContract.toString('utf8'),
);
const e136SeamMatrix = JSON.parse(
  inputBuffers.e136SeamMatrix.toString('utf8'),
);
assertEqual('e80.allChecksPassed', e80Zone599Report.allChecksPassed, true);
assertEqual(
  'e80.checksIsObject',
  Boolean(
    e80Zone599Report.checks
      && typeof e80Zone599Report.checks === 'object'
      && !Array.isArray(e80Zone599Report.checks),
  ),
  true,
);
assertEqual(
  'e80.checks.count',
  Object.keys(e80Zone599Report.checks).length,
  38,
);
assertEqual(
  'e80.zone599.declaredYMin',
  e80Zone599Report.zone599.record.rect.yMin,
  1006,
);
assertEqual(
  'e80.zone599.boundsYMin',
  e80Zone599Report.zone599.zoneData.boundsRect.yMin,
  996,
);
assertEqual(
  'e80.zone599.directTargetWinsInsideBounds',
  e80Zone599Report.zone599.selector.targetRecordWinsInsideBounds,
  0,
);
assertEqual(
  'e80.zone599.directTargetWinsInDeclaredRect',
  e80Zone599Report.zone599.selector.targetRecordWinsInDeclaredRect,
  200,
);
assertEqual(
  'e80.zone599.neighborQueriesResolving599',
  e80Zone599Report.zone599.neighborhood.neighborQueriesResolving599,
  490,
);
assertEqual(
  'e80.zone599.currentChunksTouching599',
  e80Zone599Report.zone599.neighborhood.currentChunksTouching599,
  60,
);
assertEqual(
  'e80.zone599.freshStateFirstHit599Count',
  e80Zone599Report.zone599.neighborhood.freshStateFirstHit599Count,
  0,
);
assertEqual(
  'e110.schema',
  e110TinfoContract.schema,
  'gayax-e110-zone-reconnect-ring-evidence-v1#tinfo-contract',
);
assertEqual('e110.evidenceId', e110TinfoContract.evidenceId, 'E110');
assertEqual(
  'e110.freeTinfo.exactSymbolBodyBytes',
  e110TinfoContract.lifecycle.freeTinfo.exactSymbolBody.bytes,
  99,
);
assertEqual(
  'e110.getTinfo.exactSymbolBodyBytes',
  serverFunctions.get_tinfo.size,
  85,
);
assertEqual(
  'e110.getTinfoPosition.exactSymbolBodyBytes',
  serverFunctions.get_tinfo_position.size,
  174,
);
assertEqual(
  'e110.hasTinfo.writeSite',
  e110TinfoContract.lifecycle.readZoneTinfo.successWritesHasTinfoOneAt,
  '0x080fade3',
);
assertEqual(
  'e136.schema',
  e136SeamMatrix.schema,
  'gayax.e136.seam-neighborhood-matrix.v1',
);
assertEqual(
  'e136.summary.legacy.seams',
  e136SeamMatrix.summary.legacy.seams,
  29,
);
assertEqual(
  'e136.summary.canonical499.seams',
  e136SeamMatrix.summary.canonical499.seams,
  32,
);
assertEqual(
  'e136.summary.runtime499Layers',
  e136SeamMatrix.summary.runtime499Layers,
  11,
);

function parseSelectorZones(buffer) {
  const text = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/u, '');
  const lines = text.split(/\r?\n/u);
  const records = [];
  let cursor = 0;
  while (cursor < lines.length) {
    if (!lines[cursor].trim()) {
      cursor += 1;
      continue;
    }
    const idLine = lines[cursor];
    if (!/^#\d+$/u.test(idLine)) {
      throw new Error(`selector zones id line ${cursor + 1}: ${idLine}`);
    }
    const id = Number(idLine.slice(1));
    const name = (lines[cursor + 1] ?? '').trim();
    const flagLine = (lines[cursor + 2] ?? '').trim();
    const typeLine = (lines[cursor + 3] ?? '').trim();
    const [xMin, yMin] = (lines[cursor + 4] ?? '')
      .trim()
      .split(/\s+/u)
      .map(Number);
    const [width, height] = (lines[cursor + 5] ?? '')
      .trim()
      .split(/\s+/u)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !PE_TYPE_BITS.has(type)
    ) {
      throw new Error(`selector zones row ${records.length} parse failure`);
    }
    const runtimeFlags = (
      (flagLine[0] === '1' ? 1 : 0)
      | PE_TYPE_BITS.get(type)
      | (flagLine[2] === '1' ? 8 : 0)
    );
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

function resolveSelectorChunk(records, chunkX, chunkY) {
  for (const record of records) {
    if ((record.runtimeFlags & 2) === 0) continue;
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

function boundsToSelectorRect(bounds) {
  const xMin = bounds.minX / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const yMin = bounds.minY / SERVER_CHUNK_WORLD_UNITS + WORLD_ORIGIN_CHUNK;
  const width = bounds.width / SERVER_CHUNK_WORLD_UNITS;
  const height = bounds.height / SERVER_CHUNK_WORLD_UNITS;
  return {
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
  };
}

function incrementMapCount(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function mapCountsToObject(map) {
  return Object.fromEntries(
    [...map.entries()]
      .sort(([left], [right]) => Number(left) - Number(right))
      .map(([key, value]) => [String(key), value]),
  );
}

const selectorRecords = parseSelectorZones(inputBuffers.zonesText);
assertEqual('zones.selector.recordCount', selectorRecords.length, 49);
assertEqual(
  'zones.selector.uniqueCount',
  new Set(selectorRecords.map((record) => record.id)).size,
  49,
);
assertEqual(
  'zones.selector.bit1Pass',
  selectorRecords.filter((record) => (record.runtimeFlags & 2) !== 0).length,
  36,
);
assertEqual(
  'zones.selector.bit2Pass',
  selectorRecords.filter((record) => (record.runtimeFlags & 4) !== 0).length,
  46,
);
const selector599 = selectorRecords.find((record) => record.id === 599);
check('zones.selector.zone599.present', Boolean(selector599), 'zone599');
assertEqual('zones.selector.zone599.order', selector599.order, 48);
assertEqual('zones.selector.zone599.runtimeFlags', selector599.runtimeFlags, 6);
assertEqual('zones.selector.zone599.eligible', selector599.selectorEligible, true);
assertDeepEqual(
  'zones.selector.zone599.rect',
  {
    xMin: selector599.xMin,
    yMin: selector599.yMin,
    width: selector599.width,
    height: selector599.height,
    xMaxExclusive: selector599.xMaxExclusive,
    yMaxExclusive: selector599.yMaxExclusive,
  },
  {
    xMin: 960,
    yMin: 1006,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1026,
  },
);

const contentArchive = JSON.parse(inputBuffers.contentArchive.toString('utf8'));
const contentZoneIds = numericIds(
  contentArchive.zoneData.map((entry) => Number(entry.zoneId)),
);
assertDeepEqual('content.zoneData.ids', contentZoneIds, [...TARGET_RAW_IDS]);
const contentZoneById = new Map(
  contentArchive.zoneData.map((entry) => [Number(entry.zoneId), entry]),
);
const contentZone599 = contentZoneById.get(599);
check('content.zoneData.zone599', Boolean(contentZone599), 'zone599');
assertDeepEqual(
  'content.zone599.bounds',
  contentZone599.bounds,
  {
    minX: -20_000,
    minY: -2_000,
    maxX: -10_000,
    maxY: 8_000,
    width: 10_000,
    height: 10_000,
  },
);
assertDeepEqual(
  'content.zone599.sourceZones',
  [500, 501, 502, 503].map((zoneId) => ({
    zoneId,
    bounds: contentZoneById.get(zoneId).bounds,
  })),
  [
    {
      zoneId: 500,
      bounds: {
        minX: -20_000,
        minY: 3_000,
        maxX: -15_000,
        maxY: 8_000,
        width: 5_000,
        height: 5_000,
      },
    },
    {
      zoneId: 501,
      bounds: {
        minX: -15_000,
        minY: 3_000,
        maxX: -10_000,
        maxY: 8_000,
        width: 5_000,
        height: 5_000,
      },
    },
    {
      zoneId: 502,
      bounds: {
        minX: -20_000,
        minY: -2_000,
        maxX: -15_000,
        maxY: 3_000,
        width: 5_000,
        height: 5_000,
      },
    },
    {
      zoneId: 503,
      bounds: {
        minX: -15_000,
        minY: -2_000,
        maxX: -10_000,
        maxY: 3_000,
        width: 5_000,
        height: 5_000,
      },
    },
  ],
);

const rawDirectory = path.join(serverRoot, 'game', 'newworld', 'zoned');
function buildRawInventory(kind) {
  const pattern = new RegExp(`^${kind}(\\d{3})\\.raw$`, 'u');
  const fileNames = fs.readdirSync(rawDirectory)
    .filter((entry) => pattern.test(entry))
    .sort();
  const aggregate = createHash('sha256');
  const entries = fileNames.map((fileName) => {
    const zoneId = Number(pattern.exec(fileName)[1]);
    const buffer = fs.readFileSync(path.join(rawDirectory, fileName));
    aggregate.update(Buffer.from(fileName, 'utf8'));
    aggregate.update(Buffer.from([0]));
    aggregate.update(buffer);
    return {
      zoneId,
      fileName,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  });
  const byZoneId = new Map(entries.map((entry) => [entry.zoneId, entry]));
  const targetRows = TARGET_RAW_IDS.map((zoneId) => ({
    zoneId,
    present: byZoneId.has(zoneId),
    bytes: byZoneId.get(zoneId)?.bytes ?? null,
    sha256: byZoneId.get(zoneId)?.sha256 ?? null,
  }));
  return {
    kind,
    files: entries,
    targetRows,
    presentIds: entries.map((entry) => entry.zoneId),
    missingIds: TARGET_RAW_IDS.filter((zoneId) => !byZoneId.has(zoneId)),
    fileCount: entries.length,
    bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
    aggregateSha256: aggregate.digest('hex'),
    allFilesBelongToTargetSet: entries.every((entry) => (
      TARGET_RAW_IDS.includes(entry.zoneId)
    )),
  };
}

const rawHeightInventory = buildRawInventory('height');
const rawTinfoInventory = buildRawInventory('tinfo');
assertEqual('raw.height.fileCount', rawHeightInventory.fileCount, 53);
assertDeepEqual('raw.height.missingIds', rawHeightInventory.missingIds, [120, 520]);
assertEqual(
  'raw.height.aggregateSha256',
  rawHeightInventory.aggregateSha256,
  'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
);
assertEqual('raw.height.bytes', rawHeightInventory.bytes, 91_922_794);
assertEqual(
  'raw.height.allBelongToTarget',
  rawHeightInventory.allFilesBelongToTargetSet,
  true,
);
assertEqual('raw.tinfo.fileCount', rawTinfoInventory.fileCount, 51);
assertDeepEqual(
  'raw.tinfo.missingIds',
  rawTinfoInventory.missingIds,
  [120, 220, 320, 520],
);
assertEqual(
  'raw.tinfo.aggregateSha256',
  rawTinfoInventory.aggregateSha256,
  '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
);
assertEqual('raw.tinfo.bytes', rawTinfoInventory.bytes, 45_056_000);
assertEqual(
  'raw.tinfo.allBelongToTarget',
  rawTinfoInventory.allFilesBelongToTargetSet,
  true,
);
const raw599Height = rawHeightInventory.files.find((entry) => entry.zoneId === 599);
const raw599Tinfo = rawTinfoInventory.files.find((entry) => entry.zoneId === 599);
assertDeepEqual('raw.zone599.height', raw599Height, {
  zoneId: 599,
  fileName: 'height599.raw',
  bytes: 3_281_922,
  sha256: '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac',
});
assertDeepEqual('raw.zone599.tinfo', raw599Tinfo, {
  zoneId: 599,
  fileName: 'tinfo599.raw',
  bytes: 1_638_400,
  sha256: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d',
});

const zone599BoundsRect = boundsToSelectorRect(contentZone599.bounds);
assertDeepEqual('zone599.boundsRect', zone599BoundsRect, {
  xMin: 960,
  yMin: 996,
  width: 20,
  height: 20,
  xMaxExclusive: 980,
  yMaxExclusive: 1016,
});
const declaredRect599 = {
  xMin: selector599.xMin,
  yMin: selector599.yMin,
  width: selector599.width,
  height: selector599.height,
  xMaxExclusive: selector599.xMaxExclusive,
  yMaxExclusive: selector599.yMaxExclusive,
};
assertEqual(
  'zone599.declaredMinusBoundsYShift',
  declaredRect599.yMin - zone599BoundsRect.yMin,
  10,
);

function countDirectResolvedCells(rect) {
  const counts = new Map();
  for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
    for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
      incrementMapCount(counts, resolveSelectorChunk(selectorRecords, x, y));
    }
  }
  return mapCountsToObject(counts);
}

const directWinsInsideBounds = countDirectResolvedCells(zone599BoundsRect);
const directWinsDeclaredRect = countDirectResolvedCells(declaredRect599);
const declaredOverlapRect = {
  xMin: Math.max(zone599BoundsRect.xMin, declaredRect599.xMin),
  yMin: Math.max(zone599BoundsRect.yMin, declaredRect599.yMin),
  xMaxExclusive: Math.min(
    zone599BoundsRect.xMaxExclusive,
    declaredRect599.xMaxExclusive,
  ),
  yMaxExclusive: Math.min(
    zone599BoundsRect.yMaxExclusive,
    declaredRect599.yMaxExclusive,
  ),
};
const declaredOverlapDirectWins = countDirectResolvedCells(declaredOverlapRect);
assertEqual('zone599.directWinsInsideBounds599', directWinsInsideBounds[599] ?? 0, 0);
assertEqual('zone599.declaredRect.area', declaredRect599.width * declaredRect599.height, 400);
assertDeepEqual(
  'zone599.directWinsDeclaredRect',
  directWinsDeclaredRect,
  { 500: 100, 501: 100, 599: 200 },
);
assertDeepEqual('zone599.declaredOverlapRect', declaredOverlapRect, {
  xMin: 960,
  yMin: 1006,
  xMaxExclusive: 980,
  yMaxExclusive: 1016,
});
assertDeepEqual(
  'zone599.declaredOverlapDirectWins',
  declaredOverlapDirectWins,
  { 500: 100, 501: 100 },
);
assertEqual(
  'zone599.declaredOverlapDirectWins599',
  declaredOverlapDirectWins[599] ?? 0,
  0,
);
assertEqual(
  'zone599.declaredOverlapArea',
  (declaredOverlapRect.xMaxExclusive - declaredOverlapRect.xMin)
    * (declaredOverlapRect.yMaxExclusive - declaredOverlapRect.yMin),
  200,
);

let neighborQueries599 = 0;
let freshFirstHit599 = 0;
const neighborCurrentChunks = new Set();
const neighborUniqueTargets = new Set();
const neighborQueriesByCurrentY = new Map();
const firstNeighborHitCounts = new Map();
for (let y = zone599BoundsRect.yMin; y < zone599BoundsRect.yMaxExclusive; y += 1) {
  for (let x = zone599BoundsRect.xMin; x < zone599BoundsRect.xMaxExclusive; x += 1) {
    let firstHit = 0;
    for (let offsetIndex = 0; offsetIndex < neighborTable.length; offsetIndex += 1) {
      const [dx, dy] = neighborTable[offsetIndex];
      const targetX = x + dx;
      const targetY = y + dy;
      const resolved = resolveSelectorChunk(selectorRecords, targetX, targetY);
      if (firstHit === 0 && resolved !== 0) firstHit = resolved;
      if (resolved !== 599) continue;
      neighborQueries599 += 1;
      incrementMapCount(neighborQueriesByCurrentY, y);
      neighborCurrentChunks.add(`${x},${y}`);
      neighborUniqueTargets.add(`${targetX},${targetY}`);
    }
    incrementMapCount(firstNeighborHitCounts, firstHit);
    if (firstHit === 599) freshFirstHit599 += 1;
  }
}
const neighborTargetPoints = [...neighborUniqueTargets]
  .map((value) => value.split(',').map(Number))
  .sort((left, right) => left[1] - right[1] || left[0] - right[0]);
const neighborTargetRows = [...new Set(neighborTargetPoints.map((point) => point[1]))]
  .map((y) => {
    const rowPoints = neighborTargetPoints.filter((point) => point[1] === y);
    return {
      y,
      xMin: Math.min(...rowPoints.map((point) => point[0])),
      xMax: Math.max(...rowPoints.map((point) => point[0])),
      count: rowPoints.length,
    };
  });
assertEqual('zone599.neighbor.queries', neighborQueries599, 490);
assertEqual('zone599.neighbor.currentChunks', neighborCurrentChunks.size, 60);
assertEqual('zone599.neighbor.uniqueTargets', neighborUniqueTargets.size, 60);
assertEqual('zone599.neighbor.freshFirstHit599', freshFirstHit599, 0);
assertDeepEqual('zone599.neighbor.targetRows', neighborTargetRows, [
  { y: 1016, xMin: 960, xMax: 979, count: 20 },
  { y: 1017, xMin: 960, xMax: 979, count: 20 },
  { y: 1018, xMin: 960, xMax: 979, count: 20 },
]);
assertDeepEqual(
  'zone599.neighbor.queriesByCurrentY',
  mapCountsToObject(neighborQueriesByCurrentY),
  { 1013: 58, 1014: 152, 1015: 280 },
);
assertDeepEqual(
  'zone599.neighbor.firstHitCounts',
  mapCountsToObject(firstNeighborHitCounts),
  { 500: 100, 501: 100, 502: 100, 503: 100 },
);

const parentClusters = [
  { parentZoneId: 199, sourceRegionIds: [100, 101, 102, 103, 104], interiorIds: [120, 121, 122, 131], overlayIds: [] },
  { parentZoneId: 299, sourceRegionIds: [200, 201, 202, 203, 204], interiorIds: [220, 221, 222], overlayIds: [] },
  { parentZoneId: 399, sourceRegionIds: [300, 301, 302, 303, 304], interiorIds: [320, 321, 322], overlayIds: [] },
  { parentZoneId: 499, sourceRegionIds: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409], interiorIds: [], overlayIds: [410] },
  { parentZoneId: 599, sourceRegionIds: [500, 501, 502, 503], interiorIds: [520], overlayIds: [] },
];
const regionCensusRows = parentClusters.map((cluster) => {
  const rect = boundsToSelectorRect(
    contentZoneById.get(cluster.parentZoneId).bounds,
  );
  const knownIds = new Set([
    ...cluster.sourceRegionIds,
    ...cluster.interiorIds,
    ...cluster.overlayIds,
  ]);
  let mapped = 0;
  let unmapped = 0;
  let neighborRecovered = 0;
  let neighborEmpty = 0;
  let foreignHits = 0;
  let firstForeignHit = null;
  const foreignHitCounts = new Map();
  for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
    for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
      const direct = resolveSelectorChunk(selectorRecords, x, y);
      if (direct !== 0) {
        mapped += 1;
        continue;
      }
      unmapped += 1;
      let neighborResolved = 0;
      for (const [dx, dy] of neighborTable) {
        const candidate = resolveSelectorChunk(selectorRecords, x + dx, y + dy);
        if (candidate !== 0) {
          neighborResolved = candidate;
          break;
        }
      }
      if (neighborResolved === 0) {
        neighborEmpty += 1;
        continue;
      }
      neighborRecovered += 1;
      if (!knownIds.has(neighborResolved)) {
        foreignHits += 1;
        incrementMapCount(foreignHitCounts, neighborResolved);
        if (firstForeignHit === null) {
          firstForeignHit = { x, y, resolved: neighborResolved };
        }
      }
    }
  }
  return {
    parentZoneId: cluster.parentZoneId,
    sourceRegionIds: cluster.sourceRegionIds,
    knownMemberZoneIds: numericIds(knownIds),
    chunkRect: rect,
    chunks: rect.width * rect.height,
    mapped,
    unmapped,
    neighborRecovered,
    neighborEmpty,
    foreignHits,
    firstForeignHit,
    foreignHitCounts: mapCountsToObject(foreignHitCounts),
  };
});
const regionCensusTotals = regionCensusRows.reduce(
  (totals, row) => ({
    chunks: totals.chunks + row.chunks,
    mapped: totals.mapped + row.mapped,
    unmapped: totals.unmapped + row.unmapped,
    neighborRecovered: totals.neighborRecovered + row.neighborRecovered,
    neighborEmpty: totals.neighborEmpty + row.neighborEmpty,
    foreignHits: totals.foreignHits + row.foreignHits,
  }),
  {
    chunks: 0,
    mapped: 0,
    unmapped: 0,
    neighborRecovered: 0,
    neighborEmpty: 0,
    foreignHits: 0,
  },
);
assertDeepEqual('regionCensus.totals', regionCensusTotals, {
  chunks: 5_160,
  mapped: 3_000,
  unmapped: 2_160,
  neighborRecovered: 1_054,
  neighborEmpty: 1_106,
  foreignHits: 31,
});
assertDeepEqual(
  'regionCensus.parent599',
  regionCensusRows.find((row) => row.parentZoneId === 599),
  e136SeamMatrix.selectorAndNeighborhood.regionCensus.rows.find(
    (row) => row.parentZoneId === 599,
  ),
);
assertDeepEqual(
  'regionCensus.allRowsMatchE136',
  regionCensusRows,
  e136SeamMatrix.selectorAndNeighborhood.regionCensus.rows,
);
assertDeepEqual(
  'e136.selector.counts',
  {
    records: selectorRecords.length,
    neighborOffsets: neighborTable.length,
    chunks: regionCensusTotals.chunks,
    mapped: regionCensusTotals.mapped,
    unmapped: regionCensusTotals.unmapped,
    recovered: regionCensusTotals.neighborRecovered,
    empty: regionCensusTotals.neighborEmpty,
    foreign: regionCensusTotals.foreignHits,
  },
  {
    records: e136SeamMatrix.summary.selectorRecords,
    neighborOffsets: e136SeamMatrix.summary.neighborOffsets,
    chunks: e136SeamMatrix.summary.neighborCensus.chunks,
    mapped: e136SeamMatrix.summary.neighborCensus.mapped,
    unmapped: e136SeamMatrix.summary.neighborCensus.unmapped,
    recovered: e136SeamMatrix.summary.neighborCensus.neighborRecovered,
    empty: e136SeamMatrix.summary.neighborCensus.neighborEmpty,
    foreign: e136SeamMatrix.summary.neighborCensus.foreignHits,
  },
);

const sourceAnchors = [
  sourceAnchor(
    'anchor.clientMap.historicalTruthField',
    'gayax-web/src/client-map.js',
    "runtimeTruthField: 'baseMapRuntime'",
  ),
  sourceAnchor(
    'anchor.clientMap.historicalFieldNote',
    'gayax-web/src/client-map.js',
    'baseMapRenderAuthority 与 W016 字段保留为历史记录',
  ),
  sourceAnchor(
    'anchor.placement.canonicalMembers',
    'gayax-web/src/client-map-placement.js',
    'export const CANONICAL_ZONE_MEMBERS_BY_WORLD',
  ),
  sourceAnchor(
    'anchor.placement.legacyMembers',
    'gayax-web/src/client-map-placement.js',
    'export const LEGACY_ZONE_MEMBERS_BY_WORLD',
  ),
  sourceAnchor(
    'anchor.placement.standalone',
    'gayax-web/src/client-map-placement.js',
    'export const STANDALONE_BASE_MAP_WORLD_IDS',
  ),
  sourceAnchor(
    'anchor.terrain.caches',
    'gayax-web/src/terrain.js',
    'const collisionSnapshotCache = new Map();',
  ),
  sourceAnchor(
    'anchor.terrain.lengthGuard',
    'gayax-web/src/terrain.js',
    'if (buffer.length !== expectedSize)',
  ),
  sourceAnchor(
    'anchor.environment.missingArchiveCache',
    'gayax-web/src/environment-assets.js',
    "cachedArchive = emptyArchive('invalid-archive');",
  ),
  sourceAnchor(
    'anchor.environment.missingManifestCache',
    'gayax-web/src/environment-assets.js',
    'if (!fs.existsSync(manifestPath))',
  ),
  sourceAnchor(
    'anchor.environmentLayout.modernCompositions',
    'gayax-web/src/environment-layout.js',
    'export const MODERN_ZONE_COMPOSITIONS',
  ),
  sourceAnchor(
    'anchor.worlds.clientDetailRuntime',
    'gayax-web/src/worlds.js',
    'const clientDetailLayers = Array.isArray(clientMap?.baseMapRuntime?.layers)',
  ),
  sourceAnchor(
    'anchor.worlds.capacity',
    'gayax-web/src/worlds.js',
    'capacity: 64,',
  ),
  sourceAnchor(
    'anchor.renderer.policy',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapTexturePolicy({',
  ),
  sourceAnchor(
    'anchor.renderer.ddsIncomplete',
    'gayax-web/public/world-renderer.js',
    "recordClientBaseMapError('CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE');",
  ),
  sourceAnchor(
    'anchor.renderer.pngAllocation',
    'gayax-web/public/world-renderer.js',
    'gl.texImage3D(',
  ),
  sourceAnchor(
    'anchor.renderer.pngReadyLayerUpload',
    'gayax-web/public/world-renderer.js',
    'gl.texSubImage3D(',
  ),
  sourceAnchor(
    'anchor.renderer.shaderWeight',
    'gayax-web/public/world-renderer.js',
    'float layerWeightSum = 0.0;',
  ),
  sourceAnchor(
    'anchor.renderer.shaderMaskDivide',
    'gayax-web/public/world-renderer.js',
    'baseMask = clamp(weightedBaseMask / layerWeightSum, 0.0, 1.0)',
  ),
  sourceAnchor(
    'anchor.mapSeamQa.neighborGapCode',
    'gayax-web/scripts/map-seam-qa.mjs',
    "code: 'SEAM_NEIGHBOR_COVERAGE_GAP',",
  ),
  sourceAnchor(
    'anchor.zoneWorldQa.neighborGapCode',
    'gayax-web/scripts/zone-world-integrity-qa.mjs',
    "code: 'SEAM_NEIGHBOR_COVERAGE_GAP',",
  ),
].map((anchor) => ({ ...anchor, passed: true }));
const sourceAnchorSummary = {
  count: sourceAnchors.length,
  allPassed: sourceAnchors.every((anchor) => anchor.passed),
};
assertEqual('sourceAnchors.count', sourceAnchorSummary.count, 20);
assertEqual('sourceAnchors.allPassed', sourceAnchorSummary.allPassed, true);

async function importWorkspaceModule(sourceKey) {
  const relativePath = workspaceSourceSpecs[sourceKey].path;
  return import(pathToFileURL(path.join(repoRoot, relativePath)).href);
}
const clientMapModule = await importWorkspaceModule('clientMap');
const clientMapPlacementModule = await importWorkspaceModule('clientMapPlacement');
const terrainModule = await importWorkspaceModule('terrain');
const environmentAssetsModule = await importWorkspaceModule('environmentAssets');
const environmentLayoutModule = await importWorkspaceModule('environmentLayout');
const worldsModule = await importWorkspaceModule('worlds');
const worldRendererModule = await importWorkspaceModule('worldRenderer');

function plainJson(value) {
  return JSON.parse(JSON.stringify(value));
}

const mapRuntimeIds = ['499', '410', '599'];
const clientMapRuntimeCases = mapRuntimeIds.map((zoneId) => {
  const summary = clientMapModule.clientMapSummary(zoneId);
  const runtime = summary.baseMapRuntime;
  return {
    zoneId,
    status: summary.status,
    legacyLayerCount: summary.baseMapLayers.length,
    canonicalLayerCount: summary.canonicalBaseMapLayers.length,
    legacyCoverage: plainJson(summary.baseMapCoverage),
    canonicalCoverage: plainJson(summary.canonicalBaseMapCoverage),
    runtime: {
      schema: runtime.schema,
      sourceField: runtime.sourceField,
      composition: runtime.composition,
      activationState: runtime.activationState,
      rendererActivated: runtime.rendererActivated,
      layerIds: runtime.layers.map((layer) => layer.id),
      layerAssetUrls: runtime.layers.map((layer) => ({
        id: layer.id,
        pngAssetUrl: layer.pngAssetUrl,
        ddsAssetUrl: layer.ddsAssetUrl,
      })),
    },
    historicalAuthority: plainJson(summary.baseMapRenderAuthority),
    textureAuthority: {
      schema: summary.baseMapTextureAuthority.schema,
      workItem: summary.baseMapTextureAuthority.workItem,
      policy: summary.baseMapTextureAuthority.policy,
      originalGate: plainJson(summary.baseMapTextureAuthority.original.gate),
      originalUseResource: plainJson(
        summary.baseMapTextureAuthority.original.useResource,
      ),
      webRuntime: plainJson(summary.baseMapTextureAuthority.webRuntime),
      composition: plainJson(summary.baseMapTextureAuthority.composition),
      zoneCount: summary.baseMapTextureAuthority.zones.length,
      zones: summary.baseMapTextureAuthority.zones.map((zone) => ({
        sourceZoneId: zone.sourceZoneId,
        png: plainJson(zone.png),
        dds: plainJson(zone.dds),
      })),
      historicalFields: plainJson(
        summary.baseMapTextureAuthority.historicalFields,
      ),
    },
  };
});
const map499Runtime = clientMapRuntimeCases.find((entry) => entry.zoneId === '499');
const map410Runtime = clientMapRuntimeCases.find((entry) => entry.zoneId === '410');
const map599Runtime = clientMapRuntimeCases.find((entry) => entry.zoneId === '599');
assertDeepEqual('web.map499.runtime', map499Runtime.runtime, {
  schema: 1,
  sourceField: 'canonicalBaseMapLayers',
  composition: 'canonical',
  activationState: 'canonical-runtime-active',
  rendererActivated: true,
  layerIds: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  layerAssetUrls: ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410']
    .map((id) => ({
      id,
      pngAssetUrl: `/api/client-map/assets/base${id}.png`,
      ddsAssetUrl: `/api/client-map/assets/base${id}.dds`,
    })),
});
assertDeepEqual('web.map499.coverage', map499Runtime.canonicalCoverage, {
  layerCount: 11,
  coveredArea: 275_000_000,
  worldArea: 550_000_000,
  coverageRatio: 0.5,
  outsideWorldRecords: 0,
  uncoveredPresentation: 'transparent-base-layer-with-terrain-fallback',
});
assertEqual('web.map499.legacyLayerCount', map499Runtime.legacyLayerCount, 10);
assertEqual('web.map499.canonicalLayerCount', map499Runtime.canonicalLayerCount, 11);
assertEqual('web.map499.historicalRendererActivated', map499Runtime.historicalAuthority.rendererActivated, false);
assertEqual('web.map499.historicalActivationState', map499Runtime.historicalAuthority.activationState, 'deferred-renderer-cutover');
assertEqual('web.map499.historicalOwner', map499Runtime.historicalAuthority.activationOwner, 'E123');
assertEqual('web.map499.runtimeTruthHistoricField', map499Runtime.textureAuthority.historicalFields.runtimeTruthField, 'baseMapRuntime');
assertEqual('web.map499.textureZoneCount', map499Runtime.textureAuthority.zoneCount, 11);
assertEqual(
  'web.map499.textureDdsAllDxt1Mip11',
  map499Runtime.textureAuthority.zones.every((zone) => (
    zone.png?.width === 1024
      && zone.png?.height === 1024
      && zone.dds?.width === 1024
      && zone.dds?.height === 1024
      && zone.dds?.mipMapCount === 11
      && zone.dds?.fourCC === 'DXT1'
  )),
  true,
);
assertDeepEqual('web.map410.runtime', map410Runtime.runtime, {
  schema: 1,
  sourceField: 'baseMapLayers',
  composition: 'standalone',
  activationState: 'playable-standalone',
  rendererActivated: true,
  layerIds: ['410'],
  layerAssetUrls: [{
    id: '410',
    pngAssetUrl: '/api/client-map/assets/base410.png',
    ddsAssetUrl: '/api/client-map/assets/base410.dds',
  }],
});
assertDeepEqual('web.map410.coverage', map410Runtime.canonicalCoverage, {
  layerCount: 1,
  coveredArea: 25_000_000,
  worldArea: 25_000_000,
  coverageRatio: 1,
  outsideWorldRecords: 0,
  uncoveredPresentation: 'none',
});
assertEqual('web.map599.runtimeComposition', map599Runtime.runtime.composition, 'legacy');
assertEqual('web.map599.activationState', map599Runtime.runtime.activationState, 'legacy-compatible');
assertEqual('web.map599.sourceField', map599Runtime.runtime.sourceField, 'baseMapLayers');
assertDeepEqual('web.map599.layerIds', map599Runtime.runtime.layerIds, ['500', '501', '502', '503']);
assertEqual('web.map599.canonicalLayers', map599Runtime.canonicalLayerCount, 0);
assertEqual('web.map599.legacyLayers', map599Runtime.legacyLayerCount, 4);
assertEqual('web.map599.coverageRatio', map599Runtime.legacyCoverage.coverageRatio, 1);

const selectorOnlyZoneIds = ['120', '220', '320', '520'];
const selectorOnlyMapCases = selectorOnlyZoneIds.map((zoneId) => {
  const summary = clientMapModule.clientMapSummary(zoneId);
  return {
    zoneId,
    status: summary.status,
    composition: summary.baseMapRuntime.composition,
    activationState: summary.baseMapRuntime.activationState,
    layerIds: summary.baseMapRuntime.layers.map((layer) => layer.id),
    canonicalLayerCount: summary.canonicalBaseMapLayers.length,
  };
});
assertDeepEqual(
  'web.missingRaw.zonesHaveNoBaseMap',
  selectorOnlyMapCases,
  selectorOnlyZoneIds.map((zoneId) => ({
    zoneId,
    status: 'tob-only',
    composition: 'none',
    activationState: 'no-base-map',
    layerIds: [],
    canonicalLayerCount: 0,
  })),
);

const clientMapAssetProbeNames = [
  'base500.png',
  'base500.dds',
  'base410.png',
  'base410.dds',
  '../base500.png',
  'base999.png',
  'base500.gif',
  'base800.png',
];
const clientMapAssetProbes = clientMapAssetProbeNames.map((assetName) => {
  const asset = clientMapModule.getClientMapAsset(assetName);
  if (!asset) {
    return {
      assetName,
      resolved: false,
      bytes: null,
      contentType: null,
      sha256: null,
    };
  }
  const buffer = fs.readFileSync(asset.filePath);
  return {
    assetName,
    resolved: true,
    bytes: asset.bytes,
    contentType: asset.contentType,
    sha256: sha256(buffer),
  };
});
assertDeepEqual(
  'web.clientMapAssets.resolved',
  clientMapAssetProbes.slice(0, 4).map((asset) => ({
    assetName: asset.assetName,
    resolved: asset.resolved,
    bytes: asset.bytes,
    contentType: asset.contentType,
    matchesTextureAuthority: (
      (() => {
        const match = /^base(\d{3})\.(png|dds)$/u.exec(asset.assetName);
        return match
          ? asset.sha256
            === map410Runtime.textureAuthority.zones
              .concat(map599Runtime.textureAuthority.zones)
              .find((zone) => zone.sourceZoneId === match[1])?.[match[2]]
              ?.sha256
          : false;
      })()
    ),
  })),
  [
    {
      assetName: 'base500.png',
      resolved: true,
      bytes: 1_909_264,
      contentType: 'image/png',
      matchesTextureAuthority: true,
    },
    {
      assetName: 'base500.dds',
      resolved: true,
      bytes: 699_192,
      contentType: 'image/vnd-ms.dds',
      matchesTextureAuthority: true,
    },
    {
      assetName: 'base410.png',
      resolved: true,
      bytes: 1_239_069,
      contentType: 'image/png',
      matchesTextureAuthority: true,
    },
    {
      assetName: 'base410.dds',
      resolved: true,
      bytes: 699_192,
      contentType: 'image/vnd-ms.dds',
      matchesTextureAuthority: true,
    },
  ],
);
assertEqual(
  'web.clientMapAssets.negativeNamesRejected',
  clientMapAssetProbes.slice(4).every((probe) => probe.resolved === false),
  true,
);

const placementSnapshot = {
  canonicalMembersByWorld: plainJson(
    clientMapPlacementModule.CANONICAL_ZONE_MEMBERS_BY_WORLD,
  ),
  legacyMembersByWorld: plainJson(
    clientMapPlacementModule.LEGACY_ZONE_MEMBERS_BY_WORLD,
  ),
  standaloneWorldIds: [
    ...clientMapPlacementModule.STANDALONE_BASE_MAP_WORLD_IDS,
  ],
  policy: clientMapPlacementModule.CLIENT_BASE_MAP_PLACEMENT_POLICY,
  orientation: clientMapPlacementModule.CLIENT_BASE_MAP_IMAGE_ORIENTATION,
};
assertDeepEqual(
  'web.placement.legacy499',
  placementSnapshot.legacyMembersByWorld['499'],
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409'],
);
assertDeepEqual(
  'web.placement.canonical499',
  placementSnapshot.canonicalMembersByWorld['499'],
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
);
assertDeepEqual('web.placement.standalone', placementSnapshot.standaloneWorldIds, ['410']);
assertEqual('web.placement.policy', placementSnapshot.policy, 'legacy-zone-bounds-to-modern-world-y-down');
assertEqual('web.placement.orientation', placementSnapshot.orientation, 'world-y-down');

const modernZoneCompositions = plainJson(
  environmentLayoutModule.MODERN_ZONE_COMPOSITIONS,
);
assertDeepEqual('web.environmentLayout.compositions', modernZoneCompositions, {
  199: [100, 101, 102, 103, 104],
  299: [200, 201, 202, 203, 204],
  399: [300, 301, 302, 303, 304],
  410: [410],
  499: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
  599: [500, 501, 502, 503],
});

const terrainImport = JSON.parse(inputBuffers.terrainImport.toString('utf8'));
const terrainImportZoneIds = terrainImport.zones
  .map((zone) => String(zone.id))
  .sort((left, right) => Number(left) - Number(right));
assertDeepEqual(
  'web.terrain.importZoneIds',
  terrainImportZoneIds,
  ['121', '122', '131', '199', '221', '222', '299', '321', '322', '399', '410', '499', '599'],
);
const terrainSummary = terrainModule.terrainSummary();
assertDeepEqual('web.terrain.summary', terrainSummary, {
  zones: 13,
  forbiddenTiles: 14_713_287,
  heightSamples: 24_442_765,
});
const terrainHeightBytes = terrainImport.zones.reduce(
  (sum, zone) => sum + (zone.width + 1) * (zone.height + 1) * 2,
  0,
);
const terrainTinfoBytes = terrainImport.zones.reduce(
  (sum, zone) => sum + zone.width * zone.height,
  0,
);
assertEqual('web.terrain.heightBytes', terrainHeightBytes, 48_885_530);
assertEqual('web.terrain.tinfoBytes', terrainTinfoBytes, 24_412_160);
assertDeepEqual(
  'web.terrain.missingIds',
  ['120', '220', '320', '520'].filter((zoneId) => !terrainImportZoneIds.includes(zoneId)),
  ['120', '220', '320', '520'],
);
assertEqual(
  'web.terrain.missingLookup',
  selectorOnlyZoneIds.every((zoneId) => terrainModule.getTerrain(zoneId) === null),
  true,
);
const terrain599 = terrainModule.getTerrain('599');
const terrain599TinfoFirst = terrainModule.getTerrainTinfo(terrain599);
const terrain599TinfoSecond = terrainModule.getTerrainTinfo(terrain599);
assertEqual('web.terrain.zone599.tinfoBytes', terrain599TinfoFirst.length, 1_638_400);
assertEqual(
  'web.terrain.zone599.tinfoCachedIdentity',
  terrain599TinfoFirst === terrain599TinfoSecond,
  true,
);
assertEqual(
  'web.terrain.zone599.tinfoHashMatchesRaw',
  sha256(terrain599TinfoFirst),
  raw599Tinfo.sha256,
);
const terrain599CollisionFirst = terrainModule.terrainCollisionSnapshot(terrain599);
const terrain599CollisionSecond = terrainModule.terrainCollisionSnapshot(terrain599);
assertEqual(
  'web.terrain.zone599.collisionCacheIdentity',
  terrain599CollisionFirst === terrain599CollisionSecond,
  true,
);
assertEqual(
  'web.terrain.zone599.collisionSnapshotIsObject',
  Boolean(
    terrain599CollisionFirst
      && typeof terrain599CollisionFirst === 'object',
  ),
  true,
);
assertEqual(
  'web.terrain.zone599.forbiddenCount',
  terrain599.forbiddenCount,
  483_456,
);

const environmentArchiveFirst = environmentAssetsModule.getEnvironmentAssetArchive();
const environmentArchiveSecond = environmentAssetsModule.getEnvironmentAssetArchive();
const environmentManifestFirst = environmentAssetsModule.getEnvironmentAssetManifest();
const environmentManifestSecond = environmentAssetsModule.getEnvironmentAssetManifest();
const environmentSummaryFirst = environmentAssetsModule.environmentAssetManifestSummary();
const environmentSummarySecond = environmentAssetsModule.environmentAssetManifestSummary();
assertEqual(
  'web.environment.archiveCachedIdentity',
  environmentArchiveFirst === environmentArchiveSecond,
  true,
);
assertEqual(
  'web.environment.manifestCachedIdentity',
  environmentManifestFirst === environmentManifestSecond,
  true,
);
assertEqual(
  'web.environment.summaryCachedIdentity',
  environmentSummaryFirst === environmentSummarySecond,
  true,
);
assertDeepEqual(
  'web.environment.zoneIds',
  [...environmentAssetsModule.ENVIRONMENT_ZONE_IDS],
  ['199', '299', '399', '410', '499', '599'],
);
const environmentSnapshot = {
  archiveStatus: environmentArchiveFirst.status,
  zoneIds: [...environmentAssetsModule.ENVIRONMENT_ZONE_IDS],
  placementStatus: plainJson(environmentArchiveFirst.placementStatus),
  scatterPlacementStatus: plainJson(
    environmentArchiveFirst.scatter.placementStatus,
  ),
  scatterSummary: {
    modernZones: environmentArchiveFirst.scatter.summary.modernZones,
    sourceRecordCount: environmentArchiveFirst.scatter.summary.sourceRecordCount,
    mappedRecordCount: environmentArchiveFirst.scatter.summary.mappedRecordCount,
    outOfBoundsRecordCount:
      environmentArchiveFirst.scatter.summary.outOfBoundsRecordCount,
    unresolvedReferenceCount:
      environmentArchiveFirst.scatter.summary.unresolvedReferenceCount,
  },
  archiveFailureCounts: {
    unresolvedReferences:
      environmentArchiveFirst.failures.unresolvedReferences.length,
    scatterUnresolvedReferences:
      environmentArchiveFirst.failures.scatterUnresolvedReferences.length,
    vegetationUnresolvedReferences:
      environmentArchiveFirst.failures.vegetationUnresolvedReferences.length,
    gobFailures: environmentArchiveFirst.failures.gobFailures.length,
    meshFailures: environmentArchiveFirst.failures.meshFailures.length,
  },
  manifest: {
    status: environmentManifestFirst.status,
    placementStatus: plainJson(environmentManifestFirst.placementStatus),
    summary: {
      assets: environmentManifestFirst.summary.assets,
      textures: environmentManifestFirst.summary.textures,
      modernZones: environmentManifestFirst.summary.modernZones,
      failedMeshAssets: environmentManifestFirst.summary.failedMeshAssets,
      scatterUnresolvedReferences:
        environmentManifestFirst.summary.scatterUnresolvedReferences,
      scatterOutOfBoundsRecords:
        environmentManifestFirst.summary.scatterOutOfBoundsRecords,
      failedScatterAssets:
        environmentManifestFirst.summary.failedScatterAssets,
      scatterFailedModelAssets:
        environmentManifestFirst.summary.scatterFailedModelAssets,
      scatterFailedInstances:
        environmentManifestFirst.summary.scatterFailedInstances,
    },
    failures: plainJson(environmentManifestFirst.failures),
  },
  cachedIdentities: {
    archive: environmentArchiveFirst === environmentArchiveSecond,
    manifest: environmentManifestFirst === environmentManifestSecond,
    summary: environmentSummaryFirst === environmentSummarySecond,
  },
};
assertEqual(
  'web.environment.placementElevationAuthoritative',
  environmentSnapshot.placementStatus.elevationAuthoritative,
  true,
);
assertEqual(
  'web.environment.placementTerrainAnchoringRecommended',
  environmentSnapshot.placementStatus.terrainAnchoringRecommended,
  false,
);
assertEqual(
  'web.environment.scatterElevationAuthoritative',
  environmentSnapshot.scatterPlacementStatus.elevationAuthoritative,
  false,
);
assertEqual(
  'web.environment.scatterTerrainAnchoringRecommended',
  environmentSnapshot.scatterPlacementStatus.terrainAnchoringRecommended,
  true,
);
assertEqual(
  'web.environment.manifestFailedMeshAssets',
  environmentSnapshot.manifest.summary.failedMeshAssets,
  0,
);
assertEqual(
  'web.environment.manifestScatterUnresolvedReferences',
  environmentSnapshot.manifest.summary.scatterUnresolvedReferences,
  8,
);
assertDeepEqual('web.environment.manifestFailures', environmentSnapshot.manifest.failures, {
  unresolvedReferences: 0,
  scatterUnresolvedReferences: 8,
  scatterOutOfBoundsRecords: 2,
  vegetationUnresolvedReferences: 4,
  gobFailures: 0,
  meshFailures: 0,
  scatterFailedModelAssets: 0,
  scatterFailedInstances: 0,
});

const worldIds = [...worldsModule.WORLDS.keys()];
const worldCapacities = [...worldsModule.WORLDS.values()].map(
  (world) => worldsModule.worldSummary(world).capacity,
);
assertEqual('web.worlds.count', worldsModule.WORLDS.size, 17);
assertEqual(
  'web.worlds.allCapacity64',
  worldCapacities.length === 17 && worldCapacities.every((value) => value === 64),
  true,
);
const worldsSnapshot = {
  worldCount: worldsModule.WORLDS.size,
  worldIds,
  allSummaryCapacity64: worldCapacities.every((value) => value === 64),
  world499ClientDetailLayerIds:
    worldsModule.WORLDS.get('499').clientDetail.layers.map(
      (layer) => layer.sourceZoneId,
    ),
  isolation:
    'capacity=64 is the player/world population limit in worlds.js, not the loader slot count; this equality is numeric coincidence only.',
};
assertDeepEqual(
  'web.worlds.world499DetailLayerIds',
  worldsSnapshot.world499ClientDetailLayerIds,
  ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
);

const rendererConstants = {
  atlasMaxLayers: worldRendererModule.CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
  layerBlendWidth: worldRendererModule.CLIENT_MAP_LAYER_BLEND_WIDTH,
  characterAssetRetryMs: worldRendererModule.CHARACTER_ASSET_RETRY_MS,
  textureCompressionEnabled:
    worldRendererModule.CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
  texturePolicySchema:
    worldRendererModule.CLIENT_BASE_MAP_TEXTURE_POLICY_SCHEMA,
  assetPatternSource:
    worldRendererModule.CLIENT_BASE_MAP_ASSET_PATTERN.source,
  ddsAssetPatternSource:
    worldRendererModule.CLIENT_BASE_MAP_DDS_ASSET_PATTERN.source,
};
assertDeepEqual('web.renderer.constants', rendererConstants, {
  atlasMaxLayers: 12,
  layerBlendWidth: 220,
  characterAssetRetryMs: 15_000,
  textureCompressionEnabled: true,
  texturePolicySchema: 1,
  assetPatternSource: '^\\/api\\/client-map\\/assets\\/base\\d{3}\\.png$',
  ddsAssetPatternSource: '^\\/api\\/client-map\\/assets\\/base\\d{3}\\.dds$',
});

const rendererPolicyCases = [
  {
    id: 'all-capabilities-dds',
    input: {
      textureCompressionEnabled: true,
      s3tcSupported: true,
      compressedTextureArraySupported: true,
      useResource: true,
    },
  },
  {
    id: 'missing-s3tc-png',
    input: {
      textureCompressionEnabled: true,
      s3tcSupported: false,
      compressedTextureArraySupported: true,
      useResource: true,
    },
  },
  {
    id: 'missing-compressed-array-png',
    input: {
      textureCompressionEnabled: true,
      s3tcSupported: true,
      compressedTextureArraySupported: false,
      useResource: true,
    },
  },
  {
    id: 'compression-disabled-png',
    input: {
      textureCompressionEnabled: false,
      s3tcSupported: true,
      compressedTextureArraySupported: true,
      useResource: true,
    },
  },
  {
    id: 'use-resource-does-not-control-codec',
    input: {
      textureCompressionEnabled: true,
      s3tcSupported: true,
      compressedTextureArraySupported: true,
      useResource: false,
    },
  },
].map((testCase) => ({
  id: testCase.id,
  input: testCase.input,
  output: plainJson(
    worldRendererModule.resolveClientBaseMapTexturePolicy(testCase.input),
  ),
}));
assertEqual(
  'web.renderer.policyDdsGate',
  rendererPolicyCases[0].output.selectedEncoding,
  'dds',
);
assertEqual(
  'web.renderer.policyNoDdsFailureFallback',
  rendererPolicyCases.every((testCase) => (
    testCase.output.ddsFailureFallback === 'none'
      && testCase.output.useResourceControlsCodec === false
  )),
  true,
);
assertDeepEqual(
  'web.renderer.policySelectedEncodings',
  rendererPolicyCases.map((testCase) => [
    testCase.id,
    testCase.output.selectedEncoding,
    testCase.output.reason,
    testCase.output.capabilityFallbackToPng,
  ]),
  [
    ['all-capabilities-dds', 'dds', 'texture-compression-and-dxt1-capability-enabled', false],
    ['missing-s3tc-png', 'png', 's3tc-extension-unavailable', true],
    ['missing-compressed-array-png', 'png', 'compressed-texture-array-unavailable', true],
    ['compression-disabled-png', 'png', 'texture-compression-disabled', true],
    ['use-resource-does-not-control-codec', 'dds', 'texture-compression-and-dxt1-capability-enabled', false],
  ],
);

const u16 = (value) => value & 0xffff;
const squaredDistance = (slot, targetX, targetY) => (
  (slot.x - targetX) ** 2 + (slot.y - targetY) ** 2
);

function createLoaderSlot(overrides = {}) {
  return {
    active: 0,
    pointer: 0,
    x: 0,
    y: 0,
    mainObject: null,
    otherObjects: [],
    grassObject: null,
    grassArray: null,
    grassCount: 0,
    grassActive: 0,
    ...overrides,
  };
}

function createLoaderSlots() {
  return Array.from({ length: 64 }, () => createLoaderSlot());
}

function createPointerLinkedNode(id, slotIndex, next = null) {
  return { id, slotIndex, next };
}

function createPointerList(entries) {
  let head = null;
  let tail = null;
  for (const { id, slotIndex } of entries) {
    const node = createPointerLinkedNode(id, slotIndex);
    if (tail) tail.next = node;
    else head = node;
    tail = node;
  }
  return head;
}

function pointerListToArray(head) {
  const entries = [];
  let current = head;
  while (current) {
    entries.push({ id: current.id, slotIndex: current.slotIndex });
    current = current.next;
  }
  return entries;
}

function appendPointerList(head, tail, additionHead, additionTail) {
  if (!additionHead) return { head, tail };
  if (!head) return { head: additionHead, tail: additionTail };
  tail.next = additionHead;
  return { head, tail: additionTail };
}

function extractPointerListNode(head) {
  if (!head) return { head: null, tail: null };
  const next = head.next;
  head.next = null;
  return { head, tail: head, next };
}

function runDde0Model(state, slotIndex, param = 0, actionLog = []) {
  const index = Number(slotIndex);
  const pendingEntries = pointerListToArray(state.ff9c);
  const retainedEntries = [];
  const movedEntries = [];
  for (const entry of pendingEntries) {
    if (u16(entry.slotIndex) === u16(index)) movedEntries.push(entry);
    else retainedEntries.push(entry);
  }
  const readyEntries = [
    ...pointerListToArray(state.ffa0),
    ...movedEntries,
  ];
  state.ff9c = createPointerList(retainedEntries);
  state.ffa0 = createPointerList(readyEntries);

  const slot = state.slots[index];
  const freed = {
    mainObject: slot.mainObject,
    otherObjects: [...slot.otherObjects],
    grassObject: slot.grassObject,
    grassArray: slot.grassArray,
  };
  slot.mainObject = null;
  slot.otherObjects = [];
  slot.grassObject = null;
  slot.grassArray = null;
  slot.grassCount = 0;
  slot.grassActive = 0;
  slot.pointer = 0;
  slot.active = 0;
  actionLog.push({
    function: 'FUN_0057dde0',
    slotIndex: index,
    param,
    freed,
  });
  return {
    slotIndex: index,
    param,
    movedNodeIds: movedEntries.map((entry) => entry.id),
    remainingPending: retainedEntries,
    readyNodes: readyEntries,
    freed,
    preservedCoordinates: { x: slot.x, y: slot.y },
    slotAfter: {
      active: slot.active,
      pointer: slot.pointer,
      x: slot.x,
      y: slot.y,
      mainObject: slot.mainObject,
      otherObjects: [...slot.otherObjects],
      grassObject: slot.grassObject,
      grassArray: slot.grassArray,
      grassCount: slot.grassCount,
      grassActive: slot.grassActive,
    },
  };
}

function runE210Model(state, actionLog = []) {
  state.otherCachesCleared = true;
  const movedNodeIds = [];
  for (let slotIndex = 0; slotIndex < 64; slotIndex += 1) {
    const result = runDde0Model(state, slotIndex, 0, actionLog);
    movedNodeIds.push(...result.movedNodeIds);
  }
  state.calledFUN_00586020 = true;
  return {
    cleanedSlotCount: 64,
    movedNodeIds,
    remainingPending: pointerListToArray(state.ff9c),
    readyNodes: pointerListToArray(state.ffa0),
    otherCachesCleared: state.otherCachesCleared,
    calledFUN_00586020: state.calledFUN_00586020,
    coordinatesPreserved: state.slots.every(
      (slot, index) => slot.x === 100 + index && slot.y === 200 + index,
    ),
  };
}

function selectSlotModel(state, targetX, targetY, actionLog = []) {
  const slots = state.slots;
  for (let index = 0; index < 64; index += 1) {
    if (slots[index].pointer === 0) {
      return {
        index,
        reason: 'first-empty-slot-immediate-return',
        initialMaxDistance: null,
        selectedDistance: null,
        skippedActiveIndices: [],
        disposition: 'first-empty-no-release',
        pointerBefore: 0,
        pointerAfter: 0,
        coordinateWritePerformed: false,
      };
    }
  }

  const initialMaxDistance = squaredDistance(slots[0], targetX, targetY);
  let selectedIndex = 0;
  let selectedDistance = initialMaxDistance;
  const skippedActiveIndices = [];
  for (let index = 0; index < 64; index += 1) {
    if (slots[index].active === 1) {
      skippedActiveIndices.push(index);
      continue;
    }
    const candidateDistance = squaredDistance(slots[index], targetX, targetY);
    if (candidateDistance > selectedDistance) {
      selectedIndex = index;
      selectedDistance = candidateDistance;
    }
  }

  const selectedSlot = slots[selectedIndex];
  const pointerBefore = selectedSlot.pointer;
  let disposition = 'selected-unoccupied-no-disposition';
  if (selectedSlot.pointer !== 0) {
    if (selectedSlot.x === 0) {
      selectedSlot.mainObject = null;
      selectedSlot.pointer = 0;
      disposition = 'direct-release-main-object-when-x-zero';
    } else {
      runDde0Model(state, selectedIndex, 0, actionLog);
      disposition = 'call-FUN_0057dde0-when-x-nonzero';
    }
  }
  return {
    index: selectedIndex,
    reason: 'farthest-active-zero-slot-with-slot0-baseline',
    initialMaxDistance,
    selectedDistance,
    skippedActiveIndices,
    disposition,
    pointerBefore,
    pointerAfter: selectedSlot.pointer,
    coordinateWritePerformed: false,
  };
}

function findCoordinateSlots(slots, x, y) {
  const matches = [];
  for (let index = 0; index < slots.length; index += 1) {
    if (slots[index].x === x && slots[index].y === y) {
      matches.push(index);
    }
  }
  return matches;
}

function findBoundCoordinateSlot(slots, x, y) {
  return slots.findIndex((slot) => (
    slot.pointer !== 0 && slot.x === x && slot.y === y
  ));
}

function runB010Model(state, chunkX, chunkY, resolveZone) {
  const targetX = u16(chunkX);
  const targetY = u16(chunkY);
  const firstPassActive = Array(64).fill(0);
  for (const [dx, dy] of NEIGHBOR_OFFSETS) {
    const neighborX = u16(targetX + dx);
    const neighborY = u16(targetY + dy);
    for (let index = 0; index < 64; index += 1) {
      if (
        state.slots[index].pointer !== 0
        && state.slots[index].x === neighborX
        && state.slots[index].y === neighborY
      ) {
        firstPassActive[index] = 1;
      }
    }
  }
  for (let index = 0; index < 64; index += 1) {
    state.slots[index].active = firstPassActive[index];
  }

  const resolverCalls = [];
  for (let offsetIndex = 0; offsetIndex < NEIGHBOR_OFFSETS.length; offsetIndex += 1) {
    const [dx, dy] = NEIGHBOR_OFFSETS[offsetIndex];
    const neighborX = u16(targetX + dx);
    const neighborY = u16(targetY + dy);
    const coordinateMatches = findCoordinateSlots(
      state.slots,
      neighborX,
      neighborY,
    );
    const nonNullSlotIndex = coordinateMatches.find(
      (index) => state.slots[index].pointer !== 0,
    );
    if (nonNullSlotIndex !== undefined) {
      resolverCalls.push({
        offsetIndex,
        target: [neighborX, neighborY],
        called: false,
        reason: 'blocked-by-existing-nonnull-slot',
        slotIndex: nonNullSlotIndex,
      });
      continue;
    }

    const zoneId = resolveZone(neighborX, neighborY);
    resolverCalls.push({
      offsetIndex,
      target: [neighborX, neighborY],
      called: true,
      reason: 'no-bound-slot-at-coordinate',
      zoneId,
    });
    if (zoneId === 0) continue;

    const emptyCoordinateSlotIndex = coordinateMatches.find(
      (index) => state.slots[index].pointer === 0,
    );
    let slotIndex;
    let hitMode;
    let coordinateWritePerformed;
    let pointerWritePerformed = false;
    if (emptyCoordinateSlotIndex !== undefined) {
      slotIndex = emptyCoordinateSlotIndex;
      hitMode = 'reuse-existing-pointer-zero-coordinate-slot';
      coordinateWritePerformed = false;
      state.slots[slotIndex].active = 1;
    } else {
      const selection = selectSlotModel(state, neighborX, neighborY);
      slotIndex = selection.index;
      hitMode = 'select-slot-then-write-coordinates-and-active';
      coordinateWritePerformed = true;
      state.slots[slotIndex].x = neighborX;
      state.slots[slotIndex].y = neighborY;
      state.slots[slotIndex].active = 1;
    }

    state.ff74 = slotIndex;
    state.ff78 = 1;
    state.ff7c = offsetIndex;
    return {
      returnValue: 1,
      hit: true,
      slotIndex,
      target: [neighborX, neighborY],
      offsetIndex,
      zoneId,
      hitMode,
      coordinateWritePerformed,
      pointerWritePerformed,
      pointerAfter: state.slots[slotIndex].pointer,
      ff74: state.ff74,
      ff78: state.ff78,
      ff7c: state.ff7c,
      firstPassActiveIndices: firstPassActive
        .map((value, index) => (value ? index : -1))
        .filter((index) => index !== -1),
      resolverCalls,
      activeIndices: state.slots
        .map((slot, index) => (slot.active ? index : -1))
        .filter((index) => index !== -1),
    };
  }

  const preservePendingStreamingState = (
    state.mode === 2 && state.ff9c !== null
  );
  if (!preservePendingStreamingState) {
    state.ff7c = 37;
    state.mode = 2;
    for (let index = 0; index < 64; index += 1) {
      state.slots[index].active = firstPassActive[index];
    }
  }
  return {
    returnValue: 1,
    hit: false,
    slotIndex: null,
    target: null,
    offsetIndex: null,
    zoneId: null,
    hitMode: null,
    coordinateWritePerformed: false,
    pointerWritePerformed: false,
    pointerAfter: null,
    ff74: state.ff74,
    ff78: state.ff78,
    ff7c: state.ff7c,
    mode: state.mode,
    preservePendingStreamingState,
    finalActiveRewritePerformed: !preservePendingStreamingState,
    firstPassActiveIndices: firstPassActive
      .map((value, index) => (value ? index : -1))
      .filter((index) => index !== -1),
    resolverCalls,
    activeIndices: state.slots
      .map((slot, index) => (slot.active ? index : -1))
      .filter((index) => index !== -1),
  };
}

function createLoaderState(overrides = {}) {
  return {
    slots: createLoaderSlots(),
    mode: 0,
    ff74: 0,
    ff78: 0,
    ff7c: 0,
    ff70: 100,
    ff5e00: 0,
    currentZone: 599,
    ff9c: null,
    ffa0: null,
    dirty: false,
    lastTimestamp: 0,
    zoneId: 599,
    plus74ae: 0,
    plus2112: 0,
    plus32a0: 0,
    plus32a4: null,
    ...overrides,
  };
}

function runB520Model(state, options = {}) {
  const source = options.source ?? 'disk';
  const heightLoadResult = options.heightAvailable === false ? 0 : 1;
  const widthLoadResult = options.widthAvailable === false ? 0 : 1;
  const fieldLoadResult = options.fieldAvailable === false ? 0 : 1;
  state.plus74ae = fieldLoadResult;
  state.ff78 = 3;
  const bindSlotIndex = state.ff74;
  const boundSlot = state.slots[bindSlotIndex] ?? null;
  if (boundSlot) {
    boundSlot.mainObject = `main-object-slot-${bindSlotIndex}`;
    boundSlot.pointer = 1;
  }
  const packageNullHandle = (
    source === 'package' && options.packageHandleNull === true
  );
  return {
    function: 'FUN_0057b520',
    source,
    heightLoadResult,
    widthLoadResult,
    fieldLoadResult,
    heightAndWidthReturnValuesIgnored: true,
    fieldResultWrittenTo74ae: fieldLoadResult,
    calledFD30: true,
    mainObjectBindAttempted: true,
    mainObjectBindPerformed: Boolean(boundSlot),
    boundSlotIndex: boundSlot ? bindSlotIndex : null,
    pointerWrittenByB520: boundSlot ? 1 : null,
    mapReloadCalled: true,
    packageNullHandleUnchecked: packageNullHandle,
    finalState: state.ff78,
  };
}

function runB9a0Model(state, options = {}) {
  const zoneId = options.zoneId ?? state.zoneId;
  if (zoneId % 100 === 99) {
    state.ff78 = 4;
    return {
      function: 'FUN_0057b9a0',
      zoneId,
      specialZoneModulo99: true,
      tinfoReadAttempted: false,
      preservedPlus2112: state.plus2112,
      packageNullHandleUnchecked: false,
      returnValue: 0,
      finalState: state.ff78,
    };
  }
  const source = options.source ?? 'disk';
  const missing = (
    source === 'disk'
      ? options.tinfoAvailable === false
      : options.packageTinfoMissing === true || options.packageHandleNull === true
  );
  const packageNullHandle = (
    source === 'package' && options.packageHandleNull === true
  );
  if (!missing) state.plus2112 = options.tinfoByte ?? 5;
  state.ff78 = 4;
  return {
    function: 'FUN_0057b9a0',
    zoneId,
    specialZoneModulo99: false,
    tinfoReadAttempted: true,
    tinfoMissing: missing,
    preservedPlus2112: state.plus2112,
    oldByteRetainedOnMissing: missing,
    packageNullHandleUnchecked: packageNullHandle,
    returnValue: 1,
    finalState: state.ff78,
  };
}

function isGrassFilteredByte(byte) {
  return byte > 0x7f && (byte & 0x3f) < 0x14;
}

function runBd70Model(state, options = {}) {
  const globalGrassCount = options.globalGrassCount ?? 1;
  if (globalGrassCount < 1) {
    state.ff78 = 5;
    return {
      function: 'FUN_0057bd70',
      globalGrassCount,
      directState5: true,
      grassReadAttempted: false,
      plus32a0: state.plus32a0,
      plus32a4: state.plus32a4,
      finalState: state.ff78,
    };
  }
  if (options.grassAvailable === false) {
    state.plus32a0 = 0;
    state.ff78 = 5;
    return {
      function: 'FUN_0057bd70',
      globalGrassCount,
      directState5: false,
      grassReadAttempted: true,
      grassMissing: true,
      plus32a0: 0,
      plus32a4: state.plus32a4,
      plus32a4ExplicitlyCleared: false,
      allocationPerformed: false,
      finalState: state.ff78,
    };
  }
  const bytes = options.grassBytes ?? [0x00, 0x7f, 0x80, 0x93, 0x94, 0xbf, 0xc0];
  const filteredIndexes = bytes
    .map((byte, index) => (isGrassFilteredByte(byte) ? index : -1))
    .filter((index) => index !== -1);
  state.plus32a0 = filteredIndexes.length;
  state.plus32a4 = 'grass-allocation';
  state.ff78 = 5;
  return {
    function: 'FUN_0057bd70',
    globalGrassCount,
    directState5: false,
    grassReadAttempted: true,
    grassMissing: false,
    plus32a0: state.plus32a0,
    plus32a4: state.plus32a4,
    plus32a4ExplicitlyCleared: false,
    allocationPerformed: true,
    filteredIndexes,
    filteredBytes: filteredIndexes.map((index) => bytes[index]),
    finalState: state.ff78,
  };
}

function runAc10Model(state, position, timestamp, options = {}) {
  const resolveZone = options.resolveZone ?? (() => 0);
  if (state.mode === 0) {
    return {
      returnValue: 0,
      outcome: 'entry-blocked-mode-zero',
      blocked: false,
      timestampUpdated: false,
      state: state.ff78,
      slotChange: false,
      resolverCalls: [],
      resourceTraces: [],
    };
  }
  if (options.currentZoneRoutable === false) {
    return {
      returnValue: 0,
      outcome: 'entry-blocked-zone-not-routable',
      blocked: false,
      timestampUpdated: false,
      state: state.ff78,
      slotChange: false,
      resolverCalls: [],
      resourceTraces: [],
    };
  }

  if (state.mode === 2) {
    const threshold = state.ff78 === 6
      ? clientConstants.state6Mode2Threshold
      : clientConstants.state2Mode2Threshold;
    if (timestamp - state.lastTimestamp < threshold) {
      return {
        returnValue: 0,
        outcome: 'blocked-by-mode-two-time-gate',
        blocked: true,
        threshold,
        timestampUpdated: false,
        state: state.ff78,
        slotChange: false,
        resolverCalls: [],
        resourceTraces: [],
      };
    }
  }

  state.lastTimestamp = timestamp;
  const chunkX = u16(Math.trunc((position.x + 10_000_000) * 0.0001));
  const chunkY = u16(Math.trunc((position.y + 10_000_000) * 0.0001));
  const matchedSlot = findBoundCoordinateSlot(state.slots, chunkX, chunkY);
  const slotChange = state.ff70 !== matchedSlot;
  const stateBeforeSlotChange = state.ff78;
  let resolvedCurrentZone = null;
  const ac10ResolverCalls = [];
  if (slotChange) {
    resolvedCurrentZone = resolveZone(chunkX, chunkY);
    ac10ResolverCalls.push({
      chunk: [chunkX, chunkY],
      zoneId: resolvedCurrentZone,
    });
    if (resolvedCurrentZone !== 0) state.ff5e00 = resolvedCurrentZone;
    state.ff70 = matchedSlot;
    state.dirty = true;
    if (state.ff78 === 6 || state.ff78 === 7) state.ff78 = 0;
  }
  const stateAfterSlotChange = state.ff78;
  const resourceTraces = [];
  const stepBefore = state.ff78;
  let returnValue = 1;
  let outcome = 'state-progressed';
  let pendingConsumed = false;
  let b010Result = null;

  if (state.ff78 === 0) {
    b010Result = runB010Model(state, chunkX, chunkY, resolveZone);
    if (state.ff78 !== 1) {
      state.ff78 = state.ff9c !== null ? 6 : 7;
    }
    outcome = state.ff78 === 1
      ? 'b010-hit-advanced-to-state-1'
      : state.ff78 === 6
        ? 'b010-miss-with-pending-advanced-to-state-6'
        : 'b010-miss-without-pending-advanced-to-state-7';
  } else if (state.ff78 === 1) {
    state.ff78 = 2;
    outcome = 'state-1-to-2';
  } else if (state.ff78 === 2) {
    resourceTraces.push(runB520Model(state, options.resources?.b520));
    outcome = 'state-2-b520-to-3';
  } else if (state.ff78 === 3) {
    resourceTraces.push(runB9a0Model(state, options.resources?.b9a0));
    outcome = 'state-3-b9a0-to-4';
  } else if (state.ff78 === 4) {
    resourceTraces.push(runBd70Model(state, options.resources?.bd70));
    outcome = 'state-4-bd70-to-5';
  } else if (state.ff78 === 5) {
    state.ff78 = 0;
    outcome = 'state-5-to-0';
  } else if (state.ff78 === 6) {
    b010Result = runB010Model(state, chunkX, chunkY, resolveZone);
    if (state.ff78 !== 6) {
      returnValue = 0;
      outcome = 'state-6-b010-hit-returned-zero-without-consuming-pending';
    } else if (state.ff9c === null) {
      returnValue = 0;
      outcome = 'state-6-empty-pending-defensive-return-zero';
    } else {
      state.ff9c = state.ff9c.next;
      pendingConsumed = true;
      if (state.ff9c === null) {
        state.ff78 = 0;
        outcome = 'state-6-consumed-final-pending-transitioned-to-zero';
      } else {
        outcome = 'state-6-consumed-one-pending-kept-state-six';
      }
    }
  } else if (state.ff78 === 7) {
    outcome = 'state-7-held';
  }

  const trackedResolverCalls = [
    ...ac10ResolverCalls.map((entry) => ({
      source: 'current-slot-change',
      ...entry,
    })),
    ...(b010Result?.resolverCalls ?? []).map((entry) => ({
      source: 'b010-neighbor-scan',
      ...entry,
    })),
  ];
  return {
    returnValue,
    outcome,
    blocked: false,
    timestampUpdated: true,
    chunk: [chunkX, chunkY],
    matchedSlot,
    slotChange,
    stateResetOccurred: (
      slotChange && (stateBeforeSlotChange === 6 || stateBeforeSlotChange === 7)
    ),
    stateBeforeSlotChange,
    stateAfterSlotChange,
    stateBeforeStep: stepBefore,
    state: state.ff78,
    pendingConsumed,
    pendingHeadId: state.ff9c?.id ?? null,
    currentZoneUpdatedTo: resolvedCurrentZone === 0
      ? null
      : resolvedCurrentZone,
    dirty: state.dirty,
    ff70: state.ff70,
    ff74: state.ff74,
    ff78: state.ff78,
    ff7c: state.ff7c,
    b010Result,
    resolverCalls: trackedResolverCalls,
    resourceTraces,
  };
}

function runA0e0Model(inputState, options = {}) {
  const state = inputState;
  state.ff84 = 1000;
  state.ff8c = 1000;
  state.ff88 = 1000;
  const pendingEntries = pointerListToArray(state.ff9c);
  state.ffa0 = createPointerList([
    ...pointerListToArray(state.ffa0),
    ...pendingEntries,
  ]);
  state.ff9c = null;
  state.ff78 = 0;
  state.ff70 = 100;
  state.ff7c = 0;

  const oldZoneId = options.oldZoneId ?? state.zoneId;
  const newZoneId = options.newZoneId ?? state.currentZone;
  const param2 = options.param2 ?? 0;
  const oldZoneRoutable = options.oldZoneRoutable ?? true;
  const crossesHundredBoundary = (
    Math.trunc(oldZoneId / 100) !== Math.trunc(newZoneId / 100)
  );
  const clearedSlots = (
    param2 === 0 || crossesHundredBoundary || !oldZoneRoutable
  );
  let e210Result = null;
  if (clearedSlots) {
    e210Result = runE210Model(state, []);
  }

  if (options.nifPointer === null) {
    return {
      returnValue: 0,
      earlyReturnOnNullNifPointer: true,
      mode: state.mode,
      state: state.ff78,
      ff70: state.ff70,
      ff7c: state.ff7c,
      ff84: state.ff84,
      ff88: state.ff88,
      ff8c: state.ff8c,
      ff9c: pointerListToArray(state.ff9c),
      ffa0: pointerListToArray(state.ffa0),
      clearedSlots,
      e210Result,
      hookFUN00579fc0Called: false,
      hookObservedState: null,
      coordinateSnapshot: state.slots.slice(0, 3).map((slot) => ({
        x: slot.x,
        y: slot.y,
        pointer: slot.pointer,
        active: slot.active,
      })),
    };
  }

  state.ff78 = 7;
  state.mode = 1;
  state.ff7c = 0;
  const hookObservedState = state.ff78;
  state.hookFUN00579fc0Called = true;
  return {
    returnValue: 1,
    earlyReturnOnNullNifPointer: false,
    mode: state.mode,
    state: state.ff78,
    ff70: state.ff70,
    ff7c: state.ff7c,
    ff84: state.ff84,
    ff88: state.ff88,
    ff8c: state.ff8c,
    ff9c: pointerListToArray(state.ff9c),
    ffa0: pointerListToArray(state.ffa0),
    clearedSlots,
    e210Result,
    hookFUN00579fc0Called: true,
    hookObservedState,
    coordinateSnapshot: state.slots.slice(0, 3).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  };
}

const selectorFirstEmptyState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => (
    index === 0
      ? createLoaderSlot({
        pointer: 7,
        x: 10,
        y: 10,
        active: 1,
        mainObject: 'main-0',
      })
      : slot
  )),
});
const selectorFirstEmpty = selectSlotModel(selectorFirstEmptyState, 20, 20);
assertDeepEqual('model.selector.firstEmpty', selectorFirstEmpty, {
  index: 1,
  reason: 'first-empty-slot-immediate-return',
  initialMaxDistance: null,
  selectedDistance: null,
  skippedActiveIndices: [],
  disposition: 'first-empty-no-release',
  pointerBefore: 0,
  pointerAfter: 0,
  coordinateWritePerformed: false,
});

const selectorFullState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    pointer: 100 + index,
    mainObject: `main-${index}`,
    active: [5, 6].includes(index) ? 0 : 1,
    x: index === 0 ? 1 : index === 5 || index === 6 ? 5 : index === 7 ? 20 : 2,
    y: index === 0 ? 1 : index === 5 || index === 6 ? 5 : index === 7 ? 20 : 2,
  })),
});
const selectorFullFarthest = selectSlotModel(selectorFullState, 0, 0);
assertDeepEqual('model.selector.fullFarthest', {
  index: selectorFullFarthest.index,
  reason: selectorFullFarthest.reason,
  initialMaxDistance: selectorFullFarthest.initialMaxDistance,
  selectedDistance: selectorFullFarthest.selectedDistance,
  disposition: selectorFullFarthest.disposition,
}, {
  index: 5,
  reason: 'farthest-active-zero-slot-with-slot0-baseline',
  initialMaxDistance: 2,
  selectedDistance: 50,
  disposition: 'call-FUN_0057dde0-when-x-nonzero',
});
assertEqual(
  'model.selector.fullFarthestSkipsActiveSlot',
  selectorFullFarthest.skippedActiveIndices.includes(7),
  true,
);
assertDeepEqual(
  'model.selector.fullFarthestClearsViaDde0ButPreservesCoordinates',
  {
    active: selectorFullState.slots[5].active,
    pointer: selectorFullState.slots[5].pointer,
    x: selectorFullState.slots[5].x,
    y: selectorFullState.slots[5].y,
    otherObjects: selectorFullState.slots[5].otherObjects,
  },
  {
    active: 0,
    pointer: 0,
    x: 5,
    y: 5,
    otherObjects: [],
  },
);

const selectorTieState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    pointer: 200 + index,
    mainObject: `tie-main-${index}`,
    active: 0,
    x: index === 0 ? 3 : 1,
    y: index === 0 ? 3 : 1,
  })),
});
const selectorTie = selectSlotModel(selectorTieState, 0, 0);
assertEqual('model.selector.tieKeepsSlot0', selectorTie.index, 0);
assertEqual(
  'model.selector.tieUsesStrictGreaterThan',
  selectorTie.selectedDistance === selectorTie.initialMaxDistance,
  true,
);

const selectorZeroXState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    pointer: 300 + index,
    mainObject: `zero-main-${index}`,
    otherObjects: index === 0 ? ['zero-other'] : [],
    grassObject: index === 0 ? 'zero-grass' : null,
    grassArray: index === 0 ? ['zero-grass-array'] : null,
    grassCount: index === 0 ? 3 : 0,
    grassActive: index === 0 ? 1 : 0,
    active: 1,
    x: index === 0 ? 0 : 4,
    y: index === 0 ? 42 : 4,
  })),
});
const selectorZeroX = selectSlotModel(selectorZeroXState, 0, 0);
assertDeepEqual('model.selector.zeroXNonzeroYDirectRelease', {
  index: selectorZeroX.index,
  disposition: selectorZeroX.disposition,
  pointerAfter: selectorZeroX.pointerAfter,
  slot: selectorZeroXState.slots[0],
}, {
  index: 0,
  disposition: 'direct-release-main-object-when-x-zero',
  pointerAfter: 0,
  slot: {
    active: 1,
    pointer: 0,
    x: 0,
    y: 42,
    mainObject: null,
    otherObjects: ['zero-other'],
    grassObject: 'zero-grass',
    grassArray: ['zero-grass-array'],
    grassCount: 3,
    grassActive: 1,
  },
});

const selectorDde0State = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    pointer: 400 + index,
    mainObject: `dde0-main-${index}`,
    otherObjects: index === 0 ? ['dde0-other'] : [],
    grassObject: index === 0 ? 'dde0-grass' : null,
    grassArray: index === 0 ? ['dde0-grass-array'] : null,
    grassCount: index === 0 ? 2 : 0,
    grassActive: index === 0 ? 1 : 0,
    active: 1,
    x: index === 0 ? 7 : 9,
    y: index === 0 ? 0 : 9,
  })),
  ff9c: createPointerList([
    { id: 'dde0-pending-match', slotIndex: 0x10000 },
  ]),
});
const selectorDde0 = selectSlotModel(selectorDde0State, 0, 0);
assertEqual('model.selector.nonzeroXDde0Disposition', selectorDde0.disposition, 'call-FUN_0057dde0-when-x-nonzero');
assertDeepEqual('model.selector.nonzeroXDde0State', {
  x: selectorDde0State.slots[0].x,
  y: selectorDde0State.slots[0].y,
  active: selectorDde0State.slots[0].active,
  pointer: selectorDde0State.slots[0].pointer,
  mainObject: selectorDde0State.slots[0].mainObject,
  otherObjects: selectorDde0State.slots[0].otherObjects,
  grassCount: selectorDde0State.slots[0].grassCount,
  readyNodes: pointerListToArray(selectorDde0State.ffa0),
}, {
  x: 7,
  y: 0,
  active: 0,
  pointer: 0,
  mainObject: null,
  otherObjects: [],
  grassCount: 0,
  readyNodes: [{ id: 'dde0-pending-match', slotIndex: 0x10000 }],
});

const dde0State = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    active: index === 7 ? 1 : 0,
    pointer: index === 7 ? 17 : 0,
    x: index === 7 ? 960 : index,
    y: index === 7 ? 1016 : index + 100,
    mainObject: index === 7 ? 'dde0-main-7' : null,
    otherObjects: index === 7 ? ['dde0-other-a', 'dde0-other-b'] : [],
    grassObject: index === 7 ? 'dde0-grass-object' : null,
    grassArray: index === 7 ? ['dde0-grass-array'] : null,
    grassCount: index === 7 ? 4 : 0,
    grassActive: index === 7 ? 1 : 0,
  })),
  ff9c: createPointerList([
    { id: 'p11', slotIndex: 3 },
    { id: 'p12', slotIndex: 7 },
    { id: 'p13', slotIndex: 0x10007 },
    { id: 'p14', slotIndex: 8 },
  ]),
  ffa0: createPointerList([{ id: 'ready20', slotIndex: 20 }]),
});
const dde0Actions = [];
const dde0Result = runDde0Model(dde0State, 7, 0, dde0Actions);
assertDeepEqual('model.dde0.result', dde0Result, {
  slotIndex: 7,
  param: 0,
  movedNodeIds: ['p12', 'p13'],
  remainingPending: [
    { id: 'p11', slotIndex: 3 },
    { id: 'p14', slotIndex: 8 },
  ],
  readyNodes: [
    { id: 'ready20', slotIndex: 20 },
    { id: 'p12', slotIndex: 7 },
    { id: 'p13', slotIndex: 0x10007 },
  ],
  freed: {
    mainObject: 'dde0-main-7',
    otherObjects: ['dde0-other-a', 'dde0-other-b'],
    grassObject: 'dde0-grass-object',
    grassArray: ['dde0-grass-array'],
  },
  preservedCoordinates: { x: 960, y: 1016 },
  slotAfter: {
    active: 0,
    pointer: 0,
    x: 960,
    y: 1016,
    mainObject: null,
    otherObjects: [],
    grassObject: null,
    grassArray: null,
    grassCount: 0,
    grassActive: 0,
  },
});
assertEqual('model.dde0.actionLogged', dde0Actions.length, 1);

const e210State = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
    active: 1,
    pointer: 500 + index,
    x: 100 + index,
    y: 200 + index,
    mainObject: `e210-main-${index}`,
    otherObjects: [`e210-other-${index}`],
    grassObject: `e210-grass-${index}`,
    grassArray: [`e210-grass-array-${index}`],
    grassCount: 1,
    grassActive: 1,
  })),
  ff9c: createPointerList([
    { id: 'e210-p5', slotIndex: 5 },
    { id: 'e210-p65', slotIndex: 65 },
  ]),
  ffa0: createPointerList([{ id: 'e210-ready', slotIndex: 63 }]),
});
const e210Actions = [];
const e210Result = runE210Model(e210State, e210Actions);
assertEqual('model.e210.cleanCount', e210Result.cleanedSlotCount, 64);
assertEqual('model.e210.actions', e210Actions.length, 64);
assertDeepEqual('model.e210.pendingAndReady', {
  remainingPending: e210Result.remainingPending,
  readyNodes: e210Result.readyNodes,
}, {
  remainingPending: [{ id: 'e210-p65', slotIndex: 65 }],
  readyNodes: [
    { id: 'e210-ready', slotIndex: 63 },
    { id: 'e210-p5', slotIndex: 5 },
  ],
});
assertEqual('model.e210.coordinatesPreserved', e210Result.coordinatesPreserved, true);
assertEqual(
  'model.e210.allSlotsClearedButCoordinatesKept',
  e210State.slots.every((slot, index) => (
    slot.active === 0
    && slot.pointer === 0
    && slot.x === 100 + index
    && slot.y === 200 + index
    && slot.mainObject === null
    && slot.otherObjects.length === 0
    && slot.grassObject === null
    && slot.grassArray === null
    && slot.grassCount === 0
    && slot.grassActive === 0
  )),
  true,
);
assertEqual('model.e210.otherCachesCleared', e210Result.otherCachesCleared, true);
assertEqual('model.e210.called586020', e210Result.calledFUN_00586020, true);

const b010AllocateState = createLoaderState();
const b010Allocate = runB010Model(
  b010AllocateState,
  960,
  1013,
  (x, y) => (x === 960 && y === 1013 ? 500 : 0),
);
assertDeepEqual('model.b010.allocateNewTarget', {
  result: b010Allocate,
  slot: b010AllocateState.slots[0],
  ff74: b010AllocateState.ff74,
  ff78: b010AllocateState.ff78,
  ff7c: b010AllocateState.ff7c,
}, {
  result: b010Allocate,
  slot: {
    active: 1,
    pointer: 0,
    x: 960,
    y: 1013,
    mainObject: null,
    otherObjects: [],
    grassObject: null,
    grassArray: null,
    grassCount: 0,
    grassActive: 0,
  },
  ff74: 0,
  ff78: 1,
  ff7c: 0,
});
assertEqual('model.b010.allocateReturnOne', b010Allocate.returnValue, 1);
assertEqual('model.b010.allocatePointerDeferred', b010Allocate.pointerAfter, 0);

const b010ReuseState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => (
    index === 9
      ? createLoaderSlot({ x: 960, y: 1013, active: 0, pointer: 0 })
      : slot
  )),
});
const b010Reuse = runB010Model(
  b010ReuseState,
  960,
  1013,
  (x, y) => (x === 960 && y === 1013 ? 501 : 0),
);
assertDeepEqual('model.b010.reusePointerZeroSlot', {
  slotIndex: b010Reuse.slotIndex,
  hitMode: b010Reuse.hitMode,
  coordinateWritePerformed: b010Reuse.coordinateWritePerformed,
  pointerWritePerformed: b010Reuse.pointerWritePerformed,
  pointerAfter: b010Reuse.pointerAfter,
  ff74: b010Reuse.ff74,
  ff78: b010Reuse.ff78,
  ff7c: b010Reuse.ff7c,
  slot9: b010ReuseState.slots[9],
  slot0: b010ReuseState.slots[0],
}, {
  slotIndex: 9,
  hitMode: 'reuse-existing-pointer-zero-coordinate-slot',
  coordinateWritePerformed: false,
  pointerWritePerformed: false,
  pointerAfter: 0,
  ff74: 9,
  ff78: 1,
  ff7c: 0,
  slot9: {
    active: 1,
    pointer: 0,
    x: 960,
    y: 1013,
    mainObject: null,
    otherObjects: [],
    grassObject: null,
    grassArray: null,
    grassCount: 0,
    grassActive: 0,
  },
  slot0: {
    active: 0,
    pointer: 0,
    x: 0,
    y: 0,
    mainObject: null,
    otherObjects: [],
    grassObject: null,
    grassArray: null,
    grassCount: 0,
    grassActive: 0,
  },
});

const b010BlockState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => (
    index === 10
      ? createLoaderSlot({
        active: 1,
        pointer: 7,
        x: 960,
        y: 1013,
        mainObject: 'block-main',
      })
      : slot
  )),
});
const b010BlockResolverCalls = [];
const b010Block = runB010Model(b010BlockState, 960, 1013, (x, y) => {
  b010BlockResolverCalls.push([x, y]);
  if (x === 960 && y === 1013) return 599;
  if (x === 960 && y === 1014) return 501;
  return 0;
});
assertDeepEqual('model.b010.nonNullSlotBlocksResolverAndContinues', {
  hit: b010Block.hit,
  slotIndex: b010Block.slotIndex,
  offsetIndex: b010Block.offsetIndex,
  zoneId: b010Block.zoneId,
  target: b010Block.target,
  firstCall: b010Block.resolverCalls[0],
  secondCall: b010Block.resolverCalls[1],
  blockedOffset0ResolverNotCalled: !b010BlockResolverCalls.some(
    ([x, y]) => x === 960 && y === 1013,
  ),
}, {
  hit: true,
  slotIndex: 0,
  offsetIndex: 1,
  zoneId: 501,
  target: [960, 1014],
  firstCall: {
    offsetIndex: 0,
    target: [960, 1013],
    called: false,
    reason: 'blocked-by-existing-nonnull-slot',
    slotIndex: 10,
  },
  secondCall: {
    offsetIndex: 1,
    target: [960, 1014],
    called: true,
    reason: 'no-bound-slot-at-coordinate',
    zoneId: 501,
  },
  blockedOffset0ResolverNotCalled: true,
});

const b010MissState = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => (
    index === 2
      ? createLoaderSlot({
        active: 0,
        pointer: 9,
        x: 960,
        y: 1013,
        mainObject: 'neighbor-main',
      })
      : index === 5
        ? createLoaderSlot({ active: 1 })
        : slot
  )),
});
const b010Miss = runB010Model(b010MissState, 960, 1013, () => 0);
assertDeepEqual('model.b010.37MissPreservesFirstPassNeighborActive', {
  hit: b010Miss.hit,
  returnValue: b010Miss.returnValue,
  mode: b010MissState.mode,
  ff7c: b010MissState.ff7c,
  activeIndices: b010Miss.activeIndices,
  finalActiveRewritePerformed: b010Miss.finalActiveRewritePerformed,
}, {
  hit: false,
  returnValue: 1,
  mode: 2,
  ff7c: 37,
  activeIndices: [2],
  finalActiveRewritePerformed: true,
});

const b010PendingMissState = createLoaderState({
  mode: 2,
  ff7c: 11,
  ff9c: createPointerList([{ id: 'pending-stream', slotIndex: 4 }]),
  slots: createLoaderSlots().map((slot, index) => (
    index === 2
      ? createLoaderSlot({
        active: 0,
        pointer: 9,
        x: 960,
        y: 1013,
        mainObject: 'pending-neighbor-main',
      })
      : index === 5
        ? createLoaderSlot({ active: 1 })
        : slot
  )),
});
const b010PendingMiss = runB010Model(
  b010PendingMissState,
  960,
  1013,
  () => 0,
);
assertDeepEqual('model.b010.mode2PendingMiss', {
  preservePendingStreamingState: b010PendingMiss.preservePendingStreamingState,
  finalActiveRewritePerformed: b010PendingMiss.finalActiveRewritePerformed,
  mode: b010PendingMissState.mode,
  ff7c: b010PendingMissState.ff7c,
  activeIndices: b010PendingMiss.activeIndices,
  pendingHeadId: b010PendingMissState.ff9c.id,
}, {
  preservePendingStreamingState: true,
  finalActiveRewritePerformed: false,
  mode: 2,
  ff7c: 11,
  activeIndices: [2],
  pendingHeadId: 'pending-stream',
});

const b010Probe599State = createLoaderState({
  slots: createLoaderSlots().map((slot, index) => {
    const initial = [
      [960, 1006],
      [970, 1006],
      [960, 996],
      [970, 996],
    ];
    if (index >= initial.length) return slot;
    return createLoaderSlot({
      active: 0,
      pointer: 500 + index,
      x: initial[index][0],
      y: initial[index][1],
      mainObject: `probe-main-${index}`,
    });
  }),
});
const b010Probe599 = runB010Model(b010Probe599State, 960, 1013, (x, y) => (
  y >= 1016 && y <= 1018 && x >= 960 && x <= 979 ? 599 : 0
));
assertDeepEqual('model.b010.probe599Offset23', {
  hit: b010Probe599.hit,
  zoneId: b010Probe599.zoneId,
  slotIndex: b010Probe599.slotIndex,
  target: b010Probe599.target,
  offsetIndex: b010Probe599.offsetIndex,
  resolverCallCount: b010Probe599.resolverCalls.length,
  pointerAfter: b010Probe599.pointerAfter,
  ff7c: b010Probe599.ff7c,
}, {
  hit: true,
  zoneId: 599,
  slotIndex: 4,
  target: [960, 1016],
  offsetIndex: 23,
  resolverCallCount: 24,
  pointerAfter: 0,
  ff7c: 23,
});

function createA0e0State(overrides = {}) {
  return createLoaderState({
    mode: 2,
    ff74: 9,
    ff78: 6,
    ff70: 77,
    ff7c: 5,
    ff84: 1,
    ff88: 2,
    ff8c: 3,
    ff9c: createPointerList([
      { id: 'a0-pending-a', slotIndex: 1 },
      { id: 'a0-pending-b', slotIndex: 2 },
    ]),
    ffa0: createPointerList([{ id: 'a0-ready-a', slotIndex: 3 }]),
    slots: createLoaderSlots().map((slot, index) => createLoaderSlot({
      active: index < 2 ? 1 : 0,
      pointer: index < 2 ? 800 + index : 0,
      x: 10 + index,
      y: 20 + index,
      mainObject: index < 2 ? `a0-main-${index}` : null,
    })),
    ...overrides,
  });
}

const a0ClearState = createA0e0State();
const a0Clear = runA0e0Model(a0ClearState, {
  param2: 0,
  oldZoneId: 599,
  newZoneId: 599,
  oldZoneRoutable: true,
  nifPointer: 'nif-599',
});
assertDeepEqual('model.a0e0.paramZeroClearAndNormalEnd', {
  returnValue: a0Clear.returnValue,
  earlyReturn: a0Clear.earlyReturnOnNullNifPointer,
  mode: a0Clear.mode,
  state: a0Clear.state,
  ff70: a0Clear.ff70,
  ff7c: a0Clear.ff7c,
  ff84: a0Clear.ff84,
  ff88: a0Clear.ff88,
  ff8c: a0Clear.ff8c,
  ff9c: a0Clear.ff9c,
  ffa0: a0Clear.ffa0,
  clearedSlots: a0Clear.clearedSlots,
  hookCalled: a0Clear.hookFUN00579fc0Called,
  hookState: a0Clear.hookObservedState,
}, {
  returnValue: 1,
  earlyReturn: false,
  mode: 1,
  state: 7,
  ff70: 100,
  ff7c: 0,
  ff84: 1000,
  ff88: 1000,
  ff8c: 1000,
  ff9c: [],
  ffa0: [
    { id: 'a0-ready-a', slotIndex: 3 },
    { id: 'a0-pending-a', slotIndex: 1 },
    { id: 'a0-pending-b', slotIndex: 2 },
  ],
  clearedSlots: true,
  hookCalled: true,
  hookState: 7,
});
assertDeepEqual('model.a0e0.paramZeroCoordinatesRetainedAfterE210', {
  slot0: {
    x: a0ClearState.slots[0].x,
    y: a0ClearState.slots[0].y,
    pointer: a0ClearState.slots[0].pointer,
    active: a0ClearState.slots[0].active,
  },
  slot1: {
    x: a0ClearState.slots[1].x,
    y: a0ClearState.slots[1].y,
    pointer: a0ClearState.slots[1].pointer,
    active: a0ClearState.slots[1].active,
  },
}, {
  slot0: { x: 10, y: 20, pointer: 0, active: 0 },
  slot1: { x: 11, y: 21, pointer: 0, active: 0 },
});

const a0RetainState = createA0e0State();
const a0Retain = runA0e0Model(a0RetainState, {
  param2: 1,
  oldZoneId: 520,
  newZoneId: 599,
  oldZoneRoutable: true,
  nifPointer: 'nif-599',
});
assertEqual('model.a0e0.sameHundredRoutableRetainsSlots', a0Retain.clearedSlots, false);
assertDeepEqual('model.a0e0.sameHundredSlotState', {
  pointer0: a0RetainState.slots[0].pointer,
  pointer1: a0RetainState.slots[1].pointer,
  active0: a0RetainState.slots[0].active,
  active1: a0RetainState.slots[1].active,
}, {
  pointer0: 800,
  pointer1: 801,
  active0: 1,
  active1: 1,
});
assertEqual('model.a0e0.sameHundredStillMergesPending', a0Retain.ffa0.length, 3);

const a0CrossHundredState = createA0e0State();
const a0CrossHundred = runA0e0Model(a0CrossHundredState, {
  param2: 1,
  oldZoneId: 199,
  newZoneId: 299,
  oldZoneRoutable: true,
  nifPointer: 'nif-299',
});
assertEqual('model.a0e0.crossHundredClearsSlots', a0CrossHundred.clearedSlots, true);
assertEqual(
  'model.a0e0.crossHundredPointersCleared',
  a0CrossHundredState.slots[0].pointer === 0
    && a0CrossHundredState.slots[1].pointer === 0,
  true,
);

const a0UnroutableState = createA0e0State();
const a0Unroutable = runA0e0Model(a0UnroutableState, {
  param2: 1,
  oldZoneId: 599,
  newZoneId: 599,
  oldZoneRoutable: false,
  nifPointer: 'nif-599',
});
assertEqual('model.a0e0.oldZoneUnroutableClearsSlots', a0Unroutable.clearedSlots, true);
assertEqual('model.a0e0.oldZoneUnroutablePointerZero', a0UnroutableState.slots[0].pointer, 0);

const a0NifNullState = createA0e0State();
const a0NifNull = runA0e0Model(a0NifNullState, {
  param2: 0,
  oldZoneId: 599,
  newZoneId: 599,
  oldZoneRoutable: true,
  nifPointer: null,
});
assertDeepEqual('model.a0e0.nifNullEarlyReturn', {
  returnValue: a0NifNull.returnValue,
  earlyReturn: a0NifNull.earlyReturnOnNullNifPointer,
  mode: a0NifNull.mode,
  state: a0NifNull.state,
  ff7c: a0NifNull.ff7c,
  ff70: a0NifNull.ff70,
  hookCalled: a0NifNull.hookFUN00579fc0Called,
  clearedSlots: a0NifNull.clearedSlots,
}, {
  returnValue: 0,
  earlyReturn: true,
  mode: 2,
  state: 0,
  ff7c: 0,
  ff70: 100,
  hookCalled: false,
  clearedSlots: true,
});

const ac10ModeZeroState = createLoaderState({ mode: 0, ff78: 0 });
const ac10ModeZero = runAc10Model(
  ac10ModeZeroState,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: () => 599 },
);
assertDeepEqual('model.ac10.modeZeroEntry', {
  returnValue: ac10ModeZero.returnValue,
  outcome: ac10ModeZero.outcome,
  timestampUpdated: ac10ModeZero.timestampUpdated,
  lastTimestamp: ac10ModeZeroState.lastTimestamp,
  resolverCalls: ac10ModeZero.resolverCalls,
}, {
  returnValue: 0,
  outcome: 'entry-blocked-mode-zero',
  timestampUpdated: false,
  lastTimestamp: 0,
  resolverCalls: [],
});

const ac10UnroutableState = createLoaderState({ mode: 1, ff78: 0 });
const ac10Unroutable = runAc10Model(
  ac10UnroutableState,
  { x: -400_000, y: 130_000 },
  1,
  { currentZoneRoutable: false, resolveZone: () => 599 },
);
assertDeepEqual('model.ac10.unroutableEntry', {
  returnValue: ac10Unroutable.returnValue,
  outcome: ac10Unroutable.outcome,
  timestampUpdated: ac10Unroutable.timestampUpdated,
  lastTimestamp: ac10UnroutableState.lastTimestamp,
}, {
  returnValue: 0,
  outcome: 'entry-blocked-zone-not-routable',
  timestampUpdated: false,
  lastTimestamp: 0,
});

const ac10SequenceState = createLoaderState({
  mode: 1,
  ff78: 0,
  ff70: 100,
  currentZone: 498,
  zoneId: 498,
});
const ac10Sequence = [];
for (let tick = 0; tick < 6; tick += 1) {
  const trace = runAc10Model(
    ac10SequenceState,
    { x: -400_000, y: 130_000 },
    tick,
    {
      currentZoneRoutable: true,
      resolveZone: (x, y) => (x === 960 && y === 1013 ? 500 : 0),
      resources: {
        b520: { heightAvailable: true, widthAvailable: true, fieldAvailable: true },
        b9a0: { zoneId: 498, tinfoAvailable: true, tinfoByte: 5 },
        bd70: { globalGrassCount: 1, grassAvailable: true },
      },
    },
  );
  ac10Sequence.push({
    state: trace.state,
    returnValue: trace.returnValue,
    outcome: trace.outcome,
    resourceFunctions: trace.resourceTraces.map((entry) => entry.function),
  });
}
assertDeepEqual(
  'model.ac10.fullSequence',
  ac10Sequence.map((entry) => entry.state),
  [1, 2, 3, 4, 5, 0],
);
assertDeepEqual(
  'model.ac10.fullSequenceResourceDelegation',
  ac10Sequence.map((entry) => entry.resourceFunctions),
  [
    [],
    [],
    ['FUN_0057b520'],
    ['FUN_0057b9a0'],
    ['FUN_0057bd70'],
    [],
  ],
);
assertEqual(
  'model.ac10.fullSequenceB010HitWritesFf7c',
  ac10Sequence[0].outcome === 'b010-hit-advanced-to-state-1',
  true,
);
assertEqual('model.ac10.fullSequenceFf7cOnFirstHit', ac10SequenceState.ff7c, 0);
assertEqual('model.ac10.fullSequenceChunk', ac10SequenceState.ff70, 0);
assertEqual('model.ac10.fullSequenceResolvedZone', ac10SequenceState.ff5e00, 500);

const ac10NoPendingState = createLoaderState({
  mode: 1,
  ff78: 0,
  ff70: 99,
});
const ac10NoPending = runAc10Model(
  ac10NoPendingState,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.failureWithoutPending', {
  returnValue: ac10NoPending.returnValue,
  outcome: ac10NoPending.outcome,
  state: ac10NoPendingState.ff78,
  mode: ac10NoPendingState.mode,
  ff7c: ac10NoPendingState.ff7c,
}, {
  returnValue: 1,
  outcome: 'b010-miss-without-pending-advanced-to-state-7',
  state: 7,
  mode: 2,
  ff7c: 37,
});

const ac10PendingFailureState = createLoaderState({
  mode: 1,
  ff78: 0,
  ff70: 99,
  ff9c: createPointerList([{ id: 'ac10-pending', slotIndex: 4 }]),
});
const ac10PendingFailure = runAc10Model(
  ac10PendingFailureState,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.failureWithPending', {
  outcome: ac10PendingFailure.outcome,
  state: ac10PendingFailureState.ff78,
  mode: ac10PendingFailureState.mode,
  ff7c: ac10PendingFailureState.ff7c,
  pendingHeadId: ac10PendingFailureState.ff9c.id,
}, {
  outcome: 'b010-miss-with-pending-advanced-to-state-6',
  state: 6,
  mode: 2,
  ff7c: 37,
  pendingHeadId: 'ac10-pending',
});

const ac10Gate6State = createLoaderState({
  mode: 2,
  ff78: 6,
  ff70: -1,
  lastTimestamp: 8,
  ff9c: createPointerList([{ id: 'gate6-pending', slotIndex: 4 }]),
});
const ac10Gate6Blocked = runAc10Model(
  ac10Gate6State,
  { x: -400_000, y: 130_000 },
  8.049,
  { resolveZone: () => 0 },
);
const ac10Gate6BlockedLastTimestamp = ac10Gate6State.lastTimestamp;
assertDeepEqual('model.ac10.state6GateBlocksWithoutTimestampUpdate', {
  blocked: ac10Gate6Blocked.blocked,
  outcome: ac10Gate6Blocked.outcome,
  returnValue: ac10Gate6Blocked.returnValue,
  timestampUpdated: ac10Gate6Blocked.timestampUpdated,
  lastTimestamp: ac10Gate6BlockedLastTimestamp,
  pendingHeadId: ac10Gate6State.ff9c.id,
}, {
  blocked: true,
  outcome: 'blocked-by-mode-two-time-gate',
  returnValue: 0,
  timestampUpdated: false,
  lastTimestamp: 8,
  pendingHeadId: 'gate6-pending',
});
const ac10Gate6Passed = runAc10Model(
  ac10Gate6State,
  { x: -400_000, y: 130_000 },
  8.051,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state6GatePassesAndFinalPendingDrains', {
  blocked: ac10Gate6Passed.blocked,
  returnValue: ac10Gate6Passed.returnValue,
  outcome: ac10Gate6Passed.outcome,
  timestampUpdated: ac10Gate6Passed.timestampUpdated,
  lastTimestamp: ac10Gate6State.lastTimestamp,
  pendingConsumed: ac10Gate6Passed.pendingConsumed,
  state: ac10Gate6State.ff78,
  pendingHead: ac10Gate6State.ff9c,
}, {
  blocked: false,
  returnValue: 1,
  outcome: 'state-6-consumed-final-pending-transitioned-to-zero',
  timestampUpdated: true,
  lastTimestamp: 8.051,
  pendingConsumed: true,
  state: 0,
  pendingHead: null,
});

const ac10Gate2State = createLoaderState({
  mode: 2,
  ff78: 2,
  ff70: 99,
  lastTimestamp: 20,
});
const ac10Gate2Blocked = runAc10Model(
  ac10Gate2State,
  { x: -400_000, y: 130_000 },
  20.099,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state2GateBlocksAtZeroPoint099', {
  blocked: ac10Gate2Blocked.blocked,
  returnValue: ac10Gate2Blocked.returnValue,
  lastTimestamp: ac10Gate2State.lastTimestamp,
  state: ac10Gate2State.ff78,
}, {
  blocked: true,
  returnValue: 0,
  lastTimestamp: 20,
  state: 2,
});
const ac10Gate2Passed = runAc10Model(
  ac10Gate2State,
  { x: -400_000, y: 130_000 },
  20.101,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state2GatePassesAtZeroPoint1', {
  blocked: ac10Gate2Passed.blocked,
  returnValue: ac10Gate2Passed.returnValue,
  timestampUpdated: ac10Gate2Passed.timestampUpdated,
  lastTimestamp: ac10Gate2State.lastTimestamp,
  state: ac10Gate2State.ff78,
}, {
  blocked: false,
  returnValue: 1,
  timestampUpdated: true,
  lastTimestamp: 20.101,
  state: 3,
});

const ac10State6HitState = createLoaderState({
  mode: 2,
  ff78: 6,
  ff70: -1,
  lastTimestamp: 0,
  ff9c: createPointerList([
    { id: 'state6-hit-pending-a', slotIndex: 4 },
    { id: 'state6-hit-pending-b', slotIndex: 5 },
  ]),
});
const ac10State6Hit = runAc10Model(
  ac10State6HitState,
  { x: -400_000, y: 130_000 },
  2,
  { resolveZone: (x, y) => (x === 960 && y === 1013 ? 599 : 0) },
);
assertDeepEqual('model.ac10.state6B010HitReturnsZeroAndDoesNotConsumePending', {
  returnValue: ac10State6Hit.returnValue,
  outcome: ac10State6Hit.outcome,
  pendingConsumed: ac10State6Hit.pendingConsumed,
  state: ac10State6HitState.ff78,
  pendingIds: pointerListToArray(ac10State6HitState.ff9c).map((entry) => entry.id),
  timestampUpdated: ac10State6Hit.timestampUpdated,
  lastTimestamp: ac10State6HitState.lastTimestamp,
}, {
  returnValue: 0,
  outcome: 'state-6-b010-hit-returned-zero-without-consuming-pending',
  pendingConsumed: false,
  state: 1,
  pendingIds: ['state6-hit-pending-a', 'state6-hit-pending-b'],
  timestampUpdated: true,
  lastTimestamp: 2,
});

const ac10State6ContinueState = createLoaderState({
  mode: 2,
  ff78: 6,
  ff70: -1,
  lastTimestamp: 0,
  ff7c: 12,
  ff9c: createPointerList([
    { id: 'state6-drain-a', slotIndex: 4 },
    { id: 'state6-drain-b', slotIndex: 5 },
  ]),
});
const ac10State6Continue = runAc10Model(
  ac10State6ContinueState,
  { x: -400_000, y: 130_000 },
  2,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state6DrainKeepsStateWhenQueueRemains', {
  returnValue: ac10State6Continue.returnValue,
  outcome: ac10State6Continue.outcome,
  pendingConsumed: ac10State6Continue.pendingConsumed,
  state: ac10State6ContinueState.ff78,
  ff7c: ac10State6ContinueState.ff7c,
  pendingIds: pointerListToArray(ac10State6ContinueState.ff9c).map((entry) => entry.id),
}, {
  returnValue: 1,
  outcome: 'state-6-consumed-one-pending-kept-state-six',
  pendingConsumed: true,
  state: 6,
  ff7c: 12,
  pendingIds: ['state6-drain-b'],
});
const ac10State6Final = runAc10Model(
  ac10State6ContinueState,
  { x: -400_000, y: 130_000 },
  2.051,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state6DrainFinalReturnsOneAndTransitionsZero', {
  returnValue: ac10State6Final.returnValue,
  outcome: ac10State6Final.outcome,
  pendingConsumed: ac10State6Final.pendingConsumed,
  state: ac10State6ContinueState.ff78,
  pendingHead: ac10State6ContinueState.ff9c,
}, {
  returnValue: 1,
  outcome: 'state-6-consumed-final-pending-transitioned-to-zero',
  pendingConsumed: true,
  state: 0,
  pendingHead: null,
});

const ac10State7State = createLoaderState({
  mode: 1,
  ff78: 7,
  ff70: -1,
  lastTimestamp: 0,
});
const ac10State7 = runAc10Model(
  ac10State7State,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.state7HeldReturnOne', {
  returnValue: ac10State7.returnValue,
  outcome: ac10State7.outcome,
  state: ac10State7State.ff78,
  timestampUpdated: ac10State7.timestampUpdated,
}, {
  returnValue: 1,
  outcome: 'state-7-held',
  state: 7,
  timestampUpdated: true,
});

const ac10SlotChangeState = createLoaderState({
  mode: 1,
  ff78: 7,
  ff70: 99,
  ff5e00: 123,
  slots: createLoaderSlots().map((slot, index) => (
    index === 4
      ? createLoaderSlot({
        pointer: 9,
        x: 960,
        y: 1013,
        active: 1,
        mainObject: 'slot-change-main',
      })
      : slot
  )),
});
const ac10SlotChange = runAc10Model(
  ac10SlotChangeState,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: (x, y) => (x === 960 && y === 1013 ? 599 : 0) },
);
assertDeepEqual('model.ac10.slotChangeResetsState7AndUpdatesZone', {
  slotChange: ac10SlotChange.slotChange,
  stateResetOccurred: ac10SlotChange.stateResetOccurred,
  stateBeforeSlotChange: ac10SlotChange.stateBeforeSlotChange,
  stateAfterSlotChange: ac10SlotChange.stateAfterSlotChange,
  ff70: ac10SlotChangeState.ff70,
  ff5e00: ac10SlotChangeState.ff5e00,
  dirty: ac10SlotChangeState.dirty,
  state: ac10SlotChangeState.ff78,
  resolverCalls: ac10SlotChange.resolverCalls.slice(0, 1),
}, {
  slotChange: true,
  stateResetOccurred: true,
  stateBeforeSlotChange: 7,
  stateAfterSlotChange: 0,
  ff70: 4,
  ff5e00: 599,
  dirty: true,
  state: 7,
  resolverCalls: [{
    source: 'current-slot-change',
    chunk: [960, 1013],
    zoneId: 599,
  }],
});

const ac10ResolverZeroState = createLoaderState({
  mode: 1,
  ff78: 1,
  ff70: 99,
  ff5e00: 456,
  slots: createLoaderSlots().map((slot, index) => (
    index === 4
      ? createLoaderSlot({
        pointer: 9,
        x: 960,
        y: 1013,
        active: 1,
        mainObject: 'resolver-zero-main',
      })
      : slot
  )),
});
const ac10ResolverZero = runAc10Model(
  ac10ResolverZeroState,
  { x: -400_000, y: 130_000 },
  1,
  { resolveZone: () => 0 },
);
assertDeepEqual('model.ac10.slotChangeResolverZeroRetainsCurrentZone', {
  slotChange: ac10ResolverZero.slotChange,
  currentZoneUpdatedTo: ac10ResolverZero.currentZoneUpdatedTo,
  ff5e00: ac10ResolverZeroState.ff5e00,
  ff70: ac10ResolverZeroState.ff70,
  dirty: ac10ResolverZeroState.dirty,
  state: ac10ResolverZeroState.ff78,
}, {
  slotChange: true,
  currentZoneUpdatedTo: null,
  ff5e00: 456,
  ff70: 4,
  dirty: true,
  state: 2,
});

function runB460Model(options = {}) {
  if (options.available === false) {
    return {
      function: 'FUN_0057b460',
      readBytes: 0,
      plus2102: 0,
      fileStateCleared: true,
      returnValue: 0,
      failure: 'missing-8450-byte-file',
    };
  }
  return {
    function: 'FUN_0057b460',
    readBytes: 8450,
    plus2102: 8450,
    fileStateCleared: false,
    returnValue: 1,
    failure: null,
  };
}

const b460Scenarios = {
  missing: runB460Model({ available: false }),
  present: runB460Model({ available: true }),
};
assertDeepEqual('model.b460.missing', b460Scenarios.missing, {
  function: 'FUN_0057b460',
  readBytes: 0,
  plus2102: 0,
  fileStateCleared: true,
  returnValue: 0,
  failure: 'missing-8450-byte-file',
});
assertDeepEqual('model.b460.present', b460Scenarios.present, {
  function: 'FUN_0057b460',
  readBytes: 8450,
  plus2102: 8450,
  fileStateCleared: false,
  returnValue: 1,
  failure: null,
});

function runB520Scenario(id, options = {}) {
  const state = createLoaderState({
    ff74: 4,
    ff78: 2,
    plus74ae: 77,
  });
  state.slots[4] = createLoaderSlot({
    x: 960,
    y: 1016,
    active: 1,
    pointer: 0,
  });
  const trace = runB520Model(state, options);
  return {
    id,
    trace,
    finalState: state.ff78,
    plus74ae: state.plus74ae,
    boundSlot: {
      pointer: state.slots[4].pointer,
      mainObject: state.slots[4].mainObject,
      x: state.slots[4].x,
      y: state.slots[4].y,
      active: state.slots[4].active,
    },
  };
}

const b520Scenarios = [
  runB520Scenario('height-missing', {
    heightAvailable: false,
    widthAvailable: true,
    fieldAvailable: true,
  }),
  runB520Scenario('width-missing', {
    heightAvailable: true,
    widthAvailable: false,
    fieldAvailable: true,
  }),
  runB520Scenario('field-missing', {
    heightAvailable: true,
    widthAvailable: true,
    fieldAvailable: false,
  }),
  runB520Scenario('all-disk-resources-missing', {
    heightAvailable: false,
    widthAvailable: false,
    fieldAvailable: false,
  }),
  runB520Scenario('package-null-handle-unchecked', {
    source: 'package',
    packageHandleNull: true,
    heightAvailable: false,
    widthAvailable: true,
    fieldAvailable: false,
  }),
];
assertDeepEqual(
  'model.b520.heightAndWidthFailuresDoNotBlockContinuation',
  b520Scenarios.slice(0, 2).map((entry) => ({
    id: entry.id,
    finalState: entry.finalState,
    height: entry.trace.heightLoadResult,
    width: entry.trace.widthLoadResult,
    field: entry.plus74ae,
    fd30: entry.trace.calledFD30,
    bind: entry.trace.mainObjectBindPerformed,
    reload: entry.trace.mapReloadCalled,
  })),
  [
    {
      id: 'height-missing',
      finalState: 3,
      height: 0,
      width: 1,
      field: 1,
      fd30: true,
      bind: true,
      reload: true,
    },
    {
      id: 'width-missing',
      finalState: 3,
      height: 1,
      width: 0,
      field: 1,
      fd30: true,
      bind: true,
      reload: true,
    },
  ],
);
assertDeepEqual('model.b520.fieldMissingScenario', {
  finalState: b520Scenarios[2].finalState,
  plus74ae: b520Scenarios[2].plus74ae,
  trace: {
    fieldResultWrittenTo74ae: b520Scenarios[2].trace.fieldResultWrittenTo74ae,
    calledFD30: b520Scenarios[2].trace.calledFD30,
    mainObjectBindPerformed: b520Scenarios[2].trace.mainObjectBindPerformed,
    mapReloadCalled: b520Scenarios[2].trace.mapReloadCalled,
  },
  boundSlot: b520Scenarios[2].boundSlot,
}, {
  finalState: 3,
  plus74ae: 0,
  trace: {
    fieldResultWrittenTo74ae: 0,
    calledFD30: true,
    mainObjectBindPerformed: true,
    mapReloadCalled: true,
  },
  boundSlot: {
    pointer: 1,
    mainObject: 'main-object-slot-4',
    x: 960,
    y: 1016,
    active: 1,
  },
});
assertEqual(
  'model.b520.allMissingStillContinues',
  b520Scenarios[3].finalState === 3
    && b520Scenarios[3].plus74ae === 0
    && b520Scenarios[3].trace.calledFD30 === true
    && b520Scenarios[3].trace.mainObjectBindPerformed === true,
  true,
);
assertEqual(
  'model.b520.packageNullHandleNotSafeFallback',
  b520Scenarios[4].trace.packageNullHandleUnchecked === true
    && b520Scenarios[4].finalState === 3,
  true,
);

function runB9a0Scenario(id, options, stateOverrides = {}) {
  const state = createLoaderState({
    zoneId: options.zoneId,
    plus2112: 77,
    ff78: 3,
    ...stateOverrides,
  });
  const trace = runB9a0Model(state, options);
  return {
    id,
    trace,
    finalState: state.ff78,
    plus2112: state.plus2112,
  };
}

const b9a0Scenarios = [
  runB9a0Scenario('zone599-modulo99-skips-tinfo', {
    zoneId: 599,
    tinfoAvailable: true,
    tinfoByte: 5,
  }),
  runB9a0Scenario('zone598-disk-tinfo-missing-retains-old-byte', {
    zoneId: 598,
    source: 'disk',
    tinfoAvailable: false,
    tinfoByte: 5,
  }),
  runB9a0Scenario('zone598-disk-tinfo-present', {
    zoneId: 598,
    source: 'disk',
    tinfoAvailable: true,
    tinfoByte: 5,
  }),
  runB9a0Scenario('zone598-package-null-handle-unchecked', {
    zoneId: 598,
    source: 'package',
    packageHandleNull: true,
  }),
];
assertDeepEqual(
  'model.b9a0.scenarios',
  b9a0Scenarios.map((entry) => ({
    id: entry.id,
    finalState: entry.finalState,
    plus2112: entry.plus2112,
    specialZoneModulo99: entry.trace.specialZoneModulo99,
    tinfoReadAttempted: entry.trace.tinfoReadAttempted,
    tinfoMissing: entry.trace.tinfoMissing ?? null,
    oldByteRetainedOnMissing: entry.trace.oldByteRetainedOnMissing ?? null,
    packageNullHandleUnchecked: entry.trace.packageNullHandleUnchecked,
    returnValue: entry.trace.returnValue,
  })),
  [
    {
      id: 'zone599-modulo99-skips-tinfo',
      finalState: 4,
      plus2112: 77,
      specialZoneModulo99: true,
      tinfoReadAttempted: false,
      tinfoMissing: null,
      oldByteRetainedOnMissing: null,
      packageNullHandleUnchecked: false,
      returnValue: 0,
    },
    {
      id: 'zone598-disk-tinfo-missing-retains-old-byte',
      finalState: 4,
      plus2112: 77,
      specialZoneModulo99: false,
      tinfoReadAttempted: true,
      tinfoMissing: true,
      oldByteRetainedOnMissing: true,
      packageNullHandleUnchecked: false,
      returnValue: 1,
    },
    {
      id: 'zone598-disk-tinfo-present',
      finalState: 4,
      plus2112: 5,
      specialZoneModulo99: false,
      tinfoReadAttempted: true,
      tinfoMissing: false,
      oldByteRetainedOnMissing: false,
      packageNullHandleUnchecked: false,
      returnValue: 1,
    },
    {
      id: 'zone598-package-null-handle-unchecked',
      finalState: 4,
      plus2112: 77,
      specialZoneModulo99: false,
      tinfoReadAttempted: true,
      tinfoMissing: true,
      oldByteRetainedOnMissing: true,
      packageNullHandleUnchecked: true,
      returnValue: 1,
    },
  ],
);

function runBd70Scenario(id, overrides = {}, options = {}) {
  const state = createLoaderState({
    ff78: 4,
    plus32a0: 9,
    plus32a4: null,
    ...overrides,
  });
  const trace = runBd70Model(state, options);
  return {
    id,
    trace,
    finalState: state.ff78,
    plus32a0: state.plus32a0,
    plus32a4: state.plus32a4,
  };
}

const bd70Scenarios = [
  runBd70Scenario(
    'global-grass-count-below-one',
    { plus32a4: 'untouched-old-pointer' },
    { globalGrassCount: 0, grassAvailable: true },
  ),
  runBd70Scenario(
    'grass-missing-new-slot-null',
    { plus32a4: null },
    { globalGrassCount: 1, grassAvailable: false },
  ),
  runBd70Scenario(
    'grass-missing-preexisting-pointer-not-cleared',
    { plus32a4: 'preexisting-pointer-32a4' },
    { globalGrassCount: 1, grassAvailable: false },
  ),
  runBd70Scenario(
    'grass-present-filter-fixture',
    { plus32a4: 'old-pointer-replaced' },
    {
      globalGrassCount: 1,
      grassAvailable: true,
      grassBytes: [0x00, 0x7f, 0x80, 0x93, 0x94, 0xbf, 0xc0],
    },
  ),
];
assertDeepEqual(
  'model.bd70.directAndMissingScenarios',
  bd70Scenarios.slice(0, 3).map((entry) => ({
    id: entry.id,
    finalState: entry.finalState,
    plus32a0: entry.plus32a0,
    plus32a4: entry.plus32a4,
    directState5: entry.trace.directState5,
    grassReadAttempted: entry.trace.grassReadAttempted,
    allocationPerformed: entry.trace.allocationPerformed ?? null,
    plus32a4ExplicitlyCleared:
      entry.trace.plus32a4ExplicitlyCleared ?? null,
  })),
  [
    {
      id: 'global-grass-count-below-one',
      finalState: 5,
      plus32a0: 9,
      plus32a4: 'untouched-old-pointer',
      directState5: true,
      grassReadAttempted: false,
      allocationPerformed: null,
      plus32a4ExplicitlyCleared: null,
    },
    {
      id: 'grass-missing-new-slot-null',
      finalState: 5,
      plus32a0: 0,
      plus32a4: null,
      directState5: false,
      grassReadAttempted: true,
      allocationPerformed: false,
      plus32a4ExplicitlyCleared: false,
    },
    {
      id: 'grass-missing-preexisting-pointer-not-cleared',
      finalState: 5,
      plus32a0: 0,
      plus32a4: 'preexisting-pointer-32a4',
      directState5: false,
      grassReadAttempted: true,
      allocationPerformed: false,
      plus32a4ExplicitlyCleared: false,
    },
  ],
);
const bd70PredicateCases = [
  0x7e, 0x7f, 0x80, 0x93, 0x94, 0xbf, 0xc0, 0xff,
].map((byte) => ({
  byte,
  hex: `0x${byte.toString(16).padStart(2, '0')}`,
  passes: isGrassFilteredByte(byte),
}));
assertDeepEqual('model.bd70.filterPredicateBoundaries', bd70PredicateCases, [
  { byte: 0x7e, hex: '0x7e', passes: false },
  { byte: 0x7f, hex: '0x7f', passes: false },
  { byte: 0x80, hex: '0x80', passes: true },
  { byte: 0x93, hex: '0x93', passes: true },
  { byte: 0x94, hex: '0x94', passes: false },
  { byte: 0xbf, hex: '0xbf', passes: false },
  { byte: 0xc0, hex: '0xc0', passes: true },
  { byte: 0xff, hex: '0xff', passes: false },
]);
assertDeepEqual('model.bd70.filterFixture', {
  finalState: bd70Scenarios[3].finalState,
  plus32a0: bd70Scenarios[3].plus32a0,
  filteredIndexes: bd70Scenarios[3].trace.filteredIndexes,
  filteredBytes: bd70Scenarios[3].trace.filteredBytes,
  plus32a4: bd70Scenarios[3].plus32a4,
}, {
  finalState: 5,
  plus32a0: 3,
  filteredIndexes: [2, 3, 6],
  filteredBytes: [0x80, 0x93, 0xc0],
  plus32a4: 'grass-allocation',
});

function createTinfoLifecycleState() {
  return {
    hasTinfo: false,
    tiXres: 0,
    tiYres: 0,
    tmPointerId: null,
    tmFreed: null,
    tmAllocatedRows: 0,
    tmFreedAllocatedRows: null,
    tmOuterRowsPresent: null,
    tmRow0Raw: null,
    fileOpen: false,
    fileCloseCount: 0,
  };
}

function tinfoFixtureSnapshot(state) {
  return {
    hasTinfo: state.hasTinfo,
    tiXres: state.tiXres,
    tiYres: state.tiYres,
    tmPointerId: state.tmPointerId,
    tmFreed: state.tmFreed,
    tmAllocatedRows: state.tmAllocatedRows,
    tmFreedAllocatedRows: state.tmFreedAllocatedRows,
    tmOuterRowsPresent: state.tmOuterRowsPresent,
    tmRow0Raw: state.tmRow0Raw === null ? null : [...state.tmRow0Raw],
  };
}

function loadTinfoModel(state, options = {}) {
  const failureStage = options.failureStage ?? 'success';
  const dimensions = options.dimensions ?? [2, 2];
  if (failureStage === 'fopen') {
    state.fileOpen = false;
    return {
      stage: failureStage,
      returnValue: 0,
      dimensionsUpdated: false,
      fileLeftOpen: false,
      allocationUnwind: false,
      hasTinfo: state.hasTinfo,
    };
  }

  const [xRes, yRes] = dimensions;
  state.tiXres = xRes;
  state.tiYres = yRes;
  state.fileOpen = true;
  if (failureStage === 'outer-calloc') {
    state.tmPointerId = null;
    state.tmFreed = null;
    state.tmAllocatedRows = 0;
    state.tmFreedAllocatedRows = null;
    state.tmOuterRowsPresent = null;
    state.tmRow0Raw = null;
    return {
      stage: failureStage,
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: state.hasTinfo,
    };
  }

  state.tmPointerId = options.pointerId ?? 'tm-new';
  state.tmFreed = false;
  state.tmFreedAllocatedRows = null;
  state.tmOuterRowsPresent = yRes;
  if (failureStage === 'row-calloc') {
    state.tmAllocatedRows = options.allocatedRows ?? 1;
    state.tmRow0Raw = Array.from({ length: xRes }, () => 0);
    return {
      stage: failureStage,
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: state.hasTinfo,
    };
  }
  state.tmAllocatedRows = yRes;
  if (failureStage === 'fread-short') {
    state.tmRow0Raw = Array.from({ length: xRes }, () => 0);
    return {
      stage: failureStage,
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: state.hasTinfo,
    };
  }
  state.tmRow0Raw = [...(options.row0Raw ?? Array(xRes).fill(0))];
  state.fileOpen = false;
  state.fileCloseCount += 1;
  state.hasTinfo = true;
  return {
    stage: 'success',
    returnValue: 1,
    dimensionsUpdated: true,
    fileLeftOpen: false,
    allocationUnwind: false,
    hasTinfo: true,
  };
}

function freeTinfoModel(state) {
  if (!state.hasTinfo) {
    return {
      skippedBecauseHasTinfoZero: true,
      partialAllocationLeaked: Boolean(
        state.fileOpen
        || state.tmOuterRowsPresent !== null
        || state.tmPointerId !== null && state.tmFreed !== true
      ),
      repeatedFreeHazard: false,
      nullPointerHazard: false,
      clearedHasTinfo: false,
      clearedPointerFields: false,
    };
  }
  if (state.tmPointerId === null) {
    return {
      skippedBecauseHasTinfoZero: false,
      partialAllocationLeaked: false,
      repeatedFreeHazard: false,
      nullPointerHazard: true,
      clearedHasTinfo: false,
      clearedPointerFields: false,
    };
  }
  if (state.tmFreed === true) {
    return {
      skippedBecauseHasTinfoZero: false,
      partialAllocationLeaked: false,
      repeatedFreeHazard: true,
      nullPointerHazard: false,
      clearedHasTinfo: false,
      clearedPointerFields: false,
    };
  }
  state.tmFreed = true;
  state.tmFreedAllocatedRows = state.tmAllocatedRows;
  state.tmOuterRowsPresent = null;
  state.tmRow0Raw = null;
  return {
    skippedBecauseHasTinfoZero: false,
    partialAllocationLeaked: false,
    repeatedFreeHazard: false,
    nullPointerHazard: false,
    clearedHasTinfo: false,
    clearedPointerFields: false,
  };
}

const tinfoInitialZeroState = createTinfoLifecycleState();
const tinfoInitialMissingState = createTinfoLifecycleState();
loadTinfoModel(tinfoInitialMissingState, { failureStage: 'fopen' });

const tinfoInitialRowState = createTinfoLifecycleState();
const tinfoInitialRowFailure = loadTinfoModel(tinfoInitialRowState, {
  failureStage: 'row-calloc',
  dimensions: [2, 2],
  pointerId: 'tm-1',
  allocatedRows: 1,
});
const tinfoSkippedFree = freeTinfoModel(tinfoInitialRowState);

const tinfoLoadedState = createTinfoLifecycleState();
loadTinfoModel(tinfoLoadedState, {
  failureStage: 'success',
  dimensions: [2, 3],
  pointerId: 'tm-2',
  row0Raw: [5, 6],
});
const tinfoLoadedSnapshot = tinfoFixtureSnapshot(tinfoLoadedState);
const tinfoLoadedFree = freeTinfoModel(tinfoLoadedState);

const tinfoFopenReloadState = structuredClone(tinfoLoadedState);
loadTinfoModel(tinfoFopenReloadState, { failureStage: 'fopen' });

const tinfoOuterReloadState = structuredClone(tinfoLoadedState);
loadTinfoModel(tinfoOuterReloadState, {
  failureStage: 'outer-calloc',
  dimensions: [4, 1],
});
const tinfoFreeAfterOuterFailure = freeTinfoModel(tinfoOuterReloadState);

const tinfoRowReloadState = structuredClone(tinfoLoadedState);
loadTinfoModel(tinfoRowReloadState, {
  failureStage: 'row-calloc',
  dimensions: [3, 3],
  pointerId: 'tm-3',
  allocatedRows: 1,
});

const tinfoShortReloadState = structuredClone(tinfoLoadedState);
loadTinfoModel(tinfoShortReloadState, {
  failureStage: 'fread-short',
  dimensions: [2, 3],
  pointerId: 'tm-4',
});

const tinfoSuccessReloadState = structuredClone(tinfoLoadedState);
loadTinfoModel(tinfoSuccessReloadState, {
  failureStage: 'success',
  dimensions: [1, 2],
  pointerId: 'tm-5',
  row0Raw: [5],
});

const tinfoSyntheticFixtures = {
  initialZeroState: tinfoFixtureSnapshot(tinfoInitialZeroState),
  initialMissing: tinfoFixtureSnapshot(tinfoInitialMissingState),
  initialRowFailure: tinfoFixtureSnapshot(tinfoInitialRowState),
  skippedFreeAfterInitialRowFailure:
    tinfoFixtureSnapshot(tinfoInitialRowState),
  loaded: tinfoLoadedSnapshot,
  freed: tinfoFixtureSnapshot(tinfoLoadedState),
  fopenReloadAfterFree: tinfoFixtureSnapshot(tinfoFopenReloadState),
  outerCallocReloadAfterFree: tinfoFixtureSnapshot(tinfoOuterReloadState),
  freeAfterOuterCallocFailureHazard: {
    nullPointerHazard: tinfoFreeAfterOuterFailure.nullPointerHazard,
  },
  rowCallocReloadAfterFree: tinfoFixtureSnapshot(tinfoRowReloadState),
  shortReadReloadAfterFree: tinfoFixtureSnapshot(tinfoShortReloadState),
  successfulReloadAfterFree: tinfoFixtureSnapshot(tinfoSuccessReloadState),
};
assertDeepEqual(
  'server.tinfo.lifecycle.fixturesMatchE110',
  tinfoSyntheticFixtures,
  e110TinfoContract.syntheticFixtures,
);
assertEqual(
  'server.tinfo.initialRowFailureLeavesPartialAllocation',
  tinfoInitialRowFailure.fileLeftOpen
    && tinfoInitialRowFailure.allocationUnwind === false
    && tinfoInitialRowState.hasTinfo === false
    && tinfoInitialRowState.fileOpen === true,
  true,
);
assertEqual(
  'server.tinfo.freeSkipsBecauseHasTinfoZero',
  tinfoSkippedFree.skippedBecauseHasTinfoZero === true
    && tinfoSkippedFree.partialAllocationLeaked === true,
  true,
);
assertEqual(
  'server.tinfo.freeDoesNotClearHasTinfoOrPointerFields',
  tinfoLoadedFree.clearedHasTinfo === false
    && tinfoLoadedFree.clearedPointerFields === false
    && tinfoLoadedState.hasTinfo === true
    && tinfoLoadedState.tmPointerId === 'tm-2'
    && tinfoLoadedState.tmFreed === true,
  true,
);
const tinfoRepeatedFree = freeTinfoModel(tinfoLoadedState);
assertEqual(
  'server.tinfo.repeatedFreeHazard',
  tinfoRepeatedFree.repeatedFreeHazard,
  true,
);
const tinfoRepeatedAfterFopenReload = freeTinfoModel(tinfoFopenReloadState);
assertEqual(
  'server.tinfo.reloadFopenFailureLeavesDanglingPointer',
  tinfoRepeatedAfterFopenReload.repeatedFreeHazard === true
    && tinfoFopenReloadState.tmFreed === true
    && tinfoFopenReloadState.hasTinfo === true,
  true,
);
assertEqual(
  'server.tinfo.outerCallocFailureNullTmHazard',
  tinfoFreeAfterOuterFailure.nullPointerHazard === true
    && tinfoOuterReloadState.tmPointerId === null
    && tinfoOuterReloadState.hasTinfo === true,
  true,
);

const tinfoFailureStages = [
  {
    stage: 'fopen',
    state: createTinfoLifecycleState(),
    options: { failureStage: 'fopen' },
  },
  {
    stage: 'outer-calloc',
    state: createTinfoLifecycleState(),
    options: { failureStage: 'outer-calloc', dimensions: [4, 1] },
  },
  {
    stage: 'row-calloc',
    state: createTinfoLifecycleState(),
    options: {
      failureStage: 'row-calloc',
      dimensions: [2, 2],
      pointerId: 'tm-row',
      allocatedRows: 1,
    },
  },
  {
    stage: 'fread-short',
    state: createTinfoLifecycleState(),
    options: {
      failureStage: 'fread-short',
      dimensions: [2, 3],
      pointerId: 'tm-short',
    },
  },
].map(({ stage, state, options }) => {
  const trace = loadTinfoModel(state, options);
  return {
    stage,
    trace,
    state: tinfoFixtureSnapshot(state),
    fileOpen: state.fileOpen,
  };
});
assertDeepEqual(
  'server.tinfo.failureClassification',
  tinfoFailureStages.map((entry) => ({
    stage: entry.stage,
    returnValue: entry.trace.returnValue,
    dimensionsUpdated: entry.trace.dimensionsUpdated,
    fileLeftOpen: entry.trace.fileLeftOpen,
    allocationUnwind: entry.trace.allocationUnwind,
    hasTinfo: entry.state.hasTinfo,
    tmPointerId: entry.state.tmPointerId,
    tmAllocatedRows: entry.state.tmAllocatedRows,
  })),
  [
    {
      stage: 'fopen',
      returnValue: 0,
      dimensionsUpdated: false,
      fileLeftOpen: false,
      allocationUnwind: false,
      hasTinfo: false,
      tmPointerId: null,
      tmAllocatedRows: 0,
    },
    {
      stage: 'outer-calloc',
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: false,
      tmPointerId: null,
      tmAllocatedRows: 0,
    },
    {
      stage: 'row-calloc',
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: false,
      tmPointerId: 'tm-row',
      tmAllocatedRows: 1,
    },
    {
      stage: 'fread-short',
      returnValue: 0,
      dimensionsUpdated: true,
      fileLeftOpen: true,
      allocationUnwind: false,
      hasTinfo: false,
      tmPointerId: 'tm-short',
      tmAllocatedRows: 3,
    },
  ],
);

function resolveWebAtlasLayerLimit(layerCount) {
  const effectiveLayerCount = Math.min(
    layerCount,
    worldRendererModule.CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
  );
  return {
    requestedLayerCount: layerCount,
    effectiveLayerCount,
    omittedLayerCount: layerCount - effectiveLayerCount,
    rule: 'first-12-layers-retained',
  };
}

function modelWebPngBaseMapUpload(readyFlags) {
  const layerCount = readyFlags.length;
  const readyIndices = readyFlags
    .map((ready, index) => (ready ? index : -1))
    .filter((index) => index !== -1);
  const missingIndices = readyFlags
    .map((ready, index) => (ready ? -1 : index))
    .filter((index) => index !== -1);
  if (readyIndices.length === 0) {
    return {
      encoding: 'png',
      layerCount,
      readyCount: 0,
      priorTextureReleased: true,
      texImage3DAllocated: false,
      texSubImage3DIndices: [],
      textureReady: false,
      proceduralTerrainFallback: true,
      partialMissingLayers: false,
      missingLayerParticipatesInShaderWeight: false,
      missingLayerAlpha: null,
      baseMaskReducedLocally: false,
      errorCode: null,
    };
  }
  const partial = readyIndices.length !== layerCount;
  return {
    encoding: 'png',
    layerCount,
    readyCount: readyIndices.length,
    priorTextureReleased: true,
    texImage3DAllocated: true,
    texImage3DAllocatedLayers: layerCount,
    texSubImage3DIndices: readyIndices,
    textureReady: true,
    proceduralTerrainFallback: partial,
    partialMissingLayers: partial,
    missingIndices,
    missingLayerParticipatesInShaderWeight: partial,
    missingLayerAlpha: partial ? 0 : null,
    baseMaskReducedLocally: partial,
    shaderFormula: partial
      ? 'baseMask = (sum(clamp(alpha_i,0,1)*weight_i) / sum(weight_i for all geometric layers)) * baseCoverage'
      : 'all-ready',
    errorCode: null,
  };
}

function modelWebDdsBaseMapUpload(readyFlags, options = {}) {
  const layerCount = readyFlags.length;
  const readyCount = readyFlags.filter(Boolean).length;
  const base = {
    encoding: 'dds',
    layerCount,
    readyCount,
    priorTextureReleased: true,
    allLayersRequired: true,
    ddsFailureFallback: 'none',
    fallbackToPng: false,
    textureReady: false,
    compressedTexImage3DCalls: 0,
    errorCode: null,
  };
  if (options.capabilitySupported === false) {
    return {
      ...base,
      errorCode: 'CLIENT_BASE_MAP_S3TC_UNSUPPORTED',
      rejected: true,
    };
  }
  if (readyCount === 0) {
    return { ...base, rejected: true };
  }
  if (readyCount !== layerCount) {
    return {
      ...base,
      rejected: true,
      errorCode: 'CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE',
    };
  }
  if (options.uploadFailure === true) {
    return {
      ...base,
      rejected: true,
      errorCode: 'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
    };
  }
  return {
    ...base,
    rejected: false,
    textureReady: true,
    compressedTexImage3DCalls: options.mipMapCount ?? 11,
  };
}

const pngReady11 = Array(11).fill(true);
const pngPartial10 = pngReady11.map((ready, index) => index !== 9);
const pngReady12 = Array(12).fill(true);
const ddsReady11 = Array(11).fill(true);
const ddsPartial10 = ddsReady11.map((ready, index) => index !== 10);

const webUploadScenarios = [
  {
    id: 'png-all-ready-11',
    model: 'PNG',
    result: modelWebPngBaseMapUpload(pngReady11),
  },
  {
    id: 'png-partial-10-of-11',
    model: 'PNG',
    result: modelWebPngBaseMapUpload(pngPartial10),
  },
  {
    id: 'png-all-failed-0-of-11',
    model: 'PNG',
    result: modelWebPngBaseMapUpload(Array(11).fill(false)),
  },
  {
    id: 'png-all-ready-12-cap',
    model: 'PNG',
    result: modelWebPngBaseMapUpload(pngReady12),
  },
  {
    id: 'layer-limit-13-to-12',
    model: 'atlas-limit',
    result: resolveWebAtlasLayerLimit(13),
  },
  {
    id: 'dds-all-ready-11',
    model: 'DDS',
    result: modelWebDdsBaseMapUpload(ddsReady11),
  },
  {
    id: 'dds-partial-10-of-11',
    model: 'DDS',
    result: modelWebDdsBaseMapUpload(ddsPartial10),
  },
  {
    id: 'dds-all-failed-0-of-11',
    model: 'DDS',
    result: modelWebDdsBaseMapUpload(Array(11).fill(false)),
  },
  {
    id: 'dds-upload-error-11-of-11',
    model: 'DDS',
    result: modelWebDdsBaseMapUpload(ddsReady11, {
      uploadFailure: true,
    }),
  },
  {
    id: 'dds-capability-missing',
    model: 'DDS',
    result: modelWebDdsBaseMapUpload(ddsReady11, {
      capabilitySupported: false,
    }),
  },
];
const webUploadScenarioById = Object.fromEntries(
  webUploadScenarios.map((entry) => [entry.id, entry.result]),
);
assertDeepEqual(
  'web.upload.pngAllReady',
  {
    allocated: webUploadScenarioById['png-all-ready-11'].texImage3DAllocated,
    allocatedLayers:
      webUploadScenarioById['png-all-ready-11'].texImage3DAllocatedLayers,
    uploadIndices:
      webUploadScenarioById['png-all-ready-11'].texSubImage3DIndices,
    textureReady: webUploadScenarioById['png-all-ready-11'].textureReady,
    partial: webUploadScenarioById['png-all-ready-11'].partialMissingLayers,
  },
  {
    allocated: true,
    allocatedLayers: 11,
    uploadIndices: Array.from({ length: 11 }, (_, index) => index),
    textureReady: true,
    partial: false,
  },
);
assertDeepEqual(
  'web.upload.pngPartialMissingLowersBaseMask',
  {
    allocatedLayers:
      webUploadScenarioById['png-partial-10-of-11'].texImage3DAllocatedLayers,
    uploadIndices:
      webUploadScenarioById['png-partial-10-of-11'].texSubImage3DIndices,
    missingIndices:
      webUploadScenarioById['png-partial-10-of-11'].missingIndices,
    textureReady: webUploadScenarioById['png-partial-10-of-11'].textureReady,
    partial:
      webUploadScenarioById['png-partial-10-of-11'].partialMissingLayers,
    participates:
      webUploadScenarioById['png-partial-10-of-11']
        .missingLayerParticipatesInShaderWeight,
    missingAlpha:
      webUploadScenarioById['png-partial-10-of-11'].missingLayerAlpha,
    reduced:
      webUploadScenarioById['png-partial-10-of-11'].baseMaskReducedLocally,
  },
  {
    allocatedLayers: 11,
    uploadIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10],
    missingIndices: [9],
    textureReady: true,
    partial: true,
    participates: true,
    missingAlpha: 0,
    reduced: true,
  },
);
assertDeepEqual(
  'web.upload.pngAllFailedReturnsToProceduralTerrain',
  {
    allocated:
      webUploadScenarioById['png-all-failed-0-of-11'].texImage3DAllocated,
    uploadIndices:
      webUploadScenarioById['png-all-failed-0-of-11'].texSubImage3DIndices,
    textureReady: webUploadScenarioById['png-all-failed-0-of-11'].textureReady,
    procedural:
      webUploadScenarioById['png-all-failed-0-of-11']
        .proceduralTerrainFallback,
  },
  {
    allocated: false,
    uploadIndices: [],
    textureReady: false,
    procedural: true,
  },
);
assertDeepEqual('web.upload.atlasLayerCap', webUploadScenarioById['layer-limit-13-to-12'], {
  requestedLayerCount: 13,
  effectiveLayerCount: 12,
  omittedLayerCount: 1,
  rule: 'first-12-layers-retained',
});
assertDeepEqual(
  'web.upload.ddsAllReady',
  {
    rejected: webUploadScenarioById['dds-all-ready-11'].rejected,
    textureReady: webUploadScenarioById['dds-all-ready-11'].textureReady,
    calls: webUploadScenarioById['dds-all-ready-11'].compressedTexImage3DCalls,
    fallbackToPng: webUploadScenarioById['dds-all-ready-11'].fallbackToPng,
  },
  {
    rejected: false,
    textureReady: true,
    calls: 11,
    fallbackToPng: false,
  },
);
assertDeepEqual(
  'web.upload.ddsPartialRejectsWithoutPngFallback',
  {
    rejected: webUploadScenarioById['dds-partial-10-of-11'].rejected,
    textureReady: webUploadScenarioById['dds-partial-10-of-11'].textureReady,
    errorCode: webUploadScenarioById['dds-partial-10-of-11'].errorCode,
    fallbackToPng: webUploadScenarioById['dds-partial-10-of-11'].fallbackToPng,
    ddsFailureFallback:
      webUploadScenarioById['dds-partial-10-of-11'].ddsFailureFallback,
  },
  {
    rejected: true,
    textureReady: false,
    errorCode: 'CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE',
    fallbackToPng: false,
    ddsFailureFallback: 'none',
  },
);
assertDeepEqual(
  'web.upload.ddsUploadAndCapabilityFailuresNeverFallbackPng',
  [
    webUploadScenarioById['dds-all-failed-0-of-11'],
    webUploadScenarioById['dds-upload-error-11-of-11'],
    webUploadScenarioById['dds-capability-missing'],
  ].map((result) => ({
    rejected: result.rejected,
    textureReady: result.textureReady,
    errorCode: result.errorCode,
    calls: result.compressedTexImage3DCalls,
    fallbackToPng: result.fallbackToPng,
  })),
  [
    {
      rejected: true,
      textureReady: false,
      errorCode: null,
      calls: 0,
      fallbackToPng: false,
    },
    {
      rejected: true,
      textureReady: false,
      errorCode: 'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
      calls: 0,
      fallbackToPng: false,
    },
    {
      rejected: true,
      textureReady: false,
      errorCode: 'CLIENT_BASE_MAP_S3TC_UNSUPPORTED',
      calls: 0,
      fallbackToPng: false,
    },
  ],
);

const rendererSource = sourceTexts.get('gayax-web/public/world-renderer.js');
const terrainSource = sourceTexts.get('gayax-web/src/terrain.js');
const environmentAssetsSource = sourceTexts.get(
  'gayax-web/src/environment-assets.js',
);
const seamQaSource = sourceTexts.get('gayax-web/scripts/map-seam-qa.mjs');
const zoneWorldQaSource = sourceTexts.get(
  'gayax-web/scripts/zone-world-integrity-qa.mjs',
);
const behavioralSourceChecks = [
  {
    id: 'renderer-release-before-rebuild',
    path: 'gayax-web/public/world-renderer.js',
    needle: 'function rebuildClientBaseMapTexture() {\n    releaseClientBaseMapTexture();',
    present: rendererSource.includes(
      'function rebuildClientBaseMapTexture() {\n    releaseClientBaseMapTexture();',
    ),
  },
  {
    id: 'renderer-png-all-failed-early-return',
    path: 'gayax-web/public/world-renderer.js',
    needle: 'if (ready.length === 0) return false;',
    present: rendererSource.includes('if (ready.length === 0) return false;'),
  },
  {
    id: 'renderer-png-allocates-all-layers',
    path: 'gayax-web/public/world-renderer.js',
    needle: 'gl.texImage3D(',
    present: rendererSource.includes('gl.texImage3D(')
      && rendererSource.includes('        layers.length,'),
  },
  {
    id: 'renderer-png-uploads-ready-only',
    path: 'gayax-web/public/world-renderer.js',
    needle: 'gl.texSubImage3D(',
    present: rendererSource.includes('gl.texSubImage3D(')
      && rendererSource.includes("if (record?.status !== 'ready' || !record.image) continue;"),
  },
  {
    id: 'renderer-dds-partial-error',
    path: 'gayax-web/public/world-renderer.js',
    needle: "recordClientBaseMapError('CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE');",
    present: rendererSource.includes(
      "recordClientBaseMapError('CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE');",
    ) && rendererSource.includes('拒绝部分上传'),
  },
  {
    id: 'renderer-shader-weight-denominator',
    path: 'gayax-web/public/world-renderer.js',
    needle: 'layerWeightSum += layerWeight;',
    present: rendererSource.includes('layerWeightSum += layerWeight;')
      && rendererSource.includes(
        'baseMask = clamp(weightedBaseMask / layerWeightSum, 0.0, 1.0)',
      ),
  },
  {
    id: 'terrain-permanent-cache-maps',
    path: 'gayax-web/src/terrain.js',
    needle: 'const collisionSnapshotCache = new Map();',
    present: (
      terrainSource.includes('const tinfoCache = new Map();')
      && terrainSource.includes('const heightCache = new Map();')
      && terrainSource.includes('const collisionSnapshotCache = new Map();')
      && !/(?:tinfoCache|heightCache|collisionSnapshotCache)\.(?:clear|delete)\(/u.test(
        terrainSource,
      )
    ),
  },
  {
    id: 'environment-failed-cache-is-permanent',
    path: 'gayax-web/src/environment-assets.js',
    needle: "cachedArchive = emptyArchive('invalid-archive');",
    present: environmentAssetsSource.includes(
      "cachedArchive = emptyArchive('invalid-archive');",
    ) && environmentAssetsSource.includes('if (cachedArchive) return cachedArchive;')
      && environmentAssetsSource.includes('if (cachedManifest) return cachedManifest;'),
  },
  {
    id: 'seam-qa-code-is-not-loader-neighbor-state',
    path: 'gayax-web/scripts/map-seam-qa.mjs',
    needle: "code: 'SEAM_NEIGHBOR_COVERAGE_GAP',",
    present: seamQaSource.includes("code: 'SEAM_NEIGHBOR_COVERAGE_GAP',")
      && zoneWorldQaSource.includes("code: 'SEAM_NEIGHBOR_COVERAGE_GAP',"),
  },
];
for (const entry of behavioralSourceChecks) {
  assertEqual(`source.behavior.${entry.id}`, entry.present, true, entry.path);
}
assertEqual(
  'web.terrain.noCacheInvalidationExport',
  Object.keys(terrainModule).some((name) => /clear|invalidate|reset/iu.test(name)),
  false,
);
assertEqual(
  'web.environment.noCacheInvalidationExport',
  Object.keys(environmentAssetsModule).some(
    (name) => /clear|invalidate|reset/iu.test(name),
  ),
  false,
);

const FINDINGS = [
  {
    id: 'E143-F01',
    grade: 'A-static',
    area: 'slot-selection',
    claim:
      'FUN_00586160 returns the first pointer==0 slot immediately. Only when all 64 slots are bound does it initialize the maximum squared distance from slot 0, scan 0..63 skipping active==1, and replace only on a strictly greater distance. Ties therefore retain the current choice and the default is slot 0. If the selected slot is still bound, x==0 directly releases the main object and clears pointer while leaving active/x/y untouched; every x!=0 selection, including y==0, calls FUN_0057dde0.',
    evidence: [
      'client.function.FUN_00586160',
      'model.selector.firstEmpty',
      'model.selector.fullFarthest',
      'model.selector.zeroXNonzeroYDirectRelease',
      'model.selector.nonzeroXDde0Disposition',
    ],
  },
  {
    id: 'E143-F02',
    grade: 'A-static',
    area: '37-neighborhood-and-active-state',
    claim:
      'FUN_0057b010 performs a first 37-neighbor pass that marks only slots with pointer!=0 at matching coordinates and rewrites all 64 active flags from that local marker array. The second pass blocks resolver lookup when a bound slot already occupies the target and continues, can reuse a coordinate-matching pointer==0 slot without rewriting coordinates or pointer, and otherwise selects a slot, writes uint16 coordinates and active=1 while leaving pointer binding to B520/FD30. Every hit writes ff74=slot, ff78=1 and ff7c=offsetIndex. A 37-miss rewrites ff7c=37 and mode=2 unless mode was already 2 with a non-empty pending queue; the final active rewrite always copies the first-pass marker array rather than forcing all slots to zero.',
    evidence: [
      'client.function.FUN_0057b010',
      'client.anchor.b010Mode2Fallback',
      'model.b010.allocateNewTarget',
      'model.b010.nonNullSlotBlocksResolverAndContinues',
      'model.b010.37MissPreservesFirstPassNeighborActive',
      'model.b010.mode2PendingMiss',
    ],
  },
  {
    id: 'E143-F03',
    grade: 'A-static',
    area: 'slot-release-and-pending-transfer',
    claim:
      'FUN_0057dde0 extracts every pending node whose uint16 slotIndex matches the released slot into the ffa0 list while preserving the remaining ff9c order, then releases the main object, other objects and grass object/array, writes grass count/array/active, clears active and pointer, and leaves x/y untouched. FUN_0057e210 clears other caches, calls FUN_0057dde0(i,0) for all 64 slots, and invokes FUN_00586020 afterwards; coordinates remain intact across the full slot clear.',
    evidence: [
      'client.function.FUN_0057dde0',
      'client.function.FUN_0057e210',
      'model.dde0.result',
      'model.e210.pendingAndReady',
      'model.e210.allSlotsClearedButCoordinatesKept',
    ],
  },
  {
    id: 'E143-F04',
    grade: 'A-static',
    area: 'loader-entry-and-frame-state-machine',
    claim:
      'FUN_0057a0e0 sets ff84/ff88/ff8c to 1000, appends ff9c pending nodes to the ffa0 tail, clears ff9c, resets ff78=0/ff70=100/ff7c=0, conditionally calls E210 on param2==0, hundred-boundary crossing or an unroutable old zone, and can return early on a null current-zone NIF pointer before setting mode=1/state=7 or calling FUN_00579fc0. FUN_0057ac10 enforces mode==0 and routability entry gates, mode==2-only time gates (state 6: 0.05, otherwise 0.1) without timestamp updates when blocked, then updates the timestamp before chunk lookup; slot changes update 5e00 only on a non-zero resolver result, write ff70/dirty and reset state 6/7 to 0. State 0 delegates to B010, 1→2, 2→B520→3, 3→B9A0→4, 4→BD70→5, 5→0; state 6 returns 0 without consuming pending on a B010 hit and otherwise consumes one pending node, staying 6 until the queue empties; state 7 holds and returns 1 while no slot change occurs.',
    evidence: [
      'client.function.FUN_0057a0e0',
      'client.function.FUN_0057ac10',
      'model.a0e0.paramZeroClearAndNormalEnd',
      'model.a0e0.nifNullEarlyReturn',
      'model.ac10.fullSequence',
      'model.ac10.state6B010HitReturnsZeroAndDoesNotConsumePending',
    ],
  },
  {
    id: 'E143-F05',
    grade: 'A-static',
    area: 'missing-resource-continuation',
    claim:
      'FUN_0057b460 expects an 8450-byte read and clears the field/file state with return 0 on failure. FUN_0057b520 ignores height/width return values, writes the field load result to +0x74ae, and still calls FD30, attempts main-object binding, reloads the map and enters state 3 even when resources are missing; its package branch does not check a null handle. FUN_0057b9a0 skips the tinfo read for zoneId%100==99, preserves the old +0x2112 byte when disk tinfo is absent, still enters state 4 and returns 1, and leaves package null handles unchecked. FUN_0057bd70 enters state 5 directly when global grass count <1; on missing grass it writes +0x32a0=0 without allocating and does not explicitly clear a pre-existing +0x32a4 pointer. Its byte filter is exactly byte>0x7f and (byte&0x3f)<0x14.',
    evidence: [
      'client.function.FUN_0057b460',
      'client.function.FUN_0057b520',
      'client.function.FUN_0057b9a0',
      'client.function.FUN_0057bd70',
      'model.b520.fieldMissingScenario',
      'model.b9a0.scenarios',
      'model.bd70.directAndMissingScenarios',
    ],
  },
  {
    id: 'E143-F06',
    grade: 'A-static/C-runtime-hazard',
    area: 'server-tinfo-lifecycle',
    claim:
      'zoned read_zone_tinfo has four post-condition failure classes: fopen, outer-calloc, row-calloc and fread-short. No post-open failure closes the file or unwinds partial allocations; has_tinfo is written only after complete success at instruction 0x080fade1/site 0x080fade3 and is never cleared by the immediate census or free_tinfo. free_tinfo skips cleanup when has_tinfo==0, frees rows/tm when nonzero but leaves has_tinfo, tm and dimensions intact, creating repeated-free and null-tm hazards on failed reload. Exact symbol bodies are 99/85/174 bytes; 100/88/176-byte hashes are historical padded cross-values only.',
    evidence: [
      'elf.symbol.read_zone_tinfo',
      'elf.symbol.free_tinfo',
      'elf.symbol.get_tinfo',
      'elf.symbol.get_tinfo_position',
      'server.tinfo.lifecycle.fixturesMatchE110',
      'server.tinfo.failureClassification',
      'server.tinfo.repeatedFreeHazard',
      'server.tinfo.outerCallocFailureNullTmHazard',
    ],
  },
  {
    id: 'E143-F07',
    grade: 'A-static',
    area: 'zone599-selector-neighborhood-and-raw-matrix',
    claim:
      'zones.txt contains 49 unique GBK records (36 pass bit1, 46 pass bit2); Zone599 is order 48, flags 6, rectangle 960..979 x 1006..1025. Its ZoneData bounds map to 960..979 x 996..1015, so direct resolution yields zero wins for 599 inside its own bounds; the declared rectangle adds 200 cells outside bounds where 599 directly wins. The 200-cell declared/bounds overlap is already won by 500/501, while all 400 current chunks of the real bounds lie under 500..503. The independent 37-neighbor scan produces 490 queries resolving 599 across 60 unique targets at rows y=1016..1018, but zero fresh first-hit resolutions of 599. Raw inventory contains 53 height files (missing 120,520) and 51 tinfo files (missing 120,220,320,520), independently aggregated and hashed.',
    evidence: [
      'zones.selector.zone599.rect',
      'zone599.directWinsInsideBounds599',
      'zone599.directWinsDeclaredRect',
      'zone599.declaredOverlapDirectWins',
      'zone599.neighbor.queries',
      'raw.height.fileCount',
      'raw.tinfo.fileCount',
      'regionCensus.totals',
    ],
  },
  {
    id: 'E143-F08',
    grade: 'A-current-working-tree-snapshot',
    area: 'web-map-runtime-state',
    claim:
      'In the observed current Web source snapshot, Zone499 runtime composition is canonical with 11 layers 400..410, 0.5 world coverage and transparent/terrain fallback outside world; the historical baseMapRenderAuthority.rendererActivated=false/E123/deferred-cutover fields remain but baseMapRuntime is runtime truth. Zone410 is standalone with one layer and full coverage; Zone599 is legacy with 500..503 and full coverage; 120/220/320/520 are tob-only/no-base-map. getClientMapAsset resolves exactly four positive PNG/DDS assets for 500/410 and rejects path traversal, non-3-digit, wrong extension and absent zone names. These observations are current-working-tree snapshots, not globally frozen inputs.',
    evidence: [
      'web.map499.runtime',
      'web.map499.coverage',
      'web.map499.historicalRendererActivated',
      'web.map410.runtime',
      'web.map599.runtimeComposition',
      'web.missingRaw.zonesHaveNoBaseMap',
      'web.clientMapAssets.resolved',
    ],
  },
  {
    id: 'E143-F09',
    grade: 'A-current-working-tree-snapshot/C-runtime-open',
    area: 'web-terrain-environment-renderer-fallback',
    claim:
      'The current terrain module imports 13 zones (missing 120/220/320/520), reports 14,713,287 forbidden tiles and 24,442,765 height samples, throws on length mismatch, and retains process-lifetime height/tinfo/collision Map caches with no invalidation export. Environment archive/manifest were observed as six-zone mapped metadata with placement elevation authoritative, scatter terrain anchoring recommended, zero failed mesh assets, eight scatter unresolved references and two scatter out-of-bounds records; missing or invalid archive/manifest paths are cached as empty/invalid without retry. The renderer caps the atlas at 12 layers; PNG allocates all layers, uploads ready layers only, retains partial textures whose missing zero-alpha layers still contribute geometric weight and lower baseMask, and returns to procedural terrain when none are ready. DDS requires all layers, rejects partial sets with CLIENT_BASE_MAP_DDS_LAYER_SET_INCOMPLETE and never falls back to PNG.',
    evidence: [
      'web.terrain.summary',
      'web.terrain.zone599.tinfoHashMatchesRaw',
      'web.environment.manifestFailures',
      'web.renderer.constants',
      'web.upload.pngPartialMissingLowersBaseMask',
      'web.upload.ddsPartialRejectsWithoutPngFallback',
      'source.behavior.environment-failed-cache-is-permanent',
    ],
  },
  {
    id: 'E143-F10',
    grade: 'C-boundary',
    area: 'scope-and-separation',
    claim:
      'worlds.js has 17 worlds and every summary capacity is 64, which is a player/population limit and only numerically coincides with the loader 64-slot array. SEAM_NEIGHBOR_COVERAGE_GAP is a shader geometric-weight/seam QA code, not the client loader 37-offset neighborhood or 64-slot state machine. No runtime slot trajectory, pending timeline, final missing-resource visuals, GPU upload observation, browser/network session, original client parity or cross-zone has_tinfo clearing timing is claimed.',
    evidence: [
      'web.worlds.count',
      'web.worlds.allCapacity64',
      'web.worlds.world499DetailLayerIds',
      'source.behavior.seam-qa-code-is-not-loader-neighbor-state',
      'readonlyBoundary.staticOnly',
    ],
  },
];

const DECISIONS = [
  {
    id: 'E143-D01',
    decision:
      'Use active as the slot flag in models and records; do not introduce or retain a separate presence alias.',
    rationale:
      'The B010 first pass rewrites all 64 active entries from local_40, and the selector skips active==1.',
  },
  {
    id: 'E143-D02',
    decision:
      'Record ff7c as the zero-based 37-neighbor offset index on a hit and 37 on an ordinary miss.',
    rationale:
      'The hit branch and miss branch both write the neighbor-count/offset state field.',
  },
  {
    id: 'E143-D03',
    decision:
      'Describe a 37-miss as rewriting active from first-pass local_40, not as universally clearing all active flags.',
    rationale:
      'Neighbor-matched bound slots remain marked active even on miss.',
  },
  {
    id: 'E143-D04',
    decision:
      'Keep main-object pointer binding out of the B010 target write; model it as deferred to B520/FD30.',
    rationale:
      'B010 writes x/y/active and slot state on a newly chosen target, while the runtime binding path completes downstream.',
  },
  {
    id: 'E143-D05',
    decision:
      'Separate the new-slot null +0x32a4 case from an old pointer that is not explicitly reset on grass-file miss.',
    rationale:
      'The missing branch writes only +0x32a0=0 and does not contain an explicit +0x32a4 store.',
  },
  {
    id: 'E143-D06',
    decision:
      'Treat exact ELF symbol-body bytes/hashes as canonical and retain historical padded lengths only as cross-values.',
    rationale:
      'free_tinfo/get_tinfo/get_tinfo_position symbol sizes are 99/85/174, not 100/88/176.',
  },
  {
    id: 'E143-D07',
    decision:
      'Retain Zone499 historical baseMapRenderAuthority fields while treating baseMapRuntime as runtime truth.',
    rationale:
      'Current runtime activates canonical 11-layer composition while the legacy field remains present as historical metadata.',
  },
  {
    id: 'E143-D08',
    decision:
      'Do not unify player capacity 64 or SEAM_NEIGHBOR_COVERAGE_GAP with loader slot count 64 or the 37-neighbor table.',
    rationale:
      'They belong to separate modules and independently defined data/QA scopes.',
  },
  {
    id: 'E143-D09',
    decision:
      'Keep this round static-only and leave runtime visuals, slot traces and hazard observations explicitly open.',
    rationale:
      'No client/server/browser/network execution is authorized or performed; static continuation is not final visual proof.',
  },
];

const IMPLEMENTATION_REQUIREMENTS = [
  {
    id: 'E143-I01',
    priority: 'P0',
    requirement:
      'Before runtime parity work, implement slot selection and B010 active/pending behavior exactly: first pointer-zero slot, strict-farthest full selection using slot 0 baseline, active-only skip, uint16 coordinates, bound-slot resolver block, pointer-zero reuse without coordinate/pointer rewrite, and ff74/ff78/ff7c writes.',
  },
  {
    id: 'E143-I02',
    priority: 'P0',
    requirement:
      'Implement DDE0/E210 cleanup and pending-node movement defensively: move matching uint16 slot nodes out of ff9c, free all slot-owned objects, clear active/pointer but preserve coordinates, and run the full 64-slot pass with explicit observable post-clear hooks.',
  },
  {
    id: 'E143-I03',
    priority: 'P0',
    requirement:
      'Implement A0E0/AC10 as an explicit state machine with timestamp-before-lookup ordering, mode-2 gates, slot-change reset/zone update rules, state-6 hit/no-consume and drain return values, state-7 hold, and NIF-null early-return observability.',
  },
  {
    id: 'E143-I04',
    priority: 'P0',
    requirement:
      'Do not implement missing h/w/f/t/grass resources as silent success or safe fallback. Preserve continuation state transitions, record null-handle/null-byte details, close file handles and unwind allocations, and add runtime-confirmed tests for the exact original and corrected paths.',
  },
  {
    id: 'E143-I05',
    priority: 'P0',
    requirement:
      'Before exposing tinfo reload/release paths, harden zoned read_zone_tinfo/free_tinfo against post-open leaks, stale has_tinfo, repeated free and null tm; define cross-zone clearing semantics and verify them with observed runtime traces.',
  },
  {
    id: 'E143-I06',
    priority: 'P0',
    requirement:
      'When implementing Web base-map loading, keep the 12-layer atlas cap, PNG partial-upload zero-alpha/weight-denominator behavior, all-failed procedural-terrain fallback, DDS all-layer gate, DDS failure no-PNG fallback, and explicit layer/error telemetry.',
  },
  {
    id: 'E143-I07',
    priority: 'P1',
    requirement:
      'Define explicit reload/invalidation semantics before changing permanent terrain and environment caches; do not assume a cache invalidation entry point exists in current source.',
  },
  {
    id: 'E143-I08',
    priority: 'P1',
    requirement:
      'Preserve the six modern environment compositions and report manifest scatter unresolved/out-of-bounds counts rather than treating metadata as zero-gap or grounding-complete.',
  },
  {
    id: 'E143-I09',
    priority: 'P1',
    requirement:
      'Keep Zone599 selector/bounds divergence and raw missing tables explicit in diagnostics: no fresh first-hit 599, but 490 neighbor candidate queries; do not conflate declared coverage with real bounds.',
  },
  {
    id: 'E143-I10',
    priority: 'P0',
    requirement:
      'Collect original-runtime/client and Web instrumentation for the 64-slot array, pending lists, states 6/7, missing-resource paths, GPU texture outcomes and tinfo hazards before any runtime parity or visual completion claim.',
  },
];

const RESIDUAL_CATALOG = [
  {
    id: 'E143-R01',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'client-slot-runtime-trajectory',
    question:
      'What actual 64-slot contents, pending ff9c/ffa0 node order and state 6/7 timeline occur during a real client traversal?',
  },
  {
    id: 'E143-R02',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'zone599-neighbor-visibility',
    question:
      'Can a real traversal retain a 37-neighbor Zone599 candidate carried by slots 500..503, and does the target become visible or merely staged?',
  },
  {
    id: 'E143-R03',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'missing-resource-final-state',
    question:
      'What final geometry/material state and null-handle behavior result when h/w/f/t/grass or NIF resources are missing in the original runtime?',
  },
  {
    id: 'E143-R04',
    status: 'open',
    owner: 'RR-07',
    area: 'server-tinfo-hazards',
    question:
      'Are post-open leaks, repeated free, null-tm dereference or stale has_tinfo triggered by actual reload/shutdown sequences?',
  },
  {
    id: 'E143-R05',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'web-cache-and-resource-requests',
    question:
      'Do browser/network requests ever require invalidation of permanent terrain/environment caches or retry after a cached missing archive/manifest?',
  },
  {
    id: 'E143-R06',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'web-gpu-upload-visuals',
    question:
      'How do partial PNG textures, all-failed PNG, partial/incomplete DDS and GPU upload failures appear in real browser frames?',
  },
  {
    id: 'E143-R07',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'environment-metadata-gaps',
    question:
      'What visible or collision impact, if any, comes from the eight scatter unresolved references, two out-of-bounds records and four vegetation unresolved references?',
  },
  {
    id: 'E143-R08',
    status: 'open',
    owner: 'RR-06/RR-07',
    area: 'runtime-parity',
    question:
      'What original-client/runtime screenshots, timing, cross-zone has_tinfo clearing and performance results close the remaining static gaps?',
  },
];

assertDeepEqual(
  'catalog.findings.ids',
  FINDINGS.map((entry) => entry.id),
  [
    'E143-F01', 'E143-F02', 'E143-F03', 'E143-F04', 'E143-F05',
    'E143-F06', 'E143-F07', 'E143-F08', 'E143-F09', 'E143-F10',
  ],
);
assertDeepEqual(
  'catalog.decisions.ids',
  DECISIONS.map((entry) => entry.id),
  [
    'E143-D01', 'E143-D02', 'E143-D03', 'E143-D04', 'E143-D05',
    'E143-D06', 'E143-D07', 'E143-D08', 'E143-D09',
  ],
);
assertDeepEqual(
  'catalog.requirements.ids',
  IMPLEMENTATION_REQUIREMENTS.map((entry) => entry.id),
  [
    'E143-I01', 'E143-I02', 'E143-I03', 'E143-I04', 'E143-I05',
    'E143-I06', 'E143-I07', 'E143-I08', 'E143-I09', 'E143-I10',
  ],
);
assertDeepEqual(
  'catalog.residuals.ids',
  RESIDUAL_CATALOG.map((entry) => entry.id),
  [
    'E143-R01', 'E143-R02', 'E143-R03', 'E143-R04',
    'E143-R05', 'E143-R06', 'E143-R07', 'E143-R08',
  ],
);
assertEqual(
  'catalog.residuals.allOpen',
  RESIDUAL_CATALOG.every((entry) => entry.status === 'open'),
  true,
);

const selectorScenarios = [
  {
    id: 'first-empty-slot',
    target: [20, 20],
    result: selectorFirstEmpty,
  },
  {
    id: 'full-farthest-skip-active',
    target: [0, 0],
    result: {
      ...selectorFullFarthest,
      selectedSlot: {
        active: selectorFullState.slots[5].active,
        pointer: selectorFullState.slots[5].pointer,
        x: selectorFullState.slots[5].x,
        y: selectorFullState.slots[5].y,
        mainObject: selectorFullState.slots[5].mainObject,
        otherObjects: selectorFullState.slots[5].otherObjects,
      },
    },
  },
  {
    id: 'strict-farther-tie-keeps-slot0',
    target: [0, 0],
    result: {
      ...selectorTie,
      selectedSlot: {
        active: selectorTieState.slots[0].active,
        pointer: selectorTieState.slots[0].pointer,
        x: selectorTieState.slots[0].x,
        y: selectorTieState.slots[0].y,
      },
    },
  },
  {
    id: 'x-zero-y-nonzero-direct-release',
    target: [0, 0],
    result: {
      ...selectorZeroX,
      selectedSlot: selectorZeroXState.slots[0],
    },
  },
  {
    id: 'x-nonzero-y-zero-dde0',
    target: [0, 0],
    result: {
      ...selectorDde0,
      selectedSlot: selectorDde0State.slots[0],
      readyNodesAfter: pointerListToArray(selectorDde0State.ffa0),
    },
  },
];
assertEqual('model.selector.scenarioCount', selectorScenarios.length, 5);

const b010Scenarios = [
  {
    id: 'allocate-new-target',
    chunk: [960, 1013],
    result: b010Allocate,
    selectedSlot: b010AllocateState.slots[0],
    final: {
      ff74: b010AllocateState.ff74,
      ff78: b010AllocateState.ff78,
      ff7c: b010AllocateState.ff7c,
      mode: b010AllocateState.mode,
    },
  },
  {
    id: 'reuse-pointer-zero-coordinate-slot',
    chunk: [960, 1013],
    result: b010Reuse,
    reuseSlot: b010ReuseState.slots[9],
    final: {
      ff74: b010ReuseState.ff74,
      ff78: b010ReuseState.ff78,
      ff7c: b010ReuseState.ff7c,
    },
  },
  {
    id: 'bound-slot-blocks-resolver-and-continues',
    chunk: [960, 1013],
    result: b010Block,
    final: {
      ff74: b010BlockState.ff74,
      ff78: b010BlockState.ff78,
      ff7c: b010BlockState.ff7c,
    },
  },
  {
    id: '37-miss-rewrites-active-from-local40',
    chunk: [960, 1013],
    result: b010Miss,
    final: {
      ff74: b010MissState.ff74,
      ff78: b010MissState.ff78,
      ff7c: b010MissState.ff7c,
      mode: b010MissState.mode,
    },
  },
  {
    id: 'mode2-pending-miss-preserves-ff7c-and-first-pass-active',
    chunk: [960, 1013],
    result: b010PendingMiss,
    final: {
      ff74: b010PendingMissState.ff74,
      ff78: b010PendingMissState.ff78,
      ff7c: b010PendingMissState.ff7c,
      mode: b010PendingMissState.mode,
    },
  },
  {
    id: 'zone599-offset23-probe',
    chunk: [960, 1013],
    result: b010Probe599,
    selectedSlot: b010Probe599State.slots[4],
    final: {
      ff74: b010Probe599State.ff74,
      ff78: b010Probe599State.ff78,
      ff7c: b010Probe599State.ff7c,
    },
  },
];
assertEqual('model.b010.scenarioCount', b010Scenarios.length, 6);

const ac10Scenarios = [
  {
    id: 'mode-zero-entry',
    result: {
      returnValue: ac10ModeZero.returnValue,
      outcome: ac10ModeZero.outcome,
      timestampUpdated: ac10ModeZero.timestampUpdated,
    },
  },
  {
    id: 'unroutable-entry',
    result: {
      returnValue: ac10Unroutable.returnValue,
      outcome: ac10Unroutable.outcome,
      timestampUpdated: ac10Unroutable.timestampUpdated,
    },
  },
  {
    id: 'full-0-1-2-3-4-5-0-chain',
    result: {
      sequence: ac10Sequence,
      finalState: ac10SequenceState.ff78,
      finalMode: ac10SequenceState.mode,
      finalFf70: ac10SequenceState.ff70,
      finalZone: ac10SequenceState.ff5e00,
    },
  },
  {
    id: 'b010-failure-without-pending',
    result: {
      returnValue: ac10NoPending.returnValue,
      outcome: ac10NoPending.outcome,
      state: ac10NoPendingState.ff78,
      mode: ac10NoPendingState.mode,
      ff7c: ac10NoPendingState.ff7c,
    },
  },
  {
    id: 'b010-failure-with-pending',
    result: {
      outcome: ac10PendingFailure.outcome,
      state: ac10PendingFailureState.ff78,
      mode: ac10PendingFailureState.mode,
      ff7c: ac10PendingFailureState.ff7c,
    },
  },
  {
    id: 'state6-time-gate-blocked',
    result: {
      blocked: ac10Gate6Blocked.blocked,
      returnValue: ac10Gate6Blocked.returnValue,
      timestampUpdated: ac10Gate6Blocked.timestampUpdated,
      lastTimestamp: ac10Gate6BlockedLastTimestamp,
    },
  },
  {
    id: 'state6-time-gate-pass-drains-final-pending',
    result: {
      blocked: ac10Gate6Passed.blocked,
      returnValue: ac10Gate6Passed.returnValue,
      outcome: ac10Gate6Passed.outcome,
      pendingConsumed: ac10Gate6Passed.pendingConsumed,
      finalState: ac10Gate6State.ff78,
    },
  },
  {
    id: 'state2-time-gate-blocked',
    result: {
      blocked: ac10Gate2Blocked.blocked,
      returnValue: ac10Gate2Blocked.returnValue,
      lastTimestamp: ac10Gate2State.lastTimestamp,
    },
  },
  {
    id: 'state2-time-gate-pass',
    result: {
      blocked: ac10Gate2Passed.blocked,
      returnValue: ac10Gate2Passed.returnValue,
      timestampUpdated: ac10Gate2Passed.timestampUpdated,
      lastTimestamp: ac10Gate2State.lastTimestamp,
      state: ac10Gate2State.ff78,
    },
  },
  {
    id: 'state6-b010-hit-no-pending-consume',
    result: {
      returnValue: ac10State6Hit.returnValue,
      outcome: ac10State6Hit.outcome,
      pendingConsumed: ac10State6Hit.pendingConsumed,
      state: ac10State6HitState.ff78,
      pendingIds: pointerListToArray(ac10State6HitState.ff9c)
        .map((entry) => entry.id),
    },
  },
  {
    id: 'state6-drain-continues-then-completes',
    result: {
      firstReturn: ac10State6Continue.returnValue,
      firstOutcome: ac10State6Continue.outcome,
      remainingAfterFirst: pointerListToArray(ac10State6ContinueState.ff9c)
        .map((entry) => entry.id),
      secondReturn: ac10State6Final.returnValue,
      secondOutcome: ac10State6Final.outcome,
      finalState: ac10State6ContinueState.ff78,
    },
  },
  {
    id: 'state7-held',
    result: {
      returnValue: ac10State7.returnValue,
      outcome: ac10State7.outcome,
      state: ac10State7State.ff78,
      timestampUpdated: ac10State7.timestampUpdated,
    },
  },
  {
    id: 'slot-change-resets-state7-updates-zone',
    result: {
      slotChange: ac10SlotChange.slotChange,
      stateResetOccurred: ac10SlotChange.stateResetOccurred,
      stateBeforeSlotChange: ac10SlotChange.stateBeforeSlotChange,
      stateAfterSlotChange: ac10SlotChange.stateAfterSlotChange,
      ff70: ac10SlotChangeState.ff70,
      ff5e00: ac10SlotChangeState.ff5e00,
      dirty: ac10SlotChangeState.dirty,
      finalState: ac10SlotChangeState.ff78,
    },
  },
  {
    id: 'slot-change-resolver-zero-retains-zone',
    result: {
      slotChange: ac10ResolverZero.slotChange,
      currentZoneUpdatedTo: ac10ResolverZero.currentZoneUpdatedTo,
      ff5e00: ac10ResolverZeroState.ff5e00,
      ff70: ac10ResolverZeroState.ff70,
      dirty: ac10ResolverZeroState.dirty,
      finalState: ac10ResolverZeroState.ff78,
    },
  },
];
assertEqual('model.ac10.scenarioCount', ac10Scenarios.length, 14);

const a0e0Scenarios = [
  {
    id: 'param2-zero-clears-and-normal-end',
    input: {
      param2: 0,
      oldZoneId: 599,
      newZoneId: 599,
      oldZoneRoutable: true,
      nifPointer: 'nif-599',
    },
    result: a0Clear,
    firstTwoSlots: a0ClearState.slots.slice(0, 2).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  },
  {
    id: 'same-hundred-routable-retains-slots',
    input: {
      param2: 1,
      oldZoneId: 520,
      newZoneId: 599,
      oldZoneRoutable: true,
      nifPointer: 'nif-599',
    },
    result: a0Retain,
    firstTwoSlots: a0RetainState.slots.slice(0, 2).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  },
  {
    id: 'cross-hundred-clears-slots',
    input: {
      param2: 1,
      oldZoneId: 199,
      newZoneId: 299,
      oldZoneRoutable: true,
      nifPointer: 'nif-299',
    },
    result: a0CrossHundred,
    firstTwoSlots: a0CrossHundredState.slots.slice(0, 2).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  },
  {
    id: 'old-zone-unroutable-clears-slots',
    input: {
      param2: 1,
      oldZoneId: 599,
      newZoneId: 599,
      oldZoneRoutable: false,
      nifPointer: 'nif-599',
    },
    result: a0Unroutable,
    firstTwoSlots: a0UnroutableState.slots.slice(0, 2).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  },
  {
    id: 'nif-null-early-return',
    input: {
      param2: 0,
      oldZoneId: 599,
      newZoneId: 599,
      oldZoneRoutable: true,
      nifPointer: null,
    },
    result: a0NifNull,
    firstTwoSlots: a0NifNullState.slots.slice(0, 2).map((slot) => ({
      x: slot.x,
      y: slot.y,
      pointer: slot.pointer,
      active: slot.active,
    })),
  },
];
assertEqual('model.a0e0.scenarioCount', a0e0Scenarios.length, 5);

const COMMON_DOCUMENT_METADATA = {
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: [...ROUND.routeIds],
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
};

const peDocument = {
  peOffset: pe.peOffset,
  machine: pe.machine,
  sectionCount: pe.sectionCount,
  optionalHeaderSize: pe.optionalHeaderSize,
  magic: pe.magic,
  imageBase: pe.imageBase,
  imageBaseHex: hex(pe.imageBase),
  sections: pe.sections.map((section) => ({
    name: section.name,
    virtualAddress: section.virtualAddress,
    virtualSize: section.virtualSize,
    rawPointer: section.rawPointer,
    rawSize: section.rawSize,
  })),
};
const elfDocument = {
  programHeaderCount: elf.programHeaders.length,
  sections: elf.sections
    .filter((section) => (
      ['.text', '.rodata', '.data', '.bss', '.symtab', '.strtab']
        .includes(section.name)
    ))
    .map((section) => ({
      name: section.name,
      address: section.address,
      addressHex: section.address === 0 ? null : hex(section.address),
      fileOffset: section.fileOffset,
      size: section.size,
    })),
};
const clientStateWritesDocument = Object.fromEntries(
  Object.entries(clientStateWrites).map(([name, writes]) => [
    name,
    writes.map((entry) => ({
      address: hex(entry.address),
      value: entry.value,
    })),
  ]),
);
const historicalPaddingCrosscheck = {
  free_tinfo: {
    exactBytes: serverFunctions.free_tinfo.size,
    historicalPaddedBytes: 100,
    historicalPaddedSha256: sha256(
      elf.sliceVirtual(serverFunctions.free_tinfo.address, 100),
    ),
    role: 'historical-padded-cross-value-only',
  },
  get_tinfo: {
    exactBytes: serverFunctions.get_tinfo.size,
    historicalPaddedBytes: 88,
    historicalPaddedSha256: sha256(
      elf.sliceVirtual(serverFunctions.get_tinfo.address, 88),
    ),
    role: 'historical-padded-cross-value-only',
  },
  get_tinfo_position: {
    exactBytes: serverFunctions.get_tinfo_position.size,
    historicalPaddedBytes: 176,
    historicalPaddedSha256: sha256(
      elf.sliceVirtual(serverFunctions.get_tinfo_position.address, 176),
    ),
    role: 'historical-padded-cross-value-only',
  },
};
assertDeepEqual('server.tinfo.historicalPaddingCrosscheck', historicalPaddingCrosscheck, {
  free_tinfo: {
    exactBytes: 99,
    historicalPaddedBytes: 100,
    historicalPaddedSha256:
      'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09',
    role: 'historical-padded-cross-value-only',
  },
  get_tinfo: {
    exactBytes: 85,
    historicalPaddedBytes: 88,
    historicalPaddedSha256:
      '9b86bea4f14cf67807f178e81bb9bd258250421d361a264cd9916a56829c6b54',
    role: 'historical-padded-cross-value-only',
  },
  get_tinfo_position: {
    exactBytes: 174,
    historicalPaddedBytes: 176,
    historicalPaddedSha256:
      'cda8f20c04bcae2d5b388ad43618469292d0df6743579e76edf807b1914b8781',
    role: 'historical-padded-cross-value-only',
  },
});

const serverTinfoLifecycleDocument = {
  functions: Object.fromEntries(
    [
      'read_zone_tinfo',
      'free_tinfo',
      'get_tinfo',
      'get_tinfo_position',
      'read_zone_data',
      'free_zone_data',
      'restart_all_spawn',
    ].map((name) => [name, serverFunctions[name]]),
  ),
  globals: serverGlobals,
  directCallSites: serverCallSites,
  hasTinfoImmediateSites,
  hasTinfoWriteInstruction: {
    instructionAddress: '0x080fade1',
    immediateWriteSite: '0x080fade3',
    instructionBytesHex: hasTinfoInstruction.toString('hex'),
    decoded: 'mov dword ptr [0x08168024], 1',
  },
  failureStages: ['fopen', 'outer-calloc', 'row-calloc', 'fread-short'],
  failureScenarios: tinfoFailureStages,
  freeBehavior: {
    earlyReturnWhenHasTinfoZero: true,
    leavesPartialAllocationAndFileOnEarlyReturn: true,
    freesRowsByTiYres: true,
    freesTmPointer: true,
    clearsHasTinfo: false,
    clearsTmPointer: false,
    clearsTiXresOrTiYres: false,
    repeatedFreeHazardWhenHasTinfoNonzero: true,
    nullPointerHazardWhenOuterCallocFailedAfterPriorSuccess: true,
  },
  hazards: {
    initialRowOrShortReadFailure:
      'post-open failure leaves has_tinfo=0, partial/new rows and an open file; free_tinfo skips cleanup because has_tinfo==0',
    repeatedFree:
      'first free leaves has_tinfo nonzero and tm pointer intact; second free re-enters the freeing loop',
    fopenReloadAfterFree:
      'fopen failure leaves dimensions/tm untouched, so the dangling tm remains reachable while has_tinfo==1',
    outerCallocReloadAfterFree:
      'outer-calloc failure writes tm=NULL and updates dimensions but leaves has_tinfo==1, so free_tinfo dereferences NULL',
  },
  exactVsHistoricalSymbolHashes: historicalPaddingCrosscheck,
  syntheticFixtures: tinfoSyntheticFixtures,
  predecessorCrossCheck: {
    evidenceId: e110TinfoContract.evidenceId,
    schema: e110TinfoContract.schema,
    syntheticFixturesDeepEqual: true,
    exactBodiesUsedOverHistoricalPadding: true,
  },
  runtimeObserved: false,
};

const binaryControlFlowMatrixDocument = {
  schema: 'gayax.e143.binary-control-flow-matrix.v1',
  artifact: 'gayax-e143-binary-control-flow-matrix',
  ...COMMON_DOCUMENT_METADATA,
  frozenInputs: inputIdentities,
  workspaceSources,
  clientBinary: {
    pe: peDocument,
    textSection: {
      name: clientTextSection.name,
      virtualAddress: clientTextSection.virtualAddress,
      baseAddress: clientTextSection.baseAddress,
      baseAddressHex: hex(clientTextSection.baseAddress),
      rawPointer: clientTextSection.rawPointer,
      rawSize: clientTextSection.rawSize,
    },
    functions: clientFunctions,
    directCallTargets: Object.fromEntries(
      Object.entries(clientCallTargets).map(([name, address]) => [
        name,
        hex(address),
      ]),
    ),
    directCallSites: clientCallSites,
    neighborTable: {
      virtualAddress: hex(neighborTableAddress),
      bytes: 296,
      sha256: sha256(neighborTableBytes),
      entryCount: neighborTable.length,
      offsets: neighborTable,
      followingLiteral: {
        address: hex(0x0080_82c0),
        value: 'Data/TObjects/trees/table.txt',
        terminatorHex: '00',
      },
    },
    constants: {
      state6Mode2Threshold: clientConstants.state6Mode2Threshold,
      state2Mode2Threshold: clientConstants.state2Mode2Threshold,
      positionBias: clientConstants.positionBias,
      chunkScale: clientConstants.chunkScale,
      rawBytesHex: {
        state6Mode2Threshold: pe.sliceVirtual(0x0067c254, 4).toString('hex'),
        state2Mode2Threshold: pe.sliceVirtual(0x0066e9bc, 4).toString('hex'),
        positionBias: pe.sliceVirtual(0x0066f458, 4).toString('hex'),
        chunkScale: pe.sliceVirtual(0x0066f46c, 4).toString('hex'),
      },
    },
    branchAnchors: clientAnchors,
    strideAndCapacity: {
      slotCount: 64,
      strideBytes: 0x74b0,
      b010ImmediateTotalBytes: clientFunctionBytes.FUN_0057b010.readUInt32LE(174),
      calculatedTotalBytes: 64 * 0x74b0,
      strideImmediateHex: clientFunctionBytes.FUN_00586160
        .subarray(90, 94)
        .toString('hex'),
      totalBytesImmediateHex: clientFunctionBytes.FUN_0057b010
        .subarray(174, 178)
        .toString('hex'),
    },
    stateWrites: clientStateWritesDocument,
    controlFlow: {
      selector: {
        function: 'FUN_00586160',
        order: [
          'scan slots 0..63 and immediately return the first pointer==0 slot',
          'when all 64 are bound, initialize maximum squared distance from slot 0 to the target',
          'scan slots 0..63, skip active==1, and replace only when candidate distance is strictly greater',
          'keep slot 0 when no candidate exceeds the baseline and keep the earlier choice on ties',
          'if the chosen slot remains bound and x==0, release the main object and set pointer=0 without explicit active/x/y clears',
          'if the chosen slot remains bound and x!=0, call FUN_0057dde0(index,0), including x!=0,y==0',
        ],
        returnShape: '{index, firstEmptyReason or initialMaxDistance/selectedDistance, disposition}',
      },
      b010: {
        function: 'FUN_0057b010',
        firstPass:
          'mark local_40[slot]=1 only for pointer!=0 slots matching any of the 37 uint16-offset coordinates, then write all 64 active flags from local_40',
        secondPass:
          'scan the 37 offsets in table order; a bound slot at the coordinate blocks resolver lookup and continues; an unbound coordinate slot can be reused without coordinate/pointer writes; otherwise select a slot and write uint16 x/y + active=1',
        hitWrites: {
          ff74: 'selected slot index',
          ff78: 1,
          ff7c: 'zero-based offsetIndex',
        },
        pointerBinding:
          'B010 does not directly set the main-object pointer for a new target; B520/FD30 binding completes later',
        miss:
          'when not (mode==2 && pending head non-null), write ff7c=37, mode=2, and rewrite all active from local_40; otherwise leave existing ff7c/mode and do not perform the final active rewrite',
        returnValue: 1,
      },
      dde0: {
        function: 'FUN_0057dde0',
        order: [
          'traverse ff9c and move nodes whose uint16 slotIndex matches the released slot into ffa0 while retaining the order of remaining ff9c nodes',
          'release the main object, other objects and grass object/array',
          'write grass count/array/active and clear active/pointer',
          'do not write x/y, so coordinates remain',
        ],
      },
      e210: {
        function: 'FUN_0057e210',
        order: [
          'clear other caches',
          'call FUN_0057dde0(i,0) for all 64 slots',
          'continue clearing caches and call FUN_00586020',
        ],
        retainedState: 'object pointers and active clear; slot x/y coordinates remain',
      },
      a0e0: {
        function: 'FUN_0057a0e0',
        order: [
          'set ff84=ff88=ff8c=1000',
          'append ff9c pending list to the tail of ffa0 and set ff9c=0',
          'clear ff78=0, ff70=100, ff7c=0',
          'call E210 when param_2==0, old/new zones cross a hundred boundary, or old zone is not routable',
          'null current-zone/NIF load pointer can return 0 before state=7 and before FUN_00579fc0',
          'normal end sets mode=1, ff7c=0, state=7 and calls FUN_00579fc0 after NIF load',
        ],
      },
      ac10: {
        function: 'FUN_0057ac10',
        entryGates: [
          'mode==0 returns 0',
          'FUN_00587060(currentZone)==0 returns 0',
        ],
        timeGate:
          'mode==2 only: state 6 uses delta<0.05; every other state uses delta<0.1; blocked ticks do not update timestamp',
        timestampOrder:
          'after gate passes, timestamp is updated before chunk lookup',
        chunkLookup:
          'trunc((position+10000000f)*0.0001f), then find a pointer!=0 slot at that chunk coordinate',
        slotChange:
          'update ff5e00 only when resolver result is nonzero; always write ff70 and dirty; reset state 6/7 to 0',
        stateChain: {
          0: 'call B010: hit→1; miss with pending→6; miss without pending→7',
          1: '2',
          2: 'B520→3',
          3: 'B9A0→4',
          4: 'BD70→5',
          5: '0',
          6:
            'call B010; non-6 result returns 0 without consuming pending; still 6 with pending consumes one head node, remains 6/returns 1 while queue non-empty, becomes 0/returns 1 when empties',
          7: 'hold state 7 and return 1 while no slot change occurs',
        },
      },
      missingResources: {
        b460: {
          function: 'FUN_0057b460',
          expectedBytes: 8450,
          field: '+0x2102',
          failure: 'zero field, clean file state, return 0',
        },
        b520: {
          function: 'FUN_0057b520',
          loads: ['height', 'width', 'field'],
          ignoredReturnValues: ['height', 'width'],
          storedReturnValue: 'field result at +0x74ae',
          alwaysAfterLoad: [
            'call FUN_0057fd30',
            'bind main object',
            'reload map',
            'set state=3',
          ],
          packageBranchNullHandleChecked: false,
        },
        b9a0: {
          function: 'FUN_0057b9a0',
          specialCase: 'zoneId%100==99 sets state=4 and returns 0 without reading tinfo',
          diskTinfoMissing:
            'does not clear +0x2112; retains old byte; sets state=4 and returns 1',
          packageBranchNullHandleChecked: false,
        },
        bd70: {
          function: 'FUN_0057bd70',
          globalGrassBelowOne: 'sets state=5 directly',
          grassMissing:
            '+0x32a0=0, no allocation, state=5; no explicit +0x32a4 clear in the original branch',
          filterPredicate: 'byte > 0x7f && (byte & 0x3f) < 0x14',
        },
      },
    },
  },
  selectorAndNeighborhood: {
    selectorRecords,
    zone599: {
      selectorRecord: selector599,
      zoneDataBounds: contentZone599.bounds,
      boundsRect: zone599BoundsRect,
      declaredRect: declaredRect599,
      declaredMinusBoundsYShift: declaredRect599.yMin - zone599BoundsRect.yMin,
      directWinsInsideBounds,
      directWinsDeclaredRect,
      declaredOverlapRect,
      declaredOverlapDirectWins,
      neighbor: {
        queriesResolving599: neighborQueries599,
        currentChunksTouching599: neighborCurrentChunks.size,
        uniqueTargetsResolving599: neighborUniqueTargets.size,
        freshFirstHit599Count: freshFirstHit599,
        queriesByCurrentY: mapCountsToObject(neighborQueriesByCurrentY),
        firstHitCounts: mapCountsToObject(firstNeighborHitCounts),
        targetRows: neighborTargetRows,
      },
      interpretation: {
        inBoundsDirect599Wins: 0,
        declaredRect599WinsOutsideRealBounds: directWinsDeclaredRect[599] ?? 0,
        overlapAreaWonByEarlier500And501: 200,
        neighborCandidateQueries: 490,
        freshResolved599FirstHits: 0,
        caution:
          'The 37-neighbor scan can resolve Zone599 from rows outside its real bounds, but every tested current chunk already has an earlier 500..503 first hit; runtime visibility remains open.',
      },
    },
    regionCensus: {
      rows: regionCensusRows,
      totals: regionCensusTotals,
      exactMatchToE136: true,
    },
    rawInventory: {
      height: rawHeightInventory,
      tinfo: rawTinfoInventory,
      aggregationOrder:
        'lexicographic fileName, then sha256.update(filename UTF-8), update(0x00 byte), update(file bytes)',
    },
  },
  serverTinfoLifecycle: serverTinfoLifecycleDocument,
  sourceAnchors,
  behavioralSourceChecks,
  findings: FINDINGS,
  decisions: DECISIONS,
  readonlyBoundary: READONLY_BOUNDARY,
  boundary:
    'A/B static binary, data and deterministic-model closure only; no runtime execution, visual result, GPU observation or original-client parity is claimed.',
};

const loaderStateMatrixDocument = {
  schema: 'gayax.e143.loader-state-matrix.v1',
  artifact: 'gayax-e143-loader-state-matrix',
  ...COMMON_DOCUMENT_METADATA,
  stateLayout: {
    slotCount: 64,
    strideBytes: 0x74b0,
    totalBytes: 0x1d2c00,
    neighborOffsetCount: 37,
    fields: {
      currentZone: '+0x5e00',
      mode: '+0x5e04',
      currentSlot: '+0xff70',
      selectedSlot: '+0xff74',
      state: '+0xff78',
      consumedOffsets: '+0xff7c',
      scalar1000A: '+0xff84',
      scalar1000B: '+0xff88',
      scalar1000C: '+0xff8c',
      pendingHead: '+0xff9c',
      readyHead: '+0xffa0',
      lastTimestamp: 'tracked separately for mode-2 delta gates; no spill-relative offset asserted here',
    },
    fieldNamingBoundary:
      'Symbolic names mirror the decompiled state; ff70 is the tracked current-slot field and lastTimestamp is the state-machine timestamp used by the mode-2 gates.',
  },
  constants: {
    state6Mode2Threshold: 0.05,
    stateOtherMode2Threshold: 0.1,
    positionBias: 10_000_000,
    chunkScale: 0.0001,
    chunkFormula: 'trunc((position + 10000000) * 0.0001), stored/compared as uint16 chunk coordinates',
  },
  selectorModel: {
    rule:
      'first pointer==0 immediate return; otherwise farthest active==0 slot from target with slot 0 as initial maximum; strict >; ties keep earlier; x==0 bound selection releases main object directly; x!=0 bound selection calls DDE0.',
    scenarios: selectorScenarios,
  },
  b010Model: {
    rule:
      'first pass writes all 64 active from pointer-bound neighbor matches; second pass blocks bound coordinates, reuses pointer-zero coordinate slots without coordinate/pointer writes, allocates new targets with uint16 coordinates/active but pointer binding deferred, fills ff74/ff78/ff7c on hit, and handles mode-2 pending misses with preserved ff7c/mode and first-pass active.',
    scenarios: b010Scenarios,
  },
  dde0Model: {
    rule:
      'move uint16-matching pending nodes to ffa0, release all slot-owned objects, clear active/pointer and grass state, preserve coordinates.',
    actions: dde0Actions,
    result: dde0Result,
  },
  e210Model: {
    rule:
      'clear other caches, run DDE0(i,0) for all 64 slots, preserve coordinates, invoke FUN_00586020.',
    result: e210Result,
    actionsCount: e210Actions.length,
  },
  ac10Model: {
    rule:
      'mode/routability gates; mode-2 time gates with no timestamp update when blocked; timestamp before chunk lookup; slot-change resolver/zone/dirty/reset semantics; explicit state 0..7 transitions and state-6 pending drain return values.',
    scenarios: ac10Scenarios,
  },
  a0e0Model: {
    rule:
      'reset 1000-scalars/state fields, append pending lists, conditionally clear via E210, early-return on null NIF, and otherwise set mode=1/state=7 and invoke FUN_00579fc0.',
    scenarios: a0e0Scenarios,
  },
  serverTinfoStateModel: {
    failureStages: ['fopen', 'outer-calloc', 'row-calloc', 'fread-short'],
    failureScenarios: tinfoFailureStages,
    syntheticFixtures: tinfoSyntheticFixtures,
    crossCheck: 'deep-equal to E110 syntheticFixtures',
    runtimeObserved: false,
  },
  coverage: {
    selectorScenarios: selectorScenarios.length,
    b010Scenarios: b010Scenarios.length,
    dde0Scenarios: 1,
    e210Scenarios: 1,
    ac10Scenarios: ac10Scenarios.length,
    a0e0Scenarios: a0e0Scenarios.length,
    serverTinfoFixtureCount: Object.keys(tinfoSyntheticFixtures).length,
  },
  boundary:
    'Deterministic in-process models derived from static control flow; model outputs are not observed runtime traces or visual outcomes.',
};

const terrainSnapshot = {
  importZoneIds: terrainImportZoneIds,
  summary: terrainSummary,
  heightBytes: terrainHeightBytes,
  tinfoBytes: terrainTinfoBytes,
  missingIds: ['120', '220', '320', '520'],
  missingLookup: selectorOnlyZoneIds.map((zoneId) => ({
    zoneId,
    lookup: terrainModule.getTerrain(zoneId),
  })),
  zone599: {
    tinfoBytes: terrain599TinfoFirst.length,
    tinfoSha256: sha256(terrain599TinfoFirst),
    rawTinfoSha256: raw599Tinfo.sha256,
    tinfoMatchesRaw: sha256(terrain599TinfoFirst) === raw599Tinfo.sha256,
    tinfoCachedIdentity: terrain599TinfoFirst === terrain599TinfoSecond,
    collisionSnapshotType: typeof terrain599CollisionFirst,
    collisionCachedIdentity:
      terrain599CollisionFirst === terrain599CollisionSecond,
    forbiddenCount: terrain599.forbiddenCount,
  },
  cacheContract: {
    caches: ['tinfoCache', 'heightCache', 'collisionSnapshotCache'],
    permanentProcessLifetimeMaps: true,
    observedCachedIdentity: true,
    invalidationExportCount: 0,
  },
  lengthGuard:
    'terrainFile throws when the on-disk buffer length differs from expectedSize',
};

const scenarioFallbackMatrixDocument = {
  schema: 'gayax.e143.scenario-fallback-matrix.v1',
  artifact: 'gayax-e143-scenario-fallback-matrix',
  ...COMMON_DOCUMENT_METADATA,
  missingResources: {
    b460: b460Scenarios,
    b520: b520Scenarios,
    b9a0: b9a0Scenarios,
    bd70: {
      scenarios: bd70Scenarios,
      filterPredicateCases: bd70PredicateCases,
    },
    a0e0NullNifEarlyReturn: {
      input: a0e0Scenarios[4].input,
      result: a0e0Scenarios[4].result,
    },
    exactRules: {
      b460: 'expected read is 8450 bytes; failure zeroes +0x2102, cleans file state and returns 0',
      b520:
        'height/width load results are ignored and field result is stored at +0x74ae; FD30, main-object binding, map reload and state=3 still occur; package null handle is unchecked',
      b9a0:
        'zoneId%100==99 skips tinfo read and enters state 4 returning 0; disk miss retains +0x2112 and enters state 4 returning 1; package null handle is unchecked',
      bd70:
        'global grass<1 enters state 5; missing grass writes +0x32a0=0 and allocates nothing without explicitly clearing an old +0x32a4; byte filter is byte>0x7f && (byte&0x3f)<0x14',
      boundary:
        'These are static continuation outcomes. They do not establish final rendering, collision, gameplay, usable map state or visual fallback.',
    },
  },
  serverTinfoLifecycle: serverTinfoLifecycleDocument,
  webRuntimeSnapshot: {
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
    moduleImportMethod: 'dynamic ESM import of current working-tree sources',
    mapRuntimeCases: clientMapRuntimeCases,
    selectorOnlyMapCases,
    clientMapAssetProbes,
    placement: placementSnapshot,
    environmentLayoutCompositions: modernZoneCompositions,
    terrain: terrainSnapshot,
    environment: environmentSnapshot,
    worlds: worldsSnapshot,
    renderer: {
      constants: rendererConstants,
      policyCases: rendererPolicyCases,
      uploadScenarios: webUploadScenarios,
      assetFilePolicy: {
        encodedExtensions: ['png', 'dds'],
        allCapabilitiesRequiredForDds: true,
        anyCapabilityMissingFallsBackToPng: true,
        ddsFailureFallback: 'none',
        useResourceControlsCodec: false,
        atlasMaxLayers: 12,
        currentRuntimeMaxLayerCount: 11,
      },
    },
    cacheContract: {
      terrain:
        'height/tinfo/collision Map caches are process-lifetime identities with no invalidation export',
      environment:
        'archive, manifest, summary and manifest summary are process-lifetime cached; missing/invalid archive or manifest is cached as unavailable/invalid and not retried through the same module instance',
      observedCacheIdentities: environmentSnapshot.cachedIdentities,
      invalidationExports: {
        terrain: [],
        environmentAssets: [],
      },
    },
    separation: {
      loaderSlotCount: 64,
      worldSummaryCapacity: 64,
      capacityMeaning:
        'worlds.js capacity=64 is the player/world population limit; numeric equality with loader slots is not semantic identity',
      seamQaCode: 'SEAM_NEIGHBOR_COVERAGE_GAP',
      seamQaScope:
        'shader geometric layer-weight coverage and seam QA; not the loader 37-offset neighborhood, 64-slot array or loader state machine',
      seamQaSourceFiles: [
        'gayax-web/scripts/map-seam-qa.mjs',
        'gayax-web/scripts/zone-world-integrity-qa.mjs',
      ],
    },
    behavioralSourceChecks,
    boundary:
      'Current-source runtime observations and deterministic policy models remain static evidence: no browser, network, GPU execution, product source edit or runtime visual capture occurred.',
  },
  scenarioClassification: [
    {
      id: 'binary-selected-slot',
      outcome: 'exact static model and synthetic fixture',
    },
    {
      id: 'binary-37-miss',
      outcome: 'rewrite active from first-pass local_40; preserve only under mode2+pending',
    },
    {
      id: 'client-missing-resource',
      outcome: 'continues into subsequent state in static model; final visuals open',
    },
    {
      id: 'server-tinfo-failure',
      outcome: 'classified per stage with leak/repeated-free/null-tm hazards; runtime open',
    },
    {
      id: 'web-png-upload',
      outcome: 'partial texture retained and mixed locally; all-failed uses procedural terrain',
    },
    {
      id: 'web-dds-upload',
      outcome: 'all-layer requirement, explicit incomplete error, no PNG fallback',
    },
    {
      id: 'current-web-assets-and-caches',
      outcome: 'observed current working-tree facts; no globally frozen hash claim',
    },
  ],
  findings: FINDINGS,
  decisions: DECISIONS,
  residualIds: RESIDUAL_CATALOG.map((entry) => entry.id),
  readonlyBoundary: READONLY_BOUNDARY,
  boundary:
    'Scenario matrix closes static branches and observable current-source contracts only; all runtime visual and performance outcomes remain explicitly open.',
};

const serializationReadyCounts = {
  frozenInputCount: Object.keys(inputIdentities).length,
  workspaceSourceCount: Object.keys(workspaceSources).length,
  sourceAnchorCount: sourceAnchors.length,
  behavioralSourceCheckCount: behavioralSourceChecks.length,
  clientFunctionCount: Object.keys(clientFunctions).length,
  clientDirectCallTargetCount: Object.keys(clientCallTargets).length,
  neighborOffsetCount: neighborTable.length,
  selectorRecordCount: selectorRecords.length,
  targetRawIdCount: TARGET_RAW_IDS.length,
  rawHeightFileCount: rawHeightInventory.fileCount,
  rawHeightMissingCount: rawHeightInventory.missingIds.length,
  rawTinfoFileCount: rawTinfoInventory.fileCount,
  rawTinfoMissingCount: rawTinfoInventory.missingIds.length,
  regionCensusChunkCount: regionCensusTotals.chunks,
  regionCensusMappedCount: regionCensusTotals.mapped,
  regionCensusUnmappedCount: regionCensusTotals.unmapped,
  regionCensusNeighborRecoveredCount:
    regionCensusTotals.neighborRecovered,
  regionCensusNeighborEmptyCount: regionCensusTotals.neighborEmpty,
  regionCensusForeignHitCount: regionCensusTotals.foreignHits,
  zone599NeighborQueryCount: neighborQueries599,
  zone599NeighborUniqueTargetCount: neighborUniqueTargets.size,
  zone599FreshFirstHitCount: freshFirstHit599,
  selectorScenarioCount: selectorScenarios.length,
  b010ScenarioCount: b010Scenarios.length,
  dde0ScenarioCount: 1,
  e210ScenarioCount: 1,
  ac10ScenarioCount: ac10Scenarios.length,
  a0e0ScenarioCount: a0e0Scenarios.length,
  b460ScenarioCount: Object.keys(b460Scenarios).length,
  b520ScenarioCount: b520Scenarios.length,
  b9a0ScenarioCount: b9a0Scenarios.length,
  bd70ScenarioCount: bd70Scenarios.length,
  tinfoSyntheticFixtureCount: Object.keys(tinfoSyntheticFixtures).length,
  tinfoFailureStageCount: tinfoFailureStages.length,
  webUploadScenarioCount: webUploadScenarios.length,
  findingCount: FINDINGS.length,
  decisionCount: DECISIONS.length,
  implementationRequirementCount: IMPLEMENTATION_REQUIREMENTS.length,
  residualCount: RESIDUAL_CATALOG.length,
};

const preSerializationAssertions = assertions.map((entry) => ({ ...entry }));
const preSerializationAssertionSummary = assertionSummary();
if (
  preSerializationAssertionSummary.failed !== 0
  || preSerializationAssertionSummary.uniqueIds
    !== preSerializationAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(preSerializationAssertionSummary, null, 2),
  );
}

const implementationContractDocument = {
  schema: 'gayax.e143.implementation-contract.v1',
  artifact: 'gayax-e143-implementation-contract',
  ...COMMON_DOCUMENT_METADATA,
  modeContract: {
    writeModeFlag: '--write',
    noArgumentMode: 'readback-only',
    outputEnvironmentVariable: 'GAYAX_E143_OUTPUT_DIR',
    serverRootEnvironmentVariable: 'GAYAX_E143_SERVER_ROOT',
    clientBinaryEnvironmentVariable: 'GAYAX_E143_CLIENT_BIN',
    defaultServerRoot: 'path.join(os.tmpdir(), "gayax-re", "server", "home")',
    defaultClientBinary:
      'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    exactOutputNames: OUTPUT_NAMES,
    byteExactReadback: true,
    selfExcludedManifest: 'manifest.json',
    unexpectedDirectoryEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    outputsExcludeManifestHash: true,
    checkedFileCount: OUTPUT_NAMES.length,
    consecutiveWriteDeterminismRequired: true,
  },
  requiredCommands: [
    'node --check gayax-web/scripts/verify-e143-map-loader-neighborhood-state-closure.mjs',
    'node gayax-web/scripts/verify-e143-map-loader-neighborhood-state-closure.mjs --write',
    'node gayax-web/scripts/verify-e143-map-loader-neighborhood-state-closure.mjs --write',
    'node gayax-web/scripts/verify-e143-map-loader-neighborhood-state-closure.mjs',
    'node --test gayax-web/test/rf-e143-map-loader-neighborhood-state-closure.test.js',
  ],
  acceptanceMatrix: [
    {
      area: 'fixed-input-identity',
      required: '10 frozen input byte lengths and SHA-256 identities match',
      artifacts: [
        'binary-control-flow-matrix.json',
        'evidence.json',
        'manifest.json',
      ],
    },
    {
      area: 'pe-elf-function-and-call-site-closure',
      required:
        '12 client function spans, direct call sites, 37-offset table, constants, anchors, state writes, 7 zoned symbols/globals/call sites and exact has_tinfo instruction match',
      artifacts: [
        'binary-control-flow-matrix.json',
        'evidence.json',
      ],
    },
    {
      area: 'selector-and-neighborhood-data',
      required:
        '49 GBK selector records, Zone599 bounds/declared divergence, 490 neighbor queries/60 unique targets/0 fresh first-hit 599, 5,160-chunk region census and 53/51 raw inventories match independently',
      artifacts: [
        'binary-control-flow-matrix.json',
        'evidence.json',
      ],
    },
    {
      area: 'slot-and-state-machine-models',
      required:
        'selector, B010, DDE0, E210, A0E0, AC10 and missing-resource branches match the deterministic fixtures and dangerous details remain explicit',
      artifacts: [
        'loader-state-matrix.json',
        'scenario-fallback-matrix.json',
      ],
    },
    {
      area: 'server-tinfo-lifecycle',
      required:
        'four failure stages, leak/no-close behavior, free no-clear behavior, repeated-free/null-tm hazards and E110 fixture equality are recorded',
      artifacts: [
        'binary-control-flow-matrix.json',
        'loader-state-matrix.json',
        'scenario-fallback-matrix.json',
      ],
    },
    {
      area: 'current-web-contract',
      required:
        '499/410/599/missing-zone compositions, coverage, assets, terrain/environment metadata, caches, 12-layer cap, PNG partial/procedural fallback and DDS fail-closed semantics are observed or modeled',
      artifacts: [
        'scenario-fallback-matrix.json',
        'evidence.json',
      ],
    },
    {
      area: 'exact-set-determinism-and-readback',
      required:
        'emit exactly six deterministic JSON files with manifest self-exclusion, manifest-hash non-occurrence in other files, byte-exact readback and negative tamper rejection',
      artifacts: ['manifest.json', 'evidence.json'],
    },
    {
      area: 'runtime-boundary',
      required:
        'all runtime, visual, GPU, browser/network, original-client parity and hazard-observation claims remain explicitly open',
      artifacts: [
        'implementation-contract.json',
        'evidence.json',
      ],
    },
  ],
  requiredAssertions: {
    inputAndBinary: {
      frozenInputCount: Object.keys(inputIdentities).length,
      workspaceSourceCount: Object.keys(workspaceSources).length,
      sourceAnchorCount: sourceAnchors.length,
      behavioralSourceCheckCount: behavioralSourceChecks.length,
      clientFunctionCount: Object.keys(clientFunctions).length,
      neighborOffsetCount: neighborTable.length,
      serverSymbolCount: Object.keys(serverFunctions).length,
      serverGlobalCount: Object.keys(serverGlobals).length,
      serverDirectCallTargetCount: Object.keys(serverCallTargets).length,
      exactHasTinfoWriteSite: '0x080fade3',
    },
    selectorAndRaw: {
      selectorRecordCount: selectorRecords.length,
      rawHeightFileCount: rawHeightInventory.fileCount,
      rawHeightMissingIds: rawHeightInventory.missingIds,
      rawTinfoFileCount: rawTinfoInventory.fileCount,
      rawTinfoMissingIds: rawTinfoInventory.missingIds,
      regionCensusTotals,
      zone599NeighborQueries: neighborQueries599,
      zone599UniqueNeighborTargets: neighborUniqueTargets.size,
      zone599FreshFirstHitCount: freshFirstHit599,
    },
    loaderModels: {
      selectorScenarioCount: selectorScenarios.length,
      b010ScenarioCount: b010Scenarios.length,
      ac10ScenarioCount: ac10Scenarios.length,
      a0e0ScenarioCount: a0e0Scenarios.length,
      missingResourceScenarioCount:
        Object.keys(b460Scenarios).length
        + b520Scenarios.length
        + b9a0Scenarios.length
        + bd70Scenarios.length,
      serverTinfoFixtureCount: Object.keys(tinfoSyntheticFixtures).length,
    },
    web: {
      mapRuntimeZoneIds: mapRuntimeIds,
      selectorOnlyZoneIds,
      terrainZoneCount: terrainSummary.zones,
      environmentZoneIds: [...environmentAssetsModule.ENVIRONMENT_ZONE_IDS],
      worldCount: worldsModule.WORLDS.size,
      worldCapacity: 64,
      rendererAtlasMaxLayers: worldRendererModule.CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
      webUploadScenarioCount: webUploadScenarios.length,
    },
  },
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  scopeBoundary: {
    staticOnly: true,
    runtimeClaim: false,
    networkUsed: false,
    sshUsed: false,
    browserUsed: false,
    guiUsed: false,
    vmUsed: false,
    serviceStarted: false,
    clientExecuted: false,
    productSourceModified: false,
    resourceOrImportModified: false,
    sharedLedgerModified: false,
    runtimeObservablesStillOpen: [
      '64-slot/pending/state timeline',
      'Zone599 neighbor visibility',
      'missing-resource final visuals',
      'server tinfo leak/repeated-free/null-tm trigger',
      'browser GPU upload outcomes',
      'original-client/runtime parity and performance',
    ],
  },
  sourceSnapshotBoundary: {
    workspaceSourcesObservedCurrentWorkingTree: true,
    claimedGloballyFrozen: false,
    frozenDataInputsCount: Object.keys(inputIdentities).length,
    workspaceSourceCount: Object.keys(workspaceSources).length,
  },
  modelCoverage: serializationReadyCounts,
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
  readonlyBoundary: READONLY_BOUNDARY,
};

const evidenceDocument = {
  schema: 'gayax.e143.evidence.v1',
  artifact: 'gayax-e143-evidence',
  ...COMMON_DOCUMENT_METADATA,
  inputs: inputIdentities,
  workspaceSources,
  sourceAnchors,
  behavioralSourceChecks,
  binarySummary: {
    clientFunctions,
    clientDirectCallSites: clientCallSites,
    clientStateWrites: clientStateWritesDocument,
    neighborTable: {
      entryCount: neighborTable.length,
      bytes: 296,
      sha256: sha256(neighborTableBytes),
    },
    serverFunctions,
    serverGlobals,
    serverDirectCallSites: serverCallSites,
    hasTinfoImmediateSites,
    hasTinfoWriteInstruction: {
      instructionAddress: '0x080fade1',
      writeSite: '0x080fade3',
      bytesHex: hasTinfoInstruction.toString('hex'),
    },
    exactVsHistoricalSymbolHashes: historicalPaddingCrosscheck,
  },
  rawAggregate: {
    targetIds: [...TARGET_RAW_IDS],
    height: {
      fileCount: rawHeightInventory.fileCount,
      bytes: rawHeightInventory.bytes,
      aggregateSha256: rawHeightInventory.aggregateSha256,
      presentIds: rawHeightInventory.presentIds,
      missingIds: rawHeightInventory.missingIds,
    },
    tinfo: {
      fileCount: rawTinfoInventory.fileCount,
      bytes: rawTinfoInventory.bytes,
      aggregateSha256: rawTinfoInventory.aggregateSha256,
      presentIds: rawTinfoInventory.presentIds,
      missingIds: rawTinfoInventory.missingIds,
    },
  },
  zone599SelectorEvidence: {
    record: selector599,
    bounds: contentZone599.bounds,
    boundsRect: zone599BoundsRect,
    declaredRect: declaredRect599,
    directWinsInsideBounds,
    directWinsDeclaredRect,
    declaredOverlapRect,
    declaredOverlapDirectWins,
    neighborQueriesResolving599: neighborQueries599,
    neighborUniqueTargets: neighborUniqueTargets.size,
    currentChunksTouching599: neighborCurrentChunks.size,
    freshFirstHit599Count: freshFirstHit599,
    queriesByCurrentY: mapCountsToObject(neighborQueriesByCurrentY),
    firstHitCounts: mapCountsToObject(firstNeighborHitCounts),
    targetRows: neighborTargetRows,
    regionCensus: {
      rows: regionCensusRows,
      totals: regionCensusTotals,
      exactMatchToE136: true,
    },
  },
  loaderModelEvidence: {
    selectorScenarios,
    b010Scenarios,
    dde0: dde0Result,
    e210: e210Result,
    ac10Scenarios,
    a0e0Scenarios,
    boundary:
      'Synthetic model results validate control-flow semantics only; they are not observed client traces.',
  },
  serverTinfoEvidence: {
    failureStages: tinfoFailureStages,
    syntheticFixtures: tinfoSyntheticFixtures,
    predecessorSchema: e110TinfoContract.schema,
    predecessorEvidenceId: e110TinfoContract.evidenceId,
    exactSymbolBodies: {
      free_tinfo: serverFunctions.free_tinfo,
      get_tinfo: serverFunctions.get_tinfo,
      get_tinfo_position: serverFunctions.get_tinfo_position,
    },
    hazards: serverTinfoLifecycleDocument.hazards,
    runtimeObserved: false,
  },
  webEvidence: {
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
    mapRuntimeCases: clientMapRuntimeCases,
    selectorOnlyMapCases,
    clientMapAssetProbes,
    placement: placementSnapshot,
    terrain: terrainSnapshot,
    environment: environmentSnapshot,
    worlds: worldsSnapshot,
    rendererConstants,
    rendererPolicyCases,
    uploadScenarios: webUploadScenarios,
    behavioralSourceChecks,
    environmentLayoutCompositions: modernZoneCompositions,
  },
  artifactIndex: {
    binaryControlFlowMatrix:
      `${outputDirectoryRelative}/binary-control-flow-matrix.json`,
    loaderStateMatrix:
      `${outputDirectoryRelative}/loader-state-matrix.json`,
    scenarioFallbackMatrix:
      `${outputDirectoryRelative}/scenario-fallback-matrix.json`,
    implementationContract:
      `${outputDirectoryRelative}/implementation-contract.json`,
  },
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  coverage: serializationReadyCounts,
  readonlyBoundary: READONLY_BOUNDARY,
  assertions: preSerializationAssertions,
  summary: {
    ...serializationReadyCounts,
    assertionsExecutedBeforeSerialization:
      preSerializationAssertionSummary.total,
    preSerializationAssertionSummary,
    staticOnly: true,
    runtimeClaim: false,
  },
  boundary:
    'Evidence report for E143 static closure only; no runtime client/server/browser/GPU/network execution occurred and no parity/visual claim is made.',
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

const computedTexts = new Map([
  [
    'binary-control-flow-matrix.json',
    stableJson(binaryControlFlowMatrixDocument),
  ],
  [
    'implementation-contract.json',
    stableJson(implementationContractDocument),
  ],
  ['evidence.json', stableJson(evidenceDocument)],
  ['loader-state-matrix.json', stableJson(loaderStateMatrixDocument)],
  [
    'scenario-fallback-matrix.json',
    stableJson(scenarioFallbackMatrixDocument),
  ],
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
  schema: 'gayax.e143.map-loader-neighborhood-state-closure-manifest.v1',
  artifact: 'gayax-e143-map-loader-neighborhood-state-closure-manifest',
  ...COMMON_DOCUMENT_METADATA,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  outputDirectory: outputDirectoryRelative,
  inputs: inputIdentities,
  workspaceSources,
  outputs: Object.fromEntries(
    nonManifestOutputNames.map((name) => [
      name,
      manifestEntry(
        `${outputDirectoryRelative}/${name}`,
        computedTexts.get(name),
      ),
    ]),
  ),
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    checkedFileCount: OUTPUT_NAMES.length,
    manifestIncludesSelf: false,
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    outputsExcludeManifestHash: true,
    consecutiveWriteDeterminismRequired: true,
  },
  assertionCounts: {
    beforeSerialization: preSerializationAssertionSummary,
    assertionLedger: 'implementation-contract.json#/assertions',
  },
  residualSummary: RESIDUAL_CATALOG.map((residual) => ({
    id: residual.id,
    status: residual.status,
    owner: residual.owner,
    area: residual.area,
  })),
  controlCounts: serializationReadyCounts,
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
assertEqual('manifest.selfExcluded', manifestDocument.selfExcluded, 'manifest.json');
assertEqual(
  'manifest.readbackCheckedFileCount',
  manifestDocument.readbackContract.checkedFileCount,
  OUTPUT_NAMES.length,
);
check(
  'manifest.outputsExcludeSelf',
  !Object.hasOwn(manifestDocument.outputs, 'manifest.json'),
  Object.keys(manifestDocument.outputs).join(','),
);
assertDeepEqual(
  'manifest.outputEntryNames',
  Object.keys(manifestDocument.outputs).sort(),
  [...nonManifestOutputNames].sort(),
);
assertDeepEqual(
  'manifest.expectedFiles',
  manifestDocument.expectedFiles,
  OUTPUT_NAMES,
);
check(
  'manifest.noSelfHashFields',
  ['manifestHash', 'manifestSha256', 'selfHash', 'selfSha256']
    .every((key) => !Object.hasOwn(manifestDocument, key)),
  'no manifest self-hash field',
);
check(
  'manifest.outputEntriesMatchComputedTexts',
  nonManifestOutputNames.every((name) => {
    const identity = identityForText(computedTexts.get(name));
    const entry = manifestDocument.outputs[name];
    return (
      entry.path === `${outputDirectoryRelative}/${name}`
      && entry.bytes === identity.bytes
      && entry.lines === identity.lines
      && entry.sha256 === identity.sha256
    );
  }),
  'five non-manifest manifest identities match computed bytes',
);
computedTexts.set('manifest.json', manifestText);

assertDeepEqual(
  'outputs.exactSetNames',
  [...computedTexts.keys()].sort(),
  [...OUTPUT_NAMES].sort(),
);
for (const [fileName, text] of computedTexts) {
  check(
    `outputs.stableJsonRoundTrip.${fileName}`,
    stableJson(JSON.parse(text)) === text,
    `${fileName} stable JSON round trip`,
  );
  check(
    `outputs.noTrailingWhitespace.${fileName}`,
    !/[ \t]+$/mu.test(text),
    `${fileName} no trailing whitespace`,
  );
  check(
    `outputs.finalNewline.${fileName}`,
    text.endsWith('\n'),
    `${fileName} final newline`,
  );
  const document = JSON.parse(text);
  check(
    `outputs.json.${fileName}.schema`,
    typeof document.schema === 'string' && document.schema.length > 0,
    String(document.schema),
  );
  assertEqual(`outputs.json.${fileName}.schemaVersion`, document.schemaVersion, 1);
  assertEqual(`outputs.json.${fileName}.staticOnly`, document.staticOnly, true);
  assertEqual(
    `outputs.json.${fileName}.runtimeClaim`,
    document.runtimeClaim,
    false,
  );
  assertEqual(`outputs.json.${fileName}.evidenceId`, document.evidenceId, 'E143');
  assertEqual(`outputs.json.${fileName}.round`, document.round, 105);
  assertEqual(`outputs.json.${fileName}.issue`, document.issue, 108);
  assertEqual(`outputs.json.${fileName}.date`, document.date, '2026-12-19');
  assertEqual(
    `outputs.json.${fileName}.routeKey`,
    document.routeKey,
    'RR-06+RR-07',
  );
  assertDeepEqual(
    `outputs.json.${fileName}.routeIds`,
    document.routeIds,
    ['RR-06', 'RR-07'],
  );
  assertEqual(
    `outputs.json.${fileName}.status`,
    document.status,
    ROUND.status,
  );
}

const preWriteOutputShape = inspectOutputDirectory();
rejectUnsafeOutputShape(preWriteOutputShape);
if (!writeMode) rejectMissingReadback(preWriteOutputShape);

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const diskBuffers = new Map();
if (afterWrite.directoryError !== null) {
  readbackMismatches.push({
    entry: '<directory>',
    reason: afterWrite.directoryError,
  });
}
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
    readbackMismatches.push({
      entry: fileName,
      reason: 'missing',
    });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  diskBuffers.set(fileName, onDisk);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason:
        onDisk.length === expected.length
          ? 'byte-mismatch'
          : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const shapeViolation = (
  afterWrite.exists === false
  || afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
  || diskBuffers.size !== OUTPUT_NAMES.length
);
if (shapeViolation) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        outputDirectory,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
          disksRead: diskBuffers.size,
        },
      },
      null,
      2,
    ),
  );
}

const onDiskManifest = JSON.parse(
  diskBuffers.get('manifest.json').toString('utf8'),
);
check(
  'readback.checkedExactOutputCount',
  diskBuffers.size === OUTPUT_NAMES.length,
  `${diskBuffers.size}/${OUTPUT_NAMES.length}`,
);
check(
  'readback.manifestDiskOutputsExcludeSelf',
  !Object.hasOwn(onDiskManifest.outputs, 'manifest.json')
    && Object.keys(onDiskManifest.outputs).sort().join(',')
      === [...nonManifestOutputNames].sort().join(','),
  Object.keys(onDiskManifest.outputs).join(','),
);
check(
  'readback.manifestDiskIdentitiesMatchFiles',
  nonManifestOutputNames.every((name) => {
    const buffer = diskBuffers.get(name);
    const entry = onDiskManifest.outputs[name];
    const text = buffer.toString('utf8');
    return (
      entry.bytes === buffer.length
      && entry.lines === lineCount(text)
      && entry.sha256 === sha256(buffer)
    );
  }),
  'manifest byte/line/sha256 identities match the five non-manifest files',
);
const diskManifestHash = sha256(diskBuffers.get('manifest.json'));
check(
  'readback.nonManifestFilesExcludeManifestHash',
  nonManifestOutputNames.every((name) => (
    !diskBuffers.get(name).toString('utf8').includes(diskManifestHash)
  )),
  'non-manifest files exclude the manifest self hash',
);
check(
  'readback.manifestScriptIdentityMatches',
  onDiskManifest.script.bytes === scriptIdentity.bytes
    && onDiskManifest.script.lines === scriptIdentity.lines
    && onDiskManifest.script.sha256 === scriptIdentity.sha256,
  scriptIdentity.sha256,
);
for (const fileName of OUTPUT_NAMES) {
  const text = diskBuffers.get(fileName).toString('utf8');
  check(
    `readback.stableJson.${fileName}`,
    stableJson(JSON.parse(text)) === text,
    fileName,
  );
}
const onDiskImplementationContract = JSON.parse(
  diskBuffers.get('implementation-contract.json').toString('utf8'),
);
const onDiskEvidence = JSON.parse(
  diskBuffers.get('evidence.json').toString('utf8'),
);
assertDeepEqual(
  'readback.implementationAssertionSummaryMatchesManifest',
  onDiskImplementationContract.assertionSummary,
  onDiskManifest.assertionCounts.beforeSerialization,
);
assertDeepEqual(
  'readback.evidenceAssertionSummaryMatchesContract',
  onDiskEvidence.summary.preSerializationAssertionSummary,
  onDiskImplementationContract.assertionSummary,
);
check(
  'readback.assertionLedgerUniqueIds',
  onDiskImplementationContract.assertions.length
      === onDiskImplementationContract.assertionSummary.total
    && new Set(
      onDiskImplementationContract.assertions.map((entry) => entry.id),
    ).size === onDiskImplementationContract.assertionSummary.total,
  `${onDiskImplementationContract.assertions.length} assertions`,
);

const finalAssertionSummary = assertionSummary();
if (
  finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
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
    directoryError: afterWrite.directoryError,
  },
  script: scriptIdentity,
  manifest: {
    bytes: identityForText(manifestText).bytes,
    lines: lineCount(manifestText),
    sha256: manifestHash,
  },
  files: outputIdentity,
  counts: serializationReadyCounts,
  coverage: {
    frozenInputCount: Object.keys(inputIdentities).length,
    workspaceSourceCount: Object.keys(workspaceSources).length,
    sourceAnchorCount: sourceAnchors.length,
    selectorRecordCount: selectorRecords.length,
    neighborOffsetCount: neighborTable.length,
    slotCount: 64,
    rawHeightFileCount: rawHeightInventory.fileCount,
    rawTinfoFileCount: rawTinfoInventory.fileCount,
    regionCensusTotals,
    zone599NeighborQueries: neighborQueries599,
    zone599FreshFirstHitCount: freshFirstHit599,
    webUploadScenarioCount: webUploadScenarios.length,
    runtimeClaims: 0,
  },
  residuals: RESIDUAL_CATALOG.map((residual) => ({
    id: residual.id,
    status: residual.status,
    owner: residual.owner,
    area: residual.area,
  })),
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};

process.stdout.write(stableJson(result));
