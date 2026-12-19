import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(moduleDirectory, '..');

export const RF_W049_REPO_ROOT = path.resolve(webRoot, '..');
export const RF_W049_WORK_ITEM = 'RF-W049';
export const RF_W049_ISSUE = '#147';
export const RF_W049_ISSUE_NUMBER = 147;
export const RF_W049_ISSUE_STATUS = 'tracked-by-github-issue';
export const RF_W049_ISSUE_BACKFILL_NOTE =
  'root 已创建并绑定 GitHub Issue #147；合同、QA 与报告只记录该编号。';
export const RF_W049_ROUND = 138;
export const RF_W049_DATE = '2026-12-19';
export const RF_W049_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W049_WORK_RECORD_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-138-RF-W049-17ActiveZone接地与地图证据对齐QA合同.md';
export const RF_W049_CONTRACT_SCHEMA =
  'gayax-rf-w049-active-zone-grounding-contract-v1';
export const RF_W049_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w049-active-zone-grounding-residual-register-v1';
export const RF_W049_STATUS =
  'static-frozen-evidence-recomputed-runtime-open';

export const RF_W049_ACTIVE_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W049_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W049_INTERIOR_ZONE_IDS = Object.freeze([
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
export const RF_W049_CANONICAL_SCENE_IDS = Object.freeze([
  '120',
  '121',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '520',
]);
export const RF_W049_ALIAS_MAP = Object.freeze({
  122: '222',
  322: '222',
});
export const RF_W049_SHADOW_ZONE_IDS = Object.freeze(['420']);
export const RF_W049_SERVER_TERRAIN_PRESENT_IDS = Object.freeze([
  '121',
  '122',
  '131',
  '199',
  '221',
  '222',
  '299',
  '321',
  '322',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W049_SERVER_TERRAIN_MISSING_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);
export const RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS = Object.freeze([
  '220',
  '320',
]);
export const RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS = Object.freeze(['410']);
export const RF_W049_W037_COVERED_ZONE_IDS = Object.freeze([
  '299',
  '410',
  '499',
  '599',
]);
export const RF_W049_W037_UNCOVERED_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '399',
  '520',
]);
export const RF_W049_STARTER_VILLAGES = Object.freeze([
  Object.freeze({
    id: 'gerania-图本萨',
    startZoneId: '199',
    zoneName: '北海之国',
  }),
  Object.freeze({
    id: 'esfargo-维奥瓦',
    startZoneId: '299',
    zoneName: '辽野之国',
  }),
  Object.freeze({
    id: 'elrunie-兰蒂',
    startZoneId: '399',
    zoneName: '日出之国',
  }),
]);
export const RF_W049_EXPECTED_ROUTE_PATHS = Object.freeze({
  120: Object.freeze(['199', '120']),
  121: Object.freeze(['199', '121']),
  122: Object.freeze(['199', '122']),
  131: Object.freeze(['199', '121', '131']),
  199: Object.freeze(['199']),
  220: Object.freeze(['299', '220']),
  221: Object.freeze(['299', '221']),
  222: Object.freeze(['299', '222']),
  299: Object.freeze(['299']),
  320: Object.freeze(['399', '320']),
  321: Object.freeze(['399', '321']),
  322: Object.freeze(['399', '322']),
  399: Object.freeze(['399']),
  410: Object.freeze(['199', '499', '410']),
  499: Object.freeze(['199', '499']),
  520: Object.freeze(['199', '599', '520']),
  599: Object.freeze(['199', '599']),
});
export const RF_W049_TICKET_REQUIRED_ZONE_IDS = Object.freeze([
  '520',
  '599',
]);

export const RF_W049_FROZEN_INPUT_COUNT = 30;
export const RF_W049_FROZEN_INPUT_BYTES = 101_486_381;
export const RF_W049_FROZEN_INPUT_AGGREGATE_SHA256 =
  'd0fd7f3b098d6e92f975e3f7e429b44381c15a66f8196e60d6dc7527f94c61bc';

export const RF_W049_SOURCE_EVIDENCE_IDS = Object.freeze([
  'E144',
  'E147',
  'E148',
  'RF-W028',
  'RF-W036',
  'RF-W037',
  'RF-W038',
]);

export const RF_W049_SEMANTIC_BRIDGE_LABELS = Object.freeze({
  deck: null,
  pier: null,
  approachSlab: null,
  status: 'open-not-inferred-from-name-or-ancestor-tokens',
});

const MODEL_PINS = Object.freeze({
  120: Object.freeze({
    bytes: 1_336_870,
    sha256:
      '25a36ec5a279691afeb8020df4e642926bc51f04f983e9b06a5934845589d0e2',
  }),
  121: Object.freeze({
    bytes: 23_272_428,
    sha256:
      'e7eecba461265cc0a4b8b386781d277c98aa05576367b73d83c272d7dc54261f',
  }),
  131: Object.freeze({
    bytes: 47_352_019,
    sha256:
      'a1a41e1aa805bbc9208646915e42dfcd21206fc425504c1eb58b32467fc2bb31',
  }),
  220: Object.freeze({
    bytes: 7_859_849,
    sha256:
      '60184a68541a186bec6ec25d459c28db551bdc93db153f39a9b2015d27dc6654',
  }),
  221: Object.freeze({
    bytes: 5_738_852,
    sha256:
      '913c259344b9e465a7f97236d28928efe16ccd2f47bc2524e9d7221485a9e3c3',
  }),
  222: Object.freeze({
    bytes: 1_175_002,
    sha256:
      '937814d9bb88cb7097815c99ddddecdc107fee68d13aa930bff343d24c1179d1',
  }),
  320: Object.freeze({
    bytes: 3_905_268,
    sha256:
      '8a61545e639446f61ebeaea1f3615d6d3ccda910a823d12b74aabae744979f2d',
  }),
  321: Object.freeze({
    bytes: 7_634_090,
    sha256:
      '48792b5dd5cc16b27e82821e98609764c701ebd9ad979ebed08fc68359efc6cc',
  }),
  520: Object.freeze({
    bytes: 1_407_163,
    sha256:
      '7f905ac0b57294eb0a18ef0844a6787c8e29862b424b1d95882ee74354289f87',
  }),
});

const TOB_PINS = Object.freeze({
  120: Object.freeze({
    bytes: 13_952,
    sha256:
      'a626afd891882addd99059770516b002eac1273d6a2cdfc9bcad886bfbddc534',
  }),
  121: Object.freeze({
    bytes: 6_528,
    sha256:
      '55be8a6f63adf40f89bb87ae392d220f84d16296e4ac9e8a4cfdd6b99c2e1a4d',
  }),
  131: Object.freeze({
    bytes: 1_696,
    sha256:
      '6e9a177a6f0baccc980305e70c4592b808422605e98b701bb35a1d6fd99f393c',
  }),
  220: Object.freeze({
    bytes: 3_328,
    sha256:
      '393f449515169da85dcfc96d1cfd6a3915b172d911a3b0416b226f27707aecb6',
  }),
  221: Object.freeze({
    bytes: 4_064,
    sha256:
      'e4479673ef5c26f557006599a49db92266bc9de6e62bd48f3f12500fe7addcae',
  }),
  222: Object.freeze({
    bytes: 96,
    sha256:
      'ab5517e6c4209ac967f580917e91ddb4809614bcbe7c1a08fc8f4db2312e600d',
  }),
  320: Object.freeze({
    bytes: 864,
    sha256:
      '17af691a2c5b83ab887396e879e77f42ac1ac2791db5d6509518005327ca025b',
  }),
  321: Object.freeze({
    bytes: 6_944,
    sha256:
      '7a5ee400fe45ee5b626ffe74f7b4707218161701d7e9a03866d90d38af77f27b',
  }),
  520: Object.freeze({
    bytes: 384,
    sha256:
      'b36374d2af0445d2aef431dcaa9c2e1077710d4f886a59c0f3e657e9867b5e88',
  }),
});

function frozenFile(group, role, logicalPath, format, bytes, sha256) {
  return Object.freeze({
    group,
    role,
    logicalPath,
    format,
    bytes,
    sha256,
  });
}

const evidenceFrozenFiles = Object.freeze([
  frozenFile(
    'E144',
    'active-interior-coverage-matrix',
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/active-interior-coverage-matrix.json',
    'json',
    93_753,
    '81c859cf4d526f69f49aed8010884badf29323eb54dc17db1010888f8936d30d',
  ),
  frozenFile(
    'E144',
    'grounding-candidate-matrix',
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/grounding-candidate-matrix.json',
    'json',
    171_893,
    'dd70c8dd042df6071906992f55b4ef3ae5102a300939e965b834a82282de1074',
  ),
  frozenFile(
    'E147',
    'scene-graph-transform-matrix',
    'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/scene-graph-transform-matrix.json',
    'json',
    113_770,
    '27c68cda2a665b0bba9722d7696c45025e2a678d514017d404746d3722b7eb14',
  ),
  frozenFile(
    'E147',
    'terrain-recovery-matrix',
    'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/terrain-recovery-matrix.json',
    'json',
    91_188,
    '4d8ba742d63b78c8206f6332f03166dd3e84b48cb56783aa58c2f1674278ded2',
  ),
  frozenFile(
    'E148',
    'original-transform-elevation-contract',
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/original-transform-elevation-contract.json',
    'json',
    101_389,
    '3ae67cd62afd18e7037e7386071024e396209659e4d7de79dbbc405c2ecfa1e5',
  ),
  frozenFile(
    'E148',
    'bridge-semantics-matrix',
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/bridge-semantics-matrix.json',
    'json',
    226_189,
    '243af62728cd1a58d781c25026e8c00d84d8bbdfb59bf3adf9cfc0f80662f825',
  ),
  frozenFile(
    'RF-W028',
    '17-zone-fixed-camera-report',
    'gayax-web/output/rf-w028-17-zone-fixed-cameras/report.json',
    'json',
    367_589,
    '91737da4607c30670ec2a469f1e738bd387159bd245d9060350b2d05d7b689a3',
  ),
  frozenFile(
    'RF-W036',
    'active-zone-grounding-matrix',
    'gayax-web/output/rf-w036-scene-grounding-alignment/active-zone-matrix.json',
    'json',
    24_621,
    '852209d1d0c1a8290aaef1b9a5149defff58c84be6992ff5f23d87e7aa4396bd',
  ),
  frozenFile(
    'RF-W036',
    'scene-grounding-report',
    'gayax-web/output/rf-w036-scene-grounding-alignment/report.json',
    'json',
    136_361,
    '63c099faf329b8ec5b28b911fda02a975f7780ab68c59d445f8dcafdd2528669',
  ),
  frozenFile(
    'RF-W037',
    'water-runtime-material-placement-report',
    'gayax-web/output/rf-w037-water-runtime-material-placement/report.json',
    'json',
    107_804,
    '1d5b71153877b6eea0ba342bd8b090623e58b66b2f8969299ea56d86b4590927',
  ),
  frozenFile(
    'RF-W038',
    'base-only-code2-authority-matrix',
    'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
    'json',
    101_140,
    'fa754ea445b52710443f8b35a9377cdfb37fe371d1227bb178e4fcc1e7801c2a',
  ),
]);

const terrainFrozenFiles = Object.freeze([
  frozenFile(
    'TERRAIN',
    'server-zoned-terrain-metadata',
    'gayax-web/imports/gayax-terrain.json',
    'json',
    231_287,
    '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  ),
]);

const modelFrozenFiles = Object.freeze(
  RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => frozenFile(
    'MODEL',
    `canonical-scene-z${zoneId}-model`,
    `gayax-web/imports/gayax-etc-zones/models/z${zoneId}.json`,
    'model-json',
    MODEL_PINS[zoneId].bytes,
    MODEL_PINS[zoneId].sha256,
  )),
);

const tobFrozenFiles = Object.freeze(
  RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => frozenFile(
    'TOB',
    `canonical-scene-z${zoneId}-tob`,
    `gayax-web/imports/gayax-client/map/tob/z${zoneId}.tob`,
    'tob',
    TOB_PINS[zoneId].bytes,
    TOB_PINS[zoneId].sha256,
  )),
);

export const RF_W049_FROZEN_INPUTS = Object.freeze([
  ...evidenceFrozenFiles,
  ...terrainFrozenFiles,
  ...modelFrozenFiles,
  ...tobFrozenFiles,
].sort((left, right) => left.logicalPath.localeCompare(right.logicalPath)));

export const RF_W049_FROZEN_INPUT_GROUPS = Object.freeze(
  RF_W049_SOURCE_EVIDENCE_IDS
    .map((id) => id)
    .concat(['TERRAIN', 'MODEL', 'TOB'])
    .map((id) => Object.freeze({
      id,
      files: Object.freeze(
        RF_W049_FROZEN_INPUTS.filter((entry) => entry.group === id),
      ),
    })),
);

export const RF_W049_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W049-R01',
    code: 'runtime-and-original-parity-open',
    severity: 'high',
    area: 'fresh-browser-original-runtime-and-1to1-proof',
    summary:
      '本轮只复算冻结证据与原始模型/TOB/地形元数据；没有新浏览器、原版客户端运行态或整体 1:1 证明。',
    closureRequirement:
      '取得新鲜运行态捕获或原版运行证据，并按 zone 与路线逐项对照后，才能提升 runtime/originalParity 声明。',
  }),
  Object.freeze({
    id: 'RF-W049-R02',
    code: 'server-terrain-missing-four-zones',
    severity: 'blocker',
    area: 'terrain-authority-120-220-320-520',
    summary:
      'Zone 120/220/320/520 缺权威 server terrain；220/320 仅 height-only 可恢复，仍不得提升为 terrainAvailable。',
    closureRequirement:
      '恢复或独立证明四区权威地形与 tinfo 后，才能计算数值接地偏差；此前保持 terrain=null 与 fallbackZeroApplied=false。',
  }),
  Object.freeze({
    id: 'RF-W049-R03',
    code: 'outdoor-grounding-policy-mismatch-open',
    severity: 'high',
    area: 'outdoor-4558-grounding-candidates',
    summary:
      '六个 outdoor 区有 4558 条接地 mismatch 候选（3675 terrain-anchored + 883 source-elevation），未施加运行态修正或资产位移。',
    closureRequirement:
      '逐资产完成原版 matrix/pivot/三角接触/碰撞与可见缺陷仲裁并取得明确授权后，才可改变默认策略。',
  }),
  Object.freeze({
    id: 'RF-W049-R04',
    code: 'bridge-semantics-and-collision-authority-open',
    severity: 'high',
    area: 'bridge-semantics-and-collision',
    summary:
      '52 个 bridge 候选仅按名称规则归类；deck/pier/approachSlab 全为 null，E147 展示变换与 E148 碰撞模板均非运行态权威。',
    closureRequirement:
      '以原版资产语义或运行态证据确认结构子部件与权威阻挡语义，禁止从名称或祖先 token 推断。',
  }),
  Object.freeze({
    id: 'RF-W049-R05',
    code: 'interior-screening-and-npc-patrol-runtime-open',
    severity: 'high',
    area: 'interior-footprint-npc-patrol',
    summary:
      'Active Interior 有 2760 个 AABB overlap 候选、10 个 overflow；NPC over10=17、floating=20、embedded=1，patrol over10=1，均未完成三角/运行态仲裁。',
    closureRequirement:
      '完成逐对三角相交、碰撞通道与 NPC/巡逻原版运行态语义闭环；AABB 筛查不得写成碰撞或可见穿模。',
  }),
  Object.freeze({
    id: 'RF-W049-R06',
    code: 'water-scope-and-runtime-open',
    severity: 'medium',
    area: 'water-coverage-and-runtime',
    summary:
      'W037 仅覆盖 299/410/499/599；其余 13 个 active zone 为 manifest-only 或 not-applicable，且 realtime/collision/swim/server water 仍为 false。',
    closureRequirement:
      '补齐未覆盖区的原始水体证据并完成运行态水体、碰撞、游泳与服务器实体合同；固定帧不等同原版 1:1。',
  }),
  Object.freeze({
    id: 'RF-W049-R07',
    code: 'route-fixed-frame-not-original-pixel-parity',
    severity: 'medium',
    area: 'routes-and-fixed-camera-parity',
    summary:
      'W028 17/17 路线是当前 Web 固定机位基线；跨会话有 2487 个像素差且 PNG 不逐字节一致，不构成原版同机位 1:1。',
    closureRequirement:
      '以原版同机位像素或等价运行态证据校验 17 条路线、18 条图和 3 个新手村起点后，再关闭像素/呈现差异。',
  }),
  Object.freeze({
    id: 'RF-W049-R08',
    code: 'e148-detailed-delta-matrix-outside-frozen-slice',
    severity: 'low',
    area: 'e148-11775-delta-rows-recomputation-scope',
    summary:
      'E148 的 11775 条逐项 terrain delta 位于 mismatch-step-mapping-matrix.json，不在 RF-W049 的 30 文件冻结范围内，本轮未独立复算。',
    closureRequirement:
      '若需把 11775 条 delta 纳入 QA，应另行固定该矩阵字节与哈希后扩展合同，不得以摘要值冒充复算。',
  }),
]);

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sortStable(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => sortStable(entry));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map((key) => [key, sortStable(value[key])]),
    );
  }
  return value;
}

export function stableJson(value) {
  return `${JSON.stringify(sortStable(value), null, 2)}\n`;
}

function fail(message) {
  throw new Error(`RF-W049: ${message}`);
}

function requireCondition(condition, message) {
  if (!condition) fail(message);
}

function requireEqual(actual, expected, label) {
  if (!Object.is(actual, expected)) {
    fail(`${label} 期望 ${String(expected)}，实际 ${String(actual)}`);
  }
}

function requireDeepEqual(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    fail(`${label} 与冻结期望不一致`);
  }
}

function requireObject(value, label) {
  requireCondition(
    value !== null && typeof value === 'object' && !Array.isArray(value),
    `${label} 必须是对象`,
  );
  return value;
}

function requireArray(value, label) {
  requireCondition(Array.isArray(value), `${label} 必须是数组`);
  return value;
}

function clone(value) {
  return structuredClone(value);
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function sumRecordValues(record) {
  return sum(Object.values(requireObject(record, '计数对象')).map(
    (value) => {
      requireCondition(
        typeof value === 'number' && Number.isFinite(value),
        '计数对象值必须是有限数字',
      );
      return value;
    },
  ));
}

function mapByZone(rows, label) {
  const map = new Map();
  for (const row of requireArray(rows, label)) {
    requireObject(row, label);
    const zoneId = String(row.zoneId);
    requireCondition(zoneId.length > 0, `${label} 缺 zoneId`);
    requireCondition(!map.has(zoneId), `${label} 重复 zoneId ${zoneId}`);
    map.set(zoneId, row);
  }
  return map;
}

function normalizeManifestIdentity(entry) {
  return {
    group: entry.group,
    role: entry.role,
    logicalPath: entry.logicalPath,
    format: entry.format,
    bytes: entry.bytes,
    sha256: entry.sha256,
  };
}

export function computeRf049InputAggregate(entries) {
  const ordered = [...entries].sort(
    (left, right) => left.logicalPath.localeCompare(right.logicalPath),
  );
  const manifestText = ordered
    .map((entry) => (
      `${entry.sha256}  ${entry.bytes}  ${entry.logicalPath}\n`
    ))
    .join('');
  return {
    exactFileCount: ordered.length,
    aggregateBytes: sum(ordered.map((entry) => entry.bytes)),
    aggregateManifestSha256: sha256(Buffer.from(manifestText, 'utf8')),
    manifestRule: 'sorted by logicalPath; line = sha256 + two spaces + bytes + two spaces + logicalPath + LF',
  };
}

export function verifyRf049FrozenFiles({
  repoRoot = RF_W049_REPO_ROOT,
  pins = RF_W049_FROZEN_INPUTS,
  lstatSync = fs.lstatSync,
  readFileSync = fs.readFileSync,
} = {}) {
  requireArray(pins, '冻结输入 pins');
  const identities = [];
  const buffers = new Map();
  const ordered = [...pins].sort(
    (left, right) => left.logicalPath.localeCompare(right.logicalPath),
  );
  for (const pin of ordered) {
    requireObject(pin, '冻结输入 pin');
    requireCondition(
      typeof pin.logicalPath === 'string' && pin.logicalPath.length > 0,
      '冻结输入缺 logicalPath',
    );
    const absolutePath = path.join(
      repoRoot,
      ...pin.logicalPath.split('/'),
    );
    let stat;
    try {
      stat = lstatSync(absolutePath);
    } catch (error) {
      fail(`冻结输入不可读 ${pin.logicalPath}: ${error?.code ?? error}`);
    }
    requireCondition(
      stat.isFile() && !stat.isSymbolicLink(),
      `冻结输入不是普通文件 ${pin.logicalPath}`,
    );
    const buffer = readFileSync(absolutePath);
    requireCondition(
      Buffer.isBuffer(buffer),
      `冻结输入读取结果不是 Buffer ${pin.logicalPath}`,
    );
    requireEqual(
      buffer.length,
      pin.bytes,
      `${pin.logicalPath} bytes`,
    );
    requireEqual(
      sha256(buffer),
      pin.sha256,
      `${pin.logicalPath} sha256`,
    );
    requireCondition(
      !buffers.has(pin.logicalPath),
      `冻结输入重复 logicalPath ${pin.logicalPath}`,
    );
    buffers.set(pin.logicalPath, buffer);
    identities.push(normalizeManifestIdentity({ ...pin }));
  }
  const aggregate = computeRf049InputAggregate(identities);
  requireEqual(
    aggregate.exactFileCount,
    RF_W049_FROZEN_INPUT_COUNT,
    '冻结输入 exactFileCount',
  );
  requireEqual(
    aggregate.aggregateBytes,
    RF_W049_FROZEN_INPUT_BYTES,
    '冻结输入 aggregateBytes',
  );
  requireEqual(
    aggregate.aggregateManifestSha256,
    RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
    '冻结输入 aggregateManifestSha256',
  );
  return {
    exactFileCount: aggregate.exactFileCount,
    aggregateBytes: aggregate.aggregateBytes,
    aggregateManifestSha256: aggregate.aggregateManifestSha256,
    manifestRule: aggregate.manifestRule,
    identities,
    buffers,
  };
}

function parseJsonBuffer(buffer, label) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    fail(`${label} JSON 解析失败: ${error.message}`);
  }
}

const BRIDGE_TOKEN_PATTERN =
  /bridge|titanbridge|viaduct|aqueduct|trestle|桥/iu;

function collectBridgeTokenMatches(model) {
  const matches = [];
  const seen = new Set();
  function scan(value, pointer) {
    if (typeof value === 'string') {
      if (BRIDGE_TOKEN_PATTERN.test(value)) {
        const key = `${pointer}\u0000${value}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({ pointer, value });
        }
      }
      return;
    }
    if (!Array.isArray(value)) return;
    value.forEach((entry, index) => scan(entry, `${pointer}[${index}]`));
  }
  scan([
    model.label,
    model.assetId,
    model.zoneId,
    model.source?.entryName,
    model.source?.fileName,
    model.source?.sourceTextureFiles,
    model.source?.extraObservedBlockTypes,
    model.source?.parsedExtraBlockTypes,
    model.textures?.map((entry) => entry.fileName),
    model.materials?.map((entry) => entry.name),
  ], 'model.metadata');
  model.lods?.forEach((lod, lodIndex) => {
    lod.primitives?.forEach((primitive, primitiveIndex) => {
      scan([
        primitive.group,
        primitive.sourceGroup,
        primitive.name,
        primitive.shapeName,
        primitive.textureId,
        primitive.material?.name,
        primitive.texture?.fileName,
      ], `model.lods[${lodIndex}].primitives[${primitiveIndex}]`);
    });
  });
  return matches;
}

export function recomputeModelDocument({
  zoneId,
  logicalPath,
  bytes,
  sha256: digest,
  buffer,
}) {
  const model = requireObject(
    parseJsonBuffer(buffer, logicalPath),
    logicalPath,
  );
  requireEqual(String(model.zoneId), zoneId, `${logicalPath} zoneId`);
  const lods = requireArray(model.lods, `${logicalPath}.lods`);
  const usedTextures = new Set();
  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  for (const lod of lods) {
    for (const primitive of requireArray(
      lod.primitives,
      `${logicalPath}.lod.primitives`,
    )) {
      primitiveCount += 1;
      vertexCount += primitive.vertexCount;
      triangleCount += primitive.triangleCount;
      const textureName =
        primitive.texture?.fileName ?? primitive.textureId ?? null;
      if (textureName) usedTextures.add(String(textureName));
    }
  }
  const sourceTextureFiles = [
    ...new Set(
      requireArray(
        model.source?.sourceTextureFiles ?? [],
        `${logicalPath}.source.sourceTextureFiles`,
      ).map(String),
    ),
  ];
  const runtimeTextureCount = requireArray(
    model.textures ?? [],
    `${logicalPath}.textures`,
  ).length;
  const summary = requireObject(
    model.summary,
    `${logicalPath}.summary`,
  );
  requireEqual(
    primitiveCount,
    summary.primitiveCount,
    `${logicalPath} primitiveCount`,
  );
  requireEqual(
    vertexCount,
    summary.vertexCount,
    `${logicalPath} vertexCount`,
  );
  requireEqual(
    triangleCount,
    summary.triangleCount,
    `${logicalPath} triangleCount`,
  );
  requireEqual(
    usedTextures.size,
    summary.usedTextureCount,
    `${logicalPath} usedTextureCount`,
  );
  requireEqual(
    sourceTextureFiles.length,
    summary.referencedSourceTextureCount,
    `${logicalPath} referencedSourceTextureCount`,
  );
  requireEqual(
    runtimeTextureCount,
    sourceTextureFiles.length,
    `${logicalPath} runtimeTextureCount`,
  );
  const bridgeTokenMatches = collectBridgeTokenMatches(model);
  return {
    zoneId,
    logicalPath,
    bytes,
    sha256: digest,
    label: model.label ?? null,
    lodCount: lods.length,
    primitiveCount,
    vertexCount,
    triangleCount,
    referencedSourceTextureCount: sourceTextureFiles.length,
    usedTextureCount: usedTextures.size,
    runtimeTextureCount,
    sourceShapeCount: summary.sourceShapeCount,
    skippedShapeCount: summary.skippedShapeCount,
    sourceTextureFiles,
    bridgeTokenMatchCount: bridgeTokenMatches.length,
    bridgeTokenMatches: bridgeTokenMatches.slice(0, 20),
  };
}

export function recomputeTobDocument({
  zoneId,
  logicalPath,
  bytes,
  sha256: digest,
  buffer,
}) {
  requireCondition(
    buffer.length % 32 === 0,
    `${logicalPath} 长度不能被 32 整除`,
  );
  requireEqual(buffer.length, bytes, `${logicalPath} TOB bytes`);
  const knownTypes = new Set([0, 1, 2, 3, 4, 6, 7]);
  const typeCounts = {};
  const knownLayoutTypeCounts = {};
  const invalidRecords = [];
  let knownLayoutRecordCount = 0;
  let validInBoundsRecordCount = 0;
  let invalidCoordinateRecordCount = 0;
  let unknownTypeRecordCount = 0;
  let type4RecordCount = 0;
  const allRecordCount = buffer.length / 32;
  for (let recordIndex = 0; recordIndex < allRecordCount; recordIndex += 1) {
    const offset = recordIndex * 32;
    const type = buffer.readUInt32LE(offset);
    const id = buffer.readUInt16LE(offset + 4);
    const flags = buffer.readUInt16LE(offset + 6);
    const typeKey = String(type);
    typeCounts[typeKey] = (typeCounts[typeKey] ?? 0) + 1;
    if (type === 4) type4RecordCount += 1;
    if (!knownTypes.has(type)) {
      unknownTypeRecordCount += 1;
      continue;
    }
    knownLayoutRecordCount += 1;
    knownLayoutTypeCounts[typeKey] =
      (knownLayoutTypeCounts[typeKey] ?? 0) + 1;
    const fields = {
      clientWorldX: buffer.readFloatLE(offset + 8),
      clientWorldY: buffer.readFloatLE(offset + 12),
      elevation: buffer.readFloatLE(offset + 16),
      transformA: buffer.readFloatLE(offset + 20),
      transformB: buffer.readFloatLE(offset + 24),
      boundExtent: buffer.readFloatLE(offset + 28),
    };
    const validCoordinate =
      Number.isFinite(fields.clientWorldX)
      && Number.isFinite(fields.clientWorldY)
      && Math.abs(fields.clientWorldX) < 2_000_000
      && Math.abs(fields.clientWorldY) < 2_000_000;
    if (validCoordinate) {
      validInBoundsRecordCount += 1;
    } else {
      invalidCoordinateRecordCount += 1;
      invalidRecords.push({
        zoneId,
        recordIndex,
        offset,
        type,
        id,
        flags,
        ...fields,
        validCoordinate: false,
        rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
      });
    }
  }
  requireEqual(
    knownLayoutRecordCount + unknownTypeRecordCount,
    allRecordCount,
    `${logicalPath} known+unknown`,
  );
  requireEqual(
    validInBoundsRecordCount + invalidCoordinateRecordCount,
    knownLayoutRecordCount,
    `${logicalPath} valid+invalid`,
  );
  return {
    zoneId,
    logicalPath,
    bytes,
    sha256: digest,
    recordBytes: 32,
    knownTypeIds: [0, 1, 2, 3, 4, 6, 7],
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2000000',
    allRecordCount,
    knownLayoutRecordCount,
    validInBoundsRecordCount,
    invalidCoordinateRecordCount,
    unknownTypeRecordCount,
    type4RecordCount,
    typeCounts,
    knownLayoutTypeCounts,
    invalidRecords,
  };
}

function recomputeTerrainMetadataDocument({
  logicalPath,
  bytes,
  sha256: digest,
  buffer,
}) {
  const metadata = requireObject(
    parseJsonBuffer(buffer, logicalPath),
    logicalPath,
  );
  const zones = requireArray(metadata.zones, `${logicalPath}.zones`);
  const activeSet = new Set(RF_W049_ACTIVE_ZONE_IDS);
  const activeZones = zones
    .filter((entry) => activeSet.has(String(entry.id)))
    .map((entry) => ({
      id: String(entry.id),
      source: entry.source,
      width: entry.width,
      height: entry.height,
      mapWidth: entry.mapWidth,
      mapHeight: entry.mapHeight,
      tileWorldSize: entry.tileWorldSize,
    }))
    .sort((left, right) => Number(left.id) - Number(right.id));
  const presentIds = activeZones.map((entry) => entry.id);
  requireDeepEqual(
    presentIds,
    [...RF_W049_SERVER_TERRAIN_PRESENT_IDS].sort(
      (left, right) => Number(left) - Number(right),
    ),
    'terrain metadata active present ids',
  );
  const missingIds = RF_W049_ACTIVE_ZONE_IDS.filter(
    (zoneId) => !presentIds.includes(zoneId),
  );
  requireDeepEqual(
    missingIds,
    RF_W049_SERVER_TERRAIN_MISSING_IDS,
    'terrain metadata active missing ids',
  );
  return {
    logicalPath,
    bytes,
    sha256: digest,
    activeZones,
    activePresentIds: presentIds,
    activeMissingIds: missingIds,
  };
}

function pinByLogicalPath(logicalPath) {
  const pin = RF_W049_FROZEN_INPUTS.find(
    (entry) => entry.logicalPath === logicalPath,
  );
  requireCondition(Boolean(pin), `未找到 pin ${logicalPath}`);
  return pin;
}

function selectE144InteriorRows(evidence) {
  const allRows = mapByZone(
    evidence.e144Coverage.zones,
    'E144 coverage rows',
  );
  requireEqual(allRows.size, 17, 'E144 coverage row count');
  requireDeepEqual(
    [...allRows.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_ACTIVE_ZONE_IDS,
    'E144 coverage ids',
  );
  const interiorRows = new Map();
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    interiorRows.set(zoneId, allRows.get(zoneId));
  }
  return interiorRows;
}

function bufferForEvidence(logicalPath, buffers) {
  const buffer = buffers.get(logicalPath);
  requireCondition(Boolean(buffer), `缺少冻结输入 buffer ${logicalPath}`);
  return buffer;
}

const EVIDENCE_PATHS = Object.freeze({
  e144Coverage:
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/active-interior-coverage-matrix.json',
  e144Grounding:
    'gayax-web/output/reverse-e144-active-interior-grounding-baseline/grounding-candidate-matrix.json',
  e147Scene:
    'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/scene-graph-transform-matrix.json',
  e147Terrain:
    'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/terrain-recovery-matrix.json',
  e148Contract:
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/original-transform-elevation-contract.json',
  e148Bridge:
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/bridge-semantics-matrix.json',
  w028:
    'gayax-web/output/rf-w028-17-zone-fixed-cameras/report.json',
  w036Matrix:
    'gayax-web/output/rf-w036-scene-grounding-alignment/active-zone-matrix.json',
  w036Report:
    'gayax-web/output/rf-w036-scene-grounding-alignment/report.json',
  w037:
    'gayax-web/output/rf-w037-water-runtime-material-placement/report.json',
  w038:
    'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
});

export function deriveRf049DocumentsFromBuffers({ buffers }) {
  requireCondition(buffers instanceof Map, 'buffers 必须是 Map');
  const evidence = {};
  for (const [key, logicalPath] of Object.entries(EVIDENCE_PATHS)) {
    evidence[key] = parseJsonBuffer(
      bufferForEvidence(logicalPath, buffers),
      logicalPath,
    );
  }
  const models = RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => {
    const pin = pinByLogicalPath(
      `gayax-web/imports/gayax-etc-zones/models/z${zoneId}.json`,
    );
    return recomputeModelDocument({
      zoneId,
      logicalPath: pin.logicalPath,
      bytes: pin.bytes,
      sha256: pin.sha256,
      buffer: bufferForEvidence(pin.logicalPath, buffers),
    });
  });
  const tobs = RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => {
    const pin = pinByLogicalPath(
      `gayax-web/imports/gayax-client/map/tob/z${zoneId}.tob`,
    );
    return recomputeTobDocument({
      zoneId,
      logicalPath: pin.logicalPath,
      bytes: pin.bytes,
      sha256: pin.sha256,
      buffer: bufferForEvidence(pin.logicalPath, buffers),
    });
  });
  const terrainPin = pinByLogicalPath('gayax-web/imports/gayax-terrain.json');
  const terrainMetadata = recomputeTerrainMetadataDocument({
    logicalPath: terrainPin.logicalPath,
    bytes: terrainPin.bytes,
    sha256: terrainPin.sha256,
    buffer: bufferForEvidence(terrainPin.logicalPath, buffers),
  });
  const modelTotals = {
    primitiveCount: sum(models.map((entry) => entry.primitiveCount)),
    vertexCount: sum(models.map((entry) => entry.vertexCount)),
    triangleCount: sum(models.map((entry) => entry.triangleCount)),
    referencedSourceTextureCount: sum(
      models.map((entry) => entry.referencedSourceTextureCount),
    ),
    usedTextureCount: sum(models.map((entry) => entry.usedTextureCount)),
    runtimeTextureCount: sum(
      models.map((entry) => entry.runtimeTextureCount),
    ),
  };
  const tobTotals = {
    allRecordCount: sum(tobs.map((entry) => entry.allRecordCount)),
    knownLayoutRecordCount: sum(
      tobs.map((entry) => entry.knownLayoutRecordCount),
    ),
    validInBoundsRecordCount: sum(
      tobs.map((entry) => entry.validInBoundsRecordCount),
    ),
    invalidCoordinateRecordCount: sum(
      tobs.map((entry) => entry.invalidCoordinateRecordCount),
    ),
    unknownTypeRecordCount: sum(
      tobs.map((entry) => entry.unknownTypeRecordCount),
    ),
    type4RecordCount: sum(tobs.map((entry) => entry.type4RecordCount)),
    invalidRecords: tobs.flatMap((entry) => entry.invalidRecords),
  };
  return {
    evidence,
    raw: {
      models,
      modelTotals,
      tobs,
      tobTotals,
      terrainMetadata,
    },
  };
}

export function loadRf049FrozenInputs({
  repoRoot = RF_W049_REPO_ROOT,
  pins = RF_W049_FROZEN_INPUTS,
  lstatSync = fs.lstatSync,
  readFileSync = fs.readFileSync,
} = {}) {
  const verified = verifyRf049FrozenFiles({
    repoRoot,
    pins,
    lstatSync,
    readFileSync,
  });
  const documents = deriveRf049DocumentsFromBuffers({
    buffers: verified.buffers,
  });
  return {
    repoRoot,
    pins,
    exactFileCount: verified.exactFileCount,
    aggregateBytes: verified.aggregateBytes,
    aggregateManifestSha256: verified.aggregateManifestSha256,
    manifestRule: verified.manifestRule,
    identities: verified.identities,
    documents,
  };
}

function assertDocumentShape(documents) {
  const evidence = requireObject(documents?.evidence, 'documents.evidence');
  const raw = requireObject(documents?.raw, 'documents.raw');
  for (const key of Object.keys(EVIDENCE_PATHS)) {
    requireObject(evidence[key], `documents.evidence.${key}`);
  }
  requireArray(raw.models, 'documents.raw.models');
  requireArray(raw.tobs, 'documents.raw.tobs');
  requireObject(raw.modelTotals, 'documents.raw.modelTotals');
  requireObject(raw.tobTotals, 'documents.raw.tobTotals');
  requireObject(raw.terrainMetadata, 'documents.raw.terrainMetadata');
  return { evidence, raw };
}

function deriveW036(evidence, raw) {
  const { w036Matrix, w036Report } = evidence;
  const activeRows = mapByZone(w036Matrix.zones, 'W036 active rows');
  requireDeepEqual(
    [...activeRows.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_ACTIVE_ZONE_IDS,
    'W036 active ids',
  );
  const historicalNullInteriorRows = [];
  const outdoorRows = [];
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    const row = activeRows.get(zoneId);
    requireEqual(row.counts, null, `W036 ${zoneId}.counts`);
    requireEqual(
      row.classificationCounts,
      null,
      `W036 ${zoneId}.classificationCounts`,
    );
    requireEqual(row.grounding, null, `W036 ${zoneId}.grounding`);
    requireEqual(row.mappedBaselineZone, false, `W036 ${zoneId}.mapped`);
    historicalNullInteriorRows.push({
      zoneId,
      auditStatus: row.auditStatus,
      mappedBaselineZone: false,
      counts: null,
      classificationCounts: null,
      grounding: null,
      disposition: row.disposition,
      preserved: true,
    });
  }
  for (const zoneId of RF_W049_OUTDOOR_ZONE_IDS) {
    const row = activeRows.get(zoneId);
    requireEqual(row.mappedBaselineZone, true, `W036 ${zoneId}.mapped`);
    const counts = requireObject(row.counts, `W036 ${zoneId}.counts`);
    const classificationCounts = requireObject(
      row.classificationCounts,
      `W036 ${zoneId}.classificationCounts`,
    );
    const grounding = requireObject(
      row.grounding,
      `W036 ${zoneId}.grounding`,
    );
    requireEqual(
      sumRecordValues(classificationCounts),
      counts.mappedTotal,
      `W036 ${zoneId} classification sum`,
    );
    requireEqual(
      sumRecordValues(counts.rawByCategory),
      counts.rawTotal,
      `W036 ${zoneId} raw category sum`,
    );
    requireEqual(
      sumRecordValues(counts.mappedByCategory),
      counts.mappedTotal,
      `W036 ${zoneId} mapped category sum`,
    );
    requireEqual(
      sumRecordValues(counts.rawExceptionByCategory),
      counts.rawExceptions,
      `W036 ${zoneId} exception category sum`,
    );
    requireEqual(
      sumRecordValues(counts.diagnosticByCategory),
      counts.diagnosticOnlyRecords,
      `W036 ${zoneId} diagnostic category sum`,
    );
    requireEqual(
      grounding.checked,
      counts.mappedTotal,
      `W036 ${zoneId} grounding checked`,
    );
    requireEqual(
      counts.rawTotal,
      counts.mappedTotal
        + counts.rawExceptions
        + counts.diagnosticOnlyRecords,
      `W036 ${zoneId} raw reconciliation`,
    );
    outdoorRows.push({
      zoneId,
      auditStatus: row.auditStatus,
      mappedBaselineZone: true,
      rawTotal: counts.rawTotal,
      mappedTotal: counts.mappedTotal,
      rawExceptions: counts.rawExceptions,
      diagnosticOnlyRecords: counts.diagnosticOnlyRecords,
      layerTotals: clone(counts.layerTotals),
      classificationCounts: clone(classificationCounts),
      grounding: clone(grounding),
      disposition: row.disposition,
    });
  }
  const rawTotals = {
    rawRecords: sum(outdoorRows.map((row) => row.rawTotal)),
    mappedRecords: sum(outdoorRows.map((row) => row.mappedTotal)),
    rawExceptions: sum(outdoorRows.map((row) => row.rawExceptions)),
    diagnosticOnlyRecords: sum(
      outdoorRows.map((row) => row.diagnosticOnlyRecords),
    ),
  };
  requireEqual(rawTotals.rawRecords, 13_272, 'W036 total raw records');
  requireEqual(rawTotals.mappedRecords, 12_873, 'W036 total mapped records');
  requireEqual(rawTotals.rawExceptions, 23, 'W036 total raw exceptions');
  requireEqual(
    rawTotals.diagnosticOnlyRecords,
    376,
    'W036 total diagnostic records',
  );
  requireEqual(
    rawTotals.rawRecords,
    rawTotals.mappedRecords
      + rawTotals.rawExceptions
      + rawTotals.diagnosticOnlyRecords,
    'W036 aggregate raw reconciliation',
  );
  const reconciliation = requireObject(
    w036Report.summary?.rawReconciliation,
    'W036 report rawReconciliation',
  );
  requireEqual(
    reconciliation.rawModernRecords,
    rawTotals.rawRecords,
    'W036 report rawModernRecords',
  );
  requireEqual(
    reconciliation.mappedSceneRecords,
    rawTotals.mappedRecords,
    'W036 report mappedSceneRecords',
  );
  requireEqual(
    reconciliation.rawExceptions,
    rawTotals.rawExceptions,
    'W036 report rawExceptions',
  );
  requireEqual(
    reconciliation.diagnosticOnlyRecords,
    rawTotals.diagnosticOnlyRecords,
    'W036 report diagnosticOnlyRecords',
  );
  requireEqual(reconciliation.unclassifiedRawRecords, 0, 'W036 unclassified');
  requireEqual(
    reconciliation.rawEqualsMappedPlusExceptionsPlusDiagnostics,
    true,
    'W036 raw equality flag',
  );
  const mismatchCandidates = sum(
    outdoorRows.map((row) => row.grounding.groundingMismatch),
  );
  const terrainAnchoredOrigin = sum(
    outdoorRows.map(
      (row) => row.grounding.mismatchPolicies['terrain-anchored-origin'],
    ),
  );
  const sourceElevationAuthoritative = sum(
    outdoorRows.map(
      (row) => (
        row.grounding.mismatchPolicies['source-elevation-authoritative']
      ),
    ),
  );
  requireEqual(mismatchCandidates, 4_558, 'W036 mismatch candidates');
  requireEqual(
    terrainAnchoredOrigin,
    3_675,
    'W036 terrain anchored mismatches',
  );
  requireEqual(
    sourceElevationAuthoritative,
    883,
    'W036 source elevation mismatches',
  );
  requireEqual(
    terrainAnchoredOrigin + sourceElevationAuthoritative,
    mismatchCandidates,
    'W036 mismatch split',
  );
  const boundsOverlapCandidates = sum(
    outdoorRows.map((row) => row.grounding.boundsOverlap),
  );
  const bridgeRelated = sum(
    outdoorRows.map((row) => row.grounding.bridgeRelated),
  );
  requireEqual(boundsOverlapCandidates, 609, 'W036 AABB overlap candidates');
  requireEqual(bridgeRelated, 52, 'W036 bridge related candidates');
  for (const row of outdoorRows) {
    const layerMapped = sum(
      Object.values(row.layerTotals).map((entry) => entry.mapped),
    );
    requireEqual(layerMapped, row.mappedTotal, `W036 ${row.zoneId} layers`);
  }
  const classificationTotals = {};
  for (const row of outdoorRows) {
    for (const [key, value] of Object.entries(row.classificationCounts)) {
      classificationTotals[key] = (classificationTotals[key] ?? 0) + value;
    }
  }
  return {
    activeRows: activeRows.size,
    auditedOutdoorZoneIds: [...RF_W049_OUTDOOR_ZONE_IDS],
    historicalNullInteriorRows,
    outdoorRows,
    rawReconciliation: {
      ...rawTotals,
      mappedPlusExceptionsPlusDiagnostics:
        rawTotals.mappedRecords
        + rawTotals.rawExceptions
        + rawTotals.diagnosticOnlyRecords,
      unclassifiedRawRecords: 0,
      rawEqualsMappedPlusExceptionsPlusDiagnostics: true,
    },
    classificationTotals,
    mapping: {
      checkedMappedRows: sum(outdoorRows.map((row) => row.grounding.checked)),
      unresolvedRows: sum(outdoorRows.map((row) => row.grounding.unresolved)),
      mismatchCandidates,
      terrainAnchoredOrigin,
      sourceElevationAuthoritative,
      boundsOverlapCandidates,
      bridgeRelated,
      runtimeCorrectionApprovedCount: 0,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      aabbOverlapClassification:
        'C-aabb-overlap-screening-not-triangle-collision-or-visible-defect',
    },
    reportConsistency: {
      summaryAuditedMappedZones: w036Report.summary.auditedMappedZones,
      summaryExplicitlyUnauditedActiveInteriors:
        w036Report.summary.explicitlyUnauditedActiveInteriors,
      browserPassed: w036Report.summary.browserPassed,
      browserFailed: w036Report.summary.browserFailed,
    },
    outOfSliceEvidence: {
      e148MismatchStepMappingRowCount: 11_775,
      recomputed: false,
      blocker: 'matrix-not-in-30-file-frozen-slice',
    },
  };
}

function deriveResources(raw, evidence) {
  const models = mapByZone(raw.models, 'raw models');
  const modelTotals = raw.modelTotals;
  requireEqual(models.size, 9, 'canonical model count');
  requireDeepEqual(
    [...models.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_CANONICAL_SCENE_IDS,
    'canonical model ids',
  );
  requireEqual(modelTotals.primitiveCount, 12_000, 'model primitives');
  requireEqual(modelTotals.vertexCount, 1_048_758, 'model vertices');
  requireEqual(modelTotals.triangleCount, 727_206, 'model triangles');
  requireEqual(
    modelTotals.referencedSourceTextureCount,
    180,
    'model referenced textures',
  );
  requireEqual(modelTotals.usedTextureCount, 172, 'model used textures');
  requireEqual(
    modelTotals.runtimeTextureCount,
    180,
    'model runtime textures',
  );
  const e144Aggregate = requireObject(
    evidence.e144Coverage.aggregate,
    'E144 aggregate',
  );
  const canonicalExpected = {
    primitives: 12_000,
    vertices: 1_048_758,
    triangles: 727_206,
    referencedSourceTextures: 180,
    usedTextures: 172,
    runtimeTextures: 180,
  };
  requireDeepEqual(
    e144Aggregate.canonicalResourceTotals,
    canonicalExpected,
    'E144 canonical resource totals',
  );
  const e144Rows = selectE144InteriorRows(evidence);
  let routePrimitiveCount = 0;
  let routeVertexCount = 0;
  let routeTriangleCount = 0;
  let routeReferencedTextureCount = 0;
  let routeUsedTextureCount = 0;
  let routeRuntimeTextureCount = 0;
  const byRoute = {};
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    const row = e144Rows.get(zoneId);
    const canonicalSceneId = RF_W049_ALIAS_MAP[zoneId] ?? zoneId;
    const model = models.get(canonicalSceneId);
    requireObject(model, `canonical model ${canonicalSceneId}`);
    requireDeepEqual(
      row.counts.resources,
      {
        primitives: model.primitiveCount,
        vertices: model.vertexCount,
        triangles: model.triangleCount,
        textures: model.usedTextureCount,
      },
      `E144 ${zoneId} resources`,
    );
    routePrimitiveCount += model.primitiveCount;
    routeVertexCount += model.vertexCount;
    routeTriangleCount += model.triangleCount;
    routeReferencedTextureCount += model.referencedSourceTextureCount;
    routeUsedTextureCount += model.usedTextureCount;
    routeRuntimeTextureCount += model.runtimeTextureCount;
    byRoute[zoneId] = {
      canonicalSceneId,
      primitives: model.primitiveCount,
      vertices: model.vertexCount,
      triangles: model.triangleCount,
      referencedSourceTextures: model.referencedSourceTextureCount,
      usedTextures: model.usedTextureCount,
      runtimeTextures: model.runtimeTextureCount,
    };
  }
  requireEqual(routePrimitiveCount, 12_226, 'active route primitives');
  requireEqual(routeVertexCount, 1_075_832, 'active route vertices');
  requireEqual(routeTriangleCount, 751_446, 'active route triangles');
  requireEqual(
    routeReferencedTextureCount,
    194,
    'active route referenced textures',
  );
  requireEqual(
    routeUsedTextureCount,
    184,
    'active route used textures',
  );
  requireEqual(
    routeRuntimeTextureCount,
    194,
    'active route runtime textures',
  );
  requireDeepEqual(
    e144Aggregate.activeRouteResourceTotals,
    {
      routeCount: 11,
      canonicalSceneCount: 9,
      aliasRouteCount: 2,
      primitiveCount: routePrimitiveCount,
      vertexCount: routeVertexCount,
      triangleCount: routeTriangleCount,
      usedTextureCount: routeUsedTextureCount,
      referencedSourceTextureCount: routeReferencedTextureCount,
      runtimeTextureCount: routeRuntimeTextureCount,
    },
    'E144 active route resource totals',
  );
  return {
    canonicalSceneCount: 9,
    activeRouteCount: 11,
    canonicalTotals: {
      primitiveCount: modelTotals.primitiveCount,
      vertexCount: modelTotals.vertexCount,
      triangleCount: modelTotals.triangleCount,
      referencedSourceTextureCount:
        modelTotals.referencedSourceTextureCount,
      usedTextureCount: modelTotals.usedTextureCount,
      runtimeTextureCount: modelTotals.runtimeTextureCount,
    },
    activeRouteTotals: {
      routeCount: 11,
      canonicalSceneCount: 9,
      aliasRouteCount: 2,
      primitiveCount: routePrimitiveCount,
      vertexCount: routeVertexCount,
      triangleCount: routeTriangleCount,
      referencedSourceTextureCount: routeReferencedTextureCount,
      usedTextureCount: routeUsedTextureCount,
      runtimeTextureCount: routeRuntimeTextureCount,
    },
    canonicalScenes: RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => {
      const model = models.get(zoneId);
      return {
        zoneId,
        label: model.label,
        logicalPath: model.logicalPath,
        bytes: model.bytes,
        sha256: model.sha256,
        lodCount: model.lodCount,
        primitiveCount: model.primitiveCount,
        vertexCount: model.vertexCount,
        triangleCount: model.triangleCount,
        referencedSourceTextureCount:
          model.referencedSourceTextureCount,
        usedTextureCount: model.usedTextureCount,
        runtimeTextureCount: model.runtimeTextureCount,
        sourceShapeCount: model.sourceShapeCount,
        skippedShapeCount: model.skippedShapeCount,
        bridgeTokenMatchCount: model.bridgeTokenMatchCount,
        bridgeTokenMatches: clone(model.bridgeTokenMatches),
      };
    }),
    activeRoutes: byRoute,
    bridgeTokenScan: {
      tokenPattern: 'bridge|titanbridge|viaduct|aqueduct|trestle|桥',
      canonicalModelMatchCount: sum(
        raw.models.map((entry) => entry.bridgeTokenMatchCount),
      ),
      matchedRows: raw.models.flatMap((entry) => (
        entry.bridgeTokenMatches.map((match) => ({
          zoneId: entry.zoneId,
          ...match,
        }))
      )),
    },
  };
}

function deriveTobs(raw, evidence) {
  const tobs = mapByZone(raw.tobs, 'raw tobs');
  requireEqual(tobs.size, 9, 'canonical TOB count');
  requireDeepEqual(
    [...tobs.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_CANONICAL_SCENE_IDS,
    'canonical TOB ids',
  );
  const totals = raw.tobTotals;
  requireEqual(totals.allRecordCount, 1_183, 'TOB all records');
  requireEqual(totals.knownLayoutRecordCount, 904, 'TOB known layout');
  requireEqual(totals.validInBoundsRecordCount, 899, 'TOB valid');
  requireEqual(totals.invalidCoordinateRecordCount, 5, 'TOB invalid');
  requireEqual(totals.unknownTypeRecordCount, 279, 'TOB unknown');
  requireEqual(totals.type4RecordCount, 64, 'TOB type4');
  requireEqual(totals.invalidRecords.length, 5, 'TOB invalid row count');
  const invalidSignature = totals.invalidRecords.map((row) => (
    `${row.zoneId}:${row.recordIndex}:${row.type}:${row.id}`
  ));
  requireDeepEqual(
    invalidSignature,
    [
      '120:0:2:26',
      '121:0:3:248',
      '221:0:3:204',
      '320:0:3:251',
      '321:0:4:69',
    ],
    'TOB invalid signatures',
  );
  const expectedScalarTotals = {
    allRecordCount: 1_183,
    knownLayoutRecordCount: 904,
    validInBoundsRecordCount: 899,
    invalidCoordinateRecordCount: 5,
    unknownTypeRecordCount: 279,
  };
  const e144Aggregate = requireObject(
    evidence.e144Coverage.aggregate,
    'E144 aggregate',
  );
  requireDeepEqual(
    e144Aggregate.tob,
    expectedScalarTotals,
    'E144 TOB totals',
  );
  const e144Rows = selectE144InteriorRows(evidence);
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    const canonicalSceneId = RF_W049_ALIAS_MAP[zoneId] ?? zoneId;
    const tob = tobs.get(canonicalSceneId);
    const row = e144Rows.get(zoneId);
    requireEqual(
      row.counts.tob.layoutRecordCount,
      tob.knownLayoutRecordCount,
      `E144 ${zoneId} TOB known`,
    );
    requireEqual(
      row.counts.tob.validRecordCount,
      tob.validInBoundsRecordCount,
      `E144 ${zoneId} TOB valid`,
    );
    requireEqual(
      row.counts.tob.invalidRecordCount,
      tob.invalidCoordinateRecordCount,
      `E144 ${zoneId} TOB invalid`,
    );
  }
  return {
    recordBytes: 32,
    knownTypeIds: [0, 1, 2, 3, 4, 6, 7],
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2000000',
    totals: expectedScalarTotals,
    type4RecordCount: totals.type4RecordCount,
    invalidRecords: clone(totals.invalidRecords),
    canonicalScenes: RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => {
      const tob = tobs.get(zoneId);
      return {
        zoneId,
        logicalPath: tob.logicalPath,
        bytes: tob.bytes,
        sha256: tob.sha256,
        allRecordCount: tob.allRecordCount,
        knownLayoutRecordCount: tob.knownLayoutRecordCount,
        validInBoundsRecordCount: tob.validInBoundsRecordCount,
        invalidCoordinateRecordCount:
          tob.invalidCoordinateRecordCount,
        unknownTypeRecordCount: tob.unknownTypeRecordCount,
        type4RecordCount: tob.type4RecordCount,
        typeCounts: clone(tob.typeCounts),
        knownLayoutTypeCounts: clone(tob.knownLayoutTypeCounts),
      };
    }),
  };
}

function deriveTransforms(evidence, raw) {
  const re148 = requireObject(
    evidence.e148Contract,
    'E148 original contract',
  );
  const e147 = requireObject(
    evidence.e147Scene,
    'E147 scene graph matrix',
  );
  const scenes = mapByZone(e147.scenes, 'E147 scenes');
  requireEqual(scenes.size, 9, 'E147 canonical scene count');
  const rawModels = mapByZone(raw.models, 'raw models');
  for (const zoneId of RF_W049_CANONICAL_SCENE_IDS) {
    const scene = scenes.get(zoneId);
    const rawModel = rawModels.get(zoneId);
    requireEqual(scene.source.modelBytes, rawModel.bytes, `E147 ${zoneId} bytes`);
    requireEqual(
      scene.source.modelSha256,
      rawModel.sha256,
      `E147 ${zoneId} sha`,
    );
    requireEqual(
      scene.primitiveReconstruction.renderedPrimitiveCount,
      rawModel.primitiveCount,
      `E147 ${zoneId} primitives`,
    );
    requireEqual(
      scene.primitiveReconstruction.renderedVertexCount,
      rawModel.vertexCount,
      `E147 ${zoneId} vertices`,
    );
    requireEqual(
      scene.primitiveReconstruction.renderedTriangleCount,
      rawModel.triangleCount,
      `E147 ${zoneId} triangles`,
    );
    requireEqual(
      scene.primitiveReconstruction.modelPrimitiveDigestSha256,
      scene.primitiveReconstruction.rebuiltPrimitiveDigestSha256,
      `E147 ${zoneId} digest`,
    );
    requireEqual(scene.presentation.scale, 0.05, `E147 ${zoneId} scale`);
    requireDeepEqual(
      scene.presentation.axisSigns,
      [1, 1, -1],
      `E147 ${zoneId} axis signs`,
    );
    requireEqual(
      scene.presentation.authoritativeCollision,
      false,
      `E147 ${zoneId} authoritativeCollision`,
    );
  }
  requireEqual(e147.summary.canonicalSceneCount, 9, 'E147 scene count');
  requireEqual(e147.summary.aggregate.renderedPrimitives, 12_000, 'E147 primitives');
  requireEqual(e147.summary.aggregate.renderedVertices, 1_048_758, 'E147 vertices');
  requireEqual(e147.summary.aggregate.renderedTriangles, 727_206, 'E147 triangles');
  const transformEvidence = requireObject(
    re148.transformEvidence,
    'E148 transformEvidence',
  );
  const conclusions = requireObject(
    re148.conclusions,
    'E148 conclusions',
  );
  requireEqual(conclusions.ordinaryLoaderSamplesTerrain, false, 'E148 ordinary');
  requireEqual(conclusions.type7LoaderSamplesTerrain, false, 'E148 type7');
  requireEqual(conclusions.clientRotationAndWebglParity, true, 'E148 parity');
  requireEqual(
    conclusions.webTerrainAnchoringIsOriginalBehavior,
    false,
    'E148 terrain anchoring',
  );
  requireEqual(conclusions.productChangesAuthorized, false, 'E148 product changes');
  const spanScan = requireObject(
    re148.binaryEvidence?.spanDirectCallScan,
    'E148 spanDirectCallScan',
  );
  requireEqual(spanScan.spanCount, 16, 'E148 span count');
  requireEqual(spanScan.directCallCount, 176, 'E148 direct call count');
  requireEqual(
    spanScan.terrainSamplerTarget?.directCallCount,
    0,
    'E148 terrain sampler direct call count',
  );
  return {
    canonicalSceneCount: 9,
    aggregate: {
      blocks: e147.summary.aggregate.blocks,
      nodes: e147.summary.aggregate.nodes,
      shapes: e147.summary.aggregate.shapes,
      skippedShapes: e147.summary.aggregate.skippedShapes,
      renderedPrimitives: e147.summary.aggregate.renderedPrimitives,
      renderedVertices: e147.summary.aggregate.renderedVertices,
      renderedTriangles: e147.summary.aggregate.renderedTriangles,
    },
    presentationPolicy: {
      presentationOnly: true,
      evidenceGrade: 'B-inferred-presentation-only',
      authoritativeCollision: false,
      runtimeAuthority: false,
      scale: 0.05,
      axisSigns: [1, 1, -1],
      assetRelocationApplied: 0,
    },
    canonicalScenes: RF_W049_CANONICAL_SCENE_IDS.map((zoneId) => {
      const scene = scenes.get(zoneId);
      return {
        zoneId,
        scale: scene.presentation.scale,
        axisSigns: clone(scene.presentation.axisSigns),
        translation: clone(scene.presentation.translation),
        mappedBounds: clone(scene.presentation.mappedBounds),
        boundsOverflow: clone(scene.presentation.boundsOverflow),
        presentationOnly: true,
        authoritativeCollision: false,
        primitiveDigestExact:
          scene.primitiveReconstruction.modelPrimitiveDigestSha256
          === scene.primitiveReconstruction.rebuiltPrimitiveDigestSha256,
      };
    }),
    originalLoaderBoundary: {
      ordinaryLoader: clone(transformEvidence.originalLoaderContract.ordinaryLoader),
      type7Loader: clone(transformEvidence.originalLoaderContract.type7Loader),
      parentCompositionFormula: clone(
        transformEvidence.originalLoaderContract.parentCompositionFormula,
      ),
      ordinaryLoaderSamplesTerrain: false,
      type7LoaderSamplesTerrain: false,
      functionSpanCount: spanScan.spanCount,
      spanDirectCallCount: spanScan.directCallCount,
      terrainSamplerTarget: clone(spanScan.terrainSamplerTarget),
      rotationFixtureCount: transformEvidence.rotationFixtures.length,
      groundOffsetFixtureCount:
        transformEvidence.groundOffsetFixtures.length,
      productChangesAuthorized: false,
      runtimeAuthority: false,
    },
  };
}

function deriveE144Grounding(evidence, raw, resources, tobs) {
  const e144Rows = selectE144InteriorRows(evidence);
  const grounding = requireObject(
    evidence.e144Grounding,
    'E144 grounding matrix',
  );
  const overlap = requireObject(
    grounding.footprintScreening?.overlap,
    'E144 overlap',
  );
  const overflow = requireObject(
    grounding.footprintScreening?.overflow,
    'E144 overflow',
  );
  const overlapByZone = {};
  const overflowByZone = {};
  const type4ByZone = {};
  const tobRows = mapByZone(tobs.canonicalScenes, 'recomputed TOB scenes');
  let npcGroups = 0;
  let npcGroupsWithMobs = 0;
  let npcMobRows = 0;
  let npcRadiusZeroGroups = 0;
  let npcComparedGroups = 0;
  let npcComparedGroupsWithMobs = 0;
  let npcExact = 0;
  let npcWithin1Inclusive = 0;
  let npcWithin1Exclusive = 0;
  let npcBetween1And10 = 0;
  let npcOver10 = 0;
  let npcFloatingCandidates = 0;
  let npcEmbeddedCandidates = 0;
  let npcMissingTerrainGroups = 0;
  let npcMissingTerrainGroupsWithMobs = 0;
  const npcOutlierPolicyCounts = {};
  let patrolPathCount = 0;
  let patrolNodeCount = 0;
  let patrolSpawnGroupReferenceCount = 0;
  let patrolComparedNodes = 0;
  let patrolMissingTerrainNodes = 0;
  let patrolExact = 0;
  let patrolOver10 = 0;
  const interiorDetails = {};
  for (const zoneId of RF_W049_INTERIOR_ZONE_IDS) {
    const row = e144Rows.get(zoneId);
    const canonicalSceneId = RF_W049_ALIAS_MAP[zoneId] ?? zoneId;
    const counts = requireObject(row.counts, `E144 ${zoneId}.counts`);
    const footprint = requireObject(
      counts.footprint,
      `E144 ${zoneId}.footprint`,
    );
    if (canonicalSceneId === zoneId) {
      overlapByZone[zoneId] = footprint.overlapCount;
      overflowByZone[zoneId] = footprint.overflowCount;
    } else {
      requireEqual(
        footprint.overlapCount,
        0,
        `E144 alias ${zoneId} overlap`,
      );
      requireEqual(
        footprint.overflowCount,
        0,
        `E144 alias ${zoneId} overflow`,
      );
    }
    const rawType4Count = tobRows.get(canonicalSceneId).type4RecordCount;
    requireEqual(
      counts.type4SpecialsReferenceCount,
      rawType4Count,
      `E144 ${zoneId} type4 count`,
    );
    type4ByZone[zoneId] = rawType4Count;
    const observed = requireObject(
      counts.npc?.observedPopulation,
      `E144 ${zoneId}.npc.observedPopulation`,
    );
    npcGroups += observed.groups;
    npcGroupsWithMobs += observed.groupsWithMobs;
    npcMobRows += observed.mobRows;
    npcRadiusZeroGroups += observed.radiusZeroGroups;
    const npcComparison = counts.npc.comparison;
    if (npcComparison === null) {
      requireEqual(
        counts.npc.blocker,
        'server-terrain-missing',
        `E144 ${zoneId} NPC blocker`,
      );
      npcMissingTerrainGroups += observed.groups;
      npcMissingTerrainGroupsWithMobs += observed.groupsWithMobs;
    } else {
      requireObject(npcComparison, `E144 ${zoneId}.npc.comparison`);
      requireEqual(
        npcComparison.groups,
        observed.groups,
        `E144 ${zoneId} NPC comparison groups`,
      );
      requireEqual(
        npcComparison.groupsWithMobs,
        observed.groupsWithMobs,
        `E144 ${zoneId} NPC comparison groupsWithMobs`,
      );
      npcComparedGroups += npcComparison.compared;
      npcComparedGroupsWithMobs += npcComparison.groupsWithMobs;
      npcExact += npcComparison.exact;
      npcWithin1Inclusive += npcComparison.within1Inclusive;
      npcWithin1Exclusive += npcComparison.within1Exclusive;
      npcBetween1And10 += npcComparison.between1And10;
      npcOver10 += npcComparison.over10;
      npcFloatingCandidates += npcComparison.floatingCandidates;
      npcEmbeddedCandidates += npcComparison.embeddedCandidates;
      for (const [policy, value] of Object.entries(
        npcComparison.policyCounts ?? {},
      )) {
        npcOutlierPolicyCounts[policy] =
          (npcOutlierPolicyCounts[policy] ?? 0) + value;
      }
    }
    const patrol = requireObject(
      counts.patrol,
      `E144 ${zoneId}.patrol`,
    );
    patrolPathCount += patrol.pathCount;
    patrolNodeCount += patrol.nodeCount;
    patrolSpawnGroupReferenceCount += patrol.spawnGroupReferenceCount;
    if (patrol.comparison) {
      patrolComparedNodes += patrol.comparison.compared;
      patrolExact += patrol.comparison.exact;
      patrolOver10 += patrol.comparison.over10;
    }
    if (!counts.terrain.serverTerrainPresent) {
      requireEqual(patrol.pathCount, 0, `E144 ${zoneId} missing terrain patrol`);
    }
    const semantic = requireObject(
      counts.semanticBridgeProjection,
      `E144 ${zoneId}.semanticBridgeProjection`,
    );
    requireEqual(semantic.value, null, `E144 ${zoneId} semantic bridge`);
    interiorDetails[zoneId] = {
      sourceEvidence: 'E144',
      canonicalSceneId,
      isAlias: canonicalSceneId !== zoneId,
      terrainAvailable: Boolean(counts.terrain.serverTerrainPresent),
      resources: clone(resources.activeRoutes[zoneId]),
      tob: {
        allRecordCount: tobRows.get(canonicalSceneId).allRecordCount,
        layoutRecordCount: counts.tob.layoutRecordCount,
        validRecordCount: counts.tob.validRecordCount,
        invalidRecordCount: counts.tob.invalidRecordCount,
      },
      footprintScreening: {
        overlapCount: footprint.overlapCount,
        overflowCount: footprint.overflowCount,
        classification: footprint.classification,
        collisionOrVisibleDefectClaim: false,
      },
      type4ReferenceCount: rawType4Count,
      semanticBridge: {
        value: null,
        semanticLabels: clone(RF_W049_SEMANTIC_BRIDGE_LABELS),
        blocker: semantic.blocker,
      },
      npc: {
        observedPopulation: clone(observed),
        comparison: npcComparison === null
          ? null
          : {
            compared: npcComparison.compared,
            exact: npcComparison.exact,
            within1Inclusive: npcComparison.within1Inclusive,
            between1And10: npcComparison.between1And10,
            over10: npcComparison.over10,
            floatingCandidates: npcComparison.floatingCandidates,
            embeddedCandidates: npcComparison.embeddedCandidates,
            maxAbsoluteDelta: npcComparison.maxAbsoluteDelta,
            policyCounts: clone(npcComparison.policyCounts ?? {}),
          },
        blocker: counts.npc.blocker,
        terrainComparisonAvailable: npcComparison !== null,
      },
      patrol: {
        pathCount: patrol.pathCount,
        nodeCount: patrol.nodeCount,
        spawnGroupReferenceCount: patrol.spawnGroupReferenceCount,
        comparison: counts.terrain.serverTerrainPresent
          ? clone(patrol.comparison)
          : null,
        comparisonStatus: counts.terrain.serverTerrainPresent
          ? 'static-terrain-comparison'
          : 'no-patrol-records-and-server-terrain-missing',
        blocker: counts.terrain.serverTerrainPresent
          ? null
          : 'server-terrain-missing',
        terrainSamplingClaim: false,
      },
      w023HistoricalEvidence: {
        screenshot: counts.w023Evidence.screenshot,
        allDiagnosticsClean: counts.w023Evidence.allDiagnosticsClean,
      },
    };
  }
  requireEqual(overlap.total, 2_760, 'E144 overlap total');
  requireEqual(overflow.total, 10, 'E144 overflow total');
  requireDeepEqual(
    overlap.byZone,
    overlapByZone,
    'E144 overlap by zone',
  );
  requireDeepEqual(
    overflow.byZone,
    overflowByZone,
    'E144 overflow by zone',
  );
  requireEqual(sum(Object.values(overlapByZone)), overlap.total, 'overlap sum');
  requireEqual(sum(Object.values(overflowByZone)), overflow.total, 'overflow sum');
  requireEqual(sum(Object.values(overlap.byPairClass)), overlap.total, 'pair sum');
  const overflowRecordCounts = {};
  for (const row of requireArray(overflow.rows, 'E144 overflow rows')) {
    overflowRecordCounts[row.zoneId] =
      (overflowRecordCounts[row.zoneId] ?? 0) + 1;
  }
  for (const zoneId of RF_W049_CANONICAL_SCENE_IDS) {
    requireEqual(
      overflowRecordCounts[zoneId] ?? 0,
      overflowByZone[zoneId],
      `E144 ${zoneId} overflow rows`,
    );
  }
  requireEqual(
    grounding.type4AndSpecials.nonModernType4RecordCount,
    64,
    'E144 type4 total',
  );
  requireDeepEqual(
    grounding.type4AndSpecials.byZone,
    {
      120: type4ByZone[120],
      121: type4ByZone[121],
      221: type4ByZone[221],
      321: type4ByZone[321],
    },
    'E144 type4 by zone',
  );
  requireEqual(
    grounding.type4AndSpecials.exactE88Join,
    true,
    'E144 type4 E88 join',
  );
  const semanticProjection = requireObject(
    grounding.semanticBridgeProjection,
    'E144 semantic bridge projection',
  );
  requireEqual(semanticProjection.value, null, 'E144 semantic value');
  requireEqual(
    semanticProjection.tokenMatchCount,
    0,
    'E144 semantic token match count',
  );
  requireDeepEqual(
    semanticProjection.matchedRows,
    [],
    'E144 semantic matched rows',
  );
  requireEqual(
    semanticProjection.nullDoesNotMeanZero,
    true,
    'E144 semantic null boundary',
  );
  const computedNpc = {
    groups: npcGroups,
    groupsWithMobs: npcGroupsWithMobs,
    mobRows: npcMobRows,
    radiusZeroGroups: npcRadiusZeroGroups,
    comparedGroups: npcComparedGroups,
    comparedGroupsWithMobs: npcComparedGroupsWithMobs,
    exact: npcExact,
    within1Inclusive: npcWithin1Inclusive,
    within1Exclusive: npcWithin1Exclusive,
    between1And10: npcBetween1And10,
    over10: npcOver10,
    floatingCandidates: npcFloatingCandidates,
    embeddedCandidates: npcEmbeddedCandidates,
    missingTerrainGroups: npcMissingTerrainGroups,
    missingTerrainGroupsWithMobs: npcMissingTerrainGroupsWithMobs,
    outlierPolicyCounts: npcOutlierPolicyCounts,
  };
  requireDeepEqual(
    computedNpc,
    evidence.e144Coverage.aggregate.npc,
    'E144 NPC aggregate',
  );
  requireDeepEqual(
    computedNpc,
    grounding.npcGrounding.totals,
    'E144 NPC grounding totals',
  );
  requireEqual(npcMissingTerrainGroups, 265, 'E144 missing terrain NPC');
  requireEqual(npcOver10, 17, 'E144 NPC over10');
  requireEqual(npcFloatingCandidates, 20, 'E144 NPC floating');
  requireEqual(npcEmbeddedCandidates, 1, 'E144 NPC embedded');
  const computedPatrol = {
    pathCount: patrolPathCount,
    nodeCount: patrolNodeCount,
    spawnGroupReferenceCount: patrolSpawnGroupReferenceCount,
    comparedNodes: patrolComparedNodes,
    missingTerrainNodes: patrolMissingTerrainNodes,
    exact: patrolExact,
    over10: patrolOver10,
  };
  requireDeepEqual(
    computedPatrol,
    evidence.e144Coverage.aggregate.patrol,
    'E144 patrol aggregate',
  );
  requireDeepEqual(
    computedPatrol,
    grounding.patrolGrounding.totals,
    'E144 patrol grounding totals',
  );
  requireEqual(patrolPathCount, 59, 'E144 patrol paths');
  requireEqual(patrolNodeCount, 301, 'E144 patrol nodes');
  requireEqual(patrolOver10, 1, 'E144 patrol over10');
  const w023 = requireObject(
    grounding.w023FixedFrameEvidence,
    'E144 W023 evidence',
  );
  requireEqual(w023.status, 'passed', 'W023 status');
  requireEqual(w023.assertionCount, 10, 'W023 assertion count');
  requireCondition(
    Object.values(w023.assertions).every((value) => value === true),
    'W023 assertions 必须全为 true',
  );
  requireEqual(w023.screenshotCount, 11, 'W023 screenshot count');
  requireEqual(
    w023.allScreenshots1440x900,
    true,
    'W023 screenshot dimensions',
  );
  requireEqual(w023.confirmedVisibleDefects, 0, 'W023 visible defects');
  requireDeepEqual(
    Object.keys(w023.screenshots).sort(),
    RF_W049_INTERIOR_ZONE_IDS.map((zoneId) => `zone-${zoneId}.png`).sort(),
    'W023 screenshots',
  );
  return {
    interiorDetails,
    footprint: {
      overlapCount: overlap.total,
      overflowCount: overflow.total,
      overlapByZone,
      overflowByZone,
      overlapByPairClass: clone(overlap.byPairClass),
      classification:
        'C-aabb-overlap-screening-not-triangle-collision-or-visible-defect',
      confirmedVisibleDefects: 0,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
    },
    type4: {
      nonModernRecordCount: 64,
      exactE88Join: true,
      byZone: {
        120: type4ByZone[120],
        121: type4ByZone[121],
        221: type4ByZone[221],
        321: type4ByZone[321],
      },
      classification:
        'reference-resolution-not-semantic-bridge-or-collision',
    },
    semanticBridge: {
      value: null,
      tokenMatchCount: 0,
      matchedRows: [],
      blocker: semanticProjection.blocker,
      nullDoesNotMeanZero: true,
      semanticLabels: clone(RF_W049_SEMANTIC_BRIDGE_LABELS),
    },
    npc: computedNpc,
    patrol: computedPatrol,
    w023: {
      status: w023.status,
      assertionCount: w023.assertionCount,
      allAssertionsTrue: true,
      screenshotCount: w023.screenshotCount,
      allScreenshots1440x900: true,
      confirmedVisibleDefects: 0,
    },
  };
}

function deriveTerrainAuthority(evidence, raw, resources) {
  const w038 = requireObject(evidence.w038, 'W038 matrix');
  const entries = mapByZone(w038.entries, 'W038 entries');
  requireEqual(entries.size, 17, 'W038 entry count');
  requireDeepEqual(
    [...entries.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_ACTIVE_ZONE_IDS,
    'W038 active ids',
  );
  requireDeepEqual(
    w038.summary,
    {
      activeZones: 17,
      presentTerrainZones: 13,
      missingTerrainZones: 4,
      outdoorZones: 6,
      interiorZones: 11,
      serverCode2Witnesses: 13,
      clientCode2Witnesses: 13,
      jumpCode2Witnesses: 13,
      missingFailClosedEntries: 4,
      forgedReturnCodesRejected: 5,
      forgedCode2HeightMismatchRejected: 1,
      forgedCode2StateCasesTotal: 33,
      forgedCode2StateRejected: 33,
      outOfBoundsFailClosed: 3,
      invalidInputFailClosed: 1,
      allEntryChecksPassed: true,
      allProbeChecksPassed: true,
      movementConstantsUnchanged: true,
      allPassed: true,
    },
    'W038 summary',
  );
  const e147Terrain = requireObject(
    evidence.e147Terrain,
    'E147 terrain recovery',
  );
  const recoveryRows = mapByZone(
    e147Terrain.recoveryRows,
    'E147 recovery rows',
  );
  requireEqual(recoveryRows.size, 11, 'E147 recovery row count');
  requireDeepEqual(
    [...recoveryRows.keys()].sort(
      (left, right) => Number(left) - Number(right),
    ),
    RF_W049_INTERIOR_ZONE_IDS,
    'E147 recovery ids',
  );
  const terrainMetadata = raw.terrainMetadata;
  const metadataZones = new Map(
    terrainMetadata.activeZones.map((entry) => [entry.id, entry]),
  );
  const rows = [];
  for (const zoneId of RF_W049_ACTIVE_ZONE_IDS) {
    const entry = entries.get(zoneId);
    const present = RF_W049_SERVER_TERRAIN_PRESENT_IDS.includes(zoneId);
    const missing = RF_W049_SERVER_TERRAIN_MISSING_IDS.includes(zoneId);
    requireCondition(present !== missing, `terrain ${zoneId} 分区不唯一`);
    requireEqual(
      entry.terrainAvailable,
      present,
      `W038 ${zoneId}.terrainAvailable`,
    );
    requireEqual(
      metadataZones.has(zoneId),
      present,
      `terrain metadata ${zoneId}`,
    );
    for (const witnessName of ['server', 'client', 'jump']) {
      const witness = requireObject(
        entry[witnessName],
        `W038 ${zoneId}.${witnessName}`,
      );
      if (present) {
        requireEqual(
          witness.returnCode,
          2,
          `W038 ${zoneId}.${witnessName}.returnCode`,
        );
        requireEqual(
          witness.usedCode2,
          true,
          `W038 ${zoneId}.${witnessName}.usedCode2`,
        );
      } else {
        requireEqual(
          witness.returnCode,
          null,
          `W038 ${zoneId}.${witnessName}.returnCode`,
        );
        requireEqual(
          witness.usedCode2,
          false,
          `W038 ${zoneId}.${witnessName}.usedCode2`,
        );
        requireEqual(
          witness.blocker?.code,
          'terrain-unavailable',
          `W038 ${zoneId}.${witnessName}.blocker`,
        );
      }
    }
    requireEqual(
      entry.checks.allPassed,
      true,
      `W038 ${zoneId}.checks`,
    );
    if (missing) {
      requireEqual(
        entry.terrain.available,
        false,
        `W038 ${zoneId}.terrain.available`,
      );
      requireEqual(
        entry.terrain.fabricated,
        false,
        `W038 ${zoneId}.terrain.fabricated`,
      );
      requireEqual(
        entry.server.fallbackGround,
        0,
        `W038 ${zoneId}.fallbackGround raw`,
      );
      requireEqual(
        entry.server.appliedBaseHeightWorld,
        null,
        `W038 ${zoneId}.appliedBaseHeightWorld`,
      );
    } else {
      requireCondition(
        Number.isFinite(entry.server.appliedBaseHeightWorld),
        `W038 ${zoneId}.appliedBaseHeightWorld 必须有限`,
      );
    }
    const e147Row = recoveryRows.get(zoneId);
    const heightOnlyRecovery =
      RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId);
    if (e147Row) {
      requireEqual(
        e147Row.heightRecoverable,
        heightOnlyRecovery
          || RF_W049_SERVER_TERRAIN_PRESENT_IDS.includes(zoneId),
        `E147 ${zoneId}.heightRecoverable`,
      );
      requireEqual(
        e147Row.tinfoRecoverable,
        RF_W049_SERVER_TERRAIN_PRESENT_IDS.includes(zoneId),
        `E147 ${zoneId}.tinfoRecoverable`,
      );
      requireEqual(
        e147Row.webTerrainMetadataPresent,
        present,
        `E147 ${zoneId}.webTerrainMetadataPresent`,
      );
      requireEqual(
        e147Row.clientTerrainRegistered,
        false,
        `E147 ${zoneId}.clientTerrainRegistered`,
      );
      requireEqual(
        e147Row.clientTerrainPackagePresent,
        false,
        `E147 ${zoneId}.clientTerrainPackagePresent`,
      );
      requireEqual(
        e147Row.mutationAllowed,
        false,
        `E147 ${zoneId}.mutationAllowed`,
      );
    }
    const authoritativeZero =
      RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS.includes(zoneId);
    const is410 = zoneId === '410';
    if (is410) {
      requireEqual(entry.server.returnCode, 2, '410 returnCode');
      requireEqual(entry.server.usedCode2, true, '410 usedCode2');
      requireEqual(
        entry.server.appliedBaseHeightWorld,
        0,
        '410 appliedBaseHeightWorld',
      );
      requireEqual(entry.server.blocker, null, '410 blocker');
    }
    rows.push({
      zoneId,
      category: RF_W049_OUTDOOR_ZONE_IDS.includes(zoneId)
        ? 'outdoor'
        : 'interior',
      serverTerrainPresent: present,
      clientTerrainMetadataPresent:
        zoneId === '410'
          ? true
          : e147Row
            ? false
            : null,
      clientTerrainRegistryScope:
        zoneId === '410'
          ? 'observed-in-e147-client-registry-inventory'
          : e147Row
            ? 'absent-in-active-interior-inventory'
            : 'not-claimed-outside-interior-inventory',
      terrainAvailable: present,
      terrain: present ? clone(entry.terrain) : null,
      returnCode: present ? 2 : null,
      usedCode2: present,
      appliedBaseHeightWorld: present
        ? entry.server.appliedBaseHeightWorld
        : null,
      fallbackGroundRaw: entry.server.fallbackGround,
      fallbackZeroApplied: false,
      blocker: present ? null : 'server-terrain-missing',
      zeroAuthority: is410
        ? 'authoritative-base-height-code2-zero'
        : missing
          ? 'not-applicable-fallback-ground-not-applied'
          : entry.server.appliedBaseHeightWorld === 0
            ? 'authoritative-base-height-code2-zero'
            : 'authoritative-base-height-code2',
      authoritativeZero,
      heightOnlyRecoveryNotPromoted: heightOnlyRecovery,
      e147Recovery: e147Row
        ? {
          recoveryClass: e147Row.recoveryClass,
          heightRecoverable: e147Row.heightRecoverable,
          tinfoRecoverable: e147Row.tinfoRecoverable,
          webTerrainMetadataPresent: e147Row.webTerrainMetadataPresent,
          clientTerrainRegistered: e147Row.clientTerrainRegistered,
          clientTerrainPackagePresent:
            e147Row.clientTerrainPackagePresent,
          mutationAllowed: e147Row.mutationAllowed,
        }
        : null,
      w038Witness: {
        x: entry.witness.x,
        y: entry.witness.y,
        expectedGround: entry.witness.expectedGround,
        sampleZ: entry.witness.sampleZ,
        fallbackGround: entry.witness.fallbackGround,
      },
      w038ChecksAllPassed: true,
    });
  }
  requireEqual(
    rows.filter((row) => row.terrainAvailable).length,
    13,
    'terrain present count',
  );
  requireEqual(
    rows.filter((row) => row.blocker === 'server-terrain-missing').length,
    4,
    'terrain missing count',
  );
  return {
    rows,
    serverTerrainPresentIds: [...RF_W049_SERVER_TERRAIN_PRESENT_IDS],
    serverTerrainMissingIds: [...RF_W049_SERVER_TERRAIN_MISSING_IDS],
    authoritativeZeroZoneIds: [...RF_W049_AUTHORITATIVE_ZERO_ZONE_IDS],
    heightOnlyRecoveryNotPromotedIds: [
      ...RF_W049_E147_HEIGHT_ONLY_RECOVERY_IDS,
    ],
    metadataInventory: {
      logicalPath: terrainMetadata.logicalPath,
      bytes: terrainMetadata.bytes,
      sha256: terrainMetadata.sha256,
      activeZones: clone(terrainMetadata.activeZones),
    },
    e147RecoveryInventory: {
      rows: RF_W049_INTERIOR_ZONE_IDS.map((zoneId) => {
        const row = recoveryRows.get(zoneId);
        return {
          zoneId,
          canonicalSceneId: row.canonicalSceneId,
          alias: row.alias,
          recoveryClass: row.recoveryClass,
          heightRecoverable: row.heightRecoverable,
          tinfoRecoverable: row.tinfoRecoverable,
          webTerrainMetadataPresent: row.webTerrainMetadataPresent,
          clientTerrainRegistered: row.clientTerrainRegistered,
          clientTerrainPackagePresent: row.clientTerrainPackagePresent,
          mutationAllowed: row.mutationAllowed,
        };
      }),
      summary: {
        activeInteriorRecoveryRows:
          e147Terrain.summary.activeInteriorRecoveryRows,
        clientRegistryIds: clone(
          e147Terrain.summary.clientRegistryIds,
        ),
        clientTerrainAbsentActiveInteriorCount: 11,
      },
    },
    w038Summary: clone(w038.summary),
    e147TransformLevelClientTerrainAbsence: {
      rows: 11,
      registered: 0,
      packagePresent: 0,
      canonicalSceneCount: 9,
      runtimeAuthority: false,
      collisionAuthority: false,
    },
  };
}

function deriveRoutes(evidence) {
  const w028 = requireObject(evidence.w028, 'W028 report');
  const rows = mapByZone(w028.zones, 'W028 zones');
  requireEqual(rows.size, 17, 'W028 zone count');
  requireDeepEqual(
    [...rows.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_ACTIVE_ZONE_IDS,
    'W028 active ids',
  );
  const routes = [];
  for (const zoneId of RF_W049_ACTIVE_ZONE_IDS) {
    const row = rows.get(zoneId);
    const plannedPath = requireArray(
      row.route?.plannedPath,
      `W028 ${zoneId}.plannedPath`,
    ).map(String);
    requireDeepEqual(
      plannedPath,
      RF_W049_EXPECTED_ROUTE_PATHS[zoneId],
      `W028 ${zoneId} plannedPath`,
    );
    requireDeepEqual(
      row.expectedPath.map(String),
      plannedPath,
      `W028 ${zoneId}.expectedPath`,
    );
    const requiresTicket =
      RF_W049_TICKET_REQUIRED_ZONE_IDS.includes(zoneId);
    if (requiresTicket) {
      requireEqual(
        row.route.ticket?.itemKey,
        '2031',
        `W028 ${zoneId}.ticket.itemKey`,
      );
      requireEqual(
        row.route.ticket.countBeforeRoute,
        1,
        `W028 ${zoneId}.ticket.before`,
      );
      requireEqual(
        row.route.ticket.countAfterRoute,
        0,
        `W028 ${zoneId}.ticket.after`,
      );
    } else {
      requireEqual(row.route.ticket, null, `W028 ${zoneId}.ticket`);
    }
    requireEqual(row.checks.routeReached, true, `W028 ${zoneId}.routeReached`);
    requireEqual(
      row.checks.fixedCameraContract,
      true,
      `W028 ${zoneId}.fixedCamera`,
    );
    routes.push({
      zoneId,
      zoneName: row.zoneName,
      category: row.category,
      starterVillageId: row.starterVillageId,
      startZoneId: String(row.startZoneId),
      plannedPath,
      ticket: row.route.ticket === null ? null : clone(row.route.ticket),
      routeText: row.route.routeText,
      routeReached: true,
      fixedCameraContract: true,
    });
  }
  const starterVillages = RF_W049_STARTER_VILLAGES.map((expected) => {
    const startRoute = routes.find(
      (route) => route.zoneId === expected.startZoneId,
    );
    requireCondition(
      Boolean(startRoute),
      `starter ${expected.id} 缺起始 zone`,
    );
    requireEqual(
      startRoute.starterVillageId,
      expected.id,
      `starter ${expected.id} 起点绑定`,
    );
    requireEqual(
      startRoute.zoneName,
      expected.zoneName,
      `starter ${expected.id} zoneName`,
    );
    return {
      id: startRoute.starterVillageId,
      startZoneId: startRoute.startZoneId,
      zoneName: startRoute.zoneName,
    };
  }).sort(
    (left, right) => Number(left.startZoneId) - Number(right.startZoneId),
  );
  requireDeepEqual(
    starterVillages,
    RF_W049_STARTER_VILLAGES.map((entry) => ({ ...entry })),
    'W028 starter villages',
  );
  requireEqual(
    w028.travelNetwork.nodes,
    17,
    'W028 travel network nodes',
  );
  requireEqual(
    w028.travelNetwork.edges,
    18,
    'W028 travel network edges',
  );
  requireEqual(
    w028.travelNetwork.starterVillages,
    3,
    'W028 travel network starter villages',
  );
  requireEqual(
    w028.travelNetwork.stats.zoningPointEdges,
    17,
    'W028 zoning edges',
  );
  requireEqual(
    w028.travelNetwork.stats.ticketRequiredEdges,
    1,
    'W028 ticket edges',
  );
  requireEqual(
    w028.travelNetwork.stats.ticketRequiredDirections,
    2,
    'W028 ticket directions',
  );
  requireEqual(w028.summary.passed, 17, 'W028 passed');
  requireEqual(w028.summary.routesVerified, 17, 'W028 routesVerified');
  requireEqual(
    w028.summary.crossRunPngByteEqual,
    false,
    'W028 cross run PNG byte equality',
  );
  return {
    zoneRoutes: routes,
    starterVillages,
    travelNetwork: {
      nodes: 17,
      edges: 18,
      zoningPointEdges: 17,
      ticketRequiredEdges: 1,
      ticketRequiredDirections: 2,
      webDerivedEdges: 0,
      perEdgeRowsInFrozenSlice: false,
      sourceEvidence: 'RF-W028-report-static-baseline',
    },
    parityBoundary: {
      routesVerified: 17,
      fixedCameraContracts: 17,
      withinRunPixelStable: w028.summary.withinRunPixelStable,
      crossRunChangedPixels: w028.summary.crossRunChangedPixels,
      crossRunChangedRatio: w028.summary.crossRunChangedRatio,
      crossRunPngByteEqual: false,
      originalPixelParityClaim: false,
    },
  };
}

function summarizeWaterScenario(scenario) {
  const capture = scenario.capture;
  if (capture) {
    return {
      captureMode: 'single',
      activeCapture: capture,
      offCapture: null,
      pixelDiff: null,
    };
  }
  return {
    captureMode: 'ab',
    activeCapture: scenario.waterOn,
    offCapture: scenario.waterOff,
    pixelDiff: clone(scenario.pixelDiff),
  };
}

function waterCaptureFields(capture) {
  const water = requireObject(
    capture?.waterAssets,
    'W037 waterAssets',
  );
  return {
    status: water.status,
    sceneCount: water.sceneCount,
    drawCalls: water.drawCalls,
    materialStateCounts: clone(water.materialStateCounts),
    depthStateCounts: clone(water.depthStateCounts),
    tristripsShapeCount: water.tristripsShapeCount,
    runtimeVisible: water.runtimeVisible,
    runtimeVisibleCount: water.runtimeVisibleCount,
    placementPolicy: water.placementDiagnostics.policy,
    eligibleEntryCount: water.placementDiagnostics.eligibleEntryCount,
    blockedEntryCount: water.placementDiagnostics.blockedEntryCount,
    blockedNifIds: clone(water.placementDiagnostics.blockedNifIds),
    blockers: clone(water.blockers),
    realtimeWaterWired: water.realtimeWaterWired,
    collisionWired: water.collisionWired,
    swimmingWired: water.swimmingWired,
    serverWaterEntities: water.serverWaterEntities,
    frameState: clone(capture.frameState),
  };
}

function deriveWater(evidence) {
  const w037 = requireObject(evidence.w037, 'W037 report');
  const scenarios = mapByZone(w037.scenarios, 'W037 scenarios');
  requireEqual(scenarios.size, 4, 'W037 scenario count');
  requireDeepEqual(
    [...scenarios.keys()].sort((left, right) => Number(left) - Number(right)),
    RF_W049_W037_COVERED_ZONE_IDS,
    'W037 covered ids',
  );
  requireEqual(w037.assertions !== null, true, 'W037 assertions');
  requireCondition(
    Object.keys(w037.assertions).length === 13
      && Object.values(w037.assertions).every((value) => value === true),
    'W037 assertions 13/13',
  );
  requireEqual(w037.summary.assertionsPassed, 13, 'W037 assertions passed');
  requireEqual(w037.summary.assertionsTotal, 13, 'W037 assertions total');
  requireEqual(w037.summary.scenarios, 4, 'W037 summary scenarios');
  requireEqual(w037.summary.screenshots, 6, 'W037 summary screenshots');
  const w028Rows = mapByZone(evidence.w028.zones, 'W028 zones');
  const rows = {};
  for (const zoneId of RF_W049_ACTIVE_ZONE_IDS) {
    if (RF_W049_W037_COVERED_ZONE_IDS.includes(zoneId)) {
      const scenario = scenarios.get(zoneId);
      const normalized = summarizeWaterScenario(scenario);
      const onFields = waterCaptureFields(normalized.activeCapture);
      const offFields = normalized.offCapture
        ? waterCaptureFields(normalized.offCapture)
        : null;
      for (const flag of [
        'realtimeWaterWired',
        'collisionWired',
        'swimmingWired',
        'serverWaterEntities',
      ]) {
        requireEqual(onFields[flag], false, `W037 ${zoneId}.${flag}`);
        if (offFields) {
          requireEqual(offFields[flag], false, `W037 ${zoneId}.off.${flag}`);
        }
      }
      rows[zoneId] = {
        status: onFields.status,
        evidenceSource: 'RF-W037',
        catalogCovered: true,
        captured: true,
        captureMode: normalized.captureMode,
        active: onFields,
        off: offFields
          ? {
            status: offFields.status,
            sceneCount: offFields.sceneCount,
            drawCalls: offFields.drawCalls,
            runtimeVisible: offFields.runtimeVisible,
            runtimeVisibleCount: offFields.runtimeVisibleCount,
            expectedBaselineError: offFields.status === 'error',
          }
          : null,
        pixelDiff: normalized.pixelDiff,
      };
    } else if (RF_W049_OUTDOOR_ZONE_IDS.includes(zoneId)) {
      const row = w028Rows.get(zoneId);
      requireEqual(
        row.expected.waterPlacementStatus,
        'wired-manifest-only',
        `W028 ${zoneId} water status`,
      );
      rows[zoneId] = {
        status: 'wired-manifest-only',
        evidenceSource: 'RF-W028-historical-before-W037',
        catalogCovered: false,
        w037Captured: false,
        runtimeVisible: false,
        runtimeVisibleCount: 0,
        catalogReferenceCount: row.expected.waterReferences,
        uniqueNifCount: row.expected.waterUniqueNifs,
        blocker: 'renderer-fetch-and-draw-and-W037-scope',
      };
    } else {
      rows[zoneId] = {
        status: 'not-applicable',
        evidenceSource: 'RF-W028-and-RF-W037-catalog-boundary',
        catalogCovered: false,
        w037Captured: false,
        applicable: false,
        reason: 'zone-not-in-modern-six-zone-water-catalog',
        runtimeVisible: null,
        runtimeVisibleCount: null,
        catalogReferenceCount: null,
        zeroIsNotCoverageEvidence: true,
      };
    }
  }
  requireEqual(rows['299'].active.sceneCount, 3, '299 water scenes');
  requireEqual(rows['299'].active.drawCalls, 27, '299 water draw calls');
  requireEqual(rows['299'].active.materialStateCounts.opaque, 0, '299 opaque');
  requireEqual(
    rows['299'].active.materialStateCounts.alphaBlended,
    27,
    '299 alpha',
  );
  requireEqual(
    rows['299'].active.depthStateCounts.writeEnabled,
    0,
    '299 depth write',
  );
  requireEqual(rows['299'].active.runtimeVisibleCount, 3, '299 visible');
  requireDeepEqual(
    rows['299'].active.blockedNifIds,
    ['w202', 'w203'],
    '299 blocked nifs',
  );
  requireEqual(rows['410'].status, 'blocked-placement', '410 water status');
  requireEqual(rows['410'].active.sceneCount, 0, '410 water scenes');
  requireEqual(rows['410'].active.runtimeVisibleCount, 0, '410 visible');
  requireEqual(rows['410'].active.blockedEntryCount, 8, '410 blocked');
  requireEqual(rows['499'].active.sceneCount, 8, '499 scenes');
  requireEqual(rows['499'].active.drawCalls, 13, '499 draw');
  requireEqual(rows['499'].active.materialStateCounts.opaque, 6, '499 opaque');
  requireEqual(
    rows['499'].active.materialStateCounts.alphaBlended,
    7,
    '499 alpha',
  );
  requireEqual(
    rows['499'].active.depthStateCounts.writeEnabled,
    6,
    '499 depth',
  );
  requireEqual(rows['499'].active.runtimeVisibleCount, 8, '499 visible');
  requireEqual(rows['499'].pixelDiff.changedPixels, 385_844, '499 pixels');
  requireEqual(
    rows['499'].pixelDiff.stronglyChangedPixels,
    371_835,
    '499 strong pixels',
  );
  requireEqual(rows['599'].active.sceneCount, 4, '599 scenes');
  requireEqual(rows['599'].active.drawCalls, 6, '599 draw');
  requireEqual(rows['599'].active.materialStateCounts.opaque, 0, '599 opaque');
  requireEqual(
    rows['599'].active.materialStateCounts.alphaBlended,
    6,
    '599 alpha',
  );
  requireEqual(
    rows['599'].active.depthStateCounts.writeEnabled,
    0,
    '599 depth',
  );
  requireEqual(rows['599'].active.tristripsShapeCount, 6, '599 tristrips');
  requireEqual(rows['599'].active.runtimeVisibleCount, 4, '599 visible');
  requireEqual(rows['599'].pixelDiff.changedPixels, 22_945, '599 pixels');
  requireEqual(
    rows['599'].pixelDiff.stronglyChangedPixels,
    20_776,
    '599 strong pixels',
  );
  return {
    rows,
    coveredZoneIds: [...RF_W049_W037_COVERED_ZONE_IDS],
    uncoveredZoneIds: [...RF_W049_W037_UNCOVERED_ZONE_IDS],
    uncoveredManifestOnlyZoneIds: ['199', '399'],
    notApplicableZoneIds: [...RF_W049_INTERIOR_ZONE_IDS],
    summary: {
      coveredCount: 4,
      uncoveredCount: 13,
      manifestOnlyCount: 2,
      notApplicableCount: 11,
      w037AssertionsPassed: 13,
      w037AssertionsTotal: 13,
      scenarios: 4,
      screenshots: 6,
      fixedRafTimestamp: w037.fixedRafTimestamp,
      realtimeWaterWired: false,
      collisionWired: false,
      swimmingWired: false,
      serverWaterEntities: false,
      originalPixelParityClaim: false,
      uncoveredIsNotZero: true,
    },
  };
}

function deriveMappingAndBridge(evidence) {
  const e148Contract = requireObject(
    evidence.e148Contract,
    'E148 original contract',
  );
  const policy = requireObject(
    e148Contract.terrainContract?.policy,
    'E148 terrain policy',
  );
  requireEqual(policy.staticArchiveAuthority, true, 'E148 archive authority');
  requireEqual(
    policy.clientRuntimeParityProven,
    false,
    'E148 client runtime parity',
  );
  requireEqual(
    policy.terrainRelocationApproved,
    false,
    'E148 terrain relocation',
  );
  const e148Bridge = requireObject(
    evidence.e148Bridge,
    'E148 bridge matrix',
  );
  const instances = requireArray(
    e148Bridge.instances,
    'E148 bridge instances',
  );
  requireEqual(instances.length, 52, 'E148 bridge instance count');
  const assets = requireArray(e148Bridge.assets, 'E148 bridge assets');
  requireEqual(assets.length, 25, 'E148 bridge asset count');
  const recomputedZoneCounts = {};
  for (const instance of instances) {
    recomputedZoneCounts[instance.zoneId] =
      (recomputedZoneCounts[instance.zoneId] ?? 0) + 1;
    for (const label of ['deck', 'pier', 'approachSlab']) {
      requireEqual(
        instance.semanticLabels[label],
        null,
        `E148 bridge instance ${instance.instanceId}.${label}`,
      );
    }
  }
  const recomputedAssetIds = [
    ...new Set(instances.map((instance) => instance.assetId)),
  ];
  requireEqual(recomputedAssetIds.length, 25, 'E148 bridge unique assets');
  requireDeepEqual(
    [...new Set(assets.map((asset) => asset.assetId))].sort(),
    [...recomputedAssetIds].sort(),
    'E148 bridge asset ids',
  );
  let assetInstanceCount = 0;
  let assetMatchFields = 0;
  let assetFieldComparisons = 0;
  let assetRawNifMismatchCount = 0;
  const assetRender = {
    primitiveCount: 0,
    vertexCount: 0,
    triangleCount: 0,
    materialBindingCount: 0,
  };
  const assetCollision = {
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
  };
  for (const asset of assets) {
    assetInstanceCount += asset.instanceCount;
    for (const [key, value] of Object.entries(asset.render)) {
      assetRender[key] += value;
    }
    for (const key of Object.keys(assetCollision)) {
      assetCollision[key] += asset.collision[key];
    }
    for (const label of ['deck', 'pier', 'approachSlab']) {
      requireEqual(
        asset.semanticLabels[label],
        null,
        `E148 bridge asset ${asset.assetId}.${label}`,
      );
    }
    const reconciliation = requireObject(
      asset.collisionRawNifReconciliation,
      `E148 asset ${asset.assetId} reconciliation`,
    );
    assetMatchFields += reconciliation.matchedFieldCount;
    assetFieldComparisons += reconciliation.reconciledFieldCount;
    assetRawNifMismatchCount += reconciliation.mismatchCount;
  }
  requireEqual(assetInstanceCount, 52, 'E148 asset instance sum');
  requireDeepEqual(
    Object.fromEntries(
      Object.entries(recomputedZoneCounts).sort(
        ([left], [right]) => Number(left) - Number(right),
      ),
    ),
    {
      199: 17,
      299: 15,
      399: 9,
      499: 8,
      599: 3,
    },
    'E148 bridge zone counts',
  );
  requireDeepEqual(
    e148Bridge.summary.zoneCounts,
    recomputedZoneCounts,
    'E148 summary zone counts',
  );
  requireDeepEqual(
    e148Bridge.summary.aggregate.render,
    assetRender,
    'E148 bridge render aggregate',
  );
  for (const [key, value] of Object.entries(assetCollision)) {
    requireEqual(
      e148Bridge.summary.aggregate.collision[key],
      value,
      `E148 bridge collision ${key}`,
    );
  }
  requireEqual(assetCollision.classifiedShapeCount, 5_426, '5426 classified');
  requireEqual(assetCollision.usableShapeCount, 5_115, '5115 usable');
  requireEqual(assetCollision.skippedShapeCount, 311, '311 skipped');
  requireEqual(
    assetCollision.classifiedShapeCount,
    assetCollision.usableShapeCount
      + assetCollision.skippedShapeCount,
    'collision split',
  );
  requireEqual(assetMatchFields, 350, 'E148 raw NIF match fields');
  requireEqual(assetFieldComparisons, 350, 'E148 raw NIF comparisons');
  requireEqual(assetRawNifMismatchCount, 0, 'E148 raw NIF mismatch');
  const collisionJoin = requireObject(
    e148Bridge.collisionJoin,
    'E148 collisionJoin',
  );
  requireDeepEqual(
    collisionJoin,
    {
      templateCount: 510,
      instanceCount: 12_339,
      uniqueInstanceIds: 12_339,
      mappedRowsSkipped: 534,
      missingMappingCount: 0,
      mismatchCount: 0,
    },
    'E148 collision join',
  );
  requireDeepEqual(
    e148Bridge.bridgeContract.semanticLabelContract,
    {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
      explanation:
        'Bridge identity is recorded only at the asset-class level; no deck, pier or approach-slab subpart label was inferred from names, ancestor tokens or shape bounds.',
    },
    'E148 semantic label contract',
  );
  return {
    e148ElevationEvidence: {
      terrainArchiveAuthority: 'A-static-server-zoned-archive-only',
      clientRuntimeParityProven: false,
      terrainRelocationApproved: false,
      formula: policy.bilinearFormula,
      rawTerrainZoneIds: e148Contract.terrainContract.zones.map(
        (zone) => zone.zoneId,
      ),
      rawTerrainFileCount: e148Contract.terrainContract.rawFiles.length,
    },
    bridgeSemantics: {
      candidateCount: instances.length,
      uniqueAssetCount: assets.length,
      classificationRule:
        e148Bridge.bridgeContract.classificationRule,
      classificationEvidenceGrade:
        e148Bridge.bridgeContract.classificationEvidenceGrade,
      zoneCounts: recomputedZoneCounts,
      semanticLabels: clone(RF_W049_SEMANTIC_BRIDGE_LABELS),
      semanticAuthority: false,
      runtimeCollisionAuthority: false,
      renderAggregate: assetRender,
      collisionAggregate: {
        ...assetCollision,
        usablePropagateValues:
          clone(e148Bridge.summary.collisionUsablePropagateValues),
        skippedPropagateValues:
          clone(e148Bridge.summary.collisionSkippedPropagateValues),
        skippedReasons:
          clone(e148Bridge.summary.collisionSkippedReasons),
      },
      rawNifReconciliation: {
        assetCount: assets.length,
        entryCount: assets.length,
        fieldComparisons: assetFieldComparisons,
        fieldMatchCount: assetMatchFields,
        templateMismatchCount: assetRawNifMismatchCount,
        rawNifRecomputeTemplateMismatchCount:
          e148Bridge.rawNifRecompute.templateMismatchCount,
        sourceMetadataMismatchCount:
          e148Bridge.rawNifRecompute.sourceMetadataMismatchCount,
      },
      collisionJoin: clone(collisionJoin),
      collisionAuthorityClaim: false,
      note:
        'name-rule candidates and collision templates are static inventory only; no authoritative blocking or subpart labels are inferred',
    },
  };
}

function buildActiveZoneRows({
  w036,
  resources,
  tobs,
  terrainAuthority,
  e144Grounding,
  routes,
  water,
}) {
  const w036Outdoor = mapByZone(
    w036.outdoorRows,
    'normalized W036 outdoor rows',
  );
  const w036Interior = mapByZone(
    w036.historicalNullInteriorRows,
    'normalized W036 interior rows',
  );
  const terrainRows = mapByZone(
    terrainAuthority.rows,
    'normalized terrain rows',
  );
  const routesByZone = mapByZone(
    routes.zoneRoutes,
    'normalized route rows',
  );
  const modelByZone = mapByZone(
    resources.canonicalScenes,
    'canonical model rows',
  );
  const tobByZone = mapByZone(
    tobs.canonicalScenes,
    'canonical TOB rows',
  );
  return RF_W049_ACTIVE_ZONE_IDS.map((zoneId) => {
    const category = RF_W049_OUTDOOR_ZONE_IDS.includes(zoneId)
      ? 'outdoor'
      : 'interior';
    const terrain = terrainRows.get(zoneId);
    const route = routesByZone.get(zoneId);
    if (category === 'outdoor') {
      const row = w036Outdoor.get(zoneId);
      return {
        zoneId,
        zoneName: route.zoneName,
        category,
        canonicalSceneId: null,
        isAlias: false,
        terrain,
        resources: null,
        resourceScope: 'outdoor-mapped-scene-records-not-canonical-indoor-model',
        tob: null,
        outdoorGrounding: {
          rawTotal: row.rawTotal,
          mappedTotal: row.mappedTotal,
          rawExceptions: row.rawExceptions,
          diagnosticOnlyRecords: row.diagnosticOnlyRecords,
          layerTotals: clone(row.layerTotals),
          classificationCounts: clone(row.classificationCounts),
          grounding: clone(row.grounding),
          disposition: row.disposition,
        },
        w036Historical: {
          auditStatus: row.auditStatus,
          mappedBaselineZone: true,
          countsPresent: true,
          classificationCountsPresent: true,
          groundingPresent: true,
          preservedNullForInterior: false,
        },
        indoorGrounding: null,
        route,
        water: clone(water.rows[zoneId]),
      };
    }
    const canonicalSceneId = RF_W049_ALIAS_MAP[zoneId] ?? zoneId;
    return {
      zoneId,
      zoneName: route.zoneName,
      category,
      canonicalSceneId,
      isAlias: canonicalSceneId !== zoneId,
      terrain,
      resources: clone(e144Grounding.interiorDetails[zoneId].resources),
      resourceScope: 'canonical-indoor-model-scene',
      tob: {
        sourceZoneId: canonicalSceneId,
        allRecordCount: tobByZone.get(canonicalSceneId).allRecordCount,
        ...clone(e144Grounding.interiorDetails[zoneId].tob),
        bridgeTokenMatchCount:
          modelByZone.get(canonicalSceneId).bridgeTokenMatchCount,
      },
      outdoorGrounding: null,
      w036Historical: {
        auditStatus: w036Interior.get(zoneId).auditStatus,
        mappedBaselineZone: false,
        countsPresent: false,
        classificationCountsPresent: false,
        groundingPresent: false,
        counts: null,
        classificationCounts: null,
        grounding: null,
        preservedNullForInterior: true,
      },
      indoorGrounding: clone(e144Grounding.interiorDetails[zoneId]),
      route,
      water: clone(water.rows[zoneId]),
    };
  });
}

function buildSummary({
  activeRows,
  resources,
  tobs,
  terrainAuthority,
  w036,
  e144Grounding,
  routes,
  water,
  bridge,
}) {
  return {
    activeZones: 17,
    outdoorZones: 6,
    interiorZones: 11,
    canonicalInteriorScenes: 9,
    aliasRoutes: 2,
    shadowZonesExcluded: 1,
    terrainPresent: 13,
    terrainMissing: 4,
    authoritativeZeroZones: 1,
    heightOnlyRecoveryNotPromoted: 2,
    w036RawRecords: w036.rawReconciliation.rawRecords,
    w036MappedRecords: w036.rawReconciliation.mappedRecords,
    w036MismatchCandidates: w036.mapping.mismatchCandidates,
    w036TerrainAnchoredOrigin: w036.mapping.terrainAnchoredOrigin,
    w036SourceElevationAuthoritative:
      w036.mapping.sourceElevationAuthoritative,
    w036AabbOverlapCandidates: w036.mapping.boundsOverlapCandidates,
    w036HistoricalNullInteriors:
      w036.historicalNullInteriorRows.length,
    interiorAabbOverlapCandidates:
      e144Grounding.footprint.overlapCount,
    interiorAabbOverflowCandidates:
      e144Grounding.footprint.overflowCount,
    interiorType4References: e144Grounding.type4.nonModernRecordCount,
    interiorNpcOver10: e144Grounding.npc.over10,
    interiorNpcFloating: e144Grounding.npc.floatingCandidates,
    interiorNpcEmbedded: e144Grounding.npc.embeddedCandidates,
    interiorPatrolOver10: e144Grounding.patrol.over10,
    canonicalModelPrimitives: resources.canonicalTotals.primitiveCount,
    canonicalModelVertices: resources.canonicalTotals.vertexCount,
    canonicalModelTriangles: resources.canonicalTotals.triangleCount,
    canonicalUsedTextures: resources.canonicalTotals.usedTextureCount,
    tobAllRecords: tobs.totals.allRecordCount,
    tobKnownLayoutRecords: tobs.totals.knownLayoutRecordCount,
    tobValidInBoundsRecords: tobs.totals.validInBoundsRecordCount,
    tobInvalidCoordinateRecords:
      tobs.totals.invalidCoordinateRecordCount,
    tobUnknownTypeRecords: tobs.totals.unknownTypeRecordCount,
    routesVerified: 17,
    starterVillages: routes.starterVillages.length,
    travelGraphNodes: routes.travelNetwork.nodes,
    travelGraphEdges: routes.travelNetwork.edges,
    waterCoveredZones: water.summary.coveredCount,
    waterUncoveredZones: water.summary.uncoveredCount,
    waterNotApplicableZones: water.summary.notApplicableCount,
    waterManifestOnlyZones: water.summary.manifestOnlyCount,
    bridgeCandidates: bridge.bridgeSemantics.candidateCount,
    bridgeUniqueAssets: bridge.bridgeSemantics.uniqueAssetCount,
    bridgeSemanticLabelsNull: true,
    bridgeCollisionClassifiedShapes:
      bridge.bridgeSemantics.collisionAggregate.classifiedShapeCount,
    bridgeCollisionUsableShapes:
      bridge.bridgeSemantics.collisionAggregate.usableShapeCount,
    bridgeCollisionSkippedShapes:
      bridge.bridgeSemantics.collisionAggregate.skippedShapeCount,
    bridgeCollisionTemplates:
      bridge.bridgeSemantics.collisionJoin.templateCount,
    bridgeCollisionInstances:
      bridge.bridgeSemantics.collisionJoin.instanceCount,
    activeZoneRows: activeRows.length,
    terrainAuthorityRows: terrainAuthority.rows.length,
  };
}

function buildInputsDocument(frozenInputs) {
  const identities = frozenInputs.identities.map((entry) => ({
    group: entry.group,
    role: entry.role,
    logicalPath: entry.logicalPath,
    format: entry.format,
    bytes: entry.bytes,
    sha256: entry.sha256,
  }));
  const aggregate = computeRf049InputAggregate(identities);
  requireDeepEqual(
    aggregate,
    {
      exactFileCount: frozenInputs.exactFileCount,
      aggregateBytes: frozenInputs.aggregateBytes,
      aggregateManifestSha256:
        frozenInputs.aggregateManifestSha256,
      manifestRule: frozenInputs.manifestRule,
    },
    'inputs aggregate',
  );
  return {
    exactFileCount: aggregate.exactFileCount,
    aggregateBytes: aggregate.aggregateBytes,
    aggregateManifestSha256: aggregate.aggregateManifestSha256,
    manifestRule: aggregate.manifestRule,
    groupCounts: Object.fromEntries(
      RF_W049_FROZEN_INPUT_GROUPS.map((group) => [
        group.id,
        group.files.length,
      ]),
    ),
    identities,
  };
}

export function buildRfW049Contract({
  frozenInputs = loadRf049FrozenInputs(),
  documents = frozenInputs.documents,
} = {}) {
  const { evidence, raw } = assertDocumentShape(documents);
  const w036 = deriveW036(evidence, raw);
  const resources = deriveResources(raw, evidence);
  const tobs = deriveTobs(raw, evidence);
  const transforms = deriveTransforms(evidence, raw);
  const e144Grounding = deriveE144Grounding(
    evidence,
    raw,
    resources,
    tobs,
  );
  const terrainAuthority = deriveTerrainAuthority(
    evidence,
    raw,
    resources,
  );
  const routes = deriveRoutes(evidence);
  const water = deriveWater(evidence);
  const bridge = deriveMappingAndBridge(evidence);
  const activeZoneRows = buildActiveZoneRows({
    w036,
    resources,
    tobs,
    terrainAuthority,
    e144Grounding,
    routes,
    water,
  });
  const summary = buildSummary({
    activeRows: activeZoneRows,
    resources,
    tobs,
    terrainAuthority,
    w036,
    e144Grounding,
    routes,
    water,
    bridge,
  });
  const contract = {
    schema: RF_W049_CONTRACT_SCHEMA,
    schemaVersion: 1,
    evidenceId: 'RF-W049',
    workItem: RF_W049_WORK_ITEM,
    issue: RF_W049_ISSUE,
    issueNumber: RF_W049_ISSUE_NUMBER,
    issueStatus: RF_W049_ISSUE_STATUS,
    issueBackfillNote: RF_W049_ISSUE_BACKFILL_NOTE,
    round: RF_W049_ROUND,
    date: RF_W049_DATE,
    generatedAt: RF_W049_GENERATED_AT,
    status: RF_W049_STATUS,
    title:
      'RF-W049 17 Active Zone 接地与地图证据对齐静态 QA 合同',
    evidenceMode: 'static-frozen-recomputation',
    staticOnly: true,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    productIntegrationApplied: false,
    workRecord: {
      path: RF_W049_WORK_RECORD_PATH,
      issuePlaceholder: false,
      rootBackfilled: true,
    },
    sourceEvidenceIds: [...RF_W049_SOURCE_EVIDENCE_IDS],
    summary,
    inputs: buildInputsDocument(frozenInputs),
    activeSet: {
      activeZoneIds: [...RF_W049_ACTIVE_ZONE_IDS],
      outdoorZoneIds: [...RF_W049_OUTDOOR_ZONE_IDS],
      interiorZoneIds: [...RF_W049_INTERIOR_ZONE_IDS],
      canonicalSceneIds: [...RF_W049_CANONICAL_SCENE_IDS],
      aliasMap: { ...RF_W049_ALIAS_MAP },
      shadowZoneIds: [...RF_W049_SHADOW_ZONE_IDS],
      shadowExcludedFromActiveVisualSet: true,
      activeCount: 17,
      outdoorCount: 6,
      interiorCount: 11,
      canonicalSceneCount: 9,
      aliasRouteCount: 2,
      shadowExcludedCount: 1,
    },
    terrainAuthority,
    resources,
    tob: tobs,
    transforms,
    w036: {
      ...w036,
      historicalNullInteriorRows: w036.historicalNullInteriorRows,
    },
    e144InteriorGrounding: e144Grounding,
    routes,
    water,
    ...bridge,
    activeZones: activeZoneRows,
    runtimeBoundary: {
      freshBrowserUsed: false,
      sshUsed: false,
      networkUsed: false,
      serviceStarted: false,
      clientExecuted: false,
      originalClientExecuted: false,
      gitWritePerformed: false,
      sharedIndexModified: false,
      versionModified: false,
      issueCreated: false,
      productSourceModified: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      authoritativeCollisionApplied: false,
      semanticBridgeLabelsInferred: false,
      terrainFabricated: false,
      fallbackZeroPromotedToTerrain: false,
      runtimeExecutionClaim: false,
      originalParityClaim: false,
    },
    failurePolicy: {
      missingTerrain: {
        terrainAvailable: false,
        terrain: null,
        blocker: 'server-terrain-missing',
        fallbackZeroApplied: false,
        heightOnlyRecoveryPromoted: false,
      },
      bridge: {
        semanticLabels: null,
        runtimeCollisionAuthority: false,
        inferredFromName: false,
      },
      w036HistoricalInteriorNull: {
        preserveNull: true,
        zeroSubstitutionAllowed: false,
      },
      waterUncovered: {
        notApplicableOrManifestOnly: true,
        zeroSubstitutionAllowed: false,
      },
      runtimeClaims: {
        failClosedUnlessFreshRuntimeEvidence: true,
        originalParityClaim: false,
      },
    },
    residualIds: RF_W049_RESIDUAL_SPECS.map((entry) => entry.id),
    frozenSourcePointers: {
      evidence: clone(EVIDENCE_PATHS),
      modelDirectory: 'gayax-web/imports/gayax-etc-zones/models',
      tobDirectory: 'gayax-web/imports/gayax-client/map/tob',
      terrainMetadata: 'gayax-web/imports/gayax-terrain.json',
    },
    boundaries: [
      '本轮复算冻结文件、原始模型 JSON、TOB 与地形元数据，并交叉校验既有证据摘要。',
      'W036 interior 历史 null 行原样保留，不改写既有产物。',
      '120/220/320/520 缺 server terrain 时 terrain 必须为 null 且 fallbackZeroApplied=false；410 的零值来自 returnCode=2 权威 base height。',
      'AABB overlap/overflow 仅为 C 级筛查，不代表三角碰撞、可见穿模或已批准位移。',
      'E147/E148 桥与变换证据为静态候选，不构成原版运行态或碰撞权威。',
      'W037 仅覆盖四区，其余 13 区不得折算为水体为零。',
      '未修改产品源码、资源、共享索引、版本、Issue、Git 或既有证据。',
    ],
  };
  assertRfW049ContractInvariants(contract);
  return contract;
}

export function buildRfW049ResidualRegister({
  contract = null,
} = {}) {
  const priorFamilies = [
    {
      id: 'E144',
      source: 'E144 evidence residual ledger',
      residuals: [
        'E144-R01',
        'E144-R02',
        'E144-R03',
        'E144-R04',
        'E144-R05',
        'E144-R06',
        'E144-R07',
        'E144-R08',
      ],
    },
    {
      id: 'E147',
      source: 'E147 evidence residual ledger',
      residuals: ['E147-R01', 'E147-R02', 'E147-R03', 'E147-R06'],
    },
    {
      id: 'E148',
      source: 'E148 evidence residual ledger',
      residuals: [
        'E148-R01',
        'E148-R02',
        'E148-R03',
        'E148-R04',
        'E148-R05',
      ],
    },
    {
      id: 'RF-W036',
      source: 'RF-W036 report residual ledger',
      residuals: [
        'RF-W036-R01',
        'RF-W036-R02',
        'RF-W036-R03',
        'RF-W036-R04',
        'RF-W036-R05',
        'RF-W036-R06',
        'RF-W036-R07',
        'RF-W036-R08',
      ],
    },
    {
      id: 'RF-W038',
      source: 'RF-W038 entry server/client/jump residual ledger',
      residuals: [
        'RF-W038-R01',
        'RF-W038-R02',
        'RF-W038-R03',
        'RF-W038-R04',
        'RF-W038-R05',
      ],
    },
    {
      id: 'RF-W037',
      source: 'RF-W037 report residual strings',
      residuals: [
        'RF-W037-R01',
        'RF-W037-R02',
        'RF-W037-R03',
        'RF-W037-R04',
        'RF-W037-R05',
        'RF-W037-R06',
      ],
      supersessionNote:
        'W028 historical water runtimeVisible=0/27 is retained as an immutable report row; W037 supplies newer four-zone material/runtime evidence without closing realtime water.',
    },
    {
      id: 'RF-W028',
      source: 'RF-W028 report residual ledger',
      residuals: [
        'RF-W028-R01',
        'RF-W028-R02',
        'RF-W028-R03',
        'RF-W028-R04',
        'RF-W028-R05',
      ],
    },
  ];
  const residuals = RF_W049_RESIDUAL_SPECS.map((entry) => ({
    ...entry,
    workItem: RF_W049_WORK_ITEM,
    status: 'open',
    evidenceRefs: contract ? [
      `summary.activeZones=${contract.summary.activeZoneRows}`,
      `summary.terrainMissing=${contract.summary.terrainMissing}`,
      `summary.w036MismatchCandidates=${contract.summary.w036MismatchCandidates}`,
      `summary.bridgeCollisionCandidateScope=${contract.summary.bridgeCollisionClassifiedShapes}`,
    ] : [],
    failureFallback:
      '保留当前安全基线、具名 blocker 与 null；禁止伪造证据、折算为零或提升运行态声明。',
  }));
  return {
    schema: RF_W049_RESIDUAL_REGISTER_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W049_WORK_ITEM,
    issue: RF_W049_ISSUE,
    issueNumber: RF_W049_ISSUE_NUMBER,
    issueStatus: RF_W049_ISSUE_STATUS,
    issueBackfillNote: RF_W049_ISSUE_BACKFILL_NOTE,
    round: RF_W049_ROUND,
    date: RF_W049_DATE,
    generatedAt: RF_W049_GENERATED_AT,
    status: 'open-residuals-preserved',
    summary: {
      residualCount: residuals.length,
      openCount: residuals.length,
      closedCount: 0,
      priorFamilyCount: priorFamilies.length,
      priorResidualEntryCount: sum(
        priorFamilies.map((family) => family.residuals.length),
      ),
      runtimeExecutionClaim: false,
      originalParityClaim: false,
    },
    residuals,
    priorResidualFamilies: priorFamilies,
    failureAndFallbackRules: [
      '冻结输入字节、SHA-256 或聚合哈希任一不符时，不写产物、不覆盖既有 exact-set。',
      '四分缺失地形族不得写入 terrainAvailable=true 或 terrain 对象，fallbackZeroApplied=false 必须保持。',
      '410 权威零必须同时满足 terrainAvailable=true、returnCode=2、usedCode2=true、appliedBaseHeightWorld=0。',
      'W036 11 个 interior 历史 null 行不得改写为 0；AABB 筛查不得写成碰撞或可见穿模。',
      '桥 semantic labels 必须保持 deck/pier/approachSlab=null，不得从名称推断。',
      '13 个未覆盖 W037 的区不得折算水体为零；固定帧结果不得提升为原版像素 1:1。',
      '输出目录必须精确包含 4 文件且无额外/缺失/符号链接/非普通文件；失败时保留旧基线。',
    ],
  };
}

export function assertRfW049ContractInvariants(contract) {
  requireObject(contract, 'contract');
  requireEqual(contract.schema, RF_W049_CONTRACT_SCHEMA, 'schema');
  requireEqual(contract.schemaVersion, 1, 'schemaVersion');
  requireEqual(contract.workItem, RF_W049_WORK_ITEM, 'workItem');
  requireEqual(contract.issue, RF_W049_ISSUE, 'issue');
  requireEqual(contract.issueNumber, RF_W049_ISSUE_NUMBER, 'issueNumber');
  requireEqual(contract.issueStatus, RF_W049_ISSUE_STATUS, 'issueStatus');
  requireEqual(contract.round, RF_W049_ROUND, 'round');
  requireEqual(contract.date, RF_W049_DATE, 'date');
  requireEqual(contract.generatedAt, RF_W049_GENERATED_AT, 'generatedAt');
  requireEqual(contract.staticOnly, true, 'staticOnly');
  requireEqual(contract.runtimeExecutionClaim, false, 'runtimeExecutionClaim');
  requireEqual(contract.originalParityClaim, false, 'originalParityClaim');
  requireEqual(
    contract.productIntegrationApplied,
    false,
    'productIntegrationApplied',
  );
  requireEqual(contract.workRecord?.path, RF_W049_WORK_RECORD_PATH, 'workRecord');
  requireEqual(contract.workRecord?.issuePlaceholder, false, 'workRecord issue');
  requireEqual(contract.workRecord?.rootBackfilled, true, 'workRecord backfill');
  requireDeepEqual(
    contract.activeSet.activeZoneIds,
    RF_W049_ACTIVE_ZONE_IDS,
    'active ids',
  );
  requireDeepEqual(
    contract.activeSet.outdoorZoneIds,
    RF_W049_OUTDOOR_ZONE_IDS,
    'outdoor ids',
  );
  requireDeepEqual(
    contract.activeSet.interiorZoneIds,
    RF_W049_INTERIOR_ZONE_IDS,
    'interior ids',
  );
  requireDeepEqual(
    contract.activeSet.canonicalSceneIds,
    RF_W049_CANONICAL_SCENE_IDS,
    'canonical ids',
  );
  requireDeepEqual(
    contract.activeSet.aliasMap,
    { ...RF_W049_ALIAS_MAP },
    'alias map',
  );
  requireDeepEqual(
    contract.activeSet.shadowZoneIds,
    ['420'],
    'shadow ids',
  );
  requireCondition(
    !contract.activeZones.some((row) => row.zoneId === '420'),
    'shadow 420 不得进入 activeZones',
  );
  requireEqual(contract.inputs.exactFileCount, 30, 'input count');
  requireEqual(contract.inputs.aggregateBytes, 101_486_381, 'input bytes');
  requireEqual(
    contract.inputs.aggregateManifestSha256,
    RF_W049_FROZEN_INPUT_AGGREGATE_SHA256,
    'input aggregate sha',
  );
  requireEqual(contract.inputs.identities.length, 30, 'input identities');
  requireEqual(contract.tob.totals.allRecordCount, 1_183, 'TOB all');
  requireEqual(
    contract.tob.totals.knownLayoutRecordCount,
    904,
    'TOB known',
  );
  requireEqual(
    contract.tob.totals.validInBoundsRecordCount,
    899,
    'TOB valid',
  );
  requireEqual(
    contract.tob.totals.invalidCoordinateRecordCount,
    5,
    'TOB invalid',
  );
  requireEqual(
    contract.tob.totals.unknownTypeRecordCount,
    279,
    'TOB unknown',
  );
  requireEqual(contract.tob.invalidRecords.length, 5, 'TOB invalid rows');
  requireEqual(
    contract.resources.canonicalTotals.primitiveCount,
    12_000,
    'model primitives',
  );
  requireEqual(
    contract.resources.canonicalTotals.vertexCount,
    1_048_758,
    'model vertices',
  );
  requireEqual(
    contract.resources.canonicalTotals.triangleCount,
    727_206,
    'model triangles',
  );
  requireEqual(
    contract.resources.activeRouteTotals.primitiveCount,
    12_226,
    'route primitives',
  );
  requireEqual(
    contract.resources.bridgeTokenScan.canonicalModelMatchCount,
    0,
    'canonical bridge token count',
  );
  requireEqual(contract.terrainAuthority.rows.length, 17, 'terrain rows');
  for (const row of contract.terrainAuthority.rows) {
    requireEqual(row.fallbackZeroApplied, false, `${row.zoneId} fallback`);
    if (row.e147Recovery) {
      requireEqual(
        row.e147Recovery.mutationAllowed,
        false,
        `${row.zoneId} E147 mutationAllowed`,
      );
    }
    if (RF_W049_SERVER_TERRAIN_MISSING_IDS.includes(row.zoneId)) {
      requireEqual(row.terrainAvailable, false, `${row.zoneId} availability`);
      requireEqual(row.terrain, null, `${row.zoneId} terrain null`);
      requireEqual(
        row.blocker,
        'server-terrain-missing',
        `${row.zoneId} blocker`,
      );
      requireEqual(row.returnCode, null, `${row.zoneId} returnCode`);
      requireEqual(row.usedCode2, false, `${row.zoneId} usedCode2`);
      requireEqual(
        row.appliedBaseHeightWorld,
        null,
        `${row.zoneId} appliedBaseHeightWorld`,
      );
    } else {
      requireEqual(row.terrainAvailable, true, `${row.zoneId} availability`);
      requireCondition(row.terrain !== null, `${row.zoneId} terrain object`);
      requireEqual(row.returnCode, 2, `${row.zoneId} returnCode`);
      requireEqual(row.usedCode2, true, `${row.zoneId} usedCode2`);
      requireEqual(row.blocker, null, `${row.zoneId} blocker`);
    }
    if (row.zoneId === '410') {
      requireEqual(row.terrainAvailable, true, '410 terrain');
      requireEqual(row.terrain !== null, true, '410 terrain object');
      requireEqual(row.returnCode, 2, '410 returnCode');
      requireEqual(row.usedCode2, true, '410 usedCode2');
      requireEqual(row.appliedBaseHeightWorld, 0, '410 base height');
      requireEqual(row.blocker, null, '410 blocker');
      requireEqual(row.fallbackZeroApplied, false, '410 fallback');
      requireEqual(
        row.zeroAuthority,
        'authoritative-base-height-code2-zero',
        '410 zero authority',
      );
    }
    if (['220', '320'].includes(row.zoneId)) {
      requireEqual(
        row.heightOnlyRecoveryNotPromoted,
        true,
        `${row.zoneId} height-only flag`,
      );
      requireEqual(row.terrainAvailable, false, `${row.zoneId} no promotion`);
    }
  }
  requireEqual(
    contract.w036.historicalNullInteriorRows.length,
    11,
    'W036 null rows',
  );
  for (const row of contract.w036.historicalNullInteriorRows) {
    requireEqual(row.counts, null, `W036 ${row.zoneId} counts`);
    requireEqual(
      row.classificationCounts,
      null,
      `W036 ${row.zoneId} classification`,
    );
    requireEqual(row.grounding, null, `W036 ${row.zoneId} grounding`);
  }
  requireEqual(contract.w036.rawReconciliation.rawRecords, 13_272, 'W036 raw');
  requireEqual(
    contract.w036.rawReconciliation.mappedRecords,
    12_873,
    'W036 mapped',
  );
  requireEqual(
    contract.w036.mapping.mismatchCandidates,
    4_558,
    'W036 mismatches',
  );
  requireEqual(
    contract.w036.mapping.terrainAnchoredOrigin,
    3_675,
    'W036 anchored',
  );
  requireEqual(
    contract.w036.mapping.sourceElevationAuthoritative,
    883,
    'W036 source elevation',
  );
  requireEqual(
    contract.w036.mapping.runtimeCorrectionApplied,
    false,
    'W036 runtime correction',
  );
  requireEqual(
    contract.w036.mapping.assetRelocationApplied,
    0,
    'W036 relocation',
  );
  requireEqual(
    contract.e144InteriorGrounding.footprint.overlapCount,
    2_760,
    'E144 overlaps',
  );
  requireEqual(
    contract.e144InteriorGrounding.footprint.overflowCount,
    10,
    'E144 overflows',
  );
  requireEqual(
    contract.e144InteriorGrounding.type4.nonModernRecordCount,
    64,
    'E144 type4',
  );
  requireEqual(
    contract.e144InteriorGrounding.semanticBridge.value,
    null,
    'E144 semantic bridge',
  );
  requireEqual(
    contract.e144InteriorGrounding.npc.over10,
    17,
    'E144 NPC over10',
  );
  requireEqual(
    contract.e144InteriorGrounding.npc.floatingCandidates,
    20,
    'E144 NPC floating',
  );
  requireEqual(
    contract.e144InteriorGrounding.npc.embeddedCandidates,
    1,
    'E144 NPC embedded',
  );
  requireEqual(
    contract.e144InteriorGrounding.patrol.over10,
    1,
    'E144 patrol over10',
  );
  requireEqual(
    contract.w036.reportConsistency.summaryExplicitlyUnauditedActiveInteriors,
    11,
    'W036 unaudited interiors',
  );
  requireEqual(contract.routes.zoneRoutes.length, 17, 'route count');
  requireEqual(contract.routes.starterVillages.length, 3, 'starter count');
  requireEqual(contract.routes.travelNetwork.nodes, 17, 'graph nodes');
  requireEqual(contract.routes.travelNetwork.edges, 18, 'graph edges');
  requireEqual(
    contract.routes.parityBoundary.crossRunChangedPixels,
    2_487,
    'W028 pixel delta',
  );
  requireEqual(
    contract.routes.parityBoundary.crossRunPngByteEqual,
    false,
    'W028 byte equality',
  );
  for (const route of contract.routes.zoneRoutes) {
    requireDeepEqual(
      route.plannedPath,
      RF_W049_EXPECTED_ROUTE_PATHS[route.zoneId],
      `route ${route.zoneId}`,
    );
    if (RF_W049_TICKET_REQUIRED_ZONE_IDS.includes(route.zoneId)) {
      requireEqual(route.ticket?.itemKey, '2031', `route ${route.zoneId} ticket`);
    } else {
      requireEqual(route.ticket, null, `route ${route.zoneId} ticket`);
    }
  }
  requireEqual(contract.water.summary.coveredCount, 4, 'water covered');
  requireEqual(contract.water.summary.uncoveredCount, 13, 'water uncovered');
  requireEqual(
    contract.water.summary.manifestOnlyCount,
    2,
    'water manifest only',
  );
  requireEqual(
    contract.water.summary.notApplicableCount,
    11,
    'water not applicable',
  );
  for (const zoneId of RF_W049_W037_UNCOVERED_ZONE_IDS) {
    requireEqual(
      contract.water.rows[zoneId].catalogCovered,
      false,
      `water ${zoneId} catalog covered`,
    );
    requireEqual(
      contract.water.rows[zoneId].w037Captured,
      false,
      `water ${zoneId} captured`,
    );
  }
  requireEqual(
    contract.water.summary.realtimeWaterWired,
    false,
    'water realtime',
  );
  requireEqual(contract.water.summary.collisionWired, false, 'water collision');
  requireEqual(contract.water.summary.swimmingWired, false, 'water swim');
  requireEqual(
    contract.water.summary.serverWaterEntities,
    false,
    'water server entities',
  );
  requireEqual(
    contract.bridgeSemantics.candidateCount,
    52,
    'bridge candidates',
  );
  requireEqual(
    contract.bridgeSemantics.uniqueAssetCount,
    25,
    'bridge assets',
  );
  requireDeepEqual(
    contract.bridgeSemantics.semanticLabels,
    RF_W049_SEMANTIC_BRIDGE_LABELS,
    'bridge labels',
  );
  requireEqual(
    contract.bridgeSemantics.runtimeCollisionAuthority,
    false,
    'bridge collision authority',
  );
  requireEqual(
    contract.bridgeSemantics.collisionAggregate.classifiedShapeCount,
    5_426,
    'bridge collision classified',
  );
  requireEqual(
    contract.bridgeSemantics.collisionAggregate.usableShapeCount,
    5_115,
    'bridge collision usable',
  );
  requireEqual(
    contract.bridgeSemantics.collisionAggregate.skippedShapeCount,
    311,
    'bridge collision skipped',
  );
  requireEqual(
    contract.bridgeSemantics.collisionJoin.templateCount,
    510,
    'bridge templates',
  );
  requireEqual(
    contract.bridgeSemantics.collisionJoin.instanceCount,
    12_339,
    'bridge instances',
  );
  requireEqual(
    contract.transforms.originalLoaderBoundary.ordinaryLoaderSamplesTerrain,
    false,
    'ordinary loader terrain',
  );
  requireEqual(
    contract.transforms.originalLoaderBoundary.type7LoaderSamplesTerrain,
    false,
    'type7 loader terrain',
  );
  requireEqual(
    contract.transforms.originalLoaderBoundary.productChangesAuthorized,
    false,
    'product changes',
  );
  requireEqual(
    contract.transforms.presentationPolicy.authoritativeCollision,
    false,
    'presentation collision',
  );
  requireEqual(contract.activeZones.length, 17, 'active rows');
  requireDeepEqual(
    contract.residualIds,
    RF_W049_RESIDUAL_SPECS.map((entry) => entry.id),
    'residual ids',
  );
  for (const [key, value] of Object.entries({
    freshBrowserUsed: contract.runtimeBoundary.freshBrowserUsed,
    sshUsed: contract.runtimeBoundary.sshUsed,
    networkUsed: contract.runtimeBoundary.networkUsed,
    serviceStarted: contract.runtimeBoundary.serviceStarted,
    clientExecuted: contract.runtimeBoundary.clientExecuted,
    originalClientExecuted: contract.runtimeBoundary.originalClientExecuted,
    gitWritePerformed: contract.runtimeBoundary.gitWritePerformed,
    sharedIndexModified: contract.runtimeBoundary.sharedIndexModified,
    versionModified: contract.runtimeBoundary.versionModified,
    issueCreated: contract.runtimeBoundary.issueCreated,
    productSourceModified: contract.runtimeBoundary.productSourceModified,
    runtimeCorrectionApplied: contract.runtimeBoundary.runtimeCorrectionApplied,
    authoritativeCollisionApplied:
      contract.runtimeBoundary.authoritativeCollisionApplied,
    semanticBridgeLabelsInferred:
      contract.runtimeBoundary.semanticBridgeLabelsInferred,
    terrainFabricated: contract.runtimeBoundary.terrainFabricated,
    fallbackZeroPromotedToTerrain:
      contract.runtimeBoundary.fallbackZeroPromotedToTerrain,
    runtimeExecutionClaim: contract.runtimeBoundary.runtimeExecutionClaim,
    originalParityClaim: contract.runtimeBoundary.originalParityClaim,
  })) {
    requireEqual(value, false, `runtimeBoundary.${key}`);
  }
  requireEqual(
    contract.runtimeBoundary.assetRelocationApplied,
    0,
    'runtimeBoundary.assetRelocationApplied',
  );
  return true;
}

export function assertRfW049ResidualRegisterInvariants(
  register,
  contract = null,
) {
  requireObject(register, 'residual register');
  requireEqual(register.schema, RF_W049_RESIDUAL_REGISTER_SCHEMA, 'schema');
  requireEqual(register.workItem, RF_W049_WORK_ITEM, 'workItem');
  requireEqual(register.issue, RF_W049_ISSUE, 'issue placeholder');
  requireEqual(register.issueNumber, RF_W049_ISSUE_NUMBER, 'issueNumber');
  requireEqual(register.round, RF_W049_ROUND, 'round');
  requireEqual(register.date, RF_W049_DATE, 'date');
  requireEqual(register.generatedAt, RF_W049_GENERATED_AT, 'generatedAt');
  requireEqual(
    register.residuals.length,
    RF_W049_RESIDUAL_SPECS.length,
    'residual count',
  );
  requireEqual(register.summary.residualCount, 8, 'summary residual count');
  requireEqual(register.summary.openCount, 8, 'summary open count');
  requireEqual(register.summary.closedCount, 0, 'summary closed count');
  requireEqual(
    register.summary.priorResidualEntryCount,
    41,
    'prior residual entry count',
  );
  requireDeepEqual(
    register.residuals.map((entry) => entry.id),
    RF_W049_RESIDUAL_SPECS.map((entry) => entry.id),
    'residual ids',
  );
  for (const residual of register.residuals) {
    requireEqual(residual.status, 'open', `${residual.id}.status`);
    requireCondition(
      typeof residual.summary === 'string'
        && residual.summary.length > 0,
      `${residual.id}.summary`,
    );
    requireCondition(
      typeof residual.closureRequirement === 'string'
        && residual.closureRequirement.length > 0,
      `${residual.id}.closureRequirement`,
    );
    requireCondition(
      typeof residual.failureFallback === 'string'
        && residual.failureFallback.length > 0,
      `${residual.id}.failureFallback`,
    );
  }
  const familyCounts = Object.fromEntries(
    register.priorResidualFamilies.map((family) => [
      family.id,
      family.residuals.length,
    ]),
  );
  requireDeepEqual(
    familyCounts,
    {
      E144: 8,
      E147: 4,
      E148: 5,
      'RF-W036': 8,
      'RF-W038': 5,
      'RF-W037': 6,
      'RF-W028': 5,
    },
    'prior family counts',
  );
  requireEqual(register.summary.priorFamilyCount, 7, 'prior family count');
  if (contract) {
    requireDeepEqual(
      register.residuals.map((entry) => entry.id),
      contract.residualIds,
      'residual/contract ids',
    );
  }
  return true;
}

