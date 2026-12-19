import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  createClientTransformMatrix,
} from './environment-layout.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  classifyEnvironmentShapeVisibility,
  synthesizeRotatingParticleGeometry,
} from './environment-mesh.js';
import {
  collectSceneLods,
  parseNif,
  transformPoint,
} from './nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from '../scripts/grs.js';

export const RF_W060_SCHEMA =
  'gayax-rf-w060-building-terrain-state-qa-v1';
export const RF_W060_WORK_ITEM = 'RF-W060';
export const RF_W060_EVIDENCE_GRADE = 'C';
export const RF_W060_GAP_THRESHOLD_METERS = 3;
export const RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/rf-w060-building-terrain-state/report.json';
export const RF_W060_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);

const CLIENT_ROOT_RELATIVE = 'Gayax辉煌客户端/Gayax辉煌客户端';

export const RF_W060_DEFAULT_INPUT_PATHS_RELATIVE = Object.freeze({
  clientBinary: `${CLIENT_ROOT_RELATIVE}/gayax.bin`,
  buildingGrs: `${CLIENT_ROOT_RELATIVE}/Resource/TObjects/building.grs`,
  group0Grs: `${CLIENT_ROOT_RELATIVE}/Resource/TObjects/group0.grs`,
  objectsGrs: `${CLIENT_ROOT_RELATIVE}/Resource/TObjects/objects.grs`,
  specialsGrs: `${CLIENT_ROOT_RELATIVE}/Resource/TObjects/specials.grs`,
  environmentJson: 'gayax-web/imports/gayax-environment.json',
  terrainJson: 'gayax-web/imports/gayax-terrain.json',
});

export const RF_W060_FROZEN_INPUTS = Object.freeze({
  clientBinary: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.clientBinary,
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  buildingGrs: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.buildingGrs,
    bytes: 19_561_585,
    sha256:
      '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  }),
  group0Grs: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.group0Grs,
    bytes: 29_989,
    sha256:
      'cfd78770b3eb171ee6767337c361abd60b0cc6703c1ba2a2c5390eddab8876bb',
  }),
  objectsGrs: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.objectsGrs,
    bytes: 22_783_145,
    sha256:
      '7bf3cbb8476342d8ab8ef641a5c5829357a61df8f5e24733fbda717fdd4baf8d',
  }),
  specialsGrs: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.specialsGrs,
    bytes: 25_584_414,
    sha256:
      '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
  }),
  environmentJson: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.environmentJson,
    bytes: 61_480_786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  }),
  terrainJson: Object.freeze({
    relativePath: RF_W060_DEFAULT_INPUT_PATHS_RELATIVE.terrainJson,
    bytes: 231_287,
    sha256:
      '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  }),
});

export const RF_W060_BINARY_CONTRACT = Object.freeze({
  functions: Object.freeze([
    Object.freeze({
      name: 'FUN_00610620',
      virtualAddress: '0x00610620',
      bytes: 432,
      sha256:
        '298c925efc1df9a835fd409710c0e144865b903a04654cbe92247978f218a010',
    }),
    Object.freeze({
      name: 'FUN_00608900',
      virtualAddress: '0x00608900',
      bytes: 940,
      sha256:
        '562e9d2e60859e70d5bec537b9d3c311302d13c16a18df675b14e4a7f2a435b4',
    }),
    Object.freeze({
      name: 'FUN_00611010',
      virtualAddress: '0x00611010',
      bytes: 358,
      sha256:
        '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0',
    }),
  ]),
  directCallTargets: Object.freeze({
    '0x00610620': 'FUN_00610620',
    '0x00611010': 'FUN_00611010',
    '0x00611440': 'FUN_00611440',
  }),
});

export const RF_W060_EVIDENCE_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  evidenceGrade: RF_W060_EVIDENCE_GRADE,
  originalParityClaimed: false,
  productChangesApplied: false,
  productMutationAllowed: false,
  rawClientWebParityRule:
    'Raw client GOB/NIF SRT composition is compared with exported Web '
    + 'primitives and world matrices; this verifies static geometry/transform '
    + 'fidelity only and does not establish original runtime rendering.',
  terrainDecompositionRule:
    'Each grounding candidate is decomposed from the existing lowest-5%-band '
    + 'support rule into anchor elevation, mesh geometry offset and terrain '
    + 'rise terms; all quantities remain C-grade static screening evidence.',
  terrainScreenRule:
    'Footprint AABB grid and center-cut samples are deterministic static '
    + 'screens using authoritative bilinear terrain; they are not triangle '
    + 'contact tests or runtime defect proof.',
  stateBoundaryRule:
    'NIF state fields are reported only as parsed raw values. Missing default '
    + 'descriptor construction and missing Web export/consumption are static '
    + 'loss observations, not runtime semantics or visual defect proof.',
});

export const RF_W060_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed-read-only',
  passExitCode: 0,
  candidateFailExitCode: 1,
  inputErrorExitCode: 2,
  onMissingInput: 'exit 2 before writing; preserve any existing report',
  onHashMismatch: 'exit 2 before writing; preserve any existing report',
  onInvalidTerrainOrAsset:
    'exit 2 before writing; never substitute zero terrain or missing assets',
  onCandidatesOrResidual:
    'write the static FAIL report and exit 1; never alter product state',
  onUnresolvedDefaultPropertyChain:
    'keep absence/default semantics unresolved and fail closed; never infer '
    + 'default draw mode, cull mode or depth state',
  productMutationAllowed: false,
});

export const RF_W060_SELECTED_SCREENING_IDS = Object.freeze([
  '299:z201:69',
  '399:z301:159',
  '299:z204:1287',
  '399:z303:310',
  '399:z301:397',
  '199:z101:425',
  '299:z203:534',
  '399:z303:53',
  '399:z304:301',
  '499:z400:141',
  '399:z302:219',
  '399:z301:177',
]);

export const RF_W060_RAW_PARITY_REPRESENTATIVE_IDS = Object.freeze([
  '399:z301:574',
  '399:z302:253',
  '299:z201:1003',
  '199:z104:900',
  '399:z301:578',
]);
export const RF_W060_SELECTED_DETAIL_LIMIT = 20;
export const RF_W060_SCREEN_GRID_SIZE = 9;
export const RF_W060_SCREEN_CUT_STEP_COUNT = 17;

const INPUT_KEYS = Object.freeze([
  'clientBinary',
  'buildingGrs',
  'group0Grs',
  'objectsGrs',
  'specialsGrs',
  'environmentJson',
  'terrainJson',
]);
const ZONE_SET = new Set(RF_W060_ZONE_IDS);
const PACKAGE_KEYS = Object.freeze([
  'group0',
  'objects',
  'building',
  'specials',
]);
const GROUP_TABLE_SPECS = Object.freeze([
  Object.freeze({ key: 'group0', entry: '/group0.txt' }),
  Object.freeze({ key: 'objects', entry: '/objects.txt' }),
  Object.freeze({ key: 'building', entry: '/building.txt' }),
  Object.freeze({ key: 'specials', entry: '/specials.txt' }),
]);
const MODEL_TYPE_TO_PACKAGE = new Map([
  [2, 'building'],
  [3, 'objects'],
  [4, 'specials'],
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function finiteNumber(value) {
  return Number.isFinite(value);
}

function round(value, digits = 6) {
  if (!finiteNumber(value)) return null;
  const factor = 10 ** digits;
  const result = Math.round(value * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
}

function addCount(target, key) {
  const normalized = String(key);
  target[normalized] = (target[normalized] ?? 0) + 1;
}

function sortedCounts(object) {
  return Object.fromEntries(
    Object.entries(object ?? {}).sort(([left], [right]) => (
      left.localeCompare(right, undefined, { numeric: true })
    )),
  );
}

function percentile(sorted, fraction) {
  if (sorted.length === 0) return null;
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  const weight = position - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function numericSummary(values, digits = 6) {
  const sorted = values
    .filter((value) => finiteNumber(value))
    .sort((left, right) => left - right);
  if (sorted.length === 0) return null;
  const sum = sorted.reduce((total, value) => total + value, 0);
  return {
    count: sorted.length,
    min: round(sorted[0], digits),
    p05: round(percentile(sorted, 0.05), digits),
    p25: round(percentile(sorted, 0.25), digits),
    median: round(percentile(sorted, 0.5), digits),
    p75: round(percentile(sorted, 0.75), digits),
    p95: round(percentile(sorted, 0.95), digits),
    max: round(sorted[sorted.length - 1], digits),
    mean: round(sum / sorted.length, digits),
  };
}

function inputError(message, details = {}) {
  const error = new Error(message);
  error.code = 'RF_W060_INPUT_ERROR';
  error.details = details;
  return error;
}

function validateFrozenBuffer(key, actualBytes, actualSha256) {
  const expected = RF_W060_FROZEN_INPUTS[key];
  if (!expected) {
    throw inputError(`unknown or unread frozen input: ${key}`);
  }
  if (actualBytes !== expected.bytes) {
    throw inputError(`frozen input byte size mismatch: ${key}`, {
      path: expected.relativePath,
      expectedBytes: expected.bytes,
      actualBytes,
    });
  }
  if (actualSha256 !== expected.sha256) {
    throw inputError(`frozen input sha256 mismatch: ${key}`, {
      path: expected.relativePath,
      expectedSha256: expected.sha256,
      actualSha256,
    });
  }
  return {
    key,
    path: expected.relativePath,
    expectedBytes: expected.bytes,
    actualBytes,
    expectedSha256: expected.sha256,
    actualSha256,
    bytesMatched: true,
    sha256Matched: true,
  };
}

function readFrozenInput(key, resolvedPath) {
  let stat;
  try {
    stat = fs.lstatSync(resolvedPath);
  } catch (error) {
    throw inputError(`frozen input not found: ${key}`, {
      path: resolvedPath,
      cause: error?.code ?? error?.message ?? String(error),
    });
  }
  if (stat.isSymbolicLink()) {
    throw inputError(`frozen input must not be a symlink: ${key}`, {
      path: resolvedPath,
    });
  }
  if (!stat.isFile()) {
    throw inputError(`frozen input is not a regular file: ${key}`, {
      path: resolvedPath,
    });
  }
  let bytes;
  try {
    bytes = fs.readFileSync(resolvedPath);
  } catch (error) {
    throw inputError(`frozen input could not be read: ${key}`, {
      path: resolvedPath,
      cause: error?.code ?? error?.message ?? String(error),
    });
  }
  const metadata = validateFrozenBuffer(
    key,
    bytes.length,
    sha256(bytes),
  );
  return { bytes, metadata };
}

function parseJsonFrozenInput(key, bytes) {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw inputError(`frozen JSON input is malformed: ${key}`, {
      cause: error?.message ?? String(error),
    });
  }
}

function resolveInputPaths(repoRoot, overridePaths = {}) {
  const paths = {};
  for (const key of INPUT_KEYS) {
    const candidate = overridePaths?.[key];
    paths[key] = path.resolve(
      candidate
        ?? path.join(
          repoRoot,
          ...RF_W060_DEFAULT_INPUT_PATHS_RELATIVE[key].split('/'),
        ),
    );
  }
  return paths;
}

function validateTerrainHeightFiles(terrainArchive, webRoot) {
  if (
    !terrainArchive
    || terrainArchive.schema !== 1
    || !Array.isArray(terrainArchive.zones)
  ) {
    throw inputError('terrain archive shape is invalid');
  }
  const byZone = new Map(
    terrainArchive.zones.map((zone) => [String(zone?.id ?? ''), zone]),
  );
  const files = [];
  for (const zoneId of RF_W060_ZONE_IDS) {
    const terrain = byZone.get(zoneId);
    if (!terrain) {
      throw inputError(`terrain zone missing: ${zoneId}`);
    }
    if (
      terrain.source !== 'server-zoned'
      || !Number.isInteger(terrain.width)
      || !Number.isInteger(terrain.height)
      || typeof terrain.heightFile !== 'string'
    ) {
      throw inputError(`terrain metadata invalid: ${zoneId}`);
    }
    const heightPath = path.resolve(webRoot, terrain.heightFile);
    let stat;
    try {
      stat = fs.statSync(heightPath);
    } catch (error) {
      throw inputError(`terrain height file missing: ${zoneId}`, {
        path: terrain.heightFile,
        cause: error?.code ?? error?.message ?? String(error),
      });
    }
    const expectedBytes = (terrain.width + 1) * (terrain.height + 1) * 2;
    if (!stat.isFile() || stat.size !== expectedBytes) {
      throw inputError(`terrain height file size mismatch: ${zoneId}`, {
        path: terrain.heightFile,
        expectedBytes,
        actualBytes: stat.size,
        isFile: stat.isFile(),
      });
    }
    files.push({
      zoneId,
      path: terrain.heightFile.replaceAll('\\', '/'),
      bytes: stat.size,
      expectedBytes,
    });
  }
  return files;
}

function createPackageMap(packageFiles, metadataByKey) {
  const packages = new Map();
  for (const packageKey of PACKAGE_KEYS) {
    const buffer = packageFiles[packageKey];
    let index;
    try {
      index = readGrsIndex(buffer);
    } catch (error) {
      throw inputError(`GRS index invalid: ${packageKey}`, {
        cause: error?.message ?? String(error),
      });
    }
    const metadata = metadataByKey[packageKey];
    packages.set(packageKey, {
      key: packageKey,
      buffer,
      index,
      path: metadata.path,
      bytes: metadata.actualBytes,
      sha256: metadata.actualSha256,
    });
  }
  return packages;
}

async function loadRequiredModules(webRoot) {
  const moduleUrl = (relativePath) => pathToFileURL(
    path.join(webRoot, relativePath),
  ).href;
  let modules;
  try {
    modules = await Promise.all([
      import(moduleUrl('src/building-grounding-qa.js')),
      import(moduleUrl('src/environment-assets.js')),
      import(moduleUrl('src/terrain-height.js')),
      import(moduleUrl('public/character-mesh-format.js')),
      import(moduleUrl('public/world-renderer.js')),
    ]);
  } catch (cause) {
    throw inputError('required W060 QA modules could not be loaded', {
      cause: cause?.message ?? String(cause),
    });
  }
  const [
    buildingGroundingModule,
    environmentAssetsModule,
    terrainHeightModule,
    characterMeshFormatModule,
    worldRendererModule,
  ] = modules;
  const required = [
    ['collectBuildingGroundingAudits', buildingGroundingModule],
    ['getEnvironmentAssetArchive', environmentAssetsModule],
    ['getEnvironmentMeshPackage', environmentAssetsModule],
    ['getEnvironmentSceneLayout', environmentAssetsModule],
    ['getTerrainHeightSampler', terrainHeightModule],
    ['decodePrimitiveGeometry', characterMeshFormatModule],
    ['buildEnvironmentModelMatrix', worldRendererModule],
  ];
  for (const [name, module] of required) {
    if (typeof module?.[name] !== 'function') {
      throw inputError(`required W060 module function missing: ${name}`);
    }
  }
  return {
    collectBuildingGroundingAudits:
      buildingGroundingModule.collectBuildingGroundingAudits,
    getEnvironmentAssetArchive:
      environmentAssetsModule.getEnvironmentAssetArchive,
    getEnvironmentMeshPackage:
      environmentAssetsModule.getEnvironmentMeshPackage,
    getEnvironmentSceneLayout:
      environmentAssetsModule.getEnvironmentSceneLayout,
    getTerrainHeightSampler:
      terrainHeightModule.getTerrainHeightSampler,
    decodePrimitiveGeometry:
      characterMeshFormatModule.decodePrimitiveGeometry,
    buildEnvironmentModelMatrix:
      worldRendererModule.buildEnvironmentModelMatrix,
  };
}

export async function loadLiveRfW060Inputs({
  paths = {},
  repoRoot = process.cwd(),
  webRoot = null,
  generatedAt = null,
} = {}) {
  const resolvedRepoRoot = path.resolve(repoRoot);
  const resolvedWebRoot = path.resolve(
    webRoot ?? path.join(resolvedRepoRoot, 'gayax-web'),
  );
  const resolvedPaths = resolveInputPaths(resolvedRepoRoot, paths);
  const files = {};
  const inputMetadata = {};
  for (const key of INPUT_KEYS) {
    const read = readFrozenInput(key, resolvedPaths[key]);
    files[key] = read.bytes;
    inputMetadata[key] = read.metadata;
  }

  const environmentArchive = parseJsonFrozenInput(
    'environmentJson',
    files.environmentJson,
  );
  const terrainArchive = parseJsonFrozenInput(
    'terrainJson',
    files.terrainJson,
  );
  if (
    !environmentArchive
    || environmentArchive.schema !== 1
    || !Array.isArray(environmentArchive.groups)
    || !Array.isArray(environmentArchive.assets)
    || !environmentArchive.layoutsByZone
  ) {
    throw inputError('environment archive shape is invalid');
  }
  const terrainHeightFiles = validateTerrainHeightFiles(
    terrainArchive,
    resolvedWebRoot,
  );
  const metadataByPackage = {
    group0: inputMetadata.group0Grs,
    objects: inputMetadata.objectsGrs,
    building: inputMetadata.buildingGrs,
    specials: inputMetadata.specialsGrs,
  };
  const packages = createPackageMap(
    {
      group0: files.group0Grs,
      objects: files.objectsGrs,
      building: files.buildingGrs,
      specials: files.specialsGrs,
    },
    metadataByPackage,
  );
  const modules = await loadRequiredModules(resolvedWebRoot);

  let buildingAudits;
  try {
    buildingAudits = modules.collectBuildingGroundingAudits({
      zoneIds: RF_W060_ZONE_IDS,
    });
  } catch (cause) {
    throw inputError('direct building grounding audit recomputation failed', {
      cause: cause?.message ?? String(cause),
    });
  }
  let rawCandidateCount = 0;
  for (const zoneId of RF_W060_ZONE_IDS) {
    const zone = buildingAudits?.[zoneId];
    const candidates = zone?.audit?.groundingMismatchCandidates;
    if (
      !zone
      || !zone.layout
      || !zone.audit
      || !Array.isArray(candidates)
    ) {
      throw inputError(`building grounding audit missing: ${zoneId}`);
    }
    if (
      zone.audit.groundingMismatchCandidateCount !== candidates.length
    ) {
      throw inputError(
        `building grounding candidate count mismatch: ${zoneId}`,
        {
          declared: zone.audit.groundingMismatchCandidateCount,
          rows: candidates.length,
        },
      );
    }
    rawCandidateCount += candidates.length;
  }
  if (rawCandidateCount <= 0) {
    throw inputError('direct building grounding recomputation returned zero candidates');
  }

  return {
    schema: RF_W060_SCHEMA,
    generatedAt,
    repoRoot: resolvedRepoRoot,
    webRoot: resolvedWebRoot,
    paths: resolvedPaths,
    files,
    inputMetadata: {
      files: INPUT_KEYS.map((key) => inputMetadata[key]),
      allFrozenHashesMatched: INPUT_KEYS.every(
        (key) => inputMetadata[key].sha256Matched,
      ),
      terrainHeightFiles,
    },
    environmentArchive,
    terrainArchive,
    packages,
    buildingAudits,
    rawCandidateCount,
    modules,
  };
}

function hex32(value) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`;
}

function parsePe32(buffer) {
  if (
    buffer.length < 0x40
    || buffer.subarray(0, 2).toString('latin1') !== 'MZ'
  ) {
    throw new Error('binary is not an MZ executable');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (
    peOffset + 24 > buffer.length
    || buffer.subarray(peOffset, peOffset + 4).toString('latin1') !== 'PE\0\0'
  ) {
    throw new Error('binary PE signature missing');
  }
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalOffset);
  if (magic !== 0x10b) {
    throw new Error(`binary optional header is not PE32: 0x${magic.toString(16)}`);
  }
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionTable = optionalOffset + optionalSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    if (offset + 40 > buffer.length) {
      throw new Error('binary PE section table truncated');
    }
    sections.push({
      name: buffer.subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0+$/g, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return { peOffset, imageBase, sections };
}

function virtualAddressToFileOffset(pe, virtualAddress) {
  const rva = virtualAddress - pe.imageBase;
  for (const section of pe.sections) {
    const span = Math.max(section.virtualSize, section.rawSize);
    if (
      rva >= section.virtualAddress
      && rva < section.virtualAddress + span
    ) {
      const delta = rva - section.virtualAddress;
      if (delta >= section.rawSize) {
        throw new Error(`virtual address is not file-backed: ${hex32(virtualAddress)}`);
      }
      return section.rawPointer + delta;
    }
  }
  throw new Error(`virtual address outside PE sections: ${hex32(virtualAddress)}`);
}

function findDirectRelativeCalls(buffer, pe, targets) {
  const targetSet = new Set(
    targets.map((target) => Number(target) >>> 0),
  );
  const sites = new Map(
    targets.map((target) => [Number(target) >>> 0, []]),
  );
  for (const section of pe.sections) {
    if (section.name !== '.text') continue;
    const rawEnd = Math.min(
      buffer.length,
      section.rawPointer + section.rawSize,
    );
    for (
      let fileOffset = section.rawPointer;
      fileOffset + 5 <= rawEnd;
      fileOffset += 1
    ) {
      if (buffer[fileOffset] !== 0xe8) continue;
      const relative = buffer.readInt32LE(fileOffset + 1);
      const siteVa = pe.imageBase
        + section.virtualAddress
        + (fileOffset - section.rawPointer);
      const target = (siteVa + 5 + relative) >>> 0;
      if (!targetSet.has(target)) continue;
      sites.get(target).push({
        siteVirtualAddress: hex32(siteVa),
        targetVirtualAddress: hex32(target),
        bytes: buffer.subarray(fileOffset, fileOffset + 5).toString('hex'),
      });
    }
  }
  return Object.fromEntries(
    targets.map((target) => [
      hex32(target),
      sites.get(Number(target) >>> 0),
    ]),
  );
}

export function analyzeRfW060BinaryStateContract(binaryBuffer) {
  const pe = parsePe32(binaryBuffer);
  const functions = RF_W060_BINARY_CONTRACT.functions.map((expected) => {
    const virtualAddress = Number.parseInt(expected.virtualAddress, 16);
    const fileOffset = virtualAddressToFileOffset(pe, virtualAddress);
    if (fileOffset + expected.bytes > binaryBuffer.length) {
      throw new Error(`function span truncated: ${expected.name}`);
    }
    const span = binaryBuffer.subarray(
      fileOffset,
      fileOffset + expected.bytes,
    );
    const actualSha256 = sha256(span);
    return {
      name: expected.name,
      virtualAddress: expected.virtualAddress,
      fileOffset: `0x${fileOffset.toString(16)}`,
      bytes: expected.bytes,
      sha256: actualSha256,
      expectedSha256: expected.sha256,
      hashMatched: actualSha256 === expected.sha256,
    };
  });
  const directCallTargets = Object.keys(
    RF_W060_BINARY_CONTRACT.directCallTargets,
  ).map((address) => Number.parseInt(address, 16));
  const directCalls = findDirectRelativeCalls(
    binaryBuffer,
    pe,
    directCallTargets,
  );
  const observedWrites = [
    {
      address: '0x00610423',
      functionName: 'FUN_006101a0',
      instruction: 'mov dword ptr [ebp+0x1c8], 8',
      expectedBytes: 'c785c801000008000000',
      literalValue: 8,
    },
    {
      address: '0x00611d7b',
      functionName: 'FUN_00611440',
      instruction: 'mov dword ptr [esi+0x1c8], ebp',
      expectedBytes: '89aec8010000',
      staticTraceObservedEbpValue: 1,
    },
  ].map((entry) => {
    const virtualAddress = Number.parseInt(entry.address, 16);
    const fileOffset = virtualAddressToFileOffset(pe, virtualAddress);
    const actualBytes = binaryBuffer.subarray(
      fileOffset,
      fileOffset + entry.expectedBytes.length / 2,
    ).toString('hex');
    return {
      ...entry,
      actualBytes,
      bytesMatched: actualBytes === entry.expectedBytes,
    };
  });
  const expectedCallSites = {
    '0x00610620': [
      '0x00606da8',
      '0x00607bf7',
      '0x0060833e',
      '0x006089db',
      '0x00608d9a',
    ],
    '0x00611010': ['0x006107a1'],
    '0x00611440': ['0x00611240'],
  };
  const callSiteListsMatch = Object.entries(expectedCallSites).every(
    ([target, expected]) => {
      const actual = (directCalls[target] ?? [])
        .map((entry) => entry.siteVirtualAddress)
        .sort();
      return JSON.stringify(actual) === JSON.stringify(expected);
    },
  );

  return {
    source: {
      path: RF_W060_FROZEN_INPUTS.clientBinary.relativePath,
      bytes: binaryBuffer.length,
      sha256: sha256(binaryBuffer),
      pe32: true,
      imageBase: `0x${pe.imageBase.toString(16)}`,
    },
    functions,
    directCalls,
    expectedCallSites,
    callSiteListsMatch,
    observedWrites,
    concreteReads: [
      {
        functionName: 'FUN_00610620',
        observation: 'reads the object descriptor through state+0x34',
      },
      {
        functionName: 'FUN_00610620',
        observation:
          'reads flags at descriptor+0x14 and indexes the ZFUNC table at '
          + 'descriptor+0x18; when the test bit is clear it forces literal 8',
      },
      {
        functionName: 'FUN_00610620',
        observation:
          'reads stencil enable at renderer+0x11fc; when the test bit is '
          + 'clear it forces raw 0',
      },
      {
        functionName: 'FUN_00611010',
        observation:
          'dereferences object+0x18 through object+0x34 without an observed '
          + 'null guard',
      },
      {
        functionName: 'FUN_00608900',
        observation:
          'passes *(renderer+0x0c) to FUN_00610620; it is not a raw packet '
          + 'argument',
      },
    ],
    defaultDescriptorChain: {
      status: 'unresolved',
      requiredResolution:
        'Identify the concrete renderer object received by FUN_00610620 and '
        + 'which initializer owns its +0x1c8 table before deriving defaults.',
      conflictingWrites:
        'FUN_006101a0 writes 8 to +0x1c8, while FUN_00611440 writes EBP '
        + '(observed as 1 in the static trace) to +0x1c8 on a potentially '
        + 'different object; receiver identity is unresolved.',
      notProven: [
        'default drawMode=0',
        'default cull mode raw value 2',
        'default depth test enabled/disabled',
        'default depth write enabled/disabled',
        'default depth function code',
      ],
    },
    gates: {
      functionHashesMatch: functions.every((entry) => entry.hashMatched),
      writeBytesMatch: observedWrites.every((entry) => entry.bytesMatched),
      callSiteListsMatch,
      defaultDescriptorChainResolved: false,
      runtimeSemanticsClaimed: false,
    },
  };
}

function basename(name) {
  return String(name).replaceAll('\\', '/').split('/').pop() ?? '';
}

function normalizedName(name) {
  return basename(name).trim().toLowerCase();
}

function parseReferenceTable(buffer) {
  const records = [];
  for (const rawLine of buffer.toString('utf8').replaceAll('\r\n', '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) continue;
    records.push({
      id: Number(match[1]),
      entryName: match[2],
      qualifier: match[3]?.trim() || null,
    });
  }
  return records;
}

function parseGob(buffer) {
  if (buffer.length % 28 !== 0) {
    throw new Error(`GOB byte length ${buffer.length} is not a multiple of 28`);
  }
  const records = [];
  for (let offset = 0; offset < buffer.length; offset += 28) {
    records.push({
      componentIndex: offset / 28,
      type: buffer.readUInt16LE(offset),
      pad: buffer.readUInt16LE(offset + 2),
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
      raw: {
        x: buffer.readFloatLE(offset + 8),
        y: buffer.readFloatLE(offset + 12),
        z: buffer.readFloatLE(offset + 16),
        yaw: buffer.readFloatLE(offset + 20),
        scale: buffer.readFloatLE(offset + 24),
      },
    });
  }
  return records;
}

function rawEntry(pkg, name, keyStream) {
  const wanted = normalizedName(name);
  const entries = pkg.index.entries.filter(
    (entry) => normalizedName(entry.name) === wanted,
  );
  if (entries.length !== 1) {
    throw new Error(
      `${pkg.key}: expected one entry for ${name}, found ${entries.length}`,
    );
  }
  const entry = entries[0];
  const slice = pkg.buffer.subarray(entry.offset, entry.offset + entry.size);
  const decoded = decodeGrsResource(
    pkg.buffer,
    pkg.index,
    entry,
    keyStream,
  );
  if (!slice.equals(decoded)) {
    throw new Error(
      `${pkg.key}: raw slice differs from decodeGrsResource for ${name}`,
    );
  }
  return { entry, bytes: decoded };
}

function subtractVec(left, right) {
  return left.map((value, index) => value - right[index]);
}

function addVec(left, right) {
  return left.map((value, index) => value + right[index]);
}

function scaleVec(vector, scalar) {
  return vector.map((value) => value * scalar);
}

function rotateVec(rotation, vector) {
  const [x, y, z] = vector;
  return [
    rotation[0] * x + rotation[1] * y + rotation[2] * z,
    rotation[3] * x + rotation[4] * y + rotation[5] * z,
    rotation[6] * x + rotation[7] * y + rotation[8] * z,
  ];
}

function multiplyMatrices3(left, right) {
  const result = new Array(9);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      let sum = 0;
      for (let inner = 0; inner < 3; inner += 1) {
        sum += left[row * 3 + inner] * right[inner * 3 + column];
      }
      result[row * 3 + column] = sum;
    }
  }
  return result;
}

function rawClientRotation(yaw, flags) {
  const cosine = Math.cos(yaw);
  const sine = Math.sin(yaw);
  const yawRotation = [
    cosine, sine, 0,
    -sine, cosine, 0,
    0, 0, 1,
  ];
  if (flags === 0) return yawRotation;
  const quarterTurns = (flags & 0xff) % 4;
  const axisCosine = quarterTurns === 0
    ? 1
    : quarterTurns === 2
      ? -1
      : 0;
  const axisSine = quarterTurns === 1
    ? 1
    : quarterTurns === 3
      ? -1
      : 0;
  const axisRotation = (flags & 0x8000) === 0
    ? [
      1, 0, 0,
      0, axisCosine, axisSine,
      0, -axisSine, axisCosine,
    ]
    : [
      axisCosine, 0, -axisSine,
      0, 1, 0,
      axisSine, 0, axisCosine,
    ];
  return multiplyMatrices3(yawRotation, axisRotation);
}

function srtFromRaw(yaw, flags, translation, scale) {
  const resolvedScale = Math.abs(Number(scale)) || 1;
  return {
    rotation: rawClientRotation(Number(yaw) || 0, Number(flags) & 0xffff),
    translation: translation.map(Number),
    scale: resolvedScale,
  };
}

function srtFromNifBlock(block) {
  return {
    rotation: [...block.rotation],
    translation: [...block.translation],
    scale: block.scale,
  };
}

function identitySrt() {
  return {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    translation: [0, 0, 0],
    scale: 1,
  };
}

function composeClientSrt(parent, local) {
  if (!parent) {
    return {
      rotation: [...local.rotation],
      translation: [...local.translation],
      scale: local.scale,
    };
  }
  return {
    rotation: multiplyMatrices3(parent.rotation, local.rotation),
    translation: addVec(
      scaleVec(rotateVec(parent.rotation, local.translation), parent.scale),
      parent.translation,
    ),
    scale: local.scale * parent.scale,
  };
}

function composeWrongRotationOrder(parent, local) {
  if (!parent) {
    return {
      rotation: [...local.rotation],
      translation: [...local.translation],
      scale: local.scale,
    };
  }
  return {
    rotation: multiplyMatrices3(local.rotation, parent.rotation),
    translation: addVec(
      scaleVec(rotateVec(parent.rotation, local.translation), parent.scale),
      parent.translation,
    ),
    scale: local.scale * parent.scale,
  };
}

function composeUnscaledChildTranslation(parent, local) {
  if (!parent) {
    return {
      rotation: [...local.rotation],
      translation: [...local.translation],
      scale: local.scale,
    };
  }
  return {
    rotation: multiplyMatrices3(parent.rotation, local.rotation),
    translation: addVec(
      rotateVec(parent.rotation, local.translation),
      parent.translation,
    ),
    scale: local.scale * parent.scale,
  };
}

function applySrt(srt, point) {
  const scaled = scaleVec(point, srt.scale);
  return addVec(rotateVec(srt.rotation, scaled), srt.translation);
}

function clientToWebWorld(point, bounds) {
  return [
    point[0] / 20 - bounds.minX,
    point[2] / 20,
    point[1] / 20 - bounds.minY,
  ];
}

function applyWebModelMatrix(matrix, point) {
  const [x, y, z] = point;
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

function resolveShapeTextureFile(shape) {
  const baseFile = shape.textureInfo?.base?.file ?? null;
  if (baseFile?.pngFileName) return baseFile;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function resolveMaterialColor(material) {
  if (!material || typeof material !== 'object') return null;
  const source = Array.isArray(material.diffuse) && material.diffuse.length >= 3
    ? material.diffuse
    : Array.isArray(material.ambient) && material.ambient.length >= 3
      ? material.ambient
      : null;
  if (!source) return null;
  const color = source.slice(0, 3).map(Number);
  if (color.some((value) => !finiteNumber(value))) return null;
  return color;
}

function rawVisibleVertices(shape) {
  if (classifyEnvironmentShapeVisibility(shape)) return null;
  const texture = resolveShapeTextureFile(shape);
  if (!texture && !resolveMaterialColor(shape.material)) return null;
  let geometry = shape.geometry;
  let synthesizedParticle = false;
  if (geometry?.particleSystem?.kind === 'rotating-particles') {
    geometry = synthesizeRotatingParticleGeometry(geometry);
    if (!geometry) return null;
    synthesizedParticle = true;
  }
  const invalid = new Set(geometry.invalidPositionVertexIndices ?? []);
  const uvIndex = shape.textureInfo?.base?.uvSet ?? 0;
  const uvSet = geometry.uvSets?.[uvIndex] ?? geometry.uvSets?.[0] ?? null;
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !finiteNumber(geometry.normals[offset])
        || !finiteNumber(geometry.normals[offset + 1])
        || !finiteNumber(geometry.normals[offset + 2])
      ) {
        invalid.add(vertex);
      }
    }
    if (uvSet) {
      const offset = vertex * 2;
      if (
        !finiteNumber(uvSet[offset])
        || !finiteNumber(uvSet[offset + 1])
      ) {
        invalid.add(vertex);
      }
    }
  }
  const keptTriangleIndices = [];
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const offset = triangle * 3;
    const a = geometry.indices[offset];
    const b = geometry.indices[offset + 1];
    const c = geometry.indices[offset + 2];
    if (invalid.has(a) || invalid.has(b) || invalid.has(c)) continue;
    keptTriangleIndices.push(a, b, c);
  }
  if (keptTriangleIndices.length === 0) return null;
  const used = new Set(keptTriangleIndices);
  const vertices = [];
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (!used.has(vertex) || invalid.has(vertex)) continue;
    const offset = vertex * 3;
    vertices.push([
      geometry.positions[offset],
      geometry.positions[offset + 1],
      geometry.positions[offset + 2],
    ]);
  }
  return {
    vertices,
    triangleCount: keptTriangleIndices.length / 3,
    synthesizedParticle,
  };
}

function rawShapeSrt(shape, blocks) {
  let world = identitySrt();
  for (const ancestor of shape.ancestorNodes ?? []) {
    const block = blocks[ancestor.blockIndex];
    world = composeClientSrt(world, srtFromNifBlock(block));
  }
  const shapeBlock = blocks[shape.blockIndex];
  world = composeClientSrt(world, srtFromNifBlock(shapeBlock));
  return world;
}

function emptyStateCensus() {
  return {
    lookups: 0,
    totalShapes: 0,
    appCulledShapes: 0,
    collisionBranchShapes: 0,
    visibleShapes: 0,
    exportedShapes: 0,
    visibleExplicitStencil: 0,
    visibleMissingStencil: 0,
    visibleWithZBuffer: 0,
    visibleMissingZBuffer: 0,
    rotatingParticleShapes: 0,
    synthesizedParticleShapes: 0,
    stencilStates: {},
    zBufferFlags: {},
    zBufferFunctions: {},
  };
}

function addStateCensus(target, source, lookups = 0) {
  target.lookups += lookups;
  for (const key of [
    'totalShapes',
    'appCulledShapes',
    'collisionBranchShapes',
    'visibleShapes',
    'exportedShapes',
    'visibleExplicitStencil',
    'visibleMissingStencil',
    'visibleWithZBuffer',
    'visibleMissingZBuffer',
    'rotatingParticleShapes',
    'synthesizedParticleShapes',
  ]) {
    target[key] += source[key] ?? 0;
  }
  for (const [stateKey, count] of Object.entries(source.stencilStates ?? {})) {
    target.stencilStates[stateKey] =
      (target.stencilStates[stateKey] ?? 0) + count;
  }
  for (const [flag, count] of Object.entries(source.zBufferFlags ?? {})) {
    target.zBufferFlags[flag] =
      (target.zBufferFlags[flag] ?? 0) + count;
  }
  for (const [functionCode, count] of Object.entries(
    source.zBufferFunctions ?? {},
  )) {
    target.zBufferFunctions[functionCode] =
      (target.zBufferFunctions[functionCode] ?? 0) + count;
  }
}

function parseRawModel(rawModel, cache) {
  const cacheKey = `${rawModel.packageKey}:${normalizedName(
    rawModel.entry.name,
  )}`;
  if (cache.parsedModels.has(cacheKey)) {
    return cache.parsedModels.get(cacheKey);
  }
  const parsed = parseNif(rawModel.bytes, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const rootBlock = parsed.blocks[parsed.rootIndex ?? 0];
  const rootTransform = srtFromNifBlock(rootBlock);
  const identity = identitySrt();
  const rootIsIdentity =
    rootTransform.rotation.every(
      (value, index) => value === identity.rotation[index],
    )
    && rootTransform.translation.every(
      (value, index) => value === identity.translation[index],
    )
    && rootTransform.scale === 1;
  const sceneLods = collectSceneLods(parsed);
  const selectedLod = sceneLods[0];
  if (!selectedLod) {
    throw new Error(`raw NIF has no selected LOD: ${rawModel.entry.name}`);
  }
  const census = emptyStateCensus();
  const rawShapes = [];
  for (const shape of selectedLod.shapes) {
    census.totalShapes += 1;
    const visibilityReason = classifyEnvironmentShapeVisibility(shape);
    if (visibilityReason === 'ni-av-object-app-culled') {
      census.appCulledShapes += 1;
      continue;
    }
    if (visibilityReason === 'collision-branch-name') {
      census.collisionBranchShapes += 1;
      continue;
    }
    census.visibleShapes += 1;
    if (shape.stencil) {
      census.visibleExplicitStencil += 1;
      addCount(
        census.stencilStates,
        `enabled=${shape.stencil.enabled === true}|drawMode=${
          shape.stencil.drawMode
        }|flags=${shape.stencil.flags}`,
      );
    } else {
      census.visibleMissingStencil += 1;
    }
    if (shape.zBuffer) {
      census.visibleWithZBuffer += 1;
      addCount(census.zBufferFlags, shape.zBuffer.flags);
      addCount(census.zBufferFunctions, shape.zBuffer.function);
    } else {
      census.visibleMissingZBuffer += 1;
    }
    if (shape.geometry?.particleSystem?.kind === 'rotating-particles') {
      census.rotatingParticleShapes += 1;
    }
    const visible = rawVisibleVertices(shape);
    if (!visible) continue;
    if (visible.synthesizedParticle) {
      census.synthesizedParticleShapes += 1;
    }
    rawShapes.push({
      blockIndex: shape.blockIndex,
      name: shape.name,
      vertices: visible.vertices,
      triangleCount: visible.triangleCount,
      shapeSrt: rawShapeSrt(shape, parsed.blocks),
      synthesizedParticle: visible.synthesizedParticle,
      webWorldMatrix: shape.worldMatrix,
    });
  }
  census.exportedShapes = rawShapes.length;
  const result = {
    parsed,
    selectedLod,
    rawShapes,
    rootIsIdentity,
    census,
  };
  cache.parsedModels.set(cacheKey, result);
  return result;
}

function inspectStaticExportAndConsumerSources(webRoot, lookupCensus, exportStats) {
  const environmentMeshPath = path.join(webRoot, 'src', 'environment-mesh.js');
  const rendererPath = path.join(webRoot, 'public', 'world-renderer.js');
  const environmentMeshSource = fs.readFileSync(environmentMeshPath, 'utf8');
  const rendererSource = fs.readFileSync(rendererPath, 'utf8');
  const lineNumbers = (source, pattern) => {
    const matches = [];
    const lines = source.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      if (pattern.test(lines[index])) matches.push(index + 1);
    }
    return matches;
  };
  const functionText = (source, functionName) => {
    const start = source.indexOf(`  function ${functionName}(`);
    if (start < 0) return '';
    const end = source.indexOf('\n  function ', start + 1);
    return end < 0 ? source.slice(start) : source.slice(start, end);
  };
  const drawEnvironmentText = [
    functionText(rendererSource, 'drawSceneModelOpaque'),
    functionText(rendererSource, 'drawSceneModelBlended'),
    functionText(rendererSource, 'drawEnvironment'),
    functionText(rendererSource, 'drawEnvironmentBlendedPass'),
  ].join('\n');
  const drawTerrainText = functionText(rendererSource, 'drawTerrain');
  const hardcodedDoubleSidedLines = lineNumbers(
    environmentMeshSource,
    /doubleSided:\s*true/,
  );
  const environmentStateTokenLines = lineNumbers(
    environmentMeshSource,
    /\b(?:stencil|zBuffer|drawMode|cullMode)\b/,
  );
  return {
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: RF_W060_EVIDENCE_GRADE,
    inspectedSources: [
      {
        path: 'gayax-web/src/environment-mesh.js',
        bytes: Buffer.byteLength(environmentMeshSource),
        sha256: sha256(Buffer.from(environmentMeshSource)),
      },
      {
        path: 'gayax-web/public/world-renderer.js',
        bytes: Buffer.byteLength(rendererSource),
        sha256: sha256(Buffer.from(rendererSource)),
      },
    ],
    export: {
      groupAssetCount: exportStats.groupAssetCount,
      exportedPrimitiveCount: exportStats.primitiveCount,
      exportedMaterialCount: exportStats.materialCount,
      exportedVertexCount: exportStats.vertexCount,
      allPrimitivesDoubleSided: exportStats.allPrimitivesDoubleSided,
      allMaterialsDoubleSided: exportStats.allMaterialsDoubleSided,
      primitivesWithStencilField: exportStats.stateFieldCounts.stencil,
      primitivesWithZBufferField: exportStats.stateFieldCounts.zBuffer,
      primitivesWithDrawModeField: exportStats.stateFieldCounts.drawMode,
      primitivesWithCullModeField: exportStats.stateFieldCounts.cullMode,
      hardcodedDoubleSidedLineNumbers: hardcodedDoubleSidedLines,
      environmentMeshStateTokenLineNumbers: environmentStateTokenLines,
      rawVisibleShapes: lookupCensus.visibleShapes,
      rawExplicitVisibleStencilShapes: lookupCensus.visibleExplicitStencil,
      rawVisibleShapesWithZBuffer: lookupCensus.visibleWithZBuffer,
      exportVisibleShapeCountMatchesRaw:
        exportStats.primitiveCount === lookupCensus.visibleShapes,
    },
    consumer: {
      environmentPathDisablesCullFace:
        /gl\.disable\(gl\.CULL_FACE\)/.test(drawEnvironmentText),
      terrainPathDisablesCullFace:
        /gl\.disable\(gl\.CULL_FACE\)/.test(drawTerrainText),
      environmentPathStencilOrDepthPropertyReference:
        /\b(?:stencil|zBuffer|rawDepth|depthFunction)\b/i.test(
          drawEnvironmentText,
        ),
      waterSeparateZBufferContractPresent:
        /function parseWaterZBufferProperty\(/.test(rendererSource)
        && /shape\.zBuffer/.test(rendererSource),
      observation:
        'Static export/consumer loss only: environment primitives lose raw '
        + 'stencil and z-buffer descriptors before the renderer, while '
        + 'environment and terrain draw paths disable face culling; the '
        + 'renderer separately consumes z-buffer metadata for water.',
    },
    gates: {
      exportStateFieldsMissing:
        exportStats.stateFieldCounts.stencil === 0
        && exportStats.stateFieldCounts.zBuffer === 0
        && exportStats.stateFieldCounts.drawMode === 0
        && exportStats.stateFieldCounts.cullMode === 0,
      exportVisibleShapeCountMatchesRaw:
        exportStats.primitiveCount === lookupCensus.visibleShapes,
      environmentCullFaceDisabled:
        /gl\.disable\(gl\.CULL_FACE\)/.test(drawEnvironmentText),
      terrainCullFaceDisabled:
        /gl\.disable\(gl\.CULL_FACE\)/.test(drawTerrainText),
      runtimeSemanticsClaimed: false,
    },
  };
}

export function analyzeRfW060RawParity(bundle) {
  const { modules, packages, environmentArchive } = bundle;
  const keyStream = createKeyStream();
  const rawPackageVerification = {};
  for (const packageKey of PACKAGE_KEYS) {
    const pkg = packages.get(packageKey);
    rawPackageVerification[packageKey] = {
      path: pkg.path,
      bytes: pkg.bytes,
      sha256: pkg.sha256,
      entryCount: pkg.index.entries.length,
      rawEntryBytes: pkg.index.entries.reduce(
        (sum, entry) => sum + entry.size,
        0,
      ),
      indexValid: true,
    };
  }

  const tables = new Map();
  const rawTableVerification = [];
  for (const spec of GROUP_TABLE_SPECS) {
    const { bytes } = rawEntry(
      packages.get(spec.key),
      spec.entry,
      keyStream,
    );
    const records = parseReferenceTable(bytes);
    const byId = new Map();
    for (const record of records) {
      if (byId.has(record.id)) {
        throw new Error(`${spec.key}: duplicate table id ${record.id}`);
      }
      byId.set(record.id, record);
    }
    tables.set(spec.key, byId);
    rawTableVerification.push({
      packageKey: spec.key,
      entryName: spec.entry,
      bytes: bytes.length,
      sha256: sha256(bytes),
      recordCount: records.length,
    });
  }

  const archiveGroupsByAssetId = new Map(
    environmentArchive.groups.map((group) => [group.assetId, group]),
  );
  const parsedModels = new Map();
  const modelRecordCache = new Map();
  const groupCache = new Map();
  let resolvedRawNifs = 0;
  let verifiedRawNifHashes = 0;
  let storedModelLookups = 0;
  const lookupCensus = emptyStateCensus();

  function resolveModelBytes(type, id) {
    const packageKey = MODEL_TYPE_TO_PACKAGE.get(type);
    if (!packageKey) {
      throw new Error(`Unsupported GOB component type ${type}`);
    }
    const table = tables.get(packageKey);
    const record = table?.get(id);
    if (!record) {
      throw new Error(`Raw table ${packageKey} is missing id ${id}`);
    }
    const cacheKey = `${packageKey}:${id}:${normalizedName(record.entryName)}`;
    if (modelRecordCache.has(cacheKey)) {
      return modelRecordCache.get(cacheKey);
    }
    const { entry, bytes } = rawEntry(
      packages.get(packageKey),
      record.entryName,
      keyStream,
    );
    resolvedRawNifs += 1;
    const result = {
      packageKey,
      tableRecord: record,
      entry,
      bytes,
      sha256: sha256(bytes),
    };
    modelRecordCache.set(cacheKey, result);
    return result;
  }

  function prepareGroup(groupAsset) {
    if (groupCache.has(groupAsset.assetId)) {
      return groupCache.get(groupAsset.assetId);
    }
    const rawGob = rawEntry(
      packages.get(groupAsset.groupTableKey),
      groupAsset.entryName,
      keyStream,
    );
    if (sha256(rawGob.bytes) !== groupAsset.sha256) {
      throw new Error(`GOB hash mismatch for ${groupAsset.assetId}`);
    }
    const gobRecords = parseGob(rawGob.bytes);
    if (gobRecords.length !== groupAsset.components.length) {
      throw new Error(
        `GOB record count mismatch for ${groupAsset.assetId}: `
        + `${gobRecords.length} != ${groupAsset.components.length}`,
      );
    }
    const mesh = modules.getEnvironmentMeshPackage(groupAsset.assetId);
    const primitiveByShape = new Map();
    let exportedVertexCount = 0;
    for (const primitive of mesh.lods[0].primitives) {
      const key = `${primitive.componentIndex}:${primitive.shapeBlockIndex}`;
      if (primitiveByShape.has(key)) {
        throw new Error(`${groupAsset.assetId}: duplicate primitive key ${key}`);
      }
      const geometry = modules.decodePrimitiveGeometry(primitive);
      exportedVertexCount += Math.floor(geometry.positions.length / 3);
      primitiveByShape.set(key, {
        primitive,
        positions: geometry.positions,
        triangleCount: geometry.indices.length / 3,
      });
    }
    const rawComponents = [];
    const shapeChecks = [];
    for (
      let componentIndex = 0;
      componentIndex < gobRecords.length;
      componentIndex += 1
    ) {
      const rawRecord = gobRecords[componentIndex];
      const metadataComponent = groupAsset.components[componentIndex];
      if (
        rawRecord.type !== metadataComponent.type
        || rawRecord.id !== metadataComponent.id
        || rawRecord.flags !== metadataComponent.flags
      ) {
        throw new Error(
          `${groupAsset.assetId}: component ${componentIndex} raw header mismatch`,
        );
      }
      for (const field of ['x', 'y', 'z', 'yaw', 'scale']) {
        if (rawRecord.raw[field] !== metadataComponent.localClient[field]) {
          throw new Error(
            `${groupAsset.assetId}: component ${componentIndex} raw ${field} mismatch`,
          );
        }
      }
      const rawModel = resolveModelBytes(rawRecord.type, rawRecord.id);
      const expectedModelName = normalizedName(
        metadataComponent.model.entryName,
      );
      if (
        normalizedName(rawModel.tableRecord.entryName)
        !== expectedModelName
      ) {
        throw new Error(
          `${groupAsset.assetId}: component ${componentIndex} table mapping `
          + `${rawModel.tableRecord.entryName} != `
          + `${metadataComponent.model.entryName}`,
        );
      }
      const modelMesh = modules.getEnvironmentMeshPackage(
        metadataComponent.model.assetId,
      );
      storedModelLookups += 1;
      if (rawModel.sha256 !== modelMesh.source.entrySha256) {
        throw new Error(
          `${groupAsset.assetId}: component ${componentIndex} NIF hash mismatch`,
        );
      }
      verifiedRawNifHashes += 1;
      const parsedModel = parseRawModel(
        rawModel,
        { parsedModels },
      );
      addStateCensus(lookupCensus, parsedModel.census, 1);
      for (const rawShape of parsedModel.rawShapes) {
        const key = `${componentIndex}:${rawShape.blockIndex}`;
        const webPrimitive = primitiveByShape.get(key);
        if (!webPrimitive) {
          throw new Error(
            `${groupAsset.assetId}: missing Web primitive for visible shape ${key}`,
          );
        }
        if (
          rawShape.vertices.length !== webPrimitive.primitive.vertexCount
          || rawShape.triangleCount !== webPrimitive.triangleCount
        ) {
          throw new Error(
            `${groupAsset.assetId}: shape ${key} count mismatch `
            + `raw=${rawShape.vertices.length}/${rawShape.triangleCount} `
            + `web=${webPrimitive.primitive.vertexCount}/`
            + `${webPrimitive.triangleCount}`,
          );
        }
        shapeChecks.push(key);
      }
      rawComponents.push({
        componentIndex,
        rawRecord,
        localSrt: srtFromRaw(
          rawRecord.raw.yaw,
          rawRecord.flags,
          [rawRecord.raw.x, rawRecord.raw.y, rawRecord.raw.z],
          rawRecord.raw.scale,
        ),
        webLocalMatrix: createClientTransformMatrix({
          ...rawRecord.raw,
          flags: rawRecord.flags,
        }),
        parsedModel,
      });
    }
    if (shapeChecks.length !== primitiveByShape.size) {
      throw new Error(
        `${groupAsset.assetId}: raw visible shape count ${shapeChecks.length} `
        + `!= Web primitive count ${primitiveByShape.size}`,
      );
    }
    const prepared = {
      groupAsset,
      rawGobBytes: rawGob.bytes.length,
      rawGobSha256: sha256(rawGob.bytes),
      mesh,
      primitiveByShape,
      rawComponents,
      shapeChecks: shapeChecks.length,
      exportedVertexCount,
    };
    groupCache.set(groupAsset.assetId, prepared);
    return prepared;
  }

  const zoneData = new Map();
  for (const zoneId of RF_W060_ZONE_IDS) {
    const layout = bundle.buildingAudits[zoneId]?.layout;
    if (!layout) throw new Error(`Missing zone layout ${zoneId}`);
    zoneData.set(zoneId, {
      layout,
      records: layout.records.filter(
        (record) => String(record.kind ?? '').startsWith('group'),
      ),
    });
  }

  const representativeIds = new Set(
    RF_W060_RAW_PARITY_REPRESENTATIVE_IDS,
  );
  const instanceResults = [];
  const exactMaxAbsByInstance = [];
  const variantRotationByInstance = [];
  const variantScaleByInstance = [];
  let totalInstances = 0;
  let totalComponents = 0;
  let totalPrimitives = 0;
  let totalVertices = 0;
  let staticPrimitives = 0;
  let staticVertices = 0;
  let synthesizedParticlePrimitives = 0;
  let synthesizedParticleVertices = 0;
  let exactMaxAbs = 0;
  let exactMaxEuclidean = 0;
  let exactMaxRelative = 0;
  let webDoublePathMaxAbsClient = 0;
  let webDoublePathMaxAbsWorld = 0;
  let maxWebCoordinateAbs = 0;
  let staticExactMaxAbs = 0;
  let synthesizedExactMaxAbs = 0;
  let exactSquaredSum = 0;
  let exactSquaredCount = 0;
  let rotationMaxAbs = 0;
  let scaleMaxAbs = 0;
  let wrongRotationAffectedInstances = 0;
  let wrongScaleAffectedInstances = 0;
  let rawTableGroupRowsVerified = 0;
  let rawGroupInstancesMapped = 0;
  const topExactInstances = [];

  for (const zoneId of RF_W060_ZONE_IDS) {
    const { layout, records } = zoneData.get(zoneId);
    for (const record of records) {
      totalInstances += 1;
      const groupTableKey = `group${record.type - 100}`;
      const rawGroupRow = tables.get(groupTableKey)?.get(record.id);
      if (!rawGroupRow) {
        throw new Error(
          `${record.instanceId}: raw group table ${groupTableKey} `
          + `missing id ${record.id}`,
        );
      }
      const archiveGroup = archiveGroupsByAssetId.get(record.assetId);
      if (!archiveGroup) {
        throw new Error(
          `${record.instanceId}: archive group missing ${record.assetId}`,
        );
      }
      if (
        normalizedName(rawGroupRow.entryName)
        !== archiveGroup.normalizedFileName
      ) {
        throw new Error(
          `${record.instanceId}: raw group row ${rawGroupRow.entryName} `
          + `!= archive ${archiveGroup.fileName}`,
        );
      }
      rawTableGroupRowsVerified += 1;
      rawGroupInstancesMapped += 1;
      const prepared = prepareGroup(archiveGroup);
      totalComponents += prepared.rawComponents.length;
      totalPrimitives += prepared.mesh.lods[0].primitives.length;
      const matrix = modules.buildEnvironmentModelMatrix(record, {
        elevation: record.elevationWorld,
        bounds: prepared.mesh.bounds,
        recommendedScale: prepared.mesh.recommendedScale,
        anchorToTerrain: false,
      }).matrix;
      const rawX = Number(record.raw?.clientWorldX);
      const rawY = Number(record.raw?.clientWorldY);
      const rawZ = Number(record.raw?.elevation);
      const rawYaw = Number(record.raw?.transformA);
      const rawScaleValue = Number(record.raw?.transformB);
      const parentSrt = srtFromRaw(
        rawYaw,
        record.flags,
        [rawX, rawY, rawZ],
        rawScaleValue || 1,
      );

      let instanceMaxAbs = 0;
      let instanceMaxEuclidean = 0;
      let instanceSquaredSum = 0;
      let instanceVertexCount = 0;
      let instanceRotationMaxAbs = 0;
      let instanceScaleMaxAbs = 0;
      let instancePrimitiveCount = 0;
      const worst = {
        exact: null,
        wrongRotation: null,
        wrongScale: null,
      };

      for (const component of prepared.rawComponents) {
        for (const rawShape of component.parsedModel.rawShapes) {
          const key = `${component.componentIndex}:${rawShape.blockIndex}`;
          const webPrimitive = prepared.primitiveByShape.get(key);
          if (!webPrimitive) {
            throw new Error(`${record.instanceId}: unexpected raw shape ${key}`);
          }
          instancePrimitiveCount += 1;
          if (rawShape.synthesizedParticle) {
            synthesizedParticlePrimitives += 1;
            synthesizedParticleVertices += rawShape.vertices.length;
          } else {
            staticPrimitives += 1;
            staticVertices += rawShape.vertices.length;
          }
          const componentShapeSrt = composeClientSrt(
            component.localSrt,
            rawShape.shapeSrt,
          );
          const exactSrt = composeClientSrt(parentSrt, componentShapeSrt);
          const wrongRotationSrt = composeWrongRotationOrder(
            parentSrt,
            componentShapeSrt,
          );
          const wrongScaleSrt = composeUnscaledChildTranslation(
            parentSrt,
            componentShapeSrt,
          );
          const positions = webPrimitive.positions;
          if (rawShape.vertices.length !== positions.length / 3) {
            throw new Error(
              `${record.instanceId}: vertex mismatch at ${key}`,
            );
          }
          for (
            let vertexIndex = 0;
            vertexIndex < rawShape.vertices.length;
            vertexIndex += 1
          ) {
            const source = rawShape.vertices[vertexIndex];
            const webStored = [
              positions[vertexIndex * 3],
              positions[vertexIndex * 3 + 1],
              positions[vertexIndex * 3 + 2],
            ];
            const webWorld = applyWebModelMatrix(matrix, webStored);
            const rawExactClient = applySrt(exactSrt, source);
            const rawExactWeb = clientToWebWorld(
              rawExactClient,
              layout.bounds,
            );
            const webTwoStageClient = applySrt(
              parentSrt,
              transformPoint(
                component.webLocalMatrix,
                transformPoint(rawShape.webWorldMatrix, source),
              ),
            );
            const webDoublePathError = Math.max(
              ...webTwoStageClient.map((value, axis) => (
                Math.abs(value - rawExactClient[axis])
              )),
            );
            if (webDoublePathError > webDoublePathMaxAbsClient) {
              webDoublePathMaxAbsClient = webDoublePathError;
              webDoublePathMaxAbsWorld = webDoublePathError / 20;
            }
            const rawWrongRotationWeb = clientToWebWorld(
              applySrt(wrongRotationSrt, source),
              layout.bounds,
            );
            const rawWrongScaleWeb = clientToWebWorld(
              applySrt(wrongScaleSrt, source),
              layout.bounds,
            );
            const dx = webWorld[0] - rawExactWeb[0];
            const dy = webWorld[1] - rawExactWeb[1];
            const dz = webWorld[2] - rawExactWeb[2];
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);
            const absZ = Math.abs(dz);
            const maxAbs = Math.max(absX, absY, absZ);
            maxWebCoordinateAbs = Math.max(
              maxWebCoordinateAbs,
              Math.abs(rawExactWeb[0]),
              Math.abs(rawExactWeb[1]),
              Math.abs(rawExactWeb[2]),
            );
            const euclidean = Math.hypot(dx, dy, dz);
            const squared = dx * dx + dy * dy + dz * dz;
            instanceVertexCount += 1;
            totalVertices += 1;
            instanceSquaredSum += squared;
            exactSquaredSum += squared;
            exactSquaredCount += 1;
            if (maxAbs > instanceMaxAbs) instanceMaxAbs = maxAbs;
            if (euclidean > instanceMaxEuclidean) {
              instanceMaxEuclidean = euclidean;
            }
            if (maxAbs > exactMaxAbs) exactMaxAbs = maxAbs;
            if (euclidean > exactMaxEuclidean) exactMaxEuclidean = euclidean;
            if (rawShape.synthesizedParticle) {
              if (maxAbs > synthesizedExactMaxAbs) {
                synthesizedExactMaxAbs = maxAbs;
              }
            } else if (maxAbs > staticExactMaxAbs) {
              staticExactMaxAbs = maxAbs;
            }
            const relative = Math.max(
              absX / Math.max(1, Math.abs(rawExactWeb[0])),
              absY / Math.max(1, Math.abs(rawExactWeb[1])),
              absZ / Math.max(1, Math.abs(rawExactWeb[2])),
            );
            if (relative > exactMaxRelative) exactMaxRelative = relative;

            if (!worst.exact || maxAbs > worst.exact.maxAbs) {
              worst.exact = {
                componentIndex: component.componentIndex,
                shapeBlockIndex: rawShape.blockIndex,
                vertexIndex,
                maxAbs,
                euclidean,
                webWorld,
                rawExactWeb,
              };
            }
            const rotationError = Math.max(
              ...rawWrongRotationWeb.map((value, axis) => (
                Math.abs(value - rawExactWeb[axis])
              )),
            );
            const scaleError = Math.max(
              ...rawWrongScaleWeb.map((value, axis) => (
                Math.abs(value - rawExactWeb[axis])
              )),
            );
            if (rotationError > instanceRotationMaxAbs) {
              instanceRotationMaxAbs = rotationError;
            }
            if (scaleError > instanceScaleMaxAbs) {
              instanceScaleMaxAbs = scaleError;
            }
            if (rotationError > rotationMaxAbs) rotationMaxAbs = rotationError;
            if (scaleError > scaleMaxAbs) scaleMaxAbs = scaleError;
            if (
              !worst.wrongRotation
              || rotationError > worst.wrongRotation.maxAbs
            ) {
              worst.wrongRotation = {
                componentIndex: component.componentIndex,
                shapeBlockIndex: rawShape.blockIndex,
                vertexIndex,
                maxAbs: rotationError,
              };
            }
            if (
              !worst.wrongScale
              || scaleError > worst.wrongScale.maxAbs
            ) {
              worst.wrongScale = {
                componentIndex: component.componentIndex,
                shapeBlockIndex: rawShape.blockIndex,
                vertexIndex,
                maxAbs: scaleError,
              };
            }
          }
        }
      }

      if (
        instancePrimitiveCount
        !== prepared.mesh.lods[0].primitives.length
      ) {
        throw new Error(
          `${record.instanceId}: compared ${instancePrimitiveCount} `
          + `primitives, expected `
          + `${prepared.mesh.lods[0].primitives.length}`,
        );
      }
      if (instanceVertexCount <= 0) {
        throw new Error(`${record.instanceId}: compared zero vertices`);
      }
      exactMaxAbsByInstance.push(instanceMaxAbs);
      variantRotationByInstance.push(instanceRotationMaxAbs);
      variantScaleByInstance.push(instanceScaleMaxAbs);
      if (instanceRotationMaxAbs > 1e-4) wrongRotationAffectedInstances += 1;
      if (instanceScaleMaxAbs > 1e-4) wrongScaleAffectedInstances += 1;
      topExactInstances.push({
        instanceId: record.instanceId,
        assetId: record.assetId,
        maxAbsError: instanceMaxAbs,
        maxEuclideanError: instanceMaxEuclidean,
        vertexCount: instanceVertexCount,
        primitiveCount: instancePrimitiveCount,
        parentScale: rawScaleValue || 1,
        parentYaw: rawYaw,
        parentFlags: record.flags,
      });

      if (representativeIds.has(record.instanceId)) {
        instanceResults.push({
          instanceId: record.instanceId,
          zoneId,
          assetId: record.assetId,
          groupFile: archiveGroup.fileName,
          componentCount: prepared.rawComponents.length,
          primitiveCount: instancePrimitiveCount,
          vertexCount: instanceVertexCount,
          parentRaw: {
            x: rawX,
            y: rawY,
            elevation: rawZ,
            yaw: rawYaw,
            scale: rawScaleValue,
            flags: record.flags,
          },
          exactMaxAbsError: round(instanceMaxAbs, 12),
          exactMaxEuclideanError: round(instanceMaxEuclidean, 12),
          exactRmsError: round(
            Math.sqrt(instanceSquaredSum / instanceVertexCount),
            12,
          ),
          wrongRotationOrderMaxAbs: round(instanceRotationMaxAbs, 12),
          missingParentScaleMaxAbs: round(instanceScaleMaxAbs, 12),
          worstExact: worst.exact
            ? {
              ...worst.exact,
              maxAbs: round(worst.exact.maxAbs, 12),
              euclidean: round(worst.exact.euclidean, 12),
              webWorld: worst.exact.webWorld.map((value) => round(value, 9)),
              rawExactWeb: worst.exact.rawExactWeb.map(
                (value) => round(value, 9),
              ),
            }
            : null,
          worstWrongRotationOrder: worst.wrongRotation
            ? {
              ...worst.wrongRotation,
              maxAbs: round(worst.wrongRotation.maxAbs, 12),
            }
            : null,
          worstMissingParentScale: worst.wrongScale
            ? {
              ...worst.wrongScale,
              maxAbs: round(worst.wrongScale.maxAbs, 12),
            }
            : null,
        });
      }
    }
  }

  instanceResults.sort(
    (left, right) => (
      RF_W060_RAW_PARITY_REPRESENTATIVE_IDS.indexOf(left.instanceId)
      - RF_W060_RAW_PARITY_REPRESENTATIVE_IDS.indexOf(right.instanceId)
    ),
  );
  topExactInstances.sort(
    (left, right) => right.maxAbsError - left.maxAbsError,
  );

  const uniqueModelCensus = emptyStateCensus();
  let nonIdentityNifRoots = 0;
  for (const parsedModel of parsedModels.values()) {
    addStateCensus(uniqueModelCensus, parsedModel.census, 0);
    if (!parsedModel.rootIsIdentity) nonIdentityNifRoots += 1;
  }
  const modelLevel = {
    referencedModelNifCount: parsedModels.size,
    ...uniqueModelCensus,
    stencilStates: sortedCounts(uniqueModelCensus.stencilStates),
    zBufferFlags: sortedCounts(uniqueModelCensus.zBufferFlags),
    zBufferFunctions: sortedCounts(uniqueModelCensus.zBufferFunctions),
  };
  delete modelLevel.lookups;
  const lookupLevel = {
    componentModelLookupCount: lookupCensus.lookups,
    totalShapes: lookupCensus.totalShapes,
    appCulledShapes: lookupCensus.appCulledShapes,
    collisionBranchShapes: lookupCensus.collisionBranchShapes,
    visibleShapes: lookupCensus.visibleShapes,
    exportedShapes: lookupCensus.exportedShapes,
    visibleExplicitStencil: lookupCensus.visibleExplicitStencil,
    visibleMissingStencil: lookupCensus.visibleMissingStencil,
    visibleWithZBuffer: lookupCensus.visibleWithZBuffer,
    visibleMissingZBuffer: lookupCensus.visibleMissingZBuffer,
    rotatingParticleShapes: lookupCensus.rotatingParticleShapes,
    synthesizedParticleShapes: lookupCensus.synthesizedParticleShapes,
    stencilStates: sortedCounts(lookupCensus.stencilStates),
    zBufferFlags: sortedCounts(lookupCensus.zBufferFlags),
    zBufferFunctions: sortedCounts(lookupCensus.zBufferFunctions),
  };

  const exportStats = {
    groupAssetCount: 0,
    primitiveCount: 0,
    materialCount: 0,
    vertexCount: 0,
    allPrimitivesDoubleSided: true,
    allMaterialsDoubleSided: true,
    stateFieldCounts: {
      stencil: 0,
      zBuffer: 0,
      drawMode: 0,
      cullMode: 0,
    },
  };
  for (const groupAsset of environmentArchive.groups) {
    const mesh = modules.getEnvironmentMeshPackage(groupAsset.assetId);
    exportStats.groupAssetCount += 1;
    for (const primitive of mesh.lods[0].primitives) {
      exportStats.primitiveCount += 1;
      exportStats.materialCount += 1;
      exportStats.vertexCount += primitive.vertexCount;
      if (primitive.doubleSided !== true) {
        exportStats.allPrimitivesDoubleSided = false;
      }
      if (primitive.material?.doubleSided !== true) {
        exportStats.allMaterialsDoubleSided = false;
      }
      for (const field of ['stencil', 'zBuffer', 'drawMode', 'cullMode']) {
        if (
          Object.hasOwn(primitive, field)
          || Object.hasOwn(primitive.material ?? {}, field)
        ) {
          exportStats.stateFieldCounts[field] += 1;
        }
      }
    }
  }
  const exportConsumerBoundary = inspectStaticExportAndConsumerSources(
    bundle.webRoot,
    lookupCensus,
    exportStats,
  );

  const parity = {
    zones: [...RF_W060_ZONE_IDS],
    groupInstances: totalInstances,
    components: totalComponents,
    primitives: totalPrimitives,
    vertices: totalVertices,
    exactMaxAbsError: round(exactMaxAbs, 12),
    exactMaxAbsClientUnits: round(exactMaxAbs * 20, 12),
    exactMaxEuclideanError: round(exactMaxEuclidean, 12),
    exactMaxRelativeError: exactMaxRelative,
    maxComparedCoordinateAbsoluteValue: round(maxWebCoordinateAbs, 6),
    maxAbsoluteErrorRelativeToMaxCoordinate: round(
      exactMaxAbs / Math.max(1, maxWebCoordinateAbs),
      12,
    ),
    preFloat32WebTwoStageMaxAbsClientUnits: round(
      webDoublePathMaxAbsClient,
      12,
    ),
    preFloat32WebTwoStageMaxAbsWorldUnits: round(
      webDoublePathMaxAbsWorld,
      12,
    ),
    exactRmsError: round(
      Math.sqrt(exactSquaredSum / exactSquaredCount),
      12,
    ),
    staticRawGeometry: {
      primitives: staticPrimitives,
      vertices: staticVertices,
      exactMaxAbsError: round(staticExactMaxAbs, 12),
    },
    synthesizedParticleGeometry: {
      primitives: synthesizedParticlePrimitives,
      vertices: synthesizedParticleVertices,
      exactMaxAbsError: round(synthesizedExactMaxAbs, 12),
    },
    topExactInstances: topExactInstances.slice(0, 10).map((item) => ({
      ...item,
      maxAbsError: round(item.maxAbsError, 12),
      maxEuclideanError: round(item.maxEuclideanError, 12),
    })),
    perInstanceMaxAbsError: numericSummary(exactMaxAbsByInstance, 12),
    wrongRotationOrder: {
      instancesAffectedOverThreshold: wrongRotationAffectedInstances,
      maxAbsError: round(rotationMaxAbs, 9),
      perInstanceMaxAbsError: numericSummary(
        variantRotationByInstance,
        12,
      ),
    },
    missingParentScaleOnChildTranslation: {
      instancesAffectedOverThreshold: wrongScaleAffectedInstances,
      maxAbsError: round(scaleMaxAbs, 9),
      perInstanceMaxAbsError: numericSummary(
        variantScaleByInstance,
        12,
      ),
    },
  };

  return {
    rawPackageVerification,
    rawTableVerification,
    rawMappingVerification: {
      groupAssetsPrepared: groupCache.size,
      rawGroupTableRowsVerified: rawTableGroupRowsVerified,
      rawGroupInstancesMapped,
      rawNifModelsResolved: parsedModels.size,
      storedModelLookups,
      rawNifHashesVerified: verifiedRawNifHashes,
      parsedNifModels: parsedModels.size,
      nonIdentityNifRoots,
      synthesizedParticleShapes: uniqueModelCensus.synthesizedParticleShapes,
      exportedGroupPrimitives: exportStats.primitiveCount,
      exportedGroupMaterials: exportStats.materialCount,
      exportedGroupVertices: exportStats.vertexCount,
      exportedVisibleShapesMatchLookupCensus:
        exportStats.primitiveCount === lookupCensus.visibleShapes,
    },
    nifStateCensus: {
      scopeNote:
        'Model-level values count each of the 149 referenced NIFs once. '
        + 'Lookup-level values sum each model occurrence across the 813 '
        + 'component model lookups in the 40 group assets.',
      modelLevel,
      lookupLevel,
      consistency: {
        modelVisibleEqualsExported:
          modelLevel.visibleShapes === modelLevel.exportedShapes,
        lookupVisibleEqualsExported:
          lookupLevel.visibleShapes === lookupLevel.exportedShapes,
        lookupExportedEqualsWebGroupPrimitives:
          lookupLevel.visibleShapes === exportStats.primitiveCount,
        allVisibleShapesHaveZBuffer:
          modelLevel.visibleMissingZBuffer === 0
          && lookupLevel.visibleMissingZBuffer === 0,
      },
    },
    exportConsumerBoundary,
    parity,
    representativeInstances: instanceResults,
  };
}

function candidateTriggers(candidate) {
  return {
    supportFloating: candidate?.supportFloatingCandidate === true,
    terrainPenetration: candidate?.terrainPenetrationCandidate === true,
    unevenSupport: candidate?.unevenSupportCandidate === true,
    bridgeCandidate: candidate?.bridgeCandidate === true,
  };
}

function triggerCodesFor(triggers) {
  const codes = [];
  if (triggers.terrainPenetration) codes.push('terrain-penetration');
  if (triggers.supportFloating) codes.push('support-floating');
  if (triggers.unevenSupport) codes.push('uneven-support');
  if (triggers.bridgeCandidate) codes.push('bridge-candidate');
  return codes;
}

function buildTerrainSamplers(bundle) {
  const terrainByZone = new Map(
    bundle.terrainArchive.zones.map((zone) => [String(zone.id), zone]),
  );
  const samplers = new Map();
  for (const zoneId of RF_W060_ZONE_IDS) {
    const terrain = terrainByZone.get(zoneId);
    if (!terrain) {
      throw new Error(`terrain zone missing during decomposition: ${zoneId}`);
    }
    try {
      samplers.set(
        zoneId,
        bundle.modules.getTerrainHeightSampler(terrain),
      );
    } catch (cause) {
      throw inputError(`terrain sampler creation failed: ${zoneId}`, {
        cause: cause?.message ?? String(cause),
      });
    }
  }
  return samplers;
}

function emptyPrimitiveDetail(primitive) {
  return {
    primitiveIndex: primitive.primitiveIndex,
    componentIndex: primitive.componentIndex,
    shapeBlockIndex: primitive.shapeBlockIndex,
    vertexStart: primitive.vertexStart,
    vertexEnd: primitive.vertexEnd,
    vertexCount: 0,
    supportVertexCount: 0,
    worldMinY: Infinity,
    worldMaxY: -Infinity,
    supportGapMin: Infinity,
    supportGapMax: -Infinity,
    worstVertexIndex: -1,
    worstWorldY: NaN,
    worstTerrainZ: NaN,
    worstGeometryOffset: NaN,
    worstTerrainDelta: NaN,
  };
}

function decompRowTerms(anchorGap, wholeMinOffset, worstGeometryOffset, worstTerrainDelta) {
  return {
    anchorBelowTerrain: anchorGap < -RF_W060_GAP_THRESHOLD_METERS,
    geometryBelowOrigin:
      wholeMinOffset < -RF_W060_GAP_THRESHOLD_METERS,
    worstVertexBelowOrigin:
      worstGeometryOffset < -RF_W060_GAP_THRESHOLD_METERS,
    terrainRiseAtWorstVertex:
      worstTerrainDelta < -RF_W060_GAP_THRESHOLD_METERS,
  };
}

function termCategory(terms) {
  const keys = [];
  if (terms.anchorBelowTerrain) keys.push('anchor');
  if (terms.worstVertexBelowOrigin) keys.push('worst-vertex');
  if (terms.terrainRiseAtWorstVertex) keys.push('terrain-rise');
  return keys.length === 0 ? 'no-exceeding-term' : keys.join('+');
}

function summarizeDecompositionRows(rows, zones = null) {
  const supportGaps = rows.map((row) => row.supportGapMin);
  const anchorGaps = rows.map((row) => row.anchorGap);
  const belowDepths = rows.map((row) => row.belowOriginDepth);
  const worstBelowDepths = rows.map((row) => -row.worstGeometryOffset);
  const terrainRises = rows.map((row) => -row.worstTerrainDelta);
  const residuals = rows.map((row) => row.residualVsAnchorPlusMin);
  const categories = {};
  const termSets = {};
  for (const row of rows) {
    addCount(categories, termCategory(row.termsExceed3));
    const terms = row.termsExceed3;
    const key =
      `anchor=${terms.anchorBelowTerrain ? 1 : 0}`
      + `|wholeGeom=${terms.geometryBelowOrigin ? 1 : 0}`
      + `|worstGeom=${terms.worstVertexBelowOrigin ? 1 : 0}`
      + `|terrainRise=${terms.terrainRiseAtWorstVertex ? 1 : 0}`;
    addCount(termSets, key);
  }
  const anchorBelow3 = rows.filter(
    (row) => row.termsExceed3.anchorBelowTerrain,
  ).length;
  const wholeGeometryBelow3 = rows.filter(
    (row) => row.termsExceed3.geometryBelowOrigin,
  ).length;
  const worstVertexBelow3 = rows.filter(
    (row) => row.termsExceed3.worstVertexBelowOrigin,
  ).length;
  const terrainRiseOver3 = rows.filter(
    (row) => row.termsExceed3.terrainRiseAtWorstVertex,
  ).length;
  const anyTermExceeds3 = rows.filter((row) => (
    row.termsExceed3.anchorBelowTerrain
    || row.termsExceed3.worstVertexBelowOrigin
    || row.termsExceed3.terrainRiseAtWorstVertex
  )).length;
  const result = {
    count: rows.length,
    supportGap: numericSummary(supportGaps, 3),
    anchorGap: numericSummary(anchorGaps, 3),
    belowOriginDepth: numericSummary(belowDepths, 3),
    worstBelowOriginDepth: numericSummary(worstBelowDepths, 3),
    terrainRiseAtWorstVertex: numericSummary(terrainRises, 3),
    residualVsAnchorPlusMin: numericSummary(residuals, 3),
    counts: {
      anchorBelow3,
      wholeGeometryBelow3,
      worstVertexBelow3,
      terrainRiseAtWorstVertexOver3: terrainRiseOver3,
      anyTermExceeds3,
      noTermExceeds3: rows.length - anyTermExceeds3,
      wholeGeometryOnlyWithoutWorstVertexBelow3:
        rows.filter((row) => (
          row.termsExceed3.geometryBelowOrigin
          && !row.termsExceed3.worstVertexBelowOrigin
        )).length,
      residualBeyond3: rows.filter(
        (row) => row.residualVsAnchorPlusMin < -RF_W060_GAP_THRESHOLD_METERS,
      ).length,
    },
    termSets: sortedCounts(termSets),
    categories: sortedCounts(categories),
  };
  if (zones) {
    result.zones = Object.fromEntries(
      zones.map((zoneId) => [
        zoneId,
        summarizeDecompositionRows(
          rows.filter((row) => row.zoneId === zoneId),
        ),
      ]),
    );
  }
  return result;
}

function decomposeOneCandidate({
  zoneId,
  candidate,
  record,
  decoded,
  sampler,
  modelMatrix,
}) {
  const matrix = modelMatrix(record, {
    elevation: record.elevationWorld,
    bounds: decoded.mesh.bounds,
    recommendedScale: decoded.mesh.recommendedScale,
    anchorToTerrain: false,
  }).matrix;
  const elevation = Number(record.elevationWorld);
  const anchorSample = sampler.sample(record.x, record.y);
  const anchorTerrain = Number(anchorSample?.z);
  if (!finiteNumber(elevation) || !finiteNumber(anchorTerrain)) {
    throw new Error(`anchor terrain sample unavailable: ${record.instanceId}`);
  }
  const anchorGap = elevation - anchorTerrain;
  const world = [];
  const terrainAtVertex = [];
  const primitiveStates = decoded.primitives.map((primitive) => ({
    ...primitive,
    vertexStart: world.length / 3,
    vertexEnd: 0,
  }));
  let worldMinY = Infinity;
  let worldMaxY = -Infinity;
  let terrainMin = Infinity;
  let terrainMax = -Infinity;
  let finiteCount = 0;

  for (const primitive of primitiveStates) {
    const positions = primitive.positions;
    for (let offset = 0; offset + 2 < positions.length; offset += 3) {
      const localX = positions[offset];
      const localY = positions[offset + 1];
      const localZ = positions[offset + 2];
      const x =
        matrix[0] * localX + matrix[4] * localY + matrix[8] * localZ
        + matrix[12];
      const y =
        matrix[1] * localX + matrix[5] * localY + matrix[9] * localZ
        + matrix[13];
      const z =
        matrix[2] * localX + matrix[6] * localY + matrix[10] * localZ
        + matrix[14];
      world.push(x, y, z);
      if (!finiteNumber(x) || !finiteNumber(y) || !finiteNumber(z)) {
        terrainAtVertex.push(NaN);
        continue;
      }
      finiteCount += 1;
      if (y < worldMinY) worldMinY = y;
      if (y > worldMaxY) worldMaxY = y;
      const sample = sampler.sample(x, z);
      const terrainZ = sample && finiteNumber(Number(sample.z))
        ? Number(sample.z)
        : NaN;
      terrainAtVertex.push(terrainZ);
      if (finiteNumber(terrainZ)) {
        if (terrainZ < terrainMin) terrainMin = terrainZ;
        if (terrainZ > terrainMax) terrainMax = terrainZ;
      }
    }
    primitive.vertexEnd = world.length / 3;
  }
  if (finiteCount === 0) {
    throw new Error(`candidate has zero finite vertices: ${record.instanceId}`);
  }

  const primitiveDetailByIndex = new Map(
    primitiveStates.map((primitive) => [
      primitive.primitiveIndex,
      emptyPrimitiveDetail(primitive),
    ]),
  );
  for (const primitive of primitiveStates) {
    const detail = primitiveDetailByIndex.get(primitive.primitiveIndex);
    for (
      let vertexIndex = primitive.vertexStart;
      vertexIndex < primitive.vertexEnd;
      vertexIndex += 1
    ) {
      const y = world[vertexIndex * 3 + 1];
      if (!finiteNumber(y)) continue;
      detail.vertexCount += 1;
      if (y < detail.worldMinY) detail.worldMinY = y;
      if (y > detail.worldMaxY) detail.worldMaxY = y;
    }
  }

  const wholeBandMaxY = worldMinY + (worldMaxY - worldMinY) * 0.05;
  let supportCount = 0;
  let supportGapMin = Infinity;
  let supportGapMax = -Infinity;
  let supportTerrainMin = Infinity;
  let supportTerrainMax = -Infinity;
  let worstVertexIndex = -1;
  let worstPrimitiveIndex = -1;
  let worstComponentIndex = null;
  let supportGapSum = 0;
  const componentMap = new Map();
  for (const primitive of primitiveStates) {
    const componentIndex = primitive.componentIndex;
    if (!componentMap.has(componentIndex)) {
      componentMap.set(componentIndex, {
        componentIndex,
        primitiveIndices: [],
        primitiveCount: 0,
        vertexCount: 0,
      });
    }
    const component = componentMap.get(componentIndex);
    component.primitiveIndices.push(primitive.primitiveIndex);
    component.primitiveCount += 1;
    component.vertexCount += primitive.vertexEnd - primitive.vertexStart;
  }

  let primitiveCursor = 0;
  for (
    let vertexIndex = 0;
    vertexIndex < world.length / 3;
    vertexIndex += 1
  ) {
    const terrainZ = terrainAtVertex[vertexIndex];
    const y = world[vertexIndex * 3 + 1];
    if (
      !finiteNumber(y)
      || !finiteNumber(terrainZ)
      || y > wholeBandMaxY + 1e-6
    ) {
      continue;
    }
    const gap = y - terrainZ;
    supportCount += 1;
    supportGapSum += gap;
    if (gap < supportGapMin) {
      supportGapMin = gap;
      worstVertexIndex = vertexIndex;
      while (
        primitiveCursor + 1 < primitiveStates.length
        && vertexIndex >= primitiveStates[primitiveCursor].vertexEnd
      ) {
        primitiveCursor += 1;
      }
      const primitive = primitiveStates[primitiveCursor];
      worstPrimitiveIndex = primitive?.primitiveIndex ?? -1;
      worstComponentIndex = primitive?.componentIndex ?? null;
    }
    if (gap > supportGapMax) supportGapMax = gap;
    if (terrainZ < supportTerrainMin) supportTerrainMin = terrainZ;
    if (terrainZ > supportTerrainMax) supportTerrainMax = terrainZ;
  }
  if (!finiteNumber(supportGapMin) || supportCount === 0) {
    throw new Error(`candidate support band empty: ${record.instanceId}`);
  }

  const componentRows = [];
  for (const component of componentMap.values()) {
    let componentMinY = Infinity;
    let componentMaxY = -Infinity;
    let componentTerrainMin = Infinity;
    let componentTerrainMax = -Infinity;
    let componentFiniteCount = 0;
    for (const primitiveIndex of component.primitiveIndices) {
      const primitive = primitiveStates[primitiveIndex];
      for (
        let vertexIndex = primitive.vertexStart;
        vertexIndex < primitive.vertexEnd;
        vertexIndex += 1
      ) {
        const y = world[vertexIndex * 3 + 1];
        const terrainZ = terrainAtVertex[vertexIndex];
        if (!finiteNumber(y)) continue;
        componentFiniteCount += 1;
        if (y < componentMinY) componentMinY = y;
        if (y > componentMaxY) componentMaxY = y;
        if (finiteNumber(terrainZ)) {
          if (terrainZ < componentTerrainMin) {
            componentTerrainMin = terrainZ;
          }
          if (terrainZ > componentTerrainMax) {
            componentTerrainMax = terrainZ;
          }
        }
      }
    }
    const componentBandMaxY =
      componentMinY + (componentMaxY - componentMinY) * 0.05;
    let componentSupportCount = 0;
    let componentGapMin = Infinity;
    let componentGapMax = -Infinity;
    let componentSupportTerrainMin = Infinity;
    let componentSupportTerrainMax = -Infinity;
    let componentWorstVertexIndex = -1;
    for (const primitiveIndex of component.primitiveIndices) {
      const primitive = primitiveStates[primitiveIndex];
      const primitiveDetail = primitiveDetailByIndex.get(primitiveIndex);
      for (
        let vertexIndex = primitive.vertexStart;
        vertexIndex < primitive.vertexEnd;
        vertexIndex += 1
      ) {
        const y = world[vertexIndex * 3 + 1];
        const terrainZ = terrainAtVertex[vertexIndex];
        if (
          !finiteNumber(y)
          || !finiteNumber(terrainZ)
          || y > componentBandMaxY + 1e-6
        ) {
          continue;
        }
        const gap = y - terrainZ;
        componentSupportCount += 1;
        primitiveDetail.supportVertexCount += 1;
        if (gap < componentGapMin) {
          componentGapMin = gap;
          componentWorstVertexIndex = vertexIndex;
        }
        if (gap > componentGapMax) componentGapMax = gap;
        if (terrainZ < componentSupportTerrainMin) {
          componentSupportTerrainMin = terrainZ;
        }
        if (terrainZ > componentSupportTerrainMax) {
          componentSupportTerrainMax = terrainZ;
        }
        if (gap < primitiveDetail.supportGapMin) {
          primitiveDetail.supportGapMin = gap;
          primitiveDetail.worstVertexIndex = vertexIndex;
          primitiveDetail.worstWorldY = y;
          primitiveDetail.worstTerrainZ = terrainZ;
          primitiveDetail.worstGeometryOffset = y - elevation;
          primitiveDetail.worstTerrainDelta = anchorTerrain - terrainZ;
        }
        if (gap > primitiveDetail.supportGapMax) {
          primitiveDetail.supportGapMax = gap;
        }
      }
    }
    const componentWorstY = componentWorstVertexIndex >= 0
      ? world[componentWorstVertexIndex * 3 + 1]
      : NaN;
    const componentWorstTerrainZ = componentWorstVertexIndex >= 0
      ? terrainAtVertex[componentWorstVertexIndex]
      : NaN;
    const componentWorstAnchorGap = componentWorstVertexIndex >= 0
      ? elevation - anchorTerrain
      : NaN;
    const componentWorstGeometryOffset = componentWorstVertexIndex >= 0
      ? componentWorstY - elevation
      : NaN;
    const componentWorstTerrainDelta = componentWorstVertexIndex >= 0
      ? anchorTerrain - componentWorstTerrainZ
      : NaN;
    const componentMinOffset = componentMinY - elevation;
    const componentIdealizedGap = anchorGap + componentMinOffset;
    const primitiveRows = component.primitiveIndices
      .map((primitiveIndex) => {
        const detail = primitiveDetailByIndex.get(primitiveIndex);
        const hasSupport = detail.supportVertexCount > 0;
        return {
          primitiveIndex: detail.primitiveIndex,
          componentIndex: detail.componentIndex,
          shapeBlockIndex: detail.shapeBlockIndex,
          vertexStart: detail.vertexStart,
          vertexEnd: detail.vertexEnd,
          vertexCount: detail.vertexCount,
          supportVertexCount: detail.supportVertexCount,
          worldMinY: round(detail.worldMinY),
          worldMaxY: round(detail.worldMaxY),
          supportGapMin: hasSupport
            ? round(detail.supportGapMin)
            : null,
          supportGapMax: hasSupport
            ? round(detail.supportGapMax)
            : null,
          worstVertexIndex: hasSupport ? detail.worstVertexIndex : -1,
          worstWorldY: hasSupport ? round(detail.worstWorldY) : null,
          worstTerrainZ: hasSupport
            ? round(detail.worstTerrainZ)
            : null,
          worstGeometryOffset: hasSupport
            ? round(detail.worstGeometryOffset)
            : null,
          worstTerrainDelta: hasSupport
            ? round(detail.worstTerrainDelta)
            : null,
        };
      })
      .sort((left, right) => {
        const leftGap = left.supportGapMin ?? Infinity;
        const rightGap = right.supportGapMin ?? Infinity;
        return leftGap - rightGap
          || left.primitiveIndex - right.primitiveIndex;
      });
    componentRows.push({
      componentIndex: component.componentIndex,
      primitiveIndices: component.primitiveIndices,
      primitiveCount: component.primitiveCount,
      vertexCount: componentFiniteCount,
      worldMinY: round(componentMinY),
      worldMaxY: round(componentMaxY),
      minOffsetFromElevation: round(componentMinOffset),
      belowOriginDepth: round(Math.max(0, -componentMinOffset)),
      terrainMin: round(componentTerrainMin),
      terrainMax: round(componentTerrainMax),
      terrainRange: round(componentTerrainMax - componentTerrainMin),
      supportVertexCount: componentSupportCount,
      supportGapMin: round(componentGapMin),
      supportGapMax: round(componentGapMax),
      supportTerrainMin: round(componentSupportTerrainMin),
      supportTerrainMax: round(componentSupportTerrainMax),
      supportTerrainRange: round(
        componentSupportTerrainMax - componentSupportTerrainMin,
      ),
      worstVertexIndex: componentWorstVertexIndex,
      worstAnchorGap: round(componentWorstAnchorGap),
      worstGeometryOffset: round(componentWorstGeometryOffset),
      worstTerrainDelta: round(componentWorstTerrainDelta),
      residualVsAnchorPlusMin: round(
        componentGapMin - componentIdealizedGap,
      ),
      geometryBelow3: componentWorstGeometryOffset < -3,
      anchorBelow3: componentWorstAnchorGap < -3,
      terrainReliefBelow3: componentWorstTerrainDelta < -3,
      triggers:
        componentGapMin < -3
        || componentGapMin > 3
        || (componentGapMax - componentGapMin > 6 && componentGapMax > 3),
      primitiveRows,
    });
  }
  componentRows.sort(
    (left, right) => (
      Number(left.componentIndex) - Number(right.componentIndex)
    ),
  );

  const wholeMinOffset = worldMinY - elevation;
  const worstY = worstVertexIndex >= 0
    ? world[worstVertexIndex * 3 + 1]
    : NaN;
  const worstTerrainZ = worstVertexIndex >= 0
    ? terrainAtVertex[worstVertexIndex]
    : NaN;
  const worstGeometryOffset = worstY - elevation;
  const worstTerrainDelta = anchorTerrain - worstTerrainZ;
  const residualVsAnchorPlusMin =
    supportGapMin - (anchorGap + wholeMinOffset);
  const triggers = candidateTriggers(candidate);
  const row = {
    zoneId,
    instanceId: candidate.instanceId,
    assetId: candidate.assetId,
    assetClass: candidate.assetClass,
    kind: candidate.kind,
    sourceZoneId: candidate.sourceZoneId,
    flags: record.flags ?? null,
    x: round(record.x),
    y: round(record.y),
    elevationWorld: round(elevation),
    originTerrainZ: round(anchorTerrain),
    yawRadians: record.yawRadians,
    scale: record.scale,
    componentCount: componentRows.length,
    vertexCount: finiteCount,
    worldMinY: round(worldMinY),
    worldMaxY: round(worldMaxY),
    wholeMinOffsetFromElevation: round(wholeMinOffset),
    belowOriginDepth: round(Math.max(0, -wholeMinOffset)),
    terrainMin: round(terrainMin),
    terrainMax: round(terrainMax),
    terrainRange: round(terrainMax - terrainMin),
    supportBandMinY: round(worldMinY),
    supportBandMaxY: round(wholeBandMaxY),
    supportBandHeight: round(wholeBandMaxY - worldMinY),
    supportVertexCount: supportCount,
    supportGapMin: round(supportGapMin),
    supportGapMax: round(supportGapMax),
    supportGapMean: round(supportGapSum / supportCount),
    reportSupportGapMin: round(candidate.supportGapMin),
    anchorGap: round(anchorGap),
    worstVertexIndex,
    worstPrimitiveIndex,
    worstComponentIndex,
    worstWorldY: round(worstY),
    worstTerrainZ: round(worstTerrainZ),
    worstGeometryOffset: round(worstGeometryOffset),
    worstTerrainDelta: round(worstTerrainDelta),
    residualVsAnchorPlusMin: round(residualVsAnchorPlusMin),
    supportTerrainMin: round(supportTerrainMin),
    supportTerrainMax: round(supportTerrainMax),
    supportTerrainRange: round(supportTerrainMax - supportTerrainMin),
    anchorTerrainAboveWorst: round(anchorTerrain - worstTerrainZ),
    termsExceed3: decompRowTerms(
      anchorGap,
      wholeMinOffset,
      worstGeometryOffset,
      worstTerrainDelta,
    ),
    triggers,
    triggerCodes: triggerCodesFor(triggers),
  };
  return { row, componentRows };
}

function compactCandidateRow(row) {
  return {
    zoneId: row.zoneId,
    instanceId: row.instanceId,
    assetId: row.assetId,
    assetClass: row.assetClass,
    kind: row.kind,
    sourceZoneId: row.sourceZoneId,
    flags: row.flags,
    x: row.x,
    y: row.y,
    elevationWorld: row.elevationWorld,
    originTerrainZ: row.originTerrainZ,
    yawRadians: row.yawRadians,
    scale: row.scale,
    componentCount: row.componentCount,
    vertexCount: row.vertexCount,
    worldMinY: row.worldMinY,
    worldMaxY: row.worldMaxY,
    wholeMinOffsetFromElevation: row.wholeMinOffsetFromElevation,
    belowOriginDepth: row.belowOriginDepth,
    terrainMin: row.terrainMin,
    terrainMax: row.terrainMax,
    terrainRange: row.terrainRange,
    supportBandMinY: row.supportBandMinY,
    supportBandMaxY: row.supportBandMaxY,
    supportBandHeight: row.supportBandHeight,
    supportVertexCount: row.supportVertexCount,
    supportGapMin: row.supportGapMin,
    supportGapMax: row.supportGapMax,
    supportGapMean: row.supportGapMean,
    reportSupportGapMin: row.reportSupportGapMin,
    anchorGap: row.anchorGap,
    worstVertexIndex: row.worstVertexIndex,
    worstPrimitiveIndex: row.worstPrimitiveIndex,
    worstComponentIndex: row.worstComponentIndex,
    worstWorldY: row.worstWorldY,
    worstTerrainZ: row.worstTerrainZ,
    worstGeometryOffset: row.worstGeometryOffset,
    worstTerrainDelta: row.worstTerrainDelta,
    residualVsAnchorPlusMin: row.residualVsAnchorPlusMin,
    supportTerrainMin: row.supportTerrainMin,
    supportTerrainMax: row.supportTerrainMax,
    supportTerrainRange: row.supportTerrainRange,
    anchorTerrainAboveWorst: row.anchorTerrainAboveWorst,
    termsExceed3: row.termsExceed3,
    triggers: row.triggers,
    triggerCodes: row.triggerCodes,
  };
}

function topCandidateExample(row) {
  return {
    instanceId: row.instanceId,
    zoneId: row.zoneId,
    assetId: row.assetId,
    assetClass: row.assetClass,
    flags: row.flags,
    supportGapMin: row.supportGapMin,
    anchorGap: row.anchorGap,
    wholeMinOffsetFromElevation: row.wholeMinOffsetFromElevation,
    worstGeometryOffset: row.worstGeometryOffset,
    worstTerrainDelta: row.worstTerrainDelta,
    residualVsAnchorPlusMin: row.residualVsAnchorPlusMin,
    supportTerrainRange: row.supportTerrainRange,
    terrainRange: row.terrainRange,
    componentCount: row.componentCount,
    worstComponentIndex: row.worstComponentIndex,
    termsExceed3: row.termsExceed3,
    triggers: row.triggers,
  };
}

function selectedComponentProjection(component) {
  const primitiveRows = component.primitiveRows.slice(0, 3);
  return {
    componentIndex: component.componentIndex,
    primitiveIndices: component.primitiveIndices,
    primitiveCount: component.primitiveCount,
    vertexCount: component.vertexCount,
    worldMinY: component.worldMinY,
    worldMaxY: component.worldMaxY,
    minOffsetFromElevation: component.minOffsetFromElevation,
    belowOriginDepth: component.belowOriginDepth,
    terrainMin: component.terrainMin,
    terrainMax: component.terrainMax,
    terrainRange: component.terrainRange,
    supportVertexCount: component.supportVertexCount,
    supportGapMin: component.supportGapMin,
    supportGapMax: component.supportGapMax,
    worstVertexIndex: component.worstVertexIndex,
    worstAnchorGap: component.worstAnchorGap,
    worstGeometryOffset: component.worstGeometryOffset,
    worstTerrainDelta: component.worstTerrainDelta,
    residualVsAnchorPlusMin: component.residualVsAnchorPlusMin,
    triggers: component.triggers,
    selectedPrimitiveCount: primitiveRows.length,
    primitiveRowsOmitted: Math.max(
      0,
      component.primitiveRows.length - primitiveRows.length,
    ),
    primitiveRows,
  };
}

export function analyzeRfW060TerrainDecomposition(bundle) {
  const samplers = buildTerrainSamplers(bundle);
  const decodedMeshCache = new Map();
  function decodeMesh(assetId) {
    if (decodedMeshCache.has(assetId)) {
      return decodedMeshCache.get(assetId);
    }
    const mesh = bundle.modules.getEnvironmentMeshPackage(assetId);
    const primitives = [];
    let vertexCount = 0;
    for (
      let primitiveIndex = 0;
      primitiveIndex < mesh.lods[0].primitives.length;
      primitiveIndex += 1
    ) {
      const primitive = mesh.lods[0].primitives[primitiveIndex];
      const geometry = bundle.modules.decodePrimitiveGeometry(primitive);
      const positions = geometry.positions;
      primitives.push({
        primitiveIndex,
        componentIndex: String(primitive.componentIndex ?? 0),
        shapeBlockIndex: primitive.shapeBlockIndex ?? null,
        positions,
        vertexCount: Math.floor(positions.length / 3),
      });
      vertexCount += Math.floor(positions.length / 3);
    }
    const result = { mesh, primitives, vertexCount };
    decodedMeshCache.set(assetId, result);
    return result;
  }

  const layoutRecordByZone = new Map();
  for (const zoneId of RF_W060_ZONE_IDS) {
    const layout = bundle.buildingAudits[zoneId].layout;
    layoutRecordByZone.set(
      zoneId,
      new Map(layout.records.map((record) => [record.instanceId, record])),
    );
  }

  const fullRows = [];
  const verification = {
    candidates: bundle.rawCandidateCount,
    processed: 0,
    unmatchedReportGap: [],
    unmatchedReportSupportCount: [],
  };
  for (const zoneId of RF_W060_ZONE_IDS) {
    const candidates =
      bundle.buildingAudits[zoneId].audit.groundingMismatchCandidates;
    for (const candidate of candidates) {
      const record = layoutRecordByZone.get(zoneId)?.get(candidate.instanceId);
      if (!record) {
        throw new Error(
          `missing layout record for candidate: ${candidate.instanceId}`,
        );
      }
      const decoded = decodeMesh(record.assetId);
      const { row, componentRows } = decomposeOneCandidate({
        zoneId,
        candidate,
        record,
        decoded,
        sampler: samplers.get(zoneId),
        modelMatrix: bundle.modules.buildEnvironmentModelMatrix,
      });
      if (
        Math.abs(
          (row.supportGapMin ?? NaN) - (candidate.supportGapMin ?? NaN),
        ) > 0.02
      ) {
        verification.unmatchedReportGap.push({
          instanceId: candidate.instanceId,
          recomputed: row.supportGapMin,
          report: candidate.supportGapMin,
        });
      }
      if (row.supportVertexCount !== candidate.supportVertexCount) {
        verification.unmatchedReportSupportCount.push({
          instanceId: candidate.instanceId,
          recomputed: row.supportVertexCount,
          report: candidate.supportVertexCount,
        });
      }
      fullRows.push({ row, componentRows });
      verification.processed += 1;
    }
  }
  const rows = fullRows.map((entry) => entry.row);
  const byClass = {};
  for (const assetClass of ['environment-group', 'building', 'bridge']) {
    byClass[assetClass] = summarizeDecompositionRows(
      rows.filter((row) => row.assetClass === assetClass),
    );
  }
  const byZone = Object.fromEntries(
    RF_W060_ZONE_IDS.map((zoneId) => [
      zoneId,
      summarizeDecompositionRows(
        rows.filter((row) => row.zoneId === zoneId),
      ),
    ]),
  );
  const topSupportGap = [...rows]
    .sort(
      (left, right) => (
        left.supportGapMin - right.supportGapMin
        || left.instanceId.localeCompare(right.instanceId)
      ),
    )
    .slice(0, 20)
    .map(topCandidateExample);
  const topResidual = [...rows]
    .sort(
      (left, right) => (
        left.residualVsAnchorPlusMin - right.residualVsAnchorPlusMin
        || left.instanceId.localeCompare(right.instanceId)
      ),
    )
    .slice(0, 20)
    .map(topCandidateExample);
  const unexplainedRows = rows
    .filter((row) => (
      !row.termsExceed3.anchorBelowTerrain
      && !row.termsExceed3.worstVertexBelowOrigin
      && !row.termsExceed3.terrainRiseAtWorstVertex
    ))
    .sort(
      (left, right) => (
        left.supportGapMin - right.supportGapMin
        || left.instanceId.localeCompare(right.instanceId)
      ),
    );
  const unexplainedExamples = unexplainedRows
    .slice(0, 20)
    .map((row) => ({
      instanceId: row.instanceId,
      zoneId: row.zoneId,
      assetId: row.assetId,
      assetClass: row.assetClass,
      supportGapMin: row.supportGapMin,
      anchorGap: row.anchorGap,
      worstGeometryOffset: row.worstGeometryOffset,
      worstTerrainDelta: row.worstTerrainDelta,
      supportTerrainRange: row.supportTerrainRange,
    }));

  const fullById = new Map(
    fullRows.map((entry) => [entry.row.instanceId, entry]),
  );
  const rowById = new Map(rows.map((row) => [row.instanceId, row]));
  const selectionReasons = new Map();
  const addSelection = (instanceId, reason) => {
    if (!rowById.has(instanceId)) return;
    if (!selectionReasons.has(instanceId)) {
      selectionReasons.set(instanceId, []);
    }
    const reasons = selectionReasons.get(instanceId);
    if (!reasons.includes(reason)) reasons.push(reason);
  };
  for (
    const instanceId of RF_W060_RAW_PARITY_REPRESENTATIVE_IDS
  ) {
    addSelection(instanceId, 'raw-parity-representative');
  }
  for (const instanceId of RF_W060_SELECTED_SCREENING_IDS) {
    addSelection(instanceId, 'high-resolution-terrain-screen');
  }
  for (const instanceId of topSupportGap.slice(0, 5).map((row) => row.instanceId)) {
    addSelection(instanceId, 'top-support-gap');
  }
  for (const instanceId of topResidual.slice(0, 5).map((row) => row.instanceId)) {
    addSelection(instanceId, 'top-residual');
  }
  for (
    const instanceId of unexplainedExamples
      .slice(0, 5)
      .map((row) => row.instanceId)
  ) {
    addSelection(instanceId, 'worst-no-exceeding-term');
  }
  const selectedIds = [...selectionReasons.keys()]
    .slice(0, RF_W060_SELECTED_DETAIL_LIMIT);
  const selectedDetails = selectedIds.map((instanceId) => {
    const full = fullById.get(instanceId);
    const componentRows = [...full.componentRows].sort(
      (left, right) => (
        left.supportGapMin - right.supportGapMin
        || Number(left.componentIndex) - Number(right.componentIndex)
      ),
    );
    const selectedComponents = componentRows.slice(0, 8);
    return {
      instanceId,
      selectionReasons: selectionReasons.get(instanceId),
      candidate: compactCandidateRow(full.row),
      componentDetail: {
        componentCount: componentRows.length,
        triggeringComponentCount: componentRows.filter(
          (component) => component.triggers,
        ).length,
        selectedComponentCount: selectedComponents.length,
        componentsOmitted: Math.max(
          0,
          componentRows.length - selectedComponents.length,
        ),
        selectionPolicy:
          'up to 8 components sorted by lowest supportGapMin; up to 3 '
          + 'primitives per component sorted by lowest supportGapMin',
        components: selectedComponents.map(selectedComponentProjection),
      },
    };
  });

  return {
    rule:
      'Candidates are recomputed directly from '
      + 'collectBuildingGroundingAudits().groundingMismatchCandidates using '
      + 'decoded Web primitives, the lowest 5% support band and the '
      + 'authoritative bilinear terrain sampler.',
    thresholdMeters: RF_W060_GAP_THRESHOLD_METERS,
    verification,
    summary: summarizeDecompositionRows(rows, RF_W060_ZONE_IDS),
    byClass,
    byZone,
    candidates: rows.map(compactCandidateRow),
    topSupportGap,
    topResidual,
    unexplainedExamples,
    selectedDetails: {
      limit: RF_W060_SELECTED_DETAIL_LIMIT,
      selectedCount: selectedDetails.length,
      selectionPolicy:
        'priority order: raw-parity representatives, fixed terrain-screen '
        + 'cases, top support gaps, top residuals and worst cases where no '
        + 'anchor/worst-vertex/terrain-rise term individually exceeds 3m; '
        + 'bounded to the first 20 unique instances',
      items: selectedDetails,
    },
  };
}

function transformedXzCorners(record, mesh, modelMatrix) {
  const matrix = modelMatrix(record, {
    elevation: record.elevationWorld,
    bounds: mesh.bounds,
    recommendedScale: mesh.recommendedScale,
    anchorToTerrain: false,
  }).matrix;
  const { min, max } = mesh.bounds;
  const points = [];
  for (const x of [min[0], max[0]]) {
    for (const y of [min[1], max[1]]) {
      for (const z of [min[2], max[2]]) {
        points.push([
          matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
          matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
        ]);
      }
    }
  }
  return {
    minX: Math.min(...points.map((point) => point[0])),
    maxX: Math.max(...points.map((point) => point[0])),
    minZ: Math.min(...points.map((point) => point[1])),
    maxZ: Math.max(...points.map((point) => point[1])),
  };
}

export function analyzeRfW060TerrainFootprintScreening(
  bundle,
  candidateRows,
) {
  const samplerByZone = buildTerrainSamplers(bundle);
  const rowById = new Map(candidateRows.map((row) => [row.instanceId, row]));
  const rows = [];
  for (const instanceId of RF_W060_SELECTED_SCREENING_IDS) {
    const row = rowById.get(instanceId);
    if (!row) {
      throw new Error(`terrain screening candidate missing: ${instanceId}`);
    }
    const layout = bundle.buildingAudits[row.zoneId].layout;
    const record = layout.records.find(
      (candidate) => candidate.instanceId === instanceId,
    );
    if (!record) {
      throw new Error(`terrain screening layout record missing: ${instanceId}`);
    }
    const mesh = bundle.modules.getEnvironmentMeshPackage(record.assetId);
    const corners = transformedXzCorners(
      record,
      mesh,
      bundle.modules.buildEnvironmentModelMatrix,
    );
    const sampler = samplerByZone.get(row.zoneId);
    const anchorSample = sampler.sample(record.x, record.y);
    const anchorTerrainZ = Number(anchorSample?.z);
    const gridSamples = [];
    let gridTerrainMin = Infinity;
    let gridTerrainMax = -Infinity;
    let gridTerrainSum = 0;
    let gridMissingCount = 0;
    for (let xIndex = 0; xIndex < RF_W060_SCREEN_GRID_SIZE; xIndex += 1) {
      const x = corners.minX
        + (corners.maxX - corners.minX)
        * (xIndex / (RF_W060_SCREEN_GRID_SIZE - 1));
      for (let zIndex = 0; zIndex < RF_W060_SCREEN_GRID_SIZE; zIndex += 1) {
        const z = corners.minZ
          + (corners.maxZ - corners.minZ)
          * (zIndex / (RF_W060_SCREEN_GRID_SIZE - 1));
        const sample = sampler.sample(x, z);
        const terrainZ = sample && finiteNumber(Number(sample.z))
          ? Number(sample.z)
          : NaN;
        if (!finiteNumber(terrainZ)) {
          gridMissingCount += 1;
          continue;
        }
        gridTerrainMin = Math.min(gridTerrainMin, terrainZ);
        gridTerrainMax = Math.max(gridTerrainMax, terrainZ);
        gridTerrainSum += terrainZ;
        gridSamples.push(terrainZ);
      }
    }
    const midX = (corners.minX + corners.maxX) * 0.5;
    const midZ = (corners.minZ + corners.maxZ) * 0.5;
    const xCutAtMidZ = [];
    const zCutAtMidX = [];
    for (
      let index = 0;
      index < RF_W060_SCREEN_CUT_STEP_COUNT;
      index += 1
    ) {
      const fraction = index / (RF_W060_SCREEN_CUT_STEP_COUNT - 1);
      const x = corners.minX + (corners.maxX - corners.minX) * fraction;
      const z = corners.minZ + (corners.maxZ - corners.minZ) * fraction;
      const xSample = sampler.sample(x, midZ);
      const zSample = sampler.sample(midX, z);
      xCutAtMidZ.push({
        x: round(x, 4),
        terrainZ: xSample ? round(xSample.z, 4) : null,
      });
      zCutAtMidX.push({
        z: round(z, 4),
        terrainZ: zSample ? round(zSample.z, 4) : null,
      });
    }
    const gridSampleCount = gridSamples.length;
    rows.push({
      instanceId,
      zoneId: row.zoneId,
      assetId: record.assetId,
      assetClass: row.assetClass,
      flags: record.flags ?? null,
      elevationWorld: round(record.elevationWorld),
      anchorTerrainZ: round(anchorTerrainZ),
      anchorGap: round(record.elevationWorld - anchorTerrainZ),
      footprintXzAabb: {
        minX: round(corners.minX, 4),
        maxX: round(corners.maxX, 4),
        minZ: round(corners.minZ, 4),
        maxZ: round(corners.maxZ, 4),
        width: round(corners.maxX - corners.minX, 4),
        depth: round(corners.maxZ - corners.minZ, 4),
      },
      grid: {
        size: RF_W060_SCREEN_GRID_SIZE,
        expectedSampleCount:
          RF_W060_SCREEN_GRID_SIZE * RF_W060_SCREEN_GRID_SIZE,
        sampleCount: gridSampleCount,
        missingSampleCount: gridMissingCount,
        terrainMin: gridSampleCount ? round(gridTerrainMin, 4) : null,
        terrainMax: gridSampleCount ? round(gridTerrainMax, 4) : null,
        terrainRange: gridSampleCount
          ? round(gridTerrainMax - gridTerrainMin, 4)
          : null,
        terrainMean: gridSampleCount
          ? round(gridTerrainSum / gridSampleCount, 4)
          : null,
        anchorMinusGridMin: gridSampleCount
          ? round(record.elevationWorld - gridTerrainMin, 4)
          : null,
        anchorMinusGridMax: gridSampleCount
          ? round(record.elevationWorld - gridTerrainMax, 4)
          : null,
        terrainRangeExceeds3m: gridSampleCount
          ? gridTerrainMax - gridTerrainMin > RF_W060_GAP_THRESHOLD_METERS
          : null,
      },
      cuts: {
        stepCount: RF_W060_SCREEN_CUT_STEP_COUNT,
        xCutAtMidZ,
        zCutAtMidX,
      },
      triggers: row.triggers,
      screenFlags: {
        evidenceGrade: RF_W060_EVIDENCE_GRADE,
        staticOnly: true,
        runtimeClaim: false,
      },
    });
  }
  return {
    evidenceGrade: RF_W060_EVIDENCE_GRADE,
    staticOnly: true,
    runtimeClaim: false,
    rule:
      'Deterministic 9x9 footprint AABB grid plus 17-sample center X/Z cuts '
      + 'against authoritative server terrain. This is high-resolution static '
      + 'screening only, not triangle contact or runtime defect proof.',
    selectedInstanceIds: [...RF_W060_SELECTED_SCREENING_IDS],
    collectedAtMode: 'deterministic-static',
    rows,
  };
}

function makeReportCheck(passed, failureCodes = [], details = {}) {
  const uniqueCodes = [...new Set(failureCodes)].sort();
  return {
    status: passed && uniqueCodes.length === 0 ? 'PASS' : 'FAIL',
    failureCodes: uniqueCodes,
    details,
  };
}

function countRows(rows, keyResolver) {
  const counts = {};
  for (const row of rows) {
    addCount(counts, keyResolver(row));
  }
  return counts;
}

function buildReportSummary({
  rawParity,
  decomposition,
  screening,
}) {
  const candidates = decomposition.candidates;
  return {
    zonesEvaluated: RF_W060_ZONE_IDS.length,
    rawCandidateCount: candidates.length,
    candidateClassCounts: countRows(
      candidates,
      (row) => row.assetClass,
    ),
    candidateZoneCounts: Object.fromEntries(
      RF_W060_ZONE_IDS.map((zoneId) => [
        zoneId,
        candidates.filter((row) => row.zoneId === zoneId).length,
      ]),
    ),
    decompositionCounts: { ...decomposition.summary.counts },
    supportGap: { ...decomposition.summary.supportGap },
    selectedDetailCount: decomposition.selectedDetails.selectedCount,
    terrainScreenCount: screening.rows.length,
    terrainScreenGridSize: RF_W060_SCREEN_GRID_SIZE,
    terrainScreenCutStepCount: RF_W060_SCREEN_CUT_STEP_COUNT,
    rawParity: {
      groupInstances: rawParity.parity.groupInstances,
      components: rawParity.parity.components,
      primitives: rawParity.parity.primitives,
      vertices: rawParity.parity.vertices,
      exactMaxAbsError: rawParity.parity.exactMaxAbsError,
      preFloat32WebTwoStageMaxAbsClientUnits:
        rawParity.parity.preFloat32WebTwoStageMaxAbsClientUnits,
      groupAssetsPrepared:
        rawParity.rawMappingVerification.groupAssetsPrepared,
      rawGroupTableRowsVerified:
        rawParity.rawMappingVerification.rawGroupTableRowsVerified,
      rawNifModelsResolved:
        rawParity.rawMappingVerification.rawNifModelsResolved,
      storedModelLookups:
        rawParity.rawMappingVerification.storedModelLookups,
      synthesizedParticleShapes:
        rawParity.rawMappingVerification.synthesizedParticleShapes,
    },
    nifStateCensus: {
      referencedModelNifCount:
        rawParity.nifStateCensus.modelLevel.referencedModelNifCount,
      modelShapes: rawParity.nifStateCensus.modelLevel.totalShapes,
      modelAppCulledShapes:
        rawParity.nifStateCensus.modelLevel.appCulledShapes,
      modelVisibleShapes:
        rawParity.nifStateCensus.modelLevel.visibleShapes,
      lookupCount:
        rawParity.nifStateCensus.lookupLevel.componentModelLookupCount,
      lookupShapes: rawParity.nifStateCensus.lookupLevel.totalShapes,
      lookupAppCulledShapes:
        rawParity.nifStateCensus.lookupLevel.appCulledShapes,
      lookupVisibleShapes:
        rawParity.nifStateCensus.lookupLevel.visibleShapes,
      lookupExplicitStencilShapes:
        rawParity.nifStateCensus.lookupLevel.visibleExplicitStencil,
      lookupMissingStencilShapes:
        rawParity.nifStateCensus.lookupLevel.visibleMissingStencil,
      lookupZBufferCoveredShapes:
        rawParity.nifStateCensus.lookupLevel.visibleWithZBuffer,
    },
    defaultPropertyDescriptorChainStatus:
      'unresolved',
    stateExportPrimitiveCount:
      rawParity.exportConsumerBoundary.export.exportedPrimitiveCount,
    stateExportVertexCount:
      rawParity.exportConsumerBoundary.export.exportedVertexCount,
  };
}

export function evaluateRfW060BuildingTerrainStateQA(bundle) {
  if (!bundle || typeof bundle !== 'object') {
    throw inputError('RF-W060 evaluation bundle is missing');
  }
  const binaryStateContract = analyzeRfW060BinaryStateContract(
    bundle.files.clientBinary,
  );
  const rawParity = analyzeRfW060RawParity(bundle);
  const terrainDecomposition = analyzeRfW060TerrainDecomposition(bundle);
  const terrainFootprintScreening =
    analyzeRfW060TerrainFootprintScreening(
      bundle,
      terrainDecomposition.candidates,
    );

  const inputFailures = [];
  if (
    bundle.inputMetadata?.files?.length !== INPUT_KEYS.length
    || bundle.inputMetadata?.allFrozenHashesMatched !== true
  ) {
    inputFailures.push('frozen-input-integrity-failed');
  }
  for (let index = 0; index < INPUT_KEYS.length; index += 1) {
    const key = INPUT_KEYS[index];
    const expected = RF_W060_FROZEN_INPUTS[key];
    const actual = bundle.inputMetadata?.files?.[index];
    if (
      actual?.key !== key
      || actual?.path !== expected.relativePath
      || actual?.actualBytes !== expected.bytes
      || actual?.actualSha256 !== expected.sha256
      || actual?.bytesMatched !== true
      || actual?.sha256Matched !== true
    ) {
      inputFailures.push(`frozen-input-mismatch:${key}`);
    }
  }
  if (
    bundle.inputMetadata?.terrainHeightFiles?.length !==
      RF_W060_ZONE_IDS.length
  ) {
    inputFailures.push('terrain-height-input-invalid');
  }
  const inputCheck = makeReportCheck(
    inputFailures.length === 0,
    inputFailures,
    {
      frozenInputCount: INPUT_KEYS.length,
      terrainHeightFileCount:
        bundle.inputMetadata?.terrainHeightFiles?.length ?? 0,
    },
  );

  const binaryIntegrityFailures = [];
  if (!binaryStateContract.gates.functionHashesMatch) {
    binaryIntegrityFailures.push('binary-function-hash-mismatch');
  }
  if (!binaryStateContract.gates.writeBytesMatch) {
    binaryIntegrityFailures.push('binary-write-byte-mismatch');
  }
  if (!binaryStateContract.gates.callSiteListsMatch) {
    binaryIntegrityFailures.push('binary-call-sites-mismatch');
  }
  const binaryIntegrityCheck = makeReportCheck(
    binaryIntegrityFailures.length === 0,
    binaryIntegrityFailures,
    {
      functionCount: binaryStateContract.functions.length,
      functionHashesMatch:
        binaryStateContract.gates.functionHashesMatch,
      callSiteListsMatch:
        binaryStateContract.gates.callSiteListsMatch,
    },
  );
  const defaultStateFailures = [];
  if (
    binaryStateContract.defaultDescriptorChain.status !== 'unresolved'
  ) {
    defaultStateFailures.push(
      'default-property-descriptor-chain-unexpectedly-resolved',
    );
  }
  defaultStateFailures.push(
    'default-property-descriptor-chain-unresolved',
    'default-state-semantics-unproven',
  );
  const defaultStateCheck = makeReportCheck(
    false,
    defaultStateFailures,
    {
      status: binaryStateContract.defaultDescriptorChain.status,
      notProven:
        binaryStateContract.defaultDescriptorChain.notProven,
    },
  );

  const decompositionVerificationFailures = [];
  if (
    terrainDecomposition.verification.candidates !==
      terrainDecomposition.verification.processed
  ) {
    decompositionVerificationFailures.push(
      'terrain-decomposition-incomplete',
    );
  }
  if (
    terrainDecomposition.verification.unmatchedReportGap.length > 0
    || terrainDecomposition.verification.unmatchedReportSupportCount.length > 0
  ) {
    decompositionVerificationFailures.push(
      'terrain-decomposition-recompute-mismatch',
    );
  }
  const recomputationCheck = makeReportCheck(
    decompositionVerificationFailures.length === 0,
    decompositionVerificationFailures,
    {
      rawCandidateCount: bundle.rawCandidateCount,
      processed: terrainDecomposition.verification.processed,
      unmatchedReportGap:
        terrainDecomposition.verification.unmatchedReportGap.length,
      unmatchedReportSupportCount:
        terrainDecomposition.verification
          .unmatchedReportSupportCount.length,
    },
  );
  const candidateCheck = makeReportCheck(
    terrainDecomposition.candidates.length === 0,
    terrainDecomposition.candidates.length === 0
      ? []
      : ['grounding-mismatch-candidates'],
    {
      candidateCount: terrainDecomposition.candidates.length,
      byClass: countRows(
        terrainDecomposition.candidates,
        (row) => row.assetClass,
      ),
    },
  );

  const parityFailures = [];
  if (
    rawParity.rawMappingVerification.groupAssetsPrepared !== 40
    || rawParity.rawMappingVerification.rawGroupTableRowsVerified !== 302
    || rawParity.rawMappingVerification.rawGroupInstancesMapped !== 302
    || rawParity.rawMappingVerification.rawNifModelsResolved !== 149
    || rawParity.rawMappingVerification.storedModelLookups !== 813
    || rawParity.rawMappingVerification.rawNifHashesVerified !== 813
    || rawParity.rawMappingVerification.parsedNifModels !== 149
    || rawParity.rawMappingVerification.nonIdentityNifRoots !== 0
    || rawParity.rawMappingVerification.synthesizedParticleShapes !== 13
  ) {
    parityFailures.push('raw-client-web-mapping-mismatch');
  }
  if (
    rawParity.parity.groupInstances !== 302
    || rawParity.parity.components !== 4186
    || rawParity.parity.primitives !== 10194
    || rawParity.parity.vertices !== 981988
  ) {
    parityFailures.push('raw-client-web-count-mismatch');
  }
  if (
    !finiteNumber(rawParity.parity.exactMaxAbsError)
    || rawParity.parity.exactMaxAbsError > 0.001
    || rawParity.parity.preFloat32WebTwoStageMaxAbsClientUnits > 1e-8
  ) {
    parityFailures.push('raw-client-web-error-threshold');
  }
  if (!rawParity.rawMappingVerification.exportedVisibleShapesMatchLookupCensus) {
    parityFailures.push('raw-visible-export-count-mismatch');
  }
  const rawParityCheck = makeReportCheck(
    parityFailures.length === 0,
    parityFailures,
    {
      groupInstances: rawParity.parity.groupInstances,
      components: rawParity.parity.components,
      primitives: rawParity.parity.primitives,
      vertices: rawParity.parity.vertices,
      exactMaxAbsError: rawParity.parity.exactMaxAbsError,
      preFloat32WebTwoStageMaxAbsClientUnits:
        rawParity.parity.preFloat32WebTwoStageMaxAbsClientUnits,
    },
  );

  const census = rawParity.nifStateCensus;
  const censusFailures = [];
  if (
    !census.consistency.modelVisibleEqualsExported
    || !census.consistency.lookupVisibleEqualsExported
    || !census.consistency.lookupExportedEqualsWebGroupPrimitives
    || !census.consistency.allVisibleShapesHaveZBuffer
  ) {
    censusFailures.push('nif-state-census-inconsistent');
  }
  if (
    census.modelLevel.totalShapes !== 6707
    || census.modelLevel.appCulledShapes !== 5667
    || census.modelLevel.visibleShapes !== 1040
    || census.modelLevel.visibleExplicitStencil !== 21
    || census.modelLevel.visibleWithZBuffer !== 1040
  ) {
    censusFailures.push('model-level-nif-state-count-mismatch');
  }
  if (
    census.lookupLevel.componentModelLookupCount !== 813
    || census.lookupLevel.totalShapes !== 12743
    || census.lookupLevel.appCulledShapes !== 10025
    || census.lookupLevel.visibleShapes !== 2718
    || census.lookupLevel.visibleExplicitStencil !== 58
    || census.lookupLevel.visibleMissingStencil !== 2660
    || census.lookupLevel.visibleWithZBuffer !== 2718
    || census.lookupLevel.rotatingParticleShapes !== 28
  ) {
    censusFailures.push('lookup-level-nif-state-count-mismatch');
  }
  const censusCheck = makeReportCheck(
    censusFailures.length === 0,
    censusFailures,
    {
      referencedModelNifCount:
        census.modelLevel.referencedModelNifCount,
      modelShapes: census.modelLevel.totalShapes,
      modelVisibleShapes: census.modelLevel.visibleShapes,
      lookupCount:
        census.lookupLevel.componentModelLookupCount,
      lookupShapes: census.lookupLevel.totalShapes,
      lookupVisibleShapes: census.lookupLevel.visibleShapes,
    },
  );

  const boundary = rawParity.exportConsumerBoundary;
  const stateBoundaryFailures = [];
  if (!boundary.gates.exportStateFieldsMissing) {
    stateBoundaryFailures.push('nif-state-export-fields-present');
  } else {
    stateBoundaryFailures.push('nif-state-export-fields-missing');
  }
  if (!boundary.export.exportVisibleShapeCountMatchesRaw) {
    stateBoundaryFailures.push('nif-state-export-count-mismatch');
  }
  if (!boundary.consumer.environmentPathStencilOrDepthPropertyReference) {
    stateBoundaryFailures.push('environment-state-consumer-loss');
  }
  stateBoundaryFailures.push(
    'original-nif-state-semantics-not-established',
  );
  const stateBoundaryCheck = makeReportCheck(
    false,
    stateBoundaryFailures,
    {
      exportedPrimitives: boundary.export.exportedPrimitiveCount,
      exportedVertices: boundary.export.exportedVertexCount,
      allPrimitivesDoubleSided:
        boundary.export.allPrimitivesDoubleSided,
      environmentPathStencilOrDepthPropertyReference:
        boundary.consumer.environmentPathStencilOrDepthPropertyReference,
      waterSeparateZBufferContractPresent:
        boundary.consumer.waterSeparateZBufferContractPresent,
    },
  );

  const decompositionFailures = [];
  const counts = terrainDecomposition.summary.counts;
  if (counts.noTermExceeds3 > 0) {
    decompositionFailures.push(
      'terrain-decomposition-unexplained',
    );
  }
  if (counts.residualBeyond3 > 0) {
    decompositionFailures.push(
      'terrain-decomposition-residual-beyond-3m',
    );
  }
  const decompositionCheck = makeReportCheck(
    decompositionFailures.length === 0,
    decompositionFailures,
    {
      candidateCount: terrainDecomposition.candidates.length,
      decompositionCounts: { ...counts },
    },
  );

  const screenFailures = [];
  if (
    terrainFootprintScreening.rows.length !==
      RF_W060_SELECTED_SCREENING_IDS.length
  ) {
    screenFailures.push('terrain-screen-row-count-mismatch');
  }
  for (const row of terrainFootprintScreening.rows) {
    if (
      row.grid.sampleCount
        !== RF_W060_SCREEN_GRID_SIZE * RF_W060_SCREEN_GRID_SIZE
      || row.grid.missingSampleCount !== 0
    ) {
      screenFailures.push(
        `terrain-screen-grid-incomplete:${row.instanceId}`,
      );
    }
    if (
      row.cuts.xCutAtMidZ.some((entry) => entry.terrainZ === null)
      || row.cuts.zCutAtMidX.some((entry) => entry.terrainZ === null)
    ) {
      screenFailures.push(
        `terrain-screen-cut-incomplete:${row.instanceId}`,
      );
    }
  }
  const screeningCheck = makeReportCheck(
    screenFailures.length === 0,
    screenFailures,
    {
      rowCount: terrainFootprintScreening.rows.length,
      gridSize: RF_W060_SCREEN_GRID_SIZE,
      cutStepCount: RF_W060_SCREEN_CUT_STEP_COUNT,
    },
  );

  const runtimeCheck = makeReportCheck(
    false,
    ['runtime-adjudication-required'],
    {
      runtimeClaim: false,
      originalParityClaimed: false,
      requiredNextEvidence:
        'original-client rendering or runtime trace of absent-property '
        + 'defaults, plus terrain/state adjudication before product changes',
    },
  );

  const checks = {
    inputIntegrity: inputCheck,
    binaryFunctionIntegrity: binaryIntegrityCheck,
    binaryDefaultStateSemantics: defaultStateCheck,
    buildingGroundingRecomputation: recomputationCheck,
    groundingCandidates: candidateCheck,
    rawClientWebParity: rawParityCheck,
    nifStateCensus: censusCheck,
    stateExportConsumerBoundary: stateBoundaryCheck,
    terrainDecomposition: decompositionCheck,
    terrainFootprintScreening: screeningCheck,
    runtimeAdjudication: runtimeCheck,
  };
  const failureCodes = [...new Set(
    Object.values(checks).flatMap((check) => check.failureCodes),
  )].sort();
  const status = failureCodes.length === 0 ? 'PASS' : 'FAIL';
  const summary = buildReportSummary({
    rawParity,
    decomposition: terrainDecomposition,
    screening: terrainFootprintScreening,
  });

  return {
    schema: RF_W060_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W060_WORK_ITEM,
    generatedAt: bundle.generatedAt ?? null,
    status,
    evidenceGrade: RF_W060_EVIDENCE_GRADE,
    evidenceBoundary: { ...RF_W060_EVIDENCE_BOUNDARY },
    failureFallback: { ...RF_W060_FAILURE_FALLBACK },
    scope: {
      zoneIds: [...RF_W060_ZONE_IDS],
      gapThresholdMeters: RF_W060_GAP_THRESHOLD_METERS,
      screeningInstanceIds: [...RF_W060_SELECTED_SCREENING_IDS],
      rawParityRepresentativeIds: [
        ...RF_W060_RAW_PARITY_REPRESENTATIVE_IDS,
      ],
      selectedDetailLimit: RF_W060_SELECTED_DETAIL_LIMIT,
      screeningGridSize: RF_W060_SCREEN_GRID_SIZE,
      screeningCutStepCount: RF_W060_SCREEN_CUT_STEP_COUNT,
    },
    authorization: {
      productMutationAllowed: false,
      productChangesApplied: false,
      readOnly: true,
      networkUsed: false,
      databaseAccess: false,
      gitWritePerformed: false,
    },
    inputs: bundle.inputMetadata,
    checks,
    failureCodes,
    summary,
    binaryStateContract,
    rawClientWebParity: {
      rawPackageVerification: rawParity.rawPackageVerification,
      rawTableVerification: rawParity.rawTableVerification,
      rawMappingVerification: rawParity.rawMappingVerification,
      parity: rawParity.parity,
      representativeInstances: rawParity.representativeInstances,
    },
    nifStateCensus: rawParity.nifStateCensus,
    exportConsumerBoundary: rawParity.exportConsumerBoundary,
    terrainDecomposition,
    terrainFootprintScreening,
  };
}

function approxEqual(left, right, tolerance = 1e-8) {
  return finiteNumber(left)
    && finiteNumber(right)
    && Math.abs(left - right) <= tolerance;
}

export function validateRfW060Report(report) {
  const failures = [];
  const push = (code) => {
    if (!failures.includes(code)) failures.push(code);
  };
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    return { valid: false, failures: ['report-not-object'] };
  }
  if (report.schema !== RF_W060_SCHEMA) push('schema-mismatch');
  if (report.schemaVersion !== 1) push('schema-version-mismatch');
  if (report.workItem !== RF_W060_WORK_ITEM) push('work-item-mismatch');
  if (report.status !== 'PASS' && report.status !== 'FAIL') {
    push('status-invalid');
  }
  const checks = report.checks ?? {};
  const expectedFailureCodes = [...new Set(
    Object.values(checks).flatMap(
      (check) => Array.isArray(check?.failureCodes)
        ? check.failureCodes
        : [],
    ),
  )].sort();
  if (
    !Array.isArray(report.failureCodes)
    || JSON.stringify(report.failureCodes)
      !== JSON.stringify(expectedFailureCodes)
  ) {
    push('failure-codes-check-union-mismatch');
  }
  const expectedStatus = expectedFailureCodes.length === 0 ? 'PASS' : 'FAIL';
  if (report.status !== expectedStatus) {
    push('status-failure-codes-mismatch');
  }
  const requiredCheckIds = [
    'inputIntegrity',
    'binaryFunctionIntegrity',
    'binaryDefaultStateSemantics',
    'buildingGroundingRecomputation',
    'groundingCandidates',
    'rawClientWebParity',
    'nifStateCensus',
    'stateExportConsumerBoundary',
    'terrainDecomposition',
    'terrainFootprintScreening',
    'runtimeAdjudication',
  ];
  for (const checkId of requiredCheckIds) {
    const check = checks[checkId];
    if (!check || (check.status !== 'PASS' && check.status !== 'FAIL')) {
      push(`check-status-invalid:${checkId}`);
      continue;
    }
    const codes = Array.isArray(check.failureCodes)
      ? check.failureCodes
      : null;
    if (!codes) {
      push(`check-failure-codes-missing:${checkId}`);
      continue;
    }
    const expectedCheckStatus = codes.length === 0 ? 'PASS' : 'FAIL';
    if (check.status !== expectedCheckStatus) {
      push(`check-status-codes-mismatch:${checkId}`);
    }
  }

  const boundary = report.evidenceBoundary ?? {};
  if (boundary.staticOnly !== true) push('evidence-boundary-static-only');
  if (boundary.runtimeClaim !== false) push('evidence-boundary-runtime-claim');
  if (boundary.originalParityClaimed !== false) {
    push('evidence-boundary-original-parity');
  }
  if (boundary.productChangesApplied !== false) {
    push('evidence-boundary-product-changes');
  }
  if (boundary.productMutationAllowed !== false) {
    push('evidence-boundary-product-mutation');
  }
  if (boundary.evidenceGrade !== 'C') push('evidence-boundary-grade');
  if (report.evidenceGrade !== 'C') push('report-grade-mismatch');
  if (report.authorization?.productMutationAllowed !== false) {
    push('authorization-product-mutation');
  }
  if (report.authorization?.readOnly !== true) {
    push('authorization-read-only');
  }
  if (report.authorization?.gitWritePerformed !== false) {
    push('authorization-git-write');
  }

  const inputFiles = Array.isArray(report.inputs?.files)
    ? report.inputs.files
    : [];
  if (inputFiles.length !== INPUT_KEYS.length) {
    push('input-file-count-mismatch');
  }
  if (report.inputs?.allFrozenHashesMatched !== true) {
    push('input-frozen-hash-gate');
  }
  for (let index = 0; index < INPUT_KEYS.length; index += 1) {
    const key = INPUT_KEYS[index];
    const expected = RF_W060_FROZEN_INPUTS[key];
    const actual = inputFiles[index];
    if (
      actual?.key !== key
      || actual?.path !== expected.relativePath
      || actual?.actualBytes !== expected.bytes
      || actual?.actualSha256 !== expected.sha256
      || actual?.bytesMatched !== true
      || actual?.sha256Matched !== true
    ) {
      push(`input-frozen-metadata-mismatch:${key}`);
    }
  }
  const terrainHeightFiles = Array.isArray(
    report.inputs?.terrainHeightFiles,
  )
    ? report.inputs.terrainHeightFiles
    : [];
  if (
    terrainHeightFiles.length !== RF_W060_ZONE_IDS.length
    || JSON.stringify(
      terrainHeightFiles.map((entry) => String(entry.zoneId)).sort(),
    ) !== JSON.stringify([...RF_W060_ZONE_IDS].sort())
  ) {
    push('terrain-height-file-zone-set-mismatch');
  }

  const scopeZoneIds = Array.isArray(report.scope?.zoneIds)
    ? report.scope.zoneIds
    : [];
  if (
    JSON.stringify(scopeZoneIds)
    !== JSON.stringify([...RF_W060_ZONE_IDS])
  ) {
    push('scope-zone-set-mismatch');
  }
  if (report.scope?.gapThresholdMeters !== RF_W060_GAP_THRESHOLD_METERS) {
    push('scope-gap-threshold-mismatch');
  }
  if (
    JSON.stringify(report.scope?.screeningInstanceIds)
    !== JSON.stringify([...RF_W060_SELECTED_SCREENING_IDS])
  ) {
    push('scope-screening-ids-mismatch');
  }

  const raw = report.rawClientWebParity ?? {};
  const mapping = raw.rawMappingVerification ?? {};
  const expectedMapping = {
    groupAssetsPrepared: 40,
    rawGroupTableRowsVerified: 302,
    rawGroupInstancesMapped: 302,
    rawNifModelsResolved: 149,
    storedModelLookups: 813,
    rawNifHashesVerified: 813,
    parsedNifModels: 149,
    nonIdentityNifRoots: 0,
    synthesizedParticleShapes: 13,
    exportedGroupPrimitives: 2718,
    exportedGroupMaterials: 2718,
    exportedGroupVertices: 289728,
    exportedVisibleShapesMatchLookupCensus: true,
  };
  for (const [key, expected] of Object.entries(expectedMapping)) {
    if (mapping[key] !== expected) {
      push(`raw-mapping-mismatch:${key}`);
    }
  }
  if (Object.keys(raw.rawPackageVerification ?? {}).length !== 4) {
    push('raw-package-count-mismatch');
  }
  if (
    !Array.isArray(raw.rawTableVerification)
    || raw.rawTableVerification.length !== 4
  ) {
    push('raw-table-count-mismatch');
  }
  const parity = raw.parity ?? {};
  const expectedParityCounts = {
    groupInstances: 302,
    components: 4186,
    primitives: 10194,
    vertices: 981988,
  };
  for (const [key, expected] of Object.entries(expectedParityCounts)) {
    if (parity[key] !== expected) push(`raw-parity-count-mismatch:${key}`);
  }
  if (!approxEqual(parity.exactMaxAbsError, 0.000798561276, 1e-11)) {
    push('raw-parity-max-error-mismatch');
  }
  if (
    !approxEqual(
      parity.preFloat32WebTwoStageMaxAbsClientUnits,
      1.16e-10,
      1e-14,
    )
  ) {
    push('raw-parity-pre-float32-error-mismatch');
  }
  if (
    !approxEqual(parity.wrongRotationOrder?.maxAbsError, 560.642860674, 1e-8)
  ) {
    push('raw-parity-wrong-rotation-mismatch');
  }
  if (
    !approxEqual(
      parity.missingParentScaleOnChildTranslation?.maxAbsError,
      451.825497209,
      1e-8,
    )
  ) {
    push('raw-parity-missing-scale-mismatch');
  }
  if (
    raw.representativeInstances?.length !==
      RF_W060_RAW_PARITY_REPRESENTATIVE_IDS.length
  ) {
    push('raw-representative-count-mismatch');
  }

  const census = report.nifStateCensus ?? {};
  const modelLevel = census.modelLevel ?? {};
  const lookupLevel = census.lookupLevel ?? {};
  const expectedModelCensus = {
    referencedModelNifCount: 149,
    totalShapes: 6707,
    appCulledShapes: 5667,
    collisionBranchShapes: 0,
    visibleShapes: 1040,
    exportedShapes: 1040,
    visibleExplicitStencil: 21,
    visibleMissingStencil: 1019,
    visibleWithZBuffer: 1040,
    visibleMissingZBuffer: 0,
    rotatingParticleShapes: 13,
    synthesizedParticleShapes: 13,
  };
  for (const [key, expected] of Object.entries(expectedModelCensus)) {
    if (modelLevel[key] !== expected) {
      push(`model-nif-state-mismatch:${key}`);
    }
  }
  const expectedLookupCensus = {
    componentModelLookupCount: 813,
    totalShapes: 12743,
    appCulledShapes: 10025,
    collisionBranchShapes: 0,
    visibleShapes: 2718,
    exportedShapes: 2718,
    visibleExplicitStencil: 58,
    visibleMissingStencil: 2660,
    visibleWithZBuffer: 2718,
    visibleMissingZBuffer: 0,
    rotatingParticleShapes: 28,
    synthesizedParticleShapes: 28,
  };
  for (const [key, expected] of Object.entries(expectedLookupCensus)) {
    if (lookupLevel[key] !== expected) {
      push(`lookup-nif-state-mismatch:${key}`);
    }
  }
  if (
    modelLevel.zBufferFlags?.['1'] !== 10
    || modelLevel.zBufferFlags?.['3'] !== 1030
    || modelLevel.zBufferFunctions?.['3'] !== 1040
  ) {
    push('model-nif-zbuffer-distribution-mismatch');
  }
  if (
    lookupLevel.zBufferFlags?.['1'] !== 25
    || lookupLevel.zBufferFlags?.['3'] !== 2693
    || lookupLevel.zBufferFunctions?.['3'] !== 2718
  ) {
    push('lookup-nif-zbuffer-distribution-mismatch');
  }
  for (const [key, value] of Object.entries(census.consistency ?? {})) {
    if (value !== true) push(`nif-state-consistency:${key}`);
  }

  const exportBoundary = report.exportConsumerBoundary ?? {};
  const exported = exportBoundary.export ?? {};
  if (
    exported.groupAssetCount !== 40
    || exported.exportedPrimitiveCount !== 2718
    || exported.exportedMaterialCount !== 2718
    || exported.exportedVertexCount !== 289728
    || exported.allPrimitivesDoubleSided !== true
    || exported.allMaterialsDoubleSided !== true
    || exported.primitivesWithStencilField !== 0
    || exported.primitivesWithZBufferField !== 0
    || exported.primitivesWithDrawModeField !== 0
    || exported.primitivesWithCullModeField !== 0
    || exported.rawVisibleShapes !== 2718
    || exported.rawExplicitVisibleStencilShapes !== 58
    || exported.rawVisibleShapesWithZBuffer !== 2718
  ) {
    push('export-boundary-count-mismatch');
  }
  if (
    exportBoundary.consumer?.environmentPathStencilOrDepthPropertyReference
      !== false
    || exportBoundary.consumer?.waterSeparateZBufferContractPresent
      !== true
    || exportBoundary.consumer?.environmentPathDisablesCullFace !== true
    || exportBoundary.consumer?.terrainPathDisablesCullFace !== true
  ) {
    push('consumer-boundary-static-result-mismatch');
  }
  if (
    exportBoundary.gates?.runtimeSemanticsClaimed !== false
  ) {
    push('export-boundary-runtime-claim');
  }

  const binary = report.binaryStateContract ?? {};
  const expectedFunctionNames = [
    'FUN_00610620',
    'FUN_00608900',
    'FUN_00611010',
  ];
  if (
    !Array.isArray(binary.functions)
    || binary.functions.length !== expectedFunctionNames.length
    || JSON.stringify(binary.functions.map((entry) => entry.name))
      !== JSON.stringify(expectedFunctionNames)
    || binary.functions.some(
      (entry) => entry.hashMatched !== true,
    )
  ) {
    push('binary-function-contract-mismatch');
  }
  if (
    binary.gates?.functionHashesMatch !== true
    || binary.gates?.writeBytesMatch !== true
    || binary.gates?.callSiteListsMatch !== true
    || binary.gates?.defaultDescriptorChainResolved !== false
    || binary.gates?.runtimeSemanticsClaimed !== false
  ) {
    push('binary-contract-gate-mismatch');
  }
  if (
    binary.defaultDescriptorChain?.status !== 'unresolved'
    || !Array.isArray(binary.defaultDescriptorChain?.notProven)
    || binary.defaultDescriptorChain.notProven.length !== 5
  ) {
    push('binary-default-descriptor-chain-mismatch');
  }
  if (
    binary.defaultDescriptorChain?.notProven?.includes(
      'default drawMode=0',
    ) !== true
    || binary.defaultDescriptorChain?.notProven?.includes(
      'default cull mode raw value 2',
    ) !== true
  ) {
    push('binary-unproven-defaults-list-mismatch');
  }

  const decomposition = report.terrainDecomposition ?? {};
  const candidateRows = Array.isArray(decomposition.candidates)
    ? decomposition.candidates
    : [];
  if (candidateRows.length !== 883) {
    push('decomposition-candidate-count-mismatch');
  }
  const expectedClassCounts = {
    'environment-group': 279,
    building: 552,
    bridge: 52,
  };
  const actualClassCounts = countRows(
    candidateRows,
    (row) => row.assetClass,
  );
  for (const [assetClass, expected] of Object.entries(expectedClassCounts)) {
    if (actualClassCounts[assetClass] !== expected) {
      push(`decomposition-class-count-mismatch:${assetClass}`);
    }
  }
  const expectedZoneCounts = {
    199: 220,
    299: 280,
    399: 150,
    410: 4,
    499: 153,
    599: 76,
  };
  for (const [zoneId, expected] of Object.entries(expectedZoneCounts)) {
    if (
      candidateRows.filter((row) => row.zoneId === zoneId).length !== expected
    ) {
      push(`decomposition-zone-count-mismatch:${zoneId}`);
    }
  }
  const derivedCounts = {
    anchorBelow3: candidateRows.filter(
      (row) => row.termsExceed3?.anchorBelowTerrain === true,
    ).length,
    wholeGeometryBelow3: candidateRows.filter(
      (row) => row.termsExceed3?.geometryBelowOrigin === true,
    ).length,
    worstVertexBelow3: candidateRows.filter(
      (row) => row.termsExceed3?.worstVertexBelowOrigin === true,
    ).length,
    terrainRiseAtWorstVertexOver3: candidateRows.filter(
      (row) => row.termsExceed3?.terrainRiseAtWorstVertex === true,
    ).length,
    anyTermExceeds3: candidateRows.filter((row) => (
      row.termsExceed3?.anchorBelowTerrain === true
      || row.termsExceed3?.worstVertexBelowOrigin === true
      || row.termsExceed3?.terrainRiseAtWorstVertex === true
    )).length,
    noTermExceeds3: candidateRows.filter((row) => (
      row.termsExceed3?.anchorBelowTerrain !== true
      && row.termsExceed3?.worstVertexBelowOrigin !== true
      && row.termsExceed3?.terrainRiseAtWorstVertex !== true
    )).length,
    residualBeyond3: candidateRows.filter(
      (row) => row.residualVsAnchorPlusMin < -RF_W060_GAP_THRESHOLD_METERS,
    ).length,
  };
  const expectedDerivedCounts = {
    anchorBelow3: 556,
    wholeGeometryBelow3: 362,
    worstVertexBelow3: 359,
    terrainRiseAtWorstVertexOver3: 228,
    anyTermExceeds3: 811,
    noTermExceeds3: 72,
    residualBeyond3: 219,
  };
  for (const [key, expected] of Object.entries(expectedDerivedCounts)) {
    if (derivedCounts[key] !== expected) {
      push(`decomposition-derived-count-mismatch:${key}`);
    }
    if (decomposition.summary?.counts?.[key] !== expected) {
      push(`decomposition-summary-count-mismatch:${key}`);
    }
  }
  if (
    decomposition.verification?.candidates !== 883
    || decomposition.verification?.processed !== 883
    || decomposition.verification?.unmatchedReportGap?.length !== 0
    || decomposition.verification?.unmatchedReportSupportCount?.length !== 0
  ) {
    push('decomposition-verification-mismatch');
  }
  if (
    !approxEqual(
      decomposition.summary?.supportGap?.min,
      -669.812,
      1e-9,
    )
    || !approxEqual(
      decomposition.summary?.supportGap?.median,
      -12.039,
      1e-9,
    )
    || !approxEqual(
      decomposition.summary?.supportGap?.p95,
      -1.928,
      1e-9,
    )
    || !approxEqual(
      decomposition.summary?.supportGap?.max,
      159.732,
      1e-9,
    )
  ) {
    push('decomposition-support-gap-summary-mismatch');
  }
  const selected = decomposition.selectedDetails ?? {};
  if (
    selected.limit !== RF_W060_SELECTED_DETAIL_LIMIT
    || !Array.isArray(selected.items)
    || selected.items.length !== selected.selectedCount
    || selected.items.length > RF_W060_SELECTED_DETAIL_LIMIT
    || selected.items.length === 0
  ) {
    push('selected-detail-bound-mismatch');
  } else {
    for (const item of selected.items) {
      if (
        item.componentDetail?.selectedComponentCount > 8
        || !Array.isArray(item.componentDetail?.components)
        || item.componentDetail.components.length > 8
        || item.componentDetail.components.some(
          (component) => component.primitiveRows?.length > 3,
        )
      ) {
        push('selected-detail-not-bounded');
        break;
      }
    }
  }
  if (
    decomposition.unexplainedExamples?.length !== 20
    || decomposition.topSupportGap?.length !== 20
    || decomposition.topResidual?.length !== 20
  ) {
    push('decomposition-top-example-count-mismatch');
  }

  const screening = report.terrainFootprintScreening ?? {};
  if (
    screening.evidenceGrade !== 'C'
    || screening.staticOnly !== true
    || screening.runtimeClaim !== false
    || JSON.stringify(screening.selectedInstanceIds)
      !== JSON.stringify([...RF_W060_SELECTED_SCREENING_IDS])
  ) {
    push('terrain-screen-boundary-mismatch');
  }
  if (
    !Array.isArray(screening.rows)
    || screening.rows.length !== RF_W060_SELECTED_SCREENING_IDS.length
  ) {
    push('terrain-screen-row-count-mismatch');
  } else {
    for (const row of screening.rows) {
      if (
        row.grid?.size !== RF_W060_SCREEN_GRID_SIZE
        || row.grid?.sampleCount !== 81
        || row.grid?.missingSampleCount !== 0
        || row.cuts?.stepCount !== RF_W060_SCREEN_CUT_STEP_COUNT
        || row.cuts?.xCutAtMidZ?.length !== 17
        || row.cuts?.zCutAtMidX?.length !== 17
        || row.screenFlags?.staticOnly !== true
        || row.screenFlags?.runtimeClaim !== false
        || row.screenFlags?.evidenceGrade !== 'C'
      ) {
        push(`terrain-screen-invariant:${row.instanceId}`);
      }
    }
  }

  const summary = report.summary ?? {};
  if (
    summary.rawCandidateCount !== candidateRows.length
    || summary.zonesEvaluated !== RF_W060_ZONE_IDS.length
    || summary.terrainScreenCount !== 12
    || summary.defaultPropertyDescriptorChainStatus !== 'unresolved'
  ) {
    push('summary-count-or-status-mismatch');
  }
  if (
    summary.decompositionCounts?.noTermExceeds3 !== 72
    || summary.decompositionCounts?.residualBeyond3 !== 219
  ) {
    push('summary-decomposition-count-mismatch');
  }
  if (
    report.status === 'PASS'
    || !expectedFailureCodes.includes(
      'default-property-descriptor-chain-unresolved',
    )
    || !expectedFailureCodes.includes('grounding-mismatch-candidates')
    || !expectedFailureCodes.includes('terrain-decomposition-unexplained')
    || !expectedFailureCodes.includes(
      'terrain-decomposition-residual-beyond-3m',
    )
  ) {
    push('required-fail-closed-failure-codes-missing');
  }
  return {
    valid: failures.length === 0,
    failures,
  };
}

export default {
  RF_W060_SCHEMA,
  RF_W060_WORK_ITEM,
  RF_W060_EVIDENCE_GRADE,
  RF_W060_GAP_THRESHOLD_METERS,
  RF_W060_DEFAULT_OUTPUT_RELATIVE_PATH,
  RF_W060_ZONE_IDS,
  RF_W060_DEFAULT_INPUT_PATHS_RELATIVE,
  RF_W060_FROZEN_INPUTS,
  RF_W060_BINARY_CONTRACT,
  RF_W060_EVIDENCE_BOUNDARY,
  RF_W060_FAILURE_FALLBACK,
  RF_W060_SELECTED_SCREENING_IDS,
  RF_W060_RAW_PARITY_REPRESENTATIVE_IDS,
  RF_W060_SELECTED_DETAIL_LIMIT,
  RF_W060_SCREEN_GRID_SIZE,
  RF_W060_SCREEN_CUT_STEP_COUNT,
  loadLiveRfW060Inputs,
  analyzeRfW060BinaryStateContract,
  analyzeRfW060RawParity,
  analyzeRfW060TerrainDecomposition,
  analyzeRfW060TerrainFootprintScreening,
  evaluateRfW060BuildingTerrainStateQA,
  validateRfW060Report,
};

