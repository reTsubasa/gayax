#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_FACE_BASE_TEXTURE_ID,
  CHARACTER_FACE_MAPPING_FORMULA,
  CHARACTER_FACE_MATERIAL_SHAPE_NAME,
  CHARACTER_FACE_MODEL_DEFINITIONS,
  CHARACTER_FACE_TEXTURE_STRIDE,
  characterFaceTextureId,
  resolveCharacterFaceSelection,
} from '../public/character-face-format.js';
import {
  PLAYER_RACE_MODEL_IDS,
  resolveActorFaceTexture,
  resolvePlayerModelId,
} from '../public/world-renderer.js';
import {
  BASE_GROUP_POLICY_SOURCE,
  CHARACTER_APPEARANCE_SCHEMA,
  CHARACTER_APPEARANCE_SOURCE,
  DEFAULT_BASE_VISUAL_SLOT_GROUPS,
  VISUAL_GROUP_CONFLICT_FAMILIES,
  deriveCharacterAppearance,
} from '../src/character-appearance.js';
import { getCharacterAssetFaceTexture } from '../src/character-assets.js';
import {
  getCharacterInitSummary,
  listClasses,
  listGenders,
  listRaces,
  resolveDefaultItems,
} from '../src/character-init.js';
import { config as CURRENT_CONFIG } from '../src/config.js';
import { collectSceneLods, parseNif } from '../src/nif-format.js';
import { getStarterVillages } from '../src/travel-network.js';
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
  'reverse-e189-login-lobby-roster-enter-world-contract',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-175-RR-01-U05-RR-01-U07-E189-登录大厅名册与入世合同静态复核.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e189-login-lobby-roster-enter-world-contract';
export const OUTPUT_NAMES = Object.freeze([
  'input-pins.json',
  'login-channel-state-contract.json',
  'character-roster-appearance-contract.json',
  'implementation-contract.json',
  'evidence.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'input-pins.json': 'gayax.e189.input-pins.v1',
  'login-channel-state-contract.json':
    'gayax.e189.login-channel-state-contract.v1',
  'character-roster-appearance-contract.json':
    'gayax.e189.character-roster-appearance-contract.v1',
  'implementation-contract.json':
    'gayax.e189.implementation-contract.v1',
  'evidence.json': 'gayax.e189.evidence.v1',
  'manifest.json': 'gayax.e189.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E189',
  parentEvidenceIds: Object.freeze(['E111', 'E105', 'E87']),
  round: 175,
  issue: 195,
  date: '2026-12-20',
  routeKey: 'RR-01-U05+RR-01-U07',
  routeIds: Object.freeze(['RR-01-U05', 'RR-01-U07']),
  status: 'static-contract-recomputed-current-web-audited-residuals-open',
  title: 'E189 login lobby roster and enter-world contract evidence',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierCompilerExecuted: false,
  verifierBinaryExecuted: false,
  verifierBrowserExecuted: false,
  verifierOriginalClientObserved: false,
  verifierPixelCompared: false,
  verifierVmdkExtracted: false,
  verifierTempCacheRead: false,
  verifierVmwareTouched: false,
  productCodeModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  existingArtifactsModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E189Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E189Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const md5 = (value) => createHash('md5').update(value).digest('hex');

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

export const hex = (value, width = 8) =>
  Number(value).toString(16).padStart(width, '0');
export const hex32 = (value) => `0x${hex(value, 8)}`;
export const hex16 = (value) => `0x${hex(value, 4)}`;

export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};

function requireCondition(condition, code, message) {
  if (!condition) throw new E189Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E189Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

const sameJson = (left, right) => stableJson(left) === stableJson(right);

const pin = (id, role, filePath, bytes, lines, digest) => Object.freeze({
  id,
  role,
  path: filePath,
  bytes,
  lines,
  sha256: digest,
});

const CLIENT_ROOT = 'Gayax辉煌客户端/Gayax辉煌客户端';

export const PRIMARY_INPUT_PINS = Object.freeze([
  pin(
    'client-binary',
    'canonical original Gayax client PE32/i386 binary',
    `${CLIENT_ROOT}/gayax.bin`,
    4337664,
    19324,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  ),
  pin(
    'lang-936-grs',
    'original EP5 language resource archive',
    `${CLIENT_ROOT}/Resource/Lang/936.grs`,
    54464,
    204,
    '3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a',
  ),
  pin(
    'loginui-grs',
    'original login and lobby UI resource archive',
    `${CLIENT_ROOT}/Resource/Lang/936/loginui.grs`,
    20433322,
    106584,
    '4d89cb32a9e675b32c09da2f8868d8bb8a39d42d829b8731787b84dbf1b9dabe',
  ),
  pin(
    'uidata-grs',
    'original UI data resource archive',
    `${CLIENT_ROOT}/Resource/Lang/936/uidata.grs`,
    15916169,
    68266,
    'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
  ),
  pin(
    'dats-grs',
    'original language data archive',
    `${CLIENT_ROOT}/Resource/Lang/936/dats.grs`,
    22596788,
    105779,
    '00eaf258db88941a0ca9033920e9b51e8aa5f2c5e4256beab01153a12eac2994',
  ),
  pin(
    'help-grs',
    'original help resource archive',
    `${CLIENT_ROOT}/Resource/Lang/936/help.grs`,
    250795,
    1505,
    'c1558fa19136387fe6206a527d2da8af0a8d10e322c47166d611479727c947c8',
  ),
  pin(
    'newhelp-grs',
    'original new-help resource archive',
    `${CLIENT_ROOT}/Resource/Lang/936/newhelp.grs`,
    5310100,
    30235,
    '956c050156a8da4dd37fc12f43b98af9dd587af5434682bb248be89559de818c',
  ),
  pin(
    'player-hq-grs',
    'original high-resolution player model archive',
    `${CLIENT_ROOT}/Resource/Character/player_hq.grs`,
    8198787,
    22598,
    'd3ad781d03f4f940758e96f6ed34be7c26b5943c1362841ba4ed0ccbd74ad0bf',
  ),
  pin(
    'player-mq-grs',
    'original medium-resolution player model archive',
    `${CLIENT_ROOT}/Resource/Character/player_mq.grs`,
    7494062,
    21115,
    'ddef497de71593e0bac1ae76f354fda257f5a64fff14506f911c211ec71766ba',
  ),
  pin(
    'textures-png-grs',
    'original character PNG texture archive',
    `${CLIENT_ROOT}/Resource/textures_png.grs`,
    11109870,
    41417,
    'b8e8f4d8850283bd231fa52c7e4a5c9282e2c1f391eb4ecc05d6a8d2c23ddbad',
  ),
  pin(
    'textures-dds-grs',
    'original character DDS texture archive',
    `${CLIENT_ROOT}/Resource/textures_dds.grs`,
    21371470,
    58298,
    '44ddf13af50c5abe00f77e09dd741ab241a222708f56951afa4895b93dafd6ef',
  ),
  pin(
    'item-grs',
    'original item model archive',
    `${CLIENT_ROOT}/Resource/item.grs`,
    3512440,
    13271,
    'e3a10f43de5156b28f2842d254bb1f3689ffd96eab926f32d439179c5ebb177d',
  ),
  pin(
    'item-png-grs',
    'original item PNG texture archive',
    `${CLIENT_ROOT}/Resource/item_png.grs`,
    2950305,
    10996,
    '0667eb1ff85b12d36db6818cb33abf7f3bbc240b90f6e379e7f2c0c73b1fff4e',
  ),
  pin(
    'item-dds-grs',
    'original item DDS texture archive',
    `${CLIENT_ROOT}/Resource/item_dds.grs`,
    2124236,
    5263,
    '4aacdf30f9ec8da333d50f374d2405caf8ac1bf817e879a95337a2934fe14625',
  ),
  pin(
    'character-init-import',
    'imported character initialization archive',
    'gayax-web/imports/gayax-character-init.json',
    1292677,
    69278,
    '16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6',
  ),
  pin(
    'character-assets-import',
    'imported character model, texture and face manifest',
    'gayax-web/imports/gayax-character-assets.json',
    685267,
    23619,
    'c445bfc301018a80eca75b7e7effab1c7955aa365c37e3546c787ea8608cd6b8',
  ),
  pin(
    'appearance-assets-import',
    'imported appearance mesh and texture manifest',
    'gayax-web/imports/gayax-appearance-assets.json',
    358238,
    12867,
    '6c82c827bc1597417844a838ccd81368314b2079738ce87397a928244490b646',
  ),
  pin(
    'lookcode-presets-import',
    'imported inferred race/class lookcode preset archive',
    'gayax-web/imports/gayax-lookcode-presets.json',
    51529,
    2690,
    'c0f261a5e6abdd277a40e4c6c828217de5ed7c85cd15e9cca5fea04c0444129a',
  ),
  pin(
    'e111-contract',
    'frozen E111 login, character management and enter-zone contract',
    'gayax-web/output/reverse-e111-login-ui-mux/contract.json',
    85587,
    2885,
    'a1f382fa6b125bfa576234888e75d00277cfd66ff2873329496b676cc0b9f9fd',
  ),
  pin(
    'e111-evidence',
    'frozen E111 binary and deterministic evidence',
    'gayax-web/output/reverse-e111-login-ui-mux/evidence.json',
    470648,
    16913,
    '5b8b92309967e15597b23029c80439bc8f976477d3bf6b7616bab6d05cec7349',
  ),
  pin(
    'e111-residuals',
    'frozen E111 open residual ledger',
    'gayax-web/output/reverse-e111-login-ui-mux/residuals.json',
    17396,
    338,
    'ef25ac92871baba179fbfdfa04030950cad0026585bba8c9e6ab2ea416b2e746',
  ),
  pin(
    'e111-manifest',
    'frozen E111 output manifest',
    'gayax-web/output/reverse-e111-login-ui-mux/manifest.json',
    2416,
    75,
    '0a1e7854b6813a2ebc695b5c4e33b9738ab02ee84bf846513505ccf89fb8947b',
  ),
  pin(
    'e105-contract',
    'frozen E105 eye, face-page and material contract',
    'gayax-web/output/reverse-e105-eye-material/contract.json',
    21707,
    831,
    '7fa85fa7d64a27e8830260368592c331dbb006812aac01947a0e78cf17956601',
  ),
  pin(
    'e105-evidence',
    'frozen E105 NIF and face-page evidence',
    'gayax-web/output/reverse-e105-eye-material/evidence.json',
    2997574,
    108660,
    '1e21ab8de03d762d3159e3802b29c063b10a0bb7db54989c701d6aba408223d6',
  ),
  pin(
    'e105-residuals',
    'frozen E105 open residual ledger',
    'gayax-web/output/reverse-e105-eye-material/residuals.json',
    9300,
    207,
    'a10c606a592f348db35b2729a68e1412c3b7fe8a03792b8edbf4da3e11d9ae96',
  ),
  pin(
    'e105-manifest',
    'frozen E105 output manifest',
    'gayax-web/output/reverse-e105-eye-material/manifest.json',
    2458,
    84,
    '0d740048e3cf8066f2401fea7f49701c2e9ae3aabd170d9ea17319ff4e1476bd',
  ),
  pin(
    'e87-evidence',
    'frozen E87 accountd login and server-list evidence',
    'gayax-web/output/reverse-e87-account-ops/evidence.json',
    272156,
    9645,
    'a04186e55389ec8a03a52c90fa4da97bf617ead0c04b247b3d4c04830cc5279c',
  ),
  pin(
    'e87-schema',
    'frozen E87 evidence schema',
    'gayax-web/output/reverse-e87-account-ops/schema.json',
    8484,
    399,
    'e53d961f2af3ba42040d161009c2626cc9d5c4ff3ece9a0987dfa4cd85e1c291',
  ),
  pin(
    'w011b-browser-report',
    'historical W011B browser baseline and named open observations',
    'Gayax逆向知识库/06-分析轮次/2026-12-18-69-RF-W011B-登录3D大厅建删角三国新手村与Zone主地图浏览器验收.md',
    17970,
    206,
    'cfd87b78a9c490f0af8ba9d5efe32873bb17dd6ed1bb5491320be970a20210fa',
  ),
]);

export const CURRENT_SOURCE_PINS = Object.freeze([
  pin(
    'server-js',
    'current web HTTP, auth, lobby and ticket route source',
    'gayax-web/src/server.js',
    70842,
    2216,
    '6bcc59000e789daf0f6febb32e10416602d9bebc0bf22038a1712aafb6b251e7',
  ),
  pin(
    'db-js',
    'current web SQLite authentication, roster and ticket source',
    'gayax-web/src/db.js',
    51067,
    1613,
    '598c71b45ff4ebd8d9c8ee7026535d1f253b7a3b374dd4cbae34b619f58e0572',
  ),
  pin(
    'realtime-js',
    'current web WebSocket ticket redemption and travel source',
    'gayax-web/src/realtime.js',
    152520,
    4849,
    '1a5fe234a438ca81a0afe89756fdbf955b6c11e1bc6956111f006d6d2f38af0d',
  ),
  pin(
    'config-js',
    'current web static session, ticket and roster limits',
    'gayax-web/src/config.js',
    1125,
    37,
    '07f32dfb71afab9dc0c7c7448c0adfcfda3e317de8e9d7df982557389e49452a',
  ),
  pin(
    'travel-network-js',
    'current web starter-village and in-process travel mapping',
    'gayax-web/src/travel-network.js',
    43152,
    1307,
    '9b2b21fc7bf0f75d3579b6b33b4b3dab14dd066eb1ae688286af616c04074bd9',
  ),
  pin(
    'character-init-js',
    'current web character initialization resolver',
    'gayax-web/src/character-init.js',
    14589,
    449,
    'aa2a3de5ab56269e0ed3470f759ff7adf737eb94f7a5b8d8a7ebbe83dae3f353',
  ),
  pin(
    'character-init-format-js',
    'current web race, class, gender and create-location definitions',
    'gayax-web/src/character-init-format.js',
    22230,
    797,
    '1407443b554695f09e0562bae03390cf94c491c6d0848f09899424dfa6648525',
  ),
  pin(
    'character-assets-js',
    'current web character model and face asset accessor',
    'gayax-web/src/character-assets.js',
    4038,
    140,
    '68647478d218260cff16383ed0ad21a6ece1f8d99aa41394f476883042568490',
  ),
  pin(
    'character-appearance-js',
    'current web lobby character appearance derivation',
    'gayax-web/src/character-appearance.js',
    35153,
    980,
    '05e050cf6750e7285f23e00f13e981ade421a86056b611109919cb956a0e6675',
  ),
  pin(
    'appearance-js',
    'current web lookcode, color and attachment resolver',
    'gayax-web/src/appearance.js',
    76847,
    2456,
    'f762cf03a88ac9bd0dcccf44d5c102311f1bb24136afa62eed4a65422c972f95',
  ),
  pin(
    'lookcode-presets-js',
    'current web inferred base lookcode preset selector',
    'gayax-web/src/lookcode-presets.js',
    6342,
    212,
    'd2e43dc6f41be474379cefb5f532e824538402eb0ecb9fb476980df9d15a2cdc',
  ),
  pin(
    'game-app-js',
    'current web login, lobby, create/delete and enter-world client source',
    'gayax-web/public/game-app.js',
    299341,
    9140,
    '459d2ad1c670985f57322058e4a92f23de1ebe30c8d57b2d5df6beb0d9e7ff21',
  ),
  pin(
    'character-stage-js',
    'current web 3D lobby and preview stage source',
    'gayax-web/public/character-stage.js',
    45733,
    1561,
    '1ef9f234bcddfb4d7d4f5210f96c5331709a55606b53f3d648f00f33e6dafb0b',
  ),
  pin(
    'world-renderer-js',
    'current web player model and face texture renderer source',
    'gayax-web/public/world-renderer.js',
    597457,
    18905,
    '60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79',
  ),
  pin(
    'index-html',
    'current web login, lobby, create and delete shell markup',
    'gayax-web/public/index.html',
    38407,
    856,
    '84f82eb7c593327f91e09f98a72c90ebace66685f01285ab899e21f68c39f842',
  ),
]);

export const INPUT_PINS = Object.freeze([
  ...PRIMARY_INPUT_PINS,
  ...CURRENT_SOURCE_PINS,
]);

export function resolvePinnedPath(rootDirectory, relativePath) {
  requireCondition(
    typeof relativePath === 'string'
      && relativePath.length > 0
      && !path.isAbsolute(relativePath)
      && !/^[A-Za-z]:/u.test(relativePath),
    'unsafe-input-path',
    String(relativePath),
  );
  const resolvedRoot = path.resolve(rootDirectory);
  const resolvedPath = path.resolve(resolvedRoot, ...relativePath.split('/'));
  requireCondition(
    resolvedPath === resolvedRoot
      || resolvedPath.startsWith(`${resolvedRoot}${path.sep}`),
    'unsafe-input-path',
    resolvedPath,
  );
  return resolvedPath;
}

export function verifyPinnedFiles(pins, rootDirectory = REPO_ROOT) {
  return pins.map((inputPin) => {
    const resolvedPath = resolvePinnedPath(rootDirectory, inputPin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(resolvedPath);
    } catch (error) {
      throw new E189Error(
        'input-missing',
        `${inputPin.id}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const identity = {
      bytes: buffer.length,
      lines: lineCount(buffer.toString('utf8')),
      sha256: sha256(buffer),
    };
    const matched = (
      identity.bytes === inputPin.bytes
      && identity.lines === inputPin.lines
      && identity.sha256 === inputPin.sha256
    );
    if (!matched) {
      throw new E189Error(
        'input-pin-mismatch',
        `${inputPin.id}: expected=${JSON.stringify({
          bytes: inputPin.bytes,
          lines: inputPin.lines,
          sha256: inputPin.sha256,
        })} actual=${JSON.stringify(identity)}`,
      );
    }
    return {
      id: inputPin.id,
      role: inputPin.role,
      path: inputPin.path,
      ...identity,
      matched: true,
    };
  });
}

export function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const entries = INPUT_PINS.map((inputPin) => {
    const resolvedPath = resolvePinnedPath(rootDirectory, inputPin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(resolvedPath);
    } catch (error) {
      throw new E189Error(
        'input-missing',
        `${inputPin.id}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const identity = {
      bytes: buffer.length,
      lines: lineCount(buffer.toString('utf8')),
      sha256: sha256(buffer),
    };
    const matched = (
      identity.bytes === inputPin.bytes
      && identity.lines === inputPin.lines
      && identity.sha256 === inputPin.sha256
    );
    if (!matched) {
      throw new E189Error(
        'input-pin-mismatch',
        `${inputPin.id}: expected=${JSON.stringify({
          bytes: inputPin.bytes,
          lines: inputPin.lines,
          sha256: inputPin.sha256,
        })} actual=${JSON.stringify(identity)}`,
      );
    }
    return {
      pin: inputPin,
      resolvedPath,
      buffer,
      text: buffer.toString('utf8'),
      identity: {
        id: inputPin.id,
        role: inputPin.role,
        path: inputPin.path,
        ...identity,
        matched: true,
      },
    };
  });
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
}

export function parsePe32Image(buffer, label = 'client-pe32') {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length >= 0x40,
    'pe-truncated',
    `${label}: missing DOS header`,
  );
  requireCondition(
    buffer.subarray(0, 2).toString('latin1') === 'MZ',
    'pe-signature',
    `${label}: missing MZ`,
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset + 24 <= buffer.length
      && buffer.subarray(peOffset, peOffset + 4).toString('latin1') === 'PE\u0000\u0000',
    'pe-signature',
    `${label}: missing PE signature`,
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  requireCondition(
    optionalHeaderSize >= 96 && optionalOffset + optionalHeaderSize <= buffer.length,
    'pe-truncated',
    `${label}: optional header`,
  );
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionAlignment = buffer.readUInt32LE(optionalOffset + 32);
  const fileAlignment = buffer.readUInt32LE(optionalOffset + 36);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sizeOfHeaders = buffer.readUInt32LE(optionalOffset + 60);
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  requireCondition(
    sectionTableOffset + sectionCount * 40 <= buffer.length,
    'pe-truncated',
    `${label}: section table`,
  );
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const zero = rawName.indexOf(0);
    const name = rawName
      .subarray(0, zero === -1 ? rawName.length : zero)
      .toString('latin1');
    sections.push({
      index,
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
      characteristics: buffer.readUInt32LE(offset + 36),
    });
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalMagic,
    entryPointRva,
    entryPointVa: imageBase + entryPointRva,
    imageBase,
    sectionAlignment,
    fileAlignment,
    sizeOfImage,
    sizeOfHeaders,
    sections,
  };
}

export function mapVaToPeFile(parsed, virtualAddress, length = 1) {
  const rva = virtualAddress - parsed.imageBase;
  requireCondition(
    rva >= 0,
    'pe-va-out-of-range',
    `${hex32(virtualAddress)} below image base`,
  );
  const section = parsed.sections.find((candidate) => (
    rva >= candidate.virtualAddress
    && rva < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize)
  ));
  requireCondition(
    section,
    'pe-va-unmapped',
    `${hex32(virtualAddress)} not in a section`,
  );
  const delta = rva - section.virtualAddress;
  const fileOffset = section.rawOffset + delta;
  requireCondition(
    delta >= 0 && delta + length <= section.rawSize,
    'pe-raw-bounds',
    `${hex32(virtualAddress)} length=${length}`,
  );
  return { fileOffset, section };
}

const CLIENT_SPAN_SPECS = Object.freeze([
  Object.freeze({
    id: 'login-scheduler',
    role: 'reset UID, response call and 2000 ms retry scheduler',
    startVa: 0x00456f20,
    endVa: 0x00457122,
    fileOffset: 356128,
    bytes: 514,
    sha256: 'ae9152e85c0c75a20e09be6148fdd128d0bf7d5d2847a17dda2247ca0d16ad08',
  }),
  Object.freeze({
    id: 'login-response',
    role: '0x0033 response decode, result map, key copy and 30000 ms timer',
    startVa: 0x004573b0,
    endVa: 0x0045752e,
    fileOffset: 357296,
    bytes: 382,
    sha256: '7446b1a7ed440c113ccc84cf12c96311bb0f0728f07422d618dc2871094f83fb',
  }),
  Object.freeze({
    id: 'create-char-builder',
    role: '0x8341 96-byte create-character builder',
    startVa: 0x00440460,
    endVa: 0x00440603,
    fileOffset: 263264,
    bytes: 419,
    sha256: 'b21a0f0c30debff18e5b839a9c7be2c943e08a83936552d996f4da9394d83a52',
  }),
  Object.freeze({
    id: 'delete-char-builder',
    role: '0x8026 20-byte delete-character builder',
    startVa: 0x00440610,
    endVa: 0x0044066e,
    fileOffset: 263696,
    bytes: 94,
    sha256: '30c186be07c80f37c4ca06539d0071f7ad1148a561dea0c796fe588aa4faf4ff',
  }),
  Object.freeze({
    id: 'delete-char-response',
    role: '0x0039 response, resource 0x15 gate and five-slot compaction',
    startVa: 0x00442240,
    endVa: 0x00442366,
    fileOffset: 270912,
    bytes: 294,
    sha256: 'fe6ce671ae8d59524c8cabafde84aef939f460ca7a902cb51cc3914fa64446e7',
  }),
]);

const CLIENT_ANCHOR_SPECS = Object.freeze([
  ['scheduler-clear-uid', 'login-scheduler', 0x004570ba, 10, 'c705e4e6810000000000', 'clears global UID before response helper'],
  ['scheduler-call-response', 'login-scheduler', 0x004570ec, 5, 'e8bf020000', 'calls response helper 0x004573b0'],
  ['scheduler-retry-flag', 'login-scheduler', 0x00457104, 4, 'c6436401', 'sets object retry flag at +0x64'],
  ['scheduler-retry-ms', 'login-scheduler', 0x004570ff, 5, '68d0070000', 'sets retry delay 2000 ms'],
  ['scheduler-retry-settimer', 'login-scheduler', 0x00457111, 6, 'ff1578e56600', 'calls SetTimer through IAT 0x0066e578'],
  ['response-timer-id-10', 'login-response', 0x004573fd, 2, '6a0a', 'arms success timer identifier 10'],
  ['response-result-cmp12', 'login-response', 0x004573de, 3, '83ff0c', 'special-cases result 12'],
  ['response-success-ms', 'login-response', 0x004574f9, 5, '6830750000', 'sets success timer delay 30000 ms'],
  ['response-success-settimer', 'login-response', 0x00457501, 6, 'ff1578e56600', 'calls SetTimer after success'],
  ['response-key-generator', 'login-response', 0x0045750b, 5, 'e840510a00', 'calls key generator 0x004fc650'],
  ['response-key-destination', 'login-response', 0x00457518, 5, 'bfa4e68100', 'sets destination key global 0x0081e6a4'],
  ['response-key-count', 'login-response', 0x00457513, 5, 'b910000000', 'copies 16 dwords'],
  ['response-key-copy', 'login-response', 0x0045751d, 2, 'f3a5', 'rep movsd copies 64 bytes'],
  ['create-builder-magic-immediate', 'create-char-builder', 0x004405d2 + 5, 2, '8cb3', 'writes magic 0xb38c'],
  ['create-builder-declared-immediate', 'create-char-builder', 0x004405d9 + 5, 2, '5c00', 'declares length 0x005c'],
  ['create-builder-opcode-immediate', 'create-char-builder', 0x004405e0 + 5, 2, '4183', 'writes opcode 0x8341'],
  ['create-builder-wire-copy', 'create-char-builder', 0x004405ef, 2, '6a60', 'copies 96 wire bytes'],
  ['delete-builder-magic-immediate', 'delete-char-builder', 0x00440641 + 5, 2, '8cb3', 'writes magic 0xb38c'],
  ['delete-builder-declared-immediate', 'delete-char-builder', 0x00440648 + 5, 2, '1000', 'declares length 0x0010'],
  ['delete-builder-opcode-immediate', 'delete-char-builder', 0x0044064f + 5, 2, '2680', 'writes opcode 0x8026'],
  ['delete-builder-wire-copy', 'delete-char-builder', 0x0044065e, 2, '6a14', 'copies 20 wire bytes'],
  ['delete-response-result', 'delete-char-response', 0x0044224a, 3, '8b4810', 'reads result at packet+0x10'],
  ['delete-response-resource', 'delete-char-response', 0x0044225f, 2, '6a15', 'requests resource 0x15'],
  ['delete-response-resource-call', 'delete-char-response', 0x00442261, 5, 'e85a150800', 'calls resource gate 0x004c37c0'],
  ['delete-response-slot-limit', 'delete-char-response', 0x004422a7, 8, 'c744241405000000', 'scans five slots'],
  ['delete-response-charid', 'delete-char-response', 0x004422b6, 3, '3b500c', 'compares CharID at slot+0x0c'],
  ['delete-response-stride', 'delete-char-response', 0x004422ff, 6, '81c6dc000000', 'uses 220-byte slot stride'],
  ['delete-response-clear-tail', 'delete-char-response', 0x0044234b, 5, 'b937000000', 'clears 55 dwords / one tail slot'],
  ['delete-response-refresh', 'delete-char-response', 0x00442357, 5, 'e88437ffff', 'calls roster refresh 0x00435ae0'],
]);

export function analyzeClientBinary(buffer) {
  const pe = parsePe32Image(buffer, 'gayax.bin');
  const spanById = new Map();
  const spans = CLIENT_SPAN_SPECS.map((spec) => {
    const mappedStart = mapVaToPeFile(pe, spec.startVa, spec.bytes);
    const mappedEnd = mapVaToPeFile(pe, spec.endVa - 1, 1);
    requireCondition(
      mappedStart.fileOffset === spec.fileOffset
        && mappedEnd.fileOffset === spec.fileOffset + spec.bytes - 1,
      'client-span-mapping-mismatch',
      spec.id,
    );
    const bytes = buffer.subarray(mappedStart.fileOffset, mappedStart.fileOffset + spec.bytes);
    const digest = sha256(bytes);
    requireCondition(
      detailsMatchSpan(spec, digest),
      'client-span-hash-mismatch',
      `${spec.id}: ${digest}`,
    );
    const row = {
      id: spec.id,
      role: spec.role,
      startVa: hex32(spec.startVa),
      endVa: hex32(spec.endVa),
      fileOffset: spec.fileOffset,
      bytes: spec.bytes,
      section: mappedStart.section.name,
      sha256: digest,
      anchors: [],
    };
    spanById.set(spec.id, {
      spec,
      row,
      buffer: bytes,
    });
    return row;
  });
  const anchors = CLIENT_ANCHOR_SPECS.map(([id, spanId, va, bytes, expectedHex, meaning]) => {
    const span = spanById.get(spanId);
    requireCondition(span, 'client-anchor-span-missing', spanId);
    const mapped = mapVaToPeFile(pe, va, bytes);
    const actual = buffer.subarray(mapped.fileOffset, mapped.fileOffset + bytes);
    const actualHex = actual.toString('hex');
    requireCondition(
      actualHex === expectedHex,
      'client-anchor-mismatch',
      `${id}: expected=${expectedHex} actual=${actualHex}`,
    );
    const row = {
      id,
      spanId,
      virtualAddress: hex32(va),
      fileOffset: mapped.fileOffset,
      spanOffset: mapped.fileOffset - span.spec.fileOffset,
      bytes,
      hex: actualHex,
      sha256: sha256(actual),
      meaning,
    };
    span.row.anchors.push(row);
    return row;
  });
  return {
    identityMatched: (
      pe.machine === 0x014c
      && pe.optionalMagic === 0x010b
      && pe.imageBase === 0x00400000
      && pe.entryPointVa === 0x00595bd0
      && pe.sizeOfImage === 0x004d2000
      && pe.sectionCount === 5
    ),
    pe: {
      format: 'PE32',
      machine: 'IMAGE_FILE_MACHINE_I386',
      machineValue: pe.machine,
      machineHex: hex16(pe.machine),
      optionalMagic: 'PE32',
      optionalMagicValue: pe.optionalMagic,
      optionalMagicHex: hex16(pe.optionalMagic),
      peOffset: pe.peOffset,
      sectionCount: pe.sectionCount,
      sectionAlignment: pe.sectionAlignment,
      fileAlignment: pe.fileAlignment,
      imageBase: hex32(pe.imageBase),
      imageBaseValue: pe.imageBase,
      entryPointRva: hex32(pe.entryPointRva),
      entryPointRvaValue: pe.entryPointRva,
      entryPointVa: hex32(pe.entryPointVa),
      entryPointVaValue: pe.entryPointVa,
      sizeOfImage: hex32(pe.sizeOfImage),
      sizeOfImageValue: pe.sizeOfImage,
      sections: pe.sections.map((section) => ({
        index: section.index,
        name: section.name,
        virtualAddress: hex32(section.virtualAddress),
        virtualSize: section.virtualSize,
        rawOffset: section.rawOffset,
        rawSize: section.rawSize,
        characteristics: hex32(section.characteristics),
      })),
    },
    spans,
    anchors,
    anchorCount: anchors.length,
    spanCount: spans.length,
  };
}

function detailsMatchSpan(spec, digest) {
  return spec.sha256 === digest;
}

function parsePinnedJson(entry) {
  try {
    return JSON.parse(entry.text);
  } catch (error) {
    throw new E189Error(
      'pinned-json-invalid',
      `${entry.pin.id}: ${error?.message ?? String(error)}`,
    );
  }
}

export function verifyFrozenProtocolEvidence({ pinned }) {
  const e111Contract = parsePinnedJson(pinned.byId['e111-contract']);
  const e111Evidence = parsePinnedJson(pinned.byId['e111-evidence']);
  const e111Residuals = parsePinnedJson(pinned.byId['e111-residuals']);
  const e111Manifest = parsePinnedJson(pinned.byId['e111-manifest']);
  const e105Contract = parsePinnedJson(pinned.byId['e105-contract']);
  const e105Evidence = parsePinnedJson(pinned.byId['e105-evidence']);
  const e105Residuals = parsePinnedJson(pinned.byId['e105-residuals']);
  const e105Manifest = parsePinnedJson(pinned.byId['e105-manifest']);
  const e87Evidence = parsePinnedJson(pinned.byId['e87-evidence']);
  const e87Schema = parsePinnedJson(pinned.byId['e87-schema']);

  const clientLogin = e111Contract.clientLogin;
  const clientCharacterManagement = e111Contract.clientCharacterManagement;
  const serverCharacterManagement = e111Contract.serverCharacterManagement;
  const enterZone = e111Contract.enterZoneAndZoneInfo;
  const serverList = e87Evidence.serverList;
  const loginAndBan = e87Evidence.loginAndBan;

  const checks = [
    [
      'e111-manifest-schema',
      e111Manifest?.artifact === 'gayax-e111-login-ui-mux-manifest-v1'
        && e111Manifest?.evidenceId === 'E111'
        && e111Manifest?.expectedFiles?.length === 5,
    ],
    [
      'e111-round',
      e111Contract?.round?.evidenceId === 'E111'
        && e111Contract?.round?.index === 61
        && e111Contract?.round?.issue === '#58',
    ],
    [
      'e111-login-shape',
      clientLogin?.scheduler?.span?.start === '0x00456f20'
        && clientLogin?.scheduler?.span?.bytes === 514
        && clientLogin?.response?.span?.start === '0x004573b0'
        && clientLogin?.response?.span?.bytes === 382,
    ],
    [
      'e111-create-delete-shape',
      clientCharacterManagement?.createBuilder0x8341?.opcode === 0x8341
        && clientCharacterManagement?.createBuilder0x8341?.declaredLength === 0x5c
        && clientCharacterManagement?.createBuilder0x8341?.wireBytes === 96
        && clientCharacterManagement?.deleteBuilder0x8026?.opcode === 0x8026
        && clientCharacterManagement?.deleteBuilder0x8026?.declaredLength === 0x10
        && clientCharacterManagement?.deleteBuilder0x8026?.wireBytes === 20,
    ],
    [
      'e111-roster-shape',
      serverCharacterManagement?.roster?.slotLimit === 5
        && serverCharacterManagement?.roster?.slotStrideBytes === 220
        && serverCharacterManagement?.createFlow?.nameCopy?.totals?.mode0 === 48
        && serverCharacterManagement?.createFlow?.nameCopy?.totals?.mode1 === 58,
    ],
    [
      'e111-enter-shape',
      enterZone?.enterZoneResponse?.wireBytes === 76
        && enterZone?.enterZoneResponse?.declaredLength === 72
        && enterZone?.zoneInfo?.lookup?.status3Requested520 === 599
        && enterZone?.zoneInfo?.portMapping?.groupZoneFormula
          === 'floor(lookupZone / 100) * 100 + 99',
    ],
    [
      'e111-evidence-shape',
      e111Evidence?.evidenceId === 'E111'
        && e111Evidence?.binaryStructure?.client?.pe?.sectionCount === 5
        && e111Evidence?.byteAnchors?.client?.length === 30,
    ],
    [
      'e111-residuals-preserved',
      e111Residuals?.residuals?.length === 10
        && ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R10']
          .every((suffix) => e111Residuals.residuals.some(
            (row) => row.id === `E111-${suffix}`,
          )),
    ],
    [
      'e105-manifest-schema',
      e105Manifest?.artifact === 'gayax-e105-eye-material-manifest-v1'
        && e105Manifest?.evidenceId === 'E105'
        && e105Manifest?.expectedFiles?.length === 5,
    ],
    [
      'e105-round-and-residuals',
      e105Contract?.evidenceId === 'E105'
        && e105Contract?.round?.index === 55
        && e105Residuals?.residuals?.length === 12
        && e105Residuals.residuals.every((row) => /^E105-R\d{2}$/u.test(row.id)),
    ],
    [
      'e105-face-page',
      e105Contract?.facePageContract?.baseTextureId === 256
        && e105Contract?.facePageContract?.stride === 16
        && e105Contract?.facePageContract?.pageCount === 39
        && e105Contract?.facePageContract?.models?.length === 11
        && e105Contract?.eyeGeometryContract?.eyeNodeBlockInstances === 88
        && e105Contract?.eyeGeometryContract?.nifCount === 22,
    ],
    [
      'e105-evidence-shape',
      e105Evidence?.evidenceId === 'E105'
        && e105Evidence?.round?.index === 55,
    ],
    [
      'e87-shape',
      e87Evidence?.schema === 'gayax-e87-account-ops-contract-evidence-v1'
        && e87Schema?.$id === 'https://gayax.local/schemas/reverse-e87-account-ops-contract-evidence-v1.schema.json'
        && e87Evidence?.round === 35,
    ],
    [
      'e87-server-login-wire',
      serverList?.recordSizeBytes === 314
        && serverList?.cache?.seconds === 61
        && serverList?.endRecordLayout?.constantBytes === 498
        && serverList?.endRecordLayout?.constantSha256
          === '21fc3e6cc3e56576433899280540abf7ab2cb73945e0f67772d49ee2113c165a'
        && loginAndBan?.request?.opcode === '0x8022'
        && loginAndBan?.validateLogin?.opcode === '0x0033'
        && loginAndBan?.validateLogin?.declaredLength === '0x54'
        && loginAndBan?.validateLogin?.copiedBytes === '0x58'
        && loginAndBan?.readAccount?.isUsingGraceSeconds === 6,
    ],
  ];
  const failed = checks.filter(([, passed]) => !passed).map(([id]) => id);
  requireCondition(
    failed.length === 0,
    'frozen-evidence-mismatch',
    JSON.stringify(failed),
  );
  return {
    verified: true,
    checks: checks.map(([id, passed]) => ({ id, passed })),
    inputIds: [
      'e111-contract',
      'e111-evidence',
      'e111-residuals',
      'e111-manifest',
      'e105-contract',
      'e105-evidence',
      'e105-residuals',
      'e105-manifest',
      'e87-evidence',
      'e87-schema',
    ],
  };
}

const GRS_ARCHIVE_SPECS = Object.freeze([
  ['lang-936-grs', 'Lang/936.grs', '/lang/936', 8, 54068, 75, 396, 'e55e95c1083baa778ef009838e76cefe'],
  ['loginui-grs', 'Lang/936/loginui.grs', '/login_uiimage', 108, 20428690, 80, 4632, 'aab82f8d3cd356b5c860c7577183cc8a'],
  ['uidata-grs', 'Lang/936/uidata.grs', '/uidata', 108, 15911700, 73, 4469, 'c0df0bdaabe36d2d327788d13db5fbb6'],
  ['dats-grs', 'Lang/936/dats.grs', '/dats', 9, 22596376, 71, 412, 'c3146778d448b1ff2f48a854425028f0'],
  ['help-grs', 'Lang/936/help.grs', '/help', 26, 249706, 71, 1089, 'dd3f0262eb92b689c1a985ed7c083d91'],
  ['newhelp-grs', 'Lang/936/newhelp.grs', '/newhelp', 43, 5308456, 74, 1644, 'efa0f06135a21f525c2589e3a9fab924'],
  ['player-hq-grs', 'Character/player_hq.grs', '/model/player', 11, 8198286, 79, 501, '964c0dd1a886f99a44b0c7d7d54d761b'],
  ['player-mq-grs', 'Character/player_mq.grs', '/model/player', 11, 7493561, 79, 501, 'b31e870dc80f98d0d01cc74b06578eef'],
  ['textures-png-grs', 'textures_png.grs', '/textures/character', 169, 11103516, 85, 6354, '0782682013629c68f30113baf6e781e2'],
  ['textures-dds-grs', 'textures_dds.grs', '/textures/character', 173, 21364968, 85, 6502, 'e23b7b1c9678ab3b9ee663ff38bb112e'],
  ['item-grs', 'item.grs', '/model/item', 325, 3500370, 77, 12070, '3125d115c74777331fcf7a864fb85fe2'],
  ['item-png-grs', 'item_png.grs', '/textures/item', 49, 2948261, 80, 2044, '37cebb940c0b53e0dfa3bae3073274a7'],
  ['item-dds-grs', 'item_dds.grs', '/textures/item', 49, 2122192, 80, 2044, '801313d431dd6dc2971b17debe0be596'],
]);

const LOGIN_UI_VECTOR_SPECS = Object.freeze([
  Object.freeze({
    name: '/server_list.bmp',
    bytes: 444456,
    sha256: '255f116e4f0f9ff58c57219ab1bd78cc06d0c6084ace7d6c90759f2f3ed2b21c',
    kind: 'bmp',
    width: 366,
    height: 404,
  }),
  Object.freeze({
    name: '/login.bmp',
    bytes: 308408,
    sha256: '0557095aaffa669b7b5341d6b57853548629546c921192d4b9586c1791f2c7bf',
    kind: 'bmp',
    width: 352,
    height: 292,
  }),
  Object.freeze({
    name: '/makewindow.png',
    bytes: 1107744,
    sha256: '686307ece696afa91d7b16511c3a15cd3943e0f44cde208b4b0f9c99324ba230',
    kind: 'png',
    width: 1024,
    height: 768,
  }),
  Object.freeze({
    name: '/select.png',
    bytes: 907920,
    sha256: 'aacde9e350754f2732cbc8d5d3c3c24089b551738a8917233d4568186bc20756',
    kind: 'png',
    width: 1024,
    height: 768,
  }),
  Object.freeze({
    name: '/startzone.png',
    bytes: 1089967,
    sha256: '203220229e0aa9337f88ebaba4272b4be1373d05fda52d1c368a04b9d4803d9e',
    kind: 'png',
    width: 1024,
    height: 768,
  }),
  Object.freeze({
    name: '/enterui.NIF',
    bytes: 7682486,
    sha256: '55e08391cf28b6955b23d2617ce492ba80bff15cab45e7482e8f3deb85f4ab67',
    kind: 'nif',
    width: null,
    height: null,
  }),
  Object.freeze({
    name: '/make_center.NIF',
    bytes: 61614,
    sha256: 'd9b1bfcbceb73351aac69b5a79263137fc9483718161d3516b264eaaeba2b23b',
    kind: 'nif',
    width: null,
    height: null,
  }),
]);

function imageDimensions(kind, buffer) {
  if (kind === 'bmp') {
    requireCondition(
      buffer.length >= 26 && buffer.subarray(0, 2).toString('latin1') === 'BM',
      'grs-image-invalid',
      'BMP header',
    );
    return {
      width: buffer.readInt32LE(18),
      height: Math.abs(buffer.readInt32LE(22)),
    };
  }
  if (kind === 'png') {
    requireCondition(
      buffer.length >= 24
        && buffer.subarray(0, 8).equals(
          Buffer.from('89504e470d0a1a0a', 'hex'),
        ),
      'grs-image-invalid',
      'PNG header',
    );
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  return null;
}

export function buildGrsRecomputation({ pinned }) {
  const keyStream = createKeyStream();
  const archives = [];
  const decodedByName = new Map();
  let totalEntries = 0;
  let totalDecodedBytes = 0;
  let totalMd5Matched = 0;

  for (const [
    pinId,
    relativeArchivePath,
    expectedRoot,
    expectedEntries,
    expectedDataLength,
    expectedDirectoryOffset,
    expectedDataOffset,
    expectedRootHashHex,
  ] of GRS_ARCHIVE_SPECS) {
    const entry = pinned.byId[pinId];
    requireCondition(entry, 'grs-pin-missing', pinId);
    const buffer = entry.buffer;
    const index = readGrsIndex(buffer);
    const identityOk = (
      index.root === expectedRoot
        && index.entries.length === expectedEntries
        && index.dataLength === expectedDataLength
        && index.directoryOffset === expectedDirectoryOffset
        && index.dataOffset === expectedDataOffset
        && index.rootHash.toString('hex') === expectedRootHashHex
    );
    requireCondition(
      identityOk,
      'grs-layout-mismatch',
      `${pinId}: root=${index.root} entries=${index.entries.length} data=${index.dataLength} dir=${index.directoryOffset} dataOff=${index.dataOffset} hash=${index.rootHash.toString('hex')}`,
    );
    let archiveDecodedBytes = 0;
    let archiveMd5Matched = 0;
    const decodedEntries = [];
    for (const resourceEntry of index.entries) {
      const decoded = decodeGrsResource(
        buffer,
        index,
        resourceEntry,
        keyStream,
      );
      const actualMd5 = md5(decoded);
      const expectedMd5 = resourceEntry.hash.toString('hex');
      const matched = actualMd5 === expectedMd5;
      archiveDecodedBytes += decoded.length;
      if (matched) archiveMd5Matched += 1;
      decodedEntries.push({
        name: resourceEntry.name,
        bytes: decoded.length,
        md5: actualMd5,
        storedMd5: expectedMd5,
        md5Matched: matched,
        buffer: decoded,
      });
    }
    requireCondition(
      archiveMd5Matched === index.entries.length,
      'grs-md5-mismatch',
      `${pinId}: ${archiveMd5Matched}/${index.entries.length}`,
    );
    const archive = {
      pinId,
      path: `${CLIENT_ROOT}/Resource/${relativeArchivePath}`,
      root: index.root,
      rootHash: index.rootHash.toString('hex'),
      version: index.version,
      dataLength: index.dataLength,
      directoryOffset: index.directoryOffset,
      dataOffset: index.dataOffset,
      entryCount: index.entries.length,
      decodedBytes: archiveDecodedBytes,
      md5Matched: archiveMd5Matched,
      allMd5Matched: archiveMd5Matched === index.entries.length,
    };
    archives.push(archive);
    decodedByName.set(pinId, decodedEntries);
    totalEntries += index.entries.length;
    totalDecodedBytes += archiveDecodedBytes;
    totalMd5Matched += archiveMd5Matched;
  }

  const loginUiEntries = decodedByName.get('loginui-grs');
  const loginUiByName = new Map(
    loginUiEntries.map((entry) => [entry.name.toLowerCase(), entry]),
  );
  const loginUiVectors = LOGIN_UI_VECTOR_SPECS.map((spec) => {
    const found = loginUiByName.get(spec.name.toLowerCase());
    requireCondition(found, 'loginui-vector-missing', spec.name);
    const digest = sha256(found.buffer);
    const dimensions = imageDimensions(spec.kind, found.buffer);
    requireCondition(
      found.bytes === spec.bytes
        && digest === spec.sha256
        && found.name === spec.name
        && (dimensions === null || (
          dimensions.width === spec.width && dimensions.height === spec.height
        )),
      'loginui-vector-mismatch',
      `${spec.name}: bytes=${found.bytes} sha=${digest} dims=${JSON.stringify(dimensions)}`,
    );
    return {
      name: spec.name,
      kind: spec.kind,
      bytes: found.bytes,
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
      sha256: digest,
      md5: found.md5,
      entryMd5Matched: found.md5Matched,
    };
  });

  return {
    archives,
    decodedByName,
    loginUiVectors,
    totals: {
      archiveCount: archives.length,
      entryCount: totalEntries,
      decodedBytes: totalDecodedBytes,
      md5Matched: totalMd5Matched,
      allMd5Matched: totalEntries === totalMd5Matched,
      loginUiVectorCount: loginUiVectors.length,
    },
  };
}

const MAGIC_BYTES = Buffer.from('8cb3', 'hex');

const LOGIN_UI_RESULT_MAP = Object.freeze({
  1: 12,
  2: 40,
  3: 40,
  4: 40,
  5: 12,
  6: 39,
  7: 40,
  8: 40,
  9: 12,
  10: 12,
  11: 50,
  13: 40,
});

const CREATE_MODELS = Object.freeze({
  asciiInvalid: Object.freeze({
    result: 2,
    initialized: false,
    asciiNameBytesCopied: 0,
    alternateNameBytesCopied: 0,
    totalNameBytesCopied: 0,
  }),
  unicodeStrictOne: Object.freeze({
    result: 2,
    initialized: false,
    asciiNameBytesCopied: 0,
    alternateNameBytesCopied: 0,
    totalNameBytesCopied: 0,
  }),
  unicodeOtherNonzeroAdmitted: Object.freeze({
    result: 0,
    initialized: true,
    asciiNameBytesCopied: 24,
    alternateNameBytesCopied: 34,
    totalNameBytesCopied: 58,
    saved: true,
  }),
  duplicate: Object.freeze({
    result: 1,
    initialized: false,
    asciiNameBytesCopied: 0,
    alternateNameBytesCopied: 0,
    totalNameBytesCopied: 0,
  }),
  baseStatusFailure: Object.freeze({
    result: 4,
    initialized: true,
    asciiNameBytesCopied: 24,
    alternateNameBytesCopied: 24,
    totalNameBytesCopied: 48,
    saved: false,
  }),
  successAscii: Object.freeze({
    result: 0,
    initialized: true,
    asciiNameBytesCopied: 24,
    alternateNameBytesCopied: 24,
    totalNameBytesCopied: 48,
    saved: true,
  }),
  successUnicode: Object.freeze({
    result: 0,
    initialized: true,
    asciiNameBytesCopied: 24,
    alternateNameBytesCopied: 34,
    totalNameBytesCopied: 58,
    saved: true,
  }),
});

const DELETION_MODELS = Object.freeze({
  failure: Object.freeze({
    responseResult: 3,
    responseBeforeGuildForward: true,
    guildForwarded: false,
    guildForwardBytes: 0,
  }),
  successNoGuild: Object.freeze({
    responseResult: 0,
    responseBeforeGuildForward: true,
    guildForwarded: false,
    guildForwardBytes: 0,
  }),
  successGuild: Object.freeze({
    responseResult: 0,
    responseBeforeGuildForward: true,
    guildForwarded: true,
    guildForwardBytes: 20,
  }),
});

const ZONE_INFO_MODELS = Object.freeze({
  status3Normal: Object.freeze({
    status: 3,
    requestedZone: 399,
    lookupZone: 399,
    groupMapped: false,
    mappedZone: 399,
    outputPort: 399,
  }),
  status3Requested520: Object.freeze({
    status: 3,
    requestedZone: 520,
    lookupZone: 599,
    groupMapped: false,
    mappedZone: 599,
    outputPort: 599,
  }),
  status1Requested520: Object.freeze({
    status: 1,
    requestedZone: 520,
    lookupZone: 520,
    groupMapped: false,
    mappedZone: 520,
    outputPort: 520,
  }),
  groupMapped410: Object.freeze({
    status: 3,
    requestedZone: 410,
    lookupZone: 410,
    groupMapped: true,
    mappedZone: 499,
    outputPort: 499,
  }),
  groupMappedTypeZero: Object.freeze({
    status: 3,
    requestedZone: 123,
    lookupZone: 123,
    zoneType: 0,
    groupMapped: true,
    mappedZone: 199,
    outputPort: 201,
  }),
});

export const PROTOCOL_BOUNDARY_GAPS = Object.freeze([
  Object.freeze({
    id: 'E189-G01',
    area: 'login-response-block-label',
    detail:
      'E111 labels packet+0x08 64B as certificationKey copied on success; E87 labels the same response region username. Both agree on offset, width and total 88B buffer, but semantic ownership remains runtime-unobserved.',
    residualId: 'E189-R01',
  }),
  Object.freeze({
    id: 'E189-G02',
    area: 'create-delete-unobserved-bytes',
    detail:
      'Create/delete builders do not statically write header timecode bytes +0x06..+0x07; delete trailing bytes +0x12/+0x13 semantics, create +0x54..+0x5b overlap with mode-1 34B Unicode read, and real capture bytes remain open.',
    residualId: 'E189-R03',
  }),
  Object.freeze({
    id: 'E189-G03',
    area: 'roster-language-offset-collision',
    detail:
      'E111 delete-response code compares a CharID at slot+0x0c while the roster language branch describes a u16 tag at slot+0x0c. Without a live roster/delete capture, the shared byte layout cannot be resolved from frozen text alone.',
    residualId: 'E189-R05',
  }),
  Object.freeze({
    id: 'E189-G04',
    area: 'server-list-framing-gap',
    detail:
      'E87 still carries RR01U06-E87-R01: constructor logical buffers are known, while live wire framing/queue prefix boundary remains unobserved.',
    residualId: 'E189-R02',
  }),
  Object.freeze({
    id: 'E189-G05',
    area: 'delete-resource-ui-refresh',
    detail:
      'Resource 0x15 is an early-return gate before five-slot compaction; missing-resource conditions and actual UI rebuild at 0x00435ae0 were not observed.',
    residualId: 'E189-R03',
  }),
]);

function writeWireHeader(buffer, { declaredLength, opcode, timecode = 0 }) {
  MAGIC_BYTES.copy(buffer, 0);
  buffer.writeUInt16LE(declaredLength, 2);
  buffer.writeUInt16LE(opcode, 4);
  buffer.writeUInt16LE(timecode, 6);
  return buffer;
}

function copyFixedCString(buffer, offset, width, text) {
  const data = Buffer.from(text, 'utf8');
  data.copy(buffer, offset, 0, Math.min(data.length, width));
  const end = data.length < width ? data.length : width - 1;
  if (end >= 0 && end < width) buffer[offset + end] = 0;
}

function copyFixedUtf16Le(buffer, offset, width, text) {
  const data = Buffer.from(text, 'utf16le');
  data.copy(buffer, offset, 0, Math.min(data.length, width - 2));
  const end = data.length < width - 2 ? data.length : width - 2;
  if (end >= 0 && end + 1 < width) {
    buffer[offset + end] = 0;
    buffer[offset + end + 1] = 0;
  }
}

export function buildLoginValidationVector({
  username = 'alice',
  uid = 0x12345678,
  result = 0,
  tail = [1, 2, 3, 4, 5, 6, 7],
} = {}) {
  const buffer = Buffer.alloc(88);
  writeWireHeader(buffer, { declaredLength: 0x54, opcode: 0x0033, timecode: 0x55aa });
  copyFixedCString(buffer, 8, 64, username);
  buffer.writeUInt32LE(uid, 0x48);
  buffer.writeUInt32LE(result, 0x4c);
  for (let index = 0; index < 7; index += 1) {
    buffer[0x50 + index] = Number(tail[index] ?? 0) & 0xff;
  }
  return buffer;
}

export function buildCreateCharacterVector({
  uid = 0x12345678,
  name = 'alice',
  unicodeName = '测试',
  locationId = 1,
  language = 936,
} = {}) {
  const buffer = Buffer.alloc(96);
  writeWireHeader(buffer, { declaredLength: 0x5c, opcode: 0x8341, timecode: 0 });
  buffer.writeUInt32LE(uid, 0x08);
  buffer[0x0c] = 0x11;
  buffer.writeUInt16LE(0x2233, 0x0e);
  buffer.writeUInt16LE(0x4455, 0x10);
  buffer.writeUInt16LE(locationId, 0x12);
  buffer.writeUInt16LE(0x6677, 0x14);
  buffer[0x16] = 0x88;
  buffer[0x17] = 0x99;
  Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9]).copy(buffer, 0x18);
  copyFixedCString(buffer, 0x21, 24, name);
  copyFixedUtf16Le(buffer, 0x39, 34, unicodeName);
  Buffer.from([0xa0, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7])
    .copy(buffer, 0x54);
  buffer.writeUInt32LE(language, 0x5c);
  return buffer;
}

export function buildDeleteCharacterVector({
  uid = 0x12345678,
  charId = 3,
  guildFlag = 1,
  trailingBytes = [0x02, 0x03],
} = {}) {
  const buffer = Buffer.alloc(20);
  writeWireHeader(buffer, { declaredLength: 0x10, opcode: 0x8026, timecode: 0 });
  buffer.writeUInt32LE(uid, 0x08);
  buffer.writeUInt32LE(charId, 0x0c);
  buffer.writeUInt16LE(guildFlag, 0x10);
  buffer[0x12] = Number(trailingBytes[0] ?? 0) & 0xff;
  buffer[0x13] = Number(trailingBytes[1] ?? 0) & 0xff;
  return buffer;
}

export function buildServerResponseHeaderVector({
  symbol,
  opcode,
  declaredLength,
  wireBytes,
  timecode = 0,
}) {
  requireCondition(
    wireBytes === declaredLength + 4,
    'protocol-vector-length-mismatch',
    `${symbol}: wire=${wireBytes} declared=${declaredLength}`,
  );
  const buffer = Buffer.alloc(wireBytes);
  writeWireHeader(buffer, { declaredLength, opcode, timecode });
  return {
    symbol,
    opcode: hex16(opcode),
    declaredLength,
    wireBytes,
    timecode: hex16(timecode),
    timecodeSynthetic: true,
    headerHex: buffer.subarray(0, 8).toString('hex'),
    zeroBodySha256: sha256(buffer),
    zeroBodyBytes: buffer.length,
  };
}

export function modelLoginResponse({ result, uid = 0x12345678 }) {
  if (result === 0) {
    if (uid === 0) {
      return {
        result,
        uid,
        kind: 'retry',
        uiCode: null,
        returnedValue: 0,
        timerId: 11,
        timerMs: 2000,
        keyOverwrite: false,
        resourceIds: [],
      };
    }
    return {
      result,
      uid,
      kind: 'success',
      uiCode: null,
      returnedValue: uid,
      timerId: 10,
      timerMs: 30000,
      keyOverwrite: true,
      keyCopyBytes: 64,
      resourceIds: [],
    };
  }
  if (result === 12) {
    return {
      result,
      uid,
      kind: 'resource-message',
      uiCode: 1003,
      returnedValue: 0,
      timerId: 11,
      timerMs: 2000,
      keyOverwrite: false,
      resourceIds: [10, 56],
      postMessage: { message: 273, wParam: 1003, lParam: 0 },
    };
  }
  const uiCode = LOGIN_UI_RESULT_MAP[result] ?? null;
  return {
    result,
    uid,
    kind: uiCode === null ? 'unmapped' : 'error',
    uiCode,
    returnedValue: 0,
    timerId: 11,
    timerMs: 2000,
    keyOverwrite: false,
    resourceIds: [],
  };
}

function nextRosterSlots(charIds) {
  return Array.from({ length: 5 }, (_, index) => (
    charIds[index] === undefined || charIds[index] === null
      ? null
      : { charId: charIds[index] }
  ));
}

function compactRosterAfterDelete(slotIds, charId) {
  const slots = nextRosterSlots(slotIds);
  const index = slots.findIndex((slot) => slot?.charId === charId);
  if (index < 0) return slots;
  slots.splice(index, 1);
  slots.push(null);
  return slots;
}

export function modelDeleteResponse({
  result,
  resourcePresent,
  slotIds = [1, 2, 3, 4, 5],
  charId = 2,
}) {
  const initialSlots = nextRosterSlots(slotIds);
  if (result !== 0) {
    return {
      modified: false,
      slots: initialSlots,
      refreshed: false,
      reason: 'nonzero-result',
    };
  }
  if (!resourcePresent) {
    return {
      modified: false,
      slots: initialSlots,
      refreshed: false,
      reason: 'resource-0x15-missing',
    };
  }
  return {
    modified: true,
    slots: compactRosterAfterDelete(slotIds, charId),
    refreshed: true,
    reason: 'compacted-and-refreshed',
  };
}

export function modelDeleteServerFlow({
  markResult,
  guildFlag,
}) {
  const success = markResult === 1;
  return {
    responseResult: success ? 0 : 3,
    responseBeforeGuildForward: true,
    guildForwarded: Boolean(success && guildFlag !== 0),
    guildForwardBytes: success && guildFlag !== 0 ? 20 : 0,
  };
}

export function modelRosterNameBranch({
  requestLanguageTag,
  slotLanguageTag,
  asciiName = 'AAAAAAAAAAAAAAAAAAAAAAAA',
  unicodeName = 'UUUUUUUUUUUUUUUUU',
}) {
  const usesAscii = slotLanguageTag === requestLanguageTag;
  return {
    usesAscii,
    nameBytesCopied: usesAscii ? 24 : 34,
    outputLanguageTag: usesAscii ? 0 : slotLanguageTag,
    selectedName: usesAscii ? asciiName : unicodeName,
  };
}

function modelZoneInfo({
  status,
  requestedZone,
  zoneType = null,
  forcedLookup = null,
  portOffset = 0,
}) {
  const lookupZone = forcedLookup ?? requestedZone;
  const groupMapped = lookupZone === 410 || zoneType === 0;
  const mappedZone = groupMapped
    ? Math.floor(lookupZone / 100) * 100 + 99
    : lookupZone;
  const outputPort = (mappedZone + portOffset) & 0xffff;
  return {
    status,
    requestedZone,
    lookupZone,
    ...(zoneType === null ? {} : { zoneType }),
    groupMapped,
    mappedZone,
    outputPort,
  };
}

export function buildProtocolVectors({
  e111Contract,
  e87Evidence,
}) {
  const loginPacket = buildLoginValidationVector();
  const loginModels = [
    ...Array.from({ length: 14 }, (_, result) => modelLoginResponse({ result })),
    modelLoginResponse({ result: 0, uid: 0 }),
  ];
  const createPacket = buildCreateCharacterVector();
  const deletePacket = buildDeleteCharacterVector();
  const deleteResponse = buildServerResponseHeaderVector({
    symbol: 'DoDeleteChar',
    opcode: 0x0039,
    declaredLength: 16,
    wireBytes: 20,
  });
  const responseVectors = [
    ['DoCreateChar', 0x0038, 16, 20],
    ['DoDeleteChar', 0x0039, 16, 20],
    ['DoCharList2', 0x00fa, 216, 220],
    ['DoEndOfCharList', 0x0037, 12, 16],
    ['DoErrCharList', 0x003b, 12, 16],
    ['DoZoneInfo', 0x003a, 12, 16],
    ['DoEnterZone', 0x0004, 72, 76],
    ['DoValidCharacterName', 0xa015, 12, 16],
    ['GDoUpDeleteCharGuildMember', 0xa045, 16, 20],
    ['GDoUpEnterZone', 0xa003, 88, 92],
  ].map(([symbol, opcode, declaredLength, wireBytes]) => (
    buildServerResponseHeaderVector({
      symbol,
      opcode,
      declaredLength,
      wireBytes,
    })
  ));
  const loginFrozen = e111Contract.clientLogin.response;
  const e87Request = e87Evidence.loginAndBan.validateLogin;
  const e87FrozenPacket = buildLoginValidationVector({
    username: e87Request.fixture.usernameLatin1,
    uid: 0x12345678,
    result: e87Request.fixture.resultCode,
    tail: e87Request.fixture.tail7Hex
      .match(/../gu)
      .map((byte) => Number.parseInt(byte, 16)),
  });

  return {
    syntheticStaticModel: true,
    runtimeCapture: false,
    timecodePolicy:
      'Client/response vectors use zero unless a frozen synthetic hex explicitly supplies 0x55aa; zero marks an unmodelled field, never a live capture.',
    login: {
      packet: {
        bytes: loginPacket.length,
        headerHex: loginPacket.subarray(0, 8).toString('hex'),
        uidOffset: 0x48,
        resultOffset: 0x4c,
        tailOffset: 0x50,
        tailBytes: 7,
        usernameLatin1: e87Request.fixture.usernameLatin1,
        uid: hex32(loginPacket.readUInt32LE(0x48)),
        result: loginPacket.readUInt32LE(0x4c),
        sha256: sha256(loginPacket),
        matchesFrozenE87FixtureWindow: (
          e87FrozenPacket.subarray(0, 16).equals(loginPacket.subarray(0, 16))
          && e87FrozenPacket.subarray(0x48).equals(loginPacket.subarray(0x48))
        ),
        fieldLabelConflict: {
          e111Label: 'certificationKey',
          e87Label: 'username',
          bytes: 64,
          offset: '0x08',
          resolutionStatus: 'open-static-label-conflict',
        },
      },
      stateModels: loginModels,
      scheduler: {
        clearUidGlobalBeforeCall: e111Contract.clientLogin.scheduler.uidGlobal,
        retryTimerId: e111Contract.clientLogin.scheduler.retryTimerId,
        retryTimerMs: e111Contract.clientLogin.scheduler.retryTimerMs,
        successTimerId: loginFrozen.successBranch.timerId,
        successTimerMs: loginFrozen.successBranch.timerMs,
        keyCopyDwords: loginFrozen.successBranch.keyCopyDwords,
        keyCopyBytes: loginFrozen.successBranch.keyCopyBytes,
      },
    },
    create: {
      packet: {
        bytes: createPacket.length,
        declaredLength: createPacket.readUInt16LE(2),
        opcode: hex16(createPacket.readUInt16LE(4)),
        timecode: hex16(createPacket.readUInt16LE(6)),
        timecodeSynthetic: true,
        uid: hex32(createPacket.readUInt32LE(8)),
        locationId: createPacket.readUInt16LE(0x12),
        asciiNameOffset: 0x21,
        asciiNameBytes: 24,
        unicodeNameOffset: 0x39,
        unicodeNameReadBytes: 34,
        rawAt54To5bOffset: 0x54,
        rawAt54To5bBytes: 8,
        languageDwordOffset: 0x5c,
        languageDword: createPacket.readUInt32LE(0x5c),
        sha256: sha256(createPacket),
        overlapNote:
          'Synthetic raw bytes at 0x54..0x5b occupy the tail of the apparent mode-1 34B read window; the active UTF-16LE name terminates before 0x54 and live semantics remain open.',
      },
      models: JSON.parse(JSON.stringify(CREATE_MODELS)),
    },
    delete: {
      packet: {
        bytes: deletePacket.length,
        declaredLength: deletePacket.readUInt16LE(2),
        opcode: hex16(deletePacket.readUInt16LE(4)),
        timecode: hex16(deletePacket.readUInt16LE(6)),
        timecodeSynthetic: true,
        uid: hex32(deletePacket.readUInt32LE(8)),
        charId: deletePacket.readUInt32LE(0x0c),
        guildFlag: deletePacket.readUInt16LE(0x10),
        trailingBytes: [deletePacket[0x12], deletePacket[0x13]],
        sha256: sha256(deletePacket),
      },
      serverModels: JSON.parse(JSON.stringify(DELETION_MODELS)),
      clientResponse: {
        ...deleteResponse,
        resultOffset: 'packet+0x10',
        resourceGate: 0x15,
        slotLimit: 5,
        slotStrideBytes: 220,
        charIdOffset: 12,
        middleDeleteModel: modelDeleteResponse({
          result: 0,
          resourcePresent: true,
          slotIds: [1, 2, 3, 4, 5],
          charId: 2,
        }),
        resourceMissingModel: modelDeleteResponse({
          result: 0,
          resourcePresent: false,
          slotIds: [1, 2, 3],
          charId: 2,
        }),
        nonzeroResultModel: modelDeleteResponse({
          result: 3,
          resourcePresent: true,
          slotIds: [1, 2],
          charId: 2,
        }),
      },
    },
    roster: {
      serverSlotLimit: e111Contract.serverCharacterManagement.roster.slotLimit,
      serverSlotStrideBytes:
        e111Contract.serverCharacterManagement.roster.slotStrideBytes,
      deleteTimeFilterZero: true,
      lookcodeCount: 32,
      charList2OnlyIndexGreaterThan31: true,
      asciiBranch: modelRosterNameBranch({
        requestLanguageTag: 0,
        slotLanguageTag: 0,
      }),
      unicodeBranch: modelRosterNameBranch({
        requestLanguageTag: 0,
        slotLanguageTag: 7,
      }),
      frozenBranchesMatch: (
        sameJson(
          modelRosterNameBranch({ requestLanguageTag: 0, slotLanguageTag: 0 }),
          e111Contract.serverCharacterManagement.roster.model.asciiBranch,
        )
        && sameJson(
          modelRosterNameBranch({ requestLanguageTag: 0, slotLanguageTag: 7 }),
          e111Contract.serverCharacterManagement.roster.model.unicodeBranch,
        )
      ),
      offsetConflict: 'slot+0x0c is CharID in delete-response and a u16 language tag in roster prose',
    },
    channelAndAccount: {
      serverList: {
        requestOpcode: '0x8023',
        handler: e87Evidence.serverList.queryHandler.requestHandler,
        oldHandlerDispatched: false,
        recordSizeBytes: e87Evidence.serverList.recordSizeBytes,
        cacheSeconds: e87Evidence.serverList.cache.seconds,
        uidGate: e87Evidence.serverList.uidGate.rule,
        endOpcode: e87Evidence.serverList.endRecordLayout.opcode,
        endConstantBytes: e87Evidence.serverList.endRecordLayout.constantBytes,
        endConstantSha256:
          e87Evidence.serverList.endRecordLayout.constantSha256,
        fallbackServerId:
          e87Evidence.serverList.endRecordLayout.serverIdFallbackWhenSessionZero,
        responseFrames: e87Evidence.serverList.responseFrames.map((frame) => ({
          id: frame.id,
          opcode: frame.opcode,
          declaredLength: frame.declaredLength,
          copiedBytes: frame.copiedBytes,
          copiedMinusDeclaredBytes: frame.copiedMinusDeclaredBytes,
          headerHexWithTimecode55aa: frame.headerHexWithTimecode55aa,
        })),
      },
      accountLogin: {
        requestOpcode: e87Evidence.loginAndBan.request.opcode,
        validateOpcode: e87Evidence.loginAndBan.validateLogin.opcode,
        declaredLength: e87Evidence.loginAndBan.validateLogin.declaredLength,
        copiedBytes: e87Evidence.loginAndBan.validateLogin.copiedBytes,
        totalZeroedBytes:
          e87Evidence.loginAndBan.validateLogin.bufferLayout.totalZeroedBytes,
        isUsingGraceSeconds: e87Evidence.loginAndBan.readAccount.isUsingGraceSeconds,
        codes: e87Evidence.loginAndBan.loginCodes,
        successActionOrder: e87Evidence.loginAndBan.successActionOrder,
        certification: e87Evidence.loginAndBan.certification,
      },
    },
    enterWorld: {
      responseVectors,
      enterWire: {
        opcode: '0x0004',
        wireBytes: 76,
        declaredLength: 72,
        zeroedBytes: 76,
      },
      upstreamWire: {
        opcode: '0xa003',
        wireBytes: 92,
        declaredLength: 88,
      },
      resultCodes:
        e111Contract.enterZoneAndZoneInfo.enterZone.resultCodes,
      ownershipOrder:
        e111Contract.enterZoneAndZoneInfo.enterZone.ownershipOrder,
      models: {
        status3Normal: modelZoneInfo({
          status: 3,
          requestedZone: 399,
        }),
        status3Requested520: modelZoneInfo({
          status: 3,
          requestedZone: 520,
          forcedLookup: 599,
        }),
        status1Requested520: modelZoneInfo({
          status: 1,
          requestedZone: 520,
        }),
        groupMapped410: modelZoneInfo({
          status: 3,
          requestedZone: 410,
        }),
        groupMappedTypeZero: modelZoneInfo({
          status: 3,
          requestedZone: 123,
          zoneType: 0,
          portOffset: 2,
        }),
      },
      frozenModelMatch: Object.entries(ZONE_INFO_MODELS).every(
        ([key, model]) => {
          const actual = modelZoneInfoFromFrozen(key, model);
          const expected =
            e111Contract.enterZoneAndZoneInfo.zoneInfo.model[key];
          return Boolean(expected)
            && sameJson(
              projectZoneInfoModel(actual, expected),
              expected,
            );
        },
      ),
      portFormula: e111Contract.enterZoneAndZoneInfo.zoneInfo.portMapping.groupZoneFormula,
      outputPortRule:
        e111Contract.enterZoneAndZoneInfo.zoneInfo.portMapping.outputPort,
      portOffsetPolicy:
        'Known 399/520/599/410 cases use offset 0 and match the frozen fixture. Only the frozen group-type-zero 123 -> 199 -> 201 fixture uses explicit offset 2; the universal value of u16(0x083e9a4c) remains unobserved.',
    },
    boundaryGaps: PROTOCOL_BOUNDARY_GAPS.map((row) => ({ ...row })),
  };
}

function modelZoneInfoFromFrozen(key, expected) {
  if (key === 'groupMappedTypeZero') {
    return modelZoneInfo({
      status: expected.status,
      requestedZone: expected.requestedZone,
      zoneType: expected.zoneType,
      portOffset: 2,
    });
  }
  return modelZoneInfo({
    status: expected.status,
    requestedZone: expected.requestedZone,
    forcedLookup: expected.lookupZone !== expected.requestedZone
      ? expected.lookupZone
      : null,
  });
}

function projectZoneInfoModel(actual, expected) {
  return Object.fromEntries(
    Object.keys(expected).map((key) => [key, actual[key]]),
  );
}

function normalizeLineEndings(text) {
  return text.replace(/\r\n/gu, '\n').replace(/\r/gu, '\n');
}

function sourceAnchor(entry, id, snippet, {
  occurrence = 0,
  expectedCount = 1,
} = {}) {
  const text = normalizeLineEndings(entry.text);
  const matches = [];
  let cursor = 0;
  while (cursor <= text.length) {
    const index = text.indexOf(snippet, cursor);
    if (index < 0) break;
    matches.push(index);
    cursor = index + Math.max(1, snippet.length);
  }
  requireCondition(
    matches.length === expectedCount,
    'source-anchor-mismatch',
    JSON.stringify({
      id,
      pinId: entry.pin.id,
      expectedCount,
      actualCount: matches.length,
      snippet,
    }),
  );
  const startIndex = matches[occurrence];
  requireCondition(
    Number.isInteger(startIndex),
    'source-anchor-mismatch',
    `${id}: missing occurrence ${occurrence}`,
  );
  const startLine = text.slice(0, startIndex).split('\n').length;
  const endLine = startLine
    + normalizeLineEndings(snippet).split('\n').length - 1;
  return {
    id,
    pinId: entry.pin.id,
    path: entry.pin.path,
    line: startLine,
    endLine,
    snippetSha256: sha256(snippet),
  };
}

function sourceLineAnchor(entry, id, needle) {
  const lines = normalizeLineEndings(entry.text).split('\n');
  const matches = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].includes(needle)) {
      matches.push({
        id,
        pinId: entry.pin.id,
        path: entry.pin.path,
        line: index + 1,
        endLine: index + 1,
        snippetSha256: sha256(lines[index]),
      });
    }
  }
  requireCondition(
    matches.length > 0,
    'source-anchor-mismatch',
    `${id}: absent needle ${JSON.stringify(needle)}`,
  );
  return matches;
}

function requireTextTokens(text, id, tokens, shouldExist = true) {
  const rows = tokens.map((token) => ({
    token,
    present: text.includes(token),
  }));
  requireCondition(
    shouldExist
      ? rows.every((row) => row.present)
      : rows.every((row) => !row.present),
    'source-boundary-mismatch',
    JSON.stringify({ id, shouldExist, rows }),
  );
  return rows;
}

function countBy(rows, selector) {
  return [...rows.reduce((counts, row) => {
    const key = String(selector(row));
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map())]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, count]) => ({ key, count }));
}

function countByNumber(rows, selector) {
  return Object.fromEntries(
    [...rows.reduce((counts, row) => {
      const key = Number(selector(row));
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return counts;
    }, new Map())]
      .sort(([left], [right]) => left - right),
  );
}

function resolveRepositoryRelativePath(rootDirectory, relativePath, label) {
  const resolvedRoot = path.resolve(rootDirectory);
  const resolvedPath = path.resolve(
    resolvedRoot,
    ...String(relativePath).split('/'),
  );
  requireCondition(
    resolvedPath === resolvedRoot
      || resolvedPath.startsWith(`${resolvedRoot}${path.sep}`),
    'unsafe-generated-path',
    `${label}: ${relativePath}`,
  );
  return resolvedPath;
}

function readVerifiedManifestFile(filePath, expected, label) {
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } catch (error) {
    throw new E189Error(
      'appearance-asset-missing',
      `${label}: ${error?.code ?? error?.message ?? String(error)}`,
    );
  }
  const digest = sha256(buffer);
  requireCondition(
    buffer.length === expected.bytes && digest === expected.sha256,
    'appearance-asset-mismatch',
    `${label}: expected=${JSON.stringify({
      bytes: expected.bytes,
      sha256: expected.sha256,
    })} actual=${JSON.stringify({
      bytes: buffer.length,
      sha256: digest,
    })}`,
  );
  return { buffer, bytes: buffer.length, sha256: digest };
}

function buildFacePageAudit({
  rootDirectory,
  pinned,
  grsContracts,
  characterAssets,
  e105Contract,
}) {
  const metadataEntry = pinned.byId['character-assets-import'];
  const webRoot = path.dirname(path.dirname(metadataEntry.resolvedPath));
  const faces = characterAssets.faces;
  requireCondition(faces && Array.isArray(faces.textures), 'face-metadata-missing', 'faces.textures');
  const pngEntries = new Map(
    (grsContracts.decodedByName.get('textures-png-grs') ?? [])
      .map((entry) => [entry.name.toLowerCase(), entry]),
  );
  const ddsEntries = new Map(
    (grsContracts.decodedByName.get('textures-dds-grs') ?? [])
      .map((entry) => [entry.name.toLowerCase(), entry]),
  );
  const rows = faces.textures.map((texture) => {
    const assetPath = resolveRepositoryRelativePath(
      webRoot,
      texture.path,
      `face-${texture.id}`,
    );
    const file = readVerifiedManifestFile(
      assetPath,
      texture,
      `face-${texture.id}`,
    );
    const entryName = String(texture.entryName ?? '').toLowerCase();
    const sourceEntry = texture.derivedFromDds
      ? ddsEntries.get(entryName)
      : pngEntries.get(entryName);
    requireCondition(
      Boolean(sourceEntry),
      'face-source-entry-missing',
      `${texture.id}: ${texture.entryName}`,
    );
    requireCondition(
      sourceEntry.name.toLowerCase() === entryName
        && sourceEntry.md5Matched === true,
      'face-source-entry-mismatch',
      texture.id,
    );
    return {
      id: texture.id,
      textureId: texture.textureId,
      model: texture.model,
      characterId: texture.characterId,
      faceIndex: texture.faceIndex,
      fileName: texture.fileName,
      width: texture.width,
      height: texture.height,
      bytes: file.bytes,
      sha256: file.sha256,
      assetBytesMatched: true,
      assetSha256Matched: true,
      derivedFromDds: texture.derivedFromDds === true,
      sourceEntryName: sourceEntry.name,
      sourceEntryMd5: sourceEntry.md5,
      sourceEntryMd5Matched: sourceEntry.md5Matched === true,
    };
  });
  const derivedRows = rows.filter((row) => row.derivedFromDds);
  const directPngRows = rows.filter((row) => !row.derivedFromDds);
  requireCondition(
    rows.length === 39
      && directPngRows.length === 38
      && derivedRows.length === 1
      && derivedRows[0].id === '0546'
      && derivedRows[0].sourceEntryName.toLowerCase() === '/0546.dds',
    'face-page-census-mismatch',
    JSON.stringify({
      total: rows.length,
      directPng: directPngRows.length,
      derived: derivedRows.map((row) => row.id),
    }),
  );
  const definitionMatches = Object.entries(CHARACTER_FACE_MODEL_DEFINITIONS)
    .map(([model, definition]) => {
      const metadataModel = faces.models.find(
        (row) => row.model === Number(model),
      );
      return Boolean(
        metadataModel
        && metadataModel.characterId === definition.characterId
        && metadataModel.faceBase === definition.faceBase
        && sameJson(metadataModel.faceIndices, [...definition.faces])
        && sameJson(
          metadataModel.textures.map((texture) => texture.textureId),
          definition.faces.map((face) => definition.faceBase + face),
        )
        && metadataModel.textures.every((texture) => (
          resolveCharacterFaceSelection({
            modelId: definition.characterId,
            face: texture.face,
          })?.textureId === texture.textureId
        )),
      );
    });
  requireCondition(
    definitionMatches.length === 11
      && definitionMatches.every(Boolean)
      && faces.summary?.textures === 39
      && faces.summary?.pngEntries === 38
      && faces.summary?.derivedFromDds === 1,
    'face-definition-mismatch',
    JSON.stringify({ definitionMatches }),
  );
  const frozenFace = e105Contract.facePageContract;
  requireCondition(
    frozenFace?.baseTextureId === CHARACTER_FACE_BASE_TEXTURE_ID
      && frozenFace?.stride === CHARACTER_FACE_TEXTURE_STRIDE
      && frozenFace?.idFormula === CHARACTER_FACE_MAPPING_FORMULA
      && frozenFace?.modelCount === 11
      && frozenFace?.pageCount === 39
      && sameJson(
        frozenFace.models.map((row) => ({
          model: row.model,
          characterId: row.characterId,
          faceBase: row.faceBase,
          faceIndices: row.faceIndices,
          textureIds: row.textureIds,
        })),
        faces.models.map((row) => ({
          model: row.model,
          characterId: row.characterId,
          faceBase: row.faceBase,
          faceIndices: row.faceIndices,
          textureIds: row.textures.map((texture) => texture.textureId),
        })),
      ),
    'frozen-e105-face-mismatch',
    JSON.stringify({ frozenFace }),
  );
  return {
    metadataPinId: 'character-assets-import',
    pageCount: rows.length,
    directPngEntryCount: directPngRows.length,
    ddsFallbackCount: derivedRows.length,
    ddsFallbackIds: derivedRows.map((row) => row.id),
    allAssetBytesMatched: rows.every((row) => row.assetBytesMatched),
    allAssetSha256Matched: rows.every((row) => row.assetSha256Matched),
    allSourceEntriesMatched: rows.every(
      (row) => row.sourceEntryMd5Matched,
    ),
    allDefinitionsMatchFrozenE105: definitionMatches.every(Boolean),
    frozenE105: {
      baseTextureId: frozenFace.baseTextureId,
      stride: frozenFace.stride,
      modelCount: frozenFace.modelCount,
      pageCount: frozenFace.pageCount,
      pageDimensions: frozenFace.pageDimensions,
      residualIds: frozenFace.residualIds,
      universalHeadTarget: frozenFace.universalHeadTarget,
      headEarsMaterialRelationship:
        frozenFace.headEarsMaterialRelationship,
      allPlayerHeadMinSpan: frozenFace.uvBoundary.allPlayerHeadMinSpan,
    },
    rows,
  };
}

function buildPlayerNifCensus({
  pinned,
  characterAssets,
  e105Contract,
}) {
  const metadataEntry = pinned.byId['character-assets-import'];
  const webRoot = path.dirname(path.dirname(metadataEntry.resolvedPath));
  const playerModels = characterAssets.models.filter(
    (model) => model.category === 'player',
  );
  requireCondition(
    playerModels.length === 22,
    'player-nif-manifest-count-mismatch',
    String(playerModels.length),
  );
  const forbiddenEyeShapePattern =
    /(?:^|[_\s-])(eye|eyeball|iris|pupil|eyelid|lid|brow)(?:$|[_\s-]|\d)/iu;
  const shapeNames = new Set();
  let standaloneEyeShapeCount = 0;
  const rows = playerModels.map((model) => {
    const sidecarPath = resolveRepositoryRelativePath(
      webRoot,
      model.path,
      `${model.assetId}-sidecar`,
    );
    const sidecar = readVerifiedManifestFile(
      sidecarPath,
      model,
      `${model.assetId}-sidecar`,
    );
    const nifPath = resolveRepositoryRelativePath(
      webRoot,
      model.source.nifPath,
      `${model.assetId}-nif`,
    );
    const nif = readVerifiedManifestFile(
      nifPath,
      model.source,
      `${model.assetId}-nif`,
    );
    const parsed = parseNif(nif.buffer, {
      fileName: model.source.entryName,
    });
    const rawOnlyBlocks = parsed.blocks.filter((block) => !block.parsed);
    const lodNodes = parsed.blocks.filter(
      (block) => block.type === 'NiLODNode',
    );
    const lods = collectSceneLods(parsed);
    const eyeNodes = parsed.nodes.filter(
      (node) => node.name === 'Dummy_eye_l' || node.name === 'Dummy_eye_r',
    );
    const nodeByIndex = new Map(
      parsed.nodes.map((node) => [node.index, node]),
    );
    const parentByIndex = new Map();
    for (const node of parsed.nodes) {
      for (const childIndex of node.children ?? []) {
        parentByIndex.set(childIndex, node.index);
      }
    }
    const eyeRows = eyeNodes.map((node) => {
      const ancestors = [];
      let cursor = node.index;
      while (parentByIndex.has(cursor)) {
        cursor = parentByIndex.get(cursor);
        ancestors.push(nodeByIndex.get(cursor)?.name ?? '');
      }
      const parentDirect = ancestors[0] ?? null;
      return {
        blockIndex: node.index,
        name: node.name,
        type: node.type,
        children: Array.isArray(node.children) ? node.children.length : -1,
        scale: node.scale,
        parentDirect,
        parentPath: ancestors.reverse().join('/'),
      };
    });
    for (const shape of parsed.shapes) {
      shapeNames.add(shape.name);
      if (forbiddenEyeShapePattern.test(shape.name)) {
        standaloneEyeShapeCount += 1;
      }
    }
    return {
      assetId: model.assetId,
      characterId: model.characterId,
      variant: model.variant,
      packageBytes: sidecar.bytes,
      packageSha256: sidecar.sha256,
      packageMatchesManifest: true,
      nifBytes: nif.bytes,
      nifSha256: nif.sha256,
      nifMatchesManifest: true,
      blockCount: parsed.blocks.length,
      parsedBlockCount: parsed.blocks.length - rawOnlyBlocks.length,
      rawOnlyBlockCount: rawOnlyBlocks.length,
      rawOnlyBlockTypes: Object.fromEntries(
        countBy(rawOnlyBlocks, (block) => block.type)
          .map(({ key, count }) => [key, count]),
      ),
      shapeCount: parsed.shapes.length,
      lodNodeCount: lodNodes.length,
      lodLevelCount: lods.length,
      eyeNodeBlockCount: eyeNodes.length,
      eyeLeftCount: eyeNodes.filter((node) => node.name === 'Dummy_eye_l').length,
      eyeRightCount: eyeNodes.filter((node) => node.name === 'Dummy_eye_r').length,
      eyeNodeIndices: eyeNodes.map((node) => node.index),
      allEyeNodesEmpty: eyeRows.every((row) => row.children === 0),
      allEyeNodesScaleOne: eyeRows.every((row) => row.scale === 1),
      allEyeParentsBip01Head: eyeRows.every(
        (row) => row.parentDirect === 'Bip01 Head',
      ),
    };
  });
  const rawOnlyTypeCounts = {};
  for (const row of rows) {
    for (const [type, count] of Object.entries(row.rawOnlyBlockTypes)) {
      rawOnlyTypeCounts[type] = (rawOnlyTypeCounts[type] ?? 0) + count;
    }
  }
  const rowsWithTypes = rows;
  const eyeNodeBlockInstances = rowsWithTypes.reduce(
    (sum, row) => sum + row.eyeNodeBlockCount,
    0,
  );
  const p0001Hq = rowsWithTypes.find((row) => row.assetId === 'p0001-hq');
  const aggregate = {
    nifCount: rowsWithTypes.length,
    sidecarCount: rowsWithTypes.length,
    allSidecarsMatchManifest: rowsWithTypes.every(
      (row) => row.packageMatchesManifest,
    ),
    allNifsMatchManifest: rowsWithTypes.every(
      (row) => row.nifMatchesManifest,
    ),
    blockCount: rowsWithTypes.reduce((sum, row) => sum + row.blockCount, 0),
    parsedBlockCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.parsedBlockCount,
      0,
    ),
    rawOnlyBlockCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.rawOnlyBlockCount,
      0,
    ),
    rawOnlyBlockTypes: Object.fromEntries(
      Object.entries(rawOnlyTypeCounts).sort(([left], [right]) => (
        left.localeCompare(right)
      )),
    ),
    shapeCount: rowsWithTypes.reduce((sum, row) => sum + row.shapeCount, 0),
    lodNodeCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.lodNodeCount,
      0,
    ),
    lodLevelCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.lodLevelCount,
      0,
    ),
    eyeNodeBlockInstances,
    eyeLeftCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.eyeLeftCount,
      0,
    ),
    eyeRightCount: rowsWithTypes.reduce(
      (sum, row) => sum + row.eyeRightCount,
      0,
    ),
    allEyeNodesEmpty: rowsWithTypes.every((row) => row.allEyeNodesEmpty),
    allEyeNodesScaleOne: rowsWithTypes.every(
      (row) => row.allEyeNodesScaleOne,
    ),
    allEyeParentsBip01Head: rowsWithTypes.every(
      (row) => row.allEyeParentsBip01Head,
    ),
    standaloneEyeShapeCount,
    shapeNames: [...shapeNames].sort(),
  };
  requireCondition(
    aggregate.nifCount === 22
      && aggregate.allSidecarsMatchManifest
      && aggregate.allNifsMatchManifest
      && aggregate.blockCount === 14542
      && aggregate.parsedBlockCount === 13522
      && aggregate.rawOnlyBlockCount === 1020
      && sameJson(aggregate.rawOnlyBlockTypes, { NiSkinPartition: 1020 })
      && aggregate.shapeCount === 2892
      && aggregate.lodNodeCount === 22
      && aggregate.lodLevelCount === 44
      && aggregate.eyeNodeBlockInstances === 88
      && aggregate.eyeLeftCount === 44
      && aggregate.eyeRightCount === 44
      && aggregate.allEyeNodesEmpty
      && aggregate.allEyeNodesScaleOne
      && aggregate.allEyeParentsBip01Head
      && aggregate.standaloneEyeShapeCount === 0
      && p0001Hq?.blockCount === 662
      && sameJson(p0001Hq.eyeNodeIndices, [43, 44, 401, 402]),
    'player-nif-census-mismatch',
    JSON.stringify({
      aggregate,
      p0001Hq,
    }),
  );
  const frozenEye = e105Contract.eyeGeometryContract;
  const frozenMatch = (
    frozenEye?.nifCount === aggregate.nifCount
    && frozenEye?.lodCount === aggregate.lodLevelCount
    && frozenEye?.eyeNodeBlockInstances
      === aggregate.eyeNodeBlockInstances
    && frozenEye?.eyeNodeNodeType === 'NiNode'
    && frozenEye?.eyeNodeChildrenCount === 0
    && frozenEye?.eyeNodeScale === 1
    && frozenEye?.eyeNodeParent === 'Bip01 Head'
    && sameJson(frozenEye?.allPlayerShapeNames, aggregate.shapeNames)
  );
  requireCondition(
    frozenMatch,
    'frozen-e105-eye-mismatch',
    JSON.stringify({ frozenEye, aggregate }),
  );
  return {
    metadataPinId: 'character-assets-import',
    aggregate,
    frozenE105Match: true,
    frozenE105: {
      conclusion: frozenEye.conclusion,
      nifCount: frozenEye.nifCount,
      lodCount: frozenEye.lodCount,
      eyeNodeBlockInstances: frozenEye.eyeNodeBlockInstances,
      eyeNodeNodeType: frozenEye.eyeNodeNodeType,
      eyeNodeChildrenCount: frozenEye.eyeNodeChildrenCount,
      eyeNodeScale: frozenEye.eyeNodeScale,
      eyeNodeParent: frozenEye.eyeNodeParent,
      residualIds: frozenEye.residualIds,
    },
    p0001Hq,
    rows: rowsWithTypes,
  };
}

export function buildAppearanceContract({
  rootDirectory = REPO_ROOT,
  pinned,
  grsContracts,
  e105Contract,
}) {
  const characterAssetsEntry = pinned.byId['character-assets-import'];
  const characterAssets = parsePinnedJson(characterAssetsEntry);
  const facePages = buildFacePageAudit({
    rootDirectory,
    pinned,
    grsContracts,
    characterAssets,
    e105Contract,
  });
  const facePagesById = new Map(
    facePages.rows.map((row) => [row.id, row]),
  );
  const rows = [];
  for (const race of listRaces()) {
    for (const characterClass of listClasses()) {
      for (const gender of listGenders()) {
        const resolved = resolveDefaultItems(
          race.id,
          characterClass.id,
          gender.id,
        );
        const inventory = resolved.items
          .filter((item) => item.equipped && item.slotName)
          .map((item) => ({
            item_key: String(item.itemId),
            equipped_slot: item.slotName,
            quantity: 1,
          }));
        const character = {
          raceId: race.id,
          classId: characterClass.id,
          genderId: gender.id,
          faceIndex: 0,
        };
        const appearance = deriveCharacterAppearance({
          character,
          inventory,
        });
        const modelId = resolvePlayerModelId(character);
        const face = resolveCharacterFaceSelection({
          modelId,
          face: 0,
        });
        const faceTexture = resolveActorFaceTexture(character, 'player');
        const faceAsset = face
          ? getCharacterAssetFaceTexture(face.fileName)
          : null;
        const facePage = face ? facePagesById.get(face.id) : null;
        requireCondition(
          appearance
            && modelId
            && face
            && faceTexture
            && faceAsset
            && facePage
            && appearance.visibleGroups.length > 0
            && faceTexture.textureId === face.textureId
            && faceTexture.modelId === modelId
            && facePage.textureId === face.textureId,
          'appearance-resolution-missing',
          JSON.stringify({
            raceId: race.id,
            classId: characterClass.id,
            genderId: gender.id,
          }),
        );
        rows.push({
          raceId: race.id,
          raceKey: race.key,
          classId: characterClass.id,
          classKey: characterClass.key,
          genderId: gender.id,
          genderKey: gender.key,
          modelId,
          visibleGroups: [...appearance.visibleGroups],
          visibleGroupCount: appearance.visibleGroups.length,
          equippedSlotCount: appearance.equippedSlots.length,
          unresolvedCount: appearance.unresolved.length,
          inventoryItemCount: inventory.length,
          resolvedDefaultItemCount: resolved.items.length,
          basePresetNonzeroSlotCount:
            appearance.baseLookcodePreset.nonzeroSlotIndices.length,
          basePresetRuntimeApplied:
            appearance.baseLookcodePreset.runtimeApplied,
          faceColorBucketCount: appearance.colors?.face?.length ?? 0,
          face: {
            model: face.model,
            characterId: face.characterId,
            faceIndex: face.face,
            faceBase: face.faceBase,
            textureId: face.textureId,
            id: face.id,
            fileName: face.fileName,
            url: faceTexture.url,
            directPngEntry: facePage.derivedFromDds === false,
            assetBytes: facePage.bytes,
            assetSha256: facePage.sha256,
          },
        });
      }
    }
  }
  requireCondition(
    rows.length === 192
      && new Set(
        rows.map((row) => `${row.raceId}:${row.classId}:${row.genderId}`),
      ).size === 192,
    'appearance-matrix-count-mismatch',
    String(rows.length),
  );
  const visibleGroupLengthCounts = countByNumber(
    rows,
    (row) => row.visibleGroupCount,
  );
  const equippedSlotCounts = countByNumber(
    rows,
    (row) => row.equippedSlotCount,
  );
  const unresolvedCounts = countByNumber(
    rows,
    (row) => row.unresolvedCount,
  );
  const inventoryItemCounts = countByNumber(
    rows,
    (row) => row.inventoryItemCount,
  );
  const resolvedDefaultItemCounts = countByNumber(
    rows,
    (row) => row.resolvedDefaultItemCount,
  );
  const basePresetNonzeroSlotCounts = countByNumber(
    rows,
    (row) => row.basePresetNonzeroSlotCount,
  );
  const modelCounts = Object.fromEntries(
    countBy(rows, (row) => row.modelId)
      .map(({ key, count }) => [key, count]),
  );
  const defaultFaceCounts = Object.fromEntries(
    countBy(rows, (row) => row.face.id)
      .map(({ key, count }) => [key, count]),
  );
  const firstCell = rows.find((row) => (
    row.raceId === 1 && row.classId === 1 && row.genderId === 1
  ));
  requireCondition(
    sameJson(visibleGroupLengthCounts, { 7: 104, 8: 24, 9: 48, 10: 16 })
      && sameJson(equippedSlotCounts, {
        0: 26,
        1: 26,
        2: 56,
        3: 10,
        4: 26,
        5: 24,
        6: 24,
      })
      && sameJson(unresolvedCounts, { 9: 88, 10: 104 })
      && sameJson(inventoryItemCounts, {
        0: 26,
        1: 26,
        2: 56,
        3: 10,
        4: 26,
        5: 24,
        6: 24,
      })
      && sameJson(resolvedDefaultItemCounts, {
        2: 26,
        3: 26,
        4: 56,
        5: 10,
        6: 26,
        7: 24,
        8: 24,
      })
      && sameJson(basePresetNonzeroSlotCounts, {
        0: 6,
        2: 12,
        3: 10,
        4: 20,
        5: 48,
        6: 48,
        7: 48,
      })
      && sameJson(modelCounts, {
        p0001: 16,
        p0002: 8,
        p0004: 16,
        p0005: 8,
        p0007: 16,
        p0008: 8,
        p0010: 24,
        p0014: 24,
        p0016: 24,
        p0019: 24,
        p0023: 24,
      })
      && rows.filter((row) => row.basePresetRuntimeApplied === false)
        .length === 192
      && rows.filter((row) => row.faceColorBucketCount === 0).length === 192
      && sameJson(firstCell?.visibleGroups, [
        'Hair01',
        'Head',
        'Ears',
        'Body',
        'Legs',
        'Shortskirt',
        'Gloves01',
        'Boots',
      ])
      && firstCell?.equippedSlotCount === 6
      && firstCell?.unresolvedCount === 9
      && firstCell?.inventoryItemCount === 6
      && firstCell?.resolvedDefaultItemCount === 8
      && firstCell?.basePresetNonzeroSlotCount === 7
      && firstCell?.face?.textureId === 256,
    'appearance-summary-mismatch',
    JSON.stringify({
      visibleGroupLengthCounts,
      equippedSlotCounts,
      unresolvedCounts,
      inventoryItemCounts,
      resolvedDefaultItemCounts,
      basePresetNonzeroSlotCounts,
      modelCounts,
      firstCell,
    }),
  );
  const nativeCensus = buildPlayerNifCensus({
    pinned,
    characterAssets,
    e105Contract,
  });
  return {
    matrix: {
      caseCount: rows.length,
      axes: {
        raceCount: listRaces().length,
        classCount: listClasses().length,
        genderCount: listGenders().length,
      },
      allAppearanceResolved: rows.every(
        (row) => row.visibleGroupCount > 0 && row.modelId !== null,
      ),
      allModelResolved: rows.every(
        (row) => typeof row.modelId === 'string' && row.modelId.length > 0,
      ),
      allFaceSelectionResolved: rows.every(
        (row) => row.face.textureId > 0,
      ),
      allFaceTextureResolved: rows.every(
        (row) => row.face.url.length > 0 && row.face.assetBytes > 0,
      ),
      allFaceAssetsExist: rows.every((row) => row.face.assetBytes > 0),
      allBasePresetRuntimeAppliedFalse: rows.every(
        (row) => row.basePresetRuntimeApplied === false,
      ),
      allFaceColorBucketsEmpty: rows.every(
        (row) => row.faceColorBucketCount === 0,
      ),
      firstCell,
      distributions: {
        visibleGroupCounts: visibleGroupLengthCounts,
        equippedSlotCounts,
        unresolvedCounts,
        inventoryItemCounts,
        resolvedDefaultItemCounts,
        basePresetNonzeroSlotCounts,
        modelCounts,
        defaultFaceCounts,
      },
      rows,
    },
    facePages,
    nativeCensus,
    currentWebBoundary: {
      defaultsResolvedFromPinnedManifest: true,
      raceModelTableVersion: 'PLAYER_RACE_MODEL_IDS',
      faceFormula: CHARACTER_FACE_MAPPING_FORMULA,
      faceMaterialShapeName: CHARACTER_FACE_MATERIAL_SHAPE_NAME,
      appearanceSource: CHARACTER_APPEARANCE_SOURCE,
      baseGroupPolicySource: BASE_GROUP_POLICY_SOURCE,
      defaultBaseVisualSlotGroups: Object.fromEntries(
        Object.entries(DEFAULT_BASE_VISUAL_SLOT_GROUPS).map(
          ([key, value]) => [key, value],
        ),
      ),
      conflictFamilyCount: VISUAL_GROUP_CONFLICT_FAMILIES.length,
      initSummary: getCharacterInitSummary(),
      runtimeVisualEquivalenceClaimed: false,
      originalClientConsumptionObserved: false,
    },
  };
}

function lineNumbersForMatches(text, pattern) {
  const lines = [];
  for (const match of text.matchAll(pattern)) {
    lines.push(text.slice(0, match.index).split(/\r?\n/u).length);
  }
  return lines;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

export function buildCurrentSourceAudit({ pinned }) {
  const entries = CURRENT_SOURCE_PINS.map((sourcePin) => {
    const entry = pinned.byId[sourcePin.id];
    requireCondition(entry, 'current-source-pin-missing', sourcePin.id);
    return entry;
  });
  const byId = Object.fromEntries(
    entries.map((entry) => [entry.pin.id, entry]),
  );
  const config = byId['config-js'];
  const db = byId['db-js'];
  const server = byId['server-js'];
  const realtime = byId['realtime-js'];
  const travel = byId['travel-network-js'];
  const characterInit = byId['character-init-js'];
  const characterInitFormat = byId['character-init-format-js'];
  const characterAssets = byId['character-assets-js'];
  const characterAppearance = byId['character-appearance-js'];
  const appearance = byId['appearance-js'];
  const lookcodePresets = byId['lookcode-presets-js'];
  const gameApp = byId['game-app-js'];
  const characterStage = byId['character-stage-js'];
  const worldRenderer = byId['world-renderer-js'];
  const indexHtml = byId['index-html'];

  const anchors = [
    sourceAnchor(
      config,
      'config-session-ttl',
      '  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,',
    ),
    sourceAnchor(
      config,
      'config-ticket-ttl',
      '  ticketTtlMs: 60 * 1000,',
    ),
    sourceAnchor(
      config,
      'config-pending-socket-ttl',
      '  pendingSocketTtlMs: 5 * 1000,',
    ),
    sourceAnchor(
      config,
      'config-max-characters-per-world',
      '  maxPlayersPerWorldPerUser: 3,',
    ),
    sourceAnchor(
      config,
      'config-inventory-slots',
      '  inventorySlots: 24,',
    ),
    sourceAnchor(
      db,
      'db-password-hash',
      "  return scryptSync(password, salt, 64).toString('hex');",
    ),
    sourceAnchor(
      db,
      'db-password-verify',
      '  return actual.length === expected.length && timingSafeEqual(actual, expected);',
    ),
    sourceAnchor(
      db,
      'db-register-random-salt',
      "    const salt = randomBytes(16).toString('hex');",
    ),
    sourceAnchor(
      db,
      'db-login-decoy-salt',
      '      const decoySalt = Buffer.alloc(16, 0x5a);',
    ),
    sourceAnchor(
      db,
      'db-session-token-random',
      "    const token = randomBytes(32).toString('base64url');",
    ),
    sourceAnchor(
      db,
      'db-ticket-token-random',
      "    const ticket = randomBytes(32).toString('base64url');",
    ),
    sourceAnchor(
      db,
      'db-session-token-hash',
      "      .run(sha256(token), userId, now, expiresAt);",
    ),
    sourceAnchor(
      db,
      'db-session-lookup-hash',
      '         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.disabled = 0`,',
    ),
    sourceAnchor(
      db,
      'db-character-list-world-order',
      '             WHERE user_id = ? AND world_id = ? ORDER BY created_at ASC, id ASC`,',
    ),
    sourceAnchor(
      db,
      'db-character-list-all-order',
      '             WHERE user_id = ? ORDER BY created_at ASC, id ASC`,',
    ),
    sourceAnchor(
      db,
      'db-character-cap-initialized-only',
      '           WHERE user_id = ? AND world_id = ? AND initial_state_json IS NOT NULL`,',
    ),
    sourceAnchor(
      db,
      'db-character-duplicate-name-scope',
      "        .prepare('SELECT id FROM characters WHERE world_id = ? AND name = ?')",
    ),
    sourceAnchor(
      db,
      'db-ticket-store-redeemed-at',
      [
        '      const update = this.db',
        '        .prepare(',
        '          `UPDATE tickets SET redeemed_at = ?',
        '           WHERE token_hash = ? AND redeemed_at IS NULL`,',
        '        )',
      ].join('\n'),
    ),
    sourceAnchor(
      db,
      'db-ticket-used-once',
      "        throw new AppError(409, 'TICKET_USED', '入场票据已使用');",
      { expectedCount: 2, occurrence: 1 },
    ),
    sourceAnchor(
      db,
      'db-ticket-expired',
      "        throw new AppError(401, 'TICKET_EXPIRED', '入场票据已过期');",
    ),
    sourceAnchor(
      db,
      'db-ticket-redeem-transaction',
      [
        '  redeemTicket(ticket, { validateCharacter } = {}) {',
        '    if (!ticket) {',
        "      throw new AppError(401, 'TICKET_INVALID', '入场票据无效');",
        '    }',
        '    const now = Date.now();',
        "    this.db.exec('BEGIN IMMEDIATE');",
      ].join('\n'),
    ),
    sourceAnchor(
      db,
      'db-character-hard-delete',
      "      .prepare('DELETE FROM characters WHERE id = ? AND user_id = ?')",
    ),
    sourceAnchor(
      server,
      'server-name-nfc-trim',
      "  const name = String(body.name ?? '').normalize('NFC').trim();",
    ),
    sourceAnchor(
      server,
      'server-name-length-min',
      '    nameLength < 2 ||',
    ),
    sourceAnchor(
      server,
      'server-name-regex',
      '    !/^[\\p{L}\\p{N}_·-]+$/u.test(name)',
    ),
    sourceAnchor(
      server,
      'server-character-palette',
      'const CHARACTER_COLORS = new Set([',
    ),
    sourceAnchor(
      server,
      'server-reject-world-id',
      "      'WORLD_SELECTION_NOT_ALLOWED',",
    ),
    sourceAnchor(
      server,
      'server-reject-position',
      "      'CLIENT_POSITION_NOT_ALLOWED',",
    ),
    sourceAnchor(
      server,
      'server-optional-starter-village',
      '    body.starterVillageId === undefined',
    ),
    sourceAnchor(
      server,
      'server-starter-village-selector',
      '  const requestedVillageId = String(body.starterVillageId).trim();',
    ),
    sourceAnchor(
      server,
      'server-worlds-map-summary',
      '        worlds: Array.from(worlds.values(), (world) => ({',
    ),
    sourceAnchor(
      server,
      'server-list-characters-route',
      "    if (method === 'GET' && route === '/api/characters') {",
    ),
    sourceAnchor(
      server,
      'server-create-world-from-starter',
      '      const worldId = starterVillage.zoneId;',
    ),
    sourceAnchor(
      server,
      'server-delete-online-gate',
      '      if (hub.isCharacterOnline(character.id)) {',
    ),
    sourceAnchor(
      server,
      'server-delete-online-code',
      "          'CHARACTER_ONLINE',",
    ),
    sourceAnchor(
      server,
      'server-delete-hard-call',
      '      const deleted = database.deleteCharacter(character.id, auth.user.id);',
    ),
    sourceAnchor(
      server,
      'server-stage-route-derive-appearance',
      '        appearance: deriveCharacterAppearance({ character, inventory }),',
    ),
    sourceAnchor(
      server,
      'server-issue-ticket-route',
      "    if (method === 'POST' && route === '/api/tickets') {",
    ),
    sourceAnchor(
      realtime,
      'realtime-pending-message-gate',
      "      if (message.type !== 'session.redeem') {",
    ),
    sourceAnchor(
      realtime,
      'realtime-pending-ticket-required',
      "        this.fail(connection, 4401, 'TICKET_REQUIRED', '连接后必须先兑换入场票据');",
      { expectedCount: 2 },
    ),
    sourceAnchor(
      realtime,
      'realtime-redeem-duplicate-online',
      "            throw new AppError(409, 'CHARACTER_ONLINE', '这个角色已在其他窗口在线');",
    ),
    sourceAnchor(
      realtime,
      'realtime-redeem-derive-appearance',
      '      const appearance = deriveCharacterAppearance({ character, inventory });',
    ),
    sourceAnchor(
      realtime,
      'realtime-session-ready',
      "      this.send(connection, 'session.ready', this.sessionPayload(connection, runtime));",
    ),
    sourceAnchor(
      realtime,
      'realtime-travel-arrived-primary',
      [
        '    this.send(',
        '      connection,',
        "      'travel.arrived',",
        '      this.sessionPayload(connection, targetRuntime),',
        '    );',
      ].join('\n'),
    ),
    sourceAnchor(
      realtime,
      'realtime-travel-arrived-safepoint',
      [
        '    this.send(',
        '      connection,',
        "      'travel.arrived',",
        '      {',
        '        ...this.sessionPayload(connection, targetRuntime),',
      ].join('\n'),
    ),
    sourceAnchor(
      realtime,
      'realtime-travel-arrived-gate',
      [
        '      this.send(',
        '        connection,',
        "        'travel.arrived',",
        '        this.sessionPayload(connection, destinationRuntime),',
        '      );',
      ].join('\n'),
    ),
    sourceAnchor(
      travel,
      'travel-starter-gerania-create-location',
      '    createLocationId: 1,',
    ),
    sourceAnchor(
      travel,
      'travel-starter-gerania-legacy-zone',
      "    legacyZoneId: '101',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-gerania-realm-key',
      "    realmKey: 'gerenia',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-gerania-portal',
      '    portalId: 10101,',
    ),
    sourceAnchor(
      travel,
      'travel-starter-esfargo-create-location',
      '    createLocationId: 3,',
    ),
    sourceAnchor(
      travel,
      'travel-starter-esfargo-legacy-zone',
      "    legacyZoneId: '201',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-esfargo-realm-key',
      "    realmKey: 'esfago',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-esfargo-portal',
      '    portalId: 20101,',
    ),
    sourceAnchor(
      travel,
      'travel-starter-elrunie-create-location',
      '    createLocationId: 5,',
    ),
    sourceAnchor(
      travel,
      'travel-starter-elrunie-legacy-zone',
      "    legacyZoneId: '301',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-elrunie-realm-key',
      "    realmKey: 'elrunia',",
    ),
    sourceAnchor(
      travel,
      'travel-starter-elrunie-portal',
      '    portalId: 30101,',
    ),
    sourceAnchor(
      travel,
      'travel-gerania-field-199',
      "  '199': { countryId: 'gerania', role: 'field', tags: ['field', 'starter-host'] },",
    ),
    sourceAnchor(
      travel,
      'travel-esfargo-field-299',
      "  '299': { countryId: 'esfargo', role: 'field', tags: ['field', 'starter-host'] },",
    ),
    sourceAnchor(
      travel,
      'travel-elrunie-field-399',
      "  '399': { countryId: 'elrunie', role: 'field', tags: ['field', 'starter-host'] },",
    ),
    sourceAnchor(
      travel,
      'travel-get-starter-villages',
      'export function getStarterVillages() {',
    ),
    sourceAnchor(
      characterInit,
      'character-init-resolve-default-items',
      'export function resolveDefaultItems(raceSelector, classSelector, genderSelector = 1) {',
    ),
    sourceAnchor(
      characterInit,
      'character-init-call-equipment-resolver',
      '  return resolveDefaultEquipment(',
    ),
    sourceAnchor(
      characterInitFormat,
      'character-init-format-create-locations',
      'export const CREATE_LOCATIONS = Object.freeze(',
    ),
    sourceAnchor(
      characterInitFormat,
      'character-init-format-default-base-items',
      'export const DEFAULT_BASE_ITEMS = Object.freeze([1250, 1254]);',
    ),
    sourceAnchor(
      characterInitFormat,
      'character-init-format-default-equipment',
      'export function resolveDefaultEquipment(',
    ),
    sourceAnchor(
      characterAssets,
      'character-assets-face-file-set',
      'const FACE_TEXTURE_FILES = new Set(',
    ),
    sourceAnchor(
      characterAssets,
      'character-assets-face-accessor',
      'export function getCharacterAssetFaceTexture(fileName) {',
    ),
    sourceAnchor(
      characterAppearance,
      'character-appearance-derive',
      'export function deriveCharacterAppearance({',
    ),
    sourceAnchor(
      characterAppearance,
      'character-appearance-base-preset-not-applied',
      '        runtimeApplied: false,',
    ),
    sourceAnchor(
      characterAppearance,
      'character-appearance-base-preset-reason',
      "        notAppliedReason: 'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',",
    ),
    sourceAnchor(
      appearance,
      'appearance-incidental-8001-selector',
      'if (param4Word === 1 || param4Word === 0x8001) {',
    ),
    sourceAnchor(
      lookcodePresets,
      'lookcode-presets-source',
      "export const LOOKCODE_PRESET_ARCHIVE_SOURCE = 'gayax-lookcode-presets:b-inferred-composition';",
    ),
    sourceAnchor(
      lookcodePresets,
      'lookcode-presets-composition-rule',
      "export const LOOKCODE_BASE_COMPOSITION_RULE = 'race-gender-base-then-class-overlay';",
    ),
    sourceAnchor(
      lookcodePresets,
      'lookcode-presets-build-base',
      'export function buildBaseLookcodePreset({ raceId, classId, genderId } = {}) {',
    ),
    sourceAnchor(
      gameApp,
      'game-app-roster-sort',
      [
        '  const characters = state.characters',
        '    .sort((left, right) => (',
        '      Number(isLegacyCharacter(left)) - Number(isLegacyCharacter(right))',
        '      || Number(right.createdAt ?? 0) - Number(left.createdAt ?? 0)',
        '    ));',
      ].join('\n'),
    ),
    sourceAnchor(
      gameApp,
      'game-app-ticket-request',
      "    const result = await api('/api/tickets', {",
    ),
    sourceAnchor(
      gameApp,
      'game-app-session-redeem',
      "    sendEnvelope('session.redeem', { ticket });",
    ),
    sourceAnchor(
      gameApp,
      'game-app-session-ready-case',
      "    case 'session.ready':",
    ),
    sourceAnchor(
      gameApp,
      'game-app-travel-arrived-case',
      "    case 'travel.arrived':",
    ),
    sourceAnchor(
      gameApp,
      'game-app-enter-world-button',
      '      void enterWorld(character, button);',
    ),
    sourceAnchor(
      gameApp,
      'game-app-lobby-stage-show',
      '    await state.lobbyStage.show(',
    ),
    sourceAnchor(
      gameApp,
      'game-app-stage-route',
      '    const stageData = await api(`/api/characters/${character.id}/stage`);',
    ),
    sourceAnchor(
      characterStage,
      'character-stage-build-actor',
      'export function buildStageActor(input = {}) {',
    ),
    sourceAnchor(
      characterStage,
      'character-stage-appearance-summary',
      'export function stageAppearanceSummary(actor) {',
    ),
    sourceAnchor(
      characterStage,
      'character-stage-face-resolve',
      "  const faceTexture = resolveActorFaceTexture(actor, 'self');",
    ),
    sourceAnchor(
      characterStage,
      'character-stage-enter-world',
      '      const entered = await renderer.enterWorld(world, {',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-player-model-table',
      'export const PLAYER_RACE_MODEL_IDS = Object.freeze({',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-resolve-player-model',
      'export function resolvePlayerModelId(actor) {',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-resolve-face-texture',
      'export function resolveActorFaceTexture(',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-face-material-shape',
      '        const isFaceMaterial = isCharacterFacePrimitive(primitive);',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-face-texture-state',
      '    state.appearance.faceTexture = resolveActorFaceTexture(',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-face-override-draw',
      '          if (sub.isFaceMaterial && faceTexture) {',
    ),
    sourceAnchor(
      worldRenderer,
      'world-renderer-build-character-render-data',
      'export function buildCharacterModelRenderData(',
    ),
    sourceAnchor(
      indexHtml,
      'index-login-form',
      '        <form id="loginForm" class="game-form">',
    ),
    sourceAnchor(
      indexHtml,
      'index-lobby-view',
      '    <main id="lobbyView" class="view lobby-view" hidden>',
    ),
    sourceAnchor(
      indexHtml,
      'index-lobby-enter-button',
      '                <button id="lobbyStageEnter" class="gold-button stage-enter-button" type="button" disabled>',
    ),
    sourceAnchor(
      indexHtml,
      'index-character-list',
      '              <div id="characterList" class="character-list" aria-live="polite"></div>',
    ),
    sourceAnchor(
      indexHtml,
      'index-character-form',
      '        <form id="characterForm" class="character-form">',
    ),
    sourceAnchor(
      indexHtml,
      'index-starter-village-selector',
      '                      id="characterStarterVillage"',
    ),
  ];

  const forbiddenWireTokens = [
    '8cb3',
    'b38c',
    '55aa',
    '0x8022',
    '0x8023',
    '0x8026',
    '0x8341',
    '0x0033',
    '0x00fa',
    '0x0037',
    '0x0038',
    '0x0039',
    '0x003b',
    '0x003a',
    '0xa015',
    '0xa045',
    '0xa003',
    '0x0004',
    '0x8027',
  ];
  const forbiddenWireTokenRows = forbiddenWireTokens.map((token) => {
    const pattern = new RegExp(escapeRegExp(token), 'giu');
    const matchesByFile = entries.map((entry) => ({
      pinId: entry.pin.id,
      path: entry.pin.path,
      lines: lineNumbersForMatches(entry.text, pattern),
    })).filter((row) => row.lines.length > 0);
    return {
      token,
      caseInsensitive: true,
      occurrences: matchesByFile.reduce(
        (sum, row) => sum + row.lines.length,
        0,
      ),
      files: matchesByFile,
    };
  });
  requireCondition(
    forbiddenWireTokenRows.every((row) => row.occurrences === 0),
    'current-source-wire-token-present',
    JSON.stringify(forbiddenWireTokenRows.filter((row) => row.occurrences > 0)),
  );
  const incidental8001Pattern = /0x8001/giu;
  const incidental8001Rows = entries.map((entry) => ({
    pinId: entry.pin.id,
    path: entry.pin.path,
    lines: lineNumbersForMatches(entry.text, incidental8001Pattern),
  })).filter((row) => row.lines.length > 0);
  requireCondition(
    incidental8001Rows.length === 1
      && incidental8001Rows[0].pinId === 'appearance-js'
      && sameJson(incidental8001Rows[0].lines, [381, 452, 721, 726]),
    'current-source-incidental-8001-mismatch',
    JSON.stringify(incidental8001Rows),
  );
  const literalProtocolTypes = [
    'session.redeem',
    'session.ready',
    'travel.arrived',
  ].map((token) => {
    const pattern = new RegExp(escapeRegExp(token), 'gu');
    const files = entries.map((entry) => ({
      pinId: entry.pin.id,
      path: entry.pin.path,
      lines: lineNumbersForMatches(entry.text, pattern),
    })).filter((row) => row.lines.length > 0);
    return {
      token,
      occurrences: files.reduce((sum, row) => sum + row.lines.length, 0),
      files,
    };
  });
  requireCondition(
    sameJson(
      literalProtocolTypes.map((row) => ({
        token: row.token,
        occurrences: row.occurrences,
        pinIds: row.files.map((file) => file.pinId),
      })),
      [
        {
          token: 'session.redeem',
          occurrences: 2,
          pinIds: ['realtime-js', 'game-app-js'],
        },
        {
          token: 'session.ready',
          occurrences: 2,
          pinIds: ['realtime-js', 'game-app-js'],
        },
        {
          token: 'travel.arrived',
          occurrences: 4,
          pinIds: ['realtime-js', 'game-app-js'],
        },
      ],
    ),
    'current-source-json-protocol-mismatch',
    JSON.stringify(literalProtocolTypes),
  );
  const positiveTokens = [
    'session.redeem',
    'session.ready',
    'travel.arrived',
    '/api/tickets',
    '/api/characters',
    '/api/worlds',
  ];
  const positiveTokenChecks = positiveTokens.map((token) => ({
    token,
    presentInAllSources: entries.some((entry) => entry.text.includes(token)),
  }));
  requireCondition(
    positiveTokenChecks.every((row) => row.presentInAllSources),
    'current-source-positive-token-missing',
    JSON.stringify(positiveTokenChecks),
  );
  const sourceIdentityRows = entries.map((entry) => ({
    id: entry.pin.id,
    path: entry.pin.path,
    bytes: entry.identity.bytes,
    lines: entry.identity.lines,
    sha256: entry.identity.sha256,
    matched: true,
  }));
  const starterVillages = getStarterVillages().map((village) => ({
    id: village.id,
    countryName: village.countryName,
    nationId: village.nationId,
    realmId: village.realmId,
    realmKey: village.realmKey,
    villageName: village.villageName,
    zoneId: village.zoneId,
    legacyZoneId: village.legacyZoneId,
    createLocationId: village.createLocationId,
    portalId: village.portalId,
    spawn: { ...village.spawn },
    confidence: village.confidence,
  }));
  requireCondition(
    sameJson(starterVillages, [
      {
        id: 'gerania-图本萨',
        countryName: '北海之国',
        nationId: 'gerania',
        realmId: 1,
        realmKey: 'gerenia',
        villageName: '图本萨',
        zoneId: '199',
        legacyZoneId: '101',
        createLocationId: 1,
        portalId: 10101,
        spawn: { x: 1038, y: 13035.6015625, z: 0 },
        confidence: 'documented',
      },
      {
        id: 'esfargo-维奥瓦',
        countryName: '辽野之国',
        nationId: 'esfargo',
        realmId: 2,
        realmKey: 'esfago',
        villageName: '维奥瓦',
        zoneId: '299',
        legacyZoneId: '201',
        createLocationId: 3,
        portalId: 20101,
        spawn: {
          x: 18611.5,
          y: 8133.400390625,
          z: 165.6999969482422,
        },
        confidence: 'documented',
      },
      {
        id: 'elrunie-兰蒂',
        countryName: '日出之国',
        nationId: 'elrunie',
        realmId: 3,
        realmKey: 'elrunia',
        villageName: '兰蒂',
        zoneId: '399',
        legacyZoneId: '301',
        createLocationId: 5,
        portalId: 30101,
        spawn: { x: 3830, y: 1375, z: 312.5 },
        confidence: 'documented',
      },
    ]),
    'starter-village-mismatch',
    JSON.stringify(starterVillages),
  );
  const e111Residuals = parsePinnedJson(pinned.byId['e111-residuals']);
  const e105Residuals = parsePinnedJson(pinned.byId['e105-residuals']);
  const e111Owned = e111Residuals.residuals.map((row) => row.id);
  const e105Owned = e105Residuals.residuals.map((row) => row.id);
  const e111Mapped = [
    'E111-R01',
    'E111-R02',
    'E111-R03',
    'E111-R04',
    'E111-R05',
    'E111-R06',
    'E111-R07',
    'E111-R10',
  ];
  const e111RetainedMux = ['E111-R08', 'E111-R09'];
  requireCondition(
    e111Owned.length === 10
      && e105Owned.length === 12
      && [...e111Mapped, ...e111RetainedMux].every(
        (id) => e111Owned.includes(id),
      )
      && e105Owned.every((id) => /^E105-R\d{2}$/u.test(id)),
    'frozen-residual-authority-mismatch',
    JSON.stringify({ e111Owned, e105Owned }),
  );
  const configAll = config.text;
  requireCondition(
    configAll.includes('sessionTtlMs: 7 * 24 * 60 * 60 * 1000')
      && configAll.includes('ticketTtlMs: 60 * 1000')
      && configAll.includes('pendingSocketTtlMs: 5 * 1000')
      && configAll.includes('maxPlayersPerWorldPerUser: 3')
      && configAll.includes('inventorySlots: 24'),
    'current-config-limit-mismatch',
    config.pin.id,
  );
  return {
    sourceIdentities: sourceIdentityRows,
    sourceIdentityCount: sourceIdentityRows.length,
    scannedBytes: entries.reduce(
      (sum, entry) => sum + entry.identity.bytes,
      0,
    ),
    anchorCount: anchors.length,
    anchors,
    protocolTokenAudit: {
      scopePinIds: CURRENT_SOURCE_PINS.map((row) => row.id),
      caseInsensitive: true,
      forbiddenWireTokens: forbiddenWireTokenRows,
      forbiddenWireTokensAbsent: forbiddenWireTokenRows.every(
        (row) => row.occurrences === 0,
      ),
      incidentalTokens: [
        {
          token: '0x8001',
          occurrences: incidental8001Rows[0].lines.length,
          files: incidental8001Rows,
          wireMagicOrOpcode: false,
          interpretation:
            'appearance.js uses 0x8001 as a two-handed weapon selector/bitmask branch value; it is not the original wire framing or an opcode token.',
        },
      ],
      literalJsonProtocolTypes: literalProtocolTypes,
      positiveTokenChecks,
      rawOriginalWirePresent: false,
    },
    webLimits: {
      sessionTtlMs: CURRENT_CONFIG.sessionTtlMs,
      ticketTtlMs: CURRENT_CONFIG.ticketTtlMs,
      pendingSocketTtlMs: CURRENT_CONFIG.pendingSocketTtlMs,
      maxPlayersPerWorldPerUser: CURRENT_CONFIG.maxPlayersPerWorldPerUser,
      inventorySlots: CURRENT_CONFIG.inventorySlots,
      maxMessageBytes: CURRENT_CONFIG.maxMessageBytes,
    },
    authAndSession: {
      passwordSaltBytes: 16,
      passwordScryptKeyBytes: 64,
      passwordComparison: 'timingSafeEqual',
      sessionTokenRandomBytes: 32,
      sessionTokenEncoding: 'base64url',
      sessionStoredAsSha256: true,
      ticketTokenRandomBytes: 32,
      ticketTokenEncoding: 'base64url',
      ticketStoredAsSha256: true,
      ticketRedeemTransaction: 'BEGIN IMMEDIATE',
      ticketSingleUseUpdate:
        'UPDATE tickets SET redeemed_at = ? WHERE token_hash = ? AND redeemed_at IS NULL',
    },
    roster: {
      sqlOrder: 'created_at ASC, id ASC',
      uiOrder:
        'non-legacy first, then parent createdAt descending; legacy rows last',
      quotaPredicate: 'initial_state_json IS NOT NULL',
      maxCharactersPerUserPerWorld: 3,
      characterName:
        'NFC + trim; 2..12 Unicode code points; ^[\\p{L}\\p{N}_·-]+$',
      duplicateNameScope: 'world_id + name',
      presetColorRequired: true,
      presetColorCount: 6,
      hardDeleteOffline: true,
      hardDeleteSql:
        'DELETE FROM characters WHERE id = ? AND user_id = ?',
    },
    createAndDelete: {
      rejectsClientWorldId: true,
      worldIdErrorCode: 'WORLD_SELECTION_NOT_ALLOWED',
      rejectsClientPosition: true,
      positionErrorCode: 'CLIENT_POSITION_NOT_ALLOWED',
      optionalStarterVillageSelection: true,
      starterVillageChoiceCount: 3,
      serverDerivesWorldFromStarter: true,
      deleteOnlineGate: true,
      deleteOnlineStatusCode: 409,
      deleteOnlineErrorCode: 'CHARACTER_ONLINE',
      offlineDeleteIsHardSqlDelete: true,
    },
    ticketAndRealtime: {
      ticketEndpoints: ['POST /api/tickets'],
      initialSocketMessageType: 'session.redeem',
      duplicateOnlineStatusCode: 409,
      duplicateOnlineErrorCode: 'CHARACTER_ONLINE',
      readyMessageType: 'session.ready',
      arrivalMessageType: 'travel.arrived',
      transport: 'versioned JSON WebSocket envelope v=1',
      originalOpcode8027Present: false,
      originalOpcode003aPresent: false,
      originalArcaneWireHandoffUsed: false,
    },
    worlds: {
      source: 'single-process worlds.values() summaries plus hub.onlineCount(world.id)',
      singleProcessMap: true,
      accountdOrExternalZonedHandoffPresent: false,
    },
    starterVillages,
    appearanceAndStageWiring: {
      defaultItemResolverPinId: 'character-init-js',
      basePresetArchivePinId: 'lookcode-presets-js',
      derivedAppearancePinId: 'character-appearance-js',
      faceAccessorPinId: 'character-assets-js',
      rendererPinId: 'world-renderer-js',
      stagePinId: 'character-stage-js',
      basePresetRuntimeApplied: false,
      basePresetNotAppliedReason:
        'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
      faceMaterialShapeName: CHARACTER_FACE_MATERIAL_SHAPE_NAME,
      relayStages: [
        'GET /api/characters/:id/stage derives appearance and world',
        'game-app fetches stage data and calls lobbyStage.show',
        'character-stage builds actor, resolves face and enters renderer',
        'world-renderer marks Head as face material and overrides its base texture',
      ],
      runtimeVisualEquivalenceClaimed: false,
    },
    frozenAuthorityMapping: {
      e111: {
        ownedResidualIds: e111Owned,
        mappedResidualIds: e111Mapped,
        retainedMuxResidualIds: e111RetainedMux,
        mappedResidualCount: e111Mapped.length,
        retainedMuxResidualCount: e111RetainedMux.length,
      },
      e105: {
        ownedResidualIds: e105Owned,
        referencedByE189R07: [
          'E105-R01',
          'E105-R02',
          'E105-R03',
          'E105-R04',
          'E105-R06',
          'E105-R07',
          'E105-R08',
          'E105-R09',
          'E105-R12',
        ],
        highlighted: {
          'E105-R07': 'original/Web eye and face close-up pixel acceptance',
          'E105-R09': 'TObjects independent equipment join and internal material slots',
          'E105-R12': 'static contract has not become Web runtime acceptance',
        },
      },
      e87: {
        residualId: 'RR01U06-E87-R01',
        mappedToE189: 'E189-R02',
        gap:
          'Server-list constructor logical buffers are known; live wire framing/queue prefix remains unobserved.',
      },
    },
    boundaryFacts: {
      currentWebEmitsOriginalBinaryProtocol: false,
      currentWebUsesJsonEnvelope: true,
      currentWebServerListEquivalentPresent: false,
      currentWebCharacterLimit: 3,
      currentWebDeletePersistence: 'hard-delete',
      currentWebStarterVillageCount: 3,
      currentWebLobbyStageStaticWiringPresent: true,
      originalClientConsumptionObserved: false,
    },
  };
}

export const E189_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E189-R01',
    area: 'login-gui-resource-focus-redraw',
    title: 'Original login GUI, resource mapping, focus, redraw and retry behavior',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E111-R01', 'E189-G01']),
    detail:
      'The frozen E111/E87 login response vectors reconcile offsets, lengths, timers and known result codes, but do not resolve the +0x08 64-byte ownership conflict or observe original resource-ID, focus, redraw and retry behavior.',
  }),
  Object.freeze({
    id: 'E189-R02',
    area: 'server-channel-ui-original-wire-handoff',
    title: 'Original server/channel selection UI, framing and accountd-to-zoned handoff',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze([
      'E111-R08',
      'E111-R09',
      'RR01U06-E87-R01',
      'E189-G04',
    ]),
    detail:
      'E87 records logical server-list buffers while RR01U06-E87-R01 retains the live framing/queue-prefix gap. Current Web code has no original server-list wire equivalent or accountd-to-zoned handoff; it exposes a single-process JSON worlds map.',
  }),
  Object.freeze({
    id: 'E189-R03',
    area: 'create-delete-unobserved-bytes-timecode-ui-refresh',
    title: 'Create/delete unobserved bytes, timecode, resource 0x15 and roster refresh',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E111-R02', 'E111-R05', 'E189-G02', 'E189-G05']),
    detail:
      'Client create/delete builders leave header timecode bytes unmodelled; delete trailing bytes, the create +0x54..+0x5b overlap and the resource-0x15 early-return gate plus UI rebuild at 0x00435ae0 remain unobserved.',
  }),
  Object.freeze({
    id: 'E189-R04',
    area: 'mysql-failure-concurrency-url-sql',
    title: 'Original MySQL failure domains, concurrency, URL and SQL defect impact',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E111-R03', 'E111-R04']),
    detail:
      'Static protocol analysis does not establish live reachability or impact of original MySQL failure domains, affected-row races, connection URLs and validation defects; the current Web SQLite behavior is not original runtime evidence.',
  }),
  Object.freeze({
    id: 'E189-R05',
    area: 'roster-limit-persistence-name-scope-offset-collision',
    title: 'Reconcile original five-slot roster with Web limits, hard delete and name scope',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E111-R06', 'E189-G03']),
    detail:
      'The original client compacts five roster slots and assigns conflicting meaning to slot+0x0c; current Web allows three characters per user/world, hard-deletes rows and scopes duplicate names per world, with no live capture reconciling those contracts.',
  }),
  Object.freeze({
    id: 'E189-R06',
    area: 'model-equipment-lobby-enter-world-consumption',
    title: 'Original model, equipment, default-item and lobby-to-world consumption parity',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E111-R06', 'E111-R10', 'E105-R09', 'E105-R12']),
    detail:
      'Current Web resolves all 192 race/class/gender default combinations and wires a static lobby stage, but original model/equipment/default-item consumption and enter-world transition behavior are not observed, and base lookcode presets remain runtime-unapplied.',
  }),
  Object.freeze({
    id: 'E189-R07',
    area: 'face-selector-head-ears-color-alpha-tobjects-pixels',
    title: 'Close E105 face selector, Head/Ears, color, alpha, TObjects and pixel gaps',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze([
      'E105-R01',
      'E105-R02',
      'E105-R03',
      'E105-R04',
      'E105-R06',
      'E105-R07',
      'E105-R08',
      'E105-R09',
      'E105-R12',
    ]),
    detail:
      'The 39 face pages, 11 model definitions and 88 empty eye dummies are structurally verified, but selector ambiguity, Ears UV behavior, face/body color semantics, alpha composition, TObjects/equipment joins and original-vs-Web pixel acceptance stay open.',
  }),
  Object.freeze({
    id: 'E189-R08',
    area: 'original-client-browser-wire-state-pixel-acceptance',
    title: 'Establish original-client, browser, wire, state and pixel acceptance',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    relatedIds: Object.freeze(['E105-R07', 'E105-R12']),
    detail:
      'This round is static binary/archive/source recomputation plus deterministic vectors. It runs no original client, Web server, browser, database, network or pixel comparison and therefore cannot accept runtime, wire or visual parity.',
  }),
]);

export const E189_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E189-I01',
    residualId: 'E189-R01',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Capture the original login flow across success, retry, resource-message and error branches, preserving focused control, redraw/resource IDs, timer transitions and the exact +0x08 field used by each downstream consumer.',
    acceptanceEvidence: [
      'Recorded original-client captures for successful login, UID-zero retry, resource message and each mapped error family.',
      'Annotated resource/focus/timer trace reconciled with E111 and E87 response offsets.',
    ],
  }),
  Object.freeze({
    id: 'E189-I02',
    residualId: 'E189-R02',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Separate the original server/channel UI contract and accountd-to-zoned handoff from current Web JSON worlds; close live framing/queue-prefix semantics without claiming the Web map is wire-compatible.',
    acceptanceEvidence: [
      'Original server-list request/response capture closing RR01U06-E87-R01 and the 0x8023/0x0037/0x003b flows.',
      'Documented accountd-to-zoned handoff and current Web non-equivalence boundary.',
    ],
  }),
  Object.freeze({
    id: 'E189-I03',
    residualId: 'E189-R03',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Resolve header timecode, delete trailing bytes, create +0x54..+0x5b overlap, resource-0x15 missing behavior and roster rebuild timing from live original captures before adding client wire emulation.',
    acceptanceEvidence: [
      'Create/delete request captures with deterministic timecode bytes and full unobserved tail bytes.',
      'Resource-0x15 present/missing UI transition captures and renumbered five-slot roster observations.',
    ],
  }),
  Object.freeze({
    id: 'E189-I04',
    residualId: 'E189-R04',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Establish original database failure-domain, transaction, affected-row and connection behavior before translating any recorded defect into product logic; keep current SQLite semantics explicitly separate.',
    acceptanceEvidence: [
      'Controlled failure and concurrency observations against the original persistence boundary.',
      'Mapping from observed database results to login/create/delete response codes and recovery behavior.',
    ],
  }),
  Object.freeze({
    id: 'E189-I05',
    residualId: 'E189-R05',
    status: 'open-needs-product-or-runtime-decision',
    owner: 'unassigned',
    requirement:
      'Adopt an explicit product decision reconciling original five-slot compaction, slot+0x0c ownership, Web three-per-world quota predicates, hard delete and world-scoped names, backed by accepted captures.',
    acceptanceEvidence: [
      'Roster/delete capture resolving slot+0x0c and five-slot compaction.',
      'Documented migration/equivalence tests for quota, legacy rows, duplicate names and deletion persistence.',
    ],
  }),
  Object.freeze({
    id: 'E189-I06',
    residualId: 'E189-R06',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Trace original default-item, equipment, lookcode preset and lobby/model consumption through enter-world, then close or explicitly gate the current static Web relay against that evidence.',
    acceptanceEvidence: [
      'Original-client trace for representative race/class/gender combinations from creation through lobby and world entry.',
      'Structured comparison against all 192 Web matrix rows and the 22-NIF package census.',
    ],
  }),
  Object.freeze({
    id: 'E189-I07',
    residualId: 'E189-R07',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Close E105 selector, Head/Ears UV, color default/clear, alpha/material, TObjects joins and pixel acceptance before asserting face or equipment rendering parity.',
    acceptanceEvidence: [
      'Close-up original-vs-Web captures covering every face family, Head/Ears boundary, color variants and blended material cases.',
      'Equipment/TObjects join fixture proving model, texture and material-slot resolution.',
    ],
  }),
  Object.freeze({
    id: 'E189-I08',
    residualId: 'E189-R08',
    status: 'open-needs-original-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Build a versioned original-client/browser/wire/state/pixel harness; static vectors and source recomputation remain unit evidence only and cannot satisfy final acceptance.',
    acceptanceEvidence: [
      'Matched original-client and browser sessions with pinned binaries, source revisions, fixtures and environment details.',
      'Saved wire/state/image diffs plus a signed acceptance verdict per residual.',
    ],
  }),
]);

export const E189_DEPENDENCY_ORDER = Object.freeze([
  Object.freeze({
    order: 1,
    stage: 'freeze-identities',
    requirementIds: Object.freeze([
      'E189-I01',
      'E189-I02',
      'E189-I03',
      'E189-I04',
      'E189-I05',
      'E189-I06',
      'E189-I07',
      'E189-I08',
    ]),
    description:
      'Keep all 44 pins, 101 source anchors, six artifact hashes and frozen E111/E105/E87 contracts immutable before any runtime experiment or product change.',
  }),
  Object.freeze({
    order: 2,
    stage: 'login-and-roster-captures',
    requirementIds: Object.freeze(['E189-I01', 'E189-I02', 'E189-I03', 'E189-I05']),
    description:
      'Resolve login field ownership, GUI/resource behavior, server-list framing and create/delete/roster bytes before mapping any current Web workflow to the original experience.',
  }),
  Object.freeze({
    order: 3,
    stage: 'persistence-and-quota-decisions',
    requirementIds: Object.freeze(['E189-I04', 'E189-I05']),
    description:
      'Record original database failure/concurrency behavior and make an explicit accepted product decision for quota, name scope and deletion persistence.',
  }),
  Object.freeze({
    order: 4,
    stage: 'model-and-equipment-trace',
    requirementIds: Object.freeze(['E189-I06', 'E189-I07']),
    description:
      'Trace original default items, equipment, presets and model consumption through lobby and world entry, reconciling them with the 192-case/22-NIF static census.',
  }),
  Object.freeze({
    order: 5,
    stage: 'face-material-and-objects',
    requirementIds: Object.freeze(['E189-I07']),
    description:
      'Close E105 selector, Head/Ears, colors, alpha and TObjects joins before using visual comparisons as acceptance evidence.',
  }),
  Object.freeze({
    order: 6,
    stage: 'wire-state-runtime-harness',
    requirementIds: Object.freeze(['E189-I02', 'E189-I08']),
    description:
      'Stand up a versioned harness that records original-client and Web/browser wire, state and visual outputs under matched fixtures.',
  }),
  Object.freeze({
    order: 7,
    stage: 'pixel-and-runtime-acceptance',
    requirementIds: Object.freeze(['E189-I06', 'E189-I07', 'E189-I08']),
    description:
      'Evaluate every open residual against captured evidence and explicit pass/fail criteria; do not convert static recomputation into runtime closure.',
  }),
  Object.freeze({
    order: 8,
    stage: 'refreeze-and-readback',
    requirementIds: Object.freeze([
      'E189-I01',
      'E189-I02',
      'E189-I03',
      'E189-I04',
      'E189-I05',
      'E189-I06',
      'E189-I07',
      'E189-I08',
    ]),
    description:
      'Re-run all readbacks, update pins only through an explicit later evidence round and keep the report outside the six-file output set.',
  }),
]);

export const E189_PROHIBITED_CLAIMS = Object.freeze([
  Object.freeze({
    id: 'E189-P01',
    claim: 'Current Web JSON WebSocket messages, session tickets or a single-process worlds map implement the original binary protocol.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E189-P02',
    claim: 'The 192-case appearance matrix or 22-NIF structural census proves original-client or browser visual/runtime parity.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E189-P03',
    claim: 'E189 resolves the +0x08 username/certification label conflict, create/delete unobserved bytes or slot+0x0c collision.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E189-P04',
    claim: 'RR01U06-E87-R01 is closed or current Web contains a server-list/accountd-zoned handoff equivalent.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E189-P05',
    claim: 'Current Web three-per-world quota, hard delete and name scope are established original database semantics.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E189-P06',
    claim: '88 eye dummies, 39 face pages or 192 resolved appearance rows close E105 selector, material or pixel residuals.',
    prohibited: true,
  }),
]);

export const E189_ACCEPTANCE_COMMANDS = Object.freeze([
  'node --check gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs',
  'node --check gayax-web/test/e189-login-lobby-roster-enter-world.test.js',
  'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs --write',
  'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs --verify',
  'node gayax-web/scripts/verify-e189-login-lobby-roster-enter-world.mjs',
  'node --test --test-reporter=spec gayax-web/test/e189-login-lobby-roster-enter-world.test.js',
]);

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
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

export function buildInputPinsDocument({ pinned }) {
  const primaryPins = PRIMARY_INPUT_PINS.map(
    (inputPin) => pinned.byId[inputPin.id].identity,
  );
  const currentSourcePins = CURRENT_SOURCE_PINS.map(
    (inputPin) => pinned.byId[inputPin.id].identity,
  );
  const primaryPinsSha256 = sha256(stableJson(primaryPins));
  const currentSourcePinsSha256 = sha256(stableJson(currentSourcePins));
  requireCondition(
    primaryPins.length === 29
      && currentSourcePins.length === 15
      && INPUT_PINS.length === 44
      && primaryPins.every((pin) => pin.matched === true)
      && currentSourcePins.every((pin) => pin.matched === true),
    'input-pin-document-mismatch',
    `${primaryPins.length}/${currentSourcePins.length}`,
  );
  return {
    ...artifactBase(
      'input-pins.json',
      'input-pins',
      'Freeze the 29 original/static primary inputs and 15 current Web source inputs as two separate fail-closed pin groups.',
    ),
    primaryPinCount: primaryPins.length,
    primaryPins,
    primaryPinsSha256,
    currentSourcePinCount: currentSourcePins.length,
    currentSourcePins,
    currentSourcePinsSha256,
    totalPinCount: primaryPins.length + currentSourcePins.length,
    allPrimaryPinsMatched: true,
    allCurrentSourcePinsMatched: true,
    matchingRule: {
      bytes: true,
      lines: true,
      sha256: true,
      failClosed: true,
      primaryAndCurrentSourceSeparate: true,
      pathTraversalAllowed: false,
    },
  };
}

export function buildLoginChannelStateContractDocument({
  pinned,
  binaryAnalysis,
  frozenProtocolEvidence,
  grsContracts,
  protocolVectors,
  currentSourceAudit,
}) {
  return {
    ...artifactBase(
      'login-channel-state-contract.json',
      'login-channel-state-contract',
      'Bind original PE32 protocol spans, frozen E111/E105/E87 boundaries, GRS resource vectors, synthetic wire models and the current Web login/channel/roster/enter-world source audit.',
    ),
    clientBinary: pinned.byId['client-binary'].identity,
    binaryAnalysis,
    frozenProtocolEvidence,
    grsResources: {
      archives: grsContracts.archives,
      totals: grsContracts.totals,
      loginUiVectors: grsContracts.loginUiVectors,
    },
    protocolVectors,
    currentWebAudit: currentSourceAudit,
    boundary: {
      originalStaticProtocolFactsClosed: true,
      currentWebSourceAuditClosed: true,
      syntheticVectorsAreLiveCaptures: false,
      originalWireFramingClosed: false,
      originalLoginGuiRuntimeClosed: false,
      originalDatabaseRuntimeClosed: false,
      runtimeClaim: false,
    },
    evidenceGrade:
      'A-static-binary-and-archive; B-synthetic-models; C-open-original-runtime',
  };
}

export function buildCharacterRosterAppearanceContractDocument({
  appearanceContract,
  currentSourceAudit,
  grsContracts,
}) {
  return {
    ...artifactBase(
      'character-roster-appearance-contract.json',
      'character-roster-appearance-contract',
      'Recompute all 192 race/class/gender appearance resolutions, face-page supply and the 22-player-NIF structural census while preserving open E105/runtime boundaries.',
    ),
    currentWebRoster: currentSourceAudit.roster,
    currentWebCreateAndDelete: currentSourceAudit.createAndDelete,
    starterVillages: currentSourceAudit.starterVillages,
    grsCharacterArchives: {
      archives: grsContracts.archives.filter((row) => [
        'player-hq-grs',
        'player-mq-grs',
        'textures-png-grs',
        'textures-dds-grs',
        'item-grs',
        'item-png-grs',
        'item-dds-grs',
      ].includes(row.pinId)),
    },
    facePages: appearanceContract.facePages,
    appearanceMatrix: appearanceContract.matrix,
    nativePlayerNifCensus: appearanceContract.nativeCensus,
    currentWebAppearanceAndStage: {
      ...currentSourceAudit.appearanceAndStageWiring,
      sourceAuditDocument: 'login-channel-state-contract.json',
      sourceAnchorCount: currentSourceAudit.anchorCount,
      sourceIdentityCount: currentSourceAudit.sourceIdentityCount,
    },
    currentWebBoundary: appearanceContract.currentWebBoundary,
    boundary: {
      fullDefaultMatrixResolvedStatically: true,
      facePageSupplyVerified: true,
      playerNifStructureVerified: true,
      allEyeDummiesVerified: true,
      originalModelConsumptionObserved: false,
      originalEquipmentConsumptionObserved: false,
      basePresetRuntimeApplied: false,
      faceColorBucketProduced: false,
      visualRuntimeParityClaimed: false,
      currentLobbyStageWiringIsStaticOnly: true,
    },
    evidenceGrade:
      'A-static-matrix-and-NIF; C-open-model-material-runtime-and-pixels',
  };
}

export function buildImplementationContract({
  currentSourceAudit,
  appearanceContract,
}) {
  const residualById = Object.fromEntries(
    E189_RESIDUALS.map((row) => [row.id, row]),
  );
  for (const requirement of E189_IMPLEMENTATION_REQUIREMENTS) {
    requireCondition(
      residualById[requirement.residualId] !== undefined,
      'implementation-contract-mismatch',
      `unknown residual ${requirement.residualId}`,
    );
  }
  const openResidualCount = E189_RESIDUALS.filter(
    (row) => row.status === 'open',
  ).length;
  return {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Separate verified static protocol/source/census facts from eight open implementation residuals, one-to-one requirements, dependency order, prohibited claims and acceptance commands.',
    ),
    staticState: {
      peSpansRecomputed: 5,
      binaryAnchorsRecomputed: 29,
      frozenBoundaryChecksPassed: 14,
      grsArchivesRecomputed: 13,
      grsEntriesMd5Matched: 1089,
      appearanceCasesResolved: appearanceContract.matrix.caseCount,
      playerNifsParsed: appearanceContract.nativeCensus.aggregate.nifCount,
      currentSourcePinsAudited: currentSourceAudit.sourceIdentityCount,
      currentSourceAnchorsMatched: currentSourceAudit.anchorCount,
      forbiddenWireTokenCount: currentSourceAudit.protocolTokenAudit
        .forbiddenWireTokens.length,
      forbiddenWireTokensFound: 0,
      currentWebOriginalWireImplemented: false,
      currentWebJsonEnvelopeImplemented: true,
      currentWebLobbyStageStaticWiringPresent: true,
      basePresetRuntimeApplied: false,
      originalClientExecuted: false,
      browserExecuted: false,
      pixelComparisonExecuted: false,
    },
    frozenAuthorityMapping: currentSourceAudit.frozenAuthorityMapping,
    currentWebBoundary: currentSourceAudit.boundaryFacts,
    residuals: E189_RESIDUALS.map((row) => ({
      ...row,
      relatedIds: [...row.relatedIds],
    })),
    residualSummary: {
      total: E189_RESIDUALS.length,
      open: openResidualCount,
      closed: E189_RESIDUALS.length - openResidualCount,
      runtimeClosedCount: 0,
      acceptanceStatus: 'not-accepted',
    },
    implementationRequirements: E189_IMPLEMENTATION_REQUIREMENTS.map(
      (row) => ({
        ...row,
        acceptanceEvidence: [...row.acceptanceEvidence],
      }),
    ),
    implementationOrder: E189_DEPENDENCY_ORDER.map((row) => ({
      ...row,
      requirementIds: [...row.requirementIds],
    })),
    prohibitedClaims: E189_PROHIBITED_CLAIMS.map((row) => ({ ...row })),
    acceptanceCommands: [...E189_ACCEPTANCE_COMMANDS],
    grades: {
      staticBinaryAndArchiveFacts: 'A',
      currentSourceStaticAudit: 'A-static-source',
      defaultMatrixAndNifCensus: 'A-static-recomputation',
      syntheticProtocolModels: 'B-synthetic',
      originalRuntimeWireAndPixelAcceptance: 'C-open',
      overall: 'C',
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    runtimeClaim: false,
  };
}

export function buildTotals({
  pinned,
  currentSourceAudit,
  binaryAnalysis,
  frozenProtocolEvidence,
  grsContracts,
  protocolVectors,
  appearanceContract,
  implementationContract,
}) {
  return {
    primaryInputPins: PRIMARY_INPUT_PINS.length,
    currentSourcePins: CURRENT_SOURCE_PINS.length,
    totalInputPins: INPUT_PINS.length,
    peSpans: binaryAnalysis.spanCount,
    peAnchors: binaryAnalysis.anchorCount,
    frozenProtocolChecks: frozenProtocolEvidence.checks.length,
    grsArchives: grsContracts.totals.archiveCount,
    grsEntries: grsContracts.totals.entryCount,
    grsDecodedBytes: grsContracts.totals.decodedBytes,
    grsMd5Matched: grsContracts.totals.md5Matched,
    loginUiVectors: grsContracts.totals.loginUiVectorCount,
    protocolResponseVectors:
      protocolVectors.enterWorld.responseVectors.length,
    protocolLoginStateModels: protocolVectors.login.stateModels.length,
    protocolBoundaryGaps: protocolVectors.boundaryGaps.length,
    sourceAnchors: currentSourceAudit.anchorCount,
    currentSourceBytes: currentSourceAudit.scannedBytes,
    appearanceMatrixCases: appearanceContract.matrix.caseCount,
    facePages: appearanceContract.facePages.pageCount,
    faceDirectPngEntries:
      appearanceContract.facePages.directPngEntryCount,
    faceDdsFallbackCount: appearanceContract.facePages.ddsFallbackCount,
    playerNifs: appearanceContract.nativeCensus.aggregate.nifCount,
    playerNifBlocks:
      appearanceContract.nativeCensus.aggregate.blockCount,
    playerNifParsedBlocks:
      appearanceContract.nativeCensus.aggregate.parsedBlockCount,
    playerNifRawOnlyBlocks:
      appearanceContract.nativeCensus.aggregate.rawOnlyBlockCount,
    playerNifShapes:
      appearanceContract.nativeCensus.aggregate.shapeCount,
    playerNifLodNodes:
      appearanceContract.nativeCensus.aggregate.lodNodeCount,
    playerNifLodLevels:
      appearanceContract.nativeCensus.aggregate.lodLevelCount,
    playerEyeDummyNodes:
      appearanceContract.nativeCensus.aggregate.eyeNodeBlockInstances,
    openResiduals: implementationContract.residualSummary.open,
    implementationRequirements:
      implementationContract.implementationRequirements.length,
    prohibitedClaims: implementationContract.prohibitedClaims.length,
    pinnedBytes: pinned.entries.reduce(
      (sum, entry) => sum + entry.identity.bytes,
      0,
    ),
  };
}

export function buildEvidenceDocument({
  pinned,
  inputPinsDocument,
  loginContract,
  appearanceContract,
  implementationContract,
  totals,
}) {
  const sourceAudit = loginContract.currentWebAudit;
  return {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Summarize the E189 static recomputation, cross-document closure boundaries, input identities, open residuals and report exclusion.',
    ),
    readonlyBoundary: { ...READONLY_BOUNDARY },
    inputSummary: {
      primaryPinCount: inputPinsDocument.primaryPinCount,
      primaryPinsSha256: inputPinsDocument.primaryPinsSha256,
      currentSourcePinCount: inputPinsDocument.currentSourcePinCount,
      currentSourcePinsSha256:
        inputPinsDocument.currentSourcePinsSha256,
      totalPinCount: inputPinsDocument.totalPinCount,
      allPinsMatched: true,
      pinnedBytes: pinned.entries.reduce(
        (sum, entry) => sum + entry.identity.bytes,
        0,
      ),
    },
    protocolSummary: {
      clientBinary: loginContract.clientBinary,
      peIdentityMatched: loginContract.binaryAnalysis.identityMatched,
      sectionCount: loginContract.binaryAnalysis.pe.sectionCount,
      spanCount: loginContract.binaryAnalysis.spanCount,
      anchorCount: loginContract.binaryAnalysis.anchorCount,
      frozenChecks: loginContract.frozenProtocolEvidence.checks.length,
      frozenAllPassed: loginContract.frozenProtocolEvidence.checks.every(
        (row) => row.passed === true,
      ),
      grsArchives: loginContract.grsResources.totals.archiveCount,
      grsEntries: loginContract.grsResources.totals.entryCount,
      grsDecodedBytes:
        loginContract.grsResources.totals.decodedBytes,
      grsMd5Matched: loginContract.grsResources.totals.md5Matched,
      loginUiVectors:
        loginContract.grsResources.totals.loginUiVectorCount,
      responseVectorCount:
        loginContract.protocolVectors.enterWorld.responseVectors.length,
      boundaryGapIds: loginContract.protocolVectors.boundaryGaps.map(
        (row) => row.id,
      ),
      syntheticOnly: true,
      runtimeCapture: false,
    },
    currentSourceSummary: {
      sourceCount: sourceAudit.sourceIdentityCount,
      scannedBytes: sourceAudit.scannedBytes,
      anchorCount: sourceAudit.anchorCount,
      forbiddenWireTokensChecked:
        sourceAudit.protocolTokenAudit.forbiddenWireTokens.length,
      forbiddenWireTokensFound: 0,
      incidental0x8001Count:
        sourceAudit.protocolTokenAudit.incidentalTokens[0].occurrences,
      incidental0x8001IsWireToken: false,
      jsonProtocolTypes:
        sourceAudit.protocolTokenAudit.literalJsonProtocolTypes.map(
          (row) => ({
            token: row.token,
            occurrences: row.occurrences,
          }),
        ),
      currentWebEmitsOriginalBinaryProtocol: false,
      currentWebUsesJsonEnvelope: true,
      worldsSource: sourceAudit.worlds.source,
      accountdOrExternalZonedHandoffPresent: false,
    },
    appearanceSummary: {
      matrixCases: appearanceContract.matrix.caseCount,
      axes: appearanceContract.matrix.axes,
      allAppearanceResolved:
        appearanceContract.matrix.allAppearanceResolved,
      allModelResolved: appearanceContract.matrix.allModelResolved,
      allFaceSelectionResolved:
        appearanceContract.matrix.allFaceSelectionResolved,
      allFaceTextureResolved:
        appearanceContract.matrix.allFaceTextureResolved,
      allBasePresetRuntimeAppliedFalse:
        appearanceContract.matrix.allBasePresetRuntimeAppliedFalse,
      allFaceColorBucketsEmpty:
        appearanceContract.matrix.allFaceColorBucketsEmpty,
      facePages: appearanceContract.facePages.pageCount,
      directPngEntries:
        appearanceContract.facePages.directPngEntryCount,
      ddsFallbackCount: appearanceContract.facePages.ddsFallbackCount,
      playerNifs: appearanceContract.nativeCensus.aggregate.nifCount,
      playerNifBlocks:
        appearanceContract.nativeCensus.aggregate.blockCount,
      parsedBlocks:
        appearanceContract.nativeCensus.aggregate.parsedBlockCount,
      rawOnlyBlocks:
        appearanceContract.nativeCensus.aggregate.rawOnlyBlockCount,
      shapes: appearanceContract.nativeCensus.aggregate.shapeCount,
      lodNodes:
        appearanceContract.nativeCensus.aggregate.lodNodeCount,
      lodLevels:
        appearanceContract.nativeCensus.aggregate.lodLevelCount,
      eyeDummyNodes:
        appearanceContract.nativeCensus.aggregate.eyeNodeBlockInstances,
      standaloneEyeShapes:
        appearanceContract.nativeCensus.aggregate.standaloneEyeShapeCount,
      currentWebOriginalVisualParityClaimed: false,
    },
    residualSummary: { ...implementationContract.residualSummary },
    historicalCorrections: [
      {
        id: 'E189-C01',
        area: 'login-response-0x08-label-conflict',
        correction:
          'E111 and E87 agree on the +0x08 64-byte region and 88-byte response buffer, but label it certificationKey versus username; E189 preserves the conflict as G01/R01.',
      },
      {
        id: 'E189-C02',
        area: 'create-delete-unobserved-bytes',
        correction:
          'Synthetic create/delete vectors make header timecode and trailing bytes explicit zeros/placeholders; they do not prove live bytes, resource-0x15 behavior or UI refresh.',
      },
      {
        id: 'E189-C03',
        area: 'roster-slot-offset-collision',
        correction:
          'Delete-response code reads CharID at slot+0x0c while roster prose describes a u16 language tag there; E189 does not force either interpretation.',
      },
      {
        id: 'E189-C04',
        area: 'server-list-framing-gap',
        correction:
          'E87 logical buffers are not live framed packets; RR01U06-E87-R01 stays open and current Web JSON worlds are not an accountd-zoned wire substitute.',
      },
      {
        id: 'E189-C05',
        area: 'web-source-vs-original-wire',
        correction:
          'Current Web sources contain session.redeem/session.ready/travel.arrived JSON types and no original magic/timecode/opcode tokens; the incidental 0x8001 weapon selector is not wire evidence.',
      },
      {
        id: 'E189-C06',
        area: 'static-resolution-vs-runtime-consumption',
        correction:
          'The 192/192 static appearance matrix and 22-NIF eye census establish resolution and structure only; base presets remain runtime-unapplied, face color buckets stay empty and pixel/model consumption remains open.',
      },
    ],
    grades: {
      clientBinaryAndFrozenContracts: 'A',
      grsArchiveMd5AndResourceVectors: 'A',
      currentWebSourceAudit: 'A-static-source',
      appearanceMatrixAndNifCensus: 'A-static-recomputation',
      syntheticWireModels: 'B-synthetic',
      originalRuntimeWireVisualPixelEquivalence: 'C-open',
      overall: 'C',
    },
    gradingPolicy: {
      staticFactsSeparatedFromRuntime: true,
      syntheticVectorsNotCaptures: true,
      runtimeClaim: false,
    },
    closureSummary: {
      binaryProtocolStaticRecomputationClosed: true,
      grsResourceVectorsClosed: true,
      currentWebSourceStaticAuditClosed: true,
      defaultAppearanceMatrixResolvedStatically: true,
      playerNifStructuralCensusClosed: true,
      originalLoginGuiRuntimeClosed: false,
      originalServerChannelAndWireClosed: false,
      createDeleteLiveBytesAndResourceUiClosed: false,
      originalMysqlFailureConcurrencyClosed: false,
      rosterFiveSlotAndWebParityClosed: false,
      originalModelEquipmentConsumptionClosed: false,
      e105MaterialSelectorColorTobjectsPixelsClosed: false,
      originalClientBrowserWireStatePixelAcceptanceClosed: false,
      runtimeClaim: false,
    },
    outputSet: {
      logicalRoot: OUTPUT_LOGICAL_ROOT,
      files: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      fileCount: OUTPUT_NAMES.length,
      contentFileCount: CONTENT_OUTPUT_NAMES.length,
      reportOutsideOutputSet: true,
    },
    boundaryGaps: loginContract.protocolVectors.boundaryGaps.map(
      (row) => ({ ...row }),
    ),
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

function commonMetadataMatches(document, fileName, artifact) {
  return Boolean(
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
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && typeof document?.purpose === 'string'
      && document.purpose.length > 0,
  );
}

export function verifyArtifactInvariants({
  evidence,
  inputPinsDocument,
  loginContract,
  appearanceContract,
  implementationContract,
}) {
  const checks = [];
  const check = (assertion, condition, detail = '') => {
    checks.push({
      id: `E189-A${String(checks.length + 1).padStart(3, '0')}`,
      assertion,
      passed: Boolean(condition),
      detail: condition ? '' : String(detail),
    });
  };

  check(
    'evidence metadata',
    commonMetadataMatches(evidence, 'evidence.json', 'evidence'),
  );
  check(
    'input-pins metadata',
    commonMetadataMatches(
      inputPinsDocument,
      'input-pins.json',
      'input-pins',
    ),
  );
  check(
    'login-channel metadata',
    commonMetadataMatches(
      loginContract,
      'login-channel-state-contract.json',
      'login-channel-state-contract',
    ),
  );
  check(
    'character-roster-appearance metadata',
    commonMetadataMatches(
      appearanceContract,
      'character-roster-appearance-contract.json',
      'character-roster-appearance-contract',
    ),
  );
  check(
    'implementation metadata',
    commonMetadataMatches(
      implementationContract,
      'implementation-contract.json',
      'implementation-contract',
    ),
  );
  check(
    'report excluded from six-file output set',
    evidence?.report?.path === REPORT_RELATIVE_PATH
      && evidence?.report?.outputSetMember === false
      && implementationContract?.report?.path === REPORT_RELATIVE_PATH
      && implementationContract?.report?.outputSetMember === false
      && evidence?.outputSet?.reportOutsideOutputSet === true,
  );
  check(
    'readonly boundary flags',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY)
      && READONLY_BOUNDARY.verifierStaticOnly === true
      && READONLY_BOUNDARY.runtimeClaim === false
      && READONLY_BOUNDARY.verifierNetworkUsed === false
      && READONLY_BOUNDARY.verifierDatabaseUsed === false
      && READONLY_BOUNDARY.verifierClientExecuted === false
      && READONLY_BOUNDARY.verifierServerExecuted === false
      && READONLY_BOUNDARY.verifierBrowserExecuted === false
      && READONLY_BOUNDARY.verifierOriginalClientObserved === false
      && READONLY_BOUNDARY.productCodeModifiedByVerifier === false
      && READONLY_BOUNDARY.gitWritePerformedByVerifier === false
      && READONLY_BOUNDARY.originalArchivesReadOnly === true,
  );
  check(
    'input pins exact split 29 and 15',
    inputPinsDocument?.primaryPinCount === 29
      && inputPinsDocument?.primaryPins?.length === 29
      && inputPinsDocument?.currentSourcePinCount === 15
      && inputPinsDocument?.currentSourcePins?.length === 15
      && inputPinsDocument?.totalPinCount === 44,
  );
  check(
    'input pins unique ids and paths',
    new Set(
      inputPinsDocument?.primaryPins?.map((pin) => pin.id),
    ).size === 29
      && new Set(
        inputPinsDocument?.primaryPins?.map((pin) => pin.path),
      ).size === 29
      && new Set(
        inputPinsDocument?.currentSourcePins?.map((pin) => pin.id),
      ).size === 15
      && new Set(
        inputPinsDocument?.currentSourcePins?.map((pin) => pin.path),
      ).size === 15
      && new Set(
        inputPinsDocument?.currentSourcePins?.map((pin) => pin.path),
      ).size === 15,
  );
  check(
    'input pins match exact frozen list order and hashes',
    sameJson(
      inputPinsDocument?.primaryPins?.map((pin) => pin.path),
      PRIMARY_INPUT_PINS.map((pin) => pin.path),
    )
      && sameJson(
        inputPinsDocument?.currentSourcePins?.map((pin) => pin.path),
        CURRENT_SOURCE_PINS.map((pin) => pin.path),
      )
      && inputPinsDocument?.primaryPinsSha256
        === sha256(stableJson(inputPinsDocument.primaryPins))
      && inputPinsDocument?.currentSourcePinsSha256
        === sha256(stableJson(inputPinsDocument.currentSourcePins)),
  );
  check(
    'input pins all matched and fail closed',
    inputPinsDocument?.allPrimaryPinsMatched === true
      && inputPinsDocument?.allCurrentSourcePinsMatched === true
      && inputPinsDocument?.primaryPins?.every((pin) => (
        pin.matched === true
          && /^[0-9a-f]{64}$/u.test(pin.sha256)
          && pin.bytes > 0
      ))
      && inputPinsDocument?.currentSourcePins?.every((pin) => (
        pin.matched === true
          && /^[0-9a-f]{64}$/u.test(pin.sha256)
          && pin.bytes > 0
      ))
      && inputPinsDocument?.matchingRule?.bytes === true
      && inputPinsDocument?.matchingRule?.lines === true
      && inputPinsDocument?.matchingRule?.sha256 === true
      && inputPinsDocument?.matchingRule?.failClosed === true
      && inputPinsDocument?.matchingRule?.pathTraversalAllowed === false,
  );
  check(
    'evidence input summary agrees with pins document',
    evidence?.inputSummary?.primaryPinCount === 29
      && evidence?.inputSummary?.currentSourcePinCount === 15
      && evidence?.inputSummary?.totalPinCount === 44
      && evidence?.inputSummary?.primaryPinsSha256
        === inputPinsDocument?.primaryPinsSha256
      && evidence?.inputSummary?.currentSourcePinsSha256
        === inputPinsDocument?.currentSourcePinsSha256
      && evidence?.inputSummary?.allPinsMatched === true,
  );
  check(
    'client PE32 identity and five sections',
    loginContract?.binaryAnalysis?.identityMatched === true
      && loginContract.binaryAnalysis.pe?.machineValue === 0x014c
      && loginContract.binaryAnalysis.pe?.optionalMagicValue === 0x010b
      && loginContract.binaryAnalysis.pe?.imageBase === '0x00400000'
      && loginContract.binaryAnalysis.pe?.entryPointVa === '0x00595bd0'
      && loginContract.binaryAnalysis.pe?.sizeOfImage === '0x004d2000'
      && loginContract.binaryAnalysis.pe?.sectionCount === 5
      && loginContract.binaryAnalysis.pe?.sections?.length === 5,
  );
  check(
    'five client spans and 29 binary anchors matched',
    loginContract?.binaryAnalysis?.spanCount === 5
      && loginContract.binaryAnalysis.spans?.length === 5
      && loginContract.binaryAnalysis.spans.every((row) => (
        row.bytes > 0
          && row.anchors.length > 0
          && /^[0-9a-f]{64}$/u.test(row.sha256)
      ))
      && loginContract.binaryAnalysis.anchorCount === 29
      && loginContract.binaryAnalysis.anchors?.length === 29
      && loginContract.binaryAnalysis.anchors.every((row) => (
        /^0x[0-9a-f]{8}$/u.test(row.virtualAddress)
          && /^[0-9a-f]+$/u.test(row.hex)
          && /^[0-9a-f]{64}$/u.test(row.sha256)
      )),
  );
  check(
    'fourteen frozen E111/E105/E87 protocol checks passed',
    loginContract?.frozenProtocolEvidence?.verified === true
      && loginContract.frozenProtocolEvidence.checks?.length === 14
      && loginContract.frozenProtocolEvidence.checks.every(
        (row) => row.passed === true,
      )
      && loginContract.frozenProtocolEvidence.inputIds?.length === 10,
  );
  check(
    'thirteen GRS archives 1089 entries and all MD5 matched',
    loginContract?.grsResources?.totals?.archiveCount === 13
      && loginContract.grsResources.archives?.length === 13
      && loginContract.grsResources.totals.entryCount === 1089
      && loginContract.grsResources.totals.decodedBytes === 121280150
      && loginContract.grsResources.totals.md5Matched === 1089
      && loginContract.grsResources.totals.allMd5Matched === true
      && loginContract.grsResources.archives.every((row) => (
        row.md5Matched === row.entryCount
          && row.allMd5Matched === true
          && row.decodedBytes > 0
      )),
  );
  check(
    'seven loginui resource vectors exact',
    loginContract?.grsResources?.totals?.loginUiVectorCount === 7
      && loginContract.grsResources.loginUiVectors?.length === 7
      && sameJson(
        loginContract.grsResources.loginUiVectors.map((row) => row.name),
        [
          '/server_list.bmp',
          '/login.bmp',
          '/makewindow.png',
          '/select.png',
          '/startzone.png',
          '/enterui.NIF',
          '/make_center.NIF',
        ],
      )
      && loginContract.grsResources.loginUiVectors.every((row) => (
        row.entryMd5Matched === true
          && row.bytes > 0
          && /^[0-9a-f]{64}$/u.test(row.sha256)
      )),
  );
  check(
    'login validation packet and fifteen state models',
    loginContract?.protocolVectors?.login?.packet?.bytes === 88
      && loginContract.protocolVectors.login.packet.headerHex
        === '8cb354003300aa55'
      && loginContract.protocolVectors.login.packet.uidOffset === 0x48
      && loginContract.protocolVectors.login.packet.resultOffset === 0x4c
      && loginContract.protocolVectors.login.packet.tailBytes === 7
      && loginContract.protocolVectors.login.packet
        .matchesFrozenE87FixtureWindow === true
      && loginContract.protocolVectors.login.stateModels?.length === 15
      && sameJson(
        loginContract.protocolVectors.login.stateModels.map((row) => row.kind),
        [
          'success',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'error',
          'resource-message',
          'error',
          'retry',
        ],
      ),
  );
  check(
    'create and delete request vectors retain unobserved bytes explicitly',
    loginContract?.protocolVectors?.create?.packet?.bytes === 96
      && loginContract.protocolVectors.create.packet.declaredLength === 0x5c
      && loginContract.protocolVectors.create.packet.opcode === '0x8341'
      && loginContract.protocolVectors.create.packet.timecode === '0x0000'
      && loginContract.protocolVectors.create.packet.asciiNameOffset === 0x21
      && loginContract.protocolVectors.create.packet.unicodeNameReadBytes === 34
      && loginContract.protocolVectors.create.packet.rawAt54To5bBytes === 8
      && loginContract.protocolVectors.create.packet.languageDwordOffset === 0x5c
      && loginContract.protocolVectors.delete.packet.bytes === 20
      && loginContract.protocolVectors.delete.packet.declaredLength === 0x10
      && loginContract.protocolVectors.delete.packet.opcode === '0x8026'
      && loginContract.protocolVectors.delete.packet.timecode === '0x0000'
      && sameJson(
        loginContract.protocolVectors.delete.packet.trailingBytes,
        [2, 3],
      )
      && loginContract.protocolVectors.create.models
        .unicodeOtherNonzeroAdmitted.totalNameBytesCopied === 58
      && Object.values(loginContract.protocolVectors.delete.serverModels)
        .every((row) => row.responseBeforeGuildForward === true),
  );
  check(
    'ten response vectors exact opcodes lengths and zero-body digests',
    sameJson(
      loginContract?.protocolVectors?.enterWorld?.responseVectors?.map(
        (row) => ({
          symbol: row.symbol,
          opcode: row.opcode,
          declaredLength: row.declaredLength,
          wireBytes: row.wireBytes,
        }),
      ),
      [
        { symbol: 'DoCreateChar', opcode: '0x0038', declaredLength: 16, wireBytes: 20 },
        { symbol: 'DoDeleteChar', opcode: '0x0039', declaredLength: 16, wireBytes: 20 },
        { symbol: 'DoCharList2', opcode: '0x00fa', declaredLength: 216, wireBytes: 220 },
        { symbol: 'DoEndOfCharList', opcode: '0x0037', declaredLength: 12, wireBytes: 16 },
        { symbol: 'DoErrCharList', opcode: '0x003b', declaredLength: 12, wireBytes: 16 },
        { symbol: 'DoZoneInfo', opcode: '0x003a', declaredLength: 12, wireBytes: 16 },
        { symbol: 'DoEnterZone', opcode: '0x0004', declaredLength: 72, wireBytes: 76 },
        { symbol: 'DoValidCharacterName', opcode: '0xa015', declaredLength: 12, wireBytes: 16 },
        { symbol: 'GDoUpDeleteCharGuildMember', opcode: '0xa045', declaredLength: 16, wireBytes: 20 },
        { symbol: 'GDoUpEnterZone', opcode: '0xa003', declaredLength: 88, wireBytes: 92 },
      ],
    )
      && loginContract.protocolVectors.enterWorld.responseVectors.every(
        (row) => (
          row.timecodeSynthetic === true
            && row.timecode === '0x0000'
            && /^[0-9a-f]{64}$/u.test(row.zeroBodySha256)
        ),
      ),
  );
  check(
    'zone-info models project exactly to frozen E111 fields',
    loginContract?.protocolVectors?.enterWorld?.frozenModelMatch === true
      && loginContract.protocolVectors.enterWorld.models.status3Normal
        .outputPort === 399
      && loginContract.protocolVectors.enterWorld.models.status3Requested520
        .lookupZone === 599
      && loginContract.protocolVectors.enterWorld.models
        .status3Requested520.outputPort === 599
      && loginContract.protocolVectors.enterWorld.models
        .status1Requested520.outputPort === 520
      && loginContract.protocolVectors.enterWorld.models.groupMapped410
        .mappedZone === 499
      && loginContract.protocolVectors.enterWorld.models
        .groupMappedTypeZero.zoneType === 0
      && loginContract.protocolVectors.enterWorld.models
        .groupMappedTypeZero.outputPort === 201,
  );
  check(
    'five protocol boundary gaps exact and mapped',
    sameJson(
      loginContract?.protocolVectors?.boundaryGaps?.map((row) => row.id),
      ['E189-G01', 'E189-G02', 'E189-G03', 'E189-G04', 'E189-G05'],
    )
      && loginContract.protocolVectors.boundaryGaps.every(
        (row) => /^E189-R0[1-5]$/u.test(row.residualId)
          && row.detail.length > 40,
      )
      && sameJson(
        evidence?.boundaryGaps,
        loginContract.protocolVectors.boundaryGaps,
      ),
  );
  check(
    'current source identities 15 and 101 anchors unique',
    loginContract?.currentWebAudit?.sourceIdentityCount === 15
      && loginContract.currentWebAudit.sourceIdentities?.length === 15
      && sameJson(
        loginContract.currentWebAudit.sourceIdentities.map((row) => row.id),
        CURRENT_SOURCE_PINS.map((row) => row.id),
      )
      && loginContract.currentWebAudit.sourceIdentities.every(
        (row) => row.matched === true
          && /^[0-9a-f]{64}$/u.test(row.sha256),
      )
      && loginContract.currentWebAudit.anchorCount === 101
      && loginContract.currentWebAudit.anchors?.length === 101
      && new Set(
        loginContract.currentWebAudit.anchors.map((row) => row.id),
      ).size === 101
      && loginContract.currentWebAudit.anchors.every((row) => (
        Number.isInteger(row.line)
          && row.line > 0
          && row.endLine >= row.line
          && /^[0-9a-f]{64}$/u.test(row.snippetSha256)
      ))
      && loginContract.currentWebAudit.scannedBytes === 1458843,
  );
  check(
    'current source forbids 19 original wire tokens and marks 0x8001 incidental',
    loginContract?.currentWebAudit?.protocolTokenAudit
      ?.forbiddenWireTokens?.length === 19
      && loginContract.currentWebAudit.protocolTokenAudit
        .forbiddenWireTokensAbsent === true
      && loginContract.currentWebAudit.protocolTokenAudit
        .forbiddenWireTokens.every((row) => row.occurrences === 0)
      && loginContract.currentWebAudit.protocolTokenAudit
        .incidentalTokens?.length === 1
      && loginContract.currentWebAudit.protocolTokenAudit
        .incidentalTokens[0].token === '0x8001'
      && loginContract.currentWebAudit.protocolTokenAudit
        .incidentalTokens[0].occurrences === 4
      && loginContract.currentWebAudit.protocolTokenAudit
        .incidentalTokens[0].wireMagicOrOpcode === false
      && sameJson(
        loginContract.currentWebAudit.protocolTokenAudit
          .incidentalTokens[0].files[0].lines,
        [381, 452, 721, 726],
      ),
  );
  check(
    'current source JSON protocol types exact and not original wire',
    sameJson(
      loginContract?.currentWebAudit?.protocolTokenAudit
        ?.literalJsonProtocolTypes?.map((row) => ({
          token: row.token,
          occurrences: row.occurrences,
        })),
      [
        { token: 'session.redeem', occurrences: 2 },
        { token: 'session.ready', occurrences: 2 },
        { token: 'travel.arrived', occurrences: 4 },
      ],
    )
      && loginContract.currentWebAudit.protocolTokenAudit
        .rawOriginalWirePresent === false
      && loginContract.currentWebAudit.boundaryFacts
        .currentWebEmitsOriginalBinaryProtocol === false
      && loginContract.currentWebAudit.boundaryFacts
        .currentWebUsesJsonEnvelope === true,
  );
  check(
    'current source limits exact',
    sameJson(loginContract?.currentWebAudit?.webLimits, {
      sessionTtlMs: 604800000,
      ticketTtlMs: 60000,
      pendingSocketTtlMs: 5000,
      maxPlayersPerWorldPerUser: 3,
      inventorySlots: 24,
      maxMessageBytes: 8192,
    }),
  );
  check(
    'current source auth session and ticket facts exact',
    sameJson(loginContract?.currentWebAudit?.authAndSession, {
      passwordSaltBytes: 16,
      passwordScryptKeyBytes: 64,
      passwordComparison: 'timingSafeEqual',
      sessionTokenRandomBytes: 32,
      sessionTokenEncoding: 'base64url',
      sessionStoredAsSha256: true,
      ticketTokenRandomBytes: 32,
      ticketTokenEncoding: 'base64url',
      ticketStoredAsSha256: true,
      ticketRedeemTransaction: 'BEGIN IMMEDIATE',
      ticketSingleUseUpdate:
        'UPDATE tickets SET redeemed_at = ? WHERE token_hash = ? AND redeemed_at IS NULL',
    }),
  );
  check(
    'current source roster rules exact',
    sameJson(loginContract?.currentWebAudit?.roster, {
      sqlOrder: 'created_at ASC, id ASC',
      uiOrder:
        'non-legacy first, then parent createdAt descending; legacy rows last',
      quotaPredicate: 'initial_state_json IS NOT NULL',
      maxCharactersPerUserPerWorld: 3,
      characterName:
        'NFC + trim; 2..12 Unicode code points; ^[\\p{L}\\p{N}_·-]+$',
      duplicateNameScope: 'world_id + name',
      presetColorRequired: true,
      presetColorCount: 6,
      hardDeleteOffline: true,
      hardDeleteSql:
        'DELETE FROM characters WHERE id = ? AND user_id = ?',
    }),
  );
  check(
    'current source create delete and ticket realtime gates exact',
    sameJson(loginContract?.currentWebAudit?.createAndDelete, {
      rejectsClientWorldId: true,
      worldIdErrorCode: 'WORLD_SELECTION_NOT_ALLOWED',
      rejectsClientPosition: true,
      positionErrorCode: 'CLIENT_POSITION_NOT_ALLOWED',
      optionalStarterVillageSelection: true,
      starterVillageChoiceCount: 3,
      serverDerivesWorldFromStarter: true,
      deleteOnlineGate: true,
      deleteOnlineStatusCode: 409,
      deleteOnlineErrorCode: 'CHARACTER_ONLINE',
      offlineDeleteIsHardSqlDelete: true,
    })
      && sameJson(loginContract.currentWebAudit.ticketAndRealtime, {
        ticketEndpoints: ['POST /api/tickets'],
        initialSocketMessageType: 'session.redeem',
        duplicateOnlineStatusCode: 409,
        duplicateOnlineErrorCode: 'CHARACTER_ONLINE',
        readyMessageType: 'session.ready',
        arrivalMessageType: 'travel.arrived',
        transport: 'versioned JSON WebSocket envelope v=1',
        originalOpcode8027Present: false,
        originalOpcode003aPresent: false,
        originalArcaneWireHandoffUsed: false,
      })
      && sameJson(loginContract.currentWebAudit.worlds, {
        source:
          'single-process worlds.values() summaries plus hub.onlineCount(world.id)',
        singleProcessMap: true,
        accountdOrExternalZonedHandoffPresent: false,
      }),
  );
  check(
    'three starter villages exact fields',
    sameJson(
      loginContract?.currentWebAudit?.starterVillages?.map((row) => ({
        id: row.id,
        realmId: row.realmId,
        realmKey: row.realmKey,
        zoneId: row.zoneId,
        legacyZoneId: row.legacyZoneId,
        createLocationId: row.createLocationId,
        portalId: row.portalId,
      })),
      [
        {
          id: 'gerania-图本萨',
          realmId: 1,
          realmKey: 'gerenia',
          zoneId: '199',
          legacyZoneId: '101',
          createLocationId: 1,
          portalId: 10101,
        },
        {
          id: 'esfargo-维奥瓦',
          realmId: 2,
          realmKey: 'esfago',
          zoneId: '299',
          legacyZoneId: '201',
          createLocationId: 3,
          portalId: 20101,
        },
        {
          id: 'elrunie-兰蒂',
          realmId: 3,
          realmKey: 'elrunia',
          zoneId: '399',
          legacyZoneId: '301',
          createLocationId: 5,
          portalId: 30101,
        },
      ],
    )
      && sameJson(
        appearanceContract?.starterVillages,
        loginContract.currentWebAudit.starterVillages,
      ),
  );
  check(
    'E111 E105 E87 residual authority mapping exact',
    sameJson(
      loginContract?.currentWebAudit?.frozenAuthorityMapping?.e111,
      {
        ownedResidualIds: [
          'E111-R01',
          'E111-R02',
          'E111-R03',
          'E111-R04',
          'E111-R05',
          'E111-R06',
          'E111-R07',
          'E111-R08',
          'E111-R09',
          'E111-R10',
        ],
        mappedResidualIds: [
          'E111-R01',
          'E111-R02',
          'E111-R03',
          'E111-R04',
          'E111-R05',
          'E111-R06',
          'E111-R07',
          'E111-R10',
        ],
        retainedMuxResidualIds: ['E111-R08', 'E111-R09'],
        mappedResidualCount: 8,
        retainedMuxResidualCount: 2,
      },
    )
      && loginContract.currentWebAudit.frozenAuthorityMapping.e105
        .ownedResidualIds.length === 12
      && loginContract.currentWebAudit.frozenAuthorityMapping.e87
        .residualId === 'RR01U06-E87-R01'
      && sameJson(
        implementationContract?.frozenAuthorityMapping,
        loginContract.currentWebAudit.frozenAuthorityMapping,
      ),
  );
  check(
    '192 appearance cases unique and fully resolved',
    appearanceContract?.appearanceMatrix?.caseCount === 192
      && appearanceContract.appearanceMatrix.rows?.length === 192
      && new Set(
        appearanceContract.appearanceMatrix.rows.map((row) => (
          `${row.raceId}:${row.classId}:${row.genderId}`
        )),
      ).size === 192
      && appearanceContract.appearanceMatrix.allAppearanceResolved === true
      && appearanceContract.appearanceMatrix.allModelResolved === true
      && appearanceContract.appearanceMatrix.allFaceSelectionResolved === true
      && appearanceContract.appearanceMatrix.allFaceTextureResolved === true
      && appearanceContract.appearanceMatrix.allFaceAssetsExist === true,
  );
  check(
    'appearance distributions exact',
    sameJson(
      appearanceContract?.appearanceMatrix?.distributions,
      {
        visibleGroupCounts: { 7: 104, 8: 24, 9: 48, 10: 16 },
        equippedSlotCounts: {
          0: 26,
          1: 26,
          2: 56,
          3: 10,
          4: 26,
          5: 24,
          6: 24,
        },
        unresolvedCounts: { 9: 88, 10: 104 },
        inventoryItemCounts: {
          0: 26,
          1: 26,
          2: 56,
          3: 10,
          4: 26,
          5: 24,
          6: 24,
        },
        resolvedDefaultItemCounts: {
          2: 26,
          3: 26,
          4: 56,
          5: 10,
          6: 26,
          7: 24,
          8: 24,
        },
        basePresetNonzeroSlotCounts: {
          0: 6,
          2: 12,
          3: 10,
          4: 20,
          5: 48,
          6: 48,
          7: 48,
        },
        modelCounts: {
          p0001: 16,
          p0002: 8,
          p0004: 16,
          p0005: 8,
          p0007: 16,
          p0008: 8,
          p0010: 24,
          p0014: 24,
          p0016: 24,
          p0019: 24,
          p0023: 24,
        },
        defaultFaceCounts: {
          '0256': 16,
          '0272': 8,
          '0304': 16,
          '0320': 8,
          '0352': 16,
          '0368': 8,
          '0400': 24,
          '0464': 24,
          '0496': 24,
          '0544': 24,
          '0608': 24,
        },
      },
    ),
  );
  check(
    'default base visual slot groups and appearance boundary exact',
    sameJson(
      appearanceContract?.currentWebBoundary?.defaultBaseVisualSlotGroups,
      {
        1: 'Hair01',
        2: 'Head',
        3: 'Ears',
        9: 'Robebody',
        10: 'Longskirt',
        12: 'Gloves01',
        15: 'Boots',
      },
    )
      && appearanceContract.currentWebBoundary.appearanceSource
        === 'gayax-web-character-appearance-v1'
      && appearanceContract.currentWebBoundary.baseGroupPolicySource
        === 'web-replica-temporary'
      && appearanceContract.currentWebBoundary.conflictFamilyCount === 4
      && appearanceContract.currentWebBoundary.faceFormula
        === 'faceTextureId = 256 + (model - 1) * 16 + face'
      && appearanceContract.currentWebBoundary.faceMaterialShapeName === 'Head'
      && appearanceContract.currentWebBoundary.defaultsResolvedFromPinnedManifest
        === true
      && appearanceContract.currentWebBoundary.raceModelTableVersion
        === 'PLAYER_RACE_MODEL_IDS'
      && appearanceContract.currentWebBoundary.initSummary?.counts?.races === 8
      && appearanceContract.currentWebBoundary.initSummary?.counts?.classes === 8
      && appearanceContract.currentWebBoundary.initSummary?.counts?.genders === 3
      && appearanceContract.currentWebBoundary.runtimeVisualEquivalenceClaimed
        === false
      && appearanceContract.currentWebBoundary.originalClientConsumptionObserved
        === false,
  );
  check(
    'R1C1G1 appearance cell exact',
    sameJson(
      appearanceContract?.appearanceMatrix?.firstCell,
      {
        raceId: 1,
        raceKey: 'woden',
        classId: 1,
        classKey: 'knight',
        genderId: 1,
        genderKey: 'male',
        modelId: 'p0001',
        visibleGroups: [
          'Hair01',
          'Head',
          'Ears',
          'Body',
          'Legs',
          'Shortskirt',
          'Gloves01',
          'Boots',
        ],
        visibleGroupCount: 8,
        equippedSlotCount: 6,
        unresolvedCount: 9,
        inventoryItemCount: 6,
        resolvedDefaultItemCount: 8,
        basePresetNonzeroSlotCount: 7,
        basePresetRuntimeApplied: false,
        faceColorBucketCount: 0,
        face: {
          model: 1,
          characterId: 'p0001',
          faceIndex: 0,
          faceBase: 256,
          textureId: 256,
          id: '0256',
          fileName: '0256.png',
          url: '/api/character-assets/faces/0256.png',
          directPngEntry: true,
          assetBytes: 20056,
          assetSha256:
            '58a40aeb77875142da2a570deba17bd158ea50eb3beb5eba0f6ae26bebbb65c7',
        },
      },
    ),
  );
  check(
    'base preset remains runtime unapplied and face color buckets empty',
    appearanceContract?.appearanceMatrix
      ?.allBasePresetRuntimeAppliedFalse === true
      && appearanceContract.appearanceMatrix
        .allFaceColorBucketsEmpty === true
      && appearanceContract.appearanceMatrix.rows.every(
        (row) => row.basePresetRuntimeApplied === false
          && row.faceColorBucketCount === 0,
      ),
  );
  check(
    'face pages 39 direct PNG 38 DDS fallback one and assets verified',
    appearanceContract?.facePages?.pageCount === 39
      && appearanceContract.facePages.rows?.length === 39
      && appearanceContract.facePages.directPngEntryCount === 38
      && appearanceContract.facePages.ddsFallbackCount === 1
      && sameJson(appearanceContract.facePages.ddsFallbackIds, ['0546'])
      && appearanceContract.facePages.allAssetBytesMatched === true
      && appearanceContract.facePages.allAssetSha256Matched === true
      && appearanceContract.facePages.allSourceEntriesMatched === true
      && appearanceContract.facePages.allDefinitionsMatchFrozenE105 === true,
  );
  check(
    'player NIF aggregate exact 22 files 14542 blocks and 2892 shapes',
    sameJson(
      appearanceContract?.nativePlayerNifCensus?.aggregate
        ? Object.fromEntries(
          Object.entries(
            appearanceContract.nativePlayerNifCensus.aggregate,
          ).filter(([key]) => !['shapeNames'].includes(key)),
        )
        : null,
      {
        nifCount: 22,
        sidecarCount: 22,
        allSidecarsMatchManifest: true,
        allNifsMatchManifest: true,
        blockCount: 14542,
        parsedBlockCount: 13522,
        rawOnlyBlockCount: 1020,
        rawOnlyBlockTypes: { NiSkinPartition: 1020 },
        shapeCount: 2892,
        lodNodeCount: 22,
        lodLevelCount: 44,
        eyeNodeBlockInstances: 88,
        eyeLeftCount: 44,
        eyeRightCount: 44,
        allEyeNodesEmpty: true,
        allEyeNodesScaleOne: true,
        allEyeParentsBip01Head: true,
        standaloneEyeShapeCount: 0,
      },
    ),
  );
  check(
    '88 eye dummies are empty NiNode anchors under Bip01 Head',
    appearanceContract?.nativePlayerNifCensus?.aggregate
      ?.eyeNodeBlockInstances === 88
      && appearanceContract.nativePlayerNifCensus.aggregate.eyeLeftCount === 44
      && appearanceContract.nativePlayerNifCensus.aggregate.eyeRightCount === 44
      && appearanceContract.nativePlayerNifCensus.aggregate
        .allEyeNodesEmpty === true
      && appearanceContract.nativePlayerNifCensus.aggregate
        .allEyeNodesScaleOne === true
      && appearanceContract.nativePlayerNifCensus.aggregate
        .allEyeParentsBip01Head === true
      && appearanceContract.nativePlayerNifCensus.frozenE105Match === true
      && appearanceContract.nativePlayerNifCensus.frozenE105.eyeNodeNodeType
        === 'NiNode',
  );
  check(
    'p0001-hq 662 blocks and eye indices exact',
    appearanceContract?.nativePlayerNifCensus?.p0001Hq?.blockCount === 662
      && appearanceContract.nativePlayerNifCensus.p0001Hq
        .parsedBlockCount === 616
      && appearanceContract.nativePlayerNifCensus.p0001Hq
        .rawOnlyBlockCount === 46
      && sameJson(
        appearanceContract.nativePlayerNifCensus.p0001Hq.eyeNodeIndices,
        [43, 44, 401, 402],
      ),
  );
  check(
    '22 sidecars and 22 source NIFs match manifest bytes and SHA-256',
    appearanceContract?.nativePlayerNifCensus?.rows?.length === 22
      && appearanceContract.nativePlayerNifCensus.rows.every(
        (row) => row.packageMatchesManifest === true
          && row.nifMatchesManifest === true
          && /^[0-9a-f]{64}$/u.test(row.packageSha256)
          && /^[0-9a-f]{64}$/u.test(row.nifSha256),
      ),
  );
  check(
    'current Web stage wiring is static relay only',
    appearanceContract?.currentWebAppearanceAndStage
      ?.basePresetRuntimeApplied === false
      && appearanceContract.currentWebAppearanceAndStage
        .runtimeVisualEquivalenceClaimed === false
      && appearanceContract.boundary
        .currentLobbyStageWiringIsStaticOnly === true
      && appearanceContract.boundary.visualRuntimeParityClaimed === false
      && appearanceContract.boundary.originalModelConsumptionObserved === false,
  );
  check(
    'eight residuals open and not accepted',
    implementationContract?.residualSummary?.total === 8
      && implementationContract.residualSummary.open === 8
      && implementationContract.residualSummary.closed === 0
      && implementationContract.residualSummary.runtimeClosedCount === 0
      && implementationContract.residualSummary.acceptanceStatus
        === 'not-accepted'
      && implementationContract.residuals?.length === 8
      && implementationContract.residuals.every((row, index) => (
        row.id === `E189-R${String(index + 1).padStart(2, '0')}`
          && row.status === 'open'
          && row.runtimeClosed === false
          && row.acceptanceStatus === 'not-accepted'
          && row.evidenceGrade === 'C'
          && row.relatedIds.length > 0
      )),
  );
  check(
    'eight requirements one-to-one and open',
    sameJson(
      implementationContract?.implementationRequirements?.map((row) => row.status),
      [
        'open-needs-original-runtime-evidence',
        'open-needs-original-runtime-evidence',
        'open-needs-original-runtime-evidence',
        'open-needs-original-runtime-evidence',
        'open-needs-product-or-runtime-decision',
        'open-needs-original-runtime-evidence',
        'open-needs-original-runtime-evidence',
        'open-needs-original-runtime-evidence',
      ],
    )
      && implementationContract?.implementationRequirements?.length === 8
      && implementationContract.implementationRequirements.every(
        (row, index) => (
          row.id === `E189-I${String(index + 1).padStart(2, '0')}`
            && row.residualId === `E189-R${String(index + 1).padStart(2, '0')}`
            && row.owner === 'unassigned'
            && row.requirement.length > 50
            && row.acceptanceEvidence.length === 2
        ),
      ),
  );
  check(
    'dependency order eight monotonic stages contains all requirements',
    implementationContract?.implementationOrder?.length === 8
      && sameJson(
        implementationContract.implementationOrder.map((row) => row.order),
        [1, 2, 3, 4, 5, 6, 7, 8],
      )
      && new Set(
        implementationContract.implementationOrder.flatMap(
          (row) => row.requirementIds,
        ),
      ).size === 8
      && implementationContract.implementationOrder[7].requirementIds
        .length === 8,
  );
  check(
    'six prohibited claims and six acceptance commands exact',
    implementationContract?.prohibitedClaims?.length === 6
      && sameJson(
        implementationContract.prohibitedClaims.map((row) => row.id),
        ['E189-P01', 'E189-P02', 'E189-P03', 'E189-P04', 'E189-P05', 'E189-P06'],
      )
      && implementationContract.prohibitedClaims.every(
        (row) => row.prohibited === true && row.claim.length > 30,
      )
      && sameJson(
        implementationContract?.acceptanceCommands,
        [...E189_ACCEPTANCE_COMMANDS],
      )
      && E189_ACCEPTANCE_COMMANDS.length === 6,
  );
  check(
    'six historical corrections cover unresolved protocol and runtime boundaries',
    evidence?.historicalCorrections?.length === 6
      && sameJson(
        evidence.historicalCorrections.map((row) => row.id),
        [
          'E189-C01',
          'E189-C02',
          'E189-C03',
          'E189-C04',
          'E189-C05',
          'E189-C06',
        ],
      )
      && evidence.historicalCorrections[0].correction.includes(
        'certificationKey versus username',
      )
      && evidence.historicalCorrections[3].correction.includes(
        'RR01U06-E87-R01',
      ),
  );
  check(
    'evidence grades and grading policy maintain open runtime C boundary',
    sameJson(evidence?.grades, {
      clientBinaryAndFrozenContracts: 'A',
      grsArchiveMd5AndResourceVectors: 'A',
      currentWebSourceAudit: 'A-static-source',
      appearanceMatrixAndNifCensus: 'A-static-recomputation',
      syntheticWireModels: 'B-synthetic',
      originalRuntimeWireVisualPixelEquivalence: 'C-open',
      overall: 'C',
    })
      && evidence?.gradingPolicy?.runtimeClaim === false
      && evidence.gradingPolicy.staticFactsSeparatedFromRuntime === true,
  );
  check(
    'evidence closure summary keeps original runtime and pixels open',
    evidence?.closureSummary
      ?.binaryProtocolStaticRecomputationClosed === true
      && evidence.closureSummary.grsResourceVectorsClosed === true
      && evidence.closureSummary.currentWebSourceStaticAuditClosed === true
      && evidence.closureSummary.defaultAppearanceMatrixResolvedStatically
        === true
      && evidence.closureSummary.playerNifStructuralCensusClosed === true
      && evidence.closureSummary.originalLoginGuiRuntimeClosed === false
      && evidence.closureSummary.originalServerChannelAndWireClosed === false
      && evidence.closureSummary.createDeleteLiveBytesAndResourceUiClosed
        === false
      && evidence.closureSummary.originalMysqlFailureConcurrencyClosed
        === false
      && evidence.closureSummary.rosterFiveSlotAndWebParityClosed === false
      && evidence.closureSummary.originalModelEquipmentConsumptionClosed
        === false
      && evidence.closureSummary
        .e105MaterialSelectorColorTobjectsPixelsClosed === false
      && evidence.closureSummary
        .originalClientBrowserWireStatePixelAcceptanceClosed === false,
  );
  check(
    'cross-document totals exact',
    evidence?.totals?.primaryInputPins === 29
      && evidence.totals.currentSourcePins === 15
      && evidence.totals.totalInputPins === 44
      && evidence.totals.peSpans === 5
      && evidence.totals.peAnchors === 29
      && evidence.totals.frozenProtocolChecks === 14
      && evidence.totals.grsArchives === 13
      && evidence.totals.grsEntries === 1089
      && evidence.totals.grsDecodedBytes === 121280150
      && evidence.totals.grsMd5Matched === 1089
      && evidence.totals.loginUiVectors === 7
      && evidence.totals.protocolResponseVectors === 10
      && evidence.totals.protocolLoginStateModels === 15
      && evidence.totals.protocolBoundaryGaps === 5
      && evidence.totals.sourceAnchors === 101
      && evidence.totals.currentSourceBytes === 1458843
      && evidence.totals.appearanceMatrixCases === 192
      && evidence.totals.facePages === 39
      && evidence.totals.faceDirectPngEntries === 38
      && evidence.totals.faceDdsFallbackCount === 1
      && evidence.totals.playerNifs === 22
      && evidence.totals.playerNifBlocks === 14542
      && evidence.totals.playerNifParsedBlocks === 13522
      && evidence.totals.playerNifRawOnlyBlocks === 1020
      && evidence.totals.playerNifShapes === 2892
      && evidence.totals.playerNifLodNodes === 22
      && evidence.totals.playerNifLodLevels === 44
      && evidence.totals.playerEyeDummyNodes === 88
      && evidence.totals.openResiduals === 8
      && evidence.totals.implementationRequirements === 8,
  );
  check(
    'output set exact six schemas and report outside',
    evidence?.outputSet?.logicalRoot === OUTPUT_LOGICAL_ROOT
      && sameJson(evidence.outputSet.files, OUTPUT_NAMES)
      && sameJson(evidence.outputSet.contentFiles, CONTENT_OUTPUT_NAMES)
      && sameJson(evidence.outputSet.schemas, OUTPUT_SCHEMAS)
      && evidence.outputSet.fileCount === 6
      && evidence.outputSet.contentFileCount === 5
      && evidence.outputSet.reportOutsideOutputSet === true
      && !evidence.outputSet.files.includes(REPORT_RELATIVE_PATH),
  );
  check(
    'artifact base remains static-only across all content documents',
    evidence?.staticOnly === true
      && inputPinsDocument?.staticOnly === true
      && loginContract?.staticOnly === true
      && appearanceContract?.staticOnly === true
      && implementationContract?.staticOnly === true
      && evidence?.runtimeClaim === false
      && inputPinsDocument?.runtimeClaim === false
      && loginContract?.runtimeClaim === false
      && appearanceContract?.runtimeClaim === false
      && implementationContract?.runtimeClaim === false,
  );
  check(
    'implementation static state reflects verified counts and open runtime',
    implementationContract?.staticState?.peSpansRecomputed === 5
      && implementationContract.staticState.binaryAnchorsRecomputed === 29
      && implementationContract.staticState.frozenBoundaryChecksPassed === 14
      && implementationContract.staticState.grsArchivesRecomputed === 13
      && implementationContract.staticState.grsEntriesMd5Matched === 1089
      && implementationContract.staticState.appearanceCasesResolved === 192
      && implementationContract.staticState.playerNifsParsed === 22
      && implementationContract.staticState.currentSourcePinsAudited === 15
      && implementationContract.staticState.currentSourceAnchorsMatched === 101
      && implementationContract.staticState.forbiddenWireTokensFound === 0
      && implementationContract.staticState
        .currentWebOriginalWireImplemented === false
      && implementationContract.staticState.originalClientExecuted === false
      && implementationContract.staticState.browserExecuted === false
      && implementationContract.staticState.pixelComparisonExecuted === false,
  );

  const failed = checks.filter((row) => !row.passed);
  if (failed.length > 0) {
    throw new E189Error(
      'artifact-invariant-failed',
      JSON.stringify(failed),
    );
  }
  const uniqueIds = new Set(checks.map((row) => row.id)).size;
  requireCondition(
    uniqueIds === checks.length,
    'artifact-invariant-duplicate-id',
    `${uniqueIds}/${checks.length}`,
  );
  return {
    assertions: {
      total: checks.length,
      passed: checks.length,
      failed: 0,
      uniqueIds,
    },
    results: checks,
  };
}

export function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath.replaceAll('\\', '/'),
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  totals,
  inputPinsDocument,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E189 content artifacts by byte length, physical line count and SHA-256, record invariant identities and input digests, and exclude the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    inputPinCount: inputPinsDocument.totalPinCount,
    primaryInputPinCount: inputPinsDocument.primaryPinCount,
    inputPinsSha256: inputPinsDocument.primaryPinsSha256,
    currentSourcePinCount: inputPinsDocument.currentSourcePinCount,
    currentSourcePinsSha256:
      inputPinsDocument.currentSourcePinsSha256,
    assertionIds: invariants.results.map((row) => row.id),
    assertions: invariants.assertions,
    totals,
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
  totals = null,
  inputPinsDocument = null,
) {
  const mismatches = [];
  const check = (id, condition, detail = '') => {
    if (!condition) mismatches.push({ id, detail });
  };
  check(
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
      && manifestDocument?.title === ROUND.title
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false
      && typeof manifestDocument?.purpose === 'string'
      && manifestDocument.purpose.length > 0,
  );
  check(
    'manifest-exact-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256'
      && manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
  );
  const files = manifestDocument?.files ?? {};
  check(
    'manifest-self-exclusion',
    sameJson(Object.keys(files).sort(), [...CONTENT_OUTPUT_NAMES].sort())
      && files['manifest.json'] === undefined,
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    let expected;
    try {
      const text = stableJson(document);
      const buffer = Buffer.from(text, 'utf8');
      expected = {
        kind: 'content-json',
        bytes: buffer.length,
        lines: lineCount(text),
        sha256: sha256(buffer),
      };
    } catch {
      expected = null;
    }
    check(
      `manifest-file-${name}`,
      expected !== null && sameJson(files[name], expected),
    );
  }
  const pinsDocument =
    inputPinsDocument ?? contentDocuments?.['input-pins.json'];
  check(
    'manifest-input-pins',
    pinsDocument?.primaryPinCount === PRIMARY_INPUT_PINS.length
      && pinsDocument.primaryPins?.length === PRIMARY_INPUT_PINS.length
      && pinsDocument?.currentSourcePinCount === CURRENT_SOURCE_PINS.length
      && pinsDocument.currentSourcePins?.length === CURRENT_SOURCE_PINS.length
      && pinsDocument?.totalPinCount === INPUT_PINS.length
      && manifestDocument?.inputPinCount === INPUT_PINS.length
      && manifestDocument?.primaryInputPinCount === PRIMARY_INPUT_PINS.length
      && manifestDocument?.currentSourcePinCount
        === CURRENT_SOURCE_PINS.length
      && manifestDocument?.inputPinsSha256
        === sha256(stableJson(pinsDocument.primaryPins))
      && manifestDocument?.currentSourcePinsSha256
        === sha256(stableJson(pinsDocument.currentSourcePins)),
  );
  check(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(
        manifestDocument?.assertionIds,
        invariants?.results?.map((row) => row.id),
      )
      && manifestDocument?.assertions?.total === invariants?.results?.length
      && manifestDocument?.assertions?.uniqueIds
        === manifestDocument?.assertions?.total
      && manifestDocument?.assertions?.failed === 0
      && manifestDocument?.assertions?.passed
        === manifestDocument?.assertions?.total,
  );
  const expectedTotals =
    totals ?? contentDocuments?.['evidence.json']?.totals;
  check(
    'manifest-totals',
    sameJson(manifestDocument?.totals, expectedTotals),
  );
  if (mismatches.length > 0) {
    throw new E189Error('manifest-mismatch', JSON.stringify(mismatches));
  }
  return {
    matched: true,
    contentFileCount: CONTENT_OUTPUT_NAMES.length,
    assertionCount: manifestDocument.assertions.total,
    inputPinCount: manifestDocument.inputPinCount,
    primaryInputPinCount: manifestDocument.primaryInputPinCount,
    currentSourcePinCount: manifestDocument.currentSourcePinCount,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const e111Contract = parsePinnedJson(pinned.byId['e111-contract']);
  const e105Contract = parsePinnedJson(pinned.byId['e105-contract']);
  const e87Evidence = parsePinnedJson(pinned.byId['e87-evidence']);
  const binaryAnalysis = analyzeClientBinary(
    pinned.byId['client-binary'].buffer,
  );
  const frozenProtocolEvidence = verifyFrozenProtocolEvidence({ pinned });
  const grsContracts = buildGrsRecomputation({ pinned });
  const protocolVectors = buildProtocolVectors({
    e111Contract,
    e87Evidence,
  });
  const currentSourceAudit = buildCurrentSourceAudit({ pinned });
  const appearanceRecomputation = buildAppearanceContract({
    rootDirectory,
    pinned,
    grsContracts,
    e105Contract,
  });
  const inputPinsDocument = buildInputPinsDocument({ pinned });
  const loginContract = buildLoginChannelStateContractDocument({
    pinned,
    binaryAnalysis,
    frozenProtocolEvidence,
    grsContracts,
    protocolVectors,
    currentSourceAudit,
  });
  const appearanceDocument =
    buildCharacterRosterAppearanceContractDocument({
      appearanceContract: appearanceRecomputation,
      currentSourceAudit,
      grsContracts,
    });
  const implementationContract = buildImplementationContract({
    currentSourceAudit,
    appearanceContract: appearanceRecomputation,
  });
  const totals = buildTotals({
    pinned,
    currentSourceAudit,
    binaryAnalysis,
    frozenProtocolEvidence,
    grsContracts,
    protocolVectors,
    appearanceContract: appearanceRecomputation,
    implementationContract,
  });
  const evidence = buildEvidenceDocument({
    pinned,
    inputPinsDocument,
    loginContract,
    appearanceContract: appearanceRecomputation,
    implementationContract,
    totals,
  });
  const contentDocuments = {
    'input-pins.json': inputPinsDocument,
    'login-channel-state-contract.json': loginContract,
    'character-roster-appearance-contract.json': appearanceDocument,
    'implementation-contract.json': implementationContract,
    'evidence.json': evidence,
  };
  const invariants = verifyArtifactInvariants({
    evidence,
    inputPinsDocument,
    loginContract,
    appearanceContract: appearanceDocument,
    implementationContract,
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
    totals,
    inputPinsDocument,
  });
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    totals,
    inputPinsDocument,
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
    totals,
    derived: {
      primaryInputPins: PRIMARY_INPUT_PINS.length,
      currentSourcePins: CURRENT_SOURCE_PINS.length,
      totalInputPins: INPUT_PINS.length,
      peSpans: binaryAnalysis.spanCount,
      peAnchors: binaryAnalysis.anchorCount,
      frozenProtocolChecks: frozenProtocolEvidence.checks.length,
      grsArchives: grsContracts.totals.archiveCount,
      grsEntries: grsContracts.totals.entryCount,
      sourceAnchors: currentSourceAudit.anchorCount,
      appearanceCases: appearanceRecomputation.matrix.caseCount,
      playerNifs: appearanceRecomputation.nativeCensus.aggregate.nifCount,
      playerNifBlocks:
        appearanceRecomputation.nativeCensus.aggregate.blockCount,
      eyeDummyNodes:
        appearanceRecomputation.nativeCensus.aggregate
          .eyeNodeBlockInstances,
      openResiduals: implementationContract.residualSummary.open,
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
        expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const expectedNonRegularEntryDetails = [];
  for (const entry of directoryEntries) {
    if (!OUTPUT_NAMES.includes(entry.name)) continue;
    const entryPath = path.join(outputDirectory, entry.name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
    } else if (stat.isDirectory()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'directory',
      });
    } else if (!stat.isFile()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'non-regular',
      });
    }
  }
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: expectedNonRegularEntryDetails.map(
      (entry) => entry.name,
    ),
    expectedNonRegularEntryDetails,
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
    throw new E189Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

function validateExpectedOutputBundle(expectedTexts, expectedBuffers) {
  for (const name of OUTPUT_NAMES) {
    requireCondition(
      typeof expectedTexts?.[name] === 'string',
      'expected-bundle-invalid',
      `${name}: expected text is missing`,
    );
    requireCondition(
      Buffer.isBuffer(expectedBuffers?.[name]),
      'expected-bundle-invalid',
      `${name}: expected buffer is missing`,
    );
    requireCondition(
      expectedBuffers[name].equals(Buffer.from(expectedTexts[name], 'utf8')),
      'expected-bundle-invalid',
      `${name}: expected text and bytes differ`,
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const resolvedExpectedBuffers = expectedBuffers ?? Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(expectedTexts?.[name] ?? '', 'utf8'),
    ]),
  );
  validateExpectedOutputBundle(expectedTexts, resolvedExpectedBuffers);
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E189Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E189Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E189Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntryDetails),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E189Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(outputDirectory, name));
    } catch (error) {
      throw new E189Error(
        'output-read-failed',
        `${name}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    let stable = false;
    try {
      const parsed = JSON.parse(text);
      stable = (
        stableJson(parsed) === text
        && text === expectedTexts[name]
      );
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
      matched: buffer.equals(resolvedExpectedBuffers[name]) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E189Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
    manifestSelfExcluded: true,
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

const WRITE_FAILPOINTS = Object.freeze(new Set([
  'after-stage-ready',
  'after-backup',
  'after-switch',
  'after-verify',
]));

export function writeArtifactsAtomically(
  outputDirectory,
  built,
  { failpoint = null, hooks = {} } = {},
) {
  validateExpectedOutputBundle(
    built?.expectedTexts,
    built?.expectedBuffers,
  );
  requireCondition(
    failpoint === null || WRITE_FAILPOINTS.has(failpoint),
    'unsupported-write-failpoint',
    String(failpoint),
  );
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  requireCondition(
    resolvedOutput !== parentDirectory
      && outputBaseName.length > 0
      && outputBaseName !== '.'
      && outputBaseName !== '..',
    'unsafe-output-directory',
    resolvedOutput,
  );
  const trigger = (name) => {
    const hook = hooks?.[name];
    if (hook !== undefined) {
      requireCondition(
        typeof hook === 'function',
        'invalid-write-hook',
        name,
      );
      hook();
    }
    if (failpoint === name) {
      throw new E189Error('injected-write-failure', name);
    }
  };
  const stagePrefix = '.gayax-e189-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e189-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e189-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  let rollbackFailed = false;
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
    trigger('after-stage-ready');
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
    trigger('after-backup');
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    trigger('after-switch');
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    trigger('after-verify');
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
      movedExisting = false;
    }
  } catch (error) {
    let rollbackError = null;
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch (rollbackFailure) {
        rollbackError = rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(backupDirectory, resolvedOutput);
        movedExisting = false;
      } catch (rollbackFailure) {
        rollbackError ??= rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (rollbackError !== null) {
      throw new E189Error(
        'atomic-rollback-failed',
        `${error?.message ?? String(error)}; rollback=${
          rollbackError?.message ?? String(rollbackError)
        }`,
      );
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting && !rollbackFailed) {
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
  throw new E189Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E189_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E189_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E189Error('readback-incomplete', JSON.stringify(initialShape));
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
      title: ROUND.title,
      outputSource: process.env.GAYAX_E189_OUTPUT_DIR
        ? 'environment'
        : 'default',
      assertions: built.invariants.assertions,
      assertionIds: built.manifestDocument.assertionIds,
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
      derived: built.derived,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E189Error) {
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
