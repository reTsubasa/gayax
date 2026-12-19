#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 104,
  evidenceId: 'E142',
  issue: 107,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-attribution-complete-runtime-open',
  title:
    'E142 17 active zone grounding, bridge, NPC and interpenetration candidate source-coordinate attribution static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const scriptRelativePath =
  'gayax-web/scripts/verify-e142-map-grounding-source-attribution.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e142-map-grounding-source-attribution';
const outputDirectory = process.env.GAYAX_E142_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E142_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e142-map-grounding-source-attribution',
  );
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-104-RR-06-RR-07-RR-02-E142-17ActiveZone建筑桥NPC接地与穿模候选源坐标归因静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'binary-source-geometry-contract.json',
  'environment-candidate-matrix.json',
  'evidence.json',
  'manifest.json',
  'zone-attribution-matrix.json',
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
  productSourceModified: false,
  resourceOrImportModified: false,
  sharedLedgerModified: false,
  heightPivotChangeApplied: false,
  note:
    'This verifier reads frozen files and current working-tree source, runs deterministic in-process checks, and writes only its dedicated output directory.',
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
const roundNullable = (value, digits = 6) => {
  if (value === null || value === undefined || value === '') return null;
  return round(value, digits);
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
const compareNumericText = (left, right) => (
  Number(left) - Number(right)
  || String(left).localeCompare(String(right), 'en')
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
          code: 'E142_READBACK_DIRECTORY_MISSING',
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
          code: 'E142_READBACK_INCOMPLETE',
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

const FROZEN_INPUT_SPECS = Object.freeze({
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  environmentArchive: {
    role: 'workspace-environment-scene-archive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  e131Evidence: {
    role: 'e131-grounding-evidence-baseline',
    logicalPath: 'gayax-web/output/reverse-e131-map-scene-grounding/evidence.json',
    bytes: 221_051,
    sha256: '15ac9c11b2f18e0366c4f18b2db7059f33352e64ced6b28315c6baa5a85b798d',
  },
  e131GroundingRootCause: {
    role: 'e131-grounding-root-cause-baseline',
    logicalPath:
      'gayax-web/output/reverse-e131-map-scene-grounding/grounding-root-cause.json',
    bytes: 166_322,
    sha256: '6bf8b82636a478161cda3d2c10971c866874e2f475c5b627d4b327332b7ed878',
  },
  e131Report: {
    role: 'e131-grounding-report-baseline',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-86-RR-06-RR-07-RR-02-E131-W019场景组装实例变换接地与室内接线静态闭环.md',
    bytes: 34_012,
    sha256: '71287a90a53669f2e145e7809accbb4e440ac4ab98b6378cf8d19c0561809bbb',
  },
  e88Evidence: {
    role: 'e88-map-object-join-evidence-correction-baseline',
    logicalPath: 'gayax-web/output/reverse-e88-map-object-join/evidence.json',
    bytes: 256_152,
    sha256: '1d91a8655e7cdae4af5d9318eb1fc9c2e1cb69badb760ec722bc3ccf8012c0f6',
  },
  e88Report: {
    role: 'e88-map-object-join-report-correction-baseline',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-36-RR-07-U06-E88-TObjects-ObjectSpawn-join与type4场景生命周期逆向.md',
    bytes: 26_221,
    sha256: '4f6e99c6109b412b3244669ff083ae49d4fece69ff025792ac3f62fcc1b4233c',
  },
  w027Report: {
    role: 'rf-w027-grounding-attribution-report',
    logicalPath: 'gayax-web/output/rf-w027-scene-grounding/report.json',
    bytes: 8_613_652,
    sha256: 'a5b2bde4d6bc977a16e812ae39dfa3d0182955d9810dbadf34835f925e207e51',
  },
  w027Manifest: {
    role: 'rf-w027-grounding-attribution-manifest',
    logicalPath: 'gayax-web/output/rf-w027-scene-grounding/manifest.json',
    bytes: 1_427,
    sha256: '18d39dac22e26180af286241d81ab6e1938536f82b2ca0bee37b347791fdbf2a',
  },
  w029Report: {
    role: 'rf-w029-browser-fixed-grounding-probe-report',
    logicalPath: 'gayax-web/output/rf-w029-grounding-browser-probe/report.json',
    bytes: 83_477,
    sha256: '834a1f8ffe32a04a80f96efbd01a79745a3edeb4e2a1beb16ae187ff86ff66c8',
  },
  w029Manifest: {
    role: 'rf-w029-browser-fixed-grounding-probe-manifest',
    logicalPath: 'gayax-web/output/rf-w029-grounding-browser-probe/manifest.json',
    bytes: 2_988,
    sha256: '114655717ccc7c03cfe8a6b28bfe6ccf87fd4909393288783a74d49bcdbdbbc4',
  },
  height199: {
    role: 'server-authored-terrain-height-zone-199',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height199.raw',
    bytes: 6_561_282,
    sha256: '64444fc179c5e05bed7a84bb7705e76c82265b1a4e2abe6aa6c2fd18cad99de1',
  },
  height299: {
    role: 'server-authored-terrain-height-zone-299',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height299.raw',
    bytes: 7_872_514,
    sha256: '4ca3dd51963ec822e74e7a856a2a38d0e6b9a489bdd79a7a2c0d3b8145a7e968',
  },
  height399: {
    role: 'server-authored-terrain-height-zone-399',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height399.raw',
    bytes: 6_561_282,
    sha256: '5c67eb0d5b5e59d3515df09b86dc47a5adeab922dc6d82c88c994a8d28ba96eb',
  },
  height410: {
    role: 'server-authored-terrain-height-zone-410',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height410.raw',
    bytes: 821_762,
    sha256: '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1',
  },
  height499: {
    role: 'server-authored-terrain-height-zone-499',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height499.raw',
    bytes: 18_034_434,
    sha256: '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e',
  },
  height599: {
    role: 'server-authored-terrain-height-zone-599',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height599.raw',
    bytes: 3_281_922,
    sha256: '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac',
  },
});

const SCREENSHOT_SPECS = Object.freeze({
  'zone199-spawn-building-overlap.png': {
    role: 'e142-w029-zone199-overlap-fixed-frame',
    bytes: 1_140_271,
    width: 1_440,
    height: 900,
    sha256: '9f27037f8fb590a6b6261d49b9a5c1667d141804fb30da96bd48f18e46cbcc41',
  },
  'zone199-bridge-ge-bridge05.png': {
    role: 'e142-w029-zone199-bridge-fixed-frame',
    bytes: 1_106_766,
    width: 1_440,
    height: 900,
    sha256: '2903200c96d61c9fd5be1f48baee8c9a4ca8b898c00c2f825c6759989a700704',
  },
  'zone199-npc-land-1991328.png': {
    role: 'e142-w029-zone199-land-npc-fixed-frame',
    bytes: 531_447,
    width: 1_440,
    height: 900,
    sha256: '84294b5d9d1f38ffb489c0355361d4c9e9d8c1a8f9eb6e31c7ebdd592ac5a3f0',
  },
  'zone199-npc-radius-zero-1991158.png': {
    role: 'e142-w029-zone199-radius-zero-npc-fixed-frame',
    bytes: 1_118_318,
    width: 1_440,
    height: 900,
    sha256: 'b896eec2c4af6713500dfb42668619d2b355f4674849e222380c29b01996e551',
  },
  'zone299-spawn-building-fence.png': {
    role: 'e142-w029-zone299-overlap-fixed-frame',
    bytes: 1_671_014,
    width: 1_440,
    height: 900,
    sha256: '1272c0bfe4be0d98cd9d28506e2b8a0ad15b551aaf0f4e96bb0475a359ffefc5',
  },
  'zone299-bridge-titanbridge02.png': {
    role: 'e142-w029-zone299-bridge-fixed-frame',
    bytes: 1_209_733,
    width: 1_440,
    height: 900,
    sha256: '27c82bd55e9d31155435370522363d83a275a64611e3fad230901c705f44e523',
  },
  'zone599-patrol-5990310.png': {
    role: 'e142-w029-zone599-patrol-fixed-frame',
    bytes: 793_141,
    width: 1_440,
    height: 900,
    sha256: 'd5f4d7eb850eb0a9f0438b12b6a40e427c6076c3ce55ce88e07e21720f81d59f',
  },
});

const WORKSPACE_SOURCE_SPECS = Object.freeze({
  mapZoneAuthority: {
    role: 'active17-zone-authority-model',
    path: 'gayax-web/src/map-zone-authority.js',
  },
  environmentLayout: {
    role: 'environment-and-scatter-layout-coordinate-contract',
    path: 'gayax-web/src/environment-layout.js',
  },
  vegetationLayout: {
    role: 'type7-vegetation-conversion-and-coordinate-contract',
    path: 'gayax-web/src/vegetation-layout.js',
  },
  environmentMesh: {
    role: 'mesh-pivot-normalization-contract',
    path: 'gayax-web/src/environment-mesh.js',
  },
  environmentAssets: {
    role: 'runtime-scene-layout-reader',
    path: 'gayax-web/src/environment-assets.js',
  },
  environmentImporter: {
    role: 'environment-mesh-normalization-policy-importer',
    path: 'gayax-web/scripts/import-gayax-environment.js',
  },
  sceneGroundingQa: {
    role: 'grounding-candidate-auditor-and-anchor-policy',
    path: 'gayax-web/src/scene-grounding-qa.js',
  },
  sceneGroundingAttributionQa: {
    role: 'npc-policy-and-grounding-attribution-auditor',
    path: 'gayax-web/src/scene-grounding-attribution-qa.js',
  },
  terrain: {
    role: 'terrain-layout-reader',
    path: 'gayax-web/src/terrain.js',
  },
  terrainHeight: {
    role: 'authoritative-bilinear-terrain-height-sampler',
    path: 'gayax-web/src/terrain-height.js',
  },
  worldRenderer: {
    role: 'runtime-scene-transform-and-render-anchor-policy',
    path: 'gayax-web/public/world-renderer.js',
  },
});

const frozenInputs = {};
const frozenBuffers = {};
for (const [key, spec] of Object.entries(FROZEN_INPUT_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.logicalPath);
  check(`input.${key}.exists`, fs.existsSync(absolutePath), spec.logicalPath);
  const buffer = fs.readFileSync(absolutePath);
  frozenBuffers[key] = buffer;
  const actualSha256 = sha256(buffer);
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, actualSha256, spec.sha256);
  frozenInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: actualSha256,
  };
}

function parsePngIdentity(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
    throw new Error('invalid PNG signature');
  }
  if (buffer.subarray(12, 16).toString('latin1') !== 'IHDR') {
    throw new Error('PNG IHDR missing');
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

const screenshotArtifacts = {};
for (const [fileName, spec] of Object.entries(SCREENSHOT_SPECS)) {
  const logicalPath =
    `gayax-web/output/rf-w029-grounding-browser-probe/${fileName}`;
  const buffer = fs.readFileSync(path.join(repoRoot, logicalPath));
  const actualSha256 = sha256(buffer);
  const png = parsePngIdentity(buffer);
  assertEqual(`w029.screenshot.${fileName}.bytes`, buffer.length, spec.bytes);
  assertEqual(`w029.screenshot.${fileName}.sha256`, actualSha256, spec.sha256);
  assertJsonEqual(
    `w029.screenshot.${fileName}.dimensions`,
    png,
    { width: spec.width, height: spec.height },
  );
  screenshotArtifacts[fileName] = {
    role: spec.role,
    logicalPath,
    bytes: buffer.length,
    width: png.width,
    height: png.height,
    sha256: actualSha256,
  };
}

const workspaceSources = {};
const workspaceTexts = {};
for (const [key, spec] of Object.entries(WORKSPACE_SOURCE_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.path);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  workspaceTexts[key] = text;
  check(`workspace.${key}.nonempty`, buffer.length > 0, `${buffer.length} bytes`);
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

function sourceAnchor(assertionId, sourceKey, pattern, label) {
  const text = workspaceTexts[sourceKey];
  const match = pattern.exec(text);
  if (!match) {
    check(assertionId, false, `${label}: pattern not found in ${sourceKey}`);
    return null;
  }
  const start = match.index;
  const end = start + match[0].length;
  const lineStart = text.slice(0, start).split('\n').length;
  const lineEnd = text.slice(0, end).split('\n').length;
  const excerpt = match[0]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join(' ')
    .slice(0, 260);
  check(assertionId, true, `${workspaceSources[sourceKey].path}:${lineStart}`);
  return {
    id: assertionId,
    source: workspaceSources[sourceKey].path,
    label,
    lineStart,
    lineEnd,
    excerpt,
    matchedByteLength: Buffer.byteLength(match[0], 'utf8'),
    passed: true,
  };
}

const sourceAnchors = [
  sourceAnchor(
    'anchor.active17',
    'mapZoneAuthority',
    /export const ACTIVE_ZONE_IDS = Object\.freeze\(\[[\s\S]*?\]\);/,
    'active17 runtime zone inventory',
  ),
  sourceAnchor(
    'anchor.parent5',
    'mapZoneAuthority',
    /export const PARENT_ZONE_IDS = Object\.freeze\([\s\S]*?\);/,
    'five active parent worlds',
  ),
  sourceAnchor(
    'anchor.zoneAuthorityModel',
    'mapZoneAuthority',
    /export function getZoneAuthorityModel\(\) \{/,
    'zone authority model export',
  ),
  sourceAnchor(
    'anchor.environmentElevationFormula',
    'environmentLayout',
    /elevationWorld:\s*'elevation \/ 20',/,
    'TOB elevation divided by 20',
  ),
  sourceAnchor(
    'anchor.scatterElevationPolicy',
    'environmentLayout',
    /placementStatus:\s*\{[\s\S]{0,300}?elevationAuthoritative:\s*false,[\s\S]{0,120}?terrainAnchoringRecommended:\s*true,/,
    'scatter source elevation is non-authoritative and terrain anchoring is recommended',
  ),
  sourceAnchor(
    'anchor.vegetationType7Conversion',
    'vegetationLayout',
    /export function convertType7Record\([\s\S]*?\) \{/,
    'type7 vegetation conversion entry',
  ),
  sourceAnchor(
    'anchor.vegetationElevationFormula',
    'vegetationLayout',
    /elevationWorld:\s*'elevation \/ 20',/,
    'vegetation source elevation divided by 20',
  ),
  sourceAnchor(
    'anchor.meshPreserveOrigin',
    'environmentMesh',
    /normalizationPolicy === 'preserve-origin'\) \{\s*normalizationTranslation = \[0, 0, 0\];/,
    'preserve-origin keeps source pivot',
  ),
  sourceAnchor(
    'anchor.meshBottomYNormalization',
    'environmentMesh',
    /normalizationPolicy === 'preserve-xz-bottom-y'\) \{\s*normalizationTranslation = \[0, -sourceBounds\.min\[1\], 0\];/,
    'bottom-Y normalization used by non-building/direct rules',
  ),
  sourceAnchor(
    'anchor.sceneRecordCoordinates',
    'environmentAssets',
    /x:\s*coordinate\.modernLocalX,\s*y:\s*coordinate\.modernLocalY,\s*elevationWorld:\s*coordinate\.elevationWorld,/,
    'scene record maps modern local origin and source elevation',
  ),
  sourceAnchor(
    'anchor.importerDirectBuildingPreserveOrigin',
    'environmentImporter',
    /const normalizationPolicy = role === 'model'[\s\S]{0,180}?'preserve-origin'[\s\S]{0,80}?'preserve-xz-bottom-y';/,
    'importer keeps source pivot for direct building models',
  ),
  sourceAnchor(
    'anchor.qaAnchorToTerrainLayerRule',
    'sceneGroundingQa',
    /const anchorToTerrain = layer === 'scatter' \|\| layer === 'vegetation';/,
    'QA forces terrain anchor for scatter and vegetation',
  ),
  sourceAnchor(
    'anchor.qaElevationChoice',
    'sceneGroundingQa',
    /const elevation = anchorToTerrain \|\| !hasSourceElevation\s*\?\s*terrainOrigin\.z\s*:\s*sourceElevation;/,
    'QA chooses terrain Z for anchored or missing source elevation',
  ),
  sourceAnchor(
    'anchor.qaPlacementFlags',
    'sceneGroundingQa',
    /terrainAnchored:\s*anchorToTerrain,\s*elevationAuthoritative:\s*!anchorToTerrain && hasSourceElevation,/,
    'QA records terrain/source authority flags',
  ),
  sourceAnchor(
    'anchor.attributionSpawnPolicy',
    'sceneGroundingAttributionQa',
    /export function classifySpawnGroupPolicy\(group,/,
    'NPC spawn policy classifier export',
  ),
  sourceAnchor(
    'anchor.worldRendererPlacementDefault',
    'worldRenderer',
    /export function resolveEnvironmentPlacement\([\s\S]{0,260}?anchorToTerrain = false,/,
    'environment placement defaults to source elevation',
  ),
  sourceAnchor(
    'anchor.worldRendererMatrixDefault',
    'worldRenderer',
    /export function buildEnvironmentModelMatrix\([\s\S]{0,260}?anchorToTerrain = false,/,
    'environment matrix builder defaults to source elevation',
  ),
  sourceAnchor(
    'anchor.worldRendererGroundOffset',
    'worldRenderer',
    /groundOffset:\s*anchorToTerrain\s*\?\s*environmentGroundOffset\(/,
    'ground offset is applied only when terrain anchored',
  ),
  sourceAnchor(
    'anchor.worldRendererMatrixY',
    'worldRenderer',
    /y \+ placement\.groundOffset \* placement\.scale,/,
    'matrix Y includes scaled ground offset',
  ),
  sourceAnchor(
    'anchor.worldRendererAuthoritativeElevation',
    'worldRenderer',
    /const elevation = anchorToTerrain\s*\?\s*sampleTerrainHeight\(x, y\)\s*:\s*sceneRecordAuthoritativeElevation\(record\)\s*\?\?\s*sampleTerrainHeight\(x, y\);/,
    'draw paths use source elevation unless anchored',
  ),
  sourceAnchor(
    'anchor.worldRendererVegetationAnchor',
    'worldRenderer',
    /maxInstances:\s*VEGETATION_MAX_INSTANCES,[\s\S]{0,800}?anchorToTerrain:\s*true,/,
    'vegetation draw forces terrain anchor',
  ),
  sourceAnchor(
    'anchor.worldRendererScatterAnchor',
    'worldRenderer',
    /maxInstances:\s*SCATTER_MAX_INSTANCES,[\s\S]{0,800}?anchorToTerrain:\s*true,/,
    'scatter draw forces terrain anchor',
  ),
  sourceAnchor(
    'anchor.terrainSamplerExport',
    'terrainHeight',
    /export function getTerrainHeightSampler\(terrain\) \{/,
    'authoritative terrain height sampler',
  ),
];

const {
  ACTIVE_ZONE_IDS,
  PARENT_ZONE_IDS,
  getZoneAuthorityModel,
} = await import('../src/map-zone-authority.js');
const {
  MODERN_ZONE_COMPOSITIONS,
} = await import('../src/environment-layout.js');
const {
  getEnvironmentAssetArchive,
  getEnvironmentMeshPackage,
} = await import('../src/environment-assets.js');
const {
  auditEnvironmentGrounding,
  auditNpcGrounding,
  auditPatrolGrounding,
} = await import('../src/scene-grounding-qa.js');
const {
  classifySpawnGroupPolicy,
} = await import('../src/scene-grounding-attribution-qa.js');
const {
  getTerrain,
  getTerrainTinfo,
} = await import('../src/terrain.js');
const {
  getTerrainHeightSampler,
} = await import('../src/terrain-height.js');
const {
  getSpawnGroup,
  getZone,
  listSpawnGroups,
} = await import('../src/game-data.js');
const {
  listPatrolNodes,
} = await import('../src/patrol-nodes.js');
const {
  ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
  buildEnvironmentModelMatrix,
  resolveEnvironmentPlacement,
} = await import('../public/world-renderer.js');

const EXPECTED_ACTIVE_ZONE_IDS = Object.freeze([
  120, 121, 122, 131, 199,
  220, 221, 222, 299, 320,
  321, 322, 399, 410, 499,
  520, 599,
]);
const EXPECTED_PARENT_ZONE_IDS = Object.freeze([199, 299, 399, 499, 599]);
const MAPPED_ZONE_IDS = Object.freeze(['199', '299', '399', '410', '499', '599']);
const UNAUDITED_ACTIVE_INTERIOR_IDS = Object.freeze([
  '120', '121', '122', '131',
  '220', '221', '222',
  '320', '321', '322',
  '520',
]);

assertJsonEqual('authority.activeZoneIds', [...ACTIVE_ZONE_IDS], EXPECTED_ACTIVE_ZONE_IDS);
assertJsonEqual('authority.parentZoneIds', [...PARENT_ZONE_IDS], EXPECTED_PARENT_ZONE_IDS);
const authorityModel = getZoneAuthorityModel();
const activeAuthorityRows = authorityModel.zones
  .filter((row) => ACTIVE_ZONE_IDS.includes(Number(row.zoneId)))
  .sort((left, right) => compareNumericText(left.zoneId, right.zoneId));
assertEqual('authority.activeRows.count', activeAuthorityRows.length, 17);
const activeAuthorityById = new Map(
  activeAuthorityRows.map((row) => [String(row.zoneId), row]),
);
for (const zoneId of ACTIVE_ZONE_IDS.map(String)) {
  check(
    `authority.activeRow.${zoneId}`,
    activeAuthorityById.has(zoneId)
      && activeAuthorityById.get(zoneId).isActiveRuntime === true
      && activeAuthorityById.get(zoneId).isPlayable === true,
    zoneId,
  );
}
assertJsonEqual(
  'authority.modernCompositionKeys',
  Object.keys(MODERN_ZONE_COMPOSITIONS).sort(),
  [...MAPPED_ZONE_IDS].sort(),
);
const modernCompositions = Object.fromEntries(
  MAPPED_ZONE_IDS.map((zoneId) => [
    zoneId,
    [...MODERN_ZONE_COMPOSITIONS[zoneId]],
  ]),
);
assertJsonEqual('authority.modernCompositions', modernCompositions, {
  199: [100, 101, 102, 103, 104],
  299: [200, 201, 202, 203, 204],
  399: [300, 301, 302, 303, 304],
  410: [410],
  499: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
  599: [500, 501, 502, 503],
});
assertJsonEqual(
  'authority.unauditedActiveInteriors',
  ACTIVE_ZONE_IDS.map(String).filter((zoneId) => !MAPPED_ZONE_IDS.includes(zoneId)),
  UNAUDITED_ACTIVE_INTERIOR_IDS,
);

const environmentArchive = getEnvironmentAssetArchive();
const archiveSummary = environmentArchive.summary;
const archiveRawLayouts = environmentArchive.rawLayoutsBySourceZone;
const TOB_DIRECTORY = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'map',
  'tob',
);
const actualTobFileNames = fs
  .readdirSync(TOB_DIRECTORY, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.tob'))
  .map((entry) => entry.name)
  .sort();
const expectedTobInputs = [...environmentArchive.inputs.tobFiles].sort(
  (left, right) => left.sourceZoneId - right.sourceZoneId,
);
assertEqual('tob.directory.fileCount', actualTobFileNames.length, 39);
assertJsonEqual(
  'tob.directory.exactFileSet',
  actualTobFileNames,
  expectedTobInputs.map((entry) => path.posix.basename(entry.path)).sort(),
);

const directTobByZone = new Map();
const tobRows = [];
const aggregateLines = [];
const archiveTobMismatches = [];
let directTobRecordCount = 0;
let directTobByteCount = 0;
const directTypeCounts = new Map();
const RAW_FIELDS = Object.freeze([
  'clientWorldX',
  'clientWorldY',
  'elevation',
  'transformA',
  'transformB',
  'boundExtent',
]);
for (const input of expectedTobInputs) {
  const fileName = path.posix.basename(input.path);
  const absolutePath = path.join(TOB_DIRECTORY, fileName);
  const buffer = fs.readFileSync(absolutePath);
  const actualSha256 = sha256(buffer);
  assertEqual(`tob.${input.sourceZoneId}.bytes`, buffer.length, input.bytes);
  assertEqual(`tob.${input.sourceZoneId}.sha256`, actualSha256, input.sha256);
  assertEqual(`tob.${input.sourceZoneId}.mod32`, buffer.length % 32, 0);
  const recordCount = buffer.length / 32;
  const records = [];
  const typeCounts = new Map();
  for (let index = 0; index < recordCount; index += 1) {
    const offset = index * 32;
    const type = buffer.readUInt32LE(offset);
    const record = {
      recordIndex: index,
      type,
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
      rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
      raw: {
        clientWorldX: buffer.readFloatLE(offset + 8),
        clientWorldY: buffer.readFloatLE(offset + 12),
        elevation: buffer.readFloatLE(offset + 16),
        transformA: buffer.readFloatLE(offset + 20),
        transformB: buffer.readFloatLE(offset + 24),
        boundExtent: buffer.readFloatLE(offset + 28),
      },
    };
    records.push(record);
    typeCounts.set(String(type), (typeCounts.get(String(type)) ?? 0) + 1);
    directTypeCounts.set(String(type), (directTypeCounts.get(String(type)) ?? 0) + 1);
    directTobRecordCount += 1;
  }
  directTobByteCount += buffer.length;
  directTobByZone.set(String(input.sourceZoneId), {
    sourceZoneId: input.sourceZoneId,
    path: input.path,
    bytes: buffer.length,
    sha256: actualSha256,
    recordCount,
    typeCounts: sortedObject(typeCounts.entries()),
    records,
  });
  aggregateLines.push(`${input.path}\t${buffer.length}\t${actualSha256}\n`);
  const archiveZone = archiveRawLayouts[String(input.sourceZoneId)];
  const metadataMismatch = (
    !archiveZone
    || archiveZone.sourceZoneId !== input.sourceZoneId
    || archiveZone.sourceFile !== input.path
    || archiveZone.bytes !== buffer.length
    || archiveZone.sha256 !== actualSha256
    || archiveZone.recordCount !== recordCount
    || canonicalJson(archiveZone.typeCounts) !== canonicalJson(sortedObject(typeCounts.entries()))
  );
  if (metadataMismatch) {
    archiveTobMismatches.push({
      sourceZoneId: input.sourceZoneId,
      field: 'metadata',
    });
  }
  if (archiveZone) {
    for (let index = 0; index < recordCount; index += 1) {
      const direct = records[index];
      const archived = archiveZone.records?.[index];
      if (
        !archived
        || archived.sourceZoneId !== input.sourceZoneId
        || archived.sourceFile !== input.path
        || archived.recordIndex !== direct.recordIndex
        || archived.type !== direct.type
        || (direct.type === 10
          ? archived.rawHex !== direct.rawHex
          : archived.id !== direct.id || archived.flags !== direct.flags)
      ) {
        archiveTobMismatches.push({
          sourceZoneId: input.sourceZoneId,
          recordIndex: index,
          field: 'header',
        });
        continue;
      }
      if (direct.type === 10) continue;
      for (const field of RAW_FIELDS) {
        if (!Object.is(archived.raw?.[field], direct.raw[field])) {
          archiveTobMismatches.push({
            sourceZoneId: input.sourceZoneId,
            recordIndex: index,
            field: `raw.${field}`,
          });
          break;
        }
      }
    }
  }
  tobRows.push({
    sourceZoneId: input.sourceZoneId,
    logicalPath: relativeLogicalPath(absolutePath),
    bytes: buffer.length,
    recordCount,
    typeCounts: sortedObject(typeCounts.entries()),
    sha256: actualSha256,
  });
}
assertJsonEqual(
  'tob.rawLayoutZoneKeys',
  Object.keys(archiveRawLayouts).sort((left, right) => Number(left) - Number(right)),
  expectedTobInputs.map((entry) => String(entry.sourceZoneId))
    .sort((left, right) => Number(left) - Number(right)),
);
assertEqual('tob.totalBytes', directTobByteCount, 462_560);
assertEqual('tob.totalRecords', directTobRecordCount, 14_455);
assertJsonEqual(
  'tob.totalTypeCounts',
  sortedObject(directTypeCounts.entries()),
  {
    0: 1972,
    1: 193,
    2: 830,
    3: 5864,
    4: 1147,
    6: 10,
    7: 3488,
    10: 636,
    100: 315,
  },
);
const aggregateText = aggregateLines.join('');
const aggregateSha256 = sha256(Buffer.from(aggregateText, 'utf8'));
assertEqual(
  'tob.aggregateSha256',
  aggregateSha256,
  'b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa',
);
assertEqual('tob.archiveMismatchCount', archiveTobMismatches.length, 0);
assertJsonEqual('tob.summaryArchiveCounts', archiveSummary.sourceTobTypeCounts, {
  0: 1972,
  1: 193,
  2: 830,
  3: 5864,
  4: 1147,
  6: 10,
  7: 3488,
  10: 636,
  100: 315,
});
assertEqual('tob.archiveSummaryFiles', archiveSummary.sourceTobFiles, 39);
assertEqual('tob.archiveSummaryRecords', archiveSummary.sourceTobRecords, 14_455);

const rawTobAggregate = {
  sourceDirectory: 'gayax-web/imports/gayax-client/map/tob',
  fileCount: tobRows.length,
  bytes: directTobByteCount,
  recordCount: directTobRecordCount,
  recordBytes: 32,
  typeCounts: sortedObject(directTypeCounts.entries()),
  aggregateFormat: 'path\\tbytes\\tsha256\\n (UTF-8, sorted by sourceZoneId)',
  aggregateBytes: Buffer.byteLength(aggregateText, 'utf8'),
  aggregateSha256,
  archiveRecordMismatchCount: archiveTobMismatches.length,
  files: tobRows,
};

const w027Report = JSON.parse(frozenBuffers.w027Report.toString('utf8'));
const w027Manifest = JSON.parse(frozenBuffers.w027Manifest.toString('utf8'));
const w029Report = JSON.parse(frozenBuffers.w029Report.toString('utf8'));
const w029Manifest = JSON.parse(frozenBuffers.w029Manifest.toString('utf8'));
const e131Evidence = JSON.parse(frozenBuffers.e131Evidence.toString('utf8'));
const e131GroundingRootCause = JSON.parse(
  frozenBuffers.e131GroundingRootCause.toString('utf8'),
);
const e88Evidence = JSON.parse(frozenBuffers.e88Evidence.toString('utf8'));

assertEqual('w027.workItem', w027Report.workItem, 'RF-W027');
assertEqual('w027.issue', w027Report.issue, '#95');
assertJsonEqual('w027.scope.zoneIds', w027Report.scope.zoneIds, [...MAPPED_ZONE_IDS]);
assertEqual('w029.workItem', w029Report.workItem, 'RF-W029');
assertEqual('w029.issue', w029Report.issue, '#99');
assertEqual('w029.probeCount', w029Report.probes.length, 7);
assertEqual('e131.evidenceId', e131Evidence.evidenceId, 'E131');
assertEqual('e131.groundingRootCause.evidenceId', e131GroundingRootCause.evidenceId, 'E131');
assertEqual('e88.correctionE88Cor04Present', e88Evidence.corrections.some((entry) => entry.id === 'E88-COR-04'), true);
assertJsonEqual('w027.manifest.fileNames', w027Manifest.exactFileSet, ['manifest.json', 'report.json', 'report.md']);
assertJsonEqual('w029.manifest.fileNames', w029Manifest.exactFileSet, [
  'manifest.json',
  'report.json',
  'report.md',
  'zone199-bridge-ge-bridge05.png',
  'zone199-npc-land-1991328.png',
  'zone199-npc-radius-zero-1991158.png',
  'zone199-spawn-building-overlap.png',
  'zone299-bridge-titanbridge02.png',
  'zone299-spawn-building-fence.png',
  'zone599-patrol-5990310.png',
]);

const sharedMeshCache = new Map();
const cachedMeshLoader = (assetId) => {
  if (!sharedMeshCache.has(assetId)) {
    sharedMeshCache.set(assetId, getEnvironmentMeshPackage(assetId));
  }
  return sharedMeshCache.get(assetId);
};
const EXPECTED_ZONE_BASELINE = Object.freeze({
  199: Object.freeze({
    layers: [307, 1607, 2561],
    checked: 4475,
    floating: 21,
    penetration: 955,
    uneven: 663,
    mismatch: 1017,
    overlap: 143,
    bridge: 17,
    anchored: 797,
    sourceElevation: 220,
  }),
  299: Object.freeze({
    layers: [384, 1176, 2198],
    checked: 3758,
    floating: 16,
    penetration: 806,
    uneven: 564,
    mismatch: 920,
    overlap: 214,
    bridge: 15,
    anchored: 640,
    sourceElevation: 280,
  }),
  399: Object.freeze({
    layers: [156, 917, 539],
    checked: 1612,
    floating: 14,
    penetration: 645,
    uneven: 526,
    mismatch: 759,
    overlap: 68,
    bridge: 9,
    anchored: 609,
    sourceElevation: 150,
  }),
  410: Object.freeze({
    layers: [8, 9, 13],
    checked: 30,
    floating: 4,
    penetration: 0,
    uneven: 4,
    mismatch: 8,
    overlap: 6,
    bridge: 0,
    anchored: 4,
    sourceElevation: 4,
  }),
  499: Object.freeze({
    layers: [163, 1812, 499],
    checked: 2474,
    floating: 12,
    penetration: 1405,
    uneven: 1381,
    mismatch: 1632,
    overlap: 88,
    bridge: 8,
    anchored: 1479,
    sourceElevation: 153,
  }),
  599: Object.freeze({
    layers: [80, 128, 316],
    checked: 524,
    floating: 13,
    penetration: 175,
    uneven: 97,
    mismatch: 222,
    overlap: 90,
    bridge: 3,
    anchored: 146,
    sourceElevation: 76,
  }),
});

const sceneRecordById = new Map();
const rawRecordById = new Map();
const layerCountsByZone = {};
for (const zoneId of MAPPED_ZONE_IDS) {
  const environmentRecords = environmentArchive.layoutsByZone?.[zoneId]?.records ?? [];
  const vegetationRecords =
    environmentArchive.vegetation?.layoutsByZone?.[zoneId]?.records ?? [];
  const scatterRecords =
    environmentArchive.scatter?.layoutsByZone?.[zoneId]?.records ?? [];
  layerCountsByZone[zoneId] = {
    environment: environmentRecords.length,
    vegetation: vegetationRecords.length,
    scatter: scatterRecords.length,
  };
  assertJsonEqual(
    `archive.layers.${zoneId}`,
    [
      environmentRecords.length,
      vegetationRecords.length,
      scatterRecords.length,
    ],
    EXPECTED_ZONE_BASELINE[zoneId].layers,
  );
  for (const [layer, records] of [
    ['environment', environmentRecords],
    ['vegetation', vegetationRecords],
    ['scatter', scatterRecords],
  ]) {
    for (const record of records) {
      sceneRecordById.set(record.instanceId, { ...record, layer });
      rawRecordById.set(record.instanceId, record);
    }
  }
}
assertEqual('archive.mappedRecordCount', sceneRecordById.size, 12_873);
assertEqual('archive.environmentCount', rawsLength('environment'), 1_098);
function rawsLength(layer) {
  return MAPPED_ZONE_IDS.reduce(
    (total, zoneId) => total + layerCountsByZone[zoneId][layer],
    0,
  );
}
assertEqual('archive.vegetationCount', rawsLength('vegetation'), 5_649);
assertEqual('archive.scatterCount', rawsLength('scatter'), 6_126);

const terrains = {};
const terrainInfo = {};
const terrainSamplers = {};
for (const zoneId of MAPPED_ZONE_IDS) {
  const terrain = getTerrain(zoneId);
  check(`terrain.${zoneId}.available`, Boolean(terrain), zoneId);
  terrains[zoneId] = terrain;
  terrainInfo[zoneId] = terrain ? getTerrainTinfo(terrain) : null;
  terrainSamplers[zoneId] = terrain ? getTerrainHeightSampler(terrain) : null;
  check(
    `terrain.${zoneId}.sampler`,
    typeof terrainSamplers[zoneId]?.sample === 'function',
    zoneId,
  );
}

const environmentAudits = {};
const environmentAuditRows = {};
for (const zoneId of MAPPED_ZONE_IDS) {
  const audit = auditEnvironmentGrounding({
    zoneId,
    detail: true,
    gapThreshold: 3,
    supportBandFraction: 0.05,
    boundsOverlapTolerance: 0.5,
    limit: 40_000,
    terrain: terrains[zoneId],
    sampler: terrainSamplers[zoneId],
    meshLoader: cachedMeshLoader,
  });
  environmentAudits[zoneId] = audit;
  const expected = EXPECTED_ZONE_BASELINE[zoneId];
  assertEqual(`audit.${zoneId}.checked`, audit.checked, expected.checked);
  assertEqual(
    `audit.${zoneId}.floating`,
    audit.floatingCandidates.length,
    expected.floating,
  );
  assertEqual(
    `audit.${zoneId}.penetration`,
    audit.terrainPenetrationCandidates.length,
    expected.penetration,
  );
  assertEqual(
    `audit.${zoneId}.uneven`,
    audit.unevenSupportCandidates.length,
    expected.uneven,
  );
  assertEqual(
    `audit.${zoneId}.mismatch`,
    audit.groundingMismatchCandidates.length,
    expected.mismatch,
  );
  assertEqual(
    `audit.${zoneId}.overlap`,
    audit.boundsOverlapCandidates.length,
    expected.overlap,
  );
  assertEqual(
    `audit.${zoneId}.bridge`,
    audit.bridgeCandidates.length,
    expected.bridge,
  );
  const anchoredCount = audit.groundingMismatchCandidates.filter(
    (candidate) => candidate.placementStatus?.terrainAnchored === true,
  ).length;
  const sourceElevationCount = audit.groundingMismatchCandidates.filter(
    (candidate) => candidate.placementStatus?.elevationAuthoritative === true,
  ).length;
  assertEqual(`audit.${zoneId}.anchored`, anchoredCount, expected.anchored);
  assertEqual(
    `audit.${zoneId}.sourceElevation`,
    sourceElevationCount,
    expected.sourceElevation,
  );
  assertEqual(
    `audit.${zoneId}.mismatchPolicyCoverage`,
    anchoredCount + sourceElevationCount,
    expected.mismatch,
  );
  environmentAuditRows[zoneId] = {
    zoneId,
    layers: { ...layerCountsByZone[zoneId], total: audit.checked },
    checked: audit.checked,
    unresolved: audit.unresolvedCount,
    bridgeRelated: audit.bridgeRelatedCount,
    floating: audit.floatingCandidates.length,
    terrainPenetration: audit.terrainPenetrationCandidates.length,
    unevenSupport: audit.unevenSupportCandidates.length,
    groundingMismatch: audit.groundingMismatchCandidates.length,
    boundsOverlap: audit.boundsOverlapCandidates.length,
    mismatchClassification: {
      webTransformDrift: anchoredCount,
      sourceGeometryDesign: sourceElevationCount,
    },
  };
}

function candidateIdSet(candidates, resolver = (candidate) => candidate.instanceId) {
  return new Set(candidates.map((candidate) => String(resolver(candidate))));
}
function assertCandidateSetEqual(assertionId, actual, expected) {
  const actualSorted = [...actual].sort();
  const expectedSorted = [...expected].sort();
  assertJsonEqual(assertionId, actualSorted, expectedSorted);
}
for (const zoneId of MAPPED_ZONE_IDS) {
  const audit = environmentAudits[zoneId];
  const w027Zone = w027Report.environment.byZone[zoneId];
  assertEqual(`w027.zone.${zoneId}.checked`, w027Zone.checked, audit.checked);
  assertEqual(
    `w027.zone.${zoneId}.floating`,
    w027Zone.floating,
    audit.floatingCandidates.length,
  );
  assertEqual(
    `w027.zone.${zoneId}.penetration`,
    w027Zone.terrainPenetration,
    audit.terrainPenetrationCandidates.length,
  );
  assertEqual(
    `w027.zone.${zoneId}.uneven`,
    w027Zone.unevenSupport,
    audit.unevenSupportCandidates.length,
  );
  assertEqual(
    `w027.zone.${zoneId}.mismatch`,
    w027Zone.groundingMismatch,
    audit.groundingMismatchCandidates.length,
  );
  assertEqual(
    `w027.zone.${zoneId}.overlap`,
    w027Zone.boundsOverlap,
    audit.boundsOverlapCandidates.length,
  );
  assertEqual(
    `w027.zone.${zoneId}.bridge`,
    w027Zone.bridgeRelated,
    audit.bridgeCandidates.length,
  );
  const w027MismatchForZone = w027Report.environment.mismatchAttribution.candidates
    .filter((candidate) => candidate.zoneId === zoneId);
  assertCandidateSetEqual(
    `w027.zone.${zoneId}.mismatchIds`,
    candidateIdSet(audit.groundingMismatchCandidates),
    candidateIdSet(w027MismatchForZone),
  );
  const w027OverlapForZone = w027Report.environment.boundsOverlap.candidates
    .filter((candidate) => candidate.zoneId === zoneId);
  assertCandidateSetEqual(
    `w027.zone.${zoneId}.overlapIds`,
    candidateIdSet(audit.boundsOverlapCandidates, (candidate) => candidate.pairId),
    candidateIdSet(w027OverlapForZone, (candidate) => candidate.pairId),
  );
  const w027BridgeForZone = w027Report.environment.bridge.candidates
    .filter((candidate) => candidate.zoneId === zoneId);
  assertCandidateSetEqual(
    `w027.zone.${zoneId}.bridgeIds`,
    candidateIdSet(audit.bridgeCandidates),
    candidateIdSet(w027BridgeForZone),
  );
}

assertEqual(
  'w027.environment.totalMismatch',
  w027Report.environment.mismatchAttribution.candidates.length,
  4_558,
);
assertEqual(
  'w027.environment.uniqueMismatch',
  w027Report.environment.mismatchAttribution.uniqueInstanceCount,
  4_558,
);
assertEqual(
  'w027.environment.totalOverlap',
  w027Report.environment.boundsOverlap.candidates.length,
  609,
);
assertEqual(
  'w027.environment.rawExceptions',
  w027Report.environment.rawExceptions.counts.total,
  23,
);

const THRESHOLD_KEYS = Object.freeze([
  'above0_01',
  'above1',
  'above3',
  'above10',
]);
function deltaThresholdCounts(deltas) {
  return {
    withinTolerance0_0005: deltas.filter((value) => value <= 0.0005).length,
    above0_01: deltas.filter((value) => value > 0.01).length,
    above1: deltas.filter((value) => value > 1).length,
    above3: deltas.filter((value) => value > 3).length,
    above10: deltas.filter((value) => value > 10).length,
  };
}
function deltaSummary(deltas, maxInstanceId = null) {
  const finiteDeltas = deltas.filter(Number.isFinite);
  return {
    count: finiteDeltas.length,
    thresholdCounts: deltaThresholdCounts(finiteDeltas),
    meanAbsoluteDelta: finiteDeltas.length
      ? round(
        finiteDeltas.reduce((total, value) => total + value, 0)
        / finiteDeltas.length,
        6,
      )
      : null,
    maxAbsoluteDelta: finiteDeltas.length
      ? round(Math.max(...finiteDeltas), 4)
      : null,
    maxInstanceId,
  };
}

const mappedTerrainDeltas = {
  total: {
    deltas: [],
    max: -Infinity,
    maxInstanceId: null,
    unavailableCount: 0,
  },
  vegetation: {
    deltas: [],
    max: -Infinity,
    maxInstanceId: null,
    unavailableCount: 0,
  },
  scatter: {
    deltas: [],
    max: -Infinity,
    maxInstanceId: null,
    unavailableCount: 0,
  },
};
for (const zoneId of MAPPED_ZONE_IDS) {
  for (const layer of ['vegetation', 'scatter']) {
    const records = environmentArchive[layer].layoutsByZone[zoneId].records;
    for (const record of records) {
      const x = Number(record.coordinate?.modernLocalX);
      const y = Number(record.coordinate?.modernLocalY);
      const sourceElevation = Number(record.coordinate?.elevationWorld);
      const sample = terrainSamplers[zoneId].sample(x, y);
      if (!sample || !Number.isFinite(sample.z) || !Number.isFinite(sourceElevation)) {
        mappedTerrainDeltas.total.unavailableCount += 1;
        mappedTerrainDeltas[layer].unavailableCount += 1;
        continue;
      }
      const delta = Math.abs(sourceElevation - sample.z);
      mappedTerrainDeltas.total.deltas.push(delta);
      mappedTerrainDeltas[layer].deltas.push(delta);
      if (delta > mappedTerrainDeltas.total.max) {
        mappedTerrainDeltas.total.max = delta;
        mappedTerrainDeltas.total.maxInstanceId = record.instanceId;
      }
      if (delta > mappedTerrainDeltas[layer].max) {
        mappedTerrainDeltas[layer].max = delta;
        mappedTerrainDeltas[layer].maxInstanceId = record.instanceId;
      }
    }
  }
}
assertEqual('delta.mapped.population', mappedTerrainDeltas.total.deltas.length, 11_775);
assertEqual('delta.mapped.unavailable', mappedTerrainDeltas.total.unavailableCount, 0);
assertJsonEqual(
  'delta.mapped.totalThresholds',
  deltaThresholdCounts(mappedTerrainDeltas.total.deltas),
  {
    withinTolerance0_0005: 547,
    above0_01: 10_879,
    above1: 9_216,
    above3: 6_734,
    above10: 3_233,
  },
);
assertEqual(
  'delta.mapped.max',
  round(mappedTerrainDeltas.total.max, 4),
  313.9696,
);
assertEqual(
  'delta.mapped.maxInstanceId',
  mappedTerrainDeltas.total.maxInstanceId,
  '199:s:z102:383',
);

const independentMismatchRows = [];
const rawMismatchDeltas = {
  'web-transform-drift': [],
  'source-geometry-design': [],
  unknown: [],
};
let mismatchFieldDiffCount = 0;
let mismatchMissingRecordCount = 0;
let mismatchSourceElevationParityDiffCount = 0;
let overlapGeometryDiffCount = 0;
for (const zoneId of MAPPED_ZONE_IDS) {
  const audit = environmentAudits[zoneId];
  for (const candidate of audit.groundingMismatchCandidates) {
    const record = sceneRecordById.get(candidate.instanceId);
    if (!record) mismatchMissingRecordCount += 1;
    const placementPolicy = candidate.placementStatus?.terrainAnchored === true
      ? 'terrain-anchored-origin'
      : candidate.placementStatus?.elevationAuthoritative === true
        ? 'source-elevation-authoritative'
        : 'unknown';
    const classification = placementPolicy === 'terrain-anchored-origin'
      ? 'web-transform-drift'
      : placementPolicy === 'source-elevation-authoritative'
        ? 'source-geometry-design'
        : 'unknown';
    if (
      !record
      || candidate.elevationWorld !== round(record.coordinate.elevationWorld, 4)
    ) {
      mismatchSourceElevationParityDiffCount += 1;
    }
    const rawRecord = rawRecordById.get(candidate.instanceId);
    const sourceType = rawRecord?.sourceType ?? rawRecord?.type ?? null;
    const absoluteDelta = Math.abs(
      Number(candidate.elevationWorld) - Number(candidate.originTerrainZ),
    );
    rawMismatchDeltas[classification].push(absoluteDelta);
    independentMismatchRows.push({
      instanceId: candidate.instanceId,
      zoneId,
      layer: candidate.layer,
      kind: candidate.kind,
      assetId: candidate.assetId,
      assetClass: candidate.assetClass,
      sourceZoneId: candidate.sourceZoneId,
      sourceFile: candidate.sourceFile,
      sourceType,
      placementPolicy,
      classification,
      bridgeRelated: candidate.bridgeRelated,
      triggers: {
        supportFloating: candidate.supportFloatingCandidate === true,
        terrainPenetration: candidate.terrainPenetrationCandidate === true,
        unevenSupport: candidate.unevenSupportCandidate === true,
        bridgeCandidate: candidate.bridgeCandidate === true,
      },
      geometry: {
        originTerrainZ: round(candidate.originTerrainZ, 4),
        elevationWorld: round(candidate.elevationWorld, 4),
        supportBandMinY: round(candidate.supportBandMinY, 4),
        supportBandMaxY: round(candidate.supportBandMaxY, 4),
        supportGapMin: round(candidate.supportGapMin, 4),
        supportGapMax: round(candidate.supportGapMax, 4),
        supportGapRange: round(candidate.supportGapRange, 4),
      },
      absoluteSourceTerrainDelta: round(absoluteDelta, 4),
      evidenceGrade: 'C',
    });
  }
  for (const candidate of audit.boundsOverlapCandidates) {
    const w027Candidate = w027Report.environment.boundsOverlap.candidates.find(
      (entry) => entry.pairId === candidate.pairId,
    );
    if (
      !w027Candidate
      || round(candidate.overlap.x, 4) !== w027Candidate.overlap.x
      || round(candidate.overlap.y, 4) !== w027Candidate.overlap.y
      || round(candidate.overlap.z, 4) !== w027Candidate.overlap.z
      || round(candidate.overlap.volume, 4) !== w027Candidate.overlap.volume
    ) {
      overlapGeometryDiffCount += 1;
    }
  }
}
assertEqual('mismatch.total', independentMismatchRows.length, 4_558);
assertEqual(
  'mismatch.uniqueInstanceCount',
  new Set(independentMismatchRows.map((row) => row.instanceId)).size,
  4_558,
);
assertEqual('mismatch.missingRecordCount', mismatchMissingRecordCount, 0);
assertEqual(
  'mismatch.sourceElevationParityDiffCount',
  mismatchSourceElevationParityDiffCount,
  0,
);
assertEqual('overlap.geometryDiffCount', overlapGeometryDiffCount, 0);

const w027MismatchById = new Map(
  w027Report.environment.mismatchAttribution.candidates.map(
    (candidate) => [candidate.instanceId, candidate],
  ),
);
for (const row of independentMismatchRows) {
  const w027Row = w027MismatchById.get(row.instanceId);
  if (
    !w027Row
    || w027Row.placementPolicy !== row.placementPolicy
    || w027Row.assetClass !== row.assetClass
    || w027Row.layer !== row.layer
    || w027Row.bridgeRelated !== row.bridgeRelated
    || w027Row.triggers.supportFloating !== row.triggers.supportFloating
    || w027Row.triggers.terrainPenetration !== row.triggers.terrainPenetration
    || w027Row.triggers.unevenSupport !== row.triggers.unevenSupport
    || w027Row.triggers.bridgeCandidate !== row.triggers.bridgeCandidate
    || Math.abs(w027Row.geometry.originTerrainZ - row.geometry.originTerrainZ) > 1e-4
    || Math.abs(w027Row.geometry.elevationWorld - row.geometry.elevationWorld) > 1e-4
  ) {
    mismatchFieldDiffCount += 1;
  }
}
assertEqual('mismatch.w027FieldDiffCount', mismatchFieldDiffCount, 0);

const mismatchAnchoredRows = independentMismatchRows.filter(
  (row) => row.classification === 'web-transform-drift',
);
const mismatchSourceRows = independentMismatchRows.filter(
  (row) => row.classification === 'source-geometry-design',
);
assertEqual('mismatch.classification.anchored', mismatchAnchoredRows.length, 3_675);
assertEqual('mismatch.classification.source', mismatchSourceRows.length, 883);
assertEqual(
  'mismatch.classification.unknown',
  independentMismatchRows.filter((row) => row.classification === 'unknown').length,
  0,
);
const mismatchPolicyByZone = Object.fromEntries(
  MAPPED_ZONE_IDS.map((zoneId) => [
    zoneId,
    {
      'terrain-anchored-origin': mismatchAnchoredRows.filter(
        (row) => row.zoneId === zoneId,
      ).length,
      'source-elevation-authoritative': mismatchSourceRows.filter(
        (row) => row.zoneId === zoneId,
      ).length,
    },
  ]),
);
assertJsonEqual(
  'mismatch.policyByZone',
  mismatchPolicyByZone,
  w027Report.environment.mismatchAttribution.policyByZone,
);
const mismatchPolicyByAssetClass = countBy(
  independentMismatchRows,
  (row) => `${row.placementPolicy}|${row.assetClass}`,
);
assertJsonEqual(
  'mismatch.policyByAssetClass',
  mismatchPolicyByAssetClass,
  w027Report.environment.mismatchAttribution.policyByAssetClass,
);
const anchoredSourceTypeCounts = countBy(
  mismatchAnchoredRows,
  (row) => row.sourceType,
);
assertJsonEqual('mismatch.anchored.sourceTypes', anchoredSourceTypeCounts, {
  0: 1_444,
  3: 278,
  4: 118,
  7: 1_835,
});
assertJsonEqual(
  'mismatch.sourceAssetClasses',
  countBy(mismatchSourceRows, (row) => row.assetClass),
  {
    bridge: 52,
    building: 552,
    'environment-group': 279,
  },
);
const mismatchTriggerCounts = {
  supportFloating: independentMismatchRows.filter(
    (row) => row.triggers.supportFloating,
  ).length,
  terrainPenetration: independentMismatchRows.filter(
    (row) => row.triggers.terrainPenetration,
  ).length,
  unevenSupport: independentMismatchRows.filter(
    (row) => row.triggers.unevenSupport,
  ).length,
  bridgeCandidate: independentMismatchRows.filter(
    (row) => row.triggers.bridgeCandidate,
  ).length,
};
assertJsonEqual('mismatch.triggerCounts', mismatchTriggerCounts, {
  supportFloating: 80,
  terrainPenetration: 3_986,
  unevenSupport: 3_235,
  bridgeCandidate: 52,
});

const anchoredDeltas = rawMismatchDeltas['web-transform-drift'];
const sourceElevationDeltas = rawMismatchDeltas['source-geometry-design'];
assertJsonEqual(
  'delta.mismatch.anchoredThresholds',
  deltaThresholdCounts(anchoredDeltas),
  {
    withinTolerance0_0005: 56,
    above0_01: 3_377,
    above1: 3_170,
    above3: 2_629,
    above10: 1_240,
  },
);
assertEqual('delta.mismatch.anchoredMax', round(Math.max(...anchoredDeltas), 4), 247.767);
assertJsonEqual(
  'delta.mismatch.sourceElevationThresholds',
  deltaThresholdCounts(sourceElevationDeltas),
  {
    withinTolerance0_0005: 9,
    above0_01: 873,
    above1: 821,
    above3: 727,
    above10: 433,
  },
);
assertEqual(
  'delta.mismatch.sourceElevationMax',
  round(Math.max(...sourceElevationDeltas), 4),
  638.4876,
);

const independentOverlapRows = [];
for (const zoneId of MAPPED_ZONE_IDS) {
  for (const candidate of environmentAudits[zoneId].boundsOverlapCandidates) {
    const pairClasses = [candidate.left.assetClass, candidate.right.assetClass]
      .map(String)
      .sort();
    const assetPair = [candidate.left.assetId, candidate.right.assetId]
      .map(String)
      .sort()
      .join('|');
    independentOverlapRows.push({
      pairId: candidate.pairId,
      zoneId,
      pairClass: pairClasses.join('|'),
      assetPair,
      instanceIds: [candidate.left.instanceId, candidate.right.instanceId]
        .sort(),
      overlap: {
        x: round(candidate.overlap.x, 4),
        y: round(candidate.overlap.y, 4),
        z: round(candidate.overlap.z, 4),
        maxAxis: candidate.overlap.maxAxis,
        maxExtent: round(candidate.overlap.maxExtent, 4),
        volume: round(candidate.overlap.volume, 4),
      },
      classification: 'aabb-overlap-false-positive-risk',
      evidenceGrade: 'C',
      disposition:
        'rotated/composite AABB overlap is C-level screening evidence; visible interpenetration is not proven',
    });
  }
}
assertEqual('overlap.total', independentOverlapRows.length, 609);
assertJsonEqual(
  'overlap.byZone',
  countBy(independentOverlapRows, (row) => row.zoneId),
  w027Report.environment.boundsOverlap.byZone,
);
assertJsonEqual(
  'overlap.byPairClass',
  countBy(independentOverlapRows, (row) => row.pairClass),
  w027Report.environment.boundsOverlap.byPairClass,
);
assertCandidateSetEqual(
  'overlap.w027PairIds',
  candidateIdSet(independentOverlapRows, (row) => row.pairId),
  candidateIdSet(
    w027Report.environment.boundsOverlap.candidates,
    (row) => row.pairId,
  ),
);

const npcAudits = {};
const npcRows = [];
const npcByZone = {};
let npcGroupCount = 0;
let npcCompared = 0;
let npcActiveCompared = 0;
let npcExact = 0;
let npcWithin1 = 0;
let npcBetween1And10 = 0;
let npcMissingGroupCount = 0;
for (const zoneId of MAPPED_ZONE_IDS) {
  const audit = auditNpcGrounding({
    zoneId,
    outlierThreshold: 10,
    limit: 40_000,
    terrain: terrains[zoneId],
    sampler: terrainSamplers[zoneId],
  });
  npcAudits[zoneId] = audit;
  const groups = listSpawnGroups(zoneId);
  const groupById = new Map(groups.map((group) => [String(group.id), group]));
  assertEqual(`npc.${zoneId}.groups`, groups.length, audit.summary.compared);
  assertEqual(`npc.${zoneId}.compared`, audit.summary.compared, w027Report.npcs.byZone[zoneId].compared);
  assertEqual(`npc.${zoneId}.activeCompared`, audit.summary.activeCompared, w027Report.npcs.byZone[zoneId].activeCompared);
  assertEqual(`npc.${zoneId}.over10`, audit.summary.over10, w027Report.npcs.byZone[zoneId].over10);
  const zoneRows = [];
  for (const outlier of audit.outliers) {
    const group = groupById.get(String(outlier.groupId));
    if (!group) {
      npcMissingGroupCount += 1;
      continue;
    }
    const policy = classifySpawnGroupPolicy(group, {
      terrain: terrains[zoneId],
      tinfo: terrainInfo[zoneId],
      sampler: terrainSamplers[zoneId],
    });
    const row = {
      zoneId,
      groupId: outlier.groupId,
      type: group.type ?? null,
      localX: round(outlier.localX, 4),
      localY: round(outlier.localY, 4),
      tableZ: round(outlier.tableZ, 4),
      terrainZ: round(outlier.terrainZ, 4),
      delta: round(outlier.delta, 4),
      absoluteDelta: round(outlier.absoluteDelta, 4),
      radius: policy.radius,
      mobCount: policy.mobCount,
      patrolPathId: Number(group.patrolPathId ?? 0),
      policy: policy.policy,
      runtimeRule: policy.runtimeRule,
      classification: 'runtime-original-semantics-open',
      runtimeDisposition: policy.policy === 'sampled-land-terrain-z'
        ? 'runtime resolver recomputes sampled land Z; static outlier is expected by current resolver'
        : policy.policy === 'no-mob-or-non-npc'
          ? 'not materialized by runtime; original non-NPC/mob handling remains open'
          : 'runtime table-Z branch retains source table Z; original placement semantics remain open',
      evidenceGrade: 'A-for-terrain-and-policy/C-for-original-runtime',
    };
    zoneRows.push(row);
    npcRows.push(row);
  }
  const w027Zone = w027Report.npcs.byZone[zoneId];
  assertJsonEqual(
    `npc.${zoneId}.policyCounts`,
    countBy(zoneRows, (row) => row.policy),
    w027Zone.policyCounts,
  );
  npcByZone[zoneId] = {
    zoneId,
    groups: groups.length,
    compared: audit.summary.compared,
    activeCompared: audit.summary.activeCompared,
    over10: audit.summary.over10,
    activeOver10: audit.summary.activeOver10,
    policyCounts: countBy(zoneRows, (row) => row.policy),
    maxAbsoluteDelta: round(audit.summary.maxAbsoluteDelta, 4),
    maxAbsoluteDeltaGroupId: zoneRows.reduce(
      (best, row) => (
        best === null || row.absoluteDelta > best.absoluteDelta ? row : best
      ),
      null,
    )?.groupId ?? null,
    classification: 'runtime-original-semantics-open',
  };
  npcGroupCount += groups.length;
  npcCompared += audit.summary.compared;
  npcActiveCompared += audit.summary.activeCompared;
  npcExact += audit.summary.exact;
  npcWithin1 += audit.summary.within1;
  npcBetween1And10 += audit.summary.between1And10;
}
assertEqual('npc.totalGroups', npcGroupCount, 15_075);
assertEqual('npc.totalCompared', npcCompared, 15_075);
assertEqual('npc.totalActiveCompared', npcActiveCompared, 13_870);
assertEqual('npc.totalOver10', npcRows.length, 1_056);
assertEqual('npc.missingGroupCount', npcMissingGroupCount, 0);
assertJsonEqual(
  'npc.policyCounts',
  countBy(npcRows, (row) => row.policy),
  {
    'no-mob-or-non-npc': 1,
    'radius-zero-table-z': 804,
    'sampled-land-terrain-z': 159,
    'sampled-water-table-z': 92,
  },
);
assertCandidateSetEqual(
  'npc.w027OutlierKeys',
  new Set(npcRows.map((row) => `${row.zoneId}:${row.groupId}`)),
  new Set(
    w027Report.npcs.over10Attribution.candidates.map(
      (row) => `${row.zoneId}:${row.groupId}`,
    ),
  ),
);
const w027NpcByKey = new Map(
  w027Report.npcs.over10Attribution.candidates.map(
    (row) => [`${row.zoneId}:${row.groupId}`, row],
  ),
);
let npcFieldDiffCount = 0;
for (const row of npcRows) {
  const w027Row = w027NpcByKey.get(`${row.zoneId}:${row.groupId}`);
  if (
    !w027Row
    || w027Row.policy !== row.policy
    || w027Row.radius !== row.radius
    || w027Row.mobCount !== row.mobCount
    || Math.abs(w027Row.absoluteDelta - row.absoluteDelta) > 1e-4
  ) {
    npcFieldDiffCount += 1;
  }
}
assertEqual('npc.w027FieldDiffCount', npcFieldDiffCount, 0);

const patrolAudits = {};
const patrolOutliers = [];
const patrolByZone = {};
let patrolPathCount = 0;
let patrolNodeCount = 0;
for (const zoneId of MAPPED_ZONE_IDS) {
  const audit = auditPatrolGrounding({
    zoneId,
    gapThreshold: 10,
    limit: 40_000,
    terrain: terrains[zoneId],
    sampler: terrainSamplers[zoneId],
  });
  patrolAudits[zoneId] = audit;
  assertEqual(`patrol.${zoneId}.paths`, audit.pathCount, w027Report.patrols.byZone[zoneId].pathCount);
  assertEqual(`patrol.${zoneId}.nodes`, audit.nodeCount, w027Report.patrols.byZone[zoneId].nodeCount);
  assertEqual(`patrol.${zoneId}.over10`, audit.over10, w027Report.patrols.byZone[zoneId].over10);
  patrolByZone[zoneId] = {
    zoneId,
    pathCount: audit.pathCount,
    nodeCount: audit.nodeCount,
    over10: audit.over10,
    classification: 'runtime-original-semantics-open',
  };
  patrolPathCount += audit.pathCount;
  patrolNodeCount += audit.nodeCount;
  for (const outlier of audit.outliers) {
    patrolOutliers.push({
      zoneId,
      patrolPathId: outlier.patrolPathId,
      serial: outlier.serial,
      waitTime: outlier.waitTime,
      localX: round(outlier.localX, 4),
      localY: round(outlier.localY, 4),
      tableZ: round(outlier.tableZ, 4),
      terrainZ: round(outlier.terrainZ, 4),
      staticTerrainMinusTableZ: round(outlier.terrainZ - outlier.tableZ, 4),
      absoluteStaticDelta: round(Math.abs(outlier.terrainZ - outlier.tableZ), 4),
      classification: 'runtime-original-semantics-open',
      evidenceGrade: 'A-for-static-patrol-data/C-for-original-runtime',
    });
  }
}
assertEqual('patrol.totalPaths', patrolPathCount, 126);
assertEqual('patrol.totalNodes', patrolNodeCount, 1_310);
assertEqual('patrol.totalOver10', patrolOutliers.length, 4);
assertJsonEqual(
  'patrol.outlierSerials',
  patrolOutliers.map((row) => [row.zoneId, row.patrolPathId, row.serial]),
  [
    ['599', 5990310, 2],
    ['599', 5990310, 3],
    ['599', 5990310, 4],
    ['599', 5990310, 5],
  ],
);
assertCandidateSetEqual(
  'patrol.w027OutlierKeys',
  new Set(patrolOutliers.map(
    (row) => `${row.zoneId}:${row.patrolPathId}:${row.serial}`,
  )),
  new Set(
    w027Report.patrols.outlierPaths.flatMap((path) => (
      path.nodes
        .filter((node) => node.overStaticThreshold)
        .map((node) => `${path.zoneId}:${path.patrolPathId}:${node.serial}`)
    )),
  ),
);
const patrolRuntimeNodes = [];
const patrol599Nodes = listPatrolNodes('599', 5990310);
const patrol599Group = getSpawnGroup(5990310);
const zone599Bounds = getZone('599')?.server?.bounds;
check('patrol.5990310.nodes', patrol599Nodes.length === 5, String(patrol599Nodes.length));
check(
  'patrol.5990310.group',
  Boolean(patrol599Group)
    && patrol599Group.radius === 0
    && patrol599Group.z === 265.247,
  JSON.stringify({
    radius: patrol599Group?.radius,
    z: patrol599Group?.z,
  }),
);
check('patrol.599.bounds', Boolean(zone599Bounds), 'Zone 599 server bounds');
for (const node of patrol599Nodes) {
  const localX = node.x - zone599Bounds.minX;
  const localY = node.y - zone599Bounds.minY;
  const sample = terrainSamplers['599'].sample(localX, localY);
  check(
    `patrol.5990310.node.${node.serial}.terrain`,
    Boolean(sample) && Number.isFinite(sample.z),
    String(node.serial),
  );
  const runtimeZ = patrol599Group.z;
  patrolRuntimeNodes.push({
    serial: node.serial,
    localX: round(localX, 4),
    localY: round(localY, 4),
    nodeTableZ: round(node.z, 4),
    terrainZ: round(sample.z, 4),
    staticTerrainMinusTableZ: round(sample.z - node.z, 4),
    staticAbsoluteDelta: round(Math.abs(sample.z - node.z), 4),
    staticOutlier: Math.abs(sample.z - node.z) > 10,
    runtimeZ: round(runtimeZ, 4),
    runtimeResolutionReason: 'radius-zero-table-z',
    runtimeZMinusTerrainZ: round(runtimeZ - sample.z, 4),
  });
}
assertJsonEqual(
  'patrol.5990310.staticSerials',
  patrolRuntimeNodes
    .filter((node) => node.staticOutlier)
    .map((node) => node.serial),
  [2, 3, 4, 5],
);
assertJsonEqual(
  'patrol.5990310.staticDeltas',
  patrolRuntimeNodes.map((node) => node.staticAbsoluteDelta),
  [0.0602, 11.7006, 11.7002, 11.7001, 11.6992],
);
const w027PatrolPath = w027Report.patrols.outlierPaths[0];
assertEqual('patrol.w027.pathId', w027PatrolPath.patrolPathId, 5990310);
assertEqual('patrol.w027.runtimeZ', w027PatrolPath.runtimeProbe.groupTableZ, 265.247);
assertEqual(
  'patrol.w027.runtimeReason',
  w027PatrolPath.runtimeProbe.resolverReason,
  'radius-zero-table-z',
);
assertJsonEqual(
  'patrol.5990310.runtimeProjection',
  patrolRuntimeNodes.map((node) => [
    node.serial,
    node.runtimeZ,
    node.runtimeResolutionReason,
    node.runtimeZMinusTerrainZ,
  ]),
  w027PatrolPath.runtimeProbe.nodes.map((node) => [
    node.serial,
    node.runtimeZ,
    node.runtimeResolutionReason,
    node.runtimeZMinusTerrainZ,
  ]),
);

const rawExceptionRows = [];
for (const record of environmentArchive.outOfBoundsRecords) {
  rawExceptionRows.push({
    category: 'environmentOutOfBounds',
    instanceId: record.instanceId,
    status: record.status,
    reason: record.reason ?? null,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    inModernBounds: record.coordinate.inModernBounds,
    classification: 'raw-data-exception',
    evidenceGrade: 'A-for-raw-data',
  });
}
for (const record of environmentArchive.scatter.outOfBoundsRecords) {
  rawExceptionRows.push({
    category: 'scatterOutOfBounds',
    instanceId: record.instanceId,
    status: record.status,
    reason: record.reason ?? null,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    inModernBounds: record.inModernBounds,
    classification: 'raw-data-exception',
    evidenceGrade: 'A-for-raw-data',
  });
}
for (const record of environmentArchive.vegetation.unresolvedReferences) {
  rawExceptionRows.push({
    category: 'vegetationUnresolved',
    instanceId:
      `${record.modernZoneId}:v:z${record.sourceZoneId}:${record.recordIndex}`,
    status: 'UNRESOLVED',
    reason: record.reason,
    kind: 'tree',
    assetId: null,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    inModernBounds: record.coordinate.inModernBounds,
    classification: 'raw-data-exception',
    evidenceGrade: 'A-for-raw-data',
  });
}
for (const record of environmentArchive.scatter.unresolvedReferences) {
  rawExceptionRows.push({
    category: 'scatterUnresolved',
    instanceId: record.instanceId,
    status: 'UNRESOLVED',
    reason: record.reason,
    kind: record.kind,
    assetId: record.assetId ?? null,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    inModernBounds: record.inModernBounds,
    classification: 'raw-data-exception',
    evidenceGrade: 'A-for-raw-data',
  });
}
assertEqual('raw.count', rawExceptionRows.length, 23);
assertJsonEqual(
  'raw.categoryCounts',
  countBy(rawExceptionRows, (row) => row.category),
  {
    environmentOutOfBounds: 9,
    scatterOutOfBounds: 2,
    scatterUnresolved: 8,
    vegetationUnresolved: 4,
  },
);
assertEqual(
  'raw.mappedRecordIntersection',
  rawExceptionRows.filter((row) => sceneRecordById.has(row.instanceId)).length,
  0,
);
assertCandidateSetEqual(
  'raw.w027Keys',
  new Set(rawExceptionRows.map((row) => `${row.category}:${row.instanceId}`)),
  new Set(
    w027Report.environment.rawExceptions.records.map(
      (row) => `${row.category}:${row.instanceId}`,
    ),
  ),
);
const expectedRawIds = [
  '299:z201:999',
  '299:z201:1000',
  '299:z202:604',
  '299:z202:605',
  '399:z302:230',
  '399:z302:231',
  '399:z302:232',
  '399:z302:233',
  '399:z302:234',
  '399:s:z302:228',
  '399:s:z302:229',
  '199:v:z100:15',
  '199:v:z100:16',
  '199:v:z100:17',
  '199:v:z100:18',
  '199:s:z100:7',
  '199:s:z100:8',
  '199:s:z100:9',
  '199:s:z100:10',
  '199:s:z100:11',
  '199:s:z100:12',
  '199:s:z100:13',
  '199:s:z100:14',
];
assertJsonEqual(
  'raw.exactInstanceIds',
  rawExceptionRows.map((row) => row.instanceId),
  expectedRawIds,
);

const w029ExpectedSummary = Object.freeze({
  probes: 7,
  browserPassed: 7,
  screenshots: 7,
  environmentProbes: 4,
  npcProbes: 2,
  patrolProbes: 1,
  confirmedVisibleDefects: 0,
  heightPivotChangesAuthorized: 0,
  browserConsoleErrors: 0,
  browserPageErrors: 0,
  requestFailures: 0,
  failedResponses: 0,
  serverErrors: 0,
});
for (const [key, expected] of Object.entries(w029ExpectedSummary)) {
  assertEqual(`w029.summary.${key}`, w029Report.summary[key], expected);
}
const expectedW029ProbeIds = Object.freeze([
  'zone199-spawn-building-overlap',
  'zone199-bridge-ge-bridge05',
  'zone199-npc-land-1991328',
  'zone199-npc-radius-zero-1991158',
  'zone299-spawn-building-fence',
  'zone299-bridge-titanbridge02',
  'zone599-patrol-5990310',
]);
assertJsonEqual(
  'w029.probeIds',
  w029Report.probes.map((probe) => probe.id),
  expectedW029ProbeIds,
);
const w029ProbeById = new Map(
  w029Report.probes.map((probe) => [probe.id, probe]),
);
const overlapPairIds = new Set(independentOverlapRows.map((row) => row.pairId));
const mismatchInstanceIds = new Set(
  independentMismatchRows.map((row) => row.instanceId),
);
const bridgeInstanceIds = new Set(
  MAPPED_ZONE_IDS.flatMap(
    (zoneId) => environmentAudits[zoneId].bridgeCandidates.map(
      (candidate) => candidate.instanceId,
    ),
  ),
);
const npcGroupKeys = new Set(npcRows.map((row) => `${row.zoneId}:${row.groupId}`));
const patrolNodeKeys = new Set(
  patrolOutliers.map((row) => `${row.zoneId}:${row.patrolPathId}:${row.serial}`),
);
const w029Links = {
  'zone199-spawn-building-overlap': {
    family: 'environment-aabb-overlap',
    targetPresent: overlapPairIds.has('199:z101:134|199:z101:139'),
    classification: 'aabb-overlap-false-positive-risk',
  },
  'zone199-bridge-ge-bridge05': {
    family: 'source-elevation-bridge',
    targetPresent:
      bridgeInstanceIds.has('199:z101:414')
      && mismatchInstanceIds.has('199:z101:414'),
    classification: 'source-geometry-design',
  },
  'zone199-npc-land-1991328': {
    family: 'npc-sampled-land',
    targetPresent: npcGroupKeys.has('199:1991328'),
    classification: 'runtime-original-semantics-open',
  },
  'zone199-npc-radius-zero-1991158': {
    family: 'npc-radius-zero',
    targetPresent: npcGroupKeys.has('199:1991158'),
    classification: 'runtime-original-semantics-open',
  },
  'zone299-spawn-building-fence': {
    family: 'environment-aabb-overlap',
    targetPresent: overlapPairIds.has('299:z201:185|299:z201:994'),
    classification: 'aabb-overlap-false-positive-risk',
  },
  'zone299-bridge-titanbridge02': {
    family: 'source-elevation-bridge',
    targetPresent:
      bridgeInstanceIds.has('299:z201:48')
      && mismatchInstanceIds.has('299:z201:48'),
    classification: 'source-geometry-design',
  },
  'zone599-patrol-5990310': {
    family: 'patrol-radius-zero-runtime',
    targetPresent: patrolNodeKeys.has('599:5990310:2'),
    classification: 'runtime-original-semantics-open',
  },
};
for (const [probeId, link] of Object.entries(w029Links)) {
  check(`w029.link.${probeId}.target`, link.targetPresent, probeId);
}
const w029CompactProbes = expectedW029ProbeIds.map((probeId) => {
  const probe = w029ProbeById.get(probeId);
  check(`w029.probe.${probeId}.exists`, Boolean(probe), probeId);
  assertEqual(
    `w029.probe.${probeId}.visibleDefect`,
    probe.classification.confirmedVisibleDefect,
    false,
  );
  const screenshotArtifact = screenshotArtifacts[probe.observed.screenshot.path];
  check(
    `w029.probe.${probeId}.screenshotArtifact`,
    Boolean(screenshotArtifact),
    probe.observed.screenshot.path,
  );
  assertEqual(
    `w029.probe.${probeId}.screenshotBytes`,
    probe.observed.screenshot.bytes,
    screenshotArtifact.bytes,
  );
  assertEqual(
    `w029.probe.${probeId}.screenshotSha256`,
    probe.observed.screenshot.sha256,
    screenshotArtifact.sha256,
  );
  const targetMob = probe.observed?.websocket?.targetMob ?? null;
  return {
    id: probe.id,
    zoneId: probe.zoneId,
    category: probe.category,
    target: {
      kind: probe.target.kind,
      pairId: probe.target.pairId ?? null,
      instanceId: probe.target.instanceId ?? null,
      entityId: probe.target.entityId ?? null,
      patrolPathId: probe.target.patrolPathId ?? null,
      assetIds: [...(probe.target.assetIds ?? [])],
    },
    classification: {
      status: probe.classification.status,
      policyDisposition: probe.classification.policyDisposition,
      visualDefectStatus: probe.classification.visualDefectStatus,
      confirmedVisibleDefect: probe.classification.confirmedVisibleDefect,
      evidenceGrade: probe.classification.evidenceGrade,
      openReason: probe.classification.openReason,
      e142Link: w029Links[probeId],
    },
    runtimeObservation: targetMob
      ? {
        id: targetMob.id,
        spawnGroupId: targetMob.spawnGroupId,
        z: targetMob.z,
        resolvedZ: targetMob.resolvedZ,
        terrainZ: targetMob.terrainZ,
        resolutionReason: targetMob.resolutionReason,
        sourceTableZ: targetMob.sourceTableZ,
        sourceTableRadius: targetMob.sourceTableRadius,
      }
      : null,
    screenshot: {
      path: probe.observed.screenshot.path,
      bytes: screenshotArtifact.bytes,
      width: screenshotArtifact.width,
      height: screenshotArtifact.height,
      sha256: screenshotArtifact.sha256,
    },
  };
});
const landNpcObserved = w029ProbeById
  .get('zone199-npc-land-1991328')
  .observed.websocket.targetMob;
const radiusNpcObserved = w029ProbeById
  .get('zone199-npc-radius-zero-1991158')
  .observed.websocket.targetMob;
const patrolObserved = w029ProbeById
  .get('zone599-patrol-5990310')
  .observed.websocket.targetMob;
assertJsonEqual(
  'w029.runtime.landNpc',
  [
    landNpcObserved.resolutionReason,
    round(landNpcObserved.z, 4),
    round(landNpcObserved.terrainZ, 4),
    round(landNpcObserved.sourceTableZ, 4),
    landNpcObserved.sourceTableRadius,
  ],
  ['sampled-land-terrain-z', 52.826, 52.826, 779.686, 200],
);
assertJsonEqual(
  'w029.runtime.radiusZeroNpc',
  [
    radiusNpcObserved.resolutionReason,
    round(radiusNpcObserved.z, 4),
    round(radiusNpcObserved.sourceTableZ, 4),
    radiusNpcObserved.sourceTableRadius,
  ],
  ['radius-zero-table-z', 118.425, 118.425, 0],
);
assertJsonEqual(
  'w029.runtime.patrol',
  [
    patrolObserved.resolutionReason,
    round(patrolObserved.z, 4),
    round(patrolObserved.sourceTableZ, 4),
    patrolObserved.sourceTableRadius,
  ],
  ['radius-zero-table-z', 265.247, 265.247, 0],
);

function parsePe32(buffer) {
  if (buffer[0] !== 0x4d || buffer[1] !== 0x5a) {
    throw new Error('gayax.bin missing MZ header');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('latin1') !== 'PE\0\0') {
    throw new Error('gayax.bin missing PE signature');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeaderOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeaderOffset);
  const imageBase = buffer.readUInt32LE(optionalHeaderOffset + 28);
  const sectionTableOffset = peOffset + 24 + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    sections.push({
      name: buffer
        .subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0.*$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  const mapVirtual = (virtualAddress, length = 1) => {
    const rva = virtualAddress - imageBase;
    const section = sections.find(
      (candidate) => (
        rva >= candidate.virtualAddress
        && rva + length <= candidate.virtualAddress + candidate.rawSize
      ),
    );
    if (!section) {
      throw new Error(`PE VA ${hex(virtualAddress)} is outside raw sections`);
    }
    return section.rawOffset + (rva - section.virtualAddress);
  };
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    mapVirtual,
  };
}

const clientBinary = frozenBuffers.clientBinary;
const peImage = parsePe32(clientBinary);
assertEqual('pe.peOffset', peImage.peOffset, 0x148);
assertEqual('pe.machine', peImage.machine, 0x14c);
assertEqual('pe.sectionCount', peImage.sectionCount, 5);
assertEqual('pe.optionalHeaderSize', peImage.optionalHeaderSize, 224);
assertEqual('pe.magic', peImage.magic, 0x10b);
assertEqual('pe.imageBase', peImage.imageBase, 0x400000);
assertJsonEqual('pe.sectionNames', peImage.sections.map((section) => section.name), [
  '.text',
  '.rdata',
  '.data',
  '.data1',
  '.rsrc',
]);
const peImageEvidence = {
  logicalPath: FROZEN_INPUT_SPECS.clientBinary.logicalPath,
  bytes: clientBinary.length,
  sha256: frozenInputs.clientBinary.sha256,
  peOffset: hex(peImage.peOffset),
  machine: hex(peImage.machine, 4),
  sectionCount: peImage.sectionCount,
  optionalHeaderSize: peImage.optionalHeaderSize,
  optionalMagic: hex(peImage.magic, 4),
  imageBase: hex(peImage.imageBase),
  sections: peImage.sections.map((section) => ({
    name: section.name,
    virtualAddress: hex(section.virtualAddress),
    virtualSize: section.virtualSize,
    rawOffset: hex(section.rawOffset),
    rawSize: section.rawSize,
  })),
};

const CODE_SPAN_SPECS = Object.freeze([
  [
    'e131MisidentifiedTobObjectLoader',
    0x0057_cc70,
    822,
    '33dced4578c43fe3439015095a7748fcac961717e93f4c493d7e076b1dfbf911',
    'retracted-role: E131 mislabeled this span as type4 TOB object placement',
  ],
  [
    'fun0057cc70',
    0x0057_cc70,
    832,
    '1ee133e0a93b04c4f59a3b591a3b9223ab1e8a654e76b05166a011e0ac61bb2a',
    'grass/terrain family metadata path per E88-COR-04',
  ],
  [
    'e131TobBuildingLoaderWindow',
    0x0058_2f90,
    623,
    '1540a22c7a408e2274a329e3cb73bc1db7c2431f28ecb85e124cac52d1591b07',
    'E131 bounded ordinary TOB loader window',
  ],
  [
    'fun00582f90',
    0x0058_2f90,
    656,
    '91b4bef0b1aa27de09214fc8cec83447cd39e8e2287a16ffa0da6ddf2c3f93a8',
    'ordinary TOB loader path A including type7 preparation and calls',
  ],
  [
    'fun00582ed0',
    0x0058_2ed0,
    184,
    '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15',
    'raw coordinate transform/yaw/flags composition called by loaders A and B',
  ],
  [
    'fun00583220',
    0x0058_3220,
    470,
    '4143df090e882cb409ae2f2487037a718dee147afede611db1c2203504be6f9e',
    'ordinary TOB loader path B',
  ],
  [
    'fun00584fd0',
    0x0058_4fd0,
    2_032,
    'a40f871051ba4569262629c49e7820f8e6c0bbc7d42c200f62d9f08ab616d463',
    'loader path A dispatcher with type4 case to FUN_005823b0',
  ],
  [
    'fun005834d0',
    0x0058_34d0,
    1_936,
    '3a9256b5dd7127a59992e3fe2228d9fd30d4d3df2338f080c7a47cd09793cbf8',
    'loader path B dispatcher with type4 case to FUN_005843f0',
  ],
  [
    'fun0057bbe0',
    0x0057_bbe0,
    400,
    '34d0f567cbf0e44fda7c41a34546816ce0cc2db8b3dae45f15908e958eee3136',
    'family metadata helper writing +0x8c then calling FUN_0057cc70',
  ],
  [
    'fun0057bd70',
    0x0057_bd70,
    1_888,
    '102c8507c4934fd075c636b396b57a77f511ec41eb593aafb25bd5e6738ec4af',
    'grass family loader path reached from FUN_0057ac10 and calling FUN_0057bbe0',
  ],
  [
    'fun00424720',
    0x0042_4720,
    48,
    'c948422c11a3991f0bee70b1333f2e04ce49810dca9a6791eb218497e96aa6da',
    'family classifier returning 4 for terrain-family metadata branch',
  ],
  [
    'fun00581850',
    0x0058_1850,
    833,
    'bbd297466b454426e67cc151cadeebaa6038b145c48db8d761bc0c7f1f795037',
    'terrain height/slope sampler called only from grass metadata path among verified spans',
  ],
  [
    'fun005823b0',
    0x0058_23b0,
    480,
    'acb26b7e7c8b372a5043e52d048586633a43dc39df27f7a60d0abb82efb6d428',
    'type4 specials resolution path A',
  ],
  [
    'fun005843f0',
    0x0058_43f0,
    640,
    'e78227625c1d054be7b8de16a9c658fb13c6334a0de1778c52b624d26763d05d',
    'type4 specials resolution path B',
  ],
  [
    'fun0057ac10',
    0x0057_ac10,
    1_024,
    '63a8b56d4cab50acb785f965caf41952017fb4c9299af385ba0f5d705e620728',
    'TOB entry dispatcher reaching ordinary loaders A/B and family loader',
  ],
  [
    'fun00578720',
    0x0057_8720,
    3_184,
    'b02704028db6c3f1ce7e741d9b37d12769fbb3fb90dade941fe6428329434453',
    'client TOB/specials table bootstrap',
  ],
]);
const codeSpans = CODE_SPAN_SPECS.map(
  ([id, start, bytesLength, expectedSha256, role]) => {
    const startOffset = peImage.mapVirtual(start, bytesLength);
    const bytes = clientBinary.subarray(startOffset, startOffset + bytesLength);
    const actualSha256 = sha256(bytes);
    assertEqual(`binary.codeSpan.${id}.bytes`, bytes.length, bytesLength);
    assertEqual(`binary.codeSpan.${id}.sha256`, actualSha256, expectedSha256);
    return {
      id,
      role,
      start: hex(start),
      endInclusive: hex(start + bytesLength - 1),
      bytes: bytes.length,
      sha256: actualSha256,
      match: true,
      roleRetracted: id === 'e131MisidentifiedTobObjectLoader',
    };
  },
);
const codeSpanById = new Map(codeSpans.map((span) => [span.id, span]));

const rawAnchorSpecs = [
  {
    id: 'grassFamilyWriteInstruction',
    address: 0x0057_bd4e,
    length: 6,
    expectedHex: '88908c000000',
    expectedSha256: '7a09cb27cbe24c2cb302c564570e68565d343790d7cacc519f3f69d9c80f740e',
    role: 'stores family byte at object +0x8c in FUN_0057bbe0',
  },
  {
    id: 'grassFamilyWriteCallWindow',
    address: 0x0057_bd4e,
    length: 7,
    expectedHex: '88908c000000e8',
    expectedSha256: 'df355ce03b94c5b17398747071b6a8fe8724a4c4f399cba0fa42d9ace400328d',
    role: 'write instruction plus first opcode byte of the following FUN_0057cc70 call at 0x0057bd54',
  },
  {
    id: 'grassFamilyReadA',
    address: 0x0057_cc95,
    length: 7,
    expectedHex: '0fbebb8c000000',
    expectedSha256: '3ddda04f07864b02901060c216db7dcacac6065191ff63170405ad11e4072431',
    role: 'signed family byte load A from object +0x8c in FUN_0057cc70',
  },
  {
    id: 'grassFamilyReadB',
    address: 0x0057_cdb0,
    length: 7,
    expectedHex: '0fbe838c000000',
    expectedSha256: '366c7c73a1a8935f3bfe76af3e467d1345d5b5585319e3a5a0d42b52d843719a',
    role: 'signed family byte load B from object +0x8c in FUN_0057cc70',
  },
  {
    id: 'familyEquals4BranchA',
    address: 0x0057_cdc0,
    length: 5,
    expectedHex: '83f804755c',
    role: 'cmp family,4 followed by conditional jump after first FUN_00424720 call',
  },
  {
    id: 'familyEquals4BranchB',
    address: 0x0057_ce8f,
    length: 5,
    expectedHex: '83f804755a',
    role: 'cmp family,4 followed by conditional jump after second FUN_00424720 call',
  },
  {
    id: 'rawLoaderAXyzCopy',
    address: 0x0058_30e1,
    length: 14,
    expectedHex: '8d43088b108d4e5089118b500489',
    expectedSha256: '557f3b62b58f05f72d5a58a6157d2bc3a9c56d567867379ecf04a8efa053252d',
    role: 'raw client TOB X/Y/Z copied into entity +0x50/+0x54/+0x58 before transform call',
  },
  {
    id: 'rawLoaderBXyzCopy',
    address: 0x0058_32e6,
    length: 14,
    expectedHex: '8d45088b108d4e5089118b500489',
    expectedSha256: 'a6f5719a0b1690ae0485289df365101152bc50cff9276c80d68e09a741793d3f',
    role: 'second raw client TOB X/Y/Z copy into entity +0x50/+0x54/+0x58 before transform call',
  },
  {
    id: 'sourceType7PrepAndCall',
    address: 0x0058_309f,
    length: 34,
    expectedHex: '43108b4b0c8b53085051894c24208b8e04010000528944241c89542428e82f19ffff',
    expectedSha256: '0b63b2fd77c481236582d179ea054e1e0ab5e219d2af201253f57062d2f2d690',
    role: 'type7 preparation and direct call to 0x005749f0 without a terrain sampler call',
  },
  {
    id: 'grassDetailPathString',
    address: 0x0080_8bc4,
    length: 32,
    expectedText: 'Data/zone/%03d/grass%04d%04d.raw',
    expectedSha256: 'bb4a3c449a62b376b3fe01cc1e2c7f4d61f06c9b6b5812f11341e488d1d60544',
    role: 'grass-family raw detail path literal referenced by the metadata path',
  },
];
const rawAnchors = rawAnchorSpecs.map((spec) => {
  const offset = peImage.mapVirtual(spec.address, spec.length);
  const bytes = clientBinary.subarray(offset, offset + spec.length);
  const actualSha256 = sha256(bytes);
  const actualHex = bytes.toString('hex');
  assertEqual(`binary.rawAnchor.${spec.id}.bytes`, bytes.length, spec.length);
  if (spec.expectedHex) {
    assertEqual(`binary.rawAnchor.${spec.id}.hex`, actualHex, spec.expectedHex);
  }
  if (spec.expectedText) {
    assertEqual(
      `binary.rawAnchor.${spec.id}.text`,
      bytes.toString('latin1'),
      spec.expectedText,
    );
  }
  if (spec.expectedSha256) {
    assertEqual(
      `binary.rawAnchor.${spec.id}.sha256`,
      actualSha256,
      spec.expectedSha256,
    );
  }
  return {
    id: spec.id,
    role: spec.role,
    address: hex(spec.address),
    endInclusive: hex(spec.address + spec.length - 1),
    bytes: bytes.length,
    hex: actualHex,
    ...(spec.expectedText ? { text: bytes.toString('latin1') } : {}),
    sha256: actualSha256,
  };
});
const rawAnchorById = new Map(rawAnchors.map((anchor) => [anchor.id, anchor]));

const CALL_ANCHOR_SPECS = Object.freeze([
  ['ac10-to-builderB', 'FUN_0057ac10', 0x0057_ae53, 0x0058_3220],
  ['ac10-to-builderA', 'FUN_0057ac10', 0x0057_aeeb, 0x0058_2f90],
  ['builderB-to-dispatcher', 'FUN_00583220', 0x0058_3253, 0x0058_34d0],
  ['builderA-to-dispatcher', 'FUN_00582f90', 0x0058_3009, 0x0058_4fd0],
  ['builderA-to-transform', 'FUN_00582f90', 0x0058_30fb, 0x0058_2ed0],
  ['builderB-to-transform', 'FUN_00583220', 0x0058_3300, 0x0058_2ed0],
  ['type7-prep-to-target', 'FUN_00582f90', 0x0058_30bc, 0x0057_49f0],
  ['ac10-to-familyLoader', 'FUN_0057ac10', 0x0057_adf3, 0x0057_bd70],
  ['familyHelper-to-familyLoader', 'FUN_0057bbe0', 0x0057_bd54, 0x0057_cc70],
  ['familyLoader-to-helperA', 'FUN_0057bd70', 0x0057_c19d, 0x0057_bbe0],
  ['familyLoader-to-helperB', 'FUN_0057bd70', 0x0057_c314, 0x0057_bbe0],
  ['familyMetadata-to-classifierA', 'FUN_0057cc70', 0x0057_cdb8, 0x0042_4720],
  ['familyMetadata-to-classifierB', 'FUN_0057cc70', 0x0057_ce87, 0x0042_4720],
  ['familyMetadata-to-samplerA', 'FUN_0057cc70', 0x0057_cdf3, 0x0058_1850],
  ['familyMetadata-to-samplerB', 'FUN_0057cc70', 0x0057_cec2, 0x0058_1850],
  ['dispatcherA-case4-to-specialA', 'FUN_00584fd0', 0x0058_5457, 0x0058_23b0],
  ['dispatcherB-case4-to-specialB', 'FUN_005834d0', 0x0058_38e2, 0x0058_43f0],
]);
const callAnchors = CALL_ANCHOR_SPECS.map(
  ([id, caller, callsite, target]) => {
    const offset = peImage.mapVirtual(callsite, 5);
    const opcode = clientBinary.readUInt8(offset);
    const displacement = clientBinary.readInt32LE(offset + 1);
    const actualTarget = (callsite + 5 + displacement) >>> 0;
    assertEqual(`binary.call.${id}.opcode`, opcode, 0xe8);
    assertEqual(`binary.call.${id}.target`, actualTarget, target);
    return {
      id,
      caller,
      callsite: hex(callsite),
      target: hex(target),
      resolvedTarget: hex(actualTarget),
      opcode: hex(opcode, 2),
      passed: true,
    };
  },
);
const callAnchorById = new Map(callAnchors.map((anchor) => [anchor.id, anchor]));

function scanDirectCalls(start, length, target) {
  const startOffset = peImage.mapVirtual(start, length);
  const sites = [];
  for (let index = 0; index <= length - 5; index += 1) {
    if (clientBinary.readUInt8(startOffset + index) !== 0xe8) continue;
    const displacement = clientBinary.readInt32LE(startOffset + index + 1);
    const resolved = (start + index + 5 + displacement) >>> 0;
    if (resolved === target) sites.push(start + index);
  }
  return sites.map((site) => hex(site));
}
const familyReachScans = {
  'FUN_0057ac10->FUN_0057bd70': scanDirectCalls(0x0057_ac10, 1_024, 0x0057_bd70),
  'FUN_0057bd70->FUN_0057bbe0': scanDirectCalls(0x0057_bd70, 1_888, 0x0057_bbe0),
  'FUN_0057bbe0->FUN_0057cc70': scanDirectCalls(0x0057_bbe0, 400, 0x0057_cc70),
  'FUN_0057cc70->FUN_00424720': scanDirectCalls(0x0057_cc70, 832, 0x0042_4720),
  'FUN_0057cc70->FUN_00581850': scanDirectCalls(0x0057_cc70, 832, 0x0058_1850),
  'FUN_00582f90->FUN_00581850': scanDirectCalls(0x0058_2f90, 656, 0x0058_1850),
  'FUN_00583220->FUN_00581850': scanDirectCalls(0x0058_3220, 470, 0x0058_1850),
};
assertJsonEqual('binary.familyReachScans', familyReachScans, {
  'FUN_0057ac10->FUN_0057bd70': ['0x0057adf3'],
  'FUN_0057bd70->FUN_0057bbe0': ['0x0057c19d', '0x0057c314'],
  'FUN_0057bbe0->FUN_0057cc70': ['0x0057bd54'],
  'FUN_0057cc70->FUN_00424720': ['0x0057cdb8', '0x0057ce87'],
  'FUN_0057cc70->FUN_00581850': ['0x0057cdf3', '0x0057cec2'],
  'FUN_00582f90->FUN_00581850': [],
  'FUN_00583220->FUN_00581850': [],
});

const TABLE_BASE_ANCHORS = Object.freeze([
  ['trees', 0x5e1c, 64, [0x0057_8eb8]],
  ['grass', 0x611c, 64, [0x0057_8ed3, 0x0057_8f5a]],
  ['building', 0x641c, 150, [0x0057_8eeb, 0x0057_8f72]],
  ['objects', 0x6b24, 400, [0x0057_8f03, 0x0057_8f8a]],
  ['specials', 0x7de4, 150, [0x0057_8f1b, 0x0057_8fa2]],
  ['noconvert', 0x84ec, 30, [0x0057_8f34, 0x0057_8fbb]],
]);
const tableBaseEvidence = TABLE_BASE_ANCHORS.map(
  ([table, expectedOffset, capacity, sites]) => {
    const locations = sites.map((site) => {
      const offset = peImage.mapVirtual(site, 4);
      const actualOffset = clientBinary.readUInt32LE(offset);
      assertEqual(`binary.table.${table}.${hex(site)}`, actualOffset, expectedOffset);
      return {
        site: hex(site),
        actualOffset: hex(actualOffset),
        passed: actualOffset === expectedOffset,
      };
    });
    return {
      table,
      objectRelativeOffset: hex(expectedOffset),
      capacity,
      capacityProvenance: 'E88-COR-02 inherited; offsets independently re-read from gayax.bin',
      locations,
      passed: true,
    };
  },
);

const transformFixtureBounds = Object.freeze({
  min: Object.freeze([-5, -2, -5]),
  max: Object.freeze([5, 10, 5]),
});
const transformFixtureRecord = Object.freeze({
  assetId: 'fixture-e142',
  sourceZoneId: 'fixture',
  x: 10,
  y: 20,
  flags: 0,
  derivedTransform: Object.freeze({
    scale: 1,
    yawRadians: 0,
  }),
});
function buildTransformFixture(elevation, anchorToTerrain) {
  const options = {
    elevation,
    bounds: transformFixtureBounds,
    recommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
    anchorToTerrain,
  };
  const resolved = resolveEnvironmentPlacement(transformFixtureRecord, options);
  const built = buildEnvironmentModelMatrix(transformFixtureRecord, options);
  assertJsonEqual(
    `fixture.${anchorToTerrain ? 'anchored' : 'source'}.placementParity`,
    built.placement,
    resolved,
  );
  return {
    input: {
      elevation,
      bounds: {
        min: [...transformFixtureBounds.min],
        max: [...transformFixtureBounds.max],
      },
      recommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
      anchorToTerrain,
    },
    placement: {
      scale: round(built.placement.scale, 6),
      groundOffset: round(built.placement.groundOffset, 6),
      collisionApplied: built.placement.collisionApplied,
      terrainAnchored: built.placement.terrainAnchored,
      elevationAuthoritative: built.placement.elevationAuthoritative,
      rotationAuthoritative: built.placement.rotationAuthoritative,
    },
    matrix: Array.from(built.matrix, (value) => round(value, 6)),
  };
}
const sourceElevationFixture = buildTransformFixture(12, false);
const anchoredTerrainFixture = buildTransformFixture(50, true);
assertJsonEqual('fixture.source.placement', sourceElevationFixture.placement, {
  scale: 0.05,
  groundOffset: 0,
  collisionApplied: false,
  terrainAnchored: false,
  elevationAuthoritative: true,
  rotationAuthoritative: true,
});
assertJsonEqual('fixture.source.matrix', sourceElevationFixture.matrix, [
  0.05, 0, 0, 0,
  0, 0.05, 0, 0,
  0, 0, 0.05, 0,
  10, 12, 20, 1,
]);
assertJsonEqual('fixture.anchored.placement', anchoredTerrainFixture.placement, {
  scale: 0.05,
  groundOffset: 2,
  collisionApplied: false,
  terrainAnchored: true,
  elevationAuthoritative: false,
  rotationAuthoritative: true,
});
assertJsonEqual('fixture.anchored.matrix', anchoredTerrainFixture.matrix, [
  0.05, 0, 0, 0,
  0, 0.05, 0, 0,
  0, 0, 0.05, 0,
  10, 50.099998, 20, 1,
]);
assertApprox('fixture.anchored.matrixY', anchoredTerrainFixture.matrix[13], 50.1, 1e-5);

const binarySourceGeometryContractDocument = {
  schema: 'gayax.e142.binary-source-geometry-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  peImage: peImageEvidence,
  correction: {
    id: 'E88-COR-04',
    subject: 'FUN_0057cc70 and grass/terrain family attribution',
    priorClaim: {
      evidence: 'E131',
      codeSpanId: 'e131MisidentifiedTobObjectLoader',
      claimedRole: 'type4 TOB object placement and two terrain-height sample calls',
      span: codeSpanById.get('e131MisidentifiedTobObjectLoader'),
      disposition: 'role retracted by E142; E131 bytes remain immutable and correctly hashed',
    },
    correctedClaim: {
      evidence: 'E88-COR-04 + E142 independent PE32 re-read',
      functionSpan: codeSpanById.get('fun0057cc70'),
      role:
        'grass/terrain family metadata path reached from FUN_0057bbe0/FUN_0057bd70; not the .tob type4 building loader',
      familyWrite: rawAnchorById.get('grassFamilyWriteInstruction'),
      familyWriteCallWindow: rawAnchorById.get('grassFamilyWriteCallWindow'),
      familyReadA: rawAnchorById.get('grassFamilyReadA'),
      familyReadB: rawAnchorById.get('grassFamilyReadB'),
      familyClassifierCalls: [
        callAnchorById.get('familyMetadata-to-classifierA'),
        callAnchorById.get('familyMetadata-to-classifierB'),
      ],
      familyEquals4Branches: [
        rawAnchorById.get('familyEquals4BranchA'),
        rawAnchorById.get('familyEquals4BranchB'),
      ],
      terrainSamplerCalls: [
        callAnchorById.get('familyMetadata-to-samplerA'),
        callAnchorById.get('familyMetadata-to-samplerB'),
      ],
      grassDetailPath: rawAnchorById.get('grassDetailPathString'),
      reachability: {
        chain: [
          'FUN_0057ac10',
          'FUN_0057bd70',
          'FUN_0057bbe0',
          'FUN_0057cc70',
        ],
        state4Boundary:
          'E88-COR-04 identifies entry state4; E142 independently verifies the direct callsite chain but does not rename the state enum.',
        directCallSites: familyReachScans,
      },
    },
  },
  codeSpans,
  rawAnchors,
  callAnchors,
  rawTobLoaderCoordinateFlow: {
    loaderA: {
      functionSpan: codeSpanById.get('fun00582f90'),
      transformCall: callAnchorById.get('builderA-to-transform'),
      dispatcherCall: callAnchorById.get('builderA-to-dispatcher'),
      dispatcherType4Path: [
        callAnchorById.get('dispatcherA-case4-to-specialA'),
        codeSpanById.get('fun005823b0'),
      ],
      rawXyzCopy: rawAnchorById.get('rawLoaderAXyzCopy'),
      destinationFields: ['+0x50', '+0x54', '+0x58'],
      directTerrainSamplerCalls: familyReachScans['FUN_00582f90->FUN_00581850'],
    },
    loaderB: {
      functionSpan: codeSpanById.get('fun00583220'),
      transformCall: callAnchorById.get('builderB-to-transform'),
      dispatcherCall: callAnchorById.get('builderB-to-dispatcher'),
      dispatcherType4Path: [
        callAnchorById.get('dispatcherB-case4-to-specialB'),
        codeSpanById.get('fun005843f0'),
      ],
      rawXyzCopy: rawAnchorById.get('rawLoaderBXyzCopy'),
      destinationFields: ['+0x50', '+0x54', '+0x58'],
      directTerrainSamplerCalls: familyReachScans['FUN_00583220->FUN_00581850'],
    },
    type7Path: {
      preparationAndCall: rawAnchorById.get('sourceType7PrepAndCall'),
      targetCall: callAnchorById.get('type7-prep-to-target'),
      targetSpanBoundary:
        'FUN_005749f0 target span is not part of the independently hashed span set; E142 pins the caller-side preparation/call bytes and call target.',
      directTerrainSamplerCalls: familyReachScans['FUN_00582f90->FUN_00581850'],
    },
    conclusion: {
      rawSourceCoordinatesDirectlyCopied: true,
      ordinaryLoaderCallsTerrainSampler: false,
      grassFamilyMetadataCallsTerrainSampler: true,
      boundary:
        'The pinned loader spans copy raw .tob clientWorldX/Y/elevation into entity fields and call the transform composer; FUN_00581850 appears only in the separately reached grass/terrain metadata function.',
    },
  },
  tableBootstrap: {
    functionSpan: codeSpanById.get('fun00578720'),
    tables: tableBaseEvidence,
    boundary:
      'Table object-relative displacements are independently read from binary immediates. Capacities remain inherited from E88-COR-02; group-table offsets are not asserted here.',
  },
  typeDispatch: {
    establishedRows: [
      { type: 0, label: 'trees', rawLoader: 'FUN_00582f90/FUN_00583220' },
      { type: 1, label: 'grass' },
      { type: 2, label: 'building' },
      { type: 3, label: 'objects' },
      { type: 4, label: 'specials', resolution: 'E88 specials.txt -> specials.grs; unrelated to family==4' },
      { type: 6, label: 'noconvert' },
      { type: 7, label: 'vegetation-type7', currentWebConversion: 'convertType7Record -> synthetic type0' },
      { type: 10, label: 'color-effect-entity' },
      { type: 100, label: 'group0' },
      { type: 101, label: 'group1' },
      { type: 102, label: 'group2' },
      { type: 103, label: 'group3' },
    ],
    rawTobObservedTypes: rawTobAggregate.typeCounts,
    boundary:
      'Type 4 .tob resolution and grass/terrain family==4 are separate mechanisms; no join between type7 or family metadata and ObjectSpawn is claimed.',
  },
  currentWebTransformPolicy: {
    sourceAnchors: sourceAnchors.filter((anchor) => (
      /environment|qa|worldRenderer|mesh|importer|vegetation/i.test(anchor.id)
    )),
    meshNormalization: {
      preserveOrigin: 'direct building models',
      preserveXzBottomY: 'other environment, vegetation and scatter model packages',
      source: workspaceSources.environmentMesh.path,
    },
    deterministicFixture: {
      record: transformFixtureRecord,
      bounds: transformFixtureBounds,
      sourceElevation: sourceElevationFixture,
      anchoredTerrain: anchoredTerrainFixture,
    },
  },
  attributionConclusion: {
    webTransformDrift:
      '3,675 mismatch candidates are scatter/vegetation records whose mapped source elevation differs from real terrain and which both QA and Web renderer place at terrain origin.',
    sourceGeometryDesign:
      '883 mismatch candidates preserve source elevation in Web; mismatch to terrain is a source-coordinate/geometry design candidate, not proof of a runtime relocation bug.',
    noVisibleDefectProof: true,
    noHeightPivotChangeAuthorized: true,
    evidenceGrade: 'A/B-static/C-open-runtime',
  },
};

const RESIDUAL_CATALOG = Object.freeze([
  {
    id: 'E142-R01',
    area: 'web-transform-drift-product-policy',
    status: 'open',
    evidenceGrade: 'A/B-static/C-open',
    counts: {
      mismatchCandidates: 3_675,
      mappedScatterVegetationPopulation: 11_775,
    },
    finding:
      'Web QA/renderer terrain anchoring explains 3,675 static mismatch candidates and affects 11,775 mapped scatter/vegetation placements, but this verifier makes no product change.',
    requirement:
      'Before changing transform policy, obtain explicit product acceptance plus original render or collision proof for representative assets and preserve source elevation evidence.',
    acceptance:
      'No renderer, layout, mesh, import, pivot, elevation or collision code is modified in E142.',
    nextEvidence:
      'Original client render comparison and triangle-level terrain support audit under the declared product policy.',
  },
  {
    id: 'E142-R02',
    area: 'source-elevation-geometry-and-bridges',
    status: 'open',
    evidenceGrade: 'A/B-static/C-open',
    counts: {
      mismatchCandidates: 883,
      building: 552,
      environmentGroup: 279,
      bridge: 52,
    },
    finding:
      '883 mismatches are records whose source elevation remains authoritative in Web; internal terrain disagreement is not visible defect or collision proof.',
    requirement:
      'Keep building/group/bridge source transforms unless original client render, mesh triangle collision or terrain contact evidence proves a defect.',
    acceptance:
      'Sources marked source-elevation-authoritative remain unchanged.',
    nextEvidence:
      'Per-asset original render and triangle/terrain intersection review, especially the 52 bridge-related candidates.',
  },
  {
    id: 'E142-R03',
    area: 'aabb-overlap-screenings',
    status: 'open',
    evidenceGrade: 'C',
    counts: {
      overlapPairs: 609,
      w029FixedFrames: 2,
      confirmedVisibleDefects: 0,
    },
    finding:
      '609 rotated/composite world-AABB overlaps remain false-positive-risk candidates; two W029 fixed frames do not confirm visible interpenetration.',
    requirement:
      'Perform triangle-level intersection and original-camera comparison before treating any pair as a visible or collision defect.',
    acceptance:
      'No overlap pair is relabeled as a confirmed visible defect or triggers relocation.',
    nextEvidence:
      'Per-pair triangle intersection and multi-view original-client visual arbitration.',
  },
  {
    id: 'E142-R04',
    area: 'npc-runtime-original-semantics',
    status: 'open',
    evidenceGrade: 'A-for-data-policy/C-for-original-runtime',
    counts: {
      over10SpawnGroups: 1_056,
      radiusZeroTableZ: 804,
      sampledLandTerrainZ: 159,
      sampledWaterTableZ: 92,
      noMobOrNonNpc: 1,
    },
    finding:
      'Current Web resolver policy explains all 1,056 static NPC over-10 groups, but original server/client placement semantics remain unproved for table-Z branches.',
    requirement:
      'Preserve radius-zero, water, out-of-bounds, missing-terrain and non-mob branches until original runtime or protocol evidence establishes their intended Z.',
    acceptance:
      'No NPC Z or spawn policy is changed; W029 contributes only two fixed-frame observations.',
    nextEvidence:
      'Original server spawn/movement execution and client packet/render comparison for each policy class.',
  },
  {
    id: 'E142-R05',
    area: 'patrol-5990310-original-update-semantics',
    status: 'open',
    evidenceGrade: 'A-for-static-data/C-for-original-runtime',
    counts: {
      outlierPathCount: 1,
      outlierNodes: 4,
      serials: [2, 3, 4, 5],
      runtimeTableZ: 265.247,
    },
    finding:
      'Zone 599 path 5990310 has four static PatrolNode Z values about 11.7 units below terrain, while radius-zero runtime movement pins the observed entity to spawn-group table Z 265.247.',
    requirement:
      'Do not rewrite patrol nodes or radius-zero movement until original patrol update, interpolation and interpolation-to-client semantics are established.',
    acceptance:
      'Patrol data, spawn group and runtime resolver remain unchanged.',
    nextEvidence:
      'Original server patrol tick, movement packet and client path rendering trace.',
  },
  {
    id: 'E142-R06',
    area: 'raw-tob-exceptions',
    status: 'open',
    evidenceGrade: 'A-for-raw-data/C-for-policy',
    counts: {
      total: 23,
      environmentOutOfBounds: 9,
      scatterOutOfBounds: 2,
      vegetationUnresolved: 4,
      scatterUnresolved: 8,
    },
    finding:
      '23 raw TOB exceptions remain outside the 12,873 mapped grounding baseline and are not converted into zero-candidate or mapped-count claims.',
    requirement:
      'Resolve out-of-bounds and missing-table-reference policy separately from mapped grounding attribution.',
    acceptance:
      'Raw exception identities and counts remain explicit and disjoint from mapped records.',
    nextEvidence:
      'Per-record source table and bounds-policy adjudication.',
  },
  {
    id: 'E142-R07',
    area: 'grass-family-type7-downstream-matrix',
    status: 'open',
    evidenceGrade: 'A/B-static/C-open',
    counts: {
      grassFamilyMetadataFunctionsVerified: 6,
      type7Records: 3_488,
      anchoredType7MismatchCandidates: 1_835,
    },
    finding:
      'E88-COR-04 correctly separates grass/terrain family metadata from .tob type4, and the raw loader spans preserve source coordinates; full grass-family geometry matrix and type7 pivot/GPU behavior remain unproved.',
    requirement:
      'Continue from the verified call chain into downstream matrix construction and rendered grass/type7 geometry instead of resuming the retracted type4 label.',
    acceptance:
      'E142 retracts the E131 label without editing E131 bytes or any product geometry path.',
    nextEvidence:
      'Single grass-family and type7 fixture through mesh matrix, pivot normalization and original/Web render comparison.',
  },
  {
    id: 'E142-R08',
    area: 'eleven-active-interiors-unaudited',
    status: 'open',
    evidenceGrade: 'A-for-inventory/C-open',
    counts: {
      activeZones: 17,
      mappedBaselineAuditedZones: 6,
      explicitlyUnauditedActiveInteriors: 11,
    },
    finding:
      'Active interiors 120, 121, 122, 131, 220, 221, 222, 320, 321, 322 and 520 have no mapped grounding baseline in E131/RF-W027/E142; their grounding counts are null, not zero.',
    requirement:
      'Build mapped layouts and run grounding attribution for each active interior before claiming numeric closure over all 17 active zones.',
    acceptance:
      'The zone matrix contains all 17 rows, marks 11 as explicitly unaudited, and does not fabricate zero counts.',
    nextEvidence:
      'Mapped per-interior scene layout extraction and terrain/authority audit.',
  },
]);

const DECISIONS = Object.freeze([
  {
    id: 'E142-D01',
    area: 'binary-attribution-correction',
    decision:
      'Retract E131 role label for 0x0057cc70..0x0057cfa5 and adopt E88-COR-04: FUN_0057cc70 is the grass/terrain family metadata path, not the .tob type4 building loader.',
    evidenceGrade: 'A-binary-static',
    residualIds: ['E142-R07'],
  },
  {
    id: 'E142-D02',
    area: 'mapped-scatter-vegetation',
    decision:
      'Classify all 3,675 terrain-anchored-origin mismatch candidates as web-transform-drift; retain the 11,775 mapped scatter/vegetation population as the affected policy surface.',
    evidenceGrade: 'A/B-static/C-runtime-open',
    residualIds: ['E142-R01'],
  },
  {
    id: 'E142-D03',
    area: 'source-elevation-records',
    decision:
      'Classify all 883 source-elevation-authoritative mismatch candidates as source-geometry-design candidates and preserve their source transforms.',
    evidenceGrade: 'A/B-static/C-runtime-open',
    residualIds: ['E142-R02'],
  },
  {
    id: 'E142-D04',
    area: 'bounds-overlap',
    decision:
      'Classify all 609 AABB overlap pairs as aabb-overlap-false-positive-risk and keep visible-defect status open.',
    evidenceGrade: 'C-screening',
    residualIds: ['E142-R03'],
  },
  {
    id: 'E142-D05',
    area: 'npc-runtime',
    decision:
      'Classify all 1,056 NPC over-10 groups as runtime-original-semantics-open while preserving the current deterministic resolver branch attribution.',
    evidenceGrade: 'A-data-policy/C-original-runtime',
    residualIds: ['E142-R04'],
  },
  {
    id: 'E142-D06',
    area: 'patrol-runtime',
    decision:
      'Classify the four Zone 599 path 5990310 outlier nodes as runtime-original-semantics-open and record the radius-zero table-Z divergence.',
    evidenceGrade: 'A-static-data/C-original-runtime',
    residualIds: ['E142-R05'],
  },
  {
    id: 'E142-D07',
    area: 'raw-exceptions-and-w029-boundary',
    decision:
      'Keep 23 raw exceptions outside mapped grounding counts and treat the seven W029 frames as C-level fixed-frame screening with zero confirmed visible defects.',
    evidenceGrade: 'A-raw/C-browser-frame',
    residualIds: ['E142-R06', 'E142-R03', 'E142-R04', 'E142-R05'],
  },
  {
    id: 'E142-D08',
    area: 'active17-coverage',
    decision:
      'Enumerate all 17 active zones, report six mapped-baseline audits, and mark eleven active interiors explicitly unaudited with null counts.',
    evidenceGrade: 'A-inventory/C-open',
    residualIds: ['E142-R08'],
  },
]);

const FINDINGS = Object.freeze([
  {
    id: 'E142-F01',
    topic: 'active17-coverage',
    statement:
      'The active runtime inventory contains 17 zones: six mapped-baseline zones are audited here and 11 active interiors remain explicitly unaudited, with no zero fabrication.',
  },
  {
    id: 'E142-F02',
    topic: 'environment-mismatch-attribution',
    statement:
      'All 4,558 RF-W027/RF-W029 grounding mismatch candidates are reproduced and split exactly into 3,675 web-transform-drift and 883 source-geometry-design candidates.',
  },
  {
    id: 'E142-F03',
    topic: 'terrain-delta-surface',
    statement:
      'Among all 11,775 mapped scatter/vegetation placements, 10,879 source elevations differ from real terrain by more than 0.01 and 3,233 by more than 10; 547 are within 0.0005.',
  },
  {
    id: 'E142-F04',
    topic: 'binary-correction',
    statement:
      'Independent PE32 re-read verifies E88-COR-04: FUN_0057cc70 writes/reads grass-family byte +0x8c, calls FUN_00424720 twice, and calls FUN_00581850 twice; it is not a .tob type4 loader.',
  },
  {
    id: 'E142-F05',
    topic: 'raw-coordinate-preservation',
    statement:
      'Both ordinary TOB loader spans copy raw client XYZ into +0x50/+0x54/+0x58 and call FUN_00582ed0 without calling FUN_00581850; the type7 preparation calls 0x005749f0 directly.',
  },
  {
    id: 'E142-F06',
    topic: 'aabb-screening',
    statement:
      'All 609 overlap pairs are reproduced; 330 are building|building, 236 environment-group|environment-group, and 43 involve bridges. Two W029 fixed frames confirm no visible defect.',
  },
  {
    id: 'E142-F07',
    topic: 'npc-patrol-raw',
    statement:
      'The 1,056 NPC over-10 groups, four patrol nodes on path 5990310 and 23 raw exceptions are attributed without authorizing any height, pivot or collision change.',
  },
  {
    id: 'E142-F08',
    topic: 'runtime-boundary',
    statement:
      'Static closure of source-coordinate attribution does not close original-client render, triangle collision, server patrol semantics, or the 11 unaudited active interiors.',
  },
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  {
    id: 'E142-I01',
    area: 'independent-input-and-binary-verification',
    requirement:
      'Pin all frozen inputs, independently re-read raw TOB files and PE32 spans/calls, and verify E88-COR-04 without modifying E131 or E88 artifacts.',
    residualIds: ['E142-R07'],
  },
  {
    id: 'E142-I02',
    area: 'candidate-enumeration-and-classification',
    requirement:
      'Recompute all six mapped-zone environment mismatch, overlap, bridge, NPC and patrol populations with current deterministic modules and exact-set comparison to RF-W027.',
    residualIds: ['E142-R01', 'E142-R02', 'E142-R03', 'E142-R04', 'E142-R05'],
  },
  {
    id: 'E142-I03',
    area: 'active17-coverage-honesty',
    requirement:
      'Enumerate all 17 active zones and distinguish six audited mapped zones from eleven explicitly unaudited active interiors whose numeric counts remain null.',
    residualIds: ['E142-R08'],
  },
  {
    id: 'E142-I04',
    area: 'browser-frame-linkage',
    requirement:
      'Verify all seven frozen W029 screenshots, PNG dimensions and target links while preserving the C-level fixed-frame boundary and zero confirmed visible defects.',
    residualIds: ['E142-R03', 'E142-R04', 'E142-R05'],
  },
  {
    id: 'E142-I05',
    area: 'raw-exception-separation',
    requirement:
      'Keep the 23 raw exceptions disjoint from mapped records and report their exact categories and identities.',
    residualIds: ['E142-R06'],
  },
  {
    id: 'E142-I06',
    area: 'exact-set-determinism-and-readback',
    requirement:
      'Emit exactly six deterministic JSON files with manifest self-exclusion, manifest-hash non-occurrence in other files, byte-exact readback and negative tamper rejection.',
    residualIds: [
      'E142-R01',
      'E142-R02',
      'E142-R03',
      'E142-R04',
      'E142-R05',
      'E142-R06',
      'E142-R07',
      'E142-R08',
    ],
  },
]);

const w029ProbeCountByZone = countBy(w029CompactProbes, (probe) => probe.zoneId);
const rawExceptionCountByZone = countBy(
  rawExceptionRows,
  (row) => row.instanceId.split(':')[0],
);
const npcOver10CountByZone = countBy(npcRows, (row) => row.zoneId);
const patrolOutlierCountByZone = countBy(patrolOutliers, (row) => row.zoneId);
const activeZoneRows = ACTIVE_ZONE_IDS.map((numericZoneId) => {
  const zoneId = String(numericZoneId);
  const authority = activeAuthorityById.get(zoneId);
  const base = {
    zoneId,
    name: authority.name,
    displayName: authority.displayName,
    authorityClass: authority.authorityClass,
    runtimeAvailability: authority.runtimeAvailability,
    parentZoneId: authority.parentZoneId,
    isParentZone: authority.isParentZone,
  };
  if (!MAPPED_ZONE_IDS.includes(zoneId)) {
    return {
      ...base,
      auditStatus: 'explicitly-unaudited-active-interior',
      mappedBaselineZone: false,
      counts: null,
      w029Probes: null,
      auditBoundary:
        'E131/RF-W027/RF-W029/E142 define no mapped grounding baseline for this active interior. Null means unaudited, not zero candidates.',
      residualIds: ['E142-R08'],
    };
  }
  const audit = environmentAuditRows[zoneId];
  const residualIds = [];
  if (audit.mismatchClassification.webTransformDrift > 0) residualIds.push('E142-R01');
  if (audit.mismatchClassification.sourceGeometryDesign > 0) residualIds.push('E142-R02');
  if (audit.boundsOverlap > 0) residualIds.push('E142-R03');
  if ((npcOver10CountByZone[zoneId] ?? 0) > 0) residualIds.push('E142-R04');
  if ((patrolOutlierCountByZone[zoneId] ?? 0) > 0) residualIds.push('E142-R05');
  return {
    ...base,
    auditStatus: 'audited-mapped-baseline',
    mappedBaselineZone: true,
    sourceZoneIds: modernCompositions[zoneId],
    counts: {
      ...audit,
      rawExceptionsOutsideMapped: rawExceptionCountByZone[zoneId] ?? 0,
    },
    w029Probes: {
      count: w029ProbeCountByZone[zoneId] ?? 0,
      confirmedVisibleDefects: 0,
      probeIds: w029CompactProbes
        .filter((probe) => probe.zoneId === zoneId)
        .map((probe) => probe.id),
    },
    residualIds,
  };
});
assertEqual('zoneRows.total', activeZoneRows.length, 17);
assertEqual(
  'zoneRows.audited',
  activeZoneRows.filter((row) => row.mappedBaselineZone).length,
  6,
);
assertEqual(
  'zoneRows.unaudited',
  activeZoneRows.filter((row) => row.counts === null).length,
  11,
);
assertEqual(
  'zoneRows.unauditedHaveNullCounts',
  activeZoneRows
    .filter((row) => row.auditStatus === 'explicitly-unaudited-active-interior')
    .every((row) => row.counts === null && row.w029Probes === null),
  true,
);

const auditedEnvironmentTotals = {
  environment: rawsLength('environment'),
  vegetation: rawsLength('vegetation'),
  scatter: rawsLength('scatter'),
};
const mappedGroundingTotals = {
  checked: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].checked, 0),
  unresolved: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].unresolved, 0),
  bridgeRelated: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].bridgeRelated, 0),
  floating: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].floating, 0),
  terrainPenetration: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].terrainPenetration, 0),
  unevenSupport: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].unevenSupport, 0),
  groundingMismatch: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].groundingMismatch, 0),
  boundsOverlap: MAPPED_ZONE_IDS.reduce((total, zoneId) => total + environmentAuditRows[zoneId].boundsOverlap, 0),
};
assertEqual('totals.checked', mappedGroundingTotals.checked, 12_873);
assertEqual('totals.floating', mappedGroundingTotals.floating, 80);
assertEqual('totals.penetration', mappedGroundingTotals.terrainPenetration, 3_986);
assertEqual('totals.uneven', mappedGroundingTotals.unevenSupport, 3_235);
assertEqual('totals.mismatch', mappedGroundingTotals.groundingMismatch, 4_558);
assertEqual('totals.overlap', mappedGroundingTotals.boundsOverlap, 609);
assertEqual('totals.bridge', mappedGroundingTotals.bridgeRelated, 52);

const zoneAttributionMatrixDocument = {
  schema: 'gayax.e142.zone-attribution-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  coverage: {
    activeZoneIds: ACTIVE_ZONE_IDS.map(String),
    activeZoneCount: ACTIVE_ZONE_IDS.length,
    auditedMappedZoneIds: [...MAPPED_ZONE_IDS],
    auditedMappedZoneCount: MAPPED_ZONE_IDS.length,
    explicitlyUnauditedActiveInteriorIds: [...UNAUDITED_ACTIVE_INTERIOR_IDS],
    explicitlyUnauditedActiveInteriorCount: UNAUDITED_ACTIVE_INTERIOR_IDS.length,
    mappedAuditRecordCount: 12_873,
    rawTobSourceFileCount: 39,
    rawTobRecordCount: 14_455,
    rawExceptionCount: 23,
    unauditedCountsRepresentZero: false,
    boundary:
      'All 17 active zones are enumerated. Only the six mapped E131/RF-W027 baseline zones have numeric grounding results; eleven active interiors remain explicitly unaudited with null counts.',
  },
  authority: {
    activeZoneIds: [...ACTIVE_ZONE_IDS],
    parentZoneIds: [...PARENT_ZONE_IDS],
    modernCompositions,
  },
  aggregate: {
    auditedZoneCount: 6,
    explicitlyUnauditedActiveInteriorCount: 11,
    layerTotals: auditedEnvironmentTotals,
    mappedGrounding: mappedGroundingTotals,
    mismatchByClassification: {
      'web-transform-drift': mismatchAnchoredRows.length,
      'source-geometry-design': mismatchSourceRows.length,
    },
    eligibilityCounts: {
      mappedEnvironmentRecords: 1_098,
      mappedVegetationRecords: 5_649,
      mappedScatterRecords: 6_126,
      mappedRecords: 12_873,
      rawTobRecordsOutsideMapped: 1_582,
    },
  },
  zones: activeZoneRows,
};

function mappedDeltaDocument(bucket) {
  const thresholds = deltaThresholdCounts(bucket.deltas);
  const finiteDeltas = bucket.deltas.filter(Number.isFinite);
  return {
    count: finiteDeltas.length,
    withinTolerance0_0005: thresholds.withinTolerance0_0005,
    above0_01: thresholds.above0_01,
    above1: thresholds.above1,
    above3: thresholds.above3,
    above10: thresholds.above10,
    meanAbsoluteDelta: finiteDeltas.length
      ? round(
        finiteDeltas.reduce((total, value) => total + value, 0)
        / finiteDeltas.length,
        6,
      )
      : null,
    maxAbsoluteDelta: finiteDeltas.length
      ? round(bucket.max === -Infinity ? Math.max(...finiteDeltas) : bucket.max, 4)
      : null,
    maxInstanceId: bucket.maxInstanceId,
    unavailableCount: bucket.unavailableCount,
  };
}

const candidateRowsByZoneAndId = (left, right) => (
  Number(left.zoneId) - Number(right.zoneId)
  || String(left.instanceId).localeCompare(String(right.instanceId), 'en')
);
const sortedAnchoredMismatchRows = [...mismatchAnchoredRows].sort(candidateRowsByZoneAndId);
const sortedSourceMismatchRows = [...mismatchSourceRows].sort(candidateRowsByZoneAndId);
const sortedOverlapRows = [...independentOverlapRows].sort((left, right) => (
  Number(left.zoneId) - Number(right.zoneId)
  || left.pairId.localeCompare(right.pairId, 'en')
));
const sortedNpcRows = [...npcRows].sort((left, right) => (
  Number(left.zoneId) - Number(right.zoneId)
  || left.groupId - right.groupId
));
const sortedPatrolRows = [...patrolOutliers].sort((left, right) => (
  Number(left.zoneId) - Number(right.zoneId)
  || left.patrolPathId - right.patrolPathId
  || left.serial - right.serial
));
const candidateIdIndex = {
  webTransformDriftInstanceIds: sortedAnchoredMismatchRows.map((row) => row.instanceId),
  sourceGeometryDesignInstanceIds: sortedSourceMismatchRows.map((row) => row.instanceId),
  boundsOverlapPairIds: sortedOverlapRows.map((row) => row.pairId),
  npcOutlierGroupKeys: sortedNpcRows.map((row) => `${row.zoneId}:${row.groupId}`),
  patrolOutlierNodeKeys: sortedPatrolRows.map(
    (row) => `${row.zoneId}:${row.patrolPathId}:${row.serial}`,
  ),
  rawExceptionKeys: rawExceptionRows.map(
    (row) => `${row.category}:${row.instanceId}`,
  ),
};
candidateIdIndex.counts = {
  webTransformDriftInstanceIds: candidateIdIndex.webTransformDriftInstanceIds.length,
  sourceGeometryDesignInstanceIds: candidateIdIndex.sourceGeometryDesignInstanceIds.length,
  boundsOverlapPairIds: candidateIdIndex.boundsOverlapPairIds.length,
  npcOutlierGroupKeys: candidateIdIndex.npcOutlierGroupKeys.length,
  patrolOutlierNodeKeys: candidateIdIndex.patrolOutlierNodeKeys.length,
  rawExceptionKeys: candidateIdIndex.rawExceptionKeys.length,
};
candidateIdIndex.sha256 = Object.fromEntries(
  Object.entries(candidateIdIndex)
    .filter(([, value]) => Array.isArray(value))
    .map(([key, values]) => [
      key,
      sha256(Buffer.from(JSON.stringify(values), 'utf8')),
    ]),
);
assertEqual(
  'candidateIndex.mismatchCoverage',
  new Set([
    ...candidateIdIndex.webTransformDriftInstanceIds,
    ...candidateIdIndex.sourceGeometryDesignInstanceIds,
  ]).size,
  4_558,
);
assertEqual(
  'candidateIndex.mismatchOverlap',
  candidateIdIndex.webTransformDriftInstanceIds.length
    + candidateIdIndex.sourceGeometryDesignInstanceIds.length,
  4_558,
);

const classificationTotals = {
  'web-transform-drift': mismatchAnchoredRows.length,
  'source-geometry-design': mismatchSourceRows.length,
  'aabb-overlap-false-positive-risk': independentOverlapRows.length,
  'runtime-original-semantics-open': npcRows.length + patrolOutliers.length,
  'raw-data-exception': rawExceptionRows.length,
};
assertJsonEqual('classification.totals', classificationTotals, {
  'web-transform-drift': 3_675,
  'source-geometry-design': 883,
  'aabb-overlap-false-positive-risk': 609,
  'runtime-original-semantics-open': 1_060,
  'raw-data-exception': 23,
});
assertEqual(
  'classification.totalMixedUnits',
  Object.values(classificationTotals).reduce((total, value) => total + value, 0),
  6_250,
);

const perZoneCandidateMatrix = MAPPED_ZONE_IDS.map((zoneId) => ({
  zoneId,
  layers: { ...layerCountsByZone[zoneId], total: environmentAuditRows[zoneId].checked },
  checked: environmentAuditRows[zoneId].checked,
  unresolved: environmentAuditRows[zoneId].unresolved,
  bridgeRelated: environmentAuditRows[zoneId].bridgeRelated,
  floating: environmentAuditRows[zoneId].floating,
  terrainPenetration: environmentAuditRows[zoneId].terrainPenetration,
  unevenSupport: environmentAuditRows[zoneId].unevenSupport,
  groundingMismatch: environmentAuditRows[zoneId].groundingMismatch,
  mismatchByClassification: environmentAuditRows[zoneId].mismatchClassification,
  boundsOverlap: environmentAuditRows[zoneId].boundsOverlap,
  npcOver10: npcByZone[zoneId].over10,
  npcPolicyCounts: npcByZone[zoneId].policyCounts,
  patrolPaths: patrolByZone[zoneId].pathCount,
  patrolNodes: patrolByZone[zoneId].nodeCount,
  patrolOutlierNodes: patrolByZone[zoneId].over10,
  rawExceptionsOutsideMapped: rawExceptionCountByZone[zoneId] ?? 0,
  w029ProbeCount: w029ProbeCountByZone[zoneId] ?? 0,
}));

const environmentCandidateMatrixDocument = {
  schema: 'gayax.e142.environment-candidate-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  scope: {
    mappedAuditZoneIds: [...MAPPED_ZONE_IDS],
    explicitlyUnauditedActiveInteriorIds: [...UNAUDITED_ACTIVE_INTERIOR_IDS],
    mappedRecords: 12_873,
    rawTobRecords: 14_455,
    rawExceptionsOutsideMapped: 23,
    environmentChecked: mappedGroundingTotals.checked,
    environmentTriggerCounts: {
      floating: mappedGroundingTotals.floating,
      terrainPenetration: mappedGroundingTotals.terrainPenetration,
      unevenSupport: mappedGroundingTotals.unevenSupport,
      groundingMismatch: mappedGroundingTotals.groundingMismatch,
      boundsOverlap: mappedGroundingTotals.boundsOverlap,
      bridgeRelated: mappedGroundingTotals.bridgeRelated,
    },
  },
  classificationSummary: {
    vocabulary: {
      'web-transform-drift': {
        unit: 'environment-grounding-mismatch-instance',
        evidenceGrade: 'A/B-static/C-runtime-open',
        meaning:
          'Mapped scatter/vegetation origin is anchored to real terrain by current QA and renderer while source elevation remains different.',
      },
      'source-geometry-design': {
        unit: 'environment-grounding-mismatch-instance',
        evidenceGrade: 'A/B-static/C-runtime-open',
        meaning:
          'Current Web preserves source elevation; mismatch against terrain is a source-coordinate/geometry design candidate, not visible-defect proof.',
      },
      'aabb-overlap-false-positive-risk': {
        unit: 'environment-bounds-overlap-pair',
        evidenceGrade: 'C',
        meaning:
          'Rotated/composite world-AABB overlap is screening evidence only; triangle intersection and original camera proof are absent.',
      },
      'runtime-original-semantics-open': {
        unit: 'npc-over10-spawn-group-or-patrol-outlier-node',
        evidenceGrade: 'A-data-policy/C-original-runtime',
        meaning:
          'Current deterministic resolver policy is attributed, while original server/client update semantics remain unproved.',
      },
      'raw-data-exception': {
        unit: 'raw-tob-exception-record',
        evidenceGrade: 'A-for-raw-data/C-for-policy',
        meaning:
          'Out-of-bounds or unresolved reference record outside the 12,873 mapped baseline.',
      },
    },
    units: [
      {
        unit: 'environment-grounding-mismatch-instance',
        total: 4_558,
        classifications: {
          'web-transform-drift': 3_675,
          'source-geometry-design': 883,
        },
      },
      {
        unit: 'environment-bounds-overlap-pair',
        total: 609,
        classifications: {
          'aabb-overlap-false-positive-risk': 609,
        },
      },
      {
        unit: 'npc-over10-spawn-group',
        total: 1_056,
        classifications: {
          'runtime-original-semantics-open': 1_056,
        },
      },
      {
        unit: 'patrol-outlier-node',
        total: 4,
        classifications: {
          'runtime-original-semantics-open': 4,
        },
      },
      {
        unit: 'raw-tob-exception-record',
        total: 23,
        classifications: {
          'raw-data-exception': 23,
        },
      },
    ],
    classificationTotalsAcrossMixedUnits: classificationTotals,
    totalMixedClassificationUnits: 6_250,
    mixedUnitBoundary:
      'Counts span five distinct unit types and are not a single mutually exclusive population; raw exceptions are disjoint from mapped records.',
  },
  environmentMismatch: {
    total: independentMismatchRows.length,
    uniqueInstanceCount: new Set(
      independentMismatchRows.map((row) => row.instanceId),
    ).size,
    classifications: {
      'web-transform-drift': mismatchAnchoredRows.length,
      'source-geometry-design': mismatchSourceRows.length,
      unknown: 0,
    },
    policyCounts: {
      'terrain-anchored-origin': mismatchAnchoredRows.length,
      'source-elevation-authoritative': mismatchSourceRows.length,
    },
    policyByZone: mismatchPolicyByZone,
    policyByAssetClass: mismatchPolicyByAssetClass,
    anchoredSourceTypeCounts,
    sourceElevationAssetClassCounts: countBy(
      mismatchSourceRows,
      (row) => row.assetClass,
    ),
    triggerCounts: mismatchTriggerCounts,
    terrainDelta: {
      definition:
        'absolute difference between mapped TOB source elevationWorld and authoritative bilinear terrain height at modern local origin X/Z',
      mappedScatterVegetationPopulation: mappedDeltaDocument(mappedTerrainDeltas.total),
      mappedByLayer: {
        vegetation: mappedDeltaDocument(mappedTerrainDeltas.vegetation),
        scatter: mappedDeltaDocument(mappedTerrainDeltas.scatter),
      },
      mismatchAnchoredSubset: {
        count: mismatchAnchoredRows.length,
        thresholdCounts: deltaThresholdCounts(anchoredDeltas),
        maxAbsoluteDelta: round(Math.max(...anchoredDeltas), 4),
      },
      mismatchSourceElevationSubset: {
        count: mismatchSourceRows.length,
        thresholdCounts: deltaThresholdCounts(sourceElevationDeltas),
        maxAbsoluteDelta: round(Math.max(...sourceElevationDeltas), 4),
      },
    },
    evidenceGrade: 'C-for-trigger-screening/A-for-source-coordinate-delta',
    boundary:
      'Terrain deltas quantify static coordinate/policy divergence; they do not prove visible interpenetration or authorize relocation.',
  },
  boundsOverlap: {
    total: independentOverlapRows.length,
    classification: 'aabb-overlap-false-positive-risk',
    evidenceGrade: 'C',
    byZone: countBy(independentOverlapRows, (row) => row.zoneId),
    byPairClass: countBy(independentOverlapRows, (row) => row.pairClass),
    attributionCode: 'world-aabb-overlap-screening',
    w029ProbeIds: [
      'zone199-spawn-building-overlap',
      'zone299-spawn-building-fence',
    ],
    confirmedVisibleDefects: 0,
    boundary:
      'Two fixed browser frames are screening evidence only; all 609 pairs remain open for triangle-level and original-camera arbitration.',
  },
  npcOver10: {
    groups: npcGroupCount,
    compared: npcCompared,
    activeCompared: npcActiveCompared,
    exact: npcExact,
    within1: npcWithin1,
    between1And10: npcBetween1And10,
    over10: npcRows.length,
    classification: 'runtime-original-semantics-open',
    policyCounts: countBy(npcRows, (row) => row.policy),
    byZone: npcByZone,
    w029ProbeIds: [
      'zone199-npc-land-1991328',
      'zone199-npc-radius-zero-1991158',
    ],
    boundary:
      'Current Web resolver policy explains the static deltas. Original server/client spawn and movement semantics remain open; table-Z branches must not be changed from these candidates alone.',
  },
  patrolOver10: {
    pathCount: patrolPathCount,
    nodeCount: patrolNodeCount,
    over10: patrolOutliers.length,
    outlierPathCount: 1,
    classification: 'runtime-original-semantics-open',
    byZone: patrolByZone,
    outlierPaths: [
      {
        zoneId: '599',
        patrolPathId: 5990310,
        nodeCount: patrol599Nodes.length,
        staticOutlierCount: 4,
        staticOutlierSerials: [2, 3, 4, 5],
        spawnGroup: {
          id: patrol599Group.id,
          type: patrol599Group.type,
          localX: patrol599Group.localX,
          localY: patrol599Group.localY,
          tableZ: patrol599Group.z,
          radius: patrol599Group.radius,
          mobCount: patrol599Group.mobs.length,
          patrolPathId: patrol599Group.patrolPathId,
        },
        nodes: patrolRuntimeNodes,
        runtimeObserved: {
          entityId: patrolObserved.id,
          z: patrolObserved.z,
          resolvedZ: patrolObserved.resolvedZ,
          resolutionReason: patrolObserved.resolutionReason,
          sourceTableZ: patrolObserved.sourceTableZ,
          sourceTableRadius: patrolObserved.sourceTableRadius,
        },
      },
    ],
    w029ProbeIds: ['zone599-patrol-5990310'],
    boundary:
      'Node-local terrain sampling reproduces four static outliers. W029 observes one entity at group table Z; original patrol interpolation/update semantics remain open.',
  },
  rawExceptions: {
    total: rawExceptionRows.length,
    classification: 'raw-data-exception',
    counts: countBy(rawExceptionRows, (row) => row.category),
    byActiveZone: Object.fromEntries(
      MAPPED_ZONE_IDS.map((zoneId) => [
        zoneId,
        rawExceptionCountByZone[zoneId] ?? 0,
      ]),
    ),
    mappedRecordIntersectionCount: 0,
    rows: rawExceptionRows,
    boundary:
      'Raw exceptions are outside the 12,873 mapped records and are neither grounding candidates nor silently dropped.',
  },
  w029FixedFrameScreening: {
    summary: w029Report.summary,
    scope: {
      zones: w029Report.scope.zones,
      browser: w029Report.scope.browser,
      viewport: w029Report.scope.viewport,
      fixture: w029Report.scope.fixture,
      naturalTraversalClaimed: w029Report.scope.naturalTraversalClaimed,
      productSourceModified: w029Report.scope.productSourceModified,
    },
    links: w029Links,
    probes: w029CompactProbes,
    boundary:
      'The seven screenshots are frozen C-level fixed-frame evidence produced before E142. E142 only verifies files, dimensions, hashes and candidate links; it does not launch a browser or claim original-client proof.',
  },
  perZone: perZoneCandidateMatrix,
  candidateIdIndex,
};

const residualIds = RESIDUAL_CATALOG.map((residual) => residual.id);
assertJsonEqual('residuals.exactIds', residualIds, [
  'E142-R01',
  'E142-R02',
  'E142-R03',
  'E142-R04',
  'E142-R05',
  'E142-R06',
  'E142-R07',
  'E142-R08',
]);
assertEqual(
  'residuals.allOpen',
  RESIDUAL_CATALOG.every((residual) => residual.status === 'open'),
  true,
);
assertJsonEqual(
  'decisions.exactIds',
  DECISIONS.map((entry) => entry.id),
  [
    'E142-D01',
    'E142-D02',
    'E142-D03',
    'E142-D04',
    'E142-D05',
    'E142-D06',
    'E142-D07',
    'E142-D08',
  ],
);
assertJsonEqual(
  'findings.exactIds',
  FINDINGS.map((entry) => entry.id),
  [
    'E142-F01',
    'E142-F02',
    'E142-F03',
    'E142-F04',
    'E142-F05',
    'E142-F06',
    'E142-F07',
    'E142-F08',
  ],
);
assertJsonEqual(
  'requirements.exactIds',
  IMPLEMENTATION_REQUIREMENTS.map((entry) => entry.id),
  [
    'E142-I01',
    'E142-I02',
    'E142-I03',
    'E142-I04',
    'E142-I05',
    'E142-I06',
  ],
);
assertEqual('inputs.frozenCount', Object.keys(frozenInputs).length, 17);
assertEqual('inputs.screenshotCount', Object.keys(screenshotArtifacts).length, 7);
assertEqual('inputs.workspaceSourceCount', Object.keys(workspaceSources).length, 11);
assertEqual('sourceAnchors.count', sourceAnchors.length, 23);
assertEqual(
  'sourceAnchors.allPassed',
  sourceAnchors.every((anchor) => anchor?.passed === true),
  true,
);
assertEqual('binary.codeSpanCount', codeSpans.length, 16);
assertEqual('binary.rawAnchorCount', rawAnchors.length, 10);
assertEqual('binary.callAnchorCount', callAnchors.length, 17);
assertEqual('binary.tableBaseCount', tableBaseEvidence.length, 6);
assertEqual(
  'w029.screenshots.dimensions',
  Object.values(screenshotArtifacts).every(
    (artifact) => artifact.width === 1_440 && artifact.height === 900,
  ),
  true,
);

const serializationReadyCounts = {
  frozenInputCount: Object.keys(frozenInputs).length,
  screenshotCount: Object.keys(screenshotArtifacts).length,
  workspaceSourceCount: Object.keys(workspaceSources).length,
  sourceAnchorCount: sourceAnchors.length,
  codeSpanCount: codeSpans.length,
  rawAnchorCount: rawAnchors.length,
  callAnchorCount: callAnchors.length,
  tableBaseCount: tableBaseEvidence.length,
  rawTobFileCount: rawTobAggregate.fileCount,
  rawTobRecordCount: rawTobAggregate.recordCount,
  rawTobByteCount: rawTobAggregate.bytes,
  activeZoneCount: ACTIVE_ZONE_IDS.length,
  auditedMappedZoneCount: MAPPED_ZONE_IDS.length,
  explicitlyUnauditedActiveInteriorCount:
    UNAUDITED_ACTIVE_INTERIOR_IDS.length,
  mappedGroundingChecked: mappedGroundingTotals.checked,
  groundingMismatchCount: mappedGroundingTotals.groundingMismatch,
  webTransformDriftCount: mismatchAnchoredRows.length,
  sourceGeometryDesignCount: mismatchSourceRows.length,
  boundsOverlapCount: independentOverlapRows.length,
  npcOver10Count: npcRows.length,
  patrolOutlierCount: patrolOutliers.length,
  rawExceptionCount: rawExceptionRows.length,
  w029ProbeCount: w029CompactProbes.length,
  confirmedVisibleDefectCount: 0,
  residualCount: RESIDUAL_CATALOG.length,
  decisionCount: DECISIONS.length,
  findingCount: FINDINGS.length,
  implementationRequirementCount: IMPLEMENTATION_REQUIREMENTS.length,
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

const acceptanceContractDocument = {
  schema: 'gayax.e142.map-grounding-source-attribution-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  modeContract: {
    writeModeFlag: '--write',
    noArgumentMode: 'readback-only',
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
    'node --check gayax-web/scripts/verify-e142-map-grounding-source-attribution.mjs',
    'node gayax-web/scripts/verify-e142-map-grounding-source-attribution.mjs --write',
    'node gayax-web/scripts/verify-e142-map-grounding-source-attribution.mjs --write',
    'node gayax-web/scripts/verify-e142-map-grounding-source-attribution.mjs',
    'node --test gayax-web/test/rf-e142-map-grounding-source-attribution.test.js',
  ],
  requiredAssertions: {
    inputAndBinary: {
      frozenInputCount: Object.keys(frozenInputs).length,
      screenshotCount: Object.keys(screenshotArtifacts).length,
      workspaceSourceCount: Object.keys(workspaceSources).length,
      sourceAnchorCount: sourceAnchors.length,
      peImage: peImageEvidence,
      codeSpanCount: codeSpans.length,
      rawAnchorCount: rawAnchors.length,
      callAnchorCount: callAnchors.length,
      tableBaseCount: tableBaseEvidence.length,
      e88Cor04Verified: true,
      retractedE131Span: codeSpanById.get('e131MisidentifiedTobObjectLoader'),
      correctedFunctionSpan: codeSpanById.get('fun0057cc70'),
      rawTobAggregate,
      familyReachScans,
      loaderConclusion:
        binarySourceGeometryContractDocument.rawTobLoaderCoordinateFlow
          .conclusion,
      transformFixture:
        binarySourceGeometryContractDocument.currentWebTransformPolicy
          .deterministicFixture,
    },
    active17Coverage: {
      activeZoneIds: ACTIVE_ZONE_IDS.map(String),
      activeZoneCount: ACTIVE_ZONE_IDS.length,
      auditedMappedZoneIds: [...MAPPED_ZONE_IDS],
      auditedMappedZoneCount: MAPPED_ZONE_IDS.length,
      explicitlyUnauditedActiveInteriorIds: [...UNAUDITED_ACTIVE_INTERIOR_IDS],
      explicitlyUnauditedActiveInteriorCount:
        UNAUDITED_ACTIVE_INTERIOR_IDS.length,
      unauditedCountsAreNull: true,
      unauditedCountsRepresentZero: false,
    },
    environmentCandidates: {
      mappedGroundingTotals,
      layerTotals: auditedEnvironmentTotals,
      mismatchClassifications: {
        'web-transform-drift': mismatchAnchoredRows.length,
        'source-geometry-design': mismatchSourceRows.length,
        unknown: 0,
      },
      mismatchTriggers: mismatchTriggerCounts,
      terrainDelta:
        environmentCandidateMatrixDocument.environmentMismatch.terrainDelta,
      boundsOverlap: {
        total: independentOverlapRows.length,
        byZone: countBy(independentOverlapRows, (row) => row.zoneId),
        byPairClass: countBy(independentOverlapRows, (row) => row.pairClass),
        confirmedVisibleDefects: 0,
      },
      npcOver10: {
        groups: npcRows.length,
        policyCounts: countBy(npcRows, (row) => row.policy),
        classification: 'runtime-original-semantics-open',
      },
      patrolOver10: {
        outlierPathCount: 1,
        outlierNodeCount: patrolOutliers.length,
        patrolPathId: 5990310,
        serials: [2, 3, 4, 5],
        runtimeZ: patrol599Group.z,
        runtimeResolutionReason: patrolObserved.resolutionReason,
        classification: 'runtime-original-semantics-open',
      },
      rawExceptions: {
        total: rawExceptionRows.length,
        categories: countBy(rawExceptionRows, (row) => row.category),
        mappedRecordIntersectionCount: 0,
        classification: 'raw-data-exception',
      },
      mixedClassificationUnits: classificationTotals,
      totalMixedClassificationUnits: 6_250,
    },
    fixedFrameScreening: {
      w029ProbeCount: w029CompactProbes.length,
      screenshotCount: Object.keys(screenshotArtifacts).length,
      allScreenshots1440x900: true,
      confirmedVisibleDefects: 0,
      links: w029Links,
      evidenceGrade: 'C-fixed-frame-screening',
    },
    residuals: RESIDUAL_CATALOG.map((residual) => ({
      id: residual.id,
      status: residual.status,
      area: residual.area,
    })),
  },
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  readonlyBoundary: READONLY_BOUNDARY,
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
};

const evidenceDocument = {
  schema: 'gayax.e142.map-grounding-source-attribution-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  evidenceGrades: {
    A:
      'Frozen client binary, environment archive, E131/E88/RF-W027/RF-W029 artifacts, server terrain heights, PE32 headers/sections/spans/calls, raw 32-byte TOB records, and SHA-256 identities.',
    'A/B-static':
      'Deterministic recomputation of active17 authority, mapped environment/NPC/patrol/raw-exception populations, source-coordinate delta distributions, and transform fixtures.',
    C:
      'RF-W029 fixed-frame screenshots, AABB overlap screening, static grounding triggers, and runtime-policy candidates remain screening evidence rather than visible-defect or original-runtime proof.',
  },
  commonProvenance: {
    generatedBy: scriptRelativePath,
    inputKeys: Object.keys(frozenInputs),
    screenshotNames: Object.keys(screenshotArtifacts),
    workspaceSnapshotPaths: Object.values(workspaceSources).map(
      (source) => source.path,
    ),
    reportPath: reportRelativePath,
    outputDirectory: outputDirectoryRelative,
    generationOrder: [
      'validate output-directory exact-set shape before computation',
      'hash and parse frozen client/archive/artifact/terrain inputs',
      'scan 39 raw TOB files into 14,455 32-byte records and compare archive metadata/records',
      'recompute active17 coverage and mapped environment, overlap, NPC, patrol, raw-exception populations',
      'independently re-read PE32 spans, raw anchors, direct CALL targets, family reachability, table bases and transform fixtures',
      'emit six deterministic JSON documents, enforce manifest self-exclusion and verify byte-exact readback',
    ],
    issuePolicy:
      'Issue #107 is metadata only; no network, GitHub, VM, browser, GUI, service, or Git write operation is performed.',
  },
  inputs: frozenInputs,
  screenshots: screenshotArtifacts,
  workspaceSources,
  sourceAnchors,
  rawTobAggregate,
  binaryEvidence: {
    peImage: peImageEvidence,
    codeSpans,
    rawAnchors,
    callAnchors,
    familyReachScans,
    tableBaseEvidence,
    e88Cor04Correction: binarySourceGeometryContractDocument.correction,
    rawTobLoaderCoordinateFlow:
      binarySourceGeometryContractDocument.rawTobLoaderCoordinateFlow,
    currentWebTransformPolicy:
      binarySourceGeometryContractDocument.currentWebTransformPolicy,
    typeDispatch: binarySourceGeometryContractDocument.typeDispatch,
  },
  environmentEvidence: {
    baseline: {
      mappedZoneIds: [...MAPPED_ZONE_IDS],
      mappedRecords: sceneRecordById.size,
      layerTotals: auditedEnvironmentTotals,
      layerCountsByZone,
      mappedGroundingTotals,
    },
    mismatchAttribution: {
      total: independentMismatchRows.length,
      uniqueInstanceCount: new Set(
        independentMismatchRows.map((row) => row.instanceId),
      ).size,
      classifications: {
        'web-transform-drift': mismatchAnchoredRows.length,
        'source-geometry-design': mismatchSourceRows.length,
        unknown: 0,
      },
      policyByZone: mismatchPolicyByZone,
      policyByAssetClass: mismatchPolicyByAssetClass,
      anchoredSourceTypeCounts,
      sourceAssetClasses: countBy(
        mismatchSourceRows,
        (row) => row.assetClass,
      ),
      triggers: mismatchTriggerCounts,
      rawDeltas: {
        anchored: deltaSummary(anchoredDeltas),
        sourceElevation: deltaSummary(sourceElevationDeltas),
      },
      evidenceGrade: 'A/B-static/C-runtime-open',
    },
    terrainDelta: environmentCandidateMatrixDocument.environmentMismatch
      .terrainDelta,
    boundsOverlap: independentOverlapRows,
    npcOver10: {
      summary: {
        groups: npcGroupCount,
        compared: npcCompared,
        activeCompared: npcActiveCompared,
        exact: npcExact,
        within1: npcWithin1,
        between1And10: npcBetween1And10,
        over10: npcRows.length,
        policyCounts: countBy(npcRows, (row) => row.policy),
        byZone: npcByZone,
      },
      rows: npcRows,
    },
    patrolOver10: {
      summary: {
        pathCount: patrolPathCount,
        nodeCount: patrolNodeCount,
        outlierNodeCount: patrolOutliers.length,
        byZone: patrolByZone,
      },
      outliers: patrolOutliers,
      zone599Path: {
        patrolPathId: 5990310,
        spawnGroup: {
          id: patrol599Group.id,
          type: patrol599Group.type,
          localX: patrol599Group.localX,
          localY: patrol599Group.localY,
          tableZ: patrol599Group.z,
          radius: patrol599Group.radius,
          patrolPathId: patrol599Group.patrolPathId,
          mobCount: patrol599Group.mobs.length,
        },
        nodes: patrolRuntimeNodes,
        runtimeObserved: {
          entityId: patrolObserved.id,
          z: patrolObserved.z,
          resolvedZ: patrolObserved.resolvedZ,
          resolutionReason: patrolObserved.resolutionReason,
          sourceTableZ: patrolObserved.sourceTableZ,
          sourceTableRadius: patrolObserved.sourceTableRadius,
        },
      },
    },
    rawExceptions: rawExceptionRows,
  },
  active17Evidence: {
    coverage: zoneAttributionMatrixDocument.coverage,
    authority: zoneAttributionMatrixDocument.authority,
    aggregate: zoneAttributionMatrixDocument.aggregate,
    rows: activeZoneRows,
    fullMatrixArtifact:
      `${outputDirectoryRelative}/zone-attribution-matrix.json`,
  },
  w029Evidence: {
    summary: w029Report.summary,
    scope: environmentCandidateMatrixDocument.w029FixedFrameScreening.scope,
    links: w029Links,
    probes: w029CompactProbes,
    screenshots: screenshotArtifacts,
    boundary:
      environmentCandidateMatrixDocument.w029FixedFrameScreening.boundary,
  },
  artifactIndex: {
    acceptanceContract: `${outputDirectoryRelative}/acceptance-contract.json`,
    binarySourceGeometryContract:
      `${outputDirectoryRelative}/binary-source-geometry-contract.json`,
    environmentCandidateMatrix:
      `${outputDirectoryRelative}/environment-candidate-matrix.json`,
    zoneAttributionMatrix:
      `${outputDirectoryRelative}/zone-attribution-matrix.json`,
  },
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  readonlyBoundary: READONLY_BOUNDARY,
  assertions: preSerializationAssertions,
  summary: {
    ...serializationReadyCounts,
    assertionsExecutedBeforeSerialization:
      preSerializationAssertionSummary.total,
    preSerializationAssertionSummary,
  },
};

const computedTexts = new Map([
  [
    'acceptance-contract.json',
    stableJson(acceptanceContractDocument),
  ],
  [
    'binary-source-geometry-contract.json',
    stableJson(binarySourceGeometryContractDocument),
  ],
  [
    'environment-candidate-matrix.json',
    stableJson(environmentCandidateMatrixDocument),
  ],
  ['evidence.json', stableJson(evidenceDocument)],
  [
    'zone-attribution-matrix.json',
    stableJson(zoneAttributionMatrixDocument),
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
const nonManifestOutputNames = OUTPUT_NAMES.filter(
  (name) => name !== 'manifest.json',
);
const manifestDocument = {
  schema: 'gayax.e142.map-grounding-source-attribution-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e142-map-grounding-source-attribution-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedAt: GENERATED_AT,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  outputDirectory: outputDirectoryRelative,
  inputs: frozenInputs,
  screenshots: screenshotArtifacts,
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
    assertionLedger: 'acceptance-contract.json#/assertions',
  },
  residualSummary: RESIDUAL_CATALOG.map((residual) => ({
    id: residual.id,
    status: residual.status,
    area: residual.area,
  })),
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
assertEqual(
  'manifest.selfExcluded',
  manifestDocument.selfExcluded,
  'manifest.json',
);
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
assertJsonEqual(
  'manifest.outputEntryNames',
  Object.keys(manifestDocument.outputs).sort(),
  nonManifestOutputNames,
);
assertJsonEqual(
  'manifest.expectedFiles',
  manifestDocument.expectedFiles,
  OUTPUT_NAMES,
);
check(
  'manifest.noSelfHashFields',
  [
    'manifestHash',
    'manifestSha256',
    'selfHash',
    'selfSha256',
  ].every((key) => !Object.hasOwn(manifestDocument, key)),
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

assertJsonEqual(
  'outputs.exactSetNames',
  [...computedTexts.keys()].sort(),
  OUTPUT_NAMES,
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
  assertEqual(`outputs.json.${fileName}.staticOnly`, document.staticOnly, true);
  assertEqual(
    `outputs.json.${fileName}.runtimeClaim`,
    document.runtimeClaim,
    false,
  );
  assertEqual(`outputs.json.${fileName}.evidenceId`, document.evidenceId, 'E142');
  assertEqual(`outputs.json.${fileName}.round`, document.round, 104);
  assertEqual(`outputs.json.${fileName}.issue`, document.issue, 107);
  assertEqual(
    `outputs.json.${fileName}.date`,
    document.date,
    '2026-12-19',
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
      === nonManifestOutputNames.join(','),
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
    activeZoneCount: ACTIVE_ZONE_IDS.length,
    auditedMappedZoneCount: MAPPED_ZONE_IDS.length,
    explicitlyUnauditedActiveInteriorCount:
      UNAUDITED_ACTIVE_INTERIOR_IDS.length,
    unauditedCountsRepresentZero: false,
  },
  residuals: RESIDUAL_CATALOG.map((residual) => ({
    id: residual.id,
    status: residual.status,
    area: residual.area,
  })),
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};

process.stdout.write(stableJson(result));
