#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseClientDetailInfo } from '../src/client-detail-format.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e202-zone299-owner-runtime-contract',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/'
  + '2026-12-20-194-RR-06-RR-07-RR-02-E202-'
  + 'Zone299父区遮蔽-64槽边缘归属与材质运行态合同.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e202-zone299-owner-runtime-contract';
export const OUTPUT_NAMES = Object.freeze([
  'owner-runtime-contract.json',
  'slot-neighbor-model.json',
  'evidence-and-open-residuals.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'owner-runtime-contract.json':
    'gayax.e202.owner-runtime-contract.v1',
  'slot-neighbor-model.json': 'gayax.e202.slot-neighbor-model.v1',
  'evidence-and-open-residuals.json':
    'gayax.e202.evidence-and-open-residuals.v1',
  'manifest.json': 'gayax.e202.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ISSUE_MAPPING_STATUS =
  'provisional-reused-rr06-rr07-tracking-issue-root-mapping-pending';
export const PARENT_ZONE_ID = 299;
export const CHILD_ZONE_IDS = Object.freeze([200, 201, 202, 203, 204]);
export const EXTERNAL_CANDIDATE_ZONE_IDS = Object.freeze([405, 406]);
export const ALL_RELEVANT_ZONE_IDS = Object.freeze([
  200, 201, 202, 203, 204, 405, 406,
]);
export const SLOT_COUNT = 64;
export const SLOT_STRIDE_BYTES = 0x74b0;
export const SLOT_TOTAL_BYTES = SLOT_COUNT * SLOT_STRIDE_BYTES;
export const DEFAULT_SERVER_BINARY = process.env.GAYAX_E202_SERVER_BINARY
  ? path.resolve(process.env.GAYAX_E202_SERVER_BINARY)
  : path.join(
    os.tmpdir(),
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );

export const ROUND = Object.freeze({
  evidenceId: 'E202',
  parentEvidenceIds: Object.freeze([
    'E97',
    'E110',
    'E137',
    'E143',
    'E146',
    'E198R',
    'E199',
    'E200',
    'E201',
  ]),
  round: 194,
  issue: 201,
  issueMappingStatus: ISSUE_MAPPING_STATUS,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status:
    'static-zone299-owner-shadow-64slot-edge-resource-contract-runtime-open',
  title:
    'E202 Zone299 parent shadowing, 64-slot edge ownership and material runtime contract',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  originalParityClaimed: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  versionModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

export const E202_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'input-missing',
  INPUT_PIN_MISMATCH: 'input-pin-mismatch',
  BINARY_STRUCTURE_INVALID: 'binary-structure-invalid',
  BINARY_FUNCTION_DRIFT: 'binary-function-drift',
  BINARY_STRING_DRIFT: 'binary-string-drift',
  INSTRUCTION_SITE_DRIFT: 'instruction-site-drift',
  MODEL_INVARIANT: 'model-invariant',
  OUTPUT_DIRECTORY_INVALID: 'output-directory-invalid',
  OUTPUT_SHAPE_VIOLATION: 'output-shape-violation',
  OUTPUT_CONTENT_MISMATCH: 'output-content-mismatch',
  READBACK_INCOMPLETE: 'readback-incomplete',
  UNSUPPORTED_ARGUMENTS: 'unsupported-arguments',
});

export class E202Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E202Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) throw new E202Error(code, message);
}

export const sha256 = (value) => createHash('sha256')
  .update(value)
  .digest('hex');

export const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);

export function lineCount(input) {
  const bytes = Buffer.isBuffer(input)
    ? input
    : Buffer.from(String(input), 'utf8');
  if (bytes.length === 0) return 0;
  let newlines = 0;
  for (const value of bytes) {
    if (value === 0x0a) newlines += 1;
  }
  return bytes[bytes.length - 1] === 0x0a ? newlines : newlines + 1;
}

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

export const stableJson = (value) => (
  `${JSON.stringify(canonicalize(value), null, 2)}\n`
);

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?(?:PRIVATE|PUBLIC) KEY-----/u,
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/u,
  /\bsk-[A-Za-z0-9_-]{24,}\b/u,
  /\bpassword\s*[:=]\s*["'][^"']{6,}["']/iu,
]);

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    requireCondition(
      !pattern.test(String(text)),
      E202_ERROR_CODES.MODEL_INVARIANT,
      `${label} contains a secret-like pattern`,
    );
  }
}

export function artifactIdentity(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

export const REPO_INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'client-binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'zones-text',
    path: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    bytes: 2_090,
    sha256:
      '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  }),
  Object.freeze({
    id: 'zonedata-frm',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    bytes: 9_409,
    sha256:
      '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  }),
  Object.freeze({
    id: 'zonedata-myd',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    bytes: 18_755,
    sha256:
      '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  }),
  ...[
    [200, 4_996_219, '33d470e63e14df350cab49febbc7c02e2fbc3f2e8025a321b28b77948407271c'],
    [201, 3_733_219, '354449ff5da1813c90ba8524f3b9e5564ef1be62447021edfc65b3b54fb75ef1'],
    [202, 3_651_069, '794055a151335f82d94738c4e613aef4d3ffd886843194e0451d0774e4940ab8'],
    [203, 3_651_069, '5bb0c69b995dd33f9e825d8c26c6eb232c365ff1f58ff56c97a337c4976acf3e'],
    [204, 3_733_219, 'c281e34a1d64b33578bb8e488261b68f6c5addfc836a18626a6d2247f8048371'],
    [405, 8_088_879, '1d4c012a271937a2973babe3b151d6a4c0656a007a5a102363ac11542ac25f66'],
    [406, 8_088_879, '20c73e14194fbc89c3be6a0252e6856ef61f27603f7022c1db009c2d23088d0c'],
  ].map(([zoneId, bytes, digest]) => Object.freeze({
    id: `zone-${zoneId}-grs`,
    path: `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/${zoneId}.grs`,
    bytes,
    sha256: digest,
  })),
  Object.freeze({
    id: 'map-dds-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_dds.grs',
    bytes: 140_533_142,
    sha256:
      '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2',
  }),
  Object.freeze({
    id: 'map-png-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_png.grs',
    bytes: 51_799_414,
    sha256:
      'c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1',
  }),
  Object.freeze({
    id: 'info-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    bytes: 464_083,
    sha256:
      'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
  }),
  Object.freeze({
    id: 'detailinfo-dds-grs',
    path:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailinfo_dds.grs',
    bytes: 64_166,
    sha256:
      'b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647',
  }),
  Object.freeze({
    id: 'detailmap-dds-grs',
    path:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailmap_dds.grs',
    bytes: 46_884_014,
    sha256:
      '204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d',
  }),
  Object.freeze({
    id: 'height299-raw',
    path: 'gayax-web/imports/gayax-server/zoned/height299.raw',
    bytes: 7_872_514,
    sha256:
      '4ca3dd51963ec822e74e7a856a2a38d0e6b9a489bdd79a7a2c0d3b8145a7e968',
  }),
  Object.freeze({
    id: 'tinfo299-raw',
    path: 'gayax-web/imports/gayax-server/zoned/tinfo299.raw',
    bytes: 3_932_160,
    sha256:
      '670fe17232af8aecba5f92ef839de11b41b0908c51c4e00857ef1455c4a33c71',
  }),
]);

export const SERVER_BINARY_PIN = Object.freeze({
  id: 'zoned-server-binary',
  path: '$TEMP/gayax-re/server/home/game/newworld/zoned/zoned',
  bytes: 3_380_823,
  sha256:
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
});

export const CLIENT_FUNCTION_PINS = Object.freeze([
  ['selector', 0x005870c0, 104, 'b2b1f8194df58be471f07967037f30af9012310f48b43cf88d2a43f46a3d6d32'],
  ['selectSlot', 0x00586160, 405, 'f5663a0aa7864c4fd38e23029371dc70ffd01810e1a4205b8e3b2ed142d070ae'],
  ['b010', 0x0057b010, 727, '4dac1b2a7fab6f5e03e14774d386a974bfdbc1f7debc527c7106b4480ff90f26'],
  ['b460', 0x0057b460, 184, 'fb9322d542d84100285592fd4c8bc47407a8e9056bfdc538525ea1be1adad409'],
  ['b520', 0x0057b520, 1149, '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1'],
  ['b9a0', 0x0057b9a0, 483, '7f8e06a8ba0488bf3282d2dc88474f42f8a243473e4b286a409f7e2b89ed83d2'],
  ['bd70', 0x0057bd70, 1873, '40845ac04d032158b64ff19d1cec6c018cade7c5ae27ce6d7a2462f6342160ed'],
  ['fd30', 0x0057fd30, 3933, 'c10aa79dac2a28596fd0bc7293a786631d4d96de30943eebb89226e07ea97303'],
  ['fbd0', 0x0057fbd0, 271, 'f1e51bb5873ee61db4c41ae31d0270646846b4810177faf6565ca0f5a8a7030d'],
  ['ead0', 0x0057ead0, 198, 'e58cef0e1c7e62c844a0c6f5f7c5363131b5af1821420e5d12a44e922d3d3927'],
  ['eba0', 0x0057eba0, 199, 'e4cff90a8fdc58158cd19210ee8db1f4022504b1363596160a8ecf782604dec9'],
  ['ec70', 0x0057ec70, 188, 'c3547da1d537a7c666764cb6f99103116aeb46de4f50289835be963b426affdd'],
  ['ed50', 0x0057ed50, 204, '8f3ff828070a450e5909a04b9de0766161f3a69daf1dda2b7c27ba8beaf9b6be'],
  ['e650', 0x0057e650, 188, '37f15e52c493ac711bc94300bba261a45e80724536fdb7e2c770f98aa2579f69'],
  ['e710', 0x0057e710, 214, '36adb1ce51e41ebf9ed184d8e6bac053b9822a5e31ca5070a2d8086fa3487916'],
  ['e7f0', 0x0057e7f0, 736, '3b35a00c8895c1613a5e622113f2443d1d13533bfa0f4220c70b5d6dcfb8b7c3'],
  ['f820', 0x0057f820, 770, 'ca0c79485525bff2f5d32aa507aef189c492125363bbd6faacf1c75f94f41b2d'],
  ['a0e0', 0x0057a0e0, 2852, '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc'],
  ['handler0004', 0x00444c30, 1052, 'e72af0d11cdfc25b454a0e3883787c41a632f00a179a5ecb5d9299553b9defea'],
].map(([name, startVa, bytes, digest]) => Object.freeze({
  name,
  startVa,
  bytes,
  sha256: digest,
})));

export const HANDLER_HISTORICAL_PIN = Object.freeze({
  name: 'handler0004-e97-padded',
  startVa: 0x00444c30,
  bytes: 1054,
  sha256:
    '863e57c97a7e1cd519790bdad7e7aa4200fe009b00b897784958d1536df72423',
  note:
    'E97/E143 pinned 1,054 bytes including two trailing 0x90 alignment bytes; '
    + 'the exact Ghidra function body is 1,052 bytes ending at RET.',
});

export const NEIGHBOR_TABLE_PIN = Object.freeze({
  va: 0x00808198,
  bytes: 296,
  sha256:
    'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
});

export const CLIENT_INSTRUCTION_ANCHORS = Object.freeze([
  ['handler_calls_a0e0', 0x00444fc3, 'e818511300'],
  ['handler_result_0x0d_gate', 0x00444c41, 'c7460804000000'],
  ['handler_zone_spawn_read_header', 0x00444c30, '83ec0c558b6c2414837d300d568bf1750fc74608040000005e5d83c40cc20400'],
  ['b010_calls_selector', 0x0057b14c, 'e86fbf0000'],
  ['b010_calls_select_slot', 0x0057b1a4, 'e8b7af0000'],
  ['b460_calls_selector', 0x0057b48a, 'e831bc0000'],
  ['b520_h_push', 0x0057b752, '6a68'],
  ['b520_w_push', 0x0057b795, '6a77'],
  ['b520_f_push', 0x0057b7d8, '6a66'],
  ['b520_calls_fd30', 0x0057b858, 'e8d3440000'],
  ['b9a0_calls_selector_a', 0x0057b9dc, 'e8dfb60000'],
  ['b9a0_calls_selector_b', 0x0057baf1, 'e8cab50000'],
  ['bd70_calls_selector_a', 0x0057be11, 'e8aab20000'],
  ['bd70_calls_selector_b', 0x0057bed5, 'e8e6b10000'],
  ['fd30_pushes_slot_xy_selector', 0x0057fe3b, '56575657e87c720000'],
  ['fd30_selects_zone_before_fbd0', 0x0057fe3f, 'e87c72000083c408'],
  ['fd30_calls_fbd0', 0x0057fe50, 'e87bfdffff'],
  ['fd30_calls_base_dds', 0x0057fe63, 'e868ecffff'],
  ['fd30_calls_base_detail', 0x0057feb6, 'e8e5ecffff'],
  ['fd30_calls_detail_info', 0x00580009, 'e862ecffff'],
  ['fd30_calls_layer_detail', 0x00580068, 'e8e3ecffff'],
  ['fd30_calls_lighting', 0x005809fb, 'e820eeffff'],
  ['fd30_calls_base_png', 0x00580a69, 'e882ddffff'],
].map(([id, va, bytesHex]) => Object.freeze({ id, va, bytesHex })));

export const SERVER_FUNCTION_PINS = Object.freeze([
  ['send_enter_zone', 0x080e6748, 241, '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9'],
  ['DoEnterZone', 0x080e5f1c, 141, 'eec347f4b99aa4ac17ff0c1974dc49a8df850c5b793912b829a31890a0798066'],
  ['process_UpEnterZone', 0x0806b7d4, 3256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
].map(([name, startVa, bytes, digest]) => Object.freeze({
  name,
  startVa,
  bytes,
  sha256: digest,
})));

export const SERVER_INSTRUCTION_ANCHORS = Object.freeze([
  ['send_enter_zone_entry', 0x080e6748, '5589e583ec78'],
  ['send_enter_zone_zero_len4c', 0x080e6770, '6a4c6a00'],
  ['send_enter_zone_field_writes', 0x080e6780, '8b45188945c8668b45f6668945a08b450c668945a2'],
  ['send_enter_zone_spawn_owner_to_wire44', 0x080e67d5, '8b008945dc'],
  ['send_enter_zone_name_base_plus_0e', 0x080e67f6, '8d459883c00e'],
  ['send_enter_zone_global_zoneid_to_wire48', 0x080e681d, 'a1707316088945e0'],
  ['send_enter_zone_call_do_enter_zone', 0x080e6828, '8d459850ff7508e8e8f6ffff'],
  ['do_enter_zone_magic', 0x080e5f72, '66c740048cb3'],
  ['do_enter_zone_declared', 0x080e5f7b, '66c740064800'],
  ['do_enter_zone_opcode', 0x080e5f84, '66c740080400'],
].map(([id, va, bytesHex]) => Object.freeze({ id, va, bytesHex })));

export const EXPECTED_NEIGHBOR_OFFSETS = Object.freeze([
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

export const EXPECTED_COUNTS = Object.freeze({
  zonesRows: 49,
  selectorEligible: 36,
  bit2Eligible: 46,
  parentGridWidth: 40,
  parentGridHeight: 24,
  parentGridCells: 960,
  directMapped: 500,
  directPerMember: 100,
  unmapped: 460,
  firstNeighborRecovered: 279,
  firstNeighborMembers: 248,
  firstNeighborZone405: 31,
  firstNeighborZone406: 0,
  noCandidate: 181,
  totalOffsetChecks: 35_520,
  resolvedOffsetChecks: 17_720,
  unresolvedOffsetChecks: 17_800,
  uniqueCandidateCoordinates: 560,
  zone405CandidateCoordinates: 30,
  zone406CandidateCoordinates: 30,
  slotCount: 64,
  slotStrideBytes: 29_872,
  slotTotalBytes: 1_911_808,
});

function sortedUnique(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

function readAbsolute(rootDirectory, relativePath) {
  return fs.readFileSync(
    path.join(path.resolve(rootDirectory), ...relativePath.split('/')),
  );
}

export function verifyPinnedFiles(
  rootDirectory = REPO_ROOT,
  serverBinaryPath = DEFAULT_SERVER_BINARY,
) {
  const repoResults = REPO_INPUT_PINS.map((pin) => {
    const absolutePath = path.join(
      path.resolve(rootDirectory),
      ...pin.path.split('/'),
    );
    requireCondition(
      fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile(),
      E202_ERROR_CODES.INPUT_MISSING,
      `${pin.id}: ${pin.path}`,
    );
    const buffer = fs.readFileSync(absolutePath);
    const identity = artifactIdentity(pin.path, buffer);
    requireCondition(
      identity.bytes === pin.bytes && identity.sha256 === pin.sha256,
      E202_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} drifted: expected ${pin.bytes}/${pin.sha256}; `
        + `got ${identity.bytes}/${identity.sha256}`,
    );
    return { id: pin.id, ...identity };
  });
  const resolvedServer = path.resolve(serverBinaryPath);
  requireCondition(
    fs.existsSync(resolvedServer) && fs.statSync(resolvedServer).isFile(),
    E202_ERROR_CODES.INPUT_MISSING,
    `${SERVER_BINARY_PIN.id}: ${resolvedServer}`,
  );
  const serverBuffer = fs.readFileSync(resolvedServer);
  const serverIdentity = artifactIdentity(
    SERVER_BINARY_PIN.path,
    serverBuffer,
  );
  requireCondition(
    serverIdentity.bytes === SERVER_BINARY_PIN.bytes
      && serverIdentity.sha256 === SERVER_BINARY_PIN.sha256,
    E202_ERROR_CODES.INPUT_PIN_MISMATCH,
    `${SERVER_BINARY_PIN.id} drifted: expected `
      + `${SERVER_BINARY_PIN.bytes}/${SERVER_BINARY_PIN.sha256}; `
      + `got ${serverIdentity.bytes}/${serverIdentity.sha256}`,
  );
  return [
    ...repoResults,
    { id: SERVER_BINARY_PIN.id, ...serverIdentity },
  ];
}

export function parseClientPe(buffer) {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length > 0x40,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'client binary is truncated',
  );
  requireCondition(
    buffer.toString('ascii', 0, 2) === 'MZ',
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'MZ signature missing',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset >= 0x40 && peOffset + 0xf8 <= buffer.length,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE offset out of range',
  );
  requireCondition(
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\u0000\u0000',
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE signature missing',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    requireCondition(
      offset + 40 <= buffer.length,
      E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `section header ${index} out of range`,
    );
    sections.push({
      name: buffer
        .toString('ascii', offset, offset + 8)
        .replace(/\u0000+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  requireCondition(
    machine === 0x014c
      && optionalMagic === 0x010b
      && imageBase === 0x00400000,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `unexpected PE header ${machine}/${optionalMagic}/${imageBase}`,
  );
  return { peOffset, machine, imageBase, sections };
}

export function vaToFileOffset(pe, virtualAddress) {
  const relative = virtualAddress - pe.imageBase;
  const section = pe.sections.find((candidate) => (
    relative >= candidate.virtualAddress
    && relative < candidate.virtualAddress + Math.max(
      candidate.virtualSize,
      candidate.rawSize,
    )
  ));
  if (!section) return null;
  const delta = relative - section.virtualAddress;
  if (delta >= section.rawSize) return null;
  return delta + section.rawPointer;
}

export function readVaBytes(
  buffer,
  pe,
  startVa,
  length,
) {
  const offset = vaToFileOffset(pe, startVa);
  requireCondition(
    offset !== null && offset + length <= buffer.length,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `VA range is not file-backed: ${hex(startVa)} + ${length}`,
  );
  return buffer.subarray(offset, offset + length);
}

export function scanDirectCalls(buffer, pe, startVa, length, targets) {
  const bytes = readVaBytes(buffer, pe, startVa, length);
  const targetSet = new Set(targets);
  const hits = [];
  for (let index = 0; index <= bytes.length - 5; index += 1) {
    if (bytes[index] !== 0xe8) continue;
    const relative = bytes.readInt32LE(index + 1);
    const callVa = startVa + index;
    const targetVa = (callVa + 5 + relative) >>> 0;
    if (!targetSet.has(targetVa)) continue;
    hits.push({
      site: hex(callVa),
      siteNumeric: callVa,
      target: hex(targetVa),
      targetNumeric: targetVa,
      bytesHex: bytes.subarray(index, index + 5).toString('hex'),
    });
  }
  return hits;
}

export function parseElf32(buffer) {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length > 52,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'ELF binary is truncated',
  );
  requireCondition(
    buffer[0] === 0x7f
      && buffer[1] === 0x45
      && buffer[2] === 0x4c
      && buffer[3] === 0x46
      && buffer[4] === 1
      && buffer[5] === 1,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'expected ELF32 little-endian',
  );
  requireCondition(
    buffer.readUInt16LE(18) === 3,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'expected i386 ELF',
  );
  const programOffset = buffer.readUInt32LE(28);
  const programEntrySize = buffer.readUInt16LE(42);
  const programCount = buffer.readUInt16LE(44);
  const programHeaders = [];
  for (let index = 0; index < programCount; index += 1) {
    const offset = programOffset + index * programEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
    });
  }
  const firstLoad = programHeaders.find((header) => header.type === 1);
  requireCondition(
    firstLoad?.virtualAddress === 0x0804_8000
      && firstLoad?.fileOffset === 0,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'unexpected ELF first load segment',
  );
  return {
    programHeaders,
    virtualAddressToFileOffset(virtualAddress) {
      const header = programHeaders.find((candidate) => (
        candidate.type === 1
        && virtualAddress >= candidate.virtualAddress
        && virtualAddress < candidate.virtualAddress + candidate.fileSize
      ));
      if (!header) return null;
      return header.fileOffset + (virtualAddress - header.virtualAddress);
    },
  };
}

export function readElfVaBytes(elf, buffer, virtualAddress, length) {
  const offset = elf.virtualAddressToFileOffset(virtualAddress);
  requireCondition(
    offset !== null && offset + length <= buffer.length,
    E202_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `ELF VA range is not file-backed: ${hex(virtualAddress)} + ${length}`,
  );
  return buffer.subarray(offset, offset + length);
}

export function parseZonesText(buffer) {
  const raw = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const lines = raw.toString('latin1').split(/\r?\n/u);
  const typeBits = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
  const records = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^#(\d+)$/u.exec(lines[index].trim());
    if (!match) continue;
    requireCondition(
      index + 5 < lines.length,
      E202_ERROR_CODES.MODEL_INVARIANT,
      `zones.txt record ${match[1]} is truncated`,
    );
    const flags = lines[index + 2].trim().split(/\s+/u).map(Number);
    const kind = Number(lines[index + 3]);
    const [xMin, yMin] = lines[index + 4].trim().split(/\s+/u).map(Number);
    const [gridWidth, gridHeight] = lines[index + 5]
      .trim()
      .split(/\s+/u)
      .map(Number);
    requireCondition(
      flags.length === 2
        && typeBits.has(kind)
        && [xMin, yMin, gridWidth, gridHeight].every(Number.isInteger),
      E202_ERROR_CODES.MODEL_INVARIANT,
      `zones.txt record ${match[1]} has invalid fields`,
    );
    const runtimeFlags = flags[0]
      | typeBits.get(kind)
      | (flags[1] ? 8 : 0);
    records.push({
      ordinal: records.length,
      id: Number(match[1]),
      nameLatin1: lines[index + 1],
      flags,
      kind,
      runtimeFlags,
      selectorEligible: (runtimeFlags & 2) !== 0,
      xMin,
      yMin,
      xMaxExclusive: xMin + gridWidth,
      yMaxExclusive: yMin + gridHeight,
      gridWidth,
      gridHeight,
    });
    index += 5;
  }
  requireCondition(
    records.length === EXPECTED_COUNTS.zonesRows
      && new Set(records.map((record) => record.id)).size === records.length,
    E202_ERROR_CODES.MODEL_INVARIANT,
    `zones.txt row census drifted: ${records.length}`,
  );
  return records;
}

export function resolveSelectorZone(records, chunkX, chunkY) {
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

export function parseNeighborTable(buffer) {
  const raw = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  requireCondition(
    raw.length === NEIGHBOR_TABLE_PIN.bytes
      && sha256(raw) === NEIGHBOR_TABLE_PIN.sha256,
    E202_ERROR_CODES.BINARY_FUNCTION_DRIFT,
    '37-neighbor table drifted',
  );
  const offsets = Array.from({ length: 37 }, (_, index) => [
    raw.readInt32LE(index * 8),
    raw.readInt32LE(index * 8 + 4),
  ]);
  requireCondition(
    JSON.stringify(offsets) === JSON.stringify(EXPECTED_NEIGHBOR_OFFSETS),
    E202_ERROR_CODES.MODEL_INVARIANT,
    '37-neighbor offsets drifted',
  );
  return offsets;
}

function zoneRange(record) {
  return {
    xMin: record.xMin,
    xMaxInclusive: record.xMaxExclusive - 1,
    yMin: record.yMin,
    yMaxInclusive: record.yMaxExclusive - 1,
    width: record.gridWidth,
    height: record.gridHeight,
  };
}

function unionOfMemberRanges(records) {
  const members = CHILD_ZONE_IDS.map((zoneId) => {
    const record = records.find((entry) => entry.id === zoneId);
    requireCondition(
      record !== undefined,
      E202_ERROR_CODES.MODEL_INVARIANT,
      `missing zones.txt member ${zoneId}`,
    );
    return record;
  });
  const xMin = Math.min(...members.map((record) => record.xMin));
  const yMin = Math.min(...members.map((record) => record.yMin));
  const xMaxExclusive = Math.max(
    ...members.map((record) => record.xMaxExclusive),
  );
  const yMaxExclusive = Math.max(
    ...members.map((record) => record.yMaxExclusive),
  );
  return {
    xMin,
    yMin,
    xMaxExclusive,
    yMaxExclusive,
    width: xMaxExclusive - xMin,
    height: yMaxExclusive - yMin,
    cells: (xMaxExclusive - xMin) * (yMaxExclusive - yMin),
  };
}

export function analyzeSelectorModel(zoneRecords, neighborOffsets) {
  const parent299 = zoneRecords.find((record) => record.id === PARENT_ZONE_ID);
  const zone200 = zoneRecords.find((record) => record.id === 200);
  requireCondition(
    parent299 && zone200,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'zone 299 or 200 row missing',
  );
  const sameRect = parent299.xMin === zone200.xMin
    && parent299.yMin === zone200.yMin
    && parent299.gridWidth === zone200.gridWidth
    && parent299.gridHeight === zone200.gridHeight;
  requireCondition(
    sameRect && zone200.ordinal < parent299.ordinal,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'expected zone 200 to precede and shadow zone 299',
  );
  const firstMatchAtParentOrigin = resolveSelectorZone(
    zoneRecords,
    parent299.xMin,
    parent299.yMin,
  );
  requireCondition(
    firstMatchAtParentOrigin === 200,
    E202_ERROR_CODES.MODEL_INVARIANT,
    `expected first-match owner 200, got ${firstMatchAtParentOrigin}`,
  );

  const boundingRect = unionOfMemberRanges(zoneRecords);
  const directCounts = new Map();
  const firstHitCounts = new Map();
  const perZoneOffsetChecks = new Map();
  const perZoneCenters = new Map();
  const candidateCoordinateOwners = new Map();
  const perCenterCandidateCounts = new Map();
  const cells = [];
  let directMapped = 0;
  let unmapped = 0;
  let firstNeighborRecovered = 0;
  let noCandidate = 0;
  let totalOffsetChecks = 0;
  let resolvedOffsetChecks = 0;
  let selectorReturns299 = 0;
  let parentRectangleOwner200Cells = 0;

  for (
    let y = boundingRect.yMin;
    y < boundingRect.yMaxExclusive;
    y += 1
  ) {
    for (
      let x = boundingRect.xMin;
      x < boundingRect.xMaxExclusive;
      x += 1
    ) {
      const directOwner = resolveSelectorZone(zoneRecords, x, y);
      if (directOwner === 299) selectorReturns299 += 1;
      if (
        directOwner === 200
        && x >= parent299.xMin
        && x < parent299.xMaxExclusive
        && y >= parent299.yMin
        && y < parent299.yMaxExclusive
      ) {
        parentRectangleOwner200Cells += 1;
      }
      if (directOwner !== 0) {
        directMapped += 1;
        directCounts.set(
          directOwner,
          (directCounts.get(directOwner) ?? 0) + 1,
        );
      } else {
        unmapped += 1;
      }
      const centerKey = `${x},${y}`;
      const candidateZones = [];
      let firstNeighborZone = 0;
      let firstNeighborOffsetIndex = null;
      let firstNeighborTarget = null;
      for (
        let offsetIndex = 0;
        offsetIndex < neighborOffsets.length;
        offsetIndex += 1
      ) {
        const [deltaX, deltaY] = neighborOffsets[offsetIndex];
        const targetX = x + deltaX;
        const targetY = y + deltaY;
        const targetOwner = resolveSelectorZone(
          zoneRecords,
          targetX,
          targetY,
        );
        totalOffsetChecks += 1;
        if (targetOwner === 0) continue;
        if (targetOwner === 299) selectorReturns299 += 1;
        resolvedOffsetChecks += 1;
        candidateZones.push(targetOwner);
        perZoneOffsetChecks.set(
          targetOwner,
          (perZoneOffsetChecks.get(targetOwner) ?? 0) + 1,
        );
        if (!perZoneCenters.has(targetOwner)) {
          perZoneCenters.set(targetOwner, new Set());
        }
        perZoneCenters.get(targetOwner).add(centerKey);
        candidateCoordinateOwners.set(
          `${targetX},${targetY}`,
          targetOwner,
        );
        if (firstNeighborZone === 0) {
          firstNeighborZone = targetOwner;
          firstNeighborOffsetIndex = offsetIndex;
          firstNeighborTarget = [targetX, targetY];
        }
      }
      const uniqueCandidateZones = sortedUnique(candidateZones);
      perCenterCandidateCounts.set(
        uniqueCandidateZones.length,
        (perCenterCandidateCounts.get(uniqueCandidateZones.length) ?? 0) + 1,
      );
      if (directOwner === 0) {
        if (firstNeighborZone !== 0) {
          firstNeighborRecovered += 1;
          firstHitCounts.set(
            firstNeighborZone,
            (firstHitCounts.get(firstNeighborZone) ?? 0) + 1,
          );
        } else {
          noCandidate += 1;
        }
      }
      cells.push({
        x,
        y,
        directOwner,
        firstNeighborOffsetIndex,
        firstNeighborTarget,
        firstNeighborZone,
        candidateCount: uniqueCandidateZones.length,
        candidateZones: uniqueCandidateZones,
      });
    }
  }

  const externalCoordinates = Object.fromEntries(
    EXTERNAL_CANDIDATE_ZONE_IDS.map((zoneId) => {
      const coordinates = [...candidateCoordinateOwners.entries()]
        .filter(([, owner]) => owner === zoneId)
        .map(([key]) => key.split(',').map(Number))
        .sort((left, right) => (
          left[0] - right[0] || left[1] - right[1]
        ));
      return [
        zoneId,
        {
          count: coordinates.length,
          xMin: coordinates.length ? Math.min(...coordinates.map(([x]) => x)) : null,
          xMax: coordinates.length ? Math.max(...coordinates.map(([x]) => x)) : null,
          yMin: coordinates.length ? Math.min(...coordinates.map(([, y]) => y)) : null,
          yMax: coordinates.length ? Math.max(...coordinates.map(([, y]) => y)) : null,
          coordinates,
        },
      ];
    }),
  );

  return {
    parent299: {
      ordinal: parent299.ordinal,
      range: zoneRange(parent299),
      runtimeFlags: parent299.runtimeFlags,
      selectorReturns299,
    },
    shadowing: {
      zone200: {
        ordinal: zone200.ordinal,
        range: zoneRange(zone200),
      },
      parent299: {
        ordinal: parent299.ordinal,
        range: zoneRange(parent299),
      },
      sameSelectorRectangle: sameRect,
      firstMatchOwner: firstMatchAtParentOrigin,
      parentRectangleCells: parent299.gridWidth * parent299.gridHeight,
      parentRectangleOwner200Cells,
    },
    memberRanges: CHILD_ZONE_IDS.map((zoneId) => {
      const record = zoneRecords.find((entry) => entry.id === zoneId);
      return {
        zoneId,
        ordinal: record.ordinal,
        range: zoneRange(record),
        runtimeFlags: record.runtimeFlags,
        directCells: directCounts.get(zoneId) ?? 0,
      };
    }),
    boundingGrid: {
      ...boundingRect,
      cellRows: cells,
    },
    coverage: {
      directMapped,
      unmapped,
      firstNeighborRecovered,
      firstNeighborByZone: sortedUnique(
        [...firstHitCounts.keys()],
      ).map((zoneId) => ({
        zoneId,
        cells: firstHitCounts.get(zoneId),
      })),
      firstNeighborMemberCells: CHILD_ZONE_IDS.reduce(
        (total, zoneId) => total + (firstHitCounts.get(zoneId) ?? 0),
        0,
      ),
      firstNeighborZone405: firstHitCounts.get(405) ?? 0,
      firstNeighborZone406: firstHitCounts.get(406) ?? 0,
      noCandidate,
    },
    fullCandidateModel: {
      evaluatedCenters: cells.length,
      offsetCount: neighborOffsets.length,
      totalOffsetChecks,
      resolvedOffsetChecks,
      unresolvedOffsetChecks: totalOffsetChecks - resolvedOffsetChecks,
      uniqueCandidateCoordinates: candidateCoordinateOwners.size,
      perZoneOffsetChecks: sortedUnique(
        [...perZoneOffsetChecks.keys()],
      ).map((zoneId) => ({
        zoneId,
        offsetChecks: perZoneOffsetChecks.get(zoneId),
        distinctCentersTouchingZone: perZoneCenters.get(zoneId).size,
      })),
      perCenterUniqueCandidateCountDistribution: Object.fromEntries(
        [...perCenterCandidateCounts.entries()].sort(
          ([left], [right]) => left - right,
        ),
      ),
      externalCandidateCoordinates: externalCoordinates,
      interpretation:
        '17,720 resolved offset checks are candidate-coordinate incidences '
        + 'across 37 offsets for all 960 centers, not the resident 64-slot set.',
    },
    cells,
  };
}

export function createSlot(overrides = {}) {
  return {
    active: 0,
    pointer: 0,
    x: 0,
    y: 0,
    ...overrides,
  };
}

export function createSlots() {
  return Array.from({ length: SLOT_COUNT }, () => createSlot());
}

const squaredDistance = (slot, targetX, targetY) => (
  (slot.x - targetX) ** 2 + (slot.y - targetY) ** 2
);

export function selectSlotModel(slots, targetX, targetY) {
  for (let index = 0; index < slots.length; index += 1) {
    if (slots[index].pointer === 0) {
      return {
        index,
        reason: 'first-empty-slot-immediate-return',
        releasedPointer: false,
      };
    }
  }
  const initialMaxDistance = squaredDistance(slots[0], targetX, targetY);
  let selectedIndex = 0;
  let selectedDistance = initialMaxDistance;
  const skippedActiveIndices = [];
  for (let index = 0; index < slots.length; index += 1) {
    if (slots[index].active === 1) {
      skippedActiveIndices.push(index);
      continue;
    }
    const candidateDistance = squaredDistance(slots[index], targetX, targetY);
    if (candidateDistance > selectedDistance) {
      selectedIndex = index;
      selectedDistance = candidateDistance;
    }
  }
  const selected = slots[selectedIndex];
  let releasedPointer = false;
  if (selected.pointer !== 0) {
    selected.pointer = 0;
    releasedPointer = true;
  }
  return {
    index: selectedIndex,
    reason: 'farthest-inactive-slot-with-slot0-baseline',
    initialMaxDistance,
    selectedDistance,
    skippedActiveIndices,
    releasedPointer,
  };
}

export function runB010Model(
  state,
  centerX,
  centerY,
  resolveZone,
  neighborOffsets,
) {
  const slots = state.slots;
  const firstPassActive = Array(slots.length).fill(0);
  for (const [deltaX, deltaY] of neighborOffsets) {
    const targetX = centerX + deltaX;
    const targetY = centerY + deltaY;
    for (let index = 0; index < slots.length; index += 1) {
      if (
        slots[index].pointer !== 0
        && slots[index].x === targetX
        && slots[index].y === targetY
      ) {
        firstPassActive[index] = 1;
      }
    }
  }
  for (let index = 0; index < slots.length; index += 1) {
    slots[index].active = firstPassActive[index];
  }
  const resolverCalls = [];
  for (
    let offsetIndex = 0;
    offsetIndex < neighborOffsets.length;
    offsetIndex += 1
  ) {
    const [deltaX, deltaY] = neighborOffsets[offsetIndex];
    const targetX = centerX + deltaX;
    const targetY = centerY + deltaY;
    const coordinateMatches = [];
    slots.forEach((slot, index) => {
      if (slot.x === targetX && slot.y === targetY) {
        coordinateMatches.push(index);
      }
    });
    const boundIndex = coordinateMatches.find(
      (index) => slots[index].pointer !== 0,
    );
    if (boundIndex !== undefined) {
      resolverCalls.push({
        offsetIndex,
        target: [targetX, targetY],
        called: false,
        reason: 'blocked-by-nonnull-bound-slot',
        slotIndex: boundIndex,
      });
      continue;
    }
    const zoneId = resolveZone(targetX, targetY);
    resolverCalls.push({
      offsetIndex,
      target: [targetX, targetY],
      called: true,
      zoneId,
    });
    if (zoneId === 0) continue;
    const reusableCoordinateSlot = coordinateMatches.find(
      (index) => slots[index].pointer === 0,
    );
    let slotIndex;
    let hitMode;
    let coordinateWritePerformed;
    let releasedPointer;
    if (reusableCoordinateSlot !== undefined) {
      slotIndex = reusableCoordinateSlot;
      hitMode = 'reuse-pointer-zero-coordinate-slot';
      coordinateWritePerformed = false;
      releasedPointer = false;
      slots[slotIndex].active = 1;
    } else {
      const selection = selectSlotModel(slots, targetX, targetY);
      slotIndex = selection.index;
      hitMode = 'select-slot-and-write-coordinate';
      coordinateWritePerformed = true;
      releasedPointer = selection.releasedPointer;
      slots[slotIndex].x = targetX;
      slots[slotIndex].y = targetY;
      slots[slotIndex].active = 1;
    }
    state.ff74 = slotIndex;
    state.ff78 = 1;
    state.ff7c = offsetIndex;
    return {
      returnValue: 1,
      hit: true,
      slotIndex,
      offsetIndex,
      target: [targetX, targetY],
      zoneId,
      hitMode,
      coordinateWritePerformed,
      releasedPointer,
      pointerWritePerformed: false,
      resolverCalls,
      activeIndices: slots
        .map((slot, index) => (slot.active ? index : -1))
        .filter((index) => index !== -1),
    };
  }
  const preservePending = state.mode === 2 && state.pending !== null;
  if (!preservePending) {
    state.ff7c = 37;
    state.mode = 2;
    for (let index = 0; index < slots.length; index += 1) {
      slots[index].active = firstPassActive[index];
    }
  }
  return {
    returnValue: 1,
    hit: false,
    slotIndex: null,
    offsetIndex: null,
    target: null,
    zoneId: null,
    hitMode: null,
    coordinateWritePerformed: false,
    pointerWritePerformed: false,
    resolverCalls,
    preservePending,
    activeIndices: slots
      .map((slot, index) => (slot.active ? index : -1))
      .filter((index) => index !== -1),
  };
}

export function analyzeSlotModel(
  selectorModel,
  neighborOffsets,
  zoneRecords,
) {
  const resolveAt = (targetX, targetY) => (
    resolveSelectorZone(zoneRecords, targetX, targetY)
  );
  const edgeCell = selectorModel.cells.find((entry) => (
    entry.x === 1011
      && entry.y === 1023
      && entry.firstNeighborZone === 405
      && entry.firstNeighborOffsetIndex === 25
  ));
  requireCondition(
    edgeCell !== undefined,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'representative 405 edge cell missing',
  );
  const emptyCell = selectorModel.cells.find((entry) => (
    entry.directOwner === 0 && entry.firstNeighborZone === 0
  ));
  requireCondition(
    emptyCell !== undefined,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'representative no-candidate cell missing',
  );
  const memberRecoveryCell = selectorModel.cells.find((entry) => (
    entry.directOwner === 0
      && CHILD_ZONE_IDS.includes(entry.firstNeighborZone)
  ));
  requireCondition(
    memberRecoveryCell !== undefined,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'representative member-recovered cell missing',
  );

  const edgeState = { slots: createSlots(), mode: 0, pending: null, ff74: 0, ff78: 0, ff7c: 0 };
  const edgeResult = runB010Model(
    edgeState,
    edgeCell.x,
    edgeCell.y,
    resolveAt,
    neighborOffsets,
  );
  const emptyState = { slots: createSlots(), mode: 0, pending: null, ff74: 0, ff78: 0, ff7c: 0 };
  const emptyResult = runB010Model(
    emptyState,
    emptyCell.x,
    emptyCell.y,
    resolveAt,
    neighborOffsets,
  );
  const recoveryState = { slots: createSlots(), mode: 0, pending: null, ff74: 0, ff78: 0, ff7c: 0 };
  const recoveryResult = runB010Model(
    recoveryState,
    memberRecoveryCell.x,
    memberRecoveryCell.y,
    resolveAt,
    neighborOffsets,
  );

  const fullProtectionSlots = createSlots().map((_, index) => createSlot({
    pointer: 1000 + index,
    x: 100 + index,
    y: 100 + index,
    active: index >= 1 && index <= 37 ? 1 : 0,
  }));
  fullProtectionSlots[0] = createSlot({
    pointer: 1000,
    x: 0,
    y: 0,
    active: 0,
  });
  fullProtectionSlots[38] = createSlot({
    pointer: 1038,
    x: 999,
    y: 999,
    active: 0,
  });
  const fullProtectionSelection = selectSlotModel(
    fullProtectionSlots,
    10,
    10,
  );

  const slot0ActiveSlots = createSlots().map((_, index) => createSlot({
    pointer: 2000 + index,
    x: index,
    y: index,
    active: index === 0 ? 1 : 0,
  }));
  slot0ActiveSlots[0] = createSlot({
    pointer: 2000,
    x: 999,
    y: 999,
    active: 1,
  });
  const slot0ActiveSelection = selectSlotModel(slot0ActiveSlots, 0, 0);

  const stressSlots = createSlots();
  const recoveredFirstNeighborTargets = new Set(
    selectorModel.cells
      .filter((cell) => cell.directOwner === 0 && cell.firstNeighborTarget)
      .map((cell) => cell.firstNeighborTarget.join(',')),
  );
  const residentCoordinates = new Set();
  let reuseCount = 0;
  for (let index = 0; index < selectorModel.fullCandidateModel.uniqueCandidateCoordinates; index += 1) {
    const targetX = 900 + (index % 50);
    const targetY = 900 + Math.floor(index / 50);
    const selection = selectSlotModel(stressSlots, targetX, targetY);
    const selected = stressSlots[selection.index];
    if (selection.releasedPointer) {
      residentCoordinates.delete(`${selected.x},${selected.y}`);
      reuseCount += 1;
    }
    selected.pointer = 1;
    selected.active = 0;
    selected.x = targetX;
    selected.y = targetY;
    residentCoordinates.add(`${targetX},${targetY}`);
  }

  return {
    capacity: {
      slotCount: SLOT_COUNT,
      strideBytes: SLOT_STRIDE_BYTES,
      strideHex: hex(SLOT_STRIDE_BYTES, 4),
      totalBytes: SLOT_TOTAL_BYTES,
      totalHex: hex(SLOT_TOTAL_BYTES, 6),
      maximumActiveNeighborMatches: neighborOffsets.length,
      minimumReusableSlotsWhenFullAndDistinct:
        SLOT_COUNT - neighborOffsets.length,
    },
    selectionNuance: {
      slot0BaselineIsCapturedBeforeActiveSkip: true,
      activeSlot0CanRemainSelectedIfNoInactiveSlotIsFarther:
        slot0ActiveSelection.index === 0,
      fullProtectionScenario: {
        selectedIndex: fullProtectionSelection.index,
        skippedActiveCount:
          fullProtectionSelection.skippedActiveIndices.length,
        releasedPointer: fullProtectionSelection.releasedPointer,
      },
    },
    scenarios: {
      edge405FirstHit: {
        center: [edgeCell.x, edgeCell.y],
        directOwner: edgeCell.directOwner,
        expectedFirstOffsetIndex: 25,
        expectedTarget: [1012, 1026],
        expectedZoneId: 405,
        result: edgeResult,
        slotAfter: edgeState.slots[edgeResult.slotIndex],
      },
      memberRecoveryFirstHit: {
        center: [memberRecoveryCell.x, memberRecoveryCell.y],
        directOwner: memberRecoveryCell.directOwner,
        expectedFirstOffsetIndex:
          memberRecoveryCell.firstNeighborOffsetIndex,
        expectedTarget: memberRecoveryCell.firstNeighborTarget,
        expectedZoneId: memberRecoveryCell.firstNeighborZone,
        result: recoveryResult,
        slotAfter: recoveryState.slots[recoveryResult.slotIndex],
      },
      noCandidate: {
        center: [emptyCell.x, emptyCell.y],
        result: emptyResult,
        modeAfter: emptyState.mode,
        ff7cAfter: emptyState.ff7c,
        activeIndicesAfter: emptyState.slots
          .map((slot, index) => (slot.active ? index : -1))
          .filter((index) => index !== -1),
      },
    },
    capacityStressModel: {
      scope:
        'Synthetic overwrite-all model over 560 distinct candidate '
        + 'coordinates; proves the 64-slot ceiling and eviction arithmetic, '
        + 'not an observed runtime residency order.',
      inputDistinctCoordinates:
        selectorModel.fullCandidateModel.uniqueCandidateCoordinates,
      modeledCoordinateTargets: 560,
      residentCountAfterFill: residentCoordinates.size,
      evictionsAfterFull: reuseCount,
      observedRuntimeResidencyClaimed: false,
      firstNeighborRecoveredDistinctTargets:
        recoveredFirstNeighborTargets.size,
      note:
        'B010 reuses pointer-zero coordinate slots and active protection '
        + 'changes the order; the stress model only bounds the table.',
    },
    finalActiveRule: {
      firstPassMarksOnlyNonNullSlotsMatchingCurrentNeighbors: true,
      secondPassReusesPointerZeroCoordinateSlots: true,
      secondPassWritesCoordinatesAndActiveButNotMainPointer: true,
      noHitRewriteCanPreserveMode2PendingStreaming: true,
      activeIsNotProvenPerFrameDrawGate: true,
    },
  };
}

function decodeGrsEntry(index, buffer, keyStream, entry) {
  return decodeGrsResource(buffer, index, entry, keyStream);
}

function entryCoordinateMap(rawEntries) {
  const byKind = {};
  const duplicateCoordinates = [];
  for (const entry of rawEntries) {
    const match = /^\/(h|t|w|lay|grass|g|f)(\d{4})(\d{4})\.raw$/u
      .exec(entry.name);
    if (!match) continue;
    const kind = match[1];
    const x = Number(match[2]);
    const y = Number(match[3]);
    if (!byKind[kind]) byKind[kind] = [];
    byKind[kind].push({ x, y, name: entry.name });
  }
  const summary = {};
  for (const kind of Object.keys(byKind).sort()) {
    const items = byKind[kind];
    const keys = items.map((item) => `${item.x},${item.y}`);
    const duplicates = keys.filter(
      (key, index) => keys.indexOf(key) !== index,
    );
    if (duplicates.length) duplicateCoordinates.push({ kind, duplicates });
    summary[kind] = {
      count: items.length,
      uniqueCoordinates: new Set(keys).size,
      xMin: Math.min(...items.map((item) => item.x)),
      xMax: Math.max(...items.map((item) => item.x)),
      yMin: Math.min(...items.map((item) => item.y)),
      yMax: Math.max(...items.map((item) => item.y)),
    };
  }
  return { byKind, summary, duplicateCoordinates };
}

function decodeDetailInfoForZone(
  detailInfoIndex,
  detailInfoBuffer,
  detailInfoKeyStream,
  zoneId,
) {
  const entry = detailInfoIndex.entries.find(
    (candidate) => candidate.name === `/${zoneId}.txt`,
  );
  requireCondition(
    entry !== undefined,
    E202_ERROR_CODES.MODEL_INVARIANT,
    `detailinfo/${zoneId}.txt missing`,
  );
  const data = decodeGrsEntry(
    detailInfoIndex,
    detailInfoBuffer,
    detailInfoKeyStream,
    entry,
  );
  const parsed = parseClientDetailInfo(data);
  const baseDetailIds = sortedUnique(
    parsed.rows.map((row) => row.baseDetailId).filter((id) => id !== 0),
  );
  const layerDetailIds = sortedUnique(
    parsed.rows.flatMap((row) => row.layerDetailIds).filter((id) => id !== 0),
  );
  return {
    path: `/${zoneId}.txt`,
    bytes: data.length,
    sha256: sha256(data),
    grid: parsed.grid,
    rowCount: parsed.rowCount,
    baseDetailIds,
    layerDetailIds,
    uniqueDetailIds: sortedUnique([...baseDetailIds, ...layerDetailIds]),
  };
}

export function analyzeResources(rootDirectory, zoneRecords, selectorModel) {
  const zoneDirectory = path.join(
    rootDirectory,
    'Gayax辉煌客户端',
    'Gayax辉煌客户端',
    'Resource',
    'Zone',
  );
  const grs299Path = path.join(zoneDirectory, '299.grs');
  const archives = {};
  for (const name of [
    'map_dds.grs',
    'map_png.grs',
    'info.grs',
    'detailinfo_dds.grs',
    'detailmap_dds.grs',
  ]) {
    const buffer = fs.readFileSync(path.join(zoneDirectory, name));
    const index = readGrsIndex(buffer);
    archives[name] = {
      buffer,
      index,
      entryNames: new Set(index.entries.map((entry) => entry.name)),
    };
  }
  const detailInfoKeyStream = createKeyStream();
  const resourceRows = [];

  for (const zoneId of ALL_RELEVANT_ZONE_IDS) {
    const grsPath = path.join(zoneDirectory, `${zoneId}.grs`);
    const buffer = fs.readFileSync(grsPath);
    const index = readGrsIndex(buffer);
    const coordinates = entryCoordinateMap(index.entries);
    const detailInfo = decodeDetailInfoForZone(
      archives['detailinfo_dds.grs'].index,
      archives['detailinfo_dds.grs'].buffer,
      detailInfoKeyStream,
      zoneId,
    );
    const baseDdsPath = `/base${zoneId}.dds`;
    const basePngPath = `/base${zoneId}.png`;
    const lightingDdsPath = `/lg${zoneId}.dds`;
    const detailInfoPath = `/${zoneId}.txt`;
    const tobPath = `/z${zoneId}.tob`;
    const decalPaths = [1, 2, 3, 4].map(
      (decalIndex) => `/decal${zoneId}_${decalIndex}.dds`,
    );
    const mapDdsEntries = archives['map_dds.grs'].entryNames;
    const mapPngEntries = archives['map_png.grs'].entryNames;
    const detailMapEntries = archives['detailmap_dds.grs'].entryNames;
    const infoEntries = archives['info.grs'].entryNames;
    const detailInfoEntries = archives['detailinfo_dds.grs'].entryNames;
    resourceRows.push({
      zoneId,
      role: CHILD_ZONE_IDS.includes(zoneId)
        ? 'direct-selector-member-resource-owner'
        : 'out-of-parent-neighborhood-candidate-resource-owner',
      grs: {
        fileName: `${zoneId}.grs`,
        bytes: buffer.length,
        sha256: sha256(buffer),
        entryCount: index.entries.length,
        rawKinds: coordinates.summary,
        entriesWithNoKnownRawPrefix: index.entries.filter(
          (entry) => ![
            '/h', '/t', '/w', '/lay', '/grass', '/g', '/f',
          ].some((prefix) => entry.name.startsWith(prefix)),
        ).map((entry) => entry.name),
        duplicateCoordinates: coordinates.duplicateCoordinates,
        hasW: Boolean(coordinates.summary.w),
        hasF: Boolean(coordinates.summary.f),
        hasG: Boolean(coordinates.summary.g),
      },
      assets: {
        mapDds: {
          base: mapDdsEntries.has(baseDdsPath),
          lighting: mapDdsEntries.has(lightingDdsPath),
          decals: decalPaths.filter((entry) => mapDdsEntries.has(entry)),
        },
        mapPng: {
          base: mapPngEntries.has(basePngPath),
        },
        info: {
          tob: infoEntries.has(tobPath),
        },
        detailInfo: {
          file: detailInfoEntries.has(detailInfoPath),
          decoded: detailInfo,
          detailDdsPresent: Object.fromEntries(
            detailInfo.uniqueDetailIds.map((detailId) => [
              detailId,
              detailMapEntries.has(`/${detailId}.dds`),
            ]),
          ),
        },
      },
      selectorRange: zoneRange(
        zoneRecords.find((record) => record.id === zoneId),
      ),
    });
  }

  const parent299 = {
    zoneId: PARENT_ZONE_ID,
    grsFilePresent: fs.existsSync(grs299Path),
    selectorReturns299ForAnyParentGridCell:
      selectorModel.cells.some((cell) => cell.directOwner === 299),
    assets: {
      baseDds: archives['map_dds.grs'].entryNames.has('/base299.dds'),
      lightingDds: archives['map_dds.grs'].entryNames.has('/lg299.dds'),
      decalDds: [1, 2, 3, 4].map(
        (index) => archives['map_dds.grs'].entryNames.has(`/decal299_${index}.dds`),
      ),
      basePng: archives['map_png.grs'].entryNames.has('/base299.png'),
      detailInfo: archives['detailinfo_dds.grs'].entryNames.has('/299.txt'),
      tob: archives['info.grs'].entryNames.has('/z299.tob'),
      orphanDetailDds: archives['detailmap_dds.grs'].entryNames.has('/299.dds'),
      orphanDetailReferencedByAnyRelevantZone: resourceRows.some((row) => (
        row.assets.detailInfo.decoded.uniqueDetailIds.includes(299)
      )),
    },
    conclusion:
      '299 is the top-level EnterZone/scene identity and server parent-zone '
      + 'owner; the client chunk selector shadows it with zone 200 and never '
      + 'returns 299, so 299 owns no GRS/base/detail/height/tinfo client chunk.',
  };

  const rawCandidateCoordinates = {
    percent100Is99SkipCase: resourceRows
      .filter((row) => row.zoneId % 100 === 99)
      .map((row) => row.zoneId),
    selectorEligibleForParent: sortedUnique([
      ...selectorModel.cells.map((cell) => cell.directOwner),
      ...selectorModel.fullCandidateModel.perZoneOffsetChecks.map(
        (entry) => entry.zoneId,
      ),
    ]).filter((zoneId) => zoneId !== 0),
    parent299ShadowSkip:
      'FUN_0057b9a0 would skip /t if selector returned an id % 100 == 99, '
      + 'but parent-grid selector returns only 200..204/405/406 and never '
      + '299; no path routes missed tiles to a parent t299 resource.',
  };

  return {
    resourceRows,
    parent299,
    rawCandidateCoordinates,
    archives: Object.fromEntries(
      Object.entries(archives).map(([name, value]) => [
        name,
        {
          bytes: value.buffer.length,
          sha256: sha256(value.buffer),
          entryCount: value.index.entryCount ?? value.index.entries.length,
        },
      ]),
    ),
  };
}

function readLegacyTable(rootDirectory, name) {
  const base = `gayax-web/imports/gayax-server/mysql/NewWorld/${name}`;
  const frm = readAbsolute(rootDirectory, `${base}.frm`);
  const myd = readAbsolute(rootDirectory, `${base}.MYD`);
  return readLegacyTableBuffers(frm, myd);
}

export function analyzeZoneDataTable(table) {
  const wanted = [200, 201, 202, 203, 204, 299, 405, 406];
  const rows = wanted.map((zoneId) => {
    const row = table.rows.find((candidate) => candidate.ZoneID === zoneId);
    requireCondition(
      row !== undefined,
      E202_ERROR_CODES.MODEL_INVARIANT,
      `ZoneData row ${zoneId} missing`,
    );
    return {
      zoneId,
      xMin: row.x_min,
      yMin: row.y_min,
      xMax: row.x_max,
      yMax: row.y_max,
      width: row.x_max - row.x_min,
      height: row.y_max - row.y_min,
      mode: row.Mode,
      origin: {
        x: row.x_org,
        y: row.y_org,
        z: row.z_org,
      },
    };
  });
  const children = rows.filter((row) => CHILD_ZONE_IDS.includes(row.zoneId));
  requireCondition(
    children.every((row) => row.width === 5000 && row.height === 5000),
    E202_ERROR_CODES.MODEL_INVARIANT,
    'expected five 5000x5000 child bounds',
  );
  const parent = rows.find((row) => row.zoneId === PARENT_ZONE_ID);
  requireCondition(
    parent.width === 20000 && parent.height === 12000,
    E202_ERROR_CODES.MODEL_INVARIANT,
    'expected 20000x12000 parent bounds',
  );
  return {
    recordLength: table.recordLength,
    physicalRowCount: table.physicalRowCount,
    activeRowCount: table.rows.length,
    columns: table.columns.map((column) => column.name),
    rows,
    childArea: children.reduce(
      (total, row) => total + row.width * row.height,
      0,
    ),
    parentArea: parent.width * parent.height,
  };
}

export function inspectClientAndServerBinaries(
  rootDirectory,
  serverBuffer,
) {
  const clientBuffer = readAbsolute(
    rootDirectory,
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  );
  const pe = parseClientPe(clientBuffer);
  const clientFunctions = CLIENT_FUNCTION_PINS.map((spec) => {
    const bytes = readVaBytes(clientBuffer, pe, spec.startVa, spec.bytes);
    const actualSha = sha256(bytes);
    requireCondition(
      actualSha === spec.sha256,
      E202_ERROR_CODES.BINARY_FUNCTION_DRIFT,
      `${spec.name} drifted: ${actualSha}`,
    );
    return {
      name: spec.name,
      startVa: hex(spec.startVa),
      bytes: spec.bytes,
      sha256: actualSha,
    };
  });
  const historicalBytes = readVaBytes(
    clientBuffer,
    pe,
    HANDLER_HISTORICAL_PIN.startVa,
    HANDLER_HISTORICAL_PIN.bytes,
  );
  requireCondition(
    sha256(historicalBytes) === HANDLER_HISTORICAL_PIN.sha256,
    E202_ERROR_CODES.BINARY_FUNCTION_DRIFT,
    'historical 1054-byte handler slice drifted',
  );
  const anchors = CLIENT_INSTRUCTION_ANCHORS.map((spec) => {
    const expected = Buffer.from(spec.bytesHex, 'hex');
    const actual = readVaBytes(
      clientBuffer,
      pe,
      spec.va,
      expected.length,
    );
    requireCondition(
      actual.equals(expected),
      E202_ERROR_CODES.INSTRUCTION_SITE_DRIFT,
      `${spec.id} at ${hex(spec.va)} drifted`,
    );
    return {
      id: spec.id,
      va: hex(spec.va),
      bytes: expected.length,
      bytesHex: spec.bytesHex,
    };
  });
  const neighborBytes = readVaBytes(
    clientBuffer,
    pe,
    NEIGHBOR_TABLE_PIN.va,
    NEIGHBOR_TABLE_PIN.bytes,
  );
  const neighborOffsets = parseNeighborTable(neighborBytes);
  const functionByName = new Map(
    clientFunctions.map((entry) => [entry.name, entry]),
  );
  const callTargets = [
    [functionByName.get('handler0004'), [functionByName.get('a0e0')]],
    [functionByName.get('b010'), [
      functionByName.get('selector'),
      functionByName.get('selectSlot'),
    ]],
    [functionByName.get('b460'), [functionByName.get('selector')]],
    [functionByName.get('b520'), [
      functionByName.get('selector'),
      functionByName.get('b460'),
      functionByName.get('fd30'),
    ]],
    [functionByName.get('b9a0'), [functionByName.get('selector')]],
    [functionByName.get('bd70'), [functionByName.get('selector')]],
    [functionByName.get('fd30'), [
      functionByName.get('selector'),
      functionByName.get('fbd0'),
      functionByName.get('ead0'),
      functionByName.get('eba0'),
      functionByName.get('ec70'),
      functionByName.get('ed50'),
      functionByName.get('f820'),
      functionByName.get('e7f0'),
    ]],
    [functionByName.get('ead0'), [functionByName.get('selector')]],
    [functionByName.get('eba0'), [
      functionByName.get('selector'),
      functionByName.get('e650'),
    ]],
    [functionByName.get('ec70'), [
      functionByName.get('selector'),
      functionByName.get('e710'),
    ]],
    [functionByName.get('ed50'), [
      functionByName.get('selector'),
      functionByName.get('e650'),
    ]],
    [functionByName.get('e710'), [functionByName.get('selector')]],
    [functionByName.get('e7f0'), [functionByName.get('selector')]],
    [functionByName.get('f820'), [functionByName.get('selector')]],
  ];
  const directCalls = callTargets.map(([caller, callees]) => {
    const numericCallees = callees.map(
      (callee) => Number.parseInt(callee.startVa, 16),
    );
    const callerStart = Number.parseInt(caller.startVa, 16);
    const hits = scanDirectCalls(
      clientBuffer,
      pe,
      callerStart,
      caller.bytes,
      numericCallees,
    );
    requireCondition(
      hits.length > 0,
      E202_ERROR_CODES.INSTRUCTION_SITE_DRIFT,
      `no expected direct callee found in ${caller.name}`,
    );
    return {
      caller: caller.name,
      expectedTargets: callees.map((callee) => callee.name),
      hits,
    };
  });

  const serverElf = parseElf32(serverBuffer);
  const serverFunctions = SERVER_FUNCTION_PINS.map((spec) => {
    const bytes = readElfVaBytes(
      serverElf,
      serverBuffer,
      spec.startVa,
      spec.bytes,
    );
    const actualSha = sha256(bytes);
    requireCondition(
      actualSha === spec.sha256,
      E202_ERROR_CODES.BINARY_FUNCTION_DRIFT,
      `${spec.name} drifted: ${actualSha}`,
    );
    return {
      name: spec.name,
      startVa: hex(spec.startVa),
      bytes: spec.bytes,
      sha256: actualSha,
    };
  });
  const serverAnchors = SERVER_INSTRUCTION_ANCHORS.map((spec) => {
    const expected = Buffer.from(spec.bytesHex, 'hex');
    const actual = readElfVaBytes(
      serverElf,
      serverBuffer,
      spec.va,
      expected.length,
    );
    requireCondition(
      actual.equals(expected),
      E202_ERROR_CODES.INSTRUCTION_SITE_DRIFT,
      `${spec.id} at ${hex(spec.va)} drifted`,
    );
    return {
      id: spec.id,
      va: hex(spec.va),
      bytes: expected.length,
      bytesHex: spec.bytesHex,
    };
  });
  const processFunction = serverFunctions.find(
    (entry) => entry.name === 'process_UpEnterZone',
  );
  const sendEnterZoneFunction = serverFunctions.find(
    (entry) => entry.name === 'send_enter_zone',
  );
  const processStart = Number.parseInt(processFunction.startVa, 16);
  const sendCallHits = [];
  for (let offset = 0; offset <= processFunction.bytes - 5; offset += 1) {
    const bytes = readElfVaBytes(
      serverElf,
      serverBuffer,
      processStart + offset,
      5,
    );
    if (bytes[0] !== 0xe8) continue;
    const target = (
      processStart + offset + 5 + bytes.readInt32LE(1)
    ) >>> 0;
    if (target !== Number.parseInt(sendEnterZoneFunction.startVa, 16)) {
      continue;
    }
    sendCallHits.push({
      site: hex(processStart + offset),
      bytesHex: bytes.toString('hex'),
      target: sendEnterZoneFunction.startVa,
    });
  }
  requireCondition(
    sendCallHits.length === 11,
    E202_ERROR_CODES.INSTRUCTION_SITE_DRIFT,
    `expected 11 send_enter_zone calls from process_UpEnterZone, `
      + `got ${sendCallHits.length}`,
  );

  return {
    clientPe: {
      peOffset: hex(pe.peOffset),
      imageBase: hex(pe.imageBase),
      machine: hex(pe.machine, 4),
      sections: pe.sections,
    },
    clientFunctions,
    historicalHandlerPin: {
      ...HANDLER_HISTORICAL_PIN,
      startVa: hex(HANDLER_HISTORICAL_PIN.startVa),
    },
    anchors,
    neighborTable: {
      va: hex(NEIGHBOR_TABLE_PIN.va),
      bytes: NEIGHBOR_TABLE_PIN.bytes,
      sha256: NEIGHBOR_TABLE_PIN.sha256,
      offsets: neighborOffsets,
    },
    directCalls,
    server: {
      functions: serverFunctions,
      anchors: serverAnchors,
      processUpEnterZoneToSendEnterZoneCallSites: sendCallHits,
      decodedContract: {
        sendEnterZoneScratchBytes: 0x4c,
        memsetLengthHex: '0x4c',
        nameCopyDestination: 'scratch+0x0e',
        nameCopyBytes: 0x20,
        targetZoneField: 'scratch+0x08 = wire+0x08 = payload+0x00',
        spawnField: 'scratch+0x0a = wire+0x0a = payload+0x02',
        nameLengthField: 'scratch+0x0c = wire+0x0c = payload+0x04',
        zoneNameField: 'scratch+0x0e..+0x2d = wire+0x0e = payload+0x06',
        resultCodeField: 'scratch+0x30 = wire+0x30 = payload+0x28',
        timeOrTokenField: 'scratch+0x34 = wire+0x34 = payload+0x2c',
        coordinateFields:
          'scratch+0x38/+0x3c/+0x40 = wire+0x38/+0x3c/+0x40 '
          + '= payload+0x30/+0x34/+0x38',
        globalZonedZoneIdField:
          'scratch+0x48 = wire+0x48 = payload+0x40; explicitly written from '
          + 'global zoned zoneid [0x08167370] after memset and before '
          + 'DoEnterZone',
        spawnOwnerCandidateField:
          'scratch+0x44 = wire+0x44 = payload+0x3c; written from the first '
          + 'dword at [spawnAssociation+0x14] when that pointer is non-null; '
          + 'semantic label remains a spawn owner/CharID candidate pending '
          + 'runtime capture',
        wireTailConsumption:
          'FUN_00444c30 does not read wire+0x44 or wire+0x48; the authoritative '
          + 'target zone remains wire+0x08, while +0x44 and +0x48 are real '
          + 'server-written metadata and not target-zone overrides',
        headerOverwrite:
          'DoEnterZone overwrites wire+0x00..+0x07 with magic 0xB38C, '
          + 'declaredLength 0x48, opcode 0x0004 and pulseTime',
      },
    },
  };
}

function buildAssertionRecorder() {
  const entries = [];
  const ids = new Set();
  return {
    check(id, condition, detail = '') {
      requireCondition(
        !ids.has(id),
        E202_ERROR_CODES.MODEL_INVARIANT,
        `duplicate assertion id: ${id}`,
      );
      ids.add(id);
      const pass = Boolean(condition);
      entries.push({ id, pass, detail: String(detail) });
      requireCondition(
        pass,
        E202_ERROR_CODES.MODEL_INVARIANT,
        `${id}: ${detail}`,
      );
    },
    summary() {
      return {
        total: entries.length,
        passed: entries.filter((entry) => entry.pass).length,
        failed: entries.filter((entry) => !entry.pass).length,
        ids: entries.map((entry) => entry.id),
        entries: [...entries],
      };
    },
  };
}

function buildOpenResiduals() {
  return [
    {
      id: 'E202-R01',
      priority: 'P0',
      title: 'runtime 64-slot resident set and draw submission',
      claim:
        'Static B010/B520/FD30 state machine and the 64-slot capacity are '
        + 'closed, but the observed runtime resident coordinate set, pending '
        + 'queue order, draw gate and D3D8 submission are not captured.',
      capture:
        'Attach a read-only debugger/probe to the original client after '
        + 'EnterZone 299; log slot[0..63] x/y/pointer/active, main/other/grass '
        + 'objects, ff74/ff78/ff7c, pending/ready chains, and draw calls while '
        + 'the camera walks the member boundary and uncovered cells.',
      passCriteria:
        'A timestamped runtime trace explains every rendered Zone 299 chunk '
        + 'from selector + 64-slot state without inferring residency from '
        + 'candidate counts.',
      status: 'open',
    },
    {
      id: 'E202-R02',
      priority: 'P0',
      title: 'outer 405/406 edge capture and visible/rendered ownership',
      claim:
        '37-neighbor offsets can select zone 405/406 coordinates around the '
        + 'parent-grid edge, but whether a live camera path causes those '
        + 'slots to bind, render, collide or remain latent is unobserved.',
      capture:
        'Traverse representative edge cells including (1011,1023), '
        + 'capture selector calls returning 405/406, B010 chosen offset/slot, '
        + 'B520/FD30 resource paths and resulting pixels/chunks.',
      passCriteria:
        'Runtime trace identifies exactly which 405/406 coords are resident '
        + 'and rendered, and proves whether they are visible terrain or only '
        + 'latent neighbor-cache candidates.',
      status: 'open',
    },
    {
      id: 'E202-R03',
      priority: 'P0',
      title: '181 no-candidate cells runtime rendering and collision',
      claim:
        '181 parent-grid cells have selector=0 for all 37 offsets; their '
        + 'actual runtime mesh, collision, fallback, void or error behavior '
        + 'is not known from static loader logic alone.',
      capture:
        'Move/teleport the original client inside several no-candidate cells '
        + 'and record slot state, rendered pixels, terrain height queries, '
        + 'character support, falling and collision response.',
      passCriteria:
        'For each sampled empty cell the runtime outcome (void/fallback/'
        + 'blocked) is reproduced and distinguishable from a fatal API error.',
      status: 'open',
    },
    {
      id: 'E202-R04',
      priority: 'P0',
      title: 'per-slot GRS/material path trace and pixel parity',
      claim:
        'Direct calls show selector-derived resource paths for 200..204 and '
        + '405/406, but actual D3D8 load success, texture formats, UV blending '
        + 'and final pixels still require original-runtime observation.',
      capture:
        'Capture FUN_0057b460/B9A0/BD70/FD30 path strings and texture handles '
        + 'per slot for member and 405/406 coords; screenshot matching frames.',
      passCriteria:
        'Every sampled slot has path, byte/asset hash, texture object and '
        + 'reference frame; no owner is assigned from filename heuristics.',
      status: 'open',
    },
    {
      id: 'E202-R05',
      priority: 'P1',
      title: 'missing /f and /w plus 405/406 resource fallback',
      claim:
        'All relevant GRS archives lack /f; 405/406 also lack /w. The runtime '
        + 'read-failure state, cache object, collision/water fallback and '
        + 'visual consequence are not directly observed.',
      capture:
        'Breakpoint each B460 request on a 405/406 slot and a 200..204 slot; '
        + 'record missing-entry return values, wrapper/cache state, water and '
        + 'terrain behavior across the edge.',
      passCriteria:
        'Missing-resource behavior matches trace exactly, including whether '
        + '/w absence changes water/collision or only logs failure.',
      status: 'open',
    },
    {
      id: 'E202-R06',
      priority: 'P1',
      title: '/g semantics and partial coordinate coverage',
      claim:
        '405/406 contain /g at x=1010..1019 while /grass is x=1012..1021; '
        + 'the /g consumer and behavior at missing-coordinate boundaries are '
        + 'not yet identified.',
      capture:
        'Map reads of /g to the originating call site and test x=1020..1021 '
        + 'on 405/406 edge slots; correlate with grass/ground rendering.',
      passCriteria:
        'The /g consumer, required coverage semantics and fallback for absent '
        + 'coordinates are proven by binary and runtime evidence.',
      status: 'open',
    },
    {
      id: 'E202-R07',
      priority: 'P1',
      title: 'active slot protection nuance and eviction under live movement',
      claim:
        'FUN_00586160 captures slot 0 distance before skipping active slots; '
        + 'slot 0 can remain selected even when active if no inactive slot is '
        + 'farther. Live eviction order and whether +0x32a8 gates draw remain '
        + 'unproven.',
      capture:
        'Trigger full-table eviction with slot 0 active and alternating camera '
        + 'heading; log selected slot, active rewrite and submitted draw list.',
      passCriteria:
        'Eviction trace matches the slot-0 baseline nuance and identifies the '
        + 'true consumer of +0x32a8.',
      status: 'open',
    },
    {
      id: 'E202-R08',
      priority: 'P1',
      title: 'wire+0x44 spawn-owner and wire+0x48 global-zoneid semantics',
      claim:
        'Static send_enter_zone writes wire+0x44 from the first dword at '
        + '[spawnAssociation+0x14] (a spawn owner/CharID candidate) and '
        + 'explicitly writes wire+0x48 from global zoned zoneid [0x08167370]. '
        + 'FUN_00444c30 consumes target zoneId at wire+0x08 and does not read '
        + 'wire+0x44 or wire+0x48. An actual EnterZone capture is still needed '
        + 'to confirm exact wire bytes, resolve +0x44 semantics, and establish '
        + 'whether any other client consumer reads +0x48.',
      capture:
        'Capture an actual zoned EnterZone 0x0004 wire frame for a transition '
        + 'into 299 and record all 76 payload bytes plus every client read.',
      passCriteria:
        'Captured bytes and read set match the +0x44 spawn-owner and +0x48 '
        + 'global-zoned-zoneid anchors; protocol contracts keep +0x44/+0x48 as '
        + 'source/owner metadata and never use either as a target-zone override.',
      status: 'open',
    },
    {
      id: 'E202-R09',
      priority: 'P1',
      title: 'top-level A0E0 outdoor branch and water-family side effects',
      claim:
        'FUN_00444c30 calls FUN_0057a0e0(299) after setting zone/spawn; A0E0 '
        + 'side effects around clearing, water family loading and hundred-digit '
        + 'transitions require live D3D8/resource observation.',
      capture:
        'Trace A0E0 entry/exit, scene clear, water-family NIF/object creation '
        + 'and slot clearing for 299 and transitions 299<->other hundreds.',
      passCriteria:
        'Observed scene/resource transitions match the static top-level '
        + 'identity contract without attributing 299 to chunk GRS ownership.',
      status: 'open',
    },
  ];
}

function buildImplementationRequirements() {
  return [
    {
      id: 'E202-I01',
      route: 'RR-06+RR-07+RR-02',
      requirement:
        'Treat 299 as the top-level EnterZone/scene parent identity only. '
        + 'Do not synthesize 299.grs, base299, lg299, detailinfo299, z299.tob, '
        + 'height299 client chunk or tinfo299 client chunk when resolving '
        + 'Zone 299 visual terrain.',
      acceptance:
        'Selector over all 960 parent-grid cells returns 200..204/405/406/0 '
        + 'and never 299; 299 client resource absence and orphan /299.dds are '
        + 'explicit in QA output.',
    },
    {
      id: 'E202-I02',
      route: 'RR-06',
      requirement:
        'Resolve each chunk/material request by calling the original first-match '
        + 'selector on the slot coordinate, in zones.txt order, with lower '
        + 'inclusive and upper exclusive bounds and runtimeFlags bit1.',
      acceptance:
        '200 shadows 299 on the shared 10x10 selector rectangle; direct counts '
        + 'are 500 total and 100 per member; coordinate/rect boundary tests pass.',
    },
    {
      id: 'E202-I03',
      route: 'RR-06+RR-07',
      requirement:
        'Implement the 37-offset neighborhood and 64-slot B010 two-pass state '
        + 'machine, preserving first-pass active rewrite, pointer-zero coordinate '
        + 'reuse, slot0 baseline selection, active skip and lack of main-pointer '
        + 'write in B010.',
      acceptance:
        '37 offsets byte-hash matches; edge (1011,1023) first resolves to 405 '
        + 'at offset 25; no-candidate centers produce empty result; capacity QA '
        + 'never reports >64 resident coordinate slots.',
    },
    {
      id: 'E202-I04',
      route: 'RR-06',
      requirement:
        'Keep candidate counts separate from resident/render coverage: expose '
        + 'direct 500, unmapped 460, first-neighbor recovered 279, empty 181, '
        + 'all-offset resolved 17,720 across 960 centers and 560 unique target '
        + 'coordinates as distinct metrics.',
      acceptance:
        'QA reports each metric with its definition and fails if a consumer '
        + 'maps 17,720 or 560 directly onto 64 resident slots or full rendering.',
    },
    {
      id: 'E202-I05',
      route: 'RR-06+RR-07',
      requirement:
        'Resolve terrain/material resource ownership from the selector result '
        + 'per slot coordinate: /h,/w,/f via B460; /t via B9A0 with %100==99 '
        + 'skip; /grass via BD70; /lay/base/lg/detail/decal via FD30 chain.',
      acceptance:
        '200..204 use detail base 163 with no /f; 405/406 use detail 157, no '
        + '/w and no /f, and all member map/lg/decal assets resolve to their '
        + 'own selector zone. Missing resources remain explicit failures/open.',
    },
    {
      id: 'E202-I06',
      route: 'RR-06+RR-07+RR-02',
      requirement:
        'Keep the server/client identity layers explicit: EnterZone target '
        + 'zoneId is wire+0x08 and is the parent identity passed to A0E0. '
        + 'Preserve server-written wire+0x44 as spawn owner/CharID candidate '
        + 'and wire+0x48 as global zoned zoneid metadata; slot selector identity '
        + 'is a separate coordinate-derived resource owner.',
      acceptance:
        'Protocol tests read zone/spawn at wire+0x08/+0x0a, coordinates at '
        + '+0x38/+0x3c/+0x40, preserve +0x44/+0x48 as non-target metadata, and '
        + 'never use either as a target-zone override; capture resolves +0x44 '
        + 'semantics and any client consumer of +0x48.',
    },
  ];
}

export function buildArtifacts(
  rootDirectory = REPO_ROOT,
  serverBinaryPath = DEFAULT_SERVER_BINARY,
) {
  const root = path.resolve(rootDirectory);
  const assertions = buildAssertionRecorder();
  const pinnedInputs = verifyPinnedFiles(root, serverBinaryPath);
  assertions.check(
    'inputs-pinned',
    pinnedInputs.length === 19
      && pinnedInputs.every((entry) => entry.path && entry.sha256),
    `19 inputs pinned, got ${pinnedInputs.length}`,
  );

  const zoneRecords = parseZonesText(
    readAbsolute(
      root,
      'gayax-web/imports/gayax-client/lang/936/zones.txt',
    ),
  );
  const bit1 = zoneRecords.filter((record) => (
    (record.runtimeFlags & 2) !== 0
  )).length;
  const bit2 = zoneRecords.filter((record) => (
    (record.runtimeFlags & 4) !== 0
  )).length;
  assertions.check(
    'zones-census',
    zoneRecords.length === 49 && bit1 === 36 && bit2 === 46,
    `${zoneRecords.length}/${bit1}/${bit2}`,
  );

  const zoneDataTable = readLegacyTable(root, 'ZoneData');
  const zoneData = analyzeZoneDataTable(zoneDataTable);
  assertions.check(
    'zonedata-bounds',
    zoneData.childArea === 125_000_000
      && zoneData.parentArea === 240_000_000,
    `${zoneData.childArea}/${zoneData.parentArea}`,
  );

  const serverBuffer = fs.readFileSync(path.resolve(serverBinaryPath));
  const binaries = inspectClientAndServerBinaries(root, serverBuffer);
  assertions.check(
    'client-function-pins',
    binaries.clientFunctions.length === 19
      && binaries.anchors.length === CLIENT_INSTRUCTION_ANCHORS.length,
    `${binaries.clientFunctions.length} functions, `
      + `${binaries.anchors.length} anchors`,
  );
  assertions.check(
    'handler-exact-vs-e97-padding',
    binaries.historicalHandlerPin.bytes === 1054
      && binaries.clientFunctions.find(
        (entry) => entry.name === 'handler0004',
      ).bytes === 1052,
    'exact 1052-byte body plus 2-byte 0x90 alignment',
  );
  assertions.check(
    'server-binary-pins',
    binaries.server.functions.length === 3
      && binaries.server.anchors.length === SERVER_INSTRUCTION_ANCHORS.length
      && binaries.server.processUpEnterZoneToSendEnterZoneCallSites.length === 11,
    `${binaries.server.functions.length} functions, `
      + `${binaries.server.anchors.length} anchors, 11 call sites`,
  );
  assertions.check(
    'server-enterzone-tail-ownership',
    binaries.server.anchors.some(
      (entry) => entry.id === 'send_enter_zone_spawn_owner_to_wire44'
        && entry.va === '0x080e67d5'
        && entry.bytesHex === '8b008945dc',
    )
      && binaries.server.anchors.some(
        (entry) => entry.id === 'send_enter_zone_global_zoneid_to_wire48'
          && entry.va === '0x080e681d'
          && entry.bytesHex === 'a1707316088945e0',
      )
      && binaries.server.decodedContract.spawnOwnerCandidateField.includes(
        'wire+0x44',
      )
      && binaries.server.decodedContract.globalZonedZoneIdField.includes(
        'wire+0x48',
      )
      && !binaries.server.decodedContract.wireTailConsumption.includes(
        'remains zero',
      ),
    'wire+0x44=spawn owner candidate; wire+0x48=global zoned zoneid',
  );

  const selectorModel = analyzeSelectorModel(
    zoneRecords,
    binaries.neighborTable.offsets,
  );
  assertions.check(
    'selector-shadowing',
    selectorModel.shadowing.firstMatchOwner === 200
      && selectorModel.shadowing.sameSelectorRectangle
      && selectorModel.shadowing.parentRectangleCells === 100
      && selectorModel.shadowing.parentRectangleOwner200Cells === 100
      && selectorModel.parent299.selectorReturns299 === 0,
    JSON.stringify(selectorModel.shadowing),
  );
  assertions.check(
    'parent-grid-size',
    selectorModel.boundingGrid.width === 40
      && selectorModel.boundingGrid.height === 24
      && selectorModel.boundingGrid.cells === 960,
    JSON.stringify(selectorModel.boundingGrid.cells),
  );
  assertions.check(
    'direct-member-cells',
    selectorModel.coverage.directMapped === 500
      && selectorModel.memberRanges.every((entry) => entry.directCells === 100),
    JSON.stringify(selectorModel.memberRanges),
  );
  assertions.check(
    'unmapped-recovery-empty',
    selectorModel.coverage.unmapped === 460
      && selectorModel.coverage.firstNeighborRecovered === 279
      && selectorModel.coverage.firstNeighborMemberCells === 248
      && selectorModel.coverage.firstNeighborZone405 === 31
      && selectorModel.coverage.firstNeighborZone406 === 0
      && selectorModel.coverage.noCandidate === 181,
    JSON.stringify(selectorModel.coverage),
  );
  assertions.check(
    'full-candidate-counts',
    selectorModel.fullCandidateModel.totalOffsetChecks === 35_520
      && selectorModel.fullCandidateModel.resolvedOffsetChecks === 17_720
      && selectorModel.fullCandidateModel.unresolvedOffsetChecks === 17_800
      && selectorModel.fullCandidateModel.uniqueCandidateCoordinates === 560
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[405].count === 30
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[406].count === 30,
    JSON.stringify(selectorModel.fullCandidateModel.perZoneOffsetChecks),
  );
  assertions.check(
    'external-candidate-ranges',
    selectorModel.fullCandidateModel.externalCandidateCoordinates[405].xMin === 1012
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[405].xMax === 1021
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[405].yMin === 1026
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[405].yMax === 1028
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[406].xMin === 1022
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[406].xMax === 1031
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[406].yMin === 1026
      && selectorModel.fullCandidateModel.externalCandidateCoordinates[406].yMax === 1028,
    '405 x1012..1021, 406 x1022..1031, both y1026..1028',
  );

  const slotModel = analyzeSlotModel(
    selectorModel,
    binaries.neighborTable.offsets,
    zoneRecords,
  );
  assertions.check(
    'slot-capacity-layout',
    slotModel.capacity.slotCount === 64
      && slotModel.capacity.strideBytes === 0x74b0
      && slotModel.capacity.totalBytes === 0x1d2c00,
    JSON.stringify(slotModel.capacity),
  );
  assertions.check(
    'edge-405-offset-25',
    slotModel.scenarios.edge405FirstHit.result.hit
      && slotModel.scenarios.edge405FirstHit.result.offsetIndex === 25
      && slotModel.scenarios.edge405FirstHit.result.zoneId === 405
      && slotModel.scenarios.edge405FirstHit.result.target.join(',') === '1012,1026'
      && slotModel.scenarios.edge405FirstHit.slotAfter.active === 1,
    JSON.stringify(slotModel.scenarios.edge405FirstHit.result),
  );
  assertions.check(
    'no-candidate-b010',
    slotModel.scenarios.noCandidate.result.hit === false
      && slotModel.scenarios.noCandidate.modeAfter === 2
      && slotModel.scenarios.noCandidate.ff7cAfter === 37,
    JSON.stringify(slotModel.scenarios.noCandidate),
  );
  assertions.check(
    'slot0-active-nuance',
    slotModel.selectionNuance
      .slot0BaselineIsCapturedBeforeActiveSkip === true
      && slotModel.selectionNuance
        .activeSlot0CanRemainSelectedIfNoInactiveSlotIsFarther === true,
    'slot0 active baseline can remain selected if no inactive slot is farther',
  );
  assertions.check(
    'capacity-stress-model',
    slotModel.capacityStressModel.residentCountAfterFill === 64
      && slotModel.capacityStressModel.modeledCoordinateTargets === 560
      && slotModel.capacityStressModel.evictionsAfterFull === 496
      && slotModel.capacityStressModel
        .firstNeighborRecoveredDistinctTargets === 96,
    JSON.stringify(slotModel.capacityStressModel),
  );

  const resources = analyzeResources(root, zoneRecords, selectorModel);
  assertions.check(
    'parent299-no-client-resources',
    resources.parent299.grsFilePresent === false
      && resources.parent299.assets.baseDds === false
      && resources.parent299.assets.basePng === false
      && resources.parent299.assets.lightingDds === false
      && resources.parent299.assets.decalDds.every((present) => !present)
      && resources.parent299.assets.detailInfo === false
      && resources.parent299.assets.tob === false
      && resources.parent299.assets.orphanDetailDds === true
      && resources.parent299.assets.orphanDetailReferencedByAnyRelevantZone === false,
    JSON.stringify(resources.parent299),
  );
  assertions.check(
    'member-resource-matrix',
    resources.resourceRows.filter(
      (row) => CHILD_ZONE_IDS.includes(row.zoneId),
    ).every((row) => (
      row.grs.hasW === true
      && row.grs.hasF === false
      && row.grs.rawKinds.h.count >= 100
      && row.grs.rawKinds.t.count >= 100
      && row.grs.rawKinds.lay.count === 100
      && row.assets.mapDds.base === true
      && row.assets.mapDds.lighting === true
      && row.assets.mapDds.decals.length === 4
      && row.assets.mapPng.base === true
      && row.assets.info.tob === true
      && row.assets.detailInfo.file === true
      && row.assets.detailInfo.decoded.baseDetailIds.join(',') === '163'
      && Object.values(row.assets.detailInfo.detailDdsPresent).every(Boolean)
    )),
    'five member resources match base/lg/decal/detail163/tob and no /f',
  );
  assertions.check(
    'external405-406-resource-matrix',
    resources.resourceRows.filter(
      (row) => EXTERNAL_CANDIDATE_ZONE_IDS.includes(row.zoneId),
    ).every((row) => (
      row.grs.hasW === false
      && row.grs.hasF === false
      && row.grs.hasG === true
      && row.grs.rawKinds.h.count === 120
      && row.grs.rawKinds.t.count === 120
      && row.grs.rawKinds.lay.count === 100
      && row.grs.rawKinds.grass.count === 100
      && row.grs.rawKinds.g.count === 100
      && row.assets.mapDds.base === true
      && row.assets.mapDds.lighting === false
      && row.assets.mapDds.decals.length === 0
      && row.assets.mapPng.base === true
      && row.assets.info.tob === true
      && row.assets.detailInfo.file === true
      && row.assets.detailInfo.decoded.baseDetailIds.join(',') === '157'
      && row.assets.detailInfo.decoded.layerDetailIds.length === 0
      && row.assets.detailInfo.detailDdsPresent[157] === true
    )),
    '405/406 h/t=120, lay/grass/g=100, detail157, no w/f/lg/decal',
  );
  assertions.check(
    'resource-raw-prefix-complete',
    resources.resourceRows.every(
      (row) => row.grs.entriesWithNoKnownRawPrefix.length === 0,
    ),
    'all relevant GRS entries match known raw prefixes',
  );
  assertions.check(
    'no-parent299-tinfo-fallback',
    resources.rawCandidateCoordinates.selectorEligibleForParent.join(',')
      === '200,201,202,203,204,405,406'
      && resources.rawCandidateCoordinates.selectorEligibleForParent
        .includes(299) === false,
    JSON.stringify(resources.rawCandidateCoordinates),
  );

  const openResiduals = buildOpenResiduals();
  assertions.check(
    'open-residuals-all-open',
    openResiduals.length === 9
      && openResiduals.every((entry) => entry.status === 'open'),
    `${openResiduals.length} open residuals`,
  );
  const assertionsSummary = assertions.summary();
  assertions.check(
    'assertion-ledger-self-consistent',
    assertionsSummary.failed === 0
      && assertionsSummary.total === assertionsSummary.passed,
    `${assertionsSummary.passed}/${assertionsSummary.total}`,
  );
  const assertionsAfterSelf = assertions.summary();
  assertionsAfterSelf.ids = assertionsAfterSelf.entries.map((entry) => entry.id);

  const ownerRuntimeContract = {
    schema: OUTPUT_SCHEMAS['owner-runtime-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    evidenceGrade: 'C-static-A-B-runtime-open',
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    generatedAt: GENERATED_AT,
    boundary: { ...READONLY_BOUNDARY },
    authoritativeAnswer: {
      question1:
        'When zones.txt contains both 299 and 200 on the same rectangle, '
        + 'which /h /t /lay /grass base/detail resources does parent 299 load?',
      answer1:
        'Selector first-match returns 200, never 299. The 500 direct member '
        + 'cells load 200..204 resources; 460 uncovered cells have selector=0 '
        + 'and do not load /base299, height299, t299 or any 299.grs resource.',
      question2:
        'How do the five 5000x5000 members, 64 slots and 37 neighbors decide '
        + 'edge imagery?',
      answer2:
        'Each slot coordinate is re-resolved through the selector. Five members '
        + 'directly cover 500 of the 960 bounding-grid cells. 37 offsets can '
        + 'recover 279 unmapped cells (248 member + 31 zone405); 181 have no '
        + 'candidate. Full 37-offset scan yields 17,720 resolved assertions '
        + 'over 960 centers and 560 unique coordinates, but only 64 slots may '
        + 'be resident and runtime residency remains open.',
      question3:
        'Which static assertions and runtime boundaries govern implementation?',
      answer3:
        'Selectors, resource owner paths, 64-slot B010/selectSlot state, server '
        + 'EnterZone field anchors and asset presence/absence are recomputed '
        + 'here; runtime slot residency, 405/406 visibility, 181-cell fallback, '
        + 'GPU/material pixels and missing /w /f behavior remain explicit open '
        + 'capture items.',
    },
    parentAndChildIdentity: {
      parentZoneId: PARENT_ZONE_ID,
      parentBounds: zoneData.rows.find((row) => row.zoneId === 299),
      childZoneIds: [...CHILD_ZONE_IDS],
      childBounds: zoneData.rows.filter(
        (row) => CHILD_ZONE_IDS.includes(row.zoneId),
      ),
      parentRole:
        'top-level EnterZone/scene identity and server parent zone; not a '
        + 'client chunk GRS/material resource owner',
      childRole:
        'direct selector-addressed chunk resource owners for 500 cells',
      externalNeighborRole:
        'zone 405/406 coordinates can enter neighbor candidate selection at '
        + 'parent-grid edges; runtime residency/visibility remains open',
    },
    selectorContract: {
      source: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
      function: 'FUN_005870c0',
      functionPin: binaries.clientFunctions.find(
        (entry) => entry.name === 'selector',
      ),
      order: 'zones.txt file order, first match wins',
      maximumRecords: 100,
      eligibility: 'runtimeFlags bit1 ((flags[0] | kindTypeBits | flag1*8) & 2)',
      bounds: 'lower inclusive, upper exclusive on x and y',
      shadowing: selectorModel.shadowing,
      memberRanges: selectorModel.memberRanges,
    },
    resourceOwnership: {
      parent299: resources.parent299,
      zones: resources.resourceRows,
      rawCandidateCoordinates: resources.rawCandidateCoordinates,
      callChain: {
        handler0004:
          'wire+0x08 target zoneId -> FUN_0057a0e0(zoneId=299)',
        b010:
          '37-neighbor coordinate scan -> FUN_005870c0 -> FUN_00586160',
        b520:
          'slot coordinate -> B460(/h 0x68,/w 0x77,/f 0x66) -> FD30',
        b460: 'slot coordinate -> FUN_005870c0 -> Data/zone/%03d/...',
        b9a0:
          'slot coordinate -> selector; returned id%100==99 skips /t, '
          + 'otherwise reads t%04d%04d.raw',
        bd70: 'slot coordinate -> selector -> grass%04d%04d.raw',
        fd30:
          'slot coordinate -> selector -> /lay, base DDS/PNG, lighting, '
          + 'detailinfo/detail, decals',
        ead0:
          'independent slot-selector base DDS loader; direct call at 0x57eaf3/0x57eb33',
        eba0:
          'slot-selector base detail info/detail path; calls E650',
        ec70:
          'slot-selector detail-info/layer loader; calls E710',
        ed50:
          'slot-selector detail DDS loader; calls E650',
        e710:
          'slot-selector detail loader helper',
        e7f0:
          'slot-selector base PNG loader',
        f820:
          'slot-selector TerrainLayer=5 lighting DDS loader',
      },
    },
    serverClientDualIdentity: {
      serverEnterZone: binaries.server.decodedContract,
      clientConsumption: {
        function: 'FUN_00444c30',
        exactBodyBytes: 1052,
        historicalPaddedBytes: 1054,
        targetZoneId: 'wire+0x08',
        spawnId: 'wire+0x0a',
        resultCode: 'wire+0x30',
        time: 'wire+0x34',
        xyzScale20: ['wire+0x38', 'wire+0x3c', 'wire+0x40'],
        loaderCall: 'FUN_0057a0e0(wire.readUInt16LE(0x08)) at 0x00444fc3',
        wireTail44ReadByHandler: false,
        wireTail48Read: false,
        correction:
          'FUN_00444c30 does not read wire+0x44 or wire+0x48. Static '
          + 'send_enter_zone writes +0x44 from the spawn association at '
          + '[spawn+0x14] and +0x48 from global zoned zoneid [0x08167370]; both '
          + 'are real server-written metadata, not overrides for the target '
          + 'zone at wire+0x08.',
      },
      dualLayerRule:
        'Server EnterZone selects parent/scene identity 299; the client then '
        + 'resolves each terrain slot independently through FUN_005870c0 to '
        + '200..204 or edge candidates 405/406.',
    },
    implementationRequirements: buildImplementationRequirements(),
    forbiddenShortcuts: [
      'Do not create 299.grs, base299, lg299, detailinfo299, z299.tob or a synthetic height299/tinfo299 client chunk.',
      'Do not treat the five direct member rectangles as a clip mask for dynamic neighbor selection.',
      'Do not equate 17,720 resolved neighbor checks or 560 unique candidate coordinates with 64 resident slots.',
      'Do not assign edge imagery to Zone 299 when neighbor selection returns 405/406.',
      'Do not invent /w, /f, lighting or decals for 405/406; they are absent in the archived GRS.',
      'Do not label wire+0x44 as global zoneid or assert wire+0x48 remains zero; send_enter_zone writes +0x44 from spawn+0x14 and +0x48 from global zoned zoneid [0x08167370].',
      'Do not use wire+0x44 or wire+0x48 as an override for the target zone at wire+0x08.',
      'Do not claim GPU/material/collision parity before runtime capture residuals close.',
    ],
    totals: {
      inputsPinned: pinnedInputs.length,
      clientFunctionsPinned: binaries.clientFunctions.length,
      clientInstructionAnchors: binaries.anchors.length,
      serverFunctionsPinned: binaries.server.functions.length,
      serverInstructionAnchors: binaries.server.anchors.length,
      parentGridCells: 960,
      directMapped: 500,
      unmapped: 460,
      firstNeighborRecovered: 279,
      noCandidate: 181,
      allOffsetResolvedChecks: 17_720,
      uniqueCandidateCoordinates: 560,
      slotCount: 64,
      openResiduals: openResiduals.length,
      assertionsPassed: assertionsAfterSelf.passed,
    },
  };

  const slotNeighborModel = {
    schema: OUTPUT_SCHEMAS['slot-neighbor-model.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    neighborTable: binaries.neighborTable,
    boundingGrid: {
      xMin: selectorModel.boundingGrid.xMin,
      yMin: selectorModel.boundingGrid.yMin,
      xMaxExclusive: selectorModel.boundingGrid.xMaxExclusive,
      yMaxExclusive: selectorModel.boundingGrid.yMaxExclusive,
      width: selectorModel.boundingGrid.width,
      height: selectorModel.boundingGrid.height,
      cells: selectorModel.boundingGrid.cells,
    },
    coverage: selectorModel.coverage,
    fullCandidateModel: selectorModel.fullCandidateModel,
    cells: selectorModel.cells,
    slotLifecycle: {
      capacity: slotModel.capacity,
      selection: {
        emptyTable: 'first pointer==0 slot returns immediately',
        fullTable:
          'slot0 squared distance is baseline; active==1 slots are skipped; '
          + 'strictly farther inactive slot replaces baseline',
        pointerDisposition:
          'selected non-null slot invokes release path before coordinate write',
      },
      b010: slotModel.finalActiveRule,
      selectionNuance: slotModel.selectionNuance,
      scenarios: slotModel.scenarios,
      capacityStressModel: slotModel.capacityStressModel,
    },
    runtimeSeparation: {
      staticCanProve: [
        'the candidate coordinate universe for 37 offsets across 960 centers',
        'first-neighbor recovery and no-candidate counts',
        '64-slot selection/active-rewrite/pointer-zero reuse state transitions',
        'selector-derived resource path and archive presence for each owner',
      ],
      staticCannotProve: [
        'the actual resident coordinate set of the live 64 slots',
        'pending/ready queue scheduling and camera-path order',
        'whether 405/406 candidates become bound/rendered/colliding',
        'whether +0x32a8 gates draw submission',
        'final GPU pixels, water, collision and missing-resource visuals',
      ],
    },
  };

  const evidenceAndOpenResiduals = {
    schema: OUTPUT_SCHEMAS['evidence-and-open-residuals.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    evidenceGrade: 'C-static-A-B-runtime-open',
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    boundary: { ...READONLY_BOUNDARY },
    pinnedInputs,
    binaries,
    assertions: assertionsAfterSelf,
    openResiduals,
    runtimeCaptureProtocol: {
      requiredForRuntimeClosure: [
        'camera/locomotion path through members, edges and empty cells',
        'per-frame slot[0..63] coordinate/pointer/active/object snapshots',
        'selector and resource-path traces per slot',
        'D3D8 texture/scene/render/water/collision observations',
        'actual EnterZone 0x0004 wire bytes and client reads',
      ],
      captureMode: 'read-only original client/server observation',
      productChangesAllowedFromThisEvidence: false,
      runtimeParityClaimed: false,
    },
  };

  const contentDocuments = {
    'owner-runtime-contract.json': ownerRuntimeContract,
    'slot-neighbor-model.json': slotNeighborModel,
    'evidence-and-open-residuals.json': evidenceAndOpenResiduals,
  };
  const expectedTexts = {};
  const expectedBuffers = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, name);
    expectedTexts[name] = text;
    expectedBuffers[name] = Buffer.from(text, 'utf8');
  }
  const manifestFiles = CONTENT_OUTPUT_NAMES.map((name) => {
    const buffer = expectedBuffers[name];
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(buffer),
      sha256: sha256(buffer),
    };
  });
  const manifest = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    artifact: 'manifest',
    evidenceId: ROUND.evidenceId,
    evidenceGrade: 'C-static-A-B-runtime-open',
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    generatedAt: GENERATED_AT,
    hashAlgorithm: 'sha256',
    inputPinCount: pinnedInputs.length,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    files: manifestFiles,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    purpose:
      'Bind the three E202 content artifacts by bytes, lines and SHA-256 '
      + 'while excluding this manifest from its own hash.',
    assertions: {
      total: assertionsAfterSelf.total,
      passed: assertionsAfterSelf.passed,
      failed: assertionsAfterSelf.failed,
      ids: [...assertionsAfterSelf.ids],
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    totals: ownerRuntimeContract.totals,
  };
  const manifestText = stableJson(manifest);
  assertNoSecretPatterns(manifestText, 'manifest.json');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = Buffer.from(manifestText, 'utf8');

  return {
    expectedTexts,
    expectedBuffers,
    documents: {
      ...contentDocuments,
      'manifest.json': manifest,
    },
    invariants: {
      assertions: assertionsAfterSelf,
      totals: ownerRuntimeContract.totals,
      totalOutputBytes: OUTPUT_NAMES.reduce(
        (total, name) => total + expectedBuffers[name].length,
        0,
      ),
    },
    totals: ownerRuntimeContract.totals,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  if (!fs.existsSync(resolved)) {
    return {
      exists: false,
      directoryError: null,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const entries = fs
    .readdirSync(resolved, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const names = entries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: names,
    unexpectedEntries: entries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: entries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !names.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E202Error(
      shape.directoryError ?? E202_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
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
    throw new E202Error(
      E202_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
      JSON.stringify(shape),
    );
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E202Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E202Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E202Error(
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
      stable = stableJson(JSON.parse(text)) === expectedTexts[name];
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
    throw new E202Error(
      E202_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
      JSON.stringify(mismatches),
    );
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

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e202-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e202-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = path.join(
    parentDirectory,
    `${outputBaseName}.gayax-e202-backup-${process.pid}-${Date.now()}`,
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
  throw new E202Error(
    E202_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E202_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E202_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E202Error(
        E202_ERROR_CODES.READBACK_INCOMPLETE,
        JSON.stringify(initialShape),
      );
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
      issueMappingStatus: ROUND.issueMappingStatus,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      assertions: {
        total: built.invariants.assertions.total,
        passed: built.invariants.assertions.passed,
        failed: built.invariants.assertions.failed,
      },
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
    if (error instanceof E202Error) {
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
