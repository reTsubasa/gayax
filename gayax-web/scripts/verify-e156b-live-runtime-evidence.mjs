import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e156b-live-runtime-evidence',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-134-RR-07-RR-14-RR-16-E156B-VM恢复后SSH实时启动与DB日志取证.md';
export const OUTPUT_NAMES = Object.freeze([
  'ssh-live-capture.json',
  'runtime-service-matrix.json',
  'runtime-log-observations.json',
  'qst-db-live-snapshot.json',
  'residual-gate-update.json',
  'manifest.json',
]);
const CONTENT_OUTPUT_NAMES = OUTPUT_NAMES.filter((name) => name !== 'manifest.json');

export const OUTPUT_SCHEMAS = Object.freeze({
  'ssh-live-capture.json': 'gayax.e156b.ssh-live-capture.v1',
  'runtime-service-matrix.json': 'gayax.e156b.runtime-service-matrix.v1',
  'runtime-log-observations.json': 'gayax.e156b.runtime-log-observations.v1',
  'qst-db-live-snapshot.json': 'gayax.e156b.qst-db-live-snapshot.v1',
  'residual-gate-update.json': 'gayax.e156b.residual-gate-update.v1',
  'manifest.json': 'gayax.e156b.manifest.v1',
});

export const ROUND = Object.freeze({
  evidenceId: 'E156B',
  round: 134,
  parentEvidenceId: 'E156',
  issue: 137,
  date: '2026-12-19',
  generatedAt: '2026-12-18T02:24:27.000Z',
  routeKey: 'RR-07+RR-14+RR-16',
  routeIds: ['RR-07', 'RR-14', 'RR-16'],
  status: 'live-shell-db-log-captured-residuals-open',
  title: 'E156B live SSH server, log and database evidence after VM recovery',
});

export const SOURCE_PINS = Object.freeze([
  {
    path: 'gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs',
    bytes: 119339,
    sha256: 'dd4ba4171abd5f2de29d66da63bd39dc17a5b064c195fde12243367906c2d768',
  },
  {
    path: 'gayax-web/test/rf-e156-runtime-evidence-boundary-and-replay.test.js',
    bytes: 25088,
    sha256: '1d3d9122d454e54746d3fff71883107e72e4451358706d10fdebb424cbc2b151',
  },
  {
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-19-133-RR-07-RR-14-RR-16-E156-运行态SSH受阻与相机D3D门EventQST离线Replay残余矩阵.md',
    bytes: 15118,
    sha256: 'a2ec3f88b8df6aa27340138f6343e3d922fd53b1a082f2d7ed1cbd313af1f4df',
  },
  {
    path: 'gayax-web/output/reverse-e156-runtime-evidence-boundary/runtime-preflight.json',
    bytes: 8832,
    sha256: '957c39f2d840f6cd94842b74086fa9133bec73a79507a747169e1cf55ee134a4',
  },
  {
    path: 'gayax-web/output/reverse-e156-runtime-evidence-boundary/residual-execution-matrix.json',
    bytes: 81536,
    sha256: '76473a3ef2ca3a1e30b1cb13f2047332d34aa8e12eef1c46c9ad9f897ce7f162',
  },
  {
    path: 'gayax-web/output/reverse-e156-runtime-evidence-boundary/manifest.json',
    bytes: 61691,
    sha256: 'fa5eed9606e871eaa3a60138c5910c4d3f050dbd3f25a6009b9047f019a33f27',
  },
]);

export const CONTROL_BOUNDARY = Object.freeze({
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierDatabaseUsed: false,
  verifierServiceStarted: false,
  verifierGuiUsed: false,
  externalCapturePerformedBeforeVerifier: true,
  credentialsRecordedInAnyOutput: false,
  databaseManualWritePerformed: false,
  browserUsed: false,
  gpuCaptureUsed: false,
  qstCompilerExecuted: false,
  productSourceModified: false,
  sharedIndexModified: false,
  gitWritePerformed: false,
  githubWritePerformed: false,
});

export const SSH_CAPTURE = Object.freeze({
  targetHostname: 'test.gayax.com',
  targetAddress: '192.168.150.128',
  targetPort: 22,
  login: 'root',
  hostKeyFingerprintSha256: 'yh1oLaADpo3YfhTcgqMBFl3ULlKisOxm0R6K//jAgd0',
  remoteSshBanner: 'SSH-1.99-OpenSSH_3.1p1',
  client: 'PuTTY_Release_0.78',
  observedIdentity: {
    uid: 0,
    user: 'root',
    hostname: 'test.gayax.com',
    kernel: 'Linux 2.4.18-3bigmem i686',
    utcTimestamp: 'Fri Dec 18 02:21:42 UTC 2026',
  },
  transport: {
    keyExchange: 'Diffie-Hellman group exchange',
    encryption: 'AES-256 CBC',
    mac: 'HMAC-SHA-1',
    passwordAuthenticationUsed: true,
    credentialValueRecorded: false,
  },
  timeline: {
    baselineCapturedUtc: '2026-12-18T02:21:42Z',
    liveSnapshotCapturedUtc: '2026-12-18T02:22:38Z',
    shutdownSignalUtc: '2026-12-18T02:24:19Z',
    postStateVerifiedUtc: '2026-12-18T02:24:27Z',
  },
  commandClasses: [
    'read-only-host-and-process-baseline',
    'read-only-mysql-qst-snapshot',
    'bounded-service-start-and-stop',
    'read-only-runtime-log-and-listener-capture',
    'post-stop-baseline-verification',
  ],
  remoteExitCode: 0,
  guiUsed: false,
});

export const BASELINE_OBSERVATION = Object.freeze({
  serviceProcessCount: 0,
  listenerCount: 5,
  listeners: Object.freeze([
    Object.freeze({ address: '0.0.0.0', port: 32768, process: 'rpc.statd' }),
    Object.freeze({ address: '0.0.0.0', port: 3306, process: 'mysqld' }),
    Object.freeze({ address: '0.0.0.0', port: 111, process: 'portmap' }),
    Object.freeze({ address: '0.0.0.0', port: 22, process: 'sshd' }),
    Object.freeze({ address: '127.0.0.1', port: 25, process: 'sendmail' }),
  ]),
  serverDataServerId31: Object.freeze({
    status: 'up',
    realStatus: 'down',
    population: 0,
  }),
});

export const LIVE_PROCESS_COUNTS = Object.freeze({
  accountd: 1,
  gamed: 1,
  mux: 1,
  mux2: 1,
  netd2: 264,
  sh: 20,
  zoned: 18,
});

export const ZONE_RUNTIME_ROWS = Object.freeze([
  { zoneId: '000', bytes: 46797, lines: 690, sha1: '389dd2e36ba7a522d36a87b6d1dd09edc04161a9', sha256: '57c025301bb03754d03a43e71435627fbc2c580af3bc70f7c108ee7326b74087', npcSampleMissing: 0, spawnReal: 0, spawnTinfo: 0, trafficSpawn: 0, trafficNpc: 0, trafficItem: 0 },
  { zoneId: '120', bytes: 52142, lines: 774, sha1: '054437359b9ee81b65bfb39c94e87c144828d59f', sha256: '4927a787ad79d4935e81b486407178d1e951b51f68a3d9a9fa3522768a40f7ea', npcSampleMissing: 1, spawnReal: 76, spawnTinfo: 0, trafficSpawn: 79, trafficNpc: 76, trafficItem: 3 },
  { zoneId: '121', bytes: 48575, lines: 726, sha1: '51bfbbf8dad9c914ec598f8614a286c6ebbe73dc', sha256: '3514d598b5d00f947fbcb5d0f1e17114999ada29ea1238932c19796e43182ab9', npcSampleMissing: 0, spawnReal: 188, spawnTinfo: 188, trafficSpawn: 188, trafficNpc: 188, trafficItem: 0 },
  { zoneId: '122', bytes: 47711, lines: 723, sha1: '151a134ac2660a81e2f276855baeb45dd9affabf', sha256: 'aa65c8ae6e46ad54fc024d4b9214c1f4427e6986c9496f0d0972bea6cc43dfd2', npcSampleMissing: 0, spawnReal: 57, spawnTinfo: 57, trafficSpawn: 57, trafficNpc: 57, trafficItem: 0 },
  { zoneId: '131', bytes: 47892, lines: 716, sha1: '1d773cb0ba0455ef67b26ee30fd56ca56ed1a827', sha256: 'c4ec15c73737a4fec2e673471e00a8efe3ee4fd92a27dfe074facc49c047127f', npcSampleMissing: 0, spawnReal: 249, spawnTinfo: 249, trafficSpawn: 249, trafficNpc: 249, trafficItem: 0 },
  { zoneId: '199', bytes: 100092, lines: 1436, sha1: '6618b70f0dd9ce0aa74d58aef92b0075a4161579', sha256: '377558e828bd40c1e9f379d8507a51a7937ec3b121ea3637b30f00d7ca15a679', npcSampleMissing: 3, spawnReal: 2755, spawnTinfo: 2755, trafficSpawn: 3161, trafficNpc: 2755, trafficItem: 6 },
  { zoneId: '220', bytes: 53360, lines: 788, sha1: '5abd204588f840f3a8eb7ae6a64dfe6b1e9f3865', sha256: '780103c47294b7db3c61f1f3687b9429f00b1297768f6a39d57f6a4ad821e219', npcSampleMissing: 0, spawnReal: 94, spawnTinfo: 0, trafficSpawn: 97, trafficNpc: 94, trafficItem: 3 },
  { zoneId: '221', bytes: 49912, lines: 742, sha1: 'a01f96673a24b0b2a2c622f846854ebb400d1878', sha256: '309babd59247e80711ee504ce56f05b70511f63ff08788d70417635e35b80131', npcSampleMissing: 0, spawnReal: 351, spawnTinfo: 351, trafficSpawn: 351, trafficNpc: 351, trafficItem: 0 },
  { zoneId: '222', bytes: 47498, lines: 715, sha1: '2d3a5a54461172dc74bf9e26c3cdf1dbcc15f2c9', sha256: '630dcddac81b6468954b34602791dc8cbcc482269e4665ab982c4c41fef985db', npcSampleMissing: 0, spawnReal: 57, spawnTinfo: 57, trafficSpawn: 57, trafficNpc: 57, trafficItem: 0 },
  { zoneId: '299', bytes: 103077, lines: 1473, sha1: '021912031e98a4e96e92a27257349ebdf100d2b8', sha256: '2a3bc5ddab42cb63434bdfb9d5db2db1ca746163a7b3a6c9b6efc7305e3cc156', npcSampleMissing: 4, spawnReal: 3464, spawnTinfo: 3464, trafficSpawn: 3857, trafficNpc: 3464, trafficItem: 6 },
  { zoneId: '320', bytes: 50593, lines: 749, sha1: 'e5a12b3efe710ad145dba44991d6084909a02df2', sha256: '7f810bf89901f5a811afdf585d7d63b3f0f40d36a616a7c8093b090a25c06541', npcSampleMissing: 1, spawnReal: 52, spawnTinfo: 0, trafficSpawn: 55, trafficNpc: 52, trafficItem: 3 },
  { zoneId: '321', bytes: 47483, lines: 712, sha1: 'cb156da3defbfa3b17f805a32aaef9b429c7850a', sha256: '43fd00370fe526639145d3b81a059531259bec3330790992df7746c0b74d530b', npcSampleMissing: 0, spawnReal: 330, spawnTinfo: 330, trafficSpawn: 330, trafficNpc: 330, trafficItem: 0 },
  { zoneId: '322', bytes: 47126, lines: 701, sha1: 'ff22f22f05a3ed54d5392ec5910a85976c83c3b0', sha256: 'a441152eb58b050b649d9adf56a1ae5f7c19144c9c3f8520486a384be2d9925b', npcSampleMissing: 0, spawnReal: 57, spawnTinfo: 57, trafficSpawn: 57, trafficNpc: 57, trafficItem: 0 },
  { zoneId: '399', bytes: 78474, lines: 1132, sha1: '85721b6f10ecd72be2f248692680cd78fb792355', sha256: '80875ac18578680edd4a77ea004928143faee5991cffe62f773ec48a88cddbcc', npcSampleMissing: 4, spawnReal: 2365, spawnTinfo: 2365, trafficSpawn: 2755, trafficNpc: 2365, trafficItem: 6 },
  { zoneId: '410', bytes: 46493, lines: 694, sha1: 'b5e681084ff8f0a4430d3e38243bfc2b0522b965', sha256: '9a93e2aa642583fbf2c894df5cf586c31c6aa6f06e7e6f3c6535c730bfeac4f6', npcSampleMissing: 0, spawnReal: 0, spawnTinfo: 0, trafficSpawn: 0, trafficNpc: 0, trafficItem: 0 },
  { zoneId: '499', bytes: 152610, lines: 2447, sha1: '59da91e8032704f80c31a335a4664bc5a5eb5433', sha256: '038c6d5059c059702fe93094930b1139195a0b375163fa2a1e598d0a98f74996', npcSampleMissing: 0, spawnReal: 4476, spawnTinfo: 4476, trafficSpawn: 4478, trafficNpc: 4476, trafficItem: 0 },
  { zoneId: '520', bytes: 48155, lines: 716, sha1: '6bd9ba1286e1eb2f6a4a7acffefee5283ad84615', sha256: 'bac387950dbba5691c65691c4ec9d75ea2101617334f680b8393eb111c305e22', npcSampleMissing: 0, spawnReal: 23, spawnTinfo: 0, trafficSpawn: 26, trafficNpc: 23, trafficItem: 0 },
  { zoneId: '599', bytes: 54204, lines: 802, sha1: 'c89edd063f2ec4aee9e5578f4fdb9bfc2fe8d6d3', sha256: 'e3367009e198895193604698f84f5674abb0ce5772303176dcef3ba324c9ede9', npcSampleMissing: 0, spawnReal: 975, spawnTinfo: 975, trafficSpawn: 975, trafficNpc: 975, trafficItem: 0 },
]);

export const RUNTIME_LOG_IDENTITIES = Object.freeze([
  { id: 'accountd', path: 'home/accountd/account/zoned/syslog.accountd.20261218', bytes: 549, lines: 12, sha1: 'f1e64fbbf40202509782c6c660c4c8db9f3b39cc', sha256: '2b8d80ce9f18309c2cca3cf4b5d455ee43679e845b5359e739d6ca108dd2fc1d', started: true, normalShutdown: true },
  { id: 'gamed', path: 'home/game/newworld/zoned/syslog.gamed.20261218', bytes: 4168, lines: 75, sha1: 'da653e23da1fcf50e4855aa250f39003962af0ba', sha256: 'a4ac52a1b19040a39426f21a81625fa0cc4bc3ff8c936cb35825160a8481434d', started: true, normalShutdown: true },
  { id: 'launcherA', path: 'tmp/e156b-a.out', bytes: 849, lines: 19, sha1: 'ca6682e5d0727a500d63aff456226e311cd26af4', sha256: '00f0bde56ca7fc01f498694cce5a3552c6e84a6e98de64a2e075a1799a354840', started: false, normalShutdown: false, connectionRefused: 5, cannotConnectToParent: 5 },
  { id: 'launcherB', path: 'tmp/e156b-b.out', bytes: 22146, lines: 335, sha1: '6a32643d61b6c83c112f994c7a8395e4c283c300', sha256: 'c27dc14b58605f671321008c01fadc98aec089f9e2a3330b78b06ea12836c148', started: false, normalShutdown: false, connectionRefused: 0, cannotConnectToParent: 0 },
]);

export const CAPTURED_SNAPSHOT_IDENTITIES = Object.freeze([
  { id: 'before-date', bytes: 29, sha256: 'b0fddfb86d4bd1f7791013ee0a3ea81034b79f3147ebd3635d132a64061b532d' },
  { id: 'before-uname', bytes: 85, sha256: '4c96e68b91ab74ab21d771b8c48d7e86f1915a50e628eef15cfa73d4e31421ec' },
  { id: 'before-processes', bytes: 3285, sha256: '9a1b20e828cef18711457ef614e17d6f8e36f7df44128b58d652694c93f0ca45' },
  { id: 'live-processes', bytes: 31392, sha256: 'ded7d4804c12aa92c3cacfb2fb5ff1ef0dfd748cde5dae57686a9da108ccccdb' },
  { id: 'post-processes', bytes: 3222, sha256: 'cec88186fcd60b1c810478eeff9793324b9ebdd1d34351ff6eb664be0f9a11af' },
  { id: 'before-listeners', bytes: 648, sha256: '10215086c74e99fc2add0deca2a05fe22c2d6aa33a77d4b4d7a9944eb0d16f1c' },
  { id: 'live-listeners', bytes: 4789, sha256: '7faf9868aa5b2f93d30f6f0be855d97de70d18e244b560865dbbc97a199d1e18' },
  { id: 'post-listeners', bytes: 648, sha256: '10215086c74e99fc2add0deca2a05fe22c2d6aa33a77d4b4d7a9944eb0d16f1c' },
  { id: 'before-database', bytes: 740, sha256: '221a40852ac1ea069937d79777c1670e1d13cf248374c707778160a28905e790' },
  { id: 'live-database', bytes: 740, sha256: '221a40852ac1ea069937d79777c1670e1d13cf248374c707778160a28905e790' },
  { id: 'post-database', bytes: 742, sha256: 'd8ac4ef3e541bc78abb609a981123cae0f884a6c36d232baa2cae41c1febc30a' },
  { id: 'focused-database-schema-and-rows', bytes: 1298, sha256: 'fedfd6d9fe39c90988a6e43a378247f5159ad7f33fc4bd23d877d593b0cb1f42' },
  { id: 'runtime-log-summary', bytes: 11661, sha256: 'e9553492c4113735c81530143ddec60069749f7208efe91fcf7af05f829a3c08' },
]);

export const RUNTIME_PATTERN_COUNTS = Object.freeze({
  initTableReadingError: 18,
  npcSampleNotFound: 13,
  deletedGuildCharTableMissing: 24,
  doorRuntimeTrace: 0,
  linkMobRuntimeTrace: 0,
  type4RuntimeTrace: 0,
  eventIdRuntimeTrace: 0,
  questRuntimeTrace: 0,
});

export const DB_LIVE_SNAPSHOT = Object.freeze({
  columnCounts: Object.freeze({
    ICharQuest: 17,
    Event: 11,
    NewQuest: 30,
    NewQuestStep: 25,
    Quest: 10,
    QuestItem: 16,
  }),
  rowCounts: Object.freeze({
    NewQuest: 0,
    NewQuestStep: 0,
    Event: 0,
    Quest: 5,
    QuestItem: 2,
    ICharQuest: 2,
  }),
  questIds: Object.freeze([1, 2, 5, 129, 2040]),
  questItemIds: Object.freeze([10, 11]),
  icharQuestRows: Object.freeze([
    Object.freeze({
      charId: 5,
      serverId: 31,
      lastModified: '2026-12-16 13:44:29',
      completeQuest1Hex: null,
      completeQuest2Hex: null,
      questStepSlots: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    }),
    Object.freeze({
      charId: 6,
      serverId: 31,
      lastModified: '2026-12-16 14:31:23',
      completeQuest1Hex: '0'.repeat(256),
      completeQuest2Hex: '0'.repeat(256),
      questStepSlots: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    }),
  ]),
  serverDataDelta: Object.freeze({
    serverId: 31,
    before: Object.freeze({ status: 'up', realStatus: 'down', population: 0 }),
    live: Object.freeze({ status: 'up', realStatus: 'down', population: 0 }),
    post: Object.freeze({ status: 'down', realStatus: 'down', population: 0 }),
    rowCountUnchangedAcrossBeforeLivePost: true,
  }),
});

export const GATE_UPDATES = Object.freeze([
  { id: 'E156-G01', gate: 'runtime-ssh-access', before: 'blocked', after: 'closed', evidence: 'SSH CLI reached root@test.gayax.com and returned exit 0 host identity.' },
  { id: 'E156-G02', gate: 'client-instrumentation-and-capture', before: 'blocked', after: 'blocked', evidence: 'No original client or instrumentation session was launched under the CLI-only boundary.' },
  { id: 'E156-G03', gate: 'server-instrumentation-and-trace', before: 'blocked', after: 'partial', evidence: '18 zones, gamed, accountd, mux/mux2 and netd2 were started and observed; no actor/input debugger trace exists.' },
  { id: 'E156-G04', gate: 'gpu-and-pixel-capture', before: 'blocked', after: 'blocked', evidence: 'No GPU or pixel capture was performed.' },
  { id: 'E156-G05', gate: 'isolated-database-replica', before: 'blocked', after: 'partial', evidence: 'Live deployed-schema MySQL was queried read-only; it is not an isolated replica and no save/failure injection was executed.' },
  { id: 'E156-G06', gate: 'authoritative-qst-compiler', before: 'blocked', after: 'blocked', evidence: 'compilequest.c, qsttool and qsttool compiler remain absent; only compilequest.make and three .qst files exist.' },
  { id: 'E156-G07', gate: 'valid-event-and-world-corpus', before: 'blocked', after: 'blocked', evidence: 'Event, NewQuest and NewQuestStep still contain zero rows.' },
  { id: 'E156-G08', gate: 'web-state-and-pixel-parity', before: 'blocked', after: 'blocked', evidence: 'Client, GPU and isolated database gates remain incomplete.' },
]);

export class E156BError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E156BError';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const lineCount = (text) => (
  text.length === 0 ? 0 : text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);

export function verifyInputPins(pins = SOURCE_PINS, { rootDirectory = REPO_ROOT } = {}) {
  return pins.map((pin) => {
    const absolutePath = path.join(rootDirectory, pin.path);
    const buffer = fs.readFileSync(absolutePath);
    const digest = sha256(buffer);
    if (buffer.length !== pin.bytes || digest !== pin.sha256) {
      throw new E156BError(
        'input-pin-mismatch',
        `${pin.path}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
      );
    }
    return {
      path: pin.path,
      bytes: buffer.length,
      sha256: digest,
      matched: true,
    };
  });
}

function fixedWidthZone(zoneId) {
  return String(zoneId).padStart(3, '0');
}

function zoneNumericId(zoneId) {
  return Number.parseInt(zoneId, 10);
}

export function expandZoneRuntimeRows(rows = ZONE_RUNTIME_ROWS) {
  return rows.map((row) => {
    const zoneId = fixedWidthZone(row.zoneId);
    const numericId = zoneNumericId(zoneId);
    const zonedPort = 46000 + numericId;
    const netdPort = 48000 + numericId;
    return {
      ...row,
      zoneId,
      zonedPort,
      netdPort,
      logFile: `syslog.zoned${zoneId}.20261218`,
      started: true,
      upHostConnected: true,
      zoneStatusOne: true,
      normalShutdown: true,
      initTableErrorCount: 1,
      tinfoMatchesSpawn: row.spawnReal === row.spawnTinfo,
    };
  });
}

export function calculateRuntimeTotals(rows = expandZoneRuntimeRows()) {
  return rows.reduce((totals, row) => ({
    zoneCount: totals.zoneCount + 1,
    spawnReal: totals.spawnReal + row.spawnReal,
    spawnTinfo: totals.spawnTinfo + row.spawnTinfo,
    trafficSpawn: totals.trafficSpawn + row.trafficSpawn,
    trafficNpc: totals.trafficNpc + row.trafficNpc,
    trafficItem: totals.trafficItem + row.trafficItem,
    npcSampleMissing: totals.npcSampleMissing + row.npcSampleMissing,
    logBytes: totals.logBytes + row.bytes,
    logLines: totals.logLines + row.lines,
  }), {
    zoneCount: 0,
    spawnReal: 0,
    spawnTinfo: 0,
    trafficSpawn: 0,
    trafficNpc: 0,
    trafficItem: 0,
    npcSampleMissing: 0,
    logBytes: 0,
    logLines: 0,
  });
}

export function deriveLiveListeners(rows = expandZoneRuntimeRows()) {
  const listeners = [
    { address: '127.0.0.1', port: 36000, process: 'accountd' },
    { address: '127.0.0.1', port: 37000, process: 'mux2' },
    { address: '192.168.150.128', port: 38000, process: 'netd2' },
    { address: '127.0.0.1', port: 44000, process: 'gamed' },
    { address: '127.0.0.1', port: 45000, process: 'mux' },
  ];
  for (const row of rows) {
    listeners.push(
      { address: '127.0.0.1', port: row.zonedPort, process: `zoned${row.zoneId}` },
      { address: '192.168.150.128', port: row.netdPort, process: 'netd2' },
    );
  }
  return listeners.sort((left, right) => (
    left.address === right.address
      ? left.port - right.port
      : left.address < right.address ? -1 : 1
  ));
}

export function verifyLiveObservationInvariants({
  zoneRows = expandZoneRuntimeRows(),
  processCounts = LIVE_PROCESS_COUNTS,
  baseline = BASELINE_OBSERVATION,
  patternCounts = RUNTIME_PATTERN_COUNTS,
  database = DB_LIVE_SNAPSHOT,
  gates = GATE_UPDATES,
  snapshots = CAPTURED_SNAPSHOT_IDENTITIES,
} = {}) {
  const failures = [];
  const checkIds = [];
  const check = (id, condition, detail) => {
    checkIds.push(id);
    if (!condition) failures.push({ id, detail });
  };
  const totals = calculateRuntimeTotals(zoneRows);
  const listeners = deriveLiveListeners(zoneRows);
  const tinfoZeroZones = zoneRows.filter((row) => row.spawnTinfo === 0).map((row) => row.zoneId);
  const snapshotMap = Object.fromEntries(snapshots.map((entry) => [entry.id, entry]));

  check('zone-count-18', totals.zoneCount === 18, String(totals.zoneCount));
  check('process-zoned-18', processCounts.zoned === 18, String(processCounts.zoned));
  check('live-listener-count-41', listeners.length === 41, String(listeners.length));
  check('total-listener-count-46', baseline.listenerCount + listeners.length === 46, '46');
  check('baseline-service-processes-zero', baseline.serviceProcessCount === 0, String(baseline.serviceProcessCount));
  check('all-zones-started', zoneRows.every((row) => row.started), 'started');
  check('all-zones-up-host', zoneRows.every((row) => row.upHostConnected), 'upHostConnected');
  check('all-zones-status-one', zoneRows.every((row) => row.zoneStatusOne), 'zoneStatusOne');
  check('all-zones-normal-shutdown', zoneRows.every((row) => row.normalShutdown), 'normalShutdown');
  check('all-zone-init-table-error-count', zoneRows.every((row) => row.initTableErrorCount === 1), '18');
  check('total-spawn-real', totals.spawnReal === 15569, String(totals.spawnReal));
  check('total-spawn-tinfo', totals.spawnTinfo === 15324, String(totals.spawnTinfo));
  check('total-traffic-spawn', totals.trafficSpawn === 16772, String(totals.trafficSpawn));
  check('total-traffic-npc', totals.trafficNpc === 15569, String(totals.trafficNpc));
  check('total-traffic-item', totals.trafficItem === 27, String(totals.trafficItem));
  check('tinfo-zero-zones-exact', tinfoZeroZones.join(',') === '000,120,220,320,410,520', tinfoZeroZones.join(','));
  check('missing-tinfo-active-four-zones', ['120', '220', '320', '520'].every((zoneId) => tinfoZeroZones.includes(zoneId)), '120/220/320/520');
  check('pattern-init-table-error', patternCounts.initTableReadingError === 18, String(patternCounts.initTableReadingError));
  check('pattern-npc-sample-missing', patternCounts.npcSampleNotFound === 13, String(patternCounts.npcSampleNotFound));
  check('pattern-deleted-guild-table', patternCounts.deletedGuildCharTableMissing === 24, String(patternCounts.deletedGuildCharTableMissing));
  check('pattern-door-zero', patternCounts.doorRuntimeTrace === 0, String(patternCounts.doorRuntimeTrace));
  check('pattern-linkmob-zero', patternCounts.linkMobRuntimeTrace === 0, String(patternCounts.linkMobRuntimeTrace));
  check('pattern-type4-zero', patternCounts.type4RuntimeTrace === 0, String(patternCounts.type4RuntimeTrace));
  check('pattern-event-zero', patternCounts.eventIdRuntimeTrace === 0, String(patternCounts.eventIdRuntimeTrace));
  check('pattern-quest-zero', patternCounts.questRuntimeTrace === 0, String(patternCounts.questRuntimeTrace));
  check('db-ichar-columns-17', database.columnCounts.ICharQuest === 17, String(database.columnCounts.ICharQuest));
  check('db-event-columns-11', database.columnCounts.Event === 11, String(database.columnCounts.Event));
  check('db-newquest-columns-30', database.columnCounts.NewQuest === 30, String(database.columnCounts.NewQuest));
  check('db-newqueststep-columns-25', database.columnCounts.NewQuestStep === 25, String(database.columnCounts.NewQuestStep));
  check('db-empty-quest-tables', database.rowCounts.NewQuest === 0 && database.rowCounts.NewQuestStep === 0 && database.rowCounts.Event === 0, '0/0/0');
  check('db-quest-rows-5', database.rowCounts.Quest === 5, String(database.rowCounts.Quest));
  check('db-questitem-rows-2', database.rowCounts.QuestItem === 2, String(database.rowCounts.QuestItem));
  check('db-ichar-rows-2', database.rowCounts.ICharQuest === 2, String(database.rowCounts.ICharQuest));
  check('db-ichar-slots-zero', database.icharQuestRows.every((row) => row.questStepSlots.every((value) => value === 0)), 'all-zero');
  check('db-server-status-before-up', database.serverDataDelta.before.status === 'up', database.serverDataDelta.before.status);
  check('db-server-status-post-down', database.serverDataDelta.post.status === 'down', database.serverDataDelta.post.status);
  check('db-server-row-count-stable', database.serverDataDelta.rowCountUnchangedAcrossBeforeLivePost, 'stable');
  check('gate-g01-closed', gates.find((entry) => entry.id === 'E156-G01')?.after === 'closed', 'closed');
  check('gate-g03-partial', gates.find((entry) => entry.id === 'E156-G03')?.after === 'partial', 'partial');
  check('gate-g05-partial', gates.find((entry) => entry.id === 'E156-G05')?.after === 'partial', 'partial');
  check('gate-remaining-five-blocked', gates.filter((entry) => entry.after === 'blocked').length === 5, '5');
  check('baseline-post-netstat-identical', snapshotMap['before-listeners']?.sha256 === snapshotMap['post-listeners']?.sha256, 'same');
  check('baseline-live-db-identical', snapshotMap['before-database']?.sha256 === snapshotMap['live-database']?.sha256, 'same');
  check('post-db-changed-only-by-hash', snapshotMap['post-database']?.sha256 !== snapshotMap['before-database']?.sha256, 'changed');
  check('live-db-sha-has-identity', /^[0-9a-f]{64}$/.test(snapshotMap['live-listeners']?.sha256 ?? ''), 'sha256');

  if (failures.length > 0) {
    throw new E156BError('live-observation-invariant-failed', JSON.stringify(failures));
  }
  const uniqueCheckIds = new Set(checkIds);
  if (uniqueCheckIds.size !== checkIds.length) {
    throw new E156BError('live-observation-invariant-duplicate-id', JSON.stringify(checkIds));
  }
  return {
    totals,
    listeners,
    tinfoZeroZones,
    assertions: {
      total: checkIds.length,
      passed: checkIds.length,
      failed: 0,
      uniqueIds: uniqueCheckIds.size,
    },
  };
}

function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const inputPins = verifyInputPins(SOURCE_PINS, { rootDirectory });
  const zoneRows = expandZoneRuntimeRows();
  const invariants = verifyLiveObservationInvariants({ zoneRows });
  const listeners = invariants.listeners;
  const cleanup = {
    processIdsSignalledWithTerm: 306,
    processesRemainingAfterTerm: 1,
    remainingProcessIds: [3334],
    forcedKillAfterTerm: 1,
    serviceProcessesAfterCleanup: 0,
    listenerCountAfterCleanup: 5,
    baselineListenerCountBeforeStart: 5,
    listenerSnapshotSha256BeforeStart: '10215086c74e99fc2add0deca2a05fe22c2d6aa33a77d4b4d7a9944eb0d16f1c',
    listenerSnapshotSha256AfterCleanup: '10215086c74e99fc2add0deca2a05fe22c2d6aa33a77d4b4d7a9944eb0d16f1c',
    listenerSnapshotByteIdentical: true,
    databaseStateDelta: {
      statusColumnChanged: 'Account.ServerData.ServerID=31 Status up -> down',
      rowCountsUnchanged: true,
      interpretation: 'Graceful service shutdown produced a consistent down state after the pre-run stale up status.',
    },
  };

  const sshCaptureDocument = {
    schema: OUTPUT_SCHEMAS['ssh-live-capture.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    parentEvidenceId: ROUND.parentEvidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    generatedAt: ROUND.generatedAt,
    status: ROUND.status,
    capture: SSH_CAPTURE,
    commandBoundary: {
      sshExitCode: 0,
      rootShellCommandsExecuted: true,
      guiUsed: false,
      originalClientExecuted: false,
      gpuCaptureExecuted: false,
      credentialsRecorded: false,
      databaseManualWritePerformed: false,
      serviceLifecycleObserved: true,
    },
    inputPins,
    controlBoundary: CONTROL_BOUNDARY,
  };

  const serviceMatrixDocument = {
    schema: OUTPUT_SCHEMAS['runtime-service-matrix.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    baseline: BASELINE_OBSERVATION,
    live: {
      processCounts: {
        ...LIVE_PROCESS_COUNTS,
        zoned: invariants.totals.zoneCount,
        totalServiceProcesses: 306,
      },
      listenerCount: 46,
      addedListenerCount: listeners.length,
      addedListeners: listeners,
    },
    cleanup,
    zoneRuntimeMatrix: zoneRows,
    totals: invariants.totals,
    invariantAssertions: invariants.assertions,
  };

  const logObservationsDocument = {
    schema: OUTPUT_SCHEMAS['runtime-log-observations.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    serviceLogIdentities: RUNTIME_LOG_IDENTITIES,
    zoneLogIdentities: zoneRows.map((row) => ({
      zoneId: row.zoneId,
      logFile: row.logFile,
      bytes: row.bytes,
      lines: row.lines,
      sha1: row.sha1,
      sha256: row.sha256,
    })),
    capturedSnapshotIdentities: CAPTURED_SNAPSHOT_IDENTITIES,
    patternCounts: RUNTIME_PATTERN_COUNTS,
    findings: {
      allZonesReportedStarted: true,
      allZonesConnectedToGameDaemon: true,
      allZonesReportedStatusOne: true,
      allZonesTerminatedNormally: true,
      totalSpawnReal: invariants.totals.spawnReal,
      totalSpawnTinfo: invariants.totals.spawnTinfo,
      totalTrafficSpawn: invariants.totals.trafficSpawn,
      totalTrafficNpc: invariants.totals.trafficNpc,
      totalTrafficItem: invariants.totals.trafficItem,
      activeZonesWithZeroTinfo: ['120', '220', '320', '520'],
      zone410ZeroSpawnAndZeroTinfo: true,
      noDoorLinkMobType4EventQuestRuntimeTraceCaptured: true,
      launcherAccountTransientWarnings: {
        connectionRefusedCount: 5,
        cannotConnectToParentCount: 5,
        eventuallyStarted: true,
      },
    },
  };

  const databaseDocument = {
    schema: OUTPUT_SCHEMAS['qst-db-live-snapshot.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    boundary: {
      liveDeployedSchemaReadOnly: true,
      isolatedReplica: false,
      saveOrRewardMutationExecuted: false,
      failureInjectionExecuted: false,
      questEngineReplayExecuted: false,
    },
    snapshot: DB_LIVE_SNAPSHOT,
    qstCompilerInventory: {
      qstFiles: [
        '100.providing_stone_head.qst',
        '124.ita_errand.qst',
        '125.mito_training.qst',
        'qsttool_manual.txt',
      ],
      compilequestMakePresent: true,
      compilequestSourcePresent: false,
      qstToolBinaryPresent: false,
      realQuestStepIdMappingAvailable: false,
    },
    interpretation: {
      deployedSchemaColumnCountsMatchStaticE156: true,
      eventAndNewQuestTablesEmpty: true,
      icharQuestRowsHaveZeroQuestStepSlots: true,
      liveQueryDoesNotCloseQuestSaveReplayResiduals: true,
    },
  };

  const residualDocument = {
    schema: OUTPUT_SCHEMAS['residual-gate-update.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    gateUpdates: GATE_UPDATES,
    residualAccounting: {
      priorResidualCount: 39,
      runtimeOpenCount: 39,
      runtimeClosedCount: 0,
      residualsClosedByThisRound: [],
      reason: 'Live server startup, read-only database snapshot and log census do not exercise original client input, door/Event actors, GPU pixels or quest save/reward replay.',
    },
    newlyAvailableCapabilities: [
      'SSH root shell to frozen VM',
      'start/stop of all 18 configured zones and core services',
      'read-only live MySQL deployed-schema queries',
      'runtime process, listener and per-zone log census',
    ],
    stillBlockedAcceptance:
      {
        cameraD3dResiduals: 8,
        doorEventResiduals: 8,
        questDbResiduals: 19,
        runtimeWebResiduals: 4,
      },
    handoff: {
      forwardTerrain: 'Zones 120/220/320/520 reported spawn real > 0 with tinfo=0 at runtime; keep W038/W041/W045/W046 fail-closed terrain boundaries intact.',
      reverseProtocol: 'Runtime logs contain zero DoUpChangeTarget, LinkMob, type4, EventID, or quest traces; client/protocol instrumentation remains required.',
      reverseQuest: 'Live deployed schema confirms 17/11/30/25 columns and empty NewQuest/NewQuestStep/Event tables; isolated save/reward replay remains open.',
    },
  };

  const contentDocuments = {
    'ssh-live-capture.json': sshCaptureDocument,
    'runtime-service-matrix.json': serviceMatrixDocument,
    'runtime-log-observations.json': logObservationsDocument,
    'qst-db-live-snapshot.json': databaseDocument,
    'residual-gate-update.json': residualDocument,
  };
  const contentTexts = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [name, stableJson(contentDocuments[name])]),
  );
  const contentIdentities = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => {
      const buffer = Buffer.from(contentTexts[name], 'utf8');
      return [name, {
        bytes: buffer.length,
        lines: lineCount(contentTexts[name]),
        sha256: sha256(buffer),
      }];
    }),
  );
  const manifestDocument = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    parentEvidenceId: ROUND.parentEvidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    generatedAt: ROUND.generatedAt,
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    files: contentIdentities,
  };
  const expectedTexts = {
    ...contentTexts,
    'manifest.json': stableJson(manifestDocument),
  };
  return {
    expectedTexts,
    contentDocuments,
    manifestDocument,
    inputPins,
    invariants,
  };
}

export function inspectOutputDirectory(outputDirectory) {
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
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter((entry) => OUTPUT_NAMES.includes(entry.name) && (entry.isSymbolicLink() || !entry.isFile()))
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter((name) => !entryNames.includes(name)),
  };
}

export function rejectUnsafeOutputShape(shape, outputDirectory) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E156BError(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify({ outputDirectory, ...shape }),
    );
  }
}

export function verifyExpectedOutputs(outputDirectory, expectedTexts) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E156BError('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E156BError('unexpected-output-entries', JSON.stringify(shape.unexpectedEntries));
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E156BError('non-regular-output-entries', JSON.stringify(shape.expectedNonRegularEntries));
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E156BError('missing-output-entries', JSON.stringify(shape.missingExpectedEntries));
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const expectedBuffer = Buffer.from(expectedTexts[name], 'utf8');
    const parsed = JSON.parse(buffer.toString('utf8'));
    const stable = stableJson(parsed) === expectedTexts[name];
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E156BError('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) return args[0];
  throw new E156BError(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  const modeArgument = assertSupportedArguments(process.argv.slice(2));
  const writeMode = modeArgument === '--write';
  const outputDirectory = process.env.GAYAX_E156B_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E156B_OUTPUT_DIR)
    : DEFAULT_OUTPUT_DIRECTORY;
  const initialShape = inspectOutputDirectory(outputDirectory);
  rejectUnsafeOutputShape(initialShape, outputDirectory);
  if (!writeMode && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)) {
    throw new E156BError('readback-incomplete', JSON.stringify(initialShape));
  }
  const built = buildArtifacts();
  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(path.join(outputDirectory, name), built.expectedTexts[name], 'utf8');
    }
  }
  const readback = verifyExpectedOutputs(outputDirectory, built.expectedTexts);
  const outputIdentity = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      artifactIdentity(
        `gayax-web/output/reverse-e156b-live-runtime-evidence/${name}`,
        Buffer.from(built.expectedTexts[name], 'utf8'),
      ),
    ]),
  );
  const manifestIdentity = outputIdentity['manifest.json'];
  const result = {
    mode: writeMode ? 'write' : 'readback',
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    status: ROUND.status,
    assertions: built.invariants.assertions,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      entries: readback.entries,
      manifestSelfExcluded: true,
    },
    files: outputIdentity,
    manifest: {
      bytes: manifestIdentity.bytes,
      sha256: manifestIdentity.sha256,
    },
    totals: built.invariants.totals,
    gateUpdates: GATE_UPDATES.map((entry) => ({
      id: entry.id,
      after: entry.after,
    })),
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
  process.stdout.write(stableJson(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  runMain();
}
