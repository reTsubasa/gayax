#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 86,
  evidenceId: 'E131',
  route: 'RR-06',
  relatedRoutes: Object.freeze(['RR-07', 'RR-02']),
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e131-map-scene-grounding.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e131-map-scene-grounding';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e131-map-scene-grounding');
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-86-RR-06-RR-07-RR-02-E131-W019场景组装实例变换接地与室内接线静态闭环.md';
const reportPath = path.join(repoRoot, reportRelativePath);
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((argument) => argument !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'fixtures.json',
  'grounding-root-cause.json',
  'interior-wiring-matrix.json',
  'manifest.json',
  'scene-transform-contract.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const round = (value, digits = 6) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
};
const roundArray = (values, digits = 6) => Array.from(values, (value) => round(value, digits));
const roundPoint = (point, digits = 6) => point.map((value) => round(value, digits));
const approxEqual = (left, right, tolerance = 1e-6) => (
  Number.isFinite(Number(left))
  && Number.isFinite(Number(right))
  && Math.abs(Number(left) - Number(right)) <= tolerance
);

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
  if (!condition) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  check(id, Object.is(actual, expected), detail ?? `${actual} == ${expected}`);
}
function assertApprox(id, actual, expected, tolerance = 1e-6, detail = null) {
  check(
    id,
    approxEqual(actual, expected, tolerance),
    detail ?? `${actual} ~= ${expected} (tol ${tolerance})`,
  );
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
}

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/fixtures.json`,
    `${outputDirectoryRelative}/grounding-root-cause.json`,
    `${outputDirectoryRelative}/interior-wiring-matrix.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/scene-transform-contract.json`,
    reportRelativePath,
  ],
  notModified: [
    'runtime source code',
    'client binary and Resource assets',
    'imported environment, content, and etc-zone archives',
    'E132 zone identity and geometry artifacts',
    'W019-R06 open water-runtime residual artifacts (no assigned owner)',
    'Portal and CreateLocation W019-R08 artifacts',
    'shared evidence ledger, route table, scorecard, CSV, release versions, and Git history',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'live database execution',
    'packet capture',
    'runtime load of the client binary',
    'modification of renderer transforms or grounding outputs',
  ],
});

const FROZEN_INPUT_SPECS = Object.freeze({
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  etcGrs: {
    role: 'canonical-client-interior-scene-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'Resource',
      'Zone',
      'etc.grs',
    ),
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
  },
  etcPngGrs: {
    role: 'canonical-client-interior-png-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_png.grs',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'Resource',
      'Zone',
      'etc_png.grs',
    ),
    bytes: 7_032_078,
    sha256: 'de6b943f6e2c86badc251f33adb883ecddec4228d68866d69301ba29f107639a',
  },
  etcDdsGrs: {
    role: 'canonical-client-interior-dds-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_dds.grs',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'Resource',
      'Zone',
      'etc_dds.grs',
    ),
    bytes: 11_148_360,
    sha256: 'b0a93b6e7e17597b2df485c6eb412d141da67e832ecfe8ec99a1345087536578',
  },
  environmentArchive: {
    role: 'imported-environment-layout-and-out-of-bounds-archive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-environment.json'),
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  contentArchive: {
    role: 'imported-zone-and-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  etcZoneManifest: {
    role: 'imported-interior-scene-manifest',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones.json'),
    bytes: 321_794,
    sha256: 'd1231340904ba3aff29453994d178fa768f326573681d2809262e33c7a0cd699',
  },
  indoorText: {
    role: 'client-indoor-zone-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'indoor.txt'),
    bytes: 320,
    sha256: '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
  treesText: {
    role: 'client-tree-model-table',
    logicalPath: 'gayax-web/imports/gayax-tobjects/text/trees/trees.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-tobjects',
      'text',
      'trees',
      'trees.txt',
    ),
    bytes: 789,
    sha256: '42063e35a00a77f85c010900130bd3a8915308a6e920c5ddadfe585cfda1986d',
  },
  specialsText: {
    role: 'client-special-model-table',
    logicalPath: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-tobjects',
      'text',
      'specials',
      'specials.txt',
    ),
    bytes: 2_706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  },
  model120: {
    role: 'archived-interior-model-z120',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/models/z120.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', 'z120.json'),
    bytes: 1_336_870,
    sha256: '25a36ec5a279691afeb8020df4e642926bc51f04f983e9b06a5934845589d0e2',
  },
  model220: {
    role: 'archived-interior-model-z220',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/models/z220.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', 'z220.json'),
    bytes: 7_859_849,
    sha256: '60184a68541a186bec6ec25d459c28db551bdc93db153f39a9b2015d27dc6654',
  },
  model320: {
    role: 'archived-interior-model-z320',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/models/z320.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', 'z320.json'),
    bytes: 3_905_268,
    sha256: '8a61545e639446f61ebeaea1f3615d6d3ccda910a823d12b74aabae744979f2d',
  },
  model520: {
    role: 'archived-interior-model-z520',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/models/z520.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'models', 'z520.json'),
    bytes: 1_407_163,
    sha256: '7f905ac0b57294eb0a18ef0844a6787c8e29862b424b1d95882ee74354289f87',
  },
  e121Matrix: {
    role: 'e121-zone-content-matrix-corroboration',
    logicalPath: 'gayax-web/output/reverse-e121-zone-content-matrix/matrix.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e121-zone-content-matrix', 'matrix.json'),
    bytes: 831_761,
    sha256: '2070327907f656709629efb93145b85b9d4e9921d4435d244cf716c0eb53a4a3',
  },
  nif120: {
    role: 'archived-source-z120-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/z120.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'z120.nif'),
    bytes: 1_563_380,
    sha256: '8f40615974af6357c6ab3c229f904ac0078992d987c10a7b1cfefe828381fe3e',
  },
  nif220: {
    role: 'archived-source-z220-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/z220.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'z220.nif'),
    bytes: 5_192_074,
    sha256: 'c0357a575cf5e1b789083fb1694bac8a99021d6ee75ac2790e0e1bd4f7201187',
  },
  nif320: {
    role: 'archived-source-z320-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/z320.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'z320.nif'),
    bytes: 3_170_559,
    sha256: '8510e79d9e624d287ed1605607a00b048dd8aced080811b083a5855fccc3a1f0',
  },
  nif520: {
    role: 'archived-source-z520-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/z520.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'z520.nif'),
    bytes: 1_457_191,
    sha256: '9fc97de30c734e55292e58da82904956e187d5cbbc2890b44d711557323a7ce3',
  },
  auxiliaryNif220: {
    role: 'archived-auxiliary-v220-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/v220.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'v220.nif'),
    bytes: 200_018,
    sha256: 'c792fca1dbe686cb0778b0aecd9ae5a6585422054b3698b05f7490213129b807',
  },
  auxiliaryNif520: {
    role: 'archived-auxiliary-v520-nif',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/nif/v520.nif',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'nif', 'v520.nif'),
    bytes: 125_826,
    sha256: '46537c14578fa5c8d72c720da66be7fb8ef8b3e1675258ac13a025bcda91db66',
  },
  raw220: {
    role: 'archived-raw-v220-height-sample',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/raw/v220.raw',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'raw', 'v220.raw'),
    bytes: 821_762,
    sha256: '3aed8cd22bef7213aebeabcb1abcb08123270f5939af0a39f1bb4664454d372b',
  },
  raw320: {
    role: 'archived-raw-v320-height-sample',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/raw/v320.raw',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'raw', 'v320.raw'),
    bytes: 821_762,
    sha256: '9370c4aa730e112de03ecca0e499155dcf49be5d635874f36dc8c991ed91e1bd',
  },
  raw520: {
    role: 'archived-raw-v520-height-sample',
    logicalPath: 'gayax-web/imports/gayax-etc-zones/source/raw/v520.raw',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones', 'source', 'raw', 'v520.raw'),
    bytes: 821_762,
    sha256: 'e05ee7a5dab298fdbf02502e27c62ac0bf70a580e17a95f4c53a172daa980dff',
  },
});

const WORKSPACE_SPECS = Object.freeze({
  environmentLayout: {
    role: 'runtime-environment-modern-zone-compositions',
    logicalPath: 'gayax-web/src/environment-layout.js',
    filePath: path.join(projectRoot, 'src', 'environment-layout.js'),
  },
  clientMapPlacement: {
    role: 'canonical-and-legacy-base-map-membership',
    logicalPath: 'gayax-web/src/client-map-placement.js',
    filePath: path.join(projectRoot, 'src', 'client-map-placement.js'),
  },
  mapZoneAuthority: {
    role: 'canonical-zone-authority-and-499-composition',
    logicalPath: 'gayax-web/src/map-zone-authority.js',
    filePath: path.join(projectRoot, 'src', 'map-zone-authority.js'),
  },
  environmentAssets: {
    role: 'runtime-environment-scene-layout-reader',
    logicalPath: 'gayax-web/src/environment-assets.js',
    filePath: path.join(projectRoot, 'src', 'environment-assets.js'),
  },
  environmentMesh: {
    role: 'environment-elevation-and-pivot-mesh-builder',
    logicalPath: 'gayax-web/src/environment-mesh.js',
    filePath: path.join(projectRoot, 'src', 'environment-mesh.js'),
  },
  worlds: {
    role: 'runtime-world-assembly-and-interior-transform',
    logicalPath: 'gayax-web/src/worlds.js',
    filePath: path.join(projectRoot, 'src', 'worlds.js'),
  },
  sceneGroundingQa: {
    role: 'diagnostic-environment-npc-patrol-grounding-auditor',
    logicalPath: 'gayax-web/src/scene-grounding-qa.js',
    filePath: path.join(projectRoot, 'src', 'scene-grounding-qa.js'),
  },
  etcZoneAssets: {
    role: 'runtime-interior-scene-manifest-reader',
    logicalPath: 'gayax-web/src/etc-zone-assets.js',
    filePath: path.join(projectRoot, 'src', 'etc-zone-assets.js'),
  },
  nifFormat: {
    role: 'nif-root-and-scene-lod-parser',
    logicalPath: 'gayax-web/src/nif-format.js',
    filePath: path.join(projectRoot, 'src', 'nif-format.js'),
  },
  gameData: {
    role: 'zone-and-spawn-group-data-reader',
    logicalPath: 'gayax-web/src/game-data.js',
    filePath: path.join(projectRoot, 'src', 'game-data.js'),
  },
  terrain: {
    role: 'terrain-layout-reader',
    logicalPath: 'gayax-web/src/terrain.js',
    filePath: path.join(projectRoot, 'src', 'terrain.js'),
  },
  terrainHeight: {
    role: 'bilinear-terrain-height-sampler',
    logicalPath: 'gayax-web/src/terrain-height.js',
    filePath: path.join(projectRoot, 'src', 'terrain-height.js'),
  },
  clientTerrain: {
    role: 'aligned-client-terrain-reader',
    logicalPath: 'gayax-web/src/client-terrain.js',
    filePath: path.join(projectRoot, 'src', 'client-terrain.js'),
  },
  clientMap: {
    role: 'client-map-reader',
    logicalPath: 'gayax-web/src/client-map.js',
    filePath: path.join(projectRoot, 'src', 'client-map.js'),
  },
  clientDetail: {
    role: 'client-detail-reader',
    logicalPath: 'gayax-web/src/client-detail.js',
    filePath: path.join(projectRoot, 'src', 'client-detail.js'),
  },
  travelNetwork: {
    role: 'travel-network-reader',
    logicalPath: 'gayax-web/src/travel-network.js',
    filePath: path.join(projectRoot, 'src', 'travel-network.js'),
  },
  villageProps: {
    role: 'starter-village-prop-layout-reader',
    logicalPath: 'gayax-web/src/village-prop-placement.js',
    filePath: path.join(projectRoot, 'src', 'village-prop-placement.js'),
  },
  worldRenderer: {
    role: 'runtime-environment-and-interior-matrix-builder',
    logicalPath: 'gayax-web/public/world-renderer.js',
    filePath: path.join(projectRoot, 'public', 'world-renderer.js'),
  },
  etcZoneImporter: {
    role: 'runtime-independent-etc-zone-importer-reference',
    logicalPath: 'gayax-web/scripts/import-gayax-etc-zones.js',
    filePath: path.join(projectRoot, 'scripts', 'import-gayax-etc-zones.js'),
  },
  grsReader: {
    role: 'grs-index-reader',
    logicalPath: 'gayax-web/scripts/grs.js',
    filePath: path.join(projectRoot, 'scripts', 'grs.js'),
  },
  patrolArchive: {
    role: 'patrol-node-source-archive',
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-patrol-nodes.json'),
  },
  w019Audit: {
    role: 'w019-residual-ledger-cross-check',
    logicalPath: 'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
    filePath: path.join(
      projectRoot,
      'output',
      'forward-rf-w019-map-fidelity',
      'map-fidelity-audit.json',
    ),
  },
  w011WorldQa: {
    role: 'w011-world-qa-cross-check',
    logicalPath: 'gayax-web/output/forward-rf-w011-world-qa/world-qa.json',
    filePath: path.join(
      projectRoot,
      'output',
      'forward-rf-w011-world-qa',
      'world-qa.json',
    ),
  },
});

const IGNORED_WORKSPACE_INPUT_KEYS = Object.freeze([
  'patrolArchive',
  'w019Audit',
  'w011WorldQa',
]);
const DIRECT_IGNORED_INPUTS = Object.freeze([
  ...Object.entries(FROZEN_INPUT_SPECS).map(([key, spec]) => Object.freeze({
    key,
    logicalPath: spec.logicalPath,
    bytes: spec.bytes,
    sha256: spec.sha256,
    ignoredByGit: true,
  })),
  ...IGNORED_WORKSPACE_INPUT_KEYS.map((key) => {
    const spec = WORKSPACE_SPECS[key];
    return Object.freeze({
      key,
      logicalPath: spec.logicalPath,
      ignoredByGit: true,
    });
  }),
]);
const ALL_REQUIRED_INPUT_SPECS = Object.freeze([
  ...Object.entries(FROZEN_INPUT_SPECS).map(([key, spec]) => Object.freeze({
    key,
    logicalPath: spec.logicalPath,
    filePath: spec.filePath,
    ignoredByGit: true,
  })),
  ...Object.entries(WORKSPACE_SPECS).map(([key, spec]) => Object.freeze({
    key,
    logicalPath: spec.logicalPath,
    filePath: spec.filePath,
    ignoredByGit: IGNORED_WORKSPACE_INPUT_KEYS.includes(key),
  })),
]);
const IGNORED_INPUT_RECOVERY = Object.freeze({
  schema: 'gayax.e131.ignored-input-recovery.v1',
  currentWorkspaceMode: 'local-static-evidence-snapshot',
  cleanCheckout: Object.freeze({
    independentlyRerunnable: false,
    status: 'blocked-until-ignored-inputs-restored',
    reason:
      'The repository ignores the client tree, extracted server/client imports, and generated output trees; Git alone cannot satisfy the E131 input preconditions.',
  }),
  gitignoreRules: Object.freeze([
    'Gayax辉煌客户端/',
    'Gayax辉煌服务端/',
    'gayax-web/imports/',
    'gayax-web/output/',
  ]),
  requiredExternalRoots: Object.freeze([
    Object.freeze({
      path: 'Gayax辉煌客户端/Gayax辉煌客户端',
      role: 'authoritative client PE32 and GRS resource root',
      requiredAction: 'restore an authorized read-only snapshot before running importers',
    }),
    Object.freeze({
      path: 'Gayax辉煌服务端',
      role: 'authoritative server VMDK/source root used to prepare ignored imports/gayax-server snapshots',
      requiredAction:
        'restore an authorized snapshot; package.json has no importer that creates the full gayax-server tree',
    }),
    Object.freeze({
      path: 'gayax-web/imports/gayax-server',
      role: 'server text and MySQL archive inputs consumed by content, patrol, terrain, object, and E121 generators',
      requiredAction: 'restore from the authorized ignored snapshot; no package.json importer generates this tree',
    }),
    Object.freeze({
      path: 'gayax-web/output',
      role: 'ignored upstream reports required by W011/W019 plus E131 exact-set outputs',
      requiredAction: 'restore or regenerate prerequisite outputs before W011/W019/E131',
    }),
  ]),
  directIgnoredInputs: DIRECT_IGNORED_INPUTS,
  directGeneratedPrerequisites: Object.freeze([
    Object.freeze({
      path: 'gayax-web/output/reverse-e121-zone-content-matrix/matrix.json',
      generator: 'node scripts/verify-e121-zone-content-matrix.mjs --write',
      notes:
        'Requires restored imports/gayax-server, client resources, and GAYAX_E121_RAW_ZONED_ROOT (or the matching external zoned snapshot).',
    }),
    Object.freeze({
      path: 'gayax-web/output/forward-rf-w011-world-qa/world-qa.json',
      generator: 'node scripts/zone-world-integrity-qa.mjs --write',
      notes:
        'Requires restored/regenerated imports and upstream output reports including seam, water, E94, E103, and E116 evidence.',
    }),
    Object.freeze({
      path: 'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
      generator: 'node scripts/verify-rf-w019-map-fidelity.mjs --write',
      notes:
        'Run after W011; its manifest records the exact ignored inputs and upstream E121/E122/E123/E126/E94/E103/E116/water/seam/Playwright prerequisites.',
    }),
  ]),
  verifiedUpstreamGeneratorChain: Object.freeze([
    'node scripts/verify-dynamic-scene-doors.mjs --write -> output/reverse-e94-dynamic-scene-doors/patrol-water-census.json (GAYAX_E94_* overrides available)',
    'node scripts/verify-zone599-water-contract.mjs --write -> output/reverse-e103-zone599-water/tinfo-water-contract.json (consumes E94; GAYAX_E103_* overrides available)',
    'node scripts/verify-e116-world-runtime.mjs --write -> output/reverse-e116-world-runtime/dynamic-type4-water-contract.json (consumes E94/E103; GAYAX_E116_SERVER_ROOT override available)',
    'node scripts/map-seam-qa.mjs -> output/playwright/map-seam-qa-report.json (requires gayax-client-map.json)',
    'node output/all-zone-map-audit/seam-color-audit.mjs -> output/all-zone-map-audit/seam-color-audit.json (generator is itself ignored; restore it and prior map seam report on a clean checkout)',
    'node scripts/water-world-qa.mjs -> output/playwright/water-world-qa-report.json',
    'node scripts/verify-e121-zone-content-matrix.mjs --write (requires GAYAX_CLIENT_DIR/GAYAX_E121_RAW_ZONED_ROOT for non-default temp zoned data)',
    'node scripts/verify-e122-zone-split-resolution.mjs --write (currently hardcodes os.tmpdir()/gayax-re/.../zoned with no env override)',
    'node scripts/verify-e123-zone-map-ui-announcement.mjs --write (consumes canonical client/imports)',
    'node scripts/verify-e126-map-consumers.mjs --write (consumes canonical client/imports and E123)',
  ]),
  documentedRebuildOrder: Object.freeze([
    Object.freeze({
      order: 1,
      action:
        'restore authorized snapshots of the client root, server/VMDK source, imports/gayax-server, ignored upstream output dependencies, and run npm install in gayax-web',
    }),
    Object.freeze({
      order: 2,
      cwd: 'gayax-web',
      command: 'npm run import:client',
      prerequisites: ['Gayax辉煌客户端/Gayax辉煌客户端'],
      outputs: ['imports/gayax-client/lang/936/indoor.txt and related client tables'],
    }),
    Object.freeze({
      order: 3,
      cwd: 'gayax-web',
      command: 'npm run import:content',
      prerequisites: ['imports/gayax-server', 'import:client outputs'],
      outputs: ['imports/gayax-content.json'],
    }),
    Object.freeze({
      order: 4,
      cwd: 'gayax-web',
      command: 'npm run import:client-map',
      prerequisites: ['imports/gayax-content.json', 'client binary and GRS resources'],
      outputs: ['imports/gayax-client-map.json', 'imports/gayax-client/map/tob/*.tob'],
    }),
    Object.freeze({
      order: 5,
      cwd: 'gayax-web',
      command: 'npm run import:environment',
      prerequisites: ['gayax-content.json', 'gayax-client/map/tob', 'client TObjects GRS'],
      outputs: ['imports/gayax-environment.json'],
    }),
    Object.freeze({
      order: 6,
      cwd: 'gayax-web',
      command: 'npm run import:etc-zones',
      prerequisites: ['client Zone GRS resources'],
      outputs: ['imports/gayax-etc-zones.json', 'imports/gayax-etc-zones/models/*.json', 'imports/gayax-etc-zones/source/**'],
    }),
    Object.freeze({
      order: 7,
      cwd: 'gayax-web',
      command: 'npm run import:patrol-nodes',
      prerequisites: [
        'imports/gayax-content.json',
        'restored imports/gayax-server and server VMDK snapshot',
      ],
      outputs: ['imports/gayax-patrol-nodes.json'],
    }),
    Object.freeze({
      order: 8,
      action:
        'Generate or restore the remaining W011/W019 imports (import:objects, import:terrain, import:client-terrain, import:water, import:zoning-points) and upstream evidence outputs; package scripts do not declare a complete topological DAG, so validate restored snapshots before relying on a from-scratch rebuild.',
    }),
    Object.freeze({
      order: 9,
      action:
        'Run/restore the verified upstream chain E94 -> E103 -> E116, map seam -> seam-color, water-world QA, E121, and E122; E121 has explicit env overrides, while E122 currently depends on an external temp zoned snapshot.',
    }),
    Object.freeze({
      order: 10,
      cwd: 'gayax-web',
      command: 'node scripts/zone-world-integrity-qa.mjs --write',
      prerequisites: [
        'restored/regenerated imports',
        'seam-color, water-world QA, E94, E103, and E116 outputs',
      ],
      outputs: ['output/forward-rf-w011-world-qa/world-qa.json', 'output/forward-rf-w011-world-qa/world-qa.md'],
    }),
    Object.freeze({
      order: 11,
      cwd: 'gayax-web',
      command: 'node scripts/verify-rf-w019-map-fidelity.mjs --write',
      prerequisites: [
        'W011 output',
        'E121/E122/E123/E126 outputs',
        'E94/E103/E116, seam-color, water-world QA, and W019 manifest inputs',
      ],
      outputs: [
        'output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
        'output/forward-rf-w019-map-fidelity/map-fidelity-audit.md',
        'output/forward-rf-w019-map-fidelity/manifest.json',
      ],
    }),
    Object.freeze({
      order: 12,
      cwd: 'gayax-web',
      command: 'node scripts/verify-e131-map-scene-grounding.mjs --write',
      prerequisites: ['all direct ignored inputs restored', 'W019 and W011 outputs regenerated'],
      outputs: ['output/reverse-e131-map-scene-grounding/*.json'],
    }),
  ]),
  cleanRebuildCaveat:
    'No tracked script recreates the ignored server snapshot, ignored seam-color generator, browser/guest evidence reports, or every W019 upstream output; E122 also hardcodes a temp zoned path with no env override. Those must be restored from validated snapshots on a clean checkout; independent repository-only rerun is therefore not claimed.',
});

function inspectInputPreconditions() {
  const issues = [];
  for (const spec of ALL_REQUIRED_INPUT_SPECS) {
    try {
      const stat = fs.lstatSync(spec.filePath);
      if (stat.isSymbolicLink()) {
        issues.push({
          key: spec.key,
          logicalPath: spec.logicalPath,
          ignoredByGit: spec.ignoredByGit,
          problem: 'symlink-forbidden',
        });
      } else if (!stat.isFile()) {
        issues.push({
          key: spec.key,
          logicalPath: spec.logicalPath,
          ignoredByGit: spec.ignoredByGit,
          problem: 'not-a-regular-file',
        });
      } else if (stat.size === 0) {
        issues.push({
          key: spec.key,
          logicalPath: spec.logicalPath,
          ignoredByGit: spec.ignoredByGit,
          problem: 'empty-file',
        });
      }
    } catch (error) {
      issues.push({
        key: spec.key,
        logicalPath: spec.logicalPath,
        ignoredByGit: spec.ignoredByGit,
        problem: error?.code === 'ENOENT' ? 'missing' : `lstat-error:${error?.code ?? 'unknown'}`,
      });
    }
  }
  return {
    checked: ALL_REQUIRED_INPUT_SPECS.length,
    ignoredByGit: ALL_REQUIRED_INPUT_SPECS.filter((spec) => spec.ignoredByGit).length,
    issues,
  };
}

const inputPreflight = inspectInputPreconditions();
if (inputPreflight.issues.length > 0) {
  throw new Error(JSON.stringify({
    code: 'E131_REQUIRED_INPUT_PRECONDITION_FAILED',
    message:
      'Required E131 inputs are missing or invalid. A clean checkout must restore ignored client/import/output snapshots before rerunning.',
    preflight: inputPreflight,
    ignoredInputRecovery: IGNORED_INPUT_RECOVERY,
  }, null, 2));
}
assertEqual('input.preflight.requiredCount', inputPreflight.checked, 47);
assertEqual('input.preflight.ignoredCount', inputPreflight.ignoredByGit, 27);

const { readGrsIndex } = await import('./grs.js');
const {
  ETC_ZONE_EXTRA_BLOCK_TYPES,
  ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
} = await import('./import-gayax-etc-zones.js');
const {
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_RAW_NAMES,
  getEtcZoneAssetManifest,
} = await import('../src/etc-zone-assets.js');
const {
  getEnvironmentAssetArchive,
  getEnvironmentSceneLayout,
  getScatterSceneLayout,
  getVegetationSceneLayout,
} = await import('../src/environment-assets.js');
const {
  MODERN_ZONE_COMPOSITIONS,
} = await import('../src/environment-layout.js');
const {
  CANONICAL_ZONE_MEMBERS_BY_WORLD,
} = await import('../src/client-map-placement.js');
const {
  getCanonicalVisualComposition499,
} = await import('../src/map-zone-authority.js');
const {
  collectSceneLods,
  parseNif,
} = await import('../src/nif-format.js');
const {
  auditEnvironmentGrounding,
  auditNpcGrounding,
  auditPatrolGrounding,
  SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
  SCENE_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  SCENE_GROUNDING_BOUNDS_OVERLAP_RULE,
  SCENE_GROUNDING_EVIDENCE,
  SCENE_GROUNDING_RULE,
} = await import('../src/scene-grounding-qa.js');
const {
  INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
  INTERIOR_SCENE_PRESENTATION_SOURCE,
  INTERIOR_SCENE_PRECISION,
  INTERIOR_SCENE_WORLD_SCALE,
  WORLDS,
  buildInteriorSceneTransform,
} = await import('../src/worlds.js');
const {
  ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
  buildEnvironmentModelMatrix,
  buildInteriorSceneModelMatrix,
  resolveEnvironmentPlacement,
} = await import('../public/world-renderer.js');

const frozenArtifacts = {};
const frozenFiles = {};
const parsedModelFiles = {};
for (const [key, spec] of Object.entries(FROZEN_INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  const bufferSha256 = sha256(buffer);
  frozenArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: bufferSha256,
  };
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, bufferSha256, spec.sha256);
  if (key === 'clientBinary') frozenFiles.client = buffer;
  if (key.startsWith('model')) parsedModelFiles[key.slice(5)] = JSON.parse(buffer.toString('utf8'));
}

const observedWorkspaceInputs = {};
const workspaceTexts = {};
const workspaceBuffers = {};
for (const [key, spec] of Object.entries(WORKSPACE_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  workspaceBuffers[key] = buffer;
  observedWorkspaceInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  check(`workspace.${key}.nonempty`, buffer.length > 0, `${buffer.length} bytes`);
  if (key !== 'patrolArchive' && key !== 'w019Audit' && key !== 'w011WorldQa') {
    workspaceTexts[key] = buffer.toString('utf8');
  }
}

function sourceMatch(key, pattern) {
  const text = workspaceTexts[key];
  const match = pattern.exec(text);
  if (!match) return null;
  const prefix = text.slice(0, match.index);
  const line = prefix.split('\n').length;
  const lastNewline = prefix.lastIndexOf('\n');
  const column = match.index - lastNewline;
  const sourceLine = text.split('\n')[line - 1];
  return {
    file: observedWorkspaceInputs[key].logicalPath,
    line,
    column,
    match: match[0],
    sourceLine: sourceLine.trim(),
  };
}

const SOURCE_PATTERNS = Object.freeze([
  ['runtime.499Composition', 'environmentLayout', /499:\s*Object\.freeze\(\[400,\s*401,\s*402,\s*403,\s*404,\s*405,\s*406,\s*407,\s*408,\s*409\]\)/s],
  [
    'runtime.canonical499Members',
    'clientMapPlacement',
    /499:\s*Object\.freeze\(\[\s*'400',\s*'401',\s*'402',\s*'403',\s*'404',\s*'405',\s*'406',\s*'407',\s*'408',\s*'409',\s*'410',\s*\]\)/,
  ],
  ['runtime.authority499Composition', 'mapZoneAuthority', /getCanonicalVisualComposition499/],
  ['runtime.legacyEnvironmentRead', 'environmentAssets', /archive\.layoutsByZone\?\.\[normalized\]/],
  ['runtime.vegetationLegacyRead', 'environmentAssets', /getEnvironmentAssetArchive\(\)\.vegetation\?\.layoutsByZone\?\.\[normalized\]/],
  ['runtime.scatterLegacyRead', 'environmentAssets', /getEnvironmentAssetArchive\(\)\.scatter\?\.layoutsByZone\?\.\[normalized\]/],
  ['runtime.environmentSceneAttach', 'worlds', /world\.environmentScene\s*=\s*getEnvironmentSceneLayout\(zone\.id\)/],
  ['runtime.vegetationSceneAttach', 'worlds', /world\.vegetationScene\s*=\s*getVegetationSceneLayout\(zone\.id\)/],
  ['runtime.scatterSceneAttach', 'worlds', /world\.scatterScene\s*=\s*getScatterSceneLayout\(zone\.id\)/],
  ['runtime.interiorPresentationSource', 'worlds', /INTERIOR_SCENE_PRESENTATION_SOURCE\s*=\s*'web-replica-presentation-fit'/],
  ['runtime.meshPreserveOrigin', 'environmentMesh', /preserve-origin/],
  ['runtime.meshTerrainAnchor', 'environmentMesh', /preserve-xz-bottom-y/],
  ['runtime.defaultScale', 'worldRenderer', /ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE\s*=\s*0\.05/],
  ['runtime.quarterTurnModulo', 'worldRenderer', /quarterTurn\s*=\s*\(flags\s*&\s*0xff\)\s*%\s*4/],
  ['runtime.interiorDrawMatrix', 'worldRenderer', /resolveInteriorScenePlacement[\s\S]*?buildInteriorSceneModelMatrix/],
  ['runtime.anchorFlag', 'worldRenderer', /cachedSceneModelRenderData\([\s\S]*?anchorToTerrain\s*=\s*false/],
  ['runtime.groundingGapRule', 'sceneGroundingQa', /const gap\s*=\s*worldY\s*-\s*terrainZ/],
  ['runtime.groundingGradeC', 'sceneGroundingQa', /evidenceGrade:\s*'C'/],
  ['runtime.importerNoBaseTextureSkip', 'etcZoneImporter', /if\s*\(!baseSlot\s*\|\|\s*!baseSlot\.source\)\s*\{[\s\S]*?reason:\s*'no-base-texture'/],
]);

const sourceAnchors = {};
for (const [id, key, pattern] of SOURCE_PATTERNS) {
  const anchor = sourceMatch(key, pattern);
  check(`source.${id}`, Boolean(anchor), `${observedWorkspaceInputs[key].logicalPath} missing ${pattern}`);
  sourceAnchors[id] = anchor;
}

const w019Audit = JSON.parse(workspaceBuffers.w019Audit.toString('utf8'));
const w011WorldQa = JSON.parse(workspaceBuffers.w011WorldQa.toString('utf8'));
check(
  'crosscheck.w019.residualLedgerArray',
  Array.isArray(w019Audit.residualLedger),
  'W019 residualLedger must be an array',
);
const w019ResidualLedgerIds = w019Audit.residualLedger.map((entry) => entry.id);
check(
  'crosscheck.w019.residualLedgerUniqueIds',
  new Set(w019ResidualLedgerIds).size === w019ResidualLedgerIds.length,
  `${w019ResidualLedgerIds.length} entries, ${new Set(w019ResidualLedgerIds).size} unique ids`,
);
for (const [index, entry] of w019Audit.residualLedger.entries()) {
  check(
    `crosscheck.w019.residualLedger.${index}.shape`,
    entry !== null
      && typeof entry === 'object'
      && typeof entry.id === 'string'
      && entry.id.length > 0
      && typeof entry.area === 'string'
      && entry.area.length > 0
      && typeof entry.status === 'string'
      && entry.status.length > 0
      && typeof entry.detail === 'string'
      && entry.detail.length > 0,
    `entry ${index} must have non-empty string id/area/status/detail`,
  );
}
const w019ResidualById = new Map(
  w019Audit.residualLedger.map((entry) => [entry.id, entry]),
);
const EXPECTED_W019_RESIDUALS = Object.freeze({
  'W019-R03': { area: 'zone-499-environment-composition', status: 'open' },
  'W019-R04': { area: 'environment-out-of-bounds-and-unresolved', status: 'open' },
  'W019-R05': { area: 'environment-elevation-rotation-transform', status: 'diagnostic-open' },
  'W019-R06': { area: 'water-runtime-integration', status: 'open' },
  'W019-R15': { area: 'zone-420-shadow-overlay', status: 'open' },
  'W019-R16': { area: 'interior-scene-wiring', status: 'open' },
  'W019-R18': { area: 'scene-grounding-diagnostics', status: 'diagnostic-open' },
});
for (const [id, expected] of Object.entries(EXPECTED_W019_RESIDUALS)) {
  check(`crosscheck.w019.${id}.present`, w019ResidualById.has(id), `residual ${id} in W019 ledger`);
  const residual = w019ResidualById.get(id);
  assertEqual(`crosscheck.w019.${id}.area`, residual.area, expected.area);
  assertEqual(`crosscheck.w019.${id}.status`, residual.status, expected.status);
}
const w019R06 = w019ResidualById.get('W019-R06');
assertJsonEqual(
  'crosscheck.w019.W019-R06.evidence',
  w019R06.evidence,
  {
    archivedNifs: 27,
    runtimeIntegration: {
      rendererWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
    },
  },
);
check(
  'crosscheck.w019.W019-R06.ownerUnassigned',
  typeof w019R06.owner === 'undefined',
  'W019-R06 ledger entry must not claim an owner',
);
const w019R15 = w019ResidualById.get('W019-R15');
assertJsonEqual('crosscheck.w019.W019-R15.evidence', w019R15.evidence, ['420', '410']);
check(
  'crosscheck.w019.W019-R15.serverOnlyShadow',
  /server-only shadow/i.test(w019R15.detail) && /absent from runtime map worlds/i.test(w019R15.detail),
  w019R15.detail,
);
const w019R16 = w019ResidualById.get('W019-R16');
assertJsonEqual(
  'crosscheck.w019.W019-R16.wiredSceneIds',
  w019R16.evidence.wiredSceneIds,
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'crosscheck.w019.W019-R16.unwiredSceneIds',
  w019R16.evidence.unwiredSceneIds,
  ['121', '131', '122', '221', '222', '321', '322'],
);
assertJsonEqual(
  'crosscheck.w019.W019-R16.aliasedSceneIds',
  w019R16.evidence.aliasedSceneIds,
  [
    { zoneId: '122', aliasZoneId: '222' },
    { zoneId: '322', aliasZoneId: '222' },
  ],
);
assertEqual(
  'crosscheck.w019.W019-R16.market420WebSceneWired',
  w019R16.evidence.market420WebSceneWired,
  false,
);
assertEqual(
  'crosscheck.w019.W019-R16.activeInteriorIdentityChecks',
  w019R16.evidence.activeInteriorIdentityChecks.length,
  11,
);
check(
  'crosscheck.w019.W019-R16.zone420NotActive',
  w019R16.evidence.activeInteriorIdentityChecks
    .every((entry) => entry.zoneId !== '420'),
  'Zone 420 must not appear among active interior identity checks',
);
const W019_R06_OWNER_BOUNDARY = Object.freeze({
  residualId: 'W019-R06',
  area: 'water-runtime-integration',
  state: 'open',
  owner: 'unassigned',
  ownerStatus: 'pending-assignment',
  requiredLane: 'independent-forward-water-lane',
  e131Scope: 'static water deletion semantics and importer evidence only',
  e131ClaimsImplementationOrHandoff: false,
});
const w019TrackedLedger = Object.keys(EXPECTED_W019_RESIDUALS).map((id) => {
  const residual = w019ResidualById.get(id);
  return {
    id: residual.id,
    area: residual.area,
    status: residual.status,
    detail: residual.detail,
    evidence: residual.evidence,
    ...(typeof residual.owner === 'undefined' ? {} : { owner: residual.owner }),
  };
});
assertEqual(
  'crosscheck.w011.environmentChecked',
  w011WorldQa.summary.sceneEnvironmentChecked,
  12873,
);
assertEqual(
  'crosscheck.w011.floating',
  w011WorldQa.summary.sceneFloatingCandidates,
  80,
);
assertEqual(
  'crosscheck.w011.penetration',
  w011WorldQa.summary.scenePenetrationCandidates,
  3986,
);
assertEqual('crosscheck.w011.npcOver10', w011WorldQa.summary.npcOver10, 1056);
assertEqual('crosscheck.w011.patrolOver10', w011WorldQa.summary.patrolOver10, 4);

function parsePe32(buffer) {
  check('pe.mz', buffer.toString('ascii', 0, 2) === 'MZ', buffer.subarray(0, 2).toString('ascii'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    'pe.signature',
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    'PE\\0\\0',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const header = sectionTable + index * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
    });
  }
  function virtualAddressToFileOffset(address, required = true) {
    const rva = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
        const offset = section.rawPointer + (rva - section.virtualAddress);
        if (offset < section.rawPointer + section.rawSize) return offset;
      }
    }
    if (required) throw new Error(`PE VA ${hex(address)} is not file-backed`);
    return null;
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    virtualAddressToFileOffset,
  };
}

const client = frozenFiles.client;
const clientPe = parsePe32(client);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);

function clientOffset(address, required = true) {
  return clientPe.virtualAddressToFileOffset(address, required);
}
function clientSlice(address, size) {
  const offset = clientOffset(address);
  return client.subarray(offset, offset + size);
}
function clientCString(address) {
  const offset = clientOffset(address);
  const end = client.indexOf(0, offset);
  return client.subarray(offset, end).toString('latin1');
}
function clientCodeRegion({ name, start, end, expectedBytes, expectedSha256, role }) {
  const startOffset = clientOffset(start);
  const endOffset = clientOffset(end);
  const bytes = client.subarray(startOffset, endOffset + 1);
  const digest = sha256(bytes);
  assertEqual(`code.${name}.bytes`, bytes.length, expectedBytes);
  assertEqual(`code.${name}.sha256`, digest, expectedSha256);
  return {
    name,
    role,
    start: hex(start),
    endInclusive: hex(end),
    bytes: bytes.length,
    sha256: digest,
    match: true,
  };
}

const CODE_REGIONS = [
  ['interiorSceneLoader', 0x0057_a0e0, 0x0057_ac03, 2852, '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc', 'interior NIF/TOB dispatch, direct-child water removal, and raw lookup branch'],
  ['tobObjectLoader', 0x0057_cc70, 0x0057_cfa5, 822, '33dced4578c43fe3439015095a7748fcac961717e93f4c493d7e076b1dfbf911', 'type4 TOB object placement and two terrain-height sample calls'],
  ['tobBuildingLoader', 0x0058_2f90, 0x0058_31fe, 623, '1540a22c7a408e2274a329e3cb73bc1db7c2431f28ecb85e124cac52d1591b07', 'ordinary TOB building instance loader and transform call'],
  ['tobTransform', 0x0058_2ed0, 0x0058_2f87, 184, '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15', 'tob building/group yaw plus flags axis rotation composition'],
  ['type4TerrainSample', 0x0058_1850, 0x0058_1b90, 833, 'bbd297466b454426e67cc151cadeebaa6038b145c48db8d761bc0c7f1f795037', 'bilinear terrain height and slope sample for type4 objects'],
  ['nocollisionPropagation', 0x0058_4880, 0x0058_4946, 199, 'e59a20459889ceccaccc491663076aee52798e991a5f484400498f07fbb8d715', 'nominal nocollision branch recursion'],
  ['rotateClientX', 0x005b_ae90, 0x005b_aec2, 51, 'f5250ea6f00b32d154f129dc550c109ffd2d1f07f4dfbd49d085a93dacd6ed2e', 'client-X axis rotation matrix'],
  ['rotateClientY', 0x005b_aed0, 0x005b_af04, 53, '422368ca680e88ba5b910c4c8ef1ad47d546ea000ad9bcca82451d483d5492c0', 'client-Y axis rotation matrix'],
  ['rotateYaw', 0x005b_af10, 0x005b_af42, 51, 'd75eeb32a8a6a4a344bcfb1b303f92b315af69ac7c68c3328ed0601927d521b4', 'client-Z/yaw rotation matrix'],
  ['axisAngleIdentity', 0x005b_af50, 0x005b_b016, 199, 'fbcff183e21f88afd5124441031a1c70594d976a3b00b8810fede3a464a21aef', 'axis-angle builder used by flags==0 identity path'],
  ['matrixCompose', 0x005b_b1f0, 0x005b_b2f5, 262, '2f67acaa2ed392d0af2be67b4868d2867a21a04d015f8a0622d1fee3d8c32cbe', '3x3 matrix composition helper'],
  ['waterDirectChildWindow', 0x0057_a8ce, 0x0057_a94d, 128, '8a4cf5e78758f67344b7a4f337dc87870a9b09d6ae9e3e841c3bc787b45ae04d', 'root direct-child loop and strncmp(...,water,5) removal window'],
].map(([name, start, end, expectedBytes, expectedSha256, role]) => (
  clientCodeRegion({ name, start, end, expectedBytes, expectedSha256, role })
));

const RAW_ANCHOR_SPECS = Object.freeze([
  ['rotation.testFlags', 0x0058_2ede, 20, '25a6b9f2501040d2a6c7ffc9bcd663e61b9007868b5df5c56f509c1ae452d542'],
  ['rotation.angleHighBitBranch', 0x0058_2f0a, 52, 'adb1f89e256db562e876ac477dec48a6d4c25ad34253aa8e7c20845efa5f21ba'],
  ['rotation.zeroFlagsCall', 0x0058_2ef2, 10, 'f1193c799fe25604210d2ce76f6b2990413007e95673ff99cd67d769fa25e9c6'],
  ['water.directChildStrcmp', 0x0057_a8e7, 45, '43593dd1d2b0362e497bc440bf3ee053afb9d6a27be2cada6ab260f43fc54deb'],
  ['water.nameLiteral', 0x0057_a8f3, 12, 'ccbe316af8d4297801da4e4020a2e36f3a09e72318bc90b869aba2014f2be42e'],
  ['alias.nifLiteral', 0x0057_a6e2, 14, '02e4c2d57bb522423a91fa86c594b638f5cd564cf31ce746b2a40c08958e83cb'],
  ['alias.tobLiteral', 0x0057_aab2, 22, '42418713928430bda30c601a635246fe8d9593f8c487041733873df10f619419'],
  ['tob.type4TerrainCallOne', 0x0057_cded, 14, '8665d2c0abb4a8ed821a63c54677bfd08a4adc69e8f3885f875a486477473222'],
  ['tob.type4TerrainCallTwo', 0x0057_cebc, 14, '7636b653dc19af5ae7a97305502507b8772bee33a8f1afa7a5f4b3bf1f89e0a8'],
  ['interior.buildingTransformCall', 0x0058_30f5, 12, '7da156144844d387b201dc915233be6dd11bcb978bfedee0ade77aa3de217500'],
]);

const rawAnchors = Object.fromEntries(
  RAW_ANCHOR_SPECS.map(([name, start, size, expectedSha256]) => {
    const bytes = clientSlice(start, size);
    const digest = sha256(bytes);
    assertEqual(`rawAnchor.${name}.bytes`, bytes.length, size);
    assertEqual(`rawAnchor.${name}.sha256`, digest, expectedSha256);
    return [
      name,
      {
        address: hex(start),
        endInclusive: hex(start + size - 1),
        bytes: size,
        hex: bytes.toString('hex'),
        sha256: digest,
      },
    ];
  }),
);

const CALL_ANCHOR_SPECS = Object.freeze([
  ['interior.nocollision', 'FUN_0057a0e0', 0x0057_a7f7, 0x0058_4880],
  ['water.nameLookup', 'FUN_0057a0e0', 0x0057_a8fa, 0x005b_77e0],
  ['interior.buildingTransform', 'FUN_00582f90', 0x0058_30fb, 0x0058_2ed0],
  ['tob.type4TerrainFirst', 'FUN_0057cc70', 0x0057_cdf3, 0x0058_1850],
  ['tob.type4TerrainSecond', 'FUN_0057cc70', 0x0057_cec2, 0x0058_1850],
  ['rotation.zeroFlagsIdentity', 'FUN_00582ed0', 0x0058_2efa, 0x005b_af50],
  ['rotation.clientYAxis', 'FUN_00582ed0', 0x0058_2f35, 0x005b_aed0],
  ['rotation.clientXAxis', 'FUN_00582ed0', 0x0058_2f45, 0x005b_ae90],
  ['rotation.yaw', 'FUN_00582ed0', 0x0058_2f55, 0x005b_af10],
  ['rotation.compose', 'FUN_00582ed0', 0x0058_2f68, 0x005b_b1f0],
]);

const callAnchors = Object.fromEntries(
  CALL_ANCHOR_SPECS.map(([name, caller, callsite, target]) => {
    const bytes = clientSlice(callsite, 5);
    const opcode = bytes[0];
    const relativeDisplacement = bytes.readInt32LE(1);
    const resolvedTarget = (callsite + 5 + relativeDisplacement) >>> 0;
    assertEqual(`call.${name}.opcode`, opcode, 0xe8);
    assertEqual(`call.${name}.target`, resolvedTarget, target, `${hex(resolvedTarget)} == ${hex(target)}`);
    return [
      name,
      {
        caller,
        callsite: hex(callsite),
        target: hex(target),
        opcode: '0xe8',
        relativeDisplacement,
        bytes: bytes.toString('hex'),
        sha256: sha256(bytes),
        match: true,
      },
    ];
  }),
);

const STRING_ANCHOR_SPECS = Object.freeze([
  ['waterPrefix', 0x0080_85ec, 'water'],
  ['aliasTob', 0x0080_85f4, 'Data/zone/tob/z222.tob'],
  ['aliasNif', 0x0080_8634, 'Data/zone/z222.nif'],
  ['aliasIndoorNif', 0x0080_865c, '/zone/etc/z222.nif'],
  ['rawFormat', 0x0080_8670, 'v%d.raw'],
  ['aliasRaw', 0x0080_8678, 'v222.raw'],
  ['indoorReferenceOne', 0x0080_8fd2, 'indoor.txt'],
  ['indoorReferenceTwo', 0x0080_8fff, 'indoor.txt'],
]);

const stringAnchors = Object.fromEntries(
  STRING_ANCHOR_SPECS.map(([name, address, expected]) => {
    const value = clientCString(address);
    const offset = clientOffset(address);
    const bytes = Buffer.from(value, 'latin1');
    assertEqual(`string.${name}`, value, expected);
    return [
      name,
      {
        address: hex(address),
        fileOffset: hex(offset),
        value,
        bytes: bytes.length,
        sha256: sha256(bytes),
      },
    ];
  }),
);

const piVirtualAddress = 0x008c_0d24;
const piFileOffset = clientOffset(piVirtualAddress, false);
assertEqual('rotation.pi.bssNotFileBacked', piFileOffset, null);
check(
  'rotation.pi.angleWindowReferencesBss',
  rawAnchors['rotation.angleHighBitBranch'].hex.includes('d80d240d8c00'),
  'FUN_00582ed0 loads [0x008c0d24]',
);
check(
  'rotation.waterLiteralPush',
  rawAnchors['water.nameLiteral'].hex.startsWith('6a0568ec858000'),
  rawAnchors['water.nameLiteral'].hex,
);
check(
  'alias.nifLiteralImmediate',
  rawAnchors['alias.nifLiteral'].hex.includes('bf34868000'),
  rawAnchors['alias.nifLiteral'].hex,
);
check(
  'alias.tobLiteralImmediate',
  rawAnchors['alias.tobLiteral'].hex.includes('bff4858000'),
  rawAnchors['alias.tobLiteral'].hex,
);

function readGrsPackage(filePath, expected) {
  const buffer = fs.readFileSync(filePath);
  const index = readGrsIndex(buffer);
  const rootHash = index.rootHash.toString('hex');
  assertEqual(`grs.${expected.key}.entryCount`, index.entries.length, expected.entryCount);
  assertEqual(`grs.${expected.key}.rootHash`, rootHash, expected.rootHash);
  return {
    bytes: buffer.length,
    sha256: sha256(buffer),
    entryCount: index.entries.length,
    rootHash,
    magic: index.magic,
    version: index.version,
    dataLength: index.dataLength,
    entries: index.entries.map((entry) => ({
      name: entry.name,
      timestamp: entry.timestamp,
      storedSize: entry.storedSize,
      size: entry.size,
      offset: entry.offset,
      hashHex: entry.hash.toString('hex'),
    })),
  };
}

const grsPackages = {
  etc: readGrsPackage(FROZEN_INPUT_SPECS.etcGrs.filePath, {
    key: 'etc',
    entryCount: 66,
    rootHash: 'e5a48c491e3b888720fa919591e5a0c2',
  }),
  png: readGrsPackage(FROZEN_INPUT_SPECS.etcPngGrs.filePath, {
    key: 'png',
    entryCount: 220,
    rootHash: '0789579ba4141073d04c0dbb414ea925',
  }),
  dds: readGrsPackage(FROZEN_INPUT_SPECS.etcDdsGrs.filePath, {
    key: 'dds',
    entryCount: 229,
    rootHash: '6dad87007fdc07244a06b46716c05785',
  }),
};

const etcIndexEntries = grsPackages.etc.entries;
const etcEntryByName = new Map(
  etcIndexEntries.map((entry) => [entry.name.toLowerCase(), entry]),
);
const mainSceneNifNames = etcIndexEntries
  .map((entry) => entry.name)
  .filter((name) => /^\/z\d+\.nif$/i.test(name))
  .sort((left, right) => left.localeCompare(right));
const auxiliaryNifEntries = etcIndexEntries
  .map((entry) => entry.name)
  .filter((name) => /^\/v.*\.nif$/i.test(name))
  .sort((left, right) => left.localeCompare(right));
const rawEntryNames = etcIndexEntries
  .map((entry) => entry.name)
  .filter((name) => /^\/v.*\.raw$/i.test(name))
  .sort((left, right) => left.localeCompare(right));

assertJsonEqual('grs.etc.mainScenes.exact', mainSceneNifNames, [
  '/z120.NIF',
  '/z121.NIF',
  '/z131.NIF',
  '/z220.NIF',
  '/z221.NIF',
  '/z222.NIF',
  '/z320.NIF',
  '/z321.NIF',
  '/z420.NIF',
  '/z520.NIF',
]);
assertJsonEqual('grs.etc.rawEntries.exact', rawEntryNames, [
  '/v121.raw',
  '/v121s.raw',
  '/v131.raw',
  '/v131s.raw',
  '/v220.raw',
  '/v221.raw',
  '/v221s.raw',
  '/v222.raw',
  '/v222s.raw',
  '/v320.raw',
  '/v321.raw',
  '/v420.raw',
  '/v520.raw',
]);
check('grs.etc.raw120Absent', !etcEntryByName.has('/v120.raw'), '/v120.raw absent');
check('grs.etc.z222AliasPresent', etcEntryByName.has('/z222.nif'), '/z222.NIF present');

const archive = getEnvironmentAssetArchive();
const archiveSummary = archive.summary;
assertEqual('env.archive.status', archive.status, 'ready');
assertEqual('env.summary.sourceTobFiles', archiveSummary.sourceTobFiles, 39);
assertEqual('env.summary.sourceTobRecords', archiveSummary.sourceTobRecords, 14455);
assertEqual('env.summary.gobFiles', archiveSummary.gobFiles, 48);
assertEqual('env.summary.modernZones', archiveSummary.modernZones, 6);
assertEqual('env.summary.modernBuildingAll', archiveSummary.modernBuildingRecordsAll, 1107);
assertEqual('env.summary.modernBuildingInBounds', archiveSummary.modernBuildingRecordsInBounds, 1098);
assertEqual('env.summary.modernBuildingOob', archiveSummary.modernBuildingRecordsOutOfBounds, 9);
assertEqual('env.summary.scatterMapped', archiveSummary.scatterMappedRecords, 6126);
assertEqual('env.summary.scatterOob', archiveSummary.scatterOutOfBoundsRecords, 2);
assertEqual('env.summary.scatterUnresolved', archiveSummary.scatterUnresolvedReferences, 8);
assertEqual('env.summary.assets', archiveSummary.assets, 626);
assertEqual('env.summary.modelAssets', archiveSummary.modelAssets, 240);
assertEqual('env.summary.textures', archiveSummary.textures, 1269);
assertJsonEqual('env.composition.499.legacy', archive.composition['499'], [400, 401, 402, 403, 404, 405, 406, 407, 408, 409]);
assertJsonEqual('env.composition.410.standalone', archive.composition['410'], [410]);
assertEqual('env.oob.environmentCount', archive.outOfBoundsRecords.length, 9);
assertEqual('env.oob.scatterCount', archive.scatter.outOfBoundsRecords.length, 2);
assertEqual('env.unresolved.vegetationCount', archive.vegetation.unresolvedReferences.length, 4);
assertEqual('env.unresolved.scatterCount', archive.scatter.unresolvedReferences.length, 8);

const LAYER_NAMES = Object.freeze(['environment', 'vegetation', 'scatter']);
const layerLayoutMaps = {
  environment: archive.layoutsByZone,
  vegetation: archive.vegetation.layoutsByZone,
  scatter: archive.scatter.layoutsByZone,
};
const EXPECTED_LAYOUT_COUNTS = Object.freeze({
  '199': [307, 1607, 2561],
  '299': [384, 1176, 2198],
  '399': [156, 917, 539],
  '410': [8, 9, 13],
  '499': [163, 1812, 499],
  '599': [80, 128, 316],
});
const layoutCounts = {};
for (const zoneId of ['199', '299', '399', '410', '499', '599']) {
  const counts = LAYER_NAMES.map((layer) => layerLayoutMaps[layer][zoneId]?.records?.length ?? 0);
  layoutCounts[zoneId] = Object.fromEntries(
    LAYER_NAMES.map((layer, index) => [layer, counts[index]]),
  );
  assertJsonEqual(`env.layouts.${zoneId}.counts`, counts, EXPECTED_LAYOUT_COUNTS[zoneId]);
}
const mappedLayerTotals = Object.fromEntries(
  LAYER_NAMES.map((layer) => [
    layer,
    Object.values(layoutCounts).reduce((sum, entry) => sum + entry[layer], 0),
  ]),
);
assertJsonEqual('env.layouts.mappedTotals', mappedLayerTotals, {
  environment: 1098,
  vegetation: 5649,
  scatter: 6126,
});
assertEqual(
  'env.layouts.totalMapped',
  Object.values(mappedLayerTotals).reduce((sum, value) => sum + value, 0),
  12873,
);

function parseModelTable(text, idName) {
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line, index) => {
      const fields = line.split(/\s+/);
      return {
        line: index + 1,
        id: Number(fields[0]),
        name: fields[1],
      };
    });
  const ids = rows.map((row) => row.id);
  return {
    tableName: idName,
    rowCount: rows.length,
    minId: Math.min(...ids),
    maxId: Math.max(...ids),
    contiguous: ids.every((id, index) => id === index),
    ids,
  };
}

const treesTable = parseModelTable(
  fs.readFileSync(FROZEN_INPUT_SPECS.treesText.filePath, 'utf8'),
  'trees.txt',
);
const specialsTable = parseModelTable(
  fs.readFileSync(FROZEN_INPUT_SPECS.specialsText.filePath, 'utf8'),
  'specials.txt',
);
assertJsonEqual(
  'r04.treesTable.range',
  [treesTable.rowCount, treesTable.minId, treesTable.maxId, treesTable.contiguous],
  [41, 0, 40, true],
);
assertJsonEqual(
  'r04.specialsTable.range',
  [
    specialsTable.rowCount,
    specialsTable.minId,
    specialsTable.maxId,
    specialsTable.contiguous,
  ],
  [100, 0, 99, true],
);

function compactEnvironmentOutOfBounds(record) {
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    flags: record.flags,
    status: record.status,
    referenceStatus: record.referenceStatus,
    inSourceBounds: record.coordinate.inSourceBounds,
    inModernBounds: record.coordinate.inModernBounds,
    serverWorld: [
      round(record.coordinate.serverWorldX),
      round(record.coordinate.serverWorldY),
    ],
    modernLocal: [
      round(record.coordinate.modernLocalX),
      round(record.coordinate.modernLocalY),
    ],
    elevationWorld: round(record.coordinate.elevationWorld),
    yawRadians: round(record.derivedTransform.yawRadians),
    scale: round(record.derivedTransform.scale),
  };
}

function compactScatterOutOfBounds(record) {
  return {
    instanceId: record.instanceId,
    kind: record.kind,
    assetId: record.assetId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    id: record.id,
    flags: record.flags,
    status: record.status,
    referenceStatus: record.referenceStatus,
    inSourceBounds: record.coordinate.inSourceBounds,
    inModernBounds: record.coordinate.inModernBounds,
    modernLocal: [
      round(record.coordinate.modernLocalX),
      round(record.coordinate.modernLocalY),
    ],
    elevationWorld: round(record.coordinate.elevationWorld),
    yawRadians: round(record.derivedTransform.yawRadians),
    scale: round(record.derivedTransform.scale),
  };
}

const environmentOutOfBounds = archive.outOfBoundsRecords.map(compactEnvironmentOutOfBounds);
const scatterOutOfBounds = archive.scatter.outOfBoundsRecords.map(compactScatterOutOfBounds);
const expectedEnvironmentOutOfBounds = [
  ['299:z201:999', 201, 100, 6, 0, 26587.2, 24724.75, 30587.2, 23724.75, 304.611011],
  ['299:z201:1000', 201, 100, 22, 0, 36765.7, 24904, 40765.7, 23904, 338.550488],
  ['299:z202:604', 202, 100, 12, 0, 36369.7, 21235.75, 40369.7, 20235.75, 345.190991],
  ['299:z202:605', 202, 100, 10, 0, 35801.7, 21655.1, 39801.7, 20655.1, 308.640991],
  ['399:z302:230', 302, 2, 43, 0, 4940.035156, 7544.95, -20059.964844, -12455.05, 941.89502],
  ['399:z302:231', 302, 2, 43, 32771, 4908.739844, 7639.7, -20091.260156, -12360.3, 1043.92998],
  ['399:z302:232', 302, 2, 68, 3, 4733.485156, 7514.3, -20266.514844, -12485.7, 1081.815039],
  ['399:z302:233', 302, 2, 43, 0, 5337.55, 7806.1, -19662.45, -12193.9, 1119.30498],
  ['399:z302:234', 302, 2, 43, 0, 5432.7, 7804, -19567.3, -12196, 1137.909961],
];
assertEqual(
  'r04.environmentOob.count',
  environmentOutOfBounds.length,
  expectedEnvironmentOutOfBounds.length,
);
for (const [index, entry] of environmentOutOfBounds.entries()) {
  const expected = expectedEnvironmentOutOfBounds[index];
  assertEqual(`r04.environmentOob.${index}.id`, entry.instanceId, expected[0]);
  assertJsonEqual(
    `r04.environmentOob.${index}.identity`,
    [
      entry.sourceZoneId,
      entry.type,
      entry.id,
      entry.flags,
      ...entry.serverWorld,
      ...entry.modernLocal,
      entry.elevationWorld,
    ],
    expected.slice(1),
  );
  assertEqual(`r04.environmentOob.${index}.resolved`, entry.referenceStatus, 'resolved');
  assertEqual(`r04.environmentOob.${index}.status`, entry.status, 'OUT_OF_MODERN_BOUNDS');
  assertEqual(`r04.environmentOob.${index}.inSourceBounds`, entry.inSourceBounds, false);
  assertEqual(`r04.environmentOob.${index}.inModernBounds`, entry.inModernBounds, false);
}

const expectedScatterOutOfBounds = [
  ['399:s:z302:228', 302, 3, 83, 0, -10480.1, -7109.85, 9.67825],
  ['399:s:z302:229', 302, 3, 83, 0, -10475.75, -7072.9, -121.411499],
];
assertEqual('r04.scatterOob.count', scatterOutOfBounds.length, expectedScatterOutOfBounds.length);
for (const [index, entry] of scatterOutOfBounds.entries()) {
  const expected = expectedScatterOutOfBounds[index];
  assertEqual(`r04.scatterOob.${index}.id`, entry.instanceId, expected[0]);
  assertJsonEqual(
    `r04.scatterOob.${index}.identity`,
    [
      entry.sourceZoneId,
      entry.type,
      entry.id,
      entry.flags,
      ...entry.modernLocal,
      entry.elevationWorld,
    ],
    expected.slice(1),
  );
  assertEqual(`r04.scatterOob.${index}.assetId`, entry.assetId, 'object-ge-gate01');
  assertEqual(`r04.scatterOob.${index}.status`, entry.status, 'OUT_OF_MODERN_BOUNDS');
  assertEqual(`r04.scatterOob.${index}.resolved`, entry.referenceStatus, 'resolved');
}

const vegetationUnresolved = archive.vegetation.unresolvedReferences.map((record) => ({
  instanceId: `199:v:z100:${record.recordIndex}`,
  sourceZoneId: record.sourceZoneId,
  sourceFile: record.sourceFile,
  recordIndex: record.recordIndex,
  type: record.type,
  id: record.id,
  flags: record.raw.transformA ? record.flags ?? 0 : 0,
  status: 'UNRESOLVED_MODEL_REFERENCE',
  reason: 'model-id-outside-table',
  table: 'trees.txt',
  tableIdRange: [treesTable.minId, treesTable.maxId],
  serverWorld: [
    round(record.coordinate.serverWorldX),
    round(record.coordinate.serverWorldY),
  ],
  inModernBounds: record.coordinate.inModernBounds,
}));
const expectedVegetationUnresolved = [
  ['199:v:z100:15', 42, -2220.4, 46694.3],
  ['199:v:z100:16', 41, -2192.915039, 46694.95],
  ['199:v:z100:17', 43, -2251.219922, 46690.65],
  ['199:v:z100:18', 44, -2280.055078, 46696.9],
];
assertEqual('r04.vegetationUnresolved.count', vegetationUnresolved.length, 4);
for (const [index, entry] of vegetationUnresolved.entries()) {
  const expected = expectedVegetationUnresolved[index];
  check(
    `r04.vegetationUnresolved.${index}.record`,
    entry.instanceId === expected[0],
    `${entry.instanceId} == ${expected[0]}`,
  );
  assertJsonEqual(
    `r04.vegetationUnresolved.${index}.identity`,
    [entry.type, entry.id, ...entry.serverWorld],
    [0, expected[1], expected[2], expected[3]],
  );
  assertEqual(`r04.vegetationUnresolved.${index}.modernBounds`, entry.inModernBounds, true);
  check(
    `r04.vegetationUnresolved.${index}.outsideTable`,
    !treesTable.ids.includes(entry.id),
    `id ${entry.id} not in trees.txt 0..40`,
  );
}

const scatterUnresolved = archive.scatter.unresolvedReferences.map((record) => ({
  instanceId: record.instanceId,
  sourceZoneId: record.sourceZoneId,
  sourceFile: record.sourceFile,
  recordIndex: record.recordIndex,
  type: record.type,
  id: record.id,
  flags: record.flags,
  status: record.status,
  reason: 'model-id-outside-table',
  table: 'specials.txt',
  tableIdRange: [specialsTable.minId, specialsTable.maxId],
  serverWorld: [
    round(record.coordinate.serverWorldX),
    round(record.coordinate.serverWorldY),
  ],
  modernLocal: [
    round(record.coordinate.modernLocalX),
    round(record.coordinate.modernLocalY),
  ],
  inModernBounds: record.coordinate.inModernBounds,
}));
const expectedScatterUnresolved = [
  ['199:s:z100:7', 107, 8568.37998, 15287.65],
  ['199:s:z100:8', 106, 8601.92002, 15288.55],
  ['199:s:z100:9', 105, 8639.690039, 15290.25],
  ['199:s:z100:10', 104, 8675.07998, 15291.85],
  ['199:s:z100:11', 103, 8686.39502, 15252.95],
  ['199:s:z100:12', 102, 8647.82002, 15250.6],
  ['199:s:z100:13', 101, 8608.32002, 15248.15],
  ['199:s:z100:14', 100, 8569.77998, 15245.8],
];
assertEqual('r04.scatterUnresolved.count', scatterUnresolved.length, 8);
for (const [index, entry] of scatterUnresolved.entries()) {
  const expected = expectedScatterUnresolved[index];
  assertEqual(`r04.scatterUnresolved.${index}.instanceId`, entry.instanceId, expected[0]);
  assertJsonEqual(
    `r04.scatterUnresolved.${index}.identity`,
    [entry.type, entry.id, entry.flags, ...entry.modernLocal],
    [4, expected[1], 0, expected[2], expected[3]],
  );
  assertEqual(`r04.scatterUnresolved.${index}.modernBounds`, entry.inModernBounds, true);
  check(
    `r04.scatterUnresolved.${index}.outsideTable`,
    !specialsTable.ids.includes(entry.id),
    `id ${entry.id} not in specials.txt 0..99`,
  );
  assertApprox(
    `r04.scatterUnresolved.${index}.serverXFormula`,
    entry.serverWorld[0],
    round(entry.modernLocal[0] - 10000),
    1e-5,
  );
  assertApprox(
    `r04.scatterUnresolved.${index}.serverYFormula`,
    entry.serverWorld[1],
    round(entry.modernLocal[1] + 30000),
    1e-5,
  );
}

const canonical499 = getCanonicalVisualComposition499();
const canonical499Members = [...CANONICAL_ZONE_MEMBERS_BY_WORLD['499']];
const runtime499Composition = [...MODERN_ZONE_COMPOSITIONS['499']];
assertJsonEqual('r03.canonicalMembers', canonical499Members, [
  '400',
  '401',
  '402',
  '403',
  '404',
  '405',
  '406',
  '407',
  '408',
  '409',
  '410',
]);
assertJsonEqual('r03.runtimeComposition', runtime499Composition, [
  400,
  401,
  402,
  403,
  404,
  405,
  406,
  407,
  408,
  409,
]);
assertJsonEqual(
  'r03.authority.rawCounts',
  [
    canonical499.raw.environmentBuildingRecords,
    canonical499.raw.vegetationRecords,
    canonical499.raw.scatterRecords,
  ],
  [163, 1812, 499],
);
assertJsonEqual(
  'r03.authority.canonicalCounts',
  [
    canonical499.canonical.environmentBuildingRecords,
    canonical499.canonical.vegetationRecords,
    canonical499.canonical.scatterRecords,
  ],
  [171, 1821, 512],
);
assertJsonEqual(
  'r03.authority.delta',
  [
    canonical499.delta.environmentBuildingRecords,
    canonical499.delta.vegetationRecords,
    canonical499.delta.scatterRecords,
    canonical499.delta.baseMapLayers,
  ],
  [8, 9, 13, 1],
);

const runtime499World = WORLDS.get('499');
assertEqual(
  'r03.runtimeWorld.envCount',
  runtime499World.environmentScene.records.length,
  163,
);
assertEqual(
  'r03.runtimeWorld.vegCount',
  runtime499World.vegetationScene.records.length,
  1812,
);
assertEqual(
  'r03.runtimeWorld.scatterCount',
  runtime499World.scatterScene.records.length,
  499,
);
for (const [layer, scene] of [
  ['environment', runtime499World.environmentScene],
  ['vegetation', runtime499World.vegetationScene],
  ['scatter', runtime499World.scatterScene],
]) {
  check(
    `r03.runtimeWorld.${layer}.excludes410`,
    !scene.sourceZoneIds.map(Number).includes(410),
    JSON.stringify(scene.sourceZoneIds),
  );
}

const bounds410 = archive.layoutsByZone['410'].bounds;
const bounds499 = archive.layoutsByZone['499'].bounds;
const mergeOffset = {
  x: bounds410.minX - bounds499.minX,
  y: bounds410.minY - bounds499.minY,
};
assertJsonEqual('r03.mergeOffset', mergeOffset, { x: 10000, y: 12000 });

function canonicalMerge410(layer) {
  const records = layerLayoutMaps[layer]['410'].records;
  const mapped = records.map((record) => {
    const x = record.coordinate.modernLocalX + mergeOffset.x;
    const y = record.coordinate.modernLocalY + mergeOffset.y;
    const expectedX = record.coordinate.serverWorldX - bounds499.minX;
    const expectedY = record.coordinate.serverWorldY - bounds499.minY;
    return {
      instanceId: record.instanceId,
      sourceZoneId: record.sourceZoneId,
      kind: record.kind,
      assetId: record.assetId,
      x,
      y,
      expectedX,
      expectedY,
      inBounds: x >= bounds499.minX
        && x <= bounds499.maxX
        && y >= bounds499.minY
        && y <= bounds499.maxY,
    };
  });
  const xs = mapped.map((entry) => entry.x);
  const ys = mapped.map((entry) => entry.y);
  return {
    count: mapped.length,
    combinedCount: layoutCounts['499'][layer] + mapped.length,
    minX: round(Math.min(...xs)),
    maxX: round(Math.max(...xs)),
    minY: round(Math.min(...ys)),
    maxY: round(Math.max(...ys)),
    outOfBoundsCount: mapped.filter((entry) => !entry.inBounds).length,
    formulaMismatches: mapped.filter((entry) => (
      !approxEqual(entry.x, entry.expectedX, 1e-6)
      || !approxEqual(entry.y, entry.expectedY, 1e-6)
    )).length,
    records: mapped,
  };
}

const merged410 = {
  environment: canonicalMerge410('environment'),
  vegetation: canonicalMerge410('vegetation'),
  scatter: canonicalMerge410('scatter'),
};
const expectedMergedRanges = {
  environment: { count: 8, minX: 11735.8, maxX: 12759.8, minY: 13735, maxY: 14761.4 },
  vegetation: { count: 9, minX: 11812.6, maxX: 12676.6, minY: 13810.4, maxY: 14701.05 },
  scatter: { count: 13, minX: 11689.95, maxX: 12753.4, minY: 13747.1, maxY: 15401.8 },
};
for (const layer of LAYER_NAMES) {
  const entry = merged410[layer];
  const expected = expectedMergedRanges[layer];
  assertEqual(`r03.merge.${layer}.count`, entry.count, expected.count);
  assertEqual(
    `r03.merge.${layer}.combinedCount`,
    entry.combinedCount,
    layoutCounts['499'][layer] + expected.count,
  );
  assertJsonEqual(
    `r03.merge.${layer}.range`,
    [entry.minX, entry.maxX, entry.minY, entry.maxY],
    [expected.minX, expected.maxX, expected.minY, expected.maxY],
  );
  assertEqual(`r03.merge.${layer}.outOfBounds`, entry.outOfBoundsCount, 0);
  assertEqual(`r03.merge.${layer}.formulaMismatches`, entry.formulaMismatches, 0);
}

const first410OffsetChecks = {
  environment: {
    instanceId: merged410.environment.records[0].instanceId,
    assetId: merged410.environment.records[0].assetId,
    sourceLocal: [1738.75, 1736.7],
    combinedLocal: [
      round(merged410.environment.records[0].x),
      round(merged410.environment.records[0].y),
    ],
  },
  vegetation: {
    instanceId: merged410.vegetation.records[0].instanceId,
    assetId: merged410.vegetation.records[0].assetId,
    sourceLocal: [2454, 1905.9],
    combinedLocal: [
      round(merged410.vegetation.records[0].x),
      round(merged410.vegetation.records[0].y),
    ],
  },
  scatter: {
    instanceId: merged410.scatter.records[0].instanceId,
    assetId: merged410.scatter.records[0].assetId,
    sourceLocal: [1750.2, 1750.1],
    combinedLocal: [
      round(merged410.scatter.records[0].x),
      round(merged410.scatter.records[0].y),
    ],
  },
};
assertJsonEqual('r03.sample.environment', first410OffsetChecks.environment, {
  instanceId: '410:z410:22',
  assetId: 'group-guild-01',
  sourceLocal: [1738.75, 1736.7],
  combinedLocal: [11738.75, 13736.7],
});
assertJsonEqual('r03.sample.vegetation', first410OffsetChecks.vegetation, {
  instanceId: '410:v:z410:1',
  assetId: 'tree-c06',
  sourceLocal: [2454, 1905.9],
  combinedLocal: [12454, 13905.9],
});
assertJsonEqual('r03.sample.scatter', first410OffsetChecks.scatter, {
  instanceId: '410:s:z410:0',
  assetId: 'special-es-dggate01',
  sourceLocal: [1750.2, 1750.1],
  combinedLocal: [11750.2, 13750.1],
});

const roundNullableValue = (value, digits = 6) => (
  value === null || value === undefined ? null : round(value, digits)
);
const normalizedCountMap = (values) => Object.fromEntries(
  Object.entries(values).sort(([left], [right]) => left.localeCompare(right)),
);
const countBy = (items, keySelector) => {
  const counts = {};
  for (const item of items) {
    const key = keySelector(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return normalizedCountMap(counts);
};

const transformFixtureBounds = Object.freeze({
  min: Object.freeze([-5, -2, -5]),
  max: Object.freeze([5, 10, 5]),
});
const transformFixtureSpecs = Object.freeze([
  { id: 'flags0', flags: 0, yawRadians: 0, anchorToTerrain: false },
  { id: 'flags0Yaw90', flags: 0, yawRadians: Math.PI / 2, anchorToTerrain: false },
  { id: 'flags1', flags: 1, yawRadians: 0, anchorToTerrain: false },
  { id: 'flags0x8001', flags: 0x8001, yawRadians: 0, anchorToTerrain: false },
  { id: 'flags0x8003', flags: 0x8003, yawRadians: 0, anchorToTerrain: false },
  { id: 'flags1Yaw90', flags: 1, yawRadians: Math.PI / 2, anchorToTerrain: false },
  { id: 'flags0x4001', flags: 0x4001, yawRadians: 0, anchorToTerrain: false },
  {
    id: 'flags0x8001Yaw90',
    flags: 0x8001,
    yawRadians: Math.PI / 2,
    anchorToTerrain: false,
  },
  { id: 'anchorToTerrain', flags: 0, yawRadians: 0, anchorToTerrain: true },
]);

const environmentTransformFixtures = transformFixtureSpecs.map((spec) => {
  const record = {
    assetId: `fixture-${spec.id.toLowerCase()}`,
    sourceZoneId: 'fixture',
    x: 10,
    y: 20,
    flags: spec.flags,
    derivedTransform: {
      scale: 1,
      yawRadians: spec.yawRadians,
    },
  };
  const options = {
    elevation: spec.anchorToTerrain ? 50 : 12,
    bounds: transformFixtureBounds,
    recommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
    anchorToTerrain: spec.anchorToTerrain,
  };
  const built = buildEnvironmentModelMatrix(record, options);
  const resolved = resolveEnvironmentPlacement(record, options);
  assertJsonEqual(
    `r05.fixture.${spec.id}.placementParity`,
    built.placement,
    resolved,
  );
  return {
    id: spec.id,
    input: {
      record,
      options: {
        elevation: options.elevation,
        bounds: {
          min: [...options.bounds.min],
          max: [...options.bounds.max],
        },
        recommendedScale: options.recommendedScale,
        anchorToTerrain: options.anchorToTerrain,
      },
    },
    placement: built.placement,
    matrix: roundArray(Array.from(built.matrix), 6),
  };
});

const environmentTransformFixtureById = new Map(
  environmentTransformFixtures.map((fixture) => [fixture.id, fixture]),
);
const expectedTransformMatrices = {
  flags0: [
    0.05, 0, 0, 0,
    0, 0.05, 0, 0,
    0, 0, 0.05, 0,
    10, 12, 20, 1,
  ],
  flags0Yaw90: [
    0, 0, -0.05, 0,
    0, 0.05, 0, 0,
    0.05, 0, 0, 0,
    10, 12, 20, 1,
  ],
  flags1: [
    0.05, 0, 0, 0,
    0, 0, 0.05, 0,
    0, -0.05, 0, 0,
    10, 12, 20, 1,
  ],
  flags0x8001: [
    0, 0.05, 0, 0,
    -0.05, 0, 0, 0,
    0, 0, 0.05, 0,
    10, 12, 20, 1,
  ],
  flags0x8003: [
    0, -0.05, 0, 0,
    0.05, 0, 0, 0,
    0, 0, 0.05, 0,
    10, 12, 20, 1,
  ],
  flags1Yaw90: [
    0, 0, -0.05, 0,
    0.05, 0, 0, 0,
    0, -0.05, 0, 0,
    10, 12, 20, 1,
  ],
  flags0x4001: [
    0.05, 0, 0, 0,
    0, 0, 0.05, 0,
    0, -0.05, 0, 0,
    10, 12, 20, 1,
  ],
  flags0x8001Yaw90: [
    0, 0.05, 0, 0,
    0, 0, 0.05, 0,
    0.05, 0, 0, 0,
    10, 12, 20, 1,
  ],
  anchorToTerrain: [
    0.05, 0, 0, 0,
    0, 0.05, 0, 0,
    0, 0, 0.05, 0,
    10, 50.099998, 20, 1,
  ],
};
for (const fixture of environmentTransformFixtures) {
  assertJsonEqual(
    `r05.fixture.${fixture.id}.matrix`,
    fixture.matrix,
    expectedTransformMatrices[fixture.id],
  );
}

assertJsonEqual(
  'r05.fixture.flags0.placement',
  [
    environmentTransformFixtureById.get('flags0').placement.flags,
    environmentTransformFixtureById.get('flags0').placement.quarterTurns,
    environmentTransformFixtureById.get('flags0').placement.rotationAxis,
    environmentTransformFixtureById.get('flags0').placement.groundOffset,
  ],
  [0, 0, null, 0],
);
assertJsonEqual(
  'r05.fixture.flags1.placement',
  [
    environmentTransformFixtureById.get('flags1').placement.flags,
    environmentTransformFixtureById.get('flags1').placement.flagsLowByte,
    environmentTransformFixtureById.get('flags1').placement.flagsHighBitSet,
    environmentTransformFixtureById.get('flags1').placement.quarterTurns,
    environmentTransformFixtureById.get('flags1').placement.rotationAxis,
  ],
  [1, 1, false, 1, 'client-x'],
);
assertJsonEqual(
  'r05.fixture.flags8001.placement',
  [
    environmentTransformFixtureById.get('flags0x8001').placement.flags,
    environmentTransformFixtureById.get('flags0x8001').placement.flagsLowByte,
    environmentTransformFixtureById.get('flags0x8001').placement.flagsHighBitSet,
    environmentTransformFixtureById.get('flags0x8001').placement.quarterTurns,
    environmentTransformFixtureById.get('flags0x8001').placement.rotationAxis,
  ],
  [32769, 1, true, 1, 'client-y'],
);
assertJsonEqual(
  'r05.fixture.flags4001.otherBitsPreserved',
  [
    environmentTransformFixtureById.get('flags0x4001').placement.flags,
    environmentTransformFixtureById.get('flags0x4001').placement.flagsLowByte,
    environmentTransformFixtureById.get('flags0x4001').placement.flagsHighBitSet,
    environmentTransformFixtureById.get('flags0x4001').placement.nonZeroFlagsPreserved,
    environmentTransformFixtureById.get('flags0x4001').matrix,
  ],
  [16385, 1, false, true, expectedTransformMatrices.flags1],
);
assertEqual(
  'r05.fixture.flags4001.sameRotationAsFlags1',
  JSON.stringify(environmentTransformFixtureById.get('flags0x4001').matrix),
  JSON.stringify(environmentTransformFixtureById.get('flags1').matrix),
);
assertJsonEqual(
  'r05.fixture.anchorToTerrain.placement',
  [
    environmentTransformFixtureById.get('anchorToTerrain').placement.groundOffset,
    environmentTransformFixtureById.get('anchorToTerrain').placement.terrainAnchored,
    environmentTransformFixtureById.get('anchorToTerrain').placement.elevationAuthoritative,
  ],
  [2, true, false],
);
assertApprox(
  'r05.fixture.anchorToTerrain.matrixY',
  environmentTransformFixtureById.get('anchorToTerrain').matrix[13],
  50.1,
  1e-5,
);

const GROUNDING_ZONE_IDS = Object.freeze(['199', '299', '399', '410', '499', '599']);
const EXPECTED_ENVIRONMENT_GROUNDING = Object.freeze({
  '199': {
    layerCounts: { environment: 307, vegetation: 1607, scatter: 2561 },
    bridgeRelated: 17,
    floating: 21,
    penetration: 955,
    uneven: 663,
    mismatch: 1017,
    overlap: 143,
    floatingByClass: {
      building: 13,
      'scatter-object': 5,
      'scatter-special': 2,
      tree: 1,
    },
    penetrationByClass: {
      bridge: 17,
      building: 184,
      'environment-group': 6,
      'scatter-object': 55,
      'scatter-special': 19,
      tree: 674,
    },
    overlapByPair: {
      'building|building': 134,
      'bridge|building': 1,
      'building|environment-group': 1,
      'environment-group|environment-group': 7,
    },
  },
  '299': {
    layerCounts: { environment: 384, vegetation: 1176, scatter: 2198 },
    bridgeRelated: 15,
    floating: 16,
    penetration: 806,
    uneven: 564,
    mismatch: 920,
    overlap: 214,
    floatingByClass: {
      building: 4,
      'environment-group': 1,
      'scatter-object': 2,
      'scatter-special': 9,
    },
    penetrationByClass: {
      bridge: 15,
      building: 243,
      'environment-group': 12,
      'scatter-object': 22,
      'scatter-special': 29,
      tree: 485,
    },
    overlapByPair: {
      'building|building': 190,
      'bridge|building': 6,
      'bridge|bridge': 3,
      'bridge|environment-group': 4,
      'building|environment-group': 7,
      'environment-group|environment-group': 4,
    },
  },
  '399': {
    layerCounts: { environment: 156, vegetation: 917, scatter: 539 },
    bridgeRelated: 9,
    floating: 14,
    penetration: 645,
    uneven: 526,
    mismatch: 759,
    overlap: 68,
    floatingByClass: {
      building: 1,
      'environment-group': 1,
      'scatter-object': 2,
      'scatter-special': 10,
    },
    penetrationByClass: {
      bridge: 9,
      building: 36,
      'environment-group': 97,
      'scatter-object': 19,
      'scatter-special': 11,
      tree: 473,
    },
    overlapByPair: {
      'building|building': 5,
      'building|environment-group': 13,
      'bridge|environment-group': 2,
      'environment-group|environment-group': 48,
    },
  },
  '410': {
    layerCounts: { environment: 8, vegetation: 9, scatter: 13 },
    bridgeRelated: 0,
    floating: 4,
    penetration: 0,
    uneven: 4,
    mismatch: 8,
    overlap: 6,
    floatingByClass: { 'environment-group': 4 },
    penetrationByClass: {},
    overlapByPair: { 'environment-group|environment-group': 6 },
  },
  '499': {
    layerCounts: { environment: 163, vegetation: 1812, scatter: 499 },
    bridgeRelated: 8,
    floating: 12,
    penetration: 1405,
    uneven: 1381,
    mismatch: 1632,
    overlap: 88,
    floatingByClass: {
      'environment-group': 9,
      'scatter-object': 1,
      'scatter-special': 1,
      tree: 1,
    },
    penetrationByClass: {
      bridge: 8,
      building: 61,
      'environment-group': 71,
      'scatter-object': 16,
      'scatter-special': 14,
      tree: 1235,
    },
    overlapByPair: {
      'building|building': 1,
      'bridge|building': 2,
      'building|environment-group': 3,
      'environment-group|environment-group': 82,
    },
  },
  '599': {
    layerCounts: { environment: 80, vegetation: 128, scatter: 316 },
    bridgeRelated: 3,
    floating: 13,
    penetration: 175,
    uneven: 97,
    mismatch: 222,
    overlap: 90,
    floatingByClass: {
      'environment-group': 3,
      'scatter-object': 10,
    },
    penetrationByClass: {
      bridge: 3,
      building: 4,
      'environment-group': 65,
      'scatter-object': 74,
      tree: 29,
    },
    overlapByPair: {
      'bridge|environment-group': 1,
      'environment-group|environment-group': 89,
    },
  },
});

const EXPECTED_NPC_GROUNDING = Object.freeze({
  '199': {
    compared: 3077,
    groupsWithMobs: 2663,
    exact: 230,
    within1: 2743,
    between1And10: 207,
    over10: 127,
    floating: 142,
    embedded: 62,
    activeFloating: 141,
    activeEmbedded: 62,
    maxAbsoluteDelta: 806.3257,
  },
  '299': {
    compared: 3865,
    groupsWithMobs: 3468,
    exact: 497,
    within1: 3522,
    between1And10: 217,
    over10: 126,
    floating: 211,
    embedded: 53,
    activeFloating: 210,
    activeEmbedded: 53,
    maxAbsoluteDelta: 422.1791,
  },
  '399': {
    compared: 2763,
    groupsWithMobs: 2369,
    exact: 492,
    within1: 2646,
    between1And10: 84,
    over10: 33,
    floating: 41,
    embedded: 3,
    activeFloating: 41,
    activeEmbedded: 3,
    maxAbsoluteDelta: 127.852,
  },
  '410': {
    compared: 0,
    groupsWithMobs: 0,
    exact: 0,
    within1: 0,
    between1And10: 0,
    over10: 0,
    floating: 0,
    embedded: 0,
    activeFloating: 0,
    activeEmbedded: 0,
    maxAbsoluteDelta: null,
  },
  '499': {
    compared: 4395,
    groupsWithMobs: 4395,
    exact: 1184,
    within1: 3571,
    between1And10: 90,
    over10: 734,
    floating: 787,
    embedded: 3,
    activeFloating: 787,
    activeEmbedded: 3,
    maxAbsoluteDelta: 189.101,
  },
  '599': {
    compared: 975,
    groupsWithMobs: 975,
    exact: 101,
    within1: 876,
    between1And10: 63,
    over10: 36,
    floating: 23,
    embedded: 53,
    activeFloating: 23,
    activeEmbedded: 53,
    maxAbsoluteDelta: 132.1689,
  },
});

const EXPECTED_PATROL_GROUNDING = Object.freeze({
  '199': {
    pathCount: 4,
    nodeCount: 38,
    compared: 38,
    exact: 20,
    within1: 38,
    between1And10: 0,
    over10: 0,
    maxAbsoluteDelta: 0.398,
    meanAbsoluteDelta: 0.0219,
    outlierCount: 0,
  },
  '299': {
    pathCount: 2,
    nodeCount: 18,
    compared: 18,
    exact: 8,
    within1: 18,
    between1And10: 0,
    over10: 0,
    maxAbsoluteDelta: 0.091,
    meanAbsoluteDelta: 0.0107,
    outlierCount: 0,
  },
  '399': {
    pathCount: 2,
    nodeCount: 28,
    compared: 28,
    exact: 12,
    within1: 28,
    between1And10: 0,
    over10: 0,
    maxAbsoluteDelta: 0.0029,
    meanAbsoluteDelta: 0.0007,
    outlierCount: 0,
  },
  '410': {
    pathCount: 0,
    nodeCount: 0,
    compared: 0,
    exact: 0,
    within1: 0,
    between1And10: 0,
    over10: 0,
    maxAbsoluteDelta: null,
    meanAbsoluteDelta: null,
    outlierCount: 0,
  },
  '499': {
    pathCount: 91,
    nodeCount: 1143,
    compared: 1143,
    exact: 810,
    within1: 1143,
    between1And10: 0,
    over10: 0,
    maxAbsoluteDelta: 0.0053,
    meanAbsoluteDelta: 0.0005,
    outlierCount: 0,
  },
  '599': {
    pathCount: 27,
    nodeCount: 83,
    compared: 83,
    exact: 24,
    within1: 66,
    between1And10: 13,
    over10: 4,
    maxAbsoluteDelta: 11.7006,
    meanAbsoluteDelta: 1.3859,
    outlierCount: 4,
  },
});

function compactEnvironmentGroundingCandidate(candidate) {
  return {
    instanceId: candidate.instanceId,
    assetId: candidate.assetId,
    layer: candidate.layer,
    kind: candidate.kind,
    sourceZoneId: candidate.sourceZoneId,
    sourceFile: candidate.sourceFile,
    x: candidate.x,
    y: candidate.y,
    elevationWorld: candidate.elevationWorld,
    yawRadians: candidate.yawRadians,
    scale: candidate.scale,
    assetClass: candidate.assetClass,
    bridgeRelated: candidate.bridgeRelated,
    originTerrainZ: candidate.originTerrainZ,
    placementBaseY: candidate.placementBaseY,
    effectiveScale: candidate.effectiveScale,
    worldBounds: candidate.worldBounds,
    placementStatus: candidate.placementStatus,
    supportBandMinY: candidate.supportBandMinY,
    supportBandMaxY: candidate.supportBandMaxY,
    supportVertexCount: candidate.supportVertexCount,
    supportGapMin: candidate.supportGapMin,
    supportGapMax: candidate.supportGapMax,
    supportGapMean: candidate.supportGapMean,
    supportGapMedian: candidate.supportGapMedian,
    meshVertexCount: candidate.meshVertexCount,
    meshTerrainSampleCount: candidate.meshTerrainSampleCount,
    meshTerrainGapMin: candidate.meshTerrainGapMin,
    meshTerrainGapMax: candidate.meshTerrainGapMax,
    supportFloatingCandidate: candidate.supportFloatingCandidate,
    terrainPenetrationCandidate: candidate.terrainPenetrationCandidate,
    boundsFloatingCandidate: candidate.boundsFloatingCandidate,
    boundsPenetrationCandidate: candidate.boundsPenetrationCandidate,
    unevenSupportCandidate: candidate.unevenSupportCandidate,
    groundingMismatchCandidate: candidate.groundingMismatchCandidate,
    bridgeCandidate: candidate.bridgeCandidate,
    evidenceGrade: candidate.evidenceGrade,
    rule: candidate.rule,
  };
}

function compactBoundsOverlapCandidate(candidate) {
  const compactSide = (side) => ({
    instanceId: side.instanceId,
    assetId: side.assetId,
    assetClass: side.assetClass,
    layer: side.layer,
    x: side.x,
    y: side.y,
    worldBounds: side.worldBounds,
  });
  return {
    pairId: candidate.pairId,
    left: compactSide(candidate.left),
    right: compactSide(candidate.right),
    overlap: candidate.overlap,
    focusBoundsDistance: candidate.focusBoundsDistance,
    nearFocus: candidate.nearFocus,
    evidenceGrade: candidate.evidenceGrade,
    rule: candidate.rule,
  };
}

function compactNpcGroundingCandidate(candidate) {
  return {
    groupId: candidate.groupId,
    zoneId: candidate.zoneId,
    serverWorldX: candidate.serverWorldX,
    serverWorldY: candidate.serverWorldY,
    localX: candidate.localX,
    localY: candidate.localY,
    tableZ: candidate.tableZ,
    terrainZ: candidate.terrainZ,
    delta: candidate.delta,
    tableZMinusTerrainZ: candidate.tableZMinusTerrainZ,
    absoluteDelta: candidate.absoluteDelta,
    bucket: candidate.bucket,
    npcFloatingCandidate: candidate.npcFloatingCandidate,
    npcEmbeddedCandidate: candidate.npcEmbeddedCandidate,
    overOutlierThreshold: candidate.overOutlierThreshold,
    radius: candidate.radius,
    territoryRadius: candidate.territoryRadius,
    patrolPathId: candidate.patrolPathId,
    hasMobs: candidate.hasMobs,
    mobs: candidate.mobs,
    evidenceGrade: candidate.evidenceGrade,
  };
}

function compactPatrolGroundingCandidate(candidate) {
  return {
    patrolPathId: candidate.patrolPathId,
    serial: candidate.serial,
    waitTime: candidate.waitTime,
    serverWorldX: candidate.serverWorldX,
    serverWorldY: candidate.serverWorldY,
    localX: candidate.localX,
    localY: candidate.localY,
    tableZ: candidate.tableZ,
    terrainZ: candidate.terrainZ,
    delta: candidate.delta,
    absoluteDelta: candidate.absoluteDelta,
    bucket: candidate.bucket,
    overOutlierThreshold: candidate.overOutlierThreshold,
    inBounds: candidate.inBounds,
    evidenceGrade: candidate.evidenceGrade,
  };
}

const environmentGroundingByZone = {};
const npcGroundingByZone = {};
const patrolGroundingByZone = {};
for (const zoneId of GROUNDING_ZONE_IDS) {
  const expectedEnvironment = EXPECTED_ENVIRONMENT_GROUNDING[zoneId];
  const expectedNpc = EXPECTED_NPC_GROUNDING[zoneId];
  const expectedPatrol = EXPECTED_PATROL_GROUNDING[zoneId];

  const environment = auditEnvironmentGrounding({
    zoneId,
    detail: true,
    limit: 20_000,
  });
  assertEqual(`r18.env.${zoneId}.checked`, environment.checked, environment.candidateCount);
  assertEqual(`r18.env.${zoneId}.unresolved`, environment.unresolvedCount, 0);
  assertJsonEqual(`r18.env.${zoneId}.layerCounts`, environment.layerCounts, expectedEnvironment.layerCounts);
  assertEqual(
    `r18.env.${zoneId}.analysisModeMeshVertices`,
    environment.analysisModeCounts['mesh-vertices'],
    environment.checked,
  );
  assertEqual(`r18.env.${zoneId}.bridgeRelated`, environment.bridgeRelatedCount, expectedEnvironment.bridgeRelated);
  assertEqual(
    `r18.env.${zoneId}.floating`,
    environment.supportFloatingCandidateCount,
    expectedEnvironment.floating,
  );
  assertEqual(
    `r18.env.${zoneId}.penetration`,
    environment.terrainPenetrationCandidateCount,
    expectedEnvironment.penetration,
  );
  assertEqual(
    `r18.env.${zoneId}.uneven`,
    environment.unevenSupportCandidateCount,
    expectedEnvironment.uneven,
  );
  assertEqual(
    `r18.env.${zoneId}.mismatch`,
    environment.groundingMismatchCandidateCount,
    expectedEnvironment.mismatch,
  );
  assertEqual(
    `r18.env.${zoneId}.overlap`,
    environment.boundsOverlapCandidateCount,
    expectedEnvironment.overlap,
  );
  assertEqual(
    `r18.env.${zoneId}.floatingArrayLength`,
    environment.floatingCandidates.length,
    expectedEnvironment.floating,
  );
  assertEqual(
    `r18.env.${zoneId}.penetrationArrayLength`,
    environment.terrainPenetrationCandidates.length,
    expectedEnvironment.penetration,
  );
  assertEqual(
    `r18.env.${zoneId}.overlapArrayLength`,
    environment.boundsOverlapCandidates.length,
    expectedEnvironment.overlap,
  );

  const floatingByClass = countBy(
    environment.floatingCandidates,
    (candidate) => candidate.assetClass,
  );
  const penetrationByClass = countBy(
    environment.terrainPenetrationCandidates,
    (candidate) => candidate.assetClass,
  );
  const overlapByPair = countBy(
    environment.boundsOverlapCandidates,
    (candidate) => [
      candidate.left.assetClass,
      candidate.right.assetClass,
    ].sort().join('|'),
  );
  assertJsonEqual(
    `r18.env.${zoneId}.floatingByClass`,
    floatingByClass,
    normalizedCountMap(expectedEnvironment.floatingByClass),
  );
  assertJsonEqual(
    `r18.env.${zoneId}.penetrationByClass`,
    penetrationByClass,
    normalizedCountMap(expectedEnvironment.penetrationByClass),
  );
  assertJsonEqual(
    `r18.env.${zoneId}.overlapByPair`,
    overlapByPair,
    normalizedCountMap(expectedEnvironment.overlapByPair),
  );
  assertEqual(
    `r18.env.${zoneId}.floatingClassSum`,
    Object.values(floatingByClass).reduce((sum, value) => sum + value, 0),
    expectedEnvironment.floating,
  );
  assertEqual(
    `r18.env.${zoneId}.penetrationClassSum`,
    Object.values(penetrationByClass).reduce((sum, value) => sum + value, 0),
    expectedEnvironment.penetration,
  );
  assertEqual(
    `r18.env.${zoneId}.overlapPairSum`,
    Object.values(overlapByPair).reduce((sum, value) => sum + value, 0),
    expectedEnvironment.overlap,
  );
  assertEqual(`r18.env.${zoneId}.grade`, environment.summary.evidenceGrade, 'C');

  environmentGroundingByZone[zoneId] = {
    zoneId: environment.zoneId,
    label: environment.label,
    bounds: environment.bounds,
    candidateCount: environment.candidateCount,
    checked: environment.checked,
    withMesh: environment.withMesh,
    unresolvedCount: environment.unresolvedCount,
    layerCounts: environment.layerCounts,
    analysisModeCounts: environment.analysisModeCounts,
    bridgeRelatedCount: environment.bridgeRelatedCount,
    candidateCounts: {
      supportFloating: environment.supportFloatingCandidateCount,
      terrainPenetration: environment.terrainPenetrationCandidateCount,
      unevenSupport: environment.unevenSupportCandidateCount,
      groundingMismatch: environment.groundingMismatchCandidateCount,
      boundsOverlap: environment.boundsOverlapCandidateCount,
    },
    byAssetClass: {
      floating: floatingByClass,
      terrainPenetration: penetrationByClass,
    },
    boundsOverlapByPair: overlapByPair,
    terrain: environment.terrain,
    gapThreshold: environment.gapThreshold,
    supportBandFraction: environment.supportBandFraction,
    boundsOverlapTolerance: environment.boundsOverlapTolerance,
    summary: environment.summary,
    compactSamples: {
      floating: environment.floatingCandidates
        .slice(0, 2)
        .map(compactEnvironmentGroundingCandidate),
      terrainPenetration: environment.terrainPenetrationCandidates
        .slice(0, 2)
        .map(compactEnvironmentGroundingCandidate),
      boundsOverlap: environment.boundsOverlapCandidates
        .slice(0, 2)
        .map(compactBoundsOverlapCandidate),
    },
    samplesTruncatedTo: 2,
    fullArraysWereEnumeratedForCountsAndHistograms: true,
  };

  const npc = auditNpcGrounding({ zoneId, limit: 2 });
  assertJsonEqual(
    `r18.npc.${zoneId}.counts`,
    [
      npc.compared,
      npc.groupsWithMobs,
      npc.exact,
      npc.within1,
      npc.between1And10,
      npc.over10,
      npc.floatingCandidateCount,
      npc.embeddedCandidateCount,
      npc.activeFloatingCandidateCount,
      npc.activeEmbeddedCandidateCount,
      npc.maxAbsoluteDelta,
    ],
    [
      expectedNpc.compared,
      expectedNpc.groupsWithMobs,
      expectedNpc.exact,
      expectedNpc.within1,
      expectedNpc.between1And10,
      expectedNpc.over10,
      expectedNpc.floating,
      expectedNpc.embedded,
      expectedNpc.activeFloating,
      expectedNpc.activeEmbedded,
      expectedNpc.maxAbsoluteDelta,
    ],
  );
  assertEqual(`r18.npc.${zoneId}.outlierCount`, npc.outlierCount, expectedNpc.over10);
  assertEqual(`r18.npc.${zoneId}.overOutlierThreshold`, npc.overOutlierThreshold, expectedNpc.over10);
  assertEqual(`r18.npc.${zoneId}.outOfBounds`, npc.outOfBounds, 0);
  assertEqual(`r18.npc.${zoneId}.nonFiniteTableZ`, npc.nonFiniteTableZ, 0);
  assertEqual(`r18.npc.${zoneId}.nonFiniteTerrainZ`, npc.nonFiniteTerrainZ, 0);

  npcGroundingByZone[zoneId] = {
    zoneId: npc.zoneId,
    terrain: npc.terrain,
    coordinateMapping: npc.coordinateMapping,
    counts: {
      groups: npc.groups,
      compared: npc.compared,
      groupsWithMobs: npc.groupsWithMobs,
      activeCompared: npc.activeCompared,
      exact: npc.exact,
      within1: npc.within1,
      between1And10: npc.between1And10,
      over10: npc.over10,
      overOutlierThreshold: npc.overOutlierThreshold,
      floatingCandidateCount: npc.floatingCandidateCount,
      embeddedCandidateCount: npc.embeddedCandidateCount,
      activeFloatingCandidateCount: npc.activeFloatingCandidateCount,
      activeEmbeddedCandidateCount: npc.activeEmbeddedCandidateCount,
      nonFiniteTableZ: npc.nonFiniteTableZ,
      nonFiniteTerrainZ: npc.nonFiniteTerrainZ,
      outOfBounds: npc.outOfBounds,
      forbiddenCenters: npc.forbiddenCenters,
      meanAbsoluteDelta: npc.meanAbsoluteDelta,
      maxAbsoluteDelta: npc.maxAbsoluteDelta,
      maxAbsoluteDeltaGroupId: npc.maxAbsoluteDeltaGroupId,
    },
    outlierCount: npc.outlierCount,
    compactOutliers: npc.outliers
      .slice(0, 2)
      .map(compactNpcGroundingCandidate),
    samplesTruncatedTo: 2,
    summary: npc.summary,
  };

  const patrol = auditPatrolGrounding({ zoneId, limit: 20 });
  assertJsonEqual(
    `r18.patrol.${zoneId}.counts`,
    [
      patrol.pathCount,
      patrol.nodeCount,
      patrol.compared,
      patrol.exact,
      patrol.within1,
      patrol.between1And10,
      patrol.over10,
      patrol.maxAbsoluteDelta,
      patrol.meanAbsoluteDelta,
      patrol.outlierCount,
    ],
    [
      expectedPatrol.pathCount,
      expectedPatrol.nodeCount,
      expectedPatrol.compared,
      expectedPatrol.exact,
      expectedPatrol.within1,
      expectedPatrol.between1And10,
      expectedPatrol.over10,
      expectedPatrol.maxAbsoluteDelta,
      expectedPatrol.meanAbsoluteDelta,
      expectedPatrol.outlierCount,
    ],
  );
  assertEqual(`r18.patrol.${zoneId}.nonFiniteTableZ`, patrol.nonFiniteTableZ, 0);
  assertEqual(`r18.patrol.${zoneId}.outOfBounds`, patrol.outOfBounds, 0);
  assertEqual(
    `r18.patrol.${zoneId}.outlierArrayLength`,
    patrol.outliers.length,
    expectedPatrol.outlierCount,
  );
  if (zoneId === '599') {
    assertJsonEqual(
      'r18.patrol.599.outlierIdentity',
      patrol.outliers.map((entry) => [
        entry.patrolPathId,
        entry.serial,
        entry.delta,
      ]),
      [
        [5990310, 2, 11.7006],
        [5990310, 3, 11.7002],
        [5990310, 4, 11.7001],
        [5990310, 5, 11.6992],
      ],
    );
  } else {
    assertEqual(`r18.patrol.${zoneId}.noOutliers`, patrol.outliers.length, 0);
  }
  patrolGroundingByZone[zoneId] = {
    zoneId: patrol.zoneId,
    terrain: patrol.terrain,
    coordinateMapping: patrol.coordinateMapping,
    counts: {
      pathCount: patrol.pathCount,
      nodeCount: patrol.nodeCount,
      compared: patrol.compared,
      exact: patrol.exact,
      within1: patrol.within1,
      between1And10: patrol.between1And10,
      over10: patrol.over10,
      overOutlierThreshold: patrol.overOutlierThreshold,
      nonFiniteTableZ: patrol.nonFiniteTableZ,
      outOfBounds: patrol.outOfBounds,
      meanAbsoluteDelta: patrol.meanAbsoluteDelta,
      maxAbsoluteDelta: patrol.maxAbsoluteDelta,
    },
    outlierCount: patrol.outlierCount,
    compactOutliers: patrol.outliers.map(compactPatrolGroundingCandidate),
    summary: patrol.summary,
  };
}

const environmentGroundingTotals = {
  zones: GROUNDING_ZONE_IDS.length,
  checked: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.checked, 0),
  unresolved: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.unresolvedCount, 0),
  bridgeRelated: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.bridgeRelatedCount, 0),
  floating: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.candidateCounts.supportFloating, 0),
  penetration: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.candidateCounts.terrainPenetration, 0),
  unevenSupport: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.candidateCounts.unevenSupport, 0),
  groundingMismatch: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.candidateCounts.groundingMismatch, 0),
  boundsOverlap: Object.values(environmentGroundingByZone)
    .reduce((sum, entry) => sum + entry.candidateCounts.boundsOverlap, 0),
};
assertJsonEqual('r18.env.totals', environmentGroundingTotals, {
  zones: 6,
  checked: 12873,
  unresolved: 0,
  bridgeRelated: 52,
  floating: 80,
  penetration: 3986,
  unevenSupport: 3235,
  groundingMismatch: 4558,
  boundsOverlap: 609,
});

const npcGroundingTotals = {
  zones: GROUNDING_ZONE_IDS.length,
  groups: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.groups, 0),
  compared: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.compared, 0),
  groupsWithMobs: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.groupsWithMobs, 0),
  over10: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.over10, 0),
  outlierCount: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.outlierCount, 0),
  floating: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.floatingCandidateCount, 0),
  embedded: Object.values(npcGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.embeddedCandidateCount, 0),
};
assertJsonEqual('r18.npc.totals', npcGroundingTotals, {
  zones: 6,
  groups: 15075,
  compared: 15075,
  groupsWithMobs: 13870,
  over10: 1056,
  outlierCount: 1056,
  floating: 1204,
  embedded: 174,
});

const patrolGroundingTotals = {
  zones: GROUNDING_ZONE_IDS.length,
  paths: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.pathCount, 0),
  nodes: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.nodeCount, 0),
  compared: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.compared, 0),
  exact: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.exact, 0),
  within1: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.within1, 0),
  between1And10: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.between1And10, 0),
  over10: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.counts.over10, 0),
  outlierCount: Object.values(patrolGroundingByZone)
    .reduce((sum, entry) => sum + entry.outlierCount, 0),
};
assertJsonEqual('r18.patrol.totals', patrolGroundingTotals, {
  zones: 6,
  paths: 126,
  nodes: 1310,
  compared: 1310,
  exact: 874,
  within1: 1293,
  between1And10: 13,
  over10: 4,
  outlierCount: 4,
});

const etcZoneManifest = getEtcZoneAssetManifest();
assertEqual('r16.manifest.schema', etcZoneManifest.schema, 1);
assertEqual('r16.manifest.status', etcZoneManifest.status, 'ready');
assertJsonEqual(
  'r16.assetNames.raw',
  [...ETC_ZONE_RAW_NAMES],
  ['v220.raw', 'v320.raw', 'v520.raw'],
);
assertJsonEqual(
  'r16.assetNames.auxiliaryNif',
  [...ETC_ZONE_AUXILIARY_NIF_NAMES],
  ['v220.nif', 'v520.nif'],
);
assertJsonEqual(
  'r16.grs.auxiliaryNifs.exact',
  auxiliaryNifEntries,
  [
    '/v121.NIF',
    '/v131.NIF',
    '/v220.NIF',
    '/v221.NIF',
    '/v222.NIF',
    '/v222s.NIF',
    '/v321.NIF',
    '/v321w.NIF',
    '/v420.NIF',
    '/v520.NIF',
  ],
);
assertJsonEqual(
  'r16.grs.auxiliaryNifs.archivedSubset',
  auxiliaryNifEntries.filter((name) => (
    ETC_ZONE_AUXILIARY_NIF_NAMES.includes(name.slice(1).toLowerCase())
  )),
  ['/v220.NIF', '/v520.NIF'],
);
assertJsonEqual(
  'r16.manifest.rawFiles',
  etcZoneManifest.sourceAssets.raw.map((entry) => entry.fileName),
  ['v220.raw', 'v320.raw', 'v520.raw'],
);
assertJsonEqual(
  'r16.manifest.auxiliaryNifFiles',
  etcZoneManifest.auxiliaryNifs.map((entry) => entry.fileName),
  ['v220.nif', 'v520.nif'],
);
assertEqual('r16.manifest.summary.zoneNifs', etcZoneManifest.summary.zoneNifs, 4);
assertEqual('r16.manifest.summary.auxiliaryNifs', etcZoneManifest.summary.auxiliaryNifs, 2);
assertEqual('r16.manifest.summary.archivedNifs', etcZoneManifest.summary.archivedNifs, 6);
assertEqual('r16.manifest.summary.archivedRaws', etcZoneManifest.summary.archivedRaws, 3);
assertJsonEqual(
  'r16.manifest.summary.aggregate',
  [
    etcZoneManifest.summary.zones,
    etcZoneManifest.summary.primitives,
    etcZoneManifest.summary.vertexCount,
    etcZoneManifest.summary.triangleCount,
    etcZoneManifest.summary.sourceShapes,
    etcZoneManifest.summary.skippedShapes,
    etcZoneManifest.summary.uvControllers,
  ],
  [4, 999, 190792, 269208, 5492, 4493, 19],
);
assertEqual('r16.manifest.missingSourceEntries', etcZoneManifest.missing.sourceEntries.length, 1);
assertJsonEqual(
  'r16.manifest.missingRaw120',
  [
    etcZoneManifest.missing.sourceEntries[0].entryName,
    etcZoneManifest.missing.sourceEntries[0].zoneId,
    etcZoneManifest.missing.sourceEntries[0].reason,
  ],
  ['/v120.raw', '120', 'not-present-in-etc.grs'],
);

const EXPECTED_MODEL_SUMMARIES = Object.freeze({
  '120': {
    primitiveCount: 62,
    vertexCount: 21012,
    triangleCount: 20127,
    sourceShapeCount: 858,
    skippedShapeCount: 796,
    referencedSourceTextureCount: 15,
    usedTextureCount: 13,
    uvControllerCount: 4,
    rawStatus: 'source-entry-missing',
    rawEntryName: '/v120.raw',
    sourceEntryName: '/z120.NIF',
  },
  '220': {
    primitiveCount: 559,
    vertexCount: 94629,
    triangleCount: 182625,
    sourceShapeCount: 2432,
    skippedShapeCount: 1873,
    referencedSourceTextureCount: 53,
    usedTextureCount: 51,
    uvControllerCount: 10,
    rawStatus: 'archived-in-unverified-coordinate-space',
    rawEntryName: '/v220.raw',
    sourceEntryName: '/z220.NIF',
  },
  '320': {
    primitiveCount: 231,
    vertexCount: 58877,
    triangleCount: 54976,
    sourceShapeCount: 1524,
    skippedShapeCount: 1293,
    referencedSourceTextureCount: 6,
    usedTextureCount: 5,
    uvControllerCount: 4,
    rawStatus: 'archived-in-unverified-coordinate-space',
    rawEntryName: '/v320.raw',
    sourceEntryName: '/z320.NIF',
  },
  '520': {
    primitiveCount: 147,
    vertexCount: 16274,
    triangleCount: 11480,
    sourceShapeCount: 678,
    skippedShapeCount: 531,
    referencedSourceTextureCount: 11,
    usedTextureCount: 9,
    uvControllerCount: 1,
    rawStatus: 'archived-in-unverified-coordinate-space',
    rawEntryName: '/v520.raw',
    sourceEntryName: '/z520.NIF',
  },
});
const modelSummaries = {};
for (const zoneId of ['120', '220', '320', '520']) {
  const expected = EXPECTED_MODEL_SUMMARIES[zoneId];
  const model = parsedModelFiles[zoneId];
  const metadataZone = etcZoneManifest.zones.find((entry) => entry.zoneId === zoneId);
  check(`r16.model.${zoneId}.metadataPresent`, Boolean(metadataZone), zoneId);
  assertEqual(`r16.model.${zoneId}.primitiveCount`, model.summary.primitiveCount, expected.primitiveCount);
  assertEqual(`r16.model.${zoneId}.vertexCount`, model.summary.vertexCount, expected.vertexCount);
  assertEqual(`r16.model.${zoneId}.triangleCount`, model.summary.triangleCount, expected.triangleCount);
  assertEqual(`r16.model.${zoneId}.sourceShapeCount`, model.summary.sourceShapeCount, expected.sourceShapeCount);
  assertEqual(`r16.model.${zoneId}.skippedShapeCount`, model.summary.skippedShapeCount, expected.skippedShapeCount);
  assertEqual(
    `r16.model.${zoneId}.referencedSourceTextureCount`,
    model.summary.referencedSourceTextureCount,
    expected.referencedSourceTextureCount,
  );
  assertEqual(`r16.model.${zoneId}.usedTextureCount`, model.summary.usedTextureCount, expected.usedTextureCount);
  assertEqual(`r16.model.${zoneId}.uvControllerCount`, model.source.uvControllers.length, expected.uvControllerCount);
  assertEqual(`r16.model.${zoneId}.conversionSourceShapes`, model.conversion.sourceShapes, expected.sourceShapeCount);
  assertEqual(`r16.model.${zoneId}.conversionSkippedShapes`, model.conversion.skippedShapes, expected.skippedShapeCount);
  assertJsonEqual(
    `r16.model.${zoneId}.conversionSkippedReasons`,
    model.conversion.skippedShapeReasons,
    { 'no-base-texture': expected.skippedShapeCount },
  );
  assertEqual(`r16.model.${zoneId}.rawStatus`, metadataZone.rawStatus, expected.rawStatus);
  assertEqual(`r16.model.${zoneId}.rawEntryName`, metadataZone.rawEntryName, expected.rawEntryName);
  assertEqual(`r16.model.${zoneId}.sourceEntryName`, metadataZone.sourceEntryName, expected.sourceEntryName);
  assertEqual(`r16.model.${zoneId}.missingOriginalPngCount`, metadataZone.missingOriginalPngTextures.length, zoneId === '520' ? 7 : 0);
  modelSummaries[zoneId] = {
    zoneId,
    sourceEntryName: metadataZone.sourceEntryName,
    rawEntryName: metadataZone.rawEntryName,
    rawStatus: metadataZone.rawStatus,
    primitiveCount: model.summary.primitiveCount,
    vertexCount: model.summary.vertexCount,
    triangleCount: model.summary.triangleCount,
    sourceShapeCount: model.summary.sourceShapeCount,
    skippedShapeCount: model.summary.skippedShapeCount,
    referencedSourceTextureCount: model.summary.referencedSourceTextureCount,
    usedTextureCount: model.summary.usedTextureCount,
    uvControllerCount: model.source.uvControllers.length,
    missingOriginalPngTextures: metadataZone.missingOriginalPngTextures,
    boundsSize: model.bounds.size,
    conversion: {
      rawVertices: model.conversion.rawVertices,
      rawTriangles: model.conversion.rawTriangles,
      sourceTriShapeCount: model.conversion.sourceTriShapeCount,
      sourceTriStripsCount: model.conversion.sourceTriStripsCount,
      skippedShapeReasons: model.conversion.skippedShapeReasons,
    },
  };
}

function parseIndoorRows(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, lineIndex) => {
      const fields = line.split(/\s+/).map(Number);
      if (fields.length !== 6 || fields.some((value) => !Number.isInteger(value))) {
        throw new Error(`invalid indoor.txt row ${lineIndex + 1}: ${line}`);
      }
      return {
        lineNumber: lineIndex + 1,
        zoneId: String(fields[0]),
        minX: fields[1],
        minY: fields[2],
        maxX: fields[3],
        maxY: fields[4],
        sixthField: fields[5],
        rawFields: fields,
      };
    });
}

const indoorRows = parseIndoorRows(
  fs.readFileSync(FROZEN_INPUT_SPECS.indoorText.filePath, 'utf8'),
);
const expectedIndoorRows = [
  ['121', -8345, 44675, -6505, 46515, 641],
  ['131', -8480, 46080, -6420, 48140, 641],
  ['122', 14075, 6885, 15075, 7885, 641],
  ['221', 4975, 4655, 7885, 7565, 1281],
  ['220', -4000, 5500, 1000, 10500, 641],
  ['320', 25000, 25000, 30000, 30000, 641],
  ['222', 14075, 6885, 15075, 7885, 641],
  ['321', 36000, 18500, 39750, 22250, 1281],
  ['322', 14075, 6885, 15075, 7885, 641],
  ['420', 10000, 25000, 15000, 30000, 641],
];
assertJsonEqual(
  'r16.indoorRows.exact',
  indoorRows.map((row) => [
    row.zoneId,
    row.minX,
    row.minY,
    row.maxX,
    row.maxY,
    row.sixthField,
  ]),
  expectedIndoorRows,
);
const indoorRowByZone = new Map(
  indoorRows.map((row) => [row.zoneId, row]),
);
assertEqual('r16.indoorRows.has120', indoorRowByZone.has('120'), false);
assertEqual('r16.indoorRows.has520', indoorRowByZone.has('520'), false);
assertEqual('r16.indoorRows.has122', indoorRowByZone.has('122'), true);
assertEqual('r16.indoorRows.has322', indoorRowByZone.has('322'), true);

const ACTIVE_INTERIOR_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '520',
]);
const ALIAS_TARGET_BY_INTERIOR = Object.freeze({ 122: '222', 322: '222' });
const SERVER_ONLY_SHADOW_ZONE_IDS = Object.freeze(['420']);
const mainSceneRows = mainSceneNifNames.map((entryName) => {
  const match = /^\/z(\d+)\.NIF$/i.exec(entryName);
  if (!match) throw new Error(`unexpected main scene entry: ${entryName}`);
  const zoneId = match[1];
  const world = WORLDS.get(zoneId) ?? null;
  const interiorScene = world?.interiorScene ?? null;
  const indoorRow = indoorRowByZone.get(zoneId) ?? null;
  const aliasZoneIds = { 222: ['122', '322'] }[zoneId] ?? [];
  const activeInterior = ACTIVE_INTERIOR_IDS.includes(zoneId);
  const serverOnlyShadow = SERVER_ONLY_SHADOW_ZONE_IDS.includes(zoneId);
  let status = 'direct-main-scene-unwired';
  if (interiorScene) status = 'runtime-wired';
  else if (aliasZoneIds.length > 0) status = 'alias-target-unwired';
  else if (!world) status = 'no-current-runtime-world';
  return {
    zoneId,
    sourceEntryName: entryName,
    mainSceneResourcePresent: true,
    runtimeWorldPresent: Boolean(world),
    webRuntimeWired: Boolean(interiorScene),
    runtimeInteriorSceneSourceEntry: interiorScene?.sourceEntryName ?? null,
    indoorTablePresent: Boolean(indoorRow),
    indoorRow,
    aliasedByZoneIds: aliasZoneIds,
    activeInterior,
    serverOnlyShadow,
    excludedFromR16Counts: serverOnlyShadow,
    status,
  };
});
assertEqual('r16.mainSceneRows.count', mainSceneRows.length, 10);
assertJsonEqual(
  'r16.mainSceneRows.wiredIds',
  mainSceneRows.filter((row) => row.webRuntimeWired).map((row) => row.zoneId),
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'r16.mainSceneRows.activePendingIds',
  mainSceneRows
    .filter((row) => row.activeInterior && !row.webRuntimeWired)
    .map((row) => row.zoneId),
  ['121', '131', '221', '222', '321'],
);
assertJsonEqual(
  'r16.mainSceneRows.directUnwiredIds',
  mainSceneRows
    .filter((row) => row.status === 'direct-main-scene-unwired')
    .map((row) => row.zoneId),
  ['121', '131', '221', '321'],
);
assertJsonEqual(
  'r16.mainSceneRows.aliasTargetIds',
  mainSceneRows
    .filter((row) => row.status === 'alias-target-unwired')
    .map((row) => row.zoneId),
  ['222'],
);
assertJsonEqual(
  'r16.mainSceneRows.serverOnlyShadowIds',
  mainSceneRows
    .filter((row) => row.serverOnlyShadow)
    .map((row) => row.zoneId),
  ['420'],
);
const serverOnlyShadowRow = mainSceneRows.find(
  (row) => row.zoneId === SERVER_ONLY_SHADOW_ZONE_IDS[0],
);
const serverOnlyShadow = Object.freeze({
  zoneId: '420',
  activeInterior: serverOnlyShadowRow.activeInterior,
  runtimeWorldPresent: serverOnlyShadowRow.runtimeWorldPresent,
  mainSceneResourcePresent: serverOnlyShadowRow.mainSceneResourcePresent,
  sourceEntryName: serverOnlyShadowRow.sourceEntryName,
  excludedFromR16Counts: serverOnlyShadowRow.excludedFromR16Counts,
  excludedFromActiveUnwired: !serverOnlyShadowRow.activeInterior,
  ownership: Object.freeze({
    evidenceId: 'E132',
    residualId: 'W019-R15',
  }),
  boundary:
    'Server-only shadow overlay absent from runtime map worlds; excluded from R16 active interior wiring counts.',
});
assertJsonEqual(
  'r16.serverOnlyShadow',
  serverOnlyShadow,
  {
    zoneId: '420',
    activeInterior: false,
    runtimeWorldPresent: false,
    mainSceneResourcePresent: true,
    sourceEntryName: '/z420.NIF',
    excludedFromR16Counts: true,
    excludedFromActiveUnwired: true,
    ownership: {
      evidenceId: 'E132',
      residualId: 'W019-R15',
    },
    boundary:
      'Server-only shadow overlay absent from runtime map worlds; excluded from R16 active interior wiring counts.',
  },
);
const R16_SCENE_WIRING_LAYERS = Object.freeze({
  wiredSceneIds: Object.freeze(
    mainSceneRows
      .filter((row) => row.webRuntimeWired)
      .map((row) => row.zoneId),
  ),
  activeMainScenePendingIds: Object.freeze(
    mainSceneRows
      .filter((row) => row.activeInterior && !row.webRuntimeWired)
      .map((row) => row.zoneId),
  ),
  directMainSceneUnwiredIds: Object.freeze(
    mainSceneRows
      .filter((row) => row.status === 'direct-main-scene-unwired')
      .map((row) => row.zoneId),
  ),
  aliasTargetMainSceneIds: Object.freeze(
    mainSceneRows
      .filter((row) => row.status === 'alias-target-unwired')
      .map((row) => row.zoneId),
  ),
  aliasConsumerZoneIds: Object.freeze(['122', '322']),
  aliasIdentityStatus: '122/322→222 static alias identity closed by E132; loader/cache runtime open',
  serverOnlyShadowIds: Object.freeze(
    mainSceneRows
      .filter((row) => row.serverOnlyShadow)
      .map((row) => row.zoneId),
  ),
  unwiredActiveInteriorIds: Object.freeze([
    '121',
    '122',
    '131',
    '221',
    '222',
    '321',
    '322',
  ]),
});

const activeInteriorRows = ACTIVE_INTERIOR_IDS.map((zoneId) => {
  const world = WORLDS.get(zoneId) ?? null;
  const interiorScene = world?.interiorScene ?? null;
  const aliasTargetZoneId = ALIAS_TARGET_BY_INTERIOR[zoneId] ?? null;
  const directEntryName = etcEntryByName.has(`/z${zoneId}.nif`)
    ? `/z${zoneId}.NIF`
    : null;
  const originalEffectiveZoneId = aliasTargetZoneId ?? zoneId;
  const originalEffectiveSceneEntry = `/z${originalEffectiveZoneId}.NIF`;
  check(
    `r16.activeInterior.${zoneId}.worldPresent`,
    Boolean(world),
    `${zoneId} in WORLDS`,
  );
  return {
    zoneId,
    worldPresent: Boolean(world),
    webRuntimeWired: Boolean(interiorScene),
    webRuntimeSceneEntry: interiorScene?.sourceEntryName ?? null,
    webRuntimeModelUrl: interiorScene?.modelUrl ?? null,
    directMainSceneEntry: directEntryName,
    directMainSceneResourcePresent: Boolean(directEntryName),
    aliasTargetZoneId,
    originalEffectiveSceneEntry,
    indoorTablePresent: indoorRowByZone.has(zoneId),
    indoorRow: indoorRowByZone.get(zoneId) ?? null,
    status: interiorScene
      ? 'runtime-wired'
      : aliasTargetZoneId
        ? 'alias-target-unwired'
        : 'direct-main-scene-unwired',
  };
});
assertEqual('r16.activeInteriors.count', activeInteriorRows.length, 11);
assertJsonEqual(
  'r16.activeInteriors.wiredIds',
  activeInteriorRows.filter((row) => row.webRuntimeWired).map((row) => row.zoneId),
  ['120', '220', '320', '520'],
);
assertJsonEqual(
  'r16.activeInteriors.unwiredIds',
  activeInteriorRows
    .filter((row) => !row.webRuntimeWired)
    .map((row) => row.zoneId),
  ['121', '122', '131', '221', '222', '321', '322'],
);
assertJsonEqual(
  'r16.activeInteriors.noDirectSceneOrAlias',
  activeInteriorRows
    .filter((row) => !row.directMainSceneResourcePresent && !row.aliasTargetZoneId)
    .map((row) => row.zoneId),
  [],
);
assertEqual(
  'r16.runtime.interiorSceneCount',
  [...WORLDS.values()].filter((world) => world.interiorScene).length,
  4,
);
assertEqual('r16.runtime.world420Present', WORLDS.has('420'), false);

assertEqual(
  'r16.indoor.activeRowsWithoutDirectMainSceneCount',
  indoorRows.filter((row) => !etcEntryByName.has(`/z${row.zoneId}.nif`)).length,
  2,
);
assertJsonEqual(
  'r16.indoor.activeRowsWithoutDirectMainScene',
  indoorRows
    .filter((row) => !etcEntryByName.has(`/z${row.zoneId}.nif`))
    .map((row) => row.zoneId)
    .sort(),
  ['122', '322'],
);
assertJsonEqual(
  'r16.indoor.directMainScenesWithoutIndoorRow',
  mainSceneRows
    .filter((row) => !row.indoorTablePresent)
    .map((row) => row.zoneId),
  ['120', '520'],
);

const aliasRows = ['122', '322'].map((zoneId) => {
  const targetZoneId = ALIAS_TARGET_BY_INTERIOR[zoneId];
  assertEqual(
    `r16.alias.${zoneId}.directSceneAbsent`,
    etcEntryByName.has(`/z${zoneId}.nif`),
    false,
  );
  assertEqual(
    `r16.alias.${zoneId}.sharedScenePresent`,
    etcEntryByName.has('/z222.nif'),
    true,
  );
  const world = WORLDS.get(zoneId);
  assertEqual(`r16.alias.${zoneId}.worldPresent`, Boolean(world), true);
  assertEqual(`r16.alias.${zoneId}.runtimeSceneAbsent`, world?.interiorScene ?? null, null);
  return {
    zoneId,
    targetZoneId,
    rule: 'FUN_0057A0E0: (param_1 % 100) == 0x16 selects the Zone 222 alias',
    effectiveSceneEntry: '/z222.NIF',
    effectiveTobEntry: '/z222.tob',
    directSceneEntryAbsent: true,
    sharedSceneEntryPresent: true,
    webLoaderAliasImplemented: false,
    webRuntimeWired: false,
    evidenceBoundary:
      'E131 records the scene-wiring gap and binary literal anchors; 122/322→222 static alias identity is closed by E132, while loader/cache runtime remains open.',
  };
});
assertJsonEqual(
  'r16.alias.rows',
  aliasRows.map((row) => [row.zoneId, row.targetZoneId, row.effectiveSceneEntry]),
  [['122', '222', '/z222.NIF'], ['322', '222', '/z222.NIF']],
);

assertEqual(
  'r16.constants.clientUnitsPerWorldUnit',
  INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
  20,
);
assertApprox(
  'r16.constants.worldScale',
  INTERIOR_SCENE_WORLD_SCALE,
  0.05,
  1e-12,
);
assertEqual(
  'r16.constants.presentationSource',
  INTERIOR_SCENE_PRESENTATION_SOURCE,
  'web-replica-presentation-fit',
);
assertEqual(
  'r16.constants.precision',
  INTERIOR_SCENE_PRECISION,
  'B-inferred/presentation-only',
);

const EXPECTED_WIRED_TRANSFORMS = Object.freeze({
  '120': {
    translation: { x: 3577.4, y: -40, z: -45916.102 },
    mappedMin: [-33.1875, -250.362036, -723.6395],
    mappedMax: [1053.940039, 801.318555, 2142.526125],
    overflow: { minX: 33.1875, maxX: 13.940039, minZ: 723.6395, maxZ: 0 },
  },
  '220': {
    translation: { x: 4000, y: -242, z: -5500 },
    mappedMin: [0, -185.326514, 1999.998438],
    mappedMax: [3000.000195, 555.85, 4999.998438],
    overflow: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  },
  '320': {
    translation: { x: -25000, y: -347.5, z: -25000 },
    mappedMin: [599.2, -327.55708, 1496.35],
    mappedMax: [3799.2, 453.334668, 4671.35],
    overflow: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  },
  '520': {
    translation: { x: 13000, y: 468, z: -2000 },
    mappedMin: [571.5, -119.626953, 1407.055469],
    mappedMax: [3006.778125, 388.11261, 2365.892188],
    overflow: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  },
});
const wiredRuntimeRows = {};
for (const zoneId of ['120', '220', '320', '520']) {
  const world = WORLDS.get(zoneId);
  const interiorScene = world?.interiorScene;
  check(`r16.wired.${zoneId}.interiorScene`, Boolean(interiorScene), zoneId);
  const expected = EXPECTED_WIRED_TRANSFORMS[zoneId];
  const built = buildInteriorSceneModelMatrix(interiorScene, interiorScene.sourceBounds);
  const transform = interiorScene.transform;
  assertEqual(
    `r16.wired.${zoneId}.placementSource`,
    interiorScene.placementSource,
    INTERIOR_SCENE_PRESENTATION_SOURCE,
  );
  assertEqual(
    `r16.wired.${zoneId}.precision`,
    interiorScene.precision,
    INTERIOR_SCENE_PRECISION,
  );
  assertEqual(`r16.wired.${zoneId}.authoritativeCollision`, interiorScene.authoritativeCollision, false);
  assertApprox(`r16.wired.${zoneId}.scale`, transform.scale, 0.05, 1e-12);
  assertApprox(
    `r16.wired.${zoneId}.sourceToWorldRatio`,
    transform.sourceToWorldRatio,
    20,
    1e-12,
  );
  assertJsonEqual(`r16.wired.${zoneId}.axisSigns`, transform.axisSigns, [1, 1, -1]);
  assertEqual(`r16.wired.${zoneId}.reflectionAxis`, transform.reflectionAxis, 'z');
  assertEqual(`r16.wired.${zoneId}.determinantSign`, transform.determinantSign, -1);
  assertEqual(`r16.wired.${zoneId}.yawRadians`, transform.yawRadians, 0);
  assertJsonEqual(
    `r16.wired.${zoneId}.playableHorizontalBounds`,
    transform.playableHorizontalBounds,
    {
      x: { min: 0, max: world.width },
      z: { min: 0, max: world.height },
    },
  );
  assertJsonEqual(`r16.wired.${zoneId}.translation`, transform.translation, expected.translation);
  assertJsonEqual(
    `r16.wired.${zoneId}.mappedBounds`,
    [
      roundArray(interiorScene.mappedBounds.min, 6),
      roundArray(interiorScene.mappedBounds.max, 6),
    ],
    [expected.mappedMin, expected.mappedMax],
  );
  assertJsonEqual(
    `r16.wired.${zoneId}.boundsOverflow`,
    {
      minX: round(interiorScene.boundsOverflow.minX),
      maxX: round(interiorScene.boundsOverflow.maxX),
      minZ: round(interiorScene.boundsOverflow.minZ),
      maxZ: round(interiorScene.boundsOverflow.maxZ),
    },
    expected.overflow,
  );
  assertApprox(`r16.wired.${zoneId}.modelMatrix.0`, built.matrix[0], 0.05, 1e-7);
  assertApprox(`r16.wired.${zoneId}.modelMatrix.5`, built.matrix[5], 0.05, 1e-7);
  assertApprox(`r16.wired.${zoneId}.modelMatrix.10`, built.matrix[10], -0.05, 1e-7);
  assertApprox(
    `r16.wired.${zoneId}.modelMatrix.tx`,
    built.matrix[12],
    expected.translation.x,
    1e-3,
  );
  assertApprox(
    `r16.wired.${zoneId}.modelMatrix.ty`,
    built.matrix[13],
    expected.translation.y,
    1e-3,
  );
  assertApprox(
    `r16.wired.${zoneId}.modelMatrix.tz`,
    built.matrix[14],
    expected.translation.z,
    1e-3,
  );
  wiredRuntimeRows[zoneId] = {
    zoneId,
    modelUrl: interiorScene.modelUrl,
    sourceEntryName: interiorScene.sourceEntryName,
    sourceBounds: interiorScene.sourceBounds,
    placement: built.placement,
    transform,
    mappedBounds: interiorScene.mappedBounds,
    boundsOverflow: interiorScene.boundsOverflow,
    modelMatrix: roundArray(Array.from(built.matrix), 6),
    overflowAssessment: zoneId === '120'
      ? 'presentation-fit does not contain source bounds inside playable horizontal bounds; not an axis-sign or float-rounding error'
      : 'no horizontal overflow against the configured playable bounds',
  };
}

assertJsonEqual(
  'r16.wired.120.overflowExactlyNonZero',
  [
    wiredRuntimeRows['120'].boundsOverflow.minX > 0,
    wiredRuntimeRows['120'].boundsOverflow.maxX > 0,
    wiredRuntimeRows['120'].boundsOverflow.minZ > 0,
    wiredRuntimeRows['120'].boundsOverflow.maxZ === 0,
  ],
  [true, true, true, true],
);
for (const zoneId of ['220', '320', '520']) {
  assertJsonEqual(
    `r16.wired.${zoneId}.advanced`,
    Object.values(wiredRuntimeRows[zoneId].boundsOverflow).every((value) => value === 0),
    true,
  );
}

const archivedRawRows = etcZoneManifest.sourceAssets.raw.map((entry) => ({
  zoneId: entry.zoneId,
  entryName: entry.entryName,
  fileName: entry.fileName,
  bytes: entry.bytes,
  sha256: entry.sha256,
  path: entry.path,
  heightProbe: entry.heightProbe,
}));
assertEqual('r16.rawArchived.count', archivedRawRows.length, 3);
for (const entry of archivedRawRows) {
  assertJsonEqual(
    `r16.rawArchived.${entry.fileName}.shape`,
    [
      entry.bytes,
      entry.heightProbe.width,
      entry.heightProbe.height,
      entry.heightProbe.sampleFormat,
      entry.heightProbe.coordinateAlignment,
      entry.heightProbe.authoritativeCollision,
    ],
    [821_762, 641, 641, 'uint16le', 'unverified', false],
  );
}
assertEqual('r16.rawArchived.noV120', archivedRawRows.some((entry) => entry.fileName === 'v120.raw'), false);
assertEqual('r16.grs.rawEntryCount', rawEntryNames.length, 13);

const archivedAuxiliaryNifRows = etcZoneManifest.auxiliaryNifs.map((entry) => ({
  fileName: entry.fileName,
  entryName: entry.entryName,
  bytes: entry.bytes,
  sha256: entry.sha256,
  blockCount: entry.blockCount,
  parsedBlockCount: entry.parsedBlockCount,
  shapeCount: entry.shapeCount,
  geometryCount: entry.geometryCount,
  unresolvedBlockTypes: entry.unresolvedBlockTypes,
}));
assertJsonEqual(
  'r16.auxiliaryNifs.shape',
  archivedAuxiliaryNifRows.map((entry) => [
    entry.fileName,
    entry.blockCount,
    entry.parsedBlockCount,
    entry.shapeCount,
    entry.geometryCount,
  ]),
  [
    ['v220.nif', 16, 16, 4, 4],
    ['v520.nif', 129, 127, 41, 41],
  ],
);

const usedTextureFilesByZone = Object.fromEntries(
  etcZoneManifest.zones.map((entry) => [entry.zoneId, new Set(entry.usedTextureFiles)]),
);
const shapeImportedByEtcZoneImporter = (shape, usedTextureSet) => {
  const baseSlot = shape.textureInfo?.base;
  return Boolean(
    baseSlot?.source
    && baseSlot.file?.pngFileName
    && usedTextureSet.has(baseSlot.file.pngFileName.toLowerCase()),
  );
};
const waterAuditByZone = {};
for (const zoneId of ['120', '220', '320', '520']) {
  const nifSpec = FROZEN_INPUT_SPECS[`nif${zoneId}`];
  const parsed = parseNif(fs.readFileSync(nifSpec.filePath), {
    extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
  });
  const root = parsed.blocks[parsed.rootIndex ?? 0];
  const shapes = collectSceneLods(parsed).flatMap((lod) => lod.shapes);
  const usedTextureSet = usedTextureFilesByZone[zoneId];
  const directNodeRefs = new Set(
    (root.children ?? []).filter((childRef) => (
      parsed.blocks[childRef]?.name?.toLowerCase().startsWith('water')
    )),
  );
  const directWaterNodeEntries = (root.children ?? [])
    .map((childRef, directRootChildIndex) => {
      const block = parsed.blocks[childRef];
      if (!directNodeRefs.has(childRef)) return null;
      const childShapes = shapes.filter((shape) => (
        shape.ancestorNodes[1]?.blockIndex === childRef
      ));
      const shapeRows = childShapes.map((shape) => {
        const baseSlot = shape.textureInfo?.base;
        return {
          blockIndex: shape.blockIndex,
          shapeName: shape.name,
          baseTextureSource: baseSlot?.source?.sourceFileName ?? null,
          baseTextureFile: baseSlot?.file?.pngFileName ?? null,
          baseTextureIsNull: !baseSlot?.source,
          imported: shapeImportedByEtcZoneImporter(shape, usedTextureSet),
        };
      });
      return {
        directRootChildIndex,
        blockIndex: childRef,
        name: block.name,
        type: block.type,
        shapeBlockIndices: shapeRows.map((row) => row.blockIndex),
        shapeCount: shapeRows.length,
        baseTextureNullCount: shapeRows.filter((row) => row.baseTextureIsNull).length,
        importedShapeCount: shapeRows.filter((row) => row.imported).length,
        allBaseTexturesNull: shapeRows.every((row) => row.baseTextureIsNull),
        originalRuleWouldDeleteSubtree: true,
        shapes: shapeRows,
      };
    })
    .filter(Boolean);
  const directShapeBlockSet = new Set(
    directWaterNodeEntries.flatMap((entry) => entry.shapeBlockIndices),
  );
  const nestedWaterLikeShapes = shapes
    .filter((shape) => !directShapeBlockSet.has(shape.blockIndex))
    .filter((shape) => (
      shape.ancestorNames
        .slice(1)
        .some((name) => name.toLowerCase().includes('water'))
      || (shape.material?.name ?? '').toLowerCase().includes('water')
    ))
    .map((shape) => {
      const baseSlot = shape.textureInfo?.base;
      return {
        blockIndex: shape.blockIndex,
        shapeName: shape.name,
        nodePath: shape.nodePath,
        ancestorNames: shape.ancestorNames,
        materialName: shape.material?.name ?? null,
        baseTextureSource: baseSlot?.source?.sourceFileName ?? null,
        baseTextureFile: baseSlot?.file?.pngFileName ?? null,
        imported: shapeImportedByEtcZoneImporter(shape, usedTextureSet),
        originalRuleWouldDelete: false,
      };
    })
    .sort((left, right) => left.blockIndex - right.blockIndex);
  const importedShapeCount = shapes
    .filter((shape) => shapeImportedByEtcZoneImporter(shape, usedTextureSet))
    .length;
  const baseNullShapeCount = shapes.filter(
    (shape) => !shape.textureInfo?.base?.source,
  ).length;
  assertEqual(
    `r16.water.${zoneId}.allShapesCount`,
    shapes.length,
    modelSummaries[zoneId].sourceShapeCount,
  );
  assertEqual(
    `r16.water.${zoneId}.baseNullCountMatchesImporterSkip`,
    baseNullShapeCount,
    modelSummaries[zoneId].skippedShapeCount,
  );
  assertEqual(
    `r16.water.${zoneId}.importedCountMatchesModelPrimitives`,
    importedShapeCount,
    modelSummaries[zoneId].primitiveCount,
  );
  const directShapeCount = directWaterNodeEntries.reduce(
    (sum, entry) => sum + entry.shapeCount,
    0,
  );
  const directImportedShapeCount = directWaterNodeEntries.reduce(
    (sum, entry) => sum + entry.importedShapeCount,
    0,
  );
  waterAuditByZone[zoneId] = {
    sourceEntryName: modelSummaries[zoneId].sourceEntryName,
    rootBlockIndex: root.index,
    rootName: root.name,
    rootChildCount: root.children.length,
    directWaterNodeCount: directWaterNodeEntries.length,
    directWaterShapeCount: directShapeCount,
    directWaterImportedShapeCount: directImportedShapeCount,
    directWaterNodes: directWaterNodeEntries,
    nestedWaterLikeShapeCount: nestedWaterLikeShapes.length,
    nestedWaterLikeImportedShapeCount: nestedWaterLikeShapes
      .filter((shape) => shape.imported).length,
    nestedWaterLikeShapes,
    importerAllShapeCount: shapes.length,
    importerBaseNullShapeCount: baseNullShapeCount,
    importerImportedShapeCount: importedShapeCount,
    semanticAssessment: {
      originalRule: 'root-direct-child name prefix water is removed before scene collection',
      webRuleImplemented: false,
      webObservedMechanism: 'shapes without a base texture are skipped as no-base-texture',
      rootDirectOutcomeCoincidence: directShapeCount === 0
        ? 'not-applicable-no-root-direct-water'
        : directImportedShapeCount === 0
          ? 'unimported-through-base-texture-filter-not-through-water-rule'
          : 'divergent-root-direct-water-imported',
      nestedWaterLikeOutcome: nestedWaterLikeShapes.length === 0
        ? 'no-nested-water-like-shape'
        : nestedWaterLikeShapes.every((shape) => shape.imported)
          ? 'imported-and-original-root-only-rule-would-retain-them'
          : 'nested-water-like-shape-mix-requires-review',
    },
  };
}

assertJsonEqual(
  'r16.water.120.directNodes',
  waterAuditByZone['120'].directWaterNodes.map((entry) => [
    entry.name,
    entry.blockIndex,
    entry.shapeCount,
    entry.importedShapeCount,
    entry.allBaseTexturesNull,
  ]),
  [
    ['water_dm01', 212, 42, 0, true],
    ['water_dm02', 339, 7, 0, true],
  ],
);
assertJsonEqual(
  'r16.water.120.nestedBlocks',
  waterAuditByZone['120'].nestedWaterLikeShapes.map((shape) => [
    shape.blockIndex,
    shape.materialName,
    shape.baseTextureFile,
    shape.imported,
  ]),
  [
    [397, 'water', 'z120_06.png', true],
    [664, 'water', 'z120_06.png', true],
  ],
);
assertJsonEqual(
  'r16.water.220.directNodes',
  waterAuditByZone['220'].directWaterNodes,
  [],
);
assertJsonEqual(
  'r16.water.220.nestedBlocks',
  waterAuditByZone['220'].nestedWaterLikeShapes.map((shape) => [
    shape.blockIndex,
    shape.materialName,
    shape.baseTextureFile,
    shape.imported,
  ]),
  [
    [7856, 'avartron_water', 'z220_52.png', true],
    [7869, 'avartron_water', 'z220_52.png', true],
    [7877, 'avartron_water', 'z220_52.png', true],
    [7885, 'avartron_water', 'z220_52.png', true],
    [7893, 'avartron_water', 'z220_52.png', true],
  ],
);
assertJsonEqual(
  'r16.water.320.directNodes',
  waterAuditByZone['320'].directWaterNodes,
  [],
);
assertJsonEqual(
  'r16.water.320.nestedBlocks',
  waterAuditByZone['320'].nestedWaterLikeShapes.map((shape) => [
    shape.blockIndex,
    shape.materialName,
    shape.baseTextureFile,
    shape.imported,
  ]),
  [
    [4378, 'avartron_water', 'z320_03.png', true],
    [4483, 'avartron_water', 'z320_03.png', true],
  ],
);
assertJsonEqual(
  'r16.water.520.directNodes',
  waterAuditByZone['520'].directWaterNodes.map((entry) => [
    entry.name,
    entry.blockIndex,
    entry.shapeBlockIndices[0],
    entry.importedShapeCount,
    entry.allBaseTexturesNull,
  ]),
  [
    ['water_lava01', 2267, 2268, 0, true],
    ['water_lava12', 2270, 2271, 0, true],
    ['water_lava05', 2273, 2274, 0, true],
    ['water_lava11', 2276, 2277, 0, true],
    ['water_lava06', 2279, 2280, 0, true],
    ['water_lava04', 2282, 2283, 0, true],
    ['water_lava08', 2285, 2286, 0, true],
    ['water_lava03', 2288, 2289, 0, true],
    ['water_lava07', 2291, 2292, 0, true],
    ['water_lava09', 2294, 2295, 0, true],
    ['water_lava10', 2297, 2298, 0, true],
    ['water_lava02', 2300, 2301, 0, true],
  ],
);
assertEqual('r16.water.520.nestedCount', waterAuditByZone['520'].nestedWaterLikeShapeCount, 0);
assertJsonEqual(
  'r16.water.totals',
  {
    rootDirectWaterNodeCount: Object.values(waterAuditByZone)
      .reduce((sum, entry) => sum + entry.directWaterNodeCount, 0),
    rootDirectWaterShapeCount: Object.values(waterAuditByZone)
      .reduce((sum, entry) => sum + entry.directWaterShapeCount, 0),
    rootDirectImportedShapeCount: Object.values(waterAuditByZone)
      .reduce((sum, entry) => sum + entry.directWaterImportedShapeCount, 0),
    nestedWaterLikeShapeCount: Object.values(waterAuditByZone)
      .reduce((sum, entry) => sum + entry.nestedWaterLikeShapeCount, 0),
    nestedWaterLikeImportedShapeCount: Object.values(waterAuditByZone)
      .reduce((sum, entry) => sum + entry.nestedWaterLikeImportedShapeCount, 0),
  },
  {
    rootDirectWaterNodeCount: 14,
    rootDirectWaterShapeCount: 61,
    rootDirectImportedShapeCount: 0,
    nestedWaterLikeShapeCount: 9,
    nestedWaterLikeImportedShapeCount: 9,
  },
);
check(
  'r16.water.webImporterHasNoWaterDeletionRule',
  !/water/i.test(workspaceTexts.etcZoneImporter),
  'import-gayax-etc-zones.js contains no water-name deletion rule',
);
check(
  'r16.water.webImporterOnlySkipsNoBase',
  /skippedShapeReasons|no-base-texture/.test(workspaceTexts.etcZoneImporter),
  'importer records skipped no-base-texture shapes',
);

const SHARED_DOCUMENT_METADATA = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: [...ROUND.relatedRoutes],
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
});

const compactSourceAnchor = (anchor) => {
  if (!anchor) return null;
  const matchBuffer = Buffer.from(anchor.match, 'utf8');
  return {
    file: anchor.file,
    line: anchor.line,
    column: anchor.column,
    sourceLine: anchor.sourceLine,
    matchBytes: matchBuffer.length,
    matchSha256: sha256(matchBuffer),
    matchPreview: anchor.match.length > 180
      ? `${anchor.match.slice(0, 177)}...`
      : anchor.match,
  };
};
const evidencedSourceAnchors = Object.fromEntries(
  Object.entries(sourceAnchors).map(([id, anchor]) => [
    id,
    compactSourceAnchor(anchor),
  ]),
);

const float32PiBuffer = new ArrayBuffer(4);
const float32PiView = new DataView(float32PiBuffer);
float32PiView.setFloat32(0, Math.PI, true);
const expectedFloat32Pi = float32PiView.getFloat32(0, true);
const expectedFloat32PiBits = float32PiView.getUint32(0, true);
assertEqual(
  'rotation.pi.expectedFloat32Bits',
  hex(expectedFloat32PiBits),
  '0x40490fdb',
);
assertEqual(
  'rotation.pi.expectedFloat32LittleEndianHex',
  Buffer.from(float32PiBuffer).toString('hex'),
  'db0f4940',
);
const maximumExpectedQuarterAngleSkewRadians =
  255 * Math.abs(expectedFloat32Pi - Math.PI) * 0.5;
check(
  'rotation.fixture.expectedPiSkewNonZero',
  maximumExpectedQuarterAngleSkewRadians > 0
    && maximumExpectedQuarterAngleSkewRadians < 2e-5,
  String(maximumExpectedQuarterAngleSkewRadians),
);

const binaryStructureEvidence = {
  clientPe: {
    format: 'PE32',
    machine: 'i386',
    machineValue: hex(clientPe.machine),
    imageBase: hex(clientPe.imageBase),
    sectionCount: clientPe.sectionCount,
    sections: clientPe.sections.map((section) => ({ ...section })),
  },
  codeRegions: CODE_REGIONS,
  rawAnchors,
  callAnchors,
  stringAnchors,
  piBss: {
    virtualAddress: hex(piVirtualAddress),
    fileOffset: piFileOffset,
    fileBacked: false,
    expectedFloat32Bits: hex(expectedFloat32PiBits),
    expectedFloat32LittleEndianHex: 'db0f4940',
    expectedFloat32Value: expectedFloat32Pi,
    javascriptMathPi: Math.PI,
    maximumExpectedQuarterAngleSkewRadians: round(
      maximumExpectedQuarterAngleSkewRadians,
      12,
    ),
    runtimeValueObserved: false,
    residual:
      'The BSS address is referenced by FUN_00582ed0 but no file-backed bytes or live client initialization were observed in this static pass.',
  },
};

const grsEvidence = {
  packages: Object.fromEntries(
    Object.entries(grsPackages).map(([key, entry]) => [
      key,
      {
        bytes: entry.bytes,
        sha256: entry.sha256,
        entryCount: entry.entryCount,
        rootHash: entry.rootHash,
        magic: entry.magic,
        version: entry.version,
        dataLength: entry.dataLength,
      },
    ]),
  ),
  etc: {
    mainSceneNifNames,
    auxiliaryVNifNames: auxiliaryNifEntries,
    rawEntryNames,
    raw120Absent: true,
    z222NifPresent: true,
  },
};

const environmentArchiveEvidence = {
  status: archive.status,
  summary: archive.summary,
};

const residualCrossCheck = {
  w019Ledger: w019TrackedLedger,
  w019R06OwnerBoundary: W019_R06_OWNER_BOUNDARY,
  serverOnlyShadow,
  w011WorldQa: {
    summary: {
      sceneEnvironmentChecked: w011WorldQa.summary.sceneEnvironmentChecked,
      sceneFloatingCandidates: w011WorldQa.summary.sceneFloatingCandidates,
      scenePenetrationCandidates: w011WorldQa.summary.scenePenetrationCandidates,
      npcOver10: w011WorldQa.summary.npcOver10,
      patrolOver10: w011WorldQa.summary.patrolOver10,
    },
    findings:
      'Stored W011 headline totals match the current static source zone-by-zone recomputation in this run.',
  },
};

const r04Records = {
  tables: {
    trees: {
      tableName: treesTable.tableName,
      rowCount: treesTable.rowCount,
      minId: treesTable.minId,
      maxId: treesTable.maxId,
      contiguous: treesTable.contiguous,
    },
    specials: {
      tableName: specialsTable.tableName,
      rowCount: specialsTable.rowCount,
      minId: specialsTable.minId,
      maxId: specialsTable.maxId,
      contiguous: specialsTable.contiguous,
    },
  },
  counts: {
    environmentOutOfBounds: environmentOutOfBounds.length,
    scatterOutOfBounds: scatterOutOfBounds.length,
    vegetationUnresolved: vegetationUnresolved.length,
    scatterUnresolved: scatterUnresolved.length,
  },
  environmentOutOfBounds,
  scatterOutOfBounds,
  vegetationUnresolved,
  scatterUnresolved,
};

function aggregateNestedCounts(entries, selector) {
  const totals = {};
  for (const entry of entries) {
    for (const [key, value] of Object.entries(selector(entry))) {
      totals[key] = (totals[key] ?? 0) + value;
    }
  }
  return normalizedCountMap(totals);
}

const environmentFloatingClassTotals = aggregateNestedCounts(
  Object.values(environmentGroundingByZone),
  (entry) => entry.byAssetClass.floating,
);
const environmentPenetrationClassTotals = aggregateNestedCounts(
  Object.values(environmentGroundingByZone),
  (entry) => entry.byAssetClass.terrainPenetration,
);
const environmentBoundsOverlapClassTotals = aggregateNestedCounts(
  Object.values(environmentGroundingByZone),
  (entry) => entry.boundsOverlapByPair,
);
assertJsonEqual(
  'r18.env.floatingClassTotals',
  environmentFloatingClassTotals,
  normalizedCountMap({
    building: 18,
    'environment-group': 18,
    'scatter-object': 20,
    'scatter-special': 22,
    tree: 2,
  }),
);
assertJsonEqual(
  'r18.env.penetrationClassTotals',
  environmentPenetrationClassTotals,
  normalizedCountMap({
    bridge: 52,
    building: 528,
    'environment-group': 251,
    'scatter-object': 186,
    'scatter-special': 73,
    tree: 2896,
  }),
);
assertJsonEqual(
  'r18.env.boundsOverlapClassTotals',
  environmentBoundsOverlapClassTotals,
  normalizedCountMap({
    'building|building': 330,
    'bridge|bridge': 3,
    'bridge|building': 9,
    'bridge|environment-group': 7,
    'building|environment-group': 24,
    'environment-group|environment-group': 236,
  }),
);
assertEqual(
  'r18.env.floatingClassTotalSum',
  Object.values(environmentFloatingClassTotals)
    .reduce((sum, value) => sum + value, 0),
  environmentGroundingTotals.floating,
);
assertEqual(
  'r18.env.penetrationClassTotalSum',
  Object.values(environmentPenetrationClassTotals)
    .reduce((sum, value) => sum + value, 0),
  environmentGroundingTotals.penetration,
);
assertEqual(
  'r18.env.boundsOverlapClassTotalSum',
  Object.values(environmentBoundsOverlapClassTotals)
    .reduce((sum, value) => sum + value, 0),
  environmentGroundingTotals.boundsOverlap,
);

const waterAuditForDocument = Object.fromEntries(
  ['120', '220', '320', '520'].map((zoneId) => {
    const entry = waterAuditByZone[zoneId];
    return [
      zoneId,
      {
        ...entry,
        directWaterNodes: entry.directWaterNodes.map((node) => {
          const { shapes: ignoredShapes, ...nodeWithoutPerShapeRows } = node;
          return {
            ...nodeWithoutPerShapeRows,
            perShapeRowsStoredInVerifierAssertionsOnly: true,
          };
        }),
      },
    ];
  }),
);

const sceneTransformContractDocument = {
  schema: 'gayax.e131.scene-transform-contract.v1',
  ...SHARED_DOCUMENT_METADATA,
  title:
    'E131 W019-R03/R05/R16 scene composition, instance transform, grounding, and interior wiring contract',
  residualIds: ['W019-R03', 'W019-R05', 'W019-R16'],
  scope: {
    r03: 'Zone 499 authority composition plus 410 coordinate merge contract',
    r05: 'TOB building/group transform semantics and Web environment matrix parity fixtures',
    r16: 'Interior main-scene wiring, alias boundary, transform overflow, raw/aux coverage, and root-direct water deletion semantics',
  },
  readonlyBoundary: READONLY_BOUNDARY,
  evidenceGrades: {
    r03: 'A: canonical member list and archive counts; B: intended merged coordinate placement',
    r05: 'A: frozen PE code/raw/call table; B: matrix semantics and fixtures; C: runtime BSS value and rendered pixels',
    r16: 'A: GRS/indoor/model/archive facts; B: presentation-fit transform interpretation; C: live scene/water rendering',
  },
  binaryContract: {
    transformFunction: {
      symbol: 'FUN_00582ed0',
      codeRegion: CODE_REGIONS.find((entry) => entry.name === 'tobTransform'),
      rawAnchors: {
        testFlags: rawAnchors['rotation.testFlags'],
        angleHighBitBranch: rawAnchors['rotation.angleHighBitBranch'],
        zeroFlagsCall: rawAnchors['rotation.zeroFlagsCall'],
      },
      callAnchors: Object.fromEntries(
        ['rotation.zeroFlagsIdentity', 'rotation.clientYAxis', 'rotation.clientXAxis', 'rotation.yaw', 'rotation.compose']
          .map((key) => [key, callAnchors[key]]),
      ),
      zeroFlags: {
        path: 'FUN_005baf50(yaw, 0, 0, 1.0)',
        meaning: 'axis-angle identity under the supplied yaw',
      },
      nonZeroFlags: {
        lowByte: 'flags & 0x000000ff',
        angle: '((byte)flags) * PI_F32 * 0.5',
        highBit: '(flags & 0x8000) != 0',
        highBitClearAxis: 'client-X via FUN_005bae90',
        highBitSetAxis: 'client-Y via FUN_005baed0',
        yawCall: 'FUN_005baf10(yaw)',
        composition: 'FUN_005bb1f0 composes the client-axis rotation with yaw into a 9-element rotation matrix',
        otherLowBits:
          'Bits outside the low byte and bit 15 are not given independent rotation semantics by the observed branch; Web preserves the full 16-bit value in placement metadata.',
      },
      piBss: binaryStructureEvidence.piBss,
    },
    waterDeletion: {
      symbol: 'FUN_0057a0e0',
      codeRegion: CODE_REGIONS.find((entry) => entry.name === 'waterDirectChildWindow'),
      rawAnchors: {
        directChildStrcmp: rawAnchors['water.directChildStrcmp'],
        nameLiteral: rawAnchors['water.nameLiteral'],
      },
      semantics:
        'Iterates only the root node direct children and removes direct child nodes whose name begins with the five-byte literal "water"; it does not recurse into arbitrary nested descendants.',
    },
  },
  webImplementation: {
    sourceAnchors: {
      defaultScale: evidencedSourceAnchors['runtime.defaultScale'],
      quarterTurnModulo: evidencedSourceAnchors['runtime.quarterTurnModulo'],
      environmentMeshPivot: evidencedSourceAnchors['runtime.meshPreserveOrigin'],
      environmentTerrainAnchor: evidencedSourceAnchors['runtime.meshTerrainAnchor'],
      importerNoBase: evidencedSourceAnchors['runtime.importerNoBaseTextureSkip'],
    },
    environmentTransform: {
      formula: {
        flags:
          'flags = record.flags if integer and >= 0, masked to uint16, otherwise synthesized from flagsLowByte/flagsHighBitSet',
        quarterTurns: '(flags & 0xff) % 4',
        axis: 'bit 15 set -> client-Y; otherwise client-X when flags != 0; flags == 0 -> yaw only',
        scale:
          'recommendedScale * abs(derivedTransform.scale ?? record.scale ?? raw.transformB ?? 1)',
        translation:
          'x=record.x; y=elevation + groundOffset*scale when anchorToTerrain; z=record.y',
      },
      equivalenceAssessment: {
        exactOnlyUnderAssumptions: true,
        assumptions: [
          'The runtime-initialized BSS PI value equals the expected float32 encoding 0x40490fdb closely enough for the required angle tolerance.',
          'The original client consumes the low byte as contiguous quarter-turns; reducing by modulo 4 is equivalent only after reducing k*PI/2 modulo 2*PI.',
        ],
        expectedPiDifferenceRadians: round(
          Math.abs(expectedFloat32Pi - Math.PI),
          12,
        ),
        maximumExpectedAngleDifferenceAtLowByte255Radians: round(
          maximumExpectedQuarterAngleSkewRadians,
          12,
        ),
        runtimeEqualityProven: false,
        residualIds: ['E131-R05-01', 'E131-R05-02'],
      },
      groundOffset:
        'anchorToTerrain computes the rotated minimum Y of mesh bounds and translates it to the sampled terrain height; scatter/vegetation use this path while buildings/groups use source elevation.',
    },
    interiorMatrix: {
      sourceAnchors: {
        presentation: evidencedSourceAnchors['runtime.interiorPresentationSource'],
        drawMatrix: evidencedSourceAnchors['runtime.interiorDrawMatrix'],
      },
      constants: {
        clientUnitsPerWorldUnit: INTERIOR_SCENE_CLIENT_UNITS_PER_WORLD_UNIT,
        worldScale: INTERIOR_SCENE_WORLD_SCALE,
        axisSigns: [1, 1, -1],
        reflectionAxis: 'z',
        determinantSign: -1,
        placementSource: INTERIOR_SCENE_PRESENTATION_SOURCE,
        precision: INTERIOR_SCENE_PRECISION,
      },
      placementFormula:
        'x=(sourceX-minX)*0.05; y=sourceY*0.05-origin.z; z=-sourceZ*0.05-minY; translation={x:-serverBounds.minX,y:-serverOrigin.z,z:-serverBounds.minY}',
      presentationCaveat:
        'The Web transform is an inferred presentation fit, not a recovered original client interior transform or authoritative collision transform.',
    },
  },
  r03CompositionContract: {
    originalAndAuthorityObservation: {
      canonicalMembers: canonical499Members,
      runtimeComposition: runtime499Composition,
      canonicalCounts: {
        environment: canonical499.canonical.environmentBuildingRecords,
        vegetation: canonical499.canonical.vegetationRecords,
        scatter: canonical499.canonical.scatterRecords,
      },
      runtimeCounts: {
        environment: runtime499World.environmentScene.records.length,
        vegetation: runtime499World.vegetationScene.records.length,
        scatter: runtime499World.scatterScene.records.length,
      },
      delta: {
        environment: merged410.environment.count,
        vegetation: merged410.vegetation.count,
        scatter: merged410.scatter.count,
      },
    },
    implementationRequirements: [
      'Read the canonical 499 membership (400 through 410) from the authority path rather than a second local list.',
      'Convert every 410 local coordinate into the 499 frame by adding the bounds-origin delta (10000, 12000); equivalently recompute serverWorld minus 499 bounds.',
      'Preserve instanceId, sourceZoneId, layer, kind, and asset identity when merging so provenance and diagnostics stay traceable.',
      'Keep the current runtime state explicit until code is changed and live-validated; this read-only verifier must not mutate renderer inputs.',
    ],
    acceptanceAssertions: [
      'canonical counts are 171 environment / 1821 vegetation / 512 scatter',
      'merged 410 contributes 8 / 9 / 13 records and combined totals are 171 / 1821 / 512',
      'merged X/Y ranges equal 11735.8..12759.8 / 13735..14761.4, 11812.6..12676.6 / 13810.4..14701.05, and 11689.95..12753.4 / 13747.1..15401.8',
      'all 30 merged records are inside 499 bounds and all 30 satisfy serverWorld minus 499 bounds',
      'first environment/vegetation/scatter representatives map to (11738.75,13736.7), (12454,13905.9), and (11750.2,13750.1)',
    ],
    runtimeResidual: {
      id: 'E131-R03-01',
      state: 'open',
      statement: 'Current WORLDS.get("499") still contains only 163/1812/499 records and no sourceZoneId 410.',
    },
  },
  r05TransformContract: {
    implementationRequirements: [
      'Treat flags==0 as the axis-angle identity path with yaw; for nonzero flags select client-X or client-Y from bit 15 and use the full low byte as contiguous quarter-turn input.',
      'Preserve all 16 flag bits as metadata even though only the low byte and bit 15 affect the observed rotation branch.',
      'Preserve both elevation-authoritative placement for buildings/groups and bottom-Y terrain anchoring for scatter/vegetation; do not silently relocate coordinates in diagnostics.',
      'Do not claim runtime PI, GPU matrix, or rendered pixel equivalence until the BSS initialization and a live renderer observation are captured.',
    ],
    acceptanceAssertions: [
      'flags 0, yaw 90, flags 1, 0x8001, 0x8003, 0x4001, and combined yaw+axis matrices match the live Web builder fixtures',
      'flags 0x4001 retains raw flags 16385 while rotating identically to flags 1',
      'anchorToTerrain with mesh bounds minY=-2, elevation 50, and scale 0.05 produces groundOffset 2 and matrix Y 50.099998',
      'PI_F32 is mapped to BSS 0x008c0d24 with no file backing; expected float32 bits are 0x40490fdb',
      'quarter-turn modulo equivalence is explicitly conditional on expected PI and runtime observation remains open',
    ],
    fixtures: {
      bounds: transformFixtureBounds,
      defaultRecommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
      outputs: environmentTransformFixtures,
    },
    runtimeResiduals: [
      {
        id: 'E131-R05-01',
        state: 'open',
        statement: 'The runtime value of PI_F32 at BSS 0x008c0d24 is not observed from the static binary or a live client.',
      },
      {
        id: 'E131-R05-02',
        state: 'open',
        statement: 'Visible renderer/GPU transforms, pivot-to-ground behavior, and interpenetration have not been observed live.',
      },
    ],
  },
  r16InteriorWiringContract: {
    originalAndCurrentObservation: {
      mainScenes: mainSceneRows.map((row) => ({
        zoneId: row.zoneId,
        sourceEntryName: row.sourceEntryName,
        runtimeWired: row.webRuntimeWired,
        indoorTablePresent: row.indoorTablePresent,
        status: row.status,
      })),
      activeInteriorIds: ACTIVE_INTERIOR_IDS,
      ...R16_SCENE_WIRING_LAYERS,
      unwiredDirectMainSceneIds: [
        ...R16_SCENE_WIRING_LAYERS.directMainSceneUnwiredIds,
      ],
      serverOnlyShadow,
      aliases: aliasRows.map((row) => ({
        zoneId: row.zoneId,
        targetZoneId: row.targetZoneId,
        effectiveSceneEntry: row.effectiveSceneEntry,
      })),
    },
    implementationRequirements: [
      'Wire the five active pending main scenes (121/131/221/321 plus 222 alias target) and the 122/322 alias consumers through an explicit owned matrix; 122/322→222 static alias identity is closed by E132, while loader/cache runtime remains open.',
      'Keep Zone 420 as an E132/W019-R15 server-only shadow with no active interior wiring or R16 count.',
      'Resolve the Zone 120 presentation overflow as an explicit presentation-fit policy or refit; do not attribute it to axis signs or float rounding.',
      'Do not fabricate /z122.NIF, /z322.NIF, or /v120.raw; preserve source-entry-missing and unverified raw coordinate-space status.',
      'Implement the original root-direct-child "water" deletion rule explicitly instead of relying on the no-base-texture skip heuristic.',
      'Retain nested water-like shapes (z120 blocks 397/664, z220 blocks 7856/7869/7877/7885/7893, z320 blocks 4378/4483); a recursive water-name removal would be wrong.',
    ],
    acceptanceAssertions: [
      'etc.grs exposes exactly 10 main-scene NIFs and 13 v*.raw entries; /v120.raw and /z122.NIF and /z322.NIF are absent while /z222.NIF exists',
      'indoor.txt has exactly 10 rows; 122/322 share the 222 alias and 120/520 have no indoor row',
      'only 120/220/320/520 have current static source WORLDS interiorScene values; active pending main scenes are 121/131/221/222/321 (direct 121/131/221/321 plus 222 alias target), while 122/322 are alias consumers and 7 active interiors remain unwired',
      'Zone 420 has /z420.NIF and an indoor row but no current runtime world; it is an E132/W019-R15 server-only shadow excluded from R16 active counts',
      'Zone 120 mapped bounds overflow playable bounds by minX 33.1875, maxX 13.940039, minZ 723.6395, maxZ 0; the other three wired scenes have zero overflow',
      'root-direct water subtrees contain 14 nodes / 61 shapes / 0 imported shapes, while 9 nested water-like shapes are imported',
      'the importer contains no water-name deletion rule and its visibility coincidence comes solely from no-base-texture filtering',
    ],
    waterCorrection: {
      rootDirectWaterNodeCount: 14,
      rootDirectWaterShapeCount: 61,
      rootDirectImportedShapeCount: 0,
      nestedWaterLikeShapeCount: 9,
      nestedWaterLikeImportedShapeCount: 9,
      originalRule: 'root direct children only, name prefix "water"',
      webRuleImplemented: false,
      correctImplementation:
        'Delete matching root direct children only; retain all nested water-like geometry regardless of its name/material because the original function does not recurse.',
    },
    runtimeResiduals: [
      {
        id: 'E131-R16-01',
        state: 'open',
        statement:
          'Only 120/220/320/520 are wired; active direct-scene gaps are 121/131/221/321, 222 is the shared /z222.NIF alias target unwired, and 122/322→222 static alias identity is closed by E132 while loader/cache runtime remains open. Zone 420 is a server-only shadow excluded from R16 active counts.',
      },
      {
        id: 'E131-R16-02',
        state: 'open',
        statement: 'Zone 120 presentation fit overflows all three playable horizontal edges except maxZ.',
      },
      {
        id: 'E131-R16-03',
        state: 'open',
        statement: 'No /v120.raw exists; the three archived raw grids are unverified for alignment and not authoritative collision.',
      },
      {
        id: 'E131-R16-04',
        state: 'open',
        statement:
          'E131 closes only the static water deletion semantics and importer evidence; the open W019-R06 water-runtime residual has no assigned owner and requires an independent forward-water lane.',
      },
    ],
  },
  mutationPolicy: {
    runtimeSourceModified: false,
    clientBinaryOrResourcesModified: false,
    runtimeRelocationApplied: false,
    e132OwnedArtifactsModified: false,
    w019R06WaterRuntimeModified: false,
    w019R08PortalOrCreateLocationModified: false,
  },
};

const groundingRootCauseDocument = {
  schema: 'gayax.e131.grounding-root-cause.v1',
  ...SHARED_DOCUMENT_METADATA,
  title:
    'E131 W019-R04/R05/R18 environment, NPC, and patrol grounding candidates and root-cause layers',
  residualIds: ['W019-R04', 'W019-R05', 'W019-R18'],
  readonlyBoundary: READONLY_BOUNDARY,
  evidenceGrades: {
    terrainSampler: SCENE_GROUNDING_EVIDENCE.terrain,
    sceneLayout: SCENE_GROUNDING_EVIDENCE.sceneLayout,
    environmentSupportRule: SCENE_GROUNDING_EVIDENCE.supportRule,
    boundsOverlapRule: SCENE_GROUNDING_EVIDENCE.boundsOverlapRule,
    runtime: SCENE_GROUNDING_EVIDENCE.runtime,
    interpretation:
      'Environment mesh-support and AABB-overlap results are C-level screening candidates. NPC terrain evidence is A-level, patrol overall evidence is B-level with A-level terrain, but none is a live runtime replacement for renderer/collision observation.',
  },
  rules: {
    support: SCENE_GROUNDING_RULE,
    boundsOverlap: SCENE_GROUNDING_BOUNDS_OVERLAP_RULE,
    thresholds: {
      gapThreshold: SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
      supportBandFraction: SCENE_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
      boundsOverlapTolerance:
        SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
      npcOutlierThreshold: 10,
      patrolOutlierThreshold: 10,
      environmentAuditLimit: 20_000,
      npcCandidateLimit: 2,
      patrolCandidateLimit: 20,
    },
  },
  inputScope: {
    rawEnvironmentArchive: {
      sourceTobFiles: archiveSummary.sourceTobFiles,
      sourceTobRecords: archiveSummary.sourceTobRecords,
      gobFiles: archiveSummary.gobFiles,
      modernBuildingRecordsAll: archiveSummary.modernBuildingRecordsAll,
      modernBuildingRecordsInBounds: archiveSummary.modernBuildingRecordsInBounds,
      modernBuildingRecordsOutOfBounds: archiveSummary.modernBuildingRecordsOutOfBounds,
      scatterMappedRecords: archiveSummary.scatterMappedRecords,
      scatterOutOfBoundsRecords: archiveSummary.scatterOutOfBoundsRecords,
      scatterUnresolvedReferences: archiveSummary.scatterUnresolvedReferences,
      vegetationUnresolvedReferences:
        archive.vegetation.unresolvedReferences.length,
    },
    mappedSceneLayoutsSeenByGroundingAuditor: {
      environment: mappedLayerTotals.environment,
      vegetation: mappedLayerTotals.vegetation,
      scatter: mappedLayerTotals.scatter,
      total: 12_873,
      rawTobRecordDelta: archiveSummary.sourceTobRecords - 12_873,
      interpretation:
        'The auditor iterates only mapped modern-zone scene layouts. unresolvedCount=0 means all 12873 mapped records resolved to meshes; it does not mean the raw 39-file TOB corpus had zero unresolved references.',
    },
    perZoneLayoutCounts: layoutCounts,
  },
  r04: {
    ...r04Records,
    rootCause:
      'Four vegetation and eight scatter references point outside their legacy lookup tables (trees.txt 0..40, specials.txt 0..99). Nine environment and two scatter records resolve to models/coordinates but fall outside modern bounds and remain archived without relocation.',
    grading: {
      archiveAndLookupFacts: 'A',
      runtimePlacementIntent: 'B/C',
    },
  },
  r05: {
    summary:
      'Static binary semantics and deterministic Web fixtures are in scene-transform-contract.json; the live client PI value and rendered transform remain open.',
    transformFixtureIds: environmentTransformFixtures.map((fixture) => fixture.id),
    piBss: binaryStructureEvidence.piBss,
    runtimeObserved: false,
  },
  r18: {
    environment: {
      totals: environmentGroundingTotals,
      byZone: environmentGroundingByZone,
      boundsOverlapClassTotals: environmentBoundsOverlapClassTotals,
      floatingClassTotals: environmentFloatingClassTotals,
      penetrationClassTotals: environmentPenetrationClassTotals,
    },
    npc: {
      totals: npcGroundingTotals,
      byZone: npcGroundingByZone,
      evidenceGradeBoundary:
        'Each zone reports terrain evidence A, but this is a diagnostic comparison of imported spawn-table Z against terrain; it is not live spawn execution.',
    },
    patrol: {
      totals: patrolGroundingTotals,
      byZone: patrolGroundingByZone,
      evidenceGradeBoundary:
        'Patrol summaries label overall evidence B and terrain evidence A; Zone 599 has four >10-unit terrain deltas on path 5990310, while live patrol movement is unobserved.',
    },
    rootCauseLayers: [
      {
        id: 'E131-R18-L1-domain-scope',
        statement:
          'Raw TOB ingestion, modern-bounds filtering, model lookup, and the 12873 mapped records audited by scene-grounding-qa are different populations; raw unresolved/OOB records are preserved in R04 and never silently treated as grounding failures or successes.',
      },
      {
        id: 'E131-R18-L2-elevation-strategy',
        statement:
          'Buildings/groups use source elevationWorld authoritatively, while vegetation/scatter anchor their origin to the bilinear terrain sample. This policy split can place mesh extents above or below terrain on slopes even when the instance origin is correct.',
      },
      {
        id: 'E131-R18-L3-mesh-support-heuristic',
        statement:
          'The support rule samples the lowest 5% of mesh world height and compares every sampled vertex to bilinear terrain. Pivot, fitted scale, rotation, wide footprints, and composite meshes produce gap candidates that require per-model/source-collision comparison.',
      },
      {
        id: 'E131-R18-L4-aabb-overlap',
        statement:
          'Bounds-overlap pairs compare independent world AABBs. Rotated or composite buildings/groups can legitimately share an AABB volume without visible mesh interpenetration; 609 pairs remain screening candidates only.',
      },
      {
        id: 'E131-R18-L5-table-terrain-delta',
        statement:
          'NPC and patrol diagnostics compare source table Z with terrain Z after coordinate mapping. The audit code records that default spawn resolution uses group.z directly, so table deltas are not automatically corrected and can reflect stale/imported source Z rather than a live collision outcome.',
      },
      {
        id: 'E131-R18-L6-runtime-proof-boundary',
        statement:
          'No GPU render, collision query, visible-pair check, or entity relocation was executed. Candidate counts must remain C-level screening evidence and cannot be reported as confirmed visible interpenetration or live 1:1 fidelity.',
      },
    ],
  },
  claims: {
    visibleInterpenetrationProven: false,
    runtimeRelocationApplied: false,
    terrainCollisionApplied: false,
    npcOrPatrolZCorrected: false,
    waterRuntimeEvaluatedHere: false,
    liveRendererObserved: false,
    staticOnly: true,
  },
  residuals: [
    {
      id: 'E131-R04-01',
      state: 'open',
      statement:
        'Nine environment OOB, two scatter OOB, four vegetation unresolved, and eight scatter unresolved records remain explicitly preserved.',
    },
    {
      id: 'E131-R18-01',
      state: 'diagnostic-open',
      statement:
        '80 environment floating, 3986 penetration, and 609 AABB-overlap candidates remain C-level screening findings until source collision and rendered-pixel validation.',
    },
    {
      id: 'E131-R18-02',
      state: 'diagnostic-open',
      statement:
        'NPC over10 buckets total 1056 of 15075, and patrol over10 totals 4 of 1310; runtime Z resolution remains unchanged.',
    },
  ],
};

const interiorWiringMatrixDocument = {
  schema: 'gayax.e131.interior-wiring-matrix.v1',
  ...SHARED_DOCUMENT_METADATA,
  title:
    'E131 W019-R16 interior scene resource inventory, wiring matrix, alias boundary, transforms, raw/aux coverage, and water semantics',
  residualIds: ['W019-R16'],
  readonlyBoundary: READONLY_BOUNDARY,
  evidenceGrades: {
    resourceAndArchiveFacts: 'A',
    wiringAndTransformObservation: 'A',
    presentationFitInterpretation: 'B',
    liveInteriorRendering: 'C',
  },
  grsEvidence,
  summary: {
    mainSceneNifCount: mainSceneRows.length,
    activeInteriorCount: ACTIVE_INTERIOR_IDS.length,
    ...R16_SCENE_WIRING_LAYERS,
    unwiredDirectMainSceneIds: [
      ...R16_SCENE_WIRING_LAYERS.directMainSceneUnwiredIds,
    ],
    aliasRows: aliasRows.length,
    indoorTableRows: indoorRows.length,
    mainSceneNifsWithoutIndoorRow: ['120', '520'],
    indoorRowsWithoutDirectMainScene: ['122', '322'],
    rawEntriesInGrs: rawEntryNames.length,
    archivedRawCount: archivedRawRows.length,
    auxiliaryNifsInGrs: auxiliaryNifEntries.length,
    archivedAuxiliaryNifCount: archivedAuxiliaryNifRows.length,
    water: {
      rootDirectWaterNodeCount: 14,
      rootDirectWaterShapeCount: 61,
      rootDirectImportedShapeCount: 0,
      nestedWaterLikeShapeCount: 9,
      nestedWaterLikeImportedShapeCount: 9,
    },
    models: {
      primitiveCount: Object.values(modelSummaries)
        .reduce((sum, entry) => sum + entry.primitiveCount, 0),
      vertexCount: Object.values(modelSummaries)
        .reduce((sum, entry) => sum + entry.vertexCount, 0),
      triangleCount: Object.values(modelSummaries)
        .reduce((sum, entry) => sum + entry.triangleCount, 0),
      sourceShapeCount: Object.values(modelSummaries)
        .reduce((sum, entry) => sum + entry.sourceShapeCount, 0),
      skippedShapeCount: Object.values(modelSummaries)
        .reduce((sum, entry) => sum + entry.skippedShapeCount, 0),
    },
  },
  mainScenes: mainSceneRows,
  serverOnlyShadow,
  activeInteriors: activeInteriorRows,
  aliases: aliasRows,
  indoorTable: {
    logicalPath: FROZEN_INPUT_SPECS.indoorText.logicalPath,
    rowCount: indoorRows.length,
    rows: indoorRows,
  },
  wiredRuntimeTransforms: wiredRuntimeRows,
  archivedRawFiles: archivedRawRows,
  archivedAuxiliaryNifs: archivedAuxiliaryNifRows,
  modelSummaries,
  waterAudit: waterAuditForDocument,
  corrections: [
    {
      id: 'correction.interiorWaterRootOnly',
      statement:
        'The original FUN_0057a0e0 removal loop applies only to direct children of the root node; nested water-like geometry must remain.',
      observed:
        '14 root-direct water nodes cover 61 shapes and 0 imported shapes; 9 nested water-like shapes are all imported.',
    },
    {
      id: 'correction.interiorWaterNoBaseCoincidence',
      statement:
        'Current Web importer has no water-name deletion rule. Its direct-water visibility match is an accidental consequence of no-base-texture filtering.',
      observed:
        'All 61 root-direct water shapes lack a base texture; nested water-like shapes carry real base textures and remain imported.',
    },
  ],
  residuals: [
    {
      id: 'E131-R16-01',
      state: 'open',
      statement:
        'Only 120/220/320/520 are wired; active direct-scene gaps are 121/131/221/321, 222 is the shared /z222.NIF alias target, and 122/322→222 static alias identity is closed by E132 while loader/cache runtime remains open; Zone 420 is a server-only shadow excluded from R16 active counts.',
    },
    {
      id: 'E131-R16-02',
      state: 'open',
      statement:
        'Zone 120 presentation-fit bounds overflow playable bounds on minX, maxX, and minZ; the other three wired scenes do not overflow.',
    },
    {
      id: 'E131-R16-03',
      state: 'open',
      statement:
        'No /v120.raw exists; restored v220/v320/v520 raw files are archived but their coordinate alignment and runtime authority remain unverified.',
    },
    {
      id: 'E131-R16-04',
      state: 'open',
      statement:
        'E131 closes the static root-direct water deletion semantics and importer evidence only; the open W019-R06 water-runtime residual has no assigned owner and requires an independent forward-water lane.',
    },
  ],
  claims: {
    runtimeSourceModified: false,
    sceneWiringModified: false,
    waterRuntimeChanged: false,
    liveRendererObserved: false,
    staticOnly: true,
  },
};

const fixturesDocument = {
  schema: 'gayax.e131.fixtures.v1',
  ...SHARED_DOCUMENT_METADATA,
  title:
    'E131 deterministic fixtures for 499/410 merge, R04 archive exceptions, transform semantics, interior wiring, and water deletion',
  readonlyBoundary: READONLY_BOUNDARY,
  purpose:
    'Each fixture is computed from frozen inputs or deterministic pure functions against the current static source in this verifier; none applies a runtime relocation, renderer mutation, or collision correction.',
  r03: {
    bounds410,
    bounds499,
    mergeOffset,
    expectedMergedRanges,
    combinedRuntimeTarget: {
      canonicalCounts: {
        environment: canonical499.canonical.environmentBuildingRecords,
        vegetation: canonical499.canonical.vegetationRecords,
        scatter: canonical499.canonical.scatterRecords,
      },
      currentRuntimeCounts: {
        environment: runtime499World.environmentScene.records.length,
        vegetation: runtime499World.vegetationScene.records.length,
        scatter: runtime499World.scatterScene.records.length,
      },
      currentRuntimeSourceZoneIds: {
        environment: runtime499World.environmentScene.sourceZoneIds,
        vegetation: runtime499World.vegetationScene.sourceZoneIds,
        scatter: runtime499World.scatterScene.sourceZoneIds,
      },
    },
    first410OffsetChecks,
    mergedLayers: merged410,
  },
  r04: r04Records,
  r05: {
    bounds: transformFixtureBounds,
    recommendedScale: ENVIRONMENT_DEFAULT_RECOMMENDED_SCALE,
    expectedMatrices: expectedTransformMatrices,
    fixtures: environmentTransformFixtures,
    piBss: binaryStructureEvidence.piBss,
  },
  r16: {
    wiredRuntimeRows,
    activeInteriorRows,
    wiringLayers: R16_SCENE_WIRING_LAYERS,
    serverOnlyShadow,
    zone120Overflow: {
      zoneId: '120',
      playableHorizontalBounds:
        WORLDS.get('120').interiorScene.transform.playableHorizontalBounds,
      sourceBounds: WORLDS.get('120').interiorScene.sourceBounds,
      mappedBounds: WORLDS.get('120').interiorScene.mappedBounds,
      boundsOverflow: WORLDS.get('120').interiorScene.boundsOverflow,
      interpretation:
        'No axis-sign or float-rounding explanation: the explicit presentation-fit translation leaves all playable horizontal edges but maxZ outside bounds.',
    },
    waterDirectChildFixtures: waterAuditByZone,
  },
};

assertJsonEqual(
  'fixtures.r03.mergedCount',
  LAYER_NAMES.map((layer) => merged410[layer].records.length),
  [8, 9, 13],
);
assertEqual(
  'fixtures.r03.mergedTotal',
  LAYER_NAMES.reduce((sum, layer) => sum + merged410[layer].records.length, 0),
  30,
);
assertEqual(
  'fixtures.r04.totalRecords',
  Object.values(r04Records.counts).reduce((sum, value) => sum + value, 0),
  23,
);
assertEqual(
  'fixtures.r05.fixtureCount',
  environmentTransformFixtures.length,
  9,
);
assertEqual(
  'fixtures.r16.activeInteriorCount',
  activeInteriorRows.length,
  11,
);
assertEqual(
  'fixtures.r16.wiredTransformCount',
  Object.keys(wiredRuntimeRows).length,
  4,
);
assertEqual(
  'fixtures.r16.activeMainScenePendingCount',
  R16_SCENE_WIRING_LAYERS.activeMainScenePendingIds.length,
  5,
);
check(
  'fixtures.r16.serverOnlyShadowExcluded',
  serverOnlyShadow.excludedFromR16Counts === true
    && serverOnlyShadow.activeInterior === false
    && serverOnlyShadow.runtimeWorldPresent === false,
  JSON.stringify(serverOnlyShadow),
);

const findings = [
  {
    id: 'E131-F01',
    scope: 'W019-R03',
    statement:
      'Canonical 499 authority composes 400..410 and therefore counts 171/1821/512 records, while current static source WORLDS.get("499") still composes only 400..409 and contains 163/1812/499 with no Zone 410 source records.',
    evidence: [
      'r03.canonicalMembers',
      'r03.runtimeComposition',
      'r03.authority.canonicalCounts',
      'r03.runtimeWorld.envCount',
      'r03.runtimeWorld.vegCount',
      'r03.runtimeWorld.scatterCount',
    ],
  },
  {
    id: 'E131-F02',
    scope: 'W019-R03',
    statement:
      'All 30 Zone 410 records can be merged into the Zone 499 frame by shifting local coordinates by (10000,12000); the resulting records are in bounds and match the serverWorld-minus-499-bounds formula.',
    evidence: [
      'r03.mergeOffset',
      'r03.merge.environment.range',
      'r03.merge.environment.outOfBounds',
      'r03.merge.environment.formulaMismatches',
      'r03.sample.environment',
    ],
  },
  {
    id: 'E131-F03',
    scope: 'W019-R04',
    statement:
      'The environment archive explicitly preserves 9 environment OOB, 2 scatter OOB, 4 vegetation unresolved, and 8 scatter unresolved records instead of relocating or fabricating lookup entries.',
    evidence: [
      'r04.environmentOob.count',
      'r04.scatterOob.count',
      'r04.vegetationUnresolved.count',
      'r04.scatterUnresolved.count',
    ],
  },
  {
    id: 'E131-F04',
    scope: 'W019-R04/R18',
    statement:
      'The grounding auditor covers 12,873 mapped modern-zone scene layouts; its environment unresolvedCount=0 is scoped to that mapped population and does not contradict raw TOB archive unresolved records.',
    evidence: [
      'env.layouts.totalMapped',
      'r18.env.totals',
      'r18.env.199.unresolved',
      'r18.env.299.unresolved',
      'r18.env.399.unresolved',
      'r18.env.410.unresolved',
      'r18.env.499.unresolved',
      'r18.env.599.unresolved',
    ],
  },
  {
    id: 'E131-F05',
    scope: 'W019-R05',
    statement:
      'FUN_00582ed0 selects a yaw-only path for flags==0 and client-X/client-Y axis rotation from the low byte of flags for nonzero values; bit 15 is the axis selector and PI_F32 is read from fileless BSS 0x008c0d24.',
    evidence: [
      'rawAnchor.rotation.testFlags',
      'rawAnchor.rotation.angleHighBitBranch',
      'callAnchor.rotation.zeroFlagsIdentity',
      'callAnchor.rotation.clientXAxis',
      'callAnchor.rotation.clientYAxis',
      'callAnchor.rotation.yaw',
      'callAnchor.rotation.compose',
      'rotation.pi.bssNotFileBacked',
    ],
  },
  {
    id: 'E131-F06',
    scope: 'W019-R05/R18',
    statement:
      'Deterministic Web matrix fixtures reproduce observed flag/axis/yaw semantics and terrain anchoring, but runtime PI initialization, GPU output, and visible interpenetration remain unobserved.',
    evidence: [
      'r05.fixture.flags0.matrix',
      'r05.fixture.flags1.matrix',
      'r05.fixture.flags8001.placement',
      'r05.fixture.flags4001.otherBitsPreserved',
      'r05.fixture.anchorToTerrain.matrixY',
      'rotation.pi.expectedFloat32Bits',
    ],
  },
  {
    id: 'E131-F07',
    scope: 'W019-R16',
    statement:
      'etc.grs contains 10 main-scene NIFs and 13 raw entries, but only 120/220/320/520 are wired; /v120.raw, /z122.NIF, and /z322.NIF are absent while 122/322 map to the shared /z222.NIF alias, and Zone 420 is an E132/W019-R15 server-only shadow excluded from R16 active counts.',
    evidence: [
      'grs.etc.mainScenes.exact',
      'grs.etc.rawEntries.exact',
      'grs.etc.raw120Absent',
      'grs.etc.z222AliasPresent',
      'r16.activeInteriors.wiredIds',
      'r16.activeInteriors.unwiredIds',
      'r16.serverOnlyShadow',
    ],
  },
  {
    id: 'E131-F08',
    scope: 'W019-R16',
    statement:
      'Zone 120 presentation-fit bounds overflow playable bounds by minX 33.1875, maxX 13.940039, minZ 723.6395, and maxZ 0; 220/320/520 have zero overflow.',
    evidence: [
      'r16.wired.120.mappedBounds',
      'r16.wired.120.boundsOverflow',
      'r16.wired.120.overflowExactlyNonZero',
      'r16.wired.220.advanced',
      'r16.wired.320.advanced',
      'r16.wired.520.advanced',
    ],
  },
  {
    id: 'E131-F09',
    scope: 'W019-R16/R18',
    statement:
      'Original interior water deletion is root-direct-child only. All 14 matching subtrees contain 61 shapes and import zero shapes, while 9 nested water-like shapes are imported and must be retained.',
    evidence: [
      'rawAnchor.water.directChildStrcmp',
      'rawAnchor.water.nameLiteral',
      'r16.water.totals',
      'r16.water.120.nestedBlocks',
      'r16.water.220.nestedBlocks',
      'r16.water.320.nestedBlocks',
      'r16.water.webImporterHasNoWaterDeletionRule',
      'r16.water.webImporterOnlySkipsNoBase',
    ],
  },
  {
    id: 'E131-F10',
    scope: 'W019-R18',
    statement:
      'Across the six mapped zones, environment screening yields 80 floating, 3986 penetration, and 609 AABB-overlap candidates; NPC and patrol diagnostics cover 15075 groups and 1310 path nodes respectively.',
    evidence: [
      'r18.env.totals',
      'r18.env.floatingClassTotals',
      'r18.env.penetrationClassTotals',
      'r18.env.boundsOverlapClassTotals',
      'r18.npc.totals',
      'r18.patrol.totals',
    ],
  },
];

const corrections = [
  {
    id: 'correction.410RequiresCoordinateConversion',
    statement:
      'Merging Zone 410 into Zone 499 is not simple concatenation of local coordinates; each of the 30 records must add the bounds-origin delta (10000,12000).',
    verifiedBy: 'r03.mergeOffset and r03.merge.*.formulaMismatches=0',
  },
  {
    id: 'correction.environmentUnresolvedScope',
    statement:
      'environmentUnresolved=0 describes only the 12,873 mapped layouts consumed by scene-grounding-qa; raw TOB unresolved references remain explicit under R04.',
    verifiedBy: 'grounding-root-cause.json r04 plus inputScope.mappedSceneLayoutsSeenByGroundingAuditor',
  },
  {
    id: 'correction.npcExactBucketValues',
    statement:
      'Exact six-zone NPC bucket counts are Zone 299 exact=497/within1=3522/between=217 and Zone 399 exact=492/within1=2646/between=84; these replace stale rounded summaries.',
    verifiedBy: 'r18.npc.299.counts and r18.npc.399.counts',
  },
  {
    id: 'correction.patrolWithinOneTotal',
    statement:
      'Six-zone patrol within1 total is 1293, not 1310; 1310 is the total compared node count, of which 13 lie between 1 and 10 units and 4 exceed 10 units.',
    verifiedBy: 'r18.patrol.totals',
  },
  {
    id: 'correction.waterRootOnlyAndCoincidence',
    statement:
      'Original water deletion removes root direct children beginning with "water" and does not recurse. Web has no water-name rule; no-base-texture filtering only happens to remove all 61 root-direct shapes too.',
    verifiedBy: 'r16.water.totals, nested blocks 397/664, 7856/7869/7877/7885/7893, 4378/4483, and importer source check',
  },
  {
    id: 'correction.zone120OverflowOrigin',
    statement:
      'Zone 120 overflow is an explicit presentation-fit bounds failure, not an axis-sign mistake or floating-point tolerance issue.',
    verifiedBy: 'r16.wired.120.mapping constants and boundsOverflow fixtures',
  },
  {
    id: 'correction.piRuntimeUnobserved',
    statement:
      'PI_F32 is located at BSS 0x008c0d24 with no file backing; 0x40490fdb is only the math-PI float32 encoding used to quantify expected equivalence, not an observed runtime value.',
    verifiedBy: 'rotation.pi.bssNotFileBacked and rotation.pi.expectedFloat32Bits',
  },
];

const residualRisks = [
  {
    id: 'E131-R03-01',
    severity: 'B/C',
    state: 'open',
    question:
      'When will WORLDS.get("499") switch from legacy 400..409 composition to canonical 400..410 with the verified (10000,12000) coordinate conversion?',
    boundary:
      'No runtime source was modified; intended merged placement is a static Web contract until integrated and rendered.',
  },
  {
    id: 'E131-R04-01',
    severity: 'B/C',
    state: 'open',
    question:
      'What original-game behavior or content assets account for 9 environment OOB, 2 scatter OOB, 4 vegetation unresolved, and 8 scatter unresolved records?',
    boundary:
      'All 23 raw exceptions remain archived; no lookup rows, bounds, or relocation were fabricated.',
  },
  {
    id: 'E131-R05-01',
    severity: 'C',
    state: 'open',
    question: 'What exact value does the original client initialize at BSS PI_F32 0x008c0d24?',
    boundary:
      'Only expected float32 PI 0x40490fdb and maximum expected 255-quarter skew are computed.',
  },
  {
    id: 'E131-R05-02',
    severity: 'C',
    state: 'open',
    question:
      'Do live GPU matrices, pivot/ground anchoring, shadows, and rendered meshes match the deterministic Web fixtures?',
    boundary:
      'No client or browser renderer was launched; environment support/overlap results remain screening candidates.',
  },
  {
    id: 'E131-R16-01',
    severity: 'B/C',
    state: 'open',
    question:
      'When will the active direct-scene gaps 121/131/221/321 plus 222 alias target and 122/322 alias consumers be connected, given that 122/322→222 static alias identity is closed by E132 while loader/cache runtime remains open, and with Zone 420 excluded as a server-only shadow?',
    boundary:
      'E131 stops at explicit scene-wiring gaps, keeps Zone 420 outside R16 active counts, and does not edit E132 identity artifacts.',
  },
  {
    id: 'E131-R16-02',
    severity: 'B/C',
    state: 'open',
    question:
      'Should Zone 120 keep an explicit overflow policy, refit its translation/bounds, or rely on a later authoritative interior transform?',
    boundary:
      'Current mapping is labeled web-replica presentation fit and non-authoritative collision.',
  },
  {
    id: 'E131-R16-03',
    severity: 'B/C',
    state: 'open',
    question:
      'How do the restored v220/v320/v520 raw grids align to their NIF scenes, and why is /v120.raw absent?',
    boundary:
      'Raw coordinate alignment remains unverified and authoritativeCollision=false.',
  },
  {
    id: 'E131-R16-04',
    severity: 'B/C',
    state: 'open',
    question:
      'When an independent forward-water lane is assigned, how will it implement the original root-direct water rule explicitly instead of relying on base-texture loss?',
    boundary:
      'W019-R06 is an open water-runtime residual with no assigned owner; E131 provides static deletion semantics and importer evidence only, without claiming handoff, ownership, or live evaluation.',
  },
  {
    id: 'E131-R18-01',
    severity: 'C',
    state: 'diagnostic-open',
    question:
      'Which of the 80 floating, 3986 penetration, and 609 AABB-overlap candidates are visible defects, source-pivot effects, or legitimate rotated/composite overlaps?',
    boundary:
      'Requires per-model source collision and live rendered-pixel/collision validation.',
  },
  {
    id: 'E131-R18-02',
    severity: 'B/C',
    state: 'diagnostic-open',
    question:
      'Should NPC and patrol table Z deltas be corrected at runtime, and do the Zone 599 four patrol outliers manifest live?',
    boundary:
      'NPC terrain evidence is A-grade, patrol overall is B-grade; runtime Z resolution was not changed.',
  },
];

const implementationRequirements = [
  {
    id: 'E131-I01',
    requirement:
      'Use canonical Zone 499 membership 400..410 and merge every Zone 410 local coordinate via the bounds-origin delta (10000,12000), preserving provenance.',
  },
  {
    id: 'E131-I02',
    requirement:
      'Keep the 23 R04 archive exceptions explicit; never relocate out-of-bounds records or invent lookup rows to force unresolved records into tables.',
  },
  {
    id: 'E131-I03',
    requirement:
      'Preserve the observed flags-axis/yaw semantics and full 16-bit flag metadata, while treating PI runtime value and rendered equivalence as unproven.',
  },
  {
    id: 'E131-I04',
    requirement:
      'Wire missing interior scenes through an explicit owned matrix without fabricating /z122.NIF, /z322.NIF, or /v120.raw; 122/322→222 static alias identity is closed by E132 while loader/cache runtime remains open.',
  },
  {
    id: 'E131-I05',
    requirement:
      'Treat Zone 120 overflow as a presentation-fit policy/refit problem; do not paper over it as axis or float error.',
  },
  {
    id: 'E131-I06',
    requirement:
      'Preserve root-direct-child water deletion semantics and the nine retained nested water-like shapes as static guidance for the unassigned W019-R06 forward-water lane; E131 does not claim that implementation.',
  },
  {
    id: 'E131-I07',
    requirement:
      'Use grounding results as C-level screening diagnostics; do not auto-relocate environment, NPC, or patrol geometry without source-collision and live-renderer validation.',
  },
];

const declaredOutputNames = [...OUTPUT_NAMES].sort();
assertJsonEqual('output.names', OUTPUT_NAMES, declaredOutputNames);
assertEqual(
  'output.count',
  OUTPUT_NAMES.length,
  6,
);
assertJsonEqual(
  'output.contentNames',
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
  [
    'evidence.json',
    'fixtures.json',
    'grounding-root-cause.json',
    'interior-wiring-matrix.json',
    'scene-transform-contract.json',
  ],
);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  beforeEvidenceAssertions.failed !== 0
  || beforeEvidenceAssertions.total !== beforeEvidenceAssertions.uniqueIds
) {
  throw new Error(
    `assertions failed before evidence: ${stableJson(beforeEvidenceAssertions)}`,
  );
}

const counts = {
  frozenInputs: Object.keys(frozenArtifacts).length,
  workspaceInputs: Object.keys(observedWorkspaceInputs).length,
  sourceAnchors: Object.keys(evidencedSourceAnchors).length,
  clientCodeRegions: CODE_REGIONS.length,
  rawAnchors: Object.keys(rawAnchors).length,
  callAnchors: Object.keys(callAnchors).length,
  stringAnchors: Object.keys(stringAnchors).length,
  grsPackages: Object.keys(grsPackages).length,
  grsEtcEntries: grsPackages.etc.entryCount,
  grsPngEntries: grsPackages.png.entryCount,
  grsDdsEntries: grsPackages.dds.entryCount,
  mainSceneNifs: mainSceneRows.length,
  auxiliaryNifEntries: auxiliaryNifEntries.length,
  rawEntries: rawEntryNames.length,
  archivedRawFiles: archivedRawRows.length,
  archivedAuxiliaryNifs: archivedAuxiliaryNifRows.length,
  activeInteriors: activeInteriorRows.length,
  wiredInteriors: activeInteriorRows.filter((row) => row.webRuntimeWired).length,
  aliasInteriors: aliasRows.length,
  indoorRows: indoorRows.length,
  environmentMappedRecords: 12_873,
  r03CanonicalEnvironment: canonical499.canonical.environmentBuildingRecords,
  r03CanonicalVegetation: canonical499.canonical.vegetationRecords,
  r03CanonicalScatter: canonical499.canonical.scatterRecords,
  r03Merged410Records: LAYER_NAMES
    .reduce((sum, layer) => sum + merged410[layer].records.length, 0),
  r04ExceptionRecords: Object.values(r04Records.counts)
    .reduce((sum, value) => sum + value, 0),
  r05TransformFixtures: environmentTransformFixtures.length,
  r16WiredTransforms: Object.keys(wiredRuntimeRows).length,
  r16ActiveMainScenePending: R16_SCENE_WIRING_LAYERS.activeMainScenePendingIds.length,
  r16DirectMainSceneUnwired: R16_SCENE_WIRING_LAYERS.directMainSceneUnwiredIds.length,
  r16ServerOnlyShadowScenes: R16_SCENE_WIRING_LAYERS.serverOnlyShadowIds.length,
  r16WaterRootDirectNodes: 14,
  r16WaterRootDirectShapes: 61,
  r16WaterNestedShapes: 9,
  r18GroundingZones: GROUNDING_ZONE_IDS.length,
  r18EnvironmentChecked: environmentGroundingTotals.checked,
  r18EnvironmentFloating: environmentGroundingTotals.floating,
  r18EnvironmentPenetration: environmentGroundingTotals.penetration,
  r18EnvironmentBoundsOverlap: environmentGroundingTotals.boundsOverlap,
  r18NpcGroups: npcGroundingTotals.groups,
  r18NpcOver10: npcGroundingTotals.over10,
  r18PatrolNodes: patrolGroundingTotals.nodes,
  r18PatrolOver10: patrolGroundingTotals.over10,
  expectedOutputFiles: OUTPUT_NAMES.length,
  assertions: beforeEvidenceAssertions.total,
};

const evidenceLayers = {
  A:
    'Frozen PE32/GRS/import/model/NIF/table hashes, direct binary anchors, GRS membership, indoor table, model manifests, deterministic pure-function fixtures, and current static source zone-by-zone grounding recomputation.',
  B:
    'Recovered transform and composition semantics, Zone 410 coordinate conversion, interior presentation-fit interpretation, and archive/grounding root-cause contracts.',
  C:
    'Runtime PI BSS initialization, live GPU matrices/pixels, actual water behavior, visible interpenetration, live NPC/patrol resolution, and original unresolved/OOB intent remain open.',
  D:
    'E132 identity/geometry closure (122/322→222 static alias identity closed, loader/cache runtime open, and Zone 420 shadow), W019-R06 open water-runtime residual with no assigned owner, and W019-R08 Portal/CreateLocation remain outside this round.',
};

const evidenceDocument = {
  schema: 'gayax.e131.evidence.v1',
  ...SHARED_DOCUMENT_METADATA,
  title:
    'E131 W019-R03/R04/R05/R16/R18 map scene composition, transforms, grounding, and interior wiring evidence',
  residualIds: ['W019-R03', 'W019-R04', 'W019-R05', 'W019-R16', 'W019-R18'],
  evidenceLayers,
  frozenArtifacts,
  observedWorkspaceInputs,
  inputPreflight,
  reproducibility: IGNORED_INPUT_RECOVERY,
  readonlyBoundary: READONLY_BOUNDARY,
  sourceAnchors: evidencedSourceAnchors,
  binaryStructureEvidence,
  grsEvidence,
  environmentArchiveEvidence,
  residualCrossCheck,
  corrections,
  findings,
  residualRisks,
  implementationRequirements,
  fixtureArtifacts: {
    fixtures: `${outputDirectoryRelative}/fixtures.json`,
    groundingRootCause: `${outputDirectoryRelative}/grounding-root-cause.json`,
    interiorWiringMatrix: `${outputDirectoryRelative}/interior-wiring-matrix.json`,
    sceneTransformContract: `${outputDirectoryRelative}/scene-transform-contract.json`,
  },
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

if (evidenceDocument.summary.total !== beforeEvidenceAssertions.total) {
  throw new Error('evidence assertion summary mismatch');
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return {
    buffer,
    bytes: buffer.length,
    lines,
    sha256: sha256(buffer),
  };
}

function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const evidenceText = stableJson(evidenceDocument);
const fixturesText = stableJson(fixturesDocument);
const groundingRootCauseText = stableJson(groundingRootCauseDocument);
const interiorWiringMatrixText = stableJson(interiorWiringMatrixDocument);
const sceneTransformContractText = stableJson(sceneTransformContractDocument);
const computedTexts = new Map([
  ['evidence.json', evidenceText],
  ['fixtures.json', fixturesText],
  ['grounding-root-cause.json', groundingRootCauseText],
  ['interior-wiring-matrix.json', interiorWiringMatrixText],
  ['scene-transform-contract.json', sceneTransformContractText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptTextForIdentity = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: scriptTextForIdentity.endsWith('\n')
    ? scriptTextForIdentity.split('\n').length - 1
    : scriptTextForIdentity.split('\n').length,
  sha256: sha256(scriptBuffer),
};

const reportArtifactIdentities = [
  scriptIdentity,
  ...OUTPUT_NAMES
    .filter((fileName) => fileName !== 'manifest.json')
    .map((fileName) => ({
      path: `${outputDirectoryRelative}/${fileName}`,
      ...identityForText(computedTexts.get(fileName)),
    })),
].map((identity) => ({
  path: identity.path,
  bytes: identity.bytes,
  lines: identity.lines,
  sha256: identity.sha256,
}));

function inspectReportGate() {
  const structuralErrors = [];
  const artifactErrors = [];
  let stat;
  try {
    stat = fs.lstatSync(reportPath);
  } catch (error) {
    structuralErrors.push({
      code: error?.code === 'ENOENT' ? 'report-missing' : 'report-lstat-error',
      detail: error?.message ?? String(error),
    });
    return {
      matched: false,
      identity: null,
      structuralErrors,
      artifactErrors,
      verifiedArtifacts: 0,
      expectedArtifacts: reportArtifactIdentities.length,
      text: null,
    };
  }
  if (stat.isSymbolicLink()) {
    structuralErrors.push({ code: 'report-is-symlink', detail: reportRelativePath });
  } else if (!stat.isFile()) {
    structuralErrors.push({ code: 'report-not-regular-file', detail: reportRelativePath });
  }
  if (structuralErrors.length > 0) {
    return {
      matched: false,
      identity: null,
      structuralErrors,
      artifactErrors,
      verifiedArtifacts: 0,
      expectedArtifacts: reportArtifactIdentities.length,
      text: null,
    };
  }

  const reportBuffer = fs.readFileSync(reportPath);
  const reportText = reportBuffer.toString('utf8');
  const identity = {
    path: reportRelativePath,
    bytes: reportBuffer.length,
    lines: reportText.endsWith('\n')
      ? reportText.split('\n').length - 1
      : reportText.split('\n').length,
    sha256: sha256(reportBuffer),
  };
  if (!reportText.startsWith('# RR-06/RR-07/RR-02-E131')) {
    structuralErrors.push({ code: 'report-heading-mismatch' });
  }
  if (!reportText.includes(`- 证据编号：\`${ROUND.evidenceId}\``)) {
    structuralErrors.push({ code: 'report-evidence-id-mismatch' });
  }
  if (!reportText.includes(`- 日期：\`${ROUND.date}\``)) {
    structuralErrors.push({ code: 'report-date-mismatch' });
  }
  if (!reportText.includes(`路线：\`${ROUND.route} + ${ROUND.relatedRoutes.join(' + ')}\``)) {
    structuralErrors.push({ code: 'report-route-mismatch' });
  }
  const expectedByPath = new Map(
    reportArtifactIdentities.map((entry) => [entry.path, entry]),
  );
  const rowsByPath = new Map();
  const rowPattern =
    /^\|\s*`([^`]+)`\s*\|\s*([\d,]+)\s*\|\s*([\d,]+)\s*\|\s*`([0-9a-f]{64})`\s*\|$/;
  for (const line of reportText.split(/\r?\n/)) {
    const match = rowPattern.exec(line.trim());
    if (!match || !expectedByPath.has(match[1])) continue;
    const rows = rowsByPath.get(match[1]) ?? [];
    rows.push({
      path: match[1],
      bytes: Number(match[2].replaceAll(',', '')),
      lines: Number(match[3].replaceAll(',', '')),
      sha256: match[4],
    });
    rowsByPath.set(match[1], rows);
  }

  let verifiedArtifacts = 0;
  for (const expected of reportArtifactIdentities) {
    const rows = rowsByPath.get(expected.path) ?? [];
    if (rows.length !== 1) {
      artifactErrors.push({
        path: expected.path,
        code: rows.length === 0 ? 'artifact-row-missing' : 'artifact-row-duplicate',
        rowCount: rows.length,
      });
      continue;
    }
    const row = rows[0];
    const mismatchedFields = ['bytes', 'lines', 'sha256']
      .filter((field) => row[field] !== expected[field]);
    if (mismatchedFields.length > 0) {
      artifactErrors.push({
        path: expected.path,
        code: 'artifact-row-mismatch',
        fields: mismatchedFields,
        expected: {
          bytes: expected.bytes,
          lines: expected.lines,
          sha256: expected.sha256,
        },
        actual: row,
      });
      continue;
    }
    verifiedArtifacts += 1;
  }

  return {
    matched: structuralErrors.length === 0 && artifactErrors.length === 0,
    identity,
    structuralErrors,
    artifactErrors,
    verifiedArtifacts,
    expectedArtifacts: reportArtifactIdentities.length,
    text: reportText,
  };
}

const reportGateInspection = inspectReportGate();
const reportGate = {
  schema: 'gayax.e131.report-artifact-gate.v1',
  status: reportGateInspection.matched ? 'matched' : 'mismatched',
  path: reportRelativePath,
  identity: reportGateInspection.identity,
  verifiedArtifacts: reportGateInspection.verifiedArtifacts,
  expectedArtifacts: reportGateInspection.expectedArtifacts,
  artifactPaths: reportArtifactIdentities.map((entry) => entry.path),
  structuralErrors: reportGateInspection.structuralErrors,
  artifactErrors: reportGateInspection.artifactErrors,
};
if (reportGateInspection.structuralErrors.length > 0) {
  throw new Error(JSON.stringify({
    code: 'E131_REPORT_STRUCTURAL_GATE_FAILED',
    reportGate,
  }, null, 2));
}
if (!reportGateInspection.matched && !writeMode) {
  throw new Error(JSON.stringify({
    code: 'E131_REPORT_ARTIFACT_GATE_FAILED',
    message:
      'Report artifact table does not match the current script and five content JSON artifacts. Run --write after synchronizing the report.',
    reportGate,
  }, null, 2));
}

const manifestDocument = {
  schema: 'gayax.e131.map-scene-grounding-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e131-map-scene-grounding-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  title:
    'E131 W019-R03/R04/R05/R16/R18 deterministic artifact manifest',
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  inputs: frozenArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  inputPreflight,
  reproducibility: IGNORED_INPUT_RECOVERY,
  outputs: {
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
    fixtures: manifestEntry(
      `${outputDirectoryRelative}/fixtures.json`,
      fixturesText,
    ),
    groundingRootCause: manifestEntry(
      `${outputDirectoryRelative}/grounding-root-cause.json`,
      groundingRootCauseText,
    ),
    interiorWiringMatrix: manifestEntry(
      `${outputDirectoryRelative}/interior-wiring-matrix.json`,
      interiorWiringMatrixText,
    ),
    sceneTransformContract: manifestEntry(
      `${outputDirectoryRelative}/scene-transform-contract.json`,
      sceneTransformContractText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  reportContract: {
    path: reportRelativePath,
    evidenceId: ROUND.evidenceId,
    date: ROUND.date,
    requiredRegularFile: true,
    artifactTableSchema: 'gayax.e131.report-artifact-gate.v1',
    artifactTablePaths: reportArtifactIdentities.map((entry) => entry.path),
    reportHashIncludedInManifest: false,
    reportContainsSelfOrManifestHash: false,
  },
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
    reportArtifactTableVerified: true,
    reportRegularFileRequired: true,
    manifestIncludesReportHash: false,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
if (reportGateInspection.text?.includes(manifestHash)) {
  throw new Error('report unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== OUTPUT_NAMES.length
  || !textNames.every((name, index) => name === declaredOutputNames[index])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify({ textNames, OUTPUT_NAMES }, null, 2)}`,
  );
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
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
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
  const missingExpectedEntries = OUTPUT_NAMES.filter((name) => !entries.includes(name));
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  if (!reportGateInspection.matched) {
    for (const fileName of OUTPUT_NAMES.filter((name) => name !== 'manifest.json')) {
      fs.writeFileSync(
        path.join(outputDirectory, fileName),
        computedTexts.get(fileName),
        { encoding: 'utf8' },
      );
    }
    throw new Error(JSON.stringify({
      code: 'E131_REPORT_ARTIFACT_GATE_BOOTSTRAP',
      message:
        'Five content JSON artifacts were refreshed for report synchronization; update the report artifact table and rerun --write.',
      reportGate,
    }, null, 2));
  }
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!beforeWrite.exists) {
  throw new Error(`output directory does not exist for readback: ${outputDirectory}`);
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
  if (!afterWrite.exists || afterWrite.missingExpectedEntries.includes(fileName)) {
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
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation =
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0;
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
  || finalAssertionSummary.total !== beforeEvidenceAssertions.total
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
  routeKey: ROUND.route,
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
    reportChecked: 1,
    reportMatched: reportGateInspection.matched ? 1 : 0,
  },
  script: scriptIdentity,
  report: reportGateInspection.identity,
  reportGate,
  files: outputIdentity,
  counts,
};

process.stdout.write(`${stableJson(result)}`);
