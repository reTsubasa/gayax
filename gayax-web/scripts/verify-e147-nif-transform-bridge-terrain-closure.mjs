#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  CLIENT_TOB_KNOWN_OBJECT_TYPES,
  parseClientTob,
} from '../src/client-map-format.js';
import {
  collectSceneLods,
  composeMatrix4,
  identityMatrix4,
  nifTransformToMatrix4,
  parseNif,
  textureIdFromSourceFile,
  transformPoint,
} from '../src/nif-format.js';
import { encodePrimitiveBuffers } from '../public/character-mesh-format.js';
import {
  TERRAIN_FORBIDDEN_MASK,
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
  TERRAIN_TILE_WORLD_SIZE,
  decodeTerrainHeights,
  sampleTerrainHeight,
  terrainTileIndex,
} from '../src/terrain-format.js';
import { DEFAULT_VMDK_DIR, extractVmdkFiles } from './import-gayax-patrol-nodes.js';

const SCHEMA_VERSION = 1;
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const ROUND = Object.freeze({
  date: '2026-12-19',
  evidenceId: 'E147',
  index: 118,
  issue: 118,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E147 11 Active Interior original NIF transform, semantic bridge and terrain recovery static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath =
  'gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure';
const outputDirectory = process.env.GAYAX_E147_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E147_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e147-nif-transform-bridge-terrain-closure',
  );
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-118-RR-06-RR-07-RR-02-E147-11ActiveInterior原版NIF变换语义桥地形恢复静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'bridge-footprint-candidate-matrix.json',
  'evidence.json',
  'manifest.json',
  'scene-graph-transform-matrix.json',
  'terrain-recovery-matrix.json',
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
  e144OrEarlierArtifactsModified: false,
  vmdkModified: false,
  note:
    'This verifier reads frozen artifacts, canonical NIF/model/TOB/terrain inputs, the read-only sparse VMDK and stable workspace modules; --write mode writes only its dedicated ignored output directory.',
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
const roundArray = (values, digits = 6) => (
  Array.isArray(values) ? values.map((value) => round(value, digits)) : null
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
const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};
const numericSummary = (values, digits = 6) => {
  if (!values.length) {
    return {
      count: 0,
      min: null,
      median: null,
      mean: null,
      max: null,
      above3: 0,
      above10: 0,
    };
  }
  return {
    count: values.length,
    min: round(Math.min(...values), digits),
    median: round(median(values), digits),
    mean: round(
      values.reduce((sum, value) => sum + value, 0) / values.length,
      digits,
    ),
    max: round(Math.max(...values), digits),
    above3: values.filter((value) => value > 3).length,
    above10: values.filter((value) => value > 10).length,
  };
};
const compareZoneIds = (left, right) => (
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
  const passed = Object.is(actual, expected);
  check(
    assertionId,
    passed,
    passed && detail === null
      ? ''
      : (detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`),
  );
}
function assertJsonEqual(assertionId, actual, expected, detail = null) {
  const actualText = canonicalJson(actual);
  const expectedText = canonicalJson(expected);
  const passed = actualText === expectedText;
  check(
    assertionId,
    passed,
    passed && detail === null
      ? ''
      : (detail ?? `${actualText} == ${expectedText}`),
  );
}
function assertApprox(
  assertionId,
  actual,
  expected,
  tolerance = 1e-6,
  detail = null,
) {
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
          code: 'E147_READBACK_DIRECTORY_MISSING',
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
          code: 'E147_READBACK_INCOMPLETE',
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

const COMMON_INPUT_SPECS = Object.freeze({
  etcZonesMetadata: {
    role: 'canonical-nine-scene-etc-zone-metadata',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    bytes: 737_790,
    sha256: '37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177',
  },
  etcZonesManifest: {
    role: 'etc-zone-import-manifest-and-identity-counts',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.manifest.json',
    bytes: 160_770,
    sha256: '6dfd2fa434043bcd1a5391b25226a1d86e42d2ac38a33acc25fc70bb35d36f61',
  },
  terrainMetadata: {
    role: 'frozen-web-server-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  },
  clientTerrainMetadata: {
    role: 'frozen-client-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-client-terrain.json',
    bytes: 171_146,
    sha256: 'a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086',
  },
  contentMetadata: {
    role: 'frozen-zone-authority-spawn-and-patrol-content',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  patrolMetadata: {
    role: 'frozen-patrol-path-and-spawn-reference-table',
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    bytes: 340_605,
    sha256: '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
  },
  indoorTable: {
    role: 'canonical-client-indoor-range-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    bytes: 320,
    sha256: '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
});

const MODEL_INPUT_ROWS = Object.freeze([
  ['120', 1_336_870, '25a36ec5a279691afeb8020df4e642926bc51f04f983e9b06a5934845589d0e2'],
  ['121', 23_272_428, 'e7eecba461265cc0a4b8b386781d277c98aa05576367b73d83c272d7dc54261f'],
  ['131', 47_352_019, 'a1a41e1aa805bbc9208646915e42dfcd21206fc425504c1eb58b32467fc2bb31'],
  ['220', 7_859_849, '60184a68541a186bec6ec25d459c28db551bdc93db153f39a9b2015d27dc6654'],
  ['221', 5_738_852, '913c259344b9e465a7f97236d28928efe16ccd2f47bc2524e9d7221485a9e3c3'],
  ['222', 1_175_002, '937814d9bb88cb7097815c99ddddecdc107fee68d13aa930bff343d24c1179d1'],
  ['320', 3_905_268, '8a61545e639446f61ebeaea1f3615d6d3ccda910a823d12b74aabae744979f2d'],
  ['321', 7_634_090, '48792b5dd5cc16b27e82821e98609764c701ebd9ad979ebed08fc68359efc6cc'],
  ['520', 1_407_163, '7f905ac0b57294eb0a18ef0844a6787c8e29862b424b1d95882ee74354289f87'],
]);
const NIF_INPUT_ROWS = Object.freeze([
  ['120', 1_563_380, '8f40615974af6357c6ab3c229f904ac0078992d987c10a7b1cfefe828381fe3e'],
  ['121', 12_443_851, 'd04846e86e0c67e6e3ed1253d1500b8ea023912070ef4f0b737099c9120e4543'],
  ['131', 23_545_902, '44a74ea676f561ebd62193a898fcb9468a5b36ac2c5bb8bf90ef7210658fa869'],
  ['220', 5_192_074, 'c0357a575cf5e1b789083fb1694bac8a99021d6ee75ac2790e0e1bd4f7201187'],
  ['221', 5_696_057, '4cc679a12fc644cc47eb46b69a4ec2ae17849421c439d0f2580bcd31d0cff658'],
  ['222', 3_444_038, '55e975d9cfa88653ade701ff84494105ac98b9a0f287d79fbf3d3dd08060e115'],
  ['320', 3_170_559, '8510e79d9e624d287ed1605607a00b048dd8aced080811b083a5855fccc3a1f0'],
  ['321', 5_155_457, 'e19a2b5ebb29f99ba153d065b6e7bd87c7111a4717cf869d09c12f196cbf6289'],
  ['520', 1_457_191, '9fc97de30c734e55292e58da82904956e187d5cbbc2890b44d711557323a7ce3'],
]);
const TOB_INPUT_ROWS = Object.freeze([
  ['120', 13_952, 'a626afd891882addd99059770516b002eac1273d6a2cdfc9bcad886bfbddc534'],
  ['121', 6_528, '55be8a6f63adf40f89bb87ae392d220f84d16296e4ac9e8a4cfdd6b99c2e1a4d'],
  ['131', 1_696, '6e9a177a6f0baccc980305e70c4592b808422605e98b701bb35a1d6fd99f393c'],
  ['220', 3_328, '393f449515169da85dcfc96d1cfd6a3915b172d911a3b0416b226f27707aecb6'],
  ['221', 4_064, 'e4479673ef5c26f557006599a49db92266bc9de6e62bd48f3f12500fe7addcae'],
  ['222', 96, 'ab5517e6c4209ac967f580917e91ddb4809614bcbe7c1a08fc8f4db2312e600d'],
  ['320', 864, '17af691a2c5b83ab887396e879e77f42ac1ac2791db5d6509518005327ca025b'],
  ['321', 6_944, '7a5ee400fe45ee5b626ffe74f7b4707218161701d7e9a03866d90d38af77f27b'],
  ['520', 384, 'b36374d2af0445d2aef431dcaa9c2e1077710d4f886a59c0f3e657e9867b5e88'],
]);
const TERRAIN_RAW_INPUT_ROWS = Object.freeze([
  ['121', 'height', 821_762, 'd310124ddae05510c4d2374c272da403b531d6e20cce810967b1805905761da9'],
  ['121', 'tinfo', 409_600, '686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424'],
  ['122', 'height', 821_762, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b'],
  ['122', 'tinfo', 409_600, '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c'],
  ['131', 'height', 821_762, 'bf135aa0603dc5b2e920bce5bada8ad8a31db8ddd3ba69c11a03e5507d1cccad'],
  ['131', 'tinfo', 409_600, 'd0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7'],
  ['221', 'height', 821_762, 'b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826'],
  ['221', 'tinfo', 409_600, '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243'],
  ['222', 'height', 821_762, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b'],
  ['222', 'tinfo', 409_600, '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c'],
  ['321', 'height', 821_762, 'b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a'],
  ['321', 'tinfo', 409_600, '9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093'],
  ['322', 'height', 821_762, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b'],
  ['322', 'tinfo', 409_600, '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c'],
]);

const PRIOR_INPUT_SPECS = Object.freeze({
  e144Evidence: {
    role: 'e144-immutable-grounding-baseline-evidence',
    logicalPath:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/evidence.json',
    bytes: 8_468_439,
    sha256: 'c9e43dba6d8f3289b718b456aef37738db921a3800feac999ad857d3fd21fee4',
  },
  e144GroundingCandidate: {
    role: 'e144-immutable-grounding-candidate-matrix',
    logicalPath:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/grounding-candidate-matrix.json',
    bytes: 171_893,
    sha256: 'dd70c8dd042df6071906992f55b4ef3ae5102a300939e965b834a82282de1074',
  },
  e144SourceTransform: {
    role: 'e144-immutable-source-transform-contract',
    logicalPath:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/source-transform-contract.json',
    bytes: 87_801,
    sha256: '8e77779db26c66e8cd35c9f3711cfdef80e84389e83964a1223cab1d9e467dd1',
  },
  e132OverlayAndTerrain: {
    role: 'e132-immutable-overlay-and-server-terrain-baseline',
    logicalPath:
      'gayax-web/output/reverse-e132-zone-identity-geometry-residuals/overlay-and-server-terrain.json',
    bytes: 132_539,
    sha256: '7804545b081288067a8514f797cb95190884bf572122d2f2909c0caa50217ef1',
  },
  e103TinfoWaterContract: {
    role: 'e103-immutable-tinfo-water-contract',
    logicalPath:
      'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
    bytes: 31_944,
    sha256: '9e9baecc6680723b94bd37f6c5fec7f0362bbce170d61727e864fd585e6908d1',
  },
  e116LocalHistory: {
    role: 'e116-immutable-historical-local-runtime-evidence',
    logicalPath:
      'gayax-web/output/reverse-e116-world-runtime/local-history-runtime-evidence.json',
    bytes: 40_597,
    sha256: 'bde26f308edd75e95372bdde60a7e4f0802a4b34ebf68d0d42c99cddd67c22c6',
  },
  vmdkDescriptor: {
    role: 'canonical-server-sparse-vmdk-descriptor',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
    bytes: 1_887,
    sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  },
});

function buildFrozenInputSpecs() {
  const specs = { ...COMMON_INPUT_SPECS };
  for (const [zoneId, bytes, digest] of MODEL_INPUT_ROWS) {
    specs[`modelZ${zoneId}`] = {
      role: `canonical-etc-zone-model-z${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-etc-zones/models/z${zoneId}.json`,
      bytes,
      sha256: digest,
    };
  }
  for (const [zoneId, bytes, digest] of NIF_INPUT_ROWS) {
    specs[`nifZ${zoneId}`] = {
      role: `canonical-etc-zone-nif-z${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-etc-zones/source/nif/z${zoneId}.nif`,
      bytes,
      sha256: digest,
    };
  }
  for (const [zoneId, bytes, digest] of TOB_INPUT_ROWS) {
    specs[`tobZ${zoneId}`] = {
      role: `canonical-client-tob-z${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-client/map/tob/z${zoneId}.tob`,
      bytes,
      sha256: digest,
    };
  }
  for (const [zoneId, kind, bytes, digest] of TERRAIN_RAW_INPUT_ROWS) {
    specs[`terrain${kind[0].toUpperCase()}${kind.slice(1)}${zoneId}`] = {
      role: `server-terrain-${kind}-zone-${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-server/zoned/${kind}${zoneId}.raw`,
      bytes,
      sha256: digest,
    };
  }
  Object.assign(specs, PRIOR_INPUT_SPECS);
  return Object.freeze(specs);
}

const FROZEN_INPUT_SPECS = buildFrozenInputSpecs();
assertEqual(
  'inputs.primarySpecCount',
  Object.keys(FROZEN_INPUT_SPECS).length,
  55,
);

const frozenInputs = {};
let primaryInputBytes = 0;
for (const [key, spec] of Object.entries(FROZEN_INPUT_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.logicalPath);
  check(`input.${key}.exists`, fs.existsSync(absolutePath), spec.logicalPath);
  check(
    `input.${key}.regularFile`,
    fs.lstatSync(absolutePath).isFile(),
    spec.logicalPath,
  );
  const buffer = fs.readFileSync(absolutePath);
  const actualSha256 = sha256(buffer);
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, actualSha256, spec.sha256);
  primaryInputBytes += buffer.length;
  frozenInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: actualSha256,
  };
}
assertEqual('inputs.primaryTotalBytes', primaryInputBytes, 211_602_949);

const WORKSPACE_SOURCE_SPECS = Object.freeze({
  nifFormat: {
    role: 'nif-parser-scene-graph-and-matrix-functions',
    path: 'gayax-web/src/nif-format.js',
  },
  characterMeshFormat: {
    role: 'canonical-primitive-buffer-encoder-and-axis-contract',
    path: 'gayax-web/public/character-mesh-format.js',
  },
  clientMapFormat: {
    role: 'raw-32-byte-tob-record-parser',
    path: 'gayax-web/src/client-map-format.js',
  },
  clientTerrain: {
    role: 'client-terrain-alignment-registry',
    path: 'gayax-web/src/client-terrain.js',
  },
  terrainFormat: {
    role: 'terrain-height-decode-and-bilinear-sampler',
    path: 'gayax-web/src/terrain-format.js',
  },
  worlds: {
    role: 'presentation-fit-transform-and-server-bounds',
    path: 'gayax-web/src/worlds.js',
  },
  etcZoneIdentity: {
    role: 'canonical-alias-and-active-interior-identity',
    path: 'gayax-web/public/etc-zone-identity.js',
  },
  etcZoneImporter: {
    role: 'reference-nif-to-model-conversion-pipeline',
    path: 'gayax-web/scripts/import-gayax-etc-zones.js',
  },
  vmdkExtractor: {
    role: 'read-only-sparse-vmdk-ext3-extractor',
    path: 'gayax-web/scripts/import-gayax-patrol-nodes.js',
  },
});

const workspaceSources = {};
const workspaceTexts = new Map();
for (const [key, spec] of Object.entries(WORKSPACE_SOURCE_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.path);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  workspaceTexts.set(spec.path, text);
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
  const text = workspaceTexts.get(relativePath);
  if (text === undefined) {
    throw new Error(`source snapshot missing: ${relativePath}`);
  }
  const matches = [];
  const lines = text.split(/\r?\n/u);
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
  const sourceKey = Object.keys(WORKSPACE_SOURCE_SPECS).find(
    (key) => WORKSPACE_SOURCE_SPECS[key].path === relativePath,
  );
  return {
    path: relativePath,
    sha256: workspaceSources[sourceKey].sha256,
    needle,
    matches,
  };
}

const modulePath = (relativePath) => (
  pathToFileURL(path.join(projectRoot, relativePath)).href
);
const [
  etcZoneIdentityModule,
  worldsModule,
  clientTerrainModule,
] = await Promise.all([
  import(modulePath('public/etc-zone-identity.js')),
  import(modulePath('src/worlds.js')),
  import(modulePath('src/client-terrain.js')),
]);

const readPinnedJson = (logicalPath) => JSON.parse(
  fs.readFileSync(path.join(repoRoot, logicalPath), 'utf8'),
);
const frozenBuffer = (key) => fs.readFileSync(
  path.join(repoRoot, frozenInputs[key].logicalPath),
);
const frozenJson = (key) => JSON.parse(frozenBuffer(key).toString('utf8'));

const sourceAnchors = {
  parseNif: sourceAnchor(
    'anchor.parseNif',
    'gayax-web/src/nif-format.js',
    'export function parseNif(buffer, {',
  ),
  collectSceneLods: sourceAnchor(
    'anchor.collectSceneLods',
    'gayax-web/src/nif-format.js',
    'export function collectSceneLods(parsed) {',
  ),
  nifTransformToMatrix4: sourceAnchor(
    'anchor.nifTransformToMatrix4',
    'gayax-web/src/nif-format.js',
    'export function nifTransformToMatrix4(transform) {',
  ),
  transformPoint: sourceAnchor(
    'anchor.transformPoint',
    'gayax-web/src/nif-format.js',
    'export function transformPoint(matrix, point) {',
  ),
  encodePrimitiveBuffers: sourceAnchor(
    'anchor.encodePrimitiveBuffers',
    'gayax-web/public/character-mesh-format.js',
    'export function encodePrimitiveBuffers({',
  ),
  axisTransform: sourceAnchor(
    'anchor.axisTransform',
    'gayax-web/public/character-mesh-format.js',
    'transform: \'(x, y, z) -> (x, z, -y)\'',
  ),
  parseClientTob: sourceAnchor(
    'anchor.parseClientTob',
    'gayax-web/src/client-map-format.js',
    'export function parseClientTob(buffer) {',
  ),
  terrainDecode: sourceAnchor(
    'anchor.terrainDecode',
    'gayax-web/src/terrain-format.js',
    'export function decodeTerrainHeights(buffer, terrain) {',
  ),
  terrainSample: sourceAnchor(
    'anchor.terrainSample',
    'gayax-web/src/terrain-format.js',
    'export function sampleTerrainHeight(terrain, heights, localX, localY) {',
  ),
  terrainTileIndex: sourceAnchor(
    'anchor.terrainTileIndex',
    'gayax-web/src/terrain-format.js',
    'export { terrainTileIndex };',
  ),
  presentationTransform: sourceAnchor(
    'anchor.presentationTransform',
    'gayax-web/src/worlds.js',
    'export function buildInteriorSceneTransform({',
  ),
  presentationPolicy: sourceAnchor(
    'anchor.presentationPolicy',
    'gayax-web/src/worlds.js',
    "INTERIOR_SCENE_PRECISION = 'B-inferred/presentation-only'",
  ),
  aliasIdentity: sourceAnchor(
    'anchor.aliasIdentity',
    'gayax-web/public/etc-zone-identity.js',
    'ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID',
  ),
  importerBuildGeometry: sourceAnchor(
    'anchor.importerBuildGeometry',
    'gayax-web/scripts/import-gayax-etc-zones.js',
    'function buildGeometry(geometry, worldMatrix, uvSetIndex) {',
  ),
  vmdkExtraction: sourceAnchor(
    'anchor.vmdkExtraction',
    'gayax-web/scripts/import-gayax-patrol-nodes.js',
    'export function extractVmdkFiles(vmdkDir, fileSpecs) {',
  ),
};

const identityConstants = {
  canonicalSceneIds: Object.freeze([
    '120', '121', '131', '220', '221', '222', '320', '321', '520',
  ]),
  activeInteriorIds: Object.freeze([
    '120', '121', '122', '131', '220', '221', '222',
    '320', '321', '322', '520',
  ]),
  aliases: Object.freeze({ 122: '222', 322: '222' }),
};
assertJsonEqual(
  'identity.canonicalSceneIds',
  [...etcZoneIdentityModule.ETC_ZONE_CANONICAL_SCENE_IDS],
  identityConstants.canonicalSceneIds,
);
assertJsonEqual(
  'identity.activeInteriorIds',
  [...etcZoneIdentityModule.ETC_ZONE_ACTIVE_INTERIOR_IDS],
  identityConstants.activeInteriorIds,
);
assertJsonEqual(
  'identity.aliasMap',
  { ...etcZoneIdentityModule.ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID },
  identityConstants.aliases,
);

const NIF_PARSE_OPTIONS = Object.freeze({
  extraBlockTypes: [
    'NiTriStrips',
    'NiTriStripsData',
    'NiUVController',
    'NiUVData',
    'NiGravity',
  ],
  parsedExtraBlockTypes: ['NiUVController', 'NiUVData'],
});
const BRIDGE_TOKEN_PATTERN = /bridge|titanbridge|viaduct|aqueduct|trestle|桥/iu;
const BRIDGE_SHORT_TOKEN_PATTERN = /brg/iu;
const EXPECTED_SCENE_ROWS = Object.freeze({
  120: {
    blocks: 2_735, nodes: 895, shapes: 858, rendered: 62, skipped: 796,
    vertices: 21_012, triangles: 20_127, maxLastAncestorDepth: 5,
  },
  121: {
    blocks: 27_739, nodes: 8_560, shapes: 7_912, rendered: 3_189,
    skipped: 4_723, vertices: 220_398, triangles: 112_087,
    maxLastAncestorDepth: 5,
  },
  131: {
    blocks: 50_246, nodes: 15_265, shapes: 14_062, rendered: 6_673,
    skipped: 7_389, vertices: 434_131, triangles: 221_127,
    maxLastAncestorDepth: 6,
  },
  220: {
    blocks: 8_183, nodes: 2_644, shapes: 2_432, rendered: 559,
    skipped: 1_873, vertices: 94_629, triangles: 182_625,
    maxLastAncestorDepth: 6,
  },
  221: {
    blocks: 14_928, nodes: 4_872, shapes: 4_742, rendered: 517,
    skipped: 4_225, vertices: 77_735, triangles: 35_900,
    maxLastAncestorDepth: 4,
  },
  222: {
    blocks: 3_276, nodes: 976, shapes: 953, rendered: 113, skipped: 840,
    vertices: 13_537, triangles: 12_120, maxLastAncestorDepth: 2,
  },
  320: {
    blocks: 4_612, nodes: 1_563, shapes: 1_524, rendered: 231,
    skipped: 1_293, vertices: 58_877, triangles: 54_976,
    maxLastAncestorDepth: 4,
  },
  321: {
    blocks: 14_594, nodes: 4_802, shapes: 4_626, rendered: 509,
    skipped: 4_117, vertices: 112_165, triangles: 76_764,
    maxLastAncestorDepth: 2,
  },
  520: {
    blocks: 2_378, nodes: 730, shapes: 678, rendered: 147,
    skipped: 531, vertices: 16_274, triangles: 11_480,
    maxLastAncestorDepth: 4,
  },
});
const EXPECTED_SKIPPED_EXTREMA_KEYS = Object.freeze({
  120: [],
  121: ['minY'],
  131: [],
  220: ['maxY'],
  221: ['minY', 'minZ', 'maxZ'],
  222: [],
  320: [],
  321: ['minX', 'minZ', 'maxX'],
  520: ['minX'],
});
const EXPECTED_SKIPPED_EXTREMA_BLOCKS = Object.freeze({
  '121:minY': [12_825],
  '220:maxY': [4_637, 4_646, 4_649, 4_656, 4_665, 4_668, 4_674, 4_681, 4_690, 4_694, 4_703],
  '221:minY': [3_981],
  '221:minZ': [14_926],
  '221:maxZ': [14_608],
  '321:minX': [8_748],
  '321:minZ': [5_028, 5_040, 5_052, 5_058],
  '321:maxX': [2_468],
  '520:minX': [583, 586],
});
const EXPECTED_TOB_COUNTS = Object.freeze({
  120: { layout: 408, valid: 407, invalid: 1 },
  121: { layout: 137, valid: 136, invalid: 1 },
  131: { layout: 0, valid: 0, invalid: 0 },
  220: { layout: 98, valid: 98, invalid: 0 },
  221: { layout: 70, valid: 69, invalid: 1 },
  222: { layout: 0, valid: 0, invalid: 0 },
  320: { layout: 27, valid: 26, invalid: 1 },
  321: { layout: 152, valid: 151, invalid: 1 },
  520: { layout: 12, valid: 12, invalid: 0 },
});
const EXPECTED_INVALID_TOB_KEYS = Object.freeze([
  '120:0:2:26',
  '121:0:3:248',
  '221:0:3:204',
  '320:0:3:251',
  '321:0:4:69',
]);
const EXPECTED_FROZEN_TERRAIN_IDS = Object.freeze([
  '121', '122', '131', '221', '222', '321', '322',
]);
const EXPECTED_TERRAIN_RAW_STATS = Object.freeze({
  121: { minRaw: 0, maxRaw: 10_128, minZ: -500, maxZ: 6.4, forbidden: 397_575 },
  122: { minRaw: 0, maxRaw: 3_057, minZ: -500, maxZ: -347.15, forbidden: 404_278 },
  131: { minRaw: 0, maxRaw: 7_062, minZ: -500, maxZ: -146.9, forbidden: 392_674 },
  221: { minRaw: 0, maxRaw: 8_508, minZ: -500, maxZ: -74.6, forbidden: 400_083 },
  222: { minRaw: 0, maxRaw: 3_057, minZ: -500, maxZ: -347.15, forbidden: 404_278 },
  321: { minRaw: 0, maxRaw: 15_552, minZ: -500, maxZ: 277.6, forbidden: 387_806 },
  322: { minRaw: 0, maxRaw: 3_057, minZ: -500, maxZ: -347.15, forbidden: 404_278 },
});

const scanSemanticTokens = (value, contextPath, output) => {
  if (typeof value === 'string') {
    if (BRIDGE_TOKEN_PATTERN.test(value)) {
      output.push({ path: contextPath, match: value.slice(0, 240) });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      scanSemanticTokens(value[index], `${contextPath}[${index}]`, output);
    }
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (BRIDGE_TOKEN_PATTERN.test(key)) {
      output.push({ path: contextPath, match: key });
    }
    scanSemanticTokens(child, `${contextPath}.${key}`, output);
  }
};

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

function buildPrimitiveGeometry(geometry, worldMatrix, uvSetIndex) {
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

  const keptTriangles = [];
  let droppedTriangles = 0;
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const indexOffset = triangle * 3;
    const a = geometry.indices[indexOffset];
    const b = geometry.indices[indexOffset + 1];
    const c = geometry.indices[indexOffset + 2];
    if (invalidVertices.has(a) || invalidVertices.has(b) || invalidVertices.has(c)) {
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

  const used = new Uint8Array(vertexCount);
  for (const index of keptTriangles) used[index] = 1;
  const sourceVertexToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (used[vertex] && !invalidVertices.has(vertex)) {
      sourceVertexToOutput[vertex] = outputVertexCount;
      outputVertexCount += 1;
    }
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
      [
        geometry.positions[sourceOffset3],
        geometry.positions[sourceOffset3 + 1],
        geometry.positions[sourceOffset3 + 2],
      ],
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

function boundsFromPositionBuffer(positions) {
  if (!positions || positions.length === 0) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis];
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return { min, max };
}

function mergeBoundsList(boundsList) {
  const valid = boundsList.filter(Boolean);
  if (!valid.length) return null;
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

function convertedGeometryBounds(geometry, worldMatrix) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let validVertexCount = 0;
  if (!geometry.hasVertices) return { bounds: null, validVertexCount: 0 };
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    const offset = vertex * 3;
    if (
      !Number.isFinite(geometry.positions[offset])
      || !Number.isFinite(geometry.positions[offset + 1])
      || !Number.isFinite(geometry.positions[offset + 2])
    ) {
      continue;
    }
    const point = transformPoint(
      worldMatrix,
      [geometry.positions[offset], geometry.positions[offset + 1], geometry.positions[offset + 2]],
    );
    const converted = [point[0], point[2], -point[1]];
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], converted[axis]);
      max[axis] = Math.max(max[axis], converted[axis]);
    }
    validVertexCount += 1;
  }
  return validVertexCount
    ? { bounds: { min, max }, validVertexCount }
    : { bounds: null, validVertexCount: 0 };
}

function matrixTransformErrors(matrix) {
  const rows = [
    [matrix[0], matrix[1], matrix[2]],
    [matrix[4], matrix[5], matrix[6]],
    [matrix[8], matrix[9], matrix[10]],
  ];
  const lengths = rows.map((row) => Math.hypot(row[0], row[1], row[2]));
  const scaleError = Math.max(...lengths.map((length) => Math.abs(length - 1)));
  const normalized = rows.map((row, rowIndex) => row.map(
    (value) => (lengths[rowIndex] > 1e-15 ? value / lengths[rowIndex] : value),
  ));
  let orthogonalityError = 0;
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const dot =
        normalized[row][0] * normalized[column][0]
        + normalized[row][1] * normalized[column][1]
        + normalized[row][2] * normalized[column][2];
      orthogonalityError = Math.max(
        orthogonalityError,
        Math.abs(dot - (row === column ? 1 : 0)),
      );
    }
  }
  const determinant = (
    normalized[0][0] * (normalized[1][1] * normalized[2][2] - normalized[1][2] * normalized[2][1])
    - normalized[0][1] * (normalized[1][0] * normalized[2][2] - normalized[1][2] * normalized[2][0])
    + normalized[0][2] * (normalized[1][0] * normalized[2][1] - normalized[1][1] * normalized[2][0])
  );
  return {
    scaleError,
    orthogonalityError,
    determinantSign: Math.sign(determinant),
    determinantError: Math.abs(determinant - 1),
  };
}

function convertNifPoint(point) {
  return [point[0], point[2], -point[1]];
}

function uniformConvertedProjection(point, serverBounds, serverOrigin) {
  return [
    point[0] * 0.05 - serverBounds.minX,
    point[1] * 0.05 - serverOrigin.z,
    point[2] * 0.05 - serverBounds.minY,
  ];
}

function canonicalPresentationPoint(point, transform) {
  const matrix = transform.matrix;
  return [
    matrix[0] * point[0] + matrix[4] * point[1] + matrix[8] * point[2] + matrix[12],
    matrix[1] * point[0] + matrix[5] * point[1] + matrix[9] * point[2] + matrix[13],
    matrix[2] * point[0] + matrix[6] * point[1] + matrix[10] * point[2] + matrix[14],
  ];
}

function unconvertNifPoint(point) {
  return [point[0], -point[2], point[1]];
}

function transformBounds(bounds, mapper) {
  if (!bounds) return null;
  const corners = [];
  for (const x of [bounds.min[0], bounds.max[0]]) {
    for (const y of [bounds.min[1], bounds.max[1]]) {
      for (const z of [bounds.min[2], bounds.max[2]]) {
        corners.push(mapper([x, y, z]));
      }
    }
  }
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const corner of corners) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], corner[axis]);
      max[axis] = Math.max(max[axis], corner[axis]);
    }
  }
  return { min, max };
}

function traverseNifScene(parsed, nodeBlockIndices, shapeBlockIndices) {
  const blocks = parsed.blocks;
  const root = blocks[parsed.rootIndex ?? 0];
  const visited = new Set();
  const duplicateRefs = [];
  const nodeRows = [];
  const shapeRows = [];
  const nonGraphChildRefs = [];
  const nodeByBlockIndex = new Map();

  const visit = (blockIndex, parentMatrix, parentPath, parentNodeDepth) => {
    if (blockIndex === -1) return;
    if (visited.has(blockIndex)) {
      duplicateRefs.push(blockIndex);
      return;
    }
    visited.add(blockIndex);
    const block = blocks[blockIndex];
    if (!block) throw new Error(`scene ref missing: ${blockIndex}`);
    const localMatrix = nifTransformToMatrix4(block);
    const worldMatrix = composeMatrix4(parentMatrix, localMatrix);
    const name = block.name || block.type;
    const pathNodeNames = [...parentPath, name];
    if (shapeBlockIndices.has(blockIndex)) {
      shapeRows.push({
        blockIndex,
        type: block.type,
        name,
        pathNodeNames,
        localMatrix,
        worldMatrix,
        // The collector excludes the shape itself from ancestorNames.
        lastAncestorDepth: parentPath.length - 1,
        rootToShapeEdgeDepth: parentPath.length,
      });
      return;
    }
    if (!nodeBlockIndices.has(blockIndex)) {
      nonGraphChildRefs.push({
        parentBlockIndex: parentPath.parentBlockIndex ?? null,
        childBlockIndex: blockIndex,
        childType: block.type,
        childParsed: block.parsed === true,
      });
      return;
    }
    nodeRows.push({
      blockIndex,
      type: block.type,
      name,
      pathNodeNames,
      localMatrix,
      worldMatrix,
      depth: parentNodeDepth,
    });
    nodeByBlockIndex.set(blockIndex, {
      block,
      blockIndex,
      type: block.type,
      name,
      pathNodeNames,
      localMatrix,
      worldMatrix,
      depth: parentNodeDepth,
    });
    if (!Array.isArray(block.children)) return;
    for (const childRef of block.children) {
      if (!nodeBlockIndices.has(childRef) && !shapeBlockIndices.has(childRef)) {
        nonGraphChildRefs.push({
          parentBlockIndex: blockIndex,
          childBlockIndex: childRef,
          childType: blocks[childRef]?.type ?? null,
          childParsed: blocks[childRef]?.parsed === true,
        });
        continue;
      }
      visit(
        childRef,
        worldMatrix,
        pathNodeNames,
        blockIndex === root.index ? 1 : parentNodeDepth + 1,
      );
    }
  };

  visit(root.index, identityMatrix4(), [], 0);
  return {
    nodeRows,
    shapeRows,
    nodeByBlockIndex,
    visited,
    duplicateRefs,
    nonGraphChildRefs,
    root,
  };
}

function canonicalPrimitiveSignature(zoneId, lodIndex, primitive) {
  return {
    zoneId,
    lodIndex,
    shapeBlockIndex: primitive.shapeBlockIndex,
    geometryBlockIndex: primitive.geometryBlockIndex,
    textureId: primitive.textureId,
    positions: primitive.buffers.positions,
    normals: primitive.buffers.normals,
    uvs: primitive.buffers.uvs,
    indices: primitive.buffers.indices,
  };
}

const sceneGraphRows = [];
const sceneBoundsByZone = {};
const sceneFactByZone = {};
const semanticBridgeMatches = [];
const shortBridgeTokenMatches = [];
let bridgeCandidateGroup = null;
let totalSceneBlocks = 0;
let totalSceneNodes = 0;
let totalSceneShapes = 0;
let totalSkippedShapes = 0;
let totalReconstructedPrimitives = 0;
let totalReconstructedVertices = 0;
let totalReconstructedTriangles = 0;
let totalDuplicateReferences = 0;
let bridgeUniformOriginRaw = null;
let bridgeUniformBoundsRaw = null;
let bridgeCanonicalBoundsRaw = null;
const skippedShapeReasons = {};
const objectTypeCounts = {};
const localMatrixMaxErrors = {
  scaleError: 0,
  orthogonalityError: 0,
  determinantError: 0,
};
const worldMatrixMaxErrors = {
  scaleError: 0,
  orthogonalityError: 0,
  determinantError: 0,
};

for (const zoneId of identityConstants.canonicalSceneIds) {
  const expected = EXPECTED_SCENE_ROWS[zoneId];
  const modelPath = frozenInputs[`modelZ${zoneId}`].logicalPath;
  const model = frozenJson(`modelZ${zoneId}`);
  scanSemanticTokens(model, modelPath, semanticBridgeMatches);
  const nifBuffer = frozenBuffer(`nifZ${zoneId}`);
  const parsed = parseNif(nifBuffer, NIF_PARSE_OPTIONS);
  scanSemanticTokens(parsed.blocks, `nifZ${zoneId}.blocks`, semanticBridgeMatches);
  const lodList = collectSceneLods(parsed);
  assertEqual(`nif.${zoneId}.lodCount`, lodList.length, 1);
  const collectorShapes = lodList.flatMap((lod) => lod.shapes);
  const collectorShapeByBlock = new Map(
    collectorShapes.map((shape) => [shape.blockIndex, shape]),
  );
  assertEqual(
    `nif.${zoneId}.collectorShapeUnique`,
    collectorShapeByBlock.size,
    collectorShapes.length,
  );

  const traversal = traverseNifScene(
    parsed,
    new Set(parsed.nodes.map((node) => node.index)),
    new Set(parsed.shapes.map((shape) => shape.index)),
  );
  const root = traversal.root;
  const rootIdentity = nifTransformToMatrix4(root);
  assertJsonEqual(`nif.${zoneId}.rootIdentityMatrix`, rootIdentity, identityMatrix4());
  assertJsonEqual(`nif.${zoneId}.rootTranslation`, root.translation, [0, 0, 0]);
  assertJsonEqual(`nif.${zoneId}.rootRotation`, root.rotation, [
    1, 0, 0, 0, 1, 0, 0, 0, 1,
  ]);
  assertEqual(`nif.${zoneId}.rootScale`, root.scale, 1);
  assertEqual(`nif.${zoneId}.rootBlockIndex`, parsed.rootIndex, 0);
  assertEqual(`nif.${zoneId}.rootType`, root.type, 'NiNode');
  assertEqual(`nif.${zoneId}.rootName`, root.name, 'Scene Root');
  const expectedNonGraphEffectCounts = zoneId === '222'
    ? { NiRotatingParticles: 10 }
    : zoneId === '520'
      ? { NiRotatingParticles: 8 }
      : {};
  assertJsonEqual(
    `nif.${zoneId}.nonGraphEffectChildRefs`,
    countBy(traversal.nonGraphChildRefs, (entry) => entry.childType),
    expectedNonGraphEffectCounts,
  );
  assertEqual(
    `nif.${zoneId}.nonGraphEffectChildrenUnparsed`,
    traversal.nonGraphChildRefs.every((entry) => entry.childParsed === false),
    true,
  );

  const parsedNodeIndices = new Set(parsed.nodes.map((node) => node.index));
  const parsedShapeIndices = new Set(parsed.shapes.map((shape) => shape.index));
  const visitedNodeIndices = new Set(
    traversal.nodeRows.map((entry) => entry.blockIndex),
  );
  const visitedShapeIndices = new Set(
    traversal.shapeRows.map((entry) => entry.blockIndex),
  );
  assertEqual(`nif.${zoneId}.reachableDuplicateRefs`, traversal.duplicateRefs.length, 0);
  assertEqual(
    `nif.${zoneId}.allParsedNodesReachableOnce`,
    traversal.nodeRows.length === parsed.nodes.length
      && parsedNodeIndices.size === visitedNodeIndices.size
      && [...parsedNodeIndices].every((index) => visitedNodeIndices.has(index)),
    true,
  );
  assertEqual(
    `nif.${zoneId}.allParsedShapesReachableOnce`,
    traversal.shapeRows.length === parsed.shapes.length
      && parsedShapeIndices.size === visitedShapeIndices.size
      && [...parsedShapeIndices].every((index) => visitedShapeIndices.has(index)),
    true,
  );
  assertEqual(
    `nif.${zoneId}.collectorMatchesTraversalShapes`,
    collectorShapes.length === traversal.shapeRows.length
      && traversal.shapeRows.every((row) => collectorShapeByBlock.has(row.blockIndex)),
    true,
  );
  const shapeMatrixMismatchMax = traversal.shapeRows.reduce((maximum, row) => {
    const collector = collectorShapeByBlock.get(row.blockIndex);
    if (!collector) return Infinity;
    let localMax = 0;
    for (let index = 0; index < 16; index += 1) {
      localMax = Math.max(
        localMax,
        Math.abs(collector.worldMatrix[index] - row.worldMatrix[index]),
      );
    }
    return Math.max(maximum, localMax);
  }, 0);
  assertApprox(
    `nif.${zoneId}.shapeWorldMatricesMatchCollector`,
    shapeMatrixMismatchMax,
    0,
    1e-12,
  );

  const shapeTokenMatches = parsed.blocks
    .filter((block) => BRIDGE_SHORT_TOKEN_PATTERN.test(block.name || ''))
    .map((block) => ({
      blockIndex: block.index,
      type: block.type,
      name: block.name,
    }));
  for (const match of shapeTokenMatches) {
    shortBridgeTokenMatches.push({ zoneId, ...match });
  }
  assertJsonEqual(
    `nif.${zoneId}.shortBridgeTokenMatchIndices`,
    shapeTokenMatches.map((match) => match.blockIndex),
    zoneId === '220'
      ? [4, 5, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96, 99, 102, 105, 108, 111, 114, 117, 120, 123, 126]
      : [],
  );

  const zoneLocalMatrixMaxErrors = {
    scaleError: 0,
    orthogonalityError: 0,
    determinantError: 0,
  };
  const zoneWorldMatrixMaxErrors = {
    scaleError: 0,
    orthogonalityError: 0,
    determinantError: 0,
  };
  for (const entry of [...traversal.nodeRows, ...traversal.shapeRows]) {
    const localErrors = matrixTransformErrors(entry.localMatrix);
    const worldErrors = matrixTransformErrors(entry.worldMatrix);
    zoneLocalMatrixMaxErrors.scaleError = Math.max(
      zoneLocalMatrixMaxErrors.scaleError,
      localErrors.scaleError,
    );
    zoneLocalMatrixMaxErrors.orthogonalityError = Math.max(
      zoneLocalMatrixMaxErrors.orthogonalityError,
      localErrors.orthogonalityError,
    );
    zoneLocalMatrixMaxErrors.determinantError = Math.max(
      zoneLocalMatrixMaxErrors.determinantError,
      localErrors.determinantError,
    );
    zoneWorldMatrixMaxErrors.scaleError = Math.max(
      zoneWorldMatrixMaxErrors.scaleError,
      worldErrors.scaleError,
    );
    zoneWorldMatrixMaxErrors.orthogonalityError = Math.max(
      zoneWorldMatrixMaxErrors.orthogonalityError,
      worldErrors.orthogonalityError,
    );
    zoneWorldMatrixMaxErrors.determinantError = Math.max(
      zoneWorldMatrixMaxErrors.determinantError,
      worldErrors.determinantError,
    );
  }
  localMatrixMaxErrors.scaleError = Math.max(
    localMatrixMaxErrors.scaleError,
    zoneLocalMatrixMaxErrors.scaleError,
  );
  localMatrixMaxErrors.orthogonalityError = Math.max(
    localMatrixMaxErrors.orthogonalityError,
    zoneLocalMatrixMaxErrors.orthogonalityError,
  );
  localMatrixMaxErrors.determinantError = Math.max(
    localMatrixMaxErrors.determinantError,
    zoneLocalMatrixMaxErrors.determinantError,
  );
  worldMatrixMaxErrors.scaleError = Math.max(
    worldMatrixMaxErrors.scaleError,
    zoneWorldMatrixMaxErrors.scaleError,
  );
  worldMatrixMaxErrors.orthogonalityError = Math.max(
    worldMatrixMaxErrors.orthogonalityError,
    zoneWorldMatrixMaxErrors.orthogonalityError,
  );
  worldMatrixMaxErrors.determinantError = Math.max(
    worldMatrixMaxErrors.determinantError,
    zoneWorldMatrixMaxErrors.determinantError,
  );
  assertEqual(
    `nif.${zoneId}.positiveDeterminantRowCount`,
    [...traversal.nodeRows, ...traversal.shapeRows].filter((entry) => (
      matrixTransformErrors(entry.worldMatrix).determinantSign === 1
    )).length,
    traversal.nodeRows.length + traversal.shapeRows.length,
  );

  const maxLastAncestorDepth = collectorShapes.reduce(
    (maximum, shape) => Math.max(
      maximum,
      Math.max(0, (shape.ancestorNames?.length ?? 1) - 1),
    ),
    0,
  );
  const maxRootToShapeEdgeDepth = collectorShapes.reduce(
    (maximum, shape) => Math.max(maximum, shape.ancestorNames?.length ?? 0),
    0,
  );
  assertEqual(
    `nif.${zoneId}.maxLastAncestorDepth`,
    maxLastAncestorDepth,
    expected.maxLastAncestorDepth,
  );
  assertEqual(
    `nif.${zoneId}.maxRootToShapeEdgeDepth`,
    maxRootToShapeEdgeDepth,
    expected.maxLastAncestorDepth + 1,
  );

  assertEqual(`nif.${zoneId}.blockCount`, parsed.blockCount, expected.blocks);
  assertEqual(`nif.${zoneId}.nodeCount`, parsed.nodes.length, expected.nodes);
  assertEqual(`nif.${zoneId}.shapeCount`, parsed.shapes.length, expected.shapes);
  const unparsedBlockTypeCounts = countBy(
    parsed.blocks.filter((block) => block.parsed !== true),
    (block) => block.type,
  );
  assertEqual(
    `nif.${zoneId}.sceneGraphNodesParsed`,
    parsed.nodes.every((node) => node.parsed === true),
    true,
  );
  assertEqual(
    `nif.${zoneId}.sceneGraphShapesParsed`,
    parsed.shapes.every((shape) => shape.parsed === true),
    true,
  );
  assertJsonEqual(
    `nif.${zoneId}.unparsedNonSceneBlockTypeCounts`,
    unparsedBlockTypeCounts,
    zoneId === '222'
      ? {
        NiFlipController: 4,
        NiKeyframeController: 1,
        NiKeyframeData: 1,
        NiParticleGrowFade: 10,
        NiParticleSystemController: 10,
        NiPixelData: 14,
        NiRotatingParticles: 10,
        NiRotatingParticlesData: 10,
      }
      : zoneId === '520'
        ? {
          NiGravity: 8,
          NiKeyframeController: 1,
          NiKeyframeData: 1,
          NiParticleGrowFade: 8,
          NiParticleSystemController: 8,
          NiRotatingParticles: 8,
          NiRotatingParticlesData: 8,
        }
        : {},
  );
  assertEqual(
    `nif.${zoneId}.allBlocksAccounted`,
    Object.values(parsed.typeCounts).reduce((sum, count) => sum + count, 0)
      === parsed.blockCount,
    true,
  );
  assertJsonEqual(
    `nif.${zoneId}.blockTypeCounts`,
    parsed.typeCounts,
    model.source.typeCounts,
  );
  for (const [type, count] of Object.entries(parsed.typeCounts)) {
    objectTypeCounts[type] = (objectTypeCounts[type] ?? 0) + count;
  }

  const textureByFile = new Map(
    (model.textures ?? []).map((texture) => [
      String(texture.fileName).toLowerCase(),
      texture,
    ]),
  );
  const reconstructedRows = [];
  const modelPrimitiveRows = (model.lods ?? []).flatMap((lod, lodIndex) => (
    lod.primitives.map((primitive) => ({ lodIndex, primitive }))
  ));
  const skippedExtremaShapeRows = [];
  const allShapeBounds = [];
  const reconstructedBoundsList = [];
  const rawRenderedBoundsList = [];
  const primitiveMismatches = [];
  const textureLookupMismatches = [];
  const skippedShapeRecords = [];
  let renderedVertexCount = 0;
  let renderedTriangleCount = 0;
  let skippedCount = 0;
  let rawTriangleCount = 0;

  for (let lodIndex = 0; lodIndex < lodList.length; lodIndex += 1) {
    for (const shape of lodList[lodIndex].shapes) {
      const geometry = shape.geometry;
      rawTriangleCount += geometry.triangleCount;
      const convertedBoundsInfo = convertedGeometryBounds(
        geometry,
        shape.worldMatrix,
      );
      if (convertedBoundsInfo.bounds) {
        allShapeBounds.push({
          blockIndex: shape.blockIndex,
          name: shape.name,
          nodePath: shape.nodePath,
          bounds: convertedBoundsInfo.bounds,
          reason: null,
        });
        skippedExtremaShapeRows.push({
          blockIndex: shape.blockIndex,
          name: shape.name,
          nodePath: shape.nodePath,
          bounds: convertedBoundsInfo.bounds,
          reason: null,
        });
      }
      const baseSlot = shape.textureInfo.base;
      let skipReason = null;
      if (!baseSlot || !baseSlot.source) {
        skipReason = 'no-base-texture';
      } else if (!baseSlot.file?.pngFileName) {
        skipReason = 'embedded-base-texture';
      }
      const textureFileKey = baseSlot?.file?.pngFileName?.toLowerCase() ?? null;
      const matchedTexture = textureFileKey
        ? textureByFile.get(textureFileKey) ?? null
        : null;
      if (!skipReason && !matchedTexture) {
        skipReason = 'texture-not-found';
      }
      if (skipReason) {
        skippedCount += 1;
        skippedShapeReasons[skipReason] = (skippedShapeReasons[skipReason] ?? 0) + 1;
        skippedShapeRecords.push({
          shapeBlockIndex: shape.blockIndex,
          shapeName: shape.name,
          reason: skipReason,
        });
        if (convertedBoundsInfo.bounds) {
          const lastRow = skippedExtremaShapeRows.at(-1);
          lastRow.reason = skipReason;
        }
        continue;
      }
      if (convertedBoundsInfo.bounds) {
        rawRenderedBoundsList.push(convertedBoundsInfo.bounds);
      }

      const sourceTextureId = textureIdFromSourceFile(
        baseSlot.source.sourceFileName,
      ).textureId.toLowerCase();
      if (matchedTexture.id !== sourceTextureId) {
        textureLookupMismatches.push({
          shapeBlockIndex: shape.blockIndex,
          actual: matchedTexture.id,
          expected: sourceTextureId,
        });
      }
      const uvSetIndex = baseSlot.uvSet ?? 0;
      const built = buildPrimitiveGeometry(
        geometry,
        shape.worldMatrix,
        uvSetIndex,
      );
      if (!built.positions) {
        throw new Error(
          `unexpected geometry skip for zone ${zoneId} block ${shape.blockIndex}: ${built.skippedReason}`,
        );
      }
      const primitiveIndex = reconstructedRows.length;
      const primitive = {
        id: `lod${lodIndex}-p${String(primitiveIndex).padStart(4, '0')}`,
        shapeBlockIndex: shape.blockIndex,
        geometryBlockIndex: geometry.index,
        textureId: sourceTextureId,
        buffers: encodePrimitiveBuffers(built),
      };
      reconstructedRows.push(primitive);
      const primitiveBounds = boundsFromPositionBuffer(built.positions);
      reconstructedBoundsList.push(primitiveBounds);
      renderedVertexCount += built.outputVertexCount;
      renderedTriangleCount += built.indices.length / 3;
    }
  }

  assertEqual(
    `nif.${zoneId}.reconstructedPrimitiveCount`,
    reconstructedRows.length,
    expected.rendered,
  );
  assertEqual(`nif.${zoneId}.skippedShapeCount`, skippedCount, expected.skipped);
  assertEqual(
    `nif.${zoneId}.renderedVertexCount`,
    renderedVertexCount,
    expected.vertices,
  );
  assertEqual(
    `nif.${zoneId}.renderedTriangleCount`,
    renderedTriangleCount,
    expected.triangles,
  );
  assertEqual(
    `nif.${zoneId}.modelPrimitiveCount`,
    modelPrimitiveRows.length,
    reconstructedRows.length,
  );
  assertJsonEqual(
    `nif.${zoneId}.conversionTotals`,
    {
      sourceShapes: model.conversion.sourceShapes,
      sourceResolvedShapes: model.conversion.sourceResolvedShapes,
      skippedShapes: model.conversion.skippedShapes,
      skippedShapeReasons: model.conversion.skippedShapeReasons,
    },
    {
      sourceShapes: expected.shapes,
      sourceResolvedShapes: expected.rendered,
      skippedShapes: expected.skipped,
      skippedShapeReasons: { 'no-base-texture': expected.skipped },
    },
  );

  const actualRows = modelPrimitiveRows;
  for (let index = 0; index < reconstructedRows.length; index += 1) {
    const rebuilt = reconstructedRows[index];
    const actual = actualRows[index]?.primitive;
    if (!actual) {
      primitiveMismatches.push({ index, reason: 'missing-model-primitive' });
      continue;
    }
    for (const field of [
      'shapeBlockIndex',
      'geometryBlockIndex',
      'textureId',
    ]) {
      if (actual[field] !== rebuilt[field]) {
        primitiveMismatches.push({
          index,
          field,
          actual: actual[field],
          expected: rebuilt[field],
        });
      }
    }
    for (const bufferName of ['positions', 'normals', 'uvs', 'indices']) {
      if (actual.buffers?.[bufferName] !== rebuilt.buffers[bufferName]) {
        primitiveMismatches.push({
          index,
          field: `buffers.${bufferName}`,
          actualSha256: sha256(String(actual.buffers?.[bufferName] ?? '')),
          expectedSha256: sha256(rebuilt.buffers[bufferName]),
        });
      }
    }
  }
  assertJsonEqual(
    `nif.${zoneId}.primitiveMismatches`,
    primitiveMismatches,
    [],
  );
  assertJsonEqual(
    `nif.${zoneId}.textureLookupMismatches`,
    textureLookupMismatches,
    [],
  );
  const rebuiltPrimitiveSignatures = reconstructedRows.map((primitive) => (
    canonicalPrimitiveSignature(zoneId, 0, primitive)
  ));
  const actualPrimitiveSignatures = actualRows.map(({ lodIndex, primitive }) => (
    canonicalPrimitiveSignature(zoneId, lodIndex, primitive)
  ));
  const rebuiltPrimitiveDigest = sha256(
    canonicalJson(rebuiltPrimitiveSignatures),
  );
  const actualPrimitiveDigest = sha256(
    canonicalJson(actualPrimitiveSignatures),
  );
  assertEqual(
    `nif.${zoneId}.canonicalPrimitiveDigest`,
    rebuiltPrimitiveDigest,
    actualPrimitiveDigest,
  );

  const canonicalBounds = mergeBoundsList(reconstructedBoundsList);
  assertJsonEqual(
    `nif.${zoneId}.reconstructedBounds`,
    {
      min: roundArray(canonicalBounds.min, 6),
      max: roundArray(canonicalBounds.max, 6),
    },
    {
      min: roundArray(model.bounds.min, 6),
      max: roundArray(model.bounds.max, 6),
    },
  );
  assertJsonEqual(
    `nif.${zoneId}.modelBounds`,
    {
      min: roundArray(canonicalBounds.min, 6),
      max: roundArray(canonicalBounds.max, 6),
    },
    {
      min: roundArray(model.bounds.min, 6),
      max: roundArray(model.bounds.max, 6),
    },
  );

  const rawAllShapesBounds = mergeBoundsList(
    skippedExtremaShapeRows.map((row) => row.bounds),
  );
  const rawRenderedBounds = mergeBoundsList(rawRenderedBoundsList);
  const skippedExtrema = [];
  const skippedExtremaAxisAudit = [];
  for (const axis of ['min', 'max']) {
    for (let axisIndex = 0; axisIndex < 3; axisIndex += 1) {
      const rawValue = rawAllShapesBounds[axis][axisIndex];
      const rawRenderedValue = rawRenderedBounds[axis][axisIndex];
      const canonicalValue = canonicalBounds[axis][axisIndex];
      const axisName = `${axis}${['X', 'Y', 'Z'][axisIndex]}`;
      const extendsBeyond = axis === 'min'
        ? rawValue < rawRenderedValue - 1e-7
        : rawValue > rawRenderedValue + 1e-7;
      const contributors = skippedExtremaShapeRows
        .filter((row) => (
          row.reason !== null
          && row.bounds
          && Math.abs(row.bounds[axis][axisIndex] - rawValue) <= 1e-6
        ))
        .map((row) => ({
          shapeBlockIndex: row.blockIndex,
          shapeName: row.name,
          nodePath: row.nodePath,
          reason: row.reason,
          boundValue: round(row.bounds[axis][axisIndex], 6),
        }))
        .sort((left, right) => left.shapeBlockIndex - right.shapeBlockIndex);
      skippedExtremaAxisAudit.push({
        axis: axisName,
        raw: round(rawValue, 6),
        rawRendered: round(rawRenderedValue, 6),
        canonicalModel: round(canonicalValue, 6),
        difference: round(
          axis === 'min'
            ? rawRenderedValue - rawValue
            : rawValue - rawRenderedValue,
          6,
        ),
        extendsBeyond,
        skippedContributorCount: contributors.length,
        skippedContributors: contributors.map((entry) => entry.shapeBlockIndex),
      });
      if (!extendsBeyond || contributors.length === 0) continue;
      skippedExtrema.push({
        axis: axisName,
        rawAllGeometryExtreme: round(rawValue, 6),
        canonicalRenderedExtreme: round(rawRenderedValue, 6),
        canonicalModelExtreme: round(canonicalValue, 6),
        extension: round(Math.abs(rawValue - rawRenderedValue), 6),
        contributorCount: contributors.length,
        contributors,
      });
    }
  }
  assertJsonEqual(
    `nif.${zoneId}.skippedExtremaAxes`,
    skippedExtrema.map((entry) => entry.axis),
    EXPECTED_SKIPPED_EXTREMA_KEYS[zoneId],
    `axes=${JSON.stringify(skippedExtremaAxisAudit)} expected=${JSON.stringify(EXPECTED_SKIPPED_EXTREMA_KEYS[zoneId])}`,
  );
  for (const entry of skippedExtrema) {
    assertJsonEqual(
      `nif.${zoneId}.skippedExtremaBlocks.${entry.axis}`,
      entry.contributors.map((row) => row.shapeBlockIndex),
      EXPECTED_SKIPPED_EXTREMA_BLOCKS[`${zoneId}:${entry.axis}`],
    );
  }

  const world = worldsModule.WORLDS.get(zoneId);
  check(`world.${zoneId}.exists`, Boolean(world), zoneId);
  const serverBounds = world.original.server.bounds;
  const serverOrigin = world.original.server.origin;
  const presentation = worldsModule.buildInteriorSceneTransform({
    bounds: {
      min: canonicalBounds.min,
      max: canonicalBounds.max,
    },
    server: world.original.server,
    worldWidth: world.width,
    worldHeight: world.height,
  });
  assertJsonEqual(
    `world.${zoneId}.presentationPolicy`,
    {
      scale: presentation.scale,
      sourceToWorldRatio: presentation.sourceToWorldRatio,
      axisSigns: presentation.axisSigns,
      reflectionAxis: presentation.reflectionAxis,
      determinantSign: presentation.determinantSign,
      yawRadians: presentation.yawRadians,
      placementSource: worldsModule.INTERIOR_SCENE_PRESENTATION_SOURCE,
      precision: worldsModule.INTERIOR_SCENE_PRECISION,
      authoritativeCollision: false,
    },
    {
      scale: 0.05,
      sourceToWorldRatio: 20,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
      placementSource: 'web-replica-presentation-fit',
      precision: 'B-inferred/presentation-only',
      authoritativeCollision: false,
    },
  );
  assertJsonEqual(
    `world.${zoneId}.presentationTranslation`,
    presentation.translation,
    {
      x: -serverBounds.minX,
      y: -serverOrigin.z,
      z: -serverBounds.minY,
    },
  );
  assertJsonEqual(
    `world.${zoneId}.canonicalMappedBounds`,
    {
      min: roundArray(presentation.mappedBounds.min, 6),
      max: roundArray(presentation.mappedBounds.max, 6),
    },
    {
      min: roundArray(world.interiorScene.mappedBounds.min, 6),
      max: roundArray(world.interiorScene.mappedBounds.max, 6),
    },
  );

  if (zoneId === '220') {
    const candidateNodeBlockIndices = new Set([4, 5, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96, 99, 102, 105, 108, 111, 114, 117, 120, 123, 126]);
    const candidateNodes = shapeTokenMatches.filter((match) => (
      candidateNodeBlockIndices.has(match.blockIndex)
    ));
    const candidateShapes = collectorShapes.filter((shape) => (
      shape.ancestorNodes.some((node) => candidateNodeBlockIndices.has(node.blockIndex))
    ));
    const parentNode = traversal.nodeByBlockIndex.get(4);
    check(`bridge.candidate.${zoneId}.parentNode`, Boolean(parentNode), 'block 4');
    check(
      `bridge.candidate.${zoneId}.parentPath`,
      canonicalJson(parentNode.pathNodeNames) === canonicalJson([
        'Scene Root', 'col', 'dummy_brg',
      ]),
      parentNode.pathNodeNames.join(' > '),
    );
    const parentOriginNif = [
      parentNode.worldMatrix[3],
      parentNode.worldMatrix[7],
      parentNode.worldMatrix[11],
    ];
    const parentOriginConverted = convertNifPoint(parentOriginNif);
    const parentOriginUniformMapped = uniformConvertedProjection(
      parentOriginConverted,
      serverBounds,
      serverOrigin,
    );
    const parentOriginCanonicalMapped = canonicalPresentationPoint(
      parentOriginConverted,
      presentation,
    );
    const candidateShapeRows = [];
    const candidateBoundsList = [];
    let candidateRawVertices = 0;
    let candidateRawTriangles = 0;
    let candidateUvSetCount = 0;
    let candidateTexturedCount = 0;
    for (const shape of candidateShapes) {
      const geometry = shape.geometry;
      candidateRawVertices += geometry.vertexCount;
      candidateRawTriangles += geometry.triangleCount;
      candidateUvSetCount += geometry.uvSetCount;
      if (shape.textureInfo.base?.source) candidateTexturedCount += 1;
      const boundsInfo = convertedGeometryBounds(geometry, shape.worldMatrix);
      if (boundsInfo.bounds) candidateBoundsList.push(boundsInfo.bounds);
      candidateShapeRows.push({
        shapeBlockIndex: shape.blockIndex,
        name: shape.name,
        parentNodeBlockIndex: shape.ancestorNodes.at(-1)?.blockIndex ?? null,
        parentNodeName: shape.ancestorNames.at(-1) ?? null,
        shapeType: parsed.blocks[shape.blockIndex].type,
        geometryBlockIndex: geometry.index,
        geometryType: geometry.stripCount === undefined
          ? 'NiTriShapeData'
          : 'NiTriStripsData',
        vertexCount: geometry.vertexCount,
        triangleCount: geometry.triangleCount,
        uvSetCount: geometry.uvSetCount,
        hasBaseTexture: Boolean(shape.textureInfo.base?.source),
        hasTexturingProperty: Boolean(shape.texturing),
        skippedReason: 'no-base-texture',
      });
    }
    const candidateBounds = mergeBoundsList(candidateBoundsList);
    const candidateNifBounds = transformBounds(candidateBounds, unconvertNifPoint);
    const candidateUniformBounds = uniformConvertedProjection(
      candidateBounds.min,
      serverBounds,
      serverOrigin,
    );
    const candidateUniformBoundsMax = uniformConvertedProjection(
      candidateBounds.max,
      serverBounds,
      serverOrigin,
    );
    const candidateCanonicalBounds = transformBounds(
      candidateBounds,
      (point) => canonicalPresentationPoint(point, presentation),
    );
    bridgeUniformOriginRaw = parentOriginUniformMapped;
    bridgeUniformBoundsRaw = {
      min: candidateUniformBounds,
      max: candidateUniformBoundsMax,
    };
    bridgeCanonicalBoundsRaw = candidateCanonicalBounds;
    assertEqual(
      `bridge.candidate.${zoneId}.matchedNodeCount`,
      candidateNodes.length,
      42,
    );
    assertEqual(
      `bridge.candidate.${zoneId}.childShapeCount`,
      candidateShapeRows.length,
      41,
    );
    assertEqual(
      `bridge.candidate.${zoneId}.shapeBlockOrder`,
      canonicalJson(candidateShapeRows.map((row) => row.shapeBlockIndex)),
      canonicalJson([6, 10, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103, 106, 109, 112, 115, 118, 121, 124, 127]),
    );
    assertEqual(
      `bridge.candidate.${zoneId}.allShapesUntextured`,
      candidateShapeRows.every((row) => (
        row.hasBaseTexture === false
        && row.hasTexturingProperty === false
        && row.uvSetCount === 0
        && row.skippedReason === 'no-base-texture'
      )),
      true,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.uniformMappedOriginX`,
      parentOriginUniformMapped[0],
      1308.279296875,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.uniformMappedOriginY`,
      parentOriginUniformMapped[1],
      82.75759326171875,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.uniformMappedOriginZ`,
      parentOriginUniformMapped[2],
      -14717.8640625,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedOriginX`,
      parentOriginCanonicalMapped[0],
      1308.279296875,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedOriginY`,
      parentOriginCanonicalMapped[1],
      82.757592773438,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedOriginZ`,
      parentOriginCanonicalMapped[2],
      3717.8640625,
      2e-4,
    );
    bridgeCandidateGroup = {
      zoneId,
      classification:
        'raw-name-and-topology-candidate-excluded-untextured-collision-branch',
      tokenPattern: BRIDGE_SHORT_TOKEN_PATTERN.source,
      semanticConfirmed: false,
      matchedNodes: candidateNodes,
      parentNode: {
        blockIndex: parentNode.blockIndex,
        type: parentNode.type,
        name: parentNode.name,
        path: parentNode.pathNodeNames,
        localTranslation: parentNode.block.translation,
        parentWorldOriginNif: roundArray(parentOriginNif, 6),
        axisConvertedOrigin: roundArray(parentOriginConverted, 6),
        uniformProjectedOrigin: roundArray(parentOriginUniformMapped, 12),
        canonicalWebMappedOrigin: roundArray(parentOriginCanonicalMapped, 6),
      },
      childNodeCount: 41,
      childShapeCount: candidateShapeRows.length,
      shapes: candidateShapeRows,
      rawGeometryTotals: {
        vertices: candidateRawVertices,
        triangles: candidateRawTriangles,
        uvSetCount: candidateUvSetCount,
        texturedShapeCount: candidateTexturedCount,
      },
      nifBounds: {
        min: roundArray(candidateNifBounds.min, 6),
        max: roundArray(candidateNifBounds.max, 6),
      },
      axisConvertedBounds: {
        min: roundArray(candidateBounds.min, 6),
        max: roundArray(candidateBounds.max, 6),
      },
      uniformProjectedBounds: {
        min: roundArray(candidateUniformBounds, 6),
        max: roundArray(candidateUniformBoundsMax, 6),
        center: roundArray([
          (candidateUniformBounds[0] + candidateUniformBoundsMax[0]) / 2,
          (candidateUniformBounds[1] + candidateUniformBoundsMax[1]) / 2,
          (candidateUniformBounds[2] + candidateUniformBoundsMax[2]) / 2,
        ], 12),
      },
      canonicalWebMappedBounds: {
        min: roundArray(candidateCanonicalBounds.min, 6),
        max: roundArray(candidateCanonicalBounds.max, 6),
      },
      canonicalMappedBounds: {
        min: roundArray(presentation.mappedBounds.min, 6),
        max: roundArray(presentation.mappedBounds.max, 6),
      },
      projectedOutsideCanonicalMappedBounds: (
        candidateUniformBounds[0] < presentation.mappedBounds.min[0]
        || candidateUniformBoundsMax[0] > presentation.mappedBounds.max[0]
        || candidateUniformBounds[2] < presentation.mappedBounds.min[2]
        || candidateUniformBoundsMax[2] > presentation.mappedBounds.max[2]
      ),
      canonicalWebInsideMappedBounds: (
        candidateCanonicalBounds.min[0] >= presentation.mappedBounds.min[0]
        && candidateCanonicalBounds.max[0] <= presentation.mappedBounds.max[0]
        && candidateCanonicalBounds.min[1] >= presentation.mappedBounds.min[1]
        && candidateCanonicalBounds.max[1] <= presentation.mappedBounds.max[1]
        && candidateCanonicalBounds.min[2] >= presentation.mappedBounds.min[2]
        && candidateCanonicalBounds.max[2] <= presentation.mappedBounds.max[2]
      ),
      mappingFormulas: {
        axisConvertedOrigin:
          '(nifX, nifY, nifZ) -> (nifX, nifZ, -nifY)',
        uniformPositiveProjection:
          '(convertedX * 0.05 - serverBounds.minX, '
          + 'convertedY * 0.05 - serverOrigin.z, '
          + 'convertedZ * 0.05 - serverBounds.minY)',
        canonicalWebPresentation:
          '(convertedX * 0.05 - serverBounds.minX, '
          + 'convertedY * 0.05 - serverOrigin.z, '
          + 'convertedZ * -0.05 - serverBounds.minY)',
      },
      mappingBoundary:
        'The uniform positive-scale projection is a counterfactual diagnostic and falls far outside canonical mapped Z bounds. The shipped worlds.js column-major presentation applies axisSigns z=-1 and places the same candidate bounds inside canonical mapped X/Y/Z bounds. This does not establish bridge semantics.',
      interpretationBoundary:
        'Only a raw-name/topology candidate; all 41 shapes are untextured collision-branch geometry skipped by the canonical renderer. No bridge semantics or runtime collision behavior is confirmed.',
    };
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMinX`,
      bridgeCandidateGroup.nifBounds.min[0],
      -57107.956411,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMinY`,
      bridgeCandidateGroup.nifBounds.min[1],
      181083.505312,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMinZ`,
      bridgeCandidateGroup.nifBounds.min[2],
      4783.092037,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMaxX`,
      bridgeCandidateGroup.nifBounds.max[0],
      -50560.874417,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMaxY`,
      bridgeCandidateGroup.nifBounds.max[1],
      187631.074996,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.nifBoundsMaxZ`,
      bridgeCandidateGroup.nifBounds.max[2],
      8207.210926,
      1e-6,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMinX`,
      bridgeCandidateGroup.canonicalWebMappedBounds.min[0],
      1144.602179,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMinY`,
      bridgeCandidateGroup.canonicalWebMappedBounds.min[1],
      -2.845398,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMinZ`,
      bridgeCandidateGroup.canonicalWebMappedBounds.min[2],
      3554.175266,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMaxX`,
      bridgeCandidateGroup.canonicalWebMappedBounds.max[0],
      1471.956279,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMaxY`,
      bridgeCandidateGroup.canonicalWebMappedBounds.max[1],
      168.360546,
      2e-4,
    );
    assertApprox(
      `bridge.candidate.${zoneId}.canonicalWebMappedMaxZ`,
      bridgeCandidateGroup.canonicalWebMappedBounds.max[2],
      3881.55375,
      2e-4,
    );
    assertEqual(
      `bridge.candidate.${zoneId}.uniformOutsideMappedBounds`,
      bridgeCandidateGroup.projectedOutsideCanonicalMappedBounds,
      true,
    );
    assertEqual(
      `bridge.candidate.${zoneId}.canonicalInsideMappedBounds`,
      bridgeCandidateGroup.canonicalWebInsideMappedBounds,
      true,
    );
  }

  totalSceneBlocks += parsed.blockCount;
  totalSceneNodes += parsed.nodes.length;
  totalSceneShapes += parsed.shapes.length;
  totalSkippedShapes += skippedCount;
  totalReconstructedPrimitives += reconstructedRows.length;
  totalReconstructedVertices += renderedVertexCount;
  totalReconstructedTriangles += renderedTriangleCount;
  totalDuplicateReferences += traversal.duplicateRefs.length;
  sceneBoundsByZone[zoneId] = {
    canonical: canonicalBounds,
    mapped: presentation.mappedBounds,
  };
  const chunk = {
    zoneId,
    source: {
      nifPath: frozenInputs[`nifZ${zoneId}`].logicalPath,
      nifBytes: frozenInputs[`nifZ${zoneId}`].bytes,
      nifSha256: frozenInputs[`nifZ${zoneId}`].sha256,
      modelPath,
      modelBytes: frozenInputs[`modelZ${zoneId}`].bytes,
      modelSha256: frozenInputs[`modelZ${zoneId}`].sha256,
      header: parsed.format,
    },
    sceneGraph: {
      rootBlockIndex: parsed.rootIndex,
      rootType: root.type,
      rootName: root.name,
      rootLocalTranslation: root.translation,
      rootLocalRotation: root.rotation,
      rootLocalScale: root.scale,
      lodCount: lodList.length,
      blockCount: parsed.blockCount,
      allSceneGraphBlocksParsed: true,
      allBlocksAccounted: true,
      unparsedNonSceneBlockTypeCounts: unparsedBlockTypeCounts,
      nonGraphEffectChildRefs: traversal.nonGraphChildRefs,
      nodeCount: parsed.nodes.length,
      shapeCount: parsed.shapes.length,
      reachableNodeCount: traversal.nodeRows.length,
      reachableShapeCount: traversal.shapeRows.length,
      duplicateReferenceCount: traversal.duplicateRefs.length,
      blockTypeCounts: parsed.typeCounts,
      maxLastAncestorDepth,
      maxRootToShapeEdgeDepth,
      worldMatrixPolicy: {
        composition: 'parentWorld * local (row-major)',
        expectedScale: 1,
        expectedRotationDeterminantSign: 1,
        maximumScaleError: Math.max(
          zoneLocalMatrixMaxErrors.scaleError,
          zoneWorldMatrixMaxErrors.scaleError,
        ),
        maximumOrthogonalityError: Math.max(
          zoneLocalMatrixMaxErrors.orthogonalityError,
          zoneWorldMatrixMaxErrors.orthogonalityError,
        ),
        maximumDeterminantError: Math.max(
          zoneLocalMatrixMaxErrors.determinantError,
          zoneWorldMatrixMaxErrors.determinantError,
        ),
        tolerance: 1e-5,
      },
    },
    primitiveReconstruction: {
      sourceShapeCount: parsed.shapes.length,
      renderedPrimitiveCount: reconstructedRows.length,
      skippedShapeCount: skippedCount,
      skippedShapeReasons: countBy(
        skippedShapeRecords,
        (entry) => entry.reason,
      ),
      renderedVertexCount,
      renderedTriangleCount,
      rawTriangleCount,
      rebuiltPrimitiveDigestSha256: rebuiltPrimitiveDigest,
      modelPrimitiveDigestSha256: actualPrimitiveDigest,
      exactMatchFields: [
        'shapeBlockIndex',
        'geometryBlockIndex',
        'textureId',
        'buffers.positions',
        'buffers.normals',
        'buffers.uvs',
        'buffers.indices',
      ],
      bufferEncoding: {
        positions: 'Float32Array little-endian base64',
        normals: 'Float32Array little-endian base64',
        uvs: 'Float32Array little-endian base64, no Y flip',
        indices: 'Uint16Array little-endian base64',
      },
      canonicalBounds: {
        min: roundArray(canonicalBounds.min, 6),
        max: roundArray(canonicalBounds.max, 6),
        size: roundArray(canonicalBounds.size, 6),
      },
      modelBounds: {
        min: roundArray(model.bounds.min, 6),
        max: roundArray(model.bounds.max, 6),
        size: roundArray(model.bounds.size, 6),
      },
      allGeometryBoundsIncludingSkipped: {
        min: roundArray(rawAllShapesBounds.min, 6),
        max: roundArray(rawAllShapesBounds.max, 6),
      },
      skippedExtrema,
    },
    presentation: {
      placementSource: worldsModule.INTERIOR_SCENE_PRESENTATION_SOURCE,
      precision: worldsModule.INTERIOR_SCENE_PRECISION,
      authoritativeCollision: false,
      scale: presentation.scale,
      sourceToWorldRatio: presentation.sourceToWorldRatio,
      axisSigns: presentation.axisSigns,
      reflectionAxis: presentation.reflectionAxis,
      determinantSign: presentation.determinantSign,
      yawRadians: presentation.yawRadians,
      translation: presentation.translation,
      sourceBounds: {
        min: roundArray(canonicalBounds.min, 6),
        max: roundArray(canonicalBounds.max, 6),
      },
      mappedBounds: {
        min: roundArray(presentation.mappedBounds.min, 6),
        max: roundArray(presentation.mappedBounds.max, 6),
        size: roundArray(presentation.mappedBounds.size, 6),
      },
      boundsOverflow: {
        minX: round(presentation.boundsOverflow.minX, 6),
        maxX: round(presentation.boundsOverflow.maxX, 6),
        minZ: round(presentation.boundsOverflow.minZ, 6),
        maxZ: round(presentation.boundsOverflow.maxZ, 6),
      },
      formula: {
        nifWorldToConverted: '(x, y, z) -> (x, z, -y)',
        canonicalWebPresentation:
          'converted * (0.05, 0.05, -0.05) + (-serverBounds.minX, -serverOrigin.z, -serverBounds.minY)',
        uniformPositiveProjectionTestedSeparately:
          '(convertedX * 0.05 - serverBounds.minX, convertedY * 0.05 - serverOrigin.z, convertedZ * 0.05 - serverBounds.minY)',
      },
      serverBounds: {
        minX: serverBounds.minX,
        minY: serverBounds.minY,
        maxX: serverBounds.maxX,
        maxY: serverBounds.maxY,
        width: serverBounds.width,
        height: serverBounds.height,
      },
      serverOrigin: {
        x: serverOrigin.x,
        y: serverOrigin.y,
        z: serverOrigin.z,
      },
    },
    evidenceGrade: 'A-static-reconstruction',
  };
  sceneGraphRows.push(chunk);
  sceneFactByZone[zoneId] = chunk;
}

assertEqual('scene.aggregateBlocks', totalSceneBlocks, 128_691);
assertEqual('scene.aggregateNodes', totalSceneNodes, 40_307);
assertEqual('scene.aggregateShapes', totalSceneShapes, 37_787);
assertEqual('scene.aggregateSkippedShapes', totalSkippedShapes, 25_787);
assertEqual('scene.aggregateRenderedPrimitives', totalReconstructedPrimitives, 12_000);
assertEqual('scene.aggregateRenderedVertices', totalReconstructedVertices, 1_048_758);
assertEqual(
  'scene.aggregateRenderedTriangles',
  totalReconstructedTriangles,
  727_206,
);
assertJsonEqual(
  'scene.aggregateSkippedReasons',
  sortedObject(Object.entries(skippedShapeReasons)),
  { 'no-base-texture': 25_787 },
);
assertEqual('scene.duplicateReferenceTotal', totalDuplicateReferences, 0);
assertEqual(
  'scene.worldMatrixScaleErrorWithinTolerance',
  worldMatrixMaxErrors.scaleError < 1e-5,
  true,
);
assertEqual(
  'scene.worldMatrixOrthogonalityErrorWithinTolerance',
  worldMatrixMaxErrors.orthogonalityError < 1e-5,
  true,
);
assertEqual(
  'scene.worldMatrixDeterminantErrorWithinTolerance',
  worldMatrixMaxErrors.determinantError < 1e-5,
  true,
);
assertEqual(
  'scene.semanticTokenScanZero',
  semanticBridgeMatches.length,
  0,
);
assertEqual(
  'scene.shortBridgeTokenMatchCount',
  shortBridgeTokenMatches.length,
  42,
);
assertEqual(
  'scene.shortBridgeTokensZone220Only',
  shortBridgeTokenMatches.every((match) => match.zoneId === '220'),
  true,
);
assertEqual('bridge.candidateGroupPresent', Boolean(bridgeCandidateGroup), true);

const e144Evidence = frozenJson('e144Evidence');
const KNOWN_TOB_TYPES = new Set(CLIENT_TOB_KNOWN_OBJECT_TYPES);
assertJsonEqual(
  'tob.knownTypeIds',
  [...CLIENT_TOB_KNOWN_OBJECT_TYPES],
  [0, 1, 2, 3, 4, 6, 7],
);
const EXPECTED_TOB_LAYOUT_COUNTS = Object.freeze({
  120: 408,
  121: 137,
  131: 0,
  220: 98,
  221: 70,
  222: 0,
  320: 27,
  321: 152,
  520: 12,
});
const EXPECTED_TOB_VALID_COUNTS = Object.freeze({
  120: 407,
  121: 136,
  131: 0,
  220: 98,
  221: 69,
  222: 0,
  320: 26,
  321: 151,
  520: 12,
});
const tobAuditByZone = {};
const validTobRecordsByZone = {};
const invalidTobRecords = [];
const allTypeCounts = {};
const allKnownLayoutTypeCounts = {};
let totalTobRecordCount = 0;
let totalKnownLayoutRecordCount = 0;
let totalValidTobRecordCount = 0;
let totalUnknownTobRecordCount = 0;

for (const zoneId of identityConstants.canonicalSceneIds) {
  const buffer = frozenBuffer(`tobZ${zoneId}`);
  const parsedTob = parseClientTob(buffer);
  check(
    `tob.${zoneId}.layout`,
    parsedTob.kind === 'records' && parsedTob.recordBytes === 32,
    `${parsedTob.kind}/${parsedTob.recordBytes}`,
  );
  const knownLayoutRecords = parsedTob.records.filter((record) => (
    KNOWN_TOB_TYPES.has(record.type) && record.fields
  ));
  const unknownTypeRecords = parsedTob.records.filter((record) => (
    !KNOWN_TOB_TYPES.has(record.type)
  ));
  const validRecords = knownLayoutRecords.filter((record) => (
    Number.isFinite(record.fields.clientWorldX)
    && Number.isFinite(record.fields.clientWorldY)
    && Math.abs(record.fields.clientWorldX) < 2_000_000
    && Math.abs(record.fields.clientWorldY) < 2_000_000
  ));
  assertEqual(
    `tob.${zoneId}.knownLayoutCount`,
    knownLayoutRecords.length,
    EXPECTED_TOB_LAYOUT_COUNTS[zoneId],
  );
  assertEqual(
    `tob.${zoneId}.validCount`,
    validRecords.length,
    EXPECTED_TOB_VALID_COUNTS[zoneId],
  );

  const typeCounts = countBy(parsedTob.records, (record) => record.type);
  const layoutTypeCounts = countBy(
    knownLayoutRecords,
    (record) => record.type,
  );
  for (const [type, count] of Object.entries(typeCounts)) {
    allTypeCounts[type] = (allTypeCounts[type] ?? 0) + count;
  }
  for (const [type, count] of Object.entries(layoutTypeCounts)) {
    allKnownLayoutTypeCounts[type] =
      (allKnownLayoutTypeCounts[type] ?? 0) + count;
  }

  const presentation = sceneFactByZone[zoneId].presentation;
  const mappedBounds = presentation.mappedBounds;
  const validRows = [];
  for (const record of knownLayoutRecords) {
    const fields = record.fields;
    const valid = (
      Number.isFinite(fields.clientWorldX)
      && Number.isFinite(fields.clientWorldY)
      && Math.abs(fields.clientWorldX) < 2_000_000
      && Math.abs(fields.clientWorldY) < 2_000_000
    );
    if (!valid) {
      invalidTobRecords.push({
        zoneId,
        recordIndex: record.index,
        type: record.type,
        id: record.id,
        flags: record.flags,
        fields: {
          clientWorldX: fields.clientWorldX,
          clientWorldY: fields.clientWorldY,
          elevation: fields.elevation,
          transformA: fields.transformA,
          transformB: fields.transformB,
          boundExtent: fields.boundExtent,
        },
      });
      continue;
    }
    const renderedX = fields.clientWorldX * 0.05
      + presentation.translation.x;
    const renderedZ = fields.clientWorldY * 0.05
      + presentation.translation.z;
    validRows.push({
      zoneId,
      recordIndex: record.index,
      type: record.type,
      id: record.id,
      flags: record.flags,
      fields: {
        clientWorldX: fields.clientWorldX,
        clientWorldY: fields.clientWorldY,
        elevation: fields.elevation,
        transformA: fields.transformA,
        transformB: fields.transformB,
        boundExtent: fields.boundExtent,
      },
      renderedX,
      renderedZ,
      radius: Math.abs(fields.boundExtent) * 0.05,
    });
  }
  validTobRecordsByZone[zoneId] = validRows;
  tobAuditByZone[zoneId] = {
    zoneId,
    source: {
      path: frozenInputs[`tobZ${zoneId}`].logicalPath,
      bytes: frozenInputs[`tobZ${zoneId}`].bytes,
      sha256: frozenInputs[`tobZ${zoneId}`].sha256,
    },
    allRecordCount: parsedTob.records.length,
    knownLayoutRecordCount: knownLayoutRecords.length,
    validInBoundsRecordCount: validRows.length,
    invalidCoordinateRecordCount: knownLayoutRecords.length - validRows.length,
    unknownTypeRecordCount: unknownTypeRecords.length,
    typeCounts,
    knownLayoutTypeCounts: layoutTypeCounts,
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
  };
  totalTobRecordCount += parsedTob.records.length;
  totalKnownLayoutRecordCount += knownLayoutRecords.length;
  totalValidTobRecordCount += validRows.length;
  totalUnknownTobRecordCount += unknownTypeRecords.length;
  void mappedBounds;
}

assertEqual('tob.totalAllRecords', totalTobRecordCount, 1_183);
assertEqual('tob.totalKnownLayoutRecords', totalKnownLayoutRecordCount, 904);
assertEqual('tob.totalValidRecords', totalValidTobRecordCount, 899);
assertEqual('tob.totalUnknownTypeRecords', totalUnknownTobRecordCount, 279);
assertEqual('tob.invalidCoordinateRecords', invalidTobRecords.length, 5);
assertJsonEqual(
  'tob.invalidKeys',
  invalidTobRecords.map((row) => (
    `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
  )),
  [...EXPECTED_INVALID_TOB_KEYS],
);
assertJsonEqual(
  'tob.aggregateTypeCounts',
  sortedObject(Object.entries(allTypeCounts)),
  { 2: 29, 3: 811, 4: 64, 10: 270, 100: 9 },
);
assertJsonEqual(
  'tob.aggregateKnownLayoutTypeCounts',
  sortedObject(Object.entries(allKnownLayoutTypeCounts)),
  { 2: 29, 3: 811, 4: 64 },
);

const footprintOverflowRows = [];
const footprintOverlapRows = [];
for (const zoneId of identityConstants.canonicalSceneIds) {
  const mappedBounds = sceneFactByZone[zoneId].presentation.mappedBounds;
  const records = validTobRecordsByZone[zoneId];
  for (const record of records) {
    const minX = record.renderedX - record.radius;
    const maxX = record.renderedX + record.radius;
    const minZ = record.renderedZ - record.radius;
    const maxZ = record.renderedZ + record.radius;
    const outside = (
      minX < mappedBounds.min[0]
      || maxX > mappedBounds.max[0]
      || minZ < mappedBounds.min[2]
      || maxZ > mappedBounds.max[2]
    );
    if (!outside) continue;
    footprintOverflowRows.push({
      zoneId,
      recordIndex: record.recordIndex,
      type: record.type,
      id: record.id,
      radius: round(record.radius, 6),
      center: {
        x: round(record.renderedX, 6),
        z: round(record.renderedZ, 6),
      },
      footprint: {
        minX: round(minX, 6),
        maxX: round(maxX, 6),
        minZ: round(minZ, 6),
        maxZ: round(maxZ, 6),
      },
      outOfBoundsDistance: {
        minX: round(Math.max(0, mappedBounds.min[0] - minX), 6),
        minZ: round(Math.max(0, mappedBounds.min[2] - minZ), 6),
        maxX: round(Math.max(0, maxX - mappedBounds.max[0]), 6),
        maxZ: round(Math.max(0, maxZ - mappedBounds.max[2]), 6),
      },
      classification: 'footprint-outside-presentation-mapped-bounds',
    });
  }
  let pairIndex = 0;
  for (let leftIndex = 0; leftIndex < records.length; leftIndex += 1) {
    const left = records[leftIndex];
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < records.length;
      rightIndex += 1
    ) {
      const right = records[rightIndex];
      const deltaX = Math.abs(left.renderedX - right.renderedX);
      const deltaZ = Math.abs(left.renderedZ - right.renderedZ);
      const threshold = left.radius + right.radius - 0.5;
      if (deltaX > threshold || deltaZ > threshold) continue;
      const typePair = [left.type, right.type]
        .sort((first, second) => first - second)
        .join('|');
      footprintOverlapRows.push({
        zoneId,
        pairIndex,
        first: {
          recordIndex: left.recordIndex,
          type: left.type,
          id: left.id,
        },
        second: {
          recordIndex: right.recordIndex,
          type: right.type,
          id: right.id,
        },
        typePair,
        deltaX: round(deltaX, 6),
        deltaZ: round(deltaZ, 6),
        threshold: round(threshold, 6),
        centerDistance: round(Math.hypot(deltaX, deltaZ), 6),
        classification: 'rendered-footprint-aabb-overlap-candidate',
        evidenceGrade: 'C',
      });
      pairIndex += 1;
    }
  }
}

const e144Footprint = e144Evidence.groundingEvidence.footprint;
const overlapRowsCanonical = canonicalJson(footprintOverlapRows);
const overflowRowsCanonical = canonicalJson(footprintOverflowRows);
const e144OverlapRowsCanonical = canonicalJson(e144Footprint.overlapRows);
const e144OverflowRowsCanonical = canonicalJson(e144Footprint.overflowRows);
assertEqual(
  'footprint.overlapRowsE144CanonicalMatch',
  overlapRowsCanonical,
  e144OverlapRowsCanonical,
);
assertEqual(
  'footprint.overflowRowsE144CanonicalMatch',
  overflowRowsCanonical,
  e144OverflowRowsCanonical,
);
const overlapRowsSha256 = sha256(overlapRowsCanonical);
const overflowRowsSha256 = sha256(overflowRowsCanonical);
const e144OverlapRowsSha256 = sha256(e144OverlapRowsCanonical);
const e144OverflowRowsSha256 = sha256(e144OverflowRowsCanonical);
assertEqual(
  'footprint.overlapRowsE144ShaMatch',
  overlapRowsSha256,
  e144OverlapRowsSha256,
);
assertEqual(
  'footprint.overflowRowsE144ShaMatch',
  overflowRowsSha256,
  e144OverflowRowsSha256,
);
assertEqual('footprint.overlapCount', footprintOverlapRows.length, 2_760);
assertEqual('footprint.overflowCount', footprintOverflowRows.length, 10);
const footprintOverlapByZone = countBy(
  footprintOverlapRows,
  (row) => row.zoneId,
);
const footprintOverlapByPairClass = countBy(
  footprintOverlapRows,
  (row) => row.typePair,
);
const footprintOverflowByZone = countBy(
  footprintOverflowRows,
  (row) => row.zoneId,
);
assertJsonEqual('footprint.overlapByZone', footprintOverlapByZone, {
  120: 2_153,
  121: 121,
  220: 228,
  221: 58,
  320: 29,
  321: 160,
  520: 11,
});
assertJsonEqual('footprint.overflowByZone', footprintOverflowByZone, {
  120: 3,
  121: 4,
  321: 3,
});
assertJsonEqual('footprint.overlapByPairClass', footprintOverlapByPairClass, {
  '2|2': 56,
  '2|3': 677,
  '2|4': 33,
  '3|3': 1_811,
  '3|4': 172,
  '4|4': 11,
});
assertJsonEqual(
  'footprint.overflowKeys',
  footprintOverflowRows.map((row) => (
    `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
  )),
  [
    '120:8:3:111',
    '120:11:2:31',
    '120:278:3:83',
    '121:112:4:17',
    '121:113:3:171',
    '121:114:4:17',
    '121:115:3:171',
    '321:21:3:206',
    '321:89:3:206',
    '321:90:3:206',
  ],
);

const noToleranceMargins = [];
const toleranceOverlapMargins = [];
const noToleranceByZone = {};
const noTolerancePairClasses = {};
let counterfactualToleranceOverlapCount = 0;
let counterfactualNoToleranceOverlapCount = 0;
const counterfactualToleranceByZone = {};
const counterfactualNoToleranceByZone = {};
const counterfactualOverflowByZone = {};
for (const zoneId of identityConstants.canonicalSceneIds) {
  const mappedBounds = sceneFactByZone[zoneId].presentation.mappedBounds;
  const records = validTobRecordsByZone[zoneId].map((record) => ({
    ...record,
    counterfactualRadius:
      Math.abs(record.fields.boundExtent)
      * 0.05
      * Math.abs(record.fields.transformB),
  }));
  let toleranceCount = 0;
  let noToleranceCount = 0;
  let counterfactualToleranceCount = 0;
  let counterfactualNoToleranceCount = 0;
  let counterfactualOverflowCount = 0;
  for (const record of records) {
    const counterfactualOutside = (
      record.renderedX - record.counterfactualRadius < mappedBounds.min[0]
      || record.renderedX + record.counterfactualRadius > mappedBounds.max[0]
      || record.renderedZ - record.counterfactualRadius < mappedBounds.min[2]
      || record.renderedZ + record.counterfactualRadius > mappedBounds.max[2]
    );
    if (counterfactualOutside) counterfactualOverflowCount += 1;
  }
  for (let leftIndex = 0; leftIndex < records.length; leftIndex += 1) {
    const left = records[leftIndex];
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < records.length;
      rightIndex += 1
    ) {
      const right = records[rightIndex];
      const deltaX = Math.abs(left.renderedX - right.renderedX);
      const deltaZ = Math.abs(left.renderedZ - right.renderedZ);
      const baselineRadiusSum = left.radius + right.radius;
      const margin = baselineRadiusSum - Math.max(deltaX, deltaZ);
      if (margin >= 0) {
        noToleranceCount += 1;
        noToleranceMargins.push(margin);
        const typePair = [left.type, right.type]
          .sort((first, second) => first - second)
          .join('|');
        noTolerancePairClasses[typePair] =
          (noTolerancePairClasses[typePair] ?? 0) + 1;
      }
      if (margin >= 0.5) {
        toleranceCount += 1;
        toleranceOverlapMargins.push(margin - 0.5);
      }
      const cfRadiusSum = (
        left.counterfactualRadius + right.counterfactualRadius
      );
      const cfMargin = cfRadiusSum - Math.max(deltaX, deltaZ);
      if (cfMargin >= 0) counterfactualNoToleranceCount += 1;
      if (cfMargin >= 0.5) counterfactualToleranceCount += 1;
    }
  }
  noToleranceByZone[zoneId] = noToleranceCount;
  counterfactualToleranceByZone[zoneId] = counterfactualToleranceCount;
  counterfactualNoToleranceByZone[zoneId] = counterfactualNoToleranceCount;
  if (counterfactualOverflowCount > 0) {
    counterfactualOverflowByZone[zoneId] = counterfactualOverflowCount;
  }
  counterfactualToleranceOverlapCount += counterfactualToleranceCount;
  counterfactualNoToleranceOverlapCount += counterfactualNoToleranceCount;
}
const marginsBelow5 = toleranceOverlapMargins.filter((margin) => margin < 5);
const baselineSensitivity = {
  noToleranceOverlapCount: noToleranceMargins.length,
  toleranceOverlapCount: toleranceOverlapMargins.length,
  noToleranceOverlapByZone: noToleranceByZone,
  noToleranceOverlapByPairClass: sortedObject(
    Object.entries(noTolerancePairClasses),
  ),
  toleranceMarginDefinition:
    '(radiusA + radiusB) - max(deltaX, deltaZ) - 0.5',
  fullMargin: {
    min: round(Math.min(...toleranceOverlapMargins), 6),
    max: round(Math.max(...toleranceOverlapMargins), 6),
  },
  marginsBelow5: {
    count: marginsBelow5.length,
    max: round(Math.max(...marginsBelow5), 6),
    below1: toleranceOverlapMargins.filter((margin) => margin < 1).length,
    below0Point25: toleranceOverlapMargins.filter(
      (margin) => margin < 0.25,
    ).length,
  },
};
const counterfactualSensitivity = {
  radiusFormula: 'abs(boundExtent) * 0.05 * abs(transformB)',
  toleranceOverlapCount: counterfactualToleranceOverlapCount,
  toleranceOverlapByZone: counterfactualToleranceByZone,
  noToleranceOverlapCount: counterfactualNoToleranceOverlapCount,
  noToleranceOverlapByZone: counterfactualNoToleranceByZone,
  overflowCount: Object.values(counterfactualOverflowByZone).reduce(
    (sum, count) => sum + count,
    0,
  ),
  overflowByZone: counterfactualOverflowByZone,
};
assertEqual(
  'footprint.sensitivity.noToleranceOverlapCount',
  baselineSensitivity.noToleranceOverlapCount,
  2_810,
);
assertEqual(
  'footprint.sensitivity.toleranceOverlapCount',
  baselineSensitivity.toleranceOverlapCount,
  2_760,
);
assertEqual(
  'footprint.sensitivity.marginsBelow5',
  baselineSensitivity.marginsBelow5.count,
  460,
);
assertEqual(
  'footprint.sensitivity.marginsBelow1',
  baselineSensitivity.marginsBelow5.below1,
  102,
);
assertEqual(
  'footprint.sensitivity.marginsBelow0Point25',
  baselineSensitivity.marginsBelow5.below0Point25,
  19,
);
assertApprox(
  'footprint.sensitivity.maxBelow5',
  baselineSensitivity.marginsBelow5.max,
  4.990357,
  1e-6,
);
assertApprox(
  'footprint.sensitivity.fullMarginMin',
  baselineSensitivity.fullMargin.min,
  0.008943,
  1e-6,
);
assertApprox(
  'footprint.sensitivity.fullMarginMax',
  baselineSensitivity.fullMargin.max,
  374.708374,
  1e-6,
);
assertEqual(
  'footprint.counterfactual.toleranceOverlapCount',
  counterfactualSensitivity.toleranceOverlapCount,
  4_912,
);
assertEqual(
  'footprint.counterfactual.noToleranceOverlapCount',
  counterfactualSensitivity.noToleranceOverlapCount,
  4_966,
);
assertEqual(
  'footprint.counterfactual.overflowCount',
  counterfactualSensitivity.overflowCount,
  21,
);
assertJsonEqual(
  'footprint.counterfactual.overflowByZone',
  counterfactualSensitivity.overflowByZone,
  { 120: 14, 121: 2, 321: 4, 520: 1 },
);

function distancePointToAabb2d(pointX, pointZ, min, max) {
  const closestX = Math.max(min[0], Math.min(max[0], pointX));
  const closestZ = Math.max(min[1], Math.min(max[1], pointZ));
  return Math.hypot(pointX - closestX, pointZ - closestZ);
}

function distanceAabb2d(firstMin, firstMax, secondMin, secondMax) {
  const deltaX = Math.max(
    0,
    firstMin[0] - secondMax[0],
    secondMin[0] - firstMax[0],
  );
  const deltaZ = Math.max(
    0,
    firstMin[1] - secondMax[1],
    secondMin[1] - firstMax[1],
  );
  return Math.hypot(deltaX, deltaZ);
}

const zone220Records = validTobRecordsByZone['220'];
let nearestZone220TobRecord = null;
for (const record of zone220Records) {
  const aabbDistance = distancePointToAabb2d(
    record.renderedX,
    record.renderedZ,
    [bridgeUniformBoundsRaw.min[0], bridgeUniformBoundsRaw.min[2]],
    [bridgeUniformBoundsRaw.max[0], bridgeUniformBoundsRaw.max[2]],
  );
  const centerDistance = Math.hypot(
    record.renderedX
      - (bridgeUniformBoundsRaw.min[0] + bridgeUniformBoundsRaw.max[0]) / 2,
    record.renderedZ
      - (bridgeUniformBoundsRaw.min[2] + bridgeUniformBoundsRaw.max[2]) / 2,
  );
  if (
    !nearestZone220TobRecord
    || aabbDistance < nearestZone220TobRecord.aabbDistance
  ) {
    nearestZone220TobRecord = {
      recordIndex: record.recordIndex,
      type: record.type,
      id: record.id,
      center: {
        x: record.renderedX,
        z: record.renderedZ,
      },
      radius: record.radius,
      aabbDistance,
      centerDistance,
    };
  }
}
assertEqual(
  'bridge.nearestZone220Tob.recordIndex',
  nearestZone220TobRecord.recordIndex,
  9,
);
assertEqual('bridge.nearestZone220Tob.type', nearestZone220TobRecord.type, 3);
assertEqual('bridge.nearestZone220Tob.id', nearestZone220TobRecord.id, 28);
assertApprox(
  'bridge.nearestZone220Tob.centerX',
  nearestZone220TobRecord.center.x,
  1033.930078125,
  1e-9,
);
assertApprox(
  'bridge.nearestZone220Tob.centerZ',
  nearestZone220TobRecord.center.z,
  3438.050000000001,
  1e-9,
);
assertApprox(
  'bridge.nearestZone220Tob.aabbDistance',
  nearestZone220TobRecord.aabbDistance,
  17992.565640369405,
  1e-9,
);
assertApprox(
  'bridge.nearestZone220Tob.centerDistance',
  nearestZone220TobRecord.centerDistance,
  18157.98719759758,
  1e-9,
);
const zone220MappedBounds =
  sceneFactByZone['220'].presentation.mappedBounds;
const uniformBridgeToMappedBoundsDistance = distanceAabb2d(
  [bridgeUniformBoundsRaw.min[0], bridgeUniformBoundsRaw.min[2]],
  [bridgeUniformBoundsRaw.max[0], bridgeUniformBoundsRaw.max[2]],
  [zone220MappedBounds.min[0], zone220MappedBounds.min[2]],
  [zone220MappedBounds.max[0], zone220MappedBounds.max[2]],
);
assertApprox(
  'bridge.uniformProjectionToZone220MappedBoundsDistance',
  uniformBridgeToMappedBoundsDistance,
  16554.173703124732,
  1e-5,
);

const semanticBridgeProjection = {
  value: null,
  confirmedInstanceCount: null,
  status: 'blocked',
  blocker:
    'no-confirmed-bridge-semantic-token-or-authoritative-runtime-source',
  semanticTokenPattern: BRIDGE_TOKEN_PATTERN.source,
  semanticTokenMatchCount: semanticBridgeMatches.length,
  shortTokenPattern: BRIDGE_SHORT_TOKEN_PATTERN.source,
  shortTokenMatchCount: shortBridgeTokenMatches.length,
  shortTokenZoneIds: sortedObject(
    Object.entries(countBy(shortBridgeTokenMatches, (match) => match.zoneId)),
  ),
  candidateCount: bridgeCandidateGroup ? 1 : 0,
  classification: bridgeCandidateGroup
    ? bridgeCandidateGroup.classification
    : null,
};

const vmdkServerDirectory = DEFAULT_VMDK_DIR;
const vmdkRepoRelativeDirectory =
  'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux';
const vmdkDescriptorName = 'Red Hat Linux.vmdk';
const rawTerrainVmdkRoot = '/game/newworld/zoned';
const clientZoneResourceDirectory = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Zone',
);

function numericSort(left, right) {
  return Number(left) - Number(right);
}

function parseExt3DirectoryEntries(buffer) {
  const entries = [];
  let position = 0;
  while (position + 8 <= buffer.length) {
    const inode = buffer.readUInt32LE(position);
    const recordLength = buffer.readUInt16LE(position + 4);
    const nameLength = buffer[position + 6];
    const fileType = buffer[position + 7];
    if (
      recordLength < 8
      || position + recordLength > buffer.length
      || nameLength > recordLength - 8
    ) {
      throw new Error(`invalid ext3 directory record at offset ${position}`);
    }
    if (inode !== 0) {
      const name = buffer.toString(
        'utf8',
        position + 8,
        position + 8 + nameLength,
      );
      if (name !== '.' && name !== '..') {
        entries.push({ name, inode, fileType });
      }
    }
    position += recordLength;
  }
  if (position !== buffer.length) {
    throw new Error(
      `ext3 directory length mismatch: parsed ${position}/${buffer.length}`,
    );
  }
  entries.sort((left, right) => (
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  ));
  return entries;
}

function summarizeDecodedHeights(heights) {
  let minRaw = Number.POSITIVE_INFINITY;
  let maxRaw = Number.NEGATIVE_INFINITY;
  let zeroCells = 0;
  let sum = 0;
  const distinct = new Set();
  for (const value of heights) {
    minRaw = Math.min(minRaw, value);
    maxRaw = Math.max(maxRaw, value);
    zeroCells += value === 0 ? 1 : 0;
    sum += value;
    distinct.add(value);
  }
  return {
    cells: heights.length,
    minRaw,
    maxRaw,
    minZ: normalizeNumber(
      (minRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
    ),
    maxZ: normalizeNumber(
      (maxRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
    ),
    zeroCells,
    sum,
    distinctValues: distinct.size,
  };
}

function countForbiddenCells(tinfoBuffer) {
  let forbidden = 0;
  for (const value of tinfoBuffer) {
    if ((value & TERRAIN_FORBIDDEN_MASK) !== 0) forbidden += 1;
  }
  return forbidden;
}

function predictTinfoFromHeight(heightBuffer) {
  if (heightBuffer.length !== 641 * 641 * 2) {
    throw new Error(`unexpected height buffer size: ${heightBuffer.length}`);
  }
  const output = Buffer.alloc(640 * 640);
  const histogram = new Map();
  for (let row = 0; row < 640; row += 1) {
    for (let column = 0; column < 640; column += 1) {
      const topLeft = heightBuffer.readUInt16LE((row * 641 + column) * 2);
      const topRight = heightBuffer.readUInt16LE(
        (row * 641 + column + 1) * 2,
      );
      const bottomLeft = heightBuffer.readUInt16LE(
        ((row + 1) * 641 + column) * 2,
      );
      const bottomRight = heightBuffer.readUInt16LE(
        ((row + 1) * 641 + column + 1) * 2,
      );
      const nonzeroCount = [topLeft, topRight, bottomLeft, bottomRight]
        .filter((value) => value !== 0)
        .length;
      let value;
      if (nonzeroCount < 4) {
        value = 0x80;
      } else {
        const mean = (topLeft + topRight + bottomLeft + bottomRight) >> 2;
        const deviation =
          Math.abs(topLeft - mean)
          + Math.abs(topRight - mean)
          + Math.abs(bottomLeft - mean)
          + Math.abs(bottomRight - mean);
        value = deviation < 800 ? 0 : 0x80;
      }
      output[row * 640 + column] = value;
      histogram.set(value, (histogram.get(value) ?? 0) + 1);
    }
  }
  return {
    output,
    histogram: sortedObject(
      [...histogram.entries()].map(([key, count]) => [key, count]),
    ),
  };
}

const terrainMetadataDocument = frozenJson('terrainMetadata');
const clientTerrainDocument = frozenJson('clientTerrainMetadata');
const terrainMetadataByZone = new Map(
  terrainMetadataDocument.zones.map((row) => [String(row.id), row]),
);
const frozenDecodedTerrain = new Map();
for (const zoneId of EXPECTED_FROZEN_TERRAIN_IDS) {
  const terrain = terrainMetadataByZone.get(zoneId);
  check(
    `terrain.frozen.${zoneId}.metadata`,
    Boolean(terrain),
    `metadata for ${zoneId}`,
  );
  assertEqual(
    `terrain.frozen.${zoneId}.tileWorldSize`,
    terrain.tileWorldSize,
    TERRAIN_TILE_WORLD_SIZE,
  );
  const heightBuffer = frozenBuffer(`terrainHeight${zoneId}`);
  const tinfoBuffer = frozenBuffer(`terrainTinfo${zoneId}`);
  const heights = decodeTerrainHeights(heightBuffer, terrain);
  const rawStats = summarizeDecodedHeights(heights);
  const forbidden = countForbiddenCells(tinfoBuffer);
  const expected = EXPECTED_TERRAIN_RAW_STATS[zoneId];
  assertEqual(`terrain.frozen.${zoneId}.heightCells`, rawStats.cells, 410_881);
  assertEqual(
    `terrain.frozen.${zoneId}.tinfoCells`,
    tinfoBuffer.length,
    409_600,
  );
  assertEqual(`terrain.frozen.${zoneId}.minRaw`, rawStats.minRaw, expected.minRaw);
  assertEqual(`terrain.frozen.${zoneId}.maxRaw`, rawStats.maxRaw, expected.maxRaw);
  assertApprox(
    `terrain.frozen.${zoneId}.minZ`,
    rawStats.minZ,
    expected.minZ,
    1e-9,
  );
  assertApprox(
    `terrain.frozen.${zoneId}.maxZ`,
    rawStats.maxZ,
    expected.maxZ,
    1e-9,
  );
  assertEqual(
    `terrain.frozen.${zoneId}.forbidden`,
    forbidden,
    expected.forbidden,
  );
  const aliasTo = identityConstants.aliases[zoneId] ?? zoneId;
  const mappedBounds = sceneFactByZone[aliasTo].presentation.mappedBounds;
  const xSamples = [
    mappedBounds.min[0],
    (mappedBounds.min[0] + mappedBounds.max[0]) / 2,
    mappedBounds.max[0],
  ];
  const zSamples = [
    mappedBounds.min[2],
    (mappedBounds.min[2] + mappedBounds.max[2]) / 2,
    mappedBounds.max[2],
  ];
  const mappedSamples = [];
  for (const z of zSamples) {
    for (const x of xSamples) {
      mappedSamples.push({
        x: round(x, 6),
        z: round(z, 6),
        sampledZ: round(sampleTerrainHeight(terrain, heights, x, z), 6),
      });
    }
  }
  const sampledValues = mappedSamples.map((entry) => entry.sampledZ);
  const mappedSampleMin = Math.min(...sampledValues);
  const mappedSampleMax = Math.max(...sampledValues);
  const distinctSampleValues = [...new Set(sampledValues)].length;
  const expectedSampleMax = {
    121: -500,
    122: -422.15,
    131: -482.76032,
    221: -500,
    222: -422.15,
    321: -482.22339,
    322: -422.15,
  }[zoneId];
  assertApprox(
    `terrain.frozen.${zoneId}.mappedSampleMin`,
    mappedSampleMin,
    -500,
    1e-6,
  );
  assertApprox(
    `terrain.frozen.${zoneId}.mappedSampleMax`,
    mappedSampleMax,
    expectedSampleMax,
    1e-6,
  );
  assertEqual(
    `terrain.frozen.${zoneId}.mappedSampleDistinctValues`,
    distinctSampleValues,
    expectedSampleMax === -500 ? 1 : 2,
  );
  frozenDecodedTerrain.set(zoneId, {
    terrain,
    heightBuffer,
    tinfoBuffer,
    heights,
    rawStats,
    forbidden,
    mappedSamples,
    mappedSampleMin,
    mappedSampleMax,
    distinctSampleValues,
  });
}
for (const [leftId, rightId] of [
  ['122', '222'],
  ['122', '322'],
  ['222', '322'],
]) {
  assertEqual(
    `terrain.frozen.alias.${leftId}.eq.${rightId}.height`,
    frozenInputs[`terrainHeight${leftId}`].sha256,
    frozenInputs[`terrainHeight${rightId}`].sha256,
  );
  assertEqual(
    `terrain.frozen.alias.${leftId}.eq.${rightId}.tinfo`,
    frozenInputs[`terrainTinfo${leftId}`].sha256,
    frozenInputs[`terrainTinfo${rightId}`].sha256,
  );
}

const rawTerrainDirectoryExtraction = extractVmdkFiles(
  vmdkServerDirectory,
  [{ key: 'zonedDirectory', path: rawTerrainVmdkRoot }],
);
const rawTerrainDirectoryFile =
  rawTerrainDirectoryExtraction.files.zonedDirectory;
const rawTerrainDirectoryEntries = parseExt3DirectoryEntries(
  rawTerrainDirectoryFile.buffer,
);
const rawTerrainFileSpecs = rawTerrainDirectoryEntries
  .filter((entry) => (
    entry.fileType === 1
    && /^(?:height|tinfo)\d{3}\.raw$/u.test(entry.name)
  ))
  .map((entry) => {
    const match = /^(height|tinfo)(\d{3})\.raw$/u.exec(entry.name);
    return {
      key: `${match[1]}${match[2]}`,
      kind: match[1],
      zoneId: Number(match[2]),
      fileName: entry.name,
      path: `${rawTerrainVmdkRoot}/${entry.name}`,
    };
  });
const rawTerrainExtraction = extractVmdkFiles(
  vmdkServerDirectory,
  rawTerrainFileSpecs,
);
assertJsonEqual(
  'terrain.vmdk.sourceConsistency',
  rawTerrainDirectoryExtraction.source,
  rawTerrainExtraction.source,
);
assertEqual(
  'terrain.vmdk.directory.inode',
  rawTerrainDirectoryFile.inode,
  196_609,
);
assertEqual(
  'terrain.vmdk.directory.bytes',
  rawTerrainDirectoryFile.buffer.length,
  106_496,
);
assertEqual(
  'terrain.vmdk.directory.entries',
  rawTerrainDirectoryEntries.length,
  547,
);
assertEqual(
  'terrain.vmdk.directory.terrainEntries',
  rawTerrainFileSpecs.length,
  104,
);
assertEqual(
  'terrain.vmdk.directory.nonTerrainEntries',
  rawTerrainDirectoryEntries.length - rawTerrainFileSpecs.length,
  443,
);
assertEqual(
  'terrain.vmdk.directory.allTerrainRegular',
  rawTerrainDirectoryEntries
    .filter((entry) => /^(?:height|tinfo)\d{3}\.raw$/u.test(entry.name))
    .every((entry) => entry.fileType === 1),
  true,
);

const rawTerrainSource = rawTerrainExtraction.source;
const rawExtents = rawTerrainSource.extents;
const extentGrainSectors = [
  ...new Set(rawExtents.map((extent) => extent.grainSectors)),
].sort(numericSort);
const extentGtesPerGrainTable = [
  ...new Set(rawExtents.map((extent) => extent.gtesPerGrainTable)),
].sort(numericSort);
const extentDescriptorSectors = [
  ...new Set(rawExtents.map((extent) => extent.descriptorSectors)),
].sort(numericSort);
const extentCapacitySectors = [
  ...new Set(rawExtents.map((extent) => extent.capacitySectors)),
].sort(numericSort);
const extentHeaderHashes = [
  ...new Set(rawExtents.map((extent) => extent.headerSha256)),
].sort();
const extentPhysicalBytes = rawExtents.reduce(
  (sum, extent) => sum + extent.physicalBytes,
  0,
);
const extentLogicalBytes = rawExtents.reduce(
  (sum, extent) => sum + extent.logicalBytes,
  0,
);
assertEqual('terrain.vmdk.extents', rawExtents.length, 32);
assertJsonEqual(
  'terrain.vmdk.extentGrainSectors',
  extentGrainSectors,
  [128],
);
assertJsonEqual(
  'terrain.vmdk.extentGtesPerGrainTable',
  extentGtesPerGrainTable,
  [512],
);
assertJsonEqual(
  'terrain.vmdk.extentDescriptorSectors',
  extentDescriptorSectors,
  [26_214_400],
);
assertJsonEqual(
  'terrain.vmdk.extentCapacitySectors',
  extentCapacitySectors,
  [26_214_400],
);
assertJsonEqual(
  'terrain.vmdk.extentHeaderHashes',
  extentHeaderHashes,
  ['34a0526b0dda81139f4a67342b7a1dde6f619cdab5319247b06936bec129efb4'],
);
assertEqual(
  'terrain.vmdk.extentPhysicalBytes',
  extentPhysicalBytes,
  10_733_617_152,
);
assertEqual(
  'terrain.vmdk.extentLogicalBytes',
  extentLogicalBytes,
  429_496_729_600,
);
assertEqual('terrain.vmdk.partition.index', rawTerrainSource.partition.index, 2);
assertEqual(
  'terrain.vmdk.partition.startLba',
  rawTerrainSource.partition.startLba,
  96_390,
);
assertEqual(
  'terrain.vmdk.partition.sectors',
  rawTerrainSource.partition.sectors,
  163_846_935,
);
assertJsonEqual('terrain.vmdk.filesystem', rawTerrainSource.filesystem, {
  type: 'ext2/ext3',
  blockSize: 4_096,
  inodeSize: 128,
  inodesCount: 10_256_384,
  blocksCount: 20_480_866,
});

const rawTerrainFiles = {
  height: new Map(),
  tinfo: new Map(),
};
const rawTerrainBuffers = {
  height: new Map(),
  tinfo: new Map(),
};
const rawTerrainInventoryKinds = {};
for (const kind of ['height', 'tinfo']) {
  const specs = rawTerrainFileSpecs.filter((spec) => spec.kind === kind);
  const aggregateHash = createHash('sha256');
  let totalBytes = 0;
  const files = [];
  for (const spec of specs) {
    const extracted = rawTerrainExtraction.files[spec.key];
    const buffer = extracted.buffer;
    const identity = {
      fileName: spec.fileName,
      zoneId: spec.zoneId,
      vmdkPath: spec.path,
      inode: extracted.inode,
      inodeSize: extracted.inodeSize,
      bytes: buffer.length,
      blockPointerCount: extracted.blockPointers.length,
      sha256: sha256(buffer),
    };
    assertEqual(
      `terrain.vmdk.file.${spec.fileName}.inodeSize`,
      extracted.inodeSize,
      buffer.length,
    );
    assertEqual(
      `terrain.vmdk.file.${spec.fileName}.pointerCount`,
      extracted.blockPointers.length,
      15,
    );
    totalBytes += buffer.length;
    aggregateHash.update(spec.fileName);
    aggregateHash.update(Buffer.from([0]));
    aggregateHash.update(buffer);
    files.push(identity);
    rawTerrainFiles[kind].set(spec.zoneId, identity);
    rawTerrainBuffers[kind].set(spec.zoneId, buffer);
  }
  rawTerrainInventoryKinds[kind] = {
    count: files.length,
    totalBytes,
    aggregateSha256: aggregateHash.digest('hex'),
    aggregateRule: 'sorted fileName + NUL byte + file bytes, SHA-256',
    ids: files.map((entry) => entry.zoneId),
    files,
  };
}
assertEqual('terrain.vmdk.height.count', rawTerrainInventoryKinds.height.count, 53);
assertEqual(
  'terrain.vmdk.height.totalBytes',
  rawTerrainInventoryKinds.height.totalBytes,
  91_922_794,
);
assertEqual(
  'terrain.vmdk.height.aggregateSha',
  rawTerrainInventoryKinds.height.aggregateSha256,
  'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
);
assertEqual('terrain.vmdk.tinfo.count', rawTerrainInventoryKinds.tinfo.count, 51);
assertEqual(
  'terrain.vmdk.tinfo.totalBytes',
  rawTerrainInventoryKinds.tinfo.totalBytes,
  45_056_000,
);
assertEqual(
  'terrain.vmdk.tinfo.aggregateSha',
  rawTerrainInventoryKinds.tinfo.aggregateSha256,
  '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
);
assertEqual(
  'terrain.vmdk.uniqueInodes',
  new Set(
    ['height', 'tinfo'].flatMap((kind) => (
      rawTerrainInventoryKinds[kind].files.map((entry) => entry.inode)
    )),
  ).size,
  104,
);
assertJsonEqual(
  'terrain.vmdk.activeHeightPresentIds',
  identityConstants.activeInteriorIds.filter((zoneId) => (
    rawTerrainFiles.height.has(Number(zoneId))
  )),
  ['121', '122', '131', '220', '221', '222', '320', '321', '322'],
);
assertJsonEqual(
  'terrain.vmdk.activeHeightMissingIds',
  identityConstants.activeInteriorIds.filter((zoneId) => (
    !rawTerrainFiles.height.has(Number(zoneId))
  )),
  ['120', '520'],
);
assertJsonEqual(
  'terrain.vmdk.activeTinfoPresentIds',
  identityConstants.activeInteriorIds.filter((zoneId) => (
    rawTerrainFiles.tinfo.has(Number(zoneId))
  )),
  ['121', '122', '131', '221', '222', '321', '322'],
);
assertJsonEqual(
  'terrain.vmdk.activeTinfoMissingIds',
  identityConstants.activeInteriorIds.filter((zoneId) => (
    !rawTerrainFiles.tinfo.has(Number(zoneId))
  )),
  ['120', '220', '320', '520'],
);

const vmdkFrozenComparisons = [];
for (const zoneId of EXPECTED_FROZEN_TERRAIN_IDS) {
  for (const kind of ['height', 'tinfo']) {
    const rawEntry = rawTerrainFiles[kind].get(Number(zoneId));
    const rawBuffer = rawTerrainBuffers[kind].get(Number(zoneId));
    const frozenBufferValue = frozenBuffer(
      `terrain${kind[0].toUpperCase()}${kind.slice(1)}${zoneId}`,
    );
    check(
      `terrain.vmdk.pinned.${kind}.${zoneId}.present`,
      Boolean(rawEntry) && Buffer.isBuffer(rawBuffer),
      `${kind}${zoneId}`,
    );
    const byteExact = rawBuffer.equals(frozenBufferValue);
    const shaMatch = rawEntry.sha256 === frozenInputs[
      `terrain${kind[0].toUpperCase()}${kind.slice(1)}${zoneId}`
    ].sha256;
    assertEqual(`terrain.vmdk.pinned.${kind}.${zoneId}.byteExact`, byteExact, true);
    assertEqual(`terrain.vmdk.pinned.${kind}.${zoneId}.shaMatch`, shaMatch, true);
    vmdkFrozenComparisons.push({
      zoneId,
      kind,
      inode: rawEntry.inode,
      bytes: rawEntry.bytes,
      sha256: rawEntry.sha256,
      byteExact,
    });
  }
}
assertEqual('terrain.vmdk.pinned.comparisons', vmdkFrozenComparisons.length, 14);

const rawHeight220 = rawTerrainFiles.height.get(220);
const rawHeight220Buffer = rawTerrainBuffers.height.get(220);
const rawHeight320 = rawTerrainFiles.height.get(320);
const rawHeight320Buffer = rawTerrainBuffers.height.get(320);
assertEqual('terrain.vmdk.height220.inode', rawHeight220.inode, 196_758);
assertEqual('terrain.vmdk.height220.bytes', rawHeight220.bytes, 821_762);
assertEqual(
  'terrain.vmdk.height220.sha',
  rawHeight220.sha256,
  '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
);
assertEqual('terrain.vmdk.height320.inode', rawHeight320.inode, 196_767);
assertEqual('terrain.vmdk.height320.bytes', rawHeight320.bytes, 821_762);
assertEqual(
  'terrain.vmdk.height320.sha',
  rawHeight320.sha256,
  '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
);
assertEqual('terrain.vmdk.tinfo220.absent', rawTerrainFiles.tinfo.get(220), undefined);
assertEqual('terrain.vmdk.tinfo320.absent', rawTerrainFiles.tinfo.get(320), undefined);

const terrainFromPrediction = {
  id: 'synthetic',
  width: 640,
  height: 640,
  mapWidth: 5000,
  mapHeight: 5000,
};
const height220Decoded = decodeTerrainHeights(
  rawHeight220Buffer,
  terrainFromPrediction,
);
const height320Decoded = decodeTerrainHeights(
  rawHeight320Buffer,
  terrainFromPrediction,
);
const height220Stats = summarizeDecodedHeights(height220Decoded);
const height320Stats = summarizeDecodedHeights(height320Decoded);
assertJsonEqual('terrain.vmdk.height220.stats', height220Stats, {
  cells: 410_881,
  minRaw: 0,
  maxRaw: 23_671,
  minZ: -500,
  maxZ: 683.55,
  zeroCells: 345_345,
  sum: 1_007_566_094,
  distinctValues: 11_181,
});
assertJsonEqual('terrain.vmdk.height320.stats', height320Stats, {
  cells: 410_881,
  minRaw: 14_906,
  maxRaw: 14_906,
  minZ: 245.3,
  maxZ: 245.3,
  zeroCells: 0,
  sum: 6_124_592_186,
  distinctValues: 1,
});
const tinfo220Prediction = predictTinfoFromHeight(rawHeight220Buffer);
const tinfo320Prediction = predictTinfoFromHeight(rawHeight320Buffer);
assertEqual(
  'terrain.synthetic.220.predictedSha',
  sha256(tinfo220Prediction.output),
  'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546',
);
assertJsonEqual(
  'terrain.synthetic.220.histogram',
  tinfo220Prediction.histogram,
  { 0: 59_623, 128: 349_977 },
);
assertEqual(
  'terrain.synthetic.320.predictedSha',
  sha256(tinfo320Prediction.output),
  'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19',
);
assertJsonEqual(
  'terrain.synthetic.320.histogram',
  tinfo320Prediction.histogram,
  { 0: 409_600 },
);

const syntheticTinfoPredictions = [
  {
    zoneId: '220',
    predictionType: 'algorithm-only-synthetic-not-existing-file',
    existingFile: false,
    mutationAllowed: false,
    inputHeight: rawHeight220,
    inputHeightStats: height220Stats,
    outputBytes: tinfo220Prediction.output.length,
    predictedTinfoSha256: sha256(tinfo220Prediction.output),
    predictedHistogram: tinfo220Prediction.histogram,
  },
  {
    zoneId: '320',
    predictionType: 'algorithm-only-synthetic-not-existing-file',
    existingFile: false,
    mutationAllowed: false,
    inputHeight: rawHeight320,
    inputHeightStats: height320Stats,
    outputBytes: tinfo320Prediction.output.length,
    predictedTinfoSha256: sha256(tinfo320Prediction.output),
    predictedHistogram: tinfo320Prediction.histogram,
  },
];

const terrainElevationComparisons = [];
for (const zoneId of EXPECTED_FROZEN_TERRAIN_IDS) {
  const decoded = frozenDecodedTerrain.get(zoneId);
  const records = validTobRecordsByZone[zoneId] ?? [];
  const deltas = [];
  for (const record of records) {
    const sample = sampleTerrainHeight(
      decoded.terrain,
      decoded.heights,
      record.renderedX,
      record.renderedZ,
    );
    deltas.push(
      Math.abs(record.fields.elevation * 0.05 - sample),
    );
  }
  const summary = numericSummary(deltas, 12);
  terrainElevationComparisons.push({
    zoneId,
    sourceAvailable: true,
    compared: deltas.length,
    formula:
      'abs(tob.elevation * 0.05 - sampleTerrainHeight(decodedHeight, renderedX, renderedZ))',
    statistics: deltas.length === 0 ? null : summary,
    status: deltas.length === 0 ? 'no-known-layout-samples' : 'compared',
  });
}
for (const zoneId of ['121', '131', '221', '321']) {
  const row = terrainElevationComparisons.find((entry) => entry.zoneId === zoneId);
  if (zoneId === '131') {
    assertEqual(`terrain.elevation.${zoneId}.compared`, row.compared, 0);
    continue;
  }
  const expected = {
    121: {
      compared: 136,
      max: 420.379998779,
      median: 48.5848073145,
      above3: 120,
      above10: 112,
    },
    221: {
      compared: 69,
      max: 201.041503906,
      median: 1.3667349628,
      above3: 27,
      above10: 24,
    },
    321: {
      compared: 151,
      max: 707.4,
      median: 43.9451507568,
      above3: 124,
      above10: 115,
    },
  }[zoneId];
  assertEqual(`terrain.elevation.${zoneId}.compared`, row.compared, expected.compared);
  assertApprox(`terrain.elevation.${zoneId}.max`, row.statistics.max, expected.max, 1e-9);
  assertApprox(
    `terrain.elevation.${zoneId}.median`,
    row.statistics.median,
    expected.median,
    1e-9,
  );
  assertEqual(`terrain.elevation.${zoneId}.above3`, row.statistics.above3, expected.above3);
  assertEqual(
    `terrain.elevation.${zoneId}.above10`,
    row.statistics.above10,
    expected.above10,
  );
}

const clientZoneEntries = fs.readdirSync(clientZoneResourceDirectory, {
  withFileTypes: true,
}).sort((left, right) => (
  left.name < right.name ? -1 : left.name > right.name ? 1 : 0
));
const clientZoneFiles = clientZoneEntries.map((entry) => {
  const absolutePath = path.join(clientZoneResourceDirectory, entry.name);
  const stat = fs.lstatSync(absolutePath);
  return {
    name: entry.name,
    bytes: stat.size,
    regularFile: entry.isFile(),
    symbolicLink: entry.isSymbolicLink(),
    directory: entry.isDirectory(),
  };
});
const clientRegionPackages = clientZoneFiles.filter((entry) => (
  /^\d{3}\.grs$/u.test(entry.name)
));
const clientSharedPackages = clientZoneFiles.filter((entry) => (
  !/^\d{3}\.grs$/u.test(entry.name)
));
const clientZoneTotalBytes = clientZoneFiles.reduce(
  (sum, entry) => sum + entry.bytes,
  0,
);
const clientZoneFingerprintText = clientZoneFiles.map((entry) => (
  `${entry.name}\0${entry.bytes}\n`
)).join('');
const clientZoneFingerprintSha256 = sha256(clientZoneFingerprintText);
const clientTerrainRegistryIds = clientTerrainDocument.zones
  .map((zone) => String(zone.id));
const clientTerrainRegistryActiveIds = identityConstants.activeInteriorIds
  .filter((zoneId) => clientTerrainRegistryIds.includes(zoneId));
assertEqual('clientTerrain.directory.totalFiles', clientZoneFiles.length, 42);
assertEqual(
  'clientTerrain.directory.allRegularFiles',
  clientZoneFiles.every((entry) => (
    entry.regularFile && !entry.symbolicLink && !entry.directory
  )),
  true,
);
assertEqual('clientTerrain.directory.regionPackages', clientRegionPackages.length, 30);
assertEqual('clientTerrain.directory.sharedPackages', clientSharedPackages.length, 12);
assertEqual('clientTerrain.directory.totalBytes', clientZoneTotalBytes, 563_443_084);
assertJsonEqual('clientTerrain.directory.regionIds', clientRegionPackages.map((entry) => (
  entry.name.slice(0, 3)
)), [
  '100', '101', '102', '103', '104',
  '200', '201', '202', '203', '204',
  '300', '301', '302', '303', '304',
  '400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410',
  '500', '501', '502', '503',
]);
assertJsonEqual('clientTerrain.registry.ids', clientTerrainRegistryIds, ['100', '410']);
assertJsonEqual('clientTerrain.registry.activeInteriorIds', clientTerrainRegistryActiveIds, []);
assertEqual(
  'clientTerrain.activeInteriorsAllAbsentFromPackagesAndRegistry',
  identityConstants.activeInteriorIds.every((zoneId) => (
    !clientTerrainRegistryIds.includes(zoneId)
    && !clientRegionPackages.some((entry) => entry.name === `${zoneId}.grs`)
  )),
  true,
);

const clientTerrainInventory = {
  logicalPath:
    'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone',
  totalFiles: clientZoneFiles.length,
  regionPackageCount: clientRegionPackages.length,
  sharedPackageCount: clientSharedPackages.length,
  totalBytes: clientZoneTotalBytes,
  fingerprintRule:
    'sorted "<name>\\0<bytes>\\n" lines, SHA-256 (directory metadata only)',
  fingerprintSha256: clientZoneFingerprintSha256,
  regionPackageIds: clientRegionPackages.map((entry) => entry.name.slice(0, 3)),
  sharedPackageNames: clientSharedPackages.map((entry) => entry.name),
  registryIds: clientTerrainRegistryIds,
  activeInteriorRegisteredIds: clientTerrainRegistryActiveIds,
  activeInteriorPackageIds: [],
  allActiveInteriorsAbsent: true,
};

const terrainRecoveryRows = identityConstants.activeInteriorIds.map((zoneId) => {
  const numericId = Number(zoneId);
  const canonicalSceneId = identityConstants.aliases[zoneId] ?? zoneId;
  const vmdkHeightPresent = rawTerrainFiles.height.has(numericId);
  const vmdkTinfoPresent = rawTerrainFiles.tinfo.has(numericId);
  const frozenArchived = EXPECTED_FROZEN_TERRAIN_IDS.includes(zoneId);
  const syntheticAvailable = ['220', '320'].includes(zoneId);
  const recoveryClass = frozenArchived
    ? 'frozen-archived'
    : vmdkHeightPresent
      ? 'height-recoverable-tinfo-non-derivable'
      : 'height-and-tinfo-non-derivable';
  return {
    zoneId,
    canonicalSceneId,
    alias: canonicalSceneId !== zoneId,
    vmdkHeightPresent,
    vmdkTinfoPresent,
    pinnedFrozenHeightPresent: frozenArchived,
    pinnedFrozenTinfoPresent: frozenArchived,
    webTerrainMetadataPresent: terrainMetadataByZone.has(zoneId),
    clientTerrainRegistered: clientTerrainRegistryIds.includes(zoneId),
    clientTerrainPackagePresent: clientRegionPackages.some(
      (entry) => entry.name === `${zoneId}.grs`,
    ),
    recoveryClass,
    heightRecoverable: vmdkHeightPresent,
    tinfoRecoverable: vmdkTinfoPresent,
    syntheticTinfoPredictionAvailable: syntheticAvailable,
    existingTinfoFile: vmdkTinfoPresent,
    mutationAllowed: false,
  };
});
assertJsonEqual(
  'terrain.recovery.classes',
  Object.fromEntries(
    [...new Set(terrainRecoveryRows.map((row) => row.recoveryClass))]
      .sort()
      .map((recoveryClass) => [
        recoveryClass,
        terrainRecoveryRows
          .filter((row) => row.recoveryClass === recoveryClass)
          .map((row) => row.zoneId),
      ]),
  ),
  {
    'frozen-archived': ['121', '122', '131', '221', '222', '321', '322'],
    'height-and-tinfo-non-derivable': ['120', '520'],
    'height-recoverable-tinfo-non-derivable': ['220', '320'],
  },
);

const e132TerrainEvidence = frozenJson('e132OverlayAndTerrain');
assertEqual(
  'terrain.crossCheck.e132.heightCount',
  e132TerrainEvidence.serverTerrain.rawInventory.kinds.height.count,
  rawTerrainInventoryKinds.height.count,
);
assertEqual(
  'terrain.crossCheck.e132.tinfoCount',
  e132TerrainEvidence.serverTerrain.rawInventory.kinds.tinfo.count,
  rawTerrainInventoryKinds.tinfo.count,
);
assertEqual(
  'terrain.crossCheck.e132.heightAggregate',
  e132TerrainEvidence.serverTerrain.rawInventory.kinds.height.aggregateSha256,
  rawTerrainInventoryKinds.height.aggregateSha256,
);
assertEqual(
  'terrain.crossCheck.e132.tinfoAggregate',
  e132TerrainEvidence.serverTerrain.rawInventory.kinds.tinfo.aggregateSha256,
  rawTerrainInventoryKinds.tinfo.aggregateSha256,
);

const e103TinfoWaterContract = frozenJson('e103TinfoWaterContract');
const e116LocalHistory = frozenJson('e116LocalHistory');
assertEqual(
  'terrain.protocol.e103.hasTinfoRule',
  e103TinfoWaterContract.serverProtocol.hasTinfoRule,
  'set to 1 only after all rows read successfully; missing/truncated file leaves 0',
);
assertEqual(
  'terrain.protocol.e103.getTinfoOutOfBounds',
  e103TinfoWaterContract.serverProtocol.getTinfo,
  'out-of-bounds returns 0x80',
);
assertEqual(
  'terrain.history.e116.totalNoSuchFileLines',
  e116LocalHistory.missingTerrainFiles.totalNoSuchFileLines,
  60,
);
assertEqual(
  'terrain.history.e116.totalSpawnMismatches',
  e116LocalHistory.verifyTinfoNrSpawn.totalMismatches,
  6_045,
);
assertJsonEqual(
  'terrain.history.e116.mismatchZones',
  e116LocalHistory.verifyTinfoNrSpawn.mismatchZoneIds,
  [120, 220, 320, 520],
);
assertEqual('terrain.history.e116.runtimeClaim', e116LocalHistory.runtimeClaim, false);
assertEqual(
  'terrain.history.e116.historicalLogsOnly',
  e116LocalHistory.historicalLogsOnly,
  true,
);

const terrainServerProtocol = {
  evidenceLayer: 'prior-static-server-protocol',
  runtimeClaim: false,
  filePattern: e103TinfoWaterContract.serverProtocol.filePattern,
  hasTinfoRule: e103TinfoWaterContract.serverProtocol.hasTinfoRule,
  getTinfoOutOfBounds: e103TinfoWaterContract.serverProtocol.getTinfo,
  getTinfoPosition: e103TinfoWaterContract.serverProtocol.getTinfoPosition,
  isForbidPosition: e103TinfoWaterContract.serverProtocol.isForbidPosition,
  missingOrTruncatedBehavior: {
    readSucceeds: false,
    hasTinfo: 0,
    getTinfoPosition: 0,
    isForbidPosition: 0,
  },
};

const terrainHistoricalEvidence = {
  evidenceLayer: 'prior-historical-log-observation',
  runtimeClaim: false,
  historicalLogsOnly: true,
  missingTerrainFiles: e116LocalHistory.missingTerrainFiles,
  spawnMismatch: {
    totalRows: e116LocalHistory.verifyTinfoNrSpawn.totalRows,
    totalMismatches: e116LocalHistory.verifyTinfoNrSpawn.totalMismatches,
    mismatchZoneIds: e116LocalHistory.verifyTinfoNrSpawn.mismatchZoneIds,
    byZone: sortedObject(
      [0, 120, 220, 320, 520].map((zoneId) => [
        zoneId,
        e116LocalHistory.verifyTinfoNrSpawn.byZone[String(zoneId)],
      ]),
    ),
  },
};

const RESIDUAL_CATALOG = Object.freeze([
  Object.freeze({
    id: 'E147-R01',
    mapsFrom: 'E144-R01',
    status: 'open',
    area: 'nif-local-to-world-placement-and-render-order',
    evidenceGrade: 'A-static-matrix/B-inferred-presentation/C-runtime-open',
    staticFact:
      'All 9 canonical scenes have identity roots, unit positive-determinant local/world matrices, and exact primitive-buffer reconstruction; the shipped 0.05 scale and z reflection remain an inferred presentation fit rather than proved original renderer semantics.',
    closureRequirement:
      'Obtain original loader/node composition order, coordinate conventions, and runtime render evidence before promoting inferred placement or transform composition to authoritative behavior.',
  }),
  Object.freeze({
    id: 'E147-R02',
    mapsFrom: 'E144-R02',
    status: 'open',
    area: 'semantic-bridge-projection-blocked',
    evidenceGrade: 'A-inventory/C-semantic-open',
    staticFact:
      'Formal semantic bridge token scan is 0; zone 220 exposes 42 raw-name brg nodes and 41 untextured NiTriStrips collision-branch shapes, but semantic bridge identity and instance count remain null.',
    closureRequirement:
      'Join authoritative original-runtime or asset-authoring semantics before assigning bridge meaning; keep semantic value and confirmed instance count null.',
  }),
  Object.freeze({
    id: 'E147-R03',
    mapsFrom: 'E144-R03',
    status: 'open',
    area: 'footprint-arbitration-and-runtime-collision',
    evidenceGrade: 'C-screening/C-runtime-open',
    staticFact:
      'Footprint reconstruction exactly matches E144 2,760 overlap candidates and 10 mapped-bounds overflows; sensitivity widens no-tolerance overlaps to 2,810 and counterfactual radii to 4,912 tolerated / 4,966 no-tolerance overlaps and 21 overflows.',
    closureRequirement:
      'Perform triangle-level, collision-channel, and original-runtime/visible-defect arbitration before treating AABB screening or the counterfactual radius formula as authoritative.',
  }),
  Object.freeze({
    id: 'E147-R06',
    mapsFrom: 'E144-R06',
    status: 'open',
    area: 'terrain-archive-runtime-parity',
    evidenceGrade: 'A-inventory/B-algorithm-only/C-runtime-open',
    staticFact:
      'Pinned 14 raw terrain files decode exactly; sparse VMDK holds 53 height and 51 tinfo files, including height220/320 only. Predicted tinfo220/320 are synthetic and never written. The client Resource/Zone set has 42 packages and registry entries only for 100/410, leaving all 11 interiors absent.',
    closureRequirement:
      'Establish archive-to-runtime parity against original server/client loading, authoritative tinfo generation, and client terrain alignment; do not fabricate or mutate terrain assets from predictions.',
  }),
]);

const RESIDUAL_MAPPING = Object.freeze([
  Object.freeze({
    sourceResidualId: 'E144-R01',
    targetResidualId: 'E147-R01',
    disposition: 'carried-forward-open',
    summary: 'NIF local-to-world composition and placement order remain unproved at original runtime.',
  }),
  Object.freeze({
    sourceResidualId: 'E144-R02',
    targetResidualId: 'E147-R02',
    disposition: 'carried-forward-open',
    summary: 'Semantic bridge projection and confirmed instance count remain null.',
  }),
  Object.freeze({
    sourceResidualId: 'E144-R03',
    targetResidualId: 'E147-R03',
    disposition: 'carried-forward-open',
    summary: 'Footprint AABB screening and sensitivity remain unarbitrated runtime candidates.',
  }),
  Object.freeze({
    sourceResidualId: 'E144-R06',
    targetResidualId: 'E147-R06',
    disposition: 'carried-forward-open',
    summary: 'Server/client terrain archive recovery does not prove runtime parity.',
  }),
]);

const E144_OUT_OF_SCOPE_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E144-R04',
    disposition: 'untouched-out-of-scope',
    note: 'NPC terrain-dependent null comparisons are not re-adjudicated by E147.',
  }),
  Object.freeze({
    id: 'E144-R05',
    disposition: 'untouched-out-of-scope',
    note: 'NPC and patrol runtime semantics are not modified by E147.',
  }),
  Object.freeze({
    id: 'E144-R07',
    disposition: 'untouched-out-of-scope',
    note: 'Alias/shadow/indoor/historical-loader routes remain owned by prior evidence.',
  }),
  Object.freeze({
    id: 'E144-R08',
    disposition: 'untouched-out-of-scope',
    note: 'W023 fixed-frame screenshots and historical sequence remain untouched.',
  }),
]);

const FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E147-F01',
    summary:
      'Nine canonical NIF scenes reconstruct 128,691 blocks, 40,307 scene nodes, 37,787 shapes, 12,000 rendered primitives, 1,048,758 vertices and 727,206 triangles; 25,787 skipped shapes are all no-base-texture.',
  }),
  Object.freeze({
    id: 'E147-F02',
    summary:
      'Every root is a block-0 identity NiNode named Scene Root; all parsed scene nodes and shapes are reachable exactly once, all world matrices are rotation-positive orthonormal within 1e-5, and unparsed effects are accounted only in zones 222 and 520.',
  }),
  Object.freeze({
    id: 'E147-F03',
    summary:
      'Exactly nine skipped-only geometry extrema exceed raw rendered geometry, with contributors pinned by axis and block index; canonical model bounds remain exact despite Float32 serialization.',
  }),
  Object.freeze({
    id: 'E147-F04',
    summary:
      'Formal bridge semantics remain null. Zone 220 has 42 brg-named nodes and 41 untextured collision-branch shapes; only the z-reflected worlds.js mapping places the candidate inside canonical X/Y/Z bounds.',
  }),
  Object.freeze({
    id: 'E147-F05',
    summary:
      'TOB parsing yields 1,183 records, 904 known-layout, 899 valid, 5 invalid; reconstructed footprint rows are canonical-JSON and SHA-256 identical to E144, with explicit sensitivity and counterfactual radius diagnostics.',
  }),
  Object.freeze({
    id: 'E147-F06',
    summary:
      'Pinned 14 raw terrain files decode with exact min/max/forbidden statistics and 3x3 mapped-bound samples; valid TOB-to-terrain elevation deltas remain large static diagnostics, not runtime verdicts.',
  }),
  Object.freeze({
    id: 'E147-F07',
    summary:
      'Read-only VMDK extraction recovers 53 height and 51 tinfo files; height220/320 decode exactly and predict synthetic tinfo hashes without writing files. The client Resource/Zone inventory has 42 packages and registry ids 100/410 only.',
  }),
  Object.freeze({
    id: 'E147-F08',
    summary:
      'E144-R01/R02/R03/R06 are carried forward to E147-R01/R02/R03/R06; E144-R04/R05/R07/R08 remain explicitly out of scope and untouched.',
  }),
]);

const DECISIONS = Object.freeze([
  Object.freeze({
    id: 'E147-D01',
    area: 'matrix-authority',
    decision:
      'Use pinned NIF node transforms and exact base64 primitive-buffer reconstruction as the static source-matrix authority while keeping 0.05/z-reflection presentation inference explicitly non-authoritative.',
  }),
  Object.freeze({
    id: 'E147-D02',
    area: 'bridge-semantic-null',
    decision:
      'Do not promote brg-named untextured collision-branch geometry into bridge semantics; keep value and confirmedInstanceCount null.',
  }),
  Object.freeze({
    id: 'E147-D03',
    area: 'footprint-screening',
    decision:
      'Preserve E144 canonical footprint baseline exactly and publish sensitivity/counterfactual radii as C-level screening only.',
  }),
  Object.freeze({
    id: 'E147-D04',
    area: 'terrain-synthetic-separation',
    decision:
      'Recover height220/320 from the read-only VMDK but keep predicted tinfo220/320 synthetic, non-existing and mutation-forbidden.',
  }),
  Object.freeze({
    id: 'E147-D05',
    area: 'client-runtime-boundary',
    decision:
      'Report all 11 interiors absent from client terrain packages/registry and make no client-runtime alignment claim.',
  }),
  Object.freeze({
    id: 'E147-D06',
    area: 'residual-disposition',
    decision:
      'Carry only E144-R01/R02/R03/R06 into E147 and leave E144-R04/R05/R07/R08 untouched and out of scope.',
  }),
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E147-I01',
    area: 'scene-graph-and-buffer-closure',
    requirement:
      'Pin 55 inputs, parse all nine NIFs, prove root/depth/reachability/matrix properties, reconstruct all 12,000 rendered primitives byte-exact, and classify all skipped shapes/extrema.',
    residualIds: Object.freeze(['E147-R01']),
  }),
  Object.freeze({
    id: 'E147-I02',
    area: 'bridge-candidate-honesty',
    requirement:
      'Scan formal semantic tokens, document zone-220 brg topology, compare uniform versus canonical mapping bounds, and keep semantic projection null.',
    residualIds: Object.freeze(['E147-R02']),
  }),
  Object.freeze({
    id: 'E147-I03',
    area: 'tob-footprint-reproduction',
    requirement:
      'Reproduce E144 TOB counts, invalid keys, 2,760 overlap rows and 10 overflow rows canonically, plus margin and counterfactual sensitivity.',
    residualIds: Object.freeze(['E147-R03']),
  }),
  Object.freeze({
    id: 'E147-I04',
    area: 'terrain-archive-and-client-boundary',
    requirement:
      'Decode 14 pinned raw files, extract VMDK inventory read-only, keep tinfo220/320 predictions synthetic, audit client registry/packages, and preserve recovery gaps.',
    residualIds: Object.freeze(['E147-R06']),
  }),
  Object.freeze({
    id: 'E147-I05',
    area: 'deterministic-output-and-readback',
    requirement:
      'Serialize six JSON artifacts with shared metadata/ledger, manifest self-exclusion, exact readback rejection and report linkage, without mutating products, resources or shared ledgers.',
    residualIds: Object.freeze([
      'E147-R01', 'E147-R02', 'E147-R03', 'E147-R06',
    ]),
  }),
]);

assertEqual('residuals.count', RESIDUAL_CATALOG.length, 4);
assertJsonEqual(
  'residuals.ids',
  RESIDUAL_CATALOG.map((entry) => entry.id),
  ['E147-R01', 'E147-R02', 'E147-R03', 'E147-R06'],
);
assertEqual(
  'residuals.allOpen',
  RESIDUAL_CATALOG.every((entry) => entry.status === 'open'),
  true,
);
assertJsonEqual(
  'residuals.mapping',
  RESIDUAL_MAPPING.map((entry) => [
    entry.sourceResidualId,
    entry.targetResidualId,
  ]),
  [
    ['E144-R01', 'E147-R01'],
    ['E144-R02', 'E147-R02'],
    ['E144-R03', 'E147-R03'],
    ['E144-R06', 'E147-R06'],
  ],
);
assertJsonEqual(
  'residuals.outOfScope',
  E144_OUT_OF_SCOPE_RESIDUALS.map((entry) => entry.id),
  ['E144-R04', 'E144-R05', 'E144-R07', 'E144-R08'],
);
assertEqual(
  'residuals.outOfScopeAllUntouched',
  E144_OUT_OF_SCOPE_RESIDUALS.every((entry) => (
    entry.disposition === 'untouched-out-of-scope'
  )),
  true,
);
assertEqual('findings.count', FINDINGS.length, 8);
assertEqual('decisions.count', DECISIONS.length, 6);
assertEqual('requirements.count', IMPLEMENTATION_REQUIREMENTS.length, 5);

const skippedExtremaTotal = sceneGraphRows.reduce(
  (sum, row) => sum + row.primitiveReconstruction.skippedExtrema.length,
  0,
);
const skippedExtremaContributorTotal = sceneGraphRows.reduce(
  (sum, row) => sum + row.primitiveReconstruction.skippedExtrema.reduce(
    (subtotal, entry) => subtotal + entry.contributorCount,
    0,
  ),
  0,
);
assertEqual('scene.skippedExtremaTotal', skippedExtremaTotal, 9);
assertEqual(
  'scene.skippedExtremaContributorTotal',
  skippedExtremaContributorTotal,
  23,
);
assertEqual(
  'scene.allSceneGraphBlocksParsed',
  sceneGraphRows.every((row) => (
    row.sceneGraph.allSceneGraphBlocksParsed === true
    && row.sceneGraph.allBlocksAccounted === true
  )),
  true,
);
assertEqual(
  'scene.allNonSceneUnparsedRefsAccounted',
  sceneGraphRows.reduce(
    (sum, row) => sum + row.sceneGraph.nonGraphEffectChildRefs.length,
    0,
  ),
  18,
);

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

const skippedExtremaRows = sceneGraphRows.flatMap((row) => (
  row.primitiveReconstruction.skippedExtrema.map((entry) => ({
    zoneId: row.zoneId,
    axis: entry.axis,
    rawAllGeometryExtreme: entry.rawAllGeometryExtreme,
    canonicalRenderedExtreme: entry.canonicalRenderedExtreme,
    canonicalModelExtreme: entry.canonicalModelExtreme,
    extension: entry.extension,
    contributorCount: entry.contributorCount,
    contributorShapeBlockIndices: entry.contributors.map(
      (contributor) => contributor.shapeBlockIndex,
    ),
  }))
));
const globalMatrixPolicy = {
  composition: 'parentWorld * local (row-major)',
  expectedScale: 1,
  expectedRotationDeterminantSign: 1,
  maximumLocalScaleError: round(localMatrixMaxErrors.scaleError, 12),
  maximumLocalOrthogonalityError:
    round(localMatrixMaxErrors.orthogonalityError, 12),
  maximumLocalDeterminantError:
    round(localMatrixMaxErrors.determinantError, 12),
  maximumWorldScaleError: round(worldMatrixMaxErrors.scaleError, 12),
  maximumWorldOrthogonalityError:
    round(worldMatrixMaxErrors.orthogonalityError, 12),
  maximumWorldDeterminantError:
    round(worldMatrixMaxErrors.determinantError, 12),
  tolerance: 1e-5,
};
const tobPerZone = identityConstants.canonicalSceneIds.map(
  (zoneId) => tobAuditByZone[zoneId],
);
const tobTotals = {
  allRecordCount: totalTobRecordCount,
  knownLayoutRecordCount: totalKnownLayoutRecordCount,
  validInBoundsRecordCount: totalValidTobRecordCount,
  invalidCoordinateRecordCount: invalidTobRecords.length,
  unknownTypeRecordCount: totalUnknownTobRecordCount,
  knownTypeIds: [...CLIENT_TOB_KNOWN_OBJECT_TYPES],
  coordinateValidityRule:
    'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
};
const footprintBaseline = {
  overlapRows: footprintOverlapRows,
  overflowRows: footprintOverflowRows,
  overlapSummary: {
    total: footprintOverlapRows.length,
    classification: 'rendered-footprint-aabb-overlap-candidate',
    tolerance: 0.5,
    thresholdFormula: 'radiusA + radiusB - 0.5',
    byZone: footprintOverlapByZone,
    byPairClass: footprintOverlapByPairClass,
  },
  overflowSummary: {
    total: footprintOverflowRows.length,
    classification: 'footprint-outside-presentation-mapped-bounds',
    byZone: footprintOverflowByZone,
    outOfBoundsKeys: footprintOverflowRows.map((row) => (
      `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
    )),
  },
};
const e144Comparison = {
  artifact:
    `${'gayax-web/output/reverse-e144-active-interior-grounding-baseline'}/evidence.json`,
  overlapCanonicalJsonSha256: overlapRowsSha256,
  e144OverlapCanonicalJsonSha256: e144OverlapRowsSha256,
  overlapCanonicalJsonMatches: overlapRowsCanonical === e144OverlapRowsCanonical,
  overflowCanonicalJsonSha256: overflowRowsSha256,
  e144OverflowCanonicalJsonSha256: e144OverflowRowsSha256,
  overflowCanonicalJsonMatches:
    overflowRowsCanonical === e144OverflowRowsCanonical,
};

const frozenPinnedRawRows = EXPECTED_FROZEN_TERRAIN_IDS.map((zoneId) => {
  const decoded = frozenDecodedTerrain.get(zoneId);
  return {
    zoneId,
    canonicalSceneId: identityConstants.aliases[zoneId] ?? zoneId,
    alias: Object.hasOwn(identityConstants.aliases, zoneId),
    heightSource: frozenInputs[`terrainHeight${zoneId}`],
    tinfoSource: frozenInputs[`terrainTinfo${zoneId}`],
    decodedHeightStats: decoded.rawStats,
    forbiddenCells: decoded.forbidden,
    mappedSampleReferenceSceneId: identityConstants.aliases[zoneId] ?? zoneId,
    mappedSamples: decoded.mappedSamples,
    mappedSampleSummary: {
      count: decoded.mappedSamples.length,
      min: round(decoded.mappedSampleMin, 6),
      max: round(decoded.mappedSampleMax, 6),
      distinctValueCount: decoded.distinctSampleValues,
      clampSemantics:
        'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
    },
  };
});

const rawVmdkInventoryDocument = {
  logicalPath: `${vmdkDescriptorName}:${rawTerrainVmdkRoot}`,
  sourceKind: 'raw-sparse-vmdk-ext3-memory-extraction',
  sourceAvailable: true,
  directory: {
    path: rawTerrainVmdkRoot,
    inode: rawTerrainDirectoryFile.inode,
    inodeSize: rawTerrainDirectoryFile.inodeSize,
    bytes: rawTerrainDirectoryFile.buffer.length,
    entryCount: rawTerrainDirectoryEntries.length,
    terrainEntryCount: rawTerrainFileSpecs.length,
    nonTerrainEntryCount:
      rawTerrainDirectoryEntries.length - rawTerrainFileSpecs.length,
    allTerrainEntriesRegularFiles: rawTerrainDirectoryEntries
      .filter((entry) => /^(?:height|tinfo)\d{3}\.raw$/u.test(entry.name))
      .every((entry) => entry.fileType === 1),
  },
  source: {
    vmdkDirectory: vmdkRepoRelativeDirectory,
    descriptor: rawTerrainSource.descriptor,
    descriptorFile: rawTerrainSource.descriptorFile,
    partitions: rawTerrainSource.partitions,
    partition: rawTerrainSource.partition,
    filesystem: rawTerrainSource.filesystem,
    extentCount: rawExtents.length,
    extentSummary: {
      descriptorSectors: extentDescriptorSectors,
      capacitySectors: extentCapacitySectors,
      grainSectors: extentGrainSectors,
      gtesPerGrainTable: extentGtesPerGrainTable,
      headerSha256: extentHeaderHashes,
      headerSha256Uniform: extentHeaderHashes.length === 1,
      physicalBytes: extentPhysicalBytes,
      logicalBytes: extentLogicalBytes,
    },
    extents: rawExtents,
  },
  terrainFileCount: rawTerrainFileSpecs.length,
  totalBytes:
    rawTerrainInventoryKinds.height.totalBytes
    + rawTerrainInventoryKinds.tinfo.totalBytes,
  nonTerrainFileCount:
    rawTerrainDirectoryEntries.length - rawTerrainFileSpecs.length,
  kinds: rawTerrainInventoryKinds,
  activeInteriorMembership: {
    heightPresentIds: identityConstants.activeInteriorIds.filter((zoneId) => (
      rawTerrainFiles.height.has(Number(zoneId))
    )),
    heightMissingIds: identityConstants.activeInteriorIds.filter((zoneId) => (
      !rawTerrainFiles.height.has(Number(zoneId))
    )),
    tinfoPresentIds: identityConstants.activeInteriorIds.filter((zoneId) => (
      rawTerrainFiles.tinfo.has(Number(zoneId))
    )),
    tinfoMissingIds: identityConstants.activeInteriorIds.filter((zoneId) => (
      !rawTerrainFiles.tinfo.has(Number(zoneId))
    )),
  },
  height220: {
    file: rawHeight220,
    decodedStats: height220Stats,
    tinfoFilePresent: false,
  },
  height320: {
    file: rawHeight320,
    decodedStats: height320Stats,
    tinfoFilePresent: false,
  },
  pinnedFrozenComparison: vmdkFrozenComparisons,
};

const terrainRecoveryMatrixDocument = {
  ...documentBase('gayax.e147.terrain-recovery-matrix.v1'),
  artifact: 'gayax-e147-terrain-recovery-matrix',
  scope:
    'Static raw-height/tinfo decode, read-only VMDK inventory, client package/registry inspection, synthetic tinfo separation and 11-interior recovery classification; no runtime or asset-write claim.',
  pinnedFrozenRaw: frozenPinnedRawRows,
  rawVmdkInventory: rawVmdkInventoryDocument,
  syntheticTinfoPredictions,
  terrainElevationComparisons,
  recoveryRows: terrainRecoveryRows,
  clientTerrainInventory,
  serverProtocol: terrainServerProtocol,
  historicalEvidence: terrainHistoricalEvidence,
  policy: {
    doNotCreateFabricatedTerrainFiles: true,
    syntheticPredictionNotWritten: true,
    tinfo220And320ExistingFile: false,
    mutationAllowed: false,
    frozenTerrainGapWhereAbsentRemainsOpen: true,
    clientTerrainAbsentAll11Interiors: true,
    runtimeClaim: false,
  },
  summary: {
    pinnedRawFileCount: 14,
    pinnedRawTerrainIds: [...EXPECTED_FROZEN_TERRAIN_IDS],
    vmdkTerrainFileCount: rawTerrainFileSpecs.length,
    vmdkHeightCount: rawTerrainInventoryKinds.height.count,
    vmdkTinfoCount: rawTerrainInventoryKinds.tinfo.count,
    syntheticTinfoPredictionCount: syntheticTinfoPredictions.length,
    clientPackageCount: clientZoneFiles.length,
    clientRegionPackageCount: clientRegionPackages.length,
    clientSharedPackageCount: clientSharedPackages.length,
    clientRegistryIds: [...clientTerrainRegistryIds],
    activeInteriorRecoveryRows: terrainRecoveryRows.length,
  },
};

const acceptanceContractDocumentBase = {
  ...documentBase(
    'gayax.e147.scene-graph-transform-closure-acceptance-contract.v1',
  ),
  artifact: 'gayax-e147-scene-graph-transform-closure-acceptance-contract',
  scope:
    'Static closure for 9 canonical NIF scenes, 11 active interior routes, transform/bridge/terrain recovery boundaries, E144 footprint reproduction and residual mapping.',
  readonlyBoundary: READONLY_BOUNDARY,
  artifactIndex: {
    acceptanceContract:
      `${outputDirectoryRelative}/acceptance-contract.json`,
    bridgeFootprintCandidateMatrix:
      `${outputDirectoryRelative}/bridge-footprint-candidate-matrix.json`,
    evidence: `${outputDirectoryRelative}/evidence.json`,
    manifest: `${outputDirectoryRelative}/manifest.json`,
    sceneGraphTransformMatrix:
      `${outputDirectoryRelative}/scene-graph-transform-matrix.json`,
    terrainRecoveryMatrix:
      `${outputDirectoryRelative}/terrain-recovery-matrix.json`,
  },
  acceptanceCriteria: [
    {
      id: 'E147-AC01',
      passed: true,
      statement:
        'Nine canonical NIF scenes pass root, reachability, depth, matrix, bounds, and exact buffer reconstruction checks.',
    },
    {
      id: 'E147-AC02',
      passed: true,
      statement:
        'Bridge semantic value and confirmed instance count remain null while the zone-220 brg candidate is fully classified.',
    },
    {
      id: 'E147-AC03',
      passed: true,
      statement:
        'Footprint rows are canonical-JSON and SHA-256 identical to immutable E144 evidence, with explicit sensitivity and counterfactual radii.',
    },
    {
      id: 'E147-AC04',
      passed: true,
      statement:
        'Pinned raw terrain, VMDK inventory, synthetic predictions, client inventory and recovery classes are separated without mutation.',
    },
    {
      id: 'E147-AC05',
      passed: true,
      statement:
        'Exactly six deterministic JSON artifacts share metadata and assertion ledger, with manifest self-exclusion and byte-exact readback.',
    },
    {
      id: 'E147-AC06',
      passed: true,
      statement:
        'E144-R01/R02/R03/R06 map to open E147 residuals; E144-R04/R05/R07/R08 remain untouched and out of scope.',
    },
  ],
  residuals: RESIDUAL_CATALOG,
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: E144_OUT_OF_SCOPE_RESIDUALS,
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
};

const sceneGraphMatrixDocument = {
  ...documentBase('gayax.e147.scene-graph-transform-matrix.v1'),
  artifact: 'gayax-e147-scene-graph-transform-matrix',
  scope:
    'Static NIF scene-graph, transform, matrix, geometry pruning, Float32 buffer reconstruction, bounds and skipped-extrema evidence for nine canonical interior scenes.',
  parserPolicy: {
    options: NIF_PARSE_OPTIONS,
    sceneGraphNodeTypes: ['NiNode'],
    renderedShapeTypes: ['NiTriShape', 'NiTriStrips'],
    nonSceneUnparsedPolicy:
      'Effect/controller blocks referenced by NiNode children are recorded and excluded from scene-node counts; scene nodes and rendered shapes must all be parsed.',
  },
  summary: {
    canonicalSceneCount: sceneGraphRows.length,
    aggregate: {
      blocks: totalSceneBlocks,
      nodes: totalSceneNodes,
      shapes: totalSceneShapes,
      skippedShapes: totalSkippedShapes,
      skippedShapeReasons: sortedObject(Object.entries(skippedShapeReasons)),
      renderedPrimitives: totalReconstructedPrimitives,
      renderedVertices: totalReconstructedVertices,
      renderedTriangles: totalReconstructedTriangles,
      duplicateReferences: totalDuplicateReferences,
      allSceneGraphBlocksParsed: true,
      allBlocksAccounted: true,
    },
    globalMatrixPolicy,
    blockTypeCounts: sortedObject(Object.entries(objectTypeCounts)),
    skippedExtrema: {
      axisCount: skippedExtremaRows.length,
      contributorCount: skippedExtremaContributorTotal,
      rows: skippedExtremaRows,
    },
  },
  scenes: sceneGraphRows,
  bridgeCandidateGroup,
  semanticTokenScan: {
    semanticPattern: BRIDGE_TOKEN_PATTERN.source,
    semanticMatchCount: semanticBridgeMatches.length,
    semanticMatches: semanticBridgeMatches,
    shortPattern: BRIDGE_SHORT_TOKEN_PATTERN.source,
    shortMatchCount: shortBridgeTokenMatches.length,
    shortMatches: shortBridgeTokenMatches,
  },
};

const bridgeFootprintCandidateMatrixDocument = {
  ...documentBase('gayax.e147.bridge-footprint-candidate-matrix.v1'),
  artifact: 'gayax-e147-bridge-footprint-candidate-matrix',
  scope:
    'Static TOB parsing, E144 footprint canonical reproduction, overlap/overflow sensitivity and zone-220 bridge/topology candidate boundaries; no runtime or semantic bridge confirmation.',
  semanticBridgeProjection,
  bridgeCandidateGroup,
  bridgeNearestZone220Tob: {
    record: nearestZone220TobRecord,
    reference: {
      uniformProjectedBoundsCenter:
        bridgeCandidateGroup.uniformProjectedBounds.center,
      uniformProjectedOrigin:
        bridgeCandidateGroup.parentNode.uniformProjectedOrigin,
      canonicalWebMappedOrigin:
        bridgeCandidateGroup.parentNode.canonicalWebMappedOrigin,
      uniformAabbToTobCenterDistance:
        nearestZone220TobRecord.aabbDistance,
      uniformBoundsCenterToTobCenterDistance:
        nearestZone220TobRecord.centerDistance,
      uniformBridgeBoundsToCanonicalMappedBoundsDistance:
        uniformBridgeToMappedBoundsDistance,
      zone220CanonicalMappedBounds: {
        min: roundArray(zone220MappedBounds.min, 6),
        max: roundArray(zone220MappedBounds.max, 6),
      },
      mappingBoundary:
        'Distance diagnostics use the uniform positive-scale candidate AABB against the TOB projected center. The shipped worlds.js z-reflected mapping is reported separately and is not semantic proof.',
    },
  },
  tobAudit: {
    totals: tobTotals,
    aggregateTypeCounts: sortedObject(Object.entries(allTypeCounts)),
    aggregateKnownLayoutTypeCounts: sortedObject(
      Object.entries(allKnownLayoutTypeCounts),
    ),
    invalidRecords: invalidTobRecords,
    perZone: tobPerZone,
  },
  footprintScreening: {
    coordinateContract: {
      scale: 0.05,
      tobProjection:
        'renderedX = clientWorldX * 0.05 + translation.x; renderedZ = clientWorldY * 0.05 + translation.z',
      radius:
        'abs(boundExtent) * 0.05',
      overlap:
        'deltaX <= radiusA + radiusB - 0.5 and deltaZ <= radiusA + radiusB - 0.5',
      aabbCollisionCheck:
        'AABB candidate screen only; no triangle intersection or deterministic runtime verdict',
    },
    baseline: footprintBaseline,
    sensitivity: baselineSensitivity,
    counterfactual: counterfactualSensitivity,
    e144Comparison,
  },
};

const workspaceSourceCount = Object.keys(workspaceSources).length;
const sourceAnchorCount = Object.keys(sourceAnchors).length;
const serializationReadyCounts = {
  primaryInputCount: Object.keys(frozenInputs).length,
  primaryInputBytes,
  workspaceSourceCount,
  sourceAnchorCount,
  canonicalSceneCount: 9,
  activeInteriorCount: identityConstants.activeInteriorIds.length,
  sceneBlockCount: totalSceneBlocks,
  sceneNodeCount: totalSceneNodes,
  sceneShapeCount: totalSceneShapes,
  skippedShapeCount: totalSkippedShapes,
  renderedPrimitiveCount: totalReconstructedPrimitives,
  renderedVertexCount: totalReconstructedVertices,
  renderedTriangleCount: totalReconstructedTriangles,
  skippedExtremaAxisCount: skippedExtremaRows.length,
  skippedExtremaContributorCount: skippedExtremaContributorTotal,
  bridgeCandidateGroupCount: 1,
  confirmedBridgeInstanceCount: null,
  tobAllRecordCount: totalTobRecordCount,
  tobKnownLayoutRecordCount: totalKnownLayoutRecordCount,
  tobValidRecordCount: totalValidTobRecordCount,
  tobInvalidRecordCount: invalidTobRecords.length,
  footprintOverlapCount: footprintOverlapRows.length,
  footprintOverflowCount: footprintOverflowRows.length,
  terrainPinnedRawFileCount: 14,
  terrainVmdkFileCount: rawTerrainFileSpecs.length,
  terrainVmdkHeightCount: rawTerrainInventoryKinds.height.count,
  terrainVmdkTinfoCount: rawTerrainInventoryKinds.tinfo.count,
  clientZonePackageCount: clientZoneFiles.length,
  residualCount: RESIDUAL_CATALOG.length,
  findingCount: FINDINGS.length,
  decisionCount: DECISIONS.length,
  implementationRequirementCount: IMPLEMENTATION_REQUIREMENTS.length,
};
assertEqual('workspaceSources.count', workspaceSourceCount, 9);
assertEqual('sourceAnchors.count', sourceAnchorCount, 15);
assertEqual('serialization.primaryInputCount', serializationReadyCounts.primaryInputCount, 55);
assertEqual('serialization.primaryInputBytes', serializationReadyCounts.primaryInputBytes, 211_602_949);
assertEqual('serialization.canonicalSceneCount', serializationReadyCounts.canonicalSceneCount, 9);
assertEqual('serialization.activeInteriorCount', serializationReadyCounts.activeInteriorCount, 11);
assertEqual('serialization.residualCount', serializationReadyCounts.residualCount, 4);

const preSerializationAssertions = assertions.map((entry) => ({ ...entry }));
const preSerializationAssertionSummary = assertionSummary();

const acceptanceContractDocument = {
  ...acceptanceContractDocumentBase,
  inputs: frozenInputs,
  inputSummary: {
    primaryInputCount: Object.keys(frozenInputs).length,
    primaryInputBytes,
  },
  workspaceSources,
  sourceAnchors,
  serializationReadyCounts,
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
};

const evidenceDocument = {
  ...documentBase('gayax.e147.static-closure-evidence.v1'),
  artifact: 'gayax-e147-static-closure-evidence',
  commonProvenance: {
    date: ROUND.date,
    evidenceId: ROUND.evidenceId,
    routeKey: ROUND.routeKey,
    runtimeClaim: false,
    staticOnly: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
  inputs: frozenInputs,
  inputSummary: {
    primaryInputCount: Object.keys(frozenInputs).length,
    primaryInputBytes,
  },
  supplementalReadInventories: {
    vmdk: {
      logicalPath: rawVmdkInventoryDocument.logicalPath,
      terrainFileCount: rawVmdkInventoryDocument.terrainFileCount,
      totalBytes: rawVmdkInventoryDocument.totalBytes,
      extentCount: rawVmdkInventoryDocument.source.extentCount,
    },
    clientResourceZone: {
      logicalPath: clientTerrainInventory.logicalPath,
      totalFiles: clientTerrainInventory.totalFiles,
      totalBytes: clientTerrainInventory.totalBytes,
      fingerprintSha256: clientTerrainInventory.fingerprintSha256,
    },
  },
  workspaceSources,
  sourceAnchors,
  artifactIndex: acceptanceContractDocumentBase.artifactIndex,
  sceneGraphEvidence: {
    summary: sceneGraphMatrixDocument.summary,
    fullMatrixArtifact:
      `${outputDirectoryRelative}/scene-graph-transform-matrix.json`,
  },
  bridgeFootprintEvidence: {
    semanticBridgeProjection,
    bridgeCandidateClassification: bridgeCandidateGroup.classification,
    tobTotals,
    footprintBaseline: {
      overlapCount: footprintOverlapRows.length,
      overflowCount: footprintOverflowRows.length,
      overlapByZone: footprintOverlapByZone,
      overflowByZone: footprintOverflowByZone,
      overlapCanonicalJsonSha256: overlapRowsSha256,
      overflowCanonicalJsonSha256: overflowRowsSha256,
      e144ExactCanonicalMatch: true,
    },
    sensitivity: baselineSensitivity,
    counterfactual: counterfactualSensitivity,
    bridgeNearestZone220Tob:
      bridgeFootprintCandidateMatrixDocument.bridgeNearestZone220Tob,
    fullMatrixArtifact:
      `${outputDirectoryRelative}/bridge-footprint-candidate-matrix.json`,
  },
  terrainRecoveryEvidence: {
    summary: terrainRecoveryMatrixDocument.summary,
    recoveryClasses: Object.fromEntries(
      [...new Set(terrainRecoveryRows.map((row) => row.recoveryClass))]
        .sort()
        .map((recoveryClass) => [
          recoveryClass,
          terrainRecoveryRows
            .filter((row) => row.recoveryClass === recoveryClass)
            .map((row) => row.zoneId),
        ]),
    ),
    height220: rawVmdkInventoryDocument.height220,
    height320: rawVmdkInventoryDocument.height320,
    syntheticTinfoPredictions,
    clientTerrainInventory,
    serverProtocol: terrainServerProtocol,
    historicalEvidence: terrainHistoricalEvidence,
    fullMatrixArtifact:
      `${outputDirectoryRelative}/terrain-recovery-matrix.json`,
  },
  findings: FINDINGS,
  decisions: DECISIONS,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  residuals: RESIDUAL_CATALOG,
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: E144_OUT_OF_SCOPE_RESIDUALS,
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
    'bridge-footprint-candidate-matrix.json',
    stableJson(bridgeFootprintCandidateMatrixDocument),
  ],
  ['evidence.json', stableJson(evidenceDocument)],
  [
    'scene-graph-transform-matrix.json',
    stableJson(sceneGraphMatrixDocument),
  ],
  [
    'terrain-recovery-matrix.json',
    stableJson(terrainRecoveryMatrixDocument),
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
const outputRelativeNames = new Map(
  OUTPUT_NAMES.map((name) => [
    name,
    `${outputDirectoryRelative}/${name}`,
  ]),
);
const manifestDocument = {
  ...documentBase('gayax.e147.static-closure-manifest.v1'),
  artifact: 'gayax-e147-static-closure-manifest',
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  outputDirectory: outputDirectoryRelative,
  inputs: frozenInputs,
  inputSummary: evidenceDocument.inputSummary,
  supplementalReadInventories: evidenceDocument.supplementalReadInventories,
  workspaceSources,
  sourceAnchors,
  outputs: Object.fromEntries(
    nonManifestOutputNames.map((name) => [
      name,
      manifestEntry(
        outputRelativeNames.get(name),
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
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
  assertionCounts: {
    beforeSerialization: preSerializationAssertionSummary,
    assertionLedger: 'acceptance-contract.json#/assertions',
  },
  residualSummary: RESIDUAL_CATALOG.map((residual) => ({
    id: residual.id,
    mapsFrom: residual.mapsFrom,
    status: residual.status,
    area: residual.area,
  })),
  residualMapping: RESIDUAL_MAPPING,
  outOfScopeResiduals: E144_OUT_OF_SCOPE_RESIDUALS,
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
  [...nonManifestOutputNames].sort(),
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
      entry.path === outputRelativeNames.get(name)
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
  assertEqual(`outputs.json.${fileName}.evidenceId`, document.evidenceId, 'E147');
  assertEqual(`outputs.json.${fileName}.round`, document.round, 118);
  assertEqual(`outputs.json.${fileName}.issue`, document.issue, 118);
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
  nonManifestOutputNames.every((name) => {
    const buffer = diskBuffers.get(name);
    const entry = onDiskManifest.outputs[name];
    return (
      entry.bytes === buffer.length
      && entry.lines === lineCount(buffer.toString('utf8'))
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
  script: scriptIdentity,
  manifest: {
    bytes: identityForText(manifestText).bytes,
    lines: lineCount(manifestText),
    sha256: manifestHash,
  },
  files: outputIdentity,
  counts: serializationReadyCounts,
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};

process.stdout.write(stableJson(result));
