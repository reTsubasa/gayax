#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  decodeFloat32ArrayBase64,
} from '../public/character-mesh-format.js';
import {
  collectSceneLods,
  composeMatrix4,
  identityMatrix4,
  parseNif,
  transformPoint,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import {
  scanX86SpanDirectCalls,
} from './verify-e148-x86-direct-call-scan.mjs';

const SCHEMA_VERSION = 1;
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const ROUND = Object.freeze({
  date: '2026-12-19',
  evidenceId: 'E148',
  index: 112,
  issue: 119,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-transform-elevation-and-bridge-semantics-closed-runtime-open',
  title:
    'E148 original transform, elevation bridge and six-zone 12873-row closure static evidence',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const scriptRelativePath =
  'gayax-web/scripts/verify-e148-original-transform-elevation-bridge-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure';
const outputDirectory = process.env.GAYAX_E148_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E148_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e148-original-transform-elevation-bridge-closure',
  );
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-112-RR-06-RR-07-RR-02-E148-六映射区原版场景变换高程与桥结构语义静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'bridge-semantics-matrix.json',
  'evidence.json',
  'manifest.json',
  'mismatch-step-mapping-matrix.json',
  'original-transform-elevation-contract.json',
]);
const nonManifestOutputNames = OUTPUT_NAMES.filter(
  (name) => name !== 'manifest.json',
);
const MAPPED_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
const LAYERS = Object.freeze(['environment', 'vegetation', 'scatter']);
const RAW_FIELDS = Object.freeze([
  'clientWorldX',
  'clientWorldY',
  'elevation',
  'transformA',
  'transformB',
  'boundExtent',
]);
const W027_ROUNDING_TOLERANCE = 0.0002;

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
  e142E144OrE147Modified: false,
  note:
    'This verifier reads frozen local files and current source snapshots, performs deterministic static/disassembly and geometry recomputation in process, and writes only its dedicated ignored output directory in --write mode.',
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
const roundCanonical = (value, digits = 4) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  const sign = Number(value) < 0 ? -1 : 1;
  const absolute = Math.abs(Number(value));
  const rounded = sign * (Math.floor((absolute * factor) + 0.5) / factor);
  return normalizeNumber(rounded);
};
const hexByte = (value, width = 2) => (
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
const manifestEntry = (relativePath, text) => {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
};
const sortedObject = (entries) => Object.fromEntries(
  [...entries].sort(([left], [right]) => (
    String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0
  )),
);
const countBy = (values, keyResolver = (value) => String(value)) => {
  const counts = new Map();
  for (const value of values) {
    const key = String(keyResolver(value));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return sortedObject(counts.entries());
};
const sum = (values) => values.reduce((total, value) => total + Number(value), 0);
const uniqueSorted = (values) => [...new Set(values)].sort();
const maxAbs = (values) => (
  values.length ? Math.max(...values.map((value) => Math.abs(value))) : 0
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
  const passed = Number.isFinite(Number(actual))
    && Number.isFinite(Number(expected))
    && Math.abs(Number(actual) - Number(expected)) <= tolerance;
  check(
    assertionId,
    passed,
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
          code: 'E148_READBACK_DIRECTORY_MISSING',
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
          code: 'E148_READBACK_INCOMPLETE',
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

const CORE_INPUT_SPECS = Object.freeze({
  originalBinary: {
    role: 'original-client-PE32-binary',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  w027Report: {
    role: 'frozen-rf-w027-six-zone-grounding-attribution-report',
    logicalPath: 'gayax-web/output/rf-w027-scene-grounding/report.json',
    bytes: 8_613_652,
    sha256: 'a5b2bde4d6bc977a16e812ae39dfa3d0182955d9810dbadf34835f925e207e51',
  },
  environmentArchive: {
    role: 'frozen-six-zone-toB-environment-scatter-vegetation-archive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  sceneCollision: {
    role: 'frozen-six-zone-collision-candidate-archive',
    logicalPath: 'gayax-web/imports/gayax-scene-collision.json',
    bytes: 111_980_836,
    sha256: '73b7601f05ba1993e6f084c720371adb6a103b8f3066afd91804f744f084c6a1',
  },
  buildingGrs: {
    role: 'original-client-building-nif-grs-package',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    bytes: 19_561_585,
    sha256: '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  },
  terrainMetadata: {
    role: 'frozen-server-zoned-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  },
  environmentManifest: {
    role: 'frozen-environment-archive-output-manifest',
    logicalPath: 'gayax-web/imports/gayax-environment.manifest.json',
    bytes: 44_933,
    sha256: '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
  },
  e142ZoneMatrix: {
    role: 'frozen-e142-six-zone-attribution-matrix',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
    bytes: 17_968,
    sha256: '0934b4fcee435407996d142633b1f31b774d85677c8d8701d81c27dae7a6f82d',
  },
});

const TERRAIN_RAW_ROWS = Object.freeze([
  ['gayax-web/imports/gayax-server/zoned/height199.raw', 6_561_282, '64444fc179c5e05bed7a84bb7705e76c82265b1a4e2abe6aa6c2fd18cad99de1'],
  ['gayax-web/imports/gayax-server/zoned/tinfo199.raw', 3_276_800, '74e7c4dcc51f05266e25b1e662464366095e174dd94db6fb062dd50455495d08'],
  ['gayax-web/imports/gayax-server/zoned/height299.raw', 7_872_514, '4ca3dd51963ec822e74e7a856a2a38d0e6b9a489bdd79a7a2c0d3b8145a7e968'],
  ['gayax-web/imports/gayax-server/zoned/tinfo299.raw', 3_932_160, '670fe17232af8aecba5f92ef839de11b41b0908c51c4e00857ef1455c4a33c71'],
  ['gayax-web/imports/gayax-server/zoned/height399.raw', 6_561_282, '5c67eb0d5b5e59d3515df09b86dc47a5adeab922dc6d82c88c994a8d28ba96eb'],
  ['gayax-web/imports/gayax-server/zoned/tinfo399.raw', 3_276_800, '85dacb853a677c93bd3d9e4a30c7880bf10d8ba523144136dde48b23c79d7d11'],
  ['gayax-web/imports/gayax-server/zoned/height410.raw', 821_762, '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1'],
  ['gayax-web/imports/gayax-server/zoned/tinfo410.raw', 409_600, 'dae1fb4274786d4751099ff49b331c71c9c2d1098f59f46d6013a2ea7ab7bd8d'],
  ['gayax-web/imports/gayax-server/zoned/height499.raw', 18_034_434, '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e'],
  ['gayax-web/imports/gayax-server/zoned/tinfo499.raw', 9_011_200, 'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887'],
  ['gayax-web/imports/gayax-server/zoned/height599.raw', 3_281_922, '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac'],
  ['gayax-web/imports/gayax-server/zoned/tinfo599.raw', 1_638_400, '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d'],
]);

const WORKSPACE_SOURCE_SPECS = Object.freeze({
  worldRenderer: {
    logicalPath: 'gayax-web/public/world-renderer.js',
    bytes: 561_013,
    sha256: '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
    role: 'current-transform-matrix-and-terrain-anchor-implementation',
  },
  characterMeshFormat: {
    logicalPath: 'gayax-web/public/character-mesh-format.js',
    bytes: 8_671,
    sha256: 'e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130',
    role: 'mesh-position-base64-decoder',
  },
  environmentMesh: {
    logicalPath: 'gayax-web/src/environment-mesh.js',
    bytes: 36_679,
    sha256: '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
    role: 'preserve-origin-and-preserve-xz-bottom-y-normalization',
  },
  environmentLayout: {
    logicalPath: 'gayax-web/src/environment-layout.js',
    bytes: 82_187,
    sha256: '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
    role: 'source-coordinate-and-elevation-world-mapping',
  },
  vegetationLayout: {
    logicalPath: 'gayax-web/src/vegetation-layout.js',
    bytes: 23_303,
    sha256: '0410b559c0149a54b1b944b2b1c992e84e6d50061470f18d0bb453045e02b5b0',
    role: 'type7-ftol-conversion-and-vegetation-coordinate-mapping',
  },
  environmentAssets: {
    logicalPath: 'gayax-web/src/environment-assets.js',
    bytes: 31_037,
    sha256: '4850bdb172a580bf42eb23463858856d2ec0fb55197aeba3875fc29e70df116b',
    role: 'scene-record-adapter-and-mesh-package-loader',
  },
  sceneGroundingQa: {
    logicalPath: 'gayax-web/src/scene-grounding-qa.js',
    bytes: 83_060,
    sha256: 'cd2c31dfe76cf0f169f88f7dc56959b215f92afb6f2f3d6758bf8078d2057f18',
    role: 'candidate-geometry-support-band-and-classification-rules',
  },
  sceneGroundingAttributionQa: {
    logicalPath: 'gayax-web/src/scene-grounding-attribution-qa.js',
    bytes: 102_849,
    sha256: '137d6ed402e803dc7b92668a8a4c708b395c6eb3aeba9589984be17407466888',
    role: 'policy-split-and-w027-compact-candidate-contract',
  },
  sceneCollision: {
    logicalPath: 'gayax-web/src/scene-collision.js',
    bytes: 35_985,
    sha256: '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
    role: 'collision-shape-ancestor-propagate-and-candidate-index-extraction',
  },
  clientMapFormat: {
    logicalPath: 'gayax-web/src/client-map-format.js',
    bytes: 4_105,
    sha256: 'cc943884a26fdf04ccfc36e5d81a0c80887482e20350877f16c22ee33adc551a',
    role: '32-byte-TOB-record-layout-and-known-type-set',
  },
  terrainFormat: {
    logicalPath: 'gayax-web/src/terrain-format.js',
    bytes: 2_527,
    sha256: '3b2486cc2fa185ad0863e3d4c0e7c8629aa8b38d5327825c7423048f73caa45c',
    role: 'bilinear-height-formula-and-row-order',
  },
  terrain: {
    logicalPath: 'gayax-web/src/terrain.js',
    bytes: 4_581,
    sha256: 'f0f80460f0c6e991c14cd322bba0c705b9003917fe320a4a8d4c7abd5580886f',
    role: 'terrain-metadata-and-raw-file-binding',
  },
  nifFormat: {
    logicalPath: 'gayax-web/src/nif-format.js',
    bytes: 72_067,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
    role: 'readonly-nif-and-scene-lod-parser-for-independent-bridge-recompute',
  },
  grsParser: {
    logicalPath: 'gayax-web/scripts/grs.js',
    bytes: 5_958,
    sha256: '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
    role: 'readonly-grs-index-and-resource-decoder-for-raw-nif-bridge-recompute',
  },
});

const coreBuffers = {};
const frozenInputs = {};
for (const [key, spec] of Object.entries(CORE_INPUT_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.logicalPath);
  const buffer = fs.readFileSync(absolutePath);
  coreBuffers[key] = buffer;
  frozenInputs[key] = {
    ...spec,
    ...identityForBuffer(buffer),
  };
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
}

const terrainRawInputs = [];
const serverRawHeightBuffers = new Map();
for (const [index, [logicalPath, expectedBytes, expectedSha256]] of TERRAIN_RAW_ROWS.entries()) {
  const buffer = fs.readFileSync(path.join(repoRoot, logicalPath));
  assertEqual(`terrainRaw.${index}.bytes`, buffer.length, expectedBytes);
  assertEqual(`terrainRaw.${index}.sha256`, sha256(buffer), expectedSha256);
  terrainRawInputs.push({
    logicalPath,
    role: path.basename(logicalPath).startsWith('height')
      ? 'server-zoned-height-sample-raw'
      : 'server-zoned-forbidden-mask-raw',
    bytes: buffer.length,
    sha256: expectedSha256,
  });
  if (path.basename(logicalPath).startsWith('height')) {
    const zoneId = path.basename(logicalPath).match(/\d+/u)[0];
    serverRawHeightBuffers.set(zoneId, buffer);
  }
}
assertEqual('terrainRaw.count', terrainRawInputs.length, 12);
assertEqual('terrainRaw.totalBytes', sum(terrainRawInputs.map((row) => row.bytes)), 64_678_156);
assertJsonEqual(
  'terrainRaw.aggregateSha256',
  sha256(Buffer.from(
    terrainRawInputs
      .map((row) => `${row.logicalPath}\t${row.bytes}\t${row.sha256}\n`)
      .join(''),
    'utf8',
  )),
  '7ef805938fcb4aba3e23bbf4807be578a7accb5279388f5f12b1dd8d35995704',
  'terrain aggregate uses explicit logical path/bytes/sha256 rows in table order',
);

const workspaceSources = {};
const workspaceText = {};
for (const [key, spec] of Object.entries(WORKSPACE_SOURCE_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.logicalPath);
  const buffer = fs.readFileSync(absolutePath);
  workspaceText[key] = buffer.toString('utf8');
  workspaceSources[key] = {
    ...spec,
    ...identityForBuffer(buffer),
  };
  assertEqual(`workspace.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`workspace.${key}.sha256`, sha256(buffer), spec.sha256);
}

function sourceAnchor(assertionId, sourceKey, pattern, description) {
  const text = workspaceText[sourceKey];
  const matches = [...text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))];
  const passed = matches.length > 0;
  check(assertionId, passed, `${workspaceSources[sourceKey].logicalPath}: ${description}`);
  return {
    id: assertionId,
    path: workspaceSources[sourceKey].logicalPath,
    description,
    pattern: pattern.source,
    occurrences: matches.length,
    passed,
  };
}

const sourceAnchors = [
  sourceAnchor(
    'anchor.worldRenderer.webglRotation',
    'worldRenderer',
    /function environmentWebglRotation\(yawRadians, flags\) \{/u,
    'client rotation followed by WebGL axis exchange is implemented locally',
  ),
  sourceAnchor(
    'anchor.worldRenderer.webglAxisExchange',
    'worldRenderer',
    /clientRotation\[0\], clientRotation\[6\], clientRotation\[3\],\s*clientRotation\[2\], clientRotation\[8\], clientRotation\[5\],\s*clientRotation\[1\], clientRotation\[7\], clientRotation\[4\]/u,
    'WebGL matrix consumes [c0,c6,c3,c2,c8,c5,c1,c7,c4]',
  ),
  sourceAnchor(
    'anchor.worldRenderer.groundOffset',
    'worldRenderer',
    /groundOffset:\s*anchorToTerrain\s*\?\s*environmentGroundOffset\(/u,
    'ground offset is calculated only for terrain-anchored placement',
  ),
  sourceAnchor(
    'anchor.worldRenderer.matrixY',
    'worldRenderer',
    /y \+ placement\.groundOffset \* placement\.scale,/u,
    'matrix translation Y applies scaled ground offset',
  ),
  sourceAnchor(
    'anchor.worldRenderer.vegetationAnchor',
    'worldRenderer',
    /maxInstances:\s*VEGETATION_MAX_INSTANCES,[\s\S]{0,800}?anchorToTerrain:\s*true,/u,
    'vegetation draw path forces terrain anchoring',
  ),
  sourceAnchor(
    'anchor.worldRenderer.scatterAnchor',
    'worldRenderer',
    /maxInstances:\s*SCATTER_MAX_INSTANCES,[\s\S]{0,800}?anchorToTerrain:\s*true,/u,
    'scatter draw path forces terrain anchoring',
  ),
  sourceAnchor(
    'anchor.characterMeshFormat.decodeFloat32ArrayBase64',
    'characterMeshFormat',
    /export function decodeFloat32ArrayBase64\(value\) \{/u,
    'candidate mesh position buffer decoder is pinned',
  ),
  sourceAnchor(
    'anchor.sceneGroundingAttributionQa.mismatchAttribution',
    'sceneGroundingAttributionQa',
    /mismatchAttribution:\s*\{/u,
    'W027 mismatch attribution contract is present',
  ),
  sourceAnchor(
    'anchor.environmentMesh.preserveOrigin',
    'environmentMesh',
    /normalizationPolicy === 'preserve-origin'\) \{\s*normalizationTranslation = \[0, 0, 0\];/u,
    'direct building/group meshes retain source pivot',
  ),
  sourceAnchor(
    'anchor.environmentMesh.bottomY',
    'environmentMesh',
    /normalizationPolicy === 'preserve-xz-bottom-y'\) \{\s*normalizationTranslation = \[0, -sourceBounds\.min\[1\], 0\];/u,
    'vegetation/scatter meshes translate minimum Y to zero',
  ),
  sourceAnchor(
    'anchor.environmentMesh.describeCollision',
    'environmentMesh',
    /export function describeEnvironmentShapeCollision\(shape\) \{/u,
    'source m_ePropagate and nocollision skip classifier is present for rule comparison',
  ),
  sourceAnchor(
    'anchor.sceneGroundingQa.layerRule',
    'sceneGroundingQa',
    /const anchorToTerrain = layer === 'scatter' \|\| layer === 'vegetation';/u,
    'QA applies terrain anchoring to scatter and vegetation only',
  ),
  sourceAnchor(
    'anchor.sceneGroundingQa.elevationChoice',
    'sceneGroundingQa',
    /const elevation = anchorToTerrain \|\| !hasSourceElevation\s*\?\s*terrainOrigin\.z\s*:\s*sourceElevation;/u,
    'QA selects terrain origin for anchored layers and source elevation otherwise',
  ),
  sourceAnchor(
    'anchor.sceneGroundingQa.supportBand',
    'sceneGroundingQa',
    /const bandMaxY = worldMinY \+ height \* bandFraction;/u,
    'support band is derived from the lowest five percent of world height',
  ),
  sourceAnchor(
    'anchor.environmentLayout.elevationFormula',
    'environmentLayout',
    /elevationWorld:\s*'elevation \/ 20',/u,
    'TOB elevation maps to elevationWorld through /20',
  ),
  sourceAnchor(
    'anchor.vegetationLayout.elevationFormula',
    'vegetationLayout',
    /elevationWorld:\s*'elevation \/ 20',/u,
    'vegetation records preserve elevation/20 mapping',
  ),
  sourceAnchor(
    'anchor.vegetationLayout.type7Conversion',
    'vegetationLayout',
    /export function convertType7Record\(/u,
    'native type7 uses ftol-like vegetation mapping',
  ),
  sourceAnchor(
    'anchor.environmentAssets.sceneCoordinates',
    'environmentAssets',
    /x:\s*coordinate\.modernLocalX,\s*y:\s*coordinate\.modernLocalY,\s*elevationWorld:\s*coordinate\.elevationWorld,/u,
    'scene records map modern local X/Y and source elevationWorld',
  ),
  sourceAnchor(
    'anchor.environmentAssets.sceneRecordAdapter',
    'environmentAssets',
    /export function getEnvironmentSceneLayout\(zoneId\) \{/u,
    'environment scene layout adapter is present',
  ),
  sourceAnchor(
    'anchor.sceneCollision.nocollisionSkip',
    'sceneCollision',
    /String\(shape\.skipReason\)\.startsWith\('nif-propagate-4'\)/u,
    'collision extraction records propagate-4 nocollision skips',
  ),
  sourceAnchor(
    'anchor.terrainFormat.bilinear',
    'terrainFormat',
    /export function sampleTerrainHeight\(terrain, heights, localX, localY\) \{/u,
    'bilinear terrain sampler is present',
  ),
  sourceAnchor(
    'anchor.terrainMetadataBinding',
    'terrain',
    /const terrainPath = path\.join\(projectRoot, 'imports', 'gayax-terrain\.json'\);/u,
    'server terrain metadata binding is present',
  ),
  sourceAnchor(
    'anchor.clientTobLayout',
    'clientMapFormat',
    /export function parseClientTob\(buffer\) \{/u,
    '32-byte TOB parser is present',
  ),
  sourceAnchor(
    'anchor.nifFormat.parseNif',
    'nifFormat',
    /export function parseNif\(buffer, \{/u,
    'read-only NIF parser is pinned for independent bridge template recomputation',
  ),
  sourceAnchor(
    'anchor.nifFormat.collectSceneLods',
    'nifFormat',
    /export function collectSceneLods\(parsed\) \{/u,
    'scene LOD and world-matrix collector is pinned',
  ),
  sourceAnchor(
    'anchor.nifFormat.composeMatrix4',
    'nifFormat',
    /export function composeMatrix4\(parent, child\) \{/u,
    'parent-child matrix composition is pinned',
  ),
  sourceAnchor(
    'anchor.nifFormat.nifTransformToMatrix4',
    'nifFormat',
    /export function nifTransformToMatrix4\(transform\) \{/u,
    'NiTransform to matrix conversion is pinned',
  ),
  sourceAnchor(
    'anchor.nifFormat.transformPoint',
    'nifFormat',
    /export function transformPoint\(matrix, point\) \{/u,
    'point transform is pinned for independent collision vertices',
  ),
  sourceAnchor(
    'anchor.grs.readGrsFile',
    'grsParser',
    /export function readGrsFile\(filePath\) \{/u,
    'original GRS package/index reader is pinned',
  ),
  sourceAnchor(
    'anchor.grs.decodeGrsResource',
    'grsParser',
    /export function decodeGrsResource\(buffer, index, entry, keyStream = createKeyStream\(\)\) \{/u,
    'original GRS resource decoder is pinned',
  ),
];
assertEqual('sourceAnchors.count', sourceAnchors.length, 30);
check(
  'sourceAnchors.allPassed',
  sourceAnchors.every((anchor) => anchor.passed === true),
  `${sourceAnchors.length} anchors`,
);

const binary = coreBuffers.originalBinary;
const IMAGE_BASE = 0x400000;
const fileOffsetForVa = (va) => {
  const offset = va - IMAGE_BASE;
  if (offset < 0 || offset >= binary.length) {
    throw new RangeError(`VA 0x${va.toString(16)} outside file-backed image`);
  }
  return offset;
};
const sliceVa = (startVa, endInclusive) => {
  const start = fileOffsetForVa(startVa);
  const endExclusive = fileOffsetForVa(endInclusive + 1);
  return binary.subarray(start, endExclusive);
};
const readU32Va = (va) => binary.readUInt32LE(fileOffsetForVa(va));
const peOffset = binary.readUInt32LE(0x3c);
assertEqual('binary.mz', binary.subarray(0, 2).toString('ascii'), 'MZ');
assertEqual('binary.peSignature', binary.subarray(peOffset, peOffset + 4).toString('hex'), '50450000');
assertEqual('binary.peOffset', peOffset, 0x148);
assertEqual('binary.machine', binary.readUInt16LE(peOffset + 4), 0x14c);
assertEqual('binary.sectionCount', binary.readUInt16LE(peOffset + 6), 5);
assertEqual('binary.optionalHeaderSize', binary.readUInt16LE(peOffset + 20), 0xe0);
assertEqual('binary.optionalMagic', binary.readUInt16LE(peOffset + 24), 0x10b);
assertEqual('binary.entryRva', binary.readUInt32LE(peOffset + 24 + 16), 0x195bd0);
assertEqual('binary.entryVa', hexByte(IMAGE_BASE + binary.readUInt32LE(peOffset + 24 + 16), 8), '0x00595bd0');
assertEqual('binary.imageBase', binary.readUInt32LE(peOffset + 24 + 28), IMAGE_BASE);

const sectionOffset = peOffset + 24 + 0xe0;
const sectionName = (section) => (
  binary.toString('ascii', sectionOffset + (section * 40), sectionOffset + (section * 40) + 8)
    .replace(/\0+$/u, '')
);
const sectionInfo = (name) => {
  for (let index = 0; index < 5; index += 1) {
    if (sectionName(index) !== name) continue;
    const offset = sectionOffset + (index * 40);
    const virtualSize = binary.readUInt32LE(offset + 8);
    const virtualAddress = binary.readUInt32LE(offset + 12);
    const rawSize = binary.readUInt32LE(offset + 16);
    const rawPointer = binary.readUInt32LE(offset + 20);
    return {
      name,
      virtualSize,
      virtualAddress,
      virtualEnd: (IMAGE_BASE + virtualAddress + virtualSize) >>> 0,
      rawSize,
      rawPointer,
      rawEnd: rawPointer + rawSize,
    };
  }
  throw new Error(`section missing: ${name}`);
};
const dataSection = sectionInfo('.data');
assertEqual('binary.data.virtualAddress', dataSection.virtualAddress, 0x3ef000);
assertEqual('binary.data.virtualSize', dataSection.virtualSize, 0xd4914);
assertEqual('binary.data.virtualEnd', dataSection.virtualEnd, 0x8c3914);
assertEqual('binary.data.rawPointer', dataSection.rawPointer, 0x3ef000);
assertEqual('binary.data.rawSize', dataSection.rawSize, 0x26000);
assertEqual('binary.data.rawEnd', dataSection.rawEnd, 0x415000);
check(
  'binary.piTarget.isBss',
  0x8c0d24 >= dataSection.rawEnd && 0x8c0d24 < dataSection.virtualEnd,
  `0x8c0d24 within rawEnd=0x${dataSection.rawEnd.toString(16)}..virtualEnd=0x${dataSection.virtualEnd.toString(16)}`,
);

const FUNCTION_SPANS = Object.freeze([
  {
    id: 'piInitializer',
    name: 'FUN_005bbff0',
    start: 0x5bbff0,
    endInclusive: 0x5bc007,
    sha256: '019b5b42044261e54754d10b407ac1adf5f46ba97bb189c32643c9e9d397bb8a',
    role: 'startup PI initializer writing float32 pi to BSS 0x8c0d24',
  },
  {
    id: 'axisX',
    name: 'FUN_005bae90',
    start: 0x5bae90,
    endInclusive: 0x5baec2,
    sha256: 'f5250ea6f00b32d154f129dc550c109ffd2d1f07f4dfbd49d085a93dacd6ed2e',
    role: 'client X-axis rotation matrix',
  },
  {
    id: 'axisY',
    name: 'FUN_005baed0',
    start: 0x5baed0,
    endInclusive: 0x5baf04,
    sha256: '422368ca680e88ba5b910c4c8ef1ad47d546ea000ad9bcca82451d483d5492c0',
    role: 'client Y-axis rotation matrix',
  },
  {
    id: 'yaw',
    name: 'FUN_005baf10',
    start: 0x5baf10,
    endInclusive: 0x5baf42,
    sha256: 'd75eeb32a8a6a4a344bcfb1b303f92b315af69ac7c68c3328ed0601927d521b4',
    role: 'client yaw rotation matrix',
  },
  {
    id: 'axisAngle',
    name: 'FUN_005baf50',
    start: 0x5baf50,
    endInclusive: 0x5bb016,
    sha256: 'fbcff183e21f88afd5124441031a1c70594d976a3b00b8810fede3a464a21aef',
    role: 'client axis-angle rotation matrix',
  },
  {
    id: 'matrixMultiply',
    name: 'FUN_005bb1f0',
    start: 0x5bb1f0,
    endInclusive: 0x5bb2f5,
    sha256: '2f67acaa2ed392d0af2be67b4868d2867a21a04d015f8a0622d1fee3d8c32cbe',
    role: '3x3 matrix multiplication into caller destination',
  },
  {
    id: 'matrixApplyPoint',
    name: 'FUN_005bb380',
    start: 0x5bb380,
    endInclusive: 0x5bb3d0,
    sha256: '54b9f1d752a59a57109d32da0eba69d59dfc340f89189523d24517306629f4f5',
    role: '3x3 matrix applied to a point',
  },
  {
    id: 'buildTransform',
    name: 'FUN_00582ed0',
    start: 0x582ed0,
    endInclusive: 0x582f87,
    sha256: '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15',
    role: 'constructs client yaw * axis rotation and copies nine floats to object+0x2c',
  },
  {
    id: 'loadSceneTransform',
    name: 'FUN_00582f90',
    start: 0x582f90,
    endInclusive: 0x5831fe,
    sha256: '1540a22c7a408e2274a329e3cb73bc1db7c2431f28ecb85e124cac52d1591b07',
    role: 'normal raw-XYZ loader with explicit type7 branch; no terrain sampling',
  },
  {
    id: 'type7Loader',
    name: 'FUN_005749f0',
    start: 0x5749f0,
    endInclusive: 0x574adf,
    sha256: '33265f93192eab14d0796d4b60e0db795b2f463932a8d94ee074ab1302c1d04a',
    role: 'type7 raw XYZ/elevation object field writer',
  },
  {
    id: 'xyzWriter',
    name: 'FUN_00638e20',
    start: 0x638e20,
    endInclusive: 0x638ea6,
    sha256: '37c0712208c20412c5ab504111dc89c67bc874965199f50a79a7730565373fc4',
    role: 'writes raw XYZ into object fields',
  },
  {
    id: 'loaderA',
    name: 'FUN_0057ac10',
    start: 0x57ac10,
    endInclusive: 0x57b00f,
    sha256: '63a8b56d4cab50acb785f965caf41952017fb4c9299af385ba0f5d705e620728',
    role: 'scene loader A with call to FUN_00582f90',
  },
  {
    id: 'loaderB',
    name: 'FUN_0057cfb0',
    start: 0x57cfb0,
    endInclusive: 0x57d312,
    sha256: '9ef26a785fedefa73cb2c85e6460a44fd79f457520d2a380850d25479c19fb9f',
    role: 'scene loader B with calls to FUN_00582f90',
  },
  {
    id: 'worldMatrix',
    name: 'FUN_005b7c90',
    start: 0x5b7c90,
    endInclusive: 0x5b7dde,
    sha256: '29b082b86572dac8ed10d879021b5278086497d4828ac0a42fc93225ea707727',
    role: 'local-to-world S/R/T composition with explicit parent branch',
  },
  {
    id: 'mountA',
    name: 'FUN_0057a0e0',
    start: 0x57a0e0,
    endInclusive: 0x57ac03,
    sha256: '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc',
    role: 'scene mount A calling scene helpers and loader B',
  },
  {
    id: 'mountB',
    name: 'FUN_0057d9e0',
    start: 0x57d9e0,
    endInclusive: 0x57dcc2,
    sha256: '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934',
    role: 'scene mount B calling loader A',
  },
]);

const EXPECTED_SPAN_DIRECT_CALL_COUNTS = Object.freeze({
  piInitializer: 0,
  axisX: 0,
  axisY: 0,
  yaw: 0,
  axisAngle: 0,
  matrixMultiply: 0,
  matrixApplyPoint: 0,
  buildTransform: 5,
  loadSceneTransform: 13,
  type7Loader: 1,
  xyzWriter: 0,
  loaderA: 15,
  loaderB: 17,
  worldMatrix: 3,
  mountA: 95,
  mountB: 27,
});
const functionSpanEvidence = [];
for (const span of FUNCTION_SPANS) {
  const buffer = sliceVa(span.start, span.endInclusive);
  const sizeBytes = span.endInclusive - span.start + 1;
  assertEqual(`binary.span.${span.id}.size`, buffer.length, sizeBytes);
  assertEqual(`binary.span.${span.id}.sha256`, sha256(buffer), span.sha256);
  const directCallScan = scanX86SpanDirectCalls(buffer, {
    startVa: span.start,
    endInclusive: span.endInclusive,
  });
  assertEqual(`binary.span.${span.id}.decodeExactEnd`, directCallScan.exactEnd, true);
  assertEqual(
    `binary.span.${span.id}.decodedByteCount`,
    directCallScan.instructions.reduce(
      (total, instruction) => total + instruction.length,
      0,
    ),
    sizeBytes,
  );
  assertEqual(
    `binary.span.${span.id}.directCallCount`,
    directCallScan.directCallCount,
    EXPECTED_SPAN_DIRECT_CALL_COUNTS[span.id],
  );
  const directCalls = directCallScan.directCalls.map((call) => ({
    callerVa: hexByte(call.callerVa, 8),
    resolvedTarget: hexByte(call.resolvedTarget, 8),
    bytesHex: call.bytesHex,
  }));
  functionSpanEvidence.push({
    id: span.id,
    name: span.name,
    start: hexByte(span.start, 8),
    endInclusive: hexByte(span.endInclusive, 8),
    startVa: span.start,
    endInclusiveVa: span.endInclusive,
    sizeBytes,
    sha256: span.sha256,
    bytesHex: buffer.toString('hex'),
    instructionCount: directCallScan.instructionCount,
    decodedByteCount: directCallScan.instructions.reduce(
      (total, instruction) => total + instruction.length,
      0,
    ),
    linearDecodeExactEnd: directCallScan.exactEnd,
    directCallCount: directCallScan.directCallCount,
    directCalls,
    role: span.role,
    evidenceGrade: 'A-static-bytes-and-control-flow',
  });
}
const terrainSamplerDirectCallsInPinnedSpans = functionSpanEvidence.flatMap(
  (span) => span.directCalls.filter(
    (call) => call.resolvedTarget === '0x00581850',
  ).map((call) => ({
    spanId: span.id,
    ...call,
  })),
);
assertEqual(
  'binary.spanDirectCallScan.directCallTotal',
  sum(functionSpanEvidence.map((span) => span.directCallCount)),
  176,
);
assertJsonEqual(
  'binary.spanDirectCallScan.terrainSamplerCalls',
  terrainSamplerDirectCallsInPinnedSpans,
  [],
);
const spanDirectCallScan = {
  method:
    'complete linear x86 length decode across all 16 byte-pinned function spans',
  claimBoundary:
    'Covers direct E8 rel32 calls at decoded instruction boundaries inside the 16 spans only; it is not a transitive or indirect call graph.',
  spanCount: functionSpanEvidence.length,
  instructionCount: sum(
    functionSpanEvidence.map((span) => span.instructionCount),
  ),
  decodedByteCount: sum(
    functionSpanEvidence.map((span) => span.decodedByteCount),
  ),
  directCallCount: sum(
    functionSpanEvidence.map((span) => span.directCallCount),
  ),
  spans: functionSpanEvidence.map((span) => ({
    id: span.id,
    name: span.name,
    startVa: span.startVa,
    endInclusive: span.endInclusiveVa,
    sizeBytes: span.sizeBytes,
    instructionCount: span.instructionCount,
    decodedByteCount: span.decodedByteCount,
    linearDecodeExactEnd: span.linearDecodeExactEnd,
    directCallCount: span.directCallCount,
  })),
  terrainSamplerTarget: {
    va: '0x00581850',
    directCallCount: terrainSamplerDirectCallsInPinnedSpans.length,
    directCallerVas: terrainSamplerDirectCallsInPinnedSpans.map(
      (call) => call.callerVa,
    ),
  },
};

const ANCHOR_SPECS = Object.freeze([
  ['pi.full', 0x5bbff0, 'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390'],
  ['build.yawLoad', 0x582ed7, '8b4814'],
  ['build.flagsLoad', 0x582eda, '668b40066685c0'],
  ['build.zeroBranch', 0x582ede, '6685c0894c2404751e'],
  ['build.lowByteMask', 0x582f09, '81e1ff000000'],
  ['build.bit15Test', 0x582f0f, 'f6c480'],
  ['build.piLoad', 0x582f1a, 'd80d240d8c00'],
  ['build.halfLoad', 0x582f20, 'd80dd4e86600'],
  ['build.callAxisAngle', 0x582efa, 'e851800300'],
  ['build.callAxisY', 0x582f35, 'e8967f0300'],
  ['build.callAxisX', 0x582f45, 'e8467f0300'],
  ['build.callYaw', 0x582f55, 'e8b67f0300'],
  ['build.callMultiply', 0x582f68, 'e883820300'],
  ['build.copyNine', 0x582f74, '8d792cb909000000'],
  ['scene.type7Test', 0x583099, '833b077543'],
  ['scene.type7Call', 0x5830bc, 'e82f19ffff'],
  ['scene.type7Stores', 0x5830cd, '898608010000898e0c010000899610010000'],
  ['scene.rawXyzCopy', 0x5830e1, '8d43088b108d4e5089118b5004895104'],
  ['scene.callBuildRotation', 0x5830fb, 'e8d0fdffff'],
  ['scene.scaleZeroCompare', 0x583103, 'd81d04e96600dfe0f6c440'],
  ['scene.scaleOneLoad', 0x583115, 'dd0578f26600'],
  ['scene.absScale', 0x58311b, 'd9e1'],
  ['scene.storeScale', 0x58311d, 'd95e5c'],
  ['scene.virtualCall30', 0x58312f, 'ff5230'],
  ['type7.callXyzWriter', 0x574a08, 'e813440c00'],
  ['type7.rawTo2cFields', 0x574a1d, '8b462c894c24088b4c24048954240c8b'],
  ['type7.rawTo38Fields', 0x574a4f, '8b5638894424088b44240483c2508902'],
  ['type7.obj44Branch', 0x574a71, '8b464485c0742f8b4c24148b54241889'],
  ['type7.obj50Branch', 0x574ab7, '8b4650894c24088b4c240483c0508954'],
  ['worldMatrix.parentFlag', 0x5b7d40, 'a0800b8c0084c0'],
  ['startup.pushEnd', 0x595c8b, '6828cd7f006800f07e00e8b2000000'],
  ['startup.inittermThunk', 0x595d4c, 'ff2520e46600'],
]);
const binaryAnchors = [];
for (const [id, va, expectedHex] of ANCHOR_SPECS) {
  const actualHex = sliceVa(va, va + (expectedHex.length / 2) - 1).toString('hex');
  assertEqual(`binary.anchor.${id}`, actualHex, expectedHex);
  binaryAnchors.push({
    id,
    va: hexByte(va, 8),
    vaNumber: va,
    bytesHex: actualHex,
    passed: true,
  });
}

const directCall = (callerVa) => {
  const offset = fileOffsetForVa(callerVa);
  const opcode = binary[offset];
  const resolvedTarget = opcode === 0xe8
    ? callerVa + 5 + binary.readInt32LE(offset + 1)
    : null;
  return {
    callerVa,
    bytesHex: binary.subarray(offset, offset + 5).toString('hex'),
    opcode: binary[offset],
    resolvedTarget,
  };
};
const SELECTED_DIRECT_CALL_GROUPS = Object.freeze({
  buildTransformCallers: [
    [0x56f2c5, 0x582ed0],
    [0x56f63b, 0x582ed0],
    [0x5827e6, 0x582ed0],
    [0x582934, 0x582ed0],
    [0x5830fb, 0x582ed0],
    [0x583300, 0x582ed0],
  ],
  sceneLoaderCallers: [
    [0x57aeeb, 0x582f90],
    [0x57d0ea, 0x582f90],
    [0x57d2b3, 0x582f90],
  ],
  type7Callers: [
    [0x56f282, 0x5749f0],
    [0x56f685, 0x5749f0],
    [0x5830bc, 0x5749f0],
  ],
  worldMatrixCallers: [
    [0x59c8d6, 0x5b7c90],
    [0x5a75d9, 0x5b7c90],
    [0x5ac106, 0x5b7c90],
    [0x5acf73, 0x5b7c90],
    [0x5b08a3, 0x5b7c90],
    [0x5b31a3, 0x5b7c90],
    [0x5bed13, 0x5b7c90],
  ],
  buildInternalCalls: [
    [0x582efa, 0x5baf50],
    [0x582f35, 0x5baed0],
    [0x582f45, 0x5bae90],
    [0x582f55, 0x5baf10],
    [0x582f68, 0x5bb1f0],
  ],
  worldMatrixInternalCalls: [
    [0x5b7cc2, 0x5bb1f0],
    [0x5b7cdf, 0x5bb380],
    [0x5b7d5f, 0x5bb380],
  ],
  type7InternalCall: [[0x574a08, 0x638e20]],
  mountAInternalCalls: [
    [0x57a48f, 0x5702a0],
    [0x57a4b5, 0x5b82a0],
    [0x57a4c3, 0x5b87c0],
    [0x57a4d1, 0x5b84a0],
    [0x57a4f0, 0x5b82a0],
    [0x57a4fb, 0x5b87c0],
    [0x57a506, 0x5b84a0],
    [0x57a533, 0x5b82a0],
    [0x57a543, 0x5b87c0],
    [0x57a54b, 0x5b84a0],
    [0x57ab09, 0x57cfb0],
  ],
  mountBInternalCall: [[0x57dbca, 0x57ac10]],
});
const selectedDirectCallGroups = {};
for (const [groupId, edges] of Object.entries(SELECTED_DIRECT_CALL_GROUPS)) {
  selectedDirectCallGroups[groupId] = edges.map(([callerVa, targetVa]) => {
    const call = directCall(callerVa);
    assertEqual(
      `selectedDirectCallGroups.${groupId}.${hexByte(callerVa, 8)}.target`,
      call.resolvedTarget,
      targetVa,
    );
    return {
      callerVa: hexByte(callerVa, 8),
      resolvedTarget: hexByte(targetVa, 8),
      bytesHex: call.bytesHex,
    };
  });
}
assertEqual(
  'selectedDirectCallGroups.worldMatrixCallers.count',
  selectedDirectCallGroups.worldMatrixCallers.length,
  7,
);
const selectedDirectCallsInsidePinnedSpans = [];
for (
  const [groupId, edges] of Object.entries(SELECTED_DIRECT_CALL_GROUPS)
) {
  for (const [callerVa, targetVa] of edges) {
    const span = functionSpanEvidence.find((entry) => (
      callerVa >= entry.startVa && callerVa <= entry.endInclusiveVa
    ));
    if (!span) continue;
    const matched = span.directCalls.some((call) => (
      call.callerVa === hexByte(callerVa, 8)
      && call.resolvedTarget === hexByte(targetVa, 8)
    ));
    assertEqual(
      `selectedDirectCallGroups.${groupId}.${hexByte(callerVa, 8)}.spanDecoded`,
      matched,
      true,
    );
    selectedDirectCallsInsidePinnedSpans.push({
      spanId: span.id,
      callerVa: hexByte(callerVa, 8),
      resolvedTarget: hexByte(targetVa, 8),
    });
  }
}
assertEqual(
  'selectedDirectCallGroups.insidePinnedSpanCount',
  selectedDirectCallsInsidePinnedSpans.length,
  26,
);
const selectedDirectCallEvidence = {
  claimBoundary:
    'Targeted byte-exact E8 call sites used to anchor owner relationships; external caller rows are intentionally outside the 16-span complete scan.',
  groups: selectedDirectCallGroups,
};

const initTableStartVa = 0x7ef000;
const initTableEndVa = 0x7fcd28;
const initTable = binary.subarray(
  fileOffsetForVa(initTableStartVa),
  fileOffsetForVa(initTableEndVa),
);
assertEqual('startup.initTable.bytes', initTable.length, 56_616);
assertEqual(
  'startup.initTable.sha256',
  sha256(initTable),
  '942560d89dc4f60d83004bde709b01e77c380d891e4ded5794a4a66524c69650',
);
const initTableEntries = [];
const initZeroIndices = [];
for (let index = 0; index < initTable.length / 4; index += 1) {
  const value = initTable.readUInt32LE(index * 4);
  initTableEntries.push(value);
  if (value === 0) initZeroIndices.push(index);
}
assertJsonEqual('startup.initTable.zeroIndices', initZeroIndices, [0]);
assertEqual(
  'startup.initTable.nonzeroCount',
  initTableEntries.filter((value) => value !== 0).length,
  14_153,
);
assertEqual('startup.initTable.piIndex', initTableEntries[13_170], 0x5bbff0);
assertEqual('startup.initTable.piPrevious', initTableEntries[13_169], 0x5bad80);
assertEqual('startup.initTable.piNext', initTableEntries[13_171], 0x5bc010);
assertJsonEqual(
  'startup.inittermSequence',
  {
    pushEndAt: sliceVa(0x595c8b, 0x595c8f).toString('hex'),
    pushBeginAt: sliceVa(0x595c90, 0x595c94).toString('hex'),
    callAt: directCall(0x595c95),
  },
  {
    pushEndAt: '6828cd7f00',
    pushBeginAt: '6800f07e00',
    callAt: {
      callerVa: 0x595c95,
      bytesHex: 'e8b2000000',
      opcode: 0xe8,
      resolvedTarget: 0x595d4c,
    },
  },
);
const inittermIltVa = 0x7ec278;
const inittermIatVa = 0x66e420;
const inittermHintNameRva = readU32Va(inittermIltVa);
assertEqual('startup.initterm.iltSlotIndex', (inittermIltVa - 0x7ec0e4) / 4, 101);
assertEqual('startup.initterm.hintNameRva', inittermHintNameRva, 0x3ed650);
assertEqual('startup.initterm.hint', binary.readUInt16LE(inittermHintNameRva), 0x010f);
assertEqual(
  'startup.initterm.name',
  binary.subarray(inittermHintNameRva + 2, inittermHintNameRva + 11).toString('ascii'),
  '_initterm',
);
assertEqual('startup.initterm.iatVa', inittermIatVa, 0x66e420);
assertEqual('startup.initterm.iatFileOffset', fileOffsetForVa(inittermIatVa), 0x26e420);
assertEqual('startup.initterm.iatStoredRva', readU32Va(inittermIatVa), inittermHintNameRva);
assertEqual('startup.initterm.jmpThunk', sliceVa(0x595d4c, 0x595d51).toString('hex'), 'ff2520e46600');
assertEqual('constants.piOneDouble', binary.readDoubleLE(fileOffsetForVa(0x67dad0)), 1);
assertEqual('constants.piFourSingle', binary.readFloatLE(fileOffsetForVa(0x67dac8)), 4);
assertEqual('constants.halfSingle', binary.readFloatLE(fileOffsetForVa(0x66e8d4)), 0.5);
assertEqual('constants.scaleOneDouble', binary.readDoubleLE(fileOffsetForVa(0x66f278)), 1);

const previousEnvelope = sliceVa(0x582f90, 0x58321f);
const trailingEnvelope = sliceVa(0x5831ff, 0x58321f);
assertEqual('binary.previousEnvelope.bytes', previousEnvelope.length, 656);
assertEqual(
  'binary.previousEnvelope.sha256',
  sha256(previousEnvelope),
  '91b4bef0b1aa27de09214fc8cec83447cd39e8e2287a16ffa0da6ddf2c3f93a8',
);
assertEqual('binary.trailingEnvelope.bytes', trailingEnvelope.length, 33);
assertEqual('binary.trailingEnvelope.firstByte', trailingEnvelope[0], 0x90);
assertEqual('binary.trailingEnvelope.retByte', trailingEnvelope[24], 0xc3);
assertEqual('binary.trailingEnvelope.lastByte', trailingEnvelope.at(-1), 0x90);
assertEqual(
  'binary.trailingEnvelope.alignmentPadding',
  trailingEnvelope.subarray(25).every((value) => value === 0x90),
  true,
);

const startupEvidence = {
  initTable: {
    startVa: hexByte(initTableStartVa, 8),
    endExclusiveVa: hexByte(initTableEndVa, 8),
    bytes: initTable.length,
    dwordEntries: initTableEntries.length,
    sha256: sha256(initTable),
    zeroIndices: initZeroIndices,
    nonzeroEntries: initTableEntries.filter((value) => value !== 0).length,
    piInitializerIndex: 13_170,
    piInitializerVa: '0x005bbff0',
    neighbors: [0x5bad80, 0x5bbff0, 0x5bc010].map((value) => hexByte(value, 8)),
  },
  startupSequence: {
    beginVa: '0x007ef000',
    endExclusiveVa: '0x007fcd28',
    pushEndVa: '0x00595c8b',
    pushBeginVa: '0x00595c90',
    callInittermVa: '0x00595c95',
    thunkVa: '0x00595d4c',
    importedFunction: '_initterm',
    iltStartVa: '0x007ec0e4',
    iltSlotIndex: 101,
    iltSlotVa: hexByte(inittermIltVa, 8),
    hintNameRva: hexByte(inittermHintNameRva, 8),
    hint: hexByte(0x010f, 4),
    functionNameStringVa: hexByte(IMAGE_BASE + inittermHintNameRva + 2, 8),
    iatSlotVa: hexByte(inittermIatVa, 8),
    iatSlotFileOffset: hexByte(0x26e420, 8),
    preBindingIatValueRva: hexByte(inittermHintNameRva, 8),
    note:
      '0x3ec2d4 is the USER32.dll ILT start; the MSVCRT _initterm hint-name RVA stored by slot 101 is 0x3ed650. The prior draft label is corrected here.',
  },
  bssTarget: {
    va: '0x008c0d24',
    dataSectionRawEnd: '0x00415000',
    dataSectionVirtualEnd: '0x008c3914',
    fileBacked: false,
    initializer: 'FUN_005bbff0',
    meaning: 'zero-initialized BSS float32 destination assigned at startup before scene use',
  },
  constants: {
    atanOneDoubleVa: '0x0067dad0',
    atanOneDouble: 1,
    fourFloatVa: '0x0067dac8',
    fourFloat: 4,
    halfFloatVa: '0x0066e8d4',
    halfFloat: 0.5,
    oneDoubleVa: '0x0066f278',
    oneDouble: 1,
    resultFloat32: Math.fround(Math.PI),
    resultFloat32Hex: '40490fdb',
  },
};

const w027Report = JSON.parse(coreBuffers.w027Report.toString('utf8'));
const environmentArchive = JSON.parse(
  coreBuffers.environmentArchive.toString('utf8'),
);
const terrainMetadata = JSON.parse(
  coreBuffers.terrainMetadata.toString('utf8'),
);
const e142ZoneMatrix = JSON.parse(
  coreBuffers.e142ZoneMatrix.toString('utf8'),
);
const environmentManifest = JSON.parse(
  coreBuffers.environmentManifest.toString('utf8'),
);

assertEqual('w027.workItem', w027Report.workItem, 'RF-W027');
assertEqual('w027.issue', w027Report.issue, '#95');
assertJsonEqual('w027.zones', w027Report.scope.zoneIds, [...MAPPED_ZONE_IDS]);
assertEqual('w027.mappedRecords', w027Report.environment.summary.checked, 12_873);
assertEqual(
  'w027.mismatchCandidates',
  w027Report.environment.mismatchAttribution.candidates.length,
  4_558,
);
assertEqual('environmentManifest.outputBytes', environmentManifest.outputBytes, 61_480_786);
assertEqual(
  'environmentManifest.outputSha256',
  environmentManifest.outputSha256,
  CORE_INPUT_SPECS.environmentArchive.sha256,
);
assertEqual('e142.evidenceId', e142ZoneMatrix.evidenceId, 'E142');
assertJsonEqual('e142.mismatchSplit', e142ZoneMatrix.aggregate.mismatchByClassification, {
  'web-transform-drift': 3_675,
  'source-geometry-design': 883,
});

const TOB_DIRECTORY = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'map',
  'tob',
);
const MESH_DIRECTORY = path.join(
  projectRoot,
  'imports',
  'gayax-environment-assets',
  'meshes',
);
const regularDirectoryFiles = (directory, extension, assertionPrefix) => {
  const entries = fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  check(
    `${assertionPrefix}.allRegular`,
    entries.every((entry) => entry.isFile() && !entry.isSymbolicLink()),
    entries
      .filter((entry) => !entry.isFile() || entry.isSymbolicLink())
      .map((entry) => entry.name)
      .join(','),
  );
  check(
    `${assertionPrefix}.extension`,
    entries.every((entry) => entry.name.toLowerCase().endsWith(extension)),
    entries.map((entry) => entry.name).join(','),
  );
  return entries.map((entry) => entry.name);
};

const tobFileNames = regularDirectoryFiles(
  TOB_DIRECTORY,
  '.tob',
  'tob.directory',
);
const expectedTobInputs = [...environmentArchive.inputs.tobFiles]
  .sort((left, right) => left.sourceZoneId - right.sourceZoneId);
assertEqual('tob.directory.count', tobFileNames.length, 39);
assertJsonEqual(
  'tob.directory.exactSet',
  tobFileNames,
  expectedTobInputs.map((entry) => path.posix.basename(entry.path)).sort(),
);

const rawTobByPath = new Map();
const rawTobByZone = new Map();
const tobInventoryRows = [];
const rawLayoutMismatches = [];
let tobTotalBytes = 0;
let tobTotalRecords = 0;
let rawLayoutComparedRecords = 0;
const directTobTypeCounts = new Map();
const tobAggregateLines = [];
for (const input of expectedTobInputs) {
  const fileName = path.posix.basename(input.path);
  const absolutePath = path.join(TOB_DIRECTORY, fileName);
  const buffer = fs.readFileSync(absolutePath);
  const actualSha256 = sha256(buffer);
  assertEqual(`tob.file.${input.sourceZoneId}.bytes`, buffer.length, input.bytes);
  assertEqual(`tob.file.${input.sourceZoneId}.sha256`, actualSha256, input.sha256);
  assertEqual(`tob.file.${input.sourceZoneId}.mod32`, buffer.length % 32, 0);
  const recordCount = buffer.length / 32;
  const records = [];
  const typeCounts = new Map();
  for (let recordIndex = 0; recordIndex < recordCount; recordIndex += 1) {
    const offset = recordIndex * 32;
    const type = buffer.readUInt32LE(offset);
    const record = {
      recordIndex,
      type,
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
      raw: {
        clientWorldX: buffer.readFloatLE(offset + 8),
        clientWorldY: buffer.readFloatLE(offset + 12),
        elevation: buffer.readFloatLE(offset + 16),
        transformA: buffer.readFloatLE(offset + 20),
        transformB: buffer.readFloatLE(offset + 24),
        boundExtent: buffer.readFloatLE(offset + 28),
      },
      rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
    };
    records.push(record);
    typeCounts.set(String(type), (typeCounts.get(String(type)) ?? 0) + 1);
    directTobTypeCounts.set(
      String(type),
      (directTobTypeCounts.get(String(type)) ?? 0) + 1,
    );
  }
  rawTobByPath.set(input.path, records);
  rawTobByZone.set(String(input.sourceZoneId), records);
  tobTotalBytes += buffer.length;
  tobTotalRecords += recordCount;
  tobAggregateLines.push(`${input.path}\t${buffer.length}\t${actualSha256}\n`);
  tobInventoryRows.push({
    sourceZoneId: input.sourceZoneId,
    logicalPath: `gayax-web/${input.path}`,
    archivePath: input.path,
    bytes: buffer.length,
    recordCount,
    typeCounts: sortedObject(typeCounts.entries()),
    sha256: actualSha256,
  });

  const archivedLayout = environmentArchive.rawLayoutsBySourceZone?.[
    String(input.sourceZoneId)
  ];
  if (
    !archivedLayout
    || archivedLayout.sourceZoneId !== input.sourceZoneId
    || archivedLayout.sourceFile !== input.path
    || archivedLayout.bytes !== buffer.length
    || archivedLayout.sha256 !== actualSha256
    || archivedLayout.recordCount !== recordCount
    || canonicalJson(archivedLayout.typeCounts)
      !== canonicalJson(sortedObject(typeCounts.entries()))
  ) {
    rawLayoutMismatches.push({
      sourceZoneId: input.sourceZoneId,
      field: 'metadata',
    });
  }
  if (archivedLayout) {
    for (let recordIndex = 0; recordIndex < recordCount; recordIndex += 1) {
      const direct = records[recordIndex];
      const archived = archivedLayout.records?.[recordIndex];
      rawLayoutComparedRecords += 1;
      if (
        !archived
        || archived.sourceZoneId !== input.sourceZoneId
        || archived.sourceFile !== input.path
        || archived.recordIndex !== recordIndex
        || archived.type !== direct.type
      ) {
        rawLayoutMismatches.push({
          sourceZoneId: input.sourceZoneId,
          recordIndex,
          field: 'header-or-type',
        });
        continue;
      }
      if (direct.type === 10) {
        if (archived.rawHex !== direct.rawHex) {
          rawLayoutMismatches.push({
            sourceZoneId: input.sourceZoneId,
            recordIndex,
            field: 'rawHex',
          });
        }
        continue;
      }
      if (archived.id !== direct.id || archived.flags !== direct.flags) {
        rawLayoutMismatches.push({
          sourceZoneId: input.sourceZoneId,
          recordIndex,
          field: 'id-or-flags',
        });
        continue;
      }
      for (const field of RAW_FIELDS) {
        if (!Object.is(archived.raw?.[field], direct.raw[field])) {
          rawLayoutMismatches.push({
            sourceZoneId: input.sourceZoneId,
            recordIndex,
            field: `raw.${field}`,
          });
          break;
        }
      }
    }
  }
}
assertEqual('tob.totalBytes', tobTotalBytes, 462_560);
assertEqual('tob.totalRecords', tobTotalRecords, 14_455);
assertEqual('tob.rawLayout.comparedRecords', rawLayoutComparedRecords, 14_455);
assertEqual('tob.rawLayout.mismatchCount', rawLayoutMismatches.length, 0);
assertJsonEqual('tob.rawLayout.mismatches', rawLayoutMismatches, []);
assertJsonEqual('tob.typeCounts', sortedObject(directTobTypeCounts.entries()), {
  0: 1_972,
  1: 193,
  2: 830,
  3: 5_864,
  4: 1_147,
  6: 10,
  7: 3_488,
  10: 636,
  100: 315,
});
const tobAggregateSha256 = sha256(
  Buffer.from(tobAggregateLines.join(''), 'utf8'),
);
assertEqual(
  'tob.aggregateSha256',
  tobAggregateSha256,
  'b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa',
);

const archiveAssetsById = new Map(
  (environmentArchive.assets ?? []).map((asset) => [asset.id, asset]),
);
assertEqual('archive.assets.rows', environmentArchive.assets?.length ?? 0, 626);
assertEqual('archive.assets.uniqueIds', archiveAssetsById.size, 626);

const w027CandidateById = new Map(
  w027Report.environment.mismatchAttribution.candidates.map(
    (candidate) => [candidate.instanceId, candidate],
  ),
);
const w027BridgeCandidateById = new Map(
  w027Report.environment.bridge.candidates.map(
    (candidate) => [candidate.instanceId, candidate],
  ),
);
assertEqual('w027.candidateIndex.unique', w027CandidateById.size, 4_558);
assertEqual('w027.bridgeCandidateIndex.unique', w027BridgeCandidateById.size, 52);
assertEqual(
  'w027.bridgeCandidatesSubsetOfMismatchCandidates',
  [...w027BridgeCandidateById.keys()].every(
    (instanceId) => w027CandidateById.has(instanceId),
  ),
  true,
);

const candidateAssetIds = uniqueSorted(
  w027Report.environment.mismatchAttribution.candidates.map(
    (candidate) => candidate.assetId,
  ),
);
const bridgeAssetIds = uniqueSorted(
  w027Report.environment.bridge.candidates.map((candidate) => candidate.assetId),
);
assertEqual('candidateAssetIds.count', candidateAssetIds.length, 277);
assertEqual('bridgeAssetIds.count', bridgeAssetIds.length, 25);
assertEqual(
  'bridgeAssetIds.subsetOfCandidateAssetIds',
  bridgeAssetIds.every((assetId) => candidateAssetIds.includes(assetId)),
  true,
);
const candidateMeshFileNames = new Set();
for (const assetId of candidateAssetIds) {
  const asset = archiveAssetsById.get(assetId);
  check(`candidateAsset.${assetId}.exists`, Boolean(asset), assetId);
  assertEqual(
    `candidateAsset.${assetId}.meshPath`,
    asset.meshPath,
    `imports/gayax-environment-assets/meshes/${assetId}.json`,
  );
  candidateMeshFileNames.add(path.posix.basename(asset.meshPath));
}

function decodeMeshPositions(mesh) {
  const primitives = mesh?.lods?.[0]?.primitives ?? [];
  const chunks = [];
  let vertexCount = 0;
  let invalidPrimitiveCount = 0;
  for (const primitive of primitives) {
    const positions = decodeFloat32ArrayBase64(primitive?.buffers?.positions);
    if (positions.length % 3 !== 0) invalidPrimitiveCount += 1;
    chunks.push(positions);
    vertexCount += positions.length / 3;
  }
  const merged = new Float32Array(vertexCount * 3);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return {
    positions: merged,
    primitiveCount: primitives.length,
    vertexCount,
    invalidPrimitiveCount,
    materialBindingCount: new Set(
      primitives.map((primitive) => `${mesh.id}:${primitive.materialId}`),
    ).size,
  };
}

const meshFileNames = regularDirectoryFiles(
  MESH_DIRECTORY,
  '.json',
  'mesh.directory',
);
assertEqual('mesh.directory.count', meshFileNames.length, 626);
assertJsonEqual(
  'mesh.directory.exactSet',
  meshFileNames,
  (environmentArchive.assets ?? [])
    .map((asset) => path.posix.basename(asset.meshPath))
    .sort(),
);
const candidateMeshCache = new Map();
const meshInventoryRows = [];
let meshTotalBytes = 0;
let meshInvalidPrimitivePositionCount = 0;
const meshAggregateLines = [];
for (const fileName of meshFileNames) {
  const absolutePath = path.join(MESH_DIRECTORY, fileName);
  const buffer = fs.readFileSync(absolutePath);
  const digest = sha256(buffer);
  meshTotalBytes += buffer.length;
  meshAggregateLines.push(
    `imports/gayax-environment-assets/meshes/${fileName}\t${buffer.length}\t${digest}\n`,
  );
  meshInventoryRows.push({
    logicalPath: `gayax-web/imports/gayax-environment-assets/meshes/${fileName}`,
    bytes: buffer.length,
    sha256: digest,
  });
  if (!candidateMeshFileNames.has(fileName)) continue;
  const mesh = JSON.parse(buffer.toString('utf8'));
  const decoded = decodeMeshPositions(mesh);
  meshInvalidPrimitivePositionCount += decoded.invalidPrimitiveCount;
  candidateMeshCache.set(mesh.id, {
    assetId: mesh.id,
    meshPath: `gayax-web/imports/gayax-environment-assets/meshes/${fileName}`,
    bytes: buffer.length,
    sha256: digest,
    bounds: mesh.bounds,
    sourceBounds: mesh.sourceBounds,
    recommendedScale: mesh.recommendedScale,
    footprintRadiusSource: mesh.footprintRadiusSource,
    coordinateSystem: mesh.coordinateSystem,
    placementStatus: mesh.placementStatus,
    summary: mesh.summary,
    primitiveCount: decoded.primitiveCount,
    vertexCount: decoded.vertexCount,
    materialBindingCount: decoded.materialBindingCount,
    positions: decoded.positions,
  });
}
assertEqual('mesh.directory.totalBytes', meshTotalBytes, 104_556_005);
assertEqual(
  'mesh.directory.aggregateSha256',
  sha256(Buffer.from(meshAggregateLines.join(''), 'utf8')),
  '08007f35be44ed07238b24886e13f5624589ff06c4a30988be21a61fdc77d80f',
);
assertEqual('mesh.candidateAssetCache.count', candidateMeshCache.size, 277);
assertEqual(
  'mesh.candidateAssetCache.invalidPrimitivePositionCount',
  meshInvalidPrimitivePositionCount,
  0,
);
assertEqual(
  'mesh.candidateAssetCache.primitiveCount',
  sum([...candidateMeshCache.values()].map((mesh) => mesh.primitiveCount)),
  9_339,
);
assertEqual(
  'mesh.candidateAssetCache.vertexCount',
  sum([...candidateMeshCache.values()].map((mesh) => mesh.vertexCount)),
  855_864,
);
for (const mesh of candidateMeshCache.values()) {
  assertEqual(
    `mesh.${mesh.assetId}.primitiveCount`,
    mesh.primitiveCount,
    mesh.summary.outputShapes,
  );
  assertEqual(
    `mesh.${mesh.assetId}.vertexCount`,
    mesh.vertexCount,
    mesh.summary.vertexCount,
  );
}

const terrainByZone = new Map(
  terrainMetadata.zones.map((terrain) => [String(terrain.id), terrain]),
);
function createTerrainSampler(terrain, heightBuffer) {
  const rawWidth = terrain.width + 1;
  const rawHeight = terrain.height + 1;
  if (heightBuffer.length !== rawWidth * rawHeight * 2) {
    throw new RangeError(
      `terrain ${terrain.id} height bytes ${heightBuffer.length} != ${rawWidth * rawHeight * 2}`,
    );
  }
  const heights = new Uint16Array(rawWidth * rawHeight);
  for (let y = 0; y < rawHeight; y += 1) {
    const sourceRow = rawHeight - 1 - y;
    for (let x = 0; x < rawWidth; x += 1) {
      heights[y * rawWidth + x] = heightBuffer.readUInt16LE(
        (sourceRow * rawWidth + x) * 2,
      );
    }
  }
  const mapWidth = Number(terrain.mapWidth);
  const mapHeight = Number(terrain.mapHeight);
  const vertexSpacingX = mapWidth / terrain.width;
  const vertexSpacingY = mapHeight / terrain.height;
  return {
    terrain,
    sample(x, y) {
      const worldX = Number(x);
      const worldY = Number(y);
      if (
        !Number.isFinite(worldX)
        || !Number.isFinite(worldY)
        || worldX < 0
        || worldY < 0
        || worldX > mapWidth
        || worldY > mapHeight
      ) {
        return null;
      }
      const gridX = Math.min(
        terrain.width,
        Math.max(0, worldX / vertexSpacingX),
      );
      const gridY = Math.min(
        terrain.height,
        Math.max(0, worldY / vertexSpacingY),
      );
      const left = Math.min(terrain.width - 1, Math.floor(gridX));
      const top = Math.min(terrain.height - 1, Math.floor(gridY));
      const fractionX = Math.max(0, Math.min(1, gridX - left));
      const fractionY = Math.max(0, Math.min(1, gridY - top));
      const at = (column, row) => heights[row * rawWidth + column];
      const topLeft = at(left, top);
      const topRight = at(left + 1, top);
      const bottomLeft = at(left, top + 1);
      const bottomRight = at(left + 1, top + 1);
      const upper = topLeft + (topRight - topLeft) * fractionX;
      const lower = bottomLeft + (bottomRight - bottomLeft) * fractionX;
      const raw = upper + (lower - upper) * fractionY;
      return {
        z: (raw - 10_000) / 20,
        raw,
        zoneId: String(terrain.id),
      };
    },
  };
}
const terrainSamplers = new Map();
for (const zoneId of MAPPED_ZONE_IDS) {
  const terrain = terrainByZone.get(zoneId);
  check(`terrain.${zoneId}.exists`, Boolean(terrain), zoneId);
  assertEqual(
    `terrain.${zoneId}.heightFile`,
    terrain.heightFile,
    `imports/gayax-server/zoned/height${zoneId}.raw`,
  );
  terrainSamplers.set(
    zoneId,
    createTerrainSampler(terrain, serverRawHeightBuffers.get(zoneId)),
  );
}

function clientRotationTrig(yawRadians, flags) {
  const c0 = Math.cos(yawRadians);
  const s0 = Math.sin(yawRadians);
  const yaw = [c0, s0, 0, -s0, c0, 0, 0, 0, 1];
  if (flags === 0) return yaw;
  const angle = (flags & 0xff) * Math.PI * 0.5;
  const c1 = Math.cos(angle);
  const s1 = Math.sin(angle);
  const axis = (flags & 0x8000) === 0
    ? [1, 0, 0, 0, c1, s1, 0, -s1, c1]
    : [c1, 0, -s1, 0, 1, 0, s1, 0, c1];
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return (
      yaw[row * 3] * axis[column]
      + yaw[row * 3 + 1] * axis[3 + column]
      + yaw[row * 3 + 2] * axis[6 + column]
    );
  });
}

function webglRotationQuarter(yawRadians, flags) {
  const yawCosine = Math.cos(yawRadians);
  const yawSine = Math.sin(yawRadians);
  const yawRotation = [
    yawCosine, yawSine, 0,
    -yawSine, yawCosine, 0,
    0, 0, 1,
  ];
  let clientRotation = yawRotation;
  if (flags !== 0) {
    const quarterTurn = (flags & 0xff) % 4;
    const axisCosine = quarterTurn === 0
      ? 1
      : quarterTurn === 2
        ? -1
        : 0;
    const axisSine = quarterTurn === 1
      ? 1
      : quarterTurn === 3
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
    clientRotation = Array.from({ length: 9 }, (_, index) => {
      const row = Math.floor(index / 3);
      const column = index % 3;
      return (
        yawRotation[row * 3] * axisRotation[column]
        + yawRotation[row * 3 + 1] * axisRotation[3 + column]
        + yawRotation[row * 3 + 2] * axisRotation[6 + column]
      );
    });
  }
  return [
    clientRotation[0], clientRotation[6], clientRotation[3],
    clientRotation[2], clientRotation[8], clientRotation[5],
    clientRotation[1], clientRotation[7], clientRotation[4],
  ];
}
const axisSwap = (matrix) => [
  matrix[0], matrix[6], matrix[3],
  matrix[2], matrix[8], matrix[5],
  matrix[1], matrix[7], matrix[4],
];
const maxFlatDifference = (left, right) => Math.max(
  ...left.map((value, index) => Math.abs(value - right[index])),
);

const ROTATION_FIXTURES = Object.freeze([
  { id: 'flags0', yawRadians: 0, flags: 0 },
  { id: 'flags0YawHalfPi', yawRadians: Math.PI / 2, flags: 0 },
  { id: 'flags1', yawRadians: 0, flags: 1 },
  { id: 'flags2', yawRadians: 0.7, flags: 2 },
  { id: 'flags3', yawRadians: -1.2, flags: 3 },
  { id: 'flags8001', yawRadians: 0.4, flags: 0x8001 },
  { id: 'flags8002', yawRadians: 0, flags: 0x8002 },
  { id: 'flags8003', yawRadians: 2.1, flags: 0x8003 },
]);
const rotationFixtures = [];
for (const fixture of ROTATION_FIXTURES) {
  const client = clientRotationTrig(fixture.yawRadians, fixture.flags);
  const expectedWebgl = axisSwap(client);
  const quarterWebgl = webglRotationQuarter(
    fixture.yawRadians,
    fixture.flags,
  );
  const difference = maxFlatDifference(quarterWebgl, expectedWebgl);
  assertApprox(
    `rotation.fixture.${fixture.id}.parity`,
    difference,
    0,
    1e-12,
  );
  if (fixture.flags === 0) {
    const yaw = [
      Math.cos(fixture.yawRadians),
      Math.sin(fixture.yawRadians),
      0,
      -Math.sin(fixture.yawRadians),
      Math.cos(fixture.yawRadians),
      0,
      0,
      0,
      1,
    ];
    assertApprox(
      `rotation.fixture.${fixture.id}.yaw`,
      maxFlatDifference(client, yaw),
      0,
      1e-15,
    );
  }
  rotationFixtures.push({
    ...fixture,
    clientRotationFlatRowMajor: client.map((value) => round(value, 12)),
    webglRotationFlatRowMajor: quarterWebgl.map((value) => round(value, 12)),
    maxAbsDifference: difference,
  });
}
assertApprox(
  'rotation.pi.float32',
  Math.fround(Math.PI),
  3.1415927410125732,
  0,
);
assertEqual(
  'rotation.pi.float32Hex',
  new Uint32Array(new Float32Array([Math.PI]).buffer)[0],
  0x40490fdb,
);

const environmentGroundOffset = (bounds, yawRadians, flags) => {
  if (!bounds?.min || !bounds?.max) return 0;
  const rotation = webglRotationQuarter(yawRadians, flags);
  const minimumY = (
    Math.min(rotation[1] * bounds.min[0], rotation[1] * bounds.max[0])
    + Math.min(rotation[4] * bounds.min[1], rotation[4] * bounds.max[1])
    + Math.min(rotation[7] * bounds.min[2], rotation[7] * bounds.max[2])
  );
  return Number.isFinite(minimumY) ? -minimumY : 0;
};
function buildEnvironmentModelMatrix(
  record,
  {
    elevation,
    bounds,
    recommendedScale,
    anchorToTerrain,
  },
) {
  const rawScale = Number(record.scale);
  const sourceScale = !Number.isFinite(rawScale) || rawScale === 0
    ? 1
    : Math.abs(rawScale);
  const scale = Number(recommendedScale) * sourceScale;
  const groundOffset = anchorToTerrain
    ? environmentGroundOffset(bounds, record.yawRadians, record.flags)
    : 0;
  const rotation = webglRotationQuarter(record.yawRadians, record.flags);
  const matrix = new Float32Array([
    rotation[0] * scale,
    rotation[1] * scale,
    rotation[2] * scale,
    0,
    rotation[3] * scale,
    rotation[4] * scale,
    rotation[5] * scale,
    0,
    rotation[6] * scale,
    rotation[7] * scale,
    rotation[8] * scale,
    0,
    Number(record.x),
    Number(elevation) + groundOffset * scale,
    Number(record.y),
    1,
  ]);
  return {
    placement: { scale, groundOffset, anchorToTerrain },
    matrix,
  };
}

function classifySceneAsset(record, layer) {
  const assetId = String(record?.assetId ?? '').trim().toLowerCase();
  if (
    /(?:^|[-_])(?:bridge|titanbridge|viaduct|aqueduct|trestle)(?:[-_\d]|$)/u.test(
      assetId,
    )
    || /titanbridge|titan-bottom/u.test(assetId)
  ) {
    return 'bridge';
  }
  if (layer === 'vegetation') {
    return record?.kind === 'grass' ? 'grass' : 'tree';
  }
  if (layer === 'scatter') {
    return record?.kind === 'scatter-special'
      ? 'scatter-special'
      : 'scatter-object';
  }
  if (layer === 'environment') {
    return String(record?.kind ?? '').startsWith('group')
      ? 'environment-group'
      : 'building';
  }
  return 'other';
}

function thresholdCounts(deltas) {
  return {
    withinTolerance0_0005: deltas.filter((value) => value <= 0.0005).length,
    above0_01: deltas.filter((value) => value > 0.01).length,
    above1: deltas.filter((value) => value > 1).length,
    above3: deltas.filter((value) => value > 3).length,
    above10: deltas.filter((value) => value > 10).length,
  };
}
function deltaSummary(deltas, maxInstanceId = null) {
  const finite = deltas.filter(Number.isFinite);
  return {
    count: finite.length,
    thresholdCounts: thresholdCounts(finite),
    meanAbsoluteDelta: finite.length
      ? round(sum(finite) / finite.length, 6)
      : null,
    maxAbsoluteDelta: finite.length ? round(Math.max(...finite), 4) : null,
    maxInstanceId,
  };
}

const layerLayoutsByZone = (layer) => {
  if (layer === 'environment') return environmentArchive.layoutsByZone;
  if (layer === 'vegetation') {
    return environmentArchive.vegetation?.layoutsByZone ?? {};
  }
  if (layer === 'scatter') {
    return environmentArchive.scatter?.layoutsByZone ?? {};
  }
  throw new Error(`unknown layer: ${layer}`);
};

const mappingRows = [];
const mappingRowById = new Map();
const rawTerrainZByInstanceId = new Map();
const sourceTerrainDeltaById = new Map();
const rawSourceMismatchRows = [];
const rawTypeIdFlagsMismatchRows = [];
const mappedCoordinateMismatchRows = [];
const mappedSourceMatching = {
  rowsChecked: 0,
  rawFieldComparisons: 0,
  mismatches: rawSourceMismatchRows,
};
let mappedRowsWithTerrain = 0;
const mappedTerrainUnavailableRows = [];

for (const zoneId of MAPPED_ZONE_IDS) {
  for (const layer of LAYERS) {
    const layout = layerLayoutsByZone(layer)[zoneId];
    check(
      `mapping.layout.${zoneId}.${layer}.exists`,
      Boolean(layout && Array.isArray(layout.records)),
      `${zoneId}/${layer}`,
    );
    for (const record of layout.records) {
      const sourceRaw = record.sourceRaw ?? record.raw ?? {};
      const rawLayout = rawTobByZone.get(String(record.sourceZoneId));
      const rawRecord = rawLayout?.[record.recordIndex] ?? null;
      const sourceType = record.sourceType ?? record.type;
      const sourceId = record.sourceId ?? record.id;
      const modernBounds = layout.bounds;
      const x = Number(record.coordinate?.modernLocalX);
      const y = Number(record.coordinate?.modernLocalY);
      const elevationWorld = Number(record.coordinate?.elevationWorld);
      const yawRadians = Number(record.derivedTransform?.yawRadians ?? 0);
      const scale = Number(record.derivedTransform?.scale ?? 1);
      mappedSourceMatching.rowsChecked += 1;

      if (!rawRecord || !rawRecord.raw) {
        rawSourceMismatchRows.push({
          instanceId: record.instanceId,
          reason: 'raw-record-missing',
        });
      } else {
        for (const field of RAW_FIELDS) {
          mappedSourceMatching.rawFieldComparisons += 1;
          if (!Object.is(sourceRaw[field], rawRecord.raw[field])) {
            rawSourceMismatchRows.push({
              instanceId: record.instanceId,
              sourceZoneId: record.sourceZoneId,
              recordIndex: record.recordIndex,
              field,
              mapped: sourceRaw[field],
              rawTob: rawRecord.raw[field],
            });
          }
        }
        if (
          sourceType !== rawRecord.type
          || sourceId !== rawRecord.id
          || record.flags !== rawRecord.flags
        ) {
          rawTypeIdFlagsMismatchRows.push({
            instanceId: record.instanceId,
            sourceZoneId: record.sourceZoneId,
            recordIndex: record.recordIndex,
            expected: {
              type: rawRecord.type,
              id: rawRecord.id,
              flags: rawRecord.flags,
            },
            actual: {
              type: sourceType,
              id: sourceId,
              flags: record.flags,
            },
          });
        }
        for (const field of RAW_FIELDS) {
          if (field === 'transformB' && sourceType === 7) continue;
          if (!Object.is(record.raw?.[field], rawRecord.raw[field])) {
            rawSourceMismatchRows.push({
              instanceId: record.instanceId,
              reason: `mapped-raw-${field}`,
            });
          }
        }
        const expectedX = round(
          sourceRaw.clientWorldX / 20 - modernBounds.minX,
          6,
        );
        const expectedY = round(
          sourceRaw.clientWorldY / 20 - modernBounds.minY,
          6,
        );
        const expectedElevation = round(sourceRaw.elevation / 20, 6);
        const expectedYaw = round(sourceRaw.transformA, 6);
        if (
          x !== expectedX
          || y !== expectedY
          || elevationWorld !== expectedElevation
          || yawRadians !== expectedYaw
        ) {
          mappedCoordinateMismatchRows.push({
            instanceId: record.instanceId,
            expected: {
              x: expectedX,
              y: expectedY,
              elevationWorld: expectedElevation,
              yawRadians: expectedYaw,
            },
            actual: { x, y, elevationWorld, yawRadians },
          });
        }
      }

      const sample = terrainSamplers.get(zoneId).sample(x, y);
      let terrainZ = null;
      let sourceTerrainDelta = null;
      if (sample && Number.isFinite(sample.z)) {
        terrainZ = round(sample.z, 6);
        sourceTerrainDelta = round(
          Math.abs(elevationWorld - sample.z),
          4,
        );
        rawTerrainZByInstanceId.set(record.instanceId, sample.z);
        sourceTerrainDeltaById.set(
          record.instanceId,
          Math.abs(elevationWorld - sample.z),
        );
        mappedRowsWithTerrain += 1;
      } else {
        mappedTerrainUnavailableRows.push({
          instanceId: record.instanceId,
          zoneId,
          layer,
          x,
          y,
        });
      }

      const assetClass = classifySceneAsset(record, layer);
      const isMismatchCandidate = w027CandidateById.has(record.instanceId);
      const placementPolicy = layer === 'scatter' || layer === 'vegetation'
        ? 'terrain-anchored-origin'
        : 'source-elevation-authoritative';
      const row = {
        instanceId: record.instanceId,
        zoneId,
        layer,
        kind: record.kind ?? null,
        assetId: record.assetId ?? null,
        assetClass,
        sourceZoneId: record.sourceZoneId,
        sourceFile: record.sourceFile ?? null,
        recordIndex: record.recordIndex,
        sourceType,
        sourceId,
        mappedType: record.type,
        mappedId: record.id,
        flags: record.flags ?? 0,
        sourceRaw: Object.fromEntries(
          RAW_FIELDS.map((field) => [field, sourceRaw[field] ?? null]),
        ),
        mappedRaw: Object.fromEntries(
          RAW_FIELDS.map((field) => [field, record.raw?.[field] ?? null]),
        ),
        type7Conversion: sourceType === 7
          ? {
            mapped: record.conversion?.mapped === true,
            fallback: record.conversion?.fallback === true,
            fallbackReason: record.conversion?.fallbackReason ?? null,
            originalType: record.conversion?.originalType ?? 7,
            originalId: record.conversion?.originalId ?? sourceId,
            originalTransformB: record.conversion?.originalTransformB ?? null,
            truncatedTransformB:
              record.conversion?.truncatedTransformB ?? null,
            mappingRowId: record.conversion?.mappingRowId ?? null,
            matchIndex: record.conversion?.matchIndex ?? null,
            resolvedModelId: record.conversion?.resolvedModelId ?? null,
            resolvedScale: record.conversion?.resolvedScale ?? null,
          }
          : null,
        x,
        y,
        qaRoundedX: round(x, 4),
        qaRoundedY: round(y, 4),
        elevationWorld,
        yawRadians,
        scale,
        terrainZ,
        sourceTerrainDelta,
        placementPolicy,
        isMismatchCandidate,
      };
      mappingRows.push(row);
      mappingRowById.set(row.instanceId, row);
    }
  }
}

assertEqual('mapping.rows.count', mappingRows.length, 12_873);
assertEqual('mapping.rows.uniqueInstanceIds', mappingRowById.size, 12_873);
assertEqual(
  'mapping.rawSource.rowsChecked',
  mappedSourceMatching.rowsChecked,
  12_873,
);
assertEqual(
  'mapping.rawSource.fieldComparisons',
  mappedSourceMatching.rawFieldComparisons,
  12_873 * RAW_FIELDS.length,
);
assertEqual('mapping.rawSource.mismatchCount', rawSourceMismatchRows.length, 0);
assertJsonEqual('mapping.rawSource.mismatches', rawSourceMismatchRows, []);
assertEqual(
  'mapping.rawSource.typeIdFlagsMismatchCount',
  rawTypeIdFlagsMismatchRows.length,
  0,
);
assertEqual(
  'mapping.coordinate.mismatchCount',
  mappedCoordinateMismatchRows.length,
  0,
);
assertEqual('mapping.terrain.available', mappedRowsWithTerrain, 12_873);
assertEqual(
  'mapping.terrain.unavailableCount',
  mappedTerrainUnavailableRows.length,
  0,
);

const expectedZoneLayerCounts = Object.freeze({
  199: { environment: 307, vegetation: 1_607, scatter: 2_561, total: 4_475 },
  299: { environment: 384, vegetation: 1_176, scatter: 2_198, total: 3_758 },
  399: { environment: 156, vegetation: 917, scatter: 539, total: 1_612 },
  410: { environment: 8, vegetation: 9, scatter: 13, total: 30 },
  499: { environment: 163, vegetation: 1_812, scatter: 499, total: 2_474 },
  599: { environment: 80, vegetation: 128, scatter: 316, total: 524 },
});
const zoneLayerCounts = Object.fromEntries(MAPPED_ZONE_IDS.map((zoneId) => {
  const rows = mappingRows.filter((row) => row.zoneId === zoneId);
  return [
    zoneId,
    {
      environment: rows.filter((row) => row.layer === 'environment').length,
      vegetation: rows.filter((row) => row.layer === 'vegetation').length,
      scatter: rows.filter((row) => row.layer === 'scatter').length,
      total: rows.length,
    },
  ];
}));
assertJsonEqual(
  'mapping.zoneLayerCounts',
  zoneLayerCounts,
  expectedZoneLayerCounts,
);
assertJsonEqual(
  'mapping.layerCounts',
  countBy(mappingRows, (row) => row.layer),
  { environment: 1_098, scatter: 6_126, vegetation: 5_649 },
);
assertJsonEqual(
  'mapping.sourceTypeCounts',
  countBy(mappingRows, (row) => row.sourceType),
  {
    0: 1_968,
    1: 193,
    2: 796,
    3: 5_051,
    4: 1_075,
    7: 3_488,
    100: 302,
  },
);
assertJsonEqual(
  'mapping.flagsCounts',
  countBy(mappingRows, (row) => row.flags),
  {
    0: 12_740,
    1: 47,
    2: 14,
    3: 26,
    32768: 3,
    32769: 32,
    32770: 4,
    32771: 7,
  },
);

const expectedMappedTerrainDeltaRows = [];
const fullTerrainDeltaById = new Map();
const fullTerrainDeltaGroups = {
  total: { deltas: [], max: -Infinity, maxInstanceId: null },
  vegetation: { deltas: [], max: -Infinity, maxInstanceId: null },
  scatter: { deltas: [], max: -Infinity, maxInstanceId: null },
};
for (const row of mappingRows) {
  if (row.layer !== 'vegetation' && row.layer !== 'scatter') continue;
  const delta = sourceTerrainDeltaById.get(row.instanceId);
  if (!Number.isFinite(delta)) continue;
  fullTerrainDeltaById.set(row.instanceId, delta);
  for (const bucket of [fullTerrainDeltaGroups.total, fullTerrainDeltaGroups[row.layer]]) {
    bucket.deltas.push(delta);
    if (delta > bucket.max) {
      bucket.max = delta;
      bucket.maxInstanceId = row.instanceId;
    }
  }
  expectedMappedTerrainDeltaRows.push(row.instanceId);
}
const mappedTerrainDeltaSummary = {
  count: fullTerrainDeltaGroups.total.deltas.length,
  thresholdCounts: thresholdCounts(fullTerrainDeltaGroups.total.deltas),
  meanAbsoluteDelta: round(
    sum(fullTerrainDeltaGroups.total.deltas)
      / fullTerrainDeltaGroups.total.deltas.length,
    6,
  ),
  maxAbsoluteDelta: round(fullTerrainDeltaGroups.total.max, 4),
  maxInstanceId: fullTerrainDeltaGroups.total.maxInstanceId,
};
const mappedTerrainDeltaByLayer = Object.fromEntries(
  ['vegetation', 'scatter'].map((layer) => {
    const bucket = fullTerrainDeltaGroups[layer];
    return [
      layer,
      {
        count: bucket.deltas.length,
        thresholdCounts: thresholdCounts(bucket.deltas),
        meanAbsoluteDelta: round(sum(bucket.deltas) / bucket.deltas.length, 6),
        maxAbsoluteDelta: round(bucket.max, 4),
        maxInstanceId: bucket.maxInstanceId,
      },
    ];
  }),
);
assertEqual('mapping.terrainDelta.count', mappedTerrainDeltaSummary.count, 11_775);
assertJsonEqual(
  'mapping.terrainDelta.thresholds',
  mappedTerrainDeltaSummary.thresholdCounts,
  {
    withinTolerance0_0005: 547,
    above0_01: 10_879,
    above1: 9_216,
    above3: 6_734,
    above10: 3_233,
  },
);
assertEqual(
  'mapping.terrainDelta.mean',
  mappedTerrainDeltaSummary.meanAbsoluteDelta,
  11.11773,
);
assertEqual(
  'mapping.terrainDelta.max',
  mappedTerrainDeltaSummary.maxAbsoluteDelta,
  313.9696,
);
assertEqual(
  'mapping.terrainDelta.maxInstanceId',
  mappedTerrainDeltaSummary.maxInstanceId,
  '199:s:z102:383',
);

const candidateRecomputeRows = [];
const candidateRecomputeById = new Map();
const candidateGeometryComparisons = [];
const candidateNumericMismatches = [];
const candidateToleranceMismatches = [];
const candidateExactFieldMismatches = [];
let maxCandidateGeometryDifference = 0;
const candidateNumericComparisonCount = {
  exact: 0,
  tolerance: 0,
};

const qaRounded = (value) => (value === null || value === undefined
  ? null
  : round(Number(value), 4));
const compareNumberField = (
  instanceId,
  field,
  actual,
  expected,
) => {
  const bothNull = actual === null && expected === null;
  if (bothNull) {
    candidateGeometryComparisons.push({
      instanceId,
      field,
      actual,
      expected,
      difference: 0,
    });
    return;
  }
  if (actual === null || expected === null) {
    candidateToleranceMismatches.push({
      instanceId,
      field,
      actual,
      expected,
      reason: 'null-parity',
    });
    return;
  }
  const difference = Math.abs(Number(actual) - Number(expected));
  const normalizedDifference = Number.isFinite(difference) ? difference : Infinity;
  if (normalizedDifference > maxCandidateGeometryDifference) {
    maxCandidateGeometryDifference = normalizedDifference;
  }
  candidateGeometryComparisons.push({
    instanceId,
    field,
    actual,
    expected,
    difference: Number.isFinite(difference) ? round(difference, 8) : null,
  });
  candidateNumericComparisonCount.exact += 1;
  candidateNumericComparisonCount.tolerance += 1;
  if (normalizedDifference > 1e-12) {
    candidateNumericMismatches.push({
      instanceId,
      field,
      actual,
      expected,
      difference: Number.isFinite(difference) ? difference : null,
    });
  }
  if (normalizedDifference > W027_ROUNDING_TOLERANCE) {
    candidateToleranceMismatches.push({
      instanceId,
      field,
      actual,
      expected,
      difference: Number.isFinite(difference) ? difference : null,
      tolerance: W027_ROUNDING_TOLERANCE,
    });
  }
};

function recomputeCandidateRow(mappingRow, w027Candidate) {
  const mesh = candidateMeshCache.get(mappingRow.assetId);
  if (!mesh) {
    throw new Error(
      `candidate.${mappingRow.instanceId}.mesh missing: ${mappingRow.assetId}`,
    );
  }
  const anchorToTerrain = mappingRow.layer === 'scatter'
    || mappingRow.layer === 'vegetation';
  const sampler = terrainSamplers.get(mappingRow.zoneId);
  const originSample = sampler.sample(mappingRow.x, mappingRow.y);
  if (!originSample || !Number.isFinite(originSample.z)) {
    throw new Error(
      `candidate.${mappingRow.instanceId}.originTerrain invalid: ${mappingRow.x},${mappingRow.y}`,
    );
  }
  const originTerrainZRaw = originSample.z;
  const originTerrainZ = qaRounded(originTerrainZRaw);
  const elevationWorld = qaRounded(mappingRow.elevationWorld);
  const elevation = anchorToTerrain
    ? originTerrainZRaw
    : mappingRow.elevationWorld;
  const { placement, matrix } = buildEnvironmentModelMatrix(
    mappingRow,
    {
      elevation,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain,
    },
  );
  const positions = mesh.positions;
  const vertexCount = Math.floor(positions.length / 3);
  const m0 = matrix[0];
  const m1 = matrix[1];
  const m2 = matrix[2];
  const m4 = matrix[4];
  const m5 = matrix[5];
  const m6 = matrix[6];
  const m8 = matrix[8];
  const m9 = matrix[9];
  const m10 = matrix[10];
  const m12 = matrix[12];
  const m13 = matrix[13];
  const m14 = matrix[14];
  let finiteVertexCount = 0;
  let terrainSampleCount = 0;
  let worldMinY = Infinity;
  let worldMaxY = -Infinity;
  let allGapMin = Infinity;
  let allGapMax = -Infinity;
  let supportGapMin = Infinity;
  let supportGapMax = -Infinity;
  let supportVertexCount = 0;
  const supportBandProbe = new Float64Array(vertexCount * 3);
  const terrainProbe = new Float64Array(vertexCount);
  terrainProbe.fill(Number.NaN);
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    const sourceOffset = vertex * 3;
    const localX = positions[sourceOffset];
    const localY = positions[sourceOffset + 1];
    const localZ = positions[sourceOffset + 2];
    const worldX = m0 * localX + m4 * localY + m8 * localZ + m12;
    const worldY = m1 * localX + m5 * localY + m9 * localZ + m13;
    const worldZ = m2 * localX + m6 * localY + m10 * localZ + m14;
    if (!Number.isFinite(worldX) || !Number.isFinite(worldY) || !Number.isFinite(worldZ)) {
      continue;
    }
    supportBandProbe[sourceOffset] = worldX;
    supportBandProbe[sourceOffset + 1] = worldY;
    supportBandProbe[sourceOffset + 2] = worldZ;
    finiteVertexCount += 1;
    worldMinY = Math.min(worldMinY, worldY);
    worldMaxY = Math.max(worldMaxY, worldY);
    const sample = sampler.sample(worldX, worldZ);
    if (!sample || !Number.isFinite(sample.z)) continue;
    terrainProbe[vertex] = sample.z;
    terrainSampleCount += 1;
    const gap = worldY - sample.z;
    allGapMin = Math.min(allGapMin, gap);
    allGapMax = Math.max(allGapMax, gap);
  }
  const bandMaxY = worldMinY + (worldMaxY - worldMinY) * 0.05;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    const terrainZ = terrainProbe[vertex];
    if (!Number.isFinite(terrainZ)) continue;
    const worldY = supportBandProbe[vertex * 3 + 1];
    if (worldY > bandMaxY + 1e-6) continue;
    const gap = worldY - terrainZ;
    supportGapMin = Math.min(supportGapMin, gap);
    supportGapMax = Math.max(supportGapMax, gap);
    supportVertexCount += 1;
  }
  const supportGapMinRounded = qaRounded(supportGapMin);
  const supportGapMaxRounded = qaRounded(supportGapMax);
  const supportBandMinYRounded = qaRounded(worldMinY);
  const supportBandMaxYRounded = qaRounded(bandMaxY);
  const supportGapRange = qaRounded(
    supportGapMaxRounded - supportGapMinRounded,
  );
  const supportFloating = supportGapMinRounded > 3;
  const terrainPenetration = supportGapMinRounded < -3;
  const unevenSupport = supportGapRange > 6 && supportGapMaxRounded > 3;
  const bridgeRelated = mappingRow.assetClass === 'bridge';
  const bridgeCandidate = bridgeRelated
    && (supportFloating || terrainPenetration || unevenSupport);
  const placementBaseY = qaRounded(matrix[13]);
  const anchorError = anchorToTerrain
    ? qaRounded(Math.abs(supportBandMinYRounded - originTerrainZ))
    : null;
  const sourceBaseError = anchorToTerrain
    ? null
    : qaRounded(Math.abs(placementBaseY - elevationWorld));
  const attributionCode = anchorToTerrain
    ? anchorError <= 0.0005
      ? 'terrain-anchored-origin-exact-footprint-support'
      : 'terrain-anchored-origin-offset'
    : 'source-elevation-authoritative-support';
  const disposition = anchorToTerrain
    ? anchorError <= 0.0005
      ? 'origin matches terrain within rounding tolerance; mismatch is a C-level footprint/slope support heuristic candidate'
      : 'origin-to-support-band offset exceeds quantization tolerance; keep open'
    : 'source pivot/elevation policy preserved; requires original render or collision proof before any relocation';
  return {
    ...w027Candidate,
    instanceId: mappingRow.instanceId,
    zoneId: mappingRow.zoneId,
    assetId: mappingRow.assetId,
    assetClass: mappingRow.assetClass,
    layer: mappingRow.layer,
    kind: mappingRow.kind,
    sourceZoneId: mappingRow.sourceZoneId,
    sourceFile: mappingRow.sourceFile,
    sourceType: mappingRow.sourceType,
    sourceId: mappingRow.sourceId,
    flags: mappingRow.flags,
    x: mappingRow.qaRoundedX,
    y: mappingRow.qaRoundedY,
    yawRadians: qaRounded(mappingRow.yawRadians),
    scale: qaRounded(mappingRow.scale),
    placementPolicy: mappingRow.placementPolicy,
    bridgeRelated,
    triggers: {
      supportFloating,
      terrainPenetration,
      unevenSupport,
      bridgeCandidate,
    },
    anchorError,
    sourceBaseError,
    geometry: {
      originTerrainZ,
      placementBaseY,
      elevationWorld,
      supportBandMinY: supportBandMinYRounded,
      supportBandMaxY: supportBandMaxYRounded,
      supportGapMin: supportGapMinRounded,
      supportGapMax: supportGapMaxRounded,
      supportGapRange,
      meshTerrainGapMin: qaRounded(allGapMin),
      meshTerrainGapMax: qaRounded(allGapMax),
      worldBoundsYMin: qaRounded(worldMinY),
      worldBoundsYMax: qaRounded(worldMaxY),
    },
    attributionCode,
    disposition,
    evidenceGrade: 'C',
    recomputeAudit: {
      effectiveScale: round(placement.scale, 6),
      groundOffset: round(placement.groundOffset, 6),
      anchorToTerrain,
      meshAssetId: mesh.assetId,
      primitiveCount: mesh.primitiveCount,
      vertexCount,
      finiteVertexCount,
      terrainSampleCount,
      supportVertexCount,
    },
  };
}

for (const w027Candidate of w027Report.environment.mismatchAttribution.candidates) {
  const mappingRow = mappingRowById.get(w027Candidate.instanceId);
  if (!mappingRow) {
    throw new Error(
      `candidate.${w027Candidate.instanceId}.mappingExists missing`,
    );
  }
  const recomputed = recomputeCandidateRow(mappingRow, w027Candidate);
  const candidate = w027Candidate;
  const exactPairs = [
    ['instanceId', recomputed.instanceId, candidate.instanceId],
    ['zoneId', recomputed.zoneId, candidate.zoneId],
    ['assetId', recomputed.assetId, candidate.assetId],
    ['assetClass', recomputed.assetClass, candidate.assetClass],
    ['layer', recomputed.layer, candidate.layer],
    ['kind', recomputed.kind, candidate.kind],
    ['sourceZoneId', recomputed.sourceZoneId, candidate.sourceZoneId],
    ['sourceFile', recomputed.sourceFile, candidate.sourceFile],
    ['placementPolicy', recomputed.placementPolicy, candidate.placementPolicy],
    ['bridgeRelated', recomputed.bridgeRelated, candidate.bridgeRelated],
    ['attributionCode', recomputed.attributionCode, candidate.attributionCode],
    ['disposition', recomputed.disposition, candidate.disposition],
    ['evidenceGrade', recomputed.evidenceGrade, candidate.evidenceGrade],
  ];
  for (const [field, actual, expected] of exactPairs) {
    if (!Object.is(actual, expected)) {
      candidateExactFieldMismatches.push({
        instanceId: mappingRow.instanceId,
        field,
        actual,
        expected,
      });
    }
  }
  if (canonicalJson(recomputed.triggers) !== canonicalJson(candidate.triggers)) {
    candidateExactFieldMismatches.push({
      instanceId: mappingRow.instanceId,
      field: 'triggers',
      actual: recomputed.triggers,
      expected: candidate.triggers,
    });
  }
  for (const field of ['x', 'y', 'yawRadians', 'scale', 'anchorError', 'sourceBaseError']) {
    compareNumberField(
      mappingRow.instanceId,
      field,
      recomputed[field],
      candidate[field],
    );
  }
  for (const field of Object.keys(candidate.geometry)) {
    compareNumberField(
      mappingRow.instanceId,
      `geometry.${field}`,
      recomputed.geometry[field],
      candidate.geometry[field],
    );
  }
  candidateRecomputeById.set(mappingRow.instanceId, recomputed);
  candidateRecomputeRows.push(recomputed);
}

assertEqual('candidate.recompute.count', candidateRecomputeRows.length, 4_558);
assertEqual(
  'candidate.recompute.uniqueIds',
  candidateRecomputeById.size,
  4_558,
);
assertEqual(
  'candidate.recompute.exactFieldMismatchCount',
  candidateExactFieldMismatches.length,
  0,
);
assertEqual(
  'candidate.recompute.numericMismatchCount',
  candidateNumericMismatches.length,
  0,
  JSON.stringify(candidateNumericMismatches.slice(0, 5), null, 2),
);
assertEqual(
  'candidate.recompute.toleranceMismatchCount',
  candidateToleranceMismatches.length,
  0,
);
check(
  'candidate.recompute.maxGeometryDifferenceWithinTolerance',
  maxCandidateGeometryDifference <= W027_ROUNDING_TOLERANCE,
  `${maxCandidateGeometryDifference} <= ${W027_ROUNDING_TOLERANCE}`,
);
assertEqual(
  'candidate.recompute.allTriggersStillMismatch',
  candidateRecomputeRows.every((row) => (
    row.triggers.supportFloating
    || row.triggers.terrainPenetration
    || row.triggers.unevenSupport
  )),
  true,
);
assertEqual(
  'candidate.recompute.allBridgeTriggersMatchClassification',
  candidateRecomputeRows.every((row) => (
    row.triggers.bridgeCandidate === row.bridgeRelated
  )),
  true,
);

const candidatePolicyCounts = countBy(
  candidateRecomputeRows,
  (row) => row.placementPolicy,
);
const candidateLayerCounts = countBy(
  candidateRecomputeRows,
  (row) => row.layer,
);
const candidateZoneCounts = countBy(
  candidateRecomputeRows,
  (row) => row.zoneId,
);
const candidateAssetClassCounts = countBy(
  candidateRecomputeRows,
  (row) => row.assetClass,
);
const candidateSourceTypeCounts = countBy(
  candidateRecomputeRows,
  (row) => row.sourceType,
);
const candidateFlagsCounts = countBy(
  candidateRecomputeRows,
  (row) => row.flags,
);
const candidateTriggerCounts = {
  supportFloating: candidateRecomputeRows.filter(
    (row) => row.triggers.supportFloating,
  ).length,
  terrainPenetration: candidateRecomputeRows.filter(
    (row) => row.triggers.terrainPenetration,
  ).length,
  unevenSupport: candidateRecomputeRows.filter(
    (row) => row.triggers.unevenSupport,
  ).length,
  bridgeCandidate: candidateRecomputeRows.filter(
    (row) => row.triggers.bridgeCandidate,
  ).length,
};
const candidateTriggerCombinations = countBy(
  candidateRecomputeRows,
  (row) => [
    row.triggers.supportFloating ? 'T' : 'F',
    row.triggers.terrainPenetration ? 'T' : 'F',
    row.triggers.unevenSupport ? 'T' : 'F',
    row.triggers.bridgeCandidate ? 'T' : 'F',
  ].join(','),
);
assertJsonEqual('candidate.policyCounts', candidatePolicyCounts, {
  'source-elevation-authoritative': 883,
  'terrain-anchored-origin': 3_675,
});
assertJsonEqual('candidate.layerCounts', candidateLayerCounts, {
  environment: 883,
  scatter: 396,
  vegetation: 3_279,
});
assertJsonEqual('candidate.zoneCounts', candidateZoneCounts, {
  199: 1_017,
  299: 920,
  399: 759,
  410: 8,
  499: 1_632,
  599: 222,
});
assertJsonEqual('candidate.assetClassCounts', candidateAssetClassCounts, {
  bridge: 52,
  building: 552,
  'environment-group': 279,
  'scatter-object': 278,
  'scatter-special': 118,
  tree: 3_279,
});
assertJsonEqual('candidate.sourceTypeCounts', candidateSourceTypeCounts, {
  0: 1_444,
  2: 604,
  3: 278,
  4: 118,
  7: 1_835,
  100: 279,
});
assertJsonEqual('candidate.flagsCounts', candidateFlagsCounts, {
  0: 4_523,
  1: 10,
  2: 5,
  3: 3,
  32769: 11,
  32770: 2,
  32771: 4,
});
assertJsonEqual('candidate.triggerCounts', candidateTriggerCounts, {
  bridgeCandidate: 52,
  supportFloating: 80,
  terrainPenetration: 3_986,
  unevenSupport: 3_235,
});
assertJsonEqual('candidate.triggerCombinations', candidateTriggerCombinations, {
  'F,F,T,F': 492,
  'F,T,F,F': 1_207,
  'F,T,F,T': 51,
  'F,T,T,F': 2_727,
  'F,T,T,T': 1,
  'T,F,F,F': 65,
  'T,F,T,F': 15,
});

const candidateAnchoredRows = candidateRecomputeRows.filter(
  (row) => row.placementPolicy === 'terrain-anchored-origin',
);
const candidateSourceRows = candidateRecomputeRows.filter(
  (row) => row.placementPolicy === 'source-elevation-authoritative',
);
assertEqual('candidate.anchored.count', candidateAnchoredRows.length, 3_675);
assertEqual('candidate.source.count', candidateSourceRows.length, 883);
assertEqual(
  'candidate.anchored.maxAnchorError',
  round(Math.max(...candidateAnchoredRows.map((row) => row.anchorError)), 4),
  0.0001,
);
assertEqual(
  'candidate.source.maxBaseError',
  round(Math.max(...candidateSourceRows.map((row) => row.sourceBaseError)), 4),
  0.0001,
);
assertEqual(
  'candidate.anchored.withinToleranceCount',
  candidateAnchoredRows.filter((row) => row.anchorError <= 0.0005).length,
  3_675,
);

const candidateTerrainDeltaGroups = {
  anchored: [],
  source: [],
};
let candidateAnchoredMax = { delta: -Infinity, instanceId: null };
let candidateSourceMax = { delta: -Infinity, instanceId: null };
for (const row of candidateRecomputeRows) {
  const delta = Math.abs(
    Number(row.geometry.elevationWorld)
      - Number(row.geometry.originTerrainZ),
  );
  if (row.placementPolicy === 'terrain-anchored-origin') {
    candidateTerrainDeltaGroups.anchored.push(delta);
    if (delta > candidateAnchoredMax.delta) {
      candidateAnchoredMax = { delta, instanceId: row.instanceId };
    }
  } else {
    candidateTerrainDeltaGroups.source.push(delta);
    if (delta > candidateSourceMax.delta) {
      candidateSourceMax = { delta, instanceId: row.instanceId };
    }
  }
}
const candidateAnchoredTerrainDeltaSummary = {
  count: candidateTerrainDeltaGroups.anchored.length,
  thresholdCounts: thresholdCounts(candidateTerrainDeltaGroups.anchored),
  meanAbsoluteDelta: round(
    sum(candidateTerrainDeltaGroups.anchored)
      / candidateTerrainDeltaGroups.anchored.length,
    6,
  ),
  maxAbsoluteDelta: round(candidateAnchoredMax.delta, 4),
  maxInstanceId: candidateAnchoredMax.instanceId,
};
const candidateSourceTerrainDeltaSummary = {
  count: candidateTerrainDeltaGroups.source.length,
  thresholdCounts: thresholdCounts(candidateTerrainDeltaGroups.source),
  meanAbsoluteDelta: round(
    sum(candidateTerrainDeltaGroups.source)
      / candidateTerrainDeltaGroups.source.length,
    6,
  ),
  maxAbsoluteDelta: round(candidateSourceMax.delta, 4),
  maxInstanceId: candidateSourceMax.instanceId,
};
assertJsonEqual(
  'candidate.terrainDelta.anchoredThresholds',
  candidateAnchoredTerrainDeltaSummary.thresholdCounts,
  {
    withinTolerance0_0005: 56,
    above0_01: 3_377,
    above1: 3_170,
    above3: 2_629,
    above10: 1_240,
  },
);
assertEqual(
  'candidate.terrainDelta.anchoredMax',
  candidateAnchoredTerrainDeltaSummary.maxAbsoluteDelta,
  247.767,
);
assertEqual(
  'candidate.terrainDelta.anchoredMaxInstanceId',
  candidateAnchoredTerrainDeltaSummary.maxInstanceId,
  '499:s:z409:155',
);
assertJsonEqual(
  'candidate.terrainDelta.sourceThresholds',
  candidateSourceTerrainDeltaSummary.thresholdCounts,
  {
    withinTolerance0_0005: 9,
    above0_01: 873,
    above1: 821,
    above3: 727,
    above10: 433,
  },
);
assertEqual(
  'candidate.terrainDelta.sourceMax',
  candidateSourceTerrainDeltaSummary.maxAbsoluteDelta,
  638.4876,
);
assertEqual(
  'candidate.terrainDelta.sourceMaxInstanceId',
  candidateSourceTerrainDeltaSummary.maxInstanceId,
  '399:z302:253',
);

let candidatePrimitiveTotal = 0;
let candidateVertexTotal = 0;
for (const row of candidateRecomputeRows) {
  candidatePrimitiveTotal += row.recomputeAudit.primitiveCount;
  candidateVertexTotal += row.recomputeAudit.vertexCount;
}
assertEqual('candidate.instances.primitiveTotal', candidatePrimitiveTotal, 135_371);
assertEqual('candidate.instances.vertexTotal', candidateVertexTotal, 5_445_002);
const candidateAssetRows = candidateAssetIds.map((assetId) => {
  const mesh = candidateMeshCache.get(assetId);
  const rows = candidateRecomputeRows.filter((row) => row.assetId === assetId);
  return {
    assetId,
    instanceCount: rows.length,
    layerCounts: countBy(rows, (row) => row.layer),
    assetClass: rows[0]?.assetClass ?? null,
    meshPath: mesh.meshPath,
    meshBytes: mesh.bytes,
    meshSha256: mesh.sha256,
    recommendedScale: mesh.recommendedScale,
    primitiveCount: mesh.primitiveCount,
    vertexCount: mesh.vertexCount,
    materialBindingCount: mesh.materialBindingCount,
    instancePrimitiveCount: rows.length * mesh.primitiveCount,
    instanceVertexCount: rows.length * mesh.vertexCount,
  };
});
assertEqual('candidate.assets.rows', candidateAssetRows.length, 277);
assertEqual(
  'candidate.assets.instantiatedCount',
  candidateAssetRows.filter((row) => row.instanceCount > 0).length,
  277,
);

const sceneCollision = JSON.parse(
  coreBuffers.sceneCollision.toString('utf8'),
);
assertJsonEqual(
  'collision.zoneIds',
  Object.keys(sceneCollision.zones ?? {}).sort(),
  [...MAPPED_ZONE_IDS].sort(),
);
assertEqual(
  'collision.templateCount',
  Object.keys(sceneCollision.templates ?? {}).length,
  510,
);
const collisionInstanceById = new Map();
const collisionInstances = [];
const collisionInstanceMismatchRows = [];
const collisionInstanceMissingRows = [];
for (const zoneId of MAPPED_ZONE_IDS) {
  const zone = sceneCollision.zones?.[zoneId];
  check(`collision.zone.${zoneId}.exists`, Boolean(zone), zoneId);
  assertEqual(
    `collision.zone.${zoneId}.instanceCount`,
    zone.instances?.length ?? 0,
    zone.summary?.instanceCount,
  );
  for (const instance of zone.instances ?? []) {
    collisionInstances.push(instance);
    if (collisionInstanceById.has(instance.instanceId)) {
      collisionInstanceMismatchRows.push({
        instanceId: instance.instanceId,
        reason: 'duplicate-instance-id',
      });
    }
    collisionInstanceById.set(instance.instanceId, instance);
    const mappingRow = mappingRowById.get(instance.instanceId);
    if (!mappingRow) {
      collisionInstanceMissingRows.push(instance.instanceId);
      continue;
    }
    for (const field of [
      'assetId',
      'layer',
      'kind',
      'sourceZoneId',
      'sourceFile',
      'recordIndex',
    ]) {
      if (!Object.is(instance[field], mappingRow[field])) {
        collisionInstanceMismatchRows.push({
          instanceId: instance.instanceId,
          field,
          actual: instance[field],
          expected: mappingRow[field],
        });
      }
    }
    if (instance.flags !== mappingRow.flags) {
      collisionInstanceMismatchRows.push({
        instanceId: instance.instanceId,
        field: 'flags',
        actual: instance.flags,
        expected: mappingRow.flags,
      });
    }
    for (const field of ['x', 'y', 'elevationWorld', 'yawRadians', 'scale']) {
      if (
        Math.abs(Number(instance[field]) - Number(mappingRow[field]))
        > 1e-12
      ) {
        collisionInstanceMismatchRows.push({
          instanceId: instance.instanceId,
          field,
          actual: instance[field],
          expected: mappingRow[field],
        });
      }
    }
    if (!sceneCollision.templates?.[instance.assetId]) {
      collisionInstanceMismatchRows.push({
        instanceId: instance.instanceId,
        field: 'template',
        actual: null,
        expected: instance.assetId,
      });
    }
  }
}
assertEqual('collision.instances.count', collisionInstances.length, 12_339);
assertEqual('collision.instances.uniqueIds', collisionInstanceById.size, 12_339);
assertEqual(
  'collision.instances.missingMappingCount',
  collisionInstanceMissingRows.length,
  0,
);
assertEqual(
  'collision.instances.mismatchCount',
  collisionInstanceMismatchRows.length,
  0,
);
assertEqual(
  'collision.instances.skippedFromMappedCount',
  mappingRows.length - collisionInstances.length,
  534,
);

const collisionBridgeTemplateIds = Object.keys(sceneCollision.templates)
  .filter((assetId) => (
    classifySceneAsset({ assetId }, 'environment') === 'bridge'
  ))
  .sort();
assertJsonEqual(
  'bridge.collisionTemplateAssetIds',
  collisionBridgeTemplateIds,
  bridgeAssetIds,
);

const bridgeCollisionIds = collisionInstances
  .filter((instance) => bridgeAssetIds.includes(instance.assetId))
  .map((instance) => instance.instanceId)
  .sort();
const w027BridgeIdsSorted = [...w027BridgeCandidateById.keys()].sort();
assertJsonEqual(
  'bridge.collisionInstanceExactSet',
  bridgeCollisionIds,
  w027BridgeIdsSorted,
);
assertEqual('bridge.collisionInstanceCount', bridgeCollisionIds.length, 52);

const BRIDGE_ANCESTOR_CATEGORIES = Object.freeze([
  'scene-root-collision',
  'collison-typo',
  'collsion-typo',
  'group01',
  'dummy-star',
  'ob-star',
  'other',
]);
function bridgeAncestorCategory(ancestorNames) {
  const names = ancestorNames ?? [];
  if (names[0] === 'Scene Root' && names[1] === 'collision') {
    return 'scene-root-collision';
  }
  if (names[0] === 'Scene Root' && names[1] === 'collison') {
    return 'collison-typo';
  }
  if (names[0] === 'Scene Root' && names[1] === 'collsion') {
    return 'collsion-typo';
  }
  if (names.includes('Group01')) return 'group01';
  if (names.some((name) => String(name).startsWith('dummy_'))) {
    return 'dummy-star';
  }
  if (names.some((name) => String(name).startsWith('ob_'))) {
    return 'ob-star';
  }
  return 'other';
}

const BRIDGE_NIF_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiTriStrips',
  'NiTriStripsData',
  'NiUVController',
  'NiUVData',
  'NiGravity',
  'NiDirectionalLight',
  'NiShadeProperty',
  'NiPalette',
  'NiGeomMorpherController',
  'NiMorphData',
]);
const BRIDGE_NIF_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  'NiUVController',
  'NiUVData',
  'NiDirectionalLight',
  'NiShadeProperty',
  'NiPalette',
  'NiGeomMorpherController',
  'NiMorphData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);
const BRIDGE_TEMPLATE_RECONCILIATION_FIELDS = Object.freeze([
  'shapes',
  'skippedShapes',
  'classifiedShapeCount',
  'usableShapeCount',
  'skippedShapeCount',
  'skippedReasons',
  'bounds',
  'summary',
  'kind',
  'recommendedScale',
  'normalizationTranslation',
  'sourceType',
  'groupTableKey',
  'failures',
]);

function independentCollisionTranslation(value) {
  if (!Array.isArray(value) || value.length < 3) return [0, 0, 0];
  return value.slice(0, 3).map((entry, index) => {
    const number = Number(entry);
    return Number.isFinite(number) ? number : [0, 0, 0][index];
  });
}

function independentCollisionDetails(shape) {
  const flags = Number(shape?.flags ?? 0) & 0xffff;
  const appCulled = (flags & 0x0001) !== 0;
  const propagate = (flags >> 1) & 0x0007;
  const hasMarker = (entry) => (entry?.extraDataStrings ?? []).some(
    (value) => typeof value === 'string' && value.includes('nocollision'),
  );
  const directMarker = hasMarker(shape);
  const ancestors = Array.isArray(shape?.ancestorNodes)
    ? shape.ancestorNodes
    : [];
  const ancestorMarker = ancestors.some(hasMarker);
  const ancestorPropagateSkip = ancestors.some((node) => (
    ((Number(node?.flags ?? 0) >> 1) & 0x0007) === 4
  ));
  const effectivePropagate = (
    directMarker || ancestorMarker || ancestorPropagateSkip
      ? 4
      : propagate
  );
  const skipReason = (
    directMarker || ancestorMarker || ancestorPropagateSkip || propagate === 4
      ? (directMarker || ancestorMarker)
        ? 'nif-propagate-4-nocollision'
        : 'nif-propagate-4'
      : null
  );
  return {
    flags,
    m_bAppCulled: appCulled,
    m_ePropagate: propagate,
    effectivePropagate,
    nocollisionMarker: directMarker || ancestorMarker,
    skipReason,
  };
}

function independentCross2(origin, left, right) {
  return (
    (left[0] - origin[0]) * (right[1] - origin[1])
    - (left[1] - origin[1]) * (right[0] - origin[0])
  );
}

function independentConvexHullXZ(points, epsilon = 1e-7) {
  if (!Array.isArray(points) || points.length === 0) return [];
  const unique = [];
  const keys = new Set();
  for (const point of points) {
    if (!Array.isArray(point) || point.length < 2) continue;
    const x = round(Number(point[0]));
    const y = round(Number(point[1]));
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const key = `${x},${y}`;
    if (keys.has(key)) continue;
    keys.add(key);
    unique.push([x, y]);
  }
  unique.sort((left, right) => left[0] - right[0] || left[1] - right[1]);
  if (unique.length <= 2) return unique;
  const lower = [];
  for (const point of unique) {
    while (
      lower.length >= 2
      && independentCross2(
        lower[lower.length - 2],
        lower[lower.length - 1],
        point,
      ) <= epsilon
    ) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper = [];
  for (let index = unique.length - 1; index >= 0; index -= 1) {
    const point = unique[index];
    while (
      upper.length >= 2
      && independentCross2(
        upper[upper.length - 2],
        upper[upper.length - 1],
        point,
      ) <= epsilon
    ) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function independentBounds(points) {
  if (!Array.isArray(points) || points.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const point of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(point?.[axis]);
      if (!Number.isFinite(value)) continue;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  if (min.some((value) => !Number.isFinite(value))) return null;
  return {
    min: min.map((value) => round(value)),
    max: max.map((value) => round(value)),
    size: max.map((value, axis) => round(value - min[axis])),
  };
}

function independentMergedBounds(boundsList) {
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
    min: min.map((value) => round(value)),
    max: max.map((value) => round(value)),
    size: max.map((value, axis) => round(value - min[axis])),
  };
}

function independentTriangleVertices(
  shape,
  matrix,
  normalizationTranslation,
) {
  const geometry = shape?.geometry;
  if (!geometry || !geometry.positions || !geometry.indices) return [];
  const { positions, indices } = geometry;
  const declaredTriangleCount = Number.isInteger(geometry.triangleCount)
    ? geometry.triangleCount
    : Math.floor(indices.length / 3);
  const triangleCount = Math.min(
    Math.max(0, declaredTriangleCount),
    Math.floor(indices.length / 3),
  );
  const translation = independentCollisionTranslation(
    normalizationTranslation,
  );
  const used = new Set();
  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    for (let corner = 0; corner < 3; corner += 1) {
      const index = indices[triangle * 3 + corner];
      if (!Number.isInteger(index) || index < 0) continue;
      if (index * 3 + 2 >= positions.length) continue;
      const x = Number(positions[index * 3]);
      const y = Number(positions[index * 3 + 1]);
      const z = Number(positions[index * 3 + 2]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        continue;
      }
      used.add(index);
    }
  }
  const vertices = [];
  for (const index of [...used].sort((left, right) => left - right)) {
    const transformed = transformPoint(matrix, [
      Number(positions[index * 3]),
      Number(positions[index * 3 + 1]),
      Number(positions[index * 3 + 2]),
    ]);
    vertices.push([
      transformed[0] + translation[0],
      transformed[2] + translation[1],
      transformed[1] + translation[2],
    ]);
  }
  return vertices;
}

function independentTemplateFromParsedNif({
  assetId,
  componentIndex,
  componentLabel,
  componentMatrix,
  normalizationTranslation,
  parsed,
}) {
  const lods = collectSceneLods(parsed);
  const selectedLods = lods.slice(0, 1);
  const shapes = [];
  const skippedShapes = [];
  const skippedReasons = {};
  let classifiedShapeCount = 0;
  let sourceShapeOrdinal = 0;
  for (
    let lodIndex = 0;
    lodIndex < selectedLods.length;
    lodIndex += 1
  ) {
    for (const shape of selectedLods[lodIndex].shapes) {
      const shapeOrdinal = sourceShapeOrdinal;
      sourceShapeOrdinal += 1;
      classifiedShapeCount += 1;
      const details = independentCollisionDetails(shape);
      if (details.skipReason) {
        skippedReasons[details.skipReason] = (
          skippedReasons[details.skipReason] ?? 0
        ) + 1;
        skippedShapes.push({
          shapeOrdinal,
          blockIndex: shape.blockIndex ?? null,
          lodIndex,
          componentIndex,
          componentLabel,
          name: shape.name || null,
          ancestorNames: [...(shape.ancestorNames ?? [])],
          flags: Number(shape.flags ?? 0),
          m_bAppCulled: details.m_bAppCulled,
          m_ePropagate: details.m_ePropagate,
          effectivePropagate: details.effectivePropagate,
          nocollisionMarker: details.nocollisionMarker,
          skipReason: details.skipReason,
        });
        continue;
      }
      const matrix = composeMatrix4(componentMatrix, shape.worldMatrix);
      const vertices = independentTriangleVertices(
        shape,
        matrix,
        normalizationTranslation,
      );
      const declaredTriangleCount = (
        Number.isInteger(shape.geometry?.triangleCount)
          ? shape.geometry.triangleCount
          : 0
      );
      if (vertices.length === 0 || declaredTriangleCount <= 0) {
        skippedReasons['no-valid-triangle'] = (
          skippedReasons['no-valid-triangle'] ?? 0
        ) + 1;
        skippedShapes.push({
          shapeOrdinal,
          blockIndex: shape.blockIndex ?? null,
          lodIndex,
          componentIndex,
          componentLabel,
          name: shape.name || null,
          ancestorNames: [...(shape.ancestorNames ?? [])],
          flags: Number(shape.flags ?? 0),
          m_bAppCulled: details.m_bAppCulled,
          m_ePropagate: details.m_ePropagate,
          effectivePropagate: details.effectivePropagate,
          nocollisionMarker: details.nocollisionMarker,
          skipReason: 'no-valid-triangle',
        });
        continue;
      }
      const uniqueVertices = [];
      const vertexKeys = new Set();
      for (const vertex of vertices) {
        const rounded = vertex.map((value) => round(value));
        const key = rounded.join(',');
        if (vertexKeys.has(key)) continue;
        vertexKeys.add(key);
        uniqueVertices.push(rounded);
      }
      const hullXZ = independentConvexHullXZ(
        uniqueVertices.map((vertex) => [vertex[0], vertex[2]]),
      );
      const bounds = independentBounds(uniqueVertices);
      shapes.push({
        shapeIndex: shapes.length,
        shapeOrdinal,
        blockIndex: shape.blockIndex ?? null,
        lodIndex,
        componentIndex,
        componentLabel,
        name: shape.name || null,
        ancestorNames: [...(shape.ancestorNames ?? [])],
        flags: Number(shape.flags ?? 0),
        m_bAppCulled: details.m_bAppCulled,
        m_ePropagate: details.m_ePropagate,
        effectivePropagate: details.effectivePropagate,
        nocollisionMarker: details.nocollisionMarker,
        evidenceGrade: 'A',
        evidenceBasis: details.nocollisionMarker
          ? 'source-nif-nocollision-propagate-4'
          : 'source-nif-propagate-allows-ni-tribasedgeom-collision',
        triangleCount: declaredTriangleCount,
        vertexCount: uniqueVertices.length,
        vertices: uniqueVertices,
        hullXZ,
        bounds,
        heightRange: bounds
          ? { minY: bounds.min[1], maxY: bounds.max[1] }
          : null,
      });
    }
  }
  const normalization = independentCollisionTranslation(
    normalizationTranslation,
  );
  return {
    assetId,
    shapes,
    skippedShapes,
    classifiedShapeCount,
    usableShapeCount: shapes.length,
    skippedShapeCount: skippedShapes.length,
    skippedReasons,
    bounds: independentMergedBounds(shapes.map((shape) => shape.bounds)),
    summary: {
      componentCount: 1,
      classifiedShapeCount,
      usableShapeCount: shapes.length,
      skippedShapeCount: skippedShapes.length,
      triangleCount: sum(shapes.map((shape) => shape.triangleCount)),
      vertexCount: sum(shapes.map((shape) => shape.vertexCount)),
      hullPointCount: sum(shapes.map((shape) => shape.hullXZ.length)),
      propagateEligibleShapeCount: shapes.length,
      appCulledShapeCount: shapes.filter(
        (shape) => shape.m_bAppCulled,
      ).length,
      propagate4SkippedShapeCount: skippedShapes.filter(
        (shape) => String(shape.skipReason).startsWith('nif-propagate-4'),
      ).length,
    },
    kind: null,
    recommendedScale: 0.05,
    normalizationTranslation: normalization,
    sourceType: 'model',
    groupTableKey: null,
    failures: [],
    lodCount: lods.length,
  };
}

const buildingGrsAbsolutePath = path.join(
  repoRoot,
  CORE_INPUT_SPECS.buildingGrs.logicalPath,
);
const buildingGrs = readGrsFile(buildingGrsAbsolutePath);
assertEqual(
  'bridgeRawNif.buildingGrs.bufferMatchesFrozenInput',
  buildingGrs.buffer.equals(coreBuffers.buildingGrs),
  true,
);
assertEqual(
  'bridgeRawNif.buildingGrs.entryCount',
  buildingGrs.index.entries.length,
  126,
);
const buildingGrsEntriesByNormalizedBasename = new Map();
for (const entry of buildingGrs.index.entries) {
  const normalized = path.posix
    .basename(String(entry.name).replaceAll('\\', '/'))
    .toLowerCase();
  if (!buildingGrsEntriesByNormalizedBasename.has(normalized)) {
    buildingGrsEntriesByNormalizedBasename.set(normalized, entry);
  }
}
const buildingGrsKeyStream = createKeyStream();
const modelDescriptorById = new Map(
  (environmentArchive.models ?? []).map((model) => [model.assetId, model]),
);
const bridgeRawNifAssetRows = [];
const bridgeTemplateMismatches = [];
const bridgeTemplateFieldMatchCounts = Object.fromEntries(
  BRIDGE_TEMPLATE_RECONCILIATION_FIELDS.map((field) => [field, 0]),
);
let bridgeRawEntryBytes = 0;
let bridgeRawEntryMetadataMismatchCount = 0;
let bridgeTemplateFieldComparisonCount = 0;
let bridgeTemplateFieldMatchCount = 0;
for (const assetId of bridgeAssetIds) {
  const asset = archiveAssetsById.get(assetId);
  const model = modelDescriptorById.get(assetId);
  const mesh = candidateMeshCache.get(assetId);
  const expectedTemplate = sceneCollision.templates[assetId];
  check(
    `bridgeRawNif.${assetId}.metadata`,
    Boolean(asset?.source && model && mesh && expectedTemplate),
    assetId,
  );
  const normalizedEntryName = String(
    model.normalizedEntryName
    ?? asset.source.normalizedEntryName
    ?? path.posix.basename(String(model.entryName ?? '')).toLowerCase(),
  ).toLowerCase();
  const entry = buildingGrsEntriesByNormalizedBasename.get(normalizedEntryName);
  check(
    `bridgeRawNif.${assetId}.entryExists`,
    Boolean(entry),
    normalizedEntryName,
  );
  const decodedNif = decodeGrsResource(
    buildingGrs.buffer,
    buildingGrs.index,
    entry,
    buildingGrsKeyStream,
  );
  const entrySha256 = sha256(decodedNif);
  const entryIndexHashHex = entry.hash.toString('hex');
  const expectedRawEntryName = asset.source.components?.find(
    (component) => component.componentIndex === 0,
  )?.entryName ?? entry.name;
  const rawSourceMismatchFields = [];
  if (decodedNif.length !== asset.source.entryBytes) {
    rawSourceMismatchFields.push('entryBytes');
  }
  if (entrySha256 !== asset.source.entrySha256) {
    rawSourceMismatchFields.push('entrySha256');
  }
  if (
    entry.name !== expectedRawEntryName
    || path.posix.basename(entry.name) !== asset.source.entryName
  ) {
    rawSourceMismatchFields.push('entryName');
  }
  if (entryIndexHashHex !== asset.source.entryIndexHashHex) {
    rawSourceMismatchFields.push('entryIndexHashHex');
  }
  if (rawSourceMismatchFields.length > 0) {
    bridgeRawEntryMetadataMismatchCount += 1;
  }
  assertJsonEqual(
    `bridgeRawNif.${assetId}.entryMetadataMismatches`,
    rawSourceMismatchFields,
    [],
  );
  bridgeRawEntryBytes += decodedNif.length;
  const parsedNif = parseNif(decodedNif, {
    extraBlockTypes: BRIDGE_NIF_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: BRIDGE_NIF_PARSED_EXTRA_BLOCK_TYPES,
  });
  const normalizationTranslation = independentCollisionTranslation(
    mesh.coordinateSystem?.normalization?.translation,
  );
  const recomputedTemplate = independentTemplateFromParsedNif({
    assetId,
    componentIndex: 0,
    componentLabel: model.entryName ?? model.fileName ?? assetId,
    componentMatrix: identityMatrix4(),
    normalizationTranslation,
    parsed: parsedNif,
  });
  recomputedTemplate.kind = asset.kind ?? model.kind ?? null;
  recomputedTemplate.recommendedScale = Number.isFinite(
    Number(asset.recommendedScale),
  )
    ? Number(asset.recommendedScale)
    : 0.05;
  const mismatchFields = [];
  for (const field of BRIDGE_TEMPLATE_RECONCILIATION_FIELDS) {
    bridgeTemplateFieldComparisonCount += 1;
    if (
      canonicalJson(recomputedTemplate[field])
      === canonicalJson(expectedTemplate[field])
    ) {
      bridgeTemplateFieldMatchCount += 1;
      bridgeTemplateFieldMatchCounts[field] += 1;
    } else {
      mismatchFields.push(field);
      bridgeTemplateMismatches.push({
        assetId,
        field,
        expected: expectedTemplate[field],
        actual: recomputedTemplate[field],
      });
    }
  }
  assertJsonEqual(
    `bridgeRawNif.${assetId}.templateMismatches`,
    mismatchFields,
    [],
  );
  bridgeRawNifAssetRows.push({
    assetId,
    entryName: entry.name,
    manifestEntryName: asset.source.entryName,
    entryOffset: entry.offset,
    entryBytes: decodedNif.length,
    entrySha256,
    entryIndexHashHex,
    sourceMetadataMismatchCount: rawSourceMismatchFields.length,
    sourceMetadataMismatchFields: rawSourceMismatchFields,
    lodCount: recomputedTemplate.lodCount,
    classifiedShapeCount: recomputedTemplate.classifiedShapeCount,
    usableShapeCount: recomputedTemplate.usableShapeCount,
    skippedShapeCount: recomputedTemplate.skippedShapeCount,
    reconciliationFieldCount: BRIDGE_TEMPLATE_RECONCILIATION_FIELDS.length,
    reconciliationMatchCount:
      BRIDGE_TEMPLATE_RECONCILIATION_FIELDS.length - mismatchFields.length,
    reconciliationMismatchCount: mismatchFields.length,
    reconciliationMismatchFields: mismatchFields,
  });
}
assertEqual('bridgeRawNif.assetCount', bridgeRawNifAssetRows.length, 25);
assertEqual('bridgeRawNif.decodedEntryBytes', bridgeRawEntryBytes, 5_806_913);
assertEqual(
  'bridgeRawNif.entryMetadataMismatchCount',
  bridgeRawEntryMetadataMismatchCount,
  0,
);
assertEqual(
  'bridgeRawNif.templateFieldComparisonCount',
  bridgeTemplateFieldComparisonCount,
  350,
);
assertEqual(
  'bridgeRawNif.templateFieldMatchCount',
  bridgeTemplateFieldMatchCount,
  350,
);
assertEqual(
  'bridgeRawNif.templateMismatchCount',
  bridgeTemplateMismatches.length,
  0,
);
assertJsonEqual(
  'bridgeRawNif.templateMismatches',
  bridgeTemplateMismatches,
  [],
);
const bridgeRawNifRecompute = {
  claim:
    'All 25 bridge collision templates independently recomputed from original building.grs NIF bytes and reconciled field-by-field against the frozen collision archive.',
  forbiddenDependencies: [
    'extractCollisionTemplateFromNif',
    'describeEnvironmentShapeCollision',
  ],
  package: {
    logicalPath: CORE_INPUT_SPECS.buildingGrs.logicalPath,
    bytes: buildingGrs.buffer.length,
    sha256: CORE_INPUT_SPECS.buildingGrs.sha256,
    indexEntryCount: buildingGrs.index.entries.length,
    root: buildingGrs.index.root,
  },
  parser: {
    nifModule: workspaceSources.nifFormat.logicalPath,
    grsModule: workspaceSources.grsParser.logicalPath,
    extraBlockTypes: BRIDGE_NIF_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: BRIDGE_NIF_PARSED_EXTRA_BLOCK_TYPES,
    lodPolicy: 'first',
  },
  independentRules: {
    flagsMask: 'shape.flags & 0xffff',
    appCulled: '(flags & 1) !== 0',
    m_ePropagate: '(flags >> 1) & 7',
    nocollisionMarker:
      'direct or ancestor extraDataStrings contains substring nocollision',
    effectivePropagate:
      'marker or ancestor propagate=4 => 4, otherwise m_ePropagate',
    skipReason:
      'marker => nif-propagate-4-nocollision, other skip => nif-propagate-4',
    geometry:
      'first LOD, triangle-referenced vertices, worldMatrix, NIF x/z/y exchange, normalization translation, round-6 unique vertices, XZ convex hull',
  },
  assetCount: bridgeRawNifAssetRows.length,
  entryCount: bridgeRawNifAssetRows.length,
  decodedEntryBytes: bridgeRawEntryBytes,
  sourceMetadataMismatchCount: bridgeRawEntryMetadataMismatchCount,
  reconciledFields: [...BRIDGE_TEMPLATE_RECONCILIATION_FIELDS],
  reconciliationFieldCount: BRIDGE_TEMPLATE_RECONCILIATION_FIELDS.length,
  fieldComparisons: bridgeTemplateFieldComparisonCount,
  fieldMatchCount: bridgeTemplateFieldMatchCount,
  fieldMatchCounts: bridgeTemplateFieldMatchCounts,
  templateMismatchCount: bridgeTemplateMismatches.length,
  templateMismatches: bridgeTemplateMismatches,
  assets: bridgeRawNifAssetRows,
};

const bridgeAssetRows = [];
const bridgeInstanceRows = [];
const bridgeAggregate = {
  render: {
    primitiveCount: 0,
    vertexCount: 0,
    triangleCount: 0,
    materialBindingCount: 0,
  },
  collision: {
    classifiedShapeCount: 0,
    usableShapeCount: 0,
    skippedShapeCount: 0,
    triangleCount: 0,
    vertexCount: 0,
    hullPointCount: 0,
    propagateEligibleShapeCount: 0,
    appCulledShapeCount: 0,
    classifiedAppCulledShapeCount: 0,
    propagate4SkippedShapeCount: 0,
  },
};
const bridgeUsableShapeFlags = new Map();
const bridgeSkippedShapeFlags = new Map();
const bridgeAllShapeFlags = new Map();
const bridgeSkippedReasons = new Map();
const bridgeAncestorCounts = new Map(
  BRIDGE_ANCESTOR_CATEGORIES.map((category) => [category, 0]),
);
const bridgeUsablePropagateValues = new Map();
const bridgeSkippedPropagateValues = new Map();
const bridgeAllPropagateValues = new Map();
const bridgeAllRawPropagateValues = new Map();
const markerCounts = () => new Map([['true', 0], ['false', 0]]);
const bridgeUsableNocollisionMarkerCounts = markerCounts();
const bridgeSkippedNocollisionMarkerCounts = markerCounts();
const bridgeAllNocollisionMarkerCounts = markerCounts();
const incrementMap = (map, key) => {
  map.set(key, (map.get(key) ?? 0) + 1);
};

for (const assetId of bridgeAssetIds) {
  const template = sceneCollision.templates[assetId];
  const mesh = candidateMeshCache.get(assetId);
  const rawNifRow = bridgeRawNifAssetRows.find(
    (row) => row.assetId === assetId,
  );
  check(`bridge.asset.${assetId}.template`, Boolean(template), assetId);
  check(`bridge.asset.${assetId}.mesh`, Boolean(mesh), assetId);
  check(`bridge.asset.${assetId}.rawNifRow`, Boolean(rawNifRow), assetId);
  const instances = w027Report.environment.bridge.candidates.filter(
    (entry) => entry.assetId === assetId,
  );
  const instanceIds = instances.map((entry) => entry.instanceId).sort();
  const ancestorCounts = new Map(
    BRIDGE_ANCESTOR_CATEGORIES.map((category) => [category, 0]),
  );
  const usableFlagCounts = new Map();
  const skippedFlagCounts = new Map();
  const allFlagCounts = new Map();
  const usablePropagateCounts = new Map();
  const skippedPropagateCounts = new Map();
  const allPropagateCounts = new Map();
  const allRawPropagateCounts = new Map();
  const usableMarkerCounts = markerCounts();
  const skippedMarkerCounts = markerCounts();
  const allMarkerCounts = markerCounts();
  const skippedReasonCounts = new Map();
  const usableShapes = template.shapes ?? [];
  const skippedShapes = template.skippedShapes ?? [];
  const classifiedShapeCount = template.classifiedShapeCount;
  assertEqual(
    `bridge.asset.${assetId}.classifiedPartition`,
    usableShapes.length + skippedShapes.length,
    classifiedShapeCount,
  );
  assertJsonEqual(
    `bridge.asset.${assetId}.shapeOrdinals`,
    [
      ...usableShapes.map((shape) => shape.shapeOrdinal),
      ...skippedShapes.map((shape) => shape.shapeOrdinal),
    ].sort((left, right) => left - right),
    Array.from({ length: classifiedShapeCount }, (_, index) => index),
  );
  for (const shape of template.shapes ?? []) {
    const category = bridgeAncestorCategory(shape.ancestorNames);
    ancestorCounts.set(category, ancestorCounts.get(category) + 1);
    bridgeAncestorCounts.set(
      category,
      bridgeAncestorCounts.get(category) + 1,
    );
    const flagKey = String(shape.flags);
    incrementMap(usableFlagCounts, flagKey);
    incrementMap(allFlagCounts, flagKey);
    incrementMap(bridgeUsableShapeFlags, flagKey);
    incrementMap(bridgeAllShapeFlags, flagKey);
    const propagateKey = `${shape.m_ePropagate}|${shape.effectivePropagate}`;
    const rawPropagateKey = String(shape.m_ePropagate);
    incrementMap(usablePropagateCounts, propagateKey);
    incrementMap(allPropagateCounts, propagateKey);
    incrementMap(allRawPropagateCounts, rawPropagateKey);
    incrementMap(bridgeUsablePropagateValues, propagateKey);
    incrementMap(bridgeAllPropagateValues, propagateKey);
    incrementMap(bridgeAllRawPropagateValues, rawPropagateKey);
    const markerKey = String(shape.nocollisionMarker === true);
    incrementMap(usableMarkerCounts, markerKey);
    incrementMap(allMarkerCounts, markerKey);
    incrementMap(bridgeUsableNocollisionMarkerCounts, markerKey);
    incrementMap(bridgeAllNocollisionMarkerCounts, markerKey);
  }
  for (const skipped of skippedShapes) {
    const reason = String(skipped.skipReason);
    incrementMap(skippedReasonCounts, reason);
    incrementMap(bridgeSkippedReasons, reason);
    const flagKey = String(skipped.flags);
    incrementMap(skippedFlagCounts, flagKey);
    incrementMap(allFlagCounts, flagKey);
    incrementMap(bridgeSkippedShapeFlags, flagKey);
    incrementMap(bridgeAllShapeFlags, flagKey);
    const propagateKey = `${skipped.m_ePropagate}|${skipped.effectivePropagate}`;
    const rawPropagateKey = String(skipped.m_ePropagate);
    incrementMap(skippedPropagateCounts, propagateKey);
    incrementMap(allPropagateCounts, propagateKey);
    incrementMap(allRawPropagateCounts, rawPropagateKey);
    incrementMap(bridgeSkippedPropagateValues, propagateKey);
    incrementMap(bridgeAllPropagateValues, propagateKey);
    incrementMap(bridgeAllRawPropagateValues, rawPropagateKey);
    const markerKey = String(skipped.nocollisionMarker === true);
    incrementMap(skippedMarkerCounts, markerKey);
    incrementMap(allMarkerCounts, markerKey);
    incrementMap(bridgeSkippedNocollisionMarkerCounts, markerKey);
    incrementMap(bridgeAllNocollisionMarkerCounts, markerKey);
  }
  const render = {
    primitiveCount: mesh.primitiveCount,
    vertexCount: mesh.vertexCount,
    triangleCount: mesh.summary?.triangleCount ?? null,
    materialBindingCount: mesh.materialBindingCount,
  };
  const collision = {
    classifiedShapeCount: template.classifiedShapeCount,
    usableShapeCount: template.summary.usableShapeCount,
    skippedShapeCount: template.summary.skippedShapeCount,
    triangleCount: template.summary.triangleCount,
    vertexCount: template.summary.vertexCount,
    hullPointCount: template.summary.hullPointCount,
    propagateEligibleShapeCount:
      template.summary.propagateEligibleShapeCount,
    appCulledShapeCount: template.summary.appCulledShapeCount,
    classifiedAppCulledShapeCount:
      usableShapes.filter((shape) => shape.m_bAppCulled).length
      + skippedShapes.filter((shape) => shape.m_bAppCulled).length,
    propagate4SkippedShapeCount:
      template.summary.propagate4SkippedShapeCount,
  };
  for (const key of Object.keys(render)) {
    bridgeAggregate.render[key] += render[key];
  }
  for (const key of [
    'classifiedShapeCount',
    'usableShapeCount',
    'skippedShapeCount',
    'triangleCount',
    'vertexCount',
    'hullPointCount',
    'propagateEligibleShapeCount',
    'appCulledShapeCount',
    'classifiedAppCulledShapeCount',
    'propagate4SkippedShapeCount',
  ]) {
    bridgeAggregate.collision[key] += collision[key];
  }
  bridgeAssetRows.push({
    assetId,
    instanceCount: instances.length,
    instanceIds,
    zoneInstanceCounts: countBy(instances, (entry) => entry.zoneId),
    sourceType: 2,
    sourceId: mappingRowById.get(instanceIds[0])?.sourceId ?? null,
    flags: 0,
    render,
    collision,
    collisionUsableShapeFlags: sortedObject(usableFlagCounts.entries()),
    collisionSkippedShapeFlags: sortedObject(skippedFlagCounts.entries()),
    collisionAllShapeFlags: sortedObject(allFlagCounts.entries()),
    collisionUsablePropagateValues: sortedObject(
      usablePropagateCounts.entries(),
    ),
    collisionSkippedPropagateValues: sortedObject(
      skippedPropagateCounts.entries(),
    ),
    collisionAllPropagateValues: sortedObject(
      allPropagateCounts.entries(),
    ),
    collisionAllRawPropagateValues: sortedObject(
      allRawPropagateCounts.entries(),
    ),
    collisionUsableNocollisionMarkerCounts: sortedObject(
      usableMarkerCounts.entries(),
    ),
    collisionSkippedNocollisionMarkerCounts: sortedObject(
      skippedMarkerCounts.entries(),
    ),
    collisionAllNocollisionMarkerCounts: sortedObject(
      allMarkerCounts.entries(),
    ),
    collisionAncestorCategories: sortedObject(ancestorCounts.entries()),
    collisionSkippedReasons: sortedObject(skippedReasonCounts.entries()),
    collisionRawNifReconciliation: {
      entryName: rawNifRow.entryName,
      entryBytes: rawNifRow.entryBytes,
      entrySha256: rawNifRow.entrySha256,
      entryIndexHashHex: rawNifRow.entryIndexHashHex,
      reconciledFieldCount: rawNifRow.reconciliationFieldCount,
      matchedFieldCount: rawNifRow.reconciliationMatchCount,
      mismatchCount: rawNifRow.reconciliationMismatchCount,
    },
    collisionMeshBounds: template.bounds,
    semanticLabels: {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
    },
  });
}

for (const w027Candidate of w027Report.environment.bridge.candidates) {
  const mappingRow = mappingRowById.get(w027Candidate.instanceId);
  const collisionInstance = collisionInstanceById.get(w027Candidate.instanceId);
  const recomputed = candidateRecomputeById.get(w027Candidate.instanceId);
  const template = sceneCollision.templates[w027Candidate.assetId];
  check(
    `bridge.instance.${w027Candidate.instanceId}.mapping`,
    Boolean(mappingRow && collisionInstance && recomputed && template),
    w027Candidate.instanceId,
  );
  bridgeInstanceRows.push({
    instanceId: w027Candidate.instanceId,
    zoneId: mappingRow.zoneId,
    assetId: mappingRow.assetId,
    layer: mappingRow.layer,
    kind: mappingRow.kind,
    sourceZoneId: mappingRow.sourceZoneId,
    sourceFile: mappingRow.sourceFile,
    recordIndex: mappingRow.recordIndex,
    sourceType: mappingRow.sourceType,
    sourceId: mappingRow.sourceId,
    flags: mappingRow.flags,
    x: mappingRow.x,
    y: mappingRow.y,
    elevationWorld: mappingRow.elevationWorld,
    yawRadians: mappingRow.yawRadians,
    scale: mappingRow.scale,
    placementPolicy: recomputed.placementPolicy,
    triggers: recomputed.triggers,
    geometry: recomputed.geometry,
    collisionTemplateAssetId: collisionInstance.assetId,
    collisionInstanceMatched: true,
    render: {
      primitiveCount: candidateMeshCache.get(mappingRow.assetId).primitiveCount,
      vertexCount: candidateMeshCache.get(mappingRow.assetId).vertexCount,
      triangleCount:
        candidateMeshCache.get(mappingRow.assetId).summary?.triangleCount
        ?? null,
      materialBindingCount:
        candidateMeshCache.get(mappingRow.assetId).materialBindingCount,
    },
    collision: {
      classifiedShapeCount: template.classifiedShapeCount,
      usableShapeCount: template.summary.usableShapeCount,
      skippedShapeCount: template.summary.skippedShapeCount,
      triangleCount: template.summary.triangleCount,
      vertexCount: template.summary.vertexCount,
      hullPointCount: template.summary.hullPointCount,
      appCulledShapeCount: template.summary.appCulledShapeCount,
    },
    semanticLabels: {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
    },
  });
}
assertEqual('bridge.instances.rows', bridgeInstanceRows.length, 52);
assertEqual('bridge.assets.rows', bridgeAssetRows.length, 25);
assertJsonEqual(
  'bridge.zoneCounts',
  countBy(bridgeInstanceRows, (row) => row.zoneId),
  { 199: 17, 299: 15, 399: 9, 499: 8, 599: 3 },
);
assertJsonEqual(
  'bridge.allEnvironmentBuildingType2Flags0',
  {
    environmentCount: bridgeInstanceRows.filter(
      (row) => row.layer === 'environment',
    ).length,
    buildingCount: bridgeInstanceRows.filter(
      (row) => row.kind === 'building',
    ).length,
    type2Count: bridgeInstanceRows.filter(
      (row) => row.sourceType === 2,
    ).length,
    flagsZeroCount: bridgeInstanceRows.filter(
      (row) => row.flags === 0,
    ).length,
    sourceElevationPolicyCount: bridgeInstanceRows.filter(
      (row) => row.placementPolicy === 'source-elevation-authoritative',
    ).length,
  },
  {
    environmentCount: 52,
    buildingCount: 52,
    type2Count: 52,
    flagsZeroCount: 52,
    sourceElevationPolicyCount: 52,
  },
);
assertJsonEqual('bridge.aggregate.render', bridgeAggregate.render, {
  primitiveCount: 316,
  vertexCount: 64_792,
  triangleCount: 38_585,
  materialBindingCount: 316,
});
assertJsonEqual('bridge.aggregate.collision', bridgeAggregate.collision, {
  classifiedShapeCount: 5_426,
  usableShapeCount: 5_115,
  skippedShapeCount: 311,
  triangleCount: 19_786,
  vertexCount: 27_319,
  hullPointCount: 19_105,
  propagateEligibleShapeCount: 5_115,
  appCulledShapeCount: 5_098,
  classifiedAppCulledShapeCount: 5_110,
  propagate4SkippedShapeCount: 311,
});
const bridgeUsableShapeFlagsSummary = sortedObject(
  bridgeUsableShapeFlags.entries(),
);
const bridgeSkippedShapeFlagsSummary = sortedObject(
  bridgeSkippedShapeFlags.entries(),
);
const bridgeAllShapeFlagsSummary = sortedObject(
  bridgeAllShapeFlags.entries(),
);
const bridgeUsablePropagateValuesSummary = sortedObject(
  bridgeUsablePropagateValues.entries(),
);
const bridgeSkippedPropagateValuesSummary = sortedObject(
  bridgeSkippedPropagateValues.entries(),
);
const bridgeAllPropagateValuesSummary = sortedObject(
  bridgeAllPropagateValues.entries(),
);
const bridgeAllRawPropagateValuesSummary = sortedObject(
  bridgeAllRawPropagateValues.entries(),
);
const bridgeUsableNocollisionMarkerCountsSummary = sortedObject(
  bridgeUsableNocollisionMarkerCounts.entries(),
);
const bridgeSkippedNocollisionMarkerCountsSummary = sortedObject(
  bridgeSkippedNocollisionMarkerCounts.entries(),
);
const bridgeAllNocollisionMarkerCountsSummary = sortedObject(
  bridgeAllNocollisionMarkerCounts.entries(),
);
const bridgeSkippedReasonsObject = sortedObject(bridgeSkippedReasons.entries());
assertJsonEqual(
  'bridge.collisionUsableShapeFlags',
  bridgeUsableShapeFlagsSummary,
  { 132: 17, 133: 5_098 },
);
assertJsonEqual(
  'bridge.collisionSkippedShapeFlags',
  bridgeSkippedShapeFlagsSummary,
  { 132: 299, 133: 12 },
);
assertJsonEqual(
  'bridge.collisionAllShapeFlags',
  bridgeAllShapeFlagsSummary,
  { 132: 316, 133: 5_110 },
);
assertJsonEqual(
  'bridge.collisionSkippedReasons',
  bridgeSkippedReasonsObject,
  { 'nif-propagate-4-nocollision': 311 },
);
assertJsonEqual(
  'bridge.collisionAncestorCategories',
  Object.fromEntries(
    BRIDGE_ANCESTOR_CATEGORIES.map((category) => [
      category,
      bridgeAncestorCounts.get(category),
    ]),
  ),
  {
    'scene-root-collision': 4_121,
    'collison-typo': 151,
    'collsion-typo': 142,
    group01: 11,
    'dummy-star': 684,
    'ob-star': 6,
    other: 0,
  },
);
assertJsonEqual(
  'bridge.collisionUsablePropagateValues',
  bridgeUsablePropagateValuesSummary,
  { '2|2': 5_115 },
);
assertJsonEqual(
  'bridge.collisionSkippedPropagateValues',
  bridgeSkippedPropagateValuesSummary,
  { '2|4': 311 },
);
assertJsonEqual(
  'bridge.collisionAllPropagateValues',
  bridgeAllPropagateValuesSummary,
  { '2|2': 5_115, '2|4': 311 },
);
assertJsonEqual(
  'bridge.collisionAllRawPropagateValues',
  bridgeAllRawPropagateValuesSummary,
  { 2: 5_426 },
);
assertJsonEqual(
  'bridge.collisionUsableNocollisionMarkerCounts',
  bridgeUsableNocollisionMarkerCountsSummary,
  { false: 5_115, true: 0 },
);
assertJsonEqual(
  'bridge.collisionSkippedNocollisionMarkerCounts',
  bridgeSkippedNocollisionMarkerCountsSummary,
  { false: 0, true: 311 },
);
assertJsonEqual(
  'bridge.collisionAllNocollisionMarkerCounts',
  bridgeAllNocollisionMarkerCountsSummary,
  { false: 5_115, true: 311 },
);
assertEqual(
  'bridge.collisionUsableAllPropagateTwo',
  canonicalJson(bridgeUsablePropagateValuesSummary)
    === canonicalJson({ '2|2': 5_115 }),
  true,
);
assertEqual(
  'bridge.collisionUsableAllNocollisionMarkerFalse',
  bridgeUsableNocollisionMarkerCountsSummary.false === 5_115
    && bridgeUsableNocollisionMarkerCountsSummary.true === 0,
  true,
);
assertEqual(
  'bridge.collisionSkippedAllEffectivePropagateFour',
  canonicalJson(bridgeSkippedPropagateValuesSummary)
    === canonicalJson({ '2|4': 311 }),
  true,
);
assertEqual(
  'bridge.collisionSkippedAllNocollisionMarkerTrue',
  bridgeSkippedNocollisionMarkerCountsSummary.true === 311
    && bridgeSkippedNocollisionMarkerCountsSummary.false === 0,
  true,
);
assertEqual(
  'bridge.collisionAllRawPropagateTwo',
  canonicalJson(bridgeAllRawPropagateValuesSummary)
    === canonicalJson({ 2: 5_426 }),
  true,
);
assertEqual(
  'bridge.semanticLabels.allOpen',
  bridgeAssetRows.every((row) => (
    row.semanticLabels.deck === null
    && row.semanticLabels.pier === null
    && row.semanticLabels.approachSlab === null
    && row.semanticLabels.status === 'open-not-inferred-from-name-or-ancestor-tokens'
  )),
  true,
);
assertEqual(
  'bridge.collisionAncestorOtherZero',
  bridgeAncestorCounts.get('other'),
  0,
);

const mappingSummary = {
  rows: mappingRows.length,
  uniqueInstanceIds: mappingRowById.size,
  zoneLayerCounts,
  layerCounts: countBy(mappingRows, (row) => row.layer),
  sourceTypeCounts: countBy(mappingRows, (row) => row.sourceType),
  flagsCounts: countBy(mappingRows, (row) => row.flags),
  rawSourceMatching: {
    rowsChecked: mappedSourceMatching.rowsChecked,
    rawFieldComparisons: mappedSourceMatching.rawFieldComparisons,
    mismatchCount: rawSourceMismatchRows.length,
  },
  rawTypeIdFlagsMismatchCount: rawTypeIdFlagsMismatchRows.length,
  mappedCoordinateMismatchCount: mappedCoordinateMismatchRows.length,
  terrainSamplesAvailable: mappedRowsWithTerrain,
  terrainSamplesUnavailable: mappedTerrainUnavailableRows.length,
  terrainDelta: mappedTerrainDeltaSummary,
  terrainDeltaByLayer: mappedTerrainDeltaByLayer,
};
const candidateSummary = {
  count: candidateRecomputeRows.length,
  uniqueInstanceIds: candidateRecomputeById.size,
  policyCounts: candidatePolicyCounts,
  layerCounts: candidateLayerCounts,
  zoneCounts: candidateZoneCounts,
  assetClassCounts: candidateAssetClassCounts,
  sourceTypeCounts: candidateSourceTypeCounts,
  flagsCounts: candidateFlagsCounts,
  triggerCounts: candidateTriggerCounts,
  triggerCombinations: candidateTriggerCombinations,
  comparison: {
    exactFieldMismatchCount: candidateExactFieldMismatches.length,
    numericComparisonCount: candidateNumericComparisonCount,
    numericMismatchCount: candidateNumericMismatches.length,
    toleranceMismatchCount: candidateToleranceMismatches.length,
    tolerance: W027_ROUNDING_TOLERANCE,
    maxGeometryDifference: round(maxCandidateGeometryDifference, 8),
  },
  maxAnchorError: round(
    Math.max(...candidateAnchoredRows.map((row) => row.anchorError)),
    4,
  ),
  maxSourceBaseError: round(
    Math.max(...candidateSourceRows.map((row) => row.sourceBaseError)),
    4,
  ),
  terrainDelta: {
    anchored: candidateAnchoredTerrainDeltaSummary,
    source: candidateSourceTerrainDeltaSummary,
  },
  meshAssets: candidateAssetRows.length,
  uniqueAssetPrimitiveCount: sum(
    candidateAssetRows.map((row) => row.primitiveCount),
  ),
  uniqueAssetVertexCount: sum(
    candidateAssetRows.map((row) => row.vertexCount),
  ),
  instancePrimitiveCount: candidatePrimitiveTotal,
  instanceVertexCount: candidateVertexTotal,
};
const collisionSummary = {
  templateCount: Object.keys(sceneCollision.templates).length,
  instanceCount: collisionInstances.length,
  uniqueInstanceIds: collisionInstanceById.size,
  mappedRowsSkipped: mappingRows.length - collisionInstances.length,
  missingMappingCount: collisionInstanceMissingRows.length,
  mismatchCount: collisionInstanceMismatchRows.length,
};
const bridgeSummary = {
  candidateCount: bridgeInstanceRows.length,
  uniqueAssetCount: bridgeAssetRows.length,
  zoneCounts: countBy(bridgeInstanceRows, (row) => row.zoneId),
  aggregate: bridgeAggregate,
  collisionUsableShapeFlags: bridgeUsableShapeFlagsSummary,
  collisionSkippedShapeFlags: bridgeSkippedShapeFlagsSummary,
  collisionAllShapeFlags: bridgeAllShapeFlagsSummary,
  collisionUsablePropagateValues: bridgeUsablePropagateValuesSummary,
  collisionSkippedPropagateValues: bridgeSkippedPropagateValuesSummary,
  collisionAllPropagateValues: bridgeAllPropagateValuesSummary,
  collisionAllRawPropagateValues: bridgeAllRawPropagateValuesSummary,
  collisionUsableNocollisionMarkerCounts:
    bridgeUsableNocollisionMarkerCountsSummary,
  collisionSkippedNocollisionMarkerCounts:
    bridgeSkippedNocollisionMarkerCountsSummary,
  collisionAllNocollisionMarkerCounts:
    bridgeAllNocollisionMarkerCountsSummary,
  collisionSkippedReasons: bridgeSkippedReasonsObject,
  collisionAncestorCategories: Object.fromEntries(
    BRIDGE_ANCESTOR_CATEGORIES.map((category) => [
      category,
      bridgeAncestorCounts.get(category),
    ]),
  ),
  collisionUsableAllPropagateTwo:
    canonicalJson(bridgeUsablePropagateValuesSummary)
      === canonicalJson({ '2|2': 5_115 }),
  collisionUsableAllNocollisionMarkerFalse:
    bridgeUsableNocollisionMarkerCountsSummary.false === 5_115
    && bridgeUsableNocollisionMarkerCountsSummary.true === 0,
  collisionSkippedAllEffectivePropagateFour:
    canonicalJson(bridgeSkippedPropagateValuesSummary)
      === canonicalJson({ '2|4': 311 }),
  collisionSkippedAllNocollisionMarkerTrue:
    bridgeSkippedNocollisionMarkerCountsSummary.true === 311
    && bridgeSkippedNocollisionMarkerCountsSummary.false === 0,
  collisionAllRawPropagateTwo:
    canonicalJson(bridgeAllRawPropagateValuesSummary)
      === canonicalJson({ 2: 5_426 }),
  semanticLabels: {
    deck: null,
    pier: null,
    approachSlab: null,
    status: 'open-not-inferred-from-name-or-ancestor-tokens',
  },
};

const GROUND_OFFSET_FIXTURES = Object.freeze([
  {
    id: 'identityAnchored',
    yawRadians: 0,
    flags: 0,
    anchorToTerrain: true,
    expectedGroundOffset: 3,
    expectedPlacementBaseY: 10.3,
    expectedWebglMatrix: [
      0.1, 0, 0, 0,
      0, 0.1, 0, 0,
      0, 0, 0.1, 0,
      100, 10.3, 200, 1,
    ],
  },
  {
    id: 'clientXQuarterTurnAnchored',
    yawRadians: 0,
    flags: 1,
    anchorToTerrain: true,
    expectedGroundOffset: 5,
    expectedPlacementBaseY: 10.5,
    expectedWebglMatrix: [
      0.1, 0, 0, 0,
      0, 0, 0.1, 0,
      0, -0.1, 0, 0,
      100, 10.5, 200, 1,
    ],
  },
  {
    id: 'clientYQuarterTurnAnchored',
    yawRadians: 0,
    flags: 0x8001,
    anchorToTerrain: true,
    expectedGroundOffset: 2,
    expectedPlacementBaseY: 10.2,
    expectedWebglMatrix: [
      0, 0.1, 0, 0,
      -0.1, 0, 0, 0,
      0, 0, 0.1, 0,
      100, 10.2, 200, 1,
    ],
  },
  {
    id: 'identitySourceUnanchored',
    yawRadians: 0,
    flags: 0,
    anchorToTerrain: false,
    expectedGroundOffset: 0,
    expectedPlacementBaseY: 10,
    expectedWebglMatrix: [
      0.1, 0, 0, 0,
      0, 0.1, 0, 0,
      0, 0, 0.1, 0,
      100, 10, 200, 1,
    ],
  },
]);
const GROUND_OFFSET_FIXTURE_BOUNDS = Object.freeze({
  min: Object.freeze([-2, -3, -4]),
  max: Object.freeze([4, 6, 5]),
});
const groundOffsetFixtures = [];
for (const fixture of GROUND_OFFSET_FIXTURES) {
  const built = buildEnvironmentModelMatrix(
    {
      x: 100,
      y: 200,
      yawRadians: fixture.yawRadians,
      flags: fixture.flags,
      scale: 2,
    },
    {
      elevation: 10,
      bounds: GROUND_OFFSET_FIXTURE_BOUNDS,
      recommendedScale: 0.05,
      anchorToTerrain: fixture.anchorToTerrain,
    },
  );
  const matrixRounded = Array.from(built.matrix, (value) => round(value, 6));
  assertApprox(
    `groundOffset.fixture.${fixture.id}.offset`,
    built.placement.groundOffset,
    fixture.expectedGroundOffset,
    1e-12,
  );
  assertApprox(
    `groundOffset.fixture.${fixture.id}.placementBaseY`,
    built.matrix[13],
    fixture.expectedPlacementBaseY,
    1e-6,
  );
  assertJsonEqual(
    `groundOffset.fixture.${fixture.id}.matrix`,
    matrixRounded,
    fixture.expectedWebglMatrix,
  );
  groundOffsetFixtures.push({
    ...fixture,
    bounds: GROUND_OFFSET_FIXTURE_BOUNDS,
    effectiveScale: round(built.placement.scale, 6),
    actualGroundOffset: round(built.placement.groundOffset, 6),
    actualPlacementBaseY: round(built.matrix[13], 6),
    actualWebglMatrix: matrixRounded,
  });
}
assertEqual(
  'groundOffset.fixture.count',
  groundOffsetFixtures.length,
  4,
);

const originalLoaderContract = {
  ordinaryLoader: {
    functionName: 'FUN_00582f90',
    span: '0x00582f90..0x005831fe',
    staticFact:
      'Writes raw clientWorldX/clientWorldY/elevation/transform-derived fields and builds the client rotation; complete linear decoding of the span yields 13 direct E8 calls, none targeting terrain sampler 0x00581850. Indirect and transitive calls are outside this scan.',
    evidenceGrade: 'A-static-bytes-and-control-flow',
  },
  type7Loader: {
    functionName: 'FUN_005749f0',
    span: '0x005749f0..0x00574adf',
    staticFact:
      'Called directly by the type7 branch in FUN_00582f90 (0x005830bc); its 240-byte span decodes one direct E8 call to FUN_00638e20 and writes raw XYZ/elevation through local offsets. It has no direct call to 0x00581850; indirect and transitive calls are outside this scan.',
    evidenceGrade: 'A-static-bytes-and-control-flow',
  },
  clientRotationFormula: {
    yaw:
      'flags==0: [[c,s,0],[-s,c,0],[0,0,1]] from transformA radians',
    axis:
      'flags!=0: (flags&0xff) quarter turns around client X if bit15=0 or client Y if bit15=1; angle=(flags&0xff)*PI*0.5 using startup float32 PI at BSS 0x008c0d24',
    composition: 'Rclient = Ryaw * Raxis (row-major)',
    evidenceGrade: 'A-static-bytes-and-control-flow',
  },
  webglAxisExchange: {
    order: '[c0,c6,c3,c2,c8,c5,c1,c7,c4]',
    note:
      'The exchange converts the client row-major 3x3 into the column-major WebGL rotation consumed by the current renderer/QA matrix path.',
    evidenceGrade: 'A-static-parity-fixtures',
  },
  parentCompositionFormula: {
    functionName: 'FUN_005b7c90',
    scale: 'S = S_local * S_parent',
    rotation: 'R = R_parent * R_local',
    translation: 'T = R_parent * T_local * S_parent + T_parent',
    runtimeBoundary:
      'The parent branch is present in the recovered span, but mount-specific parent matrices and final draw/collision behavior remain runtime-open.',
    evidenceGrade: 'A-static-function-body/C-runtime-open',
  },
  webElevationPolicy: {
    environment:
      'building/group records preserve TOB elevationWorld (raw elevation / 20) and use no terrain ground offset',
    vegetationAndScatter:
      'records sample origin terrain Z and add -minimum rotated-bounds Y * effectiveScale as groundOffset',
    productPolicyBoundary:
      'This is the shipped Web policy reproduced from current sources; it is distinct from the original raw loaders and does not authorize relocation.',
  },
  terrainSampling:
    'Server zoned raw heights decode as uint16 LE rows, flip row order, and bilinearly interpolate (raw-10000)/20 in modern local X/Y.',
};

const RESIDUAL_CATALOG = Object.freeze([
  Object.freeze({
    id: 'E148-R01',
    mapsFrom: Object.freeze(['E142-R01', 'E144-R01', 'E147-R01']),
    status: 'open',
    area: 'original-runtime-render-and-mount-parent',
    evidenceGrade: 'A-static-transform/C-runtime-open',
    staticFact:
      'Client rotation, PI startup initialization, raw scene loaders and FUN_005b7c90 parent composition are byte-pinned; specific mount parent matrices and final original render/collision remain runtime-open.',
    closureRequirement:
      'Capture the original mount graph, representative world matrices, draw order and render/collision output before promoting static composition to runtime authority.',
  }),
  Object.freeze({
    id: 'E148-R02',
    mapsFrom: Object.freeze(['E142-R07', 'E144-R02', 'E147-R02']),
    status: 'open',
    area: 'type7-output-pivot-gpu-and-collision',
    evidenceGrade: 'A-static-raw-writer/C-runtime-open',
    staticFact:
      'FUN_005749f0 writes raw XYZ/elevation without terrain sampling and FUN_00582f90 installs the type7 branch, but the final output matrix, pivot, GPU support and collision behavior remain open.',
    closureRequirement:
      'Trace a representative type7 instance through mount matrix, pivot normalization, draw and collision with original-runtime or byte-exact GPU evidence.',
  }),
  Object.freeze({
    id: 'E148-R03',
    mapsFrom: Object.freeze(['E142-R02', 'E147-R02']),
    status: 'open',
    area: 'bridge-semantic-labels-and-runtime-collision',
    evidenceGrade: 'A-static-join/C-semantic-open',
    staticFact:
      'Fifty-two name-classified bridge candidates join to 25 render/collision templates recomputed from original building.grs NIFs: 5,426 classified = 5,115 usable (effective propagate 2|2, marker=false) + 311 skipped (2|4, marker=true). Deck, pier and approach-slab semantics remain null and collision is candidate-only.',
    closureRequirement:
      'Join original asset-authoring or runtime evidence to assign structural subpart labels and authoritative blocking semantics; never infer them from bridge names or ancestor typos.',
  }),
  Object.freeze({
    id: 'E148-R04',
    mapsFrom: Object.freeze(['E142-R03', 'E144-R03', 'E147-R03']),
    status: 'open',
    area: 'grounding-policy-and-visible-defect-arbitration',
    evidenceGrade: 'A/B-static/C-runtime-open',
    staticFact:
      'The 12,873-row mapping, 4,558 mismatch candidates, 11,775 terrain-elevation deltas and 3,675/883 policy split reproduce exactly, but static mismatch/delta is not visible interpenetration or collision proof.',
    closureRequirement:
      'Perform original render, triangle-level contact and multi-view defect arbitration before changing anchoring or relocating any product instance.',
  }),
  Object.freeze({
    id: 'E148-R05',
    mapsFrom: Object.freeze(['E144-R06', 'E147-R06']),
    status: 'open',
    area: 'server-client-terrain-runtime-parity',
    evidenceGrade: 'A-static-archive/C-runtime-open',
    staticFact:
      'All 12 raw files for 199/299/399/410/499/599 are byte-pinned and the server bilinear sampler is independently reproduced; client runtime use of these heights remains open.',
    closureRequirement:
      'Prove original server height lookup and client terrain alignment across representative transitions and elevations before treating this static archive sampler as runtime parity.',
  }),
]);
const RESIDUAL_MAPPING = Object.freeze([
  Object.freeze({
    sourceResidualIds: Object.freeze(['E142-R01', 'E144-R01', 'E147-R01']),
    targetResidualId: 'E148-R01',
    disposition: 'static-transformed-runtime-carried-open',
    summary:
      'Static rotation/loader composition recovered; runtime mount parent and final original rendering remain open.',
  }),
  Object.freeze({
    sourceResidualIds: Object.freeze(['E142-R07', 'E144-R02', 'E147-R02']),
    targetResidualId: 'E148-R02',
    disposition: 'static-raw-writer-recovered-runtime-carried-open',
    summary:
      'Type7 raw writer and no-terrain branch are static facts; final output matrix, pivot, GPU and collision remain open.',
  }),
  Object.freeze({
    sourceResidualIds: Object.freeze(['E142-R02', 'E147-R02']),
    targetResidualId: 'E148-R03',
    disposition: 'static-join-recovered-semantics-carried-open',
    summary:
      'Bridge instances and collision templates join exactly; structural labels and authoritative runtime collision remain null/open.',
  }),
  Object.freeze({
    sourceResidualIds: Object.freeze(['E142-R03', 'E144-R03', 'E147-R03']),
    targetResidualId: 'E148-R04',
    disposition: 'static-reproduction-carried-open',
    summary:
      'Mismatch/delta populations reproduce statically; visible-defect arbitration and any relocation remain open.',
  }),
  Object.freeze({
    sourceResidualIds: Object.freeze(['E144-R06', 'E147-R06']),
    targetResidualId: 'E148-R05',
    disposition: 'static-archive-only-runtime-carried-open',
    summary:
      'Server raw terrain and bilinear sampling are pinned for six mapped zones; client runtime parity remains unproved.',
  }),
]);
const OUT_OF_SCOPE_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E142-R04',
    disposition: 'untouched-out-of-scope',
    note: 'NPC spawn/radius-zero runtime semantics are outside E148 six-zone static closure.',
  }),
  Object.freeze({
    id: 'E142-R05',
    disposition: 'untouched-out-of-scope',
    note: 'Patrol node/update semantics are outside E148.',
  }),
  Object.freeze({
    id: 'E142-R06',
    disposition: 'untouched-out-of-scope',
    note: 'Raw TOB out-of-bounds/unresolved exceptions remain outside the mapped 12,873 population.',
  }),
  Object.freeze({
    id: 'E142-R08',
    disposition: 'untouched-out-of-scope',
    note: 'Eleven active interior scenes are owned by E144/E147 and intentionally excluded here.',
  }),
  Object.freeze({
    id: 'E144-R04',
    disposition: 'untouched-out-of-scope',
    note: 'Active-interior NPC null comparisons are not re-adjudicated.',
  }),
  Object.freeze({
    id: 'E144-R05',
    disposition: 'untouched-out-of-scope',
    note: 'Active-interior NPC and patrol runtime semantics are untouched.',
  }),
  Object.freeze({
    id: 'E144-R07',
    disposition: 'untouched-out-of-scope',
    note: 'Alias/shadow/interior historical loader routes remain owned by prior evidence.',
  }),
  Object.freeze({
    id: 'E144-R08',
    disposition: 'untouched-out-of-scope',
    note: 'Fixed-frame screenshots and historical sequence evidence remain untouched.',
  }),
]);

const FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E148-F01',
    summary:
      'The pinned 4,337,664-byte client binary exposes 16 byte-exact transform/loader spans; complete linear x86 decoding covers every byte and yields 176 direct E8 rel32 calls, alongside the 0x008c0d24 float32 PI initializer and exact startup _initterm ordering.',
  }),
  Object.freeze({
    id: 'E148-F02',
    summary:
      'FUN_00582f90 and type7 FUN_005749f0 write raw XYZ/elevation; complete direct-call scans of the 16 pinned spans contain zero direct target 0x00581850, without claiming indirect or transitive closure. FUN_005b7c90 implements S_l*S_p, R_p*R_l and R_p*T_l*S_p+T_p when a parent exists.',
  }),
  Object.freeze({
    id: 'E148-F03',
    summary:
      'The current WebGL rotation exchange and scaled Y ground-offset formula pass eight rotation and four matrix fixtures, giving exact static parity between recovered client rotation semantics and shipped Web policy.',
  }),
  Object.freeze({
    id: 'E148-F04',
    summary:
      'All 12,873 mapped records across six zones match raw TOB coordinates, type/id/flags and sourceRaw bits with six layer/zone totals and 39 TOB files accounting for 14,455 records.',
  }),
  Object.freeze({
    id: 'E148-F05',
    summary:
      'The 11,775 scatter/vegetation terrain deltas reproduce E142 exactly: 547 within 0.0005, 3,233 above 10, max 313.9696 at 199:s:z102:383.',
  }),
  Object.freeze({
    id: 'E148-F06',
    summary:
      'All 4,558 mismatch candidates reconstruct from archive coordinates and 277 decoded mesh assets with zero field/trigger mismatches: 3,675 terrain-anchored, 883 source-elevation, 80 floating, 3,986 penetration, 3,235 uneven and 52 bridge.',
  }),
  Object.freeze({
    id: 'E148-F07',
    summary:
      'All 52 bridge candidates join to 25 render/collision assets and 12,339 collision instances; all 25 templates independently recompute from original building.grs NIF bytes with 350/350 reconciliation fields equal. Classified 5,426 = usable 5,115 (all effective propagate 2|2, marker=false, flags 132=17/133=5,098) + skipped 311 (all 2|4, marker=true, flags 132=299/133=12); overall flags are 132=316/133=5,110.',
  }),
  Object.freeze({
    id: 'E148-F08',
    summary:
      'Raw-NIF recomputation and usable/skipped/classified scope reconciliation add no residual; bridge deck/pier/approach-slab labels remain null, collision remains candidate-only, and all runtime/product-policy boundaries stay open with zero product or shared-ledger mutation.',
  }),
]);
const DECISIONS = Object.freeze([
  Object.freeze({
    id: 'E148-D01',
    area: 'original-loader-authority',
    decision:
      'Treat recovered client rotation, startup PI initialization and raw XYZ/elevation writer behavior as A-static authority, while keeping mount parent and original runtime rendering explicitly open.',
  }),
  Object.freeze({
    id: 'E148-D02',
    area: 'web-policy-separation',
    decision:
      'Reproduce shipped terrain anchoring and groundOffset faithfully but do not equate shipped policy with original loader behavior or authorize product relocation.',
  }),
  Object.freeze({
    id: 'E148-D03',
    area: 'bridge-semantic-honesty',
    decision:
      'Classify the 52 candidates only through the pinned name rule; keep deck, pier and approach-slab labels null and do not promote names or typo ancestors into semantics.',
  }),
  Object.freeze({
    id: 'E148-D04',
    area: 'collision-gate',
    decision:
      'Distinguish collision scopes precisely: all 5,115 usable shapes have effective propagate=2 and nocollisionMarker=false; all 311 skipped shapes retain raw m_ePropagate=2 but gain effectivePropagate=4/nocollisionMarker=true. Bit0 app-cull is not a collision gate, and every aggregate names its usable, skipped or classified scope.',
  }),
  Object.freeze({
    id: 'E148-D05',
    area: 'terrain-authority-boundary',
    decision:
      'Use pinned server raw heights plus bilinear interpolation for independent static delta checks; make no client runtime terrain parity claim.',
  }),
  Object.freeze({
    id: 'E148-D06',
    area: 'residual-disposition',
    decision:
      'Carry runtime/semantic gaps as E148-R01..R05 with explicit prior mappings and leave NPC/patrol/interior/screenshot residuals untouched and out of scope.',
  }),
]);
const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E148-I01',
    area: 'binary-and-input-pinning',
    requirement:
      'Pin eight core inputs (including original building.grs), 12 terrain raw files and 14 workspace sources; byte-check complete 16-span linear x86 decoding and 176 direct calls, anchors, startup chain, rotation formulas and terrain sampler.',
    residualIds: Object.freeze(['E148-R01', 'E148-R02', 'E148-R05']),
  }),
  Object.freeze({
    id: 'E148-I02',
    area: 'six-zone-mapping',
    requirement:
      'Reconstruct all 12,873 environment/vegetation/scatter rows from layout archives and bit-compare every source raw field, type, id and flag against 39 TOB files.',
    residualIds: Object.freeze(['E148-R04']),
  }),
  Object.freeze({
    id: 'E148-I03',
    area: 'candidate-and-delta-reproduction',
    requirement:
      'Independently recompute all 4,558 candidate support-band geometries, triggers, policy split, terrain deltas and layer/asset summaries with no unexplained mismatch.',
    residualIds: Object.freeze(['E148-R04']),
  }),
  Object.freeze({
    id: 'E148-I04',
    area: 'bridge-and-collision-join',
    requirement:
      'Join 52 bridge candidates to 12,339 collision instances and 25 templates; independently decode original building.grs NIFs, reconcile 25x14 template fields and pin usable, skipped and classified shapes, flags, propagate/marker scopes and ancestor-path categories while keeping semantic labels null.',
    residualIds: Object.freeze(['E148-R03']),
  }),
  Object.freeze({
    id: 'E148-I05',
    area: 'deterministic-serialization-and-readback',
    requirement:
      'Serialize six deterministic JSON artifacts with pre-serialization frozen ledger, self-excluding manifest, byte-exact no-arg readback and strict missing/extra/tamper/directory/junction rejection.',
    residualIds: Object.freeze([
      'E148-R01', 'E148-R02', 'E148-R03', 'E148-R04', 'E148-R05',
    ]),
  }),
]);

assertEqual('residuals.count', RESIDUAL_CATALOG.length, 5);
assertJsonEqual(
  'residuals.exactIds',
  RESIDUAL_CATALOG.map((entry) => entry.id),
  ['E148-R01', 'E148-R02', 'E148-R03', 'E148-R04', 'E148-R05'],
);
assertEqual(
  'residuals.allOpen',
  RESIDUAL_CATALOG.every((entry) => entry.status === 'open'),
  true,
);
assertJsonEqual(
  'residuals.mappingTargets',
  RESIDUAL_MAPPING.map((entry) => entry.targetResidualId),
  RESIDUAL_CATALOG.map((entry) => entry.id),
);
assertEqual(
  'residuals.outOfScopeUntouched',
  OUT_OF_SCOPE_RESIDUALS.every((entry) => (
    entry.disposition === 'untouched-out-of-scope'
  )),
  true,
);
assertEqual('findings.count', FINDINGS.length, 8);
assertEqual('decisions.count', DECISIONS.length, 6);
assertEqual('implementationRequirements.count', IMPLEMENTATION_REQUIREMENTS.length, 5);

const preSerializationAssertions = assertions.map((entry) => ({ ...entry }));
const preSerializationAssertionSummary = assertionSummary();
assertEqual('preSerialization.assertionSummary.total', preSerializationAssertionSummary.total, assertions.length);
assertEqual('preSerialization.assertionSummary.failed', preSerializationAssertionSummary.failed, 0);

function documentBase(schema) {
  return {
    schema,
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
}

const outputRelativeNames = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => [
    fileName,
    `${outputDirectoryRelative}/${fileName}`,
  ]),
);
const artifactIndex = {
  acceptanceContract: outputRelativeNames['acceptance-contract.json'],
  bridgeSemanticsMatrix: outputRelativeNames['bridge-semantics-matrix.json'],
  evidence: outputRelativeNames['evidence.json'],
  manifest: outputRelativeNames['manifest.json'],
  mismatchStepMappingMatrix:
    outputRelativeNames['mismatch-step-mapping-matrix.json'],
  originalTransformElevationContract:
    outputRelativeNames['original-transform-elevation-contract.json'],
};

const binaryEvidence = {
  identity: {
    logicalPath: frozenInputs.originalBinary.logicalPath,
    bytes: frozenInputs.originalBinary.bytes,
    sha256: frozenInputs.originalBinary.sha256,
  },
  pe: {
    peOffset: hexByte(peOffset, 8),
    machine: '0x014c',
    sectionCount: 5,
    optionalHeaderSize: '0x00e0',
    optionalMagic: '0x010b',
    entryRva: '0x00195bd0',
    entryVa: '0x00595bd0',
    imageBase: '0x00400000',
  },
  dataSection: {
    name: '.data',
    virtualAddress: hexByte(dataSection.virtualAddress, 8),
    virtualSize: hexByte(dataSection.virtualSize, 8),
    virtualEnd: hexByte(dataSection.virtualEnd, 8),
    rawPointer: hexByte(dataSection.rawPointer, 8),
    rawSize: hexByte(dataSection.rawSize, 8),
    rawEnd: hexByte(dataSection.rawEnd, 8),
  },
  functionSpans: functionSpanEvidence,
  anchors: binaryAnchors,
  selectedDirectCallEvidence,
  spanDirectCallScan,
  startup: startupEvidence,
  previousEnvelope: {
    startVa: '0x00582f90',
    endInclusiveVa: '0x0058321f',
    bytes: previousEnvelope.length,
    sha256: sha256(previousEnvelope),
  },
  trailingEnvelope: {
    startVa: '0x005831ff',
    endInclusiveVa: '0x0058321f',
    bytes: trailingEnvelope.length,
    sha256: sha256(trailingEnvelope),
    firstByte: hexByte(trailingEnvelope[0], 2),
    retByte: hexByte(trailingEnvelope[24], 2),
    lastByte: hexByte(trailingEnvelope.at(-1), 2),
    alignmentPaddingBytes: 8,
  },
};
const transformEvidence = {
  originalLoaderContract,
  webglImplementation: {
    rotationSourceAnchor: 'anchor.worldRenderer.webglRotation',
    axisExchangeSourceAnchor: 'anchor.worldRenderer.webglAxisExchange',
    groundOffsetSourceAnchor: 'anchor.worldRenderer.groundOffset',
    matrixYSourceAnchor: 'anchor.worldRenderer.matrixY',
    axisExchangeOrder: [0, 6, 3, 2, 8, 5, 1, 7, 4],
    environmentGroundOffsetFormula:
      '-min(R[1]*bounds.min[0],R[1]*bounds.max[0]) - min(R[4]*bounds.min[1],R[4]*bounds.max[1]) - min(R[7]*bounds.min[2],R[7]*bounds.max[2])',
    modelMatrixTranslation:
      '[x, elevation + (anchorToTerrain ? groundOffset*effectiveScale : 0), y]',
  },
  rotationFixtures,
  groundOffsetFixtures,
};

const mappedTerrainZoneRows = MAPPED_ZONE_IDS.map((zoneId) => {
  const terrain = terrainByZone.get(zoneId);
  return {
    zoneId,
    label: terrain.label ?? null,
    width: terrain.width,
    height: terrain.height,
    mapWidth: terrain.mapWidth,
    mapHeight: terrain.mapHeight,
    heightFile: terrain.heightFile,
    rawWidth: terrain.width + 1,
    rawHeight: terrain.height + 1,
    rawSampleCount: (terrain.width + 1) * (terrain.height + 1),
    samplerFormula:
      'flip raw rows, bilinear interpolate uint16 heights, decode (raw-10000)/20',
  };
});
const originalTransformElevationContractDocument = {
  ...documentBase(
    'gayax.e148.original-transform-elevation-contract.v1',
  ),
  artifact: 'gayax-e148-original-transform-elevation-contract',
  scope:
    'Static recovery of client PE transform/loader spans and startup PI initialization, parity with shipped Web rotation/groundOffset, and pinned six-zone server bilinear terrain sampling; no original-runtime render or relocation claim.',
  readonlyBoundary: READONLY_BOUNDARY,
  binaryEvidence,
  transformEvidence,
  terrainContract: {
    metadataIdentity: {
      logicalPath: frozenInputs.terrainMetadata.logicalPath,
      bytes: frozenInputs.terrainMetadata.bytes,
      sha256: frozenInputs.terrainMetadata.sha256,
    },
    rawFiles: terrainRawInputs,
    zones: mappedTerrainZoneRows,
    policy: {
      staticArchiveAuthority: true,
      clientRuntimeParityProven: false,
      terrainRelocationApproved: false,
      bilinearFormula: 'z=(bilinear(uint16LE heights, flipped Y)-10000)/20',
    },
  },
  sourceAnchors,
  conclusions: {
    ordinaryLoaderSamplesTerrain: false,
    type7LoaderSamplesTerrain: false,
    clientRotationAndWebglParity: true,
    webTerrainAnchoringIsOriginalBehavior: false,
    productChangesAuthorized: false,
  },
};

const mismatchStepMappingMatrixDocument = {
  ...documentBase('gayax.e148.mismatch-step-mapping-matrix.v1'),
  artifact: 'gayax-e148-mismatch-step-mapping-matrix',
  scope:
    'Independent 12,873-row source-to-Web mapping, 39-file raw TOB equivalence, six-zone terrain parity, 4,558 candidate support-band recomputation, trigger/policy matrices and collision-instance join; all runtime and relocation decisions remain open.',
  readonlyBoundary: READONLY_BOUNDARY,
  mappingContract: {
    rawFields: [...RAW_FIELDS],
    sourceRawResolution:
      'sourceRaw for converted type7, otherwise raw; each field is bit-compared against the raw 32-byte TOB record',
    coordinateFormulas: {
      serverWorldX: 'clientWorldX / 20',
      serverWorldY: 'clientWorldY / 20',
      elevationWorld: 'elevation / 20',
      x: 'serverWorldX - modernBounds.minX',
      y: 'serverWorldY - modernBounds.minY',
      yawRadians: 'transformA',
      scale: 'resolved transformB magnitude; type7 uses UseRealTree=false ftol scale lookup',
    },
    type7Conversion: {
      config: 'UseRealTree=false',
      sourceType: 7,
      records: 3_488,
      sourceRawPreserved: true,
      note:
        'Mapped id and transformB may change through conversion, while all six source raw fields remain identical to TOB.',
    },
    totals: mappingSummary,
  },
  mappingRows,
  candidateContract: {
    population:
      'RF-W027 compact mismatch candidates, independently recomputed from archive coordinates and decoded mesh vertices',
    gapFormula: 'gap = meshWorldY - bilinearTerrainZ(meshWorldX, meshWorldZ)',
    supportBandFraction: 0.05,
    supportBandRule:
      'support vertices satisfy worldY <= worldMinY + (worldMaxY-worldMinY)*0.05 + 1e-6',
    gapThreshold: 3,
    triggerRules: {
      supportFloating: 'supportGapMin > 3',
      terrainPenetration: 'supportGapMin < -3',
      unevenSupport: 'supportGapRange > 6 and supportGapMax > 3',
      mismatch:
        'supportFloating || terrainPenetration || unevenSupport',
      bridgeCandidate:
        'assetClass === bridge && mismatch',
    },
    placementPolicies: {
      terrainAnchored:
        'vegetation/scatter elevation=origin terrain Z; matrix Y adds groundOffset*effectiveScale',
      sourceElevation:
        'environment elevation=TOB elevationWorld; groundOffset=0',
    },
    comparison: {
      exactFieldMismatchCount: candidateExactFieldMismatches.length,
      numericComparisonCount: candidateNumericComparisonCount,
      exactNumericMismatchCount: candidateNumericMismatches.length,
      toleranceMismatchCount: candidateToleranceMismatches.length,
      tolerance: W027_ROUNDING_TOLERANCE,
      maxGeometryDifference: round(maxCandidateGeometryDifference, 8),
      exactFieldMismatches: candidateExactFieldMismatches,
      numericMismatches: candidateNumericMismatches,
      toleranceMismatches: candidateToleranceMismatches,
    },
    evidenceGrade: 'A-static-input/B-inferred-policy/C-runtime-open',
  },
  candidateSummary,
  candidateAssets: candidateAssetRows,
  candidateRows: candidateRecomputeRows,
  terrainDelta: {
    fullMappedScatterVegetation: mappedTerrainDeltaSummary,
    byLayer: mappedTerrainDeltaByLayer,
    mismatchAnchored: candidateAnchoredTerrainDeltaSummary,
    mismatchSourceElevation: candidateSourceTerrainDeltaSummary,
    evidenceGrade: 'A-for-source-coordinate-delta/C-for-runtime-interpretation',
  },
  collisionJoin: collisionSummary,
  sourceAnchors,
};

const bridgeSemanticsMatrixDocument = {
  ...documentBase('gayax.e148.bridge-semantics-matrix.v1'),
  artifact: 'gayax-e148-bridge-semantics-matrix',
  scope:
    'Static join of 52 name-classified bridge candidates to 25 render/collision assets and all 12,339 candidate collision instances, with every bridge template independently recomputed from original building.grs NIF bytes; structural deck/pier/approach labels and runtime blocking semantics remain null/open.',
  readonlyBoundary: READONLY_BOUNDARY,
  bridgeContract: {
    classificationRule:
      'classifySceneAsset asset-id regex: bridge|titanbridge|viaduct|aqueduct|trestle token or titanbridge|titan-bottom substring',
    classificationEvidenceGrade: 'B-name-rule-only',
    candidateJoin:
      'The 52 W027 bridge candidates are exactly the environment instances whose asset IDs match the rule and whose reusable grounding mismatch triggers bridgeCandidate.',
    semanticLabelContract: {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
      explanation:
        'Bridge identity is recorded only at the asset-class level; no deck, pier or approach-slab subpart label was inferred from names, ancestor tokens or shape bounds.',
    },
    collisionGateContract: {
      sourceModules: [
        workspaceSources.environmentMesh.logicalPath,
        workspaceSources.sceneCollision.logicalPath,
      ],
      rules: [
        'NiTriBasedGeom candidates use m_ePropagate bits 1-3; propagate=4 is skipped',
        'NiStringExtraData nocollision maps to propagate=4 skip reason nif-propagate-4-nocollision',
        'm_bAppCulled bit0 is render visibility metadata and is not a collision gate',
        'collision bundle remains candidate-diagnostic-only with authoritativeBlockingApplied=false',
      ],
      scopeContract: {
        classifiedShapes:
          'usable shapes plus skipped shapes; both scopes feed collisionAll shape, effective-propagate, raw-propagate and nocollision-marker distributions',
        usableShapes:
          'template.shapes only; propagate=2 and nocollisionMarker=false assertions apply to this scope only',
        skippedShapes:
          'template.skippedShapes only; all 311 are m_ePropagate=2, effectivePropagate=4 and nocollisionMarker=true',
      },
      ancestorCategories:
        'Usable-shape counts preserve source spelling variants collision, collison and collsion; they are inventory categories, not structural bridge semantics.',
    },
    rawNifRecompute: bridgeRawNifRecompute,
  },
  summary: bridgeSummary,
  collisionJoin: collisionSummary,
  rawNifRecompute: bridgeRawNifRecompute,
  assets: bridgeAssetRows,
  instances: bridgeInstanceRows,
  sourceAnchors,
};

const coreInputBytes = sum(
  Object.values(frozenInputs).map((entry) => entry.bytes),
);
const terrainRawBytes = sum(terrainRawInputs.map((entry) => entry.bytes));
const workspaceSourceBytes = sum(
  Object.values(workspaceSources).map((entry) => entry.bytes),
);
const inputSummary = {
  primaryInputCount: Object.keys(frozenInputs).length,
  primaryInputBytes: coreInputBytes,
  terrainRawInputCount: terrainRawInputs.length,
  terrainRawBytes,
  workspaceSourceCount: Object.keys(workspaceSources).length,
  workspaceSourceBytes,
  sourceAnchorCount: sourceAnchors.length,
  totalPinnedInputBytes: coreInputBytes + terrainRawBytes,
  totalPinnedBytesIncludingSources:
    coreInputBytes + terrainRawBytes + workspaceSourceBytes,
};
const supplementalReadInventories = {
  tobDirectory: {
    directory: 'gayax-web/imports/gayax-client/map/tob',
    fileCount: tobFileNames.length,
    bytes: tobTotalBytes,
    recordCount: tobTotalRecords,
    aggregateSha256: tobAggregateSha256,
  },
  meshDirectory: {
    directory: 'gayax-web/imports/gayax-environment-assets/meshes',
    fileCount: meshFileNames.length,
    bytes: meshTotalBytes,
    aggregateSha256: sha256(Buffer.from(meshAggregateLines.join(''), 'utf8')),
    decodedCandidateAssetCount: candidateMeshCache.size,
  },
};
const fixedCounts = {
  mappingRows: mappingRows.length,
  mismatchCandidates: candidateRecomputeRows.length,
  candidateMeshAssets: candidateMeshCache.size,
  bridgeInstances: bridgeInstanceRows.length,
  bridgeAssets: bridgeAssetRows.length,
  bridgeRawNifEntries: bridgeRawNifAssetRows.length,
  bridgeRawNifFieldComparisons: bridgeTemplateFieldComparisonCount,
  collisionInstances: collisionInstances.length,
  collisionTemplates: Object.keys(sceneCollision.templates).length,
  sourceTypes: Object.keys(countBy(mappingRows, (row) => row.sourceType)).length,
  residuals: RESIDUAL_CATALOG.length,
};
const evidenceDocument = {
  ...documentBase('gayax.e148.evidence.v1'),
  artifact: 'gayax-e148-evidence',
  scope:
    'Frozen input identities, 30 current-source anchors, byte-exact client binary evidence, complete span-level direct-call scan, Web rotation/groundOffset fixtures, six-zone mapping/candidate/delta reproduction, and raw-NIF independently recomputed bridge-collision join with explicit runtime-open residuals.',
  readonlyBoundary: READONLY_BOUNDARY,
  inputSummary,
  fixedCounts,
  summary: {
    preSerializationAssertionSummary,
    ...inputSummary,
    ...fixedCounts,
    staticOnly: true,
    runtimeClaim: false,
  },
  inputs: frozenInputs,
  terrainRawInputs,
  workspaceSources,
  sourceAnchors,
  supplementalReadInventories,
  binaryEvidence,
  transformEvidence,
  mappingSummary,
  candidateSummary,
  collisionSummary,
  bridgeSummary,
  rawNifRecompute: bridgeRawNifRecompute,
  artifactIndex,
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: OUT_OF_SCOPE_RESIDUALS,
  assertions: preSerializationAssertions,
};

const acceptanceCriteria = [
  {
    id: 'E148-AC01',
    passed: true,
    statement:
      'Eight core inputs, 12 terrain raws and 14 workspace sources match pinned bytes/SHA-256; all 30 source anchors pass.',
  },
  {
    id: 'E148-AC02',
    passed: true,
    statement:
      'Client binary, startup PI/BSS chain, 16 complete linearly decoded function spans, 176 direct calls in those spans, selected direct-call anchors and 32 byte anchors pass; no pinned span directly calls 0x00581850, without claiming indirect or transitive closure.',
  },
  {
    id: 'E148-AC03',
    passed: true,
    statement:
      'All 12,873 mapped rows, 39 TOB files, 14,455 raw records, sourceRaw fields, type/id/flags and coordinates match with zero mismatch.',
  },
  {
    id: 'E148-AC04',
    passed: true,
    statement:
      'All 4,558 mismatch candidates reconstruct with zero exact-field/trigger mismatch, expected 3,675/883 policy split, trigger counts, combinations and E142 terrain deltas.',
  },
  {
    id: 'E148-AC05',
    passed: true,
    statement:
      'All 52 bridge candidates join to 25 render/collision assets and 12,339 collision instances; all 25 templates independently recompute from original building.grs NIFs across 350 field comparisons with zero mismatch, and usable/skipped/classified collision scopes match.',
  },
  {
    id: 'E148-AC06',
    passed: true,
    statement:
      'Deck/pier/approach labels remain null, runtime and relocation residuals remain open, and no product/shared-ledger/Git write occurs.',
  },
  {
    id: 'E148-AC07',
    passed: true,
    statement:
      'Exactly six deterministic JSON artifacts serialize with frozen shared ledger, self-excluding manifest, no manifest hash leakage and byte-exact strict readback.',
  },
];
const acceptanceContractDocument = {
  ...documentBase('gayax.e148.acceptance-contract.v1'),
  artifact: 'gayax-e148-acceptance-contract',
  scope:
    'Static acceptance contract for six-zone original transform/elevation recovery and bridge/collision semantics closure; runtime rendering, collision blocking and relocation remain open.',
  readonlyBoundary: READONLY_BOUNDARY,
  artifactIndex,
  inputSummary,
  fixedCounts,
  acceptanceCriteria,
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: OUT_OF_SCOPE_RESIDUALS,
  linkedArtifacts: {
    originalTransformElevationContract:
      'original-transform-elevation-contract.json',
    mismatchStepMappingMatrix: 'mismatch-step-mapping-matrix.json',
    bridgeSemanticsMatrix: 'bridge-semantics-matrix.json',
    evidence: 'evidence.json',
    manifest: 'manifest.json',
  },
};

const computedTexts = new Map();
computedTexts.set(
  'acceptance-contract.json',
  stableJson(acceptanceContractDocument),
);
computedTexts.set(
  'bridge-semantics-matrix.json',
  stableJson(bridgeSemanticsMatrixDocument),
);
computedTexts.set('evidence.json', stableJson(evidenceDocument));
computedTexts.set(
  'mismatch-step-mapping-matrix.json',
  stableJson(mismatchStepMappingMatrixDocument),
);
computedTexts.set(
  'original-transform-elevation-contract.json',
  stableJson(originalTransformElevationContractDocument),
);

const scriptIdentity = identityForText(
  fs.readFileSync(scriptPath, 'utf8'),
);
const helperRelativePath =
  'gayax-web/scripts/verify-e148-x86-direct-call-scan.mjs';
const helperPath = path.join(scriptDirectory, path.basename(helperRelativePath));
const helperIdentity = identityForText(fs.readFileSync(helperPath, 'utf8'));
const manifestOutputs = Object.fromEntries(
  nonManifestOutputNames.map((fileName) => [
    fileName,
    {
      path: outputRelativeNames[fileName],
      ...fileIdentityFromText(computedTexts.get(fileName)),
    },
  ]),
);

function fileIdentityFromText(text) {
  const identity = identityForText(text);
  return {
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const manifestDocument = {
  ...documentBase('gayax.e148.manifest.v1'),
  artifact: 'gayax-e148-manifest',
  scope:
    'Self-excluding manifest for the six deterministic E148 JSON artifacts, shared pre-serialization assertion ledger, pinned inputs, local scanner support file and report linkage.',
  readonlyBoundary: READONLY_BOUNDARY,
  generatedBy: scriptRelativePath,
  script: {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
  supportFiles: [{
    path: helperRelativePath,
    role: 'compact-x86-length-decoder-and-span-direct-call-scanner',
    bytes: helperIdentity.bytes,
    lines: helperIdentity.lines,
    sha256: helperIdentity.sha256,
  }],
  outputDirectory: outputDirectoryRelative,
  expectedFiles: [...OUTPUT_NAMES],
  selfExcluded: 'manifest.json',
  outputs: manifestOutputs,
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
  assertionLedger: 'acceptance-contract.json#/assertions',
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
  inputSummary,
  fixedCounts,
  inputs: frozenInputs,
  terrainRawInputs,
  workspaceSources,
  sourceAnchors,
  artifactIndex,
  residualSummary: RESIDUAL_CATALOG.map((entry) => ({
    id: entry.id,
    mapsFrom: entry.mapsFrom,
    status: entry.status,
    area: entry.area,
  })),
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: OUT_OF_SCOPE_RESIDUALS,
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
computedTexts.set('manifest.json', manifestText);

assertJsonEqual(
  'manifest.exactExpectedFiles',
  manifestDocument.expectedFiles,
  OUTPUT_NAMES,
);
assertEqual('manifest.selfExcluded', manifestDocument.selfExcluded, 'manifest.json');
assertEqual(
  'manifest.outputsExcludeSelf',
  !Object.hasOwn(manifestDocument.outputs, 'manifest.json'),
  true,
);
assertJsonEqual(
  'manifest.outputFileNames',
  Object.keys(manifestDocument.outputs).sort(),
  [...nonManifestOutputNames].sort(),
);
check(
  'manifest.noSelfHashFields',
  ['manifestHash', 'manifestSha256', 'selfHash', 'selfSha256']
    .every((key) => !Object.hasOwn(manifestDocument, key)),
  'manifest self-hash fields absent',
);
check(
  'manifest.nonManifestOutputsExcludeManifestHash',
  nonManifestOutputNames.every((fileName) => (
    !computedTexts.get(fileName).includes(manifestHash)
  )),
  manifestHash,
);
assertJsonEqual(
  'manifest.scriptIdentity',
  manifestDocument.script,
  {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
);
assertJsonEqual(
  'manifest.supportFileIdentities',
  manifestDocument.supportFiles,
  [{
    path: helperRelativePath,
    role: 'compact-x86-length-decoder-and-span-direct-call-scanner',
    bytes: helperIdentity.bytes,
    lines: helperIdentity.lines,
    sha256: helperIdentity.sha256,
  }],
);
assertJsonEqual(
  'manifest.assertionSummaryFrozen',
  manifestDocument.assertionSummary,
  preSerializationAssertionSummary,
);
check(
  'manifest.assertionLedgerFrozen',
  canonicalJson(manifestDocument.assertions)
    === canonicalJson(preSerializationAssertions),
  `${preSerializationAssertions.length} assertions`,
);
assertJsonEqual(
  'manifest.outputsMatchComputedTexts',
  manifestDocument.outputs,
  Object.fromEntries(nonManifestOutputNames.map((fileName) => [
    fileName,
    {
      path: outputRelativeNames[fileName],
      ...fileIdentityFromText(computedTexts.get(fileName)),
    },
  ])),
);

assertJsonEqual(
  'outputs.exactSet',
  [...computedTexts.keys()].sort(),
  OUTPUT_NAMES,
);
const expectedSchemas = {
  'acceptance-contract.json': 'gayax.e148.acceptance-contract.v1',
  'bridge-semantics-matrix.json': 'gayax.e148.bridge-semantics-matrix.v1',
  'evidence.json': 'gayax.e148.evidence.v1',
  'manifest.json': 'gayax.e148.manifest.v1',
  'mismatch-step-mapping-matrix.json':
    'gayax.e148.mismatch-step-mapping-matrix.v1',
  'original-transform-elevation-contract.json':
    'gayax.e148.original-transform-elevation-contract.v1',
};
for (const fileName of OUTPUT_NAMES) {
  const text = computedTexts.get(fileName);
  check(
    `outputs.stableJson.${fileName}`,
    stableJson(JSON.parse(text)) === text,
    fileName,
  );
  check(
    `outputs.noTrailingWhitespace.${fileName}`,
    !/[ \t]+$/mu.test(text),
    fileName,
  );
  check(
    `outputs.finalNewline.${fileName}`,
    text.endsWith('\n'),
    fileName,
  );
  const document = JSON.parse(text);
  assertEqual(`outputs.schema.${fileName}`, document.schema, expectedSchemas[fileName]);
  assertEqual(`outputs.schemaVersion.${fileName}`, document.schemaVersion, 1);
  assertEqual(`outputs.evidenceId.${fileName}`, document.evidenceId, 'E148');
  assertEqual(`outputs.round.${fileName}`, document.round, 112);
  assertEqual(`outputs.issue.${fileName}`, document.issue, 119);
  assertEqual(`outputs.date.${fileName}`, document.date, '2026-12-19');
  assertEqual(`outputs.routeKey.${fileName}`, document.routeKey, ROUND.routeKey);
  assertEqual(`outputs.status.${fileName}`, document.status, ROUND.status);
  assertEqual(`outputs.staticOnly.${fileName}`, document.staticOnly, true);
  assertEqual(`outputs.runtimeClaim.${fileName}`, document.runtimeClaim, false);
  assertEqual(`outputs.artifactsCount.${fileName}`, typeof document.artifact, 'string');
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

const onDiskAcceptance = JSON.parse(
  diskBuffers.get('acceptance-contract.json').toString('utf8'),
);
const onDiskEvidence = JSON.parse(
  diskBuffers.get('evidence.json').toString('utf8'),
);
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
  nonManifestOutputNames.every((fileName) => {
    const buffer = diskBuffers.get(fileName);
    const entry = onDiskManifest.outputs[fileName];
    return (
      entry.path === outputRelativeNames[fileName]
      && entry.bytes === buffer.length
      && entry.lines === lineCount(buffer.toString('utf8'))
      && entry.sha256 === sha256(buffer)
    );
  }),
  'manifest byte/line/path/sha256 identities match the five non-manifest files',
);
const diskManifestHash = sha256(diskBuffers.get('manifest.json'));
check(
  'readback.nonManifestFilesExcludeManifestHash',
  nonManifestOutputNames.every((fileName) => (
    !diskBuffers.get(fileName).toString('utf8').includes(diskManifestHash)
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
assertJsonEqual(
  'readback.manifestAssertionSummaryMatchesAcceptance',
  onDiskManifest.assertionSummary,
  onDiskAcceptance.assertionSummary,
);
check(
  'readback.manifestAssertionsMatchAcceptance',
  canonicalJson(onDiskManifest.assertions)
    === canonicalJson(onDiskAcceptance.assertions),
  'manifest and acceptance assertion ledgers match',
);
assertJsonEqual(
  'readback.manifestAssertionSummaryMatchesEvidence',
  onDiskManifest.assertionSummary,
  onDiskEvidence.summary.preSerializationAssertionSummary,
);
check(
  'readback.manifestAssertionsMatchEvidence',
  canonicalJson(onDiskManifest.assertions)
    === canonicalJson(onDiskEvidence.assertions),
  'manifest and evidence assertion ledgers match',
);
check(
  'readback.assertionLedgerUniqueIds',
  onDiskAcceptance.assertions.length
      === onDiskAcceptance.assertionSummary.total
    && new Set(
      onDiskAcceptance.assertions.map((entry) => entry.id),
    ).size === onDiskAcceptance.assertionSummary.total
    && onDiskAcceptance.assertionSummary.failed === 0,
  `${onDiskAcceptance.assertions.length} assertions`,
);
assertJsonEqual(
  'readback.acceptanceArtifactIndexMatches',
  onDiskAcceptance.artifactIndex,
  artifactIndex,
);
check(
  'readback.bridgeSemanticsNullsPreserved',
  JSON.parse(
    diskBuffers.get('bridge-semantics-matrix.json').toString('utf8'),
  ).summary.semanticLabels.deck === null,
  'bridge deck semantic remains null',
);
check(
  'readback.mappingRowsCountPreserved',
  JSON.parse(
    diskBuffers.get('mismatch-step-mapping-matrix.json').toString('utf8'),
  ).mappingRows.length === 12_873,
  '12,873 mapping rows',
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
  OUTPUT_NAMES.map((fileName) => [
    fileName,
    fileIdentityFromText(computedTexts.get(fileName)),
  ]),
);
const serializationReadyCounts = {
  ...fixedCounts,
  functionSpans: functionSpanEvidence.length,
  binaryAnchors: binaryAnchors.length,
  rotationFixtures: rotationFixtures.length,
  groundOffsetFixtures: groundOffsetFixtures.length,
  sourceAnchors: sourceAnchors.length,
  workspaceSources: Object.keys(workspaceSources).length,
  terrainRawFiles: terrainRawInputs.length,
  coreInputs: Object.keys(frozenInputs).length,
  assertionLedger: preSerializationAssertions.length,
};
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
  preSerializationAssertions: preSerializationAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
    directoryError: afterWrite.directoryError,
  },
  script: {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
  manifest: {
    bytes: identityForText(manifestText).bytes,
    lines: lineCount(manifestText),
    sha256: manifestHash,
  },
  files: outputIdentity,
  counts: serializationReadyCounts,
  residuals: RESIDUAL_CATALOG.map((entry) => ({
    id: entry.id,
    status: entry.status,
    area: entry.area,
  })),
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};

process.stdout.write(stableJson(result));
