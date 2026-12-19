#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCHEMA_VERSION = 1;
const GENERATED_AT = '2026-12-19T00:00:00.000Z';
const ROUND = Object.freeze({
  date: '2026-12-19',
  evidenceId: 'E144',
  index: 111,
  issue: 111,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-baseline-complete-runtime-open',
  title:
    'E144 11 active interior grounding, bridge, footprint and NPC mapping baseline static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath =
  'gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e144-active-interior-grounding-baseline';
const outputDirectory = process.env.GAYAX_E144_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E144_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e144-active-interior-grounding-baseline',
  );
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-111-RR-06-RR-07-RR-02-E144-11ActiveInterior接地桥与NPC映射基线静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'active-interior-coverage-matrix.json',
  'evidence.json',
  'grounding-candidate-matrix.json',
  'manifest.json',
  'source-transform-contract.json',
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
  e131E142E143OrW023Modified: false,
  note:
    'This verifier reads frozen files, prior artifacts and current working-tree sources, runs deterministic in-process geometry checks, and writes only its dedicated ignored output directory in --write mode.',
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
          code: 'E144_READBACK_DIRECTORY_MISSING',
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
          code: 'E144_READBACK_INCOMPLETE',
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

const W023_SCREENSHOT_SPECS = Object.freeze({
  'zone-120.png': {
    zoneId: '120',
    bytes: 1_618_263,
    width: 1_440,
    height: 900,
    sha256: 'e51dea31cbdb58f5cf2e1a0e58bf4ca5c418d78fca2264eec362666e259877ee',
  },
  'zone-121.png': {
    zoneId: '121',
    bytes: 1_520_949,
    width: 1_440,
    height: 900,
    sha256: '0dfe062b40edbea92f86cb6bdabd7bd0c882d9aab97bf9d41359c4907af9815c',
  },
  'zone-122.png': {
    zoneId: '122',
    bytes: 399_772,
    width: 1_440,
    height: 900,
    sha256: '909e3430fe40297b2446e675cc5f12b90c3a328a5f441ec7369c50c38cf2460a',
  },
  'zone-131.png': {
    zoneId: '131',
    bytes: 435_567,
    width: 1_440,
    height: 900,
    sha256: 'fb899fd8d0e74b276662d0448d97063ca7d8000dea84dfc8c2caa3b1a8365103',
  },
  'zone-220.png': {
    zoneId: '220',
    bytes: 1_057_352,
    width: 1_440,
    height: 900,
    sha256: '63318309888d7ec9471eb0a9852557cba1cd305a1410064ab7993026b0616fa6',
  },
  'zone-221.png': {
    zoneId: '221',
    bytes: 1_246_764,
    width: 1_440,
    height: 900,
    sha256: 'b90d3c2dd16f5e39d9619f3e52da01360647881dab4afaa3dc38e6995dc7f736',
  },
  'zone-222.png': {
    zoneId: '222',
    bytes: 406_546,
    width: 1_440,
    height: 900,
    sha256: 'cfff6ac23742825304b14fde9085fd45281d7905ebd6d2fd92aeb90c6f689d0b',
  },
  'zone-320.png': {
    zoneId: '320',
    bytes: 1_149_022,
    width: 1_440,
    height: 900,
    sha256: '9a0b8556a271fe8fda440b23902cb472cc25e871e190d7f30d7da6220a269d00',
  },
  'zone-321.png': {
    zoneId: '321',
    bytes: 434_871,
    width: 1_440,
    height: 900,
    sha256: '63308091c29cf508743452c30dcf3930ba322a996f4f93468937025fb23f7bb6',
  },
  'zone-322.png': {
    zoneId: '322',
    bytes: 391_852,
    width: 1_440,
    height: 900,
    sha256: '40b999a4175dd4b05d8ede02eab7c0a0742b7c719d5a5f53cf047529b647d576',
  },
  'zone-520.png': {
    zoneId: '520',
    bytes: 1_322_662,
    width: 1_440,
    height: 900,
    sha256: 'd5040701f011dcd214bb3d9de152523ed4f7ab09d14ce2052e45b32ba4dfbfa4',
  },
});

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
const AUXILIARY_NIF_INPUT_ROWS = Object.freeze([
  ['220', 200_018, 'c792fca1dbe686cb0778b0aecd9ae5a6585422054b3698b05f7490213129b807'],
  ['520', 125_826, '46537c14578fa5c8d72c720da66be7fb8ef8b3e1675258ac13a025bcda91db66'],
]);
const RAW_INPUT_ROWS = Object.freeze([
  ['121', 821_762, '080a0709a368611c1c34a3d5d5a2c6b6bc8f5c3453d2027d03df60700f763150'],
  ['131', 821_762, '20e108ca6a2fd6903ad4daf24bdae6fd1107c3f22ab5cea5103d795f4227244d'],
  ['220', 821_762, '3aed8cd22bef7213aebeabcb1abcb08123270f5939af0a39f1bb4664454d372b'],
  ['221', 3_281_922, 'b6b1909a21dfd16cdda2d9afd070ce6cfcd9416ac90e800a1bbf72deb8a25ab4'],
  ['222', 821_762, 'fbcd6b383d7fca54c6a10f9d9c3762b325edb240f7a07915c5230a137a01309c'],
  ['320', 821_762, '9370c4aa730e112de03ecca0e499155dcf49be5d635874f36dc8c991ed91e1bd'],
  ['321', 3_281_922, '67e242ebcc5c772ad74e2962c70b24d1b34dd8bf56e2a818a5c0f2c4997fdc63'],
  ['520', 821_762, 'e05ee7a5dab298fdbf02502e27c62ac0bf70a580e17a95f4c53a172daa980dff'],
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
  e132OverlayAndTerrain: {
    role: 'e132-overlay420-and-server-terrain-gap-baseline',
    logicalPath:
      'gayax-web/output/reverse-e132-zone-identity-geometry-residuals/overlay-and-server-terrain.json',
    bytes: 132_539,
    sha256: '7804545b081288067a8514f797cb95190884bf572122d2f2909c0caa50217ef1',
  },
  w023ReportJson: {
    role: 'rf-w023-frozen-eleven-interior-scene-evidence',
    logicalPath: 'gayax-web/output/rf-w023-interior-zones/report.json',
    bytes: 184_739,
    sha256: 'f7c548174d42170ced088968d314d3b6050d47264e45062da3f1c8720d913d23',
  },
  w023ReportMarkdown: {
    role: 'rf-w023-frozen-eleven-interior-scene-report',
    logicalPath: 'gayax-web/output/rf-w023-interior-zones/report.md',
    bytes: 2_204,
    sha256: '6e83939ab93651e21848799434cb58a9426825993cac5a0bc5d46c2bb7c0f342',
  },
  e142Acceptance: {
    role: 'e142-immutable-acceptance-contract',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/acceptance-contract.json',
    bytes: 431_025,
    sha256: '4209adecb2d14a24c09bc904e72e6b70b4e140e9ae7dc8bb53b6594e43ad942a',
  },
  e142BinaryContract: {
    role: 'e142-immutable-binary-source-geometry-contract',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/binary-source-geometry-contract.json',
    bytes: 41_345,
    sha256: '46ca8e0ba78dc476169a3e1192d754f9ffe2ca0fac7c24fb78e4f1206299feb5',
  },
  e142EnvironmentMatrix: {
    role: 'e142-immutable-environment-candidate-matrix',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/environment-candidate-matrix.json',
    bytes: 198_833,
    sha256: '70222adb6a36ae659eb121025c96ea9bf235aac6b23cd9df2aad050cd9f0e053',
  },
  e142Evidence: {
    role: 'e142-immutable-evidence',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/evidence.json',
    bytes: 1_744_551,
    sha256: '37c0137a48a7564730f8f8306a9f766dfd6b4f12374bbff7283abb4b659b4f08',
  },
  e142Manifest: {
    role: 'e142-immutable-manifest',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/manifest.json',
    bytes: 16_347,
    sha256: '3b1d4f7745eab4448c72b443d2885207ca83751085414aa750cd029b8eb50bac',
  },
  e142ZoneMatrix: {
    role: 'e142-immutable-six-zone-grounding-matrix',
    logicalPath:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
    bytes: 17_968,
    sha256: '0934b4fcee435407996d142633b1f31b774d85677c8d8701d81c27dae7a6f82d',
  },
  e131InteriorWiring: {
    role: 'e131-historical-four-wired-seven-pending-interior-snapshot',
    logicalPath:
      'gayax-web/output/reverse-e131-map-scene-grounding/interior-wiring-matrix.json',
    bytes: 63_217,
    sha256: '54e9fc40395919629586fd294608b6c16bbe25fa61edc67572f52a593c80c2bd',
  },
  e131SceneTransform: {
    role: 'e131-historical-interior-scene-transform-contract',
    logicalPath:
      'gayax-web/output/reverse-e131-map-scene-grounding/scene-transform-contract.json',
    bytes: 42_468,
    sha256: '8a96c7bc69e69cdd8d6683aa8e25955a8334c202bf4d687cfd6a7ea0245dd1d2',
  },
});

const SUPPLEMENTAL_INPUT_SPECS = Object.freeze({
  e88TobType4Join: {
    role: 'supplemental-e88-type4-cross-check-not-rewritten',
    logicalPath: 'gayax-web/output/reverse-e88-map-object-join/tob-type4-join.json',
    bytes: 1_126_767,
    sha256: 'e056fab1f13e1b6030ae8c2e5fb9ba47afb067a030b293a13753474031707700',
  },
  specialsTable: {
    role: 'supplemental-canonical-specials-id-to-nif-table',
    logicalPath:
      'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2_706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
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
  for (const [zoneId, bytes, digest] of AUXILIARY_NIF_INPUT_ROWS) {
    specs[`auxiliaryNifV${zoneId}`] = {
      role: `etc-zone-auxiliary-nif-v${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-etc-zones/source/nif/v${zoneId}.nif`,
      bytes,
      sha256: digest,
    };
  }
  for (const [zoneId, bytes, digest] of RAW_INPUT_ROWS) {
    specs[`rawV${zoneId}`] = {
      role: `archived-etc-zone-raw-v${zoneId}`,
      logicalPath: `gayax-web/imports/gayax-etc-zones/source/raw/v${zoneId}.raw`,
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
  for (const [fileName, spec] of Object.entries(W023_SCREENSHOT_SPECS)) {
    const key = `w023Screenshot${spec.zoneId}`;
    specs[key] = {
      role: `rf-w023-fixed-frame-zone-${spec.zoneId}`,
      logicalPath: `gayax-web/output/rf-w023-interior-zones/${fileName}`,
      bytes: spec.bytes,
      sha256: spec.sha256,
    };
  }
  return Object.freeze(specs);
}

const FROZEN_INPUT_SPECS = buildFrozenInputSpecs();
assertEqual(
  'inputs.primarySpecCount',
  Object.keys(FROZEN_INPUT_SPECS).length,
  80,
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
assertEqual('inputs.primaryTotalBytes', primaryInputBytes, 227_346_965);

const supplementalInputs = {};
let supplementalInputBytes = 0;
for (const [key, spec] of Object.entries(SUPPLEMENTAL_INPUT_SPECS)) {
  const absolutePath = path.join(repoRoot, spec.logicalPath);
  const buffer = fs.readFileSync(absolutePath);
  const actualSha256 = sha256(buffer);
  assertEqual(`input.supplemental.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.supplemental.${key}.sha256`, actualSha256, spec.sha256);
  supplementalInputBytes += buffer.length;
  supplementalInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: actualSha256,
  };
}
assertEqual('inputs.supplementalCount', Object.keys(supplementalInputs).length, 2);
assertEqual('inputs.totalBytesAllPinned', primaryInputBytes + supplementalInputBytes, 228_476_438);

const WORKSPACE_SOURCE_SPECS = Object.freeze({
  etcZoneIdentity: {
    role: 'canonical-nine-active-eleven-alias-and-shadow-identity',
    path: 'gayax-web/public/etc-zone-identity.js',
  },
  mapZoneAuthority: {
    role: 'active-seventeen-authority-and-shadow420-record',
    path: 'gayax-web/src/map-zone-authority.js',
  },
  etcZoneAssets: {
    role: 'canonical-etc-zone-whitelist-and-archive-access',
    path: 'gayax-web/src/etc-zone-assets.js',
  },
  worlds: {
    role: 'current-eleven-interior-wiring-and-presentation-transform',
    path: 'gayax-web/src/worlds.js',
  },
  worldRenderer: {
    role: 'current-interior-scene-placement-and-matrix-consumer',
    path: 'gayax-web/public/world-renderer.js',
  },
  characterMeshFormat: {
    role: 'primitive-position-decoder',
    path: 'gayax-web/public/character-mesh-format.js',
  },
  clientMapFormat: {
    role: 'raw-32-byte-tob-record-parser',
    path: 'gayax-web/src/client-map-format.js',
  },
  sceneGroundingQa: {
    role: 'npc-and-patrol-grounding-auditor',
    path: 'gayax-web/src/scene-grounding-qa.js',
  },
  sceneGroundingAttributionQa: {
    role: 'npc-runtime-resolution-policy-classifier',
    path: 'gayax-web/src/scene-grounding-attribution-qa.js',
  },
  gameData: {
    role: 'zone-content-spawn-and-mob-reader',
    path: 'gayax-web/src/game-data.js',
  },
  patrolNodes: {
    role: 'patrol-path-and-node-reader',
    path: 'gayax-web/src/patrol-nodes.js',
  },
  terrain: {
    role: 'server-terrain-registry-and-height-reader',
    path: 'gayax-web/src/terrain.js',
  },
  terrainHeight: {
    role: 'bilinear-authoritative-terrain-sampler',
    path: 'gayax-web/src/terrain-height.js',
  },
  clientTerrain: {
    role: 'client-terrain-alignment-registry',
    path: 'gayax-web/src/client-terrain.js',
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
  mapZoneAuthorityModule,
  etcZoneAssetsModule,
  worldsModule,
  worldRendererModule,
  characterMeshFormatModule,
  clientMapFormatModule,
  sceneGroundingQaModule,
  sceneGroundingAttributionQaModule,
  gameDataModule,
  patrolNodesModule,
  terrainModule,
  terrainHeightModule,
  clientTerrainModule,
] = await Promise.all([
  import(modulePath('public/etc-zone-identity.js')),
  import(modulePath('src/map-zone-authority.js')),
  import(modulePath('src/etc-zone-assets.js')),
  import(modulePath('src/worlds.js')),
  import(modulePath('public/world-renderer.js')),
  import(modulePath('public/character-mesh-format.js')),
  import(modulePath('src/client-map-format.js')),
  import(modulePath('src/scene-grounding-qa.js')),
  import(modulePath('src/scene-grounding-attribution-qa.js')),
  import(modulePath('src/game-data.js')),
  import(modulePath('src/patrol-nodes.js')),
  import(modulePath('src/terrain.js')),
  import(modulePath('src/terrain-height.js')),
  import(modulePath('src/client-terrain.js')),
]);

const roundArray = (values, digits = 6) => (
  Array.isArray(values) ? values.map((value) => round(value, digits)) : null
);
const compareZoneIds = (left, right) => (
  Number(left) - Number(right)
  || String(left).localeCompare(String(right), 'en')
);
const readPinnedJson = (logicalPath) => JSON.parse(
  fs.readFileSync(path.join(repoRoot, logicalPath), 'utf8'),
);
const readPinnedBuffer = (logicalPath) => fs.readFileSync(
  path.join(repoRoot, logicalPath),
);
const frozenBuffer = (key) => readPinnedBuffer(frozenInputs[key].logicalPath);
const frozenJson = (key) => readPinnedJson(frozenInputs[key].logicalPath);
const supplementalText = (key) => readPinnedBuffer(
  supplementalInputs[key].logicalPath,
).toString('utf8');

const sourceAnchors = [
  {
    id: 'anchor.etcZoneActiveInteriors',
    sourceKey: 'etcZoneIdentity',
    ...sourceAnchor(
      'anchor.etcZoneActiveInteriors',
      'gayax-web/public/etc-zone-identity.js',
      'export const ETC_ZONE_ACTIVE_INTERIOR_IDS = Object.freeze([',
    ),
  },
  {
    id: 'anchor.activeZoneAuthority',
    sourceKey: 'mapZoneAuthority',
    ...sourceAnchor(
      'anchor.activeZoneAuthority',
      'gayax-web/src/map-zone-authority.js',
      'export const ACTIVE_ZONE_IDS = Object.freeze([',
    ),
  },
  {
    id: 'anchor.etcZoneManifestReader',
    sourceKey: 'etcZoneAssets',
    ...sourceAnchor(
      'anchor.etcZoneManifestReader',
      'gayax-web/src/etc-zone-assets.js',
      'export function getEtcZoneAssetManifest() {',
    ),
  },
  {
    id: 'anchor.worldsTobAudit',
    sourceKey: 'worlds',
    ...sourceAnchor(
      'anchor.worldsTobAudit',
      'gayax-web/src/worlds.js',
      'const INTERIOR_SCENE_TOB_AUDIT = Object.freeze({',
    ),
  },
  {
    id: 'anchor.rendererInteriorMatrix',
    sourceKey: 'worldRenderer',
    ...sourceAnchor(
      'anchor.rendererInteriorMatrix',
      'gayax-web/public/world-renderer.js',
      'export function buildInteriorSceneModelMatrix(',
    ),
  },
  {
    id: 'anchor.primitiveDecoder',
    sourceKey: 'characterMeshFormat',
    ...sourceAnchor(
      'anchor.primitiveDecoder',
      'gayax-web/public/character-mesh-format.js',
      'export function decodePrimitiveGeometry(primitive) {',
    ),
  },
  {
    id: 'anchor.tobParser',
    sourceKey: 'clientMapFormat',
    ...sourceAnchor(
      'anchor.tobParser',
      'gayax-web/src/client-map-format.js',
      'export function parseClientTob(buffer) {',
    ),
  },
  {
    id: 'anchor.npcGroundingAudit',
    sourceKey: 'sceneGroundingQa',
    ...sourceAnchor(
      'anchor.npcGroundingAudit',
      'gayax-web/src/scene-grounding-qa.js',
      'export function auditNpcGrounding({',
    ),
  },
  {
    id: 'anchor.spawnPolicyClassifier',
    sourceKey: 'sceneGroundingAttributionQa',
    ...sourceAnchor(
      'anchor.spawnPolicyClassifier',
      'gayax-web/src/scene-grounding-attribution-qa.js',
      'export function classifySpawnGroupPolicy(group, {',
    ),
  },
  {
    id: 'anchor.spawnGroupReader',
    sourceKey: 'gameData',
    ...sourceAnchor(
      'anchor.spawnGroupReader',
      'gayax-web/src/game-data.js',
      'export function listSpawnGroups(zoneId, limit = Number.POSITIVE_INFINITY) {',
    ),
  },
  {
    id: 'anchor.patrolReader',
    sourceKey: 'patrolNodes',
    ...sourceAnchor(
      'anchor.patrolReader',
      'gayax-web/src/patrol-nodes.js',
      'export function listPatrolNodes(zoneId, patrolPathId) {',
    ),
  },
  {
    id: 'anchor.serverTerrainReader',
    sourceKey: 'terrain',
    ...sourceAnchor(
      'anchor.serverTerrainReader',
      'gayax-web/src/terrain.js',
      'export function getTerrain(zoneId) {',
    ),
  },
  {
    id: 'anchor.terrainSampler',
    sourceKey: 'terrainHeight',
    ...sourceAnchor(
      'anchor.terrainSampler',
      'gayax-web/src/terrain-height.js',
      'export function getTerrainHeightSampler(terrain) {',
    ),
  },
  {
    id: 'anchor.clientTerrainAlignment',
    sourceKey: 'clientTerrain',
    ...sourceAnchor(
      'anchor.clientTerrainAlignment',
      'gayax-web/src/client-terrain.js',
      'export function getAlignedClientTerrain(playableZoneId) {',
    ),
  },
].map((anchor) => ({
  ...anchor,
  passed: anchor.matches.length >= 1,
}));

assertEqual('workspace.sourceCount', Object.keys(workspaceSources).length, 14);
assertEqual('sourceAnchors.count', sourceAnchors.length, 14);
assertEqual(
  'sourceAnchors.allPassed',
  sourceAnchors.every((anchor) => anchor.passed === true),
  true,
);

const EXPECTED_CANONICAL_SCENE_IDS = Object.freeze([
  '120', '121', '131', '220', '221', '222', '320', '321', '520',
]);
const EXPECTED_ACTIVE_INTERIOR_IDS = Object.freeze([
  '120', '121', '122', '131', '220', '221', '222',
  '320', '321', '322', '520',
]);
const EXPECTED_ACTIVE_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '520', '599',
]);
const MAPPED_BASELINE_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
const EXPECTED_ALIASES = Object.freeze({ 122: '222', 322: '222' });
const EXPECTED_SHADOW_IDS = Object.freeze(['420']);
const EXPECTED_INDOR_ROW_IDS = Object.freeze([
  '121', '131', '122', '221', '220', '320', '222', '321', '322', '420',
]);
const EXPECTED_CANONICAL_RESOURCE_ROWS = Object.freeze({
  120: {
    primitives: 62,
    vertices: 21_012,
    triangles: 20_127,
    referencedTextures: 15,
    usedTextures: 13,
  },
  121: {
    primitives: 3_189,
    vertices: 220_398,
    triangles: 112_087,
    referencedTextures: 39,
    usedTextures: 39,
  },
  131: {
    primitives: 6_673,
    vertices: 434_131,
    triangles: 221_127,
    referencedTextures: 34,
    usedTextures: 34,
  },
  220: {
    primitives: 559,
    vertices: 94_629,
    triangles: 182_625,
    referencedTextures: 53,
    usedTextures: 51,
  },
  221: {
    primitives: 517,
    vertices: 77_735,
    triangles: 35_900,
    referencedTextures: 13,
    usedTextures: 13,
  },
  222: {
    primitives: 113,
    vertices: 13_537,
    triangles: 12_120,
    referencedTextures: 7,
    usedTextures: 6,
  },
  320: {
    primitives: 231,
    vertices: 58_877,
    triangles: 54_976,
    referencedTextures: 6,
    usedTextures: 5,
  },
  321: {
    primitives: 509,
    vertices: 112_165,
    triangles: 76_764,
    referencedTextures: 2,
    usedTextures: 2,
  },
  520: {
    primitives: 147,
    vertices: 16_274,
    triangles: 11_480,
    referencedTextures: 11,
    usedTextures: 9,
  },
});

assertJsonEqual(
  'identity.canonicalSceneIds',
  [...etcZoneIdentityModule.ETC_ZONE_CANONICAL_SCENE_IDS],
  EXPECTED_CANONICAL_SCENE_IDS,
);
assertJsonEqual(
  'identity.activeInteriorIds',
  [...etcZoneIdentityModule.ETC_ZONE_ACTIVE_INTERIOR_IDS],
  EXPECTED_ACTIVE_INTERIOR_IDS,
);
assertJsonEqual(
  'identity.aliasSceneIds',
  { ...etcZoneIdentityModule.ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID },
  EXPECTED_ALIASES,
);
assertJsonEqual(
  'identity.shadowIds',
  [...etcZoneIdentityModule.ETC_ZONE_SERVER_ONLY_SHADOW_IDS],
  EXPECTED_SHADOW_IDS,
);
for (const [logicalZoneId, assetZoneId] of Object.entries(EXPECTED_ALIASES)) {
  const identity = etcZoneIdentityModule.getEtcZoneSceneIdentity(logicalZoneId);
  assertJsonEqual(
    `identity.alias.${logicalZoneId}`,
    {
      logicalZoneId: identity?.logicalZoneId,
      assetZoneId: identity?.assetZoneId,
      isAlias: identity?.isAlias,
    },
    { logicalZoneId, assetZoneId, isAlias: true },
  );
  assertEqual(
    `identity.alias.${logicalZoneId}.directSceneAbsent`,
    etcZoneAssetsModule.getEtcZoneScene(logicalZoneId),
    null,
  );
}
assertEqual(
  'identity.shadow420.absent',
  etcZoneIdentityModule.getEtcZoneSceneIdentity('420'),
  null,
);

assertJsonEqual(
  'authority.activeZoneIds',
  mapZoneAuthorityModule.ACTIVE_ZONE_IDS.map(String),
  EXPECTED_ACTIVE_ZONE_IDS,
);
const authorityModel = mapZoneAuthorityModule.getZoneAuthorityModel();
const activeAuthorityRows = authorityModel.zones.filter((row) => (
  mapZoneAuthorityModule.ACTIVE_ZONE_IDS.includes(Number(row.zoneId))
));
assertEqual('authority.activeRows', activeAuthorityRows.length, 17);
assertEqual(
  'authority.overlay420.shadow',
  authorityModel.overlays?.zone420?.shadowRecord?.recordKind,
  'shadow',
);
assertEqual(
  'authority.overlay420.excluded',
  mapZoneAuthorityModule.ACTIVE_ZONE_IDS.includes(420),
  false,
);

const etcZoneManifest = etcZoneAssetsModule.getEtcZoneAssetManifest();
const etcZoneSummary = etcZoneAssetsModule.etcZoneAssetSummary();
assertEqual('assets.manifest.status', etcZoneManifest.status, 'ready');
assertEqual('assets.manifest.schema', etcZoneManifest.schema, 1);
assertJsonEqual(
  'assets.summary.identity.canonical',
  etcZoneSummary.identity.canonicalSceneIds,
  EXPECTED_CANONICAL_SCENE_IDS,
);
assertJsonEqual(
  'assets.summary.identity.activeInteriors',
  etcZoneSummary.identity.activeInteriorIds,
  EXPECTED_ACTIVE_INTERIOR_IDS,
);
assertJsonEqual(
  'assets.summary.identity.aliases',
  etcZoneSummary.identity.aliasSceneIds,
  EXPECTED_ALIASES,
);
assertJsonEqual(
  'assets.summary.identity.shadows',
  etcZoneSummary.identity.serverOnlyShadowIds,
  EXPECTED_SHADOW_IDS,
);
assertEqual(
  'assets.summary.canonicalTotals',
  canonicalJson({
    zones: etcZoneManifest.summary.zones,
    primitives: etcZoneManifest.summary.primitives,
    vertices: etcZoneManifest.summary.vertexCount,
    triangles: etcZoneManifest.summary.triangleCount,
    referencedTextures: etcZoneManifest.summary.referencedSourceTextures,
    usedTextures: etcZoneManifest.summary.textures,
    runtimeTextures: etcZoneManifest.summary.runtimeTextures,
    nifs: etcZoneManifest.summary.archivedNifs,
    raws: etcZoneManifest.summary.archivedRaws,
  }),
  canonicalJson({
    zones: 9,
    primitives: 12_000,
    vertices: 1_048_758,
    triangles: 727_206,
    referencedTextures: 180,
    usedTextures: 180,
    runtimeTextures: 180,
    nifs: 11,
    raws: 8,
  }),
);

const BRIDGE_TOKEN_PATTERN = /bridge|titanbridge|viaduct|aqueduct|trestle|桥/iu;
const bridgeTokenMatches = [];
function scanBridgeTokens(value, contextPath, output) {
  if (typeof value === 'string') {
    if (BRIDGE_TOKEN_PATTERN.test(value)) {
      output.push({ path: contextPath, match: value.slice(0, 240) });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      scanBridgeTokens(value[index], `${contextPath}[${index}]`, output);
    }
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (BRIDGE_TOKEN_PATTERN.test(key)) {
      output.push({ path: contextPath, match: key });
    }
    scanBridgeTokens(child, `${contextPath}.${key}`, output);
  }
}

const canonicalResources = {};
const modelPositionsByZone = new Map();
let decodedPrimitiveCount = 0;
let decodedVertexCount = 0;
let decodedTriangleCount = 0;
for (const zoneId of EXPECTED_CANONICAL_SCENE_IDS) {
  const expected = EXPECTED_CANONICAL_RESOURCE_ROWS[zoneId];
  const zoneEntry = etcZoneManifest.zones.find(
    (entry) => entry.zoneId === zoneId,
  );
  check(`resources.${zoneId}.zoneEntry`, Boolean(zoneEntry), zoneId);
  const modelPath = frozenInputs[`modelZ${zoneId}`].logicalPath;
  const model = frozenJson(`modelZ${zoneId}`);
  scanBridgeTokens(model, modelPath, bridgeTokenMatches);

  const primitives = (model.lods ?? []).flatMap(
    (lod, lodIndex) => lod.primitives.map((primitive) => ({
      lodIndex,
      primitive,
    })),
  );
  let vertexCount = 0;
  let triangleCount = 0;
  let positionsByteCount = 0;
  for (const entry of primitives) {
    const geometry = characterMeshFormatModule.decodePrimitiveGeometry(
      entry.primitive,
    );
    const primitiveVertices = geometry.positions.length / 3;
    check(
      `resources.${zoneId}.${entry.primitive.id}.positionMultiple`,
      geometry.positions.length % 3 === 0,
      String(geometry.positions.length),
    );
    check(
      `resources.${zoneId}.${entry.primitive.id}.normalsLength`,
      geometry.normals.length === geometry.positions.length,
      `${geometry.normals.length}/${geometry.positions.length}`,
    );
    check(
      `resources.${zoneId}.${entry.primitive.id}.uvLength`,
      geometry.uvs.length === primitiveVertices * 2,
      `${geometry.uvs.length}/${primitiveVertices * 2}`,
    );
    check(
      `resources.${zoneId}.${entry.primitive.id}.indexMultiple`,
      geometry.indices.length % 3 === 0,
      String(geometry.indices.length),
    );
    for (const index of geometry.indices) {
      if (index >= primitiveVertices) {
        check(
          `resources.${zoneId}.${entry.primitive.id}.indexBounds`,
          false,
          `${index}/${primitiveVertices}`,
        );
      }
    }
    vertexCount += primitiveVertices;
    triangleCount += geometry.indices.length / 3;
    positionsByteCount += geometry.positions.byteLength;
  }
  const combinedPositions = new Float32Array(vertexCount * 3);
  let writeOffset = 0;
  for (const entry of primitives) {
    const geometry = characterMeshFormatModule.decodePrimitiveGeometry(
      entry.primitive,
    );
    combinedPositions.set(geometry.positions, writeOffset);
    writeOffset += geometry.positions.length;
  }
  assertEqual(
    `resources.${zoneId}.primitiveCount`,
    primitives.length,
    expected.primitives,
  );
  assertEqual(
    `resources.${zoneId}.vertexCount`,
    vertexCount,
    expected.vertices,
  );
  assertEqual(
    `resources.${zoneId}.triangleCount`,
    triangleCount,
    expected.triangles,
  );
  assertEqual(
    `resources.${zoneId}.modelSummary`,
    canonicalJson({
      primitiveCount: model.summary.primitiveCount,
      vertexCount: model.summary.vertexCount,
      triangleCount: model.summary.triangleCount,
      referenced: model.summary.referencedSourceTextureCount,
      used: model.summary.usedTextureCount,
    }),
    canonicalJson({
      primitiveCount: expected.primitives,
      vertexCount: expected.vertices,
      triangleCount: expected.triangles,
      referenced: expected.referencedTextures,
      used: expected.usedTextures,
    }),
  );
  assertJsonEqual(
    `resources.${zoneId}.metadataSummary`,
    {
      primitives: zoneEntry.summary.primitiveCount,
      vertices: zoneEntry.summary.vertexCount,
      triangles: zoneEntry.summary.triangleCount,
      referenced: zoneEntry.summary.referencedSourceTextureCount,
      used: zoneEntry.summary.usedTextureCount,
    },
    {
      primitives: expected.primitives,
      vertices: expected.vertices,
      triangles: expected.triangles,
      referenced: expected.referencedTextures,
      used: expected.usedTextures,
    },
  );
  assertJsonEqual(
    `resources.${zoneId}.bounds`,
    roundArray(zoneEntry.bounds.min, 6),
    roundArray(model.bounds.min, 6),
  );
  assertJsonEqual(
    `resources.${zoneId}.boundsMax`,
    roundArray(zoneEntry.bounds.max, 6),
    roundArray(model.bounds.max, 6),
  );
  const modelTextureFiles = (model.textures ?? []).map(
    (texture) => texture.fileName,
  );
  assertJsonEqual(
    `resources.${zoneId}.referencedTextureFiles`,
    [...modelTextureFiles].sort(),
    [...zoneEntry.textureFiles].sort(),
  );
  assertJsonEqual(
    `resources.${zoneId}.sourceUsedTextureFiles`,
    [...(model.source?.usedTextureFiles ?? [])].sort(),
    [...zoneEntry.usedTextureFiles].sort(),
  );

  const nif = etcZoneAssetsModule.getEtcZoneNif(zoneId);
  check(`resources.${zoneId}.nifAccessor`, Boolean(nif), zoneId);
  assertEqual(
    `resources.${zoneId}.nifBytes`,
    nif.bytes,
    frozenInputs[`nifZ${zoneId}`].bytes,
  );
  const sceneAsset = etcZoneAssetsModule.getEtcZoneScene(zoneId);
  check(`resources.${zoneId}.sceneAccessor`, Boolean(sceneAsset), zoneId);
  const raw = etcZoneAssetsModule.getEtcZoneRaw(`v${zoneId}.raw`);
  if (zoneId === '120') {
    assertEqual('resources.120.rawAbsent', raw, null);
  } else {
    check(`resources.${zoneId}.rawAccessor`, Boolean(raw), zoneId);
    assertEqual(
      `resources.${zoneId}.rawBytes`,
      raw.bytes,
      frozenInputs[`rawV${zoneId}`].bytes,
    );
  }

  decodedPrimitiveCount += primitives.length;
  decodedVertexCount += vertexCount;
  decodedTriangleCount += triangleCount;
  modelPositionsByZone.set(zoneId, combinedPositions);
  canonicalResources[zoneId] = {
    zoneId,
    assetZoneId: zoneId,
    label: zoneEntry.label,
    sourceEntryName: zoneEntry.sourceEntryName,
    meshSource: zoneEntry.meshSource,
    animationStatus: zoneEntry.animationStatus,
    rawStatus: zoneEntry.rawStatus,
    rawPresent: raw !== null,
    rawBytes: raw?.bytes ?? null,
    rawSha256: raw?.sha256 ?? null,
    nifBytes: nif.bytes,
    nifSha256: nif.sha256,
    modelBytes: model.summary ? frozenInputs[`modelZ${zoneId}`].bytes : null,
    modelSha256: frozenInputs[`modelZ${zoneId}`].sha256,
    primitiveCount: primitives.length,
    vertexCount,
    triangleCount,
    decodedPositionBytes: positionsByteCount,
    referencedSourceTextureCount: expected.referencedTextures,
    usedTextureCount: expected.usedTextures,
    runtimeTextureCount: expected.referencedTextures,
    textureFiles: [...zoneEntry.usedTextureFiles],
    sourceTextureFiles: [...zoneEntry.textureFiles],
    bounds: {
      min: roundArray(zoneEntry.bounds.min, 6),
      max: roundArray(zoneEntry.bounds.max, 6),
      size: roundArray(zoneEntry.bounds.size, 6),
    },
    conversion: {
      sourceShapes: model.conversion?.sourceShapes ?? null,
      sourceVertices: model.conversion?.rawVertices ?? null,
      sourceTriangles: model.conversion?.rawTriangles ?? null,
      skippedShapes: model.conversion?.skippedShapes ?? null,
      skippedShapeReasons: model.conversion?.skippedShapeReasons ?? null,
    },
    coordinateSystem: model.coordinateSystem,
    missingOriginalPngTextures: [
      ...(zoneEntry.missingOriginalPngTextures ?? []),
    ],
    evidence: {
      grade: 'A',
      source: 'pinned-etc-zone-metadata-and-model-json',
    },
  };
}
assertEqual('resources.decodedPrimitives', decodedPrimitiveCount, 12_000);
assertEqual('resources.decodedVertices', decodedVertexCount, 1_048_758);
assertEqual('resources.decodedTriangles', decodedTriangleCount, 727_206);
assertEqual('bridgeScan.matchCount', bridgeTokenMatches.length, 0);
assertEqual(
  'resources.auxiliaryV220',
  etcZoneAssetsModule.getEtcZoneAuxiliaryNif('v220.nif')?.bytes,
  frozenInputs.auxiliaryNifV220.bytes,
);
assertEqual(
  'resources.auxiliaryV520',
  etcZoneAssetsModule.getEtcZoneAuxiliaryNif('v520.nif')?.bytes,
  frozenInputs.auxiliaryNifV520.bytes,
);
assertJsonEqual(
  'resources.auxiliaryNames',
  [...etcZoneIdentityModule.ETC_ZONE_AUXILIARY_NIF_NAMES],
  ['v220.nif', 'v520.nif'],
);
assertJsonEqual(
  'resources.rawNames',
  [...etcZoneIdentityModule.ETC_ZONE_RAW_NAMES],
  [
    'v121.raw', 'v131.raw', 'v220.raw', 'v221.raw',
    'v222.raw', 'v320.raw', 'v321.raw', 'v520.raw',
  ],
);

const e142ZoneMatrix = frozenJson('e142ZoneMatrix');
const e142EnvironmentMatrix = frozenJson('e142EnvironmentMatrix');
const e142Evidence = frozenJson('e142Evidence');
const w023Report = frozenJson('w023ReportJson');
const e131InteriorWiring = frozenJson('e131InteriorWiring');
const e131SceneTransform = frozenJson('e131SceneTransform');
const e88TobType4Join = readPinnedJson(
  supplementalInputs.e88TobType4Join.logicalPath,
);

assertEqual('prior.e142.zoneCount', e142ZoneMatrix.zones.length, 17);
assertEqual(
  'prior.e142.mismatchSplit',
  canonicalJson({
    webTransformDrift:
      e142EnvironmentMatrix.environmentMismatch.classifications[
        'web-transform-drift'
      ],
    sourceGeometryDesign:
      e142EnvironmentMatrix.environmentMismatch.classifications[
        'source-geometry-design'
      ],
    unknown:
      e142EnvironmentMatrix.environmentMismatch.classifications.unknown,
    total:
      e142EnvironmentMatrix.environmentMismatch.classifications[
        'web-transform-drift'
      ]
      + e142EnvironmentMatrix.environmentMismatch.classifications[
        'source-geometry-design'
      ]
      + e142EnvironmentMatrix.environmentMismatch.classifications.unknown,
  }),
  canonicalJson({
    webTransformDrift: 3_675,
    sourceGeometryDesign: 883,
    unknown: 0,
    total: 4_558,
  }),
);
const e142RowById = new Map(
  e142ZoneMatrix.zones.map((row) => [row.zoneId, row]),
);
const expectedMappedCounts = Object.freeze({
  199: { checked: 4_475, bridge: 17, mismatch: 1_017, overlap: 143 },
  299: { checked: 3_758, bridge: 15, mismatch: 920, overlap: 214 },
  399: { checked: 1_612, bridge: 9, mismatch: 759, overlap: 68 },
  410: { checked: 30, bridge: 0, mismatch: 8, overlap: 6 },
  499: { checked: 2_474, bridge: 8, mismatch: 1_632, overlap: 88 },
  599: { checked: 524, bridge: 3, mismatch: 222, overlap: 90 },
});
for (const zoneId of MAPPED_BASELINE_ZONE_IDS) {
  const row = e142RowById.get(zoneId);
  const expected = expectedMappedCounts[zoneId];
  check(`prior.e142.row.${zoneId}`, Boolean(row), zoneId);
  assertJsonEqual(
    `prior.e142.counts.${zoneId}`,
    {
      checked: row.counts.checked,
      bridge: row.counts.bridgeRelated,
      mismatch: row.counts.groundingMismatch,
      overlap: row.counts.boundsOverlap,
    },
    expected,
  );
}

assertJsonEqual(
  'prior.e131.historicalWiredIds',
  e131InteriorWiring.summary.wiredSceneIds,
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'prior.e131.historicalPendingIds',
  e131InteriorWiring.summary.activeMainScenePendingIds,
  ['121', '131', '221', '222', '321'],
);
assertJsonEqual(
  'prior.e131.aliasConsumerIds',
  e131InteriorWiring.summary.aliasConsumerZoneIds,
  ['122', '322'],
);
assertJsonEqual(
  'prior.e131.indoorMissingIds',
  e131InteriorWiring.summary.mainSceneNifsWithoutIndoorRow,
  ['120', '520'],
);
assertEqual(
  'prior.e131.transform.contractPresent',
  Boolean(e131SceneTransform.r16InteriorWiringContract),
  true,
);

const indoorText = frozenBuffer('indoorTable').toString('utf8');
const indoorRows = indoorText
  .split(/\r?\n/u)
  .map((line, lineIndex) => ({
    lineNumber: lineIndex + 1,
    raw: line.trim(),
  }))
  .filter((entry) => entry.raw.length > 0)
  .map((entry) => {
    const fields = entry.raw.split(/\s+/u);
    return {
      lineNumber: entry.lineNumber,
      rawFields: fields,
      zoneId: fields[0],
      minX: Number(fields[1]),
      minY: Number(fields[2]),
      maxX: Number(fields[3]),
      maxY: Number(fields[4]),
      sixthField: Number(fields[5]),
    };
  });
assertEqual('indoor.rowCount', indoorRows.length, 10);
assertJsonEqual(
  'indoor.ids',
  indoorRows.map((row) => row.zoneId),
  EXPECTED_INDOR_ROW_IDS,
);
assertJsonEqual(
  'indoor.missingActiveInteriors',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => !indoorRows.some((row) => row.zoneId === zoneId),
  ),
  ['120', '520'],
);
assertEqual(
  'indoor.includesShadow420',
  indoorRows.some((row) => row.zoneId === '420'),
  true,
);

const clientTerrainIds = clientTerrainModule.listClientTerrain()
  .map((entry) => String(entry.id))
  .sort(compareZoneIds);
assertJsonEqual(
  'clientTerrain.registeredIds',
  clientTerrainIds,
  ['100', '410'],
);
assertJsonEqual(
  'clientTerrain.activeInteriorsAbsent',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => clientTerrainModule.getAlignedClientTerrain(zoneId) !== null,
  ),
  [],
);

const activeInteriorWorlds = {};
const activeInteriorWorldRows = [];
for (const zoneId of EXPECTED_ACTIVE_INTERIOR_IDS) {
  const identity = etcZoneIdentityModule.getEtcZoneSceneIdentity(zoneId);
  const assetZoneId = identity.assetZoneId;
  const world = worldsModule.WORLDS.get(zoneId);
  check(`world.${zoneId}.exists`, Boolean(world), zoneId);
  const scene = world.interiorScene;
  check(`world.${zoneId}.interiorScene`, Boolean(scene), zoneId);
  assertEqual(`world.${zoneId}.logicalZoneId`, scene.logicalZoneId, zoneId);
  assertEqual(`world.${zoneId}.assetZoneId`, scene.assetZoneId, assetZoneId);
  assertEqual(`world.${zoneId}.modelId`, scene.modelId, `z${assetZoneId}`);
  assertEqual(
    `world.${zoneId}.sourceEntryName`,
    scene.sourceEntryName,
    identity.sourceEntryName,
  );
  assertEqual(
    `world.${zoneId}.placementSource`,
    scene.placementSource,
    'web-replica-presentation-fit',
  );
  assertEqual(
    `world.${zoneId}.precision`,
    scene.precision,
    'B-inferred/presentation-only',
  );
  assertEqual(
    `world.${zoneId}.authoritativeCollision`,
    scene.authoritativeCollision,
    false,
  );

  const serverBounds = world.original.server.bounds;
  const serverOrigin = world.original.server.origin;
  const recomputedTransform = worldsModule.buildInteriorSceneTransform({
    bounds: canonicalResources[assetZoneId].bounds,
    server: world.original.server,
    worldWidth: world.width,
    worldHeight: world.height,
  });
  assertJsonEqual(
    `world.${zoneId}.transform.policy`,
    {
      scale: scene.transform.scale,
      axisSigns: scene.transform.axisSigns,
      reflectionAxis: scene.transform.reflectionAxis,
      determinantSign: scene.transform.determinantSign,
      yawRadians: scene.transform.yawRadians,
      translation: scene.transform.translation,
      sourceToWorldRatio: scene.transform.sourceToWorldRatio,
    },
    {
      scale: 0.05,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
      translation: {
        x: -serverBounds.minX,
        y: -serverOrigin.z,
        z: -serverBounds.minY,
      },
      sourceToWorldRatio: 20,
    },
  );
  assertJsonEqual(
    `world.${zoneId}.transform.recomputedTranslation`,
    roundArray([
      recomputedTransform.translation.x,
      recomputedTransform.translation.y,
      recomputedTransform.translation.z,
    ], 6),
    roundArray([
      scene.transform.translation.x,
      scene.transform.translation.y,
      scene.transform.translation.z,
    ], 6),
  );
  assertJsonEqual(
    `world.${zoneId}.mappedBounds`,
    {
      min: roundArray(scene.mappedBounds.min, 6),
      max: roundArray(scene.mappedBounds.max, 6),
    },
    {
      min: roundArray(recomputedTransform.mappedBounds.min, 6),
      max: roundArray(recomputedTransform.mappedBounds.max, 6),
    },
  );
  assertJsonEqual(
    `world.${zoneId}.boundsOverflow`,
    {
      minX: round(scene.boundsOverflow.minX, 6),
      maxX: round(scene.boundsOverflow.maxX, 6),
      minZ: round(scene.boundsOverflow.minZ, 6),
      maxZ: round(scene.boundsOverflow.maxZ, 6),
    },
    zoneId === '120'
      ? {
        minX: 33.1875,
        maxX: 13.940039,
        minZ: 723.6395,
        maxZ: 0,
      }
      : { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  );
  const placement = worldRendererModule.resolveInteriorScenePlacement(scene);
  check(`world.${zoneId}.placement`, Boolean(placement), zoneId);
  assertEqual(`world.${zoneId}.placement.zoneId`, placement.zoneId, assetZoneId);
  assertEqual(
    `world.${zoneId}.placement.logicalZoneId`,
    placement.logicalZoneId,
    zoneId,
  );
  assertEqual(
    `world.${zoneId}.placement.authoritativeCollision`,
    placement.authoritativeCollision,
    false,
  );
  const matrixResult = worldRendererModule.buildInteriorSceneModelMatrix(scene);
  const matrix = Array.from(matrixResult.matrix);
  assertApprox(`world.${zoneId}.matrix.xx`, matrix[0], 0.05, 1e-8);
  assertApprox(`world.${zoneId}.matrix.yy`, matrix[5], 0.05, 1e-8);
  assertApprox(`world.${zoneId}.matrix.zz`, matrix[10], -0.05, 1e-8);
  assertApprox(
    `world.${zoneId}.matrix.tx`,
    matrix[12],
    -serverBounds.minX,
    1e-3,
  );
  assertApprox(
    `world.${zoneId}.matrix.ty`,
    matrix[13],
    -serverOrigin.z,
    1e-3,
  );
  assertApprox(
    `world.${zoneId}.matrix.tz`,
    matrix[14],
    -serverBounds.minY,
    1e-3,
  );

  const terrain = terrainModule.getTerrain(zoneId);
  assertEqual(
    `world.${zoneId}.clientTerrainAbsent`,
    world.clientTerrain,
    null,
  );
  assertEqual(
    `world.${zoneId}.terrainState`,
    Boolean(terrain),
    !['120', '220', '320', '520'].includes(zoneId),
  );
  assertEqual(
    `world.${zoneId}.sceneSummary`,
    canonicalJson({
      primitives: scene.primitiveCount,
      vertices: scene.vertexCount,
      triangles: scene.triangleCount,
      textureFiles: scene.textureFiles.length,
    }),
    canonicalJson({
      primitives: canonicalResources[assetZoneId].primitiveCount,
      vertices: canonicalResources[assetZoneId].vertexCount,
      triangles: canonicalResources[assetZoneId].triangleCount,
      textureFiles: canonicalResources[assetZoneId].usedTextureCount,
    }),
  );

  const row = {
    zoneId,
    logicalZoneId: zoneId,
    assetZoneId,
    isAlias: identity.isAlias,
    modelId: scene.modelId,
    modelUrl: scene.modelUrl,
    placementSource: scene.placementSource,
    precision: scene.precision,
    authoritativeCollision: scene.authoritativeCollision,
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
    playableBounds: {
      x: [0, world.width],
      z: [0, world.height],
    },
    transform: {
      scale: scene.transform.scale,
      sourceToWorldRatio: scene.transform.sourceToWorldRatio,
      axisSigns: scene.transform.axisSigns,
      reflectionAxis: scene.transform.reflectionAxis,
      determinantSign: scene.transform.determinantSign,
      yawRadians: scene.transform.yawRadians,
      translation: scene.transform.translation,
      sourceOrigin: scene.transform.sourceOrigin,
      sourceOriginWorld: scene.transform.sourceOriginWorld,
    },
    mappedBounds: {
      min: roundArray(scene.mappedBounds.min, 6),
      max: roundArray(scene.mappedBounds.max, 6),
      size: roundArray(scene.mappedBounds.size, 6),
    },
    boundsOverflow: {
      minX: round(scene.boundsOverflow.minX, 6),
      maxX: round(scene.boundsOverflow.maxX, 6),
      minZ: round(scene.boundsOverflow.minZ, 6),
      maxZ: round(scene.boundsOverflow.maxZ, 6),
    },
    modelMatrix: roundArray(matrix, 6),
    serverTerrainPresent: terrain !== null,
    serverTerrain: terrain
      ? {
        id: terrain.id,
        source: terrain.source,
        width: terrain.width,
        height: terrain.height,
        mapWidth: terrain.mapWidth,
        mapHeight: terrain.mapHeight,
        tileWorldSize: terrain.tileWorldSize,
      }
      : null,
    clientTerrainPresent: false,
    clientTerrain: null,
    interiorSceneEvidence: {
      tobAlignment: scene.evidence.tobAlignment,
      sourceOriginMappingError: scene.evidence.sourceOriginMappingError,
      collidesWithMovement: scene.evidence.collidesWithMovement,
    },
  };
  activeInteriorWorldRows.push(row);
  activeInteriorWorlds[zoneId] = row;
}

const overflowNonZeroZones = activeInteriorWorldRows
  .filter((row) => Object.values(row.boundsOverflow).some((value) => value !== 0))
  .map((row) => row.zoneId);
assertJsonEqual('worlds.overflowZones', overflowNonZeroZones, ['120']);

const activeInteriorResourceTotals = {
  routeCount: EXPECTED_ACTIVE_INTERIOR_IDS.length,
  canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
  aliasRouteCount: Object.keys(EXPECTED_ALIASES).length,
  primitives: activeInteriorWorldRows.reduce(
    (sum, row) => sum + canonicalResources[row.assetZoneId].primitiveCount,
    0,
  ),
  vertices: activeInteriorWorldRows.reduce(
    (sum, row) => sum + canonicalResources[row.assetZoneId].vertexCount,
    0,
  ),
  triangles: activeInteriorWorldRows.reduce(
    (sum, row) => sum + canonicalResources[row.assetZoneId].triangleCount,
    0,
  ),
  textures: activeInteriorWorldRows.reduce(
    (sum, row) => sum + canonicalResources[row.assetZoneId].usedTextureCount,
    0,
  ),
};
assertJsonEqual(
  'resources.activeInteriorRouteTotals',
  activeInteriorResourceTotals,
  {
    routeCount: 11,
    canonicalSceneCount: 9,
    aliasRouteCount: 2,
    primitives: 12_226,
    vertices: 1_075_832,
    triangles: 751_446,
    textures: 184,
  },
);
assertJsonEqual(
  'resources.serverTerrainPresence',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => activeInteriorWorlds[zoneId].serverTerrainPresent,
  ),
  ['121', '122', '131', '221', '222', '321', '322'],
);
assertJsonEqual(
  'resources.serverTerrainMissing',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => !activeInteriorWorlds[zoneId].serverTerrainPresent,
  ),
  ['120', '220', '320', '520'],
);

const KNOWN_TOB_TYPES = new Set(
  clientMapFormatModule.CLIENT_TOB_KNOWN_OBJECT_TYPES,
);
assertJsonEqual(
  'tob.knownTypeList',
  [...clientMapFormatModule.CLIENT_TOB_KNOWN_OBJECT_TYPES],
  [0, 1, 2, 3, 4, 6, 7],
);
const EXPECTED_LAYOUT_COUNTS = Object.freeze({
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
const EXPECTED_VALID_LAYOUT_COUNTS = Object.freeze({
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
const EXPECTED_INVALID_TOB_RECORDS = Object.freeze([
  { zoneId: '120', index: 0, type: 2, id: 26 },
  { zoneId: '121', index: 0, type: 3, id: 248 },
  { zoneId: '221', index: 0, type: 3, id: 204 },
  { zoneId: '320', index: 0, type: 3, id: 251 },
  { zoneId: '321', index: 0, type: 4, id: 69 },
]);
const EXPECTED_ELEVATION_STATS = Object.freeze({
  120: {
    pre: { median: 360.21000976562505, max: 762.4855453491211, above10: 356 },
    rendered: {
      median: 364.21582031250006,
      max: 722.4855453491211,
      above10: 399,
    },
  },
  121: {
    pre: { median: 34.07886352539062, max: 145.78345947265626, above10: 123 },
    rendered: {
      median: 34.07886352539062,
      max: 145.78345947265626,
      above10: 123,
    },
  },
  220: {
    pre: { median: 2.9873291015624943, max: 40.88796386718752, above10: 3 },
    rendered: {
      median: 244.26132812499998,
      max: 250.8978271484375,
      above10: 98,
    },
  },
  221: {
    pre: { median: 32.1759033203125, max: 225.8458251953125, above10: 47 },
    rendered: {
      median: 126.51152343749999,
      max: 327.8458251953125,
      above10: 69,
    },
  },
  320: {
    pre: { median: 152.24936523437498, max: 354.65559082031257, above10: 24 },
    rendered: {
      median: 195.25063476562502,
      max: 480.5453125,
      above10: 25,
    },
  },
  321: {
    pre: { median: 6.19482421875, max: 300.40126953125, above10: 68 },
    rendered: {
      median: 345.2607680664063,
      max: 628.7607680664063,
      above10: 151,
    },
  },
  520: {
    pre: { median: 38.630590820312534, max: 403.4500183105469, above10: 9 },
    rendered: {
      median: 472.2340576171875,
      max: 871.450018310547,
      above10: 12,
    },
  },
});
const EXPECTED_TERRAIN_ELEVATION_STATS = Object.freeze({
  121: { compared: 136, max: 420.3799987792969, above3: 120, above10: 112 },
  221: { compared: 69, max: 201.04150390625, above3: 27, above10: 24 },
  321: { compared: 151, max: 707.4, above3: 124, above10: 115 },
});

const tobAuditsByZone = {};
const validTobRecordsByZone = {};
const allType4LayoutRecords = [];
const invalidTobRecords = [];
let totalTobRecordCount = 0;
let totalLayoutRecordCount = 0;
let totalValidLayoutRecordCount = 0;
let totalUnknownTypeRecordCount = 0;

for (const zoneId of EXPECTED_CANONICAL_SCENE_IDS) {
  const buffer = frozenBuffer(`tobZ${zoneId}`);
  const parsedTob = clientMapFormatModule.parseClientTob(buffer);
  check(
    `tob.${zoneId}.recordsKind`,
    parsedTob.kind === 'records' && parsedTob.recordBytes === 32,
    `${parsedTob.kind}/${parsedTob.recordBytes}`,
  );
  const layoutRecords = parsedTob.records.filter(
    (record) => KNOWN_TOB_TYPES.has(record.type) && record.fields,
  );
  const unknownRecords = parsedTob.records.filter(
    (record) => !KNOWN_TOB_TYPES.has(record.type),
  );
  const finiteRecords = layoutRecords.filter((record) => (
    Number.isFinite(record.fields.clientWorldX)
    && Number.isFinite(record.fields.clientWorldY)
    && Math.abs(record.fields.clientWorldX) < 2_000_000
    && Math.abs(record.fields.clientWorldY) < 2_000_000
  ));
  assertEqual(
    `tob.${zoneId}.layoutRecordCount`,
    layoutRecords.length,
    EXPECTED_LAYOUT_COUNTS[zoneId],
  );
  assertEqual(
    `tob.${zoneId}.validLayoutRecordCount`,
    finiteRecords.length,
    EXPECTED_VALID_LAYOUT_COUNTS[zoneId],
  );
  assertEqual(
    `tob.${zoneId}.invalidCount`,
    layoutRecords.length - finiteRecords.length,
    EXPECTED_LAYOUT_COUNTS[zoneId] - EXPECTED_VALID_LAYOUT_COUNTS[zoneId],
  );
  for (const record of layoutRecords) {
    if (record.type === 4) {
      allType4LayoutRecords.push({ zoneId, record });
    }
  }
  for (const record of layoutRecords) {
    const fields = record.fields;
    if (
      Number.isFinite(fields.clientWorldX)
      && Number.isFinite(fields.clientWorldY)
      && Math.abs(fields.clientWorldX) < 2_000_000
      && Math.abs(fields.clientWorldY) < 2_000_000
    ) {
      continue;
    }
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
  }

  const worldRow = activeInteriorWorlds[zoneId];
  const bounds = worldRow.serverBounds;
  const origin = worldRow.serverOrigin;
  const positions = modelPositionsByZone.get(zoneId);
  const vertexCount = positions.length / 3;
  const nearestDistances = [];
  const preOriginElevationDeltas = [];
  const renderedWorldElevationDeltas = [];
  const terrainElevationDeltas = [];
  const validRecordRows = [];
  const terrain = terrainModule.getTerrain(zoneId);
  const terrainSampler = terrain
    ? terrainHeightModule.getTerrainHeightSampler(terrain)
    : null;

  for (const record of finiteRecords) {
    const fields = record.fields;
    const auditX = fields.clientWorldX * 0.05 - bounds.minX;
    const auditZ = fields.clientWorldY * 0.05 - bounds.minY;
    const renderedX = fields.clientWorldX * 0.05
      + worldRow.transform.translation.x;
    const renderedZ = fields.clientWorldY * 0.05
      + worldRow.transform.translation.z;
    let minimumSquared = Number.POSITIVE_INFINITY;
    let nearestVertexIndex = -1;
    for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex += 1) {
      const sourcePositionIndex = vertexIndex * 3;
      const vertexX = positions[sourcePositionIndex] * 0.05 - bounds.minX;
      const vertexZ = -positions[sourcePositionIndex + 2] * 0.05 - bounds.minY;
      const deltaX = vertexX - auditX;
      const deltaZ = vertexZ - auditZ;
      const squared = deltaX * deltaX + deltaZ * deltaZ;
      if (squared < minimumSquared) {
        minimumSquared = squared;
        nearestVertexIndex = vertexIndex;
      }
    }
    const nearestDistance = Math.sqrt(minimumSquared);
    const nearestSourceY = positions[nearestVertexIndex * 3 + 1];
    const sourceElevationWorld = fields.elevation * 0.05;
    const preOriginDelta = Math.abs(
      sourceElevationWorld - nearestSourceY * 0.05,
    );
    const renderedDelta = Math.abs(
      sourceElevationWorld - (nearestSourceY * 0.05 - origin.z),
    );
    nearestDistances.push(nearestDistance);
    preOriginElevationDeltas.push(preOriginDelta);
    renderedWorldElevationDeltas.push(renderedDelta);

    const radius = Math.abs(fields.boundExtent) * 0.05;
    const row = {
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
      auditX,
      auditZ,
      renderedX,
      renderedZ,
      radius,
      nearestVertexIndex,
      nearestDistance,
      nearestSourceY,
      sourceElevationWorld,
      preOriginElevationDelta: preOriginDelta,
      renderedWorldElevationDelta: renderedDelta,
    };
    validRecordRows.push(row);
    if (terrainSampler) {
      const sample = terrainSampler.sample(auditX, auditZ);
      if (sample && Number.isFinite(sample.z)) {
        terrainElevationDeltas.push(Math.abs(sourceElevationWorld - sample.z));
      }
    }
  }
  validTobRecordsByZone[zoneId] = validRecordRows;
  assertApprox(
    `tob.${zoneId}.auditXEqualsRenderedX`,
    validRecordRows.reduce(
      (sum, row) => sum + Math.abs(row.auditX - row.renderedX),
      0,
    ),
    0,
    1e-9,
  );
  assertApprox(
    `tob.${zoneId}.auditZEqualsRenderedZ`,
    validRecordRows.reduce(
      (sum, row) => sum + Math.abs(row.auditZ - row.renderedZ),
      0,
    ),
    0,
    1e-9,
  );

  const nearestSummary = numericSummary(nearestDistances, 12);
  const expectedAudit = worldRow.interiorSceneEvidence.tobAlignment;
  if (finiteRecords.length === 0) {
    assertEqual(
      `tob.${zoneId}.auditStatus`,
      expectedAudit.status,
      'no-known-layout-samples',
    );
    assertEqual(
      `tob.${zoneId}.nearestMedian`,
      nearestSummary.median,
      null,
    );
    assertEqual(`tob.${zoneId}.nearestMax`, nearestSummary.max, null);
  } else {
    assertApprox(
      `tob.${zoneId}.nearestMedian`,
      nearestSummary.median,
      expectedAudit.nearestRenderedVertexMedianWorldUnits,
      1e-11,
    );
    assertApprox(
      `tob.${zoneId}.nearestMax`,
      nearestSummary.max,
      expectedAudit.nearestRenderedVertexMaxWorldUnits,
      1e-11,
    );
    const expectedElevation = EXPECTED_ELEVATION_STATS[zoneId];
    const preSummary = numericSummary(preOriginElevationDeltas, 12);
    const renderedSummary = numericSummary(
      renderedWorldElevationDeltas,
      12,
    );
    assertApprox(
      `tob.${zoneId}.elevation.pre.median`,
      preSummary.median,
      expectedElevation.pre.median,
      1e-10,
    );
    assertApprox(
      `tob.${zoneId}.elevation.pre.max`,
      preSummary.max,
      expectedElevation.pre.max,
      1e-10,
    );
    assertEqual(
      `tob.${zoneId}.elevation.pre.above10`,
      preSummary.above10,
      expectedElevation.pre.above10,
    );
    assertApprox(
      `tob.${zoneId}.elevation.rendered.median`,
      renderedSummary.median,
      expectedElevation.rendered.median,
      1e-10,
    );
    assertApprox(
      `tob.${zoneId}.elevation.rendered.max`,
      renderedSummary.max,
      expectedElevation.rendered.max,
      1e-10,
    );
    assertEqual(
      `tob.${zoneId}.elevation.rendered.above10`,
      renderedSummary.above10,
      expectedElevation.rendered.above10,
    );
  }

  let terrainComparison;
  if (!terrainSampler) {
    assertEqual(
      `tob.${zoneId}.terrainComparisonNull`,
      terrainElevationDeltas.length,
      0,
    );
    terrainComparison = {
      available: false,
      status: 'blocked-server-terrain-missing',
      compared: null,
      blocker: 'server-terrain-missing',
      statistics: null,
    };
  } else if (terrainElevationDeltas.length === 0) {
    terrainComparison = {
      available: true,
      status: 'no-known-layout-samples',
      compared: 0,
      blocker: null,
      statistics: numericSummary([], 12),
    };
  } else {
    const expectedTerrain = EXPECTED_TERRAIN_ELEVATION_STATS[zoneId];
    const terrainSummary = numericSummary(terrainElevationDeltas, 12);
    assertEqual(
      `tob.${zoneId}.terrain.compared`,
      terrainSummary.count,
      expectedTerrain.compared,
    );
    assertApprox(
      `tob.${zoneId}.terrain.max`,
      terrainSummary.max,
      expectedTerrain.max,
      1e-9,
    );
    assertEqual(
      `tob.${zoneId}.terrain.above3`,
      terrainSummary.above3,
      expectedTerrain.above3,
    );
    assertEqual(
      `tob.${zoneId}.terrain.above10`,
      terrainSummary.above10,
      expectedTerrain.above10,
    );
    terrainComparison = {
      available: true,
      status: 'compared',
      compared: terrainSummary.count,
      blocker: null,
      statistics: terrainSummary,
    };
  }

  const typeCounts = {};
  for (const record of parsedTob.records) {
    typeCounts[String(record.type)] = (typeCounts[String(record.type)] ?? 0) + 1;
  }
  const layoutTypeCounts = {};
  for (const record of layoutRecords) {
    const key = String(record.type);
    layoutTypeCounts[key] = (layoutTypeCounts[key] ?? 0) + 1;
  }
  tobAuditsByZone[zoneId] = {
    zoneId,
    assetZoneId: zoneId,
    bytes: buffer.length,
    sha256: frozenInputs[`tobZ${zoneId}`].sha256,
    allRecordCount: parsedTob.records.length,
    unknownTypeRecordCount: unknownRecords.length,
    typeCounts: sortedObject(Object.entries(typeCounts)),
    knownLayoutTypeCounts: sortedObject(Object.entries(layoutTypeCounts)),
    layoutRecordCount: layoutRecords.length,
    finiteInBoundsRecordCount: finiteRecords.length,
    invalidCoordinateRecordCount:
      layoutRecords.length - finiteRecords.length,
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
    nearestRenderedVertex: {
      method:
        'horizontal Euclidean distance from source-audited TOB projection to decoded model vertices on rendered X/Z axes',
      modelVertexFormula:
        'worldX = position[0] * 0.05 - serverBounds.minX; '
        + 'worldZ = -position[2] * 0.05 - serverBounds.minY',
      tobFormula:
        'worldX = clientWorldX * 0.05 - serverBounds.minX; '
        + 'worldZ = clientWorldY * 0.05 - serverBounds.minY',
      statistics: nearestSummary,
      status: finiteRecords.length === 0
        ? 'no-known-layout-samples'
        : 'computed',
    },
    elevationDeltas: {
      preOrigin: {
        formula: 'abs(elevation * 0.05 - nearestSourceY * 0.05)',
        statistics: numericSummary(preOriginElevationDeltas, 12),
      },
      renderedWorld: {
        formula:
          'abs(elevation * 0.05 - (nearestSourceY * 0.05 - serverOrigin.z))',
        statistics: numericSummary(renderedWorldElevationDeltas, 12),
      },
    },
    knownElevationVersusServerTerrain: terrainComparison,
  };
  totalTobRecordCount += parsedTob.records.length;
  totalLayoutRecordCount += layoutRecords.length;
  totalValidLayoutRecordCount += finiteRecords.length;
  totalUnknownTypeRecordCount += unknownRecords.length;
}
modelPositionsByZone.clear();

assertEqual('tob.totalAllRecords', totalTobRecordCount, 1_183);
assertEqual('tob.totalKnownLayoutRecords', totalLayoutRecordCount, 904);
assertEqual('tob.totalValidLayoutRecords', totalValidLayoutRecordCount, 899);
assertEqual('tob.totalUnknownTypeRecords', totalUnknownTypeRecordCount, 279);
assertJsonEqual(
  'tob.invalidRecords',
  invalidTobRecords.map((row) => ({
    zoneId: row.zoneId,
    index: row.recordIndex,
    type: row.type,
    id: row.id,
  })),
  EXPECTED_INVALID_TOB_RECORDS,
);

const specialsText = supplementalText('specialsTable');
const specialsRows = specialsText
  .split(/\r?\n/u)
  .map((line, lineIndex) => ({
    lineNumber: lineIndex + 1,
    raw: line.trim(),
  }))
  .filter((entry) => entry.raw.length > 0 && !entry.raw.startsWith('#'))
  .map((entry) => {
    const fields = entry.raw.split(/\s+/u);
    return {
      lineNumber: entry.lineNumber,
      id: Number(fields[0]),
      fileName: fields[1],
      animationFlag: fields[2],
      languageFlag: fields[3] ?? null,
      fieldCount: fields.length,
      rawFields: fields,
    };
  });
const specialsById = new Map(specialsRows.map((row) => [row.id, row]));
assertEqual('specials.rowCount', specialsRows.length, 100);
assertEqual('specials.uniqueIds', specialsById.size, 100);
assertJsonEqual(
  'specials.contiguousIds',
  specialsRows.map((row) => row.id),
  Array.from({ length: 100 }, (_, index) => index),
);
assertEqual(
  'specials.fieldsValid',
  specialsRows.every((row) => (
    (row.fieldCount === 3 || row.fieldCount === 4)
    && /\.nif$/iu.test(row.fileName)
    && ['ani', 'noani'].includes(row.animationFlag)
    && (row.languageFlag === null || ['lang', 'lnag'].includes(row.languageFlag))
  )),
  true,
);

const type4SpecialRows = allType4LayoutRecords
  .map(({ zoneId, record }) => {
    const special = specialsById.get(record.id) ?? null;
    return {
      zoneId,
      sourceFile: frozenInputs[`tobZ${zoneId}`].logicalPath,
      recordIndex: record.index,
      type: record.type,
      id: record.id,
      flags: record.flags,
      raw: {
        clientWorldX: record.fields.clientWorldX,
        clientWorldY: record.fields.clientWorldY,
        elevation: record.fields.elevation,
        transformA: record.fields.transformA,
        transformB: record.fields.transformB,
        boundExtent: record.fields.boundExtent,
      },
      specialsTableStatus: special ? 'matched-index-0..99' : 'outside-table',
      specialsName: special?.fileName ?? null,
      specialsAnimationFlag: special?.animationFlag ?? null,
      coordinateValid:
        Number.isFinite(record.fields.clientWorldX)
        && Number.isFinite(record.fields.clientWorldY)
        && Math.abs(record.fields.clientWorldX) < 2_000_000
        && Math.abs(record.fields.clientWorldY) < 2_000_000,
    };
  })
  .sort((left, right) => (
    compareZoneIds(left.zoneId, right.zoneId)
    || left.recordIndex - right.recordIndex
  ));
assertEqual('type4.nonModernCount', type4SpecialRows.length, 64);
assertEqual(
  'type4.allSpecialsResolved',
  type4SpecialRows.every((row) => row.specialsTableStatus === 'matched-index-0..99'),
  true,
);
const e88Type4Rows = [...e88TobType4Join.nonModernType4.records]
  .sort((left, right) => (
    compareZoneIds(left.sourceZoneId, right.sourceZoneId)
    || left.recordIndex - right.recordIndex
  ));
assertEqual('type4.e88RowCount', e88Type4Rows.length, 64);
assertEqual(
  'type4.e88ExactJoin',
  canonicalJson(type4SpecialRows.map((row) => ({
    zoneId: row.zoneId,
    recordIndex: row.recordIndex,
    id: row.id,
    flags: row.flags,
    raw: row.raw,
    specialsTableStatus: row.specialsTableStatus,
    specialsName: row.specialsName,
  }))),
  canonicalJson(e88Type4Rows.map((row) => ({
    zoneId: String(row.sourceZoneId),
    recordIndex: row.recordIndex,
    id: row.id,
    flags: row.flags,
    raw: row.raw,
    specialsTableStatus: row.specialsTableStatus,
    specialsName: row.specialsName,
  }))),
);
const type4ByZone = countBy(type4SpecialRows, (row) => row.zoneId);
const type4BySpecial = countBy(type4SpecialRows, (row) => row.specialsName);
assertJsonEqual('type4.byZone', type4ByZone, {
  120: 17,
  121: 24,
  221: 13,
  321: 10,
});
assertJsonEqual('type4.bySpecial', type4BySpecial, {
  'el_dg_obj01.NIF': 2,
  'el_dg_obj02.NIF': 1,
  'el_dg_obj04.NIF': 1,
  'el_dg_obj05.NIF': 1,
  'el_dg_obj06.NIF': 5,
  'es_firecol.NIF': 2,
  'ge_arock_1.NIF': 5,
  'ge_arock_2.NIF': 2,
  'ge_arock_3.NIF': 4,
  'ge_bearskin.NIF': 1,
  'ge_bearskin02.NIF': 4,
  'ge_head.NIF': 14,
  'ge_horn.NIF': 10,
  'ge_lionskin02.NIF': 10,
  'ge_wolfskin02.NIF': 2,
});

const footprintOverflowRows = [];
const footprintOverlapRows = [];
for (const zoneId of EXPECTED_CANONICAL_SCENE_IDS) {
  const world = activeInteriorWorlds[zoneId];
  const mappedBounds = world.mappedBounds;
  for (const record of validTobRecordsByZone[zoneId]) {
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
        maxX: round(Math.max(0, maxX - mappedBounds.max[0]), 6),
        minZ: round(Math.max(0, mappedBounds.min[2] - minZ), 6),
        maxZ: round(Math.max(0, maxZ - mappedBounds.max[2]), 6),
      },
      classification: 'footprint-outside-presentation-mapped-bounds',
    });
  }
  const records = validTobRecordsByZone[zoneId];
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
      const typePair = [left.type, right.type].sort(
        (a, b) => a - b,
      ).join('|');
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
        centerDistance: round(
          Math.hypot(deltaX, deltaZ),
          6,
        ),
        classification: 'rendered-footprint-aabb-overlap-candidate',
        evidenceGrade: 'C',
      });
      pairIndex += 1;
    }
  }
}

assertJsonEqual(
  'footprint.overflowRows',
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
assertEqual('footprint.overflowCount', footprintOverflowRows.length, 10);
assertEqual('footprint.overlapCount', footprintOverlapRows.length, 2_760);
assertJsonEqual(
  'footprint.overlapByZone',
  countBy(footprintOverlapRows, (row) => row.zoneId),
  {
    120: 2_153,
    121: 121,
    220: 228,
    221: 58,
    320: 29,
    321: 160,
    520: 11,
  },
);
assertJsonEqual(
  'footprint.overlapByPairClass',
  countBy(footprintOverlapRows, (row) => row.typePair),
  {
    '2|2': 56,
    '2|3': 677,
    '2|4': 33,
    '3|3': 1_811,
    '3|4': 172,
    '4|4': 11,
  },
);

const semanticBridgeProjection = {
  value: null,
  status: 'blocked',
  blocker:
    'canonical-model-json-and-specials-table-contain-no-bridge-semantic-token',
  tokenPattern: BRIDGE_TOKEN_PATTERN.source,
  tokenMatchCount: bridgeTokenMatches.length,
  matchedRows: bridgeTokenMatches,
  alternativePopulation: {
    nonModernType4RecordCount: type4SpecialRows.length,
    classification: 'type4-specials-reference-not-semantic-bridge-projection',
    note:
      'type4 records are resolved only to specials.txt filenames; they are not promoted to bridge candidates in the absence of semantic evidence.',
  },
  nullDoesNotMeanZero: true,
};
assertEqual(
  'bridge.projectionValueNull',
  semanticBridgeProjection.value,
  null,
);
assertEqual('bridge.tokenMatchCount', semanticBridgeProjection.tokenMatchCount, 0);
assertEqual(
  'bridge.projectionNullDoesNotMeanZero',
  semanticBridgeProjection.nullDoesNotMeanZero,
  true,
);

const npcAuditsByZone = {};
const npcOutlierRows = [];
const npcMissingTerrainRows = [];
let npcTotalGroups = 0;
let npcTotalGroupsWithMobs = 0;
let npcTotalMobRows = 0;
let npcTotalRadiusZeroGroups = 0;
let npcComparedGroups = 0;
let npcComparedGroupsWithMobs = 0;
let npcExact = 0;
let npcWithin1Inclusive = 0;
let npcBetween1And10 = 0;
let npcOver10 = 0;
let npcFloating = 0;
let npcEmbedded = 0;
let npcMissingTerrainGroups = 0;
let npcMissingTerrainGroupsWithMobs = 0;
for (const zoneId of EXPECTED_ACTIVE_INTERIOR_IDS) {
  const groups = gameDataModule.listSpawnGroups(zoneId);
  const groupsWithMobs = groups.filter(
    (group) => (group.mobs?.length ?? 0) > 0,
  ).length;
  const mobRows = groups.reduce(
    (sum, group) => sum + (group.mobs?.length ?? 0),
    0,
  );
  const radiusZeroGroups = groups.filter(
    (group) => Math.floor(
      Number.isFinite(Number(group.radius)) ? Number(group.radius) : 0,
    ) <= 0,
  ).length;
  npcTotalGroups += groups.length;
  npcTotalGroupsWithMobs += groupsWithMobs;
  npcTotalMobRows += mobRows;
  npcTotalRadiusZeroGroups += radiusZeroGroups;
  const terrain = terrainModule.getTerrain(zoneId);
  if (!terrain) {
    const row = {
      zoneId,
      terrainAvailable: false,
      comparison: null,
      blocker: 'server-terrain-missing',
      observedPopulation: {
        groups: groups.length,
        groupsWithMobs,
        mobRows,
        radiusZeroGroups,
      },
      comparisonNotZero: true,
    };
    npcAuditsByZone[zoneId] = row;
    npcMissingTerrainRows.push(row);
    npcMissingTerrainGroups += groups.length;
    npcMissingTerrainGroupsWithMobs += groupsWithMobs;
    continue;
  }
  const sampler = terrainHeightModule.getTerrainHeightSampler(terrain);
  const audit = sceneGroundingQaModule.auditNpcGrounding({
    zoneId,
    outlierThreshold: 10,
    limit: 40_000,
    terrain,
    sampler,
  });
  assertEqual(`npc.${zoneId}.groups`, audit.groups, groups.length);
  assertEqual(
    `npc.${zoneId}.groupsWithMobs`,
    audit.groupsWithMobs,
    groupsWithMobs,
  );
  assertEqual(`npc.${zoneId}.compared`, audit.compared, groups.length);
  assertEqual(
    `npc.${zoneId}.bucketSum`,
    audit.exact + (audit.within1 - audit.exact)
      + audit.between1And10 + audit.over10,
    audit.compared,
  );
  const groupById = new Map(
    groups.map((group) => [String(group.id), group]),
  );
  const outlierRows = [];
  for (const outlier of audit.outliers) {
    const group = groupById.get(String(outlier.groupId));
    check(
      `npc.${zoneId}.outlierGroup.${outlier.groupId}`,
      Boolean(group),
      String(outlier.groupId),
    );
    const classification = sceneGroundingAttributionQaModule
      .classifySpawnGroupPolicy(group, {
        terrain,
        tinfo: terrainModule.getTerrainTinfo(terrain),
        sampler,
      });
    const row = {
      zoneId,
      groupId: outlier.groupId,
      type: group.type ?? null,
      localX: round(outlier.localX, 6),
      localY: round(outlier.localY, 6),
      tableZ: round(outlier.tableZ, 6),
      terrainZ: round(outlier.terrainZ, 6),
      deltaTerrainMinusTable: round(outlier.delta, 6),
      absoluteDelta: round(outlier.absoluteDelta, 6),
      radius: classification.radius,
      mobCount: classification.mobCount,
      patrolPathId: Number(group.patrolPathId ?? 0),
      policy: classification.policy,
      runtimeRule: classification.runtimeRule,
      classification: 'runtime-original-semantics-open',
      evidenceGrade: 'A-for-terrain-and-policy/C-for-original-runtime',
    };
    outlierRows.push(row);
    npcOutlierRows.push(row);
  }
  assertEqual(
    `npc.${zoneId}.outlierCount`,
    outlierRows.length,
    audit.over10,
  );
  npcAuditsByZone[zoneId] = {
    zoneId,
    terrainAvailable: true,
    comparison: {
      groups: audit.groups,
      groupsWithMobs: audit.groupsWithMobs,
      compared: audit.compared,
      activeCompared: audit.activeCompared,
      exact: audit.exact,
      within1Inclusive: audit.within1,
      within1Exclusive: audit.within1 - audit.exact,
      between1And10: audit.between1And10,
      over10: audit.over10,
      floatingCandidates: audit.floatingCandidateCount,
      embeddedCandidates: audit.embeddedCandidateCount,
      maxAbsoluteDelta: round(audit.maxAbsoluteDelta, 6),
      maxAbsoluteDeltaGroupId: audit.maxAbsoluteDeltaGroupId,
      meanAbsoluteDelta: round(audit.meanAbsoluteDelta, 6),
      policyCounts: countBy(outlierRows, (row) => row.policy),
    },
    blocker: null,
    observedPopulation: {
      groups: groups.length,
      groupsWithMobs,
      mobRows,
      radiusZeroGroups,
    },
    outlierRows,
  };
  npcComparedGroups += audit.compared;
  npcComparedGroupsWithMobs += audit.activeCompared;
  npcExact += audit.exact;
  npcWithin1Inclusive += audit.within1;
  npcBetween1And10 += audit.between1And10;
  npcOver10 += audit.over10;
  npcFloating += audit.floatingCandidateCount;
  npcEmbedded += audit.embeddedCandidateCount;
}
const npcWithin1Exclusive = npcWithin1Inclusive - npcExact;
assertEqual('npc.totalGroups', npcTotalGroups, 1_554);
assertEqual('npc.totalGroupsWithMobs', npcTotalGroupsWithMobs, 1_536);
assertEqual('npc.totalMobRows', npcTotalMobRows, 5_879);
assertEqual('npc.totalRadiusZeroGroups', npcTotalRadiusZeroGroups, 983);
assertEqual('npc.comparedGroups', npcComparedGroups, 1_289);
assertEqual('npc.comparedGroupsWithMobs', npcComparedGroupsWithMobs, 1_289);
assertEqual('npc.exact', npcExact, 17);
assertEqual('npc.within1Inclusive', npcWithin1Inclusive, 1_258);
assertEqual('npc.within1Exclusive', npcWithin1Exclusive, 1_241);
assertEqual('npc.between1And10', npcBetween1And10, 14);
assertEqual('npc.over10', npcOver10, 17);
assertEqual('npc.floatingCandidates', npcFloating, 20);
assertEqual('npc.embeddedCandidates', npcEmbedded, 1);
assertEqual('npc.outlierRows', npcOutlierRows.length, 17);
assertJsonEqual(
  'npc.outlierPolicies',
  countBy(npcOutlierRows, (row) => row.policy),
  {
    'radius-zero-table-z': 16,
    'sampled-land-terrain-z': 1,
  },
);
assertJsonEqual(
  'npc.missingTerrainGroups',
  npcMissingTerrainRows.map((row) => [
    row.zoneId,
    row.observedPopulation.groups,
    row.observedPopulation.groupsWithMobs,
  ]),
  [
    ['120', 82, 77],
    ['220', 99, 94],
    ['320', 58, 53],
    ['520', 26, 23],
  ],
);
assertEqual('npc.missingTerrainGroupTotal', npcMissingTerrainGroups, 265);
assertEqual(
  'npc.missingTerrainGroupsWithMobsTotal',
  npcMissingTerrainGroupsWithMobs,
  247,
);
for (const row of npcMissingTerrainRows) {
  assertEqual(`npc.${row.zoneId}.comparisonNull`, row.comparison, null);
  assertEqual(
    `npc.${row.zoneId}.blocker`,
    row.blocker,
    'server-terrain-missing',
  );
}

const patrolArchive = frozenJson('patrolMetadata');
const activePatrolPaths = patrolArchive.paths.filter((entry) => (
  EXPECTED_ACTIVE_INTERIOR_IDS.includes(String(entry.zoneId))
));
const patrolAuditsByZone = {};
const patrolOutlierRows = [];
let patrolPathCount = 0;
let patrolNodeCount = 0;
let patrolGroupReferenceCount = 0;
let patrolComparedCount = 0;
let patrolMissingTerrainNodeCount = 0;
for (const zoneId of EXPECTED_ACTIVE_INTERIOR_IDS) {
  const paths = activePatrolPaths.filter(
    (entry) => String(entry.zoneId) === zoneId,
  );
  const nodes = paths.flatMap((path) => path.nodes.map((node) => ({
    path,
    node,
  })));
  const groupReferences = paths.reduce(
    (sum, path) => sum + path.spawnGroupReferenceCount,
    0,
  );
  const terrain = terrainModule.getTerrain(zoneId);
  const sampler = terrain
    ? terrainHeightModule.getTerrainHeightSampler(terrain)
    : null;
  const zoneInfo = gameDataModule.getZone(zoneId);
  check(`patrol.${zoneId}.zoneInfo`, Boolean(zoneInfo), zoneId);
  const zoneOutliers = [];
  let compared = 0;
  let exact = 0;
  let within1Inclusive = 0;
  let between1And10 = 0;
  let over10 = 0;
  let maxAbsoluteDelta = 0;
  for (const entry of nodes) {
    const node = entry.node;
    if (!sampler) {
      patrolMissingTerrainNodeCount += 1;
      continue;
    }
    const localX = node.x - zoneInfo.server.bounds.minX;
    const localY = node.y - zoneInfo.server.bounds.minY;
    const sample = sampler.sample(localX, localY);
    check(
      `patrol.${zoneId}.${entry.path.patrolPathId}.${node.serial}.sample`,
      Boolean(sample) && Number.isFinite(sample.z),
      `${localX}/${localY}`,
    );
    compared += 1;
    const delta = sample.z - node.z;
    const absoluteDelta = Math.abs(delta);
    maxAbsoluteDelta = Math.max(maxAbsoluteDelta, absoluteDelta);
    if (absoluteDelta <= 1e-6) {
      exact += 1;
      within1Inclusive += 1;
    } else if (absoluteDelta <= 1) {
      within1Inclusive += 1;
    } else if (absoluteDelta <= 10) {
      between1And10 += 1;
    } else {
      over10 += 1;
      const row = {
        zoneId,
        patrolPathId: entry.path.patrolPathId,
        serial: node.serial,
        waitTime: node.waitTime,
        localX: round(localX, 6),
        localY: round(localY, 6),
        serverWorldX: round(node.x, 6),
        serverWorldY: round(node.y, 6),
        tableZ: round(node.z, 6),
        terrainZ: round(sample.z, 6),
        terrainMinusTableZ: round(delta, 6),
        absoluteDelta: round(absoluteDelta, 6),
        classification: 'runtime-original-semantics-open',
        evidenceGrade: 'A-for-static-patrol-data/C-for-original-runtime',
      };
      zoneOutliers.push(row);
      patrolOutlierRows.push(row);
    }
  }
  const audit = sceneGroundingQaModule.auditPatrolGrounding({
    zoneId,
    gapThreshold: 10,
    limit: 40_000,
    terrain,
    sampler,
  });
  assertEqual(`patrol.${zoneId}.auditPaths`, audit.pathCount, paths.length);
  assertEqual(`patrol.${zoneId}.auditNodes`, audit.nodeCount, nodes.length);
  assertEqual(`patrol.${zoneId}.auditOver10`, audit.over10, over10);
  patrolAuditsByZone[zoneId] = {
    zoneId,
    terrainAvailable: terrain !== null,
    pathCount: paths.length,
    nodeCount: nodes.length,
    spawnGroupReferenceCount: groupReferences,
    comparison: {
      compared,
      exact,
      within1Inclusive,
      within1Exclusive: within1Inclusive - exact,
      between1And10,
      over10,
      maxAbsoluteDelta: compared ? round(maxAbsoluteDelta, 6) : null,
    },
    blocker: nodes.length === 0
      ? null
      : (terrain ? null : 'server-terrain-missing'),
    outlierRows: zoneOutliers,
  };
  patrolPathCount += paths.length;
  patrolNodeCount += nodes.length;
  patrolGroupReferenceCount += groupReferences;
  patrolComparedCount += compared;
}
assertEqual('patrol.pathCount', patrolPathCount, 59);
assertEqual('patrol.nodeCount', patrolNodeCount, 301);
assertEqual(
  'patrol.spawnGroupReferenceCount',
  patrolGroupReferenceCount,
  64,
);
assertEqual('patrol.comparedNodes', patrolComparedCount, 301);
assertEqual('patrol.missingTerrainNodes', patrolMissingTerrainNodeCount, 0);
assertJsonEqual(
  'patrol.byZone',
  EXPECTED_ACTIVE_INTERIOR_IDS
    .filter((zoneId) => patrolAuditsByZone[zoneId].pathCount > 0)
    .map((zoneId) => [
      zoneId,
      patrolAuditsByZone[zoneId].pathCount,
      patrolAuditsByZone[zoneId].nodeCount,
      patrolAuditsByZone[zoneId].spawnGroupReferenceCount,
    ]),
  [
    ['121', 14, 77, 14],
    ['131', 20, 69, 20],
    ['221', 19, 136, 25],
    ['321', 6, 19, 5],
  ],
);
assertEqual('patrol.outlierCount', patrolOutlierRows.length, 1);
assertJsonEqual(
  'patrol.outlierIdentity',
  {
    zoneId: patrolOutlierRows[0]?.zoneId,
    patrolPathId: patrolOutlierRows[0]?.patrolPathId,
    serial: patrolOutlierRows[0]?.serial,
    localX: patrolOutlierRows[0]?.localX,
    localY: patrolOutlierRows[0]?.localY,
    tableZ: patrolOutlierRows[0]?.tableZ,
    terrainZ: patrolOutlierRows[0]?.terrainZ,
    terrainMinusTableZ: patrolOutlierRows[0]?.terrainMinusTableZ,
  },
  {
    zoneId: '221',
    patrolPathId: 2210000,
    serial: 8,
    localX: 2064.76,
    localY: 4175.47,
    tableZ: -263.8,
    terrainZ: -369.428523,
    terrainMinusTableZ: -105.628523,
  },
);
const path3210005 = activePatrolPaths.find(
  (entry) => entry.zoneId === 321 && entry.patrolPathId === 3210005,
);
check('patrol.3210005.present', Boolean(path3210005), '3210005');
assertJsonEqual(
  'patrol.3210005.shape',
  {
    nodeCount: path3210005.nodeCount,
    spawnGroupReferenceCount: path3210005.spawnGroupReferenceCount,
  },
  { nodeCount: 2, spawnGroupReferenceCount: 0 },
);
const unreferencedActivePatrolPaths = activePatrolPaths.filter(
  (entry) => entry.spawnGroupReferenceCount === 0,
);
assertJsonEqual(
  'patrol.unreferencedPaths',
  unreferencedActivePatrolPaths.map((entry) => [
    String(entry.zoneId),
    entry.patrolPathId,
    entry.nodeCount,
  ]),
  [['321', 3210005, 2]],
);

const RESIDUAL_CATALOG = Object.freeze([
  Object.freeze({
    id: 'E144-R01',
    status: 'open',
    area: 'interior-tob-placement-and-elevation-runtime-semantics',
    evidenceGrade: 'A/B-static/C-runtime-open',
    staticFact:
      '904 known-layout TOB records (899 finite/in-bounds) are audited against decoded canonical meshes and two deterministic elevation formulas.',
    closureRequirement:
      'Obtain original client/server placement, transform and elevation rendering evidence before treating presentation fit or either delta baseline as authoritative runtime behavior.',
  }),
  Object.freeze({
    id: 'E144-R02',
    status: 'open',
    area: 'semantic-bridge-projection-blocked',
    evidenceGrade: 'A-inventory/C-semantic-open',
    staticFact:
      'Recursive canonical-model scan finds zero bridge tokens; 64 non-modern type4 records resolve only to specials.txt filenames.',
    closureRequirement:
      'Classify each interior asset with NIF/geometry or original-runtime semantics before populating a bridge count; keep semantic projection null in the interim.',
  }),
  Object.freeze({
    id: 'E144-R03',
    status: 'open',
    area: 'rendered-footprint-aabb-screening',
    evidenceGrade: 'C-screening',
    staticFact:
      '2,760 rendered footprint AABB overlap pairs and 10 finite footprints outside mappedBounds are enumerated without triangle-level or visible-defect adjudication.',
    closureRequirement:
      'Perform per-pair triangle intersection, collision-channel and original-render arbitration before classifying overlaps as visible defects or changing transforms.',
  }),
  Object.freeze({
    id: 'E144-R04',
    status: 'open',
    area: 'missing-server-terrain-four-interiors',
    evidenceGrade: 'A-data-gap/C-runtime-open',
    staticFact:
      'Zones 120, 220, 320 and 520 lack server terrain; elevation-vs-terrain and NPC comparisons are null with explicit blockers, covering 265 groups (247 with mobs).',
    closureRequirement:
      'Restore or independently prove authoritative server terrain for these four zones before computing numeric terrain deltas; never substitute zero.',
  }),
  Object.freeze({
    id: 'E144-R05',
    status: 'open',
    area: 'npc-and-patrol-runtime-semantics',
    evidenceGrade: 'A-data-policy/C-original-runtime',
    staticFact:
      '1,289 terrain-present NPC groups are compared (17 over 10: 16 radius-zero-table-z and 1 sampled-land-terrain-z); patrol path 2210000 serial 8 differs by -105.6285.',
    closureRequirement:
      'Trace original server spawn/patrol ticks and client packet/render semantics; do not change policies or node coordinates from static deltas alone.',
  }),
  Object.freeze({
    id: 'E144-R06',
    status: 'open',
    area: 'client-terrain-alignment-absent',
    evidenceGrade: 'A-inventory/C-open',
    staticFact:
      'All 11 active interiors have clientTerrain=null; the frozen client-terrain registry contains only zones 100 and 410.',
    closureRequirement:
      'Extract and align original client terrain resources for interior zones if client-terrain parity is required; preserve current null values until then.',
  }),
  Object.freeze({
    id: 'E144-R07',
    status: 'open',
    area: 'alias-shadow-indoor-and-loader-history',
    evidenceGrade: 'A-identity/C-loader-runtime-open',
    staticFact:
      'Aliases 122/322 resolve to z222, shadow 420 remains excluded, indoor.txt has 10 rows and omits 120/520; E131 historical four-zone wiring remains immutable.',
    closureRequirement:
      'Close original loader/cache/alias and shadow-route runtime behavior separately; do not rewrite E131 history or infer requests beyond frozen diagnostics.',
  }),
  Object.freeze({
    id: 'E144-R08',
    status: 'open',
    area: 'fixed-frame-w023-and-history-boundary',
    evidenceGrade: 'C-fixed-frame-screening',
    staticFact:
      'Eleven 1440x900 W023 screenshots and diagnostics are pinned with zero errors/confirmed visible defects; zone 131 preserves 40 preceding zone 121 requests as historical sequence.',
    closureRequirement:
      'Natural traversal, original-client parity and visible-defect arbitration remain future evidence; fixed frames do not close runtime semantics.',
  }),
]);

const DECISIONS = Object.freeze([
  Object.freeze({
    id: 'E144-D01',
    area: 'active-interior-coverage',
    decision:
      'All 11 active interiors receive scoped static baselines; E131 historical four-wired state remains immutable and E142 six mapped rows are copied unchanged into the merged 17-row matrix.',
  }),
  Object.freeze({
    id: 'E144-D02',
    area: 'resource-and-alias-identity',
    decision:
      'Nine canonical scenes total 12,000 primitives / 1,048,758 vertices / 727,206 triangles; 11 active routes total 12,226 / 1,075,832 / 751,446 / 184 used textures, with 122 and 322 aliasing z222 and 420 remaining a server-only shadow.',
  }),
  Object.freeze({
    id: 'E144-D03',
    area: 'transform-and-coordinate-contract',
    decision:
      'Current worlds use scale 0.05, signs [1,1,-1], translation (-serverBounds.minX, -serverOrigin.z, -serverBounds.minY), placementSource=web-replica-presentation-fit, precision=B-inferred/presentation-only and authoritativeCollision=false; only zone 120 overflows mapped bounds.',
  }),
  Object.freeze({
    id: 'E144-D04',
    area: 'tob-validity-and-elevation-audit',
    decision:
      'Known-layout records are 904 (899 finite/in-bounds, 5 invalid); nearest-vertex distances match worlds.js, while pre-origin and rendered-origin elevation deltas are reported as separate deterministic baselines.',
  }),
  Object.freeze({
    id: 'E144-D05',
    area: 'missing-terrain-null-policy',
    decision:
      'Missing server terrain in zones 120/220/320/520 produces null terrain-comparison fields with explicit blockers; missing client terrain across all 11 interiors stays null and is never represented as zero.',
  }),
  Object.freeze({
    id: 'E144-D06',
    area: 'footprint-screening-and-bridge-blocker',
    decision:
      '2,760 footprint AABB pairs and 10 out-of-bounds footprints remain C-level screening; semantic bridge projection is null with a blocker because canonical model JSON has zero bridge-token matches.',
  }),
  Object.freeze({
    id: 'E144-D07',
    area: 'npc-and-patrol-runtime-open',
    decision:
      'The 17 NPC over-10 groups and patrol 2210000 serial 8 outlier remain runtime-original-semantics-open; no policy, route, coordinate or product-code mutation is authorized.',
  }),
  Object.freeze({
    id: 'E144-D08',
    area: 'w023-fixed-frame-and-history',
    decision:
      'W023 supplies only frozen 1440x900 fixed-frame evidence with zero logged errors and zero confirmed visible defects; zone 131 preceding zone 121 requests are preserved as historical sequence rather than an E144 defect.',
  }),
]);

const FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E144-F01',
    summary:
      'All 11 active interiors are currently wired to canonical or aliased interiorScene records, while E131 remains pinned at four-wired and seven-pending.',
  }),
  Object.freeze({
    id: 'E144-F02',
    summary:
      'Nine canonical scenes decode to exact metadata totals 12,000 primitives, 1,048,758 vertices, 727,206 triangles and 172 used textures; active aliases bring route totals to 12,226 / 1,075,832 / 751,446 / 184.',
  }),
  Object.freeze({
    id: 'E144-F03',
    summary:
      'All 11 worlds share deterministic 0.05 / [1,1,-1] transforms; zone 120 is the only boundsOverflow case (minX 33.1875, maxX 13.940039, minZ 723.6395).',
  }),
  Object.freeze({
    id: 'E144-F04',
    summary:
      'TOB regression independently reproduces worlds.js nearest-vertex audit on 899 valid records and exposes 5 invalid coordinates; elevation deltas remain separate pre-origin and rendered-origin diagnostics.',
  }),
  Object.freeze({
    id: 'E144-F05',
    summary:
      'Server terrain exists only for 121/122/131/221/222/321/322 among active interiors; client terrain is absent for every active interior.',
  }),
  Object.freeze({
    id: 'E144-F06',
    summary:
      'Rendered footprint screening yields 2,760 overlap candidates and 10 out-of-bounds footprints; recursive model scan finds no bridge token, so semantic bridge projection stays null.',
  }),
  Object.freeze({
    id: 'E144-F07',
    summary:
      'The 64 non-modern type4 records resolve exactly to specials.txt references across 15 filenames without being promoted to semantic bridges.',
  }),
  Object.freeze({
    id: 'E144-F08',
    summary:
      'NPC comparison covers 1,289 terrain-present groups with 17 over-10 outliers; patrol comparison covers all 301 active-interior nodes with one outlier at path 2210000 serial 8.',
  }),
  Object.freeze({
    id: 'E144-F09',
    summary:
      'W023 preserves 11 clean 1440x900 screenshots and all ten passing assertions; zone 131 keeps its 40 preceding zone-121 request sequence as historical provenance.',
  }),
  Object.freeze({
    id: 'E144-F10',
    summary:
      'The merged 17-row matrix retains E142 six-row bytes semantically unchanged (including 3,675 web-transform-drift and 883 source-geometry-design mismatch split) and adds 11 explicit E144 interior baseline rows.',
  }),
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E144-I01',
    area: 'frozen-inputs-and-resource-identities',
    requirement:
      'Pin and independently verify all 80 primary inputs, two supplements, model geometry, NIF/RAW/auxiliary accessors, alias/shadow identity and active-route totals.',
    residualIds: Object.freeze(['E144-R06', 'E144-R07']),
  }),
  Object.freeze({
    id: 'E144-I02',
    area: 'current-transform-and-coordinate-contract',
    requirement:
      'Recompute all 11 transforms and model matrices, compare zone 120 overflow, and pin the exact TOB/model vertex horizontal and elevation formulas.',
    residualIds: Object.freeze(['E144-R01', 'E144-R07']),
  }),
  Object.freeze({
    id: 'E144-I03',
    area: 'tob-and-missing-terrain-honesty',
    requirement:
      'Recompute 904 known-layout records, exclude five invalid coordinates from footprint math, and emit null plus named blocker for missing terrain comparisons.',
    residualIds: Object.freeze(['E144-R01', 'E144-R04']),
  }),
  Object.freeze({
    id: 'E144-I04',
    area: 'footprint-type4-and-bridge-blocker',
    requirement:
      'Independently reproduce footprint overlaps/overflow, compare 64 type4 records to E88/specials.txt, and keep semantic bridge projection null after zero-token scan.',
    residualIds: Object.freeze(['E144-R02', 'E144-R03']),
  }),
  Object.freeze({
    id: 'E144-I05',
    area: 'npc-patrol-and-w023-evidence',
    requirement:
      'Recompute NPC/patrol static comparisons, classify over-threshold policies, and verify W023 PNG hashes, dimensions, diagnostics and historical zone-131 request sequence.',
    residualIds: Object.freeze(['E144-R05', 'E144-R08']),
  }),
  Object.freeze({
    id: 'E144-I06',
    area: 'merged-coverage-determinism-and-readback',
    requirement:
      'Copy E142 mapped six rows unchanged, merge 11 scoped interior rows, serialize exactly six JSON artifacts with manifest self-exclusion, embedded assertion parity and byte-exact readback.',
    residualIds: Object.freeze([
      'E144-R01', 'E144-R02', 'E144-R03', 'E144-R04',
      'E144-R05', 'E144-R06', 'E144-R07', 'E144-R08',
    ]),
  }),
]);

assertEqual('residuals.count', RESIDUAL_CATALOG.length, 8);
assertEqual(
  'residuals.allOpen',
  RESIDUAL_CATALOG.every((entry) => entry.status === 'open'),
  true,
);
assertEqual('decisions.count', DECISIONS.length, 8);
assertEqual('findings.count', FINDINGS.length, 10);
assertEqual('requirements.count', IMPLEMENTATION_REQUIREMENTS.length, 6);

const w023AssertionKeys = Object.keys(w023Report.assertions ?? {});
assertEqual('w023.status', w023Report.status, 'passed');
assertEqual('w023.assertionCount', w023AssertionKeys.length, 10);
assertEqual(
  'w023.assertionsAllTrue',
  w023AssertionKeys.every(
    (key) => w023Report.assertions[key] === true,
  ),
  true,
);
assertJsonEqual('w023.serverErrors', w023Report.serverErrors, []);
assertJsonEqual(
  'w023.manifestSummaryMatchesCanonicalMetadata',
  w023Report.manifest.summary,
  etcZoneManifest.summary,
);
assertJsonEqual(
  'w023.manifestZoneIds',
  w023Report.manifest.zoneIds,
  EXPECTED_CANONICAL_SCENE_IDS,
);
assertJsonEqual(
  'w023.zoneIds',
  w023Report.zones.map((zone) => zone.zoneId),
  EXPECTED_ACTIVE_INTERIOR_IDS,
);
assertEqual(
  'w023.canonicalModelRoutes',
  Object.values(w023Report.routes.canonicalHeads).every(
    (entry) => entry.model === 200 && entry.nif === 200,
  ),
  true,
);
assertJsonEqual(
  'w023.canonicalRouteIds',
  Object.keys(w023Report.routes.canonicalHeads),
  EXPECTED_CANONICAL_SCENE_IDS,
);
assertEqual(
  'w023.auxiliaryRoutes',
  Object.values(w023Report.routes.auxiliaryNifHeads).every(
    (status) => status === 200,
  ),
  true,
);
assertEqual('w023.auxiliaryRouteCount', Object.keys(
  w023Report.routes.auxiliaryNifHeads,
).length, 2);
assertEqual(
  'w023.rawRoutes',
  Object.values(w023Report.routes.rawHeads).every(
    (status) => status === 200,
  ),
  true,
);
assertEqual(
  'w023.rawRouteCount',
  Object.keys(w023Report.routes.rawHeads).length,
  8,
);
assertEqual(
  'w023.forbiddenRouteCount',
  Object.keys(w023Report.forbiddenAssetRoutes).length,
  12,
);
assertEqual(
  'w023.forbiddenRoutesAll404',
  Object.values(w023Report.forbiddenAssetRoutes).every(
    (status) => status === 404,
  ),
  true,
);

const w023ScreenshotArtifacts = {};
const w023ZoneSnapshots = {};
for (const zoneId of EXPECTED_ACTIVE_INTERIOR_IDS) {
  const zone = w023Report.zones.find((entry) => entry.zoneId === zoneId);
  check(`w023.${zoneId}.row`, Boolean(zone), zoneId);
  const assetZoneId = etcZoneIdentityModule
    .getEtcZoneSceneIdentity(zoneId)
    .assetZoneId;
  const resource = canonicalResources[assetZoneId];
  const fileName = `zone-${zoneId}.png`;
  const expectedScreenshot = W023_SCREENSHOT_SPECS[fileName];
  const screenshotKey = `w023Screenshot${zoneId}`;
  const screenshotPath = path.join(repoRoot, frozenInputs[screenshotKey].logicalPath);
  const screenshotBuffer = fs.readFileSync(screenshotPath);
  const pngHeader = clientMapFormatModule.parsePngHeader(
    screenshotBuffer,
    fileName,
  );
  assertEqual(
    `w023.${zoneId}.screenshot.bytes`,
    screenshotBuffer.length,
    expectedScreenshot.bytes,
  );
  assertEqual(
    `w023.${zoneId}.screenshot.sha256`,
    sha256(screenshotBuffer),
    expectedScreenshot.sha256,
  );
  assertEqual(`w023.${zoneId}.screenshot.width`, pngHeader.width, 1_440);
  assertEqual(`w023.${zoneId}.screenshot.height`, pngHeader.height, 900);
  assertEqual(
    `w023.${zoneId}.screenshot.widthMatchesSpec`,
    pngHeader.width,
    expectedScreenshot.width,
  );
  assertEqual(
    `w023.${zoneId}.screenshot.heightMatchesSpec`,
    pngHeader.height,
    expectedScreenshot.height,
  );
  assertEqual(`w023.${zoneId}.zoneModelId`, zone.modelId, `z${assetZoneId}`);
  assertEqual(`w023.${zoneId}.logicalZoneId`, zone.logicalZoneId, zoneId);
  assertEqual(`w023.${zoneId}.assetZoneId`, zone.assetZoneId, assetZoneId);
  const interiorState = zone.state?.interiorScene;
  check(`w023.${zoneId}.interiorState`, Boolean(interiorState), zoneId);
  assertEqual(
    `w023.${zoneId}.scenePrimitiveCount`,
    interiorState.primitives,
    resource.primitiveCount,
  );
  assertEqual(
    `w023.${zoneId}.sceneVertexCount`,
    interiorState.vertices,
    resource.vertexCount,
  );
  assertEqual(
    `w023.${zoneId}.sceneTriangleCount`,
    interiorState.triangles,
    resource.triangleCount,
  );
  assertEqual(
    `w023.${zoneId}.sceneTextureCount`,
    interiorState.textures,
    resource.usedTextureCount,
  );
  assertEqual(
    `w023.${zoneId}.missingTextures`,
    interiorState.missingTextures,
    0,
  );
  assertEqual(
    `w023.${zoneId}.modelReady`,
    zone.state?.interiorSceneModels?.[`z${assetZoneId}`]?.status,
    'ready',
  );
  const diagnostics = zone.diagnostics;
  assertJsonEqual(
    `w023.${zoneId}.diagnosticErrors`,
    {
      consoleErrors: diagnostics.consoleErrors,
      pageErrors: diagnostics.pageErrors,
      requestFailures: diagnostics.requestFailures,
      failedResponses: diagnostics.failedResponses,
    },
    {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      failedResponses: [],
    },
  );
  const requestPaths = diagnostics.etcZoneAssetRequests.map(
    (entry) => entry.pathname,
  );
  const responsePaths = diagnostics.etcZoneAssetResponses.map(
    (entry) => entry.pathname,
  );
  const expectedDiagnosticRequestCount =
    resource.usedTextureCount + 1 + (zoneId === '131' ? 40 : 0);
  assertEqual(
    `w023.${zoneId}.assetRequestCount`,
    requestPaths.length,
    expectedDiagnosticRequestCount,
  );
  assertEqual(
    `w023.${zoneId}.assetResponseCount`,
    responsePaths.length,
    expectedDiagnosticRequestCount,
  );
  assertEqual(
    `w023.${zoneId}.assetResponsesAll200`,
    diagnostics.etcZoneAssetResponses.every(
      (entry) => entry.status === 200,
    ),
    true,
  );
  assertJsonEqual(
    `w023.${zoneId}.assetResponsePathMultiset`,
    [...responsePaths].sort(),
    [...requestPaths].sort(),
  );
  let historicalSequence = null;
  if (zoneId === '131') {
    const firstFortyAreZone121 = requestPaths.slice(0, 40).every((entry) => (
      entry === '/api/etc-zone-assets/zones/z121.json'
      || /^\/api\/etc-zone-assets\/textures\/z121_\d{2}\.png$/u.test(entry)
    ));
    const remainingAreZone131 = requestPaths.slice(40).every((entry) => (
      entry === '/api/etc-zone-assets/zones/z131.json'
      || /^\/api\/etc-zone-assets\/textures\/z131_\d{2}\.png$/u.test(entry)
    ));
    assertEqual(
      'w023.131.preceding121Sequence',
      firstFortyAreZone121,
      true,
    );
    assertEqual(
      'w023.131.zone131Sequence',
      remainingAreZone131,
      true,
    );
    assertEqual(
      'w023.131.preceding121RequestCount',
      requestPaths.filter((entry) => /\/z121(?:\.json|_\d{2}\.png)$/u.test(entry))
        .length,
      40,
    );
    assertEqual(
      'w023.131.zone131RequestCount',
      requestPaths.filter((entry) => /\/z131(?:\.json|_\d{2}\.png)$/u.test(entry))
        .length,
      35,
    );
    historicalSequence = {
      observation:
        'zone-131 diagnostic sequence preserves 40 preceding zone-121 asset requests before 35 zone-131 asset requests',
      precedingZoneId: '121',
      precedingRequestCount: 40,
      currentZoneId: '131',
      currentRequestCount: 35,
      preservedAsFrozenSequence: true,
      classifiedAsE144Defect: false,
      runtimeReuseInterpretation:
        'E144 does not infer cross-navigation browser cache/reuse semantics from this ordered diagnostic array',
    };
  } else {
    assertEqual(
      `w023.${zoneId}.requestsStayOnCanonicalAsset`,
      requestPaths.every((entry) => (
        entry === `/api/etc-zone-assets/zones/z${assetZoneId}.json`
        || new RegExp(
          `^/api/etc-zone-assets/textures/z${assetZoneId}_\\d{2}\\.png$`,
          'u',
        ).test(entry)
      )),
      true,
    );
  }
  const screenshotArtifact = {
    fileName,
    zoneId,
    assetZoneId,
    logicalPath: frozenInputs[screenshotKey].logicalPath,
    bytes: screenshotBuffer.length,
    sha256: sha256(screenshotBuffer),
    width: pngHeader.width,
    height: pngHeader.height,
    bitDepth: pngHeader.bitDepth,
    colorType: pngHeader.colorType,
    evidenceGrade: 'C-fixed-frame-screening',
    confirmedVisibleDefects: 0,
  };
  w023ScreenshotArtifacts[fileName] = screenshotArtifact;
  w023ZoneSnapshots[zoneId] = {
    zoneId,
    logicalZoneId: zone.logicalZoneId,
    assetZoneId: zone.assetZoneId,
    modelId: zone.modelId,
    route: zone.route,
    screenshot: screenshotArtifact,
    interiorState: {
      total: interiorState.total,
      real: interiorState.real,
      partial: interiorState.partial,
      failed: interiorState.failed,
      loading: interiorState.loading,
      primitives: interiorState.primitives,
      batches: interiorState.batches,
      drawableBatches: interiorState.drawableBatches,
      vertices: interiorState.vertices,
      triangles: interiorState.triangles,
      textures: interiorState.textures,
      missingTextures: interiorState.missingTextures,
      errors: interiorState.errors,
      textureErrors: interiorState.textureErrors,
      fallbackReasons: interiorState.fallbackReasons,
    },
    diagnostics: {
      consoleErrors: diagnostics.consoleErrors.length,
      pageErrors: diagnostics.pageErrors.length,
      requestFailures: diagnostics.requestFailures.length,
      failedResponses: diagnostics.failedResponses.length,
      assetRequestCount: requestPaths.length,
      assetResponseCount: responsePaths.length,
      assetRequestPaths: requestPaths,
      assetResponsePaths: responsePaths,
    },
    historicalSequence,
  };
}
assertEqual(
  'w023.screenshotCount',
  Object.keys(w023ScreenshotArtifacts).length,
  11,
);
assertEqual(
  'w023.allScreenshots1440x900',
  Object.values(w023ScreenshotArtifacts).every(
    (entry) => entry.width === 1_440 && entry.height === 900,
  ),
  true,
);
assertEqual(
  'w023.confirmedVisibleDefects',
  Object.values(w023ScreenshotArtifacts).reduce(
    (sum, entry) => sum + entry.confirmedVisibleDefects,
    0,
  ),
  0,
);

const interiorBaselineRows = {};
for (const zoneId of EXPECTED_ACTIVE_INTERIOR_IDS) {
  const base = e142RowById.get(zoneId);
  check(`coverage.${zoneId}.e142Base`, Boolean(base), zoneId);
  const world = activeInteriorWorlds[zoneId];
  const resource = canonicalResources[world.assetZoneId];
  const tob = tobAuditsByZone[world.assetZoneId];
  const npc = npcAuditsByZone[zoneId];
  const patrol = patrolAuditsByZone[zoneId];
  const zoneOverlaps = footprintOverlapRows.filter(
    (row) => row.zoneId === world.assetZoneId,
  );
  const zoneOverflows = footprintOverflowRows.filter(
    (row) => row.zoneId === world.assetZoneId,
  );
  const zoneType4 = type4SpecialRows.filter(
    (row) => row.zoneId === world.assetZoneId,
  );
  const counts = {
    zoneId,
    logicalZoneId: zoneId,
    assetZoneId: world.assetZoneId,
    isAlias: world.isAlias,
    resources: {
      primitives: resource.primitiveCount,
      vertices: resource.vertexCount,
      triangles: resource.triangleCount,
      textures: resource.usedTextureCount,
    },
    transform: {
      scale: world.transform.scale,
      axisSigns: world.transform.axisSigns,
      translation: world.transform.translation,
      mappedBounds: world.mappedBounds,
      boundsOverflow: world.boundsOverflow,
    },
    terrain: {
      serverTerrainPresent: world.serverTerrainPresent,
      clientTerrainPresent: false,
      knownElevationVersusServerTerrain:
        tob.knownElevationVersusServerTerrain,
    },
    tob: {
      layoutRecordCount: tob.layoutRecordCount,
      validRecordCount: tob.finiteInBoundsRecordCount,
      invalidRecordCount: tob.invalidCoordinateRecordCount,
      nearestRenderedVertex: tob.nearestRenderedVertex.statistics,
      elevationDeltas: tob.elevationDeltas,
    },
    footprint: {
      overlapCount: zoneOverlaps.length,
      overflowCount: zoneOverflows.length,
      classification: 'C-aabb-overlap-screening-not-triangle-collision',
    },
    semanticBridgeProjection: {
      value: null,
      blocker: semanticBridgeProjection.blocker,
    },
    type4SpecialsReferenceCount: zoneType4.length,
    npc: {
      observedPopulation: npc.observedPopulation,
      comparison: npc.comparison,
      blocker: npc.blocker,
    },
    patrol: {
      pathCount: patrol.pathCount,
      nodeCount: patrol.nodeCount,
      spawnGroupReferenceCount: patrol.spawnGroupReferenceCount,
      comparison: patrol.comparison,
      blocker: patrol.blocker,
    },
    w023Evidence: {
      screenshot: `zone-${zoneId}.png`,
      allDiagnosticsClean: true,
      historicalSequence: w023ZoneSnapshots[zoneId].historicalSequence,
    },
  };
  interiorBaselineRows[zoneId] = {
    ...base,
    auditStatus: 'audited-active-interior-static-baseline-runtime-open',
    mappedBaselineZone: false,
    auditBoundary:
      'E144 supplies static resource, transform, TOB, footprint, NPC and patrol counts; null terrain-dependent comparisons retain explicit blockers and original runtime semantics remain open.',
    counts,
    w029Probes: null,
    residuals: RESIDUAL_CATALOG.map((residual) => residual.id),
  };
  assertEqual(
    `coverage.${zoneId}.countsNonNull`,
    interiorBaselineRows[zoneId].counts === null,
    false,
  );
  assertEqual(
    `coverage.${zoneId}.semanticBridgeValue`,
    interiorBaselineRows[zoneId].counts.semanticBridgeProjection.value,
    null,
  );
  if (!world.serverTerrainPresent) {
    assertEqual(
      `coverage.${zoneId}.terrainComparisonNull`,
      tob.knownElevationVersusServerTerrain.compared,
      null,
    );
    assertEqual(
      `coverage.${zoneId}.npcComparisonNull`,
      npc.comparison,
      null,
    );
  }
}

const mergedZoneRows = EXPECTED_ACTIVE_ZONE_IDS.map((zoneId) => (
  MAPPED_BASELINE_ZONE_IDS.includes(zoneId)
    ? e142RowById.get(zoneId)
    : interiorBaselineRows[zoneId]
));
assertEqual('coverage.mergedRowCount', mergedZoneRows.length, 17);
assertEqual(
  'coverage.mergedRowIds',
  canonicalJson(mergedZoneRows.map((row) => row.zoneId)),
  canonicalJson(EXPECTED_ACTIVE_ZONE_IDS),
);
for (const zoneId of MAPPED_BASELINE_ZONE_IDS) {
  const mergedRow = mergedZoneRows.find((row) => row.zoneId === zoneId);
  assertEqual(
    `coverage.${zoneId}.copiedE142Unchanged`,
    canonicalJson(mergedRow),
    canonicalJson(e142RowById.get(zoneId)),
  );
}
assertEqual(
  'coverage.activeInteriorRowsCount',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => interiorBaselineRows[zoneId].auditStatus
      === 'audited-active-interior-static-baseline-runtime-open',
  ).length,
  11,
);
assertEqual(
  'coverage.semanticBridgeNullRows',
  EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => interiorBaselineRows[zoneId].counts
      .semanticBridgeProjection.value === null,
  ).length,
  11,
);
assertEqual(
  'coverage.mappedBaselineRowCount',
  mergedZoneRows.filter((row) => row.mappedBaselineZone === true).length,
  6,
);
assertEqual(
  'coverage.interiorBaselineRowCount',
  mergedZoneRows.filter((row) => row.auditStatus
    === 'audited-active-interior-static-baseline-runtime-open').length,
  11,
);

const canonicalResourceContractRows = EXPECTED_CANONICAL_SCENE_IDS.map(
  (zoneId) => {
    const resource = canonicalResources[zoneId];
    return {
      zoneId: resource.zoneId,
      assetZoneId: resource.assetZoneId,
      label: resource.label,
      sourceEntryName: resource.sourceEntryName,
      meshSource: resource.meshSource,
      animationStatus: resource.animationStatus,
      rawStatus: resource.rawStatus,
      rawPresent: resource.rawPresent,
      rawBytes: resource.rawBytes,
      rawSha256: resource.rawSha256,
      nifBytes: resource.nifBytes,
      nifSha256: resource.nifSha256,
      modelBytes: resource.modelBytes,
      modelSha256: resource.modelSha256,
      primitiveCount: resource.primitiveCount,
      vertexCount: resource.vertexCount,
      triangleCount: resource.triangleCount,
      decodedPositionBytes: resource.decodedPositionBytes,
      referencedSourceTextureCount: resource.referencedSourceTextureCount,
      usedTextureCount: resource.usedTextureCount,
      runtimeTextureCount: resource.runtimeTextureCount,
      referencedSourceTextureFiles: resource.sourceTextureFiles,
      usedTextureFiles: resource.textureFiles,
      bounds: resource.bounds,
      conversion: resource.conversion,
      coordinateSystem: resource.coordinateSystem,
      missingOriginalPngTextures: resource.missingOriginalPngTextures,
      evidence: resource.evidence,
    };
  },
);
const canonicalTextureTotals = {
  referencedSourceTextures: canonicalResourceContractRows.reduce(
    (sum, row) => sum + row.referencedSourceTextureCount,
    0,
  ),
  usedTextures: canonicalResourceContractRows.reduce(
    (sum, row) => sum + row.usedTextureCount,
    0,
  ),
  runtimeTextures: canonicalResourceContractRows.reduce(
    (sum, row) => sum + row.runtimeTextureCount,
    0,
  ),
  referencedSourceTextureFileCount: canonicalResourceContractRows.reduce(
    (sum, row) => sum + row.referencedSourceTextureFiles.length,
    0,
  ),
  usedTextureFileCount: canonicalResourceContractRows.reduce(
    (sum, row) => sum + row.usedTextureFiles.length,
    0,
  ),
};
assertJsonEqual(
  'resources.canonicalTextureTotals',
  canonicalTextureTotals,
  {
    referencedSourceTextures: 180,
    usedTextures: 172,
    runtimeTextures: 180,
    referencedSourceTextureFileCount: 180,
    usedTextureFileCount: 172,
  },
);

const activeRouteResourceTotals = {
  routeCount: activeInteriorResourceTotals.routeCount,
  canonicalSceneCount: activeInteriorResourceTotals.canonicalSceneCount,
  aliasRouteCount: activeInteriorResourceTotals.aliasRouteCount,
  primitiveCount: activeInteriorResourceTotals.primitives,
  vertexCount: activeInteriorResourceTotals.vertices,
  triangleCount: activeInteriorResourceTotals.triangles,
  usedTextureCount: activeInteriorResourceTotals.textures,
  referencedSourceTextureCount: activeInteriorWorldRows.reduce(
    (sum, row) => (
      sum + canonicalResources[row.assetZoneId].referencedSourceTextureCount
    ),
    0,
  ),
  runtimeTextureCount: activeInteriorWorldRows.reduce(
    (sum, row) => sum + canonicalResources[row.assetZoneId].runtimeTextureCount,
    0,
  ),
};
assertJsonEqual(
  'resources.activeRouteTextureTotals',
  {
    usedTextureCount: activeRouteResourceTotals.usedTextureCount,
    referencedSourceTextureCount:
      activeRouteResourceTotals.referencedSourceTextureCount,
    runtimeTextureCount: activeRouteResourceTotals.runtimeTextureCount,
  },
  {
    usedTextureCount: 184,
    referencedSourceTextureCount: 194,
    runtimeTextureCount: 194,
  },
);

const footprintOverlapByZone = Object.fromEntries(
  EXPECTED_CANONICAL_SCENE_IDS.map((zoneId) => [
    zoneId,
    footprintOverlapRows.filter((row) => row.zoneId === zoneId).length,
  ]),
);
const footprintOverflowByZone = Object.fromEntries(
  EXPECTED_CANONICAL_SCENE_IDS.map((zoneId) => [
    zoneId,
    footprintOverflowRows.filter((row) => row.zoneId === zoneId).length,
  ]),
);
const footprintOverlapByPairClass = countBy(
  footprintOverlapRows,
  (row) => row.typePair,
);
assertJsonEqual(
  'footprint.overlapByZoneIncludingZeroes',
  footprintOverlapByZone,
  {
    120: 2_153,
    121: 121,
    131: 0,
    220: 228,
    221: 58,
    222: 0,
    320: 29,
    321: 160,
    520: 11,
  },
);
assertJsonEqual(
  'footprint.overflowByZone',
  footprintOverflowByZone,
  {
    120: 3,
    121: 4,
    131: 0,
    220: 0,
    221: 0,
    222: 0,
    320: 0,
    321: 3,
    520: 0,
  },
);
assertJsonEqual(
  'footprint.overlapByPairClassFinal',
  footprintOverlapByPairClass,
  {
    '2|2': 56,
    '2|3': 677,
    '2|4': 33,
    '3|3': 1_811,
    '3|4': 172,
    '4|4': 11,
  },
);

const e142MappedRowFingerprints = Object.fromEntries(
  MAPPED_BASELINE_ZONE_IDS.map((zoneId) => [
    zoneId,
    sha256(Buffer.from(canonicalJson(e142RowById.get(zoneId)), 'utf8')),
  ]),
);
const mergedMappedRowFingerprints = Object.fromEntries(
  MAPPED_BASELINE_ZONE_IDS.map((zoneId) => [
    zoneId,
    sha256(Buffer.from(canonicalJson(
      mergedZoneRows.find((row) => row.zoneId === zoneId),
    ), 'utf8')),
  ]),
);
assertJsonEqual(
  'coverage.e142MappedRowFingerprints',
  mergedMappedRowFingerprints,
  e142MappedRowFingerprints,
);

const npcComparisonTotals = {
  groups: npcTotalGroups,
  groupsWithMobs: npcTotalGroupsWithMobs,
  mobRows: npcTotalMobRows,
  radiusZeroGroups: npcTotalRadiusZeroGroups,
  comparedGroups: npcComparedGroups,
  comparedGroupsWithMobs: npcComparedGroupsWithMobs,
  exact: npcExact,
  within1Inclusive: npcWithin1Inclusive,
  within1Exclusive: npcWithin1Exclusive,
  between1And10: npcBetween1And10,
  over10: npcOver10,
  floatingCandidates: npcFloating,
  embeddedCandidates: npcEmbedded,
  missingTerrainGroups: npcMissingTerrainGroups,
  missingTerrainGroupsWithMobs: npcMissingTerrainGroupsWithMobs,
  outlierPolicyCounts: countBy(npcOutlierRows, (row) => row.policy),
};

const patrolComparisonTotals = {
  pathCount: patrolPathCount,
  nodeCount: patrolNodeCount,
  spawnGroupReferenceCount: patrolGroupReferenceCount,
  comparedNodes: patrolComparedCount,
  missingTerrainNodes: patrolMissingTerrainNodeCount,
  exact: EXPECTED_ACTIVE_INTERIOR_IDS.reduce(
    (sum, zoneId) => sum + (
      patrolAuditsByZone[zoneId].comparison?.exact ?? 0
    ),
    0,
  ),
  over10: patrolOutlierRows.length,
};
const patrolByZone = Object.fromEntries(
  EXPECTED_ACTIVE_INTERIOR_IDS
    .filter((zoneId) => patrolAuditsByZone[zoneId].pathCount > 0)
    .map((zoneId) => [
      zoneId,
      {
        pathCount: patrolAuditsByZone[zoneId].pathCount,
        nodeCount: patrolAuditsByZone[zoneId].nodeCount,
        spawnGroupReferenceCount:
          patrolAuditsByZone[zoneId].spawnGroupReferenceCount,
        comparison: patrolAuditsByZone[zoneId].comparison,
        blocker: patrolAuditsByZone[zoneId].blocker,
      },
    ]),
);

const residualIds = RESIDUAL_CATALOG.map((residual) => residual.id);
assertJsonEqual('residuals.exactIds', residualIds, [
  'E144-R01', 'E144-R02', 'E144-R03', 'E144-R04',
  'E144-R05', 'E144-R06', 'E144-R07', 'E144-R08',
]);
assertJsonEqual(
  'decisions.exactIds',
  DECISIONS.map((entry) => entry.id),
  [
    'E144-D01', 'E144-D02', 'E144-D03', 'E144-D04',
    'E144-D05', 'E144-D06', 'E144-D07', 'E144-D08',
  ],
);
assertJsonEqual(
  'findings.exactIds',
  FINDINGS.map((entry) => entry.id),
  [
    'E144-F01', 'E144-F02', 'E144-F03', 'E144-F04', 'E144-F05',
    'E144-F06', 'E144-F07', 'E144-F08', 'E144-F09', 'E144-F10',
  ],
);
assertJsonEqual(
  'requirements.exactIds',
  IMPLEMENTATION_REQUIREMENTS.map((entry) => entry.id),
  ['E144-I01', 'E144-I02', 'E144-I03', 'E144-I04', 'E144-I05', 'E144-I06'],
);
assertEqual('inputs.frozenCount', Object.keys(frozenInputs).length, 80);
assertEqual(
  'inputs.supplementalCountFinal',
  Object.keys(supplementalInputs).length,
  2,
);
assertEqual(
  'inputs.screenshotCount',
  Object.keys(w023ScreenshotArtifacts).length,
  11,
);
assertEqual(
  'inputs.workspaceSourceCountFinal',
  Object.keys(workspaceSources).length,
  14,
);
assertEqual('sourceAnchors.countFinal', sourceAnchors.length, 14);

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

const documentBase = (schema) => ({
  schema,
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
});

const identityAuthorityContract = {
  canonicalSceneIds: [...EXPECTED_CANONICAL_SCENE_IDS],
  canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
  activeInteriorIds: [...EXPECTED_ACTIVE_INTERIOR_IDS],
  activeInteriorCount: EXPECTED_ACTIVE_INTERIOR_IDS.length,
  activeZoneIds: [...EXPECTED_ACTIVE_ZONE_IDS],
  activeZoneCount: EXPECTED_ACTIVE_ZONE_IDS.length,
  mappedBaselineZoneIds: [...MAPPED_BASELINE_ZONE_IDS],
  mappedBaselineZoneCount: MAPPED_BASELINE_ZONE_IDS.length,
  aliases: { ...EXPECTED_ALIASES },
  aliasRouteCount: Object.keys(EXPECTED_ALIASES).length,
  serverOnlyShadowIds: [...EXPECTED_SHADOW_IDS],
  authority: {
    activeRows: activeAuthorityRows,
    overlay420: authorityModel.overlays?.zone420,
  },
};

const indoorContract = {
  source: frozenInputs.indoorTable,
  rowCount: indoorRows.length,
  zoneIds: indoorRows.map((row) => row.zoneId),
  missingActiveInteriorIds: EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => !indoorRows.some((row) => row.zoneId === zoneId),
  ),
  includesShadow420: indoorRows.some((row) => row.zoneId === '420'),
  rows: indoorRows,
};

const terrainContract = {
  serverTerrainPresentIds: EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => activeInteriorWorlds[zoneId].serverTerrainPresent,
  ),
  serverTerrainMissingIds: EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => !activeInteriorWorlds[zoneId].serverTerrainPresent,
  ),
  clientTerrainRegisteredIds: clientTerrainIds,
  activeInteriorsWithClientTerrain: EXPECTED_ACTIVE_INTERIOR_IDS.filter(
    (zoneId) => clientTerrainModule.getAlignedClientTerrain(zoneId) !== null,
  ),
  missingComparisonPolicy:
    'missing server terrain yields comparison=null with blocker=server-terrain-missing; missing client terrain stays null and is never represented as zero',
  perZone: activeInteriorWorldRows.map((row) => ({
    zoneId: row.zoneId,
    assetZoneId: row.assetZoneId,
    serverTerrainPresent: row.serverTerrainPresent,
    serverTerrain: row.serverTerrain,
    clientTerrainPresent: row.clientTerrainPresent,
    clientTerrain: row.clientTerrain,
  })),
};

const transformCoordinateContract = {
  presentationOnly: true,
  placementSource: 'web-replica-presentation-fit',
  precision: 'B-inferred/presentation-only',
  authoritativeCollision: false,
  scale: 0.05,
  sourceToWorldRatio: 20,
  axisSigns: [1, 1, -1],
  reflectionAxis: 'z',
  determinantSign: -1,
  yawRadians: 0,
  translationFormula: {
    x: '-serverBounds.minX',
    y: '-serverOrigin.z',
    z: '-serverBounds.minY',
  },
  modelMatrixFormula: {
    x: '0.05 * sourceX - serverBounds.minX',
    y: '0.05 * sourceY - serverOrigin.z',
    z: '-0.05 * sourceZ - serverBounds.minY',
  },
  tobAndModelHorizontalFormula: {
    modelVertex:
      'worldX=position[0]*0.05-serverBounds.minX; worldZ=-position[2]*0.05-serverBounds.minY',
    tob:
      'worldX=clientWorldX*0.05-serverBounds.minX; worldZ=clientWorldY*0.05-serverBounds.minY',
  },
  elevationFormula: {
    preOrigin: 'abs(elevation*0.05 - nearestSourceY*0.05)',
    renderedWorld:
      'abs(elevation*0.05 - (nearestSourceY*0.05 - serverOrigin.z))',
  },
  boundsOverflowOnlyZoneId: '120',
  perZone: activeInteriorWorldRows.map((row) => ({
    zoneId: row.zoneId,
    assetZoneId: row.assetZoneId,
    isAlias: row.isAlias,
    modelId: row.modelId,
    modelUrl: row.modelUrl,
    serverBounds: row.serverBounds,
    serverOrigin: row.serverOrigin,
    playableBounds: row.playableBounds,
    transform: row.transform,
    mappedBounds: row.mappedBounds,
    boundsOverflow: row.boundsOverflow,
    modelMatrix: row.modelMatrix,
    placementSource: row.placementSource,
    precision: row.precision,
    authoritativeCollision: row.authoritativeCollision,
  })),
};

const sourceTransformContractDocument = {
  ...documentBase('gayax.e144.source-transform-contract.v1'),
  identityAuthorityContract,
  indoorContract,
  resources: {
    archiveManifestSummary: etcZoneManifest.summary,
    archiveSummary: etcZoneSummary.summary,
    canonicalSceneIds: [...EXPECTED_CANONICAL_SCENE_IDS],
    canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
    canonicalTextureTotals,
    canonicalResources: canonicalResourceContractRows,
    activeRouteTotals: activeRouteResourceTotals,
    activeRouteResourceRows: activeInteriorWorldRows.map((row) => ({
      zoneId: row.zoneId,
      assetZoneId: row.assetZoneId,
      isAlias: row.isAlias,
      primitives: canonicalResources[row.assetZoneId].primitiveCount,
      vertices: canonicalResources[row.assetZoneId].vertexCount,
      triangles: canonicalResources[row.assetZoneId].triangleCount,
      referencedSourceTextures:
        canonicalResources[row.assetZoneId].referencedSourceTextureCount,
      usedTextures: canonicalResources[row.assetZoneId].usedTextureCount,
      runtimeTextures: canonicalResources[row.assetZoneId].runtimeTextureCount,
    })),
    auxiliaryNifNames: [...etcZoneIdentityModule.ETC_ZONE_AUXILIARY_NIF_NAMES],
    rawNames: [...etcZoneIdentityModule.ETC_ZONE_RAW_NAMES],
    bridgeTokenInventory: {
      tokenPattern: BRIDGE_TOKEN_PATTERN.source,
      tokenMatchCount: bridgeTokenMatches.length,
      matchedRows: bridgeTokenMatches,
      scanScope: 'all nine pinned canonical model JSON documents',
    },
  },
  terrain: terrainContract,
  transform: transformCoordinateContract,
  historicalBoundaries: {
    e131: {
      sourceArtifact: 'gayax-web/output/reverse-e131-map-scene-grounding/interior-wiring-matrix.json',
      summary: e131InteriorWiring.summary,
      transformContractPresent:
        Boolean(e131SceneTransform.r16InteriorWiringContract),
      classification: 'historical-immutable-four-wired-seven-pending',
    },
    e142: {
      sourceArtifact: 'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
      mappedZoneIds: [...MAPPED_BASELINE_ZONE_IDS],
      copiedUnchanged: true,
      mismatchSplit: {
        'web-transform-drift': 3_675,
        'source-geometry-design': 883,
        unknown: 0,
        total: 4_558,
      },
    },
  },
  evidenceGrade:
    'A-for-pinned-inputs-and-current-source-snapshots/A-for-deterministic-decoding',
  boundary:
    'The transform is a web-replica presentation fit with authoritativeCollision=false; formulas expose current implementation and do not claim original-client matrix or terrain semantics.',
  readonlyBoundary: READONLY_BOUNDARY,
};

const groundingCandidateMatrixDocument = {
  ...documentBase('gayax.e144.grounding-candidate-matrix.v1'),
  scope: {
    canonicalSceneIds: [...EXPECTED_CANONICAL_SCENE_IDS],
    activeInteriorIds: [...EXPECTED_ACTIVE_INTERIOR_IDS],
    serverTerrainPresentIds: terrainContract.serverTerrainPresentIds,
    serverTerrainMissingIds: terrainContract.serverTerrainMissingIds,
    knownLayoutRecordCount: totalLayoutRecordCount,
    validLayoutRecordCount: totalValidLayoutRecordCount,
    footprintOverlapCount: footprintOverlapRows.length,
    footprintOverflowCount: footprintOverflowRows.length,
    semanticBridgeProjectionValue: semanticBridgeProjection.value,
  },
  classificationSummary: {
    units: [
      {
        unit: 'known-layout-tob-record',
        total: totalLayoutRecordCount,
        valid: totalValidLayoutRecordCount,
        invalid: invalidTobRecords.length,
        evidenceGrade: 'A-static',
      },
      {
        unit: 'rendered-footprint-aabb-overlap-pair',
        total: footprintOverlapRows.length,
        classification: 'C-aabb-overlap-screening-not-triangle-collision',
      },
      {
        unit: 'rendered-footprint-outside-mapped-bounds',
        total: footprintOverflowRows.length,
        classification: 'C-bounds-overflow-screening',
      },
      {
        unit: 'non-modern-type4-specials-reference',
        total: type4SpecialRows.length,
        classification: 'A-reference-resolution-not-semantic-bridge',
      },
      {
        unit: 'npc-over10-spawn-group',
        total: npcOutlierRows.length,
        classification: 'runtime-original-semantics-open',
      },
      {
        unit: 'patrol-outlier-node',
        total: patrolOutlierRows.length,
        classification: 'runtime-original-semantics-open',
      },
    ],
    boundary:
      'Rows use distinct units and are not a mutually exclusive defect population; overlap, overflow, type4 and runtime candidates remain screening or open semantics.',
  },
  tob: {
    totals: {
      allRecordCount: totalTobRecordCount,
      knownLayoutRecordCount: totalLayoutRecordCount,
      validInBoundsRecordCount: totalValidLayoutRecordCount,
      invalidCoordinateRecordCount: invalidTobRecords.length,
      unknownTypeRecordCount: totalUnknownTypeRecordCount,
      knownTypeIds: [...clientMapFormatModule.CLIENT_TOB_KNOWN_OBJECT_TYPES],
      coordinateValidityRule:
        'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
    },
    invalidRecords: invalidTobRecords,
    nearestVertexAudit: {
      modelVertexFormula:
        'worldX=position[0]*0.05-serverBounds.minX; worldZ=-position[2]*0.05-serverBounds.minY',
      tobFormula:
        'worldX=clientWorldX*0.05-serverBounds.minX; worldZ=clientWorldY*0.05-serverBounds.minY',
      elevationDeltas: transformCoordinateContract.elevationFormula,
      source: 'worlds.js INTERIOR_SCENE_TOB_AUDIT cross-check',
    },
    perZone: EXPECTED_CANONICAL_SCENE_IDS.map(
      (zoneId) => tobAuditsByZone[zoneId],
    ),
  },
  footprintScreening: {
    overlap: {
      total: footprintOverlapRows.length,
      classification: 'rendered-footprint-aabb-overlap-candidate',
      evidenceGrade: 'C',
      byZone: footprintOverlapByZone,
      byPairClass: footprintOverlapByPairClass,
      thresholdRule:
        'abs(centerXDelta) <= leftRadius+rightRadius-0.5 AND abs(centerZDelta) <= leftRadius+rightRadius-0.5',
      confirmedVisibleDefects: 0,
      boundary:
        'Center-axis AABB overlap screening is not triangle intersection, collision response or visible-defect proof.',
    },
    overflow: {
      total: footprintOverflowRows.length,
      classification: 'footprint-outside-presentation-mapped-bounds',
      evidenceGrade: 'C',
      byZone: footprintOverflowByZone,
      rows: footprintOverflowRows,
      boundary:
        'Out-of-bounds distances are relative to presentation mappedBounds and do not establish runtime collision or original-client behavior.',
    },
  },
  type4AndSpecials: {
    specialsTable: {
      source: supplementalInputs.specialsTable,
      rowCount: specialsRows.length,
      ids: specialsRows.map((row) => row.id),
      uniqueIdCount: specialsById.size,
    },
    nonModernType4RecordCount: type4SpecialRows.length,
    exactE88Join: true,
    byZone: type4ByZone,
    bySpecial: type4BySpecial,
    records: type4SpecialRows,
    boundary:
      'All 64 non-modern type4 records resolve to specials.txt filenames; this is reference evidence, not semantic bridge projection.',
  },
  semanticBridgeProjection,
  npcGrounding: {
    totals: npcComparisonTotals,
    perZone: EXPECTED_ACTIVE_INTERIOR_IDS.map(
      (zoneId) => npcAuditsByZone[zoneId],
    ),
    outlierRows: npcOutlierRows,
    terrainMissingRows: npcMissingTerrainRows,
    boundary:
      'Observed populations remain explicit for all 11 interiors; only 7 terrain-present interiors have numeric comparisons, while four missing-terrain zones keep comparison=null and blocker=server-terrain-missing.',
  },
  patrolGrounding: {
    totals: patrolComparisonTotals,
    byZone: patrolByZone,
    perZone: EXPECTED_ACTIVE_INTERIOR_IDS.map(
      (zoneId) => patrolAuditsByZone[zoneId],
    ),
    outlierRows: patrolOutlierRows,
    path3210005: {
      zoneId: String(path3210005.zoneId),
      patrolPathId: path3210005.patrolPathId,
      nodeCount: path3210005.nodeCount,
      spawnGroupReferenceCount: path3210005.spawnGroupReferenceCount,
      nodes: path3210005.nodes,
    },
    unreferencedPaths: unreferencedActivePatrolPaths.map((entry) => ({
      zoneId: String(entry.zoneId),
      patrolPathId: entry.patrolPathId,
      nodeCount: entry.nodeCount,
      spawnGroupReferenceCount: entry.spawnGroupReferenceCount,
    })),
    boundary:
      'All 301 active-interior patrol nodes are compared where server terrain exists; the single over-10 node remains runtime-original-semantics-open.',
  },
  w023FixedFrameEvidence: {
    status: w023Report.status,
    assertionCount: w023AssertionKeys.length,
    assertions: w023Report.assertions,
    serverErrors: w023Report.serverErrors,
    screenshotCount: Object.keys(w023ScreenshotArtifacts).length,
    allScreenshots1440x900: true,
    confirmedVisibleDefects: 0,
    screenshots: w023ScreenshotArtifacts,
    zones: w023ZoneSnapshots,
    boundary:
      'W023 provides only frozen C-level fixed-frame screening with zero logged errors and zero confirmed visible defects; zone 131 preceding zone 121 requests are preserved as historical provenance.',
  },
  readonlyBoundary: READONLY_BOUNDARY,
};

const rowProvenanceByZone = Object.fromEntries(
  EXPECTED_ACTIVE_ZONE_IDS.map((zoneId) => {
    const isMappedBaselineZone = MAPPED_BASELINE_ZONE_IDS.includes(zoneId);
    return [
      zoneId,
      {
        zoneId,
        source: isMappedBaselineZone
          ? 'E142-immutable-mapped-baseline'
          : 'E144-active-interior-static-baseline',
        sourceEvidenceId: isMappedBaselineZone ? 'E142' : 'E144',
        copiedUnchangedFromE142: isMappedBaselineZone,
        canonicalRowSha256: isMappedBaselineZone
          ? e142MappedRowFingerprints[zoneId]
          : sha256(Buffer.from(
            canonicalJson(interiorBaselineRows[zoneId]),
            'utf8',
          )),
      },
    ];
  }),
);

const coverageAggregate = {
  canonicalResourceTotals: {
    primitives: 12_000,
    vertices: 1_048_758,
    triangles: 727_206,
    referencedSourceTextures: canonicalTextureTotals.referencedSourceTextures,
    usedTextures: canonicalTextureTotals.usedTextures,
    runtimeTextures: canonicalTextureTotals.runtimeTextures,
  },
  activeRouteResourceTotals,
  serverTerrainPresentIds: terrainContract.serverTerrainPresentIds,
  serverTerrainMissingIds: terrainContract.serverTerrainMissingIds,
  clientTerrainAbsentActiveInteriorCount:
    terrainContract.activeInteriorsWithClientTerrain.length === 0 ? 11 : 0,
  tob: {
    allRecordCount: totalTobRecordCount,
    knownLayoutRecordCount: totalLayoutRecordCount,
    validInBoundsRecordCount: totalValidLayoutRecordCount,
    invalidCoordinateRecordCount: invalidTobRecords.length,
    unknownTypeRecordCount: totalUnknownTypeRecordCount,
  },
  footprint: {
    overlapCount: footprintOverlapRows.length,
    overflowCount: footprintOverflowRows.length,
    overlapByZone: footprintOverlapByZone,
    overflowByZone: footprintOverflowByZone,
    overlapByPairClass: footprintOverlapByPairClass,
  },
  type4: {
    nonModernRecordCount: type4SpecialRows.length,
    exactE88Join: true,
    byZone: type4ByZone,
  },
  semanticBridgeProjection: {
    value: semanticBridgeProjection.value,
    blocker: semanticBridgeProjection.blocker,
    tokenMatchCount: semanticBridgeProjection.tokenMatchCount,
  },
  npc: npcComparisonTotals,
  patrol: patrolComparisonTotals,
  w023: {
    status: w023Report.status,
    assertionCount: w023AssertionKeys.length,
    allAssertionsTrue: w023AssertionKeys.every(
      (key) => w023Report.assertions[key] === true,
    ),
    screenshotCount: Object.keys(w023ScreenshotArtifacts).length,
    allScreenshots1440x900: true,
    confirmedVisibleDefects: 0,
  },
};

const activeInteriorCoverageMatrixDocument = {
  ...documentBase('gayax.e144.active-interior-coverage-matrix.v1'),
  coverage: {
    activeZoneIds: [...EXPECTED_ACTIVE_ZONE_IDS],
    activeZoneCount: EXPECTED_ACTIVE_ZONE_IDS.length,
    mappedBaselineZoneIds: [...MAPPED_BASELINE_ZONE_IDS],
    mappedBaselineZoneCount: MAPPED_BASELINE_ZONE_IDS.length,
    activeInteriorIds: [...EXPECTED_ACTIVE_INTERIOR_IDS],
    activeInteriorCount: EXPECTED_ACTIVE_INTERIOR_IDS.length,
    canonicalSceneIds: [...EXPECTED_CANONICAL_SCENE_IDS],
    canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
    aliasSceneIds: { ...EXPECTED_ALIASES },
    aliasRouteCount: Object.keys(EXPECTED_ALIASES).length,
    serverOnlyShadowIds: [...EXPECTED_SHADOW_IDS],
    e142RowsCopiedUnchanged: true,
    e144InteriorCountsNonNull: true,
    missingTerrainComparisonsRemainNull: true,
    missingClientTerrainRepresentedAsZero: false,
  },
  authority: {
    activeZoneIds: [...EXPECTED_ACTIVE_ZONE_IDS],
    activeRows: activeAuthorityRows,
    overlay420: authorityModel.overlays?.zone420,
  },
  aggregate: coverageAggregate,
  e142BaselinePreservation: {
    sourceArtifact:
      'gayax-web/output/reverse-e142-map-grounding-source-attribution/zone-attribution-matrix.json',
    sourceSha256: frozenInputs.e142ZoneMatrix.sha256,
    sourceEnvironmentMatrixSha256: frozenInputs.e142EnvironmentMatrix.sha256,
    mappedZoneIds: [...MAPPED_BASELINE_ZONE_IDS],
    mappedRowCount: MAPPED_BASELINE_ZONE_IDS.length,
    copiedUnchanged: true,
    mismatchSplit: {
      'web-transform-drift': 3_675,
      'source-geometry-design': 883,
      unknown: 0,
      total: 4_558,
    },
    rowCanonicalSha256: e142MappedRowFingerprints,
    expectedCounts: expectedMappedCounts,
  },
  rowProvenance: rowProvenanceByZone,
  zones: mergedZoneRows,
  evidenceGrade:
    'A-for-immutable-inputs-and-static-counts/C-for-screening-and-runtime-open',
  boundary:
    'The matrix keeps six E142 mapped-baseline rows semantically identical and adds 11 audited E144 interior baseline rows. Missing terrain comparisons are explicitly null; screening and runtime-open residuals are not visible-defect proof.',
  readonlyBoundary: READONLY_BOUNDARY,
};

const serializationReadyCounts = {
  frozenInputCount: Object.keys(frozenInputs).length,
  supplementalInputCount: Object.keys(supplementalInputs).length,
  pinnedInputCount:
    Object.keys(frozenInputs).length + Object.keys(supplementalInputs).length,
  primaryInputBytes,
  supplementalInputBytes,
  totalPinnedInputBytes: primaryInputBytes + supplementalInputBytes,
  workspaceSourceCount: Object.keys(workspaceSources).length,
  sourceAnchorCount: sourceAnchors.length,
  screenshotCount: Object.keys(w023ScreenshotArtifacts).length,
  activeZoneCount: EXPECTED_ACTIVE_ZONE_IDS.length,
  mappedBaselineZoneCount: MAPPED_BASELINE_ZONE_IDS.length,
  activeInteriorCount: EXPECTED_ACTIVE_INTERIOR_IDS.length,
  canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
  aliasRouteCount: Object.keys(EXPECTED_ALIASES).length,
  serverOnlyShadowCount: EXPECTED_SHADOW_IDS.length,
  canonicalPrimitiveCount: 12_000,
  canonicalVertexCount: 1_048_758,
  canonicalTriangleCount: 727_206,
  canonicalReferencedSourceTextureCount:
    canonicalTextureTotals.referencedSourceTextures,
  canonicalUsedTextureCount: canonicalTextureTotals.usedTextures,
  canonicalRuntimeTextureCount: canonicalTextureTotals.runtimeTextures,
  activeRoutePrimitiveCount: activeRouteResourceTotals.primitiveCount,
  activeRouteVertexCount: activeRouteResourceTotals.vertexCount,
  activeRouteTriangleCount: activeRouteResourceTotals.triangleCount,
  activeRouteUsedTextureCount: activeRouteResourceTotals.usedTextureCount,
  knownLayoutTobRecordCount: totalLayoutRecordCount,
  validLayoutTobRecordCount: totalValidLayoutRecordCount,
  invalidTobRecordCount: invalidTobRecords.length,
  unknownTypeTobRecordCount: totalUnknownTypeRecordCount,
  footprintOverlapCount: footprintOverlapRows.length,
  footprintOverflowCount: footprintOverflowRows.length,
  nonModernType4RecordCount: type4SpecialRows.length,
  semanticBridgeProjectionValue: semanticBridgeProjection.value,
  npcGroupCount: npcTotalGroups,
  npcGroupsWithMobs: npcTotalGroupsWithMobs,
  npcMobRowCount: npcTotalMobRows,
  npcComparedGroupCount: npcComparedGroups,
  npcOver10Count: npcOutlierRows.length,
  npcMissingTerrainGroupCount: npcMissingTerrainGroups,
  patrolPathCount,
  patrolNodeCount,
  patrolGroupReferenceCount,
  patrolOutlierCount: patrolOutlierRows.length,
  w023AssertionCount: w023AssertionKeys.length,
  w023ScreenshotCount: Object.keys(w023ScreenshotArtifacts).length,
  confirmedVisibleDefectCount: 0,
  copiedE142MappedRowCount: MAPPED_BASELINE_ZONE_IDS.length,
  preservedWebTransformDriftCount: 3_675,
  preservedSourceGeometryDesignCount: 883,
  residualCount: RESIDUAL_CATALOG.length,
  decisionCount: DECISIONS.length,
  findingCount: FINDINGS.length,
  implementationRequirementCount: IMPLEMENTATION_REQUIREMENTS.length,
};

const acceptanceContractDocument = {
  ...documentBase('gayax.e144.active-interior-grounding-baseline-contract.v1'),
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
    environmentOverride: 'GAYAX_E144_OUTPUT_DIR',
  },
  requiredCommands: [
    'node --check gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs',
    'node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs --write',
    'node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs --write',
    'node gayax-web/scripts/verify-e144-active-interior-grounding-baseline.mjs',
    'node --test gayax-web/test/rf-e144-active-interior-grounding-baseline.test.js',
  ],
  requiredAssertions: {
    pinnedInputsAndSources: {
      primaryInputCount: Object.keys(frozenInputs).length,
      primaryInputBytes,
      supplementalInputCount: Object.keys(supplementalInputs).length,
      supplementalInputBytes,
      totalPinnedBytes: primaryInputBytes + supplementalInputBytes,
      workspaceSourceCount: Object.keys(workspaceSources).length,
      sourceAnchorCount: sourceAnchors.length,
      screenshotsVerified: Object.keys(w023ScreenshotArtifacts).length,
    },
    identityAuthorityAndResources: {
      canonicalSceneIds: [...EXPECTED_CANONICAL_SCENE_IDS],
      activeInteriorIds: [...EXPECTED_ACTIVE_INTERIOR_IDS],
      activeZoneIds: [...EXPECTED_ACTIVE_ZONE_IDS],
      aliases: { ...EXPECTED_ALIASES },
      serverOnlyShadowIds: [...EXPECTED_SHADOW_IDS],
      overlay420RecordKind:
        authorityModel.overlays?.zone420?.shadowRecord?.recordKind,
      canonicalTextureTotals,
      activeRouteResourceTotals,
      indoorRowCount: indoorRows.length,
      indoorMissingActiveInteriorIds: indoorContract.missingActiveInteriorIds,
    },
    transformAndTerrain: {
      commonTransform: {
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
      translationFormula: transformCoordinateContract.translationFormula,
      elevationFormula: transformCoordinateContract.elevationFormula,
      boundsOverflowOnlyZoneId: '120',
      zone120BoundsOverflow:
        activeInteriorWorlds['120'].boundsOverflow,
      serverTerrainPresentIds: terrainContract.serverTerrainPresentIds,
      serverTerrainMissingIds: terrainContract.serverTerrainMissingIds,
      clientTerrainRegisteredIds: clientTerrainIds,
      activeInteriorsWithClientTerrain:
        terrainContract.activeInteriorsWithClientTerrain,
    },
    tobAndFootprint: {
      tobTotals: coverageAggregate.tob,
      invalidRecords: invalidTobRecords,
      elevationStatistics:
        EXPECTED_CANONICAL_SCENE_IDS.map((zoneId) => ({
          zoneId,
          pre: tobAuditsByZone[zoneId].elevationDeltas.preOrigin.statistics,
          rendered:
            tobAuditsByZone[zoneId].elevationDeltas.renderedWorld.statistics,
          terrain:
            tobAuditsByZone[zoneId].knownElevationVersusServerTerrain,
        })),
      footprintOverlapCount: footprintOverlapRows.length,
      footprintOverflowCount: footprintOverflowRows.length,
      footprintOverlapByZone,
      footprintOverflowByZone,
      footprintOverlapByPairClass,
      overflowRecordKeys: footprintOverflowRows.map((row) => (
        `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
      )),
    },
    type4BridgeNpcPatrol: {
      nonModernType4Count: type4SpecialRows.length,
      exactE88Join: true,
      type4ByZone,
      semanticBridgeProjection,
      npcTotals: npcComparisonTotals,
      npcMissingTerrainRows: npcMissingTerrainRows.map((row) => ({
        zoneId: row.zoneId,
        groups: row.observedPopulation.groups,
        groupsWithMobs: row.observedPopulation.groupsWithMobs,
        comparison: row.comparison,
        blocker: row.blocker,
      })),
      patrolTotals: patrolComparisonTotals,
      patrolOutlierRows,
      patrolPath3210005: {
        nodeCount: path3210005.nodeCount,
        spawnGroupReferenceCount:
          path3210005.spawnGroupReferenceCount,
      },
    },
    mergedCoverageAndW023: {
      mergedZoneCount: mergedZoneRows.length,
      mappedBaselineRowCount:
        mergedZoneRows.filter((row) => row.mappedBaselineZone === true).length,
      interiorBaselineRowCount:
        mergedZoneRows.filter((row) => (
          row.auditStatus
            === 'audited-active-interior-static-baseline-runtime-open'
        )).length,
      e142RowsCopiedUnchanged: true,
      mismatchSplit:
        activeInteriorCoverageMatrixDocument.e142BaselinePreservation
          .mismatchSplit,
      w023Status: w023Report.status,
      w023AssertionCount: w023AssertionKeys.length,
      w023AllAssertionsTrue: w023AssertionKeys.every(
        (key) => w023Report.assertions[key] === true,
      ),
      w023ScreenshotCount: Object.keys(w023ScreenshotArtifacts).length,
      w023AllScreenshots1440x900: true,
      zone131HistoricalSequence:
        w023ZoneSnapshots['131'].historicalSequence,
      confirmedVisibleDefects: 0,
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
  ...documentBase('gayax.e144.active-interior-grounding-baseline-evidence.v1'),
  evidenceGrades: {
    A:
      '80 primary frozen inputs, two supplemental inputs, 14 workspace source snapshots and 14 anchors, canonical model geometry decoding, TOB records, W023 PNG hashes and dimensions.',
    'A/B-static':
      'Deterministic recomputation of active 17 authority, canonical and active-route resources, current transforms, TOB nearest-vertex/elevation statistics, footprints, type4/specials, NPC, patrol and merged coverage rows.',
    C:
      'Footprint AABB overlap/overflow screening, fixed-frame W023 screenshots and original-runtime NPC/patrol semantics remain screening or open evidence.',
  },
  commonProvenance: {
    generatedBy: scriptRelativePath,
    inputKeys: Object.keys(frozenInputs),
    supplementalInputKeys: Object.keys(supplementalInputs),
    screenshotNames: Object.keys(w023ScreenshotArtifacts),
    workspaceSnapshotPaths: Object.values(workspaceSources).map(
      (source) => source.path,
    ),
    reportPath: reportRelativePath,
    outputDirectory: outputDirectoryRelative,
    generationOrder: [
      'validate output-directory exact-set shape before computation',
      'hash and verify 80 primary and two supplemental inputs',
      'decode nine canonical model packages and recompute active-route resource totals',
      'recompute 11 interior transforms, terrain presence, TOB, footprints, type4, NPC and patrol facts',
      'verify 11 W023 screenshots and diagnostics without launching a browser',
      'merge 17 active-zone rows with E142 six-row semantic preservation',
      'emit six deterministic JSON documents with manifest self-exclusion and byte-exact readback',
    ],
    issuePolicy:
      'Issue #111 is metadata only; no network, GitHub, VM, browser, GUI, service, client execution, or Git write operation is performed.',
  },
  inputs: frozenInputs,
  supplementalInputs,
  inputSummary: {
    primaryInputCount: Object.keys(frozenInputs).length,
    supplementalInputCount: Object.keys(supplementalInputs).length,
    primaryInputBytes,
    supplementalInputBytes,
    totalInputBytes: primaryInputBytes + supplementalInputBytes,
  },
  screenshots: w023ScreenshotArtifacts,
  workspaceSources,
  sourceAnchors,
  sourceTransformEvidence: {
    identityAuthorityContract,
    indoorContract,
    resources: sourceTransformContractDocument.resources,
    terrain: terrainContract,
    transform: transformCoordinateContract,
    historicalBoundaries: sourceTransformContractDocument.historicalBoundaries,
  },
  groundingEvidence: {
    tob: {
      totals: coverageAggregate.tob,
      invalidRecords: invalidTobRecords,
      perZone: EXPECTED_CANONICAL_SCENE_IDS.map(
        (zoneId) => tobAuditsByZone[zoneId],
      ),
      validRecordRowsByZone: validTobRecordsByZone,
    },
    footprint: {
      overlapSummary: {
        total: footprintOverlapRows.length,
        byZone: footprintOverlapByZone,
        byPairClass: footprintOverlapByPairClass,
        classification: 'C-aabb-overlap-screening-not-triangle-collision',
      },
      overlapRows: footprintOverlapRows,
      overflowSummary: {
        total: footprintOverflowRows.length,
        byZone: footprintOverflowByZone,
        classification: 'footprint-outside-presentation-mapped-bounds',
      },
      overflowRows: footprintOverflowRows,
    },
    type4: {
      specialsTable: groundingCandidateMatrixDocument.type4AndSpecials
        .specialsTable,
      nonModernType4RecordCount: type4SpecialRows.length,
      exactE88Join: true,
      rows: type4SpecialRows,
      e88Rows: e88Type4Rows,
    },
    semanticBridgeProjection,
    npc: {
      totals: npcComparisonTotals,
      perZone: npcAuditsByZone,
      outlierRows: npcOutlierRows,
      missingTerrainRows: npcMissingTerrainRows,
    },
    patrol: {
      totals: patrolComparisonTotals,
      byZone: patrolByZone,
      perZone: patrolAuditsByZone,
      outlierRows: patrolOutlierRows,
      path3210005: groundingCandidateMatrixDocument.patrolGrounding
        .path3210005,
      unreferencedPaths:
        groundingCandidateMatrixDocument.patrolGrounding.unreferencedPaths,
    },
    w023FixedFrameEvidence:
      groundingCandidateMatrixDocument.w023FixedFrameEvidence,
  },
  active17Evidence: {
    coverage: activeInteriorCoverageMatrixDocument.coverage,
    authority: activeInteriorCoverageMatrixDocument.authority,
    aggregate: activeInteriorCoverageMatrixDocument.aggregate,
    rows: mergedZoneRows,
    fullMatrixArtifact:
      `${outputDirectoryRelative}/active-interior-coverage-matrix.json`,
  },
  artifactIndex: {
    acceptanceContract: `${outputDirectoryRelative}/acceptance-contract.json`,
    activeInteriorCoverageMatrix:
      `${outputDirectoryRelative}/active-interior-coverage-matrix.json`,
    evidence: `${outputDirectoryRelative}/evidence.json`,
    groundingCandidateMatrix:
      `${outputDirectoryRelative}/grounding-candidate-matrix.json`,
    sourceTransformContract:
      `${outputDirectoryRelative}/source-transform-contract.json`,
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
    'active-interior-coverage-matrix.json',
    stableJson(activeInteriorCoverageMatrixDocument),
  ],
  ['evidence.json', stableJson(evidenceDocument)],
  [
    'grounding-candidate-matrix.json',
    stableJson(groundingCandidateMatrixDocument),
  ],
  [
    'source-transform-contract.json',
    stableJson(sourceTransformContractDocument),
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
  ...documentBase('gayax.e144.active-interior-grounding-baseline-manifest.v1'),
  artifact: 'gayax-e144-active-interior-grounding-baseline-manifest',
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  outputDirectory: outputDirectoryRelative,
  inputs: frozenInputs,
  supplementalInputs,
  inputSummary: evidenceDocument.inputSummary,
  screenshots: w023ScreenshotArtifacts,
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
  assertEqual(`outputs.json.${fileName}.evidenceId`, document.evidenceId, 'E144');
  assertEqual(`outputs.json.${fileName}.round`, document.round, 111);
  assertEqual(`outputs.json.${fileName}.issue`, document.issue, 111);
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
assertJsonEqual(
  'readback.manifestAssertionSummaryMatchesAcceptance',
  onDiskManifest.assertionSummary,
  onDiskAcceptance.assertionSummary,
);
assertJsonEqual(
  'readback.manifestAssertionsMatchAcceptance',
  onDiskManifest.assertions,
  onDiskAcceptance.assertions,
);
assertJsonEqual(
  'readback.manifestAssertionSummaryMatchesEvidence',
  onDiskManifest.assertionSummary,
  onDiskEvidence.summary.preSerializationAssertionSummary,
);
assertJsonEqual(
  'readback.manifestAssertionsMatchEvidence',
  onDiskManifest.assertions,
  onDiskEvidence.assertions,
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
  coverage: {
    activeZoneCount: EXPECTED_ACTIVE_ZONE_IDS.length,
    mappedBaselineZoneCount: MAPPED_BASELINE_ZONE_IDS.length,
    activeInteriorBaselineZoneCount: EXPECTED_ACTIVE_INTERIOR_IDS.length,
    canonicalSceneCount: EXPECTED_CANONICAL_SCENE_IDS.length,
    aliasRouteCount: Object.keys(EXPECTED_ALIASES).length,
    serverOnlyShadowCount: EXPECTED_SHADOW_IDS.length,
    serverTerrainPresentCount:
      terrainContract.serverTerrainPresentIds.length,
    serverTerrainMissingCount:
      terrainContract.serverTerrainMissingIds.length,
    clientTerrainAbsentActiveInteriorCount:
      EXPECTED_ACTIVE_INTERIOR_IDS.length
      - terrainContract.activeInteriorsWithClientTerrain.length,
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
