#!/usr/bin/env node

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
  'reverse-e186-runtime-residual-a-static-reconciliation',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-174-RR-06-RR-07-RR-14-RR-16-E186-运行态残余A静态重算与Web缺口审计.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e186-runtime-residual-a-static-reconciliation';
export const VERIFIER_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs';
export const VERIFIER_TEST_RELATIVE_PATH =
  'gayax-web/test/e186-runtime-residual-a-static-reconciliation.test.js';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'runtime-residual-ledger.json',
  'web-gap-contract.json',
  'readonly-capture-plan.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e186.evidence.v1',
  'runtime-residual-ledger.json': 'gayax.e186.runtime-residual-ledger.v1',
  'web-gap-contract.json': 'gayax.e186.web-gap-contract.v1',
  'readonly-capture-plan.json': 'gayax.e186.readonly-capture-plan.v1',
  'implementation-contract.json': 'gayax.e186.implementation-contract.v1',
  'manifest.json': 'gayax.e186.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E186',
  parentEvidenceIds: Object.freeze([
    'E112',
    'E114',
    'E137',
    'E171',
    'E177',
    'E183',
    'E185',
  ]),
  round: 174,
  issue: 189,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-14+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-14', 'RR-16']),
  status: 'static-reconciliation-complete-runtime-residuals-open',
  title:
    'E186 runtime residual A static reconciliation and current Web gap audit',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierDatabaseUsed: false,
  verifierServiceStartStop: false,
  verifierGuiUsed: false,
  verifierGpuCaptureUsed: false,
  verifierCompilerExecuted: false,
  verifierBinaryExecuted: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  externalLiveCapturePerformedThisRound: false,
  credentialsReadByVerifier: false,
  credentialsRecordedInAnyOutput: false,
  originalArchivesReadOnly: true,
  upstreamArtifactsModifiedByVerifier: false,
  productCodeModifiedByVerifier: false,
  sharedIndexModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
});

export const CURRENT_ROUND_CAPABILITY = Object.freeze({
  evidenceId: 'E186',
  runtimeCaptureAvailableToThisRound: false,
  externalLiveCapturePerformedThisRound: false,
  sshReadonlyCredentialAvailableInExecutionEnvelope: false,
  blockerCode: 'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
  fallbackMode: 'local-static-reconciliation-only',
  fallbackPreservesFrozenBaseline: true,
  autoDowngradePolicy: 'none',
  reason:
    'No usable read-only SSH credential or synchronized client/server/GPU capture session was available to this round; no credential material is read, persisted or emitted.',
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E186Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E186Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};

export function canonicalize(value) {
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

export const stableJson = (value) =>
  `${JSON.stringify(canonicalize(value), null, 2)}\n`;

function requireCondition(condition, code, message) {
  if (!condition) throw new E186Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E186Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export const INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'e177-ssh-capture',
    role: 'E177 frozen read-only SSH runtime capture',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/ssh-live-runtime-capture.txt',
    bytes: 12541,
    lines: 110,
    sha256: '055718b79547c681cfa4db01392d94d7557d9a9ae9ded9ed15622b257973eae0',
  }),
  Object.freeze({
    id: 'e177-mysql-capture',
    role: 'E177 frozen read-only MySQL QST/Event/door capture',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
    bytes: 21597,
    lines: 407,
    sha256: '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef',
  }),
  Object.freeze({
    id: 'e177-static-original-position',
    role: 'E177 static original client/server/QST position contract',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/static-original-position.json',
    bytes: 73462,
    lines: 2420,
    sha256: 'f4b46c5da6845d1649cb2a60bbc98df30a029e600c56072f2e95c93a6627a400',
  }),
  Object.freeze({
    id: 'e177-live-ssh-evidence',
    role: 'E177 normalized read-only SSH runtime inventory',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/live-ssh-evidence.json',
    bytes: 11326,
    lines: 359,
    sha256: 'f1ce0ca0a84927f6f58c76f300e260b454f2293e7e97f6ad0d47c11e3af61982',
  }),
  Object.freeze({
    id: 'e177-qst-db-input',
    role: 'E177 deployed-schema and QST replay input census',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/qst-db-replay-input.json',
    bytes: 67781,
    lines: 2800,
    sha256: '2e95b47b3636590ba1a6f7b60f5c10e088906fd45b4af02f72ea870dea341781',
  }),
  Object.freeze({
    id: 'e177-event-door-camera-matrix',
    role: 'E177 camera/D3D, door/Event and QST gate matrix',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/event-door-camera-matrix.json',
    bytes: 14002,
    lines: 377,
    sha256: '84e890ee17201c67e1be8e2144df6578f06a10cb8f8f63bf29de368c5a3e5ab6',
  }),
  Object.freeze({
    id: 'e177-residual-closure-matrix',
    role: 'E177 39-row open runtime residual closure matrix',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/residual-closure-matrix.json',
    bytes: 86368,
    lines: 2289,
    sha256: 'f5c3705e3d91dd6c4b7c0f4c07b14acdc85b1185e61d49b00944ea78c80e7055',
  }),
  Object.freeze({
    id: 'e177-manifest',
    role: 'E177 self-excluded evidence manifest',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/manifest.json',
    bytes: 4627,
    lines: 159,
    sha256: '45f3b2f40db6d6c76fc8d8260ed615f36ab5cb4063faa085555490bbf29822c2',
  }),
  Object.freeze({
    id: 'e183-evidence',
    role: 'E183 49-zone static evidence and totals',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/evidence.json',
    bytes: 56464,
    lines: 1957,
    sha256: 'a8a0685dfe5d3c3df281d346d2f5e5e6b1f85acb083f7391135869a49c8720c7',
  }),
  Object.freeze({
    id: 'e183-zone49-matrix',
    role: 'E183 complete 49-zone identity matrix',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/zone49-master-matrix.json',
    bytes: 215085,
    lines: 8475,
    sha256: '4c3803005cb24189b34c06e03f33ff94469ae6f341f34c61600bb9c27cc4415b',
  }),
  Object.freeze({
    id: 'e183-large-zone-composition',
    role: 'E183 large-zone composition, split divergence and seam audit',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/large-zone-composition.json',
    bytes: 82951,
    lines: 3304,
    sha256: '06349a0dbf03504b5135aebe07a56396ebae97b9cc1216d1d2b1ac81c26c8dd0',
  }),
  Object.freeze({
    id: 'e183-teleport-layer-graph',
    role: 'E183 ZoningPoint, Portal, ticket, gate and door layer graph',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/teleport-interaction-layer-graph.json',
    bytes: 148975,
    lines: 5537,
    sha256: '534f259c8d72e96c10f54718c6ee8cf1815c18bb51a9973d5bb365bbb1220fa3',
  }),
  Object.freeze({
    id: 'e183-reachability-orientation',
    role: 'E183 reachability, terrain, handedness and seam audit',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/reachability-and-orientation-audit.json',
    bytes: 120096,
    lines: 5119,
    sha256: '32aa8f8bd6b409fee200199d17dfab2baee2f32d274dfbe817b852180a0c2013',
  }),
  Object.freeze({
    id: 'e183-implementation-contract',
    role: 'E183 ten open runtime residual contract',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/implementation-contract.json',
    bytes: 17789,
    lines: 321,
    sha256: '53f11ea066e175f472f0a6fb8df4f5517938dd96eb4bcbcf35198661652732cc',
  }),
  Object.freeze({
    id: 'e183-manifest',
    role: 'E183 self-excluded evidence manifest',
    path: 'gayax-web/output/reverse-e183-zone49-complete-contract/manifest.json',
    bytes: 6883,
    lines: 206,
    sha256: 'e31f10fe02bf6a280163b5f61698248ee85e34f5e4023f0927f68ab6696867dc',
  }),
  Object.freeze({
    id: 'e185-evidence',
    role: 'E185 material and controller static evidence',
    path: 'gayax-web/output/reverse-e185-material-controller-state/evidence.json',
    bytes: 33818,
    lines: 1067,
    sha256: 'ce652ef9f29994529ea59434d330f7b25ba1d7e3983ccfe2ab0d677d175f6323',
  }),
  Object.freeze({
    id: 'e185-material-state-contract',
    role: 'E185 material, alpha, stencil and ZBuffer census',
    path: 'gayax-web/output/reverse-e185-material-controller-state/material-state-contract.json',
    bytes: 155417,
    lines: 4849,
    sha256: 'e433ba16a23e00fda5bf42ccd9061aaf8be8709c6cdd65e25dd1279aff83a86f',
  }),
  Object.freeze({
    id: 'e185-alpha-runtime-contract',
    role: 'E185 alpha and numeric D3D raw-state formula contract',
    path: 'gayax-web/output/reverse-e185-material-controller-state/alpha-runtime-contract.json',
    bytes: 21903,
    lines: 804,
    sha256: '9b58e9c504481ac2b75fd365c5b305c1ebe522c440c39b36eaf91b52b91cc947',
  }),
  Object.freeze({
    id: 'e185-controller-contract',
    role: 'E185 UV, keyframe and SuperSpray controller static contract',
    path: 'gayax-web/output/reverse-e185-material-controller-state/controller-contract.json',
    bytes: 31633,
    lines: 1053,
    sha256: '2b79af649251bd44a2425da16373fc093865d04eca69e22f861e3e9bf2a1ff90',
  }),
  Object.freeze({
    id: 'e185-implementation-contract',
    role: 'E185 seven open runtime residual contract',
    path: 'gayax-web/output/reverse-e185-material-controller-state/implementation-contract.json',
    bytes: 25256,
    lines: 607,
    sha256: 'e567841feb5da39bdad68adfba2ffadfe7b494c2d45bbdbaf942b62aa73fee81',
  }),
  Object.freeze({
    id: 'e185-manifest',
    role: 'E185 self-excluded evidence manifest',
    path: 'gayax-web/output/reverse-e185-material-controller-state/manifest.json',
    bytes: 3279,
    lines: 119,
    sha256: '3151b2af7e6b96ef6901e05c226db64d10756094cf9591ce5f2313c72d9183a0',
  }),
  Object.freeze({
    id: 'web-realtime',
    role: 'current Web realtime quest and travel handler snapshot',
    path: 'gayax-web/src/realtime.js',
    bytes: 152520,
    lines: 4849,
    sha256: '1a5fe234a438ca81a0afe89756fdbf955b6c11e1bc6956111f006d6d2f38af0d',
  }),
  Object.freeze({
    id: 'web-db',
    role: 'current Web SQLite character_quests schema snapshot',
    path: 'gayax-web/src/db.js',
    bytes: 51067,
    lines: 1613,
    sha256: '598c71b45ff4ebd8d9c8ee7026535d1f253b7a3b374dd4cbae34b619f58e0572',
  }),
  Object.freeze({
    id: 'web-npc-gameplay',
    role: 'current Web temporary quest and NPC gameplay rule snapshot',
    path: 'gayax-web/src/npc-gameplay.js',
    bytes: 9960,
    lines: 330,
    sha256: 'e631773eacec30655dfc5518d55395b5b8dce68d7a390e303c0a8acd922f0108',
  }),
  Object.freeze({
    id: 'web-travel-network',
    role: 'current Web travel edge, ticket and validation policy snapshot',
    path: 'gayax-web/src/travel-network.js',
    bytes: 43152,
    lines: 1307,
    sha256: '9b2b21fc7bf0f75d3579b6b33b4b3dab14dd066eb1ae688286af616c04074bd9',
  }),
  Object.freeze({
    id: 'web-map-zone-authority',
    role: 'current Web active-zone and portal authority snapshot',
    path: 'gayax-web/src/map-zone-authority.js',
    bytes: 44004,
    lines: 1289,
    sha256: 'ad00aa2defd8c56b75a6e53fef86b364b88939d37da42db4202a0c29371564b2',
  }),
  Object.freeze({
    id: 'e112-evidence',
    role: 'E112 original camera/D3D and door/LinkMob source evidence',
    path: 'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
    bytes: 504690,
    lines: 16693,
    sha256: '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
  }),
  Object.freeze({
    id: 'e114-quest-engine-contract',
    role: 'E114 original quest engine static contract',
    path: 'gayax-web/output/reverse-e114-quest-engine/quest-engine-contract.json',
    bytes: 75454,
    lines: 2477,
    sha256: '0b4a6af5c813261cddec2fe006ee4f76662241cfd783051985b3bfbd4300d5b3',
  }),
  Object.freeze({
    id: 'e177-report',
    role: 'E177 frozen read-only runtime residual report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-20-158-RR-07-RR-14-RR-16-E177-相机D3D门EventQST运行态残余只读收口.md',
    bytes: 21727,
    lines: 214,
    sha256: '19cf0b4223276b95f52c9b02faba20f0c1c5020c625d1d8588818f442893d7f9',
  }),
  Object.freeze({
    id: 'e183-report',
    role: 'E183 49-zone static closure report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-20-171-RR-06-RR-07-E183-49-Zone完整身份资源入口与大区分片传送图静态闭环.md',
    bytes: 20795,
    lines: 247,
    sha256: 'bffd3be447bbaf2ab48f41d162f85344c063ca199500dcffcd7a3452ba16088b',
  }),
  Object.freeze({
    id: 'e185-report',
    role: 'E185 material and controller static correction report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-20-173-RR-06-RR-07-E185-材质Alpha控制器与粒子静态合同纠偏.md',
    bytes: 31862,
    lines: 241,
    sha256: '701aa6f22c5becb56326ec9d664ea3a15445eddb4ab99d7c4f0f12538e63b328',
  }),
  Object.freeze({
    id: 'e137-report',
    role: 'E137 zone split resolver divergence and call-chain report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-19-95-RR-06-RR-07-E137-Zone解析器47中心归属与43项发散调用链静态闭环.md',
    bytes: 30750,
    lines: 316,
    sha256: '8f3dce1437b443bc314091fd336f884512bd2705bd18810dbfc4aeff231f2d3b',
  }),
  Object.freeze({
    id: 'e171-report',
    role: 'E171 one-sided triangle and Cull state correction report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-19-151-RR-06-RR-07-RR-02-E171-单面三角求交与Cull状态链纠偏.md',
    bytes: 19613,
    lines: 324,
    sha256: 'bb10a6c8881b03b904d065f081726af0755630766e453eb6704f73e062c2b240',
  }),
]);

function resolvePinnedPath(rootDirectory, relativePath) {
  requireCondition(
    typeof relativePath === 'string'
      && relativePath.length > 0
      && !path.isAbsolute(relativePath)
      && !relativePath.split(/[\\/]/u).includes('..'),
    'unsafe-pin-path',
    String(relativePath),
  );
  return path.join(rootDirectory, ...relativePath.split('/'));
}

function fileIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function verifyPinnedFiles(pins = INPUT_PINS, rootDirectory = REPO_ROOT) {
  requireCondition(
    new Set(pins.map((pin) => pin.id)).size === pins.length
      && new Set(pins.map((pin) => pin.path)).size === pins.length,
    'duplicate-pin',
    'pin ids and paths must be unique',
  );
  return pins.map((pin) => {
    const absolutePath = resolvePinnedPath(rootDirectory, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E186Error(
        'input-missing',
        `${pin.id}: ${pin.path}: ${error?.code ?? error?.message ?? error}`,
      );
    }
    const identity = fileIdentity(pin.path, buffer);
    const matched = identity.bytes === pin.bytes
      && identity.lines === pin.lines
      && identity.sha256 === pin.sha256;
    if (!matched) {
      throw new E186Error(
        'input-pin-mismatch',
        `${pin.id}: expected ${pin.bytes}/${pin.lines}/${pin.sha256}; got ${identity.bytes}/${identity.lines}/${identity.sha256}`,
      );
    }
    return {
      id: pin.id,
      path: pin.path,
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
      matched: true,
    };
  });
}

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const entries = INPUT_PINS.map((pin) => {
    const absolutePath = resolvePinnedPath(rootDirectory, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E186Error(
        'input-missing',
        `${pin.id}: ${pin.path}: ${error?.code ?? error?.message ?? error}`,
      );
    }
    const identity = fileIdentity(pin.path, buffer);
    requireCondition(
      identity.bytes === pin.bytes
        && identity.lines === pin.lines
        && identity.sha256 === pin.sha256,
      'input-pin-mismatch',
      `${pin.id}: ${pin.path}`,
    );
    return {
      pin,
      absolutePath,
      buffer,
      text: buffer.toString('utf8'),
      identity: { id: pin.id, ...identity, matched: true },
    };
  });
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
}

function sameJson(left, right) {
  return JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
}

function parseJsonEntry(entry) {
  let document;
  try {
    document = JSON.parse(entry.text);
  } catch (error) {
    throw new E186Error(
      'input-json-invalid',
      `${entry.pin.id}: ${error.message}`,
    );
  }
  return document;
}

function countBy(rows, selector) {
  const counts = new Map();
  for (const row of rows) {
    const key = String(selector(row));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left.localeCompare(right)),
  );
}

function verifyUpstreamManifest(pinned, manifestId, directory, expectedCount) {
  const manifestEntry = pinned.byId[manifestId];
  const manifest = parseJsonEntry(manifestEntry);
  const fileRows = Object.entries(manifest.files ?? {});
  requireCondition(
    fileRows.length === expectedCount,
    'upstream-manifest-count',
    `${manifestId}: expected ${expectedCount}, got ${fileRows.length}`,
  );
  let checked = 0;
  for (const [name, identity] of fileRows) {
    const entry = pinned.entries.find(
      (candidate) => candidate.pin.path === `${directory}/${name}`,
    );
    requireCondition(
      entry !== undefined,
      'upstream-manifest-pin-missing',
      `${manifestId}: ${name}`,
    );
    requireCondition(
      identity.bytes === entry.buffer.length
        && identity.sha256 === sha256(entry.buffer),
      'upstream-manifest-mismatch',
      `${manifestId}: ${name}`,
    );
    checked += 1;
  }
  return { manifestId, checked, matched: checked, selfExcluded: true };
}

export function loadUpstreamEvidence(pinned) {
  const documents = {
    e177Static: parseJsonEntry(pinned.byId['e177-static-original-position']),
    e177LiveSsh: parseJsonEntry(pinned.byId['e177-live-ssh-evidence']),
    e177QstDb: parseJsonEntry(pinned.byId['e177-qst-db-input']),
    e177EventDoorCamera: parseJsonEntry(pinned.byId['e177-event-door-camera-matrix']),
    e177Residuals: parseJsonEntry(pinned.byId['e177-residual-closure-matrix']),
    e183Evidence: parseJsonEntry(pinned.byId['e183-evidence']),
    e183ZoneMatrix: parseJsonEntry(pinned.byId['e183-zone49-matrix']),
    e183LargeZone: parseJsonEntry(pinned.byId['e183-large-zone-composition']),
    e183Teleport: parseJsonEntry(pinned.byId['e183-teleport-layer-graph']),
    e183Reachability: parseJsonEntry(
      pinned.byId['e183-reachability-orientation'],
    ),
    e183Implementation: parseJsonEntry(
      pinned.byId['e183-implementation-contract'],
    ),
    e185Evidence: parseJsonEntry(pinned.byId['e185-evidence']),
    e185Material: parseJsonEntry(
      pinned.byId['e185-material-state-contract'],
    ),
    e185Alpha: parseJsonEntry(pinned.byId['e185-alpha-runtime-contract']),
    e185Controller: parseJsonEntry(pinned.byId['e185-controller-contract']),
    e185Implementation: parseJsonEntry(
      pinned.byId['e185-implementation-contract'],
    ),
  };
  const manifests = [
    verifyUpstreamManifest(
      pinned,
      'e177-manifest',
      'gayax-web/output/reverse-e177-runtime-residual-a',
      7,
    ),
    verifyUpstreamManifest(
      pinned,
      'e183-manifest',
      'gayax-web/output/reverse-e183-zone49-complete-contract',
      6,
    ),
    verifyUpstreamManifest(
      pinned,
      'e185-manifest',
      'gayax-web/output/reverse-e185-material-controller-state',
      5,
    ),
  ];
  requireCondition(
    documents.e177Residuals.residuals?.length === 39
      && documents.e177Residuals.accounting?.runtimeOpenCount === 39
      && documents.e177Residuals.accounting?.runtimeClosedCount === 0
      && documents.e177Residuals.gates?.length === 11
      && documents.e177Residuals.gates.filter((gate) => gate.status === 'closed').length === 3
      && documents.e177Residuals.gates.filter((gate) => gate.status === 'blocked').length === 8,
    'e177-residual-count-mismatch',
    'E177 must retain 39 open residuals and 3 closed / 8 blocked gates',
  );
  requireCondition(
    documents.e183Implementation.residuals?.length === 10
      && documents.e183Implementation.runtimeOpenCount === 10
      && documents.e183Implementation.runtimeClosedCount === 0
      && documents.e183Implementation.allResidualsOpen === true,
    'e183-residual-count-mismatch',
    'E183 must retain 10 open residuals',
  );
  requireCondition(
    documents.e185Implementation.residuals?.length === 7
      && documents.e185Implementation.residualSummary?.open === 7
      && documents.e185Implementation.residualSummary?.closedThisRound === 0,
    'e185-residual-count-mismatch',
    'E185 must retain 7 open residuals',
  );
  return { documents, manifests };
}

export const QUERY_ANCHOR_SPECS = Object.freeze([
  {
    id: 'realtime-quest-list',
    pinId: 'web-realtime',
    needle: '  handleQuestList(connection) {',
  },
  {
    id: 'realtime-quest-accept',
    pinId: 'web-realtime',
    needle: '  handleQuestAccept(connection, payload) {',
  },
  {
    id: 'realtime-quest-turn-in',
    pinId: 'web-realtime',
    needle: '  handleQuestTurnIn(connection, payload) {',
  },
  {
    id: 'realtime-temporary-quest-definition',
    pinId: 'web-realtime',
    needle: 'getTemporaryQuestDefinition(payload.questId)',
  },
  {
    id: 'realtime-sqlite-accept-quest',
    pinId: 'web-realtime',
    needle: 'this.db.acceptQuest(connection.entity.id',
  },
  {
    id: 'realtime-sqlite-turn-in-quest',
    pinId: 'web-realtime',
    needle: 'this.db.turnInQuest(entity.id',
  },
  {
    id: 'realtime-gate-travel',
    pinId: 'web-realtime',
    needle: '  handleGateTravel(connection, payload) {',
  },
  {
    id: 'realtime-world-portal-lookup',
    pinId: 'web-realtime',
    needle: 'getWorldPortal(',
  },
  {
    id: 'realtime-travel-handler',
    pinId: 'web-realtime',
    needle: '  handleTravel(',
  },
  {
    id: 'realtime-translocate-lock',
    pinId: 'web-realtime',
    needle: 'connection.translocate !== null',
  },
  {
    id: 'realtime-validate-travel',
    pinId: 'web-realtime',
    needle: 'validateTravel(currentZoneId, destinationZoneId)',
  },
  {
    id: 'realtime-evaluate-ticket',
    pinId: 'web-realtime',
    needle: 'evaluateTravelTicket({',
  },
  {
    id: 'db-character-quests-table',
    pinId: 'web-db',
    needle: 'CREATE TABLE IF NOT EXISTS character_quests (',
  },
  {
    id: 'db-quest-progress-json',
    pinId: 'web-db',
    needle: 'progress_json TEXT NOT NULL',
  },
  {
    id: 'db-quest-status',
    pinId: 'web-db',
    needle: "status TEXT NOT NULL CHECK(status IN ('active', 'ready', 'rewarded'))",
  },
  {
    id: 'db-accept-quest',
    pinId: 'web-db',
    needle: '  acceptQuest(characterId,',
  },
  {
    id: 'db-turn-in-quest',
    pinId: 'web-db',
    needle: '  turnInQuest(',
  },
  {
    id: 'npc-temporary-source',
    pinId: 'web-npc-gameplay',
    needle: "export const NPC_GAMEPLAY_RULE_SOURCE = 'web-replica-temporary';",
  },
  {
    id: 'npc-temporary-quests',
    pinId: 'web-npc-gameplay',
    needle: 'export const TEMPORARY_QUESTS = Object.freeze([',
  },
  {
    id: 'npc-temporary-quest-id',
    pinId: 'web-npc-gameplay',
    needle: "id: 'sandbox-frontier-trial'",
  },
  {
    id: 'npc-missing-table-note',
    pinId: 'web-npc-gameplay',
    needle: '提取包缺少 NewQuest/NewQuestStep 数据表',
  },
  {
    id: 'travel-ticket-policy',
    pinId: 'web-travel-network',
    needle: "'server-zoning-point-enforce-and-consume-ticket-v1'",
  },
  {
    id: 'travel-evaluate-ticket',
    pinId: 'web-travel-network',
    needle: 'export function evaluateTravelTicket({',
  },
  {
    id: 'travel-validate',
    pinId: 'web-travel-network',
    needle: 'export function validateTravel(',
  },
  {
    id: 'travel-combined-policy',
    pinId: 'web-travel-network',
    needle: 'combinedZoneMapping: true',
  },
  {
    id: 'map-active-zone-ids',
    pinId: 'web-map-zone-authority',
    needle: 'export const ACTIVE_ZONE_IDS = Object.freeze([',
  },
  {
    id: 'map-active-only-split-filter',
    pinId: 'web-map-zone-authority',
    needle: 'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  },
  {
    id: 'map-starter-portals',
    pinId: 'web-map-zone-authority',
    needle: 'const CONSUMED_STARTER_PORTAL_IDS = Object.freeze([10101, 20101, 30101]);',
  },
]);

export const ORIGINAL_PROTOCOL_ABSENCE_TOKENS = Object.freeze([
  '0x8002',
  'b38c',
  'DoUpChangeTarget',
  'change_object_status_announce',
  'QuestStepID01',
  'QuestStepID12',
  'CompleteQuest1',
  'ActiveQuest1Id',
]);

function findLine(text, needle) {
  const lines = text.split(/\r?\n/u);
  const index = lines.findIndex((line) => line.includes(needle));
  if (index < 0) return null;
  return {
    line: index + 1,
    text: lines[index].trim(),
  };
}

function parseSqliteCharacterQuestColumns(dbText) {
  const marker = 'CREATE TABLE IF NOT EXISTS character_quests (';
  const start = dbText.indexOf(marker);
  requireCondition(start >= 0, 'web-schema-anchor-missing', marker);
  const end = dbText.indexOf('\n      );', start);
  requireCondition(end > start, 'web-schema-anchor-missing', 'character_quests end');
  const block = dbText.slice(start, end);
  const columns = [];
  for (const line of block.split(/\r?\n/u).slice(1)) {
    const match = line.match(/^\s{8}([a-z_]+)\s+(?:INTEGER|TEXT)\b/u);
    if (match) columns.push(match[1]);
  }
  return columns;
}

export function buildSourceContract(pinned) {
  const anchors = QUERY_ANCHOR_SPECS.map((spec) => {
    const entry = pinned.byId[spec.pinId];
    requireCondition(entry !== undefined, 'source-pin-missing', spec.pinId);
    const found = findLine(entry.text, spec.needle);
    requireCondition(
      found !== null,
      'source-anchor-missing',
      `${spec.id}: ${spec.pinId}: ${spec.needle}`,
    );
    return {
      id: spec.id,
      path: entry.pin.path,
      pinId: spec.pinId,
      sha256: entry.identity.sha256,
      line: found.line,
      text: found.text,
      matched: true,
    };
  });
  const combinedWebText = [
    'web-realtime',
    'web-db',
    'web-npc-gameplay',
    'web-travel-network',
    'web-map-zone-authority',
  ].map((id) => pinned.byId[id].text).join('\n');
  const protocolTokenSearch = ORIGINAL_PROTOCOL_ABSENCE_TOKENS.map((token) => ({
    token,
    present: combinedWebText.includes(token),
  }));
  requireCondition(
    protocolTokenSearch.every((row) => row.present === false),
    'unexpected-original-token-in-web-snapshot',
    JSON.stringify(protocolTokenSearch),
  );

  const npcText = pinned.byId['web-npc-gameplay'].text;
  const questBlockMatch = npcText.match(
    /export const TEMPORARY_QUESTS = Object\.freeze\(\[([\s\S]*?)\n\]\);/u,
  );
  requireCondition(
    questBlockMatch !== null,
    'temporary-quest-block-missing',
    'web-npc-gameplay',
  );
  const temporaryQuestIds = [
    ...questBlockMatch[1].matchAll(/\bid:\s*'([^']+)'/gu),
  ].map((match) => match[1]);
  requireCondition(
    temporaryQuestIds.length === 1
      && temporaryQuestIds[0] === 'sandbox-frontier-trial',
    'temporary-quest-count-mismatch',
    JSON.stringify(temporaryQuestIds),
  );

  const sqliteColumns = parseSqliteCharacterQuestColumns(
    pinned.byId['web-db'].text,
  );
  requireCondition(
    sameJson(sqliteColumns, [
      'character_id',
      'quest_id',
      'status',
      'progress_json',
      'accepted_at',
      'updated_at',
      'ready_at',
      'rewarded_at',
    ]),
    'sqlite-quest-schema-mismatch',
    JSON.stringify(sqliteColumns),
  );

  return {
    sourcePinCount: 5,
    anchors,
    anchorCount: anchors.length,
    protocolTokenSearch,
    temporaryQuestEngine: {
      source: 'web-replica-temporary',
      temporaryQuestCount: temporaryQuestIds.length,
      temporaryQuestIds,
      missingOriginalQuestTables: true,
      environmentRuntimeQuestEnginePresent: false,
    },
    sqliteQuestSchema: {
      table: 'character_quests',
      columnCount: sqliteColumns.length,
      columns: sqliteColumns,
      originalQuestStepColumnsPresent: 0,
      deployedICharQuestColumnCount: 17,
      canonicalICharQuestColumnCount: 8,
      schemaMatchesDeployedICharQuest: false,
    },
    travelAndDoorProtocol: {
      usesWebPortalAndTravelNetwork: true,
      usesInFlightTranslocateLock: true,
      usesPersistentTicketEvaluation: true,
      original0x8002FrameImplemented: false,
      originalCategory11DoorStateImplemented: false,
      originalEventTriggerWiringPresent: false,
      originalProtocolTokensPresent: protocolTokenSearch,
    },
    materialControllerAuthority: {
      snapshotEvidenceId: 'E185',
      sourceSnapshotOnly: true,
      currentWorkingTreeW068FilesPinnedByE186: false,
      rawNifStateAuditOnly: true,
      gpuMaterialStateConsumptionProven: false,
      environmentRuntimeAnimationPresent: false,
    },
  };
}

const CROSSLINKS = Object.freeze({
  'E183-R01': Object.freeze(['E112-R17', 'E112-R18', 'E114-R20']),
  'E183-R02': Object.freeze(['E112-R17', 'E114-R20']),
  'E183-R03': Object.freeze(['E112-R04', 'E112-R08', 'E112-R17', 'E112-R18']),
  'E183-R04': Object.freeze(['E112-R17', 'E112-R18']),
  'E183-R05': Object.freeze(['E112-R01', 'E112-R02', 'E112-R17']),
  'E183-R06': Object.freeze(['E112-R01', 'E112-R02', 'E112-R14', 'E112-R17']),
  'E183-R07': Object.freeze(['E112-R18']),
  'E183-R08': Object.freeze([
    'E112-R01',
    'E112-R02',
    'E112-R03',
    'E112-R12',
    'E112-R13',
    'E112-R14',
    'E112-R15',
    'E112-R16',
    'E114-R01',
    'E114-R11',
  ]),
  'E183-R09': Object.freeze(['E112-R17', 'E112-R18']),
  'E183-R10': Object.freeze(['E112-R18']),
  'E185-R01': Object.freeze(['E112-R09', 'E112-R10', 'E112-R11', 'E112-R18']),
  'E185-R02': Object.freeze([
    'E112-R04',
    'E112-R05',
    'E112-R06',
    'E112-R07',
    'E112-R18',
  ]),
  'E185-R03': Object.freeze(['E112-R17', 'E112-R18']),
  'E185-R04': Object.freeze(['E112-R18']),
  'E185-R05': Object.freeze(['E112-R17', 'E112-R18']),
  'E185-R06': Object.freeze(['E112-R09', 'E112-R10', 'E112-R11', 'E112-R18']),
  'E185-R07': Object.freeze(['E112-R17', 'E112-R18']),
});

export const ADDITIONAL_RESIDUAL_META = Object.freeze({
  'E183-R01': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-SERVER-CAPTURE-UNAVAILABLE', 'RUNTIME-WEB-PARITY-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G06', 'E177-G10'],
  }),
  'E183-R02': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-SERVER-CAPTURE-UNAVAILABLE', 'RUNTIME-WEB-PARITY-UNAVAILABLE'],
    gateIds: ['E177-G06', 'E177-G10'],
  }),
  'E183-R03': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G10'],
  }),
  'E183-R04': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G10'],
  }),
  'E183-R05': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE', 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G06', 'E177-G10'],
  }),
  'E183-R06': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-DATABASE-REPLICA-UNAVAILABLE', 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G08', 'E177-G10'],
  }),
  'E183-R07': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G10'],
  }),
  'E183-R08': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-VALID-CORPUS-UNAVAILABLE', 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G06', 'E177-G09', 'E177-G11'],
  }),
  'E183-R09': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE', 'RUNTIME-WEB-PARITY-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E183-R10': Object.freeze({
    domain: 'world-zone-travel',
    workstream: 'world-zone-travel',
    blockerCodes: ['RUNTIME-GPU-CAPTURE-UNAVAILABLE', 'RUNTIME-WEB-PARITY-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R01': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-GPU-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R02': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-GPU-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R03': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R04': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R05': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R06': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-GPU-CAPTURE-UNAVAILABLE'],
    gateIds: ['E177-G05', 'E177-G07', 'E177-G10'],
  }),
  'E185-R07': Object.freeze({
    domain: 'environment-material-controller',
    workstream: 'environment-material-controller',
    blockerCodes: ['RUNTIME-WEB-PARITY-UNAVAILABLE'],
    gateIds: ['E177-G10'],
  }),
});

const DOMAIN_TO_WORKSTREAM = Object.freeze({
  'door-event': 'door-event-qst-db',
  'camera-d3d': 'camera-material-d3d',
  'runtime-web': 'web-runtime-parity',
  'quest-db': 'door-event-qst-db',
});

function sortedUnique(values) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

function blockerCensus(rows) {
  return countBy(rows, (row) => row.primaryBlockerCode);
}

export function buildRuntimeResidualLedger({
  upstream,
  sourceContract,
}) {
  const e177Rows = upstream.documents.e177Residuals.residuals;
  const e183Rows = upstream.documents.e183Implementation.residuals;
  const e185Rows = upstream.documents.e185Implementation.residuals;
  const reverseCrosslinks = new Map();
  for (const [id, linked] of Object.entries(CROSSLINKS)) {
    for (const primaryId of linked) {
      const current = reverseCrosslinks.get(primaryId) ?? [];
      current.push(id);
      reverseCrosslinks.set(primaryId, current);
    }
  }
  const e177Ledger = e177Rows.map((row) => ({
    id: row.id,
    parentEvidenceId: 'E177',
    sourceRound: row.sourceRound,
    scope: 'primary-runtime',
    domain: row.domain,
    workstream: DOMAIN_TO_WORKSTREAM[row.domain],
    area: row.area,
    status: 'open',
    runtimeOpen: true,
    runtimeClosed: false,
    primaryBlockerCode: row.blockedCode,
    blockerCodes: sortedUnique([row.blockedCode, ...row.openGateBlockedCodes]),
    gateIds: [...row.openGateIds],
    acceptance: row.acceptanceRequirement,
    upstreamRef:
      `gayax-web/output/reverse-e177-runtime-residual-a/residual-closure-matrix.json#/residuals/${row.id}`,
    crosslinkIds: sortedUnique(reverseCrosslinks.get(row.id) ?? []),
  }));
  const e183Ledger = e183Rows.map((row) => {
    const meta = ADDITIONAL_RESIDUAL_META[row.id];
    requireCondition(
      meta !== undefined,
      'missing-e183-ledger-meta',
      row.id,
    );
    return {
      id: row.id,
      parentEvidenceId: 'E183',
      sourceRound: 'E183',
      scope: 'parent-crosscheck',
      domain: meta.domain,
      workstream: meta.workstream,
      area: row.area,
      status: 'open',
      runtimeOpen: true,
      runtimeClosed: false,
      primaryBlockerCode: meta.blockerCodes[0],
      blockerCodes: [...meta.blockerCodes],
      gateIds: [...meta.gateIds],
      acceptance: row.acceptance,
      upstreamRef:
        `gayax-web/output/reverse-e183-zone49-complete-contract/implementation-contract.json#/residuals/${row.id}`,
      crosslinkIds: sortedUnique(CROSSLINKS[row.id]),
    };
  });
  const e185Ledger = e185Rows.map((row) => {
    const meta = ADDITIONAL_RESIDUAL_META[row.id];
    requireCondition(
      meta !== undefined,
      'missing-e185-ledger-meta',
      row.id,
    );
    return {
      id: row.id,
      parentEvidenceId: 'E185',
      sourceRound: 'E185',
      scope: 'parent-crosscheck',
      domain: meta.domain,
      workstream: meta.workstream,
      area: row.area,
      status: 'open',
      runtimeOpen: true,
      runtimeClosed: false,
      primaryBlockerCode: meta.blockerCodes[0],
      blockerCodes: [...meta.blockerCodes],
      gateIds: [...meta.gateIds],
      acceptance: row.stillOpen.join('; '),
      upstreamRef:
        `gayax-web/output/reverse-e185-material-controller-state/implementation-contract.json#/residuals/${row.id}`,
      crosslinkIds: sortedUnique(CROSSLINKS[row.id]),
    };
  });
  const rows = [...e177Ledger, ...e183Ledger, ...e185Ledger];
  requireCondition(
    rows.length === 56
      && new Set(rows.map((row) => row.id)).size === 56
      && rows.every((row) => (
        row.status === 'open'
        && row.runtimeOpen === true
        && row.runtimeClosed === false
      )),
    'ledger-open-invariant-failed',
    `rows=${rows.length}`,
  );
  const rowIds = new Set(rows.map((row) => row.id));
  for (const row of rows) {
    requireCondition(
      row.crosslinkIds.every((id) => rowIds.has(id)),
      'ledger-crosslink-dangling',
      `${row.id}: ${row.crosslinkIds.join(',')}`,
    );
  }
  const gates = upstream.documents.e177Residuals.gates;
  const gateSummary = {
    total: gates.length,
    closed: gates.filter((gate) => gate.status === 'closed').length,
    blocked: gates.filter((gate) => gate.status === 'blocked').length,
    closedIds: gates
      .filter((gate) => gate.status === 'closed')
      .map((gate) => gate.id),
    blockedIds: gates
      .filter((gate) => gate.status === 'blocked')
      .map((gate) => gate.id),
  };
  const staticFacts = buildStaticReconciliation({ upstream, sourceContract });
  return {
    sourceCounts: {
      E177: e177Ledger.length,
      E183: e183Ledger.length,
      E185: e185Ledger.length,
    },
    workstreamCounts: countBy(rows, (row) => row.workstream),
    parentEvidenceCounts: countBy(rows, (row) => row.parentEvidenceId),
    primaryBlockerCensus: blockerCensus(e177Ledger),
    aggregateBlockerCensus: blockerCensus(rows),
    gateSummary,
    crosslinkCount: rows
      .filter((row) => row.parentEvidenceId !== 'E177')
      .reduce((total, row) => total + row.crosslinkIds.length, 0),
    crosslinkedAdditionalCount: rows.filter((row) => (
      row.parentEvidenceId !== 'E177' && row.crosslinkIds.length > 0
    )).length,
    staticFacts,
    rows,
    closureDecision: {
      outcome: 'no-parent-runtime-residual-closed',
      parentResidualCount: rows.length,
      runtimeOpenCount: rows.length,
      runtimeClosedCount: 0,
      residualsClosedByE186: [],
      staticReconciliationOnly: true,
      reason:
        'E186 reconciles frozen E177/E183/E185 static evidence and current Web source gaps without claiming a new runtime, GPU, database-write, client or cross-process capture.',
      currentRoundBlockerCode: CURRENT_ROUND_CAPABILITY.blockerCode,
    },
    prohibitedClaims: [
      'E186 does not close any E177, E183 or E185 runtime residual.',
      'E177 closed access/input gates are not runtime behavior evidence.',
      'Static source inspection of current Web handlers is not original client/server parity.',
      'No live client, server actor, GPU, isolated database or cross-process capture was performed by E186.',
      'Raw NIF state preservation is not GPU material-state consumption or pixel parity.',
      'A temporary Web quest contract is not the original QST engine or 17-column ICharQuest schema.',
    ],
  };
}

export function buildStaticReconciliation({
  upstream,
  sourceContract,
}) {
  const e177Qst = upstream.documents.e177QstDb;
  const e183Evidence = upstream.documents.e183Evidence;
  const e183Large = upstream.documents.e183LargeZone;
  const e183Teleport = upstream.documents.e183Teleport;
  const e183Reachability = upstream.documents.e183Reachability;
  const e185Material = upstream.documents.e185Material;
  const e185Controller = upstream.documents.e185Controller;
  const icharRows = e177Qst.selectedRows?.ICharQuest ?? [];
  const allSlotsZero = icharRows.length === 2
    && icharRows.every((row) => (
      Array.isArray(row.questStepSlots)
      && row.questStepSlots.length === 12
      && row.questStepSlots.every((value) => value === 0)
    ));
  return {
    cameraAndMaterial: {
      e177CameraD3dResidualCount:
        upstream.documents.e177Residuals.accounting.domainCounts['camera-d3d'],
      e177DoorEventResidualCount:
        upstream.documents.e177Residuals.accounting.domainCounts['door-event'],
      e177QuestDbResidualCount:
        upstream.documents.e177Residuals.accounting.domainCounts['quest-db'],
      e177RuntimeWebResidualCount:
        upstream.documents.e177Residuals.accounting.domainCounts['runtime-web'],
      targetNifCount: e185Material.targets.length,
      shapeCount: e185Material.aggregate.shapeCount,
      blockCount: e185Material.aggregate.blockCount,
      vertexCount: e185Material.aggregate.vertexCount,
      triangleCount: e185Material.aggregate.triangleCount,
      uvSetCount: e185Material.aggregate.uvSetCount,
      shapesWithStencil: e185Material.aggregate.shapesWithStencil,
      alphaFlags: e185Material.aggregate.alphaFlags,
      zBufferFlags: e185Material.aggregate.zBufferFlags,
      uvControllerCount: e185Controller.uvControllers.count,
      uvEndTime: e185Controller.uvControllers.allEndTime,
      keyframeControllerCount: e185Controller.aggregate.keyframeControllerCount,
      keyframeNonEmptyCount: e185Controller.keyframe.row.data.nonEmptyKeyCount,
      particleControllerCount: e185Controller.aggregate.particleSystemControllerCount,
      particleSlotCount:
        e185Controller.particle.row.systemController.stateHeader.slotCount,
      particleFiniteRecordCount:
        e185Controller.particle.row.systemController.records.finiteRecordCount,
      particleNonFiniteRecordCount:
        e185Controller.particle.row.systemController.records.nonFiniteRecordCount,
      particleOutOfRangeSlotIndexCount:
        e185Controller.particle.row.systemController.records.outOfRangeSlotIndexCount,
      runtimeMaterialObserved:
        e185Material.boundary.runtimeMaterialOrPixelResultObserved,
      runtimeControllerObserved: e185Controller.boundary.originalClientPlaybackObserved,
    },
    doorsEventsAndQuests: {
      e177ResidualCount: 39,
      e177OpenRuntimeResidualCount: 39,
      e177ClosedRuntimeResidualCount: 0,
      deployedICharQuestColumnCount: e177Qst.schemaDrift.deployedColumnCount,
      canonicalICharQuestColumnCount: e177Qst.schemaDrift.canonicalColumnCount,
      commonICharQuestColumnCount: e177Qst.schemaDrift.commonColumnCount,
      liveOnlyICharQuestColumnCount: e177Qst.schemaDrift.liveOnlyColumnCount,
      canonicalOnlyICharQuestColumnCount: e177Qst.schemaDrift.canonicalOnlyColumnCount,
      icharQuestRowCount: icharRows.length,
      questStepSlotCountPerRow: 12,
      allQuestStepSlotsZero: allSlotsZero,
      qstQuestIds: [...e177Qst.qstReplayInput.questIds],
      qstStepCount: e177Qst.qstReplayInput.stepCount,
      qstQuestStepId: e177Qst.qstReplayInput.questStepId,
      qstRowsToWriteCount: e177Qst.qstReplayInput.rowsToWrite.length,
      qstCompilerSourcePresent:
        e177Qst.qstReplayInput.compilerInventory.compileQuestSourcePresent,
      qstToolBinaryPresent:
        e177Qst.qstReplayInput.compilerInventory.qstToolBinaryPresent,
      eventRowCount: e177Qst.counts['NewWorld.Event'],
      newQuestRowCount: e177Qst.counts['NewWorld.NewQuest'],
      newQuestStepRowCount: e177Qst.counts['NewWorld.NewQuestStep'],
      spawnGroupRowCount: e177Qst.eventAndObjectInputs.spawnGroup.rows,
      spawnGroupNonZeroEventIdCount:
        e177Qst.eventAndObjectInputs.spawnGroup.eventIdCensus.nonZeroEventIdCount,
      doorObjectCount:
        e177Qst.eventAndObjectInputs.objectCensus.doorObjects.length,
      failedObjectJoinRowCount:
        e177Qst.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows.length,
      missingObjectJoinEdgeCount:
        e177Qst.eventAndObjectInputs.objectCensus.joinFailCounts.missingEdgeCount,
    },
    worldAndTravel: {
      clientZoneCount: e183Evidence.totals.clientZoneCount,
      activeZoneCount: e183Evidence.totals.activeZoneCount,
      legacySplitZoneCount: e183Evidence.totals.legacySplitZoneCount,
      shadowZoneCount: e183Evidence.totals.shadowZoneCount,
      placeholderZoneCount: e183Evidence.totals.placeholderZoneCount,
      splitComparedRowCount: e183Evidence.totals.splitResolverComparedCount,
      splitDivergentRowCount: e183Evidence.totals.splitResolverDivergentCount,
      splitParityRowCount: e183Evidence.totals.splitResolverParityCount,
      portalRowCount: e183Teleport.portal.rawRowCount,
      portalConsumedRowCount: e183Teleport.portal.consumedRowCount,
      portalUnconsumedRowCount: e183Teleport.portal.unconsumedRowCount,
      zoningPointRowCount: e183Evidence.totals.zoningPointRowCount,
      rawZoningPointComponentCount:
        e183Reachability.graphReachability.rawGraph.componentCount,
      webActiveDirectedEdgeCount:
        e183Reachability.graphReachability.webActiveGraph.directedEdgeCount,
      webActiveUndirectedEdgeCount:
        e183Reachability.graphReachability.webActiveGraph.undirectedEdgeCount,
      gateCount: e183Evidence.totals.gateCount,
      gateBindingClassCounts: e183Teleport.gates.bindingClassCounts,
      gateRuntimeOpenComponentCount:
        e183Evidence.totals.gateRuntimeOpenComponentCount,
      canonical499LayerCount: e183Large.seamAudit.canonical499LayerCount,
      canonical499CoveredArea: e183Large.seamAudit.canonical499CoveredArea,
      addedSeamCount:
        e183Large.seamAudit.ddsSeamAugmentation.addedSeams.length,
      height410RowFlippedExact:
        e183Evidence.totals.height410RowFlippedExact,
      height410Samples: e183Evidence.totals.height410Samples,
      base410ExactRgbPixels: e183Evidence.totals.base410ExactRgbPixels,
      shadow420OwnershipStatus:
        e183Evidence.resourceArchiveSummary.v420Raw.ownershipStatus,
    },
    currentWeb: {
      anchoredSourceFileCount: sourceContract.sourcePinCount,
      matchedAnchorCount: sourceContract.anchorCount,
      temporaryQuestCount:
        sourceContract.temporaryQuestEngine.temporaryQuestCount,
      sqliteCharacterQuestColumnCount:
        sourceContract.sqliteQuestSchema.columnCount,
      sqliteOriginalQuestStepColumnCount:
        sourceContract.sqliteQuestSchema.originalQuestStepColumnsPresent,
      originalProtocolTokenCount:
        sourceContract.travelAndDoorProtocol.originalProtocolTokensPresent
          .filter((row) => row.present).length,
      rawNifStateAuditOnly:
        sourceContract.materialControllerAuthority.rawNifStateAuditOnly,
    },
  };
}

export const WEB_GAP_SPECS = Object.freeze([
  Object.freeze({
    id: 'E186-W01',
    area: 'quest-engine-and-persistence-contract',
    title:
      'Current Web quests use one temporary definition and an SQLite character_quests table rather than the original QST engine and deployed ICharQuest schema',
    relatedResidualIds: Object.freeze([
      'E114-R02',
      'E114-R04',
      'E114-R15',
      'E114-R19',
      'E114-R20',
      'E114-R21',
      'E183-R08',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
      'RUNTIME-WRITE-REPLAY-UNAVAILABLE',
    ]),
    requiredEvidence: Object.freeze([
      'Recover compilequest.c/qsttool or an authoritative QuestStepID mapping.',
      'Capture an isolated deployed-schema ICharQuest read/save/reward/rollback/failure replay including all twelve QuestStepID slots.',
      'Provide non-empty NewQuest/NewQuestStep/Event fixtures and one synchronized original quest completion sequence.',
      'Compare the Web contract to the captured original sequence before replacing temporary quest data.',
    ]),
    prohibitedShortcut:
      'Do not present sandbox-frontier-trial or SQLite character_quests as original quest content, persistence, replay or reward behavior.',
  }),
  Object.freeze({
    id: 'E186-W02',
    area: 'portal-door-travel-protocol',
    title:
      'Current Web travel is a Web portal/edge/ticket handler and does not implement the captured 0x8002 door request or category-11 Event chain',
    relatedResidualIds: Object.freeze([
      'E112-R01',
      'E112-R02',
      'E112-R03',
      'E112-R12',
      'E112-R13',
      'E112-R14',
      'E112-R15',
      'E112-R16',
      'E183-R05',
      'E183-R06',
      'E183-R08',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    ]),
    requiredEvidence: Object.freeze([
      'Capture the original client 12-byte 0x8002 frame including optional +6 bytes and all four static caller paths.',
      'Capture DoUpChangeTarget, category-11 0x100->0x200 transition, timestamp and strict >9 s reset with live Event outcome.',
      'Prove ticket 2030/2031 success, failure, rollback, disconnect and reconnect ordering on an isolated deployed-schema replica.',
      'Capture runtime visibility, interaction and destination consumption for the 36 unconsumed Portal rows.',
    ]),
    prohibitedShortcut:
      'Do not equate translocate, Web travel edges, Portal destination anchors or ticket policy constants with the original door/Event protocol.',
  }),
  Object.freeze({
    id: 'E186-W03',
    area: 'environment-material-controller-consumption',
    title:
      'The E185 snapshot leaves environment raw material state as audit data and does not prove alpha, zBuffer, stencil, sorting, controller playback or pixels',
    relatedResidualIds: Object.freeze([
      'E112-R04',
      'E112-R05',
      'E112-R06',
      'E112-R07',
      'E112-R09',
      'E112-R10',
      'E112-R11',
      'E183-R09',
      'E183-R10',
      'E185-R01',
      'E185-R02',
      'E185-R03',
      'E185-R04',
      'E185-R05',
      'E185-R06',
      'E185-R07',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    requiredEvidence: Object.freeze([
      'Capture raw-state calls, draw order and pixels for alpha-test-only flags=13036 and alpha-blend-only flags=4109.',
      'Resolve absent NiStencilProperty defaults and explicit NiZBufferProperty flags=3/flags=1 object construction.',
      'Trace noSorter consumption and the Z/Y/X/final-comparator sorting path.',
      'Validate UV controller sampling around end=6.6666669845581055, empty keyframe playback and the 55-slot SuperSpray payload.',
    ]),
    prohibitedShortcut:
      'Do not treat rawNifState audit fields, static NIF values, source code flags or candidate particle synthesis as GPU consumption or pixel parity.',
  }),
  Object.freeze({
    id: 'E186-W04',
    area: 'zone-identity-resolver-and-travel-authority',
    title:
      'Current Web admits 17 active zones and explicit combined travel edges while 43 split centers, 36 Portal rows and 36 gate bindings remain runtime-unproven',
    relatedResidualIds: Object.freeze([
      'E112-R17',
      'E112-R18',
      'E183-R01',
      'E183-R02',
      'E183-R03',
      'E183-R04',
      'E183-R05',
      'E183-R06',
      'E183-R07',
      'E183-R08',
      'E183-R09',
      'E183-R10',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    requiredEvidence: Object.freeze([
      'Capture live split resolution for all 43 divergent centers and selector boundary cases.',
      'Prove runtime ownership of Zone 420 and /v420.raw and terrain-row semantics near the 499/410 seams.',
      'Capture current-vs-original visible geometry, collision, lighting and pixels across the 11 canonical 499 layers and 3 added seams.',
      'Capture all 36 gate visibility, collision, animation, event and reconnect components.',
    ]),
    prohibitedShortcut:
      'Do not turn static graph closure, active-only admission, heuristic gate bindings or composite map pixels into runtime zone or collision parity.',
  }),
  Object.freeze({
    id: 'E186-W05',
    area: 'runtime-cross-process-evidence-gap',
    title:
      'No synchronized original client/server/GPU/database replay exists for E186, so Web state and pixel parity remains fail-closed',
    relatedResidualIds: Object.freeze([
      'E112-R17',
      'E112-R18',
      'E114-R20',
      'E114-R21',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    requiredEvidence: Object.freeze([
      'Provide an approved external SSH configuration and capture session without embedding credentials in artifacts.',
      'Synchronize client frame/input, server actor/Event and DB timeline on one replayable epoch.',
      'Replay the exact captured sequence against isolated Web state and compare deterministic state and pixels.',
    ]),
    prohibitedShortcut:
      'Do not claim runtime capture, player parity, pixel parity or residual closure from this static round.',
  }),
]);

export function buildWebGapContract({
  sourceContract,
  upstream,
}) {
  const material = upstream.documents.e185Material;
  const controller = upstream.documents.e185Controller;
  const e183 = upstream.documents.e183Evidence;
  return {
    sourceContract,
    currentRoundCapability: CURRENT_ROUND_CAPABILITY,
    findings: WEB_GAP_SPECS.map((spec) => ({
      ...spec,
      status: 'open',
      runtimeClosed: false,
      evidenceGrade: 'C',
      runtimeClaim: false,
      sourceAnchorIds:
        spec.id === 'E186-W01'
          ? [
            'realtime-quest-list',
            'realtime-quest-accept',
            'realtime-quest-turn-in',
            'realtime-temporary-quest-definition',
            'realtime-sqlite-accept-quest',
            'realtime-sqlite-turn-in-quest',
            'db-character-quests-table',
            'db-quest-progress-json',
            'db-quest-status',
            'npc-temporary-source',
            'npc-temporary-quests',
            'npc-missing-table-note',
          ]
          : spec.id === 'E186-W02'
            ? [
              'realtime-gate-travel',
              'realtime-world-portal-lookup',
              'realtime-travel-handler',
              'realtime-translocate-lock',
              'realtime-validate-travel',
              'realtime-evaluate-ticket',
              'travel-ticket-policy',
              'travel-evaluate-ticket',
              'travel-validate',
              'travel-combined-policy',
              'map-active-zone-ids',
              'map-starter-portals',
            ]
            : spec.id === 'E186-W04'
              ? [
                'map-active-zone-ids',
                'map-active-only-split-filter',
                'map-starter-portals',
                'travel-combined-policy',
              ]
              : [],
    })),
    staticEvidenceSnapshot: {
      environmentMaterial: {
        evidenceGrade: 'C',
        targetNifCount: material.targets.length,
        shapeCount: material.aggregate.shapeCount,
        shapesWithStencil: material.aggregate.shapesWithStencil,
        alphaFlags: material.aggregate.alphaFlags,
        zBufferFlags: material.aggregate.zBufferFlags,
        runtimeMaterialOrPixelResultObserved:
          material.boundary.runtimeMaterialOrPixelResultObserved,
        noSorterConsumerClosed: material.boundary.noSorterConsumerClosed,
        explicitZBufferRuntimeObjectPathClosed:
          material.boundary.explicitZBufferRuntimeObjectPathClosed,
        stencilAbsenceDefaultPathClosed:
          material.boundary.stencilAbsenceDefaultPathClosed,
        uvControllerCount: controller.uvControllers.count,
        uvEndTime: controller.uvControllers.allEndTime,
        keyframeNonEmptyCount: controller.keyframe.row.data.nonEmptyKeyCount,
        particleSlotCount:
          controller.particle.row.systemController.stateHeader.slotCount,
        particleFiniteRecordCount:
          controller.particle.row.systemController.records.finiteRecordCount,
        particleNonFiniteRecordCount:
          controller.particle.row.systemController.records.nonFiniteRecordCount,
        particleOutOfRangeSlotIndexCount:
          controller.particle.row.systemController.records.outOfRangeSlotIndexCount,
        originalClientPlaybackObserved:
          controller.boundary.originalClientPlaybackObserved,
      },
      worldAndTravel: {
        clientZoneCount: e183.totals.clientZoneCount,
        activeZoneCount: e183.totals.activeZoneCount,
        legacySplitZoneCount: e183.totals.legacySplitZoneCount,
        shadowZoneCount: e183.totals.shadowZoneCount,
        placeholderZoneCount: e183.totals.placeholderZoneCount,
        splitResolverDivergentCount:
          e183.totals.splitResolverDivergentCount,
        portalRowCount: e183.totals.portalRowCount,
        portalUnconsumedRowCount: e183.totals.portalUnconsumedRowCount,
        gateCount: e183.totals.gateCount,
        gateRuntimeOpenComponentCount:
          e183.totals.gateRuntimeOpenComponentCount,
      },
    },
    summary: {
      findingCount: WEB_GAP_SPECS.length,
      openFindingCount: WEB_GAP_SPECS.length,
      runtimeClosedFindingCount: 0,
      runtimeClaim: false,
      staticOnly: true,
    },
    prohibitedClaims: [
      'Current Web quest/travel/material source inspection proves original runtime behavior.',
      'A static gap inventory authorizes product cutover or residual closure.',
      'No-current-round-capture means runtime unavailable rather than runtime parity established.',
    ],
  };
}

export const CAPTURE_PREREQUISITES = Object.freeze([
  Object.freeze({
    id: 'E186-P01',
    item: 'approved SSH host alias and external client configuration',
    secretHandling:
      'Reference only an external config/known-hosts path; never paste key or password material into artifacts.',
    targetClass: 'original-vm-readonly',
  }),
  Object.freeze({
    id: 'E186-P02',
    item: 'approved original client launch with observable display and GPU/API tracing',
    secretHandling: 'No credential material is required in E186 artifacts.',
    targetClass: 'original-client-runtime',
  }),
  Object.freeze({
    id: 'E186-P03',
    item: 'approved server process/actor instrumentation and synchronized clock',
    secretHandling: 'No credential material is required in E186 artifacts.',
    targetClass: 'original-server-runtime',
  }),
  Object.freeze({
    id: 'E186-P04',
    item: 'isolated replica recreated from the deployed 17-column ICharQuest schema',
    secretHandling:
      'Reference an external MySQL option file path only; deployed database writes remain forbidden.',
    targetClass: 'isolated-replica-only',
  }),
  Object.freeze({
    id: 'E186-P05',
    item: 'compilequest.c/qsttool or authoritative QuestStepID mapping plus non-empty Event/quest corpus',
    secretHandling: 'No credential material is required in E186 artifacts.',
    targetClass: 'read-only-recovery',
  }),
  Object.freeze({
    id: 'E186-P06',
    item: 'one replay identifier/epoch shared by client, server, database and GPU capture',
    secretHandling: 'No credential material is required in E186 artifacts.',
    targetClass: 'synchronized-runtime-capture',
  }),
  Object.freeze({
    id: 'E186-P07',
    item: 'sanitized capture storage and explicit approval for isolated write/failure cases',
    secretHandling: 'Sanitize host identity material before committing any new external artifact.',
    targetClass: 'external-capture-governance',
  }),
]);

export const CAPTURE_OPERATIONS = Object.freeze([
  Object.freeze({
    id: 'E186-C01',
    title: 'Read-only SSH host, process, file-identity and display inventory',
    primaryBlockerCode: 'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
    blockerCodes: Object.freeze(['RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE']),
    gateIds: Object.freeze(['E177-G01', 'E177-G03']),
    allowedModes: Object.freeze(['read-only']),
    targetClass: 'original-vm-readonly',
    commands: Object.freeze([
      'ssh -F <external-ssh-config> -o BatchMode=yes -o StrictHostKeyChecking=yes <approved-host-alias> "id; uname -a; ps -eo pid,user,comm,args; ss -lntp"',
      'ssh -F <external-ssh-config> -o BatchMode=yes -o StrictHostKeyChecking=yes <approved-host-alias> "sha256sum <approved-client-binary> <approved-server-binaries> <approved-qst-files>"',
      'ssh -F <external-ssh-config> -o BatchMode=yes -o StrictHostKeyChecking=yes <approved-host-alias> "ls -l /dev/dri /tmp/.X11-unix 2>/dev/null || true"',
    ]),
    evidenceActions: Object.freeze([
      'Record hostname-independent capture epoch, process census, binary/QST hashes and display/GPU inventory.',
      'Do not invoke a password prompt, write remote files or execute game binaries in this operation.',
    ]),
    acceptance: Object.freeze([
      'Every command exits with an auditable status and no remote write.',
      'File identities match the pinned E177 binary/QST obligations before capture begins.',
    ]),
    stopCondition:
      'Stop if external configuration is unavailable, BatchMode requests a secret or SSH identity differs from the approved target.',
  }),
  Object.freeze({
    id: 'E186-C02',
    title: 'Original client camera/D3D, door/Event and QST UI runtime trace',
    primaryBlockerCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    blockerCodes: Object.freeze(['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE']),
    gateIds: Object.freeze(['E177-G05']),
    allowedModes: Object.freeze(['read-only-observation']),
    targetClass: 'original-client-runtime',
    commands: Object.freeze([
      '<approved-client-launcher> --profile <approved-readonly-observer> --capture-epoch <approved-epoch> --output <approved-capture-directory>',
    ]),
    evidenceActions: Object.freeze([
      'Capture camera/sorter paths, transparent membership, flag+0x34 access, raw 0x89/0x91/0x93/0x94/0x97 dispatch and D3D8 call sites.',
      'Capture the 12-byte 0x8002 request with optional +6 bytes, category-11 observation, QST UI framing and the same-frame client timeline.',
    ]),
    acceptance: Object.freeze([
      'Client commands and response frames bind to concrete spawn IDs and one capture epoch.',
      'No synthetic frame or decompiler interpretation is substituted for an observed client execution.',
    ]),
    stopCondition:
      'Stop if no original client process/display/observer is available or if capture would mutate game state outside an approved isolated case.',
  }),
  Object.freeze({
    id: 'E186-C03',
    title: 'Original server actor, door/Event and quest evaluation trace',
    primaryBlockerCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    blockerCodes: Object.freeze([
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    ]),
    gateIds: Object.freeze(['E177-G06', 'E177-G09']),
    allowedModes: Object.freeze(['read-only-observation']),
    targetClass: 'original-server-runtime',
    commands: Object.freeze([
      '<approved-server-observer> --attach <approved-server-process> --epoch <approved-epoch> --output <approved-capture-directory>',
    ]),
    evidenceActions: Object.freeze([
      'Trace actor -> caller -> complete frame -> interpreter -> DoUpChangeTarget -> state/Event/fallback outcome.',
      'Trace quest input classes, running-slot bounds, reward idempotence, producer failures and reconnect behavior.',
    ]),
    acceptance: Object.freeze([
      'State changes and Event outcomes are captured with timestamp, spawn IDs, category/state fields and replayable inputs.',
      'Authoritative non-empty Event/quest corpus is identified separately from the currently empty deployed tables.',
    ]),
    stopCondition:
      'Stop if live instrumentation would change deployed data or if no non-empty valid corpus can be supplied.',
  }),
  Object.freeze({
    id: 'E186-C04',
    title: 'GPU adapter, D3D8 state-dispatch and framebuffer capture',
    primaryBlockerCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    blockerCodes: Object.freeze(['RUNTIME-GPU-CAPTURE-UNAVAILABLE']),
    gateIds: Object.freeze(['E177-G07']),
    allowedModes: Object.freeze(['read-only-observation']),
    targetClass: 'original-client-gpu-runtime',
    commands: Object.freeze([
      '<approved-gpu-trace-tool> --capture-epoch <approved-epoch> --frame-window <approved-frame-window> --output <approved-capture-directory>',
    ]),
    evidenceActions: Object.freeze([
      'Record adapter/capabilities, raw state setter ordinal, draw order, shader/fixed-function inputs and framebuffer pixels.',
      'Isolate bear alpha-test-only, SuperSpray blend-only, explicit ZBuffer selection, UV sampling and empty-keyframe cases.',
    ]),
    acceptance: Object.freeze([
      'One epoch yields raw API trace, per-object property selection, draw order and exact output pixels.',
      'Pixel comparisons identify which static state value or controller output caused each difference.',
    ]),
    stopCondition:
      'Stop if capture is passive inventory only or cannot bind raw ordinal calls to a framebuffer result.',
  }),
  Object.freeze({
    id: 'E186-C05',
    title: 'Isolated deployed-schema database save, reward, rollback and failure replay',
    primaryBlockerCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    blockerCodes: Object.freeze(['RUNTIME-DATABASE-REPLICA-UNAVAILABLE']),
    gateIds: Object.freeze(['E177-G08']),
    allowedModes: Object.freeze([
      'deployed-read-only-snapshot',
      'isolated-replica-write-replay',
    ]),
    targetClass: 'isolated-replica-only',
    commands: Object.freeze([
      'mysql --defaults-extra-file=<external-readonly-option-file> --batch --raw < <approved-readonly-schema-query.sql>',
      'mysql --defaults-extra-file=<external-isolated-replica-option-file> --batch --raw --execute="SELECT @@hostname, @@port, DATABASE(), @@read_only;"',
      'mysql --defaults-extra-file=<external-isolated-replica-option-file> --batch --raw < <approved-isolated-replay.sql>',
    ]),
    evidenceActions: Object.freeze([
      'Recreate the live 17-column ICharQuest schema on an isolated replica and hash before/after rows.',
      'Exercise all twelve QuestStepID slots plus save, reward idempotence, rollback, sparse/out-of-bounds slots and failure injection.',
      'Verify ticket 2030/2031 consumption/rollback only on the same isolated replica class.',
    ]),
    acceptance: Object.freeze([
      'Replica identity is checked immediately before any write; deployed-host writes remain forbidden.',
      'Each success/failure case has deterministic input, before/after database diff and rollback outcome.',
    ]),
    stopCondition:
      'Stop if replica identity is not proven, if writes would reach the deployed database or if migration history is unavailable.',
  }),
  Object.freeze({
    id: 'E186-C06',
    title: 'QST compiler recovery, authoritative step mapping and non-empty Event corpus',
    primaryBlockerCode: 'RUNTIME-QST-COMPILER-MISSING',
    blockerCodes: Object.freeze([
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    ]),
    gateIds: Object.freeze(['E177-G04', 'E177-G09']),
    allowedModes: Object.freeze(['read-only-recovery']),
    targetClass: 'original-vm-readonly',
    commands: Object.freeze([
      'ssh -F <external-ssh-config> -o BatchMode=yes -o StrictHostKeyChecking=yes <approved-host-alias> "find <approved-qst-directory> -maxdepth 1 -type f -print0 | sort -z | xargs -0 sha256sum"',
      'mysql --defaults-extra-file=<external-readonly-option-file> --batch --raw < <approved-readonly-qst-corpus-query.sql>',
    ]),
    evidenceActions: Object.freeze([
      'Recover compilequest.c/qsttool or an authoritative mapping from QST step tokens to QuestStepID.',
      'Acquire an authoritative non-empty Event/SpawnGroup/NewQuest/NewQuestStep corpus without mutating the deployed database.',
    ]),
    acceptance: Object.freeze([
      'All 22 pinned QST steps receive a one-to-one authoritative mapping or remain explicitly null with a documented block.',
      'Non-empty corpus rows preserve exact file/archive/SQL identity and trigger inputs.',
    ]),
    stopCondition:
      'Stop on guessed step numbering, fabricated Event rows or any write to the deployed database.',
  }),
  Object.freeze({
    id: 'E186-C07',
    title: 'Synchronized cross-process client/server/database/GPU epoch trace and Web parity replay',
    primaryBlockerCode: 'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    blockerCodes: Object.freeze([
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    gateIds: Object.freeze(['E177-G10', 'E177-G11']),
    allowedModes: Object.freeze(['synchronized-read-only-capture']),
    targetClass: 'synchronized-runtime-capture',
    commands: Object.freeze([
      'ssh -F <external-ssh-config> -o BatchMode=yes -o StrictHostKeyChecking=yes <approved-host-alias> "date -u +%s.%N; ps -eo pid,lstart,comm,args"',
      '<approved-packet-observer> --epoch <approved-epoch> --interface <approved-interface> --write <approved-capture-directory>/epoch.pcap',
    ]),
    evidenceActions: Object.freeze([
      'Bind one captured client input, server state/Event/database timeline, GPU frames and protocol packets to a single epoch.',
      'Replay that exact sequence through isolated Web and compare state and pixels without fallback assumptions.',
    ]),
    acceptance: Object.freeze([
      'Clock alignment and correlation IDs resolve client/server/DB/GPU events in one timeline.',
      'Web parity report cites the captured sequence, expected state and pixel diff for every claimed closure.',
    ]),
    stopCondition:
      'Stop if captures are separate snapshots, clocks are unsynchronized or Web replay changes the input sequence.',
  }),
]);

export function buildReadonlyCapturePlan() {
  const coveredBlockedGateIds = sortedUnique(
    CAPTURE_OPERATIONS.flatMap((operation) => operation.gateIds)
      .filter((id) => id !== 'E177-G01' && id !== 'E177-G03'),
  );
  return {
    currentRoundCapability: CURRENT_ROUND_CAPABILITY,
    credentialPolicy: {
      credentialValuesEmbedded: false,
      credentialValuesReadByVerifier: false,
      credentialValuesRecorded: false,
      secretStore: 'external-only',
      placeholderStyle: 'angle-bracket',
      passwordFlagsAllowed: false,
      privateKeyContentAllowed: false,
      connectionUriWithSecretAllowed: false,
      deployedDatabaseWritesAllowed: false,
    },
    executionPolicy: {
      verifierExecutesOperations: false,
      requiresExternalApproval: true,
      allTemplatesSanitizedForPlaceholders: true,
      readOnlyFirst: true,
      isolatedReplicaRequiredForWrites: true,
      captureEpochRequiredForParity: true,
      autoDowngradeAllowed: false,
    },
    prerequisites: [...CAPTURE_PREREQUISITES],
    operations: CAPTURE_OPERATIONS.map((operation) => ({
      ...operation,
      status: 'blocked-external-capture-required',
      verifierExecuted: false,
      runtimeClaim: false,
    })),
    coverage: {
      operationCount: CAPTURE_OPERATIONS.length,
      coveredE177GateIds: sortedUnique(
        CAPTURE_OPERATIONS.flatMap((operation) => operation.gateIds),
      ),
      coveredBlockedGateIds,
      blockedGateCount: coveredBlockedGateIds.length,
      expectedBlockedGateCount: 8,
      primaryBlockerCodes: sortedUnique(
        CAPTURE_OPERATIONS.map((operation) => operation.primaryBlockerCode),
      ),
      runsWithoutCredentials: CAPTURE_OPERATIONS.filter((operation) => (
        operation.id !== 'E186-C01'
      )).length,
    },
    minimalReadOnlyOrder: [
      'E186-C01',
      'E186-C06',
      'E186-C05',
      'E186-C02',
      'E186-C03',
      'E186-C04',
      'E186-C07',
    ],
    failureFallback: {
      preserveExistingBaseline: true,
      closeNoResidualsOnFailure: true,
      reportBlockerWithSanitizedIdentity: true,
      retryOnlyAfterExternalPrerequisiteChange: true,
      prohibitedFallback:
        'Do not replace missing runtime capture with static inference, synthetic frames or credential probing.',
    },
  };
}

export const E186_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E186-I01',
    priority: 'P0',
    implementationStatus: 'offline-harness-ready-external-execution-blocked',
    requirement:
      'Implement an offline-testable read-only runtime capture harness and fail-closed gate ledger that emits sanitized artifacts, correlates epochs and cannot run writes against the deployed database or synthesize missing evidence.',
    originalEvidenceRefs: Object.freeze([
      'E177 static-original-position.json',
      'E177 residual-closure-matrix.json',
      'E186 readonly-capture-plan.json',
    ]),
    residualIds: Object.freeze([
      'E112-R17',
      'E112-R18',
      'E114-R20',
      'E114-R21',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      'RUNTIME-ISOLATED-CAPTURE-APPROVAL-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze([]),
    prohibitedShortcut:
      'Do not embed credentials, accept plaintext secret values, write to the deployed database or mark a capture complete when its operation is skipped.',
    acceptanceEvidence:
      'Offline fixtures validate command placeholders, target-class guards, epoch correlation, fail-closed gate accounting and sanitized output; execution remains blocked until an approved capture session runs all required operations.',
  }),
  Object.freeze({
    id: 'E186-I02',
    priority: 'P0',
    implementationStatus: 'open-blocked-by-runtime-evidence',
    requirement:
      'Capture camera/sorter and D3D8 runtime paths: sorter binding/+0x34, transparent membership, Z->Y->X/final comparator tail-to-head replay, raw 0x89/0x91/0x93/0x94/0x97 ordinals, device dispatch, draw order and pixels.',
    originalEvidenceRefs: Object.freeze([
      'E177 static-original-position.json#cameraD3d',
      'E112 evidence.json',
      'E171 Cull correction report',
      'E185 alpha-runtime-contract.json',
    ]),
    residualIds: Object.freeze([
      'E112-R04',
      'E112-R05',
      'E112-R06',
      'E112-R07',
      'E112-R08',
      'E112-R09',
      'E112-R10',
      'E112-R11',
      'E112-R18',
      'E185-R01',
      'E185-R02',
      'E185-R06',
      'E185-R07',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I01', 'E177-G05', 'E177-G07']),
    prohibitedShortcut:
      'Do not name raw numeric ordinals without authoritative ABI evidence or implement Web culling/alpha/zBuffer changes from static formulas alone.',
    acceptanceEvidence:
      'One client/GPU trace binds property objects, raw setter ordinals, sorter membership, draw order and framebuffer differences across opaque, bear alpha-test and SuperSpray blend cases.',
  }),
  Object.freeze({
    id: 'E186-I03',
    priority: 'P0',
    implementationStatus: 'open-blocked-by-runtime-evidence',
    requirement:
      'Capture the complete door/Event chain: 12-byte 0x8002 request with prefix 0xb38c and source/target fields, optional +6 behavior, all four static callers, DoUpChangeTarget raw type 0x10, category-11 0x100->0x200/timestamp/strict >9 s reset, category 11 non-attackable/12 non-attackable behavior and Event fallback.',
    originalEvidenceRefs: Object.freeze([
      'E177 static-original-position.json#doorEvent',
      'E112 camera-scene-d3d-contract.json',
      'E112 door-linkmob-data-contract.json',
      'E183 teleport-interaction-layer-graph.json#doorEvent',
    ]),
    residualIds: Object.freeze([
      'E112-R01',
      'E112-R02',
      'E112-R03',
      'E112-R12',
      'E112-R13',
      'E112-R14',
      'E112-R15',
      'E112-R16',
      'E183-R08',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I01', 'E177-G05', 'E177-G06', 'E177-G09']),
    prohibitedShortcut:
      'Do not add a category-11 0x200 writer, make category 11 attackable, infer Event execution from empty tables or invent failed-join/type4 fallback behavior.',
    acceptanceEvidence:
      'A synchronized captured request reaches actor/interpreter state and Event outcome with exact bytes, spawn IDs, category/state/timestamp and valid-corpus tags.',
  }),
  Object.freeze({
    id: 'E186-I04',
    priority: 'P0',
    implementationStatus: 'open-blocked-by-runtime-evidence',
    requirement:
      'Recover authoritative QuestStepID mapping/compiler behavior and capture original quest evaluation plus deployed 17-column ICharQuest persistence: 12 slots, save/reward idempotence, rollback, sparse/bounds cases, producer failure and reconnect.',
    originalEvidenceRefs: Object.freeze([
      'E177 static-original-position.json#qstCompiler',
      'E177 qst-db-replay-input.json',
      'E114 quest-engine-contract.json',
      'E114 input-reward-contract.json',
      'E114 protocol-chain-contract.json',
    ]),
    residualIds: Object.freeze([
      'E114-R01',
      'E114-R02',
      'E114-R03',
      'E114-R04',
      'E114-R05',
      'E114-R06',
      'E114-R07',
      'E114-R08',
      'E114-R09',
      'E114-R10',
      'E114-R11',
      'E114-R12',
      'E114-R13',
      'E114-R14',
      'E114-R15',
      'E114-R16',
      'E114-R17',
      'E114-R18',
      'E114-R19',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze([
      'E186-I01',
      'E177-G04',
      'E177-G05',
      'E177-G06',
      'E177-G08',
      'E177-G09',
    ]),
    prohibitedShortcut:
      'Do not assign speculative QuestStepIDs, fabricate NewQuest/NewQuestStep rows, ignore producer failures or treat canonical 8-column DDL as the live 17-column schema.',
    acceptanceEvidence:
      'Every pinned QST step maps one-to-one or stays null; isolated replica traces cover success and every failure path with before/after hashes and exact slot/reward deltas.',
  }),
  Object.freeze({
    id: 'E186-I05',
    priority: 'P0',
    implementationStatus: 'open-blocked-by-runtime-evidence',
    requirement:
      'Validate the 49-zone identity/resource/travel graph at runtime: active/legacy/shadow/placeholder admission, 43 divergent split centers, 42 Portal rows including 36 unconsumed, 110 ZoningPoint rows, ticket 2030/2031 enforcement and rollback, 36 gate bindings and 11-layer 499/410 seam/collision behavior.',
    originalEvidenceRefs: Object.freeze([
      'E183 zone49-master-matrix.json',
      'E183 large-zone-composition.json',
      'E183 teleport-interaction-layer-graph.json',
      'E183 reachability-and-orientation-audit.json',
      'E137 split divergence report',
    ]),
    residualIds: Object.freeze([
      'E183-R01',
      'E183-R02',
      'E183-R03',
      'E183-R04',
      'E183-R05',
      'E183-R06',
      'E183-R07',
      'E183-R08',
      'E183-R09',
      'E183-R10',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      'RUNTIME-VALID-CORPUS-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze([
      'E186-I01',
      'E177-G05',
      'E177-G06',
      'E177-G07',
      'E177-G08',
      'E177-G09',
      'E177-G10',
    ]),
    prohibitedShortcut:
      'Do not treat Portal destination rows as source edges, infer /v420.raw ownership, merge interaction layers or claim composite texture alignment equals runtime collision/visual parity.',
    acceptanceEvidence:
      'Captured original/Web route, ticket, portal/gate visibility, terrain/seam geometry, lighting, collision and pixels agree for every residual acceptance case.',
  }),
  Object.freeze({
    id: 'E186-I06',
    priority: 'P0',
    implementationStatus: 'open-blocked-by-runtime-evidence',
    requirement:
      'Capture original material/controller runtime semantics for seven NIFs/eight shapes: absent stencil defaults, explicit ZBuffer object selection, flags 13036 vs 4109, noSorter consumer, additive/emissive pixels, four UV controllers through end=6.6666669845581055, empty keyframe behavior and full SuperSpray semantics.',
    originalEvidenceRefs: Object.freeze([
      'E185 material-state-contract.json',
      'E185 alpha-runtime-contract.json',
      'E185 controller-contract.json',
    ]),
    residualIds: Object.freeze([
      'E185-R01',
      'E185-R02',
      'E185-R03',
      'E185-R04',
      'E185-R05',
      'E185-R06',
      'E185-R07',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I01', 'E177-G05', 'E177-G07', 'E177-G10']),
    prohibitedShortcut:
      'Do not equate flags 13036 and 4109, synthesize stencil defaults, borrow E98 portal keys for Loft02, or treat the 55-record SuperSpray candidate layout as a simulator.',
    acceptanceEvidence:
      'Per-object state/property traces and frame samples across start/mid/end/wrap plus 55-slot particle boundaries match original client outputs and documented Web behavior.',
  }),
  Object.freeze({
    id: 'E186-I07',
    priority: 'P1',
    implementationStatus: 'open-product-cutover-blocked-by-runtime-map',
    requirement:
      'Keep the current Web temporary quest engine explicitly isolated and add a fail-closed capability/contract gate before any cutover to original QST definitions or the deployed 17-column ICharQuest model.',
    originalEvidenceRefs: Object.freeze([
      'gayax-web/src/npc-gameplay.js',
      'gayax-web/src/db.js',
      'gayax-web/src/realtime.js',
      'E186 web-gap-contract.json#E186-W01',
    ]),
    residualIds: Object.freeze([
      'E114-R02',
      'E114-R04',
      'E114-R15',
      'E114-R19',
      'E114-R20',
      'E114-R21',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
      'RUNTIME-QST-COMPILER-MISSING',
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I04', 'E186-I01']),
    prohibitedShortcut:
      'Do not ship temporary quest definitions or SQLite rows as original content or delete them before an approved capture-backed migration/rollback exists.',
    acceptanceEvidence:
      'Contract tests prove temporary-id/schema isolation; cutover tests require captured QST mappings, migrated data, replay parity and rollback.',
  }),
  Object.freeze({
    id: 'E186-I08',
    priority: 'P1',
    implementationStatus: 'open-product-cutover-blocked-by-runtime-map',
    requirement:
      'Keep the Web portal/travel/ticket path explicitly separate from the original 0x8002 door/category-11/Event chain, and add parity-gated adapters only after cross-process captures identify the authoritative transition path.',
    originalEvidenceRefs: Object.freeze([
      'gayax-web/src/realtime.js',
      'gayax-web/src/travel-network.js',
      'E186 web-gap-contract.json#E186-W02',
      'E177 static-original-position.json#doorEvent',
    ]),
    residualIds: Object.freeze([
      'E112-R01',
      'E112-R02',
      'E112-R03',
      'E112-R12',
      'E112-R13',
      'E112-R14',
      'E112-R15',
      'E112-R16',
      'E183-R05',
      'E183-R06',
      'E183-R08',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I03', 'E186-I05', 'E186-I01']),
    prohibitedShortcut:
      'Do not retain Web translocate/ticket behavior as a silent substitute for captured original door/Event outcomes or add speculative Event fallbacks.',
    acceptanceEvidence:
      'An isolated replay produces identical client/server/database outcomes for normal travel, invalid door, timeout/reset, ticket failure/rollback and reconnect cases.',
  }),
  Object.freeze({
    id: 'E186-I09',
    priority: 'P1',
    implementationStatus: 'open-renderer-state-blocked-by-runtime-evidence',
    requirement:
      'Complete the static material-state export contract without inventing GPU behavior, then wire exact alpha/zBuffer/stencil/sorting/controller consumption only behind a versioned, rollbackable renderer contract after capture evidence.',
    originalEvidenceRefs: Object.freeze([
      'E185 implementation-contract.json',
      'E186 web-gap-contract.json#E186-W03',
      'E171 Cull correction report',
    ]),
    residualIds: Object.freeze([
      'E112-R04',
      'E112-R05',
      'E112-R06',
      'E112-R07',
      'E112-R09',
      'E112-R10',
      'E112-R11',
      'E183-R09',
      'E183-R10',
      'E185-R01',
      'E185-R02',
      'E185-R03',
      'E185-R04',
      'E185-R05',
      'E185-R06',
      'E185-R07',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I02', 'E186-I06', 'E177-G07']),
    prohibitedShortcut:
      'Do not change cull/depth/stencil/blend behavior while exporting raw state, and do not claim audit fields or static candidate synthesis are runtime parity.',
    acceptanceEvidence:
      'Static export round-trips all eight E185 shapes without field collapse; feature-gated renderer output and pixels match captured original states with rollback fixtures.',
  }),
  Object.freeze({
    id: 'E186-I10',
    priority: 'P0',
    implementationStatus: 'open-continuous-gate',
    requirement:
      'Keep the E177/E183/E185 residual registers synchronized with E186 and close a parent residual only through its exact captured acceptance fixture, never through this static reconciliation.',
    originalEvidenceRefs: Object.freeze([
      'E186 runtime-residual-ledger.json',
      'E177 residual-closure-matrix.json',
      'E183 implementation-contract.json',
      'E185 implementation-contract.json',
    ]),
    residualIds: Object.freeze([
      'E112-R01',
      'E112-R02',
      'E112-R03',
      'E112-R04',
      'E112-R05',
      'E112-R06',
      'E112-R07',
      'E112-R08',
      'E112-R09',
      'E112-R10',
      'E112-R11',
      'E112-R12',
      'E112-R13',
      'E112-R14',
      'E112-R15',
      'E112-R16',
      'E112-R17',
      'E112-R18',
      'E114-R01',
      'E114-R02',
      'E114-R03',
      'E114-R04',
      'E114-R05',
      'E114-R06',
      'E114-R07',
      'E114-R08',
      'E114-R09',
      'E114-R10',
      'E114-R11',
      'E114-R12',
      'E114-R13',
      'E114-R14',
      'E114-R15',
      'E114-R16',
      'E114-R17',
      'E114-R18',
      'E114-R19',
      'E114-R20',
      'E114-R21',
      'E183-R01',
      'E183-R02',
      'E183-R03',
      'E183-R04',
      'E183-R05',
      'E183-R06',
      'E183-R07',
      'E183-R08',
      'E183-R09',
      'E183-R10',
      'E185-R01',
      'E185-R02',
      'E185-R03',
      'E185-R04',
      'E185-R05',
      'E185-R06',
      'E185-R07',
    ]),
    blockerCodes: Object.freeze([
      'RUNTIME-WEB-PARITY-UNAVAILABLE',
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    ]),
    dependsOn: Object.freeze(['E186-I01', 'E177-G10', 'E177-G11']),
    prohibitedShortcut:
      'Do not bulk-close residual IDs, change parent grades or promote static tests to runtime closure.',
    acceptanceEvidence:
      'Every closure references a captured artifact, exact input epoch and acceptance assertion; any failed or absent capture leaves the residual open.',
  }),
]);

export const E186_DEPENDENCY_ORDER = Object.freeze([
  'Freeze E186 static ledger, Web-gap contract, read-only capture plan and report without modifying product code.',
  'Implement offline-testable E186-I01 capture harness and fail-closed gate accounting.',
  'Obtain approved read-only SSH/client/server/GPU/database/QST capture prerequisites; execute E186-C01 through E186-C04 and C06 under sanitized capture rules.',
  'Execute isolated-replica E186-C05 for quest slots, rewards, rollback, failures and ticket consumption.',
  'Capture one synchronized E186-C07 epoch and replay the identical sequence through original and Web state/pixel comparators.',
  'Close camera/D3D, door/Event, QST/DB and E183/E185 residuals only through their own acceptance fixtures.',
  'Land versioned product slices behind capability gates with rollback and dual-run diffs; keep temporary Web paths isolated until cutover approval.',
  'Recompute parent residual registers and parity claims from captured evidence, not static E186 artifacts.',
]);

export const E186_PROHIBITED_CLAIMS = Object.freeze([
  'E186 closes any parent residual or reduces the parent runtime-open count.',
  'E186 or current Web source inspection proves original runtime, GPU, database-write or pixel parity.',
  'E177 closed SSH/DB identity gates satisfy client, actor, Event or GPU behavior gates.',
  'Temporary sandbox-frontier-trial or SQLite character_quests is original quest content or the deployed ICharQuest schema.',
  'Web portal travel edges, translocate or ticket policy constants are the original 0x8002/category-11/Event chain.',
  'rawNifState audit export or E185 static candidate layouts are GPU state consumption or full particle simulation.',
  'Portal destination anchors are source-zone edges, /v420.raw ownership is proven, or composite seams prove runtime collision/geometry parity.',
  'Command placeholders in E186 authorize credential guessing, deployed database writes or unattended client/server mutation.',
]);

export function buildImplementationContract({
  ledger,
  sourceContract,
}) {
  const ledgerIds = new Set(ledger.rows.map((row) => row.id));
  const coveredResidualIds = sortedUnique(
    E186_IMPLEMENTATION_REQUIREMENTS.flatMap((row) => row.residualIds),
  );
  requireCondition(
    coveredResidualIds.length === ledger.rows.length
      && coveredResidualIds.every((id) => ledgerIds.has(id)),
    'implementation-residual-coverage-mismatch',
    `covered=${coveredResidualIds.length} ledger=${ledger.rows.length}`,
  );
  return {
    residualSummary: {
      total: ledger.rows.length,
      open: ledger.rows.length,
      closedByE186: 0,
      ids: ledger.rows.map((row) => row.id),
    },
    staticReconciliationOutcomes: [
      'E177 retains 39/39 runtime-open residuals and 3 closed / 8 blocked access-or-input gates.',
      'E183 retains 49 client zones (17 active, 29 legacy split, 1 shadow, 2 placeholder), 43 split divergences, 36 unconsumed Portal rows and 216 gate runtime components open.',
      'E185 retains 7/7 runtime-open residuals across material, sorting, UV, particle, empty keyframe, stencil/ZBuffer and Web-consumer gaps.',
      'Current Web quests use one temporary definition and an 8-column SQLite character_quests table with zero QuestStepID columns.',
      'Current Web travel uses Web portal edges, translocate and ticket helpers with zero occurrences of 0x8002, 0xb38c or original door/Event symbols in the pinned sources.',
      `E186 anchors ${sourceContract.anchorCount} current Web source anchors across five pinned files and pins zero W068 working-tree files.`,
      'No live SSH, database, client, server, GPU, compiler or cross-process capture is executed or claimed in this round.',
    ],
    dependencyOrder: [...E186_DEPENDENCY_ORDER],
    implementationRequirements: E186_IMPLEMENTATION_REQUIREMENTS.map((row) => ({
      ...row,
      originalEvidenceRefs: [...row.originalEvidenceRefs],
      residualIds: [...row.residualIds],
      blockerCodes: [...row.blockerCodes],
      dependsOn: [...row.dependsOn],
    })),
    firstForwardImplementationSlice: {
      id: 'E186-FS01',
      title: 'Offline-testable read-only runtime capture harness and fail-closed gate ledger',
      requirementIds: ['E186-I01'],
      canStartWithoutRuntimeCredentials: true,
      modifiesProductBehavior: false,
      externalExecutionStillRequiredForClosure: true,
      filesMayBeNewOnly: true,
      acceptance: [
        'Offline fixtures exercise all seven capture operations and eight blocked E177 gate mappings.',
        'Placeholder-only commands reject embedded credentials and deployed-database writes.',
        'Skipped capture leaves every parent residual open and emits a sanitized blocker report.',
        'One capture epoch correlates client, server, database, GPU and Web replay identifiers.',
      ],
      prohibitedShortcut:
        'The harness must not generate synthetic evidence or treat a dry run as captured runtime evidence.',
    },
    firstProductCodeSlice: {
      id: 'E186-FS02',
      title:
        'Complete versioned environment material-state export without changing GPU draw behavior',
      requirementIds: ['E185-I01', 'E186-I09'],
      canStartWithoutRuntimeEvidence: true,
      prerequisite:
        'Wait for the current W068 owner to release the four dirty environment files before editing.',
      modifiesGpuDrawBehavior: false,
      acceptance: [
        'Round-trip all eight E185 shapes/eight primitives preserving explicit values and absent stencil.',
        'Preserve testFunction/noSorter, applyMode, vertex color/lighting, dark texture slot, material/emissive and explicit ZBuffer semantics.',
        'Keep rawNifState audit-only in draw passes and keep E185-R01 through E185-R07 open.',
      ],
      prohibitedShortcut:
        'Do not turn the export patch into a speculative cull/depth/blend/stencil renderer change.',
    },
    capturePlanBinding: {
      operationIds: CAPTURE_OPERATIONS.map((operation) => operation.id),
      primaryBlockerCodes: [
        CURRENT_ROUND_CAPABILITY.blockerCode,
        ...sortedUnique(
          CAPTURE_OPERATIONS.map((operation) => operation.primaryBlockerCode),
        ),
      ],
      noAutoDowngrade: true,
    },
    prohibitedClaims: [...E186_PROHIBITED_CLAIMS],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs',
      'node --check gayax-web/test/e186-runtime-residual-a-static-reconciliation.test.js',
      'node gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs --write',
      'node gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs --verify',
      'node gayax-web/scripts/verify-e186-runtime-residual-a-static-reconciliation.mjs',
      'node --test --test-reporter=spec gayax-web/test/e186-*.test.js',
    ],
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    evidenceGrade: 'C',
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

function buildEvidenceDocument({
  pinned,
  upstream,
  sourceContract,
  ledger,
  webGap,
  capturePlan,
  implementation,
}) {
  const e177Rows = ledger.rows.filter((row) => row.parentEvidenceId === 'E177');
  const sourceSnapshots = [
    'web-realtime',
    'web-db',
    'web-npc-gameplay',
    'web-travel-network',
    'web-map-zone-authority',
  ].map((id) => {
    const entry = pinned.byId[id];
    return {
      id,
      role: entry.pin.role,
      ...entry.identity,
    };
  });
  const totals = {
    inputPins: INPUT_PINS.length,
    upstreamEvidenceFiles: 21,
    webSourceFiles: 5,
    referencePins: 7,
    parentRuntimeResiduals: 39,
    zoneCrossCheckResiduals: 10,
    materialControllerResiduals: 7,
    parentResiduals: 56,
    runtimeOpenResiduals: 56,
    runtimeClosedResiduals: 0,
    e177ClosedGates: 3,
    e177BlockedGates: 8,
    webGapFindings: 5,
    capturePrerequisites: 7,
    captureOperations: 7,
    implementationRequirements: 10,
    crosslinks: ledger.crosslinkCount,
  };
  return {
    inputPins: INPUT_PINS.map((pin) => {
      const entry = pinned.byId[pin.id];
      return {
        id: pin.id,
        role: pin.role,
        ...entry.identity,
      };
    }),
    upstreamCrossCheck: {
      E112: {
        pinId: 'e112-evidence',
        residualCount: e177Rows.filter((row) => row.sourceRound === 'E112').length,
        runtimeOpenCount: e177Rows.filter((row) => row.sourceRound === 'E112').length,
      },
      E114: {
        pinId: 'e114-quest-engine-contract',
        residualCount: e177Rows.filter((row) => row.sourceRound === 'E114').length,
        runtimeOpenCount: e177Rows.filter((row) => row.sourceRound === 'E114').length,
      },
      E137: {
        pinId: 'e137-report',
        staticRole: '47 split centers and 43 divergences lineage',
      },
      E171: {
        pinId: 'e171-report',
        staticRole: 'one-sided triangle/Cull correction lineage',
      },
      E177: {
        pinId: 'e177-residual-closure-matrix',
        residualCount: 39,
        runtimeOpenCount: 39,
        runtimeClosedCount: 0,
        gateSummary: ledger.gateSummary,
        primaryBlockerCensus: ledger.primaryBlockerCensus,
      },
      E183: {
        pinId: 'e183-implementation-contract',
        residualCount: 10,
        runtimeOpenCount: 10,
        runtimeClosedCount: 0,
        zoneCount: 49,
        activeZoneCount: 17,
        portalUnconsumedRowCount: 36,
      },
      E185: {
        pinId: 'e185-implementation-contract',
        residualCount: 7,
        runtimeOpenCount: 7,
        runtimeClosedCount: 0,
        targetNifCount: 7,
        shapeCount: 8,
      },
      manifestCrossChecks: upstream.manifests,
    },
    sourceSnapshots,
    sourceAnchorIds: sourceContract.anchors.map((anchor) => anchor.id),
    currentRoundCapability: CURRENT_ROUND_CAPABILITY,
    staticFacts: ledger.staticFacts,
    closureSummary: {
      staticReconciliationComplete: true,
      staticOnly: true,
      runtimeClaim: false,
      parentResidualCount: ledger.rows.length,
      runtimeOpenResidualCount: ledger.rows.length,
      runtimeClosedResidualCount: 0,
      residualsClosedByE186: [],
      e177ClosedAccessInputGates: 3,
      e177BlockedRuntimeGates: 8,
      webGapFindingCount: webGap.summary.openFindingCount,
      captureOperationCount: capturePlan.operations.length,
      implementationRequirementCount:
        implementation.implementationRequirements.length,
      currentRoundBlockerCode: CURRENT_ROUND_CAPABILITY.blockerCode,
    },
    outputSet: {
      expectedFiles: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      reportPath: REPORT_RELATIVE_PATH,
      reportIsOutputSetMember: false,
    },
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };
}

function expectCheck(checks, id, condition, detail = '') {
  checks.push({
    id,
    passed: Boolean(condition),
    detail: condition ? '' : detail,
  });
}

function expectedWorkstreamCounts() {
  return {
    'camera-material-d3d': 8,
    'door-event-qst-db': 27,
    'environment-material-controller': 7,
    'web-runtime-parity': 4,
    'world-zone-travel': 10,
  };
}

function expectedAggregateBlockerCensus() {
  return {
    'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE': 19,
    'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE': 1,
    'RUNTIME-DATABASE-REPLICA-UNAVAILABLE': 5,
    'RUNTIME-GPU-CAPTURE-UNAVAILABLE': 7,
    'RUNTIME-QST-COMPILER-MISSING': 1,
    'RUNTIME-SERVER-CAPTURE-UNAVAILABLE': 13,
    'RUNTIME-VALID-CORPUS-UNAVAILABLE': 6,
    'RUNTIME-WEB-PARITY-UNAVAILABLE': 3,
    'RUNTIME-WRITE-REPLAY-UNAVAILABLE': 1,
  };
}

export function verifyArtifactInvariants({
  evidence,
  ledgerDocument,
  webGapDocument,
  capturePlanDocument,
  implementationDocument,
}) {
  const checks = [];
  const add = (id, condition, detail = '') => (
    expectCheck(checks, id, condition, detail)
  );
  const metadataMatches = (document, fileName, artifact, purpose) => (
    document?.schema === OUTPUT_SCHEMAS[fileName]
      && document?.schemaVersion === SCHEMA_VERSION
      && document?.artifact === artifact
      && document?.evidenceId === ROUND.evidenceId
      && sameJson(document?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && document?.round === ROUND.round
      && document?.issue === ROUND.issue
      && document?.date === ROUND.date
      && document?.routeKey === ROUND.routeKey
      && sameJson(document?.routeIds, ROUND.routeIds)
      && document?.status === ROUND.status
      && document?.title === ROUND.title
      && document?.generatedAt === GENERATED_AT
      && document?.evidenceGrade === 'C'
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && document?.purpose === purpose
  );

  add(
    'E186-A001-evidence-metadata',
    metadataMatches(
      evidence,
      'evidence.json',
      'evidence',
      'Bind E186 frozen inputs, upstream cross-checks, static reconciliation totals and current-round runtime blockers.',
    ),
  );
  add(
    'E186-A002-evidence-readonly-boundary',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add(
    'E186-A003-evidence-current-capability',
    sameJson(evidence?.currentRoundCapability, CURRENT_ROUND_CAPABILITY),
  );
  const inputPins = evidence?.inputPins ?? [];
  add(
    'E186-A004-evidence-input-pins',
    inputPins.length === INPUT_PINS.length
      && new Set(inputPins.map((pin) => pin.id)).size === INPUT_PINS.length
      && new Set(inputPins.map((pin) => pin.path)).size === INPUT_PINS.length
      && sameJson(
        inputPins.map((pin) => [
          pin.id,
          pin.role,
          pin.path,
          pin.bytes,
          pin.lines,
          pin.sha256,
          pin.matched,
        ]),
        INPUT_PINS.map((pin) => [
          pin.id,
          pin.role,
          pin.path,
          pin.bytes,
          pin.lines,
          pin.sha256,
          true,
        ]),
      ),
  );
  add(
    'E186-A005-evidence-upstream-cross-check',
    evidence?.upstreamCrossCheck?.E112?.residualCount === 18
      && evidence?.upstreamCrossCheck?.E114?.residualCount === 21
      && evidence?.upstreamCrossCheck?.E177?.residualCount === 39
      && evidence?.upstreamCrossCheck?.E177?.runtimeOpenCount === 39
      && evidence?.upstreamCrossCheck?.E177?.runtimeClosedCount === 0
      && evidence?.upstreamCrossCheck?.E183?.residualCount === 10
      && evidence?.upstreamCrossCheck?.E185?.residualCount === 7
      && sameJson(
        evidence?.upstreamCrossCheck?.manifestCrossChecks,
        [
          { manifestId: 'e177-manifest', checked: 7, matched: 7, selfExcluded: true },
          { manifestId: 'e183-manifest', checked: 6, matched: 6, selfExcluded: true },
          { manifestId: 'e185-manifest', checked: 5, matched: 5, selfExcluded: true },
        ],
      ),
  );
  add(
    'E186-A006-evidence-closure-summary',
    evidence?.closureSummary?.staticReconciliationComplete === true
      && evidence?.closureSummary?.staticOnly === true
      && evidence?.closureSummary?.runtimeClaim === false
      && evidence?.closureSummary?.parentResidualCount === 56
      && evidence?.closureSummary?.runtimeOpenResidualCount === 56
      && evidence?.closureSummary?.runtimeClosedResidualCount === 0
      && sameJson(evidence?.closureSummary?.residualsClosedByE186, [])
      && evidence?.closureSummary?.e177ClosedAccessInputGates === 3
      && evidence?.closureSummary?.e177BlockedRuntimeGates === 8
      && evidence?.closureSummary?.currentRoundBlockerCode ===
        'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
  );
  add(
    'E186-A007-evidence-totals',
    sameJson(evidence?.totals, {
      inputPins: 33,
      upstreamEvidenceFiles: 21,
      webSourceFiles: 5,
      referencePins: 7,
      parentRuntimeResiduals: 39,
      zoneCrossCheckResiduals: 10,
      materialControllerResiduals: 7,
      parentResiduals: 56,
      runtimeOpenResiduals: 56,
      runtimeClosedResiduals: 0,
      e177ClosedGates: 3,
      e177BlockedGates: 8,
      webGapFindings: 5,
      capturePrerequisites: 7,
      captureOperations: 7,
      implementationRequirements: 10,
      crosslinks: 52,
    }),
  );
  add(
    'E186-A008-evidence-output-set',
    sameJson(evidence?.outputSet?.expectedFiles, OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.contentFiles, CONTENT_OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.schemas, OUTPUT_SCHEMAS)
      && evidence?.outputSet?.reportPath === REPORT_RELATIVE_PATH
      && evidence?.outputSet?.reportIsOutputSetMember === false,
  );
  add(
    'E186-A009-evidence-static-facts',
    sameJson(evidence?.staticFacts, ledgerDocument?.staticFacts)
      && evidence?.staticFacts?.cameraAndMaterial?.targetNifCount === 7
      && evidence?.staticFacts?.doorsEventsAndQuests?.qstStepCount === 22
      && evidence?.staticFacts?.worldAndTravel?.clientZoneCount === 49
      && evidence?.staticFacts?.currentWeb?.temporaryQuestCount === 1,
  );

  add(
    'E186-A010-ledger-metadata',
    metadataMatches(
      ledgerDocument,
      'runtime-residual-ledger.json',
      'runtime-residual-ledger',
      'Aggregate all 39 E177, 10 E183 and 7 E185 parent residuals into one fail-closed open runtime ledger.',
    ),
  );
  const rows = ledgerDocument?.rows ?? [];
  add(
    'E186-A011-ledger-open-rows',
    rows.length === 56
      && new Set(rows.map((row) => row.id)).size === 56
      && rows.every((row) => (
        row.status === 'open'
        && row.runtimeOpen === true
        && row.runtimeClosed === false
        && row.primaryBlockerCode
        && Array.isArray(row.blockerCodes)
        && row.blockerCodes.length > 0
        && Array.isArray(row.gateIds)
        && row.gateIds.length > 0
        && typeof row.acceptance === 'string'
        && row.acceptance.length > 0
        && typeof row.upstreamRef === 'string'
      )),
  );
  add(
    'E186-A012-ledger-source-counts',
    sameJson(ledgerDocument?.sourceCounts, { E177: 39, E183: 10, E185: 7 }),
  );
  add(
    'E186-A013-ledger-workstream-counts',
    sameJson(ledgerDocument?.workstreamCounts, expectedWorkstreamCounts()),
  );
  add(
    'E186-A014-ledger-parent-counts',
    sameJson(ledgerDocument?.parentEvidenceCounts, {
      E177: 39,
      E183: 10,
      E185: 7,
    }),
  );
  add(
    'E186-A015-ledger-primary-blockers',
    sameJson(ledgerDocument?.primaryBlockerCensus, {
      'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE': 11,
      'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE': 1,
      'RUNTIME-DATABASE-REPLICA-UNAVAILABLE': 4,
      'RUNTIME-GPU-CAPTURE-UNAVAILABLE': 3,
      'RUNTIME-QST-COMPILER-MISSING': 1,
      'RUNTIME-SERVER-CAPTURE-UNAVAILABLE': 11,
      'RUNTIME-VALID-CORPUS-UNAVAILABLE': 5,
      'RUNTIME-WEB-PARITY-UNAVAILABLE': 2,
      'RUNTIME-WRITE-REPLAY-UNAVAILABLE': 1,
    }),
  );
  add(
    'E186-A016-ledger-aggregate-blockers',
    sameJson(
      ledgerDocument?.aggregateBlockerCensus,
      countBy(rows, (row) => row.primaryBlockerCode),
    )
      && sameJson(
        ledgerDocument?.aggregateBlockerCensus,
        expectedAggregateBlockerCensus(),
      ),
  );
  add(
    'E186-A017-ledger-gate-summary',
    sameJson(ledgerDocument?.gateSummary, {
      total: 11,
      closed: 3,
      blocked: 8,
      closedIds: ['E177-G01', 'E177-G02', 'E177-G03'],
      blockedIds: [
        'E177-G04',
        'E177-G05',
        'E177-G06',
        'E177-G07',
        'E177-G08',
        'E177-G09',
        'E177-G10',
        'E177-G11',
      ],
    }),
  );
  const rowIds = new Set(rows.map((row) => row.id));
  add(
    'E186-A018-ledger-crosslinks',
    ledgerDocument?.crosslinkCount === 52
      && ledgerDocument?.crosslinkedAdditionalCount === 17
      && rows.every((row) => row.crosslinkIds.every((id) => rowIds.has(id)))
      && rows.filter((row) => row.parentEvidenceId === 'E183')
        .every((row) => row.crosslinkIds.length > 0)
      && rows.filter((row) => row.parentEvidenceId === 'E185')
        .every((row) => row.crosslinkIds.length > 0),
  );
  add(
    'E186-A019-ledger-closure-decision',
    ledgerDocument?.closureDecision?.outcome ===
      'no-parent-runtime-residual-closed'
      && ledgerDocument?.closureDecision?.parentResidualCount === 56
      && ledgerDocument?.closureDecision?.runtimeOpenCount === 56
      && ledgerDocument?.closureDecision?.runtimeClosedCount === 0
      && sameJson(ledgerDocument?.closureDecision?.residualsClosedByE186, [])
      && ledgerDocument?.closureDecision?.staticReconciliationOnly === true
      && ledgerDocument?.closureDecision?.currentRoundBlockerCode ===
        'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
  );
  add(
    'E186-A020-ledger-prohibited-claims',
    Array.isArray(ledgerDocument?.prohibitedClaims)
      && ledgerDocument.prohibitedClaims.length === 6,
  );
  add(
    'E186-A021-ledger-camera-material-facts',
    ledgerDocument?.staticFacts?.cameraAndMaterial?.e177CameraD3dResidualCount === 8
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.targetNifCount === 7
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.shapeCount === 8
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.vertexCount === 833
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.triangleCount === 934
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.uvSetCount === 12
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.shapesWithStencil === 0
      && sameJson(
        ledgerDocument?.staticFacts?.cameraAndMaterial?.alphaFlags,
        { 4109: 1, 13036: 2 },
      )
      && sameJson(
        ledgerDocument?.staticFacts?.cameraAndMaterial?.zBufferFlags,
        { 1: 1, 3: 7 },
      )
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.uvControllerCount === 4
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.uvEndTime ===
        6.6666669845581055
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.keyframeControllerCount === 1
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.keyframeNonEmptyCount === 0
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.particleSlotCount === 55
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.particleFiniteRecordCount === 26
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.particleNonFiniteRecordCount === 29
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.particleOutOfRangeSlotIndexCount === 40
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.runtimeMaterialObserved === false
      && ledgerDocument?.staticFacts?.cameraAndMaterial?.runtimeControllerObserved === false,
  );
  add(
    'E186-A022-ledger-door-quest-facts',
    ledgerDocument?.staticFacts?.doorsEventsAndQuests?.e177ResidualCount === 39
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.e177OpenRuntimeResidualCount === 39
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.e177ClosedRuntimeResidualCount === 0
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.deployedICharQuestColumnCount === 17
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.canonicalICharQuestColumnCount === 8
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.icharQuestRowCount === 2
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.questStepSlotCountPerRow === 12
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.allQuestStepSlotsZero === true
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.qstStepCount === 22
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.qstQuestStepId === null
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.qstRowsToWriteCount === 0
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.qstCompilerSourcePresent === false
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.qstToolBinaryPresent === false
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.eventRowCount === 0
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.spawnGroupRowCount === 32069
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.spawnGroupNonZeroEventIdCount === 0
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.doorObjectCount === 5
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.failedObjectJoinRowCount === 2
      && ledgerDocument?.staticFacts?.doorsEventsAndQuests?.missingObjectJoinEdgeCount === 3,
  );
  add(
    'E186-A023-ledger-world-travel-facts',
    ledgerDocument?.staticFacts?.worldAndTravel?.clientZoneCount === 49
      && ledgerDocument?.staticFacts?.worldAndTravel?.activeZoneCount === 17
      && ledgerDocument?.staticFacts?.worldAndTravel?.legacySplitZoneCount === 29
      && ledgerDocument?.staticFacts?.worldAndTravel?.shadowZoneCount === 1
      && ledgerDocument?.staticFacts?.worldAndTravel?.placeholderZoneCount === 2
      && ledgerDocument?.staticFacts?.worldAndTravel?.splitComparedRowCount === 47
      && ledgerDocument?.staticFacts?.worldAndTravel?.splitDivergentRowCount === 43
      && ledgerDocument?.staticFacts?.worldAndTravel?.splitParityRowCount === 4
      && ledgerDocument?.staticFacts?.worldAndTravel?.portalRowCount === 42
      && ledgerDocument?.staticFacts?.worldAndTravel?.portalConsumedRowCount === 6
      && ledgerDocument?.staticFacts?.worldAndTravel?.portalUnconsumedRowCount === 36
      && ledgerDocument?.staticFacts?.worldAndTravel?.zoningPointRowCount === 110
      && ledgerDocument?.staticFacts?.worldAndTravel?.rawZoningPointComponentCount === 7
      && ledgerDocument?.staticFacts?.worldAndTravel?.webActiveDirectedEdgeCount === 36
      && ledgerDocument?.staticFacts?.worldAndTravel?.webActiveUndirectedEdgeCount === 18
      && ledgerDocument?.staticFacts?.worldAndTravel?.gateCount === 36
      && sameJson(
        ledgerDocument?.staticFacts?.worldAndTravel?.gateBindingClassCounts,
        { direct: 4, heuristic: 6, 'no-evidence': 26 },
      )
      && ledgerDocument?.staticFacts?.worldAndTravel?.gateRuntimeOpenComponentCount === 216
      && ledgerDocument?.staticFacts?.worldAndTravel?.canonical499LayerCount === 11
      && ledgerDocument?.staticFacts?.worldAndTravel?.canonical499CoveredArea === 275000000
      && ledgerDocument?.staticFacts?.worldAndTravel?.addedSeamCount === 3
      && ledgerDocument?.staticFacts?.worldAndTravel?.height410RowFlippedExact === 404694
      && ledgerDocument?.staticFacts?.worldAndTravel?.height410Samples === 410881
      && ledgerDocument?.staticFacts?.worldAndTravel?.base410ExactRgbPixels === 4672
      && ledgerDocument?.staticFacts?.worldAndTravel?.shadow420OwnershipStatus ===
        'unproven',
  );
  add(
    'E186-A024-ledger-current-web-facts',
    ledgerDocument?.staticFacts?.currentWeb?.anchoredSourceFileCount === 5
      && ledgerDocument?.staticFacts?.currentWeb?.matchedAnchorCount === 28
      && ledgerDocument?.staticFacts?.currentWeb?.temporaryQuestCount === 1
      && ledgerDocument?.staticFacts?.currentWeb?.sqliteCharacterQuestColumnCount === 8
      && ledgerDocument?.staticFacts?.currentWeb?.sqliteOriginalQuestStepColumnCount === 0
      && ledgerDocument?.staticFacts?.currentWeb?.originalProtocolTokenCount === 0
      && ledgerDocument?.staticFacts?.currentWeb?.rawNifStateAuditOnly === true,
  );

  add(
    'E186-A025-web-gap-metadata',
    metadataMatches(
      webGapDocument,
      'web-gap-contract.json',
      'web-gap-contract',
      'Bind current Web quest, travel/door, material/controller and zone consumption gaps to open parent residuals and runtime evidence requirements.',
    ),
  );
  const findings = webGapDocument?.findings ?? [];
  add(
    'E186-A026-web-gap-findings-open',
    findings.length === 5
      && findings.every((finding) => (
        finding.status === 'open'
        && finding.runtimeClosed === false
        && finding.evidenceGrade === 'C'
        && finding.runtimeClaim === false
        && finding.relatedResidualIds.length > 0
        && finding.blockerCodes.length > 0
        && finding.requiredEvidence.length > 0
        && typeof finding.prohibitedShortcut === 'string'
        && finding.prohibitedShortcut.length > 0
      )),
  );
  add(
    'E186-A027-web-gap-finding-specs',
    sameJson(
      findings.map((finding) => [finding.id, finding.area]),
      [
        ['E186-W01', 'quest-engine-and-persistence-contract'],
        ['E186-W02', 'portal-door-travel-protocol'],
        ['E186-W03', 'environment-material-controller-consumption'],
        ['E186-W04', 'zone-identity-resolver-and-travel-authority'],
        ['E186-W05', 'runtime-cross-process-evidence-gap'],
      ],
    )
      && findings.every((finding) => finding.relatedResidualIds.every(
        (id) => rowIds.has(id),
      )),
  );
  add(
    'E186-A028-web-gap-source-anchors',
    webGapDocument?.sourceContract?.sourcePinCount === 5
      && webGapDocument?.sourceContract?.anchorCount === 28
      && webGapDocument?.sourceContract?.anchors?.length === 28
      && webGapDocument.sourceContract.anchors.every((anchor) => (
        anchor.matched === true && anchor.line > 0 && anchor.sha256.length === 64
      )),
  );
  add(
    'E186-A029-web-gap-protocol-absence',
    webGapDocument?.sourceContract?.protocolTokenSearch?.length === 8
      && webGapDocument.sourceContract.protocolTokenSearch.every(
        (row) => row.present === false,
      ),
  );
  add(
    'E186-A030-web-gap-temporary-quests',
    sameJson(
      webGapDocument?.sourceContract?.temporaryQuestEngine,
      {
        source: 'web-replica-temporary',
        temporaryQuestCount: 1,
        temporaryQuestIds: ['sandbox-frontier-trial'],
        missingOriginalQuestTables: true,
        environmentRuntimeQuestEnginePresent: false,
      },
    ),
  );
  add(
    'E186-A031-web-gap-sqlite-schema',
    sameJson(
      webGapDocument?.sourceContract?.sqliteQuestSchema,
      {
        table: 'character_quests',
        columnCount: 8,
        columns: [
          'character_id',
          'quest_id',
          'status',
          'progress_json',
          'accepted_at',
          'updated_at',
          'ready_at',
          'rewarded_at',
        ],
        originalQuestStepColumnsPresent: 0,
        deployedICharQuestColumnCount: 17,
        canonicalICharQuestColumnCount: 8,
        schemaMatchesDeployedICharQuest: false,
      },
    ),
  );
  add(
    'E186-A032-web-gap-travel-door',
    webGapDocument?.sourceContract?.travelAndDoorProtocol
      ?.usesWebPortalAndTravelNetwork === true
      && webGapDocument.sourceContract.travelAndDoorProtocol
        .usesInFlightTranslocateLock === true
      && webGapDocument.sourceContract.travelAndDoorProtocol
        .usesPersistentTicketEvaluation === true
      && webGapDocument.sourceContract.travelAndDoorProtocol
        .original0x8002FrameImplemented === false
      && webGapDocument.sourceContract.travelAndDoorProtocol
        .originalCategory11DoorStateImplemented === false
      && webGapDocument.sourceContract.travelAndDoorProtocol
        .originalEventTriggerWiringPresent === false,
  );
  add(
    'E186-A033-web-gap-material-snapshot',
    webGapDocument?.staticEvidenceSnapshot?.environmentMaterial?.targetNifCount === 7
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial.shapeCount === 8
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial.shapesWithStencil === 0
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .runtimeMaterialOrPixelResultObserved === false
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .noSorterConsumerClosed === false
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .explicitZBufferRuntimeObjectPathClosed === false
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .stencilAbsenceDefaultPathClosed === false
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial.uvControllerCount === 4
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial.uvEndTime ===
        6.6666669845581055
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .particleSlotCount === 55
      && webGapDocument.staticEvidenceSnapshot.environmentMaterial
        .originalClientPlaybackObserved === false,
  );
  add(
    'E186-A034-web-gap-world-snapshot',
    webGapDocument?.staticEvidenceSnapshot?.worldAndTravel?.clientZoneCount === 49
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.activeZoneCount === 17
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.legacySplitZoneCount === 29
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.splitResolverDivergentCount === 43
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.portalRowCount === 42
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.portalUnconsumedRowCount === 36
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel.gateCount === 36
      && webGapDocument.staticEvidenceSnapshot.worldAndTravel
        .gateRuntimeOpenComponentCount === 216,
  );
  add(
    'E186-A035-web-gap-summary',
    sameJson(webGapDocument?.summary, {
      findingCount: 5,
      openFindingCount: 5,
      runtimeClosedFindingCount: 0,
      runtimeClaim: false,
      staticOnly: true,
    }),
  );
  add(
    'E186-A036-web-gap-capability',
    sameJson(
      webGapDocument?.currentRoundCapability,
      CURRENT_ROUND_CAPABILITY,
    ),
  );

  add(
    'E186-A037-capture-metadata',
    metadataMatches(
      capturePlanDocument,
      'readonly-capture-plan.json',
      'readonly-capture-plan',
      'Specify the minimum sanitized, read-only-first capture operations required to close the blocked runtime evidence gates without embedding credentials.',
    ),
  );
  add(
    'E186-A038-capture-capability',
    sameJson(
      capturePlanDocument?.currentRoundCapability,
      CURRENT_ROUND_CAPABILITY,
    ),
  );
  add(
    'E186-A039-capture-credential-policy',
    sameJson(capturePlanDocument?.credentialPolicy, {
      credentialValuesEmbedded: false,
      credentialValuesReadByVerifier: false,
      credentialValuesRecorded: false,
      secretStore: 'external-only',
      placeholderStyle: 'angle-bracket',
      passwordFlagsAllowed: false,
      privateKeyContentAllowed: false,
      connectionUriWithSecretAllowed: false,
      deployedDatabaseWritesAllowed: false,
    }),
  );
  add(
    'E186-A040-capture-execution-policy',
    sameJson(capturePlanDocument?.executionPolicy, {
      verifierExecutesOperations: false,
      requiresExternalApproval: true,
      allTemplatesSanitizedForPlaceholders: true,
      readOnlyFirst: true,
      isolatedReplicaRequiredForWrites: true,
      captureEpochRequiredForParity: true,
      autoDowngradeAllowed: false,
    }),
  );
  const prerequisites = capturePlanDocument?.prerequisites ?? [];
  add(
    'E186-A041-capture-prerequisites',
    prerequisites.length === 7
      && new Set(prerequisites.map((row) => row.id)).size === 7
      && prerequisites.every((row) => (
        row.id.startsWith('E186-P')
        && row.item.length > 0
        && row.secretHandling.length > 0
        && row.targetClass.length > 0
      )),
  );
  const operations = capturePlanDocument?.operations ?? [];
  add(
    'E186-A042-capture-operations',
    sameJson(
      operations.map((operation) => operation.id),
      [
        'E186-C01',
        'E186-C02',
        'E186-C03',
        'E186-C04',
        'E186-C05',
        'E186-C06',
        'E186-C07',
      ],
    ),
  );
  add(
    'E186-A043-capture-operation-status',
    operations.every((operation) => (
      operation.status === 'blocked-external-capture-required'
        && operation.verifierExecuted === false
        && operation.runtimeClaim === false
        && operation.primaryBlockerCode.length > 0
        && operation.allowedModes.length > 0
        && operation.commands.length > 0
        && operation.evidenceActions.length > 0
        && operation.acceptance.length > 0
        && operation.stopCondition.length > 0
    )),
  );
  const allCommandText = operations.flatMap((row) => row.commands).join('\n');
  add(
    'E186-A044-capture-command-safety',
    !allCommandText.toLowerCase().includes('password=')
      && !allCommandText.toLowerCase().includes('bearer ')
      && !allCommandText.includes('-----BEGIN')
      && !/mysql:\/\/[^:\s/@]+:[^@\s]+@/iu.test(allCommandText)
      && operations.every((row) => row.commands.every((command) => (
        command.includes('<approved-')
          || command.includes('<external-')
      ))),
  );
  add(
    'E186-A045-capture-gate-coverage',
    sameJson(
      capturePlanDocument?.coverage?.coveredBlockedGateIds,
      [
        'E177-G04',
        'E177-G05',
        'E177-G06',
        'E177-G07',
        'E177-G08',
        'E177-G09',
        'E177-G10',
        'E177-G11',
      ],
    )
      && capturePlanDocument.coverage.operationCount === 7
      && capturePlanDocument.coverage.blockedGateCount === 8
      && capturePlanDocument.coverage.expectedBlockedGateCount === 8
      && capturePlanDocument.coverage.runsWithoutCredentials === 6,
  );
  add(
    'E186-A046-capture-order',
    sameJson(capturePlanDocument?.minimalReadOnlyOrder, [
      'E186-C01',
      'E186-C06',
      'E186-C05',
      'E186-C02',
      'E186-C03',
      'E186-C04',
      'E186-C07',
    ]),
  );
  add(
    'E186-A047-capture-fallback',
    sameJson(capturePlanDocument?.failureFallback, {
      preserveExistingBaseline: true,
      closeNoResidualsOnFailure: true,
      reportBlockerWithSanitizedIdentity: true,
      retryOnlyAfterExternalPrerequisiteChange: true,
      prohibitedFallback:
        'Do not replace missing runtime capture with static inference, synthetic frames or credential probing.',
    }),
  );

  add(
    'E186-A048-implementation-metadata',
    metadataMatches(
      implementationDocument,
      'implementation-contract.json',
      'implementation-contract',
      'Translate the open E186 runtime ledger and current Web gaps into ordered, evidence-first implementation requirements and forward slices.',
    ),
  );
  add(
    'E186-A049-implementation-residual-summary',
    implementationDocument?.residualSummary?.total === 56
      && implementationDocument.residualSummary.open === 56
      && implementationDocument.residualSummary.closedByE186 === 0
      && sameJson(
        implementationDocument.residualSummary.ids,
        rows.map((row) => row.id),
      ),
  );
  add(
    'E186-A050-implementation-static-outcomes',
    implementationDocument?.staticReconciliationOutcomes?.length === 7
      && implementationDocument.staticReconciliationOutcomes.some((text) => (
        text.includes('39/39')
      ))
      && implementationDocument.staticReconciliationOutcomes.some((text) => (
        text.includes('49 client zones')
      ))
      && implementationDocument.staticReconciliationOutcomes.some((text) => (
        text.includes('No live SSH')
      )),
  );
  const requirements = implementationDocument?.implementationRequirements ?? [];
  add(
    'E186-A051-implementation-requirement-ids',
    sameJson(
      requirements.map((requirement) => requirement.id),
      Array.from({ length: 10 }, (_, index) => (
        `E186-I${String(index + 1).padStart(2, '0')}`
      )),
    ),
  );
  const requirementResidualIds = sortedUnique(
    requirements.flatMap((requirement) => requirement.residualIds),
  );
  add(
    'E186-A052-implementation-residual-coverage',
    requirementResidualIds.length === 56
      && requirementResidualIds.every((id) => rowIds.has(id)),
  );
  add(
    'E186-A053-implementation-requirement-shape',
    requirements.every((requirement) => (
      ['P0', 'P1', 'P2'].includes(requirement.priority)
        && requirement.implementationStatus.length > 0
        && requirement.requirement.length > 0
        && requirement.originalEvidenceRefs.length > 0
        && requirement.residualIds.length > 0
        && requirement.blockerCodes.length > 0
        && (
          requirement.id === 'E186-I01'
            ? requirement.dependsOn.length === 0
            : requirement.dependsOn.length > 0
        )
        && requirement.prohibitedShortcut.length > 0
        && requirement.acceptanceEvidence.length > 0
    )),
  );
  add(
    'E186-A054-implementation-dependency-order',
    implementationDocument?.dependencyOrder?.length === 8
      && new Set(implementationDocument.dependencyOrder).size === 8,
  );
  add(
    'E186-A055-first-forward-slice',
    sameJson(implementationDocument?.firstForwardImplementationSlice, {
      id: 'E186-FS01',
      title:
        'Offline-testable read-only runtime capture harness and fail-closed gate ledger',
      requirementIds: ['E186-I01'],
      canStartWithoutRuntimeCredentials: true,
      modifiesProductBehavior: false,
      externalExecutionStillRequiredForClosure: true,
      filesMayBeNewOnly: true,
      acceptance: [
        'Offline fixtures exercise all seven capture operations and eight blocked E177 gate mappings.',
        'Placeholder-only commands reject embedded credentials and deployed-database writes.',
        'Skipped capture leaves every parent residual open and emits a sanitized blocker report.',
        'One capture epoch correlates client, server, database, GPU and Web replay identifiers.',
      ],
      prohibitedShortcut:
        'The harness must not generate synthetic evidence or treat a dry run as captured runtime evidence.',
    }),
  );
  add(
    'E186-A056-first-product-slice',
    sameJson(implementationDocument?.firstProductCodeSlice, {
      id: 'E186-FS02',
      title:
        'Complete versioned environment material-state export without changing GPU draw behavior',
      requirementIds: ['E185-I01', 'E186-I09'],
      canStartWithoutRuntimeEvidence: true,
      prerequisite:
        'Wait for the current W068 owner to release the four dirty environment files before editing.',
      modifiesGpuDrawBehavior: false,
      acceptance: [
        'Round-trip all eight E185 shapes/eight primitives preserving explicit values and absent stencil.',
        'Preserve testFunction/noSorter, applyMode, vertex color/lighting, dark texture slot, material/emissive and explicit ZBuffer semantics.',
        'Keep rawNifState audit-only in draw passes and keep E185-R01 through E185-R07 open.',
      ],
      prohibitedShortcut:
        'Do not turn the export patch into a speculative cull/depth/blend/stencil renderer change.',
    }),
  );
  add(
    'E186-A057-implementation-capture-binding',
    implementationDocument?.capturePlanBinding?.operationIds?.length === 7
      && implementationDocument.capturePlanBinding.noAutoDowngrade === true
      && implementationDocument.capturePlanBinding.primaryBlockerCodes.includes(
        'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
      ),
  );
  add(
    'E186-A058-implementation-prohibited-claims',
    sameJson(
      implementationDocument?.prohibitedClaims,
      E186_PROHIBITED_CLAIMS,
    ),
  );
  add(
    'E186-A059-implementation-acceptance-commands',
    implementationDocument?.acceptanceCommands?.length === 6,
  );
  add(
    'E186-A060-implementation-report',
    implementationDocument?.report?.path === REPORT_RELATIVE_PATH
      && implementationDocument?.report?.outputSetMember === false,
  );
  add(
    'E186-A061-cross-document-pin-closure',
    evidence?.totals?.inputPins === inputPins.length
      && new Set(inputPins.map((pin) => pin.sha256)).size === INPUT_PINS.length
      && new Set(evidence?.sourceSnapshots?.map((source) => source.id)).size === 5
      && evidence?.sourceAnchorIds?.length === 28,
  );
  add(
    'E186-A062-static-boundary-everywhere',
    [
      evidence,
      ledgerDocument,
      webGapDocument,
      capturePlanDocument,
      implementationDocument,
    ].every((document) => (
      document?.staticOnly === true && document?.runtimeClaim === false
    ))
      && ledgerDocument?.closureDecision?.runtimeClosedCount === 0
      && webGapDocument?.summary?.runtimeClosedFindingCount === 0
      && implementationDocument?.residualSummary?.closedByE186 === 0,
  );
  add(
    'E186-A063-output-schema-set',
    Object.keys(OUTPUT_SCHEMAS).length === 6
      && OUTPUT_NAMES.length === 6
      && CONTENT_OUTPUT_NAMES.length === 5
      && OUTPUT_NAMES.every((name) => OUTPUT_SCHEMAS[name]?.startsWith('gayax.e186.')),
  );
  add(
    'E186-A064-capture-operation-blockers',
    sameJson(
      operations.map((operation) => operation.primaryBlockerCode),
      [
        'RUNTIME-SSH-READONLY-CREDENTIAL-UNAVAILABLE',
        'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
        'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
        'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
        'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
        'RUNTIME-QST-COMPILER-MISSING',
        'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
      ],
    ),
  );

  const failed = checks.filter((check) => !check.passed);
  const uniqueIds = new Set(checks.map((check) => check.id));
  const assertions = {
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    uniqueIds: uniqueIds.size,
  };
  if (failed.length > 0 || uniqueIds.size !== checks.length) {
    throw new E186Error(
      'artifact-invariant-failed',
      JSON.stringify({
        assertions,
        failures: failed.map((check) => ({
          id: check.id,
          detail: check.detail,
        })),
      }),
    );
  }
  return {
    assertions,
    assertionIds: checks.map((check) => check.id),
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

export function buildManifestDocument({
  files,
  invariants,
  totals,
  gateSummary,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E186 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    assertions: invariants.assertions,
    assertionIds: invariants.assertionIds,
    totals,
    gates: gateSummary,
    readonlyBoundary: READONLY_BOUNDARY,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
  totals,
  gateSummary,
) {
  const failures = [];
  const expectManifest = (id, condition, detail = '') => {
    if (!condition) failures.push({ id, detail });
  };
  expectManifest(
    'manifest-metadata',
    manifestDocument?.schema === OUTPUT_SCHEMAS['manifest.json']
      && manifestDocument?.schemaVersion === SCHEMA_VERSION
      && manifestDocument?.artifact === 'manifest'
      && manifestDocument?.evidenceId === ROUND.evidenceId
      && sameJson(manifestDocument?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && manifestDocument?.round === ROUND.round
      && manifestDocument?.issue === ROUND.issue
      && manifestDocument?.date === ROUND.date
      && manifestDocument?.routeKey === ROUND.routeKey
      && sameJson(manifestDocument?.routeIds, ROUND.routeIds)
      && manifestDocument?.status === ROUND.status
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.evidenceGrade === 'C'
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false
      && sameJson(manifestDocument?.readonlyBoundary, READONLY_BOUNDARY),
  );
  expectManifest(
    'manifest-output-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256',
  );
  expectManifest(
    'manifest-self-exclusion',
    manifestDocument?.files !== undefined
      && sameJson(Object.keys(manifestDocument.files), CONTENT_OUTPUT_NAMES)
      && manifestDocument.files['manifest.json'] === undefined,
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    const text = document === undefined ? '' : stableJson(document);
    const buffer = Buffer.from(text, 'utf8');
    const identity = manifestDocument?.files?.[name];
    expectManifest(
      `manifest-file-${name}`,
      identity?.kind === 'content-json'
        && identity?.bytes === buffer.length
        && identity?.lines === lineCount(text)
        && identity?.sha256 === sha256(buffer),
    );
  }
  expectManifest(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(manifestDocument?.assertionIds, invariants?.assertionIds),
  );
  expectManifest(
    'manifest-totals',
    sameJson(manifestDocument?.totals, totals),
  );
  expectManifest(
    'manifest-gates',
    sameJson(manifestDocument?.gates, gateSummary),
  );
  expectManifest(
    'manifest-report',
    manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
  );
  if (failures.length > 0) {
    throw new E186Error('manifest-mismatch', JSON.stringify(failures));
  }
  return {
    checked: CONTENT_OUTPUT_NAMES.length,
    matched: CONTENT_OUTPUT_NAMES.length,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const sourceContract = buildSourceContract(pinned);
  const upstream = loadUpstreamEvidence(pinned);
  const ledgerBody = buildRuntimeResidualLedger({ upstream, sourceContract });
  const webGapBody = buildWebGapContract({ sourceContract, upstream });
  const capturePlanBody = buildReadonlyCapturePlan();
  const implementationBody = buildImplementationContract({
    ledger: ledgerBody,
    sourceContract,
  });
  const evidenceDocument = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Bind E186 frozen inputs, upstream cross-checks, static reconciliation totals and current-round runtime blockers.',
    ),
    ...buildEvidenceDocument({
      pinned,
      upstream,
      sourceContract,
      ledger: ledgerBody,
      webGap: webGapBody,
      capturePlan: capturePlanBody,
      implementation: implementationBody,
    }),
  };
  const ledgerDocument = {
    ...artifactBase(
      'runtime-residual-ledger.json',
      'runtime-residual-ledger',
      'Aggregate all 39 E177, 10 E183 and 7 E185 parent residuals into one fail-closed open runtime ledger.',
    ),
    ...ledgerBody,
    readonlyBoundary: READONLY_BOUNDARY,
  };
  const webGapDocument = {
    ...artifactBase(
      'web-gap-contract.json',
      'web-gap-contract',
      'Bind current Web quest, travel/door, material/controller and zone consumption gaps to open parent residuals and runtime evidence requirements.',
    ),
    ...webGapBody,
  };
  const capturePlanDocument = {
    ...artifactBase(
      'readonly-capture-plan.json',
      'readonly-capture-plan',
      'Specify the minimum sanitized, read-only-first capture operations required to close the blocked runtime evidence gates without embedding credentials.',
    ),
    ...capturePlanBody,
  };
  const implementationDocument = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Translate the open E186 runtime ledger and current Web gaps into ordered, evidence-first implementation requirements and forward slices.',
    ),
    ...implementationBody,
    readonlyBoundary: READONLY_BOUNDARY,
  };
  const contentDocuments = {
    'evidence.json': evidenceDocument,
    'runtime-residual-ledger.json': ledgerDocument,
    'web-gap-contract.json': webGapDocument,
    'readonly-capture-plan.json': capturePlanDocument,
    'implementation-contract.json': implementationDocument,
  };
  const invariants = verifyArtifactInvariants({
    evidence: evidenceDocument,
    ledgerDocument,
    webGapDocument,
    capturePlanDocument,
    implementationDocument,
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }
  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    totals: evidenceDocument.totals,
    gateSummary: ledgerBody.gateSummary,
  });
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    evidenceDocument.totals,
    ledgerBody.gateSummary,
  );
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;
  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    inputPins: pinned.entries.map((entry) => entry.identity),
    totals: evidenceDocument.totals,
    derived: {
      parentResiduals: ledgerBody.rows.length,
      openResiduals: ledgerBody.closureDecision.runtimeOpenCount,
      closedResiduals: ledgerBody.closureDecision.runtimeClosedCount,
      webGapFindings: webGapBody.summary.openFindingCount,
      captureOperations: capturePlanBody.operations.length,
      implementationRequirements:
        implementationBody.implementationRequirements.length,
      assertions: invariants.assertions.total,
    },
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
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E186Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E186Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E186Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E186Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E186Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    const expectedBuffer = expectedBuffers?.[name]
      ?? Buffer.from(expectedTexts[name], 'utf8');
    let stable = true;
    try {
      const parsed = JSON.parse(text);
      stable = stableJson(parsed) === expectedTexts[name];
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E186Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

function assertManagedSibling(targetPath, parentDirectory, prefix) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedParent = path.resolve(parentDirectory);
  requireCondition(
    path.dirname(resolvedTarget) === resolvedParent
      && path.basename(resolvedTarget).startsWith(prefix),
    'unsafe-temp-path',
    resolvedTarget,
  );
}

function safeRemoveManagedDirectory(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

function uniqueSiblingPath(parentDirectory, baseName, marker) {
  const token = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;
  return path.join(parentDirectory, `${baseName}${marker}${token}`);
}

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e186-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e186-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e186-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        built.expectedBuffers[name],
      );
    }
    verifyExpectedOutputs(
      stageDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const initialShape = inspectOutputDirectory(resolvedOutput);
    rejectUnsafeOutputShape(initialShape);
    if (initialShape.exists) {
      requireCondition(
        !fs.existsSync(backupDirectory),
        'backup-path-collision',
        backupDirectory,
      );
      fs.renameSync(resolvedOutput, backupDirectory);
      movedExisting = true;
    }
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    committed = true;
    if (movedExisting) {
      assertManagedSibling(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
      fs.rmSync(backupDirectory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      fs.renameSync(backupDirectory, resolvedOutput);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E186Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

export function parseCliArguments(args) {
  return { mode: assertSupportedArguments(args) };
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E186_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E186_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E186Error('readback-incomplete', JSON.stringify(initialShape));
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const outputIdentity = Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        artifactIdentity(
          `${OUTPUT_LOGICAL_ROOT}/${name}`,
          built.expectedBuffers[name],
        ),
      ]),
    );
    const manifestIdentity = outputIdentity['manifest.json'];
    const result = {
      mode: writeMode ? 'write' : 'readback',
      evidenceId: ROUND.evidenceId,
      parentEvidenceIds: [...ROUND.parentEvidenceIds],
      round: ROUND.round,
      issue: ROUND.issue,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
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
        lines: manifestIdentity.lines,
        sha256: manifestIdentity.sha256,
      },
      totals: built.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E186Error) {
      process.stderr.write(`${error.name}: ${error.message}\n`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  const scriptPath = path.resolve(SCRIPT_PATH);
  const entryPath = path.resolve(process.argv[1]);
  return process.platform === 'win32'
    ? scriptPath.toLowerCase() === entryPath.toLowerCase()
    : scriptPath === entryPath;
}

if (isDirectExecution()) {
  runMain();
}
