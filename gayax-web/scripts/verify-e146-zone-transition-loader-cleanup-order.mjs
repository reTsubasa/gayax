#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { readLegacyTableBuffers } from './legacy-mysql.js';
import {
  evaluateTravelTicket,
  getTravelNetwork,
  getTravelOverview,
  resolveTravelSafepoint,
  validateTravel,
} from '../src/travel-network.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const ROUND = Object.freeze({
  date: '2026-12-19',
  round: 109,
  index: 109,
  evidenceId: 'E146',
  issue: 115,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  title:
    'E146 17ActiveZone切区加载与64槽tinfo清理重建顺序静态闭环',
  status: 'static-closure-complete-runtime-open',
  timestamp: '2026-12-19T00:00:00.000Z',
});

export const HIGHEST_PRIORITY_AUTHORITY =
  'staticOnly=true; runtimeClaim=false; all live and parity boundaries remain open.';

export const SCHEMAS = Object.freeze({
  evidence:
    'gayax-e146-zone-transition-loader-cleanup-order-evidence-v1',
  zoneTransitionMatrix:
    'gayax-e146-zone-transition-loader-cleanup-order-zone-transition-matrix-v1',
  transitionOrderMatrix:
    'gayax-e146-zone-transition-loader-cleanup-order-transition-order-matrix-v1',
  acceptanceContract:
    'gayax-e146-zone-transition-loader-cleanup-order-acceptance-contract-v1',
  implementationContract:
    'gayax-e146-zone-transition-loader-cleanup-order-implementation-contract-v1',
  manifest:
    'gayax-e146-zone-transition-loader-cleanup-order-manifest-v1',
});
export const ACCEPTANCE_SCHEMA = SCHEMAS.acceptanceContract;
export const EVIDENCE_SCHEMA = SCHEMAS.evidence;
export const CONTRACT_SCHEMA = SCHEMAS.implementationContract;
export const MANIFEST_SCHEMA = SCHEMAS.manifest;
export const TRANSITION_ORDER_SCHEMA = SCHEMAS.transitionOrderMatrix;
export const ZONE_TRANSITION_SCHEMA = SCHEMAS.zoneTransitionMatrix;

export const ARTIFACT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'transition-order-matrix.json',
  'zone-transition-matrix.json',
]);
export const ACCEPTANCE_NAME = 'acceptance-contract.json';
export const EVIDENCE_NAME = 'evidence.json';
export const IMPLEMENTATION_NAME = 'implementation-contract.json';
export const TRANSITION_ORDER_NAME = 'transition-order-matrix.json';
export const ZONE_TRANSITION_NAME = 'zone-transition-matrix.json';
export const MANIFEST_NAME = 'manifest.json';
export const NON_MANIFEST_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== MANIFEST_NAME),
);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e146-zone-transition-loader-cleanup-order';
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e146-zone-transition-loader-cleanup-order.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e146-zone-transition-loader-cleanup-order.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-109-RR-06-RR-07-E146-17ActiveZone切区加载与64槽tinfo清理重建顺序静态闭环.md';

export const DEFAULT_SERVER_ROOT = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
);
export const DEFAULT_CLIENT_BINARY = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e146-zone-transition-loader-cleanup-order',
);
export const OUTPUT_DIRECTORY = DEFAULT_OUTPUT_DIRECTORY;
export const OUTPUT_NAMES = ARTIFACT_NAMES;

export const MODE_CONTRACT = Object.freeze({
  noArgMode: 'readback',
  verifyMode: 'verify',
  writeMode: 'write',
  writeFlag: '--write',
  verifyFlag: '--verify',
  helpFlag: '--help',
  helpLoadsProjectInputs: false,
  rejectsUnknownOrPositionalArguments: true,
  rejectsDuplicateArguments: true,
  rejectsMixedModeArguments: true,
  liveRecomputeAfterWrite: true,
  byteExactReadback: true,
  environmentVariables: Object.freeze({
    outputDirectory: 'GAYAX_E146_OUTPUT_DIR',
    serverRoot: 'GAYAX_E146_SERVER_ROOT',
    clientBinary: 'GAYAX_E146_CLIENT_BIN',
  }),
});

export const READONLY_BOUNDARY = Object.freeze({
  mode: 'read-only-static-analysis',
  staticInputsOnly: true,
  runtimeClaims: false,
  networkAccess: false,
  sshAccess: false,
  serviceOrServerStarted: false,
  databaseServiceStarted: false,
  vmStarted: false,
  guiStarted: false,
  browserStarted: false,
  liveGameplay: false,
  clientExecuted: false,
  gpuObserved: false,
  productCodeModified: false,
  resourcesOrImportsModified: false,
  predecessorArtifactsModified: false,
  sharedIndexesCsvRoadmapModified: false,
  gitStateMutated: false,
  githubModified: false,
  note:
    'Only canonical inputs and the observed current working tree were read; deterministic in-process models ran without executing the original client/server, a browser, or any network service.',
});

export const SOURCE_SNAPSHOT_BOUNDARY = Object.freeze({
  scope: 'observed-current-working-tree',
  claimedGloballyFrozen: false,
  boundary:
    'Canonical binaries, imports, raw terrain and predecessor evidence are pin-checked. Current Web source files are recorded as observed working-tree snapshots and are not asserted to be globally immutable.',
});

export const EXPECTED_SYSTEM_PROFILE = Object.freeze({
  activeZoneCount: 17,
  loaderSlotCount: 64,
  loaderSlotStride: 0x74b0,
  loaderTotalBytes: 64 * 0x74b0,
  neighborOffsetCount: 37,
  gamedZoneStatusSlots: 600,
  gamedZoneStatusRecordBytes: 1388,
  gamedDirtyNibbleBytes: 300,
  heartbeatPulseModulus: 60,
});

export const CANONICAL_INPUT_PINS = Object.freeze([
  Object.freeze({
    key: 'clientBinary',
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    selector: (paths) => paths.clientBinary,
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    key: 'zonedBinary',
    role: 'canonical-linux-server-zoned-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    selector: (paths) =>
      path.join(paths.serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    key: 'gamedBinary',
    role: 'canonical-linux-server-gamed-elf32',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    selector: (paths) =>
      path.join(paths.serverRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256:
      'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  }),
  Object.freeze({
    key: 'muxBinary',
    role: 'canonical-linux-server-mux-elf32',
    logicalPath: 'server/home/game/newworld/mux/mux',
    selector: (paths) =>
      path.join(paths.serverRoot, 'game', 'newworld', 'mux', 'mux'),
    bytes: 523_543,
    sha256:
      'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  }),
  Object.freeze({
    key: 'zonesText',
    role: 'canonical-client-zone-declaration-gbk',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    selector: () =>
      path.join(
        projectRoot,
        'imports',
        'gayax-client',
        'lang',
        '936',
        'zones.txt',
      ),
    bytes: 2_090,
    sha256:
      '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  }),
  Object.freeze({
    key: 'contentJson',
    role: 'canonical-client-and-server-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    selector: () => path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256:
      'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  }),
  Object.freeze({
    key: 'zoneDataFrm',
    role: 'canonical-server-zonedata-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    selector: () =>
      path.join(
        projectRoot,
        'imports',
        'gayax-server',
        'mysql',
        'NewWorld',
        'ZoneData.frm',
      ),
    bytes: 9_409,
    sha256:
      '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  }),
  Object.freeze({
    key: 'zoneDataMyd',
    role: 'canonical-server-zonedata-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    selector: () =>
      path.join(
        projectRoot,
        'imports',
        'gayax-server',
        'mysql',
        'NewWorld',
        'ZoneData.MYD',
      ),
    bytes: 18_755,
    sha256:
      '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  }),
  Object.freeze({
    key: 'zoningPointsJson',
    role: 'canonical-reconstructed-zoningpoint-graph',
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    selector: () =>
      path.join(projectRoot, 'imports', 'gayax-zoning-points.json'),
    bytes: 236_956,
    sha256:
      '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  }),
  Object.freeze({
    key: 'zoneListTest',
    role: 'canonical-server-active-zone-list',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    selector: () =>
      path.join(
        projectRoot,
        'imports',
        'gayax-server',
        'zone_list',
        'test',
      ),
    bytes: 93,
    sha256:
      'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  }),
  Object.freeze({
    key: 'clientMapJson',
    role: 'canonical-client-map-import',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    selector: () =>
      path.join(projectRoot, 'imports', 'gayax-client-map.json'),
    bytes: 251_819,
    sha256:
      'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  }),
  Object.freeze({
    key: 'terrainJson',
    role: 'canonical-terrain-import',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    selector: () => path.join(projectRoot, 'imports', 'gayax-terrain.json'),
    bytes: 231_287,
    sha256:
      '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  }),
  Object.freeze({
    key: 'environmentManifestJson',
    role: 'canonical-environment-manifest',
    logicalPath: 'gayax-web/imports/gayax-environment.manifest.json',
    selector: () =>
      path.join(
        projectRoot,
        'imports',
        'gayax-environment.manifest.json',
      ),
    bytes: 44_933,
    sha256:
      '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
  }),
  Object.freeze({
    key: 'e110TinfoContract',
    role: 'predecessor-tinfo-lifecycle-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/tinfo-contract.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e110-zone-reconnect',
        'tinfo-contract.json',
      ),
    bytes: 23_660,
    sha256:
      '3bd0e5bdf97ffbe643d7e430ba226c1ce87e07c4eb338e84e3827b4fa22cc174',
  }),
  Object.freeze({
    key: 'e110HandlerContract',
    role: 'predecessor-handler0004-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/handler-effects-contract.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e110-zone-reconnect',
        'handler-effects-contract.json',
      ),
    bytes: 27_431,
    sha256:
      'bea4fee1f7589829e94f0c2e66ae7e80bb51a8e32d507623eb67ebfee91e63f8',
  }),
  Object.freeze({
    key: 'e116RuntimeGates',
    role: 'predecessor-runtime-gate-boundary',
    logicalPath:
      'gayax-web/output/reverse-e116-world-runtime/runtime-gates.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e116-world-runtime',
        'runtime-gates.json',
      ),
    bytes: 14_738,
    sha256:
      'dfae835565ae008969f711616c75c5c35b633a73a6248b3f8a855eb0a386b09a',
  }),
  Object.freeze({
    key: 'e134OriginalEvidence',
    role: 'predecessor-travel-ticket-and-safepoint-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e134-portal-tickets-combined/original-evidence.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e134-portal-tickets-combined',
        'original-evidence.json',
      ),
    bytes: 309_825,
    sha256:
      '15a7637cd1b7853a93f5a52718478e3c5c5f7bc5a3f81a1608840a4a60b5a475',
  }),
  Object.freeze({
    key: 'e136SeamMatrix',
    role: 'predecessor-selector-neighborhood-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e136-map-material-pipeline/seam-neighborhood-matrix.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e136-map-material-pipeline',
        'seam-neighborhood-matrix.json',
      ),
    bytes: 53_562,
    sha256:
      'fef686c00f60e6b99478040df3a55ede7b5d451282af161efcb2365e7b8b0936',
  }),
  Object.freeze({
    key: 'e137ResolverMatrix',
    role: 'predecessor-resolver-divergence-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/resolver-divergence-matrix.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e137-zone-resolver-divergence-closure',
        'resolver-divergence-matrix.json',
      ),
    bytes: 258_321,
    sha256:
      '6b25728f5e5c73b489e43950e6d3925302b6a75f44a97489552a9d7118ac703d',
  }),
  Object.freeze({
    key: 'e139AcceptanceContract',
    role: 'predecessor-gamed-activation-contract',
    logicalPath:
      'gayax-web/output/reverse-e139-zone-status-activation-contract/acceptance-contract.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e139-zone-status-activation-contract',
        'acceptance-contract.json',
      ),
    bytes: 168_382,
    sha256:
      '71b57ad2d8d50d3ac9aceb5912b528450f029bcae8d49faa40349955290dc78c',
  }),
  Object.freeze({
    key: 'e139BinaryLifecycle',
    role: 'predecessor-gamed-status-lifecycle-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e139-zone-status-activation-contract/binary-lifecycle-matrix.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e139-zone-status-activation-contract',
        'binary-lifecycle-matrix.json',
      ),
    bytes: 163_338,
    sha256:
      '650cbb1dfa827d3bcf4154635cadbfd6ecee8d95485a36f865eeb9d87e59561d',
  }),
  Object.freeze({
    key: 'e143Manifest',
    role: 'predecessor-loader-state-machine-cross-check',
    logicalPath:
      'gayax-web/output/reverse-e143-map-loader-neighborhood-state-closure/manifest.json',
    selector: () =>
      path.join(
        projectRoot,
        'output',
        'reverse-e143-map-loader-neighborhood-state-closure',
        'manifest.json',
      ),
    bytes: 12_465,
    sha256:
      '29054f5f5d385b5c475501a27c30735f858310546ee32cf2c076165e0aa7695e',
  }),
]);

export const WORKSPACE_SOURCE_SPECS = Object.freeze([
  Object.freeze({
    key: 'realtime',
    path: 'gayax-web/src/realtime.js',
    role: 'server-travel-transaction-and-session-handoff',
  }),
  Object.freeze({
    key: 'travelNetwork',
    path: 'gayax-web/src/travel-network.js',
    role: 'active17-travel-graph-ticket-and-safepoint-model',
  }),
  Object.freeze({
    key: 'gameApp',
    path: 'gayax-web/public/game-app.js',
    role: 'browser-travel-arrival-session-and-error-ordering',
  }),
  Object.freeze({
    key: 'worldRenderer',
    path: 'gayax-web/public/world-renderer.js',
    role: 'per-instance-renderer-dispose-and-enterWorld-order',
  }),
  Object.freeze({
    key: 'terrain',
    path: 'gayax-web/src/terrain.js',
    role: 'module-level-terrain-cache-retention',
  }),
  Object.freeze({
    key: 'environmentAssets',
    path: 'gayax-web/src/environment-assets.js',
    role: 'module-level-environment-archive-manifest-and-mesh-cache',
  }),
  Object.freeze({
    key: 'worlds',
    path: 'gayax-web/src/worlds.js',
    role: 'world-summary-and-player-population-capacity',
  }),
  Object.freeze({
    key: 'clientMap',
    path: 'gayax-web/src/client-map.js',
    role: 'current-client-map-reader',
  }),
  Object.freeze({
    key: 'clientMapPlacement',
    path: 'gayax-web/src/client-map-placement.js',
    role: 'current-client-map-placement-policy',
  }),
  Object.freeze({
    key: 'portalAssets',
    path: 'gayax-web/src/portal-assets.js',
    role: 'current-portal-model-asset-reader',
  }),
  Object.freeze({
    key: 'sceneCollision',
    path: 'gayax-web/src/scene-collision.js',
    role: 'current-scene-collision-policy',
  }),
  Object.freeze({
    key: 'mobRuntime',
    path: 'gayax-web/src/mob-runtime.js',
    role: 'current-zone-mob-runtime-cleanup',
  }),
  Object.freeze({
    key: 'legacyMysql',
    path: 'gayax-web/scripts/legacy-mysql.js',
    role: 'frm-myd-decoder-used-for-zonedata',
  }),
]);

export const CLIENT_HANDLER_SPEC = Object.freeze({
  name: 'handler_0004',
  va: 0x00444c30,
  size: 1_054,
  sha256:
    '863e57c97a7e1cd519790bdad7e7aa4200fe009b00b897784958d1536df72423',
  prefixVa: 0x00444c30,
  prefixSize: 32,
  prefixSha256:
    'cc41f225166af5fc3ce1e29ec30c43230bbbd29077bcf1c62b535561d6c3fc50',
});

export const CLIENT_LOADER_SPECS = Object.freeze([
  Object.freeze({
    name: 'FUN_0057a0e0',
    alias: 'A0E0',
    va: 0x0057a0e0,
    size: 2_852,
    sha256:
      '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc',
    role: 'zone-entry-loader-orchestrator',
  }),
  Object.freeze({
    name: 'FUN_0057d9e0',
    alias: 'D9E0',
    va: 0x0057d9e0,
    size: 739,
    sha256:
      '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934',
    role: 'loader-frame-driver-d9e0-c640-ac10',
  }),
  Object.freeze({
    name: 'FUN_0057e210',
    alias: 'E210',
    va: 0x0057e210,
    size: 979,
    sha256:
      '1d49b47113925d42e739d5dfc61ee16be681f0f7efac6545b89555a51d957b14',
    role: 'full-64-slot-cleanup-and-post-hook',
  }),
  Object.freeze({
    name: 'FUN_0057ac10',
    alias: 'AC10',
    va: 0x0057ac10,
    size: 1_011,
    sha256:
      '8ace82c228236a5506ee35be44b3c67b7baa1b0332172020ae26d7abd017e152',
    role: 'loader-state-machine-transition-dispatcher',
  }),
  Object.freeze({
    name: 'FUN_0057b010',
    alias: 'B010',
    va: 0x0057b010,
    size: 727,
    sha256:
      '4dac1b2a7fab6f5e03e14774d386a974bfdbc1f7debc527c7106b4480ff90f26',
    role: '37-neighbor-selection-and-active-rewrite',
  }),
  Object.freeze({
    name: 'FUN_0057b460',
    alias: 'B460',
    va: 0x0057b460,
    size: 184,
    sha256:
      'fb9322d542d84100285592fd4c8bc47407a8e9056bfdc538525ea1be1adad409',
    role: 'optional-auxiliary-resource-loader',
  }),
  Object.freeze({
    name: 'FUN_0057b520',
    alias: 'B520',
    va: 0x0057b520,
    size: 1_149,
    sha256:
      '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1',
    role: 'state2-height-width-field-load-and-deferred-binding',
  }),
  Object.freeze({
    name: 'FUN_0057b9a0',
    alias: 'B9A0',
    va: 0x0057b9a0,
    size: 483,
    sha256:
      '7f8e06a8ba0488bf3282d2dc88474f42f8a243473e4b286a409f7e2b89ed83d2',
    role: 'state3-tinfo-load-with-modulo99-skip',
  }),
  Object.freeze({
    name: 'FUN_0057bd70',
    alias: 'BD70',
    va: 0x0057bd70,
    size: 1_873,
    sha256:
      '40845ac04d032158b64ff19d1cec6c018cade7c5ae27ce6d7a2462f6342160ed',
    role: 'state4-grass-and-ground-effect-load',
  }),
  Object.freeze({
    name: 'FUN_0057c640',
    alias: 'C640',
    va: 0x0057c640,
    size: 344,
    sha256:
      '3c3b048a6206d065bd8b6e9fb75156ad5d595689b443af651f55e8780f8b9a5e',
    role: 'loader-preparation-helper',
  }),
  Object.freeze({
    name: 'FUN_0057dde0',
    alias: 'DDE0',
    va: 0x0057dde0,
    size: 1_036,
    sha256:
      '610c5d4d06e9ff4b155a471cd6fe6885be5ca94ea922be081c92fa3fa9741179',
    role: 'single-slot-release-and-pending-node-transfer',
  }),
  Object.freeze({
    name: 'FUN_00586160',
    alias: 'S86160',
    va: 0x00586160,
    size: 405,
    sha256:
      'f5663a0aa7864c4fd38e23029371dc70ffd01810e1a4205b8e3b2ed142d070ae',
    role: 'empty-or-strict-farthest-slot-selector',
  }),
]);

export const LOADER_CALLER_SITES = Object.freeze({
  FUN_0057a0e0: Object.freeze([0x00444fc3]),
  FUN_0057d9e0: Object.freeze([0x0047b3ec, 0x0047b51a, 0x0047bed7]),
  FUN_0057e210: Object.freeze([0x005796f4, 0x0057a1bd, 0x0057a557]),
  FUN_0057ac10: Object.freeze([0x0057dbca]),
  FUN_0057b010: Object.freeze([0x0057ad77, 0x0057ae1c]),
  FUN_0057b460: Object.freeze([0x0057b758, 0x0057b79b, 0x0057b7de]),
  FUN_0057b520: Object.freeze([0x0057adc9]),
  FUN_0057b9a0: Object.freeze([0x0057adde]),
  FUN_0057bd70: Object.freeze([0x0057adf3]),
  FUN_0057c640: Object.freeze([0x0057da3b]),
  FUN_0057dde0: Object.freeze([0x0057e248, 0x005862e4]),
  FUN_00586160: Object.freeze([0x0057b1a4]),
});

export const ZONED_FUNCTION_PINS = Object.freeze([
  Object.freeze([
    'boot_db',
    0x0804a394,
    363,
    '5c3ae320fa80a072a52defd7d0f7dcf5ded51aac8abe3cce1a6ec297b93c5361',
  ]),
  Object.freeze([
    'read_zone_data',
    0x0804a754,
    8_345,
    '973a13cf3ceb8edc14515980ef7884d3787fd6ce9397ce68fc18089d8ac290eb',
  ]),
  Object.freeze([
    'free_zone_data',
    0x0804c7f0,
    1_237,
    '04a0e05a32cee8216508f10061ae9663ba4372ab4422b1b81ec4e1db8e1537ab',
  ]),
  Object.freeze([
    'read_zone_bounds',
    0x080f9300,
    881,
    'b320d997cdf4b7eb3d69d3aba74fc77e32569b3cd0b7ea0c548d7a3424b8cbaf',
  ]),
  Object.freeze([
    'read_zoning_points',
    0x080e57a0,
    999,
    '235bebd26b0b906d3e3e876dfaacb8b06abea6e7068108dfc19998534b44f9ae',
  ]),
  Object.freeze([
    'read_zone_heightmap',
    0x080fa220,
    888,
    '1d7b40484dec3b37e7aab25161ffa40733b21e4b256ecdad6e2aba5c93e56182',
  ]),
  Object.freeze([
    'read_zone_tinfo',
    0x080fa9f4,
    1_048,
    'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a',
  ]),
  Object.freeze([
    'free_heightmap',
    0x080fa598,
    99,
    '86ad93aa26c8c3b3935a9d8cd134f116f840a817c36c8ee9a67e795b3f3c6404',
  ]),
  Object.freeze([
    'free_tinfo',
    0x080fae0c,
    99,
    'c76c91dcb0cb967dca74f57bffaecb042f1c859d4e0941f8dced5a0d8be141be',
  ]),
  Object.freeze([
    'restart_all_spawn',
    0x080ae0d4,
    1_042,
    '927d62e21db17674d021895e678fe7e23c7be690516c774dde7a7cef53717010',
  ]),
  Object.freeze([
    'DoUpGameDesign',
    0x080ae634,
    542,
    '0ad26253e6d4c4080990a7c3bc72a8034517b947efe85fc42828b82060b32766',
  ]),
  Object.freeze([
    'free_all_objects',
    0x08063594,
    940,
    '5f8776027a8dbe1327b2be235d12a654c81fcab3db45319c977f8f1725e01f66',
  ]),
  Object.freeze([
    'init_game',
    0x0805eb60,
    363,
    '60bb428f5a5e1d1ced2e0fbb992467f515f8d2b145d5bb6725240d70d76befe9',
  ]),
  Object.freeze([
    'process_UpEnterZone',
    0x0806b7d4,
    3_256,
    '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55',
  ]),
  Object.freeze([
    'DoUpEnterZone',
    0x0806b778,
    32,
    '7fc98ac9f3aabac85d29733dcad4c0a64136ba90733100dfa6ee8cbfea8c2987',
  ]),
  Object.freeze([
    'DoUpEnterZone2',
    0x0806b798,
    58,
    'f0d04299b86bd49af81286199a5e2a8d6a25025e5f2c884d5ba99405d3713441',
  ]),
  Object.freeze([
    'send_enter_zone',
    0x080e6748,
    241,
    '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9',
  ]),
  Object.freeze([
    'DoEnterZone',
    0x080e5f1c,
    141,
    'eec347f4b99aa4ac17ff0c1974dc49a8df850c5b793912b829a31890a0798066',
  ]),
  Object.freeze([
    'get_tinfo',
    0x080fb7e8,
    85,
    '8dfba55e9ecb6a26cd00a11ae545757531563e4372020dfea40615e1b0d80c7a',
  ]),
  Object.freeze([
    'get_tinfo_position',
    0x080fb840,
    174,
    'a12aedbd99da2ee2af8cfad8727969ebd628f2f91a1989d9ad6e7bf8edaaf580',
  ]),
]);

export const GAMED_FUNCTION_PINS = Object.freeze([
  Object.freeze([
    'DoUpZoneStatus',
    0x08050d58,
    368,
    '5e5b64e85b1403b1da1728b72b678cfa09c80785c697f5429d288b75b423b491',
  ]),
  Object.freeze([
    'DoZoneStatus',
    0x08053cd0,
    144,
    '4a52ded6e131f0cc2de3a9ca6d1a6a81b49ca8af35ac596223de3beb4996d668',
  ]),
  Object.freeze([
    'DoServerAttribute',
    0x08053d60,
    141,
    '1de5387a7f61eb0760d7b217dd174f9395871d8938c2163302e1f3059eb76559',
  ]),
  Object.freeze([
    'reset_zstatus',
    0x0804a938,
    52,
    'df752b2c54ad21fc30b7b3a385b390d72db5e4508712cfa9bfe41a1ab5661a22',
  ]),
  Object.freeze([
    'tick_update',
    0x0804afa8,
    388,
    '02f10d3a6b1b6d034b737cbed3f3df1f1c1161cb9127e927d11dad86b06abd39',
  ]),
  Object.freeze([
    'heartbeat',
    0x0804bfe8,
    173,
    'c2fae14bf2b4f736e1592b1658e884c928272a858e3669d5852619fa133a50b9',
  ]),
  Object.freeze([
    'del_all_char_in_zone',
    0x08057c34,
    692,
    '72c58ed634e8b4094e50290f6087b84893714a7d21705909d1900614d5573cd2',
  ]),
]);

export const NEIGHBOR_OFFSETS = Object.freeze([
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

export const TARGET_RAW_IDS = Object.freeze([
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104,
  120, 121, 122, 131, 199, 200, 201, 202, 203, 204, 205,
  220, 221, 222, 299, 300, 301, 302, 303, 304,
  320, 321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407,
  408, 409, 410, 420, 499, 500, 501, 502, 503, 520, 599,
]);

export const ACTIVE17_IDS = Object.freeze([
  120, 121, 122, 131, 199, 220, 221, 222, 299,
  320, 321, 322, 399, 410, 499, 520, 599,
]);

export const REQUIRED_OPEN_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E146-R01',
    area: 'raw-receive-ring-to-handler-0004-producer-edge',
    inheritedResiduals: Object.freeze([]),
    question:
      'Which exact raw receive-ring path from 0x43fe00 to 0x2f00 enqueues/dispatches handler 0x0004 in the original client runtime?',
    staticClosureAchieved:
      'The handler body, state-4 failure write, A0E0 call edge and tail send order are independently recomputed, but the upstream producer edge remains outside the pinned static slice.',
    whyOpen:
      'No runtime packet capture, breakpoint trace, or live client receive-ring instrumentation was executed.',
  }),
  Object.freeze({
    id: 'E146-R02',
    area: 'handler0004-success-state5-owner',
    inheritedResiduals: Object.freeze([]),
    question:
      'Which client owner writes state 5 after a successful handler 0x0004 / A0E0 transition?',
    staticClosureAchieved:
      'The full 1,054-byte handler contains no state-5 write; failure writes state 4 and success delegates to A0E0.',
    whyOpen:
      'A state-5 write in another callback or downstream loader owner is not proven absent from the wider client.',
  }),
  Object.freeze({
    id: 'E146-R03',
    area: 'original-single-zone-model-vs-live-cross-zone-loading',
    inheritedResiduals: Object.freeze(['E143-R01']),
    question:
      'Does the archived single-zone zoned model reflect the live multi-zone process topology and cross-zone loader timing?',
    staticClosureAchieved:
      'Zoned read/free/reload call order is pinned and process_UpEnterZone is disproved as a map-reload caller.',
    whyOpen:
      'The static ELF slice cannot establish which runtime orchestration or external process command invokes the reload path.',
  }),
  Object.freeze({
    id: 'E146-R04',
    area: 'original-runtime-cross-zone-server-loading',
    inheritedResiduals: Object.freeze(['E143-R08']),
    question:
      'When and by which server command does a real zoned process unload one zone and load another without relying on process_UpEnterZone?',
    staticClosureAchieved:
      'All direct callers of read_zone_data, free_zone_data, restart_all_spawn, read_zone_tinfo and free_tinfo are enumerated.',
    whyOpen:
      'process_UpEnterZone only calls DoUpEnterZone/DoUpEnterZone2 and sends player-session frames; it is not proof of cross-zone map loading.',
  }),
  Object.freeze({
    id: 'E146-R05',
    area: 'client-64-slot-runtime-trajectory',
    inheritedResiduals: Object.freeze(['E143-R01']),
    question:
      'What real 64-slot contents, ff9c/ffa0 node order and state-6/7 timeline occur during an observed client traversal?',
    staticClosureAchieved:
      'Selector, B010, DDE0/E210 and AC10 transitions are deterministically modeled and ordered.',
    whyOpen:
      'Synthetic fixtures are not runtime slot or pending-queue traces.',
  }),
  Object.freeze({
    id: 'E146-R06',
    area: 'zone599-runtime-neighbor-visibility',
    inheritedResiduals: Object.freeze([
      'E143-R02',
      'E143-R03',
      'E143-R07',
    ]),
    question:
      'During a real traversal, are Zone599 neighbor candidates carried by slots 500..503 visible, merely staged, or absent?',
    staticClosureAchieved:
      '49-record selector, 490 neighbor queries, 60 unique targets and zero fresh first-hit 599 results are recomputed.',
    whyOpen:
      'Static staging semantics do not observe final client visibility, GPU upload, or missing-resource appearance.',
  }),
  Object.freeze({
    id: 'E146-R07',
    area: 'tinfo-hazard-runtime-trigger',
    inheritedResiduals: Object.freeze([
      'E143-R04',
      'E143-R05',
    ]),
    question:
      'Do post-open tinfo leaks, stale has_tinfo, repeated-free, or null-tm hazards fire during a real reload or shutdown?',
    staticClosureAchieved:
      'Four failure stages, missing has_tinfo zero-write, free_tinfo retention and restart order are recomputed from pinned function bodies.',
    whyOpen:
      'Runtime invocation counts, allocator behavior, and actual crash/leak observation remain outside this static run.',
  }),
  Object.freeze({
    id: 'E146-R08',
    area: 'browser-network-gpu-transition-timing',
    inheritedResiduals: Object.freeze([
      'E143-R05',
      'E143-R06',
      'E143-R08',
    ]),
    question:
      'What are the real browser/network/GPU timings and failure visuals when renderer disposal precedes destination enterWorld?',
    staticClosureAchieved:
      'Server-side handleTravel transaction order, client sessionGeneration/world/GameReady order and renderer dispose/enterWorld order are pinned.',
    whyOpen:
      'No browser, network session, GPU upload, frame capture, or WebGL failure injection was executed.',
  }),
  Object.freeze({
    id: 'E146-R09',
    area: 'web-module-cache-invalidation-and-retry-policy',
    inheritedResiduals: Object.freeze([
      'E143-R05',
      'E143-R07',
    ]),
    question:
      'Must module-level terrain/environment caches be invalidated or retried after missing, corrupt, or replaced resources?',
    staticClosureAchieved:
      'Renderer instance caches clear on dispose; module-level terrain and environment caches expose no invalidation entry, and invalid archive/manifest failures are cached.',
    whyOpen:
      'Product policy for reload/invalidation and its visual consequences is intentionally not selected by this evidence round.',
  }),
  Object.freeze({
    id: 'E146-R10',
    area: 'original-client-web-db-enterzone-parity',
    inheritedResiduals: Object.freeze([
      'E143-R05',
      'E143-R06',
      'E143-R08',
    ]),
    question:
      'What original/client parity exists across DB writeback, persisted position failure, handler 0x0004 arrival, and zoned/gamed timing?',
    staticClosureAchieved:
      'Web persist/consume/teleport failure boundaries and server/gamed state order are fully classified as static contracts.',
    whyOpen:
      'DB implementation, transaction isolation, real client parity and live EnterZone/zoned/gamed packet timing were not observed.',
  }),
]);

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E146-I01',
    priority: 'P0',
    area: 'raw-receive-ring-producer',
    requirement:
      'Do not treat the handler-0004 static slice as an end-to-end receive path; before runtime wiring, identify and instrument the exact 0x43fe00 -> 0x2f00 producer edge.',
  }),
  Object.freeze({
    id: 'E146-I02',
    priority: 'P0',
    area: 'loader-state-order',
    requirement:
      'Preserve the explicit ordering 0 -> B010 -> 1 -> 2 -> B520 -> 3 -> B9A0 -> 4 -> BD70 -> 5 -> 0, with state 6 pending-drain and state 7 hold behavior independently testable.',
  }),
  Object.freeze({
    id: 'E146-I03',
    priority: 'P0',
    area: 'slot-cleanup-and-rebuild',
    requirement:
      'Select first pointer-zero slot or strict-farthest inactive slot; clean via DDE0/E210 without erasing x/y; bind resources in B520 only after B010 coordinates/active-flag selection.',
  }),
  Object.freeze({
    id: 'E146-I04',
    priority: 'P0',
    area: 'pending-node-rebuild-order',
    requirement:
      'Move only uint16 slot-index-matching pending nodes from ff9c to ffa0, retain remaining order, and test state-6 hit/no-consume and queue drain.',
  }),
  Object.freeze({
    id: 'E146-I05',
    priority: 'P0',
    area: 'missing-resource-fallbacks',
    requirement:
      'For E146-modeled missing paths, keep h/w/f/t/grass explicit: B520 continues to state 3, B9A0 preserves +0x2112, BD70 clears only +0x32a0 and leaves +0x32a4 untouched, and NIF-null A0E0 early return remains observable; treat B460 missing/present behavior as inherited E143 evidence, not an E146 model.',
  }),
  Object.freeze({
    id: 'E146-I06',
    priority: 'P0',
    area: 'tinfo-fail-closed-cleanup',
    requirement:
      'Before enabling real reload, close the file and unwind all partial tinfo allocations on every post-open failure; clear has_tinfo/tm/dimensions consistently in free_tinfo and make reload atomic.',
  }),
  Object.freeze({
    id: 'E146-I07',
    priority: 'P0',
    area: 'cross-zone-server-lifecycle',
    requirement:
      'Do not equate process_UpEnterZone with map reload; implement/document a real zone unload-load orchestration that invokes free_zone_data before read_zone_data and respects the existing tinfo cleanup order.',
  }),
  Object.freeze({
    id: 'E146-I08',
    priority: 'P0',
    area: 'travel-transaction-boundaries',
    requirement:
      'Keep ticket validation, first persistence, optional ticket consume, destination teleport persistence and in-memory handoff ordered; specify explicit compensation/retry behavior for consume-success/teleport-failure.',
  }),
  Object.freeze({
    id: 'E146-I09',
    priority: 'P1',
    area: 'client-session-failure-recovery',
    requirement:
      'Before a cross-zone renderer swap, ensure destination load can fail without losing the previous renderable state, or expose an explicit retry/rollback UX; preserve sessionGeneration stale-result guards.',
  }),
  Object.freeze({
    id: 'E146-I10',
    priority: 'P1',
    area: 'module-cache-lifecycle',
    requirement:
      'Define invalidation/retry semantics for module-level terrain/environment caches separately from renderer-instance dispose; do not assume dispose clears module-global data.',
  }),
  Object.freeze({
    id: 'E146-I11',
    priority: 'P1',
    area: 'gamed-zone-status-order',
    requirement:
      'Retain 600-slot low-byte semantics, zero/nonzero character deletion, 0->1-only server attribute delivery, dirty-gated 300-byte nibble packing, nonzero 0xa002 emission and dirty-clear only when heartbeat pulse modulo 60 is zero.',
  }),
  Object.freeze({
    id: 'E146-I12',
    priority: 'P1',
    area: 'runtime-evidence-before-parity',
    requirement:
      'Collect original client/server and Web slot, pending, tinfo-hazard, network, GPU, DB-writeback and visual traces before making parity or completion claims.',
  }),
]);

const SHA256_PATTERN = /^[0-9a-f]{64}$/u;

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (!buffer.length) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

export function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function sortedUniqueNumbers(values) {
  return [...new Set(values.map(Number))].sort((left, right) => left - right);
}

function sortedUniqueStrings(values) {
  return [...new Set(values.map(String))].sort();
}

function normalizePortablePath(filePath) {
  return filePath.replaceAll('\\', '/');
}

function repoLogicalPath(absolutePath) {
  const relative = normalizePortablePath(path.relative(repoRoot, absolutePath));
  return relative.startsWith('..') ? normalizePortablePath(absolutePath) : relative;
}

function bufferIdentity(buffer) {
  return {
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function textIdentity(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    bytes: buffer.length,
    lines: countLines(text),
    sha256: sha256(buffer),
  };
}

function isSameJson(left, right) {
  return isDeepStrictEqual(JSON.parse(JSON.stringify(left)), JSON.parse(JSON.stringify(right)));
}

export function resolveRuntimePaths(overrides = {}) {
  const envOutput = process.env.GAYAX_E146_OUTPUT_DIR;
  const envServer = process.env.GAYAX_E146_SERVER_ROOT;
  const envClient = process.env.GAYAX_E146_CLIENT_BIN;
  const outputDirectory = path.resolve(
    overrides.outputDirectory ?? envOutput ?? DEFAULT_OUTPUT_DIRECTORY,
  );
  const serverRoot = path.resolve(
    overrides.serverRoot ?? envServer ?? DEFAULT_SERVER_ROOT,
  );
  const clientBinary = path.resolve(
    overrides.clientBinary ?? envClient ?? DEFAULT_CLIENT_BINARY,
  );
  return {
    outputDirectory,
    serverRoot,
    clientBinary,
    zonedDirectory: path.join(serverRoot, 'game', 'newworld', 'zoned'),
  };
}

export function outputEntry(
  target,
  valueOrOptions = undefined,
  maybeLogicalDirectory = OUTPUT_DIRECTORY_RELATIVE,
) {
  let fileName = null;
  let value = target;
  let logicalDirectory = OUTPUT_DIRECTORY_RELATIVE;
  let includePath = false;
  if (ARTIFACT_NAMES.includes(target)) {
    fileName = target;
    value = valueOrOptions;
    logicalDirectory = typeof maybeLogicalDirectory === 'string'
      ? maybeLogicalDirectory
      : OUTPUT_DIRECTORY_RELATIVE;
    includePath = true;
  } else if (
    valueOrOptions
    && typeof valueOrOptions === 'object'
    && !Buffer.isBuffer(valueOrOptions)
  ) {
    fileName = valueOrOptions.fileName ?? valueOrOptions.name ?? null;
    logicalDirectory =
      valueOrOptions.logicalDirectory ?? OUTPUT_DIRECTORY_RELATIVE;
    includePath = Boolean(fileName);
  } else if (typeof valueOrOptions === 'string') {
    logicalDirectory = valueOrOptions;
  }
  const buffer = Buffer.isBuffer(value)
    ? value
    : Buffer.from(String(value ?? ''), 'utf8');
  const identity = {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
  if (!includePath || !fileName) return identity;
  return {
    path: `${logicalDirectory}/${fileName}`,
    ...identity,
  };
}

export function createRecorder() {
  const entries = [];
  const ids = new Set();
  function record(id, passed, observed, expected = undefined, detail = undefined) {
    if (!id || typeof id !== 'string') {
      throw new Error('assertion id must be a non-empty string');
    }
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    const ok = Boolean(passed);
    const entry = {
      id,
      passed: ok,
      observed: observed === undefined ? null : observed,
    };
    if (expected !== undefined) entry.expected = expected;
    if (detail !== undefined) entry.detail = detail;
    entries.push(entry);
    if (!ok) {
      throw new Error(
        `assertion failed: ${id}; observed=${JSON.stringify(observed)}; expected=${JSON.stringify(expected)}`,
      );
    }
    return observed;
  }
  function equal(id, actual, expected, detail = undefined) {
    return record(id, Object.is(actual, expected), actual, expected, detail);
  }
  function deepEqual(id, actual, expected, detail = undefined) {
    return record(
      id,
      isSameJson(actual, expected),
      actual,
      expected,
      detail,
    );
  }
  function approximate(id, actual, expected, tolerance = 1e-7, detail = undefined) {
    const ok = Number.isFinite(Number(actual))
      && Number.isFinite(Number(expected))
      && Math.abs(Number(actual) - Number(expected)) <= tolerance;
    return record(id, ok, actual, expected, detail ?? `tolerance=${tolerance}`);
  }
  function summary() {
    const failed = entries.filter((entry) => !entry.passed).length;
    return {
      total: entries.length,
      passed: entries.length - failed,
      failed,
      uniqueIds: ids.size,
      globallyUnique: ids.size === entries.length,
    };
  }
  return { entries, record, equal, deepEqual, approximate, summary };
}

export function parsePe32(buffer, label = 'client') {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('PE input must be a Buffer');
  if (buffer.length < 0x100) throw new Error(`PE ${label} is too short`);
  if (buffer.toString('ascii', 0, 2) !== 'MZ') {
    throw new Error(`PE ${label} missing MZ signature`);
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (peOffset + 24 > buffer.length) {
    throw new Error(`PE ${label} header offset outside file`);
  }
  if (buffer.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') {
    throw new Error(`PE ${label} missing PE signature`);
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  if (optionalHeader + optionalHeaderSize > buffer.length) {
    throw new Error(`PE ${label} optional header outside file`);
  }
  const magic = buffer.readUInt16LE(optionalHeader);
  const entryPoint = buffer.readUInt32LE(optionalHeader + 16);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTableOffset = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    if (offset + 40 > buffer.length) {
      throw new Error(`PE ${label} section table truncated`);
    }
    const rawSize = buffer.readUInt32LE(offset + 16);
    const rawPointer = buffer.readUInt32LE(offset + 20);
    if (rawPointer + rawSize > buffer.length) {
      throw new Error(`PE ${label} section ${index} raw range outside file`);
    }
    sections.push({
      index,
      name: buffer
        .toString('ascii', offset, offset + 8)
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize,
      rawPointer,
      characteristics: buffer.readUInt32LE(offset + 36),
    });
  }
  function virtualAddressToFileOffset(virtualAddress) {
    const relative = virtualAddress - imageBase;
    if (!Number.isInteger(relative) || relative < 0) {
      throw new Error(`PE ${label} VA ${hex(virtualAddress)} below image base`);
    }
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (
        relative >= section.virtualAddress
        && relative < section.virtualAddress + span
      ) {
        const within = relative - section.virtualAddress;
        if (within < section.rawSize) {
          return section.rawPointer + within;
        }
      }
    }
    throw new Error(`PE ${label} VA ${hex(virtualAddress)} is not file-backed`);
  }
  function sliceVirtual(virtualAddress, size) {
    const offset = virtualAddressToFileOffset(virtualAddress);
    if (offset + size > buffer.length) {
      throw new Error(`PE ${label} VA slice outside file`);
    }
    return buffer.subarray(offset, offset + size);
  }
  function directCallSites(targetVirtualAddress, sectionName = '.text') {
    const section = sections.find((candidate) => candidate.name === sectionName);
    if (!section) throw new Error(`PE ${label} missing ${sectionName}`);
    const sites = [];
    const start = section.rawPointer;
    const end = start + section.rawSize;
    for (let offset = start; offset + 4 < end; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const sourceVa = imageBase + section.virtualAddress + (offset - start);
      const destinationVa = (sourceVa + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destinationVa === (targetVirtualAddress >>> 0)) sites.push(sourceVa);
    }
    return sortedUniqueNumbers(sites);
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
    directCallSites,
  };
}

export function parseElf32(buffer, label = 'elf') {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('ELF input must be a Buffer');
  if (buffer.length < 52) throw new Error(`ELF ${label} is too short`);
  if (buffer.subarray(0, 4).toString('hex') !== '7f454c46') {
    throw new Error(`ELF ${label} missing ELF magic`);
  }
  if (buffer[4] !== 1 || buffer[5] !== 1) {
    throw new Error(`ELF ${label} is not ELF32 little-endian`);
  }
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  if (type !== 2 || machine !== 3) {
    throw new Error(`ELF ${label} is not executable i386`);
  }
  const entry = buffer.readUInt32LE(24);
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
    if (offset + 32 > buffer.length) {
      throw new Error(`ELF ${label} program header truncated`);
    }
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * sectionEntrySize;
    if (offset + 40 > buffer.length) {
      throw new Error(`ELF ${label} section header truncated`);
    }
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      name: '',
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      addressAlignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  if (!sections[sectionNameIndex]) {
    throw new Error(`ELF ${label} missing section-name table`);
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    if (start >= buffer.length) {
      throw new Error(`ELF ${label} section name outside file`);
    }
    const end = buffer.indexOf(0, start);
    section.name = buffer
      .subarray(start, end === -1 ? section.nameTableEnd ?? start + 1 : end)
      .toString('latin1');
  }
  function virtualAddressToFileOffset(virtualAddress) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (
        virtualAddress >= header.virtualAddress
        && virtualAddress < header.virtualAddress + header.fileSize
      ) {
        return header.fileOffset + virtualAddress - header.virtualAddress;
      }
    }
    for (const section of sections) {
      if (
        section.type !== 8
        && virtualAddress >= section.address
        && virtualAddress < section.address + section.size
      ) {
        return section.fileOffset + virtualAddress - section.address;
      }
    }
    throw new Error(`ELF ${label} VA ${hex(virtualAddress)} is not file-backed`);
  }
  function sliceVirtual(virtualAddress, size) {
    const offset = virtualAddressToFileOffset(virtualAddress);
    if (offset + size > buffer.length) {
      throw new Error(`ELF ${label} VA slice outside file`);
    }
    return buffer.subarray(offset, offset + size);
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = symbolSection
    ? sections[symbolSection.link]
    : null;
  const symbols = [];
  const symbolByName = new Map();
  if (symbolSection && stringSection && symbolSection.entrySize > 0) {
    const symbolCount = symbolSection.size / symbolSection.entrySize;
    for (let index = 0; index < symbolCount; index += 1) {
      const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
      const nameOffset = buffer.readUInt32LE(offset);
      if (nameOffset === 0) continue;
      const start = stringSection.fileOffset + nameOffset;
      const end = buffer.indexOf(0, start);
      const name = buffer
        .subarray(start, end === -1 ? buffer.length : end)
        .toString('latin1');
      const symbol = {
        index,
        name,
        value: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        info: buffer[offset + 12],
        type: buffer[offset + 12] & 0x0f,
        binding: buffer[offset + 12] >>> 4,
        sectionIndex: buffer.readUInt16LE(offset + 14),
      };
      symbols.push(symbol);
      if (symbol.size > 0 && !symbolByName.has(name)) {
        symbolByName.set(name, symbol);
      }
    }
  }
  const textSection = sections.find((section) => section.name === '.text');
  function directCallSites(targetVirtualAddress) {
    if (!textSection) throw new Error(`ELF ${label} missing .text`);
    const sites = [];
    const start = textSection.fileOffset;
    const end = start + textSection.size;
    for (let offset = start; offset + 4 < end; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const sourceVa = textSection.address + (offset - start);
      const destinationVa = (sourceVa + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destinationVa === (targetVirtualAddress >>> 0)) sites.push(sourceVa);
    }
    return sortedUniqueNumbers(sites);
  }
  function findContainingSymbol(virtualAddress) {
    let best = null;
    for (const symbol of symbols) {
      if (
        symbol.size > 0
        && virtualAddress >= symbol.value
        && virtualAddress < symbol.value + symbol.size
      ) {
        if (!best || symbol.size < best.size) best = symbol;
      }
    }
    return best;
  }
  return {
    label,
    bytes: buffer.length,
    sha256: sha256(buffer),
    entry,
    programHeaders,
    sections,
    symbols,
    symbolByName,
    symbolCount: symbols.length,
    textSection,
    virtualAddressToFileOffset,
    sliceVirtual,
    directCallSites,
    findContainingSymbol,
  };
}

export function parseSelectorZones(buffer) {
  const text = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/u, '');
  const lines = text.split(/\r?\n/u);
  const records = [];
  let cursor = 0;
  const typeBits = new Map([
    [0, 0],
    [1, 2],
    [2, 6],
    [3, 4],
  ]);
  while (cursor < lines.length) {
    if (!lines[cursor].trim()) {
      cursor += 1;
      continue;
    }
    const idLine = lines[cursor];
    if (!/^#\d+$/u.test(idLine)) {
      throw new Error(`selector zones invalid id line at line ${cursor + 1}`);
    }
    const id = Number(idLine.slice(1));
    const name = (lines[cursor + 1] ?? '').trim();
    const flagLine = (lines[cursor + 2] ?? '').trim();
    const typeLine = (lines[cursor + 3] ?? '').trim();
    const rectangleLine = (lines[cursor + 4] ?? '').trim();
    const gridLine = (lines[cursor + 5] ?? '').trim();
    const [xMin, yMin] = rectangleLine.split(/\s+/u).map(Number);
    const [width, height] = gridLine.split(/\s+/u).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (
      !Number.isInteger(id)
      || !Number.isInteger(xMin)
      || !Number.isInteger(yMin)
      || !Number.isInteger(width)
      || !Number.isInteger(height)
      || !Number.isInteger(type)
      || !typeBits.has(type)
      || !/^[01] [01]$/u.test(flagLine)
    ) {
      throw new Error(`selector zones row ${records.length} parse failure`);
    }
    const runtimeFlags = (
      (flagLine[0] === '1' ? 1 : 0)
      | typeBits.get(type)
      | (flagLine[2] === '1' ? 8 : 0)
    );
    records.push({
      order: records.length,
      recordOrderOneBased: records.length + 1,
      id,
      name,
      flagLine,
      typeLine,
      type,
      runtimeFlags,
      passBit1: (runtimeFlags & 2) !== 0,
      passBit2: (runtimeFlags & 4) !== 0,
      selectorEligible: (runtimeFlags & 2) !== 0,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      grid: gridLine.split(/\s+/u).map(Number),
    });
    cursor += 6;
  }
  return records;
}

export function resolveSelectorChunk(records, chunkX, chunkY) {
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

export function boundsToSelectorRect(bounds) {
  const xMin = bounds.minX / 500 + 1000;
  const yMin = bounds.minY / 500 + 1000;
  const width = bounds.width / 500;
  const height = bounds.height / 500;
  return {
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
  };
}

export function resolveOriginalSplitZoneId({
  currentZoneId,
  x,
  y,
  rows,
}) {
  const current = Number(currentZoneId);
  const roundedCurrent = Number.isInteger(current) ? current : 0;
  const combined = roundedCurrent % 100 > 89;
  if (!combined) {
    return {
      resultZoneId: roundedCurrent,
      matchedCandidateId: null,
      fallback: true,
      combinedCurrent: false,
      candidates: [],
    };
  }
  const floor = Math.trunc(roundedCurrent / 100) * 100;
  const candidates = [...rows]
    .filter((row) => {
      const candidate = Number(row.ZoneID);
      return candidate >= floor && candidate < roundedCurrent;
    })
    .sort((left, right) => Number(left.ZoneID) - Number(right.ZoneID));
  const checks = [];
  for (const row of candidates) {
    const candidate = Number(row.ZoneID);
    const inBounds = (
      x >= row.x_min
      && x <= row.x_max
      && y >= row.y_min
      && y <= row.y_max
    );
    checks.push({
      zoneId: candidate,
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
      inBounds,
    });
    if (inBounds) {
      return {
        resultZoneId: candidate,
        matchedCandidateId: candidate,
        fallback: false,
        combinedCurrent: true,
        candidates: checks,
      };
    }
  }
  return {
    resultZoneId: roundedCurrent,
    matchedCandidateId: null,
    fallback: true,
    combinedCurrent: true,
    candidates: checks,
  };
}

export function resolveActive17SplitZoneId({
  currentZoneId,
  x,
  y,
  rows,
  activeZoneIds,
}) {
  const current = Number(currentZoneId);
  const roundedCurrent = Number.isInteger(current) ? current : 0;
  const activeSet = new Set(activeZoneIds.map(Number));
  const combined = roundedCurrent % 100 > 89;
  if (!combined) {
    return {
      resultZoneId: roundedCurrent,
      matchedCandidateId: null,
      fallback: true,
      combinedCurrent: false,
      candidates: [],
    };
  }
  const floor = Math.trunc(roundedCurrent / 100) * 100;
  const candidates = [...rows]
    .filter((row) => {
      const candidate = Number(row.zoneId);
      return (
        activeSet.has(candidate)
        && candidate >= floor
        && candidate < roundedCurrent
      );
    })
    .sort((left, right) => Number(left.zoneId) - Number(right.zoneId));
  const checks = [];
  for (const row of candidates) {
    const candidate = Number(row.zoneId);
    const { bounds } = row;
    const inBounds = (
      x >= bounds.minX
      && x <= bounds.maxX
      && y >= bounds.minY
      && y <= bounds.maxY
    );
    checks.push({
      zoneId: candidate,
      minX: bounds.minX,
      minY: bounds.minY,
      maxX: bounds.maxX,
      maxY: bounds.maxY,
      inBounds,
    });
    if (inBounds) {
      return {
        resultZoneId: candidate,
        matchedCandidateId: candidate,
        fallback: false,
        combinedCurrent: true,
        candidates: checks,
      };
    }
  }
  return {
    resultZoneId: roundedCurrent,
    matchedCandidateId: null,
    fallback: true,
    combinedCurrent: true,
    candidates: checks,
  };
}

const u16 = (value) => Number(value) & 0xffff;

export function createLoaderSlot(overrides = {}) {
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

export function createLoaderState(overrides = {}) {
  return {
    slots: Array.from({ length: 64 }, () => createLoaderSlot()),
    mode: 0,
    ff70: 100,
    ff74: 0,
    ff78: 0,
    ff7c: 0,
    ff84: 0,
    ff88: 0,
    ff8c: 0,
    ff5e00: 0,
    ff9c: [],
    ffa0: [],
    otherCachesCleared: false,
    hookFUN00586020: null,
    hookFUN00579fc0: null,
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

export function releaseLoaderSlot(
  state,
  slotIndex,
  { param = 0, actionLog = [] } = {},
) {
  const index = Number(slotIndex);
  if (!Number.isInteger(index) || index < 0 || index >= 64) {
    throw new RangeError(`loader slot index out of range: ${slotIndex}`);
  }
  const pendingBefore = state.ff9c.map((entry) => ({ ...entry }));
  const moved = pendingBefore.filter(
    (entry) => u16(entry.slotIndex) === u16(index),
  );
  const retained = pendingBefore.filter(
    (entry) => u16(entry.slotIndex) !== u16(index),
  );
  state.ff9c = retained;
  state.ffa0.push(...moved.map((entry) => ({ ...entry })));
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
    movedNodeIds: moved.map((entry) => entry.id),
    remainingPending: retained.map((entry) => ({ ...entry })),
    ready: state.ffa0.map((entry) => ({ ...entry })),
    freed,
    preservedCoordinates: { x: slot.x, y: slot.y },
  };
}

export function clearAllLoaderSlots(state, { actionLog = [] } = {}) {
  const movedNodeIds = [];
  for (let slotIndex = 0; slotIndex < 64; slotIndex += 1) {
    movedNodeIds.push(
      ...releaseLoaderSlot(state, slotIndex, { param: 0, actionLog })
        .movedNodeIds,
    );
  }
  state.otherCachesCleared = true;
  state.hookFUN00586020 = 'called-after-64-slot-clear';
  return {
    cleanedSlotCount: 64,
    movedNodeIds,
    remainingPending: state.ff9c.map((entry) => ({ ...entry })),
    ready: state.ffa0.map((entry) => ({ ...entry })),
    otherCachesCleared: state.otherCachesCleared,
    postHook: state.hookFUN00586020,
    coordinatesPreserved: state.slots.every(
      (slot, index) => slot.x === 100 + index && slot.y === 200 + index,
    ),
  };
}

export function selectLoaderSlot(
  state,
  targetX,
  targetY,
  { actionLog = [] } = {},
) {
  for (let index = 0; index < 64; index += 1) {
    if (state.slots[index].pointer === 0) {
      return {
        index,
        reason: 'first-empty-slot-immediate-return',
        disposition: 'first-empty-no-release',
        initialMaxDistance: null,
        selectedDistance: null,
        skippedActiveIndices: [],
        pointerBefore: 0,
        pointerAfter: 0,
      };
    }
  }
  const distance = (slot) =>
    (slot.x - targetX) ** 2 + (slot.y - targetY) ** 2;
  const initialMaxDistance = distance(state.slots[0]);
  let selectedIndex = 0;
  let selectedDistance = initialMaxDistance;
  const skippedActiveIndices = [];
  for (let index = 0; index < 64; index += 1) {
    if (state.slots[index].active === 1) {
      skippedActiveIndices.push(index);
      continue;
    }
    const candidateDistance = distance(state.slots[index]);
    if (candidateDistance > selectedDistance) {
      selectedIndex = index;
      selectedDistance = candidateDistance;
    }
  }
  const selectedSlot = state.slots[selectedIndex];
  const pointerBefore = selectedSlot.pointer;
  let disposition = 'selected-pointer-zero';
  if (selectedSlot.pointer !== 0) {
    if (selectedSlot.x === 0) {
      selectedSlot.mainObject = null;
      selectedSlot.pointer = 0;
      disposition = 'direct-release-main-object-when-x-is-zero';
    } else {
      releaseLoaderSlot(state, selectedIndex, { actionLog });
      disposition = 'release-through-FUN_0057dde0-when-x-is-nonzero';
    }
  }
  return {
    index: selectedIndex,
    reason: 'farthest-inactive-slot-with-slot0-baseline',
    disposition,
    initialMaxDistance,
    selectedDistance,
    skippedActiveIndices,
    pointerBefore,
    pointerAfter: selectedSlot.pointer,
  };
}

export function applyB010NeighborSelection(
  state,
  {
    x,
    y,
    resolveZone,
    actionLog = [],
    neighborOffsets = NEIGHBOR_OFFSETS,
  },
) {
  const targetX = u16(x);
  const targetY = u16(y);
  const firstPassActive = Array(64).fill(0);
  for (const [dx, dy] of neighborOffsets) {
    const neighborX = u16(targetX + dx);
    const neighborY = u16(targetY + dy);
    for (let index = 0; index < 64; index += 1) {
      const slot = state.slots[index];
      if (
        slot.pointer !== 0
        && slot.x === neighborX
        && slot.y === neighborY
      ) {
        firstPassActive[index] = 1;
      }
    }
  }
  for (let index = 0; index < 64; index += 1) {
    state.slots[index].active = firstPassActive[index];
  }
  const resolverCalls = [];
  for (let offsetIndex = 0; offsetIndex < neighborOffsets.length; offsetIndex += 1) {
    const [dx, dy] = neighborOffsets[offsetIndex];
    const neighborX = u16(targetX + dx);
    const neighborY = u16(targetY + dy);
    const coordinateMatches = [];
    for (let index = 0; index < 64; index += 1) {
      const slot = state.slots[index];
      if (slot.x === neighborX && slot.y === neighborY) {
        coordinateMatches.push(index);
      }
    }
    const boundMatch = coordinateMatches.find(
      (index) => state.slots[index].pointer !== 0,
    );
    if (boundMatch !== undefined) {
      resolverCalls.push({
        offsetIndex,
        target: [neighborX, neighborY],
        resolverCalled: false,
        reason: 'blocked-by-existing-bound-slot',
        slotIndex: boundMatch,
      });
      continue;
    }
    const zoneId = resolveZone(neighborX, neighborY);
    resolverCalls.push({
      offsetIndex,
      target: [neighborX, neighborY],
      resolverCalled: true,
      reason: 'no-bound-slot-at-coordinate',
      zoneId,
    });
    if (zoneId === 0) continue;
    const reusableIndex = coordinateMatches.find(
      (index) => state.slots[index].pointer === 0,
    );
    let slotIndex;
    let mode;
    let coordinateWrite;
    if (reusableIndex !== undefined) {
      slotIndex = reusableIndex;
      mode = 'reuse-pointer-zero-coordinate-slot';
      coordinateWrite = false;
      state.slots[slotIndex].active = 1;
    } else {
      const selection = selectLoaderSlot(
        state,
        neighborX,
        neighborY,
        { actionLog },
      );
      slotIndex = selection.index;
      mode = 'select-slot-write-coordinates-active';
      coordinateWrite = true;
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
      hitMode: mode,
      coordinateWritePerformed: coordinateWrite,
      pointerWritten: false,
      pointerAfter: state.slots[slotIndex].pointer,
      ff74: state.ff74,
      ff78: state.ff78,
      ff7c: state.ff7c,
      resolverCalls,
      firstPassActiveIndices: firstPassActive
        .map((value, index) => (value ? index : -1))
        .filter((index) => index >= 0),
    };
  }
  const preservePendingStreaming = (
    state.mode === 2 && state.ff9c.length > 0
  );
  if (!preservePendingStreaming) {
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
    pointerWritten: false,
    pointerAfter: null,
    ff74: state.ff74,
    ff78: state.ff78,
    ff7c: state.ff7c,
    mode: state.mode,
    preservePendingStreaming,
    finalActiveRewritePerformed: !preservePendingStreaming,
    resolverCalls,
    firstPassActiveIndices: firstPassActive
      .map((value, index) => (value ? index : -1))
      .filter((index) => index >= 0),
  };
}

export function applyB520State2(
  state,
  {
    source = 'disk',
    heightAvailable = true,
    widthAvailable = true,
    fieldAvailable = true,
    packageHandleNull = false,
  } = {},
) {
  const heightResult = source === 'disk' && !heightAvailable ? 0 : 1;
  const widthResult = source === 'disk' && !widthAvailable ? 0 : 1;
  const fieldResult = source === 'disk' && !fieldAvailable ? 0 : 1;
  state.plus74ae = fieldResult;
  state.ff78 = 3;
  const boundSlot = state.slots[state.ff74] ?? null;
  if (boundSlot) {
    boundSlot.mainObject = `main-object-slot-${state.ff74}`;
    boundSlot.pointer = 1;
  }
  return {
    heightResult,
    widthResult,
    fieldResult,
    heightAndWidthResultsIgnored: true,
    fieldWrittenTo74ae: fieldResult,
    bindingAttempted: true,
    boundSlotIndex: boundSlot ? state.ff74 : null,
    bindingDeferredToFD30AndB520: true,
    packageNullHandleUnchecked: source === 'package' && packageHandleNull,
    finalState: state.ff78,
  };
}

export function applyB9A0State3(
  state,
  { zoneId = state.zoneId, tinfoAvailable = true, tinfoByte = 5 } = {},
) {
  if (zoneId % 100 === 99) {
    state.ff78 = 4;
    return {
      zoneId,
      skippedByModulo99: true,
      tinfoReadAttempted: false,
      tinfoMissing: false,
      preservedPlus2112: state.plus2112,
      finalState: state.ff78,
    };
  }
  if (tinfoAvailable) state.plus2112 = tinfoByte;
  state.ff78 = 4;
  return {
    zoneId,
    skippedByModulo99: false,
    tinfoReadAttempted: true,
    tinfoMissing: !tinfoAvailable,
    preservedPlus2112: state.plus2112,
    finalState: state.ff78,
  };
}

export function isGrassFilteredByte(value) {
  return value > 0x7f && (value & 0x3f) < 0x14;
}

export function applyBd70State4(
  state,
  {
    globalGrassCount = 1,
    grassAvailable = true,
    grassBytes = [0x00, 0x7f, 0x80, 0x93, 0x94, 0xbf, 0xc0],
  } = {},
) {
  if (globalGrassCount < 1) {
    state.ff78 = 5;
    return {
      globalGrassCount,
      grassReadAttempted: false,
      grassMissing: false,
      plus32a0: state.plus32a0,
      plus32a4: state.plus32a4,
      plus32a4ExplicitlyCleared: false,
      filteredIndexes: [],
      finalState: state.ff78,
    };
  }
  if (!grassAvailable) {
    state.plus32a0 = 0;
    state.ff78 = 5;
    return {
      globalGrassCount,
      grassReadAttempted: true,
      grassMissing: true,
      plus32a0: 0,
      plus32a4: state.plus32a4,
      plus32a4ExplicitlyCleared: false,
      filteredIndexes: [],
      finalState: state.ff78,
    };
  }
  const filteredIndexes = grassBytes
    .map((value, index) => (isGrassFilteredByte(value) ? index : -1))
    .filter((index) => index >= 0);
  state.plus32a0 = filteredIndexes.length;
  state.plus32a4 = 'grass-allocation';
  state.ff78 = 5;
  return {
    globalGrassCount,
    grassReadAttempted: true,
    grassMissing: false,
    plus32a0: state.plus32a0,
    plus32a4: state.plus32a4,
    plus32a4ExplicitlyCleared: false,
    filteredIndexes,
    filteredBytes: filteredIndexes.map((index) => grassBytes[index]),
    finalState: state.ff78,
  };
}

export function runA0E0LoaderEntry(
  inputState,
  {
    oldZoneId = inputState.zoneId,
    newZoneId = 599,
    param2 = 0,
    oldZoneRoutable = true,
    nifPointer = 'current-zone-nif',
  } = {},
) {
  const state = inputState;
  state.ff84 = 1000;
  state.ff88 = 1000;
  state.ff8c = 1000;
  state.ffa0.push(...state.ff9c.map((entry) => ({ ...entry })));
  state.ff9c = [];
  state.ff78 = 0;
  state.ff70 = 100;
  state.ff7c = 0;
  const crossesHundred = (
    Math.trunc(Number(oldZoneId) / 100)
    !== Math.trunc(Number(newZoneId) / 100)
  );
  const shouldClear = param2 === 0 || crossesHundred || !oldZoneRoutable;
  const actionLog = [];
  const cleanup = shouldClear
    ? clearAllLoaderSlots(state, { actionLog })
    : null;
  if (nifPointer === null) {
    return {
      returnValue: 0,
      earlyReturnOnNullCurrentZoneNif: true,
      mode: state.mode,
      state: state.ff78,
      ff70: state.ff70,
      ff7c: state.ff7c,
      cleanupPerformed: shouldClear,
      cleanup,
      hookFUN00579fc0: null,
      pending: state.ff9c.map((entry) => ({ ...entry })),
      ready: state.ffa0.map((entry) => ({ ...entry })),
    };
  }
  state.ff78 = 7;
  state.mode = 1;
  state.ff7c = 0;
  state.hookFUN00579fc0 = 'called-after-state7';
  return {
    returnValue: 1,
    earlyReturnOnNullCurrentZoneNif: false,
    mode: state.mode,
    state: state.ff78,
    ff70: state.ff70,
    ff7c: state.ff7c,
    cleanupPerformed: shouldClear,
    cleanup,
    hookFUN00579fc0: state.hookFUN00579fc0,
    pending: state.ff9c.map((entry) => ({ ...entry })),
    ready: state.ffa0.map((entry) => ({ ...entry })),
  };
}

export function advanceAc10LoaderFrame(
  state,
  {
    x,
    y,
    timestamp,
    resolveZone = () => 0,
    currentZoneRoutable = true,
    positionBias = 10_000_000,
    chunkScale = 0.0001,
    state6Mode2Threshold = 0.05,
    state2Mode2Threshold = 0.1,
    resources = {},
  } = {},
) {
  if (state.mode === 0) {
    return {
      returnValue: 0,
      outcome: 'blocked-mode-zero',
      blocked: true,
      timestampUpdated: false,
      state: state.ff78,
      resolverCalls: [],
      resourceTraces: [],
    };
  }
  if (!currentZoneRoutable) {
    return {
      returnValue: 0,
      outcome: 'blocked-current-zone-unroutable',
      blocked: true,
      timestampUpdated: false,
      state: state.ff78,
      resolverCalls: [],
      resourceTraces: [],
    };
  }
  if (state.mode === 2) {
    const threshold = state.ff78 === 6
      ? state6Mode2Threshold
      : state2Mode2Threshold;
    if (timestamp - state.lastTimestamp < threshold) {
      return {
        returnValue: 0,
        outcome: 'blocked-mode-two-time-gate',
        blocked: true,
        threshold,
        timestampUpdated: false,
        state: state.ff78,
        resolverCalls: [],
        resourceTraces: [],
      };
    }
  }
  state.lastTimestamp = timestamp;
  const chunkX = u16(Math.trunc((x + positionBias) * chunkScale));
  const chunkY = u16(Math.trunc((y + positionBias) * chunkScale));
  const matchedSlot = state.slots.findIndex(
    (slot) => slot.pointer !== 0 && slot.x === chunkX && slot.y === chunkY,
  );
  const slotChange = state.ff70 !== matchedSlot;
  let resolvedCurrentZone = null;
  const resolverCalls = [];
  if (slotChange) {
    resolvedCurrentZone = resolveZone(chunkX, chunkY);
    resolverCalls.push({
      source: 'current-slot-change',
      chunk: [chunkX, chunkY],
      zoneId: resolvedCurrentZone,
    });
    if (resolvedCurrentZone !== 0) state.ff5e00 = resolvedCurrentZone;
    state.ff70 = matchedSlot;
    state.dirty = true;
    if (state.ff78 === 6 || state.ff78 === 7) state.ff78 = 0;
  }
  const stateBeforeStep = state.ff78;
  const resourceTraces = [];
  let returnValue = 1;
  let outcome = 'state-progressed';
  let pendingConsumed = false;
  if (state.ff78 === 0) {
    const b010 = applyB010NeighborSelection(
      state,
      { x: chunkX, y: chunkY, resolveZone },
    );
    resolverCalls.push(
      ...b010.resolverCalls.map((entry) => ({
        source: 'b010-neighbor-scan',
        ...entry,
      })),
    );
    if (state.ff78 !== 1) {
      state.ff78 = state.ff9c.length > 0 ? 6 : 7;
    }
    outcome = state.ff78 === 1
      ? 'b010-hit-to-state-1'
      : state.ff78 === 6
        ? 'b010-miss-with-pending-to-state-6'
        : 'b010-miss-without-pending-to-state-7';
  } else if (state.ff78 === 1) {
    state.ff78 = 2;
    outcome = 'state-1-to-2';
  } else if (state.ff78 === 2) {
    resourceTraces.push(applyB520State2(state, resources.b520));
    outcome = 'state-2-b520-to-3';
  } else if (state.ff78 === 3) {
    resourceTraces.push(applyB9A0State3(state, resources.b9a0));
    outcome = 'state-3-b9a0-to-4';
  } else if (state.ff78 === 4) {
    resourceTraces.push(applyBd70State4(state, resources.bd70));
    outcome = 'state-4-bd70-to-5';
  } else if (state.ff78 === 5) {
    state.ff78 = 0;
    outcome = 'state-5-to-0';
  } else if (state.ff78 === 6) {
    const b010 = applyB010NeighborSelection(
      state,
      { x: chunkX, y: chunkY, resolveZone },
    );
    resolverCalls.push(
      ...b010.resolverCalls.map((entry) => ({
        source: 'state6-b010-neighbor-scan',
        ...entry,
      })),
    );
    if (state.ff78 !== 6) {
      returnValue = 0;
      outcome = 'state-6-b010-hit-zero-no-pending-consume';
    } else if (state.ff9c.length === 0) {
      returnValue = 0;
      outcome = 'state-6-empty-pending-defensive-zero';
    } else {
      state.ff9c.shift();
      pendingConsumed = true;
      if (state.ff9c.length === 0) {
        state.ff78 = 0;
        outcome = 'state-6-drained-final-pending-to-zero';
      } else {
        outcome = 'state-6-drained-one-pending-kept-six';
      }
    }
  } else if (state.ff78 === 7) {
    outcome = 'state-7-held';
  }
  return {
    returnValue,
    outcome,
    blocked: false,
    timestampUpdated: true,
    chunk: [chunkX, chunkY],
    matchedSlot,
    slotChange,
    currentZoneUpdatedTo: resolvedCurrentZone === 0
      ? null
      : resolvedCurrentZone,
    stateBeforeStep,
    state: state.ff78,
    pendingConsumed,
    pendingIds: state.ff9c.map((entry) => entry.id),
    resolverCalls,
    resourceTraces,
    dirty: state.dirty,
  };
}

export function createTinfoFixtureState(overrides = {}) {
  return {
    hasTinfo: false,
    tiXres: 0,
    tiYres: 0,
    tmPointerId: null,
    tmAllocatedRows: 0,
    tmFreed: null,
    tmFreedAllocatedRows: null,
    outerRowsPresent: null,
    rowRaw: null,
    fileOpen: false,
    leaks: [],
    hazards: [],
    ...overrides,
  };
}

function cloneTinfoState(state) {
  return {
    ...state,
    rowRaw: state.rowRaw ? [...state.rowRaw] : null,
    leaks: [...state.leaks],
    hazards: [...state.hazards],
  };
}

export function simulateTinfoLoad(
  state,
  {
    outcome,
    width = 4,
    height = 3,
    rawRows,
    newTmPointerId = 'tm-next',
    fileFd = 'file-next',
    rowFailureIndex = 1,
  },
) {
  if (!['success', 'fopen', 'outer-calloc', 'row-calloc', 'short-read'].includes(outcome)) {
    throw new Error(`unsupported tinfo load outcome: ${outcome}`);
  }
  const previousTm = state.tmPointerId;
  const previousHasTinfo = state.hasTinfo;
  if (outcome === 'fopen') {
    state.fileOpen = false;
    state.hazards.push('stale-has-tinfo-and-dangling-tm-if-previous-load-was-freed');
    return {
      outcome,
      returning: 'NULL',
      dimensionsUpdated: false,
      fileOpen: false,
      tmPointerChanged: false,
      hasTinfoChanged: false,
      state: cloneTinfoState(state),
    };
  }
  state.tiXres = width;
  state.tiYres = height;
  if (outcome === 'outer-calloc') {
    if (previousTm) {
      state.hazards.push('previous-tm-pointer-replaced-with-null');
      state.leaks.push(`lost-previous-tm:${previousTm}`);
    }
    state.tmPointerId = null;
    state.tmAllocatedRows = 0;
    state.tmFreed = null;
    state.tmFreedAllocatedRows = null;
    state.outerRowsPresent = null;
    state.rowRaw = null;
    state.fileOpen = true;
    state.hazards.push('null-tm-with-has-tinfo-one');
    return {
      outcome,
      returning: 'NULL',
      dimensionsUpdated: true,
      fileOpen: true,
      fileDescriptorLeaked: fileFd,
      tmPointerChanged: true,
      hasTinfoChanged: false,
      allocationUnwind: false,
      state: cloneTinfoState(state),
    };
  }
  if (previousTm) {
    if (state.tmFreed === true) {
      state.leaks.push(`dangling-previous-tm-still-referenced:${previousTm}`);
    } else if (previousHasTinfo) {
      state.leaks.push(`overwritten-live-tm:${previousTm}`);
    }
  }
  state.tmPointerId = newTmPointerId;
  state.tmFreed = false;
  state.tmFreedAllocatedRows = null;
  state.fileOpen = true;
  if (outcome === 'row-calloc') {
    const allocated = Math.max(0, Math.min(height - 1, rowFailureIndex));
    state.tmAllocatedRows = allocated;
    state.outerRowsPresent = height;
    state.rowRaw = Array.from({ length: width }, () => 0);
    state.hazards.push('partial-row-allocation-retained');
    return {
      outcome,
      returning: 'NULL',
      dimensionsUpdated: true,
      fileOpen: true,
      fileDescriptorLeaked: fileFd,
      tmPointerChanged: true,
      hasTinfoChanged: false,
      allocationUnwind: false,
      allocatedRows: allocated,
      state: cloneTinfoState(state),
    };
  }
  if (outcome === 'short-read') {
    state.tmAllocatedRows = height;
    state.outerRowsPresent = height;
    state.rowRaw = Array.from({ length: width }, () => 0);
    state.hazards.push('short-read-terminates-with-open-file-and-new-tm');
    return {
      outcome,
      returning: 'NULL',
      dimensionsUpdated: true,
      fileOpen: true,
      fileDescriptorLeaked: fileFd,
      tmPointerChanged: true,
      hasTinfoChanged: false,
      allocationUnwind: false,
      allocatedRows: height,
      state: cloneTinfoState(state),
    };
  }
  state.fileOpen = false;
  state.tmAllocatedRows = height;
  state.outerRowsPresent = height;
  state.rowRaw = rawRows ?? [5, 6, 7, 8];
  state.hasTinfo = true;
  return {
    outcome,
    returning: 'tm-pointer',
    dimensionsUpdated: true,
    fileOpen: false,
    fileDescriptorLeaked: null,
    tmPointerChanged: true,
    hasTinfoChanged: !previousHasTinfo,
    allocationUnwind: false,
    allocatedRows: height,
    state: cloneTinfoState(state),
  };
}

export function simulateTinfoFree(state) {
  if (!state.hasTinfo) {
    return {
      called: true,
      earlyReturn: true,
      freedRows: 0,
      freedOuter: false,
      clearedHasTinfo: false,
      clearedTmPointer: false,
      clearedDimensions: false,
      state: cloneTinfoState(state),
    };
  }
  if (state.tmFreed === true) {
    state.hazards.push('repeated-free-and-double-free-re-entry');
  }
  if (state.tmPointerId === null) {
    state.hazards.push('null-tm-dereference-at-free-loop');
  }
  const rows = state.tmAllocatedRows;
  state.tmFreed = true;
  state.tmFreedAllocatedRows = rows;
  state.outerRowsPresent = null;
  state.rowRaw = null;
  return {
    called: true,
    earlyReturn: false,
    freedRows: rows,
    freedOuter: state.tmPointerId !== null,
    clearedHasTinfo: false,
    clearedTmPointer: false,
    clearedDimensions: false,
    state: cloneTinfoState(state),
  };
}

export function encodeZoneStatusNibbles(statuses) {
  if (!Array.isArray(statuses) || statuses.length !== 600) {
    throw new RangeError('zone status array must have 600 slots');
  }
  const packed = Buffer.alloc(300);
  for (let zoneId = 0; zoneId < 600; zoneId += 1) {
    const value = Number(statuses[zoneId]) & 0x0f;
    if (zoneId % 2 === 0) packed[zoneId >> 1] |= value;
    else packed[zoneId >> 1] |= value << 4;
  }
  return packed;
}

export function decodeZoneStatusNibbles(packed) {
  if (!Buffer.isBuffer(packed) || packed.length !== 300) {
    throw new RangeError('packed zone status must be a 300-byte Buffer');
  }
  const statuses = new Array(600);
  for (let zoneId = 0; zoneId < 600; zoneId += 1) {
    const byte = packed[zoneId >> 1];
    statuses[zoneId] = zoneId % 2 === 0 ? byte & 0x0f : byte >>> 4;
  }
  return statuses;
}

export function resetGamedZoneStatus({ currentZoneId, assignedValue = 1 }) {
  const valid = Number.isInteger(currentZoneId)
    && currentZoneId >= 0
    && currentZoneId < 600;
  const statuses = new Array(600).fill(0);
  if (valid) statuses[currentZoneId] = assignedValue & 0xff;
  return {
    accepted: valid,
    slotCount: 600,
    byteSize: 600,
    currentZoneId,
    assignedValue: assignedValue & 0xff,
    zeroCount: statuses.filter((value) => value === 0).length,
    nonzeroZoneIds: statuses
      .map((value, zoneId) => (value !== 0 ? zoneId : -1))
      .filter((zoneId) => zoneId >= 0),
    statuses,
  };
}

export function applyGamedZoneStatusUpdate({
  statuses,
  dirty = false,
  zoneId,
  incomingStatus,
}) {
  if (!Number.isInteger(zoneId) || zoneId < 0 || zoneId >= 600) {
    return {
      accepted: false,
      code: 'ZONE_OUT_OF_RANGE',
      validRange: [0, 599],
      zoneId,
      statuses,
      dirty,
    };
  }
  const oldStoredByte = statuses[zoneId] & 0xff;
  const incomingStatusU16 = Number(incomingStatus) & 0xffff;
  const incomingLowByte = incomingStatusU16 & 0xff;
  const changed = oldStoredByte !== incomingStatusU16;
  let nextDirty = dirty;
  let nextStatuses = statuses;
  let deleteCharsInZone = false;
  if (changed) {
    nextStatuses = [...statuses];
    nextStatuses[zoneId] = incomingLowByte;
    nextDirty = true;
    deleteCharsInZone = (
      (oldStoredByte === 0) !== (incomingStatusU16 === 0)
    );
  }
  const deliverServerAttribute = (
    oldStoredByte === 0 && incomingStatusU16 === 1
  );
  return {
    accepted: true,
    zoneId,
    oldStoredByte,
    incomingStatusU16,
    incomingLowByte,
    changed,
    dirtySet: changed,
    storedByte: changed ? incomingLowByte : oldStoredByte,
    deleteCharsInZone,
    deliverServerAttribute,
    statuses: nextStatuses,
    dirty: nextDirty,
  };
}

export function runGamedTickUpdate({
  statuses,
  dirty = true,
}) {
  const dirtyBefore = Boolean(dirty);
  if (!dirtyBefore) {
    return {
      statusSlotCount: 600,
      dirtyGatePassed: false,
      packedByteLength: null,
      packedBytesHex: null,
      packedFirstByteHex: null,
      packedLastByteHex: null,
      emittedStatusCount: 0,
      emittedEntries: [],
      emittedOnlyNonzero: null,
      dirtyBefore: false,
      dirtyAfter: false,
      dirtyCleared: false,
      reportQueued: false,
      reportOpcodeHex: null,
      reportPayloadEntryCount: 0,
    };
  }
  const packed = encodeZoneStatusNibbles(statuses);
  const decoded = decodeZoneStatusNibbles(packed);
  const emittedEntries = decoded
    .map((storedStatus, zoneId) => ({ zoneId, storedStatus }))
    .filter((entry) => entry.storedStatus !== 0);
  const reportQueued = emittedEntries.length > 0;
  return {
    statusSlotCount: 600,
    dirtyGatePassed: true,
    packedByteLength: 300,
    packedBytesHex: packed.toString('hex'),
    packedFirstByteHex: packed.subarray(0, 1).toString('hex'),
    packedLastByteHex: packed.subarray(-1).toString('hex'),
    emittedStatusCount: emittedEntries.length,
    emittedEntries,
    emittedOnlyNonzero: decoded.every(
      (value, zoneId) => value === 0 || emittedEntries.some(
        (entry) => entry.zoneId === zoneId,
      ),
    ),
    dirtyBefore: true,
    dirtyAfter: false,
    dirtyCleared: true,
    reportQueued,
    reportOpcodeHex: reportQueued ? '0xa002' : null,
    reportPayloadEntryCount: reportQueued ? emittedEntries.length : 0,
  };
}

export function advanceGamedHeartbeat({
  statuses,
  dirty = true,
  pulse = 0,
}) {
  const heartbeatPulse = Number(pulse);
  const heartbeatPulseModulus = EXPECTED_SYSTEM_PROFILE.heartbeatPulseModulus;
  const tickInvoked = heartbeatPulse % heartbeatPulseModulus === 0;
  if (!tickInvoked) {
    const dirtyBefore = Boolean(dirty);
    return {
      heartbeatPulse,
      heartbeatPulseModulus,
      tickInvoked: false,
      statusSlotCount: 600,
      dirtyGatePassed: false,
      packedByteLength: null,
      packedBytesHex: null,
      packedFirstByteHex: null,
      packedLastByteHex: null,
      emittedStatusCount: 0,
      emittedEntries: [],
      emittedOnlyNonzero: null,
      dirtyBefore,
      dirtyAfter: dirtyBefore,
      dirtyCleared: false,
      reportDue: false,
      reportSent: false,
      reportOpcodeHex: null,
      reportPayloadEntryCount: 0,
    };
  }
  const tickResult = runGamedTickUpdate({ statuses, dirty });
  return {
    heartbeatPulse,
    heartbeatPulseModulus,
    tickInvoked: true,
    statusSlotCount: tickResult.statusSlotCount,
    dirtyGatePassed: tickResult.dirtyGatePassed,
    packedByteLength: tickResult.packedByteLength,
    packedBytesHex: tickResult.packedBytesHex,
    packedFirstByteHex: tickResult.packedFirstByteHex,
    packedLastByteHex: tickResult.packedLastByteHex,
    emittedStatusCount: tickResult.emittedStatusCount,
    emittedEntries: tickResult.emittedEntries,
    emittedOnlyNonzero: tickResult.emittedOnlyNonzero,
    dirtyBefore: tickResult.dirtyBefore,
    dirtyAfter: tickResult.dirtyAfter,
    dirtyCleared: tickResult.dirtyCleared,
    reportDue: true,
    reportSent: tickResult.reportQueued,
    reportOpcodeHex: tickResult.reportOpcodeHex,
    reportPayloadEntryCount: tickResult.reportPayloadEntryCount,
  };
}

export function simulateTravelTransaction({
  guardsPass = true,
  validation = { ok: true, code: 'OK', to: { id: '299' }, direction: {} },
  destinationRuntimeExists = true,
  ticketEvaluation = {
    ok: true,
    consumes: false,
    code: 'TRAVEL_TICKET_NOT_REQUIRED',
  },
  initialRuntime = '199',
  destinationRuntime = '299',
  initialPosition = { x: 10, y: 20 },
  arrival = { x: 100, y: 200 },
  persistSucceeds = true,
  consumeMode = 'normal',
  teleportSucceeds = true,
  safepointEligible = false,
  initialTicketQuantity = 3,
} = {}) {
  const trace = [];
  let runtime = initialRuntime;
  let position = { ...initialPosition };
  let savedPosition = { ...initialPosition, worldId: initialRuntime };
  let ticketQuantity = initialTicketQuantity;
  let ticketConsumed = false;
  let lock = false;
  let safepointApplied = false;
  let errorCode = null;
  trace.push('guards:alive-cast-gate-range-in-flight');
  if (!guardsPass) {
    return {
      trace,
      ok: false,
      errorCode: 'GUARD_REJECTED',
      finalRuntime: runtime,
      finalPosition: position,
      savedPosition,
      ticketQuantity,
      ticketConsumed,
      lockCleared: true,
      safepointApplied: false,
      arrivedSent: false,
    };
  }
  try {
    lock = true;
    trace.push('set-translocate');
    trace.push('validateTravel');
    if (!validation.ok) {
      errorCode = validation.code;
      if (safepointEligible) {
        safepointApplied = true;
        position = { x: 1, y: 2 };
        savedPosition = { ...position, worldId: runtime };
        trace.push('applyTravelSafepointAfterFailure:persist-old-runtime');
      }
      return {
        trace,
        ok: false,
        errorCode,
        finalRuntime: runtime,
        finalPosition: position,
        savedPosition,
        ticketQuantity,
        ticketConsumed,
        lockCleared: true,
        safepointApplied,
        arrivedSent: false,
      };
    }
    trace.push('lookup-destination-runtime');
    if (!destinationRuntimeExists) {
      errorCode = 'WORLD_UNAVAILABLE';
      return {
        trace,
        ok: false,
        errorCode,
        finalRuntime: runtime,
        finalPosition: position,
        savedPosition,
        ticketQuantity,
        ticketConsumed,
        lockCleared: true,
        safepointApplied,
        arrivedSent: false,
      };
    }
    trace.push('read-inventory-and-evaluateTravelTicket');
    if (!ticketEvaluation.ok) {
      errorCode = ticketEvaluation.code;
      if (safepointEligible) {
        safepointApplied = true;
        position = { x: 1, y: 2 };
        savedPosition = { ...position, worldId: runtime };
        trace.push('applyTravelSafepointAfterFailure:persist-old-runtime');
      }
      return {
        trace,
        ok: false,
        errorCode,
        finalRuntime: runtime,
        finalPosition: position,
        savedPosition,
        ticketQuantity,
        ticketConsumed,
        lockCleared: true,
        safepointApplied,
        arrivedSent: false,
      };
    }
    trace.push('project-arrival-and-findSafeArrivalPoint');
    trace.push('persistConnection:before-switch');
    if (!persistSucceeds) {
      errorCode = 'TRAVEL_FAILED';
      return {
        trace,
        ok: false,
        errorCode,
        finalRuntime: runtime,
        finalPosition: position,
        savedPosition,
        ticketQuantity,
        ticketConsumed,
        lockCleared: true,
        safepointApplied,
        arrivedSent: false,
      };
    }
    savedPosition = { ...initialPosition, worldId: initialRuntime };
    if (ticketEvaluation.consumes) {
      trace.push('consumeInventoryItem:conditional-after-persist');
      if (consumeMode === 'throw-before-mutation') {
        return {
          trace,
          ok: false,
          errorCode: 'TRAVEL_FAILED',
          finalRuntime: runtime,
          finalPosition: position,
          savedPosition,
          ticketQuantity,
          ticketConsumed: false,
          lockCleared: true,
          safepointApplied,
          arrivedSent: false,
          ticketRefunded: false,
        };
      }
      ticketQuantity = Math.max(0, ticketQuantity - 1);
      ticketConsumed = true;
      if (consumeMode === 'throw-after-mutation') {
        return {
          trace,
          ok: false,
          errorCode: 'TRAVEL_FAILED',
          finalRuntime: runtime,
          finalPosition: position,
          savedPosition,
          ticketQuantity,
          ticketConsumed: true,
          lockCleared: true,
          safepointApplied,
          arrivedSent: false,
          defect: 'consume-mutated-then-threw',
          ticketRefunded: false,
        };
      }
    }
    trace.push('teleportCharacter:destination-write');
    if (!teleportSucceeds) {
      return {
        trace,
        ok: false,
        errorCode: 'TRAVEL_FAILED',
        finalRuntime: runtime,
        finalPosition: position,
        savedPosition,
        ticketQuantity,
        ticketConsumed,
        lockCleared: true,
        safepointApplied,
        arrivedSent: false,
        ticketRefunded: false,
        persistedOldPositionBeforeFailure: true,
      };
    }
    trace.push('clear-old-aggro-and-remove-old-entity');
    trace.push('switch-connection-runtime-character-entity-position');
    trace.push('reset-jump-support-direction-refresh-combat');
    trace.push('add-new-entity-and-ensureMobRuntime');
    runtime = destinationRuntime;
    position = { ...arrival };
    savedPosition = { ...arrival, worldId: destinationRuntime };
    trace.push('send-travel.arrived');
    trace.push('broadcast-old-and-destination-snapshots');
    return {
      trace,
      ok: true,
      errorCode: null,
      finalRuntime: runtime,
      finalPosition: position,
      savedPosition,
      ticketQuantity,
      ticketConsumed,
      lockCleared: true,
      safepointApplied,
      arrivedSent: true,
      ticketRefunded: false,
    };
  } finally {
    lock = false;
    trace.push('finally-clear-translocate');
  }
}

export function simulateClientSessionTransition({
  enterWorldOutcome = 'success',
  activeEnterWorlds = 1,
  oldGeneration = 7,
  oldWorld = '199',
  destinationWorld = '299',
} = {}) {
  const priorRenderer = {
    id: 'renderer-old',
    disposed: false,
    instanceTerrainEntries: 9,
    instanceEnvironmentModels: 4,
  };
  const trace = [];
  let sessionGeneration = oldGeneration;
  let gameActive = false;
  let gameReady = true;
  let world = oldWorld;
  let renderer = priorRenderer;
  let errorVisible = false;
  trace.push('handleTravelArrived:clear-travel-state');
  trace.push('startGameSession:sessionGeneration-increment');
  sessionGeneration += 1;
  const requestGeneration = sessionGeneration;
  trace.push('startGameSession:set-destination-world-gameActive-true-gameReady-false');
  gameActive = true;
  gameReady = false;
  world = destinationWorld;
  trace.push('disposeRenderer:old-instance-dispose');
  renderer.disposed = true;
  renderer.instanceTerrainEntries = 0;
  renderer.instanceEnvironmentModels = 0;
  renderer = null;
  trace.push('createWorldRenderer');
  const nextRenderer = {
    id: 'renderer-new',
    disposed: false,
    entered: false,
    stale: false,
  };
  renderer = nextRenderer;
  trace.push('await-enterWorld');
  if (enterWorldOutcome === 'pending-stale') {
    nextRenderer.entered = true;
    nextRenderer.stale = true;
    trace.push('enterWorld-return-stale');
  } else if (enterWorldOutcome === 'fail') {
    trace.push('enterWorld-throw');
    trace.push('catch:showGameError-without-rollback');
    errorVisible = true;
    gameReady = false;
  } else {
    nextRenderer.entered = true;
    const stale = (
      !gameActive
      || sessionGeneration !== requestGeneration
      || activeEnterWorlds < 1
    );
    if (!stale) {
      trace.push('enterWorld-success-and-generation-current');
      gameReady = true;
    } else {
      trace.push('enterWorld-success-but-stale');
      nextRenderer.stale = true;
    }
  }
  return {
    trace,
    sessionGeneration,
    activeEnterWorlds,
    gameActive,
    gameReady,
    world,
    oldWorld,
    rendererId: renderer?.id ?? null,
    rendererDisposed: priorRenderer.disposed,
    oldInstanceTerrainEntries: priorRenderer.instanceTerrainEntries,
    oldInstanceEnvironmentModels: priorRenderer.instanceEnvironmentModels,
    newRendererEntered: nextRenderer.entered,
    newRendererStale: nextRenderer.stale,
    errorVisible,
    oldRendererRolledBack: false,
    worldRolledBack: false,
  };
}

const EXPECTED_ZONED_CALL_SITES = Object.freeze({
  boot_db: Object.freeze([0x0805ebad]),
  read_zone_data: Object.freeze([0x0804a4f0, 0x080ae3f8]),
  free_zone_data: Object.freeze([0x08063909, 0x080ae3e8]),
  read_zone_bounds: Object.freeze([0x0804a773]),
  read_zoning_points: Object.freeze([0x0804a783]),
  read_zone_heightmap: Object.freeze([0x0804a793]),
  read_zone_tinfo: Object.freeze([0x0804a7a3]),
  free_heightmap: Object.freeze([0x0804cc86]),
  free_tinfo: Object.freeze([0x0804cc8b]),
  restart_all_spawn: Object.freeze([0x080ae819]),
  DoUpGameDesign: Object.freeze([0x0806a061]),
  free_all_objects: Object.freeze([0x0805eca2]),
  init_game: Object.freeze([0x0805eb4e]),
  process_UpEnterZone: Object.freeze([0x0806b78e, 0x0806b7c8]),
  DoUpEnterZone: Object.freeze([0x0806a001]),
  DoUpEnterZone2: Object.freeze([0x0806a019]),
  send_enter_zone: Object.freeze([
    0x0806b867, 0x0806b895, 0x0806b9ac, 0x0806ba52, 0x0806bbbc,
    0x0806bc1b, 0x0806c02f, 0x0806c076, 0x0806c0fc, 0x0806c268,
    0x0806c348,
  ]),
  DoEnterZone: Object.freeze([0x080e682f]),
  get_tinfo: Object.freeze([0x080fb8e4]),
  get_tinfo_position: Object.freeze([0x080fb7c5]),
});

const EXPECTED_ZONED_CALLERS = Object.freeze({
  boot_db: Object.freeze(['init_game']),
  read_zone_data: Object.freeze(['boot_db', 'restart_all_spawn']),
  free_zone_data: Object.freeze(['free_all_objects', 'restart_all_spawn']),
  read_zone_bounds: Object.freeze(['read_zone_data']),
  read_zoning_points: Object.freeze(['read_zone_data']),
  read_zone_heightmap: Object.freeze(['read_zone_data']),
  read_zone_tinfo: Object.freeze(['read_zone_data']),
  free_heightmap: Object.freeze(['free_zone_data']),
  free_tinfo: Object.freeze(['free_zone_data']),
  restart_all_spawn: Object.freeze(['DoUpGameDesign']),
  DoUpGameDesign: Object.freeze(['interpret_single']),
  free_all_objects: Object.freeze(['init_game']),
  init_game: Object.freeze(['main']),
  process_UpEnterZone: Object.freeze(['DoUpEnterZone', 'DoUpEnterZone2']),
  DoUpEnterZone: Object.freeze(['interpret_single']),
  DoUpEnterZone2: Object.freeze(['interpret_single']),
  send_enter_zone: Object.freeze(Array(11).fill('process_UpEnterZone')),
  DoEnterZone: Object.freeze(['send_enter_zone']),
  get_tinfo: Object.freeze(['get_tinfo_position']),
  get_tinfo_position: Object.freeze(['is_forbid_map_position']),
});

const EXPECTED_GAMED_CALL_SITES = Object.freeze({
  DoUpZoneStatus: Object.freeze([0x080501f1]),
  DoZoneStatus: Object.freeze([0x0804b0db]),
  DoServerAttribute: Object.freeze([0x08050ebe]),
  reset_zstatus: Object.freeze([]),
  tick_update: Object.freeze([0x0804c043]),
  heartbeat: Object.freeze([0x0804af24]),
  del_all_char_in_zone: Object.freeze([0x08050c82, 0x08050e4a]),
});

const EXPECTED_GAMED_CALLERS = Object.freeze({
  DoUpZoneStatus: Object.freeze(['interpret_single']),
  DoZoneStatus: Object.freeze(['tick_update']),
  DoServerAttribute: Object.freeze(['DoUpZoneStatus']),
  reset_zstatus: Object.freeze([]),
  tick_update: Object.freeze(['heartbeat']),
  heartbeat: Object.freeze(['game_loop']),
  del_all_char_in_zone: Object.freeze(['DoUpDisconnect', 'DoUpZoneStatus']),
});

const EXPECTED_TAIL_SENDS = Object.freeze([
  Object.freeze({ site: 0x0044501a, target: 0x004511e0, opcode: 0x8350 }),
  Object.freeze({ site: 0x00445021, target: 0x004518e0, opcode: 0x8351 }),
  Object.freeze({ site: 0x00445028, target: 0x0044fab0, opcode: 0x8374 }),
  Object.freeze({ site: 0x0044502f, target: 0x00452f30, opcode: 0x8377 }),
  Object.freeze({ site: 0x00445036, target: 0x00451d50, opcode: 0x837b }),
  Object.freeze({ site: 0x0044503d, target: 0x00453430, opcode: 0x8381 }),
]);

function incrementMapCount(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function mapCountsToObject(map, numeric = true) {
  return Object.fromEntries(
    [...map.entries()]
      .sort(([left], [right]) => (
        numeric
          ? Number(left) - Number(right)
          : String(left).localeCompare(String(right))
      ))
      .map(([key, value]) => [String(key), value]),
  );
}

function directCallsInVirtualRange(buffer, startVa, size) {
  const calls = [];
  for (let offset = 0; offset + 4 < size; offset += 1) {
    if (buffer[offset] !== 0xe8) continue;
    const site = (startVa + offset) >>> 0;
    const target = (site + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
    calls.push({
      site,
      siteHex: hex(site),
      target,
      targetHex: hex(target),
      bytesHex: buffer.subarray(offset, offset + 5).toString('hex'),
    });
  }
  return calls;
}

function linesBefore(text, index) {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (text.charCodeAt(cursor) === 0x0a) line += 1;
  }
  return line;
}

function occurrencesInText(text, needle) {
  const positions = [];
  if (!needle) return positions;
  let cursor = 0;
  while (cursor <= text.length - needle.length) {
    const found = text.indexOf(needle, cursor);
    if (found < 0) break;
    positions.push(found);
    cursor = found + needle.length;
  }
  return positions;
}

function collectSourceAnchors(workspaceTexts, anchorSpecs, recorder) {
  const anchors = [];
  const byId = new Map();
  for (const spec of anchorSpecs) {
    const text = workspaceTexts.get(spec.key);
    if (typeof text !== 'string') {
      throw new Error(`source anchor ${spec.id} references missing source ${spec.key}`);
    }
    let regionStart = 0;
    let regionEnd = text.length;
    if (spec.scopeStart) {
      const scopeStart = text.indexOf(spec.scopeStart);
      if (scopeStart < 0) {
        throw new Error(`source anchor ${spec.id} missing scope start`);
      }
      regionStart = scopeStart;
      if (spec.scopeEnd) {
        const scopeEnd = text.indexOf(spec.scopeEnd, scopeStart);
        if (scopeEnd < 0) {
          throw new Error(`source anchor ${spec.id} missing scope end`);
        }
        regionEnd = scopeEnd;
      }
    }
    const positions = occurrencesInText(
      text.slice(regionStart, regionEnd),
      spec.needle,
    ).map((position) => regionStart + position);
    const minimumOccurrences = spec.minimumOccurrences ?? 1;
    const exactOccurrences = spec.exactOccurrences ?? null;
    recorder.record(
      `E146.sourceAnchor.${spec.id}.present`,
      positions.length >= minimumOccurrences,
      positions.length,
      minimumOccurrences,
      `${spec.path}:${spec.role}`,
    );
    if (exactOccurrences !== null) {
      recorder.equal(
        `E146.sourceAnchor.${spec.id}.occurrences`,
        positions.length,
        exactOccurrences,
        `${spec.path}:${spec.role}`,
      );
    }
    const entry = {
      id: spec.id,
      path: spec.path,
      role: spec.role,
      needle: spec.needle,
      occurrences: positions.length,
      firstMatch: positions.length > 0
        ? {
          index: positions[0],
          line: linesBefore(text, positions[0]),
          column:
            positions[0]
            - text.lastIndexOf('\n', Math.max(0, positions[0] - 1)),
        }
        : null,
      scope: spec.scopeStart
        ? {
          start: spec.scopeStart,
          end: spec.scopeEnd ?? null,
        }
        : null,
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
    };
    anchors.push(entry);
    byId.set(spec.id, { entry, positions });
  }
  return { anchors, byId };
}

function assertAnchorOrder(anchorsById, { id, anchorIds, recorder, detail }) {
  const resolved = anchorIds.map((anchorId) => {
    const anchor = anchorsById.get(anchorId);
    if (!anchor || anchor.positions.length === 0) {
      throw new Error(`order check ${id} references missing anchor ${anchorId}`);
    }
    return {
      anchorId,
      index: anchor.positions[0],
      line: anchor.entry.firstMatch.line,
    };
  });
  const ordered = resolved.every(
    (entry, index) => index === 0 || resolved[index - 1].index < entry.index,
  );
  recorder.record(
    `E146.sourceOrder.${id}`,
    ordered,
    ordered,
    true,
    detail,
  );
  return {
    id,
    ordered,
    sourceOrder: resolved,
    detail,
  };
}

function buildRawInventory(rawDirectory, kind, recorder) {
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
  const inventory = {
    kind,
    directoryRole: 'server-zoned-resource-directory',
    files: entries,
    targetRows,
    presentIds: entries.map((entry) => entry.zoneId),
    missingIds: TARGET_RAW_IDS.filter((zoneId) => !byZoneId.has(zoneId)),
    fileCount: entries.length,
    bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
    aggregateSha256: aggregate.digest('hex'),
    aggregateRule: 'sorted-file-name-utf8-NUL-raw-bytes',
    allFilesBelongToTargetSet: entries.every(
      (entry) => TARGET_RAW_IDS.includes(entry.zoneId),
    ),
  };
  recorder.record(
    `E146.raw.${kind}.allFilesBelongToTargetSet`,
    inventory.allFilesBelongToTargetSet,
    inventory.allFilesBelongToTargetSet,
    true,
  );
  return inventory;
}

function buildRegionCensus({
  contentZoneById,
  selectorRecords,
  neighborOffsets,
  recorder,
}) {
  const parentClusters = [
    {
      parentZoneId: 199,
      sourceRegionIds: [100, 101, 102, 103, 104],
      interiorIds: [120, 121, 122, 131],
      overlayIds: [],
    },
    {
      parentZoneId: 299,
      sourceRegionIds: [200, 201, 202, 203, 204],
      interiorIds: [220, 221, 222],
      overlayIds: [],
    },
    {
      parentZoneId: 399,
      sourceRegionIds: [300, 301, 302, 303, 304],
      interiorIds: [320, 321, 322],
      overlayIds: [],
    },
    {
      parentZoneId: 499,
      sourceRegionIds: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
      interiorIds: [],
      overlayIds: [410],
    },
    {
      parentZoneId: 599,
      sourceRegionIds: [500, 501, 502, 503],
      interiorIds: [520],
      overlayIds: [],
    },
  ];
  const rows = parentClusters.map((cluster) => {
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
        for (const [dx, dy] of neighborOffsets) {
          const candidate = resolveSelectorChunk(
            selectorRecords,
            x + dx,
            y + dy,
          );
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
      knownMemberZoneIds: sortedUniqueNumbers([...knownIds]),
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
  const totals = rows.reduce(
    (sum, row) => ({
      chunks: sum.chunks + row.chunks,
      mapped: sum.mapped + row.mapped,
      unmapped: sum.unmapped + row.unmapped,
      neighborRecovered: sum.neighborRecovered + row.neighborRecovered,
      neighborEmpty: sum.neighborEmpty + row.neighborEmpty,
      foreignHits: sum.foreignHits + row.foreignHits,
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
  recorder.deepEqual('E146.regionCensus.totals', totals, {
    chunks: 5_160,
    mapped: 3_000,
    unmapped: 2_160,
    neighborRecovered: 1_054,
    neighborEmpty: 1_106,
    foreignHits: 31,
  });
  return { rows, totals };
}

function toE110TinfoFixture(state) {
  return {
    hasTinfo: state.hasTinfo,
    tiXres: state.tiXres,
    tiYres: state.tiYres,
    tmPointerId: state.tmPointerId,
    tmFreed: state.tmFreed,
    tmAllocatedRows: state.tmAllocatedRows,
    tmFreedAllocatedRows: state.tmFreedAllocatedRows,
    tmOuterRowsPresent: state.outerRowsPresent,
    tmRow0Raw: state.rowRaw ? [...state.rowRaw] : null,
  };
}

function compactValidation(validation) {
  return {
    from: validation.from?.id ?? null,
    to: validation.to?.id ?? null,
    ok: validation.ok,
    allowed: validation.allowed ?? false,
    code: validation.code,
    edgeId: validation.edge?.id ?? null,
    directionId: validation.direction?.id ?? null,
    path: validation.path ?? [],
    ticket: validation.ticket
      ? {
        required: Boolean(validation.ticket.required),
        needItemId: validation.ticket.needItemId ?? 0,
        needItemType: validation.ticket.needItemType ?? null,
      }
      : null,
  };
}

function loaderStateWithCoordinates(overrides = {}) {
  return createLoaderState({
    slots: Array.from({ length: 64 }, (_, index) => createLoaderSlot({
      x: 100 + index,
      y: 200 + index,
    })),
    ...overrides,
  });
}

function runLoaderScenarios(recorder) {
  const emptySelection = selectLoaderSlot(createLoaderState(), 1000, 1000);
  recorder.equal(
    'E146.loader.slot.empty.index',
    emptySelection.index,
    0,
  );
  recorder.equal(
    'E146.loader.slot.empty.reason',
    emptySelection.reason,
    'first-empty-slot-immediate-return',
  );

  const directReleaseState = createLoaderState({
    slots: Array.from({ length: 64 }, (_, index) => createLoaderSlot({
      active: 0,
      pointer: 1,
      x: index === 0 ? 0 : 1,
      y: index === 0 ? 0 : 1,
      mainObject: `direct-${index}`,
    })),
  });
  const directRelease = selectLoaderSlot(
    directReleaseState,
    10_000,
    10_000,
  );
  recorder.equal('E146.loader.slot.directRelease.index', directRelease.index, 0);
  recorder.equal(
    'E146.loader.slot.directRelease.disposition',
    directRelease.disposition,
    'direct-release-main-object-when-x-is-zero',
  );
  recorder.equal(
    'E146.loader.slot.directRelease.pointerAfter',
    directRelease.pointerAfter,
    0,
  );
  recorder.equal(
    'E146.loader.slot.directRelease.mainObject',
    directReleaseState.slots[0].mainObject,
    null,
  );

  const farthestState = createLoaderState({
    slots: Array.from({ length: 64 }, (_, index) => createLoaderSlot({
      active: 0,
      pointer: 1,
      x: 1000 + index,
      y: 1000 + index,
      mainObject: `farthest-${index}`,
    })),
  });
  farthestState.slots[61].x = 2000;
  farthestState.slots[61].y = 2000;
  farthestState.slots[62].x = 2100;
  farthestState.slots[62].y = 2100;
  farthestState.slots[63].x = 5000;
  farthestState.slots[63].y = 5000;
  farthestState.slots[63].active = 1;
  const farthestActionLog = [];
  const farthestSelection = selectLoaderSlot(
    farthestState,
    0,
    0,
    { actionLog: farthestActionLog },
  );
  recorder.equal(
    'E146.loader.slot.farthest.index',
    farthestSelection.index,
    62,
  );
  recorder.deepEqual(
    'E146.loader.slot.farthest.skippedActive',
    farthestSelection.skippedActiveIndices,
    [63],
  );
  recorder.equal(
    'E146.loader.slot.farthest.disposition',
    farthestSelection.disposition,
    'release-through-FUN_0057dde0-when-x-is-nonzero',
  );
  recorder.equal(
    'E146.loader.slot.farthest.releaseRecords',
    farthestActionLog.length,
    1,
  );

  const pendingReleaseState = createLoaderState({
    slots: Array.from({ length: 64 }, () => createLoaderSlot()),
    ff9c: [
      { id: 'pending-3-a', slotIndex: 3 },
      { id: 'pending-4', slotIndex: 4 },
      { id: 'pending-65539', slotIndex: 65_539 },
    ],
  });
  pendingReleaseState.slots[3] = createLoaderSlot({
    active: 1,
    pointer: 1,
    x: 300,
    y: 400,
    mainObject: 'slot3-main',
    otherObjects: ['slot3-other'],
    grassObject: 'slot3-grass',
    grassArray: ['grass'],
    grassCount: 1,
    grassActive: 1,
  });
  const pendingActionLog = [];
  const releaseResult = releaseLoaderSlot(
    pendingReleaseState,
    3,
    { param: 17, actionLog: pendingActionLog },
  );
  recorder.deepEqual(
    'E146.loader.release.movedNodeIds',
    releaseResult.movedNodeIds,
    ['pending-3-a', 'pending-65539'],
  );
  recorder.deepEqual(
    'E146.loader.release.remainingPending',
    releaseResult.remainingPending,
    [{ id: 'pending-4', slotIndex: 4 }],
  );
  recorder.deepEqual(
    'E146.loader.release.ready',
    releaseResult.ready,
    [
      { id: 'pending-3-a', slotIndex: 3 },
      { id: 'pending-65539', slotIndex: 65_539 },
    ],
  );
  recorder.deepEqual(
    'E146.loader.release.preservedCoordinates',
    releaseResult.preservedCoordinates,
    { x: 300, y: 400 },
  );
  recorder.equal(
    'E146.loader.release.pointerAfter',
    pendingReleaseState.slots[3].pointer,
    0,
  );
  recorder.equal(
    'E146.loader.release.mainAfter',
    pendingReleaseState.slots[3].mainObject,
    null,
  );
  recorder.equal(
    'E146.loader.release.freedMain',
    releaseResult.freed.mainObject,
    'slot3-main',
  );
  recorder.equal(
    'E146.loader.release.actionFunction',
    pendingActionLog[0]?.function,
    'FUN_0057dde0',
  );

  const clearAllState = loaderStateWithCoordinates({
    slots: Array.from({ length: 64 }, (_, index) => createLoaderSlot({
      active: 1,
      pointer: 1,
      x: 100 + index,
      y: 200 + index,
      mainObject: index % 2 === 0 ? `main-${index}` : null,
      otherObjects: index === 5 ? ['other-5'] : [],
    })),
    ff9c: [
      { id: 'p5a', slotIndex: 5 },
      { id: 'p63', slotIndex: 63 },
      { id: 'p5b', slotIndex: 5 },
    ],
  });
  const clearAllActionLog = [];
  const clearAllResult = clearAllLoaderSlots(
    clearAllState,
    { actionLog: clearAllActionLog },
  );
  recorder.equal(
    'E146.loader.clearAll.cleanedSlotCount',
    clearAllResult.cleanedSlotCount,
    64,
  );
  recorder.deepEqual(
    'E146.loader.clearAll.movedNodeIds',
    clearAllResult.movedNodeIds,
    ['p5a', 'p5b', 'p63'],
  );
  recorder.equal(
    'E146.loader.clearAll.remainingPending',
    clearAllResult.remainingPending.length,
    0,
  );
  recorder.equal(
    'E146.loader.clearAll.readyCount',
    clearAllResult.ready.length,
    3,
  );
  recorder.equal(
    'E146.loader.clearAll.coordinatesPreserved',
    clearAllResult.coordinatesPreserved,
    true,
  );
  recorder.equal(
    'E146.loader.clearAll.otherCachesCleared',
    clearAllResult.otherCachesCleared,
    true,
  );
  recorder.equal(
    'E146.loader.clearAll.postHook',
    clearAllResult.postHook,
    'called-after-64-slot-clear',
  );
  recorder.equal(
    'E146.loader.clearAll.actionCount',
    clearAllActionLog.length,
    64,
  );

  const boundState = createLoaderState({ mode: 2, ff7c: 12 });
  boundState.slots[0] = createLoaderSlot({
    active: 0,
    pointer: 1,
    x: 1010,
    y: 1010,
    mainObject: 'bound-main',
  });
  const boundResult = applyB010NeighborSelection(boundState, {
    x: 1010,
    y: 1010,
    resolveZone: () => 0,
  });
  recorder.equal('E146.loader.b010.bound.hit', boundResult.hit, false);
  recorder.equal(
    'E146.loader.b010.bound.resolverCallCount',
    boundResult.resolverCalls.length,
    37,
  );
  recorder.deepEqual(
    'E146.loader.b010.bound.firstResolverCall',
    boundResult.resolverCalls[0],
    {
      offsetIndex: 0,
      target: [1010, 1010],
      resolverCalled: false,
      reason: 'blocked-by-existing-bound-slot',
      slotIndex: 0,
    },
  );
  recorder.deepEqual(
    'E146.loader.b010.bound.finalActive',
    boundResult.firstPassActiveIndices,
    [0],
  );
  recorder.equal(
    'E146.loader.b010.bound.ff7c',
    boundState.ff7c,
    37,
  );
  recorder.equal(
    'E146.loader.b010.bound.finalActiveRewrite',
    boundResult.finalActiveRewritePerformed,
    true,
  );

  const reuseState = createLoaderState({ mode: 1 });
  reuseState.slots[5] = createLoaderSlot({
    active: 0,
    pointer: 0,
    x: 1010,
    y: 1010,
  });
  const reuseResult = applyB010NeighborSelection(reuseState, {
    x: 1010,
    y: 1010,
    resolveZone: (x, y) => (x === 1010 && y === 1010 ? 599 : 0),
  });
  recorder.equal('E146.loader.b010.reuse.hit', reuseResult.hit, true);
  recorder.equal('E146.loader.b010.reuse.slotIndex', reuseResult.slotIndex, 5);
  recorder.equal(
    'E146.loader.b010.reuse.hitMode',
    reuseResult.hitMode,
    'reuse-pointer-zero-coordinate-slot',
  );
  recorder.equal(
    'E146.loader.b010.reuse.coordinateWritePerformed',
    reuseResult.coordinateWritePerformed,
    false,
  );
  recorder.equal('E146.loader.b010.reuse.pointerAfter', reuseResult.pointerAfter, 0);
  recorder.deepEqual(
    'E146.loader.b010.reuse.ffTriplet',
    [reuseState.ff74, reuseState.ff78, reuseState.ff7c],
    [5, 1, 0],
  );

  const newSlotState = createLoaderState({ mode: 1 });
  const newSlotResult = applyB010NeighborSelection(newSlotState, {
    x: 1500,
    y: 1600,
    resolveZone: (x, y) => (x === 1500 && y === 1600 ? 599 : 0),
  });
  recorder.equal('E146.loader.b010.newSlot.hit', newSlotResult.hit, true);
  recorder.equal('E146.loader.b010.newSlot.slotIndex', newSlotResult.slotIndex, 0);
  recorder.equal(
    'E146.loader.b010.newSlot.hitMode',
    newSlotResult.hitMode,
    'select-slot-write-coordinates-active',
  );
  recorder.equal(
    'E146.loader.b010.newSlot.coordinateWritePerformed',
    newSlotResult.coordinateWritePerformed,
    true,
  );
  recorder.deepEqual(
    'E146.loader.b010.newSlot.coordinates',
    [newSlotState.slots[0].x, newSlotState.slots[0].y],
    [1500, 1600],
  );
  recorder.equal(
    'E146.loader.b010.newSlot.pointerAfter',
    newSlotResult.pointerAfter,
    0,
  );

  const preserveState = createLoaderState({
    mode: 2,
    ff7c: 12,
    ff9c: [{ id: 'pending-stream', slotIndex: 1 }],
  });
  preserveState.slots[7] = createLoaderSlot({
    active: 0,
    pointer: 1,
    x: 1010,
    y: 1010,
  });
  const preserveResult = applyB010NeighborSelection(preserveState, {
    x: 1010,
    y: 1010,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.b010.preserve.preservePendingStreaming',
    preserveResult.preservePendingStreaming,
    true,
  );
  recorder.equal(
    'E146.loader.b010.preserve.ff7c',
    preserveState.ff7c,
    12,
  );
  recorder.equal(
    'E146.loader.b010.preserve.slot7Active',
    preserveState.slots[7].active,
    1,
  );
  recorder.equal(
    'E146.loader.b010.preserve.finalActiveRewrite',
    preserveResult.finalActiveRewritePerformed,
    false,
  );

  const rewriteState = createLoaderState({ mode: 1, ff7c: 12 });
  rewriteState.slots[0].active = 1;
  const rewriteResult = applyB010NeighborSelection(rewriteState, {
    x: 1010,
    y: 1010,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.b010.rewrite.finalActiveRewrite',
    rewriteResult.finalActiveRewritePerformed,
    true,
  );
  recorder.equal('E146.loader.b010.rewrite.slot0Active', rewriteState.slots[0].active, 0);
  recorder.equal('E146.loader.b010.rewrite.mode', rewriteState.mode, 2);
  recorder.equal('E146.loader.b010.rewrite.ff7c', rewriteState.ff7c, 37);

  const b520State = createLoaderState({ ff74: 9 });
  const b520Ready = applyB520State2(b520State);
  recorder.deepEqual(
    'E146.loader.b520.readyResults',
    [b520Ready.heightResult, b520Ready.widthResult, b520Ready.fieldResult],
    [1, 1, 1],
  );
  recorder.equal('E146.loader.b520.ready.state', b520Ready.finalState, 3);
  recorder.equal('E146.loader.b520.ready.boundPointer', b520State.slots[9].pointer, 1);

  const b520MissingState = createLoaderState({ ff74: 2, plus74ae: 9 });
  const b520Missing = applyB520State2(b520MissingState, {
    heightAvailable: false,
    widthAvailable: false,
    fieldAvailable: false,
  });
  recorder.equal('E146.loader.b520.missing.field', b520Missing.fieldResult, 0);
  recorder.equal(
    'E146.loader.b520.missing.heightWidthIgnored',
    b520Missing.heightAndWidthResultsIgnored,
    true,
  );
  recorder.equal('E146.loader.b520.missing.plus74ae', b520MissingState.plus74ae, 0);
  recorder.equal('E146.loader.b520.missing.state', b520Missing.finalState, 3);

  const b520PackageState = createLoaderState({ ff74: 1 });
  const b520Package = applyB520State2(b520PackageState, {
    source: 'package',
    heightAvailable: false,
    widthAvailable: false,
    fieldAvailable: false,
    packageHandleNull: true,
  });
  recorder.equal(
    'E146.loader.b520.package.uncheckedNull',
    b520Package.packageNullHandleUnchecked,
    true,
  );
  recorder.deepEqual(
    'E146.loader.b520.package.results',
    [b520Package.heightResult, b520Package.widthResult, b520Package.fieldResult],
    [1, 1, 1],
  );

  const b9a0SkipState = createLoaderState({ zoneId: 599, plus2112: 77 });
  const b9a0Skip = applyB9A0State3(b9a0SkipState);
  recorder.equal('E146.loader.b9a0.skip.skipped', b9a0Skip.skippedByModulo99, true);
  recorder.equal(
    'E146.loader.b9a0.skip.readAttempted',
    b9a0Skip.tinfoReadAttempted,
    false,
  );
  recorder.equal('E146.loader.b9a0.skip.plus2112', b9a0SkipState.plus2112, 77);
  recorder.equal('E146.loader.b9a0.skip.state', b9a0Skip.finalState, 4);

  const b9a0ReadState = createLoaderState({ zoneId: 410, plus2112: 1 });
  const b9a0Read = applyB9A0State3(b9a0ReadState, { tinfoAvailable: true, tinfoByte: 9 });
  recorder.equal('E146.loader.b9a0.read.skipped', b9a0Read.skippedByModulo99, false);
  recorder.equal('E146.loader.b9a0.read.plus2112', b9a0ReadState.plus2112, 9);
  recorder.equal('E146.loader.b9a0.read.state', b9a0Read.finalState, 4);

  const b9a0MissingState = createLoaderState({ zoneId: 410, plus2112: 1 });
  const b9a0Missing = applyB9A0State3(b9a0MissingState, { tinfoAvailable: false });
  recorder.equal('E146.loader.b9a0.missing.missing', b9a0Missing.tinfoMissing, true);
  recorder.equal(
    'E146.loader.b9a0.missing.preservedPlus2112',
    b9a0MissingState.plus2112,
    1,
  );

  const bd70NoGrassState = createLoaderState({ plus32a0: 4, plus32a4: 'old' });
  const bd70NoGrass = applyBd70State4(bd70NoGrassState, { globalGrassCount: 0 });
  recorder.equal('E146.loader.bd70.noGrass.readAttempted', bd70NoGrass.grassReadAttempted, false);
  recorder.equal('E146.loader.bd70.noGrass.plus32a0', bd70NoGrassState.plus32a0, 4);
  recorder.equal('E146.loader.bd70.noGrass.plus32a4', bd70NoGrassState.plus32a4, 'old');

  const bd70MissingState = createLoaderState({ plus32a0: 4, plus32a4: 'old' });
  const bd70Missing = applyBd70State4(bd70MissingState, {
    globalGrassCount: 1,
    grassAvailable: false,
  });
  recorder.equal('E146.loader.bd70.missing.plus32a0', bd70MissingState.plus32a0, 0);
  recorder.equal(
    'E146.loader.bd70.missing.plus32a4Preserved',
    bd70MissingState.plus32a4,
    'old',
  );
  recorder.equal(
    'E146.loader.bd70.missing.explicitClear',
    bd70Missing.plus32a4ExplicitlyCleared,
    false,
  );

  const bd70ReadyState = createLoaderState({ plus32a0: 0, plus32a4: null });
  const bd70Ready = applyBd70State4(bd70ReadyState, {
    globalGrassCount: 1,
    grassAvailable: true,
    grassBytes: [0x00, 0x7f, 0x80, 0x93, 0x94, 0xbf, 0xc0],
  });
  recorder.deepEqual(
    'E146.loader.bd70.ready.filteredIndexes',
    bd70Ready.filteredIndexes,
    [2, 3, 6],
  );
  recorder.equal('E146.loader.bd70.ready.plus32a0', bd70ReadyState.plus32a0, 3);
  recorder.equal('E146.loader.bd70.ready.state', bd70Ready.finalState, 5);

  const a0e0State = loaderStateWithCoordinates({
    ff9c: [
      { id: 'a0e0-pending-a', slotIndex: 0 },
      { id: 'a0e0-pending-b', slotIndex: 4 },
    ],
  });
  a0e0State.slots[0].pointer = 1;
  a0e0State.slots[0].mainObject = 'a0e0-clear';
  const a0e0Entry = runA0E0LoaderEntry(a0e0State, {
    oldZoneId: 199,
    newZoneId: 599,
    param2: 0,
    oldZoneRoutable: true,
  });
  recorder.equal('E146.loader.a0e0.entry.returnValue', a0e0Entry.returnValue, 1);
  recorder.equal('E146.loader.a0e0.entry.cleanupPerformed', a0e0Entry.cleanupPerformed, true);
  recorder.equal('E146.loader.a0e0.entry.mode', a0e0State.mode, 1);
  recorder.equal('E146.loader.a0e0.entry.state', a0e0State.ff78, 7);
  recorder.equal(
    'E146.loader.a0e0.entry.hook',
    a0e0State.hookFUN00579fc0,
    'called-after-state7',
  );
  recorder.deepEqual(
    'E146.loader.a0e0.entry.pendingMovedIds',
    a0e0Entry.ready.map((entry) => entry.id),
    ['a0e0-pending-a', 'a0e0-pending-b'],
  );
  recorder.equal('E146.loader.a0e0.entry.pendingCleared', a0e0Entry.pending.length, 0);

  const a0e0SameBlockState = loaderStateWithCoordinates({
    slots: Array.from({ length: 64 }, (_, index) => createLoaderSlot({
      x: 100 + index,
      y: 200 + index,
      pointer: index === 2 ? 1 : 0,
      active: index === 2 ? 1 : 0,
    })),
  });
  const a0e0SameBlock = runA0E0LoaderEntry(a0e0SameBlockState, {
    oldZoneId: 599,
    newZoneId: 520,
    param2: 1,
    oldZoneRoutable: true,
  });
  recorder.equal(
    'E146.loader.a0e0.sameHundred.cleanupPerformed',
    a0e0SameBlock.cleanupPerformed,
    false,
  );
  recorder.equal(
    'E146.loader.a0e0.sameHundred.slotPointerRetained',
    a0e0SameBlockState.slots[2].pointer,
    1,
  );

  const a0e0CrossState = loaderStateWithCoordinates();
  const a0e0Cross = runA0E0LoaderEntry(a0e0CrossState, {
    oldZoneId: 199,
    newZoneId: 299,
    param2: 1,
    oldZoneRoutable: true,
  });
  recorder.equal(
    'E146.loader.a0e0.crossHundred.cleanupPerformed',
    a0e0Cross.cleanupPerformed,
    true,
  );

  const a0e0NullState = loaderStateWithCoordinates();
  const a0e0Null = runA0E0LoaderEntry(a0e0NullState, {
    oldZoneId: 199,
    newZoneId: 599,
    param2: 0,
    oldZoneRoutable: true,
    nifPointer: null,
  });
  recorder.equal(
    'E146.loader.a0e0.nullNif.earlyReturn',
    a0e0Null.earlyReturnOnNullCurrentZoneNif,
    true,
  );
  recorder.equal('E146.loader.a0e0.nullNif.returnValue', a0e0Null.returnValue, 0);
  recorder.equal('E146.loader.a0e0.nullNif.hook', a0e0Null.hookFUN00579fc0, null);
  recorder.equal('E146.loader.a0e0.nullNif.state', a0e0NullState.ff78, 0);

  const ac10BlockedModeState = createLoaderState({
    mode: 0,
    ff78: 1,
    lastTimestamp: 0,
  });
  const ac10BlockedMode = advanceAc10LoaderFrame(ac10BlockedModeState, {
    x: 0,
    y: 0,
    timestamp: 10,
    resolveZone: () => 599,
  });
  recorder.equal('E146.loader.ac10.modeZero.outcome', ac10BlockedMode.outcome, 'blocked-mode-zero');
  recorder.equal(
    'E146.loader.ac10.modeZero.timestampUpdated',
    ac10BlockedMode.timestampUpdated,
    false,
  );

  const ac10UnroutableState = createLoaderState({
    mode: 1,
    ff78: 1,
    lastTimestamp: 0,
  });
  const ac10Unroutable = advanceAc10LoaderFrame(ac10UnroutableState, {
    x: 0,
    y: 0,
    timestamp: 10,
    currentZoneRoutable: false,
  });
  recorder.equal(
    'E146.loader.ac10.unroutable.outcome',
    ac10Unroutable.outcome,
    'blocked-current-zone-unroutable',
  );
  recorder.equal(
    'E146.loader.ac10.unroutable.timestampUpdated',
    ac10UnroutableState.lastTimestamp,
    0,
  );

  const ac10GateState6 = createLoaderState({
    mode: 2,
    ff78: 6,
    lastTimestamp: 10,
  });
  const ac10Gate6 = advanceAc10LoaderFrame(ac10GateState6, {
    x: 0,
    y: 0,
    timestamp: 10.04,
  });
  recorder.equal(
    'E146.loader.ac10.timeGate.state6.outcome',
    ac10Gate6.outcome,
    'blocked-mode-two-time-gate',
  );
  recorder.equal('E146.loader.ac10.timeGate.state6.threshold', ac10Gate6.threshold, 0.05);
  recorder.equal('E146.loader.ac10.timeGate.state6.lastTimestamp', ac10GateState6.lastTimestamp, 10);

  const ac10GateState2 = createLoaderState({
    mode: 2,
    ff78: 2,
    lastTimestamp: 10,
  });
  const ac10Gate2 = advanceAc10LoaderFrame(ac10GateState2, {
    x: 0,
    y: 0,
    timestamp: 10.05,
  });
  recorder.equal(
    'E146.loader.ac10.timeGate.state2.outcome',
    ac10Gate2.outcome,
    'blocked-mode-two-time-gate',
  );
  recorder.equal('E146.loader.ac10.timeGate.state2.threshold', ac10Gate2.threshold, 0.1);

  const ac10HitState = createLoaderState({ mode: 1, ff78: 0, ff70: -1 });
  ac10HitState.slots[0].x = 1000;
  ac10HitState.slots[0].y = 1000;
  const ac10Hit = advanceAc10LoaderFrame(ac10HitState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 599,
  });
  recorder.equal('E146.loader.ac10.state0.hit.outcome', ac10Hit.outcome, 'b010-hit-to-state-1');
  recorder.equal('E146.loader.ac10.state0.hit.state', ac10HitState.ff78, 1);

  const ac10PendingState = createLoaderState({
    mode: 1,
    ff78: 0,
    ff70: -1,
    ff9c: [{ id: 'from-state0', slotIndex: 2 }],
  });
  const ac10Pending = advanceAc10LoaderFrame(ac10PendingState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.ac10.state0.pending.outcome',
    ac10Pending.outcome,
    'b010-miss-with-pending-to-state-6',
  );
  recorder.equal('E146.loader.ac10.state0.pending.state', ac10PendingState.ff78, 6);

  const ac10NoPendingState = createLoaderState({ mode: 1, ff78: 0, ff70: -1 });
  const ac10NoPending = advanceAc10LoaderFrame(ac10NoPendingState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.ac10.state0.noPending.outcome',
    ac10NoPending.outcome,
    'b010-miss-without-pending-to-state-7',
  );
  recorder.equal('E146.loader.ac10.state0.noPending.state', ac10NoPendingState.ff78, 7);

  const linearTransitions = [];
  for (const beforeState of [1, 2, 3, 4, 5]) {
    const state = createLoaderState({
      mode: 1,
      ff78: beforeState,
      ff70: -1,
    });
    const result = advanceAc10LoaderFrame(state, {
      x: 0,
      y: 0,
      timestamp: 1,
      resolveZone: () => 0,
    });
    linearTransitions.push({
      before: beforeState,
      after: state.ff78,
      outcome: result.outcome,
      resourceTraceCount: result.resourceTraces.length,
    });
    recorder.equal(
      `E146.loader.ac10.linear.${beforeState}`,
      state.ff78,
      beforeState === 5 ? 0 : beforeState + 1,
    );
  }

  const ac10State6HitState = createLoaderState({
    mode: 1,
    ff78: 6,
    ff70: 0,
    ff9c: [
      { id: 'state6-hit-a', slotIndex: 8 },
      { id: 'state6-hit-b', slotIndex: 9 },
    ],
  });
  ac10State6HitState.slots[0].x = 1000;
  ac10State6HitState.slots[0].y = 1000;
  ac10State6HitState.slots[0].pointer = 1;
  const ac10State6Hit = advanceAc10LoaderFrame(ac10State6HitState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 599,
  });
  recorder.equal(
    'E146.loader.ac10.state6.hit.returnValue',
    ac10State6Hit.returnValue,
    0,
  );
  recorder.equal(
    'E146.loader.ac10.state6.hit.pendingConsumed',
    ac10State6Hit.pendingConsumed,
    false,
  );
  recorder.deepEqual(
    'E146.loader.ac10.state6.hit.pendingIds',
    ac10State6Hit.pendingIds,
    ['state6-hit-a', 'state6-hit-b'],
  );

  const ac10State6KeepState = createLoaderState({
    mode: 1,
    ff78: 6,
    ff70: -1,
    ff9c: [
      { id: 'state6-drain-a', slotIndex: 1 },
      { id: 'state6-drain-b', slotIndex: 2 },
    ],
  });
  const ac10State6Keep = advanceAc10LoaderFrame(ac10State6KeepState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.ac10.state6.drain.outcome',
    ac10State6Keep.outcome,
    'state-6-drained-one-pending-kept-six',
  );
  recorder.equal('E146.loader.ac10.state6.drain.pendingConsumed', ac10State6Keep.pendingConsumed, true);
  recorder.equal('E146.loader.ac10.state6.drain.state', ac10State6KeepState.ff78, 6);
  recorder.deepEqual('E146.loader.ac10.state6.drain.pendingIds', ac10State6Keep.pendingIds, ['state6-drain-b']);

  const ac10State6FinalState = createLoaderState({
    mode: 1,
    ff78: 6,
    ff70: -1,
    ff9c: [{ id: 'state6-final', slotIndex: 3 }],
  });
  const ac10State6Final = advanceAc10LoaderFrame(ac10State6FinalState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal(
    'E146.loader.ac10.state6.final.outcome',
    ac10State6Final.outcome,
    'state-6-drained-final-pending-to-zero',
  );
  recorder.equal('E146.loader.ac10.state6.final.state', ac10State6FinalState.ff78, 0);

  const ac10State7State = createLoaderState({
    mode: 1,
    ff78: 7,
    ff70: -1,
  });
  const ac10State7 = advanceAc10LoaderFrame(ac10State7State, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal('E146.loader.ac10.state7.outcome', ac10State7.outcome, 'state-7-held');
  recorder.equal('E146.loader.ac10.state7.returnValue', ac10State7.returnValue, 1);
  recorder.equal('E146.loader.ac10.state7.state', ac10State7State.ff78, 7);

  const ac10SlotChangeState = createLoaderState({
    mode: 1,
    ff78: 5,
    ff70: 100,
    ff5e00: 123,
  });
  ac10SlotChangeState.slots[0].x = 1000;
  ac10SlotChangeState.slots[0].y = 1000;
  ac10SlotChangeState.slots[0].pointer = 1;
  const ac10SlotChange = advanceAc10LoaderFrame(ac10SlotChangeState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: (x, y) => (x === 1000 && y === 1000 ? 777 : 0),
  });
  recorder.equal('E146.loader.ac10.slotChange.changed', ac10SlotChange.slotChange, true);
  recorder.equal('E146.loader.ac10.slotChange.updatedZone', ac10SlotChange.currentZoneUpdatedTo, 777);
  recorder.equal('E146.loader.ac10.slotChange.state.currentZone', ac10SlotChangeState.ff5e00, 777);
  recorder.equal('E146.loader.ac10.slotChange.state.pointer', ac10SlotChangeState.ff70, 0);
  recorder.equal('E146.loader.ac10.slotChange.state.dirty', ac10SlotChangeState.dirty, true);

  const ac10ResolverZeroState = createLoaderState({
    mode: 1,
    ff78: 5,
    ff70: 100,
    ff5e00: 123,
  });
  ac10ResolverZeroState.slots[0].x = 1000;
  ac10ResolverZeroState.slots[0].y = 1000;
  ac10ResolverZeroState.slots[0].pointer = 1;
  const ac10ResolverZero = advanceAc10LoaderFrame(ac10ResolverZeroState, {
    x: 0,
    y: 0,
    timestamp: 1,
    resolveZone: () => 0,
  });
  recorder.equal('E146.loader.ac10.resolverZero.changed', ac10ResolverZero.slotChange, true);
  recorder.equal('E146.loader.ac10.resolverZero.updatedZone', ac10ResolverZero.currentZoneUpdatedTo, null);
  recorder.equal('E146.loader.ac10.resolverZero.state.currentZone', ac10ResolverZeroState.ff5e00, 123);

  return {
    emptySelection,
    directRelease,
    farthestSelection,
    releaseResult,
    clearAllResult,
    b010: {
      bound: boundResult,
      reuse: reuseResult,
      newSlot: newSlotResult,
      preserve: preserveResult,
      rewrite: rewriteResult,
    },
    b520: {
      ready: b520Ready,
      missing: b520Missing,
      package: b520Package,
    },
    b9a0: {
      skip: b9a0Skip,
      read: b9a0Read,
      missing: b9a0Missing,
    },
    bd70: {
      noGrass: bd70NoGrass,
      missing: bd70Missing,
      ready: bd70Ready,
    },
    a0e0: {
      entry: a0e0Entry,
      sameBlock: a0e0SameBlock,
      crossHundred: a0e0Cross,
      nullNif: a0e0Null,
    },
    ac10: {
      blockedMode: ac10BlockedMode,
      unroutable: ac10Unroutable,
      state6Gate: ac10Gate6,
      state2Gate: ac10Gate2,
      state0Hit: ac10Hit,
      state0Pending: ac10Pending,
      state0NoPending: ac10NoPending,
      linearTransitions,
      state6Hit: ac10State6Hit,
      state6Keep: ac10State6Keep,
      state6Final: ac10State6Final,
      state7: ac10State7,
      slotChange: ac10SlotChange,
      resolverZero: ac10ResolverZero,
    },
  };
}

function runTinfoScenarios(recorder) {
  const initialZeroState = createTinfoFixtureState();
  const initialMissing = createTinfoFixtureState({
    hazards: ['fopen-missing'],
  });
  const initialRowFailure = simulateTinfoLoad(
    createTinfoFixtureState(),
    {
      outcome: 'row-calloc',
      width: 2,
      height: 2,
      newTmPointerId: 'tm-1',
    },
  ).state;
  const skippedFree = simulateTinfoFree(
    structuredClone(initialRowFailure),
  ).state;
  const loaded = simulateTinfoLoad(
    createTinfoFixtureState(),
    {
      outcome: 'success',
      width: 2,
      height: 3,
      rawRows: [5, 6],
      newTmPointerId: 'tm-2',
    },
  ).state;
  const freed = simulateTinfoFree(structuredClone(loaded)).state;
  const fopenReload = simulateTinfoLoad(
    structuredClone(freed),
    { outcome: 'fopen' },
  ).state;
  const outerReload = simulateTinfoLoad(
    structuredClone(freed),
    {
      outcome: 'outer-calloc',
      width: 4,
      height: 1,
    },
  ).state;
  const outerFreeHazard = simulateTinfoFree(
    structuredClone(outerReload),
  );
  const rowReload = simulateTinfoLoad(
    structuredClone(freed),
    {
      outcome: 'row-calloc',
      width: 3,
      height: 3,
      newTmPointerId: 'tm-3',
    },
  ).state;
  const shortReadReload = simulateTinfoLoad(
    structuredClone(freed),
    {
      outcome: 'short-read',
      width: 2,
      height: 3,
      newTmPointerId: 'tm-4',
    },
  ).state;
  const successfulReload = simulateTinfoLoad(
    structuredClone(freed),
    {
      outcome: 'success',
      width: 1,
      height: 2,
      rawRows: [5],
      newTmPointerId: 'tm-5',
    },
  ).state;
  const repeatedFree = simulateTinfoFree(structuredClone(freed));

  const fixtures = {
    initialZeroState: toE110TinfoFixture(initialZeroState),
    initialMissing: toE110TinfoFixture(initialMissing),
    initialRowFailure: toE110TinfoFixture(initialRowFailure),
    skippedFreeAfterInitialRowFailure: toE110TinfoFixture(skippedFree),
    loaded: toE110TinfoFixture(loaded),
    freed: toE110TinfoFixture(freed),
    fopenReloadAfterFree: toE110TinfoFixture(fopenReload),
    outerCallocReloadAfterFree: toE110TinfoFixture(outerReload),
    rowCallocReloadAfterFree: toE110TinfoFixture(rowReload),
    shortReadReloadAfterFree: toE110TinfoFixture(shortReadReload),
    successfulReloadAfterFree: toE110TinfoFixture(successfulReload),
  };

  recorder.deepEqual(
    'E146.tinfo.initialRowFailure.state',
    fixtures.initialRowFailure,
    {
      hasTinfo: false,
      tiXres: 2,
      tiYres: 2,
      tmPointerId: 'tm-1',
      tmFreed: false,
      tmAllocatedRows: 1,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: 2,
      tmRow0Raw: [0, 0],
    },
  );
  recorder.deepEqual(
    'E146.tinfo.skippedFree.state',
    fixtures.skippedFreeAfterInitialRowFailure,
    fixtures.initialRowFailure,
  );
  recorder.deepEqual(
    'E146.tinfo.loaded.state',
    fixtures.loaded,
    {
      hasTinfo: true,
      tiXres: 2,
      tiYres: 3,
      tmPointerId: 'tm-2',
      tmFreed: false,
      tmAllocatedRows: 3,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: 3,
      tmRow0Raw: [5, 6],
    },
  );
  recorder.deepEqual(
    'E146.tinfo.outerReload.state',
    fixtures.outerCallocReloadAfterFree,
    {
      hasTinfo: true,
      tiXres: 4,
      tiYres: 1,
      tmPointerId: null,
      tmFreed: null,
      tmAllocatedRows: 0,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: null,
      tmRow0Raw: null,
    },
  );
  recorder.equal(
    'E146.tinfo.outerReload.nullPointerHazard',
    outerFreeHazard.state.hazards.includes('null-tm-dereference-at-free-loop'),
    true,
  );
  recorder.deepEqual(
    'E146.tinfo.rowReload.state',
    fixtures.rowCallocReloadAfterFree,
    {
      hasTinfo: true,
      tiXres: 3,
      tiYres: 3,
      tmPointerId: 'tm-3',
      tmFreed: false,
      tmAllocatedRows: 1,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: 3,
      tmRow0Raw: [0, 0, 0],
    },
  );
  recorder.deepEqual(
    'E146.tinfo.shortReadReload.state',
    fixtures.shortReadReloadAfterFree,
    {
      hasTinfo: true,
      tiXres: 2,
      tiYres: 3,
      tmPointerId: 'tm-4',
      tmFreed: false,
      tmAllocatedRows: 3,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: 3,
      tmRow0Raw: [0, 0],
    },
  );
  recorder.deepEqual(
    'E146.tinfo.successfulReload.state',
    fixtures.successfulReloadAfterFree,
    {
      hasTinfo: true,
      tiXres: 1,
      tiYres: 2,
      tmPointerId: 'tm-5',
      tmFreed: false,
      tmAllocatedRows: 2,
      tmFreedAllocatedRows: null,
      tmOuterRowsPresent: 2,
      tmRow0Raw: [5],
    },
  );
  recorder.equal(
    'E146.tinfo.repeatedFree.doubleFreeHazard',
    repeatedFree.state.hazards.includes(
      'repeated-free-and-double-free-re-entry',
    ),
    true,
  );
  recorder.equal(
    'E146.tinfo.repeatedFree.hasTinfoRetained',
    repeatedFree.state.hasTinfo,
    true,
  );
  recorder.equal(
    'E146.tinfo.repeatedFree.tmPointerRetained',
    repeatedFree.state.tmPointerId,
    'tm-2',
  );

  const failureStages = [
    {
      outcome: 'fopen',
      directoryState: 'after-free-or-initial',
      dimensionsUpdated: false,
      fileOpen: false,
      allocationUnwind: false,
      retainsHasTinfoWhenPriorSuccess: true,
    },
    {
      outcome: 'outer-calloc',
      directoryState: 'after-free',
      dimensionsUpdated: true,
      fileOpen: true,
      allocationUnwind: false,
      tmPointerBecomesNull: true,
      hazards: [...outerReload.hazards],
      leaks: [...outerReload.leaks],
    },
    {
      outcome: 'row-calloc',
      directoryState: 'after-free',
      dimensionsUpdated: true,
      fileOpen: true,
      allocationUnwind: false,
      allocatedRowsRetained: rowReload.tmAllocatedRows,
      hazards: [...rowReload.hazards],
      leaks: [...rowReload.leaks],
    },
    {
      outcome: 'short-read',
      directoryState: 'after-free',
      dimensionsUpdated: true,
      fileOpen: true,
      allocationUnwind: false,
      allocatedRowsRetained: shortReadReload.tmAllocatedRows,
      hazards: [...shortReadReload.hazards],
      leaks: [...shortReadReload.leaks],
    },
  ];
  return {
    fixtures,
    rawStates: {
      initialZeroState,
      initialMissing,
      initialRowFailure,
      skippedFree,
      loaded,
      freed,
      fopenReload,
      outerReload,
      rowReload,
      shortReadReload,
      successfulReload,
    },
    outerFreeHazard,
    repeatedFree,
    failureStages,
  };
}

function runGamedScenarios(gamedElf, recorder) {
  const resetZero = resetGamedZoneStatus({ currentZoneId: 0 });
  const reset599 = resetGamedZoneStatus({ currentZoneId: 599 });
  recorder.equal('E146.gamed.reset.zero.slotCount', resetZero.slotCount, 600);
  recorder.equal('E146.gamed.reset.zero.byteSize', resetZero.byteSize, 600);
  recorder.deepEqual(
    'E146.gamed.reset.zero.nonzero',
    resetZero.nonzeroZoneIds,
    [0],
  );
  recorder.deepEqual(
    'E146.gamed.reset.599.nonzero',
    reset599.nonzeroZoneIds,
    [599],
  );
  recorder.equal('E146.gamed.reset.599.zeroCount', reset599.zeroCount, 599);

  const nibbleStatuses = new Array(600).fill(0);
  nibbleStatuses[0] = 1;
  nibbleStatuses[1] = 2;
  nibbleStatuses[2] = 3;
  nibbleStatuses[3] = 15;
  nibbleStatuses[4] = 0;
  nibbleStatuses[5] = 9;
  nibbleStatuses[598] = 10;
  nibbleStatuses[599] = 15;
  const packed = encodeZoneStatusNibbles(nibbleStatuses);
  const unpacked = decodeZoneStatusNibbles(packed);
  const nibbleFixture = {
    statusSlotCount: 600,
    packedByteCount: packed.length,
    packedFirstBytesHex: [
      packed[0], packed[1], packed[2],
    ].map((value) => value.toString(16).padStart(2, '0')),
    packedLastByteHex: packed[299].toString(16).padStart(2, '0'),
    lowEvenSlotHex: (packed[0] & 0x0f).toString(16).padStart(2, '0'),
    highOddSlotHex: ((packed[0] >> 4) & 0x0f)
      .toString(16)
      .padStart(2, '0'),
    roundTripExact: unpacked.every(
      (value, index) => value === nibbleStatuses[index],
    ),
    selectedRoundTrip: [0, 1, 3, 5, 598, 599].map(
      (zoneId) => unpacked[zoneId],
    ),
  };
  recorder.deepEqual('E146.gamed.nibble.fixture', nibbleFixture, {
    statusSlotCount: 600,
    packedByteCount: 300,
    packedFirstBytesHex: ['21', 'f3', '90'],
    packedLastByteHex: 'fa',
    lowEvenSlotHex: '01',
    highOddSlotHex: '02',
    roundTripExact: true,
    selectedRoundTrip: [1, 2, 15, 9, 10, 15],
  });

  const transitionSpecs = [
    ['zero-to-zero', 0, 0, 0],
    ['zero-to-one', 0, 0, 1],
    ['zero-to-257', 0, 0, 257],
    ['one-to-257', 0, 1, 257],
    ['one-to-zero', 0, 1, 0],
    ['reject-zone-negative-one', -1, 0, 1],
    ['reject-zone-600', 600, 0, 1],
    ['reject-zone-65535', 65_535, 0, 1],
  ];
  const transitionFixtures = transitionSpecs.map(
    ([id, zoneId, oldStoredByte, incomingStatusU16]) => {
      const statuses = new Array(600).fill(0);
      if (Number.isInteger(zoneId) && zoneId >= 0 && zoneId < 600) {
        statuses[zoneId] = oldStoredByte;
      }
      const result = applyGamedZoneStatusUpdate({
        statuses,
        dirty: false,
        zoneId,
        incomingStatus: incomingStatusU16,
      });
      if (!result.accepted) {
        return {
          id,
          accepted: result.accepted,
          zoneId: result.zoneId,
          code: result.code,
          validRange: result.validRange,
        };
      }
      return {
        id,
        accepted: true,
        zoneId: result.zoneId,
        oldStoredByte: result.oldStoredByte,
        incomingStatusU16: result.incomingStatusU16,
        changed: result.changed,
        dirtySet: result.dirtySet,
        storedByte: result.storedByte,
        deleteCharsInZone: result.deleteCharsInZone,
        deliverServerAttribute: result.deliverServerAttribute,
      };
    },
  );
  recorder.deepEqual(
    'E146.gamed.transitions.zeroToOne',
    transitionFixtures[1],
    {
      id: 'zero-to-one',
      accepted: true,
      zoneId: 0,
      oldStoredByte: 0,
      incomingStatusU16: 1,
      changed: true,
      dirtySet: true,
      storedByte: 1,
      deleteCharsInZone: true,
      deliverServerAttribute: true,
    },
  );
  recorder.equal(
    'E146.gamed.transitions.reject600',
    transitionFixtures[6].code,
    'ZONE_OUT_OF_RANGE',
  );

  const tickStatuses = new Array(600).fill(0);
  tickStatuses[0] = 1;
  tickStatuses[1] = 2;
  tickStatuses[599] = 15;
  const tickFixture = runGamedTickUpdate({
    statuses: tickStatuses,
    dirty: true,
  });
  const tickContract = {
    statusSlotCount: tickFixture.statusSlotCount,
    dirtyGatePassed: tickFixture.dirtyGatePassed,
    packedByteLength: tickFixture.packedByteLength,
    packedBytesHex: tickFixture.packedBytesHex,
    packedFirstByteHex: tickFixture.packedFirstByteHex,
    packedLastByteHex: tickFixture.packedLastByteHex,
    emittedStatusCount: tickFixture.emittedStatusCount,
    emittedEntries: tickFixture.emittedEntries,
    emittedOnlyNonzero: tickFixture.emittedOnlyNonzero,
    dirtyBefore: tickFixture.dirtyBefore,
    dirtyAfter: tickFixture.dirtyAfter,
    dirtyCleared: tickFixture.dirtyCleared,
    reportQueued: tickFixture.reportQueued,
    reportOpcodeHex: tickFixture.reportOpcodeHex,
    reportPayloadEntryCount: tickFixture.reportPayloadEntryCount,
  };
  recorder.deepEqual('E146.gamed.tick.contract', {
    statusSlotCount: tickContract.statusSlotCount,
    dirtyGatePassed: tickContract.dirtyGatePassed,
    packedByteLength: tickContract.packedByteLength,
    packedFirstByteHex: tickContract.packedFirstByteHex,
    packedLastByteHex: tickContract.packedLastByteHex,
    emittedStatusCount: tickContract.emittedStatusCount,
    emittedEntries: tickContract.emittedEntries,
    emittedOnlyNonzero: tickContract.emittedOnlyNonzero,
    dirtyBefore: tickContract.dirtyBefore,
    dirtyAfter: tickContract.dirtyAfter,
    dirtyCleared: tickContract.dirtyCleared,
    reportQueued: tickContract.reportQueued,
    reportOpcodeHex: tickContract.reportOpcodeHex,
    reportPayloadEntryCount: tickContract.reportPayloadEntryCount,
  }, {
    statusSlotCount: 600,
    dirtyGatePassed: true,
    packedByteLength: 300,
    packedFirstByteHex: '21',
    packedLastByteHex: 'f0',
    emittedStatusCount: 3,
    emittedEntries: [
      { zoneId: 0, storedStatus: 1 },
      { zoneId: 1, storedStatus: 2 },
      { zoneId: 599, storedStatus: 15 },
    ],
    emittedOnlyNonzero: true,
    dirtyBefore: true,
    dirtyAfter: false,
    dirtyCleared: true,
    reportQueued: true,
    reportOpcodeHex: '0xa002',
    reportPayloadEntryCount: 3,
  });
  recorder.equal('E146.gamed.tick.report.opcode', tickFixture.reportOpcodeHex, '0xa002');

  const cleanTick = runGamedTickUpdate({
    statuses: tickStatuses,
    dirty: false,
  });
  recorder.deepEqual('E146.gamed.tick.dirtyGate.contract', {
    dirtyGatePassed: cleanTick.dirtyGatePassed,
    packedByteLength: cleanTick.packedByteLength,
    packedBytesHex: cleanTick.packedBytesHex,
    emittedStatusCount: cleanTick.emittedStatusCount,
    emittedEntries: cleanTick.emittedEntries,
    emittedOnlyNonzero: cleanTick.emittedOnlyNonzero,
    dirtyBefore: cleanTick.dirtyBefore,
    dirtyAfter: cleanTick.dirtyAfter,
    dirtyCleared: cleanTick.dirtyCleared,
    reportQueued: cleanTick.reportQueued,
    reportOpcodeHex: cleanTick.reportOpcodeHex,
    reportPayloadEntryCount: cleanTick.reportPayloadEntryCount,
  }, {
    dirtyGatePassed: false,
    packedByteLength: null,
    packedBytesHex: null,
    emittedStatusCount: 0,
    emittedEntries: [],
    emittedOnlyNonzero: null,
    dirtyBefore: false,
    dirtyAfter: false,
    dirtyCleared: false,
    reportQueued: false,
    reportOpcodeHex: null,
    reportPayloadEntryCount: 0,
  });

  const pulse59 = advanceGamedHeartbeat({
    statuses: tickStatuses,
    dirty: true,
    pulse: 59,
  });
  const pulse60 = advanceGamedHeartbeat({
    statuses: tickStatuses,
    dirty: true,
    pulse: 60,
  });
  const heartbeatContract = (result) => ({
    heartbeatPulse: result.heartbeatPulse,
    heartbeatPulseModulus: result.heartbeatPulseModulus,
    tickInvoked: result.tickInvoked,
    dirtyGatePassed: result.dirtyGatePassed,
    packedByteLength: result.packedByteLength,
    packedFirstByteHex: result.packedFirstByteHex,
    packedLastByteHex: result.packedLastByteHex,
    emittedStatusCount: result.emittedStatusCount,
    emittedEntries: result.emittedEntries,
    emittedOnlyNonzero: result.emittedOnlyNonzero,
    dirtyBefore: result.dirtyBefore,
    dirtyAfter: result.dirtyAfter,
    dirtyCleared: result.dirtyCleared,
    reportDue: result.reportDue,
    reportSent: result.reportSent,
    reportOpcodeHex: result.reportOpcodeHex,
    reportPayloadEntryCount: result.reportPayloadEntryCount,
  });
  recorder.deepEqual(
    'E146.gamed.heartbeat.pulse59.contract',
    heartbeatContract(pulse59),
    {
      heartbeatPulse: 59,
      heartbeatPulseModulus: 60,
      tickInvoked: false,
      dirtyGatePassed: false,
      packedByteLength: null,
      packedFirstByteHex: null,
      packedLastByteHex: null,
      emittedStatusCount: 0,
      emittedEntries: [],
      emittedOnlyNonzero: null,
      dirtyBefore: true,
      dirtyAfter: true,
      dirtyCleared: false,
      reportDue: false,
      reportSent: false,
      reportOpcodeHex: null,
      reportPayloadEntryCount: 0,
    },
  );
  recorder.deepEqual(
    'E146.gamed.heartbeat.pulse60.contract',
    heartbeatContract(pulse60),
    {
      heartbeatPulse: 60,
      heartbeatPulseModulus: 60,
      tickInvoked: true,
      dirtyGatePassed: true,
      packedByteLength: 300,
      packedFirstByteHex: '21',
      packedLastByteHex: 'f0',
      emittedStatusCount: 3,
      emittedEntries: [
        { zoneId: 0, storedStatus: 1 },
        { zoneId: 1, storedStatus: 2 },
        { zoneId: 599, storedStatus: 15 },
      ],
      emittedOnlyNonzero: true,
      dirtyBefore: true,
      dirtyAfter: false,
      dirtyCleared: true,
      reportDue: true,
      reportSent: true,
      reportOpcodeHex: '0xa002',
      reportPayloadEntryCount: 3,
    },
  );

  const emptyTick = runGamedTickUpdate({
    statuses: new Array(600).fill(0),
    dirty: true,
  });
  recorder.equal('E146.gamed.tick.empty.count', emptyTick.emittedStatusCount, 0);
  recorder.equal('E146.gamed.tick.empty.firstByte', emptyTick.packedFirstByteHex, '00');
  recorder.equal('E146.gamed.tick.empty.lastByte', emptyTick.packedLastByteHex, '00');
  recorder.equal('E146.gamed.tick.empty.dirtyCleared', emptyTick.dirtyCleared, true);
  recorder.equal('E146.gamed.tick.empty.reportQueued', emptyTick.reportQueued, false);
  recorder.equal('E146.gamed.tick.empty.reportOpcode', emptyTick.reportOpcodeHex, null);

  const tickDirtyGatePattern = Buffer.from(
    '833d20100908000f8431010000',
    'hex',
  );
  const tickUpdateSlice = gamedElf.sliceVirtual(0x0804afa8, 388);
  recorder.equal(
    'E146.gamed.tickUpdate.dirtyGateOffset',
    tickUpdateSlice.indexOf(tickDirtyGatePattern),
    16,
  );
  const heartbeatPattern = Buffer.from(
    '8b5508c745fc3c00000089d099f77dfc85d27505e860efffff',
    'hex',
  );
  const heartbeatSlice = gamedElf.sliceVirtual(0x0804bfe8, 173);
  recorder.equal(
    'E146.gamed.heartbeat.patternOffset',
    heartbeatSlice.indexOf(heartbeatPattern),
    71,
  );
  const zstatusSymbols = gamedElf.symbols.filter(
    (symbol) => symbol.name === 'zstatus',
  );
  recorder.equal('E146.gamed.zstatus.symbolCount', zstatusSymbols.length, 1);
  recorder.equal(
    'E146.gamed.zstatus.recordBytesFromSymbol',
    zstatusSymbols[0].size / 600,
    1388,
  );
  recorder.equal(
    'E146.gamed.zstatus.totalBytes',
    zstatusSymbols[0].size,
    832_800,
  );

  return {
    reset: { zero: resetZero, 599: reset599 },
    nibbleFixture,
    transitionFixtures,
    tickContract,
    emptyTick,
    pulseChecks: { pulse59, pulse60 },
    tickDirtyGate: {
      offsetWithinTickUpdate: 16,
      bytesHex: tickDirtyGatePattern.toString('hex'),
    },
    heartbeatPattern: {
      offsetWithinHeartbeat: 71,
      bytesHex: heartbeatPattern.toString('hex'),
    },
    storage: {
      slotCount: 600,
      recordBytes: 1388,
      dirtyNibbleBytes: 300,
      zstatusSymbol: {
        address: hex(zstatusSymbols[0].value),
        size: zstatusSymbols[0].size,
      },
    },
  };
}

function compactTicketEvaluation(result) {
  return {
    ok: result.ok,
    code: result.code,
    consumes: result.consumes,
    inventoryMutated: result.inventoryMutated,
    inventoryItemId: result.inventoryItemId,
    mutation: result.mutation,
    skippedMatches: result.skippedMatches,
    defectApplied: result.defectApplied,
    defectPolicy: result.defectPolicy,
    scanCapacity: result.scanCapacity,
  };
}

function traceOrder(trace, entries) {
  const positions = entries.map((entry) => trace.indexOf(entry));
  return {
    entries,
    positions,
    ordered:
      positions.every((position) => position >= 0)
      && positions.every(
        (position, index) => index === 0 || positions[index - 1] < position,
      ),
  };
}

export const TRAVEL_OVERVIEW_STAT_FIELDS = Object.freeze([
  'nodes',
  'edges',
  'starterVillages',
  'zoningPointEdges',
  'combinedZoneMappingEdges',
  'serverEvidenceEdges',
  'webDerivedEdges',
  'ticketRequiredEdges',
  'ticketRequiredDirections',
]);

export function buildTravelNetworkStatistics({
  nodes = [],
  edges = [],
  starterVillages = [],
} = {}) {
  const edgeRows = edges.map((edge) => ({
    pairKey: edge.pairKey,
    id: edge.id,
    zones: edge.zones,
    kind: edge.kind,
    source: edge.source,
    webDerived: Boolean(edge.webDerived),
    directZoningPoint: Boolean(edge.directZoningPoint),
    combinedZoneMapping: Boolean(edge.combinedZoneMapping),
    ticketRequired: Boolean(edge.ticketRequired),
    directions: edge.directions.map((direction) => ({
      id: direction.id,
      zpid: direction.zpid ?? null,
      ticket: {
        required: Boolean(direction.ticket.required),
        needItemId: direction.ticket.needItemId ?? 0,
        needItemType: direction.ticket.needItemType ?? null,
      },
    })),
  }));
  const flatDirections = edgeRows.flatMap((edge) => edge.directions);
  const ticketDirections = flatDirections.filter(
    (direction) => direction.ticket.required,
  );
  const stats = {
    nodes: nodes.length,
    edges: edgeRows.length,
    starterVillages: starterVillages.length,
    zoningPointEdges: edgeRows.filter((edge) => edge.directZoningPoint).length,
    combinedZoneMappingEdges: edgeRows.filter(
      (edge) => edge.combinedZoneMapping,
    ).length,
    serverEvidenceEdges: edgeRows.filter((edge) => !edge.webDerived).length,
    webDerivedEdges: edgeRows.filter((edge) => edge.webDerived).length,
    ticketRequiredEdges: edgeRows.filter((edge) => edge.ticketRequired).length,
    ticketRequiredDirections: ticketDirections.length,
    directedDirections: flatDirections.length,
  };
  return {
    edgeRows,
    flatDirections,
    ticketDirections,
    stats,
  };
}

export function reconcileTravelNetworkStatistics(
  computedStats,
  overviewStats,
) {
  if (!computedStats || typeof computedStats !== 'object') {
    throw new TypeError('computedStats must be an object');
  }
  if (!overviewStats || typeof overviewStats !== 'object') {
    throw new TypeError('overviewStats must be an object');
  }
  const computedFields = Object.keys(computedStats).sort();
  const overviewFields = Object.keys(overviewStats).sort();
  const knownFields = new Set(TRAVEL_OVERVIEW_STAT_FIELDS);
  const missingOverviewFields = TRAVEL_OVERVIEW_STAT_FIELDS.filter(
    (field) => !Object.hasOwn(overviewStats, field),
  );
  const missingComputedFields = TRAVEL_OVERVIEW_STAT_FIELDS.filter(
    (field) => !Object.hasOwn(computedStats, field),
  );
  const unexpectedOverviewFields = overviewFields.filter(
    (field) => !knownFields.has(field),
  );
  const extraComputedFields = computedFields.filter(
    (field) => !knownFields.has(field),
  );
  const comparedFields = TRAVEL_OVERVIEW_STAT_FIELDS.filter(
    (field) => (
      Object.hasOwn(computedStats, field)
      && Object.hasOwn(overviewStats, field)
    ),
  );
  const mismatches = comparedFields
    .filter((field) => computedStats[field] !== overviewStats[field])
    .map((field) => ({
      field,
      computed: computedStats[field],
      overview: overviewStats[field],
    }));
  return {
    overviewSource: 'getTravelOverview().stats',
    comparedFields,
    comparedFieldCount: comparedFields.length,
    mismatchCount: mismatches.length,
    mismatches,
    missingOverviewFields,
    missingComputedFields,
    unexpectedOverviewFields,
    extraComputedFields,
    matches: (
      mismatches.length === 0
      && missingOverviewFields.length === 0
      && missingComputedFields.length === 0
      && unexpectedOverviewFields.length === 0
    ),
  };
}

function runTravelScenarios(recorder, { network, overview }) {
  const validationSpecs = [
    ['199', '599'],
    ['599', '199'],
    ['499', '410'],
    ['410', '499'],
    ['199', '399'],
    ['199', '199'],
    ['120', '131'],
    ['999', '199'],
  ];
  const fullValidations = validationSpecs.map(([from, to]) => ({
    from,
    to,
    validation: validateTravel(from, to),
  }));
  const validations = Object.fromEntries(fullValidations.map((entry) => [
    `${entry.from}->${entry.to}`,
    compactValidation(entry.validation),
  ]));
  recorder.equal('E146.travel.validation.199to599.code', validations['199->599'].code, 'OK');
  recorder.equal(
    'E146.travel.validation.199to599.ticketItem',
    validations['199->599'].ticket.needItemId,
    2031,
  );
  recorder.equal(
    'E146.travel.validation.599to199.ticketItem',
    validations['599->199'].ticket.needItemId,
    2030,
  );
  recorder.equal(
    'E146.travel.validation.499to410.edge',
    validations['499->410'].edgeId,
    '499<->410',
  );
  recorder.equal(
    'E146.travel.validation.199to399.code',
    validations['199->399'].code,
    'TRAVEL_NOT_ADJACENT',
  );
  recorder.equal(
    'E146.travel.validation.199to199.code',
    validations['199->199'].code,
    'ALREADY_THERE',
  );
  recorder.equal(
    'E146.travel.validation.999to199.code',
    validations['999->199'].code,
    'CURRENT_ZONE_NOT_PLAYABLE',
  );

  const travelNetworkSummary = buildTravelNetworkStatistics(network);
  const {
    edgeRows,
    flatDirections,
    ticketDirections,
    stats,
  } = travelNetworkSummary;
  const overviewReconciliation = reconcileTravelNetworkStatistics(
    stats,
    overview.stats,
  );
  recorder.deepEqual('E146.travel.network.stats', stats, {
    nodes: 17,
    edges: 18,
    starterVillages: 3,
    zoningPointEdges: 17,
    combinedZoneMappingEdges: 1,
    serverEvidenceEdges: 18,
    webDerivedEdges: 0,
    ticketRequiredEdges: 1,
    ticketRequiredDirections: 2,
    directedDirections: 36,
  });
  recorder.equal(
    'E146.travel.network.overview.comparedFieldCount',
    overviewReconciliation.comparedFieldCount,
    TRAVEL_OVERVIEW_STAT_FIELDS.length,
  );
  recorder.deepEqual(
    'E146.travel.network.overview.mismatches',
    overviewReconciliation.mismatches,
    [],
  );
  recorder.deepEqual(
    'E146.travel.network.overview.extraComputedFields',
    overviewReconciliation.extraComputedFields,
    ['directedDirections'],
  );
  recorder.equal(
    'E146.travel.network.overview.matches',
    overviewReconciliation.matches,
    true,
  );
  recorder.deepEqual(
    'E146.travel.network.nodeIds',
    sortedUniqueNumbers(network.nodes.map((node) => Number(node.id))),
    [...ACTIVE17_IDS],
  );
  recorder.deepEqual(
    'E146.travel.network.ticketDirections',
    ticketDirections,
    [
      {
        id: '199->599',
        zpid: 112,
        ticket: { required: true, needItemId: 2031, needItemType: 2 },
      },
      {
        id: '599->199',
        zpid: 111,
        ticket: { required: true, needItemId: 2030, needItemType: 2 },
      },
    ],
  );
  const starterRows = network.starterVillages.map((village) => ({
    zoneId: village.zoneId,
    portalId: village.portalId,
    legacyZoneId: village.legacyZoneId,
    realmId: village.realmId,
    createLocationId: village.createLocationId,
    villageName: village.villageName,
  }));
  recorder.deepEqual('E146.travel.starters', starterRows, [
    {
      zoneId: '199',
      portalId: 10101,
      legacyZoneId: '101',
      realmId: 1,
      createLocationId: 1,
      villageName: '图本萨',
    },
    {
      zoneId: '299',
      portalId: 20101,
      legacyZoneId: '201',
      realmId: 2,
      createLocationId: 3,
      villageName: '维奥瓦',
    },
    {
      zoneId: '399',
      portalId: 30101,
      legacyZoneId: '301',
      realmId: 3,
      createLocationId: 5,
      villageName: '兰蒂',
    },
  ]);

  const ticket199to599 = fullValidations[0].validation.ticket;
  const nonRequiredTicket = fullValidations[2].validation.ticket;
  const qty2Inventory = [
    { id: 11, item_key: '2031', quantity: 2, slot: 0, equipped_slot: 0 },
  ];
  const ticketEvaluationCases = {
    notRequired: evaluateTravelTicket({
      ticket: nonRequiredTicket,
      inventory: [],
    }),
    missing: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [],
    }),
    wrongItem: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [
        { id: 12, item_key: '1001', quantity: 1, slot: 0, equipped_slot: 0 },
      ],
    }),
    slotMissing: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [
        { id: 11, item_key: '2031', quantity: 2, slot: 0, equipped_slot: 1 },
      ],
    }),
    quantityTwo: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: qty2Inventory,
    }),
    quantityOne: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [
        { id: 11, item_key: '2031', quantity: 1, slot: 0, equipped_slot: 0 },
      ],
    }),
    quantityZeroCompat: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [
        { id: 11, item_key: '2031', quantity: 0, slot: 0, equipped_slot: 0 },
      ],
    }),
    quantityZeroRepaired: evaluateTravelTicket({
      ticket: ticket199to599,
      defectPolicy: 'repaired',
      inventory: [
        { id: 11, item_key: '2031', quantity: 0, slot: 0, equipped_slot: 0 },
      ],
    }),
    checkedOnly: evaluateTravelTicket({
      ticket: { ...ticket199to599, needItemType: 1 },
      inventory: qty2Inventory,
    }),
    skipFirstDuplicate: evaluateTravelTicket({
      ticket: ticket199to599,
      legacySkipOneBasedIndex: 1,
      inventory: [
        { id: 11, item_key: '2031', quantity: 2, slot: 0, equipped_slot: 0 },
        { id: 12, item_key: '2031', quantity: 3, slot: 1, equipped_slot: 0 },
      ],
    }),
    beyondScanCapacity: evaluateTravelTicket({
      ticket: ticket199to599,
      inventory: [
        ...Array.from({ length: 131 }, (_, index) => ({
          id: 1000 + index,
          item_key: '1001',
          quantity: 1,
          slot: index,
          equipped_slot: 0,
        })),
        { id: 99, item_key: '2031', quantity: 1, slot: 0, equipped_slot: 0 },
      ],
    }),
  };
  const ticketEvaluations = Object.fromEntries(
    Object.entries(ticketEvaluationCases).map(([key, value]) => [
      key,
      compactTicketEvaluation(value),
    ]),
  );
  recorder.equal(
    'E146.travel.ticket.notRequired.code',
    ticketEvaluationCases.notRequired.code,
    'TRAVEL_TICKET_NOT_REQUIRED',
  );
  recorder.equal(
    'E146.travel.ticket.missing.code',
    ticketEvaluationCases.missing.code,
    'TRAVEL_TICKET_MISSING',
  );
  recorder.equal(
    'E146.travel.ticket.slotMissing.code',
    ticketEvaluationCases.slotMissing.code,
    'TRAVEL_TICKET_SLOT_MISSING',
  );
  recorder.equal(
    'E146.travel.ticket.quantityTwo.consumes',
    ticketEvaluationCases.quantityTwo.consumes,
    true,
  );
  recorder.deepEqual(
    'E146.travel.ticket.quantityTwo.mutation',
    ticketEvaluationCases.quantityTwo.mutation,
    {
      kind: 'decrement-quantity',
      inventoryItemId: 11,
      rowIndex: 0,
      previousQuantity: 2,
      resultingQuantity: 1,
      clearsSlotMapping: false,
    },
  );
  recorder.equal(
    'E146.travel.ticket.quantityOne.mutationKind',
    ticketEvaluationCases.quantityOne.mutation.kind,
    'remove-record',
  );
  recorder.equal(
    'E146.travel.ticket.quantityZeroCompat.underflow',
    ticketEvaluationCases.quantityZeroCompat.mutation.resultingQuantity,
    65_535,
  );
  recorder.equal(
    'E146.travel.ticket.quantityZeroRepaired.code',
    ticketEvaluationCases.quantityZeroRepaired.code,
    'TRAVEL_TICKET_INVALID_QUANTITY',
  );
  recorder.equal(
    'E146.travel.ticket.checkedOnly.consumes',
    ticketEvaluationCases.checkedOnly.consumes,
    false,
  );
  recorder.equal(
    'E146.travel.ticket.skipFirst.inventoryItem',
    ticketEvaluationCases.skipFirstDuplicate.inventoryItemId,
    12,
  );
  recorder.deepEqual(
    'E146.travel.ticket.skipFirst.skipped',
    ticketEvaluationCases.skipFirstDuplicate.skippedMatches,
    [1],
  );
  recorder.equal(
    'E146.travel.ticket.scanCapacity.code',
    ticketEvaluationCases.beyondScanCapacity.code,
    'TRAVEL_TICKET_MISSING',
  );

  const safepointCases = {
    boundaryEligible: resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '999',
      z: -500,
      validationFailed: true,
    }),
    aboveThreshold: resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '999',
      z: -499,
      validationFailed: true,
    }),
    nonWhitelist: resolveTravelSafepoint({
      currentZoneId: '410',
      destinationZoneId: '999',
      z: -500,
      validationFailed: true,
    }),
    sameDestination: resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '121',
      z: -600,
      validationFailed: false,
    }),
    handoffSucceeded: resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '999',
      z: -600,
      validationFailed: true,
      handoffSucceeded: true,
    }),
    missingZ: resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '999',
      z: null,
      validationFailed: true,
    }),
  };
  recorder.equal('E146.travel.safepoint.boundary.eligible', safepointCases.boundaryEligible.eligible, true);
  recorder.equal('E146.travel.safepoint.boundary.target', safepointCases.boundaryEligible.targetZoneId, '121');
  recorder.equal('E146.travel.safepoint.above.eligible', safepointCases.aboveThreshold.eligible, false);
  recorder.equal('E146.travel.safepoint.nonWhitelist.eligible', safepointCases.nonWhitelist.eligible, false);
  recorder.equal('E146.travel.safepoint.sameDestination.trigger', safepointCases.sameDestination.trigger, 'destination-current');
  recorder.equal('E146.travel.safepoint.sameDestination.eligible', safepointCases.sameDestination.eligible, true);
  recorder.equal('E146.travel.safepoint.handoff.eligible', safepointCases.handoffSucceeded.eligible, false);
  recorder.equal('E146.travel.safepoint.missingZ.eligible', safepointCases.missingZ.eligible, false);

  const ticketEvaluationForModel = {
    ok: true,
    consumes: true,
    code: 'OK',
  };
  const transactions = {
    successPlain: simulateTravelTransaction(),
    successWithTicket: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' }, direction: {} },
      ticketEvaluation: ticketEvaluationForModel,
      initialRuntime: '199',
      destinationRuntime: '599',
      initialTicketQuantity: 3,
    }),
    validationFailNoSafepoint: simulateTravelTransaction({
      validation: { ok: false, code: 'TRAVEL_NOT_ADJACENT' },
      safepointEligible: false,
    }),
    validationFailWithSafepoint: simulateTravelTransaction({
      validation: { ok: false, code: 'TRAVEL_NOT_ADJACENT' },
      safepointEligible: true,
    }),
    missingTicket: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' } },
      ticketEvaluation: {
        ok: false,
        consumes: false,
        code: 'TRAVEL_TICKET_MISSING',
      },
    }),
    persistFailsBeforeConsume: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' } },
      ticketEvaluation: ticketEvaluationForModel,
      persistSucceeds: false,
      initialTicketQuantity: 3,
    }),
    consumeThrowsBeforeMutation: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' } },
      ticketEvaluation: ticketEvaluationForModel,
      consumeMode: 'throw-before-mutation',
      initialTicketQuantity: 3,
    }),
    consumeThrowsAfterMutation: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' } },
      ticketEvaluation: ticketEvaluationForModel,
      consumeMode: 'throw-after-mutation',
      initialTicketQuantity: 3,
    }),
    teleportFailsAfterConsume: simulateTravelTransaction({
      validation: { ok: true, code: 'OK', to: { id: '599' } },
      ticketEvaluation: ticketEvaluationForModel,
      teleportSucceeds: false,
      initialTicketQuantity: 3,
    }),
    guardFails: simulateTravelTransaction({ guardsPass: false }),
  };
  const plainOrder = traceOrder(transactions.successPlain.trace, [
    'guards:alive-cast-gate-range-in-flight',
    'set-translocate',
    'validateTravel',
    'lookup-destination-runtime',
    'read-inventory-and-evaluateTravelTicket',
    'project-arrival-and-findSafeArrivalPoint',
    'persistConnection:before-switch',
    'teleportCharacter:destination-write',
    'clear-old-aggro-and-remove-old-entity',
    'switch-connection-runtime-character-entity-position',
    'add-new-entity-and-ensureMobRuntime',
    'send-travel.arrived',
    'broadcast-old-and-destination-snapshots',
    'finally-clear-translocate',
  ]);
  recorder.equal('E146.travel.transaction.successPlain.ok', transactions.successPlain.ok, true);
  recorder.equal(
    'E146.travel.transaction.successPlain.order',
    plainOrder.ordered,
    true,
  );
  recorder.equal(
    'E146.travel.transaction.successWithTicket.quantity',
    transactions.successWithTicket.ticketQuantity,
    2,
  );
  recorder.equal(
    'E146.travel.transaction.successWithTicket.consumed',
    transactions.successWithTicket.ticketConsumed,
    true,
  );
  recorder.equal(
    'E146.travel.transaction.noSafepoint.position',
    transactions.validationFailNoSafepoint.safepointApplied,
    false,
  );
  recorder.equal(
    'E146.travel.transaction.safepoint.applied',
    transactions.validationFailWithSafepoint.safepointApplied,
    true,
  );
  recorder.deepEqual(
    'E146.travel.transaction.safepoint.position',
    transactions.validationFailWithSafepoint.finalPosition,
    { x: 1, y: 2 },
  );
  recorder.equal(
    'E146.travel.transaction.missingTicket.code',
    transactions.missingTicket.errorCode,
    'TRAVEL_TICKET_MISSING',
  );
  recorder.equal(
    'E146.travel.transaction.persistFail.notConsumed',
    transactions.persistFailsBeforeConsume.ticketConsumed,
    false,
  );
  recorder.equal(
    'E146.travel.transaction.consumeBefore.quantity',
    transactions.consumeThrowsBeforeMutation.ticketQuantity,
    3,
  );
  recorder.equal(
    'E146.travel.transaction.consumeAfter.consumed',
    transactions.consumeThrowsAfterMutation.ticketConsumed,
    true,
  );
  recorder.equal(
    'E146.travel.transaction.consumeAfter.defect',
    transactions.consumeThrowsAfterMutation.defect,
    'consume-mutated-then-threw',
  );
  recorder.equal(
    'E146.travel.transaction.consumeAfter.refunded',
    transactions.consumeThrowsAfterMutation.ticketRefunded,
    false,
  );
  recorder.equal(
    'E146.travel.transaction.teleportFail.consumed',
    transactions.teleportFailsAfterConsume.ticketConsumed,
    true,
  );
  recorder.equal(
    'E146.travel.transaction.teleportFail.persistedOldPosition',
    transactions.teleportFailsAfterConsume.persistedOldPositionBeforeFailure,
    true,
  );
  recorder.equal(
    'E146.travel.transaction.guard.code',
    transactions.guardFails.errorCode,
    'GUARD_REJECTED',
  );
  recorder.equal(
    'E146.travel.transaction.allLockCleared',
    Object.values(transactions).every((entry) => entry.lockCleared === true),
    true,
  );

  return {
    network: {
      schemaVersion: network.schemaVersion,
      stats,
      overviewReconciliation,
      nodes: network.nodes.map((node) => ({
        id: node.id,
        name: node.name,
        role: node.role,
        countryId: node.countryId,
        starterVillage: Boolean(node.starterVillage),
        portalId: node.portalId ?? null,
        arrival: node.arrival,
        spawnSource: node.spawnSource ?? null,
      })),
      edges: edgeRows,
      starters: starterRows,
    },
    validations,
    ticketEvaluations,
    safepointCases,
    transactions,
    transactionTraceOrder: plainOrder,
  };
}

function runClientSessionScenarios(recorder) {
  const scenarios = {
    success: simulateClientSessionTransition(),
    enterWorldFail: simulateClientSessionTransition({
      enterWorldOutcome: 'fail',
    }),
    pendingStale: simulateClientSessionTransition({
      enterWorldOutcome: 'pending-stale',
    }),
    activeEnterWorldsZero: simulateClientSessionTransition({
      activeEnterWorlds: 0,
    }),
  };
  const successOrder = traceOrder(scenarios.success.trace, [
    'handleTravelArrived:clear-travel-state',
    'startGameSession:sessionGeneration-increment',
    'startGameSession:set-destination-world-gameActive-true-gameReady-false',
    'disposeRenderer:old-instance-dispose',
    'createWorldRenderer',
    'await-enterWorld',
    'enterWorld-success-and-generation-current',
  ]);
  recorder.equal('E146.session.success.gameReady', scenarios.success.gameReady, true);
  recorder.equal('E146.session.success.oldRendererDisposed', scenarios.success.rendererDisposed, true);
  recorder.equal('E146.session.success.order', successOrder.ordered, true);
  recorder.equal('E146.session.success.oldInstancesCleared', scenarios.success.oldInstanceTerrainEntries, 0);
  recorder.equal('E146.session.success.gameGeneration', scenarios.success.sessionGeneration, 8);
  recorder.equal(
    'E146.session.enterWorldFail.errorVisible',
    scenarios.enterWorldFail.errorVisible,
    true,
  );
  recorder.equal(
    'E146.session.enterWorldFail.oldRendererRolledBack',
    scenarios.enterWorldFail.oldRendererRolledBack,
    false,
  );
  recorder.equal(
    'E146.session.enterWorldFail.gameReady',
    scenarios.enterWorldFail.gameReady,
    false,
  );
  recorder.equal(
    'E146.session.pendingStale.stale',
    scenarios.pendingStale.newRendererStale,
    true,
  );
  recorder.equal('E146.session.pendingStale.gameReady', scenarios.pendingStale.gameReady, false);
  recorder.equal(
    'E146.session.activeZero.stale',
    scenarios.activeEnterWorldsZero.newRendererStale,
    true,
  );
  recorder.equal(
    'E146.session.activeZero.gameReady',
    scenarios.activeEnterWorldsZero.gameReady,
    false,
  );
  return { scenarios, successOrder };
}

const SOURCE_ANCHOR_SPECS = Object.freeze([
  { id: 'travel.network.export', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'active17-travel-graph-export', needle: 'export function getTravelNetwork() {' },
  { id: 'travel.network.validate', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'travel-validation-entry', needle: 'export function validateTravel(' },
  { id: 'travel.network.ticketEvaluate', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'travel-ticket-evaluator', needle: 'export function evaluateTravelTicket({' },
  { id: 'travel.network.safepoint', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'travel-safepoint-rule', needle: 'export function resolveTravelSafepoint({' },
  { id: 'travel.network.safepointRule', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'safepoint-whitelist-threshold', needle: 'const TRAVEL_SAFEPOINT = Object.freeze({' },
  { id: 'travel.network.ticketScanCapacity', key: 'travelNetwork', path: 'gayax-web/src/travel-network.js', role: 'bounded-ticket-scan', needle: 'export const ITEM_SCAN_CAPACITY = 131;' },

  { id: 'realtime.travel.aliveGuard', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-alive-guard', needle: '    if (!this.requireAlive(connection)) {', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.castGuard', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-cast-guard', needle: '    if (!this.requireNotCasting(connection, now)) {', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.inFlightGuard', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-translocate-lock-guard', needle: '    if (connection.translocate !== null && connection.translocate !== undefined) {', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.setTranslocate', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-set-in-flight-lock', needle: '      connection.translocate = {', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.validate', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-validate-call', needle: '      const validation = validateTravel(currentZoneId, destinationZoneId);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.validationFailureSend', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-validation-failure-send', needle: '        this.sendError(connection, validation.code, validation.message);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.destinationLookup', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-destination-runtime-lookup', needle: '      const destinationRuntime = this.runtimes.get(validation.to.id);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.ticketEvaluate', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-ticket-evaluation-call', needle: '        ticketEvaluation = evaluateTravelTicket({', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.ticketFailureSend', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-ticket-failure-send', needle: '          ticketEvaluation.message,', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.persistBeforeSwitch', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-persist-before-runtime-switch', needle: '      if (!this.persistConnection(connection)) {', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.consumeTicket', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-conditional-ticket-consume', needle: '          this.db.consumeInventoryItem(', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.teleportCharacter', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-destination-persist', needle: "        character = typeof this.db.teleportCharacter === 'function'", scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.clearOldAggro', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-clear-old-runtime-aggro', needle: '      oldRuntime.mobRuntime?.clearAggroForPlayer(connection.entity.id, now);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.removeOldEntity', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-remove-old-runtime-entity', needle: '      oldRuntime.entities.delete(connection.entity.id);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.runtimeSwitch', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-switch-connection-runtime', needle: '      connection.runtime = destinationRuntime;', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.addDestinationEntity', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-add-destination-runtime-entity', needle: '      destinationRuntime.entities.set(connection.entity.id, connection.entity);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.sendArrived', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-send-arrived-after-handoff', needle: "        'travel.arrived',", scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.broadcastOld', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-broadcast-old-runtime', needle: '      this.broadcastSnapshot(oldRuntime);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.broadcastDestination', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-broadcast-destination-runtime', needle: '      this.broadcastSnapshot(destinationRuntime);', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.travel.finallyClear', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'travel-finally-clear-in-flight-lock', needle: '      connection.translocate = null;', scopeStart: '  handleTravel(', scopeEnd: '  handleMobAttack(' },
  { id: 'realtime.safepoint.resolve', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-failure-resolver-call', needle: '    const safepoint = resolveTravelSafepoint({', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.eligibility', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-eligibility-guard', needle: '    if (!safepoint.eligible || !connection.entity || !connection.runtime) {', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.clearOldAggro', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-clear-old-runtime-aggro', needle: '      oldRuntime.mobRuntime?.clearAggroForPlayer(', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.persist', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-persist', needle: '    this.persistConnection(connection);', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.sendArrived', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-send-arrived', needle: "      'travel.arrived',", scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.broadcastOld', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-broadcast-old-runtime', needle: '    this.broadcastSnapshot(oldRuntime);', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },
  { id: 'realtime.safepoint.broadcastTarget', key: 'realtime', path: 'gayax-web/src/realtime.js', role: 'safepoint-broadcast-target-runtime', needle: '      this.broadcastSnapshot(targetRuntime);', scopeStart: '  applyTravelSafepointAfterFailure(', scopeEnd: '  handleTravel(' },

  { id: 'gameApp.travelArrived.clearReady', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'arrival-clear-travel-ready', needle: '  state.travelReadyAt = 0;', scopeStart: 'async function handleTravelArrived(payload) {', scopeEnd: 'function handleServerError(payload) {' },
  { id: 'gameApp.travelArrived.clearPending', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'arrival-clear-pending-travel', needle: '  state.travelPendingId = null;', scopeStart: 'async function handleTravelArrived(payload) {', scopeEnd: 'function handleServerError(payload) {' },
  { id: 'gameApp.travelArrived.awaitSession', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'arrival-await-startGameSession', needle: '  await startGameSession(payload);', scopeStart: 'async function handleTravelArrived(payload) {', scopeEnd: 'function handleServerError(payload) {' },
  { id: 'gameApp.travelArrived.worldGuard', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'arrival-ready-world-guard', needle: "    || state.world?.id !== String(payload.world?.id ?? '')", scopeStart: 'async function handleTravelArrived(payload) {', scopeEnd: 'function handleServerError(payload) {' },
  { id: 'gameApp.travelArrived.announce', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'arrival-announce-after-session-ready', needle: "  announceZoneEntry(payload, { mode: 'travel' });", scopeStart: 'async function handleTravelArrived(payload) {', scopeEnd: 'function handleServerError(payload) {' },
  { id: 'gameApp.session.generationIncrement', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-generation-increment', needle: '  state.sessionGeneration += 1;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.generationCapture', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-generation-capture', needle: '  const sessionGeneration = state.sessionGeneration;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.gameActiveTrue', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-game-active-before-load', needle: '  state.gameActive = true;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.gameReadyFalse', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-game-ready-false-before-load', needle: '  state.gameReady = false;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.worldAssign', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-destination-world-assignment', needle: '  state.world = payload.world;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.disposeStages', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-dispose-character-stages', needle: '  disposeCharacterStages();', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.showGameView', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-show-game-view', needle: "  showView('game');", scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.disposeRendererCall', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-dispose-old-renderer-first', needle: '    disposeRenderer();', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.createRenderer', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-create-destination-renderer', needle: '    state.renderer = createWorldRenderer({', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.enterWorld', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-await-renderer-enterWorld', needle: '    await state.renderer.enterWorld(payload.world, actorSnapshot());', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.staleGuard', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-post-await-stale-guard', needle: '    if (\n      !state.gameActive\n      || state.sessionGeneration !== sessionGeneration\n      || state.world?.id !== payload.world.id\n    ) {', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.gameReadyTrue', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-game-ready-after-success', needle: '    state.gameReady = true;', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.catch', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-catch-without-rollback', needle: '  } catch (error) {', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.session.showError', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'session-show-error-after-generation-check', needle: '      showGameError(error);', scopeStart: 'async function startGameSession(payload) {', scopeEnd: 'function disposeRenderer() {' },
  { id: 'gameApp.dispose.capture', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'dispose-renderer-capture-instance', needle: '  const renderer = state.renderer;', scopeStart: 'function disposeRenderer() {', scopeEnd: 'function showGameError(error) {' },
  { id: 'gameApp.dispose.nullStateFirst', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'dispose-renderer-null-state-before-dispose', needle: '  state.renderer = null;', scopeStart: 'function disposeRenderer() {', scopeEnd: 'function showGameError(error) {' },
  { id: 'gameApp.dispose.callInstance', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'dispose-renderer-call-instance-dispose', needle: '    renderer.dispose();', scopeStart: 'function disposeRenderer() {', scopeEnd: 'function showGameError(error) {' },
  { id: 'gameApp.error.gameReadyFalse', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'show-game-error-clears-ready', needle: '  state.gameReady = false;', scopeStart: 'function showGameError(error) {', scopeEnd: 'function applyWorldSnapshot(payload) {' },
  { id: 'gameApp.error.loadingHidden', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'show-game-error-hides-loading', needle: "  $('#gameLoading').hidden = true;", scopeStart: 'function showGameError(error) {', scopeEnd: 'function applyWorldSnapshot(payload) {' },
  { id: 'gameApp.error.visible', key: 'gameApp', path: 'gayax-web/public/game-app.js', role: 'show-game-error-reveals-error-panel', needle: "  $('#gameError').hidden = false;", scopeStart: 'function showGameError(error) {', scopeEnd: 'function applyWorldSnapshot(payload) {' },

  { id: 'worldRenderer.enter.disposedGuard', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-disposed-guard', needle: '    if (disposed) {', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.generationIncrement', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-generation-increment', needle: '    generation += 1;', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.generationCapture', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-generation-capture', needle: '    const requestGeneration = generation;', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.readyFalse', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-ready-false', needle: '    ready = false;', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.clearTerrain', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-clear-instance-terrain', needle: '    clearTerrainEntries();', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.worldAssign', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-assign-world', needle: '    world = worldInput;', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.loadRequiredPatches', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-await-required-patches', needle: '    await loadRequiredPatches(required, requestGeneration);', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.postTerrainCenter', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-ready-after-patches', needle: '    lastCenterKey = center.key;', scopeStart: '  async function enterWorld(worldInput, actorsInput = {}) {', scopeEnd: '  function setActors(actorsInput = {}) {' },
  { id: 'worldRenderer.enter.preloadEnvironment', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-enter-preload-environment-after-terrain', needle: '      preloadEnvironmentAssets({ awaitLoads: true }),', scopeStart: '    lastCenterKey = center.key;\n    scheduleStreaming(true);', scopeEnd: '    if (requestGeneration !== generation || disposed) {\n      return { terrainAvailable: true, fallback: false, stale: true };' },
  { id: 'worldRenderer.dispose.flag', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-flag-first', needle: '    disposed = true;', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.generation', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-generation-increment', needle: '    generation += 1;', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.clearTerrain', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-clear-instance-terrain', needle: '    clearTerrainEntries();', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.clearCharacters', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-clear-character-models', needle: '    characterModelCache.clear();', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.clearEnvironment', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-clear-environment-models', needle: '    environmentModelCache.clear();', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.resourcesNull', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-null-gl-resources', needle: '    resources = null;', scopeStart: '  function dispose() {', scopeEnd: '  return {' },
  { id: 'worldRenderer.dispose.worldNull', key: 'worldRenderer', path: 'gayax-web/public/world-renderer.js', role: 'renderer-dispose-null-world', needle: '    world = null;', scopeStart: '  function dispose() {', scopeEnd: '  return {' },

  { id: 'terrain.cache.tinfo', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'module-level-tinfo-cache', needle: 'const tinfoCache = new Map();' },
  { id: 'terrain.cache.height', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'module-level-height-cache', needle: 'const heightCache = new Map();' },
  { id: 'terrain.cache.collision', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'module-level-collision-cache', needle: 'const collisionSnapshotCache = new Map();' },
  { id: 'terrain.sizeGuard', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'raw-size-validation-before-cache', needle: 'if (buffer.length !== expectedSize)' },
  { id: 'terrain.getTerrain', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'terrain-zone-lookup', needle: 'export function getTerrain(zoneId) {' },
  { id: 'terrain.getTinfo', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'terrain-tinfo-loader', needle: 'export function getTerrainTinfo(terrain) {' },
  { id: 'terrain.collisionSnapshot', key: 'terrain', path: 'gayax-web/src/terrain.js', role: 'terrain-collision-snapshot-cache-reader', needle: 'export function terrainCollisionSnapshot(terrain) {' },

  { id: 'environment.cache.archive', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-archive-cache', needle: 'let cachedArchive = null;' },
  { id: 'environment.cache.manifest', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-manifest-cache', needle: 'let cachedManifest = null;' },
  { id: 'environment.cache.summary', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-summary-cache', needle: 'let cachedSummary = null;' },
  { id: 'environment.cache.manifestSummary', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-manifest-summary-cache', needle: 'let cachedManifestSummary = null;' },
  { id: 'environment.cache.mesh', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-mesh-cache', needle: 'const meshCache = new Map();' },
  { id: 'environment.cache.sceneLayout', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'module-level-scene-layout-cache', needle: 'const sceneLayoutCache = new Map();' },
  { id: 'environment.archive.earlyReturn', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'archive-cache-hit-before-read', needle: '  if (cachedArchive) return cachedArchive;' },
  { id: 'environment.archive.invalidCached', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'invalid-archive-result-retained', needle: "    cachedArchive = emptyArchive('invalid-archive');" },
  { id: 'environment.manifest.missing', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'missing-manifest-cached-fallback', needle: '  if (!fs.existsSync(manifestPath)) {' },
  { id: 'environment.archive.export', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'environment-archive-getter', needle: 'export function getEnvironmentAssetArchive() {' },
  { id: 'environment.manifest.export', key: 'environmentAssets', path: 'gayax-web/src/environment-assets.js', role: 'environment-manifest-getter', needle: 'export function getEnvironmentAssetManifest() {' },

  { id: 'worlds.clientDetailLayers', key: 'worlds', path: 'gayax-web/src/worlds.js', role: 'world-base-map-layer-consumption', needle: 'const clientDetailLayers = Array.isArray(clientMap?.baseMapRuntime?.layers)' },
  { id: 'worlds.capacity', key: 'worlds', path: 'gayax-web/src/worlds.js', role: 'world-player-population-capacity', needle: 'capacity: 64,' },
  { id: 'worlds.environmentScene', key: 'worlds', path: 'gayax-web/src/worlds.js', role: 'world-environment-scene-binding', needle: 'world.environmentScene = getEnvironmentSceneLayout(zone.id);' },
  { id: 'worlds.vegetationScene', key: 'worlds', path: 'gayax-web/src/worlds.js', role: 'world-vegetation-scene-binding', needle: 'world.vegetationScene = getVegetationSceneLayout(zone.id);' },
  { id: 'worlds.scatterScene', key: 'worlds', path: 'gayax-web/src/worlds.js', role: 'world-scatter-scene-binding', needle: 'world.scatterScene = getScatterSceneLayout(zone.id);' },

  { id: 'mob.clearAggro.export', key: 'mobRuntime', path: 'gayax-web/src/mob-runtime.js', role: 'clear-aggro-for-player-entry', needle: 'clearAggroForPlayer(playerId, nowMs = this.now()) {' },
  { id: 'mob.clearAggro.evade', key: 'mobRuntime', path: 'gayax-web/src/mob-runtime.js', role: 'clear-aggro-evades-mob', needle: 'evadeMobAi(entity, nowMs);', scopeStart: '  clearAggroForPlayer(playerId, nowMs = this.now()) {', scopeEnd: '  listAggroEntities() {' },
  { id: 'mob.clearAggro.deleteAggro', key: 'mobRuntime', path: 'gayax-web/src/mob-runtime.js', role: 'clear-aggro-deletes-entity-index', needle: 'this.aggroEntityIds.delete(entity.id);', scopeStart: '  clearAggroForPlayer(playerId, nowMs = this.now()) {', scopeEnd: '  listAggroEntities() {' },

  { id: 'clientMap.cache', key: 'clientMap', path: 'gayax-web/src/client-map.js', role: 'module-level-canonical-base-map-cache', needle: 'let cachedCanonicalWorldBaseMaps = null;' },
  { id: 'clientMap.summaryExport', key: 'clientMap', path: 'gayax-web/src/client-map.js', role: 'client-map-summary-entry', needle: 'export function clientMapSummary(zoneId) {' },
  { id: 'clientMap.historicalTruth', key: 'clientMap', path: 'gayax-web/src/client-map.js', role: 'historical-renderer-authority-field', needle: "runtimeTruthField: 'baseMapRuntime'," },
  { id: 'clientMap.historicalDeferred', key: 'clientMap', path: 'gayax-web/src/client-map.js', role: 'deferred-renderer-cutover-state', needle: "activationState: 'deferred-renderer-cutover'," },
  { id: 'placement.legacy', key: 'clientMapPlacement', path: 'gayax-web/src/client-map-placement.js', role: 'legacy-world-members', needle: 'export const LEGACY_ZONE_MEMBERS_BY_WORLD = Object.freeze({' },
  { id: 'placement.canonical', key: 'clientMapPlacement', path: 'gayax-web/src/client-map-placement.js', role: 'canonical-world-members', needle: 'export const CANONICAL_ZONE_MEMBERS_BY_WORLD = Object.freeze({' },
  { id: 'placement.standalone', key: 'clientMapPlacement', path: 'gayax-web/src/client-map-placement.js', role: 'standalone-base-map-worlds', needle: "export const STANDALONE_BASE_MAP_WORLD_IDS = Object.freeze(['410']);" },
  { id: 'placement.policy', key: 'clientMapPlacement', path: 'gayax-web/src/client-map-placement.js', role: 'base-map-placement-policy', needle: "export const CLIENT_BASE_MAP_PLACEMENT_POLICY =\n  'legacy-zone-bounds-to-modern-world-y-down';" },
  { id: 'placement.orientation', key: 'clientMapPlacement', path: 'gayax-web/src/client-map-placement.js', role: 'base-map-image-orientation', needle: "export const CLIENT_BASE_MAP_IMAGE_ORIENTATION = 'world-y-down';" },

  { id: 'portalAssets.modelIds', key: 'portalAssets', path: 'gayax-web/src/portal-assets.js', role: 'portal-model-allow-list', needle: "export const PORTAL_ASSET_MODEL_IDS = Object.freeze(['es_portal', 'ge_portal']);" },
  { id: 'portalAssets.textureNames', key: 'portalAssets', path: 'gayax-web/src/portal-assets.js', role: 'portal-texture-allow-list', needle: 'export const PORTAL_ASSET_TEXTURE_NAMES = Object.freeze([' },
  { id: 'portalAssets.readMetadata', key: 'portalAssets', path: 'gayax-web/src/portal-assets.js', role: 'portal-metadata-readable-without-global-cache', needle: 'function readMetadata() {' },
  { id: 'portalAssets.getModel', key: 'portalAssets', path: 'gayax-web/src/portal-assets.js', role: 'portal-model-safe-file-resolver', needle: 'export function getPortalAssetModel(modelId) {' },
  { id: 'portalAssets.getTexture', key: 'portalAssets', path: 'gayax-web/src/portal-assets.js', role: 'portal-texture-safe-file-resolver', needle: 'export function getPortalAssetTexture(fileName) {' },

  { id: 'sceneCollision.authority', key: 'sceneCollision', path: 'gayax-web/src/scene-collision.js', role: 'collision-diagnostic-only-authority', needle: "export const SCENE_COLLISION_AUTHORITY = 'candidate-diagnostic-only';" },
  { id: 'sceneCollision.policy', key: 'sceneCollision', path: 'gayax-web/src/scene-collision.js', role: 'collision-policy-boundary', needle: 'export const SCENE_COLLISION_CANDIDATE_INDEX_POLICY = Object.freeze({' },
  { id: 'sceneCollision.boundaries', key: 'sceneCollision', path: 'gayax-web/src/scene-collision.js', role: 'collision-non-authority-boundary', needle: 'export const SCENE_COLLISION_BOUNDARIES = Object.freeze([' },
  { id: 'sceneCollision.notAuthoritative', key: 'sceneCollision', path: 'gayax-web/src/scene-collision.js', role: 'collision-never-authoritative', needle: 'authoritativeBlockingApplied: false,' },

  { id: 'legacyMysql.readTableBuffers', key: 'legacyMysql', path: 'gayax-web/scripts/legacy-mysql.js', role: 'frm-myd-decoder-entry', needle: 'export function readLegacyTableBuffers(' },
  { id: 'legacyMysql.activeStatesDefault', key: 'legacyMysql', path: 'gayax-web/scripts/legacy-mysql.js', role: 'active-row-filter-default', needle: 'activeStates = [0xff]' },
  { id: 'legacyMysql.recordLengthGuard', key: 'legacyMysql', path: 'gayax-web/scripts/legacy-mysql.js', role: 'record-width-divisibility-guard', needle: '不是记录宽度' },
]);

const SOURCE_ORDER_SPECS = Object.freeze([
  {
    id: 'travel-success-order',
    detail: 'realtime.handleTravel validates, resolves destination/ticket, persists old position, consumes ticket, persists destination, clears old aggro, switches runtime, notifies, broadcasts and finally releases translocate',
    anchorIds: [
      'realtime.travel.setTranslocate',
      'realtime.travel.validate',
      'realtime.travel.destinationLookup',
      'realtime.travel.ticketEvaluate',
      'realtime.travel.persistBeforeSwitch',
      'realtime.travel.consumeTicket',
      'realtime.travel.teleportCharacter',
      'realtime.travel.clearOldAggro',
      'realtime.travel.removeOldEntity',
      'realtime.travel.runtimeSwitch',
      'realtime.travel.addDestinationEntity',
      'realtime.travel.sendArrived',
      'realtime.travel.broadcastOld',
      'realtime.travel.broadcastDestination',
      'realtime.travel.finallyClear',
    ],
  },
  {
    id: 'safepoint-failure-order',
    detail: 'safepoint failure path resolves eligibility, migrates old runtime after aggro cleanup, persists and emits arrival snapshots',
    anchorIds: [
      'realtime.safepoint.resolve',
      'realtime.safepoint.eligibility',
      'realtime.safepoint.clearOldAggro',
      'realtime.safepoint.persist',
      'realtime.safepoint.sendArrived',
      'realtime.safepoint.broadcastOld',
      'realtime.safepoint.broadcastTarget',
    ],
  },
  {
    id: 'browser-arrival-session-order',
    detail: 'handleTravelArrived clears travel state, awaits startGameSession, then checks session readiness before announcing arrival',
    anchorIds: [
      'gameApp.travelArrived.clearReady',
      'gameApp.travelArrived.clearPending',
      'gameApp.travelArrived.awaitSession',
      'gameApp.travelArrived.worldGuard',
      'gameApp.travelArrived.announce',
    ],
  },
  {
    id: 'browser-session-renderer-order',
    detail: 'startGameSession increments/captures generation, marks destination active not ready, disposes old renderer, creates/enters destination renderer, then marks ready or shows error',
    anchorIds: [
      'gameApp.session.generationIncrement',
      'gameApp.session.generationCapture',
      'gameApp.session.gameActiveTrue',
      'gameApp.session.gameReadyFalse',
      'gameApp.session.worldAssign',
      'gameApp.session.disposeStages',
      'gameApp.session.showGameView',
      'gameApp.session.disposeRendererCall',
      'gameApp.session.createRenderer',
      'gameApp.session.enterWorld',
      'gameApp.session.staleGuard',
      'gameApp.session.gameReadyTrue',
      'gameApp.session.catch',
      'gameApp.session.showError',
    ],
  },
  {
    id: 'browser-dispose-order',
    detail: 'disposeRenderer captures the instance, clears state.renderer, then invokes renderer.dispose',
    anchorIds: [
      'gameApp.dispose.capture',
      'gameApp.dispose.nullStateFirst',
      'gameApp.dispose.callInstance',
    ],
  },
  {
    id: 'renderer-enter-order',
    detail: 'renderer rejects disposed instances, advances generation, clears instance terrain, assigns world, awaits required patches, then preloads environment assets',
    anchorIds: [
      'worldRenderer.enter.disposedGuard',
      'worldRenderer.enter.generationIncrement',
      'worldRenderer.enter.generationCapture',
      'worldRenderer.enter.readyFalse',
      'worldRenderer.enter.clearTerrain',
      'worldRenderer.enter.worldAssign',
      'worldRenderer.enter.loadRequiredPatches',
      'worldRenderer.enter.postTerrainCenter',
      'worldRenderer.enter.preloadEnvironment',
    ],
  },
  {
    id: 'renderer-dispose-order',
    detail: 'renderer.dispose marks disposed and stale generation, clears terrain/instance caches and drops world/resources',
    anchorIds: [
      'worldRenderer.dispose.flag',
      'worldRenderer.dispose.generation',
      'worldRenderer.dispose.clearTerrain',
      'worldRenderer.dispose.clearCharacters',
      'worldRenderer.dispose.clearEnvironment',
      'worldRenderer.dispose.resourcesNull',
      'worldRenderer.dispose.worldNull',
    ],
  },
]);

function readCanonicalInputEvidence(paths, recorder) {
  const buffers = new Map();
  const rows = [];
  for (const spec of CANONICAL_INPUT_PINS) {
    const filePath = spec.selector(paths);
    const stat = fs.lstatSync(filePath);
    recorder.equal(
      `E146.input.canonical.${spec.key}.regularFile`,
      stat.isFile() && !stat.isSymbolicLink(),
      true,
      spec.logicalPath,
    );
    const buffer = fs.readFileSync(filePath);
    const actualSha256 = sha256(buffer);
    recorder.equal(
      `E146.input.canonical.${spec.key}.bytes`,
      buffer.length,
      spec.bytes,
      spec.logicalPath,
    );
    recorder.equal(
      `E146.input.canonical.${spec.key}.sha256`,
      actualSha256,
      spec.sha256,
      spec.logicalPath,
    );
    buffers.set(spec.key, buffer);
    rows.push({
      inputKey: spec.key,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: buffer.length,
      sha256: actualSha256,
      pinned: {
        bytes: spec.bytes,
        sha256: spec.sha256,
      },
      matchesPin: (
        buffer.length === spec.bytes
        && actualSha256 === spec.sha256
      ),
      snapshotScope: 'canonical-pinned-input',
    });
  }
  recorder.equal(
    'E146.input.canonical.count',
    rows.length,
    CANONICAL_INPUT_PINS.length,
  );
  return { buffers, rows };
}

function readWorkspaceSnapshots(recorder) {
  const texts = new Map();
  const rows = [];
  for (const spec of WORKSPACE_SOURCE_SPECS) {
    const filePath = path.join(repoRoot, spec.path);
    const buffer = fs.readFileSync(filePath);
    const text = buffer.toString('utf8');
    texts.set(spec.key, text);
    rows.push({
      key: spec.key,
      path: spec.path,
      role: spec.role,
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
      snapshotScope: SOURCE_SNAPSHOT_BOUNDARY.scope,
      claimedGloballyFrozen: SOURCE_SNAPSHOT_BOUNDARY.claimedGloballyFrozen,
    });
  }
  recorder.equal(
    'E146.input.workspace.count',
    rows.length,
    WORKSPACE_SOURCE_SPECS.length,
  );
  recorder.equal(
    'E146.input.workspace.allObservedOnly',
    rows.every((row) => (
      row.snapshotScope === 'observed-current-working-tree'
      && row.claimedGloballyFrozen === false
      && row.bytes > 0
      && row.sha256.length === 64
    )),
    true,
  );
  return { texts, rows };
}

function assertBinaryEvidence({
  buffers,
  recorder,
}) {
  const clientBuffer = buffers.get('clientBinary');
  const zonedBuffer = buffers.get('zonedBinary');
  const gamedBuffer = buffers.get('gamedBinary');
  const muxBuffer = buffers.get('muxBinary');
  const client = parsePe32(clientBuffer, 'client');
  const zoned = parseElf32(zonedBuffer, 'zoned');
  const gamed = parseElf32(gamedBuffer, 'gamed');
  const mux = parseElf32(muxBuffer, 'mux');

  recorder.equal('E146.binary.client.imageBase', client.imageBase, 0x0040_0000);
  recorder.equal('E146.binary.client.entryPoint', client.entryPoint, 0x0019_5bd0);
  const clientText = client.sections.find((section) => section.name === '.text');
  recorder.equal('E146.binary.client.text.present', Boolean(clientText), true);
  recorder.equal('E146.binary.client.text.rawSize', clientText.rawSize, 2_543_616);
  recorder.equal('E146.binary.client.text.rawPointer', clientText.rawPointer, 0x1000);

  const handlerBytes = client.sliceVirtual(
    CLIENT_HANDLER_SPEC.va,
    CLIENT_HANDLER_SPEC.size,
  );
  const prefixBytes = client.sliceVirtual(
    CLIENT_HANDLER_SPEC.prefixVa,
    CLIENT_HANDLER_SPEC.prefixSize,
  );
  recorder.equal(
    'E146.binary.client.handler.bytes',
    handlerBytes.length,
    CLIENT_HANDLER_SPEC.size,
  );
  recorder.equal(
    'E146.binary.client.handler.sha256',
    sha256(handlerBytes),
    CLIENT_HANDLER_SPEC.sha256,
  );
  recorder.equal(
    'E146.binary.client.handler.prefixSha256',
    sha256(prefixBytes),
    CLIENT_HANDLER_SPEC.prefixSha256,
  );
  const state4WriteVa = 0x0044_4c41;
  const state4Write = client.sliceVirtual(state4WriteVa, 7);
  recorder.equal(
    'E146.binary.client.handler.failureState4.write',
    state4Write.toString('hex'),
    'c7460804000000',
  );
  const stateWrites = [];
  for (let offset = 0; offset + 7 <= handlerBytes.length; offset += 1) {
    if (
      handlerBytes[offset] === 0xc7
      && handlerBytes[offset + 1] === 0x46
      && handlerBytes[offset + 2] === 0x08
    ) {
      stateWrites.push({
        address: CLIENT_HANDLER_SPEC.va + offset,
        bytesHex: handlerBytes
          .subarray(offset, offset + 7)
          .toString('hex'),
        immediate: handlerBytes.readUInt32LE(offset + 3),
      });
    }
  }
  recorder.equal(
    'E146.binary.client.handler.stateWriteCount',
    stateWrites.length,
    1,
  );
  recorder.equal(
    'E146.binary.client.handler.state5WriteCount',
    stateWrites.filter((entry) => entry.immediate === 5).length,
    0,
  );

  const handlerCalls = directCallsInVirtualRange(
    handlerBytes,
    CLIENT_HANDLER_SPEC.va,
    CLIENT_HANDLER_SPEC.size,
  );
  const successEdge = handlerCalls.find(
    (entry) => entry.target === CLIENT_LOADER_SPECS[0].va,
  );
  recorder.equal(
    'E146.binary.client.handler.successEdge.site',
    successEdge?.siteHex ?? null,
    hex(0x0044_4fc3),
  );
  recorder.equal(
    'E146.binary.client.handler.successEdge.target',
    successEdge?.targetHex ?? null,
    hex(CLIENT_LOADER_SPECS[0].va),
  );
  const tailSendRows = handlerCalls.slice(-EXPECTED_TAIL_SENDS.length).map(
    (entry) => ({
      site: entry.siteHex,
      target: entry.targetHex,
      bytesHex: entry.bytesHex,
    }),
  );
  recorder.deepEqual(
    'E146.binary.client.handler.tailSends',
    tailSendRows.map((entry) => ({
      site: entry.site,
      target: entry.target,
    })),
    EXPECTED_TAIL_SENDS.map((entry) => ({
      site: hex(entry.site),
      target: hex(entry.target),
    })),
  );

  const clientFunctions = CLIENT_LOADER_SPECS.map((spec) => {
    const bytes = client.sliceVirtual(spec.va, spec.size);
    const actualSha256 = sha256(bytes);
    const callSites = client.directCallSites(spec.va).map((value) => hex(value));
    const expectedCallSites = LOADER_CALLER_SITES[spec.name].map(
      (value) => hex(value),
    );
    recorder.equal(
      `E146.binary.client.function.${spec.alias}.bytes`,
      bytes.length,
      spec.size,
    );
    recorder.equal(
      `E146.binary.client.function.${spec.alias}.sha256`,
      actualSha256,
      spec.sha256,
    );
    recorder.deepEqual(
      `E146.binary.client.function.${spec.alias}.callSites`,
      callSites,
      expectedCallSites,
    );
    return {
      ...spec,
      address: hex(spec.va),
      actualSha256,
      first16Hex: bytes.subarray(0, 16).toString('hex'),
      callSites,
    };
  });
  recorder.deepEqual(
    'E146.binary.client.loaderCallGraph',
    Object.fromEntries(clientFunctions.map((entry) => [
      entry.name,
      entry.callSites,
    ])),
    Object.fromEntries(CLIENT_LOADER_SPECS.map((spec) => [
      spec.name,
      LOADER_CALLER_SITES[spec.name].map((value) => hex(value)),
    ])),
  );

  recorder.equal('E146.binary.zoned.entry', zoned.entry, 0x0804_a250);
  recorder.equal('E146.binary.zoned.text.address', zoned.textSection.address, 0x0804_a250);
  recorder.equal('E146.binary.zoned.text.fileOffset', zoned.textSection.fileOffset, 0x2250);
  recorder.equal('E146.binary.zoned.text.size', zoned.textSection.size, 1_004_384);
  recorder.equal('E146.binary.zoned.symbols', zoned.symbolCount, 3_833);
  recorder.equal('E146.binary.gamed.entry', gamed.entry, 0x0804_9e00);
  recorder.equal('E146.binary.gamed.text.address', gamed.textSection.address, 0x0804_9e00);
  recorder.equal('E146.binary.gamed.text.fileOffset', gamed.textSection.fileOffset, 0x1e00);
  recorder.equal('E146.binary.gamed.text.size', gamed.textSection.size, 231_456);
  recorder.equal('E146.binary.gamed.symbols', gamed.symbolCount, 1_446);
  recorder.equal('E146.binary.mux.entry', mux.entry, 0x0804_80e0);
  recorder.equal('E146.binary.mux.text.address', mux.textSection.address, 0x0804_80e0);
  recorder.equal('E146.binary.mux.text.fileOffset', mux.textSection.fileOffset, 0xe0);
  recorder.equal('E146.binary.mux.text.size', mux.textSection.size, 346_144);
  recorder.equal('E146.binary.mux.symbols', mux.symbolCount, 1_546);

  function collectElfFunctionPins(elf, specs, expectedSites, expectedCallers, label) {
    const rows = [];
    for (const [name, va, size, expectedSha256] of specs) {
      const symbol = elf.symbolByName.get(name);
      recorder.equal(
        `E146.binary.${label}.${name}.symbol`,
        Boolean(symbol),
        true,
      );
      const bytes = elf.sliceVirtual(va, size);
      const actualSha256 = sha256(bytes);
      recorder.equal(
        `E146.binary.${label}.${name}.va`,
        symbol?.value ?? null,
        va,
      );
      recorder.equal(
        `E146.binary.${label}.${name}.size`,
        symbol?.size ?? null,
        size,
      );
      recorder.equal(
        `E146.binary.${label}.${name}.sha256`,
        actualSha256,
        expectedSha256,
      );
      const callSites = elf.directCallSites(symbol?.value ?? va);
      const callers = callSites.map(
        (site) => elf.findContainingSymbol(site)?.name ?? null,
      );
      const expected = expectedSites[name];
      const expectedCallerNames = expectedCallers[name];
      recorder.deepEqual(
        `E146.binary.${label}.${name}.directCallSites`,
        callSites.map((value) => hex(value)),
        expected.map((value) => hex(value)),
      );
      recorder.deepEqual(
        `E146.binary.${label}.${name}.directCallers`,
        callers,
        expectedCallerNames,
      );
      rows.push({
        name,
        address: hex(symbol?.value ?? va),
        addressNumeric: symbol?.value ?? va,
        size,
        sha256: actualSha256,
        first16Hex: bytes.subarray(0, 16).toString('hex'),
        callSites: callSites.map((value) => hex(value)),
        callers,
      });
    }
    return rows;
  }

  const zonedFunctions = collectElfFunctionPins(
    zoned,
    ZONED_FUNCTION_PINS,
    EXPECTED_ZONED_CALL_SITES,
    EXPECTED_ZONED_CALLERS,
    'zoned',
  );
  const gamedFunctions = collectElfFunctionPins(
    gamed,
    GAMED_FUNCTION_PINS,
    EXPECTED_GAMED_CALL_SITES,
    EXPECTED_GAMED_CALLERS,
    'gamed',
  );

  const zonedSites = Object.fromEntries(
    zonedFunctions.map((entry) => [entry.name, entry.callSites]),
  );
  const gamedSites = Object.fromEntries(
    gamedFunctions.map((entry) => [entry.name, entry.callSites]),
  );
  recorder.record(
    'E146.binary.zoned.reload.freeBeforeRead',
    Number.parseInt(zonedSites.free_zone_data[1], 16)
      < Number.parseInt(zonedSites.read_zone_data[1], 16),
    {
      freeAt: zonedSites.free_zone_data[1],
      readAt: zonedSites.read_zone_data[1],
    },
    true,
  );
  recorder.record(
    'E146.binary.zoned.free.freeHeightBeforeTinfo',
    Number.parseInt(zonedSites.free_heightmap[0], 16)
      < Number.parseInt(zonedSites.free_tinfo[0], 16),
    {
      freeHeightAt: zonedSites.free_heightmap[0],
      freeTinfoAt: zonedSites.free_tinfo[0],
    },
    true,
  );
  recorder.record(
    'E146.binary.zoned.read.boundsZoningHeightTinfoOrder',
    [
      zonedSites.read_zone_bounds[0],
      zonedSites.read_zoning_points[0],
      zonedSites.read_zone_heightmap[0],
      zonedSites.read_zone_tinfo[0],
    ].map((value) => Number.parseInt(value, 16))
      .every((value, index, all) => index === 0 || all[index - 1] < value),
    zonedSites,
    true,
  );
  recorder.deepEqual(
    'E146.binary.zoned.process_UpEnterZone.notReloadCaller',
    {
      restartAllSpawnCalls: zonedSites.restart_all_spawn,
      readZoneDataCalls: zonedSites.read_zone_data,
      freeZoneDataCalls: zonedSites.free_zone_data,
      processUpEnterZoneCalls: zonedSites.process_UpEnterZone,
    },
    {
      restartAllSpawnCalls: ['0x080ae819'],
      readZoneDataCalls: ['0x0804a4f0', '0x080ae3f8'],
      freeZoneDataCalls: ['0x08063909', '0x080ae3e8'],
      processUpEnterZoneCalls: ['0x0806b78e', '0x0806b7c8'],
    },
  );

  const hasTinfoReadPattern = Buffer.from('c7052480160801000000', 'hex');
  const hasTinfoReadOffset = zoned.sliceVirtual(0x080f_a9f4, 1_048)
    .indexOf(hasTinfoReadPattern);
  recorder.equal(
    'E146.binary.zoned.tinfo.hasTinfoWriteOffset',
    hasTinfoReadOffset,
    1_005,
  );
  recorder.equal(
    'E146.binary.zoned.tinfo.hasTinfoWriteSite',
    hex(0x080f_a9f4 + hasTinfoReadOffset + 2),
    '0x080fade3',
  );
  recorder.equal(
    'E146.binary.zoned.tinfo.freeHasTinfoWriteCount',
    occurrencesInText(
      zoned.sliceVirtual(0x080f_ae0c, 99).toString('hex'),
      'c70524801608',
    ).length,
    0,
  );

  const zstatusSymbols = gamed.symbols.filter(
    (symbol) => symbol.name === 'zstatus',
  );
  recorder.equal(
    'E146.binary.gamed.zstatus.symbolCount',
    zstatusSymbols.length,
    1,
  );
  recorder.equal(
    'E146.binary.gamed.zstatus.address',
    hex(zstatusSymbols[0]?.value ?? 0),
    '0x08127e40',
  );
  recorder.equal(
    'E146.binary.gamed.zstatus.size',
    zstatusSymbols[0]?.size ?? 0,
    832_800,
  );

  return {
    client: {
      bytes: client.bytes,
      sha256: client.sha256,
      imageBase: hex(client.imageBase),
      entryPoint: hex(client.entryPoint),
      sectionCount: client.sectionCount,
      textSection: {
        virtualAddress: hex(client.imageBase + clientText.virtualAddress),
        rawPointer: hex(clientText.rawPointer),
        rawSize: clientText.rawSize,
        virtualSize: clientText.virtualSize,
      },
      handler: {
        ...CLIENT_HANDLER_SPEC,
        va: hex(CLIENT_HANDLER_SPEC.va),
        prefixVa: hex(CLIENT_HANDLER_SPEC.prefixVa),
        failureWrite: {
          site: hex(state4WriteVa),
          bytesHex: state4Write.toString('hex'),
        },
        stateWrites: stateWrites.map((entry) => ({
          ...entry,
          address: hex(entry.address),
        })),
        successEdge: successEdge
          ? {
            site: successEdge.siteHex,
            target: successEdge.targetHex,
            bytesHex: successEdge.bytesHex,
          }
          : null,
        tailSends: tailSendRows,
      },
      functions: clientFunctions,
    },
    zoned: {
      bytes: zoned.bytes,
      sha256: zoned.sha256,
      entry: hex(zoned.entry),
      symbolCount: zoned.symbolCount,
      textSection: {
        address: hex(zoned.textSection.address),
        fileOffset: hex(zoned.textSection.fileOffset),
        size: zoned.textSection.size,
      },
      functions: zonedFunctions,
      callSites: zonedSites,
      tinfo: {
        hasTinfoWriteInstruction: hasTinfoReadPattern.toString('hex'),
        hasTinfoWriteInstructionAddress: '0x080fade1',
        hasTinfoWriteSite: '0x080fade3',
        freeBodyBytes: 99,
        freeHasTinfoWriteCount: 0,
      },
    },
    gamed: {
      bytes: gamed.bytes,
      sha256: gamed.sha256,
      entry: hex(gamed.entry),
      symbolCount: gamed.symbolCount,
      textSection: {
        address: hex(gamed.textSection.address),
        fileOffset: hex(gamed.textSection.fileOffset),
        size: gamed.textSection.size,
      },
      functions: gamedFunctions,
      callSites: gamedSites,
      zstatusSymbol: {
        address: hex(zstatusSymbols[0].value),
        size: zstatusSymbols[0].size,
      },
    },
    mux: {
      bytes: mux.bytes,
      sha256: mux.sha256,
      entry: hex(mux.entry),
      symbolCount: mux.symbolCount,
      textSection: {
        address: hex(mux.textSection.address),
        fileOffset: hex(mux.textSection.fileOffset),
        size: mux.textSection.size,
      },
    },
    parsed: { client, zoned, gamed, mux },
  };
}

function roundNumber(value, digits = 9) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function midpoint(first, second) {
  return (Number(first) + Number(second)) / 2;
}

function inclusivePoint(row, x, y) {
  return (
    x >= row.x_min
    && x <= row.x_max
    && y >= row.y_min
    && y <= row.y_max
  );
}

function buildZone599Evidence({
  contentZone599,
  selectorRecords,
  neighborOffsets,
  rawHeightInventory,
  rawTinfoInventory,
  recorder,
}) {
  const selector599 = selectorRecords.find((record) => record.id === 599);
  recorder.equal('E146.zone599.selector.present', Boolean(selector599), true);
  recorder.equal('E146.zone599.selector.order', selector599.order, 48);
  recorder.equal('E146.zone599.selector.runtimeFlags', selector599.runtimeFlags, 6);
  recorder.equal('E146.zone599.selector.type2', selector599.type, 2);
  recorder.deepEqual(
    'E146.zone599.selector.declaredRect',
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
  const boundsRect = boundsToSelectorRect(contentZone599.bounds);
  recorder.deepEqual('E146.zone599.boundsRect', boundsRect, {
    xMin: 960,
    yMin: 996,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1016,
  });
  const declaredRect = {
    xMin: selector599.xMin,
    yMin: selector599.yMin,
    width: selector599.width,
    height: selector599.height,
    xMaxExclusive: selector599.xMaxExclusive,
    yMaxExclusive: selector599.yMaxExclusive,
  };

  function countDirect(rect) {
    const counts = new Map();
    for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
      for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
        incrementMapCount(counts, resolveSelectorChunk(selectorRecords, x, y));
      }
    }
    return mapCountsToObject(counts);
  }
  const correctedRectMappedCounts = countDirect(boundsRect);
  const rawRectMappedCounts = countDirect(declaredRect);
  recorder.deepEqual(
    'E146.zone599.correctedRectMappedCounts',
    correctedRectMappedCounts,
    { 500: 100, 501: 100, 502: 100, 503: 100 },
  );
  recorder.deepEqual(
    'E146.zone599.rawRectMappedCounts',
    rawRectMappedCounts,
    { 500: 100, 501: 100, 599: 200 },
  );
  recorder.equal(
    'E146.zone599.freshDirect599',
    correctedRectMappedCounts[599] ?? 0,
    0,
  );

  const probeCoordinates = [
    [960, 996, 502],
    [960, 1005, 502],
    [960, 1006, 500],
    [960, 1013, 500],
    [960, 1016, 599],
  ];
  const probes = probeCoordinates.map(([chunkX, chunkY, expected]) => {
    const resolved = resolveSelectorChunk(selectorRecords, chunkX, chunkY);
    recorder.equal(
      `E146.zone599.probe.${chunkX}.${chunkY}`,
      resolved,
      expected,
    );
    return { chunkX, chunkY, resolved };
  });

  let queriesResolving599 = 0;
  let freshFirstHit599 = 0;
  const currentChunksTouching599 = new Set();
  const uniqueTargetsResolving599 = new Set();
  const queriesByCurrentY = new Map();
  const firstHitCounts = new Map();
  for (let y = boundsRect.yMin; y < boundsRect.yMaxExclusive; y += 1) {
    for (let x = boundsRect.xMin; x < boundsRect.xMaxExclusive; x += 1) {
      let firstHit = 0;
      for (const [dx, dy] of neighborOffsets) {
        const targetX = x + dx;
        const targetY = y + dy;
        const resolved = resolveSelectorChunk(
          selectorRecords,
          targetX,
          targetY,
        );
        if (firstHit === 0 && resolved !== 0) firstHit = resolved;
        if (resolved !== 599) continue;
        queriesResolving599 += 1;
        incrementMapCount(queriesByCurrentY, y);
        currentChunksTouching599.add(`${x},${y}`);
        uniqueTargetsResolving599.add(`${targetX},${targetY}`);
      }
      incrementMapCount(firstHitCounts, firstHit);
      if (firstHit === 599) freshFirstHit599 += 1;
    }
  }
  const targetPoints = [...uniqueTargetsResolving599]
    .map((value) => value.split(',').map(Number))
    .sort((left, right) => left[1] - right[1] || left[0] - right[0]);
  const uniqueTargetRows = [
    ...new Set(targetPoints.map((point) => point[1])),
  ].map((y) => {
    const row = targetPoints.filter((point) => point[1] === y);
    return {
      y,
      xMin: Math.min(...row.map((point) => point[0])),
      xMax: Math.max(...row.map((point) => point[0])),
      count: row.length,
    };
  });
  const queryYCounts = mapCountsToObject(queriesByCurrentY);
  const firstHitObject = mapCountsToObject(firstHitCounts);
  recorder.equal(
    'E146.zone599.neighbor.queries',
    queriesResolving599,
    490,
  );
  recorder.equal(
    'E146.zone599.neighbor.currentChunks',
    currentChunksTouching599.size,
    60,
  );
  recorder.equal(
    'E146.zone599.neighbor.uniqueTargets',
    uniqueTargetsResolving599.size,
    60,
  );
  recorder.equal(
    'E146.zone599.neighbor.freshFirstHit599',
    freshFirstHit599,
    0,
  );
  recorder.deepEqual('E146.zone599.neighbor.uniqueTargetRows', uniqueTargetRows, [
    { y: 1016, xMin: 960, xMax: 979, count: 20 },
    { y: 1017, xMin: 960, xMax: 979, count: 20 },
    { y: 1018, xMin: 960, xMax: 979, count: 20 },
  ]);
  recorder.deepEqual('E146.zone599.neighbor.queriesByCurrentY', queryYCounts, {
    1013: 58,
    1014: 152,
    1015: 280,
  });
  recorder.deepEqual('E146.zone599.neighbor.firstHitCounts', firstHitObject, {
    500: 100,
    501: 100,
    502: 100,
    503: 100,
  });
  const raw599Height = rawHeightInventory.files.find(
    (entry) => entry.zoneId === 599,
  );
  const raw599Tinfo = rawTinfoInventory.files.find(
    (entry) => entry.zoneId === 599,
  );
  recorder.deepEqual('E146.raw.zone599.height', raw599Height, {
    zoneId: 599,
    fileName: 'height599.raw',
    bytes: 3_281_922,
    sha256: '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac',
  });
  recorder.deepEqual('E146.raw.zone599.tinfo', raw599Tinfo, {
    zoneId: 599,
    fileName: 'tinfo599.raw',
    bytes: 1_638_400,
    sha256: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d',
  });
  return {
    zoneDataBounds: contentZone599.bounds,
    selectorRecord: selector599,
    rawDeclaredRect: declaredRect,
    correctedRect: boundsRect,
    yShiftChunks: declaredRect.yMin - boundsRect.yMin,
    rawRectMappedCounts,
    correctedRectMappedCounts,
    probes,
    neighborScan: {
      scanChunks: boundsRect.width * boundsRect.height,
      queriesResolving599,
      currentChunksTouching599: currentChunksTouching599.size,
      uniqueTargetsResolving599: uniqueTargetsResolving599.size,
      freshFirstHit599,
      uniqueTargetRows,
      queriesByCurrentY: queryYCounts,
      firstHitCounts: firstHitObject,
      neighborOffsets: neighborOffsets.length,
      retentionInterpretation:
        'Candidate coordinates only; real 64-slot occupancy, visibility and pending-queue retention remain open.',
    },
    raw599: {
      height: raw599Height ?? null,
      tinfo: raw599Tinfo ?? null,
    },
  };
}

const EXPECTED_RESOLVER_SETS = Object.freeze({
  consistent: Object.freeze([122, 322, 410, 420]),
  fallbackToParent: Object.freeze([
    100, 102, 103, 104, 199, 201, 301, 302, 304, 399, 400, 401, 402, 403,
    404, 405, 406, 407, 408, 409, 499, 500, 502, 503, 599,
  ]),
  activeCandidateReroute: Object.freeze([
    101, 120, 121, 131, 200, 202, 203, 204, 220, 221, 222, 299, 300, 303,
    320, 321, 501, 520,
  ]),
});

function buildResolverEvidence({
  runtimeZoneRows,
  contentZoneRows,
  clientZoneRows,
  recorder,
}) {
  const rawById = new Map(runtimeZoneRows.map((row) => [row.ZoneID, row]));
  const contentById = new Map(
    contentZoneRows.map((row) => [Number(row.zoneId), row]),
  );
  const comparable = clientZoneRows
    .filter((row) => rawById.has(row.zoneId) && contentById.has(row.zoneId))
    .sort((left, right) => left.zoneId - right.zoneId);
  recorder.equal('E146.resolver.comparable.count', comparable.length, 47);

  const quantizationDeltas = [];
  for (const rawRow of runtimeZoneRows) {
    const contentRow = contentById.get(Number(rawRow.ZoneID));
    for (const [contentField, rawField] of [
      ['minX', 'x_min'],
      ['minY', 'y_min'],
      ['maxX', 'x_max'],
      ['maxY', 'y_max'],
    ]) {
      const delta = Number(contentRow.bounds[contentField]) - Number(rawRow[rawField]);
      if (Math.abs(delta) > 1e-12) {
        quantizationDeltas.push({
          zoneId: Number(rawRow.ZoneID),
          field: contentField,
          raw: Number(rawRow[rawField]),
          content: Number(contentRow.bounds[contentField]),
          delta,
        });
      }
    }
  }
  const quantizationFieldOrder = ['minX', 'minY', 'maxX', 'maxY'];
  quantizationDeltas.sort(
    (left, right) => (
      left.zoneId - right.zoneId
      || quantizationFieldOrder.indexOf(left.field)
        - quantizationFieldOrder.indexOf(right.field)
    ),
  );
  recorder.equal(
    'E146.resolver.quantization.fieldCount',
    quantizationDeltas.length,
    4,
  );
  recorder.approximate(
    'E146.resolver.quantization.maxAbsDelta',
    Math.max(...quantizationDeltas.map((entry) => Math.abs(entry.delta))),
    0.0004375,
    1e-9,
  );

  function excludedCategory(zoneId) {
    if (ACTIVE17_IDS.includes(zoneId)) return 'active17';
    if (zoneId === 420) return 'server-only-shadow420';
    if (
      zoneId >= 100
      && zoneId < 600
      && !ACTIVE17_IDS.includes(zoneId)
      && zoneId !== 420
      && zoneId !== 205
      && zoneId !== 99
      && zoneId % 100 !== 99
    ) {
      return 'legacy29-inactive';
    }
    return 'extra8-inactive';
  }

  const rows = comparable.map((clientRow) => {
    const rawRow = rawById.get(clientRow.zoneId);
    const contentRow = contentById.get(clientRow.zoneId);
    const parentRegionId = Math.trunc(clientRow.zoneId / 100) * 100 + 99;
    const rawCenter = {
      x: midpoint(rawRow.x_min, rawRow.x_max),
      y: midpoint(rawRow.y_min, rawRow.y_max),
    };
    const contentCenter = {
      x: midpoint(contentRow.bounds.minX, contentRow.bounds.maxX),
      y: midpoint(contentRow.bounds.minY, contentRow.bounds.maxY),
    };
    const original = resolveOriginalSplitZoneId({
      currentZoneId: parentRegionId,
      x: rawCenter.x,
      y: rawCenter.y,
      rows: runtimeZoneRows,
    });
    const web = resolveActive17SplitZoneId({
      currentZoneId: parentRegionId,
      x: rawCenter.x,
      y: rawCenter.y,
      rows: contentZoneRows,
      activeZoneIds: ACTIVE17_IDS,
    });
    const originalContentCenter = resolveOriginalSplitZoneId({
      currentZoneId: parentRegionId,
      x: contentCenter.x,
      y: contentCenter.y,
      rows: runtimeZoneRows,
    });
    const webContentCenter = resolveActive17SplitZoneId({
      currentZoneId: parentRegionId,
      x: contentCenter.x,
      y: contentCenter.y,
      rows: contentZoneRows,
      activeZoneIds: ACTIVE17_IDS,
    });
    recorder.equal(
      `E146.resolver.${clientRow.zoneId}.rawContentCenter.original`,
      originalContentCenter.resultZoneId,
      original.resultZoneId,
    );
    recorder.equal(
      `E146.resolver.${clientRow.zoneId}.rawContentCenter.web`,
      webContentCenter.resultZoneId,
      web.resultZoneId,
    );
    const divergent = original.resultZoneId !== web.resultZoneId;
    const divergenceClass = !divergent
      ? 'match'
      : web.resultZoneId === parentRegionId
        ? 'fallback-to-parent'
        : 'active-candidate-reroute';
    return {
      rowId: `zone-center-${clientRow.zoneId}`,
      zoneId: clientRow.zoneId,
      parentRegionId,
      rawBounds: {
        minX: Number(rawRow.x_min),
        minY: Number(rawRow.y_min),
        maxX: Number(rawRow.x_max),
        maxY: Number(rawRow.y_max),
      },
      rawCenter,
      contentBounds: contentRow.bounds,
      contentCenter,
      centerDelta: {
        x: roundNumber(contentCenter.x - rawCenter.x, 9),
        y: roundNumber(contentCenter.y - rawCenter.y, 9),
      },
      request: {
        currentZoneId: parentRegionId,
        x: rawCenter.x,
        y: rawCenter.y,
      },
      original: {
        function: 'get_player_split_zoneid',
        isCombinedCurrent: original.combinedCurrent,
        resultZoneId: original.resultZoneId,
        matchedCandidateId: original.matchedCandidateId,
        fallback: original.fallback,
        candidateCount: original.candidates.length,
        winnerCategory: excludedCategory(original.resultZoneId),
      },
      web: {
        apis: ['resolveServerSplitZoneId', 'getPlayerSplitZoneId'],
        resultZoneId: web.resultZoneId,
        matchedCandidateId: web.matchedCandidateId,
        fallback: web.fallback,
        candidateCount: web.candidates.length,
        resultCategory: excludedCategory(web.resultZoneId),
      },
      relationship: divergent ? 'divergent' : 'match',
      divergenceClass,
    };
  });
  const consistent = rows
    .filter((row) => row.divergenceClass === 'match')
    .map((row) => row.zoneId);
  const fallbackToParent = rows
    .filter((row) => row.divergenceClass === 'fallback-to-parent')
    .map((row) => row.zoneId);
  const activeCandidateReroute = rows
    .filter((row) => row.divergenceClass === 'active-candidate-reroute')
    .map((row) => row.zoneId);
  recorder.deepEqual(
    'E146.resolver.consistentIds',
    consistent,
    [...EXPECTED_RESOLVER_SETS.consistent],
  );
  recorder.deepEqual(
    'E146.resolver.fallbackIds',
    fallbackToParent,
    [...EXPECTED_RESOLVER_SETS.fallbackToParent],
  );
  recorder.deepEqual(
    'E146.resolver.activeRerouteIds',
    activeCandidateReroute,
    [...EXPECTED_RESOLVER_SETS.activeCandidateReroute],
  );
  recorder.equal(
    'E146.resolver.divergent.count',
    rows.filter((row) => row.relationship === 'divergent').length,
    43,
  );

  const specialSpecs = [
    [499, 12500, 24000, 400, 499],
    [499, 12500, 27500, 410, 410],
    [599, -13535, 1057, 503, 599],
    [599, -17500, 5500, 500, 599],
    [599, -12500, 5500, 501, 520],
    [599, -17500, 500, 502, 599],
    [599, -12500, 500, 503, 599],
  ];
  const specialProbes = specialSpecs.map(
    ([currentZoneId, x, y, expectedOriginal, expectedWeb]) => {
      const original = resolveOriginalSplitZoneId({
        currentZoneId,
        x,
        y,
        rows: runtimeZoneRows,
      });
      const web = resolveActive17SplitZoneId({
        currentZoneId,
        x,
        y,
        rows: contentZoneRows,
        activeZoneIds: ACTIVE17_IDS,
      });
      recorder.equal(
        `E146.resolver.special.${currentZoneId}.${x}.${y}.original`,
        original.resultZoneId,
        expectedOriginal,
      );
      recorder.equal(
        `E146.resolver.special.${currentZoneId}.${x}.${y}.web`,
        web.resultZoneId,
        expectedWeb,
      );
      return {
        id: `${currentZoneId}:${x},${y}`,
        request: { currentZoneId, x, y },
        original: {
          resultZoneId: original.resultZoneId,
          matchedCandidateId: original.matchedCandidateId,
          fallback: original.fallback,
        },
        web: {
          resultZoneId: web.resultZoneId,
          matchedCandidateId: web.matchedCandidateId,
          fallback: web.fallback,
        },
        relationship:
          original.resultZoneId === web.resultZoneId ? 'match' : 'divergent',
      };
    },
  );
  return {
    rowCount: rows.length,
    counts: {
      comparableCenters: rows.length,
      consistentCenters: consistent.length,
      divergentCenters: rows.length - consistent.length,
      fallbackToParent: fallbackToParent.length,
      activeCandidateReroute: activeCandidateReroute.length,
      quantizedBoundDeltaFields: quantizationDeltas.length,
      maxQuantizedBoundDelta: 0.0004375,
    },
    zoneSets: {
      comparable: rows.map((row) => row.zoneId),
      consistent,
      divergent: rows
        .filter((row) => row.relationship === 'divergent')
        .map((row) => row.zoneId),
      fallbackToParent,
      activeCandidateReroute,
      originalWinnerCategoriesAmong43: Object.fromEntries(
        [...new Set(
          rows
            .filter((row) => row.relationship === 'divergent')
            .map((row) => row.original.winnerCategory),
        )]
          .sort()
          .map((category) => [
            category,
            rows.filter((row) => (
              row.relationship === 'divergent'
              && row.original.winnerCategory === category
            )).length,
          ]),
      ),
      webResultCategoriesAmong47: Object.fromEntries(
        [...new Set(rows.map((row) => row.web.resultCategory))]
          .sort()
          .map((category) => [
            category,
            rows.filter((row) => row.web.resultCategory === category).length,
          ]),
      ),
    },
    quantizationDeltas,
    rows,
    specialProbes,
  };
}

async function loadWorkspaceModule(relativePath, label) {
  try {
    return await import(
      pathToFileURL(path.join(repoRoot, relativePath)).href
    );
  } catch (error) {
    throw new Error(
      `failed to import workspace module ${label}: ${error?.message ?? error}`,
      { cause: error },
    );
  }
}

async function buildTerrainAndEnvironmentEvidence({
  buffers,
  rawInventory,
  recorder,
}) {
  const terrainImport = JSON.parse(
    buffers.get('terrainJson').toString('utf8'),
  );
  const clientMapImport = JSON.parse(
    buffers.get('clientMapJson').toString('utf8'),
  );
  const environmentManifestInput = JSON.parse(
    buffers.get('environmentManifestJson').toString('utf8'),
  );
  const expectedTerrainIds = [
    '121', '122', '131', '199', '221', '222', '299', '321', '322',
    '399', '410', '499', '599',
  ];
  const terrainImportZoneIds = terrainImport.zones
    .map((zone) => String(zone.id))
    .sort((left, right) => Number(left) - Number(right));
  recorder.deepEqual(
    'E146.terrain.importZoneIds',
    terrainImportZoneIds,
    expectedTerrainIds,
  );
  const terrainHeightBytes = terrainImport.zones.reduce(
    (sum, zone) => sum + (zone.width + 1) * (zone.height + 1) * 2,
    0,
  );
  const terrainTinfoBytes = terrainImport.zones.reduce(
    (sum, zone) => sum + zone.width * zone.height,
    0,
  );
  recorder.equal('E146.terrain.heightBytes', terrainHeightBytes, 48_885_530);
  recorder.equal('E146.terrain.tinfoBytes', terrainTinfoBytes, 24_412_160);
  recorder.equal(
    'E146.terrain.sampleCount',
    terrainImport.zones.reduce(
      (sum, zone) => sum + (zone.width + 1) * (zone.height + 1),
      0,
    ),
    24_442_765,
  );
  recorder.deepEqual(
    'E146.clientMap.importCounts',
    {
      maps: clientMapImport.maps.length,
      tobZones: clientMapImport.tobZones.length,
      worldBaseMaps: clientMapImport.worldBaseMaps.length,
      worldBaseMapLayerCount: clientMapImport.summary.worldBaseMapLayerCount,
    },
    {
      maps: 30,
      tobZones: 39,
      worldBaseMaps: 6,
      worldBaseMapLayerCount: 30,
    },
  );
  recorder.deepEqual(
    'E146.environment.inputManifest',
    {
      status: environmentManifestInput.status,
      assets: environmentManifestInput.summary.assets,
      modernZones: environmentManifestInput.summary.modernZones,
      failedModelAssets: environmentManifestInput.summary.failedModelAssets,
      failedMeshAssets: environmentManifestInput.summary.failedMeshAssets,
      scatterUnresolvedReferences:
        environmentManifestInput.summary.scatterUnresolvedReferences,
      scatterOutOfBoundsRecords:
        environmentManifestInput.summary.scatterOutOfBoundsRecords,
      vegetationUnresolvedReferences:
        environmentManifestInput.failures.vegetationUnresolvedReferences,
      manifestPath: environmentManifestInput.manifest,
    },
    {
      status: 'ready',
      assets: 626,
      modernZones: 6,
      failedModelAssets: 0,
      failedMeshAssets: 0,
      scatterUnresolvedReferences: 8,
      scatterOutOfBoundsRecords: 2,
      vegetationUnresolvedReferences: 4,
      manifestPath: 'imports/gayax-environment.manifest.json',
    },
  );

  const terrainModule = await loadWorkspaceModule(
    'gayax-web/src/terrain.js',
    'terrain',
  );
  const environmentModule = await loadWorkspaceModule(
    'gayax-web/src/environment-assets.js',
    'environmentAssets',
  );
  const clientMapModule = await loadWorkspaceModule(
    'gayax-web/src/client-map.js',
    'clientMap',
  );
  const placementModule = await loadWorkspaceModule(
    'gayax-web/src/client-map-placement.js',
    'clientMapPlacement',
  );
  const portalAssetsModule = await loadWorkspaceModule(
    'gayax-web/src/portal-assets.js',
    'portalAssets',
  );
  const sceneCollisionModule = await loadWorkspaceModule(
    'gayax-web/src/scene-collision.js',
    'sceneCollision',
  );

  const terrainSummary = terrainModule.terrainSummary();
  recorder.deepEqual('E146.terrain.moduleSummary', terrainSummary, {
    zones: 13,
    forbiddenTiles: 14_713_287,
    heightSamples: 24_442_765,
  });
  recorder.equal(
    'E146.terrain.missingLookup',
    ['120', '220', '320', '520'].every(
      (zoneId) => terrainModule.getTerrain(zoneId) === null,
    ),
    true,
  );
  const terrain599 = terrainModule.getTerrain('599');
  const tinfoFirst = terrainModule.getTerrainTinfo(terrain599);
  const tinfoSecond = terrainModule.getTerrainTinfo(terrain599);
  const collisionFirst = terrainModule.terrainCollisionSnapshot(terrain599);
  const collisionSecond = terrainModule.terrainCollisionSnapshot(terrain599);
  const raw599Tinfo = rawInventory.tinfo.files.find(
    (entry) => entry.zoneId === 599,
  );
  recorder.equal('E146.terrain.zone599.tinfoBytes', tinfoFirst.length, 1_638_400);
  recorder.equal(
    'E146.terrain.zone599.tinfoCacheIdentity',
    tinfoFirst === tinfoSecond,
    true,
  );
  recorder.equal(
    'E146.terrain.zone599.tinfoHashMatchesRaw',
    sha256(tinfoFirst),
    raw599Tinfo.sha256,
  );
  recorder.equal(
    'E146.terrain.zone599.collisionCacheIdentity',
    collisionFirst === collisionSecond,
    true,
  );
  recorder.equal(
    'E146.terrain.zone599.forbiddenCount',
    terrain599.forbiddenCount,
    483_456,
  );

  const archiveFirst = environmentModule.getEnvironmentAssetArchive();
  const archiveSecond = environmentModule.getEnvironmentAssetArchive();
  const manifestFirst = environmentModule.getEnvironmentAssetManifest();
  const manifestSecond = environmentModule.getEnvironmentAssetManifest();
  const manifestSummaryFirst =
    environmentModule.environmentAssetManifestSummary();
  const manifestSummarySecond =
    environmentModule.environmentAssetManifestSummary();
  recorder.equal(
    'E146.environment.archiveCacheIdentity',
    archiveFirst === archiveSecond,
    true,
  );
  recorder.equal(
    'E146.environment.manifestCacheIdentity',
    manifestFirst === manifestSecond,
    true,
  );
  recorder.equal(
    'E146.environment.manifestSummaryCacheIdentity',
    manifestSummaryFirst === manifestSummarySecond,
    true,
  );
  recorder.deepEqual(
    'E146.environment.zoneIds',
    [...environmentModule.ENVIRONMENT_ZONE_IDS],
    ['199', '299', '399', '410', '499', '599'],
  );
  const environmentEvidence = {
    archiveStatus: archiveFirst.status,
    zoneIds: [...environmentModule.ENVIRONMENT_ZONE_IDS],
    placementStatus: {
      originalLayoutRecovered:
        archiveFirst.placementStatus.originalLayoutRecovered,
      collisionApplied: archiveFirst.placementStatus.collisionApplied,
      elevationAuthoritative:
        archiveFirst.placementStatus.elevationAuthoritative,
      rotationAuthoritative:
        archiveFirst.placementStatus.rotationAuthoritative,
    },
    scatter: {
      modernZones: archiveFirst.scatter.summary.modernZones,
      mappedRecordCount: archiveFirst.scatter.summary.mappedRecordCount,
      outOfBoundsRecordCount:
        archiveFirst.scatter.summary.outOfBoundsRecordCount,
      unresolvedReferenceCount:
        archiveFirst.scatter.summary.unresolvedReferenceCount,
    },
    failures: {
      unresolvedReferences: archiveFirst.failures.unresolvedReferences.length,
      scatterUnresolvedReferences:
        archiveFirst.failures.scatterUnresolvedReferences.length,
      vegetationUnresolvedReferences:
        archiveFirst.failures.vegetationUnresolvedReferences.length,
      gobFailures: archiveFirst.failures.gobFailures.length,
      meshFailures: archiveFirst.failures.meshFailures.length,
    },
    manifest: {
      status: manifestFirst.status,
      summary: {
        assets: manifestFirst.summary.assets,
        modernZones: manifestFirst.summary.modernZones,
        failedModelAssets: manifestFirst.summary.failedModelAssets,
        failedMeshAssets: manifestFirst.summary.failedMeshAssets,
        scatterUnresolvedReferences:
          manifestFirst.summary.scatterUnresolvedReferences,
        scatterOutOfBoundsRecords:
          manifestFirst.summary.scatterOutOfBoundsRecords,
      },
      failures: {
        scatterUnresolvedReferences:
          manifestFirst.failures.scatterUnresolvedReferences.length,
        vegetationUnresolvedReferences:
          manifestFirst.failures.vegetationUnresolvedReferences.length,
        gobFailures: manifestFirst.failures.gobFailures.length,
        meshFailures: manifestFirst.failures.meshFailures.length,
      },
    },
    declaredManifestPath: manifestSummaryFirst.manifest.manifest,
    cachedIdentities: {
      archive: archiveFirst === archiveSecond,
      manifest: manifestFirst === manifestSecond,
      manifestSummary: manifestSummaryFirst === manifestSummarySecond,
    },
  };
  recorder.equal(
    'E146.environment.archive.status',
    environmentEvidence.archiveStatus,
    'ready',
  );
  recorder.equal(
    'E146.environment.archive.manifestPath',
    environmentEvidence.declaredManifestPath,
    'imports/gayax-environment.manifest.json',
  );
  recorder.deepEqual(
    'E146.environment.archive.scatter',
    environmentEvidence.scatter,
    {
      modernZones: 6,
      mappedRecordCount: 6126,
      outOfBoundsRecordCount: 2,
      unresolvedReferenceCount: 8,
    },
  );
  recorder.deepEqual(
    'E146.environment.archive.failures',
    environmentEvidence.failures,
    {
      unresolvedReferences: 0,
      scatterUnresolvedReferences: 8,
      vegetationUnresolvedReferences: 4,
      gobFailures: 0,
      meshFailures: 0,
    },
  );

  const mapRuntimeCases = ['499', '410', '599', '120', '220', '320', '520']
    .map((zoneId) => {
      const summary = clientMapModule.clientMapSummary(zoneId);
      return {
        zoneId,
        status: summary.status,
        composition: summary.baseMapRuntime.composition,
        activationState: summary.baseMapRuntime.activationState,
        layerIds: summary.baseMapRuntime.layers.map((layer) => layer.id),
        legacyLayerCount: summary.baseMapLayers.length,
        canonicalLayerCount: summary.canonicalBaseMapLayers.length,
      };
    });
  const mapByZone = Object.fromEntries(
    mapRuntimeCases.map((entry) => [entry.zoneId, entry]),
  );
  recorder.deepEqual('E146.clientMap.599', mapByZone['599'], {
    zoneId: '599',
    status: 'base-map-mosaic',
    composition: 'legacy',
    activationState: 'legacy-compatible',
    layerIds: ['500', '501', '502', '503'],
    legacyLayerCount: 4,
    canonicalLayerCount: 0,
  });
  recorder.equal('E146.clientMap.410.standalone', mapByZone['410'].composition, 'standalone');
  recorder.deepEqual(
    'E146.clientMap.missingRaw',
    ['120', '220', '320', '520'].map((zoneId) => ({
      zoneId,
      status: mapByZone[zoneId].status,
      layerCount: mapByZone[zoneId].layerIds.length,
    })),
    [
      { zoneId: '120', status: 'tob-only', layerCount: 0 },
      { zoneId: '220', status: 'tob-only', layerCount: 0 },
      { zoneId: '320', status: 'tob-only', layerCount: 0 },
      { zoneId: '520', status: 'tob-only', layerCount: 0 },
    ],
  );
  const placementEvidence = {
    canonicalMembersByWorld: JSON.parse(
      JSON.stringify(placementModule.CANONICAL_ZONE_MEMBERS_BY_WORLD),
    ),
    legacyMembersByWorld: JSON.parse(
      JSON.stringify(placementModule.LEGACY_ZONE_MEMBERS_BY_WORLD),
    ),
    standaloneWorldIds: [...placementModule.STANDALONE_BASE_MAP_WORLD_IDS],
    policy: placementModule.CLIENT_BASE_MAP_PLACEMENT_POLICY,
    orientation: placementModule.CLIENT_BASE_MAP_IMAGE_ORIENTATION,
  };
  recorder.deepEqual('E146.placement.499.canonical', placementEvidence.canonicalMembersByWorld['499'], [
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409',
    '410',
  ]);
  recorder.deepEqual('E146.placement.499.legacy', placementEvidence.legacyMembersByWorld['499'], [
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409',
  ]);
  recorder.deepEqual(
    'E146.placement.standalone',
    placementEvidence.standaloneWorldIds,
    ['410'],
  );
  const portalSummary = portalAssetsModule.portalAssetSummary();
  recorder.deepEqual(
    'E146.portalAssets.summary',
    {
      status: portalSummary.status,
      models: portalSummary.summary.models,
      textures: portalSummary.summary.textures,
      primitives: portalSummary.summary.primitives,
      vertexCount: portalSummary.summary.vertexCount,
      triangleCount: portalSummary.summary.triangleCount,
    },
    {
      status: 'ready',
      models: 2,
      textures: 4,
      primitives: 4,
      vertexCount: 991,
      triangleCount: 1210,
    },
  );
  const sceneCollisionEvidence = {
    schema: sceneCollisionModule.SCENE_COLLISION_SCHEMA,
    source: sceneCollisionModule.SCENE_COLLISION_SOURCE,
    authority: sceneCollisionModule.SCENE_COLLISION_AUTHORITY,
    candidateIndexPolicy: JSON.parse(
      JSON.stringify(sceneCollisionModule.SCENE_COLLISION_CANDIDATE_INDEX_POLICY),
    ),
    boundaries: [...sceneCollisionModule.SCENE_COLLISION_BOUNDARIES],
  };
  recorder.equal(
    'E146.sceneCollision.authority',
    sceneCollisionEvidence.authority,
    'candidate-diagnostic-only',
  );
  recorder.equal(
    'E146.sceneCollision.notAuthoritative',
    sceneCollisionEvidence.candidateIndexPolicy.authoritativeBlockingApplied,
    false,
  );

  return {
    terrain: {
      zoneIds: terrainImportZoneIds,
      missingIds: ['120', '220', '320', '520'],
      heightBytes: terrainHeightBytes,
      tinfoBytes: terrainTinfoBytes,
      summary: terrainSummary,
      zone599: {
        width: terrain599.width,
        height: terrain599.height,
        tinfoBytes: tinfoFirst.length,
        tinfoSha256: sha256(tinfoFirst),
        forbiddenCount: terrain599.forbiddenCount,
        tinfoCacheIdentity: tinfoFirst === tinfoSecond,
        collisionCacheIdentity: collisionFirst === collisionSecond,
      },
      moduleCache: {
        tinfo: 'module-level Map; no invalidation export',
        height: 'module-level Map; no invalidation export',
        collision: 'module-level Map; no invalidation export',
      },
    },
    environment: environmentEvidence,
    clientMap: {
      importSummary: {
        maps: clientMapImport.maps.length,
        tobZones: clientMapImport.tobZones.length,
        worldBaseMaps: clientMapImport.worldBaseMaps.length,
        worldBaseMapLayerCount: clientMapImport.summary.worldBaseMapLayerCount,
      },
      runtimeCases: mapRuntimeCases,
      placement: placementEvidence,
    },
    portalAssets: {
      status: portalSummary.status,
      summary: portalSummary.summary,
      modelIds: [...portalAssetsModule.PORTAL_ASSET_MODEL_IDS],
      textureNames: [...portalAssetsModule.PORTAL_ASSET_TEXTURE_NAMES],
      metadataCache: 'none-module-readMetadata-rereads-file',
    },
    sceneCollision: sceneCollisionEvidence,
  };
}

const EXPECTED_ZONEDATA_COLUMN_NAMES = Object.freeze([
  'ZoneID',
  'GameID',
  'Name',
  'ShortName',
  'exp_mod',
  'IP',
  'Port',
  'x_min',
  'y_min',
  'x_max',
  'y_max',
  'Mode',
  'MuxIP',
  'MuxPort',
  'NetdIP',
  'NetdPort',
  'Type',
  'Motd',
  'x_org',
  'y_org',
  'z_org',
  'Nation',
  'is_belong',
]);

function buildZoneDataEvidence(frmBuffer, mydBuffer, recorder) {
  const table = readLegacyTableBuffers(frmBuffer, mydBuffer);
  const activeStateBytes = Array.from(
    { length: table.physicalRowCount },
    (_, rowIndex) => mydBuffer[rowIndex * table.recordLength],
  );
  const activeStateSet = sortedUniqueNumbers(activeStateBytes);
  const columnNames = table.columns.map((column) => column.name);
  const zoneIds = table.rows.map((row) => Number(row.ZoneID));
  const zone599 = table.rows.find((row) => Number(row.ZoneID) === 599);
  const zone599Bounds = zone599
    ? {
      minX: Number(zone599.x_min),
      minY: Number(zone599.y_min),
      maxX: Number(zone599.x_max),
      maxY: Number(zone599.y_max),
      width: Number(zone599.x_max) - Number(zone599.x_min),
      height: Number(zone599.y_max) - Number(zone599.y_min),
    }
    : null;
  recorder.equal('E146.zoneData.recordLength', table.recordLength, 341);
  recorder.equal(
    'E146.zoneData.physicalRowCount',
    table.physicalRowCount,
    55,
  );
  recorder.equal('E146.zoneData.activeRowCount', table.rows.length, 55);
  recorder.equal('E146.zoneData.columnCount', table.columns.length, 23);
  recorder.deepEqual(
    'E146.zoneData.columnNames',
    columnNames,
    [...EXPECTED_ZONEDATA_COLUMN_NAMES],
  );
  recorder.deepEqual(
    'E146.zoneData.activeStateBytes',
    activeStateSet,
    [0xff],
  );
  recorder.equal(
    'E146.zoneData.allPhysicalRowsActive',
    activeStateBytes.every((value) => value === 0xff),
    true,
  );
  recorder.equal(
    'E146.zoneData.recordSpansExact',
    mydBuffer.length,
    table.physicalRowCount * table.recordLength,
  );
  recorder.deepEqual(
    'E146.zoneData.zoneIds',
    sortedUniqueNumbers(zoneIds),
    [...TARGET_RAW_IDS],
  );
  recorder.deepEqual('E146.zoneData.zone599.bounds', zone599Bounds, {
    minX: -20_000,
    minY: -2_000,
    maxX: -10_000,
    maxY: 8_000,
    width: 10_000,
    height: 10_000,
  });
  recorder.equal('E146.zoneData.uniqueZoneIds', new Set(zoneIds).size, 55);
  return {
    recordLength: table.recordLength,
    physicalRowCount: table.physicalRowCount,
    activeRowCount: table.rows.length,
    columnCount: table.columns.length,
    columnNames,
    columns: table.columns.map((column) => ({
      name: column.name,
      type: column.type,
      typeCode: column.typeCode,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
    })),
    activeStates: [0xff],
    activeStateBytes,
    rows: table.rows,
    zoneIds: sortedUniqueNumbers(zoneIds),
    zone599: zone599
      ? {
        row: zone599,
        bounds: zone599Bounds,
      }
      : null,
  };
}

function buildContentArchiveEvidence(
  contentBuffer,
  selectorRecords,
  recorder,
) {
  const content = JSON.parse(contentBuffer.toString('utf8'));
  const contentZoneRows = content.zoneData;
  const contentZoneIds = contentZoneRows.map((row) => Number(row.zoneId));
  const contentBoundsRows = contentZoneRows
    .map((row) => ({
      zoneId: Number(row.zoneId),
      gameId: Number(row.gameId),
      shortName: row.shortName,
      expMod: Number(row.expMod),
      mode: row.mode,
      typeMask: Number(row.typeMask),
      typeLabels: [...(row.typeLabels ?? [])],
      bounds: row.bounds,
      origin: row.origin,
      nation: Number(row.nation),
      isBelong: Number(row.isBelong),
    }))
    .sort((left, right) => left.zoneId - right.zoneId);
  const contentBoundsById = new Map(
    contentBoundsRows.map((row) => [row.zoneId, row]),
  );
  const playableZoneIds = content.playableZoneIds.map(Number);
  const contentSelectorIds = sortedUniqueNumbers(
    content.zones.map((zone) => Number(zone.id)),
  );
  const selectorIds = sortedUniqueNumbers(
    selectorRecords.map((record) => record.id),
  );
  const ticketItems = [2030, 2031].map((itemId) => {
    const item = content.itemDefinitions.find(
      (entry) => Number(entry.id) === itemId,
    );
    return {
      id: itemId,
      localizedName: item?.localizedName ?? null,
      sourceName: item?.sourceName ?? null,
      englishName: item?.englishName ?? null,
      category: item?.category ?? null,
      level: item?.level ?? null,
    };
  });
  recorder.equal('E146.content.schemaVersion', content.schemaVersion, 6);
  recorder.equal('E146.content.zoneData.count', contentZoneRows.length, 55);
  recorder.deepEqual(
    'E146.content.zoneData.ids',
    sortedUniqueNumbers(contentZoneIds),
    [...TARGET_RAW_IDS],
  );
  recorder.equal(
    'E146.content.zoneData.uniqueIds',
    new Set(contentZoneIds).size,
    55,
  );
  recorder.deepEqual(
    'E146.content.selectorIds',
    contentSelectorIds,
    selectorIds,
  );
  recorder.deepEqual(
    'E146.content.playableZoneIds.sorted',
    sortedUniqueNumbers(playableZoneIds),
    [...ACTIVE17_IDS],
  );
  recorder.equal(
    'E146.content.playableZoneIds.count',
    playableZoneIds.length,
    17,
  );
  recorder.deepEqual(
    'E146.content.zone599.bounds',
    contentBoundsById.get(599)?.bounds ?? null,
    {
      minX: -20_000,
      minY: -2_000,
      maxX: -10_000,
      maxY: 8_000,
      width: 10_000,
      height: 10_000,
    },
  );
  recorder.deepEqual(
    'E146.content.ticketItems',
    ticketItems,
    [
      {
        id: 2030,
        localizedName: '[票]荷雷森港口',
        sourceName: '[표] 호라이젠 항구',
        englishName: '[Ticket] Horaizen',
        category: 'scroll',
        level: 100,
      },
      {
        id: 2031,
        localizedName: '[票]赤色沙漠之岛',
        sourceName: '[표] 붉은 사막의 섬',
        englishName: '[Ticket] Island of Red Desert',
        category: 'scroll',
        level: 200,
      },
    ],
  );
  return {
    schemaVersion: content.schemaVersion,
    zoneDataCount: contentZoneRows.length,
    zoneIds: sortedUniqueNumbers(contentZoneIds),
    zonesCount: content.zones.length,
    contentSelectorIds,
    selectorIds,
    playableZoneIds,
    playableZoneIdsSorted: sortedUniqueNumbers(playableZoneIds),
    zoneDataBounds: contentBoundsRows,
    ticketItems,
  };
}

function buildActiveZoneListEvidence(
  zoneListBuffer,
  contentEvidence,
  recorder,
) {
  const text = zoneListBuffer.toString('utf8');
  const assignmentMatches = [...text.matchAll(/ZONES="([^"]*)"/gu)];
  const tokens = (assignmentMatches[0]?.[1] ?? '')
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
  const ids = tokens.map(Number);
  const nonzeroIds = ids.filter((zoneId) => zoneId !== 0);
  const declaredNonzeroOrder = nonzeroIds;
  const sortedNonzeroIds = sortedUniqueNumbers(nonzeroIds);
  recorder.equal('E146.activeZones.assignmentCount', assignmentMatches.length, 1);
  recorder.equal('E146.activeZones.exportCurrent', /\nexport ZONES\r?\n?$/u.test(text), true);
  recorder.deepEqual('E146.activeZones.tokens', tokens, [
    '000', '120', '121', '122', '131', '199', '220', '221', '222', '299',
    '320', '321', '322', '399', '410', '499', '599', '520',
  ]);
  recorder.deepEqual('E146.activeZones.ids', ids, [
    0, 120, 121, 122, 131, 199, 220, 221, 222, 299,
    320, 321, 322, 399, 410, 499, 599, 520,
  ]);
  recorder.deepEqual('E146.activeZones.nonzeroSorted', sortedNonzeroIds, [...ACTIVE17_IDS]);
  recorder.deepEqual('E146.activeZones.nonzeroDeclaredOrder', declaredNonzeroOrder, [
    120, 121, 122, 131, 199, 220, 221, 222, 299,
    320, 321, 322, 399, 410, 499, 599, 520,
  ]);
  recorder.equal('E146.activeZones.countWithZero', ids.length, 18);
  recorder.equal('E146.activeZones.countNonzero', nonzeroIds.length, 17);
  recorder.equal('E146.activeZones.uniqueNonzero', sortedNonzeroIds.length, 17);
  recorder.equal('E146.activeZones.leadingZero', ids[0], 0);
  recorder.deepEqual(
    'E146.activeZones.contentPolicyParity',
    sortedNonzeroIds,
    contentEvidence.playableZoneIdsSorted,
  );
  return {
    declaredZoneCount: ids.length,
    activeZoneCount: nonzeroIds.length,
    declaredIds: ids,
    activeZoneIds: [...ACTIVE17_IDS],
    declaredActiveOrder: declaredNonzeroOrder,
    leadingZeroPresent: ids[0] === 0,
    declarationPrefix: 'ZONES=',
    exportStatementPresent: /\nexport ZONES\r?\n?$/u.test(text),
  };
}

function buildZoningPointsEvidence(zoningPointsBuffer, recorder) {
  const document = JSON.parse(zoningPointsBuffer.toString('utf8'));
  const records = document.records ?? [];
  const graph = document.graph ?? {};
  const directedEdges = graph.directedEdges ?? [];
  const pairs = graph.undirectedEdges ?? graph.pairs ?? [];
  const activeScopeIds = sortedUniqueNumbers(
    (document.activeZoneScope?.ids ?? []).map(Number),
  );
  const statusAll255 = records.every(
    (record) => record.sourceStatusByte === 0xff,
  );
  const ticketRecords = records
    .filter((record) => Number(record.need_itemid) !== 0)
    .map((record) => ({
      id: `${record.ZoneID}->${record.ToZoneID}`,
      fromZoneId: Number(record.ZoneID),
      toZoneId: Number(record.ToZoneID),
      zpid: Number(record.ZPID),
      needItemId: Number(record.need_itemid),
      needItemType: Number(record.need_itemtype),
      needItemTypeLabel: record.needItemTypeLabel,
      sourcePhysicalIndex: Number(record.sourcePhysicalIndex),
      sourceRecordSha256: record.sourceRecordSha256,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
  const activeDirectedEdges = directedEdges.map((edge) => ({
    id: edge.id,
    from: edge.from,
    to: edge.to,
    fromZoneId: Number(edge.fromZoneId),
    toZoneId: Number(edge.toZoneId),
    zpid: Number(edge.zpid),
    gameId: Number(edge.gameId),
    priority: Number(edge.priority),
    triggerBox: edge.triggerBox,
    delta: edge.delta,
    ticket: {
      required: Boolean(edge.ticket?.required),
      needItemId: Number(edge.ticket?.needItemId ?? 0),
      needItemType: Number(edge.ticket?.needItemType ?? 0),
      needItemTypeLabel: edge.ticket?.needItemTypeLabel ?? null,
    },
    evidence: {
      kind: edge.evidence?.kind ?? null,
      zpid: Number(edge.evidence?.zpid ?? edge.zpid),
      sourcePhysicalIndex: Number(edge.evidence?.sourcePhysicalIndex),
      sourceOffset: Number(edge.evidence?.sourceOffset),
      sourceRecordSha256: edge.evidence?.sourceRecordSha256 ?? null,
    },
  }));
  const excludedRowsTouchingScope =
    graph.coverage?.excludedRowsTouchingScope ?? [];
  const coverage = {
    activeZoneCount: Number(graph.coverage?.activeZoneCount),
    connectedZoneCount: Number(graph.coverage?.connectedZoneCount),
    isolatedZoneIds: (graph.coverage?.isolatedZoneIds ?? []).map(String),
    connectedComponents: (graph.coverage?.connectedComponents ?? []).map(
      (component) => component.map(String),
    ),
  };
  recorder.equal('E146.zoningPoints.schema', document.schema, 1);
  recorder.equal('E146.zoningPoints.kind', document.kind, 'gayax-zoning-points');
  recorder.equal('E146.zoningPoints.recordCount', records.length, 110);
  recorder.equal('E146.zoningPoints.allSourceStatus255', statusAll255, true);
  recorder.deepEqual(
    'E146.zoningPoints.activeScopeIds',
    activeScopeIds,
    [...ACTIVE17_IDS],
  );
  recorder.equal(
    'E146.zoningPoints.activeDirectedEdges',
    directedEdges.length,
    34,
  );
  recorder.equal('E146.zoningPoints.undirectedPairs', pairs.length, 17);
  recorder.deepEqual(
    'E146.zoningPoints.excludedRowsTouchingScope',
    excludedRowsTouchingScope.map((row) => row.zpid),
    [61, 62, 81, 82, 85, 86],
  );
  recorder.deepEqual('E146.zoningPoints.coverage', coverage, {
    activeZoneCount: 17,
    connectedZoneCount: 16,
    isolatedZoneIds: ['410'],
    connectedComponents: [
      [
        '120', '121', '122', '131', '199', '220', '221', '222', '299',
        '320', '321', '322', '399', '499', '520', '599',
      ],
      ['410'],
    ],
  });
  recorder.deepEqual('E146.zoningPoints.ticketRecords', ticketRecords, [
    {
      id: '199->599',
      fromZoneId: 199,
      toZoneId: 599,
      zpid: 112,
      needItemId: 2031,
      needItemType: 2,
      needItemTypeLabel: 'disappear',
      sourcePhysicalIndex: 107,
      sourceRecordSha256:
        '6705682e65e3ab3cad5548f48d3ab1cb3048337907b952797e1ede609a9eb1f6',
    },
    {
      id: '599->199',
      fromZoneId: 599,
      toZoneId: 199,
      zpid: 111,
      needItemId: 2030,
      needItemType: 2,
      needItemTypeLabel: 'disappear',
      sourcePhysicalIndex: 108,
      sourceRecordSha256:
        '3e7844488b7bd3ca4297766a0a90564044bd6979ad2e65fba50acb9749915cc1',
    },
  ]);
  return {
    schema: document.schema,
    kind: document.kind,
    recordCount: records.length,
    allSourceStatus255: statusAll255,
    activeScopeIds,
    directGraph: {
      scope: graph.scope,
      directedEdgeCount: directedEdges.length,
      undirectedPairCount: pairs.length,
      coverage,
      excludedRowsTouchingScope,
      directedEdges: activeDirectedEdges,
    },
    ticketRecords,
  };
}

function buildPredecessorCrossChecks({
  buffers,
  binaryEvidence,
  zoneDataEvidence,
  selectorRecords,
  rawHeightInventory,
  rawTinfoInventory,
  regionCensusEvidence,
  zone599Evidence,
  resolverEvidence,
  loaderScenarios,
  tinfoScenarios,
  gamedScenarios,
  travelScenarios,
  clientSessionScenarios,
  terrainEnvironmentEvidence,
  activeZoneEvidence,
  zoningPointsEvidence,
  recorder,
}) {
  const parse = (key) => JSON.parse(buffers.get(key).toString('utf8'));
  const e110Tinfo = parse('e110TinfoContract');
  const e110Handler = parse('e110HandlerContract');
  const e116 = parse('e116RuntimeGates');
  const e134 = parse('e134OriginalEvidence');
  const e136 = parse('e136SeamMatrix');
  const e137 = parse('e137ResolverMatrix');
  const e139Acceptance = parse('e139AcceptanceContract');
  const e139Lifecycle = parse('e139BinaryLifecycle');
  const e143Manifest = parse('e143Manifest');

  const combinedTinfoFixtures = {
    ...tinfoScenarios.fixtures,
    freeAfterOuterCallocFailureHazard: {
      nullPointerHazard: tinfoScenarios.outerFreeHazard.state.hazards
        .includes('null-tm-dereference-at-free-loop'),
    },
  };
  recorder.equal(
    'E146.predecessor.e110.tinfo.schema',
    e110Tinfo.schema,
    'gayax-e110-zone-reconnect-ring-evidence-v1#tinfo-contract',
  );
  recorder.equal('E146.predecessor.e110.tinfo.evidenceId', e110Tinfo.evidenceId, 'E110');
  recorder.equal('E146.predecessor.e110.tinfo.status', e110Tinfo.status, 'B-partial');
  recorder.equal(
    'E146.predecessor.e110.tinfo.writeSite',
    e110Tinfo.hasTinfoCensus.write.immediateSite,
    binaryEvidence.zoned.tinfo.hasTinfoWriteSite,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.writeInstruction',
    e110Tinfo.hasTinfoCensus.write.bytesHex,
    binaryEvidence.zoned.tinfo.hasTinfoWriteInstruction,
  );
  recorder.deepEqual(
    'E146.predecessor.e110.tinfo.fixtures',
    combinedTinfoFixtures,
    e110Tinfo.syntheticFixtures,
  );
  recorder.deepEqual(
    'E146.predecessor.e116.tinfo.failureReturns',
    e116.reconnectContract.e110Corrections.tinfoLifecycle.readZoneTinfo.failureReturns,
    e110Tinfo.lifecycle.readZoneTinfo.failureReturns,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.failureClearsHasTinfo',
    e110Tinfo.lifecycle.readZoneTinfo.failureClearsHasTinfo,
    false,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.freeClearsHasTinfo',
    e110Tinfo.lifecycle.freeTinfo.clearsHasTinfo,
    false,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.freeClearsTm',
    e110Tinfo.lifecycle.freeTinfo.clearsTm,
    false,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.repeatedFreeHazard',
    e110Tinfo.lifecycle.freeTinfo.doubleFreeHazardWhenCalledTwice,
    true,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.nullTmHazard',
    e110Tinfo.lifecycle.freeTinfo.nullTmDereferenceHazardWhenHasTinfoNonzero,
    true,
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.runtimeObserved',
    e110Tinfo.lifecycle.hazard.runtimeObserved,
    false,
  );
  const e110ZonedFunctions = Object.fromEntries(
    e110Tinfo.functions.map((entry) => [entry.name, entry]),
  );
  const zonedFunctionByName = Object.fromEntries(
    binaryEvidence.zoned.functions.map((entry) => [entry.name, entry]),
  );
  for (const name of ['read_zone_tinfo', 'free_tinfo']) {
    recorder.equal(
      `E146.predecessor.e110.function.${name}.address`,
      zonedFunctionByName[name].address,
      e110ZonedFunctions[name].address,
    );
    recorder.equal(
      `E146.predecessor.e110.function.${name}.size`,
      zonedFunctionByName[name].size,
      e110ZonedFunctions[name].size,
    );
    recorder.equal(
      `E146.predecessor.e110.function.${name}.sha256`,
      zonedFunctionByName[name].sha256,
      e110ZonedFunctions[name].sha256,
    );
  }
  const e110GetTinfoPosition = e110Tinfo.hasTinfoCensus.reads.find(
    (entry) => entry.function === 'get_tinfo_position',
  );
  recorder.equal(
    'E146.predecessor.e110.function.get_tinfo_position.address',
    zonedFunctionByName.get_tinfo_position.address,
    e110GetTinfoPosition.functionAddress,
  );
  recorder.equal(
    'E146.predecessor.e110.function.get_tinfo_position.size',
    zonedFunctionByName.get_tinfo_position.size,
    e110GetTinfoPosition.functionSize,
  );
  recorder.deepEqual(
    'E146.predecessor.e110.tinfo.readLoadOrder',
    e110Tinfo.lifecycle.singleZoneStaticSemantics.readLoadOrder,
    ['read_zone_bounds', 'read_zoning_points', 'read_zone_heightmap', 'read_zone_tinfo'],
  );
  recorder.deepEqual(
    'E146.predecessor.e110.tinfo.freeOrder',
    e110Tinfo.lifecycle.singleZoneStaticSemantics.freeOrder,
    ['free_heightmap', 'free_tinfo'],
  );
  recorder.deepEqual(
    'E146.predecessor.e110.tinfo.reloadChain',
    e110Tinfo.lifecycle.singleZoneStaticSemantics.reloadChain,
    ['DoUpGameDesign', 'restart_all_spawn', 'free_zone_data', 'read_zone_data'],
  );
  recorder.equal(
    'E146.predecessor.e110.tinfo.runtimeZoneSwitchEdgeFound',
    e110Tinfo.lifecycle.singleZoneStaticSemantics.runtimeZoneSwitchEdgeFound,
    false,
  );

  recorder.equal(
    'E146.predecessor.e110.handler.entryAddress',
    e110Handler.handler0004.entry.address,
    hex(CLIENT_HANDLER_SPEC.va),
  );
  recorder.equal(
    'E146.predecessor.e110.handler.entrySize',
    e110Handler.handler0004.entry.size,
    CLIENT_HANDLER_SPEC.prefixSize,
  );
  recorder.equal(
    'E146.predecessor.e110.handler.entrySha256',
    e110Handler.handler0004.entry.sha256,
    CLIENT_HANDLER_SPEC.prefixSha256,
  );
  recorder.equal(
    'E146.predecessor.e110.handler.failureAnchor',
    Number.parseInt(e110Handler.handler0004.failureBranch.anchor, 16),
    0x0044_4c41,
  );
  recorder.equal(
    'E146.predecessor.e110.handler.failureWrite',
    e110Handler.handler0004.failureBranch.write,
    'this+0x08 = 4',
  );
  recorder.equal(
    'E146.predecessor.e110.handler.failureEarlyReturn',
    e110Handler.handler0004.failureBranch.earlyReturn,
    true,
  );
  recorder.equal(
    'E146.predecessor.e110.handler.state5WritePresentInBody',
    e110Handler.handler0004.failureBranch.state5WritePresentInBody,
    false,
  );
  recorder.deepEqual(
    'E146.predecessor.e110.handler.sendConstructors',
    e110Handler.sendConstructors.map((entry) => ({
      name: entry.name,
      address: entry.address,
      opcode: entry.opcode,
      invocationSite: entry.invocationSite,
    })),
    binaryEvidence.client.handler.tailSends.map((entry, index) => ({
      name: `FUN_${entry.target.slice(2)}`,
      address: entry.target,
      opcode: hex(EXPECTED_TAIL_SENDS[index].opcode, 4),
      invocationSite: entry.site,
    })),
  );
  const e110TailOpcodes = e110Handler.sendConstructors.map(
    (entry) => Number.parseInt(entry.opcode, 16),
  );
  recorder.deepEqual(
    'E146.predecessor.e110.handler.tailSendOrder',
    e110Handler.handler0004.tailSendOrder,
    e110TailOpcodes,
  );
  recorder.deepEqual(
    'E146.predecessor.e110.handler.tailCallSites',
    e110Handler.handler0004.tailSendOrder.map((_, index) => ({
      site: e110Handler.sendConstructors[index].invocationSite,
      target: e110Handler.sendConstructors[index].address,
    })),
    binaryEvidence.client.handler.tailSends.map((entry) => ({
      site: entry.site,
      target: entry.target,
    })),
  );
  recorder.equal(
    'E146.predecessor.e110.handler.failureFixtureState',
    e110Handler.syntheticFixtures.failure0004.state,
    4,
  );
  recorder.equal(
    'E146.predecessor.e110.handler.successFixtureStateWrite',
    e110Handler.syntheticFixtures.success0004.successStateWrite,
    null,
  );

  recorder.equal('E146.predecessor.e116.schema', e116.schema, 'gayax-e116-runtime-gates-v1');
  recorder.equal('E146.predecessor.e116.status', e116.status, 'blocked');
  recorder.equal('E146.predecessor.e116.runtimeClaim', e116.runtimeClaim, false);
  recorder.equal('E146.predecessor.e116.historicalLogsOnly', e116.historicalLogsOnly, true);
  recorder.equal('E146.predecessor.e116.gates.count', e116.gates.length, 5);
  recorder.equal(
    'E146.predecessor.e116.gamed.zoneStatusEntries',
    e116.reconnectContract.gamedAndMux.zoneStatusEntries,
    600,
  );
  recorder.equal(
    'E146.predecessor.e116.gamed.zoneStatusEntryBytes',
    e116.reconnectContract.gamedAndMux.zoneStatusEntryBytes,
    1388,
  );
  recorder.equal(
    'E146.predecessor.e116.gamed.zoneStatusPackedBytes',
    e116.reconnectContract.gamedAndMux.zoneStatusPackedBytes,
    300,
  );
  recorder.equal(
    'E146.predecessor.e116.gamed.zoneStatusOpcode',
    e116.reconnectContract.gamedAndMux.zoneStatusOpcode,
    '0xa002',
  );
  recorder.equal(
    'E146.predecessor.e116.gamed.tickPeriod',
    e116.reconnectContract.zonedLifecycle.tickPulsePeriod,
    60,
  );
  recorder.equal(
    'E146.predecessor.e116.tinfo.writeSite',
    e116.reconnectContract.e110Corrections.tinfoLifecycle.readZoneTinfo
      .successWritesHasTinfoOneAt,
    e110Tinfo.lifecycle.readZoneTinfo.successWritesHasTinfoOneAt,
  );
  recorder.equal(
    'E146.predecessor.e116.tinfo.runtimeObserved',
    e116.reconnectContract.e110Corrections.tinfoLifecycle.hazard.runtimeObserved,
    false,
  );
  recorder.equal(
    'E146.predecessor.e116.rawRingProducerOpen',
    /remains unclosed/u.test(e116.reconnectContract.e110Corrections.rawRingProducer),
    true,
  );

  const e134Tickets = e134.originalEvidence.tickets;
  const travelTicketDirections = travelScenarios.network.edges
    .flatMap((edge) => edge.directions)
    .filter((direction) => direction.ticket.required);
  recorder.equal('E146.predecessor.e134.summary.assertions', e134.summary.assertions, 138);
  recorder.equal('E146.predecessor.e134.summary.failed', e134.summary.failedAssertions, 0);
  recorder.equal('E146.predecessor.e134.tickets.noRollbackAfterConsume', e134Tickets.noRollbackAfterConsume, true);
  recorder.equal('E146.predecessor.e134.tickets.noTimedCooldown', e134Tickets.noTimedCooldown, true);
  recorder.deepEqual(
    'E146.predecessor.e134.ticketDirections',
    [
      {
        id: e134Tickets.directions.outbound.id,
        zpid: e134Tickets.directions.outbound.zpid,
        needItemId: e134Tickets.directions.outbound.ticket.needItemId,
        needItemType: e134Tickets.directions.outbound.ticket.needItemType,
      },
      {
        id: e134Tickets.directions.inbound.id,
        zpid: e134Tickets.directions.inbound.zpid,
        needItemId: e134Tickets.directions.inbound.ticket.needItemId,
        needItemType: e134Tickets.directions.inbound.ticket.needItemType,
      },
    ],
    travelTicketDirections.map((direction) => ({
      id: direction.id,
      zpid: direction.zpid,
      needItemId: direction.ticket.needItemId,
      needItemType: direction.ticket.needItemType,
    })),
  );
  recorder.equal(
    'E146.predecessor.e134.zoneData.recordLength',
    e134.originalEvidence.zoneData.recordLength,
    zoneDataEvidence.recordLength,
  );
  recorder.equal(
    'E146.predecessor.e134.zoneData.physicalRowCount',
    e134.originalEvidence.zoneData.physicalRowCount,
    zoneDataEvidence.physicalRowCount,
  );
  recorder.equal(
    'E146.predecessor.e134.zoningPoint.physicalRowCount',
    e134.originalEvidence.zoningPoint.physicalRowCount,
    110,
  );
  recorder.equal(
    'E146.predecessor.e134.zoningPoint.recordLength',
    e134.originalEvidence.zoningPoint.recordLength,
    63,
  );
  recorder.equal(
    'E146.predecessor.e134.safepoint.threshold',
    e134.originalEvidence.safepoint.static.boundary.zThreshold,
    -500,
  );
  recorder.equal(
    'E146.predecessor.e134.safepoint.boundaryTarget',
    e134.originalEvidence.safepoint.static.boundary.targetZoneId,
    '121',
  );
  recorder.equal(
    'E146.predecessor.e134.safepoint.runtimeCaveat',
    /实际不跨区回退 101/u.test(e134.originalEvidence.safepoint.runtimeFallbackCaveat),
    true,
  );

  const e136Selector = e136.selectorAndNeighborhood.selectorSource.zone599;
  const selector599 = selectorRecords.find((record) => record.id === 599);
  recorder.equal('E146.predecessor.e136.schema', e136.schema, 'gayax.e136.seam-neighborhood-matrix.v1');
  recorder.equal('E146.predecessor.e136.selector.records', e136.summary.selectorRecords, 49);
  recorder.equal('E146.predecessor.e136.selector.bit1Pass', e136.selectorAndNeighborhood.selectorSource.bit1Pass, 36);
  recorder.equal('E146.predecessor.e136.selector.bit2Pass', e136.selectorAndNeighborhood.selectorSource.bit2Pass, 46);
  recorder.deepEqual(
    'E146.predecessor.e136.selector.zone599',
    {
      order: selector599.order,
      id: selector599.id,
      name: selector599.name,
      flagLine: selector599.flagLine,
      typeLine: selector599.typeLine,
      type: selector599.type,
      runtimeFlags: selector599.runtimeFlags,
      xMin: selector599.xMin,
      yMin: selector599.yMin,
      width: selector599.width,
      height: selector599.height,
      xMaxExclusive: selector599.xMaxExclusive,
      yMaxExclusive: selector599.yMaxExclusive,
      selectorEligible: selector599.selectorEligible,
    },
    e136Selector,
  );
  recorder.deepEqual(
    'E146.predecessor.e136.neighborOffsets',
    e136.selectorAndNeighborhood.neighborTable.offsets,
    NEIGHBOR_OFFSETS.map((offset) => [...offset]),
  );
  const e136Zone599 = e136.selectorAndNeighborhood.zone599;
  recorder.deepEqual(
    'E146.predecessor.e136.zone599.rects',
    {
      zoneDataBounds: zone599Evidence.zoneDataBounds,
      rawDeclaredRect: zone599Evidence.rawDeclaredRect,
      correctedRect: zone599Evidence.correctedRect,
      yShiftChunks: zone599Evidence.yShiftChunks,
      rawRectMappedCounts: zone599Evidence.rawRectMappedCounts,
      correctedRectMappedCounts: zone599Evidence.correctedRectMappedCounts,
    },
    {
      zoneDataBounds: e136Zone599.zoneDataBounds,
      rawDeclaredRect: e136Zone599.rawDeclaredRect,
      correctedRect: e136Zone599.correctedRect,
      yShiftChunks: e136Zone599.yShiftChunks,
      rawRectMappedCounts: e136Zone599.rawRectMappedCounts,
      correctedRectMappedCounts: e136Zone599.correctedRectMappedCounts,
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e136.zone599.probes',
    zone599Evidence.probes.map((probe) => ({
      chunkX: probe.chunkX,
      chunkY: probe.chunkY,
      directResolved: probe.resolved,
    })),
    e136Zone599.probes.map((probe) => ({
      chunkX: probe.chunkX,
      chunkY: probe.chunkY,
      directResolved: probe.directResolved,
    })),
  );
  recorder.deepEqual(
    'E146.predecessor.e136.zone599.neighborScan',
    {
      scanChunks: zone599Evidence.neighborScan.scanChunks,
      queriesResolving599: zone599Evidence.neighborScan.queriesResolving599,
      currentChunksTouching599:
        zone599Evidence.neighborScan.currentChunksTouching599,
      uniqueTargetsResolving599:
        zone599Evidence.neighborScan.uniqueTargetsResolving599,
      uniqueTargetRows: zone599Evidence.neighborScan.uniqueTargetRows,
      queriesByCurrentY: zone599Evidence.neighborScan.queriesByCurrentY,
    },
    {
      scanChunks: e136Zone599.neighborScan.scanChunks,
      queriesResolving599: e136Zone599.neighborScan.queriesResolving599,
      currentChunksTouching599:
        e136Zone599.neighborScan.currentChunksTouching599,
      uniqueTargetsResolving599:
        e136Zone599.neighborScan.uniqueTargetsResolving599,
      uniqueTargetRows: e136Zone599.neighborScan.uniqueTargetRows,
      queriesByCurrentY: e136Zone599.neighborScan.queriesByCurrentY,
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e136.regionCensus',
    regionCensusEvidence,
    e136.selectorAndNeighborhood.regionCensus,
  );
  recorder.deepEqual(
    'E146.predecessor.e136.summary',
    e136.summary,
    {
      legacy: { seams: 29, worlds: 5, highContrast: 11, maximum: 21.95, median: 1.39 },
      canonical499: { seams: 32, worlds: 5, highContrast: 12, maximum: 21.95, median: 1.39 },
      addedCanonicalSeams: 3,
      selectorRecords: 49,
      neighborOffsets: 37,
      neighborCensus: regionCensusEvidence.totals,
      runtime499Layers: 11,
      combinedSceneCounts: { environment: 171, vegetation: 1821, scatter: 512 },
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e136.rawInventory',
    {
      height: {
        fileCount: rawHeightInventory.fileCount,
        missingIds: rawHeightInventory.missingIds,
        bytes: rawHeightInventory.bytes,
        aggregateSha256: rawHeightInventory.aggregateSha256,
      },
      tinfo: {
        fileCount: rawTinfoInventory.fileCount,
        missingIds: rawTinfoInventory.missingIds,
        bytes: rawTinfoInventory.bytes,
        aggregateSha256: rawTinfoInventory.aggregateSha256,
      },
    },
    {
      height: {
        fileCount: 53,
        missingIds: [120, 520],
        bytes: 91_922_794,
        aggregateSha256:
          'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
      },
      tinfo: {
        fileCount: 51,
        missingIds: [120, 220, 320, 520],
        bytes: 45_056_000,
        aggregateSha256:
          '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
      },
    },
  );

  recorder.equal(
    'E146.predecessor.e137.schema',
    e137.schema,
    'gayax.e137.zone-resolver-divergence-matrix.v1',
  );
  recorder.equal('E146.predecessor.e137.staticOnly', e137.staticOnly, true);
  recorder.equal('E146.predecessor.e137.runtimeClaim', e137.runtimeClaim, false);
  recorder.deepEqual(
    'E146.predecessor.e137.zoneSets',
    resolverEvidence.zoneSets,
    e137.zoneSets,
  );
  recorder.deepEqual(
    'E146.predecessor.e137.counts',
    {
      comparableClientCenters: resolverEvidence.counts.comparableCenters,
      consistentCenters: resolverEvidence.counts.consistentCenters,
      divergentCenters: resolverEvidence.counts.divergentCenters,
      fallbackToParentDivergences: resolverEvidence.counts.fallbackToParent,
      activeCandidateRerouteDivergences:
        resolverEvidence.counts.activeCandidateReroute,
      quantizedBoundDeltaFields:
        resolverEvidence.counts.quantizedBoundDeltaFields,
      maxQuantizedBoundDelta:
        resolverEvidence.counts.maxQuantizedBoundDelta,
    },
    {
      comparableClientCenters: e137.counts.comparableClientCenters,
      consistentCenters: e137.counts.consistentCenters,
      divergentCenters: e137.counts.divergentCenters,
      fallbackToParentDivergences:
        e137.counts.fallbackToParentDivergences,
      activeCandidateRerouteDivergences:
        e137.counts.activeCandidateRerouteDivergences,
      quantizedBoundDeltaFields: e137.counts.quantizedBoundDeltaFields,
      maxQuantizedBoundDelta: e137.counts.maxQuantizedBoundDelta,
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e137.rows.core',
    resolverEvidence.rows.map((row) => ({
      rowId: row.rowId,
      zoneId: row.zoneId,
      parentRegionId: row.parentRegionId,
      rawCenter: row.rawCenter,
      contentCenter: row.contentCenter,
      centerDelta: row.centerDelta,
      original: {
        resultZoneId: row.original.resultZoneId,
        matchedCandidateId: row.original.matchedCandidateId,
        fallback: row.original.fallback,
      },
      web: {
        resultZoneId: row.web.resultZoneId,
        matchedCandidateId: row.web.matchedCandidateId,
        fallback: row.web.fallback,
      },
      relationship: row.relationship,
      divergenceClass: row.divergenceClass,
    })),
    e137.rows.map((row) => ({
      rowId: row.rowId,
      zoneId: row.zoneId,
      parentRegionId: row.parentRegionId,
      rawCenter: row.rawCenter,
      contentCenter: row.contentCenter,
      centerDelta: row.centerDelta,
      original: {
        resultZoneId: row.original.resultZoneId,
        matchedCandidateId: row.original.matchedCandidateId,
        fallback: row.original.fallback,
      },
      web: {
        resultZoneId: row.web.resultZoneId,
        matchedCandidateId: row.web.matchedCandidateId,
        fallback: row.web.fallback,
      },
      relationship: row.relationship,
      divergenceClass: row.divergenceClass,
    })),
  );
  recorder.deepEqual(
    'E146.predecessor.e137.quantization',
    {
      maxAbsDelta: resolverEvidence.counts.maxQuantizedBoundDelta,
      nonzeroDeltas: resolverEvidence.quantizationDeltas,
    },
    {
      maxAbsDelta: e137.rawContentQuantization.maxAbsDelta,
      nonzeroDeltas: e137.rawContentQuantization.nonzeroDeltas,
    },
  );
  const e137SpecialByRequest = new Map(
    e137.specialProbes.map((probe) => [
      `${probe.request.currentZoneId}:${probe.request.x},${probe.request.y}`,
      probe,
    ]),
  );
  for (const probe of resolverEvidence.specialProbes.slice(0, 2)) {
    const predecessor = e137SpecialByRequest.get(probe.id);
    recorder.equal(
      `E146.predecessor.e137.special.${probe.id}.present`,
      Boolean(predecessor),
      true,
    );
    recorder.deepEqual(
      `E146.predecessor.e137.special.${probe.id}.result`,
      {
        original: probe.original.resultZoneId,
        web: probe.web.resultZoneId,
        relationship: probe.relationship,
      },
      {
        original: predecessor.original.resultZoneId,
        web: predecessor.web.resultZoneId,
        relationship: predecessor.relation,
      },
    );
  }

  recorder.equal(
    'E146.predecessor.e139.acceptance.schema',
    e139Acceptance.schema,
    'gayax.e139.zone-status-activation-contract.v1',
  );
  recorder.equal('E146.predecessor.e139.acceptance.staticOnly', e139Acceptance.staticOnly, true);
  recorder.equal('E146.predecessor.e139.acceptance.runtimeClaim', e139Acceptance.runtimeClaim, false);
  recorder.deepEqual(
    'E146.predecessor.e139.acceptance.summary',
    {
      total: e139Acceptance.assertionSummary.total,
      passed: e139Acceptance.assertionSummary.passed,
      failed: e139Acceptance.assertionSummary.failed,
    },
    { total: 892, passed: 892, failed: 0 },
  );
  recorder.deepEqual(
    'E146.predecessor.e139.activeBoundary',
    {
      zoneDataRows: e139Acceptance.requiredAssertions.activationBoundary.zoneDataRows,
      clientZoneRows: e139Acceptance.requiredAssertions.activationBoundary.clientZoneRows,
      activeZoneIds: e139Acceptance.requiredAssertions.activationBoundary.activeZoneIds,
      activeZoneCount: e139Acceptance.requiredAssertions.activationBoundary.activeZoneCount,
      legacyRegionCount: e139Acceptance.requiredAssertions.activationBoundary.legacyRegionCount,
      rawExtraIds: e139Acceptance.requiredAssertions.activationBoundary.rawExtraIds,
      clientOnlyIds: e139Acceptance.requiredAssertions.activationBoundary.clientOnlyIds,
      zone420OverlayNoSilentMerge:
        e139Acceptance.requiredAssertions.activationBoundary.zone420OverlayNoSilentMerge,
      combinedTravelEdgeCount:
        e139Acceptance.requiredAssertions.activationBoundary.combinedTravelEdgeCount,
    },
    {
      zoneDataRows: zoneDataEvidence.activeRowCount,
      clientZoneRows: selectorRecords.length,
      activeZoneIds: [...ACTIVE17_IDS],
      activeZoneCount: activeZoneEvidence.activeZoneCount,
      legacyRegionCount: 29,
      rawExtraIds: [3, 4, 5, 6, 7, 8, 99, 205],
      clientOnlyIds: [1, 107],
      zone420OverlayNoSilentMerge: true,
      combinedTravelEdgeCount: travelScenarios.network.stats.combinedZoneMappingEdges,
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e139.gamedStorage',
    {
      zstatusAddress: e139Lifecycle.storageAndSymbols.gamed.zstatusAddress,
      zstatusChangedAddress:
        e139Lifecycle.storageAndSymbols.gamed.zstatusChangedAddress,
      statusSlotCount: e139Lifecycle.storageAndSymbols.gamed.statusSlotCount,
      statusRecordByteSize:
        e139Lifecycle.storageAndSymbols.gamed.statusRecordByteSize,
      statusArrayByteSize:
        e139Lifecycle.storageAndSymbols.gamed.statusArrayByteSize,
      heartbeatTickPulseModulus:
        e139Lifecycle.storageAndSymbols.gamed.heartbeatTickPulseModulus,
    },
    {
      zstatusAddress: binaryEvidence.gamed.zstatusSymbol.address,
      zstatusChangedAddress: '0x08091020',
      statusSlotCount: 600,
      statusRecordByteSize: 1388,
      statusArrayByteSize: binaryEvidence.gamed.zstatusSymbol.size,
      heartbeatTickPulseModulus: 60,
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e139.gamedStatusTransitions',
    gamedScenarios.transitionFixtures,
    e139Lifecycle.lifecycleSemantics.gamedDoUpZoneStatus.fixtures,
  );
  recorder.deepEqual(
    'E146.predecessor.e139.gamedTickFixture',
    {
      statusSlotCount: gamedScenarios.tickContract.statusSlotCount,
      packedByteLength: gamedScenarios.tickContract.packedByteLength,
      packedBytesHex: gamedScenarios.tickContract.packedBytesHex,
      packedFirstByteHex: gamedScenarios.tickContract.packedFirstByteHex,
      packedLastByteHex: gamedScenarios.tickContract.packedLastByteHex,
      emittedStatusCount: gamedScenarios.tickContract.emittedStatusCount,
      emittedEntries: gamedScenarios.tickContract.emittedEntries,
      emittedOnlyNonzero: gamedScenarios.tickContract.emittedOnlyNonzero,
      dirtyBefore: gamedScenarios.tickContract.dirtyBefore,
      dirtyAfter: gamedScenarios.tickContract.dirtyAfter,
      dirtyCleared: gamedScenarios.tickContract.dirtyCleared,
    },
    e139Lifecycle.lifecycleSemantics.gamedTickUpdate.fixture,
  );
  recorder.deepEqual(
    'E146.predecessor.e139.gamedEmptyTickFixture',
    {
      packedByteLength: gamedScenarios.emptyTick.packedByteLength,
      packedBytesHex: gamedScenarios.emptyTick.packedBytesHex,
      emittedStatusCount: gamedScenarios.emptyTick.emittedStatusCount,
      emittedEntries: gamedScenarios.emptyTick.emittedEntries,
      dirtyAfter: gamedScenarios.emptyTick.dirtyAfter,
    },
    e139Lifecycle.lifecycleSemantics.gamedTickUpdate.emptyFixture,
  );
  const e139HeartbeatAnchor = e139Lifecycle.binaries.gamed.functionAnchors
    .find((entry) => entry.id === 'heartbeat.tickEvery60Pulses');
  recorder.deepEqual(
    'E146.predecessor.e139.heartbeatAnchor',
    {
      id: e139HeartbeatAnchor?.id ?? null,
      patternHex: e139HeartbeatAnchor?.patternHex ?? null,
      offset: e139HeartbeatAnchor?.matches?.[0]?.offset ?? null,
      address: e139HeartbeatAnchor?.matches?.[0]?.addressHex ?? null,
    },
    {
      id: 'heartbeat.tickEvery60Pulses',
      patternHex: gamedScenarios.heartbeatPattern.bytesHex,
      offset: gamedScenarios.heartbeatPattern.offsetWithinHeartbeat,
      address: '0x0804c02f',
    },
  );
  recorder.deepEqual(
    'E146.predecessor.e139.heartbeatPulseGate',
    {
      pulse59TickInvoked: gamedScenarios.pulseChecks.pulse59.tickInvoked,
      pulse59PackedByteLength:
        gamedScenarios.pulseChecks.pulse59.packedByteLength,
      pulse59EmittedStatusCount:
        gamedScenarios.pulseChecks.pulse59.emittedStatusCount,
      pulse59DirtyAfter: gamedScenarios.pulseChecks.pulse59.dirtyAfter,
      pulse60TickInvoked: gamedScenarios.pulseChecks.pulse60.tickInvoked,
      pulse60PackedByteLength:
        gamedScenarios.pulseChecks.pulse60.packedByteLength,
      pulse60EmittedStatusCount:
        gamedScenarios.pulseChecks.pulse60.emittedStatusCount,
      pulse60DirtyAfter: gamedScenarios.pulseChecks.pulse60.dirtyAfter,
      pulse60ReportSent: gamedScenarios.pulseChecks.pulse60.reportSent,
      pulse60ReportOpcodeHex:
        gamedScenarios.pulseChecks.pulse60.reportOpcodeHex,
    },
    {
      pulse59TickInvoked: false,
      pulse59PackedByteLength: null,
      pulse59EmittedStatusCount: 0,
      pulse59DirtyAfter: true,
      pulse60TickInvoked: true,
      pulse60PackedByteLength: 300,
      pulse60EmittedStatusCount: 3,
      pulse60DirtyAfter: false,
      pulse60ReportSent: true,
      pulse60ReportOpcodeHex: '0xa002',
    },
  );
  recorder.equal(
    'E146.predecessor.e139.reportSource',
    e139Lifecycle.reportEncodingFixture.reportSourceId,
    'closing-status3',
  );
  recorder.equal(
    'E146.predecessor.e139.zoneStatusDecoder.opcode',
    e139Lifecycle.packets.zoneStatusDecoder.opcodeHex,
    '0xa002',
  );
  recorder.equal(
    'E146.predecessor.e139.serverAttribute.opcode',
    e139Lifecycle.packets.serverAttribute.opcodeHex,
    '0xa028',
  );

  recorder.equal(
    'E146.predecessor.e143.schema',
    e143Manifest.schema,
    'gayax.e143.map-loader-neighborhood-state-closure-manifest.v1',
  );
  recorder.equal('E146.predecessor.e143.staticOnly', e143Manifest.staticOnly, true);
  recorder.equal('E146.predecessor.e143.runtimeClaim', e143Manifest.runtimeClaim, false);
  recorder.equal('E146.predecessor.e143.selfExcluded', e143Manifest.selfExcluded, 'manifest.json');
  recorder.equal(
    'E146.predecessor.e143.assertionLedger',
    e143Manifest.assertionCounts.assertionLedger,
    'implementation-contract.json#/assertions',
  );
  recorder.equal(
    'E146.predecessor.e143.outputSetMember',
    Boolean(e143Manifest.outputs?.['manifest.json']),
    false,
  );
  recorder.deepEqual(
    'E146.predecessor.e143.controlCounts',
    {
      selectorRecordCount: e143Manifest.controlCounts.selectorRecordCount,
      neighborOffsetCount: e143Manifest.controlCounts.neighborOffsetCount,
      rawHeightFileCount: e143Manifest.controlCounts.rawHeightFileCount,
      rawHeightMissingCount:
        e143Manifest.controlCounts.rawHeightMissingCount,
      rawTinfoFileCount: e143Manifest.controlCounts.rawTinfoFileCount,
      rawTinfoMissingCount:
        e143Manifest.controlCounts.rawTinfoMissingCount,
      regionCensusChunkCount:
        e143Manifest.controlCounts.regionCensusChunkCount,
      regionCensusMappedCount:
        e143Manifest.controlCounts.regionCensusMappedCount,
      zone599NeighborQueryCount:
        e143Manifest.controlCounts.zone599NeighborQueryCount,
      zone599NeighborUniqueTargetCount:
        e143Manifest.controlCounts.zone599NeighborUniqueTargetCount,
      zone599FreshFirstHitCount:
        e143Manifest.controlCounts.zone599FreshFirstHitCount,
    },
    {
      selectorRecordCount: selectorRecords.length,
      neighborOffsetCount: NEIGHBOR_OFFSETS.length,
      rawHeightFileCount: rawHeightInventory.fileCount,
      rawHeightMissingCount: rawHeightInventory.missingIds.length,
      rawTinfoFileCount: rawTinfoInventory.fileCount,
      rawTinfoMissingCount: rawTinfoInventory.missingIds.length,
      regionCensusChunkCount: regionCensusEvidence.totals.chunks,
      regionCensusMappedCount: regionCensusEvidence.totals.mapped,
      zone599NeighborQueryCount:
        zone599Evidence.neighborScan.queriesResolving599,
      zone599NeighborUniqueTargetCount:
        zone599Evidence.neighborScan.uniqueTargetsResolving599,
      zone599FreshFirstHitCount:
        zone599Evidence.neighborScan.freshFirstHit599,
    },
  );
  recorder.equal(
    'E146.predecessor.e143.evidenceId',
    e143Manifest.evidenceId,
    'E143',
  );
  const b460Attribution = {
    functionName: 'FUN_0057b460',
    alias: 'B460',
    behaviorEvidenceId: 'E143',
    behaviorInheritedFromE143: true,
    e143ScenarioCount: e143Manifest.controlCounts.b460ScenarioCount,
    e146BehaviorModeled: false,
    e146RecomputedBehavior: false,
    e146Pins: ['address', 'size', 'sha256', 'directCallSites'],
  };
  recorder.deepEqual(
    'E146.predecessor.e143.b460Attribution',
    b460Attribution,
    {
      functionName: 'FUN_0057b460',
      alias: 'B460',
      behaviorEvidenceId: e143Manifest.evidenceId,
      behaviorInheritedFromE143: true,
      e143ScenarioCount: 2,
      e146BehaviorModeled: false,
      e146RecomputedBehavior: false,
      e146Pins: ['address', 'size', 'sha256', 'directCallSites'],
    },
  );

  const predecessorEvidence = {
    e110: {
      schema: e110Tinfo.schema,
      evidenceId: e110Tinfo.evidenceId,
      status: e110Tinfo.status,
      tinfo: {
        hasTinfoWriteSite: e110Tinfo.hasTinfoCensus.write.immediateSite,
        hasTinfoInstructionSite:
          e110Tinfo.hasTinfoCensus.write.instructionSite,
        successWritesHasTinfoOneAt:
          e110Tinfo.lifecycle.readZoneTinfo.successWritesHasTinfoOneAt,
        failureReturns:
          e110Tinfo.lifecycle.readZoneTinfo.failureReturns,
        failureClearsHasTinfo:
          e110Tinfo.lifecycle.readZoneTinfo.failureClearsHasTinfo,
        freeTinfo: {
          earlyReturnWhenHasTinfoZero:
            e110Tinfo.lifecycle.freeTinfo.earlyReturnWhenHasTinfoZero,
          leavesPartialAllocationsWhenHasTinfoZero:
            e110Tinfo.lifecycle.freeTinfo
              .leavesPartialAllocationsWhenHasTinfoZero,
          nullTmDereferenceHazardWhenHasTinfoNonzero:
            e110Tinfo.lifecycle.freeTinfo
              .nullTmDereferenceHazardWhenHasTinfoNonzero,
          doubleFreeHazardWhenCalledTwice:
            e110Tinfo.lifecycle.freeTinfo.doubleFreeHazardWhenCalledTwice,
          clearsHasTinfo: e110Tinfo.lifecycle.freeTinfo.clearsHasTinfo,
          clearsTm: e110Tinfo.lifecycle.freeTinfo.clearsTm,
          clearsTiXres: e110Tinfo.lifecycle.freeTinfo.clearsTiXres,
          clearsTiYres: e110Tinfo.lifecycle.freeTinfo.clearsTiYres,
          exactSymbolBody: e110Tinfo.lifecycle.freeTinfo.exactSymbolBody,
        },
        hazardRuntimeObserved:
          e110Tinfo.lifecycle.hazard.runtimeObserved,
        hazardGrade: e110Tinfo.lifecycle.hazard.grade,
        fixtureCount: Object.keys(e110Tinfo.syntheticFixtures).length,
      },
      handler: {
        entry: {
          id: e110Handler.handler0004.entry.id,
          address: e110Handler.handler0004.entry.address,
          size: e110Handler.handler0004.entry.size,
          sha256: e110Handler.handler0004.entry.sha256,
        },
        failure: {
          condition: e110Handler.handler0004.failureBranch.condition,
          write: e110Handler.handler0004.failureBranch.write,
          earlyReturn: e110Handler.handler0004.failureBranch.earlyReturn,
          anchor: e110Handler.handler0004.failureBranch.anchor,
          state5WritePresentInBody:
            e110Handler.handler0004.failureBranch
              .state5WritePresentInBody,
        },
        tailSendOrder: e110Handler.handler0004.tailSendOrder,
        sendConstructors: e110Handler.sendConstructors.map((entry) => ({
          name: entry.name,
          address: entry.address,
          opcode: entry.opcode,
          invocationSite: entry.invocationSite,
        })),
      },
    },
    e116: {
      schema: e116.schema,
      evidenceId: e116.evidenceId,
      status: e116.status,
      runtimeClaim: e116.runtimeClaim,
      historicalLogsOnly: e116.historicalLogsOnly,
      gateCount: e116.gates.length,
      gamedAndMux: e116.reconnectContract.gamedAndMux,
      zonedLifecycle: e116.reconnectContract.zonedLifecycle,
      rawRingProducer:
        e116.reconnectContract.e110Corrections.rawRingProducer,
    },
    e134: {
      evidenceId: e134.evidenceId,
      summary: e134.summary,
      ticketDirections: e134Tickets.directions,
      noRollbackAfterConsume: e134Tickets.noRollbackAfterConsume,
      noTimedCooldown: e134Tickets.noTimedCooldown,
      safepoint: e134.originalEvidence.safepoint,
      zoneData: {
        recordLength: e134.originalEvidence.zoneData.recordLength,
        physicalRowCount: e134.originalEvidence.zoneData.physicalRowCount,
      },
      zoningPoint: {
        recordLength: e134.originalEvidence.zoningPoint.recordLength,
        physicalRowCount: e134.originalEvidence.zoningPoint.physicalRowCount,
      },
    },
    e136: {
      schema: e136.schema,
      selectorRecords: e136.summary.selectorRecords,
      neighborOffsets: e136.summary.neighborOffsets,
      neighborCensus: e136.summary.neighborCensus,
      zone599: e136Zone599,
    },
    e137: {
      schema: e137.schema,
      counts: e137.counts,
      zoneSets: e137.zoneSets,
      rawContentQuantization: e137.rawContentQuantization,
      specialProbes: e137.specialProbes,
    },
    e139: {
      acceptanceSummary: e139Acceptance.assertionSummary,
      activationBoundary:
        e139Acceptance.requiredAssertions.activationBoundary,
      storageAndSymbols: e139Lifecycle.storageAndSymbols,
      packets: e139Lifecycle.packets,
      gamedTickUpdate: e139Lifecycle.lifecycleSemantics.gamedTickUpdate,
    },
    e143: {
      schema: e143Manifest.schema,
      controlCounts: e143Manifest.controlCounts,
      assertionLedger: e143Manifest.assertionCounts.assertionLedger,
      expectedFiles: e143Manifest.expectedFiles,
      selfExcluded: e143Manifest.selfExcluded,
      readbackContract: e143Manifest.readbackContract,
      b460Attribution,
    },
  };

  const predecessorDocumentKeys = [
    'e110TinfoContract',
    'e110HandlerContract',
    'e116RuntimeGates',
    'e134OriginalEvidence',
    'e136SeamMatrix',
    'e137ResolverMatrix',
    'e139AcceptanceContract',
    'e139BinaryLifecycle',
    'e143Manifest',
  ];
  recorder.equal(
    'E146.predecessor.allLoaded',
    predecessorDocumentKeys.filter((key) => buffers.has(key)).length,
    9,
  );
  recorder.equal(
    'E146.predecessor.bundleCount',
    Object.keys(predecessorEvidence).length,
    7,
  );
  recorder.equal(
    'E146.predecessor.noRuntimeClaim',
    Object.values(predecessorEvidence).every((entry) => (
      entry.runtimeClaim === undefined || entry.runtimeClaim === false
    )),
    true,
  );
  return predecessorEvidence;
}

export async function buildLiveAnalysis({
  paths = resolveRuntimePaths(),
  recorder = createRecorder(),
} = {}) {
  if (!recorder || typeof recorder.equal !== 'function') {
    throw new TypeError('recorder must be a createRecorder() instance');
  }
  const canonical = readCanonicalInputEvidence(paths, recorder);
  const workspace = readWorkspaceSnapshots(recorder);
  const fullBinaryEvidence = assertBinaryEvidence({
    buffers: canonical.buffers,
    recorder,
  });
  const binaryEvidence = {
    client: fullBinaryEvidence.client,
    zoned: fullBinaryEvidence.zoned,
    gamed: fullBinaryEvidence.gamed,
    mux: fullBinaryEvidence.mux,
  };
  const zoneDataEvidence = buildZoneDataEvidence(
    canonical.buffers.get('zoneDataFrm'),
    canonical.buffers.get('zoneDataMyd'),
    recorder,
  );
  const selectorRecords = parseSelectorZones(
    canonical.buffers.get('zonesText'),
  );
  recorder.equal('E146.selector.recordCount', selectorRecords.length, 49);
  recorder.equal(
    'E146.selector.uniqueIdCount',
    new Set(selectorRecords.map((record) => record.id)).size,
    49,
  );
  recorder.equal(
    'E146.selector.bit1PassCount',
    selectorRecords.filter((record) => (record.runtimeFlags & 2) !== 0).length,
    36,
  );
  recorder.equal(
    'E146.selector.bit2PassCount',
    selectorRecords.filter((record) => (record.runtimeFlags & 4) !== 0).length,
    46,
  );
  const selector599 = selectorRecords.find((record) => record.id === 599);
  recorder.deepEqual('E146.selector.zone599.flags', {
    order: selector599.order,
    flagLine: selector599.flagLine,
    type: selector599.type,
    runtimeFlags: selector599.runtimeFlags,
    selectorEligible: selector599.selectorEligible,
  }, {
    order: 48,
    flagLine: '0 0',
    type: 2,
    runtimeFlags: 6,
    selectorEligible: true,
  });

  const contentEvidence = buildContentArchiveEvidence(
    canonical.buffers.get('contentJson'),
    selectorRecords,
    recorder,
  );
  const activeZoneEvidence = buildActiveZoneListEvidence(
    canonical.buffers.get('zoneListTest'),
    contentEvidence,
    recorder,
  );
  const zoningPointsEvidence = buildZoningPointsEvidence(
    canonical.buffers.get('zoningPointsJson'),
    recorder,
  );
  const rawDirectory = path.join(
    paths.serverRoot,
    'game',
    'newworld',
    'zoned',
  );
  const rawHeightInventory = buildRawInventory(
    rawDirectory,
    'height',
    recorder,
  );
  const rawTinfoInventory = buildRawInventory(
    rawDirectory,
    'tinfo',
    recorder,
  );
  recorder.equal('E146.raw.height.fileCount', rawHeightInventory.fileCount, 53);
  recorder.deepEqual(
    'E146.raw.height.missingIds',
    rawHeightInventory.missingIds,
    [120, 520],
  );
  recorder.equal('E146.raw.height.bytes', rawHeightInventory.bytes, 91_922_794);
  recorder.equal(
    'E146.raw.height.aggregateSha256',
    rawHeightInventory.aggregateSha256,
    'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
  );
  recorder.equal('E146.raw.tinfo.fileCount', rawTinfoInventory.fileCount, 51);
  recorder.deepEqual(
    'E146.raw.tinfo.missingIds',
    rawTinfoInventory.missingIds,
    [120, 220, 320, 520],
  );
  recorder.equal('E146.raw.tinfo.bytes', rawTinfoInventory.bytes, 45_056_000);
  recorder.equal(
    'E146.raw.tinfo.aggregateSha256',
    rawTinfoInventory.aggregateSha256,
    '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
  );

  const regionCensusEvidence = buildRegionCensus({
    contentZoneById: new Map(
      contentEvidence.zoneDataBounds.map((row) => [row.zoneId, row]),
    ),
    selectorRecords,
    neighborOffsets: NEIGHBOR_OFFSETS,
    recorder,
  });
  const zone599Evidence = buildZone599Evidence({
    contentZone599: contentEvidence.zoneDataBounds.find(
      (row) => row.zoneId === 599,
    ),
    selectorRecords,
    neighborOffsets: NEIGHBOR_OFFSETS,
    rawHeightInventory,
    rawTinfoInventory,
    recorder,
  });
  const resolverEvidence = buildResolverEvidence({
    runtimeZoneRows: zoneDataEvidence.rows,
    contentZoneRows: contentEvidence.zoneDataBounds,
    clientZoneRows: selectorRecords.map((record) => ({
      zoneId: record.id,
      name: record.name,
      order: record.order,
      runtimeFlags: record.runtimeFlags,
    })),
    recorder,
  });
  const terrainEnvironmentEvidence =
    await buildTerrainAndEnvironmentEvidence({
      buffers: canonical.buffers,
      rawInventory: {
        height: rawHeightInventory,
        tinfo: rawTinfoInventory,
      },
      recorder,
    });

  const loaderScenarios = runLoaderScenarios(recorder);
  const tinfoScenarios = runTinfoScenarios(recorder);
  const gamedScenarios = runGamedScenarios(
    fullBinaryEvidence.parsed.gamed,
    recorder,
  );
  const network = getTravelNetwork();
  const overview = getTravelOverview();
  const travelScenarios = runTravelScenarios(recorder, { network, overview });
  const clientSessionScenarios = runClientSessionScenarios(recorder);
  const sourceAnchorResult = collectSourceAnchors(
    workspace.texts,
    SOURCE_ANCHOR_SPECS,
    recorder,
  );
  const sourceOrders = SOURCE_ORDER_SPECS.map((spec) => assertAnchorOrder(
    sourceAnchorResult.byId,
    {
      id: spec.id,
      anchorIds: spec.anchorIds,
      recorder,
      detail: spec.detail,
    },
  ));
  const predecessorCrossChecks = buildPredecessorCrossChecks({
    buffers: canonical.buffers,
    binaryEvidence,
    zoneDataEvidence,
    selectorRecords,
    rawHeightInventory,
    rawTinfoInventory,
    regionCensusEvidence,
    zone599Evidence,
    resolverEvidence,
    loaderScenarios,
    tinfoScenarios,
    gamedScenarios,
    travelScenarios,
    clientSessionScenarios,
    terrainEnvironmentEvidence,
    activeZoneEvidence,
    zoningPointsEvidence,
    recorder,
  });
  const assertionSummary = recorder.summary();
  recorder.equal(
    'E146.analysis.failedAssertionCount',
    assertionSummary.failed,
    0,
  );
  recorder.equal(
    'E146.analysis.uniqueAssertionIds',
    assertionSummary.uniqueIds,
    assertionSummary.total,
  );
  const finalAssertionSummary = recorder.summary();

  const canonicalEntries = canonical.rows;
  const workspaceEntries = workspace.rows;
  return {
    paths,
    recorder,
    assertions: recorder.entries,
    assertionSummary: finalAssertionSummary,
    canonical: {
      rows: canonicalEntries,
      buffers: canonical.buffers,
    },
    workspace: {
      rows: workspaceEntries,
      texts: workspace.texts,
    },
    binaries: binaryEvidence,
    zoneData: zoneDataEvidence,
    selector: {
      records: selectorRecords,
      zone599: selector599,
    },
    content: contentEvidence,
    activeZones: activeZoneEvidence,
    zoningPoints: zoningPointsEvidence,
    rawInventory: {
      height: rawHeightInventory,
      tinfo: rawTinfoInventory,
    },
    regionCensus: regionCensusEvidence,
    zone599: zone599Evidence,
    resolver: resolverEvidence,
    terrainEnvironment: terrainEnvironmentEvidence,
    loader: loaderScenarios,
    tinfo: tinfoScenarios,
    gamed: gamedScenarios,
    travel: travelScenarios,
    clientSession: clientSessionScenarios,
    predecessors: predecessorCrossChecks,
    sources: {
      anchors: sourceAnchorResult.anchors,
      orders: sourceOrders,
    },
  };
}

export const OPEN_RESIDUALS = Object.freeze(
  REQUIRED_OPEN_RESIDUALS.map((residual) => Object.freeze({
    ...residual,
    status: 'open',
  })),
);

const REQUIRED_COMMANDS = Object.freeze([
  `node ${SCRIPT_RELATIVE_PATH} --help`,
  `node ${SCRIPT_RELATIVE_PATH} --write`,
  `node ${SCRIPT_RELATIVE_PATH} --verify`,
  `node ${SCRIPT_RELATIVE_PATH}`,
  `node --test ${TEST_RELATIVE_PATH}`,
]);

function artifactRoot(schema, artifact) {
  return {
    schema,
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    artifact,
    round: ROUND.round,
    generatedAt: ROUND.timestamp,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE_PATH,
    sourceSnapshot: SOURCE_SNAPSHOT_BOUNDARY,
    readonlyBoundary: READONLY_BOUNDARY,
    modeContract: MODE_CONTRACT,
    residuals: OPEN_RESIDUALS,
    boundary: HIGHEST_PRIORITY_AUTHORITY,
  };
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function scrubAssertionKeys(value) {
  if (Array.isArray(value)) return value.map(scrubAssertionKeys);
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, entry] of Object.entries(value)) {
      if (key === 'assertions') {
        const replacement = Object.hasOwn(value, 'assertionCount')
          ? 'assertionEntries'
          : 'assertionCount';
        result[replacement] = scrubAssertionKeys(entry);
      } else {
        result[key] = scrubAssertionKeys(entry);
      }
    }
    return result;
  }
  return value;
}

function sanitizePredecessorEvidence(predecessors) {
  return scrubAssertionKeys(cloneJson(predecessors));
}

function buildControlCounts(analysis) {
  return {
    canonicalInputCount: analysis.canonical.rows.length,
    canonicalInputBytes: analysis.canonical.rows.reduce(
      (total, row) => total + row.bytes,
      0,
    ),
    workspaceSourceCount: analysis.workspace.rows.length,
    workspaceSourceBytes: analysis.workspace.rows.reduce(
      (total, row) => total + row.bytes,
      0,
    ),
    clientFunctionCount: analysis.binaries.client.functions.length,
    zonedFunctionCount: analysis.binaries.zoned.functions.length,
    gamedFunctionCount: analysis.binaries.gamed.functions.length,
    zoneDataPhysicalRowCount: analysis.zoneData.physicalRowCount,
    zoneDataActiveRowCount: analysis.zoneData.activeRowCount,
    zoneDataColumnCount: analysis.zoneData.columnCount,
    selectorRecordCount: analysis.selector.records.length,
    activeZoneCount: analysis.activeZones.activeZoneCount,
    declaredActiveZoneCount: analysis.activeZones.declaredZoneCount,
    zoningPointRecordCount: analysis.zoningPoints.recordCount,
    zoningPointDirectedEdgeCount:
      analysis.zoningPoints.directGraph.directedEdgeCount,
    zoningPointUndirectedPairCount:
      analysis.zoningPoints.directGraph.undirectedPairCount,
    neighborOffsetCount: NEIGHBOR_OFFSETS.length,
    rawHeightFileCount: analysis.rawInventory.height.fileCount,
    rawHeightMissingCount: analysis.rawInventory.height.missingIds.length,
    rawHeightBytes: analysis.rawInventory.height.bytes,
    rawTinfoFileCount: analysis.rawInventory.tinfo.fileCount,
    rawTinfoMissingCount: analysis.rawInventory.tinfo.missingIds.length,
    rawTinfoBytes: analysis.rawInventory.tinfo.bytes,
    regionCensusChunkCount: analysis.regionCensus.totals.chunks,
    regionCensusMappedCount: analysis.regionCensus.totals.mapped,
    regionCensusUnmappedCount: analysis.regionCensus.totals.unmapped,
    regionCensusNeighborRecoveredCount:
      analysis.regionCensus.totals.neighborRecovered,
    regionCensusNeighborEmptyCount:
      analysis.regionCensus.totals.neighborEmpty,
    regionCensusForeignHitCount: analysis.regionCensus.totals.foreignHits,
    zone599NeighborQueryCount:
      analysis.zone599.neighborScan.queriesResolving599,
    zone599NeighborUniqueTargetCount:
      analysis.zone599.neighborScan.uniqueTargetsResolving599,
    zone599FreshFirstHitCount:
      analysis.zone599.neighborScan.freshFirstHit599,
    resolverComparableCenterCount: analysis.resolver.counts.comparableCenters,
    resolverConsistentCenterCount: analysis.resolver.counts.consistentCenters,
    resolverDivergentCenterCount: analysis.resolver.counts.divergentCenters,
    loaderSlotCount: EXPECTED_SYSTEM_PROFILE.loaderSlotCount,
    loaderSlotStride: EXPECTED_SYSTEM_PROFILE.loaderSlotStride,
    loaderScenarioGroupCount: Object.keys(analysis.loader).length,
    tinfoSyntheticFixtureCount: Object.keys(analysis.tinfo.fixtures).length,
    tinfoFailureStageCount: analysis.tinfo.failureStages.length,
    gamedZoneStatusSlotCount:
      EXPECTED_SYSTEM_PROFILE.gamedZoneStatusSlots,
    gamedZoneStatusRecordBytes:
      EXPECTED_SYSTEM_PROFILE.gamedZoneStatusRecordBytes,
    gamedDirtyNibbleBytes: EXPECTED_SYSTEM_PROFILE.gamedDirtyNibbleBytes,
    travelNodeCount: analysis.travel.network.stats.nodes,
    travelEdgeCount: analysis.travel.network.stats.edges,
    travelDirectedDirectionCount:
      analysis.travel.network.stats.directedDirections,
    travelTransactionCount: Object.keys(analysis.travel.transactions).length,
    clientSessionScenarioCount:
      Object.keys(analysis.clientSession.scenarios).length,
    sourceAnchorCount: analysis.sources.anchors.length,
    sourceOrderCount: analysis.sources.orders.length,
    predecessorDocumentCount: analysis.canonical.rows.filter(
      (row) => row.role.startsWith('predecessor-'),
    ).length,
    predecessorBundleCount: Object.keys(analysis.predecessors).length,
    residualCount: OPEN_RESIDUALS.length,
    assertionCount: analysis.assertionSummary.total,
  };
}

function buildFindings(analysis, controlCounts) {
  return [
    {
      id: 'E146-F01',
      area: 'input-boundary',
      claim:
        `${controlCounts.canonicalInputCount} canonical binary/database/import inputs are byte-pinned and `
        + `${controlCounts.workspaceSourceCount} current web source files are recorded as observed working-tree snapshots only.`,
      evidencePath: 'inputs',
    },
    {
      id: 'E146-F02',
      area: 'binary-control-flow',
      claim:
        `Pinned PE/ELF function hashes, call sites, handler-0004 tail sends, loader functions, tinfo lifecycle and gamed status bodies recompute without executing binaries.`,
      evidencePath: 'binaries',
    },
    {
      id: 'E146-F03',
      area: 'zone-authority',
      claim:
        `${controlCounts.zoneDataPhysicalRowCount} ZoneData rows, ${controlCounts.selectorRecordCount} selector records and `
        + `${controlCounts.activeZoneCount} active zones agree across pinned server content, zone_list and client selector inputs.`,
      evidencePath: 'activeZones',
    },
    {
      id: 'E146-F04',
      area: 'resolver-divergence',
      claim:
        `${controlCounts.resolverComparableCenterCount} comparable client centers yield `
        + `${controlCounts.resolverConsistentCenterCount} matches and `
        + `${controlCounts.resolverDivergentCenterCount} divergences between the original resolver and active17 web resolver.`,
      evidencePath: 'resolver',
    },
    {
      id: 'E146-F05',
      area: 'neighbor-and-zone599',
      claim:
        `Zone 599 yields corrected rect coverage across 500..503, `
        + `${controlCounts.zone599NeighborQueryCount} neighbor queries resolving to `
        + `${controlCounts.zone599NeighborUniqueTargetCount} unique targets and `
        + `${controlCounts.zone599FreshFirstHitCount} fresh first-hit 599 results.`,
      evidencePath: 'zone599',
    },
    {
      id: 'E146-F06',
      area: 'loader-state-machine',
      claim:
        `The 64-slot loader uses fixed stride 0x74b0, explicit 0..7 state routing, pending-node moves, strict-farthest slot selection and DDE0/E210 cleanup ordering; B460 is a byte/call-site pin only with missing/present behavior inherited from E143.`,
      evidencePath: 'loader',
    },
    {
      id: 'E146-F07',
      area: 'tinfo-lifecycle',
      claim:
        `Raw tinfo inventory has ${controlCounts.rawTinfoFileCount} present files and `
        + `${controlCounts.rawTinfoMissingCount} missing target IDs; four post-open failure stages expose retained allocations and stale has_tinfo/null-tm hazards.`,
      evidencePath: 'tinfo',
    },
    {
      id: 'E146-F08',
      area: 'gamed-status',
      claim:
        `Gamed zone status compares incoming u16, stores its low byte, and heartbeat invokes dirty-gated tick_update only when pulse modulo 60 is zero; tick_update packs 300 nibble bytes, emits only nonzero entries with 0xa002 and clears dirty.`,
      evidencePath: 'gamed',
    },
    {
      id: 'E146-F09',
      area: 'travel-and-session',
      claim:
        `Travel transaction ordering, ticket/safepoint boundaries and browser session/renderer disposal ordering are cross-checked against observed current source without runtime claims.`,
      evidencePath: 'travel',
    },
    {
      id: 'E146-F10',
      area: 'predecessor-closure',
      claim:
        `${controlCounts.predecessorDocumentCount} predecessor documents across `
        + `${controlCounts.predecessorBundleCount} bundles, ${controlCounts.sourceAnchorCount} source anchors and `
        + `${controlCounts.sourceOrderCount} source orders are independently recomputed and consistent.`,
      evidencePath: 'predecessors',
    },
  ];
}

function buildDecisions() {
  return [
    {
      id: 'E146-D01',
      decision:
        'Classify only deterministic static recomputation as closed; keep live runtime, parity, GPU, DB and packet timing open.',
    },
    {
      id: 'E146-D02',
      decision:
        'Place the sole recursive assertions ledger at implementation-contract.json#/assertions and prohibit that key from every other artifact.',
    },
    {
      id: 'E146-D03',
      decision:
        'Exclude manifest.json from its own output identity map and forbid non-manifest artifacts from embedding the manifest SHA-256.',
    },
    {
      id: 'E146-D04',
      decision:
        'Render all six JSON files with recursively sorted keys, two-space indentation and a trailing LF for consecutive-write determinism.',
    },
    {
      id: 'E146-D05',
      decision:
        'Retain all ten residual boundaries with status open instead of upgrading static ordering evidence into a runtime claim.',
    },
    {
      id: 'E146-D06',
      decision:
        'Do not alter product code, predecessor artifacts, assets, indexes, Git state or external services in this analysis round.',
    },
  ];
}

function buildAcceptanceClaims(analysis) {
  const residualIds = new Set(OPEN_RESIDUALS.map((entry) => entry.id));
  const specs = [
    {
      area: 'canonical-input-and-binary-pins',
      claim:
        'All canonical client/server/import inputs match pinned bytes and SHA-256, and binary function/call evidence recomputes.',
      assertionPrefixes: ['E146.input.', 'E146.binary.'],
      residualIds: ['E146-R01', 'E146-R03', 'E146-R04'],
    },
    {
      area: 'active-zone-authority',
      claim:
        'ZoneData, client selector, active-zone declarations, content archive and zoning-point graph resolve to the same 17-zone authority.',
      assertionPrefixes: [
        'E146.zoneData.',
        'E146.selector.',
        'E146.content.',
        'E146.activeZones.',
        'E146.zoningPoints.',
      ],
      residualIds: ['E146-R03', 'E146-R04', 'E146-R10'],
    },
    {
      area: 'raw-terrain-and-web-resources',
      claim:
        'Raw height/tinfo inventories, terrain, environment, client-map placement, portal assets and scene collision boundaries recompute.',
      assertionPrefixes: [
        'E146.raw.',
        'E146.terrain.',
        'E146.environment.',
        'E146.clientMap.',
        'E146.placement.',
        'E146.portalAssets.',
        'E146.sceneCollision.',
      ],
      residualIds: ['E146-R06', 'E146-R09'],
    },
    {
      area: 'neighbor-census-and-resolver',
      claim:
        'Region census, Zone 599 probes, neighbor scan and resolver divergence/quantization tables match pinned static inputs.',
      assertionPrefixes: [
        'E146.regionCensus.',
        'E146.zone599.',
        'E146.resolver.',
      ],
      residualIds: ['E146-R06', 'E146-R10'],
    },
    {
      area: 'loader-transition-and-cleanup-order',
      claim:
        'E146 models loader state progression, slot selection/release, cleanup, rebuild, pending drain and B520/B9A0/BD70/A0E0 fallback paths; B460 is pinned by bytes and call sites while its missing/present behavior is inherited from E143.',
      assertionPrefixes: [
        'E146.loader.',
        'E146.binary.client.function.B460.',
        'E146.predecessor.e143.b460Attribution',
      ],
      residualIds: ['E146-R05', 'E146-R08'],
    },
    {
      area: 'tinfo-lifecycle',
      claim:
        'Tinfo load/fail/reload/free order and fixture states expose all four post-open failure stages and repeated/null-tm hazards.',
      assertionPrefixes: ['E146.tinfo.'],
      residualIds: ['E146-R07'],
    },
    {
      area: 'gamed-zone-status-order',
      claim:
        'Gamed reset, u16-to-byte update, dirty-gated nibble packing, nonzero 0xa002 emission, dirty clear and modulo-60 heartbeat invocation remain deterministic.',
      assertionPrefixes: ['E146.gamed.'],
      residualIds: ['E146-R10'],
    },
    {
      area: 'travel-and-client-session-order',
      claim:
        'Server travel network statistics reconcile field-for-field with getTravelOverview(), transaction and safepoint ordering holds, and browser arrival/session generation plus renderer disposal/enter order recompute.',
      assertionPrefixes: ['E146.travel.', 'E146.session.'],
      residualIds: ['E146-R08', 'E146-R10'],
    },
    {
      area: 'source-anchors-and-orders',
      claim:
        'Observed current source anchors and seven source-order assertions recompute in their pinned scopes.',
      assertionPrefixes: ['E146.sourceAnchor.', 'E146.sourceOrder.'],
      residualIds: ['E146-R05', 'E146-R08', 'E146-R09'],
    },
    {
      area: 'predecessor-cross-checks',
      claim:
        'Nine predecessor documents across seven bundles agree field-for-field with the independently recomputed E146 evidence.',
      assertionPrefixes: ['E146.predecessor.'],
      residualIds: OPEN_RESIDUALS.map((entry) => entry.id),
    },
  ];
  return specs.map((spec, index) => {
    const residualCheck = spec.residualIds.every((id) => residualIds.has(id));
    if (!residualCheck) {
      throw new Error(`acceptance claim ${spec.area} cites an unknown residual`);
    }
    const matchedAssertionCount = analysis.assertions.filter((entry) => (
      spec.assertionPrefixes.some((prefix) => entry.id.startsWith(prefix))
    )).length;
    if (matchedAssertionCount === 0) {
      throw new Error(
        `acceptance claim ${spec.area} matches no assertions`,
      );
    }
    return {
      id: `E146-AC${String(index + 1).padStart(2, '0')}`,
      area: spec.area,
      claim: spec.claim,
      staticStatus: 'closed',
      runtimeStatus: 'open',
      matchedAssertionCount,
      assertionPrefixes: [...spec.assertionPrefixes],
      residualIds: [...spec.residualIds],
    };
  });
}

function requiredAssertionMetadata(analysis) {
  return {
    ledger: `${IMPLEMENTATION_NAME}#/assertions`,
    total: analysis.assertionSummary.total,
    passed: analysis.assertionSummary.passed,
    failed: analysis.assertionSummary.failed,
    uniqueIds: analysis.assertionSummary.uniqueIds,
    globallyUnique: analysis.assertionSummary.globallyUnique,
  };
}

export function buildEvidenceDocument({ analysis }) {
  const controlCounts = buildControlCounts(analysis);
  return {
    ...artifactRoot(SCHEMAS.evidence, 'zone-transition-loader-cleanup-order-evidence'),
    inputs: {
      canonicalCount: analysis.canonical.rows.length,
      workspaceCount: analysis.workspace.rows.length,
      canonical: cloneJson(analysis.canonical.rows),
      workspace: cloneJson(analysis.workspace.rows),
    },
    systemProfile: EXPECTED_SYSTEM_PROFILE,
    binaries: cloneJson(analysis.binaries),
    zoneData: cloneJson(analysis.zoneData),
    selector: cloneJson(analysis.selector),
    content: cloneJson(analysis.content),
    activeZones: cloneJson(analysis.activeZones),
    zoningPoints: cloneJson(analysis.zoningPoints),
    rawInventory: cloneJson(analysis.rawInventory),
    regionCensus: cloneJson(analysis.regionCensus),
    zone599: cloneJson(analysis.zone599),
    resolver: cloneJson(analysis.resolver),
    terrainEnvironment: cloneJson(analysis.terrainEnvironment),
    loader: cloneJson(analysis.loader),
    tinfo: cloneJson(analysis.tinfo),
    gamed: cloneJson(analysis.gamed),
    travel: cloneJson(analysis.travel),
    clientSession: cloneJson(analysis.clientSession),
    predecessors: sanitizePredecessorEvidence(analysis.predecessors),
    sources: cloneJson(analysis.sources),
    findings: buildFindings(analysis, controlCounts),
    decisions: buildDecisions(),
    implementationRequirements: cloneJson(IMPLEMENTATION_REQUIREMENTS),
    artifactIndex: {
      acceptanceContract: `${OUTPUT_DIRECTORY_RELATIVE}/${ACCEPTANCE_NAME}`,
      evidence: `${OUTPUT_DIRECTORY_RELATIVE}/${EVIDENCE_NAME}`,
      implementationContract:
        `${OUTPUT_DIRECTORY_RELATIVE}/${IMPLEMENTATION_NAME}`,
      manifest: `${OUTPUT_DIRECTORY_RELATIVE}/${MANIFEST_NAME}`,
      transitionOrderMatrix:
        `${OUTPUT_DIRECTORY_RELATIVE}/${TRANSITION_ORDER_NAME}`,
      zoneTransitionMatrix:
        `${OUTPUT_DIRECTORY_RELATIVE}/${ZONE_TRANSITION_NAME}`,
    },
    coverage: controlCounts,
    summary: {
      assertionSummary: { ...analysis.assertionSummary },
      failedAssertionCount: analysis.assertionSummary.failed,
      residualCount: OPEN_RESIDUALS.length,
      runtimeClaim: false,
      staticOnly: true,
    },
  };
}

export function buildZoneTransitionMatrix({ analysis }) {
  const controlCounts = buildControlCounts(analysis);
  const runtimeById = new Map(
    analysis.zoneData.rows.map((row) => [Number(row.ZoneID), row]),
  );
  const contentById = new Map(
    analysis.content.zoneDataBounds.map((row) => [Number(row.zoneId), row]),
  );
  const selectorById = new Map(
    analysis.selector.records.map((row) => [Number(row.id), row]),
  );
  const heightById = new Map(
    analysis.rawInventory.height.targetRows.map((row) => [
      Number(row.zoneId),
      row,
    ]),
  );
  const tinfoById = new Map(
    analysis.rawInventory.tinfo.targetRows.map((row) => [
      Number(row.zoneId),
      row,
    ]),
  );
  const terrainIds = new Set(
    analysis.terrainEnvironment.terrain.zoneIds.map(String),
  );
  const activeZoneRows = ACTIVE17_IDS.map((zoneId) => {
    const runtimeRow = runtimeById.get(zoneId) ?? null;
    const contentRow = contentById.get(zoneId) ?? null;
    const selectorRecord = selectorById.get(zoneId) ?? null;
    const clientMapRuntime = analysis.terrainEnvironment.clientMap
      .runtimeCases.find((entry) => Number(entry.zoneId) === zoneId) ?? null;
    const outgoingTransitions = analysis.zoningPoints.directGraph
      .directedEdges
      .filter((edge) => Number(edge.fromZoneId) === zoneId)
      .map((edge) => ({
        id: edge.id,
        toZoneId: edge.toZoneId,
        zpid: edge.zpid,
        gameId: edge.gameId,
        priority: edge.priority,
        ticketRequired: edge.ticket.required,
        needItemId: edge.ticket.needItemId,
        needItemType: edge.ticket.needItemType,
      }));
    return {
      zoneId,
      runtimeRow,
      runtimeBounds: runtimeRow
        ? {
          minX: Number(runtimeRow.x_min),
          minY: Number(runtimeRow.y_min),
          maxX: Number(runtimeRow.x_max),
          maxY: Number(runtimeRow.y_max),
        }
        : null,
      contentRow,
      selectorRecord,
      rawHeight: heightById.get(zoneId) ?? null,
      rawTinfo: tinfoById.get(zoneId) ?? null,
      terrainPresent: terrainIds.has(String(zoneId)),
      clientMapRuntime,
      outgoingTransitions,
    };
  });
  return {
    ...artifactRoot(
      SCHEMAS.zoneTransitionMatrix,
      'zone-transition-matrix',
    ),
    systemProfile: EXPECTED_SYSTEM_PROFILE,
    authority: {
      activeZoneIds: [...ACTIVE17_IDS],
      declaredIds: [...analysis.activeZones.declaredIds],
      declaredActiveOrder: [
        ...analysis.activeZones.declaredActiveOrder,
      ],
      declaredZoneCount: analysis.activeZones.declaredZoneCount,
      activeZoneCount: analysis.activeZones.activeZoneCount,
      contentPolicyParity:
        analysis.activeZones.activeZoneIds.length
        === ACTIVE17_IDS.length,
    },
    activeZoneRows,
    zoneData: cloneJson(analysis.zoneData),
    selector: cloneJson(analysis.selector),
    content: cloneJson(analysis.content),
    activeZoneList: cloneJson(analysis.activeZones),
    zoningPoints: cloneJson(analysis.zoningPoints),
    rawInventory: cloneJson(analysis.rawInventory),
    regionCensus: cloneJson(analysis.regionCensus),
    zone599: cloneJson(analysis.zone599),
    resolver: cloneJson(analysis.resolver),
    terrainEnvironment: cloneJson(analysis.terrainEnvironment),
    travelNetwork: cloneJson(analysis.travel.network),
    findings: buildFindings(analysis, controlCounts),
    decisions: buildDecisions(),
    coverage: controlCounts,
    summary: {
      activeZoneRowCount: activeZoneRows.length,
      runtimeZoneDataRowCount: analysis.zoneData.physicalRowCount,
      selectorRecordCount: analysis.selector.records.length,
      contentZoneDataCount: analysis.content.zoneDataCount,
      directedTransitionCount:
        analysis.zoningPoints.directGraph.directedEdgeCount,
      undirectedTransitionPairCount:
        analysis.zoningPoints.directGraph.undirectedPairCount,
      rawHeightPresentCount: analysis.rawInventory.height.fileCount,
      rawTinfoPresentCount: analysis.rawInventory.tinfo.fileCount,
      resolverDivergentCenterCount:
        analysis.resolver.counts.divergentCenters,
      zone599UniqueNeighborCount:
        analysis.zone599.neighborScan.uniqueTargetsResolving599,
    },
  };
}

export function buildTransitionOrderMatrix({ analysis }) {
  const controlCounts = buildControlCounts(analysis);
  return {
    ...artifactRoot(
      SCHEMAS.transitionOrderMatrix,
      'transition-order-matrix',
    ),
    systemProfile: EXPECTED_SYSTEM_PROFILE,
    binaryControlFlow: {
      clientHandler: cloneJson(analysis.binaries.client.handler),
      clientFunctions: cloneJson(analysis.binaries.client.functions),
      zonedFunctions: cloneJson(analysis.binaries.zoned.functions),
      zonedCallSites: cloneJson(analysis.binaries.zoned.callSites),
      zonedTinfo: cloneJson(analysis.binaries.zoned.tinfo),
      gamedFunctions: cloneJson(analysis.binaries.gamed.functions),
      gamedCallSites: cloneJson(analysis.binaries.gamed.callSites),
      gamedZstatusSymbol: cloneJson(
        analysis.binaries.gamed.zstatusSymbol,
      ),
      mux: cloneJson(analysis.binaries.mux),
    },
    orderContracts: {
      loaderStateCycle: [
        'state 0 -> B010 -> state 1',
        'state 1 -> state 2',
        'state 2 -> B520 -> state 3',
        'state 3 -> B9A0 -> state 4',
        'state 4 -> BD70 -> state 5',
        'state 5 -> state 0',
        'pending drain uses state 6 and hold uses state 7',
      ],
      tinfoReadOrder: [
        'read_zone_bounds',
        'read_zoning_points',
        'read_zone_heightmap',
        'read_zone_tinfo',
      ],
      tinfoFreeOrder: ['free_heightmap', 'free_tinfo'],
      tinfoReloadChain: [
        'DoUpGameDesign',
        'restart_all_spawn',
        'free_zone_data',
        'read_zone_data',
      ],
      travelTransactionTrace:
        analysis.travel.transactionTraceOrder.entries,
      clientSessionTrace:
        analysis.clientSession.successOrder.entries,
      gamedTransitionFixtureIds:
        analysis.gamed.transitionFixtures.map((entry) => entry.id),
      sourceOrderIds:
        analysis.sources.orders.map((entry) => entry.id),
    },
    loader: cloneJson(analysis.loader),
    tinfo: cloneJson(analysis.tinfo),
    gamed: cloneJson(analysis.gamed),
    travel: cloneJson(analysis.travel),
    clientSession: cloneJson(analysis.clientSession),
    sourceAnchors: cloneJson(analysis.sources.anchors),
    sourceOrders: cloneJson(analysis.sources.orders),
    predecessors: sanitizePredecessorEvidence(analysis.predecessors),
    findings: buildFindings(analysis, controlCounts),
    decisions: buildDecisions(),
    coverage: controlCounts,
    summary: {
      loaderScenarioGroupCount: Object.keys(analysis.loader).length,
      tinfoSyntheticFixtureCount: Object.keys(analysis.tinfo.fixtures).length,
      tinfoFailureStageCount: analysis.tinfo.failureStages.length,
      gamedTransitionFixtureCount:
        analysis.gamed.transitionFixtures.length,
      travelTransactionCount: Object.keys(analysis.travel.transactions).length,
      clientSessionScenarioCount:
        Object.keys(analysis.clientSession.scenarios).length,
      sourceAnchorCount: analysis.sources.anchors.length,
      sourceOrderCount: analysis.sources.orders.length,
      allSourceOrdersOrdered:
        analysis.sources.orders.every((entry) => entry.ordered),
      allTravelTracesOrdered:
        analysis.travel.transactionTraceOrder.ordered,
      clientSessionSuccessOrdered:
        analysis.clientSession.successOrder.ordered,
    },
  };
}

export function buildImplementationContract({
  analysis,
  references,
}) {
  const claims = buildAcceptanceClaims(analysis);
  const controlCounts = buildControlCounts(analysis);
  return {
    ...artifactRoot(
      SCHEMAS.implementationContract,
      'implementation-contract',
    ),
    evidenceReference: references.evidence,
    artifactReferences: {
      acceptanceContract: {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${ACCEPTANCE_NAME}`,
      },
      transitionOrderMatrix: references.transitionOrderMatrix,
      zoneTransitionMatrix: references.zoneTransitionMatrix,
    },
    requiredCommands: [...REQUIRED_COMMANDS],
    claims,
    requiredAssertions: requiredAssertionMetadata(analysis),
    findings: buildFindings(analysis, controlCounts),
    decisions: buildDecisions(),
    implementationRequirements: cloneJson(IMPLEMENTATION_REQUIREMENTS),
    coverage: controlCounts,
    assertionSummary: { ...analysis.assertionSummary },
    assertions: cloneJson(analysis.assertions),
  };
}

export function buildAcceptanceContract({
  analysis,
  references,
}) {
  const claims = buildAcceptanceClaims(analysis);
  const controlCounts = buildControlCounts(analysis);
  return {
    ...artifactRoot(
      SCHEMAS.acceptanceContract,
      'acceptance-contract',
    ),
    requiredCommands: [...REQUIRED_COMMANDS],
    requiredAssertions: requiredAssertionMetadata(analysis),
    claimMatrix: claims,
    acceptanceChecks: claims.map((entry) => ({
      id: `E146-CHECK-${entry.id.slice(-2)}`,
      area: entry.area,
      check: entry.claim,
      verification: 'live-static-recomputation',
      required: true,
      staticStatus: entry.staticStatus,
      runtimeStatus: entry.runtimeStatus,
      matchedAssertionCount: entry.matchedAssertionCount,
      residualIds: [...entry.residualIds],
    })),
    artifactReferences: {
      evidence: references.evidence,
      implementationContract: references.implementationContract,
      transitionOrderMatrix: references.transitionOrderMatrix,
      zoneTransitionMatrix: references.zoneTransitionMatrix,
    },
    findings: buildFindings(analysis, controlCounts),
    decisions: buildDecisions(),
    implementationRequirements: cloneJson(IMPLEMENTATION_REQUIREMENTS),
    coverage: controlCounts,
    summary: {
      claimCount: claims.length,
      closedStaticClaimCount: claims.filter(
        (entry) => entry.staticStatus === 'closed',
      ).length,
      openRuntimeClaimCount: claims.filter(
        (entry) => entry.runtimeStatus === 'open',
      ).length,
      failedAssertionCount: analysis.assertionSummary.failed,
      globallyUniqueAssertionIds:
        analysis.assertionSummary.globallyUnique,
    },
  };
}

function buildManifestDocument({
  analysis,
  documents,
  identities,
}) {
  const controlCounts = buildControlCounts(analysis);
  const nonManifestOutputs = Object.fromEntries(
    NON_MANIFEST_NAMES.map((name) => [
      name,
      {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        ...identities.get(name),
      },
    ]),
  );
  return {
    ...artifactRoot(SCHEMAS.manifest, 'manifest'),
    outputDirectory: OUTPUT_DIRECTORY_RELATIVE,
    script: readScriptIdentity(),
    inputs: {
      canonicalCount: analysis.canonical.rows.length,
      workspaceCount: analysis.workspace.rows.length,
      canonical: cloneJson(analysis.canonical.rows),
      workspace: cloneJson(analysis.workspace.rows),
    },
    inputSummary: {
      canonicalInputCount: analysis.canonical.rows.length,
      workspaceSourceCount: analysis.workspace.rows.length,
      canonicalInputBytes: controlCounts.canonicalInputBytes,
      workspaceSourceBytes: controlCounts.workspaceSourceBytes,
    },
    outputs: nonManifestOutputs,
    expectedFiles: [...ARTIFACT_NAMES].sort(),
    selfExcluded: MANIFEST_NAME,
    deliverables: {
      script: {
        logicalPath: SCRIPT_RELATIVE_PATH,
        outputSetMember: false,
      },
      test: {
        logicalPath: TEST_RELATIVE_PATH,
        outputSetMember: false,
      },
      report: {
        logicalPath: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: ROUND.timestamp,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      byteExact: true,
      expectedFileCount: ARTIFACT_NAMES.length,
      nonManifestOutputCount: NON_MANIFEST_NAMES.length,
      writeModeFlag: '--write',
      verifyModeFlag: '--verify',
      noArgMode: 'readback',
      manifestIncludesSelf: false,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
      consecutiveWriteDeterminismRequired: true,
      outputsExcludeManifestHash: true,
    },
    assertionCounts: {
      ledger: `${IMPLEMENTATION_NAME}#/assertions`,
      total: analysis.assertionSummary.total,
      passed: analysis.assertionSummary.passed,
      failed: analysis.assertionSummary.failed,
      globallyUnique: analysis.assertionSummary.globallyUnique,
    },
    controlCounts,
    residualSummary: OPEN_RESIDUALS.map((entry) => ({
      id: entry.id,
      area: entry.area,
      status: entry.status,
    })),
    artifacts: Object.fromEntries(
      NON_MANIFEST_NAMES.map((name) => [
        name,
        {
          schema: documents.get(name).schema,
          path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        },
      ]),
    ),
  };
}

function findObjectKeyPaths(value, targetKey, pointer = '#') {
  const matches = [];
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      matches.push(
        ...findObjectKeyPaths(entry, targetKey, `${pointer}/${index}`),
      );
    });
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      const next = `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
      if (key === targetKey) matches.push(next);
      matches.push(...findObjectKeyPaths(entry, targetKey, next));
    }
  }
  return matches;
}

export function validateAssertionLedgerLocation(documents) {
  const impl = documents.get(IMPLEMENTATION_NAME);
  for (const name of ARTIFACT_NAMES) {
    const document = documents.get(name);
    const paths = findObjectKeyPaths(document, 'assertions');
    if (name === IMPLEMENTATION_NAME) {
      if (
        paths.length !== 1
        || paths[0] !== '#/assertions'
      ) {
        throw new Error(
          `${IMPLEMENTATION_NAME} must contain the sole assertions key at #/assertions; found ${JSON.stringify(paths)}`,
        );
      }
    } else if (paths.length !== 0) {
      throw new Error(
        `${name} must not contain an assertions key; found ${JSON.stringify(paths)}`,
      );
    }
  }
  if (!Array.isArray(impl.assertions)) {
    throw new Error('implementation contract assertions must be an array');
  }
  const ids = new Set();
  for (const entry of impl.assertions) {
    if (
      !entry
      || typeof entry.id !== 'string'
      || entry.id.length === 0
      || entry.passed !== true
    ) {
      throw new Error('implementation contract contains an invalid assertion entry');
    }
    if (ids.has(entry.id)) {
      throw new Error(`duplicate assertion id: ${entry.id}`);
    }
    ids.add(entry.id);
  }
  return {
    total: impl.assertions.length,
    uniqueIds: ids.size,
    failed: 0,
  };
}

export function assertManifestSelfExclusion(manifest, files = null) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('manifest must be an object');
  }
  for (const key of [
    'manifestHash',
    'manifestSha256',
    'selfHash',
    'selfSha256',
  ]) {
    if (Object.hasOwn(manifest, key)) {
      throw new Error(`manifest must not contain a self hash field: ${key}`);
    }
  }
  if (manifest.selfExcluded !== MANIFEST_NAME) {
    throw new Error('manifest self-exclusion metadata mismatch');
  }
  const expectedNonManifest = [...NON_MANIFEST_NAMES].sort();
  const expectedFiles = [...ARTIFACT_NAMES].sort();
  if (
    !Array.isArray(manifest.expectedFiles)
    || !isDeepStrictEqual(manifest.expectedFiles, expectedFiles)
  ) {
    throw new Error('manifest expectedFiles mismatch');
  }
  if (
    !manifest.outputs
    || typeof manifest.outputs !== 'object'
    || Array.isArray(manifest.outputs)
  ) {
    throw new Error('manifest outputs must be an object');
  }
  if (Object.hasOwn(manifest.outputs, MANIFEST_NAME)) {
    throw new Error('manifest outputs must exclude manifest.json');
  }
  const outputNames = Object.keys(manifest.outputs).sort();
  if (!isDeepStrictEqual(outputNames, expectedNonManifest)) {
    throw new Error(
      'manifest outputs must contain exactly the five non-manifest files',
    );
  }
  for (const name of expectedNonManifest) {
    const entry = manifest.outputs[name];
    const keys = Object.keys(entry ?? {}).sort();
    if (
      !isDeepStrictEqual(
        keys,
        ['bytes', 'lines', 'path', 'sha256'],
      )
    ) {
      throw new Error(
        `manifest output entry ${name} must contain exactly path/bytes/lines/sha256`,
      );
    }
    if (entry.path !== `${OUTPUT_DIRECTORY_RELATIVE}/${name}`) {
      throw new Error(`manifest output path mismatch for ${name}`);
    }
  }
  if (files) {
    if (!(files instanceof Map)) {
      throw new Error('files must be a Map');
    }
    const manifestBuffer = files.get(MANIFEST_NAME);
    const manifestHash = manifestBuffer
      ? sha256(manifestBuffer)
      : sha256(Buffer.from(stableJson(manifest), 'utf8'));
    for (const name of expectedNonManifest) {
      const value = files.get(name);
      const text = Buffer.isBuffer(value)
        ? value.toString('utf8')
        : String(value ?? '');
      if (text.includes(manifestHash)) {
        throw new Error(
          `${name} unexpectedly embeds the manifest SHA-256`,
        );
      }
      const buffer = Buffer.isBuffer(value)
        ? value
        : Buffer.from(text, 'utf8');
      const entry = manifest.outputs[name];
      if (
        entry.bytes !== buffer.length
        || entry.lines !== countLines(buffer)
        || entry.sha256 !== sha256(buffer)
      ) {
        throw new Error(`manifest identity mismatch for ${name}`);
      }
    }
  }
  return manifest;
}

export function assertBundleInvariants(bundle) {
  if (!bundle || typeof bundle !== 'object') {
    throw new Error('bundle must be an object');
  }
  const {
    files,
    manifest,
    documents,
  } = bundle;
  if (!(files instanceof Map)) throw new Error('bundle files must be a Map');
  if (!(documents instanceof Map)) {
    throw new Error('bundle documents must be a Map');
  }
  const expectedNames = [...ARTIFACT_NAMES].sort();
  if (!isDeepStrictEqual([...files.keys()].sort(), expectedNames)) {
    throw new Error('bundle file set mismatch');
  }
  if (!isDeepStrictEqual([...documents.keys()].sort(), expectedNames)) {
    throw new Error('bundle document set mismatch');
  }
  const schemaByName = {
    [ACCEPTANCE_NAME]: SCHEMAS.acceptanceContract,
    [EVIDENCE_NAME]: SCHEMAS.evidence,
    [IMPLEMENTATION_NAME]: SCHEMAS.implementationContract,
    [MANIFEST_NAME]: SCHEMAS.manifest,
    [TRANSITION_ORDER_NAME]: SCHEMAS.transitionOrderMatrix,
    [ZONE_TRANSITION_NAME]: SCHEMAS.zoneTransitionMatrix,
  };
  for (const name of ARTIFACT_NAMES) {
    const document = documents.get(name);
    if (document?.schema !== schemaByName[name]) {
      throw new Error(`${name} schema mismatch`);
    }
    if (document.staticOnly !== true || document.runtimeClaim !== false) {
      throw new Error(
        `${name} must declare staticOnly=true and runtimeClaim=false`,
      );
    }
    if (
      document.evidenceId !== ROUND.evidenceId
      || document.round !== ROUND.round
      || document.date !== ROUND.date
      || document.generatedAt !== ROUND.timestamp
    ) {
      throw new Error(`${name} root metadata mismatch`);
    }
    const residuals = document.residuals;
    if (
      !Array.isArray(residuals)
      || residuals.length !== 10
      || residuals.some((entry) => (
        !entry
        || entry.status !== 'open'
        || !REQUIRED_OPEN_RESIDUALS.some((required) => (
          required.id === entry.id
        ))
      ))
      || new Set(residuals.map((entry) => entry.id)).size !== 10
    ) {
      throw new Error(`${name} must carry exactly ten open residuals`);
    }
    const expectedText = stableJson(document);
    const actualBuffer = files.get(name);
    if (!Buffer.isBuffer(actualBuffer)) {
      throw new Error(`${name} file value must be a Buffer`);
    }
    if (!actualBuffer.equals(Buffer.from(expectedText, 'utf8'))) {
      throw new Error(`${name} is not canonical rendered output`);
    }
    if (actualBuffer.includes(0x0d)) {
      throw new Error(`${name} contains CR bytes`);
    }
    const parsed = JSON.parse(actualBuffer.toString('utf8'));
    if (stableJson(parsed) !== actualBuffer.toString('utf8')) {
      throw new Error(`${name} stable JSON round-trip failed`);
    }
  }
  if (manifest !== documents.get(MANIFEST_NAME)) {
    throw new Error('manifest object mismatch');
  }
  const assertionSummary = validateAssertionLedgerLocation(documents);
  const impl = documents.get(IMPLEMENTATION_NAME);
  const expectedSummary = {
    total: impl.assertions.length,
    passed: impl.assertions.length,
    failed: 0,
    uniqueIds: impl.assertions.length,
    globallyUnique: true,
  };
  if (!isDeepStrictEqual(impl.assertionSummary, expectedSummary)) {
    throw new Error('implementation contract assertionSummary mismatch');
  }
  if (
    manifest.assertionCounts.total !== assertionSummary.total
    || manifest.assertionCounts.passed !== assertionSummary.total
    || manifest.assertionCounts.failed !== 0
    || manifest.assertionCounts.globallyUnique !== true
    || manifest.assertionCounts.ledger !==
      `${IMPLEMENTATION_NAME}#/assertions`
  ) {
    throw new Error('manifest assertionCounts mismatch');
  }
  assertManifestSelfExclusion(manifest, files);
  const evidenceIdentity = outputEntry(
    EVIDENCE_NAME,
    files.get(EVIDENCE_NAME),
  );
  if (
    !isDeepStrictEqual(impl.evidenceReference, evidenceIdentity)
  ) {
    throw new Error('implementation contract evidenceReference mismatch');
  }
  const acceptance = documents.get(ACCEPTANCE_NAME);
  if (
    !isDeepStrictEqual(
      acceptance.artifactReferences.implementationContract,
      outputEntry(IMPLEMENTATION_NAME, files.get(IMPLEMENTATION_NAME)),
    )
  ) {
    throw new Error('acceptance implementationContract reference mismatch');
  }
  if (
    !isDeepStrictEqual(
      acceptance.artifactReferences.evidence,
      evidenceIdentity,
    )
  ) {
    throw new Error('acceptance evidence reference mismatch');
  }
  const expectedScript = readScriptIdentity();
  if (!isDeepStrictEqual(manifest.script, expectedScript)) {
    throw new Error('manifest script identity mismatch');
  }
  return {
    files: ARTIFACT_NAMES.length,
    assertions: assertionSummary.total,
    residuals: OPEN_RESIDUALS.length,
  };
}

export async function createArtifactBundle({
  paths = resolveRuntimePaths(),
} = {}) {
  const analysis = await buildLiveAnalysis({ paths });
  const evidence = buildEvidenceDocument({ analysis });
  const zoneTransitionMatrix = buildZoneTransitionMatrix({ analysis });
  const transitionOrderMatrix = buildTransitionOrderMatrix({ analysis });
  const initialDocuments = new Map([
    [EVIDENCE_NAME, evidence],
    [ZONE_TRANSITION_NAME, zoneTransitionMatrix],
    [TRANSITION_ORDER_NAME, transitionOrderMatrix],
  ]);
  const evidenceIdentity = outputEntry(
    EVIDENCE_NAME,
    stableJson(evidence),
  );
  const zoneTransitionIdentity = outputEntry(
    ZONE_TRANSITION_NAME,
    stableJson(zoneTransitionMatrix),
  );
  const transitionOrderIdentity = outputEntry(
    TRANSITION_ORDER_NAME,
    stableJson(transitionOrderMatrix),
  );
  const implementationContract = buildImplementationContract({
    analysis,
    references: {
      evidence: evidenceIdentity,
      zoneTransitionMatrix: zoneTransitionIdentity,
      transitionOrderMatrix: transitionOrderIdentity,
    },
  });
  const implementationIdentity = outputEntry(
    IMPLEMENTATION_NAME,
    stableJson(implementationContract),
  );
  const acceptanceContract = buildAcceptanceContract({
    analysis,
    references: {
      evidence: evidenceIdentity,
      implementationContract: implementationIdentity,
      zoneTransitionMatrix: zoneTransitionIdentity,
      transitionOrderMatrix: transitionOrderIdentity,
    },
  });
  const documentsByOutputName = new Map([
    [EVIDENCE_NAME, evidence],
    [ZONE_TRANSITION_NAME, zoneTransitionMatrix],
    [TRANSITION_ORDER_NAME, transitionOrderMatrix],
    [IMPLEMENTATION_NAME, implementationContract],
    [ACCEPTANCE_NAME, acceptanceContract],
  ]);
  const computedTexts = new Map(
    [...documentsByOutputName].map(([name, document]) => [
      name,
      stableJson(document),
    ]),
  );
  const identities = new Map(
    [...computedTexts].map(([name, text]) => [
      name,
      outputEntry(name, text),
    ]),
  );
  const manifest = buildManifestDocument({
    analysis,
    documents: documentsByOutputName,
    identities,
  });
  documentsByOutputName.set(MANIFEST_NAME, manifest);
  computedTexts.set(MANIFEST_NAME, stableJson(manifest));
  identities.set(MANIFEST_NAME, outputEntry(MANIFEST_NAME, stableJson(manifest)));
  const files = new Map(
    [...computedTexts].map(([name, text]) => [
      name,
      Buffer.from(text, 'utf8'),
    ]),
  );
  const bundle = {
    analysis,
    acceptanceContract,
    evidence,
    implementationContract,
    manifest,
    transitionOrderMatrix,
    zoneTransitionMatrix,
    documents: documentsByOutputName,
    identities,
    files,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

export const buildArtifactBundle = createArtifactBundle;

export async function createVerificationBundle(options = {}) {
  return createArtifactBundle(options);
}

function samePathOrAncestor(parentPath, childPath) {
  const relative = path.relative(parentPath, childPath);
  return relative === ''
    || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function validateOutputDirectoryPath(outputDirectory) {
  if (
    typeof outputDirectory !== 'string'
    || outputDirectory.trim().length === 0
    || outputDirectory.includes('\0')
  ) {
    throw new Error(
      `illegal output directory path: ${JSON.stringify(outputDirectory)}`,
    );
  }
  const resolved = path.resolve(outputDirectory);
  const parsed = path.parse(resolved);
  if (resolved === parsed.root) {
    throw new Error(
      `illegal output directory path (filesystem root): ${resolved}`,
    );
  }
  const protectedRoots = [repoRoot, projectRoot];
  for (const protectedRoot of protectedRoots) {
    if (samePathOrAncestor(resolved, protectedRoot)) {
      throw new Error(
        `illegal output directory path (project or ancestor): ${resolved}`,
      );
    }
  }
  const gitDirectory = path.join(repoRoot, '.git');
  if (samePathOrAncestor(gitDirectory, resolved)) {
    throw new Error(
      `illegal output directory path (inside .git): ${resolved}`,
    );
  }
  return resolved;
}

export function inspectOutputDirectory(
  outputDirectory = resolveRuntimePaths().outputDirectory,
  { allowMissing = false } = {},
) {
  const target = validateOutputDirectoryPath(outputDirectory);
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(target);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        outputDirectory: target,
        exists: false,
        entries: [],
        unexpectedEntries: [],
        nonRegularEntries: [],
        missingExpectedEntries: [...ARTIFACT_NAMES],
        directoryError: null,
      };
    }
    if (error?.code === 'ENOENT') {
      throw new Error(
        `output directory missing: ${target}; run --write first`,
      );
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      outputDirectory: target,
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-directory-is-symlink-or-junction',
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      outputDirectory: target,
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-path-is-not-directory',
    };
  }
  const directoryEntries = fs
    .readdirSync(target, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entries = directoryEntries.map((entry) => entry.name);
  const expectedSet = new Set(ARTIFACT_NAMES);
  const unexpectedEntries = entries.filter(
    (name) => !expectedSet.has(name),
  );
  const nonRegularEntries = [];
  for (const name of ARTIFACT_NAMES) {
    const entryPath = path.join(target, name);
    let entryStat;
    try {
      entryStat = fs.lstatSync(entryPath);
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      nonRegularEntries.push({
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      });
    }
  }
  const entrySet = new Set(entries);
  const missingExpectedEntries = ARTIFACT_NAMES.filter(
    (name) => !entrySet.has(name),
  );
  return {
    outputDirectory: target,
    exists: true,
    entries,
    unexpectedEntries,
    nonRegularEntries,
    missingExpectedEntries,
    directoryError: null,
  };
}

export function assertOutputDirectoryShape(
  shape,
  { allowMissingExpected = false } = {},
) {
  if (!shape || typeof shape !== 'object') {
    throw new Error('output directory shape must be an object');
  }
  if (shape.directoryError) {
    throw new Error(shape.directoryError);
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0 && !allowMissingExpected) {
    throw new Error(
      `missing output entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  if (!allowMissingExpected) {
    if (!shape.exists) {
      throw new Error('output directory does not exist');
    }
    const expectedEntries = [...ARTIFACT_NAMES].sort();
    if (
      shape.entries.length !== expectedEntries.length
      || !expectedEntries.every((name, index) => shape.entries[index] === name)
    ) {
      throw new Error(
        `expected exact output entries ${ARTIFACT_NAMES.join(', ')}`,
      );
    }
  }
  return shape;
}

export function readScriptIdentity() {
  const buffer = fs.readFileSync(scriptPath);
  return {
    path: SCRIPT_RELATIVE_PATH,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

export function verifyOutputAgainstBundle(outputDirectory, bundle) {
  if (
    !bundle
    || !(bundle.files instanceof Map)
  ) {
    throw new Error('bundle with a files Map is required');
  }
  const target = validateOutputDirectoryPath(outputDirectory);
  const shape = assertOutputDirectoryShape(
    inspectOutputDirectory(target),
  );
  const files = {};
  for (const name of ARTIFACT_NAMES) {
    const filePath = path.join(target, name);
    const onDisk = fs.readFileSync(filePath);
    const expected = bundle.files.get(name);
    if (!Buffer.isBuffer(expected)) {
      throw new Error(`bundle is missing expected file ${name}`);
    }
    if (!onDisk.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(onDisk)}/${onDisk.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    files[name] = outputEntry(name, onDisk);
  }
  return {
    outputDirectory: target,
    inspected: shape,
    files,
  };
}

export function writeBundleToDirectory(outputDirectory, bundle) {
  if (
    !bundle
    || !(bundle.files instanceof Map)
  ) {
    throw new Error('bundle with a files Map is required');
  }
  const target = validateOutputDirectoryPath(outputDirectory);
  const before = assertOutputDirectoryShape(
    inspectOutputDirectory(target, { allowMissing: true }),
    { allowMissingExpected: true },
  );
  if (!before.exists) {
    fs.mkdirSync(target, { recursive: true });
  }
  for (const name of ARTIFACT_NAMES) {
    const payload = bundle.files.get(name);
    if (!Buffer.isBuffer(payload)) {
      throw new Error(`bundle is missing expected file ${name}`);
    }
    fs.writeFileSync(path.join(target, name), payload);
  }
  const after = assertOutputDirectoryShape(
    inspectOutputDirectory(target),
  );
  return {
    outputDirectory: target,
    inspected: after,
  };
}

function bundleResult({
  mode,
  status,
  readback,
  bundle,
  liveRecomputed,
}) {
  const manifestIdentity = bundle.identities.get(MANIFEST_NAME);
  return {
    mode,
    status,
    exitCode: 0,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    staticOnly: true,
    runtimeClaim: false,
    outputDirectory: readback.outputDirectory,
    liveRecomputed,
    assertionSummary: { ...bundle.analysis.assertionSummary },
    residualCount: OPEN_RESIDUALS.length,
    manifest: {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${MANIFEST_NAME}`,
      ...manifestIdentity,
    },
    files: readback.files,
    inspected: readback.inspected,
  };
}

export async function verifyArtifacts({
  outputDirectory = undefined,
  paths = undefined,
} = {}) {
  const resolvedPaths = paths ?? resolveRuntimePaths();
  const target = validateOutputDirectoryPath(
    outputDirectory ?? resolvedPaths.outputDirectory,
  );
  const initialShape = assertOutputDirectoryShape(
    inspectOutputDirectory(target),
  );
  const bundle = await createArtifactBundle({
    paths: {
      ...resolvedPaths,
      outputDirectory: target,
    },
  });
  const readback = verifyOutputAgainstBundle(target, bundle);
  if (!isDeepStrictEqual(initialShape, readback.inspected)) {
    throw new Error('output directory shape changed during verification');
  }
  return bundleResult({
    mode: 'verify',
    status: 'verified',
    readback,
    bundle,
    liveRecomputed: true,
  });
}

export async function readbackArtifacts(options = {}) {
  const result = await verifyArtifacts(options);
  return {
    ...result,
    mode: 'readback',
  };
}

export async function writeArtifacts({
  outputDirectory = undefined,
  paths = undefined,
  liveRecomputeAfterWrite = true,
} = {}) {
  const resolvedPaths = paths ?? resolveRuntimePaths();
  const target = validateOutputDirectoryPath(
    outputDirectory ?? resolvedPaths.outputDirectory,
  );
  assertOutputDirectoryShape(
    inspectOutputDirectory(target, { allowMissing: true }),
    { allowMissingExpected: true },
  );
  const writePaths = {
    ...resolvedPaths,
    outputDirectory: target,
  };
  const firstBundle = await createArtifactBundle({ paths: writePaths });
  writeBundleToDirectory(target, firstBundle);
  const readbackBundle = liveRecomputeAfterWrite
    ? await createArtifactBundle({ paths: writePaths })
    : firstBundle;
  const readback = verifyOutputAgainstBundle(target, readbackBundle);
  return bundleResult({
    mode: 'write',
    status: liveRecomputeAfterWrite
      ? 'written-and-live-readback-verified'
      : 'written-and-readback-verified',
    readback,
    bundle: readbackBundle,
    liveRecomputed: liveRecomputeAfterWrite,
  });
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--write', '--verify', '--help']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with --write or --verify');
  }
  if (seen.has('--write') && seen.has('--verify')) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (seen.has('--help')) {
    return {
      mode: 'help',
      help: true,
      write: false,
      verify: false,
      noArg: false,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      help: false,
      write: true,
      verify: false,
      noArg: false,
    };
  }
  return {
    mode: seen.has('--verify') ? 'verify' : 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: seen.size === 0,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--write|--verify|--help]`,
    '',
    '  --write   write the exact six-file E146 JSON artifact set, then live-recompute and byte-verify it',
    '  --verify  live-recompute and byte-verify the exact six-file E146 JSON artifact set',
    '  --help    show this help without loading project inputs',
    '',
    'No arguments: readback-only live verification, identical to --verify.',
    '',
    'Environment overrides:',
    '  GAYAX_E146_OUTPUT_DIR   output directory for readback/verify/write',
    '  GAYAX_E146_SERVER_ROOT  server home directory containing game/newworld',
    '  GAYAX_E146_CLIENT_BIN   canonical Windows client binary path',
    '',
    'The output directory must contain exactly these ordinary files:',
    `  ${[...ARTIFACT_NAMES].sort().join(', ')}`,
    '',
    'Symlinks, junctions, directories, missing files, unexpected entries and invalid output paths are rejected.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = undefined,
    paths = undefined,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const result = options.write
      ? await writeArtifacts({ outputDirectory, paths })
      : options.mode === 'verify'
        ? await verifyArtifacts({ outputDirectory, paths })
        : await readbackArtifacts({ outputDirectory, paths });
    const compact = { ...result, exitCode: 0 };
    stdout(stableJson(compact, 0));
    return compact;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

export const parseE146CliArgs = parseCliArgs;
export const runE146Cli = runCli;
export const parseE146ZoneTransitionLoaderCleanupOrderCliArgs = parseCliArgs;
export const runE146ZoneTransitionLoaderCleanupOrderCli = runCli;
export const verifyE146ZoneTransitionLoaderCleanupOrderArtifacts =
  verifyArtifacts;
export const writeE146ZoneTransitionLoaderCleanupOrderArtifacts =
  writeArtifacts;

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(fileURLToPath(import.meta.url));
    const resolvedEntryPath = fs.realpathSync.native(
      path.resolve(entryPath),
    );
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
